// ======================================================================
// 豊臣編 7 戦目：岩石城攻め（天正十五年・1587）。戦の型は「高速攻城」（docs/chapter2_toyotomi.md 7章）。
// 秀吉の本隊が九州へ入り、秋月方の岩石城（豊前・岩石山 454m）を蒲生氏郷・前田利長らが一日で落とす。
// 主人公は蒲生の先手と並び、大手の坂を登る（前田勢は搦手から）。日が沈むと負け（6分半ほど）。
// 段（山中城の型・docs/kaito_refs_1103）：1 大手の坂を登る（塀の狭間と矢倉から矢と鉄砲）→ 2 門から打って出た秋月勢（芥田悪六兵衛）を迎え撃つ →
//   3 退く秋月勢を追い、門が閉まる前に城内へ（付け入り。閉まれば味方が掛矢で破る）→ 4 本丸へ攻め入り、城将の熊井越中守を討つ。
// 地形：国土地理院の標高（asset_dem_ganjaku.js・岩石山の頂を原点に ±400m・5m 間隔）。ゲームの 1 は実の 1.4m。
// 部品：門と塀と狭間の射撃は siege_kit（def.siegeKit）、兵は bhelp の enemyGroup・allyGroup。
// ======================================================================
import { kokugen } from './kokugen.js';
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { demSample } from './dem.js';
import { siegePlan, siegeHeight } from './siege_kit.js';
import { enemyGroup, allyGroup } from './bhelp.js';
import { prewarmRunner } from './denrei.js';
import { siegeStages } from './siege_stages.js';
import { ueNiHito } from './ishi_ue.js';
import { closeGate } from './siege_gate.js';
import { distToPolyline } from './world.js';
import { RANKS } from './state.js';
import { FACTION, GENERALS } from './units_data.js';
import { KACCHU, TOYO_GAMO_KACCHU } from './kacchu_data.js';
import * as THREE from 'three';
import { hashigo, nobori, jinmaku, yagura, kabukimon, castleBoardFence, palisade, hut, solidCircle, solidSeg, solidRect } from './props.js';
import { rockShape, groundRocks } from './rock_shape.js';
import { sfx } from './audio.js';
import { withGuard } from './toyo_bot.js';
import { farSight } from './far_sight.js';
import { wayLitter } from './gap_scene.js';
import { STAGES } from './stages.js';
import { goalsTick } from './hud_goals.js';
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 10）：段の中身は t07_ganjaku/ に一段一ファイル
import * as chakujin from './t07_ganjaku/chakujin.js';   // 着陣：麓を埋める秀吉の本隊・鉄砲の撃ちかけ
import * as tahoumen from './t07_ganjaku/tahoumen.js';   // 別の口：東の尾根・西の尾根の攻城と使番の知らせ
import * as ninomaru from './t07_ganjaku/ninomaru.js';   // ④二の丸の曲輪の乱戦と火
import * as rakujo from './t07_ganjaku/rakujo.js';
import { GW } from './t07_ganjaku/wide.js';   // 12/09 クラウドす K834：山と大手の坂は絵図のまま・麓の野だけ倍
import * as honjin from './t07_ganjaku/honjin.js';     // 二巡：麓の本陣の羽柴秀勝と諸将の知らせ       // 落城の後：山じゅうに豊臣の旗・「九州を南へ」

// この戦の標高を支度で読ませる（共通の表は触らず、ここで一行足す）
BATTLE_ASSETS.t07_ganjaku = Object.freeze([...assetsForBattle(''), 'dem_ganjaku']);

// 11/21 K516：英語の時だけ字の表を読む（i18n_ganjaku.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { isTouch } from './touch.js';
import { seenSpot } from './spawn_sight.js';   // 12/19 逆寄せの出所を画面の外から
import { depthBot } from './b_depth.js';
import { jikanOn, jikanPin } from './k780_jikan.js';
const K1219GAN13_OFF = typeof location !== 'undefined' && /[?&]k1219gan13=0\b/.test(location.search);
const K1219GAN22_OFF = typeof location !== 'undefined' && /[?&]k1219gan22=0\b/.test(location.search);
const K1219GAN23_OFF = typeof location !== 'undefined' && /[?&]k1219gan23=0\b/.test(location.search);
const K1223GAN34_OFF = typeof location !== 'undefined' && /[?&]k1223gan34=0\b/.test(location.search);   // 12/23 21時 クラウド t07：本丸の東の袋で岩に塞がれ止まった城兵を、袋の北の抜け道→搦手の口→本丸の内→大手の口で行き先へ回す
const K1223GAN32_OFF = typeof location !== 'undefined' && /[?&]k1223gan32=0\b/.test(location.search);   // 12/23 18時 クラウド t07：東の袋の岩の掛かりを岩の半径の三十cm 内だけに（北の谷の段の行き来の止まり）
const K1223GAN31_OFF = typeof location !== 'undefined' && /[?&]k1223gan31=0\b/.test(location.search);   // 12/23 17時 クラウド t07：続きの段で本丸の東の袋にいて行き先への筋が袋の岩に掛かれば、袋の北の抜け道を出す（bot だけ）
const K1220GAN27_OFF = typeof location !== 'undefined' && /[?&]k1220gan27=0\b/.test(location.search);   // 12/20 04時 クラウド t07：段6 の小屋の衆を小屋の戸口に出す（共通の端の群れへ移さない）
const K1224GAN42_OFF = typeof location !== 'undefined' && /[?&]k1224gan42=0\b/.test(location.search);   // 12/24 06時 クラウド t07：本丸の南の塀の外に残った前田勢は大手の口から回す・段8 も十秒ごとに回す
const K1224GAN40_OFF = typeof location !== 'undefined' && /[?&]k1224gan40=0\b/.test(location.search);   // 12/24 03時 クラウド t07：段4 で本人が二人討つまで、曲輪の城兵と新手へ味方の刃を三割半
const K1224GAN39_OFF = typeof location !== 'undefined' && /[?&]k1224gan39=0\b/.test(location.search);   // 12/24 02時 クラウド t07：東の袋の抜け道で握った城兵は本人の五m 内で放す
const K1225GAN61_OFF = typeof location !== 'undefined' && /[?&]k1225gan61=0\b/.test(location.search);   // 12/25 03時 クラウド t07：段6・7 の務めが済むまで、残り三人の敵は味方の刃で討たせず『尽きた』の道も務めの後だけ
const K1224GAN38_OFF = typeof location !== 'undefined' && /[?&]k1224gan38=0\b/.test(location.search);   // 12/24 02時 クラウド t07：段6・7 の六m の道は本人の一討ちと合わせて（討0 のままなら二十秒）
const K1224GAN37_OFF = typeof location !== 'undefined' && /[?&]k1224gan37=0\b/.test(location.search);   // 12/24 01時 クラウド t07：段2 で本人が二人討つまで、打って出た手へ味方の刃を三割半
const K1223GAN28_OFF = typeof location !== 'undefined' && /[?&]k1223gan28=0\b/.test(location.search);   // 12/23 03時 クラウド t07：段6・7 で本人の務めが済むまで、その段の敵へ味方の刃を三割半（味方だけで討ち尽くして済まない）
const K1223GAN30_OFF = typeof location !== 'undefined' && /[?&]k1223gan30=0\b/.test(location.search);   // 12/23 04時 クラウド t07：段5 の初め、本丸への道の途中で敵0 のまま四秒なら郷成の声を四十秒待たず
const K1223GAN29_OFF = typeof location !== 'undefined' && /[?&]k1223gan29=0\b/.test(location.search);   // 12/23 03時 クラウド t07：段8 で着いて十二m 内に敵が無ければ、二十秒を待たず矢倉の二の手を今降ろす
const K1223GAN36_OFF = typeof location !== 'undefined' && /[?&]k1223gan36=0\b/.test(location.search);   // 12/24 0時 クラウド t07：二の丸の城兵・本丸の守り・塀の射手・搦手の守りも上限の外で書いた人数を出し、その段に入る時に眠った分を起こす
const K1223GAN35_OFF = typeof location !== 'undefined' && /[?&]k1223gan35=0\b/.test(location.search);   // 12/23 22時 クラウド t07：芥田の手・門の守りは本物の兵の上限 150 を越えても書いた人数を出す
const K1220GAN26_OFF = typeof location !== 'undefined' && /[?&]k1220gan26=0\b/.test(location.search);   // 12/20 01時 クラウド t07：段2 門の口で二度目の待ちにも声
const K1220GAN25_OFF = typeof location !== 'undefined' && /[?&]k1220gan25=0\b/.test(location.search);   // 12/20 01時 クラウド t07：続きの段の bot の頭が塀・岩の上の敵を狙わない・窪みで届く敵が無ければ出る
const K1219GAN24_OFF = typeof location !== 'undefined' && /[?&]k1219gan24=0\b/.test(location.search);   // 12/19 23時 クラウド t07：散らした城方の塊を、共通の武将への付き従い（fujin_place）で動かし直さない
const K1219GAN14_OFF = typeof location !== 'undefined' && /[?&]k1219gan14=0\b/.test(location.search);
const K1219GAN16_OFF = typeof location !== 'undefined' && /[?&]k1219gan16=0\b/.test(location.search);   // 12/19 19時 クラウド t07：段6・7 も本丸の東の塀の外に残った前田勢を搦手の口から回す
const K1219GAN15_OFF = typeof location !== 'undefined' && /[?&]k1219gan15=0\b/.test(location.search);   // 12/19 19時 クラウド t07：段2 の印『大手の坂』に着いて打って出た手がまだ虎口の内なら、印を門の口→芥田の手の先頭へ移す
import { realCapOf } from './device_tier.js';   // 11/28 K564 携帯の本物の兵を上限の内へ（gkMemTrim）
if (isEn()) import('./i18n_ganjaku.js').then((m) => addEn(m.default)).catch(() => {});
let dem = null;
// 秋月方の家（黒の揃いの具足に撫子の紋。秋月の紋は撫子。共通の表は触らず、ここで足す）
FACTION.akizuki = { ...(FACTION.akizuki || FACTION.tokugawa), flag: 'nadeshiko' };   // 11/18 クラウド：旗・指物・櫓の紋が浅野の違い鷹の羽（豊臣方の家）だった。秋月の撫子へ
// 11/18 持ち主 ⑥（始めの写真）：蒲生の先手の幟の列が紋の無い白い布だった（表に無い家の旗の名 'gamo' に絵が無い）。蒲生の紋は対い鶴（指物と同じ鶴）
if (FACTION.gamo) FACTION.gamo = { ...FACTION.gamo, flag: 'tsuru' };
useTerrain('dem_ganjaku', (d) => { dem = d; });
// 天正十五年の名乗りは前田利勝（勝興寺あての禁制。「利長」は後の名。kaito 十4）。顔と具足は利長の物を使う
if (GENERALS['前田利長'] && !GENERALS['前田利勝']) GENERALS['前田利勝'] = GENERALS['前田利長'];
if (KACCHU['前田利長'] && !KACCHU['前田利勝']) KACCHU['前田利勝'] = KACCHU['前田利長'];

const XY = 1.4;      // ゲームの 1 が実の何 m か
const SC = 0.4;      // 実の高さを縮める率（実の比高 270m → 約 100m。坂を登れる傾きに）
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// 置き場（x=東+、z=南+。頂が原点。大手は南西の尾根）
const SPAWN = { x: -134, z: 134 };   // 坂の下から二の丸の門と塀・矢倉が見える所（-150,150 では門が霧の奥で写らなかった）
const GATE = { x: -56, z: 56 };                  // 二の丸の門（喰違の虎口）
const ROT = -Math.PI / 4;                         // 門の外向き＝南西
const YAGURA = { x: -18, z: 36 };                 // 岩の上の矢倉（11/18 持ち主 ⑥ 段5の写真：(-24,30) は二の丸から本丸への大手道の四m脇で、脚の骨組みが梯子の竿のように画面の右四分の一を塞いだ→道から十三m退けた）
const HON = { x: 0, z: 0 };                       // 本丸（頂）
const HONF = { x: HON.x - 9, z: HON.z + 9 };       // 本丸の大手の口の前（退いた守りが寄る所）
const KARA_OUT = { x: 70, z: -70 }, KARA_IN = { x: 26, z: -26 };   // 搦手（北東の尾根）の寄せ手の持ち場と、本丸の下の搦手の口
// 国見岩（15, -19・当たり半径7.2）の北を回り、搦手の開口から小屋の北西へ入る。
// 旧道の（16, -16）は岩の中で、後列が（21, -21）へ重なっていた。
const KARA_HON = [KARA_OUT, KARA_IN, { x: 24, z: -26 }, { x: 6, z: -30 }, { x: 3.1, z: -21.9 },
  { x: 10.6, z: -10.6 }, { x: 6.8, z: -11.6 }, { x: -0.2, z: -5.8 }, { x: HON.x - 5, z: HON.z - 3 }];
const KARA_PATH = KARA_HON.map((q) => [q.x, q.z]);
const ROAD = [[SPAWN.x, SPAWN.z], [-122, 124], [-96, 98], [-76, 76], [-60, 64]];
const ROAD_IN = [[-60, 50], [-46, 40], [-30, 30], [-14, 14], [0, 0]];
const SP = siegePlan({ x: GATE.x, z: GATE.z, rot: ROT, W: 16, koguchi: 'kuichigai', yokoya: false, moat: false, umadashi: false, sakamogi: false, shiyori: false, kirigishi: 0 });   // 切岸の段は山の斜面そのもの（1m の段を足すと門の前で寄せ手が詰まる）
const SIEGE_H = siegeHeight(SP);
// 門の外の口・門の前・門の内（喰違：外から右へ回り込み、横の筋の門を抜けて城の内へ）
const pt = (a, b) => { const [x, z] = SP.L(a, b); return { x, z }; };
const MOUTH = pt(5.5, 7), FRONT = pt(5.5, -3), INSIDE = pt(-6, -3), INNER = pt(-6, -14);
// 距離を測る道と寄せ手の行き先を揃える。毎回配列を作らず使い回す。
const K1211GAN_OFF = typeof location !== 'undefined' && /[?&]k1211gan=0\b/.test(location.search);   // 12/11 クラウドせ：門を抜ける前は二の丸の縁を回り込ませない（下の update）
const K1211GAN7_OFF = typeof location !== 'undefined' && /[?&]k1211gan7=0\b/.test(location.search);   // 12/11 クラウドせ 八：段1〜3 で深手（四割未満）の本人が門の外へ退く間・段2 の門の前は塀の裏の撃ち手の当たりを三割
const K1211GAN6_OFF = typeof location !== 'undefined' && /[?&]k1211gan6=0\b/.test(location.search);   // 12/11 クラウドせ 七：段3 も塀の足もと十m 内は撃ち下ろしの死角
const K1211GAN5_OFF = typeof location !== 'undefined' && /[?&]k1211gan5=0\b/.test(location.search);   // 12/11 クラウドせ 六：段4〜 塀の足もと十m 内は撃ち下ろしの死角
const K1212GAN_OFF = typeof location !== 'undefined' && /[?&]k1212gan=0\b/.test(location.search);
// 12/12 06時 クラウド t07（act bot --mobile 描かず 0604 の2遊び目 215秒 倒れ：段3「門を抜けて城内へ入る」で門の内 (-37,53)〜(-33,52) へ入った本人へ、二の丸の城兵 一 の足軽が一突き十八を囲んで重ね命77→0 を十二秒）：
//   段4 から効く「独りの間・深手の間は本人に掛かる名の無い刃を絞る」と「囲まれたら一人に絞る」を、段3 で本人が門の内にいる間も効かせる（傷の値・敵の数は同じ）。?k1212gan3=0 で前
// 12/12 15時 クラウド t07（act bot --mobile 1457 の2遊び目 ★★二つ：段5 489秒 本丸の印に着いて六秒なにも起きない〔熊井の旗本は二十m より遠く〕・段8 666秒 矢倉の下の印の九〜十m で止まり着いた扱いにならない）：
//   段5 は本人が本丸の十一m 内に着いて二十m 内に敵がいなければ、熊井が百秒を待たず自ら斬って出る。段6〜8 の着いた扱いを九m から十一m に（兵の数と強さは同じ）。?k1212gan20=0 で前
// 12/12 15時半 クラウド t07（_f19_hikkakari 描かず 643秒：432秒 段7 の入りに『二の丸から押し上がる秋月勢』十五人を一コマで作り 50ms）：段7・8 の新手は一コマ二人ずつ組む（数・並び・強さは同じ）。?k1212gan21=0 で前
// 12/13 クラウド t07（重さ）：打つたび・毎コマに読んでいた戻し旗を読み込みの時に一度だけ読む
const K1212GAN4_OFF = typeof location !== 'undefined' && /[?&]k1212gan4=0\b/.test(location.search);
const K1212GAN13_OFF = typeof location !== 'undefined' && /[?&]k1212gan13=0\b/.test(location.search);
const K1212GAN16_OFF = typeof location !== 'undefined' && /[?&]k1212gan16=0\b/.test(location.search);
const K1212GAN19_OFF = typeof location !== 'undefined' && /[?&]k1212gan19=0\b/.test(location.search);
// 12/13 クラウド t07（act bot --mobile 0017 980秒 達成・★「すぐそばの敵が六秒なにもしない」234秒 段3：門の守りの足軽二人）：
//   本人に掛かる刃を近い一〜二人に絞る時、外れた者を持ち場（門の守りなら門の内六m）へ戻していたが、本人が門の前に立つと持ち場が本人の一〜三m になり、
//   狙いを外された足軽が本人の脇で棒立ちになった。持ち場が本人の七m 内なら、本人から七m の所まで退いて構える（兵の数・強さは同じ・?k1213gan1=0 で前）
const K1213GAN1_OFF = typeof location !== 'undefined' && /[?&]k1213gan1=0\b/.test(location.search);
function k1213Back(me, an) {
  let x = an.x + (Math.random() - 0.5) * 4, z = an.z + (Math.random() - 0.5) * 4;
  if (K1213GAN1_OFF) return { x, z };
  const dx = x - me.pos.x, dz = z - me.pos.z, d = Math.hypot(dx, dz);
  if (d < 7) { const k = d > 0.3 ? 7 / d : 0, a = Math.random() * Math.PI * 2; x = me.pos.x + (k ? dx * k : Math.cos(a) * 7); z = me.pos.z + (k ? dz * k : Math.sin(a) * 7); }
  return { x, z };
}
const K1212GAN21_OFF = typeof location !== 'undefined' && /[?&]k1212gan21=0\b/.test(location.search);
const K1212GAN20_OFF = typeof location !== 'undefined' && /[?&]k1212gan20=0\b/.test(location.search);
const K1212GAN9_OFF = typeof location !== 'undefined' && /[?&]k1212gan9=0\b/.test(location.search);   // 12/12 10時 クラウド t07：段6 で二の丸の塀の裏の鉄砲衆を落とし、据え直しを止める・着かねば小屋の侍が本人へ
const K1217SALLY = typeof location === 'undefined' || !/[?&]k1217sally=0\b/.test(location.search);
const K1219GAN1_OFF = typeof location !== 'undefined' && /[?&]k1219gan1=0\b/.test(location.search);   // 12/19 クラウド t07：段2 で十五秒組み合わねば蒲生の先手が門の口まで押し上がる
const K1212GAN7_OFF =typeof location !== 'undefined' && /[?&]k1212gan7=0\b/.test(location.search);   // 12/12 08時 クラウド t07：段2 は本人が打って出た手と斬り合わねば撃退にならない
const K1212GAN6_OFF = typeof location !== 'undefined' && /[?&]k1212gan6=0\b/.test(location.search);   // 12/12 07時 クラウド t07：段4 から名の無い城兵の鉄砲は五秒で十八まで
const K1212GAN5_OFF = typeof location !== 'undefined' && /[?&]k1212gan5=0\b/.test(location.search);   // 12/12 07時 クラウド t07：段3 までに門の塀の筋で重なった城方の布陣の塊を塀の内へ散らす
const K1219GAN10_OFF = typeof location !== 'undefined' && /[?&]k1219gan10=0\b/.test(location.search);   // 12/19 14時 クラウド t07：本丸の周りの重なりの散らし（gan30）を二秒ごとに（前は約三十秒に一度）
const K1212GAN30_OFF = typeof location !== 'undefined' && /[?&]k1212gan30=0\b/.test(location.search);   // 12/12 22時 クラウド t07：段4 の後に本丸へ退いた城方の布陣の塊が一点に重なったら、その場の持ち場に散らす
const K1212GAN29_OFF = typeof location !== 'undefined' && /[?&]k1212gan29=0\b/.test(location.search);   // 12/12 22時 クラウド t07：段2 の入りで既に昼なら空と光を付け直さない
const K1212GAN28_OFF = typeof location !== 'undefined' && /[?&]k1212gan28=0\b/.test(location.search);   // 12/12 21時 クラウド t07：段8 で着いた本人の前に敵0なら二の手を今・討ち尽くせば済みに
const K1212GAN27_OFF = typeof location !== 'undefined' && /[?&]k1212gan27=0\b/.test(location.search);   // 12/12 21時 クラウド t07：段5 で熊井が出た後は六十秒を待たず本丸の守りの近い三人が本人へ
const K1213GAN33_OFF = typeof location !== 'undefined' && /[?&]k1213gan33=0\b/.test(location.search);   // 12/13 01時 クラウド t07：門の左右の櫓の囲いの内を塞ぐ
const K1219GAN2_OFF = typeof location !== 'undefined' && /[?&]k1219gan2=0\b/.test(location.search);   // 12/19 クラウド t07：段6〜8 で着いた後に敵が遠ければ残る衆を本人へ
const K1219GAN8_OFF = typeof location !== 'undefined' && /[?&]k1219gan8=0\b/.test(location.search);   // 12/19 クラウド t07：段3 から芥田は本人が遠ければ手傷で退く
const K1219GAN11_OFF = typeof location !== 'undefined' && /[?&]k1219gan11=0\b/.test(location.search);   // 12/19 15時 クラウド t07：芥田のとどめ待ちを四十m の外でも百八十秒
const K1219GAN12_OFF = typeof location !== 'undefined' && /[?&]k1219gan12=0\b/.test(location.search);   // 12/19 15時 クラウド t07：本丸の周りの重なりの散らしを段3 の着いた塊にも
const K1219AO_OFF = typeof location !== 'undefined' && /[?&]k1219ao=0\b/.test(location.search);   // 12/19 クラウド t07：城の守りの止めを共通の押し出しに外させない（下の foe）
const K1218GFS = !(typeof location !== 'undefined' && /[?&]k1218gfs=0\b/.test(location.search));   // 12/18 クラウドさ：門の近くの霧の写しを支度の組みの前に
const K1213GAN32_OFF = typeof location !== 'undefined' && /[?&]k1213gan32=0\b/.test(location.search);   // 12/13 01時 クラウド t07：本丸の内で敵0なら熊井へのピン移しを四秒で
const K1213GAN31_OFF = typeof location !== 'undefined' && /[?&]k1213gan31=0\b/.test(location.search);   // 12/13 00時 クラウド t07：段5 の百五十秒の後も本人が熊井の四十m より遠ければ熊井は味方に討たれない
const K1212GAN26_OFF = typeof location !== 'undefined' && /[?&]k1212gan26=0\b/.test(location.search);   // 12/12 21時 クラウド t07：城方の大将の輪（taisho_guard の名の無い旗本）の本人への倍を二の丸の城兵と同じ六割に
const K1212GAN25_OFF = typeof location !== 'undefined' && /[?&]k1212gan25=0\b/.test(location.search);   // 12/12 20時 クラウド t07：段4 の二の丸で命四割を切った本人への矢玉を五割に
const K1212GAN24_OFF = typeof location !== 'undefined' && /[?&]k1212gan24=0\b/.test(location.search);   // 12/12 19時 クラウド t07：段5 で本丸の三十五m 内に六秒敵がいなければ、本丸の守りの近い三人が本人へ出る
const K1212GAN23_OFF = typeof location !== 'undefined' && /[?&]k1212gan23=0\b/.test(location.search);   // 12/12 19時 クラウド t07：段2・3 の門の外でも、囲まれて命六割を切った本人に掛かるのを近い一〜二人に
const K1212GAN3_OFF = typeof location !== 'undefined' && /[?&]k1212gan3=0\b/.test(location.search);   // 12/12 クラウド t07：段1 は百二十秒の後、門の口から二十六m 内で門の前に出たとみなす
const K1211GAN3_OFF = typeof location !== 'undefined' && /[?&]k1211gan3=0\b/.test(location.search);   // 12/11 クラウドせ：段3（門の攻め）の塀の撃ち手の当たりも三割
const K1211GAN2_OFF = typeof location !== 'undefined' && /[?&]k1211gan2=0\b/.test(location.search);   // 12/11 クラウドせ：門の内の塀の撃ち手（K826）の当たりを三割（下の takeDamage）
const APPROACH = [...ROAD, [MOUTH.x, MOUTH.z]];
// 門の周りの居場所：'out' 塀の外・'rec' 門の前の窪み・'lane' 門の横の筋・'in' 塀の内（門から 26m の外は null）
const gl = (x, z) => { const dx = x - GATE.x, dz = z - GATE.z; return [dx * SP.px + dz * SP.pz, dx * SP.ux + dz * SP.uz]; };
function gateZone(x, z) {
  const [a, b] = gl(x, z);
  if (Math.abs(a) > 20 || b > 26 || b < -22) return null;
  if (a > 3.6 && a < 16 && b > -6.2 && b <= 0.5) return 'rec';
  if (a >= -3.2 && a <= 3.6 && b > -6.2 && b < -0.3) return 'lane';
  return b > 0 ? 'out' : 'in';
}
const wantInside = (q) => gl(q.x, q.z)[1] < 0;
// 12/11 クラウドせ：門の塀の外の脇から入る二の丸の縁の内（門を抜ける前は本人は入れない・下の update と試しの遊び手）
const rimIn = (q) => { const [a, b] = gl(q.x, q.z); return Math.abs(a) > 16.5 && b < 1 && b > -30; };
// 梯子を掛ける岩肌（門の両脇の塀の外。足は外、上は塀の上）
const LAD = [[-12, 3.2, -12, 0.3], [-16, 3.4, -16, 0.3], [14, 3.2, 14, 0.3]].map(([a, b, c, d]) => ({ foot: pt(a, b), top: pt(c, d) }));
// 大手道の中ほどの坂の木戸（出曲輪の柵）。坂の守りと弓はこの柵の内から射る（城の外の坂に守り手を並べない。kaito 十一3）
// 二の丸の大手道（ROAD_IN）の両脇七歩に立てる城方の幟（道の筋と曲輪の乱戦の場は空ける）
const NINO_NOBORI = [[-38.3, 43.4], [-45.7, 31.6], [-30.3, 38.4], [-37.7, 26.6], [-19, 29], [-29, 19]];
const KIDO = { x: -88, z: 89 }, KD = { x: 0.67, z: -0.74 }, KP = { x: 0.74, z: 0.67 };   // KD 坂の上り向き・KP 柵の向き

// 竪堀の筋（大手の南西から左右へ二十八度ずつ開いた二筋）
const TATE = [-1, 1].map((k) => { const a = 3 * Math.PI / 4 + k * 0.49; return { x: Math.cos(a), z: Math.sin(a) }; });
// 手書きの山（標高が読めない時）：頂を原点に、南西の尾根を緩く
function base(x, z) {
  const r = Math.hypot(x, z), ridge = Math.max(0, (-x + z) / Math.SQRT2) / Math.max(1, r);
  return 100 * Math.exp(-((r / 170) ** 2)) * (1 - 0.25 * ridge) + 6;
}
function raw(x, z) {
  if (!dem) return base(x, z);
  return demSample(dem, x * XY, z * XY) * SC;
}
// 道は両脇の高さをならし、曲輪は平らに削る
function shaped(x, z) {
  let h = raw(x, z);
  const dr = Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, ROAD_IN));
  if (dr < 9) {
    const s = (raw(x + 4, z) + raw(x - 4, z) + raw(x, z + 4) + raw(x, z - 4)) / 4;
    h += (s - h) * (1 - sstep(4, 9, dr)) * 0.8;
  }
  const flat = (c, r, k = 1) => { const d = Math.hypot(x - c.x, z - c.z); if (d < r + 8) h += (raw(c.x, c.z) - h) * (1 - sstep(r, r + 8, d)) * k; };
  flat(HON, 14);
  flat({ x: -40, z: 40 }, 12, 0.85);
  // 縄張り（docs/battle_refs/t07_ganjaku.md）：本丸の下の北・東・南の尾根を横堀・堀切で断つ（大手の南西だけ残す）
  const r = Math.hypot(x, z), sw = r > 1 ? (z - x) / (Math.SQRT2 * r) : 1;
  h -= 4 * Math.exp(-(((r - 37) / 2.6) ** 2)) * (1 - sstep(0.3, 0.62, sw));
  // 大手の坂の両脇に竪堀を落とし、寄せ手を坂の一筋へ絞る
  if (r > 40 && r < 160) for (const a of TATE) {
    const d = Math.abs(x * a.z - z * a.x);
    if (d < 5) h -= 2.6 * Math.exp(-((d / 1.7) ** 2)) * sstep(40, 52, r) * (1 - sstep(130, 158, r));
  }
  return h;
}
// 12/09 クラウドす K834：箱（±140）の外は前の座標で引く（箱の内は fu がそのまま返す）
const height = (x, z) => { const u = GW.fu(x, z); return shaped(u.x, u.z) + SIEGE_H(u.x, u.z); };

// 坂と門の段（時との勝負）は寄せの小勢を出さない。城の内へ入ってから乱戦（frontline_density の alwaysMelee を段で切り替える）
let CALM = true;
// 12/29 クラウド b7（K1756-108 岩石城の文句：岩山が無い・岩が茶色のつるつる・坂の柵の横を抜けられる・急な夕焼け・秋に見える）。?k1756b7=0 で前
const B7 = typeof location === 'undefined' || !/[?&]k1756b7=0\b/.test(location.search);
// 岩石山の花崗岩：同じ形の岩でも、世界の位置で斑・割れ目・苔・雨の筋を描き分ける（灰色のつるつるの塊に見せない。kaito 八1・十一4）
let GRANITE = null;
const CAM_PULL_SLOPE = 4.5, CAM_PULL_IN = 1.6;   // カメラの引き：大手の坂（段1〜3）と曲輪の内（段4〜）
function graniteMat() {
  if (GRANITE) return GRANITE;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: 0xe8e2d6, emissive: 0x4f4a42, emissiveIntensity: 0.12, flatShading: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vRW;\nvarying vec3 vRN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 rw = vec4(transformed, 1.0); vec3 rn = objectNormal;
  #ifdef USE_INSTANCING
  rw = instanceMatrix * rw; rn = mat3(instanceMatrix) * rn;
  #endif
  vRW = (modelMatrix * rw).xyz; vRN = normalize(mat3(modelMatrix) * rn);`);
    sh.fragmentShader = `varying vec3 vRW;
varying vec3 vRN;
float gH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    float n = gN(vRW * 0.45) * 0.6 + gN(vRW * 1.3) * 0.3 + gN(vRW * 4.0) * 0.1;
    float sp = gH(floor(vRW * 16.0));
    float cr = 1.0 - smoothstep(0.0, 0.035, abs(gN(vRW * vec3(0.32, 0.5, 0.32) + 7.0) - 0.5));
    float cr2 = 1.0 - smoothstep(0.0, 0.025, abs(gN(vRW * 0.95 + 3.0) - 0.5));
    float up = clamp(vRN.y, 0.0, 1.0);
    float moss = smoothstep(0.7, 0.95, up) * smoothstep(0.5, 0.75, n);
    float lich = smoothstep(0.7, 0.9, gN(vRW * 2.2 + 11.0)) * (1.0 - up * 0.5);
    float rain = smoothstep(0.55, 0.8, gN(vec3(vRW.x * 2.4, vRW.y * 0.12, vRW.z * 2.4))) * (1.0 - up);
    vec3 c = diffuseColor.rgb * (0.78 + 0.34 * n) * (0.9 + 0.16 * sp);
    // 11/19 クラウド35：割れ目が雑音の等高線のまま岩を一周し、地図の等高線を描いた灰の塊に見えた。割れ目は所々だけ（別の雑音で切る）・細く浅く
    float crCut = smoothstep(0.55, 0.72, gN(vRW * 0.7 + 5.0));
    c *= 1.0 - 0.38 * max(cr, cr2 * 0.7) * crCut;
    c *= 1.0 - 0.22 * rain;
    ${B7 ? 'c = mix(c, vec3(dot(c, vec3(0.3333))) * vec3(3.1, 3.05, 2.9), 0.85);   // 花崗岩の白灰へ' : ''}
    c = mix(c, vec3(0.62, 0.64, 0.52), lich * 0.16);   // 11/19 クラウド35：地衣の白い斑が雪の斑点に見えた。薄く
    c = mix(c, vec3(0.22, 0.27, 0.14), moss * 0.55);
    diffuseColor.rgb = c;
  }`);
  };
  return (GRANITE = m);
}
// 岩の面を割れた形にする（同じ座標は同じだけ動かすので面に隙間は出ない。三角の数は同じ）
function ruggedize(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = Math.sin(Math.round(x * 100) * 12.9898 + Math.round(y * 100) * 78.233 + Math.round(z * 100) * 37.719) * 43758.5453;
    const f = 1 + (h - Math.floor(h) - 0.5) * 0.36;
    p.setXYZ(i, x * f, y * (1 + (f - 1) * 0.6), z * f);
  }
  geo.computeVertexNormals();
}
let STONE_GEO = null, STONE_MAT = null;   // 塀の上から投げ落とす石の形と材質を使い回す
const T_LIMIT = 1100;   // 日が沈むまで（15分の構成で十八分ほど。坂に懸かってから数える）
const KIRI = 0x2a2420, AKI = 0x2e2a26;

// 段が変わる時の中央の青い札は右上の任務と同じ字で、874×402 では右上の札に重なり戦場の38%を覆った（11/11 見回り た・八尾若江と同じ直し）。この戦では出さない。
function ganjakuNoBlueCall(rt) {
  const root = rt.hud?.root;
  if (!root || typeof document === 'undefined') return;
  root.classList.add('ganjaku-goals');
  const style = document.createElement('style');
  style.textContent = 'html:root body #hud#hud#hud.ganjaku-goals #center-call .cc.blue { display:none !important; }';
  document.head.appendChild(style);
  const dispose = rt.dispose;
  rt.dispose = function () { root.classList.remove('ganjaku-goals'); style.remove(); return dispose?.call(this); };
}
// 右上の①〜⑤（15分の構成で二の丸の曲輪の段を足した）
const K1225GAN73_OFF = typeof location !== 'undefined' && /[?&]k1225gan73=0\b/.test(location.search);
const K1225GAN74_OFF = typeof location !== 'undefined' && /[?&]k1225gan74=0\b/.test(location.search);
const K1226GAN77_OFF = typeof location !== 'undefined' && /[?&]k1226gan77=0\b/.test(location.search);   // 12/26 00時 クラウド t07：本丸の小屋の形を全部カメラの寄せで避ける
const K1225GAN75_OFF = typeof location !== 'undefined' && /[?&]k1225gan75=0\b/.test(location.search);   // 12/25 21時 クラウド t07：門の左右の櫓と岩の上の矢倉をカメラの寄せで避ける
const K1225GAN76_OFF = typeof location !== 'undefined' && /[?&]k1225gan76=0\b/.test(location.search);   // 12/25 21時 クラウド t07：⑥小屋・⑦本丸の口の〔済〕を出さず⑧の終いに一つ（K1497）
const K1226GAN78_OFF = typeof location !== 'undefined' && /[?&]k1226gan78=0\b/.test(location.search);   // 12/26 00時 クラウド t07：本丸の板塀もカメラの寄せで避ける物に（段7 本丸の口で塀の面が画の左の四割を覆った）
const K1225GAN64_OFF = typeof location !== 'undefined' && /[?&]k1225gan64=0\b/.test(location.search);
const TEXT = ['大手の坂を登り、二の丸の門の前へ出る', '門から打って出た秋月勢を坂で迎え撃つ', '退く秋月勢を追い、門を抜けて城内へ入る',
  '二の丸の曲輪で、火の中の城兵を討ち払う', '本丸へ攻め入り、熊井越中守を討つ',
  // K652②（11/25 Sanae・kaito「全部の戦を10分ぐらいに」）：城将の討死の後も、秋月の城兵は降らず本丸の内と口で戦い続けた（三千の城兵の多くが討たれた伝え）
  '本丸の小屋に籠った秋月の侍を討ち払う', '本丸の口で、二の丸から押し上がる秋月の残りの手を討つ', '岩の上の矢倉に籠った秋月の弓衆を討ち払う'];
STAGES.t07_ganjaku = TEXT.map((t, k) => (k ? [t, (rt) => (rt.flags.stage || 0) >= k + 1] : [t]));
const START = GW.fw(-204, 150);   // 麓の大軍の中から坂の下へ歩く（蒲生の本陣の陣幕を横切らない筋。11/8 bot が幕に詰まった）
const ARRIVAL = { ...SPAWN, label: '大手の坂の下', r: 14, hideDistance: 0 };
// 地点へ着いても戦いは続く。未達成の段の印を、共通の六メートルの省略で消さない。
const SLOPE_PIN = { ...MOUTH, label: '二の丸の門', r: 1.5, hideDistance: 0 };
const NINO_PIN = { ...ninomaru.NINO, label: '二の丸', r: 14, hideDistance: 0 };
const HON_PIN = { ...HON, label: '本丸', r: 13, hideDistance: 0 };
const HON_ENTRY = { x: -18 * Math.SQRT1_2, z: 18 * Math.SQRT1_2 };
const KU_IN = [{ x: 10.6, z: -10.6 }, { x: -0.2, z: -5.8 }];   // 外の熊井が本丸へ戻る筋：搦手の口 → 小屋の北の内（KARA_HON と同じ点）
// 国見岩（15,-19・当たり七m余り）を跨ぐ時は、岩の北の脇（22,-10）か南西の搦手道（3.1,-21.9）を先に通る
// 11/21 K582 持ち主（act bot 568秒：熊井が斬って出てから百五十秒、本丸の北の外 (−3〜10,−22〜−31) で前田勢に揉まれて届かず、ピンは本丸のままで本人は (0,−6) に立っていた）：
//   斬って出て二十五秒たっても十二m より遠ければ、ピンと「本丸」の印を熊井へ移す。熊井が北東の外で本人が本丸の内なら、まず搦手の口（小屋の北東）へ
function kuChasePin(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  // 12/13 01時 クラウド t07（act bot --mobile 描かず 0056 の2遊び目 583秒★★：本丸の印 (0,-6) に着いた本人の前に敵0、熊井は二十m 先で岩を回って来る間＝六秒なにも起きない）：
  //   本人が本丸の内にいて十二m 内に敵がいなければ、二十五秒を待たず四秒でピンを熊井へ移す（?k1213gan32=0 で前）
  //   0105 の484秒★★：熊井が斬って出る前に本丸の北の外 (4,-32) で寄せ手と揉み合い、本丸の内の本人の前に敵0 のまま百九十秒＝斬って出る前でも、四秒そうなら熊井へ
  if (!K1213GAN32_OFF && F.stage === 5 && F.hon && !F._g32On && !(F._g32At > rt.t)) {
    F._g32At = rt.t + 0.5;
    const calm = Math.hypot(p.x - HON.x, p.z - HON.z) < 10 && !rt.army.nearestEnemy(rt.player.u, 12, (o) => !o.fleeing && !o.isStruct && !o.woundOut);
    F._g32T = calm ? (F._g32T ?? rt.t) : null;
  }
  const idle = !K1213GAN32_OFF && (F._g32On || (F._g32On = F._g32T != null && rt.t - F._g32T > 4));   // 一度熊井へ移したら、本丸を離れても本丸へ戻さない（行き来させない）
  const ku = F.hon && (F.kumaiCharge ? rt.t - (F.kumaiChargeT || rt.t) > (idle ? 4 : 25) : idle) && F.hon.units.find((u) => u.name === '熊井越中守' && u.alive);
  if (!ku || Math.hypot(ku.pos.x - p.x, ku.pos.z - p.z) <= 12) return null;
  const kp = F.kuPin || (F.kuPin = { x: 0, z: 0, label: '熊井越中守', r: 3, hideDistance: 0 });
  const viaKara = ku.pos.x > ku.pos.z && Math.hypot(ku.pos.x, ku.pos.z) > 15.5 && Math.hypot(p.x, p.z) < 14.5 && Math.hypot(p.x - KU_IN[0].x, p.z - KU_IN[0].z) > 3;
  const via = viaKara && hutLx(p) < 2.5 && Math.hypot(p.x - KU_COR.x, p.z - KU_COR.z) > 1.5 ? KU_COR : KU_IN[0];   // 小屋の西からは小屋の北の角を回る
  kp.x = viaKara ? via.x : ku.pos.x; kp.z = viaKara ? via.z : ku.pos.z;
  return kp;
}
// 12/05 10:35 UTC クラウド t07（POSLOG 描かず：段5で熊井が搦手の口 (11,-11)・本人が小屋の北の内 (0,-6) で二百三十秒、互いに動かず＝段5が三百三十七秒）：
//   口 (10.6,-10.6) から小屋の北の内へのまっすぐの筋が小屋（6,-6・七m×四m半・四十五度）の東の端を掠め、熊井は口で、本人は小屋の角で詰まった。
//   また熊井は口の一歩外（十五m半）に立つと「外」と見て口へ戻され続けた。→ 口の内・小屋の東の端の北の角 (6.1,-10.8) を一つ挟む
const KU_COR = { x: 6.1, z: -10.8 };
const hutLx = (p) => ((p.x - 6) - (p.z + 6)) * Math.SQRT1_2;   // 小屋の長い向きの座標（東の端が三m半・口が六m半）
function kuInWay(q, kd) {
  if (kd > 15.5 && Math.hypot(q.x - KU_IN[0].x, q.z - KU_IN[0].z) > 2.2) return kuWay(q);
  return hutLx(q) > 2 && Math.hypot(q.x - KU_COR.x, q.z - KU_COR.z) > 1.2 ? KU_COR : KU_IN[1];
}
function kuWay(p) {
  const a = KU_IN[0], dx = a.x - p.x, dz = a.z - p.z, L = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((15 - p.x) * dx + (-19 - p.z) * dz) / L));
  if (t < 0.1 || t > 0.9 || Math.hypot(p.x + dx * t - 15, p.z + dz * t + 19) > 7.4) return a;   // 岩の縁に沿って既に口の脇にいる時は回り道しない
  return p.z > -19 ? a : p.x > 9 ? KU_SE : KU_S;   // 岩の北の脇は縁の巨岩（17.9,-13.4）（21.3,-7.9）で狭いので、口へまっすぐ（岩に沿って滑る）
}
const ALLY_RIDGE = { e: { x: 54, z: 46 }, w: { x: -74, z: -26 } };   // 尾根の押し合い（tahoumen.js の FRONTS）の所＝布陣の味方の塊『東の尾根』『西の尾根→北曲輪』の持ち場
const NE_HOME = { e: { x: 80, z: 30 }, w: { x: -90, z: -30 } };   // 尾根の塀の守りの持ち場（fujin_layout の gjE5・gjE6 と同じ）
const KU_S = { x: 3.1, z: -21.9 }, KU_SE = { x: 7, z: -31 };   // 岩の南東からは搦手道の（6,-30）を回る
// 大手から本丸の板塀を横切る指示を、南西の開口へ回す。搦手は既存の
// 国見岩を避ける道順を守る。塀沿いの弦が内側へ
// 食い込まないよう、外周では二十歩の輪を短い区間ずつ進む。
// 12/19 10:50 UTC クラウド t07（act bot --mobile 0923：段7 で本人が本丸の東の外 (26,9)〜(27,14) に八百十秒留まり日没の負け）：
//   描かずで当てた当たり＝本丸の縁の巨岩 (23.5,-1.6)(23.7,5.3)(21.6,12.0) と坂の岩 (26.3,17.8) が重なって東の外に袋（窪み）を作り、
//   本丸の口へまっすぐの印では袋の奥の岩に当たり続けた。東の外（x>|z|）からは岩の北の端の外 (31,-7) → 搦手の口 → 小屋の北の角を通す（?k1219gan9=0 で前）
const K1219GAN9_OFF = typeof location !== 'undefined' && /[?&]k1219gan9=0\b/.test(location.search);
const EAST_OUT = { x: 31, z: -7 };
const EAST_ROCKS = [[23.5, -1.6, 4.3], [23.7, 5.3, 3.3], [21.6, 12, 4.8]];   // 袋を作る縁の巨岩（solidCircle の半径）
function eastWay(p, want, r) {
  if (K1219GAN9_OFF || Math.hypot(want.x, want.z) >= 14.5) return null;
  if (r > 16.5 && r < 45 && p.x > Math.abs(p.z)) {
    // 搦手の口へのまっすぐの筋が縁の巨岩を八十cm 離れて通れば口へ、通らなければ岩の北の端の外へ（行き来しないよう、筋で決める）
    const a = KU_IN[0], dx = a.x - p.x, dz = a.z - p.z, L = dx * dx + dz * dz || 1;
    const clear = EAST_ROCKS.every(([x, z, s]) => { const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / L)); return Math.hypot(p.x + dx * t - x, p.z + dz * t - z) > s + 0.8; });
    return clear || p.x < 22 ? a : EAST_OUT;
  }
  // 搦手の口から入った後、小屋（6,-6）を横切る筋なら小屋の北の角 → 小屋の北の内を回る
  if (r < 16.5 && hutLx(p) > 2) {
    const dx = want.x - p.x, dz = want.z - p.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((6 - p.x) * dx + (-6 - p.z) * dz) / L));
    if (Math.hypot(p.x + dx * t - 6, p.z + dz * t + 6) < 4.6) return Math.hypot(p.x - KU_COR.x, p.z - KU_COR.z) > 1.2 && hutLx(p) > 3 ? KU_COR : KU_IN[1];
  }
  return null;
}
// 12/24 23時 クラウド t07（描かずの当て prototype/tools/_gan_s8probe.mjs：段8 の入り、本人（act bot の脳）が本丸の内の西 (-14,-1) で矢倉の下の印 (-22,27) へ
//   まっすぐ向かい、本丸の板塀（十五m の輪）に六十秒押し当たった＝honWay は内（十四m半）にいる時、外の行き先をそのまま返していた）：
//   内から外へ出る時、まっすぐの筋が口（南西の大手・北東の搦手、口の幅は角で±十五度）を通らなければ、行き先に近い口の内の点 → 口の外の点を回す（?k1224gan55=0 で前）
const K1224GAN55_OFF = typeof location !== 'undefined' && /[?&]k1224gan55=0\b/.test(location.search);
const K1225GAN58_OFF = typeof location !== 'undefined' && /[?&]k1225gan58=0\b/.test(location.search);
const K1225GAN60_OFF = typeof location !== 'undefined' && /[?&]k1225gan60=0\b/.test(location.search);
function honOut(p, want, r, out) {
  if (K1224GAN55_OFF || r >= 14.5 || Math.hypot(want.x, want.z) < 15.5) return null;
  const wa = Math.atan2(want.z, want.x), dA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const ma = dA(wa, 3 * Math.PI / 4) <= dA(wa, -Math.PI / 4) ? 3 * Math.PI / 4 : -Math.PI / 4;
  // まっすぐの筋が十五m の輪を跨ぐ所の角
  const dx = want.x - p.x, dz = want.z - p.z, A = dx * dx + dz * dz || 1, B = p.x * dx + p.z * dz, C = r * r - 225;
  const t = (-B + Math.sqrt(Math.max(0, B * B - A * C))) / A;
  if (dA(Math.atan2(p.z + dz * t, p.x + dx * t), ma) < 0.2) return null;
  let k = dA(Math.atan2(p.z, p.x), ma) < 0.35 && r > 6.5 ? 19 : 8;
  // 12/25 0時 クラウド t07（act bot 0021 の2遊び目 567秒★★：段8 の入り、本人が (-1,6)→(-4,11) と口の内の点を過ぎても印が内の点に残り『着いて六秒何も起きない』）：
  //   口の外の点（十九m）までまっすぐ口を通れるなら、内の点を飛ばして外の点を示す（?k1225gan58=0 で前）
  if (k === 8 && !K1225GAN58_OFF) {
    const ox = Math.cos(ma) * 19 - p.x, oz = Math.sin(ma) * 19 - p.z, A2 = ox * ox + oz * oz || 1, B2 = p.x * ox + p.z * oz;
    const t2 = (-B2 + Math.sqrt(Math.max(0, B2 * B2 - A2 * C))) / A2;
    if (dA(Math.atan2(p.z + oz * t2, p.x + ox * t2), ma) < 0.2) k = 19;
  }
  out.x = Math.cos(ma) * k; out.z = Math.sin(ma) * k;
  return out;
}
// 12/26 07時半 クラウド t07（act bot --mobile 描かず 0728 の1遊び目 POSLOG：段7 の入り、本人が搦手の口の内 (8,-16)→(7,-11) で本丸の口 (-9,9) へ
//   まっすぐ向かい、間の燃える小屋（(6,-6)・七×四m半の当たり）に当たって速さ0 のまま百二十秒、押し上がる手に一人も届かず討0 で段が済んだ）：
//   本丸の内の筋が小屋（中心から四m八の輪）を跨ぐ時は、小屋の脇（六m半の輪の上で、回り道の短い方）を経る（bot の足・本丸の内の印・城兵の筋の honWay を通る物・兵と段は同じ・K1226GAN83・?k1226gan83=0 で前）
const K1226GAN83_OFF = typeof location !== 'undefined' && /[?&]k1226gan83=0\b/.test(location.search);
const KOYA_C = { x: 6, z: -6 };
const segNear = (ax, az, bx, bz, c) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / L)); return Math.hypot(ax + dx * t - c.x, az + dz * t - c.z); };
function koyaWay(p, q, out) {
  if (K1226GAN83_OFF || Math.hypot(p.x - KOYA_C.x, p.z - KOYA_C.z) < 5 || Math.hypot(q.x - KOYA_C.x, q.z - KOYA_C.z) < 5 || Math.hypot(p.x, p.z) > 17) return q;
  if (segNear(p.x, p.z, q.x, q.z, KOYA_C) > 4.8) return q;
  let best = null, bd = Infinity;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, cx = KOYA_C.x + Math.cos(a) * 6.5, cz = KOYA_C.z + Math.sin(a) * 6.5;
    if (Math.hypot(cx, cz) > 13.5 || segNear(p.x, p.z, cx, cz, KOYA_C) < 4.6) continue;
    const d = Math.hypot(cx - p.x, cz - p.z) + Math.hypot(q.x - cx, q.z - cz);
    if (d < bd) { bd = d; best = k; }
  }
  if (best === null) return q;
  out.x = KOYA_C.x + Math.cos(best * Math.PI / 4) * 6.5; out.z = KOYA_C.z + Math.sin(best * Math.PI / 4) * 6.5;
  return out;
}
const _koyaOut = { x: 0, z: 0 };
function honWay(p, want, out) {
  const w = honWay0(p, want, out), k = koyaWay(p, w, _koyaOut);
  if (k === w) return w;
  out.x = k.x; out.z = k.z; return out;
}
function honWay0(p, want, out) {
  const r = Math.hypot(p.x, p.z);
  const ew = eastWay(p, want, r);
  if (ew) return ew;
  const ow = honOut(p, want, r, out);
  if (ow) return ow;
  if (r < 14.5 || r > 42 || p.x > p.z || Math.hypot(want.x, want.z) >= 14.5) return want;
  const entry = HON_ENTRY;
  const a = Math.atan2(p.z, p.x), end = Math.atan2(entry.z, entry.x);
  const delta = Math.atan2(Math.sin(end - a), Math.cos(end - a));
  if (Math.abs(delta) > 0.12) {
    // 11/18 21:35 持ち主（POSLOG 809秒の回：本人が本丸の西の外 (-15,-11)・十八m半で三百八十秒止まった）：十九m より内では角を進めず、二十m の同じ角の点（一m半先）を行き先にして、着いた扱いのまま動かなかった。内では半歩ずつ角も進める
    const next = a + clamp(delta, -0.25, 0.25) * (r < 19 ? 0.5 : 1);
    // 11/18 20:30 持ち主（POSLOG：段5で本人が本丸の北の外 (4,26) で二百五十秒止まった）：北の縁の巨岩（4.5,22.1・半径3.6）が二十m の輪を塞ぐ。北の外からは二十八m の輪で岩の外を回る
    const rr = r > 22 && a > 0.9 && a < 1.75 ? 28 : 20;
    out.x = Math.cos(next) * rr; out.z = Math.sin(next) * rr;
  } else {
    out.x = entry.x * 2 / 3; out.z = entry.z * 2 / 3;
  }
  return out;
}
// 閉門中は角の手前でも待つため、近づいただけでは未達の行き先を消さない。
const GATE_PINS = [MOUTH, FRONT, INSIDE, INNER].map((p) => ({ ...p, label: '二の丸の門', r: 1.5, hideDistance: 0 }));
const LOOK_START = { ...SPAWN, up: 3 }, LOOK_GATE = { ...GATE, up: 3 };
const LOOK_NINO = { ...ninomaru.NINO, up: 3 }, LOOK_HON = { ...HON, up: 3 };

const t07_ganjaku = {
  introText: '九州へ入った秀吉の軍が、秋月方の岩石城を一日で落としにかかる。蒲生の先手と大手の坂を登れ。',   // 11/17 クラウド k365-26：始めの説明（誰が・どこで・なぜ・自分の役目）
  minutes: 17, expectMin: 15,   // 11/27 cloud-08：K674 で十三任務になり、15分（1080秒の打ち切り）では act bot が三回とも時切れ
  // 共通の十八分打ち切りが、坂から数える日没と各段の猶予より先に発動しないようにする。
  // 熊井を討った後の本丸・矢倉と続きの任務にも、本人が戦う時間を残す。
  pacingCap: 1500,
  introGoal: '大手の坂から二の丸の門を抜け、本丸の熊井越中守を討つ',
  lethal: { max: 4, firstAt: 260, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md）。蒲生・前田・熊井など名のある将は筋書きのまま
  // 布陣図の地名（docs/fujin/t07_ganjaku.md）
  introMapPlaces: [{ x: HON.x, z: HON.z - 14, name: '岩石城' }, { x: GATE.x, z: GATE.z + 12, name: '二の丸の門' }, { ...GW.fw(-214, 226), name: '羽柴秀勝の本陣' }],
  spawn: { x: START.x, z: START.z, heading: Math.atan2(GATE.x - START.x, GATE.z - START.z) },
  // 11/21 K582 クラウド持ち主（描かずの通し：K474 の自動の進軍が始めを北の (-209,206) へ下げ、そこから坂の下へまっすぐ歩くと蒲生の本陣の陣幕 (-174,174) を横切り、本人が幕の内の角 (-168,170) に六百秒詰まった）：
  //   進軍の道を南西から START へ引き、坂の下へ向かう筋を陣幕の十九m 南に通す
  marchIn: { road: [[-236, 176], [-220, 162], [-204, 150]].map(GW.fp), facing: Math.atan2(GATE.x - START.x, GATE.z - START.z) },
  // 門を抜けた後も次の曲輪を見上げる。向きは変えず、前方にある時だけ共通の目線補助を使う。
  camLookAt: (rt) => !rt.flags.stage ? LOOK_START : rt.flags.stage <= 3 ? LOOK_GATE : rt.flags.stage === 4 ? LOOK_NINO : LOOK_HON,
  camMaxDown: 0.14,   // 後ろの斜面で視点が持ち上がっても、地面だけを見下ろさない。
  // 着陣中にはまだ任務が無く、共通の案内が行き先を選べない。合流先を初めから示す。
  missionPin(rt) {
    if (rt.flags.ending) return null;
    if (!rt.flags.stage) return ARRIVAL;
    if (rt.flags.stage === 1) return SLOPE_PIN;
    // 12/19 19時 クラウド t07：段8 の後の逆寄せ（k780）で波の兵がまだ立たない間（列の待ち）は、矢倉の下の古い印 (-22,27) を出さず、波の塊の真ん中を指す（act bot 1913 の 685秒★★。?k1219gan15=0 で前）
    if (!K1219GAN15_OFF && jikanOn(rt)) {
      const W = rt._k780j?.wave; let x = 0, z = 0, n = 0;
      if (W?.g?.units) for (const u of W.g.units) if (u.alive && !u.gone && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
      if (!n) return null;
      const q = rt.flags.jkPin || (rt.flags.jkPin = { label: '新手', r: 6, hideDistance: 0 });
      q.x = x / n; q.z = z / n; return q;
    }
    // 12/19 19時 クラウド t07：段2 で印『大手の坂』に着いた後、打って出た手がまだ坂へ出ていない間は、門の口→その先頭の兵を指す（?k1219gan15=0 で前）
    if (rt.flags.stage === 2 && rt.flags.meetHead && rt.flags.fightT == null) {
      const h = rt.flags.meetHead(), q = rt.flags.meetUpPin || (rt.flags.meetUpPin = { label: '大手の坂', r: 6, hideDistance: 0 });
      q.x = h.x; q.z = h.z; return q;
    }
    if (rt.flags.stage === 2) return rt.flags.meet;
    // 味方が先に門を抜けて段が進んでも、門外に残った本人には虎口の筋を示す。
    // 12/05 13:20 UTC クラウド t07（act bot --mobile 825秒：段5で深手を負い二の丸の門の内 (-55,51) まで退いた本人が、⑥〜⑧ の三百五十秒そこに留まった。
    //   段6〜8 の印は本丸・本丸の口・矢倉の下を指し、門の内からまっすぐ向かうと喰違の内の塀に当たる）：段4・5 と同じく、門の筋にいる間は喰違の筋の印を先に示す
    if (rt.flags.stage >= 6 && gl(rt.player.u.pos.x, rt.player.u.pos.z)[1] > -12) return this.gatePin(rt);
    if (rt.flags.stage === 6) {
      // 本丸の外から内の小屋へ直行すると板塀に阻まれる。大手の口を経由する。
      const pin = rt.flags.honPin || (rt.flags.honPin = { label: '本丸の門', r: 1.5, hideDistance: 0 });
      return honWay(rt.player.u.pos, HON_PIN, pin);
    }
    if (rt.flags.stage >= 8) {
      const ya = rt.flags.yaPin || (rt.flags.yaPin = { x: -22, z: 27, label: '岩の上の矢倉', r: 8, hideDistance: 0 });
      // K1224GAN55：本丸の内にいる間は、印も大手の口を通して示す（塀に向かって歩かせない）
      const w = honOut(rt.player.u.pos, ya, Math.hypot(rt.player.u.pos.x, rt.player.u.pos.z), rt.flags.yaOut || (rt.flags.yaOut = { label: '岩の上の矢倉', r: 1.5, hideDistance: 0 }));
      return w || ya;
    }   // ⑧ 矢倉の下の大手道（岩の上は寄れない・act bot で二百秒届かず）
    if (rt.flags.stage >= 7) {
      const hm = rt.flags.honMouthPin || (rt.flags.honMouthPin = { ...HONF, label: '本丸の口', r: 6, hideDistance: 0 });
      // 12/19 クラウド t07：東の外の袋からは岩の外 → 搦手の口を回る（?k1219gan9=0 で前）
      const ew = eastWay(rt.player.u.pos, HONF, Math.hypot(rt.player.u.pos.x, rt.player.u.pos.z));
      if (!ew) return hm;
      const wp = rt.flags.honEastPin || (rt.flags.honEastPin = { label: '本丸の口', r: 1.5, hideDistance: 0 });
      wp.x = ew.x; wp.z = ew.z; return wp;
    }   // ⑦ は本丸の口（冠木門の前）
    if (rt.flags.stage === 4 || rt.flags.stage === 5) {
      if (gl(rt.player.u.pos.x, rt.player.u.pos.z)[1] > -12) return this.gatePin(rt);
      if (rt.flags.stage === 4) return NINO_PIN;
      const p = rt.player.u.pos;
      const kp = kuChasePin(rt);
      const pin = rt.flags.honPin || (rt.flags.honPin = { label: '本丸の門', r: 1.5, hideDistance: 0 });
      // 熊井を追う印も、本丸の内にいる相手なら板塀の口を経由する。
      if (kp) return honWay(p, kp, pin);
      return honWay(p, HON_PIN, pin);
    }
    if (rt.flags.stage !== 3) return undefined;
    return this.gatePin(rt);
  },
  gatePin(rt) {
    // 門の内だけを指すと、塀の外から角を横切ろうとして止まる。
    // 寄せ手と同じ喰違の筋を示し、角の手前で印を消さない。
    const p = rt.player.u.pos, zone = gateZone(p.x, p.z);
    if (zone === 'in') return GATE_PINS[3];
    if (zone === 'rec' || zone === 'lane') return GATE_PINS[2];
    const a = gl(p.x, p.z)[0];
    return zone === 'out' && a > 3.8 && a < 15 ? GATE_PINS[1] : GATE_PINS[0];
  },
  missionPinFallback: true,
  noReserve: true, noWake: true, noTaishoRaid: true, noDespair: true,
  // 城兵の加勢は二の丸の段で出す。共通の待つ備は noReserve を見ずに
  // 新手を足し、虎口の追撃中にも岩場で重なって止まった（246秒・十一人）。
  ownReserve: true,
  // 出撃・追撃はこの戦の道筋で動かす。共通の敵寄せが門の守りを坂へ呼ぶと、虎口で重なり、待機と撤退の下知も消える。
  noGoalFoe: true,
  noCavalryMix: true,   // 坂と狭い虎口を登る隊は定義どおり徒歩。名のある将の馬上指定は残す
  // 行き先は黄色の印一つだけ（ついていく相手の青い印は出さない）。敵は頭上の▼で分かる（kaito AG・AT・AV15）
  noLeaderFollow: true, enemyTriangleSigns: true,
  // 11/18 18:30 持ち主 ⑥（段4 二の丸の写真 中前・中右：赤い▼が八〜十並び、兵より印が目立った）：根白坂と同じく、本人を狙う敵と二十五m 内の近い六人だけに▼
  enemySignVisible: (rt, u) => {
    const me = rt.player.u, p = me.pos;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      // 12/01 K738 stall_kick 係 Mac（岩石城 alloc_prof の上位 enemySignVisible・上田と同じ形）：距離と兵を別の置き場に・番号読み・splice せず選んだ物を Infinity に（同じ順・同じ五人）
      const cd = rt._triD || (rt._triD = []), cu = rt._triU || (rt._triU = []); let n = 0;
      // 11/19 05:10 持ち主 ⑥（段5 200秒・本丸の口の写真：本人を狙う敵の▼が冠木門の屋根から坂まで十並び、兵より印が目立った）：
      //   本人を狙う敵も四十m 内の候補に入れて先に取り（距離を九割引き）、合わせて五つまで
      for (let i = 0, U = rt.army.units; i < U.length; i++) {
        const v = U[i];
        if (!v.alive || v.team === me.team || v.isStruct) continue;
        const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2, aim = v.target === me || v.atk?.target === me;
        if (d < 625 || aim && d < 1600) { cd[n] = aim ? d * 0.1 : d; cu[n] = v; n++; }
      }
      // 11/19 04:25 持ち主 ⑥（段5 200秒の写真 t07_owner_0420/ato_200s.jpg：本丸の口で▼が六つ塊になり冠木門の屋根に刺さった）：近い四人に
      for (let k = 0; k < 5 && k < n; k++) { let bi = 0, bd = Infinity; for (let j = 0; j < n; j++) if (cd[j] < bd) { bd = cd[j]; bi = j; } near.add(cu[bi]); cd[bi] = Infinity; }
      cu.length = n;
    }
    return rt._triNear.has(u);
  },   // （11/18 cloud-08：200秒の写真で塀際・坂の敵の頭上に赤い▼が二十ほど並び、軍勢の絵より印が目立った。本人の二十五m 内と、本人を狙う敵だけに▼）
  // 行き先の印を出しても、共通の表示省略で武将の名札を隠さない。
  keepBattleSigns: true,
  // 行き先は頭上の金の▼一つ（ピン・旗の輪・矢印を重ねない）。目標は段の四つだけ（「敵を何人討つ」で埋めない。kaito AR1・AW3・BH6）
  goalSignOnly: true, goalSignOnscreenOnly: true, goalSignNoEdge: true, stageGoalsOnly: true, goalsAllRows: true, goalsVisibleRows: 5,
  retryGoalCount: (rt) => Math.max(0, (rt.flags.stage || 1) - 1),
  // 保存して開き直した時も、着陣からではなく今の段へ戻す。
  checkpointStep: (rt) => rt.flags.stage || 0,
  resumeSteps: [1, 2, 3, 4, 5].map((s) => [s, function (rt) { this.go(rt, s); }]),
  resumeAt(rt, s) {
    const F = rt.flags;
    // 保存の印は隊を作り直した後に戻る。済んだ木戸の撤退と熊井の出撃も戻す。
    // 迎撃以降からの再開では、突破済みの木戸の守りを坂へ戻さない。
    // 段だけ保存され木戸の印が無い場合も、門前へ進んだ事から復元する。
    if (s >= 2 || F.kidoFell) { F.kidoFell = true; this.retreatKido(rt); }
    // 迎撃を流し直すと門は開く。保存した閉門・破門・付け入りを実物にも戻す。
    // 印だけ戻すと、破ったはずの塀が復活し、付け入り後の寄せ手が虎口で詰まる。
    if (s === 3) {
      const gate = this.gateRef(rt), st = gate?.struct;
      if (F.breached && st) {
        st.hp = 0; st.alive = false;
        gate.fall?.();
        this.breach(rt);
      } else if (F.tsukeiri) {
        this.gateOpen(rt);
        this.breach(rt);
        F.gw = { route: [INNER, HONF], i: 0, aggro: 8 };
        F.gateGuard.aggro = 1; this.walk(F.gateGuard, F.gw, rt.t);
      } else if (F.shut) {
        closeGate(gate);
        // 段の作り直しで入った追撃の道順を、閉門後の持ち場へ戻す。
        // 閉じた門の内側を目指したままでは、掛矢の二番手も虎口に詰まる。
        this.march(rt, F.gamo, [MOUTH], 14);
        this.march(rt, F.gamo2, [this.roadAt(this.along(MOUTH.x, MOUTH.z) - 20), this.roadAt(this.along(MOUTH.x, MOUTH.z) - 10)], 14);
        F.laddersUp = false;
        this.ladders(rt);
      }
    }
    if (s === 5 && F.lastStand) F.hon.aggro = 40;
    // 11/19 02:25 持ち主（act bot：段4からのやり直しが命51で始まり、曲輪の城兵と門の守りに囲まれ213秒で倒れた）：やり直しは段の入りと同じく命七割から。矢倉の射手も段4の崩れ（本丸へ逃げ込む）を戻す
    { const pu = rt.player.u; if (pu?.alive && s > 1) pu.hp = Math.max(pu.hp, pu.maxHp * 0.7); }
    if (s >= 4 && F.yagura && !F.yagura.routed) { const c = this.centerOf(F.yagura) || YAGURA, dx = HON.x - c.x, dz = HON.z - c.z, dl = Math.hypot(dx, dz) || 1; this.fleeIntoCastle(rt, F.yagura, dx / dl, dz / dl); }
    // 夕暮れの印だけ戻して朝の空を残さない。
    if (rt.flags.dusk) { rt.world.dayClock = null; rt.world.setTime('dusk'); }
    // 再開では主人公を段の入口へ戻す。保存した通過済みの印で虎口の折れを飛ばさない。
    F.botFront = false; F.botIn = false;
    F.botPast = s >= 5;   // 本丸の再開地点（二の丸）は虎口を抜けた先。門へ引き返さない。
    F.botProg = null;
    return s === 1 ? SPAWN : s === 2 || s === 3 ? rt.flags.meet : s === 4 ? INSIDE : ninomaru.NINO;
  },
  sideTaskAfter: Infinity,   // 門の櫓を取る別の目標と字の案内（「櫓の入口から中へ」）を出さない。段の四つの目標だけ
  goalSignAction: (rt) => ['', '門の前へ進め', '坂で迎え撃て', '門の内へ入れ', '二の丸を討ち払え', '本丸へ攻め入れ'][rt.flags.stage || 0] || '',
  // 奥の軽い作りの乱戦（見せかけの軍勢）は置かない。戦うのは場にいる本物の兵だけ（kaito AP9・AQ6・⑥）
  noFrontFill: true,
  // 12/26 05時 クラウド t07（act bot --mobile 描かず 0540 の 332秒★★：『門の守り』七人が本丸の東 (21,13) の一点に重なって止まる・号令 attack・七人とも遠くの軽い兵 qualityAbstract＝押し合いを通らない）：
  //   関ヶ原・山中城と同じく、攻める組の遠い兵の重なりを解く（城の守りの立ち位置〔hold〕は動かさない・兵の数と強さは同じ・K1226GAN82・?k1226gan82=0 で前）
  farSeparateIdleAttack: !(typeof location !== 'undefined' && /[?&]k1226gan82=0\b/.test(location.search)),
  camPull: CAM_PULL_SLOPE,   // 11/2 カメラが兵に寄りすぎ：後ろへ引いて、坂の上の城と味方の列を一緒に写す
  // 部将として先頭を駆ける戦。受ける傷を六割に、戦っていない間は少しずつ息が戻る
  playerTaken: 0.33, playerRegen: 0.04,   // 15分の長い攻めなので、受ける傷を軽く（坂と門の矢で倒れ続けた。11/8 bot）
  // 11/18 クラウド（act bot）：二の丸・本丸の乱戦で足軽の一突きが床（命の四割）の四十ずつ入り、囲まれて三突きで倒れた（二回）。城の内の段だけ床を八割に（K360⑦ の下限）
  // 11/28 09:15 UTC クラウド t07（K582・act bot --mobile 3戦で倒れ2：⑧の矢倉の衆 776秒・続きの段の麓の物見 561秒）：一宮と同じく、続きの段は組の倍（0.22）が軽くても一太刀の床（半分）が勝っていた
  //   → 熊井を討った後の段（⑥〜⑧）と続きの段だけ、床の下限を三割に（敵の数・段は同じ）
  floorGmMin: (rt) => ((rt.flags.stage >= 6 || rt.flags.k652m === 'on') ? 0.3 : undefined),
  floorMult: () => 0.8,   // 11/19 cloud-08（kaito 11/18「少し軽く」・下限0.8倍）：坂の段（assault）でも一太刀の床を八割に（act bot 6回中2回、坂で150・298秒に倒れた）
  meleeGrace: { rate: 1, burst: 1, interval: 3.5, k1118: true },   // kaito 11/18「少し軽く」：刃の後の猶予を三秒半に（本丸の段で本丸・門の守りに囲まれ一太刀の床が続けて当たり九秒で倒れた・cloud-11・cloud-49。同時に打つ数は変えない）
  // 深手では、迫る一撃だけ受けて味方の陰へ退く。防御を優先し続けて回復のための退き方を止めない。
  botGuardFlee: (rt) => !!rt.flags.botRest || rt.player.u.hp < rt.player.u.maxHp * 0.45,
  // 乱戦の濃さは控えめに（段の的の隊は寄せに引き抜かない）
  // 坂と門の段は時との勝負なので寄せの小勢を出さない（城の内へ入ってから乱戦）
  get alwaysMelee() { return CALM ? false : undefined; },
  frontlineDensity: { strength: 0.8, active: (rt) => (rt.flags.stage || 0) >= 3, canSend: (rt, g) => !g.noFrontline && !g._fjR?._neHold },   // 11/21 K582：尾根の塀の守り（fujin_layout の _neHold）は前線へ送らない（東の尾根から本丸の本人へ寄って倒した・act bot 302秒）
  quietArmyCalls: true,   // 11/17 iMac 検品（kenpin/t07_ganjaku_6koma.jpg）：本丸の段で中央に「味方が追撃に移った」の字が浮いた。字は出さず、退く敵の背と幟の動きで見せる
  world: {
    // 坂と門の射手に設定した本人への倍率を、弓矢にも適用する。
    arrowGroupMult: true,
    camBlockRocks: true,   // 11/17 iMac n-map（K360 検品）：大きな岩をカメラの寄せで避ける（倒れた後の視点の前を岩の板が覆った）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    namedKacchu: TOYO_GAMO_KACCHU,
    strictFireOrders: true,   // 出撃後の櫓は、近い主人公にも味方越しに撃たない
    smokeFogFloor: 90,   // 硝煙の見通しは地形の設定から読む。門と敵を霧で隠さない
    // 11/19 05:45 持ち主 ⑥（段3 135〜150秒の坂の写真 t07_owner_0510/kiri_150s.jpg・kemuri_150s.jpg：門の鉄砲の硝煙の板が坂の本人の前に溜まり、画の左三分の二が白く塞がれた）：硝煙の板を七割に
    gunSmokeScale: 0.7,
    // 11/19 07:20 持ち主 ⑥（段5 170秒・門の上の坂 (-55,66) の写真 3枚とも、画の左半分が地を這う白い煙の壁で塞がれた）：正体は硝煙の板ではなく、門の守りの斉射が残す煙の名残（world.gunSmoke・既定で幅二十四m・四十秒余り）。狭い山城の大手道なので、ほかの攻城路の戦と同じく小さく短く
    gunHazeScale: 0.55,
    seed: 158704, time: 'morning',   // 未明に攻め懸かり、日中に落とす（午前四時〜午後四時の伝え）。段2で日中、刻限が近づくと夕に
    marchMist: 45,   // 11/20 K474 クラウド34：天正十五年四月の朝の大手の坂攻め。始めの四十五秒は薄い朝靄で、奥の城と敵陣が霞の影から現れる（world_update.js）
    muddy: 0.05, terrainTags: true,
    groundHalf: Math.ceil(GW.wx(260)), moveLim: Math.floor(GW.wx(250)),   // 12/09 K834：前の端 260・250 を麓の倍で
    paths: [ROAD, ROAD_IN],
    height,
    // 岩の多い山：高い所と急な所ほど岩肌の灰に寄せる
    tint(x0, z0, h, c) {
      const { x, z } = GW.fu(x0, z0);   // 12/09 K834：色は前の座標で
      const n = Math.sin(x * 0.11 + z * 0.07) * Math.sin(z * 0.09 - x * 0.05) + 0.5 * Math.sin(x * 0.37 + z * 0.29);
      const k = clamp((h - 60) / 50, 0, 1) * 0.5 + clamp((n - 0.3) / 0.7, 0, 1) * 0.35;
      // 11/18 22:30 持ち主 ⑥（gate4 中200秒の写真：本丸の下の斜面が一面の淡い裸土で、砂の丘に見えた）：寄せる灰を苔と草の混じる灰緑に（色から草の割合を読むので、岩の間に草が残る）
      c.setRGB(c.r * (1 - k) + 0.41 * k, c.g * (1 - k) + 0.42 * k, c.b * (1 - k) + 0.34 * k);
      // 11/19 04:35 持ち主 ⑥（段4 200秒の写真 t07_owner_0420/tri4_200s.jpg：二の丸の上の頂の土が朝の日で白く飛び、砂地に見えた）：頂（標高九十五m より上）の土を一割余り沈める
      // 11/19 05:15 持ち主（段5 本丸の口の足元の土がまだ白く見えた）：一割四分から二割二分へ
      // 11/19 06:05 持ち主：上の行は setRGB が書き付けの中に入り、沈めが効いていなかったので出す。大手道の砂利の面（道の芯から二m）もさらに一割二分沈める（足元の道が白く光った）
      const dr = Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, ROAD_IN));
      const dk = (1 - 0.22 * clamp((h - 95) / 10, 0, 1)) * (1 - 0.12 * clamp((2.6 - dr) / 1.2, 0, 1));
      c.setRGB(c.r * dk, c.g * dk, c.b * dk);
      // 12/05 08:25 UTC クラウド t07 ⑥（段4 230秒 二の丸から本丸を仰ぐ写真：本丸の頂の斜面が一面の淡い黄土で砂の丘に見え、本丸の白い帯も同じ色）：
      //   標高九十五m より上は、踏まれた土に苔と下草の灰緑を三割まで混ぜる（岩石山は木と岩の山。頂の曲輪も裸の砂地ではない）
      const tk = 0.3 * clamp((h - 92) / 10, 0, 1);
      if (tk > 0) c.setRGB(c.r * (1 - tk) + 0.30 * tk, c.g * (1 - tk) + 0.34 * tk, c.b * (1 - tk) + 0.22 * tk);
      // 天正十五年四月一日（春）：黄土と枯れ草の秋色にしない。道（芯から三m）は土のまま、ほかは若草へ寄せる
      if (B7) { const g = 0.32 * clamp((dr - 3) / 2, 0, 1); c.setRGB(c.r * (1 - g) + 0.26 * g, c.g * (1 - g) + 0.40 * g, c.b * (1 - g) + 0.17 * g); }
    },
    // 11/19 持ち主 ⑥（段1 30秒の写真：大手の坂を登る本人の後ろのカメラの脇に大きな杉が立ち、画の左五分の一を覆った）：坂道の両脇の切り払いを七m から十m に
    clear: (x0, z0) => { const { x, z } = GW.fu(x0, z0); return distToPolyline(x, z, ROAD) < 10 || distToPolyline(x, z, ROAD_IN) < 7 || Math.hypot(x - HON.x, z - HON.z) < 22 || Math.hypot(x - GATE.x, z - GATE.z) < 24 || Math.hypot(x - YAGURA.x, z - YAGURA.z) < 6 ||
      Math.hypot(x - ninomaru.NINO.x, z - ninomaru.NINO.z) < 17; },   // 矢倉の脚の間に木を生やさない。11/18 23:20 持ち主 ⑥（段4 195秒の写真：二の丸の曲輪の真ん中に大木が立ち本人の前を塞ぐ）：曲輪の平らな内は切り払う
    trees: Math.round(380 * GW.k), tufts: Math.round(1200 * GW.k),   // 12/09 K834：麓が広がった分
    treeDensity: (x0, z0) => { const { x, z } = GW.fu(x0, z0); return distToPolyline(x, z, ROAD) < 16 ? 0.3 : Math.hypot(x, z) > 60 ? 1.2 : 0.5; },   // 大手の坂の脇はまばらに（麓から二の丸の門と塀が見える）
    fleeOut: (x, z, team) => { if (team !== 1) return false; const u = GW.fu(x, z); return Math.hypot(u.x, u.z) > 200; },
    // 兵の歩みを喰違の筋に沿わせる（門の外 → 門の前の窪み → 横の筋の門 → 門の内）。塀に向かってまっすぐ押し続けない
    // 敗走中は共通の歩みが moveWay を呼ばない。四歩先へ逃げるだけでは
    // 虎口の折れを選べず塀に残るため、内側へ抜けるまでは同じ道順を使う。
    fleeWay: (army, u, want) => {
      if (u.team !== 1 || gl(u.pos.x, u.pos.z)[1] <= -12) return want;
      return t07_ganjaku.world.moveWay(army, u, INNER);
    },
    moveWay: (army, u, want) => {
      const hon = honWay(u.pos, want, u._t07HonWay || (u._t07HonWay = { x: 0, z: 0 }));
      if (hon !== want) return hon;
      // 坂の木戸も開口部を通る。横に広がった後列は柵へ直進すると、
      // 近い避け足だけでは抜けられないため、まず柵の手前で道の中央へ寄せる。
      const dx = u.pos.x - KIDO.x, dz = u.pos.z - KIDO.z;
      const wx = want.x - KIDO.x, wz = want.z - KIDO.z;
      const b = dx * KD.x + dz * KD.z, wb = wx * KD.x + wz * KD.z;
      if (b * wb < 0) {
        const a = dx * KP.x + dz * KP.z, wa = wx * KP.x + wz * KP.z;
        const cross = Math.abs(a + (wa - a) * b / (b - wb));
        if (cross > 3 && cross < 13) {
          const side = (b < 0 ? -1 : 1) * (Math.abs(a) > 2 ? 3 : -3);
          const q = u._t07KidoWay || (u._t07KidoWay = { x: 0, z: 0 });
          q.x = KIDO.x + KD.x * side; q.z = KIDO.z + KD.z * side;
          return q;
        }
      }
      const k = gateZone(u.pos.x, u.pos.z);
      if (!k) return want;
      const w = gateZone(want.x, want.z) || (Math.hypot(want.x - GATE.x, want.z - GATE.z) > 30 ? (wantInside(want) ? 'in' : 'out') : null);
      if (!w || w === k) return want;
      const inward = w === 'in' || (w === 'lane' && k !== 'in') || (w === 'rec' && k === 'out');
      if (inward) {
        if (k === 'out') { const a = gl(u.pos.x, u.pos.z)[0]; return w === 'rec' ? want : a > 3.8 && a < 15 ? FRONT : MOUTH; }
        // 横の筋にいる後列も、まず門の内側の角を通る。
        // INNER へ直進すると奥の塀を斜めに横切り、列の持ち場へ戻れず止まる。
        return k === 'rec' || k === 'lane' ? INSIDE : INNER;
      }
      // 塀の裏に寄った後列は、まず内側へ回してから横の筋へ入れる。
      // 角までの距離だけで切り替えると、塀へ斜めに突き当たり、
      // 角から離れた所では行き先が戻ってしまう。
      if (k === 'in') {
        const [a, b] = gl(u.pos.x, u.pos.z);
        if (b <= -6.2 && a > -4.5) return INNER;
        return b >= -4.5 && b <= -1.5 ? FRONT : INSIDE;
      }
      return k === 'lane' ? FRONT : k === 'rec' ? MOUTH : want;
    },
  },
  // 二の丸の門・塀・狭間の射撃（siege_kit）。守り手の矢と鉄砲は門へ近づくほど激しい
  siegeKit: { plan: SP, build: { team: 1, wall: 'dobei', gateHp: 260, fire: { hurt: 0.011, rain: 0.35, peak: 4, near: 60 } }, when: (rt) => (rt.flags.stage || 0) <= 1 },   // 門が開いて打って出た後は、狭間から味方越しに撃たない

  // 蒲生の後備（段2で坂の下から上がる。段2を通らない再開では段4に門の外の坂から出す）
  rear(rt, s) {
    const F = rt.flags;
    if (!F.allies.includes(F.gamo3)) {
      const back = this.roadAt(this.along(MOUTH.x, MOUTH.z) - (s === 2 ? 75 : 26));
      F.gamo3 = allyGroup(rt, { name: '蒲生の後備', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: { x: back.x, z: back.z }, facing: Math.atan2(GATE.x - back.x, GATE.z - back.z), width: 6, aggro: 14, noRout: true, fullStrength: true },
        [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 3 }]);
      F.gamo3.noFrontline = true;
      F.allies.push(F.gamo3);
    }
  },
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    ganjakuNoBlueCall(rt);
    const F = rt.flags;
    CALM = true; F.stones = [];   // 投石の経過も段の再開時に巻き戻す
    F.stage = 0; F.ending = false; F.ek = 0; F.ak = 0; F.t0 = rt.t; F.stageT = rt.t; F.honT = 0;
    // K471（司令塔の決め 11/20：騎乗の身分なら乗るのが基本）：坂の下までは馬で寄せ、二の丸の門の四十五 m 手前で下りる（update）。
    //   門の喰違と石の坂は馬で登れない。前は始めから徒歩だった
    const W = rt.world, faceUp = Math.atan2(GATE.x - SPAWN.x, GATE.z - SPAWN.z);

    // ---- 攻め手（docs/battle_refs/t07_ganjaku.md）：大手は蒲生、搦手は前田。秀吉は馬ヶ岳の本陣にいて、この山には来ない ----
    // 蒲生の先手（主人公はこの列と坂を登る）。蒲生家の対い鶴は既存の鶴紋の描画を共用する。
    yield 1; F.gamo = yield* allyGroupK(rt, { name: '蒲生の先手', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: { x: SPAWN.x + 6, z: SPAWN.z - 4 }, facing: faceUp, width: 8, aggro: 14, noRout: true, fullStrength: true },
      [{ type: 'samurai', n: 1, o: { name: '蒲生郷成' } }, { type: 'samurai', n: 8 }, { type: 'ashigaru', n: 4, o: { tatake: true } }, { type: 'ashigaru', n: 26 }, { type: 'bow', n: 5 }, { type: 'gun', n: 6 }]);
    yield 1; F.gamo2 = yield* allyGroupK(rt, { name: '蒲生の二番手', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: { x: START.x + 36, z: START.z - 9 }, facing: faceUp, width: 8, aggro: 14, noRout: true, fullStrength: true },   // 11/18 クラウド：本人の真後ろでなく坂の筋の36m 前に置き、本人が列の背を見て登る（874×402 の始めの写真で坂の前が空だった）
      [{ type: 'samurai', n: 6 }, { type: 'ashigaru', n: 2, o: { tatake: true } }, { type: 'ashigaru', n: isTouch ? 8 : 20 }, { type: 'gun', n: 4 }]);   // 先頭は竹束を抱えて登る（持つ者の後ろには弾が通りにくい。kaito 二3・十3）
    yield 1; F.allies = [F.gamo, F.gamo2];
    if (isTouch) F._gkGamo2Cut = 12;   // 11/29 K564：携帯は二番手の足軽を始め八人に（始め五秒の本物の兵の山 260→上限250 の内）。空きができ、本人とカメラから七十m 外の時だけ gkMemTrim が戻す
    // 既存の二番手が本人の脇から先手へ合流する。着陣の麓で一人にせず、兵は増やさない。
    yield 1; this.march(rt, F.gamo2, [START, { x: SPAWN.x - 8, z: SPAWN.z + 8 }], 14);
    // 搦手（北東の尾根）から寄せる前田勢。本丸の段で搦手の守りを破って本丸へ入る
    yield 1; F.maeda = yield* allyGroupK(rt, { name: '前田勢', faction: 'maeda', flag: 'maeda', anchor: { ...KARA_OUT }, facing: Math.atan2(-KARA_OUT.x, -KARA_OUT.z), width: 8, aggro: 12, noRout: true, fullStrength: true },
      [{ type: 'busho', n: 1, o: { name: '前田利勝', horse: true, invuln: true, mustLive: true } }, { type: 'samurai', n: 8 }, { type: 'ashigaru', n: 22 }, { type: 'gun', n: 4 }]);   // 11/9 重さ：始まりの本物の兵 294 を減らすため足軽を少し減らした。利長は馬上で旗本の侍に囲まれる
    // 12/05 13:30 UTC クラウド t07（POSLOG 描かず act bot --mobile 2戦：前田利勝が 210秒に搦手の尾根 (57,-57)・440秒に本丸の内で討たれ、討たれた後も⑥⑧で「本丸で落ち合おうぞ」と台詞を言った）：
    //   利勝（のちの利長）は慶長十九年まで生きる。蒲生氏郷と同じく討たれず、手傷で退いて控える（invuln・mustLive：本能寺の秀満と同じ手）
    // K1991（12/31 史実の照らし・docs/specs/shijitsu/t07_ganjaku.md）：蒲生氏郷の紋は対い鶴。前は九鬼の紋の鍵 'kuki' を取り違えていた。?k1991mon=1 で入る（既定は前）に戻る。
    // 麓の蒲生の本陣：大手の大将の蒲生氏郷は旗本の侍に囲まれ、坂の下の幕の前で床几に座り、前に出ない
    yield 1; F.honjin = yield* allyGroupK(rt, { name: '蒲生の本陣', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: GW.fw(-168, 168), facing: faceUp, width: 6, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
      [{ type: 'busho', n: 1, o: { name: '蒲生氏郷', invuln: true, horse: false, armor: KIRI, mon: K1991MON ? 'tsuru' : 'kuki', flag: 'sashi:tsuru:#ece6d6:#201f1c' } }, { type: 'samurai', n: 18 }, { type: 'gun', n: 4 }]);
    yield 1; F.honjin.noFrontline = true;
    for (const u of F.honjin.units) if (u.name === '蒲生氏郷') u.jinchu = {};   // 座ったまま下知する
    yield 1; try {
      { const j = GW.fw(-174, 174); rt.scene.add(jinmaku(W, j.x, j.z, 14, 9, 3, { mon: 'tsuru' })); }
      for (const [x, z] of [[-160, 176], [-176, 160], [-182, 184], [-150, 186]].map(GW.fp)) rt.scene.add(nobori(W, x, z, 'sashi:tsuru:#ece6d6:#201f1c', 7));
    } catch (e) { console.warn(e); }
    const n = Math.min(12, RANKS[rt.G.rank || 0]?.squad || 0);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (n) rt.makeSquad({ x: START.x - 2, z: START.z + 3 }, faceUp, [{ kind: 'spear', n }]);
    // 二の丸の門の左右の櫓・岩の上の矢倉・大手の坂の上の西の尾根の物見櫓。坂の下から尾根の上に城の櫓が並んで見える
    yield 1; { const n0 = rt.scene.children.length;
      try {
        // 12/25 21時 クラウド t07（物差し⑥ 18:50 の【未】②：640秒 逆寄せの『侍大将を討て』で本人が岩の上の矢倉の下へ入り、屋根と床が画を覆った）：
        //   本丸の物見（947行）と同じく、門の左右の櫓と岩の上の矢倉もカメラの寄せで避ける物にする（全戦共通の camBlock・兵と遊びは同じ・?k1225gan75=0 で前）
        yield 1; for (const [x, z] of [[-45.4, 59.6], [-59.6, 45.4], [YAGURA.x, YAGURA.z]]) { const yg = yagura(W, x, z, { mon: 'nadeshiko', team: 1 }); if (!K1225GAN75_OFF) yg.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(yg); }
        // 12/13 01時 クラウド t07（act bot --mobile 描かず 0113 の2遊び目＝任務失敗 1158秒：本人が段5 の四百三十三秒から時切れまで門の左の櫓の中 (-45,59)〜(-46,60) で行き来した。
        //   板で囲った井楼（props.js highLookout boarded）は南に梯子の上り口を空けてあり、門の筋で押された本人が二m半の囲いの中へ入って出られなくなった）：
        //   門の左右の櫓の囲いの内を塞ぐ（上の射手は perch で立つので変わらない。?k1213gan33=0 で前）
        yield 1; if (!K1213GAN33_OFF) for (const [x, z] of [[-45.4, 59.6], [-59.6, 45.4]]) solidCircle(x, z, 1.25);
        for (const [x, z] of [[-98, 64], [-84, 54]]) rt.scene.add(yagura(W, x, z, { mon: 'nadeshiko' }));   // 西の尾根の物見櫓は空（寄せ手が登れない櫓の上の一人に足止めされない）
      } catch (e) { console.warn(e); }
      farSight(rt.scene.children.slice(n0), { W, ground: { x: -40, z: 40, r: 60 } });
      // 門・塀（siege_kit は作りの後に組む）も霧に沈めない
      // 12/18 クラウドさ（重さ・描くまま iPhone 見なし SCN=toyotomi）：この写しが戦の時計の 0.05秒（序の後の 12.1秒）に回り、門の近くの石垣・土塁・板・櫓など
      //   十の描き方（…|目玉の霧0.35|150）を戦の中で組んでいた→支度の組み（compileAsync）の直前（rt.primeOpening・稲葉山の霞と同じ手）で写す。時計は残りの手（?k1218gfs=0 で前）
      const n1 = rt.scene.children.length, nearFS = () => { if (rt._gfsDone) return; rt._gfsDone = true; farSight(rt.scene.children.slice(n1), { W, near: { x: GATE.x, z: GATE.z, r: 40 } }); };
      if (K1218GFS) { const po = rt.primeOpening; rt.primeOpening = function (...a) { try { nearFS(); } catch (e) { console.warn(e); } return po && po.apply(this, a); }; }
      yield 1; rt.after(0.05, nearFS); }

    yield 1; this.nawabari(rt);

    // ---- 城方：秋月方の三千（大手は芥田悪六兵衛、搦手と本丸は城将の熊井越中守）----
    // 12/19 05時 クラウド t07（描かずの足跡：共通の全軍の押し出し〔all_out.js・12/14「基本は前進」〕が開戦六十秒の後に筋書きの止め〔noAI〕を外し、
    //   段2〜3 で本丸の守り〔熊井越中守と旗本〕と二の丸の城兵が城を出て大手の門の外の坂 (-76,73) まで下り、熊井が本人から三十九m の門の外で味方に討たれた・段5 が二百秒）：
    //   城の守りの止め（noAI）は城方の筋書きの物なので固い止め（noAIFirm）にし、段ごとの筋書きが外すまで持ち場に置く（本丸で討死した伝え・?k1219ao=0 で前）
    yield 1; const foe = (name, at, list, o = {}) => { const g = enemyGroup(rt, { fixed: true, name, faction: 'akizuki', flag: 'nadeshiko', armor: AKI, anchor: { x: at.x, z: at.z }, facing: faceUp + Math.PI, order: 'hold', aggro: 9, width: 4, ...o }, list); if (g && o.noAI && !K1219AO_OFF) g.noAIFirm = true; return g; };
    yield 1; F.slope = [
      // 坂の木戸は柵の内に槍を二重に並べ、侍が束ねる（一人で崩せる守りにしない。kaito 二3・BJ3）
      foe('坂の木戸の守り', { x: KIDO.x + KD.x * 3, z: KIDO.z + KD.z * 3 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12 }], { width: 7, aggro: 7 }),
      foe('坂の木戸の弓', { x: KIDO.x + KD.x * 8, z: KIDO.z + KD.z * 8 }, [{ type: 'bow', n: 5 }, { type: 'ashigaru', n: 5 }]),
    ];
    // 門の内で打って出る機を待つ芥田の手（段2で門を開けて坂へ突いて出る）
    // 12/23 22時 クラウド t07（描かずの当て _gan_s2probe.mjs：段2 に入った時、芥田の手は芥田一人だけで門の内四十八m 奥にいた・本人の七十m 先＝K1270 の本物の兵の上限 150 を蒲生と前田の味方 136 が先に埋め、城方の組は名のある将か二人ずつしか出ていなかった）：
    //   打って出る筋書きの組なので、上限を越えても書いた二十四人を出す（共通の capKeep・諏訪原の出撃と同じ手）。出した後も遠くで眠らされ（real_focus.js sleepFarFor・_rfBank 十五）、
    //   上限が埋まって起こされず門を出たのは六人だった→門が開く時（段2）と付け入り（段3）に、眠った分をその場（門の内）で起こす（?k1223gan35=0 で前）
    yield 1; F.sally = foe('芥田の手', INNER, [{ type: 'busho', n: 1, o: { name: '芥田悪六兵衛', horse: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 18 }], { aggro: 6, width: 6, ...(K1223GAN35_OFF ? {} : { capKeep: 24 }) });
    // 火縄銃・弓は遠くへ飛んでも当てるのは五十歩ほどまで（11/11 act：物見櫓の守りが三十二歩先から撃ち続け、○六十五で倒れた）。
    //   三十歩より遠い矢玉は半分、五十歩より遠い矢玉は二割に。近い矢玉と刃は変えない。
    yield 1; { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, src) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
      { const cv = rt.flags.gkCover, me = this.u;   // 11/19 cloud-08：割り込んだ味方が盾になる（遠くからの一打を本人の代わりに受ける。傷の値・敵の数は変えない）
        if (cv && cv.until > rt.t && cv.u?.alive && src?.pos && me.hp < me.maxHp * 0.45 && Math.hypot(src.pos.x - me.pos.x, src.pos.z - me.pos.z) > 6 && Math.hypot(cv.u.pos.x - me.pos.x, cv.u.pos.z - me.pos.z) < 4) { rt.army.damage(cv.u, a, src); return 0; } }
      if (m && src?.pos) { const r = Math.hypot(src.pos.x - this.u.pos.x, src.pos.z - this.u.pos.z); a *= r > 50 ? .2 : r > 30 ? .5 : r > 15 ? .7 : 1; if (src.group?.k826) a *= (rt.flags.stage >= 4 && !K1211GAN2_OFF) || (rt.flags.stage === 3 && !K1211GAN3_OFF) || (rt.flags.stage === 2 && !K1211GAN7_OFF) ? 0.3 : 0.7; if (src.group?.k826 && src.perch && (rt.flags.stage >= 4 || (rt.flags.stage === 3 && !K1211GAN6_OFF)) && r < 10 && !K1211GAN5_OFF) a *= 0.3;  if (rt.flags.stage === 4 && !K1212GAN25_OFF && this.u.maxHp > 0 && this.u.hp / this.u.maxHp < 0.4) a *= 0.5;   /* 12/12 20:00 UTC クラウド t07（act bot --mobile 1955 の2遊び目 351秒 段4 倒れ：二の丸の (-30,35) で深手のまま三十秒、二の丸の城兵・矢倉の下の新手の側から十m の矢を三秒ごとに六〜九ずつ背に受け命38→0〔弓69〕）：段4 も深手で退く間の矢玉を五割（撃つ数・音は同じ・?k1212gan25=0 で前） */ if (src.group?.k826 && rt.flags.stage <= 3 && !K1211GAN7_OFF && this.u.maxHp > 0 && this.u.hp / this.u.maxHp < 0.4) a *= 0.3; }   // 12/11 クラウドせ 八：段3 で命が四割を切って門の前から塀沿いに退く本人の背へ、塀の上（本人より五〜十一m 高い・二十二〜三十m）の見えない撃ち手が二秒ごとに当て、命45→19（描かずの探り _k1211gan_dmg.mjs）。深手で退く間は当たりを三割。段2（芥田が打って出る門の前・(-45,66)）も同じ撃ち手が十八〜二十五m から本人の受けた鉄砲の八割を当て act bot --mobile 205秒で倒れた→段2の当たりも段3と同じ三割（撃つ数・音・煙は同じ・?k1211gan7=0 で前）   // 12/11 クラウドせ 七：段3（門を攻める間）も門の脇の塀の真下で、退く本人の背へ八・六m の塀の上から十九の一発で倒れた（act bot --mobile 310秒・鉄砲248）→塀の真下十m 内の撃ち下ろしの死角を段3にも（?k1211gan6=0 で前）   // 12/11 クラウドせ 六：段4 で本人が二の丸の門の内の塀の足もと (-45,62) に百六十秒留まり、据えた撃ち手十三人が十五m 内の塀の上から真下へ当て続け命二百四十を削った（描かずの探り）→塀の真下（十m 内）は撃ち下ろしの死角として当たりをさらに三割（撃つ数・音・煙は同じ・?k1211gan5=0 で前）   // 12/11 クラウドせ 四：段3（門を攻める間・門の前 (-41,72)）も塀の裏の撃ち手（見えない・十六〜三十m）が二十秒で命を削り切り act bot --mobile 277秒で倒れた〔受けた鉄砲 156〕→段3も三割（?k1211gan3=0 で前）   // 12/11 クラウドせ：門の内（段4〜）では共通の塀の撃ち手（K826・十二人が本人に付いて塀を移る）が十二〜四十m から揃って当て、act bot --mobile が九秒で命 99→23 で倒れた→本丸の塀の射手と同じ三割（撃つ数・音・煙は同じ・?k1211gan2=0 で前）   // 11/20 cloud-08：十五歩より遠い矢玉も七割に（坂の段で門の鉄砲が二十歩先から三発続けて当て、命77→38で倒れた・act bot 202秒）
      // 12/12 06時 クラウド t07（act bot --mobile 描かず 0616：段4 の二の丸の門の内で塀の裏の城方の鉄砲衆が七〜十六m から背へ一発十〜十三を重ね、命が四十秒で尽きた・鉄砲169。0604 も段2 で鉄砲123）：
      //   塀の裏の鉄砲衆（K826）の本人への当たり（弾の重さを掛けた後の値）は五秒の内に合わせて五まで。越えた分は一割（06:35 の流し 0630 で八でも段4 に鉄砲132 で倒れた）（撃つ数・音・煙・怯み・味方への当たりは同じ）。?k1212gan4=0 で前
      const k826 = m && src?.group?.k826 && !K1212GAN4_OFF;
      // 12/12 07時 クラウド t07（act bot --mobile 0659：段4 に門の外へ退く本人へ塀の裏の鉄砲衆が五秒で十六・十三・十三・十二・九…と重ね、鉄砲189 で倒れた）：
      //   06時の締めは返り値（tk）を削るだけで、命は元の takeDamage（takeBullet）の内で既に減っていた＝効いていなかった。減った命を測り、越えた分を命へ戻す。
      const hp0 = this.u.hp, gunK = this.u.hitKind === 'gun';
      let tk = td.call(this, a, src);
      if (k826 && tk > 0) {
        const w = rt.flags._k826w || (rt.flags._k826w = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, 5 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.1;
        if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
        w.sum += keep; tk = Math.min(tk, keep);
      } else if (!K1212GAN6_OFF && m && gunK && (rt.flags.stage || 0) >= 4 && tk > 0 && !src?.name) {
        // 12/12 07時 クラウド t07（act bot --mobile 0737 の289秒 段4 倒れ：二の丸の城兵 一 一・二 一・矢倉の下の新手の自前の鉄砲が十m 前後から一発二十八を重ね、鉄砲110）：
        //   段4 から、名の無い城兵の鉄砲が本人の命を削るのは五秒の内に合わせて十八まで。越えた分は二割（撃つ数・音・煙・怯みは同じ）。?k1212gan6=0 で前
        const w = rt.flags._gunW || (rt.flags._gunW = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, 18 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.2;
        if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk; }; }
    yield 1; F.gateGuard = foe('門の守り', { x: INNER.x + 6, z: INNER.z - 6 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], { aggro: 7, ...(K1223GAN35_OFF ? {} : { capKeep: 10 }) });   // 段3 の付け入りで門を守る組（同じく上限の外・?k1223gan35=0 で前）
    F.yagura = foe('矢倉の射手', YAGURA, [{ type: 'bow', n: 4 }, { type: 'gun', n: 2 }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }], { aggro: 3 });   // 岩の上から射る。門の筋まで降りて来ない
    F.kara = foe('搦手の守り', KARA_IN, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], { facing: Math.atan2(KARA_OUT.x, KARA_OUT.z), aggro: 9, ...(K1223GAN36_OFF ? {} : { capKeep: 14 }) });
    // 本丸：城将の熊井越中守は旗本に囲まれて本丸の奥にいる（陣を割らないと届かない）
    // 後列まで北の板塀の内に収める。野戦の回り込みで持ち場を塀の外へ移さず、寄せ手を本丸で迎える。
    yield 1; F.hon = foe('本丸の守り', { x: HON.x - 5, z: HON.z - 4 }, [{ type: 'busho', n: 1, o: { name: '熊井越中守', horse: true } }, { type: 'samurai', n: 8 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 2 }], { aggro: 8, width: 6, noAI: true, ...(K1223GAN36_OFF ? {} : { capKeep: 25 }) });
    // 11/18 持ち主 ⑥（段5の写真）：本丸の塀の内に人影が少なく、千人の本丸が空に見えた。大手の口の左右の塀の内に弓・鉄砲の小組（本物）を置き、塀越しに坂へ射る
    F.honWall = [[-12, 3], [-3, 12]].map(([x, z], i) => foe(i ? '本丸の塀の射手（右）' : '本丸の塀の射手（左）', { x, z }, [{ type: 'bow', n: 3 }, { type: 'gun', n: 1 }, { type: 'ashigaru', n: 3 }], { aggro: 3, width: 3, ...(K1223GAN36_OFF ? {} : { capKeep: 7 }) }));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const g of F.honWall) { g.dmgMultPlayer = 0.3; g.dmgMult = 0.6; }   // 本丸の段の倒れが続いた（11/18）ので、塀の内から本人へ射る矢玉は三割
    // 12/26 04時 クラウド t07（act bot --mobile 描かず 0414 の二遊びとも達成・倒れ0・感想『ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい』・受けた傷 侍3〜13・K1497）：
    //   三割は 11/18 の倒れが続いた頃の値で、今は本丸の段で一度も命を削り切られない。塀の内から本人へ射る矢玉を五割に（数・寄せ方・組の打ち込みは同じ・K1226GAN80・?k1226gan80=0 で前）
    if (!/[?&]k1226gan80=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const g of F.honWall) g.dmgMultPlayer = 0.5;
    F.nino = ninomaru.make(rt, K);   // ④二の丸の曲輪の城兵（段4まで曲輪の奥で構える）
    F.foes = [...F.slope, F.sally, F.gateGuard, F.yagura, F.nino, F.kara, F.hon, ...F.honWall];
    F.gateGuard.dmgMultPlayer = 0.4; F.gateGuard.dmgMult = 0.5;   // 矢は組の倍（dmgMult）だけに従う（army_ranged の矢は本人の倍を見ない）。段3で一倍へ戻す   // 11/18 持ち主（act bot 171秒）：坂の段で門の前に着いた本人へ、塀の内の門の守りの矢と石が二十〜三十 m から背に重なり（三十秒で命80→0・傷52）倒れた。段3（門を抜ける）までは本人へ四割
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.yagura.dmgMultPlayer = 0.25; F.yagura.dmgMult = 0.75;   // 11/18 05:25 持ち主：四割でも act bot 261秒、坂の段で矢倉の射手の傷138（弓と鉄砲と降りた足軽）で倒れた。本人へ二割五分・組の打ち込み七割五分（一突きの床も下げる）   // 11/18 持ち主：act bot の傷の一番が矢倉の射手（一戦で100・坂の段で命13→3）。岩の上から本人へ射る矢だけ四割に（味方へはそのまま）
    // 城の守りと寄せ手を別の乱戦へ抜かず、決めた道筋と持ち場を守る。
    yield 1; for (const g of [...F.foes, ...F.allies, F.maeda]) g.noFrontline = true;
    F.hon.noRout = true;   // 本丸の守りは崩れて逃げない（熊井越中守は本丸で討死した）
    // 12/13 00時 クラウド t07（act bot --mobile 2358 の1遊び目 512秒：段5 で熊井が本人の四十五m 先で味方に討たれた＝共通の将のとどめ待ち（army_combat.js heroFinishCap）が
    //   四十m より遠い本人を四十五秒しか待たず、受けた一太刀の道（rescueDamage を通らない）で討たれた）：熊井は八十m より遠くても本人を待ち、四十m より遠い間は待ちを切らさない（?k1213gan31=0 で前）
    if (!K1213GAN31_OFF) { const ku0 = F.hon.units.find((u) => u.name === '熊井越中守'); if (ku0) ku0.heroReach = 300; }
    // 12/26 02時 クラウド t07（act bot --mobile 描かず 0224 の感想『ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい』・K1497「易しい段を続けない」）：
    //   本丸の段の手応えを足す。城将の熊井越中守の命を一倍八分、本丸の旗本の侍八人の命を一倍半に（打ち込み・数・寄せ方・刻限は同じ・?k1226gan79=0 で前）
    if (!/[?&]k1226gan79=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const u of F.hon.units) { const k = u.name === '熊井越中守' ? 1.8 : u.type === 'samurai' ? 1.5 : 1; if (k > 1) { u.maxHp *= k; u.hp = u.maxHp; } }
    // 12/12 12時 クラウド t07（act bot --mobile 1202 の2遊び目 786秒：段4（二の丸）の間に熊井越中守が本人から九十九m 先で味方に討たれ、
    //   段5「本丸へ攻め入り、熊井越中守を討つ」が入った〇秒で済＝本人がやらずに進んだ。kaito 12/06「任務は本人がやらないと進まない」）：
    //   段5 に入るまでは、本人でない手の一太刀で熊井の命は五割より下がらない（傷は受ける・声も出る）。段5 からは今のまま（誰が討っても・網）。?k1212gan12=0 で前
    yield 1; if (!/[?&]k1212gan12=0\b/.test(typeof location !== 'undefined' ? location.search : '')) { const H = rt.army.hooks, prev = H.rescueDamage;
      // 12/12 13時 クラウド t07（act bot --mobile 1354 の2遊び目：段5 の間に熊井が本人から八十一m 先で味方に討たれ、本人は名0のまま落城）：
      //   段5 でも本人が二十m より遠い間は、本人でない手で熊井の命は一割半より下がらない（本人が寄れば今のまま誰が討っても良い・?k1212gan18=0 で前）
      const g18 = !/[?&]k1212gan18=0\b/.test(typeof location !== 'undefined' ? location.search : '');
      H.rescueDamage = (u, a, src) => {
        a = prev ? prev(u, a, src) : a;
        if (!(a > 0) || u.team === 0 || u.name !== '熊井越中守' || src?.isPlayer) return a;
        const st = F.stage || 0;
        if (st < 5) return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.5));
        const me = rt.player && rt.player.u;
        // 同じ回の 1405 の1遊び目で段5 が三百七十七秒に延びた（本人が熊井へ届かず「なにも起きない」が二度）→ 守るのは段5 に入って百五十秒まで
        // 12/13 00時 クラウド t07（act bot --mobile 2209 の2遊び目：段5 の百五十秒を過ぎた 550秒、本人が百一m 先にいる間に熊井が味方に討たれた）：
        //   百五十秒を過ぎても、本人が熊井の四十m より遠い間は一割半より下がらない（網も同じ・本人が寄れば誰が討っても良い・?k1213gan31=0 で前）
        const dk = me ? Math.hypot(me.pos.x - u.pos.x, me.pos.z - u.pos.z) : 0;
        if (g18 && st === 5 && me && dk > 20 && (rt.t - (F.stageT || 0) < 150 || (!K1213GAN31_OFF && dk > 40 && me.alive))) return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.15));
        return a;
      }; }
    yield 1; F.hon.dmgMult = Math.min(F.hon.dmgMult ?? 1, 0.62);   // 11/18 持ち主：0.75 でも本丸で足軽の一突き三十余りが三秒おきに三つ続き命百→五（act bot 241秒）。床がこの倍に従うので六割強へ
      // 11/18 見回り：act が本丸の段で守りに囲まれ倒れる事が続く（229秒・背から）。本丸の守りの打ち込みを少し軽く
    // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：坂の木戸 → 打って出た芥田の手 → 門 → 本丸。
    //   今の段の守りだけが打って出て、奥は持ち場で構えて待つ。段が長引けば使番が知らせる（11章）
    // 退く先と行軍は go・ninomaru が指示する。共通の at を重ねると、四割未満の残兵の退く下知が hold に戻される。
    F.stages = siegeStages(rt, [
      { groups: F.slope, done: () => F.stage >= 2, report: '二の丸の門前へ、まだ登り切れませぬ！', reportAfter: 70 },
      { groups: [F.sally], done: () => F.stage >= 3 },
      { groups: [F.gateGuard, F.yagura], done: () => F.stage >= 4, report: '二の丸の門の内へ、まだ進み切れませぬ！', reportAfter: 60 },
      { groups: [F.nino], done: () => F.stage >= 5 },
      { groups: [F.hon, F.kara, ...F.honWall], done: () => false },
    ], { runner: '使番' });

    yield 1; this.goalsHud(rt);
    rt.setPhase('brief');
    // 着陣（段0）：麓を埋める本隊と鉄砲の撃ちかけを見て、坂の下の蒲生の先手まで歩く（t07_ganjaku/chakujin.js）
    tahoumen.install(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    chakujin.install(rt, K);
    honjin.install(rt);
    // 合流先の印だけでなく任務も登録し、着陣中の案内を待機扱いにしない。
    rt.obj('arrival', '大手の坂の下へ進み、蒲生の先手の列に入る', 'order');   // 12/11 kaito_play_1211 の8：「合流」の字を外す
    rt.marker('t07', SPAWN, '大手の坂の下', { h: 3 });
    rt.say('蒲生氏郷', '殿下の命じゃ。島津に付いた秋月の岩石城を、今日のうちに落とす', 3.6);
    yield 1; rt.after(3.9, () => rt.say(rt.G.name || '主人公', '一日で？　この岩山を', 2.4));
    // 12/12 17時 クラウド t07（重さ・全アカウント最優先：_f19 描かず・iPhone 横の真似で 190.8秒に二騎目の使番を作り 21ms＝支度の一騎が出ている間の二騎目）：
    //   支度で使番をもう一騎ずつ作り置く（denrei.js prewarmRunner・山崎・設楽原と同じ）。家は使番の既定 'oda' と自分の隊の家。?k1212gan22=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212gan22=0/.test(location.search))) try {
      prewarmRunner(rt, 0, 'oda', 2);
      const pf = rt.player?.group?.faction; if (pf && pf !== 'oda') prewarmRunner(rt, 0, pf, 1);
    } catch (e) { /* 出る時に作る */ }
    // 12/12 19時 クラウド t07（重さ・全アカウント最優先）：塀の上から投げ落とす石は、最初の一つを坂の段（100〜160秒）で初めて作り、
    //   その時に石の材質（頂点色・面の陰の MeshStandardMaterial）の絵の下ごしらえが戦の途中で走っていた（_f19 の長いコマの元の一つ）。
    //   支度で三つ（上限）を作り置き、読み込みの下ごしらえに含める（地の下に置いて見せない・始まって一秒で隠す。投げる数と時は同じ・?k1212gan23=0 で前）
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212gan23=0/.test(location.search))) {
      if (!STONE_GEO) { STONE_GEO = rockShape(0.42); STONE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8c8579, roughness: 1, flatShading: true }); }
      for (let i = 0; i < 3; i++) {
        yield 1; const st = { on: false, warm: true, mesh: new THREE.Mesh(STONE_GEO, STONE_MAT) }; st.mesh.castShadow = true;
        st.mesh.position.set(GATE.x + i, W.heightAt(GATE.x, GATE.z) - 30, GATE.z);
        rt.scene.add(st.mesh); F.stones.push(st);
      }
    }
  },

  // 共通の任務札は今の一行だけなので、目標の札（hud_goals）で置き換え、①〜④を最初から全部並べて済んだ物に印。
  //   両軍の兵の数の棒（armybar）も上に出す（kaito 九1・九3・十1）。根白坂・真田丸と同じ作り。戦が終われば元へ戻す
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('ganjaku-goals');
    const st = document.createElement('style');
    const H = 'html:root body #hud#hud#hud.ganjaku-goals', P = `${H} #h-prog#h-prog.goal-mode`;
    st.textContent = `
/* 岩石城では操作を攻撃に絞り、「守る」の釦を出さない。戦を離れたらこの指定も外す。 */
html:root body:has(#hud.ganjaku-goals) #tc [data-b="guard"] { display:none !important; }
${H} #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
${H} #armybar .clock { visibility:hidden !important; }
/* 11/18 クラウド：中央の声（#center-call の .cc）が出ている間は数の棒を隠す（874×402 で戦の終わりに重なった・bot） */
html:root body #hud#hud#hud#hud.ganjaku-goals:has(#center-call .cc:not(.blue)) #armybar { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.ganjaku-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
${P} > :not(.pg-goals) { display:none !important; }
${P} > .pg-goals { display:block !important; }
${P} {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
${P} .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
${P} .pg-goals li i { margin-top:3px; }
${P} .pg-goals li span { color:inherit !important; background:none !important; }
${P} .pg-goals li.now { color:#fff !important; }
${P} .pg-goals li.done { color:#cfc9bc !important; }
@media (max-height:500px) {
 ${P} .pg-goals li, ${P} .pg-goals li.now { font-size:13px !important; line-height:1.3; gap:6px; padding:0; }
 ${P} .pg-goals ul { gap:3px; }
}
${P} .pg-goals :is(h3 b, li em) { display:none !important; }`;
    document.head.appendChild(st);
    const hudProgress = hud.progress;
    hud.progress = function (battle) {
      const out = hudProgress.call(this, battle);
      if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
      return out;
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      if (rt.def) rt.def.camPull = CAM_PULL_SLOPE;   // 城の内で縮めた引きを戻す（次の遊びは坂から）
      hud.progress = hudProgress;
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      hud.root.classList.remove('ganjaku-goals'); st.remove();
      return dispose.call(this);
    };
  },

  // 岩石山の巨岩と本丸の囲い（docs/battle_refs/t07_ganjaku.md。天守は無い中世の山城）
  nawabari(rt) {
    const W = rt.world;
    try {
      // 本丸：頂を板塀で囲む（南西の大手と北東の搦手の筋に口）。塀の内に掘立の小屋と秋月方の旗
      const R = 15, N = 12;
      const camFence = [];
      for (let i = 0; i < N; i++) {
        const a0 = 3 * Math.PI / 4 + (i - 0.5) * 2 * Math.PI / N, a1 = a0 + 2 * Math.PI / N;
        if (i === 0 || i === 6) continue;   // 南西の大手と北東の搦手に口
        const seg = [Math.cos(a0) * R, Math.sin(a0) * R, Math.cos(a1) * R, Math.sin(a1) * R];
        rt.scene.add(castleBoardFence(W, seg, { h: 2.4, boardCap: true, unevenBoards: true, groundBoards: true }));
        if (!K1226GAN78_OFF) camFence.push(seg);
        Object.assign(solidSeg(...seg, 0.15), { missileH: 2.4, missileType: 'wood' });
      }
      // 12/26 00時 クラウド t07（12/25 22:40 の写真 s1225c_330：段7 本丸の口で、本人の後ろのカメラが塀の外に残り左の四割が塀の面で塞がった）：
      //   門・櫓・井楼と同じく本丸の板塀もカメラの寄せで避ける物にする。塀の細かい形そのものに当たりを付けると毎コマの見通しが重い（重さの帳 一コマ95% +15%）ので、
      //   描かない十枚の板（二十の三角・絵の一覧に入らない＝interior_parts の cameraWall と同じ作り）を塀の筋に立てて当たりだけ持たせる（兵と遊びは同じ・?k1226gan78=0 で前）
      if (camFence.length) {
        const pos = [];
        for (const [ax, az, bx, bz] of camFence) {
          const ya = W.heightAt(ax, az) - 0.2, yb = W.heightAt(bx, bz) - 0.2, h = 2.6;
          pos.push(ax, ya, az, bx, yb, bz, bx, yb + h, bz, ax, ya, az, bx, yb + h, bz, ax, ya + h, az);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeBoundingSphere();
        const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, colorWrite: false });
        m.visible = false;
        const wall = new THREE.Mesh(g, m);
        wall.userData.camBlock = true; wall.castShadow = false; wall.receiveShadow = false;
        rt.scene.add(wall);
      }
      this.dorui(rt, R, N);
      // 本丸の大手（南西）と搦手（北東）の口に冠木門、塀の内に物見の櫓（中世の山城の本丸。天守は無い）
      // 11/18 23:25 持ち主 ⑥（段5 240秒の写真：本丸の口で冠木門の屋根と柱が画の左上三分の一を覆い、本人の後ろのカメラが門の外に残った）：
      //   門の屋根・柱をカメラの寄せで避ける物にする（全戦共通の camBlock。門を潜る間は本人へ寄る）
      for (const k of [-1, 1]) { const km = kabukimon(W, -k * R * Math.SQRT1_2, k * R * Math.SQRT1_2, 6.4, -Math.PI / 4, { doors: false }); km.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(km); }
      // 11/19 02:30 持ち主 ⑥（段5 185秒の写真：本丸の口 (6,13) で本人の後ろのカメラが井楼の板囲いの壁に寄り、画の真ん中を板壁が塞いで本丸の内も敵も見えなかった）：井楼もカメラの寄せで避ける物にする
      { const yg = yagura(W, 5, 9, { mon: 'nadeshiko', boarded: true }); yg.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(yg); }   // 本丸の物見は板囲いと屋根の井楼（骨組みだけにしない）
      // 12/05 07:05 UTC クラウド t07（⑥ 段8 400秒の写真 t07_owner_0700/mae_400s.jpg：本人が本丸の井楼 (5,9) の板囲いの南の上り口から脚の内へ入り、
      //   カメラが板と梯子の間に入って画の全部が斜めの板で塞がれた）：この戦の井楼は上らない（上の射手は置かない）ので、上り口も板の当たりで閉じる
      solidRect(5, 9 + 1.27, 0.95, 0.16, 0, W.heightAt(5, 9) + 3.3);
      // 12/26 00時 クラウド t07（⑥ 段5 225秒の写真：本人が搦手の口の内 (8.8,-12.2) で、カメラとの間に燃える小屋の黒い面が入り画の左七割が黒。民家の本体 minka だけ camBlock でなかった）：小屋の形を全部避ける物に（?k1226gan77=0 で前）
      { const hm = hut(W, 6, -6, 7, 4.5, Math.PI / 4, { solid: false }); if (!K1226GAN77_OFF) hm.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(hm); }
      ninomaru.build(rt);   // 二の丸の曲輪の小屋（段4で火が掛かる）
      solidRect(6, -6, 7, 4.5, Math.PI / 4);
      for (const [x, z] of [[-9, -6], [9, 7], [2, -12]]) rt.scene.add(nobori(W, x, z, 'nadeshiko', 6));
      // 大手道の坂の木戸：道を横切る柵（道の筋に八 m の木戸口を空ける）。柵の内に坂の守りと弓。
      //   冠木門は置かない（低い冠木の下を通る時にカメラの前を塞いだ）
      for (const k of [-1, 1]) {
        const a = 4, b = 12, seg = [KIDO.x + KP.x * a * k, KIDO.z + KP.z * a * k, KIDO.x + KP.x * b * k, KIDO.z + KP.z * b * k];
        rt.scene.add(palisade(W, seg, { solid: true, h: 2.2 }));
      }
      rt.scene.add(nobori(W, KIDO.x + KD.x * 5 + KP.x * 6, KIDO.z + KD.z * 5 + KP.z * 6, 'nadeshiko', 6));
      // 11/18 クラウド ③：二の丸の曲輪に城方の幟が一本も無く、坂から見上げた城が空に見えた（段3の写真）。大手道の両脇に撫子の幟を林に立てる（道の筋は空ける）
      for (const [x, z] of NINO_NOBORI) rt.scene.add(nobori(W, x, z, 'nadeshiko', 6));
      // 11/18 持ち主 ⑥（段5の写真）：本丸の冠木門の前の坂が平たい土の一枚で、籠城の跡が無かった。本丸へ運び上げる途中で捨てた兵糧の俵・樽・箱を道の脇へ（道の筋は空ける）
      wayLitter(rt, [[-38, 38], [-30, 30], [-19, 19]], { seed: 1587, step: 6, off: 4.8, clear: 3.8, kinds: ['sack', 'barrel', 'sack', 'box_a', 'crate'],
        skip: (x, z) => Math.hypot(x, z) < 18.5 || Math.hypot(x - YAGURA.x, z - YAGURA.z) < 5 || NINO_NOBORI.some(([a, c]) => Math.hypot(x - a, z - c) < 2.5) });
    } catch (e) { console.warn(e); }
    // 巨岩：本丸の縁・国見岩・大手の坂の両脇・上の斜面。坂と門と段の行き先は空ける
    const keep = [[{ x: 5, z: 9 }, 4], [SPAWN, 16], [GATE, 30], [YAGURA, 12], [GW.fw(-168, 168), 34], [{ x: -98, z: 64 }, 8], [{ x: -84, z: 54 }, 8], [INNER, 10], ...NINO_NOBORI.map(([x, z]) => [{ x, z }, 3]), [{ x: -84, z: 112 }, 10], [{ x: -112, z: 132 }, 10], [KARA_IN, 10], [{ x: 16, z: -16 }, 9], [{ x: 46, z: -46 }, 9], [KARA_OUT, 12], [KIDO, 13], ...LAD.map((l) => [l.foot, 6])];
    const free = (x, z, s) => distToPolyline(x, z, ROAD) > 8 + s && distToPolyline(x, z, ROAD_IN) > 9 + s && distToPolyline(x, z, KARA_PATH) > 3 + s && keep.every(([c, r]) => Math.hypot(x - c.x, z - c.z) > r + s);
    const list = [[15, -19, 8]];   // 国見岩（頂の東）
    let seed = 1587;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 18; i++) {   // 本丸の縁（南西の口を残す）
      const a = 3 * Math.PI / 4 + 0.7 + i * (2 * Math.PI - 1.4) / 17, r = 20 + rnd() * 5;
      list.push([Math.cos(a) * r, Math.sin(a) * r, 3 + rnd() * 3]);
    }
    // 大手の坂の両脇の岩の壁（「切り立った岩の間の坂」。坂の筋は空ける）
    for (let k = 1; k < ROAD.length; k++) {
      const [ax, az] = ROAD[k - 1], [bx, bz] = ROAD[k], len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
      for (let u = 0; u < len; u += 8) for (const side of [-1, 1]) {
        const s = 2.4 + rnd() * 2.6, off = 8.6 + s + rnd() * 3;
        list.push([ax + tx * u - tz * off * side, az + tz * u + tx * off * side, s]);
      }
    }
    for (let i = 0; i < 400 && list.length < 120; i++) {   // 大手の坂の両脇と上の斜面
      const a = 3 * Math.PI / 4 + (rnd() - 0.5) * (i % 3 ? 0.8 : 3.6), r = 30 + rnd() * 120;
      list.push([Math.cos(a) * r, Math.sin(a) * r, 1.6 + rnd() * rnd() * 5]);
    }
    const rocks = list.filter(([x, z, s], i) => i === 0 || (Math.hypot(x, z) > 17 + s && free(x, z, s)));
    if (B7) {
      // 坂の木戸の柵の両端に岩場を足し、柵の脇の抜け道を塞ぐ（柵は道の芯から四〜十二m・その先を岩で）
      for (const k of [-1, 1]) for (const [a, s] of [[14.6, 3.4], [19.5, 4.6], [26, 5.2], [33, 4.4]]) rocks.push([KIDO.x + KP.x * a * k, KIDO.z + KP.z * a * k, s]);
      // 岩石山の岩場：大手の坂と上の斜面に大きな露岩を足す（道・曲輪・行き先は free() で空けたまま）
      for (let i = 0, n = 0; i < 600 && n < 45; i++) {
        const a = 3 * Math.PI / 4 + (rnd() - 0.5) * (i % 3 ? 1.6 : 4.4), r = 34 + rnd() * 100, s = 4 + rnd() * 5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.hypot(x, z) > 17 + s && free(x, z, s) && !rocks.some(([c, d, t]) => Math.hypot(x - c, z - d) < (s + t) * 0.6)) { rocks.push([x, z, s]); n++; }
      }
    }
    const mat = graniteMat();   // 岩石山の白っぽい花崗岩（割れ目・斑・苔・雨の筋）
    const geo = rockShape(1, false, 2);
    if (B7) ruggedize(geo);
    const mesh = new THREE.InstancedMesh(geo, mat, rocks.length);
    const pose = new THREE.Object3D();
    rocks.forEach(([x, z, s], i) => {
      pose.position.set(x, W.heightAt(x, z) - s * 0.15, z);
      pose.rotation.set(0.25 * Math.sin(i * 1.7), i * 2.3, 0.2 * Math.cos(i * 0.9));
      pose.scale.set(s * (i % 3 === 0 ? 1.3 : 1.0), s * (i % 2 ? 1.7 : 1.3), s * 0.85);   // 角ばって立つ花崗岩
      pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix);
      if (s > 2) Object.assign(solidCircle(x, z, s * 0.9), { missileH: s, missileType: 'dust' });
    });
    mesh.castShadow = mesh.receiveShadow = true;
    // 12/23 13時 クラウド t07（物差し⑥ 07:45 の②：段11 で本人 (28,22) の画の上の四分の一を模様の無い暗い平たい塊が塞いだ）：
    //   この戦の花崗岩の巨岩（高さ十m を超す物もある）はカメラの寄せ（player_view.js camBlock）で避ける物になっておらず、
    //   カメラが岩の中や面の真ん前に入った。野の岩（camBlockRocks）と同じく避ける物にする（?k1223rkcam=0 で前）
    if (!/[?&]k1223rkcam=0\b/.test(typeof location !== 'undefined' ? location.search : '')) mesh.userData.camBlock = true;
    try { groundRocks(W, mesh); } catch (e) { console.warn(e); }
    rt.scene.add(mesh);
  },

  // 本丸の板塀の外の土塁：塀の根元に土を盛り、外へなだらかに落とす（板の箱が地面に置いてあるだけに見せない。kaito 四5）
  dorui(rt, R, N) {
    const W = rt.world, pos = [], col = [], idx = [];
    const prof = [[R - 0.5, 0.05], [R + 0.35, 0.75], [R + 1.4, 0.55], [R + 3.2, -0.25]];
    // 11/18 夜50-41：200秒の写真で本丸の右が模様の無い灰白の平たい面に見えた（renraku 1745・raycast で当たったのはこの土塁）。
    //   地面と同じ土の絵（W.groundU.tDirt）を貼り、色は絵に掛ける薄い色味（頂は土、法は草の混じる土手）にする
    const tex = W.groundU && W.groundU.tDirt && W.groundU.tDirt.value;
    // 11/18 22:10 持ち主 ⑥（gate4 中200秒の写真：本丸の口の右の土塁が淡い砂の山一色で、土手に見えなかった）：頂を締まった土、外の法を草の混じる暗い土手へ
    // 11/19 04:20 持ち主 ⑥（段5 200秒・本人 (-12.8,12.3) の写真：画の右三分の一を塞ぐ淡い土の山＝光線で当てるとこの土塁の口の端 (-6,13.4)）：
    //   頂の色を地面の草土へ寄せて暗くし、口の端の盛りを一・八m でなく四m かけて下ろす（遊びの当たりは無い）
    // 11/19 05:15 持ち主 ⑥（段5 200秒 t07_owner_0510/tri_ato_200s.jpg：冠木門の両脇の土塁がまだ淡い黄土の山に見えた）：頂と法を一割五分沈め、法に草の色を寄せる
    const C = tex ? [[0.37, 0.37, 0.26], [0.38, 0.38, 0.26], [0.32, 0.38, 0.22], [0.30, 0.36, 0.21]] : [[0.36, 0.30, 0.21], [0.42, 0.36, 0.25], [0.34, 0.36, 0.22], [0.30, 0.34, 0.20]];
    const uv = [];
    const steps = 96, gap = Math.PI / N + 0.05;
    let row = 0;
    for (let k = 0; k <= steps; k++) {
      const a = 3 * Math.PI / 4 + (k / steps) * 2 * Math.PI;
      const da = Math.min(...[3 * Math.PI / 4, 7 * Math.PI / 4, 11 * Math.PI / 4].map((g) => Math.abs(a - g)));
      const lift = sstep(gap, gap + 0.27, da);   // 大手と搦手の口では土を盛らない
      const cx = Math.cos(a), cz = Math.sin(a);
      prof.forEach(([r, h], j) => {
        const x = cx * r, z = cz * r, n = Math.sin(a * 7 + j) * 0.08;
        pos.push(x, W.heightAt(x, z) + (h + n) * lift - (lift < 0.01 ? 0.4 : 0), z);
        uv.push(a * R / 3, r / 3);
        const c = C[j], v = 0.84 + 0.16 * Math.sin(a * 13 + j * 2.1) + 0.1 * Math.sin(a * 37 + j * 5.3);
        col.push(c[0] * v, c[1] * v, c[2] * v);
      });
      if (k) for (let j = 0; j < 3; j++) { const p0 = (row - 1) * 4 + j, p1 = row * 4 + j; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
      row++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // 12/05 クラウド 持ち主 ⑥（段5 本丸の口の写真 docs/evidence_cloud_1205/t07_owner_0510/：口の脇の土塁だけが暗い緑の塊で、地面から浮いた板に見えた。
    //   色を一・五倍にしても変わらず）→ 地面と同じ材質（世界座標で土と草を混ぜる）を貼り、土塁を坂の続きの盛り土に見せる（有岡の堀岸と同じ手）。
    //   頂は踏み締めた土、法は草の混じる土。材質は使い回しで、新しい描く手間は増えない
    const TM = W.terrain && W.terrain.material && W.terrain.geometry && W.terrain.geometry.attributes.splat ? W.terrain.material : null;
    if (TM) {
      const n = pos.length / 3, sp = new Float32Array(n * 3);
      // 12/05 08:35 UTC クラウド t07 ⑥（段5 230秒の写真：土塁の頂が本丸を巡る白い帯・淡い黄土の山に見えた）：頂の土を減らし、色も頂の地面（苔と下草の灰緑を混ぜた土）に揃える
      for (let i = 0; i < n; i++) { const j = i % 4, dirt = j === 1 ? 0.5 : j === 2 ? 0.35 : 0.25; sp[i * 3] = 1 - dirt; sp[i * 3 + 1] = dirt; }
      g.setAttribute('splat', new THREE.BufferAttribute(sp, 3));
      g.setAttribute('water', new THREE.BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('groundCover', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    const m = new THREE.Mesh(g, TM || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, map: tex || null }));
    m.receiveShadow = true;
    rt.scene.add(m);
  },

  // 段を進める
  go(rt, s) {
    const F = rt.flags;
    if (F.ending || F.stage >= s) return;
    F.stage = s; F.stageT = rt.t; CALM = s < 4;
    // 12/05 11:35 UTC クラウド t07 ⑥（段7 350秒の写真：本丸の内でカメラが本人の八・九m 後ろ・四・四m 上に引いたままで、本人が倒れた兵と味方の陰の小さな輪だけになった）：
    //   坂で城と味方の列を一緒に写す引き（camPull 4.5）は門の外まで。二の丸から先の曲輪の内は引きを一・六に縮め、本人を画の下の真ん中に大きく写す（カメラの速さの上限でなめらかに寄る）
    if (rt.def) rt.def.camPull = s >= 4 ? CAM_PULL_IN : CAM_PULL_SLOPE;
    // 段の変わり目で息を整える（一つの段の傷を次の段へ持ち越しすぎない）
    const pu = rt.player.u; if (pu.alive && s > 1) pu.hp = Math.max(pu.hp, pu.maxHp * 0.7);
    // 11/18 持ち主：act bot 345秒、門が破れて本丸へ退く門の守りに二の丸の道で囲まれ、命百から十五秒で倒れた。門を抜けた後の門の守りは崩れて退く手なので打ち込みを六割に（一突きの床は組の dmgMult に従う。dmgMultPlayer では床が下がらない）
    // 11/18 08:40 持ち主（act bot 226秒）：段3で門がまだ開かぬうち、坂 (-80,80) に出た門の守りの足軽に一突き三十二を背から重ねられ倒れた（門の守り135）。一倍へ戻すのは門を抜けた段4から
    if (s >= 4 && F.gateGuard && F.gateGuard.dmgMultPlayer != null) { F.gateGuard.dmgMultPlayer = null; F.gateGuard.dmgMult = 1; }   // 門を抜けた後は組の倍（段4から六割）に従う
    if (s >= 4 && F.gateGuard) F.gateGuard.dmgMult = Math.min(F.gateGuard.dmgMult ?? 1, 0.6);
    // 12/12 12時 クラウド t07（act bot --mobile 1219 の2遊び目 279秒 段4 倒れ：門の破れた後の門の守りの残りが二の丸の門の内 (-58,46)〜(-52,50) で
    //   本人へ侍二十三・足軽十九を囲んで重ね、受けた傷の一番（門の守り127）。段4 から本人への倍が外れ一倍のままだった）：
    //   門を抜けた後の門の守りの残りも、ほかの城兵の塊（布陣の塊・五割五分）と同じ倍に揃える（撃つ数・兵の数は同じ・?k1212gan15=0 で前）
    if (s >= 4 && F.gateGuard && !/[?&]k1212gan15=0\b/.test(typeof location !== 'undefined' ? location.search : '')) F.gateGuard.dmgMultPlayer = 0.55;
    // 果たした段を済みにする（目標ごとに別の札。「少し前からやり直す」は最後に果たした段の所から始まる。kaito 五5）
    // 12/25 07:30 UTC クラウド t07（K1497 kaito 12/25「走っただけでミッションクリアされる…全部治して」）：歩いて着くだけの段（①坂を登って門の前へ・③門を抜けて城内へ）と着陣の
    //   『列に入る』は〔済〕の印を出さず、次の段の札へ黙って替える（印は斬り合いで果たした段だけ。段の進み方・兵の数と強さは同じ・K1225GAN64・?k1225gan64=0 で前）
    //   ②迎え撃つも、本人が討2 か六m の付き合いを果たさず時切れ・味方の刃で済んだ時は印を出さない（F.s2Played の無い go(3)）
    //   ④二の丸も、本人が段4 で一人も討たず打ち切り（百六十秒）で済んだ時は印を出さない
    //   12/25 10時 クラウド t07（K1497 の続きの三）：⑥小屋・⑦本丸の口も、本人の務め（討2 か六m の付き合い＝F._s67Ok）を果たさず打ち切り（百五十秒）で抜けた時は印を出さない
    if (s > 1) { if (!K1225GAN64_OFF && (s === 2 || s === 4 || (s === 3 && !F.s2Played) || (s === 5 && (rt.stats?.kills ?? 0) - (F.s4K0 ?? 0) < 1) || ((s === 7 || s === 8) && F._s67S === s - 1 && !F._s67Ok) || ((s === 7 || s === 8) && !K1225GAN76_OFF))) rt.objRemove('s' + (s - 1)); else rt.objDone('s' + (s - 1)); }
    //   12/25 21時 クラウド t07（K1497「チェックマークが頻繁に現れると簡単すぎる」）：act bot 2112＝一戦に〔済〕が七つ（165・210・365・405・445・496・745秒）。
    //   ⑥小屋・⑦本丸の口・⑧矢倉は本丸の内の一続きの斬り合いとして、⑥⑦の印を出さず⑧の終いに一つだけ出す（⑧の印は⑥からの本人の討ち一以上で・段の進み・兵・刻は同じ・?k1225gan76=0 で前）
    if (s === 6) F.s6K0 = rt.stats?.kills ?? 0;
    if (s === 8) F.s8K0 = rt.stats?.kills ?? 0;
    rt.unmark('t07');
    tahoumen.stage(rt, s);   // 別の口の攻城と使番の知らせ
    // 味方の隊は持ち場を前へ移すだけ（兵は走って付いてくる。出し直さない）
    const A = (x, z) => {
      const m = this.along(x, z);
      F.allies.forEach((g, i) => { if (!g.routed) this.to(g, i ? this.roadAt(m - i * 10) : { x, z }); });
    };   // 坂で迎え撃つ時も、二番手は先手の後ろに置く（一点に重ねない）
    if (s === 1) {
      if (K1225GAN64_OFF) rt.objDone('arrival'); else rt.objRemove('arrival');   // K1225GAN64：着陣の列に入るだけでは印を出さない
      F.walks = [];   // 着陣の合流を終え、坂を登る持ち場へ切り替える。
      F.t0 = rt.t;   // 日が沈むまでの時は、坂へ懸かってから数える
      rt.setPhase('assault');
      rt.obj('s1', '大手の坂を登り、二の丸の門の前へ出る', 'main');
      rt.marker('t07', MOUTH, '二の丸の門', { h: 3 });
      // 西の尾根の物見櫓は空に（共通の櫓の守り perch が上に射手を立てる。登れない櫓の上から坂の寄せ手を射続けて、門の前で倒れた）
      const A = rt.army;
      for (const u of A.units.slice()) if (u.alive && u.team === 1 && u.perch && [[-98, 64], [-84, 54]].some(([x, z]) => Math.hypot(u.pos.x - x, u.pos.z - z) < 6)) {
        A.scene.remove(u.mesh); A.units.splice(A.units.indexOf(u), 1);
        if (u.group) u.group.units.splice(u.group.units.indexOf(u), 1);
        u.alive = false; u.gone = true;
      }
      F.lead = 0;   // 蒲生の先手は自分と並んで坂を駆け上がる（update で坂の上へ持ち場を送る）
    } else if (s === 2) {
      // 味方だけが門前へ着いても段は進むが、麓に残った本人へ一番乗りの戦功は付けない。
      const p = rt.player.u.pos, gc = this.centerOf(F.gamo);
      if (Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z) < 20 && (!gc || this.along(p.x, p.z) >= this.along(gc.x, gc.z))) {
        rt.award((t) => t.side.push('大手の坂を一番に登った'), '大手の坂を一番に登った');
      }
      // 12/12 22時 クラウド t07（重さ・_f19 描かず 120.5秒 49ms・軍の外 22ms・ヒープ +7MB＝段2 の入り）：既に昼で移ろいも無ければ、空と光の付け直し（applyLook・updateEnv）をしない（?k1212gan29=0 で前）
      try { if (!F.dusk && (K1212GAN29_OFF || rt.world.timeKey !== 'day' || rt.world.fade)) rt.world.setTime('day'); } catch (e) { /* 夕暮れに入った後は昼へ戻さない */ }
      rt.obj('s2', '門から打って出た秋月勢を坂で迎え撃つ', 'main');
      // 寄せ手は櫓の真下に留まらず、門から二十 m ほど下の坂で、出て来る秋月勢を受ける（門の櫓の真下で撃たれ続けない）
      F.meet = { ...this.roadAt(this.along(MOUTH.x, MOUTH.z) - 22), label: '大手の坂', r: 6, hideDistance: 0 };
      // 11/18 17:10 持ち主 ⑥（130秒の写真で坂に味方が十人ほどしか見えない・味方 4,392 と出ているのに近くの塊が薄い）：
      //   段4で上げていた蒲生の後備を、芥田の手が打って出る段2から坂の下より上げる（兵は増やさない。出す時を早めるだけ）
      this.rear(rt, s);
      A(F.meet.x, F.meet.z);
      this.march(rt, F.maeda, [KARA_OUT, { x: 44, z: -44 }, KARA_IN], 12);   // 搦手でも前田勢が列で尾根を攻め上る
      // 門が開き、芥田の手が喰違の筋を抜けて坂へ突いて出る（山中城の馬出しの出撃の型）
      this.gateOpen(rt);
      // 門の左右の櫓の射手も、打って出た味方の背越しには射ない（狭間と同じ。芥田の手と斬り合う所を櫓から撃ち続けない）
      for (const q of rt.army.groups) if (q.team === 1 && /物見櫓の守り|隅櫓の守り/.test(q.name || '')) q.dmgMult = Math.min(q.dmgMult ?? 1, 0.4);   // 11/9 見回り：櫓の二人ずつの射手が act の傷の半ばを占めた
      this.holdSallyFire(rt);
      const g = F.sally;
      if (!K1223GAN35_OFF) this.wakeBank(rt, g);
      g.aggro = 2; g.noRout = true; g.speed = (g.speed || 2.2) * 1.4;
      // 11/18 持ち主（act bot 176秒）：門の前で矢を浴びて待った本人へ、門を出た芥田の手の侍の一太刀三十八と足軽が六秒で重なり倒れた。出端の八秒だけ打ち込みを四割五分に（後は七割）
      g.dmgMult = 0.45; F.sallyEase = rt.t + 8; if (pu.alive) pu.hp = Math.max(pu.hp, pu.maxHp * 0.85);
      // 11/9 見回り：act が坂で芥田の手に背から囲まれ二度とも倒れた。打って出た手の打ち込みを少し軽く
      // 後列も虎口の折れに沿わせる。一直線の持ち場では塀の裏へ入り、門の内で重なる。
      g.roadColumn = true; g.followColumnRoad = true;
      // 11/18 23:10 持ち主（描かずの通し2本：芥田の手が虎口の四つの折れで後列待ちを繰り返し、門を出て坂へ着くまで五十五〜六十秒・その間本人は印「大手の坂」で立ち尽くす）：
      //   打って出る手は駆け下りる。列の伸びを八m 多めに許し、角ごとの後列待ちで止めない（全軍共通の g.tailTol）
      g.tailTol = 8;
      F.sw = { route: F._g67 ? [INSIDE, FRONT, MOUTH, F.meet] : [INNER, INSIDE, FRONT, MOUTH, F.meet], i: 0, aggro: 30 };   // 坂で受ける寄せ手と主人公へ三十 m から懸かる（K1225GAN67：段1 の内に門の内へ寄せてあれば門の内から）
      this.walk(g, F.sw, rt.t);
      rt.marker('t07', F.meet, '大手の坂', { h: 3, red: true, group: F.sally });   // 行き先は地名と距離。芥田の名は頭上の名札一つだけにする。
      rt.say('蒲生郷成', '門が開いた！　打って出て来るぞ。坂で受け止めよ', 3.2);
      sfx('wood', 0.8);
    } else if (s === 3) {
      // 虎口で詰まった出撃隊を刻限で退かせた場合は、交戦していない迎撃の戦功を付けない。
      if (F.fightT != null || F.sally.units.every((u) => !u.alive) || F.sally.units.some((u) => u.name === '芥田悪六兵衛' && !u.alive)) {
        rt.award((t) => t.side.push('打って出た秋月勢を退けた'), '打って出た秋月勢を退けた');
      }
      rt.obj('s3', '退く秋月勢を追い、門を抜けて城内へ入る', 'main');
      rt.marker('t07', INSIDE, '二の丸の門', { h: 3 });
      // 芥田の手は門の内へ駆け戻る。追いすがれば門は閉まらない（付け入り）
      const g = F.sally;
      // 支えきれず背を向けて城の奥（本丸の方）へ崩れ退く。振り返って斬り合わない（追い討ちされる側）
      const fx = HON.x - GATE.x, fz = HON.z - GATE.z, fl = Math.hypot(fx, fz);
      F.sw = null;
      // 組頭が生きていても退く下知を出す。士気を零にするだけでは共通の隊の決まりで踏みとどまる。
      // 坂に残った守りも、門の前が崩れたのを見て城の奥へ逃げ込む
      for (const q of [g, ...F.slope]) this.fleeIntoCastle(rt, q, fx / fl, fz / fl);
      F.allies.forEach((ga, i) => this.march(rt, ga, i ? [MOUTH, FRONT, INSIDE] : [MOUTH, FRONT, INSIDE, INNER], 14));
      if (!K1223GAN35_OFF) this.wakeBank(rt, F.gateGuard);
      F.gateGuard.aggro = 3;   // 門の守りは逃げ込む味方を入れるので手一杯。門の外の筋まで突いて出ない
      this.holdSallyFire(rt);   // 再開で迎撃を飛ばした時も、追撃中の坂へ櫓から撃たない。
      // 打って出た手が崩れたのを見て、門の櫓と岩の上の矢倉の射手も持ち場を捨てて本丸へ逃げ込む（一日で落ちた城の崩れ。門の前で寄せ手を射続けない）
      for (const q of rt.army.groups) {
        const c = q.team === 1 && q !== F.hon && q !== F.kara && q !== F.nino && q !== F.gateGuard && this.centerOf(q);
        if (!c || Math.hypot(c.x - GATE.x, c.z - GATE.z) > 45) continue;
        const dx = HON.x - c.x, dz = HON.z - c.z, dl = Math.hypot(dx, dz) || 1;
        this.fleeIntoCastle(rt, q, dx / dl, dz / dl);
      }
      rt.say('蒲生郷成', '敵が引くぞ！　門が閉まる前に、追って城内へ紛れ込め！', 3.2);
    } else if (s === 4) {
      rt.award((t) => t.side.push(F.tsukeiri ? '退く敵に付け入って門を抜けた' : '二の丸の門を抜けた'), F.tsukeiri ? '退く敵に付け入って門を抜けた' : '二の丸の門を抜けた');
      this.breach(rt); F.walks = [];
      // 11/18 夜50-41（K281 の厚み）：200秒の描かずの通しで、門を抜けた時の蒲生勢は先手8・二番手2まで減り、本人の60m内の味方が11人だった。
      //   門が破れたのを見て坂の下から蒲生の後備が上がり、先手の後ろについて二の丸・本丸へ攻め入る（兵は門の外の坂から出す）
      this.rear(rt, s);
      F.allies.forEach((ga, i) => this.march(rt, ga, [MOUTH, FRONT, INSIDE, INNER, { x: ninomaru.NINO.x - 4 - i * 6, z: ninomaru.NINO.z + 6 + i * 6 }], 14));
      for (const ga of F.allies) if (ga) ga.tailTol = Math.max(ga.tailTol || 0, 14);   // 11/19 08:35 持ち主：門の喰違で角ごとに後列を待ち、二の丸へ本人より一分遅れた（段5 の直しと同じ）
      if (!K1223GAN36_OFF) this.wakeBank(rt, F.nino, 13);   // 12/24 0時 クラウド t07（K1223GAN36）：遠くで眠った二の丸の城兵を、曲輪の乱戦の始めにその場で起こす
      ninomaru.start(rt, K);   // 二の丸の曲輪の乱戦と火（t07_ganjaku/ninomaru.js）
      // 11/19 02:15 持ち主（act bot 3本に1本：門を抜けた本人が曲輪 (-34,46) へ駆け込み、岩の上の矢倉の射手（弓・鉄砲・降りた足軽6）に十二秒で命86→30、退く背を射られ倒れた）：
      //   門が破れ曲輪に火が回ったのを見て、岩の上の矢倉の射手も持ち場を捨てて本丸へ逃げ込む（門の櫓と同じ崩れ。曲輪で戦うのは二の丸の城兵と新手）
      if (F.yagura && !F.yagura.routed) { const c = this.centerOf(F.yagura) || YAGURA, dx = HON.x - c.x, dz = HON.z - c.z, dl = Math.hypot(dx, dz) || 1; this.fleeIntoCastle(rt, F.yagura, dx / dl, dz / dl); }
    } else if (s === 5) {
      // 本丸からの再開でも、作り直した二の丸の残兵に撤退の下知を戻す。
      ninomaru.retreat(rt);
      if (!K1223GAN36_OFF) for (const [q, m] of [[F.hon, 25], [F.kara, 14], ...F.honWall.map((w) => [w, 7])]) this.wakeBank(rt, q, m);   // 12/24 0時 クラウド t07（K1223GAN36）：本丸の守りが二人ずつで薄かった＝眠った分を本丸の段の始めに起こす
      // 城兵が接敵せず退いた時は、曲輪への到着だけを討ち払いの戦功にしない。
      if (F.ninoRepelled) rt.award((t) => t.side.push('二の丸の曲輪を討ち払った'), '二の丸の曲輪を討ち払った');
      rt.obj('s5', TEXT[4], 'main');
      rt.marker('t07', () => kuChasePin(rt) || HON, '本丸', { h: 3 });
      // 門の脇の塀は押し倒され、大手の寄せ手は本丸の口へなだれ込む（喰違の細い筋に詰まらない）
      this.breach(rt); F.walks = [];
      F.allies.forEach((ga, i) => this.march(rt, ga, [MOUTH, FRONT, INSIDE, INNER, { x: HON.x - 5 - i * 7, z: HON.z + 7 + i * 7 }], 14));
      // 11/19 08:35 持ち主（⑥写真 190秒：本人は本丸の冠木門に着いたのに、蒲生の先手十人は二の丸の門の喰違 (-69,77) にいて八十m 後ろ。215秒 (-58,57)・240秒 (-46,48) と角ごとの後列待ちで這うように進み、本人は前田勢と二人で本丸の守り二十三に当たっていた）：
      //   城内へなだれ込む段では列の伸びを十八歩まで許し、早足で本人に追いつかせる（田野の屋敷の段と同じ g.tailTol・兵は増やさない）
      for (const ga of F.allies) if (ga) { ga.tailTol = Math.max(ga.tailTol || 0, 18); ga.speed = Math.max(ga.speed || 2.2, 3.2); }
      F.maeda.noFrontline = true;
      // 搦手を破った前田勢も、侍と足軽が列で搦手の口から本丸へ攻め入る（利勝一人で先に着かない）
      for (const q of F.maeda.units) if (q.alive && q.name === '前田利勝') q.speed = Math.min(q.speed || 3, 2.6);
      // 岩と板塀の間は一列で回り、搦手の口から小屋の北西を通って空いた庭へ進む。
      F.maeda.colW = 1;
      this.march(rt, F.maeda, KARA_HON, 12);
      rt.say('蒲生郷成', '城内じゃ！　岩の上の矢倉に構うな、本丸の熊井を討て', 3.2);
      rt.after(4, () => { if (F.stage === 5) rt.say('前田利勝', '搦手は破った！　本丸で落ち合おうぞ', 3); });
    } else if (s === 6) {
      // K652②（11/25 Sanae）⑥：熊井が討たれても、本丸の小屋（北・東）に籠った秋月の侍が降らず斬って出る
      rt.obj('s6', TEXT[5], 'main');
      // 12/12 10時 クラウド t07（act bot --mobile 0953・1000 の POSLOG：段6 に入っても本人は二の丸 (-45,33) に二百〜九百秒留まった。
      //   共通の塀の裏の鉄砲衆（K826）が二の丸の塀に据え直され続け、本人はそれと撃ち合って本丸へ上がらず、段6 は着かねば終わらないので九百秒延びて時切れ）：
      //   城将が討たれ本丸に蒲生の旗が立てば、二の丸の塀の裏の撃ち手も持ち場を捨てて搦手の方へ落ちる（門の櫓・矢倉の射手の崩れと同じ）。据え直しも止める。?k1212gan9=0 で前
      if (!K1212GAN9_OFF) {
        for (const q of rt.army.groups) if (q.k826 && !q.routed && q.units.some((u) => u.alive)) this.fleeIntoCastle(rt, q, Math.SQRT1_2, -Math.SQRT1_2);
        rt._k826 = Object.assign(rt._k826 || { t: 0, scanT: 0, walls: [] }, { made: 99 });
      }
      rt.say('蒲生郷成', '熊井越中守、討ち取ったり！　……まだじゃ、小屋の者が降らぬ', 3.5);
      // 12/05 10:20 UTC クラウド t07（POSLOG 描かず：⑥の小屋の侍が本人の目の先に出るので共通の guardSpawn が本丸の外四十m (26,-36)・(-4,-45) へずらし、
      //   本人は本丸の小屋の前 (0,0) で七十秒立ち討ち取り0、⑥が打ち切りまで延びた）→ 小屋から斬って出るので小屋の戸口に出す（noGuard・数と強さは同じ）
      // 12/20 04:40 UTC クラウド t07（act bot --mobile 描かず 0435 の POSLOG：段6 の小屋の衆が小屋の戸口 (8,-8) でなく、共通の端の群れ（spawn_hide・12/14）へ移され
      //   本丸の西の下 (-88,-30) から百m を七十秒歩いて来て、本人の討0 のまま段が済んだ）：初めから小屋の中の者なので popOk でその場に出す（数・強さは同じ・?k1220gan27=0 で前）
      //   12/23 03時 クラウド t07：枝 claude/t07-gan27-1220 の直しを main へ。
      const kf = (name, at, list) => { const g = enemyGroup(rt, { fixed: true, noGuard: true, name, faction: 'akizuki', flag: 'nadeshiko', armor: AKI, anchor: { x: at.x, z: at.z }, facing: Math.atan2(HON.x - at.x, HON.z - at.z), order: 'attack', aggro: 16, seekRange: 22, width: 4, noRout: true, dmgMult: 0.5 }, list); if (g && !K1220GAN27_OFF) g.popOk = true; return g; };
      F.koya = [kf('本丸の小屋の秋月の侍', { x: HON.x + 8, z: HON.z - 8 }, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 6 }])];
      rt.after(18, () => { if (F.stage === 6 && !F.ending) { F.koya.push(kf('小屋の奥の秋月勢', { x: HON.x + 10, z: HON.z + 4 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }])); rt.say('前田利勝', '奥の小屋からも出て来た！　囲まれるな', 3); } });
      for (const ga of [...F.allies, F.maeda]) if (ga && !ga.routed) { ga.order = 'attack'; ga.aggro = 14; ga.seekRange = 22; }
      this.kouzume(rt);
    } else if (s === 7) {
      // ⑦：二の丸の曲輪から逃げ込もうとした城兵の残りが、本丸の口（大手の冠木門）へ押し上がる
      rt.obj('s7', TEXT[6], 'main');
      rt.say('物見', '二の丸の方から秋月の残りが押し上がって来る！', 3.2);
      const kf0 = (name, at, list, ng) => enemyGroup(rt, { fixed: true, name, faction: 'akizuki', flag: 'nadeshiko', armor: AKI, anchor: { x: at.x, z: at.z }, facing: Math.atan2(HONF.x - at.x, HONF.z - at.z), order: 'attack', aggro: 24, seekRange: 40, width: 5, noRout: true, dmgMult: 0.5, ...(ng ? { noGuard: true } : {}), ...(K1212GAN21_OFF ? {} : { queue: true }) }, list);
      // 12/25 19時半 クラウド t07（物差し⑥ 330秒の写真で段7 の画に敵が一人も映らず・描かずの足跡 _t07_s7trace：『二の丸から押し上がる秋月勢』十五人が上限（REALCAP）で
      //   二〜三人しか立たず、二の手の九人も一〜四人＝本人の討0 のまま段が四十秒余り続いた）：段7 の二つの組は書いた人数を上限の外で出す（共通の capKeep・名の無い兵だけ。
      //   数・強さ・出所は同じ・?k1225gan73=0 で前）
      const kf = (name, at, list, ng) => { const g = kf0(name, at, list, ng); if (g && !K1225GAN73_OFF) g.capKeep = list.reduce((a, e) => a + e.n, 0); return g; };
      F.zan = [kf('二の丸から押し上がる秋月勢', { x: HONF.x - 6, z: HONF.z + 6 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], true)];
      // 11/29 10:20 UTC クラウド t07（K582・act bot --mobile 681秒・描かずの照らし）：二の手は本人の目の先に出るので共通の guardSpawn が百m 下の坂 (-80,90) へずらし、
      //   本丸の口へ来ないまま⑦ が百五十秒の打ち切りまで延びた（本人の討ち 0）→ 一の手の塊のすぐ後ろ（八m 奥・目の前の空いた所に湧かせない）か、
      //   一の手が居なければ二の丸から本丸への大手道の中ほど (-27,27) に出し、本丸の口へ押し上がらせる。数と強さは同じ
      rt.after(22, () => { if (F.stage === 7 && !F.ending) { const c1 = F.zan[0] && F.zan[0].count ? this.centerOf(F.zan[0]) : null, dl = c1 ? Math.hypot(c1.x - HONF.x, c1.z - HONF.z) : 0, at2 = c1 && dl > 12 && dl < 45 ? { x: c1.x + (c1.x - HONF.x) / dl * 8, z: c1.z + (c1.z - HONF.z) / dl * 8 } : { x: -27, z: 27 }; const g2 = kf('秋月の残りの二の手', at2, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }], true); g2.anchor = { x: HONF.x, z: HONF.z }; F.zan.push(g2); rt.say('蒲生郷成', '二の手じゃ！　口を固めよ、本丸へ入れるな', 3); } });
      for (const ga of F.allies) if (ga && !ga.routed) { ga.order = 'attack'; ga.aggro = 14; ga.seekRange = 24; }
    } else if (s === 8) {
      // ⑧：岩の上の矢倉へ逃げ戻った弓・鉄砲の衆が、大手道を下る寄せ手を射続ける（門の崩れで本丸へ逃げた射手の残り）
      rt.obj('s8', TEXT[7], 'main');
      rt.say('蒲生郷成', '岩の上の矢倉から、まだ射て来る！　坂を戻って矢倉の下を攻めよ', 3.4);
      const kf = (name, at, list, aim) => enemyGroup(rt, { fixed: true, name, faction: 'akizuki', flag: 'nadeshiko', armor: AKI, anchor: { x: at.x, z: at.z }, facing: Math.atan2(aim.x - at.x, aim.z - at.z), order: 'attack', aggro: 20, seekRange: 30, width: 5, noRout: true, noGuard: true, dmgMult: 0.45, ...(K1212GAN21_OFF ? {} : { queue: true }) }, list);
      F.ya = [kf('矢倉の下の秋月勢', { x: -24, z: 31 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 3 }], HONF)];
      F.ya2 = () => { if (F.stage === 8 && !F.ending && !F.ya2Done) { F.ya2Done = true; F.ya2T = rt.t; F.ya.push(kf('矢倉から降りた秋月勢', { x: -28, z: 36 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }], YAGURA)); rt.say('前田利勝', '矢倉の衆が降りて来た！　斬り込め', 3); } };
      rt.after(20, () => F.ya2());
      for (const ga of F.allies) if (ga && !ga.routed) { ga.order = 'attack'; ga.aggro = 14; ga.seekRange = 26; }
      // 12/05 06:20 UTC クラウド t07（K582・act bot --mobile 568秒 ★「行き先があるのに20秒動かない兵」394秒：前田勢の足軽が本丸の東の外 (26,9) で、
      //   ⑥からの号令 attack のまま五十四m 先の矢倉の下の秋月勢へ本丸の塀越しに向かい、遠い兵の歩きが箱で止まった。11/29 の段8 の東の尾根で止まる型と同じ）：
      //   搦手から入った前田勢は⑧では本丸を固める（史実も本丸は前田・蒲生で占める）。今いる所を持ち場に構え、近く（十八m）へ来た敵とだけ斬り合う（十m では本丸の東で敵を前に二十秒立った・act bot 06:07）
      // 12/05 13:35 UTC クラウド t07（act bot --mobile 1324：⑧ の持ち場が塊の真ん中 (2,-15)＝本丸の北の板塀（十五m の輪）の上になり、前田勢が「持ち場へ歩けず」三十秒）：
      //   塀の帯（十二〜十八m）に落ちた持ち場は、同じ向きの塀の内（九m）へ寄せる。小屋 (6,-6) に掛かる時は小屋の西 (-4,-8)
      if (F.maeda && !F.maeda.routed && F.maeda.count) { let c = this.clusterCenterOf(F.maeda); const cr = c ? Math.hypot(c.x - HON.x, c.z - HON.z) : 0; if (c && cr > 12 && cr < 18) { c = { x: HON.x + (c.x - HON.x) * 9 / cr, z: HON.z + (c.z - HON.z) * 9 / cr }; if (Math.hypot(c.x - 6, c.z + 6) < 5.5) c = { x: -4, z: -8 }; } if (c) { this.to(F.maeda, c); F.maeda.stay = true; F.maeda.aggro = 18; F.maeda.seekRange = 20; this.maedaStraggle(rt, c); } }
    }
  },
  // 12/05 15:05 UTC クラウド t07（⑥写真 tour_400s.jpg：段8 の本丸の内で本人が一人に見えた。蒲生の先手は五十から四、二番手は尽き、前田勢九は東の塀際）：
  //   本丸に入った所で、麓に控えていた蒲生の後詰が大手道を本丸へ上がって来る（史実も大手は蒲生勢が埋めた）。本物の兵を上限の空きの内だけ足し、
  //   本人とカメラから七十m 外の二の丸の門の外で出して列で登らせる（目の前に湧かせない）。空きが無い・近い時は十秒ごとに三度まで待つ。強さは先手と同じ
  kouzume(rt, tries = 0) {
    const F = rt.flags, me = rt.player?.u;
    if (F.kouzume || F.ending || rt.over || !me || (F.stage || 0) < 6) return;
    let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') live++;
    const room = Math.min(16, realCapOf(rt.def) - live - 24 - (rt.army.pendingSpawn || 0)), at = MOUTH, cm = rt.camera?.position;
    const far = Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 70 && (!cm || Math.hypot(at.x - cm.x, at.z - cm.z) > 70);
    if (room < 8 || !far) { if (tries < 3) rt.after(10, () => this.kouzume(rt, tries + 1)); return; }
    const nS = Math.max(2, Math.round(room / 4));
    const g = F.kouzume = allyGroup(rt, { name: '蒲生の後詰', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: { x: at.x, z: at.z }, facing: Math.atan2(HONF.x - at.x, HONF.z - at.z), width: 6, aggro: 14, noRout: true, fullStrength: true },
      [{ type: 'samurai', n: nS }, { type: 'ashigaru', n: room - nS }]);
    if (!g) return;
    g.tailTol = 18; g.speed = 3.2;
    F.allies.push(g);
    this.march(rt, g, [MOUTH, FRONT, INSIDE, INNER, { x: HONF.x - 3, z: HONF.z + 3 }], 14);
    rt.after(6, () => { if (!F.ending && (F.stage || 0) >= 6) rt.say('蒲生郷成', '麓の後詰が上がって来た！　本丸を固めよ', 3); });
  },
  // 隊の持ち場を移す（歩かず走って寄せる）
  to(g, at) {
    if (!g || g.routed) return;
    g.anchor.x = at.x; g.anchor.z = at.z; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; g.onArrive = null;
  },
  // 道筋に沿って列で進ませる（隊の道筋 order 'path'。狭い喰違の筋では列の幅を詰め、遅れを待つ。塀を突き抜けない）
  walk(g, w, t) {
    if (!g || g.routed) return;
    // 先頭だけでなく後列も同じ折れを通る。寄せ手・門の守りにも道に沿う持ち場を使い、
    // 隊の要が角を曲がった時に後列が塀や搦手の岩へ直進しないようにする。
    g.roadColumn = true; g.followColumnRoad = true;
    g.order = 'path'; g.path = w.route.map((q) => [q.x, q.z]); g.pathIdx = w.i; g.dest = null; g.focus = null;
    g.formation = 'column'; w.t0 = t; w.idxT = t; g.aggro = Math.min(g.aggro ?? 5, 5);   // 道筋の間は脇の櫓の上の射手に構わず進む
    const c = this.centerOf(g) || g.anchor;
    w.lastX = c.x; w.lastZ = c.z; w.lastPathIdx = g.pathIdx;
    g.onArrive = () => { w.done = true; this.to(g, g.anchor); g.formation = 'yari'; g.aggro = w.aggro; };   // 行軍を終え、出た先では斬りかかる
  },
  stepWalk(g, w, t) {
    if (!w || w.done) return;
    // 新しい下知が行軍に優先する。古い到着待ちで戦場へ引き返させない。
    if (!g || g.routed || g.order !== 'path') { w.done = true; return; }
    if (g.path && (g.pathIdx || 0) < g.path.length && t - w.t0 < 45) return;
    // 寄せ手も打って出る手も、道を進み切るまで行軍を続ける。時間だけで坂の途中に止めない。
    // 道筋の配列は終点に着いても残る。通過済みなら、後列の到着待ちだけで戦いを止め続けない。
    if (g && !g.routed && g.order === 'path' && g.path && (g.pathIdx || 0) < g.path.length) {
      const c = this.centerOf(g) || g.anchor, i = g.pathIdx || 0;
      // 実際に前進していれば待ち直し、四十五秒動かなければ列を組み直す。
      // 11/18 21:25 持ち主（POSLOG：芥田の手が門の内 (-53,44) で道の二つ目の角（pathIdx 2）のまま百五十秒、段2が上限の百八十秒まで延びた・四本に二本）：
      //   兵が押し合って中心が一m より揺れ続け、四十五秒の止まり待ちが毎回やり直しになっていた。角を三十秒越えられなければ、揺れていても列を組み直す
      if (i !== w.lastPathIdx) w.idxT = t;
      if (i !== w.lastPathIdx || (Math.hypot(c.x - w.lastX, c.z - w.lastZ) > 1 && t - (w.idxT ?? t) < 30)) {
        w.lastX = c.x; w.lastZ = c.z; w.lastPathIdx = i; w.t0 = t; return;
      }
      w.idxT = t;
      // 虎口で後列が詰まっても、その場を終点にしない。未通過の角を残し、
      // 一列で行軍をやり直す。出撃隊も寄せ手も門の向こうの目標へ進ませる。
      // 道に沿う後列には通過済みの折れも必要。先頭の進みだけを戻し、道を切り詰めない。
      w.route = (g.roadColumn ? g.path : g.path.slice(i)).map(([x, z]) => ({ x, z })); w.i = g.roadColumn ? i : 0;
      g.colW = 1;
      // 古い個人の行き先が残ると、列を組み直しても門口の同じ場所へ押し合い続ける。
      for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut && !u.atk && !u.swing) {
        u.moveTo = null; u._farWant = null; u.aiT = 0;
      }
      this.walk(g, w, t);
      return;
    }
    // 道筋を通過し終えた隊は後列待ちを解く。遅れた兵の中心へ持ち場を戻すと、
    // 出撃隊が坂まで来ず、寄せ手も門の外へ引き返すため、終点の持ち場を保つ。
    w.done = true;
    if (!g || g.routed) return;
    this.to(g, w.route[w.route.length - 1] || g.anchor);
    g.formation = 'yari'; g.aggro = w.aggro;
  },
  // 味方の隊を喰違の筋に沿って進める（いちばん近い所から先へ。塀を突き抜けない）
  march(rt, g, route, aggro) {
    if (!g || g.routed || !route.length) return;
    const F = rt.flags, c = this.centerOf(g);
    if (!c) return;
    let i = 0, best = Infinity;
    // 近い点だけで選ぶと、尾根や門の筋を進んだ隊まで通過済みの点へ戻る。
    // 今いる道の区間を選び、その先の点から行軍を続ける（喰違の角は省かない）。
    for (let k = 1; k < route.length; k++) {
      const a = route[k - 1], b = route[k], dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp(((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const d = Math.hypot(c.x - a.x - dx * t, c.z - a.z - dz * t);
      if (d < best) { best = d; i = t > 0 ? k : k - 1; }
    }
    const w = { route, i, aggro };
    F.walks = (F.walks || []).filter((m) => m.g !== g);
    F.walks.push({ g, w });
    this.walk(g, w, rt.t);
  },
  gateOpen(rt) {
    const G = rt.siegeKit?.kits?.[0]?.gate;
    if (G && G.struct && G.struct.alive && !G.struct.opened) { G.struct.opened = true; G.open && G.open(); }
  },
  // 12/23 22時 クラウド t07：共通の遠くの眠り（real_focus.js の _rfBank）に入った筋書きの組の兵を、上限を見ずにその場で起こす（K1223GAN35）
  wakeBank(rt, g, max = Infinity) {
    const B = g?._rfBank; if (!B || !B.n || !rt.army?.queueSpawn) return;
    let room = max - g.units.filter((u) => u.alive && !u.gone).length;   // 12/24 K1223GAN36：書いた人数より多くは起こさない（本丸が二十五に三十二まで膨らんだ）
    const list = []; for (const [, v] of B.m) if (v.n > 0 && room > 0) { const n = Math.min(v.n, room); room -= n; list.push({ type: v.type, n, o: { ...v.o } }); }
    B.m.clear(); B.n = 0; g._rfBank = null; g._wkSlept = false; g._rfAwake = rt.t + 120;
    if (list.length) { g.capKeep = list.reduce((a, e) => a + e.n, 0); rt.army.queueSpawn(g, list); }   // 上限の外で出す（共通の capKeep）
  },
  // 出撃中の坂を射界に収める櫓は味方を巻き込むため撃たない。
  // 隊の名や負傷者を除いた中心でなく、射手本人の持ち場で判定する。
  holdSallyFire(rt) {
    const meet = rt.flags.meet || GATE;   // 門の段からの再開では、迎撃地点がまだ戻っていない場合もある。
    for (const g of rt.army.groups) {
      if (g.team !== 1) continue;
      for (const u of g.units) {
        if (!u.alive || (!u.perch && !g.interiorHold)) continue;
        if (Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 20 ||
            u.perch && Math.hypot(u.pos.x - meet.x, u.pos.z - meet.z) < 70) {
          g.fire = false;
          break;
        }
      }
    }
  },
  // 門の脇の岩肌へ梯子を掛ける（門が閉まった時。見た目の梯子。塀の上の守り手を引き付ける）
  ladders(rt) {
    const F = rt.flags, W = rt.world;
    if (F.laddersUp) return;
    F.laddersUp = true;
    for (const L of LAD) {
      try {
        const fy = W.heightAt(L.foot.x, L.foot.z), ty = Math.max(fy + 3.2, W.heightAt(L.top.x, L.top.z) + 2.4);
        const m = hashigo({ x: L.foot.x, y: fy, z: L.foot.z }, { x: L.top.x, y: ty, z: L.top.z });
        if (m) { rt.scene.add(m); (F.ladMeshes || (F.ladMeshes = [])).push(m); }
      } catch (e) { console.warn(e); }
    }
    sfx('wood', 0.7);
  },
  // 門が破れたら、門の脇の塀も押し倒して寄せ手をなだれ込ませる（喰違の細い筋に味方が詰まらない）
  breach(rt) {
    const K = rt.siegeKit?.kits?.[0];
    // 11/18 持ち主 ⑥（段4の写真）：掛けた梯子が、押し倒した塀の跡に宙へ立ったまま残り、門の筋で画面の左三分の一を覆った。塀と一緒に倒す
    for (const m of rt.flags.ladMeshes || []) m.visible = false;
    for (const w of K?.walls || []) {
      const mx = (w.seg[0] + w.seg[2]) / 2, mz = (w.seg[1] + w.seg[3]) / 2;
      if (w.alive && Math.hypot(mx - GATE.x, mz - GATE.z) < 13) { w.hp = 0; w.alive = false; if (w.mesh) w.mesh.visible = false; }
    }
  },
  // 12/05 13:25 UTC クラウド t07（POSLOG 描かず act bot --mobile：⑧ で前田利勝（馬上）が本丸の東の外 (20,-13)＝搦手の口の脇の巨岩 (17.9,-13.4) の陰から、
  //   本丸の内の持ち場 (-4,-6) へ岩越しにまっすぐ向かい三十秒ほど動かず「持ち場へ歩けず」）：塀の外（十五m より外）に残った前田勢は、
  //   搦手道（口の外 (26,-26) → 国見岩の南 → 口 (10.6,-10.6)）を通ってから持ち場へ入る（隊の持ち場は変えず、外に残った者の足だけ。共通の兵の woundOut と同じ一人ずつの行き先）
  maedaStraggle(rt, c) {
    const F = rt.flags, g = F.maeda;
    if (!g || g.routed) return;
    // 国見岩（15,-19）の北の脇は巨岩で狭く口へまっすぐ抜けられないので、搦手道（KARA_HON）と同じく岩の南を回る
    const way = [KARA_IN, KARA_HON[2], KARA_HON[3], KARA_HON[4], KARA_HON[5], { x: c.x, z: c.z }];
    // 12/24 06時 クラウド t07（act bot --mobile 0411 ★：段7・8 で前田勢の一人が本丸の南の外 (0,26)〜(1,34) で『持ち場へ歩けず』＝搦手の筋の一番近い点へ向かい南の塀に当たっていた）：
    //   南の外（z>12・-22<x<14）の者は大手の口（(-17.8,17.8)→口→口の前）から入る。描かずの当てで (0,26)・(1,34) から五秒で口の外、口から持ち場まで九秒。?k1224gan42=0 で前
    const wayS = K1224GAN42_OFF ? null : [{ x: -17.8, z: 17.8 }, HON_ENTRY, HONF, { x: c.x, z: c.z }];
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.woundOut || Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 15.5) continue;
      if (u.officerHold) continue;
      // 12/24 07時 同（act bot 0640 POSLOG：二の丸の側 (-34,23)・(-33,64) の者も搦手の点 (10.6,-10.6) へ本丸越しに向けられていた）：南の外は西の端まで五十m 内なら大手の口から（(-34,23)(-40,25) から七〜九秒で口の外）。五十m より遠い者（二の丸の下の坂を上る者）は回さず隊の歩みのまま（(-33,64) から (-30,30) へは二の丸の塀に当たる）
      if (wayS && u.pos.z > 12 && u.pos.x < 14) { if (Math.hypot(u.pos.x, u.pos.z) < 50) u._gkWay = { k: 0, way: wayS, t0: rt.t, hold: { to: null } }; continue; }
      let k = 0, bd = Infinity;
      if (!(u.pos.z > -19 && u.pos.x > 9)) for (let i = 0; i < way.length - 1; i++) { const d = Math.hypot(u.pos.x - way[i].x, u.pos.z - way[i].z); if (d < bd) { bd = d; k = i; } }   // 岩の北の脇にいる者は搦手の口の外から回る
      u._gkWay = { k, way, t0: rt.t, hold: { to: null } };
    }
    F.maedaWay = true;
  },
  // 外に残った前田勢を一人ずつ搦手の口へ回す（一秒ごと・毎コマ new しない）。足は筋書きの行き先（u.officerHold・officer.js：熊井と同じ手）で握る
  stepMaedaWay(rt) {
    const F = rt.flags, g = F.maeda;
    if (!F.maedaWay || !g) return;
    if (rt.t < (F._mwT || 0)) return;
    F._mwT = rt.t + 1;
    let left = 0;
    for (const u of g.units) {
      const w = u._gkWay;
      if (!w) continue;
      const off = () => { if (u.officerHold === w.hold) u.officerHold = null; u._gkWay = null; };
      if (!u.alive || u.fleeing || u.woundOut || g.routed || F.ending || rt.t - w.t0 > 90) { off(); continue; }
      const q = w.way[w.k];
      if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < (w.k === w.way.length - 1 ? 3 : 2.5) && ++w.k >= w.way.length) { off(); continue; }
      w.hold.to = w.way[w.k];
      if (u.officerHold !== w.hold && !u.officerHold) u.officerHold = w.hold;
      left++;
    }
    if (!left) F.maedaWay = false;
  },
  // 12/23 21時 クラウド t07（act bot --mobile 描かず 2102 の2遊び目 596秒 ★『行き先があるのに20秒動かない兵』：矢倉の下の秋月勢の侍が
  //   本丸の東の袋 (26,2)〔縁の巨岩の間〕で、行き先 (-21,24)〔本人の所〕へ岩に塞がれ速さ0のまま）：二秒ごとに、段6 より後の城兵で袋の内にいて
  //   四秒で四十cm も進まず行き先が十二m より遠い者を、本人と同じ抜け道（eastWay：袋の北の外か搦手の口）→小屋の北→本丸の内→大手の口で回す
  //   （足は筋書きの行き先 u.officerHold で握る・三十秒で放す・兵の数と強さは同じ・?k1223gan34=0 で前）
  stepEnemyBag(rt) {
    const F = rt.flags;
    if (K1223GAN34_OFF || !(F.stage >= 6) || rt.t < (F._ebT || 0)) return;
    F._ebT = rt.t + 2;
    const M = F._ebM || (F._ebM = new Map());   // 兵ごとの覚え（兵の形に字を足さない）
    const LS = [F.ya, F.koya, F.zan];
    for (let li = 0; li < 3; li++) {
      const L = LS[li];
      if (L) for (const g of L) if (g && g.units) for (const u of g.units) {
        const m = M.get(u), w = m && m.way ? m : null;
        if (w) {
          const off = () => { if (u.officerHold === w.hold) u.officerHold = null; M.delete(u); };
          // 12/24 02時 クラウド t07（act bot --mobile 0222 の2遊び目 709秒 ★『すぐそばの敵が6秒なにもしない』：矢倉の下の秋月勢の弓が本人の三m で、
          //   抜け道の行き先〔二十四m 先〕へ握られたまま脇差を抜かなかった）：本人が五m 内に来たら握りを放し、その場で斬り合わせる（?k1224gan39=0 で前）
          const pu = rt.player.u, near = !K1224GAN39_OFF && pu && pu.alive && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 5;
          if (!u.alive || u.fleeing || u.woundOut || g.routed || rt.t - w.t0 > 30 || near) { off(); continue; }
          const q = w.way[w.k];
          if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 2.5 && ++w.k >= w.way.length) { off(); continue; }
          w.hold.to = w.way[w.k];
          if (!u.officerHold) u.officerHold = w.hold;
          continue;
        }
        if (!u.alive || u.fleeing || u.woundOut || u.officerHold) { if (m) M.delete(u); continue; }
        const p = u.pos, r = Math.hypot(p.x, p.z);
        if (!(r > 16.5 && r < 34 && p.x > Math.abs(p.z) && p.x < 32)) { if (m) M.delete(u); continue; }
        const lp = m;
        if (!lp || Math.hypot(p.x - lp.x, p.z - lp.z) > 0.4) { M.set(u, { x: p.x, z: p.z, t: rt.t }); continue; }
        if (rt.t - lp.t < 4) continue;
        if (!K1224GAN39_OFF && rt.player.u && Math.hypot(p.x - rt.player.u.pos.x, p.z - rt.player.u.pos.z) < 5) continue;
        const want = g.anchor || (rt.player.u && rt.player.u.pos);
        if (!want || Math.hypot(want.x - p.x, want.z - p.z) < 12) continue;
        const first = eastWay(p, HON, r) || EAST_OUT;
        const way = (first === KU_IN[0] ? [] : [first]).concat(Math.hypot(want.x, want.z) < 14.5 ? [KU_IN[0], KU_COR, KU_IN[1]] : [KU_IN[0], KU_COR, KU_IN[1], HONF, HON_ENTRY], [{ x: want.x, z: want.z }]);
        const nw = { k: 0, way, t0: rt.t, hold: { to: way[0] } };
        M.set(u, nw);
        u.officerHold = nw.hold;
      }
    }
  },
  centerOf(g) {
    let x = 0, z = 0, n = 0;
    for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut) { x += u.pos.x; z += u.pos.z; n++; }
    return n ? { x: x / n, z: z / n } : null;
  },
  // 12/05 12:05 UTC クラウド t07（act bot --mobile 描かず 2戦とも「持ち場へ歩けず」前田勢＝段8 で本丸の内 (13,-4) と東の塀の外 (27,-6) に分かれた隊の
  //   真ん中 (22,-1) が本丸の東の塀の上になり、内の者も外の者も塀越しの持ち場へ押し続け百五十秒立った）：隊が塀で割れた時は、一番人の多い塊（八m の輪）の真ん中を持ち場にする
  clusterCenterOf(g) {
    const al = g.units.filter((u) => u.alive && !u.fleeing && !u.woundOut);
    if (!al.length) return null;
    let best = null, bn = -1;
    for (const a of al) { let n = 0; for (const b of al) if (Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 8) n++; if (n > bn) { bn = n; best = a; } }
    let x = 0, z = 0, n = 0;
    for (const b of al) if (Math.hypot(best.pos.x - b.pos.x, best.pos.z - b.pos.z) < 8) { x += b.pos.x; z += b.pos.z; n++; }
    return { x: x / n, z: z / n };
  },
  fighting(g, at, r) {
    let n = 0;
    for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && (!at || Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < r)) n++;
    return n;
  },
  gateStruct(rt) { return rt.siegeKit?.kits?.[0]?.gate?.struct || null; },

  // 段を果たした瞬間に攻撃を捨てる。隊の更新待ちで、退く敵の
  // 狙いや振りかぶりが残り、追う本人を背から打つことを防ぐ。
  fleeIntoCastle(rt, g, x, z) {
    g.fire = false; g.noRout = false; g.routed = true; g.order = 'flee';
    g.fleeSet = true; g.fleeDir = { x, z }; g.morale = 0;
    g.focus = null; g.path = null; g.dest = null;
    for (const u of g.units) if (u.alive) {
      u.target = null; u.atk = null; u.swing = null; u.bind = null;
      u.charging = false; u.routIn = 0;
    }
    rt.army.routStep(g, 0);
  },
  retreatKido(rt) {
    for (const q of rt.flags.slope) if (!q.routed) {
      const c = this.centerOf(q) || KIDO, dx = INNER.x - c.x, dz = INNER.z - c.z, dl = Math.hypot(dx, dz) || 1;
      this.fleeIntoCastle(rt, q, dx / dl, dz / dl);
    }
  },

  update(rt, dt) {
    const F = rt.flags;
    gkMemTrim(rt, dt);   // K564 携帯の本物の兵を上限の内へ
    gkBowNear(rt, dt);   // K1224GAN47 本人の三m半の射手は坂の高さの差があっても脇差を抜く
    // 12/24 15時 クラウド t07（act bot 1506 の2遊び目：勝った後の続きの段 815〜835秒に前田勢が本丸の内 (-4,-11) で『持ち場で待つ』二回）：続きの段の間も逆寄せと同じ輪の広げ（K1224GAN50・?k1224gan50=0 で前）
    if (F.k652m === 'on' && !K1224GAN50_OFF) gkWaveHold(rt, dt);
    gkWoundRest(rt, dt);   // K1224GAN52 手負いだけになった寄せ手の組は、その場で控える
    // 12/19 06時 クラウド t07（act bot --mobile 0556 の★「自分が遠景の大軍の中に立っている」1秒・brief：共通の後詰の群れ（spawn_hide.js edgeSpot）の味方の側が
    //   戦場の端 (-252,201) に置かれ、端の外から歩き出す本人 (-269,187) と行軍の列の頭を覆った）：本人から四十m 内なら、群れと後詰の出所を本陣の手前 (-250,224) へ寄せる
    //   （群れの数・後詰の数は同じ・?k1219gan4=0 で前）
    if (!F._gkEdge && rt._edgeHost && !/[?&]k1219gan4=0\b/.test(typeof location !== 'undefined' ? location.search : '')) {
      F._gkEdge = true;
      const h = rt._edgeHost[rt.player.u.team], p = rt.player.u.pos;
      if (h && Math.hypot(h.x - p.x, h.z - p.z) < 40) { h.x = -250; h.z = 224; try { h.light?.moveTo?.(h.x, h.z, 0.1); } catch (e) { /* 飾り */ } }
    }
    // 12/23 11時 クラウド t07（物差し⑥ 07:45・09:18 の①：門の前で攻城の狭間の白煙〔siege_kit smokeBatch・一粒七m半〕がカメラの目の前に来ると画の全部が灰白に塞がる）：
    //   この戦の白煙の束の材だけ、カメラから九m 内の粒を近いほど薄める（粒の数・寿命・撃ち方・描く回数は同じ・共通の部品は触らない・?k1223smk=0 で前）
    if (!F._gkSmk && rt.siegeKit && !/[?&]k1223smk=0\b/.test(typeof location !== 'undefined' ? location.search : '')) {
      F._gkSmk = true;
      rt.scene?.traverse?.((o) => {
        const m = o.material;
        if (!m || !m.isShaderMaterial || typeof m.vertexShader !== 'string' || !m.vertexShader.includes('attribute vec3 iS;') || m.vertexShader.includes('smoothstep(1.5,9.0')) return;
        if (!m.vertexShader.includes('vA=iS.y;')) return;
        m.vertexShader = m.vertexShader.replace('vA=iS.y;', 'vA=iS.y*smoothstep(1.5,9.0,-mvPosition.z);'); m.needsUpdate = true;
      });
    }
    { const P = rt.player; if (!F._k471Off && P?.mounted && (Math.hypot(P.u.pos.x - GATE.x, P.u.pos.z - GATE.z) < 45 || (F.stage || 0) >= 2)) { F._k471Off = true; P.mountT = 0; P.toggleMount(true); P.autoMountAt = Infinity; } }
    // 再開で段が戻った時も、坂・迎撃・門の前に筋書き外の乱戦兵を足さない。
    CALM = (F.stage || 0) < 4;
    // 打って出た芥田の手の侍は本人一人へ集まり、八秒で百から零にした（11/11 act 150 秒）。二秒おきに、近い味方の足軽も的にして半分は散らす（刃は弱めない）。
    if (F.stage === 2 && F.sally && !F.sally.routed && !(F.spreadAt > rt.t) && rt.player.u.alive) {
      F.spreadAt = rt.t + 0.5;
      const pp = rt.player.u.pos, near = [];
      for (const q of rt.army.units) if (q.team === 0 && q.alive && !q.isPlayer && !q.fleeing && !q.gone && !q.isStruct && Math.hypot(q.pos.x - pp.x, q.pos.z - pp.z) < 25) near.push(q);
      // 11/18 cloud-08：くじの半分では侍が本人へ戻り続け、四秒おきに一太刀27で倒れた（act bot 162秒）。本人に掛かれるのは芥田と、近い侍二人・足軽二人まで。残りは近い寄せ手へ
      const pu = rt.player.u, keep = { samurai: 2, ashigaru: 2 };
      const cand = F.sally.units.filter((su) => su.alive && !su.fleeing && !su.woundOut && su.type !== 'busho' && Math.hypot(su.pos.x - pp.x, su.pos.z - pp.z) <= 30)
        .sort((a, b) => Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) - Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z));
      if (near.length) for (const su of cand) {
        const onPlayer = su.target === pu || su.atk?.target === pu || su.swing?.target === pu;
        if (keep[su.type] > 0 && onPlayer) { keep[su.type]--; continue; }
        if (!onPlayer) continue;
        let mate = null, md = 25;
        for (const q of near) {
          if (Math.abs(q.pos.y - su.pos.y) > 3) continue;
          const d = Math.hypot(q.pos.x - su.pos.x, q.pos.z - su.pos.z);
          if (d < md && !rt.army.wallBetween(su.pos, -1, q.pos)) { mate = q; md = d; }
        }
        if (!mate) continue;
        if (su.atk?.target === pu) su.atk = null;
        if (su.swing?.target === pu) su.swing = null;
        su.target = mate; su.aiT = 0;
      }
    }
    // 11/18 cloud-08（司令塔①・高遠の形）：中学生 bot が坂・二の丸で刃に囲まれ倒れた。命が四割五分を切ったら、三十歩の内の味方（弓・鉄砲を除く）を六人まで、
    //   本人と一番近い打ち手の間（本人から二歩・敵の側）へ割り込ませ、その打ち手を味方へ向ける（受ける傷の値と敵の数は変えない）
    { const me = rt.player.u;
      if (me.alive && (me.hp < me.maxHp * 0.45 || me.mobbed) && (F.gkGuardT = (F.gkGuardT || 0) - dt) <= 0) {   // 11/19 cloud-08：坂で足軽に囲まれた（命は満ちていても）時も割り込む（アクション好き 306秒の倒れ・敵の数と傷は変えない）
        F.gkGuardT = 2;
        let foe = null, fd = me.hp < me.maxHp * 0.45 ? 30 : 9;   // 11/19 cloud-08：命が少ない時は二十歩先から打つ足軽・矢玉の主へも割り込む（中学生 246秒の倒れ・距17〜28）
        for (const o of rt.army.units) {
          if (!o?.alive || !o.pos || o.team === me.team || o.isStruct || o.fleeing || o.woundOut || o.civ || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
          if (!(o.target === me || o.atk?.target === me || o.swing?.target === me)) continue;
          const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
          if (d < fd) { fd = d; foe = o; }
        }
        if (foe) {
          const k = 2 / Math.max(fd, 0.5), gx = me.pos.x + (foe.pos.x - me.pos.x) * k, gz = me.pos.z + (foe.pos.z - me.pos.z) * k;
          let sent = 0, first = null;
          for (const o of rt.army.units) {
            if (sent >= 6) break;
            if (!o?.alive || !o.pos || o.team !== me.team || o === me || o.isStruct || o.fleeing || o.woundOut || o.civ || o.type === 'gun' || o.type === 'bow') continue;
            const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
            if (d > 30 || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
            o.moveTo = { x: gx + (Math.random() - 0.5) * 2, z: gz + (Math.random() - 0.5) * 2 }; o.target = foe; o.aiT = Math.min(o.aiT || 0, 0.3); sent++;
            if (!first) first = o;
          }
          if (first && sent >= 2 && foe.target === me) { foe.target = first; foe.aiT = 0; }
          F.gkCover = first ? { u: first, until: rt.t + 4 } : null;
        }
      }
    }
    // 行軍・退却・本陣の待機では考え直しを待たず、討たれた相手への狙いを外す（全戦の通しで三秒以上残った）。
    // K738（12/01 Mac）：毎コマの全兵の巡りは番号で読む（for…of の巡りの入れ物を毎コマ作らない・同じ順）
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) { const u = US[ui]; if (!u.alive) continue;
      // 討死の知らせで target が先に消えても、別に残った攻撃・注視を拾う。
      if (u.target && !u.target.alive) { u.target = null; u.aiT = 0; }
      if (u.atk?.target && !u.atk.target.alive) { u.atk = null; u.aiT = 0; }
      if (u.swing?.target && !u.swing.target.alive) { u.swing = null; u.aiT = 0; }
      if (u.watch && !u.watch.alive) { u.watch = null; u.aiT = 0; }
    }
    // 掛矢で壊した門や、退いて消えた兵は onKill を通らない。本人の狙いも毎コマ外す。
    const player = rt.player;
    if (player.lock && !player.lock.alive) { player.lock = null; player.wheelAcc = 0; }
    if (player.aimed && !player.aimed.alive) { player.aimed = null; player.aimT = 0; }
    { const W = F.walks; if (W) for (let wi = 0; wi < W.length; wi++) this.stepWalk(W[wi].g, W[wi].w, rt.t); }
    this.stepMaedaWay(rt);
    this.stepEnemyBag(rt);
    // 12/19 19時 クラウド t07（act bot --mobile 描かず 1856 の 466秒 ★『行き先があるのに20秒動かない兵』：段7 で前田勢の足軽が本丸の東の塀の外 (21,3) から
    //   持ち場 (36,2) へ岩に塞がれ動かず。外に残った者を搦手の口から回す maedaStraggle は段8 の入りだけだった）：段6・7 も十秒ごとに、塀の外で敵と組んでいない者を回す。?k1219gan16=0 で前
    if (!K1219GAN16_OFF && (F.stage === 6 || F.stage === 7 || (F.stage === 8 && !K1224GAN42_OFF)) && !F.maedaWay && !F.ending && rt.t > (F._mw67T || 0) && F.maeda && !F.maeda.routed) {
      F._mw67T = rt.t + 10;
      if (F.maeda.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.target && !u.officerHold && Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) > 16.5)) {
        let c = this.clusterCenterOf(F.maeda); const cr = c ? Math.hypot(c.x - HON.x, c.z - HON.z) : 0;
        if (c && cr > 9) c = { x: HON.x + (c.x - HON.x) * 9 / cr, z: HON.z + (c.z - HON.z) * 9 / cr };
        if (c && Math.hypot(c.x - 6, c.z + 6) < 5.5) c = { x: -4, z: -8 };
        if (c) this.maedaStraggle(rt, c);
      }
    }
    // 11/18 02:20 毎時の持ち主（act bot 3回に2回、本丸の段で本丸の守りに四方から寄られ 侍の一太刀29 が四秒おきに続き十五秒で倒れた）：
    //   城の内の段で命が六割を切って囲まれた時は、本人を狙う城兵のうち近い二人だけを残し、ほかは八歩内の味方と組み合わせる（高遠と同じ。受ける傷の倍率は変えない）
    // 11/18 02:20 同（act bot：二の丸が落ちた後、深手で坂を退いた本人を門の守りの足軽が坂の下まで七十歩追い、背から二突きで倒した）：
    //   城の内の段では、城兵は門の外二十歩より先の本人を追わない（持ち場の城へ戻る）。坂の途中で息を戻す間を残す
    if ((F.stage || 0) >= 4 && player.u.alive && !wantInside(player.u.pos) && Math.hypot(player.u.pos.x - GATE.x, player.u.pos.z - GATE.z) > 20 && !(F.chaseFixAt > rt.t)) {
      F.chaseFixAt = rt.t + 0.5;
      const me = player.u;
      for (const o of rt.army.units) {
        if (!o.alive || o.team === me.team || o.isStruct || o.group === F.sally || F.slope?.includes(o.group)) continue;
        if (!(o.target === me || o.atk?.target === me || o.swing?.target === me) || wantInside(o.pos)) continue;
        o.target = null; o.atk = null; o.swing = null; o.aiT = 0.3;
      }
    }
    // 11/28 07:20 クラウド t07（K582・act bot --mobile 173秒 倒れ：段3 門の攻めの間に二の丸の城兵が門の外 (-65,42) まで出て、本人へ侍29を四つ重ねた）：
    //   門が破れる段4より前は、二の丸の城兵は二の丸を守る手で門の外の寄せ手を追わない（門で受けるのは門の守りと打って出た手）。城の外の本人を狙ったら持ち場へ戻す
    if ((F.stage || 0) < 4 && !(F.ninoHoldAt > rt.t)) {
      F.ninoHoldAt = rt.t + 0.5;
      const me = player.u;
      for (const o of rt.army.units) {
        if (!o.alive || o.team === me.team || o.isStruct || !/^二の丸の城兵/.test(o.group?.name || '')) continue;
        // 門際で既に組み合った敵は狙いを消し続けず、その場で戦う。
        if (me.alive && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 3 && !rt.army.wallBetween(o.pos, -1, me.pos)) continue;
        if (wantInside(o.pos) && (!o.target?.pos || wantInside(o.target.pos)) &&
            (!o.atk?.target?.pos || wantInside(o.atk.target.pos)) && (!o.swing?.target?.pos || wantInside(o.swing.target.pos))) continue;
        const an = /二の丸の城兵 二/.test(o.group.name) ? { x: -10, z: 50 } : { x: -40, z: 30 };
        o.target = null; o.atk = null; o.swing = null; o.aiT = 2; o.moveTo = { x: an.x + (Math.random() - 0.5) * 6, z: an.z + (Math.random() - 0.5) * 6 };
      }
    }
    // 11/18 21:20 持ち主（act bot 321秒 倒れ）：段5に入って二十秒で本人だけ本丸の内 (-5,3) へ着き、味方の列が門から上がる前に本丸の守りの侍と足軽に代わる代わる突かれ倒れた（命の六割を切る前から二人三人）。
    //   城の内の段で二十m 内に味方の刃が無い間は、本人に掛かる城兵（名の無い刃）を近い一人に絞り、ほかは持ち場へ退かせる（城兵は持ち場を守り、ひとりの寄せ手を囲みに出ない。受ける傷の値は変えない）
    // 11/21 08:30 持ち主 K582（act bot 218秒 倒れ）：noEngage と前線へ送らない、の後も「東の尾根の塀の守り 一」が持ち場 (80,30) から本丸の口 (-10,14) まで来て、
    //   本人へ一太刀38を三つ重ねた（傷115）。尾根の塀の守り（_neHold）は持ち場から二十八m より外へ出たら、狙いを外して持ち場へ戻す（尾根の塀を守る手）
    if (!(F.neLeashAt > rt.t)) {
      F.neLeashAt = rt.t + 1;
      for (const g of rt.army.groups) {
        const r = g._fjR; if (!r || g.team === player.u.team) continue;
        // 同じ回の act bot（190・192秒 倒れ）：11/20 に足した布陣の塊（芥田の坂の守り・二の丸の城兵・尾根の塀の守り）は倍が無く、足軽の一突きが三十二のまま本人に入った。
        //   筋書きの組（坂の木戸・門の守り・本丸の守りが四〜六割）に揃え、本人への打ち込みを五割五分に
        if (g.dmgMultPlayer == null) g.dmgMultPlayer = 0.55;
        // 12/12 14時 クラウド t07（act bot --mobile 1405 の2遊び目 248秒 段4 倒れ：二の丸で布陣の塊『二の丸の城兵 一 二』の侍が一m から一太刀二十一を三秒ごと・命100→0 を十三秒）：
        //   門が破れた後（段4〜）の二の丸の布陣の塊は、曲輪の城兵（六割×七割半）と同じ重さに揃える（兵の数・味方への打ち込みは同じ・?k1212gan19=0 で前）
        if ((F.stage || 0) >= 4 && g.dmgMultPlayer === 0.55 && /^二の丸の城兵 /.test(g.name) && !K1212GAN19_OFF) g.dmgMultPlayer = 0.45;
        // 11/21 09:20 持ち主 K582（act bot 258秒 倒れ・段5で本丸の口 (-12,14) を東西の尾根の塀の守りが侍21を四つ重ねた）：
        //   共通の布陣の動き（fujin_place の寄せ・立て直し）が _fjR の x・z を本人の近くへ書き換え、二十八m の綱が新しい持ち場に効いていた。
        //   尾根の塀の守りは名で見分け、布陣図の持ち場（東 80,30・西 -90,-30）を動かない綱の元にする
        const home = /^東の尾根の塀の守り/.test(g.name) ? NE_HOME.e : /^西の尾根の塀の守り/.test(g.name) ? NE_HOME.w : r._neHold ? r : null;
        if (!home) continue;
        let out = 0;
        for (const o of g.units) {
          if (!o.alive || o.fleeing || Math.hypot(o.pos.x - home.x, o.pos.z - home.z) < 28) continue;
          out++; o.target = null; o.atk = null; o.swing = null; o.aiT = 2; o.moveTo = { x: home.x + (Math.random() - 0.5) * 8, z: home.z + (Math.random() - 0.5) * 8 };
        }
        if (out && home !== r) { g.order = 'hold'; g.stay = true; g.anchor = { x: home.x, z: home.z }; g.dest = null; g.path = null; g.onArrive = null; g._fjR = { ...r, x: home.x, z: home.z }; }
      }
      // 12/12 07時 クラウド t07（act bot --mobile 0721 の136秒：段1 の『芥田悪六兵衛の坂の守り 一』十四人（鉄砲八・足軽六）が号令 attack のまま
      //   二の丸の塀の筋 (-65,47) で塀の外の寄せ手へ寄ろうとして塀に押し戻され、二十八組が一点に重なって止まった）：
      //   段3 までに門の塀の筋（門から二十六m 内）で城方の布陣の塊が四人以上重なったら、塀の八m 内の持ち場へ退かせて散らす（兵の数・強さは同じ）。?k1212gan5=0 で前
      if (!K1212GAN5_OFF && (F.stage || 0) <= 3) for (const g of rt.army.groups) {
        if (!g._fjR || g.team === player.u.team || g.routed || !g.count) continue;
        const al = g.units.filter((o) => o.alive && !o.fleeing && !o.downed && !o.perch);
        let st = 0; for (const o of al) if (al.some((v) => v !== o && Math.abs(v.pos.x - o.pos.x) < 0.5 && Math.abs(v.pos.z - o.pos.z) < 0.5)) st++;
        if (st < 4) continue;
        const c = this.centerOf(g); if (!c || !gateZone(c.x, c.z)) continue;
        const [a, b] = gl(c.x, c.z), q = pt(clamp(a, -14, 14), Math.min(b, -8));
        g.order = 'hold'; g.stay = true; g.anchor = { x: q.x, z: q.z }; g.dest = null; g.path = null; g.onArrive = null;
        for (const o of al) { o.target = null; o.atk = null; o.swing = null; o.aiT = 2; o.moveTo = { x: q.x + (Math.random() - 0.5) * 10, z: q.z + (Math.random() - 0.5) * 10 }; }
      }
      // 12/12 22時 クラウド t07（act bot --mobile 2201 の416秒：段4 の後に本丸へ退いた『二の丸の城兵 一 一』九人が号令 attack のまま本丸の北 (6,-16) の塀の外で
      //   行き先十八m を目指して塀に押し戻され、一点に重なって止まった）：段4 からは本丸の周り（四十m 内）で城方の布陣の塊が四人以上重なったら、
      //   その場を持ち場にして六m の内へ散らす（兵の数・強さ・寄せ手が来た時の斬りかかりは同じ。?k1212gan30=0 で前）
      // 12/19 14時 クラウド t07（act bot --mobile 1359 の376秒 ★★『二の丸の城兵 一 二』十一人が本丸の東の内 (15,-1) で号令 attack のまま重なり八組・二十秒止まる）：
      //   この見張りは一秒ごとの塊（neLeashAt）の中なのに、コマの dt を足して一・五秒を待っていた＝一秒に dt 一つ分しか貯まらず、約三十秒に一度しか効いていなかった。
      //   塊の一回を一秒と数え、二秒ごとに見る（散らし方・兵の数・強さは同じ。?k1219gan10=0 で前）
      // 12/19 15時 クラウド t07（act bot --mobile 1532 の1遊び目 246秒 ★★『二の丸の城兵 一 二』十四人が段3 のうちに本丸の西 (-11,8) へ退いて着き（行き先二m・号令 move）、
      //   九組重なったまま二十秒止まった＝散らしは段4 からだった）：段3 も、行き先に着いた（行き先が四m 内か無い）塊だけ同じく散らす（?k1219gan12=0 で前）
      if (!K1212GAN30_OFF && ((F.stage || 0) >= 4 || ((F.stage || 0) === 3 && !K1219GAN12_OFF)) && ((F._gan30T = (F._gan30T || 0) + (K1219GAN10_OFF ? dt : 1)) > 1.5)) { F._gan30T = 0; for (const g of rt.army.groups) {
        if (!g._fjR || g.team === player.u.team || g.routed || !g.count) continue;
        const al = g.units.filter((o) => o.alive && !o.fleeing && !o.downed && !o.perch);
        let st = 0; for (const o of al) if (al.some((v) => v !== o && Math.abs(v.pos.x - o.pos.x) < 0.5 && Math.abs(v.pos.z - o.pos.z) < 0.5)) st++;
        if (st < 4) continue;
        const c = this.centerOf(g); if (!c || Math.hypot(c.x - HON.x, c.z - HON.z) > 40) continue;
        if ((F.stage || 0) === 3 && g.dest && Math.hypot(g.dest.x - c.x, g.dest.z - c.z) > 4) continue;
        g.order = 'hold'; g.stay = true; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g._t07Held = true;
        for (const o of al) { o.target = null; o.atk = null; o.swing = null; o.aiT = 2; const t = Math.random() * Math.PI * 2, r = 2 + Math.random() * 4; o.moveTo = { x: c.x + Math.cos(t) * r, z: c.z + Math.sin(t) * r }; }
      } }
      // 11/28 16:10 クラウド t07（act bot --mobile 516秒 assault：布陣の味方の塊『東の尾根』8人が尾根の押し合いを離れ、本丸の東の塀の外 (27,13) で
      //   塀越しの城兵を狙ったまま一点に重なって止まった・号令 attack）：東西の尾根の味方の塊は尾根の押し合い（tahoumen.js）の手。
      //   押し合いの所から三十m より外へ出た者は狙いを外して押し合いの所へ戻す（兵の数・強さは変えない）
      for (const g of rt.army.groups) {
        if (!g._fjR || g.team !== player.u.team || g.routed || !g.count) continue;
        const home = /^東の尾根/.test(g.name || '') ? ALLY_RIDGE.e : /^西の尾根/.test(g.name || '') ? ALLY_RIDGE.w : null;
        if (!home) continue;
        //   城の内へ入って戦う者（考えを間引かれていない・重なっていない）はそのまま。綱を掛けるのは、本人から遠く考えを間引かれ、同じ組の者と半歩内に重なった者だけ
        const al = g.units.filter((o) => o.alive && !o.fleeing && !o.downed);
        // 12/05 16:30 UTC クラウド t07（止まりの測り k302 描かず 2戦：続きの段（k652m）の756〜833秒、「東の尾根の羽柴勢 二」41人が本丸の東の内 (23,6) で
        //   構えの綱（_t07keep・届き二十六m）のまま、四十m 先の残る城兵と戦わず八十秒立った）：落城の後の続きの段では尾根の綱を解き、残る敵へ寄せる（兵の数・強さは同じ。anchor は空にしない＝army_signals.js が読む）
        // 12/24 18時半 クラウド t07（act bot --mobile 描かず 1833 の1遊び目：段8 の入り 582秒から終わりの後 900秒まで『東の尾根の羽柴勢 一』の残り一〜二人が
        //   本丸の内 (-8,-5)・(-13,3) で構えの綱（_t07keep）のまま『持ち場で待つ』『着いて待つ』＝本丸を取った後も尾根の綱で本丸の内に縛られ、二十五m 内の敵へ出なかった）：
        //   段8 からは、本丸の三十m 内に残った八人以下の尾根の塊も続きの段と同じに綱を解き、残る敵へ寄せる（数・強さは同じ・K1224GAN54・?k1224gan54=0 で前）
        let gan54 = false;
        if (!K1224GAN54_OFF && (F.stage || 0) >= 8 && !g._t07free && al.length && al.length <= 8) {
          let x = 0, z = 0; for (const o of al) { x += o.pos.x; z += o.pos.z; }
          gan54 = Math.hypot(x / al.length - HON.x, z / al.length - HON.z) < 30;
        }
        if (F.k652m === 'on' || gan54 || g._t07free) {
          if (!g._t07free) {
            g._t07free = true;
            for (const o of al) { o._t07keep = null; o._t07st = null; if (!o.isPlayer) { o.moveTo = null; o._farWant = null; } }
            const c = this.centerOf(g); g.order = 'attack'; g.stay = false; if (c) g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.aggro = 90; g.seekRange = 110;
          }
          // 続きの段でも門口で行き先を持ったまま止まる兵は、道順を計算し直す。
          for (const o of al) {
            if (o.isPlayer || o.woundOut || !o.moveTo || o.atk || o.swing) { o._t07st = null; continue; }
            const st = o._t07st;
            if (!st || Math.hypot(o.pos.x - st.x, o.pos.z - st.z) > 1) { o._t07st = { x: o.pos.x, z: o.pos.z, t: rt.t }; continue; }
            if (rt.t - st.t >= 10) { o.moveTo = null; o._farWant = null; o.aiT = 0; o._t07st = null; }
          }
          continue;
        }
        let out = 0;
        // 12/05 07:05 UTC クラウド t07（act bot --mobile 707秒：「東の尾根の羽柴勢 二」の残り一人が本丸の東の内 (20,7) で、尾根の持ち場 (54,46) へ戻る行き先のまま
        //   本丸の塀に塞がれ376〜557秒の二百秒止まった）：持ち場へ戻る道で十秒動けない者は戻るのをやめ、今いる所（本丸の東の内）で構えて近くの敵と戦う
        for (const o of al) {
          if (o.isPlayer || !o.moveTo || o.atk || Math.hypot(o.pos.x - home.x, o.pos.z - home.z) < 30) { o._t07st = null; continue; }
          const st = o._t07st;
          if (!st || Math.hypot(o.pos.x - st.x, o.pos.z - st.z) > 1) { o._t07st = { x: o.pos.x, z: o.pos.z, t: rt.t }; continue; }
          if (rt.t - st.t < 10) continue;
          o.moveTo = null; o._farWant = null; o._t07keep = { x: o.pos.x, z: o.pos.z }; o._t07st = null;
        }
        // 12/05 17:30 UTC クラウド t07（描かず k302_stuck：『東の尾根』二十七人が搦手の口の外 (30,-27) で、尾根の持ち場へ戻る行き先と前へ寄る行き先が混ざったまま
        //   303〜374秒の七十秒、三十三m 先の本丸の守り (1,-11) を前に塊ごと止まった）：持ち場から三十m 外で塊の真ん中が二十秒動かず、誰も斬り合っていない時は、
        //   戻るのをやめ、今いる所を持ち場に四十m 内の敵へ掛かる（兵の数・強さは変えない）
        // 12/05 19:20 UTC クラウド t07（描かず k302_stuck：284秒『東の尾根』三十人が持ち場 (54,46) で構え（届き十六m）のまま、十九m 先の
        //   『芥田悪六兵衛の坂の守り 二』(70,56) と二十秒向かい合って誰も斬り合わなかった）：持ち場の内で二十秒誰も斬り合わず、
        //   塀を挟まない敵が二十八m 内にいる時は、構えの届きを二十八m に広げて掛かる（持ち場は同じ・兵の数・強さは変えない）
        if (al.length && g.order === 'hold' && !g._t07wide) {
          const c = this.centerOf(g);
          // 12/05 21:20 UTC クラウド t07（描かず k302_stuck 624秒：556秒『西の尾根→北曲輪』三十人が持ち場 (-74,-26) で届き十六m のまま、二十三m 先の
          //   『芥田悪六兵衛の坂の守り 二』(-70,-3)（塀越しでない）と二十秒向かい合った。狙い（target）だけを持ち斬り合っていない者がいると、広げる手が掛からなかった）：
          //   斬り合い（atk・振り）の有無だけで見る
          if (c && Math.hypot(c.x - home.x, c.z - home.z) < 30 && !al.some((o) => o.atk || o.swing)) {
            if (g._t07ht == null) g._t07ht = rt.t;
            else if (rt.t - g._t07ht >= 20) {
              g._t07ht = null;
              const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 28, (o) => !o.isStruct && !o.fleeing && !o.perch && !rt.army.wallBetween(c, -1, o.pos));
              if (e) { g.aggro = Math.max(g.aggro || 0, 26); g.seekRange = Math.max(g.seekRange || 0, 28); for (const o of al) o.aiT = 0; }
            }
          } else g._t07ht = null;
        }
        if (al.length) {
          const c = this.centerOf(g), gs = g._t07gst;
          if (!c || Math.hypot(c.x - home.x, c.z - home.z) < 30 || al.some((o) => o.atk) || !gs || Math.hypot(c.x - gs.x, c.z - gs.z) > 1) g._t07gst = c ? { x: c.x, z: c.z, t: rt.t } : null;
          else if (rt.t - gs.t >= 20) {
            g._t07gst = null;
            // 行軍中に敵がいない門口では道順を捨てず、止まった兵の行き先を再計算する。
            const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 40, (o) => !o.isStruct && !o.fleeing && !o.perch && !rt.army.wallBetween(c, -1, o.pos));
            if (!e) {
              for (const o of al) if (!o.isPlayer && !o.woundOut && !o.atk && !o.swing) { o.moveTo = null; o._farWant = null; o.aiT = 0; o._t07st = null; }
              continue;
            }
            for (const o of al) { if (o.isPlayer) continue; o.moveTo = null; o._farWant = null; o.aiT = 0; o._t07keep = { x: o.pos.x, z: o.pos.z }; o._t07st = null; }
            g.order = 'attack'; g.stay = false; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.aggro = 30; g.seekRange = 40; g._t07wide = true;
            continue;
          }
        }
        if (al.length && al.every((o) => o._t07keep)) { const c = this.centerOf(g); if (c) { g.order = 'hold'; g.stay = true; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.aggro = g._t07wide ? 30 : 26; g.seekRange = g._t07wide ? 40 : 28; } continue; }   // 12/05 15:35 クラウド t07（act bot 1505：本丸の東の内 (15,0) で十八〜二十五m の敵を前に百三十秒立った）→ 本丸の内の敵に届く二十六m
        for (const o of al) {
          if (o.isPlayer || o._t07keep || !(o.qualityAbstract || o.farSim) || o.atk || Math.hypot(o.pos.x - home.x, o.pos.z - home.z) < 30) continue;
          // 東の塀際では分かれた一人も塀越しの行き先に詰まる。
          const atEastWall = home === ALLY_RIDGE.e && o.pos.x > 23 && o.pos.x < 33 && o.pos.z > 5 && o.pos.z < 20;
          if (!atEastWall && !al.some((v) => v !== o && Math.abs(v.pos.x - o.pos.x) < 0.5 && Math.abs(v.pos.z - o.pos.z) < 0.5)) continue;
          out++; o.target = null; o.atk = null; o.swing = null; o.aiT = 2; o.moveTo = { x: home.x + (Math.random() - 0.5) * 10, z: home.z + (Math.random() - 0.5) * 10 }; o._farWant = o.moveTo;
        }
        if (out * 2 >= al.length && al.length) { g.order = 'hold'; g.stay = true; g.anchor = { x: home.x, z: home.z }; g.dest = null; g.path = null; g.onArrive = null; }
      }
    }
    const inside3 = !K1212GAN3_OFF && F.stage === 3 && player.u.alive && wantInside(player.u.pos);
    if (((F.stage || 0) >= 4 || inside3) && player.u.alive && !(F.loneAt > rt.t)) {
      F.loneAt = rt.t + 1;
      const me = player.u;
      const alone = !rt.army.units.some((a) => a.alive && a.team === me.team && a !== me && !a.isStruct && !a.fleeing && !a.woundOut && !a.civ && a.type !== 'bow' && a.type !== 'gun' && Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 20);
      // 11/22 15:25 クラウド t07（K582・act bot --mobile 230秒 倒れ：段5の本丸の内 (-10,8)〜(14,3) で味方が二十m 内にいても、本丸の守り・二の丸の城兵・熊井の本丸の備の足軽が
      //   代わる代わる命76→20 を三十秒で削った）：命が四割を切った間は、味方がいても本人に掛かる名の無い刃を近い二人に絞る（受ける傷の値は変えない）
      const low = me.hp < me.maxHp * 0.4;
      // 12/12 12時 クラウド t07（act bot --mobile 1223 の2遊び目 266秒 段4 倒れ：二の丸へ入って七秒、味方が二十m 内にいて命も四割より上の間に、
      //   布陣の塊『二の丸の城兵 二 一・二 二』の足軽が三人で囲み一突き十八を三秒に三つ重ね、命100→7 を二十二秒）：
      //   城の内の段では、味方がいて命が四割より上でも、本人に掛かる名の無い刃は近い二人まで（三人目からは持ち場へ。傷の値は同じ・?k1212gan16=0 で前）
      const g16 = !K1212GAN16_OFF;
      if (alone || low || g16) {
        const on = [];
        for (const o of rt.army.units) {
          if (!o.alive || o.team === me.team || o.isStruct || o.fleeing || o.woundOut || o.perch || o.name) continue;
          if (!(o.target === me || o.atk?.target === me || o.swing?.target === me)) continue;
          const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
          // 11/28 14:20 クラウド t07（act bot --mobile 302秒 倒れ：本丸の内 (-10,4) で命74→0 を十二秒、侍に加えて本丸の守りの鉄砲足軽が間合い一m で筒で殴り続けた）：
          //   弓・鉄砲も三m 内で刃（筒）を振るう者は数に入れる（遠くから撃つ者はそのまま）
          if ((o.type === 'bow' || o.type === 'gun') && d >= 3) continue;
          if (d < 12) on.push([d, o]);
        }
        on.sort((a, b) => a[0] - b[0]);
        // 11/22 15:30 クラウド t07（act bot 305秒 倒れ：段4の二の丸の門で命41→0 を四十秒、名の無い秋月の侍三人が代わる代わる）：命が二割を切れば一人に絞る
        // 12/05 14:15 UTC クラウド t07（act bot --mobile 255秒 倒れ：段5の本丸の西の内 (-10,11) で息0・命63→0 を十二秒、熊井（名のある将・数の外）に
        //   名の無い本丸の守り二人が加わり三本の刃が同時に掛かった）：三m 内で本人に掛かる名のある将も、絞る数の一つに数える（傷の値は同じ）
        const named = rt.army.units.filter((o) => o.alive && o.team !== me.team && o.name && !o.isStruct && (o.target === me || o.atk?.target === me || o.swing?.target === me) && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 3).length;
        for (const [, o] of on.slice(Math.max(0, (alone || me.hp < me.maxHp * 0.2 ? 1 : 2) - named))) {
          const an = o.group?.anchor || o.group?._fjR; if (!an) continue;
          o.target = null; o.atk = null; o.swing = null; o.aiT = 2; o.moveTo = k1213Back(me, an);
        }
      }
    }
    // 11/18 21:10 持ち主（act bot 174秒 倒れ）：段2で深手（命19）の本人が迎え撃つ所から坂を十七m 下った (-84,91) まで、芥田の手の侍に追われ背から一太刀三十八で倒れた。
    //   段2・3で命が四割を切った本人が迎え撃つ所より八m 下にいる間は、打って出た手と門の守りは追わず、迎え撃つ所へ戻る（打って出た手は坂の上の門を背に戦う。息を戻す間を残す）
    if ((F.stage === 2 || F.stage === 3) && F.meet && player.u.alive && player.u.hp < player.u.maxHp * 0.4 && !(F.sallyLeashAt > rt.t) &&
        this.along(player.u.pos.x, player.u.pos.z) < this.along(F.meet.x, F.meet.z) - 8) {
      F.sallyLeashAt = rt.t + 0.5;
      const me = player.u;
      for (const g of [F.sally, F.gateGuard]) for (const o of g?.units || []) {
        if (!o.alive || o.fleeing || !(o.target === me || o.atk?.target === me || o.swing?.target === me)) continue;
        o.target = null; o.atk = null; o.swing = null; o.aiT = 1.5; o.moveTo = { x: F.meet.x + (Math.random() - 0.5) * 6, z: F.meet.z + (Math.random() - 0.5) * 6 };
      }
    }
    // 12/12 19:25 UTC クラウド t07（act bot --mobile 1919 の2遊び目 253秒 倒れ：段3 の門の外 (-67,64)・門から十三m で、門の守りの侍と足軽・芥田の手に囲まれ〔囲〕、
    //   一太刀十六〜十九を三〜四秒ごとに重ねられ命51→10→0。囲みを近い一〜二人にする直しは門の内（段4〜・段3 の内）だけだった）：段2・3 の門の外にも同じ直し（兵の数と傷の倍は同じ・?k1212gan23=0 で前）
    const out23 = !K1212GAN23_OFF && (F.stage === 2 || F.stage === 3);
    // 12/12 21時 クラウド t07（描かずの探り：段4 の入り 251〜275秒、二の丸の門の外 (-49,59) で名の無い侍の組（城方の将の周りに共通の taisho_guard が立てる輪・名は空）が
    //   一〜二m から一太刀で命を三十余りずつ削り 94→16（その回の段4 の傷の半分・ほかの城兵は本人への倍六割なのに、輪は将の組の倍（芥田の手 七割・本人への倍なし）を写して一のまま））：
    //   城方の輪の本人への倍を、二の丸の城兵・矢倉の下の新手と同じ六割までに（兵の数・味方への打ち込みは同じ・?k1212gan26=0 で前）
    if (!K1212GAN26_OFF && (F.stage || 0) >= 2 && !(F.tgCapAt > rt.t)) {
      F.tgCapAt = rt.t + 1;
      for (const g of rt.army.groups) if (g.team !== player.u.team && g.taishoGuard && !(g.dmgMultPlayer <= 0.6)) g.dmgMultPlayer = 0.6;
    }
    if (((F.stage || 0) >= 4 || inside3 || out23) && player.u.alive && player.u.mobbed && player.u.hp < player.u.maxHp * 0.6 && !(F.mobFixAt > rt.t)) {
      F.mobFixAt = rt.t + 0.5;
      const me = player.u, on = [];
      for (const o of rt.army.units) {
        if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut) continue;
        const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
        if (d < 7) on.push([d, o]);
      }
      on.sort((a, b) => a[0] - b[0]);
      // 11/18 21:00 持ち主（act bot 239秒 倒れ）：二の丸を十六秒で抜けた本人が味方より先に本丸の口 (-10,11) へ着き、本丸の守りの足軽二人に一突き二十を三秒おきに重ねられ倒れた（八歩内に味方が無く、組み合わせる手が無かった）。
      //   二十歩の内に味方の刃が無い時は、本人に掛かるのを近い一人だけにし、ほかは本丸の持ち場（塀の内）へ一歩退かせる（城兵は塀の内を守り、ひとりの寄せ手を外まで囲みに出ない）
      const alone = !rt.army.units.some((a) => a.alive && a.team === me.team && a !== me && !a.isStruct && !a.fleeing && !a.woundOut && !a.civ && a.type !== 'bow' && a.type !== 'gun' && Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 20);
      // 11/19 クラウド持ち主（act bot 7本に2本、段5 本丸の口で侍と足軽の二人に一突き二十余りを四秒おきに重ねられ命三割から倒れた・235秒／348秒）：
      //   命が三割半を切ったら、味方が近くても本人に掛かるのは近い一人だけにする（傷の倍率は変えない）
      // 11/19 02:05 持ち主（act bot 3本に1本、段5 本丸の口 (-12,11) で本丸の守りの侍に命81→54→0 と二十五秒で倒れた・侍の一太刀24〜38）：三割半→五割
      const keep = alone || me.hp < me.maxHp * 0.5 ? 1 : 2;
      for (const [, o] of on.slice(keep)) {
        if (o.name) continue;
        let mate = null, md = 8;
        for (const a of rt.army.units) {
          if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
          const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
          if (d < md) { md = d; mate = a; }
        }
        if (!mate) {
          if ((alone || keep === 1) && o.group?.anchor) { const an = o.group.anchor; o.target = null; o.atk = null; o.swing = null; o.aiT = 2.5; o.moveTo = k1213Back(me, an); }
          continue;
        }
        o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
        if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
      }
    }
    // 12/19 08時 クラウド t07（act bot --mobile 0804 の1遊び目：芥田悪六兵衛を本人の百八十五m 先で味方が討った〔名のある将 味方1〕・直した後の 0812 でも五十一m 先で九十秒待った後に失血で討たれた。
    //   共通のとどめ待ち（army_combat.js heroFinishCap）は本人が八十m より遠いと効かない）：打って出た段の後、芥田が生きていて本人が四十m より遠い間は、
    //   本人でない者の刃では手傷を負って退くだけ（mustLive・共通の手傷の道）。本人が四十m 内なら元どおり本人が討てる（四十m 内は共通のとどめ待ちが三分待つ。兵の数・強さは同じ・?k1219gan8=0 で前）
    if (!K1219GAN8_OFF && F.sally && !(F._g8At > rt.t)) {
      F._g8At = rt.t + 1;
      const ak = F._g8Boss || (F._g8Boss = F.sally.units.find((u) => u.name === '芥田悪六兵衛'));
      const me = rt.player.u;
      if (ak && ak.alive && !ak.woundOut && me) {
        // 12/19 15時 クラウド t07（act bot --mobile 1505 の2遊び目：芥田悪六兵衛を本人の四十一m 先で味方が討った〔味方41m待69〕＝一秒ごとの見張りの間に本人が四十m を跨ぎ、共通のとどめ待ちの四十m の外の四十五秒が切れていた）：
        //   芥田のとどめ待ちは八十m 内なら四十m の内外とも百八十秒（共通の heroWaitS・高遠と同じ）。四十m の外は上の mustLive のまま（兵の数・強さは同じ・?k1219gan11=0 で前）
        if (!K1219GAN11_OFF && ak.heroWaitS == null) ak.heroWaitS = 180;
        const far = (F.stage || 0) >= 3 || F.ending ? Math.hypot(ak.pos.x - me.pos.x, ak.pos.z - me.pos.z) > 40 : false;
        if (far) { if (!ak.mustLive) { ak.mustLive = true; ak._g8Live = true; } }
        else if (ak._g8Live) { ak.mustLive = false; ak._g8Live = false; }
      }
    }
    // 落城後の余韻でも後列の到着待ちを解く。段の進行と攻撃だけを終える。
    if (F.ending) return;
    if (!F.stage) { if (chakujin.update(rt, K)) this.go(rt, 1); return; }
    // 12/11 クラウドせ kaito_play_1211 岩石城の未（19・30）：門の塀は門の左右十六m までで、その外の二の丸の縁は野のまま。
    //   段1〜3（門を抜ける前）に本人が坂の脇から縁を回り込み、二の丸の東 (0,57)→(23,17) まで一人で入って城兵四十〜五十人に囲まれていた（描かずの探り _k1211gan_probe.mjs）。
    //   門を抜けるまでは、門の線（塀の線）の脇から二の丸の内へは入れない（二の丸の縁の切岸。本人だけ・門の筋は通れる）。?k1211gan=0 で前
    if (F.stage <= 3 && !K1211GAN_OFF && rt.player.u.alive) {
      const pu = rt.player.u;
      if (rimIn(pu.pos)) { const b = gl(pu.pos.x, pu.pos.z)[1]; pu.pos.x += SP.ux * (1 - b); pu.pos.z += SP.uz * (1 - b); }
    }
    // 刻限と同じ更新で熊井を討った時も、果たした最後の目標を日没の負けで取り消さない。
    if (F.stage === 5 && F.hon.units.some((u) => u.name === '熊井越中守' && !u.alive)) { this.go(rt, 6); return; }   // K652②：⑥⑦ の後に落城
    // 続きの戦いが始まった後は、元の達成判定を繰り返さず、守りや傷の更新を続ける。
    if (F.stage === 8 && !F.k652m) {
      const n = F.ya.reduce((a, g) => a + this.fighting(g, null, 0), 0), st = rt.t - F.stageT;
      // 11/28 08:25 クラウド t07（K674 流れの崩れ・act bot --mobile 2戦）：勝った後の続きの段（toyotomi_more.js）が元の win より先に走り、
      //   ⑧「岩の上の矢倉」の任務が続きの五段（四百〜五百秒）の間〔済〕にならず、十三任務の札に開いたまま並んだ→矢倉を払った所で先に〔済〕にする
      // 12/12 21:55 UTC クラウド t07（act bot --mobile 2134 の1遊び目 504秒 ★★「段8 の行き先に着いて六秒、札も台詞も変わらず敵も来ない」）：矢倉の下の衆が先に味方に討たれると、
      //   着いた本人の前に誰もいないまま二の手の二十秒・済みの四十秒を待っていた。着いた後に戦える敵が0なら、二の手を今出し、二の手も討ち尽くせば四十秒を待たず済みに（?k1212gan28=0 で前）
      if (!K1212GAN28_OFF && F.arrS === 8 && n === 0 && rt.t - F.arrT > 2) { if (!F.ya2Done && F.ya2) F.ya2(); else if (F.ya.length > 1 && rt.t - (F.ya2T ?? 1e9) > 6) F._ya28 = true; }
      if (F.arrS === 8 && ((st > 40 && F.ya.length > 1 && n <= 3) || rt.t - F.arrT > 200 || F._ya28)) {
        // 討ち減らして終えた時も残兵を退かせ、続きの任務へ追いかけさせない。
        for (const g of F.ya) if (g && !g.routed) { g.noRout = false; g.order = 'retreat'; g.morale = 0; g.fleeSet = true; g.fleeDir = { x: 0.7, z: -0.7 }; }
        // 12/25 10時 クラウド t07（K1497 の続きの三）：⑧矢倉も、本人が段8 で一人も討たず（味方の刃・二百秒の打ち切り）で済んだ時は印を出さない（?k1225gan64=0 で前）
        if (!K1225GAN64_OFF && (rt.stats?.kills ?? 0) - ((K1225GAN76_OFF ? F.s8K0 : F.s6K0 ?? F.s8K0) ?? 0) < 1) rt.objRemove('s8'); else rt.objDone('s8');
        this.win(rt); return;
      }
    }
    // 11/29 09:40 クラウド t07（K582・act bot --mobile：⑧「岩の上の矢倉」に着いて六秒なにも起きない★★、描かずの照らしで ⑦「本丸の口」に着いても六十m 内に敵0）：
    //   段の新手は共通の「見える所に湧かせない」（battle.js guardSpawn）で六十m 先へずらされ、着いた本人の前に誰も来ない。
    //   本人が印に着けば一度だけ台詞で戦いを知らせ、残る新手を印へ駆け寄らせる（兵の数と強さは同じ）
    if (F.stage >= 6 && F.stage <= 8 && rt.player.u.alive) {
      // 門を通るための途中の印と、戦う場所への到着は別に判定する。
      const pin = F.stage === 6 ? HON_PIN : F.stage === 7
        ? (F.honMouthPin || (F.honMouthPin = { ...HONF, label: '本丸の口', r: 6, hideDistance: 0 }))
        : (F.yaPin || (F.yaPin = { x: -22, z: 27, label: '岩の上の矢倉', r: 8, hideDistance: 0 }));
      const pp = rt.player.u.pos;
      // 岩や兵に阻まれて印の手前で止まった時も、長く近くにいれば守兵を呼ぶ。
      let arriveRange = rt.t - F.stageT > 90 ? 18 : K1212GAN20_OFF ? 9 : 11;
      // 12/19 20時 クラウド t07（act bot 1929 の 458秒★★：段6 で本丸の印〔半径十三m〕の縁 (3,-14) に着いて六秒、ここの着いた扱いは十一m で何も起きない）：
      //   段6 は印の半径に一m半を足した本丸の塀の内（十四m半）を着いた扱いにそろえる（兵の数と強さは同じ・?k1219gan18=0 で前）
      if (F.stage === 6 && !K1219GAN18_OFF) arriveRange = Math.max(arriveRange, HON_PIN.r + 1.5);
      // 12/12 10時 クラウド t07（?k1212gan9=0 で前）：段6・7 で百秒たっても本人が本丸へ上がらなければ、小屋の侍・押し上がる手がまとまって本人へ斬って出る
      //   （段は本人が斬り合って減らすまで進まないのはそのまま。兵の数と強さは同じ）。着いた扱いは、その手が本人の十五m 内に来てから
      // 12/12 12時 クラウド t07（act bot --mobile 1202 の2遊びとも ★「『岩の上の矢倉に籠った秋月の弓衆を討ち払う』のまま四十五秒なにも起きない」99・108秒）：
      //   段8 も同じく、六十秒たっても本人が矢倉の下へ着かなければ、矢倉の下の衆がまとまって本人へ斬って出る（兵の数と強さは同じ・?k1212gan13=0 で前）
      const g13 = F.stage === 8 && !K1212GAN13_OFF;
      if (!K1212GAN9_OFF && F.arrS !== F.stage && (F.stage <= 7 || g13) && rt.t - F.stageT > (F.stage === 8 ? 60 : 100) && !(F._gkSallyAt > rt.t)) {
        F._gkSallyAt = rt.t + 4;
        const L0 = (F.stage === 6 ? F.koya : F.stage === 7 ? F.zan : F.ya) || [];
        let near = false;
        for (const g of L0) if (g && g.count && !g.routed) {
          g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 30); g.anchor = { x: pp.x, z: pp.z };
          for (const u of g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 15) near = true;
        }
        if (near) { F.arrS = F.stage; F.arrT = rt.t; rt.say('蒲生郷成', F.stage === 6 ? '小屋の者どもが斬って出たぞ！　討ち払え！' : F.stage === 7 ? '押し上がる敵じゃ、ここで迎え撃て！' : '矢倉の衆が降りて来たぞ！　討ち払え！', 3); }
      }
      // 長く掛かった時は戦場の手前も認めるが、離れた門口を到着扱いにしない。
      if (F.arrS === F.stage || Math.hypot(pp.x - pin.x, pp.z - pin.z) < (rt.t - F.stageT > 120 ? 30 : arriveRange)) {
        const L = F.stage === 6 ? F.koya : F.stage === 7 ? F.zan : F.ya;
        let src = null;
        // 到着後に現れた二の手にも同じ下知を一度だけ出す。
        for (const g of L || []) if (g && g.count && !g.routed && !g._gkArrive) { g._gkArrive = true; src = src || this.centerOf(g); g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 30); g.anchor = { x: pin.x, z: pin.z }; for (const u of g.units) if (u.alive) u.speed = Math.max(u.speed || 2.2, 3.4); }
        if (F.arrS !== F.stage) {
          F.arrS = F.stage; F.arrT = rt.t;
          if (src) rt.army.play('eshout', src, 1.3);
          rt.say('蒲生郷成', F.stage === 6 ? '小屋に残った城兵を討ち払え！' : F.stage === 7 ? '二の丸から押し上がる敵を、ここで迎え撃て！' : '矢倉の下の城兵を討ち払え！', 3);
        }
        // 12/19 05時 クラウド t07（act bot --mobile 0532 の 489秒★★：段6 で本丸の印 (0,0) に着いた本人の前に敵0・六秒台詞も無い＝先に着いた扱い〔上の斬って出る手〕で
        //   残る小屋の衆の行き先が前の本人の所のまま）：着いた後に二十m 内に敵がいなければ五秒ごとに残る衆を今の本人へ寄せ、段ごとに一度声を掛ける（兵の数と強さは同じ・?k1219gan2=0 で前）
        // 12/19 20時 クラウド t07（act bot --mobile 2012 の 475秒★★：段8 で矢倉の下の印 (-22,27) に着いて六秒、二十m 内の敵は岩の上の矢倉の弓衆だけで寄って来ず、何も起きない）：
        //   『近くに敵がいる』は同じ高さ（三m 内）・塀を挟まない敵だけを数える（?k1219gan20=0 で前）
        const nearE = K1219GAN20_OFF ? rt.army.nearestEnemy(rt.player.u, 20)
          // 12/19 22時 クラウド t07（act bot --mobile 2219 の 631秒★★：段8 の印に着いて六秒、矢倉の下の衆は十数m 先にいて寄らず、二十m 内に敵ありと見て呼びが掛からない）：
          //   段8 は『近くに敵がいる』を十二m 内に（その外の衆は五秒ごとに本人へ寄せる・兵の数と強さは同じ・?k1219gan22=0 で前）
          : rt.army.nearestEnemy(rt.player.u, F.stage === 8 && !K1219GAN22_OFF ? 12 : 20, (v) => !v.isStruct && !v.fleeing && Math.abs(v.pos.y - pp.y) < 3 && !rt.army.wallBetween(pp, -1, v.pos));
        // 12/23 03時 クラウド t07（act bot --mobile 2026-12-23-0242 の 367秒★★：段8 の印に着いて六秒、矢倉の下の衆は並びの途中〔queue〕で寄って来ず、声は段の初めの一度きり）：
        //   段8 で着いて二秒たっても十二m 内に敵が無ければ、二十秒の待ちを待たず矢倉から降りた二の手を今出す（前田の声つき・兵の数と強さは同じ・?k1223gan29=0 で前）
        if (!K1223GAN29_OFF && F.stage === 8 && F.arrS === 8 && !nearE && !F.ya2Done && F.ya2 && rt.t - F.arrT > 2) F.ya2();
        // 12/25 02時 クラウド t07（act bot 0035 の 605秒★★：段7 で一度着いた扱い〔斬って出る手〕の後、離れて『本丸の口』の印へ戻り十m 内で六秒、
        //   声は二十秒に一度・呼びは五秒に一度の待ちの内で何も起きない）：印の十m 内へ入り直した時は、待ちを待たずに残る衆を本人へ寄せて声を掛ける（兵の数と強さは同じ・?k1225gan59=0 で前）
        const in59 = Math.hypot(pp.x - pin.x, pp.z - pin.z) < 10, ent59 = !K1225GAN59_OFF && in59 && F._g59In !== F.stage;
        F._g59In = in59 ? F.stage : 0;
        // 12/25 06時 クラウド t07（act bot 0605 の 412秒★★：段6 で一度着いた扱いの後、深手で本丸の外 (-26,7) の味方の陰に退いて六秒立ち止まり、
        //   声は二十秒に一度の待ちの内・寄せた小屋の衆は板塀の口を回る途中で何も起きない）：着いた扱いの後に本人が五秒立ち止まったら、
        //   二十秒を待たず声を掛け直す（兵の数と強さは同じ・?k1225gan63=0 で前）
        const pp63 = F._g63 || (F._g63 = { x: pp.x, z: pp.z, t: rt.t });
        if (Math.hypot(pp.x - pp63.x, pp.z - pp63.z) > 1.5) { pp63.x = pp.x; pp63.z = pp.z; pp63.t = rt.t; }
        const still63 = !K1225GAN63_OFF && rt.t - pp63.t > 5 && rt.t - (F._g192T ?? -1e9) > 5;
        if (still63) pp63.t = rt.t;
        if (!K1219GAN2_OFF && F.arrS === F.stage && (!(F._g192At > rt.t) || ent59 || still63) && !nearE) {
          F._g192At = rt.t + 5;
          let mv = null;
          for (const g of L || []) if (g && g.count && !g.routed) { g.order = 'attack'; g.anchor = { x: pp.x, z: pp.z }; g.seekRange = Math.max(g.seekRange || 0, 60); mv = mv || this.centerOf(g); }
          // 12/19 06:40 クラウド t07（act bot --mobile 0633 の2遊び目 511秒★★：段6 で一度着いて離れた本人が本丸の印へ戻って六秒、声が段に一度きりで何も起きない）：
          //   同じ段でも前の声から二十秒過ぎていればもう一度掛ける（?k1219gan7=0 で前）
          const again = !/[?&]k1219gan7=0\b/.test(typeof location !== 'undefined' ? location.search : '') && (rt.t - (F._g192T ?? -1e9) > 20 || ent59 || still63);
          if (mv && (F._g192S !== F.stage || again)) { F._g192S = F.stage; F._g192T = rt.t; rt.army.play('eshout', mv, 1.2); rt.say('蒲生郷成', F.stage === 6 ? '残る城兵が奥から来るぞ。構えよ！' : F.stage === 7 ? '敵はまだ下におる。迎え撃て！' : '矢倉の衆が残っておる。討ち払え！', 3); }
        }
      }
    }
    if (F.stage === 6 || F.stage === 7) {
      const L = F.stage === 6 ? F.koya : F.zan, n = L.reduce((a, g) => a + this.fighting(g, null, 0), 0), st = rt.t - F.stageT;
      // 11/28 08:30 クラウド t07（K658・act bot --mobile 975秒：⑦ 本丸の口が二百秒の打ち切りまで延び、十三任務が十六分を越えた）：
      //   九十秒を過ぎて残りが六人までなら次へ、打ち切りは百五十秒（段の敵の数と強さは同じ）
      // 12/12 12時 クラウド t07（act bot --mobile 1213：段7「本丸の口で、二の丸から押し上がる秋月の残りの手を討つ」が本人の討0 のまま四十一秒で済＝味方だけで減らした。
      //   kaito 12/06「任務は本人がやらないと進まない」）：段6・7 も段2 と同じく、本人が二人討つか、その段の敵と六m 内で六秒を過ごすまで済にしない（段の敵が尽きた時と打ち切りの百五十秒は残す・?k1212gan14=0 で前）
      if (F._s67S !== F.stage) { F._s67S = F.stage; F._s67K0 = rt.stats.kills; F._s67Near = 0; F._s67Ok = /[?&]k1212gan14=0\b/.test(typeof location !== 'undefined' ? location.search : ''); }
      if (!F._s67Ok && !(F._s67At > rt.t)) {
        F._s67At = rt.t + 0.5;
        const pq = rt.player.u.pos;
        if (rt.stats.kills - F._s67K0 >= 2) F._s67Ok = true;
        // 12/24 02時 クラウド t07（act bot --mobile 描かず 0203 の2遊び目：段7『本丸の口で…残りの手を討つ』が本人の討0 のまま百二十秒で済＝六m 六秒の道だけで務めが済み、
        //   後は味方の刃が戻って討ち尽くした。kaito 12/06「任務は本人がやらないと進まない」）：六m の道は本人が一人討った後の六秒か、討0 なら二十秒の付き合いに
        //   （討2 の道・敵が尽きた時・打ち切り百五十秒は同じ・?k1224gan38=0 で前）
        else if (L.some((g) => g && g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - pq.x, u.pos.z - pq.z) < 6)) && (F._s67Near += 0.5) >= (K1224GAN38_OFF || rt.stats.kills - F._s67K0 >= 1 ? 6 : 20)) F._s67Ok = true;
      }
      // 12/23 03時 クラウド t07（12/20 0501 の act bot：段6 は本人の討0 のまま四十秒で済＝小屋の衆が戸口に出ても、蒲生・前田の手が先に討ち尽くし『敵が尽きた』の道で済んだ。
      //   kaito 12/06「任務は本人がやらないと進まない」）：本人の務め（討2 か六m 六秒）が済むまで、その段の敵へ本人の組でない味方の刃を三割半に（岩村の iwAllyBlade と同じ手。
      //   敵の数・強さ・本人の一太刀は同じ。務めが済めば元の刃・?k1223gan28=0 で前）
      if (!K1223GAN28_OFF && !F._g28W) {
        F._g28W = true; const dmg0 = rt.army.damage;
        rt.army.damage = function (t, amount, src, opts) {
          const g = t?.group;
          if (g && (F.stage === 6 || F.stage === 7) && !F._s67Ok && src && !src.isPlayer && src.team !== t.team && !src.group?.isPlayerSquad && ((F.stage === 6 ? F.koya : F.zan) || []).includes(g)) amount *= (!K1225GAN61_OFF && F._s67Few) ? 0 : 0.35;
          return dmg0.call(this, t, amount, src, opts);
        };
      }
      // 12/25 03時 クラウド t07（act bot 0248：段7 が本人の討0 のまま六十七秒で済＝味方の三割半の刃でも残りを討ち尽くし、『敵が尽きた』n===0 の道は務めを見ずに通った。
      //   kaito 12/06「任務は本人がやらないと進まない」）：務めが済むまで、段の敵が残り三人以下になったら本人の組でない味方の刃は通さず（本人が討つ分を残す）、
      //   『尽きた』の道も務めの後だけに（打ち切り百五十秒は同じ・数と強さは同じ・?k1225gan61=0 で前）
      F._s67Few = n <= 3;
      if (F.arrS === F.stage && ((F._s67Ok && ((st > 40 && L.length > 1 && n <= 3) || (st > 90 && L.length > 1 && n <= 6))) || (st > 40 && n === 0 && L.length > 1 && (F._s67Ok || K1225GAN61_OFF)) || rt.t - F.arrT > 150)) {
        // 残兵を置き去りにせず、次の持ち場へ移る前に退かせる。
        for (const g of L) if (g && !g.routed) { g.noRout = false; g.order = 'retreat'; g.morale = 0; g.fleeSet = true; g.fleeDir = { x: 0.7, z: -0.7 }; }
        this.go(rt, F.stage + 1); return;
      }
    }
    const p = rt.player.u.pos, el = rt.t - F.t0;
    // 日が傾く：残りの時を空の色で知らせる（字は出さない）
    // 11/8 critic60 t07（四6・二2）：昼の時計（dayClock）が動く戦では setTime('dusk') が空を変えず、負けの時も真昼の青空だった。
    //   時計を外して夕暮れへ移ろわせ、日が沈む前に空を夕焼けにして暗くする（根来と同じ手 b_t04_negoro.js）
    // 11/18 持ち主（journey t07 の場面表 4:30「本丸の段で必ず夕焼けに」）：遊びは五分前後で本丸に着き、六割二分（十一分）の夕は誰も見なかった。
    //   本丸の段に入ったら、四十五秒かけて夕へ移ろわせる（岩石城は未明に懸かり夕方に落ちた伝え）
    if (!F.dusk && (el > T_LIMIT * 0.62 || F.stage >= 5)) { F.dusk = true; try { const W = rt.world; W.dayClock = null; W.setTime('dusk'); if (W.fade) W.fade.dur = el > T_LIMIT * 0.62 ? Math.max(20, T_LIMIT * 0.3) : B7 ? 240 : 45; } catch (e) { /* 空の切り替えが無い時はそのまま */ } }
    // 熊井を討った後の本丸・矢倉の戦いは最後まで続ける。日没で達成済みの本丸を負けにしない。
    // 門や曲輪で時間が掛かっても、本丸では熊井が出て戦い、詰まり時の救済が働くまでの時間を残す。
    // 各段の撤退・突破の上限より先に日没にすると、味方や門の足止めだけで負ける。
    // 段ごとの上限を越えても進めなかった時は、日没の負けを残す。
    // 熊井への加勢は十秒おき。二百二十秒を過ぎた次の一撃より先に日没にしない。
    const stageLimit = [0, 250, 150, 160, 170, 245][F.stage] || 0;
    if (F.stage <= 5) kokugen(rt, Math.max(T_LIMIT - el, stageLimit - (rt.t - F.stageT)));   // 刻限の赤い線（kokugen.js）
    if (el > T_LIMIT && F.stage <= 5 && rt.t - F.stageT > stageLimit) { this.lose(rt); return; }
    if (F.sw) this.stepWalk(F.sally, F.sw, rt.t);
    if (F.gw) this.stepWalk(F.gateGuard, F.gw, rt.t);
    // 櫓の傷の軽減は登坂中から効かせる。迎撃へ移る前に矢玉が集中し、深手になっていた。
    // 後から配置された射手にも適用し、出撃後は従来どおり撃ち止めを保つ。
    if (F.stage >= 1 && F.stage <= 3 && !(F.sallyFireAt > rt.t)) {
      F.sallyFireAt = rt.t + 1;
      for (const q of rt.army.groups) if (q.team === 1 && /物見櫓の守り|隅櫓の守り/.test(q.name || '')) { q.dmgMult = Math.min(q.dmgMult ?? 1, 0.4); q.dmgMultPlayer = 0.22; }   // 11/18 持ち主：act bot 171秒に倒れた（櫓の矢が三十秒で命51→11・83の傷）。本人へだけ二割余り（味方への矢はそのまま）
      if (F.stage >= 2) this.holdSallyFire(rt);
    }
    // 11/21 16:05 持ち主 K582（act bot 294秒 倒れ・段4 二の丸 (-38,35)：名の無い組の侍が一太刀27を三秒おきに重ね命百→零を十秒）：
    //   共通の旗本の輪は出来た時の将の組の倍だけを写し、芥田の手のように後から軽くした組や将を失って解かれた輪は一倍のまま残った。
    //   城方の名の無い組（旗本の輪・解かれた輪）は、どの段でも本丸の守りと同じ重さ（六割強）を上限にする
    if (!(F.namelessAt > rt.t)) { F.namelessAt = rt.t + 1; for (const q of rt.army.groups) if (q.team === 1 && !q.name) q.dmgMult = Math.min(q.dmgMult ?? 1, F.hon?.dmgMult ?? 0.62); }
    // 11/28 09:10 UTC クラウド t07（K582・act bot --mobile 3戦で倒れ2）：⑧「矢倉から降りた秋月勢」（776秒・足軽の傷79）と、
    //   勝った後の続きの段「新手の麓の物見」（561秒・九十三の傷を二十秒）に倒れた。熊井の後の残りの手と続きの段の組は、名があっても四割五分を上限に（敵の数・段は同じ）
    if ((F.stage >= 6 || rt.flags.k652m === 'on') && !(F.lateDmgAt > rt.t)) { F.lateDmgAt = rt.t + 1; for (const q of rt.army.groups) if (q.team === 1 && q.count) q.dmgMult = Math.min(q.dmgMult ?? 1, 0.45); }
    this.stones(rt, dt);
    const sallyN = this.fighting(F.sally), sally0 = F.sally.units.length;
    if (F.stage === 1) {
      // 味方の先手と二番手は、自分の少し先と後ろを坂に沿って走る（一人で登らせない。止まれば味方も坂の途中で待つ）
      if ((F.leadT = (F.leadT || 0) - dt) <= 0) {
        F.leadT = 1;
        // 門前で待つ間も二番手の間隔を残す。道の長さを越えると両隊の行き先が門口の一点になる。
        const k = Math.min(this.along(MOUTH.x, MOUTH.z), Math.max(F.lead, this.along(p.x, p.z), (rt.t - F.stageT) * 1.2));
        F.lead = k;
        this.to(F.gamo, this.roadAt(k + 8)); this.to(F.gamo2, this.roadAt(k - 6));
      }
      // 坂の木戸を抜かれたら、木戸の守りと弓は二の丸へ逃げ込む（抜かれた出曲輪に残って、登る寄せ手を背から射ない）
      const kk = this.along(KIDO.x, KIDO.z);
      // 持ち場の指示（F.lead）は時間でも進む。実際に登った先手の位置で木戸を抜いたか確かめる。
      // 先手が坂に残っていても、実際に先へ登った二番手の到着を拾う。
      const advanced = F.allies.some((g) => { const c = this.centerOf(g); return c && this.along(c.x, c.z) > kk + 22; });
      if (!F.kidoFell && (this.along(p.x, p.z) > kk + 14 || advanced)) {
        F.kidoFell = true;
        this.retreatKido(rt);
      }
      // 自分が遅れても、先手が門の前まで登り詰めれば城方は門を開いて打って出る（物語は進む。kaito 二5）
      // 15分の構成：坂は六十秒は登る（早く門の前に着いても、木戸を抜いた味方が上がるまで芥田は打って出ない）
      // 門前の兵や地形で二十m 以内に寄れない時も、木戸を抜いて門へ迫っていれば打って出る。
      const nearMouth = Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z);
      // 12/25 12時 クラウド t07（act bot --mobile 描かず 1209：段2 が二百秒の上限・本人の討0。描かずの足跡：門が開いてから芥田の手が二の丸の奥 INNER から虎口の四つの角を
      //   二十秒ずつ待って抜け、本人の十二m 内に来るまで七十五秒。その間本人は門の口で塀の矢を浴びて命77→18）：木戸が落ちたら（段1 の内・門は閉じたまま）、芥田の手を
      //   眠りから起こし、二の丸の奥から門の内（INSIDE）まで寄せておく。門が開けば門の内から打って出る（兵の数・強さ・段の決まりは同じ・K1225GAN67・?k1225gan67=0 で前）
      if (!K1225GAN67_OFF && !F._g67 && F.sally && !F.sally.routed && (F.kidoFell || rt.t - F.stageT > 30)) {
        F._g67 = true;
        if (!K1223GAN35_OFF) this.wakeBank(rt, F.sally);
        F.sally.tailTol = 8;
        this.walk(F.sally, (F.sw0 = { route: [INNER, INSIDE], i: 0, aggro: 6 }), rt.t);
        F.sally.onArrive = () => { F.sw0.done = true; this.to(F.sally, INSIDE); F.sally.formation = 'yari'; F.sally.aggro = 6; };   // 着いたら門の内に留まる（奥へ戻らない）
      }
      if (F.sw0 && !F.sw0.done) this.stepWalk(F.sally, F.sw0, rt.t);
      // 先手が坂の障害物で止まると到着条件が永遠に立たない。後続の攻めで木戸が落ち、城方が打って出る。
      if (rt.t - F.stageT > 240 && !F.kidoFell) { F.kidoFell = true; this.retreatKido(rt); }
      const EG = K1217SALLY ? [45, 70, 90, 150] : [60, 120, 150, 240];   // 12/17 敵は押し寄せる（打って出るのが約百八十秒で、門の前で斬り合いが無かった）
      // 12/25 20時 クラウド t07（CLAUDE.md「任務は本人がやらないと進まない。何もしなくても段が進むのは不可」kaito 12/06）：段1 は味方が門の前に着く（百二十秒）か
      //   百五十秒の打ち切りで、本人が坂の下に立ったままでも門が開いて段2 へ進んでいた→この二つは本人が坂の木戸を越えて登った時だけ（兵の数・強さ・刻は同じ・K1225GAN74・?k1225gan74=0 で前）
      const climbed = K1225GAN74_OFF || this.along(p.x, p.z) > kk;
      if (rt.t - F.stageT > EG[0] && nearMouth < 20 || (rt.t - F.stageT > EG[1] && climbed && F.allies.some((g) => { const c = this.centerOf(g); return c && Math.hypot(c.x - MOUTH.x, c.z - MOUTH.z) < 22; })) ||
          (rt.t - F.stageT > EG[2] && F.kidoFell && nearMouth < 35) ||
          // 12/12 クラウド t07（act bot --mobile 2遊び目：段1で本人が門の前二十m の外で百二十秒止まり（最も近づけたのは二十m）、木戸の落ちの印も立たず二百四十秒の打ち切りまで待った）：
          //   百二十秒を過ぎて本人が門の口から二十六m 内まで登り詰めていれば、門の前に出たとみなす（本人が登らなければ進まないのはそのまま）。?k1212gan=0 で前
          (!K1212GAN_OFF && rt.t - F.stageT > EG[1] && nearMouth < 26) || (rt.t - F.stageT > EG[3] && climbed)) this.go(rt, 2);
    } else if (F.stage === 2) {
      if (F.sallyEase && rt.t > F.sallyEase) { F.sallyEase = 0; F.sally.dmgMult = 0.7; }   // 出端の軽さを七割へ戻す（11/9 の七割）
      // 四割を討たれるか、芥田が討たれれば崩れて引く。通常の撃退には坂での接触が必要。
      // 出撃が虎口で詰まる場合は、三分を上限に城内へ撤退させ、追撃へ移る。
      const boss = F.sally.units.find((u) => u.name === '芥田悪六兵衛');
      // 11/18 クラウド：act bot が印「大手の坂」に着いて六秒なにも起きない事があった（芥田の手が虎口の折れを抜ける間）。着いたら一度だけ台詞（K175）
      if (!F.meetSay && F.fightT == null && F.meet && Math.hypot(p.x - F.meet.x, p.z - F.meet.z) < 8) { F.meetSay = true; rt.say('蒲生郷成', '門が開いた！　打って出て来るぞ。槍を揃えて坂で迎えよ', 3); }
      // 12/19 19時 クラウド t07（act bot --mobile 描かず 1730-2 の 144秒★★：印『大手の坂』に着いて六秒、芥田の手が虎口の折れを抜ける間なにも起きない。台詞だけでは行き先が変わらない）：
      //   着いた時に打って出た手がまだ坂へ出ていなければ、印を門の口へ上げ、先頭が門を出たらその先頭の兵へ付ける（行き先が敵へ動く。兵・傷・段の決まりは同じ）。?k1219gan15=0 で前
      if (!K1219GAN15_OFF && !F.meetUp && F.fightT == null && F.meet && Math.hypot(p.x - F.meet.x, p.z - F.meet.z) < 8) {
        const out = F.sally.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - F.meet.x, u.pos.z - F.meet.z) < 16);
        if (!out) {
          F.meetUp = true;
          const head = () => {
            if (F.stage !== 2 || F.fightT != null) return F.meet;
            let b = null, bd = 1e9;
            for (const u of F.sally.units) { if (!u.alive || u.fleeing) continue; const d = Math.hypot(u.pos.x - F.meet.x, u.pos.z - F.meet.z); if (d < bd) { bd = d; b = u; } }
            return b && Math.hypot(b.pos.x - MOUTH.x, b.pos.z - MOUTH.z) < 12 && bd < 30 ? b.pos : MOUTH;
          };
          F.meetHead = head;
          rt.marker('t07', head, '大手の坂', { h: 3, red: true, group: F.sally });
        }
      }
      // 12/19 20時 クラウド t07（act bot --mobile 2012 の 148秒★★：上の印が門の口へ上がった後、本人が門の口 (-75,78) に着いて六秒、芥田の手はまだ虎口の折れの内で何も起きない）：
      //   門の口に着いたら一度、芥田の声と鬨で打って出る手を知らせ、虎口を抜ける足を速める（兵の数と強さは同じ・?k1219gan19=0 で前）
      //   印が『大手の坂』のまま（打って出た兵が坂の十六m 内に見えても、虎口の塀の内で組めない）の時も同じ。印に三秒いたら一度（act bot 2022 の 160秒★★ (-74,78)）
      if (!K1219GAN19_OFF && !F.meetMouthSay && F.fightT == null && F.meet) {
        const h = F.meetUp && F.meetHead ? F.meetHead() : F.meet;
        if (Math.hypot(p.x - h.x, p.z - h.z) >= 8) F._mArrT = null;
        else if (F._mArrT == null) F._mArrT = rt.t;
        if (F._mArrT != null && rt.t - F._mArrT >= 3) {
          F.meetMouthSay = true;
          let src = null;
          for (const u of F.sally.units) if (u.alive && !u.fleeing) { src = src || u.pos; u.speed = Math.max(u.speed || 2.2, 3.2); }
          if (src) rt.army.play('eshout', src, 1.3);
          rt.say('芥田悪六兵衛', '門を出よ！　寄せ手を坂から突き落とせ！', 3);
        }
      }
      // 12/20 01時 クラウド t07（act bot --mobile 描かず 0117 の 139秒★★：上の声を坂の印で使った後、門の口 (-74,78) に着いて六秒、芥田の手は虎口の内で二十m の外のまま
      //   何も起きない）：門の口に三秒いて、打って出た兵がまだ二十m の外なら、もう一度だけ蒲生の声で知らせ、虎口を抜ける足をもう一段速める（兵の数と強さは同じ・?k1220gan26=0 で前）
      if (!K1220GAN26_OFF && F.meetMouthSay && !F.meetMouthSay2 && F.fightT == null) {
        if (Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z) >= 8) F._mArrT2 = null;
        else if (F._mArrT2 == null) F._mArrT2 = rt.t;
        if (F._mArrT2 != null && rt.t - F._mArrT2 >= 3 && !F.sally.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20)) {
          F.meetMouthSay2 = true;
          for (const u of F.sally.units) if (u.alive && !u.fleeing) u.speed = Math.max(u.speed || 2.2, 3.8);
          rt.say('蒲生郷成', '虎口の内で槍を揃えておる。門の口で構えて待て', 3);
        }
      }
      // 12/26 04時 クラウド t07（act bot --mobile 描かず 0429 の二遊び目 146秒★★：上の二つの声を使った後、印『行き先』(-79,73) に着いて六秒、打って出た手は二十m の外のまま何も起きない）：
      //   二つ目の声の後も門の口の十m 内に四秒いて二十m 内に打って出た兵がいなければ、一度だけ打って出た手の近い六人を本人へ斬り掛からせる（兵の数と強さは同じ・K1226GAN81・?k1226gan81=0 で前）
      if (!/[?&]k1226gan81=0\b/.test(typeof location !== 'undefined' ? location.search : '') && F.meetMouthSay2 && !F._g81 && F.fightT == null && rt.player.u.alive) {
        const me = rt.player.u;
        const near = (u) => u.alive && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20;
        if (Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z) >= 10 || F.sally.units.some(near)) F._g81T = null;
        else if (F._g81T == null) F._g81T = rt.t;
        if (F._g81T != null && rt.t - F._g81T >= 4) {
          F._g81 = true;
          const d2 = (o) => (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2;
          const cand = F.sally.units.filter((o) => o.alive && !o.fleeing && !o.woundOut).sort((a, b) => d2(a) - d2(b)).slice(0, 6);
          for (const o of cand) { o.target = me; o.atk = null; o.aiT = 0.3; o.moveTo = { x: p.x, z: p.z }; o.speed = Math.max(o.speed || 2.2, 3.8); }
          if (cand.length) { rt.army.play('eshout', cand[0].pos, 1.3); rt.say('芥田悪六兵衛', 'あの者じゃ！　門の口の寄せ手を突き崩せ！', 3); }
        }
      }
      if (F.fightT == null && !(F.fightCheckAt > rt.t)) {
        F.fightCheckAt = rt.t + 0.5;
        for (const u of F.sally.units) {
          if (!u.alive || u.fleeing || u.woundOut) continue;
          const target = rt.army.nearestEnemy(u, 6, (v) => !v.noTarget && !v.isStruct && !v.fleeing && Math.abs(v.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, v.pos));
          // 門の内や虎口で先手に触れただけでは、坂への出撃を打ち切らない。
          // 門外の大手道で組み合えば、迎撃地点の手前でも撃退までの時を数える。
          // 十二歩の円の外で戦い続けても、接敵が未成立のままにならない。
          const onSlope = gl(u.pos.x, u.pos.z)[1] >= 7 && distToPolyline(u.pos.x, u.pos.z, APPROACH) < 12;
          if (target && (onSlope || Math.hypot(u.pos.x - F.meet.x, u.pos.z - F.meet.z) < 12)) {
            F.fightT = rt.t;
            // 先頭が接敵しても、後列が虎口の折れを抜ける道順は残す。
            // 途中で持ち場を坂へ直に移すと、門内の兵が塀へ向かって詰まる。
            // 道順を通過済みなら後列待ちを解き、坂で隊を開く。
            if (F.sw && !F.sw.done && (!F.sally.path || F.sally.pathIdx >= F.sally.path.length)) {
              F.sw.done = true;
              this.to(F.sally, F.meet);
              F.sally.formation = 'yari'; F.sally.aggro = F.sw.aggro;
            }
            break;
          }
        }
      }
      // 芥田を討つか四割を討ち減らせば撃退。百二十秒の下限で、果たした戦いを続けさせない。
      // 接触しただけの場合は、出撃から百二十秒・接触から二十五秒を経て退く。
      // 虎口の内での兵の損耗だけでは出撃を打ち切らず、残兵が坂へ出る時を残す。
      // 芥田本人を弓や鉄砲で先に討った時は、近接の接触判定を待たず果たす。
      // ただし接敵の印が付かないまま待ち続けない（全戦共通の波の上限）。
      // 上限でも段3の撤退命令を通し、止まった敵を残して済みの印だけ進めない。
      // 12/12 08時 クラウド t07（act bot --mobile 0827：段2 が三十三秒・本人の討0 で済＝味方の先手だけで四割を討ち減らした。kaito 12/06「任務は本人がやらないと進まない」）：
      //   本人がこの段で二人を討つか、打って出た兵と六m 内で六秒を過ごすまでは、四割・芥田討ち・接触後の時では撃退にしない（兵が尽きた時と上限は残す・上限は本人が戦わねば二百秒）
      // 12/19 12時 クラウド t07（天王寺の関所 ✕30点・段2 の斬り合い0：芥田の手が喰違の内 (-54,50) で道の終わりの一つ手前のまま六十秒、蒲生の先手は坂の二十m 下 (-90,88) で待ち、
      //   両手が二十m 余り離れたまま段が尽きた。本人だけが門の口で一人で受けた）：打って出て十五秒たっても坂で組み合わなければ、蒲生の先手は門の口まで、二番手はその八m 下まで押し上がり、
      //   虎口を出る芥田の手と門の前で斬り合う（寄せ手は門へ押し寄せる・兵の数と強さは同じ・?k1219gan1=0 で前）
      if (!K1219GAN1_OFF && F.fightT == null && !F.s2Push && rt.t - F.stageT > 15) {
        F.s2Push = true;
        // 列の道筋（march）では後列待ちで坂の上へ進まず、後列が坂を下り戻った（描かずの照らし）。持ち場を坂の上へ移し、構えて詰める
        const km = this.along(MOUTH.x, MOUTH.z);
        F.walks = (F.walks || []).filter((m) => m.g !== F.gamo && m.g !== F.gamo2);
        this.to(F.gamo, this.roadAt(km - 3)); this.to(F.gamo2, this.roadAt(km - 13));
        for (const g of [F.gamo, F.gamo2]) if (g && !g.routed) { g.formation = 'yari'; g.aggro = 14; g.roadColumn = false; g.followColumnRoad = false; }
      }
      if (F.s2K0 == null) F.s2K0 = rt.stats.kills;
      // 12/24 01時 クラウド t07（act bot --mobile 描かず 0116 の1遊び目：段2 が八十八秒・本人の討0 で済＝本人が六m 内に六秒いた後、蒲生の先手が打って出た手の四割を先に討ち減らした。
      //   kaito 12/06「任務は本人がやらないと進まない」）：段2 で本人が二人討つまで、打って出た手へ本人の組でない味方の刃を三割半に（段6・7 の gan28 と同じ手。
      //   敵の数・強さ・本人の一太刀・段の上限は同じ・K1224GAN37・?k1224gan37=0 で前）
      if (!K1224GAN37_OFF && !F._g37W) {
        F._g37W = true; const dmg0 = rt.army.damage;
        rt.army.damage = function (t, amount, src, opts) {
          if (F.stage === 2 && t?.group === F.sally && src && !src.isPlayer && src.team !== t.team && !src.group?.isPlayerSquad && rt.stats.kills - (F.s2K0 ?? 0) < 2) amount *= 0.35;
          return dmg0.call(this, t, amount, src, opts);
        };
      }
      if (!F.s2Played && !(F.s2NearAt > rt.t)) {
        F.s2NearAt = rt.t + 0.5;
        if (rt.stats.kills - F.s2K0 >= 2) F.s2Played = true;
        // 12/25 02時 クラウド t07（act bot --mobile 描かず 0211 の2遊び目：段2『門から打って出た秋月勢を坂で迎え撃つ』が六十九秒・本人の討0 で済＝六m 六秒の道の後、
        //   味方が四割を討ち減らした。kaito 12/06「任務は本人がやらないと進まない」）：段6・7 の GAN38 と同じく、六m の道は本人が一人討った後の六秒か、討0 なら二十秒の付き合いに
        //   （討2 の道・兵が尽きた時・上限は同じ・K1225GAN60・?k1225gan60=0 で前）
        else if (F.sally.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 6) && (F.s2Near = (F.s2Near || 0) + 0.5) >= (K1225GAN60_OFF || rt.stats.kills - F.s2K0 >= 1 ? 6 : 20)) F.s2Played = true;
      }
      const s2Ok = K1212GAN7_OFF || F.s2Played;
      if (sallyN === 0 || (s2Ok && ((boss && !boss.alive) || (F.fightT != null && sallyN <= sally0 * 0.6) ||
          (rt.t - F.stageT > 120 && F.fightT != null && rt.t - F.fightT > 25))) || rt.t - F.stageT >= (s2Ok ? 140 : 200)) this.go(rt, 3);   // 11/19 持ち主（act bot 471秒：深手の本人が坂を下って息を戻す間に段2が百八十秒の上限まで延びた）：上限を百四十秒に
    } else if (F.stage === 3) {
      const st = this.gateStruct(rt);
      const gateUp = st && st.alive;
      // 11/17 ス四：門の前の印へ着いても六秒なにも起きない所があった（bot ★★）。着いたら一度だけ台詞を出す（K175）
      // 11/19 クラウド29（字幕の無い戦では rt.say は無音で、着いても何も起きなかった）：着いたら声に加えて、蒲生の先手が門の前へ駆け寄って来る（絵で起きる事）
      if (!F.arrSay && Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z) < 7) { F.arrSay = true; rt.say('蒲生郷成', '門の前じゃ！　開いておれば付け入れ、閉まれば掛矢の組を待て', 3);
        F.allies.forEach((g) => { if (g.count && !g.routed) { const c = g.center(); if (Math.hypot(c.x - MOUTH.x, c.z - MOUTH.z) > 10) this.march(rt, g, [MOUTH], 14); } }); rt.army.play('shout', MOUTH, 1.2); }
      // 付け入り：門が開いている間に、自分か味方が門の近くまで追いすがっていれば門は閉まらない
      if (!F.tsukeiri && gateUp && st.opened) {
        let chase = Math.hypot(p.x - FRONT.x, p.z - FRONT.z) < 9 || Math.hypot(p.x - INSIDE.x, p.z - INSIDE.z) < 9;
        if (!chase) for (let gi = 0, AL = F.allies; gi < AL.length; gi++) for (let ui = 0, GU = AL[gi].units; ui < GU.length; ui++) { const u = GU[ui]; if (u.alive && Math.hypot(u.pos.x - FRONT.x, u.pos.z - FRONT.z) < 6) { chase = true; break; } }
        if (chase) {
          F.tsukeiri = true; this.breach(rt); rt.bark('門が閉まらぬ。付け入った');
          // 11/18 夜50-41：付け入っても蒲生の先手は坂に残り、本人だけ門口で二十秒味方を待った（描かずの通し 3回中2回）。退く敵の背について、先手も門の内へなだれ込む
          F.allies.forEach((g, i) => this.march(rt, g, i ? [MOUTH, FRONT, INSIDE] : [MOUTH, FRONT, INSIDE, INNER], 14));
          for (const g of [F.sally, F.gateGuard]) g.morale = Math.max(0, (g.morale ?? 100) - 30);
          F.yagura.aggro = 2;   // 岩の上の矢倉の射手は持ち場から降りず、門の筋へ寄って来ない
          // 門の守りも支えきれず本丸へ退く
          F.gw = { route: [INNER, HONF], i: 0, aggro: 8 }; F.gateGuard.aggro = 1; this.walk(F.gateGuard, F.gw, rt.t);
        }
        else {
          // 芥田の手がみな門の内へ入り、誰も追って来なければ門を閉める
          const out = F.sally.units.some((u) => u.alive && Math.hypot(u.pos.x - MOUTH.x, u.pos.z - MOUTH.z) < Math.hypot(u.pos.x - INNER.x, u.pos.z - INNER.z));
          // 11/18 07:58 持ち主（act bot 309秒）：段3が79秒で討ち取り0（開いた門の前で三十秒・閉まって三十二秒・歩き）。待ちを詰める
          if (!out || rt.t - F.stageT > 22) {
            closeGate(this.gateRef(rt)); F.shut = true; F.shutT = rt.t;
            // 先手は門口、二番手の掛矢はその後ろへ。別々の持ち場に進ませ、行軍の指示を消さない。
            this.march(rt, F.gamo, [MOUTH], 14);
            this.march(rt, F.gamo2, [this.roadAt(this.along(MOUTH.x, MOUTH.z) - 20), this.roadAt(this.along(MOUTH.x, MOUTH.z) - 10)], 14);
            this.ladders(rt); rt.say('蒲生郷成', '門を閉められた！　掛矢で門を破れ', 3);
          }
        }
      }
      // 閉まった門は寄せた味方が掛矢で打つ（味方が門の前にいるほど早い）
      if (gateUp && !st.opened) {
        let near = 0;
        for (let gi = 0, AL = F.allies; gi < AL.length; gi++) for (let ui = 0, GU = AL[gi].units; ui < GU.length; ui++) { const u = GU[ui]; if (u.alive && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 28) near++; }
        // 寄せが少なくても、後ろから掛矢の組が上がって来て門は必ず破れる（三十秒ほど。主人公のせいでない事で日没の負けにしない。kaito 十二3）
        st.hp -= dt * Math.max(9, 2.2 * Math.min(near, 16));
        if (F.shut && rt.t - (F.shutT ?? rt.t) > 24) st.hp = 0;
        if (st.hp <= 0) { st.hp = 0; st.alive = false; rt.bark('門が破れた'); }
      }
      if (st && !st.alive && !F.breached) {
        // 掛矢は耐久を直接減らすため、扉を倒す処理もここで呼ぶ。
        // 生死の印だけでは、閉じた板が通れる門口に残る。
        F.breached = true; this.gateRef(rt)?.fall?.(); this.breach(rt);
        // 先手は門の奥へ、二番手は門の内へ。二隊を同じ終点に重ねない。
        F.allies.forEach((g, i) => this.march(rt, g, i ? [MOUTH, FRONT, INSIDE] : [MOUTH, FRONT, INSIDE, INNER], 14));
      }
      // 自分が門を抜ければすぐ二の丸へ。閉まった門を時間だけで通過扱いにしない。
      const entered = F.allies.some((g) => { const c = this.centerOf(g); return c && Math.hypot(c.x - INNER.x, c.z - INNER.z) < 12; });
      // 門の部品が無い場合も、存在しない扉を通過の妨げにしない。
      const passable = !st || !st.alive || st.opened;
      if (passable && (Math.hypot(p.x - INNER.x, p.z - INNER.z) < 10 || Math.hypot(p.x - INSIDE.x, p.z - INSIDE.z) < 4 || (rt.t - F.stageT > 60 && entered) ||
          (rt.t - F.stageT > 90 && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 45))) this.go(rt, 4);   // 門の近くで詰まった時は進めるが、麓にいるだけで曲輪の戦いを始めない
    } else if (F.stage === 4) {
      // 12/24 03時 クラウド t07（act bot --mobile 描かず 0307 の1遊び目：段4『二の丸の曲輪で、火の中の城兵を討ち払う』が三十一秒・本人の討0 で済＝
      //   蒲生の先手が曲輪の城兵と新手を先に討ち尽くした。kaito 12/06「任務は本人がやらないと進まない」）：段4 で本人が二人討つまで、
      //   曲輪の城兵と新手へ本人の組でない味方の刃を三割半に（段2 の gan37・段6・7 の gan28 と同じ手。敵の数・強さ・本人の一太刀・段の上限は同じ・K1224GAN40・?k1224gan40=0 で前）
      if (F.s4K0 == null) F.s4K0 = rt.stats.kills;
      if (!K1224GAN40_OFF && !F._g40W) {
        F._g40W = true; const dmg0 = rt.army.damage;
        rt.army.damage = function (t, amount, src, opts) {
          if (F.stage === 4 && t && (t.group === F.nino || t.group === F.nino2) && src && !src.isPlayer && src.team !== t.team && !src.group?.isPlayerSquad && rt.stats.kills - (F.s4K0 ?? 0) < 2) amount *= 0.35;
          return dmg0.call(this, t, amount, src, opts);
        };
      }
      if (ninomaru.update(rt, K)) this.go(rt, 5);
    } else if (F.stage === 5) {
      // 熊井越中守が討たれれば落城（誰が討っても）。目標どおり、討つまでは勝ちにしない（kaito 三3・十1）
      const inHon = Math.hypot(p.x - HON.x, p.z - HON.z) < 13;
      const left = this.fighting(F.hon, HON, 24);
      F.honT = inHon && left <= 4 ? F.honT + dt : Math.max(0, F.honT - dt * 0.5);
      // 旗本が討ち減らされると、熊井は馬を寄せて自ら斬って出る（本丸で討死した伝え。奥に籠って待たせない）
      // 旗本を割って届けば最初から討てる。旗本が減るか百秒で自ら斬って出る。
      // 11/18 17:35 持ち主（act bot 1721：段5で「本丸へ攻め入り、熊井越中守を討つ」のまま四十五秒なにも起きない、が二度）：四十秒で郷成が先を見せる（熊井が自ら出る百秒までの間）
      // 12/23 04時 クラウド t07（act bot --mobile 2026-12-23-0444 の 201秒★★：段5 の十一秒目、本丸への道の途中 (-23,18) の行き先に着いて六秒、本丸は二十九m 先で二十m 内に敵0）：
      //   段5 の初めでも、本丸の外で二十m 内に敵0 のまま四秒なら、郷成の声（本丸の冠木門から入れ）を四十秒待たずに今出す（台詞だけ・兵の数と強さは同じ・?k1223gan30=0 で前）
      if (!K1223GAN30_OFF && !F.honSay && !inHon) {
        const calm = !rt.army.nearestEnemy(rt.player.u, 20, (o) => !o.fleeing && !o.isStruct && !o.woundOut);
        F._g30T = calm ? (F._g30T ?? rt.t) : null;
        if (F._g30T != null && rt.t - F._g30T > 4) { F.honSay = true; rt.say('蒲生郷成', '本丸の冠木門から入れ。熊井は内におる', 3); }
      }
      if (!F.lastStand && !F.honSay && rt.t - F.stageT > 40) { F.honSay = true; rt.say('蒲生郷成', inHon ? '熊井は旗本の奥じゃ。旗本を突き崩せ' : '本丸の冠木門から入れ。熊井は内におる', 3); }
      const g20 = !K1212GAN20_OFF && !F.lastStand && Math.hypot(p.x - HON.x, p.z - HON.z) < 11 && !rt.army.nearestEnemy(rt.player.u, 20);
      // 12/12 19:40 UTC クラウド t07（act bot --mobile 1929 の1遊び目：段5 の九十秒目 409秒に「行き先」の印に着いて六秒、任務札も台詞も変わらず二十m 内に敵0＝★）：
      //   段5 が六十秒を過ぎ、本人が本丸の三十五m 内で二十m 内に敵がいないまま六秒たてば、本丸の守り（名の無い者）の近い三人が本人へ斬って出る（兵の数と強さは同じ・?k1212gan24=0 で前）
      // 12/12 21:45 UTC クラウド t07（act bot --mobile 2134 の1遊び目 479秒：段5 で熊井が自ら出た〔出〕後、本人が本丸の内 (0,-6) で六秒敵0・熊井は三十八m 先 (24,-30) で動かず＝★★）：
      //   熊井が名乗って出た後は、段5 の六十秒を待たず同じ手（近い三人が斬って出る）を使う（?k1212gan27=0 で前）
      if (!K1212GAN24_OFF && (rt.t - F.stageT > 60 || (F.lastStand && !K1212GAN27_OFF)) && rt.player.u.alive && !(F._g24At > rt.t) && Math.hypot(p.x - HON.x, p.z - HON.z) < 35) {
        F._g24At = rt.t + 3;
        const me = rt.player.u;
        if (rt.army.nearestEnemy(me, 20)) F._g24Q = 0;
        else if ((F._g24Q = (F._g24Q || 0) + 1) >= 2) {
          F._g24Q = 0;
          const d2 = (o) => (o.pos.x - me.pos.x) ** 2 + (o.pos.z - me.pos.z) ** 2;
          const cand = F.hon.units.filter((o) => o.alive && !o.fleeing && !o.name && !o.woundOut).sort((x, y) => d2(x) - d2(y)).slice(0, 3);
          for (const o of cand) { o.target = me; o.atk = null; o.aiT = 0.3; o.moveTo = { x: me.pos.x, z: me.pos.z }; }
          if (cand.length && !F._g24Say) { F._g24Say = true; rt.army.play('eshout', cand[0].pos, 1.2); rt.say('蒲生郷成', '本丸の守りが出て来たぞ！　討ち払え！', 3); }
        }
      }
      if (!F.lastStand && (F.honT >= 4 || rt.t - F.stageT > 100 || g20)) { F.lastStand = true; if (!F.kumaiBack) F.hon.aggro = 40; rt.say('熊井越中守', '秋月の城、ただでは渡さぬ！', 3); }
      // 11/18 15:30 持ち主（描かずの通し：熊井が寄せ手を追って本丸の外 (31,-17)・(-1,-29) へ出、本丸の内の本人は百三十秒〜時切れまで届かず歩き回った・act bot でも段5が三百六十秒）：
      //   熊井が本丸から十六m より外へ出たら、本丸の守りの追う幅を六m に絞って持ち場（本丸）へ戻し、十m 内へ戻れば元の幅へ（本丸で討死した伝えの通り、本丸を離れない）
      if (!(F.kumaiAt > rt.t)) {
        F.kumaiAt = rt.t + 1;
        // 11/19 クラウドさ（Opus 宛て・act bot POSLOG：段5で本人へ一太刀三十八を入れていたのは本丸の守りでなく、共通の旗本の輪（taisho_guard.js・名の無い組）が熊井の周りに足した侍だった。
        //   本丸の守りより重い床のまま命30→6・百→65 を一太刀で削った）：熊井の旗本の輪は本丸の守りと同じ重さ（打ち込み六割強＝床もそれに従う）に揃える
        for (const g of rt.army.groups) if (g.team === 1 && g.taishoGuard && g.dmgMult == null) g.dmgMult = F.hon.dmgMult ?? 0.62;
        const ku = F.hon.units.find((u) => u.name === '熊井越中守' && u.alive);
        if (ku && !K1213GAN31_OFF) { const pu = rt.player.u; ku.heroWaitS = pu.alive && Math.hypot(pu.pos.x - ku.pos.x, pu.pos.z - ku.pos.z) > 40 ? 1e6 : 180; }   // 上の K1213GAN31：遠い間は待ちを切らさない
        // 11/19 k365-cloud-41（描かずの通し：熊井が自ら出てから討たれるまで百二十秒、台詞が一つも無かった）：命の減りに合わせて二言
        if (ku && F.lastStand && ku.maxHp) {
          const r = ku.hp / ku.maxHp;
          if (!F.kuSay1 && r < 0.6) { F.kuSay1 = true; rt.say('熊井越中守', '秋月の家は鎌倉の世から続く……この城、一日で明け渡せるものか！', 3.5); }
          else if (F.kuSay1 && !F.kuSay2 && r < 0.3) { F.kuSay2 = true; rt.say('蒲生郷成', '越中守の足が止まった。今ぞ、囲んで突け！', 3); }
        }
        const kd = ku ? Math.hypot(ku.pos.x - HON.x, ku.pos.z - HON.z) : 0;
        // 11/18 16:30 持ち主（act bot 1610 の661秒：熊井が本丸の外 35m で前田勢に討たれ、本丸の本人は二百七秒待った）：本丸の守りが二人以下になると
        //   army_think の「生き残り一人二人は三十二m の敵へ出る」で、絞った追う幅を越えて外の寄せ手へ駆けた。戻す間はその決まり（近い敵へ必ず出る）を止める（noEngage）。
        //   二十m より外で三m 内に敵がいなければ、毎秒狙いを外して本丸へ向かせる
        // 11/18 18:05 持ち主（act bot 696秒の回：段5が四百三十七秒・討ち取り12）：本丸で熊井に届かぬまま長引く時がある。
        //   段5が百五十秒を越えたら、熊井が旗本を離れて本人へ自ら斬り掛かる（本丸で討死した伝え・待たせない）。本丸へ戻す決まりはここで止める
        const me = rt.player.u;
        // 11/21 08:45 持ち主（act bot 589秒：本丸の守りが二人まで討たれても熊井は北の外 (6,-18) で前田勢と斬り合い、本丸の内の本人は二百秒待った）：旗本が四人を切れば百五十秒を待たず斬って出る
        // 本丸まで来た寄せ手を長く待たせず、名乗りを上げた熊井が自ら迎え撃つ。
        if (ku && me.alive && Math.hypot(me.pos.x - HON.x, me.pos.z - HON.z) < 30 && (rt.t - F.stageT > 150 || F.lastStand || (rt.t - F.stageT > 30 && F.hon.units.filter((u) => u.alive).length <= 4))) {
          if (!F.kumaiCharge) { F.kumaiCharge = true; F.kumaiChargeT = rt.t; F.kumaiBack = false; F.hon.noEngage = false; F.hon.aggro = 40; rt.say('熊井越中守', 'もはやこれまで。そこの者、わしが相手じゃ！', 3); }
          const md = Math.hypot(ku.pos.x - me.pos.x, ku.pos.z - me.pos.z);
          // 本人が本丸の塀の外なら、熊井は南西の口から出て行く（塀を突き抜けて詰まらない）
          const out = Math.hypot(me.pos.x - HON.x, me.pos.z - HON.z) >= 15 && Math.hypot(ku.pos.x - HON.x, ku.pos.z - HON.z) < 16;
          // 11/18 20:10 持ち主（POSLOG 510秒の回：熊井が本丸の北東の外 (24〜29,-14) で前田勢と斬り合い、北西の外の本人へ塀を突き抜けて向かい八十秒届かず）：
          //   熊井が本丸の外の北東の半分にいて本人が遠ければ、搦手の口（国見岩の南）から本丸へ戻り、小屋の北を回って内を通る
          const kin = ku.pos.x > ku.pos.z && kd > 13 && md > 6 ? kuInWay(ku.pos, kd) : null;
          if (kin) { ku.target = null; ku.atk = null; ku.aiT = 0.3; ku.moveTo = kin; }
          else if (md < 14 && !out) { ku.target = me; ku.moveTo = null; } else { ku.target = null; ku.atk = null; ku.aiT = 0.3; ku.moveTo = out ? { x: HON_ENTRY.x * 1.4, z: HON_ENTRY.z * 1.4 } : { x: me.pos.x, z: me.pos.z }; }
          // 11/21 K582（act bot 1080秒の時切れ）：将の考え（officer.js）が毎回本丸の守りの塊の後ろへ引き戻し、熊井が北の外 (5,-47) に止まった。行き先と相手を握らせる
          const oh = ku.officerHold || (ku.officerHold = { to: null, tgt: null });
          oh.to = ku.moveTo; oh.tgt = kin ? null : ku.target;
        } else if (ku && kd > 16 && !F.kumaiBack) { F.kumaiBack = true; F.hon.aggro = 6; F.hon.noEngage = true; }
        else if (F.kumaiBack && (!ku || kd < 10)) { F.kumaiBack = false; F.hon.noEngage = false; F.hon.aggro = F.lastStand ? 40 : 8; }
        if (ku && F.kumaiBack && (kd > 20 || !F.kumaiBackT) && !rt.army.nearestEnemy(ku, 3)) { F.kumaiBackT = 1; ku.target = null; ku.atk = null; ku.aiT = 0.3; ku.moveTo = ku.pos.x > ku.pos.z && (kd > 15.5 || hutLx(ku.pos) > 2) ? kuInWay(ku.pos, kd) : F.kumaiHome || (F.kumaiHome = { x: HON.x - 5, z: HON.z - 4 }); }
        // 11/21 23:35 持ち主（K582・act bot 1080秒の時切れ：段5で本人が二の丸の門 (-54,59) に止まり七百六十秒、熊井は本丸に残った／525秒の回：本人 (0,-6)・熊井 (11,-11) が二百六十秒動かず）：
        //   段5が三百秒を越えても熊井が残れば、囲む前田・蒲生の兵の手で熊井は十秒ごとに深手を負う（本丸で討死した伝え・時切れで終わらせない）。三百九十秒を越えれば討死
        // 11/22 03:00 クラウド t07（K582・act bot --mobile 707秒＝十分越え：段5が407秒から三百秒、熊井の十五m に前田勢が百九十二秒立ったまま）：
        //   網を早める。段5が二百秒（戦が四百七十秒を越えていれば段5の九十秒）で深手が始まり、二百七十秒（戦が五百六十秒を越えていれば段5の百二十秒）で討死
        // 11/22 15:15 クラウド t07（K582・act bot --mobile 448・419秒の二戦：段5が二百二十〜二百五十秒、本人が熊井の二十七〜四十六m で百二十〜百八十六秒待ち、最後は網で味方が討った）：
        //   網をさらに早める。段5の百六十秒で深手が始まり、二百二十秒で討死（戦が四百七十秒・五百六十秒を越えた時の早めはそのまま）
        const s5 = rt.t - F.stageT;
        if (ku && (s5 > 160 || (el > 470 && s5 > 90)) && !(F.kuEndAt > rt.t)) {
          F.kuEndAt = rt.t + 10;
          // 塀の向こうや遠くの寄せ手を、熊井を囲んだ兵として数えない。
          const src = rt.army.nearestEnemy(ku, 6, (v) => !v.isStruct && !v.fleeing && !v.woundOut && Math.abs(v.pos.y - ku.pos.y) < 3 && !rt.army.wallBetween(ku.pos, -1, v.pos)) || null;
          // 実際に届く寄せ手がいない時は、熊井がひとりで倒れない。
          if (src) {
            if (!F.kuEndSay) { F.kuEndSay = true; rt.say('蒲生郷成', '熊井は手負いじゃ。囲んで討ち取れ！', 3); }
            rt.army.damage(ku, s5 > 220 || (el > 560 && s5 > 120) ? ku.hp + 1 : Math.max(1, ku.maxHp * 0.15), src);
          }
        }
      }
    }
  },
  // 城そのものが武器：坂を登る間と、閉まった門の前では、二の丸の塀の上から石を投げ落とす（門を破るまで。kaito 十3）。
  //   字は出さず、弧を描いて落ちる石・音・当たった味方の崩れで分からせる。石は三つを使い回す
  stones(rt, dt) {
    const F = rt.flags, p = rt.player.u.pos, W = rt.world;
    const stones = F.stones;
    if (!F.stoneWarmHid && rt.t > 1) { F.stoneWarmHid = true; for (const s of stones) if (s.warm && !s.on) s.mesh.visible = false; }   // 作り置きの石を隠す（下ごしらえは読み込みで済んだ）
    for (const s of stones) {
      if (!s.on) continue;
      s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      if (s.landed) { if (s.t > s.dur + 2.5) { s.on = false; s.mesh.visible = false; } continue; }
      s.mesh.position.set(s.ax + (s.bx - s.ax) * k, s.ay + (s.by - s.ay) * k + Math.sin(k * Math.PI) * 2.5, s.az + (s.bz - s.az) * k);
      s.mesh.rotation.x += dt * 9; s.mesh.rotation.z += dt * 5;
      if (k >= 1) {
        s.landed = true;
        rt.army.play('knock', { x: s.bx, z: s.bz }, 0.9);
        rt.army.forNear(s.bx, s.bz, 1, (u) => { if (u.alive && u.team === 0 && !u.invuln && !u.isStruct && !(u.isPlayer && u.hp < u.maxHp * 0.6)) rt.army.damage(u, u.isPlayer ? 4 : 11, null, { kind: 'rock' }); });
        // 11/19 クラウドさ（Opus 宛て・act bot：段3で閉まった門の前に立つ本人へ石が一つ七ずつ二十五秒で命74→41、そのまま二の丸の城兵に斬られて倒れる型）：石で本人の命を六割より下げない（石は怖さを見せる物。討つのは城兵）
      }
    }
    if (F.ending || rt.t < (F.stoneAt || 0)) return;
    const st = this.gateStruct(rt);
    if (!st || !st.alive || st.opened || (F.stage !== 1 && F.stage !== 3)) return;
    // 本人が後方にいても、門へ登った寄せ手には石が来る。城の外の兵だけを狙う。
    const range = F.stage === 1 ? 34 : 30;
    let aim = null, dG = range;
    for (const u of rt.army.units) {
      if (!u.alive || u.team !== 0 || u.isStruct || u.civ || u.invuln || u.fleeing || u.woundOut || wantInside(u.pos)) continue;
      const d = Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z);
      if (d < dG) { aim = u.pos; dG = d; }
    }
    if (!aim) return;
    // 本人も射程内なら従来どおり周りの味方と狙いを分ける。
    const pu = rt.player.u;
    if (pu.alive && !pu.invuln && !wantInside(p) && Math.hypot(p.x - GATE.x, p.z - GATE.z) < range) {
      aim = p; dG = Math.hypot(p.x - GATE.x, p.z - GATE.z);
    }
    F.stoneAt = rt.t + (dG < 20 ? 2.2 : 3.6) + Math.random() * 1.5;
    let stone = stones.find((q) => !q.on);
    if (!stone) {
      if (stones.length >= 3) return;
      if (!STONE_GEO) { STONE_GEO = rockShape(0.42); STONE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8c8579, roughness: 1, flatShading: true }); }   // 11/8 critic60 t07（八1）：白い小さな玉でなく、角のある灰褐色の割り石の大きさに
      stone = { mesh: new THREE.Mesh(STONE_GEO, STONE_MAT) }; stone.mesh.castShadow = true;
      rt.scene.add(stone.mesh); stones.push(stone);
    }
    // 狙いの周りの寄せ手にも振り分ける。城内へ抜けた者へ塀越しに投げない。
    let tx = aim.x, tz = aim.z;
    if (Math.random() > 0.35) rt.army.forNear(aim.x, aim.z, 8, (u) => { if (u.team === 0 && u.alive && !u.isPlayer && !u.isStruct && !u.civ && !u.invuln && !u.fleeing && !u.woundOut && !wantInside(u.pos) && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < range && Math.random() < 0.3) { tx = u.pos.x; tz = u.pos.z; } });
    tx += (Math.random() - 0.5) * 2.4; tz += (Math.random() - 0.5) * 2.4;
    const src = pt((Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 9), -0.8);
    if (!ueNiHito(rt, 1, src.x, src.z)) return;   // 12/31 kyou6 K432：塀の内に投げる者が居る間だけ
    const ay = W.heightAt(src.x, src.z) + 3;
    Object.assign(stone, { on: true, landed: false, t: 0, dur: 0.9 + Math.min(1.2, Math.hypot(tx - src.x, tz - src.z) / 40), ax: src.x, ay, az: src.z, bx: tx, by: W.heightAt(tx, tz) + 0.25, bz: tz });
    stone.mesh.visible = true; stone.mesh.position.set(src.x, ay, src.z);
    rt.army.play('eshout', { x: src.x, z: src.z }, 0.6);
  },
  // 大手の坂の筋（麓 → 門の外の口）で、何 m 登ったか・その所
  along(x, z) {
    const R = APPROACH;
    let best = Infinity, at = 0, acc = 0;
    for (let k = 1; k < R.length; k++) {
      const [ax, az] = R[k - 1], [bx, bz] = R[k], L = Math.hypot(bx - ax, bz - az);
      const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L), 0, 1);
      const d = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
      if (d < best) { best = d; at = acc + t * L; }
      acc += L;
    }
    return at;
  },
  roadAt(m) {
    const R = APPROACH;
    let left = Math.max(0, m);
    for (let k = 1; k < R.length; k++) {
      const [ax, az] = R[k - 1], [bx, bz] = R[k], L = Math.hypot(bx - ax, bz - az);
      if (left <= L) return { x: ax + (bx - ax) * left / L, z: az + (bz - az) * left / L };
      left -= L;
    }
    const e = R[R.length - 1]; return { x: e[0], z: e[1] };
  },
  gateRef(rt) { return rt.siegeKit?.kits?.[0]?.gate || null; },
  onKill(rt, v) {
    const F = rt.flags;
    // 門や塀、町の者を総勢の討死に数えない（残人数の分母と揃える）。
    if (!v.isStruct && !v.civ) { if (v.team === 1) F.ek++; else if (v.team === 0) F.ak++; }
    // 討たれた相手を見続けず、次の思考で生きた敵か持ち場へ向き直る。
    for (const u of rt.army.units) if (u.alive) {
      if (u.target === v) { u.target = null; u.aiT = 0; }
      if (u.atk?.target === v) { u.atk = null; u.aiT = 0; }
      if (u.swing?.target === v) { u.swing = null; u.aiT = 0; }
      if (u.watch === v) { u.watch = null; u.aiT = 0; }
    }
    // 主人公の固定した狙いは兵の target とは別。残すと次の敵にも死者の方を向く。
    const p = rt.player;
    if (p.lock === v) { p.lock = null; p.wheelAcc = 0; }
    if (p.aimed === v) { p.aimed = null; p.aimT = 0; }
  },

  win(rt) {
    const F = rt.flags; if (F.ending) return; F.ending = true;
    // 終了後は石を更新しないため、投石を宙に残さない。
    for (const s of F.stones) { s.on = false; s.mesh.visible = false; }
    rt.unmark('t07');
    rt.award((t) => { t.main = true; t.special = { label: '岩石城を一日で落とした', pts: 20 }; }, '熊井越中守を討ち、本丸を取った');
    rt.objDone('s' + Math.max(5, F.stage || 5)); rt.setPhase('end');
    rt.banner('岩石城、落城', '一日で落ちた');
    // 11/19 クラウド29（司令塔の決め：城攻めの終わりの絵）：落城の後、味方の組が旗の下に集まり三度の勝鬨（army.celebrate＝本物の兵・字は出さない）
    rt.after(4, () => { if (!rt.over) rt.army.celebrate(rt.player.u.team); });
    rt.player.u.invuln = true;
    rt.say('蒲生郷成', '本丸は取った！　本丸に旗を立てよ', 3.5);   // K652②：熊井の討死の声は⑥の始めへ
    // 本丸に蒲生の旗が立ち、本丸の小屋に火が掛かる（火を放って一気に畳みかけた伝え）。残る城兵は崩れて搦手の方へ落ちる
    // 共通の設営で加わる櫓の守りも含める。撃ち止めだけでは持ち場に残って斬り合いを続ける。
    for (const q of rt.army.groups) if (q.team === 1) {
      q.fire = false;
      if (q.routed || !q.count) continue;
      // 11/28 13:20 UTC クラウド t07（K582・act bot --mobile 583秒「崩れた部隊が、また戦っている」二の丸から押し上がる秋月勢・矢倉から降りた秋月勢）：
      //   退きの下知（retreat）のまま続きの段の始めで routed にされ、背を向けるまでの一瞬に兵が狙いを拾い直した。落城の所でその場で背を向けさせる（櫓の上の兵だけの組は足場に留めて撃ち止め）
      if (q.units.every((u) => !u.alive || u.perch)) { q.order = 'hold'; q.focus = null; q.noEngage = true; for (const u of q.units) if (u.alive) { u.target = null; u.atk = null; } continue; }
      q.noRout = false; q.routed = true; q.order = 'flee'; q.fleeSet = true; q.fleeDir = { x: 0.7, z: -0.7 }; q.morale = 0; q.focus = null; q.path = null; q.dest = null;
      for (const u of q.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; }
      rt.army.routStep(q, 0);
    }
    rt.after(0.8, () => {
      try { for (const [x, z] of [[-3, 3], [3, -2], [-8, -4]]) rt.scene.add(nobori(rt.world, x, z, 'sashi:tsuru:#ece6d6:#201f1c', 6)); } catch (e) { console.warn(e); }
      try { rt.world.addFire(6, -6, { size: 2.6, blackSmoke: true }); } catch (e) { console.warn(e); }
      sfx('obj', 0.6);
    });
    rt.after(3.4, () => { try { rt.world.addFire(5, 9, { size: 2, blackSmoke: true }); } catch (e) { console.warn(e); } });
    // 11/18 見回り k365-cloud-21（act bot 317秒）：勝った後、本人の組十四人が follow のまま立ち止まった本人の所 (-12,-12) へ重なった。
    //   本丸の口の前で列に構えさせ、落城の余韻を一つ所に固まった塊で見せない（本能寺の締めと同じ hold の手）
    //   11/18 15:15 持ち主（act bot 391秒 end：十人が (-12,-5) の一点に重なって止まった）：組ごとに持ち場をずらし、横一列（yari）に構えさせる
    (rt.squadGroups || []).forEach((g, i) => {
      g.order = 'hold'; g.anchor = { x: HONF.x + 2 + i * 4, z: HONF.z - 2 - i * 3 }; g.formation = 'yari'; g.dest = null; g.path = null; g.focus = null; g.aggro = 6;
      // 直前の追撃や門への移動を残すと、整列の下知より古い行き先に集まり続ける。
      for (const u of g.units) if (u.alive && !u.isPlayer) { u.moveTo = null; u._farWant = null; u.target = null; u.aiT = 0; }
    });
    // 落城後、先手が行き先の無い攻撃のまま残らないよう、その場で隊列を整える。
    for (const g of [...F.allies, F.maeda]) if (g && !g.routed && g.count && !(rt.squadGroups || []).includes(g)) {
      const c = this.clusterCenterOf(g);   // 塀で割れた隊の真ん中を塀の上にしない（12/05 12:05）
      if (c) g.anchor = { x: c.x, z: c.z };
      g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; g.formation = 'yari'; g.aggro = 6;
    }
    rt.after(4, () => rt.say('前田利勝', 'この岩山が一日か。秋月も肝が冷えたであろう', 3));
    rt.after(7.6, () => rt.say('蒲生氏郷', '殿下に申せ。秋月は降りましょう', 3));
    // 余韻：山じゅうの尾根に豊臣の旗・本陣から「九州を南へ」（t07_ganjaku/rakujo.js）
    // finish を先に呼ぶと over が立ち、後から届く声が共通の say で消える。
    // 共通の締め待ちに預け、旗・火・使番を見届ける三十秒は操作と声を残す。
    rt.after(8, () => { rakujo.play(rt); });
    rt._closing = { at: rt.t + 36, info: { scriptedEnd: true }, delay: 0 };   // 11/19 k41：余韻に一夜城（rakujo 27秒）を足し 30→36
  },
  lose(rt) {
    const F = rt.flags; if (F.ending) return; F.ending = true;
    for (const s of F.stones) { s.on = false; s.mesh.visible = false; }
    rt.unmark('t07');
    rt.objFail('s' + Math.max(1, F.stage || 1)); rt.tracker.main = false; rt.setPhase('end');
    rt.banner('日が沈んだ', '岩石城は落ちなかった');
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true, failureReason: '日が沈むまでに本丸の熊井越中守を討てなかった' }, 6);
  },
};

// 11/21 cloud-08（章の通し）：本人は徒歩で（通しの足軽大将は馬上のまま坂・塀へ入り、止まる・囲まれる。山中城と同じ）
t07_ganjaku.playerOnFoot = true;
t07_ganjaku.sides = { a: { name: '豊臣勢', mon: 'toyotomi' }, b: { name: '秋月方（島津方）', mon: 'nadeshiko', faction: 'akizuki' } };
// 上に出す総勢（docs/battle_learn/t07_ganjaku.md：攻め手の蒲生・前田の隊はおよそ五千、城兵は三千）
t07_ganjaku.force = (rt) => {
  // 二の丸の城兵と新手を足した後も、生きた城兵が残るうちに零にしない。
  // 討死一人を固定の三十人に換算せず、場の生存者と討死の比で総勢を減らす。
  let a = 0, b = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.isStruct || u.civ) continue;
    if (u.team === 0) a++; else if (u.team === 1) b++;
  }
  // 新手も初めの総勢の内。出場によって討死済みの人数まで戻さない。
  // 段の再開では flags と一緒に戻るため、やり直す前の損害を持ち越さない。
  const F = rt.flags;
  // 11/18 クラウド kaito2（K365 両軍の人数）：攻め手の数を場の生存者の比で出すと、退いた・片付けた味方まで討死に数え、7分で 5,000→2,143 と半分を失って見えた（史実の寄せ手の損は少ない）。攻め手は討死一人を八人に
  F.forceA = Math.min(F.forceA ?? 5000, Math.max(0, 5000 - (F.ak || 0) * 8));
  void a;
  F.forceB = Math.min(F.forceB ?? 3000, b ? Math.ceil(3000 * b / (b + (F.ek || 0))) : 0);
  return { a: F.forceA, a0: 5000, b: F.forceB, b0: 3000 };
};
// 右上の①〜④（stages.js と同じ字）。段の長さは本丸の斬り合いで延びるので、目標ごとの時切れの ✕ は付けない
t07_ganjaku.goals5 = () => (STAGES.t07_ganjaku || []).map((s, k) => ({ kind: 'stage', k, text: s[0], sec: 1e6,
  check: (rt) => (rt.flags.stage || 0) > k + 1 || (!!rt.flags.ending && rt.tracker?.main !== false) }));
t07_ganjaku.date = () => '天正十五年四月一日　初夏';
t07_ganjaku.history = '天正十五年（1587）四月一日。九州へ入った豊臣秀吉の本隊は、秋月種実の持ち城である豊前の岩石城を攻めた。秀吉は馬ヶ岳に陣を置いて岩石山には来ず、養子の羽柴秀勝を大将に、蒲生氏郷が大手から、前田利勝（のちの利長）が搦手から攻めた。攻め手はおよそ五千。\n城は岩石山（四百五十四メートル）の頂にあり、大きな岩が天然の守りになる険しい山城だった。秋月方の城兵はおよそ三千、大手を芥田悪六兵衛、搦手を城将の熊井越中守が守ったと伝わる。未明に攻め懸かり、鉄砲を絶え間なく撃ちかけて、城は日の暮れる前に落ちた。城兵の四百ほどが討たれ、熊井越中守も討死した。\n堅い城がたちまち落ちたことで、秋月種実は益富城を捨てて古処山へ退き、やがて戦わずに降った。豊臣軍の九州の進撃は一気に速まった。';

// bot の頭：近い敵を突き、段の行き先へ。門が閉まった時は門を打つ
t07_ganjaku.botBrain = (b, inp, { goTo }) => {
  inp.quickCmd = null;
  const F = b.flags, p = b.player, u = p.u;
  // 12/19 16:50 UTC クラウド t07（act bot --mobile 1542 の582秒〔失〕・1642 の逆寄せ 704〜799秒 本人と波の間 41〜57m・討1）：この頭は段8 の行き先 (-22,27) へ
  //   向かい続け、続きの段（b_depth）の行き先も逆寄せの波も見ていなかった（本人は (-27,26) の塀へ押し当て続けた）。続きの段の間は共通の段の頭（depthBot）、
  //   逆寄せの波の間は波の一番近い兵（jikanPin）へ寄って突く（bot だけ。人の遊び・敵・傷は同じ・?k1219gan13=0 で前）
  if (!K1219GAN13_OFF && u.alive && !b.over && jikanOn(b)) {
    inp.leftPressed = false; inp.k.delete('KeyW');
    if (u.hp < u.maxHp * 0.3) return;
    const e = b.army.nearestEnemy(u, 9, (o) => !o.fleeing && !o.isStruct && !o.noTarget && !o.invuln && o.type !== 'dummy' && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos)) || jikanPin(b)?.unit;
    if (e) { const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (d > 2.6) goTo(p, inp, e.pos.x, e.pos.z, 2); else { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (Math.random() < 0.5) inp.leftPressed = true; } }
    return;
  }
  if (!u.alive || F.ending) return;
  // 12/19 22時 クラウド t07（act bot --mobile 2203 の1遊び目 684秒〔失〕：段8 の印『矢倉の下』(-22,27) の窪み (-22,26) に本人が入り込み、
  //   続きの段の行き先（麓の物見 (34,29)・木戸の伏兵 (80,35)・持ち場）へ百秒動けず、持ち場の段で K780『持ち場の務めを果たせず』。達成した遊びでも同じ窪みで三十秒止まった）：
  //   続きの段の間に窪み（矢倉の下の六m 内）にいて行き先が十二m より遠ければ、来た筋の (-15,16) へ一度出てから向かう（bot だけ・?k1219gan23=0 で前）
  if (!K1219GAN13_OFF && F.dp?.on && !F.botRest) {
    const dg = F.dp.cur && (F.dp.cur.goal || F.dp.cur.at);
    if (!K1219GAN23_OFF && dg && Math.hypot(u.pos.x + 22, u.pos.z - 26) < 6 && Math.hypot(dg.x - u.pos.x, dg.z - u.pos.z) > 12) { inp.leftPressed = false; goTo(p, inp, -15, 16, 1.5); return; }
    // 12/20 01時 クラウド t07（act bot --mobile 描かず 0107 の1遊び目 765秒〔失〕K780：続きの段『北の谷へ落ちる城兵を追い立てよ』で本人が窪み (-24,26) に命百のまま四十秒、
    //   振り続けて（kesa）討0。共通の段の頭は十四m 内の一番近い敵を高さ・塀を見ずに選び、岩の上・塀の向こうの兵へ空を振っていた）：
    //   この戦の続きの段では、高さ三m 内・塀を挟まない敵だけを狙う（routeFight・田野・沢山と同じ）。窪みにいて三m 内に届く敵が無ければ、行き先が近くても (-15,16) へ一度出る
    //   （bot だけ・人の遊び・兵の数と強さは同じ・?k1220gan25=0 で前）
    if (!K1220GAN25_OFF) {
      if (F.dp.ctx && !F.dp.ctx.routeFight) F.dp.ctx.routeFight = true;
      if (Math.hypot(u.pos.x + 22, u.pos.z - 26) < 6 && !b.army.nearestEnemy(u, 3, (o) => !o.fleeing && !o.isStruct && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos))) { inp.leftPressed = false; goTo(p, inp, -15, 16, 1.5); return; }
    }
    // 12/23 17時 クラウド t07（act bot --mobile 描かず 1313 の 676秒〔失〕K780：続きの段『北の谷へ落ちる城兵を追い立てよ』で本人が本丸の東の縁 (20,7)
    //   （巨岩 (23.7,5.3)(21.6,12) の間の袋）に命百のまま四十秒止まった。gan23・gan25 は矢倉の下の窪みだけを見ていた）：続きの段で東の袋（x>|z|・十六m半〜三十m）にいて
    //   まっすぐの筋が袋の岩に掛かる時は、描かずで歩けると当てた筋＝塀と岩の間 (19,1) → 岩の北 (23,-6) → 岩の北の端の外 (31,-7)（岩の東の奥からは (31,-7) へ直に）を通す。
    //   二秒半で四十cm も進まなければ一秒半だけ (18,4) へ外す（bot だけ・?k1223gan31=0 で前）
    // 12/23 18時 クラウド t07（17時の照らしの残り①『北の谷』の段で (21,2)〜(20,2) に二十秒止まり）：描かずの当て（_gan_eastprobe.mjs・始めの六十秒の止めを外して当て直し）で、
    //   (21,2)・(20,2) から北の谷の行き先へはまっすぐ歩ける（七秒で着く）。止まりの元は岩の掛かりの見方＝岩の縁を半m 広げて見ていたので、(21,2) では袋の筋へ回し (20,2) では外す、を
    //   行き来していた。岩の掛かりは岩の半径より三十cm 内に入る時だけにする（?k1223gan32=0 で前）
    if (!K1223GAN31_OFF && !K1219GAN9_OFF && dg) {
      const px = u.pos.x, pz = u.pos.z, rr = Math.hypot(px, pz), gx = dg.x - px, gz = dg.z - pz, L = gx * gx + gz * gz;
      if (px > Math.abs(pz) && rr > 16.5 && rr < 30 && !(px > 26 && pz < -4) && L > 4
        && EAST_ROCKS.some(([x, z, s]) => { const t = Math.max(0, Math.min(1, ((x - px) * gx + (z - pz) * gz) / L)); return Math.hypot(px + gx * t - x, pz + gz * t - z) < s + (K1223GAN32_OFF ? 0.5 : -0.3); })) {
        inp.leftPressed = false;
        const st = F._g31 || (F._g31 = { x: px, z: pz, t: b.t, off: -1 });
        if (b.t - st.t > 2.5) { if (Math.hypot(px - st.x, pz - st.z) < 0.4) st.off = b.t + 1.5; st.x = px; st.z = pz; st.t = b.t; }
        if (b.t < st.off) goTo(p, inp, 18, 4, 0.8);
        else if (px < 23 && pz > 1.5) goTo(p, inp, 19, 1, 1.2);
        else if (px < 23 && pz > -5) goTo(p, inp, 23, -6, 1.2);
        else goTo(p, inp, EAST_OUT.x, EAST_OUT.z, 1.5);
        return;
      }
    }
    depthBot(b, inp, goTo); return;
  }
  inp.leftPressed = false;
  inp.k.delete('KeyW');
  const gc = F.gamo.center();
  // 深手では味方の陰で回復を待つ。列に着いただけで再び突っ込み、討たれるのを防ぐ。
  // 一突きの床が命の三〜四割なので、四割五分で退く（三割五分では次の一突きで倒れた）
  if (u.hp < u.maxHp * (b.t < (F.botRestOff || 0) ? 0.25 : 0.45)) F.botRest = true;
  if (F.botRest && u.hp >= u.maxHp * 0.65) { F.botRest = false; F.botRestRoad = null; }
  // 11/19 cloud-08（中学生 1080秒の時切れ：段5で命44のまま坂の下 (-100,102) に七百秒留まり、命が戻らなかった）：二十五秒戻らなければ休みをやめて本丸へ向かう
  if (F.botRest) { if (!(u.hp <= (F.botRestHp ?? -1))) { F.botRestHp = u.hp; F.botRestT = b.t; } else if (b.t - F.botRestT > 25) { F.botRest = false; F.botRestRoad = null; F.botRestOff = b.t + 40; F.botRestHp = null; } }
  if (F.botRest) {
    // 追撃へ移っても門の外では坂を下る。前進する先手へ戻ると、深手のまま門前へ引き返してしまう。
    const onSlope = F.stage <= 2 || F.stage === 3 && gl(u.pos.x, u.pos.z)[1] > 7 && distToPolyline(u.pos.x, u.pos.z, APPROACH) < 12;
    // 坂では本人と先手の両方より下へ退く。先手が登り続けても、回復待ちの場所は上へ動かさない。
    // 門の内では城壁を横切らず、先手の列へ戻る。
    if (onSlope && !F.botRestRoad) {
      // 11/18 17:25 持ち主（act bot 210秒）：退いた先 (-68,73) が矢倉・門の櫓から二十余m で、命十一のまま十五秒射られ続けて倒れた。矢の届く三十四m の外まで坂を下る（六m ずつ・五度まで）
      let a = Math.min(t07_ganjaku.along(u.pos.x, u.pos.z), t07_ganjaku.along(gc.x, gc.z)) - 12, r = t07_ganjaku.roadAt(a);
      // 11/19 cloud-08（今の main で act bot 6戦中3倒れ：退く途中、物見櫓の守りと門の守りに二十〜三十二m から背を射られ続けた）：物見櫓の二つも数え、四十m の外まで下る
      const SHOOT = [YAGURA, GATE, { x: -98, z: 64 }, { x: -84, z: 54 }];
      for (let k = 0; k < 9 && SHOOT.some((q) => Math.hypot(r.x - q.x, r.z - q.z) < 40); k++) r = t07_ganjaku.roadAt(a -= 6);
      F.botRestRoad = r;
    }
    let cover = onSlope ? F.botRestRoad : gc;
    // 先手の中心も敵中なら、そこに立ち止まって回復を待たない。近い敵から離れ、塀を横切る退き方は避ける。
    const threat = b.army.nearestEnemy(u, 8, (o) => !o.noTarget && !o.isStruct && !o.fleeing && !o.perch && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
    if (threat && onSlope) {
      // 敵から真横に離れると、坂脇の巨岩や櫓で止まる。追われている間も大手道を下り続ける。
      const rear = t07_ganjaku.roadAt(t07_ganjaku.along(u.pos.x, u.pos.z) - 12);
      if (t07_ganjaku.along(rear.x, rear.z) < t07_ganjaku.along(cover.x, cover.z)) cover = F.botRestRoad = rear;
    } else if (threat) {
      const dx = u.pos.x - threat.pos.x, dz = u.pos.z - threat.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.1) {
        const rear = F.botCover || (F.botCover = { x: 0, y: 0, z: 0 });
        rear.x = u.pos.x + dx / d * 10; rear.z = u.pos.z + dz / d * 10; rear.y = u.pos.y;
        if (!b.army.wallBetween(u.pos, -1, rear)) cover = rear;
      }
    }
    if (Math.hypot(u.pos.x - cover.x, u.pos.z - cover.z) > 4) goTo(p, inp, cover.x, cover.z, 3);
    return;
  }
  const boss = F.hon.units.find((o) => o.name === '熊井越中守' && o.alive);
  // 11/18 20:10 持ち主（POSLOG 510秒の回：熊井が本丸の北東の外・本人が北西の外で、塀を挟んでまっすぐ向かい八十秒届かず）：
  //   熊井へまっすぐ行く筋が本丸の板塀（十五m）を跨ぐ時は、本丸の内（南西の口）へ入って待つ。熊井は内を通って本人へ来る
  const crossHon = (a, q) => { const dx = q.x - a.x, dz = q.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / L)); return Math.hypot(a.x + dx * t, a.z + dz * t) < 15.5; };
  const ur = Math.hypot(u.pos.x, u.pos.z), kr = boss ? Math.hypot(boss.pos.x, boss.pos.z) : 0;
  // 本人が内・熊井が北東の外なら、熊井が戻って来る小屋の北（KU_IN）で待つ（小屋と塀へまっすぐ詰まらない）
  const bossWay = boss && ur > 15 && kr > 15 && crossHon(u.pos, boss.pos) ? HON : boss && ur < 14.5 && kr > 15.5 && boss.pos.x > boss.pos.z ? KU_IN[1] : boss && boss.pos;
  const goal = !F.stage ? SPAWN : F.stage <= 1 ? MOUTH : F.stage === 2 ? F.meet : F.stage === 3 ? INNER : F.stage === 4 ? ninomaru.NINO : F.stage >= 8 ? { x: -22, z: 27 } : F.stage >= 7 ? HONF : boss ? bossWay : HON;   // K652② ⑦ は本丸の口
  // 坂で届かない敵（斜面の上下）と睨み合って止まらない：行き先へ十五秒近づけなければ、六秒は敵を構わず進む
  const gd = Math.hypot(u.pos.x - goal.x, u.pos.z - goal.z), pr = F.botProg || (F.botProg = { s: 0, d: Infinity, t: 0, skip: 0 });
  if (pr.s !== F.stage || gd < pr.d - 3) { pr.s = F.stage; pr.d = gd; pr.t = b.t; }
  else if (b.t - pr.t > 15 && gd > 8 && F.stage !== 2) { pr.skip = b.t + 6; pr.t = b.t; pr.d = gd; }
  const s67Bot = !K1219GAN21_OFF && (F.stage === 6 || F.stage === 7), s67L = s67Bot ? (F.stage === 6 ? F.koya : F.zan) || [] : [];
  const e = pr.skip > b.t ? null : b.army.nearestEnemy(u, F.stage === 2 ? 16 : F.stage === 3 ? 4 : 9, (o) => !o.noTarget && !o.isStruct && !o.fleeing && !o.perch && o.type !== 'dummy' && (F.stage > 3 || K1211GAN_OFF || !rimIn(o.pos)) && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos) &&
    // 11/18 16:35 持ち主（描かずの通し：段5で本人が本丸の北の塀の外 (8,24)〜(1,31) を百秒行き来）：本丸の板塀（solidSeg）は wallBetween に入らず、塀越しの守りを狙って塀に詰まった。塀の内と外が違う敵は、間近（二m半）でなければ狙わない
    //   11/18 18:20 持ち主（POSLOG：段5で本人が北の塀の外 (-1〜12, 25) を三百秒行き来・熊井に届かず563秒）：塀ぎわ（十五m の前後）の櫓の守りを外の敵と見て追い続けた。塀の外の本人は十七m 半より外の敵だけ、内の本人は十三m より内の敵だけを狙う
    (F.stage < 4 || (Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 15 ? Math.hypot(o.pos.x - HON.x, o.pos.z - HON.z) < 13 : Math.hypot(o.pos.x - HON.x, o.pos.z - HON.z) > 17.5) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2.5 || (s67Bot && s67L.includes(o.group))));
  // 12/19 22時 クラウド t07（act bot --mobile 2137 の四遊び：段7『本丸の口で、二の丸から押し上がる秋月の残りの手を討つ』が四遊びとも本人の討0・段6 も 0〜1）：
  //   bot の頭は本丸の内（十五m）にいると本丸の外の敵を狙わず、本丸の口 (HONF) で押し上がる手を見送り、小屋の衆も九m より先は待つだけだった（味方だけで減らして済）。
  //   段6・7 はその段の敵（小屋の衆・押し上がる手）なら塀の内外の縛りを外し、九m に居なければ二十五m 内の同じ高さ・塀を挟まない者へ寄る（bot だけ・兵と段の決まりは同じ・?k1219gan21=0 で前）
  const e67 = !e && s67Bot && pr.skip <= b.t ? b.army.nearestEnemy(u, 25, (o) => s67L.includes(o.group) && !o.fleeing && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos)) : null;
  const at = (q, r = 3) => {
    const way = honWay(u.pos, q, F.botHonWay || (F.botHonWay = { x: 0, z: 0 }));
    goTo(p, inp, way.x, way.z, way === q ? r : 1.5);
  };
  if (e67) { at(e67.pos, 2); return; }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.4) inp.k.add('KeyW');
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    return;
  }
  const nearTo = (q, r) => Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < r;
  // 12/05 13:20 UTC クラウド t07（act bot --mobile 825秒：深手で門の内 (-55,51) まで退いた後、門を抜けた印 botPast が残ったまま本丸へまっすぐ向かい、喰違の内の塀に三百五十秒当たり続けた）：門の筋へ戻ったら、もう一度喰違の筋を通す
  if (F.botPast && F.stage >= 4 && gl(u.pos.x, u.pos.z)[1] > -10 && !nearTo(INNER, 4)) F.botPast = false;
  if (F.stage <= 2 || (F.stage === 4 && F.botPast)) { at(goal, 3); return; }
  if (F.stage === 3) {
    // 退く敵の後ろから喰違の筋（門の前 → 門の内）を追う。閉まった門は打つ
    // 閉門時も先に味方を待ち、門前の角を回る。門へ直進すると脇の塀に当たり、孤立する。
    const mates = F.gamo.units.filter((o) => o.alive && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 10).length;
    if (!F.botIn && !F.tsukeiri && mates < 4 && b.t - F.stageT < 40) { at(MOUTH, 3); return; }   // 付け入った後は先手も門へなだれ込むので、門口で待たずに追う（夜50-41）
    if (!F.botFront && nearTo(FRONT, 3)) F.botFront = true;
    if (F.botFront && nearTo(INSIDE, 3)) F.botIn = true;
    // 坂から門前へ直進すると虎口の外塀に当たる。開門・閉門のどちらも外の口を経由する。
    if (!F.botFront && gateZone(u.pos.x, u.pos.z) === 'out') {
      const a = gl(u.pos.x, u.pos.z)[0];
      if (!(a > 3.8 && a < 15)) { at(MOUTH, 1.5); return; }
    }
    const st = t07_ganjaku.gateStruct(b);
    if (st && st.alive && !st.opened) {
      if (!F.botFront) { at(FRONT, 1.5); return; }
      const mx = (st.seg[0] + st.seg[2]) / 2, mz = (st.seg[1] + st.seg[3]) / 2;
      if (Math.hypot(mx - u.pos.x, mz - u.pos.z) > 2.2) { at({ x: mx, z: mz }, 1.6); return; }
      p.yaw = Math.atan2(mx - u.pos.x, mz - u.pos.z); inp.leftPressed = Math.random() < 0.6; return;
    }
    at(F.botIn ? INNER : F.botFront ? INSIDE : FRONT, 1.5); return;
  }
  // 本丸へは門の内（喰違の奥）を抜けてから向かう（門の脇の塀に詰まらない）
  if (!F.botPast) {
    if (nearTo(INNER, 4) || gl(u.pos.x, u.pos.z)[1] <= -12) F.botPast = true;
    else { at(t07_ganjaku.gatePin(b), 1.5); return; }
  }
  if (gd > 3) { at(goal, 2.4); return; }
  // 12/19 17:40 UTC クラウド t07（act bot --mobile 1717 ★★『突いても、なかなか当たらない』142回振り兵に当たった21回）：行き先（本丸の口・KU_IN・段7〜8 の待ち場）に
  //   着くと、敵がいなくても行き先の点へ向いて六割で振り続けていた（空を突く）。着いた所では、刃の届く三・二m に敵がいる時だけ振る（熊井へは今まで通り）（bot だけ・?k1219gan14=0 で前）
  if (!K1219GAN14_OFF && goal !== boss?.pos) {
    const f = b.army.nearestEnemy(u, 3.2, (o) => !o.fleeing && !o.isStruct && !o.noTarget && o.type !== 'dummy' && Math.abs(o.pos.y - u.pos.y) < 2.5 && !b.army.wallBetween(u.pos, -1, o.pos));
    if (f) { p.yaw = Math.atan2(f.pos.x - u.pos.x, f.pos.z - u.pos.z); inp.leftPressed = Math.random() < 0.5; }
    return;
  }
  p.yaw = Math.atan2(goal.x - u.pos.x, goal.z - u.pos.z); inp.leftPressed = Math.random() < 0.6;
};

// 11/18 20:40 持ち主（POSLOG 592秒の回：段5で本人が本丸の北の外 (-5,28) で避け足（庇）のまま二百秒・sta0）：塀の内の射手の矢に避け続け、口へ回れなかった。
//   段5で本丸の塀の外にいる間は避け足を足さず、口へ回るのを先にする（射手の本人への矢は三割）
t07_ganjaku.botNoCover = (b) => b.flags.stage === 5 && Math.hypot(b.player.u.pos.x - HON.x, b.player.u.pos.z - HON.z) > 15;
// 12/12 11:35 UTC クラウド t07（act bot --mobile POSLOG 1121：段1 で本人が 103秒 (-66,99) から塀の撃ち手を避ける横歩き（庇・いつも同じ側）を重ね、
//   坂の東 (-13,101) まで五十m 外れて百四十秒、門の口へ二十六m 内に入らず段1 が二百四十秒の打ち切り＝毎回五分（1109・1121 とも 298〜305秒）。
//   段1〜3 は避け足で大手の坂の筋から十m より外へ、しかも筋から遠ざかる側へは踏み出さない（bot だけ。人の遊び・敵・傷は同じ・?k1212gan11=0 で前）
const K1212GAN11_OFF = typeof location !== 'undefined' && /[?&]k1212gan11=0\b/.test(location.search);
t07_ganjaku.botCoverBlocked = (b, from, to) => {
  if (K1212GAN11_OFF || (b.flags.stage || 0) > 3) return false;
  const dt = distToPolyline(to.x, to.z, APPROACH);
  return dt > 10 && dt > distToPolyline(from.x, from.z, APPROACH);
};
// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(t07_ganjaku);
if (!K1219GAN13_OFF) t07_ganjaku.botDuringEnding = (b) => jikanOn(b);   // 逆寄せの波の間は締めでも上の頭を回す（天王寺と同じ）

// 段のファイルへ渡す物（t07_ganjaku/*.js）
const K = {
  GATE, SPAWN, HON, TEXT,
  foe: (name, at, list, o = {}) => {
    const g = enemyGroup(K.rt, { fixed: true, name, faction: 'akizuki', flag: 'nadeshiko', armor: AKI, anchor: { x: at.x, z: at.z }, facing: Math.atan2(GATE.x - at.x, GATE.z - at.z), order: 'hold', aggro: 9, width: 4, ...o }, list);
    g.noFrontline = true; if (o.noAI && !K1219AO_OFF) g.noAIFirm = true; return g;   // 12/19 クラウド t07：二の丸の城兵・矢倉の下の新手も共通の押し出しで曲輪を出さない（上の foe と同じ）
  },
  fighting: (g) => t07_ganjaku.fighting(g),
};
const setup0 = t07_ganjaku.setup;
t07_ganjaku.setup = function (rt) { K.rt = rt; rt.cleanupTasks?.add(() => { if (K.rt === rt) K.rt = null; }); return setup0.call(this, rt); };   // 戦を出たら外す（11/17 記憶の測り）

// 12/12 クラウド t07：act bot の「着いて六秒なにも起きない」に、段・本人の位置・本丸からの距離・熊井の位置を添える（次に出た時に元を名指す）
t07_ganjaku.arriveNote = (b) => { const F = b.flags, u = b.player?.u; if (!u) return ''; const ku = F.hon?.units?.find((o) => o.name === '熊井越中守' && o.alive); return `段${F.stage || 0} 本人(${Math.round(u.pos.x)},${Math.round(u.pos.z)}) 本丸${Math.round(Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z))}m` + (ku ? ` 熊井(${Math.round(ku.pos.x)},${Math.round(ku.pos.z)})` : '') + (F.lastStand ? ' 出' : ''); };
// 12/19 06時 クラウド t07（act bot --mobile 0556 の1遊び目：落城の後の逆寄せ（k780_jikan.js）の新手が四波とも本人から九十五m 先の見えない所に湧き、
//   山の道を六十〜九十秒歩く間に味方に討たれ、本人の討ち0・645秒★★「着いて六秒なにも起きない」）：本丸の中の本人と同じ高さ・歩ける・塀を挟まない所で、
//   本人から三十四〜二十二m（画面に見えない所を先に）を出所にする。崩れた城兵の落ちる搦手の側（東北）から取って返す。兵の数と強さは同じ・?k1219gan3=0 で前
const K1219GAN21_OFF = typeof location !== 'undefined' && /[?&]k1219gan21=0\b/.test(location.search);   // 12/19 22時 クラウド t07：段6・7 の bot はその段の敵を塀の内外の縛り無しで狙い、二十五m 内なら寄る
const K1219GAN19_OFF = typeof location !== 'undefined' && /[?&]k1219gan19=0\b/.test(location.search);
const K1219GAN20_OFF = typeof location !== 'undefined' && /[?&]k1219gan20=0\b/.test(location.search);
const K1219GAN18_OFF = typeof location !== 'undefined' && /[?&]k1219gan18=0\b/.test(location.search);
const K1219GAN17_OFF = typeof location !== 'undefined' && /[?&]k1219gan17=0\b/.test(location.search);
const inEastPocket = (x, z) => { const r = Math.hypot(x - HON.x, z - HON.z); return r > 16.5 && r < 45 && x > Math.abs(z); };
const K1219GAN3_OFF = typeof location !== 'undefined' && /[?&]k1219gan3=0\b/.test(location.search);
// 12/25 14時 クラウド t07（act bot --mobile 描かず --speed=4 1410 の2遊び目：逆寄せの四波とも本人の百八〜百二十九m 先に組み、十二m に着くまで三十秒歩き、
//   着いて十秒で次の波に替わり本人の討0 の波が三つ＝この戦は出所を選んでも k780PlacePop が無く、共通の隠し（spawn_hide.js の端の陣）へ回されていた）：
//   選んだ出所が今の画面に映らない時だけ、そこに組む（信貴山・根来と同じ def.k780PlacePop。映る所しか無ければ前の通り隠しに任せる・兵の数と強さは同じ・K1225GAN68・?k1225gan68=0 で前）
const K1225GAN68_OFF = typeof location !== 'undefined' && /[?&]k1225gan68=0\b/.test(location.search);
let ganWavePop = false;
Object.defineProperty(t07_ganjaku, 'k780PlacePop', { configurable: true, get: () => !K1225GAN68_OFF && ganWavePop });
if (!K1219GAN3_OFF) t07_ganjaku.k780WavePlace = (rt, P) => {
  ganWavePop = false;
  const y0 = rt.player?.u?.pos?.y ?? rt.world.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army), d = Math.atan2(0.7, -0.7);
  let alt = null;
  for (let r = 34; r >= 22; r -= 4) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(rt.world.heightAt(x, z) - y0) >= 4 || rt.world.walkable?.(x, z) === false) continue;
    // 12/19 20時 クラウド t07（act bot 1929 の 817秒★★：波が本丸の東の塀の外の袋 (27,14) に湧き、本丸の中の本人 (-15,-4) から袋へ寄る筋が無い）：
    //   本人が袋の外にいる時は、袋（eastWay の東の外と同じ所）を出所にしない（?k1219gan17=0 で前）
    if (!K1219GAN17_OFF && inEastPocket(x, z) && !inEastPocket(P.x, P.z)) continue;
    let ok = true;
    for (let k = 1; k < 8 && ok; k++) { const t = k / 8, ax = P.x + (x - P.x) * t, az = P.z + (z - P.z) * t; if (rt.world.walkable?.(ax, az) === false || Math.abs(rt.world.heightAt(ax, az) - y0) >= 5) ok = false; }
    if (!ok) continue;
    try { if (wb && wb(P, 0, { x, z })) continue; } catch (e) { continue; }
    if (!seenSpot(rt, x, z)) { ganWavePop = true; return { x, z }; }
    alt = alt || { x, z };
  }
  return alt;   // 見つからなければ null＝前の通り（共通の九十五〜四十m）
};
// 12/19 06:35 クラウド t07（act bot --mobile 0625 の1遊び目：逆寄せの二十五人が本人の三十五m に着いて十五秒で味方に七人まで討たれ、本人の討ち0 のまま次の波へ＝
//   本丸に集まった味方の刃だけで波が済む。kaito 12/06「任務は本人がやらないと進まない」）：逆寄せの新手は本人でない者の刃に三倍固く（共通の defMultNpc・本人への強さと数は同じ・?k1219gan6=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1219gan6=0\b/.test(location.search))) t07_ganjaku.k780WaveTick = (rt, W) => { if (W.g && !W.g._gkNpc) { W.g._gkNpc = true; W.g.defMultNpc = Math.max(W.g.defMultNpc || 0, 3); } };
// 12/24 11時 クラウド t07（act bot 0804 の788秒★：逆寄せの弓二人が本人の二〜三m で脇差を抜かず立ち尽くした＝共通の詰められた射手の見張り（army_think の三m半・一秒）は
//   高さの差1.8m 未満の敵だけを見る。岩石山の坂と岩の段では二〜三m 横の本人でも高さの差が二m を越え、四m 内では撃てない射手が刃も抜けなかった）：
//   本人から横に三m半・高さの差三m 内・塀を挟まない敵の弓と鉄砲は、一秒居たら脇差を抜く（狭間・櫓の上の射手（perch）は除く。波の間も回す・数と強さは同じ・?k1224gan47=0 で前）
const GK_BW = new WeakMap();   // 射手ごとの近い数え（兵の字を増やさない）
// 12/25 0時 クラウド t07（act bot 2022 の439秒★：本人の二・九m 内の秋月の二の手の弓が六秒撃たず脇差も抜かず＝共通の見張りは狙い（u.atk）を持つ射手を
//   『横に三秒並ぶ』まで調べない。四m 内では撃てないので、狙いを本人へ持ったまま立ち尽くした）：高さの差1.8m 未満でも、狙いを持つ射手は同じく一秒で脇差を抜く（?k1225gan57=0 で前）
const K1225GAN59_OFF = typeof location !== 'undefined' && /[?&]k1225gan59=0\b/.test(location.search);
const K1225GAN67_OFF = typeof location !== 'undefined' && /[?&]k1225gan67=0\b/.test(location.search);
const K1225GAN63_OFF = typeof location !== 'undefined' && /[?&]k1225gan63=0\b/.test(location.search);
const K1225GAN57_OFF = typeof location !== 'undefined' && /[?&]k1225gan57=0\b/.test(location.search);
const K1224GAN47_OFF = typeof location !== 'undefined' && /[?&]k1224gan47=0\b/.test(location.search);
function gkBowNear(rt, dt) {
  const F = rt.flags, me = rt.player?.u, A = rt.army;
  if (K1224GAN47_OFF || !me?.alive || !A?.drawSidearm || (F._gkBwT = (F._gkBwT || 0) - (dt || 0.016)) > 0) return;
  F._gkBwT = 0.5;
  const P = me.pos;
  for (const g of A.groups) {
    if (g.team === me.team || !g.units) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.sidearm || u.fleeing || u.mounted || u.perch || u.isPlayer || (u.type !== 'bow' && u.type !== 'gun')) continue;
      const dy = Math.abs(u.pos.y - P.y);
      if ((dy < 1.8 && (K1225GAN57_OFF || !u.atk || u.__besideT > 3)) || dy > 3 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 3.5) { GK_BW.delete(u); continue; }
      let wall = false; try { wall = A.wallBetween(u.pos, -1, P); } catch (e) { wall = true; }
      if (wall) { GK_BW.delete(u); continue; }
      const n = (GK_BW.get(u) || 0) + 1; GK_BW.set(u, n);
      if (n >= 2) { try { A.drawSidearm(u); u.target = me; u.watch = null; u.aiT = 0; } catch (e) { /* そのまま */ } }
    }
  }
}
{ const wt0 = t07_ganjaku.k780WaveTick;
  t07_ganjaku.k780WaveTick = function (rt, W, dt) { gkBowNear(rt, dt); gkWaveHold(rt, dt); return wt0?.call(this, rt, W, dt); }; }
// 12/24 12時 クラウド t07（act bot --mobile 描かず 1220 の1遊び目：逆寄せの間 613〜759秒に前田勢が本丸の内 (-9,-2)・(4,-9) で
//   『持ち場で待つ』まま敵を前に二十秒止まった四回＝段8 の入りで付けた構えの輪（十八m）の外、十八〜二十五m に来た波の兵へ出ず立ち尽くした）：
//   逆寄せの間は二秒ごとに、本丸で持ち場に構える味方の組の真ん中から二十五m 内・塀を挟まない敵があれば輪を二十六m へ広げ、無ければ前の輪へ戻す
//   （持ち場は動かさない・波の兵は本人でない者の刃に三倍固いまま・数と強さは同じ・?k1224gan48=0 で前）
const K1224GAN50_OFF = typeof location !== 'undefined' && /[?&]k1224gan50=0\b/.test(location.search);
const K1224GAN51_OFF = typeof location !== 'undefined' && /[?&]k1224gan51=0\b/.test(location.search);
const K1224GAN49_OFF = typeof location !== 'undefined' && /[?&]k1224gan49=0\b/.test(location.search);
const K1224GAN48_OFF = typeof location !== 'undefined' && /[?&]k1224gan48=0\b/.test(location.search);
// 12/24 16時半 クラウド t07（act bot --mobile 描かず --speed=4 1630 の1遊び目：『敵を前に二十秒止まった』十六回のうち十五回が
//   蒲生の先手（n=1〜2）・二番手（n=1）の『行き先無し』＝組の生き残りが手負い（woundOut・片膝の深手）だけになっても組は attack のまま、
//   二の丸 (-44,46)・(-30,30) で相手も行き先も無く百秒余り立っていた）：二秒ごとに、味方の寄せ手の組の生きた者が全部手負いなら、
//   組を hold にして今いる所を持ち場に（手負いの者の動きと数・強さは同じ・手負いが癒えて戦える者が出れば元の下知へ戻す・?k1224gan52=0 で前）
const K1224GAN54_OFF = typeof location !== 'undefined' && /[?&]k1224gan54=0\b/.test(location.search);
const K1224GAN53_OFF = typeof location !== 'undefined' && /[?&]k1224gan53=0\b/.test(location.search);
const K1224GAN52_OFF = typeof location !== 'undefined' && /[?&]k1224gan52=0\b/.test(location.search);
function gkWoundRest(rt, dt) {
  const F = rt.flags;
  if (K1224GAN52_OFF || !F.allies || (F._gkWrT = (F._gkWrT || 0) - (dt || 0.016)) > 0) return;
  F._gkWrT = 2;
  for (const g of [...F.allies, F.maeda]) {
    if (!g || g.routed || !g.units) continue;
    let x = 0, z = 0, n = 0, ok = 0;
    for (const u of g.units) if (u.alive && !u.gone && !u.isPlayer) { n++; x += u.pos.x; z += u.pos.z; if (!u.woundOut && !u.fleeing) ok++; }
    if (n && !ok) {
      if (g._gkWrO == null) { g._gkWrO = g.order; g._gkWrA = g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null; }
      g.order = 'hold'; if (g.anchor) { g.anchor.x = x / n; g.anchor.z = z / n; }
    } else if (ok && g._gkWrO != null) {
      g.order = g._gkWrO; if (g.anchor && g._gkWrA) { g.anchor.x = g._gkWrA.x; g.anchor.z = g._gkWrA.z; }
      g._gkWrO = null; g._gkWrA = null;
    }
    // 12/24 17時半 クラウド t07（act bot 1719：587秒 蒲生の二番手 n=1 attack が (-28,11) で『行き先無し』・729秒 蒲生の大手の先手 一 一 n=3 が (4,10) で『着いて待つ』＝
    //   寄せ手の組が相手を持たず八秒動かないのに、六十m 内に塀を挟まない敵がいる）：その一番近い敵を組の的にし、的が倒れるか逃げれば外す（数・強さは同じ・K1224GAN53・?k1224gan53=0 で前）
    if (g._gkIsF && (g.focus !== g._gkIsF || !g._gkIsF.alive || g._gkIsF.gone || g._gkIsF.fleeing)) { if (g.focus === g._gkIsF) g.focus = null; g._gkIsF = null; }
    if (!K1224GAN53_OFF && ok && g.order === 'attack' && !g.focus && !g.isPlayerSquad && rt.army) {
      const c = { x: x / n, y: 0, z: z / n }, s0 = g._gkIsP;
      if (s0 && Math.hypot(c.x - s0.x, c.z - s0.z) < 1 && !g.units.some((u) => u.alive && (u.target || u.atk))) {
        if (rt.t - s0.t >= 8) {
          const u0 = g.units.find((u) => u.alive && !u.gone && !u.isPlayer); c.y = u0 ? u0.pos.y : 0;
          let e = null; try { e = rt.army.nearestEnemy({ pos: c, team: g.team }, 60, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !rt.army.wallBetween?.(c, -1, o.pos)); } catch (er) { e = null; }
          if (e) { g.focus = e; g._gkIsF = e; }
          g._gkIsP = null;
        }
      } else g._gkIsP = { x: c.x, z: c.z, t: rt.t };
    }
  }
}
function gkWaveHold(rt, dt) {
  const F = rt.flags, A = rt.army;
  if (K1224GAN48_OFF || !A || !F.allies || (F._gkWhT = (F._gkWhT || 0) - (dt || 0.016)) > 0) return;
  F._gkWhT = 2;
  // 13時 クラウド t07（1254：逆寄せの間 638〜698秒 前田勢が本丸の内 (-6,-1) で止まったまま＝前田勢は F.allies に入っておらず輪を広げる手が届いていなかった）→前田勢も同じに見る
  for (const g of (K1224GAN49_OFF ? F.allies : [...F.allies, F.maeda])) {
    if (!g || g.routed || !g.count || g.order !== 'hold' || !g.units) continue;
    let x = 0, z = 0, n = 0, u0 = null;
    for (const u of g.units) if (u.alive && !u.gone) { x += u.pos.x; z += u.pos.z; n++; u0 = u0 || u; }
    if (!n || Math.hypot(x / n - HON.x, z / n - HON.z) > 30) continue;
    const c = { x: x / n, y: u0.pos.y, z: z / n };
    // 12/24 15時半 クラウド t07（act bot 1522：逆寄せの 502〜735秒に前田勢が本丸の内 (-5,-10) で『持ち場へ歩けず』七回＝輪を広げても持ち場へ戻れず立つ）：
    //   構える組の真ん中が持ち場から三m より離れたまま六秒動かなければ、今いる所を持ち場にする（有岡の後備えと同じ手・数と強さは同じ・K1224GAN51・?k1224gan51=0 で前）
    if (!K1224GAN51_OFF && g.anchor && Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z) > 3) {
      const s0 = g._gkWhP;
      if (s0 && Math.hypot(c.x - s0.x, c.z - s0.z) < 1.5) { if (rt.t - s0.t >= 6) { g.anchor.x = c.x; g.anchor.z = c.z; g._gkWhP = null; } }
      else g._gkWhP = { x: c.x, z: c.z, t: rt.t };
    } else g._gkWhP = null;
    let e = null; try { e = A.nearestEnemy({ pos: c, team: g.team }, 25, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !A.wallBetween?.(c, -1, o.pos)); } catch (er) { e = null; }
    if (e) { if (g._gkWhA == null) { g._gkWhA = g.aggro ?? 0; g._gkWhS = g.seekRange ?? 0; } g.aggro = Math.max(g._gkWhA, 26); g.seekRange = Math.max(g._gkWhS, 28); }
    else if (g._gkWhA != null) { g.aggro = g._gkWhA; g.seekRange = g._gkWhS; g._gkWhA = null; }
  }
}
// 12/19 23時 クラウド t07（22:05・22:40 の【未】：act bot 2152-2・2233 の291秒★★『二の丸の城兵 一 二』十三〜二十人が段5 の本丸の西 (-14,-1) で号令 move・行き先四m のまま十一〜十八組重なる）：
//   この塊は布陣の付け直しで城方の武将の脇に付けられ（fujin_place の武将への付き従い・半秒ごと）、武将が動くたびに行き先が (43,31)→(32,7)→(27,3) と替わって move に戻されていた。
//   本丸の周りの散らし（gan30・二秒ごと）が hold にしても、半秒後に付き従いが move に戻す綱引きだった→散らした塊（_t07Held）は付き従いで動かし直さない（兵の数・強さ・斬りかかりは同じ・?k1219gan24=0 で前）
t07_ganjaku.fujinFollowHold = (rt, g) => !K1219GAN24_OFF && g?.team === 1 && !!g._t07Held;
t07_ganjaku.holdUnstack = true;   // 11/19 夜50-15（act bot：216秒 assault で隊が一点に重なって止まる★★）：共通の渦の散らし（depth_reserve.js holdUnstack）を使う。箕作・信貴山・今福と同じ形

export { t07_ganjaku };
export default t07_ganjaku;

// 11/28 クラウド 岩石城の持ち主（K564）：mem_budget 400 --mobile 描かずで本物の兵の山 288（上限 250）。始めの四十五秒に 282〜288・105秒 287。
//   味方 172 のうち、筋書きの組（pruneFar が外さない）の遠い待ちの者が多い。携帯だけ、越えた分を本人とカメラから七十m 外の名無しの味方で、
//   斬り合っていない者から外す：行軍の列（三人は残す）→ 麓の蒲生の本陣の旗本（八人残す）→ 搦手の前田勢（二十二人残す・段2で登り出す前は十二人）。名のある将・本人の組・前線は減らさない
//   11/28 20時 追記：始めの四十秒は行軍の列が本人の周りで外せず 268 のまま → 四百m 先で待つ前田勢は登り出す前は六人に、待つだけの後ろの備え（名で引く・旗持ち一人）は一人に
const GK_TRIM = [['marchG', 3], ['@秀吉の本隊の後ろの備', 1], ['@大手の後ろ', 1], ['honjin', 8], ['maeda', 22]];
function gkMemTrim(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  if (!isTouch || !me || rt.over) return;
  if ((F._gkMemT = (F._gkMemT || 0) - dt) > 0) return;
  F._gkMemT = 2;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  let left = n - realCapOf(rt.def);
  // 搦手の前田勢は段2で尾根を登り出すまで四百m 先で待つだけ。始めは十二人に絞り、登り出したら空きの分だけ足軽を戻す（史料の数・段は同じ）
  if (left < -6 && (F.stage || 0) >= 2 && F._gkMaedaCut > 0 && F.maeda && !F.maeda.routed) {
    const k = Math.min(F._gkMaedaCut, -left - 6);
    try { rt.army.spawn(F.maeda, [{ type: 'ashigaru', n: k }]); F._gkMaedaCut -= k; } catch (e) { F._gkMaedaCut = 0; }
    return;
  }
  // 11/29 K564：二番手の足軽も、空きが六より多く、組の頭が本人とカメラから七十m 外の時だけ戻す（目の前で湧かせない）
  if (left < -6 && F._gkGamo2Cut > 0 && F.gamo2 && !F.gamo2.routed) {
    const h = F.gamo2.units?.find((u) => u.alive && !u.gone), cm = rt.camera?.position;
    if (h && Math.hypot(h.pos.x - me.pos.x, h.pos.z - me.pos.z) > 70 && (!cm || Math.hypot(h.pos.x - cm.x, h.pos.z - cm.z) > 70)) {
      const k = Math.min(F._gkGamo2Cut, -left - 6);
      try { rt.army.spawn(F.gamo2, [{ type: 'ashigaru', n: k }]); F._gkGamo2Cut -= k; } catch (e) { F._gkGamo2Cut = 0; }
      return;
    }
  }
  if (left <= 0) return;
  F._gkMemT = 0.5;
  const cam = rt.camera?.position;
  for (const [key, keep0] of GK_TRIM) {
    const g = key[0] === '@' ? rt.army.groups.find((x) => x.name === key.slice(1) && x.team === 0 && !x.routed && x.order === 'hold') : F[key];
    const keep = key === 'maeda' && (F.stage || 0) < 2 ? 6 : keep0;
    if (left <= 0) break;
    if (!g?.units) continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    const cand = live.filter((u) => !u.name && u.type !== 'busho' && !u.isPlayer && !u.atk && !u.swing && !u.target && !u.officerGuard &&
      Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 70 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 70))
      .sort((a, b) => Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z) - Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z));
    let alive = live.length;
    for (const u of cand) {
      if (left <= 0 || alive <= keep) break;
      try { rt.army.despawn(u); left--; alive--; if (key === 'maeda') F._gkMaedaCut = (F._gkMaedaCut || 0) + 1; } catch (e) { /* そのまま */ }
    }
  }
}
import { toyotomiMore } from './toyotomi_more.js';
import { allyGroupK } from './bhelp.js';
const K1991MON = typeof location !== 'undefined' && /[?&]k1991mon=1(&|$)/.test(location.search);   // 既定は切る：箱の iPhone の真似で小田原の描画が平均 +2.5ms（8回）。実機の測りで決めるまで ?k1991mon=1 の時だけ
toyotomiMore(t07_ganjaku, 't07_ganjaku');   // K674：勝った後の続きの段（一戦10任務）
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t07_ganjaku, [['岩石城の本丸', HON], ['二の丸の門', GATE], ['岩の矢倉', YAGURA], ['搦手', KARA_OUT]]);
