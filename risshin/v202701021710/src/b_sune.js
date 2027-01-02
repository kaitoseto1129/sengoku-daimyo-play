// ======================================================================
// 長篠編　鳥居強右衛門の脱出（天正三年五月十四日 夜〜十五日 夜明け）
// 長篠城の崖の下から、豊川の流れに身を沈めて下り、武田の囲みを抜ける。
// 足軽は強右衛門の供。①岸を巡る見張りの松明をかわして川を下る ②川に張られた鳴子の縄を音を立てずに切る
// ③岸へ上がって雁峰山に登り、城へ知らせる狼煙を上げる ④狼煙に気づいた見回りを退け、強右衛門を岡崎への道へ送り出す
// 向き：北が -z（長篠城）。川は北から南へ流れる。雁峰山は南西
// ======================================================================
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { distToPolyline } from './world.js';
import { jinmaku, nobori, hut, yagura, campfire, tawara, castleBoardFence, kabukimon } from './props.js';
import { flagTexture } from './textures.js';
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos, prewarmLooks } from './bhelp.js';
import { farHost, volley } from './b_nagashinojo.js';
import { isEn, addEn } from './i18n.js';
// K516 英語の時だけ鳥居強右衛門の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_sune.js').then((m) => addEn(m.default)).catch(() => {});
import { depth as suneDepth } from './sune/depth.js';
import { camp } from './b_mid.js';
import { k830WaveSpot } from './spawn_sight.js';

// 12/23 クラウド sune 持ち主（重さ・読み込み）：地の色 tint は升目ごとに呼ばれるので、色の入れ物は使い回す（毎回 new しない）
const _tintA = new THREE.Color(), _tintB = new THREE.Color();
const _chasers = [], _pn = [null, null], _patNet = (F) => (_pn[0] = F.pat, _pn[1] = F.netGuards, _pn);
// 豊川（寒狭川と宇連川が合わさった流れ）
// ⑥写真の目 11/18 20:40 UTC クラウド sune 持ち主：曲がり目の間が三十〜四十m の真っ直ぐで、川が掘った堀に見えた→間に二〜三m の蛇行を一つずつ足す
//   （鳴子の縄の前後 z=-12 と、岸へ上がる所 z=88 は今のまま）
// ⑥写真の目 11/18 22:46 UTC クラウド sune 持ち主：鳴子の縄の手前（51秒）から下流が五十m 余り真っ直ぐに見えた→縄の下手 z=14.5 に二m の膨らみを一つ（縄の z=-12〜6 は今のまま）
const RIVER = [[-34, -176], [-28, -158], [-26, -140], [-21.5, -122], [-12, -104], [-3.5, -85], [0, -66], [1, -48], [6, -30], [5, -12], [4, 6], [6.2, 14.5], [1.5, 23], [-6, 40], [-15, 56], [-20, 72], [-25, 88], [-30, 104], [-30, 122], [-34, 140], [-34, 158], [-30, 176]];
const RW = 5, RD = 2.4;                        // 川の幅（片側）のならしと深さ
// 11/19 クラウドせ（【難】川が幅の揃った真っ直ぐな帯）：豊川の長篠は淵（片幅七m）と瀬（三・五m）が交互に来る岩の谷。
//   所ごとの片幅＝z に沿って七十m ほどで淵と瀬が入れ替わり、小さな揺れも足す。共通の川（streams の wAt）と岸の石・葦・杭がこの幅に沿う
const RW_MAX = 7;
const riverW = (z) => Math.max(3.5, Math.min(RW_MAX, 5.2 + 1.7 * Math.sin(z * 0.09 + 0.5) + 0.5 * Math.sin(z * 0.23 + 1.1)));
// 12/12 クラウド sune 持ち主（⑥ 20秒 1600×900：鳴子の縄の上手が両岸の揃った真っ直ぐの帯＝掘った堀に見えた）：
//   片幅は z だけで決まり両岸が鏡の写しだった→岸ごとに別の揺れ（十五〜二十五m の出入り・一m ほど）を足す。縄（NET_Z）と岸へ上がる所の前後は今のまま。?k1212sb=0 で前
const K1227_WB = !(typeof location !== 'undefined' && /[?&]k1227wb=0(&|$)/.test(location.search));   // 逆寄せの波の寄せる先が川の中なら本人の側の岸へ（下の k780WaveTick）
const K1227_MG = !(typeof location !== 'undefined' && /[?&]k1227mg=0(&|$)/.test(location.search));   // 前置きの強右衛門の印を川の段の始めまで残す（印0の四秒を埋める・下の brief と start）
const K1227_SN = !(typeof location !== 'undefined' && /[?&]k1227sn=0(&|$)/.test(location.search));   // 強右衛門の組を共通の全力の寄せに使わない（下の allOutSkip）
const K1227_AS = !(typeof location !== 'undefined' && /[?&]k1227as=0(&|$)/.test(location.search));   // 城兵・勝頼の本陣・供を共通の全力の寄せに使わない（下の allOutSkip）
const K1212_SB = !(typeof location !== 'undefined' && /[?&]k1212sb=0(&|$)/.test(location.search));
// 12/26 10:45 UTC クラウド sune 持ち主（act bot --mobile 1000 の一本：131秒の川の段で見つかり、本人が強右衛門のそばで番兵と斬り合う間に強右衛門が囲まれて討たれ負け）：
//   山の段の下限（K1225_HL・本人が三十m 内なら二割五分より下へ減らさない・血も止める）を川の段（step 1）にも掛ける。置き去りなら今のまま討たれうる。?k1226rv=0 で前
const K1226_RV = !(typeof location !== 'undefined' && /[?&]k1226rv=0(&|$)/.test(location.search));
// 12/26 17:20 UTC クラウド sune 持ち主（16:10 の［未］：act bot 1603 の一本で山の段 227〜234秒、強右衛門は的を捨てて本人の後ろへ駆け上がる間（K1212_SB の _climb・本人から四十九〜五十九m）に
//   追っ手に削られ 128/320＝命の下限 K1225_HL は本人の三十m 内だけで守られず、1600 の討たれもこの間と推す）→山の段で強右衛門が本人へ駆け上がっている間（_climb）も二割五分の下限を掛ける。
//   本人が強右衛門を待たず先に登っても、強右衛門が斬り合いを捨てて追う間は討たれない。駆け上がらずに斬り合う間は今のまま。?k1226cl=0 で前
const K1226_CL = !(typeof location !== 'undefined' && /[?&]k1226cl=0(&|$)/.test(location.search));
const K1225_BL = !(typeof location !== 'undefined' && /[?&]k1225bl=0(&|$)/.test(location.search));   // 命の下限（hpFloor）の間は強右衛門の血も止める（下の update・K1225_HL の続き）
// 12/25 クラウド sune 持ち主（K1497 足し・kaito 12/25「走っただけでミッションクリアされる…全部治して」）：縄を切った後の「下手の岸へ上がれ」は着くだけで済む任務だった
//   →別の任務に立てず「強右衛門と川を下れ」の続き（見張りをかわし縄を切り、岸へ上がって一つの済み）にする。行き先のピンと岸の輪は今のまま。?k1225na=0 で前
const K1225_NA = !(typeof location !== 'undefined' && /[?&]k1225na=0(&|$)/.test(location.search));
// 12/25 13:40 UTC クラウド sune 持ち主（13:00 写真の目①「浅瀬の足もとの波紋の輪が重なって渦巻きの絵に見える」）：夜に忍んで潜り下る川で、
//   流れに運ばれる本人と強右衛門の足もとから共通の波の輪（world_haze.js footWaves・径二m・濃さ0.4）が一歩ごとに重なり渦に見えた
//   → 森部（b_moribe.js）と同じく今ある形を縮め（0.6）薄く（0.18）する。輪の数・しぶきの粒・兵には触らない（?k1225fw=0 で前）
const K1225_FW = !(typeof location !== 'undefined' && /[?&]k1225fw=0(&|$)/.test(location.search));
// 12/25 13:55 UTC クラウド sune 持ち主（13:00 写真の目③「岸と水面の境が白い一本の線でくっきり切れる」）：共通の川の水面（world_water.js の river）が
//   岸の縁（片幅の八割六分より外）に白波を 0.6 で塗り、夜の暗い川で岸に沿って白い線が一本に見えた→ この川だけ縁の白波を三割に（st.edgeFoam・瀬の白波はそのまま・?k1225ef=0 で前）
const K1225_EF = !(typeof location !== 'undefined' && /[?&]k1225ef=0(&|$)/.test(location.search));
const K1225_HL = !(typeof location !== 'undefined' && /[?&]k1225hl=0(&|$)/.test(location.search));   // 山の段で本人がそばで守る間は強右衛門を二割五分より下へ減らさない（下の rescueDamage）
const K1212_SW = !(typeof location !== 'undefined' && /[?&]k1212sw=0(&|$)/.test(location.search));   // 逆寄せの波の寄せる先（下の k780WaveTick）
const K1213_SK = !(typeof location !== 'undefined' && /[?&]k1213sk=0(&|$)/.test(location.search));
const K1213_PB = !(typeof location !== 'undefined' && /[?&]k1213pb=0(&|$)/.test(location.search));   // 追っ手の段の味方の刃・bot の受けて立つ（下の update の step 4・botDuel）
// 12/18 23 UTC クラウド kaito2 毎時二（台帳 8032 sune 追っ手の段・act bot --mobile 描かず 7本と足跡）：共通の spawn_hide.js（12/14 新手は端の群れから歩かせる）が、
//   下の道（頂から六十m・西の端）に出す見回りの騎馬・徒の追っ手・侍の三の手を、三百四十m 先の東南の端 (133,-138) へ移していた。印も戦場の向こうを指し、
//   追っ手は一分かけて戦場を横切り、段は保険の百十秒で流れて本人の討ち取りが 1 の回が 7本に 2本。追っ手は筋書きの出所（下の道）のまま出す。頂に着く徳川の物見（鉄砲・徒・後詰）も南の端から歩かされ斬り合いに間に合わなかったので持ち場に出す（数・強さは同じ・?k1218sp=0 で前）
const K1218_SP = !(typeof location !== 'undefined' && /[?&]k1218sp=0(&|$)/.test(location.search));
const K1219_ST = !(typeof location !== 'undefined' && /[?&]k1219st=0(&|$)/.test(location.search));   // 本物に立った囲みの備の持ち場（下の update の K1218_SP の印）
const K1223_BG = !(typeof location !== 'undefined' && /[?&]k1223bg=0(&|$)/.test(location.search));   // 見つかった時の番兵を呼ばれた陣の奥から出す（下の spotted）
const K1223_RT = !(typeof location !== 'undefined' && /[?&]k1223rt=0(&|$)/.test(location.search));   // 葦の葉を先細りに・夜の色に（下の bankReeds）
const K1223_KR = !(typeof location !== 'undefined' && /[?&]k1223kr=0(&|$)/.test(location.search));   // 逆寄せの間、遠くに取り残された物見の味方の残りを本人の辺りへ戻す（下の波の見張り）
const K1224_GQ = !(typeof location !== 'undefined' && /[?&]k1224gq=0(&|$)/.test(location.search));   // 見つかって呼ばれた番兵の足軽を一コマ二人ずつ（下の spotted）
const K1224_PW = !(typeof location !== 'undefined' && /[?&]k1224pw=0(&|$)/.test(location.search));   // 支度で武田の侍・足軽の形を温める（下の setup）
const K1225_RW = !(typeof location !== 'undefined' && /[?&]k1225rw=0(&|$)/.test(location.search));   // 支度で供の侍の姿の違いをもう二つ温める（下の setup）
const K1226_P3 = !(typeof location !== 'undefined' && /[?&]k1226p3=0(&|$)/.test(location.search));   // 不退転の三の手の士気を三割より下げない（下の pursuit）
const K1220_PS = !(typeof location !== 'undefined' && /[?&]k1220ps=0(&|$)/.test(location.search));   // 追っ手の段の始めの作りを一コマずつずらす（下の pursuit）
const K1219_PC = !(typeof location !== 'undefined' && /[?&]k1219pc=0(&|$)/.test(location.search));   // 追っ手の段の始めに目を下の道へ（下の pursuit）
const K1213_HP = !(typeof location !== 'undefined' && /[?&]k1213hp=0(&|$)/.test(location.search));   // 逆寄せの波の替わりの命の手当て（下の k780WaveTick）・新手の出所の遠すぎ（sunePlaceFar）   // 逆寄せの波の間の味方の刃（下の k780WaveTick）
function bankW(side, z) {
  const w = riverW(z);
  if (!K1212_SB) return w;
  const keep = sm(10, 22, Math.abs(z - NET_Z)) * sm(6, 16, Math.abs(z - EXIT.z));
  const wob = side > 0 ? 0.75 * Math.sin(z * 0.29 + 0.4) + 0.35 * Math.sin(z * 0.61 + 2.0) : 0.75 * Math.sin(z * 0.24 + 2.3) + 0.35 * Math.sin(z * 0.53 + 0.7);
  return Math.max(3.2, Math.min(RW_MAX, w + wob * keep));
}
const CASTLE = { x: -70, z: -140 };            // 長篠城（崖の上）
const START = { x: -16, z: -112 };             // 崖の下の川べり
const NET_Z = -8;                              // 鳴子の縄
const EXIT = { x: -30, z: 80 };                // 岸へ上がる所
const K1226_EX = !(typeof location !== 'undefined' && /[?&]k1226ex=0(&|$)/.test(location.search));   // 岸の輪に二秒半いれば水の中でも山の段へ（下の update）
const K1219_AK = !(typeof location !== 'undefined' && /[?&]k1219ak=0(&|$)/.test(location.search));   // 岸へ上がった所で山の段へ（下の update）
const K1219_SH = !(typeof location !== 'undefined' && /[?&]k1219sh=0(&|$)/.test(location.search));   // 追っ手の段で強右衛門が追っ手の方へ向いて構える（下の update）
const K1219_NR = !(typeof location !== 'undefined' && /[?&]k1219nr=0(&|$)/.test(location.search));   // 狼煙の焚き場を頂の西寄りへ（追っ手の段の始めに下の道を見る目に煙が入る・下の smoke）
const K1219_NL = !(typeof location !== 'undefined' && /[?&]k1219nl=0(&|$)/.test(location.search));   // 狼煙の煙を下の火に照らされた白い煙に（夜明けの暗い空で空より暗い筋にしない・world_smoke の o.lit）
const K0102_NRW = !(typeof location !== 'undefined' && /[?&]k0102nrw=0(&|$)/.test(location.search));   // 01/02 狼煙の煙を火と白む空に照らされた白い煙に（灰 0.5 では夜明けの空 0.4〜0.45 と同じ明るさで溶けた・下の K1219_NL の色の下限）
const K1219_KH = !(typeof location !== 'undefined' && /[?&]k1219kh=0(&|$)/.test(location.search));   // 追っ手が本人の三十m 内の間は頂の印を下げる（下の update の段4）
const K1220_KH = !(typeof location !== 'undefined' && /[?&]k1220kh=0(&|$)/.test(location.search));   // 頂の印を下げる輪を五十m に（下の update の段4）
const K1220_RB = !(typeof location !== 'undefined' && /[?&]k1220rb=0(&|$)/.test(location.search));   // 川の縁を定規の線にしない（下の height の岸の洲）
const KANBO = { x: -100, z: 116 };             // 雁峰山の頂
const ROAD = [[-100, 116], [-130, 124], [-176, 132]];   // 岡崎への道
const SEE = 12, HALF = 0.55;                   // 松明の目の届く所（長さと、扇の半分の角）

// 川のその高さでの x（川は北から南へ、z に沿って一本）
function riverX(z) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    if (z >= az && z <= bz) return ax + (bx - ax) * (z - az) / (bz - az);
  }
  return z < RIVER[0][1] ? RIVER[0][0] : RIVER[RIVER.length - 1][0];
}
const inRiver = (x, z) => distToPolyline(x, z, RIVER) < riverW(z) * 0.85;
// 12/25 23:50 UTC クラウド sune 持ち主（21:10 写真の目の［未］「強右衛門が本人のすぐ前で水面より一m 高く浮いて見えた」・_sune_float_probe で強右衛門 −0.91／本人 −1.89）：
//   川の段で強右衛門と後ろの点を片幅の六〜七割に留めていたが、そこは K1220_RB の岸の洲（片幅の五割より外に川床を最大一・四m 盛る所）の上で、
//   流れの真ん中を潜る本人より一m 高く、腰から上が水の上に出ていた→ 留める幅を、その岸の片幅の四割（洲の始まりの内側）にする。兵の数・出し入れには触らない（?k1225dc=0 で前）
const K1225_DC = !(typeof location !== 'undefined' && /[?&]k1225dc=0(&|$)/.test(location.search));
const deepLim = (x, z) => Math.max(1.2, (K1212_SB ? bankW(x >= riverX(z) ? 1 : -1, z) : riverW(z)) * 0.4);
const ad = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
// 12/11 クラウドわ kaito_play_1211 の19・43：川の段の任務「強右衛門を守り、川を下って武田の囲みを抜けよ」「〜岸へ上がる」に、印の名「鳴子の縄」「岸へ上がる所」が
//   字として含まれず、共通の案内（mission_guide.js select）が印を選ばず行き先のピンが出なかった（描かずの初めての人の通し：0〜520秒の川の段でピン無し・(10,-33) に二百五十秒立った）。
//   川の段の二つの印は任務の行き先として案内に選ばせる（?k1211sn=0 で前）
const K1211_SN = typeof location !== 'undefined' && /[?&]k1211sn=0(&|$)/.test(location.search) ? {} : { guidePriority: 60 };
const gone = (g) => !g || g.count === 0 || g.routed;
// 12/05 07:50 UTC クラウド sune 持ち主：共通の崩れ（army_groups・K645①）は兵が二割を切るまで組を崩さないので、士気0で残りがみな背を向けて逃げる騎馬も組として残り、
//   追っ手の段が保険の百十秒まで何も起きず続いた（act bot --mobile 足跡：士気0の見回り四〜五人が五十秒残った）。追っ手の段では、残りがみな逃げている組を退いた組として数える
const spent = (g) => gone(g) || !g.units.some((u) => u.alive && !u.fleeing);
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function height(x, z) {
  let h = 0.7 * Math.sin(x * 0.035 + 0.3) * Math.cos(z * 0.028) + 0.4 * Math.sin(z * 0.06 + x * 0.02);
  // 長篠城の台地（北西の崖の上）
  const r = Math.hypot(x - CASTLE.x, z - CASTLE.z);
  h += 15 * sm(40, 28, r);
  // 雁峰山（南西）・鳶ヶ巣山の尾根（南東）・東の台・西の山
  h += 26 * gauss(x, z, KANBO.x - 8, KANBO.z + 6, 2400) + 18 * gauss(x, z, 86, 96, 2600) + 12 * gauss(x, z, 110, -50, 3200) + 10 * gauss(x, z, -130, -40, 2600);
  // 川から離れるほど少しずつ高く（谷の底を川が流れる）
  const dR = distToPolyline(x, z, RIVER);
  h += Math.min(6, Math.max(0, dR - 14) * 0.05);
  // ⑥写真の目 12/20 02:50 UTC クラウド sune 持ち主（60秒 川の中 874×402・docs/status/sune_oite_1218/kawa_60s_1219_2305_874.jpg）：川の縁が定規で引いた真っ直ぐの線で、
  //   水が平らな岩の床に見えた＝共通の掘りは川筋からの距離だけで決まるので、水と岸の交わりが川筋の点の間（十八m）で真っ直ぐ。
  //   →縁の内側（片幅の五割〜百％）に、六〜九m おきの低い洲と岬を盛る（水面の高さを決める片幅の所は動かさず、上げるだけで下げない）。
  //   鳴子の縄と岸へ上がる所の前後は今のまま（?k1220rb=0 で前）
  if (K1220_RB && dR < RW_MAX * 1.05) {
    const side = x >= riverX(z) ? 1 : -1, q = dR / bankW(side, z);
    const win = sm(0.5, 0.72, q) * (1 - sm(0.9, 1.0, q)) * sm(10, 22, Math.abs(z - NET_Z)) * sm(6, 16, Math.abs(z - EXIT.z));
    if (win > 0) h += win * Math.max(0, 0.85 * Math.sin(z * 0.83 + side * 1.7 + 0.6 * Math.sin(z * 0.27)) + 0.4 * Math.sin(z * 1.9 + x * 0.4) + 0.15);
  }
  return h;
}

// 夜と夜明けの色（鳶ヶ巣山砦夜襲と同じ作り）
const LOOK = {
  night: { sky: 0x2e384c, fog: 0x2a3446, sun: 0xa0b2d2, sunI: 0.7, hs: 0x8494b4, hg: 0x2c2c2e, hI: 1.3, top: 0x161d30, glow: 0.06, dir: [0.8, 0.14, -0.4], mount: 0x14181f },
  // 12/05 16:45 UTC クラウド sune 持ち主（物差し⑥ 写真の目・201秒の雁峰山の頂・874×402）：狼煙の後の「夜が白む」頃なのに、山の草が曇りの昼の明るい黄緑に見えた
  //   →日の出前の薄明かりへ：日の強さ 1.15→0.72・半球光 1.0→0.72・空の光を青灰へ寄せる（光の数・影は増やさない）
  // 12/19 14:50 UTC クラウド sune 持ち主（台帳 12/19 07:58 の②・追っ手の段 170秒 874×402）：日の出前なのに木の影が日中の様に濃く地に落ちた
  //   →日はまだ山の端の下：日の強さ 0.72→0.4・半球光 0.72→0.95（明るさは空の光で保つ。光の数・影の数は同じ）
  dawn: { sky: 0x6e6c7c, fog: 0x625f6e, sun: 0xf0b48a, sunI: 0.4, hs: 0x8e90a8, hg: 0x2e2824, hI: 0.95, top: 0x4a5470, glow: 0.2, dir: [1, 0.1, -0.25], mount: 0x2a2826 },
};
function applyLook(rt, key) {
  const W = rt.world;
  rt.flags.look = key;
  W.setTime('dusk');
  // 12/05 06:55 UTC クラウド sune 持ち主（物差し⑥ 写真の目・130秒の雁峰山の登り・874×402）：夜なのに山の草地が曇りの昼の緑に明るく、木漏れ日の影まで落ちた。
  //   時刻は dusk のまま夜の色を当てるので、共通の仕組み（夜の色の仕上げ・夜の補光・明るさの下限 static_light.js）が夕と見て、下限が半球光を 1.3→2.63 へ倍にしていた
  //   →稲葉山と同じく、夜の色の間は world.lookDark で「夜」と知らせる（夜明けで外す）。光の数も影も増やさない
  W.lookDark = key === 'night';
  const L = LOOK[key];
  W.scene.background.set(L.sky);
  W.scene.fog.color.set(L.fog);
  W.sun.color.set(L.sun); W.sun.intensity = L.sunI;
  W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hg); W.hemi.intensity = L.hI; W.baseHemi = L.hI;
  W.sunOffset.set(...L.dir).normalize().multiplyScalar(120);
  const U = W.skyMat.uniforms;
  U.top.value.set(L.top); U.bottom.value.set(L.fog);
  U.sunDir.value.set(...L.dir).normalize(); U.sunCol.value.set(L.sun);
  U.glowK.value = L.glow; U.cover.value = 0.35;
  W.mountMats.forEach((m, k) => { const far = m.color.clone().set(L.mount); m.color.set(L.fog).lerp(far, [0.78, 0.52, 0.3][k]); });
  W.updateEnv();
}

// 松明の明かり：足もとが一番明るく、外へ柔らかく消える丸いにじみ（加算で淡く。川面ではゆらぐ）
// 地面の起伏に沿うよう、輪を重ねた円板に放射の絵を貼る
const GL_N = 28, GL_R = 6;
let glowTex = null;
function glowMesh() {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.72)'); gr.addColorStop(0.45, 'rgba(255,255,255,.26)');
    gr.addColorStop(0.75, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const V = 1 + GL_R * GL_N;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
  const uv = new Float32Array(V * 2);
  uv[0] = uv[1] = 0.5;
  for (let r = 1; r <= GL_R; r++) for (let i = 0; i < GL_N; i++) {
    const a = (i / GL_N) * Math.PI * 2, k = 1 + (r - 1) * GL_N + i;
    uv[k * 2] = 0.5 + 0.5 * (r / GL_R) * Math.cos(a); uv[k * 2 + 1] = 0.5 + 0.5 * (r / GL_R) * Math.sin(a);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const idx = [];
  for (let i = 0; i < GL_N; i++) idx.push(0, 1 + (i + 1) % GL_N, 1 + i);
  for (let r = 1; r < GL_R; r++) {
    const a = 1 + (r - 1) * GL_N, b = 1 + r * GL_N;
    for (let i = 0; i < GL_N; i++) { const i2 = (i + 1) % GL_N; idx.push(a + i, a + i2, b + i2, a + i, b + i2, b + i); }
  }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff9a50, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true }));
  m.frustumCulled = false; m.renderOrder = 2;
  return m;
}
function drawGlow(W, m, x, z, R, t) {
  const P = m.geometry.attributes.position;
  // K564 11/28 クラウド sune 持ち主：一つの明かりに毎コマ川の当たり（distToPolyline）を三百三十八回測っていた（frame_prof 150秒で drawGlow が自分の時間の二番目）。
  //   中心で一度だけ測り、円板が川から離れていれば（片幅の上限＋半径より遠い）全部乾いた地面として測らない。川に掛かる時だけ一点に一回
  // 12/12 07:50 UTC クラウド sune 持ち主（重さ）：乾いた地面の照りは揺れないので、中心が二十cm 動くまで百六十九点の高さを測り直さない（draw_probe PROF で drawGlow が b_sune の一番上・?k1212sb=0 で前）
  const lx = m.userData.gx, lz = m.userData.gz;
  if (K1212_SB && m.userData.gdry && lx !== undefined && (x - lx) * (x - lx) + (z - lz) * (z - lz) < 0.04 && m.userData.gR === R) {
    m.material.opacity = 0.2 + 0.03 * Math.sin(t * 9.3) + 0.02 * Math.sin(t * 23.7);
    return;
  }
  const far = distToPolyline(x, z, RIVER) > RW_MAX * 0.85 + R * 1.3 + 0.5;
  m.userData.gx = x; m.userData.gz = z; m.userData.gR = R; m.userData.gdry = far;
  const wet = far ? () => false : (px, pz) => inRiver(px, pz);
  const yAt = (px, pz, w) => (w ? W.heightAt(px, pz) + W.waterDepthAt(px, pz) + 0.05 : W.heightAt(px, pz) + 0.08);   // 本当の水面（川床+RD×0.55 の決め打ちは水面より0.3〜0.4m 上に浮いた・11/18）
  P.setXYZ(0, x, yAt(x, z, wet(x, z)), z);
  for (let r = 1; r <= GL_R; r++) {
    for (let i = 0; i < GL_N; i++) {
      const a = (i / GL_N) * Math.PI * 2;
      let rr = (R * r) / GL_R;
      let px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
      // 川面では照り返しが流れにゆれる
      let w = wet(px, pz);
      if (w) { rr *= 1 + 0.07 * Math.sin(a * 3 + t * 3.1 + r) + 0.05 * Math.sin(pz * 0.9 - t * 2.3); pz += 0.25 * Math.sin(t * 1.7 + a * 2); px = x + Math.cos(a) * rr; w = wet(px, pz); }
      P.setXYZ(1 + (r - 1) * GL_N + i, px, yAt(px, pz, w), pz);
    }
  }
  P.needsUpdate = true;
  // 炎のゆらぎで明るさもわずかに揺れる
  m.material.opacity = 0.2 + 0.03 * Math.sin(t * 9.3) + 0.02 * Math.sin(t * 23.7);   // 0.4 だと六人の見張りの照りが足し合わさり川一面が橙の板（11/18 140秒・230秒の写真）
}
// 見張りの目の届く所：見つかりそうな時だけ、地面に細い朱の線で扇の縁を示す
const FAN_N = 18;
function fanMesh() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((FAN_N + 3) * 3), 3));
  const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xd8583a, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.renderOrder = 3; m.visible = false;
  return m;
}
function drawFan(W, m, x, z, look, R, half) {
  const P = m.geometry.attributes.position;
  const yAt = (px, pz) => (inRiver(px, pz) ? W.heightAt(px, pz) + W.waterDepthAt(px, pz) + 0.08 : W.heightAt(px, pz) + 0.15);
  // 見張りの足もと → 縁の弧 → 足もと
  P.setXYZ(0, x, yAt(x, z), z);
  for (let i = 0; i <= FAN_N; i++) {
    const a = look - half + (2 * half * i) / FAN_N;
    const px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R;
    P.setXYZ(1 + i, px, yAt(px, pz), pz);
  }
  P.setXYZ(FAN_N + 2, x, yAt(x, z), z);
  P.needsUpdate = true;
}
// 手に持った松明の火を動かす
function moveFire(f, W, x, z, h) {
  f.x = x; f.z = z;
  f.base = W.heightAt(x, z) + h;
  f.flame.position.z = z; f.inner.position.set(x, f.base - f.size * 0.08, z);
  if (f.glow) f.glow.position.set(x, W.heightAt(x, z) + 0.06, z);
  if (f.light) f.light.position.set(x, f.base + 0.4, z);
}
// 鳴子の縄：両岸の杭に張った縄に、板の鳴子が下がる
function naruko(W, z) {
  const grp = new THREE.Group();
  // 夜でも縄と鳴子の板が見えるよう、乾いた藁と白木の色に、わずかな自らの明るさを足す
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a8058, roughness: 0.9, emissive: 0x2a2014 });
  const rope = new THREE.MeshStandardMaterial({ color: 0xcdb98a, roughness: 1, emissive: 0x3a3220 });
  const rx = riverX(z), x0 = rx - 11, x1 = rx + 11;
  for (const x of [x0, x1]) {
    const y = W.heightAt(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 6), mat); p.position.set(x, y + 1, z); grp.add(p);
  }
  const ya = W.heightAt(x0, z) + 1.8, yb = W.heightAt(x1, z) + 1.8;
  const n = 22, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t;
    const water = W.heightAt(rx, z) + RD * 0.55;
    const sag = Math.sin(t * Math.PI);
    pts.push(new THREE.Vector3(x, (ya + (yb - ya) * t) * (1 - sag) + (water + 0.5) * sag, z));
  }
  const cv = new THREE.CatmullRomCurve3(pts);
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 30, 0.045, 5, false), rope));
  for (let i = 2; i < n - 1; i += 2) {
    const q = cv.getPoint(i / n);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.035), mat);
    b.position.set(q.x, q.y - 0.18, q.z); b.rotation.y = Math.random() * 0.6;
    grp.add(b);
  }
  return grp;
}

// 川底の乱杭（K355・長篠の漫画「川底には乱杭」）：囲みの川に打ち込んだ杭の列。頭が水面から少し出る。
// 流れの中ほどは古い杭が流されて抜けており、そこを忍んで下る。当たりは無い（見た目だけ・一つの InstancedMesh）
function ranguiRows(W) {
  const geo = new THREE.CylinderGeometry(0.06, 0.09, 1, 5); geo.translate(0, 0.5, 0);
  const rows = [-60, -34, 22, 50], N = rows.length * 14;
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x4a3c2c, roughness: 1, emissive: 0x120e08 }), N);
  const at = new THREE.Object3D(); let n = 0;
  for (const [r, z0] of rows.entries()) {
    for (let k = 0; k < 14 && n < N; k++) {
      const rw = riverW(z0), off = -rw + 0.4 + k * ((rw * 2 - 0.8) / 13) + 0.25 * Math.sin(k * 5.1 + r);
      if (Math.abs(off - (r % 2 ? 1.2 : -1.2)) < 1.6) continue;   // 流れの中ほどの抜けた所
      const z = z0 + 0.6 * Math.sin(k * 3.7 + r * 2), x = riverX(z) + off;
      const bed = W.heightAt(x, z), top = bed + W.waterDepthAt(x, z) + 0.15 + 0.2 * Math.abs(Math.sin(k * 2.3));   // 頭は本当の水面から少し出る（決め打ちの水面は0.3〜0.4m 高く、杭が出すぎていた）
      at.position.set(x, bed - 0.2, z);
      at.rotation.set(0.18 * Math.sin(k * 1.9 + r), 0, 0.2 * Math.cos(k * 2.7 + r));
      at.scale.set(1, Math.max(0.6, top - bed + 0.2), 1);
      at.updateMatrix(); m.setMatrixAt(n++, at.matrix);
    }
  }
  m.count = n;
  return m;
}

// 石の肌（岸の石・山の岩・共通の川石で使い回す）：形の中の場所から決まる斑・割れ目の暗い筋・上の面の地衣。絵・頂点は足さない。k は斑の細かさ（形の一単位あたり）
// ⑥写真の目 12/05 14:50 UTC クラウド sune 持ち主（40秒 川を下る段・iPhone 高 874×402）：地衣を決まった明るい灰（0.46）へ寄せていたので、夜の暗い岸の石の上で白い斑が浮き、迷彩の布に見えた
//   →地衣は石の色からの淡い色の寄せ（明るさ二割余り・少し緑）にし、暗い石では暗いまま（斑の場所・形・数は同じ）
// 01/02 07:30 UTC クラウド sune 持ち主（⑥写真の目 40秒 川を下る段 874×402）：右岸の大きな岩に、丸い輪の筋が幾重にも描かれ、石でなく渦の絵に見えた。
//   根＝割れ目の筋を滑らかな斑（値の雑音）の 0.5 の等高線で引いていたので、筋が必ず閉じた輪（地図の等高線）になる。
//   →筋の場所を斑でゆがめ（輪を崩す）、縦に細かく寄せて（石の目）、別の斑で所々だけ残して途切れさせる（輪が閉じない）。雑音を一つ足すだけ・形・数・描く回数は同じ（?k0102ware=0 で前）
const ISHI_WARE = !(typeof location !== 'undefined' && /[?&]k0102ware=0(&|$)/.test(location.search));
function ishiSkin(mat, k) {
  // 既に火の照り（world_common の fire-fill）などが付いた材質は、その処理と鍵を前に残して足す
  const before = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, renderer) {
    before.call(this, sh, renderer);
    sh.vertexShader = 'varying vec3 vIshiP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vIshiP = position;');
    sh.fragmentShader = 'varying vec3 vIshiP;\nfloat ishiH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      'float ishiN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
      '  return mix(mix(mix(ishiH(i), ishiH(i + vec3(1, 0, 0)), f.x), mix(ishiH(i + vec3(0, 1, 0)), ishiH(i + vec3(1, 1, 0)), f.x), f.y),\n' +
      '    mix(mix(ishiH(i + vec3(0, 0, 1)), ishiH(i + vec3(1, 0, 1)), f.x), mix(ishiH(i + vec3(0, 1, 1)), ishiH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q = vIshiP * ${k.toFixed(2)}; float a = ishiN(q), b = ishiN(q * 2.7 + 7.3), c = ishiN(q * 7.9 + 1.7);
  float crack = smoothstep(0.035, 0.0, abs(ishiN(q * 1.6 + 3.1) - 0.5));${ISHI_WARE ? `
  crack = smoothstep(0.03, 0.0, abs(ishiN(q * vec3(1.1, 2.6, 1.1) + 3.1 + 1.4 * (a - 0.5)) - 0.5)) * smoothstep(0.5, 0.66, ishiN(q * 0.8 + 5.3)) * 0.8;` : ''}
  float lichen = smoothstep(0.72, 0.8, b) * smoothstep(0.05, 0.6, vIshiP.y + 0.3);
  diffuseColor.rgb *= (0.72 + 0.42 * a + 0.16 * c) * (1.0 - 0.45 * crack) * (0.9 + 0.2 * smoothstep(-0.2, 0.8, vIshiP.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.26, 1.08), lichen * 0.6); }`);
  };
  const key = 'suneIshi' + (ISHI_WARE ? 'w' : '') + k + (prevKey.includes('|fire-fill') ? prevKey : '');
  mat.customProgramCacheKey = () => key;
}

// 岸の川石（豊川の長篠は岩の谷）：水際に半ば沈んだ丸い岩を連ね、まっすぐな水路の縁を崩す。流れの中ほどは空ける（一つの InstancedMesh・当たりは無い）
function bankRocks(W) {
  let geo = new THREE.IcosahedronGeometry(1, 2);   // 近くで面の角が尖った黒い板に見えた（11/18 21:00 写真）→一段細かく（150個で四万八千面）
  // ⑥写真の目 11/19 08:10 UTC クラウド sune 持ち主（パソコン 1600×900・190秒）：頂点が面ごとに分かれた形のままで法線が面ごと＝近くの川石が角ばった黒い多面体の塊に見えた
  //   →頂点をつないでから法線を求め、丸い川石の陰にする（面の数は同じ・頂点は減る）
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo, 1e-4);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = 1 + 0.18 * Math.sin(P.getX(i) * 5.1 + P.getZ(i) * 3.7) + 0.12 * Math.cos(P.getY(i) * 6.3); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.8, P.getZ(i) * k); }
  geo.computeVertexNormals();
  const N = 190;
  // 12/05 11:40 UTC クラウド sune 持ち主（台帳 12/05 10:08【未】足もとの四角い暗がり・⑥写真の目 232秒 iPhone 高 874×402）：
  //   頂から西の道の際の山の岩（hillRocks・この形と材質の使い回し）が、模様の無い一色の滑らかな塊で、半ば埋まった頂だけが草から出て
  //   地の三角（二・五m 升）に縁を真っ直ぐ切られ、焦茶や灰の平たい板・穴に見えた（同じ秒で三度撮って三度とも、本人の横に灰の板が出た）。
  //   →石の肌：形の中の場所から決まる斑（地衣の明るい点・割れ目の暗い筋・上の面は少し明るく）を色に掛ける。絵も頂点も足さない（?suneishi=0 で前）
  const rmat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  if (!(typeof location !== 'undefined' && /[?&]suneishi=0/.test(location.search))) ishiSkin(rmat, 3.1);
  const m = new THREE.InstancedMesh(geo, rmat, N);
  const at = new THREE.Object3D(), col = new THREE.Color();
  let n = 0;
  for (let i = 0; n < N && i < N * 3; i++) {
    const z = -124 + ((i * 0.7548) % 1) * 214, side = i % 2 ? 1 : -1;
    if (Math.abs(z - NET_Z) < 3) continue;
    const r = 0.25 + 0.6 * Math.abs(Math.sin(i * 4.1)) ** 3;
    // ⑥写真の目 11/19 05:58 UTC クラウド sune 持ち主：川の段（80秒・874×402）で川が幅の揃った真っ直ぐな帯＝水路か石畳の道に見えた
    //   →四つに一つは縁の内側（片幅の五〜七割）の瀬の石にして、水面から頭を出させる（縁の線を所々で崩す）
    const se = i % 4 === 0;
    const x = riverX(z) + side * (bankW(side, z) * (se ? 0.5 + 0.2 * Math.abs(Math.sin(i * 5.7)) : 0.78 + 0.4 * Math.abs(Math.sin(i * 5.7))) + r * 0.3);
    const water = W.heightAt(riverX(z), z) + RD * 0.55;
    at.position.set(x, se ? Math.max(W.heightAt(x, z), water - r * 0.45) : Math.min(W.heightAt(x, z), water) - r * 0.15, z);
    at.rotation.set(0.3 * Math.sin(i * 1.3), i * 1.9, 0.3 * Math.cos(i * 2.2));
    at.scale.set(r * (0.9 + 0.4 * Math.abs(Math.sin(i))), r, r * (0.9 + 0.4 * Math.abs(Math.cos(i * 1.7))));
    at.updateMatrix(); m.setMatrixAt(n, at.matrix);
    // ⑥写真の目 11/18 20:50 UTC クラウド sune 持ち主：夜の岸の石が黒い平たい板に見えた（61秒・874×402）→丸みを戻し（高さ 0.62→0.8）、苔と川石の色を一段明るく・石ごとに濃淡
    col.setHex(i % 3 ? 0x4e4b44 : i % 2 ? 0x46503f : 0x5a574d).multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(i * 2.9))); m.setColorAt(n, col);
    n++;
  }
  m.count = n;
  return m;
}

// ⑥写真の目 11/19 02:05 UTC クラウド sune 持ち主：夜明けの見回りの段（230秒・874×402）、頂から西の道の両側十八m は木を置かない（斬り合う坂の枝の直し）ため、
//   霧の奥まで一色の芝の斜面で禿げ山に見えた → 道の際の九〜十七m に、半ば埋まった山の岩を散らす（低いので肩越しの目を塞がない・川石と同じ形と材質の作り・一つの InstancedMesh）
function hillRocks(W, rockGeo, rockMat) {
  const N = 78, m = new THREE.InstancedMesh(rockGeo, rockMat, N), at = new THREE.Object3D(), col = new THREE.Color();
  // 12/05 11:40 UTC クラウド sune 持ち主（足もとの四角い暗がり【未】の続き）：真ん中の高さから r の三〜四割を埋めていたので、頂の薄い笠だけが草から出て
  //   地の三角に縁を真っ直ぐ切られた（坂の上の側はさらに深く埋まる）。→周りの低い所に据えて二割だけ埋め、丸い岩の肩まで見せる（?suneishi=0 で前）
  const old = typeof location !== 'undefined' && /[?&]suneishi=0/.test(location.search);
  const seat = (x, z, r, k) => old ? W.heightAt(x, z) - r * k
    : Math.min(W.heightAt(x, z), W.heightAt(x + r * 0.6, z), W.heightAt(x - r * 0.6, z), W.heightAt(x, z + r * 0.6), W.heightAt(x, z - r * 0.6)) - r * 0.2;
  let n = 0;
  // ⑥写真の目 11/19 06:05 UTC クラウド sune 持ち主：頂への登り（200秒・874×402）で、頂の丸い背が木も岩も無い一色の芝＝作った芝山に見えた
  //   →頂の縁（十一〜十六m）に、半ば埋まった岩を十八まで散らす（登りの杣道と西の道の六m の内は空ける）
  for (let i = 0; n < 18 && i < 60; i++) {
    const a = i * 2.39996, rr = 11 + 5 * Math.abs(Math.sin(i * 3.7)), x = KANBO.x + Math.cos(a) * rr, z = KANBO.z + Math.sin(a) * rr;
    if (distToPolyline(x, z, [[EXIT.x, EXIT.z], [KANBO.x, KANBO.z]]) < 6 || distToPolyline(x, z, ROAD) < 6) continue;
    const r = 0.35 + 0.6 * Math.abs(Math.sin(i * 4.3)) ** 2;
    at.position.set(x, seat(x, z, r, 0.4), z);
    at.rotation.set(0.3 * Math.sin(i * 1.1), i * 2.1, 0.3 * Math.cos(i * 1.9));
    // 12/12 05:35 クラウド sune 持ち主（⑥ 250秒 1600×900：頂の縁の大きい岩が幅二〜三m・高さ二十cm の平たい板に見えた）→縦を 0.9→1.25 に起こし丸い肩を出す（?k1212sb=0 で前）
    at.scale.set(r * (1 + 0.3 * Math.abs(Math.sin(i))), r * (K1212_SB ? 1.25 : 0.9), r * (0.9 + 0.3 * Math.abs(Math.cos(i * 1.3))));
    at.updateMatrix(); m.setMatrixAt(n, at.matrix);
    col.setHex(i % 3 ? 0x7a7466 : 0x66705a).multiplyScalar(0.9 + 0.3 * Math.abs(Math.sin(i * 2.3))); m.setColorAt(n, col);
    n++;
  }
  // ⑥写真の目 11/19 06:30 UTC クラウド sune 持ち主：頂の縁の岩は登りの目（頂の手前六m）から背の向こうに隠れ、芝の一色が残った
  //   →登りの杣道の脇（頂から六〜二十八m 手前・道の芯から五・五〜九m）にも、低い岩を左右互い違いに十四置く
  { const ux = (EXIT.x - KANBO.x), uz = (EXIT.z - KANBO.z), ul = Math.hypot(ux, uz), dx = ux / ul, dz = uz / ul;
    for (let i = 0; i < 14 && n < N; i++) {
      const along = 6 + i * 1.6 + 0.8 * Math.sin(i * 2.7), side = i % 2 ? 1 : -1, off = 5.5 + 3.5 * Math.abs(Math.sin(i * 5.1));
      const x = KANBO.x + dx * along - dz * off * side, z = KANBO.z + dz * along + dx * off * side;
      const r = 0.25 + 0.45 * Math.abs(Math.sin(i * 3.9)) ** 2;
      at.position.set(x, seat(x, z, r, 0.35), z);
      at.rotation.set(0.3 * Math.sin(i * 1.7), i * 2.3, 0.3 * Math.cos(i * 1.4));
      // 12/12 06:20 クラウド sune 持ち主：頂の縁（上の 1.25）と同じく、杣道の脇の岩も縦 0.8・横 1.1〜1.4 の平たい板だった→縦を 1.15 に起こす（?k1212sb=0 で前・形と絵と数は同じ）
      at.scale.set(r * (1.1 + 0.3 * Math.abs(Math.sin(i * 1.9))), r * (K1212_SB ? 1.15 : 0.8), r * (0.9 + 0.3 * Math.abs(Math.cos(i * 2.1))));
      at.updateMatrix(); m.setMatrixAt(n, at.matrix);
      col.setHex(i % 3 ? 0x6f6a5c : 0x5f6a52).multiplyScalar(0.9 + 0.25 * Math.abs(Math.sin(i * 3.1))); m.setColorAt(n, col);
      n++;
    } }
  for (let i = 0; n < N && i < N * 3; i++) {
    const seg = i % 2, [ax, az] = ROAD[seg], [bx, bz] = ROAD[seg + 1], t = (i * 0.618) % 1;
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), side = (i >> 1) % 2 ? 1 : -1, off = 9 + 8 * Math.abs(Math.sin(i * 3.3));
    const x = ax + dx * t - dz / l * off * side, z = az + dz * t + dx / l * off * side;
    if (Math.hypot(x - KANBO.x, z - KANBO.z) < 11) continue;
    const r = 0.3 + 0.7 * Math.abs(Math.sin(i * 4.7)) ** 2;
    at.position.set(x, seat(x, z, r, 0.35), z);
    at.rotation.set(0.3 * Math.sin(i * 1.3), i * 1.9, 0.3 * Math.cos(i * 2.2));
    at.scale.set(r * (1 + 0.3 * Math.abs(Math.sin(i))), r * 0.95, r * (0.9 + 0.3 * Math.abs(Math.cos(i * 1.7))));   // 平たいと夜に黒い板に見えた（40秒の写真）→丸く
    at.updateMatrix(); m.setMatrixAt(n, at.matrix);
    col.setHex(i % 3 ? 0x7a7466 : 0x66705a).multiplyScalar(0.9 + 0.3 * Math.abs(Math.sin(i * 2.9))); m.setColorAt(n, col);
    n++;
  }
  m.count = n;
  return m;
}

// 岸の葦：川べりの水際に株を連ねる（一つの InstancedMesh。鳴子の縄の杭と番所の前は空ける）
function bankReeds(W) {
  const parts = [];
  // 旧暦五月の葦は青く伸び盛り（穂は秋）：丸い穂をやめ、細長い葉を茎の上下に互い違いに垂らす
  // ⑥写真の目 11/18 21:55 UTC クラウド sune 持ち主：一株三本では、夜の岸に細い棒が数本立つだけに見えた（111秒・874×402）
  //   →一株を七本の茎の茂みに。葉は箱（十二面）をやめ二面の板（両面）に、茎は蓋なしにして、面の数は前より少ない
  const stem = new THREE.CylinderGeometry(0.01, 0.018, 1.9, 3, 1, true); stem.translate(0, 0.95, 0); parts.push(stem);
  for (let j = 0; j < 4; j++) { const sd = j % 2 ? 1 : -1; const lf = new THREE.PlaneGeometry(0.04, 0.85); lf.translate(0, 0.425, 0);
    // ⑥写真の目 12/23 21:00 UTC クラウド sune 持ち主：岸へ上がる所（110秒・874×402）で葉が同じ幅の真っ直ぐな板で、緑の棒が交差して見えた
    //   →葉の先を一点にすぼめる（頂点と面の数は同じ）。根の幅はそのまま
    if (K1223_RT) { const P = lf.attributes.position; for (let v = 0; v < P.count; v++) if (P.getY(v) > 0.6) P.setX(v, 0); }
    lf.rotateZ(sd * (0.7 + j * 0.15)); lf.rotateY(j * 1.3); lf.translate(0, 0.45 + j * 0.34, 0); parts.push(lf); }
  // 一株に七本の茎を束ねる（高さを揃えず、外の茎ほど外へ傾ける）
  const clump = [];
  for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? 0.1 + 0.05 * (k % 3) : 0, h = 0.7 + 0.3 * ((k * 0.618) % 1);
    for (const pg of parts) { const q = pg.clone(); q.scale(1, h, 1); q.rotateY(k * 1.7); q.rotateZ(0.09 * r / 0.15 * (k % 2 ? 1 : -1)); q.rotateX(0.07 * r / 0.15 * Math.sin(a)); q.translate(r * Math.cos(a), 0, r * Math.sin(a)); clump.push(q); } }
  const pos = [], idx = []; let base = 0;
  for (const q of clump) { const P = q.attributes.position.array; for (let i = 0; i < P.length; i++) pos.push(P[i]); for (const i of q.index.array) idx.push(i + base); base += P.length / 3; }
  for (const pg of parts) pg.dispose(); for (const q of clump) q.dispose();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const N = 260;
  // ⑥写真の目 11/19 05:30 UTC クラウド sune 持ち主：岸へ上がる所（175秒・874×402）で、カメラのすぐ前の株の葉が画面の下半分を塞いだ
  //   →カメラから二・二m の内は描かず、三・四m までは網目で薄くする（遠くの株と本人の横の株はそのまま）
  const rm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  rm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  { float cd = length(vViewPosition); if (cd < 4.4 && fract(sin(dot(floor(gl_FragCoord.xy * .5), vec2(12.9898, 78.233))) * 43758.5453) > (cd - 2.6) / 1.8) discard; }'); };
  // ⑥写真の目 12/05 19:50 UTC クラウド sune 持ち主：川を下る段（130秒・874×402）でカメラの三〜四m 前の株の葉が画面の上半分を斜めに横切った
  //   →描かない内を二・六m、網目で薄くする所を四・四m までに（本人は五m 余り先なので本人の横の株はそのまま）
  rm.customProgramCacheKey = () => 'suneReedNear2';
  const reeds = new THREE.InstancedMesh(geo, rm, N);
  const at = new THREE.Object3D(), col = new THREE.Color();
  let n = 0;
  for (let i = 0; n < N && i < N * 3; i++) {
    // 葦は群れて生える：五株ずつの群れにまとめ、群れの間を空ける（等間隔の柵に見えた・写真の目 11/18）
    const c = Math.floor(i / 5), side = c % 2 ? 1 : -1;
    const z = -120 + ((c * 0.618) % 1) * 210 + 2.2 * Math.sin(i * 5.3);
    if (Math.abs(z - NET_Z) < 4) continue;   // 縄の杭と番所の前
    const x = riverX(z) + side * (bankW(side, z) * (0.8 + 0.25 * Math.abs(Math.sin(c * 3.7))) + 1.3 * Math.abs(Math.sin(i * 7.3)));
    at.position.set(x, W.heightAt(x, z) - 0.05, z);
    at.rotation.set(0.08 * Math.sin(i * 1.7), i * 2.4, 0.1 * Math.cos(i * 2.9));
    const s = 0.8 + 0.4 * Math.abs(Math.sin(i * 3.1));
    at.scale.set(s, s, s);
    at.updateMatrix(); reeds.setMatrixAt(n, at.matrix);
    col.setHex(K1223_RT ? (i % 3 ? 0x3d4a28 : 0x4a542e) : (i % 3 ? 0x4c5c30 : 0x5a6636));   // 夜の葦は周りの草と同じ暗さに（明るい緑が浮いた）
    reeds.setColorAt(n, col);   // 12/25 注の中に入って色が乗らず、葦が白く光って浮いていた（12/24 19:25 写真の目①）
    n++;
  }
  reeds.count = n;
  return reeds;
}

// 見張りの巡る道（岸の上。side：川の西 -1 ／東 +1）
const PATROLS = [
  { side: 1, z0: -92, z1: -68, off: 10 },
  { side: -1, z0: -80, z1: -50, off: 10 },
  { side: 1, z0: -54, z1: -26, off: 10 },
  { side: -1, z0: 18, z1: 50, off: 10 },
  { side: 1, z0: 40, z1: 70, off: 10 },
];
// 武田の陣（焚き火と、眠る兵）
const CAMPS = [[52, -92], [64, -38], [50, 18], [-58, -34], [-62, 16], [60, 62], [-4, -150]];

const sune = {
  resumeSteps: [[1, 'start'], [2, 'ashore'], [3, 'smoke'], [4, 'pursuit']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  noCouriers: true,   // 夜の忍び寄りに伝令の騎馬は走らない
  // 12/05 03:50 UTC クラウド sune 持ち主（⑥写真の目・10秒・874×402）：共通の行軍の入り（march_open.js marchAuto・K474）が、崖の下の川べりから七十歩下げた森の道に
  //   幟と騎馬の侍の十八人の『行軍の列』を歩かせていた。強右衛門が「組の者は城に残してきた。忍ぶには二人が限り」と言う夜の城抜けと合わず、列の札は追っ手の段まで残った。
  //   城兵は城の内から始める（高遠 b_d14_takato と同じ）＝崖の下の川べりから忍び始める
  noMarch: true,
  // 同じ持ち主（⑥写真の目・10秒・874×402）：足軽大将より上の身分だと、本人が馬に乗ったまま夜の豊川を下っていた（強右衛門は「流れに身を沈めて下れ」・強右衛門の馬は 11/18 に外した）。
  //   本人だけ徒歩で忍ぶ（def.playerOnFoot。武田の見回りの騎馬はそのまま）
  playerOnFoot: true,
  // 12/05 05:40 UTC クラウド sune 持ち主：act bot --mobile 5本に1本、追っ手の段で倒れた（273秒・命100から侍30・足軽25・騎馬30・騎馬30 の四太刀）。
  //   見回りの騎馬の本人への倍 0.4 が、共通の一太刀の床（player_hurt.js・既定は倍を半分までしか効かせない）で 0.5 に止められ、騎馬の一太刀が命の三割のままだった
  //   →追っ手の段だけ床の下限を 0.4 に（騎馬の一太刀 30→24。徒の 0.55・三の手の 0.6 は今のまま＝重さは残す）
  // 12/05 09:40 UTC クラウド sune 持ち主：act bot --mobile 3本に1本、追っ手の段で見回りの騎馬の一太刀24が五度（命100→0・238秒）。命が半分を切ってからも同じ重さで、
  //   受け身の立て直しが間に合わなかった→命が半分を切ったら床の下限 0.3・四割を切ったら 0.25（追っ手の本人への倍も同じ割で下げる・update の step 4）。命のある間の重さは今のまま
  floorGmMin: (rt) => { if (!rt.flags || rt.flags.step !== 4) return undefined; const u = rt.player && rt.player.u, r = u && u.maxHp ? u.hp / u.maxHp : 1; return r < 0.4 ? 0.25 : r < 0.5 ? 0.3 : 0.4; },
  // 12/05 16:55 UTC クラウド sune 持ち主：act bot 3本に1本、追っ手の段で三の手の侍の一太刀36（命68→23）と足軽で続けて倒れた（262秒・討ち取り0）。
  //   命が四割を切った後だけ、追っ手の段の受ける傷を八割に（共通の下限＝八割。命のある間の重さ・三の手の倍は今のまま）
  takenMult: (rt) => { if (!rt.flags || rt.flags.step !== 4) return 1; const u = rt.player && rt.player.u; return u && u.maxHp && u.hp / u.maxHp < 0.4 ? 0.8 : 1; },
  victoryTitle: '囲みを抜けた', victoryCaption: '狼煙は城へ届いた',   // 抜け出す戦：共通の「合戦に勝利／敵を退けた」は合わない（写真の目 11/18）
  relief: false,      // 忍びの戦：見張りが崩れても、遠くの勝頼の本陣・旗本は加勢に走らない（11/17 bot：旗本が川べりまで来て討たれた）
  massAssault: false,        // 忍びの戦：大軍の寄せ（mass_assault）で勝頼の本陣・旗本が川へ攻め下りて来た（11/17 bot）。大軍は布陣の備（depth）が見せる
  frontlineDensity: false,   // 同じく、前線の厚み足し（frontline_density）も忍びの川には要らない
  // 12/26 23:50 UTC クラウド sune 持ち主（act bot --mobile 2338 の ★「数で勝る隊が、小勢に一方的に削られて崩れた」武田勝頼の旗本・本陣）：倒し手を数える使い捨て（army.kill を包む POSLOG_X・scratchpad で git外）で、
  //   ①開戦 60 秒の後に共通の全力（all_out.js の前線送り：noAI の組も 60 秒で放す）が、崖の上の見送りの『長篠城の城兵』（noAI・hold・狙われない）を医王寺山の勝頼の本陣 (40,-166) へ百m 歩かせ、
  //   361〜426秒に旗本・本陣・備を一方的に斬り（城兵は狙われないので相手は討ち返せない）、②川を下って来た供の足軽も 54秒に出て十四秒で勝頼の本陣へ走り斬り込んでいた（史実でも城兵は出ず、本陣も動かない）
  //   →城兵・勝頼の本陣と旗本・供の足軽は共通の全力の寄せに使わない（def.allOutSkip・供は今まで通り本人のそばの tomo の下知で動く）。兵の数・出し入れ・描きに触らない。?k1227as=0 で前
  // 12/27 20:10 UTC クラウド sune 持ち主（act bot --mobile 1956 の止まり「317s 鳥居強右衛門 ord=move 型=行き先無し at(-96,118)」）：強右衛門の組も筋書き（noAI）で動かす組なのに、
  //   共通の全力（all_out.js：noAI の組も開戦 60 秒で放し前線へ送る）の対象に入り、筋書きの待ち場（頂の東・物見の鉄砲の後ろ）と前線送りが引き合っていた
  //   →強右衛門の組も共通の全力の寄せに使わない（K1227_SN・?k1227sn=0 で前）。兵の数・出し入れ・描きに触らない
  allOutSkip: (rt, g) => (K1227_AS && (g.name === '長篠城の城兵' || /^武田勝頼/.test(String(g.name || '')) || (g.team === 0 && /^供/.test(String(g.name || ''))))) || (K1227_SN && g.name === '鳥居強右衛門'),
  // 12/27 クラウド sune 持ち主（05:40 の［未］①・Simple の決まり・kaito AN「一人の相手には札一つ」）：逆寄せの侍大将の頭上に名・赤い印（相手）・旗の箱（行き先）・矢印が縦に重なった
  //   （GS の数え 380秒：頭上の印の指す先は侍大将 team1 の一人）→根白坂と同じ共通の口で、相手を指す間は旗の箱を出さない。?k1227nf=0 で前
  goalEnemyNoFlag: !(typeof location !== 'undefined' && /[?&]k1227nf=0(&|$)/.test(location.search)),
  // 12/27 09:35 クラウド sune 持ち主（写真の目 _sune_owner_shot 874×402・400/540秒）：逆寄せの段で、頭上の▼（goal_sign・侍大将を指す）と別に、
  //   任務のピン（mission_pin）が画面の外の新手の所を丸い頭の矢印で上の真ん中に出し、矢印が二つ別の所を指した（Simple・一人の相手に札一つ）
  //   →越前一向・稲生と同じ共通の口 def.goalSignNavigation で、▼が見えている間は任務のピンを出さない。?k1227gn=0 で前
  goalSignNavigation: !(typeof location !== 'undefined' && /[?&]k1227gn=0(&|$)/.test(location.search)),
  spawn: { x: START.x + 1, z: START.z - 2, heading: 0.1 },
  // 01/02 クラウド sune 持ち主：雁峰山の急な上り坂（頂の二十m 手前）で画面の九割が坂の草→上り坂で本人を画の下へ寄せてよい所を -0.36→-0.5 に（player_camera.js centerSelf の K1756-35・地面の線は画の上五分の一のまま・?k0102sb=0 で前）
  camSlopeBody: (typeof location !== 'undefined' && /[?&]k0102sb=0(&|$)/.test(location.search)) ? undefined : -0.5,
  quietArmyCalls: true,   // K358（検品 11/17）：守る戦・忍ぶ戦で備ひとつの崩れに「味方が追撃に移った」の字が浮いた
  depth: suneDepth,   // 長篠城を囲む武田の備（docs/fujin/sune.md）
  // K285・物差し③（11/18 クラウド sune 持ち主）：川の両岸の陣の眠る兵・遠くの備を見せかけの絵でなく、本人が近づけば本物の兵で立てる（depth_real.js）。
  //   立った備は眠る陣の兵なので、見張りの騒ぎでも持ち場を動かず斬りかからない（下の update の quietCamp）
  world: {
    wadeSpearLow: true,   // 12/25 クラウド sune 持ち主（写真の目②）：川を泳いで下る間の長柄は立てず、穂先を下げて水面に沿わせて運ぶ（army_anim.js poseSpear・?k1225ws=0 で前）
    noFake: true,   // K285（上の書きの通り。世界の側に付ける＝陣の絵の兵を空の入れ物に）
    seed: 514,
    moveLim: 214,   // 11/17 クラウド04 見回り：勝頼の本陣（z=-196）が既定の端 176 の外で、開戦20秒に本陣と旗本が端 (40,-176) へ押し付けられて重なった（act bot 三回とも）
    time: 'dusk',
    // 12/28 クラウド sune 持ち主（写真の目 _sune_owner_shot SPD=8 874×402・400秒 雁峰山の坂・逆寄せ）：肩越しの視点の一〜三m 先の杉の幹が、画面の左の真ん中を
    //   上から下まで黒い板のように割り、侍大将の▼の脇を塞いだ（右の端にも同じ幹）。幹は既定で視点の〇・九m 内しか抜かない
    //   →岩村・桶狭間と同じ共通の口（world_vegetation.js の nearTreeFadeRadius・barkNearFade）で、視点の四・五m 内の幹と枝だけ描く間抜く（木の数・当たり・兵には触らない）
    nearTreeFadeRadius: 4.5,
    barkNearFade: true,
    noLightFloor: true,   // 12/05 クラウド sune 持ち主：夜の半球光は LOOK.night で決める（下の applyLook の書き・鳶ノ巣と同じ。夜明けは下限に掛からない）
    muddy: 0.3,
    paths: [ROAD],
    height,
    tint(x, z, h, c) {
      const n = Math.sin(x * 0.37) * Math.cos(z * 0.29) * 0.04;
      // 崖と山の急な所は岩肌
      const sl = Math.abs(height(x + 1.5, z) - height(x - 1.5, z)) + Math.abs(height(x, z + 1.5) - height(x, z - 1.5));
      // 11/18 クラウド sune：0.33 の明るい灰茶だと夜の崖が昼の禿げ山に見えた（15秒の写真）→ 暗い苔むした岩（長篠城の下の寒狭川の崖は黒い岩に木が掛かる）
      if (sl > 1.5) c.lerp(_tintA.setRGB(0.19 + n, 0.21 + n, 0.17 + n), Math.min(0.85, (sl - 1.5) / 2.5));
      // 川原：石まじりの砂
      const rd = distToPolyline(x, z, RIVER);
      // ⑥写真の目 11/18 22:00 UTC クラウド sune 持ち主：川原が両岸に同じ幅（十二m）で縁の切れた明るい灰茶の帯になり、夜の川が掘った水路に見えた（83秒・874×402）
      //   →幅を所ごとに四〜十二m に揺らし、草へ溶かす。水際ほど濡れた暗い石の色、外ほど乾いた灰（夜の明るさに合わせ一段暗く）
      const bw = 8 + 2.6 * Math.sin(z * 0.083 + x * 0.02) + 1.6 * Math.sin(z * 0.27 + 1.3);
      const rw = bankW(x >= riverX(z) ? 1 : -1, z);
      if (rd < bw + 2 && rd > rw) {
        const u = (rd - rw) / Math.max(1, bw + 2 - rw), k = 0.62 * (1 - Math.max(0, (rd - bw + 2) / 4)) ;
        c.lerp(_tintB.setRGB(0.25 + 0.1 * u + n, 0.25 + 0.09 * u + n, 0.22 + 0.08 * u + n), Math.max(0, Math.min(0.62, k)));
      }
    },
    clear: (x, z) => distToPolyline(x, z, RIVER) < 14,
    // 鳴子の番の松明が、行く手の夜の川面に照りの筋を落とす（板は増やさない）
    waterFireReflections: true,
    // ⑥写真の目 12/05 16:10 UTC クラウド sune 持ち主（60秒 川を下る段・iPhone 高 874×402・SEED=11）：岸の見張りの松明（十三m 先）の照りが、手前の川幅いっぱいに赤橙の一枚の帯になり、
    //   血か錆の川に見えた（照りを0にした同じ所の写真で帯が消えるのを確かめた）→ 0.7→0.15（0.3 でもくすんだ赤紫の幕が残った・筋の形と描く回数は同じ・照りは淡い揺らぎで残す）
    waterFireMax: 0.15,   // 11/18 クラウド sune：見張りの松明（点光源 6〜8）の照り返しで、足元の川面が白い板のように光っていた（1.4 でも 140秒・230秒で川一面が橙の板＝0.7 へ・足元の照りの円も薄く）
    // ⑥写真の目 11/21 クラウド sune 持ち主（50秒・874×402）：夜の豊川が共通の灰緑と空の照り返しで、明るい灰色の舗道のように見えた
    //   →夜の淵の暗い水の色にし、空の照り返しを弱める（松明の照りの筋 fireReflection はそのまま）
    //   11/21 04:40 UTC 同じ持ち主：暗くした後も低い月（高さ0.14）の照りで川面に灰の光が一面に残った→水面の粗さ 0.3→0.62（waterRough）で照りを細かく散らす
    streams: [{ pts: RIVER, w: RW_MAX, wAt: (x, z) => bankW(x >= riverX(z) ? 1 : -1, z), depth: RD, fireReflection: true, waterColor: [0x3c4a47, 0x111b1d], waterSheen: 0.3, waterRough: 0.62, ...(K1225_EF ? { edgeFoam: 0.3 } : {}) }],
    // 城の台地の北の地図の外：豊川（寒狭川）の谷の切れ目から 270m 先の遠山の裾が暗い三角に覗いた（11/19 写真の目・1600×900・40秒）。
    //   長篠城の北は山が迫る（宇連川と寒狭川の合う所の奥）。谷の先の野を端から 6〜76m で二十八m まで緩く持ち上げ、木の生えた山の肩で塞ぐ
    //   11/19 03:55 UTC 同じ持ち主（⑥写真の目・追っ手の段 283秒・874×402）：強右衛門を西へ送り出す道の先が、地図の西の端から先の木の無い一色の平らな野で、夜明けの霞まで草原に見えた。
    //   強右衛門は雁峰山から山伝いに岡崎へ走った→西の端の外を十三m まで持ち上げ、道の通る所だけ峠に低く残す（遠くの野の色は高い所ほど森の色になる）
    farLift: (x, z, o) => {
      let h = 0;
      if (!(z > -150 || x < -170 || x > 60)) { const t = Math.min(1, Math.max(0, (o - 6) / 70)), sx = Math.min(1, Math.max(0, (60 - x) / 40, 0)) * Math.min(1, Math.max(0, (x + 170) / 40)); h += 28 * t * t * (3 - 2 * t) * sx; }
      if (x < -178) { const t = Math.min(1, Math.max(0, (o - 4) / 60)), dz = (z - 134) / 24; h += 13 * t * t * (3 - 2 * t) * (1 - 0.6 * Math.exp(-dz * dz)); }
      // ⑥写真の目 12/05 15:10 UTC クラウド sune 持ち主（270秒 西の端・874×402）：外の野の升（27.5m）の一つが端 -180 を跨いで -165 まで入り、外の頂点（-192.5）と内の頂点の間の平らな三角が
      //   本物の地面の上へ出て、本人の足もとから先が草も石も無い一色の面になった→西の端のすぐ外の一列（o＜27）だけ六m 下げ、その三角を地面の下へ沈める
      if (x < -178 && o > 0.01 && o < 27) h -= 6;
      return h;
    },
    trees: 520,
    tufts: 4200,
    // 12/12 06:22 UTC クラウド sune 持ち主（台帳 05:28【未】霧の中の黒い点々の四角）：頂の EV で射た所、二十八〜三十三m 先の点々は木の根元の落ち葉の札
    //   （world_vegetation.js の litter・128 画素の絵を alphaTest 0.45 で抜く平たい板）。遠くでは小さい絵の抜きが点々になり、夜の芝の上に四角い斑で出た
    //   →この戦では落ち葉の札を敷かない（描く回数が一つ減る・?k1212sb=0 で前）。全戦共通の直し（遠くで薄める）は連絡帳で草木の持ち主へ
    noLitter: K1212_SB,
    // 川べりの藪と、雁峰山の森
    treeDensity: (x, z) => (distToPolyline(x, z, RIVER) < 22 ? 0.35 : 1),
    // ⑥写真の目 11/18 22:00 UTC クラウド sune 持ち主：見回りを退ける段（186秒・874×402）で、頂の松の枝が肩越しの目の前に被さり画面の右半分が黒い葉の板になった
    //   →狼煙を焚く頂は木を伐った空地に（十m。十六m では頂が芝の禿げ山に見えた・151秒）。見回りと斬り合う頂から道への坂（道の両側十八m）と、騎馬の上がってくる下の道（十二m）には木を置かない。頂の脇の林は少し東へ寄せる
    treePlace: (x, z) => (Math.hypot(x - KANBO.x, z - KANBO.z) < 10 || distToPolyline(x, z, ROAD.slice(0, 2)) < 18 || distToPolyline(x, z, ROAD) < 12 ? 0 : distToPolyline(x, z, RIVER) < 22 ? 0.35 : 1),
    // ⑥写真の目 11/18 22:35 UTC クラウド sune 持ち主：山へ登る段（129秒・874×402）で、岸から頂への登りの真ん中に杉が立ち、肩越しの画面の半分が幹と枝で塞がった
    //   （寄せて足す隣の一本は treePlace を見ない）→ 岸へ上がる所から頂への杣道（両側五m）と頂の空地は、最後の足場の確かめで木を外す
    treeFooting: (_w, x, z) => !(distToPolyline(x, z, [[EXIT.x, EXIT.z], [KANBO.x, KANBO.z]]) < 5 || Math.hypot(x - KANBO.x, z - KANBO.z) < 10),
    // ⑥写真の目 11/19 01:30 UTC クラウド sune 持ち主：岸の奥の長篠城の台地の崖（城から二十八〜四十m の輪）が、木も筋も無い一色の灰青の板に見えた（1600×900・40秒・75m 先）
    //   色や岩の出っ張りは夜霧に沈んで変わらなかった（台帳 1370行）→ 寒狭川の崖に掛かって生える木の小さな林を、川に向いた崖の面（東〜南）に九つ、崖の裾に五つ置く。川の流れの中には置かない
    groves: [{ x: KANBO.x + 22, z: KANBO.z - 18, r: 14, n: 24 }, { x: -44, z: 60, r: 10, n: 14 }, { x: 30, z: 30, r: 10, n: 12 }, { x: -40, z: -20, r: 9, n: 10 },
      ...[-0.7, -0.3, 0.1, 0.45, 0.8, 1.15, 1.5, 1.85, 2.2, 0.62, 0.98, 1.33, 1.68, 2.03].map((a, i) => { const r = i > 8 ? 39 : 33 + (i % 2) * 3; return { x: CASTLE.x + Math.cos(a) * r, z: CASTLE.z + Math.sin(a) * r, r: i > 8 ? 3.5 : 4.5, n: i > 8 ? 3 : 4 + (i % 3) }; })
        .filter((g) => distToPolyline(g.x, g.z, RIVER) > RW_MAX * 1.6 + 6),
      // 11/19 クラウド sune 持ち主：西の端（送り出す道の先）の草原に、道から十五m 以上離して杉と雑木の林を九つ（道の行き止まりの両脇にも）（上の farLift と同じ直し）
      { x: -168, z: 98, r: 9, n: 9 }, { x: -170, z: 166, r: 9, n: 9 }, { x: -173, z: 109, r: 6, n: 7 }, { x: -174, z: 153, r: 6, n: 7 }, { x: -176, z: 117, r: 4, n: 5 }, { x: -177, z: 147, r: 4, n: 5 }, { x: -150, z: 158, r: 7, n: 6 }, { x: -172, z: 62, r: 8, n: 7 }, { x: -146, z: 100, r: 6, n: 5 }],
    // 退く武田兵は、川から離れた陣の奥で消す
    fleeOut: (x, z, team) => team === 1 && Math.abs(x - riverX(z)) > 48,
  },
  // 全戦共通の後詰は、本人の後ろ（武田の陣の奥）に湧かず、城の方から川伝いに下って来る供の足軽にする（11/18 クラウド sune・renraku の「陣の中に後詰が湧く」）
  reserveSpot(rt, P) {
    const z = Math.max(-150, Math.min(160, P.pos.z - 22));
    // 12/05 08:50 UTC クラウド sune 持ち主（⑥写真の目・260秒）：後詰が来るたび同じ名『供の足軽』で、下の隊の札に同じ名が三枚並び見分けが付かなかった→二つ目からは『供 二の手』…（札は空白の後ろを切らず頭の「〇〇の」を外すので短い名に・K639）
    const n = rt.resN || 1, KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    return { x: riverX(z), z, name: n <= 1 ? '供の足軽' : `供 ${KAN[Math.min(9, n)]}の手`, bark: '城の供の足軽が、川を下って追いついた！' };
  },

  setup(rt) {
    const W = rt.world;
    const F = rt.flags;
    // 夜の川に伝令の騎馬は走らない
    // （伝令の騎馬は noCouriers で作らない。古い作りで渡された時だけ片付ける）
    for (const c of rt.couriers || []) rt.scene.remove(c.m);
    if (rt.couriers) rt.couriers.length = 0;
    F.step = 0; F.alert = 0; F.found = 0; F.ek = 0; F.ak = 0;
    if (K1225_FW && W.footWaves && !W.footWaves._k1225fw) { W.footWaves._k1225fw = true; W.footWaves.mesh.geometry.scale(0.6, 1, 0.6); W.footWaves.mesh.material.opacity = 0.18; }   // 波の輪を小さく薄く（上の K1225_FW）
    // K285：陣の兵を本物で立てる時（depth_real.js）の装束の手本。この戦の組は小さく（8人未満）手本が覚えられず、陣が空のままだった
    { const T = rt._tpl || (rt._tpl = {});
      T.E = T.E || { o: { team: 1, faction: 'takeda', armor: 0x3a2622 }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
      T.A = T.A || { o: { team: 0, faction: 'tokugawa' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }] }; }
    // 12/24 13:20 UTC クラウド sune 持ち主（重さ・全アカウントの最優先）：描かず iPhone 見なしの引っかかり（_f19_hikkakari 860秒 --ids=sune）で
    //   一番長いコマが 20.7秒の 195ms（見つかって呼ばれた番兵の侍の一人目 97ms・足軽の一人目 40ms）、33.1秒の 93ms（川を下って追いつく供の足軽の侍 79ms・足軽 44ms）
    //   ＝この戦で初めて出る武田の侍・足軽と徳川の侍・足軽の一人目を、戦の中で作っていた。setup の中や組み立ての後回しで作っても戦の始めには冷えていて効かず、
    //   戦の始めの札（段 brief・三秒）の間に一組ずつ作って温める（後の一人目は 1ms 足らずになる）
    //   （共通の prewarmLooks・作って消すだけ・姿・数・強さ・出る刻は同じ・K1224_PW・?k1224pw=0 で前）
    if (!/[?&]k1224ph=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) prewarmLooks(rt, [{ team: 1, o: { faction: 'takeda' }, list: [{ type: 'cavalry', n: 1 }] }]);   // 武田の馬の形は読み込みの間に（下の狼煙の K1224_PH）
    if (K1224_PW) {
      rt.after(0.4, () => prewarmLooks(rt, [{ team: 1, o: { faction: 'takeda' }, list: [{ type: 'samurai', n: 1 }, { type: 'samurai', n: 1, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 1 }, ...(K1224_GQ ? [{ type: 'bow', n: 1 }] : [])] }]));   // 弓は番兵に混ざる（K1224_GQ）
      rt.after(1.2, () => prewarmLooks(rt, [{ team: 0, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1 }] }]));
      // 12/25 01:50 UTC クラウド sune 持ち主（01:32 の［未］の当て直し・重さ）：描かず iPhone 見なしの引っかかり（_f19_hikkakari 40秒 --ids=sune・ADDLOG・3本）で
      //   1.2秒の温めの侍が 70ms かかった回は 33.1秒の供の侍が速く、温めが数ms で済んだ回は 33.1秒の供の侍が 48〜50ms（一番長いコマ 58〜61ms）
      //   ＝徳川の侍の姿は作るたびに違いが出て、温めた一人と供の一人が別の姿の時だけ戦の中で形を作っていた→支度の間に侍をもう二人、一コマずつ作って消す
      //   （共通の prewarmLooks・姿・数・強さ・出る刻は同じ・K1225_RW・?k1225rw=0 で前）
      if (K1225_RW) { rt.after(1.8, () => prewarmLooks(rt, [{ team: 0, list: [{ type: 'samurai', n: 1 }] }])); rt.after(2.4, () => prewarmLooks(rt, [{ team: 0, list: [{ type: 'samurai', n: 1 }] }])); }
    }

    // ---- 見張り（松明を持って岸を巡る。はじめの四つの松明だけが地面を照らす） ----
    F.pat = PATROLS.map((p, i) => this.makePatrol(rt, p, i));
    // 鳴子の番：縄の両端の番所に一人ずつ、川を見張る
    F.netGuards = [-1, 1].map((s, i) => {
      const x = riverX(NET_Z) + s * 12, z = NET_Z + 2;
      const g = enemyGroup(rt, { faction: 'takeda', name: '鳴子の番', anchor: { x, z }, facing: s > 0 ? -Math.PI / 2 : Math.PI / 2, order: 'hold', noAI: true, noEngage: true, aggro: 0, width: 2, morale: 70, fleeDir: { x: s, z: 0 } , dmgMult: 0.7 },
        [{ type: 'ashigaru', n: 2, o: K1212_SB ? {} : { flag: null } }]);   // 12/12 09:05 クラウド sune 持ち主：戦の決まり 九（指物を全員）・関所 12/08 の指物無し16＝鳴子の番と見張りの flag:null→家の指物を差す（?k1212sb=0 で前）
      // 11/19 04:30 UTC クラウド sune 持ち主：鳴子の番だけ dmgMult が無く（見張り・番兵は 0.7）、川の中で一突き五十・二突きで倒れた（act bot 116秒）→ 見張りと同じ 0.7 に
      g.noAI = true; g.scriptWatch = true;   // 松明の見張りは筋書きが動かす（大将の頭の「敵が間近なら打って出る」で、気づく前に斬りかかってきた・11/17 bot）
      rt.scene.add(campfire(W, x + s * 2.5, z + 1.5));
      // ⑥写真の目 11/18 22:08 UTC クラウド sune 持ち主：番所の焚き火の炎（既定の大きさ 1.3＝幅一m二・高さ一m七）が、川から見ると右岸のぼやけた橙の四角に見えた（83秒）→ 番の足もとの小さな焚き火の大きさに
      W.addFire(x + s * 2.5, z + 1.5, { h: 0.1, size: 0.8 });
      rt.scene.add(hut(W, x + s * 5, z - 2, 4, 3, s > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 2.2, roof: 0x7a6648 }));   // 11/18 20:55 UTC クラウド sune 持ち主：夜は 0x5a4a38 の屋根が上から黒い板に見えた（61秒の写真）→板葺きの古びた茶を一段明るく
      const w = { g, x, z, idx: 20 + i, fixed: true, ph: i * 0.4, look: 0, sus: 0, R: 11, fan: fanMesh(), glow: glowMesh(), base: Math.atan2(riverX(NET_Z) - x, NET_Z - z) };
      w.fire = W.addFire(x, z, { torch: true, h: 1.9, waterReflection: true, lightStrength: 2.6 });
      rt.scene.add(w.fan, w.glow);
      return w;
    });
    F.net = naruko(W, NET_Z);
    { const br = bankRocks(W); rt.scene.add(F.net, bankReeds(W), br, ranguiRows(W), hillRocks(W, br.geometry, br.material)); }
    // 12/05 13:55 UTC クラウド sune 持ち主（台帳 12/05 13:10【未】②・⑥写真の目 110秒 川を下る段 874×402）：右岸の大きな岩の一つが模様の無い明るい灰の滑らかな塊＝焼き物に見えた。
    //   光の筋で当てると、岸の石（bankRocks）でなく共通の川石（world_water.js の st.rockMesh・色 0x6e6a62 一色・光沢 0.6）だった。
    //   →この戦では共通の川石にも岸の石と同じ石の肌（斑・割れ目・地衣）を掛け、色と光沢を夜の岸の石に揃える（形・数・描く回数は同じ。?suneishi=0 で前）
    for (const st of W.def?.streams || rt.def?.streams || []) if (st.rockMesh?.material && !/[?&]suneishi=0/.test(location.search)) {
      const m = st.rockMesh.material; m.color.setHex(0x55524a); m.roughness = 0.95; ishiSkin(m, 5.0); m.needsUpdate = true;
    }
    applyLook(rt, 'night');

    // ---- 長篠城（北西の崖の上）：塀の上の松明と、奥平の旗 ----
    rt.scene.add(hut(W, CASTLE.x - 6, CASTLE.z - 4, 10, 6, 0.2, { h: 3, wall: 0x6e5a44 }));
    rt.scene.add(yagura(W, CASTLE.x + 16, CASTLE.z + 14), yagura(W, CASTLE.x - 18, CASTLE.z + 12));
    // 12/15 kaito「砦とかもちゃんとなってるかな」：松明は「塀の上」なのに塀が無く、小屋と櫓だけが崖の上に立っていた
    //   →台地の縁（城から二十六m・崖の縁は二十八m）を板塀で巡らせ、北（宇連川の奥・本丸の側）に冠木門。縄張りは推定（長篠城跡の本丸の土塁の巡りを手本・docs/forts_1215.md）
    { const R = 26, N = 16, gapA = Math.PI;   // 北（-z）の口・見送りの城兵（城から二十四m）を塀の内に
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
        if (Math.abs(Math.atan2(Math.sin(am - gapA), Math.cos(am - gapA))) < Math.PI / N) continue;
        rt.scene.add(castleBoardFence(W, [CASTLE.x + Math.sin(a0) * R, CASTLE.z + Math.cos(a0) * R, CASTLE.x + Math.sin(a1) * R, CASTLE.z + Math.cos(a1) * R], { h: 2.4, samaStep: 1.5 }));
      }
      rt.scene.add(kabukimon(W, CASTLE.x, CASTLE.z - R, 2.7, 0, { doors: false })); }
    for (const [dx, dz] of [[10, 18], [-4, 22], [-16, 16], [20, 4]]) rt.scene.add(nobori(W, CASTLE.x + dx, CASTLE.z + dz, 'okudaira', 5.5));
    for (const [dx, dz] of [[14, 20], [-8, 23]]) W.addFire(CASTLE.x + dx, CASTLE.z + dz, { h: 1.6 });
    // 12/05 04:05 UTC クラウド sune 持ち主（K285・物差し③）：塀の内の城兵四十は見せかけの絵だった（五十二の本物に。関所の山 198→228）。行軍の列（十八）を外した後、関所の本物の兵の山が 198（物差し 233）に下がった
    //   →同じ所・同じ数を、本物の奥平の城兵（持ち場を動かず斬り合わない・狙われない）に替える。崖の上から川を下る強右衛門を見送る
    // 12/05 05:00 UTC クラウド sune 持ち主（⑥写真の目・12秒）：城の真ん中から十六m（崖の縁まで十二m）では崖の林に隠れ、川べりの本人から72m で体も描かれず、前後の写真が同じだった
    //   →同じ数のまま、川べり（START）を向く台地の縁の手前（城から二十四m・崖の縁は二十八m）に出し、川の方を向けて見送らせる
    { const CG = { x: CASTLE.x + 21.4, z: CASTLE.z + 10.9 };
      const cg = allyGroup(rt, { faction: 'tokugawa', name: '長篠城の城兵', fullStrength: true, anchor: CG, facing: Math.atan2(START.x - CG.x, START.z - CG.z), width: 14, spacing: 1.8, aggro: 0, seekRange: 0, order: 'hold', noAI: true, noRout: true, fixed: true },
        [{ type: 'ashigaru', n: 44, o: { flag: null } }, { type: 'samurai', n: 8 }]);
      // 12/05 05:58 UTC 同じ持ち主（⑥写真の目・75秒の川・120秒の山・200秒の頂）：下の中央の味方の隊の札（battle_cards.js）に『長篠城の城兵 50』が一戦じゅう出て、
      //   忍ぶ二人に五十の組が付いているように見えた→見送りの城兵は札に出さない（g.noCard）
      cg.stay = true; cg.noEngage = true; cg.noReplay = true; cg.noCard = true; for (const u of cg.units) u.noTarget = true; }

    // ---- 武田の囲み：川の両岸の陣に焚き火と眠る兵、旗。遠くの山にも陣の火 ----
    const DA = (x, z, w, d, count, facing, flag, seed) => W.addDistantArmy({ x, z, w, d, count, facing, team: 1, armor: 0x3a2622, flagTex: flagTexture(flag), seed });
    CAMPS.forEach(([x, z], i) => {
      rt.scene.add(campfire(W, x, z));
      W.addFire(x, z, { h: 0.1 });
      const s = x > riverX(z) ? 1 : -1;
      DA(x + s * 12, z, 22, 12, 110, s > 0 ? -Math.PI / 2 : Math.PI / 2, i % 2 ? 'furin' : 'takeda', 521 + i);
      rt.scene.add(nobori(W, x + s * 4, z - 5, i % 2 ? 'furin' : 'takeda', 6), nobori(W, x + s * 4, z + 5, 'takeda', 6));
      // 物差し③（写真の目 11/18）：陣ごとに幟が二本で、囲みの陣が細く見えた。眠る兵の奥（川から離れる側）に幟の林を立て、一万五千の囲みの厚みを見せる（形と布は使い回し・兵の数は変えない）
      for (let k = 0; k < 5; k++) rt.scene.add(nobori(W, x + s * (20 + (k % 2) * 4), z + (k - 2) * 5, (i + k) % 3 ? 'takeda' : 'furin', 5 + (k % 2)));
    });
    rt.scene.add(jinmaku(W, 72, -40, 16, 10, 5), jinmaku(W, -74, 16, 14, 10, 5));
    // 11/21 クラウド17（司令塔：須原は夜の忍び脱出。兵を足すより松明の列と追っ手の気配で厚く・K285 の内＝灯だけで絵の兵は足さない）：
    //   両岸の囲みの外れに、見回りの道に沿った松明の列（灯だけ・地を照らさない小さな火）を立て、二つの見回りの組が松明を掲げて岸の道を行き来する。
    //   組が本人の四十m 内を通る間は、遠い足音が聞こえる（照らしも見つける目も持たない＝遊びは変えない）
    F.torchRows = [];
    for (let z = -150; z <= 60; z += 15) for (const s of [-1, 1]) {
      const x = riverX(z) + s * (34 + ((z / 15) & 1) * 6);
      const f = W.addFire(x, z, { h: 1.8, size: 0.32, smoke: false }); f.noLight = true; F.torchRows.push(f);
    }
    F.searchers = [-1, 1].map((s, i) => ({ s, t: i * 0.5, fires: [0, 1, 2].map(() => { const f = W.addFire(riverX(-100) + s * 26, -100, { h: 1.9, size: 0.38, smoke: false }); f.noLight = true; return f; }) }));
    rt.scene.add(tawara(W, 58, -26, 0.4, 5));
    // 医王寺山の勝頼の本陣（北東）と、鳶ヶ巣山の砦（南東の尾根）
    // 勝頼の本陣：見に行けば勝頼と旗本がいる（後ろの控えは軽い兵）
    // 11/18 クラウド k365-cloud-07：本陣を戦場の端（176）の内へ。-196 では勝頼の旗本が戦場の外に立ち、開戦で -176 へ一息に飛んだ（bot）
    F.kCamp = camp(rt, { x: 40, z: -166, facing: -Math.PI / 4, team: 1, faction: 'takeda', mon: 'takeda', armor: 0x3a2622, general: { name: '武田勝頼' }, guard: 15, reserve: 300, runTo: { x: 30, z: -158 } });
    for (const g of [F.kCamp.general?.group, F.kCamp.guard]) if (g) { g.aggro = 0; g.seekRange = 0; g.order = 'hold'; g.noAI = true; g.fixed = true; }   // 本陣は遠い医王寺山の背景。強右衛門の忍びには出てこない（史実でも本陣は動かない）
    DA(88, 100, 36, 12, 200, -Math.PI * 0.7, 'furin', 532);
    DA(120, -80, 30, 16, 200, -Math.PI / 2, 'takeda', 533);
    for (const [x, z] of [[54, -150], [84, 92], [118, -74]]) W.addFire(x, z, { h: 0.1 });

    // ---- 強右衛門（供の足軽のあとについてくる） ----
    const sg = allyGroup(rt, { faction: 'tokugawa', name: '鳥居強右衛門', anchor: { x: START.x - 1, z: START.z - 4 }, facing: 0, noRout: true, aggro: 3, width: 1 },
      // horse: false＝強右衛門は川を泳いで抜けた足軽（武将の表に顔があるので、名のある武将の決まりで馬に乗せられ、夜の川を騎馬で下っていた・11/18 写真）
      [{ type: 'ashigaru', n: 1, o: { name: '鳥居強右衛門', flag: null, hat: 'none', horse: false } }]);
    F.suneG = sg; F.sune = sg.units[0];
    // 12/25 19:50 クラウド sune 持ち主（18:20 写真の目：川の段で本人と強右衛門が水面に首だけで、夜の黒い水に溶けて誰が誰か分からない）：
    //   強右衛門は足軽の姿（type ashigaru）なので共通の名札（field_signs.js general）に入らず、初めの十四秒の印のあとは名が一度も出なかった
    //   →強右衛門にだけ u.nameTag を立て、味方の名のある将と同じ名札（35m 内・字は名だけ）を頭の上に出す（K1225NT・?k1225nt=0 で前）
    if (!/[?&]k1225nt=0(&|$)/.test(globalThis.location?.search || '')) for (const u of sg.units || []) u.nameTag = true;
    sg.noAI = true;   // 強右衛門は供のあとにつく筋書きで動く（味方の持ち場を起こす頭で、開戦すぐ見張りへ斬りかかり見つかった・11/17 bot）
    F.sune.hp = F.sune.maxHp = 320;
    // 12/12 07:35 クラウド sune 持ち主（act bot --mobile 269秒：追っ手の段＝控える段で強右衛門が討たれて負け）：下の update の「四割より下へは減らない」は毎コマの後で戻すだけで、
    //   命四割の所へ騎馬と徒の太刀が同じコマに重なると一気に0になって間に合わなかった→傷を受ける所（共通の rescueDamage の鎖）で四割に止める（?k1212sb=0 で前）
    if (K1212_SB) { const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; return u === F.sune && F.step === 4 && !F.ending && a > 0 ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.4)) : a; }; }
    // 12/25 09:40 クラウド sune 持ち主（act bot --mobile 0919：山の段へ上がって二十一秒＝180秒で、本人は命100のまま斬り合っている所で強右衛門が囲まれて討たれ負け）：
    //   川で見つかって呼ばれた番兵が岸まで追って来ると、命320 が一度に削られた→山の段（step 2）は本人が三十m 内にいる間だけ二割五分より下へ減らさない（二十m を超えると強右衛門は的を捨てて駆け上がる＝上の K1212_SB。
    //   0924 の一本は十五m では救えず＝本人が坂を先に登る間に二十m の手前で斬り合って討たれた）。落馬・甲冑の打撲の傷も止まるよう hpFloor も同じ間だけ（update）。
    //   本人が離れて置き去りにすれば今のまま討たれうる。?k1225hl=0 で前
    if (K1225_HL) { const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; if (u !== F.sune || !(F.step === 2 || (K1226_RV && F.step === 1)) || F.ending || !(a > 0)) return a;
        const pu = rt.player && rt.player.u; if (!pu || !pu.alive || (Math.hypot(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z) > 30 && !(K1226_CL && F.step === 2 && F.suneG?._climb))) return a;
        return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.25)); }; }

    rt.setPhase('brief');
    rt.obj('main', '強右衛門と川を下れ', 'main');
    rt.obj('stealth', '見張りに見つからずに抜けよ', 'side');
    rt.marker('sune', unitPos(F.sune), '鳥居強右衛門', { h: 2.6 });
    // 12/27 22:00 UTC クラウド sune 持ち主（道明寺の持ち主の数え『印0の間』sune 776）：十四秒で強右衛門の印を外し、川の段の始め（十八秒・鳴子の縄の印）まで四秒は印が0だった
    //   →強右衛門の印は start で鳴子の縄の印を立てる時に外す（K1227_MG・?k1227mg=0 で前）
    if (!K1227_MG) rt.after(14, () => rt.unmark('sune'));
    rt.say('鳥居強右衛門', `${nm(rt)}殿、ここから忍ぶぞ。流れに身を沈めて下れ`, 4.5);
    rt.say('鳥居強右衛門', '岸に武田の見張りぞ。松明の明かりへ入るな', 4.5);
    if (rt.G.rank > 0) rt.say('鳥居強右衛門', '組の者は城に残してきた。忍ぶには二人が限りじゃ', 3.5);
    rt.say('', '明かりを避け、構えたまま歩け。走れば音で知れる。川の中を忍べ', 7);
    rt.after(18, () => this.start(rt));
  },

  makePatrol(rt, p, i, at) {
    const W = rt.world;
    const z = at ? at.z : p.z0 + (p.z1 - p.z0) * ((i * 0.37) % 1);
    const x = at ? at.x : riverX(z) + p.side * p.off;
    const g = enemyGroup(rt, { faction: 'takeda', name: '武田の見張り', anchor: { x, z }, facing: 0, order: 'hold', noAI: true, noEngage: true, aggro: 0, width: 2, spacing: 1.3, morale: 75, fleeDir: { x: p.side, z: 0 }, dmgMult: 0.7 },
      [{ type: 'ashigaru', n: 2, o: K1212_SB ? {} : { flag: null } }]);   // 同じ直し（見張りの指物）
    // 12/05 06:02 UTC クラウド sune 持ち主：act bot --mobile で山の段（116秒）に倒れた＝見張りの足軽の一太刀が共通の床（命の五割×倍0.7）で毎回35、
    //   一秒置きの二太刀（103・104秒）と三太刀目で命100→0。松明を持った見張り二人に三太刀で討たれるのは重すぎる→本人に当たる時だけ 0.5（一太刀25・供への強さは同じ）
    g.dmgMultPlayer = 0.5;
    g.noAI = true; g.scriptWatch = true;   // 見張りは筋書きが動かす（大将の頭の「敵が間近なら打って出る」で、気づく前に斬りかかってきた・11/17 bot）
    const w = { g, p, x, z, idx: i, dir: i % 2 ? 1 : -1, pause: 0, look: 0, sus: 0, R: SEE, fan: fanMesh(), glow: glowMesh(), ph: i * 1.7 };
    w.fire = W.addFire(x, z, { torch: true, h: 1.9, lightStrength: 2.6 });   // 松明の点光源 6 だと川面が半径10mの橙の板（11/18 写真 160秒）
    rt.scene.add(w.fan, w.glow);
    return w;
  },

  start(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1;
    rt.setPhase('river');
    F.riverT = rt.t;
    rt.say('鳥居強右衛門', '参ろう。……わしから離れすぎぬよう頼む', 3);
    if (K1227_MG) rt.unmark('sune');
    rt.marker('net', { x: riverX(NET_Z), z: NET_Z }, '鳴子の縄', { h: 1.6, ...K1211_SN });
  },

  // 見つかった：見張りが声を上げ、近くの陣から番兵が出てくる
  spotted(rt, w, why) {
    const F = rt.flags;
    if (w && w.alerted) return;
    if (w) { w.alerted = true; w.on = false; w.sus = 0; w.fan.visible = false; w.g.aggro = 12; w.g.noAI = false; w.g.noEngage = false; w.g.order = 'attack'; w.g.seekRange = 30; w.g.scriptWatch = false; }
    F.found++; F.spotT = rt.t;
    F.alert = Math.min(3, F.alert + 1);
    if (F.found === 1) rt.objFail('stealth');
    // 11/19 06:50 UTC クラウド sune 持ち主：山の段（198秒）で見つかっても『川に誰かおるぞ』、静まると『また流れに身を沈めて』と言った（描かずの通しの台詞）→ 山では山の言葉に
    // 同じ持ち主：見張りが続けて気づくと、同じ叫びが一秒おきに三度・『見つかった』の札が二枚続いた（101〜103秒）→ 札と声は八秒に一度まで
    const sayOk = rt.t - (F.spotSayT ?? -99) >= 8; if (sayOk) F.spotSayT = rt.t;
    if (sayOk) rt.banner('見つかった', why);
    if (sayOk) rt.say('武田の見張り', F.step >= 2 ? '曲者じゃ！　山に誰かおるぞ！' : '曲者じゃ！　川に誰かおるぞ！', 2.5);
    const p = rt.player.u.pos;
    rt.army.play('eshout', p, 1.6);
    rt.after(0.8, () => sfx('taiko', 0.6));
    // 近くの陣から番兵が駆けつける
    let best = null, bd = Infinity;
    for (const [x, z] of CAMPS) { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = { x, z }; } }
    if (best && bd < 90 && (F.guards || []).filter((g) => !gone(g)).length < 2) {
      const s = best.x > riverX(best.z) ? 1 : -1;
      // 退く時は川に沿って本人から離れる向きへ（真横の陣へ退くと陣幕の壁 x64 に六人重なって止まった・11/18 06:05 act bot 131秒）
      // 焚き火の川寄り8mから出る（(64,-38) の陣は焚き火の東が陣幕の壁 x64 で、番兵6人が壁を挟んで重なり止まった）
      // 12/23 19:45 UTC クラウド sune 持ち主（描かずの照らし _sune_guard.mjs：見つかって呼ばれた番兵が共通の spawn_hide で戦場の東南の端の群れ (142,-137) へ移され、
      //   二十五秒 hold で立ったまま（遠景の大軍 #9 の中）、その後も百五十m を歩くうちに崩れ、一度も斬り合わずに消えて『追っ手を退けよ』が本人の手無しで済んだ）：
      //   共通の K712（本人の百二十m 内の寄せる組は百二十m 先に立てて歩かせる）でも陣から遠い所へ移されていた。
      //   番兵は呼ばれた陣の奥（幟の林の後ろ・焚き火から二十二m）から出て、川寄りの持ち場へ駆けて本人に斬りかかる（popOk＝筋書きの出所のまま。K1218_SP の追っ手と同じ）。?k1223bg=0 で前
      // 12/24 19:55 UTC クラウド sune 持ち主（重さ）：860秒の通し二本のうち一本で、見つかった 20.7秒の一コマが 225ms（def.watch の中で番兵の侍 89ms と足軽 62ms 以下四人を一度に作る）
      //   →侍一人だけその場で、弓・足軽は次のコマから一コマ二人ずつ組み立てる（共通の enemyGroup の queue 'foot'・queueLead 1・数・姿・持ち場・強さは同じ・組の数はすぐ零にならず印も消えない・K1224_GQ・?k1224gq=0 で前）
      let bg = null;
      if (K1223_BG) for (const k of [22, 16, 10, 4]) { const q = { x: best.x + s * k, z: best.z }; if (rt.world.walkable?.(q.x, q.z) !== false && !(rt.world.waterDepthAt?.(q.x, q.z) > 0.2)) { bg = q; break; } }
      const g = enemyGroup(rt, { faction: 'takeda', name: '番兵', anchor: bg || { x: best.x - s * 8, z: best.z }, ...(bg ? { k712here: true } : {}), facing: -s * Math.PI / 2, order: 'attack', seekRange: 70, aggro: 12, width: 4, morale: 70, fleeDir: { x: s * 0.35, z: Math.sign(best.z - p.z) || -1 }, dmgMult: 0.7, ...(K1224_GQ ? { queue: 'foot', queueLead: 1, onFull: (q) => { if (q._k1224gqA) q.anchor = q._k1224gqA; } } : {}) },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 + F.alert }]);
      if (g) g._k1224gqN = 4 + F.alert;
      if (bg && g) { g.popOk = true; g.k781solo = true; const a = { x: best.x - s * 8, z: best.z }; if (K1224_GQ && g.units.length < g._k1224gqN) { g._k1224gqA = a; } else g.anchor = a; g._k1223bg = rt.t; }   // K1224_GQ：残りが陣の奥で揃ってから持ち場を川寄りへ（先に移すと後の足軽が本人の近くに湧いた・bot 2本が山の段で討たれた）   // k781solo：共通の波まとめ（wave_gather）で二十四秒待たせない（騒ぎに駆けつける組）
      F.guards = [...(F.guards || []), g];
      rt.marker('guard' + F.guards.length, centerOf(g), () => `番兵・${moraleWord(g.morale)}`, { red: true, group: g });
    }
    if (sayOk) rt.after(2.5, () => rt.say('鳥居強右衛門', F.found > 1 ? 'またか……！　斬り抜けて、闇に紛れるほかない' : 'しまった！　斬り抜けるぞ。騒ぎが大きくなる前に片を付けよ', 3.5));
    // しばらくして騒ぎが静まれば、見張りの目は厳しくなる
    rt.obj('flee', '追っ手を退けよ', 'order');
  },

  // 見張りを一つ動かし、目の届く所に誰かいれば怪しむ
  watch(rt, w, dt) {
    const F = rt.flags;
    const W = rt.world;
    const g = w.g;
    if (gone(g)) { w.on = false; w.fan.visible = false; w.glow.visible = false; if (w.fire) { W.removeFire(w.fire); w.fire = null; } return; }
    // 斬られた見張りは声を上げる
    if (!w.alerted && g.units.some((u) => !u.alive || u.hp < u.maxHp)) this.spotted(rt, w, '見張りに斬りかかった');
    const u0 = g.units.find((u) => u.alive);
    if (w.alerted) {
      w.fan.visible = false;
      if (w.fire && u0) moveFire(w.fire, W, u0.pos.x + Math.sin(u0.heading + 0.6) * 0.4, u0.pos.z + Math.cos(u0.heading + 0.6) * 0.4, 1.9);
      if (w.fire) drawGlow(W, w.glow, w.fire.x, w.fire.z, 5.5, rt.t + w.ph); else w.glow.visible = false;
      return;
    }
    const t = rt.t + w.ph;
    if (w.fixed) {
      // 鳴子の番：その場で、川と岸をゆっくり見渡す
      w.look = w.base + Math.sin(t * 0.62) * 0.95;
    } else {
      const p = w.p;
      const spd = 1.3 * (1 + F.alert * 0.15);
      if (w.pause > 0) {
        w.pause -= dt;
        // 角で立ち止まり、松明を振って川を照らす
        const toRiver = -p.side * Math.PI / 2;
        w.look = toRiver + Math.sin(t * 0.9) * 0.9;
      } else {
        w.z += w.dir * spd * dt;
        if (w.z > p.z1) { w.z = p.z1; w.dir = -1; w.pause = 4; }
        if (w.z < p.z0) { w.z = p.z0; w.dir = 1; w.pause = 4; }
        w.x = riverX(w.z) + p.side * p.off;
        // 歩きながら、ときどき川の方をうかがう
        const along = w.dir > 0 ? 0 : Math.PI;
        w.look = along + ad(along, -p.side * Math.PI / 2) * (0.35 + 0.3 * Math.sin(t * 0.7));
      }
      g.anchor.x = w.x; g.anchor.z = w.z;
    }
    g.facing = w.look;
    for (const u of g.units) if (u.alive && !u.target) u.heading += ad(u.heading, w.look) * Math.min(1, dt * 3);
    if (w.fire && u0) moveFire(w.fire, W, u0.pos.x + Math.sin(u0.heading + 0.6) * 0.4, u0.pos.z + Math.cos(u0.heading + 0.6) * 0.4, 1.9);
    const R = w.R * (1 + F.alert * 0.12) * (F.look === 'dawn' ? 1.3 : 1);
    const ex = w.x, ez = w.z;
    w.on = true;
    // 明かりは松明の足もと（少し前へ寄る）に。目の届く扇より小さい
    if (w.fire) drawGlow(W, w.glow, w.fire.x + Math.sin(w.look) * 1.2, w.fire.z + Math.cos(w.look) * 1.2, 5.5, t);
    // 目と耳：自分と強右衛門
    const P = rt.player;
    const sp = Math.hypot(P.u.vel.x, P.u.vel.z);
    const sneak = P.guard || sp < 2.6;
    const run = sp > 4.6;
    let gain = 0;
    for (const t2 of [P.u, F.sune]) {
      if (!t2 || !t2.alive) continue;
      const dx = t2.pos.x - ex, dz = t2.pos.z - ez, d = Math.hypot(dx, dz);
      const wet = inRiver(t2.pos.x, t2.pos.z);
      let v = 0;
      if (d < R && Math.abs(ad(w.look, Math.atan2(dx, dz))) < HALF) v = 1.15 - (d / R) * 0.7;
      if (d < 2.4) v = Math.max(v, 1.4);
      // 足音：走れば遠くまで聞こえる（川の中なら水音）
      if (run && d < (wet ? 15 : 13)) v = Math.max(v, 0.35 + 0.4 * (1 - d / 15));
      else if (!sneak && d < 4.5) v = Math.max(v, 0.3);
      let mul = sneak ? 0.45 : run ? 1.5 : 1;
      if (wet && !run) mul *= 0.5;
      gain = Math.max(gain, v * mul);
    }
    if (F.step < 1) gain = 0;   // K358：強右衛門の話の間（川へ入る前）は見つからない。始まってすぐ見つかり番兵と本陣が下りて来ていた
    if (gain > 0) w.sus = Math.min(1, w.sus + gain * dt * 0.95);
    else w.sus = Math.max(0, w.sus - dt * 0.22);
    // 怪しんだら、灯りを向けて立ち止まる
    if (w.sus > 0.35 && !w.fixed) w.pause = Math.max(w.pause, 1.2);
    const id = 'sus' + w.idx;
    if (w.sus > 0.3 && !w.susMark) { w.susMark = true; rt.marker(id, () => ({ x: w.x, z: w.z }), '見張り', { red: true, h: 2.4 }); if (!(F.susT > rt.t)) { F.susT = rt.t + 10; rt.bark('見張りがこちらをうかがっている……動くな、灯りの外へ', true); } }
    if (w.sus < 0.15 && w.susMark) { w.susMark = false; rt.unmark(id); }
    // 頭上の赤い印は名だけ（「怪しんでいる」「見つかりそう！」の字は出さない・kaito 10/23 字は名だけ）。怪しみの強さは扇の縁の濃さで見せる。毎コマ印を作り直さない
    F.maxSus = Math.max(F.maxSus || 0, w.sus);
    // 怪しんでいる間だけ、目の届く扇の縁を薄く見せる
    w.fan.visible = w.sus > 0.12;
    if (w.fan.visible) { w.fan.material.opacity = Math.min(0.75, 0.15 + w.sus * 0.6); drawFan(W, w.fan, ex, ez, w.look, R, HALF); }
    if (w.sus >= 1) { rt.unmark(id); w.susMark = false; this.spotted(rt, w, w.hill ? '中腹の見回りの松明に照らされた' : w.fixed ? '鳴子の番に見つかった' : '見張りの松明に照らされた'); }   // 中腹の見回りも fixed を立てるので、山で『鳴子の番』と出た（131秒・11/19 07:10 UTC クラウド sune 持ち主）
  },

  // 鳴子の縄を切る
  cutNet(rt) {
    const F = rt.flags;
    if (F.netCut) return;
    F.netCut = true;
    rt.uninteract('net');
    rt.unmark('net');
    rt.scene.remove(F.net);
    sfx('ui');
    rt.bark('鳴子の縄を切った。鳴子は音もなく流れに沈んだ');
    rt.say('鳥居強右衛門', '見事じゃ。……さあ、この先は囲みの外れ。岸へ上がる所まで、あと少し', 4);
    rt.marker('exit', EXIT, '岸へ上がる所', { h: 1.5, ...K1211_SN });
    rt.zone('exit', EXIT.x, EXIT.z, 6);
    if (!K1225_NA) rt.obj('main', '下手の岸へ上がれ', 'main');   // K1497 足し：岸へ着くだけの任務は立てず、川を下る任務の続きにする（下の K1225_NA）
  },

  // 鳴子が鳴った
  netRang(rt) {
    const F = rt.flags;
    if (F.netCut) return;
    F.netCut = true; F.netRang = true;
    rt.uninteract('net');
    rt.unmark('net');
    rt.army.play('knock', { x: riverX(NET_Z), z: NET_Z }, 1.4);
    rt.bark('からからから……！　鳴子が鳴った', true);
    for (const w of F.netGuards) this.spotted(rt, w, '鳴子の縄に掛かった');
    rt.marker('exit', EXIT, '岸へ上がる所', { h: 1.5, ...K1211_SN });
    rt.zone('exit', EXIT.x, EXIT.z, 6);
    if (!K1225_NA) rt.obj('main', '下手の岸へ上がれ', 'main');   // K1497 足し：岸へ着くだけの任務は立てず、川を下る任務の続きにする（下の K1225_NA）
  },

  // 岸へ上がり、雁峰山へ
  ashore(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2;
    rt.setPhase('hill');
    rt.unmark('exit'); rt.unzone('exit');
    rt.award((t) => t.side.push('武田の囲みを抜けた'), '武田の囲みを抜けた');
    rt.banner('囲みを抜けた', '豊川の流れを下り、武田の陣の外れへ');
    rt.say('鳥居強右衛門', 'ここまで来れば……。あの山が雁峰山じゃ。頂で狼煙を上げれば、城からも見える', 4.5);
    rt.say('鳥居強右衛門', '殿（奥平信昌）とは、抜けたら狼煙で知らせると約してある', 3.5);
    rt.obj('main', '雁峰山で狼煙を上げよ', 'main');
    rt.marker('kanbo', KANBO, '雁峰山の頂（狼煙）', { h: 2 });
    // 山の中腹の見回り
    const w = this.makePatrol(rt, { side: -1, z0: 0, z1: 0, off: 0 }, 9, { x: -52, z: 98 });
    w.hill = true; w.pts = [[-52, 98], [-74, 88]]; w.k = 1; w.fixed = true; w.base = 0;
    F.pat.push(w);
    rt.addInteract('smoke', KANBO, '狼煙を上げる', () => this.smoke(rt), { r: 3.2, hold: 2.5 });
    // 山を登るだけの間を空けない：中腹の見回りと、夜明けの近さを告げる
    rt.after(12, () => { if (F.step === 2) rt.say('鳥居強右衛門', '中腹に見回りの松明じゃ。木の陰を回って登れ', 3.5); });
    rt.after(30, () => { if (F.step === 2) { rt.bark('東の空が白みはじめた。頂はもうすぐ'); rt.army.play('eshout', { x: CASTLE.x, z: CASTLE.z }, 0.6); } });
  },

  // 狼煙を上げる
  smoke(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3;
    rt.setPhase('smoke');
    rt.uninteract('smoke'); rt.unmark('kanbo');
    // 12/11 クラウドわ kaito_play_1211 の19・43：狼煙の後、案内の印が任務の札の行き先（共通の advanceTarget）で頂から川の方 (-9,66) を指し、
    //   見回りの段は赤い印しか無く行き先のピンが消え、初めての人は頂から七十m 下で立ったまま追っ手が供と物見に崩され、保険の百十秒で送り出しが済んでいた。
    //   見回りが上がってくる頂を、送り出すまでの行き先の印にする（?k1211sn=0 で前）
    if (K1211_SN.guidePriority) rt.marker('kanboHold', KANBO, '雁峰山の頂', { h: 2, ...K1211_SN });
    rt.objProgress('main', '狼煙が上がった');
    const W = rt.world;
    let y = W.heightAt(KANBO.x, KANBO.z);
    // 狼煙の焚き場：積んだ薪の上に火。火より煙が主（火が大きすぎると、近くで光の塊に見える）
    // ⑥写真の目 11/18 22:52 UTC クラウド sune 持ち主：焚き場が頂の印の一m 東で、狼煙を上げた本人が火の上に立ち、足もとに炎が重なった（141秒・874×402）
    //   →焚き場は本人の立つ所から三m 北（城の向き）に置く。頂の空地（十m）の中に収める
    const pp = rt.player.u.pos;
    let fx = pp.x, fz = pp.z - 3;
    { const dx = fx - KANBO.x, dz = fz - KANBO.z, d = Math.hypot(dx, dz); if (d > 6) { fx = KANBO.x + dx / d * 6; fz = KANBO.z + dz / d * 6; } }
    // 12/19 17:50 UTC クラウド sune 持ち主（07:58［未］③ 描く写真 追っ手の段の始め1・3・6秒 874×402：狼煙の煙も焚き火も画面に一度も入らない）：
    //   焚き場が本人の三m 北＝追っ手の段の始めに下の道（西）へ目を向けると右の外、しかも目から十m 足らずで煙の粒が近さで薄まっていた。
    //   →焚き場を頂の西寄り（下の道の向きから北へ三十五度・頂から五・五m・空地の内）に置き、下の道を見る目の前に煙が立つ様に。本人が二・五m 内なら奥へ二m（?k1219nr=0 で前）
    if (K1219_NR) {
      fx = KANBO.x - 0.917 * 5.5; fz = KANBO.z - 0.399 * 5.5;
      if (Math.hypot(pp.x - fx, pp.z - fz) < 2.5) { fx -= 0.917 * 2; fz -= 0.399 * 2; }
      y = W.heightAt(fx, fz);
    }
    rt.scene.add(campfire(W, fx, fz));
    const f = W.addFire(fx, fz, { h: 0.2 }); f.size = 1.5;
    // 11/19 07:50 UTC クラウド sune 持ち主（物差し⑥ 写真の目・262秒・874×402）：太さ 3.2・2.6 の二本だけでは、頂の十m の内から見ると粒が画面より大きく写り
    //   world_smoke の「画面より大きい粒は消す」で狼煙の柱がほぼ見えなかった→近くで写る細い柱（1.3〜1.6）を四本重ね、遠くから見せる太い一本（2.6）を残す（煙の入れ物は同じ・48本の内）
    F.smokeCols = [W.addSmokeColumn(fx, y + 1.2, fz, { size: 1.6 }), W.addSmokeColumn(fx + 0.5, y + 1.4, fz - 0.3, { size: 1.4 }), W.addSmokeColumn(fx - 0.4, y + 1.3, fz + 0.4, { size: 1.3 }),
      W.addSmokeColumn(fx + 0.2, y + 6, fz + 0.2, { size: 1.5 }), W.addSmokeColumn(fx + 0.4, y + 2, fz + 0.4, { size: 2.6 })];
    // 12/19 17:50 UTC クラウド sune 持ち主（同じ③の続き・描く写真 追っ手の段の始め1秒 874×402）：焚き火は目の前に入ったが煙が一筋も写らない＝
    //   九m の目からは太さ 1.3〜1.6 の粒でも画面の半分より大きく写り、world_smoke の「大きい粒は薄める」でほぼ消えていた。
    //   →近くで写る細い柱（0.55・0.75・昇りは九〜十二m）を二本足す（煙の入れ物は同じ・48本の内・描く回数は同じ）（?k1219nr=0 で前）
    // 12/19 19:50 UTC クラウド sune 持ち主（上の［未］煙の粒が写らない）：描く写真（874×402・焚き場を目の前に）で煙は写っていたが、夜明け前の空の色（0.15）で
    //   空より暗い細い筋になり、山の影に溶けていた→夜明けの後は近くの煙の色を、下の火と白む空に照らされた明るい灰に（描く直前に色の下限だけ上げる・
    //   数・太さ・描く回数は同じ・この戦の間だけ・?k1219nl=0 で前）
    const SC = W.smokeCol;
    if (K1219_NL && SC && !SC.pts.userData.suneLit) {
      SC.pts.userData.suneLit = true;
      const ob = SC.pts.onBeforeRender;
      SC.pts.onBeforeRender = function (...a) {
        ob.apply(this, a);
        if (typeof window === 'undefined' || window.__game?.battle !== rt) return;
        const c = SC.pts.material.uniforms.color.value;
        // 01/02 15:40 UTC クラウド sune 持ち主（やる事リスト「300秒 頂で狼煙の煙の柱が写らない」）：頂の焚き場を十一m の目で撮る道具（prototype/tools/_sune_noroshi_probe.mjs）で
        //   粒の濃さを色で書き出した＝細い柱の芯は濃さ 0.25 ほどで描かれていた（数・近さの薄めは根ではない）。写らない根は色＝灰 0.5 が夜明けの空（0.4〜0.45）と奥の山の明るさに近く、溶けていた
        //   →下の火と白む空に照らされた白い煙（0.82）に。色の下限だけ・数・太さ・描く回数は同じ（?k0102nrw=0 で前）
        if (K0102_NRW) { c.r = Math.max(c.r, 0.82); c.g = Math.max(c.g, 0.78); c.b = Math.max(c.b, 0.72); }
        else { c.r = Math.max(c.r, 0.5); c.g = Math.max(c.g, 0.47); c.b = Math.max(c.b, 0.44); }
      };
    }
    if (K1219_NR) F.smokeCols.push(W.addSmokeColumn(fx, y + 0.6, fz, { size: 0.55 }), W.addSmokeColumn(fx - 0.2, y + 0.9, fz + 0.15, { size: 0.75 }));
    for (const w of F.pat) { w.on = false; w.fan.visible = false; w.glow.visible = false; if (w.fire) { W.removeFire(w.fire); w.fire = null; } }
    for (const w of F.netGuards) { w.on = false; w.fan.visible = false; w.glow.visible = false; if (w.fire) { W.removeFire(w.fire); w.fire = null; } }
    applyLook(rt, 'dawn');
    rt.award((t) => { t.special = { label: '狼煙を上げた', pts: 20 }; }, '狼煙を上げた');
    rt.banner('狼煙が上がった', '夜が白む。長篠城から、かすかに鬨の声');
    rt.after(1.5, () => { rt.player.cine = { x: CASTLE.x, z: CASTLE.z, t: 3.5 }; rt.army.play('eshout', { x: CASTLE.x * 0.4 + KANBO.x * 0.6, z: CASTLE.z * 0.4 + KANBO.z * 0.6 }, 1.2); });
    rt.say('鳥居強右衛門', '聞こえるか……城の者が、狼煙に応えておる！', 3.5);
    rt.say('鳥居強右衛門', 'あとは岡崎へ走るだけじゃ。家康公と信長公に後詰を願い、必ず戻る', 4);
    rt.after(9, () => this.pursuit(rt));
    // 12/24 16:55 UTC クラウド sune 持ち主（重さ・全アカウントの最優先）：描かず iPhone 見なしの引っかかり（_f19_hikkakari 270秒 --ids=sune・ADDLOG）＝
    //   追っ手の段の始め 204.5秒が 119ms（見回りの侍大将〔馬上・kabuto_m〕の一人目 68ms・騎馬の一人目 23ms）＝この戦で初めて出る武田の馬と馬上の侍を戦の中で作っていた。
    //   名の無い侍は作り置き（army_reserve）に当たらず、支度の温めは戦の中ほどまでに形の置き場から追い出される→狼煙の九秒の間に、騎馬（馬の形）→馬上の侍の順に
    //   一コマずつ作って消して温める（共通の prewarmLooks・姿・数・強さ・出る刻は同じ・K1224_PH・?k1224ph=0 で前）
    if (!/[?&]k1224ph=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) {
      rt.after(5, () => { if (F.step === 3) prewarmLooks(rt, [{ team: 1, o: { faction: 'takeda' }, list: [{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }] }]); });
    }
  },

  // 狼煙に気づいた武田の見回りが、岡崎への道から山へ上がってくる
  pursuit(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.pT = rt.t;
    rt.setPhase('pursuit');
    // 11/19 02:58 UTC クラウド sune 持ち主：頂へ駆け上がった息のまま騎馬六と当たり、気力三割で受けに回って退き続ける回が3回に1回（討ち取り0〜1）。
    //   狼煙を焚く九秒の間に息を整えた形にして、気力を満たしてから見回りを迎える（傷は戻さない＝重さは残す）
    { const P = rt.player; if (P && P.maxSta) P.sta = Math.max(P.sta, P.maxSta); }
    // 11/19 08:00 UTC クラウド sune 持ち主：川の段の傷（足軽70）を負ったまま見回りを迎えると命が六割を切っていて、act bot が退き続け討ち取り0・突き4（bot_act_noroshi_0749）。
    //   狼煙を焚く九秒の間に傷を縛った形にして、命を七割までは戻す（七割より上は戻さない＝見回りとの斬り合いの重さは残す）
    { const u = rt.player && rt.player.u; if (u && u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.7); }
    sfx('taiko', 0.8);
    rt.army.play('hooves', { x: -150, z: 128 }, 1.4);
    rt.banner('武田の見回り', '狼煙に気づき、岡崎への道を駆け上がってくる');
    // 12/19 08:00 UTC クラウド sune 持ち主（⑥ 描く写真 170秒 874×402：追っ手の段の始めにカメラが空の頂を向き、坂を上がる騎馬とピンが画面の外）
    //   →送り出しの目向けと同じ手で、下の道（騎馬の来る方）へ目を向ける。?k1219pc=0 で前（枝 claude/sune-oite-cam-1219 から）
    if (K1219_PC) rt.after(0.8, () => { if (!F.ending && rt.player.u.alive) rt.player.cine = { x: -160, z: 128, t: 2.5 }; });
    rt.say('足軽', `${nm(rt)}殿、下の道に騎馬が！　狼煙を見られた！`, 3);
    rt.say('鳥居強右衛門', '道をふさがれては岡崎へ行けぬ。……頼む、あの者どもを退けてくれ', 4);
    // 12/23 12:00 UTC クラウド sune 持ち主（重さ・描かず iPhone 見なしの引っかかり 600秒：追っ手の段の始め 176.8秒が 88ms＝見回り九（騎馬五）を一コマで作る spawn 63・setMounted 55）
    //   →侍大将と騎馬一だけその場で作り、残りの騎馬と徒は一コマ二人ずつ（共通の enemyGroup の queue 'foot'・queueLead。数・並び・強さは同じ・?k1223pq=0 で前）
    const K1223_PQ = !(typeof location !== 'undefined' && /[?&]k1223pq=0(&|$)/.test(location.search));
    // 12/23 13:10 UTC クラウド sune 持ち主（上の後の描かずの引っかかり 200秒：175.5秒 87ms＝先頭の侍大将と騎馬一の二騎で spawn 52ms）→その場で作るのは侍大将一騎だけ（騎馬は次のコマから二人ずつ・?k1223pq1=0 で前）
    const K1223_PQ1 = !(typeof location !== 'undefined' && /[?&]k1223pq1=0(&|$)/.test(location.search));
    const g = enemyGroup(rt, { faction: 'takeda', name: '武田の見回り', anchor: { x: -160, z: 128 }, facing: Math.PI / 2, order: 'attack', seekRange: 120, aggro: 14, width: 6, morale: 80, fleeDir: { x: -1, z: 0.3 }, dmgMult: 0.6, speed: 3, ...(K1223_PQ ? { queue: 'foot', queueLead: K1223_PQ1 ? 1 : 2 } : {}) },
      [{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 4 }, { type: 'ashigaru', n: 4 }]);
    // 11/18 15:58 UTC クラウド sune 持ち主：騎馬の傷を dmgMult 0.6 にさらに 0.6 を掛けて 0.36 にしていた＝act bot の受けた傷が毎回0で「重く斬り合いたい」。二重の弱めを外す（騎馬も徒も 0.6・徒の二の手は 0.75）
    F.purs = g;
    if (K1218_SP) g.popOk = true;
    // 11/19 04:40 UTC クラウド sune 持ち主：頂から下りた所で見回りの騎馬に二十秒で命を半分削られ（騎馬84）、あとは退き続けて追っ手の段の討ち取り0（act bot 351秒）。
    //   本人に当たる時だけ 0.6→0.4（army_combat の dmgMultPlayer・味方の供と物見への強さは同じ）。受ける傷は0にしない
    g.dmgMultPlayer = 0.4;
    // 下の道には、見回りの後ろに武田の騎馬の塊が控える（軽い作り。kaito 0929）
    // 12/20 05:10 UTC クラウド sune 持ち主（重さ・描かず iPhone 見なしの引っかかり 600秒：一番長いコマが追っ手の段の始め 152.9秒 45ms＝見回り九・遠くの騎馬の塊二つ・物見の鉄砲を一コマで作る（spawn 26ms））
    //   →遠くの塊二つと物見の鉄砲は、一コマずつずらして作る（〇・二五〜〇・七五秒後・数と置き場は同じ・?k1220ps=0 で前）
    const ps = (dt, f) => { if (K1220_PS) rt.after(dt, () => { if (F.step === 4) f(); }); else f(); };
    ps(0.5, () => farHost(rt, -166, 146, 26, 14, 120, Math.PI / 2, 0x3a2622, 'takeda', 521, 'cavalry'));
    ps(0.75, () => farHost(rt, -150, 164, 20, 12, 80, Math.PI / 2 - 0.3, 0x8e1f16, 'akazonae', 522, 'cavalry'));
    // 勝ち筋：狼煙を見た徳川の物見の鉄砲が、頂の岩の陰に着いている。坂を上る騎馬を引きつけて撃つ
    // 11/18 20:05 クラウド sune 持ち主：物見の鉄砲（0.7）と供で味方の討ち取り8・本人0の回が残った（act bot）→ 0.5 に。一斉射は崩しの手（士気）で残す
    ps(0.25, () => {
    F.mimi = allyGroup(rt, { faction: 'tokugawa', name: '徳川の物見の鉄砲', anchor: { x: KANBO.x - 5, z: KANBO.z + 7 }, facing: -Math.PI / 2, width: 5, spacing: 1.6, aggro: 26, noRout: true, holdFire: true, order: 'hold', dmgMult: 0.3 },
      [{ type: 'gun', n: 4 }]);
    if (K1218_SP) F.mimi.popOk = true;
    });   // 頂の岩の陰の持ち場に据える（南の端 (-134,-95) へ移され、一斉射に間に合っていなかった）
    rt.after(3.5, () => rt.say('徳川の物見', '岡崎から参った。騎馬を坂へ引きつけて撃つ。崩れた所を突かれよ', 4.5));
    rt.obj('main', '見回りを退けよ', 'main');
    rt.marker('purs', centerOf(g), () => `武田の見回り・${moraleWord(g.morale)}`, { red: true, group: g });
    rt.after(70, () => { if (!gone(g)) { g.morale = 0; g.noRout = false; } });
    // 11/18 14:50 UTC クラウド sune 持ち主：追っ手が騎馬九人だけで、斬り合いが27秒で済み「斬り合う相手が少なくて退屈」（act bot）。
    //   騎馬の後から、下の道の陣の徒の兵（槍六・侍一）が遅れて坂を上がってくる＝騎馬を退けた所へ二の手。退ければ送り出す
    rt.after(14, () => {
      if (F.step !== 4 || F.ending) return;
      F.purs2 = enemyGroup(rt, { faction: 'takeda', name: '武田の徒の追っ手', anchor: { x: -168, z: 136 }, facing: Math.PI / 2, order: 'attack', seekRange: 120, aggro: 14, width: 5, morale: 70, noRout: true, fleeDir: { x: -1, z: 0.3 }, dmgMult: 0.75, speed: 2.6 },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }]);
      if (K1218_SP) F.purs2.popOk = true;
      // 11/28 15:50 UTC クラウド sune 持ち主（K582）：共通の向きの合図の猶予が本人に一つになり（K463・15:05）、act bot 3本に2本が追っ手の段で倒れた（徒の追っ手の侍45・三の手の足軽43を三太刀）。
      //   騎馬と同じく本人に当たる時だけ弱める（徒 0.75→0.55・三の手 0.85→0.6。供と物見への強さは同じ）。受ける傷は0にしない
      F.purs2.dmgMultPlayer = 0.55;
      rt.say('足軽', '騎馬の後ろから、徒の兵も上がってくるぞ！', 3);
      // 11/21 クラウド sune 持ち主：三の手と同じく、徒の追っ手も下の四十五秒の区切りまでは崩れず斬り合う（本人の討ち取り0〜2の回の直し）
      // 11/19 クラウド sune 持ち主：徒の追っ手が坂の下に残り、追っ手の段で百五十秒何も起きない回があった（act bot）→ 四十五秒で崩れて退く
      rt.after(45, () => { const g2 = F.purs2; if (g2 && !gone(g2)) { g2.morale = 0; g2.noRout = false; } });
    });
  },

  depart(rt) {
    const F = rt.flags;
    if (F.step >= 5) return;
    F.step = 5;
    rt.setPhase('end');
    rt.unmark('purs'); rt.unmark('kanboHold');
    if (!(rt._k780j?.t0 > 0)) F.noArmyBar = true;   // 12/12 23:20：逆寄せが先に始まっていたら数の札は下げない（下の k780Start）。11/18 cloud-04 の見回り：送り出した後の11秒、874×402 で小さな地図と数の棒が重なった（三回とも）。斬り合いは済んだので数の棒を下げる
    const g = F.suneG;
    g.order = 'path'; g.path = ROAD.slice(1).map((q) => [...q]); g.pathIdx = 0; g.speed = 4.5;
    F.sune.speed = F.sune.run = 5.5;
    // 12/12 10:50 UTC クラウド sune 持ち主：送り出す間に息を整えた形にして、気力を満たしてから取って返す新手を迎える（狼煙の段の九秒と同じ手・傷は戻さない・?k1212sb=0 で前）
    if (K1212_SB) { const P = rt.player; if (P && P.maxSta) P.sta = Math.max(P.sta, P.maxSta); }
    // 12/13 01:10 UTC クラウド sune 持ち主：追っ手の段で本人が受けて立つ様にした（K1213_PB）後、命が半ばを割ったまま逆寄せに入り、四波で命二割の『退』で 491秒に締め（act bot --mobile 0104）。
    //   送り出す間に傷を縛った形にして命を七割までは戻す（追っ手の段の始めと同じ・七割より上は戻さない）
    if (K1213_PB) { const u = rt.player?.u; if (u && u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.7); }
    // 同じ直し：新手（二十余り）に本人一人で当たると、味方がそばに無く退き続けて地図の隅で止まった（act bot 3本中2本・討ち取り0）。
    //   狼煙を見て岡崎から上がってきた徳川の物見の徒（侍一・足軽七）が頂で本人の脇に着く（味方の数は少しだけ・頂の鉄砲の前の列）
    // 12/20 05:20 UTC クラウド sune 持ち主（同じ引っかかりの測り：送り出しの 233.8秒 28ms＝D.depart 18）→物見の徒は〇・三秒後のコマで作る（K1220_PS・?k1220ps=0 で前）
    const mkKachi = () => {
      if (F.kachi || F.ending) return;
      const u = rt.player.u;
      F.kachi = allyGroup(rt, { faction: 'tokugawa', name: '徳川の物見の徒', anchor: { x: u.pos.x - 3, z: u.pos.z + 3 }, facing: Math.atan2(EXIT.x - u.pos.x, EXIT.z - u.pos.z), width: 6, spacing: 1.6, aggro: 30, seekRange: 60, noRout: true, order: 'attack', dmgMult: 0.5 },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }]);
      if (K1218_SP) F.kachi.popOk = true;
    };
    if (K1212_SB && !F.kachi) {
      if (K1220_PS) rt.after(0.3, mkKachi); else mkKachi();
      rt.after(6.5, () => rt.say('徳川の物見', '我らも残る。共に新手を食い止めよう', 3.5));
    }
    F.sune.invuln = true;   // 送り出した後は岡崎への道を駆けるだけ。残った敵に背を斬られて「討たれた」で任務が失敗に戻った（act bot 428秒）
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; }, '強右衛門を送り出した');
    if (!F.found) rt.award((t) => t.side.push('見つからずに抜けた'), '副任務：見つからずに抜けた');
    if (!F.found) rt.objDone('stealth');
    rt.say('鳥居強右衛門', `${nm(rt)}殿、かたじけない。城の皆に伝えてくだされ。……後詰は、必ず来ると`, 4.5);
    rt.banner('強右衛門、岡崎へ', '朝の道を、ひとり駆けていった');
    // ⑥写真の目 11/18 20:40 UTC クラウド sune 持ち主：送り出した後の画面が足もとの草ばかりで、駆けていく強右衛門の背が見えなかった→道の先へ目を向ける
    rt.after(1.2, () => { if (!F.ending && rt.player.u.alive) rt.player.cine = { x: ROAD[1][0], z: ROAD[1][1], t: 3.2 }; });
    rt.after(5, () => rt.say('', `――${nm(rt)}は夜を待ち、崖の細道から城へ戻った。奥平信昌に強右衛門の脱出を告げた`, 5));
    rt.player.u.invuln = true;
    rt.finish({}, 11);
  },

  fail(rt, why) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.objFail('main');
    rt.banner('強右衛門が討たれた', why);
    rt.say('', '――使いは岡崎へ届かなかった。城は、別の者を出すことになる', 4.5);
    rt.finish({}, 8);
  },

  update(rt, dt) {
    const F = rt.flags;
    const P = rt.player, p = P.u.pos;
    const S = F.sune, SG = F.suneG;
    // 12/18 23 UTC クラウド kaito2 毎時二（act bot --mobile 描かず・足跡）：城を囲む武田の備（馬場・内藤・真田・遠くの備。sune/depth.js は「夜なので動かない」）が
    //   共通の全軍の寄せ（all_out.js 12/14・持ち場の備も二十秒で前へ）で雁峰山の頂まで歩き、追っ手の段で本人の周りに敵四十七・「遠くの備」の侍の一太刀六十で 4本に 3本倒れた。
    //   囲みの備は持ち場のまま（stayFirm）。頂へ来るのは筋書きの追っ手と逆寄せの波だけ（?k1218sp=0 で前）
    // 12/19 04:40 UTC クラウド sune 持ち主（04:10 の［未］act bot 0359・0359-2：追っ手の段 210・235秒に「遠くの備」に囲まれ倒れた）：
    //   本人が近づくと本物に立つ眠る陣（depth_real.js・川の西の陣 (-74,16) は頂の百m 先）は、立った直後の二秒の内に共通の全軍の寄せ（all_out.js sendFront）が
    //   行き先を渡すと、あとで持ち場の印（stay）を付けても歩く下知（move）が残り頂まで来た。また持ち場の備は十八m 内を通る敵（物見・逆寄せの波）に
    //   共通の engageNear（depth_reserve.js）で stay を解かれ、そこへ全軍の寄せが『見える敵へ』（see・百十m）を渡して頂まで来た（act bot 0434 POSLOG_X で stay を解いた所を当てた）
    //   → 印は半秒ごと、史実で留まる印（histStay＝全軍の寄せが触らない。近くの斬り合いは今のまま）も付け、付ける時に全軍の寄せの下知を外して持ち場に戻す（?k1219st=0 で前）
    suneStay(rt);
    // 12/25 クラウド sune 持ち主（act bot --mobile 0010 の25秒 川の段：行き先の札 .gs-tag と小さな地図 #jk-map が 874×402 で重なる）：
    //   信貴山・真田丸・山中城と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・半秒に一度・?k1225gs=0 で前）
    if (typeof document !== 'undefined' && (F._k1225gsT = (F._k1225gsT || 0) - dt) <= 0) {
      F._k1225gsT = 0.5;
      if (!(F._k1225gsOff ??= /[?&]k1225gs=0/.test(globalThis.location?.search || ''))) {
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
    }
    if (K1224_CC) suneCorpseClear(rt, dt);
    // 12/12 07:30 クラウド sune 持ち主（act bot --mobile 269秒 ★★「死んだ相手を3秒以上狙い続けている」＝強右衛門が討たれて負けの締めに入った後、下の毎秒の狙い外しが止まり、敵が倒れた強右衛門を狙ったまま立った）
    //   →締めの間も一秒に一度、倒れた相手への狙いを外す（?k1212sb=0 で前）
    if (F.ending) { if (K1212_SB && (F.dtT || 0) <= rt.t) { F.dtT = rt.t + 1; for (const u of rt.army.units) { const t = u.target; if (u.alive && t && t.alive === false && !t.isStruct) { u.target = null; u.atk = null; } } } return; }
    if (!S.alive) { this.fail(rt, '囲みの中で、武田の兵に討たれた'); return; }
    // 11/21 クラウド17：見回りの組の松明が岸の道を行き来し、近くを通る間は遠い足音（上の F.searchers の訳）
    if (F.searchers) for (const q of F.searchers) {
      q.t += dt / 140; const k = 1 - Math.abs((q.t % 2) - 1), z0 = -140 + k * 190;
      q.fires.forEach((f, j) => { const z = z0 - j * 2.2, x = riverX(z) + q.s * (24 + j * 0.6); moveFire(f, rt.world, x, z, 1.9); });
      const f0 = q.fires[0], d = Math.hypot(f0.x - p.x, f0.z - p.z);
      if (d < 40 && (q.stepT = (q.stepT || 0) - dt) <= 0) { q.stepT = 0.55 + Math.random() * 0.2; sfx('step', 0.12 + 0.25 * (1 - d / 40)); }
    }
    // 11/19 06:50 UTC クラウド sune 持ち主：見回りを退ける段で、強右衛門は焚き場の東で物見の後ろに控えるだけなのに、本人が坂で倒れかけ（命4）る間に寄った騎馬に討たれて負けた（描かずの通し 322秒）
    //   →控える段（step 4）は命の四割より下へは減らない（その前の川と山の段は今のまま討たれうる）
    if (F.step === 4 && S.hp < S.maxHp * 0.4) S.hp = S.maxHp * 0.4;
    if (K1225_HL) { const pu = rt.player && rt.player.u; S.hpFloor = (F.step === 2 || (K1226_RV && F.step === 1)) && !F.ending && pu && pu.alive && (Math.hypot(pu.pos.x - S.pos.x, pu.pos.z - S.pos.z) <= 30 || (K1226_CL && F.step === 2 && SG._climb)) ? 0.25 : 0; }   // 上の rescueDamage と同じ間（K1225_HL・K1226_CL）
    // 12/25 11:05 クラウド sune 持ち主（10:08 の［未］act bot 0930 の 144秒・山の段で本人がそばにいるのに強右衛門が討たれた）：印を付けた act bot 4本で、強右衛門の命が
    //   刃でなく失血（wounds.js の woundTick）で0まで落ちていた（576秒・送り出しの後は invuln で戻った）。兵の失血は本人と違って弱まらず、命の下限（hpFloor・rescueDamage）も通らない
    //   ＝山の段で下限の二割五分に止めても、血が流れ続けて二十数秒で倒れた→下限の間は下限の少し上で血を止め、下限より下なら下限へ戻す（置き去りの間は今のまま・?k1225bl=0 で前）
    if (K1225_BL && S.hpFloor > 0) { if (S.wounds && S.hp <= S.maxHp * (S.hpFloor + 0.08)) S.wounds.bleed = 0; if (S.hp < S.maxHp * S.hpFloor) S.hp = S.maxHp * S.hpFloor; }
    // K358：夜の囲みの備（勝頼の本陣・旗本ほか）は持ち場を動かない。見つかった騒ぎで本陣ごと川へ下りて来て、忍びの戦が乱戦になっていた
    if (!F.stayDone && rt.t > 1) { F.stayDone = true; for (const g of rt.army.groups) if (g.team === 1 && !F.pat.some((w) => w.g === g) && !F.netGuards.some((w) => w.g === g)) g.stay = true; }
    // 本人が近づいて本物になった陣の備（depth_real の _fjN）は、眠る陣の兵：持ち場を動かず、斬りかからない（見つかって駆けつけるのは番兵だけ）
    // 12/12 クラウド sune 持ち主（act bot --mobile 226秒 追っ手の段 ★★「死んだ相手を3秒以上狙い続けている」6回＝敵の騎馬と鉄砲が倒れた供の足軽を狙ったまま立つ）：
    //   一秒に一度、倒れた相手への狙いを外して次の相手を拾わせる（?k1212sb=0 で前）
    if (K1212_SB && (F.dtT || 0) <= rt.t) { F.dtT = rt.t + 1; for (const u of rt.army.units) { const t = u.target; if (u.alive && t && t.alive === false && !t.isStruct) { u.target = null; u.atk = null; } } }
    if ((F.qcT || 0) <= rt.t) { F.qcT = rt.t + 1; for (const g of rt.army.groups) if (g.team === 1 && g._fjN && !g._quiet) { g._quiet = true; g.stay = true; g.order = 'hold'; g.aggro = 0; g.seekRange = 0; g.noEngage = true; g.noAI = true; } }
    // 終わりの地図の味方の数は城の五百（force）で見せる：川の供・山の物見など数人の味方の組は数に入れない（入れると、討たれ・退いた後に「味方0人」になった・11/18 07:55）
    for (const g of rt.army.groups) if (g.team === 0 && !g.noReplay) g.noReplay = true;
    // 11/18 06:05 UTC クラウド sune 持ち主：供の足軽（後詰）が陣へ逃げる番兵を追って (64,-39) の陣幕の壁に十人重なって止まり、その間に本人が川で囲まれて倒れた（act bot 281秒）→ 本人から離れて追わず、本人の後ろに寄る
    if ((F.tomoT || 0) <= rt.t) { F.tomoT = rt.t + 1; for (const g of rt.army.groups) if (g.team === 0 && /^供/.test(String(g.name)) && !g.routed) {
      g.seekRange = 16;
      // 11/18 14:55 UTC クラウド sune 持ち主：川を忍ぶ間（気づいた見張り・番兵がいない間）は、供は眠る陣の兵のそばでも斬りかからずに控える（hold）。
      //   「攻めよ」のまま眠る兵の30m内で止まり、歴史好きの bot に「敵が近いのに棒立ち」と見えた（70秒・river・供の足軽6人）
      const alert = F.step >= 2 || F.pat.some((w) => w.alerted && !gone(w.g)) || F.netGuards.some((w) => w.alerted && !gone(w.g)) || (F.guards || []).some((q) => !gone(q));
      g.order = alert ? 'attack' : 'hold';
      // 11/18 20:00 クラウド sune 持ち主：追っ手の段で供の足軽が先に駆け寄って討ち、本人は十二太刀当てて討ち取り0（act bot「斬り合う相手が少なくて退屈」）→ 見回りを退ける段は供の刃を四割に（本人が討つ）
      // 11/19 08:55 UTC クラウド sune 持ち主：act bot 3回のうち2回、追っ手の段の討ち取りが味方6〜8・本人2（突き6）で「斬り合う相手が少なくて退屈」→ 供の刃 0.4→0.25・物見の鉄砲 0.5→0.3（一斉射の崩しの手＝士気はそのまま）
      g.dmgMult = F.step >= 4 ? 0.25 : 1;
      const c = g.center(), d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > 14 || Math.hypot(g.anchor.x - p.x, g.anchor.z - p.z) > 10) { g.anchor.x = p.x - Math.sin(P.u.heading) * 4; g.anchor.z = p.z - Math.cos(P.u.heading) * 4; }
    } }
    // 強右衛門は供のすぐ後ろにつく（忍び足なら忍び足で）
    if (F.step < 5) {
      // 11/18 クラウド sune 持ち主：見回りを退ける段で、強右衛門が本人について坂の斬り合いへ下り、騎馬に囲まれて討たれた（act bot 437秒）→ 狼煙の焚き場の東、物見の鉄砲の後ろで待つ
      const back = F.step === 4 ? { x: KANBO.x + 4, z: KANBO.z + 3 } : { x: p.x - Math.sin(P.u.heading) * 2.2, z: p.z - Math.cos(P.u.heading) * 2.2 };
      // 12/12 クラウド sune 持ち主（⑥ 20秒 1600×900：本人の真後ろ二・二m は肩越しのカメラの真下で、川に沈んだ強右衛門が画面に出ず、二人で忍ぶ絵にならなかった）
      //   →川の段は本人の斜め後ろ（流れの真ん中の側へ一・六m・後ろへ〇・八m）につき、肩越しに並んで見える。?k1212sb=0 で前
      //   12/12 04:50 同じ持ち主（iPhone 高 60秒：縄の六m 手前の待ちで、流れの真ん中の側が本人の右＝肩越しのカメラの下に当たり、また画面に出なかった）
      //   →カメラが本人の横のどちらにいるかを見て、その逆の側へつく（カメラが無い時は前のまま流れの真ん中の側）
      if (K1212_SB && F.step <= 1) { const sh = Math.sign(riverX(p.z) - p.x) || 1, fx = Math.sin(P.u.heading), fz = Math.cos(P.u.heading), cp = rt.camera && rt.camera.position;
        const cl = cp ? (cp.x - p.x) * fz - (cp.z - p.z) * fx : 0, rgt = Math.abs(cl) > 0.15 ? (cl > 0 ? -1 : 1) : (fz * sh >= 0 ? 1 : -1);
        back.x = p.x - fx * 0.8 + fz * 1.6 * rgt; back.z = p.z - fz * 0.8 - fx * 1.6 * rgt; }
      // 11/18 07:40 クラウド sune 持ち主：川の段で本人が岸を向くと、後ろの点が東の岸に出て、強右衛門が見張りの松明の5m横に立っていた（10秒の写真）→ 川を下る間は流れの中に留める
      if (F.step <= 1) { const rx = riverX(back.z), lim = K1225_DC ? deepLim(back.x, back.z) : riverW(back.z) * 0.6; back.x = Math.max(rx - lim, Math.min(rx + lim, back.x)); }
      //   同じ写真：強右衛門が気づいていない見張りへ自分から斬りかかりに岸へ上がっていた（11秒で的を持つ）→ 忍ぶ間は見つかるまで手を出さない
      const hush = F.step <= 1 && !F.pat.some((w) => w.alerted && !gone(w.g)) && !F.netGuards.some((w) => w.alerted && !gone(w.g)) && !(F.guards || []).some((g) => !gone(g));
      // 11/18 19:50 クラウド sune 持ち主：川の段で騒ぎの後、強右衛門が十二歩先の岸の見張り・退く見張りへ寄ろうとして流れに留まり、
      //   本人と六歩で待ち合って (3,-25) で二百五十秒・(-15,45) で岸へ上がれず止まった（描かずの足跡）→ 川の間は身に迫る五歩の敵だけを払う
      const riverStep = F.step <= 1;
      SG.aggro = hush ? 0 : 3; SG.seekRange = hush ? 0 : riverStep ? 5 : 12;
      if (hush && S.target) { S.target = null; if (S.moveTo) S.moveTo = null; }
      if (!hush && riverStep && S.target && (S.target.fleeing || Math.hypot(S.target.pos.x - S.pos.x, S.target.pos.z - S.pos.z) > 6)) { S.target = null; if (S.moveTo) S.moveTo = null; }
      if (Math.hypot(SG.anchor.x - back.x, SG.anchor.z - back.z) > 1.2) { SG.anchor.x = back.x; SG.anchor.z = back.z; }
      SG.facing = P.u.heading;
      // 12/19 12:30 UTC クラウド sune 持ち主（act bot --mobile 7本 全部：追っ手の段で強右衛門が焚き場の東 (-96,118) に二十秒立ち「敵を前に止まった＝着いて待つ」。
      //   向きは本人の向きのままで、坂を上がる騎馬に背や横を向けて棒立ちに見えた）→ 控える段は一番近い追っ手の組の方へ向いて構える（?k1219sh=0 で前）
      if (K1219_SH && F.step === 4) { let best = null, bd = 1e9;
        for (const q of [F.purs, F.purs2, F.purs3]) { if (!q || gone(q)) continue; const c = q.center(), d = Math.hypot(c.x - S.pos.x, c.z - S.pos.z); if (d < bd) { bd = d; best = c; } }
        if (best && bd < 90) SG.facing = Math.atan2(best.x - S.pos.x, best.z - S.pos.z); }
      //   12/12 同じ直し：水の中では足が四割五分に落ち、後ろの点へ寄り切らず真後ろに残った→川の段で狙いを持たない間は流れに乗って斜め後ろの点へ寄る（毎秒一・二m まで。騒ぎの後も、縄の前の待ちでも）
      if (K1212_SB && F.step <= 1 && S.alive && !S.target && inRiver(S.pos.x, S.pos.z)) { const bx = back.x - S.pos.x, bz = back.z - S.pos.z, bd = Math.hypot(bx, bz);
        if (bd > 0.4 && bd < 6) { const k = Math.min(bd - 0.3, 1.2 * dt); S.pos.x += bx / bd * k; S.pos.z += bz / bd * k; } }
      const sp = Math.hypot(P.u.vel.x, P.u.vel.z);
      // 11/18 クラウド sune 持ち主：一戦が長い（474〜707秒）。山へ上がってからは忍び足でなく早足でついてくる（坂で本人が遅れて強右衛門も遅れ、待ち合いで頂まで180秒かかった）
      // 11/18 クラウド sune 持ち主：山の段で本人が先に頂へ登り、遅れた強右衛門が中腹の見回りに一人で囲まれ討たれた（act bot 425秒）→ 山で追っ手が迫れば、本人の所まで駆け上がる
      const hunted = F.step === 2 && Math.hypot(S.pos.x - p.x, S.pos.z - p.z) > 6 && rt.army.nearestEnemy(S, 14, (o) => !o.fleeing && o.group.order === 'attack');
      S.speed = hunted ? 6.2 : F.step >= 2 ? 3.4 : P.guard || sp < 2.6 ? 2.1 : 3.6;
      S.run = 6.2;
      // 12/12 08:40 UTC クラウド sune 持ち主（台帳 07:55【未】①：山の段で本人が頂の手前まで登る間、強右衛門が三十五m 後ろの中腹で見回りと一人で斬り合い画面に無い。
      //   的を捨てても次のコマで組の「十五m 内の敵へ出る」が拾い直した）→ 山の段で本人から二十m より離れたら、組の自ら出るのを止め（noEngage）、
      //   五m より遠い的は捨てて本人の後ろへ駆け上がる（手の届く敵とは斬り合う）。十二m まで寄れば元へ。?k1212sb=0 で前
      if (K1212_SB) { const sd2 = Math.hypot(S.pos.x - p.x, S.pos.z - p.z), far = F.step === 2 && S.alive && (sd2 > 20 || (SG._climb && sd2 > 12));
        if (far) { SG._climb = true; SG.noEngage = true; SG.aggro = 0; SG.seekRange = 0; S.speed = 6.2;
          const t = S.target; if (t && (!t.alive || Math.hypot(t.pos.x - S.pos.x, t.pos.z - S.pos.z) > 5)) { S.target = null; S.atk = null; if (S.moveTo) S.moveTo = null; } }
        else if (SG._climb) { SG._climb = false; SG.noEngage = false; } }
    }
    // 見張り
    F.maxSus = 0;
    for (const w of F.pat) {
      if (w.hill && !w.alerted && !gone(w.g)) {
        // 中腹の見回りは二つの点を行き来する
        const q = w.pts[w.k];
        const dx = q[0] - w.x, dz = q[1] - w.z, d = Math.hypot(dx, dz);
        if (w.pause > 0) w.pause -= dt;
        else if (d < 0.5) { w.k = 1 - w.k; w.pause = 4; }
        else { w.x += dx / d * 1.3 * dt; w.z += dz / d * 1.3 * dt; }
        w.fixed = true; w.base = w.pause > 0 ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz);
        w.g.anchor.x = w.x; w.g.anchor.z = w.z;
      }
      if (F.step < 3) this.watch(rt, w, dt);
    }
    if (F.step < 3) for (const w of F.netGuards) this.watch(rt, w, dt);
    // 騒ぎ：追っ手がいなくなれば静まる
    // 12/23 クラウド sune 持ち主（重さ・毎コマの屑）：追っ手の並びを毎コマ七つの配列で作り直していた→使い回しの一つの配列に詰める（中身と順は同じ）
    const chasers = _chasers; chasers.length = 0;
    for (const w of F.pat) if (w.alerted && !gone(w.g)) chasers.push(w.g);
    for (const w of F.netGuards) if (w.alerted && !gone(w.g)) chasers.push(w.g);
    if (F.guards) for (const g of F.guards) if (!gone(g)) chasers.push(g);
    // 11/19 07:00 UTC クラウド sune 持ち主：見張り一人を一太刀で討つと、『曲者じゃ』と同じ秒に『今のうちじゃ』が続いた（81・99・115秒）→ 見つかって五秒は静まらない
    if (F.found && !chasers.length && !F.calm && rt.t - (F.spotT ?? -99) > 5) {
      F.calm = true;
      rt.objDone('flee'); rt.objRemove('flee');
      rt.bark('騒ぎは静まった。じゃが、見張りの目は厳しくなった');
      if (rt.t - (F.calmSayT ?? -99) >= 8) F.calmSayT = rt.t, rt.say('鳥居強右衛門', F.step >= 2 ? '……今のうちじゃ。木の陰を伝って登ろう' : '……今のうちじゃ。また流れに身を沈めて進もう', 3);
    }
    if (chasers.length) F.calm = false;
    // 11/18 18:40 クラウド sune 持ち主：逃げた番兵の赤い印『番兵・崩れかけ』と、斬りかかって騒ぎになった見張りの『見張り』の印が、
    //   その場に残ったまま戦の終わりまで七つ並んだ（act bot の POSLOG）→ 崩れて去った組・騒ぎになった見張りの印は下ろす
    (F.guards || []).forEach((g, i) => { if (gone(g) && !g._unmarked) { g._unmarked = true; rt.unmark('guard' + (i + 1)); } });
    for (const L of _patNet(F)) for (const w of L) if (w.susMark && (w.alerted || gone(w.g))) { w.susMark = false; rt.unmark('sus' + w.idx); }
    // 追っ手から遠く離れれば、振り切れる
    for (const g of chasers) {
      const c = g.center();
      // 11/18 07:50 クラウド sune 持ち主：頭（侍）の立つ番兵は morale 0 でも崩れず（army_groups の headUp）、70m 先から追い続けた。
      //   act bot が岸へ上がる前にそれを追って斬り合い、川の段が六百秒（5回中2回）→ 離れれば、その場で背を向けて陣へ退く
      // 11/18 クラウド17（一戦が長い 541・675秒：川の段で見つかった後、番兵と見張りが川の中で百秒あまり斬り合い続けた。決まりは一戦4〜7分）：
      //   川の段で四十秒追っても討てなければ、追っ手は流れに阻まれて陣へ退く（強右衛門は流れに乗って下った）
      if (F.step === 1 && g.order === 'attack') { if (g._chaseT == null) g._chaseT = rt.t; } else g._chaseT = null;
      const tired = F.step === 1 && g._chaseT != null && rt.t - g._chaseT > 40;
      // 12/23 19:55 UTC クラウド sune 持ち主（_sune_guard.mjs）：陣から呼んだ番兵は生まれた所が本人から四十五m より遠く、出たコマに背を向けて退き消えていた（一度も駆けつけない）
      //   → 番兵（K1223_BG）は、一度四十五m の内へ来るまで（生まれて二十五秒まで）は離れの退きを数えない（四十秒の疲れの退きはそのまま）
      const dd = Math.hypot(c.x - p.x, c.z - p.z); if (dd <= 45) g._k1223near = true;
      const grace = g._k1223bg != null && !g._k1223near && rt.t - g._k1223bg < 25;
      if ((tired || (dd > 45 && !grace)) && g.order === 'attack') { const s = c.x > riverX(c.z) ? 1 : -1; g.morale = 0; g.noRout = false; g.routed = true; g.order = 'flee'; g.focus = null; g.fleeDir = { x: s, z: 0 };
        if (K1212_SB) { for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; } rt.army.routStep?.(g, 0); } }
    }
    // 11/18 cloud-04 の見回り（始めの印『鳥居強右衛門』に着いても何も起きない）：話を聞いた後、そばに寄れば十八秒を待たずに下り始める
    if (F.step === 0 && rt.t > 3 && F.sune && Math.hypot(F.sune.pos.x - p.x, F.sune.pos.z - p.z) < 6) this.start(rt);
    if (F.step === 1) {
      // 11/18 クラウド sune 持ち主：川の段が長い（川の深みで足が四割五分に落ち、強右衛門と二人で 0.5m/秒・川だけで三百秒超）。
      // 強右衛門は川に潜って流れに乗って下った（本・指示書）→ 下流へ向かう間は流れが運ぶ（縄の手前三歩では止める＝切らずに越えて鳴らさない）
      const flow = (u, mv) => {
        if (!u || !u.alive || !inRiver(u.pos.x, u.pos.z) || !mv) return;
        if (!F.netCut && u.pos.z > NET_Z - 3) return;
        const k = 1.1 * dt;
        u.pos.z += k; u.pos.x += (riverX(u.pos.z + 2) - riverX(u.pos.z)) * k * 0.5;
      };
      flow(P.u, P.u.vel.z > 0.3);
      flow(S, Math.hypot(S.pos.x - p.x, S.pos.z - p.z) > 1.5 && p.z > S.pos.z);
      // 11/18 19:55 クラウド sune 持ち主：強右衛門が縄の二十歩手前 (2,-31) で本人の六歩後ろに留まり（後ろの点へ寄らない）、本人が待ち戻る往復で
      //   川の段が二百五十秒〜五百秒止まった（描かずの足跡 三回に三回）→ 川の間は、本人から四歩半より離れれば流れの中を自ら寄る
      const sd = Math.hypot(S.pos.x - p.x, S.pos.z - p.z);
      // 11/21 クラウド sune 持ち主：縄を切った後の騒ぎで強右衛門が流れの縁（川幅の八割五分の外）に出ると、ここで寄らず、本人は流れに逆らって
      //   上れず、二人が六歩で待ち合って (1,-3)・(-1.5,-8.7) で三百秒止まった（?lang=en の描かずの通し・既定の bot）→ 縁に出ても本人の方へ寄る（流れの中へ戻す）
      // 11/22 10:40 UTC クラウド sune 持ち主：act bot（--mobile）9回中1回、騒ぎの後に強右衛門が東の岸 (15,-16) で五歩先の見張りを的に持ったまま
      //   一人の hold で寄らず（的が生きている間はここで寄らない）、百二十秒立ち尽くして川の段が二百九十秒・一戦が五百二十九秒に延びた→ 寄って来ない的（気づかぬ見張り）が二歩半より遠ければ捨てて本人の方へ寄る
      //   ただし斬りかかって来る的（騒いだ見張り・番兵）は捨てない（捨てると強右衛門が背を見せて討たれ、既定の bot が川の段の八十〜百二十秒で負けた）
      const tg = S.target && S.target.alive ? S.target : null, idle = tg && (tg.group?.noEngage || tg.group?.noAI) && Math.hypot(tg.pos.x - S.pos.x, tg.pos.z - S.pos.z) > 2.5;
      if (S.alive && sd > 4.5 && sd < 40 && (inRiver(S.pos.x, S.pos.z) || inRiver(p.x, p.z)) && (!tg || idle)) {
        if (idle) { S.target = null; if (S.moveTo) S.moveTo = null; }
        const k = Math.min(sd - 3, 1.9 * dt);
        S.pos.x += (p.x - S.pos.x) / sd * k; S.pos.z += (p.z - S.pos.z) / sd * k;
        const rx = riverX(S.pos.z), lim = K1225_DC ? deepLim(S.pos.x, S.pos.z) : riverW(S.pos.z) * 0.7; if (inRiver(S.pos.x, S.pos.z)) S.pos.x = Math.max(rx - lim, Math.min(rx + lim, S.pos.x));
        S.heading = Math.atan2(p.x - S.pos.x, p.z - S.pos.z);
      }
      // 鳴子の縄：川の中ほどで切る。切らずに越えれば鳴る
      if (!F.netCut) {
        const rx = riverX(NET_Z);
        if (!rt.interacts.some((i) => i.id === 'net')) rt.addInteract('net', { x: rx, z: NET_Z - 1 }, '鳴子の縄を切る（音を立てずに）', () => this.cutNet(rt), { r: 3, hold: 2.2 });
        const crossed = [P.u, S].some((u) => u.pos.z > NET_Z + 0.6 && Math.abs(u.pos.x - rx) < 13);
        if (crossed) this.netRang(rt);
        const d = Math.hypot(p.x - rx, p.z - NET_Z);
        // K358：縄の前で番の目がそれるのを長く待ち続けた（bot が千秒止まり・強右衛門が討たれた）。百秒を過ぎて縄のそばにいれば、強右衛門が潜って縄を切る
        if (rt.t - F.riverT > 55 && d < 10 && !F.netCut) { rt.say('鳥居強右衛門', 'わしが潜って切る。……切れたぞ、参ろう', 3); this.cutNet(rt); }
        if (d < 16 && !F.netSaid) {
          F.netSaid = true;
          rt.say('鳥居強右衛門', '見よ、川に縄が張ってある。鳴子じゃ。触れれば鳴って番所に知れる', 4);
          rt.say('鳥居強右衛門', '番の目がよそを向いた隙に、流れの中ほどで縄を切ってくだされ', 4);
        }
      }
      const left = Math.max(0, Math.round(EXIT.z - p.z));
      // 11/18 cloud-04 の見回り（川の段で「岸へ上がる」のまま45秒何も起きない、が三回とも）：下るにつれ強右衛門が小声で添える
      F.riverSaid ??= {};
      for (const [k, line] of [[165, '水が冷たい……息を殺して参れ'], [130, '篝火の明かりじゃ。流れの影を伝え'], [60, '囲みの外れが近い。あと一息'], [30, 'あの岸じゃ。音を立てずに上がるぞ']])
        if (left < k && !F.riverSaid[k] && (k > 90 || F.netCut)) { F.riverSaid[k] = true; F.riverSayT = rt.t; rt.say('鳥居強右衛門', line, 2.8); break; }
      // 見張りの隙を待つ間も、四十秒に一度は強右衛門が小声で様子を告げる
      if (rt.t - Math.max(F.riverSayT || 0, F.riverT) > 38) { F.riverSayT = rt.t; F.riverMur = (F.riverMur || 0) + 1; rt.say('鳥居強右衛門', ['……松明が向こうを向いた。今じゃ', '焦るな。目がそれた隙に進め', '流れに身を沈めよ。あと少しで囲みの外じゃ'][F.riverMur % 3], 2.6); }
      const state = F.maxSus > 0.7 ? '見つかりそう！' : F.maxSus > 0.3 ? '見張りが怪しんでいる' : '気づかれていない';
      rt.objProgress('main', `${F.netCut ? '' : '鳴子の縄の先・'}岸へ上がる所まで ${left}歩`);
      rt.objProgress('stealth', F.found ? '' : state);
      // 12/19 16:10 UTC クラウド sune 持ち主（⑥ 描く写真 110秒 yama_110s_874.jpg：札が「雁峰山で狼煙」に替わったのに本人はまだ川の中）：
      //   十歩の輪の半ばは川の上だった→輪の内でも水の中の間は段を替えず、岸に上がった所で替える（印の三歩内なら水でも替える・?k1219ak=0 で前）
      // 12/26 17:30 UTC クラウド sune 持ち主（16:10 の［未］act bot 1603-2 の 175秒：岸へ上がる所の十歩の輪に着いて六秒、水の中に立ったまま何も起きない）
      //   →輪の内に二秒半いたら、水の中でも岸へ上がった事にする（?k1226ex=0 で前）
      const exD = Math.hypot(p.x - EXIT.x, p.z - EXIT.z);
      if (K1226_EX && F.netCut && exD < 10) F.exInT ??= rt.t; else F.exInT = null;
      if (F.netCut && exD < 10 && (!K1219_AK || !inRiver(p.x, p.z) || exD < 3 || (K1226_EX && rt.t - F.exInT > 2.5))) this.ashore(rt);   // 印の「着いた」は十歩（七歩では印の縁で何も起きなかった）
      // 夜が明けかける（長くかかりすぎたとき）
      if (rt.t - F.riverT > 300 && !F.late) { F.late = true; F.alert = Math.min(3, F.alert + 1); rt.bark('東の空が白みはじめた。急げ', true); }
    }
    if (F.step === 2) {
      const d = Math.hypot(p.x - KANBO.x, p.z - KANBO.z);
      rt.objProgress('main', `頂まで ${Math.max(0, Math.round(d))}歩`);
      // K358：頂に着けば、強右衛門が薪に火を移す（着いて何も起きない間を作らない。手で「上げる」も残す）
      if (d < 10) { F.kanboT = (F.kanboT || 0) + dt; if (F.kanboT > 0.2 && !F.kanboSaid) { F.kanboSaid = true; rt.say('鳥居強右衛門', '着いた……薪を積め。火を移すぞ', 2.5); } if (F.kanboT > 3) this.smoke(rt); }
    }
    if (F.step === 4) {
      const g = F.purs;
      // 12/13 00:40 UTC クラウド sune 持ち主（act bot --mobile 3本 0025・0027：追っ手の段 百三十〜百六十秒で本人の討ちが 1・1・3、追っ手二十四人は供と物見と崩れの刻みで尽きた）：
      //   段の間だけ、本人の四十五m 内の味方の組の刃を三割五分に（逆寄せの波と同じ手・人は足さない）。?k1213pb=0 で前
      if (K1213_PB && (F.pbT || 0) <= rt.t) { F.pbT = rt.t + 3; suneAllyBlade(rt); }
      // 一斉射：見回りが頂の手前（三十mほど）まで上がってきたら、物見の鉄砲が揃えて放つ
      if (!F.pVol && F.mimi && !gone(g) && Math.hypot(g.center().x - KANBO.x, g.center().z - KANBO.z) < 34) {
        F.pVol = true;
        volley(rt, [F.mimi], { who: '徳川の物見', wait: 1.8, waitLine: 'まだ撃つな……坂を上りきる所じゃ', line: '放てぇっ！', banner: ['一斉射', '物見の鉄砲が、坂を上る騎馬へ放つ'], r: 45, hit: 30 });
      }
      const g2 = F.purs2;
      // 11/19 00:50 UTC クラウド sune 持ち主：一戦が 237秒（4分に届かず）・act bot が毎回「重く斬り合いたい」。
      //   騎馬と徒を退けた所へ、下の陣から武田の侍の三の手（侍三・槍五）が尾根の道を上がる＝甲冑の侍と重く斬り合ってから送り出す
      if (!F.purs3 && !F.ending && spent(g) && g2 && (spent(g2) || g2.count <= 2 || rt.t - F.pT > 60) && rt.t - F.pT > 24) {
        F.p3T = rt.t;
        // 11/21 クラウド sune 持ち主：act bot 3回に2回、本人の追っ手の段の討ち取りが2・1（味方が4〜5討ち、残りは崩れて去った）＝甲冑の侍は六十秒の区切り（下の after）までは崩れず踏みとどまる
        // 12/23 13:55 UTC クラウド sune 持ち主（act bot --mobile 1343 倒れ 266秒）：三の手（侍三・槍五）の足軽に共通の混ぜ（bhelp mixList の端数の持ち越し）で鉄砲が一人まじり、
        //   囲まれた本人の背を十三m から撃って一発 35（命51→16）で倒れた。尾根を駆け上がる三の手は槍だけ（o.keep で混ぜない・数は同じ・?k1223sg=0 で前）
        const K1223_SG = !(typeof location !== 'undefined' && /[?&]k1223sg=0(&|$)/.test(location.search));
        F.purs3 = enemyGroup(rt, { faction: 'takeda', name: '武田の侍の三の手', anchor: { x: -164, z: 120 }, facing: Math.PI / 2, order: 'attack', seekRange: 120, aggro: 14, width: 4, morale: 75, noRout: true, fleeDir: { x: -1, z: 0.3 }, dmgMult: 0.85, speed: 2.8 },
          [{ type: 'samurai', n: 3, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 5, ...(K1223_SG ? { o: { keep: true } } : {}) }]);
        // 11/21 04:45 UTC クラウド sune 持ち主：三の手も供と物見の方へ散り、本人の討ち取り 3・2 の回が残った（act bot bot_act_rough_1・2）＝甲冑の侍は狼煙を上げた本人を狙って上がる（g.focus・army_duel の一騎の斬り合い）
        if (K1218_SP) F.purs3.popOk = true;
        if (rt.player && rt.player.u) F.purs3.focus = rt.player.u;
        F.purs3.dmgMultPlayer = 0.6;
        // 12/05 08:00 UTC クラウド sune 持ち主：騎馬と徒が士気が尽きて崩れる形にした後、三の手が早く上がり、傷と息切れのまま甲冑の侍に狙われて倒れた（act bot --mobile 1本）。
        //   段の始めと同じく、三の手が坂を上がる間に強右衛門が傷を縛り息を整えた形にする（命と気力を六割までは戻す・それより上は戻さない）
        { const P = rt.player, u = P && P.u; if (u && u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); if (P && P.maxSta) P.sta = Math.max(P.sta, P.maxSta * 0.6); }
        rt.say('鳥居強右衛門', 'まだ来る……甲冑の侍じゃ。これを退ければ道が開く', 3);
        rt.marker('purs', centerOf(F.purs3), () => `武田の侍・${moraleWord(F.purs3.morale)}`, { red: true, group: F.purs3 });
        rt.after(60, () => { const g3 = F.purs3; if (g3 && !gone(g3)) { g3.morale = 0; g3.noRout = false; } });
      }
      // 12/26 04:15 UTC クラウド sune 持ち主（act bot --mobile 0409-2 の ★★ 320秒「印『武田の侍・崩れかけ』に着いても六秒なにも起きない」・POSLOG 0412：310秒に三の手が士気2・四人のまま本人の六m 先で十七秒に討1）：
      //   不退転（noRout）の三の手も士気が尽きると共通の崩れかけの手でためらって斬り掛からず、印に着いても立つだけだった。六十秒の区切りまでは踏みとどまる約束どおり、
      //   不退転の間は士気を三割より下げない（崩れかけの印にせず本人へ斬り掛かる。数・強さ・区切りは同じ・?k1226p3=0 で前）
      if (K1226_P3 && F.purs3 && F.purs3.noRout && !gone(F.purs3) && F.purs3.morale < 30) F.purs3.morale = 30;
      // 12/05 07:55 UTC クラウド sune 持ち主：一斉射で士気0になった騎馬が、共通の崩れ（兵が二割を切るまで組は崩れない・K645①）で四〜六人のまま坂に残り、
      //   追っ手の段が保険の百十秒まで続いた（act bot --mobile 足跡 3本）。物見の『崩れた所を突かれよ』のとおり、士気が尽きて六秒たった組（不退転でない）は下の道へ崩れて逃げる
      for (const q of [g, g2, F.purs3]) {
        if (!q || gone(q) || q.noRout) continue;
        if (q.morale > 1) { q._zeroT = null; continue; }
        if (q._zeroT == null) q._zeroT = rt.t;
        else if (rt.t - q._zeroT > 6) { q.routed = true; q.order = 'flee'; q.focus = null; q.fleeDir = { x: -1, z: 0.3 }; q.fleeSet = true;
          // 12/12 クラウド sune 持ち主（act bot --mobile 231秒「崩れた部隊が、また戦っている」★2・追っ手の徒と見回り）：組を崩しても兵が狙いを持ったまま背を向ける前に斬り直した
          //   →崩す時に兵の狙い・振り・組み付きを外し、その場で背を向けさせる（岩石城 t07 と同じ）。?k1212sb=0 で前
          if (K1212_SB) { q.path = null; q.dest = null; for (const u of q.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; } rt.army.routStep?.(q, 0); } }
      }
      // 12/05 09:40 UTC クラウド sune 持ち主（上の floorGmMin と組）：命が半分を切ったら追っ手の本人への倍を四分の三に・四割を切ったら六割強に（騎馬 0.4→0.3→0.25）
      { const u = P.u, r = u && u.maxHp ? u.hp / u.maxHp : 1, k = r < 0.4 ? 0.625 : r < 0.5 ? 0.75 : 1;
        for (const q of [g, g2, F.purs3]) { if (!q) continue; if (q._dmpBase == null) q._dmpBase = q.dmgMultPlayer ?? 1; q.dmgMultPlayer = q._dmpBase * k; } }
      // 12/19 23:30 UTC クラウド sune 持ち主（22:59 の［未］⑥②：追っ手の段 200秒の写真で、頂の白い印のピンが右下の外を指し、左上の赤い印の騎馬と向きが逆に見えた）：
      //   追っ手の兵が本人の三十m 内に居る間は頂の印を下げ、赤い印だけにする。四十m より離れたら頂の印を戻す（行き先の頂は kaito_play_1211 の決めのまま・?k1219kh=0 で前）
      // 12/20 05:45 UTC クラウド sune 持ち主（00:00 の直しの照らし・描く 874×402 215秒）：赤い印の徒が画面の左三十m 余りに見えているのに頂の白い印が右に出て向きが逆のまま
      //   （三十m の輪の外）→下げる輪を五十m・戻す輪を六十m に広げる（?k1220kh=0 で三十・四十m の前）
      if (K1219_KH && K1211_SN.guidePriority && P.u) {
        let near = false;
        for (const q of [g, g2, F.purs3]) { if (!q || gone(q)) continue; for (const u of q.units) if (u.alive && Math.hypot(u.pos.x - P.u.pos.x, u.pos.z - P.u.pos.z) < (K1220_KH ? (F.khOff ? 60 : 50) : (F.khOff ? 40 : 30))) { near = true; break; } if (near) break; }
        if (near && !F.khOff) { F.khOff = true; rt.unmark('kanboHold'); }
        else if (!near && F.khOff) { F.khOff = false; rt.marker('kanboHold', KANBO, '雁峰山の頂', { h: 2, ...K1211_SN }); }
      }
      const g3 = F.purs3;
      rt.objProgress('main', `見回り${g.count + (g2 && !gone(g2) ? g2.count : 0) + (g3 && !gone(g3) ? g3.count : 0)}人`);
      if (gone(g) && g2 && !gone(g2) && !F.p2Mark && !g3) { F.p2Mark = true; rt.marker('purs', centerOf(g2), () => `武田の徒の追っ手・${moraleWord(g2.morale)}`, { red: true, group: g2 }); }
      if (spent(g) && (!g2 ? rt.t - F.pT > 16 : spent(g2)) && (g2 ? g3 && spent(g3) : true) && !chasers.length) this.depart(rt);
      // 保険：追っ手が何かで残り続けても、しばらくすれば強右衛門は道へ駆け出す（三の手が出た時は、出てから55秒まで待つ。11/19 act bot：騎馬が坂で残った回に150秒何も起きなかった）
      // 12/11 クラウドわ（17）：保険の送り出しは本人が頂の五十m 内に居る時だけ（頂の下で立つだけで済まない・?k1211sn=0 で前）
      else if (rt.t - F.pT > 110 && (!F.purs3 || rt.t - F.p3T > 55) && (!K1211_SN.guidePriority || Math.hypot(P.u.pos.x - KANBO.x, P.u.pos.z - KANBO.z) < 50)) { for (const q of [g, F.purs2, F.purs3, ...chasers]) if (q && !gone(q)) { q.noRout = false; q.morale = 0; } this.depart(rt); }
    }
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else if (!v.isPlayer) F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g === F.purs) rt.say('鳥居強右衛門', '見回りが逃げていく！　今じゃ！', 2.5);
  },
};

// 両軍の総勢（城兵 五百、囲む武田 一万五千）
sune.force = (rt) => {
  const F = rt.flags;
  return { a: 500, a0: 500, b: 15000 - (F.ek || 0) * 18, b0: 15000 };
};
sune.sides = { a: { name: '徳川方・奥平勢', mon: 'okudaira' }, b: { name: '武田軍', mon: 'takeda' } };
sune.date = (rt) => (rt.flags.look === 'dawn' ? '天正三年五月十五日とも　夏・夜明け' : '天正三年五月十四日とも　夏・夜');
// 12/12 10:50 UTC クラウド sune 持ち主（10:08【未】本人が終わりの段で地図の端へ流れる）：取って返す新手は出所の無い戦の決まり（K830・カメラの後ろ九十五m）で湧き、
//   送り出しの目（道の先＝西）の後ろ＝東か南の何も無い芝から来た。本人は狼煙の段の息切れ（気力 3〜10）のまま二十五人に当たり、退いて退いて南西の隅 (-214,-214) で斬り合った（act bot POSLOG 338〜546秒）。
//   →新手は登ってきた岸（武田の囲みの側・EXIT）の方から、本人の五十五m 先の坂を上がって来る（頂の物見の鉄砲の前で迎える）。?k1212sb=0 で前
// 12/12 19:40 UTC クラウド sune 持ち主（act bot --mobile 1928-3・1932：本人が岸へ上がる所 EXIT の十m 内に居る時、出所が EXIT そのもの＝新手十四人が本人の十〜十四m に湧き、
//   十五秒で命二割の締め（組頭の退け）に当たって戦が七〜八分で終わった）：本人が EXIT の四十m 内の時は、同じ岸の道を四十五m 上手か下手（本人から遠い方）から来させる。?k1212sw=0 で前
function sunePlaceFar(p) {
  if (!K1212_SW || Math.hypot(EXIT.x - p.x, EXIT.z - p.z) >= 40) return null;
  const off = EXIT.x - riverX(EXIT.z);
  const c = [EXIT.z + 45, EXIT.z - 45].map((z) => ({ x: riverX(z) + off, z }));
  // 12/12 21:25 UTC クラウド sune 持ち主（act bot --mobile 2056：四・五・七・九波が本人の八十二〜八十六m 先に湧き、着くまで二十秒余り誰とも当たらなかった）：
  //   遠い方でなく、本人から四十m 以上の内で五十五m に近い方から来させる（どちらも四十m 足らずなら今のまま遠い方）。?k1213sk=0 で前
  // 12/12 21:40 UTC クラウド sune 持ち主（act bot --mobile 2122-3：本人が上がり口の三十m 余りの時、四十m を越える出所が八十m の一つだけで、四波が 79〜84m から歩いた）：
  //   選んだ出所が六十五m より遠い時は、本人との間の五十五m の所まで寄せる。?k1213hp=0 で前
  if (K1213_SK) { const ok = c.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 40); if (ok.length) { const q = ok.sort((a, b) => Math.abs(Math.hypot(a.x - p.x, a.z - p.z) - 55) - Math.abs(Math.hypot(b.x - p.x, b.z - p.z) - 55))[0], d = Math.hypot(q.x - p.x, q.z - p.z); return K1213_HP && d > 65 ? { x: p.x + (q.x - p.x) * 55 / d, z: p.z + (q.z - p.z) * 55 / d } : q; } }
  return c.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[0];
}
// 囲みの備の持ち場の印（update と、段取りの止まる逆寄せの間は k780WaveTick から。下の K1218_SP・K1219_ST の訳）
function suneStay(rt) {
  const F = rt.flags, P = rt.player; if (!P?.u) return;
  if (K1218_SP && (F.k1218T || 0) <= rt.t) { F.k1218T = rt.t + (K1219_ST ? 0.5 : 2); const tm = P.u.team; for (const g of rt.army.groups) { if (g._k1218st || g.team === tm || !/の備$/.test(g.name || '')) continue; g._k1218st = true; g.stay = true; g.stayFirm = true; if (K1219_ST) g.histStay = true;
    if (K1219_ST && g._allOut && (g.order === 'move' || g.order === 'attack')) { g.order = 'hold'; g.dest = null; g.onArrive = null; g._aoDest = null; g._allOut = null; } } }
}
if (K1212_SB) sune.k780WavePlace = (rt, p) => { const fx = sunePlaceFar(p); if (fx) return fx; const dx = EXIT.x - p.x, dz = EXIT.z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(55, l); return { x: p.x + dx / l * k, z: p.z + dz / l * k }; };
// 12/12 11:15 UTC クラウド sune 持ち主（上の続き・bot）：新手の間に退く先が「敵から真っ直ぐ離れる」で、頂を離れて地図の隅まで退き続けた（act bot 3本中2本）。
//   送り出した後に退く時は、頂の物見の鉄砲の列の後ろへ戻る（人も味方の列へ退く・?k1212sb=0 で前）
if (K1212_SB) sune.botRetreatWay = (b, back) => {
  const u = b.player.u;
  if (!(b.flags.step >= 5) || Math.hypot(u.pos.x - KANBO.x, u.pos.z - KANBO.z) < 10) return back;
  const q = b._suneBack || (b._suneBack = { x: 0, z: 0 });
  q.x = KANBO.x - 8; q.z = KANBO.z + 10;
  return q;
};
// 12/12 11:50 UTC クラウド sune 持ち主（11:25【未】新手が寄っても斬り合いにならない・描かずの数え）：逆寄せの始めに生きた兵 255 のうち 198 が
//   本人から二百五十〜三百四十m 先の画面の外の備（城兵・馬場・勝頼・信豊の備）で、兵の上限 250 に当たり新手が毎波六人しか立たなかった（共通の空けは逃げる兵だけ）。
//   →逆寄せの始めに、本人から二百m より遠く画面の外にいる名無しの兵を三十人まで遠景へ退かせ、新手の枠を空ける（真田丸 k780Room と同じ手・?k1212sb=0 で前）
if (K1212_SB) sune.k780Start = (rt) => {
  // 12/12 23:20 UTC クラウド sune 持ち主（⑥ 写真の目 SEED=5 BT=1 iPhone 高 874×402 330・480・620秒）：送り出し（depart）で「斬り合いは済んだ」として下げた両軍の数の札が、
  //   その後の逆寄せ（五分余りの斬り合い）の間も出ず、右上が任務の札だけだった（両軍の数は常に出す決まり）→逆寄せの始めに数の札を戻す。?k1213ab=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1213ab=0(&|$)/.test(location.search))) rt.flags.noArmyBar = false;
  const P = rt.player?.u?.pos; if (!P || !rt.army.despawn) return;
  let freed = 0;
  for (const u of [...rt.army.units]) {
    if (freed >= 30) break;
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.group?.isPlayerSquad) continue;
    if (!u.offscreen || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 200) continue;
    rt.army.despawn(u); freed++;
  }
  // 12/12 13:20 UTC クラウド sune 持ち主（12:10【未】の次の手）：頂の味方が物見の徒八・鉄砲三だけで、新手の二十余りが本人一人に寄り、
  //   本人は囲まれて退き続けて斬り合いにならなかった→逆寄せの始めに、物見の徒の後から上がってきた後詰（侍二・足軽八）が頂の前（岸の側）へ出て波を受ける。
  //   枠は上で空けた三十の内（新手の波は二十前後に）。?k1212sb=0 で前
  // 12/12 16:50 UTC クラウド sune 持ち主（act bot 1640 の 320秒：逆寄せの始め 293秒・段end 294秒で、始めが段の切り替わりより一秒早く step 4 のまま
  //   後詰も命の手当ても入らず、追っ手の段の傷のまま四秒で命二割の締め）→逆寄せが始まった時点で追っ手の段（step 4）でも入れる
  if (!rt.flags.kachi2 && rt.flags.step >= 4) {
    const dx = EXIT.x - P.x, dz = EXIT.z - P.z, l = Math.hypot(dx, dz) || 1;
    rt.flags.kachi2 = allyGroup(rt, { faction: 'tokugawa', name: '徳川の物見の後詰', anchor: { x: P.x + dx / l * 7, z: P.z + dz / l * 7 }, facing: Math.atan2(dx, dz), width: 8, spacing: 1.7, aggro: 30, seekRange: 50, noRout: true, order: 'attack', dmgMult: 1.2 },
      [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]);
    if (K1218_SP) rt.flags.kachi2.popOk = true;
    rt.after(2.5, () => rt.say('徳川の物見', '後詰が上がってきたぞ。前へ出て槍を揃えよ', 3.5));
    // 同じ回：追っ手の段の傷のまま（命の三割足らず）逆寄せに入り、二つ目の波で命の二割の締め（組頭の退け）に当たり、戦が六分ほどで終わった
    //   （act bot 6本中4本・後詰の有る無しに関わらず）。後詰の者が傷を縛る間として、命と気力を満たす（六割まで戻すでは 6本中4本がなお二つ目の波までに二割の締め）
    const pu = rt.player.u;
    if (pu.alive && pu.maxHp) pu.hp = pu.maxHp;
    if (rt.player.maxSta) rt.player.sta = Math.max(rt.player.sta || 0, rt.player.maxSta);
  }
};
// 12/12 13:40 UTC クラウド sune 持ち主（act bot 1313・1330：逆寄せの六波とも二十五人のまま減らず討0・波の中心が本人の十一〜八十七m を行き来）：
//   寄せる先（anchor）が出所（岸の側五十五m 先）のままで、波は出所へ戻って頂の本人と物見の列へ掛からなかった→三秒ごとに寄せる先を本人の辺りへ（越前一向・上田・河田と同じ手）。?k1212sb=0 で前
// 本人の四十五m 内の味方の組（本人の組でない）の刃を三割五分に（遠のいた組は元へ）。逆寄せの波の間（K1213_SK）と追っ手の段（K1213_PB）で使う
// 12/19 03:55 UTC クラウド sune 持ち主（act bot --mobile 描かず 13本のうち 2本＝0348・0356-2：本人が頂の後ろ (-86,92) に止まったまま、波は六十m 先で
//   物見の新手（刃 1.2）の列に当たり、十四人が二十秒で五〜六人に減って替わり続けた＝本人の討ち 0 の波が八〜十四・止まって百五十〜二百二十秒）：
//   本人から遠くても、波の真ん中の三十m 内で波と斬り合う味方の組も刃を三割五分に（波が味方に溶けず本人まで寄せる・人は足さない）。?k1219ab=0 で前
const K1219_WL = !(typeof location !== 'undefined' && /[?&]k1219wl=0(&|$)/.test(location.search));   // 逆寄せの波の端へ移された兵を遠景へ（下の k780WaveTick）
const K1219_OB = !(typeof location !== 'undefined' && /[?&]k1219ob=0(&|$)/.test(location.search));   // 十二分より前に命三割を切ったら波を押し返す（下の k780WaveTick）
const PLH = (rt) => { const u = rt.player?.u; return u && u.maxHp ? u.hp / u.maxHp : 1; };
const K1219_AB = !(typeof location !== 'undefined' && /[?&]k1219ab=0(&|$)/.test(location.search));
function suneAllyBlade(rt, W) {
  const pp = rt.player?.u?.pos, tm = rt.player?.u?.team, wc = K1219_AB && W?.g?.count && W.g.center ? W.g.center() : null;
  for (const g of rt.army.groups || []) {
    if (!pp || g.team !== tm || g.isPlayerSquad) continue;
    const c = g.count && g.center?.(), near = c && (Math.hypot(c.x - pp.x, c.z - pp.z) < 45 || (wc && Math.hypot(c.x - wc.x, c.z - wc.z) < 30));
    if (near && g._suneBlade === undefined) { g._suneBlade = g.dmgMult; g.dmgMult = (g.dmgMult ?? 1) * 0.35; }
    else if (!near && g._suneBlade !== undefined) { g.dmgMult = g._suneBlade; g._suneBlade = undefined; }
  }
}
// 12/19 クラウド sune 持ち主：逆寄せの波の兵のうち、本人から百十m より遠く・波の本体から六十m 離れて画面の外にいる者（spawn_hide が端へ移した者）を遠景へ退かせる
//   （討ち取りに数えない・人を寄せて飛ばすと「兵が一息で飛んだ」になった）。下の k780WaveTick・K1219_WL
const K1225_WF = !(typeof location !== 'undefined' && /[?&]k1225wf=0(&|$)/.test(location.search));   // 逆寄せの波が全員遠くの端へ移された時は見えない近い所へ組ごと（下の suneWaveLead）
const K1225_WG = !(typeof location !== 'undefined' && /[?&]k1225wg=0(&|$)/.test(location.search));   // 逆寄せの波の端へ移された兵を遠景へ退かせず、見えない本体の所へ移す（下の suneWaveLead）
const K1223_LD = !(typeof location !== 'undefined' && /[?&]k1223ld=0(&|$)/.test(location.search));   // 逆寄せの波の侍大将を遠景へ退かせない（下の suneWaveLead）
function suneWaveLead(rt, W) {
  const pp = rt.player?.u?.pos; if (!pp || !rt.army.despawn) return;
  const al = W.g.units.filter((u) => u.alive && !u.gone), body = al.filter((u) => Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 110);
  // 12/25 07:40 UTC クラウド sune 持ち主（act bot --mobile 描かず 0716：逆寄せの五つ目の波『送4』が十四人とも共通の spawn_hide.js で二百六十m 先の端へ移され、
  //   本体が一人も百十m 内に居ないので下の遠景へ退かせる手も掛からず、六秒後に十二人が遠景へ消えて二人だけ残り、十八秒で次の波へ替わった＝一つの波が空になった）：
  //   全員が百七十m より遠く見えない時（筋書きの出所は百六〜百二十五m・初めの版の百十m では並の波まで寄せた）は、共通の k830WaveSpot（本人から四十〜九十五m の見えない・歩ける所）へ組ごと一度だけ移す。?k1225wf=0 で前
  if (!body.length && K1225_WF && !W._wf && al.length && al.every((u) => u.offscreen !== false && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) >= 170)) {
    W._wf = 1; const q = k830WaveSpot(rt, true);
    if (q) { al.forEach((u, i) => { const x = q.x + (i % 4 - 1.5) * 1.6, z = q.z + ((i / 4) | 0) * 1.6; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u._cpx = undefined; });
      (rt._k780j?.log || []).push(`${rt.t | 0}:寄${al.length}`); }
    return;
  }
  if (!body.length || body.length === al.length) return;
  let bx = 0, bz = 0; for (const u of body) { bx += u.pos.x; bz += u.pos.z; } bx /= body.length; bz /= body.length;
  let k = 0, wg = 0;
  // 12/23 01:50 UTC クラウド sune 持ち主（act bot --mobile 描かず 0125：逆寄せの十四波とも『送0:1』の直後に崩れ、本人は百六十秒立ったまま討0・460秒で締め＝K804 の十二分に届かず）：
  //   共通の K1251（波の頭に侍大将・討てば波が崩れる）の侍大将が、端へ移された先頭の侍としてここで遠景へ退かされ、討たれた扱い（leadDown）で波が出た途端に崩れていた。
  //   侍大将は退かせず、見えない本体の兵の所へ移す（見えない所で一度だけの移しの印 warpedOnce・本体が見えていれば移さず歩かせる）。?k1223ld=0 で前
  const hid = K1223_LD ? body.find((b) => b.offscreen !== false) : null;
  for (const u of al) if (u.offscreen !== false && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) >= 110 && Math.hypot(u.pos.x - bx, u.pos.z - bz) > 60) {
    // 12/25 12:15 UTC クラウド sune 持ち主（act bot --mobile 描かず 1200-2：逆寄せの『送4』『送5』で波の十四人のうち九〜十二人が共通の spawn_hide.js で二百八十〜三百二十m 先の端へ移され、
    //   ここで遠景へ退かされて波が五人・二人に痩せ、十八秒で次の波へ替わった）：見えない本体の兵が居れば、侍大将と同じく遠景へ退かせずその横へ移す（見えない所で一度だけ・居なければ今のまま退かせる）。?k1225wg=0 で前
    //   12:25 同じ日（act bot 1212-3：本体が皆見えていて見えない兵が居ない時は、端の十二人がまだ遠景へ退かされ『遠12』）→ その時は共通の k830WaveSpot（四十〜九十五m の見えない歩ける所）へ一度だけ移す
    if (K1225_WG && !hid && !u.warpedOnce && !W._wgq) W._wgq = k830WaveSpot(rt, true) || 1;
    const hp0 = hid ? hid.pos : W._wgq && W._wgq !== 1 && !u.warpedOnce ? W._wgq : null;
    if (K1225_WG && hp0 && !u.warpedOnce) { const j = ++wg, x = hp0.x + (j % 4 - 1.5) * 1.6, z = hp0.z + ((j / 4) | 0) * 1.6 + 1.6; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u._cpx = undefined; continue; }
    if (K1223_LD && u.name && /侍大将$/.test(u.name)) { if (hid) { const x = hid.pos.x + 1.2, z = hid.pos.z; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u._cpx = undefined; } continue; }
    rt.army.despawn(u); k++;
  }
  if (k) { W.n = Math.min(W.n, W.g.count || W.n); (rt._k780j?.log || []).push(`${rt.t | 0}:遠${k}`); }
  if (wg) (rt._k780j?.log || []).push(`${rt.t | 0}:移${wg}`);
}
// 12/26 クラウド sune 持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消える」）：逆寄せの波を十四人へ削る所が、
//   画面に映っている足軽も遠い順に遠景へ退かせていた（波の出所が見える所だと、見ていた兵が消える）→退かせるのは画面の外（offscreen）の足軽だけ。
//   映っている者は残し、三秒ごとの見回りで画面の外へ出た時に削る。?k1226nv=0 で前
const K1226_OW = !(typeof location !== 'undefined' && /[?&]k1226ow=0(&|$)/.test(location.search));
const K1226_NV = !(typeof location !== 'undefined' && /[?&]k1226nv=0(&|$)/.test(location.search));
function suneWaveTrim(rt, W) {
  if (!rt.army.despawn || (W.g.count || 0) <= 14) return;
  const pp = rt.player?.u?.pos, xs = W.g.units.filter((u) => u.alive && !u.gone && u.type !== 'samurai' && (!K1226_NV || u.offscreen !== false));
  if (pp) xs.sort((a, b) => Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z) - Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z));
  for (const u of xs) { if ((W.g.count || 0) <= 14) break; rt.army.despawn(u); }
  W.n = W.g.count || W.n;
}
if (K1212_SB) sune.k780WaveTick = (rt, W, dt) => {
  if (K1219_ST) suneStay(rt);   // 12/19 クラウド sune 持ち主：逆寄せの間は段取り（update）が止まり、本物に立った眠る陣が全軍の寄せで本人へ寄せていた（act bot 0440 で当てた）
  if (!W?.g || W.g.routed) return;
  // 12/19 08:10 UTC クラウド sune 持ち主（act bot --mobile 描かず 7本のうち 1本 0758：一つ目の波で命が満ちた所から三十五秒で二割を切り、『退』で 361秒に締め＝K804 の十二分に届かず）：
  //   十二分（JIKAN.MIN 720秒）より前に本人の命が三割を切ったら、頂の物見の鉄砲が放って今の波を坂の下へ押し返す（波の替わりと同じ・次の波の頭で命を半ばまで戻す K1213_HP）。
  //   十二分を過ぎたら今のまま『退』で締める。?k1219ob=0 で前
  // 12/26 18:45 UTC クラウド sune 持ち主（act bot --mobile 描かず THREE_LOCAL 1827：366秒『押』→了崩→371秒『送3』→372秒『押』→了崩、685・691秒も同じ）：
  //   押し返しの後の新手の一コマ目は、下の命を半ばまで戻す手当て（K1213_HP）より前にここで命三割を見て、百二十m 先で出たばかりの波を一太刀も無く崩していた（一波が無駄）。
  //   新手の一コマ目は押し返さず、手当てを先に通す。?k1226ow=0 で前
  if (K1219_OB && rt.t < 720 && PLH(rt) < 0.3 && (!K1226_OW || rt.flags._suneW === W.g)) {
    W.g.order = 'flee'; W.g.focus = null;
    for (const u of W.g.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; }
    (rt._k780j?.log || []).push(`${rt.t | 0}:押`);
    rt.say('徳川の物見', '放てぇっ！　新手を坂の下へ押し返したぞ', 3);
    return;
  }
  // 12/12 14:45 UTC クラウド sune 持ち主（act bot --mobile 3本 1433・1434：逆寄せの八波とも討0・本人の二十五m 内の新手が四十一→六十六人）：
  //   波は討たれぬまま七十五秒で次の波が出て、前の波が頂に残り重なった（本人は息切れ sta 8〜10 で退き続け、斬り合いにならない）。
  //   次の波が出たら、前の波は入れ替わりに坂の下へ退く（新手の入れ替わり・頂に寄せるのは一つの波の二十五人まで）。?k1212sb=0 で前
  const R = rt.flags;
  if (R._suneW !== W.g) {
    R._suneWn = R._suneWn || 0;
    const o = R._suneW; R._suneW = W.g;
    // 12/19 05:45 UTC クラウド sune 持ち主（act bot --mobile 描かず 6本・POSLOG で波の兵を一人ずつ：全部の波で先頭の侍一人だけが共通の spawn_hide.js の
    //   一コマ目の組の移しで東南の端 (125,-116)〜(148,-142)＝本人から二百五十m 先へ移され、波の間ずっと歩いて着かなかった（波の芯もその分ずれ、着いた刻 W.arr が遅れた）。
    //   波の本体は筋書きの出所（岸の坂の下・本人から七十m 余りの見えない所）に出ている→波の組はこの後に出る兵を移させない（popOk）・遠くへ移された者は遠景へ退かせる。?k1219wl=0 で前
    if (K1219_WL) { W.g.popOk = true; suneWaveLead(rt, W); }
    // 同じ回（描かずの数え POSLOG_X）：新手の波だけ傷の弱めが無く（共通の enemyGroup の 1.0）、この戦の追っ手（徒 0.7・本人へ 0.55）より強かった。
    //   波の二十五人は減らず、頂の味方十二〜十八を討ち尽くし（味 18→0）、本人の命を十二秒で百→二十に削った→波も徒の追っ手と同じ強さに
    // 15:00 の足跡：0.7 でも物見の新手十人が十四人の波に十五秒で討ち尽くされ、本人一人がまた囲まれた→味方へは 0.5（本人へは 0.55 のまま）
    // 12/12 16:50 UTC クラウド sune 持ち主（15:11【未】）：本人へ 0.55 では bot も人も波の中で囲まれて退き続け、後の波の討ちが 0〜3→本人へは 0.4（この戦の見回りの騎馬と同じ）
    W.g.dmgMult = 0.5; W.g.dmgMultPlayer = 0.4;
    // 同じ回：味方を足しても、二十五人の波が八人の新手を二十秒で討ち尽くし、本人一人を囲んで退かせ続けた（息切れの避・討0）。
    //   頂の細い尾根に寄せる波は十四人まで（足軽から、本人から遠い者を遠景へ退かせる・討ち取りに数えない）。数え（W.n）も十四に
    suneWaveTrim(rt, W);
    // 同じ回：二つ目の波からは頂の味方が尽き（味 0）、本人一人に二十五人が当たって退き続け、波は討たれぬまま七十五秒で替わった（討0 が六波）。
    //   波が替わる時に頂の味方が八人を切っていたら、物見の新手（侍二・足軽八）が頂の前へ上がって列を埋める（味方が立つ分、次の波は枠で小さくなる）
    // 12/12 15:00 UTC クラウド sune 持ち主（同じ足跡）：組頭が「息を整えよ」と言う波の間も気力は 6〜18 のままで、本人（bot）は息切れの避で退き続け、後の波の討ちが 0〜3。
    //   波が替わる時に気力を七割まで戻す（傷は戻さない）
    const PL = rt.player; if (R._suneWn++ > 0 && PL?.maxSta) PL.sta = Math.max(PL.sta || 0, PL.maxSta * 0.7);
    // 12/12 21:40 UTC クラウド sune 持ち主（act bot --mobile 2130：三・四波で侍に命を削られ、538秒に命二割の『退』で締め＝戦が九分で終わった・K804 の十二〜十八分に足らず）：
    //   十二分（JIKAN.MIN 720秒）より前に波が替わる時は、組頭の「息を整えよ」の間に命も半ばまで戻す（十二分を過ぎたら今のまま傷は戻さない）。?k1213hp=0 で前
    if (K1213_HP && R._suneWn > 1 && rt.t < 720 && PL?.u?.alive && PL.u.maxHp) PL.u.hp = Math.max(PL.u.hp, PL.u.maxHp * 0.5);
    const P = rt.player?.u?.pos, ally = [R.kachi2, R.kachi].reduce((a, g) => a + (g && !g.routed ? g.count || 0 : 0), 0);
    if (P && ally < 8 && R.step >= 4) {
      const dx = EXIT.x - P.x, dz = EXIT.z - P.z, l = Math.hypot(dx, dz) || 1;
      R.kachi2 = allyGroup(rt, { faction: 'tokugawa', name: '徳川の物見の新手', anchor: { x: P.x + dx / l * 6, z: P.z + dz / l * 6 }, facing: Math.atan2(dx, dz), width: 6, spacing: 1.7, aggro: 30, seekRange: 50, noRout: true, order: 'attack', dmgMult: 1.2 },
        [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]);
      if (K1218_SP) R.kachi2.popOk = true;
      rt.say('徳川の物見', '新手を上げたぞ。列を組み直せ', 3);
    }
    if (o && !o.routed && o.count) { o.order = 'flee'; o.routed = true; o.focus = null; o.noRout = false; for (const u of o.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; } rt.army.routStep?.(o, 0); }
  }
  W.snT = (W.snT || 0) - (dt || 0);
  if (W.snT > 0) return;
  W.snT = 3;
  // 12/12 21:05 UTC クラウド sune 持ち主（act bot --mobile 3本 2056：803・813・798秒 達成だが、逆寄せの波ごとの本人の討ちが 0〜2・波の十四人が本人の手前で頂の味方に減らされた）：
  //   波が出ている間だけ、本人の四十五m 内の味方の組（本人の組でない）の刃を三割五分に（樫井 k12Blade と同じ形・人は足さない）。?k1213sk=0 で前
  if (K1213_SK) suneAllyBlade(rt, W);
  // 12/26 15:45 UTC クラウド sune 持ち主（act bot --mobile 描かず 1534 の倒し手の数え：九波のうち 591・693 の二波で、波の侍大将を頂の物見の新手・強右衛門が討ち
  //   『了将』で波が崩れ、本人の討ちは 0・3＝骨を折らずに済む波・K1497）：波の侍大将へは本人でない者の一撃を二割五分に（今福の守将と同じ takeNonPlayer・本人の刃は同じ）。?k1226tl=0 で前
  if (K1226_TL && W.lead && W.lead.alive && W.lead.takeNonPlayer == null) W.lead.takeNonPlayer = 0.25;
  // 12/26 23:30 UTC クラウド sune 持ち主（act bot --mobile 描かず THREE_LOCAL 2310：823秒 討104・受けた傷の侍 40 だけ・感想「簡単すぎるかも。もっと強い奴と斬り合いたい」・K1497）：
  //   波の侍大将と侍は本人の軽い突きで毎回振りが止まり、二十秒の将闘（K1226_LS）でも刃が返らなかった→根白坂・今福・八王子と同じ共通の u.poiseVsP（army_combat.js：軽い突きでは振りを止めない・重い一撃と膝つきは崩す）を波の侍大将と侍に。数・強さ・命・描く物は同じ。?k1226pv=0 で前
  if (K1226_PV && !W.g._k1226pv) { W.g._k1226pv = true; for (const u of W.g.units || []) if (u.alive && (u.type === 'samurai' || u.type === 'busho' || u === W.lead)) u.poiseVsP = true; }
  // 12/27 05:05 UTC クラウド sune 持ち主（12/26 23:45 の［未］「感想はまだ『ちょっと簡単すぎるかも』・受けた傷の多くは騎馬と弓」・K1497）：
  //   波の侍大将と侍の振りの間（cdBase）を八割に＝刃が本人へ返る数を増やす。数・命・強さ（一撃の重さ）・描く物は同じ。波ごとに一度だけ。?k1227cd=0 で前
  if (K1227_CD && !W.g._k1227cd) { W.g._k1227cd = true; for (const u of W.g.units || []) if (u.alive && (u.type === 'samurai' || u.type === 'busho' || u === W.lead) && u.cdBase) u.cdBase *= 0.8; }
  if (K1219_WL) suneWaveLead(rt, W);
  if (K1226_NV) suneWaveTrim(rt, W);
  // 本人へ寄せると、bot も人も息切れで退く間に波が本人を追って行き来し、頂の物見の列と斬り合わなかった（描かずの数え 1324：波の十九人が味方を狙うが振るのは一人）。
  //   物見の後詰・物見の徒が立っていればその列へ、居なければ本人の辺りへ寄せる
  // 12/12 19:35 UTC クラウド sune 持ち主（act bot --mobile 1916 の k780 の記録：一〜三波が本人の五十一〜五十八m 先で味方の列に吸われ、本人は二十六秒ずつ一人も見ずに波が替わった）：
  //   味方の列が本人から二十五m より遠い時は、波を本人の辺りへ寄せる（列が近い時は今のまま列へ）。?k1212sw=0 で前
  const F = rt.flags, PU = rt.player?.u?.pos, cg = [F.kachi2, F.kachi].find((g) => g && g.count > 2 && g.center), cc = cg && cg.center();
  // 12/26 13:55 UTC クラウド sune 持ち主（K1226_FM を入れた後の act bot --mobile 三本 1347：『了着』は 5/7・2/9・4/8 波と残り、一波目は三本とも
  //   本人の三十一〜四十五m で頂の物見の列と斬り合ったまま討0〜1 で時切れ＝波の芯が列（本人の二十五m 内）に留まり本人の前まで来ない・K1497）：
  //   波が本人の五十m 内に着いた後（W.arr）は、列でなく本人の辺りへ寄せる（着くまでは今のまま列へ。数・強さ・重さは同じ）。?k1226ap=0 で前
  const p = cc && !(K1226_AP && W.arr != null) && (!K1212_SW || !PU || Math.hypot(cc.x - PU.x, cc.z - PU.z) < 25) ? cc : PU;
  // 12/27 03:50 UTC クラウド sune 持ち主（act bot --mobile 0332・0337 の POSLOG：逆寄せの記録の四〜五割で本人が豊川の流れの中＝足の深さ0.4〜1.1・速さ1.4 頭打ちで斬り合う）：
  //   寄せる先が本人の辺りのままだと、波も流れの中へ入って斬り合いが水の中になる。寄せる先が川の中なら、本人のいる側の岸（片幅＋三m）へずらす
  //   （斬り合いが岸に上がる。両岸とも歩ける・_sune_stuck_probe BANK=1）。数・強さ・重さは同じ。?k1227wb=0 で前
  if (p && K1227_WB && inRiver(p.x, p.z)) { const rx = riverX(p.z), sd = p.x >= rx ? 1 : -1; W.g.anchor = { x: rx + sd * (bankW(sd, p.z) + 3), z: p.z }; }
  else if (p) W.g.anchor = { x: p.x, z: p.z };
  // 12/23 クラウド sune 持ち主（act bot --mobile 1033 の止まり：『徳川の物見の徒』の残り二人が (-60,-14)＝頂から百三十m 下で、693〜774秒の間 attack のまま立ち尽くした）：
  //   崩れた敵を追って坂を下り、残りが三人を切ると上の列寄せ（count > 2）から外れて戻る先が無かった→本人から四十m より遠い物見の組は本人の脇へ戻す。?k1223kr=0 で前
  if (K1223_KR && PU) for (const g of [F.kachi, F.kachi2]) {
    const c = g && g.count > 0 && !g.routed && g.center && g.center();
    if (c && Math.hypot(c.x - PU.x, c.z - PU.z) > 40) g.anchor = { x: PU.x - 4, z: PU.z + 4 };
  }
};
// 12/12 16:50 UTC クラウド sune 持ち主（15:11【未】の入れ）：波の間は bot が命三割五分まで退かず受けて立つ（playbot.js survive の botDuel・信貴山と同じ口）。
//   波が早く崩れると共通の『多くて八波』で九〜十分に終わったので、この戦は十四波まで（十三分の END で締めるのは同じ）。?k1212sb=0 で前
//   16:40 の足跡（act bot 3本 539・669・436秒）：十四波を八分半で崩し切る本と、三割五分まで立って命二割の締め（退け）に当たる本が出た
//   →立つのは命が半ばより上の間だけ・波の間を十二秒に（組頭の「息を整えよ」の間に息を継ぐ）
// 12/24 02:00 UTC クラウド sune 持ち主（act bot --mobile 0058 は 709秒・2122 の一本は 511秒で十二分 K804 に届かず：逆寄せが 247秒に始まり、
//   波を一つ三十秒ほどで崩す本で十四波を使い切って 13分（END）より前に締めた。0152 の二本は十一〜十二波で END に着き 815・856秒）：
//   上限を二十波に（締めは END の十三分のまま・波の大きさも同じで重さは変わらない）。?k1224mw=0 で前
// 12/26 09:40 UTC クラウド sune 持ち主（act bot --mobile 0922 の逆寄せの記録：一・二・四・八波が百二十四m 先の端の陣から歩き（12/14 kaito の「端から歩いて来る」）、
//   波の間の十二秒と坂を上がる三十秒で、本人は波ごとに二十〜二十六秒立ったまま待った＝流れの崩れ）：息は坂を上がる三十秒の間にも継げるので、波の間を十二秒→五秒に縮める
//   （出所・波の大きさ・数の上限・十三分の締めは同じ）。?k1226gp=0 で前
const K1227_CD = !(typeof location !== 'undefined' && /[?&]k1227cd=0(&|$)/.test(location.search));   // 波の侍大将と侍の振りの間を八割（上の k780WaveTick）
const K1226_PV = !(typeof location !== 'undefined' && /[?&]k1226pv=0(&|$)/.test(location.search));   // 波の侍大将と侍は軽い突きで振りを止めない（上の k780WaveTick）
const K1226_TL = !(typeof location !== 'undefined' && /[?&]k1226tl=0(&|$)/.test(location.search));   // 波の侍大将へ味方の一撃は二割五分（上の k780WaveTick）
const K1226_AP = !(typeof location !== 'undefined' && /[?&]k1226ap=0(&|$)/.test(location.search));   // 着いた波は本人の辺りへ（上の k780WaveTick）
const K1226_GP = !(typeof location !== 'undefined' && /[?&]k1226gp=0(&|$)/.test(location.search));
const K1224_MW = !(typeof location !== 'undefined' && /[?&]k1224mw=0(&|$)/.test(location.search));
if (K1212_SB) { sune.botDuel = (b) => (((b._k780j?.wave && !b._k780j.done) || (K1213_PB && b.flags?.step === 4 && !b.flags.ending)) && b.player.u.hp > b.player.u.maxHp * 0.5 ? true : null); sune.k780MaxWaves = K1224_MW ? 20 : 14; sune.k780Gap = K1226_GP ? 5 : 12; }
// 12/26 07:10 UTC クラウド sune 持ち主（K1497 kaito 12/25「達成しやすいと簡単すぎて離脱される」）：逆寄せの一波は本人が四人討つと済み（共通の二割五分）で、
//   act bot 0706 の数え（波の兵の倒し手を一人ずつ）では波の死四十六のうち本人の近くの刃が三十二・味方は十四（鉄砲七）＝味方に食われてはいない。
//   →この戦だけ一波の済みを四割（十四人の波で六人）に上げる（共通 k780_jikan の def.k780DoneRate・既定は二割五分のまま）。?k1226dr=0 で前
const K1226_DR = !(typeof location !== 'undefined' && /[?&]k1226dr=0(&|$)/.test(location.search));
if (K1226_DR) sune.k780DoneRate = 0.4;
// 12/26 10:05 UTC クラウド sune 持ち主（09:50 の［未］K1497「act の人は今もちょっと簡単すぎる」）：逆寄せの波の侍の割を共通の二割→三割五分に
//   （十四人の波で侍三人→五人。波の数・人数・重さは同じ。共通 k780_jikan の def.k780SamRate・他の戦は変わらない）。?k1226sr=0 で前
const K1226_SR = !(typeof location !== 'undefined' && /[?&]k1226sr=0(&|$)/.test(location.search));
if (K1226_SR) sune.k780SamRate = 0.35;
// 12/26 20:20 UTC クラウド sune 持ち主（K1497・act bot --mobile 描かず THREE_LOCAL 2014：一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」。
//   逆寄せ八波のうち五波が『了将』（波の侍大将が倒れて次へ）で、うち 468・604・650 秒の三波は本人の討ち 0 のまま＝大将を数太刀で討てば波が済む近道）：
//   越前と同じ共通の def.k780LeadSec（k780_jikan.js）を二十秒で持つ＝本人が最初に当ててから二十秒より早くは大将が倒れず、その間は討ちの数・時切れで次へ移らない
//   （本人が当てる前の味方の刃は六割まで）。人数・出所・寄せ方・描く物・重さは同じ。?k1226ls=0 で前
const K1226_LS = !(typeof location !== 'undefined' && /[?&]k1226ls=0(&|$)/.test(location.search));
if (K1226_LS) sune.k780LeadSec = 20;
// 12/26 21:20 UTC クラウド sune 持ち主（act bot --mobile 描かず THREE_LOCAL 2115：570秒に『押』と『退』が同じ秒に重なり、命が三割から二割へ一度に落ちて
//   押し返しの手当てより前に締め＝戦が九分四十六秒で終わった・K658・K804 の十二〜十八分に足らず）：賤ヶ岳・道明寺・鳶ヶ巣・木津・雑賀・稲生と同じ
//   共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・押し返しと次の波の頭の手当ては今のまま。兵の数・強さ・描く物は同じ）。?k1226sust=0 で前
if (!/[?&]k1226sust=0(&|$)/.test(globalThis.location?.search || '')) sune.k780Stay = true;
// 12/26 12:55 UTC クラウド sune 持ち主（act bot --mobile 1252 の逆寄せの記録：八波のうち四波が『了着』＝本人の五十m 内に着いてから四十五秒の時切れで次へ。
//   一波目は 335〜365秒に本人の四十二〜四十五m で止まって討1、五波目は十八m まで来て討0 のまま時切れ＝本人が骨を折らずに波が済む（K1497）・波が寄らない流れの崩れ）：
//   波の真ん中が本人の五十m 内に着いたら本人へ寄せる（共通 k780_jikan の def.k780FocusMe・越前と天王寺砦と同じ口。数・強さ・重さは同じ）。?k1226fm=0 で前
const K1226_FM = !(typeof location !== 'undefined' && /[?&]k1226fm=0(&|$)/.test(location.search));
if (K1226_FM) sune.k780FocusMe = (rt, W) => {
  if (!W?.g?.center || !W.g.count) return false;
  const c = W.g.center(), p = rt.player?.u?.pos;
  return !!p && Math.hypot(c.x - p.x, c.z - p.z) < 50;
};
sune.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '川を下りはじめる' : '');
sune.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
sune.history = '天正三年五月十四日の夜、長篠城の足軽・鳥居強右衛門は城を抜け出し、川に潜って武田の囲みをくぐったと伝わる。武田方は川に縄を張り、鳴子を下げて見張っていたが、強右衛門はそれを切って下ったという。翌朝、雁峰山で狼煙を上げて脱出を城に知らせ、その日のうちに岡崎へ走って家康と信長に後詰を願った。城へ戻る途中で捕らえられ、「援軍は来ない」と告げるよう命じられたが、「援軍はすぐに来る」と叫んで磔にされた。日付や最期の細部には異なる伝えがあり、この戦の日付・道筋は伝承をもとにした復元である。晴れだったと確定はしない。この戦に出てくる供の足軽は、遊びのための人物である。';

// 素直な遊び手：川の真ん中を下り、見張りの扇が近ければ止まって待つ。鳴子は番の目がそれた時に切る。
// 岸へ上がれば頂へ登って狼煙を上げ、最後は見回りを突く
function danger(F, x, z, pad) {
  for (const w of [...F.pat, ...F.netGuards]) {
    if (w.alerted || gone(w.g) || !w.on) continue;
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz);
    const R = w.R * (1 + F.alert * 0.12) + pad;
    if (d < 4 + pad || (d < R && Math.abs(ad(w.look, Math.atan2(dx, dz))) < HALF + 0.3)) return true;
  }
  return false;
}
sune.botOrders = true;   // bot：性格の突進で強右衛門から離れない（下の頭に任せる）
sune.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.guardHold = false;
  if (!u.alive || F.ending) return;
  // 振りを受けてから返す（共通の patientStrike）。くじで突き・構えを決めると、侍二人に囲まれて倒れた（11/8）
  const fight = (e) => {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.4) goTo(p, inp, e.pos.x, e.pos.z, 2.2);
    patientStrike(p, inp, e, d);
  };
  // 追っ手・見回りと戦う（まだ気づいていない見張りには手を出さない）
  // 守る間（段4より前）は強右衛門のそばの敵だけを払う。追っ手を追って離れると、残った強右衛門が討たれた（11/8 bot）
  const S = F.sune;
  const e = F.step >= 4 ? b.army.nearestEnemy(u, 80, (o) => !o.fleeing)
    : b.army.nearestEnemy(S, 10, (o) => !o.fleeing && o.group.order === 'attack');
  if (e && (F.step >= 4 || Math.hypot(e.pos.x - S.pos.x, e.pos.z - S.pos.z) < 10)) { fight(e); return; }
  // 川（段1）までは強右衛門を待つ。山（段2）は囲みの外なので、本人は頂へ先に登る（坂で遅れる強右衛門を待ち合って頂まで160秒かかった・11/18）
  // 11/18 09:50 クラウド sune 持ち主：斬り合いで本人が岸に上がると、強右衛門は流れの中に留まる（川幅の六割まで）。8m を超えれば寄り・6〜8m は待つ、
  //   の間に二人が 6〜8m で互いに待ち合い、(8,24) で三百秒止まった（act bot 6回中2回）→ 6m を超えれば本人が川の強右衛門の所へ下りる
  if (F.step < 2 && Math.hypot(S.pos.x - u.pos.x, S.pos.z - u.pos.z) > 6) { goTo(p, inp, S.pos.x, S.pos.z, 2.5); return; }
  if (F.step === 1) {
    const rx = riverX(NET_Z);
    if (!F.netCut) {
      const cut = { x: rx, z: NET_Z - 1.5 };
      const d = Math.hypot(cut.x - u.pos.x, cut.z - u.pos.z);
      if (d < 2.4) { if (!danger(F, u.pos.x, u.pos.z, 0)) inp.k.add('KeyE'); return; }
      const nz = Math.min(NET_Z - 1.5, u.pos.z + 5);
      // 11/18 クラウド17：見張りが通るのを待つのは八秒まで（扇の外を待ち続けて川の段が四十秒延びた）。過ぎれば構えて忍んで進む
      if (danger(F, riverX(nz), nz, 1) && d > 4) { if (F.botWait == null) F.botWait = b.t; if (b.t - F.botWait < 8) return; inp.guardHold = true; } else F.botWait = null;
      if (u.pos.z > NET_Z - 12) goTo(p, inp, cut.x, cut.z, 1); else goTo(p, inp, riverX(nz), nz, 0.8);
      return;
    }
    const nz = Math.min(EXIT.z - 4, u.pos.z + 5);
    const tgt = u.pos.z > EXIT.z - 10 ? EXIT : { x: riverX(nz), z: nz };
    if (danger(F, tgt.x, tgt.z, 1) && !danger(F, u.pos.x, u.pos.z, 0)) { if (F.botWait == null) F.botWait = b.t; if (b.t - F.botWait < 8) return; inp.guardHold = true; } else F.botWait = null;
    goTo(p, inp, tgt.x, tgt.z, 0.8);
    return;
  }
  if (F.step === 2) {
    const d = Math.hypot(KANBO.x - u.pos.x, KANBO.z - u.pos.z);
    if (d < 2.4) { inp.k.add('KeyE'); return; }
    goTo(p, inp, KANBO.x, KANBO.z, 1.5);
    return;
  }
  // 12/05 07:45 UTC クラウド sune 持ち主：崩れて下の道へ逃げる騎馬（count は残る）の芯を追い、百m 先まで駆けて気力が 2〜5 に尽き、退きながら三の手を迎えた（追っ手の段の討ち取り 2・act bot --mobile 足跡）
  //   →崩れていない追っ手（見回り・徒・三の手）の芯へ寄る
  if (F.step === 4) { const q = [F.purs, F.purs2, F.purs3].find((g) => !spent(g)); if (q) { const c = q.center(); goTo(p, inp, c.x, c.z, 3); } }
};

// 12/24 05:40 UTC クラウド sune 持ち主（01:25 の［未］⑥②・写真 mi_180s_1224_874.jpg）：見回りを退ける段で、討った敵の赤い具足の亡骸が
//   カメラの一m 先（本人との間）に横たわり、肩越しの画面の下を塞いだ。→ カメラから二・二m 内で本人との間（カメラの前）にある名の無い亡骸だけ、
//   〇・六秒で土へ沈めて隠す（形・材質・描く回数は同じ。一度沈めた物は戻さない。本人の向こうや横の亡骸は今のまま）。?k1224cc=0 で前
// 12/26 クラウド sune 持ち主：kaito 12/25 の一番の禁止「映っている兵が近づくと消える」に当たる（カメラの前の亡骸が目の前で土へ沈んで消える）ので、既定を止めにした。?k1224cc=1 の時だけ沈める
const K1224_CC = typeof location !== 'undefined' && /[?&]k1224cc=1(&|$)/.test(location.search);
const _ccSunk = new WeakMap();   // 沈めた亡骸 → [元の高さ, 沈めた秒]（兵に新しい字を足さない）
function suneCorpseClear(rt, dt) {
  const A = rt.army, cam = rt.camera && rt.camera.position, P = rt.player && rt.player.u;
  if (!A || !A.dead || !cam || !P) return;
  const F = rt.flags;
  F.ccT = (F.ccT || 0) - dt;
  const scan = F.ccT <= 0;
  if (scan) F.ccT = 0.2;
  const vx = P.pos.x - cam.x, vz = P.pos.z - cam.z, vl = Math.hypot(vx, vz) || 1;
  for (const u of A.dead) {
    if (!u.mesh || u.isPlayer || u.name || u.keep || u.mounted || u.type === 'busho') continue;
    let c = _ccSunk.get(u);
    if (!c) {
      if (!scan) continue;
      const dx = u.pos.x - cam.x, dz = u.pos.z - cam.z;
      if (dx * dx + dz * dz > 2.2 * 2.2 || (dx * vx + dz * vz) / vl < -0.3) continue;
      _ccSunk.set(u, c = [u.mesh.position.y, 0]);
    }
    c[1] = Math.min(0.6, c[1] + dt);   // 沈め終えた後も毎コマ低いまま（倒れの動きや浮きが高さを戻しても上へ出さない）
    const y = Math.min(u.mesh.position.y, c[0] - 1.2 * (c[1] / 0.6));
    if (y === u.mesh.position.y) continue;
    u.pos.y = y; u.mesh.position.y = y; u.mesh.updateMatrix(); u.mesh.matrixWorldNeedsUpdate = true;
  }
}

export { sune };
