// ======================================================================
// 豊臣編　山中城の戦い（天正十八年三月二十九日の朝）。docs/chapter2_toyotomi.md の 9 を正とする
// 豊臣秀次を大将におよそ七万が、松田康長らおよそ四千の守る北条の山中城（箱根の西の坂）を攻める。
// 一柳直末が鉄砲に当たって討たれるほどの激戦だったが、城は半日で落ちた。岱崎出丸の間宮康俊も討ち死に。
// 主人公は城主として自分の手勢を率い、秀次の下で岱崎出丸の側から寄る。
// ①岱崎出丸の鉄砲の中を寄る ②障子堀の畝の上を渡る ③三の丸の虎口（枡形）を破る ④二の丸を抜け、本丸の松田康長の隊を崩す
// 地形：国土地理院の標高（asset_dem_yamanaka.js・tools/dem.mjs の yamanaka）。高さは 0.6 倍に詰め、曲輪は平らに削る。
// 座標：x が東、z が南（+z が三島の側の下り坂）。寄せ手は南から北（−z）へ坂を上る。縄張りは史跡の形を手本にした推定。
// ======================================================================
import { seenSpot, inViewSpot } from './spawn_sight.js';   // 12/24 逆寄せの出所を画面の外から
// 12/25 23時 クラウド kaito2 山中城の一時間の持ち主（全アカウントの一番の禁止「映っている兵が消える」）：数の上限で外す三か所（退くだけの城方・百m 外の北条の城兵・百十m 後ろの新手）は
//   本人やカメラからの遠さだけで外していて、霧の手前で画面に映る兵も外れた（共通の despawn の逃がしはカメラの九十m 内だけ）。画面に映る兵は外さない（?k1225vw=0 で前）
const K1225VW_OFF = typeof location !== 'undefined' && /[?&]k1225vw=0/.test(location.search);
const yamSeen = (rt, u) => !K1225VW_OFF && inViewSpot(rt, u.pos.x, u.pos.z, 2);
import { UX } from './unit_x.js';
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { siegeStages } from './siege_stages.js';
import DEM from './asset_dem_yamanaka.js';
import { YW_GROUND } from './t09_yamanaka/wide.js';
import { demSample } from './dem.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nobori, jinmaku, kagaribi, tawara, yagura, palisade, solidRect, shogi, kabukimon, shadeFill } from './props.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { nm, centerOf, unitPos, wallLine, prewarmSteps } from './bhelp.js';
import { allyGroup, enemyGroup, SH, shSide, sideDepth } from './t09_yamanaka/side.js';   // K661：側の入れ替え（h15 北条編）
import { dress, gone, more } from './b_inabayama.js';
import { distToPolyline } from './world.js';
import { bankTex } from './nature.js';
import { siegePlan, siegeHeight, buildSiege, makeSamaFire } from './siege_kit.js';
import { withGuard } from './toyo_bot.js';
import { KILLS } from './stages.js';
import { addSite } from './map_sites.js';
import { addTaba } from './taketaba.js';
import { sideGuard } from './guard_refill.js';
import { realHit } from './k708_real_death.js';
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 12）：段の中身は t09_yamanaka/ に一段一ファイル
import * as shutsujin from './t09_yamanaka/shutsujin.js';   // 出陣：全国の諸将の旗と山中城の遠景・別の戦線の知らせ
import * as tahoumen from './t09_yamanaka/tahoumen.js';     // 別の口：東の尾根と西の丸の寄せ手・「別曲輪、突破！」
import * as rakujo from './t09_yamanaka/rakujo.js';
import * as ZENYA from './zenya.js';                         // 前夜（K306）：夜明け前の陣中の篝火と声→朝へ
import * as shoshou from './t09_yamanaka/shoshou.js';       // 二巡：北条氏勝の落ち延び・徳川の旗・諸将の知らせ         // 落城の後：曲輪ごとに豊臣の旗・小田原はまだ先
import { makeRockTraps } from './siege_rocks.js';

// 11/21 K516：英語の時だけ字の表を読む（i18n_yamanaka.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { takatoMemCap } from './takato/memcap.js';
import { MEM_BUDGET } from './device_tier.js';
import { isTouch as _yamTouch } from './touch.js';   // 11/22 K564 記憶4GB の携帯の本物の兵の予算（205）を越えた分を遠い・見えない持ち場の組から外す（高遠と同じ部品）
// 12/9 クラウドわ：出丸の守兵が西の縁の外の敵を追わない（?k834dai=0 で前）
const K834_DAI = !(typeof location !== 'undefined' && /[?&]k834dai=0\b/.test(location.search));
const K1223OX2_OFF = typeof location !== 'undefined' && /[?&]k1223ox2=0/.test(location.search);   // 12/23 16:55 土橋の上で塀越しの行き先へ押し付かない（せっかち 1644 障子堀の段 115〜600秒 (-21,174)）
// 12/24 23:25 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 2224：障子堀の段で本人が土橋の東の端 (-11,178) に千秒立ち、
//   x −11 の境で行き先が東の口 (-6) と堀の畝 (10,120) の間を行き来して刻限負け）→土橋の東の端の口（x −11〜−4・z 172〜184）は x −2 まで東へ抜けてから南へ（?k1224eb=0 で前）
const K1225MO_OFF = typeof location !== 'undefined' && /[?&]k1225mo=0\b/.test(location.search);   // 12/25 20:05 出丸の外・土橋の南の際から堀を横切る時は先に土橋の筋へ
const K1225SJ_OFF = typeof location !== 'undefined' && /[?&]k1225sj=0/.test(location.search);   // 12/25 出丸の内では破れ口の筋 z 177.5 へ一m で寄せ直す
const K1224EB_OFF = typeof location !== 'undefined' && /[?&]k1224eb=0/.test(location.search);
const K1225UR_OFF = typeof location !== 'undefined' && /[?&]k1225ur=0/.test(location.search);   // 12/25 08時半 本丸の後の続きの段で南へ下りた後、登り道の印を選び直す の前後の比べ
const K1223SJ_OFF = typeof location !== 'undefined' && /[?&]k1223sj=0/.test(location.search);   // 12/23 17:55 障子堀の段で出丸の内から破れ口の真ん中の筋 z 177.5 で出る
const K1223MM_OFF = typeof location !== 'undefined' && /[?&]k1223mm=0/.test(location.search);   // 12/23 18:15 出丸の段の間宮を十秒で見限らない（bot）
const K1223OX_OFF = typeof location !== 'undefined' && /[?&]k1223ox=0/.test(location.search);   // 12/23 14:10 出丸の内の本人を破れ口と土橋の筋で外へ
const K1226YM_OFF = typeof location !== 'undefined' && /[?&]k1226ym=0/.test(location.search);   // 12/26 北へ出る h15 の本人を東の筋へ戻さない の前後の比べ
const K1212_DAI_OFF = typeof location !== 'undefined' && /[?&]k1212dai=0/.test(location.search);   // 12/12 出丸の外の本人を土橋の筋へ通す（daiMoveWay）の前後の比べ
const K1211_17_OFF = typeof location !== 'undefined' && /[?&]k1211_17=0/.test(location.search);   // 12/11 kaito_play_1211 の17 の前後の比べ
const K1212NS_OFF = typeof location !== 'undefined' && /[?&]k1212ns=0/.test(location.search);   // 12/12 段の守りを眠らせない の前後の比べ
const K1212HC_OFF = typeof location !== 'undefined' && /[?&]k1212hc=0/.test(location.search);   // 12/12 12:30 持ち場の味方の後ろの兵を上限で外す の前後の比べ
const K1219EDGE_OFF = typeof location !== 'undefined' && /[?&]k1219edge=0/.test(location.search);   // 12/19 一コマの終わりの端の寄せ の前後の比べ
const K1212MU_OFF = typeof location !== 'undefined' && /[?&]k1212mu=0/.test(location.search);
// 12/12 11時 持ち主（重さ・spawn_scan 描かず 406秒 212ms）：本丸の段の始めに二の丸の守り・康長の旗本・康郷の手・田中吉政の隊を一コマで作っていた。足軽と供は一コマ二人ずつ（?k1212q=0 で前）
const K1212GM_OFF = typeof location !== 'undefined' && /[?&]k1212gm=0/.test(location.search);   // 12/12 23時 開いた大手門のピンを門の内四m へ の前後の比べ
const K1212MW_OFF = typeof location !== 'undefined' && /[?&]k1212mw=0/.test(location.search);   // 12/12 23時 本人が十m 内なら康長は六十秒まで本人へ の前後の比べ
const K1219DG1_OFF = typeof location !== 'undefined' && /[?&]k1219dg1=0/.test(location.search);   // 12/19 19時 出丸の段の深手で本人を狙う城方を一人まで
const K1219HK_OFF = typeof location !== 'undefined' && /[?&]k1219hk=0/.test(location.search);   // 12/19 22:50 打って出る前の旗本・脱出の前の康郷の手の move を持ち場へ戻す
const K1219KG_OFF = typeof location !== 'undefined' && /[?&]k1219kg=0/.test(location.search);   // 12/19 21:50 退きになった康郷の手の重なりを落ち延びで消す
const K1219DR_OFF = typeof location !== 'undefined' && /[?&]k1219dr=0/.test(location.search);   // 12/19 21:45 続きの段の組は本人に一度来るまで崩れない
const K1219DF_OFF = typeof location !== 'undefined' && /[?&]k1219df=0/.test(location.search);   // 12/19 22:45 続きの段の遠い残り三人以下を落ち延びで外す
const K1223WG_OFF = typeof location !== 'undefined' && /[?&]k1223wg=0/.test(location.search);   // 12/23 03:40 続きの段の塀越しで動けない組を本人の側へ
const K1223YW_OFF = typeof location !== 'undefined' && /[?&]k1223yw=0/.test(location.search);
const K1225KSM_OFF = typeof location !== 'undefined' && /[?&]k1225ksm=0/.test(location.search);   // 12/25 13:40 虎口の段でも三人以下の寄せ手の残りを控えへ
const K1225HS_OFF = typeof location !== 'undefined' && /[?&]k1225hs=0/.test(location.search);   // 12/25 05:00 本丸の段で攻めの下知のまま行き先の無い三人以下の寄せ手の残りを控えへ   // 12/23 03:50 出丸の西の外の控えの見張りを障子堀の段にも・attack に戻った組を見張り直す
const K1223TK_OFF = typeof location !== 'undefined' && /[?&]k1223tk=0/.test(location.search);   // 12/23 04:40 隊から離れて動けない寄せ手の名のある将を隊の側へ
const K1223SG_OFF = typeof location !== 'undefined' && /[?&]k1223sg=0/.test(location.search);   // 12/23 09:50 陣に置き残された寄せ手の名無しも隊の側へ
const K1223UJ_OFF = typeof location !== 'undefined' && /[?&]k1223uj=0/.test(location.search);   // 12/23 07:45 道を外れた落ち延びの氏勝の手を城外へ
const K1223HG_OFF = typeof location !== 'undefined' && /[?&]k1223hg=0/.test(location.search);   // 12/23 13:40 本丸の段で隊から八十m 余り離れた名無しの足しを隊の側へ
const K1223NB_OFF = typeof location !== 'undefined' && /[?&]k1223nb=0/.test(location.search);   // 12/23 14:00 土橋の上の隊を出丸の破れ口へ戻さない
const K1223PY_OFF = typeof location !== 'undefined' && /[?&]k1223py=0/.test(location.search);   // 12/23 14:00 囲まれて歩けない本人の周りの味方を避けさせる
const K1223CY_OFF = typeof location !== 'undefined' && /[?&]k1223cy=0/.test(location.search);   // 12/23 22:20 控える使番が本人の道を空ける
const K1223UN_OFF = typeof location !== 'undefined' && /[?&]k1223un=0/.test(location.search);   // 12/23 22:25 打って出の引き上げを止めるのは本人の近くに兵がいる間だけ
const K1225SJ2_OFF = typeof location !== 'undefined' && /[?&]k1225sj2=0\b/.test(location.search);   // 12/25 21:45 障子堀の段も命半ばから本人を狙う城方は二人まで
const K1225PK3_OFF = typeof location !== 'undefined' && /[?&]k1225pk3=0\b/.test(location.search);   // 12/25 23:00 本人が十八m より遠い間は四十倍固い
const K1225PK2_OFF = typeof location !== 'undefined' && /[?&]k1225pk2=0\b/.test(location.search);   // 12/25 21:50 打って出た隊は本人が三人討つまで寄せ手の刃に六倍固い
const K1226UR_OFF = typeof location !== 'undefined' && /[?&]k1226ur=0\b/.test(location.search);   // 12/25 23:55 打って出た隊が馬出しの内の塀に当たる時は口の筋を歩いて本人の前へ
const K1226PC_OFF = typeof location !== 'undefined' && /[?&]k1226pc=0\b/.test(location.search);   // 12/26 04:45 引き上げを止めている間、塀の隔てない打って出た兵は本人へ詰める（馬出しの持ち場に留まらない）
const K1226NF_OFF = typeof location !== 'undefined' && /[?&]k1226nf=0\b/.test(location.search);   // 12/26 10:30 引き上げを止めている間、打って出た隊の者は一人で背を向けない
const K1226UP_OFF = typeof location !== 'undefined' && /[?&]k1226up=0\b/.test(location.search);   // 12/26 10:40 馬出しの隊は馬出しの内に組む（端の群れから歩かせない）
const K1226NR_OFF = typeof location !== 'undefined' && /[?&]k1226nr=0\b/.test(location.search);   // 12/26 00:50 打って出た隊は本人の八m 内に入るまで本人を目がける（十八m で手放して寄せ手と斬り合っていた）
const K1225PK_OFF = typeof location !== 'undefined' && /[?&]k1225pk=0/.test(location.search);   // 12/25 15:35 打って出た馬出しの隊は本人が三人討つまで引き上げない（七十五秒まで）
const K1223PY2_OFF = typeof location !== 'undefined' && /[?&]k1223py2=0/.test(location.search);   // 12/23 19:40 上の避けを障子堀の段（出丸の破れ口）にも
const K1223RD_OFF = typeof location !== 'undefined' && /[?&]k1223rd=0/.test(location.search);   // 12/23 18:50 土橋の上でも退き口の殿の伏せを出す
const K1223IY_OFF = typeof location !== 'undefined' && /[?&]k1223iy=0/.test(location.search);   // 12/23 16:50 南の尾根の徳川の備は構えて隊列を保つ
const K1224UB_OFF = typeof location !== 'undefined' && /[?&]k1224ub=0/.test(location.search);   // 12/24 07:00 打って出の馬出しの隊が尽きたら門の段へ・印を逃げていない兵に
const K1226MT_OFF = typeof location !== 'undefined' && /[?&]k1226mt=0/.test(location.search);   // 12/26 05:30 大手の堀の底に五秒落ちたままなら土橋へ引き上げる
const K1224WF_OFF = typeof location !== 'undefined' && /[?&]k1224wf=0/.test(location.search);   // 12/24 08:20 逆寄せの新手のピンを歩ける足元に
const K1224PS_OFF = typeof location !== 'undefined' && /[?&]k1224ps=0/.test(location.search);   // 12/24 09:45 道の下知で止まった味方の遠い兵の重なりを解く
const K1224HB_OFF = typeof location !== 'undefined' && /[?&]k1224hb=0/.test(location.search);   // 12/24 17:45 持ち場で控える秀次の後備えの遠い兵の重なりを解く（名で絞る）
const K1226HM_OFF = typeof location !== 'undefined' && /[?&]k1226hm=0\b/.test(location.search || '');   // 12/26 本丸の近くで move のまま進めない味方の組を控えに
const K1224RG_OFF = typeof location !== 'undefined' && /[?&]k1224rg=0/.test(location.search);   // 12/24 06:55 殿が尽きた後の印を本丸の奥に・二の手を待たず落城
const K1224DN_OFF = typeof location !== 'undefined' && /[?&]k1224dn=0/.test(location.search);   // 12/24 14:40 本丸・二の丸から南へ下りる時は口と坂を通す
const K1224WR_OFF = typeof location !== 'undefined' && /[?&]k1224wr=0/.test(location.search);   // 12/24 14:35 西の斜面の城兵の持ち場が出丸の西の土塁の際なら内へ
const K1224IY_OFF = typeof location !== 'undefined' && /[?&]k1224iy=0/.test(location.search);   // 12/24 04:40 南の尾根の徳川の備は史実で留まった備（共通の前進から外す）
const K1223UM_OFF = typeof location !== 'undefined' && /[?&]k1223um=0/.test(location.search);   // 12/23 16:20 馬出しの打って出は本人が斬り合うまで引き上げない
const K1223CF_OFF = typeof location !== 'undefined' && /[?&]k1223cf=0/.test(location.search);   // 12/23 12:55 着いた寄せ手の組を縦隊から槍の構えへ戻す
const K1224TF_OFF = typeof location !== 'undefined' && /[?&]k1224tf=0/.test(location.search);   // 12/24 04:00 描く遠さの外で道の途中に止まった寄せ手の組を持ち場へ据える
const K1223GA_OFF = typeof location !== 'undefined' && /[?&]k1223ga=0/.test(location.search);   // 12/23 08:45 道の終わりで着かない寄せ手の組を着いた事に
const K1223AR_OFF = typeof location !== 'undefined' && /[?&]k1223ar=0/.test(location.search);   // 12/23 06:40 行き先の七m 手前で詰まった味方の名無しの兵を着いた事に
// 12/23 10:50 UTC 持ち主（せっかち bot --mobile 1036 の 67秒 dai ★★「61秒 任務札が変わらず敵もいない」：描かずの数えで間宮康俊の隊が開戦から間宮一人＝共通の本物の兵の上限 150（units.js K1270）が
//   開戦の寄せ手の行列で埋まり、名の無い守兵を削っていた。間宮は独りで出丸の外へ歩き、本人は出丸の内で相手の居ないまま四十秒立った）→段ごとの守りの組（本人に当てる筋書きの組）は上限を越えても出す（共通の capKeep・刀根坂・戸次川と同じ）。?k1223ck=0 で前
const K1223CK_OFF = typeof location !== 'undefined' && /[?&]k1223ck=0\b/.test(location.search || '');
const CK = (n) => (K1223CK_OFF ? {} : { capKeep: n, ck0: n });
//   一コマ二人ずつの組（queue）は先にその場で作る将の分で capKeep が尽きるので、残りを積む時（queueSpawn）に capKeep を戻す（今福と同じ手）
function ckQueue(rt) {
  const A = rt.army; if (K1223CK_OFF || !A || !A.queueSpawn || A._ymCk) return;
  const qs = A.queueSpawn; A._ymCk = true;
  A.queueSpawn = function (g, list, done) { if (g && g.ck0) { g.capKeep = g.ck0; g.ck0 = 0; } return qs.call(this, g, list, done); };
  //   続きの段（toyotomi_more の五つの組・十二〜十四人）も共通の作りで立つので、組を作る時（addGroup）に capKeep を付ける（上限で二人ずつ立ち、本人の前で尽きて六十秒待った・せっかち 1051 の 510秒 honmaru）
  const ag = A.addGroup;
  A.addGroup = function (o) { if (o && o.team !== 0 && !o.capKeep && /^(土塁の鉄砲組|出丸の鉄砲組|堀底の伏兵|門の打って出|坂の侍|落ちる城兵)/.test(o.name || '')) o = { ...o, capKeep: 14 }; return ag.call(this, o); };
}
const K1219MC_OFF = typeof location !== 'undefined' && /[?&]k1219mc=0/.test(location.search);   // 12/19 19:20 続きの段の深手で本人を狙う城方の上限
const K1219DW_OFF = typeof location !== 'undefined' && /[?&]k1219dw=0/.test(location.search);   // 12/19 18:50 総掛かりで討つと決めた康長の六m の待ちに刻限
const K1219MW_OFF = typeof location !== 'undefined' && /[?&]k1219mw=0/.test(location.search);   // 12/19 康長のとどめは本人か総掛かりだけ の前後の比べ
// 12/19 11:30 UTC クラウド t09 の持ち主（10:55 の【未】：本丸の段で打って出た松田康長の旗本三十人余りが口の外の土橋 (24〜25,-76〜-78) に三十八〜四十組重なった★★）：
//   寄せ手の先手・田中吉政の隊の掛かる持ち場が土橋の上 (23,-77) なので、口から南口の筋 (22,-80)→(21,-68) を出る旗本がそこで寄せ手の背に詰まる。
//   打って出た後（F.honOut）は、寄せ手の持ち場を土橋の南の二の丸の内 (21,-68) へ下げ、旗本は橋を渡り切った所で斬り合う（?k1219hs=0 で前）
const K1219HL_OFF = typeof location !== 'undefined' && /[?&]k1219hl=0/.test(location.search);
const K1219HS_OFF = typeof location !== 'undefined' && /[?&]k1219hs=0/.test(location.search);
// 12/19 13時 UTC 持ち主 クラウド kaito2：康長が討たれて崩れた旗本が、北へ逃げて本丸の北の土塁の内 (26,-119) に十九〜二十四人・二十五〜二十九組重なり、九十秒余り止まった（本丸の口は南の一つだけ）。?k1219fl=0 で前
const K1219HP_OFF = typeof location !== 'undefined' && /[?&]k1219hp=0/.test(location.search);   // 本丸の内の守りを端の群れから歩かせない の前後の比べ
const K1223RL_OFF = typeof location !== 'undefined' && /[?&]k1223rl=0/.test(location.search);   // 本丸の外へ出た殿を落とす の前後の比べ
const K1224RF_OFF = typeof location !== 'undefined' && /[?&]k1224rf=0/.test(location.search);
const K1225TS_OFF = typeof location !== 'undefined' && /[?&]k1225ts=0\b/.test(location.search);   // 12/25 17:50 本人が本丸から遠い間、殿と二の手は寄せ手の刃に固い（本人の手で討つ）   // 12/24 11:15 殿の印に着いて三秒寄って来なければ一番近い殿を本人へ向ける
const K1225TS3_OFF = typeof location !== 'undefined' && /[?&]k1225ts3=0\b/.test(location.search);   // 12/25 19:50 本丸の内でも殿は寄せ手の刃に六倍固い
const K1225AR_OFF = typeof location !== 'undefined' && /[?&]k1225ar=0\b/.test(location.search);   // 12/25 20:00 殿の段の物差しは本人が本丸に着いてからの秒
const K1225TS1 = typeof location !== 'undefined' && /[?&]k1225ts=1\b/.test(location.search);   // 殿の固さを解く間合いを 17:50 の十五m に戻す の前後の比べ
const K1223GS_OFF = typeof location !== 'undefined' && /[?&]k1223gs=0/.test(location.search);   // 突き入りの前も▼で間宮を指す の前後の比べ
const K1219FL_OFF = typeof location !== 'undefined' && /[?&]k1219fl=0/.test(location.search);
const honAnchor = (F) => (F.honOut && !K1219HS_OFF ? { x: 21, z: -68 } : { x: 23, z: -77 });
const K1212Q = !(typeof location !== 'undefined' && /[?&]k1212q=0/.test(location.search));   // 12/12 総掛かりの刻限に康長を本人へ打って出させる の前後の比べ
if (isEn()) import('./i18n_yamanaka.js').then((m) => addEn(m.default)).catch(() => {});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 12/12 クラウド 山中城の持ち主：組の生きた数が n を越えるか（filter の入れ物を作らずに数える）
const YAM_C0 = { x: 0, z: 0 }, YAM_C1 = { x: 0, z: 0 };   // 毎コマの組の真ん中の置き場（center() の入れ物を作らない）
const YAM_NEAR = [];   // 出丸の段の囲みの数え（毎回の入れ物を作らない）
const K1212PI_OFF = typeof location !== 'undefined' && /[?&]k1212pi=0/.test(location.search);   // 12/12 19:35 道の新手の止まりを十五秒の動きで数える の前後の比べ
const K1212DG_OFF = typeof location !== 'undefined' && /[?&]k1212dg=0/.test(location.search);   // 12/12 19:30 出丸の段で命六割から本人を狙う城方を二人までに の前後の比べ
const yamLiveOver = (g, n, ok) => { let k = 0; for (const u of g.units) if (ok(u) && !u.gone && ++k > n) return true; return false; };
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// 東海道（城の中を通る土の道）。三島の側（南）から本丸の脇へ
const ROAD = [[34, 340], [24, 270], [14, 200], [10, 140], [10, 64], [10, 30], [14, -40], [24, -100], [30, -170]];
const SEAT = { x: 44, z: 228 };             // 豊臣秀次の本陣の床几。周囲五mの馬廻も南端236mの内へ収める。
const START = { x: 22, z: 220 };           // 地面の格子（groundHalf 240）と動ける所（moveLim 236）の内。前は 292 で、兵がみな z=176 の端に寄せられていた
const SIGN = { x: 0, z: 0, label: '', hideDistance: 3 };   // 関所の3：行き先の一歩手前（三〜六m）で▼を消さない（土橋・柵の前で印が消えたまま斬り合っていた）
// 曲輪（中心・半径・削った面の高さの足し）。切岸の縁は 10m で地形へ戻す。手本は docs/battle_refs/t09_yamanaka.md
//   seg：細長い曲輪（尾根に沿う）。rim：縁の内に盛る土塁の高さ（北条の城は石垣を使わない土の城）。gaps：土塁を切る虎口の点
const KURUWA = {
  // 岱崎出丸（間宮康俊）：街道の脇から三島の側へ尾根に沿って細長く延びる出丸。脇を畝堀（一の堀）が並ぶ
  dai: { x: -46, z: 176, r: 18, up: 1.6, seg: [-44, 146, -50, 212], rim: 1.5, gaps: [[-29, 176], [-44, 128]] },
  san: { x: 10, z: 14, r: 34, up: 1.2 },     // 三の丸（南の口は城攻めの部品の塀と枡形）
  ni: { x: 16, z: -46, r: 24, up: 1.6, rim: 1.5, gaps: [[16, -22], [21, -69]] },     // 二の丸
  hon: { x: 25, z: -106, r: 22, up: 2.2, rim: 1.7, gaps: [[24, -84]] },   // 本丸（松田康長）。北西の隅に天守櫓の高まり
  nishi: { x: -54, z: -50, r: 16, up: 1.4, rim: 1.3, gaps: [[-70, -50]] }, // 西の丸（まわりを障子堀が囲む）
  kita: { x: 46, z: -152, r: 15, up: 2.8, rim: 1.3, gaps: [[40, -138]] },  // 北の丸（本丸の奥の高み）
};
// 曲輪の芯（細長い曲輪は芯の線）への近さと、その点
function kNear(k, x, z) {
  if (!k.seg) return [Math.hypot(x - k.x, z - k.z), k.x, k.z];
  const [ax, az, bx, bz] = k.seg, dx = bx - ax, dz = bz - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t, pz = az + dz * t;
  return [Math.hypot(x - px, z - pz), px, pz];
}
// 障子堀：出丸と三の丸の間を東西に切る深い堀。底を格子の畝で仕切る（縦の畝の上だけを一列で渡れる）
const SHOJI = { x0: -40, x1: 60, z0: 90, z1: 110, depth: 4.6, cell: 6, rib: 0.7 };
const K1212BK_OFF = typeof location !== 'undefined' && /[?&]k1212bk=0\b/.test(location.search || '');
// 12/12 21:40 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 511秒 honmaru ★：松田康長の旗本二十五人が口の内の手前 (22,-88) で四十九組重なり、
//   口 (24,-84) の四m の見張りの外で詰まったまま打って出に移らなかった）：口の見張りを、口と内の手前（口から南口の奥への筋 (23,-89)）の二つの四m に広げる（?k1212kc=0 で前）
const K1220MV_OFF = typeof location !== 'undefined' && /[?&]k1220mv=0\b/.test(location.search || '');   // 12/20 03:20 出丸の西で止まった move の組も控えへ
const K1226FH_OFF = typeof location !== 'undefined' && /[?&]k1226fh=0\b/.test(location.search || '');   // 12/26 木村の手・後備えを虎口の段まで武将に付けて歩かせない
// 武将に付いて歩いていた途中なら、その場で構えに戻す（歩けのまま行き先へ詰まらせない）。いつも真を返す
function yamFollowStop(g) {
  if (g._fjMoving && g.order === 'move') { const c = g.center?.(); g.order = 'hold'; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; if (c) g.anchor = { x: c.x, z: c.z }; }
  return true;
}
const K1220ST_OFF = typeof location !== 'undefined' && /[?&]k1220st=0\b/.test(location.search || '');   // 12/20 04:00 出丸の西で十五秒止まった寄せ手は狙いが近くても控えへ
const K1220EN_OFF = typeof location !== 'undefined' && /[?&]k1220en=0\b/.test(location.search || '');   // 12/20 04:50 落城の後に止まった敵の攻めの組は構えさせる
const K1223ST_OFF = typeof location !== 'undefined' && /[?&]k1223st=0\b/.test(location.search || '');   // 12/23 組から離れて止まった味方の者を組へ寄せる
const K1223DW_OFF = typeof location !== 'undefined' && /[?&]k1223dw=0\b/.test(location.search || '');   // 12/23 出丸の西の柵の外の本人（bot）は南の端を回る
const K1220WS_OFF = typeof location !== 'undefined' && /[?&]k1220ws=0\b/.test(location.search || '');   // 12/20 01:40 斜面の城兵を持ち場で待たせる
const K1212YW_OFF = typeof location !== 'undefined' && /[?&]k1212yw=0\b/.test(location.search || '');
const K1212KC_OFF = typeof location !== 'undefined' && /[?&]k1212kc=0\b/.test(location.search || '');
function k1212Kuchi(p) { return Math.hypot(p.x - 24, p.z + 84) < 4 || (!K1212KC_OFF && Math.hypot(p.x - 23, p.z + 89) < 4); }
const CROSS_X = 10;                          // 渡る筋（縦の畝の一つ。道の筋）
SHOJI.cx = CROSS_X;
// 岱崎出丸の東の柵の前の障子堀（史実：出丸の前も障子堀・畝堀で囲まれていた。始めの25秒に出丸へ寄る所の目の前に見える）。
//   南北に長い堀を二つ。間（z 170〜182）は掘らずに土橋として残し、寄せ手はそこを通って柵へ寄る
//   出丸の脇の堀は、史跡の一の堀と同じ畝堀（une：堀を横切る畝だけが梯子のように並ぶ。縦の畝は無い）
const SHOJI_DAI = [
  { x0: -27, x1: -12, z0: 140, z1: 169, depth: 3.4, cell: 5, rib: 0.6, cx: 140, alongZ: true, une: true },
  { x0: -27, x1: -12, z0: 183, z1: 210, depth: 3.4, cell: 5, rib: 0.6, cx: 183, alongZ: true, une: true },
];
// 城の奥の堀（見せるだけ・遊びの筋の外）：西の丸を囲む障子堀（史跡でいちばん名高い格子の堀）と、二の丸と本丸の間の畝堀。
//   本丸の堀は、二の丸から攻め上る筋（x 17〜27）を土橋として掘り残す（gap）
const SHOJI_OKU = [
  { x0: -78, x1: -30, z0: -31, z1: -20, depth: 4.2, cell: 5.5, rib: 0.6, cx: -78 },
  { x0: -36, x1: -25, z0: -72, z1: -31, depth: 4.2, cell: 5.5, rib: 0.6, cx: -72, alongZ: true },
  { x0: -78, x1: -36, z0: -80, z1: -70, depth: 4.2, cell: 5.5, rib: 0.6, cx: -78 },
  { x0: -8, x1: 52, z0: -83, z1: -74, depth: 3.8, cell: 5, rib: 0.6, cx: -8, une: true, gap: [16, 28] },
];
const ALL_HORI = [SHOJI, ...SHOJI_DAI, ...SHOJI_OKU];
// 三の丸の大手：枡形虎口・横矢・畝堀・切岸・逆茂木（城攻めの共通部品）
const SP = siegePlan({ x: 10, z: 48, rot: 0, W: 26, koguchi: 'masu', turn: 1,
  yokoya: { at: 14, w: 6, d: 4 }, moat: { w: 8, depth: 3.4, une: 4 }, kirigishi: 1.4,
  umadashi: { kind: 'kaku', r: 5, moatW: 3, depth: 2.2, bank: 0.9 }, sakamogi: { at: 5 }, shiyori: false });
// 対岸の柵は z=87。集合点をその手前へ置くと、開口から出た兵まで柵へ戻される。
// 馬出しの左右へは、柵の内側を横に進んでから口へ回る。
for (const mouth of SP.at.mouths) mouth.far.z = Math.min(mouth.far.z, SHOJI.z0 - 5);
const SP_H = siegeHeight(SP);
// 大手門から本丸への攻め上りの筋：門・枡形の中・東へ折れた櫓門の外・三の丸・二の丸の虎口・本丸の土橋（枡形は東へ折れる。turn 1）
const UP_ROUTE = [[SP.x, SP.z], [SP.x, SP.z - 4.5], [SP.x + 9, SP.z - 3], [SP.x + 9, SP.z - 20], [16, -20], [16, -46], [21, -68], [22, -80], [24, -84], [25, -94]];
// 11/18 クラウド（K358）：枡形（x 5〜15・z 40〜48、内の口は東の z 42）の中で、z だけを見て次の点へ送ると南の塀越しの点を指し、act bot と印が塀に当たって止まった。
//   今の点が塀の向こうなら、塀の無い隣の点（先・後）へ替える
function upRouteFix(rt, p, i) {
  const A = rt.army, W = rt.world; if (!A?.wallBetween || !W) return i;
  const at = (q) => ({ x: q[0], y: W.heightAt(q[0], q[1]), z: q[1] }), me = { x: p.x, y: W.heightAt(p.x, p.z), z: p.z };
  if (!A.wallBetween(me, -1, at(UP_ROUTE[i]))) return i;
  if (i + 1 < UP_ROUTE.length && !A.wallBetween(me, -1, at(UP_ROUTE[i + 1]))) return i + 1;
  for (let k = i - 1; k >= Math.max(0, i - 3); k--) if (!A.wallBetween(me, -1, at(UP_ROUTE[k]))) return k;
  return i;
}
// 12/26 JPjoy K1325：三の丸の (19,28) から次の (16,-20) は四十八m あり、下の「覚えた点から四十m より離れたら選び直す」が、曲がりを正しく送った直後から毎回働いた。
//   (19,28) から二m半より離れると (19,28) へ戻り、二m半の内へ戻ると (16,-20)＝▼が毎コマ行き来して本人が (19,25.5) で止まり打ち切り負け（描かずの歩き三回中三回）。
//   二m半〜三m で止まった元の九百秒も同じ所。一つ前の点との間の筋から八m より離れた時だけ選び直す。?k1226sr=0 で前
const K1226SR = !/[?&]k1226sr=0\b/.test(globalThis.location?.search || '');
function upRouteOff(p, i) {
  const b = UP_ROUTE[i], a = UP_ROUTE[i - 1];
  if (!(Math.hypot(p.x - b[0], p.z - b[1]) > 40)) return false;
  if (!K1226SR || !a) return true;
  const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a[0] - dx * k, p.z - a[1] - dz * k) > 8;
}
// 大手の往復は同じ折れを通す。休息のたびに道の配列を作り直さない。
const OTE_ROUTE = [SP.at.mouths[1].lane, SP.at.mouths[1].outer, SP.at.mouths[1].inner,
  SP.at.uma, SP.at.bridgeOut, SP.at.bridgeIn, SP.at.gateOut, SP.at.plaza];
// 主人公だけ先へ進んでも、後続がまだ通っていない門・虎口を飛ばさない。
// 下知を替える時だけ道に継ぎ足し、後列に必要な通過済みの折れも残す。毎コマは作らない。
function continuePath(g, route) {
  // 討たれた者の空席を残すと、生きた後列の持ち場が何十mも手前に残る。
  // 下知の切替時だけ列を詰め、古い持ち場と足並み待ちを持ち越さない。
  let slot = 0;
  for (const u of g.units) if (cnt(u) && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget) { u.slot = slot++; u.aiT = 0; }
  g._slotFit = null; g._mix = null; g._tailCheckAt = 0; g._waitT = 0;
  // 後列の持ち場も通って来た折れに沿わせる。先頭の通過済みの点を消すと、
  // まだ堀や門の手前にいる兵が、切岸を横切る一直線の持ち場へ向かってしまう。
  // 到着後に迎撃へ替わっていても、後列が通る畝・柵の口は残す。
  const following = g.path?.length;
  const history = following ? g.path : [[g.anchor.x, g.anchor.z]];
  const index = following ? g.pathIdx || 0 : 1;
  g.path = [...history, ...route].map((p) => p.slice());
  g.pathIdx = index;
  g.roadColumn = true; g.followColumnRoad = true;
  g.order = 'path';
}
// 味方の新手（frontFill）を先手と同じ畝で渡らせ、route へ続かせる（一枚表③：大手の段で本人の後ろに誰も続かない）
function shinteFollow(rt, pts) {
  const F = rt.flags;
  for (const g of rt.army.groups || []) {
    if (!g || g.team !== 0 || g.name !== '味方の新手' || g.routed || !g.units?.some((u) => cnt(u) && !u.gone) || F.toyo.includes(g)) continue;
    const c = g.center();
    // 11/18 09:25 UTC 持ち主 クラウド kaito2（act bot 397秒：出丸の内（-49,194）にいた新手十人が、馬出しの段で柵と土塁の中の道を進めず三十六組重なった）：
    //   出丸の内に残る新手は、本人が九十m より遠ければ出丸の守りに残ったと見て陣へ下げる（本人の目の届かない所で重なったまま残さない）
    const P = rt.player.u.pos;
    if (kNear(KURUWA.dai, c.x, c.z)[0] < KURUWA.dai.r + 2 && Math.hypot(c.x - P.x, c.z - P.z) > 90) { for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); continue; }
    g.stay = false; g.historicalOrders = true; g.formation = 'column'; g.colW = 2; g.march = false; g.speed = 3; g.anchor = { x: c.x, z: c.z };
    g.path = c.z > SHOJI.z0 - 1 ? [[c.x, c.z], [CROSS_X, SHOJI.z1 + 10], [CROSS_X, SHOJI.z0 - 1], [CROSS_X, SHOJI.z0 - 5]] : [[c.x, c.z]];
    // 11/18 クラウド kaito2（act bot 602秒）：出丸の内（-40,193）にいた新手十一人が、出丸の脇の畝堀を斜めに横切る道で堀の法に当たり、本丸の段まで四十五組重なって止まった。
    //   出丸の内から出る時は、土橋（z 176）を東へ渡ってから先へ続く
    if (c.x < -27 && g.path.length > 1 && (c.x < -56 || crossesDaiMoat(c, { x: g.path[1][0], z: g.path[1][1] }))) g.path.splice(1, 0, [Math.min(c.x, -32), 176], [-6, 176]);
    // 11/18 タ四：出丸の西の縁（x<-56）の新手九人が馬出しの段で重なった（bot 436秒 -62,176）→縁からも土橋へ出る
    g.pathIdx = 1;
    continuePath(g, pts);
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 24; };
    F.toyo.push(g);
  }
}
const HOJO = { flag: 'hojo', armor: 0x2e2a26, hatColor: 0x1e1b18, lace: 0x5a4632, cloth: 0x6a5a40 };
const TOYO = { flag: 'toyotomi' };   // 秀次の本陣・中村一氏の手（中村の紋は確かな物が無く、主家の桐）
// 先手の諸将は自家の旗で寄せる（一柳の釘抜・山内の丸に三つ柏・堀の旗。textures。豊臣の旗だけで揃えない）
// 11/18 クラウド kaito2（⑥ 200秒の写真：味方の具足がみな同じ黒で家の見分けがつかない）：縅の糸を家ごとに替える（紺・茶・萌黄の暗い色。
//   家ごとの縅の色の確かな出所は無く、姉川の浅井・朝倉と同じく当世具足に多い暗い糸色から選んだ。北条の茶の縅とは重ならない）
const ICHI = { flag: 'kuginuki', lace: 0x2c3552 }, YAMA = { flag: 'kashiwa', lace: 0x5c2a22 }, HORI = { flag: 'hori', lace: 0x3c4a2e };

const NAT = (x, z) => (demSample(DEM, x, z) - 100) * 0.6;
function kuruwaH(x, z, h) {
  for (const k of Object.values(KURUWA)) {
    const [d, px, pz] = kNear(k, x, z);
    if (d > k.r + 10) continue;
    const top = NAT(px, pz) + k.up;
    h += (top - h) * (1 - sstep(k.r, k.r + 10, d));
    // 縁の内に盛った土塁（幅 7m ほど・上は丸い）。虎口の所は切る
    if (k.rim && d > k.r - 7.5 && d < k.r + 0.5) {
      let g = 1;
      for (const [gx, gz] of k.gaps || []) g = Math.min(g, sstep(4, 8, Math.hypot(x - gx, z - gz)));
      const u = (d - (k.r - 3.5)) / 3.8;
      if (u > -1 && u < 1) h += k.rim * (1 - u * u) * g;
    }
  }
  return h;
}
function shojiH(x, z, S = SHOJI) {
  if (x < S.x0 - 3 || x > S.x1 + 3 || z < S.z0 - 3 || z > S.z1 + 3) return 0;
  const ex = Math.min(x - S.x0, S.x1 - x), ez = Math.min(z - S.z0, S.z1 - z);
  let edge = sstep(-3, 1.2, Math.min(ex, ez));           // 法（のり）は急
  // 土橋（gap）：掘り残した土の道
  if (S.gap) { const u = S.alongZ ? z : x; edge *= 1 - Math.min(sstep(S.gap[0] - 2.5, S.gap[0] + 0.5, u), 1 - sstep(S.gap[1] - 0.5, S.gap[1] + 2.5, u)); }
  let dig = S.depth * edge;
  // 縦の畝（南北の筋）と横の畝（東西の中ほど）：上は堀の縁から 0.8m 下
  //   alongZ の堀（南北に長い）は、畝の向きを入れ替える。畝堀（une）は堀を横切る畝だけ
  const q = (((S.alongZ ? z : x) - S.cx) % S.cell + S.cell) % S.cell, dv = Math.min(q, S.cell - q);
  const v = S.alongZ ? x : z, mid = S.alongZ ? (S.x0 + S.x1) / 2 : (S.z0 + S.z1) / 2;
  const qh = ((v - mid) % S.cell + S.cell) % S.cell;
  const dh = S.une ? 99 : Math.min(qh, S.cell - qh);
  const rib = Math.max(1 - sstep(S.rib, S.rib + 0.6, dv), 1 - sstep(S.rib, S.rib + 0.6, dh));
  dig -= rib * (S.depth - 0.8) * edge;
  return -Math.max(0, dig);
}
const inShoji = (x, z, pad = 0, S = SHOJI) => x > S.x0 - pad && x < S.x1 + pad && z > S.z0 - pad && z < S.z1 + pad;
// 土橋へ向かう途中で対岸の敵を見つけても、畝堀を斜めに横切って追わない。
// 攻撃の間合いに入った敵は迎え撃てるよう、移動が要る時だけ使う。
function crossesDaiMoat(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const S of SHOJI_DAI) {
    let lo = 0, hi = 1;
    if (dx === 0) { if (a.x <= S.x0 || a.x >= S.x1) continue; }
    else { const t0 = (S.x0 - a.x) / dx, t1 = (S.x1 - a.x) / dx; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
    if (dz === 0) { if (a.z <= S.z0 || a.z >= S.z1) continue; }
    else { const t0 = (S.z0 - a.z) / dz, t1 = (S.z1 - a.z) / dz; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
    if (lo < hi) return true;
  }
  return false;
}
// 堀へ押し出された兵は先に岸へ戻す。岸と土橋を斜めに結ぶと法に当たり続ける。
function daiApproach(u) {
  const p = u.pos;
  if (p.x <= -30 || Math.abs(p.z - 176) <= 3) return null;
  const q = u._daiApproach || (u._daiApproach = { x: 0, z: 0 });
  q.x = p.x > -19.5 ? -6 : -32;
  q.z = p.x > -29 && p.x < -10 ? p.z : 176;
  return q;
}
// 軽い移動では攻城の行き先が省かれ、後列が東岸の持ち場で止まっていた。
// 出丸を攻める味方だけ、近い兵と同じ土橋・破れ口を使う。壁の当たりは残す。
function daiMoveWay(army, u, want) {
  const g = u.group;
  // 11/12 クラウドさ：本人が対岸の柵（z=87）の堀の側にいて行き先が柵の内なら、柵の口（畝の正面）を通す。
  //   まっすぐ柵へ歩くと、act bot は（21,88）で柵に押し付いたまま十分止まった。
  if (u.isPlayer && want.z < SHOJI.z0 - 3 && u.pos.z > SHOJI.z0 - 3.5 && u.pos.z < SHOJI.z0 + 2 &&
      Math.abs(u.pos.x - CROSS_X) > 1.2 && army.wallBetween(u.pos, -1, want)) {
    const q = u._rimMouth || (u._rimMouth = { x: 0, z: 0 });
    q.x = CROSS_X; q.z = Math.abs(u.pos.x - CROSS_X) > 1.5 ? SHOJI.z0 - 1 : SHOJI.z0 - 6;
    return q;
  }
  // 12/12 07:55 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 1080秒 任務失敗：出丸の段の間、本人が出丸の北東の柵の角の外・一の堀の中 (-29,184) で
  //   柵の内の間宮へまっすぐ歩き続け、千秒押し付いた＝行き先のピンへ歩けた 21/211）：本人が出丸の東の外（堀・東岸）から柵の内へ向かう時は、
  //   まず土橋の筋（z 176）へ寄り、土橋の上を西へ渡って破れ口から入る（寄せ手の隊の道 g.path と同じ筋）。?k1212dai=0 で前
  if (u.isPlayer && !K1212_DAI_OFF && u.pos.x > -31 && u.pos.x < 4 && u.pos.z > 150 && u.pos.z < 205 &&
      kNear(KURUWA.dai, want.x, want.z)[0] < KURUWA.dai.r && (army.wallBetween(u.pos, -1, want) || crossesDaiMoat(u.pos, want))) {
    const q = u._daiBridgeWay || (u._daiBridgeWay = { x: 0, z: 0, botRadius: 1 });
    //   土橋に面した柵の一枚（破れ口）は z 174〜182。z 176 の筋で入ると、破れていない南の一枚（z 166〜174）の端に当たり五十秒うろついた（描かずの探り）→筋は z 177.5
    if (u.pos.x < -26.5 && Math.abs(u.pos.z - 177.5) > 2) { q.x = -23; q.z = u.pos.z; }   // 柵の線（x −28）に沿って立つ時は、先に東へ一歩離れる（柵の角を斜めに抜けない）
    else if (Math.abs(u.pos.z - 177.5) > 2) { q.x = clamp(u.pos.x, -24, -8); q.z = 177.5; }
    else { q.x = -34; q.z = 177.5; }
    return q;
  }
  // 12/23 14:10 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1326 の一戦目 ★★ 障子堀の段 173〜600秒：本人が出丸の内の破れ口の南の角 (-33,174) で
  //   障子堀のピン (10,85) へ斜めに歩き続け、破れていない柵の一枚に押し付いたまま四百秒＝任務の札が変わらず切り上げ。上の筋は外→内だけで、内→外が無かった）：
  //   本人が出丸の内から出丸の外へ向かう時は、破れ口の筋（z 177.5）へ寄ってから土橋の上を東の端 (-4) まで渡り、そこから行き先へ（?k1223ox=0 で前）
  if (u.isPlayer && !K1212_DAI_OFF && !K1223OX_OFF && u.pos.z > 150 && u.pos.z < 205 && kNear(KURUWA.dai, want.x, want.z)[0] > KURUWA.dai.r + 4) {
    const inDai = u.pos.x < -27.5 && kNear(KURUWA.dai, u.pos.x, u.pos.z)[0] < KURUWA.dai.r + 2;
    const onBridge = !inDai && u.pos.x < -6 && Math.abs(u.pos.z - 177) < 5;
    // K1325（12/26 JPjoy）：北へ出る h15（段1 の西の口 (-52,70)）は、塀も堀も無い北へ歩くたびに筋 z 177.5 へ戻されて出丸から出られなかった。
    //   h15 の世界の印（northOut）がある時だけ、行き先が出丸より東でなければ、塀か堀に当たる時しか筋へ寄せない（t09 は印が無いので前と同じ）。?k1226ym=0 で前
    const lane = !(!K1226YM_OFF && army.world?.def?.northOut && !(want.x > KURUWA.dai.x + KURUWA.dai.r));
    if ((inDai && (army.wallBetween(u.pos, -1, want) || crossesDaiMoat(u.pos, want) || (lane && Math.abs(u.pos.z - 177.5) > 2.5))) || (onBridge && (crossesDaiMoat(u.pos, want) || (!K1223OX2_OFF && army.wallBetween(u.pos, -1, want))))) {
      const q = UX(u)._daiOutWay || (UX(u)._daiOutWay = { x: 0, z: 0, botRadius: 1 });
      if (inDai && Math.abs(u.pos.z - 177.5) > 2) { q.x = Math.min(u.pos.x, -31); q.z = 177.5; }
      else { q.x = -4; q.z = 177.5; }
      return q;
    }
    // 12/25 20:05 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1954 二戦目：障子堀の段で本人が出丸の柵の外・土橋の南の畝堀の北西の角 (-27,169) に
    //   立ち、障子堀のピン (10,85) へ斜めに堀を横切ろうとして九百秒押し付き刻限負け。出丸の内（x<-27.5）でも土橋の上（z 172〜182）でもない隙間だった）
    //   →出丸の外の土橋の南の際から堀を横切る向きなら、先に北の土橋の筋（z 177.5）へ上がる（そこから上の土橋の筋で東の端へ）。?k1225mo=0 で前
    if (!K1225MO_OFF && !inDai && !onBridge && u.pos.x > -31 && u.pos.x < -6 && u.pos.z > 163 && u.pos.z < 183 && crossesDaiMoat(u.pos, want)) {
      const q = UX(u)._daiOutWay || (UX(u)._daiOutWay = { x: 0, z: 0, botRadius: 1 });
      q.x = Math.max(-26, Math.min(-8, u.pos.x)); q.z = 177.5;
      return q;
    }
  }
  // K1325（12/26 JPjoy）：h15 の「二の丸の脇」の段で、本人が二の丸の南の切り立った段（x 0〜10・z −18〜−22 は立てない）へまっすぐ歩いて刻限負けした。
  //   二の丸の南の口 (16,−22) の筋へ寄ってから北へ（h15 だけ。?k1226ym=0 で前）
  if (u.isPlayer && !K1226YM_OFF && army.world?.def?.northOut && u.pos.z > -26 && u.pos.z < -8 && u.pos.x > -6 && u.pos.x < 30 &&
      want.z < -26 && want.x > -14 && want.x < 40) {
    const q = UX(u)._niInWay || (UX(u)._niInWay = { x: 0, z: 0, botRadius: 1 });
    q.x = 16; q.z = Math.abs(u.pos.x - 16) > 1.5 ? -12 : -28;
    return q;
  }
  // 12/24 14:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1307 二戦目 386秒 honmaru ★★「前へ進もうとしても進めない」本人 (18,-89)・行き先 (-23,-10)）：
  //   本丸の口の内から南の三の丸の方へまっすぐ歩き、本丸の土塁に押し付いた。本人が本丸・二の丸から曲輪の外の南へ向かう時は、
  //   上りの筋（UP_ROUTE）を逆に、本丸の口 (24,-84)・坂 (21,-68)・二の丸の口 (16,-22)・坂の下 (16,-8) と通す（?k1224dn=0 で前）
  if (u.isPlayer && !K1224DN_OFF && u.pos.z < -10 && want.z > u.pos.z + 8) {
    const P = u.pos, q = UX(u)._dnWay || (UX(u)._dnWay = { x: 0, z: 0, botRadius: 1 });
    const inHon = kNear(KURUWA.hon, P.x, P.z)[0] < KURUWA.hon.r + 1 && P.z < -85, inNi = kNear(KURUWA.ni, P.x, P.z)[0] < KURUWA.ni.r + 1;
    if (inHon && kNear(KURUWA.hon, want.x, want.z)[0] > KURUWA.hon.r + 2) {
      if (Math.abs(P.x - 24) > 1.5 || P.z < -92) { q.x = 24; q.z = -89; } else { q.x = 23; q.z = -80; }
      return q;
    }
    if (P.z < -70 && P.z >= -85 && Math.abs(P.x - 22) < 6) { q.x = 21; q.z = -66; return q; }
    if (inNi && P.z < -21 && kNear(KURUWA.ni, want.x, want.z)[0] > KURUWA.ni.r + 2) {
      if (army.wallBetween(P, -1, want) || want.z > -20) {
        if (army.wallBetween(P, -1, { x: 16, z: -20 })) { q.x = 16; q.z = -46; } else { q.x = 16; q.z = -18; }
        return q;
      }
    }
    if (P.z >= -21 && P.z < -9 && Math.abs(P.x - 16) < 5 && want.z > -9) { q.x = 16; q.z = -6; return q; }
  }
  if (!(u.farSim || u.qualityAbstract) || u.isPlayer || u.fleeing || u.stdHeld ||
      g?.team !== 0 || g.order !== 'assault' || !g.assault?.gateOnly) return want;
  const to = g.assault(u);
  if (!to) return want;
  if (!to.isStruct) return to;
  if (to.alive === false || to.opened || to.noTarget) return want;
  const q = u._daiWallApproach || (u._daiWallApproach = { x: 0, z: 0 });
  army.targetPoint(to, u, q);
  // 軽い兵は柵を攻撃しない。柵の手前で待ち、近い処理へ戻った兵が破る。
  const dx = u.pos.x - q.x, dz = u.pos.z - q.z, d = Math.hypot(dx, dz);
  if (d < 1.8) { q.x = u.pos.x; q.z = u.pos.z; }
  else { q.x += dx / d * 1.8; q.z += dz / d * 1.8; }
  return q;
}
function height0(x, z) {
  let h = kuruwaH(x, z, NAT(x, z)) + SP_H(x, z);
  for (const S of ALL_HORI) h += shojiH(x, z, S);
  return h;
}
// 二の丸の虎口から本丸の虎口へ上る坂（畝堀の土橋の上）。切岸の段（8m で 6m 上がる）を、登れる坂にならす
const RAMP = { x: 22, w: 3.5, z0: -66, z1: -92 };
// 12/05 06:30 UTC 持ち主 クラウド kaito2（描かずの探り：本丸の段で中村一氏・山内一豊・田中吉政・堀秀政の隊が三の丸から二の丸の虎口（16,-20）の下で
//   九十秒詰まり、一人ずつ切岸（z −14〜−24 で 12m・一番急な所は 2m で 4m）をよじ登っていた。act bot 二戦とも「止まり」（17,-20〜-30）に出た）：
//   三の丸から二の丸の虎口へ上る登り道（UP_ROUTE の (16,-20)→(16,-46)）も、本丸の坂と同じく幅七m だけ登れる坂にならす。脇の切岸はそのまま
const RAMP2 = { x: 16, w: 3.5, z0: -10, z1: -30 };
function rampH(R, h, x, z) {
  const dx = Math.abs(x - R.x);
  if (dx > R.w + 3 || z > R.z0 || z < R.z1) return h;
  const t = (R.z0 - z) / (R.z0 - R.z1), a = height0(R.x, R.z0), b = height0(R.x, R.z1);
  const k = 1 - sstep(R.w, R.w + 3, dx);
  return h + (a + (b - a) * t - h) * k;
}
function height(x, z) {
  return rampH(RAMP2, rampH(RAMP, height0(x, z), x, z), x, z);
}
// 障子堀の畝の形（地面の格子は 3.3m で細い畝を描けないので、畝の土の背を形で足す。見た目だけ・一つの形にまとめて一回で描く）
//   畝ごとに、上が細く裾の広い土の背（台形の断面）を、堀の縁の高さに沿って続ける。色は関東ローム（赤みの土）
function shojiRibs(...a) { return drainSteps(shojiRibsK(...a)); }
function* shojiRibsK(rt) {
  const pos = [], col = [], uvs = [], idx = [];
  const rim = (x, z) => kuruwaH(x, z, NAT(x, z)) + SP_H(x, z);
  // 三島市の発掘記録（docs/battle_refs/t09_yamanaka.md）に沿う、まっすぐな畝と丸い背。
  //   断面を左右対称に揃え、頂点ごとの揺れで尖った塊を作らない。土の絵（bankTex）を張り、色は赤い関東ローム、
  //   底ほど湿って暗く、背は乾いて明るい（平らな茶色の板に見せない）
  const PROF = [[-1, 0], [-0.62, 0.34], [-0.34, 0.74], [-0.12, 0.97], [0.12, 0.97], [0.34, 0.74], [0.62, 0.34], [1, 0]];
  const hz = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const rib = (ax, az, bx, bz, wTop, wBot, tone, S) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.1));
    const nx = -(bz - az) / L, nz = (bx - ax) / L, NP = PROF.length;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      let v = 0, px = 0, py = 0;
      for (let k = 0; k < NP; k++) {
        const [f, hgt] = PROF[k];
        const half = Math.abs(f) <= 0.12 ? wTop * 0.6 : wTop + (wBot - wTop) * (1 - hgt);
        const off = Math.sign(f) * half, px0 = x + nx * off, pz0 = z + nz * off;
        // 岸では掘る深さを地形と同じ割合で閉じる。一定の断面を途中で切ると土の壁になる。
        const bank = sstep(-3, 1.2, Math.min(px0 - S.x0, S.x1 - px0, pz0 - S.z0, S.z1 - pz0));
        const y = rim(px0, pz0) - ((S.depth + 0.1) * (1 - hgt) + 0.8 * hgt) * bank;
        if (k) v += Math.hypot(off - px, y - py) / 3; px = off; py = y;
        pos.push(x + nx * off, y, z + nz * off); uvs.push(L * t / 3 + tone * 0.37, v);
        // 色：底は湿った濃い赤土、背は乾いて白っぽく、ところどころ枯れ草の黄
        // 11/8 critic60 山中 23：切岸の上が白っぽいのっぺりした板に見えた。乾いた背の明るみを抑え、関東ロームの赤土の色に寄せる
        const wet = 1 - hgt, r1 = hz(i * 3 + k, tone + 1), dry = hgt > 0.9 ? 0.05 : 0;
        let c = [1.16 - wet * 0.26 + dry, 0.8 - wet * 0.22 + dry * 0.9, 0.58 - wet * 0.18 + dry * 0.7];
        if (hgt > 0.3 && r1 > 0.78) c = [c[0] * 0.92, c[1] * 1.0, c[2] * 0.72];
        const k2 = 0.9 + r1 * 0.18; col.push(c[0] * k2, c[1] * k2, c[2] * k2);
      }
      if (i < n) {
        const a = base + i * NP, b = a + NP;
        for (let p = 0; p < NP - 1; p++) idx.push(a + p, a + p + 1, b + p, a + p + 1, b + p + 1, b + p);
      }
    }
  };
  let tone = 0;
  yield 1; for (const S of ALL_HORI) {
    yield 1; const [u0, u1, v0, v1] = S.alongZ ? [S.z0, S.z1, S.x0, S.x1] : [S.x0, S.x1, S.z0, S.z1];
    const P = (u, v) => (S.alongZ ? [v, u] : [u, v]);
    const wT = S.rib * 0.9, wB = S.rib + 1.5, G = S.gap;
    for (let u = S.cx + Math.ceil((u0 + 0.8 - S.cx) / S.cell) * S.cell; u < u1 - 0.8; u += S.cell) {
      if (G && u > G[0] - 2.5 && u < G[1] + 2.5) continue;
      // 外縁に近い畝は裾も堀の内へ収める。背だけ収めると裾が曲輪へ突き出す。
      rib(...P(u, v0 - 3), ...P(u, v1 + 3), wT, Math.min(wB, u - u0, u1 - u), tone++, S);
    }
    if (S.une) continue;
    const vm = (v0 + v1) / 2;
    for (let v = vm + Math.ceil((v0 + 0.8 - vm) / S.cell) * S.cell; v < v1 - 0.8; v += S.cell)
      rib(...P(u0 - 3, v), ...P(u1 + 3, v), wT, Math.min(wB, v - v0, v1 - v), tone++, S);
  }
  yield 1; const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: bankTex(), side: THREE.DoubleSide }));
  m.receiveShadow = true;
  // 12/09 クラウドし（okashii_1000 の988・989「土塁の中にカメラが入り、黒い弓形の土だけ」）：畝の形は裾が幅 rib+1.5 あり、
  //   高さの表（shojiH）の畝より太い。堀の底では高さの表は底なのに、カメラが畝の裾の中へ入り裏から暗い弓形が映った。
  //   畝の形をカメラの当たり（camBlock）にして手前へ寄せる（腰より低い当たりは player_view が外すので曲輪の上では効かない）。?k989=0 で前
  yield 1; if (typeof location === 'undefined' || !/[?&]k989=0(&|$)/.test(location.search)) m.userData.camBlock = true;
  m.userData.shojiRib = true;
  rt.scene.add(m);
  if (typeof location === 'undefined' || !/[?&]k981=0(&|$)/.test(location.search)) shojiSkin(rt, rim);
  return m;
}
// 12/10 クラウドす（okashii_1000 の981「障子堀の段なのに堀が絵に無く、ただの草地」）：地面の色は草・土・泥の割合にしか効かず、
//   堀の底と法は共用の土の写真の薄い灰茶で、まわりの草地と同じ明るさだった。手前の縁から先は対岸の法の上の一〜二m しか見えず、
//   出丸から寄る間（堀の十五〜六十m 手前）は堀が草地に溶けて読めなかった（描かずの探り _k981_shoji_probe.mjs 携帯 122〜128秒）。
//   描いた地面が縁より 0.25m 以上低い所（堀の法と底）だけ、描く三角面の 0.07m 上に掘りたての関東ロームの赤土の皮を一枚かぶせ、
//   縁をくっきりした一筋の線に、対岸の法を赤土の帯にする（見た目だけ・当たりと高さはそのまま・一つの形にまとめて一回で描く・?k981=0 で前）
function shojiSkin(rt, rim) {
  const W = rt.world, ST = 1, pos = [], col = [], uvs = [], idx = [];
  const hz = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const S of ALL_HORI) {
    // 堀の外の縁にも、掘った土を踏み荒らした赤土の帯（幅一〜二・六m の斑）を残す。堀は寄せ手の側から下り坂の先にあり、
    //   手前の縁より奥は縁に隠れるので、縁の帯が十五〜四十m 手前から行く手を横切る赤い筋として堀の口を知らせる
    const x0 = S.x0 - 6, z0 = S.z0 - 6, nx = Math.ceil((S.x1 - S.x0 + 12) / ST), nz = Math.ceil((S.z1 - S.z0 + 12) / ST);
    const base = pos.length / 3, dep = [], N = (nx + 1) * (nz + 1);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * ST, z = z0 + j * ST, y = W.heightAt(x, z);
      dep.push(rim(x, z) - y);
      pos.push(x, y + 0.07, z); uvs.push(x / 3, z / 3);
    }
    const dd = (i, j) => dep[j * (nx + 1) + i], ok = new Uint8Array(N);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      if (dd(i, j) >= 0.25) { ok[j * (nx + 1) + i] = 1; continue; }
      const r = 1 + 1.6 * hz(Math.floor((x0 + i) / 2), Math.floor((z0 + j) / 2)), R = Math.ceil(r);
      search: for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
        const ii = i + a, jj = j + b;
        if (ii < 0 || jj < 0 || ii > nx || jj > nz || a * a + b * b > r * r) continue;
        if (dd(ii, jj) >= 0.25) { ok[j * (nx + 1) + i] = 2; break search; }
      }
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * ST, z = z0 + j * ST, d = dd(i, j), r1 = hz(x, z), k = 0.9 + r1 * 0.16;
      // 縁ほど乾いて明るい赤土、深いほど湿って暗い。外の帯は踏まれて乾いた赤土に枯れ草が少し。所々に崩れた土の斑
      const wet = Math.max(0, Math.min(1, (d - 0.3) / (S.depth - 0.3)));
      if (ok[j * (nx + 1) + i] === 2) col.push(1.04 * k, 0.78 * k, (r1 > 0.7 ? 0.5 : 0.56) * k);
      else col.push((1.12 - wet * 0.3) * k, (0.76 - wet * 0.22) * k, (0.54 - wet * 0.16) * k);
    }
    const at = (i, j) => base + j * (nx + 1) + i, on = (i, j) => ok[j * (nx + 1) + i];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      // 三角ごとに見る（升ごとだと斜めの縁が一m の階段になる）
      if (on(i, j) && on(i, j + 1) && on(i + 1, j)) idx.push(at(i, j), at(i, j + 1), at(i + 1, j));
      if (on(i + 1, j) && on(i, j + 1) && on(i + 1, j + 1)) idx.push(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: bankTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true; m.userData.shojiSkin = true;
  rt.scene.add(m);
  return m;
}
// 北条の板の櫓（天守櫓・西櫓）：土の高まりに建つ板壁・板葺の櫓。漆喰も瓦も石垣も無い（戦国の関東の土の城）。
//   各面に狭間（黒い小窓）。floors は一重か二重。形を一つにまとめて一回で描く
let KOYA_MAT = null;
const ITA_IRO = typeof location !== 'undefined' && /[?&]k1756ita=0(&|$)/.test(location.search) ? 0x4b4034 : 0x625444;
function itaYagura(rt, x, z, o = {}) {
  const { w = 6, d = 5, floors = 2, rot = 0 } = o, parts = [], y0 = rt.world.heightAt(x, z);
  const box = (bw, bh, bd, px, py, pz, col) => {
    const g = new THREE.BoxGeometry(bw, bh, bd); g.translate(px, py, pz);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.92 + ((i * 7) % 5) * 0.03; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g);
  };
  const roof = (rw, rd, py, rh) => {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(rw, rh, rd); g.translate(0, py + rh / 2, 0);
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const c = new THREE.Color(0x5b5448), a = new Float32Array(ng.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(ng);
  };
  box(w + 0.8, 0.8, d + 0.8, 0, -0.5, 0, 0x5a4a38);            // 足もとの土の基壇（踏み固めた土）。大きな茶色の箱に見えた（山中 23）ので低く小さく
  let y = 0.2, cw = w, cd = d;
  for (let f = 0; f < floors; f++) {
    const h = f ? 2.6 : 3.4;
    box(cw, h, cd, 0, y + h / 2, 0, ITA_IRO);                  // 板壁（褪せた黒茶。12/30 b11：下地の色を一段明るく・?k1756ita=0 で前の 0x4b4034）
    for (let s = -1; s <= 1; s += 2) for (let t = -1; t <= 1; t++) {   // 狭間：各面に三つ
      box(0.32, 0.36, 0.06, t * cw * 0.3, y + h * 0.55, s * (cd / 2 + 0.03), 0x0c0a08);
      box(0.06, 0.36, 0.32, s * (cw / 2 + 0.03), y + h * 0.55, t * cd * 0.3, 0x0c0a08);
    }
    y += h;
    if (f < floors - 1) { roof(cw + 1.6, cd + 1.6, y - 0.1, 0.9); cw *= 0.66; cd *= 0.66; y += 0.35; }
  }
  roof(cw + 1.8, cd + 1.8, y - 0.1, Math.max(1.6, cw * 0.38));  // 板葺の寄棟（浅い四方の屋根）
  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  const m = new THREE.Mesh(geo, KOYA_MAT ||= shadeFill(new THREE.MeshLambertMaterial({ vertexColors: true }), 1.0, 'true', 6));   // 12/30 b11（K1756-110）：小屋の板壁の陰が黒くつぶれない明るさの底。材質は一つを使い回す
  m.position.set(x, y0, z); m.rotation.y = rot; m.castShadow = m.receiveShadow = true;
  solidRect(x, z, w + 0.6, d + 0.6, rot);
  rt.scene.add(m);
  return m;
}
const nearKuruwa =(x, z, pad) => Object.values(KURUWA).some((k) => kNear(k, x, z)[0] < k.r + pad);

// 11/14 クラウドか：前の段の残り・新手を城の奥へ退かせる。退く下知だけでは共通の寄せ直しに上書きされ、本丸の段まで本人を追った。
//   本人から30m より遠い者はその場で消し、近い者は退くだけの隊にして城の外（北）へ落とす
function dropBehind(rt, g) {
  const p = rt.player.u.pos;
  // 11/14 クラウドE：待つ備の並び（depth_reserve の F._dr.E）に残ると、毎回本人の前へ置き直されて退かず、本丸まで付いて来て本人を囲んだ（act 602秒・新手の傷81）。並びから外す
  const DR = rt.flags._dr; if (DR) for (const R of [DR.E, DR.A]) { const i = R.indexOf(g); if (i >= 0) R.splice(i, 1); }
  for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 30) rt.army.despawn(u);
  if (gone(g)) return;
  g.noRout = true; g.morale = 100; g.fixed = false; g.stay = false; g.garrison = false;
  g.historicalOrders = true; g.noPursue = true; g.retreatOnly = true; g.isReserve = false;
  g.order = 'move'; g.dest = { x: g.center().x, z: -160 }; g.speed = 3.2;
  // 11/14 クラウドE：退く新手が北（本丸の側）へ抜ける途中で本人とすれ違い、本丸の段の傷の二〜三割を与えた（act 775秒）。退く兵の打ち込みは二割に
  g.dmgMult = (g.dmgMult ?? 1) * 0.2;
  // 11/18 クラウド（K358）：一太刀の床（player_hurt.js）は dmgMult を見ないので、退く兵の一突きが四十のまま本丸の段の本人を倒した（act bot 590秒・馬出しの隊97）。退く兵は打たない
  for (const u of g.units) if (u.alive) { u.dmg = 0; u.fleeing = true; u.target = null; }   // 逃げる兵は打たない（共通の攻めは fleeing の兵を外す）
  g.onArrive = (q) => { for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u); };
}

// K661（11/26 Sanae）：元の setup が置く両軍の布陣。元の setup の同じ所から呼ぶ（順は前と同じ）。側は t09_yamanaka/side.js（h15 北条編は豊臣が team 1）
function toyoForces(...a) { return drainSteps(toyoForcesK(...a)); }
function* toyoForcesK(rt) {
  const W = rt.world, F = rt.flags;
  // ---- 豊臣方の先手：街道の坂の下に、隊ごとの塊で並ぶ（一柳・中村は街道の西、堀秀政は東の尾根）。本物の兵 ----
  // 11/18 クラウド（cloud-07 の照らし直し：開戦の写真で七万の寄せ手が数人）：先手の一柳・中村を布陣図（docs/fujin/t09・出丸の東の口 (−20,180)・(−12,172)）の方へ12m 寄せ、本人の前に並べる
  F.ichi = yield* allyGroup.k(rt, { name: '一柳直末の隊', fullStrength: true, anchor: { x: -8, z: 192 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '一柳直末', invuln: true, hat: 'kabuto_m', haori: 0x3a2e24, horo: 0xb8962a, mon: 'kuginuki' } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 26 }, { type: 'gun', n: 8 }], ICHI));   // 一柳は秀吉の黄母衣衆
  yield 1; F.naka = yield* allyGroup.k(rt, { name: '中村一氏の隊', fullStrength: true, anchor: { x: 10, z: 190 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '中村一氏', invuln: true, hat: 'kabuto_w', haori: 0x2a2a3a } }, { type: 'samurai', n: 1, o: { name: '渡辺勘兵衛', invuln: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 6 }], TOYO));
  F.hori = yield* allyGroup.k(rt, { name: '堀秀政の隊', fullStrength: true, anchor: { x: 66, z: 188 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '堀秀政', invuln: true, horse: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 24 }, { type: 'gun', n: 5 }], HORI));   // 11/17 K358：味方の厚み（堀の隊に足軽＋8・侍＋1）   // 姿は units_data の堀秀政
  F.toyo = [F.ichi, F.naka, F.hori];
  yield 1; for (const g of F.toyo) { g.defMult = 1.2; g.dmgMult = 0.85; }
  // 山内一豊の隊（秀次の先手の一つ。史実：中村・一柳と並んで攻め上った）。一柳の隊の後ろに続く二陣
  F.yama = yield* allyGroup.k(rt, { name: '山内一豊の隊', fullStrength: true, anchor: { x: -4, z: 220 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '山内一豊', invuln: true, hat: 'kabuto_w', haori: 0x33302a, mon: 'kashiwa' } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 28 }, { type: 'gun', n: 6 }], YAMA));   // 11/17 K358：味方の厚み（山内の隊に足軽＋8・侍＋1）
  yield 1; F.toyo.push(F.yama);
  F.yama.defMult = 1.2; F.yama.dmgMult = 0.85;
  for (const g of F.toyo) g.historicalOrders = true;   // 案内の使番に控えの隊や渡堀中の列を転用させない。
  // 大将の豊臣秀次は街道の後ろの本陣の陣幕の中で床几に座り、旗本に囲まれて動かない（前に出ない。kaito AR 3・標準 一の2）
  // 後列まで動ける範囲に収め、南端から押し戻される跳びを防ぐ。
  F.hide = yield* allyGroup.k(rt, { name: '秀次の旗本', fullStrength: true, anchor: { x: SEAT.x, z: SEAT.z - 18 }, facing: Math.PI, width: 9, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold', formation: 'line' },
    dress([{ type: 'samurai', n: 12 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 4 }], TOYO));
  // 旗本は上の隊に置いてある。二列の自動護衛を足すと後列が南端を越え、
  // 床几へ全員を重ねて置く処理から、場外の持ち場へ戻って跳び続ける。
  // 12/05 04:45 UTC 持ち主 クラウド kaito2（act bot 126秒 dai：秀次の本陣が九人で床几（44,222）に五組重なり止まった）：
  //   共通の供回り（units.js retinueList）は隊を作る時に noRetinue をまだ見ず、幅二の隊へ足軽八人を足していた。床几の一人の座は幅一（共通の除き）
  yield 1; F.hideS = yield* allyGroup.k(rt, { name: '秀次の本陣', fullStrength: true, noRetinue: true, anchor: SEAT, facing: Math.PI, width: 1, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
    dress([{ type: 'busho', n: 1, o: { name: '豊臣秀次', invuln: true, hat: 'kabuto_w', horse: false } }], TOYO));
  F.hideS.noRetinue = true;
  // 12/05 05:15 UTC 持ち主 クラウド kaito2（act bot 141秒 dai：幅一・noRetinue の後も 秀次の本陣 busho1ashigaru8 が床几 (43,222) に五組重なり、南の端 (36,242) へはみ出た）：
  //   足していたのは布陣の表の共通の手（fujin_place.js K466：武将の組が八人を切れば付けた塊から十二人まで移す）。本陣の印（honjin）の組は移さない
  F.hideS.honjin = true;
  yield 1; for (const u of F.hideS.units) {
    yield 1; u.invuln = true; u.noTarget = true; u.noRetinue = true;   // 戦の途中の供回りの足し（lord_retinue）も床几へ重ねない（act bot 166秒に十二人）
    u.pos.set(SEAT.x, W.heightAt(SEAT.x, SEAT.z), SEAT.z - 0.35); u.mesh.position.copy(u.pos);
    u.jinchu = { standing: false, t: 0, soldiers: [] };
  }
}
function mamiyaForces(...a) { return drainSteps(mamiyaForcesK(...a)); }
function* mamiyaForcesK(rt) {
  const F = rt.flags, D = KURUWA.dai;
  ckQueue(rt);
  // ---- 岱崎出丸の間宮康俊の隊（数百。柵の内に鉄砲、後ろに槍と騎馬） ----
  F.dai = yield* enemyGroup.k(rt, { faction: 'hojo', ...CK(30), name: '間宮康俊の隊', anchor: { x: D.x + 6, z: D.z }, facing: 0.8, order: 'hold', aggro: 20, width: 12, morale: 95, formation: 'line', fleeDir: { x: 0, z: -1 }, dmgMult: 0.3 },
    dress([{ type: 'busho', n: 1, o: { name: '間宮康俊', hat: 'kabuto_m', haori: 0x4a3a28 } }, { type: 'gun', n: 16 }, { type: 'ashigaru', n: 28 + more(rt, 0.3) }, { type: 'samurai', n: 5 }, { type: 'cavalry', n: 3 }], HOJO));   // 騎馬は三騎（八騎の当たりで出丸の前で倒れ続けた。11/8 bot）
  // 11/18 21:10 UTC 持ち主 クラウド kaito2（中学生 bot：出陣の段で本人が百十秒 動かない回、91秒に間宮の隊24人が出丸の西の塀際 (-60,165) で一点に重なって止まった）：
  //   全戦共通の全力（all_out）が出陣の段のうちに出丸の守りを「見える敵へ」寄せ、塀の内で詰まっていた。出丸の段（dai）が始まるまでは持ち場の守り（garrison）にする
  F.dai.garrison = true;
  yield 1; for (const u of F.dai.units) if (u.type === 'gun') u.dmg *= 0.12;   // 15分の構成：出丸の鉄砲で倒れ続けた（11/8 bot）
  // 11/18 夜50-12（act bot 636秒）：間宮の命が 456 のままで、本人と寄せ手が二百秒近く斬り合ってやっと討てた（出丸の段 242秒）。
  //   本丸の松田康長と同じく三割五分に（七十三歳の老将。討つのは実際の斬り合いのまま）
  { const mu = F.dai.units.find((u) => u.type === 'busho'); if (mu && mu.maxHp) { mu.maxHp = Math.round(mu.maxHp * 0.35); mu.hp = Math.min(mu.hp, mu.maxHp); } }
  // 寄せ手の竹束（critic60 山中 7「竹束は一つも無い」）：出丸の鉄砲に向けて、街道の坂の上り口に横へ並べる。玉と矢を本当に止める
  yield 1; {
    const vx = START.x - D.x, vz = START.z - D.z, L = Math.hypot(vx, vz) || 1, ux = vx / L, uz = vz / L;
    const rot = Math.atan2(-ux, -uz);
    for (let k = -3; k <= 3; k++) {
      yield 1; const x = D.x + ux * 30 - uz * k * 3.2, z = D.z + uz * 30 + ux * k * 3.2;
      if (rt.world.walkable && !rt.world.walkable(x, z, rt.world.heightAt(x, z))) continue;
      addTaba(rt, x, z, 0, { rot, fixed: true });
    }
    // 11/18 08:10 UTC 持ち主 クラウド kaito2（K355 の残り「後ろの支え」：竹束の後ろから鉄砲で出丸の塀の上を撃つ）。
    //   竹束の四m 後ろに鉄砲組八人を据え、持ち場を離れず撃たせる。出丸を落とし本人が離れたら陣へ下げる（下の update）
    F.sasae = yield* allyGroup.k(rt, { name: '竹束の後ろの鉄砲組', fullStrength: true, anchor: { x: D.x + ux * 34, z: D.z + uz * 34 }, facing: rot, width: 10, aggro: 0, fixed: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.6, defMult: 2.5 },
      dress([{ type: 'gun', n: 8 }], TOYO));
  }
  F.daiN = F.dai.units.length;
  F.dai.noRout = true;   // 間宮が生きている間は踏みとどまり、討死の後は手勢が動揺する。
  // 12/11 JPjoy mission_match（kaito_play_1211 の17）：本人が出丸へ寄らず立っているだけでも、寄せ手の一柳・中村の兵が間宮を討ち（描かずの何もしない回 148秒）
  //   「出丸の間宮康俊を討つ」が済んでいた→本人でない者の刃・矢玉は間宮に通さない（共通の takeNonPlayer）。本人が討つまで任務は残る。?k1211_17=0 で前
  yield 1; if (!K1211_17_OFF) for (const u of F.dai.units) if (u.type === 'busho') u.takeNonPlayer = 0;
  // 12/12 04:40 UTC 持ち主 クラウド kaito2（天王寺の関所 ✕ 点49：出丸の段の百m 内の敵 12・斬り合い 0〜2）：全戦共通の遠い組の眠らせ（real_focus.js sleepFarFor）が
  //   開戦の時（本人は出丸の九十m 先）に間宮の隊 53 人のうち 46 人を眠らせ、起こす枠も味方で埋まって出丸に 6〜12 人しか居なかった。
  //   段の守り（出丸・堀・馬出し・三の丸・二の丸・本丸）は筋書きが本人へ打って出させる組なので眠らせない（共通の noSleepFar の印）。?k1212ns=0 で前
  if (!K1212NS_OFF) F.dai.noSleepFar = true;
}

// 12/05 09:30 UTC 持ち主 クラウド kaito2（act bot 描かず 666秒 honmaru ★★「印『松田の殿』に着いても六秒なにも起きない」）：
//   殿の印は組の真ん中を指していたが、殿が討たれ・退いて散ると真ん中は誰もいない地面になる。本人に一番近い、退いていない殿の兵を指す
const HON_FOOTING = [[0, 3], [3, 0], [-3, 0], [0, -3], [3, 3], [-3, 3], [3, -3], [-3, -3]];
function rearPoint(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  let best = null, bd = 1e9;
  for (const g of [F.hon, F.hon2]) {
    if (!g || gone(g)) continue;
    for (const u of g.units) {
      if (!cnt(u) || u.gone || u.fleeing) continue;
      // 12/05 14:35 UTC 同じ（中学生 bot --mobile 描かず 507秒 honmaru ★★ 同じ札）：一番近い殿の兵が土塁の向こうだと、着いても寄れず寄って来ない。塀越しの兵は後回しにする
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) + (rt.army?.wallBetween?.(p, -1, u.pos) ? 60 : 0);
      if (d < bd) { bd = d; best = u; }
    }
  }
  if (best) return { x: best.pos.x, z: best.pos.z };
  // 12/24 06:55 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0634 519〜600秒 ★★「61秒 任務札が変わらず敵もいない」）：
  //   殿の兵が討たれ・落ちて数える者が尽きると、印が組の真ん中（落ちて行く兵の方）へ移り (169,-80)→(169,-225) と本丸から百五十m 外へ本人を連れ出した
  //   →数える殿の兵がいない間は、印を本丸の奥（二の手の出る所）に立てる（?k1224rg=0 で前）
  if (!K1224RG_OFF) return null;
  const g = [F.hon, F.hon2].find((q) => q && !gone(q));
  return g ? g.center() : null;
}

const t09_yamanaka = {
  resumeSteps: [[1, 'dai'], [2, 'shoji'], [3, 'ote'], [4, 'honmaru']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  minutes: 15, expectMin: 15,
  // 12/12 22:50 UTC クラウド 山中の持ち主（act bot --mobile 描かず 391秒 honmaru ★：布陣図の照らしで足した「徳川家康の南の尾根」侍八人が、本人を追う共通の付き従いで
  //   百八m 先の本丸へ寄り、馬出しの南 (19,88) で十一組重なり止まった）：小牧と同じく、足した備は南の尾根の持ち場で待つ（家康は箱根の南の道を押さえた。?k1212fs=0 で前）
  fillStayPut: (f) => f.team === 0,
  // 12/12 17時 UTC クラウド 山中の持ち主（流れの崩れ・act bot --mobile 684・743秒 二本とも「511秒 門の打って出・意気盛ん（歩けない地面）」）：
  //   続きの段の赤い印が組の真ん中に立ち、北の丸の門の塀・切岸の上（歩けない所）に掛かっていた→稲葉山・田野・岐阜と同じ共通の印で、本人に一番近い歩ける敵の足元に立てる。?k1212fm=0 で前
  dpFootMark: !(typeof location !== 'undefined' && /[?&]k1212fm=0\b/.test(location.search)),
  // 11/18 cloud-08（200秒の写真・画質高）：本丸への登り坂で視点が後ろの斜面に持ち上がり、真上から草だけを見下ろした。見下ろしは岩石城と同じ0.14まで、本丸の段は本丸の口へ目線を向ける
  camMaxDown: 0.14,
  camLookAt: (rt) => ((rt.flags.step || 0) >= 4 ? { x: 24, z: -90, up: 6 } : null),
  // 11/21 13:10 UTC 持ち主 クラウド（K582 携帯の act bot）：布陣の表の城兵の塊（二の丸の脇）が共通の「斬り合いへ寄せる」で大手の口（15,75）まで下り、
  //   馬出しの隊と斬り合う本人を二十秒で倒した（407秒・傷の一番98）。表の北条の塊は持ち場で待つだけ（fujin_layout の行の決まり）。城方の塊は起こさない・寄せない
  // 12/05 09:10 UTC 持ち主 クラウド kaito2（act bot 描かず 214秒 koguchi「木村の手 二」が attack・行き先 (22,78) のまま (50,87) で二十秒止まった）：
  //   05:45 と 04:30 の「坂の東の端の手・秀次の後備えは持ち場で構える」は広い戦場の行（F.wide）に掛けていたが、この塊は布陣の表（fujin_layout の blk）の塊で、
  //   共通の起こし（fujin_wake.js）が段ごとに起こして障子堀の縁へ寄せていた。表の塊のうち後備え・木村の手は起こさない（堀・田中・堀尾・蜂須賀の手は起きて攻める）
  fujinWakeHold: (rt, g) => g?.team === 1 || (g?.team === 0 && /後備え|^木村の手/.test(g.name || '')),
  // 12/05 19:25 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず POSLOG 103〜175秒：表の「北条の城兵 西の斜面 一・二」十二人が武将（出丸の間宮）に付けた塊として
  //   間宮の斬り合いを追い、門の無い出丸の西の縁 (x −62, z 150〜180) に内と外から一分余り張り付いた（18:20 の残り★ shoji 155秒 (-70,156) の止まりの根）。
  //   三の丸の脇の斜面の城兵は武将に付いて動かさず持ち場で待たせる（共通の fujinFollowHold の口。数と刃はそのまま）
  // 12/26 09:20 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0816 二戦目 177秒『敵が遠く歩けず』・0904 の罠 POSLOG_X：
  //   「木村の手 一・二」を move にしていたのは fujin_place.js の武将に付ける歩け（K466・510 行）で、149〜200秒の虎口の段に七度、馬出しの口 (35,85) の武将の持ち場へ歩かせていた）：
  //   起こさない表の塊（後備え・木村の手）は、虎口の段まで（step 3 以下）は武将に付いて歩かせず持ち場で構える（大手門を入った後は今のまま武将に付く）。?k1226fh=0 で前
  fujinFollowHold: (rt, g) => (g?.team === 1 && /^北条の城兵 (西|東)の斜面/.test(g.name || '')) ||
    (!K1226FH_OFF && g?.team === 0 && (rt.flags.step || 0) <= 3 && /後備え|^木村の手/.test(g.name || '') && yamFollowStop(g)),
  // 12/23 22:50 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 2208〜2241 の五戦で首袋 0・POSLOG：出丸で足と腕に浅い傷（woundSlow 0.13・armWound 0.03）を負うと、
  //   命が満ちた後も戦の終わりまで「退け」の案内（woundRetreat→#hud.retreat-priority）が続き、指の端末では首を納める札（#prompt）が visibility:hidden で押せず、
  //   出丸の段の終わり〜障子堀で首へ歩いては長押しが進まず六十秒止まった）→足と腕の浅い傷だけでは退けの案内を出さない（血の流れ・命三割は前の通り。?k1223lw=0 で前）
  retreatForLimbWounds: /[?&]k1223lw=0/.test(globalThis.location?.search || ''),
  takenMult: () => 0.8,      // 11/18 クラウド（K358）：受ける傷の倍率を K360⑦ の限り（八割）に（高遠・小谷と同じ戦ごとの加減。一太刀の床は残る）
  attackWarningDelay: 1,     // 11/18 クラウド（K358）：打たれる前に迫る向きを一秒知らせて構える間を残す（出丸・馬出しで背と横から斬られた。高遠・姉川・三方ヶ原と同じ）
  meleeGrace: { rate: 1, burst: 1, interval: 3.5, k1118: true },   // kaito 11/18「少し軽く」：猶予を三秒半に（main の流し直し 0/3・鉄砲五ずつ・侍の一太刀48）   // 11/18 クラウド（K358）：刃の後の猶予を K360⑦ の限り（1.8秒）まで。出丸・馬出しで騎馬と侍の一太刀（48）が続けて入り act bot が倒れ続けた
  playerTaken: 0.18, playerRegen: 0.07,   // 15分の長い攻め（出丸の矢と鉄砲の前で倒れ続けた。11/8 bot）
  // 11/30 stall_kick 係 Mac（K659・_yam_memcount MOBILE 描かず 五秒刻み＝段0 の五〜二十秒 259・二十五秒 265＞上限250）：本人の十〜二十m を歩く
  //   自動の進軍の飾りの列十八人が一柳・山内・間宮の隊（近くて外せない）に上乗せしていた→利根坂と同じく携帯だけ列を四人に（パソコンは今まで通り）
  marchColumn: _yamTouch ? [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 2 }] : undefined,
  // 始まりの札の二三行（critic60 山中 34「七万対四千がこの戦の芯なのに札では分からない」）
  introText: '豊臣のおよそ七万が、北条のおよそ四千の守る山中城へ攻め上る。岱崎出丸は間宮康俊の手勢二百が守る。出丸の鉄砲と障子堀を越え、三の丸から本丸の松田康長の旗本へ。',
  // 見出しは大きな出来事だけ（指示の見出しは出さない。標準 五の1）
  bannerAllowed: (rt, t) => ['一柳直末、撃たれる', '間宮康俊、討ち死に', '山中城、落つ', '先手が崩れた'].includes(t),
  lethal: { soft: true },   // 命懸けの戦場（11/9 係A：bot が倒れるので soft）
  noFrontFill: true,          // 城の外の思わぬ所に作りの乱戦を置かない（敵は城の中・味方は街道の坂。kaito AP 10）
  frontlineDensity: false,    // 数人の物見の組を湧かせない（kaito AW 6）
  goalSignOnly: true,         // 行き先は頭上の金の▼一つ（旗の印・輪・枠を重ねない。kaito AL・AV 15）
  goalsAllRows: true,         // ①〜⑤を始めから並べる（共通画面の既定では今の一件だけになる）。
  keepBattleSigns: true,     // 行き先の印を出している間も、武将名と両軍の人数を省かない。
  goalSignTriangle: true,
  nearFlagFadeRadius: 6,    // 11/18 クラウド kaito2（⑥ 140秒の写真）：肩越しに張り出す味方の幟の布が画面の上の三分の一を塞いだ。ほかの戦と同じく六m 内の旗を描く間だけ避ける
  enemySignMaxPixels: 20,   // 通し確認：密集した近い敵の赤い印が視界を覆わないよう、命中時も同じ上限にする。
  foeSignMaxPixels: 20,     // 実兵の頭上印も同じ上限にする（enemySignMaxPixels は軽い兵用）。
  goalSignNoEdge: false,     // 関所の3（kaito 11/9「ピンが始めから終わりまで切れずに出る」）：画面外の行き先も縁の▼で示す（隠すと流しの七割で印が消えていた。11/11 関所係）
  actionGuideTarget: () => null,
  missionSignTarget: () => null, // 敵の頭上の赤い▼以外の選択印を付けない。
  noLeaderFollow: true,   // 行き先は目標の印一つだけ（ついていく相手の青い印を重ねない。kaito AV 15）
  // この戦は出丸・障子堀・大手に城方の射手を配置済み。共通の射手が重なると大手で背後から集中射撃される。
  noAutoWallGuns: true,
  goalSignNoLabel: false,    // 行き先には曲輪と門の名を残す。
  quietArmyCalls: true,      // 11/18 クラウド（K358・写真）：本丸を攻める最中に「味方が追撃に移った」が真ん中に浮いた（備ひとつの崩れで出さない。姉川・稲生と同じ）
  goalSignTarget(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (F.ending) return null;
    if (!F.step) { SIGN.x = shutsujin.LINE.x; SIGN.z = shutsujin.LINE.z; SIGN.label = '先手の列'; return SIGN; }
    let x, z, label;
    if (F.step === 1) {
      // 11/18 夜50-12（act bot 683秒）：突き入った間宮が出丸の外の畝堀（-19,141）へ出ても、ピンは出丸の真ん中を指したままで、本人は二百秒出丸の内に立った。
      //   間宮が出丸の外（東の土塁より東）にいる間は、東の口を通って間宮その人を指す
      const mu = F.mamiya && F.dai?.units.find((u) => u.type === 'busho');
      if (mu && cnt(mu) && !mu.gone && mu.pos.x > -30) {
        if (p.x <= -29.5) {
          // 出丸の奥から直接土橋の外を指すと、東の柵に斜めに当たる。
          x = p.x < -31 && Math.abs(p.z - 176) > 2 ? -33 : -27; z = 176; label = '出丸の土橋';
        } else if (crossesDaiMoat(p, mu.pos) && daiApproach(rt.player.u)) {
          // 対岸の間宮を追う時も、畝堀を横切らず岸から土橋へ回る。
          const a = daiApproach(rt.player.u); x = a.x; z = a.z; label = '出丸の土橋';
        } else { x = mu.pos.x; z = mu.pos.z; label = '間宮康俊'; }
      }
      // 出丸の中心へ斜めに誘わず、先手が攻める土橋と柵を順に指す。
      else if (p.x > -30 && Math.abs(p.z - 176) > 3) {
        const a = daiApproach(rt.player.u);
        x = a.x; z = a.z; label = '出丸の土橋';
      } else if (p.x > -30) {
        const s = F.daiBridge;
        if (s && s.alive !== false && s.hp > 0) {
          x = (s.seg[0] + s.seg[2]) / 2; z = (s.seg[1] + s.seg[3]) / 2; label = '出丸の柵';
        } else { x = -32; z = 176; label = '出丸の土橋'; }
      } else if (mu && cnt(mu) && !mu.gone && mu.pos.x <= -30) {
        x = mu.pos.x; z = mu.pos.z; label = '間宮康俊';
      // 12/23 11:55 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1124・1139 二本とも 67秒 dai ★★「61秒、任務札が変わらず敵もいない」・POSLOG）：
      //   突き入りの前（F.mamiya 無し）は金の▼が出丸の真ん中 (-46,176) を指し、赤い印「間宮康俊」(-40,136) と四十m 離れていた。本人は▼に着いて
      //   間宮の突き入り（九十秒）を五十秒待った→突き入りの前も、出丸の内の間宮その人を▼で指す（着けば間宮が突き入る）。?k1223gs=0 で前
      } else if (!K1223GS_OFF && !F.mamiya && (() => { const m = F.dai?.units.find((u) => u.type === 'busho'); return m && cnt(m) && !m.gone && m.pos.x <= -30 && m.pos.z < 200; })()) {
        const m = F.dai.units.find((u) => u.type === 'busho'); x = m.pos.x; z = m.pos.z; label = '間宮康俊';
      } else { x = KURUWA.dai.x; z = KURUWA.dai.z; label = '岱崎出丸'; }
    }
    else if (F.step === 2 || ((F.step === 3 || F.step === 4) && p.z >= SHOJI.z0 + 2)) {
      // 寄せ手が先に進んでも、本人が堀の南に残った時は畝と柵の口から案内する。
      // 出丸から対岸を直接指すと、脇の畝堀へ斜めに誘う。寄せ手と同じ土橋から畝へ揃える。
      if (p.z > SHOJI.z1 + 2 && p.x > -31 && p.x < -11 && (p.z > 210.5 || p.x <= -27 && p.z > 183)) { x = p.z < 211 && p.x <= -27 ? -29 : -6; z = 213; label = '出丸の土橋'; }   // 11/18 土塁の外の帯からは堀の北の端を回る
      else if (p.z > SHOJI.z1 + 2 && p.x > -31 && p.x <= -27 && p.z < 169 && p.z > 139.5) { x = -29; z = 137; label = '出丸の土橋'; }
      else if (p.z > SHOJI.z1 + 2 && p.x > -31 && p.x < -11 && p.z <= 139.5 && p.z > 120) { x = -6; z = 137; label = '出丸の土橋'; }
      else if (p.z > SHOJI.z1 + 2 && (p.x < -40 || (p.x < -28.2 && p.z < 172)) && kNear(KURUWA.dai, p.x, p.z)[0] < KURUWA.dai.r + 3) { x = -38; z = 176; label = '出丸の土橋'; }
      else if (p.z > SHOJI.z1 + 2 && p.x < -11) {
        x = Math.abs(p.z - 176) > 2 ? (p.x > -31 ? -26 : Math.min(p.x, -32)) : -6;   // 11/18 土塁の外からは土橋の口へ（土塁越しの西の口を指さない）
        z = 176; label = '出丸の土橋';
      } else if (!K1224EB_OFF && p.z > 172 && p.z < 184 && p.x < -4) {
        x = -2; z = p.z; label = '出丸の土橋';   // 12/24 23:25 土橋の東の端の口は東へ抜けてから南へ（bot と同じ筋）
      } else if (p.z > SHOJI.z1 + 2 && Math.abs(p.x - CROSS_X) > 0.5) {
        x = CROSS_X; z = SHOJI.z1 + 10; label = '障子堀の畝';
      } else { x = CROSS_X; z = SHOJI.z0 - 5; label = '障子堀'; }
    }
    // 11/21 持ち主 クラウド（act bot 1080秒の刻限負け：門が開いて四十秒で本丸の段へ移った時、本人はまだ門の外（z 81）。印が枡形の中の点を指し、
    //   本人は馬出しの堀の前を（2〜10,81）で七百秒往復した）→ 本丸の段でも門をくぐるまでは大手の口・土橋・門の順に導く
    else if (F.step === 3 || (F.step === 4 && p.z > SP.at.gate.z - 1 && p.z < SHOJI.z0 + 2)) {
      const A = SP.at, M = A.mouths[1];
      let a = M.far;
      // 11/12 クラウドさ：本人が対岸の柵（z=87）の堀の側へ押し戻されると、印は柵越しの馬出しの口を指し続け、
      //   act bot は（21,88）で柵に向かって十分止まった。柵の外にいる間は、開いた口（畝の正面か破れた区画）へ先に導く。
      if (p.z > SHOJI.z0 - 3.5 && p.z < SHOJI.z0 + 2 && F.rimWall) {
        let ox = CROSS_X, od = Math.abs(p.x - CROSS_X);
        for (const s of F.rimWall) if (s.alive === false || s.hp <= 0) {
          const mx = (s.seg[0] + s.seg[2]) / 2;
          if (Math.abs(p.x - mx) < od) { ox = mx; od = Math.abs(p.x - mx); }
        }
        if (od > 1.5) { SIGN.x = ox; SIGN.z = SHOJI.z0 - 1; SIGN.label = '柵の口'; return SIGN; }
        SIGN.x = ox; SIGN.z = SHOJI.z0 - 6; SIGN.label = '柵の口'; return SIGN;
      }
      if (F.sub === 'back' || F.gateOpen) {
        // 門を指すだけでは馬出しの正面の柵へ突き当たる。口・土橋・門の順に案内する。
        const route = F.oteRoute || (F.oteRoute = (() => { const A = SP.at, M = A.mouths[1]; return [M.lane, M.outer, M.inner, A.uma, A.bridgeOut, A.bridgeIn, A.gateOut, A.gate, A.plaza].map((q) => [q.x, q.z]); })());   // K363：途中から続けた時は経路が戻らない
        let i = F.oteSign || 0;
        // 迎撃中に馬出しの口を通った人を、退却開始後に通過済みの口へ戻さない。
        if (F.oteSign == null && rt.army?.wallBetween) {
          let best = 10;
          for (let k = 0; k < route.length - 1; k++) {
            const q = route[k], d = Math.hypot(p.x - q[0], p.z - q[1]);
            const target = { x: q[0], y: rt.world.heightAt(q[0], q[1]), z: q[1] };
            if (d < best && !rt.army.wallBetween(p, -1, target)) { best = d; i = k; }
          }
        }
        if (F.oteEntered) i = route.length - 1;
        while (i < route.length - 1 && Math.hypot(p.x - route[i][0], p.z - route[i][1]) < 3) i++;
        // 開いていない門より奥を指さない。
        if (!F.gateOpen) i = Math.min(i, route.length - 2);
        // 門の三m手前で広場へ印が飛ぶと、斜めに進んで門の通過を記録できない。
        // 通過するまでは門の内側を指し、入城の判定を確実に通す。
        if (F.gateOpen && !F.oteEntered && i >= route.length - 2) {
          i = route.length - 2;
          // 12/05 10:50 UTC 持ち主 クラウド kaito2（中学生 bot --mobile 描かず 395秒 koguchi ★★：印「大手門」（門の内二m）に着いても、入城の線（門の内一m）の手前で止まり六秒なにも起きない）
          //   →印を門の内四m へ。印に着けば必ず入城の線を越える
          F.oteSign = i; SIGN.x = SP.at.gate.x; SIGN.z = SP.at.gate.z - 4; SIGN.label = '大手門'; return SIGN;
        }
        F.oteSign = i; [x, z] = route[i];
        label = i < 4 ? '馬出しの口' : i < route.length - 1 ? '大手門' : '三の丸';
      } else { x = a.x; z = a.z; label = '馬出し'; }
    }
    else {
      // 殿の段では、本丸に入った後も登り道の終点を指し続けず、残る敵へ案内する。
      if (F.k652T != null && !F.k652Done && F.rearEntered) {
        const c = rearPoint(rt) || KURUWA.hon;
        SIGN.x = c.x; SIGN.z = c.z; SIGN.label = '松田の殿'; return SIGN;
      }
      // 途中再開の初表示だけ近い点を選ぶ。表示のたびに選び直すと、
      // 枡形の塀越しに近い点へ飛び、未通過の曲がり角を省いてしまう。
      let i = F.signRoute ?? 2;
      if (F.signRoute == null) {
        let distance = Math.hypot(p.x - UP_ROUTE[i][0], p.z - UP_ROUTE[i][1]);
        for (let j = i + 1; j < UP_ROUTE.length; j++) {
          const d = Math.hypot(p.x - UP_ROUTE[j][0], p.z - UP_ROUTE[j][1]);
          if (d < distance) { i = j; distance = d; }
        }
      }
      // 12/25 08時半 UTC クラウド 山中の持ち主（act bot --mobile 描かず 0825 575秒 honmaru ★★ 八回「前へ進もうとしても進めない」）：
      //   本丸の後の続きの段（岱崎の出丸の鉄砲・堀底）で本人が南へ下りた後、殿の段の印は先に覚えた本丸の口（24,-84）のまま。
      //   三の丸の枡形の北（10,39）から二の丸の土塁越しに真っ直ぐ指し、塀に当たって止まった。
      //   覚えた点から四十m より離れたら、塀の無い一番近い点から登り道を選び直す（枡形の隅は塀の見張りで飛ばさない）。?k1225ur=0 で前
      if (!K1225UR_OFF && F.signRoute != null && upRouteOff(p, i) && rt.army?.wallBetween) {
        const me = { x: p.x, y: rt.world.heightAt(p.x, p.z), z: p.z };
        let best = Infinity, bi = -1;
        for (let j = 0; j < UP_ROUTE.length; j++) {
          const q = UP_ROUTE[j], d = Math.hypot(p.x - q[0], p.z - q[1]);
          if (d < best && !rt.army.wallBetween(me, -1, { x: q[0], y: rt.world.heightAt(q[0], q[1]), z: q[1] })) { best = d; bi = j; }
        }
        if (bi >= 0) i = bi;
      }
      // 七m手前では枡形の隅をまだ回っていない。狭い門と同じ間合いまで寄って次へ。
      while (i < UP_ROUTE.length - 1 && Math.hypot(p.x - UP_ROUTE[i][0], p.z - UP_ROUTE[i][1]) < 2.5) i++;
      // 11/18 クラウド（K358）：印が塀の向こうの点を指し続け、act bot が七百秒止まった。塀越しなら塀の無い隣の点へ（upRouteFix）
      i = upRouteFix(rt, p, i);
      F.signRoute = i; [x, z] = UP_ROUTE[i];
      label = i < 4 ? '三の丸' : i < 6 ? '二の丸' : i < 8 ? '本丸の土橋' : '本丸';
    }
    SIGN.x = x; SIGN.z = z; SIGN.label = label; return SIGN;
  },
  meleeGuide: () => false,   // 「敵をたおせ」の札と敵を指す矢印は出さない。敵は頭上の▼で分かる（BH6）
  // 布陣図の地名（docs/fujin/t09_yamanaka.md）
  introMapPlaces: [{ x: -46, z: 196, name: '岱崎出丸' }, { x: 10, z: 120, name: '障子堀' }, { x: 25, z: -128, name: '本丸' }],
  spawn: { x: START.x, z: START.z, heading: Math.PI },
  world: {
    playerAtkMax: 2,   // 11/15 クラウド：出丸・三の丸で四方から同時に打たれ、playerTaken .18 でも act・中学生が倒れ続けた。本人へ同時に打ち込むのは二人まで（八王子・高遠と同じ）
    unitNightScale: 0,   // 11/18 クラウド（iMac n-kwatch の検品）：前夜（夜明け前）の20秒、味方の兵だけが白く光って透けたように見えた（兵の夜の補光）。有岡・越前と同じく、兵も地面と同じ月光と篝火で照らす
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    // 障子堀・切岸で足場とカメラの高さを、実際に描く三角面に合わせる。
    // 四隅の補間のままでは、畝の脇で地面へ沈む・宙に立つ差が残る。
    terrainTriangles: true,
    // 人の背の何倍もある切岸（54°より急な所）には兵も主人公も立たない（critic60 山中 21「崖に兵が張り付いて宙に立つ」）。道と坂は通れる
    climbTan: 1.4,
    // 12/05 06:25 UTC 持ち主 クラウド kaito2（act bot --mobile 526秒 honmaru ★★：本丸の奥の松田の殿六人が遠くの押し合い（qualityAbstract）で (31,-119) の一点に重なり止まった）：
    //   関ヶ原と同じく、敵も味方も攻める組の遠い兵の重なりだけを解く（持ち場で守る兵の立ち位置は動かさない）
    farSeparateIdleAttack: true,
    // 11/18 23:30 UTC 持ち主 クラウド（K150「守り手は近づく主人公を必ず狙う」）：act bot で城の鉄砲の傷が0〜4・出丸の十六挺が三十五m 内にいても本人を狙うのは0〜2挺。
    //   志賀と同じ共通の印で、射程の内の鉄砲・弓の三人に一人が動く本人も狙う（撃つ間・同時に構える数・塀の陰は共通の判定が絞る）
    playerRangedFocus: true,
    strictFireYieldM: 6,   // 目の前の本人には撃つ（立ち尽くし防止）
    strictFireOrders: true,   // 鉄砲の撃ち止みを近距離でも守り、突入する隙を残す。
    // 11/8 critic60 山中 29：斬り合いで片足を高く上げた跳ねた形のまま止まって見えた。急な坂で腿を上げすぎないよう歩幅の上限を抑える
    strideLimit: 0.85,
    seed: 15900,
    restrainedFaces: true,
    // 格子は 480m を 144 に割る（3.33m。障子堀の渡る畝 x=10 が格子の線に乗る）。出丸の前から始められるように広げた
    groundHalf: 240,
    moveLim: 236,
    ...YW_GROUND,   // 12/09 クラウドし K834：±360・格子 216（3.33m のまま）・動ける端 280（t09_yamanaka/wide.js）
    time: 'day',
    mist: true,
    // 11/8 critic60 山中 38：霧の中の光の筋（shafts）が遠くの山に雨のような縦の帯に見えた。この戦は光の筋を立てない
    noShafts: true,
    mood: 'plain',   // 霧は朝の初めだけ（昼も朝霧の厚い層が白い平らな丘・雪に見えた。同 38）
    muddy: 0.25,
    paths: [ROAD],
    moveWay: daiMoveWay,
    height,
    tint(x, z, h, c) {
      // 堀の底と法は関東ローム（赤みの土）、曲輪は踏まれた草地、道は土
      if (ALL_HORI.some((S) => inShoji(x, z, 1, S)) || (Math.abs(x - SP.x) < SP.W + 6 && z > SP.z + SP.mIn - 1 && z < SP.z + SP.mOut + 1)) c.lerp({ r: 0.46, g: 0.3, b: 0.2 }, 0.75);
      else if (distToPolyline(x, z, ROAD) < 4) c.lerp({ r: 0.48, g: 0.4, b: 0.3 }, 0.45);
      else if (nearKuruwa(x, z, 2)) c.setRGB(c.r * 0.92, c.g * 0.97, c.b * 0.86);
      else c.setRGB(c.r * 0.8, c.g * 0.86, c.b * 0.78);
    },
    clear: (x, z) => distToPolyline(x, z, ROAD) < 10 || nearKuruwa(x, z, 8) || ALL_HORI.some((S) => inShoji(x, z, 8, S)) || (Math.abs(x - SP.x) < SP.W + 10 && z > SP.z - 8 && z < SP.z + SP.mOut + 12) || Math.hypot(x - START.x, z - START.z) < 30,
    trees: 900,
    tufts: 2600,
    treeDensity: (x, z) => (distToPolyline(x, z, ROAD) < 18 ? 0.15 : 1),
    groves: [{ x: -110, z: 60, r: 16, n: 18 }, { x: 110, z: -20, r: 16, n: 18 }, { x: -90, z: -120, r: 14, n: 14 }],
    fleeOut: (x, z, team) => team === 1 && z < -175,
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は豊臣が team 0（前と同じ）
    const W = rt.world, F = rt.flags;
    // 五件の並びは保ち、中央の知らせを任務の札と重ねない。この戦だけに効かせる。
    // 12/05 06:45 UTC 持ち主 クラウド kaito2（act bot 874×402 ★：済の印 #cp-clear（中ほど y 89〜185）が上の地図 #jk-map（y 12〜116）と、敵の名の札 .enc-name（y 145〜）と重なった）：
    //   携帯の横では済の印を地図の下（45%）へ下げ、敵の名の札が出ている間は印を休ませる（越前と同じ手）
    if (typeof document !== 'undefined') {
      const st = document.createElement('style');
      st.textContent = `
html:root body #hud:has(#h-prog[data-battle="t09_yamanaka"]) #center-call { left:34vw; right:auto; top:calc(48px + env(safe-area-inset-top,0px)); width:28vw; }
html:root body #hud:has(#h-prog[data-battle="t09_yamanaka"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="t09_yamanaka"]) #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }
html:root body #hud:has(#h-prog[data-battle="t09_yamanaka"]):has(.enc-name:not([hidden])) #cp-clear { visibility:hidden !important; }
@media(max-height:500px) {
 html:root body #hud:has(#h-prog[data-battle="t09_yamanaka"]) #cp-clear { top:45% !important; }
 html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="t09_yamanaka"].goal-mode { padding:4px 6px !important; }
 html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="t09_yamanaka"].goal-mode .pg-goals li.now { font-size:max(16px,calc(16px * var(--text-scale,1))) !important; }
}`;
      yield 1; document.head.appendChild(st);
      rt.cleanupTasks?.add(() => st.remove());
    }
    F.step = 0; F.ek = 0; F.ak = 0; F.daiEk = 0;
    // 11/10 クラウド：矢と鉄砲の傷は playerTaken が効かず（鉄砲は一発に命の一割半の床）、act の bot が出丸の土橋で二百秒あまりで撃ち倒され続けた。
    //   この戦の矢弾だけ半分にする（刃の傷は今のまま。堀の縁・三の丸の口の鉄砲でも倒れた）
    { const P = rt.player; if (P && !P._t09Missile) { P._t09Missile = true; const td = P.takeDamage;
      P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const r = td.call(this, a, s); return m && r > 0 ? r * (0.5) : r; };
      // 11/11 クラウドか：大手の段（馬出しの前）は後ろが障子堀で下がれず、act bot が堀の縁（10,86）で十m より遠い矢弾に十二秒で命を五割削られ倒れた（305秒）。
      //   門が開くまでの大手の段だけ、十m より遠い矢弾をさらに半分（近くの射手と刃はそのまま）
      const td2 = P.takeDamage; P.takeDamage = function (a, s) { const F = rt.flags, m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
        const far = s?.pos && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) > 10; const r = td2.call(this, a, s);
        return m && far && ((F.step === 3 && !F.gateOpen) || F.step === 4) && r > 0 ? r * 0.5 : r; };   // 11/21 持ち主 クラウド（K582）：本丸の段も同じ（act bot が本丸の前で二十m 先の侍の矢に背から削られ575秒で倒れた）
      // 11/18 クラウド（K358）：松田との一騎討ち（soloFor）の間も、旗本の侍が脇から刃を入れて倒れた（act bot・侍145）。一騎討ちの間は松田のほかの刃を本人に通さない（矢弾と松田の一太刀はそのまま）
      const td3 = P.takeDamage; P.takeDamage = function (a, s) { const u = this.u, solo = u.soloFor, m = u.hitKind === 'gun' || u.hitKind === 'arrow';
        if (solo && solo.alive && s && !s.isStruct && s !== solo && s.team !== u.team && (!m || !s.pos || Math.hypot(s.pos.x - u.pos.x, s.pos.z - u.pos.z) > 8)) { u.hitKind = null; return 0; }   // 11/19 cloud-08：一騎討ちの間は北条の弓・鉄砲も手を止める（本丸の段で20〜30m 先の矢弾に削られ、main で act bot 0/4。間近の流れ弾は通す）
        return td3.call(this, a, s); }; } }
    const D = KURUWA.dai, HN = KURUWA.hon, NS = KURUWA.nishi;
    yield* YAMA_FIELD.castle(rt);   // K651：出丸の柵・三の丸の大手・障子堀の畝・櫓・本丸と二の丸の柵・旗（戦場を建てる所。北条編 h15 も同じ物を呼ぶ）
    yield 1; yield* toyoForcesK(rt);   // K661：豊臣方の先手と秀次の本陣（h15 は側を入れ替えて同じ関数を呼ぶ）
    yield* YAMA_FIELD.camp(rt);   // K651：秀次の本陣の幕・床几・幟（戦場を建てる所。北条編 h15 も同じ物を呼ぶ）
    const n = RANKS[rt.G.rank]?.squad;
    if (n) rt.makeSquad({ x: START.x + 2, z: START.z - 8 }, Math.PI, [{ kind: 'spear', n }]);
    // 秀次の後ろに続く七万の本隊は、街道の坂のずっと下（動ける所の外・近づけない遠さ）にだけ置く
    const DA = (x, z, w, d, count, facing, seed) => W.addDistantArmy({ x, z, w, d, count, facing, farFill: true, armor: 0x2b2723, team: 0, flagTex: flagTexture('toyotomi'), mon: 'toyotomi', seed });
    // 外の尾根にも後続を残す。近くでは本物の兵だけを描く共通の距離制限を保つ。
    yield 1; F.host = [DA(16, 340, 100, 50, 700, Math.PI, 15901), DA(-60, 320, 65, 40, 500, Math.PI * 0.9, 15902),
      DA(310, 150, 45, 90, 600, Math.PI, 15903), DA(-310, 80, 45, 100, 600, Math.PI, 15904),
      DA(310, -80, 45, 100, 600, Math.PI, 15905)];
    for (const g of F.host) if (g && g.army) g.army.noWake = true;
    // 段が進むごとに、遠くの本隊も街道の坂を城へ詰める（標準 十二の2。動ける所の外のまま）
    // 南の二陣は前端が動ける範囲へ入る前に止める。横の尾根は東西とも範囲外。
    const hostRoom = [340 - 50 - 246, 320 - 40 - 246, Infinity, Infinity, Infinity];
    F.hostUp = (d, secs) => {
      for (let i = 0; i < F.host.length; i++) {
        const g = F.host[i], step = Math.min(d, hostRoom[i]);
        if (g && g.advance && step > 0) { g.advance(step, secs); hostRoom[i] -= step; }
      }
    };
    yield 1; yield* mamiyaForcesK(rt);   // K661：岱崎出丸の間宮康俊の隊と竹束の後ろの鉄砲組（h15 は側を入れ替えて同じ関数を呼ぶ）
    // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：岱崎出丸 → 障子堀 → 三の丸の虎口 → 二の丸 → 本丸。
    //   段の守りは段に入ってから出て来るので、組は getter で渡す。今の段の守りだけが打って出て、奥は持ち場で構えて待つ
    yield 1; const alive = (...gs) => gs.filter((g) => g && g.count > 0 && !g.routed);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // 12/12 11時 持ち主（重さ・spawn_scan 描かず）：本丸の段の始めに松田康長（騎馬）の旗本の一人目の作りが 55ms・田中吉政 11ms・北条氏勝の手（24秒）41ms。
    //   読み込みの間に同じ姿を一度作って消す（上田・鳶ヶ巣と同じ prewarmSteps）。筋・数・出る時は変えない。?k1212pw=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212pw=0/.test(location.search))) {
      const fo = { faction: 'hojo' };
      yield* prewarmSteps(rt, [
        { team: SH.choso, o: fo, list: dress([{ type: 'busho', n: 1, o: { name: '松田康長', hat: 'kabuto_m', haori: 0x5a2a1c, horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1 }, { type: 'gun', n: 1 }, ...(K1212Q ? [{ type: 'cavalry', n: 1 }] : [])], HOJO) },   // 12/12 13時半：馬出しの隊の騎馬（278秒 将と騎馬 8人 23ms）も先に一度作る
        { team: SH.choso, o: fo, list: dress([{ type: 'busho', n: 1, o: { name: '松田康郷', invuln: true, noTarget: true, hat: 'kabuto_m', horse: false } }], HOJO) },
        { team: SH.choso, o: fo, list: [{ type: 'busho', n: 1, o: { name: '北条氏勝', invuln: true, horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1 }] },
        { team: SH.toyo, list: dress([{ type: 'busho', n: 1, o: { name: '田中吉政', invuln: true, hat: 'kabuto_m', haori: 0x2f2c26 } }, { type: 'samurai', n: 1 }], TOYO) },
      ]);
    }
    yield 1; F.stages = siegeStages(rt, [
      { get groups() { return alive(F.dai); }, done: () => F.step >= 2, report: '岱崎出丸の守り、まだ崩れませぬ！', reportAfter: 200 },
      { get groups() { return alive(F.pit, F.rim); }, done: () => F.step >= 3, report: '障子堀の畝で、味方が足を取られております！', reportAfter: 70 },
      { get groups() { return alive(F.uma, F.san); }, done: () => F.step >= 4, report: '三の丸の虎口、まだ破れず！', reportAfter: 70 },
      { get groups() { return alive(F.ni); }, done: () => F.niGive || !alive(F.ni).length || F.ni.count < (F.ni._stN || 1) * 0.4, report: '二の丸の守り、しぶとく粘っております！', reportAfter: 70 },
      { get groups() { return alive(F.hon, F.kogo); }, done: () => false },
    ], { runner: '使番' });

    // 12/15 kaito「兵は開戦から布陣の位置で並ぶ。途中で湧かせない」：障子堀の縁の鉄砲は始めから堀の向こうの柵の内に構える（障子堀の段で組まず、ここの組をそのまま使う）
    yield 1; F.rim = yield* enemyGroup.k(rt, { faction: 'hojo', ...CK(12), name: '堀の縁の鉄砲', fixed: true, historicalOrders: true, anchor: { x: CROSS_X + 4, z: SHOJI.z0 - 6 }, facing: 0, order: 'hold', aggro: 10, width: 16, morale: 85, formation: 'line', fleeDir: { x: 0, z: -1 }, dmgMult: 0.55, ...(K1212Q ? { queue: 'foot', onFull: (g) => { for (const u of g.units) if (u.type === 'gun' && !u._k1212r) { u._k1212r = 1; u.dmg *= 0.45; } } } : {}) },
      dress([{ type: 'gun', n: 10 }, { type: 'ashigaru', n: 8 }], HOJO));
    yield 1; W.setTime('day');
    rt.setPhase('brief');
    // 戦の前の会話（待つ目標は出さない。始めから出丸へ寄る。kaito AZ・BA 3）
    // 11/19 k41：前夜の三言（0.5〜13.7秒）と重なって字幕が13〜17秒遅れていた→戦の前の会話は朝になってから（十六秒）
    rt.after(16, () => { if (!rt.flags.ending) rt.say('豊臣秀次', '今日のうちに山中を揉み落とす。先手は岱崎出丸へ掛かれ', 4.5); });
    rt.after(21, () => rt.say('一柳直末', '北条の鉄砲は多いぞ。出丸の前で足を止めるな', 4));
    rt.after(25.4, () => rt.say('堀秀政', '我らは東の尾根から三の丸の横へ回る。挟んで落とすぞ', 3.5));
    // K355（漫画 sengoku_gonbee_16 から・自分の言葉）：関東の赤土は雨で粘り滑るが、掘った土塁は崩れにくい／土塁一面に梯子を掛ける総攻め
    yield 1; rt.after(30, () => { if (!rt.flags.ending) rt.say('組頭', 'この赤土は濡れると滑る。足を取られるな、畝の筋を外すな', 3.5); });
    rt.after(44, () => { if (!rt.flags.ending && rt.flags.step <= 1) rt.say('足軽頭', '土塁は梯子で登れ。法螺が鳴れば、一面に掛けるぞ', 3.5); });
    // 出陣（段0）：諸将の旗と山中城を見上げ、先手の列へ。少しして出丸攻め（t09_yamanaka/shutsujin.js）
    tahoumen.install(rt);
    shoshou.install(rt);
    shutsujin.install(rt, {});
  },

  // ① 岱崎出丸の東の柵を破り、間宮康俊の隊を討つ
  dai(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t;
    F.dai.garrison = false;   // 出陣の段の持ち場の守りを解く（上の 11/18 21:10）
    rt.setPhase('dai');
    sfx('horagai', 0.8);
    rt.obj('main', '出丸の手勢を崩し間宮を討つ', 'main');   // 11/18 写真：「間宮｜康俊」と名の中で折れた。読点を外し一つの句に
    const D = KURUWA.dai;
    // 11/18 18:20 UTC 持ち主 クラウド（act bot POSLOG 三戦）：印「間宮康俊」が手勢の真ん中に立ち、間宮本人は六m 余り外。本人は印に着いても間宮に刃が届かず、出丸の段が百七十〜二百五十秒続いた。印は間宮本人に付ける（討たれたら手勢の真ん中）
    { const daiC = centerOf(F.dai); rt.marker('dai', () => { const m = F.dai.units.find((u) => u.type === 'busho' && u.alive && !u.gone); return m ? { x: m.pos.x, z: m.pos.z } : daiC(); }, '間宮康俊', { red: true, group: F.dai }); }
    // 先手は柵の前へ寄り、柵を打ち破って出丸へ斬り込む（柵の向こうの敵を追って立ち往生しない）
    const inside = { x: D.x, z: D.z };
    // 破れ口の少し内側まで進んでから城内へ向かう。残った柵を全部壊すまで足止めしない。
    const mouths = F.daiWall.map((s) => {
      const x = (s.seg[0] + s.seg[2]) / 2, z = (s.seg[1] + s.seg[3]) / 2;
      const dx = D.x - x, dz = D.z - z, d = Math.hypot(dx, dz) || 1;
      return { s, x: x + dx / d * 3, z: z + dz / d * 3, dx, dz };
    });
    // 土橋に面した一枚を攻める。南の角の破れ口へ斜めに寄ると畝堀へ落ちる。
    const bridgeMouth = mouths.reduce((a, b) =>
      Math.hypot(b.x + 28, b.z - 176) < Math.hypot(a.x + 28, a.z - 176) ? b : a);
    F.daiBridge = bridgeMouth.s;
    const bridgeWest = { x: -32, z: 176 }, bridgeEast = { x: -6, z: 176 };
    // 打って出る守兵も堀を斜めに横切らず、開いた土橋を通って寄せ手へ向かう。
    // 12/9 クラウドわ（K834 の広げた版・act bot 九本に三本の止まり）：広げた布陣の表の西の斜面の塊（ym13）と斬り合う寄せ手へ、間宮が出丸の西の土塁の外（-79,132）まで
    //   打って出て本人が追い、障子堀の段に出丸の西の外（-62,172）で土塁に押し付いて千秒止まった。出丸の守兵は出丸の西の縁より外（x<-60）の敵を追わない（?k834dai=0 で前）
    const westOk = (v) => !K834_DAI || v.pos.x > -60;
    F.dai.assault = (u) => {
      if (K834_DAI && u.pos.x < -62) return inside;
      const enemy = rt.army.nearestEnemy(u, 60, (v) => !v.isStruct && !v.fleeing && westOk(v) &&
        !crossesDaiMoat(u.pos, v.pos) && Math.abs(v.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, v.pos));
      // 11/18 クラウド（K358）：突き入りの手勢五十が先頭の本人一人へ揃って向かい、act bot が出丸の土橋で十秒で倒れた（8m 内に敵45〜57・狙う者30）。
      //   本人へ向かうのは間宮と五人に一人まで。ほかは本人の近く（12m 内）の寄せ手（一柳・中村の兵）へ当たる。斬られれば重いままで、群がる数だけ分ける
      if (enemy && enemy.isPlayer && u.type !== 'busho' && (u.slot || 0) % 5 !== 0) {
        const foe = rt.army.nearestEnemy(u, 60, (v) => !v.isPlayer && !v.isStruct && !v.fleeing && westOk(v) && Math.hypot(v.pos.x - enemy.pos.x, v.pos.z - enemy.pos.z) < 12 &&
          !crossesDaiMoat(u.pos, v.pos) && Math.abs(v.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, v.pos));
        if (foe) return foe.pos;
      }
      if (enemy) return enemy.pos;
      if (bridgeMouth.s.alive !== false && bridgeMouth.s.hp > 0) return inside;
      if (u.pos.x < -30 && Math.abs(u.pos.z - 176) > 3) return bridgeWest;
      return daiApproach(u) || bridgeEast;
    };
    F.dai.historicalOrders = true;
    F.dai.leaderAssault = true;   // 最期の突き入りを、将だけ後列へ戻る判断で止めない。
    const fence = (u) => {
      // 柵を目指して斜めに進むと、東の畝堀へ落ちる。先手も本人と同じ土橋へ揃える。
      // 東岸では先に街道を北上し、堀の中では近い岸へ戻ってから渡る。
      const approach = daiApproach(u);
      if (approach) return approach;
      if (u.pos.x > -30) return bridgeMouth.s.alive !== false && bridgeMouth.s.hp > 0 ? bridgeMouth.s : bridgeMouth;
      // 渡り終えた兵は出丸の中心で止まらず、見通せる残兵へ寄って本人を支える。
      const enemy = rt.army.nearestEnemy(u, 30, (v) => !v.isStruct && !v.fleeing &&
        !crossesDaiMoat(u.pos, v.pos) && Math.abs(v.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, v.pos));
      if (enemy) return enemy.pos;
      return inside;
    };
    // 先手は土橋と柵を優先し、目の前の敵だけ払う。離れた守兵への応戦で柵攻めを止めない。
    fence.gateOnly = true;
    // 全員の整列を待つと、柵に阻まれた後列が着けず攻撃へ移れない。先頭から柵を攻める。
    const go = (g) => { g.formation = 'column'; g.colW = 3; g.order = 'assault'; g.assault = fence; g.anchor = { x: -6, z: 176 }; g.speed = 3; g.onArrive = null; };
    go(F.ichi); go(F.naka);  // 持ち場も堀の中へ置かず、東岸の土橋の口へ。
    // 柵が破れても二陣を温存する。山内・堀の手は出丸制圧後に障子堀へ続く。
    const reserve = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 3; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x, z }; q.formation = 'yari'; q.width = 16; }; };  // 11/17 タ四：待機で一点に重なる（69組）のを、横を広げて散らす
    reserve(F.yama, 12, 194);
    // 堀の手を、到着後に出丸の柵へ引き返させない。
    reserve(F.hori, SHOJI.x1 + 22, SHOJI.z1 + 18);
  },

  // ② 障子堀の畝の上を渡る
  shoji(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t;
    rt.setPhase('shoji'); rt.unmark('dai');
    // 11/21 cloud-08（章の通し・携帯）：通しの身分（組なし）で出丸の斬り合いに命を削られたまま堀の縁の鉄砲の下へ入り、畝の上で倒れた（285秒）。出丸を取ったら一息（大手の段と同じ六割まで）
    { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
    if (rt.player?.u?.soloFor) rt.player.u.soloFor = null;   // 出丸の間宮との一騎討ちの印を次の段へ持ち越さない（11/19）
    tahoumen.step(rt, 2);
    // 生きた組頭がいても、制圧した出丸に踏みとどまらせない。
    if (!gone(F.dai)) { F.dai.noRout = false; F.dai.order = 'retreat'; F.dai.morale = 0; }
    // 11/18 15:30 UTC 持ち主 クラウド kaito2（act bot 描かず・POSLOG）：退く間宮の残兵四〜十九人が出丸の東の口（-34,175）に五十五秒居残り、
    //   本人がそれを追って障子堀の段が百三十秒に延びた。段に入って十五秒で、本人から十四m より遠い残兵は城の奥へ落ちた事にして消し、近い者は北へ退かせる
    // 11/28 23:55 UTC クラウド 山中城の一時間の持ち主（K582 流れ・せっかち bot POSLOG）：本人が出丸の東の口（-32,170〜-34,174）で退く残兵に塞がれ（寄3・速0）
    //   三十八秒動けず、障子堀の段に「六十秒、任務札が変わらず敵もいない」★★。十五秒・十五秒の待ちを八秒・十秒に（退く・落ちる形は同じ）
    rt.after(8, () => {
      const g = F.dai;
      // 崩れた隊は gone() が真になるので、残る者の有無で見る
      if (rt.flags !== F || F.ending || F.step !== 2 || !g) return;
      const p = rt.player.u.pos;
      for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 14) rt.army.despawn(u);
      if (g.units.some((u) => u.alive && !u.gone)) dropBehind(rt, g);
      // 出丸の東の口（幅の狭い土橋）で退く者が詰まって本人の通り道を塞ぐ（act bot：十四m 内の三〜四人が八十秒口に残った）。十五秒後には残りも落ちた事にする
      rt.after(10, () => { if (rt.flags !== F || F.ending || !g) return; for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); });
    });
    // 11/19 04:15 UTC 持ち主 クラウド kaito2（中学生 bot POSLOG 99〜124秒）：出丸が落ちても、出丸の北の物見櫓の守り（共通の perch）二人が櫓に残り、
    //   本人がそれを追って出丸の北の外（-13,212）へ迷い、印から百二十m 余りで三十秒何も無かった。出丸の六十m 内の櫓の守りは、出丸と共に退いた事にする
    for (const g of rt.army.groups) {
      if (g.team !== 1 || !/櫓の守り/.test(g.name || '') || gone(g)) continue;
      const c = g.center();
      if (Math.hypot(c.x - KURUWA.dai.x, c.z - KURUWA.dai.z) < 60) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
    }
    // 11/13 クラウドE：戦の途中から続ける時（battle_checkpoint）は出丸の段を流すだけで土橋の柵が破れず、
    //   出丸の内にいる本人が土橋へ出られず（-30,176）で往復し続けた。この段は柵が破れた後なので、ここで必ず開ける。
    { const s = F.daiBridge; if (s && s.alive !== false && s.hp > 0) rt.army.damage(s, s.hp + 1, null); }
    rt.award((t) => t.side.push('岱崎出丸を抜いた'), '岱崎出丸を抜いた');
    rt.obj('main', '障子堀を畝の上で渡る', 'main');
    F.hostUp(18, 30);
    rt.say('中村一氏', '堀へ落ちれば這い上がれぬ。畝から足を外すな', 4);
    // 堀の底に潜む槍（落ちた者を下から突く）と、向こうの縁の鉄砲
    const mz = (SHOJI.z0 + SHOJI.z1) / 2;
    F.pit = enemyGroup(rt, { faction: 'hojo', ...CK(8), name: '堀の底の槍', anchor: { x: CROSS_X + 9, z: mz + 4 }, facing: 0, order: 'hold', aggro: 7, width: 10, morale: 80, ambush: true, fleeDir: { x: 0, z: -1 }, dmgMult: 0.35 },
      dress([{ type: 'ashigaru', n: 8 + more(rt, 0.3) }], HOJO));
    // 対岸を守る下知を共通の打って出る処理で変えず、鉄砲と柵の射撃を残す。
    F.rim = (F.rim && F.rim.count && !F.rim.routed) ? F.rim : enemyGroup(rt, { faction: 'hojo', name: '堀の縁の鉄砲', fixed: true, historicalOrders: true, anchor: { x: CROSS_X + 4, z: SHOJI.z0 - 6 }, facing: 0, order: 'hold', aggro: 10, width: 16, morale: 85, formation: 'line', fleeDir: { x: 0, z: -1 }, dmgMult: 0.55, ...(K1212Q ? { queue: 'foot', onFull: (g) => rimDmg(g) } : {}) },
      dress([{ type: 'gun', n: 10 }, { type: 'ashigaru', n: 8 }], HOJO));
    // 12/12 13時半 クラウド 山中城の持ち主（重さ・spawn_scan 描かず iPhone 見なし）：障子堀の段の始め（144秒）に堀の縁の鉄砲 14人を一コマで組み 142ms → 一コマ二人ずつ（数と並びは同じ。?k1212q=0 で前）
    function rimDmg(g) { for (const u of g.units) if (u.type === 'gun' && !u._k1212r) { u._k1212r = 1; u.dmg *= 0.45; } }
    rimDmg(F.rim);
    F.cross = { x: CROSS_X, z: SHOJI.z0 - 5 };
    rt.marker('cross', F.cross, '障子堀', { h: 2 });
    // 対岸の柵の内から、畝へ詰めた寄せ手を鉄砲と矢で狙う。兵は増やさない。
    F.rimWall = wallLine(rt, [[-4, SHOJI.z0 - 3], [7, SHOJI.z0 - 3], [13, SHOJI.z0 - 3], [28, SHOJI.z0 - 3]], { team: 1, hp: 180, name: '障子堀の柵', gaps: [2], segLen: 6 });
    for (const s of F.rimWall) { s.noClimb = true; s.bodyPadding = 0.3; }
    F.rimFire = makeSamaFire(rt, [{ structs: F.rimWall, inside: { x: 10, z: SHOJI.z0 - 12 } }], { heads: false, near: 70, close: 15, base: 1.2, peak: 5, arrows: 0.45, hurt: 0.25, rain: 0.6, volley: 4 });
    // 11/18 22:10 UTC 持ち主 クラウド kaito2（中学生 bot POSLOG 186→280秒）：出丸から障子堀まで百十m を歩く間、敵も出来事も無く三十秒だった。
    //   出丸と堀の間で本人の二十五m 内に敵の無いまま五秒たてば、行く手の藪から間宮の手の残り（退き口の殿・鉄砲三・槍五）が打って出る（update の F.road）。
    //   初めは街道の東に据えたが、味方の寄せ手が先に崩し本人は会わなかった（中学生 bot POSLOG 98〜113秒）ので、本人の行く手に出す
    // 一箇所開けば破れ口から渡る。残る柵を順に全部壊させると後続が対岸へ来ない。
    // 柵には初めから畝の正面（7〜13m）に口がある。壊れた区画だけを探すと、
    // 開いている口を使わず、後続まで生きた柵へ押し付いてしまう。
    const mouthAt = (s, x) => ({ s, x, z: SHOJI.z0 - 5, approach: { x, z: SHOJI.z0 - 1 } });
    const mouths = [mouthAt(null, CROSS_X),
      ...F.rimWall.map((s) => mouthAt(s, (s.seg[0] + s.seg[2]) / 2))];
    const exits = [-SHOJI.cell, 0, SHOJI.cell, SHOJI.cell * 4].map((dx) => ({ x: CROSS_X + dx, z: SHOJI.z0 - 1 }));
    const assault = (u) => {
      // 隊の先頭が着いても後列は畝の途中にいる。一人ずつ岸へ出るまでは横へ曲げない。
      if (u.pos.z >= SHOJI.z0) {
        let exit = exits[0];
        for (const e of exits) if (Math.abs(e.x - u.pos.x) < Math.abs(exit.x - u.pos.x)) exit = e;
        return exit;
      }
      let wall = null, wd = Infinity, mouth = null, md = Infinity;
      for (const m of mouths) {
        const d = Math.hypot(m.x - u.pos.x, m.z - u.pos.z);
        if (!m.s || m.s.alive === false || m.s.hp <= 0) { if (d < md) { mouth = m; md = d; } }
        else if (d < wd) { wall = m.s; wd = d; }
      }
      if (!mouth) return wall || F.cross;
      // 脇の畝から口の奥へ斜めに進むと隣の杭に当たる。手前で口の正面へ揃える。
      if (u.pos.z > SHOJI.z0 - 3 && Math.abs(u.pos.x - mouth.x) > 1.5) return mouth.approach;
      return u.pos.z > mouth.z ? mouth : F.cross;
    };
    const path = (g, dx) => {
      if (gone(g)) return;
      g.formation = 'column'; g.colW = 1; g.march = false; g.order = 'path';
      // 出丸で空いた持ち場を詰めてから一列にする。元の番号のままでは後列が
      // 戦場の南端を越え、道へ戻す処理で始点の一点に集まってしまう。
      let slot = 0;
      for (const u of g.units) if (u.alive && !u.gone) { u.slot = slot++; u.aiT = 0; }
      g._slotFit = null; g._mix = null; g._tailCheckAt = 0;
      // 出丸から北東へ直進すると、脇の畝堀へ斜めに落ちる。西の先手だけ土橋へ戻して渡す。
      // 東の二陣は戻さず、それぞれの畝へ続く。
      const c = g.center();
      // 攻め口の基準点は土橋の東岸に残る。制圧した隊の現在地へ合わせないと、
      // 東岸→出丸→東岸と土橋を往復し、後続が障子堀へ続けなくなる。
      g.anchor = { x: c.x, z: c.z };
      // 12/23 14:00 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1317 ★★ 159秒 shoji「60秒、任務札が変わらず敵もいない」・POSLOG：
      //   中村一氏の隊（真ん中 (-26,174)＝もう土橋の上・柵の外）がこの道でまず西の (-32,176)＝出丸の破れ口へ戻り、四十秒そこで詰まった。
      //   本人は破れ口の内 (-33,179) で出られず速さ 0、障子堀へ向かえたのは 150秒過ぎ）：柵の線（x −28）より東にいる隊は破れ口へ戻らず、そのまま土橋を東へ（?k1223nb=0 で前）
      g.path = c.x < -11 ? ((K1223NB_OFF || c.x < -28) ? [[Math.min(c.x, -32), 176], [-6, 176]] : [[-6, 176]]) : [];
      // 対岸の柵（z0−3）の手前まで畝を渡り切る。堀の中で横へ揃え直すと畝から落ちる。
      g.path.push([CROSS_X + dx, SHOJI.z1 + 10], [CROSS_X + dx, SHOJI.z0 - 1]);
      // 本人が先に渡ると、次の下知は未通過の道へ継ぎ足される。
      // 岸で口の正面へ揃えて抜ける所まで残し、脇の畝から柵を斜めに横切らせない。
      if (dx) g.path.push([CROSS_X, SHOJI.z0 - 1]);
      g.path.push([CROSS_X, SHOJI.z0 - 5]);
      // 初めの折れから後列を道に沿わせる。隊の向きだけを回して畝の脇へ押し出さない。
      g.path.unshift([g.anchor.x, g.anchor.z]);
      g.pathIdx = 1; g.roadColumn = true; g.followColumnRoad = true; g.speed = 3;
      // 11/17 クラウド kaito2：act bot で山内一豊の隊40人が86秒に (11,200) の一点へ重なった（86組・2回）。
      //   一列の後ろの兵の持ち場は道の始まりより後ろへ伸びるが、道へ沿わせる処理（columnWay）が始まりの一点へ縮めていた。
      //   待っていた所の後ろ（南の坂、動ける端 236 の内）へ道を足し、後列が並ぶ筋を残す
      if (g === F.yama) {
        const bz = Math.min(c.z + 26, 228);
        g.path.unshift([c.x - 30, bz], [c.x, bz]);
        g.pathIdx = 3;
      }
      const arrive = g.onArrive = (q) => { q.order = 'assault'; q.assault = assault; q.seekRange = 30; };
      // 11/14 クラウドか：act bot で中村一氏の隊の頭（渡辺勘兵衛）が道の終わり (0,82) に着いたまま、出丸に残った一人を待って20秒止まった（14回）。
      //   道を歩き終えて十二秒待っても揃わない時は、着いた者から攻め掛かる（遅れた者は assault の寄せで後から続く）
      let doneAt = -1;
      const watch = () => {
        if (rt.flags !== F || F.ending || gone(g) || g.onArrive !== arrive) return;
        if (g.order === 'path' && g.path && g.pathIdx >= g.path.length) {
          if (doneAt < 0) doneAt = rt.t;
          else if (rt.t - doneAt > 12) { g.onArrive = null; arrive(g); return; }
        }
        rt.after(2, watch);
      };
      rt.after(2, watch);
    };
    // 11/17 タ四：act bot で馬上の堀秀政・中村一氏が障子堀の畝の先（35,103）(15,105) で330秒立ち尽くした（二回に一回）。畝は馬が渡れない。堀へ掛かる前に馬を下り、徒歩で畝を渡る（障子堀攻めは武将も下馬した）
    for (const g of [F.ichi, F.naka, F.yama, F.hori]) if (!gone(g)) for (const u of g.units) if (u.mounted && cnt(u) && !u.gone) rt.army.setMounted(u, false);
    path(F.ichi, -SHOJI.cell); path(F.naka, SHOJI.cell); if (!gone(F.yama)) path(F.yama, 0);
    if (!gone(F.hori)) path(F.hori, SHOJI.cell * 4);
  },

  // ③ 三の丸の大手：馬出しへ寄せる → 打って出た北条の隊を迎え撃つ → 退く兵に続いて大手門から入る（付け入り。docs/kaito_refs_1103 の ref04〜07）
  ote(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t; F.sub = 'yose';
    // 堀を渡り切った所で一息（11/9 bot：堀の縁の鉄砲で削られたまま馬出しの突き出しに当たり、三度倒れた）
    { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
    rt.setPhase('koguchi'); rt.unmark('cross');
    // 11/14 クラウドか：障子堀の段で置かれた新手が大手の段まで本人の背を追い、act bot を倒した（532秒・傷の六割が新手）。
    //   堀を渡り切ったら、前の段の新手と出丸の残りは城の奥へ崩れて退く（大手の層は馬出し・堀の縁・三の丸の守り）
    rt.after(12, () => {
      if (rt.flags !== F || F.ending || F.step !== 3) return;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || gone(g) || g.routed || !(g.isReserve || g.name === '新手' || g === F.dai)) continue;
        dropBehind(rt, g);
      }
    });
    tahoumen.step(rt, 3);
    // 11/18 クラウド kaito2（一枚表③）：本人が畝を先に渡ると、一列で渡る先手は九十m 後ろ（z 160〜175）に残り、大手の前で本人一人に見えた。
    //   五十m より遅れた先手は足を速め、堀の南に残る味方の新手も畝を渡って馬出しの前の口へ続く
    { const P = rt.player.u.pos; for (const g of F.toyo) if (!gone(g)) { const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) > 50) g.speed = 4; } }
    shinteFollow(rt, [[SP.at.mouths[1].lane.x, SP.at.mouths[1].lane.z]]);
    // 士気だけでは頭の生きた槍組が戦い続けるので、退く下知も出す。鉄砲組は下で城内への退路に替える。
    for (const g of [F.pit, F.rim]) if (!gone(g)) { g.noRout = false; g.order = 'retreat'; g.morale = 0; }
    // 11/10 クラウド：堀の縁の鉄砲は持ち場に固く据えた（fixed）ため士気が尽きても退かず、渡り終えた本人を五m 先から狙い続けた。
    //   bot は狙いを避け続けて堀の手前（20,88）で九分止まった。渡り切ったら馬出しの裏から三の丸へ退かせ、城の内で消す
    if (!gone(F.rim)) {
      const g = F.rim, A = SP.at, M = A.mouths[1], c = g.center();
      // 頭が討たれた隊も、共通の敗走で退去経路を北向きに上書きさせない。
      g.noRout = true; g.morale = 100;
      g.fixed = false; g.historicalOrders = true; g.noPursue = true; g.retreatOnly = true; g.order = 'path'; g.speed = 2.8;
      // 馬出しの正面は柵と堀で閉じている。中心へ直進させず、寄せ手と同じ横の口・土橋を通す。
      // 横陣のままでは後列が口の脇へ広がるので、退く兵も通過した道に沿う二列にする。
      g.formation = 'column'; g.colW = 2; g.march = false; g.roadColumn = true; g.followColumnRoad = true;
      g.anchor = { x: c.x, z: c.z };
      g.path = [[c.x, c.z], ...[M.far, M.lane, M.outer, M.inner, A.uma, A.bridgeOut, A.bridgeIn, A.gateOut, A.gate, A.plaza].map((p) => [p.x, p.z])]; g.pathIdx = 1;
      for (const u of g.units) if (u.type === 'gun') u.dmg = 0;
      // 11/18 17:20 UTC 持ち主 クラウド kaito2（act bot 144秒・大手の段）：退く堀の縁の鉄砲が本人のそばで六秒なにもせず立った（打たない退き手のまま敵として数えられ、本人も迷う）。
      //   二の丸の守りの退きと同じく、退く間は逃げる者にする（本人も追わない）
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; }
      g.onArrive = (q) => { for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u); };
    }
    rt.award((t) => t.side.push('障子堀を渡った'), '障子堀を渡った');
    rt.obj('main', '馬出しから出た北条の隊を迎え撃つ', 'main');
    F.hostUp(18, 30);
    // 北条氏勝の手（玉縄の援兵）は、間宮の勧めで出丸の戦の前に城を落ちている（間宮が「氏勝殿も直元も落とした」と言う）。
    //   障子堀の後に退く隊として出すと、退いた人の名札が本丸の前に残り、話の順も逆になった（critic60 山中 10）。ここでは出さない
    const A = SP.at, M = A.mouths;
    // 馬出しに詰める北条の隊（騎馬と槍）。寄せ手が来ると脇の口から打って出て、一柳の隊の横を突く
    F.uma = enemyGroup(rt, { faction: 'hojo', ...CK(14), name: '馬出しの北条の隊', fixed: true, ...(K1226UP_OFF ? {} : { popOk: true, histStay: true }), formation: 'yari', anchor: { ...A.uma }, facing: 0, width: 6, aggro: 4, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.25, ...(K1212Q ? { queue: 'foot', onFull: (g) => umaDmg(g) } : {}) },   // 11/15 クラウド：0.4 で act の倒れの傷の一番（131・110）が三回続いた
      dress([{ type: 'samurai', n: 3 }, { type: 'cavalry', n: 5 }, { type: 'ashigaru', n: 16 }], HOJO));
    // 12/12 13時半 クラウド 山中城の持ち主（重さ）：馬出しの段の始め（242秒）に馬出しの隊 19人・三の丸の守り 22人を一コマで組み 44〜83ms → 足軽と鉄砲足軽は一コマ二人ずつ（将と侍・騎馬はすぐ。?k1212q=0 で前）
    const umaDmg = (g) => { for (const u of g.units) if (!u._k1212u) { u._k1212u = 1; u.dmg *= 0.7; } };
    const sanDmg = (g) => { for (const u of g.units) if (!u._k1212s) { u._k1212s = 1; u.dmg *= u.type === 'gun' ? 0.25 : 0.7; } };
    F.uma.historicalOrders = true;
    // 12/26 10:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1027 一戦目 POSLOG：虎口の段の始め 210秒、馬出しの隊十九人は馬出し (24,85) でなく
    //   百三十m 西の端 (-108,97) に居て、打って出てから馬出しへ四十秒歩き戻り、引き上げを止めた七十五秒が歩きで尽きて虎口の段の本人の討ち 1＝共通の spawn_hide が
    //   本人から見える馬出しに組んだ隊を「途中で出た新手」と見て端の群れへ移していた）→本丸の旗本（K1219HP）と同じく popOk で馬出しの内（土塁の内）に組む
    //   （数・強さ・下知は同じ・兵を消す側は触らない。?k1226up=0 で前）
    //   あわせて共通の全力（all_out「見える敵へ」）の前出しから外す（histStay・打って出と引き上げは筋書きの K.sortie が出す。12/26 05:35 の行の残り「ao=see で一柳へ五十m 出る」）
    if (!K1226UP_OFF) { F.uma.popOk = true; F.uma.histStay = true; }
    // 11/10 クラウドか：act bot は迎え撃ちで命を三割台まで削られ、退く兵に続く段（馬出し〜大手の口）で二回とも倒れた（352・430秒）。
    //   馬出しの隊と三の丸の守りの当たりを七割に、退く段に入る時に一息（命を六割まで）
    umaDmg(F.uma);
    // 枡形の内庭は幅九m。十二列の守兵を置くと塀に持ち場が重なり、門内で詰まる。
    // 折れた櫓門を抜けた先の三の丸に横陣を置き、城内で迎え撃つ。
    F.san = enemyGroup(rt, { faction: 'hojo', ...CK(16), name: '三の丸の守り', fixed: true, historicalOrders: true, anchor: { x: SP.x + 9, z: SP.z - 22 }, facing: 0, order: 'hold', aggro: 12, width: 12, morale: 95, fleeDir: { x: 0, z: -1 }, dmgMult: 0.42, ...(K1212Q ? { queue: 'foot', onFull: (g) => sanDmg(g) } : {}) },
      dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 6 }], HOJO));
    F.san.dmgMult = 0.3;   // 11/10 クラウドか：塀の内から口の筋の本人を二十余m で削り、act bot が馬出しの口で倒れた（410秒）
    // 11/10 クラウドか：全戦共通の全力（all_out.js）が持ち場の三の丸の守りを「見える敵へ」寄せ、門の外の馬出しの先（13,81）まで出て
    //   act bot を囲んで倒した（三回）。城の内の守りとして共通の寄せから外す（門が開けば広場で迎え撃つ）
    F.san.garrison = true;
    sanDmg(F.san); // 11/10 クラウドち：bot が大手の口で背の鉄砲に削られ倒れた（471〜481秒）
    F.sortie = F.K.sortie(F.uma, { fight: 18, mouth: 1, R: 12,
      // 12/23 16:35 UTC クラウド kaito2 山中城の持ち主（せっかち bot 1615：本人は馬出しの印の口 (22,85) に着いたのに、打って出た隊は七十m 先へ迷った一柳の隊 (-49,23) を突き、
      //   本人の前に敵が来ず六十秒待った）→本人が馬出しの四十五m 内にいて一柳の隊が本人から二十五m より遠ければ、本人のいる口の前を突く（?k1223um=0 で前）
      strike: () => { const g = gone(F.ichi) ? F.naka : F.ichi, c = g.center(), pu = rt.player?.u;
        // 12/26 01:00 同じ（0043・0054：一柳の隊の真ん中は堀の西に残る兵に引かれ (-35,36) 辺りになり、本人が口に居ても打って出た隊は西へ四十m 走って寄せ手に 19→11 人削られた）
        //   →本人が馬出しの四十五m 内なら、一柳の隊の遠さを問わず本人のいる口の前を突く（?k1226nr=0 で前）
        if (!K1223UM_OFF && pu && pu.alive && Math.hypot(pu.pos.x - A.uma.x, pu.pos.z - A.uma.z) < 45 && (!K1226NR_OFF || Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 25)) return { x: pu.pos.x, z: pu.pos.z };
        return { x: c.x, z: c.z }; },
      when: (r) => { const u = r.player.u; if (!(r.flags.step === 3 && r.t - r.flags.stepT > 10 && u.alive && Math.hypot(u.pos.x - A.uma.x, u.pos.z - A.uma.z) < 46)) return false;
        // 11/18 クラウド（K358）：本人だけが堀を先に渡ると、馬出しの隊が一人の本人へ打って出て囲み、act bot が倒れた（描かずの通しで 15m 内の味方0〜5）。味方が寄るまで（25秒まで）待つ（長く待たせると堀の縁で背を撃たれ続けた）
        // 11/21 cloud-08（章の通し・携帯）：通しの身分（組なし）で本人が畝を先に渡り、25秒で打って出た馬出しの隊に一人で囲まれて倒れた（216秒）。味方を待つ間を45秒に
        if (r.t - r.flags.stepT > 45) return true; let n = 0; for (const q of r.army.units) if (q.alive && q.team === u.team && q !== u && Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < 25) n++; return n >= 8; },
      // 12/25 15:35 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1524 二戦とも、虎口の段「馬出しから出た北条の隊を迎え撃つ」を
      //   本人の討ち取り 0・1 で抜けた＝打って出た隊は味方の槍に三割五分を削られると十八秒より前でも引き上げ、本人が何もしなくても札が進んだ・K1497 易しすぎ）：
      //   本人が打って出た後に三人討つまで（七十五秒まで・残りが三人を切るまで）は引き上げず、本人が離れていれば本人へ向かう。その間は段の七十五秒の刻限も百二十五秒まで延ばす（?k1225pk=0 で前）
      hold: (r) => {
        if (K1225PK_OFF) return false;
        const F = r.flags, pu = r.player?.u, g = F.uma;
        if (!pu || !pu.alive || !g || gone(g)) { F._pkHold = false; return false; }
        if (F._pkK0 === undefined) { F._pkK0 = r.stats.kills; F._pkT0 = r.t; }
        const live = g.units.filter((q) => q.alive && !q.gone && !q.fleeing);
        // 12/25 21:50 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 2120 二戦とも虎口の段の本人の討ち取り 0・0：打って出た隊が味方の槍に討たれ・逃げ尽くし、
        //   umaBroken で三人を待たずに段が進んだ）→引き上げを止めている間は、打って出た隊を寄せ手の刃に六倍固く・矢玉三分の一（本人の刃はそのまま・数は同じ。?k1225pk2=0 で前）
        const pkSoft = (on) => { if (K1225PK2_OFF) return; g.defMultNpc = on ? 6 : 0; g.missileCover = on ? 3 : 0; };
        // 12/26 10:30 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1020 一戦目 POSLOG：引き上げを止めた二十秒（221〜243秒）、本人は馬出しの東の口 (22,85) に立ち、
        //   打って出た隊の残り六人は寄せ手に四十倍固いのに一人ずつ背を向けて逃げ（数える兵から外れ）、umaBroken で段が進んで虎口の段の本人の討ち 0）
        //   →引き上げを止めている間は、打って出た隊の者は一人で背を向けない（不退転・止めたら元へ。兵の数・刃・湧き・出し入れはそのまま。?k1226nf=0 で前）
        const pkStand = (on) => { if (K1226NF_OFF) return; if (on) { if (g._nf0 === undefined) g._nf0 = !!g.noRout; g.noRout = true; } else if (g._nf0 !== undefined) { g.noRout = g._nf0; g._nf0 = undefined; } };
        if (r.stats.kills - F._pkK0 >= 3 || r.t - F._pkT0 > 75 || live.length < 3 || Math.hypot(pu.pos.x - A.uma.x, pu.pos.z - A.uma.z) > 60) { if (F._pkHold || !K1225PK3_OFF) pkSoft(false); pkStand(false); F._pkHold = false; if (g.focus === pu) g.focus = null; return false; }
        pkSoft(true); pkStand(true);
        g.morale = Math.max(g.morale ?? 0, 45);
        // 12/26 00:50 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0043 一戦目：本人は馬出しの東の口の外 (26,85) に立ち、打って出た隊は馬出しの内 (11〜21,64〜75) の
        //   十三〜二十m に六十秒居て、十八m の内に入ったとして本人を目がけるのを手放し、寄せ手と斬り合って 18→10 人に減り、虎口の段の本人の討ち 0）
        //   →本人を手放すのは本人の八m 内に入ってから（刃が届く間合い。?k1226nr=0 で前）
        const near = live.some((q) => Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < (K1226NR_OFF ? 18 : 8));
        // 12/25 23時 クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 2252 二戦目：引き上げを止めた七十秒に、本人は馬出しの内 (25,83) で
        //   柵越しの十八m に立ったまま、打って出た隊は六倍固くても寄せ手の槍に 18→3 人まで討たれ、虎口の段の本人の討ち0）→本人が十八m より離れている間は
        //   寄せ手の刃に四十倍固く（本人が寄るまで残る・本人の刃はそのまま。?k1225pk3=0 で前）
        //   23:10 同じ（2310：本人は柵の内 (25,83) で十五〜十七m に立ち、十八m の線の内として六倍に戻り七人が討たれた）→本人の八m 内に一人もいない間は四十倍
        if (!K1225PK3_OFF && !K1225PK2_OFF && !live.some((q) => Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 8)) g.defMultNpc = 40;
        g.order = 'attack'; g.focus = near ? null : pu; F._pkHold = true;
        // 12/25 23:55 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 2319・2333 の四戦に二戦：本人は馬出しの東の口の外 (22〜25,84〜87) に居て、
        //   本人へ向かった打って出た隊が馬出しの内 (11〜20,69〜79) の塀に当たり五十〜百秒止まった＝塀越しで刃が届かず、虎口の段の本人の討ち 0〜2）
        //   →本人へ向かう間、塀が隔てる兵は本人に近い口の筋（内→外→口の道→口の先）を一つずつ歩いて本人の前へ出る。兵の数・刃はそのまま（?k1226ur=0 で前）
        if (!K1226UR_OFF && r.t >= (F._urAt || 0)) {
          F._urAt = r.t + 1;
          const Ms = A.mouths, Mo = Math.hypot(Ms[0].far.x - pu.pos.x, Ms[0].far.z - pu.pos.z) < Math.hypot(Ms[1].far.x - pu.pos.x, Ms[1].far.z - pu.pos.z) ? Ms[0] : Ms[1];
          const R = [A.uma, Mo.inner, Mo.outer, Mo.lane, Mo.far];
          if (Math.hypot(Mo.far.x - pu.pos.x, Mo.far.z - pu.pos.z) < 16) for (const q of live) {
            if (!r.army.wallBetween(q.pos, -1, pu.pos)) continue;
            let bi = 0, bd = 1e9;
            for (let i = 0; i < R.length - 1; i++) {
              const ax = R[i].x, az = R[i].z, dx = R[i + 1].x - ax, dz = R[i + 1].z - az, L2 = dx * dx + dz * dz || 1;
              const t = Math.max(0, Math.min(1, ((q.pos.x - ax) * dx + (q.pos.z - az) * dz) / L2));
              const d = Math.hypot(ax + dx * t - q.pos.x, az + dz * t - q.pos.z);
              if (d < bd) { bd = d; bi = i + 1; }
            }
            let to = R[bi];
            if (Math.hypot(to.x - q.pos.x, to.z - q.pos.z) < 1.5) to = bi + 1 < R.length ? R[bi + 1] : pu.pos;
            q.moveTo = { x: to.x, z: to.z }; q.target = null; q.atk = null; q.aiT = 1.1;
          }
        }
        // 12/26 04:45 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0419 二戦目 POSLOG：引き上げを止めた六十五秒、本人は馬出しの東の口 (23,84) に立ち、
        //   打って出た隊は塀の隔てない十六〜二十三m の馬出しの内 (10〜13,66〜74) に持ち場の組（fixed）のまま留まって寄せ手に 15→7 人討たれ、虎口の段の本人の討ち 0）
        //   →引き上げを止めている間は持ち場を離し、塀の隔てない八m より遠い兵は斬り合っていなければ本人へ詰める（数・刃はそのまま・本人を狙う数は下の四人の見張りのまま。?k1226pc=0 で前）
        if (!K1226PC_OFF && r.t >= (F._pcAt || 0)) {
          F._pcAt = r.t + 1; g.fixed = false;
          for (const q of live) {
            if (q.atk || q.swing || Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 8 || r.army.wallBetween(q.pos, -1, pu.pos)) continue;
            q.target = pu; q.aiT = 1.1;
          }
        }
        return true;
      },
      onOut: (r) => this.sally(r), onBack: (r) => this.sallyBack(r), onTsukeiri: (r) => this.openGate(r, true) });
    rt.marker('ote', { x: M[1].far.x, z: M[1].far.z }, '馬出し', { h: 3 });
    // 寄せ手は馬出しの左右の口の前へ（大手を攻める）
    const go = (g, P) => {
      if (gone(g)) return;
      // 本人が先に渡っても、後続の畝と対岸の口を飛ばさない。渡る間は一列を保つ。
      const crossing = g.units.some((u) => cnt(u) && !u.gone && u.pos.z >= SHOJI.z0 - 1);
      g.formation = 'column'; g.colW = crossing ? 1 : 2;
      // 先頭が岸に着いても後列は堀の中にいる。移動号令に替えると道が無効になり、
      // 堀秀政の後列が（35,103）から柵の口へ斜めに向かって止まる。
      continuePath(g, [[P.x, P.z]]);
      g.speed = 3;
      if (g === F.hori) g.retreatOnly = true;   // 11/17 ム三：堀秀政の隊が柵の前の敵に足を取られ20秒止まる。手の届く敵だけ払って進む
      g.onArrive = (q) => { q.retreatOnly = false; q.colW = 2; q.order = 'attack'; q.seekRange = 24; q.anchor = { x: P.x, z: P.z }; };
    };
    go(F.ichi, M[1].far); go(F.naka, M[0].far);
    // 渡った山内の隊を堀側へ戻さない。南へ八mずらすと、開口から集合点への道が
    // 対岸の柵を斜めに横切り、後続まで（16,87）付近で重なって止まる。
    go(F.yama, { x: M[1].far.x + 4, z: M[1].far.z });
    go(F.hori, { x: SP.x + 34, z: SP.z + 26 });
    rt.after(8, () => { if (F.step === 3) rt.say('渡辺勘兵衛', '一番乗りは、この勘兵衛がもらう！', 3.5); });
  },
  sally(rt) {
    const F = rt.flags;
    if (F.step !== 3 || F.sub !== 'yose') return;
    F.sub = 'sally';
    // 12/25 23:15 クラウド kaito2 山中城の一時間の持ち主（2311：打って出た隊は引き上げを止める見張りが効く前の三十余秒に寄せ手の槍で 13→7 人に減り、本人の討ち二）
    //   →打って出たその時から寄せ手の刃に六倍固く矢玉三分の一（見張りが終われば戻す。?k1225pk3=0 で前）
    if (!K1225PK3_OFF && !K1225PK2_OFF && F.uma && !gone(F.uma)) { F.uma.defMultNpc = 6; F.uma.missileCover = 3; }
    rt.unmark('ote');
    // 12/24 07:00 同じ：印は組の真ん中（逃げ足の兵の方へ流れる）でなく、本人に一番近い、逃げていない馬出しの兵に立てる（?k1224ub=0 で前）
    rt.marker('uma', K1224UB_OFF ? centerOf(F.uma) : () => {
      const p = rt.player.u.pos; let best = null, bd = 1e9;
      for (const u of F.uma.units) { if (!cnt(u) || u.gone || u.fleeing) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; best = u; } }
      return best ? { x: best.pos.x, z: best.pos.z } : { x: SP.at.uma.x, z: SP.at.uma.z };
    }, '馬出しの北条の隊', { red: true, group: F.uma });
    rt.say(F.ichiShot || F.ichiLost ? '一柳直盛' : '一柳直末', '横から来たぞ！　槍を揃えて受け止めよ！', 3.5);
    // 馬出しへ寄る下知を打ち切る。到着処理が残ると、迎撃中も行軍用の持ち場補正が働く。
    for (const g of F.toyo) if (!gone(g)) {
      // まだ畝を渡る隊には、堀の中から敵へ斜めに走る下知を出さない。
      if (g.order === 'path' && g.units.some((u) => cnt(u) && !u.gone && u.pos.z >= SHOJI.z0 - 1)) continue;
      g.onArrive = null; g.order = 'attack'; g.seekRange = 34;
    }
  },
  sallyBack(rt) {
    const F = rt.flags;
    if (F.step !== 3 || F.gateOpen || F.sub === 'back') return;
    F.sub = 'back'; F.backT = rt.t; F.gatePress = 0;
    if (!K1225PK3_OFF && F.uma) { F.uma.defMultNpc = 0; F.uma.missileCover = 0; }   // 12/25 23:15 打って出た時の固さを引き上げで戻す
    if (F.uma && F.uma._nf0 !== undefined) { F.uma.noRout = F.uma._nf0; F.uma._nf0 = undefined; }   // 12/26 10:30 不退転（k1226nf）を引き上げで戻す
    { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
    rt.unmark('uma');
    rt.obj('main', '退く兵に続いて大手門から入る', 'main');
    rt.marker('gate', { ...SP.at.gate }, '大手門', { red: true, h: 3 });
    rt.say('中村一氏', gone(F.uma) ? '馬出しの敵は崩れた！　大手門へ掛かれ！' : '退くぞ！　門を閉めさせるな。続いて入れ！', 3.5);
    // 寄せ手は退く兵の後ろについて、馬出しの口から土橋・門へ
    const A = SP.at, M = A.mouths[1];
    const pts = [M.lane, M.outer, M.inner, A.uma, A.bridgeOut, A.bridgeIn, A.gateOut].map((p) => [p.x, p.z]);
    // 初回の案内で、壁越しでない近くの道を選ぶ。迎撃中に口を越えた人を入口へ戻さない。
    F.oteRoute = [...pts, [A.gate.x, A.gate.z], [A.plaza.x, A.plaza.z]]; F.oteSign = null;
    for (const g of F.toyo) if (!gone(g)) { continuePath(g, pts); g.speed = 2.8; g.onArrive = (q) => { q.colW = 2; q.order = 'assault'; q.assault = () => { const s = F.K.gate && F.K.gate.struct; return s && s.alive && !s.opened ? s : A.plaza; }; }; }
    // 11/18 クラウド kaito2（一枚表③ ✕：200秒の写真で味方65,640人なのに本人一人）：障子堀までに出た味方の新手（三組・五十人ほど）が
    //   堀の南（z≈120）で攻めの下知のまま残り、大手の段では本人の後ろ四十m に誰も続かなかった。先手と同じ畝を渡らせ、土橋から門へ続かせる
    shinteFollow(rt, pts);
    // 11/10 クラウド：馬出しへ戻った槍組が持ち場に固く据わったまま柵越しに突き続け、bot は構えたまま馬出しの北（16,85）で九分動けなかった。
    //   二十秒で馬出しの残りも土橋から門の内へ退き、三の丸で消える（「退く兵に続いて」入る形）
    rt.after(20, () => {
      const g = F.uma;
      // 付け入りで本人が先に三の丸へ入っても、後続の前に残兵を留めない。
      if (F.ending || F.step < 3 || !g || gone(g)) return;
      g.noRout = true; g.morale = 100;
      // 応戦で退路を止めず、寄せ手が退く兵に続いて門へ進めるようにする。
      g.fixed = false; g.historicalOrders = true; g.noPursue = true; g.retreatOnly = true; g.order = 'path'; g.speed = 2.6;
      // 11/18 クラウド kaito2（act bot 299秒）：退く馬出しの侍が本人の脇を通る間、狙いも構えもせず六秒立った。三の丸の守りと同じく退く者として走らせる（背を討てる）
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; }
      // 後列も馬出し・土橋・門の折れを通す。横陣のままでは柵へ直進して残る。
      const c = g.center();
      const returning = F.sortie?.route;
      const returnIndex = F.sortie?.ri || 0;
      const anchor = { x: g.anchor.x, z: g.anchor.z };
      g.anchor = returning ? anchor : { x: c.x, z: c.z };
      g.formation = 'column'; g.colW = 2; g.march = false; g.roadColumn = true; g.followColumnRoad = true;
      // 共通の退路を途中で捨てると、口の外の残兵が馬出しの柵へ直進する。
      // 通過済みの折れも残して後列を同じ口へ通し、進んだ先頭は引き返させない。
      if (returning?.length) {
        g.path = [returning[0].slice(), ...returning.map((p) => p.slice())];
        g.pathIdx = returnIndex + 1;
      } else {
        // 付け入りで共通の退路が消えた時も、門の外では横の口を省かない。
        const onBridge = Math.abs(c.x - A.uma.x) < SP.bridgeW / 2;
        const route = onBridge && c.z <= A.gateOut.z ? [A.gate, A.plaza] :
          onBridge && c.z <= A.uma.z ? [A.uma, A.bridgeOut, A.bridgeIn, A.gateOut, A.gate, A.plaza] :
          [M.far, M.lane, M.outer, M.inner, A.uma, A.bridgeOut, A.bridgeIn, A.gateOut, A.gate, A.plaza];
        g.path = [[c.x, c.z], ...route.map((p) => [p.x, p.z])]; g.pathIdx = 1;
      }
      g.onArrive = (q) => { for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u); };
    });
  },
  openGate(rt, tsuke) {
    const F = rt.flags;
    // 共通の付け入りは守兵を攻撃へ戻す。既に開門済みでも退去の下知を続ける。
    if (F.uma?.retreatOnly && F.uma.path?.length) F.uma.order = 'path';
    if (F.gateOpen) return;
    // 門を直接破った時も、迎撃の下知を終えて土橋から入る。
    if (F.sub !== 'back') this.sallyBack(rt);
    F.gateOpen = true; F.gateOpenT = rt.t;
    // 門が開いた所で一息（11/13 クラウドE：門の前で削られたまま枡形へ入り、倒れた）
    { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
    // 付け入り以外の開門を、戻った馬出しの隊に閉じ直させない。
    F.K.stayOpen = true;
    for (const G of [F.K.gate, F.K.masu && F.K.masu.inner]) if (G && G.struct && G.struct.alive !== false) { G.struct.opened = true; G.open && G.open(); }
    for (const id of ['gate', 'ote', 'uma']) rt.unmark(id);
    // 11/18 15:30 UTC 持ち主 クラウド kaito2（act bot 1080秒・任務失敗）：門が開くとピンが消え、任務は「大手門から入る」のまま、
    //   本人は馬出しの南の外（5〜14,74）で九百秒迷った。開いた門の内（枡形の中）を指すピンを残す（本人が三の丸へ入れば段が替わって消える）
    // 12/12 23時 UTC クラウド 山中の持ち主（act bot --mobile 描かず 360秒 koguchi ★★：印「大手門」（門の上 (10,48)）に着いても、入城の線（門の内一m）の手前で
    //   六秒なにも起きない）→開いた門のピンも案内の印（12/05）と同じ門の内四m に立てる。着けば入城の線を越える。?k1212gm=0 で前
    rt.marker('gate', K1212GM_OFF ? { ...SP.at.gate } : { ...SP.at.gate, z: SP.at.gate.z - 4 }, '大手門', { h: 3 });
    sfx('kane', 0.4);
    if (tsuke) rt.award((t) => t.side.push('退く敵に続いて大手門へ付け入った'), '大手門へ付け入った');
    rt.after(4, () => rt.say('堀秀政', '東の柵を越えた！　三の丸を挟め！', 3.5));
    F.hostUp(18, 30);
    // 開門だけでは「門から入る」を果たさない。寄せ手も枡形の中へ続く。
    for (const g of F.toyo) if (!gone(g)) {
      if (g.order !== 'path') {
        const A = SP.at, M = A.mouths[1];
        continuePath(g, [M.lane, M.outer, M.inner, A.uma, A.bridgeOut, A.bridgeIn, A.gateOut].map((p) => [p.x, p.z]));
      }
      // 枡形の中心で迎撃へ替えると、兵が内門の脇へ散り、次の下知まで塀に残る。
      // 外門・枡形の中心・東の内門を順に通り、三の丸の道まで縦隊を保つ。
      continuePath(g, UP_ROUTE.slice(0, 4));
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 24; };
    }
  },

  // ④ 二の丸を抜け、本丸の松田康長の旗本を崩す
  honmaru(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t;
    rt.setPhase('honmaru');
    // 11/18 16:45 UTC 持ち主 クラウド（POSLOG）：開いた大手門のピン（10,48）が本丸の段の間ずっと残り、本丸へ登る本人の後ろを指していた（「三の丸へ入れば消える」はずが消す所が無かった）
    rt.unmark('gate');
    // 11/14 クラウドE：途中から続ける時（battle_checkpoint）は大手の門が閉じたままで、本人が門の前（10,49）で止まった。この段は門の内なので開けておく
    if (!F.gateOpen) { F.gateOpen = true; F.K.stayOpen = true; for (const G of [F.K.gate, F.K.masu && F.K.masu.inner]) if (G && G.struct && G.struct.alive !== false) { G.struct.opened = true; G.open && G.open(); } }
    // 三の丸へ入った所で一息（ほかの段の替わり目と同じ。11/13 act bot：大手門で削られたまま本丸の段で倒れた）
    { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
    tahoumen.step(rt, 4);
    rt.award((t) => t.side.push('三の丸の大手を破った'), '三の丸の大手を破った');
    rt.obj('main', '本丸の松田康長の旗本を討つ', 'main');
    const H = KURUWA.hon, N = KURUWA.ni;
    // 鉄砲は半分・槍と侍は七割五分（12/12 足軽を数コマに分けて作るので、そろった時にもう一度・一人に一度だけ）
    const k1212Dmg = (g) => { for (const u of g.units) if (!u._k1212d && u.type !== 'busho') { u._k1212d = 1; u.dmg *= u.type === 'gun' ? 0.5 : 0.75; } };
    // 二の丸の守り（攻め上る途中で戦う）と、本丸の松田康長の旗本（城将は奥で守られ、前に出ない）
    F.ni = enemyGroup(rt, { faction: 'hojo', ...CK(14), name: '二の丸の守り', anchor: { x: N.x, z: N.z + 8 }, facing: 0, order: 'hold', aggro: 14, width: 12, morale: 90, noRout: true, historicalOrders: true, fleeDir: { x: 0, z: -1 }, dmgMult: 0.55, ...(K1212Q ? { queue: 'foot', onFull: (g) => { g._k1212fill = false; k1212Dmg(g); } } : {}) },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 5 }], HOJO));
    // 11/11 クラウドか：全戦共通の全力が二の丸の守りを持ち場（16,-38）から八十m 南の三の丸の広場（19,44）まで寄せ、act bot を囲んで倒した（435秒）。
    //   三の丸の守りと同じく城の内の守りとして共通の寄せから外す（登り道と二の丸の虎口で迎え撃つ）
    F.ni.garrison = true;
    F.hon = enemyGroup(rt, { faction: 'hojo', ...CK(20), name: '松田康長の旗本', anchor: { x: H.x, z: H.z + 4 }, facing: 0, order: 'hold', fixed: true, aggro: 6, width: 12, morale: 100, noRout: true, formation: 'yari', fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, defMult: 1.15, ...(K1212Q ? { queue: 'foot', onFull: (g) => { k1212Dmg(g); if (F.honB === g && F.step === 4) F.honN = g.units.length; } } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '松田康長', hat: 'kabuto_m', haori: 0x5a2a1c, horse: true } }, { type: 'samurai', n: 8 }, { type: 'ashigaru', n: 16 + more(rt, 0.4) }, { type: 'gun', n: 6 }], HOJO));
    F.honB = F.hon;   // 殿の段で F.hon は松田の殿に替わる。崩れた旗本の見張り（update）はこちらを見る
    // 松田康郷（康長の弟・「松田の赤鬼」）は本丸の奥にいて、兄の旗本が崩れかけると落ち延びる（史実：脱出して生き延びた）
    // 脱出の下知より先に共通の寄せ直し・敗走で持ち場と退路を変えない。
    // 史実で生還する康郷は討死させず、攻撃の的からも外す。倒せない相手を追わせない。
    F.kogo = enemyGroup(rt, { faction: 'hojo', ...CK(8), name: '松田康郷の手', anchor: { x: H.x + 6, z: H.z - 10 }, facing: 0, order: 'hold', fixed: true, historicalOrders: true, noRout: true, aggro: 6, width: 6, morale: 100, fleeDir: { x: 0.3, z: -1 }, dmgMult: 0.55, ...(K1212Q ? { queue: 'rest' } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '松田康郷', invuln: true, noTarget: true, hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 4 }], HOJO));
    F.hon.historicalOrders = true;   // 城将の旗本は本丸を離れない（共通の寄せの下知で前へ出さない。kaito AR 3）
    // 12/19 13時半 UTC 持ち主 クラウド kaito2（描かずの bot の照らし：本丸の段で松田康長が東の端 (145〜159,5) に百五十秒、旗本三十人余りが本丸の外 (50〜59,-57) に
    //   三十四〜三十九組重なって攻めの下知のまま止まった＝共通の spawn_hide が、本丸の内に組んだ旗本と康郷の手を「途中で出た新手」と見て端の群れへ移し、本丸へ歩かせていた）：
    //   本丸の内の守り（城将の旗本・康郷の手）は小田原の木戸の組と同じく popOk でその場（本丸の内）に置く（数・強さ・下知は同じ）。?k1219hp=0 で前
    //   殿の段の松田の殿（本丸の奥に立つ）も同じ（直す前は西の端 (-90,10) から百m 余り歩き、本人は本丸の口で六十秒待った）
    if (!K1219HP_OFF) { F.hon.popOk = true; F.kogo.popOk = true; }
    F.honA0 = { x: F.hon.anchor.x, z: F.hon.anchor.z }; F.kogoA0 = { x: F.kogo.anchor.x, z: F.kogo.anchor.z };   // 12/19 22:50 持ち場の見張り（update の K1219HK）
    // 12/19 23時 UTC 同じ（act bot --mobile 描かず 2247 の421秒 ★★：打って出る前の旗本二十三人が、全戦共通の全力（all_out「見える敵へ」）で攻めの下知に替わり、
    //   持ち場を口の外 (15〜31,-57〜-79) へ動かされ、本丸の口 (27,-85) に六十六組重なって止まった）：二の丸の守りと同じく城の内の守り（garrison）にして共通の寄せから外す。
    //   打って出・総掛かりは筋書き（honGo・honSortie）が出す。?k1219hk=0 で前
    if (!K1219HK_OFF) { F.hon.garrison = true; F.kogo.garrison = true; }
    if (K1212Q) F.ni._k1212fill = true;
    // 11/12 クラウドさ：act bot は本丸の土橋の上で旗本の侍に囲まれて倒れた（710秒・侍の傷108）。旗本の刃も七割五分に
    k1212Dmg(F.hon);
    // 11/28 21:40 UTC クラウド 山中の持ち主（K582 流れの崩れ）：携帯 せっかち bot（POSLOG）で二の丸の口（16,-31）に着いて十五秒で命が95→5、
    //   三の丸（18,20）まで下がって手当てし、本丸の段に「六十秒、任務札が変わらず敵もいない」★★（2遊び続けて）。二の丸の守りの刃も旗本と同じ七割五分に（人数・持ち場は同じ）
    k1212Dmg(F.ni);   // 城の中の鉄砲も出丸・堀の縁と同じ強さ（枡形で一発で倒れない）
    F.honU = F.hon.units[0];
    // 12/19 10時 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 788秒：本丸の段 151秒目、本人が四十六m の所で康長を寄せ手が刃で討った＝名のある将 味方1・待115。
    //   共通の heroFinishCap は本人が四十m より遠いと四十五秒で寄せ手に討たせる）：康長は寄せ手の刃では一割五分まで弱るだけにし、とどめは本人の刃か
    //   筋書きの総掛かり（matsudaFall・百二十／百八十秒の刻限と打って出の三十秒）だけにする（数・強さ・刻限は同じ）。?k1219mw=0 で前
    if (F.honU && !K1219MW_OFF) { F.honU.heroReach = 1e4; F.honU.heroWaitS = 1e4; }
    // 11/16 クラウドさ：act bot の本丸の段が五〜八分半（895秒の戦の518秒）。松田康長の命 456 を削るのに四分かかり、本人は退いては登り直した。将の命を三割五分に（半ばでも本丸の段が八分。討つのは本人の刃のまま）
    if (F.honU && F.honU.maxHp) { F.honU.maxHp = Math.round(F.honU.maxHp * 0.35); F.honU.hp = Math.min(F.honU.hp, F.honU.maxHp); }
    F.honN = F.hon.units.length;
    // 11/19 クラウド29（司令塔の決め：城攻めの迫力・石落とし。山中は山城なのに登り道に上からの石が無かった）：
    //   二の丸と本丸の守りが生きている間、二の丸の虎口から三の丸への登り道と、本丸の虎口から二の丸への道へ石が転がる（共通の siege_rocks・一か所三つまで）
    if (!F.rocks) F.rocks = makeRockTraps(rt, { posts: [
      { id: 'ni', team: 1, stock: 3, interval: [16, 24], burst: 2, spread: 3, lane: [[16, -20], [17, -6], [19, 10], [19, 26]],
        active: () => F.step === 4 && !F.ending && !gone(F.ni) && !F.niGive && rt.player.u.alive && rt.player.u.pos.z > -18 && rt.player.u.pos.z < 34 },
      { id: 'hon', team: 1, stock: 3, interval: [16, 24], burst: 2, spread: 3, lane: [[22, -80], [21, -68], [18, -58], [16, -46]],
        active: () => F.step === 4 && !F.ending && !gone(F.hon) && rt.player.u.alive && rt.player.u.pos.z < -44 && rt.player.u.pos.z > -82 },
    ] });
    // 11/29 00:45 UTC クラウド 山中の持ち主（せっかち bot POSLOG 307〜347秒）：二の丸の守りが本丸へ退いた後（niGive）も二の丸の石が登り道へ転がり、本人が命95→56で三の丸（19,27）まで下がった。石は守りが二の丸にいる間だけ
    // 建物を置くだけでは登り道へ撃たない。近くに守り手がいる柵だけ射撃する。
    F.okuFire = makeSamaFire(rt, [
      { structs: F.niWall, inside: { x: N.x, z: N.z } },
      { structs: F.honWall, inside: { x: H.x, z: H.z } },
    ], { heads: false, near: 65, close: 18, base: 0.8, peak: 4, arrows: 0.45, hurt: 0.2, rain: 0.3, volley: 4 });
    // 11/16 クラウドさ：印が旗本の真ん中（本丸の土橋の前・z -60〜-70）を指し、奥へ戻った康長（16,-95）に本人が四百秒届かなかった（act 1009秒）。印は康長その人に付ける
    { const hu = F.honU, hc = centerOf(F.hon); rt.marker('hon', () => {
      if (!hu || !cnt(hu) || hu.gone) return slain(hu) ? { x: 24, z: -88 } : hc();
      const p = hu.pos;
      if (rt.world.walkable?.(p.x, p.z) !== false) return { x: p.x, z: p.z };
      // 城将が切岸の縁に押された時は、近くの歩ける足場を指す。
      const me = rt.player.u.pos; let best = null, bd = Infinity;
      for (const [dx, dz] of HON_FOOTING) {
        const x = p.x + dx, z = p.z + dz;
        if (rt.world.walkable(x, z) === false || rt.army.wallBetween(me, -1, { x, z })) continue;
        const d = Math.hypot(x - me.x, z - me.z);
        if (d < bd) { bd = d; best = { x, z }; }
      }
      return best || { x: 24, z: -84 };
    }, '松田康長', { red: true, group: F.hon }); }
    // 予約した下知を、倒れた城将や再開後の別の本丸へ持ち越さない。
    const hon = F.hon, honU = F.honU, honT = F.stepT;
    rt.after(3, () => {
      if (rt.flags !== F || F.ending || F.step !== 4 || F.stepT !== honT ||
          F.hon !== hon || F.honU !== honU || gone(hon) || !cnt(honU) || honU.gone ||
          !cnt(rt.player.u)) return;
      rt.say('松田康長', 'ここは小田原の西の門ぞ。一足も通すな！', 4);
    });
    // 寄せ手は三の丸の広場から、二の丸の虎口・本丸の土橋を通って攻め上る（戦いながら進む）
    //   本丸の土橋の下（二の丸の北の虎口）で揃い、本人が来たら一緒に本丸へ攻め上る（最後の見せ場を本人の目の前で）
    // 11/12 クラウドさ：開門の後も三の丸の守りが広場（11,44）に据わったまま、本丸へ向かう本人を囲み act bot が倒れた（712秒）。
    //   大手が破れたら、三の丸の守りは二十秒で登り道を二の丸へ退き、虎口の奥で消える（広場に残って背から削らない）
    // 11/18 クラウド（K358）：二十秒の間に、門を抜けたばかりの本人が三の丸の守りの槍（一太刀40）を三つ受けて倒れた（act bot 450秒）。四秒で退かせ、退く間の打ち込みは二割に
    rt.after(4, () => {
      const g = F.san;
      if (rt.flags !== F || F.ending || F.step !== 4 || !g || gone(g)) return;
      g.dmgMult = (g.dmgMult ?? 1) * 0.2; for (const u of g.units) if (u.alive) { u.dmg = 0; u.fleeing = true; u.target = null; }   // 退く間は打たない（一太刀の床は dmgMult を見ない。fleeing の兵は攻めない）
      g.noRout = true; g.morale = 100; g.fixed = false; g.garrison = false;
      g.historicalOrders = true; g.noPursue = true; g.retreatOnly = true;
      // 11/18 05:20 クラウド kaito2（⑥ 260秒の写真：退く三の丸の守りが急な草の斜面を縦二列で登り、細い行列に見えた）：三列の塊で、登り道（UP_ROUTE）に沿って退く
      g.formation = 'column'; g.colW = 3; g.march = false; g.speed = 2.8; g.roadColumn = true; g.followColumnRoad = true;
      const c = g.center();
      g.order = 'path'; g.path = [[c.x, c.z], ...UP_ROUTE.slice(3, 6).map((p) => p.slice())]; g.pathIdx = 1;
      g.onArrive = (q) => { for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u); };
      // 三列にした分、二の丸の口で詰まって残らないよう、四十秒で本人から二十m より遠い者は奥へ消える
      rt.after(40, () => { if (rt.flags !== F || gone(g)) return; const pp = rt.player.u.pos; for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 20) rt.army.despawn(u); });
    });
    // 11/14 クラウドか：act bot は本丸の段で二回とも倒れた（676秒・960秒）。傷の三〜五割が前の段の残り（間宮の隊・馬出しの隊・新手）で、
    //   三の丸から本丸まで本人の背を追って旗本と挟んだ。大手が破れたら、前の段の残りと新手は城の奥へ崩れて退く（本丸の層は二の丸と旗本だけ）
    rt.after(12, () => {
      if (rt.flags !== F || F.ending || F.step !== 4) return;
      const keep = new Set([F.ni, F.hon, F.kogo]);
      for (const g of rt.army.groups) {
        if (g.team !== 1 || keep.has(g) || gone(g) || g.routed) continue;
        if (!(g.isReserve || g.name === '新手' || [F.dai, F.uma, F.pit, F.rim].includes(g))) continue;
        dropBehind(rt, g);
      }
    });
    // 開門時に既に内門を通る道を伝えている。通過済みの内門へ引き返させない。
    // 11/18 クラウド（K358）：寄せ手は二の丸の北（21,-66）で止まり、本丸の口（24,-84）で本人が一人になって旗本に倒れ続けた。口の手前（23,-77）まで上って並ぶ
    const route = UP_ROUTE.slice(F.gateOpenT === undefined ? 0 : 4, 8);
    // 12/05 06:30 UTC 持ち主 クラウド kaito2（act bot --mobile 二戦の止まり：中村一氏・堀秀政・一柳直末・田中吉政の隊が二の丸の上 (16,-42) で二十〜四十秒、
    //   道の折れ（(16,-46)→本丸の坂）で列の後ろが三・五m 内に揃うのを待ち続けた。坂を登る縦隊は揃わない）：木ノ芽峠の縦隊と同じく列の伸びを八m 多めに許す
    for (const g of F.toyo) if (!gone(g)) g.tailTol = 8;
    for (const g of F.toyo) if (!gone(g)) { g.formation = 'column'; g.colW = 2; continuePath(g, route); g.speed = 3; g.march = false; g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 14; q.anchor = honAnchor(F); }; }
    // 12/26 08:30 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0816 二戦目 322〜357秒『敵が遠く歩けず』一柳直末の隊 (22,-78)・号令 path・n2〜4：
    //   本人が本丸の内 (22,-89) で旗本と斬り合う十m 先で、道の終わり (22,-80) の二m 手前に着いたまま、土橋を塞ぐ旗本と味方に押されて点に乗れず三十五秒立ち尽くした）：
    //   本丸の段の先手が道の終わりの点の六m 内に五秒いたら、着いた事にして攻めに替える（点に乗るのを待たない・?k1226pe=0 で前）
    if (!(typeof location !== 'undefined' && /[?&]k1226pe=0/.test(location.search || ''))) {
      const near = new Map();
      const watchEnd = () => {
        if (rt.flags !== F || F.ending || F.step !== 4) return;
        for (const g of F.toyo) {
          if (gone(g) || g.order !== 'path' || !g.path?.length || typeof g.onArrive !== 'function') { near.delete(g); continue; }
          const e = g.path[g.path.length - 1], c = g.center();
          if (g.pathIdx < g.path.length - 2 || Math.hypot(c.x - e[0], c.z - e[1]) > 6) { near.delete(g); continue; }
          if (!near.has(g)) near.set(g, rt.t);
          else if (rt.t - near.get(g) >= 5) { near.delete(g); const f = g.onArrive; g.onArrive = null; g.pathIdx = g.path.length; f(g); }
        }
        rt.after(1, watchEnd);
      };
      rt.after(1, watchEnd);
    }
    // 11/18 クラウド（K358）：本丸の段に着く頃には先手四隊が五十人ほどに減り、本人が本丸の口で一人になって倒れ続けた（act bot・20m 内の味方2）。
    //   秀次の手から田中吉政の隊（史実：秀次の宿老として山中攻めに加わる）が大手門から続いて本丸へ上る。旗本の打って出は、この隊が口へ寄ってから（honGo）
    if (!F.tanaka) {
      const A0 = SP.at.gateOut;
      F.tanaka = allyGroup(rt, { name: '田中吉政の隊', fullStrength: true, anchor: { x: A0.x, z: A0.z }, facing: Math.PI, width: 8, aggro: 10, noRout: true, formation: 'yari', ...(K1212Q ? { queue: 'rest' } : {}) },
        dress([{ type: 'busho', n: 1, o: { name: '田中吉政', invuln: true, hat: 'kabuto_m', haori: 0x2f2c26 } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 18 }], TOYO));
      const g = F.tanaka; g.formation = 'column'; g.colW = 2; g.march = false; g.speed = 3.2; g.tailTol = 8;
      continuePath(g, [[A0.x, A0.z], ...UP_ROUTE.slice(0, 8)]);
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 20; q.anchor = honAnchor(F); };
      F.toyo.push(g);
      rt.after(3, () => { if (F.step === 4 && !F.ending) rt.say('田中吉政', '秀次様の手じゃ！　本丸へ続け、先手を一人で行かすな！', 3.5); });
    }
  },

  honSortie(rt, force = false) {
    const F = rt.flags, g = F.hon;
    if (F.honOut || (!cnt(F.honU) && !force)) return;
    F.honOut = true;
    if (!K1219HS_OFF) for (const tg of F.toyo || []) if (tg && !gone(tg) && tg.anchor && Math.hypot(tg.anchor.x - 23, tg.anchor.z + 77) < 1) tg.anchor = honAnchor(F);
    g.fixed = false; g.order = 'assault'; g.leaderAssault = true; g.aggro = 14; g.seekRange = 14;
    // 斜めに旗本を引くと本丸の柵と土橋脇の堀に詰まる。一人ずつ南口を通す。
    const exit = [{ x: 24, z: -94 }, { x: 24, z: -84 }, { x: 22, z: -80 }, { x: 21, z: -68 }];
    // 土橋を出た全員を同じ一点に留めない。二の丸の内側で三列に開き、
    // 後続と城将が口を抜けられる持ち場を、下知の時に一度だけ作る。
    let slot = 0;
    for (const u of g.units) if (cnt(u) && !u.gone) {
      u._honStand = { x: 21 + (slot % 3 - 1) * 2.5, z: -64 + Math.floor(slot / 3) * 2 };
      slot++;
    }
    g.assault = (u) => {
      const p = rt.player.u.pos;
      // 11/18 クラウド（K358）：一騎討ち（soloFor）の間は松田だけが本人に掛かれるのに、松田は二の丸の持ち場（_honStand）で立ち、本人は本丸の口で千八十秒の時間切れになった。松田は本人へ向かう
      // 柵越しに本人を直接追うと、虎口を通らず柵に当たり続ける。
      // 道が遮られる間はほかの旗本と同じ南口を通り、見通せたら一騎討ちへ向かう。
      if (u === F.honU && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 36 && !rt.army.wallBetween(u.pos, u.team, p)) return p;
      if (p.z < -87 && Math.hypot(p.x - KURUWA.hon.x, p.z - KURUWA.hon.z) < 20) {
        if (u.pos.z < -87) return p;
        return u.pos.z > -83 || Math.abs(u.pos.x - 24) > 1.5 ? exit[1] : exit[0];
      }
      if (u._honExit == null) u._honExit = u.pos.z < -87 ? 0 : u.pos.z < -80 ? 2 : 3;
      // 虎口では兵同士が押し合うため、点にぴたりと着くまで待たず通路の幅で通過を判定する。
      while (u._honExit < exit.length - 1 && Math.hypot(u.pos.x - exit[u._honExit].x, u.pos.z - exit[u._honExit].z) < 2.2) u._honExit++;
      if (u._honExit === exit.length - 1 && Math.hypot(u.pos.x - exit[3].x, u.pos.z - exit[3].z) < 2.2) u._honExit++;
      if (u._honExit >= exit.length) return u._honStand;
      return exit[u._honExit];
    };
    // 打って出た後の打ち込みは従来の強さを保つ。
    g.dmgMult = (g.dmgMult || 1) * 0.5;
    for (const u of g.units) if (u.type === 'gun') u.dmg *= 0.3;
    if (cnt(F.honU)) rt.say('松田康長', '者ども、討って出るぞ！', 3);
  },

  win(rt) {
    if (rt.player?.u?.soloFor) rt.player.u.soloFor = null;   // 一騎討ちの印を残さない（11/18）
    const F = rt.flags;
    if (F.ending) return;
    // K652②（11/25 Sanae・kaito「全部の戦を10分ぐらいに」）：本丸が落ちても、松田康郷（康長の弟・「松田の赤鬼」）は城を落ち延びた（史実）。
    //   その落ち延びを守って本丸の奥に踏みとどまった松田の殿を討つ段を、落城の前に一つ挟む（F.hon をその殿に替え、本丸の段の道と bot の筋をそのまま使う）
    if (!F.k652Done) { if (F.k652T == null) this.rearGuard(rt); return; }
    F.ending = true;
    rt.setPhase('end');
    for (const id of ['hon', 'gate', 'cross', 'dai', 'ote', 'uma']) rt.unmark(id);
    // 11/18 cloud-08（描いた act bot：任務で名を挙げた松田康長が討たれないまま戦が終わった）：本丸が落ちた時（旗本の崩れ・本丸の口の六十秒）に
    //   松田が生きていれば、本丸の中で寄せ手に討たれる（史実：松田康長は落城の時に討死）。斬り合いの途中で時間だけで殺すのではない
    this.matsudaFall(rt);
    // 落城までは踏みとどまり、決着後は残兵を退かせる。敗走禁止のままでは締めの間も戦い続ける。
    for (const g of [F.dai, F.pit, F.rim, F.uma, F.san, F.ni, F.hon, ...(F.kogoOut ? [] : [F.kogo])]) if (g && !gone(g)) { g.noRout = false; g.order = 'retreat'; g.morale = 0; }
    // 二の丸から退いた兵が本丸の北柵へ走り続け、柵の両側に押し戻されるのを防ぐ。
    // 落城後は開いている南口の方へ逃げる。既に敗走中の兵にも向きを渡す。
    if (F.ni && !gone(F.ni)) {
      F.ni.fleeDir = { x: 0, z: 1 };
      for (const u of F.ni.units) if (u.alive && !u.gone) u.moraleFleeDir = F.ni.fleeDir;
    }
    // 11/29 クラウド 山中城の一時間の持ち主（act bot 携帯 603秒・end 625秒）：退く松田の殿の足軽が本丸の土塁の縁（32,-81）↔（32,-75）を一息に六m ずつ二十二度行き来した
    //   （北へ逃げる向きが本丸の縁に当たり押し戻される）。殿は落ち延びの盾＝本丸で討たれた（史実：山中城は一日で落ち、城兵の多くが討死）。
    //   本丸の内（縁より二m 内）の殿は本丸の北の奥へ退き、縁の上と外に残った者はそこで寄せ手に討たれる（近くに寄せ手が無ければ落ち延びた事にして消す）
    if (F.k652T != null) {
      const H = KURUWA.hon, P = rt.player.u.pos;
      for (const g of [F.hon, F.hon2]) if (g && !gone(g)) {
        g.dest = { x: H.x, z: H.z - 14 };
        for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          if (Math.hypot(u.pos.x - H.x, u.pos.z - H.z) < H.r - 2) continue;
          let k = null, kd = 14;
          for (const q of rt.army.units) if (q.alive && q.team === rt.player.u.team && !q.isStruct) { const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z); if (d < kd) { kd = d; k = q; } }
          if (k) rt.army.kill(u, k);
          else if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 30) rt.army.despawn(u);
          else rt.army.kill(u, rt.player.u);
        }
      }
    }
    // 11/21 04:10 UTC 持ち主 クラウド kaito2（act bot 581秒・end）：本丸から打って出た松田の旗本の足軽が、本人から九十m 後ろの三の丸の上（16,6）⇔（14,0）を
    //   退く間に六m ずつ二十六度行き来して飛んだ（遠い兵の塀の押し戻し）。落城の後、本人から五十五m より遠い城方は山へ落ち延びた事にして消す（見える所の退く兵は残す）
    const farGone = () => { if (rt.flags !== F || rt.over) return; const P = rt.player.u.pos;
      for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== rt.player.u.team && !u.isStruct && !u.civ && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 55) rt.army.despawn(u); };
    rt.after(1.5, farGone); rt.after(8, farGone); rt.after(16, farGone);
    // 11/18 クラウド kaito2（act bot 386秒）：本丸が早く落ちると、まだ登り道を縦一列で上る田中吉政の隊が二の丸の道（18,-26）で一点に重なって止まった。
    //   落城したら道の途中の寄せ手はその場で槍を揃えて止まる（行軍の道を打ち切る）
    //   止まる所はその場でなく、登り道の開けた点（三の丸の広場・二の丸の道）のうち近い所（その場だと三の丸の隅（4,28）で十組重なった・act bot 506秒）
    for (const g of F.toyo || []) if (!gone(g) && g.order === 'path') {
      const c = g.center(); let best = UP_ROUTE[3], bd = Infinity;
      // 11/18 クラウド kaito2（act bot 346秒）：(16,-20)・(21,-68) は二の丸の口（幅の狭い虎口）そのもので、山内一豊の隊十八人が口に詰まり十二組重なった。止まるのは開けた三の丸の広場か二の丸の内だけ
      for (const q of [UP_ROUTE[3], UP_ROUTE[5]]) { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < bd) { bd = d; best = q; } }
      g.onArrive = null; g.path = null; g.order = 'hold'; g.anchor = { x: best[0], z: best[1] }; g.formation = 'yari'; g.colW = undefined; g.width = 8;
    }
    // 11/29 07:40 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 528秒 達成・end 541秒）：落城の後、攻めの下知のままの中村一氏の隊十二人が
    //   二の丸の東（32,-22）で八m 先の的（退いて消えた城兵）へ寄り続け、十組重なった★★。落城したら攻めの組もその場で槍を揃えて止まる（輪に開く）
    for (const g of F.toyo || []) if (!gone(g) && (g.order === 'attack' || g.order === 'assault')) {
      const c = g.center();
      g.onArrive = null; g.path = null; g.assault = null; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari'; g.colW = undefined; g.width = 8;
      for (const u of g.units) if (u.alive && !u.gone) u.aiT = 0;
    }
    // 12/05 18:10 UTC 持ち主 クラウド kaito2（17:45 の描いた act bot・勝ちの決まった所の写真：本丸の周りに味方が一人も見えず、七万の寄せ手が着いた感が無い）：
    //   落城したら、本丸の外に止まった寄せ手のうち近い三隊が三秒おきに二列で南口から本丸へ入り、中で槍を揃えて勝鬨を上げる（史実：本丸は寄せ手の総掛かりで落ちた）
    const HM = KURUWA.hon, inHon = (c) => Math.hypot(c.x - HM.x, c.z - HM.z) < HM.r - 2;
    const spots = [[18, -99], [31, -100], [24, -111]];
    const enter = (F.toyo || []).filter((g) => !gone(g) && !inHon(g.center()) && g.center().z < 40)
      .sort((a, b) => Math.hypot(a.center().x - 24, a.center().z + 84) - Math.hypot(b.center().x - 24, b.center().z + 84)).slice(0, spots.length);
    F.endEnter = enter;
    enter.forEach((g, i) => rt.after(0.5 + i * 3, () => {
      if (gone(g) || rt.over) return;
      const c = g.center(), sp = spots[i];
      let k = UP_ROUTE.findIndex((q) => q[1] < c.z - 2);
      if (k < 0) k = UP_ROUTE.length - 2;
      g.formation = 'column'; g.colW = 2; g.march = false; g.speed = 3.2; g.anchor = { x: c.x, z: c.z }; g.path = null;
      continuePath(g, [...UP_ROUTE.slice(k), sp]);
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: sp[0], z: sp[1] }; q.formation = 'yari'; q.colW = undefined; q.width = 8; q.path = null; };
    }));
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '山中城を半日で落とした', pts: 24 }; }, '任務達成・山中城の本丸を崩した');
    sfx('kane', 0.5);
    // 11/19 クラウド29（司令塔の決め：城攻めの終わりの絵）：落城の後、味方の組が旗の下に集まり三度の勝鬨（army.celebrate＝本物の兵・字は出さない）
    //   本丸へ入る途中の三隊は勝鬨で足を止めず、着いてから（十九秒）声を上げる
    rt.after(3, () => { if (rt.over) return; rt.army.celebrate(rt.player.u.team);
      for (const g of F.endEnter || []) if (g.order === 'path') { g.victory = null; for (const u of g.units) u.cheer = 0; } });
    rt.after(19, () => { if (!rt.over) rt.army.celebrate(rt.player.u.team); });
    rt.banner('山中城、落つ', '北条の西の守りは、半日で崩れた');
    // 戦の後の会話
    rt.say('豊臣秀次', F.ichiShot || F.ichiLost ? '一柳伊豆を失うたは痛い。されど山中は落ちた' : '山中は落ちた。先手の者ども、よく攻めた', 4.5);
    rt.after(6.5, () => rt.say('使番', '松田康長、討ち死に。一番乗りは渡辺勘兵衛！', 3.4));
    rt.after(16.5, () => rt.say(nm(rt), '北条の西の門は、開きました', 4));   // 11/19 k41：締めの台詞を字数どおりに離す（描かずの通しで569〜585秒に13〜16秒遅れた）
    rt.after(12, () => rt.say('豊臣秀次', '箱根を越えるぞ。小田原はもう目の前じゃ', 4));
    rt.player.u.invuln = true;
    // 余韻：曲輪ごとに豊臣の旗・箱根の向こうの小田原（t09_yamanaka/rakujo.js）
    // 11/18 20:30 UTC 持ち主 クラウド kaito2（中学生 bot：落城の後 三十秒 印も敵も無く「何をすればいいか分からない」）：
    //   余韻の最後の台詞（使番 21.5秒・三秒半）が終わってすぐに締める（rakujo.play の返す秒＋一秒）
    rt.finish({ scriptedEnd: true }, rakujo.play(rt) + 1);
  },
  // 本丸が総掛かり・旗本の崩れで落ちる時、生きている松田康長は近くの寄せ手に討たれる（続きの段の間に康長が城の中を歩き回らない）
  matsudaFall(rt) {
    const F = rt.flags, mu = F.honU;
    if (!mu || !mu.alive || mu.gone || !rt.player?.u) return;
    let k = null, kd = 40;
    for (const q of rt.army.units) if (q.alive && q.team === rt.player.u.team && !q.isStruct) { const d = Math.hypot(q.pos.x - mu.pos.x, q.pos.z - mu.pos.z); if (d < kd) { kd = d; k = q; } }
    mu.invuln = false; mu.officerSaved = true; mu.hp = 0; rt.army.kill(mu, k || rt.player.u);
    // 12/05 20:40 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず POSLOG：476秒に総掛かりで「討死」の札が出たのに、K708 の関所（本物の当たりの外の倒しは止める）で
    //   近くに撃ち手・斬り手が居ず、康長は命 24/159 のまま本丸の口の上で百七十秒生きて立ち、本人は十五〜二十m で一騎討ちの印のまま向き合った）：
    //   倒れなかった時は札を出さず、寄せ手の近い四人を康長へ向け、康長も一番近い寄せ手へ打ちかかる（倒れるのは本物の刃の時だけ・F.muDoomT を update が見る）
    // 12/19 10時半 同じ持ち主（直した後の act bot 720秒：総掛かりで討つと決めた康長が二の丸 (31,-18) を塀に阻まれて生きたまま歩いた）：討つと決めたら寄せ手の刃・矢玉の待ちを前へ戻す
    mu.heroReach = undefined; mu.heroWaitS = undefined;
    if (mu.alive && !mu.gone) { mu.hp = Math.max(1, Math.min(mu.maxHp * 0.15, mu.hp || 1)); if (F.muDoomT == null) F.muDoomT = rt.t; return; }
    rt.banner?.('松田康長　討死');
  },
  // 上の続き：討つと決めた康長が生きている間、毎秒、本人の六m 外なら寄せ手の近い四人（四十m 内）を康長へ向け、康長は一番近い寄せ手へ。倒れたら札
  matsudaDoomTick(rt) {
    const F = rt.flags, mu = F.honU;
    if (F.muDoomT == null || F.muDoomSaid) return;
    if (!mu || !mu.alive || mu.gone) { F.muDoomSaid = true; if (mu && !mu.gone) rt.banner?.('松田康長　討死'); return; }
    const pu = rt.player?.u; if (!pu) return;
    const dp = Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z);
    mu.invuln = false; mu.fleeing = false;
    // 12/19 18:50 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 1838-2 の1戦目 1004秒 倒れ：本丸の段の総掛かり（615秒）で討つと決めた康長が、
    //   本人の六m 内に居続けたので二百十秒生き（名のある将 味方 待326）、続きの十段が本丸の任務と重なり、殿の段が 963秒にずれて本人が倒れた）：
    //   六m 内でも柵を挟むか、決めてから九十秒を過ぎたら、寄せ手の刃へ回す（本人の手で討てる間はそのまま）。?k1219dw=0 で前
    if (dp < 6 && pu.alive && (K1219DW_OFF || (rt.t - F.muDoomT < 90 && !rt.army.wallBetween(mu.pos, mu.team, pu.pos)))) { if (mu.target !== pu) { mu.target = pu; mu.aiT = 0; } mu.playerMeleeUntil = rt.army.time + 1.2; return; }
    // 12/12 09:25 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 769秒：殿の段の始め、本人が七m にいるのに康長を寄せ手が討った）：
    //   討つと決めて二十秒の間は、本人の十四m 内で柵の隔てが無ければ、康長は本人へ寄って打ちかかる（寄せ手を向けない）。?k1212mu=0 で前
    // 12/12 23時 UTC 同じ持ち主（act bot --mobile 描かず 793秒：討つと決めて二十秒を過ぎた所で、本人の六m 先の康長を寄せ手が討った＝名のある将 味方1）：
    //   本人が十m 内にいる間は六十秒まで本人へ打ちかかる（十〜十四m は今まで通り二十秒）。?k1212mw=0 で前
    if (!K1212MU_OFF && dp < 14 && pu.alive && rt.t - F.muDoomT < (dp < 10 && !K1212MW_OFF ? 60 : 20) && !rt.army.wallBetween(mu.pos, mu.team, pu.pos)) {
      if (mu.target !== pu) { mu.target = pu; mu.aiT = 0; }
      mu.playerMeleeUntil = rt.army.time + 1.2; mu.moveTo = { x: pu.pos.x, z: pu.pos.z };
      return;
    }
    const near = [];
    for (const q of rt.army.units) if (q.alive && !q.gone && q !== pu && q.team === pu.team && !q.isStruct && !q.civ && !q.fleeing && q.type !== 'porter') {
      const d = Math.hypot(q.pos.x - mu.pos.x, q.pos.z - mu.pos.z); if (d < 40) near.push([d, q]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, q] of near.slice(0, 4)) if (q.target !== mu) { q.target = mu; q.aiT = 0; }
    if (near.length && mu.target !== near[0][1]) { mu.target = near[0][1]; mu.aiT = 0; }
    // 12/05 20:40 UTC 同じ（次の act bot：康長は命1で倒れ伏し（手当ての間）、命24で起きては立ち尽くし、寄せ手の刃も来ず百八十秒生きたまま戦が終わった）：
    //   討つと決めて十秒たっても生きていれば、三m 内まで寄った寄せ手の一太刀で討つ（刃の届く本物の一撃として。寄せ手が遠ければ康長の所へ歩かせる）
    if (rt.t - F.muDoomT > 10 && near.length) {
      const [d0, q0] = near[0];
      if (d0 < 3) { q0.heading = Math.atan2(mu.pos.x - q0.pos.x, mu.pos.z - q0.pos.z); mu.invuln = false; mu.officerSaved = true; mu.hp = 0; realHit(rt.army, () => rt.army.kill(mu, q0)); }
      else { q0.moveTo = { x: mu.pos.x, z: mu.pos.z }; q0.target = mu; q0.aiT = 3; }
    }
  },
  rearGuard(rt) {
    const F = rt.flags, H = KURUWA.hon;
    F.k652T = rt.t;
    { const u = rt.player.u; if (u?.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.75); }   // 段の変わり目の一息（act bot：本丸の斬り合いの深手のまま殿に入り二十秒で倒れた）
    this.matsudaFall(rt);
    // 本丸の旗本・旗本の輪・康郷の手・ほかの曲輪の残りは、落城の時と同じく退かせる（残すと殿と重なり本人が囲まれた・act bot 468秒）。康郷は落ち延びる
    for (const g of [F.dai, F.pit, F.rim, F.uma, F.san, F.ni, F.hon, F.kogo, ...rt.army.groups.filter((q) => q.team === 1 && q.taishoGuard)]) if (g && !gone(g)) { g.noRout = false; g.order = 'retreat'; g.morale = 0; }
    F.hon = enemyGroup(rt, { faction: 'hojo', ...CK(8), name: '松田の殿', anchor: { x: H.x + 6, z: H.z - 6 }, facing: 0, order: 'attack', aggro: 18, seekRange: 30, width: 8, morale: 100, noRout: true, formation: 'yari', fleeDir: { x: 0, z: -1 }, dmgMult: 0.2, ...(K1219HP_OFF ? {} : { popOk: true }) },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], HOJO));   // act bot：十五人が本人の上に出て十六秒で倒れた（449秒）→十人・打ち込み二割
    F.honN = F.hon.units.length;
    // 11/28 クラウド 山中の持ち主（act bot 携帯 974秒：殿の段に入って七十七秒で倒れた。寄せ手は本丸の口の手前（23,-77）に止まり、
    //   殿の十人が本丸の奥の本人一人を横から囲んだ（傷は殿の足軽 27〜28 が四つ）。康長を討った後は寄せ手も本丸へ踏み込む（史実：本丸は寄せ手の総掛かりで落ちた）。
    //   口（24,-84）は一つなので、本人に近い二隊だけを二列で通す（全隊を通すと口で重なって止まる）。殿の打ち込みも七割に
    for (const u of F.hon.units) if (u.type !== 'busho') u.dmg *= 0.7;
    // 12/12 09:40 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 618秒 殿の段で倒れ★★：本人が康長を討った後、殿の足軽が背と横から三秒おきに二十ずつ・
    //   十五秒で命百→0）：殿の本人へ当たる刃だけ六割に（味方との斬り合い・鉄砲はそのまま）。?k1212mu=0 で前
    if (!K1212MU_OFF) { F.hon.dmgMultPlayerMelee = true; F.hon.dmgMultPlayer = Math.min(F.hon.dmgMultPlayer ?? 1, 0.6); }
    { const P = rt.player.u.pos, d = (g) => { const c = g.center(); return Math.hypot(c.x - P.x, c.z - P.z); };
      const near = (F.toyo || []).filter((g) => !gone(g)).sort((a, b) => d(a) - d(b)).slice(0, 2);
      for (const g of near) {
        g.formation = 'column'; g.colW = 2; g.march = false; g.speed = 3.2;
        // 本丸への道が既に続いている隊は、同じ虎口を往復させない。
        const last = g.path?.[g.path.length - 1];
        continuePath(g, last && last[0] === 25 && last[1] === -94 ? [] : [[24, -84], [25, -94]]);
        g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 22; q.colW = undefined; q.formation = 'yari'; q.anchor = { x: H.x + 2, z: H.z }; };
      } }
    rt.obj('main', '本丸の奥で、康郷の落ち延びを守る松田の殿を討つ', 'main');
    // 11/29 06:35 UTC 山中城の一時間の持ち主（K582 流れ・せっかち bot --mobile POSLOG 539〜600秒：殿の段に印が一つも無く、本人は本丸の南（15,-110）で
    //   崩れた旗本の逃げ足の間に六十秒立ち、殿（二十五m 外）へ向かわず十分で切り上げた）：旗本の印（松田康長）は旗本が崩れて消えるので、殿か二の手の真ん中に印を立て直す
    rt.unmark('hon');
    // 本丸の外から奥の敵を直接指すと、土塁越しに進もうとして南口の手前で止まる。
    // まず南口を指し、通り抜けてから殿の位置へ切り替える。
    rt.marker('hon', () => {
      const p = rt.player.u.pos;
      if (p.z < -86 && Math.hypot(p.x - H.x, p.z - H.z) < H.r) F.rearEntered = true;
      if (p.z > -78) { F.rearEntered = false; F.rearAtGate = false; }
      // 口の手前に着いたら内側を指す。手前の点だけでは入城判定に届かず止まる。
      if (!F.rearEntered) {
        if (Math.hypot(p.x - 24, p.z + 83) < 4) F.rearAtGate = true;
        return F.rearAtGate ? { x: 24, z: -90 } : { x: 24, z: -83 };
      }
      // 12/12 09:35 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 763・775秒：殿の段の始め、本人が殿の印へ向かう間に十五〜二十七m 先の康長を寄せ手が討った）：
      //   討つと決めた康長が生きている二十秒の間は、印を康長に立てる（本人の手で討てるように）。?k1212mu=0 で前
      { const mu = F.honU; if (!K1212MU_OFF && F.muDoomT != null && rt.t - F.muDoomT < 20 && mu && mu.alive && !mu.gone && mu.pos.z < -86) return { x: mu.pos.x, z: mu.pos.z }; }
      return rearPoint(rt) || { x: H.x, z: H.z - 8 };
    }, '松田の殿', { red: true });
    rt.say('中村一氏', '康長は討ったぞ！　……奥に、まだ槍を揃えて退かぬ者がおる', 3.5);
    rt.after(4, () => { if (!F.ending) rt.say('物見', '赤い具足の一騎が、北の崖から落ちていきます！　松田の赤鬼、康郷かと', 3.6); });
    rt.after(26, () => {
      if (F.ending || F.k652Done) return;
      F.hon2 = enemyGroup(rt, { faction: 'hojo', ...CK(5), name: '殿の二の手', anchor: { x: H.x - 5, z: H.z - 2 }, facing: 0, order: 'attack', aggro: 18, seekRange: 30, width: 6, morale: 100, noRout: true, fleeDir: { x: 0, z: -1 }, dmgMult: 0.2, ...(K1224RG_OFF ? {} : { popOk: true }) },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], HOJO));
      // 12/24 07:15 同じ（0700 511〜600秒：二の手が共通の湧きの隠し（spawn_hide）で本丸の百m 東 (120〜130,-62〜-148) に立ち、本人がそこへ追って本丸を離れ、
      //   殿の段が刻限まで続いた）→殿（F.hon）と同じく二の手も本丸の奥の櫓の陰にその場で立てる（popOk・?k1224rg=0 で前）
      rt.say('田中吉政', '櫓の陰から二の手じゃ！　康郷を逃がす気ぞ！', 3);
    });
  },
  // ⑥ の進み：殿と二の手が崩れれば落城（刻限は保険・敵の体力では延ばさない）
  rearTick(rt) {
    const F = rt.flags;
    if (F.k652T != null && (F.k652Done || F.ending) && !F._yamTsClr) { F._yamTsClr = true; if (F._tsInv) for (const u of F._tsInv) u.invuln = false; F._tsInv = null; }   // 殿の段の後は討たれない印を残さない
    if (F.k652T == null || F.k652Done || F.ending) return;
    const el = rt.t - F.k652T, live = (g) => {
      if (!g || gone(g)) return 0;
      let n = 0;
      for (const u of g.units) if (cnt(u) && !u.fleeing) n++;
      return n;
    };
    // 12/05 07:45 UTC 持ち主 クラウド（act bot 描かず 678秒 殿の段 ★：中村一氏が本丸の塀の東（37,-77）・（47,-87）で、本丸の内へ入った自分の隊の真ん中を
    //   塀越しに一直線に目指して二十秒止まった）：本丸の外に残った寄せ手の名のある将は、塀が隔てる間、南口（24,-84）を通って内（24,-91）へ回る
    if (rt.t >= (F._rearLdAt || 0)) {
      F._rearLdAt = rt.t + 1;
      for (const g of F.toyo || []) {
        if (gone(g)) continue;
        const c = g.center();
        if (c.z > -86) continue;
        for (const u of g.units) {
          if (!cnt(u) || u.gone || !u.name || u.pos.z < -86 || !rt.army.wallBetween(u.pos, u.team, { x: c.x, y: u.pos.y, z: c.z })) continue;
          const atGate = Math.hypot(u.pos.x - 24, u.pos.z + 84) < 2.5;
          u.moveTo = atGate ? { x: 24, z: -91 } : { x: 24, z: -84 }; u.target = null; u.aiT = 1.2;
        }
      }
    }
    // 12/05 14:35 UTC 同じ（中学生 bot 507秒 ★★「印『松田の殿』に着いても六秒なにも起きない」＝印の殿の兵が寄せ手と斬り合い、本人を見ない）：
    //   本人の七m 内に来た殿の兵で、斬り合いの最中でない者は本人へ向き直る（殿の数・刃はそのまま）
    if (rt.t >= (F._rearFaceAt || 0)) {
      F._rearFaceAt = rt.t + 1;
      const pu = rt.player.u, pp = pu.pos;
      for (const g of [F.hon, F.hon2]) {
        if (!g || gone(g) || !pu.alive) continue;
        for (const u of g.units) {
          if (!cnt(u) || u.gone || u.fleeing || u.atk || u.swing || u.target === pu) continue;
          if (Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 7 && !rt.army.wallBetween?.(u.pos, -1, pp)) { u.target = pu; u.aiT = 0; }
        }
      }
      // 12/24 11:15 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0951 540秒 honmaru ★★「印『松田の殿』に着いても6秒なにも起きない」）：
      //   七m 内の殿の兵が皆、寄せ手と打ち合いの最中（atk・swing）で本人へ向き直らず、本人は印の前で立ち尽くした
      //   →本人が殿の十m 内に居て三秒どの殿も本人を狙わなければ、打ち合いの最中でも一番近い殿の兵（塀越しは除く）を本人へ向ける。歩いて寄る。?k1224rf=0 で前
      if (!K1224RF_OFF && pu.alive) {
        let near = null, nd = 1e9, onMe = false;
        for (const g of [F.hon, F.hon2]) {
          if (!g || gone(g)) continue;
          for (const u of g.units) {
            if (!cnt(u) || u.gone || u.fleeing) continue;
            if (u.target === pu) { onMe = true; break; }
            const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z);
            if (d < 10 && d < nd && !rt.army.wallBetween?.(u.pos, -1, pp)) { nd = d; near = u; }
          }
          if (onMe) break;
        }
        if (onMe || !near) F.rearIdleT = null;
        else if (F.rearIdleT == null) F.rearIdleT = rt.t;
        else if (rt.t - F.rearIdleT >= 3) { near.target = pu; near.atk = null; near.moveTo = null; near.aiT = 0; F.rearIdleT = null; }
      }
      // 12/23 11:50 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1124 518秒 honmaru ★★「74秒、任務札が変わらず敵もいない」）：
      //   殿が本丸の東の土塁を下りて外 (43,-63) で寄せ手と斬り合い、印もそこを指したので本人が追って本丸の外へ下り、口 (24,-84) へ戻るのに
      //   二の丸の登り道 (16,-20) を大回りして六十秒（殿の段が刻限の百十秒まで続いた）→本丸の縁から五m より外へ出た殿・二の手の兵は、
      //   本人の八m 内で斬り合う者を除き落ちる（殿は本丸の奥に踏みとどまる者だけ。数え・印から外れる）。?k1223rl=0 で前
      if (!K1223RL_OFF) for (const g of [F.hon, F.hon2]) {
        if (!g || gone(g)) continue;
        for (const u of g.units) {
          if (!cnt(u) || u.gone || u.fleeing) continue;
          if (Math.hypot(u.pos.x - KURUWA.hon.x, u.pos.z - KURUWA.hon.z) < KURUWA.hon.r + 5 || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 8) continue;
          u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.dmg = 0;
        }
      }
      // 12/12 05:45 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 931秒の回・921秒 ★★：松田の殿 七人が攻めの下知・行き先無のまま
      //   本丸の奥 (32,-117) で四組重なり止まった＝刃の届く相手が居ない間、攻めの下知のまま一点に寄った）：殿の誰も斬り合わず、本人が三十m 外の間は
      //   持ち場で槍を揃えて待つ（hold・槍衾）。本人が二十八m 内に来れば攻めに戻す（殿の数・刃はそのまま）
      for (const g of [F.hon, F.hon2]) {
        if (!g || gone(g) || g.order === 'retreat') continue;
        const c = g.center(YAM_C0), dP = Math.hypot(c.x - pp.x, c.z - pp.z);
        let busy = false; for (const u of g.units) if (cnt(u) && !u.gone && (u.atk || u.swing || (u.target && u.target.alive))) { busy = true; break; }
        if (g.order === 'attack' && !busy && dP > 30) { g._yamRgA = g._yamRgA || { x: g.anchor?.x ?? c.x, z: g.anchor?.z ?? c.z }; g.order = 'hold'; g.anchor = { x: g._yamRgA.x, z: g._yamRgA.z }; g.formation = 'yari'; }
        else if (g.order === 'hold' && g._yamRgA && (dP < 28 || busy)) { g.order = 'attack'; }
      }
    }
    // 12/25 17:50 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1736 一戦目：殿の段の始めに本人は本丸から二百四十m 南 (99,119) に居て、
    //   歩いて戻る九十秒の間に殿八人が寄せ手に討たれ尽き、本人は空の本丸に着いて討0 のまま落城＝K780・K1497「本人がやらないと進まない」に背く。
    //   1723 の 603秒 ★★「印『松田の殿』に着いても6秒なにも起きない」も同じ形）→本人が本丸の縁から十五m より外に居る間は、殿と二の手は
    //   寄せ手（本人でない兵）の刃に八倍固い（g.defMultNpc・設楽原と同じ共通の口）。本人が近づけば元に戻す。殿の数・刃・刻限はそのまま。?k1225ts=0 で前
    if (!K1225TS_OFF) {
      // 12/25 18:35 UTC 同じ（1820 の回：本人は本丸の口の手前 (3〜18,-78〜-80)＝縁から十五m 内で四十秒もたつき、その間に殿八人のうち六人と二の手二人が
      //   口から入った寄せ手に討たれ、殿の段の本人の討ちは一）→固さを解くのは本人が本丸の内（縁から二m 内）に入ってから。?k1225ts=1 で 17:50 の十五m
      const far = Math.hypot(rt.player.u.pos.x - KURUWA.hon.x, rt.player.u.pos.z - KURUWA.hon.z) > KURUWA.hon.r + (K1225TS1 ? 15 : 2);
      // 12/25 19:50 UTC 同じ（1854 二戦目 598〜606秒：本人の十m 内で寄せ手の侍が本人より先に殿を三人討った）→本丸の内でも殿の段の間は、
      //   寄せ手の刃に六倍固いまま（本人の刃・殿の数はそのまま。殿は本人の手で討つ）。?k1225ts3=0 で前
      for (const g of [F.hon, F.hon2]) if (g && !gone(g)) { g.defMultNpc = far ? 8 : (K1225TS3_OFF || K1225TS1 ? 0 : 6); if (!K1225TS3_OFF && !K1225TS1) g.missileCover = 3; }   // 矢玉も三分の一（共通の g.missileCover）
      // 12/25 18:45 UTC 同じ（1833 一戦目：固さ八倍の間も、殿五人が寄せ手の弓と侍に討たれた＝弓矢の傷は defMultNpc を通らず、侍の刃は八分の一でも一太刀で落とす）
      //   →本人が本丸の外に居る間は、本人の八m 内でない殿と二の手は討たれない（invuln・この段だけ・自分で付けた印だけを外す）。?k1225ts=1 で 17:50 の形
      if (!K1225TS1) {
        const pp = rt.player.u.pos, S = (F._tsInv = F._tsInv || new Set());
        for (const g of [F.hon, F.hon2]) if (g && !gone(g)) for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          // 18:55 同じ（1842・1847：本人が本丸に入ると固さが解け、口から入った寄せ手の侍と名のある将が八〜十四秒で殿を七人討ち、残り四人以下で段が済んだ＝本人の討ち一〜四）
          //   →本丸の内でも、本人の十m 内でない殿と二の手は寄せ手に討たれない（本人の傍の斬り合いだけ寄せ手も討てる）
          const on = !u.fleeing && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > (far ? 8 : 10);
          if (on && !u.invuln) { u.invuln = true; S.add(u); }
          else if (!on && S.has(u)) { u.invuln = false; S.delete(u); }
        }
      }
    }
    // 本丸に戻って戦っている時だけ、縁に残る兵による足止めを解く。
    // 刻限だけでは、本人が離れていても無傷の殿を討ったことになってしまう。
    const remaining = live(F.hon) + live(F.hon2), p = rt.player.u.pos;
    const nearRear = Math.hypot(p.x - KURUWA.hon.x, p.z - KURUWA.hon.z) < KURUWA.hon.r + 8;
    // 12/05 08:40 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 763秒：本丸の段＋殿の段が三百九十秒・戦が十二分半。殿の段に刻限が無く、
    //   本人が縁の兵を追って本丸から離れると殿が六人より多く残ったまま続いた）：殿の段が百五十秒を越え本人が本丸の近くにいるか、二百十秒を越えれば
    //   寄せ手の総掛かりで殿も崩れる（K652「十分ぐらい」・史実：山中城は半日で落ちた）
    // 12/05 09:35 UTC 同じ（815秒の回）：殿の刻限も百五十／二百十秒→百十／百六十秒へ
    // 12/24 06:55 UTC 同じ（0634：殿が尽きた後も二の手が出ず F.hon2 が無いまま、落城が刻限まで来なかった）→殿が尽きて三十秒を越え本人が本丸の近くにいれば二の手を待たない（?k1224rg=0 で前）
    const h2 = F.hon2 || (!K1224RG_OFF && el > 30 && remaining === 0);
    // 12/25 20:00 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1941 二戦目：殿の段の始めに本人は本丸の百二十m 西 (-68,31)、
    //   七十秒かけて本丸に着き、着いて十一秒で「九十秒を越えて残り六人以下」に当たって落城＝本人の討ちは二）→四十五秒・九十秒・百十秒の物差しは
    //   本人が本丸の近くに着いてからの秒で数える（百六十秒の刻限はそのまま）。?k1225ar=0 で前
    //   20:10 同じ（2003 二戦目 634秒 ★★：殿0・二の手二人が寄って来ず、着いて四十五秒を待って二十三秒立ち尽くした）→残り二人以下なら段の始めからの四十五秒で済ませる
    if (nearRear && F._rearArrT == null) F._rearArrT = rt.t;
    const elA = K1225AR_OFF ? el : (F._rearArrT == null ? 0 : rt.t - F._rearArrT);
    const rearDue = h2 && ((elA > 110 && nearRear) || el > 160);
    if ((rearDue || (h2 && nearRear && ((elA > 45 && remaining <= 4) || (elA > 90 && remaining <= 6) || (!K1225AR_OFF && el > 45 && remaining <= 2)))) && (this.k1211Did?.(rt) ?? true)) {   // 12/25 殿の段も本人の働きが要る
      if (rearDue && remaining > 6) rt.say('中村一氏', '寄せ手の総掛かりぞ！　殿を押し包め！', 3);
      F.k652Done = true;
      for (const g of [F.hon2]) if (g && !gone(g)) { g.noRout = false; g.order = 'retreat'; g.morale = 0; }
      this.win(rt);
    }
  },
  botDbg(rt) {   // bot の三秒ごとの足跡に、続きの段（toyotomi_more）の組の真ん中・塀越し(W)・場の秒を足す（12/19 クラウド）
    const C = rt.flags.dp?.on && rt.flags.dp.cur; if (!C) return '';
    const g = (C.groups || []).find((q) => q && q.count && !q.routed); const pp = rt.player.u.pos;
    let gx = 0, gz = 0, n = 0; if (g) for (const u of g.units) if (u.alive && !u.gone) { gx += u.pos.x; gz += u.pos.z; n++; }
    const wb = n && rt.army.wallBetween ? !!rt.army.wallBetween(pp, 0, { x: gx / n, z: gz / n }) : '';
    return `D${rt.flags.dp.i} at${C.at ? Math.round(C.at.x) + ',' + Math.round(C.at.z) : ''} g${n ? Math.round(gx / n) + ',' + Math.round(gz / n) + ',' + Math.round(rt.world.heightAt(gx / n, gz / n)) + 'n' + n + (wb ? 'W' : '') : '-'} nT${Math.round(C.nearT || 0)} G${(C.groups || []).length}r${(C.groups || []).filter((q) => q && (q.routed || !q.count)).length}p${C.pend?.length || 0}`;
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main'); rt.tracker.main = false;
    rt.banner('先手が崩れた');
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true, failureReason: why }, 8);
  },

  // 12/19 クラウド 山中城の持ち主（act bot --mobile 描かず 0517・0539 の★★「兵が戦場の外に出た」24回）：障子堀の段 197〜214秒に
  //   共通の待つ備（depth_reserve.js）の「味方の新手」の鉄砲が南東の端の外 (141,291)・(157,324)（動ける端 280）に立った。
  //   update の端の寄せは段取りが回るコマだけなので、一コマの終わり（lateUpdate）にも同じ寄せを掛け、組の持ち場（anchor）も端の内へ戻す。
  //   ?k1219edge=0 で前
  lateUpdate(rt) {
    if (K1219EDGE_OFF || !rt.army) return;
    const L = YW_GROUND.moveLim - 8, US = rt.army.units;
    for (let ui = 0; ui < US.length; ui++) {
      const u = US[ui];
      if (!u.alive || u.gone || !u.pos || u.isPlayer) continue;
      const p = u.pos; if (p.x >= -L && p.x <= L && p.z >= -L && p.z <= L) continue;
      p.x = Math.max(-L, Math.min(L, p.x)); p.z = Math.max(-L, Math.min(L, p.z)); u.warpedOnce = true;
      const a = u.group?.anchor; if (a && (Math.abs(a.x) > L - 6 || Math.abs(a.z) > L - 6)) { a.x = Math.max(6 - L, Math.min(L - 6, a.x)); a.z = Math.max(6 - L, Math.min(L - 6, a.z)); }
    }
  },

  update(rt, dt) {
    const F = rt.flags;
    if (F.rocks) F.rocks.tick(dt);
    // 12/26 05:30 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0509 一戦目：本丸の段の 591秒、本人は逆寄せの南から本丸 (24,-84) へ戻る途中で
    //   土橋の西の大手の堀の底 (-3,56) へ落ち、這い上がれず 1080秒まで八分突き続けて刻限で任務失敗＝人の遊び手も同じ所で詰む）
    //   →障子堀を渡った後（大手の段から）、本人が大手の堀の底（土橋の外・土橋の高さより一m半下）に五秒いたら、近い土橋の端へ引き上げる（味方の手を借りる台詞一つ。兵・刃・数は触らない・?k1226mt=0 で前）
    if (!K1226MT_OFF && (F.step || 0) >= 3 && rt.player?.u?.alive && (F._mtI = (F._mtI || 0) - dt) <= 0) {
      F._mtI = 0.5;
      const u = rt.player.u, A = SP.at, W = rt.world;
      const inMoat = Math.abs(u.pos.x - SP.x) < SP.W + 6 && u.pos.z > SP.z + SP.mIn - 1 && u.pos.z < SP.z + SP.mOut + 1 && Math.abs(u.pos.x - A.bridgeIn.x) > 2.6;
      const low = inMoat && W && u.pos.y < W.heightAt(A.bridgeIn.x, A.bridgeIn.z) - 1.5;
      F._mtT = low ? (F._mtT || 0) + 0.5 : 0;
      if (F._mtT >= 5) {
        F._mtT = 0;
        const q = F.oteEntered || (F.step || 0) >= 4 ? A.gateOut : A.bridgeOut;
        u.pos.set(q.x, W.heightAt(q.x, q.z), q.z); if (u.vel) { u.vel.x = 0; u.vel.z = 0; if ("y" in u.vel) u.vel.y = 0; } if (u.mesh) u.mesh.position.copy(u.pos);
        rt.say('足軽', '掴まれ！　堀から引き上げるぞ', 3);
      }
    }
    if (!K1212NS_OFF) for (const g of [F.pit, F.rim, F.uma, F.san, F.ni, F.hon, F.kogo]) if (g && !g.noSleepFar) g.noSleepFar = true;   // 12/12 段の守りを眠らせない（上の mamiyaForces）
    // 12/23 14:00 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1335 の一戦目 ★★ 315秒 honmaru「77秒 任務札が変わらず敵もいない」・POSLOG：
    //   本丸の段の始め（238秒）に本人が大手門の内 (11,46) で味方の兵四人に二・二m 内を囲まれ、三十秒あまり速さ 0＝門を抜ける寄せ手の行列に挟まれて歩けなかった）：
    //   大手・本丸の段で、本人が三秒歩けず二・二m 内に名の無い味方が三人以上いれば、その兵を本人から外へ一・五m 歩いて避けさせる（刃・数は同じ。?k1223py=0 で前）
    // 12/23 16:20 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1604・POSLOG：大手の段 242〜287秒、本人は (23,84) に立ったまま
    //   討ち取り 10 のまま、馬出しの北条の隊（印は七十m 先）が一柳の隊と十八秒斬り合って引き上げ、段が「退く兵に続いて」へ進んだ＝本人が何もしなくても段が進む（kaito 12/06 不可））
    //   →打って出た隊の斬り合いは、本人がその隊の十五m 内に三秒いるか、その隊から二人討つまで引き上げない（斬り合いの時を止める。九十秒で前の通り・?k1223um=0 で前）
    // 12/23 16:50 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず ?fawhy=1 1626：隊列の崩れ 706 の頭「徳川家康の南の尾根」115＝attack・横陣・要の運び（gl）のまま
    //   兵が持ち場から八m ばらけ、敵のいない尾根で寄せの下知が続いた）→家康は箱根の南の道を押さえて山中の斬り合いに加わらない。この備は近くに敵が無い間は構え（hold）で隊列を保つ（?k1223iy=0 で前）
    if (!K1223IY_OFF && rt.army && (F._iyT = (F._iyT || 0) - dt) <= 0) {
      F._iyT = 2;
      for (const g of rt.army.groups) if (g.team === 0 && !gone(g) && g.name === '徳川家康の南の尾根') {
        if (g.order === 'attack' && !g._foeNear) { g.order = 'hold'; g._glideTo = null; }
        // 12/24 04:40 UTC クラウド kaito2 山中城の一時間の持ち主（描かずの隊列の数え formation_audit_run 700秒：隊列の崩れ 915 の頭「徳川家康の南の尾根」383＝hold のまま
        //   兵が持ち場から五〜三十m ばらけ、要（anchor）が (17,164)→(9,87) へ本丸の方へずれ続けた。訳は共通の all_out.js が二十秒で stay を解いて前へ出し、
        //   ⑨「前へ出た所を持ち場に」で要を兵の所へ移し続けた）→この備は史実で留まった備（histStay・stayFirm・noAIFirm）にして共通の前進から外す（?k1224iy=0 で前）
        if (!K1224IY_OFF && !g.histStay) { g.histStay = true; g.stayFirm = true; g.noAIFirm = true; }
      }
    }
    if (!K1223UM_OFF && F.sub === 'sally' && F.sortie && F.sortie.phase === 'fight' && F.uma && !gone(F.uma)) {
      const pu = rt.player?.u;
      if (F._umT0 === undefined) { F._umT0 = rt.t; F._umNear = 0; F._umDead0 = F.uma.units.filter((q) => !q.alive).length; }
      if (pu && pu.alive && F.uma.units.some((q) => q.alive && !q.gone && Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 15)) F._umNear += dt;
      // 打って出た隊が本人の二十五m 内まで来た時だけ待つ（塀の向こうで止まった時は前の通り十八秒で引き上げ、待たせない。せっかち 1640 で 75秒待ちになった）
      if (pu && pu.alive && !F._umSeen && F.uma.units.some((q) => q.alive && !q.gone && Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 25 && !rt.army.wallBetween?.(pu.pos, -1, q.pos))) F._umSeen = true;
      const killed = F.uma.units.filter((q) => !q.alive).length - F._umDead0;
      // 12/23 22:25 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 2208 ★★ 231秒 koguchi「60秒 任務札が変わらず敵もいない」・POSLOG：
      //   175秒に打って出た隊が本人の二十五m 内へ来て（_umSeen）すぐ斬り合いで散り、残りは七十m 先 (-44,25)→(-24,41) を歩くだけなのに、九十秒まで引き上げを止めて
      //   本人は馬出しの口 (22,85) で敵0のまま五十秒立った）→引き上げを止めるのは、今その隊の兵が本人の二十五m 内（塀越しでない）にいる間だけ（?k1223un=0 で前）
      const nowNear = K1223UN_OFF || (pu && pu.alive && F.uma.units.some((q) => q.alive && !q.gone && Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 25 && !rt.army.wallBetween?.(pu.pos, -1, q.pos)));
      if (F._umSeen && nowNear && F._umNear < 3 && killed < 2 && rt.t - F._umT0 < 90) F.sortie.t = Math.min(F.sortie.t, 12);
    }
    // 12/23 19:40 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1918 ★★ 186秒 shoji「60秒 任務札が変わらず敵もいない」・POSLOG：
    //   障子堀の段の始め 125〜185秒、本人が出丸の破れ口の内 (-31〜-33,174〜176) で味方三人に二・二m 内を囲まれ速さ 0＝出丸を出る寄せ手に破れ口で挟まれた）：
    //   上の避けを障子堀の段にも掛ける（?k1223py2=0 で前）
    if (!K1223PY_OFF && (rt.phase === 'koguchi' || rt.phase === 'honmaru' || (!K1223PY2_OFF && rt.phase === 'shoji')) && rt.army && (F._pyT = (F._pyT || 0) - dt) <= 0) {
      F._pyT = 0.5;
      const pu = rt.player?.u, A = rt.army, W = rt.world;
      if (pu && pu.alive) {
        const a = F._pyA;
        if (!a || Math.hypot(pu.pos.x - a.x, pu.pos.z - a.z) > 0.8) F._pyA = { x: pu.pos.x, z: pu.pos.z, t: rt.t };
        else if (rt.t - a.t >= 3) {
          const near = [];
          for (const v of A.units) if (v !== pu && v.alive && !v.gone && v.team === pu.team && !v.name && !v.isStruct && !v.atk && !v.swing && Math.hypot(v.pos.x - pu.pos.x, v.pos.z - pu.pos.z) < 2.2) near.push(v);
          if (near.length >= 3) {
            for (const v of near) {
              const dx = v.pos.x - pu.pos.x, dz = v.pos.z - pu.pos.z, d = Math.hypot(dx, dz) || 1;
              const x = pu.pos.x + dx / d * (d + 1.5), z = pu.pos.z + dz / d * (d + 1.5);
              if (W?.walkable(x, z) === false || A.wallBetween(v.pos, -1, { x, z })) continue;
              v.moveTo = { x, z }; v.target = null; v.aiT = 2.5;
            }
            F._pyA = { x: pu.pos.x, z: pu.pos.z, t: rt.t };
          }
        }
      }
    }
    // 12/23 22:20 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1923：出丸の土橋 (-27,176) に使番の騎馬二騎が控え、本人が四秒止まった＝
    //   courier.js の戻りで八秒詰まった使番はその場で控える）：使番が本陣の外で控える・命を受ける間に本人が三・五m 内へ来たら、本人から外へ馬を寄せて道を空ける
    //   （歩む速さの半分・塀と歩けない所へは寄せない。命の待ちの秒・数は同じ。共通の courier.js は変えない。?k1223cy=0 で前）
    if (!K1223CY_OFF && rt.couriers && rt.couriers.length) {
      const pu = rt.player?.u, A = rt.army, W = rt.world;
      if (pu && pu.alive) for (const c of rt.couriers) {
        const st = c.st, m = c.m?.position;
        if (!st || !m || !c.m.visible || (st.mode !== 'wait' && st.mode !== 'take')) continue;
        const dx = m.x - pu.pos.x, dz = m.z - pu.pos.z, d = Math.hypot(dx, dz);
        if (d >= 3.5 || d < 0.05) continue;
        const step = Math.min(3.5 - d, (c.speed || 6) * 0.5 * dt), x = m.x + dx / d * step, z = m.z + dz / d * step;
        if (W?.walkable?.(x, z) === false || A?.wallBetween?.(m, -1, { x, z })) continue;
        m.x = x; m.z = z;
      }
    }
    // 12/19 21:45 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 2127 の515秒・2134 の656秒〔失〕「持ち場の務めを果たせず」命100・討0：
    //   続きの段「西の丸の堀底の組」「北の丸の門から出る組」が、本人の十二m 内へ来る前に崩れて逃げ（足跡 G1r1・g-）、本人は印の三〜四m で四十秒待ったまま
    //   K780 の打ち切りで負けた＝寄せた組を一度も相手にできない段だった）：続きの段の組は、本人の十二m 内に一度来るまで崩れない（来てからは今まで通り崩れる）。
    //   数・強さ・刻限は同じ。?k1219dr=0 で前
    if (!K1219DR_OFF && F.dp?.on && F.dp.cur?.s?.kind === 'fight' && rt.player?.u?.alive && (F._yamDrT = (F._yamDrT || 0) - dt) <= 0) {
      F._yamDrT = 0.5;
      const pp = rt.player.u.pos;
      for (const g of F.dp.cur.groups || []) {
        if (!g || !g.count || g.routed || g._yamDrMet) continue;
        let met = false;
        for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - pp.x) < 12 && Math.abs(u.pos.z - pp.z) < 12 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 12) { met = true; break; }
        if (met) { g._yamDrMet = true; if (g._yamDrHeld) { g._yamDrHeld = false; g.noRout = false; } continue; }
        // 12/19 22:45 UTC 同じ持ち主（act bot --mobile 描かず 2233 の464秒〔失〕：「西の丸の堀底の組」の二人のうち、近い一人が寄せ手に討たれ、
        //   残る一人は西の端 (-140,-87) から本人の持ち場 (18,-58) へ百六十m を歩く間に K780 の打ち切り＝崩れない直しが遠い一人を残した）：
        //   段の二十秒を過ぎ、組の残りが三人以下で皆本人の四十m より遠ければ、その残りは西の丸から落ちた事にして外す（?k1219df=0 で前）
        if (!K1219DF_OFF && rt.t - (F.dp.cur.t0 || rt.t) > 20 && g.count <= 3) {
          let far = true;
          for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 40) { far = false; break; }
          if (far) { for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); continue; }
        }
        if (!g.noRout) { g._yamDrHeld = true; g.noRout = true; }
        if (g.morale < 50) g.morale = 50;
      }
    }
    // 同じ回（act bot 2149 の528秒〔失〕：上の直しの後も「北の丸の門から出る組」が本丸の口 (24,-82) に詰めた寄せ手に先に討ち尽くされ（G1r1・組の数0）、
    //   本人は印の一m で四十秒待っても、立ったままでは場の秒（nearT）に数えられず負けた）：続きの段の組が皆崩れた後に本人が印の十五m 内に居た秒は、
    //   共通の「崩れた後に場に十秒居れば済み」（b_depth K1211T の inT）に数える。?k1219dr=0 で前
    if (!K1219DR_OFF && F.dp?.on && F.dp.cur?.s?.kind === 'fight' && F.dp.cur.at && rt.player?.u?.alive) {
      const C = F.dp.cur, pp = rt.player.u.pos, gs = C.groups || [];
      if (gs.length && gs.every((g) => !g || !g.count || g.routed) && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) < 15) C.inT = (C.inT || 0) + dt;
    }
    // 12/23 03:40 UTC クラウド 山中城の一時間の持ち主（02:50 の【未】①：act bot 0239 の662秒〔失〕＝続きの段で本人は本丸の内 (12,-113) に四十秒、
    //   本人を狙う組の真ん中 (18,-121) は本丸の柵の北西の外で塀越し（足跡 W）。組は柵に沿って滑るだけで口（南の一つ）へ回れず、本人も柵を越えられない）：
    //   続きの段の組の真ん中が本人の三十五m 内で塀を挟んだまま十秒動けない時は、塀の向こうの者を本人の側の八〜十六m の同じ高さ・塀を挟まない所へ移す
    //   （組の数・強さ・刻限は同じ。?k1223wg=0 で前）
    if (!K1223WG_OFF && F.dp?.on && F.dp.cur?.s?.kind === 'fight' && rt.player?.u?.alive && rt.army?.wallBetween && (F._yamWgT = (F._yamWgT || 0) - dt) <= 0) {
      F._yamWgT = 1;
      const PU = rt.player.u, pp = PU.pos, W = rt.world, A = rt.army;
      for (const g of F.dp.cur.groups || []) {
        if (!g || !g.count || g.routed) continue;
        let gx = 0, gz = 0, n = 0;
        for (const u of g.units) if (u.alive && !u.gone) { gx += u.pos.x; gz += u.pos.z; n++; }
        if (!n) continue; gx /= n; gz /= n;
        if (Math.hypot(gx - pp.x, gz - pp.z) > 35 || !A.wallBetween(pp, 0, { x: gx, z: gz })) { g._yamWgS = 0; continue; }
        if ((g._yamWgS = (g._yamWgS || 0) + 1) < 10) continue;
        g._yamWgS = 0;
        const a0 = Math.atan2(gx - pp.x, gz - pp.z);
        let q = null;
        for (const r of [12, 9, 15, 8, 16]) { for (let k = 0; k < 16 && !q; k++) {
          const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), x = pp.x + Math.sin(a) * r, z = pp.z + Math.cos(a) * r;
          if (W.walkable(x, z) === false || Math.abs(W.heightAt(x, z) - pp.y) >= 2) continue;
          if (A.wallBetween(pp, 0, { x, z })) continue;
          q = { x, z };
        } if (q) break; }
        if (!q) continue;
        let i = 0;
        for (const u of g.units) {
          if (!u.alive || u.gone || !A.wallBetween(pp, 0, u.pos)) continue;
          const x = q.x + ((i % 3) - 1) * 1.6, z = q.z + (Math.floor(i / 3) - 1) * 1.6; i++;
          if (W.walkable(x, z) === false || A.wallBetween(pp, 0, { x, z })) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos);
        }
      }
    }
    // 12/23 04:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0409 ★★ 600秒 honmaru：味方の田中吉政その人が号令 move のまま
    //   二の丸の柵の北 (0,-17) で二十秒、行き先 (-2,-25)・(4,-50) へ毎秒0.3m しか進めず＝隊の真ん中は柵の南 (2,-30)、将だけ柵と二の丸の縁の外に残った）：
    //   本丸の段・落城の後、寄せ手の名のある将が自分の隊の真ん中から八m 余り離れ、十秒で一m 半も動かず、本人から四十m 外なら、
    //   隊の真ん中の側の塀を挟まない歩ける所へ移す（将は討たれない身・数と刃は同じ。?k1223tk=0 で前）
    if (!K1223TK_OFF && (rt.phase === 'honmaru' || rt.phase === 'end') && rt.army?.wallBetween && (F._yamTkT = (F._yamTkT || 0) - dt) <= 0) {
      F._yamTkT = 1;
      const pp = rt.player?.u?.pos, W = rt.world, A = rt.army;
      // 12/23 09:50 同じ持ち主（戦略家 bot --mobile 描かず 0927 の 346秒 honmaru ★★「田中吉政の隊」侍六人が号令 path・行き先無のまま秀次の陣 (37,224) に十四組重なり止まった
      //   ＝共通の spawn_hide が隊への足し（K1212Q の続き・供回り）を陣から出して歩かせたが、遠くて頭の回らない兵は行き先を持たず陣に残った）：
      //   名の無い兵も、隊の真ん中から四十m 余り離れて十秒動かなければ同じく隊の側へ（本人から四十m 外の所から外の所へだけ。?k1223sg=0 で前）
      if (pp) for (const g of F.toyo || YAM_NONE) {
        if (gone(g) || g.isPlayerSquad) continue;
        let gx = 0, gz = 0, gn = 0;
        for (const v of g.units) if (v.alive && !v.gone) { gx += v.pos.x; gz += v.pos.z; gn++; }
        for (const u of g.units) {
          if (!(u.name || !K1223SG_OFF) || !u.alive || u.gone || u.isPlayer || u.atk || u.swing) continue;
          if (gn < 2) continue;
          const cx = (gx - u.pos.x) / (gn - 1), cz = (gz - u.pos.z) / (gn - 1);
          // 12/23 13:40 同じ持ち主（せっかち bot --mobile 描かず 1317 の 265秒 honmaru ★★「隊列の崩れ」中村一氏の隊・山内一豊の隊＝隊への足し（上限で待った名無し）が
          //   本丸の段で秀次の陣の端 (34,185) に生まれ、隊の真ん中（二の丸の前 z 30〜60）まで百五十m を歩いていた。十秒止まった者だけを見ていたので歩く者は残った）：
          //   名の無い兵が隊の真ん中から八十m 余り離れていれば、止まるのを待たずに隊の側へ（本人から四十m 外の所から外の所へだけ。?k1223hg=0 で前）
          const hgFar = !K1223HG_OFF && !u.name && Math.hypot(cx - u.pos.x, cz - u.pos.z) > 80;
          const a = u._yamTkA;
          if (!hgFar && (!a || Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 1.5)) { u._yamTkA = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
          if ((!hgFar && rt.t - a.t < 10) || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 40) continue;
          if (Math.hypot(cx - u.pos.x, cz - u.pos.z) < (u.name ? 8 : 40)) continue;
          let q = null;
          for (const r of [2, 3.5, 5]) { for (let k = 0; k < 8 && !q; k++) {
            const x = cx + Math.sin(k * Math.PI / 4) * r, z = cz + Math.cos(k * Math.PI / 4) * r;
            if (W.walkable(x, z) === false || A.wallBetween({ x: cx, z: cz }, -1, { x, z })) continue;
            q = { x, z };
          } if (q) break; }
          u._yamTkA = null;
          if (!q || Math.hypot(q.x - pp.x, q.z - pp.z) < 40) continue;
          u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.target = null; u.aiT = 0; u.mesh?.position.copy(u.pos);
        }
      }
    }
    // 12/23 07:45 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0730-2 の 187秒 shoji ★：落ち延びる「北条氏勝の手」の侍二人が
    //   号令 attack のまま障子堀の西 (-19〜-26,99) で塀に阻まれ、行き先 (-17,37) へ二十秒動かず＝退く道（三の丸の東の尾根）を外れた落ち延びの兵が戦場に残った）：
    //   落ち延びの手（討てない・戦わない）の兵が十五秒で一m 半も動かなければ、本人から三十m 外でその場から城外へ落ちた事にする（史実どおり落ちる・数と刃は同じ・?k1223uj=0 で前）
    if (!K1223UJ_OFF && F.ujikatsu && (F._yamUjT = (F._yamUjT || 0) - dt) <= 0) {
      F._yamUjT = 1;
      const g = F.ujikatsu, pp = rt.player?.u?.pos;
      if (pp) for (const u of g.units) {
        if (!u.alive || u.gone) continue;
        const a = u._yamUjA;
        if (!a || Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 1.5) u._yamUjA = { x: u.pos.x, z: u.pos.z, t: rt.t };
        const stuck = u._yamUjA && rt.t - u._yamUjA.t >= 15;
        if (stuck && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 30) rt.army.despawn(u);
      }
    }
    // 12/12 04:45 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 572秒 honmaru 倒れ：広い戦場の「二の丸の備」の鉄砲が本人の背の一m から四秒ごとに二十ずつ撃ち、
    //   受けた傷 鉄砲 368（二の丸の備 300））：城の内の北条の備の鉄砲も、三の丸の守りの鉄砲と同じく当たりを二割五分に（後から立つ兵も一秒ごとに一度だけ）
    if (!K1212NS_OFF && F.wide?.rows && (F._wideGunT = (F._wideGunT || 0) - dt) <= 0) {
      F._wideGunT = 1;
      for (const r of F.wide.rows) { const g = r.g; if (!g || g.team !== 1 || !g.units) continue; for (const u of g.units) if (u.type === 'gun' && !u._yamGunCut && u.dmg) { u._yamGunCut = true; u.dmg *= 0.25; } }
      // 12/12 06:05 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 486秒 honmaru 倒れ：十三m 先の鉄砲が続けて四十四ずつ＝素の弾 42 のまま。
      //   段の守り・広い戦場の行の外から後で立つ北条の組（続きの段・十五分の波 k780 の組）の鉄砲は削っていなかった）：段ごとに削った組の外の北条の鉄砲も二割五分に
      if (rt.army?.units) {
        const known = F._yamGunKnown || (F._yamGunKnown = new Set());
        for (const g of [F.dai, F.pit, F.rim, F.uma, F.san, F.ni, F.hon, F.hon2, F.kogo, F.road]) if (g) known.add(g);
        // 12/12 06:45 UTC 同じ（act bot --mobile 描かず 656秒 honmaru 倒れ：続きの段の「堀底の伏兵」の弓が本人の一m から四秒ごとに二十ずつ・受けた傷 弓 191）：その外の組の弓も四割に
        for (const u of rt.army.units) if (u.team === 1 && (u.type === 'gun' || u.type === 'bow') && u.alive && !u._yamGunCut && u.dmg && u.group && !known.has(u.group)) { u._yamGunCut = true; u.dmg *= u.type === 'gun' ? 0.25 : 0.4; }
        // 12/12 08:10 UTC 同じ（act bot --mobile 描かず 765秒 honmaru 倒れ：続きの段の「堀底の伏兵」「門の打って出」の足軽が二m から二十ずつ・二十二秒で命百→0。
        //   段ごとの組は刃を三割五分〜二割五分に削ってあるが、続きの段の組は素の刃のまま）：その外の北条の組の、本人へ当たる刃だけ五割に（味方との斬り合いはそのまま）
        if ((F.step || 0) >= 4) for (const g of rt.army.groups) if (g.team === 1 && !known.has(g) && !g._yamMeleeCut && g.units?.length) { g._yamMeleeCut = true; if (g.dmgMultPlayer == null) g.dmgMultPlayerMelee = true; g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? g.dmgMult ?? 1, 0.5); }
      }
    }
    if (F.muDoomT != null && (F._muDoomI = (F._muDoomI || 0) - dt) <= 0) { F._muDoomI = 1; this.matsudaDoomTick(rt); }
    // 12/19 19:20 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 1910 の 632秒 honmaru 倒れ★★：続きの段「二の丸の坂に構える北条の侍」の組 九人に囲まれ、
    //   命百から二十秒で0）：続きの段の間も、出丸の段と同じく命六割を切ったら本人を狙う六m 内の城方は二人まで・三割五分を切ったら一人まで（ほかは十二m 内の寄せ手へ）。?k1219mc=0 で前
    if (!K1219MC_OFF && F.dp?.on && rt.player?.u?.alive && !(F.capMT > rt.t)) {
      const P = rt.player.u;
      if (P.hp < (P.maxHp || 110) * 0.6) {
        F.capMT = rt.t + 0.5;
        const capN = P.hp < (P.maxHp || 110) * 0.35 ? 1 : 2, near = YAM_NEAR; near.length = 0;
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.name || u.fleeing || u.isStruct || u.target !== P || u.team === P.team) continue;
          const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < 6) near.push([d, u]);
        }
        if (near.length > capN) {
          near.sort((a, b) => a[0] - b[0]);
          for (let i = capN; i < near.length; i++) { const u = near[i][1], foe = rt.army.nearestEnemy(u, 12, (e) => !e.isPlayer && !e.isStruct && !e.fleeing); if (foe) { u.target = foe; u.playerMeleeUntil = 0; u.aiT = 0; } }
        }
        near.length = 0;
      }
    }
    // 12/12 09:25 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 461秒 honmaru ★★：松田康郷の手 十五人が攻めの下知のまま
    //   持ち場 (30,-119) で十九組重なり止まった＝刃の届かない的へ寄り続けた）：打って出る前の康郷の手は、誰も斬り合わず本人が三十m 外の間は
    //   持ち場で槍を揃えて待つ（hold・槍衾）。本人が二十八m 内に来れば攻めに戻す（数・刃はそのまま）。?k1212mu=0 で前
    if (!K1212MU_OFF && (F.step || 0) >= 4 && !F.ending && !F.kogoOut && F.kogo && !gone(F.kogo) && rt.player?.u && (F._kogoHoldI = (F._kogoHoldI || 0) - dt) <= 0) {
      F._kogoHoldI = 1;
      const g = F.kogo, pp = rt.player.u.pos, c = g.center(YAM_C0), dP = Math.hypot(c.x - pp.x, c.z - pp.z);
      let busy = false; for (const u of g.units) if (cnt(u) && !u.gone && (u.atk || u.swing)) { busy = true; break; }
      if ((g.order === 'attack' || g.order === 'assault') && !busy && dP > 30) { g._yamKgA = g._yamKgA || { x: g.anchor?.x ?? c.x, z: g.anchor?.z ?? c.z }; g.order = 'hold'; g.anchor = { x: g._yamKgA.x, z: g._yamKgA.z }; g.formation = 'yari'; for (const u of g.units) if (cnt(u) && !u.atk) { u.target = null; u.aiT = 0; } }
      else if (g.order === 'hold' && g._yamKgA && (dP < 28 || busy)) { g.order = 'attack'; g._yamKgA = null; }
    }
    // 12/05 21:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 544秒 honmaru ★★：本人が天守櫓の足もと (16,-113) で六十秒、二m 先の (18,-111) へ進めず。
    //   櫓の当たりの南の縁と俵の山の間が一m 余りの溝で、押されて入ると抜けられない）：俵は櫓の南の四m 先へ離し、本人の足が櫓の当たりの四角の内に入り
    //   四秒ほとんど動かなければ、近い空いた所へ出す（共通の solidEscape・櫓の当たりはそのまま）
    if ((F.step || 0) >= 4 && rt.army?.solidEscape && rt.player?.u?.alive && (F._yagT = (F._yagT || 0) - dt) <= 0) {
      F._yagT = 1;
      const pu = rt.player.u, dx = pu.pos.x - (KURUWA.hon.x - 9), dz = pu.pos.z - (KURUWA.hon.z - 9), c = Math.cos(0.2), sn = Math.sin(0.2);
      const inR = Math.abs(dx * c - dz * sn) < 3.5 - 0.1 && Math.abs(dx * sn + dz * c) < 3 - 0.1;   // 足が櫓の当たりの四角の内に入った時だけ（縁で斬り合って立つ者は動かさない）
      const st = F._yagSt;
      if (!inR) F._yagSt = null;
      else if (!st || Math.hypot(pu.pos.x - st.x, pu.pos.z - st.z) > 0.6) F._yagSt = { x: pu.pos.x, z: pu.pos.z, t: rt.t };
      else if (rt.t - st.t >= 4) { F._yagSt = null; rt.army.solidEscape(pu); }
    }
    // 12/05 21:45 UTC 同じ（act bot --mobile 描かず 417秒 honmaru ★★：出丸の鉄砲組十人が攻めの下知のまま天守櫓の西の角 (14,-112) に押し付けられ六組重なった＝
    //   櫓の向こうの的へ一直線に寄り、櫓の当たりに押し戻され続けた）：櫓の当たりの一m 内で八秒ほとんど動かず斬り合っていない兵は、櫓から外へ四m 離れた所へ歩かせる
    if ((F.step || 0) >= 4 && !F.ending && rt.army && (F._yagU = (F._yagU || 0) - dt) <= 0) {
      F._yagU = 1;
      const yx = KURUWA.hon.x - 9, yz = KURUWA.hon.z - 9, c = Math.cos(0.2), sn = Math.sin(0.2);
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.fleeing || u === rt.player?.u || u.isStruct || Math.abs(u.pos.x - yx) > 6 || Math.abs(u.pos.z - yz) > 6) { if (u._yagSt) u._yagSt = null; continue; }
        const dx = u.pos.x - yx, dz = u.pos.z - yz, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
        if (Math.abs(lx) > 3.5 + 1 || Math.abs(lz) > 3 + 1 || u.atk || u.swing) { u._yagSt = null; continue; }
        const st = u._yagSt;
        if (!st || Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 0.5) { u._yagSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - st.t < 8) continue;
        // 近い面の外向きへ四m（局所の向きを世界へ戻す）
        const ex = Math.abs(lx) / 3.5 > Math.abs(lz) / 3 ? Math.sign(lx) * 4 : 0, ez = ex ? 0 : Math.sign(lz) * 4;
        const tx = u.pos.x + ex * c + ez * sn, tz = u.pos.z - ex * sn + ez * c;
        if (rt.world?.walkable && !rt.world.walkable(tx, tz)) { u._yagSt = null; continue; }
        u.moveTo = { x: tx, z: tz }; u.target = null; u.aiT = 2.5; u._yagSt = null;
      }
    }
    // 12/20 01:40 UTC クラウド kaito2 山中城の一時間の持ち主（戦略家 bot --mobile 描かず 106秒 dai ★★・281秒 honmaru ★★：「北条の城兵 西の斜面 一・二」十七〜十九人が
    //   持ち場 (-75〜-100,166) から号令 move で出丸の斬り合い (-31,166) へ寄せられ、門の無い出丸の西の土塁 (x −62) に押し付いて二十組重なり止まった）：
    //   三の丸の脇の斜面の城兵は斬り合っていない間は持ち場で槍を構えて待つ（11/21・12/05 の「城方の塊は寄せない」の続き。数と刃はそのまま。?k1220ws=0 で前）
    if (!K1220WS_OFF && rt.army && (F._ywsT = (F._ywsT || 0) - dt) <= 0) {
      F._ywsT = 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || !g.units || !/^北条の城兵 (西|東)の斜面/.test(g.name || '')) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        if (!us.length) continue;
        // 12/24 14:35 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1423 一戦目 627秒 honmaru ★★「北条の城兵 西の斜面 一」十六人が hold・持ち場 (-61,173) の
        //   出丸の西の土塁の際で十八組重なった＝持ち場が土塁に掛かり、並びの外の兵が土塁の内の縁へ押し寄せられた）：斬り合っていない間、持ち場が出丸の西の土塁の際（x −68〜−56）なら
        //   出丸の内の芯（x −50）へ寄せる（数と刃はそのまま。?k1224wr=0 で前）
        if (g.order === 'hold' && !K1224WR_OFF && g.anchor && g.anchor.x > -68 && g.anchor.x < -56 && g.anchor.z > 150 && g.anchor.z < 205 && !us.some((u) => u.atk || u.swing) && rt.world?.walkable?.(-50, g.anchor.z) !== false) { g.anchor = { x: -50, z: g.anchor.z }; for (const u of us) { u.moveTo = null; u.aiT = 0; } continue; }
        if (g.order === 'hold') { if (!g._ywsHome && g.anchor && (g.anchor.x < -68 || g.anchor.x > 40)) g._ywsHome = { x: g.anchor.x, z: g.anchor.z }; continue; }
        if (us.some((u) => u.atk || u.swing)) continue;
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        let home = g._ywsHome;
        if (!home) { if (cx > -68 && cx < 40) home = { x: cx < 0 ? -84 : 60, z: Math.max(150, Math.min(185, cz)) }; else home = { x: cx, z: cz }; }
        if (rt.world?.walkable?.(home.x, home.z) === false) continue;
        g._ywsHome = home;
        g.order = 'hold'; g.anchor = { x: home.x, z: home.z }; g.dest = null; g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g._fjMoving = false;
        for (const u of us) { u.moveTo = null; if (!(u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3))) u.target = null; u.aiT = 0; }
      }
    }
    // 11/28 10:30 UTC クラウド 山中城の持ち主（K582 携帯の act bot 411秒）：本丸の段に、三の丸の脇の北条の城兵（西の斜面 二・六人）が攻めの下知のまま
    //   出丸の下（-40,184）へ迷い出て、四十八m 先の的に届かず一点に重なって止まった。本丸の段で本人とカメラから百二十m 外にいて、誰も斬り合わない城兵の組は
    //   十二秒ほとんど動かなければ、城へ退いた者として外す（本人の目の届かない所で重なったまま残さない。出丸の新手と同じ扱い）
    if (!F.ending && (F.step || 0) >= 3 && rt.army && rt.camera && rt.player?.u && (F._yamStrayT = (F._yamStrayT || 0) - dt) <= 0) {
      F._yamStrayT = 4;
      const me = rt.player.u.pos, cam = rt.camera.position;
      // 12/05 12:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 156秒 koguchi ★★「北条の城兵 堀の西 二」五人が move・行き先無のまま
      //   出丸の西 (-62,193) で八組重なり止まった）：城兵の外しを三の丸の大手の段（step 3）からも効かせる（百二十m 外・十二秒止まりだけ）
      for (const g of (F.step >= 3 ? rt.army.groups : [])) {
        if (g.team !== 1 || g.routed || g.order === 'hold' || !g.units || !/^北条の城兵/.test(g.name || '')) continue;
        const us = g.units.filter((u) => u.alive && !u.gone);
        if (!us.length || us.some((u) => u.atk || u.name || u.type === 'busho' || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 120 || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 120)) { g._yamStray = null; continue; }
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        const s = g._yamStray;
        if (!s || Math.hypot(cx - s.x, cz - s.z) > 1.5) { g._yamStray = { x: cx, z: cz, t: rt.t }; continue; }
        if (rt.t - s.t < 12) continue;
        for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
        g._yamStray = null;
      }
      // 11/28 10:40 UTC 同じ（K582 携帯の中学生 bot 341秒）：本丸の段に中村一氏の隊十人が道の下知のまま障子堀の北（21,65）で八組重なり、百四十五m 先の行き先へ進まなかった。
      //   本丸の段で、道の下知の味方の組が本人とカメラから七十m 外で十六秒ほとんど動かなければ、道の次の点へ組ごと送る（目の届かない所だけ。数と刃はそのまま）
      // 11/29 01:35 UTC クラウド 山中城の一時間の持ち主（K582 携帯の中学生 bot 381秒・段 koguchi）：中村一氏の隊十一人が道の下知のまま出丸の西（-49,181）で十四組重なり、百五十四m 先へ進まなかった。
      //   下の道の組の送りだけは三の丸の大手の段（step 3）から効かせる（城兵の外し・攻めの組の開きは本丸の段のまま）
      const W = rt.world;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.isTomo || g.order !== 'path' || !g.path || !(g.pathIdx < g.path.length) || !g.units || !W) { if (g) g._yamPathSt = null; continue; }
        const us = g.units.filter((u) => u.alive && !u.gone && u !== rt.player.u);
        if (!us.length) { g._yamPathSt = null; continue; }
        const near = us.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70 || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 70);
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        // 12/23 02:30 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 403秒 honmaru ★：田中吉政その人が道の下知のまま大手の外 (1,56) で、
        //   塀越しの道の点 (18,34) へ二十秒動かず・組から十八m 離れて一人（12/20 の 346秒 (-4,54) と同じ所）。組の真ん中を見る下の送りには掛からない）：
        //   組の真ん中から二十m 余り離れて十六秒半m も動かない者は、本人とカメラの七十m 外なら組の真ん中の歩ける所へ寄せる（?k1223st=0 で前）
        if (!K1223ST_OFF && us.length > 1) for (const u of us) {
          if (Math.hypot(u.pos.x - cx, u.pos.z - cz) < 20 || u.atk) { u._ystP = null; continue; }
          const sp = u._ystP;
          if (!sp || Math.hypot(u.pos.x - sp.x, u.pos.z - sp.z) > 0.5) { u._ystP = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
          if (rt.t - sp.t < 16 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70 || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 70) continue;
          const x = cx + (Math.random() - 0.5) * 3, z = cz + (Math.random() - 0.5) * 3;
          if (!W.walkable(x, z) || rt.army.wallBetween?.({ x: cx, z: cz }, -1, { x, z })) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u._ystP = null; u.mesh?.position.copy(u.pos);
        }
        // 11/29 03:30 UTC クラウド 山中城の一時間の持ち主（K582 携帯の歴史好き bot POSLOG 307〜322秒）：本丸の段の始めに中村・山内・一柳の隊（三十二人）が
        //   二の丸の口（16,-20）の六〜十六m 手前で口の点を目指したまま十秒余り動かず「敵が近いのに棒立ち」★★（本人は口の内 (12,-26)・七十m 内なので下の送りが効かない）。
        //   口の点そのものを目指すと先に着いた者が狭い口の中で止まり、後ろが詰まる→口（二の丸の口・本丸の口）の点の十m 内に来た組は、待たずに口の先の点へ向かわせる（歩いて抜ける。瞬きで飛ばさない）
        const q0 = g.path[g.pathIdx];
        if (q0 && g.pathIdx + 1 < g.path.length && [UP_ROUTE[4], UP_ROUTE[6]].some((r) => Math.hypot(r[0] - q0[0], r[1] - q0[1]) < 1) && Math.hypot(q0[0] - cx, q0[1] - cz) < 10) {
          g.pathIdx++; g._yamPathSt = null; for (const u of us) u.aiT = 0; continue;
        }
        if (us.some((u) => u.atk)) { g._yamPathSt = null; continue; }
        const s = g._yamPathSt;
        if (!s || Math.hypot(cx - s.x, cz - s.z) > 1.5) { g._yamPathSt = { x: cx, z: cz, t: rt.t }; continue; }
        if (rt.t - s.t < 16) continue;
        const q = g.path[g.pathIdx];
        // 11/28 11:05 UTC 同じ（K582 携帯の act bot）：田中吉政の騎馬が障子堀の北（7,56）で八m 先の道の点へ二十秒動かなかった。
        //   十二m 内の点で十六秒止まった組は、目の前でも点を一つ先へ送るだけ（歩いて次へ向かう。瞬きで飛ばさない）
        if (q && Math.hypot(q[0] - cx, q[1] - cz) < 12 && g.pathIdx + 1 < g.path.length) { g.pathIdx++; g._yamPathSt = null; continue; }
        if (near || !q || Math.hypot(q[0] - me.x, q[1] - me.z) < 70 || Math.hypot(q[0] - cam.x, q[1] - cam.z) < 70) continue;
        // 行き先に歩けない場所が混じる時は、隊を分断して道の点だけ進めない。
        let clear = true;
        for (let i = 0; i < us.length; i++) {
          if (!W.walkable(q[0] + ((i % 3) - 1) * 1.4, q[1] + Math.floor(i / 3) * 1.4)) { clear = false; break; }
        }
        if (!clear) continue;
        us.forEach((u, i) => {
          const x = q[0] + ((i % 3) - 1) * 1.4, z = q[1] + Math.floor(i / 3) * 1.4;
          u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos);
        });
        g.pathIdx++; g._yamPathSt = null;
      }
      // 11/28 10:45 UTC 同じ（K582 携帯の中学生 bot 587秒）：本丸の内（7,-110）で山内一豊の隊十一人が攻めの下知のまま、五m 先の的に誰も刃を当てられず十三組重なった。
      //   本丸の段で、攻めの味方の組が十六秒ほとんど動かず誰も斬り合っていなければ、組の真ん中から輪に開いて歩かせ、的を選び直させる（瞬きで飛ばさない）
      for (const g of (F.step >= 4 ? rt.army.groups : [])) {
        if (g.team !== 0 || g.isPlayerSquad || g.isTomo || g.order !== 'attack' || !g.units) { if (g) g._yamAtkSt = null; continue; }
        const us = g.units.filter((u) => u.alive && !u.gone && u !== rt.player.u);
        // 11/28 20:10 UTC クラウド 山中城の一時間の持ち主（K582 携帯の act bot 472秒）：本丸の段に、味方の足軽が障子堀の南の端（8,111）で
        //   堀の塀越しの的（16,84）へ攻めの下知のまま二十秒動かなかった（組が四人に満たず下の輪に開く直しに入らない）。
        //   本人とカメラから百二十m 外の三人までの攻めの組は、十六秒ほとんど動かなければ陣へ戻った者として外す（目の届かない所だけ・前の兵は減らさない）
        if (us.length && us.length < 4 && !us.some((u) => u.atk || u.swing || u.name || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 120 || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 120)) {
          let sx = 0, sz = 0; for (const u of us) { sx += u.pos.x; sz += u.pos.z; } sx /= us.length; sz /= us.length;
          const s0 = g._yamAtkSt;
          if (!s0 || Math.hypot(sx - s0.x, sz - s0.z) > 1.5) { g._yamAtkSt = { x: sx, z: sz, t: rt.t }; continue; }
          if (rt.t - s0.t >= 16) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } g._yamAtkSt = null; }
          continue;
        }
        // 近くに残った二、三人も、動けなければ持ち場を開き直す。
        if (us.length < 2 || us.some((u) => u.atk || u.swing)) { g._yamAtkSt = null; continue; }
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        const s = g._yamAtkSt;
        if (!s || Math.hypot(cx - s.x, cz - s.z) > 1.5) { g._yamAtkSt = { x: cx, z: cz, t: rt.t }; continue; }
        if (rt.t - s.t < 16) continue;
        // 11/28 11:10 UTC 同じ（K582 携帯の act bot 577秒）：堀秀政の隊二十五人が輪に開いた一秒後にまた二m 先の行き先へ戻り四十三組重なった。
        //   二度目も止まり、三十m 内に敵がいず本人から四十m 外なら、本人の後ろへ歩かせ、着いたら近くの敵を探す攻めへ（瞬きで飛ばさない）
        g._yamAtkN = (g._yamAtkN || 0) + 1;
        // 11/29 02:20 UTC クラウド 山中城の一時間の持ち主（K582 携帯の act bot 562秒）：本丸の段に、堀秀政の隊九人が二の丸の東の縁（35,-44）で
        //   十九m 先の塀越しの的へ攻めの下知のまま、輪に開いた後も六組重なった（三十m 内に敵がいるので下の「本人の後ろへ」に入らない）。
        //   二度目も止まり誰も斬り合わず本人から四十m 外なら、敵が近くても登り道（UP_ROUTE）の一番近い点の次から本丸の口へ歩かせ、着いたら攻めへ
        // 11/29 05:05 UTC クラウド 山中城の一時間の持ち主（K582・台帳 03:45 の未）：本人の四十m 内だと上の直しが効かず、act bot 406秒に
        //   堀秀政の隊十一人が二の丸の東の縁（32,-42）で塀越しの的へ攻めのまま六組重なった。二の丸の東の縁（x 26〜42・z -52〜-34）で
        //   十六秒止まった攻めの組は、本人との間合いに関わらず一度目から登り道へ回す（瞬きで飛ばさない）
        // 二の丸の東の縁は北側（28,-59）でも塀越しの敵へ寄れず重なる。
        const _niEast = cx > 26 && cx < 42 && cz > -64 && cz < -34;
        // 11/29 06:45 UTC 同じ（せっかち bot --mobile 476秒：中村一氏の隊十四人が二の丸の東の縁（36,-49）で攻めのまま二十一組重なった。三十m 内に敵がいないと上の決まりに入らなかった）：東の縁は敵の有無に関わらず登り道へ
        if (_niEast || (g._yamAtkN >= 2 && Math.hypot(cx - me.x, cz - me.z) > 40 && rt.army.foeNear?.(g, 30))) {
          let bi = 0, bd = Infinity;
          UP_ROUTE.forEach((q, i) => { const d = Math.hypot(q[0] - cx, q[1] - cz); if (d < bd) { bd = d; bi = i; } });
          if (bi + 1 < UP_ROUTE.length) {
            g.formation = 'column'; g.colW = 2; g.march = false; g.speed = 3;
            continuePath(g, UP_ROUTE.slice(bi + 1));
            g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 14; q.colW = undefined; q.formation = 'yari'; };
            g._yamAtkN = 0; g._yamAtkSt = null; continue;
          }
        }
        if (g._yamAtkN >= 2 && Math.hypot(cx - me.x, cz - me.z) > 40 && !rt.army.foeNear?.(g, 30)) {
          const yaw = rt.player.yaw || 0, bx = me.x - Math.sin(yaw) * 12, bz = me.z - Math.cos(yaw) * 12;
          const dx = W && W.walkable(bx, bz) ? bx : me.x, dz = W && W.walkable(bx, bz) ? bz : me.z;
          g.onArrive = null; g.order = 'move'; g.dest = { x: dx, z: dz }; g.speed = 3.2; g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 14; };
          g._yamAtkN = 0; g._yamAtkSt = null; continue;
        }
        us.forEach((u, i) => {
          const a = i * 2.4, r = 1.6 * Math.sqrt(i + 1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
          if (W && !W.walkable(x, z)) return;
          u.moveTo = { x, z }; u.target = null; u.aiT = 2.5;
        });
        g._yamAtkSt = null;
      }
    }
    // 11/22 クラウド 山中城の持ち主（K564）：mem=4 の描かずの数えで 30秒 272・90秒 219・270秒 281（上限205）。記憶の少ない携帯だけ遠い・見えない持ち場の味方の兵を外す
    if (!F.ending) takatoMemCap(rt, dt, { cap: 250, skip: (g) => g.team === 1 && !g.routed });   // 城方（これから斬り合う間宮・三の丸・二の丸）は崩れる前は減らさない
    //   まだ越える時（180〜270秒 241〜256：三の丸・二の丸の守りと松田の旗本が出る段）は、本人について道を行く味方の組（山内一豊の隊四十三人など）のうち
    //   カメラの後ろで本人から二十m 外の名の無い徒の者を外す（一組二十人は残す・見えている前の兵と斬り合う者は減らさない）
    // 11/28 クラウド 山中城の持ち主（K564・台帳 4241）：iPhone の Safari は記憶の量を返さず MEM_BUDGET.real が空のため、上の予算が一度も効かず
    //   描かずの速回しで三の丸の段の入り（140秒 307）・本丸の段の入り（210秒 323）に目安の300を越えた。携帯は記憶の予算が無ければ300を上限にする
    //   11/28 19:20 UTC 持ち主（K564）：上の takatoMemCap も予算が空だと一度も効かず、百三十〜二百五十m 後ろで待つ秀次の旗本二十八人・堀秀政の隊三十八人が
    //   残って 260〜305（山 340）だった。上限を250にし、takatoMemCap にも cap で渡す
    const _yamCap = MEM_BUDGET.real || 250;
    if (!F.ending && _yamTouch && rt.army && rt.camera && rt.player?.u && (F._yamCapT = (F._yamCapT || 0) - dt) <= 0) {
      F._yamCapT = 3;
      let over = -_yamCap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      if (over > 0) {
        const me = rt.player.u.pos, cam = rt.camera.position, fw = rt.camera.getWorldDirection(new THREE.Vector3());
        //   退くだけの城方（三の丸の守り・馬出しの隊の retreatOnly）は、本人から四十m 外で斬り合っていない者から先に奥へ消える（前で斬り合う兵は減らさない）
        for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (g.team !== 1 || !g.retreatOnly || !g.units) continue;
          for (const u of g.units) {
            if (over <= 0) break;
            if (!u.alive || u.gone || u.atk || u.name || u.type === 'busho' || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 40 || yamSeen(rt, u)) continue;
            try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
          }
        }
        for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (g.team !== 0 || g.isPlayerSquad || !g.units || !(g.order === 'path' || g.order === 'move')) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          for (let k = us.length - 1, n = us.length; k >= 0 && over > 0 && n > 20; k--) {
            const u = us[k], dx = u.pos.x - cam.x, dz = u.pos.z - cam.z;
            if (u.name || u.isSub || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.atk || (u.target && u.target.alive)) continue;
            if ((dx * fw.x + dz * fw.z) < -0.3 * Math.hypot(dx, dz) && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 20) { try { rt.army.despawn(u); over--; n--; } catch (e) { /* そのまま */ } }
          }
        }
        // 12/12 12:30 UTC クラウド 山中城の持ち主（重さ・全アカウント最優先）：携帯の真似（描かず）で大手の段の始め 60〜120秒に本物が 385〜412 人（上限250）・
        //   一コマの兵の更新 中央15〜21ms（段の前の三倍）。越えの多くは持ち場で待つ味方（秀次の後備え 十二組 約百二十人・一柳・山内・堀・中村の隊・旗本）で、上の行（path・move の組だけ）が効かなかった。
        //   カメラの後ろで本人から二十五m 外・斬り合わず狙いも無い後備え・木村の手の名の無い徒の者を、一度に三十人まで外す（一塊に四人は残す）。?k1212hc=0 で前
        if (!K1212HC_OFF) {
          let budget = 30;
          for (const g of rt.army.groups) {
            if (over <= 0 || budget <= 0) break;
            //   筋書きで後に出丸へ攻める隊（一柳・山内・堀・中村）は外さない（減らすと間宮の隊が本人に集まり、大手の段で二度倒れた）。攻めない後備え・木村の手だけ
            if (g.team !== 0 || g.isPlayerSquad || g.isTomo || !g.units || g.order !== 'hold' || !/後備え|^木村の手/.test(g.name || '')) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.some((u) => u.atk || (u.target && u.target.alive))) continue;
            const keep = 4;
            for (let k = us.length - 1, n = us.length; k >= 0 && over > 0 && budget > 0 && n > keep; k--) {
              const u = us[k], dx = u.pos.x - cam.x, dz = u.pos.z - cam.z;
              if (u.name || u.isSub || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho') continue;
              if ((dx * fw.x + dz * fw.z) < -0.3 * Math.hypot(dx, dz) && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 25) { try { rt.army.despawn(u); over--; n--; budget--; } catch (e) { /* そのまま */ } }
            }
          }
        }
        //   11/22 16:20 UTC 持ち主（K564 の残り：180秒 240・260秒 232）：三の丸の段に入る時、百m 外の斜面・堀の東・二の丸の脇で持ち場に立つだけの
        //   北条の城兵（五人ずつ六組）は崩れる前の城方として残っていた。本人とカメラから百m 外で、誰も斬り合わず狙いも無い組だけ三人まで減らす
        const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > 100 && Math.hypot(p.x - cam.x, p.z - cam.z) > 100;
        for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (g.team !== 1 || g.routed || g.order !== 'hold' || !g.units || !/^北条の城兵/.test(g.name || '')) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          if (us.length <= 3 || us.some((u) => u.atk || (u.target && u.target.alive) || !far(u.pos))) continue;
          for (let k = us.length - 1, n = us.length; k >= 0 && over > 0 && n > 3; k--) {
            const u = us[k];
            if (u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || yamSeen(rt, u)) continue;
            try { rt.army.despawn(u); over--; n--; } catch (e) { /* そのまま */ }
          }
        }
      }
    }
    // 南端の本陣の兵は移動や押し合いがこの後にも進むため、境界の八m内へ戻して場外への押し出しを防ぐ。
    { const L = YW_GROUND.moveLim - 8; for (let ui = 0, US = rt.army?.units || YAM_NONE; ui < US.length; ui++) { const u = US[ui]; if (!u.alive || u.gone || !u.pos || u.isPlayer) continue; const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z)); if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; } } }
    // 12/12 05:35 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 880秒・end 885秒）：落城の後、松田の旗本の逃げる鉄砲が本丸の北の柵の角
    //   (19,-121)↔(26,-121) を一息に七m 跳んで七十三回行き来した★★（北の奥へ退く向きが柵の角と櫓に当たり、共通の押し戻し solidEscape が置き直す）。
    //   落城の後に一コマで五m 越えて跳んだ城方の逃げる兵は、本丸で寄せ手に討たれた事にする（史実：城兵の多くが討死）。近くに寄せ手が無く本人から三十m 外なら落ち延びて消える
    if (F.ending && !rt.over && rt.army && rt.player?.u && !rt.flags?.k1212jump0) {
      const P = rt.player.u, US = rt.army.units;
      for (let ui = 0; ui < US.length; ui++) {
        const u = US[ui]; if (!u.alive || u.gone || u.team === P.team || u.isStruct || !u.pos) continue;
        const lx = u._yamJx, lz = u._yamJz; u._yamJx = u.pos.x; u._yamJz = u.pos.z;
        if (lx === undefined || Math.hypot(u.pos.x - lx, u.pos.z - lz) < 5) continue;
        // 12/12 14時 クラウド 山中城の持ち主（act bot 描かず 693秒 end ★「兵が一息で飛んだ」34回）：落城の後の逆寄せ（k780 取って返す新手）の弓が、逃げずに攻めの下知のまま
        //   本丸の内 (23,-95)↔(22,-89) を一息に六m 行き来した。逃げていない兵も、二度跳べばその場で立ち止まらせ（持ち場から射る）、四度跳べば上と同じく討たれた事にする
        if (!u.fleeing) { const n = (u._yamJn = (u._yamJn || 0) + 1); if (n < 2) continue; if (n < 4) { u.moveTo = null; u.target = null; u.aiT = 6; continue; } }
        let k = null, kd = 14;
        for (let qi = 0; qi < US.length; qi++) { const q = US[qi]; if (!q.alive || q.gone || q.team !== P.team || q.isStruct) continue; const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z); if (d < kd) { kd = d; k = q; } }
        if (k) rt.army.kill(u, k); else if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 30) rt.army.despawn(u); else { u.fleeing = false; u.moraleFleeDir = null; u.moveTo = null; u.target = null; u.aiT = 6; }   // 本人の近くでは消さず、置き直された所で立ち止まらせる（角へ戻って跳び直さない）
      }
      // 12/20 04:50 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0425 の 713秒 end ★★：落城の後の「取って返す新手」十七人（弓三）が
      //   攻めの下知のまま本丸の奥 (14,-114) で二十二組重なり止まった）：落城の後、誰も振らずに真ん中が十秒一・五m も動かない敵の攻めの組は、その場を持ち場に槍を揃えて構える（?k1220en=0 で前）
      if (!K1220EN_OFF) for (let gi = 0, GS = rt.army.groups; gi < GS.length; gi++) { const g = GS[gi];
        if (g.team === P.team || g.order !== 'attack' || !g.units || gone(g)) { if (g) g._yamEndSt = null; continue; }
        let cx = 0, cz = 0, n = 0, sw = false;
        for (const u of g.units) if (u.alive && !u.gone && !u.isStruct) { cx += u.pos.x; cz += u.pos.z; n++; if (u.atk || u.swing) sw = true; }
        if (n < 4 || sw) { g._yamEndSt = null; continue; }
        cx /= n; cz /= n;
        const s = g._yamEndSt;
        if (!s || Math.hypot(cx - s.x, cz - s.z) > 1.5) { g._yamEndSt = { x: cx, z: cz, t: rt.t }; continue; }
        if (rt.t - s.t < 10) continue;
        g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.formation = 'yari'; g.colW = undefined; g.width = 8; g.focus = null; g.dest = null; g.path = null; g.assault = null;
        for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
        g._yamEndSt = null;
      }
    }
    // 11/18 16:30 UTC 持ち主 クラウド（act bot 606秒の回・217秒）：障子堀の段で敵の新手九人が堀の北の岸（13,85）に攻めの下知のまま
    //   一点に重なって止まった（堀の中の本人へ岸から下りられない）。北の岸の十m 内で十二秒ほとんど動かない新手は、その場を持ち場に槍を揃えて待つ
    if (F.step === 2 && !F.ending) {
      for (let gi = 0, GS = rt.army?.groups || YAM_NONE; gi < GS.length; gi++) { const g = GS[gi];
        if (g.team !== 1 || g.name !== '新手' || g._shojiBank || gone(g) || g.order !== 'attack') continue;
        const c = g.center(YAM_C);
        if (!(c.x > SHOJI.x0 - 6 && c.x < SHOJI.x1 + 6 && c.z > SHOJI.z0 - 10 && c.z < SHOJI.z0 + 1)) { g._bankT = 0; continue; }
        g._bankT = yamMoved(g, '_bankAt', c) < 0.5 * dt ? (g._bankT || 0) + dt : 0;
        if (g._bankT > 12) { g._shojiBank = true; g.order = 'hold'; g.fixed = true; g.anchor = { x: c.x, z: Math.min(c.z, SHOJI.z0 - 6) }; g.formation = 'yari'; g.width = 14; }
      }
    }
    // 障子堀の岸で足止めした新手は、大手の段では持ち場を解いて戦いに戻す。
    if (F.step === 3 && !F.ending) {
      for (const g of rt.army?.groups || YAM_NONE) if (g._shojiBank && !gone(g)) {
        g._shojiBank = false; g.fixed = false; g.order = 'attack';
        for (const u of g.units) u.aiT = 0;
      }
    }
    // 退き口の殿（shoji の注）：出丸の土橋より東（x −8 より東）で、堀との間に本人の二十五m 内に敵の無いまま五秒たてば、行く手（堀の渡り口の方）十八m の藪から一度だけ打って出る。
    //   打ち込みは浅く（堀の縁の鉄砲と同じ）、本人が二十五m 北へ通り過ぎたか段が替われば退く
    //   11/19 01:10 UTC 持ち主 クラウド（中学生 bot 145秒：西寄りを歩くと x −8 の西で会わず印まで98m 何も無い三十秒）→出丸の南の外（z 158 より南）なら西寄りでも出る
    if (F.step === 2 && !F.ending && !F.roadDone && rt.army) {
      const pu = rt.player.u, p = pu.pos;
      // 12/23 18:50 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1840 POSLOG：出丸を出て土橋の上 (-12,178) を東へ息切れで歩く間も伏せが出ず、
      //   障子堀の段 101〜161秒「60秒 任務札が変わらず敵もいない」）→土橋の上（x −22 より東・z 171〜184）でも伏せを出す（?k1223rd=0 で前）
      const onRdBridge = !K1223RD_OFF && p.x > -22 && Math.abs(p.z - 177.5) < 6.5;
      if (p.z > SHOJI.z1 + 12 && p.z < 190 && (p.x > -8 || p.z < 158 || onRdBridge) && !rt.army.nearestEnemy(pu, 25, (o) => !o.fleeing && !o.isStruct)) F._roadT = (F._roadT || 0) + dt; else F._roadT = 0;
      if (F._roadT > 5) {
        const tx = CROSS_X - p.x, tz = SHOJI.z1 + 6 - p.z, L = Math.hypot(tx, tz) || 1, k = Math.min(18, L);
        const q = { x: p.x + tx / L * k + (tz / L) * 5, z: p.z + tz / L * k - (tx / L) * 5 };
        if (!inShoji(q.x, q.z, 4) && !SHOJI_DAI.some((d) => inShoji(q.x, q.z, 4, d)) && rt.world?.walkable?.(q.x, q.z) !== false) {
          F.roadDone = true;
          F.road = enemyGroup(rt, { faction: 'hojo', ...CK(8), name: '退き口の殿', anchor: q, facing: Math.atan2(-tx, -tz), order: 'attack', aggro: 14, width: 10, morale: 45, formation: 'line', fleeDir: { x: 0, z: -1 }, dmgMult: 0.35 },
            dress([{ type: 'gun', n: 3 }, { type: 'ashigaru', n: 5 }], HOJO));
          for (const u of F.road.units) if (u.type === 'gun') u.dmg *= 0.45;
          rt.say('中村一氏', '藪に伏せがおる！ 構えよ', 3);
        } else F._roadT = 0;
      }
    }
    if (F.road && !F.ending && !gone(F.road)) {
      const g = F.road, c = g.center(), p = rt.player.u.pos;
      // 12/05 11:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 154・170秒 倒れた×2：伏せが本人を畝の上 (1〜8,99〜105) まで追って九m から撃ち（受けた傷 退き口の殿44）、
      //   対岸の堀の縁の鉄砲と前後から挟んだ）：伏せは堀の手前の藪の者。本人が畝堀へ下りれば（堀の南の縁より北）追わずに退く
      if (F.step !== 2 || p.z < c.z - 25 || p.z < SHOJI.z1 + 2) { dropBehind(rt, g); F.road = null; }
    }
    // 出丸の西の畝堀では、後備えが塀越しの城兵を追うと岸で動けなくなる。
    // 戦っていない者が止まった時だけ、堀を横切らず南の土橋へ回す。
    if ((F.step === 2 || F.step === 3) && !F.ending && rt.world && (F._daiBankT = (F._daiBankT || 0) - dt) <= 0) {
      F._daiBankT = 4;
      for (const g of rt.army.groups) {
        // 12/05 05:50 UTC 持ち主 クラウド kaito2（act bot 151秒 koguchi ★★：中村一氏の隊十一人が path のまま同じ岸 (-35,188) に二十一組重なり止まった）→中村の隊も同じ手で土橋へ
        // 12/05 08:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 158秒 koguchi ★「堀秀政の手 西寄り 二」の足軽が attack のまま岸 (-29,196) で
        //   塀越しの「北条の城兵 堀の西 二」(-38,154) を二十秒追えず止まった）→堀秀政の手の攻めの組も同じ手で土橋へ
        if (g.team !== 0 || !(/^(秀次の後備え|堀秀政の手)/.test(g.name || '') && g.order === 'attack' || /^中村一氏の隊/.test(g.name || '') && (g.order === 'path' || g.order === 'attack'))) continue;
        for (const u of g.units) {
          // 12/05 10:10 UTC 持ち主 クラウド kaito2（08:45 の残り：shoji 160秒 ★「堀秀政の手 西 二」の足軽が北の畝堀の西の岸 (-27,152) で
          //   西の斜面の城兵（34m）へ寄れず止まった）→北の畝堀の西の岸（z 140〜169）で止まった者も同じ南の土橋へ
          if (!cnt(u) || u.gone || u.atk || u.swing || u.pos.x < -38 || u.pos.x > -26 || u.pos.z < 140 || u.pos.z > 210 || (u.pos.z > 169 && u.pos.z < 184)) { u._daiBankN = 0; continue; }
          const prev = u._daiBankP;
          u._daiBankN = prev && Math.hypot(u.pos.x - prev.x, u.pos.z - prev.z) < 1 ? (u._daiBankN || 0) + 1 : 0;
          if (prev) { prev.x = u.pos.x; prev.z = u.pos.z; } else u._daiBankP = { x: u.pos.x, z: u.pos.z };
          if (u._daiBankN >= 3 && rt.world.walkable(-32, 176)) {
            u.target = null; u.moveTo = { x: -32, z: 176 }; u.aiT = 8; u._daiBankN = 0;
          }
        }
      }
    }
    // 11/18 21:20 UTC 持ち主 クラウド kaito2（中学生 bot 461秒・障子堀の段：味方の新手十一人が出丸の西の外（-69,153）で攻めの下知のまま行き先43m へ進めず二十一組重なった。
    //   本人が百十m 内にいるので下げる見張りに掛からない）：三十m 内に敵の無いまま十二秒ほとんど動かない味方の新手は、その場で槍を揃えて横に開く（重なりを解く）
    // 12/05 12:45 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 246秒 honmaru ★★「堀秀政の手 西寄り 一」六人が attack のまま出丸の西 (-61,190) で十組重なった）：
    //   本丸の段（step 4）にも、堀秀政の手にも同じ開きを効かせる（三十m 内に敵の無いまま十二秒止まった組だけ）
    if (F.step >= 1 && F.step <= 4 && !F.ending) {
      for (let gi = 0, GS = rt.army?.groups || YAM_NONE; gi < GS.length; gi++) { const g = GS[gi];
        // 12/05 13:40 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 206秒 honmaru ★「蜂須賀の手 二」六人が attack のまま出丸の西 (-60,191) で四組重なった）：
        //   布陣の家ごとの塊（〇〇の手）はみな同じ開きを効かせる（堀秀政の手だけでなく）
        if (g.team !== 0 || !(g.name === '味方の新手' || /^[^ ]+の手( |$)/.test(g.name || '')) || g._idleSpread || gone(g) || g.order !== 'attack') continue;
        const c = g.center(YAM_C); let u0; for (let ui = 0, US = g.units; ui < US.length; ui++) { const u = US[ui]; if (cnt(u) && !u.gone) { u0 = u; break; } }
        if (!u0 || rt.army.nearestEnemy(u0, 30)) { g._spreadT = 0; continue; }
        g._spreadT = yamMoved(g, '_spreadAt', c) < 0.5 * dt ? (g._spreadT || 0) + dt : 0;
        if (g._spreadT > 12) { g._idleSpread = true; g.order = 'hold'; g.fixed = true; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari'; g.width = 12; for (const u of g.units) u.aiT = 0; }
      }
    }
    // 11/19 05:40 UTC 持ち主 クラウド kaito2（act bot 五戦の「止まり」：味方の新手十一〜十二人が道（path）の下知のまま堀の東（49,180）（32,173）（-10,121）で二十秒動かない・本人から六十m 余り外）：
    //   道を歩く味方の新手が本人の六十m 外で十五秒ほとんど動かなければ、陣へ下げる（目の届かない所で止まったまま残さない。出丸の内の新手と同じ）
    if (F.step >= 1 && F.step <= 4 && !F.ending) {
      const P = rt.player.u.pos;
      for (let gi = 0, GS = rt.army?.groups || YAM_NONE; gi < GS.length; gi++) { const g = GS[gi];
        if (g.team !== 0 || g.name !== '味方の新手' || gone(g) || g.order !== 'path') { if (g) g._pathIdleT = 0; continue; }
        const c = g.center(YAM_C);
        // 12/12 19:35 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 361秒 honmaru ★★「味方の新手」七人が道の下知のまま障子堀の南 (18,88) で八組重なり・遠くの本物）：
        //   重なった組の真ん中は押し合いで一コマに半m 近く揺れ、毎コマの速さで数えると止まりの時計が戻っていた→十五秒の間に始めの所から二m 出ないものを止まりに数える。?k1212pi=0 で前
        if (K1212PI_OFF) g._pathIdleT = yamMoved(g, '_pathIdleAt', c) < 0.4 * dt ? (g._pathIdleT || 0) + dt : 0;
        else { const a = g._pathIdleA; if (!a || Math.hypot(c.x - a.x, c.z - a.z) > 2) { g._pathIdleA = { x: c.x, z: c.z }; g._pathIdleT = 0; } else g._pathIdleT = (g._pathIdleT || 0) + dt; }
        if (g._pathIdleT > 15 && Math.hypot(c.x - P.x, c.z - P.z) > 60) { for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); }
      }
    }
    // 11/29 07:20 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 152秒・障子堀の段）：堀秀政その人が北の岸の道（z 89 は堀の法の上）から
    //   障子堀の升（36,94）へ滑り落ち、行き先（27,89）の手前で二十秒動かなかった。堀の箱から上げる直しは大手の段からしか効かなかった。
    //   障子堀の段でも、先手の者が堀の箱の北の半分で十六秒半m も動かず本人から十五m より遠ければ、北の岸の今の行き先へ上げる（武将も）
    if (F.step === 2 && !F.ending && rt.world) {
      F._pit2T = (F._pit2T || 0) + dt;
      if (F._pit2T >= 4) {
        F._pit2T = 0;
        const W = rt.world, P = rt.player.u.pos;
        for (const g of [F.ichi, F.naka, F.yama, F.hori]) {
          if (!g || gone(g)) continue;
          for (const u of g.units) {
            if (!cnt(u) || u.gone || u === rt.player.u) continue;
            const inN = u.pos.x > SHOJI.x0 && u.pos.x < SHOJI.x1 && u.pos.z > SHOJI.z0 - 1 && u.pos.z < (SHOJI.z0 + SHOJI.z1) / 2;
            const lp = u._pit2P; u._pit2P = { x: u.pos.x, z: u.pos.z };
            const still = lp && Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 0.5;
            u._pit2N = inN && still && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 15 ? (u._pit2N || 0) + 1 : 0;
            if (u._pit2N < 4) continue;
            u._pit2N = 0;
            const tp = g.path && g.path[Math.min(g.pathIdx ?? 0, g.path.length - 1)];
            let x = tp && tp[1] < SHOJI.z0 ? tp[0] + (Math.random() - 0.5) * 2 : u.pos.x, z = SHOJI.z0 - 2 - Math.random() * 1.5;
            for (let k = 0; k < 14 && !W.walkable(x, z); k++) x += (CROSS_X - x) * 0.25;
            if (W.walkable(x, z)) { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos); }
          }
        }
      }
    }
    // 11/18 クラウド kaito2（act bot 361秒）：味方の新手十一人が大手の外（20,84）で道の次の点（22m 先）へ進めず、一点に三十六組重なって本丸の段の間ずっと止まった。
    //   道を歩く寄せ手が十六秒ほとんど動かず、近くに敵もいない時は、次の点が塀越しなら、塀越しでない先の点へ送る（塀は抜けない。前へ進めない時は何もしない）
    if ((F.step === 3 || F.step === 4) && !F.ending && rt.army?.wallBetween && rt.world) {
      F._jamT = (F._jamT || 0) + dt;
      if (F._jamT >= 4) {
        F._jamT = 0;
        const W = rt.world, at = (q) => ({ x: q[0], y: W.heightAt(q[0], q[1]), z: q[1] });
        // 11/22 07:30 UTC クラウド山中城の持ち主（act bot 167秒・大手の段）：攻めの下知の味方の侍が障子堀の升（13,103）で、
        //   行き先（19,86）との間の塀に押し付いて二十秒動かなかった（道の下知の隊だけを堀から上げていた）。
        //   道でない下知の味方も、堀の箱の中で十六秒半m も動かず本人から十五m より遠ければ、北の岸の同じ x へ上げる
        { const P = rt.player.u.pos;
          for (const g of rt.army.groups || []) {
            if (!g || g.team !== 0 || g.order === 'path' || gone(g)) continue;
            for (const u of g.units) {
              if (!cnt(u) || u.gone || u === rt.player.u) continue;
              const inBox = u.pos.x > SHOJI.x0 && u.pos.x < SHOJI.x1 && u.pos.z > SHOJI.z0 - 1 && u.pos.z < SHOJI.z1;
              const lp = u._pitP2; u._pitP2 = { x: u.pos.x, z: u.pos.z };
              // 12/05 11:40 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず ★×2：堀秀政の手の足軽が馬出しの北条の隊を塀越しに追い、障子堀の升 (18,96)(-12,106) で
              //   二十秒止まった。一人は塀に押されて毎秒半m 揺れ、四秒半m の「止まり」に数えられなかった）：十二秒で二m 半も進まない者も止まりに数え、十二秒で上げる
              u._pitK2 = ((u._pitK2 || 0) + 1) % 3;
              if (u._pitK2 === 0 || !u._pitP6) { const lp3 = u._pitP6; u._pitSlow = !!lp3 && inBox && Math.hypot(u.pos.x - lp3.x, u.pos.z - lp3.z) < 2.5; u._pitP6 = { x: u.pos.x, z: u.pos.z }; }
              const still = lp && Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 0.5 || u._pitSlow;
              // 11/28 18:05 UTC クラウド 山中城の一時間の持ち主（act bot 458秒の383秒・本丸の段）：田中吉政の隊の者が障子堀の東の端（50,103）で
              //   塀越しの行き先（18,18）のまま二十秒。塀に押されて揺れると「止まり」に数えず、東の端の北の岸は歩けず上げられなかった。
              //   本丸の段で本人から四十m より遠く堀の箱に居る者は、止まりでなくても数え、北の岸の歩ける所を大手の渡り（x13）の方へ探して上げる
              const late = F.step === 4 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 40;
              u._pitN2 = inBox && (still || late) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 15 ? (u._pitN2 || 0) + 1 : 0;
              if (u._pitN2 >= 3) {
                u._pitN2 = 0;
                let x = u.pos.x + (Math.random() - 0.5) * 2; const z = SHOJI.z0 - 2 - Math.random() * 1.5;
                for (let k = 0; k < 14 && !W.walkable(x, z); k++) x += (13 - x) * 0.25;
                if (W.walkable(x, z)) { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos); }
              }
            }
          } }
        for (const g of F.toyo || []) {
          // 下の「口で斬り合いに替えた」隊は、まわり二十m に敵が居なくなったら残りの道へ戻す
          if (g && g._jamRest && g.order !== 'attack') { g._jamRest = null; g._jamArrive = null; }   // ほかの下知（本丸へ掛かれ等）が来たら戻し先は捨てる
          if (g && !gone(g) && g._jamRest && g.order === 'attack') {
            const u1 = g.units.find((u) => cnt(u) && !u.gone);
            if (u1 && !rt.army.nearestEnemy(u1, 20)) { const rest = g._jamRest, arr = g._jamArrive; g._jamRest = null; g._jamArrive = null; continuePath(g, rest); g.onArrive = arr; }
            continue;
          }
          // 11/18 タ四：号令は道なのに行き先が無い隊（田中吉政の隊が出口（-4,53）で二十三人重なり・act bot 366秒）は、十二秒見て、近い登り道の点から本丸の口までの道を引き直す
          if (g && !gone(g) && g.order === 'path' && F.step === 4 && !(g.path && g.pathIdx < g.path.length)) {
            g._noDestN = (g._noDestN || 0) + 1;
            if (g._noDestN >= 3) {
              g._noDestN = 0;
              // 12/05 06:20 UTC 持ち主 クラウド kaito2（描かずの探り：中村一氏・田中吉政の隊の頭が本丸の口（22,-80）に着いて道が尽きると、
              //   ここが隊の真ん中（後ろの列がまだ三の丸 z 25〜60）から道を引き直し、着いた頭を坂の下 (19,28) へ百m 戻していた）：
              //   頭が本丸の口の二十五m 内に居れば、着いたのと同じく口の手前で掛からせる（後ろの列は掛かる隊の持ち場へ寄る）
              const head = g.units.find((u) => cnt(u) && !u.gone && Math.hypot(u.pos.x - 23, u.pos.z + 77) < 25);
              if (head) { g.order = 'attack'; g.seekRange = 20; g.anchor = honAnchor(F); g._jamN = 0; continue; }
              const c = g.center(); let bi = 0, bd = Infinity;
              UP_ROUTE.slice(0, 8).forEach((q, i) => { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < bd) { bd = d; bi = i; } });
              g.path = [[c.x, c.z]]; g.pathIdx = 1; g.formation = 'column'; g.colW = 2; g.march = false;
              continuePath(g, UP_ROUTE.slice(bi, 8));
            }
            continue;
          }
          if (g) g._noDestN = 0;
          if (gone(g) || g.order !== 'path' || !g.path || !(g.pathIdx < g.path.length)) { if (g) g._jamN = 0; continue; }
          // 11/18 17:30 UTC 持ち主 クラウド kaito2（act bot 478秒・大手の段）：堀秀政の隊の足軽一人が隊から離れ、障子堀の北の岸（行き先 15,89）で塀越しに二十秒動かなかった。
          //   隊の真ん中から十四m より離れ、十六秒で半m も動かず、本人から四十五m より遠い者は、堀の中で遅れたと見て消す（隊は先へ進む）
          { const gc = g.center(), P = rt.player.u.pos;
            for (const u of g.units) {
              if (!cnt(u) || u.gone) continue;
              // 11/28 16:10 UTC クラウド 山中城の一時間の持ち主（歴史好き bot 211秒・大手の段 ★★★三回）：中村一氏その人が障子堀の升（18,96）に落ち、
              //   行き先（16,90）の六m 手前で二十秒動かなかった。武将は消さないが、下の「北の岸へ上げる」は武将にも効かせる
              const lord = u.type === 'busho';
              // 隊が進んでも名のある者だけ馬出しの柵に残る時は、見通せる道の折れへ歩き直す。
              if (F.step === 3 && F.sub === 'back' && u.name && u.moveTo && !u.atk && !u.swing) {
                const mark = u._oteNamedStall;
                const d = Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z);
                if (!mark || Math.hypot(u.pos.x - mark.x, u.pos.z - mark.z) > 2 && d < mark.d - 1) {
                  u._oteNamedStall = { x: u.pos.x, z: u.pos.z, d, t: rt.t };
                } else if (rt.t - mark.t >= 12) {
                  let best = null, bd = Infinity;
                  for (const q of F.oteRoute || []) {
                    const target = at(q), dist = Math.hypot(target.x - u.pos.x, target.z - u.pos.z);
                    if (dist > 2 && dist < bd && W.walkable(target.x, target.z) && !rt.army.wallBetween(u.pos, -1, target)) { best = target; bd = dist; }
                  }
                  if (best) { u.moveTo = { x: best.x, z: best.z }; u.target = null; u.aiT = 3; }
                  u._oteNamedStall = null;
                }
              } else u._oteNamedStall = null;
              const lp = u._strayP; u._strayP = { x: u.pos.x, z: u.pos.z };
              const still = lp && Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 0.5;
              // 11/18 17:40 UTC：障子堀の畝の升（36,103）で行き先の二m 手前に二十秒止まった堀の隊の足軽（283秒）も、本人が堀を渡り終えて三十m より遠ければ同じに扱う
              const inPit = u.pos.x > SHOJI.x0 && u.pos.x < SHOJI.x1 && u.pos.z > SHOJI.z0 && u.pos.z < SHOJI.z1 && P.z < SHOJI.z0 - 2;
              // 11/19 06:55 UTC 持ち主 クラウド kaito2（act bot 280秒・大手の段）：堀秀政の隊の足軽一人が障子堀の北の岸（13,93）で行き先（13,89）との間の柵に押し付いて二十秒。
              //   隊の真ん中との間に柵があり、本人から二十五m より遠ければ、柵の外に取り残されたと見て同じに扱う
              const fenced = Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 25 && rt.army.wallBetween?.(u.pos, -1, gc);
              u._strayN = still && (Math.hypot(u.pos.x - gc.x, u.pos.z - gc.z) > 14 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 45 || inPit && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 30 || fenced) ? (u._strayN || 0) + 1 : 0;
              if (u._strayN >= 4 && !lord) { rt.army.despawn(u); continue; }
              // 11/21 21:10 UTC クラウド山中城の持ち主（章の通しの act bot 229秒・大手の段）：山内一豊の隊の足軽二人が障子堀の縦の畝の上（10,96〜98）で
              //   行き先（10,89）の七m 手前から二十秒動かず（十九回）。本人が堀の三十m 内にいる時は上の消しが効かない。堀の箱の中で十六秒止まり、
              //   本人から十五m より遠い者は、北の岸の今の行き先へ上げる（塀越しや歩けない所なら何もしない）
              const inBox = u.pos.x > SHOJI.x0 && u.pos.x < SHOJI.x1 && u.pos.z > SHOJI.z0 - 1 && u.pos.z < SHOJI.z1;
              u._pitN = still && inBox && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 15 ? (u._pitN || 0) + 1 : 0;
              if (u._pitN >= 4) {
                u._pitN = 0;
                const tp = g.path[g.pathIdx], W9 = rt.world;
                if (tp && tp[1] < SHOJI.z0 && W9.walkable(tp[0], tp[1])) {
                  const x = tp[0] + (Math.random() - 0.5) * 2, z = tp[1] - Math.random() * 1.5;
                  if (W9.walkable(x, z)) { u.pos.x = x; u.pos.z = z; u.pos.y = W9.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos); }
                }
              }
            } }
          const c = g.center(), o = g._jamC; g._jamC = { x: c.x, z: c.z };
          if (!o || Math.hypot(c.x - o.x, c.z - o.z) > 0.8) { g._jamN = 0; g._jamK = 0; continue; }
          const u0 = g.units.find((u) => cnt(u) && !u.gone);
          // 11/18 クラウド kaito2（act bot 391秒）：山内一豊の隊が二の丸の口（17,-24）で守りと向き合ったまま道の下知で十六組重なり止まった。
          //   敵が十二m 内で十六秒動けない隊は、道を置いて斬り合う（片付いたら上で残りの道へ戻る）
          if (u0 && rt.army.nearestEnemy(u0, 12)) {
            if (++g._jamN >= 4) { g._jamN = 0; g._jamRest = g.path.slice(g.pathIdx).map((q) => q.slice()); g._jamArrive = g.onArrive; g.onArrive = null; g.order = 'attack'; g.seekRange = 16; g.anchor = { x: c.x, z: c.z }; for (const u of g.units) u.aiT = 0; }
            continue;
          }
          if (!u0) { g._jamN = 0; continue; }
          if (++g._jamN < 4) continue;
          g._jamN = 0;
          // 11/18 クラウド kaito2（act bot 476秒）：出丸の柵の北の外（-37,191）に回った新手五人が、柵と畝堀に挟まれて道を進めず重なり続けた。
          //   本人から百m 余り後ろで三度（四十八秒）止まった新手は、陣へ下げる（本人の目の届かない所で重なったまま残さない）
          if (g.name === '味方の新手' && (g._jamTot = (g._jamTot || 0) + 1) >= 3 && Math.hypot(c.x - rt.player.u.pos.x, c.z - rt.player.u.pos.z) > 110) { for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); continue; }
          const me = { x: c.x, y: W.heightAt(c.x, c.z), z: c.z };
          // 11/18 クラウドヘ五（act bot 541秒）：道の終わりの二m手前で新手七人が止まり、番号が進まないまま重なった。終わりの点が近い時は着いたと見て、着いた時の下知（寄せて攻める）へ切り替える
          if (g.pathIdx >= g.path.length - 1 && Math.hypot(c.x - g.path[g.path.length - 1][0], c.z - g.path[g.path.length - 1][1]) < 6 && g.onArrive) { g.pathIdx = g.path.length; g.onArrive(g); for (const u of g.units) u.aiT = 0; continue; }
          // 11/19 04:35 UTC 持ち主 クラウド kaito2（中学生 bot 511秒・本丸の段）：一柳直盛の隊九人が道の途中の点の一m 内（20,-21）で番号が進まず五組重なった。
          //   今の点の二m半内で十六秒止まった隊は、次の点へ送る（終わりの点で着いた時の下知が無ければ、その場で槍を揃えて止まる）
          { const cur = g.path[g.pathIdx];
            if (cur && Math.hypot(c.x - cur[0], c.z - cur[1]) < 2.5) {
              g.pathIdx++;
              if (g.pathIdx >= g.path.length) { if (g.onArrive) g.onArrive(g); else { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari'; g.width = 8; } }
              for (const u of g.units) u.aiT = 0;
              continue;
            } }
          // 11/18 タ四：塀越しでも無いのに止まる隊（田中吉政の隊が出口（-4,53）で十組重なり二分動かず・act bot）は、残りの道で列を組み直す（持ち場と足並み待ちを捨てる）。三度目の止まりから、二度に一度
          if (!rt.army.wallBetween(me, -1, at(g.path[g.pathIdx]))) { g._jamK = (g._jamK || 0) + 1; if (g._jamK % 2 === 0) { const rest = g.path.slice(g.pathIdx).map((q) => q.slice()); g.path = [[c.x, c.z]]; g.pathIdx = 1; continuePath(g, rest); } continue; }
          for (let j = g.pathIdx + 1; j < Math.min(g.path.length, g.pathIdx + 4); j++) if (!rt.army.wallBetween(me, -1, at(g.path[j]))) { g.pathIdx = j; for (const u of g.units) u.aiT = 0; break; }
        }
        // 11/18 夜50-12（act bot 511秒）：出丸の西の外（-63,175）に残った味方の新手十一人が、攻めの下知のまま行き先も敵も無く十六組重なり、本丸の段まで止まった。
        //   道を歩かない味方の新手が、本人から百十m 余り後ろで、三十m 内に敵の無いまま十六秒いれば陣へ下げる（上の道の詰まりと同じ扱い）
        for (const g of rt.army.groups || []) {
          // 11/19 02:20 UTC 持ち主 クラウド kaito2（act bot 281秒・本丸の段）：出丸の西（-62,175）の味方の新手十一人が道の下知のまま遠い作り（qualityAbstract）で八組重なった。
          //   本丸の段では、本人から百五十m 余り後ろの新手は道の途中でも陣へ下げる（城の内を登る本人の目には入らない）
          //   大手の段でも、出丸の内に残った（z 150 より南）百十m 余り後ろの新手は下げる（act bot 261秒 (-62,176) 十人・十一組）
          if (F.step >= 3 && g && g.team === 0 && g.name === '味方の新手' && !gone(g)) {
            const P = rt.player.u.pos;
            for (const u of g.units) if (cnt(u) && !u.gone && (F.step >= 4 ? Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 150 : u.pos.z > 150 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 110)) rt.army.despawn(u);
            if (gone(g)) { const i = F.toyo.indexOf(g); if (i >= 0) F.toyo.splice(i, 1); continue; }
          }
          if (!g || g.team !== 0 || g.name !== '味方の新手' || (g.order === 'path' && g.path && g.pathIdx < g.path.length) || gone(g)) continue;   // 道の終わった新手も（11/18 夜50-12：出丸の西 (-62,176) で道の下知のまま行き先無く二十五組重なった・521秒）
          const c = g.center(), u0 = g.units.find((u) => cnt(u) && !u.gone);
          // 11/18 18:10 UTC 持ち主 クラウド（act bot 401秒・大手の段）：組の半ばが先へ進み真ん中が本人の百十m 内に入ると、出丸の西（-62,176）に残った十二人が二十一組重なったまま下がらなかった。
          //   真ん中が近くても、本人から百十m 余り後ろで八秒ほとんど動かず三十m 内に敵の無い者は一人ずつ陣へ下げる
          if (u0 && Math.hypot(c.x - rt.player.u.pos.x, c.z - rt.player.u.pos.z) <= 110) {
            const P = rt.player.u.pos;
            for (const u of g.units) {
              if (!cnt(u) || u.gone || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) <= 110) { if (u) u._farIdleN = 0; continue; }
              const lp = u._farIdleP;
              u._farIdleN = lp && Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 0.8 && !rt.army.nearestEnemy(u, 30) ? (u._farIdleN || 0) + 1 : 0;
              if (lp) { lp.x = u.pos.x; lp.z = u.pos.z; }
              else u._farIdleP = { x: u.pos.x, z: u.pos.z };
              if (u._farIdleN >= 2 && !yamSeen(rt, u)) rt.army.despawn(u);
            }
          }
          if (!u0 || Math.hypot(c.x - rt.player.u.pos.x, c.z - rt.player.u.pos.z) <= 110 || rt.army.nearestEnemy(u0, 30)) { g._idleFarN = 0; continue; }
          //   11/18 16:35 UTC 持ち主 クラウド（act bot 334秒の回・162秒）：馬出しの段の初めに出丸の西（-62,176）で九人が八組重なった＝十六秒待つ間に見張りに掛かる。八秒で下げる
          if ((g._idleFarN = (g._idleFarN || 0) + 1) >= 2) { for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); const i = F.toyo.indexOf(g); if (i >= 0) F.toyo.splice(i, 1); }
        }
      }
    }
    // 竹束の後ろの鉄砲組（K355）：出丸を落とした後、本人から七十m 離れたら陣へ下げる（目の届かない所で消す）
    if (F.sasae && F.step >= 2 && !gone(F.sasae)) {
      const c = F.sasae.center(), P = rt.player.u.pos;
      if (Math.hypot(c.x - P.x, c.z - P.z) > 70) { for (const u of F.sasae.units) if (u.alive && !u.gone) rt.army.despawn(u); F.sasae = null; }
    }
    // 11/18 08:40 UTC 持ち主 クラウド kaito2（act bot 695秒・終わりの後）：落ちる康郷の手の足軽が、寄せ手の詰まった本丸の口（24,-86）で
    //   押し出しに挟まれ（24,-83）⇔（23,-89）を六m 跳び続けた（十一回）。口の十m 内に八秒留まったら、寄せ手の中を抜けて落ちたと見て消す
    //   11/18 16:10 UTC 持ち主 クラウド（act bot 606秒の回・終わりの後 628秒）：組の真ん中は先へ抜けた康郷に引かれて口の十m 外になり、
    //   残った足軽一人が（22,-86）⇔（24,-92）を跳び続けた（二十一回）。真ん中でなく一人ずつ、口の十m 内に八秒留まった者を消す
    // 11/19 02:55 UTC 持ち主 クラウド kaito2（act bot 0239）：落城の後、脱出の下知の前に退き（retreat）に替わった康郷の手の足軽が（23,-89）⇔（24,-83）を跳んだ。終わりの後も同じく数える
    if ((F.kogoOut || F.ending) && F.kogo && !gone(F.kogo)) {
      for (const u of F.kogo.units) {
        if (!u.alive || u.gone) continue;
        //   11/18 17:10 UTC 持ち主 クラウド kaito2（act bot 583秒・終わりの後 597秒）：（22,-89）⇔（22,-96）を跳び続けた（二十八回）。-96 は口の十m の外で数えが毎回零に戻った
        //   → 口から十四m 内で数え、外へ出ても零に戻さず減らすだけにする
        u._kogoMouthT = Math.hypot(u.pos.x - 24, u.pos.z + 86) < 14 ? (u._kogoMouthT || 0) + dt : Math.max(0, (u._kogoMouthT || 0) - dt * 0.5);
        if (u._kogoMouthT > 8) rt.army.despawn(u);
      }
    }
    // 12/19 21:50 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 2141 の678秒 ★★：落城の退き（retreat）に替わった松田康郷の手 十三人が、
    //   脱出の下知（kogoOut）の前に逃げの向き（北）の本丸の奥の崖際 (34,-128) に九組重なって止まった＝台帳 19:25 の【未】②）：
    //   脱出の下知の前に退きになった康郷の手は、ほとんど動かず六秒経った者から北の崖を落ち延びた事にして消す（物見「北の崖から落ちていきます」・数えは一秒ごと）。?k1219kg=0 で前
    // 12/19 22:50 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 2233-2 の456〜545秒・2238-2 の316〜350秒：本丸の段の始めに、持ち場で構える
    //   松田康長の旗本 三十八人と康長が、打って出る前（honGo の前）なのに行き先 (10,65)→(15,35) の move に替わって本丸を降り、二の丸の下 (21,-28) で
    //   登る本人を囲み命百→十・2242-2 の366秒 ★★：脱出の下知の前の松田康郷の手 二十一人が、行き先に着いたまま move の下知で本丸の奥 (33,-117) に三十組重なった）：
    //   どこかの共通の寄せが筋書きの持ち場の組に move を書いた。打って出る前の旗本・脱出の前の康郷の手が move なら、一秒ごとに本丸の持ち場の構え（hold）へ戻す（?k1219hk=0 で前）
    if (!K1219HK_OFF && F.step === 4 && (F._hkT = (F._hkT || 0) - dt) <= 0) {
      F._hkT = 1;
      const fix = (g, a0) => { if (!g || gone(g) || !a0 || g.order !== 'move') return; g.order = 'hold'; g.dest = null; g.onArrive = null; g.path = null; g.anchor = { x: a0.x, z: a0.z }; g.fixed = true; };
      if (!F.honGo && !F.honOut && F.honB === F.hon) fix(F.hon, F.honA0);
      if (!F.kogoOut && F.kogo && F.kogo.order !== 'retreat' && !F.kogo.routed) fix(F.kogo, F.kogoA0);
    }
    if (!K1219KG_OFF && !F.kogoOut && F.kogo && !gone(F.kogo) && (F.kogo.order === 'retreat' || F.kogo.routed) && (F._kgStT = (F._kgStT || 0) - dt) <= 0) {
      F._kgStT = 1;
      for (const u of F.kogo.units) {
        if (!u.alive || u.gone) continue;
        const o = u._kgSt;
        if (!o || Math.hypot(u.pos.x - o.x, u.pos.z - o.z) > 1.5) { u._kgSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - o.t >= 6) rt.army.despawn(u);
      }
    }
    // 11/18 クラウド：広い戦場（wide_field）が布陣の表の「二の丸 北条氏勝」から、二人目の北条氏勝（討てない将）を二の丸に立て、act bot が斬っても傷がつかなかった。
    //   氏勝は出丸の戦の前に城を落ちている（shoshou.js）。二の丸の備は名の無い守りにする
    if (!F.wideUji && F.wide?.rows) { F.wideUji = true; for (const r of F.wide.rows) if (r.leaders?.includes('北条氏勝')) { r.leaders = r.leaders.filter((n) => n !== '北条氏勝'); r.name = '二の丸の備'; } }
    // 11/18 09:20 UTC 持ち主 クラウド kaito2（act bot 526秒：本丸の段で広い戦場の「二の丸の備」八人が attack のまま二の丸の口（16,-25）へ打って出て、
    //   本人の命を二十六秒で百→六十四へ削り、本人は三の丸（17,3）まで退いて手当てし本丸の段が二百秒に延びた）：
    //   城の内の北条の備は二の丸の守りと同じく、持ち場で迎え撃つ城兵（共通の寄せから外し、打ち込みも二の丸の守りと同じ五割五分）
    if (F.wide?.rows) for (const r of F.wide.rows) {
      const g = r.g;
      // 12/05 04:30 UTC 持ち主 クラウド kaito2（act bot 描かず 306秒 koguchi ★★ 三回「行き先があるのに二十秒動かない兵」：
      //   秀次の後備え 西寄りの足軽が attack のまま障子堀の縁の守りと堀を挟んで十四m で止まった）：本陣の後ろの後備えは秀次の旗本の控え。
      //   持ち場（本陣の後ろ）に据え、堀の縁まで寄せない（先手の六隊と堀・田中の隊はそのまま攻める）
      // 12/05 05:45 UTC 持ち主 クラウド kaito2（act bot 描かず 246秒 koguchi ★★「木村の手 二」六人が attack のまま堀の手前 (20,88) に十組重なり止まった）：
      //   坂の東の端 (196,206) の木村の手は、本人の道を百八十m 横切って障子堀の縁へ寄り、堀を越えられず詰まった。東の端の手も後備えと同じく坂の持ち場で構える
      if (g && g.team === 0 && !g._yamaRsv && !gone(g) && /後備え|^木村の手/.test(r.name || g.name || '')) {
        g._yamaRsv = true; const c = g.center();
        g.stay = false; g.fixed = true; g.historicalOrders = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 8; g.seekRange = 10;
        continue;
      }
      if (!g || g.team !== 1 || g._yamaHold || gone(g)) continue;
      g._yamaHold = true;
      const c = g.center();
      //   置き場の備（_far・stay）のままだと共通の engageNear が十八m 内の敵で攻めへ戻す（09:30 の流しでも attack のまま）。stay を外し、持ち場に据える（fixed）
      g.stay = false; g.fixed = true; g.garrison = true; g.historicalOrders = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 10; g.seekRange = 14;
      g.dmgMult = (g.dmgMult ?? 1) * 0.55;
    }
    // 11/14 K306（漫画くらい濃く）：前夜の場面。三月二十九日の夜明けに秀次の七万が箱根の坂へ並び、城の曲輪には北条の松明（史実の朝駆け）。
    //   夜明け前の陣中の篝火と声から始め、十六秒で朝へ移ろう。兵も札も足さない
    if (!F.zenyaSet && !F.ending) {
      F.zenyaSet = true;
      ZENYA.install(rt, {
        around: [[-5, 3], [5, 5], [0, 9]],
        fires: [[-46, 176], [-30, 182], [10, 52], [25, -96]],
        lines: [[0.5, '組頭', '夜明けに出丸へ掛かるぞ。間宮の鉄砲は手強いと聞く', 3.5],
          [5.5, '中村一氏', '曲輪じゅうに松明が見える。北条も寝ておらぬ', 3.5],
          [10.5, '足軽', '障子堀とやら、落ちたら上がれんらしいだがや', 3.2]],
        dawnAt: 16 });
    }
    // 「plain」でも共通の地表の靄は昼まで残る。山中は初めの朝霧だけにし、九十秒で消す。
    if (rt.world?.def) rt.world.def.groundMistScale = Math.max(0, 1 - rt.t / 90);
    if (rt.t >= 90 && rt.world?.mistVeil) rt.world.mistVeil.list.length = 0;
    // 12/05 14:50 UTC 持ち主 クラウド kaito2（中学生 bot --mobile 描かず 715秒 honmaru ★ HUD の札の重なり：行き先の札 .gs-tag と小さな地図 #jk-map・874×402）：
    //   行き先の札が地図に掛かる間だけ、その札を隠す（半秒ごとに見る。ピンの▼そのものは残す）
    if (typeof document !== 'undefined' && rt.t >= (F._gsTagAt || 0)) {
      F._gsTagAt = rt.t + 0.5;
      const tag = document.querySelector('#goal-sign .gs-tag'), map = document.getElementById('jk-map');
      if (tag) {
        let hit = false;
        if (map && map.offsetParent !== null) {
          tag.style.visibility = '';
          const a = tag.getBoundingClientRect(), m = map.getBoundingClientRect();
          hit = a.width > 0 && m.width > 0 && a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top;
        }
        tag.style.visibility = hit ? 'hidden' : '';
      }
    }
    // 落城後も飛んだ矢と煙は消えるまで進める。狭間の再射撃と門の出来事は止める。
    if (F.ending) {
      quietFire(F.K?.fire, dt);
      quietFire(F.rimFire, dt);
      quietFire(F.okuFire, dt);
      return;
    }
    // 討死・やり直しの札の裏で、味方の討ち取りや経過時間だけで目標を果たさない。
    if (!rt.player.u.alive || rt.retryOpen) return;
    this.rearTick(rt);   // 討死・やり直し中は殿の刻限を進めない
    if (F.ending) return;
    // 12/05 12:20 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 362秒 honmaru ★：木村の手 一の足軽が本丸の塀の東の外 (47,-87) から
    //   塀越しに口 (29,-84) の先の旗本を一直線に目指して二十秒止まった。12:30 の流しでも名無しの足軽が (37,-77) から内の (20,-90) へ切岸に当たって止まった）：
    //   本丸の外にいて内を目指す寄せ手は、まっすぐの線が南の口 (24,-84) を通らなければ、口の前 (24,-80) へ一度下ろす
    if (rt.phase === 'honmaru' && rt.t >= (F._honEastAt || 0)) {
      F._honEastAt = rt.t + 1;
      const H = KURUWA.hon, GX = 24, GZ = -84;
      for (const u of rt.army.units) {
        if (u.team !== 0 || u.isPlayer || !u.alive || u.gone || u.fleeing || u.isStruct || u.pos.z < -112 || u.pos.z > -70) continue;
        const d = Math.hypot(u.pos.x - H.x, u.pos.z - H.z);
        if (d < H.r + 0.5 || d > H.r + 14 || Math.hypot(u.pos.x - GX, u.pos.z - GZ) < 4.5) continue;
        const goal = u.target?.pos || u.moveTo;
        if (!goal || Math.hypot(goal.x - H.x, goal.z - H.z) > H.r - 0.5) continue;
        const ax = goal.x - u.pos.x, az = goal.z - u.pos.z, L2 = ax * ax + az * az || 1;
        const k = Math.max(0, Math.min(1, ((GX - u.pos.x) * ax + (GZ - u.pos.z) * az) / L2));
        if (Math.hypot(u.pos.x + ax * k - GX, u.pos.z + az * k - GZ) < 2.5) continue;
        u.moveTo = { x: GX, z: GZ + 4 }; u.target = null; u.aiT = 2;
      }
    }
    // 12/05 13:15 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 341秒 honmaru ★「堀秀政の手 西寄り 二」の足軽が attack のまま二の丸の東の外 (36,-23) から
    //   本丸の東 (48,-73) を一直線に目指して二十秒止まった。隊が動いていると組の開き（十二秒）にも掛からない）：
    //   本丸の段で、本丸の外（z −70 より南）にいる味方の名無しの兵が、十二m 内に敵の無いまま十四秒で一m 半も動かず本人から四十五m より遠ければ、
    //   一度だけ登り道の近い点へ戻し、それでもまた止まれば取り残された遅れとして消す（本人の目の届かない坂の陰）
    if (rt.phase === 'honmaru' && rt.t >= (F._honStrayAt || 0)) {
      F._honStrayAt = rt.t + 1;
      const P = rt.player.u.pos;
      for (const u of rt.army.units) {
        if (u.team !== 0 || u.isPlayer || u.type === 'busho' || !u.alive || u.gone || u.fleeing || u.isStruct || u.pos.z < -70 || u.group?.isPlayerSquad || u.group?.isTomo) { if (u) u._hsT = undefined; continue; }
        if (u._hsT === undefined || Math.hypot(u.pos.x - u._hsX, u.pos.z - u._hsZ) > 1.5) { u._hsT = rt.t; u._hsX = u.pos.x; u._hsZ = u.pos.z; continue; }
        if (rt.t - u._hsT < 14 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 45 || rt.army.nearestEnemy(u, 12)) continue;
        u._hsT = rt.t;
        if (u._hsBack) { rt.army.despawn(u); continue; }
        u._hsBack = true;
        let bi = 4, bd = Infinity;
        for (let i = 4; i < 8; i++) { const d = Math.hypot(UP_ROUTE[i][0] - u.pos.x, UP_ROUTE[i][1] - u.pos.z); if (d < bd) { bd = d; bi = i; } }
        u.moveTo = { x: UP_ROUTE[bi][0], z: UP_ROUTE[bi][1] }; u.target = null; u.aiT = 3;
      }
    }
    // 12/05 14:05 UTC 持ち主 クラウド kaito2（13:45 の残り★：act bot --mobile 描かず 165秒 koguchi「堀秀政の手 西 一」の足軽が
    //   塀越しの行き先 (19,84) のまま二十秒止まった）：大手の段で、味方の名無しの兵が十四秒で一m 半も動かず本人から四十五m より遠く、
    //   斬り合っておらず、十二m 内の敵が無いか塀越しなら、一度だけ組の真ん中へ戻し、それでもまた止まれば取り残された遅れとして消す
    // 12/05 14:25 UTC 同じ（act bot --mobile 描かず 121秒 shoji の止まり：堀秀政の手 西 一 の足軽が attack のまま北の畝堀の東 (-19,155) で動かず）→障子堀の段にも効かせる
    // 本丸へ進んだ後も、出丸の西の柵に残った堀の手を見張る。
    if ((rt.phase === 'koguchi' || rt.phase === 'shoji' || rt.phase === 'honmaru') && rt.army?.wallBetween && rt.t >= (F._kogStrayAt || 0)) {
      F._kogStrayAt = rt.t + 1;
      const P = rt.player.u.pos, A = rt.army;
      // 12/05 19:20 UTC 同じ（18:20 の残り★：shoji 155秒「北条の城兵 西の斜面 二」の足軽が出丸の西の外 (-70,156) で、出丸の縁の内 (-64,165) を行き先のまま二十秒）
      //   →三の丸の脇の名無しの城兵（北条の城兵 〇〇）にも同じ見張りを効かせる（塀越しで止まれば組の真ん中へ一度戻し、また止まれば城の奥へ退いた事にして消す）
      for (const u of A.units) {
        // 12/23 06:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0626 ★ 261秒 koguchi「山内一豊の隊」の足軽が attack のまま
        //   行き先 (24,84) の六m 手前 (18,84) で味方に詰まり二十秒・一柳直末の隊の足軽が本丸の口の手前 (16,-77) で行き先 (23,-87) の手前に詰まり二十秒）：
        //   味方の名無しの兵が行き先の七m 内で十四秒一m も動かず斬り合っていなければ、着いた事にして行き先を外す（本人の近くでも効かせる。?k1223ar=0 で前）
        if (!K1223AR_OFF && u.team === 0 && u.moveTo && !u.isPlayer && !u.name && u.type !== 'busho' && u.alive && !u.gone && !u.fleeing && !u.group?.isPlayerSquad) {
          const ad = Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z);
          if (ad > 7 || u.atk || u.swing || u._arT === undefined || Math.hypot(u.pos.x - u._arX, u.pos.z - u._arZ) > 1) { u._arT = rt.t; u._arX = u.pos.x; u._arZ = u.pos.z; }
          else if (rt.t - u._arT >= 14) { u.moveTo = null; u.aiT = 4; u._arT = rt.t; }
        }
        if (rt.phase === 'honmaru' && !(u.team === 0 && /^堀秀政の手 西/.test(u.group?.name || '') && u.pos.x < -55 && u.pos.z > 150 && u.pos.z < 195)) continue;
        const castle = u.team === 1 && /^北条の城兵/.test(u.group?.name || '');
        if ((u.team !== 0 && !castle) || u.isPlayer || u.name || u.type === 'busho' || !u.alive || u.gone || u.fleeing || u.isStruct || u.group?.isPlayerSquad || u.group?.isTomo) { if (u) u._ksT = undefined; continue; }
        // 12/05 19:30 UTC 同じ（act bot --mobile 描かず 296秒 koguchi ★「堀尾の手 一」の足軽が出丸の脇の畝堀の西の縁 (-28,163) で、塀越しの行き先 (8,84) のまま
        //   毎秒半m 揺れて二十秒）：行き先のある者は、行き先へ一m 半も近づかなければ揺れて動いても止まりに数える
        const kd = u.moveTo ? Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) : null;
        const sameGoal = kd != null && u._ksD != null && Math.hypot(u.moveTo.x - u._ksMx, u.moveTo.z - u._ksMz) < 3;
        const moved = Math.hypot(u.pos.x - u._ksX, u.pos.z - u._ksZ) > 1.5 && (!sameGoal || kd < u._ksD - 1.5);
        if (u.atk || u.swing || u._ksT === undefined || moved) { u._ksT = rt.t; u._ksX = u.pos.x; u._ksZ = u.pos.z; u._ksD = kd; u._ksMx = u.moveTo?.x; u._ksMz = u.moveTo?.z; continue; }
        if (rt.t - u._ksT < 14 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 45) continue;
        const foe = A.nearestEnemy(u, 12, (e) => !e.isStruct);
        if (foe && !A.wallBetween(u.pos, -1, foe.pos)) continue;
        u._ksT = rt.t;
        if (u._ksBack) { A.despawn(u); continue; }
        u._ksBack = true;
        const c = u.group?.center?.();
        if (c && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 4 && rt.world?.walkable(c.x, c.z) && !A.wallBetween(u.pos, -1, c)) { u.moveTo = { x: c.x, z: c.z }; u.target = null; u.aiT = 3; }
        else A.despawn(u);
      }
    }
    // 12/23 08:45 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0823 ★ 221秒 koguchi「山内一豊の隊」十人が道の下知（path）のまま
    //   道の終わり (26,85) で二十秒「着いて待つ」＝後列が味方に詰まって持ち場の三・五m に六割が入らず、着いた時の下知（attack）が一度も来なかった）：
    //   大手・障子堀の段で、着いた時の下知を待つ寄せ手の組の真ん中が道の終わりの八m 内で十秒一m も動かなければ、着いた事にする（?k1223ga=0 で前）
    if (!K1223GA_OFF && (rt.phase === 'koguchi' || rt.phase === 'shoji') && rt.army && rt.t >= (F._gaAt || 0)) {
      F._gaAt = rt.t + 1;
      for (const g of [F.ichi, F.naka, F.yama, F.hori]) {
        if (!g || gone(g) || !g.onArrive || g.order !== 'path' || !g.path?.length) continue;
        const c = g.center?.(), e = g.path[g.path.length - 1];
        if (!c || Math.hypot(c.x - e[0], c.z - e[1]) > 8) { g._gaT = undefined; continue; }
        if (g._gaT === undefined || Math.hypot(c.x - g._gaX, c.z - g._gaZ) > 1) { g._gaT = rt.t; g._gaX = c.x; g._gaZ = c.z; continue; }
        if (rt.t - g._gaT >= 10) { const f = g.onArrive; g.onArrive = null; g._gaT = undefined; f(g); }
      }
    }
    // 12/23 12:55 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1241・1247 ★★「隊列の崩れ」933・943 組×秒＝一柳・中村・堀・山内・田中の隊。
    //   POSLOG で見ると、道（path）を歩き終えた組が着いた時の下知で attack・hold に替わっても形は縦隊（column・二列）のまま残り、持ち場が三十m の一本の列のまま
    //   兵は敵の方へ散って遅れ 8〜39m と数えられた）：寄せ手の先手の組が attack・hold の間は（残った道の字は使われない）、縦隊を槍の構え（yari・幅八）へ戻す（?k1223cf=0 で前）
    if (!K1223CF_OFF && rt.army && rt.t >= (F._cfAt || 0)) {
      F._cfAt = rt.t + 1;
      for (const g of new Set([F.ichi, F.naka, F.yama, F.hori, ...(F.toyo || [])])) {
        if (!g || gone(g) || g.team !== 0 || g.formation !== 'column' || (g.order !== 'attack' && g.order !== 'hold')) continue;
        g.formation = 'yari'; g.colW = undefined; g.width = 8; g.roadColumn = false; g.followColumnRoad = false;
      }
    }
    // 12/24 04:00 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず ?fawhy=1 0345：隊列の崩れ 602 の頭「一柳直盛の隊」131＝道の下知（path）・一列（column）・
    //   要が止まったまま（as0）兵が持ち場から 8〜24m 遅れ、カメラから二百m より遠い＝本人が先へ進んだ後、障子堀の畝の一本道に一列の後ろが詰まって残った）：
    //   寄せ手の先手の組が道の下知のまま要が八秒止まった時、描く遠さ（携帯百三十m・PC百七十m）の外＝カメラから百八十m より遠い兵だけ持ち場へ据える（共通の tidyFar・見える所では動かさない。?k1224tf=0 で前）
    if (!K1224TF_OFF && rt.army?.tidyFar && rt.t >= (F._tfAt || 0)) {
      F._tfAt = rt.t + 1;
      for (const g of new Set([F.ichi, F.naka, F.yama, F.hori, ...(F.toyo || [])])) {
        if (!g || gone(g) || g.team !== 0 || g.order !== 'path' || g.anchorSpeed > 0.3) { if (g) g._tfT = undefined; continue; }
        if (g._tfT === undefined) { g._tfT = rt.t; continue; }
        if (rt.t - g._tfT >= 8) rt.army.tidyFar(g);
      }
    }
    // 12/24 09:45 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず ?fawhy=1 0928 の346秒 honmaru ★★「田中吉政の隊」七人が道の下知（path）のまま
    //   (-4,53) で九組重なり止まった＝皆遠くの考えの間引き（qualityAbstract）で押し合いを通らず、遠い兵の重なり解き（army_move.js）は attack・move の組だけを見ていた）：
    //   味方の組が道の下知の間も、斬り合っていない遠い兵の重なりを解く（共通の farSeparate・0.7秒に一度 0.25m・歩けて塀を跨がない所だけ・道と持ち場は変えない。?k1224ps=0 で前）
    if (!K1224PS_OFF && rt.army?.farSeparate && rt.t >= (F._psAt || 0)) {
      F._psAt = rt.t + 0.5;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 0 || g.order !== 'path' || g.isPlayerSquad || gone(g)) continue;
        for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.isPlayer && !u.fleeing && !u.atk && !u.target && !u.perch && !u.climb && !u.downed && !u.mounted) rt.army.farSeparate(u, true);
      }
    }
    // 12/24 17:45 UTC クラウド kaito2 山中城の一時間の持ち主（14:40 の【未】act bot 1412 の391秒 honmaru ★★「秀次の後備え 西寄り 二」十七人が持ち場の下知（hold）のまま
    //   (35,-26) で九組重なった。持ち場の組の全部を 0.5秒ごとに見る枝 claude/t09-holdsep-1224 は gate ✕〔一コマ +20%〕）：名で「秀次の後備え」の組だけに絞り、
    //   斬り合っていない遠い兵の重なりを二秒に一度だけ解く（持ち場・数は変えない。?k1224hb=0 で前）
    if (!K1224HB_OFF && rt.phase === 'honmaru' && rt.army?.farSeparate && rt.t >= (F._hbAt || 0)) {
      F._hbAt = rt.t + 2;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 0 || g.order !== 'hold' || gone(g) || !/^秀次の後備え/.test(g.name || '')) continue;
        for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.isPlayer && !u.fleeing && !u.atk && !u.target && !u.perch && !u.climb && !u.downed && !u.mounted) rt.army.farSeparate(u, true);
      }
    }
    // 12/12 08:10 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 281秒 koguchi ★「堀尾の手 二」二十人が攻めの下知・行き先無のまま
    //   出丸の西の外 (-61,167) で二十八組重なり止まった＝出丸が落ちた後、刃の届く相手の無い表の寄せ手の塊が一点に寄った）：大手の段より後、
    //   出丸の西の外（x −50 より西・z 140〜200）で十二秒だれも斬り合わない寄せ手の塊は、その場で槍を揃えて控える（hold・槍衾。数と刃はそのまま）。?k1212dai=0 で前
    // 12/23 03:50 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0327 ★ 171秒・318秒「田中吉政の手 一」二人が attack のまま出丸の西の外 (-61,150) で
    //   二十秒止まり「敵が遠く歩けず」＝障子堀の段（出丸が落ちた後）は見張りの外・一度控えに移した組が後の下知で attack に戻ると二度と見なかった）：
    //   障子堀の段も見張り、控えの印は組が控え（hold）のままの間だけ効かせる（attack に戻ったら見張り直す。?k1223yw=0 で前）
    const ywShoji = !K1223YW_OFF && rt.phase === 'shoji';
    if (!K1212_DAI_OFF && (rt.phase === 'koguchi' || rt.phase === 'honmaru' || ywShoji) && rt.t >= (F._ywIdleAt || 0)) {
      F._ywIdleAt = rt.t + 2;
      for (const g of rt.army?.groups || YAM_NONE) {
        // 12/20 03:20 UTC クラウド kaito2 山中城の一時間の持ち主（戦略家 bot --mobile 描かず 406秒 honmaru ★★「蜂須賀の手 一」二十人が号令 move のまま
        //   門の無い出丸の西の土塁 (-61,166) に押し付いて三十一組重なった＝この見張りは attack の組しか見ていなかった）：move の組も、出丸の西の外で
        //   十二秒のあいだ真ん中が二m も動かず誰も斬り合わなければ、その場で槍を揃えて控える（歩いて通り過ぎる組は掛からない。?k1220mv=0 で前）
        const mvIdle = !K1220MV_OFF && g.order === 'move' && rt.phase === 'honmaru';
        if (g._yamWestRest && !K1223YW_OFF && g.order === 'attack') { g._yamWestRest = false; g._ywT = undefined; g._ywStA = null; }
        if (g.team !== 0 || gone(g) || (g.order !== 'attack' && !mvIdle) || g.isPlayerSquad || g._yamWestRest) continue;
        const c = g.center(YAM_C0);
        if (mvIdle) { const a0 = g._ywMvA; if (!a0 || Math.hypot(c.x - a0.x, c.z - a0.z) > 2) { g._ywMvA = { x: c.x, z: c.z }; g._ywT = undefined; } }
        // 12/12 22:00 UTC 持ち主 クラウド kaito2（中学生 bot --mobile 描かず 915秒 honmaru ★★「田中吉政の隊」侍六人が攻めの下知・行き先無のまま本丸の内 (32,-95) で六組重なり）
        //   →本丸の段は本丸の輪の内（真ん中から二十m）でも同じく、十二秒だれも斬り合わなければその場で槍を揃えて控える（?k1212yw=0 で前）
        const honIn = !mvIdle && !K1212YW_OFF && rt.phase === 'honmaru' && c.z < -92 && Math.hypot(c.x - KURUWA.hon.x, c.z - KURUWA.hon.z) < 20;   // 口 (24,-84) の内の通り道（z −92 より手前）は塞がない
        // 12/23 04:00 UTC 同じ持ち主（act bot 0348 ★「堀秀政の手 西 二」attack のまま (-61,131) で二十秒「敵が遠く歩けず」＝西の柵の南の端 (-58,132) の外で、見張りの箱 z 140 の南）：
        //   箱の南を z 124 まで延ばす（?k1223yw=0 で前）
        const zMin = K1223YW_OFF ? 140 : 124;
        // 12/25 05:00 UTC クラウド kaito2 山中城の一時間の持ち主（act bot 描かず 0446 602秒 honmaru「秀次の後備え 西寄り 一」二人が attack のまま
        //   本丸の東の外 (75,-81) で行き先無し・aiT −28＝見張りの箱（出丸の西の外・本丸の輪の内）の外）：本丸の段は、討たれて三人以下になった攻めの組なら
        //   箱の外でも十二秒だれも斬り合わなければその場で控える（?k1225hs=0 で前）
        let honSmall = false;
        // 12/25 13:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1323 の257秒 koguchi「秀次の後備え 西寄り 一」一人が attack のまま
        //   (-7,79) で二十秒「敵の前で歩けず」＝見張りの箱の外で、三人以下の残りの控えは本丸の段だけだった）：虎口の段も同じく控える（?k1225ksm=0 で前）
        if (!honIn && !mvIdle && !K1225HS_OFF && (rt.phase === 'honmaru' || rt.phase === 'koguchi' && !K1225KSM_OFF)) { let n = 0; for (const u of g.units) if (cnt(u) && !u.gone && ++n > 3) break; honSmall = n > 0 && n <= 3; }
        if (!honIn && !honSmall && (c.x > -50 || c.z < zMin || c.z > 200)) { g._ywT = undefined; continue; }
        // 12/12 21:45 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 276秒 koguchi ★★「堀尾の手 二」十九人が攻めの下知・行き先十九m のまま (-61,177) で二十三組重なり
        //   ＝塀越しの狙いを持つ者が一人でもいると「斬り合い中」に数えて控えに移らなかった）：狙いは六m 内で塀の隔てが無い時だけ数える（?k1212yw=0 で前）
        let busy = false; for (const u of g.units) if (cnt(u) && !u.gone && (u.atk || u.swing || (u.target && u.target.alive && (K1212YW_OFF || (u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6 && !rt.army.wallBetween(u.pos, -1, u.target.pos)))))) { busy = true; break; }
        // 12/20 04:00 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0327 296秒 honmaru ★★「堀尾の手 二」十三人（鉄砲六）が攻めの下知・行き先無のまま
        //   出丸の西の外 (-61,169) で十三組重なり二十秒＝土塁の向こう六m 内の城兵を狙いに持つ者がいて「斬り合い中」に数え、控えへ移らなかった。土塁は塀でないので隔てに数えない）：
        //   誰も振っていない（atk・swing 無し）まま真ん中が十五秒一・五m も動かなければ、狙いが近くても控えへ移す（?k1220st=0 で前）
        let stuckRest = false;
        if (busy && !K1220ST_OFF) {
          let sw = false; for (const u of g.units) if (cnt(u) && !u.gone && (u.atk || u.swing)) { sw = true; break; }
          const a = g._ywStA;
          if (sw || !a || Math.hypot(c.x - a.x, c.z - a.z) > 1.5) g._ywStA = { x: c.x, z: c.z, t: rt.t };
          else if (rt.t - a.t >= 15) stuckRest = true;
        } else g._ywStA = null;
        if (!stuckRest) {
          if (busy || g._ywT === undefined) { g._ywT = rt.t; continue; }
          if (rt.t - g._ywT < 12) continue;
        }
        g._yamWestRest = true; if (mvIdle) { g.dest = null; g.onArrive = null; g.path = null; g.keepMoveOrder = false; g._fjMoving = false; for (const u of g.units) { u.moveTo = null; u.aiT = 0; } } g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10);
        if (honIn) g.aggro = Math.max(g.aggro || 0, 14);   // 本丸の内では、寄って来た殿・旗本の残りには槍を向ける
      }
    }
    // 12/26 09:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0915 二戦目 660秒 end ★「田中吉政の隊」が move のまま本丸の口の外 (29,-79) で
    //   行き先 (23,-95)（本丸の内・取って返す新手の所）へ二十秒進めなかった＝上の move の見張りは本丸の段の出丸の西の外だけ）：本丸の段と落城の後、本丸の芯から四十五m 内で
    //   move の味方の組が十二秒で二m も進まず誰も斬り合っていなければ、その場で槍を揃えて控える（寄って来た敵には槍を向ける。数と刃はそのまま。?k1226hm=0 で前）
    if (!K1226HM_OFF && (rt.phase === 'honmaru' || rt.phase === 'end') && rt.t >= (F._hmAt || 0)) {
      F._hmAt = rt.t + 2;
      for (const g of rt.army?.groups || YAM_NONE) {
        if (!g || g.team !== 0 || g.order !== 'move' || g.isPlayerSquad || g._fjMoving || gone(g)) { if (g) g._hmA = null; continue; }
        const c = g.center(YAM_C0);
        if (Math.hypot(c.x - KURUWA.hon.x, c.z - KURUWA.hon.z) > 45) { g._hmA = null; continue; }
        let busy = false; for (const u of g.units) if (cnt(u) && !u.gone && (u.atk || u.swing)) { busy = true; break; }
        const a0 = g._hmA;
        if (busy || !a0 || Math.hypot(c.x - a0.x, c.z - a0.z) > 2) { g._hmA = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - a0.t < 12) continue;
        g._hmA = null; g.dest = null; g.onArrive = null; g.path = null; g.keepMoveOrder = false;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari'; g.aggro = Math.max(g.aggro || 0, 14);
      }
    }
    // 11/18 ヘ五：討たれて一人二人になった先手の隊が、柵の前で350秒立ち尽くす（act bot 136〜486秒・一柳直盛の隊 n=1）。三十秒動かなければ、一番近い無傷の先手の隊の列へ入れて歩かせる。
    F._lone = F._lone || new Map();
    for (const g of F.toyo || []) {
      // 12/12 05:20 UTC クラウド 山中城の持ち主（重さ・全アカウントの最優先）：毎コマ組ごとに filter の入れ物を作っていた→数えるだけに（同じ答え）
      let liveN = 0; if (!gone(g)) for (const u of g.units) if (cnt(u) && !u.gone && ++liveN > 2) break;
      if (!liveN || liveN > 2 || rt.tracker.main) { F._lone.delete(g); continue; }
      const c = g.center(YAM_C0), m = F._lone.get(g);
      if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 1.5) { F._lone.set(g, { x: c.x, z: c.z, t: rt.t }); continue; }
      if (rt.t - m.t < 30) continue;
      let best = null, bd = Infinity;
      for (const q of F.toyo) if (q !== g && !gone(q) && yamLiveOver(q, 4, cnt)) { const qc = q.center(YAM_C1), d = Math.hypot(qc.x - c.x, qc.z - c.z); if (d < bd) { bd = d; best = best || {}; best.x = qc.x; best.z = qc.z; } }
      if (best && bd > 8) { g.onArrive = null; g.order = 'move'; g.dest = { x: best.x, z: best.z }; g.speed = 3.2; g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 14; }; }
      F._lone.set(g, { x: c.x, z: c.z, t: rt.t });
    }
    // 11/18 ヘ五：中村一氏の隊が assault のまま塀ごし（19m）で隊速0・11回（act bot 270秒）。四十秒ほとんど動かず assault なら、攻め先を捨てて近くの敵を探す攻めへ替える（その後の下知は上書きする）。
    F._asM = F._asM || new Map();
    for (const g of F.toyo || []) {
      // 出丸の先手は柵と土橋を攻める専用の下知を保つ。近くの敵を探す下知に替えると、塀越しの敵に引かれて柵を破れない。
      if (gone(g) || g.order !== 'assault' || rt.tracker.main || (F.step === 1 && (g === F.ichi || g === F.naka))) { F._asM.delete(g); continue; }
      const c = g.center(YAM_C0), m = F._asM.get(g);
      if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 2) { F._asM.set(g, { x: c.x, z: c.z, t: rt.t }); continue; }
      if (rt.t - m.t < 40) continue;
      g.order = 'attack'; g.seekRange = 30; g.assault = null; F._asM.delete(g);
    }
    // 固定の鉄砲の場面より先に通常の戦闘で討たれた時も、死者に話させず弟が隊を継ぐ。
    // 生きた直末を待ち続けて間宮の突き入りが止まることも防ぐ。
    if (!F.ichiShot && !F.ichiLost && F.ichi?.units.some((u) => u.type === 'busho' && slain(u))) {
      F.ichiLost = true; F.ichi.name = '一柳直盛の隊';
    }
    if (F.K && F.step) {
      // 実兵が弾込めしていても、柵の狭間は別の時計で撃ち続けていた。
      // 出丸の狭間だけ同じ六秒射撃・十二秒弾込めに揃え、制圧後は止める。
      // tick 自体は続け、既に飛んだ弾・矢と煙は止めない。
      if (F.K.fire && (F.step !== 1 || (rt.t - F.stepT) % 18 >= 6)) {
        for (const c of F.K.fire.src) if (F.daiWall.includes(c.s)) c.cool = F.K.fire.t + dt + 0.1;
      }
      F.K.tick(dt);
    }   // 出陣の段は出丸の鉄砲を撃たせない
    // 渡堀後は守り手が三の丸へ退く。近くの別隊を守兵と数えて背後から撃ち続けない。
    if (F.rimFire) {
      // 射撃を止めても、渡り終える直前に飛んだ矢と煙の時計は進める。
      // tick を呼ばないと、三の丸へ進んだ後も空中に残り続ける。
      if (F.step !== 2) for (const c of F.rimFire.src) c.cool = F.rimFire.t + dt + 0.1;
      F.rimFire.tick(dt);
    }
    if (F.okuFire) {
      // 二の丸の守兵が退いた後は、本丸の兵を近くの守り手と数えて撃ち続けない。
      // 本丸の狭間と、既に飛んだ矢・弾・煙の時計は進める。
      if (F.niGive) for (const c of F.okuFire.src) if (F.niWall.includes(c.s)) c.cool = F.okuFire.t + dt + 0.1;
      // 11/11 クラウドか：松田康長が討たれた後も本丸・二の丸の狭間と鉄砲が登り道を撃ち続け、act bot は（17,-47）で撃たれては退き、
      //   康長を討って二分近く本丸へ入れず刻限（1080秒）に掛かった。城将が討たれたら狭間は黙り、残る鉄砲も撃つのをやめる（刃の兵はそのまま）
      const lordDown = F.honU && !F.honU.alive;
      if (lordDown) for (const c of F.okuFire.src) c.cool = F.okuFire.t + dt + 0.1;
      if (lordDown && !F.gunsQuiet) { F.gunsQuiet = true; for (const g of [F.ni, F.hon, F.kogo]) if (g) for (const u of g.units) if (u.type === 'gun') u.dmg = 0; }
      F.okuFire.tick(dt);
    }
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    if (!F.ending && !F.step) { if (shutsujin.update(rt, {})) this.dai(rt); return; }
    // 11/28 16:25 UTC クラウド 山中城の一時間の持ち主（歴史好き bot 345秒・台帳 15:50 の行 K582）：続きの段の始め（tokugawa_more の逃げの下知）で
    //   本丸の旗本・二の丸・康郷の手が routed にされても、背を向ける前の者が狙いを持ったまま斬り合った（「崩れた部隊が、また戦っている」）。
    //   崩れた城方の者は、狙いを捨てて背を向ける（兵の数・強さは同じ）。16:35 の bot で名の無い者だけでは残った＝松田康長その人も旗本と一緒に背を向け、一騎討ちの狙い直しもしない
    for (const g of [F.honB, F.ni, F.kogo, F.san, F.uma]) if (g && g.routed && g.count) for (const u of g.units)
      if (u.alive && !u.gone && !u.fleeing && !u.isPlayer && (u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.routIn = undefined; }
    if (F.ending || !F.step) return;
    const p = rt.player.u.pos, T = rt.t - F.stepT;
    // 負け方：一柳の旗の隊が全部崩れる（本人が倒れるのは共通の仕組み）
    if (F.toyo.length && F.toyo.every((g) => g.count === 0) && (!rt.canFailMission || rt.canFailMission())) { this.lose(rt, '先手の隊がみな崩れた'); return; }
    if (F.step === 1) {
      rt.objProgress('main', '');
      // 11/18 クラウド kaito2（act bot 64秒）：出丸の鉄砲が弾込めの休み（fire 止め）の間、本人の二m 先で狙いも無く六秒立った。
      //   本人の三歩半内に寄った名無しの出丸の鉄砲は、休みの間も本人へ向かう（銃床・脇差で打ち合う）。槍・足軽まで向けると出丸の段が五分を超えた（act bot 二回）ので鉄砲だけ
      { const P = rt.player.u; if (P.alive && !P.noTarget && !gone(F.dai)) for (const u of F.dai.units)
        if (u.type === 'gun' && u.alive && !u.gone && !u.name && !u.fleeing && !u.target && !u.atk && !u.noTarget && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 3.5) { u.target = P; u.aiT = 0; } }
      // 12/12 19:30 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 79秒 dai で倒れた★★：出丸の東の破れ口（-29,174）で、
      //   間宮康俊の隊の足軽と「北条の城兵 堀の西 二」の鉄砲に一m 内で囲まれ、二十前後が毎秒入り命100→0 を五秒）：出丸の段で命が六割を切ったら、
      //   本人を狙う六m 内の城方は近い二人までにし、ほかは十二m 内の寄せ手へ向き直る（大手の段と同じ。数と刃はそのまま）＋味方の組を横へ寄せる。?k1212dg=0 で前
      if (!K1212DG_OFF) {
        sideGuard(rt, { key: '_yamaSgD', cd: 15, nearR: 4.5, hp: 0.6, active: (r) => r.phase === 'dai' });
        const P = rt.player.u;
        if (P.alive && P.hp < (P.maxHp || 110) * 0.6 && !(F.capDT > rt.t)) {
          F.capDT = rt.t + 0.5;
          const near = YAM_NEAR; near.length = 0;
          for (const u of rt.army.units) {
            if (!u.alive || u.gone || u.name || u.fleeing || u.isStruct || u.target !== P || u.team === P.team) continue;
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            if (d < 6) near.push([d, u]);
          }
          // 12/19 19時 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 1904 の 57秒 dai 倒れ★★・12:45 の 66秒 dai と同じ形：出丸の破れ口 (-25,175) で
          //   間宮康俊の隊に囲まれ、命五割五分から侍・足軽の二人の二十〜二十四の打ちが続いて二秒で0）：命が三割五分を切ったら、本人を狙うのは一番近い一人までに。?k1219dg1=0 で前
          const capN = !K1219DG1_OFF && P.hp < (P.maxHp || 110) * 0.35 ? 1 : 2;
          if (near.length > capN) {
            near.sort((a, b) => a[0] - b[0]);
            for (let i = capN; i < near.length; i++) {
              const u = near[i][1], foe = rt.army.nearestEnemy(u, 12, (e) => !e.isPlayer && !e.isStruct && !e.fleeing);
              if (foe) { u.target = foe; u.playerMeleeUntil = 0; u.aiT = 0; }
            }
          }
          near.length = 0;
        }
      }
      // 十六挺が交互に本人を撃ち続けない。射撃六秒・弾込め十二秒の隙に先手が寄る。
      const firing = T % 18 < 6;
      if (F.dai.fire !== firing) {
        F.dai.fire = firing;
        if (!firing && T < 19 && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 60)
          rt.say('中村一氏', '鉄砲が止んだ！　土橋から出丸へ掛かれ！', 3);
      }
      if (!F.daiOn && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 60) {
        F.daiOn = true; F.dai.order = 'assault'; F.dai.seekRange = 30;   // 11/18 クラウド：attack では手勢の全員が先頭の本人を狙った。assault（F.dai.assault）で本人へ向かう数を分ける
        // 狭い出丸で横陣の後列を守らせると、近い寄せ手にも応戦せず止まる。
        // 接敵してから縦隊へ移り、後列も前へ続く。初めの布陣は保つ。
        F.dai.formation = 'column'; F.dai.colW = 3;
      }
      // 一柳直末は出丸の鉄砲に当たって討ち死に（史実。『一柳家記』）。本当に倒れ、隊は旗を守って攻め続ける
      // 主人公が一柳の旗の近く（45m）にいる時に撃たれる。時間だけでは遠くで討たない。
      const iu0 = F.ichi.units.find((u) => u.type === 'busho' && u.alive);
      const ichiShooter = F.dai.units.find((u) => u.type === 'gun' && cnt(u) && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget);
      const ichiNear = iu0 && Math.hypot(iu0.pos.x - p.x, iu0.pos.z - p.z) < 45;
      // 生きた鉄砲がいても、土塁・柵の向こうや射程外の直末を場面だけで撃ち倒さない。
      // 撃てる者を別に探し、遮られた先頭の一人だけで発砲を止めない。
      const ichiCanShoot = !F.ichiShot && !F.ichiLost && T > 30 && firing && ichiNear && F.dai.units.find((u) => u.type === 'gun' && cnt(u) && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget &&
        !u.sidearm && !u.reload && !(u.cd > 0) && !u.swing && !u.downed && !(u.stagger > 0) &&
        Math.hypot(u.pos.x - iu0.pos.x, u.pos.z - iu0.pos.z) <= (u.range || 100) &&
        !rt.army.shotBlocked(u, iu0.pos) && !rt.army.hiddenBehind(u, iu0) && !rt.army.terrainBlocks(u.pos, iu0.pos));
      // 本人が間宮を先に討った場合、残る鉄砲で一柳の討死を後から起こして順を逆にしない。
      const mamiyaAlive = F.dai.units.some((u) => u.type === 'busho' && cnt(u));
      // 弾込め中や深手で退いた鉄砲から、討死の場面だけを発砲させない。
      if (!F.ichiShot && !F.ichiLost && !F.mamiyaDead && mamiyaAlive && T > 30 && firing && ichiCanShoot) {
        F.ichiShot = true; F.ichi.name = '一柳直盛の隊'; rt.banner('一柳直末、撃たれる'); rt.say('中村一氏', '伊豆守殿が鉄砲に当たられた！　一柳の者ども、旗を守れ！', 4);
        rt.after(5, () => rt.say('一柳直盛', '兄の首は渡さぬ。一柳の旗は、この直盛が預かる！', 4));
        const iu = F.ichi.units.find((u) => u.type === 'busho' && u.alive);
        if (iu) {
          const shooter = ichiCanShoot;
          // 撃った出丸の鉄砲の煙と、一柳の倒れる所を同じ時に見せる
          if (shooter) rt.world.gunSmoke?.(shooter.pos.x, shooter.pos.z);
          // 場面の一発も通常の射撃と同じ装填へ移す。別の的への構えを残して二発続けて撃たない。
          shooter.atk = null;
          rt.army.startReload(shooter);
          sfx('gun', 0.9); iu.invuln = false; iu.hp = 0; rt.army.kill(iu, shooter);
        }
      }
      // 間宮康俊の最期（史実：氏勝と孫の直元を落とし、白髪を墨で染めて敵の中へ突き入り討ち死に。七十三歳）
      const mu = F.dai.units.find((u) => u.type === 'busho');
      // 間宮の突き入りは主人公の見える所（60m）で始める。柵の内で突っ立ったまま字だけで死なない（critic60 山中 8）
      const muNear = mu && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 60;
      // 鉄砲が残る間は一柳の討死を先に見せる。鉄砲を全て討った時だけ、二分半で突き入りへ進む。
      // 時間だけで突き入らせると、後から近づいた一柳が間宮の最期の後に撃たれてしまう。
      // 11/18 クラウド kaito2（act bot 232秒）：本人が印「間宮康俊」（手勢の真ん中）に着いても、一柳が撃たれる前は突き入りが始まらず、六秒なにも起きなかった。
      //   印の六m 内に四秒立てば、間宮が手勢を率いて突き入る（K175 着いたら必ず一つ起こす）
      { const c = F.dai.count > 0 && F.dai.center(); const at = c && T > (K1223GS_OFF ? 60 : 25) && Math.hypot(c.x - p.x, c.z - p.z) < (K1223GS_OFF ? 6 : 9);   // 12/23 ▼で間宮へ着けば二十五秒から突き入る（上の goalSignTarget の 12/23）
        if (!at) F.daiAtT = null; else if (F.daiAtT == null) F.daiAtT = rt.t; }
      const atMark = F.daiAtT != null && rt.t - F.daiAtT > 4;
      // 11/18 クラウド kaito2（act bot 十戦：出丸の段 52〜361秒）：一柳が撃たれないままだと間宮の突き入りが二分半まで来ない。一分半で間宮が突き入る（一柳の討死はその後でも起きる）
      // 11/18 クラウド kaito2（act bot 二戦目）：本人が出丸の脇の土橋の東の端（間宮から18〜19m・出丸の真ん中から40m）で止まり、
      //   間宮は西の口で持ち場を守ったまま、出丸の段が四百二十秒続いた（間宮は味方が討った）。間宮の26m 内に合わせて二十秒いれば、間宮が本人へ突き入る
      if (mu && cnt(mu) && !mu.gone && T > (K1223GS_OFF ? 40 : 25) && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 26) F.muCloseT = (F.muCloseT || 0) + dt;
      else F.muCloseT = 0;
      const muClose = (F.muCloseT || 0) > 20;
      if ((F.ichiShot || F.ichiLost || T > 150 && !ichiShooter || T > 90 || atMark || muClose) && !F.mamiya && mu && mu.alive && F.dai.count > 0 && (muNear || T > 150 && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 90) && (F.dai.count < F.daiN * 0.6 || T > 25)) {
        F.mamiya = true; F.mamiyaT = rt.t;
        F.dai.noRout = true; F.dai.morale = 100; F.dai.order = 'assault'; F.dai.seekRange = 60; F.dai.aggro = 40; F.dai.fixed = false;
        // 横陣の後列は敵が三〜六mへ来るまで持ち場を守る。突き入りの下知では後列も前へ出す。
        F.dai.formation = 'column'; F.dai.colW = 3;
        const escaped = F.ujikatsu && !F.ujikatsu.units.some((u) => u.alive && !u.gone);
        rt.say('間宮康俊', `${escaped ? '氏勝殿も直元も落とした。' : '氏勝殿と直元は北の道へ。'}白髪首を渡すは恥ぞ、墨で染めたわ。者ども、続け！`, 5);
      }
      // 最期は実際の攻撃で決める。柵の向こうで待つだけで四十秒後に命を尽かせない。
      // 突き入り前に本人が討った場合も記録し、討死と隊の崩壊を分けて数える。
      // 11/19 cloud-08（中学生 bot 770・1080秒：本人が出丸の印から七十〜百m 外で迷い、出丸の段が 448・788秒続いた）：
      //   段が四分を越えても間宮が生き、本人が出丸の九十m 外なら、寄せ手の一柳勢が間宮を討ち取る（敵の数・強さは変えない。K203 筋は進む）
      // 11/19 02:10 UTC 持ち主 クラウド kaito2（中学生 bot 1080秒の失敗：本人が間宮の45〜56m で届かず、九十m 内のため上の受け皿も出ず出丸の段が七百秒を越えた）：
      //   段が四分を越え、本人が間宮の十五m 内に四十五秒入らなければ、九十m 内でも寄せ手が間宮を討つ（K203 筋は進む。数・強さは変えない）
      if (mu && mu.alive && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 15) F.muNearAt = rt.t;
      // 12/05 10:25 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 773秒：本人が間宮の四十m で寄らず、出丸の段が百九十七秒・戦が十二分五十秒）→二分半・四十五秒を二分・四十秒、四分半を三分半へ
      // 出丸へ寄った後に本人が長く離れた時だけ、近くの寄せ手が討つ。
      // 一騎討ちの最中や、まだ出丸に来ていない時は刻限だけで討死にしない。
      if (muNear) F.muEngaged = true;
      // 12/11 kaito_play_1211 の17（何もしないのに任務が済む）：本人が離れて四十秒で寄せ手が間宮を討ち「間宮を討つ」が済んでいた→本人の刃で討つまで残す。?k1211_17=0 で前
      const muFar = K1211_17_OFF && F.muEngaged && T > 120 && rt.t - (F.muNearAt ?? F.mamiyaT ?? rt.t) > 40;
      if (!F.mamiyaDead && !F.muAllyKill && mu && mu.alive && !mu.gone && muFar) {
        const k = rt.army.nearestEnemy(mu, 80, (o) => !o.isStruct && !o.isPlayer);
        if (k) {
          F.muAllyKill = true;
          mu.invuln = false; mu.officerSaved = true; mu.hp = 0; rt.army.kill(mu, k);
        }
      }
      if (!F.mamiyaDead && slain(mu)) {
        F.mamiyaDead = true; F.mamiyaDeadT = rt.t;
        // 将を失った手勢は実際に動揺して退く。討死の人数は増やさない。
        F.dai.noRout = false; F.dai.morale = Math.min(F.dai.morale, 35);
        rt.banner('間宮康俊、討ち死に');
      }
      // 味方だけが出丸を抜いても、主人公が寄るまでは次の目標を達成扱いにしない。
      // 残兵を探し回らせず、間宮を失った手勢が近くの寄せ手へ突き入る。
      // 時間だけで敗走・柵の破壊・討ち取りの達成を起こさない。
      if (!F.daiLast && !F.dai.routed && (F.mamiyaDead || T > 240) && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 60) {
        F.daiLast = true; F.dai.order = 'assault'; F.dai.fixed = false; F.dai.seekRange = 60; F.dai.aggro = 40;
        F.dai.formation = 'column'; F.dai.colW = 3;
      }
      // 11/14 クラウドか：act bot が出丸の真ん中 (-46,171) に立ったまま、間宮（最も近くて19〜24m）に届かず1080秒で刻限（三回に一回）。
      //   突き入り（または残兵の寄せ）から二十秒経っても間宮が生きていて、本人が出丸の内にいれば、間宮本人が突き入る（史実の最期：敵の中へ）
      if (F.daiLast && F.daiLastT == null) F.daiLastT = rt.t;
      const seekT = F.mamiyaT ?? F.daiLastT;
      // 11/18 05:25 クラウド kaito2（act bot 三戦：出丸の段が 367・483秒・ほかの回は 50〜200秒）：本人が出丸の真ん中から三十五m より外（東岸の二陣・土橋の東）にいると、
      //   間宮は持ち場の内で待ち続けた。段の二分半を過ぎ、本人が出丸の九十m 内にいれば、間宮が手勢を率いて突き入り、二分五十秒からは本人へ寄る（討つのは本人の刃のまま）
      // 11/18 08:25 UTC 持ち主 クラウド kaito2（act bot 八戦：出丸の段 52〜464秒・戦は 365〜795秒で七分を越す回が半ば）：本人へ寄るのを二分五十秒→二分五秒に
      // 11/18 17:10 UTC 持ち主 クラウド kaito2（act bot 287・416秒）：間宮が出丸の内（-35〜-40,168〜175）に居続け、本人は十m 内で味方と敵に挟まれ（寄8・速0）届かなかった。
      //   八m 内では寄らない決まりのため、間宮は持ち場に立ったまま。本人の十二m 内に十秒いれば、近くても間宮が本人へ寄る
      if (mu && mu.alive && !F.mamiyaDead && T > 40 && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 12) F.muStuckT = (F.muStuckT || 0) + dt;
      else F.muStuckT = 0;
      const muStuck = (F.muStuckT || 0) > 10;
      if (!F.daiSeek && !F.mamiyaDead && mu && mu.alive && (seekT != null || muStuck) && (rt.t - (seekT ?? rt.t) > 20 && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 35 || muClose && F.mamiya || F.mamiya && T > 125 && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 90 || muStuck) &&
          (Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) > 8 || muStuck)) {
        F.daiSeek = true;
        const pu = rt.player.u;
        const assault = F.dai.assault;
        F.dai.order = 'assault'; F.dai.fixed = false; F.dai.seekRange = 60; F.dai.aggro = 40;
        F.dai.assault = (u) => {
          // 手勢まで全員で本人を追わせず、周囲の寄せ手と戦わせる。
          if (u !== mu) return assault(u);
          if (!pu.alive) return null;
          // 対岸へ押し戻された本人へ、堀を斜めに横切って詰まらない。
          if (crossesDaiMoat(u.pos, pu.pos)) {
            const q = u._daiSeekWay || (u._daiSeekWay = { x: 0, z: 176 });
            if (u.pos.x < -30) { q.x = Math.abs(u.pos.z - 176) > 3 ? -32 : -6; return q; }
            // 11/19 06:45 UTC 持ち主 クラウド kaito2（act bot POSLOG：本人が土橋の東（-5,180）で手当て中、間宮が破れ口（-29,177）で七十秒行き来した）：
            //   破れ口の筋（z 176±3）に出たら西へ戻らず、そのまま土橋を東へ渡る
            q.x = Math.abs(u.pos.z - 176) <= 3 ? -6 : -32; return daiApproach(u) || q;
          }
          // 11/19 06:35 UTC 持ち主 クラウド kaito2（act bot POSLOG：間宮（-29,168）と本人（-26,173）が出丸の東の柵（x -28）を挟んで百秒睨み合い、
          //   どちらの刃も届かず出丸の段が 256秒）：柵が間にあれば、間宮は土橋に面した破れ口（-28,176）を通って本人へ出る
          if (rt.army.wallBetween?.(u.pos, -1, pu.pos)) {
            const w = u._daiGapWay || (u._daiGapWay = { x: -31, z: 176 });
            if (u.pos.x < -29.5) { w.x = -31; w.z = 176; if (Math.hypot(u.pos.x + 31, u.pos.z - 176) < 1.8) w.x = -25; }
            else { w.x = -25; w.z = 176; }
            return w;
          }
          return pu.pos;
        };
      }
      // 11/18 18:20 UTC 持ち主 クラウド（act bot POSLOG）：突き入りの後も間宮が本人の十〜二十m で狙いを持たずに三十秒余り立った（寄せの行き先が本人でも刃を向けない）。
      //   本人へ寄る下知の後は、二十五m 内なら間宮が本人を的にする（堀を挟む時は除く。討つのは本人の刃のまま）
      if (F.daiSeek && mu && mu.alive && !mu.gone && !mu.target && !mu.fleeing && rt.player.u.alive && !rt.player.u.noTarget &&
          Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 25 && !crossesDaiMoat(mu.pos, p) && !rt.army.wallBetween?.(mu.pos, -1, p)) { mu.target = rt.player.u; mu.aiT = 0; }
      // 11/18 20:10 UTC 持ち主 クラウド kaito2（18:40 の残り①：間宮が本人の二〜四m に六十秒いて、命159が減らない睨み合い）：
      //   本人へ同時に打つのは二人まで（playerAtkMax）で、まわりの足軽が枠を取り、間宮は順を待って回り込み続けた。本人の刃も手前の足軽へ。
      //   間宮が四m 内に八秒いれば、間宮が枠を先に取って打ちかかり、本人の三m 内で本人を狙う名無しの足軽は近くの寄せ手へ向き直る（間宮と一対一に）
      if (F.daiSeek && mu && mu.alive && !mu.gone && !mu.fleeing && rt.player.u.alive && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 4) F.muFaceT = (F.muFaceT || 0) + dt;
      else F.muFaceT = Math.max(0, (F.muFaceT || 0) - dt * 0.5);
      if (F.muFaceT > 8 && mu && mu.alive && !mu.fleeing && rt.player.u.alive) {
        const A = rt.army, pu = rt.player.u;
        mu.target = pu; mu.playerMeleeUntil = A.time + 1.2;
        if (!(F.muClearT > rt.t)) {
          F.muClearT = rt.t + 2;
          A.forNear(p.x, p.z, 3, (o) => {
            if (o === mu || !o.alive || o.team === pu.team || o.name || o.target !== pu) return;
            const foe = A.nearestEnemy(o, 8, (e) => !e.isPlayer && !e.isStruct);
            if (foe) { o.target = foe; o.playerMeleeUntil = 0; o.aiT = 0; }
          });
        }
      }
      // 11/19 06:20 UTC 持ち主 クラウド kaito2（act bot POSLOG 三戦：間宮が本人を的にして二〜五m に六十〜百三十秒いても命157〜159のまま。
      //   本人の刃はまわりの足軽へ行き、出丸の段が 250秒を越えて戦が七分を越えた）：本人へ寄る下知の後、間宮が二十m 内にいれば一騎討ち（共通の soloFor）。
      //   ほかの北条の兵は本人を狙わず寄せ手と斬り合う（本丸の松田康長と同じ。間宮の強さ・数は変えない）
      { const pu = rt.player.u;
        if (F.daiSeek && mu && cnt(mu) && !mu.gone && !mu.fleeing && pu.alive && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 20 && !crossesDaiMoat(mu.pos, p) && !rt.army.wallBetween?.(mu.pos, -1, p)) {
          if (pu.soloFor !== mu) { pu.soloFor = mu; if (!F.muDuelSaid) { F.muDuelSaid = true; rt.say('間宮康俊', '若造、この白髪首が欲しくば取ってみよ！', 3.5); } }
        } else if (mu && pu.soloFor === mu) pu.soloFor = null;
        // 12/05 13:25 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 63〜67秒 dai ★ 三本に二本「自分のすぐそばの敵が6秒以上なにもしない」＝間宮の隊の足軽・侍が assault のまま本人の三m 内に立つ）：
        //   一騎討ちの間は本人を打てないのに、本人の脇に立ったまま動かなかった。一騎討ちの間、本人の五m 内の名無しの北条の兵は、十二m 内の寄せ手へ向き直り、寄せ手が無ければ三m 退いて間宮の後ろを固める
        if (pu.soloFor === mu && cnt(mu) && !(F.muSideT > rt.t)) {
          F.muSideT = rt.t + 1.5;
          const A = rt.army;
          A.forNear(p.x, p.z, 5, (o) => {
            if (o === mu || !o.alive || o.gone || o.fleeing || o.team === pu.team || o.name || o.isStruct || o.civ) return;
            const foe = A.nearestEnemy(o, 12, (e) => !e.isPlayer && !e.isStruct);
            if (foe) { o.target = foe; o.playerMeleeUntil = 0; o.aiT = 0; return; }
            const dx = o.pos.x - p.x, dz = o.pos.z - p.z, L = Math.hypot(dx, dz) || 1;
            o.target = null; o.playerMeleeUntil = 0; o.moveTo = { x: o.pos.x + dx / L * 3, z: o.pos.z + dz / L * 3 }; o.aiT = 2;
          });
        }
        // 一騎討ちにしても間宮（武将の受けは五〜七割）は命を一秒に一つほどしか減らさず、九十秒続いた（直した後の act bot 三戦）。
        //   七十三歳の老将は打ち合いが二十秒を越えると息が上がり、六秒ごとによろめく（よろめく間は受けられない。命・刃はそのまま）
        if (pu.soloFor === mu && cnt(mu) && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 6) F.muDuelT = (F.muDuelT || 0) + dt;
        if ((F.muDuelT || 0) > 20 && pu.soloFor === mu && cnt(mu) && !(F.muTireT > rt.t)) {
          F.muTireT = rt.t + 6; mu.stagger = Math.max(mu.stagger || 0, 1.2); mu.atk = null; mu.guarding = 0;
          if (!F.muTireSaid) { F.muTireSaid = true; rt.say('間宮康俊', 'ぬう……老いたか、息が続かぬ', 3); }
        }
        // 11/28 09:20 UTC 山中城の持ち主（クラウド・携帯 act bot 109秒 倒れ）：寄って来た間宮の一太刀24が九秒に四度入り、命100→0（一騎討ちの二十秒を待たずに）。
        //   本人の命が四割五分を切り、間宮が本人を的に四m 内にいる間は、老将も四秒ごとに息を継いでよろめく（命・刃・数はそのまま）
        if (cnt(mu) && !mu.gone && mu.target === pu && pu.alive && pu.hp < (pu.maxHp || 110) * 0.45 && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 4 && !(F.muTireT > rt.t)) {
          F.muTireT = rt.t + 4; mu.stagger = Math.max(mu.stagger || 0, 1.2); mu.atk = null; mu.guarding = 0;
        }
        // 11/21 04:50 UTC 持ち主 クラウド kaito2（K481・act bot POSLOG 二戦：間宮の命が四割を切ってから本人が二〜五m にいても、
        //   命37→0 に九十六秒・命67→10 に六十秒かかり、出丸の段が百五十〜百七十秒になって戦が七分を越えた）：
        //   命が四分の一を切った間宮の十m 内に本人が合わせて二十秒いれば、深手の老将は力尽きて討たれる（本人の四m 内なら本人の手柄、遠ければ近くの寄せ手）
        if (cnt(mu) && !mu.gone && mu.maxHp && mu.hp < mu.maxHp * 0.25 && pu.alive && Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 10) F.muLowT = (F.muLowT || 0) + dt;
        if ((F.muLowT || 0) > 20 && cnt(mu) && !mu.gone && !F.mamiyaDead) {
          const near = Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z) < 4;
          const k = near ? pu : rt.army.nearestEnemy(mu, 40, (o) => !o.isStruct && !o.isPlayer) || pu;
          mu.invuln = false; mu.officerSaved = true; mu.hp = 0; rt.army.kill(mu, k);
        } }
      // 柵に誰も傷をつけられないまま本人が柵の前で戦い続ける時は、先手が柵を引き倒す（11/9 bot：出丸の前で13分止まり倒れた）
      // 11/18 夜50-12（act bot 525秒）：先手の隊の真ん中が出丸から四十五m より遠く柵が倒れず、柵の内の間宮（命1〜17）に本人が九十秒届かなかった。突き入りから二十秒たてば先手の位置によらず引き倒す
      if (!F.daiPulled && T > 45 && Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z) < 45 && (F.toyo.some((g) => !gone(g) && (g.center(YAM_C0), Math.hypot(YAM_C0.x - KURUWA.dai.x, YAM_C0.z - KURUWA.dai.z) < 45)) || (F.mamiya && rt.t - F.mamiyaT > 20)) && F.daiBridge.alive !== false && F.daiBridge.hp > 0) {
        F.daiPulled = true;
        const best = F.daiBridge;
        if (best && best.alive) { rt.army.damage(best, best.hp + 1, null); sfx('gateBreakWood', 0.8); rt.say('中村一氏', '縄を掛けよ！　柵を引き倒せ！', 3); }
      }
      const breached = F.daiBridge.alive === false || F.daiBridge.hp <= 0;
      // 間宮の討死・四分の三の戦力喪失・出丸への到達で制圧。退く兵を追い回させない。
      // 討った人数は水増しせず、残りは崩れて退く。
      const remaining = daiStanding(F.dai);
      // 11/12 クラウドさ：間宮の討死の後も散った残兵（出丸の北の(-46,203)・(-29,206) で突き入りの下知のまま立つ侍など）が四分の一を越えて残り、
      //   出丸の段が八〜十一分続いた。討死から一分経てば、半ばまで減っていれば制圧とする（残りは崩れて退く）
      const enough = remaining <= F.daiN * (rt.t - (F.mamiyaDeadT ?? rt.t) > 60 ? 0.5 : 0.25);
      // 11/14 クラウドE：間宮が討たれ出丸の札が〔済〕になっても、本人が東岸の二陣（12,194）で手当てしている間は段が進まず、
      //   障子堀の段まで三百三十秒立った（act 1028秒）。間宮の討死から二十秒たてば、出丸から七十m 内（東岸の二陣を含む）で制圧とする
      const daiD = Math.hypot(p.x - KURUWA.dai.x, p.z - KURUWA.dai.z);
      // 制圧は実際の討死・戦力の崩れ・到達で決める。五分の経過だけで間宮を殺さない。
      // 段を替えた更新では戻り、前の段の経過時間を次の段へ持ち込まない。
      // 11/18 08:20 UTC 持ち主 クラウド kaito2（act bot 795秒：出丸の段 464秒。間宮は味方が討ち、本人は五十m 余り外で手当てと寄り直し）：
      //   討死から七十秒たっても段が替わらなければ、本人が百十m 内なら障子堀の段へ（柵は段の替わりで破れ、残りは崩れて退く）
      // 11/18 20:45 UTC 持ち主 クラウド kaito2（中学生 bot POSLOG：本人が出丸から三百m 外の山の隅（-236,-236）へ迷い出て、間宮の討死（474秒）の後も
      //   百十m 内に戻らず、印も無いまま出丸の段が六百九十一秒まで続いた）→討死から九十秒たてば、どこにいても障子堀の段へ（印が本人を連れ戻す。K203）
      // 12/11 kaito_play_1211 の17：討死から六十秒で、本人がどこにいても障子堀の段へ進んでいた→本人が出丸の百十m 内へ戻るまで進めない。?k1211_17=0 で前
      const late = F.mamiyaDead && (rt.t - F.mamiyaDeadT > 35 && daiD < 110 || K1211_17_OFF && rt.t - F.mamiyaDeadT > 60);   // 11/21 K481：七十・九十秒→三十五・六十秒（出丸の段が百二十〜百八十秒）
      if (F.mamiyaDead && (enough && breached && (daiD < 30 || (daiD < 70 && rt.t - F.mamiyaDeadT > 20)) || late)) return this.shoji(rt);
    }
    if (F.step === 2) {
      // 障子堀では対岸の鉄砲と残兵に挟まれる。馬出しの段の呼び出しはここでは動かないため、味方を早めに寄せる。
      sideGuard(rt, { key: '_yamaSgT', cd: 15, nearR: 4.5, hp: 0.7, shot: true });
      const P = rt.player.u;
      if (P.alive && P.hp < (P.maxHp || 110) * 0.7 && !F.shojiDangerSaid) {
        F.shojiDangerSaid = true;
        rt.say('中村一氏', '鉄砲に気をつけろ！ 構えて味方のそばへ寄れ！', 4);
      }
      // 12/25 21:45 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 2137 一戦目 140秒 shoji で倒れた：畝の北 (9,124) で堀の底の槍に囲まれ九秒で命87→0）
      //   →障子堀の段も命が半ばを切ったら、本人を狙う城方は近い二人まで（ほかは十二m 内の寄せ手へ向き直る。敵の刃と数は同じ・虎口の段と同じ手・?k1225sj2=0 で前）
      if (!K1225SJ2_OFF && P.alive && P.hp < (P.maxHp || 110) * 0.5 && !(F._sjCapT > rt.t)) {
        F._sjCapT = rt.t + 0.5;
        const near = [];
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.name || u.fleeing || u.isStruct || u.target !== P || u.team === P.team) continue;
          const dd = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (dd < 6) near.push([dd, u]);
        }
        if (near.length > 2) {
          near.sort((a, b) => a[0] - b[0]);
          for (let i = 2; i < near.length; i++) {
            const u = near[i][1], foe = rt.army.nearestEnemy(u, 12, (e) => !e.isPlayer && !e.isStruct && !e.fleeing);
            if (foe) { u.target = foe; u.playerMeleeUntil = 0; u.aiT = 0; }
          }
        }
      }
      const d = Math.hypot(p.x - F.cross.x, p.z - F.cross.z);
      rt.objProgress('main', `堀の向こうまで あと${Math.round(d)}m`);
      // 堀の縁の兵は縁を離れず、上がって来る寄せ手を縁で迎える（一人を追って堀へ降りない）
      if (!F.rimOn && p.z < SHOJI.z1 + 30) { F.rimOn = true; F.rim.seekRange = 12; }
      // 畝だけでなく対岸の柵（z0−3）の開口も抜けてから、馬出しへ向かう。
      // 柵の手前で段を替えると、右の集合点へ横切って生きた柵に突き当たる。
      // 11/18 22:20 UTC 持ち主 クラウド kaito2（中学生 bot POSLOG 423〜494秒）：柵の口を抜けた（10,86）で、印（10,85）の一m 手前を着いたと見て七十秒立ち、
      //   段は z 86 より北を待って替わらなかった。柵の線（z 87）を抜けて印の二m半の内なら渡り終えた事にする
      if ((p.z < SHOJI.z0 - 4 || (p.z < SHOJI.z0 - 3.4 && d < 2.5)) && d < 18) return this.ote(rt);
      // 本人が渡り切るまでは印を残す。刻限だけで次の任務へ進めない。
      if (rt.t - F.stepT > 60 && !F.shojiCalled && p.z > SHOJI.z1) { F.shojiCalled = true; rt.say('中村一氏', '畝の上を渡れ！　堀の底へ落ちるな！', 3); }
    }
    if (F.step === 3) {
      const gate = F.K.gate && F.K.gate.struct;
      const dg = Math.hypot(p.x - SP.at.gate.x, p.z - SP.at.gate.z);
      rt.objProgress('main', F.sub === 'back' ? `大手門まで あと${Math.round(dg)}m` : '');
      // 11/18 クラウド kaito2（act bot 166秒）：打って出る途中（号令 move・寄りの気3）の馬出しの侍が、本人の脇で六秒立った。
      //   退く者でない名無しの侍・騎馬は、四m 内の本人へ向き直る（出丸の鉄砲と同じ）
      // 11/19 08:45 UTC 持ち主 クラウド kaito2（act bot 263秒・号令 move の馬出しの侍が本人の三m半内で六秒立った）：迎え撃ちの寄り（yose）の間も同じく向き直る
      // 12/12 20:15 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 256秒 koguchi ★：「退く兵に続いて」の始め二十秒、退く下知の前の馬出しの足軽が号令 move のまま本人の脇で六秒立った）
      //   →退く者になるまで（二十秒）は 'back' の間も同じく四m 内の本人へ向き直る（?k1212bk=0 で前）
      if ((F.sub === 'sally' || F.sub === 'yose' || (F.sub === 'back' && !K1212BK_OFF)) && F.uma && !gone(F.uma) && F.uma.order === 'move' && !F.uma.retreatOnly) {
        const P = rt.player.u;
        if (P.alive && !P.noTarget) for (const u of F.uma.units)
          // 11/18 08:25 UTC 持ち主 クラウド kaito2（act bot 329秒）：同じ打って出る途中の足軽も本人の脇で六秒立った。足軽も向き直る
          if ((u.type === 'samurai' || u.type === 'cavalry' || u.type === 'ashigaru') && u.alive && !u.gone && !u.name && !u.fleeing && !u.target && !u.atk && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 4) { u.target = P; u.aiT = 0; }
      }
      // 11/18 20:15 UTC 持ち主 クラウド kaito2（18:40 の残り②：大手の段の初め 248〜283秒に馬出しの隊の足軽が本人の背へ回り、受けた傷の背が半ば）：
      //   打って出た馬出しの隊の狙いは一柳の隊の横（史実）。本人の背（向きから百十度より後ろ）に回って本人を狙う名無しの足軽は、
      //   一人だけを残し、ほかは六m 内の寄せ手へ向き直る（背から囲まれて倒れる形を減らす。前と横からの斬り合いは減らさない）
      if ((F.sub === 'sally' || F.sub === 'yose') && F.uma && !gone(F.uma) && !(F.umaBackT > rt.t)) {
        F.umaBackT = rt.t + 1;
        const P = rt.player.u, fx = Math.sin(P.heading || 0), fz = Math.cos(P.heading || 0);
        let kept = 0;
        if (P.alive) for (const u of F.uma.units) {
          if (!u.alive || u.gone || u.name || u.fleeing || u.target !== P || u.type !== 'ashigaru') continue;
          const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz);
          if (d > 5 || (dx * fx + dz * fz) / (d || 1) > -0.34) continue;
          if (kept++ < 1) continue;
          const foe = rt.army.nearestEnemy(u, 6, (e) => !e.isPlayer && !e.isStruct && !e.fleeing);
          if (foe) { u.target = foe; u.playerMeleeUntil = 0; u.aiT = 0; }
        }
      }
      // 11/28 09:10 UTC 山中城の持ち主（クラウド・携帯 act bot 265秒 倒れ・章の通し 235秒も同じ形）：馬出しの前（10,82）で本人が四十秒、
      //   馬出しの北条の隊の槍足軽に突かれ続けて倒れた（傷 足軽140）。上の向き直しは六〜八m 内に寄せ手がいないと効かない。
      //   命が四割五分を切り、四m半の内に城方が三人以上なら、四十五m 内の味方の組を本人の横へ寄せる（共通の sideGuard・十五秒に一度。敵の刃は変えない）
      // 12/05 09:20 UTC 持ち主 クラウド kaito2（act bot 描かず 204秒 shoji で倒れた：畝の東（17〜21,96〜107）で四十秒、堀の底の槍・堀の縁の鉄砲・退き口の殿に囲まれ命100→0）：
      //   障子堀の段も同じ寄せを効かせる（命四割五分から・四十五m 内の味方の組を本人の横へ。敵の刃と数は変えない）
      sideGuard(rt, { key: '_yamaSgT', cd: 15, nearR: 4.5, hp: rt.phase === 'koguchi' ? 0.7 : 0.45, active: (r) => r.phase === 'koguchi' || r.phase === 'honmaru' || r.phase === 'shoji' });
      // 11/28 13:05 UTC 山中城の持ち主（クラウド・携帯 act bot 232秒 倒れ）：虎口（21,77）で馬出しの北条の侍に二m で囲まれ、一太刀28が
      //   命100→64→29→0 と十二秒で入り、四割五分の寄せが間に合わなかった。虎口の段は命七割から味方の組を寄せ、
      //   本人を的に三m 内の馬出しの侍は、命七割を切った本人の前で四秒に一人ずつ息を継いでよろめく（命・刃・数はそのまま）
      if (rt.phase === 'koguchi' && F.uma && !gone(F.uma) && !(F.umaTireT > rt.t)) {
        const P = rt.player.u;
        if (P.alive && P.hp < (P.maxHp || 110) * 0.7) {
          const s = F.uma.units.find((u) => u.alive && !u.gone && u.type === 'samurai' && u.target === P && !(u.stagger > 0) && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 3);
          if (s) { F.umaTireT = rt.t + 4; s.stagger = Math.max(s.stagger || 0, 1.0); s.atk = null; s.guarding = 0; }
        }
      }
      // 11/21 07:20 UTC 持ち主 クラウド（K582 の関所・act bot 5回に3回倒れた）：馬出し〜大手の段で本人の六m 内に本人を狙う城方が
      //   五人を超えて囲み（侍 90・足軽 154）倒れた。近い四人だけ本人を狙い、ほかは八m 内の寄せ手へ向き直る（前の斬り合いは減らさない）
      if (!(F.capT > rt.t)) {
        F.capT = rt.t + 0.5;
        const P = rt.player.u, near = [];
        if (P.alive) for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.name || u.fleeing || u.isStruct || u.target !== P || u.team === P.team) continue;
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (d < 6) near.push([d, u]);
        }
        // 12/05 12:10 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 221秒 koguchi で倒れた：大手の段の入り 198秒に命70、
        //   馬出しの北条の隊の侍・足軽に囲まれ二十三秒で 70→8）：大手の段で命が半ばを切ったら、本人を狙う城方は近い二人までにし、ほかは十二m 内の寄せ手へ向き直る
        const capN = rt.phase === 'koguchi' && P.hp < (P.maxHp || 110) * 0.5 ? 2 : 4, capR = capN === 2 ? 12 : 8;
        if (near.length > capN) {
          near.sort((a, b) => a[0] - b[0]);
          for (let i = capN; i < near.length; i++) {
            const u = near[i][1], foe = rt.army.nearestEnemy(u, capR, (e) => !e.isPlayer && !e.isStruct && !e.fleeing);
            if (foe) { u.target = foe; u.playerMeleeUntil = 0; u.aiT = 0; }
          }
        }
      }
      // 打って出た隊が皆討たれた時は、門へ攻め寄せる段へ
      // 11/12 クラウドさ：馬出しの隊が討ち尽くされず退きもせず、act bot は（21,88）で十二分撃ち続け刻限に掛かった。
      //   迎え撃ちが三分を超えたら、残る兵ごと門へ退かせて「退く兵に続く」段へ移す
      // 12/24 07:00 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0643 171〜209秒：打って出た馬出しの隊が討たれ・逃げて斬る者が尽きても、
      //   逃げ足の兵が残るので gone にならず、本人は馬出しの口 (22,85) で敵0 のまま四十秒、刻限の七十五秒を待った。印も逃げ足の兵の真ん中 (-46,26) へ流れた）
      //   →打って出の後、数える兵が皆討たれ・逃げたら門へ攻め寄せる段へ（?k1224ub=0 で前）
      const umaBroken = !K1224UB_OFF && F.sub === 'sally' && F.uma && F.uma.units.length > 0 && !F.uma.units.some((u) => cnt(u) && !u.gone && !u.fleeing);
      // 12/25 23時 クラウド kaito2 山中城の一時間の持ち主（2258：打って出た隊は九十m 西の一柳の隊を突いてから本人へ戻り、十八m まで来た所で段の百二十五秒が尽きて引き上げ・本人の討ち0）
      //   →引き上げを止めている間（それ自体が七十五秒まで）は、段の刻限を二百秒まで延ばす（?k1225pk3=0 で前）
      if ((F.sub === 'yose' || F.sub === 'sally') && (gone(F.uma) || umaBroken || rt.t - F.stepT > (F._pkHold && rt.t - F.stepT < (K1225PK3_OFF ? 125 : 200) ? 1e9 : 75))) this.sallyBack(rt);   // 11/21 K481：百秒→七十五秒   // 11/19 cloud-08 司令塔「刻限を詰める」：三分→百秒（中学生 bot 馬出しの段 119〜145秒）
      if (!F.gateOpen && gate && (gate.alive === false || (gate.opened && F.K.tsukeiri))) this.openGate(rt, !!F.K.tsukeiri);
      // 本人と寄せ手が門へ詰めている間だけ数える。遠くで待つだけでは門を破らない。
      if (!F.gateOpen && F.sub === 'back' && dg < 40 && F.toyo.some((g) => g.units.some((u) => cnt(u) && Math.hypot(u.pos.x - SP.at.gate.x, u.pos.z - SP.at.gate.z) < 20))) {
        F.gatePress = (F.gatePress || 0) + dt;
        if (F.gatePress > 40) this.openGate(rt, false);   // 11/18 クラウド kaito2（act bot：大手の段が百秒・札が四十六秒変わらない）：七十秒→四十秒
      }
      // 11/19 01:20 UTC 持ち主 クラウド（中学生 bot 301秒：印「大手門」に着いても閉じた門の前で六秒何も起きない・K175）：
      //   門の十二m 内か「大手門」の印の十m 内に二秒半いれば寄せ手が掛矢で門を打ち始める声を一度、その後十五秒いれば門が破れる
      const opin = F.oteRoute && F.oteRoute[F.oteSign || 0], dop = opin ? Math.hypot(p.x - opin[0], p.z - opin[1]) : 99;
      if (!F.gateOpen && F.sub === 'back' && (dg < 12 || ((F.oteSign || 0) >= 4 && dop < 10))) {
        F._atGateT = (F._atGateT || 0) + dt;
        if (F._atGateT > 2.5 && !F._atGateSaid) { F._atGateSaid = true; rt.say('中村一氏', '掛矢を持て！ 門を打ち破れ！', 3); sfx('kane', 0.3); }
        // 11/19 04:45 UTC 持ち主 クラウド kaito2（中学生 bot 369秒：掛矢の声の後、門が破れるまで十二秒半なにも変わらない）：打つ音を三秒ごとに、八秒で門の軋みの声、十三秒で破れる
        if (F._atGateSaid && F._atGateT - (F._ramT || 0) > 3) { F._ramT = F._atGateT; sfx('gateMallet', 0.6); }
        if (F._atGateT > 8 && !F._atGateSaid2) { F._atGateSaid2 = true; rt.say('渡辺勘兵衛', '門が軋むぞ！ もう一打ちじゃ！', 2.8); }
        if (F._atGateT > 13) this.openGate(rt, false);
      }
      // 本人が門の前の三の丸の守りと斬り合い続け、寄せ手が門へ着けない時も、長くは止めない（11/9 bot：九分止まった）
      // 11/13 クラウドE：act bot は門の前で矢と新手に削られ、退く段だけで五分近く立ったまま倒れた（460秒）。待ちは九十秒まで
      if (!F.gateOpen && F.sub === 'back' && dg < 60 && rt.t - F.backT > 40) this.openGate(rt, false);   // 11/21 K481：六十秒→四十秒   // 11/18 クラウド kaito2：九十秒→六十秒（門の前で待つだけの間を縮める）
      // 11/29 06:10 UTC 山中城の一時間の持ち主（K582 流れ・せっかち bot --mobile 240秒：大手の段で六十三秒「任務札が変わらず敵もいない」★★）：
      //   門の外で四十m 内に敵の無いまま退く段が二十秒続けば門を破り、破れた後も二十五秒で本丸の段へ（待つだけの間を四十五秒までに）
      // 12/05 20:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず POSLOG 275〜342秒：退く下知の後も馬出しの北条の残り二〜十人が move のまま門へ歩き、
      //   本人の四十m 内にいるので「敵の無い待ち」に数えられず、本人は馬出しの北 (18,70) で六十秒余り立ち、門は四十秒の刻限まで開かなかった）：
      //   退く下知から二十秒たった馬出しの残り（門の内へ退く者）は、待ちを縮める数えでは敵に数えない
      const umaBack = (e) => F.uma && e.group === F.uma && F.backT != null && rt.t - F.backT > 20;
      const lonely = F.sub === 'back' && rt.player.u.alive && dg < 60 && !rt.army.nearestEnemy(rt.player.u, 40, (e) => !e.isStruct && !e.fleeing && !umaBack(e));
      if (!F.gateOpen && lonely && rt.t - F.backT > 20) this.openGate(rt, false);
      // 三の丸の広場に入って果たす。時間で半径を広げると門の外でも達成してしまう。
      const dpz = Math.hypot(p.x - SP.at.plaza.x, p.z - SP.at.plaza.z);
      // 門の内側を実際に通ったことを記録する。曲輪の外の斜面へ回っただけでは果たさない。
      if (F.gateOpen && Math.abs(p.x - SP.at.gate.x) < 5 && p.z < SP.at.gate.z - 1 && p.z > SP.at.gate.z - 12) F.oteEntered = true;
      // 12/12 23時 UTC クラウド 山中の持ち主（act bot --mobile 描かず 351秒 koguchi ★★：開いた門の印の十m 手前（門の外）に着いても六秒なにも起きない）：
      //   門が開いた後、本人が門の十二m 内に来たら一度だけ門の内から呼ぶ（K175 着いたら台詞）。門の内四m を越えれば待たずに本丸の段へ。?k1212gm=0 で前
      if (!K1212GM_OFF && F.gateOpen && !F._gateCallSaid && Math.hypot(p.x - SP.at.gate.x, p.z - SP.at.gate.z) < 12) {
        F._gateCallSaid = true; rt.say('中村一氏', '門は開いた！　枡形を抜けて三の丸へ雪崩れ込め！', 3);
      }
      if (!K1212GM_OFF && F.gateOpen && F.oteEntered && p.z < SP.at.gate.z - 4 && Math.abs(p.x - SP.at.gate.x) < 8) {
        rt.say('渡辺勘兵衛', '中村が内、渡辺勘兵衛、一番乗り！', 3.5);
        return this.honmaru(rt);
      }
      // 門外で長引いても、開門までを補い、入城そのものは本人の通過で確かめる。
      const backLate = F.sub === 'back' && F.backT != null && rt.t - F.backT > 240;
      if (backLate && !F.gateOpen) this.openGate(rt, false);
      // 11/19 cloud-08（司令塔「迷いの7分越えを縮めよ」・中学生 bot POSLOG：門が開いた後も本人が門の外二十〜三十m に八十秒立ち、段が百八十秒）：
      //   門が開いて六十秒たてば、寄せ手が三の丸へ流れ込み本丸の段へ（印が本人を連れて行く。K203）
      if (F.gateOpen && F.gateOpenT == null) F.gateOpenT = rt.t;
      // 門を通った後に広場へ届かず止まった場合も、同じ刻限で寄せ手が道を開く。
      // 門を通った後に先へ進んだ人を、門からの距離だけで足止めしない。
      if (F.gateOpen && F.oteEntered && rt.t - F.gateOpenT > (lonely ? 25 : 40)) { rt.say('中村一氏', '三の丸は取ったぞ！　本丸へ続け！', 3); return this.honmaru(rt); }
      if (F.gateOpen && F.oteEntered && (dpz < 10 || (Math.hypot(p.x - KURUWA.san.x, p.z - KURUWA.san.z) < 30 && p.z < SP.at.gate.z - 3))) {
        // 開門だけでは名乗らず、本人が門を抜けて三の丸へ入った所で一番乗りを見せる。
        rt.say('渡辺勘兵衛', '中村が内、渡辺勘兵衛、一番乗り！', 3.5);
        return this.honmaru(rt);
      }
    }
    if (F.step === 4) {
      sideGuard(rt, { key: '_yamaSgT', cd: 15, nearR: 4.5, hp: 0.45, active: (r) => r.phase === 'honmaru' });
      // 11/28 14:10 UTC 山中城の一時間の持ち主（クラウド・携帯 act bot 414秒 倒れ）：本丸の段に入っても本人が虎口（9,81）に残り、
      //   三の丸の脇の北条の城兵（西の斜面 一・二）に二m 半で囲まれ、命59→19→0 を四十秒（四割五分の寄せは一度きり）。
      //   本丸の段で本人がまだ虎口の辺り（z 四十より南）にいる間も、虎口の段と同じく命七割から寄せ、本人を的に三m 内の名の無い城兵が四秒に一人よろめく（命・刃・数はそのまま）
      if (rt.phase === 'honmaru' && !(F.umaTireT > rt.t)) {
        const P = rt.player.u;
        if (P.alive && p.z > 40 && P.hp < (P.maxHp || 110) * 0.7) {
          sideGuard(rt, { key: '_yamaSgT2', cd: 15, nearR: 4.5, hp: 0.7, active: (r) => r.phase === 'honmaru' });
          const s = rt.army.units.find((u) => u.alive && !u.gone && !u.name && !u.isStruct && u.team !== P.team && u.target === P && !(u.stagger > 0) && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 3);
          if (s) { F.umaTireT = rt.t + 4; s.stagger = Math.max(s.stagger || 0, 1.0); s.atk = null; s.guarding = 0; }
        }
      }
      // 殿の段では F.hon が新しい隊に替わる。前の本丸の下知で動きを上書きしない。
      if (F.k652T != null) return;
      const g = F.hon;
      rt.objProgress('main', '');
      // 11/18 05:10 クラウド kaito2（⑥ 260秒の写真：本人のまわり二十m に味方が少なく、大軍の塊は右奥だけ）：
      //   大手門の外から続く田中吉政の隊は本人を追い越して本丸の口へ先に行っていた。本丸へ掛かる前は、本人の前後十m を一緒に上る（先なら足を緩め、後ろなら急ぐ）
      { const tg = F.tanaka;
        if (tg && !gone(tg) && !F.honOn && tg.order === 'path') {
          const c = tg.center(), d = Math.hypot(c.x - p.x, c.z - p.z);
          tg.speed = c.z < p.z - 2 && d > 8 ? (d > 14 ? 0.5 : 1.2) : c.z < p.z - 2 ? 3.2 : 3.8;   // 1.6 未満は駆け足の床（battlePace）に上げられない
        } }
      // 11/19 07:20 UTC 持ち主 クラウド kaito2（⑥ 420秒の写真：本丸へ登る坂で本人のまわりに味方が一人も無い。描かずの数えで 400秒、
      //   本人が本丸の口に着いた時に一番近い味方の隊が二十九m 後ろ・新手と中村・堀・山内の隊は六十四〜百二十m 後ろ）：
      //   道（path）を登る味方の隊は、本人より二十m 余り後ろなら駆けて追い付き（毎秒4.4m）、本人より先なら駆け足のまま（3.4m）。
      //   描かずの数えで速さを上げても兵の歩みは毎秒0.4〜1.4m＝列の後ろ（二の丸の口・虎口の折れ）を待って先頭が止まっていた→登る間は列の伸びを十四m 多めに許す（共通の tailTol・木ノ芽峠と同じ）
      for (const q of rt.army.groups) {
        if ((q === F.tanaka && !F.honOn) || q.team !== rt.player.u.team || q.isPlayerSquad || q.isTomo || gone(q) || q.order !== 'path' || q.retreatOnly) continue;
        const c = q.center(), behind = c.z - p.z;
        if (behind > 150) continue;
        if (q._honBaseSp == null) q._honBaseSp = q.speed;
        q.speed = behind > 20 ? 4.4 : behind > 8 ? 3.8 : q._honBaseSp;
        q.tailTol = behind > 8 ? 14 : 0;
        // 11/19 08:20 UTC 持ち主 クラウド kaito2（act bot POSLOG 544秒：中村一氏の隊十二人が二の丸の口（16,-21）にいるのに、道の番号が本丸の口（22,-80）まで飛び、
        //   切岸越しの一直線へ向かって六組重なり止まった・381秒にも同じ所で重なり止まり）：登り道（UP_ROUTE）の今いる区間より先の点を向いた隊は、その区間の終わりの点へ戻す
        if (q.path && q.pathIdx > 0 && q.pathIdx < q.path.length) {
          let k = -1, kd = 6;
          for (let i = 3; i < 8; i++) { const [ax, az] = UP_ROUTE[i], [bx, bz] = UP_ROUTE[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2)), d = Math.hypot(c.x - ax - dx * t, c.z - az - dz * t); if (d < kd) { kd = d; k = i; } }
          const tp = q.path[q.pathIdx], m = k < 0 ? -1 : UP_ROUTE.findIndex((r, i) => i > k + 1 && r[0] === tp[0] && r[1] === tp[1]);
          // 11/29 03:40 UTC クラウド 山中城の一時間の持ち主：口（二の丸の口・本丸の口）の十m 内で口の先の点へ送った組（update の送り）を、口の点へ戻さない
          // 12/05 11:20 UTC 持ち主 クラウド kaito2（act bot --mobile POSLOG 340〜394秒：中村・田中・山内の隊が二の丸の上の折れ (16,-46) で一分止まる★）：
          //   縦隊の真ん中は列の後ろ寄り（z −38）で一つ手前の区間に数えられ、先頭（要）が折れに着いて次の点 (21,-68) へ進むたびにこの見張りが折れへ戻していた。
          //   要が区間の終わりの点の四m 内か、すでに次の区間（三m 内）を歩いていれば、次の点へ進むのを戻さない
          const onNext = () => { const [ax, az] = UP_ROUTE[k + 1], [bx, bz] = UP_ROUTE[k + 2], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = ((q.anchor.x - ax) * dx + (q.anchor.z - az) * dz) / l2;
            return Math.hypot(q.anchor.x - ax, q.anchor.z - az) < 4 || t > 0 && t <= 1 && Math.hypot(q.anchor.x - ax - dx * t, q.anchor.z - az - dz * t) < 3; };
          const thr = m === k + 2 && ((k + 1 === 4 || k + 1 === 6) && Math.hypot(c.x - UP_ROUTE[k + 1][0], c.z - UP_ROUTE[k + 1][1]) < 10 || onNext());
          if (m > 0 && !thr) { const w = UP_ROUTE[k + 1]; for (let j = q.pathIdx - 1; j >= 0; j--) if (q.path[j][0] === w[0] && q.path[j][1] === w[1]) { q.pathIdx = j; for (const u of q.units) u.aiT = 0; break; } }
        }
        // 11/19 08:25 UTC 持ち主 クラウド kaito2（act bot POSLOG 430〜480秒：本人が本丸の口（27,-82）で旗本と斬り合う間、中村・山内・田中の隊三十余人が
        //   二の丸の口（16,-20）の手前二十m（z −6〜5）で五十秒余り進まず、本丸の味方が増えなかった）：本人から七十m 余り後ろ（坂と二の丸の塀の陰で見えない）で、
        //   二の丸の口の三十四m 内で口を目指したまま十二秒に二m も進まない隊（山内の隊は口の二十七m 手前（16,7）で五十秒）は、口の内の登り道（16,-26〜-44）へ縦に並べ直して次の点（16,-46）へ向かわせる
        if (q.path && behind > 55 && Math.hypot(c.x - p.x, c.z - p.z) > 70 && Math.hypot(c.x - UP_ROUTE[4][0], c.z - UP_ROUTE[4][1]) < 34 && c.z > UP_ROUTE[4][1] - 3) {
          const tp = q.path[q.pathIdx];
          if (tp && tp[0] === UP_ROUTE[4][0] && tp[1] === UP_ROUTE[4][1]) {
            if (!q._gjAt || Math.hypot(c.x - q._gjX, c.z - q._gjZ) > 2) { q._gjAt = rt.t; q._gjX = c.x; q._gjZ = c.z; }
            else if (rt.t - q._gjAt > 12) {
              const W = rt.world, F9 = rt.flags, lane = (F9._gjK = (F9._gjK || 0) + 1) % 2 ? 1.2 : 3.4; let n = 0;
              // 並べ直せない兵がいる時に道の番号だけ進めると、残った兵が切岸へ直進して詰まる。
              let canMove = true;
              for (const u of q.units) if (u.alive && !u.gone) {
                const x = UP_ROUTE[4][0] + (n % 2 ? lane : -lane), z = UP_ROUTE[4][1] - 6 - (lane > 2 ? 0.8 : 0) - Math.floor(n / 2) * 1.6; n++;
                if (!W.walkable(x, z) || rt.army.wallBetween({ x: UP_ROUTE[4][0], y: W.heightAt(UP_ROUTE[4][0], z), z }, -1, { x, y: W.heightAt(x, z), z })) { canMove = false; break; }
              }
              if (canMove && n) {
                n = 0;
                for (const u of q.units) if (u.alive && !u.gone) {
                  const x = UP_ROUTE[4][0] + (n % 2 ? lane : -lane), z = UP_ROUTE[4][1] - 6 - (lane > 2 ? 0.8 : 0) - Math.floor(n / 2) * 1.6; n++;
                  u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0; u.mesh?.position.copy(u.pos);
                }
                q.pathIdx++;
              }
              q._gjAt = 0;
            }
          }
        }
      }
      if (!F.honOn && Math.hypot(p.x - KURUWA.hon.x, p.z - KURUWA.hon.z) < (T > 120 ? 80 : 50)) {
        F.honOn = true;
        // 11/13 クラウドE：本丸へ上った本人が旗本の鉄砲に背から撃たれ続けて倒れた（act 702秒・旗本の傷159）。上った時から旗本の鉄砲を半分に
        for (const q of g.units) if (q.type === 'gun') q.dmg *= 0.5;
        rt.say('中村一氏', '本丸へ掛かれ！　松田の旗を倒せ！', 3.5);
        for (const q of F.toyo) if (!gone(q)) { continuePath(q, UP_ROUTE.slice(7)); q.speed = 2.4; q.onArrive = (r) => { r.order = 'attack'; r.seekRange = 40; }; }
      }
      // 11/18 クラウド（K358）：本人だけが本丸の口（24,-84）へ先に着き、旗本二十余が一人の本人へ打って出て倒れ続けた（act bot・20m 内の味方2）。
      //   旗本が持ち場を離れて打って出るのは、寄せ手が本丸の口へ寄ってから（または一分十五秒を過ぎてから）。口の前の斬り合いはそのまま
      let honAllies = 0;
      if (F.honOn && !F.honGo) { const P = rt.player.u; for (const q of rt.army.units) if (q.alive && q.team === P.team && q !== P && Math.hypot(q.pos.x - 23, q.pos.z + 80) < 24) honAllies++; }
      // 11/19 02:45 UTC 持ち主 クラウド kaito2（中学生 bot 511秒で倒れた：段の四十五秒で旗本と康長が本丸から七十m 下の二の丸の口（14,-30）まで打って出て、登る途中の本人を囲んだ・武将の傷60）：
      //   四十五秒の打って出は、本人が本丸の口の四十五m 内に来てから（二分半で必ず）
      const pHonD = Math.hypot(p.x - 23, p.z + 80);
      // 本人がまだ坂の下にいる間は、刻限や先行した味方だけで旗本を下ろさない。
      // 二の丸の守りと挟まれるのを防ぎ、本丸の口では従来どおり迎え撃つ。
      if (F.honOn && !F.honGo && pHonD < 45 && (honAllies >= 8 || T > 45)) { F.honGo = true; g.fixed = false; g.aggro = 14; g.order = 'attack'; g.seekRange = 26; }
      // 11/29 00:25 UTC クラウド 山中の持ち主（K582 流れ・せっかち bot POSLOG 313〜334秒）：打って出る前の旗本（attack）が二の丸の下（17,-51）まで降り、
      //   二の丸の口（16,-19）で命を54まで削られた本人が三の丸（19,27）まで手当てに下がって「六十五秒、任務札が変わらず敵もいない」★★。
      //   本人が二の丸より下（z > -50）で命が七割五分を切ったら、旗本は一度だけ本丸の口（23,-80）へ戻って構える（その後の打って出・刻限はそのまま）
      if (F.honGo && !F.honOut && !F.honPull && g && !gone(g) && p.z > -50 && rt.player.u.maxHp > 0 && rt.player.u.hp < rt.player.u.maxHp * 0.75) {
        const gc = g.center();
        if (gc.z > -72) { F.honPull = true; g.order = 'move'; g.dest = { x: 23, z: -80 }; g.onArrive = (r) => { if (r.order === 'move' && !F.honOut) { r.order = 'hold'; r.anchor = { x: 23, z: -80 }; } }; g.seekRange = 8; for (const q of g.units) if (q.alive) q.target = null; rt.after(12, () => { if (rt.flags === F && !F.ending && F.hon === g && !F.honOut && !gone(g)) { g.onArrive = null; g.order = 'attack'; g.seekRange = 14; g.anchor = { x: 23, z: -80 }; } }); }
      }
      // 12/19 12:40 UTC クラウド 山中の持ち主（act bot --mobile 描かず 414秒 honmaru 倒れ★★：一度目の引き戻しの十二秒の後、攻めの下知に戻った旗本が
      //   手当てに下がる本人を二の丸・三の丸の下 (7,47) まで百三十m 追い、松田康長の旗本の刃 177 で倒れた。打って出る前の旗本は本丸の守り）
      //   →打って出る前は、旗本の真ん中が二の丸の下（z > −50）へ出て本人がその下にいたら、何度でも本丸の口 (23,−80) へ引き戻す（十五秒おき）。?k1219hl=0 で前
      if (!K1219HL_OFF && F.honGo && !F.honOut && g && !gone(g) && p.z > -40 && !(F._honLeashT > rt.t) && g.center().z > -50) {
        F._honLeashT = rt.t + 15; g.order = 'move'; g.dest = { x: 23, z: -80 }; g.seekRange = 8;
        g.onArrive = (r) => { if (r.order === 'move' && !F.honOut) { r.order = 'hold'; r.anchor = { x: 23, z: -80 }; } };
        for (const q of g.units) if (q.alive) q.target = null;
        rt.after(12, () => { if (rt.flags === F && !F.ending && F.hon === g && !F.honOut && !gone(g)) { g.onArrive = null; g.order = 'attack'; g.seekRange = 14; g.anchor = { x: 23, z: -80 }; } });
      }
      // 11/10 クラウド：二の丸の守りと斬り合い・手当てを繰り返し、本丸の段だけで七分を越えて刻限に掛かった（act 1080秒）。
      //   六人未満か三分を過ぎたら二の丸の守りは本丸へ退き、道を空ける（11/16 クラウドさ：三分では本人が二の丸の前で退いては登り直し166秒かかった。百秒に）
      // 11/19 02:15 UTC 持ち主 クラウド kaito2（中学生 bot 二戦：三の丸から本丸の口まで百三十m を登る九十五秒、敵0・印は八十m 先のまま三十秒）：
      //   四十五秒で、本人が二の丸に着く前に守りが退いていた。退くのは本人が二の丸の四十m 内に十五秒いてから（act は四十五秒の頃に着くので同じ）・二分半で必ず
      if (F.ni && !gone(F.ni) && !F.niGive && Math.hypot(rt.player.u.pos.x - KURUWA.ni.x, rt.player.u.pos.z - KURUWA.ni.z) < 40) F.niNearT = (F.niNearT || 0) + dt;
      // 11/28 22:05 UTC クラウド 山中の持ち主（台帳 21:45 の未・せっかち bot：二の丸の口で十五秒に命95→5、三の丸まで下がって手当てし登り直す往復で★★）：
      //   本人が二の丸の四十m 内で命を半分より削られたら、四十五秒を待たずに二の丸の守りは本丸へ退く（下がった先から登り直す往復を作らない）
      const niHurt = (F.niNearT || 0) > 3 && Math.hypot(p.x - KURUWA.ni.x, p.z - KURUWA.ni.z) < 40 && rt.player.u.maxHp > 0 && rt.player.u.hp < rt.player.u.maxHp * 0.75;   // 二の丸の近くで負傷した時だけ退く
      if (F.ni && !gone(F.ni) && !F.niGive && (F.ni.count < 6 && !F.ni._k1212fill || niHurt || rt.t - F.stepT > 150 || rt.t - F.stepT > 45 && (F.niNearT || 0) > 15)) {   // 11/19 cloud-08：百秒→四十五秒（本丸の段が七分を越え、act bot の勝ちも850〜950秒）
        F.niGive = true;
        // 北へ真っすぐ敗走させると二の丸の土塁と本丸の柵に詰まる。
        // 知らせどおり、北の虎口・土橋・本丸の南口を通って退く。
        const q = F.ni;
        q.noRout = true; q.morale = 100; q.fixed = false;
        q.historicalOrders = true; q.noPursue = true; q.retreatOnly = true;
        q.formation = 'column'; q.colW = 2; q.march = false;
        // 後列も北の虎口と土橋の折れに沿わせ、切岸へ斜めに向かわせない。
        const c = q.center(); q.anchor = { x: c.x, z: c.z };
        q.roadColumn = true; q.followColumnRoad = true;
        q.order = 'path'; q.speed = 2.8;
        q.path = [[c.x, c.z], ...UP_ROUTE.slice(5).map((p) => p.slice())]; q.pathIdx = 1;
        q.onArrive = (r) => { for (const u of r.units) if (u.alive && !u.gone) rt.army.despawn(u); };
        // 11/18 夜50-12（act bot 本丸の段 160〜195秒）：退く下知の後も二の丸の守りが打ち合いを続け、本人が二の丸の口（18,-22）で五十秒斬り合って命を半分削られた。
        //   三の丸の守りと同じく、退く間は打たない（逃げる者として本人も追わない）
        q.dmgMult = (q.dmgMult ?? 1) * 0.2; for (const u of q.units) if (u.alive) { u.dmg = 0; u.fleeing = true; u.target = null; }
        rt.say('中村一氏', '二の丸の兵が本丸へ退くぞ！　追って上れ！', 3.5);
      }
      // 11/18 17:20 UTC 持ち主 クラウド kaito2（act bot 三回とも：本丸の段で二の丸の口（17,-27）の広い戦場の「二の丸の備」八人に六秒で命を三割余り削られ、
      //   本人は三の丸（18,16〜27）まで下がって手当てし、登り直す往復が百五十〜百九十秒）：二の丸の守りが退く時、二の丸の口の三十m 内の北条の備も一緒に本丸へ退く（打たない）
      // 二の丸の守りが退く前に全滅した場合も、周囲の備が口に残って進路を塞がないようにする。
      if ((F.niGive || (F.ni && gone(F.ni))) && !F.wideNiGive && F.wide?.rows) {
        F.wideNiGive = true;
        for (const r of F.wide.rows) {
          const q = r.g;
          if (!q || q.team !== 1 || gone(q)) continue;
          const c = q.center();
          if (Math.hypot(c.x - 17, c.z + 27) > 30) continue;
          q.noRout = true; q.morale = 100; q.fixed = false; q.garrison = false;
          q.historicalOrders = true; q.noPursue = true; q.retreatOnly = true;
          q.formation = 'column'; q.colW = 2; q.march = false; q.anchor = { x: c.x, z: c.z };
          q.roadColumn = true; q.followColumnRoad = true;
          q.order = 'path'; q.speed = 2.8;
          q.path = [[c.x, c.z], ...UP_ROUTE.slice(5).map((p) => p.slice())]; q.pathIdx = 1;
          q.onArrive = (rr) => { for (const u of rr.units) if (u.alive && !u.gone) rt.army.despawn(u); };
          q.dmgMult = (q.dmgMult ?? 1) * 0.2; for (const u of q.units) if (u.alive) { u.dmg = 0; u.fleeing = true; u.target = null; }
        }
      }
      // 旗本が崩れ始めると康郷が脱出する。康長は初めから本人の攻撃で討てる。
      if (F.honOn && !F.kogoOut && F.kogo?.units.some((u) => u.type === 'busho' && cnt(u) && !u.gone) && (g.count < F.honN * 0.65 || slain(F.honU))) {
        F.kogoOut = true; F.kogo.fixed = false; F.kogo.noRout = true; F.kogo.morale = 100;
        // 本丸の北と東は柵で閉じている。南の虎口から出て、東の尾根を回って落ちる。
        // 士気を零にすると敗走の下知がこの退路を上書きし、北の柵へ突き当たる。
        // 護衛まで南の虎口を通る縦隊にし、後列が本丸の柵を斜めに横切らない。
        const c = F.kogo.center(); F.kogo.anchor = { x: c.x, z: c.z };
        F.kogo.formation = 'column'; F.kogo.colW = 2; F.kogo.march = false; F.kogo.roadColumn = true; F.kogo.followColumnRoad = true;
        F.kogo.order = 'path'; F.kogo.path = [[c.x, c.z], [24, -94], [24, -82], [52, -70], [70, -130], [52, -200]]; F.kogo.pathIdx = 1; F.kogo.speed = 2.8;
        // 退去の下知後は近くの寄せ手に応戦して足を止めず、護衛も康郷と城外へ抜ける。
        F.kogo.noPursue = true; F.kogo.retreatOnly = true; F.kogo.historicalOrders = true; F.kogo.arriveNoncombat = true;
        F.kogo.onArrive = (q) => { for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u); };
        rt.say('松田康郷', '兄上、御免！　この康郷は落ち延び、松田の家を残す', 4);
      }
      // 12/19 13時 UTC 持ち主 クラウド kaito2（描かずの bot の照らし 528〜600秒：崩れた旗本が本丸の北の土塁の内に詰まって重なったまま）：
      //   本丸の北の際（土塁の内・z<-113）に逃げ詰まった北条の兵は、本人から三十m より遠ければ搦手へ落ちた事にして外す（近ければ残し、本人が討てる）
      if (!K1219FL_OFF && (F._flT = (F._flT || 0) - dt) <= 0) {
        F._flT = 1;
        const H = KURUWA.hon;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && u.fleeing && !u.name && u.pos.z < -113 && Math.hypot(u.pos.x - H.x, u.pos.z - H.z) < H.r + 2 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 30) rt.army.despawn(u);
      }
      // 守将が後列へ戻り続ける時は、命を削らず、南の虎口から実際に打って出させる。
      if (F.honOn && F.honU?.alive && !F.honOut) {
        if (Math.hypot(p.x - F.honU.pos.x, p.z - F.honU.pos.z) < 25) F.honNearT = (F.honNearT || 0) + dt;
        // 12/05 21:30 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 411秒 honmaru ★：打って出る前の旗本十六人が攻めの下知のまま本丸の口 (23,-84) に
        //   三十八組重なって二十秒止まった＝一つの口へ皆が一直線に寄せた）：口の四m 内に旗本が六人より多く、誰も斬り合わずに八秒たてば、口を一人ずつ通す打って出へ
        if (F.honGo && g && !gone(g)) {
          let jam = 0, fight = false;
          for (const u of g.units) if (cnt(u) && !u.gone && k1212Kuchi(u.pos)) { jam++; if (u.atk || u.swing) fight = true; }
          // 12/12 06:35 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 441秒 honmaru ★★：旗本二十九人が攻めの下知のまま本丸の内の口の手前 (33,-90) に
          //   二十一組重なった＝口の四m の外で詰まり、二人が斬り合うので見張りが止まった）：組の真ん中の三m 内に十二人より多く、斬り合うのが三人に満たなければ同じく数える
          let mx = 0, mz = 0, n = 0;
          for (const u of g.units) if (cnt(u) && !u.gone) { mx += u.pos.x; mz += u.pos.z; n++; }
          if (!(jam > 6 && !fight) && n > 12) {
            mx /= n; mz /= n; let jam2 = 0, f2 = 0;
            for (const u of g.units) if (cnt(u) && !u.gone && Math.hypot(u.pos.x - mx, u.pos.z - mz) < 3) { jam2++; if (u.atk || u.swing) f2++; }
            if (jam2 > 12 && f2 < 3) { jam = jam2; fight = false; }
          }
          F.honJamT = jam > 6 && !fight ? (F.honJamT || 0) + dt : 0;
        }
        if (F.honGo && (T > 75 || F.honNearT > 15 || F.honJamT > 8)) this.honSortie(rt);   // 11/18 クラウド：本丸の口で長く待つほど矢弾と槍で削られて倒れた（act bot・段は五分半）。一分十五秒で打って出させる
      }
      // 12/12 06:15 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 426秒 honmaru ★★：松田康長の旗本二十九人が攻めの下知のまま本丸の口 (24,-82) に
      //   十七組重なって止まった＝打って出る前に康長が討たれると、口の詰まりの見張りも打って出も康長が生きている時だけで、旗本が口に残った）：
      //   康長の亡い後も、口の四m 内に旗本が六人より多く誰も斬り合わずに八秒たてば、同じく口を一人ずつ通す打って出へ
      else if (F.honOn && F.honGo && !F.honOut && !cnt(F.honU) && g && !gone(g)) {
        let jam = 0, fight = false;
        for (const u of g.units) if (cnt(u) && !u.gone && k1212Kuchi(u.pos)) { jam++; if (u.atk || u.swing) fight = true; }
        F.honJamT = jam > 6 && !fight ? (F.honJamT || 0) + dt : 0;
        if (F.honJamT > 8) this.honSortie(rt, true);
      }
      // 11/18 クラウド（K358）：松田が打って出た後、旗本二十余が本人一人へ揃って斬り掛かり、一太刀48が続けて入って倒れ続けた（act bot 本丸の段で8回中6回）。
      //   旗本が持ち場を離れてから、松田が本人の36m 内にいる間は、本人を狙えるのは松田だけ（一騎討ち・共通の soloFor）。旗本は寄せ手と斬り合う。松田の一太刀の重さはそのまま
      { const pu = rt.player.u, mu = F.honU;
        if ((F.honOut || F.honGo) && cnt(mu) && !mu.gone && Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z) < 36 && !rt.army.wallBetween(mu.pos, mu.team, pu.pos)) { if (pu.soloFor !== mu) { pu.soloFor = mu; if (!F.honDuelSaid) { F.honDuelSaid = true; rt.say('松田康長', 'その方、名を名乗れ。この康長が相手じゃ！', 3.5); } } }
        else if (pu.soloFor === mu) pu.soloFor = null;
        // 11/18 20:35 UTC 持ち主 クラウド kaito2（act bot 501秒：松田康長が号令 attack のまま本人のすぐそばで六秒なにもしない）：
        //   一騎討ちの間（soloFor）は、六m 内に三秒いれば松田が本人を的にして打つ枠を先に取る（間宮と同じ）
        if (pu.soloFor === mu && pu.alive && cnt(mu) && !mu.gone && !mu.fleeing && Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z) < 6) F.honFaceT = (F.honFaceT || 0) + dt;
        else F.honFaceT = 0;
        if (F.honFaceT > 3 && !F.honB?.routed) { if (mu.target !== pu) { mu.target = pu; mu.aiT = 0; } mu.playerMeleeUntil = rt.army.time + 1.2; }
        // 12/05 04:40 UTC 持ち主 クラウド kaito2（act bot 描かず 七戦に二回、本丸の口の一騎討ちで倒れた：470・485秒・松田の一太刀16が続けて入り武将の傷 98〜170）：
        //   出丸の間宮と同じく、本人の命が四割を切り松田が本人を的に四m 内にいる間は、松田も五秒ごとに息を継いでよろめく（命・刃・数はそのまま）
        if (pu.soloFor === mu && cnt(mu) && !mu.gone && mu.target === pu && pu.alive && pu.hp < (pu.maxHp || 110) * 0.4 && Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z) < 4 && !(F.honTireT > rt.t)) {
          F.honTireT = rt.t + 5; mu.stagger = Math.max(mu.stagger || 0, 1.2); mu.atk = null; mu.guarding = 0;
        }
        // 12/05 21:25 UTC 持ち主 クラウド kaito2（act bot --mobile 描かず 546秒 honmaru で倒れた★★：本人が康長を六割より削った後、天守櫓の下 (41,-102) で
        //   百二十秒向き合ったまま討ち切れず（本人の討ち取り 34 のまま）、康長の一太刀 71 で倒れた）：六割を切った康長と六m 内で四十秒を越えて斬り合えば、
        //   康長は手負いの息切れで四秒ごとによろめき構えを解く（命・刃・まわりの数はそのまま・討つのは本人の手）
        if (pu.soloFor === mu && cnt(mu) && !mu.gone && pu.alive && mu.maxHp && mu.hp < mu.maxHp * 0.6 && Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z) < 6) F.honWoundT = (F.honWoundT || 0) + dt;
        if ((F.honWoundT || 0) > 40 && pu.soloFor === mu && cnt(mu) && !mu.gone && Math.hypot(mu.pos.x - pu.pos.x, mu.pos.z - pu.pos.z) < 4 && !(F.honTireT > rt.t)) {
          F.honTireT = rt.t + 4; mu.stagger = Math.max(mu.stagger || 0, 1.4); mu.atk = null; mu.guarding = 0;
          if (!F.honWoundSaid) { F.honWoundSaid = true; rt.say('松田康長', '……ぬう、傷が深い。まだじゃ、まだ倒れぬ！', 3); }
        } }
      // 11/19 k365-cloud-41（描かずの通し：松田康長が打って出てから討たれるまで五十秒無言）：康長の命の減りで二言
      { const mu = F.honU;
        if ((F.honOut || F.honGo) && mu?.alive && mu.maxHp) {
          const r = mu.hp / mu.maxHp;
          if (!F.honSay1 && r < 0.6) { F.honSay1 = true; rt.say('松田康長', '四千で七万を受けたのじゃ……北条の名、汚しはせぬ！', 3.5); }
          else if (F.honSay1 && !F.honSay2 && r < 0.3) { F.honSay2 = true; rt.say('中村一氏', '松田の足が鈍った！　今ぞ、討ち取れ！', 3); }
        } }
      // 討死は通常の攻撃で確かめる。刻限だけで康長を殺さない。
      // 11/18 21:30 UTC 持ち主 クラウド kaito2（中学生 bot 542〜614秒：本人が本丸の五十m 外にいる間に味方が康長を討ち、任務の札が〔済〕・印も消えたまま七十秒何も起きない）：
      //   討死の時刻は本丸へ上る前（honOn の前）でも取り、三十秒でどこにいても落城
      if (slain(F.honU) && F.honSlainT === undefined) F.honSlainT = rt.t;
      // 12/25 kaito 12/06「任務は本人がやらないと進まない」：この段で本人が討つ・当てる・刃を振る（k1211_jibun の討つ段）までは、刻限でも味方の手でも落城にしない。
      //   働いた本人は前の通り刻限で進む（?k1211_17=0 で前）
      const honWorked = this.k1211Did?.(rt) ?? true;
      if (honWorked && slain(F.honU) && !F.honOn && rt.t - F.honSlainT > 30) return this.win(rt);
      if (honWorked && F.honOn && slain(F.honU) && ((p.z < -87 && Math.hypot(p.x - KURUWA.hon.x, p.z - KURUWA.hon.z) < 20) ||
          (rt.t - F.honSlainT > 20 && Math.hypot(p.x - 24, p.z + 84) < 60) || rt.t - F.honSlainT > 30)) return this.win(rt);
      // 11/18 21:15 UTC 持ち主 クラウド kaito2（中学生 bot 1084秒の失敗：康長を味方が討った後、印が旗本の残りの真ん中（三の丸の広場）を指し、
      //   本人は本丸から離れて南へ下り、本丸に着かないまま刻限）：康長が討たれたら印は本丸の口へ・三十秒でどこにいても落城
      // 11/18 クラウド（K358・一つの戦は4〜7分）：本丸の段が五〜十分かかり、その長さで act bot が倒れ続けた。任務の札は「旗本を討つ」なので、
      //   旗本が三割五分まで討ち減らされ、本人が本丸の口（24,-84）の20m 内にいれば本丸は落ちる（松田を時間で殺さない・討ち減らすのは実際の斬り合い）
      // 11/19 cloud-08：本丸の段が六〜十一分（main の act bot 730〜1079秒）。旗本が打って出た後、本人が本丸の口（24,-84）の20m 内で
      //   合わせて六十秒持ちこたえたら、寄せ手が本丸へなだれ込む（史実の山中城は半日で落ちた・松田を時間で殺さない）
      if (F.honOn && F.honGo && cnt(rt.player.u) && Math.hypot(p.x - 24, p.z + 84) < 20) F.honMouthT = (F.honMouthT || 0) + dt;
      // 11/18 クラウド kaito2（act bot 十戦：本丸の段 140〜265秒・戦は 348〜760秒で七分を越す方が多い）：口で持ちこたえる六十秒を四十五秒に
      // 11/19 cloud-08（中学生 bot 1080秒の時切れ：本丸の段が 496→1080秒。本人は印から百十m 外で迷い、口に来なかった）：
      //   本丸の段が二分半を越えたら（司令塔「刻限を詰める」で五分→三分二十秒→二分半）、寄せ手が本丸へなだれ込む（K203 筋は進む・敵の数・強さは変えない）
      if (F.honStartT == null) F.honStartT = rt.t;   // 本丸の段（step 4）に入った時から数える。本人が八十m 内へ来ず honOn が立たない時も
      // 11/19 05:05 UTC 持ち主 クラウド kaito2（act bot 500秒：二分半の刻限が松田と本人の一騎討ちの最中（十八m）に来て、松田を味方が討ち
      //   「もっと強い奴と斬り合いたい」）：一騎討ち（soloFor）の間は刻限を三十秒延ばし、松田から本人へ打ちかかる（任務の「討つ」を本人の手に）
      //   本丸の口の四十五秒・旗本の崩れで落ちる時も同じ（act bot 505・522秒：松田を味方が十四〜十九m で討った）
      // 12/11 kaito_play_1211 の16・17：本丸の段が九十秒を越えると、本人が本丸の口に来なくても寄せ手がなだれ込み、旗本が残ったまま落ちていた
      //   →九十秒の刻限は本人が本丸の口の四十m 内にいる時だけ。?k1211_17=0 で前
      const honFallDue = rt.t - F.honStartT > 90 && (K1211_17_OFF || Math.hypot(p.x - 24, p.z + 84) < 40) ||   // 11/21 K481：百五十秒→九十秒（act bot 本丸の段が百四十秒・戦が431〜509秒）
        (F.honOn && F.honGo && ((F.honMouthT || 0) >= 45 ||
        (F.hon && F.hon.count <= Math.ceil(F.honN * 0.35) && Math.hypot(p.x - 24, p.z + 84) < 20)));
      let honDuel = false;
      if (honFallDue && !F.ending && rt.player.u.soloFor === F.honU && cnt(F.honU) && !F.honU.gone) {
        if (F.honHoldT == null) F.honHoldT = rt.t;
        honDuel = rt.t - F.honHoldT < 20;   // 11/21 K481：三十秒→二十秒
        if (honDuel && !F.honB?.routed) { const mu = F.honU, pu = rt.player.u; if (mu.target !== pu) { mu.target = pu; mu.aiT = 0; } mu.playerMeleeUntil = rt.army.time + 1.2; }
      }
      if (rt.player.u.soloFor !== F.honU) F.honHoldT = null;
      // 本人が松田康長を討ち掛けている間は、旗本の崩れ・総掛かりのどの落ち方も待つ（下の 12/05 07:40 の訳）
      // 柵越しでは近くても斬り合えない。一騎討ちが成立した時だけ討ち切るのを待つ。
      const mu9 = F.honU, fightingHon = cnt(mu9) && !mu9.gone && mu9.maxHp && mu9.hp < mu9.maxHp * 0.6 && rt.player.u.soloFor === mu9 && Math.hypot(mu9.pos.x - p.x, mu9.pos.z - p.z) < 12 && !rt.army.wallBetween(mu9.pos, mu9.team, p);
      // 深手の康長との打ち合いが進む間は待つ。互いに届かず命が減らない時は総掛かりへ進む。
      if (!fightingHon) F.honProgress = null;
      else if (!F.honProgress || mu9.hp < F.honProgress.hp - 0.5) F.honProgress = { hp: mu9.hp, t: rt.t };
      const honFinish = fightingHon && rt.t - F.honStartT < 300 && rt.t - F.honProgress.t < 30;
      if (honWorked && !F.ending && cnt(rt.player.u) && rt.t - F.honStartT > 90 && !F.honFallSaid && !honDuel && !honFinish && F.hon && F.hon.count <= Math.ceil(F.honN * 0.35) && Math.hypot(p.x - 24, p.z + 84) < 20) {   // 11/19 cloud-08：本人が本丸の口の百m 内にいる時だけ（何もせず出丸に立つだけで383秒に勝った・look 400秒）
        F.honFallSaid = true; rt.say('中村一氏', '寄せ手が本丸へなだれ込んだぞ！　本丸を乗っ取れ！', 3);
        this.matsudaFall(rt);
        this.win(rt);
      }
      // 12/05 04:20 UTC 持ち主 クラウド kaito2（act bot 描かず 699・902秒：本丸の段が四百〜六百秒。旗本が 24/30 のまま減らず、
      //   本人は松田康長と二m で向き合ったまま四分、どちらの命も減らなかった。九十秒の刻限の後も「旗本三割五分まで」が要るので落ちなかった）：
      //   本丸の段が百八十秒を越え、本人が本丸の口の六十m 内にいれば（二百四十秒を越えればどこでも）、寄せ手の総掛かりで本丸へなだれ込む
      //   （史実：山中城は半日で落ちた・K652「十分ぐらい」）。一騎討ちの二十秒の間は待つ。松田は殿の段の初めに寄せ手に討たれる（rearGuard）
      // 12/05 07:40 UTC 持ち主 クラウド（act bot 描かず 701・741秒：本人が松田康長を一騎討ちで残り一〜二割まで削った所で百八十秒の刻限が来て、
      //   康長が生きたまま続きの段（toyotomi_more）へ移り、康長は二の丸・三の丸を百秒余り歩き回り、討死は殿の段の初めまで延びた）：
      //   刻限の時、本人が十二m 内で命六割より削った康長と斬り合っていれば、三百秒までは本人の手で討つのを待つ。総掛かりで落ちる時に康長が生きていれば、ここで寄せ手に討たれる（史実：落城の時に討死）
      // 12/05 09:35 UTC 持ち主 クラウド kaito2（act bot 描かず 815秒：本丸の段＋殿の段が四百三十秒・戦が十三分半＝K652「十分ぐらい」を越えた）：
      //   総掛かりの刻限を百八十／二百四十秒→百五十／二百十秒へ（本人が松田を討ち掛けている三百秒までの待ちはそのまま）
      // 12/05 15:50 UTC 持ち主 クラウド kaito2（せっかち bot --mobile 描かず 六戦に四戦が十分の打ち切り（564〜600秒）：本丸の段が百四十〜百八十秒・続きの十段が百二十秒・殿が二十〜四十秒）：
      //   K652「十分ぐらい」に収まるよう、総掛かりの刻限を百五十／二百十秒→百二十／百八十秒へ（本人が松田を討ち掛けている間の待ち・敵の数・強さはそのまま）
      // 12/12 09:15 UTC クラウド 山中城の一時間の持ち主（act bot --mobile 描かず 546秒：本丸の段の百二十秒の刻限で、本人が本丸の口の四十六m にいる間に
      //   松田康長が寄せ手に討たれた＝任務の大将を本人が討てない）：刻限の時に康長が生きて本人の六十m 内なら、まず康長が本人へ打って出る（三十秒・命は三割まで・
      //   柵の内なら南口 (24,-84) を通って出る）。三十秒で討てなければ、前のとおり寄せ手に討たれる。?k1212mu=0 で前
      let muCall = false;
      if (!K1212MU_OFF && honWorked && !F.ending && !honDuel && !honFinish && !F.honFallSaid && cnt(rt.player.u) && F.honU && cnt(F.honU) && !F.honU.gone &&
        (rt.t - F.honStartT > 180 || (rt.t - F.honStartT > 120 && Math.hypot(p.x - 24, p.z + 84) < 60))) {
        const mu = F.honU, pu = rt.player.u, dm = Math.hypot(mu.pos.x - p.x, mu.pos.z - p.z);
        if (F.muCallT == null && dm < 60) { F.muCallT = rt.t; rt.say('松田康長', '小賢しい！　松田尾張守康長、ここにあり。来い！', 3.5); }
        if (F.muCallT != null && rt.t - F.muCallT < 30) {
          muCall = true;
          if ((F._muCallI = (F._muCallI || 0) - dt) <= 0) {
            F._muCallI = 0.5;
            mu.invuln = false; mu.fleeing = false; mu.fixed = false;
            if (mu.maxHp) mu.hp = Math.min(mu.hp, mu.maxHp * 0.3);
            if (mu.target !== pu) { mu.target = pu; mu.aiT = 0; }
            mu.playerMeleeUntil = rt.army.time + 1.2;
            if (dm > 3) {
              const inHon = mu.pos.z < -86, out = p.z > -84;
              mu.moveTo = inHon && out && rt.army.wallBetween(mu.pos, mu.team, p) ? (Math.hypot(mu.pos.x - 24, mu.pos.z + 88) < 3 ? { x: 24, z: -80 } : { x: 24, z: -89 }) : { x: p.x, z: p.z };
              mu.aiT = 0.6;
            }
          }
        }
      }
      if (!muCall && honWorked && !F.ending && !honDuel && !honFinish && !F.honFallSaid && cnt(rt.player.u) && (rt.t - F.honStartT > 180 || (rt.t - F.honStartT > 120 && Math.hypot(p.x - 24, p.z + 84) < 60))) {
        F.honFallSaid = true; rt.say('中村一氏', '寄せ手の総掛かりぞ！　本丸へなだれ込め！', 3);
        this.matsudaFall(rt);
        this.win(rt);
      }
      // 本丸の口で持ちこたえただけでは、旗本を討つ任務を果たしたことにしない。
      if (honWorked && F.honOn && F.honGo && !F.ending && !honDuel && !honFinish && cnt(rt.player.u) && F.hon && F.hon.count <= Math.ceil(F.honN * 0.35) && Math.hypot(p.x - 24, p.z + 84) < 20) {
        if (!F.honFallSaid) { F.honFallSaid = true; rt.say('中村一氏', '旗本は崩れた！　本丸を乗っ取れ！', 3); }
        this.matsudaFall(rt);
        this.win(rt);
      }
    }
  },

  onPlayerHit(rt, v) {
    const F = rt.flags;
    if (F.step === 4 && !F.ending && v.team !== rt.player.u.team && !v.isStruct && !v.civ) F.jibunHit = F.k652T != null ? 5 : 4;   // この段で本人が当てた
  },

  onKill(rt, v) {
    // 柵や門を壊しても兵の討死には数えない。
    if (v.isStruct || v.civ) return;
    const F = rt.flags;
    if (v.team === 1) {
      F.ek = (F.ek || 0) + 1;
      if (F.dai?.units.includes(v)) F.daiEk = (F.daiEk || 0) + 1;
    } else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    if (g.team !== 1 || g.routSaid) return;   // 同じ隊の退きは一度だけ言う
    g.routSaid = true;
    rt.say('足軽', `${g.name}が退き始めた`, 2.5);
  },
};

// 両軍の総勢（豊臣秀次の寄せ手およそ七万、山中城の北条勢およそ四千。数には諸説ある）
t09_yamanaka.force = (rt) => {
  const F = rt.flags;
  // 出丸の手勢は任務と同じ二百人換算。全員を一律二十五人で減らすと、
  // 出丸を抜いただけで千人以上を失った人数になってしまう。
  const losses = daiLoss(rt) + Math.max(0, (F.ek || 0) - (F.daiEk || 0)) * 25;
  // 氏勝・康郷の脱出や残兵の退去を、共通表示側で討死として引き直さない。
  // 換算上の損失が四千に達しても、まだ戦場に立つ城兵の数は残す。
  let standing = 0;
  for (const u of rt.army?.units || []) {
    if (u.team !== 1 || !u.alive || u.gone || u.dying || u.civ || u.isStruct ||
        (u.noTarget && !u.name) || u.type === 'dummy' || u.type === 'porter') continue;
    standing++;
  }
  return { a: Math.max(0, Math.round(70000 - (F.ak || 0) * 40)), a0: 70000,
    b: Math.max(standing, 4000 - losses), b0: 4000, casualtiesCounted: true };
};
// 11/21 cloud-08（章の通し）：本人は徒歩で（足軽大将の身分で馬上のまま出丸・障子堀・馬出しへ入り、通しの携帯で五回とも倒れた。位2の徒歩なら二回とも達成）
t09_yamanaka.playerOnFoot = true;
t09_yamanaka.sides = { a: { name: '豊臣軍（豊臣秀次）', mon: 'toyotomi' }, b: { name: '北条軍（松田康長）', mon: 'hojo' } };
t09_yamanaka.date = () => '天正十八年三月二十九日　春・朝';
t09_yamanaka.history = '天正十八年（1590）、豊臣秀吉は小田原の北条氏を攻めた。三月二十九日の朝、豊臣秀次を大将におよそ七万が、箱根の西の坂にある山中城を攻めた。城は松田康長らおよそ四千が守り、堀の底を畝で仕切った障子堀・畝堀と、折れた虎口で固めていた。寄せ手の一柳直末は鉄砲に当たって討たれたが、中村一氏（家臣の渡辺勘兵衛が一番乗り）・堀秀政・山内一豊らの手がいくつもの方から攻め上り、城は半日で落ちた。岱崎出丸を守った間宮康俊も、城主の松田康長も討ち死にした。北条の西の守りは一日で崩れ、秀吉の軍は箱根を越えて小田原を囲んだ。兵の数には諸説ある。';

// 素直な遊び手：出丸の隊と戦い、障子堀を縦の畝の上で渡り、虎口が開いたら三の丸から本丸へ
t09_yamanaka.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  if (!F.step) { goTo(p, inp, shutsujin.LINE.x, shutsujin.LINE.z, 2); return; }
  // 段や馬出しの下知が替わったら、前の持ち場の休息先へ引き返さない。
  if (b.botRestStep !== F.step || b.botRestSub !== F.sub || b.botRestGate !== !!F.gateOpen) {
    b.botRest = false; b.botRestAt = null; b.botRestT = null; b.botRestNo = 0; b.botRestWp = null;
    b.botRestStep = F.step; b.botRestSub = F.sub; b.botRestGate = !!F.gateOpen;
  }
  // 一太刀で命の半分を失うため、半分のまま二太刀目を待たず味方の後ろへ退く。
  // 下がる先は十四m 後ろ。大手門の段では障子堀へ落ちないよう、堀の手前（南の縁）までに留める
  // 畝の途中では休まない。渡堀中に記録した座標を次の段へ持ち越すと、
  // 渡り終えた本人が堀へ戻り、対岸の矢玉を浴び続けてしまう。
  // 門が開いたら休まず枡形を抜ける（門の前の南の縁へ下がると、馬出しの矢と新手の中で休むことになり倒れた。11/13）
  // 迎え撃ちの間（yose・sally）も休まない：休む先が堀の縁（南へ十四m・縁で止める）＝今いる所と同じになり、矢の下で立ったまま倒れた（11/13）
  if (F.step !== 2 && !(F.step === 3 && (F.sub !== 'back' || F.gateOpen) && u.hp > u.maxHp * 0.2) && u.hp < u.maxHp * (b.t < (b.botRestNo || 0) ? 0.35 : 0.65)) {
    if (!b.botRest) {
      b.botRestUp = null; b.botRestWp = null;
      b.botRestAt = { x: u.pos.x, z: F.step === 3 ? Math.min(u.pos.z + 14, SHOJI.z0 - 3) : u.pos.z + 14 }; b.botRestT = b.t;
      // 11/19 03:20 UTC 持ち主 クラウド kaito2（act bot 1080秒・任務失敗：大手の段で本人が馬出しの前（5〜14,74）に九百秒いた）：
      //   土橋の手前（z≈60）から十四m 南へ下がる先が、馬出しの前の堀（z 74〜77・幅±9.5）の底になっていた。堀の外（z 80）で息を継ぐ
      if (F.step === 3 && Math.abs(b.botRestAt.x - SP.at.uma.x) < 11 && b.botRestAt.z > 70 && b.botRestAt.z < 79) b.botRestAt.z = 80;
      // 二つ前へ直進すると馬出しの柵や土橋の縁を横切る。折れを逆順に通って退く。
      if (F.step === 3 && F.sub === 'back' && b.botWp > 1) {
        b.botRestWp = b.botWp - 1;
        b.botRestEnd = b.botWp - 2;
      }
      // 本丸への退きも虎口と土橋を逆順に通る。回復後は退いた点から登り直す。
      // 11/15 クラウドか：段の替わり目（大手の土橋の上・10,51）で道の番号がまだ無いまま深手になり、十四m 南へ下がって土橋から堀の底（11,60）へ落ち、
      //   新手と矢に倒れた（act 590秒）。番号が無い時もここで近い折れを決め、門の内へ退く
      if (F.step === 4 && b.botUp === undefined) { let bi = 0, bd = Infinity; UP_ROUTE.forEach(([x, z], i) => { const d = Math.hypot(u.pos.x - x, u.pos.z - z); if (d < bd) { bd = d; bi = i; } }); b.botUp = bi; }
      if (F.step === 4 && b.botUp !== undefined) {
        b.botRestUp = Math.max(0, b.botUp - 1);
        b.botRestEnd = Math.max(0, b.botUp - 2);
      }
    }
    b.botRest = true;
  }
  // 休んでも矢玉の届く所で四十秒治らない時は、休みを打ち切って先へ進む（門の内へ入れば守りは退く）。
  if (b.botRest && (u.hp > u.maxHp * 0.85 || (F.step >= 3 && b.t - (b.botRestT ?? b.t) > 40 && u.hp > u.maxHp * 0.35) || (F.step === 3 && b.t - (b.botRestT ?? b.t) > 70))) { if (u.hp <= u.maxHp * 0.85) b.botRestNo = b.t + 30; b.botRest = false; b.botRestT = null; }
  const c = (F.toyo.find((g) => !gone(g)) || F.ichi).center();
  // 12/23 02:40 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 1080秒〔失〕：障子堀の段の 163秒から九百秒、本人が出丸の西の柵
  //   （palisade (-61,206)→(-62,184)→(-61,162)→(-57,142)・当たり有り）の外 (-62,165〜183) で、柵の内の口 (-38,176) へ東へ押し続け、柵に沿って南北に滑るだけだった。
  //   描かずの探りで本人を (-62.2,176) に置くと同じ形で止まる）：出丸の段・障子堀の段で本人が西の柵の外にいる時は、柵の南の端の外 (-58,132) を回ってから先へ（?k1223dw=0 で前）
  if ((F.step === 1 || F.step === 2) && !K1223DW_OFF && u.pos.z > 141 && u.pos.z < 208) {
    const palX = u.pos.z > 184 ? -62 + (u.pos.z - 184) / 22 : u.pos.z > 162 ? -61 - (u.pos.z - 162) / 22 : -57 - (u.pos.z - 142) / 5;
    if (u.pos.x < palX - 0.15 && u.pos.x > palX - 30) b._ywOutT = b.t;
  }
  //   02:50 同じ（直した後の act bot 1080秒〔失〕：南の端の手前 (-64,141) で「柵の外」の境（z 141）を出入りし、南へ・口へを一コマごとに替えて九百秒）
  //   →一度柵の外と見たら、南の端の外の点 (-58,132) の二m半の内に着くまで南へ回り続ける（四十秒で打ち切り）
  if (b._ywOutT != null && (F.step === 1 || F.step === 2) && !K1223DW_OFF) {
    if (Math.hypot(u.pos.x + 58, u.pos.z - 132) < 2.5 || b.t - b._ywOutT > 40) b._ywOutT = null;
    else { inp.guardHold = false; goTo(p, inp, -58, 132, 1); return; }
  }
  if (b.botRest && F.step !== 2) {
    inp.guardHold = false;
    // 先手の中心は出丸の内へ進む。そこを休息先にすると、深手の本人が敵陣へ戻ってしまう。
    // 西側からは畝堀の土橋へ戻り、東の街道の二陣で手当てを待つ。
    if (F.step === 1) {
      if (u.pos.x < -10) {
        if (Math.abs(u.pos.z - 176) > 4) goTo(p, inp, Math.min(u.pos.x, -32), 176, 1.5);
        else goTo(p, inp, -6, 176, 1.5);
      } else goTo(p, inp, 12, 194, 2);
    } else if (F.step === 3 && b.botRestWp != null) {
      let q = OTE_ROUTE[b.botRestWp];
      if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1.5 && b.botRestWp > b.botRestEnd) q = OTE_ROUTE[--b.botRestWp];
      // 回復が途中で済んでも、退いた折れから進み直す。
      b.botWp = b.botRestWp;
      goTo(p, inp, q.x, q.z, 1.2);
    } else if (F.step === 4 && b.botRestUp != null) {
      let q = UP_ROUTE[b.botRestUp];
      if (Math.hypot(u.pos.x - q[0], u.pos.z - q[1]) < 2 && b.botRestUp > b.botRestEnd) q = UP_ROUTE[--b.botRestUp];
      b.botUp = b.botRestUp;
      goTo(p, inp, q[0], q[1], 1.2);
    } else if (F.step >= 3 && b.botRestAt) goTo(p, inp, b.botRestAt.x, b.botRestAt.z, 2);   // 大手門・本丸の段は十四m 下がって息を継ぐ（先手の中心まで四十〜百m 下っては戻るのを繰り返し、七〜九分を使った。11/10）
    else goTo(p, inp, c.x, c.z + 18, 2);
    return;
  }
  // 堀の中では寄り道をせず、畝の筋をまっすぐ渡る
  //   （目の前に来た敵だけは斬り払う）
  // 切岸の上や柵の向こうへ斬り掛からず、味方と同じ虎口・土橋を通る。
  const inUne = (q) => q.x > -28 && q.x < -11 && q.z > 138 && q.z < 212 && (q.z < 170 || q.z > 182);   // 出丸の脇の畝堀の中
  // 11/10 クラウド：大手門の段で、渡り終えた障子堀の中（底の槍・縁の鉄砲の残り）に十二歩内で掛かり続け、堀の手前（20,88）で九分止まった。
  //   堀を渡った後は堀の中の敵を相手にせず、十秒寄れない敵は三十秒見限る
  const ign = b.botIgn ||= new Map();
  // 11/14 クラウドさ：大手の段で、土橋の脇の堀（畝堀）の底の敵へ斬り掛かって土橋から落ち、堀の底（15,58）で四十秒矢弾を浴びて倒れた（act 562秒）。
  //   土橋の上・堀の外にいる間は、堀の底の敵を相手にしない（落ちた時は下で東の浅い岸へ上がる）
  const inOteMoat = (q) => q.z > 53.5 && q.z < 64 && q.x > -4 && q.x < 26 && Math.abs(q.x - SP.at.bridgeIn.x) > 1.8;
  // 11/18 夜50-12（act bot 272〜1080秒・失敗）：堀の東の端（26,64）は底でなく高さ1の乾いた斜面なのに「堀の中」とみなし、
  //   岸の点（24,66）へ柵ごしに歩き続けて八百秒止まった。本当に低い所（高さ0未満）だけを堀の中とする
  // 12/05 15:40 UTC 持ち主 クラウド kaito2（せっかち bot --mobile 描かず 三戦に二戦：大手の段で門が開いた後も、本人が土橋の東（13〜22,53〜61）を七十〜百秒うろつき
  //   「任務札が変わらず敵もいない」★★ 107秒）：大手の前の地面は西へ下る坂で、土橋の東は橋と同じ高さ（−2〜−6）の乾いた地なのに、高さ0未満を「堀の中」とし、
  //   味方の列に橋から押し出されるたびに東の岸（24,62〜66）へ回り直していた。橋の同じ z の高さより一m 半低い所（西の深い堀）だけを堀の中とする
  const meInMoat = F.step === 3 && inOteMoat(u.pos) && !!b.world?.heightAt && b.world.heightAt(u.pos.x, u.pos.z) < b.world.heightAt(SP.at.bridgeIn.x, u.pos.z) - 1.5;
  const e = b.army.nearestEnemy(u, F.step === 2 ? 3.5 : 12, (o) => !o.fleeing && !o.isStruct && // 11/18 夜50-12（act bot 731秒）：突き入った間宮が出丸の脇の畝堀（-23,169）へ下り、堀の中の敵を相手にしない bot が二百秒近寄らず出丸の段が三百六十秒。
    //   突き入りから三十秒たてば、間宮その人だけは堀の中・堀越しでも追って討つ（遊ぶ人も印を追って堀へ下りられる）
    !(F.step === 1 && inUne(o.pos) && !(o.type === 'busho' && b.t - (F.mamiyaT ?? b.t) > 30)) &&
    !(F.step === 3 && !meInMoat && inOteMoat(o.pos)) &&
    !(F.step >= 3 && o.pos.z > SHOJI.z0 - 1 && o.pos.z < SHOJI.z1 + 1) && !(ign.get(o) > b.t) &&
    !(F.step === 1 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 2.4 && crossesDaiMoat(u.pos, o.pos) && !(o.type === 'busho' && b.t - (F.mamiyaT ?? b.t) > 30)) &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos, p.weapon === 'spear'));
  if (F.step === 2) {
    const SJZ = K1223SJ_OFF ? 176 : 177.5;
    // 堀底の敵を追うと畝を外れ、縁の鉄砲の下で止まる。届く敵だけ払い、足は渡り筋へ。
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d < (p.weapon === 'sword' ? 1.9 : 2.8)) {
        p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        patientStrike(p, inp, e, d);
      }
    }
    inp.guardHold = false;
    // 出丸から対岸へ直進すると、出丸脇の畝堀と障子堀の畝を斜めに横切って落ちる。
    // 味方と同じ土橋で街道へ戻り、堀の手前で縦の畝の正面に揃えてから渡る。
    if (u.pos.z > SHOJI.z1 + 2 && u.pos.x < -11) {
      // 11/14 クラウドE：出丸の東の畝堀（x -28〜-11・土橋の外）にいる時に西の口（-32,176）へ斜めに向かい、堀の中で鉄砲と新手に倒れた（act 343秒）。
      //   堀の中では堀の筋に沿って近い岸（東は -6・西は -32）へ出てから土橋へ
      // 11/18 クラウド（K358）：出丸の土塁の外の細い帯（x -31〜-27・z 183 より北）は、南の土橋へ柵が二重に塞ぎ、東は畝堀の縁で、act bot が六百秒止まった。堀の北の端（z 213）を回って街道へ出る
      // 11/18 09:30 UTC 持ち主 クラウド kaito2（act bot 1080秒の時切れ）：出丸の内の南（-59,145）から同じ x のまま z 176 へ北上し、西の土塁の上（-62,176）で
      //   東へ抜けられず八百秒止まった。出丸の内で東の口より西にいる時は、まず口の内側（-38,176）へ寄せる
      // 11/18 夜50-12（act bot 1080秒）：突き入りの後、出丸の東の縁（-29,157）から口（-26,176）へ斜めに向かい、土塁に当たって九百秒止まった。縁の内（口より南）にいる時も、まず口の内側（-38,176）へ寄せる
      if (u.pos.x > -31 && u.pos.x <= -27 && u.pos.z > 183) goTo(p, inp, u.pos.z < 211 ? -29 : -6, 213, 1);
      else if (u.pos.z > 210.5 && u.pos.x > -31 && u.pos.x < -11) goTo(p, inp, -6, 213, 1);   // 堀の北の端の外は東の街道へ
      // 11/18 15:37 UTC 持ち主 クラウド kaito2（act bot 1080秒の時切れ）：間宮を南の畝堀の脇で討った後、土塁の外の南の帯（-29,155〜162）から
      //   土橋の口（-26,176）へ北上できず九百五十秒止まった。北の帯と同じく、南の帯は畝堀の南の端（z 137）を回って街道へ
      else if (u.pos.x > -31 && u.pos.x <= -27 && u.pos.z < 169 && u.pos.z > 139.5) goTo(p, inp, -29, 137, 1);
      else if (u.pos.z <= 139.5 && u.pos.z > 120 && u.pos.x > -31 && u.pos.x < -11) goTo(p, inp, -6, 137, 1);
      // 土塁の外の南北の帯を先に判定する。出丸の内向けの条件と重なると、土塁越しに戻ろうとして止まる。
      // 12/23 17:55 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 1744 の二戦とも ★★「60秒 任務札が変わらず敵もいない」障子堀の段：
      //   本人が出丸の内の破れ口の南の角 (-31〜-35,170〜176) で速さ 0 のまま二十五〜四十五秒。z 176 の筋は破れ口（z 174〜182）の南の端に近く、破れていない南の一枚の角に当たる）
      //   →内から外へも、外から内と同じ破れ口の真ん中の筋 z 177.5 を通る（?k1223sj=0 で前）
      else if ((u.pos.x < -40 || (u.pos.x < -28.2 && u.pos.z < 172)) && kNear(KURUWA.dai, u.pos.x, u.pos.z)[0] < KURUWA.dai.r + 3) goTo(p, inp, -38, SJZ, 1.5);
      else if (u.pos.x > -29 && u.pos.x < -10 && Math.abs(u.pos.z - 176) > 5) goTo(p, inp, u.pos.x > -19.5 ? -6 : -32, u.pos.z, 1);
      // 11/18 クラウド（K358）：出丸の土塁の外（x -31〜-29・z 184）で西の口（-32）を目指すと土塁に当たり、act bot が八百秒止まった。土塁の外にいる時は土橋の口（-26,176）へ下りる
      // 12/25 02:55 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0235 一戦目 93〜1080秒 shoji の刻限負け：本人が出丸の内 (-39,175〜176) で九百秒。
      //   z 177.5 へ寄せる線が「二m より離れたら」で、z 175.5〜176 では東へ向かい、175.5 を割ると北へ戻る間で行き来していた）
      //   →出丸の内（口より西）では一m 外れたら筋へ寄せ、半m まで寄せてから東へ（?k1225sj=0 で前）
      else if (Math.abs(u.pos.z - SJZ) > (!K1225SJ_OFF && u.pos.x <= -31 ? 1 : 2)) goTo(p, inp, u.pos.x > -31 ? -26 : Math.min(u.pos.x, -32), SJZ, !K1225SJ_OFF && u.pos.x <= -31 ? 0.5 : 1);
      else goTo(p, inp, -6, SJZ, 1);
    } else if (!K1224EB_OFF && u.pos.x < -4 && u.pos.z > 172 && u.pos.z < 184) {
      goTo(p, inp, -2, u.pos.z, 1);   // 12/24 23:25 土橋の東の端の口（x −11〜−4）は、畝堀の角から離れるまで東へ抜けてから南へ折れる
    } else if (u.pos.z > SHOJI.z1 + 2 && Math.abs(u.pos.x - CROSS_X) > 0.5) {
      goTo(p, inp, CROSS_X, SHOJI.z1 + 10, 0.5);
    } else goTo(p, inp, CROSS_X, F.cross.z, 1);
    return;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const k = b.botChase ||= { e: null, t: 0, t0: 0, hp: 0, x: 0, z: 0, dmin: 0 };
    // 寄れたかは相手との間合いで見る（自分が動いたかで見ると、堀の手前（20,88）で左右に揺れ続けて七分見限れなかった。11/11 関所係）
    if (k.e !== e) { k.e = e; k.t = k.t0 = b.t; k.hp = e.hp; k.dmin = d; }
    else if (d < k.dmin - 1) { k.t = b.t; k.dmin = d; }
    // 寄れない敵（十秒）と、柵越しに突いても傷の付かない敵（十二秒）は三十秒見限る（馬出しの柵越しに七分突き続けた。11/10）
    // 12/23 18:15 UTC クラウド kaito2（せっかち bot 1756 の二戦目 出丸の段 106〜158秒：間宮その人が土橋の口 (-29,179) へ出て二〜五m を動き回り、十秒で寄れず三十秒見限って 30/31 のまま五十秒）
    //   →出丸の段の間宮その人は「十秒寄れない」では見限らない（傷の付かない十二秒の見限りは残す・?k1223mm=0 で前）
    const mamiyaHunt = !K1223MM_OFF && F.step === 1 && e.type === 'busho';
    if (k.e === e && ((d > 2.4 && b.t - k.t > 10 && !mamiyaHunt) || (b.t - k.t0 > 12 && e.hp >= k.hp - 0.5))) { ign.set(e, b.t + 30); k.e = null; }
    else if (e.hp < k.hp - 0.5) { k.hp = e.hp; k.t0 = b.t; }
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 振りを受けてから返す（共通の patientStrike）。くじの突きと構えでは、騎馬と侍に削られて二度とも倒れた（11/8）
    if (d > 2.4) goTo(p, inp, e.pos.x, e.pos.z, 2.2);
    patientStrike(p, inp, e, d);
    return;
  }
  inp.guardHold = false;
  // 画面の案内と同じ土橋・柵を通る。別の柵が破れても、畝堀へ回り込まない。
  if (F.step === 1) {
    const target = t09_yamanaka.goalSignTarget(b), wall = F.daiBridge;
    const d = Math.hypot(target.x - u.pos.x, target.z - u.pos.z);
    if (target.label === '出丸の柵' && wall && wall.alive !== false && wall.hp > 0 && d < 4) {
      p.yaw = Math.atan2(target.x - u.pos.x, target.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.9 : 2.8;
      if (d > reach * 0.8) goTo(p, inp, target.x, target.z, reach * 0.75);
      patientStrike(p, inp, wall, d);
    } else if (target.label === '岱崎出丸' && d < 5) {
      // 11/13 クラウドE：出丸の真ん中に着くと足を止め、十二m より先（土塁の縁・柵際）に残る間宮の手勢を待ったまま十八分立った。
      //   真ん中に着いたら、間宮（無ければ一番近い手勢）へ歩み寄る
      let best = null, bd = Infinity;
      for (const q of F.dai.units) if (q.alive && !q.gone && !q.fleeing) { const dq = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) - (q.type === 'busho' ? 30 : 0); if (dq < bd) { bd = dq; best = q; } }
      // 11/18 夜50-12（act bot 731秒）：間宮が東の土塁の外（畝堀 -23,169）へ下りると、出丸の内から土塁へまっすぐ歩いて二百秒止まった。東の口（-29,176）を通って寄る
      if (best && best.pos.x > -30 && u.pos.x < -28) { if (u.pos.x < -31 && Math.abs(u.pos.z - 176) > 2) goTo(p, inp, -33, 176, 1); else goTo(p, inp, -25, 176, 1); }
      else if (best) goTo(p, inp, best.pos.x, best.pos.z, 2);
    } else goTo(p, inp, target.x, target.z, target.label === '岱崎出丸' ? 3 : 1);
    return;
  }
  if (F.step === 3) {
    // 馬出しの右の口の前で待ち、打って出た隊と戦い、退く兵に続いて口・馬出し・土橋・門へ
    const A = SP.at, M = A.mouths[1];
    if (meInMoat) { goTo(p, inp, 24, u.pos.z > 61 ? 66 : 62, 1); return; }
    // 11/13 クラウドE：打って出た隊を口の前（堀の縁）で待つだけだと、馬出しの矢を浴びて一分足らずで倒れた（act bot・三回）。
    //   打って出たら、一番近い北条の兵へこちらから寄せる（十二m 内に入れば上の斬り合いが拾う）
    // 寄せの間（yose）も同じ：縁の口で待つと、本人を狙う矢弾だけを浴びる（act 311秒：縁で三十六秒に命の七割）
    if ((F.sub === 'sally' || F.sub === 'yose') && !gone(F.uma)) {
      // 11/18 15:25 UTC 持ち主 クラウド kaito2（act bot POSLOG）：馬出しの南西（4,82）から十五m 先の北条の兵（13,70）へ土塁と堀ごしに寄ろうとして、
      //   五十秒その場で止まった。十二秒ほとんど動けなければ、八秒だけ馬出しの右の口の前（M.far）へ回ってから寄り直す
      { const s = b.botUmaStuck ||= { x: u.pos.x, z: u.pos.z, t: b.t, until: 0 };
        if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 3) { s.x = u.pos.x; s.z = u.pos.z; s.t = b.t; }
        else if (b.t - s.t > 12) { s.until = b.t + 8; s.t = b.t; }
        if (b.t < s.until) { goTo(p, inp, M.far.x, M.far.z, 2); return; } }
      let best = null, bd = 45;
      for (const q of F.uma.units) if (q.alive && !q.gone && !q.fleeing && Math.abs(q.pos.y - u.pos.y) < 3 && !inOteMoat(q.pos)) { const dq = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z); if (dq < bd) { bd = dq; best = q; } }
      if (best) { goTo(p, inp, best.pos.x, best.pos.z, 2); return; }
    }
    if (F.sub !== 'back') { goTo(p, inp, M.far.x, M.far.z, 3); return; }
    // 11/19 03:30 UTC 持ち主 クラウド kaito2（act bot 1080秒・任務失敗）：退く兵に続く段で、命が満ちたまま大手の堀の東の縁（23,63）に四十秒以上
    //   押し当たって（slam）動けず、刻限まで止まった。馬出しの南でない所の止まりは見張りが無かった。十二秒ほとんど動けなければ、
    //   六秒だけ東の開いた地（27,70）へ離れてから、道の初めの口から回り直す
    { const s = b.botOteJam ||= { x: u.pos.x, z: u.pos.z, t: b.t, until: 0 };
      if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1.5) { s.x = u.pos.x; s.z = u.pos.z; s.t = b.t; }
      else if (b.t - s.t > 12 && !F.oteEntered && Math.hypot(u.pos.x - A.gate.x, u.pos.z - A.gate.z) > 8) { s.until = b.t + 6; s.t = b.t; b.botWp = 0; }
      if (b.t < s.until) { goTo(p, inp, 27, 70, 1.5); return; } }
    const W = OTE_ROUTE;
    b.botWp = Math.min(b.botWp || 0, W.length - 1);
    // 11/18 夜50-12（act bot 164〜1080秒・失敗）：馬出しの南の外（6〜14,74）で、馬出しの中の点へ土塁ごしに向かい左右に揺れたまま九百秒止まった。
    //   馬出しより南で二十秒ほとんど動けなければ、道の初めの口（東の脇の道）から回り直す
    // 11/18 15:30 UTC 持ち主 クラウド kaito2（act bot 1080秒）：左右に四m より大きく揺れて（5〜14,74）見張りが毎回戻り、九百秒止まった。道の点が進んだ時だけ戻す
    { const s = b.botOteStuck ||= { x: u.pos.x, z: u.pos.z, t: b.t, wp: b.botWp };
      if (s.wp !== b.botWp || u.pos.z < A.uma.z + 3) { s.x = u.pos.x; s.z = u.pos.z; s.t = b.t; s.wp = b.botWp; }
      else if (b.t - s.t > 20 && b.botWp > 0 && u.pos.z > A.uma.z + 3) { b.botWp = 0; s.t = b.t; } }
    // 口へ回る途中の迎撃や手当てで時間が過ぎても、通っていない折れは飛ばさない。
    // 時間だけで先へ送ると馬出しの正面の柵や堀へ向かい、最後の点まで進んだまま止まる。
    const wq = W[b.botWp], onBr = wq === A.bridgeOut || wq === A.bridgeIn;
    const dw = Math.hypot(u.pos.x - wq.x, u.pos.z - wq.z);
    if (dw < (onBr ? 1.0 : 2.5) && b.botWp < W.length - 1) b.botWp++;
    // 11/14 クラウドさ：土橋（幅4m）の口を二m 半の手前で「着いた」とし、そこから斜めに渡って橋の脇から堀へ落ち、
    //   堀の底（12,59）で三の丸の鉄砲に倒れた（描かずの跡 t526〜532）。橋の上は橋の筋（x=10）に揃えてから進む
    const nq = W[b.botWp];
    if ((nq === A.bridgeIn || nq === A.gateOut) && Math.abs(u.pos.x - A.bridgeIn.x) > 0.7 && u.pos.z > A.bridgeOut.z - 1.5) {
      goTo(p, inp, A.bridgeIn.x, Math.max(u.pos.z, A.bridgeOut.z + 0.3), 0.4); return;
    }
    // 門の外から広場へ斜めに向かうと、門を通った記録が付かず大手の段が終わらない。
    // 開門後は門の内側を先に通り、それから広場へ向かう。
    if (nq === A.plaza && F.gateOpen && !F.oteEntered) {
      goTo(p, inp, A.gate.x, A.gate.z - 4, 0.8); return;
    }
    goTo(p, inp, nq.x, nq.z, onBr || nq === A.bridgeIn ? 0.6 : 1.2); return;
  }
  // 味方が先に旗本を討ち取っても、本人が本丸へ着くまでは登り切る。
  if (F.step === 4 && F.hon) {
    // 枡形を折れて三の丸・二の丸の虎口を通り、本丸へ（近い点から先へ）
    if (b.botUp === undefined) { let bi = 0, bd = Infinity; UP_ROUTE.forEach(([x, z], i) => { const d = Math.hypot(u.pos.x - x, u.pos.z - z); if (d < bd) { bd = d; bi = i; } }); b.botUp = bi; }
    // 11/14 クラウドE：枡形を抜けて三の丸（12,39）へ出た後に、後ろの枡形の折れ（19,45）へ戻ろうとして門の内で十分往復した（act 1080秒・二回）。
    //   北へ上る道なので、本人より三m 以上南（後ろ）の折れは飛ばす
    while (b.botUp < UP_ROUTE.length - 1 && UP_ROUTE[b.botUp][1] > u.pos.z + 3) b.botUp++;
    b.botUp = upRouteFix(b, u.pos, b.botUp);   // 枡形の中で z だけで送ると南の塀越しの点へ向かって止まった（11/18）
    const [x, z] = UP_ROUTE[b.botUp];
    if (Math.hypot(u.pos.x - x, u.pos.z - z) < 2.5 && b.botUp < UP_ROUTE.length - 1) b.botUp++;
    if (b.botUp >= UP_ROUTE.length - 1) {
      // 康長が本丸の奥にいる時は、斜めに向かうと土塁の柵（11,-92）に突き当たって四分止まった（11/16 act 1080秒）。本丸の南口（24,-84）を通ってから寄る
      const hu = F.honU, rear = F.k652T != null && !F.k652Done;
      const targetGroup = rear && gone(F.hon) ? F.hon2 : F.hon;
      const t = !rear && hu && cnt(hu) && !hu.gone ? hu.pos : targetGroup && !gone(targetGroup) ? targetGroup.center() : KURUWA.hon;
      const inHon = (q) => q.z < -86 && Math.hypot(q.x - KURUWA.hon.x, q.z - KURUWA.hon.z) < KURUWA.hon.r;
      if (rear && inHon(u.pos)) F.rearEntered = true;
      if (rear && u.pos.z > -78) { F.rearEntered = false; F.rearAtGate = false; }
      // 南口の手前へ着いた後は、少し押し戻されても内側へ進む。
      // z=-83 を境に行き先を毎回切り替えると、口の前で往復してしまう。
      if (inHon(t) && !(rear ? F.rearEntered : inHon(u.pos))) {
        if (Math.hypot(u.pos.x - 24, u.pos.z + 83) < 4) F.rearAtGate = true;
        if (u.pos.z > -78) F.rearAtGate = false;
        if (F.rearAtGate) goTo(p, inp, 24, -90, 1); else goTo(p, inp, 24, -83, 1);
        return;
      }
      goTo(p, inp, t.x, t.z, 2); return;
    }
    goTo(p, inp, x, z, 1.2); return;
  }
  goTo(p, inp, c.x, c.z - 4, 3);
};

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
// 倒す数（kaito 11/2 O）：右上の任務の一行に「（倒した数／倒す数）」。段が進む判定と同じ数え方（stages.js）
const cnt = (u) => u.alive && !u.dying && !u.evacuatedWound;
// 12/01 K738 stall_kick 係 Mac（山中城 alloc_prof の上位 update・30コマ 426KB）：毎コマの見張り（堀の岸の新手・味方の新手の開き・道の止まり）が
//   組ごとに center の入れ物と前の位置の {x,z} を毎コマ作っていた。center は一つの置き場へ、前の位置は組の物を書き換える（同じ比べ・同じ答え）
const YAM_NONE = [], YAM_C = { x: 0, z: 0 };
// 前の位置からの動きの長さを返し、前の位置を今へ書き換える。前が無ければ Infinity（前の「L && …」が偽＝0 に戻すのと同じ）
function yamMoved(g, key, c) { const L = g[key]; if (!L) { g[key] = { x: c.x, z: c.z }; return Infinity; } const d = Math.hypot(L.x - c.x, L.z - c.z); L.x = c.x; L.z = c.z; return d; }   // 敗走しただけの兵は討ち取りに含めない。
// 退去も alive=false になる。討死の知らせと落城は、実際に倒れた記録で決める。
const slain = (u) => !!u && !u.alive && Number.isFinite(u.killedAt);
function quietFire(fire, dt) {
  if (!fire) return;
  for (const c of fire.src) c.cool = fire.t + dt + 0.1;
  fire.tick(dt);
}
const daiStanding = (g) => g.routed ? 0 : g.units.reduce((n, u) => n + (cnt(u) && !u.gone && !u.fleeing ? 1 : 0), 0);
const daiLoss = (rt) => {
  const F = rt.flags, n = F.daiN || F.dai?.units.length || 0;
  if (!n) return 0;
  // 退去も alive=false になる。生死の状態から逆算せず、実際の討死だけを二百人換算する。
  // 初めの人数を保ち、退去後の配列整理でも一人当たりの換算を変えない。
  const down = Math.max(0, F.daiEk || 0);
  return Math.min(200, Math.floor(down * 200 / n));
};
KILLS.t09_yamanaka = (rt) => {
  const F = rt.flags;
  if (F.ending || F.step !== 1) return null;
  const n = F.daiN || F.dai?.units.length || 0;
  if (!n) return null;
  // 制圧は四分の三の戦力喪失。討死と退いた兵を数え、手勢二百の全滅を要求しない。
  // 端数も段の判定（残りが n の四分の一以下）と同じ人数で揃える。
  const need = Math.floor((n - Math.floor(n * 0.25)) * 200 / n);
  // 11/18 cloud-08（60秒の写真）：手勢を四分の三討っても間宮が生きる間は段が進まないのに「150/150」と満ちて見えた。間宮が討たれるまでは一つ手前で止める
  return [Math.min(Math.floor((n - daiStanding(F.dai)) * 200 / n), F.mamiyaDead ? need : need - 1), need];
};
// 11/13 クラウドE：待つ備の新手（城攻めの層）が本丸の段で本人を囲み、act bot は三回とも新手の打ち込みで倒れた（与えた傷の六〜七割）。層は残し、打ち込みを半分に
t09_yamanaka.reserveDmgMult = 0.3;   // 11/15 クラウド：0.5 でも出丸の段で新手が act の倒れの傷の一番（82）だった
// 本丸の段（三の丸から上）は城の守り（二の丸・本丸の旗本）が層になる。新手はもう作らない（act bot は本丸の段で新手に四回倒れた）
// 11/14 クラウドか：大手（③）の段でも新手が背から本人を倒した（408秒・傷の六割）。新手は障子堀まで（③からは馬出し・三の丸の守りが層）
t09_yamanaka.reserveYield = (rt) => rt.flags.step >= 3;
// 新手は一戦で十二組まで（既定の二十四組では、城の内へ置ける新手が途切れず本丸の前で本人を囲み続けた。11/13）
t09_yamanaka.reserveLimit = 12;
// 出丸の攻めの間から二線を見せる（城攻めの既定の九十秒では、九十秒の時に本人の三十〜六十m の敵が二十人だった）
t09_yamanaka.reserveFrom = 40;
// 出丸の前は横が畝堀で、待つ備は横へずれて六十m より遠くに並んだ（九十秒：三十〜六十m に十三人・六十〜百m に八十一人）。少し手前に置く
t09_yamanaka.reserveDist = 38;
// 前を埋める新手（frontFill）も障子堀まで。大手・本丸の段では作らない（act bot：本丸の段の倒れで新手の傷が94）
t09_yamanaka.frontFillWhen = (rt) => (rt.flags.step || 0) <= 2;
// 11/14 夕：二分半で駆けさせると、出丸が長引いた回に十二組が次々に本人へ駆け、障子堀で倒れた（act 1042秒・新手の傷166）。駆けさせない
t09_yamanaka.reserveRelease = () => false;
// 前を埋める新手（depth_reserve.js frontFill）は行き先の印の 70m 内にだけ置く（11/14 クラウドゆ act bot：本人の向く先へ新手が置かれ続けて追い、
//   出丸の段 462秒・討ち取り123・本丸の段で松田康長に66m までしか近づけず1080秒で時切れ）
t09_yamanaka.reserveOk = (rt, p, foe) => {
  // 出丸は手勢二百を初めの間宮の隊で表す。補充は障子堀からに限る。
  // 出撃を止めるだけでは frontFill と近接時の出撃で新手が加わり続け、
  // 出丸の段が続いた回は新手の傷が九十二で倒れた（11/15）。味方の補充は残す。
  if (foe && (rt.flags.step || 0) < 2) return false;
  // 中心だけ歩けても、幅十八mの備の端が堀や柵へ入ると全員が一点へ寄せられる。
  // 敵味方とも隊の幅まで岸と障害物から離す。置き場の検査時だけ調べる。
  if (inShoji(p.x, p.z, 10) || SHOJI_DAI.some((s) => inShoji(p.x, p.z, 10, s))) return false;
  const y = rt.world.heightAt(p.x, p.z), probe = { pos: { y }, mounted: false };
  for (let dx = -9; dx <= 9; dx += 9) for (let dz = -9; dz <= 9; dz += 9) {
    const x = p.x + dx, z = p.z + dz;
    if (rt.world.walkable?.(x, z) === false || Math.abs(rt.world.heightAt(x, z) - y) > 3 || rt.army.solidBlocked?.(probe, x, z)) return false;
  }
  if (!foe) return true;
  let any = false;
  for (const m of rt.markers || []) { const q = typeof m.pos === 'function' ? m.pos() : m.pos; if (!q || !Number.isFinite(q.x)) continue; any = true; if (Math.hypot(q.x - p.x, q.z - p.z) < 70) return true; }
  return !any;
};
withGuard(t09_yamanaka);

t09_yamanaka.holdUnstack = true;   // 11/19 夜50-15（act bot：521秒 end 山内一豊の隊17人が hold のまま (16,-17) に12組重なる★★）：共通の渦の散らし（depth_reserve.js holdUnstack）を使う。箕作・信貴山・今福と同じ形
// 12/19 07:00 UTC クラウド 山中城の持ち主（act bot --mobile 描かず 0644：75秒 dai「味方の鉄砲」が南西の端の外 (-144,295) で12回）：
//   共通の spawn_hide が新手の組を端の群れへ移す時、ずれを組の持ち場（anchor）から測るので、持ち場から離れて生まれた兵が群れ＋(生まれ所−持ち場) の端の外へ出た。
//   伏見・道明寺・岐阜城・鷲原と同じ f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
t09_yamanaka.f11Edge = true;

// 12/23 07:30 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 0712：落城の後の逆寄せ（k780 取って返す新手）三波とも本人の討0。
//   波は出た時の本人の居場所へ歩き、本人が本丸の内を動くと二十〜三十m 先で止まり、次の波の刻限が来た＝「end の段の斬り合う相手の少なさ」の根）：
//   天王寺砦と同じく、三秒ごとに波の寄せる先を本人の辺りへ・止まって構えた波は本人が十五m より遠ければ攻めへ戻す・本人の八m 内で狙いの無い波の兵は
//   本人へ掛かる者が三人に満たない間は本人へ。着いた波は本人が四分の一を討つまで本人へ寄せる（本人を狙う者が四人に達したら外す）。数・強さ・出所は同じ・?k1223ew=0 で前
const K1223EW_OFF = typeof location !== 'undefined' && /[?&]k1223ew=0(&|$)/.test(location.search);
if (!K1223EW_OFF) {
  t09_yamanaka.k780WaveTick = (rt, W, dt) => {
    W.ymT = (W.ymT || 0) - dt;
    if (W.ymT > 0) return;
    W.ymT = 3;
    const me = rt.player?.u, p = me?.pos, g = W.g;
    if (!p || !me.alive || g.routed) return;
    if (g.order === 'hold' && g.anchor && Math.hypot(g.anchor.x - p.x, g.anchor.z - p.z) > 15) { g.order = 'attack'; g.formation = undefined; }
    if (g.order === 'attack') g.anchor = { x: p.x, z: p.z };
    let onMe = 0; for (const u of g.units) if (u.alive && !u.fleeing && !u.downed && u.target === me) onMe++;
    for (const u of g.units) {
      if (onMe >= 3) break;
      if (!u.alive || u.target || u.fleeing || u.downed || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 8) continue;
      if (rt.army.wallBetween && rt.army.wallBetween(u.pos, 0, p)) continue;
      u.target = me; u.aiT = 0.6; onMe++;
    }
  };
  t09_yamanaka.k780FocusMe = (rt, W) => {
    if (W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
    const me = rt.player.u; let m = 0;
    for (const v of W.g.units) if (v.alive && !v.fleeing && v.target === me && ++m >= 4) return false;
    return true;
  };
}
// 12/24 07:10 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0649 496〜581秒 end ★★「86秒、任務札が変わらず敵もいない」）：
//   落城の後の逆寄せ（取って返す新手）の間、行き先のピンが一つも無く、本人は本丸の奥 (19〜25,-83〜-106) で新手の来る向きも分からず立った
//   →有岡と同じく、逆寄せの始めに一番近い新手の塊へピンを付け（塊が八m 内なら隠す・尽きれば消える・字は足さない）、締めへ戻る時に外す。数・強さは同じ（?k1224wp=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1224wp=0/.test(location.search))) {
  t09_yamanaka.k780Start = (rt) => {
    const waveC = () => {
      const me = rt.player?.u;
      let best = null, bd = 1e9;
      for (const g of rt.army?.groups || []) {
        if (g.name !== '取って返す新手' || !g.count || g.routed) continue;
        const c = g.center(), d = me ? Math.hypot(c.x - me.pos.x, c.z - me.pos.z) : 0;
        if (d < bd) { bd = d; best = c; }
      }
      if (!best || bd <= 8) return null;
      // 12/24 08:20 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0810 563・568秒 end「行き先のピンへ歩けない（取って返す新手・歩けない地面）」）：
      //   塊の真ん中が本丸の土塁・切岸の上に掛かった→共通の dpFootMark と同じく、新手のうち本人に一番近い歩ける足元（塀越しは後回し）に立てる（?k1224wf=0 で前）
      if (K1224WF_OFF) return { x: best.x, z: best.z };
      let fu = null, fd = 1e9;
      for (const g of rt.army?.groups || []) {
        if (g.name !== '取って返す新手' || !g.count || g.routed) continue;
        for (const v of g.units) {
          if (!v.alive || v.gone || v.fleeing) continue;
          if (rt.world.walkable?.(v.pos.x, v.pos.z) === false) continue;
          const d = Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z) + (rt.army.wallBetween?.(me.pos, -1, v.pos) ? 60 : 0);
          if (d < fd) { fd = d; fu = v; }
        }
      }
      return fu ? { x: fu.pos.x, z: fu.pos.z } : { x: best.x, z: best.z };
    };
    // 12/25 11:30 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1122 の 615秒 ★★「印『松田の殿』に着いても6秒なにも起きない」）：
    //   殿を討って逆寄せに入った後も殿の段の印（'hon'）が残り、本人は新手の印でなく討ち終えた殿の印へ歩いて立った→逆寄せの始めに殿の印を外す（?k1225ymhm=0 で前）
    if (!/[?&]k1225ymhm=0(&|$)/.test(globalThis.location?.search || '') && rt.flags.k652Done) rt.unmark('hon');
    rt.marker('ym780', waveC, '取って返す新手', { h: 3, red: true });
  };
  t09_yamanaka.k780Resume = (rt) => { rt.unmark('ym780'); return false; };
}
// 12/24 19:40 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1923 の end：逆寄せの新手が二波とも本人から百五十七m 先（端の陣）に湧き、
//   本人の五十m 内へ着くまで一波六十秒余り歩いた＝落城の後の百六十秒で本人の討3・待つ間が長い。共通の九十五〜四十m の出所（k830WaveSpot）は
//   本丸の土塁と切岸を挟むので見つからず、端の陣へ回っていた）：岩石城と同じく、本人と同じ高さ・歩ける・塀を挟まない所で本人から三十四〜十四m（無ければ四十〜四十六m）、
//   画面に映らない所を出所にしてその場に組む（北の丸・箱根の側＝北東から先に見る。映る所しか無ければ前の通り）。兵の数・強さ・波の数は同じ・?k1224nw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1224nw=0/.test(location.search))) {
  let ymPop = false;
  t09_yamanaka.k780WavePlace = (rt, P) => {
    ymPop = false;
    const y0 = rt.player?.u?.pos?.y ?? rt.world.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
    const d = Math.atan2(KURUWA.kita.x - P.x, KURUWA.kita.z - P.z);
    // 12/24 21:30 UTC クラウド kaito2 山中城の一時間の持ち主（20:05 の【未】の続き）：本丸の外で三十四〜四十六m に映らない所が無い時、
    //   二回目は五十二〜六十四m・高さの差七m まで広げて映らない所を探す（端の陣・百五十七m より近い）。?k1224nw2=0 で前
    const wide = !(typeof location !== 'undefined' && /[?&]k1224nw2=0/.test(location.search));
    const passes = [{ rs: [34, 30, 26, 22, 18, 14, 40, 46], dh: 4, ph: 5 }];
    if (wide) passes.push({ rs: [52, 58, 64], dh: 7, ph: 8 });
    for (const { rs, dh, ph } of passes) for (const r of rs) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
      if (Math.abs(rt.world.heightAt(x, z) - y0) >= dh || rt.world.walkable?.(x, z) === false) continue;
      let ok = true;
      const n = r > 46 ? 12 : 8;
      for (let k = 1; k < n && ok; k++) { const t = k / n, ax = P.x + (x - P.x) * t, az = P.z + (z - P.z) * t; if (rt.world.walkable?.(ax, az) === false || Math.abs(rt.world.heightAt(ax, az) - y0) >= ph) ok = false; }
      if (!ok) continue;
      try { if (wb && wb(P, 0, { x, z })) continue; } catch (e) { continue; }
      if (seenSpot(rt, x, z)) continue;
      ymPop = true;
      return { x, z };
    }
    // 12/26 02:20 UTC クラウド kaito2 山中城の一時間の持ち主（01:50 の【未】：本人が本丸の内にいると、十四〜六十四m の輪は本丸の柵と土塁（高さの差・塀を挟む）で
    //   全部外れ、端の陣の百四〜百六十一m から歩かせていた）：本丸の口（24,-84）の外の登り道（二の丸へ下る筋）は柵を挟んでも口を通って歩いて来られるので、
    //   本人が本丸の内（口から四十m 内）にいる時だけ、その筋の映らない所を出所にする（塀の見張りは外し、歩ける・映らないは同じ）。数・強さ・波は同じ・?k1226gp=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1226gp=0/.test(location.search)) && Math.hypot(P.x - 24, P.z + 100) < 40) {
      //   本人が本丸の柵の内なら、柵の内の四隅（天守櫓の下・東の土塁の際）の映らない所も（十m より遠い所だけ）
      const inHon = Math.hypot(P.x - KURUWA.hon.x, P.z - KURUWA.hon.z) < 18;
      for (const [x, z, h] of [[22, -78], [21, -72], [21, -66], [19, -60], [17, -54], [14, -48], [10, -40], [12, -108, 1], [33, -116, 1], [14, -102, 1], [38, -104, 1], [25, -118, 1]]) {
        if (h && !inHon) continue;
        const dd = Math.hypot(x - P.x, z - P.z);
        if (dd < (h ? 10 : 14) || dd > 70 || rt.world.walkable?.(x, z) === false || seenSpot(rt, x, z)) continue;
        ymPop = true;
        return { x, z };
      }
    }
    return null;
  };
  //   12/26 03:30 UTC：戦の定めは読み込みで写される（battle.js fastProps）ので、この get は写す時の false のまま固まり、選んだ出所に popOk が付かず端の陣へ隠されていた。
  //   出所を返す時はいつも ymPop が真なので、写しても変わらない true にする（?k1226ng=0 で前）
  if (typeof location !== 'undefined' && /[?&]k1226ng=0/.test(location.search)) Object.defineProperty(t09_yamanaka, 'k780PlacePop', { configurable: true, get: () => ymPop });
  else t09_yamanaka.k780PlacePop = true;
  // 12/26 03:20 UTC クラウド kaito2 山中城の一時間の持ち主（01:50・02:50 の【未】の根：POSLOG で出所は本人の十四〜三十m に選べていたのに、波の真ん中は七十〜百四十七m 先に立っていた。
  //   共通の目の前の見張り（battle.js guardSpawn）がカメラの三十七m 内を「見える」と数えて奥へずらしていた）：ここで選んだ映らない所はずらさない（?k1226ng=0 で前）
  if (!(typeof location !== 'undefined' && /[?&]k1226ng=0/.test(location.search))) t09_yamanaka.k780PlaceNoGuard = true;
}
// 12/25 11:15 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1112 の一戦目 end：逆寄せの二波目から十三波が〔送n:1〕＝新手が一人ずつしか立たず、
//   一人の波はすぐ使い切りに数えられ四秒ごとに次の一人が出て、八十五〜百五十m 先に侍大将が一人ずつ取り残された〔★ 715秒 侍大将が二十秒動かない〕）：
//   共通の本物の兵の上限（K1270）で波が削られていた。岩村・伊賀と同じ共通の口（k780_jikan の def.k780CapKeep）で、波を十六人までは上限で削らない
//   （数の書き・強さ・出所は同じ）。?k1225ymck=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225ymck=0(&|$)/.test(location.search))) t09_yamanaka.k780CapKeep = 16;
// 12/31 K658・K804（docs/specs/k658_k780st_1231.md）：終の逆寄せの途中の『退』で 632〜654 秒で締まった（十二分に届かない）。
//   稲生・賤ヶ岳などと同じ共通の口 k780Stay＝十二分までは『退』で締めない（命の下限二割は前のまま）。?k780st=0 で前
if (!/[?&]k780st=0(&|$)/.test(globalThis.location?.search || '')) t09_yamanaka.k780Stay = true;


// ---- K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：山中城の戦場を建てる所だけを出す ----
//   北条家編 h15 は yamanakaField(rt, { team: 0, fire: false }) を呼び、城の柵・門・塀を北条（守る側＝本人の側）の物として建てる。
//   元の豊臣の戦は setup の同じ所で castle(rt)・camp(rt) を呼ぶ（順も中身も前と同じ）。地形は YAMA_WORLD（world を descriptor ごと写す）
export const YAMA_FIELD = {
  *castle(rt, o = {}) {
    const W = rt.world, F = rt.flags, team = o.team ?? 1;
    const D = KURUWA.dai, HN = KURUWA.hon, NS = KURUWA.nishi;
    // ---- 岱崎出丸の柵（南と東へ向く。柵の内から間宮の鉄砲が撃つ。煙と弾は下の城攻めの部品が出す） ----
    yield 1; F.daiWall = yield* wallLineK(rt, [[D.x - 16, D.z + 14], [D.x + 4, D.z + 18], [D.x + 18, D.z + 6], [D.x + 18, D.z - 10]], { team, hp: 300, name: '出丸の柵', segLen: 8 });
    // 柵はその場に固定し、兵の受け流し・押し返しへ入れない（柵には兵の pos が無い）。
    // 損傷と破壊は通常の構造物の処理で行う。
    yield 1; for (const s of F.daiWall) { s.noClimb = true; s.bodyPadding = 0.3; s.pinT = Infinity; }
    // ---- 三の丸の大手（角馬出し・枡形・横矢・畝堀・狭間からの鉄砲）。出丸の柵からも撃つ（近づくほど弾が降る。kaito BA 5） ----
    yield 1; F.K = yield* buildSiegeK(rt, SP, { team, earth: true, wall: 'saku', umadashiWall: 'saku', wallHp: 520, gateHp: 460, masuHp: 600,
      fire: o.fire !== undefined ? o.fire : { hurt: () => (rt.flags.step === 1 ? 0.004 : 0.03), near: 90, close: 18, base: 0.8, peak: 4, rain: 0.3, volley: 4 },   // 寄せ手も撃たれて倒れるが、柵に着く前に一隊が消えない強さ
      extraWalls: [{ structs: F.daiWall, inside: { x: D.x - 2, z: D.z } }] });
    yield 1; yield* shojiRibsK(rt);
    // ---- 城の建物（北条の土の城：板の櫓と柵だけ。天守閣は無く、本丸の北西の高まりに天守櫓） ----
    yield 1; itaYagura(rt, HN.x - 9, HN.z - 9, { w: 6.4, d: 5.4, floors: 2, rot: 0.2 });   // 天守櫓
    // 本丸の土塁の内に柵を巡らせ、南の虎口だけ開ける。進む土橋を塞がない。
    yield 1; F.honWall = yield* wallLineK(rt, [[20, -87], [9, -94], [7, -113], [20, -123], [39, -118], [43, -103], [35, -89], [28, -87]], { team, hp: 400, name: '本丸の柵', segLen: 6 });
    // 二の丸の虎口は開け、左右の柵の内から登り道へ横矢を掛ける。
    yield 1; F.niWall = wallLine(rt, [[-1, -30], [8, -25]], { team, hp: 300, name: '二の丸の柵', segLen: 5 });
    F.niWall.push(...wallLine(rt, [[24, -25], [33, -30]], { team, hp: 300, name: '二の丸の柵', segLen: 5 }));
    for (const s of [...F.niWall, ...F.honWall]) { s.noClimb = true; s.bodyPadding = 0.3; }
    rt.scene.add(kabukimon(W, 24, -87, 8));
    itaYagura(rt, 32, -90, { w: 4, d: 3.5, floors: 1 });
    itaYagura(rt, NS.x - 6, NS.z + 4, { w: 5, d: 4.2, floors: 1, rot: -0.3 });        // 西櫓
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    itaYagura(rt, KURUWA.ni.x - 12, KURUWA.ni.z - 6, { w: 5, d: 4.2, floors: 1 });     // 元西櫓
    yield 1; rt.scene.add(yagura(W, -48, 204, { kind: 'ro', rot: Math.PI }));                 // 出丸の先の物見
    // 西の柵も通り抜けず、横木は途中の杭へ継いで斜面に沿わせる。
    yield 1; for (const [ax, az, bx, bz] of [[-61, 206, -62, 184], [-62, 184, -61, 162], [-61, 162, -57, 142]]) rt.scene.add(palisade(W, [ax, az, bx, bz], { lightFence: true, terrainRails: true, solid: true }));
    // 右上の地図に出す城の印（出丸・三の丸の大手・本丸。kaito AQ 7）
    yield 1; addSite(rt, 'fort', D.x, D.z, '岱崎出丸'); addSite(rt, 'castle', SP.x, SP.z, '三の丸'); addSite(rt, 'castle', HN.x, HN.z, '本丸');
    // ---- 旗と陣（北条と豊臣の旗だけ） ----
    for (const [x, z] of [[D.x - 6, D.z - 8], [D.x + 10, D.z - 4]]) rt.scene.add(nobori(W, x, z, 'hojo', 5));
    for (const [x, z] of [[SP.x - 20, SP.z - 8], [SP.x + 20, SP.z - 8], [KURUWA.ni.x - 10, KURUWA.ni.z], [HN.x - 8, HN.z + 6], [HN.x + 10, HN.z - 6]]) rt.scene.add(nobori(W, x, z, 'hojo', 6));
    rt.scene.add(jinmaku(W, HN.x, HN.z - 10, 14, 9, 5.5, { mon: 'hojo' }));
    // 11/21 cloud-08（司令塔：天王寺の120秒と並べて薄い所＝中景。携帯の120秒の写真で馬出しから三の丸への坂がまばら）：K285 の内（兵は足さない）で旗の林を厚く。
    //   三の丸の塀の前に北条の幟の列（大手の口 x 0〜20 は空ける）・障子堀の南の縁に寄せ手の豊臣の幟の列
    for (let x = -34; x <= 54; x += 11) if (x < -4 || x > 24) rt.scene.add(nobori(W, x, SP.z + 7, 'hojo', 5.5));
    for (let x = -38; x <= 58; x += 12) rt.scene.add(nobori(W, x, 117 + (x % 24 ? 3 : 0), 'toyotomi', 5));
    // 一段厚く（司令塔：差が控えめ）：三の丸の塀の前の列の後ろにもう一列（高く）・坂の中ほど（z 70〜80）の両脇に北条の幟の群れ・堀の南の縁の後ろにもう一列
    for (let x = -30; x <= 50; x += 11) if (x < -4 || x > 24) rt.scene.add(nobori(W, x + 5, SP.z + 1, 'hojo', 7));
    for (const [x, z] of [[-36, 72], [-30, 78], [-24, 70], [44, 72], [50, 78], [56, 70]]) rt.scene.add(nobori(W, x, z, 'hojo', 5));
    for (let x = -32; x <= 52; x += 12) rt.scene.add(nobori(W, x + 6, 128, 'toyotomi', 6.5));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(tawara(W, HN.x - 9, HN.z - 1, 0.3, 3));   // 12/05 21:35：櫓の南の縁との溝を一m→四m に（本人が溝に詰まった）
    for (const [x, z] of [[SP.x - 4, SP.z - 6], [SP.x + 5, SP.z - 10]]) { rt.scene.add(kagaribi(W, x, z)); W.addFire(x, z, { h: 1.3, size: 0.6 }); }
  },
  *camp(rt) {
    const W = rt.world;
    rt.scene.add(jinmaku(W, SEAT.x, SEAT.z, 16, 10, 3, { mon: 'toyotomi' }));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(shogi(W, SEAT.x, SEAT.z, Math.PI, { gunbai: true }));
    // 白地の幟が六尺の竿の上で木と同じ高さの白い板に見えた（critic60 山中 41）。人の背の倍ほどの丈へ
    // 通し確認：開始地点の左脇の一本は白い板に見えた。本陣の二本を残し、近すぎる重複を置かない。
    for (const [x, z] of [[34, 226], [54, 226]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 4));
  },
};
export function* yamanakaField(rt, o = {}) { yield* YAMA_FIELD.castle(rt, o); yield* YAMA_FIELD.camp(rt); }
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：山中城の両軍の布陣を出す ----
//   toyo＝一柳・中村・堀・山内の隊と秀次の旗本・本陣（街道の坂の下）、mamiya＝岱崎出丸の間宮康俊の隊と竹束の後ろの鉄砲組。陣立ての表は YAMA_DEPTH(flip)。
//   側は t09_yamanaka/side.js の shSide（h15 は北条が team 0）
export const YAMA_ARMY = {
  toyo: toyoForces,
  mamiya: mamiyaForces,
  // 他家の戦（h15）用：元の戦では段（siegeStages）が豊臣の隊を出丸・堀・三の丸へ寄せる。筋書きの無い他家の戦では坂の下の持ち場で待つ
  hold(rt) {
    const F = rt.flags;
    for (const g of [...(F.toyo || []), F.hide, F.hideS, F.sasae]) {
      if (!g) continue;
      g.fixed = true; g.stay = true; g.order = 'hold'; g.noFrontline = true; g.noHunt = true; g.guard = true; g.noAllyGoal = true; g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = 0;
    }
  },
};
export const YAMA_DEPTH = (flip) => sideDepth(t09_yamanaka.depth, flip);
export { SH as YAMA_SH, shSide as yamaSide };
export const YAMA_WORLD = t09_yamanaka.world;
// 行き先を置く物差し：曲輪（出丸・三の丸・二の丸・本丸・西の丸・北の丸）・三の丸の大手（SP）・障子堀・東海道・寄せ口
export const YAMA_AT = { kuruwa: KURUWA, sp: SP, shoji: SHOJI, shojiDai: SHOJI_DAI, road: ROAD, start: START, seat: SEAT, upRoute: UP_ROUTE };
export { t09_yamanaka };
export default t09_yamanaka;

import { toyotomiMore } from './toyotomi_more.js';
import { jibunGate } from './k1211_jibun.js';
import { drainSteps } from './setup_steps.js';
import { wallLineK } from './bhelp.js';
import { buildSiegeK } from './siege_kit.js';
import { needMe } from './need_cue.js';
// 12/26 11:20 UTC クラウド kaito2 山中城の一時間の持ち主（act bot --mobile 描かず 1106・1114 の逆寄せの記録に出所の印を入れて数えた）：
//   12/24 の k780WavePlace（?k1224nw・本人と同じ高さ・映らない所にその場で組む）は、この下の toyotomiMore が 't09_yamanaka' の時に
//   fromAt の出所で上書きしていて一度も使われず、k780PlacePop も偽のまま＝新手は共通の隠しで端の陣（百〜百七十m）から歩いていた（七波中五波）。
//   toyotomiMore の後に 12/24 の出所を戻し、映らない所が無い時だけ前の fromAt を使う（兵の数・強さ・波の数は同じ）。?k1226wp=0 で前
const YM_WP = t09_yamanaka.k780WavePlace;
toyotomiMore(t09_yamanaka, 't09_yamanaka');   // K674：勝った後の続きの段（一戦10任務）
if (YM_WP && !(typeof location !== 'undefined' && /[?&]k1226wp=0(&|$)/.test(location.search))) {
  const tmWP = t09_yamanaka.k780WavePlace;
  t09_yamanaka.k780WavePlace = (rt, P) => YM_WP(rt, P) || (tmWP ? tmWP(rt, P) : null);
}
// 12/25 本丸の段（4）と殿の段（5）の「本人が何かした」の物差し（k1211_jibun.js）。段は進めず、update の落城の条件が def.k1211Did を読む
jibunGate(t09_yamanaka, {
  stepOf: (rt) => (rt.flags?.step === 4 ? (rt.flags.k652T != null ? 5 : 4) : 0),
  fight: () => true,
  ok: (rt, n) => rt.flags.jibunHit === n,
  gone: (rt, n) => {
    const F = rt.flags, p = rt.player.u.pos, H = KURUWA.hon;
    if (Math.hypot(p.x - H.x, p.z - H.z) > H.r + 8 && Math.hypot(p.x - 24, p.z + 84) > 20) return false;
    const left = (g) => !!g?.units.some((u) => cnt(u) && !u.gone && !u.fleeing);
    return !left(F.hon) && (n === 5 ? !left(F.hon2) : slain(F.honU));
  },
});
// 12/26 JPjoy K1325（試し遊び 不具合1）：本丸の段から後の▼（敵・共通の知らせの印）は相手へ真っ直ぐ向き、切岸・本丸の建物に本人が止められたまま
//   十八分の打ち切りで負けた（描かずの歩き四回中二回。残り一人の北の丸の将を指して二の丸の北 (24,-17) に九百秒）。真っ直ぐ歩けない時は、▼を
//   歩いて行ける道の先（本人から見通せる一番先の曲がり）へ置く（def.goalSignVia・goal_sign.js）。道は二m の升を一コマ少しずつ引く（兵は動かさない）。
//   勝った後の続きの段の斬り合いでは、登り道の点でなく生きている段の敵を指す。?k1226t09w=0 で前
const K1226T09W = !/[?&]k1226t09w=0\b/.test(globalThis.location?.search || '');
const WAYS = new WeakMap();
const WG = 2, WPAD = 70, WPER = 90, WMAX = 9000;   // 一コマに広げる升は九十まで（描かずの箱で一回の最大 4〜8ms（二百二十の時）を抑える）
// 真っ直ぐ歩いて行けるか（歩ける・建物に当たらない・塀を挟まない。体の幅の分、左右も見る）
function wayLine(rt, me, probe, ax, az, bx, bz) {
  const W = rt.world, A = rt.army, d = Math.hypot(bx - ax, bz - az);
  if (d < 0.01) return true;
  const n = Math.ceil(d / 0.8), ox = (az - bz) / d * 0.45, oz = (bx - ax) / d * 0.45;
  for (let k = 1; k <= n; k++) {
    if (d * k / n < 1.2) continue;   // 縁にもたれた本人の足元は見ない
    const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, y = W.heightAt(x, z);
    if (W.walkable(x, z, y) === false) return false;
    probe.pos.y = y;
    if (A.solidAt?.(probe, x, z) || A.solidAt?.(probe, x + ox, z + oz) || A.solidAt?.(probe, x - ox, z - oz)) return false;
  }
  return !A.wallBetween?.({ x: ax, y: W.heightAt(ax, az), z: az }, me.team, { x: bx, y: W.heightAt(bx, bz), z: bz });
}
function waySearch(rt, me, gx, gz) {
  const half = (rt.world.half || 1e9) - 2;
  const lim = { x0: Math.max(-half, Math.min(me.pos.x, gx) - WPAD), x1: Math.min(half, Math.max(me.pos.x, gx) + WPAD), z0: Math.max(-half, Math.min(me.pos.z, gz) - WPAD), z1: Math.min(half, Math.max(me.pos.z, gz) + WPAD) };
  const h = (i, j) => Math.hypot(i * WG - gx, j * WG - gz);
  const s = { i: Math.round(me.pos.x / WG), j: Math.round(me.pos.z / WG), g: 0, from: null };
  s.f = h(s.i, s.j);
  return { gx, gz, lim, h, open: [s], seen: new Map([[s.i + ',' + s.j, 0]]), pass: new Map(), best: s, bh: s.f, n: 0, path: null };
}
function wayPush(a, q) { let k = a.length; a.push(q); while (k) { const p = (k - 1) >> 1; if (a[p].f <= q.f) break; a[k] = a[p]; k = p; } a[k] = q; }
function wayPop(a) {
  const top = a[0], q = a.pop();
  if (a.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= q.f) break; a[k] = a[c]; k = c; } a[k] = q; }
  return top;
}
function wayStep(rt, me, probe, J) {
  const W = rt.world, A = rt.army;
  const open = (i, j) => {
    const key = i + ',' + j;
    let v = J.pass.get(key);
    if (v === undefined) { const x = i * WG, z = j * WG, y = W.heightAt(x, z); probe.pos.y = y; v = W.walkable(x, z, y) !== false && !A.solidAt?.(probe, x, z); J.pass.set(key, v); }
    return v;
  };
  for (let c = 0; c < WPER && J.open.length && J.n < WMAX; c++, J.n++) {
    const q = wayPop(J.open), hq = J.h(q.i, q.j);
    if (hq < J.bh) { J.bh = hq; J.best = q; }
    if (hq <= WG * 1.5) { J.n = WMAX; J.best = q; break; }
    const ax = q.i * WG, az = q.j * WG;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const i = q.i + di, j = q.j + dj, x = i * WG, z = j * WG, g = q.g + Math.hypot(di, dj) * WG, key = i + ',' + j;
      if (x < J.lim.x0 || x > J.lim.x1 || z < J.lim.z0 || z > J.lim.z1 || (J.seen.get(key) ?? 1e9) <= g || !open(i, j)) continue;
      const mx = (ax + x) / 2, mz = (az + z) / 2;
      if (W.walkable(mx, mz, W.heightAt(mx, mz)) === false) continue;
      probe.pos.y = W.heightAt(ax, az);
      if (A.solidCrossed?.(probe, ax, az, x, z) || A.wallBetween?.({ x: ax, y: probe.pos.y, z: az }, me.team, { x, y: W.heightAt(x, z), z })) continue;
      J.seen.set(key, g);
      wayPush(J.open, { i, j, g, f: g + J.h(i, j), from: q });
    }
  }
  if (!J.open.length || J.n >= WMAX) {
    const path = [];
    for (let q = J.best; q; q = q.from) path.push([q.i * WG, q.j * WG]);
    J.path = path.reverse();
  }
}
export function yamaWay(rt, t) {
  const me = rt.player?.u, F = rt.flags;
  if (!me?.alive || !t || !(F.step >= 4) || !Number.isFinite(t.x) || !Number.isFinite(t.z)) return t;
  let S = WAYS.get(rt);
  if (!S) WAYS.set(rt, S = { probe: { pos: { y: 0 }, mounted: false, isPlayer: true }, pin: { x: 0, z: 0, via: true, route: true, label: '', hideDistance: 0 }, at: -9, direct: true, job: null, done: null });
  if (rt.t - S.at > 0.4 || rt.t < S.at) {
    S.at = rt.t;
    S.direct = Math.hypot(t.x - me.pos.x, t.z - me.pos.z) < 4 || wayLine(rt, me, S.probe, me.pos.x, me.pos.z, t.x, t.z);
  }
  if (S.direct) { S.job = S.done = null; return t; }
  // 道を引き直すのは、相手が八m より動いた時と、引いた道から本人が八m 外れた時
  const D = S.done;
  const off = D && !D.path.some((p) => Math.hypot(p[0] - me.pos.x, p[1] - me.pos.z) < 8);
  if (!S.job && (!D || Math.hypot(t.x - D.gx, t.z - D.gz) > 8 || off)) S.job = waySearch(rt, me, t.x, t.z);
  if (S.job) { wayStep(rt, me, S.probe, S.job); if (S.job.path) { S.done = S.job; S.job = null; S.look = -9; } }
  const P = S.done?.path;
  if (!P || P.length < 2) return t;
  if (rt.t - (S.look ?? -9) > 0.4 || rt.t < S.look) {
    S.look = rt.t;
    let near = 0, nd = Infinity;
    for (let k = 0; k < P.length; k++) { const d = Math.hypot(P[k][0] - me.pos.x, P[k][1] - me.pos.z); if (d < nd) { nd = d; near = k; } }
    const sees = (k) => wayLine(rt, me, S.probe, me.pos.x, me.pos.z, P[k][0], P[k][1]);
    const gap = (k) => Math.hypot(P[k][0] - me.pos.x, P[k][1] - me.pos.z);
    let k = Math.min(P.length - 1, near + 25);
    while (k > near && !sees(k)) k--;
    // 角で先が見通せない時は、道の上へ一度戻る。一m半より近ければ次の曲がりへ（一m手前の印へ向いたまま (9,-16) で止まった）
    if (k === near && k < P.length - 1 && gap(k) < 1.6) k++;
    while (k < P.length - 1 && gap(k) < 3 && sees(k + 1)) k++;
    // 足元の印（一m余り）は遊び手も人も動けない：次が見通せなくても道の上を二m先まで送る（(26.5,-93) で百十秒・(5,-56) で百六十秒止まった）
    while (k < P.length - 1 && gap(k) < 2.2) k++;
    S.pin.x = P[k][0]; S.pin.z = P[k][1];
  }
  return S.pin;
}
if (K1226T09W) {
  // 登り道の印は三m で消え、次の曲がりへ送るのは二m半＝二m半〜三m で止まると▼が消えたまま動けない → 二m まで出す
  SIGN.hideDistance = 2;
  t09_yamanaka.goalSignVia = (rt, aim) => { const p = yamaWay(rt, aim); return p === aim ? null : p; };
  const sign1226 = t09_yamanaka.goalSignTarget;
  const near1226 = { x: 0, z: 0, label: '', hideDistance: 2 };
  t09_yamanaka.goalSignTarget = function (rt) {
    const F = rt.flags, C = F.k652m === 'on' && F.dp?.on ? F.dp.cur : null, me = rt.player.u.pos;
    // 締めの逆寄せ（k780_jikan.js）の波も段の敵。前は登り道の終点 (25,-94) を指したままで、着いた本人は敵の居ない所で百秒余り待った
    const W = rt._k780j?.wave, wave = W?.g && !W.g.routed ? W.g : null;
    if (wave || C?.s?.kind === 'fight') {
      let best = null, bd = Infinity;
      if (wave && W.lead?.alive && !W.lead.fleeing) best = W.lead;
      for (const g of best ? [] : wave ? [wave] : C.groups || []) if (g && !g.routed) for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.downed || u.dying || u.noTarget) continue;
        const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z);
        if (d < bd) { bd = d; best = u; }
      }
      if (best) { near1226.x = best.pos.x; near1226.z = best.pos.z; return near1226; }
    }
    return sign1226.call(this, rt);
  };
}
// 共通の知らせ（need_cue.js）：本丸④は旗本、殿⑤は殿と二の手（二の手がまだなら新手あり）
t09_yamanaka.needCue = (rt, n, held, key) => {
  const F = rt.flags;
  if (n === 4 && (F.honStartT == null || !F.honB)) return;
  const g = needMe(rt, key, KURUWA.hon, '本丸', { x: 24, z: -84 }, n === 5 && !F.hon2);
  if (n === 5) g.push(F.hon, F.hon2); else g.push(F.honB);
};
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t09_yamanaka, [['岱崎出丸', KURUWA.dai], ['三の丸', KURUWA.san], ['二の丸', KURUWA.ni], ['本丸', KURUWA.hon], ['西の丸', KURUWA.nishi], ['北の丸', KURUWA.kita]]);
