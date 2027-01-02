// ======================================================================
// 長篠編　諏訪原城攻め（天正三年八月）
// 大井川を見下ろす台地の山城。本曲輪の正面に丸馬出、そのまわりに三日月堀。
// 足軽大将候補として組二十人を率い、堀の際まで寄せ、馬出の出撃を押し返し、門破りの組を守って大手の枡形（一の門・二の門）を破る。
// 門が破れたら本曲輪へ押し込み、城将・今福浄閑を討つか城兵を崩せば勝ち
// 向き：寄せ手は南（+z）から北（-z）へ攻め上る。東（+x）の崖の下に大井川
// ======================================================================
import { onF84Exit } from './f84_leak.js';   // 12/24 F84（?f84leak=1）
import * as THREE from 'three';
import { siegeStages } from './siege_stages.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GATE_LIFT as GATE_LIFT_ALL } from './yagura_inside.js';
// 12/29 T7：この戦の二の門は前の高さのまま（描かずの流しの負けが 高い門 19 本中 4・前の高さ 12 本中 0）。?t7mon=1 を直に付ければ高い門
const GATE_LIFT = /[?&]t7mon=1(&|$)/.test(globalThis.location?.search || '') ? GATE_LIFT_ALL : 0;
const K1230SM = !(typeof location !== 'undefined' && /[?&]k1230sm=0(&|$)/.test(location.search));   // 12/30 二の門を冠木門に（K1990-suwahara2）
import { solidRect, jinmaku, nobori, hut, bridgeBoard, yagura, lookoutDeckHeight, tawara, stumps, dobei, kabukimon, tobira, yaguramon, dorui, uneBori, pointedStakeGeo, makeSimpleBatch, finalizeSimpleBatch, palisade } from './props.js';
import { S as SETTINGS } from './settings.js';
import { flagTexture, yoseFlagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { isTouch } from './touch.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos, wallLine } from './bhelp.js';
import { KIT, volley } from './b_nagashinojo.js';
import { tabaGeo } from './taketaba.js';
import { camp } from './b_mid.js';
import { depth as suwaDepth } from './suwahara/depth.js';
import { SWB, SW_WORLD } from './suwahara/wide.js';   // 12/09 クラウドか K834：城の外の台地と坂の下だけ広げる写し
import { isEn, addEn } from './i18n.js';
import { pruneFar } from './depth_reserve.js';
import { realCapOf } from './device_tier.js';
import { bodyGeometry } from './units_model.js';
import { lookKey, headOf } from './units_look.js';
import { viaGoal, graphPick } from './michi_via.js';
import { prewarmRunner } from './denrei.js';   // 12/12 14時 クラウド suwahara の持ち主：使番の作り置き
// K516 英語の時だけ諏訪原城の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_suwahara.js').then((m) => addEn(m.default)).catch(() => {});

// 縄張り（城の形）
const HON = { x0: -30, x1: 30, z0: -88, z1: -34 };   // 本曲輪（南の辺 z1 に大手門）
const GATE = { x: 0, z: HON.z1, w: 6.4 };            // 大手 一の門（高麗門）
const MASU = { hw: 8, zN: -46 };                     // 枡形：一の門の内の四角い囲い（x は ±hw、北の辺が zN）
const GATE2 = { x: 8, z: -40, w: 5 };                // 二の門（櫓門）：枡形の東の辺。一の門から折れ曲がって通る
const MOAT = { z: -29, hw: 3.6 };                    // 本曲輪の前の空堀（z の中心と半幅）
const UMA = { x: 0, z: -19, r: 9.5, span: 1.75 };    // 丸馬出（半円の土塁と柵。span は南から左右へ開く角）
const MIKA = { r0: 11.6, r1: 18.4, span: 1.2 };        // 三日月堀（馬出を囲む弧）
const EDGE = { x: 0, z: 5, r: 7 };                   // 寄せの目当て：三日月堀の際
const TOWERS = [[-25.5, -38.5], [25.5, -38.5]];      // 隅櫓（上に弓・鉄砲）
const DECK = () => lookoutDeckHeight() + .02;                                   // 隅の井楼櫓（props.js の yagura）の床の高さ
// 12/11 クラウドわ（kaito_play_1211 の16・17「自分は何もしていないのに任務が勝手に済む」）：①堀の際の五十秒・②打って出た敵の百十秒・③大久保の大槌の七十秒・④本曲輪の崩れと城の落ちの時の切りを、
//   本人がその場に来ている（①堀の際の三十m 内・②打って出た敵の二十五m 内か二人討つ・③門の三十五m 内・④本曲輪の四十五m 内）時だけ回す。?k1211sw=0 で前
const K1211SW = !(typeof location !== 'undefined' && /[?&]k1211sw=0/.test(location.search));
// 12/12 クラウド suwahara の持ち主：逆寄せの新手の刃・息継ぎ・本曲輪の段の塀の内の矢玉（下の各所）。?k1212sw=0 で前
const K1212SW = !(typeof location !== 'undefined' && /[?&]k1212sw=0/.test(location.search));
const K1219SW = !(typeof location !== 'undefined' && /[?&]k1219sw=0/.test(location.search));
const K1219SW3 = !(typeof location !== 'undefined' && /[?&]k1219sw3=0/.test(location.search));   // 12/19 07時：門の段の搦手を早く・多く
const K1219SW5 = !(typeof location !== 'undefined' && /[?&]k1219sw5=0/.test(location.search));   // 12/19 08時：門破りの後続へ配る道すじを別に持つ
const K1219SW7 = !(typeof location !== 'undefined' && /[?&]k1219sw7=0/.test(location.search));   // 12/19 10時：城方の物見を下知の前から立てておく
const K1219SW6 = !(typeof location !== 'undefined' && /[?&]k1219sw6=0/.test(location.search));
const K1219SW9 = !(typeof location !== 'undefined' && /[?&]k1219sw9=0/.test(location.search));
const K1219SW10 = !(typeof location !== 'undefined' && /[?&]k1219sw10=0/.test(location.search));   // 12/19 18時：門破りの組の印に着いたら台詞（K175）   // 12/19 16時：搦手を立てる前に遠い囲みを間引いて上限を空ける
const K1219SW11 = !(typeof location !== 'undefined' && /[?&]k1219sw11=0/.test(location.search));   // 12/19 18時：空堀の外の敵の時も城兵の戻り先を一人ずつずらす
const K1220SW2 = !(typeof location !== 'undefined' && /[?&]k1220sw2=0/.test(location.search));   // 12/20 02時：寄せ手の組の道すじの中継ぎ点を散らしで踏めずに止まる・空堀の底から岸へ上がる
const K1219SW12 = !(typeof location !== 'undefined' && /[?&]k1219sw12=0/.test(location.search));   // 12/19 19時：本曲輪の段の徳川の組は城兵の刃・矢玉に固く、振る刃は和らげる（斬り合いが長く続く）
const K1220SW3 = !(typeof location !== 'undefined' && /[?&]k1220sw3=0/.test(location.search));   // 12/20 03時：予約の後、本人が四十m 内なら待ち六十秒・bot は浄閑の三十m 内で囲みに退かない
const K1220SW4 = !(typeof location !== 'undefined' && /[?&]k1220sw4=0/.test(location.search));   // 12/20 05時：門破りの組が五m 動いて本人の十m 内へ来直した時も、前の声から五秒で組頭が声を掛ける（K175）
const K1223SW = !(typeof location !== 'undefined' && /[?&]k1223sw=0/.test(location.search));   // 12/23 04時：信長で出陣の bot の本曲輪の段の待ちを、櫓が皆落ちていれば六十秒に・城兵が崩れたら待たない／浄閑の三十m 内では六割より上で息継ぎを止める
const K1220SW = !(typeof location !== 'undefined' && /[?&]k1220sw=0/.test(location.search));   // 12/20 02時：予約の後の浄閑のとどめを本人へ（待ちを延ばし、bot は浄閑へ掛かる）
const K1223SW2 = !(typeof location !== 'undefined' && /[?&]k1223sw2=0/.test(location.search));   // 12/23 04時：予約の後、本人が四十m 内なら浄閑の待ち百二十秒
const K1223SW3 = !(typeof location !== 'undefined' && /[?&]k1223sw3=0/.test(location.search));   // 12/23 06時：信長で出陣の回も本人が本曲輪へ入っていれば入ってから四十五秒は城兵を崩さない（前は段の百秒で必ず）
const K1223SW4 = !(typeof location !== 'undefined' && /[?&]k1223sw4=0/.test(location.search));   // 12/23 06時：二の門の口の帯で南の脇に寄った者は、先に口の真ん中の筋へ寄る
const K1223SW5 = !(typeof location !== 'undefined' && /[?&]k1223sw5=0/.test(location.search));   // 12/23 07時：締めの新手は本人が塀の内にいる間、城の外の兵だけ門の道を辿る
const K1225SW1 = !(typeof location !== 'undefined' && /[?&]k1225sw1=0/.test(location.search));   // 12/25 00:40：馬出の守りの本人への弾も出撃・門の段は一発の止めを半分に
const K1223SW6 = !(typeof location !== 'undefined' && /[?&]k1223sw6=0/.test(location.search));   // 12/23 08時：馬出の出撃を上限（K1270 の既定 150）で二人に削らせず、見えない所へ飛ばさない
const K1223SW7 = !(typeof location !== 'undefined' && /[?&]k1223sw7=0/.test(location.search));   // 12/23 09時：空堀の底の者は岸の点を散らしの分だけ南へ（大久保組@15,−27 の着いて待つ）
const K1223SW8 = !(typeof location !== 'undefined' && /[?&]k1223sw8=0/.test(location.search));   // 12/23 11時：中継ぎ点は散らしを打ち消して踏ませる（先手・左@−5,−16 の着いて待つ）
const K1223SW9 = !(typeof location !== 'undefined' && /[?&]k1223sw9=0/.test(location.search));   // 12/23 14時：本曲輪の奥から取って返す新手は館・蔵の角を回る（館の北 (−21,−79) で二十秒止まり）
const K1223SW10 = !(typeof location !== 'undefined' && /[?&]k1223sw10=0/.test(location.search));   // 12/23 17時：本曲輪の段に陣の前へ残った囲みの残り（数人）を本曲輪へ寄せる（酒井忠次の囲み 二@2,6 が八十秒 行き先無し）
const K1224SW6 = !(typeof location !== 'undefined' && /[?&]k1224sw6=0/.test(location.search));   // 12/24 04時：本曲輪の段に城の脇（塀の外・空堀の北）へ残った囲みの残り（三人以下・十五秒動かず）も、空堀の南の岸を回して浄閑へ寄せる
const K1224SW7 = !(typeof location !== 'undefined' && /[?&]k1224sw7=0/.test(location.search));   // 12/24 04時：出撃の段の百十秒の後、残った打って出た敵が皆 馬出・三日月堀・塀の内・空堀の向こうへ退いて届かない時は、本人が馬出の四十五m 内にいれば引き揚げとして門の段へ
const K1224SW8 = !(typeof location !== 'undefined' && /[?&]k1224sw8=0/.test(location.search));   // 12/24 04時：遊び手の bot は門破りの組が皆討たれたら、討たれた組の跡でなく門の前（馬出の内）へ
const K1224SW9 = !(typeof location !== 'undefined' && /[?&]k1224sw9=0/.test(location.search));   // 12/24 05時：最後の一戦の浄閑は、枡形の内の敵へは塀越しに寄らず二の門をくぐって入る
const K1224SW10 = !(typeof location !== 'undefined' && /[?&]k1224sw10=0/.test(location.search));   // 12/24 06時：家康の本陣の幕の内・裏に出た門破りの後続が幕に当たって止まらないよう、幕の南の口から脇へ回して出す
const K0102SW1 = !(typeof location !== 'undefined' && /[?&]k0102sw1=0\b/.test(location.search));   // 1/2 03時：城の外にいる大久保組に、城の内（枡形・本曲輪）を行き先にした move が置かれたら、六秒待たずに道すじの assault へ戻す
const K1228SW3 = !(typeof location !== 'undefined' && /[?&]k1228sw3=0\b/.test(location.search));   // 12/28 16時：寄せの備の残りが馬印持ちだけなら攻め口の点へ歩かせる
const K1228SW2 = !(typeof location !== 'undefined' && /[?&]k1228sw2=0\b/.test(location.search));   // 12/28 15時：城が落ちた後（締め）も寄せの備の持ち場の付け直し・大久保組の attack の戻しを回す
const K1224SW11 = !(typeof location !== 'undefined' && /[?&]k1224sw11=0/.test(location.search));   // 12/24 09時：門の段・本曲輪の段に共通の下知で attack にされた大久保組が、狙いの無いまま馬出の西 (−14,−14) に立ち続けた（act bot --mobile 0843 信長で出陣 346〜406秒「着いて待つ:大久保組@−14,−14×6」）。二秒ごとに見て、狙いが無ければ道すじ（assault）へ戻す
const K1224SW12 = !(typeof location !== 'undefined' && /[?&]k1224sw12=0/.test(location.search));   // 12/24 09時：馬出の城兵が尽きたら、大久保組と左右の先手は馬出に留まらず門を打ちに寄る
const K1224SW12B = typeof location !== 'undefined' && /[?&]k1224sw12b=1/.test(location.search);   // 12/24 10時：一の門の後に三組で二の門を打つ形は、act bot --mobile 1008 で二の門に百七十〜百九十秒（枡形の内で門破りの前を塞いだ見込み）。既定は切り、?k1224sw12b=1 で試す
const K1224SW16 = !(typeof location !== 'undefined' && /[?&]k1224sw16=0/.test(location.search));   // 12/24 13時：大久保の陣幕の北の布にも口（内に入った本人・組が北へ出られず日暮れ）
const K1224SW17 = !(typeof location !== 'undefined' && /[?&]k1224sw17=0/.test(location.search));   // 12/24 16時：締めの新手が城を打って出た後、共通の attack に戻すと本人（息継ぎで大手の南 (1,46)）の三十〜四十m 先で的も行き先も無く止まり討0（描かずの探り 700〜740秒・act bot 1539 ★★ 663秒）→ 城の外では本人へ真っすぐ寄せ続ける
const K1225SW20 = !(typeof location !== 'undefined' && /[?&]k1225sw20=0/.test(location.search));   // 12/25 00時：締めの新手が城の内にいる間に本人が一の門の敷居（枡形の内でも z −33 より外でもない帯 z −34.3〜−33）に立つと、内でも外でもない扱いで共通の attack に戻され、塀の内で的も行き先も無く重なった（act bot --mobile 2343 足軽 648秒★★ 取って返す新手十二人 @9,−38）→ 敷居も城の外に数え、打って出る道を辿らせる
const K1225SW21 = !(typeof location !== 'undefined' && /[?&]k1225sw21=0/.test(location.search));   // 12/25 05時：崩れた組（取って返す新手・後詰の足軽）が背を向けるまで（routIn の間）に、兵の一コマの後で加勢・とどめの相手を拾い直して斬りかかった（act bot --mobile 0229 信長で出陣 421秒★「崩れた部隊が、また戦っている」flee 二回）→ 段取りの頭で外す
const K1225SW22 = !(typeof location !== 'undefined' && /[?&]k1225sw22=0/.test(location.search));   // 12/25 06時：本人が破れた二の門の外の口の脇（柱の際）にいて、行き先が門の内（枡形）か枡形の角の向こうなら、先に口の真ん中の筋へ寄せる（act bot --mobile 0512 信長で出陣 331秒★★「前へ進もうとしても進めない」(9,−42)）
const K1227SW8 = !(typeof location !== 'undefined' && /[?&]k1227sw8=0/.test(location.search));   // 12/27 12時：門の段にも、大久保組が下知の move に着いて六秒立ち止まったら門の段の道すじへ戻す
const K1227SW9 = !(typeof location !== 'undefined' && /[?&]k1227sw9=0/.test(location.search));   // 12/27 14時：枡形の内の門破りの組は二の門を打つ（K1225SW26 の枡形の内の目当て (0,−40) で立たない）
const K1227SW10 = !(typeof location !== 'undefined' && /[?&]k1227sw10=0/.test(location.search));   // 12/27 16時：締めの取って返す新手の本曲輪の奥の出所 (±22,−80) を井楼櫓の柱の上から南 (±22,−74.5) へ（柱の間に湧いて遠止箱で二十秒）
const K1227SW5 = !(typeof location !== 'undefined' && /[?&]k1227sw5=0/.test(location.search));   // 12/27 06時：本人が城の内にいる時の後詰の足軽（battle.js updateReserves の本人の三十二m 後ろ）を、塀の外・空堀でなく本曲輪の内の本人の後ろに出す
const K1227SW4 = !(typeof location !== 'undefined' && /[?&]k1227sw4=0/.test(location.search));   // 12/27 05時：空堀の底にいる城攻めの組の旗持ちは、組の真ん中の九m 内でも立たず攻め口の道を辿って底から出る
const K1224SW18 = !(typeof location !== 'undefined' && /[?&]k1224sw18=0/.test(location.search));   // 12/24 19時：門の段・本曲輪の段に空堀の底で行き先の無い味方（騎馬の供など）を岸へ上げる
const K1224SW14 = !(typeof location !== 'undefined' && /[?&]k1224sw14=0/.test(location.search));   // 12/24 11時：締めの逆寄せの間に本人が城の外（息継ぎに陣の前へ下がった時）なら、新手は本人の九十五m 先の野でなく本曲輪の二の門の外から取って返し、二の門・一の門・土橋・馬出の脇口を通って本人へ打って出る（act bot --mobile 1122-3 足軽 501〜700秒 三波が本人の百m 先で討0）
const K1224SW13 = !(typeof location !== 'undefined' && /[?&]k1224sw13=0/.test(location.search));   // 12/24 10時：門の段が百五十秒を過ぎたら、本人が門の三十五m の外（深手で陣の前へ下がった時など）でも大久保組の大槌が門を打つ（act bot --mobile 0843・1010 信長で出陣 門の段のまま日暮れ〔失〕）
// 12/25 07時半 クラウド suwahara の持ち主（K1497「走っただけで達成」「達成の印が易しすぎ」）：①散開の副任務は陣形を替えただけで〔済〕だった→散開のまま三日月堀の際へ着いた時に済（着かず・散開を解いていれば果たせず）
//   ②隅櫓の副任務は七十秒で味方の鉄砲が射手を降ろすと本人が何もせず〔済〕だった→その時は果たせず ③堀の際へ着いただけの手柄の札（五十秒の刻切れでも出た）を出さない。?k1225sw24=0 で前
const K1225SW24 = !(typeof location !== 'undefined' && /[?&]k1225sw24=0/.test(location.search));
const K1225SW26 = !(typeof location !== 'undefined' && /[?&]k1225sw26=0/.test(location.search));   // 12/25 10時：目当てが枡形の内なら、枡形の内の者はそのまま目当てへ・本曲輪の側の者は破れた二の門をくぐらせる
const K1225SW25 = !(typeof location !== 'undefined' && /[?&]k1225sw25=0/.test(location.search));   // 12/25 09時：空堀と本曲輪の塀の間の犬走り（門の幅の外）から塀の内へ向かう兵は、先に犬走りを門の前へ回す
const K1226SW20 = !(typeof location !== 'undefined' && /[?&]k1226sw20=0/.test(location.search));   // 12/26 16時：犬走り・土橋（空堀の北）から空堀より南の行き先へ向かう兵は、犬走りを土橋へ回し土橋から馬出の内へ渡す
const K1227SW2 = !(typeof location !== 'undefined' && /[?&]k1227sw2=0/.test(location.search));   // 12/27 02時半：馬出の前の者は三日月堀の底の中継ぎ点でなく、堀の内の縁を弧に沿って堀の端の外まで回す
const K0102SW2 = !(typeof location !== 'undefined' && /[?&]k0102sw2=0/.test(location.search));   // 01/02 05時：土橋の脇の法面の底・南の口の端から斜めに城へ向けず、岸へ上げ・口の真ん中へ寄せる
const K0102SW6 = !(typeof location !== 'undefined' && /[?&]k0102sw6=0/.test(location.search));   // 01/02 09時：本人が本曲輪の内（枡形の外）から枡形の内の行き先へ向かう時、枡形の塀へ真っすぐ向けず、破れた二の門をくぐる道すじ（route）で回す
const K0102SW7 = !(typeof location !== 'undefined' && /[?&]k0102sw7=0/.test(location.search));   // 01/02 10時：本人が破れた二の門の口の通り（脇の台の間）から、口の幅より南北の本曲輪の行き先へ向かう時、先に口の東へ出してから向ける
const K0102SW8 = !(typeof location !== 'undefined' && /[?&]k0102sw8=0/.test(location.search));   // 01/02 12時：本人が本曲輪の内で館・蔵を挟んだ行き先へ向かう時、城兵と同じく角の外を回す（moveWay）
const K0102SW10 = !(typeof location !== 'undefined' && /[?&]k0102sw10=0/.test(location.search));   // 01/02 15時：館・蔵の角を選ぶ時、角から目当てへの二本目の筋がまた館・蔵を跨ぐ角（行き止まりの角）は遠回りと見て選びにくくする（角の一・二m の際で二つの角を行き来して立つのを外す）
const K0102SW9 = !(typeof location !== 'undefined' && /[?&]k0102sw9=0/.test(location.search));   // 01/02 14時：本人が本曲輪の内から城の外の行き先へ向かう時、城兵と同じ道すじ（route→swOutWay：二の門・枡形・一の門）でくぐらせる（moveWay）
const K1227SW3 = !(typeof location !== 'undefined' && /[?&]k1227sw3=0/.test(location.search));   // 12/27 04時：土橋のすぐ脇の空堀の底（乱杭の並びより内）から城の内へ向かう者は、十四m 先の南の岸でなく乱杭の無い土橋の際の南の岸へ上げる
const K1227SW1 = !(typeof location !== 'undefined' && /[?&]k1227sw1=0/.test(location.search));   // 12/27 00時：犬走りを土橋へ回る騎馬は、塀の当たり（半径〇・七m）の際の筋 z −33.28 を行き先にする
const K1226SW21 = !(typeof location !== 'undefined' && /[?&]k1226sw21=0/.test(location.search));   // 12/26 19時：馬出の守りが馬出の内に三人より少なければ尽きたと見て、大久保組と左右の先手は馬出に着いて待たず門へ
const K1225SW29 = !(typeof location !== 'undefined' && /[?&]k1225sw29=0/.test(location.search));   // 12/25 11時：締めの新手の打って出る道の散らした点が土橋の帯の内に落ちて止まる → 着いたら点そのものへ
const K1226SW22 = !(typeof location !== 'undefined' && /[?&]k1226sw22=0/.test(location.search));   // 12/26 20時：締めの新手は本人の十五m 内に着くまで「着いた」と数えない（息継ぎの本人の先で刃を交えず次の波に替わる）
const K1225SW30 = !(typeof location !== 'undefined' && /[?&]k1225sw30=0/.test(location.search));   // 12/25 12時半：逆寄せの侍大将だけは刃を和らげず強い相手に（K1497）
const K1225SW31 = !(typeof location !== 'undefined' && /[?&]k1225sw31=0/.test(location.search));   // 12/25 16時：搦手の城兵は本曲輪の脇の外を堀の南の岸まで回ってから狙いへ（東の組が本曲輪の東の塀に押し付いて止まった）
const K1225SW32 = !(typeof location !== 'undefined' && /[?&]k1225sw32=0/.test(location.search));   // 12/25 16時半：東の搦手を、西の搦手が退いた時にも立てる（門の段の本人の討0・K1497）
const K1226SW14 = !(typeof location !== 'undefined' && /[?&]k1226sw14=0/.test(location.search));   // 12/26 16時：搦手の城兵は味方の兵の刃に固く（本人が着く前に味方の囲みが討ち尽くし、門の段の本人の討0・K1497）
const K1226SW15 = !(typeof location !== 'undefined' && /[?&]k1226sw15=0/.test(location.search));   // 12/26 16時半：搦手の城兵の塀の外の回り道で、南へ寄る先を本曲輪の南の辺の外まで（z −37 で止まり、次の筋 z≧−35 へ移れなかった）
const K1226SW16 = !(typeof location !== 'undefined' && /[?&]k1226sw16=0/.test(location.search));   // 12/26 17時半：東の搦手を西の搦手の二十秒後にも立てる（東は回り道が長く、門が破れて退くまで本人に届かなかった）
const K1225SW33 = !(typeof location !== 'undefined' && /[?&]k1225sw33=0/.test(location.search));   // 12/25 17時半：本曲輪・枡形の内の味方が城の外の目当てへ向かう時は、門をくぐって出す（大久保組が本曲輪 (−11,−37) で南の塀に押し付き三百秒）
const K1225SW34 = !(typeof location !== 'undefined' && /[?&]k1225sw34=0/.test(location.search));   // 12/25 19時半：門破りの組は大久保忠世がその場で下知する（使番を待たせない）。門が破れた時の共通の押し込み（siege_feel の rush）で move にされ、毎秒の assault への戻しが使番待ちで巻き戻され、土橋の際 (−3,−31) に行き先無しで立った
const K1225SW35 = !(typeof location !== 'undefined' && /[?&]k1225sw35=0/.test(location.search));   // 12/25 20時：本曲輪の奥から取って返す新手の出所 (0,−83) は北の塀（z −88）まで五m しか無く、二十人の散らしが塀の際と外 (3,−89) に掛かって十三組重なり行き先無しで立った（act bot --mobile 1958 足軽 572秒★★）→ (0,−79) へ
const K1226SW1 = !(typeof location !== 'undefined' && /[?&]k1226sw1=0/.test(location.search));   // 12/26 02時：破れた一の門の扉が門の脇の土塁の法面に掛かって通り道から〇・八m 浮いた。扉の真ん中の筋を通り道の地へ寝かせる
// 12/26 クラウド（K1497「門の段は本人が斬り合わないと進まない」）：?try=1 の裏で、本人が門の段で四人討つまで二の門は残り二割五分より下がらない。
//   斬る相手（枡形の守り・搦手の城兵）が尽きた時と、九十秒持ちこたえた時は解く（詰まらせない）。?k1226swm=0 で前
const K1226SWM = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k1226swm=0/.test(location.search);
const SWM_NEED = 4;
const K1226SW2 = !(typeof location !== 'undefined' && /[?&]k1226sw2=0/.test(location.search));   // 12/26 02時：浄閑が討たれ本曲輪の守りも尽きた後、寄せの組の残りは空の本曲輪の寄り所でなく本人の脇へ寄る
const K1226SW5 = !(typeof location !== 'undefined' && /[?&]k1226sw5=0/.test(location.search));   // 12/26 03時：本曲輪の段で move のまま着いて立ち尽くす大久保組も道すじへ戻す
const K1226SW3 = !(typeof location !== 'undefined' && /[?&]k1226sw3=0/.test(location.search));   // 12/26 02時：本曲輪の段で共通の下知で attack にされた大久保組が、塀の向こうの相手を狙って塀に押し付いたら道すじへ戻す
const K1226SW6 = !(typeof location !== 'undefined' && /[?&]k1226sw6=0/.test(location.search));   // 12/26 04時：組の新手の数えで、後傷・手負い・倒れかけも「動けない」に数え、組の六割が動けなければ五人いても新手を回す（名簿から外して）
const K1226SW7 = !(typeof location !== 'undefined' && /[?&]k1226sw7=0/.test(location.search));   // 12/26 05時：逆寄せの新手の本人への刃の和らげを、本人の命が五割より上で囲まれていない時だけ 0.4→0.55 に（K1497）
const K1226SW4 = !(typeof location !== 'undefined' && /[?&]k1226sw4=0/.test(location.search));   // 12/26 03時：逆寄せの波が時切れで次へ移った時、前の波の残りを崩して退かせる（積もって本人の周りに九十人・本人の討0 が二百秒）
const K1225SW23 = !(typeof location !== 'undefined' && /[?&]k1225sw23=0/.test(location.search));   // 12/25 07時：本曲輪の段も味方が細ったら徳川の後詰を本人の後ろの野から寄せる
const K1223SW11 = !(typeof location !== 'undefined' && /[?&]k1223sw11=0/.test(location.search));   // 12/23 19時：出撃と門の段に本人の百m 内の味方が細ったら、百m より遠い斬り合わない敵を外して同じ数の後詰を本人の後ろへ（天王寺の関所 味22）
const K1224SW = !(typeof location !== 'undefined' && /[?&]k1224sw=0/.test(location.search));   // 12/24 02時：搦手の城兵は城の脇の堀の外に立てる（見えない所の選びで城の北二百m に立ち、門の段に届かなかった）
const K1226SW8 = !(typeof location !== 'undefined' && /[?&]k1226sw8=0/.test(location.search));   // 12/26 06時：枡形の守りを上限で削らず枡形の内に立てる（門の段の本人の討 1〜2）
const K1224SW1 = !(typeof location !== 'undefined' && /[?&]k1224sw1=0/.test(location.search));   // 12/24 00時：門の段の枡形に槍の城兵を据え、一の門が破れたら門の口で寄せ手と斬り合う（天王寺の関所 段3 斬り合い1）
const K1224SW19 = !(typeof location !== 'undefined' && /[?&]k1224sw19=0/.test(location.search));   // 12/24 21時：二の門の外の目当てに着いた城兵は六秒だけ枡形の内へ向かい続ける（二・二m の輪で行きつ戻りつ重なって止まった）
const K1224SW2 = !(typeof location !== 'undefined' && /[?&]k1224sw2=0/.test(location.search));   // 12/24 04時：遊び手の bot は本曲輪の段に枡形の内から塀の向こう（本曲輪の内）の敵を狙わない（枡形の北の塀 (5,−45) で八秒押し付き「進めない」★★）
const K1223SW12 = !(typeof location !== 'undefined' && /[?&]k1223sw12=0/.test(location.search));   // 12/23 23時：一度目の搦手を門の段に入って一秒で（城の裏の後詰の群れから歩くので十四秒では門の段に間に合わない）
const K1219SW8 = !(typeof location !== 'undefined' && /[?&]k1219sw8=0/.test(location.search));   // 12/19 13時：本曲輪の城兵を眠らせない（門の段に百m 内の敵が減る）   // 12/19 09時：枡形の隅から二の門の口の前へ先に寄る
// michi2（12/25・?michi2=0 で前）：金の▼が本曲輪の塀・枡形・館・蔵の向こうを指す時の曲がり角（指す点だけ。道は変えない）
const SW_VIA_NET = graphPick([
  [0, -31], [0, -37], [2.5, -32], [-2.5, -32], [0, -24],                       // 一の門の外と内・土橋
  [5, -40], [12.5, -40], [12, -37], [-12, -37], [12, -50], [-12, -50], [0, -50],   // 二の門の口・枡形の外の角
  [31.5, -32.5], [-31.5, -32.5], [31.5, -89.8], [-31.5, -89.8],                 // 本曲輪の塀の外の角
  [-21.5, -58], [-2.5, -58], [-21.5, -70], [-2.5, -70],                         // 館の角
  [13.5, -53], [23, -53], [13.5, -63], [15, -72.5], [25, -72.5],                // 蔵二つの角
]);
// 角を出すのは、行き先が本曲輪の内で、本人が城の際に居る時だけ（遠くや馬出の敵へは前のまま指す）
const SW_VIA = (rt, p, aim) => (inHon(aim.x, aim.z) && p.z < MOAT.z + 16 && p.z > HON.z0 - 12 && Math.abs(p.x) < 45 ? SW_VIA_NET(rt, p, aim) : null);
let swRT = null;   // 12/19 本人の足の案内（world.moveWay）が城の道すじ（route）を引くための今の戦
onF84Exit(() => { swRT = null; });   // 12/24 F84（K564・?f84leak=1 の時だけ呼ばれる）：題へ戻った後も前の戦（Battle）を丸ごと掴み、次の戦の後まで残った（長篠の筋の通し・ヒープの写しの根からの道はこれ一本）。戦の支度で必ず置き直す
const TIME_LIMIT = 540;                              // 日暮れまで（秒）

const clamp01 = (v) => Math.max(0, Math.min(1, v));
// 堀の断面：底が平らで、縁が edge の幅で立ち上がる
const trap = (d, hw, edge) => { const t = clamp01((hw - d) / edge); return t * t * (3 - 2 * t); };
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inHon = (x, z) => Math.abs(x) < HON.x1 && z < HON.z1 - 0.3 && z > HON.z0;
const segDist = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const inMasu = (x, z) => Math.abs(x) < MASU.hw && z < HON.z1 - 0.3 && z > MASU.zN;
// 最後の一戦の浄閑と旗本：四m 内で塀を挟まない敵は、本曲輪の外（一の門の口）でも斬り結ぶ相手に数える
const jokanReach = (rt, u, o) => Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4 && Math.abs((o.pos.y || 0) - (u.pos.y || 0)) < 2 && !(rt.army.wallBetween && rt.army.wallBetween(u.pos, -1, o.pos));
const inMoatBed = (x, z) => Math.abs(z - MOAT.z) < MOAT.hw + 0.3 && Math.abs(x) > 5 && Math.abs(x) < 38 && !(Math.hypot(x - UMA.x, z - UMA.z) < UMA.r && z > MOAT.z + MOAT.hw);   // 土橋より外の空堀の底（馬出の内は除く）
const inUma = (x, z) => Math.hypot(x - UMA.x, z - UMA.z) < UMA.r && z > MOAT.z + MOAT.hw;
// 三日月堀の中（底と法面）。11/18 16:40：出撃の段に bot が堀の底の敵を追って入り、上がれずに矢と槍を受けて倒れた（act bot 80秒 (-11,-12)→(-9,-3)）
const inMika = (x, z) => { const dr = Math.hypot(x - UMA.x, z - UMA.z); return dr > MIKA.r0 - 0.8 && dr < MIKA.r1 + 0.8 && Math.abs(Math.atan2(x - UMA.x, z - UMA.z)) < MIKA.span + 0.1 && z > MOAT.z + MOAT.hw; };

// 台地と城の土木（空堀・土塁・丸馬出・三日月堀）
function height(x, z) {
  let h = 0.6 * Math.sin(x * 0.04) * Math.cos(z * 0.03) + 0.4 * Math.sin(z * 0.07 + x * 0.02);
  // 台地：南の裾から攻め上る
  h += 7 * smooth(58, 6, z);
  h += 4 * gauss(x, z, -110, 60, 2600) + 3 * gauss(x, z, -120, -60, 3000);
  // 東の崖と大井川、北の崖
  if (x > 72) h -= Math.min(24, (x - 72) * 0.95);
  if (z < -104) h -= Math.min(16, (-104 - z) * 0.7);
  // 本曲輪：一段高く、縁に土塁
  const inX = smooth(HON.x1 + 2, HON.x1 - 1, Math.abs(x));
  const inZ = smooth(HON.z1 + 2, HON.z1 - 1, z) * smooth(HON.z0 - 2, HON.z0 + 1, z);
  h += 2.6 * inX * inZ;
  const dEdge = Math.min(segDist(x, z, HON.x0, HON.z1, HON.x1, HON.z1), segDist(x, z, HON.x1, HON.z1, HON.x1, HON.z0),
    segDist(x, z, HON.x1, HON.z0, HON.x0, HON.z0), segDist(x, z, HON.x0, HON.z0, HON.x0, HON.z1));
  if (!(Math.abs(x) < 5 && Math.abs(z - HON.z1) < 3)) h += 1.5 * clamp01(1 - dEdge / 3);
  // 空堀：本曲輪の前（土橋のところだけ残す）と左右
  // 深い箱堀：底は平らで、法面は斜め（堀底まで下りられる）
  const front = trap(Math.abs(z - MOAT.z), MOAT.hw, 2.6) * smooth(39, 35, Math.abs(x)) * smooth(2.6, 5.2, Math.abs(x));
  const side = trap(Math.abs(Math.abs(x) - 35.5), 3.4, 2.4) * smooth(MOAT.z + 2, MOAT.z - 1, z) * smooth(HON.z0 - 6, HON.z0 - 2, z);
  h -= 5 * Math.max(front, side);
  // 丸馬出：半円の内を少し盛り、縁に土塁
  const dr = Math.hypot(x - UMA.x, z - UMA.z);
  const ang = Math.abs(Math.atan2(x - UMA.x, z - UMA.z));
  if (z > MOAT.z + MOAT.hw - 1) h += 0.8 * smooth(UMA.r + 1.5, UMA.r - 1, dr);
  if (ang < UMA.span) h += 1.5 * clamp01(1 - Math.abs(dr - UMA.r) / 2.4);
  // 三日月堀：馬出を囲む弧の形に掘り下げる
  const mid = (MIKA.r0 + MIKA.r1) / 2, hw = (MIKA.r1 - MIKA.r0) / 2;
  h -= 4.6 * trap(Math.abs(dr - mid), hw, 2.6) * clamp01((MIKA.span + 0.12 - ang) / 0.2);
  // 堀の外の縁（寄せ手の側）を一段下げる：南の坂から、三日月形の堀の内岸と馬出の土塁が弧になって見える
  h -= 3.2 * clamp01((MIKA.span + 0.3 - ang) / 0.5) * smooth(MIKA.r0 + 1, mid, dr) * smooth(MIKA.r1 + 12, MIKA.r1 + 1, dr);
  return h;
}

// ---------------- 城の作り（塀・門・櫓・館・蔵・逆茂木・乱杭）。動かない物は一つの形にまとめて軽くする ----------------
const WALLMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function mesh(parts) {
  const m = new THREE.Mesh(mergeGeometries(parts), WALLMAT);
  m.castShadow = true; m.receiveShadow = true;
  m.userData.camBlock = true;
  return m;
}
// 箱を線 (ax,az)-(bx,bz) の向きに置く（out：外向きへずらす量）
function boxAlong(parts, hex, ax, az, bx, bz, w, h, d, y, out = 0) {
  const len = Math.hypot(bx - ax, bz - az);
  const g = new THREE.BoxGeometry(len * w, h, d);
  const nx = -(bz - az) / len, nz = (bx - ax) / len;
  g.rotateY(Math.atan2(-(bz - az), bx - ax));
  g.translate((ax + bx) / 2 + nx * out, y, (az + bz) / 2 + nz * out);
  parts.push(paint(g, hex));
}
// 置いた向きの箱（rot は y 軸まわり）
function box(parts, hex, x, y, z, w, h, d, rot = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateY(rot); g.translate(x, y, z);
  parts.push(paint(g, hex));
}
// 切妻の屋根：棟の向き rot、幅 w（棟に沿う長さ）、奥行 d、軒の高さ y、勾配 pitch
function gable(parts, hex, x, y, z, w, d, rot, pitch = 0.5, th = 0.16) {
  for (const s of [-1, 1]) {
    const half = d / 2 / Math.cos(pitch);
    const g = new THREE.BoxGeometry(w, th, half + 0.3);
    g.rotateX(s * pitch);
    g.translate(0, y + Math.sin(pitch) * half / 2, s * d / 4);
    g.rotateY(rot); g.translate(x, 0, z);
    parts.push(paint(g, hex));
  }
  const ridge = new THREE.BoxGeometry(w + 0.2, 0.2, 0.3);
  ridge.translate(0, y + Math.tan(pitch) * d / 2 + 0.05, 0);
  ridge.rotateY(rot); ridge.translate(x, 0, z);
  parts.push(paint(ridge, 0x2a2828));
}

// 城将の館（板葺き）：縁側と格子の窓
function yakata(parts, world, x, z, w, d) {
  const y = world.heightAt(x, z);
  box(parts, 0x4a3a2a, x, y + 0.35, z, w + 1.6, 0.7, d + 1.6);                // 縁側
  box(parts, 0x3e3024, x, y + 1.9, z, w, 2.4, d);                              // 板壁
  for (let k = -2; k <= 2; k++) box(parts, 0xcfc6b2, x + k * w / 5.5, y + 2.0, z + d / 2 + 0.03, w / 8, 1.3, 0.04);   // 障子
  gable(parts, 0x5a4a38, x, y + 3.1, z, w + 1.8, d + 2.4, 0, 0.42, 0.2);      // 板葺きの屋根
  for (let k = -3; k <= 3; k++) box(parts, 0x3a3026, x + k * (w + 1.8) / 7, y + 3.45, z + (d + 2.4) / 4, 0.1, 0.12, (d + 2.4) / 2 + 0.4, 0);   // 押さえの桟
}
// 兵糧の蔵：板壁に板葺き
function kura(parts, world, x, z, w, d, rot = 0) {
  const y = world.heightAt(x, z);
  box(parts, 0x5e5a52, x, y + 0.35, z, w + 0.3, 0.7, d + 0.3, rot);
  box(parts, 0x75634c, x, y + 2.0, z, w, 2.8, d, rot);
  box(parts, 0x2f2c28, x + Math.sin(rot) * (d / 2 + 0.03), y + 1.4, z + Math.cos(rot) * (d / 2 + 0.03), 1.3, 1.9, 0.06, rot);   // 扉
  gable(parts, 0x5a4a38, x, y + 3.35, z, w + 0.8, d + 1.2, rot, 0.5);
}
// 逆茂木：枝を払った木を、先を外へ向けて寝かせ並べる
function sakamogi(parts, world, x, z, out) {
  const y = world.heightAt(x, z);
  for (let i = 0; i < 5; i++) {
    const L = 2.2 + (i % 3) * 0.3, col = [0x5a4632, 0x4e3c2a, 0x66523a][i % 3];
    // 11/18 クラウド：写真で丸太の X に見えた（⑥）→ 先を尖らせ、払い残した枝の股を三つ付けて「枝付きの木」に
    const g = new THREE.CylinderGeometry(0.012, 0.1, L, 5);
    const pieces = [g];
    for (let j = 0; j < 3; j++) {
      const bl = 0.45 + ((i + j) % 3) * 0.15, br = new THREE.CylinderGeometry(0.008, 0.03, bl, 4);
      br.translate(0, bl / 2, 0); br.rotateZ((j % 2 ? 1 : -1) * (0.6 + j * 0.12)); br.rotateY(j * 2.1 + i);
      br.translate(0, -L / 2 + L * (0.35 + j * 0.2), 0); pieces.push(br);
    }
    for (const q of pieces) {
      q.rotateX(Math.PI / 2 - 0.45 - (i % 2) * 0.15);
      q.rotateY(out + (i - 2) * 0.28);
      q.translate(x + Math.sin(out) * 0.6 + (i - 2) * 0.35 * Math.cos(out), y + 0.45, z + Math.cos(out) * 0.6 - (i - 2) * 0.35 * Math.sin(out));
      parts.push(paint(q, col));
    }
  }
  const b = new THREE.CylinderGeometry(0.1, 0.1, 2.2, 5); b.rotateZ(Math.PI / 2); b.rotateY(out + Math.PI / 2); b.translate(x, y + 0.15, z); parts.push(paint(b, 0x4a3a28));
}
// 乱杭：先を尖らせた杭を不揃いに打ち込む
function rankui(parts, world, x, z, k) {
  const y = world.heightAt(x, z);
  const h = 1.1 + ((k * 37) % 7) * 0.1;
  const high = true;
  const g = high ? pointedStakeGeo(k).clone().scale(1, h, 1) : new THREE.CylinderGeometry(0.02, 0.09, h, 5);
  g.rotateX(((k * 13) % 9 - 4) * 0.07); g.rotateZ(((k * 29) % 9 - 4) * 0.07);
  g.translate(x, y + h / 2 - 0.15, z);
  parts.push(high ? g : paint(g, [0x6b5238, 0x5a4430, 0x7a5c40][k % 3]));
}
// 竹束：竹の束を横に積み、縦竹と支え棒で組んだ弾除け（taketaba.js の共通の形を写して一つにまとめる）
function takeTaba(parts, world, x, z, rot) {
  const t = tabaGeo(), g = t.index ? t.toNonIndexed() : t.clone(); g.rotateY(rot);   // 携帯は共通の形に索引がある（K659）。ほかの部品と一つにまとめるので索引無しの写しにする g.translate(x, world.heightAt(x, z), z); parts.push(g);
}

// ---------------- 道すじ ----------------
// 12/12 クラウド suwahara の持ち主：本曲輪の段は K826 の塀の裏の鉄砲衆（wall_volley.js）を退かせる。消すだけでは据え直し（refill）が
//   六割を切ったと見て新しい組を立て、足軽の回の本人が storm 303〜312秒に弓で倒れた（act bot --mobile 03:50）。据え直しの表からも外す
function swK826Off(rt) {
  const q = rt._p7Until;
  if (q) for (let i = q.length - 1; i >= 0; i--) if (q[i].g && q[i].g.k826) q.splice(i, 1);
  for (const g of rt.army.groups) if (g.k826) for (const u of g.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
}
// 城のまわりは塀と柵で塞がれているので、馬出の脇の口 → 馬出の中 → 土橋 → 一の門 → 枡形 → 二の門 の順に通す
// 12/05 10:50 クラウド suwahara の持ち主：筋書きで崩した城兵（搦手の城兵・本曲輪の城兵）は、共通の routStep が背を向けるまで 0.3〜0.9秒待つ間に
//   兵が狙いを拾い直して斬りかかった（act bot --mobile 信長で出陣「崩れた部隊が、また戦っている」150秒 breach 3回）。崩す所でその場で背を向けさせる
function routNow(rt, g) {
  if (!g) return;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.focus = null; g.dest = null; g.path = null;
  for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; }
  try { rt.army.routStep(g, 0); } catch (e) { /* 共通の崩れに任せる */ }
}
// 最後の一戦：浄閑から r m 内の徳川の組（本人の組・槍組を除く）を、道すじ（土橋→一の門→枡形→二の門）で浄閑へ向ける
// 12/05 14:55 クラウド suwahara の持ち主：信長で出陣の回、最後の一戦の初めに四十m の外にいた囲みの組（酒井・大久保忠佐・東の囲み）は
//   order=attack のまま空堀の底 (8〜14,-27〜-31) で塀を挟んで浄閑と向き合い、討つ予約の後も浄閑は傷0のまま城が落ちた
//   （描かずの試し 4回中3回・act bot --mobile 信長で出陣 2戦とも名のある将 0/0/0）。予約を掛けた時と、その後八秒ごとにも向け直す
function aimJokan(rt, r) {
  const F = rt.flags, sq = new Set(rt.squadGroups || []), j0 = F.jokan.pos;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !g.count || g.routed || sq.has(g) || g === F.escortG || g.noAI || g._aimJ) continue;
    const c = g.center ? g.center() : null; if (!c || Math.hypot(c.x - j0.x, c.z - j0.z) > r) continue;
    // 間合いは三m（九m だと塀の向こうの浄閑を直に狙い、空堀の底 (4,-29〜-31) で塀に向かって立ち止まった・描かずの試し 15:00）
    // 12/05 19:45 クラウド suwahara の持ち主：最後の一戦には囲みの組が一〜三人しか残らず、陣の前 (0,11) の「遠くの備」六人は待ちの印（stay・_far）で
    //   order=hold に戻され続け、浄閑の十m 内の味方0・狙う味方0のまま城が落ちた（act bot --mobile 信長で出陣 407秒・名のある将 0/0/0）。待ちの印も解いて寄せる
    g.stay = false; g._far = false; g.fixed = false;
    g._aimJ = true; g.order = 'assault'; g.aggro = 3; g.dest = null; g.onArrive = null;
    g.assault = (u) => routeU(rt, u, F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center());
    for (const u of g.units) u.aiT = 0;
  }
}
function route(rt, x, z, final) {
  const F = rt.flags;
  // 枡形の内：二の門へ。破れていれば二の門をくぐって東へ出る
  // 12/19 09時 クラウド suwahara の持ち主（act bot --mobile 0858 信長で出陣 storm 382秒「前へ進もうとしても進めない」(5,−45)）：枡形の北東の隅から破れた二の門の外 (13,−40) へ
  //   まっすぐ向かうと、門の口（z −42.5〜−37.5）の南の脇の塀の角に掛かった。口の幅の外なら先に門の口の内の前 (GATE2.x−2, GATE2.z) へ寄る。?k1219sw6=0 で前
  // 12/23 06時 クラウド suwahara の持ち主（act bot --mobile 0636 足軽 storm 455秒「前へ進めない」(7,−42)）：門の口の帯（x 7〜9.5）で口の南の脇に寄った時も、
  //   斜めに (13,−40) へ向かうと口の南の柱に掛かる。先に口の真ん中の筋 (x, −40) へ寄ってから東へ。?k1223sw4=0 で前
  // 12/25 10時半 クラウド suwahara の持ち主（act bot --mobile 0951 足軽 617秒★★「隊が一点に重なって動かない」取って返す新手十三人 @5,−41）：
  //   枡形の内の者は目当てを見ずにいつも二の門の外へ出され、本人が枡形の内にいると、外へ出ては本曲輪の側から枡形の北の塀越しに本人へ寄り、口の手前で行き来して重なった。
  //   目当ても枡形の内なら、そのまま目当てへ。本曲輪の側から枡形の内の目当てへは、破れた二の門の口をくぐらせる（swOutWay の本曲輪の内と同じ回り方）。?k1225sw26=0 で前
  if (K1225SW26 && final && Number.isFinite(final.x) && inMasu(final.x, final.z)) {
    if (inMasu(x, z)) return final;
    if (inHon(x, z) && !F.gate2.alive) {
      if (x > GATE2.x - 0.5 && x < GATE2.x + 7 && Math.abs(z - GATE2.z) < GATE2.w / 2 + 1) return { x: GATE2.x - 3, z: GATE2.z };
      if (x < -(MASU.hw - 0.5) && z > MASU.zN - 2.5) return { x: -(MASU.hw + 4), z: MASU.zN - 5 };
      if (x < MASU.hw + 2 && z <= MASU.zN - 1) return { x: MASU.hw + 4, z: MASU.zN - 4 };
      return { x: GATE2.x + 5, z: GATE2.z };
    }
  }
  // 12/25 17時半 クラウド suwahara の持ち主（act bot --mobile 1606 足軽「塀に塞がれ:大久保組@−11,−37」三百秒）：本曲輪の内の者が城の外（空堀より南）の目当てへ向かうと、
  //   inHon の枝は目当てへ真っすぐ返し、本曲輪の南の塀に押し付いた。目当てが城の外で門が破れていれば、本曲輪 → 二の門 → 枡形 → 一の門 → 馬出の脇口と逆にくぐらせる（逆寄せの新手の swWaveRoute と同じ swOutWay の回り方。城の外の者も目当てが城の外なら同じ）。?k1225sw33=0 で前
  if (K1225SW33 && final && Number.isFinite(final.x) && final.z > HON.z1 - 0.3 && !inMasu(final.x, final.z) && !inHon(final.x, final.z)) {
    const inC = inMasu(x, z) || inHon(x, z);
    if (!inC || !F.gate.alive && (inMasu(x, z) || !F.gate2.alive)) { const q = swOutWay(x, z, final); return q || final; }
  }
  if (inMasu(x, z)) return F.gate2.alive ? F.gate2 : K1219SW6 && x < GATE2.x - 1 && Math.abs(z - GATE2.z) > GATE2.w / 2 - 1 ? { x: GATE2.x - 2, z: GATE2.z } : K1223SW4 && x < GATE2.x + 1.5 && Math.abs(z - GATE2.z) > GATE2.w / 2 - 1 ? { x: Math.min(x, GATE2.x + 0.5), z: GATE2.z } : { x: GATE2.x + 5, z: GATE2.z };
  if (inHon(x, z)) {
    // 枡形の脇にいるときは、枡形の角を回ってから目当てへ
    if (Math.abs(x) >= MASU.hw - 0.5 && z > MASU.zN - 2.5 && Math.abs(final.x) < MASU.hw + 3) return { x: Math.sign(x) * (MASU.hw + 4), z: MASU.zN - 5 };
    return final;
  }
  // 土橋：一の門へ。破れていれば枡形へ
  // 12/05 15:05 クラウド suwahara の持ち主：破れた一の門へ土橋の端 (3〜6,-28〜-33) から斜めに入ると門の脇の塀の角に掛かり、
  //   浄閑へ向かう囲みの組が五十秒余り止まった（描かずの試し・act bot「塀に塞がれ:大久保組@4,-33」）。門の幅の外なら先に門の真ん中の前へ寄る
  // 12/25 09時50分 クラウド suwahara の持ち主（act bot --mobile 0929 足軽 366秒「敵が遠く歩けず:大久保組@5,−32」）：空堀の北の岸と塀の間の犬走りの土橋の脇（|x|≥5）にいると、
  //   下の馬出の脇の筋に落ちて (±3,−24) へ空堀を渡り返した。犬走りから城の内へ向かう時は、犬走りを門の前へ回す（K1225SW25・?k1225sw25=0 で前）
  if (K1225SW25 && Math.abs(x) >= 5 && Math.abs(x) < 36 && z > HON.z1 - 0.2 && z < MOAT.z - MOAT.hw + 0.8 && final && final.z < MOAT.z - MOAT.hw + 0.8) return { x: (Math.sign(x) || 1) * 2, z: HON.z1 + 1 };
  // 01/02 05時 クラウド suwahara の持ち主（K0102SW2・act bot 0355 足軽「塀に塞がれ:大久保組@3〜4,−30〜−31」・描かずの探り _sw_ord_probe 足軽 480〜740秒：
  //   大久保組の残り一人が (4〜5,−25〜−30) で高さ 7.4 と 2.5 を行き来し続けた）：土橋の上の平らな所は |x| 二m まで（_sw_bridge_probe：x 三で 5.7・四で 3.8・五で 2.0＝底）。
  //   ここでは |x|<5 を土橋と見て (0,−33) へ斜めに向け、土橋の脇の法面を登れず底へ滑り、南の岸へ上がってはまた斜めに落ちた。
  //   法面の底（|x| 三・五〜五）にいれば K1227SW3 と同じ南の岸 (±三・五,−22.9) へ上げ、土橋の南の口で真ん中から外れていれば先に口の真ん中 (0,−24.5) へ寄せる（そこから馬出の道で真っすぐ渡る）。?k0102sw2=0 で前
  if (K0102SW2 && Math.abs(x) >= 3.5 && Math.abs(x) < 5 && z > MOAT.z - 2 && z < MOAT.z + 2.5) return { x: (Math.sign(x) || 1) * 3.5, z: MOAT.z + MOAT.hw + 2.5 };
  if (K0102SW2 && Math.abs(x) > 2.2 && Math.abs(x) < 5 && z >= MOAT.z + 2.5 && z < MOAT.z + MOAT.hw + 0.5 && final && final.z < z) return { x: 0, z: MOAT.z + MOAT.hw + 0.9 };
  if (Math.abs(x) < 5 && z < MOAT.z + MOAT.hw + 0.5 && z > HON.z1 - 1) return F.gate.alive ? F.gate : Math.abs(x) > GATE.w / 2 - 1 && z > HON.z1 + 0.3 ? { x: 0, z: HON.z1 + 1 } : { x: 0, z: HON.z1 - 6 };
  // 12/20 02時 クラウド suwahara の持ち主（描かずの探り：大久保組の残り一人が本曲輪の段 306〜400秒、空堀の底 (15〜20,−26〜−32) から馬出の脇口 (3,−24) へ
  //   真っすぐ向かい、畝と乱杭の底で百秒近く行き来した）：土橋より外の空堀の底にいる時は、先に南の岸へ上がる（遊び手の bot と同じ道）。?k1220sw2=0 で前
  // 12/27 04時 クラウド suwahara の持ち主（12/27 02:58 の残り・描かずの探り _sw_okubo_probe 門の段 180〜204秒：大久保組の者が土橋の東の空堀の底 (6〜10,−28〜−30) へ押し出され、
  //   上の岸の点 (14,−22.9) へ向かって底の乱杭〔|x| 七m から一・五五m おき〕の間を東へ抜け、岸へ上がってから馬出の内を回って土橋へ戻るまで二十秒余り底にいた）：
  //   土橋の脇（乱杭の並びより内・|x| 八・五m まで）の底にいる時は、乱杭の無い土橋の際の南の岸 (±三・五,−22.9)〔馬出の柵の開いた北の口〕へ上げ、馬出の内 → 土橋と戻す。
  //   （土橋の横の法面を真横に上がらせる形は描かずの試しで法面の際 (−5,−29〜−32) を上り下りして止まったので取らない）?k1227sw3=0 で前
  if (K1227SW3 && inMoatBed(x, z) && Math.abs(x) < 8.5) return { x: (Math.sign(x) || 1) * 3.5, z: MOAT.z + MOAT.hw + 2.5 };
  if (K1220SW2 && inMoatBed(x, z)) return { x: Math.abs(x) > 12 ? x : (Math.sign(x) || 1) * 14, z: MOAT.z + MOAT.hw + 2.5 };
  // 脇の口から土橋へ斜めに向かうと、橋の外の堀へ入り、馬出へ戻る道と往復してしまう。
  // 先に馬出の北側で橋の中央へ寄せ、それから堀を渡る。
  if (inUma(x, z)) return Math.abs(x) > 2 ? { x: 0, z: -24 } : { x: 0, z: MOAT.z + 1 };
  const s = Math.sign(x) || 1;
  // 馬出の脇（北の半分）：口の外 → 口をくぐって中へ
  if (z < UMA.z + 1) {
    // 行き先の手前1.6mで兵が落ち着く前に、柵の北の脇口へ道順を切り替える。
    if (Math.abs(x) > UMA.r - 0.5 && z > -22) return { x: s * Math.max(Math.abs(x), 12.5), z: -24 };
    return { x: s * 3, z: -24 };
  }
  // 12/24 06時 クラウド suwahara の持ち主（act bot --mobile 0625 足軽 breach 97〜540秒〔失〕・二の門 98% のまま日暮れ／0615-2 信長で出陣 門の段 277秒）：
  //   門破りの後続（F.ramWaves）は共通の spawn_hide が布陣の表の家康の本陣の所 (0,162) に出し、幕の内から北の布 (z 157) へ、幕の裏から南の布の脇 (z 171) へ
  //   真っすぐ押し付いて百秒余り動かず（描かずの探り prototype/tools/_sw_ram_probe.mjs：速さ3〜4 のまま (3,157)・(6,171) に留まる）、門へ一人も届かなかった。
  //   幕（x ±8・z 156〜168・南の口 |x|<3.4）の裏に柵（z 170.5・口 |x|<4）、東に斜めの柵と小物がある（描かずで SOLIDS を数えた）。
  //   幕の内と幕と柵の間なら南の口へ、幕の裏（z 170 より奥）なら西の外 (−16) へ回し、幕の東西の脇なら外 (±16) へ出してから道すじへ。?k1224sw10=0 で前
  if (K1224SW10) {
    const H = SWB.fw(0, 128), hx = x - H.x, hz = z - H.z;
    if (Math.abs(hx) < 15 && hz > -7 && hz < 40) {
      if ((Math.abs(hx) < 8.4 && hz > -6.4 && hz < 6.4) || (Math.abs(hx) < 9.6 && hz >= 6.4 && hz < 8.3)) return { x: H.x + Math.max(-2, Math.min(2, hx)), z: H.z + 10.5 };
      if (hz >= 8.3) return { x: H.x - 16, z: Math.max(z, H.z + 15) };
      return { x: H.x + (Math.sign(hx) || 1) * 16, z };
    }
  }
  // 馬出の前に張り付いていたら、弧に沿って脇へ回る
  // 12/27 02時半 クラウド suwahara の持ち主（act bot --mobile 0220 と描かずの探り _sw_okubo_probe 123〜208秒：大久保組の一人が三日月堀の西の端 (−4〜−12,−9〜−14) で
  //   八十五秒うろついた）：馬出の前の中継ぎ点 (±14,−12) は三日月堀の底（馬出から十五・六m・弧の内）にあり、内の土手から底へ下りては次の点 (±17,−23) へ急な法面を上がれず戻った。
  //   馬出の前（十三・五m 内）にいる時は、堀の内の縁（馬出から十二m・逆茂木の並び〔十一m〕の外で法面の際）を弧に沿って堀の端の外まで回す（一歩〇・六の角ずつ）。?k1227sw2=0 で前
  if (K1227SW2) {
    const dr = Math.hypot(x - UMA.x, z - UMA.z), aa = Math.abs(Math.atan2(x - UMA.x, z - UMA.z));
    if (dr < 13.5 && aa < MIKA.span + 0.3) { const a2 = Math.min(MIKA.span + 0.4, aa + 0.6); return { x: UMA.x + s * Math.sin(a2) * 12, z: UMA.z + Math.cos(a2) * 12 }; }
  }
  if (Math.hypot(x - UMA.x, z - UMA.z) < 13.5) return { x: s * 14, z: -12 };
  return { x: s * 17, z: -23 };
}
// 12/20 02時 クラウド suwahara の持ち主（act bot --mobile 0230 足軽「着いて待つ:大久保組@−12,−15×13」・描かずの探りで大久保組の残りが (−10,−11) に六十五秒立った）：
//   共通の assault は行き先を組の席ごとに一・一×√(席+1) m 散らすので、席の大きい兵は道すじの中継ぎ点（三日月堀の際の (−14,−12) など）の四m 余り手前で「着いた」となり、
//   中継ぎ点を踏まないので次の点へ進まなかった。散らしの輪の内に入ったら、中継ぎ点の先の点を行き先にする（最後の目当てと門は前のまま）。?k1220sw2=0 で前
function routeU(rt, u, final) {
  let q = route(rt, u.pos.x, u.pos.z, final);
  // 12/23 09:50 クラウド suwahara の持ち主（act bot --mobile 0938 足軽 storm 221〜336秒「着いて待つ:大久保組@13〜17,−27」二分立つ）：共通の assault は行き先を
  //   席ごとに一・一×√(席+1) m 散らすので、岸へ上がる点 (x,−22.9) の北へ散った席の者は散らした先がまだ空堀の底 (z −27) で「着いた」となり、底から出なかった。
  //   空堀の底にいる時は、岸の点を散らしの輪の分だけ南へ置き、どの席でも散らした先が岸の上に来るようにする。?k1223sw7=0 で前
  if (K1223SW7 && K1220SW2 && q && !q.isStruct && inMoatBed(u.pos.x, u.pos.z) && Math.abs(q.z - (MOAT.z + MOAT.hw + 2.5)) < 0.01) return { x: q.x, z: q.z + Math.min(4.5, 1.1 * Math.sqrt(Math.max(0, u.slot | 0) + 1)) };
  if (!K1220SW2 || inMoatBed(u.pos.x, u.pos.z)) return q;   // 空堀の底から岸へ上がる点は踏ませる（先の点へ飛ばすと底を横切る）
  const tol = K1223SW8 ? Math.min(2.6, 1.1 * Math.sqrt(Math.max(0, u.slot | 0) + 1) + 0.8) : 1.1 * Math.sqrt(Math.max(0, u.slot | 0) + 1) + 0.8;   // 中継ぎ点を踏ませる時（下）は、手前一・六m の落ち着きの分だけ
  for (let k = 0; k < 3 && q && !q.isStruct && q !== final && q.x != null && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < tol; k++) {
    const q2 = route(rt, q.x, q.z, final);
    if (!q2 || q2.isStruct || (Math.abs(q2.x - q.x) < 0.01 && Math.abs(q2.z - q.z) < 0.01)) break;
    q = q2;
  }
  // 12/23 11時 クラウド suwahara の持ち主（act bot --mobile 1012 足軽「先手・左」が breach〜storm 百二十秒 馬出の内 (−5,−16) で「着いて待つ／行き先無し」）：
  //   共通の assault の散らし（一・一×√(席+1)m）は新手を足すたびに大きくなる席で十m 近くになり、半径九・五m の馬出の内の中継ぎ点 (0,−24) を散らすと的外れになった。
  //   最後の目当てでない中継ぎ点は、散らしの分を先に引いておき、どの席でも中継ぎ点そのものを踏ませる（最後の目当ては前のまま散らす）。?k1223sw8=0 で前
  if (K1223SW8 && q && !q.isStruct && q !== final && Number.isFinite(q.x)) {
    const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m);
    if (r > 2) return { x: q.x - Math.sin(a) * r, z: q.z - Math.cos(a) * r };
  }
  return q;
}
// 12/20 02時 クラウド suwahara の持ち主（act bot --mobile 0242 足軽 221秒 storm「隊が一点に重なって止まる（大久保の槍組・11人・(6,157)）」★★・12/20 00:11 の (−7,157) も同じ）：
//   門の段の初めに本人が家康の本陣（後ろ百八十m）へ下がっていると、槍組は本人の所＝本陣の陣幕の内に湧き、本曲輪の段も幕の内で重なって止まった。
//   本人が一の門から七十m より遠い間は、槍組の持ち場を寄せの前 (本人の x を ±15 に・z 24) に置き、そこで本人を待つ（近ければ前のまま本人の横）。?k1220sw2=0 で前
function escortAt(rt, dz) {
  const P = rt.player.u.pos;
  if (!K1220SW2 || Math.hypot(P.x - GATE.x, P.z - GATE.z) < 70) return { x: P.x, z: P.z + dz };
  return { x: Math.max(-15, Math.min(15, P.x)), z: 24 + dz };
}
// いま破っている門（一の門 → 二の門）と、その残りの割合
const curGate = (F) => (F.gate.alive ? F.gate : F.gate2);
const gatePct = (F) => { const g = curGate(F); return Math.round(Math.max(0, g.hp) / g.maxHp * 100); };
const gateName = (F) => (F.gate.alive ? '一の門' : '二の門（櫓門）');
// 門の前で立つ所（門の外向きへ少し離れる）
const gateFront = (g, d = 1.8) => ({ x: (g.seg[0] + g.seg[2]) / 2 + g.nx * d, z: (g.seg[1] + g.seg[3]) / 2 + g.nz * d });
const ramCount = (F) => F.rams.reduce((a, g) => a + g.count, 0);
const gone = (g) => !g || g.count === 0 || g.routed;
// 11/18 クラウド：本曲輪の城兵の道すじ。枡形と土橋の側の敵へは、まっすぐ寄ると枡形の北の塀 (0〜4,-46) に詰まって重なるので、二の門の外 → 二の門の内 と回る
// 11/18 17:00 クラウド：蔵二つ（16:02 に当たりを足した solidRect）の角に、本曲輪の奥の城兵が南の寄せ手へ真っすぐ向かって掛かり、(15,-60) で隊速0のまま二十秒止まった（act bot 2回）。
//   行く筋が蔵に掛かる時は、蔵の角の外を回る
const KURA = [[18, -57, 3.15 + 0.9, 2.4 + 0.9], [20, -68, 2.15 + 0.9, 2.65 + 0.9]];
// 12/23 14時 クラウド suwahara の持ち主（act bot --mobile 1430 足軽 447秒★「行き先があるのに20秒動かない」取って返す新手の騎馬 @−21,−79 → 本人 (11,−51)）：
//   本曲輪の奥の角 (−22,−80) から湧いた新手は、本人へ真っすぐ向かう筋が館（当たり 14.6×8.6m・(−12,−64)）に掛かり、館の北の壁に押し付いて止まった。
//   館も蔵と同じく角の外を回す（本曲輪の城兵の道すじ honWay も同じ表を使う）。?k1223sw9=0 で前
if (K1223SW9) KURA.push([-12, -64, 7.3 + 0.9, 4.3 + 0.9]);
function kuraWay(x, z, q) {
  if (!q) return q;
  for (const [cx, cz, hx, hz] of KURA) {
    let hit = false;
    for (let k = 1; k < 12 && !hit; k++) { const t = k / 12, sx = x + (q.x - x) * t, sz = z + (q.z - z) * t; hit = Math.abs(sx - cx) < hx && Math.abs(sz - cz) < hz; }
    if (!hit) continue;
    // 角の際（広げた囲いの内）にいる時は、まず目当てに近い側の横へ出る
    // 11/19 03:05 クラウド：蔵の南の壁の際 (15,-60) から目当ての側（東）へ横に出ようとして壁を擦り、隊速0で二十秒立った（act bot 2回）。浅く入った辺から真っすぐ外へ出る
    if (Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) {
      if (hz - Math.abs(z - cz) < hx - Math.abs(x - cx)) return { x, z: cz + (Math.sign(z - cz) || 1) * (hz + 0.6) };
      const ex = Math.sign(q.x - cx) || -1; return { x: cx + ex * (hx + 0.6), z };
    }
    let best = null, bd = 1e9, near = null, bestPen = false;
    // 11/19 02:00 クラウド：角に着いた後、角から目当てへの筋がまた広げた囲いの際を掠めると、同じ角を選び直して目当てへ真っすぐ向かい、蔵に掛かって隊速0で二十秒立った（act bot 信長で出陣 235秒 (10,-65)→(22,-57)）。
    //   着いた角（一m 余り内）と、そこへの筋が蔵に掛かる角は選ばず、次の角へ回る
    const cross = (ax, az, bx, bz) => { for (let k = 1; k < 12; k++) { const t = k / 12, sx = ax + (bx - ax) * t, sz = az + (bz - az) * t; if (Math.abs(sx - cx) < hx - 0.05 && Math.abs(sz - cz) < hz - 0.05) return true; } return false; };
    for (const [ex, ez] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const c = { x: cx + ex * (hx + 0.6), z: cz + ez * (hz + 0.6) }, d = Math.hypot(c.x - x, c.z - z) + Math.hypot(q.x - c.x, q.z - c.z);
      if (Math.hypot(c.x - x, c.z - z) < 1.2) { near = { x: c.x + ex * 0.6, z: c.z + ez * 0.6 }; continue; }
      if (cross(x, z, c.x, c.z)) continue;
      // 01/02 15時 クラウド suwahara の持ち主（K0102SW10・描かずの探り _sw_dmg_probe 700〜740秒：本人が館の北東の角の一・二m 南 (−3.2,−59.4) で四十秒立ち、
      //   館を挟んだ浄閑 (−26,−77) へ向かう moveWay の返りが北東の角 (−3.2,−58.2)〔着いた角の一・二m の外〕と南東の角 (−3.2,−69.8)〔内〕を行き来した）：
      //   北東の角から目当てへの二本目の筋は館を跨ぐ行き止まりなのに、一本目だけ見て近い方に選んでいた。二本目が跨ぐ角は囲いの半周分を足して比べる。
      //   着いた角の一・二m の内で、次の角への筋も館の際を掠める時（角の手前で止まった時）は、次の角を選べるまで着いた角の外へ出し切る。?k0102sw10=0 で前
      const pen = K0102SW10 && cross(c.x, c.z, q.x, q.z), d2 = pen ? d + hx + hz : d;
      if (d2 < bd) { bd = d2; best = c; bestPen = pen; }
    }
    if (K0102SW10 && near && (!best || bestPen)) return near;
    return best || q;
  }
  return q;
}
function honWay(rt, u) { const q = honWay0(rt, u); return q && !q.isStruct ? unjam(rt, u, kuraWay(u.pos.x, u.pos.z, q)) : q; }
// 11/18 23:45 クラウド：本曲輪の奥の城兵が (10〜11,-64〜-65) で行き先 (14,-50) へ向かうまま隊速0で二十秒立った（act bot 225秒・俵や仲間の背に詰まる）。
//   六秒で一m も進めない時は、四秒だけ行く筋の横へ四m 外して詰まりをほどく
function unjam(rt, u, q) {
  if (!q) return q;
  const s = u._uj ??= { t: rt.t, x: u.pos.x, z: u.pos.z, until: 0, ox: 0, oz: 0 };
  if (rt.t < s.until) return { x: u.pos.x + s.ox, z: u.pos.z + s.oz };
  const far = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 3;
  if (!far || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { s.t = rt.t; s.x = u.pos.x; s.z = u.pos.z; return q; }
  if (rt.t - s.t < 6) return q;
  const dx = q.x - u.pos.x, dz = q.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
  let sd = Math.random() < 0.5 ? -1 : 1;
  // 11/19 03:05 クラウド：横へ外す先が蔵の中だと、蔵へ押し付けて止まり続けた（(15,-60)→(19,-57)）。蔵の中なら逆の横へ
  const inKura = (ox, oz) => KURA.some(([cx, cz, hx, hz]) => Math.abs(u.pos.x + ox - cx) < hx && Math.abs(u.pos.z + oz - cz) < hz);
  if (inKura((-dz / L * sd + dx / L * 0.5) * 4, (dx / L * sd + dz / L * 0.5) * 4)) sd = -sd;
  s.ox = (-dz / L * sd + dx / L * 0.5) * 4; s.oz = (dx / L * sd + dz / L * 0.5) * 4; s.until = rt.t + 4; s.t = rt.t + 4; s.x = u.pos.x; s.z = u.pos.z;
  return { x: u.pos.x + s.ox, z: u.pos.z + s.oz };
}
function honWay0(rt, u) {
  const F = rt.flags;
  const foe = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.isStruct);
  const d = foe ? foe.pos : null;
  // 11/19 04:00 クラウド：近くに敵がいない間、皆が同じ一点（持ち場 (22,-42)）を目当てにして、二の門の東 (17,-40) に二十一組重なって止まった（act bot storm 261秒）。一人ずつ持ち場の周りへずらす
  // 11/19 08:30 クラウド：枡形の内にいる城兵が、持ち場の周り (18,-46) へ真っすぐ向かい、枡形の北東の塀の内の際 (6.4,-45.6) で十八秒止まった（08:03 の未①）。枡形の内・土橋の側からは二の門を通す
  if (!d) { const k = u._hwK ??= Math.random(), a = k * 40, rr = 1.5 + (k * 13 % 1) * 3.5, h = { x: F.hon.anchor.x + Math.cos(a) * rr, z: F.hon.anchor.z + Math.sin(a) * rr }; return u.pos.z > HON.z1 - 0.3 || inMasu(u.pos.x, u.pos.z) ? route(rt, u.pos.x, u.pos.z, h) : h; }
  // 11/18 クラウドし：本曲輪の城兵が堀を越えて馬出の前 (0,-11) まで追い、息を整えに下がった足軽の本人を背から囲んで倒した（act bot 276〜430秒・6戦で2回）。城兵は空堀より外の敵を追わず本曲輪へ戻る
  // 12/19 18時 クラウド suwahara の持ち主（act bot --mobile 1809 信長で出陣 storm 346秒「本曲輪の奥の城兵 十八人・重なり三十六組」(14,−39)）：空堀より外の敵の時は
  //   皆が持ち場の一点へ戻って重なった。近くに敵がいない時と同じく、一人ずつ持ち場の周りへずらす。?k1219sw11=0 で前
  if (d.z > MOAT.z - MOAT.hw) {
    let h = F.hon.anchor;
    if (K1219SW11) { const k = u._hwK ??= Math.random(), a = k * 40, rr = 1.5 + (k * 13 % 1) * 3.5; h = { x: F.hon.anchor.x + Math.cos(a) * rr, z: F.hon.anchor.z + Math.sin(a) * rr }; }
    return u.pos.z > HON.z1 - 0.3 || inMasu(u.pos.x, u.pos.z) ? route(rt, u.pos.x, u.pos.z, h) : h;
  }
  const uIn = inHon(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z);
  const dOut = inMasu(d.x, d.z) || d.z > HON.z1 - 0.3;
  // 11/29 クラウド suwahara の持ち主（K582）：本曲輪の内の城兵が、東西・北の塀の外の敵（横の囲み）を追って塀に押し付き、(29,-35)・(30,-48〜-76) に八人重なり止まった
  //   （携帯の act bot 信長で出陣 breach 121秒★★・描かずの試し）。塀の内から届かない敵は追わず、持ち場の周りで待つ
  if (uIn && !dOut && !inHon(d.x, d.z)) {
    const A = u.group?.anchor && inHon(u.group.anchor.x, u.group.anchor.z) ? u.group.anchor : F.hon.anchor, k = u._hwK ??= Math.random(), a = k * 40, rr = 1.5 + (k * 13 % 1) * 4.5;
    return { x: Math.max(HON.x0 + 3, Math.min(HON.x1 - 3, A.x + Math.cos(a) * rr)), z: A.z + Math.sin(a) * rr };
  }
  if (uIn && dOut) {
    if (F.gate2.alive) return F.hon.anchor;
    // 11/18 17:50 クラウド：皆が同じ一点（二の門の外）を目当てにして、(12,-44) に二十八組重なって止まった（act bot 信長で出陣 241秒）。
    //   一人ずつ門の幅の中で目当てをずらす（08:45 の枝 gate2spread と同じ形。あの時の倒れの元＝城兵が土橋の外へ出る事は、空堀より外を追わない形で main に入った）
    const k = u._hwK ??= Math.random();
    const oz = GATE2.z + (k - 0.5) * (GATE2.w - 1.2);
    const o = { x: GATE2.x + 3.5 + (k * 7 % 1) * 3, z: oz };
    // 11/18 23:40 クラウド：枡形の北や西から二の門の外へまっすぐ向かうと、枡形の北の塀の東の角 (7,-46) に掛かって重なり止まった（23:01 の未）。
    //   枡形の西にいる時は北西の角の外へ、北にいる時は北東の角の外へ回ってから門へ
    const px = u.pos.x, pz = u.pos.z, cz = MASU.zN - 3.5;
    if (px < MASU.hw + 2 && pz > MASU.zN - 2.5) return { x: px < 0 ? -(MASU.hw + 3.5) : MASU.hw + 3.5, z: cz };
    if (px < MASU.hw + 2 && pz > cz - 4) return { x: MASU.hw + 3.5, z: cz };
    // 12/24 21時 クラウド suwahara の持ち主（act bot --mobile 2044 足軽 storm 451秒★★「本曲輪の奥の城兵 十四人・重なり十組・(15,−37)」）：門の外の目当てに着くと
    //   枡形の内 (5,oz) へ向かうが、二・二m を出た途端にまた門の外の目当てへ戻り、輪の上で行きつ戻りつ重なって止まった。着いたら六秒は内へ向かい続ける。?k1224sw19=0 で前
    if (K1224SW19 && u._g2In && rt.t - u._g2In < 6) return { x: GATE2.x - 3, z: oz };
    if (Math.hypot(u.pos.x - o.x, u.pos.z - o.z) > 2.2) return o;
    if (K1224SW19) u._g2In = rt.t;
    return { x: GATE2.x - 3, z: oz };
  }
  return d;
}

// 城方の物見（三日月堀の外の西の縁・二十人・一コマ二人ずつ）。立てた時は持ち場を守るだけ（寄せの下知で approach が掛からせる）
function swMono(rt, at) {
  const F = rt.flags;
  F.monoG = enemyGroup(rt, { faction: 'takeda', name: '城方の物見', anchor: at || { x: -14, z: 13 }, facing: 0.4, width: 10, aggro: 6, morale: 70, fixed: true, noRout: true, order: 'hold', fleeDir: { x: 0, z: -1 }, queue: () => {} },
    [{ type: 'samurai', n: 1 }, { type: 'gun', n: 3 }, { type: 'bow', n: 2 }, { type: 'ashigaru', n: 14 }]);
  F.monoG.dmgMult = 0.5;
  // 12/23 08時 クラウド suwahara の持ち主：K1270 の上限（既定 150）で物見は二十人のうち二人だけ出ていた（描かずの探り 17秒「城方の物見 2/20」）。寄せの段で本人が掛かる筋書きの組なので二十人出す。?k1223sw6=0 で前
  if (K1223SW6) F.monoG.capKeep = 20;
  F.monoG.defMultNpc = (typeof location !== 'undefined' && /[?&]k1219sw4=0/.test(location.search)) ? 0 : 2.6;   // 12/19 07:55：物見が立って八秒で討たれ尽くしたので、味方の兵の刃だけ和らげ二十秒ほど持たせる（本人の刃は前のまま）（?k1219sw4=0 で前）
  return F.monoG;
}

const suwahara = {
  // 12/19 05:55 UTC クラウド suwahara の持ち主（act bot 0326・0349 の★『兵が戦場の外に出た』門の段 102〜122秒 (15〜23,236〜241)）：描かずで 76〜81秒 大久保の槍組 二十人が (−8〜39,226〜244) に出ていた。
  //   本人の脇の持ち場へ組まれた組を端の後詰の群れ (−8,197) へ移す時、ずれを持ち場から測り、生まれた所との差（三十六m）だけ端の外へずれた。共通の spawn_hide.js の f11Edge（このコマに出た兵の真ん中から測る）を入れる（?f11edge=0 で前）
  f11Edge: true,
  // 12/23 08時：締めの逆寄せ（k780_jikan「取って返す新手」二十九人）が上限 150 で五〜十一人に削られ、本人の斬る相手が薄かった（描かずの探り 452〜482秒）。一波二十人までは削らない。?k1223sw6=0 で前
  k780CapKeep: K1223SW6 ? 20 : 0,
  goalSignVia: (rt, aim) => viaGoal(rt, aim, SW_VIA),
  resumeSteps: [[1, 'approach'], [2, 'sortie'], [3, function (rt) { this.breach(rt, false); }], [4, 'storm']],   // 戦の途中の保存（battle_checkpoint.js）：段の関数を順に流して段の始まりを作り直す
  spawn: { x: 4, z: EDGE.z + 18, heading: Math.PI },
  // K564（11/21 クラウド）：城の小物が升（32m）ごとに六つ未満で束にならず一つずつ描いていた（iPhone 見なし 251 回）。升を広げ三つから束ねる
  staticBatchCell: 64, staticBatchMinN: 3,
  quietArmyCalls: true,   // K358（検品 11/17）：守る戦・忍ぶ戦で備ひとつの崩れに「味方が追撃に移った」の字が浮いた
  depth: suwaDepth,   // 徳川の囲みと城兵に名と兵数（docs/fujin/suwahara.md）
  // 一太刀の最低被害は meleeGrace の後に掛かる。戦の倍率も指定し、侍の六割を二割四分まで抑える（11/11：馬出の出撃で109秒に討死）。
  playerTaken: 0.4,
  thinkFarHalf: 45,   // K564（11/29 クラウド suwahara の持ち主）：門の段（106〜133秒）の一コマの跳ね（携帯の見なし 28ms 超）を削る。本人から45m より遠い名の無い兵の判断を二コマに一度（比叡山・天王寺と同じ共通の手。近くの手ざわりと兵の数は同じ）
  // 刃の被害枠は命の四分の一まで、毎秒五分ずつ戻し、次の刃まで間を空ける。
  meleeGrace: { rate: 0.05, burst: 0.25, interval: 2.5 },
  world: {
    noFake: true,   // 11/18 K285（kaito「本物の兵しか映したらいけない」）：諏訪原だけ残っていた絵だけの兵（farHost の囲み九つ・backOf の後詰め）を作らない。映る兵は全員 戦の中の本物（描かずに数えて 0秒 4164・90秒 3152 人あった）
    // 近い主人公にも射撃停止の下知を守り、斉射後の支度の間を確保する。
    strictFireOrders: true,
    playerAtkMax: 2,   // K358：三人でも出撃と門の前で囲まれ、act bot が3回とも倒れた   // 11/10 クラウド：act の bot が一〜二分で足軽の槍を四方から浴びて倒れた。同時に打ち込むのを三人まで（共通は四人）
    seed: 75,
    time: 'day',
    // 12/19 06:05 UTC クラウド suwahara の持ち主（act bot 0528 の「前へ進もうとしても進めない」storm 315秒 (1,−43)・0539 の足軽の回 storm 218〜254秒に一の門の内 (−2,−34) で三十六秒立ち矢玉で倒れ）：
    //   本曲輪の段の行き先（浄閑・本曲輪の内）へ、本人の足の案内（hud_route の次の一歩・遊び手の goTo）はまっすぐ枡形の北の塀へ向いていた。
    //   本人だけ、枡形の内と土橋の上では城兵と同じ道すじ（route：一の門 → 枡形 → 二の門をくぐって東）を返す。兵の動き（army_move は本人を呼ばない）は変えない。?k1219sw=0 で前
    moveWay(army, u, want) {
      const rt = swRT;
      // 12/25 09時半 クラウド suwahara の持ち主（act bot --mobile 0922 足軽 673〜733秒「塀に塞がれ:大久保組@17〜23,−33」「敵の前で歩けず:大久保組@23,−33」）：
      //   大久保組の残りが空堀の北の岸と本曲輪の塀の間の犬走り（z −34〜−32.6・門の幅の外）に上がり、塀の内の相手へ真っすぐ向かって塀に押し付き一分止まった。
      //   犬走りにいて塀の内（枡形の外の本曲輪）へ向かう兵は、先に犬走りを門の前 (±2, z1+1) へ回す（門の前からは route の土橋の筋で門をくぐる）。?k1225sw25=0 で前
      if (K1225SW25 && rt && want && !u?.isPlayer && rt.flags?.gate && !rt.flags.gate.alive) {
        const x = u.pos.x, z = u.pos.z;
        if (Math.abs(x) >= 4 && Math.abs(x) < 36 && z > HON.z1 - 0.2 && z < MOAT.z - MOAT.hw + 0.8 && inHon(want.x, want.z)) return { x: (Math.sign(x) || 1) * 2, z: K1227SW1 && (u.mounted || u.horse) ? HON.z1 + 0.72 : HON.z1 + 1 };
      }
      // 12/26 16時半 クラウド suwahara の持ち主（act bot --mobile 1641 足軽 64秒 sortie★「行き先があるのに20秒動かない」馬出の出撃の騎馬 @−26,−34 行き先 (−20,−10)・間に塀・隊速0）：
      //   犬走り（空堀の北の岸と本曲輪の塀の間）に上がった兵が、空堀より南の行き先へ真っすぐ向かい、畝と乱杭の空堀の際で止まった。SW25 の逆向き：
      //   犬走りにいれば土橋の前 (±2, z1+1) へ回し、土橋の上なら馬出の内 (0,−23.5) へ渡す（swOutWay と同じ回り方・空堀の北にいる間だけ）。?k1226sw20=0 で前
      if (K1226SW20 && rt && want && !u?.isPlayer && want.z > MOAT.z + MOAT.hw + 0.5 && !inHon(want.x, want.z) && !inMasu(want.x, want.z)) {
        const x = u.pos.x, z = u.pos.z;
        if (z > HON.z1 - 0.2 && z < MOAT.z - MOAT.hw + 0.8) {
          if (Math.abs(x) >= 4 && Math.abs(x) < 36) return { x: (Math.sign(x) || 1) * 2, z: K1227SW1 && (u.mounted || u.horse) ? HON.z1 + 0.72 : HON.z1 + 1 };
          if (Math.abs(x) < 4) return { x: 0, z: -23.5 };
        }
      }
      if (!K1219SW || !rt || !u?.isPlayer || !want || !rt.flags?.gate || rt.flags.gate.alive || rt.flags.gate2?.alive) return want;
      // 12/25 06時 クラウド suwahara の持ち主（act bot --mobile 0512 信長で出陣 331秒★★「前へ進もうとしても進めない」(9,−42)）：破れた二の門の外の口（x 8〜11.5）の脇から
      //   枡形の内や城の外（門をくぐる行き先）へ斜めに向かうと口の柱（z −42.5・−37.5）に掛かり、枡形の北東の角の向こうへ向かうと枡形の東の塀に掛かった。
      //   口の真ん中の筋から外れていれば先に (GATE2.x+1.5, GATE2.z) へ寄せ、筋に乗ったら門をくぐらせる。角の向こうは城兵と同じ道すじ（route）で回す。?k1225sw22=0 で前
      if (K1225SW22) {
        const x = u.pos.x, z = u.pos.z, dz = z - GATE2.z;
        if (x > GATE2.x - 0.3 && x < GATE2.x + 3.5 && Math.abs(dz) < GATE2.w / 2 + 2) {
          const through = want.x < GATE2.x - 0.5 && (inMasu(want.x, want.z) || !inHon(want.x, want.z));
          if (through) return Math.abs(dz) > GATE2.w / 2 - 1.3 ? { x: GATE2.x + 1.5, z: GATE2.z } : { x: GATE2.x - 2.5, z: GATE2.z };
          // 01/02 10時 クラウド suwahara の持ち主（K0102SW7・描かずの場面の試し 09:46：本人が二の門の口の外 (8.2〜9.5,−40.8〜−42.1) で三十秒余り立った）：
          //   本曲輪の段の押し込み（bot の route(浄閑) → 枡形の角の外 (12,−51)）など、口の幅より北・南の本曲輪の行き先へ口の通りから斜めに向かうと、
          //   脇の台の当たり（solidRect 2.6×4：x 6〜10・z −45.2〜−42.6／−37.4〜−34.8）の角に掛かった。通りの内（台の東の面 x<GATE2.x+2.2）に居る間は、
          //   先に口の東の外 (GATE2.x+3, 口の幅の内の z) へ出してから向ける。兵（本人でない者）は変えない。?k0102sw7=0 で前
          if (K0102SW7 && !through && x < GATE2.x + 2.2 && Math.abs(dz) < GATE2.w / 2 && want.x > GATE2.x - 0.5 && Math.abs(want.z - GATE2.z) > GATE2.w / 2 && inHon(want.x, want.z) && !inMasu(want.x, want.z)) return { x: GATE2.x + 3, z: GATE2.z + Math.max(-(GATE2.w / 2 - 1), Math.min(GATE2.w / 2 - 1, dz)) };
        }
        if (inHon(x, z) && !inMasu(x, z) && x >= MASU.hw - 0.5 && x < MASU.hw + 4 && z > MASU.zN - 2.5 && z < GATE2.z && inHon(want.x, want.z) && !inMasu(want.x, want.z) && want.x < MASU.hw && want.z < MASU.zN) {
          const q = route(rt, x, z, want);
          if (q && Number.isFinite(q.x) && q !== want) return { x: q.x, z: q.z };
        }
      }
      // 01/02 09時 クラウド suwahara の持ち主（K0102SW6・act bot --mobile 0814 足軽 542秒 storm★★「前へ進めない」本人 (−9,−35)〔本曲輪の内・枡形の西の塀の外〕→ (1,−35)〔枡形の内〕）：
      //   行き先が枡形の内だと下の一行が行き先をそのまま返し、本人の足は枡形の西の塀へ真っすぐ向いて押し付いた。城兵と同じ道すじ（route の K1225SW26：
      //   枡形の北の角を回り、破れた二の門の口をくぐる）を返す。兵（本人でない者）は変えない。?k0102sw6=0 で前
      if (K0102SW6 && inMasu(want.x, want.z) && inHon(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z)) {
        const q = route(rt, u.pos.x, u.pos.z, want);
        if (q && Number.isFinite(q.x) && q !== want) return { x: q.x, z: q.z };
      }
      // 01/02 14時 クラウド suwahara の持ち主（K0102SW9・描かずの探り _sw_self_probe 465〜525秒・570〜620秒：本人が本曲輪の内 (−4,−74) から城の外の行き先 (−47.8,16.2)→(−20,−25) へ
      //   真っすぐ向かい、本曲輪の南の塀の内 (−8〜−26,−34.5) に押し付いて四十秒・二十秒立ち、命 100→86）：下の一行は城の外の行き先をそのまま返していた。
      //   城兵と同じ route（K1225SW33：二の門 → 枡形 → 一の門 → 馬出の脇口）を返す。兵（本人でない者）は変えない。?k0102sw9=0 で前
      if (K0102SW9 && !inHon(want.x, want.z) && !inMasu(want.x, want.z) && want.z > HON.z1 - 0.3 && inHon(u.pos.x, u.pos.z)) {   // 枡形の内からも（一の門の柱の際を斜めに掛けない）
        const q = route(rt, u.pos.x, u.pos.z, want);
        if (q && Number.isFinite(q.x) && q !== want) return inHon(q.x, q.z) && !inMasu(q.x, q.z) ? kuraWay(u.pos.x, u.pos.z, q) || q : { x: q.x, z: q.z };   // 本曲輪の内の寄り所へは館・蔵の角を回る（K0102SW8 と同じ）
      }
      if (!inHon(want.x, want.z) || inMasu(want.x, want.z)) return want;
      const x = u.pos.x, z = u.pos.z;
      // 01/02 12時 クラウド suwahara の持ち主（K0102SW8）：本曲輪の内から本曲輪の内の行き先へは真っすぐ返していたので、本人（bot も遊ぶ人の足の案内も）が館・蔵の当たりに押し付いて立った
      //   （描かずの探り _sw_self_probe 695〜705秒 (−0.3,−60)→浄閑 (−26,−88) が館 solidRect(−12,−64,14.6×8.6) を跨ぐ）。城兵と同じ kuraWay で角の外を回す。兵は変えない。?k0102sw8=0 で前
      if (!inMasu(x, z) && !(Math.abs(x) < 5 && z < MOAT.z + MOAT.hw + 0.5 && z > HON.z1 - 1)) return K0102SW8 && u?.isPlayer && inHon(x, z) ? kuraWay(x, z, want) || want : want;
      const q = route(rt, x, z, want);
      return q && Number.isFinite(q.x) && q !== want ? { x: q.x, z: q.z } : want;
    },
    ...SW_WORLD,   // 12/09 クラウドか K834：広げる時の地面の広さ・動ける端・格子の数（suwahara/wide.js）
    water: { x: SWB.wx(112), level: -12 },
    paths: [[[-6, 176], [-2, 130], [2, 90], [4, 62], [2, 30]].map(SWB.fp)],
    // 12/09 クラウドか K834：地形・色・木の式は広げる前の物差しのまま書き、広げた所（城の箱の外）は写し（SWB）で前の座標に戻して引く
    height: SWB.k > 1 ? (x, z) => height(SWB.ux(x), SWB.uz(z)) : height,
    tint(x, z, h, c) {
      x = SWB.ux(x); z = SWB.uz(z);
      // 堀と土塁、城の中は土が出ている
      const dr = Math.hypot(x - UMA.x, z - UMA.z);
      const earth = inHon(x, z) || dr < MIKA.r1 + (Math.abs(Math.atan2(x - UMA.x, z - UMA.z)) < MIKA.span ? 4 : 1.5) || (Math.abs(z - MOAT.z) < MOAT.hw + 1.5 && Math.abs(x) < 38) || (Math.abs(Math.abs(x) - 35) < 4 && z < MOAT.z && z > HON.z0 - 4);
      if (earth) {
        c.setRGB(c.r * 0.55 + 0.17, c.g * 0.5 + 0.13, c.b * 0.45 + 0.08);
        // 11/18 クラウド ⑥：写真で本曲輪の前の土の壁が一色に見えた → 削った法面だけ、高さで重なる地層（赤土・黄土・灰の砂礫）とまだらを出す
        const sl = Math.hypot(height(x + 0.6, z) - height(x - 0.6, z), height(x, z + 0.6) - height(x, z - 0.6)) / 1.2;
        const cut = smooth(0.35, 0.9, sl);
        if (cut > 0) {
          const hh = h + 0.35 * Math.sin(x * 0.21 + z * 0.17);
          const band = Math.sin(hh * 2.9), fine = Math.sin(hh * 9.7 + x * 0.05);
          const mott = 0.5 + 0.5 * Math.sin(x * 1.37 + Math.sin(z * 0.9) * 2) * Math.cos(z * 1.11 - x * 0.3);
          const k = cut * (0.85 + 0.15 * mott);
          const r = band > 0.35 ? 1.12 : band < -0.45 ? 0.82 : 1, g = band > 0.35 ? 0.98 : band < -0.45 ? 0.84 : 1, b = band > 0.35 ? 0.86 : band < -0.45 ? 0.88 : 1;
          const f = 1 + 0.05 * fine - 0.08 * (1 - mott);
          c.setRGB(c.r * (1 - k + k * r * f), c.g * (1 - k + k * g * f), c.b * (1 - k + k * b * f));
        }
      }
      // 堀の底は湿って黒ずむ（台地の高さより低い所）
      const low = 7 * smooth(58, 6, z) - h;
      if (earth && low > 1) { const k = Math.min(1, (low - 1) / 1.8); c.setRGB(c.r * (1 - 0.4 * k), c.g * (1 - 0.38 * k), c.b * (1 - 0.3 * k)); }
      if (true) {
        // 暗くするだけでは地面の草の割合が残る。掘った深さから底を選び、湿った褐色の裸地にする。
        // 三日月堀の端と土橋は、地形と同じ式で除く。法面の草は残す。
        const ang = Math.abs(Math.atan2(x - UMA.x, z - UMA.z));
        const crescent = trap(Math.abs(dr - (MIKA.r0 + MIKA.r1) / 2), (MIKA.r1 - MIKA.r0) / 2, 2.6)
          * clamp01((MIKA.span + .12 - ang) / .2);
        const front = trap(Math.abs(z - MOAT.z), MOAT.hw, 2.6) * smooth(39, 35, Math.abs(x)) * smooth(2.6, 5.2, Math.abs(x));
        const side = trap(Math.abs(Math.abs(x) - 35.5), 3.4, 2.4) * smooth(MOAT.z + 2, MOAT.z - 1, z) * smooth(HON.z0 - 6, HON.z0 - 2, z);
        const bare = smooth(.48, .9, Math.max(crescent, front, side));
        if (bare > 0) {
          const stain = .94 + .06 * Math.sin(x * .83 + Math.sin(z * .6)) * Math.cos(z * 1.17);
          c.setRGB(c.r * (1 - bare) + .30 * stain * bare,
            c.g * (1 - bare) + .245 * stain * bare, c.b * (1 - bare) + .175 * stain * bare);
        }
      }
      // 寄せ手の踏み荒らした坂
      if (Math.abs(x) < 40 && z > -2 && z < 60) c.setRGB(c.r * 0.85 + 0.05, c.g * 0.85 + 0.04, c.b * 0.8 + 0.02);
      // 崖の岩肌
      if (x > 78 || z < -110) c.setRGB(c.r * 0.7 + 0.1, c.g * 0.7 + 0.09, c.b * 0.7 + 0.08);
    },
    clear: (x, z) => (x = SWB.ux(x), z = SWB.uz(z), (Math.abs(x) < 68 && z > -96 && z < 96) || Math.hypot(x - 108, z - 118) < 34),   // 後は東の村
    trees: 320,
    tufts: 3800,
    treeDensity: (x, z) => (SWB.uz(z) < -100 || SWB.ux(x) < -80 ? 1 : 0.4),
    groves: [{ x: -110, z: -40, r: 16, n: 26 }, { x: -95, z: 70, r: 14, n: 20 }, { x: 40, z: -120, r: 14, n: 18 }].map((g) => ({ ...g, ...SWB.fw(g.x, g.z), r: g.r * SWB.k })),
  },

  setup(rt) {
    swRT = rt;
    const W = rt.world;
    const F = rt.flags;
    F.step = 0;
    if (rt.def) rt.def.arrowGroupMult = false;   // 12/12：逆寄せの間だけ立てる（k780Start）。前の回の残りを消す
    if (W?.def) W.def.arrowGroupMult = false;

    // ---- 城：本曲輪の土塀と枡形（team 1。プレイヤーの側からは壊せない）----
    const none = () => new THREE.Group();   // 形はあとで一つにまとめる
    const wallOpt = { team: 1, hp: 1e9, name: '塀', mesh: none, segLen: 5 };
    const G1 = GATE.w / 2, G2 = GATE2.w / 2;
    F.walls = [
      ...wallLine(rt, [[HON.x0, HON.z1], [GATE.x - G1, HON.z1]], wallOpt),
      ...wallLine(rt, [[GATE.x + G1, HON.z1], [HON.x1, HON.z1]], wallOpt),
      ...wallLine(rt, [[HON.x1, HON.z1], [HON.x1, HON.z0], [HON.x0, HON.z0], [HON.x0, HON.z1]], wallOpt),
      // 枡形：一の門をくぐると四角い囲い。二の門は東の辺にあり、右へ折れて通る
      ...wallLine(rt, [[-MASU.hw, HON.z1], [-MASU.hw, MASU.zN], [MASU.hw, MASU.zN], [MASU.hw, GATE2.z - G2]], wallOpt),
      ...wallLine(rt, [[MASU.hw, GATE2.z + G2], [MASU.hw, HON.z1]], wallOpt),
    ];
    F.gate = rt.army.addStruct({ seg: [GATE.x - G1, GATE.z, GATE.x + G1, GATE.z], nx: 0, nz: 1, hp: 1300, maxHp: 1300, armor: 0.2, team: 1, name: '一の門' });
    F.gate2 = rt.army.addStruct({ seg: [GATE2.x, GATE2.z - G2, GATE2.x, GATE2.z + G2], nx: -1, nz: 0, hp: 900, maxHp: 900, armor: 0.2, team: 1, name: '二の門' });
    F.gate.mesh = tobira(W, GATE.x, GATE.z, GATE.w - 0.1, 0); F.gate2.mesh = tobira(W, GATE2.x, GATE2.z, GATE2.w - 0.1, -Math.PI / 2);   // 閉じた扉（外は寄せ手の側）
    rt.scene.add(F.gate.mesh, F.gate2.mesh);
    // 丸馬出：半円の土塁の上に柵（脇に口が二つ。北は土橋へ抜ける）
    const arc = [];
    for (let i = 0; i <= 14; i++) {
      const a = -UMA.span + (2 * UMA.span * i) / 14;
      arc.push([UMA.x + Math.sin(a) * UMA.r, UMA.z + Math.cos(a) * UMA.r]);
    }
    F.uma = wallLine(rt, arc, { team: 1, hp: 1e9, name: '馬出の柵', segLen: 3, mesh: palisade });   // 区画ごとの形を作らせ、下で一つにまとめる（束にすると geometry が無い）
    const pal = F.uma.map((s) => s.mesh);
    const palM = new THREE.Mesh(mergeGeometries(pal.map((m) => m.geometry)), pal[0].material);
    palM.castShadow = true; palM.receiveShadow = true; palM.userData.camBlock = true;
    for (const s of F.uma) { rt.scene.remove(s.mesh); s.mesh = null; }
    rt.scene.add(palM);
    if (true) {
      // 半円の土塁の両法面。盛り土の高さ・脇の口は変えず、草と露出した土を共通材質で描く。
      const bank = makeSimpleBatch();
      for (let i = 0; i < arc.length - 1; i++) {
        const [ax, az] = arc[i], [bx, bz] = arc[i + 1];
        const a = -UMA.span + 2 * UMA.span * (i + .5) / 14;
        for (const s of [-1, 1]) dorui(W, [ax, az, bx, bz], Math.sin(a) * s, Math.cos(a) * s, { w: 2.5, surfaceOnly: true, batch: bank });
      }
      // 三日月堀の内岸・外岸。枯れ草から湿った土へ下り、平らな堀底は覆わない。
      // 堀の端で浅くなる区間と脇の出撃口は空ける。馬出の法面と同じ束にまとめる。
      const steps = 24, span = MIKA.span - .08;
      for (let i = 0; i < steps; i++) {
        const a = -span + 2 * span * i / steps, b = -span + 2 * span * (i + 1) / steps;
        const mid = (a + b) / 2;
        for (const [r, dir] of [[MIKA.r0, 1], [MIKA.r1, -1]]) {
          const seg = [UMA.x + Math.sin(a) * r, UMA.z + Math.cos(a) * r,
            UMA.x + Math.sin(b) * r, UMA.z + Math.cos(b) * r];
          dorui(W, seg, Math.sin(mid) * dir, Math.cos(mid) * dir, { w: 2.6, surfaceOnly: true, batch: bank });
        }
      }
      finalizeSimpleBatch(rt, bank);
      // 土橋の両脇に堀障子を残す。脇の出撃口と中央の通り道には置かない。
      for (const s of [-1, 1]) rt.scene.add(uneBori(W, s * 9, s * 29, MOAT.z - 1.2, MOAT.z + 1.2, { gap: 4, h: .65 }));
    }

    // 動かない城の形はまとめて数個の形にする（塀は十区画ずつ、門・櫓・館・蔵は一つずつ。カメラの当たりも軽く）
    const one = (fn) => { const pp = []; fn(pp); rt.scene.add(mesh(pp)); };
    // 塀の見た目：続いてまっすぐな区画を一本にまとめ、props.js の土塀で描く（土の城なので門の脇も土壁の台）
    const runs = [];
    for (const w of F.walls) {
      const r = runs[runs.length - 1], q = w.seg;
      if (r && Math.hypot(r[2] - q[0], r[3] - q[1]) < 0.01 && Math.abs(Math.atan2(r[3] - r[1], r[2] - r[0]) - Math.atan2(q[3] - q[1], q[2] - q[0])) < 0.01) { r[2] = q[2]; r[3] = q[3]; } else runs.push([...q]);
    }
    for (const r of runs) rt.scene.add(dobei(W, r, { ita: true }));
    rt.scene.add(kabukimon(W, GATE.x, GATE.z, GATE.w, 0, { doors: false }));
    // 12/30 史実の紙 docs/specs/shijitsu/suwahara.md（K1990-suwahara2）：天正三年の武田の城に櫓門の根拠は無い（復元の門は徳川の薬医門）。
    //   二の門を冠木門にし、櫓門の脇の台と同じ当たり（2.6×4）を残して、その上を土塀で塞ぐ（通れる幅・当たりは前と同じ・?k1230sm=0 で前）
    if (!K1230SM) rt.scene.add(yaguramon(W, GATE2.x, GATE2.z, GATE2.w, -Math.PI / 2, { doors: false, earth: true, inside: false, noKit: true, lift: GATE_LIFT > 0 }));
    else {
      // 冠木門と脇の土塀二区画は十二の形・材質四つ。材質ごとに一つへ束ね、描く回数を四にする（櫓門は三）。
      const g = new THREE.Group();
      g.add(kabukimon(W, GATE2.x, GATE2.z, GATE2.w, -Math.PI / 2, { doors: false }));
      for (const sd of [-1, 1]) {
        solidRect(GATE2.x, GATE2.z + sd * (GATE2.w / 2 + 1.4), 2.6, 4, -Math.PI / 2);
        g.add(dobei(W, [GATE2.x, GATE2.z + sd * GATE2.w / 2, GATE2.x, GATE2.z + sd * (GATE2.w / 2 + 2.8)], { ita: true }));
      }
      g.updateMatrixWorld(true);
      const byMat = new Map(); let ok = true;
      g.traverse((q) => { if (!q.isMesh) return; if (q.isInstancedMesh || Array.isArray(q.material)) ok = false; const L = byMat.get(q.material) || []; L.push(q.geometry.clone().applyMatrix4(q.matrixWorld)); byMat.set(q.material, L); });
      const out = new THREE.Group();
      if (ok) for (const [m, L] of byMat) { const mg = L.length > 1 ? mergeGeometries(L.map((x) => x.index ? x.toNonIndexed() : x)) : L[0]; if (!mg) { ok = false; break; } const me = new THREE.Mesh(mg, m); me.castShadow = me.receiveShadow = true; out.add(me); }
      rt.scene.add(ok ? out : g);
    }
    // 12/26 15時 クラウド suwahara の持ち主（K1225SW37・K1226SW13）：二の門の口 (9.5,−41) で、本人の後ろのカメラが櫓門の脇の台の面の〇・二m 手前 (7.6,11.7,−42.3) や
    //   渡櫓の床の上に入り、画の左四割が台の壁で黒く塞がった（見通しの線は本人の頭からカメラまでしか見ず、面をかすめるカメラは避けない）。
    //   本能寺の堂と同じく、脇の台二つと渡櫓の箱を五十cm 広げた箱の当たり（描かない・数だけ）を cameraBlockFraction に足し、カメラを本人の側へ寄せる。
    //   門の通り（z −42.15〜−37.85・床から三・二m）は空けたまま（頭が箱の内に居る時はその箱で止めない）。兵・遊び・描く形は同じ（?k1226sw13=0 で前）
    if (!/[?&]k1226sw13=0/.test(globalThis.location?.search || '')) {
      const gy = W.heightAt(GATE2.x, GATE2.z), hw = GATE2.w / 2, Lw = GATE2.w + 5.6, E = 0.5;   // 台の面から五十cm（近い面の抜きの幅）
      const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0 - E, y0, z0 - E), new THREE.Vector3(x1 + E, y1 + E, z1 + E));
      const boxes = [
        bx(GATE2.x - 2, gy - 3, GATE2.z - hw - 2.75, GATE2.x + 2, gy + 3.1 + GATE_LIFT * 1.3, GATE2.z - hw - 0.15),   // 北の脇の台（柱の際まで）
        bx(GATE2.x - 2, gy - 3, GATE2.z + hw + 0.15, GATE2.x + 2, gy + 3.1 + GATE_LIFT * 1.3, GATE2.z + hw + 2.75),   // 南の脇の台
        bx(GATE2.x - 2.1, gy + 3.7 + GATE_LIFT, GATE2.z - Lw / 2, GATE2.x + 2.1, gy + 7.4 + GATE_LIFT, GATE2.z + Lw / 2),   // 渡櫓（床から屋根まで）
      ];
      const prev = W.cameraBlockFraction, ray = new THREE.Ray(), dir = new THREE.Vector3(), hitP = new THREE.Vector3();
      W.cameraBlockFraction = function (from, to) {
        let nearest = prev ? prev.call(this, from, to) ?? null : null;
        if (Math.min(from.x, to.x) > GATE2.x + 3 || Math.max(from.x, to.x) < GATE2.x - 3 || Math.min(from.z, to.z) > GATE2.z + Lw / 2 + 1 || Math.max(from.z, to.z) < GATE2.z - Lw / 2 - 1) return nearest;
        const len = dir.copy(to).sub(from).length();
        if (len < 1e-4) return nearest;
        ray.set(from, dir.multiplyScalar(1 / len));
        for (const b of boxes) {
          if (b.containsPoint(from)) continue;   // 頭が箱の内（渡櫓の上など）なら、この箱では止めない
          const h = ray.intersectBox(b, hitP) ? from.distanceTo(hitP) / len : null;
          if (h !== null && h <= 1 && (nearest === null || h < nearest)) nearest = h;
        }
        return nearest;
      };
    }
    if (true) one((pp) => {
      // 土橋と同じ道幅・高さに木橋の床板と桁を重ねる。移動の当たりを追加しない。
      // 中央の桁で板を継ぎ、乾いた灰茶と濡れた木口を板ごとに描き分ける。
      // 頂点色だけで汚し、材質と描く回数は増やさない。
      const board = bridgeBoard(2.38, .16, .36), tone = new THREE.Color();
      for (let i = 0; i < 18; i++) {
        const z = MOAT.z - 3.5 + i * .4;
        for (const side of [-1, 1]) {
          const g = board.clone(), p = g.attributes.position, c = g.attributes.color;
          const shade = .86 + (Math.sin(i * 7.3 + side * 2.1) * .5 + .5) * .23;
          for (let k = 0; k < p.count; k++) {
            // 木口と板の側面は湿って暗く、踏み面は灰色に褪せる。
            tone.setRGB(c.getX(k), c.getY(k), c.getZ(k)).multiplyScalar(shade);
            if (p.getX(k) * side < 0) tone.multiplyScalar(.82);
            c.setXYZ(k, tone.r, tone.g, tone.b);
          }
          g.translate(side * 1.2, W.heightAt(0, z) + .1, z); pp.push(g);
        }
      }
      board.dispose();
      for (const x of [-2.15, 0, 2.15]) {
        const beam = new THREE.BoxGeometry(.24, .3, 7.5); beam.translate(x, W.heightAt(x, MOAT.z) - .15, MOAT.z); pp.push(paint(beam, 0x4f3d2a));
      }
      // 写真の木橋のように細い橋脚と二段の横木を付ける。床の外へ置き、通れる幅を保つ。
      const post = new THREE.BoxGeometry(.14, 1.05, .14);
      for (const x of [-2.34, 2.34]) {
        for (const z of [MOAT.z - 3.4, MOAT.z - 1.2, MOAT.z + 1.2, MOAT.z + 3.4]) {
          const deckY = W.heightAt(0, z) + .18;
          const g = post.clone(); g.translate(x, deckY + .5, z); pp.push(paint(g, 0x65543e));
        }
        for (const up of [.43, .9]) {
          const g = new THREE.BoxGeometry(.09, .1, 7.4), p = g.attributes.position;
          g.translate(x, 0, MOAT.z);
          for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + W.heightAt(0, p.getZ(k)) + .18 + up);
          g.computeVertexNormals(); pp.push(paint(g, 0x6e5b42));
        }
        for (const z of [MOAT.z - 1.8, MOAT.z + 1.8]) {
          const top = W.heightAt(0, z) - .05, foot = W.heightAt(x, z) - .25;
          if (top <= foot) continue;
          const g = new THREE.BoxGeometry(.22, top - foot, .22);
          g.translate(x, (top + foot) / 2, z); pp.push(paint(g, 0x493b2c));
        }
      }
      post.dispose();
    });
    for (const [x, z] of TOWERS) rt.scene.add(yagura(W, x, z));   // 隅の井楼櫓（上に弓・鉄砲）
    one((pp) => yakata(pp, W, -12, -64, 13, 7));
    one((pp) => { kura(pp, W, 18, -57, 6, 4.5); kura(pp, W, 20, -68, 5, 4, Math.PI / 2); });
    // 11/18 クラウド：館と蔵は形だけで、兵が壁を抜けて歩けた。縁側の大きさで当たりを置く（units.js collide が押し戻す）
    solidRect(-12, -64, 14.6, 8.6); solidRect(18, -57, 6.3, 4.8); solidRect(20, -68, 5.3, 4.3, Math.PI / 2);
    // 小さな物（逆茂木・乱杭・竹束）は一つにまとめ、カメラの当たりにはしない
    const P = [];
    // 逆茂木：馬出の柵の外と、空堀の外の縁
    for (let a = -1.55; a <= 1.56; a += 0.2) sakamogi(P, W, UMA.x + Math.sin(a) * 11, UMA.z + Math.cos(a) * 11, a);
    for (const s of [-1, 1]) for (let x = 17; x <= 33; x += 3.2) sakamogi(P, W, s * x, MOAT.z + MOAT.hw + 1.4, 0);
    // 乱杭：三日月堀と空堀の底
    for (let k = 0; k < 46; k++) {
      const a = -1.12 + (2.24 * k) / 45 + Math.sin(k * 7.1) * 0.03, r = (MIKA.r0 + MIKA.r1) / 2 + ((k * 5) % 3 - 1) * 1.3;
      rankui(P, W, UMA.x + Math.sin(a) * r, UMA.z + Math.cos(a) * r, k);
    }
    for (let k = 0; k < 36; k++) { const x = (k < 18 ? -1 : 1) * (7 + (k % 18) * 1.55); rankui(P, W, x, MOAT.z + ((k * 7) % 5 - 2) * 0.5, k + 50); }
    // 三日月堀の底の溜まり水（杭の足もとを濁った水が浸す）。弧の形の一枚で、高さは底に沿わせる
    {
      const mid = (MIKA.r0 + MIKA.r1) / 2, span = MIKA.span - 0.06;
      const wg = new THREE.RingGeometry(mid - 1.3, mid + 1.3, 40, 1, -span - Math.PI / 2, 2 * span);
      wg.rotateX(-Math.PI / 2);
      const pa = wg.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const lx = pa.getX(i), lz = pa.getZ(i), a = Math.atan2(lx, lz);
        pa.setY(i, W.heightAt(UMA.x + Math.sin(a) * mid, UMA.z + Math.cos(a) * mid) + 0.4);
        pa.setX(i, lx + UMA.x); pa.setZ(i, lz + UMA.z);
      }
      wg.computeVertexNormals();
      const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x3b4236, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.88 }));
      water.receiveShadow = true;
      rt.scene.add(water);
    }
    // 竹束：寄せ手が堀の手前に並べた盾
    for (let x = -26; x <= 26; x += 4.5) if (Math.abs(x) > 3) takeTaba(P, W, x + Math.sin(x) * 0.6, 10 + Math.cos(x * 0.7) * 1.2, Math.PI + Math.sin(x) * 0.12);
    const small = mesh(P);
    small.userData.camBlock = false;
    rt.scene.add(small);
    // 物見櫓と足軽小屋・兵糧の俵
    rt.scene.add(yagura(W, -22, -80), yagura(W, 22, -82));
    rt.scene.add(hut(W, -2, -78, 8, 4.5, 0));
    // 11/19 04:30 クラウド：俵が蔵の南の角の外（kuraWay が回る角 (13.4,-60.9)・(22.7,-60.9)）に掛かり、角へ向かう城兵が俵に押し付いて (15,-60) で隊速0の二十秒（03:10 の未①）。俵を一歩半南へ置き、角と蔵の壁の間を通れる幅（二m）にする
    rt.scene.add(tawara(W, 14, -62.5, 0.3, 6), tawara(W, 23, -62.5, -0.2, 4));
    // 武田の旗と幟
    for (const [x, z, k] of [[-22, -37, 'takeda'], [-14, -37, 'furin'], [14, -37, 'takeda'], [22, -37, 'furin'], [-5, -13, 'takeda'], [5, -13, 'takeda'],
      [-6, -44, 'takeda'], [6, -44, 'furin'], [-18, -59, 'furin'], [-6, -59, 'takeda'], [10, -74, 'takeda']]) rt.scene.add(nobori(W, x, z, k, 5.5));

    // ---- 寄せ手の陣：大久保の陣幕と、殿（家康）の本陣 ----
    { const p = SWB.fw(-30, 62); rt.scene.add(jinmaku(W, p.x, p.z, 14, 10, 5, K1224SW16 ? { gapNorth: 6 } : {})); }   // 12/09 K834：広げた戦場の所
    // 12/24 13時 クラウド suwahara の持ち主（act bot --mobile 1250 信長で出陣 storm 248〜540秒 討0〔失〕日暮れ：本人が大久保の陣幕の内 (−24〜−32,66〜74) で
    //   北の行き先 (−17,−23) へ向いたまま北の布 (z 65) に押し付いて三百秒動かず。門破りの組・大久保の後詰も (−25,66) に止まった）→ 天王寺 K074 と同じく北の布にも口を開ける。?k1224sw16=0 で前
    // 家康の本陣：見に行けば家康と旗本がいる（後ろの控えは下の DA(0, 152) の軽い兵）
    F.hqCamp = camp(rt, { ...SWB.fw(0, 128), facing: Math.PI, team: 0, faction: 'tokugawa', mon: 'tokugawa', armor: 0x24221f, general: { name: '徳川家康' }, guard: 15, reserve: 0, runTo: SWB.fw(-8, 60) });
    // 本陣と旗本は前線への寄せから外す。供回りだけが引き出され、陣幕の内で一点に詰まるのを防ぐ。
    for (const g of [F.hqCamp.general?.group, F.hqCamp.guard]) {
      if (!g) continue;
      g.stay = true;
      g.guard = true;
      g.noFrontline = true;
    }
    for (const [x, z, k, h] of [[-25, 56, 'okubo', 6], [-35, 56, 'okubo', 6], [-12, 117, 'onri', 7], [12, 117, 'tokugawa', 6.5], [-18, 44, 'tokugawa', 5], [16, 44, 'tokugawa', 5], [30, 40, 'katabami', 5]]) { const p = SWB.fw(x, z); rt.scene.add(nobori(W, p.x, p.z, k, h)); }
    // 遠景の村（東の茶畑の下の在所）
    KIT.farVillage(rt, SWB.wx(104), SWB.wz(118), { rot: Math.PI / 2, n: 5, fields: 6, seed: 14, autumn: true });

    // ---- 大軍：城を囲む徳川勢と、城に籠もる武田勢（軽い作り） ----
    const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => KIT.farHost(rt, SWB.wx(x), SWB.wz(z), w, d, count, facing, armor, flag, seed, kind);   // 12/09 K834：箱の外の囲みは広げた戦場の所へ（箱の内は前のまま）
    const TK = 0x24221f;
    F.mainDA = DA(0, 88, 70, 18, 320, Math.PI, TK, 'tokugawa', 81, 'mixed');
    // 11/18 22:45 クラウド：囲みの入れ物に敵味方が付いておらず、共通の手（depth_real.js）が「味方か敵か分からない」と九つとも本物にしなかった（描かずの数え why.team 9）。
    //   人数の札は味方 7,950 なのに、storm で本人が待つ土橋の手前 (0,18) の周りに味方が一人も映らなかった（写真の悪い所②）。大手の本隊だけ味方に付ける
    if (F.mainDA.army) F.mainDA.army.team = 0;
    DA(0, 152, 60, 16, 240, Math.PI, TK, 'onri', 82, 'spear');
    F.sideDA = [DA(-56, 34, 22, 30, 220, 2.44, TK, 'okubo', 83, 'spear'), DA(54, 32, 22, 30, 220, -2.44, TK, 'katabami', 84, 'spear')];
    DA(-64, -40, 16, 44, 220, Math.PI / 2, TK, 'tokugawa', 85, 'spear');
    DA(-52, -104, 30, 14, 160, 0.9, TK, 'tokugawa', 86, 'mixed');
    DA(58, -40, 12, 36, 150, -Math.PI / 2, TK, 'tokugawa', 87, 'spear');
    // 西の台地の果てに、高天神の方から来た武田の騎馬の塊が見える（軽い作り。kaito 0929）
    DA(-128, -64, 44, 22, 260, Math.PI / 2, 0x3a2622, 'takeda', 88, 'cavalry');
    DA(-136, -10, 30, 18, 180, Math.PI / 2, 0x8e1f16, 'akazonae', 89, 'cavalry');
    // 本曲輪の奥に詰める城兵
    // 11/18 K285：noFake では空の囲みを共通の手（depth_real.js）が本物の「遠くの備」に替える。本曲輪の奥詰めは崩れず退かない備になり、
    //   act bot が storm で本曲輪の城兵と挟まれ倒れた（受けた傷の二百余りが遠くの備から）。奥の城兵は本物の本曲輪の城兵（F.hon・F.hon2）が受け持つので、ここは兵の無い呼び口だけにする。
    F.garDA = rt.def.world?.noFake ? rt.world.emptyDistantArmy({ x: 0, z: -81, facing: 0, flag: 'takeda' }) : DA(0, -81, 44, 8, 140, 0, 0x3a2622, 'takeda', 88, 'spear');

    // ---- 味方 ----
    const n = RANKS[rt.G.rank].squad;
    if (n) {
      const bows = Math.round(n * (rt.G.bowRatio ?? 0.33));
      rt.makeSquad({ x: 4, z: EDGE.z + 23 }, Math.PI, [{ kind: 'spear', n: n - bows }, { kind: 'bow', n: bows }]);
    }
    const ok = allyGroup(rt, { faction: 'tokugawa', name: '大久保組', anchor: { x: -8, z: 28 }, facing: Math.PI, width: 8, aggro: 9, noRout: true },
      [{ type: 'samurai', n: 1, o: { name: '大久保忠世', invuln: true, horse: true } }, { type: 'ashigaru', n: 16 }]);
    F.okG = ok;   // 陣立ての表（suwahara/depth.js）が名と兵数を結ぶ
    F.okubo = ok.units[0];
    F.okuboG = ok;
    F.left = allyGroup(rt, { faction: 'tokugawa', name: '先手・左', anchor: { x: -24, z: 24 }, facing: Math.PI, width: 8, aggro: 8, noRout: true },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 4 }, { type: 'gun', n: 2 }]);
    F.right = allyGroup(rt, { faction: 'tokugawa', name: '先手・右', anchor: { x: 22, z: 24 }, facing: Math.PI, width: 8, aggro: 8, noRout: true },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 6 }]);
    F.ram = allyGroup(rt, { faction: 'tokugawa', name: '門破りの組', anchor: { x: -14, z: 26 }, facing: Math.PI, width: 5, aggro: 3, noRout: true, formation: 'column' },
      [{ type: 'samurai', n: 1, o: { name: '門破りの頭 本多作左' } }, { type: 'ashigaru', n: 14, o: { hat: 'jingasa_n' } }]);

    // ---- 城兵（武田） ----
    // 丸馬出の守り：柵の内から鉄砲・弓。出撃隊と違い、退く相手を追って持ち場を離れない。
    F.umaG = enemyGroup(rt, { faction: 'takeda', name: '馬出の守り', anchor: { x: 0, z: -14.5 }, facing: 0, width: 7, aggro: 5, noRout: true, stay: true, noAI: true, interiorHold: true },
      [{ type: 'samurai', n: 1 }, { type: 'gun', n: 3 }, { type: 'bow', n: 3 }, { type: 'ashigaru', n: 9 }]);
    // 枡形の奥の塀の内：弓と鉄砲（一の門を破って枡形に入った者を上から撃つ）
    // 11/17 act bot：持ち場を離れて二の門の裏 (9,-43) へ回り、閉じた門に六人が重なって止まった → 塀の内の持ち場で構えて射る（stay・interiorHold・hold）
    F.wallG = enemyGroup(rt, { faction: 'takeda', name: '大手の守り', anchor: { x: 0, z: MASU.zN - 5 }, facing: 0, width: 12, aggro: 0, noRout: true, stay: true, interiorHold: true, order: 'hold' },
      [{ type: 'gun', n: 2 }, { type: 'bow', n: 5 }]);
    // 櫓の上の射手（足を止め、櫓の床の高さに立たせる）
    F.towerU = [];
    TOWERS.forEach(([x, z], i) => {
      const g = enemyGroup(rt, { faction: 'takeda', name: '櫓', anchor: { x, z }, facing: 0, width: 2, spacing: 1.1, aggro: 0, noRout: true },
        [{ type: i ? 'gun' : 'bow', n: 2 }, { type: 'bow', n: 2 }]);
      g.units.forEach((u, k) => {
        u.pos.x = x + (k % 2 ? 0.55 : -0.55); u.pos.z = z + (k < 2 ? 0.55 : -0.55);
        u.speed = u.run = 0; u.tower = { x, z };
        // 11/18 17:45 クラウド：櫓の床に据える（共通の perch：足もとを止め、行き先を持たない）。据えずにいると櫓の弓に地の行き先 (-18,-45) が付き、
        //   隊速0のまま「行き先があるのに20秒動かない兵」と数えられた（act bot 信長で出陣 204秒 (-25,-39)）
        u.perch = { x: u.pos.x, y: rt.world.heightAt(x, z) + DECK() + 0.08, z: u.pos.z };
        F.towerU.push(u);
      });
    });
    // 城からの鉄砲・矢は、当たれば痛いが一発では倒れない強さに
    for (const g of [F.umaG, F.wallG, ...TOWERS.map((_, i) => F.towerU[i * 4].group)]) {
      g.dmgMult = 0.42;
      for (const u of g.units) {
        if (u.type === 'gun') u.dmg *= 0.38;
        // 門破りに入るまでの連続被弾で倒れたため、守備の弓も一矢の傷を抑える。
        if (u.type === 'bow') u.dmg *= 0.6;
        // 馬出の弓三人が短い間隔で射続けると、退いても次の矢を受け続ける。射直しの間を空ける。
        if (g === F.umaG && u.type === 'bow') u.cdBase = 6;
      }
    }
    // 本曲輪：城将・今福浄閑と城兵（門が破れるまでは奥に控え、塀越しの矢の届かない所にいる）
    // 門が閉じている間は共通の出撃判断に任せず、塀際への追撃・密集を防ぐ。
    F.hon = enemyGroup(rt, { faction: 'takeda', name: '本曲輪の城兵', anchor: { x: 2, z: -70 }, facing: 0, width: 9, aggro: 3, stay: true, noAI: true, interiorHold: true, fleeDir: { x: 0, z: -1 } },   // 11/18：下の奥の城兵と同じ（東の角から塀の外へ抜けて跳ね戻った）
      [{ type: 'busho', n: 1, o: { name: '今福浄閑' } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 22 }]);
    F.jokan = F.hon.units[0];
    // 12/19 13時 クラウド suwahara の持ち主：天王寺の関所で門の段の初めに百m 内の敵が 82→43 に減った根の一つ＝本曲輪の城兵が上限で眠らされ（real_focus の _wkSlept）、
    //   二の門が近づく 120〜130 秒まで数に入らなかった。城の奥に控える本物の城兵なので眠らせず、上限は遠い囲みの組から外させる。?k1219sw8=0 で前
    if (K1219SW8) F.hon.noSleepFar = true;
    // 名乗りと討ち取りは門が破れてから（塀越しに討たれないように）
    F.jokan.announced = true; F.jokan.invuln = true;
    // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：馬出 → 一の門 → 枡形の二の門 → 本曲輪。
    //   今の段の守りだけが打って出て、奥は持ち場で構えて待つ。段が長引けば使番が知らせる（11章）
    F.stages = siegeStages(rt, [
      { groups: [F.umaG], at: { x: 0, z: HON.z1 + 6 }, done: () => F.step >= 3, report: '馬出の守り、まだ崩れませぬ！', reportAfter: 80 },
      { gate: F.gate, groups: [F.wallG, ...TOWERS.map((_, i) => F.towerU[i * 4].group)], at: { x: 0, z: MASU.zN + 2 }, report: '一の門、まだ破れず！', reportAfter: 60 },
      { gate: F.gate2, groups: [], at: { x: 2, z: -60 }, report: '二の門、まだ破れず！　枡形で横矢を受けております！', reportAfter: 50 },
      { groups: [F.hon], at: { x: 2, z: -70 }, done: () => false },
    ], { runner: '使番' });
    // 11/29 クラウド suwahara の持ち主（K564・K582）：spike_probe（携帯の見なし・描かず）で 293秒 42ms＝徳川の使番（母衣の騎馬）の一騎目の作り 30ms（denrei.js makeReal）。
    //   読み込みの間に同じ見た目（徳川・騎馬・母衣 0xd8d0bc・指物なし）を八騎作って消す（一騎では二騎目の作りがまた30ms。八騎で直した後の 270〜315秒の跳ね0）
    try {
      const A = rt.army, g = A.addGroup({ team: 0, faction: 'tokugawa', name: '先の作り', order: 'hold', anchor: SWB.fw(0, 140), noAI: true });
      const made = A.spawn(g, [{ type: 'cavalry', n: 8, o: { ...SWB.fw(0, 140), flag: null, horo: 0xd8d0bc } }]) || [];
      for (const u of made) { u.group = null; u.name = null; A.despawn(u); }
      g.units.length = 0;
      const i = A.groups.indexOf(g); if (i >= 0) A.groups.splice(i, 1);
    } catch (e) { /* 先に作れなくても、その時に作る */ }
    // 12/12 17時 クラウド suwahara の持ち主（重さ・描かず iPhone 見なし・関数ごとの探り）：開戦の初めのコマに、布陣の表の軽い描き（fujin_light.js → world.addDistantArmy）が
    //   武田の寄せの幟の一枚絵（textures.js yoseFlagTexture・六枚の布をその場で仕上げる）を作り、信長で出陣の回 0秒の一コマが 170〜230ms 延びた。
    //   読み込みの間に同じ一枚絵を先に作る（絵・数・置き場は同じ）。?k1212swy=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212swy=0/.test(location.search))) try { yoseFlagTexture('takeda'); } catch (e) { /* 出る時に作る */ }
    // 12/12 14時 クラウド suwahara の持ち主（重さ・描かず iPhone 見なし）：上の作って消すだけの八騎は、携帯の形の置き場が読み込みの終わりに満ちて追い出され、169秒に号令の使番（徳川・母衣の騎馬）の一騎目をまた一コマで作り 23ms（denrei.js makeReal）。
    //   自分の側の使番を支度で二騎作り置く（denrei.js prewarmRunner・設楽原・戸次川・香椎と同じ）。?k1212swr=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212swr=0/.test(location.search))) try { prewarmRunner(rt, 0, 'tokugawa', 2); } catch (e) { /* 出る時に作る */ }
    // 12/12 15時 クラウド suwahara の持ち主：足軽の回の6秒に家 'oda' の使番（sendOrder の既定の家）が一騎、作り置きの徳川二騎に当たらず一コマで作られ 16〜29ms（描かずの探り・置き場 ["tokugawa","tokugawa"]）。
    //   家 'oda' の一騎も作り置く。?k1212swo=0 で前
    // 12/12 17:45 UTC クラウド suwahara の持ち主（addUnit の呼び手の探り）：信長で出陣の回は 60・68秒の二騎の後、80秒に三騎目の織田の使番を一コマで作った（23ms）。三騎に（?k1212sw3=0 で二騎）
    // 12/12 16時 クラウド suwahara の持ち主（同じ時に同じ直し・関数ごとの探り）：信長で出陣の回は 60秒・68秒に織田の使番が続けて出て、一騎では二騎目を一コマで作る（20ms）。信長で出陣の回は二騎
    if (!(typeof location !== 'undefined' && /[?&]k1212swo=0/.test(location.search))) try { prewarmRunner(rt, 0, 'oda', rt.G && rt.G.lord ? (/[?&]k1212sw3=0/.test(typeof location !== 'undefined' ? location.search : '') ? 2 : 3) : 1); } catch (e) { /* 出る時に作る */ }
    // 11/29 08:05 K564：馬出の出撃の騎馬（武田の騎馬の侍・騎馬武者）の一騎目の作りで 45.8秒に一コマ 59ms（updateSpawnJobs 21ms・setMounted）。使番と同じく読み込みの間に同じ並びを二組作って消す
    try {
      const A = rt.army;
      for (let k = 0; k < 2; k++) {
        const g = enemyGroup(rt, { faction: 'takeda', name: '先の作り', anchor: SWB.fw(0, 150), fixed: true, noAI: true, order: 'hold' },
          [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 2 }]);
        for (const u of [...g.units]) { u.group = null; u.name = null; A.despawn(u); }
        g.units.length = 0;
        const i = A.groups.indexOf(g); if (i >= 0) A.groups.splice(i, 1);
      }
    } catch (e) { /* 先に作れなくても、その時に作る */ }

    rt.setPhase('brief');
    rt.obj('main', '三日月堀を越え、城将今福浄閑を討て', 'main');   // K358（検品）：携帯の二行で「…城将今福…」と切れた
    rt.obj('loose', '組を散開させて堀へ寄せよ', 'side');
    rt.say('大久保忠世', `${nm(rt)}、あれが諏訪原の城じゃ。大井川を見下ろす台地の端に建っておる`, 4.5);
    rt.say('大久保忠世', '正面は丸馬出、まわりは三日月堀じゃ。横から打って出るぞ', 5.5);
    rt.say('大久保忠世', 'その方の組は先手じゃ。堀の際まで寄せ、門破りの者どもを大手門へ通す', 4.5);
    rt.say('大久保忠世', '左右の口から出る敵を撃て。押し返した隙に門へ寄せよ', 5);
    // 12/19 10時 クラウド suwahara の持ち主（天王寺の関所 ✕ 点52〜59・前後とも同じ＝揺れでなく、段0（下知の前の二十五秒）に本人の百m 内の敵0・few 1.0）：
    //   城方の物見を下知の前から三日月堀の外の西の縁に立たせておく（持ち場を守るだけ・aggro 6）。寄せの下知で掛かってくる。?k1219sw7=0 で前（下知と同時に立てる）
    if (K1219SW7 && !(typeof location !== 'undefined' && /[?&]k1219sw2=0/.test(location.search))) swMono(rt);
    rt.after(17, () => this.approach(rt));
  },

  // ① 三日月堀の際まで寄せる
  approach(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t;
    rt.setPhase('approach');
    sfx('taiko', 1);
    rt.banner('寄せよ', '三日月堀の際まで');
    rt.obj('main', '組を率い、城の前の三日月堀の際まで寄せる', 'main');
    rt.say('大久保忠世', '寄せよ！　城の鉄砲と矢が来る。固まって歩けば的になるぞ', 4);
    rt.say('大久保忠世', '組を散らせ。散開すれば鉄砲も矢も当たりにくい', 4);
    rt.say('', typeof isTouch !== 'undefined' && isTouch ? '号令の「陣形」で、横陣、縦陣、散開の順に替わる。散開して矢玉を避けよ' : '号令を開き、９の「陣形」で横陣、縦陣、散開と替えよ。散開して矢玉を避けよ', 7);
    rt.zone('edge', EDGE.x, EDGE.z, EDGE.r);
    rt.marker('edge', { x: EDGE.x, z: EDGE.z }, '三日月堀の際', { h: 2.5 });
    // 味方の先手も堀の手前まで出る
    const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 2.6; g.facing = Math.PI; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 8; }; };
    go(F.okuboG, -9, 8); go(F.left, -24, 6); go(F.right, 22, 6); go(F.ram, -15, 17);
    // 後ろの大勢も、堀へ向かって押し出す
    F.mainDA.advance(18, 16);
    // 12/19 06:50 UTC クラウド suwahara の持ち主（天王寺の関所 ✕・寄せの段の本人の百m 内の敵0〜24・斬り合い0）：
    //   城方が三日月堀の外（西の縁）へ出した物見の組を、寄せの下知と同時に立てる。先手と本人の組へ掛かり、打って出る段（段2）に入ったら城へ逃げ戻る
    //   （遠い者と斬り合っていない者は消す）。門の段で残りも消す。初めは坂の中ほどに置いたが、大手の本隊（本物の遠くの備）が開戦の前に討ち尽くした。
    //   一コマ二人ずつ組み立てる（queue）。?k1219sw2=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1219sw2=0/.test(location.search))) {
      // 12/19 10時：下知の前に立てた物見が先手と本人に討たれ減っていたら（十二人より少ない）、城から新手の物見を出す（前の残りはそのまま。?k1219sw7=0 で前）
      if (!F.monoG) swMono(rt);
      else if (K1219SW7 && F.monoG.count < 12) { F.monoOld = F.monoG; F.monoOld.order = 'attack'; F.monoOld.aggro = 40; swMono(rt, { x: -8, z: 9 }); }
      const g = F.monoG; g.order = 'attack'; g.aggro = 40; for (const u of g.units) u.aiT = 0;
      rt.say('足軽', '堀の外に城方の物見じゃ！　先手に掛かってくるぞ', 3);
    }
  },

  // ② 丸馬出から打って出る
  sortie(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t;
    rt.setPhase('sortie');
    rt.unzone('edge'); rt.unmark('edge');
    if (!K1225SW24) rt.award((t) => t.side.push('堀の際まで寄せた'), '堀の際まで寄せた');
    else if (F.edgeReached) rt.award((t) => t.side.push('堀の際まで寄せた'));
    rt.say('大久保忠世', 'よし、ここで踏みとどまれ！　……むっ、馬出の脇の口が開いたぞ', 3.5);
    // 12/19：物見は城へ逃げ戻る。斬り合っていない者と本人から四十m より遠い者は消す（出撃の枠を空ける）
    for (const mg of [F.monoG, F.monoOld]) if (mg && mg.count) {
      const me = rt.player?.u?.pos;
      for (const u of [...mg.units]) if (u.alive && (!u.target || !me || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 40)) rt.army.despawn(u);
      mg.noRout = false; mg.morale = 0;
    }
    // 大久保組にも、寄せの持ち場から脇口へ進む下知を出す。
    // 三日月堀の外を通り、脇の出撃口を味方の槍と鉄砲で押さえる。
    for (const [g, x] of [[F.okuboG, -17], [F.left, -21], [F.right, 21]]) {
      g.order = 'move'; g.dest = { x, z: -15 }; g.speed = 2.6;
      g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z: -15 }; gg.aggro = 12; gg.facing = Math.PI; };
      for (const u of g.units) u.aiT = 0;
    }
    // 11/28 K564：携帯は出撃の二組（十九人ずつ）の枠を先に空ける（出た瞬間に山 270 へ跳ねていた）。
    //   23時：出撃を立てる同じコマで外すと一コマ115ms（描かずの携帯の見なし 45.9秒）だったので、外すのは二秒早めに別のコマで
    rt.after(1, () => swMobileCap(rt, 0, 38));
    // 11/28 23:40 K564：二組（十九人ずつ）を同じコマで作ると一コマ108ms。左は3秒・右は3.4秒の別のコマで立てる
    const mkSortie = (s) => {
        // 出撃隊は脇口から攻める下知を守る。射手の護衛へ転じると、閉じた大手門の塀際まで戻って止まる。
        // 11/18 ム三：act bot「6分で2人・斬り合う相手が少ない」。出撃の足軽を各十一→十五人に。
        // 11/29 K564：別のコマに分けても一組十九人を一コマで作ると 51〜75ms（携帯の見なし 46.3秒）。一コマ二人ずつ組み立てる（queue）。組み立て中は崩れた数に入れない（_filling）
        const g = enemyGroup(rt, { faction: 'takeda', name: '馬出の出撃', anchor: { x: s * 4.5, z: -23.5 }, facing: s * Math.PI / 2, width: 5, aggro: 10, morale: 90, noAI: true, fleeDir: { x: s, z: 0.15 }, queue: (gg) => { gg._filling = false; } },
          [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 2 }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 15 }]);
        if (!g.count) g._filling = true;
        // 12/23 08時 クラウド suwahara の持ち主（天王寺の関所 点69・段2 斬り合う3）：K1270 の本物の兵の上限（既定 150）で、段2の初め（生きた本物 171）に出撃の組は
        //   一組十九人のうち二人だけ出て、残りは遠くの見せの兵に替わり、その二人も「見える所に湧かせない」（battle.js guardSpawn）で城の外の遠く (-79,-52)・(133,-69) へ移され、
        //   百十秒の段2に受け止める相手が来なかった（描かずの探り）。出撃は馬出の脇の口から打って出る筋書きの組なので、十九人を出し（capKeep）、馬出の内（土塁と柵の陰）から出す（noGuard）。?k1223sw6=0 で前
        if (K1223SW6) { g.capKeep = 19; g.noGuard = true; }
        g.order = 'move'; g.dest = { x: s * 17, z: -23.5 }; g.speed = 3.4; g.dmgMult = 0.55;   // K358：0.8 から（act bot が出撃に囲まれて倒れた）
        // 脇口を押さえる先手と戦い、退いた主人公を援護の届かない所まで追わない。
        // 持ち場を基準に敵を選び、本人へ寄せる共通の処理にも持ち場を渡す。
        g.onArrive = (gg) => { gg.order = 'hold'; gg.aggro = 12; gg.interiorHold = true; gg.facing = 0; };
        // 11/18 K285：noFake では後詰めの絵が共通の手（depth_real.js）で崩れない本物の「遠くの備」になり、馬出の中に重なって立ち、storm まで本人を突いた。noFake の時は後詰めを付けない
        if (!rt.def.world?.noFake) KIT.backOf(rt, g, { flag: 'takeda', armor: 0x3a2622, kind: 'spear', w: 8, depth: 8, count: 50, gap: 3, seed: 91 + s });
        return g;
    };
    rt.after(3.4, () => {
      if (F.step !== 2 || !F.sorties) return;
      const g = mkSortie(1);
      F.sorties.push(g);
      rt.marker('so1', centerOf(g), () => `打って出た敵・${moraleWord(g.morale)}`, { red: true, group: g });
    });
    rt.after(3, () => {
      F.sorties = [mkSortie(-1)];
    });
    // 11/29 10:50 K564：出撃の一組目の騎馬（一コマ二騎で13＋8ms）と、知らせ・任務の札の字の組み立て（H.progress 20ms）が同じコマに重なり一コマ 59ms（描かずの携帯の見なし 46.1秒）。
    //   札と台詞は〇・一五秒あと（三コマ）の別のコマで出す（筋と順は同じ）
    rt.after(3.15, () => {
      if (F.step !== 2 || !F.sorties) return;
      sfx('taiko', 1);
      rt.army.play('eshout', { x: 0, z: -18 }, 2);
      rt.banner('丸馬出より打って出る', '左右の脇の口から');
      rt.say('足軽', '馬出から出てきたぞ！　左右から回り込んでくる！', 3);
      rt.say('大久保忠世', '受け止めよ！　槍を揃えて押し返せ！', 3);
      rt.obj('main', '丸馬出から出る城兵を受け止め、押し返す', 'main');
      rt.obj('sortie', '打って出た敵を崩せ', 'side');
      F.sorties.forEach((g, i) => rt.marker('so' + i, centerOf(g), () => `打って出た敵・${moraleWord(g.morale)}`, { red: true, group: g }));
      // 一斉射：脇の口から出て横に回る所を、先手の鉄砲が揃えて撃つ（勝ち筋：出てきた所が一番脆い）
      rt.after(3.5, () => volley(rt, [F.left, F.right], { who: '大久保忠世', waitLine: '脇の口から出た所を狙え。まだ撃つな……', wait: 2.2, line: '先手の鉄砲、放てぇっ！', banner: ['一斉射', '先手の鉄砲が、馬出から出た敵へ揃えて放つ'], r: 60, hit: 26 }));
    });
  },

  // ③ 門破り
  breach(rt, pushedBack) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    F.swmK0 = rt.stats?.kills || 0;
    rt.setPhase('breach');
    rt.unmark('so0'); rt.unmark('so1');
    if (pushedBack) {
      rt.objDone('sortie');
      rt.award((t) => t.side.push('馬出の出撃を押し返した'), '副任務：馬出の出撃を押し返した');
    } else rt.objFail('sortie');
    sfx('horagai', 0.9);
    rt.banner('門を破れ', '門破りの組、大手の一の門へ');
    for (const m of F.sideDA) m.advance(14, 9, { charge: true });
    rt.say('大久保忠世', pushedBack ? 'ようやった！　敵は馬出へ逃げ込んだ。今じゃ、門破りを通せ！' : '構うな、今のうちに門破りを通すぞ！', 4);
    rt.say('大久保忠世', `${nm(rt)}、門破りを守れ。馬出の脇から土橋を渡って一の門。奥は右へ折れて二の門じゃ`, 6);
    rt.obj('main', '門破りの組を守り、大手の一の門・二の門を破る', 'main');
    rt.obj('guard', '門破りの組を半分より多く生かして、門を破れ', 'side');
    F.rams = [F.ram];
    // 12/25 19時半 クラウド suwahara の持ち主（act bot --mobile 1924 信長で出陣「行き先無し:門破りの組@−5〜−6,−31〜−32」231〜351秒・描かずの探り _sw_idle_probe.mjs）：
    //   一の門が破れると共通の押し込み（siege_feel の rush）が門破りの組を move（口の内六m）にし、下の毎秒の assault への戻しは、総大将（信長で出陣なら本人）から
    //   遠い組の下知を使番が着くまで巻き戻す（script_orders）ので move のまま残り、口の外の土橋の際の一人が行き先無しで立った。門破りは大久保忠世がその場で下知する組とする。?k1225sw34=0 で前
    if (K1225SW34) F.ram.directOrders = true;
    F.ramN0 = F.ram.count;
    // 11/18 cloud-34 の見回り（150〜200秒に本人が野にひとり・塊が写らない）：門の段は本人のすぐ後ろに大久保の槍組（本物二十人）が付き従い、本人と一つの塊で門へ寄せる
    if (!rt.G.lord) {
      const P0 = escortAt(rt, 5);
      F.escortG = allyGroup(rt, { faction: 'tokugawa', name: '大久保の槍組', anchor: { x: P0.x, z: P0.z }, facing: Math.PI, width: 12, aggro: 6, seekRange: 10, noRout: true, order: 'hold', formation: 'line' },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 19, o: { hat: 'jingasa_n' } }]);
      F.escortG.defMult = 2;
    }
    // K358：出撃を押し返した後は、馬出の守りの半分が城内へ退き、残りの打ち込みも浅い（門破りの組が十六人の中を通って毎回全滅し、門の段が止まっていた）
    { let k = 0; for (const u of F.umaG.units) if (u.alive && ++k > 7) rt.army.despawn(u); }
    // 出撃の残りも馬出へ逃げ込む（残しておくと信長で出陣の本人を徳川の陣の奥まで追い、囲んで討った）
    for (const g of [...(F.sorties || []), F.monoG, F.monoOld]) if (g) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    F.umaG.dmgMult = Math.min(F.umaG.dmgMult ?? 1, 0.5);
    // 門破りの組は道すじに沿って門へ。大久保組と左右の先手は馬出の城兵を抑える
    const R = F.ram;
    R.order = 'assault'; R.formation = 'line'; R.aggro = 3; R.defMult = 3;   // K358：門破りは竹束と楯で身を守る
    // 12/27 14時 クラウド suwahara の持ち主（描かずの探り _sw_idle_probe 足軽 155秒：門破りの組が枡形の内 (−1,−41) で二の門が立っているのに行き先 (0,−40) に着いて立つ）：
    //   門破りの目当て (0,−40) は枡形の内にあり、K1225SW26（目当ても枡形の内ならそのまま目当てへ）が二の門の代わりに目当てを返した。枡形の内で二の門が立っていれば二の門を打つ（K1225SW26 の前と同じ）。?k1227sw9=0 で前
    R.assault = (u) => (K1227SW9 && F.gate2 && F.gate2.alive && !F.gate.alive && inMasu(u.pos.x, u.pos.z) ? F.gate2 : route(rt, u.pos.x, u.pos.z, { x: 0, z: -40 }));
    R.assault.gateOnly = true;
    // 12/19 08時 クラウド suwahara の持ち主：一つ目の門破りの組が尽きると共通の手がその組の assault を空にし、毎秒の戻し（下の K1219SW）が後続の組にも空を配って、
    //   一の門を破った後の後続が枡形の内 (−3〜2,−36〜−40) で二の門を打たずに立った（描かず UA=iphone・F.ram.assault=null）。門への道すじを別に持って配る。?k1219sw5=0 で前
    F.ramAssault = R.assault;
    F.okuboG.order = 'assault'; F.okuboG.aggro = 7;
    // 11/19 07:50 クラウド：一の門が破れた後も大久保組は馬出の内 (0,-16) に着いたまま、門破りが枡形の二の門を打つ間二十秒余り立っていた（act bot breach「着いて待つ」大久保組@6,-15・-3,-18）。
    //   一の門が破れたら枡形の西の半分（二の門の前を塞がない所）へ入り、門破りの背を守る
    // 12/24 09時 クラウド suwahara の持ち主（描かずの探り _sw_uma_probe.mjs：門の段の 100〜160秒、馬出の城兵は0人なのに大久保組と先手・右が馬出の内 (−3,−13)・(15,−25) で狙い無しに四十秒余り立つ。
    //   act bot --mobile 0928 足軽「着いて待つ:先手・右@6,−15・大久保組@1,−19」）：馬出の城兵が尽きたら、馬出に留まらず門への道すじ（門を打つ）へ。?k1224sw12=0 で前
    // 12/26 19時 クラウド suwahara の持ち主（act bot --mobile 1832 足軽 127〜207秒「着いて待つ:大久保組@1,−19×7」・先手・左 (−7,−16)・徳川の後詰 (0,−16) が門の段に八十秒立つ）：
    //   馬出の守りが一〜二人残っている間（土塁の上・柵の外など馬出の内でない所に残っても）、大久保組と左右の先手は馬出の内 (0,−16)・(±4,−16) に着いたまま待った。
    //   馬出の内（土塁の内の輪）に逃げていない者が三人より少なければ尽きたと見て門へ寄せる（残りは寄せる者の aggro で斬り合う）。?k1226sw21=0 で前
    const umaLeft = () => { const g = F.umaG; if (!g || !g.count) return 0; if (!K1226SW21) return g.count; if (F._umaLeftT > rt.t) return F._umaLeftN; F._umaLeftT = rt.t + 0.5; let n = 0; for (const u of g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z) < UMA.r + 0.5) n++; return (F._umaLeftN = n >= 3 ? n : 0); };
    const umaEmpty = () => K1224SW12 && !umaLeft();
    //   一の門が破れた後も、枡形の西の半分 (−4,−41) に着いて待たず二の門の向こう (GATE2.x+4) への道すじで二の門を打つ（act bot --mobile 0950 信長で出陣「着いて待つ:大久保組@−3,−43」・二の門に百四十秒）
    const gate2Way = (u) => routeU(rt, u, { x: GATE2.x + 4, z: GATE2.z });
    F.okuboG.assault = (u) => (K1224SW12B && F.step === 3 && !F.gate.alive && umaEmpty() && F.gate2 && F.gate2.alive ? gate2Way(u) : F.step === 3 && !F.gate.alive ? (inMasu(u.pos.x, u.pos.z) ? { x: -4, z: -41 } : routeU(rt, u, { x: -4, z: -41 })) : inUma(u.pos.x, u.pos.z) && !umaEmpty() ? { x: 0, z: -16 } : routeU(rt, u, { x: 0, z: -44 }));
    F._okAs3 = F.okuboG.assault;
    // 脇口の外で待機を続けず、左右から馬出へ入り、門へ向かう組を援護する。
    for (const [g, x] of [[F.left, -4], [F.right, 4]]) {
      g.order = 'assault';
      g.assault = (u) => (umaEmpty() ? (F.step === 3 && !F.gate.alive ? (K1224SW12B ? gate2Way(u) : routeU(rt, u, { x: x * 1.5, z: -41 })) : routeU(rt, u, { x: x * 0.5, z: -44 })) : inUma(u.pos.x, u.pos.z) ? { x, z: -16 } : routeU(rt, u, { x, z: -16 }));
    }
    for (const g of [F.okuboG, F.left, F.right, R]) {
      g.onArrive = null; g.dest = null;
      for (const u of g.units) u.aiT = 0;
    }
    // 12/12 11:55 クラウド suwahara の持ち主（act bot --mobile 09:22 信長で出陣 breach 540秒で時切れ・ピンへ歩けた 24/57）：門破りの組が尽きても、
    //   印は空の組の真ん中（湧いた陣の前）を指し続け、本人は門へ寄らず大槌（門の三十五m 内）も回らなかった。尽きた間は印を消し、門の印だけにする
    // 12/19 クラウド suwahara の持ち主（act bot --mobile 03:36 信長で出陣 96〜540秒 breach のまま日暮れ）：印は一つ目の組が尽きると「一番先に作った残りの組」を指し、
    //   陣の前 (−16,40) で湧いたばかりの後続へ本人を南へ呼び戻し続け（本人 (−24〜−36,66)・門から五十m 余り）、大槌（門の三十五m 内）も回らなかった。
    //   印は残る組のうち今の門に一番近い組を指す（組が一つなら前と同じ）。?k1219sw=0 で前
    const ramLead = () => { if (R.count) return R; const gt = curGate(F), q = gt === F.gate ? GATE : GATE2; let b = null, bd = 1e9; for (const g of F.rams) if (g.count) { const c = g.center(), d = Math.hypot(c.x - q.x, c.z - q.z); if (d < bd) { bd = d; b = g; } } return b || R; };
    F.ramLead = ramLead;
    rt.marker('ram', () => (K1219SW ? ramLead().center() : R.count ? R.center() : (F.rams.find((g) => g.count) || R).center()), () => (K1212SW && !ramCount(F) ? '' : `門破りの組（${ramCount(F)}人）`));
    rt.marker('gate', () => gateFront(curGate(F), 0), () => `${gateName(F)} ${gatePct(F)}%`, { h: 4.5 });
    F.ramNextT = 0; F.ramWaves = 0;
    // その方の弓組の役目：隅櫓の射手を射落とす（黙らせれば門破りがはかどる）
    rt.obj('towers', '弓組で隅櫓の射手を射落とせ', 'side');
    TOWERS.forEach(([x, z], i) => rt.marker('tw' + i, { x, z, y: rt.world.heightAt(x, z) + DECK() + 1 }, () => `隅櫓の射手 ${F.towerU.filter((u) => u.alive && u.tower.x === x).length}人`, { red: true, h: 2 }));
    rt.after(6, () => {
      rt.say('大久保忠世', '隅櫓の弓と鉄砲が、門破りの者を上から狙うておる。その方の弓組で射落とせ！', 4.5);
      rt.say('', typeof isTouch !== 'undefined' && isTouch ? '隊の札で「弓隊」を選べ。櫓の射手に照準を合わせ、「敵を狙え」じゃ' : '号令の輪で「弓隊」に替えよ。櫓の射手に照準を合わせ、「敵を狙え」じゃ', 7);
    });
    // 門にかかったころ、搦手から城兵が回り込んで門破りを狙う
    // 12/19 07時 UTC クラウド suwahara の持ち主（天王寺の関所：門の段 86秒の本人の百m 内の敵39・斬り合い9）：一度目の搦手を二十八秒から十四秒に早め、
    //   一組を九・十人から十二・十三人に（門破りの組は尽きても後続が出る F.ramWaves がある）。?k1219sw3=0 で前
    // 12/24 00時 クラウド suwahara の持ち主（天王寺の関所 点63 ✕・段3 門の段の斬り合い0）：搦手の城兵は九人立つが、途中で組まれる備は
    //   後詰の群れの所から出て歩く共通の作り（spawn_hide.js・kaito 12/14「突然敵が生まれるのはやめて」）で城の裏 (−14,−176) から百五十m 歩き、
    //   門の段のうちに門へ届かなかった（描かずの探り 111〜124秒 本人から159→105m・斬り合い0）。歩く間の分だけ早く、門の段に入って一秒で組む。?k1223sw12=0 で前
    rt.after(K1223SW12 ? 1 : K1219SW3 ? 14 : 28, () => this.flankers(rt));
    // 12/24 00時 クラウド suwahara の持ち主（天王寺の関所 段3 門の段 七十八秒の斬り合い 平均1）：門の段の敵は塀の内の射手と櫓だけで、刃を交える城兵がいなかった
    //   （馬出の守りは出撃の段で尽き、搦手は城の裏から歩いて段の後半にしか来ない）。枡形の内（塀の向こう・見えないので spawn_hide は移さない）に槍の城兵を据え、
    //   一の門が破れたら門の口へ押し出して門破りと寄せ手を食い止める。?k1224sw1=0 で前
    if (K1224SW1 && !F.masuG) {
      swFreeRoom(rt, 12);
      // 12/26 06時 クラウド suwahara の持ち主（act bot --mobile 0626・0630 門の段の本人の討 1〜2・K1497）：此の組は本物の兵の上限（K1270）で削られて眠りの覚えに入り、
      //   席が空いてから城の北の端の後詰の群れから起きて歩き、描かずの探りで 130秒に (−21,−113)・160秒に (−11,−78)＝門の段のうちに枡形へ届かなかった。
      //   搦手の城兵と同じく fixed・capKeep で、据えた枡形の内（塀の向こう）にそのまま十二人を立てる。?k1226sw8=0 で前
      F.masuG = enemyGroup(rt, { faction: 'takeda', name: '枡形の守り', anchor: { x: -2, z: -41 }, ...(K1226SW8 ? { fixed: true, capKeep: 12 } : {}), facing: 0, width: 5, aggro: 3, noRout: true, stay: true, interiorHold: true, order: 'hold', dmgMult: 0.5, fleeDir: { x: 0, z: -1 } },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }]);
    }
  },

  // 搦手から城兵が堀沿いに回り込み、門破りを狙う（一度目は西、二度目は東）
  flankers(rt, east) {
    const F = rt.flags;
    if (F.step !== 3) return;
    const s = east ? 1 : -1;
    // 12/19 16時 クラウド suwahara の持ち主（14:50 の未・天王寺の関所の斬り合い）：門の段は本物の兵の上限が味方で埋まり、搦手の城兵が組み上がらず
    //   遅れて歩いて来た（百m 内に入るのは 112秒から）。立てる前に、斬り合わず本人の五十m より遠い囲みの組の兵を一組二十人まで外して枠を空ける。?k1219sw9=0 で前
    if (K1219SW9) swFreeRoom(rt, 16);
    // 12/24 02時 クラウド suwahara の持ち主（天王寺の関所 ○76 だが門の段の斬り合い 1／78 回）：此の組は fixed でないので共通の「見えない所」選び（hiddenFrom）で
    //   城の北 (−8,−196)・東 (132,−67) に立ち、百m 内に入るのは門が破れる頃だった（描かずの数え 151〜201秒）。城の脇の堀の外・本曲輪の北の角の脇 (±46,−78) に据えて立てる
    //   （門の前のカメラから七十m 余り＝湧く所の見張り guardSpawn が動かさない・城の陰から出て来る）。後詰の枠空け（K1223SW11）は此の組を外さない。
    //   新しい組を端の後詰の群れから出す作り（spawn_hide の k1214edge）も城の北の端 (−8,−196) へ移したので popOk（城の搦手から打って出る組）。本物の兵の上限（K1270）で組が0人のまま立つので、門破りの組と同じく capKeep で人数を出す。?k1224sw=0 で前
    const g = enemyGroup(rt, { faction: 'takeda', name: '搦手の城兵', anchor: K1224SW ? { x: s * 46, z: -78 } : { x: s * 46, z: -25 }, ...(K1224SW ? { fixed: true, popOk: true, capKeep: east ? 12 : 11 } : {}), facing: -s * Math.PI / 2, width: 4, aggro: 8, order: 'attack', seekRange: 60, noAI: true, dmgMult: 0.5, fleeDir: { x: s, z: 0.2 } },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: (east ? 7 : 6) + (K1219SW3 ? 4 : 0) }]);   // K358：十一・九から（門破りの組を外で討ち尽くし、門の段が止まった）
    // 12/24 02時：城の脇から立てて門の前へ届くようにしたら、門破りの組を討ち尽くして門の段が二百九十秒に延び、足軽の act bot が日暮れで負けた（0218）。
    //   搦手の城兵は門破りの背を守る大久保の槍組（本人に付き従う）と本人へ打ち掛かる（門破りの前で斬り合う・門破りは減らさない）。?k1224sw=0 で前
    g._east = east;
    // 12/26 16時 クラウド suwahara の持ち主（act bot --mobile 1617 足軽 門の段 94〜213秒の本人の討0・感想「簡単すぎ・もっと強い奴と斬り合いたい」）：
    //   描かずの探り（_sw_fight_probe 115〜130秒）で西の搦手の九人は本人の三十m 先で味方の組に十五秒で七人討たれ、本人が着いた時は二人が逃げるだけだった。
    //   設楽原の瀬の退き残りと同じく、此の組は本人でない兵の刃に二倍半固く（defMultNpc）し、本人が斬り合える間を残す（本人の刃・城兵の刃は同じ）。?k1226sw14=0 で前
    if (K1226SW14) g.defMultNpc = 2.5;
    g.focus = (K1224SW && swFlankFocus(rt, g)) || F.rams.flatMap((r) => r.units).find((u) => u.alive) || null;
    // 回り込む城兵の後ろに、同じ旗の控えが堀沿いに続く（軽い作り。数人ずつに見せない）
    if (!rt.def.world?.noFake) KIT.backOf(rt, g, { flag: 'takeda', armor: 0x3a2622, kind: 'spear', w: 8, depth: 10, count: 60, gap: 3, seed: 95 + (east ? 1 : 0) });   // 11/18 K285：上の馬出と同じ訳で noFake の時は付けない
    g._t0 = rt.t;
    F.flanks = [...(F.flanks || []), g];
    F.flank = g;
    rt.banner('搦手より城兵', `${east ? '東' : '西'}の堀沿いから門破りを狙う`);
    rt.say('足軽', `${east ? '東' : '西'}の堀沿いから城兵が回り込んでくる！　門破りの者が危ない！`, 3.5);
    rt.marker('flank', centerOf(g), () => `搦手の城兵・${moraleWord(g.morale)}`, { red: true, group: g });
  },

  // ④ 本曲輪へ
  storm(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t;
    rt.setPhase('storm');
    // 大手の本隊が三日月堀の際まで詰め、本人が控える土橋の手前 (0,18) の前に立つ（写真の悪い所②：控えの間、本人が空の野に一人で立っていた）
    F.mainDA?.moveTo?.(0, 9, 24);
    if (F.hon) F.hon.dmgMult = Math.min(F.hon.dmgMult ?? 1, 0.4);
    // 門が破れたら、馬出と塀の射手・搦手へ回った城兵は城の奥へ退く（崩れにすると陣の前まで逃げ回りながら射て、信長で出陣の本人が倒れた）
    // 12/05 クラウド suwahara の持ち主：隅櫓の射手も門が破れたら櫓を捨てて退く（門の段の七十秒の斉射より先に門が破れると、本曲輪の段の間ずっと枡形の両隅から射て、印も残った）
    if (!F.towersDone) { F.towersDone = true; for (const u of F.towerU) if (u.alive) rt.army.despawn(u); rt.unmark('tw0'); rt.unmark('tw1'); rt.objFail('towers'); }
    for (const g of [F.umaG, F.wallG, F.masuG, ...(F.flanks || []), ...(F.sorties || [])]) if (g && g.count) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    swK826Off(rt);   // 12/12：K826 の塀の裏の鉄砲衆も一緒に退く   // K358：本曲輪の城兵は門を破られ浮き足立つ（act bot が押し込んで十数秒で倒れた）
    // 11/19 01:50 クラウド：搦手の城兵の印は門破りの段の中でしか消さず、回り込みの最中に二の門が破れると、兵を退かせた後も本曲輪の段の終わりまで赤い印が残った（act bot「行けず 151秒 搦手の城兵 180秒」）
    rt.unmark('gate'); rt.unmark('ram'); rt.unmark('flank');
    if (F.ram.count > F.ramN0 / 2) { rt.objDone('guard'); rt.award((t) => t.side.push('門破りの組を守った'), '副任務：門破りの組を守った'); } else rt.objFail('guard');
    sfx('horagai', 1);
    rt.banner('二の門、破れる', '本曲輪へ押し込め');
    rt.say('足軽', '二の門が破れたぞーっ！', 2.5);
    rt.say('大久保忠世', '押し込め！　城将の今福浄閑を探せ。討てば城は落ちる！', 4);
    rt.obj('main', '本曲輪へ押し込み、城将今福浄閑を討つ', 'main');
    rt.obj('jokan', '組と今福浄閑を討ち取れ', 'side');
    // 12/26 02時 クラウド suwahara の持ち主（act bot --mobile 0211 信長で出陣 597〜719秒「着いて待つ・行き先無し:大久保組@23,−39」×7）：
    //   浄閑が討たれ本曲輪の守りも尽きると、行き先は空の本曲輪の寄り所 (22,−42) のままで、大久保組の残りが締めの逆寄せの間二分立ち尽くした。
    //   浄閑が討たれたら（城は落ちた・0226 で守りの残りがいても同じく立った）本人の脇（本人から四m 後ろ）へ寄せ、逆寄せの新手と一緒に斬り合わせる（数・強さは同じ）。?k1226sw2=0 で前
    const target = () => (F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : K1226SW2 && rt.player?.u?.alive ? { x: rt.player.u.pos.x, z: rt.player.u.pos.z + 4 } : F.hon.center());
    F._swTarget = target;
    // 12/12 22:10 UTC クラウド suwahara の持ち主（20:15 の未・天王寺の関所 ✕）：本曲輪の段に徳川の本物の兵が討たれ尽くし、本人の百m 内の味方が三人前後・敵は百六十〜二百三十。
    //   布陣の表の「本曲輪の守り」（swT1・swT2）が本曲輪に籠ったまま上限 250 を占め、後詰が立たなかった。史実は二の門が破れて城兵が小山城へ落ちる。
    //   二の門が破れたら、守りの組の本人から四十m より遠い兵の半ばを城の奥へ落とし（消す）、空いた枠に徳川の後詰（侍一・足軽十一・一コマ二人ずつ）を土橋の前から本曲輪へ駆け上がらせる。?k1212sw=0 で前
    if (K1212SW) for (const g of rt.army.groups) if (g.team === 1 && g._wkSlept && /本曲輪/.test(g.name || '')) { g._rfBank = null; g._wkSlept = false; }   // 12/12 23時：眠りの覚えを捨てる（update の同じ行の訳）
    if (K1212SW && !F.swRelief) {
      F.swRelief = true;
      const pp = rt.player?.u?.pos; let cut = 0;
      for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の守り/.test(g.name || '') && g.count) {
        let k = 0;
        for (const u of g.units) if (u.alive && u !== g.leader && !u.name && !u.isStandard && !u.stdHeld && (k++ & 1) && (!pp || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 40)) { rt.army.despawn(u); cut++; }
      }
      if (cut >= 6) {
        const g = allyGroup(rt, { faction: 'tokugawa', name: '徳川の後詰', anchor: { x: 0, z: 16 }, facing: Math.PI, width: 4, aggro: 9, noRout: true, order: 'assault',
          queue: (gg) => { gg.order = 'assault'; for (const u of gg.units) u.aiT = 0; } },
          [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: Math.min(11, cut - 1), o: { hat: 'jingasa_n' } }]);
        g.aggro = 9; g.assault = (u) => routeU(rt, u, target());
        F.swReliefG = g;
      }
    }
    // 12/19 クラウド suwahara の持ち主（12/13 00:05 の未・本曲輪の段に徳川の囲みの組が討たれ尽くす）：討ったのは九割が「本曲輪の守り 一・二」の弓と鉄砲で、
    //   持ち場 (±16,−49) は南の塀から十五m。塀の外 (−8〜15,−23〜−33) の囲みを塀越しに撃ち続けた。史実は二の門が破れて城兵が奥へ退く所なので、
    //   二の門が破れたら此の二組の持ち場を本曲輪の奥（塀から四十m）へ下げる。本曲輪の内へ入った敵とはそのまま斬り合う（honWay）。?k1219sw=0 で前
    if (K1219SW) for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の守り/.test(g.name || '') && g.anchor && g.anchor.z > -70) { g.anchor = { x: Math.max(-20, Math.min(20, g.anchor.x)), z: -76 }; for (const u of g.units) u.aiT = 0; }
    for (const g of [F.okuboG, F.left, F.right, ...F.rams]) {
      g.order = 'assault'; g.aggro = 9; g.noRout = true;
      g.assault = (u) => routeU(rt, u, target());
      for (const u of g.units) u.aiT = 0;
    }
    // 11/19 08:40 クラウド：大久保の槍組（本物二十人）は門の段の間だけ本人の横へ付き、本曲輪の段は三日月堀の際 (5,6) に六十秒余り立ったままだった（act bot storm 296〜356秒）。本曲輪の段も道すじを通って本人の左右へ付き従う
    if (F.escortG && !gone(F.escortG)) {
      const g = F.escortG; g.order = 'assault'; g.aggro = 9; g.dest = null;
      // 11/21 21:40 クラウド：行き先が本人の左右二点（±2.5）だけで、七人が (8,-45) に一点に重なり止まった（携帯の act bot storm 246秒・重なり6組）。一人ずつ本人の後ろ三列にずらす
      g.assault = (u) => { const P = escortAt(rt, 0), s = u.slot | 0, c = s % 5, r = (s / 5 | 0) % 4, sd = (c - 2) * 1.5 + (c < 2 ? -1.2 : c > 2 ? 1.2 : 0); return route(rt, u.pos.x, u.pos.z, { x: P.x + sd, z: P.z + 1.5 + r * 1.4 }); };
      for (const u of g.units) u.aiT = 0;
    }
    // 12/19 19時 クラウド suwahara の持ち主（天王寺の関所 ✕ 点54・段4 の味方 140→15）：二の門が破れて本曲輪へ入った徳川の組（囲み・先手・門破り・槍組）は
    //   城兵の刃と矢玉に九十秒で討たれ尽くし（描かずの数え：大久保忠佐の囲み 一 26→1・酒井忠次の囲み 二 27→2）、本人の周りが空になった。
    //   本曲輪の段の間は、徳川の組（本人の組を除く）は本人でない者の刃に二倍・矢玉に二倍固く、振る刃は六割に（城兵の減りは前とおよそ同じで、斬り合いが長く続く）。?k1219sw12=0 で前
    if (K1219SW12) { const sq = new Set(rt.squadGroups || []); for (const g of rt.army.groups) if (g.team === 0 && g.count && !sq.has(g) && !g._sw12) { g._sw12 = true; g.defMultNpc = Math.max(g.defMultNpc || 0, 2); g.missileCover = Math.max(g.missileCover || 0, 2); g.dmgMult = Math.min(g.dmgMult ?? 1, 0.6); } }
    F.hon.stay = false; F.hon.noAI = false; F.hon.interiorHold = false;
    F.hon.order = 'assault'; F.hon.assault = (u) => honWay(rt, u); F.hon.seekRange = 30; F.hon.aggro = 18;
    // 寄り所は二の門の内（東）の広い所に。枡形の真北 (0,-52) だと、枡形へ出た城兵が帰る道で枡形の北の塀に当たり (6,-43) に二十余人が重なって止まった
    F.hon.anchor = { x: GATE2.x + 14, z: GATE2.z - 2 };
    for (const u of F.hon.units) u.aiT = 0;
    F.jokan.announced = false; F.jokan.invuln = false;
    rt.marker('jokan', unitPos(F.jokan), '城将・今福浄閑', { red: true });
  },

  // 城将の最後の一戦：浄閑を城兵の塊から出し、旗本と二の門の内（寄せ手の来る所）へ打って出る
  lastStand(rt) {
    const F = rt.flags;
    F.lastStand = rt.t;
    const at = { x: F.jokan.pos.x, z: F.jokan.pos.z };
    // 旗本二人の組を作り、浄閑その人を城兵の組から移す（作り直すと、名のある将の記録に元の浄閑が「生きて残る」と残った）
    F.jokanG = enemyGroup(rt, { faction: 'takeda', name: '今福浄閑の旗本', anchor: at, fixed: true, facing: 0, width: 3, aggro: 18, noRout: true, dmgMultPlayer: 0.2 },
      [{ type: 'samurai', n: 1 }]);   // fixed：見えない所へ移さない。二人でも数の盛りで四人になり、足軽の本人が囲まれ倒れた（act bot 371秒）   // 旗本四騎・傷の重さ半分では、信長で出陣の本人が囲まれて倒れた（act bot 422秒）
    if (K1219SW12) F.jokanG.defMultNpc = 10;   // 12/19 19時：本曲輪の段の徳川の組を固くした分、浄閑を味方が先に討った（act bot --mobile 1913・1924 信長で出陣 名のある将 本人0/味方1。四倍でも1924 で味方）。浄閑は味方の刃に十倍固く
    const j = F.jokan;
    F.hon.units = F.hon.units.filter((x) => x !== j);
    j.group = F.jokanG; j.slot = F.jokanG.units.length; j.target = null; j.moveTo = null; j.fleeing = false; F.jokanG.units.push(j); F.jokanG.leader = j; F.jokanG.initial = F.jokanG.units.length;
    F.jokanG.noRetinue = true;   // 11/18 クラウド：供回りの仕組み（lord_retinue.js）が見えない所で侍を足し、旗本が二人から九人に膨らんで本人が囲まれ倒れた（act bot 384秒）
    F.jokanG.order = 'assault'; F.jokanG.seekRange = 30; F.jokanG.dmgMult = 0.3;
    // 12/05 05:40 クラウド suwahara の持ち主：honWay のままだと浄閑は南の塀の内の際 (25,-35) へ寄り、塀の外の味方と塀を挟んで三分睨み合い、
    //   誰にも討たれず城が落ちた（act bot --mobile 2戦とも名のある将 0/0/0・描かずの試し 382〜476秒 傷0・二回に一回）。
    //   最後の一戦の浄閑は、本曲輪の内（枡形の外）の十四m 内の敵だけを追い、いなければ二の門をくぐってすぐの内庭（寄せ手が入って来る所）に立つ
    F.jokanG.assault = (u) => {
      // 12/05 16:55 クラウド suwahara の持ち主：四m 内の敵を追い続けて城の外の馬出の前 (11,-11) まで出て、浄閑へ向けた組は道すじ（土橋→一の門）で城の内へ向かい続け、
      //   傷0のまま城が落ちた（act bot --mobile 信長で出陣 395秒・名のある将 0/0/0）。本曲輪と枡形の外へ出たら、すぐ横（二m 半）の敵の他は追わず二の門の内へ戻る
      const inCastle = inHon(u.pos.x, u.pos.z) || inMasu(u.pos.x, u.pos.z);
      const n = rt.army.nearestEnemy(u, inCastle ? 4 : 2.5, (o) => !o.fleeing && !o.isStruct && jokanReach(rt, u, o));   // 12/05 12:45：門の口など本曲輪の外でも、四m 内で塀を挟まない敵とは斬り結ぶ
      if (n) { u.target = n; return route(rt, u.pos.x, u.pos.z, n.pos); }
      const f = rt.army.nearestEnemy(u, F.jokanDoom ? 40 : 14, (o) => !o.fleeing && !o.isStruct && inHon(o.pos.x, o.pos.z) && (F.jokanDoom || !inMasu(o.pos.x, o.pos.z)));
      if (f) return route(rt, u.pos.x, u.pos.z, f.pos);   // 12/05 07:40：討つ予約の後は本曲輪と枡形の内の四十m 内の敵へ打って出る（城を枕に討死。塀の外の囲みは本曲輪へ入れず、浄閑は南の塀の内で傷0のまま残った）
      const k = u._hwK ??= Math.random();
      return route(rt, u.pos.x, u.pos.z, { x: GATE2.x + 6 + k * 3, z: GATE2.z - 3 + (k * 7 % 1) * 2 });
    };
    // 12/05 クラウド suwahara の持ち主：持ち場を本曲輪の奥 (2,-70) のままにすると、斬る相手が三十m の外にいる間に浄閑は奥の隅 (17,-87) へ下がり、
    //   誰にも討たれず城が落ちた（act bot 2戦とも名のある将の討ち取り0・描かずの試し 335〜400秒 傷0）。打って出る先は二の門の内
    F.jokanG.anchor = { x: 0, z: -48 };
    // 12/05 19:55 クラウド suwahara の持ち主：討つ予約の後の浄閑は共通の doomStandThink（百二十m 内の最寄りの敵へ歩く）に動かされ、退く本人を追って
    //   城の外 (0,-19)・(-14,-10) まで出て、傷351 のまま城が落ちた（act bot --mobile 信長で出陣 19:37）。追ってよいのは本曲輪・枡形・土橋の上の敵まで。それより外の敵なら城の内の道すじへ戻す
    // 12/24 05時 クラウド suwahara の持ち主（act bot --mobile 0446-2 信長で出陣 storm 373〜540秒〔失〕・跡 本人 (0,−37) 枡形の内／浄閑 (−2〜2,−46) 命456 最後の一戦）：枡形の内の敵には
    //   doomGoal が null を返し、共通の doomStandThink が浄閑を真っすぐ本人へ歩かせ、枡形の北の塀の外 (z −46) に張り付いて塀を挟み日暮れまで睨み合った（0441-2 も本人 (1,−45)）。
    //   浄閑が本曲輪の内にいて敵が枡形の内なら、二の門の外の前 (GATE2.x+2.5, GATE2.z) を踏んでから門をくぐって寄る。?k1224sw9=0 で前
    F.jokan.doomGoal = (u, foe) => K1224SW9 && inMasu(foe.pos.x, foe.pos.z) && !inMasu(u.pos.x, u.pos.z) && inHon(u.pos.x, u.pos.z) ? (Math.hypot(u.pos.x - GATE2.x - 2.5, u.pos.z - GATE2.z) <= 1.8 ? { x: GATE2.x - 2, z: GATE2.z } : u.pos.x < GATE2.x + 1.5 ? { x: GATE2.x + 4, z: MASU.zN - 3 } : { x: GATE2.x + 2.5, z: GATE2.z }) : (inHon(foe.pos.x, foe.pos.z) || inMasu(foe.pos.x, foe.pos.z) || (Math.abs(foe.pos.x) < 5 && foe.pos.z < MOAT.z + MOAT.hw && foe.pos.z > HON.z1 - 1) || typeof F.jokanG.assault !== 'function' ? null : F.jokanG.assault(u));   // 12/24 04時：日暮れの引き揚げ（battle_retreat.js）が組の assault を消した後も呼ばれて例外で落ちた（act bot --mobile 0441-2 信長で出陣 559秒 TypeError）
    // 12/05 クラウド suwahara の持ち主：味方の刃は K189（名のある将のとどめは本人）の一割五分の下限で止まり、本人が四十m 内だと三分待つ。最後の一戦は四十五秒なので、待ちを二十五秒に（本人が来なければ味方が討つ）
    F.jokan.heroWaitS = 25;
    for (const u of F.jokanG.units) u.aiT = 0;
    // 12/05 04:35 クラウド suwahara の持ち主：浄閑は味方の刃を一度も受けず（描かずの試し 371〜441秒・浄閑を狙う味方0・傷0）城が落ちた。
    //   布陣の表の囲みの組（酒井・大久保忠佐・東の囲み）は order=attack のまま一の門の前 (0〜8,-33) で残りの足軽と揉み続け、本曲輪の奥へ入らなかった。
    //   最後の一戦が始まったら、四十m 内の徳川の組（本人の組・槍組を除く）を浄閑へ向ける（史実の浄閑討死。本人が先に着けば本人の手柄）
    aimJokan(rt, 40);
    // 12/05 20:45 クラウド suwahara の持ち主：最後の一戦の初めに布陣の表の「本曲輪の守り」二組（swT1・swT2）が十数人 assault のまま残り、
    //   浄閑へ寄せる大久保の後詰五人を二十八秒で討ち尽くした（足跡 LS6→LS34・浄閑の十m 内の敵34・act bot --mobile 足軽 0/0/0）。
    //   史実は城兵が城を捨てて小山城へ落ちる。浄閑が打って出る時に、この二組は崩れて本曲輪の奥へ落ちる（追えば討てる・浄閑の旗本だけが残る）
    for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の守り/.test(g.name || '') && g.count && !g.routed) { g.fleeDir = { x: 0, z: -1 }; routNow(rt, g); }
    // 12/05 20:40 クラウド suwahara の持ち主：足軽の回は最後の一戦までに徳川の囲みが一人ずつの組しか残らず（大久保組1・騎馬の供1・遠くの備1）、
    //   寄せる兵が尽きて浄閑の傷 456→416 のまま城が落ちた（act bot --mobile 足軽 0/0/0 が続く・jokan_reserve_1945.md）。
    //   浄閑から六十m 内の徳川の兵（本人の組を除く）が八人に満たなければ、陣の前から大久保の後詰（侍一・足軽八。一コマ二人ずつ組み立て）を浄閑へ駆け上がらせる
    {
      const sq = new Set(rt.squadGroups || []); let near = 0;
      for (const g of rt.army.groups) if (g.team === 0 && !sq.has(g) && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 60) near++;
      if (near < 8) {
        const g = allyGroup(rt, { faction: 'tokugawa', name: '大久保の後詰', anchor: { x: 0, z: 14 }, facing: Math.PI, width: 4, aggro: 3, noRout: true, order: 'assault',
          queue: (gg) => { gg.order = 'assault'; for (const u of gg.units) u.aiT = 0; } },
          [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8, o: { hat: 'jingasa_n' } }]);
        g._aimJ = true; g.aggro = 3;
        g.assault = (u) => routeU(rt, u, F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center());
        F.lsReserve = g;
        rt.say('大久保忠世', '後詰、本曲輪へ駆け上がれ！　城将を逃すな！', 3);
      }
    }
    rt.unmark('jokan');
    rt.marker('jokan', unitPos(F.jokan), '城将・今福浄閑', { red: true });
    rt.army.play('eshout', at, 2);
    rt.say('今福浄閑', '城はくれてやる。じゃが浄閑の首は、ただでは渡さぬぞ！', 3.5);
    rt.say('大久保忠世', '城将が打って出たぞ！　討ち取れ！', 3);
  },

  win(rt, how) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.unmark('jokan');
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; }, '諏訪原城を落とした');
    if (!F.jokanByUs) rt.objFail('jokan');
    if (!F.towersDone) rt.objFail('towers');
    for (const g of [F.hon, F.hon2, F.jokanG, F.umaG, F.wallG, ...(F.flanks || []), ...(F.sorties || [])]) if (g && g.count) { g.noRout = false; g.morale = 0; }
    sfx('horagai', 0.9);
    rt.banner('諏訪原城、落つ', how);
    F.garDA.rout({ hideAfter: 40 });
    rt.say('大久保忠世', `城が落ちたぞ！　${nm(rt)}、見事な先手であった`, 4);
    rt.say('大久保忠世', '殿はこの城を牧野城と改め、遠江の押さえとされるそうな', 4);
    rt.finish({}, 10);
  },

  lose(rt, big, small) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.objFail('main');
    rt.banner(big, small);
    rt.finish({}, 7);
  },

  update(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    KIT.backTick(rt);
    if (K1225SW21) for (const g of rt.army.groups) if (g.routed && g.count && !g.isPlayerSquad) for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.lastStand && (u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; }   // K1225SW21
    swRoomUp = isTouch && F.step === 2;
    // 11/29 10:40 K564：携帯の段2で、馬出の出撃を組み立てる間に共通の布陣の表（fujin_place.js の取っておきの備）が九人の備を一コマで立て、45.2秒に一コマ 39〜52ms（spawn 21ms・描かずの携帯の見なし）。
    //   出撃の二組が揃うまで（と揃った後の一秒）は、取っておきの備を立てるのを待たせる（揃ってから立つ・数は同じ）
    if (isTouch && F.step === 2 && (!F.sorties || F.sorties.length < 2 || F.sorties.some((g) => g._filling))) F._swFjHold = rt.t + 1;
    if (isTouch && F._swFjHold > rt.t) F._fjPendT = Math.max(F._fjPendT || 0, F._swFjHold);
    swMobileCap(rt, dt);
    swHatWarm(rt, dt);
    // 12/19 18時 クラウド suwahara の持ち主（act bot --mobile 1804 信長で出陣 204秒 breach「門破りの組の印に着いても六秒なにも起きない」K175）：
    //   本人が門破りの組の八m 内へ着いたら、組頭が答えて門へ掛かる（一度離れて十五m の外へ出てから又着いた時も、三十秒に一度まで）。?k1219sw10=0 で前
    if (K1219SW10 && F.step === 3 && F.ramLead) {
      const g = F.ramLead(), c = g.count ? g.center() : null, d = c ? Math.hypot(c.x - p.x, c.z - p.z) : 1e9;
      if (d > 15) F._ramAway = true;
      else if (d < 8 && F._ramAway !== false && rt.t > (F._ramSayT || 0)) {
        F._ramAway = false; F._ramSayT = rt.t + 30;
        rt.say('門破りの組頭', gatePct(F) > 60 ? '背は頼みましたぞ！　それ、門を打ち破れ！' : 'もう一息じゃ！　門が軋んでおるぞ、打てえっ！', 3);
        for (const u of g.units) u.aiT = 0;
      }
    }
    swWallKeep(rt);
    // 12/24 19時 クラウド suwahara の持ち主（act bot --mobile 1837 足軽 211〜231秒「行き先無し／敵の前で歩けず:騎馬の供@−6,−29」）：共通の騎馬の供（battle.js）は
    //   本人を追って土橋の脇の空堀の底へ下り、塀の向こうの敵を的にして底で立った。門の段・本曲輪の段は、底で行き先の無い味方（道すじを持つ assault の組は除く）を岸へ上げる。?k1224sw18=0 で前
    if (K1224SW18 && F.step >= 3 && rt.t > (F._swBedT || 0)) {
      F._swBedT = rt.t + 1;
      for (const g of rt.army.groups) {
        // 12/27 05時 クラウド suwahara の持ち主（描かずの探り prototype/tools/_sw_bed_probe.mjs：門の段に大久保組を土橋の東の空堀の底 (6〜10,−29) へ置くと、
        //   三人のうち旗持ちの二人が底に立ったまま三十秒動かなかった）：共通の城攻めの旗持ち（army_think.js の assault の旗持ち）は、組の真ん中から九m 内ならその場に立つので、
        //   組が土橋を渡る間も底に残った。底にいる城攻めの組の旗持ちは、一秒ごとに攻め口の道の点（SW3・SW2 の岸へ上がる点）を行き先に置き直して辿らせる。?k1227sw4=0 で前
        if (K1227SW4 && g.team === 0 && g.count && g.order === 'assault' && g.assault) { for (const u of g.units) if (u.alive && (u.stdHeld || u.banner) && !u.isPlayer && inMoatBed(u.pos.x, u.pos.z)) {
          const st = g.assault(u); if (!st || st.isStruct || !Number.isFinite(st.x)) continue;
          const q = u._swBedQ || (u._swBedQ = { x: 0, y: 0, z: 0 }); q.x = st.x; q.y = u.pos.y; q.z = st.z; u.moveTo = q; u.aiT = 1.5;   // 共通の旗持ちの考えが足を止める前に、一秒半ごとに道の点を置き直す（使い回しの点・毎コマの new でない）
        } }
        if (g.team !== 0 || !g.count || (g.order === 'assault' && g.assault)) continue;
        for (const u of g.units) {
          if (!u.alive || u.isPlayer || !inMoatBed(u.pos.x, u.pos.z)) continue;
          const v = u.vel ? Math.hypot(u.vel.x, u.vel.z) : 0;
          if (u.moveTo && v > 0.3) continue;
          if (u.target && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3) continue;
          u.target = null; u.moveTo = { x: Math.abs(u.pos.x) > 12 ? u.pos.x : (Math.sign(u.pos.x) || 1) * 14, y: u.pos.y, z: MOAT.z + MOAT.hw + 2.5 }; u.aiT = 1.5;   // 一秒に一度・底の者だけなので毎コマの new ではない
        }
      }
    }
    // 12/12 クラウド suwahara の持ち主：二の門が破れた後（本曲輪の段）は、塀の射手が城の奥へ退く作り（下の F.step = 4）なのに、
    //   全戦共通の塀の裏の鉄砲衆（K826・wall_volley.js autoWallGuns）が本人の近くの塀へ据え直され、信長で出陣の本人が三日月堀の縁で
    //   鉄砲287・弓69 を受けて倒れた（act bot --mobile 12/12 03:33 410秒 storm）。本曲輪の段は K826 を足さない（毎コマ・戦の定義の旗は段で決める）
    rt.def.noAutoWallGuns = F.step >= 4;
    if (F.step >= 4) swK826Off(rt);
    // 11/28 23時 クラウド suwahara の持ち主（K564）：道の始めの行軍の列（飾りの味方十八人）が門破りの段に本人の百m 後ろ (-2,121) で一点に十六人重なって止まった
    //   （携帯の act bot 足軽 141秒 breach）。鳶ヶ巣・天王寺と同じ手：45秒より後、列の誰もが本人の七十m の外なら列ごと外す
    { const mg = F.marchG;
      if (mg && !F._mgOff && rt.t > 45 && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      }
    }
    // 11/18 16:50 クラウド：櫓の中の守り（naka.js が近くの組から射手を移す「物見櫓の守り」）に移った隅櫓の射手は、組の傷の倍率 0.42 が外れて 1 のまま射ていた
    //   （描かずの試しで四人のうち二人ずつ。act bot が出撃の段に (±17,-13) で櫓の矢 71〜90 を受け 58・80秒で倒れた）。移った後も元の組と同じ倍率に
    // 11/29 クラウド suwahara の持ち主（K582）：布陣の表の「本曲輪の守り」は一塊が十三m 幅に並ぶので、塀の際の持ち場 (±22,-49) から東西の塀の外 (30〜35,-50〜-76) へ
    //   八人ほどはみ出して立ち、塀の外から内の敵を追って塀に押し付き重なり止まった（描かずの試し・携帯の act bot breach 121秒★★ (29,-35)）。立った時に塀の内へ寄せる
    //   （塊は何コマかに分けて兵が足されるので、兵ごとに一度だけ見る）
    for (const g of rt.army.groups) { if (g.team !== 1) continue; if (g._swIn == null) g._swIn = /本曲輪の守り/.test(g.name || ''); if (!g._swIn) continue;
      //   塀を越えて寄せると当たりで塀の外へ押し戻されたので、塀の外に立った兵は立てない（城の外の見えない所の数人・塀の内の兵は減らさない）
      let out = null; for (const o of g.units) if (!o._swIn && o.alive) { o._swIn = true; if (!inHon(o.pos.x, o.pos.z) || Math.abs(o.pos.x) > HON.x1 - 0.8 || o.pos.z < HON.z0 + 0.8) (out ||= []).push(o); }
      if (out) for (const o of out) { try { rt.army.despawn(o); } catch (e) { /* そのまま */ } } }
    if (!(F.twFixT > rt.t)) { F.twFixT = rt.t + 2; for (const g of rt.army.groups) if (g.team === 1 && g.interiorHold && /櫓の守り/.test(g.name || '')) { if (!(g.dmgMult <= 0.42)) g.dmgMult = 0.42; for (const o of g.units) if (o.type === 'bow' && o.dmg > 7) o.dmg = 7; }
      // 11/21 15:40 クラウド：布陣の表（fujin_layout.js の swT1・swT2）が足した武田の「本曲輪の守り」二組だけ本人への倍が 1 のままで、足軽の一突き26が一秒に三つ重なり
      //   枡形の内 (-2,-37) で命九割三分から五秒で倒れた（携帯の act bot storm 188秒・bot_act_mobile_1431_fall.md）。本曲輪の城兵（F.hon 0.4）と同じ重さに。味方との斬り合いの倍はそのまま
      for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の守り/.test(g.name || '')) { if (!(g.dmgMultPlayer <= 0.4)) g.dmgMultPlayer = 0.4;
        // 11/21 19:45 クラウド：矢玉は本人の倍（dmgMultPlayer）を見ないので、この二組の鉄砲は一発28のまま（携帯の act bot storm 191秒に命63→28・209秒に倒れた）。
        //   櫓・馬出・大手の射手（鉄砲0.38・弓0.6 に組の0.42）と同じく一本7までに
        for (const o of g.units) if ((o.type === 'gun' || o.type === 'bow') && o.dmg > 7) o.dmg = 7;
        // 11/21 21:55 クラウド：門の段にこの組（号令 attack）が塀の外の寄せ手を追って一の門の東の塀の内 (9,-34) に五人重なり止まった（携帯の act bot breach 131秒）。
        //   門の段からは本曲輪の城兵と同じ道すじ（honWay：空堀より外は追わず、枡形は門を通す）で動かす
        // 11/29 クラウド suwahara の持ち主：門の段より前も、共通の起こし（fujin_wake）で attack になった此の組が北の塀の外の囲みを追って、館の北から北の塀の際 (-6〜-18,-88.5) へ寄り押し付いた（描かずの試し 78〜107秒）。立った時から同じ道すじで動かす
        if (!g.swHonWay) { g.swHonWay = true; g.order = 'assault'; g.assault = (u) => honWay(rt, u); g.seekRange = 30; for (const o of g.units) o.aiT = 0; } }
      // 11/22 クラウド suwahara：本曲輪の城兵・奥の城兵の鉄砲も一発28のまま本人に届いた（携帯の act bot 足軽 storm 295秒 枡形 (1,-42) で命84→61、続く足軽と侍で倒れた）。同じく一本7までに
      for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の(奥の)?城兵/.test(g.name || '')) for (const o of g.units) if ((o.type === 'gun' || o.type === 'bow') && o.dmg > 7) o.dmg = 7;
      // 12/12 23時 クラウド suwahara の持ち主（22:45 の残り「172〜232秒に囲みの組が消える元」）：消えるのは間引きでなく討たれ（描かずの数え分け・150〜300秒の消しは敵だけ）。
      //   味方の死の元の一番は、門の段の K826 の塀の裏の鉄砲衆と、本曲輪の段の「本曲輪の守り」の鉄砲が塀越しに堀の際の囲みの組を撃つ弾（酒井の囲み 二 が守り 一 に84人・大久保忠佐の囲み 一 が鉄砲衆に31人）。
      //   城兵の刃と矢玉の味方への倍を、門の段からは本曲輪の城兵（F.hon 0.4）と同じ重さに。本人への重さは dmgMultPlayer で今のまま（弾は dmgMultPlayer/dmgMult で戻る）。
      //   塀の内から百m 内の兵を撃つ弾は K644 の「一発で倒す」で倍が効かず（直した後も守り 一 の鉄砲に44人）、此の組だけ共通の gunNoOneShot（youken H4）で一発の倒しを外す
      //   （塀の上の撃ち下ろしは狙いが粗く、寄せ手は竹束の陰。本人の弾・味方の鉄砲の一発の倒しはそのまま）。?k1212sw=0 で前
      if (K1212SW && F.step >= 3) for (const g of rt.army.groups) if (g.team === 1 && (g.k826 || /本曲輪の(守り|奥の城兵)/.test(g.name || '')) && !g.swAllyHalf) {
        g.swAllyHalf = true; g.gunNoOneShot = true; if (g.dmgMultPlayer == null) g.dmgMultPlayer = g.dmgMult ?? 1; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.4);
      }
      // 同じ持ち主：本曲輪の段に敵が 85→153 に膨らむ元は、上限で眠らせた（freeRoom）「本曲輪の守り」「本曲輪の城兵」の覚えを、本人が本曲輪へ寄ると共通の wakeSlept（real_focus.js）が起こすこと
      //   （描かずの数え 171→201秒：「今福浄閑の本曲輪の守り 二」6→38・「本曲輪の守り 二 一」0→36・同 二 二 0→25・呼び手はみな wakeSlept）。史実は二の門が破れて城兵が小山城へ落ちる所。
      //   二の門の後は城方の眠りの覚えを捨てる（今立っている兵はそのまま戦う）。?k1212sw=0 で前
      if (K1212SW && F.step >= 4) for (const g of rt.army.groups) if (g.team === 1 && g._wkSlept && /本曲輪/.test(g.name || '')) { g._rfBank = null; g._wkSlept = false; }
      // 12/12 クラウド suwahara の持ち主（act bot --mobile 04:39・04:48 の足軽の回が二度続けて storm 328・330秒に倒れた）：本人が本曲輪の外（空堀・馬出の際 (−15〜26,−13〜−25)）を
      //   歩く間に、塀の内の「本曲輪の守り」「本曲輪の奥の城兵」の鉄砲・弓が十三〜二十五m から揃って当て、命百から三十秒余りで倒した（二の門の後は塀の射手が奥へ退く作りの残り）。
      //   本曲輪の段で本人が塀の外にいる間だけ、この組の矢玉の本人への傷を半分に（塀の内へ入れば元どおり・味方への矢玉はそのまま）。?k1212sw=0 で前
      // 12/12 07時 同じ持ち主（描かずの足跡・足軽の回 seed3）：半分にしても、本曲輪の段に本人が受けた傷の一番と二番がこの二組の鉄砲（57・46）で、
      //   土橋と空堀の際 (−1〜15,−4〜−25) に居る二十秒で命69→11。塀の外の本人へは共通の「見えない撃ち手」と同じ 0.35 倍に
      if (K1212SW) { const pu = rt.player?.u, outHon = F.step === 4 && pu && pu.pos.z > HON.z1 + 1;
        for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の(守り|奥の城兵|城兵)/.test(g.name || '')) { const m = outHon ? 0.35 : null; if (g.gunMultPlayer !== m) g.gunMultPlayer = m;
          // 12/12 09時 同じ持ち主：gunMultPlayer は弾の重さ k の床（二割）と一発三割五分の止めに隠れて効かず、塀の外の本人へ一発13〜16が入り続けた
          //   （act bot --mobile 09:07 足軽 326秒 storm：馬出の際 (6〜9,−20〜−22) で本曲輪の守り 二 の鉄砲が十五m から 鉄砲91）。共通の gunCapPlayer で一発の止めを
          //   塀の外は三割五分×0.25（9）・本曲輪の段の塀の内は×0.5（17）に。味方への弾は変えない
          const cp = F.step === 4 ? (outHon ? 0.25 : 0.5) : null; if (g.gunCapPlayer !== cp) { if (cp == null) delete g.gunCapPlayer; else g.gunCapPlayer = cp; } }
        // 12/12 09時 同じ持ち主（07:16 の未・act bot --mobile 07:11 足軽 274秒 storm で倒れ）：本人が本曲輪の内へ入っても、此の組の鉄砲が十四〜十六m から撃ち続け
        //   （共通の持ち替えは三歩半の内だけ）槍の囲みと重なって倒した。城の内の乱戦では筒を置いて脇差で斬り合う形に＝本人の十八m 内の此の組の鉄砲は脇差を抜く
        //   （六m 内に敵がいなくなれば共通の pickGun で筒を拾い直す）。塀の外の本人・味方への弾はそのまま。?k1212sw=0 で前
        // 12/12 09:20 同じ持ち主（act bot --mobile 09:14 信長で出陣 102秒 breach で倒れ）：出撃・門の段に「馬出の出撃」と K826 の塀の裏の鉄砲衆の弾が
        //   一発34（三割五分の止めそのまま）で本人へ二度入り命120→29。此の二組の本人への弾の一発の止めを半分（17）に。味方への弾・刃はそのまま
        // 12/25 00:40 クラウド suwahara の持ち主（act bot --mobile 0032 足軽 95秒 sortie で倒れ・鉄砲122）：柵の内の「馬出の守り」の弾が一発22〜23で
        //   背から入り命79→11。此の組も出撃・門の段は同じ半分の止めに。味方への弾はそのまま・?k1225sw1=0 で前
        { const cp2 = F.step === 2 || F.step === 3 ? 0.5 : null;
          for (const g of rt.army.groups) if (g.team === 1 && (g.k826 || g.name === '馬出の出撃' || (K1225SW1 && g === F.umaG)) && g.gunCapPlayer !== cp2) { if (cp2 == null) delete g.gunCapPlayer; else g.gunCapPlayer = cp2; } }
        if (F.step === 4 && pu && pu.alive !== false && inHon(pu.pos.x, pu.pos.z)) for (const g of rt.army.groups) if (g.team === 1 && /本曲輪の(守り|奥の城兵|城兵)/.test(g.name || '') && !g.routed)
          for (const o of g.units) if (o.alive && o.type === 'gun' && !o.sidearm && !o.fleeing && !o.mounted && Math.abs(o.pos.x - pu.pos.x) < 18 && Math.abs(o.pos.z - pu.pos.z) < 18 && (o.pos.x - pu.pos.x) ** 2 + (o.pos.z - pu.pos.z) ** 2 < 324) { try { rt.army.drawSidearm(o); } catch (e) { /* そのまま */ } } } }   // 右の櫓の鉄砲は中で弓に持ち替えても鉄砲の傷 20.7 のまま（描かずの試しで本人へ一本 13.5）。弓の傷にそろえる
    // 11/18 16:55 クラウド：出撃の段は城兵が堀の外で味方と斬り合うので、塀・柵の上からの筋書きの矢と石（siege_feel.js の一本9・組の倍率なし）は放たない
    //   （描かずの試しで本人へ届く矢の多くがこれ・一本13.5。act bot が出撃の段に 58・80・87秒で倒れた）。櫓と馬出の本物の射手は射続ける
    // 12/12 09時 クラウド suwahara の持ち主（act bot --mobile 09:37 足軽 392秒 storm：本曲輪の外の土橋の際 (−4〜−9,−9) に立つ本人へ、塀の上の
    //   筋書きの矢と石（組の倍率なし・撃ち手は本曲輪の奥の城兵の足軽）が二十二m から一秒に一つ当たり、命四十六から十秒で倒れた）。本曲輪の段は二の門が破れて
    //   塀の射手が奥へ退く作りなので、本人が本曲輪の外にいる間は塀の上からの筋書きの矢と石を放たない（本物の射手はそのまま）。?k1212sw=0 で前
    F.noVolley = F.step === 2 || K1212SW && F.step === 4 && !!rt.player?.u && rt.player.u.pos.z > HON.z1 + 1;
    // 櫓の射手は櫓の床に立たせる
    for (const u of F.towerU) {
      const y = rt.world.heightAt(u.tower.x, u.tower.z) + DECK() + 0.08;
      u.mesh.position.y = u.alive ? y : y - 0.1;
    }
    if (F.ending) { if (K1228SW2) swStdTick(rt, F); return; }
    // K358：搦手から回った城兵が一人二人になったら、城へ逃げ戻る（残り一人を追って門破りの段が350秒止まっていた）
    // 11/19 cloud-15 の見回り（196秒・西の搦手の城兵五人が堀沿い (-47,-5) で重なって止まる）：回り込みは七十秒まで。過ぎれば城へ逃げ戻る
    // 12/05 11:00 クラウド suwahara の持ち主：二組目（東）が出ると F.flank が差し替わり、一組目（西）の残りは七十秒・二人の退きから外れて、門の外で戦い続けた。出た組を皆見る
    for (const q of F.flanks || []) if (!gone(q) && (rt.t - (q._t0 || rt.t) > 70 || q.count <= 2)) routNow(rt, q);
    // 馬出は五秒の射撃と七秒の支度を繰り返す。斉射の後に前進・退避できる間を残す。
    // 放たれた矢玉と、接近した相手への白兵戦は共通の判定に任せる。
    F.umaG.fire = rt.t % 12 < 5;
    // 11/18 クラウドし：寄せの備（門破り・大久保組・左右の先手）の旗持ちは、assault の号令では湧いた所（持ち場の元）に残り、
    //   門破りの後続の旗が一本ずつ陣の前 (-18,40) に二百秒立ち尽くした（act bot の止まり・描かずの試し）。二秒ごとに持ち場を仲間の塊へ移し、仲間が尽きた旗は槍を取って門へ
    swStdTick(rt, F);
    // 散開したか
    if (K1225SW24) {
      const on = F.step === 1 && rt.squadGroups.some((g) => g.formation === 'loose');
      F.looseOn = on;
      if (on && !F.looseSaid) { F.looseSaid = true; rt.say('大久保忠世', 'それでよい。間を空けたまま、堀の際まで寄せよ', 3); }
    } else if (F.step >= 1 && !F.looseDone && rt.squadGroups.some((g) => g.formation === 'loose')) {
      F.looseDone = true; rt.objDone('loose');
      rt.award((t) => t.side.push('組を散開させた'), '副任務：組を散開させた');
      rt.say('大久保忠世', 'それでよい。間を空ければ、鉄砲一発で二人は倒れぬ', 3);
    }
    // 11/17 検品（kenpin/suwahara_3koma.jpg）：出撃と門の段で組が三人まで減り、244〜454秒は本人のまわりに一、二人（散歩に見えた）。
    //   組が五人を割ったら、大久保組の後ろから新手の槍を組に入れる（二度まで・三十秒あける）。名簿の者でなく、寄せ手の足軽を預かる
    // 11/18 クラウドし：出撃の段から先は大久保組が後ろにいる。本人の組は崩れて逃げ散らない（act bot：門の段 214〜230秒で組の全員が逃げ、本人から二百m 離れた・天王寺と同じ手）
    if (F.step >= 2) for (const g of rt.squadGroups) if (g.count && !g.noRout) { g.noRout = true; g.routed = false; }
    // 11/18 22:55 クラウド：新手を待つ三十秒の間に残りの数人が一度に討たれると、新手が残っているのに「組、潰える」で負けた（描く流し storm 230秒）。
    //   組の全員が討たれた時は、三十秒を待たず新手を回す（負けは三度の新手を使い切った後だけ）
    const wiped = rt.squad.length && !rt.squad.some((s) => s.alive);
    // 11/22 クラウド suwahara：足軽で出た回、本曲輪の段で三度の新手を使い切った後に組が潰えて負けた（携帯の act bot storm 311秒・09:45 の回も storm 299秒で倒れ）。本曲輪では大久保組からあと二度まで回す
    const reinfMax = F.step === 4 ? 5 : 3;
    if (F.step >= 2 && F.step <= 4 && rt.squad.length && (F.reinf || 0) < reinfMax && (rt.t > (F.reinfT || 0) || wiped)) {   // 三度まで（組が崩れて逃げなくなった分、本曲輪で潰えた回があった）
      // 11/18 クラウドし：逃げた兵も生きていると数え、組が崩れて五人とも逃げた時（act bot 230秒 storm の前）に新手が来なかった。逃げていない者だけを数える
      // 12/26 04:45 UTC クラウド suwahara の持ち主（act bot --mobile 0347 ★ 号令「続け」で組の七人が後傷のまま）：後傷・手負い・倒れかけは逃げていなくても動けない。
      //   動ける者だけを数え、動けない者が組の六割を越えたら五人いても新手を回し、動けない名無しの者は組の名簿から外す（消さない・ただの退く味方）。?k1226sw6=0 で前
      const able = (s) => s.alive && !s.fleeing && !(K1226SW6 && (s.rearWound || s.woundOut || s.downed || s.dying));
      const alive = rt.squad.filter(able).length;
      const outN = K1226SW6 ? rt.squad.filter((s) => s.alive && !s.isPlayer && !able(s)).length : 0;
      if (alive < 5 || outN >= 3 && outN >= (outN + alive) * 0.6) {
        if (K1226SW6) for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && !u.isPlayer && !u.roster && !able(u)) rt.squad.splice(i, 1); }
        F.reinf = (F.reinf || 0) + 1; F.reinfT = rt.t + 30;
        const back = { x: p.x + (Math.random() - 0.5) * 4, z: p.z + 7 };
        rt.makeSquad(back, Math.PI, [{ kind: 'spear', n: Math.min(8, 12 - alive), members: [] }]);
        rt.say('大久保忠世', `${nm(rt)}の組が細った。わしの組から槍を回す、率いて行け`, 3.5);
      }
    }
    // 12/23 19時 クラウド suwahara の持ち主（天王寺の関所 ✕ 点64：段2 出撃・段3 門の段の本人の百m 内の味方 22〜23・敵 77〜97／物差し 天王寺 味116 敵29）：
    //   上限 150 を本人から百m より遠い敵（搦手を回る城兵・奥の守り）と遠い本陣が取り、囲みの組が削れた後に味方が足されなかった。
    //   段2・段3 の間、十五秒ごとに本人の百m 内の味方が六十人を割ったら、上限の空きと百m より遠く斬り合わない敵か本曲輪の奥で控える城兵（十五人は残す。百m 内の敵は物差しの三倍）を外した分で、六〜十人の「徳川の後詰」を本人の後ろの野から寄せる（山は増やさない）。?k1223sw11=0 で前
    // 12/25 07時 クラウド suwahara の持ち主（K1225SW23・⑥の写真と描かずの跡 _tr2：本曲輪の段 199〜560秒に本人の百m 内の味方 50→6、敵 30→110＝浄閑の囲みに徳川が六人しか見えない）：
    //   上の後詰を本曲輪の段（浄閑の生きている間）にも回す。段4 は味方が三十人を割ったら・別の数えで八度まで・出したら四十秒あける。出す所・数・外す敵の選び方は同じ。?k1225sw23=0 で前
    if (K1223SW11 && (F.step === 2 || F.step === 3 || (K1225SW23 && F.step === 4 && F.jokan?.alive)) && rt.t > (F._swBackT || 0) && rt.player?.u) {
      const s4 = F.step === 4, BK = s4 ? '_swBackN4' : '_swBackN', TH = s4 ? 30 : 60, NB = s4 ? 8 : 6;
      F._swBackT = rt.t + 15;
      const me = rt.player.u, dd = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      let near = 0, tot = 0; for (const u of rt.army.units) { if (!u.alive || u.gone || u.type === 'porter') continue; tot++; if (u.team === me.team && !u.isPlayer && !u.civ && !u.isCourier && dd(u) < 100) near++; }
      const far = near < TH && (F[BK] || 0) < NB ? rt.army.units.filter((u) => u.alive && !u.gone && u.team !== me.team && !u.name && u.type !== 'busho' && !u.tower && !u.isStruct && !u.target && !u.atk && !(K1224SW && u.group?.name === '搦手の城兵') && (dd(u) > 100 || u.group?.name === '本曲輪の城兵' && u.group.units.filter((o) => o.alive && !o.gone).length > 15)).sort((a, b) => dd(b) - dd(a)).slice(0, 10) : [];
      const n = near < TH ? Math.min(10, far.length + Math.max(0, realCapOf(rt.def) - tot)) : 0;
      if (n >= 6 && (F[BK] || 0) < NB) {
        for (const u of far.slice(0, Math.max(0, n - Math.max(0, realCapOf(rt.def) - tot)))) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
        F[BK] = (F[BK] || 0) + 1; if (s4) F._swBackT = rt.t + 40;   // 本曲輪の段は四十秒おき（逆寄せの終わりまで細く続ける）
        const sx = me.pos.x < 0 ? -1 : 1, az = Math.max(me.pos.z + 18, 6);
        const g = allyGroup(rt, { faction: 'tokugawa', name: '徳川の後詰', anchor: { x: me.pos.x + sx * 4, z: az }, facing: Math.PI, width: 5, aggro: 10, order: 'attack', seekRange: 60, capKeep: n, fixed: true, queue: true },
          [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: n - 1 }]);
        g.capKeep = n; g.fixed = false;   // 本人の後ろ（カメラの背）の野から出す（hiddenFrom の陣の奥 (0,165) からだと着く前に段が終わった）
        (F._swBacks = F._swBacks || []).push(g);
        if (F[BK] === 1) rt.say('大久保忠世', s4 ? '後詰を本曲輪へ回せ！　城将を囲め！' : '後詰を呼んだ！　皆、押し出せ！', 3);
      }
    }
    // 後詰は出撃の段は野で斬り合い、門の段からは大久保組と同じ門への道すじ、本曲輪の段は浄閑への道すじで進む
    //   （act bot --mobile 1957 足軽：attack のままだと門の段に馬出の内 (−5,−19) で塀の向こうの敵を見て「着いて待つ」が五回）
    if (K1223SW11 && F._swBacks && F.step >= 3 && rt.t > (F._swBackR || 0)) { F._swBackR = rt.t + 2;
      for (const g of F._swBacks) {
        if (!g.count || g._swStep === F.step) continue;
        g._swStep = F.step; g.order = 'assault'; g.aggro = 7; g.dest = null; g.stay = false; g.onArrive = null; g._far = false;
        g.assault = F.step >= 4 ? (u) => routeU(rt, u, F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center()) : (u) => (F.okuboG?.assault ? F.okuboG.assault(u) : routeU(rt, u, { x: 0, z: -44 }));
        for (const u of g.units) if (u.alive) u.aiT = 0;
      }
    }
    if (F.step === 1) {
      const d = Math.hypot(p.x - EDGE.x, p.z - EDGE.z);
      rt.objProgress('main', `あと ${Math.max(0, Math.round(d - EDGE.r))}m`);
      if ((d < EDGE.r && rt.t - F.stepT > 12) || (rt.t - F.stepT > 50 && (!K1211SW || d < EDGE.r + 30))) {
        if (K1225SW24) {
          F.edgeReached = d < EDGE.r + 4;
          if (F.edgeReached && F.looseOn) {
            F.looseDone = true; rt.objDone('loose');
            rt.award((t) => t.side.push('組を散開させた'), '副任務：散開して堀の際まで寄せた');
            rt.say('大久保忠世', '一人も固まらずに寄せたな。間を空ければ、鉄砲一発で二人は倒れぬ', 3);
          } else rt.objFail('loose');
        } else if (!F.looseDone) rt.objFail('loose');
        this.sortie(rt);
      }
    }
    if (F.step === 2 && F.sorties) {
      const live = F.sorties.reduce((a, g) => a + (gone(g) ? 0 : g.count), 0);
      rt.objProgress('main', `打って出た敵 ${live}人`);
      const t = rt.t - F.stepT;
      if (F.sorties.every((g) => !g._filling && gone(g))) this.breach(rt, true);
      // 12/24 04時 クラウド suwahara の持ち主（act bot --mobile 0437 足軽 sortie 33〜540秒〔失〕「行けず 打って出た敵・崩れかけ（最も近づけたのは32m）」）：本人は馬出の東 (20,−12) で
      //   六人討ったが、打って出た敵の残りは馬出の内か堀へ退いて三十m より先に籠り、遊び手は馬出の内・三日月堀の底へは追わない（1760行）ので二人討つも二十五m も満たせず、日暮れまで段が進まなかった。
      //   残りが皆 届かない所（馬出の内・三日月堀・塀の内・空堀より北）にいて、本人が馬出の四十五m 内なら、城兵が馬出へ引き揚げたとして先へ。?k1224sw7=0 で前
      else if (t > 110 && (!K1211SW || (F.pk || 0) - (F.pk2 ?? (F.pk2 = F.pk || 0)) >= 2 || F.sorties.some((g) => !gone(g) && g.units.some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25))
        || (K1224SW7 && Math.hypot(p.x - UMA.x, p.z - UMA.z) < 45 && F.sorties.every((g) => gone(g) || g.units.every((u) => !u.alive || u.fleeing || inUma(u.pos.x, u.pos.z) || inMika(u.pos.x, u.pos.z) || inHon(u.pos.x, u.pos.z) || u.pos.z < MOAT.z + MOAT.hw + 0.5))))) {
        // 押し返しきれないまま長引いたら、城兵は馬出へ引き揚げる（先へ進めるように）
        for (const g of F.sorties) { g.noRout = false; g.morale = 0; }
        this.breach(rt, false);
      }
    }
    // K358：門の段が七十秒を過ぎても櫓が残れば、大久保組の鉄砲衆が櫓を撃ち黙らせる（act bot が櫓の矢と弾を浴び続けて倒れた）
    if (F.step >= 3 && !F.towersDone && rt.t - F.stepT > 70 && !F.towerShot) {
      F.towerShot = true;
      rt.say('大久保忠世', '鉄砲衆、隅櫓を撃て！　射手を黙らせよ！', 3);
      if (K1225SW24) { F.towersDone = true; rt.unmark('tw0'); rt.unmark('tw1'); rt.objFail('towers'); }
      // 12/05 クラウド suwahara の持ち主：K708 の後は army.kill が「本物の当たり」でないと倒さず、櫓の中の射手は塀と櫓の板に遮られて撃てる者が居ないので、
      //   八人とも本曲輪の段の終わりまで櫓で射続け、赤い印も残った（描かずの試し 0〜260秒 alive 8 のまま・act bot「行けず 173秒 隅櫓の射手 2人」）。斉射を浴びた射手は櫓を捨てて降りる（討ち取りにしない）
      rt.after(2, () => { sfx('volley', 0.9); for (const u of F.towerU) if (u.alive) rt.army.despawn(u); });
    }
    if (F.step >= 3 && !F.towersDone) {
      const left = F.towerU.filter((u) => u.alive).length;
      rt.objProgress('towers', `残り ${left}/${F.towerU.length}人`);
      if (!left) {
        F.towersDone = true;
        rt.objDone('towers'); rt.unmark('tw0'); rt.unmark('tw1');
        rt.award((t) => t.side.push('隅櫓の射手を黙らせた'), '副任務：隅櫓の射手を黙らせた');
        rt.say('大久保忠世', '櫓が黙ったぞ！　門破りの者ども、今のうちに叩け！', 3.5);
        F.ramBoost = true;
        for (const g of F.rams) for (const u of g.units) u.dmg *= 1.5;
      }
      for (let i = 0; i < TOWERS.length; i++) if (!F.towerU.some((u) => u.alive && u.tower.x === TOWERS[i][0])) rt.unmark('tw' + i);
    }
    if (F.step === 3) {
      // 大久保の槍組は本人の左右に並ぶ（二秒ごとに持ち場を本人の横へ移す。背に置くとカメラの後ろに隠れて写らなかった）
      if (F.escortG && !gone(F.escortG) && rt.t > (F.escortT || 0)) {
        F.escortT = rt.t + 2;
        const P0 = escortAt(rt, -1);
        F.escortG.anchor = { x: P0.x, z: P0.z }; F.escortG.order = 'hold'; F.escortG.dest = null;
      }
      rt.objProgress('main', `${gateName(F)} ${gatePct(F)}% ・ 門破り ${ramCount(F)}人`);
      // 11/18 クラウド：act bot「門破りの組の印に着いても6秒なにも起きない」（K175）。組のそばへ来たら、門破りの者が声を掛けて後ろの組も門へ駆け出す（三十秒に一度まで）
      // 12/05 10:55 クラウド suwahara の持ち主：三十秒の間に二度目に印へ着くと何も起きなかった（act bot --mobile 信長で出陣 117秒「門破りの組（8人）」6秒）。
      //   声は印と同じ組（F.ram が残っていればそれ・尽きれば最後の組）のそばで、十五秒に一度まで
      { const P = rt.player.u, R0 = K1219SW && F.ramLead ? (ramCount(F) ? F.ramLead() : null) : F.ram && F.ram.count ? F.ram : ([...F.rams].reverse().find((g) => g.count) || null), c = R0 && R0.center();
        // 12/05 16:10 クラウド suwahara の持ち主：bot の「着いた」は印から十一m 内。七m の輪と十五秒の待ちでは、前の声から十五秒たたぬ間に印へ着き直すと六秒なにも起きなかった
        //   （act bot --mobile 信長で出陣 103〜109秒「門破りの組（8人）」）。輪は十一m に、輪へ入り直した時は前の声から五秒たてば声を出す
        const dR = c ? Math.hypot(P.pos.x - c.x, P.pos.z - c.z) : 99, enter = dR < 11 && !F.ramNear;
        F.ramNear = dR < 13 && (F.ramNear || dR < 11);
        // 12/20 05時 クラウド suwahara の持ち主（act bot --mobile 0444 信長で出陣 299秒 breach「門破りの組（13人）」六秒なにも起きない★★）：
        //   本人が組の十一〜十三m に居続けたまま組が五m 動いて十m 内へ来直すと、輪へ入り直した扱いにならず十五秒の待ちで黙っていた。
        //   組の居所（五m の升）が前の声の時と変わって十m 内なら、前の声から五秒で声を掛ける（文は三つを回し、同じ文は八秒より空く）。?k1220sw4=0 で前
        const cell = c ? `${Math.round(c.x / 5)},${Math.round(c.z / 5)}` : '', moved = K1220SW4 && c && dR < 10 && cell !== F._ramVoiceCell && rt.t > (F.ramMetT ?? -99) - 10;
        if (c && dR < 11 && (rt.t > (F.ramMetT ?? -99) || enter && rt.t > (F.ramMetT ?? -99) - 10 || moved)) {
          F.ramMetT = rt.t + 15; F._ramVoiceCell = cell;
          rt.say('門破りの足軽', K1220SW4 ? ['かたじけない！　門はわしらが打ち破る。脇から来る城兵を頼みますぞ', '来てくだされたか！　皆、もうひと押しじゃ！', '槌を揃えよ！　せーの、それっ！'][(F.ramMetN = (F.ramMetN || 0) + 1) % 3] : (F.ramMetN = (F.ramMetN || 0) + 1) % 2 ? 'かたじけない！　門はわしらが打ち破る。脇から来る城兵を頼みますぞ' : '来てくだされたか！　皆、もうひと押しじゃ！', 3.5);
          rt.army.play('shout', c, 1.5);
          for (const g of F.rams) if (g.count) for (const u of g.units) u.aiT = 0;
        } }
      // 門破りが減ったら、後ろから次の者が駆けつける（止まらないように。三度まで）
      // 11/18 cloud-34 の見回り（162秒に門破り1人・本人の組は39m 離れ本人が野にひとり）：門破りは竹束と楯で固く（1.8→3）。十二人で次の組を呼ぶと本人が倒れる回が増えたので八人のまま
      if (ramCount(F) < 8 && rt.t > F.ramNextT && F.ramWaves < 8) {   // K358：三度で尽きると門の段が止まった（bot 190秒から先へ進まず）
        F.ramWaves++; F.ramNextT = rt.t + 30;
        rt.say('大久保忠世', '門破りが減った！　次の者、行けっ！', 3);
        // 11/29 K564：十二人を一コマで作ると 34ms の跳ね（携帯の見なし 136秒）。一コマ二人ずつ組み立て、そろってから勢いを足す
        const g = allyGroup(rt, { faction: 'tokugawa', name: '門破りの組', anchor: { x: -16, z: 40 }, facing: Math.PI, width: 5, aggro: 3, noRout: true, order: 'assault',
          queue: (gg) => { if (F.ramBoost) for (const u of gg.units) u.dmg *= 1.5; } },
          [{ type: 'ashigaru', n: 12, o: { hat: 'jingasa_n' } }]);
        // 12/23 08時：K1270 の上限 150 で次の門破りの組（十二人）が二人だけ出て、信長で出陣の門の段が三百十秒かかり日暮れ失敗（act bot --mobile 0813-2）。十二人出す。?k1223sw6=0 で前
        if (K1223SW6) g.capKeep = 12;
        g.assault = (K1219SW5 && F.ramAssault) || F.ram.assault; g.defMult = 3;
        if (K1225SW34) g.directOrders = true;
        F.rams.push(g);
      }
      // 12/25 16時 クラウド suwahara の持ち主（描かずの探り _sw_fight_probe 145秒：東の搦手の城兵十人が (31,−57)→(31,−61) と二十五秒で四m しか進まず、
      //   本曲輪の東の塀の外で止まって門の段の本人にも門破りにも届かなかった）：狙いへ真っすぐ寄ると本曲輪の脇の塀に押し付く。組の真ん中が本曲輪の脇の外（|x|>29・z<−24）にいる間は
      //   塀の外を南へ回り、空堀の端の外 (±41,−22) を経てから狙いへ（route の外の筋）。抜けたら前の attack・focus に戻す。回る道が長いので東の組は一の門が七割を切ったら立てる（前は四割）。?k1225sw31=0 で前
      if (K1225SW31 && rt.t > (F._flWayT || 0)) { F._flWayT = rt.t + 0.5;
        for (const g of F.flanks || []) {
          if (gone(g)) continue;
          const c = g.center(), side = Math.abs(c.x) > 29 && c.z < -24 && c.z > HON.z0 - 12;
          if (side && g.order !== 'assault') {
            const sx = Math.sign(c.x) || 1;
            g._flOrd = g.order; g.order = 'assault'; g.fixed = false; g.dest = null; g.onArrive = null;
            g.assault = (u) => { const x = u.pos.x, z = u.pos.z;
              // 12/26 16時半 クラウド suwahara の持ち主（描かずの探り _sw_fight_probe 130〜160秒：西の搦手の九人が (−34,−40) に三十秒立ったまま）：南へ寄る先を HON.z1−3（z −37）に留めると、
              //   次の筋へ移る z≧HON.z1−1（−35）に届かず、組が z −37 の際で止まった。寄る先を本曲輪の南の辺の外（HON.z1+1）までにする。?k1226sw15=0 で前
              if (z < HON.z1 - 1) return { x: sx * 37, z: Math.min(z + 8, K1226SW15 ? HON.z1 + 1 : HON.z1 - 3) };
              if (z < -24 && Math.abs(x) > 5) return { x: sx * 41, z: -21 };
              const f = g.focus; return f && f.alive ? routeU(rt, u, { x: f.pos.x, z: f.pos.z }) : { x: sx * 30, z: -16 }; };
            for (const u of g.units) if (u.alive) { u.aiT = 0; if (u.target && !u.target.isPlayer && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 8) u.target = null; }
          } else if (!side && g.order === 'assault' && g._flOrd) { g.order = g._flOrd; g._flOrd = null; g.assault = null; for (const u of g.units) if (u.alive) u.aiT = 0; }
        }
      }
      // 狙った門破りが倒れても、主人公の追撃へ転じず次の門破りを狙う。
      for (const g of F.flanks || []) {
        if (gone(g) || (g.focus && g.focus.alive && !g.focus.fleeing)) continue;
        let next = K1224SW ? swFlankFocus(rt, g) : null;
        if (next) { g.focus = next; for (const u of g.units) { u.target = null; u.aiT = 0; } continue; }
        for (const r of F.rams) {
          next = r.units.find((u) => u.alive && !u.fleeing);
          if (next) break;
        }
        if (!next) continue;
        g.focus = next;
        for (const u of g.units) { u.target = null; u.aiT = 0; }
      }
      // 12/05 14:05 クラウド suwahara の持ち主：門破りの組の一人が、塀の向こうの二十m 余り先の城兵（本曲輪の内 (10〜12,-35〜-38)）を狙いに持ったまま、
      //   馬出の南の際 (0〜-1,-7〜-8) で四十秒余り速さ0で立ち、門へ行かなかった（描かずの足跡 120〜144秒・act bot「塀に塞がれ:門破りの組」）。門破りは六m より遠い兵の狙いを捨てて道すじへ（門の狙いは残す）
      for (const r of F.rams) for (const u of r.units) if (u.alive && u.target && u.target.pos && !u.target.isStruct && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 6) u.target = null;
      // 12/19 クラウド suwahara の持ち主（act bot --mobile 03:36・03:45 足軽と信長で出陣 各一戦が門の段のまま日暮れ）：門破りの組が陣の前 (−14,20) で attack・
      //   門の前 (−4〜7,−28〜−32) で move に替わって「塀に塞がれ」のまま立ち、九十秒だれも門を打たなかった（共通の起こし・寄せ直しが order を書き換える）。
      //   門の段の間は、門破りの組を毎秒 assault（門への道すじ）へ戻す。?k1219sw=0 で前
      if (K1219SW && rt.t > (F.ramFixT || 0)) { F.ramFixT = rt.t + 1;
        const RA = (K1219SW5 && F.ramAssault) || F.ram.assault; for (const r of F.rams) if (r.count && (r.order !== 'assault' || r.assault !== RA)) { r.order = 'assault'; r.assault = RA; r.dest = null; r.onArrive = null; r.stay = false; r._far = false; r.fixed = false; for (const u of r.units) u.aiT = 0; } }
      if (F.flank && gone(F.flank) && !F.flank.done) { F.flank.done = true; rt.unmark('flank'); rt.say('大久保忠世', '搦手の者を追い払ったか。門はもうすぐじゃ！', 3); }
      // 12/25 16時半 クラウド suwahara の持ち主（act bot 1452 門の段の本人の討0・感想「簡単すぎ」・K1497）：東の搦手は門が四割を切ってから立ち、本人の前へ来るまで四十秒かかった
      //   （描かずの探り 170〜210秒）。同じ刻の別の持ち主の K1225SW31（七割で立てる・脇の外を回る）に重ね、西の搦手が退いた（討たれた・崩れた）時にも立てて、
      //   門の段の間に本人が骨を折る相手を切らさない（狙いは本人と大久保の槍組・門破りは減らさない）。?k1225sw32=0 で前
      // 12/26 17時半 クラウド suwahara の持ち主（描かずの探り _sw_fight_probe 110〜190秒：西の搦手が退いた百四十秒ごろに東の搦手が立ち、百五十秒に本曲輪の東の脇 (38,−55) を回る途中、
      //   百六十秒ごろ門が破れて退き、本人に一度も届かなかった＝16:50 の行の【未】）：東は回り道が七十m 余りあるので、西の搦手が立って二十秒でも立てる。?k1226sw16=0 で前
      if ((!F.gate.alive || gatePct(F) <= (K1225SW31 ? 70 : 40) || (K1225SW32 && F.flank?.done) || (K1226SW16 && F.flank && rt.t - (F.flank._t0 ?? rt.t) > 20)) && !F.flank2) { F.flank2 = true; this.flankers(rt, true); }
      // K358：門破りの後続が本物の兵の枠で空になり、門が一度も打たれず段が止まった。百秒を過ぎたら大久保組の大槌が門を打ち続ける（門ごとに一分半ほど）
      if (rt.t - F.stepT > 70) { const gt = curGate(F); if (gt && gt.alive && (!K1211SW || (K1224SW13 && rt.t - F.stepT > 150) || Math.hypot(p.x - (gt === F.gate ? GATE : GATE2).x, p.z - (gt === F.gate ? GATE : GATE2).z) < 35)) { if (!F.malletSaid) { F.malletSaid = true; rt.say('大久保忠世', '大槌を持て！　門を打ち破れ！', 3); } rt.army.damage(gt, 90 * dt, null, { kind: 'gateWork' }); } }
      if (K1226SWM && !F.swmDone && !F.gate.alive && F.gate2.alive) {
        const floor = F.gate2.maxHp * 0.25;
        const foes = [F.masuG, ...(F.flanks || [])].some((g) => g && g.units.some((u) => u.alive && !u.fleeing));
        if ((rt.stats?.kills || 0) - (F.swmK0 || 0) >= SWM_NEED || !foes || (F.swmT && rt.t - F.swmT > 90)) F.swmDone = true;
        else if (F.gate2.hp < floor) {
          F.gate2.hp = floor;
          if (!F.swmT) { F.swmT = rt.t; rt.say('大久保忠世', '枡形の敵を斬れ！　背が空かねば門は破れぬ！', 3.5); }
        }
      }
    }
    if (F.step === 4) {
      // 12/23 17時 クラウド suwahara の持ち主（act bot --mobile 1725 足軽 storm 221〜301秒「行き先無し:酒井忠次の囲み 二@2,6」・11:20 の行の②と同じ所）：
      //   布陣の表の囲みの組は order=attack のまま討たれて数人に減ると、陣の前 (0,6) へ下がって届く敵が無く立った。本曲輪の段の間、馬出より南（z>−10）に
      //   六人以下で残り、二十五m 内に敵のいない囲みの組は、本曲輪の道すじ（routeU）で浄閑へ寄せる。囲みの持ち場にいる組（城の脇・奥）は前のまま。?k1223sw10=0 で前
      if (K1223SW10 && rt.t > (F.sw10T || 0)) { F.sw10T = rt.t + 2;
        const sq = new Set(rt.squadGroups || []);
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g.count > 6 || sq.has(g) || g.order !== 'attack' || g.routed || !/の囲み/.test(g.name || '') || g._sw10) continue;
          const us = g.units.filter((u) => u.alive && !u.fleeing);
          // 12/24 04時 クラウド suwahara の持ち主（act bot --mobile 0427 storm 221〜396秒「行き先無し／着いて待つ:徳川の東の囲み 一@35,−39」一人が百七十五秒）：
          //   城の脇（塀の外・空堀より北）の囲みの組が討たれて三人以下に減ると、塀の内の隅櫓の射手を狙ったまま届かず立った。十五秒動かない時は、
          //   空堀の南の岸の外の角 (±41,−23) を回して本曲輪の道すじで浄閑へ寄せる。?k1224sw6=0 で前
          const side = K1224SW6 && g.count <= 3 && us.length && us.every((u) => Math.abs(u.pos.x) > HON.x1 + 0.5 && u.pos.z < MOAT.z - MOAT.hw && !u.target);
          if (side) { const c = g.center(); if (!g._sw2P || Math.hypot(c.x - g._sw2P.x, c.z - g._sw2P.z) > 1.5) { g._sw2P = { x: c.x, z: c.z }; g._sw2T = rt.t; } }
          if (side && rt.t - g._sw2T >= 15) {
            g._sw10 = true; g.order = 'assault'; g.aggro = 9; g.dest = null; g.stay = false; g.fixed = false; g._far = false; g.focus = null; g.noAI = false;
            g.assault = (u) => (Math.abs(u.pos.x) > HON.x1 + 0.5 && u.pos.z < MOAT.z + MOAT.hw + 1.5 ? { x: Math.sign(u.pos.x) * 41, z: MOAT.z + MOAT.hw + 2.5 } : routeU(rt, u, F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center()));
            for (const u of us) u.aiT = 0;
            continue;
          }
          if (!us.length || us.some((u) => u.pos.z < -10 || u.target)) continue;
          g._sw10 = true; g.order = 'assault'; g.aggro = 9; g.dest = null; g.stay = false; g.fixed = false; g._far = false;
          g.assault = (u) => routeU(rt, u, F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center());
          for (const u of us) u.aiT = 0;
        }
      }
      // 11/18 クラウドし：今福浄閑に付く旗本の輪（taisho_guard.js の名の無い組・侍五人）が、寄った本人を枡形から馬出の前 (0,-11) まで追い、
      //   倍の掛からない一太刀31ずつで倒した（act bot 296・383秒、「侍」の傷の持ち主が空）。浄閑の旗本と同じ重さにし、空堀より外へは追わせない
      const rg = F.jokan.oGuardG;
      if (rg) {
        if (!rg.suwaSoft) { rg.suwaSoft = true; rg.dmgMult = 0.3; rg.dmgMultPlayer = 0.2; }
        for (const o of rg.units) if (o.alive && o.target && o.target.pos.z > MOAT.z - MOAT.hw) { o.target = null; o.moveTo = null; o.aiT = 0; }
      }
      // 11/18 クラウド：act bot「6分で4人・斬り合う相手が少ない」。本曲輪の城兵が半ばを割るか四十秒たったら、奥に詰めていた城兵が一度だけ繰り出す（奥の塊の中から本物の兵を出す）
      if (!F.hon2 && !F.ending && (F.hon.count <= 18 || rt.t - F.stepT > 30)) {   // 11/18 03:50：半ばの十四・四十秒では本人が着く前に味方が討ち尽くした（act bot 6〜7分で2〜4人）
        // 11/29 05:50 K564：二十二人を一コマで作ると 46ms の跳ね（携帯の見なし・描かず 183秒・spawn 26ms）。一コマ二人ずつ組み立てる（queue）。数と並びは同じ
        F.hon2 = enemyGroup(rt, { faction: 'takeda', name: '本曲輪の奥の城兵', anchor: { x: 6, z: -80 }, facing: 0, width: 8, aggro: 18, fleeDir: { x: 0, z: -1 }, queue: (gg) => { for (const u of gg.units) u.aiT = 0; } },   // 11/18：上の本曲輪の城兵と同じ（東の角から塀の外へ抜けて跳ね戻る）
          [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 20 }]);
        F.hon2.order = 'assault'; F.hon2.assault = (u) => honWay(rt, u); F.hon2.seekRange = 30; F.hon2.dmgMult = 0.4;
        F.hon2.anchor = { ...F.hon.anchor };
        for (const u of F.hon2.units) u.aiT = 0;
        rt.army.play('eshout', { x: 6, z: -78 }, 2);
        rt.say('足軽', '奥からまだ出てくるぞ！', 2.5);
      }
      const live = F.hon.count + (F.hon2 ? F.hon2.count : 0);
      { const pp = rt.player.u.pos; if (!F.honIn && inHon(pp.x, pp.z) && pp.z < MASU.zN) F.honIn = rt.t; }
      // 12/12 11:55 クラウド suwahara の持ち主（act bot --mobile 11:44 足軽 本曲輪の段 245秒で本人の討ち取り3・味方120「7分で5人」★・10:07 の残り）：
      //   奥の城兵は最寄りの寄せ手（味方）に当たって討たれ、本人の前へ来なかった。本人が本曲輪の内（枡形の外）にいて命が六割以上の間、
      //   奥の城兵を本人へ向ける（数・強さ・一太刀は同じ。本曲輪の外へ出るか命が四割を切れば元の honWay へ戻す＝空堀の外までは追わない）
      if (K1212SW && F.hon2 && !gone(F.hon2) && !F.ending) {
        const P = rt.player.u, e = F.hon2Press, inn = P.alive && inHon(P.pos.x, P.pos.z) && !inMasu(P.pos.x, P.pos.z);
        const want = inn && P.hp >= P.maxHp * (e ? 0.4 : 0.6) && !F.hon2.routed;
        if (want && !e) { F.hon2Press = true; F.hon2.focus = P; F.hon2.focusMeFirst = true; F.hon2.focusMeRange = 10; for (const u of F.hon2.units) u.aiT = 0; }
        else if (!want && e) { F.hon2Press = false; if (F.hon2.focus === P) F.hon2.focus = null; F.hon2.focusMeFirst = false; for (const u of F.hon2.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
      }
      // 12/26 22時 クラウド suwahara の持ち主（K1497・22:25 の未「本曲輪の段（逆寄せの前）の本人の討の少なさ」）：描かずの探り（_sw_fight_probe 309〜340秒）で、
      //   本人が枡形の口 (1,−34) で斬り合う間も「本曲輪の守り 二 一」十人・「今福浄閑の本曲輪の守り 二」四人は二の門の内 (11〜13,−47〜−50) に留まり刃を交えず（十人のうち六m 内0〜2）、
      //   本曲輪の城兵が尽きた三百五十秒の最後の一戦で一太刀も交えないまま崩れて奥へ落ちた。本人が城の内（空堀より奥）にいて命が七割五分以上の間、本人から三十m 内の守りの組も本人へ向ける
      //   （奥の城兵の hon2Press と同じ手。塀を挟めば向かない・数・強さ・一太刀は同じ。城の外へ出るか命が五割五分を切るか最後の一戦で元の honWay へ戻す。
      //   初めの六割・四割では act bot 2259 足軽が 263秒 storm で本曲輪の城兵に囲まれ倒れたので締めた）。?k1226sw26=0 で前
      if (K1226SW26 && !F.ending) {
        const P = rt.player.u, inn = P.alive && P.pos.z < HON.z1 + 0.5 && !F.lastStand;
        for (const g of rt.army.groups) {
          if (g.team !== 1 || !g.count || !/本曲輪の守り/.test(g.name || '')) continue;
          const e = g._sw26, c = inn && !g.routed && P.hp >= P.maxHp * (e ? 0.55 : 0.75) ? g.center() : null;
          const want = !!c && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < (e ? 40 : 30);
          if (want && !e) { g._sw26 = true; g.focus = P; g.focusMeFirst = true; g.focusMeRange = 10; for (const u of g.units) u.aiT = 0; }
          else if (!want && e) { g._sw26 = false; if (g.focus === P) g.focus = null; g.focusMeFirst = false; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
        }
      }
      rt.objProgress('main', `本曲輪の城兵 ${live}人`);
      // 12/05 04:45 クラウド suwahara の持ち主：寄った味方の刃は周りの足軽に向き、浄閑は傷0のまま城が落ちた（史実は討死）。
      //   最後の一戦の八秒（大将の回は本人が本曲輪へ入ってから十五秒）で、共通の K708 の討つ予約（army.kill→本物の鉄砲・刃が本当に当たった時だけ倒れる・背を向けない）を掛ける
      // 12/05 05:40：最後の一戦の浄閑が塀の外の敵を狙ったら外す（塀の内の際に張り付いて動かなくなる）
      // 12/05 12:45：四m 内で塀を挟まない敵は外さない（一の門の口に立つ本人の三m 横で、浄閑と旗本が六秒なにもしなかった・act bot --mobile 415秒）
      if (F.lastStand && F.jokan.alive) { const j = F.jokan, t = j.target; if (t && t.pos && !t.isStruct && (!inHon(t.pos.x, t.pos.z) || (!F.jokanDoom && inMasu(t.pos.x, t.pos.z))) && Math.hypot(t.pos.x - j.pos.x, t.pos.z - j.pos.z) > 2.2 && !jokanReach(rt, j, t)) { j.target = null; j.moveTo = null; } }
      // 12/05 17:05 クラウド suwahara の持ち主：二の門の外で狙いを持ったまま退く敵を追い、馬出の前 (3,-11)・(-9,-21) まで出て傷0〜351 のまま城が落ちた
      //   （act bot --mobile 2回4戦のうち2戦・名のある将 0/0/0）。本曲輪と枡形の外では、二m 半より離れた狙いは捨てて二の門の内へ戻る
      if (F.lastStand && F.jokan.alive) { const j = F.jokan, t = j.target; if (t && t.pos && !inHon(j.pos.x, j.pos.z) && !inMasu(j.pos.x, j.pos.z) && Math.hypot(t.pos.x - j.pos.x, t.pos.z - j.pos.z) > 2.5) { j.target = null; j.moveTo = null; j.aiT = 0; } }
      // 12/05 15:50 クラウド suwahara の持ち主：浄閑へ向けた囲みの組の兵が空堀の底 (4〜9,-26〜-31) で塀の向こうの本曲輪の城兵を狙いに持ち、
      //   速さ0のまま立ち続けて一の門へ寄らなかった（描かずの試し 信長で出陣 370〜406秒・浄閑の傷0のまま城が落ちた）。塀を挟む遠い狙いは捨てて道すじに戻す
      if (F.lastStand && F.jokan.alive) for (const g of rt.army.groups) {
        if (!g._aimJ || !g.count) continue;
        for (const u of g.units) { const t = u.target; if (!u.alive || !t || t.isStruct || !t.pos || inHon(u.pos.x, u.pos.z) || !inHon(t.pos.x, t.pos.z) || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 2.2) continue; if (rt.army.wallBetween(u.pos, -1, t.pos)) { u.target = null; u.moveTo = null; u.atk = null; } }
      }
      // 12/05 16:55：信長で出陣の回の討つ予約を、本人が本曲輪へ入らぬ時は最後の一戦の六十秒後から三十秒後へ（予約から城の落ちまで五十五秒では、囲みの組が傷0の浄閑へ届かなかった・act bot 395秒 J(4,-55) 味方十五m）
      if (F.lastStand && F.jokan.alive && !F.jokanDoom && rt.t - F.lastStand > 8 && (!rt.G.lord || (F.honIn && rt.t - F.honIn > 15) || rt.t - F.lastStand > 30)) { F.jokanDoom = true; F.jokan.heroWaitS = 6; rt.army.kill(F.jokan, null); }
      // 12/20 02時 クラウド suwahara の持ち主：予約の後の K189 の待ち六秒は、本人が浄閑の二十m 内で斬り結ぶ間も味方が先に討った（act bot --mobile 0214 足軽「味方11m待8」）。本人が四十m 内（K189 の間合い）で立っている間は二十秒待つ（二十m では 0247 足軽「味方24m待7」）（遠ければ六秒のまま）
      if (K1220SW && F.jokanDoom && F.jokan.alive) { const P = rt.player.u; F.jokan.heroWaitS = P.alive && Math.hypot(P.pos.x - F.jokan.pos.x, P.pos.z - F.jokan.pos.z) < 40 ? (K1223SW2 ? 120 : K1220SW3 ? 60 : 20) : 6; }   // 12/23 04時：六十秒でも act bot 0128・0129 信長で出陣「味方3m待65」「味方5m待78」（bot が命九割で息を継ぐ間に味方が討つ）→ 四十m 内は百二十秒（城は締めの刻で落ちる・?k1223sw2=0 で前）   // 12/20 03時：二十秒でも act bot 0344・0349 で「味方2m待21」「味方15m待21」→ 四十m 内は六十秒（?k1220sw3=0 で前）
      if (F.jokanDoom && F.jokan.alive && rt.t - (F.aimJT || 0) > 8) { F.aimJT = rt.t; for (const g of rt.army.groups) if (g._aimJ && g.order !== 'assault') g._aimJ = false; aimJokan(rt, 120); }   // 12/05 20:00：六十m だと最後の一戦に寄せる組が一人しか残らず（信長で出陣 2戦とも狙う味方0〜1）、陣の前と後詰の組まで寄せる   // 12/05 07:50：予約の後の K189 の待ちは六秒（二十五秒だと味方の刃が一割五分の下限で止まり続け、命14 のまま城が落ちた・描かずの試し 信長で出陣）
      if (!F.jokan.alive) this.win(rt, '城将・今福浄閑、討たれる');
      // 11/18 クラウド：act bot「任務で名を挙げた今福浄閑が一度も前に出ず（いちばん近くて70m）、討たれないまま城が落ちた」。
      //   城兵が崩れたら、浄閑は旗本数騎と二の門の内へ打って出て最後の一戦をする（城を枕に討死）。四十五秒で討てなければ城を捨てて落ちる
      else if ((F.hon.routed || live <= 3) && rt.t - F.stepT > 15 && !F.lastStand) this.lastStand(rt);
      // 11/19 06:35 クラウド：信長で出陣の大将は崩れの後に陣の前から歩き出すので、四十五秒では浄閑の所へ着く前に城が落ち、本曲輪の段の討ち取り0（act bot 356秒・storm 145秒で討0）。
      //   大将の回だけ、本人が本曲輪へ入ってから四十五秒（入らねば九十秒）まで浄閑は粘る
      // 12/05 07:55：浄閑が半ばより深手で斬り結んでいる間は五十秒まで待つ（足軽の回、命29 で斬り合う最中に城が落ちた・描かずの試し）
      // 12/05 クラウド suwahara の持ち主：討つ予約を掛けた浄閑が生きている間は、二十五秒まで城の落ちを待つ（予約の当たりが届く前に城が落ち、浄閑が城の落ちた後に討たれていた）
      // 12/05 18:00 クラウド suwahara の持ち主：信長で出陣の回、大将が浄閑の一m 横 (5,-45) で斬り結ぶ最中に城が落ちた（act bot --mobile・命356/456・名のある将 0）。本人が八m 内にいる間は四十秒まで落ちを待つ
      else if (F.lastStand && (!K1211SW || Math.hypot(p.x, p.z + 58) < 45 || F.jokanG.routed) && (rt.t - F.lastStand > (rt.G.lord ? (F.honIn > F.lastStand ? F.honIn - F.lastStand + 45 : 90) : 45) + (F.jokanDoom && F.jokan.alive && !F.jokanG.routed ? (F.jokan.hp < F.jokan.maxHp * 0.5 ? 50 : 25) : 0) + (F.jokan.alive && Math.hypot(rt.player.u.pos.x - F.jokan.pos.x, rt.player.u.pos.z - F.jokan.pos.z) < 8 ? 40 : 0) || F.jokanG.routed)) this.win(rt, '城兵は城を捨てて落ちていく');
      // 保険：本曲輪で長く揉み合ったら、城兵は城を捨てて落ちる
      // 11/18 05:25 クラウド：足軽で出た時、bot は百五秒待って本曲輪へ入るので百秒で崩れると斬る相手が残らなかった（6〜7分で0〜5人）。足軽の時だけ、二の門を越え本曲輪へ入ってから三十五秒（入らねば百五十秒）で崩れる。
      //   信長で出陣の時は大将が外で矢玉を受ける時が延びて倒れたので百秒のまま
      // 11/19 05:30 クラウド：三十五秒では入ってすぐ崩れ、足軽の討ち取りが 1〜6 に留まった（斬り合う相手が少ない）。入ってから六十秒（入らねば百七十五秒）に延ばす
      // 12/23 06時 クラウド suwahara の持ち主：信長で出陣の回は段の百秒で必ず崩れ、bot の大将の待ち（六十秒）の後に斬る相手が残らず討ち取り 4〜9・★「斬り合う相手が少なくて退屈」（act bot 0446）。
      //   本人がやらないと進まない（kaito 12/06）に合わせ、大将の回も本曲輪へ入っていれば入ってから四十五秒までは崩さない（入らねば前の百秒のまま・日暮れ二百秒前を過ぎたら待たない）。?k1223sw3=0 で前
      //   （入らねば百四十秒にした試しは act bot 0631 で枡形の北東の隅 (1,−45) に張り付いたまま日暮れ失敗＝戻した）
      else if (rt.t - F.stepT > 100 && !F.hon.routed && (!K1211SW || Math.hypot(p.x, p.z + 58) < 45) && (rt.G.lord ? (!K1223SW3 || !F.honIn || rt.t - F.honIn > 45 || rt.t > TIME_LIMIT - 200) : (F.honIn ? rt.t - F.honIn > 60 : rt.t - F.stepT > 175))) { for (const g of [F.hon, F.hon2]) routNow(rt, g); }   // 崩れの印も立てる（士気だけでは崩れに移らず、本曲輪の段が終わらなかった）   // K358：170 から（一戦が長く、本曲輪で揉み合う間に倒れた）
    }
    // 日暮れ（時間切れ）
    const left = TIME_LIMIT - rt.t;
    if (F.step >= 3 && left < 150) {
      const o = rt.objectives.find((x) => x.id === 'main');
      if (o) o.progress = `${o.progress}・日暮れまで ${Math.max(0, Math.ceil(left / 60))}分`;
    }
    if (left < 200 && !F.after) { F.after = true; rt.world.setTime('after'); }
    if (left < 90 && !F.dusk) { F.dusk = true; rt.world.setTime('dusk'); rt.say('大久保忠世', '日が傾いてきた。急げ、日暮れまでに城を落とすのじゃ！', 3.5); }
    if (left <= 0) {
      rt.say('大久保忠世', '……日が暮れた。今日の攻めはここまでじゃ。退けい', 4);
      this.lose(rt, '日暮れ', '城は落ちず、寄せ手は陣へ引き揚げた');
    }
    // 組の全滅
    // 12/05 08:00 クラウド suwahara の持ち主：本曲輪の城兵が崩れ、浄閑が最後の一戦に打って出た後は、組が潰えても負けにしない（城はもう落ちる所。act bot 信長で出陣 365秒「組、潰える」が三度）
    if (rt.squad.length && !rt.squad.some((s) => s.alive) && F.lastStand) { if (!F.squadGoneLS) { F.squadGoneLS = true; rt.say('大久保忠世', `${nm(rt)}の組が潰えたか……城将はもう目の前じゃ、討ち取れ！`, 4); } }
    else if (rt.squad.length && !rt.squad.some((s) => s.alive)) {
      rt.say('大久保忠世', `${nm(rt)}の組が潰えたか……下がれ、下がって手当てを受けよ`, 4);
      this.lose(rt, '組、潰える', '預かった二十人を失った');
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    if (v.team === 1 && k && k.isPlayer) F.pk = (F.pk || 0) + 1;   // 12/11 クラウドわ：本人の討ち取り（②の時の切りに使う）
    KIT.carrion(rt, v);
    if (v === F.jokan) {
      if (k && (k.isPlayer || k.isSub)) { F.jokanByUs = true; rt.objDone('jokan'); rt.award((t) => { t.special = { label: '城将討ち取り', pts: 30 }; }, '城将・今福浄閑を討ち取った'); }
      else rt.say('足軽', '今福浄閑、討ち取ったりーっ！', 3);
      F.hon.morale -= 40;
    }
  },

  // 12/27 06時 K1227SW5：全戦共通の後詰（battle.js updateReserves）は本人の三十二m 後ろ（敵と反対）に湧く。本人が本曲輪・枡形の内で
  //   北から来る逆寄せと斬り合う間は、その点が南の塀の外（例 (12,−34)）や空堀に落ち、act bot --mobile 0556 足軽で後詰の足軽四人が
  //   塀の際 (12,−34) に 532〜693秒 立ったまま本人へ寄れなかった。本人が城の内にいる時だけ、本人の後ろへ下がる道の上で本曲輪の内
  //   （枡形と塀の際三m を除く）に残る一番遠い点へ出す（数・強さ・出る時・度数は同じ）。城の外の時は共通のまま。?k1227sw5=0 で前
  reserveSpot(rt, P, foe) {
    if (!K1227SW5 || !(inHon(P.pos.x, P.pos.z) || inMasu(P.pos.x, P.pos.z))) return null;
    const dx = P.pos.x - foe.pos.x, dz = P.pos.z - foe.pos.z, dl = Math.hypot(dx, dz) || 1;
    const ok = (x, z) => Math.abs(x) < HON.x1 - 3 && z < HON.z1 - 3 && z > HON.z0 + 3 && !(Math.abs(x) < MASU.hw + 1 && z > MASU.zN - 1) && !KURA.some(([cx, cz, hx, hz]) => Math.abs(x - cx) < hx + 5 && Math.abs(z - cz) < hz + 3);   // 蔵・館の当たりに湧かせない
    for (let d = 32; d >= 6; d -= 2) { const x = P.pos.x + dx / dl * d, z = P.pos.z + dz / dl * d; if (ok(x, z)) return { x, z }; }
    // 後ろに場が無い（本人が南の塀の際・枡形の内）：本人の脇の本曲輪の内へ
    const x = Math.max(-(HON.x1 - 4), Math.min(HON.x1 - 4, P.pos.x)), z = Math.min(MASU.zN - 3, Math.max(HON.z0 + 4, P.pos.z));
    return ok(x, z) ? { x, z } : { x: Math.abs(x) < MASU.hw + 2 ? (x < 0 ? -(MASU.hw + 3) : MASU.hw + 3) : x, z };
  },

  onRout(rt, g) {
    const F = rt.flags;
    if (F.sorties && F.sorties.includes(g)) rt.say('足軽', '馬出の敵が逃げ戻っていくぞ！', 2.5);
  },

  onStructHit(rt, s) {
    const F = rt.flags;
    if (s !== F.gate && s !== F.gate2) return;
    const pct = gatePct(F);
    const said = (F.gateSaid = F.gateSaid || {})[s.name] = F.gateSaid[s.name] || [];
    const next = [75, 50, 25].find((q) => pct <= q && !said.includes(q));
    if (next) {
      said.push(next);
      rt.bark(`${gateName(F)}が軋んでいる（残り ${pct}%）`);
      if (next === 25) rt.say('門破りの頭 本多作左', 'もう一息じゃ！　閂が折れるぞ！', 2.5);
    }
  },

  onStructDestroyed(rt, s) {
    const F = rt.flags;
    if (s !== F.gate && s !== F.gate2) return;
    if (s.mesh && s.mesh.userData.fall) s.mesh.userData.fall();   // 扉が内へ倒れる
    // 12/26 02時 クラウド suwahara の持ち主（12/25 20:45 の写真 hitai_tobira_300s.jpg「破れた門扉の上に本人が浮いて立つ」）：
    //   共通の fall() は板の両の縁が地に潜らない高さまで上げる。一の門は口の幅（六・四m）が通り道の平ら（±二・五m）より広く、
    //   扉の外の縁が門の脇の土塁の法面（通り道より〇・六〜一m 高い）に掛かり、扉の全部が通り道から〇・八m 浮いた（描かずの探り _sw_door_probe：y 9.13〜10.22・地 9.37）。
    //   扉の真ん中の筋だけで地に合わせ、外の縁は法面へ少し潜らせる（形・材質・倒れる向きは同じ）。?k1226sw1=0 で前
    if (K1226SW1 && s.mesh && s.mesh.userData.leaves) {
      const g = s.mesh, P = new THREE.Vector3();
      g.updateWorldMatrix(true, true);
      for (const pv of g.userData.leaves) {
        const leaf = pv.children[0]; if (!leaf) continue;
        // 倒れる角を少しずつ振り、真ん中の筋が地に一番寄り添う角（敷居の段の縁と枡形の床に載る）を選ぶ
        const rx0 = pv.rotation.x, y0 = pv.position.y;
        let best = null;
        for (let da = -0.4; da <= 0.401; da += 0.02) {
          pv.rotation.x = rx0 + da; pv.position.y = y0; pv.updateMatrixWorld(true);
          const gap = [];
          for (let j = 0; j <= 8; j++) { P.set(leaf.position.x, 3.0 * j / 8, 0); pv.localToWorld(P); gap.push(P.y - rt.world.heightAt(P.x, P.z) - 0.06); }
          const down = Math.min(...gap), sum = gap.reduce((t, v) => t + v - down, 0);
          if (!best || sum < best.sum) best = { da, down, sum };
        }
        pv.rotation.x = rx0 + best.da; pv.position.y = y0 - best.down; pv.updateMatrixWorld(true);
      }
    }
    rt.scene.add(stumps(rt.world, s.seg));
    sfx('wood', 1.2);
    if (s === F.gate2) { this.storm(rt); return; }
    // 12/24 K1224SW1：枡形の守りは一の門の口へ押し出す（門の口の内 (0,−37) を持ち場に、寄せ手を十四m で探して斬りかかる）
    if (F.masuG && F.masuG.count) { const g = F.masuG; g.anchor = { x: 0, z: HON.z1 - 3 }; g.aggro = 8; g.seekRange = 14; g.order = 'attack'; for (const u of g.units) u.aiT = 0; }
    rt.banner('一の門、破れる', '枡形へ押し込め');
    rt.obj('main', '枡形の奥の二の門を破れ', 'main');
    rt.say('足軽', '一の門が破れたぞ！', 2.5);
    rt.say('大久保忠世', '枡形じゃ！　四方の塀から撃たれるぞ、止まるな。右へ折れて二の門を破れ！', 4);
  },

  onFinish(rt) {
    const R = rt.G.rel && rt.G.rel.okubo;
    if (R && rt.tracker.main) { R.trust += 10; R.like += 8; }
  },
};

// 両軍の総勢（徳川 約一万、城兵 約千）。討たれた兵一人を、遠くの大勢の損害に見立てる
suwahara.force = (rt) => {
  const F = rt.flags;
  const b = Math.max(0, 1000 - (F.ek || 0) * 6 - (F.step >= 4 ? 100 : 0) - (F.ending && rt.tracker.main ? 400 : 0));
  return { a: 10000 - (F.ak || 0) * 25, a0: 10000, b, b0: 1000 };
};
suwahara.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '寄せの下知まで待つ' : '');
suwahara.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
suwahara.sides = { a: { name: '徳川軍', mon: 'tokugawa' }, b: { name: '武田方 諏訪原城', mon: 'takeda' } };
suwahara.date = (rt) => {
  const w = rt.world;
  const time = { day: '昼', storm: '昼', after: '昼下がり', dusk: '夕暮れ' }[w.timeKey] || '昼';
  return `天正三年八月　秋・${w.rainLevel > 0.5 ? '雨' : '晴'}・${time}`;
};
// 12/30 史実の紙 docs/specs/shijitsu/suwahara.md（K1990-suwahara3）：落ちた日は八月二十四日（二十三日説）・城兵は夜に退いた（?k1230sw=0 で前）
const K1230SW = !(typeof location !== 'undefined' && /[?&]k1230sw=0(&|$)/.test(location.search));
suwahara.history = K1230SW ? '諏訪原城は、武田方が大井川の西の台地に築いた遠江攻めの拠点で、丸馬出と三日月堀の縄張りが残る。ただし残る縄張りには徳川時代の改修も含まれ、今の城跡の形すべてを武田時代のものとは決められない。この戦の曲輪・門・堀の配置は城跡をもとにした推定である。天正三年、長篠の戦いの後に徳川家康はこの城を攻め、八月二十四日（二十三日とも）に城兵が夜に退いて落ちた。城兵の多くは小山城の方へ退いたと伝わり、城将・今福浄閑の最期には諸説がある。家康は城を牧野城と改め、武田方の高天神城に向き合う押さえとした。' : '諏訪原城は、武田方が大井川の西の台地に築いた遠江攻めの拠点で、丸馬出と三日月堀の縄張りが残る。ただし残る縄張りには徳川時代の改修も含まれ、今の城跡の形すべてを武田時代のものとは決められない。この戦の曲輪・門・堀の配置は城跡をもとにした推定である。天正三年、長篠の戦いの後に徳川家康はこの城を攻め、八月に落とした。城兵の多くは小山城の方へ退いたと伝わり、城将・今福浄閑の最期には諸説がある。家康は城を牧野城と改め、武田方の高天神城に向き合う押さえとした。';

// 素直な遊び手：印へ向かい、近くの敵を突く。散開・突撃・ついて来いの号令も使う
const WAIT = { x: -3, z: -36.5 };
// 11/18 15:45 クラウド：本曲輪・枡形から土橋へ退く道。まっすぐ (0,-30) へ向かうと、本曲輪の東からは枡形の東の塀、枡形の隅からは南の塀に当たって止まり、
//   追って来た浄閑に倒された（信長で出陣 act bot 300秒 (-6,-35)・直し無しの main でも）。二の門 → 枡形の真ん中 → 一の門 と順にくぐる
function outWay(x, z) {
  if (inMasu(x, z)) return Math.abs(x) > 2 && z < HON.z1 - 1.5 ? { x: 0, z: HON.z1 - 3 } : { x: 0, z: HON.z1 + 4 };
  if (x > GATE2.x + 0.5 && z > MASU.zN - 4) return Math.abs(z - GATE2.z) > 1.2 ? { x: GATE2.x + 1.8, z: GATE2.z } : { x: GATE2.x - 3, z: GATE2.z };
  return { x: MASU.hw + 3, z: MASU.zN - 3 };
}
   // 枡形の入口の脇（二の門の前を空け、奥の塀の射手から遠い所）
suwahara.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW');
  if (!u.alive || F.ending) return;
  const cmd = (id) => { if (!(b.botCmdT > b.t)) { inp.quickCmd = id; b.botCmdT = b.t + 2; } };
  // 前の号令で弓組だけを選んでいたら、全隊に戻す
  // 11/18 04:00：次のコマですぐ外すと、同じ時に遊び手が輪で選んだ「敵を狙え」が狙いの無いまま放され、号令が出なかった（act bot breach 143秒★★★）。二秒は狙いを残す
  if (b.botSelBow && !(b.botCmdT > b.t)) { b.botSelBow = false; p.selGroup = 'all'; p.lock = null; }
  // 門破りの間、弓組に隅櫓の射手を狙わせる（弓組を選び、射手に狙いを定めて「敵を狙え」）
  const bowG = b.squadGroups.find((g) => g.kind === 'bow' && g.count);
  if (F.step === 3 && bowG && !F.towersDone && !(bowG.focus && bowG.focus.alive) && !(b.botCmdT > b.t)) {
    const tw = F.towerU.filter((o) => o.alive).sort((a1, a2) => Math.hypot(a1.pos.x - u.pos.x, a1.pos.z - u.pos.z) - Math.hypot(a2.pos.x - u.pos.x, a2.pos.z - u.pos.z))[0];
    // 11/18 04:05：組の選びを弓組へ替えると「部隊指揮・弓隊」の札が号令の丸の上に出て、遊び手が輪を押せなかった（act bot breach 141秒★★★）。選びは替えず、弓組に直に狙わせる
    if (tw) { bowG.order = 'attack'; bowG.focus = tw; bowG.seekRange = 20; for (const x of bowG.units) x.aiT = 0; b.botCmdT = b.t + 2; }
  }
  // 寄せ始めたら組を散開させる
  if (F.step >= 1 && F.step < 3 && b.squad.length && !b.squadGroups.every((g) => g.formation === 'loose')) cmd('form');
  // 同じ囲いの中の敵だけを追う（塀越しの敵に吸い寄せられない）
  // 囲いごとの区分（枡形は二の門が破れるまで本曲輪と別）
  const reg = (x, z) => (inMasu(x, z) ? (F.gate2.alive ? 3 : 2) : inHon(x, z) ? 2 : inUma(x, z) ? 1 : 0);
  const my = reg(u.pos.x, u.pos.z);
  // K358：信長で出陣（大将）は堀の際へ出ず、陣の前で下知する。寄って来た敵だけを払う（大将は狙われやすく、一人で前へ出て囲まれ倒れた）
  // 11/18 04:40：槍の供（lordHata）が付いた今、後ろに留まると行き先のピンへ 0/46・討ち取り0（act bot）。大将も組と一緒にピンへ進み、間合いだけ狭く取る
  const lordBack = false;
  // 11/19 00:40 クラウド：足軽で出た回、百五秒待ってから二の門の外 (10,-41) の城兵の群れへ一人で斬り込み、三方から突かれて退く途中に倒れた（act bot storm 381秒・本曲輪の城兵の崩れの三十秒前）。
  //   本曲輪の城兵が崩れるまで、二の門の外に味方より敵が多い間は枡形の内で待ち、枡形へ入って来た敵だけを斬る
  let gateCrowd = false;
  if (F.step === 4 && F.hon && !F.hon.routed && !F.gate2.alive && !(inHon(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z) && u.pos.z < MASU.zN)) {
    let en = 0, fr = 0;
    const inner = inMasu(u.pos.x, u.pos.z);   // 枡形の内なら二の門の外を、土橋の外なら一の門の前（枡形と土橋）を見る
    for (const o of b.army.units) { if (!o.alive || o.fleeing || o === u || (inner ? Math.hypot(o.pos.x - GATE2.x - 5, o.pos.z - GATE2.z + 3) > 10 || inMasu(o.pos.x, o.pos.z) : Math.hypot(o.pos.x - GATE.x, o.pos.z - GATE.z - 3) > 8)) continue; if (o.team === u.team) fr++; else en++; }
    gateCrowd = en >= 3 && en >= fr;
    // 12/12 12時半 クラウド suwahara の持ち主（act bot --mobile 12:32 足軽の回）：一の門の前に城兵三人余りが残り続けると、馬出の内 (0,-14) で
    //   命十割のまま 202〜540秒（三百三十八秒）待ち続け、本曲輪へ入らず日暮れで失敗（討ち取り2）。込みの待ちは三十秒まで（命七割より上）、越えたら門の前の城兵へ掛かる
    if (gateCrowd && K1212SW) { if (F._swCrowd0 == null) F._swCrowd0 = b.t; if (b.t - F._swCrowd0 > 30 && u.hp > u.maxHp * 0.7) gateCrowd = false; } else F._swCrowd0 = null;
  }
  // 12/05 11:40 クラウド：出撃の段の間合い 9m は、受ける所 (±19,-12) から脇口の出撃 (±17,-23.5) まで 11.5m に届かず、act bot の出撃の段の討ち取りが毎回0（10:50〜10:58 の4戦とも）。
  //   命が七割より上の間は 13m まで拾う（三日月堀の底・馬出の内の敵は下の決まりで今まで通り追わない）
  const range = lordBack ? 5 : F.step === 2 ? (u.hp > u.maxHp * 0.7 ? 13 : 9) : F.step === 3 ? 18 : gateCrowd ? 5 : 11;
  // 12/24 04時 クラウド suwahara の持ち主（act bot --mobile 0351 信長で出陣 storm 391秒「前へ進めない」(5,−45)・行き先無し）：二の門が破れると枡形と本曲輪が同じ区に数えられ、
  //   枡形の内の本人が北の塀の向こう（大手の守り (0,−51) ほか）の敵を十一m 内で狙い、塀に押し付いて八秒立った。枡形の内からは塀を挟む敵を狙わず、二の門を回る道すじに任せる。?k1224sw2=0 で前
  let e = b.army.nearestEnemy(u, range, (o) => !o.tower && !o.fleeing && !o.invuln && (reg(o.pos.x, o.pos.z) === my || (my === 1 && reg(o.pos.x, o.pos.z) === 0 && o.pos.z < -22) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3) && !(F.step === 2 && inMika(o.pos.x, o.pos.z) && !inMika(u.pos.x, u.pos.z) && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 3) && !(F.step === 2 && inUma(o.pos.x, o.pos.z) && !inUma(u.pos.x, u.pos.z)) && !(K1224SW2 && F.step === 4 && inMasu(u.pos.x, u.pos.z) && !inMasu(o.pos.x, o.pos.z) && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 3 && b.army.wallBetween(u.pos, -1, o.pos)));   // 出撃の段は三日月堀の底の敵を追って降りない。11/19 02:00 クラウド：馬出の内の敵も追って脇口をくぐらない（信長で出陣が 67秒に馬出の内 (-7,-21) へ入り、門破りの段に出口の無い内で矢を浴び 104秒に倒れた）
  // 12/20 02時 クラウド suwahara の持ち主（act bot --mobile 0214 足軽の回 574秒：浄閑を味方が討った「味方11m待8」・00:17 の行の①）：討つ予約の後、本人が浄閑の十一〜二十四m 内にいても
  //   最寄りの旗本・城兵へ斬り掛かり、浄閑へ一太刀も入れないまま味方が討った。予約の後は、命が六割より上で三十m 内・塀を挟まなければ浄閑その人へ掛かる（K189 とどめは主人公）。?k1220sw=0 で前
  if (K1220SW && F.step === 4 && F.jokanDoom && F.jokan.alive && u.hp > u.maxHp * 0.6) { const J = F.jokan, dj = Math.hypot(J.pos.x - u.pos.x, J.pos.z - u.pos.z); if (dj < 30 && !b.army.wallBetween(u.pos, -1, J.pos)) e = J; }
  // K358：深手（六割を切る）なら徳川の陣の前まで退いて手当てする（本人の受ける傷は共通で八割より軽くならない＝K360⑦。退かずに囲まれ3回とも倒れた）
  //   手当て済み（bandaged）でも、八割五分まで戻るまでは陣の前で息を整える（傷は少しずつ戻る）
  // 11/18 21:55 クラウド：storm で本曲輪の城兵に三方から囲まれると、六割を切ってから退いても背に一太刀ずつ受けて倒れた（act bot 3回で倒れ4・189〜305秒）。
  //   人と同じく、三人より多く囲まれたら七割五分で退き始める
  // 11/21 05:35 クラウド（K582 の関所）：信長で出陣の回、出撃の段に脇口 (-18,-15) で出撃の侍・足軽に三方から囲まれ、命七割七分から六秒で倒れた（act bot sortie 62秒・囲みを数えるのが本曲輪の段だけで六割まで退かず）。出撃の段でも囲みを数える
  let near = 0; if (F.step === 4 || F.step === 2) for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 4 && Math.abs(o.pos.z - u.pos.z) < 4) near++;
  // 11/19 01:00 クラウド：信長で出陣の回、枡形の内で二の門から来た奥の城兵に囲まれ、七割五分から退いても一の門の際で背を突かれ倒れた（act bot storm 257秒・奥の城兵の傷176）。大将は九割で退き始める
  // 11/19 03:00 クラウド：足軽で出た回、枡形の内で待つ間に二の門から奥の城兵が入り、二人に挟まれ五割まで削られてから退いても、狭い枡形で出口を塞がれ倒れた（act bot storm 258〜275秒 (2,-39)→(-7,-42)）。枡形の内では二人で七割五分から退く
  const masuTight = F.step === 4 && inMasu(u.pos.x, u.pos.z) && near >= 2;
  // 11/19 06:55 クラウド：信長で出陣の回、浄閑の最後の一戦に着いても、浄閑と旗本と残りの城兵で三人を数え九割で退き、浄閑と斬り結べず storm の討ち取り0（act bot lordstand_0632）。
  //   城兵が崩れた後（浄閑の最後の一戦）に槍の供が四人より多くそばにいる間は、大将も七割五分まで踏み止まる
  let mine = 0; if (F.lastStand && b.G && b.G.lord) for (const o of b.army.units) if (o.alive && o.team === u.team && o !== u && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) mine++;
  // 12/05 13:40 クラウド suwahara の持ち主：出撃の段に囲まれて一太刀（七割一分）受けると、六十m 後ろの陣の前 (0,44) まで退いて八割五分まで三十秒待ち、
  //   段の四十五秒のうち三十秒余りを歩きと待ちで失い、出撃の段の討ち取りが0・2のまま（描かずの足跡 55〜89秒）。
  //   出撃の段で命が六割より上の退きは、脇口の先手の後ろ (±16,6) までに留め、七割八分で戻る（深手の六割より下は今まで通り陣の前で手当て）
  const soLight = F.step === 2 && u.hp > u.maxHp * 0.6 && !(b.G && b.G.lord);
  // 12/20 03時 クラウド suwahara の持ち主：討つ予約の後、浄閑の三十m 内では囲みの数で七割五分〜九割の退きをせず六割まで踏み止まる（浄閑の旗本に三人を数えて退き、二m 先の浄閑を味方が討った・act bot 0344「味方2m待21」）。?k1220sw3=0 で前
  const jkStay = K1220SW3 && F.step === 4 && F.jokanDoom && F.jokan.alive && Math.hypot(F.jokan.pos.x - u.pos.x, F.jokan.pos.z - u.pos.z) < 30;
  if (u.hp < u.maxHp * (jkStay ? 0.6 : near >= 3 || masuTight ? (b.G && b.G.lord && mine <= 4 ? 0.9 : 0.75) : 0.6)) F.botRest = true; else if (u.hp > u.maxHp * (F.lastStand && F.jokan.alive ? 0.72 : soLight ? 0.78 : 0.85)) F.botRest = false;
  // 12/23 04時 クラウド suwahara の持ち主（act bot --mobile 0128「味方3m待65」・0129「味方5m待78」）：予約の前に九割の囲みの退きで息継ぎに入ったまま、浄閑の三〜五m 内で七割二分まで戻るのを待ち、六十秒を越えて味方が討った。
  //   浄閑の三十m 内（jkStay）では六割より上なら息継ぎを止めて浄閑へ掛かる。?k1223sw=0 で前
  if (K1223SW && jkStay && F.botRest && u.hp > u.maxHp * 0.6) F.botRest = false;
  // 12/05 08:45 クラウド suwahara の持ち主：浄閑の最後の一戦（城兵が崩れた後）は、八割五分まで陣の前 (0,46) で待つと浄閑が味方に討たれた後に着いた
  //   （描かずの試し 2回：最後の一戦 379秒・本人は 381〜391秒 陣の前・着いた 411秒に浄閑は既に討たれ。もう一回は 342〜431秒 陣と本曲輪の往き来）。
  //   崩れた後の城の外は安全なので、七割二分で戻り、手当ては土橋の外の味方の後ろ (0,18) で取る
  if (F.step >= 1 && F.botRest) {
    inp.leftPressed = false;
    // 11/18 19:40 クラウド：退いて手当てする間も組に「かかれ」を残し、本曲輪の前で組だけが戦い続けて潰えた（act bot storm 374秒「組、潰える」・描かずの試しで本人は陣の前 (1,44)、組は (14,-18) で 9→0）。退く時は組を連れて下がる
    if (b.squad.length && b.squadGroups.some((g) => g.count && g.order === 'attack')) cmd('follow');
    if (p.treatmentReady && p.treatmentLeft > 0) { inp.k.add('KeyE'); return; }
    // 11/18 16:40：三日月堀の底にいる時は、まず真っすぐ外の縁へ上がる（陣へ向かう斜めの道では法面を這うだけで十秒余り矢を浴びた）
    // 11/19 07:55 クラウド：馬出の柵の外・三日月堀の内の縁の間（土塁の外の際）では、この縁の内と外で退きの行き先が二つに割れ、(-9,-14)↔(-10,-13) を往き来して命一割のまま十秒動けず倒れた（act bot 信長で出陣 sortie 92秒）。際も堀の中と同じく真っすぐ外へ
    const lip = !inUma(u.pos.x, u.pos.z) && u.pos.z > MOAT.z + MOAT.hw && Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z) < MIKA.r0 && Math.abs(Math.atan2(u.pos.x - UMA.x, u.pos.z - UMA.z)) < MIKA.span + 0.1;
    if (inMika(u.pos.x, u.pos.z) || lip) { const dx = u.pos.x - UMA.x, dz = u.pos.z - UMA.z, dl = Math.hypot(dx, dz) || 1; goTo(p, inp, UMA.x + dx / dl * (MIKA.r1 + 3.5), UMA.z + dz / dl * (MIKA.r1 + 3.5), 1.2); inp.guardHold = false; return; }
    // 城の囲いの外（堀の手前）なら、真っすぐ徳川の陣の前へ（route は城へ入る道なので使わない）
    // 11/18 15:55：目当て (20,-20) の二m 手前で着いたと見なすと、そこ（馬出から十九m）がまだ「馬出のそば」で、陣へ退かずに立ち続け鉄砲に倒れた（act bot 365秒 (19,-19)）→ (23,-20)
    // 11/18 09:00：storm で隅櫓が落ちた後は、馬出の脇の三日月堀の底 (11,-12) を通らず堀の外 (±20,-20) へ（底で遅くなり柵越しに侍に打たれて倒れた・act bot 399秒）。櫓が残る間は弓が届くので元の道
    // 11/18 23:05 クラウド：馬出の西・東の際（柵の外・三日月堀の端より北）から (±15,-6) へ斜めに向かうと三日月堀の端の法面に掛かり、命一割のまま二十秒動けず倒れた（act bot 信長で出陣 breach 84秒 (-11,-19)）。先に横へ堀の端の外まで出る
    // 11/19 01:30 クラウド：門破りの段に空堀の底 (25,-28) で深手を負うと、堀の底を土橋へ横に歩いて隅櫓の矢を浴び続け倒れた（act bot breach 164〜200秒・弓60）。馬出の脇口より外なら、先に南の岸へ上がる
    if (F.step <= 3 && Math.abs(u.pos.z - MOAT.z) < MOAT.hw + 0.3 && Math.abs(u.pos.x) > 12) { goTo(p, inp, u.pos.x, MOAT.z + MOAT.hw + 2.5, 1.2); inp.guardHold = false; return; }
    // 11/19 02:40 クラウド：本曲輪の段（storm）でも、空堀の底 (23,-29)・(9,-29) で深手を負うと、底を土橋へ横に歩いて隅櫓の矢と鉄砲を浴び続け、命一割のまま三十秒さまよって倒れた（act bot 足軽 storm 275〜306秒）。
    //   土橋（|x|<4）より外の底なら、脇口の外（|x|>12）は真っすぐ南の岸へ、内は斜めに外へ出ながら岸へ上がる
    if (F.step === 4 && Math.abs(u.pos.z - MOAT.z) < MOAT.hw + 0.3 && Math.abs(u.pos.x) > 4 && !inUma(u.pos.x, u.pos.z)) { const ax = Math.abs(u.pos.x) > 12 ? u.pos.x : (Math.sign(u.pos.x) || 1) * 14; goTo(p, inp, ax, MOAT.z + MOAT.hw + 2.5, 1.2); inp.guardHold = false; return; }
    if (!inUma(u.pos.x, u.pos.z) && !inMika(u.pos.x, u.pos.z) && u.pos.z < UMA.z + 4 && u.pos.z > MOAT.z + MOAT.hw && Math.abs(u.pos.x) < MIKA.r1 + 1.5 && Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z) < MIKA.r1 + 1) { goTo(p, inp, (Math.sign(u.pos.x) || 1) * (MIKA.r1 + 3), Math.min(u.pos.z, UMA.z), 1.2); inp.guardHold = false; return; }
    if (!inUma(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z) && !inHon(u.pos.x, u.pos.z) && u.pos.z > MOAT.z + MOAT.hw) { const ru = Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z), far = F.step === 4 && !F.towerU.some((o) => o.alive), nearUma = u.pos.z < -6 && ru < (far ? MIKA.r1 + 0.6 : 14); goTo(p, inp, nearUma ? (Math.sign(u.pos.x) || 1) * (far ? 23 : 15) : soLight ? (Math.sign(u.pos.x) || 1) * 16 : 0, nearUma ? (far ? -20 : -6) : soLight ? 6 : (F.lastStand && F.jokan.alive ? 18 : 46), 2); inp.guardHold = false; return; }
    // 門が二つとも破れた後（本曲輪へ押し込む段）は、破れた門をくぐって土橋の外まで下がる
    // 11/18 08:40：本曲輪から土橋へ下がった後、(0,20) へ真っすぐ向かうと馬出の内へ入り、南の柵に掛かって (0,-11) で二十秒止まり、追って来た侍に倒された（act bot 296秒）。馬出の内なら北の脇口から出て、弧の外を回る
    const sx = Math.sign(u.pos.x) || 1;
    if (F.step === 4 && !F.gate.alive && !F.gate2.alive && inUma(u.pos.x, u.pos.z)) { goTo(p, inp, sx * 12.5, -23, 1.2); inp.guardHold = true; return; }
    if (F.step === 4 && !F.gate.alive && !F.gate2.alive) { const q = inMasu(u.pos.x, u.pos.z) || inHon(u.pos.x, u.pos.z) ? outWay(u.pos.x, u.pos.z) : u.pos.z < MOAT.z + MOAT.hw + 1 && Math.abs(u.pos.x) < 5 ? { x: sx * 3, z: -24 } : u.pos.z < -6 && Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z) < 14 ? { x: sx * 15, z: -6 } : { x: 0, z: 20 }; goTo(p, inp, q.x, q.z, 1.5); inp.guardHold = true; return; }
  }
  // 門破りの間に深手を負ったら、馬出の内まで下がって息を整える
  // 11/18 15:50 クラウド：息を整える間（botRest）に馬出の内にいると、どの退きにも掛からず門破りの後へ戻り、命一割のまま隅櫓の矢の届く (-6,-25) へ出て倒れた（act bot breach 179秒）。
  //   馬出の内なら南の奥（隅櫓から三十七m余り）で構えて待つ
  if (F.step === 3 && F.botRest && inUma(u.pos.x, u.pos.z)) { goTo(p, inp, 0, -12.5, 1.2); inp.guardHold = true; return; }
  // 11/19 01:30 クラウド：深手（botRest）でも命が四割五分より上だと、空堀と土橋の上ではどの退きにも掛からず一の門の前の敵へ斬り掛かって倒れた（act bot breach 185〜200秒 (-3,-25)→(-4,-32)）。息を整える間は馬出の内へ下がる
  if (F.step === 3 && (u.hp < u.maxHp * 0.45 || F.botRest) && !inUma(u.pos.x, u.pos.z)) {
    const back = inMasu(u.pos.x, u.pos.z) || (Math.abs(u.pos.x) < 5 && u.pos.z < MOAT.z + 4) ? { x: 0, z: -20 } : route(b, u.pos.x, u.pos.z, { x: 0, z: -20 });
    if (!back.isStruct) { goTo(p, inp, back.x, back.z, 1.5); inp.guardHold = false; return; }
  }
  // 深手なら組の後ろへ下がって息を整える
  if (e && u.hp < u.maxHp * 0.45) {
    p.yaw = F.step === 2 ? Math.atan2(-u.pos.x, 18 - u.pos.z) : Math.atan2(u.pos.x - e.pos.x, u.pos.z - e.pos.z);
    inp.k.add('KeyW');
    inp.guardHold = false;
    return;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.4) inp.k.add('KeyW');
    // K358：構えずに受けた刃は共通の決まりで命の四〜六割を削る。振りを受けてから返す（共通の patientStrike。くじの突きと構えで囲まれて倒れた）
    if (patientStrike) patientStrike(p, inp, e, d);
    else { if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true; inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.6; }
    // 12/05 11:50 クラウド：出撃の段の間合いを 13m に広げた後、組も脇口の出撃へ掛かって削られ、本曲輪の段で「組、潰える」（act bot 足軽 341秒）。出撃の段の組の掛かりは今まで通り 9m の内だけ
    if (b.squad.length && b.squadGroups[0].order !== 'attack' && d < (F.step === 2 ? 9 : 14)) cmd('attack');
    return;
  }
  inp.guardHold = false;
  if (b.squad.length && b.squadGroups[0].order === 'attack') cmd('follow');
  // 行き先
  let q = null;
  if (F.step === 0) q = null;
  else if (F.step === 1) q = { x: EDGE.x, z: EDGE.z + EDGE.r - 1.5 };   // K358：堀の際の輪の後ろ端（馬出の弓の届く際で立ち止まらない）
  else if (F.step === 2) {
    // K358：出撃は組の前列で受ける。本人は一列後ろ（堀の際で一人で受けて囲まれた）
    // 11/18 09:30：出撃は脇口 (±17,-23.5) で持ち場を守り (0,19) まで来ないので、足軽で出た回は討ち取り0・突き0（act bot mikastorm_2）。
    //   人数の多い方の出撃へ、脇口を押さえる先手の一列後ろ（三日月堀の外 ±19,-12）まで出て受ける
    // 12/05 13:50 クラウド suwahara の持ち主：退いて戻った後、人数の多い方へ向かうと反対の脇口まで三十m 歩いて段が終わった（描かずの足跡 89〜107秒）。三人より多く残る組のうち、本人に近い方へ
    const so = (F.sorties || []).filter((g) => !gone(g)).sort((a, c) => (c.count > 3) - (a.count > 3) || Math.abs(a.center().x - u.pos.x) - Math.abs(c.center().x - u.pos.x))[0];
    q = so && !lordBack ? { x: Math.sign(so.center().x || 1) * 19, z: -12 } : { x: 0, z: 19 };
    // 11/18 16:00 クラウド：陣の前 (0,19) から (±19,-12) へまっすぐ向かうと三日月堀の底を突っ切り、底から上がれず物見櫓の矢を浴びて倒れた（act bot sortie 86・88秒）。堀の外 (±19,0) を回る
    if (q.z < 0 && u.pos.z > -2 && Math.abs(u.pos.x) < Math.abs(q.x) - 2.5) q = { x: q.x, z: 0 };
  }
  else if (F.step === 3) {
    // 搦手の敵が門破りに迫っていれば迎え撃ち、そうでなければ門破りと一緒に門へ
    const fl = F.flank && !gone(F.flank) ? F.flank.center() : null;
    // 門破りの組の少し後ろについて行き、門にかかったら馬出の内で搦手からの敵に備える（先走って矢玉を一人で浴びない）
    // 11/18 cloud-34 の見回り（162秒に門破り一人のそばで本人が野にひとり）：一番人数の多い門破りの組について行く（初めの組の残り一人を追わない）
    const live = F.rams.filter((r) => r.count).sort((a, c) => c.count - a.count)[0] || F.ram;
    const rc = live.center();
    const atGate = F.gate.alive && Math.abs(rc.x) < 5 && rc.z < MOAT.z + 3;
    const fq = { x: rc.x, z: rc.z + 3 };
    // 二の門にかかったら、門の前を塞がないよう枡形の西の端で待つ
    if (!F.gate.alive && inMasu(u.pos.x, u.pos.z)) { q = WAIT; if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.5) goTo(p, inp, q.x, q.z, 1.5); return; }
    const follow = reg(rc.x, rc.z) === my && Math.hypot(rc.x - u.pos.x, rc.z - u.pos.z) > 4 ? fq : route(b, u.pos.x, u.pos.z, fq);
    // 12/24 04時 クラウド suwahara の持ち主（act bot --mobile 0441 足軽 breach 97〜540秒〔失〕・跡 (−10,44〜51) で命百のまま立つ）：門破りの組が皆討たれると live は討たれた組（F.ram）の
    //   跡の真ん中で、遊び手は門の六十m 手前に立ち続け、大久保の大槌（門の三十五m 内で打つ・K1211SW）も回らず日暮れで負けた。遊ぶ人と同じく門の印（馬出の内）へ向かう。?k1224sw8=0 で前
    const noRam = K1224SW8 && F.gate2.alive && !F.rams.some((r) => r.count);
    q = fl && reg(fl.x, fl.z) === 0 && my === 0 && Math.hypot(fl.x - u.pos.x, fl.z - u.pos.z) < 30 ? fl : atGate || noRam ? (my === 1 || (Math.abs(u.pos.x) < 5 && u.pos.z < MOAT.z + 4) ? { x: 0, z: -22 } : route(b, u.pos.x, u.pos.z, { x: 0, z: -22 })) : follow;
  } else if (F.step === 4) {
    // 門が破れた直後は味方を先に行かせ、枡形で一息おいてから押し込む（K358：14秒では本曲輪の城兵に一人で囲まれ3回とも倒れた。城兵が浮き足立つ百秒まで待つ）
    const j = F.jokan.alive ? F.jokan.pos : F.hon.center();
    // K358：枡形の端でも本曲輪の城兵が寄せて来て倒れた。崩れる百秒までは土橋の外（堀の手前）で味方の後ろに控える
    const outside = !inUma(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z) && !inHon(u.pos.x, u.pos.z) && u.pos.z > MOAT.z + MOAT.hw;
    // 11/19 05:00 クラウド：足軽で出た回、深手を手当てして戻った後も、二の門の外に城兵が多い間は徳川の陣の前 (0,18) で六十秒立ち、本曲輪の段の討ち取り0（描かずの足跡 303〜353秒）。
    //   百五秒を過ぎて櫓が皆落ちていれば、馬出の内 (0,-14) で待ち、土橋へ出て来る城兵を受ける（信長で出陣の大将は元の陣の前のまま。04:50 の枝で大将が二回しくじった）
    // 11/19 08:50 クラウド：信長で出陣の回、門の段から枡形の内 (-3,-36) に居たまま本曲輪の段の待ちに入り、二の門から来た城兵に枡形の北西の隅 (-6,-44) へ押し込まれ、退こうにも囲まれて十五秒で倒れた（act bot storm 254秒・bot_act_1119_escortstorm_fail.md）。
    //   大将は待つ間、枡形・本曲輪・土橋・馬出の内に居れば、退きと同じ道で陣の前へ出る
    // 12/23 04時 クラウド suwahara の持ち主（act bot --mobile 0136 信長で出陣：本曲輪の段の初めに陣の前 (0,18) で 223〜313秒 動かず・突き4〜17）：
    //   大将の待ちは櫓が皆落ちていれば六十秒まで、城兵が崩れた後（最後の一戦）は待たない。?k1223sw=0 で前
    const lordT = K1223SW && !F.towerU.some((o) => o.alive) ? 60 : 105;
    const lordWait = b.G && b.G.lord && !outside && !(K1223SW && F.lastStand) && (b.t - F.stepT < lordT || gateCrowd);
    if (lordWait) { const sx = Math.sign(u.pos.x) || 1; q = inMasu(u.pos.x, u.pos.z) || inHon(u.pos.x, u.pos.z) ? outWay(u.pos.x, u.pos.z) : u.pos.z < MOAT.z + MOAT.hw + 1 && Math.abs(u.pos.x) < 5 ? { x: sx * 3, z: -24 } : u.pos.z < -6 && Math.hypot(u.pos.x - UMA.x, u.pos.z - UMA.z) < 14 ? { x: sx * 15, z: -6 } : { x: 0, z: 18 }; }
    else q = gateCrowd && inUma(u.pos.x, u.pos.z) ? { x: 0, z: -14 } : (b.t - F.stepT < (b.G && b.G.lord ? (K1223SW && F.lastStand ? 0 : lordT) : 105)) || gateCrowd ? (outside ? (b.t - F.stepT >= 105 && !(b.G && b.G.lord) && !F.towerU.some((o) => o.alive) ? { x: 0, z: -14 } : { x: 0, z: 18 }) : WAIT) : route(b, u.pos.x, u.pos.z, { x: j.x, z: j.z });
  }
  if (lordBack) q = { x: 0, z: 26 };
  F._swBotQ = q;
  if (q) {
    if (q.isStruct) q = gateFront(q);
    goTo(p, inp, q.x, q.z, 1.5);
  }
};

// 12/24 04時 クラウド suwahara の持ち主：遊び手の跡（playbot の _trace）に、本曲輪の段の行き先と浄閑の居所・命を足す（信長で出陣 storm 321〜540秒に枡形 (1,−45) に居たまま浄閑を討てず日暮れの訳を当てる）
suwahara.botDbg = (b) => { const F = b.flags, q = F._swBotQ, j = F.jokan; return F.step === 3 ? `q${q ? (q.isStruct ? 'G' : q.x.toFixed(0) + ',' + q.z.toFixed(0)) : '-'}g${F.gate.alive ? 1 : 2}:${gatePct(F)}r${F.rams.map((r) => r.count + (r.count ? '@' + r.center().x.toFixed(0) + ',' + r.center().z.toFixed(0) : '')).join('/')}` : F.step === 4 ? `q${q ? (q.isStruct ? 'G' : q.x.toFixed(0) + ',' + q.z.toFixed(0)) : '-'}J${j ? j.pos.x.toFixed(0) + ',' + j.pos.z.toFixed(0) + (j.alive ? '' : 'x') + Math.round(j.hp) : '-'}${F.lastStand ? 'L' : ''}${F.ending ? 'E' : ''}` : ''; };
export { suwahara };
// 12/12 クラウド suwahara の持ち主（act bot --mobile 04:30 足軽の回）：締めの逆寄せ（k780_jikan の「取って返す新手」二十五人）は本人へ素の刃のまま来て、
//   本曲輪の段の城兵（本人へ 0.4 倍）を斬り抜けて命の減った本人が侍から 187 受け、十一秒で命二割を切り「退」で締まった（一戦 444秒・逆寄せの討ち取り0）。
//   諏訪原だけ、新手の本人への刃を本曲輪の守りと同じ 0.4 倍に揃える（味方との斬り合いの倍・数・刻はそのまま）。?k1212sw=0 で前
// 12/12 12時半 クラウド suwahara の持ち主（act bot --mobile 12:27 足軽の回）：0.4 倍でも、新手二十五人に囲まれ背から六太刀（5〜9）を十秒で受け、
//   命六割から一割へ落ちて 444秒で倒れた（逆寄せ 420秒〜・逆寄せの討ち取り少）。囲まれている間は 0.3 倍、命五割を切れば 0.2 倍に（川田と同じ段の和らげ）。
//   味方との斬り合いの倍・数・刻はそのまま。?k1212sw=0 で前
// 12/23 07時 クラウド suwahara の持ち主（act bot --mobile 0636 足軽 794秒★★「隊が一点に重なって動かない」取って返す新手十人 @6,−32）：城の外から湧いた新手は、
//   本人が枡形・本曲輪の内へ入ると本曲輪の南の塀の外から塀越しに本人へ真っすぐ寄って重なった。本人が塀の内にいる間は、一の門・二の門の道（routeU）を辿らせる（届く敵がいればその敵と斬り合うのは前と同じ）。
//   本人が外へ出るか、組が崩れたら前の attack に戻す。数・強さ・刻は同じ。?k1223sw5=0 で前
// 12/24 11時（K1224SW14）：城の内・土橋・馬出・空堀の底にいる新手が、城の外の本人へ打って出る中継ぎ点（城の外にいれば null＝本人へまっすぐ）
function swOutWay(x, z, P) {
  const s = Math.sign(P.x) || 1;
  if (inMasu(x, z)) return Math.abs(x) > GATE.w / 2 - 1 && z < HON.z1 - 2 ? { x: 0, z: HON.z1 - 3 } : { x: 0, z: MOAT.z + MOAT.hw + 2 };
  if (inHon(x, z)) {
    if (x > GATE2.x - 0.5 && x < GATE2.x + 7 && Math.abs(z - GATE2.z) < GATE2.w / 2 + 1) return { x: GATE2.x - 3, z: GATE2.z };   // 二の門の口の帯：くぐって枡形へ
    if (x < -(MASU.hw - 0.5) && z > MASU.zN - 2.5) return { x: -(MASU.hw + 4), z: MASU.zN - 5 };   // 枡形の西の脇：北を回る
    if (x < MASU.hw + 2 && z <= MASU.zN - 1) return { x: MASU.hw + 4, z: MASU.zN - 4 };            // 枡形の北：東の脇へ
    return { x: GATE2.x + 5, z: GATE2.z };                                                         // 枡形の東：二の門の外の前へ
  }
  if (Math.abs(x) < 5 && z < MOAT.z + MOAT.hw && z > HON.z1 - 1) return { x: 0, z: -23.5 };   // 一の門の口・土橋：馬出の内へ渡る
  if (inMoatBed(x, z)) return { x: Math.abs(x) > 12 ? x : s * 14, z: MOAT.z + MOAT.hw + 2.5 };
  if (inUma(x, z)) return { x: s * 12.5, z: -23.5 };                                             // 馬出の内：北の脇口へ
  if (z < -15 && Math.abs(x) > UMA.r - 1 && Math.abs(x) < 16) return { x: Math.sign(x) * 13, z: -13 };   // 脇口を出たら馬出の土塁の角を回る
  return null;
}
// 12/28 15時 K1228SW2：寄せの備の持ち場の付け直し（旗持ち・大久保組の attack の戻し）を一つの口にし、城が落ちた後（F.ending・締めの逆寄せの間）も回す。
//   今まで F.ending の早い return の後ろにあり、浄閑が討たれて win の後は回らず、共通の sideGuard（guard_refill.js）で attack にされた大久保組の残りが
//   狙いの無いまま締めの間ずっと立った（描かずの探り：sideGuard の一回だけが attack にし、戻しが一度も来ない）。?k1228sw2=0 で前
function swStdTick(rt, F) {
  if (F.step >= 3 && rt.t > (F.stdT || 0)) {
    F.stdT = rt.t + 2;
    // 12/24 K1224SW11：共通の下知で attack にされ狙いの無い大久保組は、門の段は門への道すじ、本曲輪の段は浄閑への道すじへ戻す
    const og = F.okuboG;
    // 12/26 02時 クラウド suwahara の持ち主（act bot --mobile 0216 足軽 643〜820秒「塀に塞がれ:大久保組@−18,−35」×7）：本曲輪の南の塀の内の際で、塀の外の相手（締めの逆寄せ）を狙って三分押し付いた。
    //   本曲輪の段は、狙いが塀の向こう（本曲輪の内と外が違う）なら狙いの無い者と同じく道すじへ戻す。?k1226sw3=0 で前
    const across = (u) => K1226SW3 && F.step >= 4 && u.target && !u.target.isStruct && u.target.pos && inHon(u.pos.x, u.pos.z) !== inHon(u.target.pos.x, u.target.pos.z);
    //   0221 の後：塀の外 (11,−27) でも attack のまま「着いて待つ」が一分続いた。本曲輪の段で、皆が三m 内に相手を持たず六秒立ち止まっていたら同じく戻す
    //   12/26 03時（act bot --mobile 0323 信長で出陣 422〜739秒「着いて待つ:大久保組@0,−38 ord=move」×5）：浄閑が討たれた後、どこかの下知の move で枡形の口に着いたまま五分立った。
    //   本曲輪の段で move に着いて六秒立ち止まった時も同じく道すじ（浄閑が討たれた後は本人の脇）へ戻す（本人の組は除く）。?k1226sw5=0 で前
    //   12/27 12時 クラウド suwahara の持ち主（act bot --mobile 1152 信長で出陣 217〜277秒「敵が遠く歩けず:大久保組@−4,−33 ord=move n=1」×4）：門の段にも、下知の move で二の門の敷居に着いたまま一分立った。
    //   門の段（段3）でも move に着いて六秒立ち止まったら、門の段の道すじ（_okAs3）へ戻す。?k1227sw8=0 で前
    const ogMv = (K1226SW5 && F.step >= 4 || K1227SW8 && F.step === 3) && og && og.order === 'move' && !(rt.squadGroups || []).includes(og);
    const idle = K1226SW3 && og && og.count && (F.step >= 4 && og.order === 'attack' || ogMv) && og.units.every((u) => !u.alive || ((!u.target || !u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 3) && Math.hypot(u.vel?.x || 0, u.vel?.z || 0) < 0.3));
    F._ogIdle = idle ? (F._ogIdle || 0) + 2 : 0;
    // 1/2 03時 クラウド suwahara の持ち主（描かずの探り _sw_okubo_probe 信長で出陣 270〜400秒：大久保組の残り一人が ord=move・行き先 (14,−40)〔二の門の内〕のまま、
    //   行き先へ真っすぐ向かって城の外の馬出の西 (−19,−5)〜空堀の底 (−12,−30) を百三十秒うろつき、act bot の「塀に塞がれ／敵の前で歩けず:大久保組@3,−33」の元になった）：
    //   move は道すじ（route）を通らず空堀と塀を真っすぐ横切るので、六秒立ち止まるのを待つ K1227SW8・K1226SW5 では動き続ける者を拾えない。
    //   行き先が城の内（枡形・本曲輪）で組の誰かが城の外にいる move は、待たずに道すじの assault へ戻す（本人の組は除く・二秒ごと）。?k0102sw1=0 で前
    const mvX = K0102SW1 && og && og.count && og.order === 'move' && og.dest && Number.isFinite(og.dest.x) && (inMasu(og.dest.x, og.dest.z) || inHon(og.dest.x, og.dest.z)) && !(rt.squadGroups || []).includes(og) && og.units.some((u) => u.alive && !inMasu(u.pos.x, u.pos.z) && !inHon(u.pos.x, u.pos.z));
    if (K1224SW11 && og && og.count && (og.order === 'attack' || ogMv && F._ogIdle >= 6 || mvX) && !og.routed && (F._ogIdle >= 6 || mvX || og.units.every((u) => !u.alive || !u.target || across(u)))) {
      if (K1226SW3) { F._ogIdle = 0; for (const u of og.units) if (u.alive && (across(u) || u.target)) u.target = null; }
      og.order = 'assault'; og.dest = null; og.onArrive = null;
      og.assault = F.step >= 4 ? (u) => routeU(rt, u, K1226SW2 && F._swTarget ? F._swTarget() : F.jokan.alive ? { x: F.jokan.pos.x, z: F.jokan.pos.z } : F.hon.center()) : (F._okAs3 || ((u) => routeU(rt, u, { x: 0, z: -44 })));
      for (const u of og.units) if (u.alive) u.aiT = 0;
    }
    for (const g of [F.okuboG, F.left, F.right, ...(F.rams || [])]) {
      if (!g || !g.count || g.order !== 'assault') continue;
      // K1228SW3（12/28 16時・act bot --mobile 1600 足軽 342〜397秒「門破りの組 n=1 assault @6,17 行き先無し」・thinkBody の officerThink の口で終わる）：組の残りが馬印持ち（isStandard）だけになると、
      //   共通の officerThink は馬印持ちの行き先を空にして立たせる。この戦の寄せの備だけ、残りが馬印持ちだけなら筋書きの行き先（officerHold）で攻め口の点へ歩かせる。?k1228sw3=0 で前
      if (K1228SW3 && !g.units.some((u) => u.alive && !u.isStandard)) for (const u of g.units) {
        if (!u.alive || !u.isStandard || typeof g.assault !== 'function') continue;
        const st = g.assault(u), sx = st && (st.pos ? st.pos.x : st.x), sz = st && (st.pos ? st.pos.z : st.z);
        if (st && !st.isStruct && Number.isFinite(sx) && Number.isFinite(sz) && (!u.officerHold || u.officerHold._sw3)) u.officerHold = { to: { x: sx, z: sz }, _sw3: true };
      }
      let x = 0, z = 0, n = 0;
      for (const u of g.units) if (u.alive && !u.stdHeld && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
      // 旗は仲間の塊へまっすぐ向かうと馬出の土塁に掛かって (1,-17) に残った。仲間と同じ道すじ（route）で塊へ
      const s = n && g.units.find((u) => u.alive && u.stdHeld);
      const r = s ? route(rt, s.pos.x, s.pos.z, { x: x / n, z: z / n }) : null;
      if (n) g.anchor = r ? (r.pos ? { x: r.pos.x, z: r.pos.z } : { x: r.x, z: r.z }) : { x: x / n, z: z / n };
      else for (const u of g.units) if (u.alive && u.stdHeld) { u.stdHeld = false; u.aiT = 0; }
    }
  }
}
function swWaveRoute(rt, g) {
  if (!K1223SW5 || g.routed || (g.order !== 'attack' && g.order !== 'assault')) return;
  const P = rt.player?.u, inside = P?.alive && (inMasu(P.pos.x, P.pos.z) || inHon(P.pos.x, P.pos.z));
  const outZ = K1225SW20 ? HON.z1 - 0.3 : HON.z1 + 1;   // K1225SW20：一の門の敷居（z −34.3〜−33）も城の外に数える
  const out = K1224SW14 && !inside && P?.alive && P.pos.z > outZ && g.units.some((u) => u.alive && swOutWay(u.pos.x, u.pos.z, P.pos));
  if (out && (g.order === 'attack' || (g._swWaveRt && g._swWaveOut !== true))) {
    g._swWaveRt = true; g._swWaveOut = true; g.order = 'assault';
    g.assault = (u) => {   // 中継ぎ点は共通の assault の散らし（一・一×√(席+1)m）を先に引き、どの席でも点そのものを踏ませる（routeU の K1223SW8 と同じ）
      const pu = rt.player.u, q = swOutWay(u.pos.x, u.pos.z, pu.pos);
      if (!q) return { x: pu.pos.x, z: pu.pos.z };
      const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m);
      if (!(r > 2)) return q;
      const sx = q.x - Math.sin(a) * r, sz = q.z - Math.cos(a) * r;
      // 12/25 11時（K1225SW29・act bot 1042 信長で出陣 592秒★★ 取って返す新手二十四人 @−3,−27 重なり十四組）：散らした点が中継ぎの帯（土橋）の内に落ちると、
      //   着いても帯を出られず次の中継ぎ点が変わらず、点の上で重なり止まった。散らした点の二m 内に着いたら、その中継ぎ点の間は点そのものへ進ませる（?k1225sw29=0 で前）
      if (K1225SW29) { const key = q.x * 1000 + q.z; if (u._swOutQ === key) return q; if (Math.hypot(u.pos.x - sx, u.pos.z - sz) < 2) { u._swOutQ = key; return q; } }
      return { x: sx, z: sz };
    };
    for (const u of g.units) u.aiT = 0;
    return;
  }
  if (out) return;
  if (inside && g._swWaveOut) { g._swWaveOut = false; g.order = 'attack'; }
  if (inside && g.order === 'attack') {
    g._swWaveRt = true; g.order = 'assault';
    g.assault = (u) => { const pu = rt.player.u, q = routeU(rt, u, { x: pu.pos.x, z: pu.pos.z }); return K1223SW9 && q && !q.isStruct && inHon(u.pos.x, u.pos.z) ? kuraWay(u.pos.x, u.pos.z, q) : q; };   // 12/23 14時：本曲輪の内では館・蔵の角を回る（?k1223sw9=0 で前）
    for (const u of g.units) u.aiT = 0;
  } else if (K1224SW17 && !inside && P?.alive && P.pos.z > outZ && g._swWaveRt && g.order === 'assault' && g._swWaveOut !== 'chase') {
    g._swWaveOut = 'chase'; g.assault = () => { const pu = rt.player.u; return { x: pu.pos.x, z: pu.pos.z }; };   // K1224SW17：城を出たら本人へ真っすぐ寄せ続ける
    for (const u of g.units) u.aiT = 0;
  } else if (!inside && g._swWaveRt && g.order === 'assault' && !(K1224SW17 && g._swWaveOut === 'chase')) { g._swWaveRt = false; g._swWaveOut = false; g.order = 'attack'; g.assault = null; }
}
const SW30_DONE = new WeakSet();
suwahara.k780WaveTick = (rt, W) => {
  const g = W?.g;
  if (g) swWaveRoute(rt, g);
  // 12/26 03時半 クラウド suwahara の一時間の持ち主（act bot --mobile 描かず 0339・POSLOG：足軽 486〜714秒・信長 490〜783秒に本人の討ち取りが一人も増えず、
  //   本人の二十五m 内の新手が 16→90 人・125 人に積もった）：共通の逆寄せは波が時切れ（着いて四十五秒・出て百十秒）でも前の組をそのまま残し次を送るので、
  //   本人の命が床（二割六分）に貼り付いたまま六波が重なり、本人は避けるばかりで斬れず、携帯の本物の兵も上限へ寄った。
  //   次の波が出たら、前の波の残りは「新手が崩れた」として背を向けて城の奥・野へ退かせる（消さない・逃げる兵は共通の崩れのまま討てる。波の数・強さ・刻は同じ）。?k1226sw4=0 で前
  if (K1226SW4 && g && rt._swLastWave !== g) {
    const prev = rt._swLastWave; rt._swLastWave = g;
    if (prev && !prev.routed && prev.units?.some((u) => u.alive && !u.fleeing)) {
      prev.order = 'flee'; prev.routed = true; prev.focus = null; prev.noRout = false; prev.assault = null;
      try { rt.army.routStep?.(prev, 0); } catch (e) { /* 崩しの失敗で戦を止めない */ }
    }
  }
  // 12/25 12:40 UTC クラウド suwahara の一時間の持ち主（K1497・act bot --mobile 1158「24分で101人斬った・ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」）：
  //   逆寄せの新手は組ごと本人への刃を 0.4（命五割を切ると 0.2）に和らげ、波の頭の侍大将（命は共通で倍）も一太刀五ほどで足軽と変わらなかった。
  //   侍大将その人だけ刃を二倍半・命をさらに一・六倍（足軽の一太刀二太刀で倒れず、三四合は斬り結ぶ）にして、和らげの後でも本人に一太刀十余り届く強い相手にする（数・波・命の床 0.26 は同じ・?k1225sw30=0 で前）
//   直した後 act bot --mobile 描かず 1241＝足軽 786秒 達成・討49／信長で出陣 744秒 達成・討44・問題0件（刃だけの版）
  // 12/26 20時 クラウド suwahara の一時間の持ち主（K1497・act bot --mobile 2004 足軽 締めの五〜七波が討0・描かずの探り _sw_wave_probe 600〜750秒）：
  //   本人が息継ぎで大手の南 (0,45) に下がると、新手は二の門の外から九十m 歩き、共通の「五十m 内に着いて四十五秒で次へ」が、まだ本人の二十〜三十m 先を歩く間に数え始め、
  //   斬り合って十〜二十秒で次の波に替わった（波が刃を交えず消える）。本人の十五m 内に着くまでは着いたと数えない（出て百十秒の打ち切りは共通のまま）。?k1226sw22=0 で前
  if (K1226SW22 && g && W.arr != null && !W._sw22) {
    const P0 = rt.player?.u, c = g.count && g.center ? g.center() : null;
    if (P0?.alive && c && Math.hypot(c.x - P0.pos.x, c.z - P0.pos.z) > 15) W.arr = rt.t; else W._sw22 = true;
  }
  const ld = W?.lead;
  if (K1225SW30 && ld && ld.alive && !SW30_DONE.has(ld)) { SW30_DONE.add(ld); ld.dmg = (ld.dmg || 13) * 2.5; ld.cd = (ld.cd || 1.4) * 0.85; ld.maxHp = (ld.maxHp || 150) * 1.6; ld.hp = ld.maxHp; }
  if (!K1212SW || !g) return;
  const P = rt.player?.u;
  // 12/26 05:15 UTC クラウド suwahara の一時間の持ち主（K1497・act bot --mobile 0452・0456 の感想『ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい』・締めの逆寄せで討32〜35）：
  //   K1226SW4 で前の波が積もらなくなった分、本人の命が五割より上で囲まれていない時の和らげを 0.4→0.55 に（五割を切れば 0.2・囲まれれば 0.3 は同じ・?k1226sw7=0 で前）
  const k = !P?.alive ? 0.4 : P.hp < P.maxHp * 0.5 ? 0.2 : P.mobbed ? 0.3 : K1226SW7 ? 0.55 : 0.4;
  if (g._swSoft !== k) { g._swSoft = k; g.dmgMultPlayer = Math.min(k, g._swBase ?? (g._swBase = g.dmgMultPlayer ?? 1)); }
};
// 同じ act bot（04:36 足軽の回）：0.4 倍にしても、本曲輪の段で命を削られたまま新手を迎え、二十九秒で命二割を切り「退」で締まった（一戦 490秒）。
//   新手が来る前の六秒の間（組頭の「槍を揃えよ」）に息を継ぎ、本人の命を六割までは戻す（六割より上はそのまま）。?k1212sw=0 で前
suwahara.k780Start = (rt) => {
  const u = rt.player?.u;
  if (!K1212SW || !u?.alive || !(u.maxHp > 0)) return;
  if (u.hp < u.maxHp * 0.6) u.hp = u.maxHp * 0.6;
  // 12/12 12時40分（act bot --mobile 12:38 足軽の回）：新手の弓は群の本人への倍が効かず、十三m から一矢12 を受けて「退」で締まり倒れた。
  //   逆寄せの間だけ、本人に立つ矢にも群の本人への倍を掛ける（共通の arrowGroupMult・軽くする向きだけ）
  if (rt.def && !rt.def.arrowGroupMult) rt.def.arrowGroupMult = true;
  if (rt.world?.def && !rt.world.def.arrowGroupMult) rt.world.def.arrowGroupMult = true;
};
// K358：共通の退き（survive）は堀と馬出の囲いを知らず、敵の中へ退いて倒れた。三割を切るまでは戦の頭（botBrain の息継ぎ）に任せる
suwahara.botDefendsFort = true;
// 11/19 02:40 クラウド：門が二つとも破れた後に三割を切ると、共通の退き（survive）が味方の方へ下がり空堀の底へ降りて、隅櫓の矢の下を三十秒さまよい倒れた（act bot 足軽 storm 306秒）。
//   本曲輪の外（空堀・土橋・馬出のまわり）にいる間は、三割を切っても戦の頭の退き道に任せる
// 11/19 05:50 クラウド：信長で出陣の回、門破りの段に馬出の内 (-2,-11) で三割を切ると、共通の退きが味方（門破り）の方へ下がり馬出の西の奥 (-9,-22) へ出て隅櫓の矢を浴び倒れた（act bot breach 91秒）。
//   門破りの段に馬出の内にいる間も、戦の頭の退き道（馬出の南の奥で構えて待つ）に任せる
suwahara.botOwnRetreat = (b) => { const F = b.flags, u = b.player.u; return (F.step === 3 && inUma(u.pos.x, u.pos.z)) || (F.step === 4 && !inHon(u.pos.x, u.pos.z) && !inMasu(u.pos.x, u.pos.z) && u.pos.z < 0); };
// K358：信長で出陣の旗本は既定では全員鉄砲で、寄せた出撃の槍を受ける者がいず、大将が一人で囲まれ倒れた。槍の供を前に立てる（稲生・森部と同じ）
suwahara.lordHata = { spear: 20, gun: 10 };

// 11/28 クラウド suwahara の持ち主（K564）：携帯（iPhone 横の見なし・描かず）の本物の兵の山が 293（上限 250 越え・50秒の囲みの段で徳川 201）。
//   越前と同じく、携帯で上限を越える間だけ、本人から百三十m より遠い名無しの味方で斬り合っていない者から外し、なお越える時は八十m より遠く狙いも無い者を外す。
//   城兵（武田）・前線・斬り合いは減らさない。パソコンは今まで通り
// 11/29 09時 K564：携帯の出撃の段（段2）は、上で外して空いた枠に共通の depth_real.js が遠くの備（一度に九人）を新しく立て、出撃の組み立てと重なって 46〜48秒に山 258〜266（描かずの携帯の見なし）。
//   段2の間だけ、遠くの備を立てる遊びの枠を四十→九十人に（立っている備はそのまま。段3からは元の四十）
// 11/29 11時 K564：段2の斬り合い（50〜51秒）で、倒れた足軽の笠を地に落とす形（army_combat.js dropHat の fallenHat）を、その姿で初めて作るコマが 10ms 太り一コマ 43〜50ms（描かずの携帯の見なし）。
//   携帯は半秒ごとに本人の六十m 内の兵の姿を三つまで見て、まだ作っていない笠の形と脱げた頭を先に作っておく（見た目・落とす数は同じ。作った形は共通の置き場に残る）
// 12/05 クラウド suwahara の持ち主（K168 すり抜け）：描かずのすり抜けの数え（clip_probe 420秒）で、本曲輪の城兵が一の門の東の塀の内 (4〜10,-34.4) に
//   押し寄せ、押し合いの小さな一歩（0.35m 以下は共通の collide が跨ぎを見ない）で大手の南の塀を内から外へ十二回抜けた。
//   一コマ前と居る区切りが替わったら前の位置へ戻す（よじ登り・櫓の上は見ない）
function swWallKeep(rt) {
  //   枡形の北の塀 (z=-46) も同じく内から本曲輪へ抜けた（二回）ので、区切り（外・枡形・本曲輪）ごとに見る。門の口の2.6m 内と、3m より大きな置き直しは見ない
  const reg = (x, z) => inMasu(x, z) ? 1 : inHon(x, z) ? 2 : 0;
  const nearGate = (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < GATE.w / 2 + 0.8 || Math.hypot(x - GATE2.x, z - GATE2.z) < GATE2.w / 2 + 0.8;
  for (const u of rt.army.units) {
    if (!u.alive || u.climb || u.perch) { u._swWk = 0; continue; }
    const x = u.pos.x, z = u.pos.z;
    if (Math.abs(x) > HON.x1 + 2 || z > HON.z1 + 2 || z < HON.z0 - 2) { u._swWk = 0; continue; }
    const r = reg(x, z) + 1;
    if (u._swWk && u._swWk !== r && !nearGate(x, z) && !nearGate(u._swWx, u._swWz) && Math.hypot(x - u._swWx, z - u._swWz) < 3) { u.pos.x = u._swWx; u.pos.z = u._swWz; if (u.vel) { u.vel.x = 0; u.vel.z = 0; } u._cpx = undefined; continue; }
    u._swWk = r; u._swWx = x; u._swWz = z;
  }
}
function swHatWarm(rt, dt) {
  if (!isTouch) return;
  const F = rt.flags, me = rt.player?.u; if (!me) return;
  if ((F._swHatT = (F._swHatT || 0) - dt) > 0) return;
  F._swHatT = 0.5;
  const seen = F._swHatSeen || (F._swHatSeen = new Set());
  let k = 0;
  for (const u of rt.army.units) {
    if (k >= 3) break;
    const L = u.look; if (!u.alive || u.isPlayer || !L || u.id % 3 !== 0) continue;
    if (!(L.hat === 'jingasa' || L.hat === 'jingasa_n' || (rt.world?.def?.fallenHelmets && L.hat?.startsWith('kabuto')))) continue;
    if (Math.abs(u.pos.x - me.pos.x) > 60 || Math.abs(u.pos.z - me.pos.z) > 60) continue;
    let key; try { key = lookKey(L); } catch (e) { continue; }
    if (seen.has(key)) continue;
    seen.add(key); k++;
    try { const bare = L.hat === 'jingasa' || L.hat === 'jingasa_n'; bodyGeometry(key, L, true, bare ? 'fallenHat' : 'head'); headOf(L, true); headOf(L, false); } catch (e) { /* 作れなければ落ちる時に作る */ }
  }
}
// 12/24：搦手の城兵の狙い＝大久保の槍組の生きた一人（本人に付き従う組）か本人
// 12/25 16時 クラウド suwahara の持ち主（act bot --mobile 1606 足軽：門の段 72〜146秒 本人の討0・K1497「一段ごとに骨を折る」）：二度目（東）の搦手は本人を狙う（一度目の西は前のまま槍組から）。?k1225sw31=0 で前
function swFlankFocus(rt, g) {
  const F = rt.flags, e = F.escortG;
  if (K1225SW31 && g?._east && rt.player?.u?.alive) return rt.player.u;
  const u = e && e.count ? e.units.find((x) => x.alive && !x.gone && !x.fleeing) : null;
  return u || (rt.player?.u?.alive ? rt.player.u : null);
}
function swFreeRoom(rt, need) {
  const me = rt.player?.u; if (!me) return;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  let left = n + need - realCapOf(rt.def);
  if (left <= 0) return;
  const far = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
  const gs = rt.army.groups.filter((g) => g.team === me.team && !g.isPlayerSquad && /囲み/.test(g.name || '')).sort((a, b) => b.count - a.count);
  for (const g of gs) {
    if (left <= 0) break;
    const live = g.units.filter((u) => u.alive && !u.gone && !u.name && u.type !== 'busho' && !u.atk && !u.target && far(u) > 50).sort((a, b) => far(b) - far(a));
    let keep = g.units.filter((u) => u.alive && !u.gone).length;
    for (const u of live) { if (left <= 0 || keep <= 20) break; try { rt.army.despawn(u); left--; keep--; } catch (e) { /* そのまま */ } }
  }
}
let swRoomUp = false;
Object.defineProperty(suwahara, 'depthRealRoom', { get: () => (swRoomUp ? 90 : 40), enumerable: true, configurable: true });
function swMobileCap(rt, dt, room = 0) {
  const F = rt.flags, me = rt.player?.u;
  // 12/23 08時：出撃の枠を先に空ける一度（room）は、携帯でなくても空ける（K1270 の上限 150 は全ての端末）
  if ((!isTouch && !(K1223SW6 && room)) || !me) return;
  if (!room && (F._swCapT = (F._swCapT || 0) - dt) > 0) return;
  // 11/29 09時 K564：出撃の段（段2）は一秒ごとの見直しの間に、出撃の組み立て（一コマ二人）と外した者の足し戻しで 46〜48秒に山 265〜266（描かずの携帯の見なし 4本中3本）。
  //   段2の間は0.2秒ごとに見直す（数えるだけなら軽い）
  F._swCapT = F.step === 2 ? 0.2 : 1;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  //   段2は見直しの間（0.2秒）の出撃の組み立てと出入りで2〜4人越えるので、上限の八人手前を的にする
  const over = n + room + (F.step === 2 ? 8 : 0) - realCapOf(rt.def);
  if (over <= 0) return;
  F._swCapT = Math.min(F._swCapT, 0.5);
  let left = over - pruneFar(rt, me, over, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk, 130);
  if (left > 0) left -= pruneFar(rt, me, left, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !u.target, 80);
  // 探りの数え（50秒・山 296）：越えの元は打って出る馬出の出撃（武田32）と、囲みの備（keepReal・八組×12）と行軍の列（飾りの味方18）がみな本人の八十m の内に居ること。
  //   なお越える時は、①着いた後の行軍の列を、本人の四十m 外か画面の外の者から外す（三人残す）②囲みの備を、斬り合わず画面の外で本人の四十m 外の者から外す（一組六人は残す＝振り返ると囲みが見える）
  const gone = (u) => { try { rt.army.despawn(u); left--; } catch (e) { /* そのまま */ } };
  const far = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
  const mg = F.marchG;
  if (left > 0 && mg?.units && rt.t > 5) {   // 11/28 23時：三十秒から五秒に（携帯の山 259 は15秒・行軍の列18が外れる前だった）
    const live = mg.units.filter((u) => u.alive && !u.gone && !u.name && u.type !== 'busho').sort((a, b) => far(b) - far(a));
    let keep = live.length;
    // 11/29 K564：出撃の枠を先に空ける時（room）と45秒より後は、着いた列は飾りなので画面の内・近くでも外す（描かずの携帯の見なし 46秒 山258 は列17が残っていた）
    const loose = room > 0 || rt.t > 45;
    for (const u of live) { if (left <= 0 || keep <= 3) break; if (!loose && far(u) < 40 && u.offscreen === false) continue; gone(u); keep--; }
  }
  if (left > 0) {
    for (const g of rt.army.groups) {
      if (left <= 0) break;
      if (g.team !== me.team || g.isPlayerSquad || !/囲み/.test(g.name || '')) continue;
      const live = g.units.filter((u) => u.alive && !u.gone);
      let keep = live.length;
      for (const u of live.sort((a, b) => far(b) - far(a))) {
        if (left <= 0 || keep <= 6) break;
        if (u.name || u.type === 'busho' || u.atk || u.target || u.offscreen === false || far(u) < 40) continue;
        gone(u); keep--;
      }
    }
  }
  // 11/29 K564：なお越える時（46〜52秒 山254 が六秒続いた）は、囲みの備の四十m より遠い斬り合わない者を画面の内でも外す（遠い囲みは小さく、一組四人は残す）
  if (left > 0) {
    for (const g of rt.army.groups) {
      if (left <= 0) break;
      if (g.team !== me.team || g.isPlayerSquad || !/囲み/.test(g.name || '')) continue;
      const live = g.units.filter((u) => u.alive && !u.gone);
      let keep = live.length;
      for (const u of live.sort((a, b) => far(b) - far(a))) {
        if (left <= 0 || keep <= 4) break;
        if (u.name || u.type === 'busho' || u.atk || u.target || far(u) < 40) continue;
        gone(u); keep--;
      }
    }
  }
  // 11/29 09時 K564：本人が大手の前 (-2,16) に居ると囲み95人のうち50〜62人が四十m の内で、46〜48秒に山 254〜266（描かずの携帯の見なし 4本中2本）。
  //   なお越える時は、画面の外か二十二m より遠い斬り合わない囲みの兵も外す（一組四人は残す）
  if (left > 0) {
    for (const g of rt.army.groups) {
      if (left <= 0) break;
      if (g.team !== me.team || g.isPlayerSquad || !/囲み/.test(g.name || '')) continue;
      const live = g.units.filter((u) => u.alive && !u.gone);
      let keep = live.length;
      for (const u of live.sort((a, b) => far(b) - far(a))) {
        if (left <= 0 || keep <= 4) break;
        if (u.name || u.type === 'busho' || u.atk || u.target || (far(u) < 22 && u.offscreen !== true)) continue;
        gone(u); keep--;
      }
    }
  }
}
// 12/12 06時 クラウド suwahara の持ち主（台帳 05:08 の照らしの★★）：締めの逆寄せの三波目は、出所の無い共通の置き方（k830WaveSpot・本人の九十m 先）で
//   城の外から湧き、本曲輪へ入ってから枡形の西の塀の外 (−13,−44) で本人（枡形の内）へ真っすぐ寄ろうとして塀に塞がれ、二十三人が一点に重なり止まった。
//   本人が枡形の内なら二の門の正面（本曲輪の東の内）から、本曲輪の内なら本曲輪の奥の、本人から一番遠く塀を挟まない所から「取って返す」（城の奥へ退いた城兵が戻る形）。
//   城の外にいる時は今まで通り。数・強さ・刻は同じ。?k1212sw=0 で前
suwahara.k780WavePlace = (rt, p) => {
  if (!K1212SW || !p) return null;
  const W = rt.world, A = rt.army;
  const ok = (q) => {
    if (W?.walkable?.(q.x, q.z) === false) return false;
    try { if (A?.wallBetween?.(q, -1, p)) return false; } catch (e) { return false; }
    return true;
  };
  if (inMasu(p.x, p.z)) {
    for (const q of [{ x: 22, z: GATE2.z }, { x: 17, z: GATE2.z }]) if (ok(q)) return q;
    return { x: 22, z: GATE2.z };
  }
  // K1224SW14：本人が城の外（大手の南・九十m 内）なら、二の門の外（本曲輪の東の内・塀の向こうで見えない所）から取って返す
  if (K1224SW14 && !inHon(p.x, p.z) && p.z > HON.z1 + 1 && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 90) {
    for (const q of [{ x: 22, z: GATE2.z }, { x: 18, z: GATE2.z - 4 }]) if (W?.walkable?.(q.x, q.z) !== false) return q;
  }
  if (!inHon(p.x, p.z)) return null;
  let best = null, bd = 0;
  // 12/27 16時 クラウド suwahara の持ち主（act bot --mobile 1631 足軽 439秒★「行き先があるのに20秒動かない」取って返す新手 @21,−81・態[遠止箱]）：
  //   出所の (±22,−80) は本曲輪の奥の井楼櫓 (−22,−80)・(22,−82) の四本の柱（solidCircle 半径〇・五・中から一・三m）の真上で、幅十二m の並びの者が柱の間に湧き、
  //   本人へ向かう一歩が柱に塞がれて立った。出所を櫓の南（柱から四m 余り外・蔵と館に掛からない所）へずらす（数・強さ・刻は同じ）。?k1227sw10=0 で前
  const cz = K1227SW10 ? -74.5 : -80;
  for (const q of [{ x: -22, z: cz }, { x: 22, z: cz }, { x: 0, z: K1225SW35 ? -79 : -83 }, { x: -24, z: -58 }, { x: 24, z: -58 }]) {
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > bd && d >= 22 && ok(q)) { bd = d; best = q; }
  }
  return best;
};
// 12/24 13時 クラウド suwahara の一時間の持ち主（12/24 12:05 の【未】「退」の締め二つの照らし：act bot --mobile 描かず THREE_LOCAL の
//   既定（K1224SW14 入り）と ?k1224sw14=0 を並べて流し、1245-2（入り）577秒・1249（切り）544秒の両方とも『退』＝命二割二分で締まり十二分に届かず。
//   受けた傷は弓117・侍96（入り）／鉄砲52（切り）＝K1224SW14 のせいでなく、本曲輪の塀の上の弓・鉄砲と新手の囲みで命が削られる）
//   → 天王寺砦・木ノ芽・有岡と同じく、十二分までは逆寄せの間の本人の命を二割六分で下支えし『退』で締めない（波の数・強さ・刃は同じ。信長で出陣は前の通り）。?k1224sw15=0 で前
if (!/[?&]k1224sw15=0(&|$)/.test(globalThis.location?.search || '')) suwahara.k780HoldTick = (rt) => { if ((rt.t || 0) >= 720) return; const mu = rt.player?.u; if (mu?.alive && (!rt.G?.lord || !/[?&]k1225sw28=0/.test(globalThis.location?.search || '')) && mu.maxHp && mu.hp < mu.maxHp * 0.26) mu.hp = mu.maxHp * 0.26; };
// 12/25 10時45分 クラウド suwahara の一時間の持ち主（act bot --mobile 1023・1032：信長で出陣が 379秒・257秒で締まり、逆寄せが出ず十二分に届かず＝K658 の十五分ほどに足りない）：
//   長篠城と同じく、信長で出陣でも締めの前に全戦共通の逆寄せ（k780_jikan）を出す（足軽と同じ十二〜十三分・新手の数・強さ・刃の和らげは同じ）。?k1225sw27=0 で前
// 12/26 08時半 クラウド suwahara の一時間の持ち主（act bot --mobile 0805 ★「号令『続け』で組の三人が後傷のまま（394秒）」）：K1226SW6 の組の新手は戦の update（F.step 2〜4）で回るが、
//   逆寄せの間は戦の update が止まる（k780_jikan の frozen）ので、後傷・手負い・倒れかけの者が組の名簿に残ったまま号令に応えなかった。
//   逆寄せの間も毎コマの口（k780HoldTick）から二秒ごとに、動けない名無しの者を組の名簿から外し（消さない・ただの退く味方）、動ける者が三人を割ったら大久保組から槍六人を二度まで（四十秒あけ）回す。?k1226sw10=0 で前
const K1226SW10 = !/[?&]k1226sw10=0/.test(globalThis.location?.search || '');
// 12/26 13時 クラウド suwahara の一時間の持ち主（act bot --mobile 1250 ★ 539秒 storm「号令『続け』で四人のうち後傷三人」）：二秒ごとの外しの間に号令が来ると後傷の者が組に残り、
//   締めの逆寄せ（362〜720秒）が長いので大久保組の槍二度は五百秒より前に尽きていた。外しを半秒ごとに、槍の回しを四度まで（三十秒あけ）に。?k1226sw11=0 で前
const K1226SW11 = !/[?&]k1226sw11=0/.test(globalThis.location?.search || '');
function swCtrSquad(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!F || !P?.alive || !rt.squad || rt.t < (F._swCtrQT || 0)) return;
  F._swCtrQT = rt.t + (K1226SW11 ? 0.5 : 2);
  const able = (s) => s.alive && !s.fleeing && !(s.rearWound || s.woundOut || s.downed || s.dying);
  for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && !u.isPlayer && !u.roster && !able(u)) rt.squad.splice(i, 1); }
  // 同じ回（act bot --mobile 0850 ★ 信長で出陣 510秒「突撃から3秒たっても組の四人が動かない」先頭の兵 号令 attack・的 無・行き先 無）：逆寄せの波が本人から十余m より遠いと、
  //   組の兵は寄せの距離の内に敵が無く立ったままだった。号令が突撃で組の誰も的を持たない時は、本人の四十五m 内で一番近い新手を組の狙い（focus）にする（数・強さは同じ）
  for (const g of rt.squadGroups || []) {
    if (g.order !== 'attack' || (g.focus && g.focus.alive && !g.focus.fleeing) || !g.units?.length || g.units.some((u) => u.alive && u.target && u.target.alive)) continue;
    let best = null, bd = 45;
    for (const e of rt.army?.units || []) if (e.alive && !e.fleeing && e.team !== P.team && !e.isStruct && !e.noTarget) { const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < bd) { bd = d; best = e; } }
    if (best) { g.focus = best; for (const u of g.units) u.aiT = 0; }
  }
  const n = rt.squad.filter((s) => !s.isPlayer && able(s)).length;
  if (n < 3 && (F._swCtrRe || 0) < (K1226SW11 ? 4 : 2) && rt.t > (F._swCtrReT || 0) && typeof rt.makeSquad === 'function') {
    F._swCtrRe = (F._swCtrRe || 0) + 1; F._swCtrReT = rt.t + (K1226SW11 ? 30 : 40);
    const p = P.pos;
    try { rt.makeSquad({ x: p.x + (Math.random() - 0.5) * 4, z: p.z + 7 }, Math.PI, [{ kind: 'spear', n: 6, members: [] }]); } catch (e) { return; }
    rt.say?.('大久保忠世', `${nm(rt)}の組が細った。わしの組から槍を回す、率いて行け`, 3.5);
  }
}
if (K1226SW10) { const h0 = suwahara.k780HoldTick; suwahara.k780HoldTick = (rt, dt) => { if (h0) h0(rt, dt); try { swCtrSquad(rt); } catch (e) { /* 組の入れ替えの失敗で戦を止めない */ } }; }
suwahara.k780Lord = () => !/[?&]k1225sw27=0/.test(globalThis.location?.search || '');
// 12/25 11時 クラウド suwahara の持ち主（K1225SW28・act bot 1037 信長で出陣：逆寄せは出たが 599秒に命二割切りの「退」で締まり十二分に届かず）：逆寄せの命の床（k780HoldTick の 0.26）が信長を外していた → 信長にも同じ床（足軽と同じ・720秒まで）。?k1225sw28=0 で前
// 12/26 20:50 UTC クラウド suwahara の一時間の持ち主（K1497・act bot --mobile 2031 信長で出陣：締めの逆寄せ二十波が一波十五秒ほどで替わり、本人が五秒で六人（二十三人の二割五分）斬れば「了本」で次の波＝一段の骨が軽い）：
//   K1226SW24＝一波を終える本人の討ちを波の四割に（越前・有岡・長篠・木津と同じ k780DoneRate 0.4。波は時刻で十三分まで重ねるので長さは変わらない・?k1226sw24=0 で前）
if (!/[?&]k1226sw24=0(&|$)/.test(globalThis.location?.search || '')) suwahara.k780DoneRate = 0.4;
// 同じ act bot（2041・K1226SW24 の後）：二十波のうち十八波が「了将」＝波の侍大将が本人より先に味方の兵に十二〜十五秒で討たれ、波ごと崩れて次へ（本人の討 0〜5・感想「もっと強い奴と斬り合いたい」）。
//   K1226SW25＝共通の侍大将との斬り合いの刻（k780_jikan.js の def.k780LeadSec・越前と同じ口）を二十五秒に：本人が一太刀入れるまでは味方の刃で命六割より下がらず、斬り結んでから二十五秒より早く倒れない（?k1226sw25=0 で前）
if (!/[?&]k1226sw25=0(&|$)/.test(globalThis.location?.search || '')) suwahara.k780LeadSec = 25;
// 12/26 22時 クラウド suwahara の持ち主：本曲輪の段に本人が城の内にいる間、三十五m 内の守りの組も本人へ向ける（K1497）。?k1226sw26=0 で前
const K1226SW26 = !/[?&]k1226sw26=0/.test(globalThis.location?.search || '');
// 1/2 05時 クラウド suwahara の持ち主（K0102SW3・act bot --mobile 0533 足軽 796秒 達成：flags の stdT が 452 のまま 631秒まで動かず、描かずの探り _sw_ord_probe で
//   浄閑が討たれた後〔450〜740秒〕の大久保組の残り一人が ord=attack・狙い無しのまま三百秒〔共通の sideGuard guard_refill.js:74 が四度 attack に〕＝「着いて待つ:大久保組@−23,−8」「行き先無し@3,−55」の元）：
//   締めの逆寄せの間は共通の k780_jikan.js が戦の update を止める（jikanFrozen）ので、K1228SW2 の F.ending の口も K1224SW11 の戻しも一度も回らない。
//   逆寄せの間も毎コマ回る口（k780HoldTick）から swStdTick を回す（中は二秒ごと・寄せの備の付け直しと狙い無しの attack の戻しだけ・兵の数と出し入れは同じ）。?k0102sw3=0 で前
if (!/[?&]k0102sw3=0(&|$)/.test(globalThis.location?.search || '')) { const h1 = suwahara.k780HoldTick; suwahara.k780HoldTick = (rt, dt) => { if (h1) h1(rt, dt); try { if (rt.flags?.step >= 3) swStdTick(rt, rt.flags); } catch (e) { /* 寄せの備の付け直しの失敗で戦を止めない */ } }; }
