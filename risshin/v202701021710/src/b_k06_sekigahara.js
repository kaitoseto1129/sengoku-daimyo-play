// ======================================================================
// 徳川編 6　関ヶ原の戦い（慶長五年九月十五日 1600）。筋書きの正：docs/chapter3_tokugawa.md の「6. 関ヶ原」
// 主人公は東軍（徳川方）の侍大将。井伊直政・松平忠吉の手に付き、抜け駆けで開戦の口火を切る。
// 段（11/9 kaito docs/sekigahara_spec_1109.md で十に）：①霧の中、井伊に続いて宇喜多の先手の前へ ②井伊の鉄砲衆が撃ちかける（抜け駆け）
//     ③福島隊の後ろへ一旦退く（怒った福島正則が突撃） ④前線へ進め：福島隊に続き宇喜多の先手と槍を合わせる
//     ⑤宇喜多の押し返しを福島隊のそばで持ちこたえる（前半は西軍が強い） ⑥中央右翼を救援：藤堂・京極の隊へ回る
//     ⑦大谷隊の前進を止める（膠着。松尾山は動かない。十分半より前には寝返らない） ⑧小早川が山を下り大谷へ（一分半）→大谷隊を押し崩す
//     ⑨西軍中央を突破：宇喜多の殿を押し破る（秀家・三成は逃がす） ⑩島津の突入を本陣の前で食い止める（義弘は討たせない）
// 勝ち：⑩まで果たす。主人公が倒れた時は共通のやり直しへ。全体の刻限は無い（時は目標ごと：goals5.js・AP8）。
// kaito_play AP〜AT・BU：総大将（三成・秀家・家康）は遠い本陣の幕の内で床几に座る（幕の内へは歩いて入れない）・旗はその家の物・段は時間で進めない
// 地形：国土地理院の標高（asset_dem_sekigahara.js・dem.mjs の sekigahara）。11/6 BU「戦場が狭い」：ゲームの 1 を実の 4m に（前は 10m）、高さは 0.2 倍。
//   中心は北緯35.3655・東経136.4720（関ヶ原の盆地の真ん中）。陣の位置は陣跡の緯度経度を写した（docs/battle_refs/k06_sekigahara.md の布陣表の座標 × 2.5）。
//   島津だけは陣跡より後ろ（西）の林の陰に置き、退き口まで兵を出さない（BU「島津はずっと後ろ、退き口の時まで見えない」）。
// 座標：西が −x（笹尾山・天満山）、北が −z、南の +z に松尾山。東の +x に家康の本陣（桃配山）。
// 兵：戦う兵は全部本物（同時に二百五十まで）。振り返った所には中ほどの二の備え（金森・加藤）を本物で置く。
//   11/8 kaito（toku15_plan 6・army_depth_spec）：各家の備・二陣・旗本・南宮山の毛利は共通の軍勢の厚みに表で渡す（k06/depth_plan.js）。
//   第一線の激突・小早川の一万五千の下山・段ごとの下知は k06/jindate.js（霧が晴れると遠くまで旗が見える）。
//   勝った後は霧の晴れた野の余韻と首実検の支度（k06/yoin.js）。
//   名のある将は馬上で旗本の侍に囲む。総大将（家康・三成・秀家）と大谷吉継（輿）は本陣で座る。旗はその家の物だけ。
// 史実と一説：問鉄砲（家康が松尾山へ鉄砲を撃たせた）は一説。「勝って兜の緒を締めよ」は伝承。history に分けて書く。
// ======================================================================
import { ownTask } from './k1489_task.js';
import { leashFar as leashFarCommon } from './fujin_leash.js';   // K815：遠い隊は持ち場の前で戦う（全戦の共通の部品）
import { kakareNow } from './kakare.js';
import { moveOrAsk } from './b_opening.js';   // K667 本人を移す時は書いたボタンを押させる（12/23 ⑪の始めの五百m の一人歩き）
import { FUJIN } from './fujin_layout.js';
import { sideGuard } from './guard_refill.js';
import { hiddenSpot, seenSpot } from './spawn_sight.js';
import { enemyJin } from './enemy_jin.js';
import { useTerrain } from './asset_manifest.js';
import { demSample } from './dem.js';
import { enemyGroup, allyGroup, gauss, nm, wallLine } from './bhelp.js';
import { depthReserve, frontFill } from './depth_reserve.js';
import { realFocus, frontPush } from './real_focus.js';   // K749 本物の兵の枠を本人の周りへ（天王寺の物差し）
import { isTouch as TOUCH } from './touch.js';
import { realCapOf, MEM_BUDGET, REALCAP_Q } from './device_tier.js';
import { PC_WIDE } from './settings.js';
import { wideOf } from './field_wide.js';   // K564 記憶の予算
import { KIT } from './b_nagashinojo.js';
import * as THREE from 'three';
import * as jinSaku from './k06/jin_saku.js';
import { nobori as noboriRaw, jinCamp, umaFollow } from './props.js';
// 11/29 クラウド k06 持ち主（K564・iPhone 高 710秒の描く回数 152・幟の束 30）：家康の床几の厭離穢土の幟だけ 7 の高さで作り、
//   同じ家の 5 の幟と束（props.js noboriBatch）が割れていた。形は 5 で作り、元の高さは組の縦の伸びで写す（見た目は今まで通り。足軽編の関ヶ原と同じ手）
function nobori(world, x, z, kind, h = 5) { const g = noboriRaw(world, x, z, kind, 5); if (h !== 5) g.scale.y *= h / 5; return g; }
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { KILLS, cut } from './stages.js';
import { timeslipField } from './timeslip_field.js';
import { setStages } from './b_k_help.js';
import { sightScreenUnit } from './battle_sight.js';
import { localPoint } from './army_local_way.js';
import { toyoGuard } from './toyo_bot.js';
import * as zensen from './k06/zensen1214.js';
import { hidden, drop, shed } from './k06/utsuri.js';   // 12/26 映っている兵は刈り込みで外さない（?k06utsuri=0 で前）
import * as zenmen from './k06/zenmen1218.js';   // 12/18 kaito：全ての隊が布陣図の相手と本物の兵でぶつかる・描いただけの兵をやめる・崩れの順（?k1218zen=0 で前）   // 12/14 kaito：南北に長い前線・東軍の後詰め・宇喜多の先手の厚い陣（軽い作り）
import * as jindate from './k06/jindate.js';   // 台本の動き（第一線の激突・小早川の下山・段ごとの下知）
import { DEPTH } from './k06/depth_plan.js';   // 陣立て表（共通の army_depth.js が描く）
import * as yoin from './k06/yoin.js';
import * as itsuwa from './k06/itsuwa.js';
import * as kuroYoko from './k06/kuroda_yoko.js';   // 12/10 クラウドわ：黒田の鉄砲衆が竹中の案内で横の丘へ回り左近を撃つ（kaito 12/09・?k06yoko=0 で前）
import * as matsuoHata from './k06/matsuo_hata.js';   // 12/10 JPjoy：松尾山の旗が動くのが寝返りの合図（?k1210matsu_hata=0 で前）
import * as ozutsu from './k06/ozutsu.js';   // 12/10 クラウドせ：石田隊の大筒（kaito 12/09・?k06ozutsu=0 で前）
// 12/09 kaito 本の逸話を居合わせた時だけの演出に（家康の指物斬り・?k06itsu=0 で前）
import { noroshi as noroSmoke, tick as noroTickK } from './tennoji/kakoi.js';   // 12/06 K793 石田の狼煙（煙の柱だけ使う）
const NORO1206 = typeof location === 'undefined' || !/[?&]noro1206=0(&|$)/.test(location.search);         // 勝った後の余韻（倒れた旗・逃げる兵・首実検の支度）
import { loneGeneralTick } from './lone_general.js';   // 11/21 K468 クラウドせ：単騎の西軍の将を近くの厚い備の中へ
import { chargeFujinBlocks } from './mass_charge.js';   // K467：布陣の太い塊を一度に寄せる（cloud-27 の共通の部品・cloud-47 の形）
import { isEn, addEn } from './i18n.js';
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { wallLineK, allyGroupK, enemyGroupK } from './bhelp.js';
// K516 英語の時だけ関ヶ原の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_sekigahara.js').then((m) => addEn(m.default)).catch(() => {});

let dem = null;
useTerrain('dem_sekigahara', (data) => { dem = data; });
// 12/07 kaito K824「戦場をもっと大きく広く。少し歩くと敵も味方も見えて描きが足りなくなる」：戦場の全部の持ち場を WIDE 倍に広げる（?k824=0 で前）
const WIDE = wideOf('k06_sekigahara');   // 12/08 共通の倍（field_wide.js）
const SC = 2.5 * WIDE;   // 前の座標（1＝10m）からの倍（11/6 BU：1＝4m・12/07 K824 で WIDE 倍）
const A = (x, z) => ({ x: x * WIDE, z: z * WIDE });   // 前のゲームの座標で書いた持ち場を広げる
const DEM_XY = 10 / SC;
const MOMO1214 = !/[?&]k1214momo=0\b/.test(globalThis.location?.search || '');
const YAMA1210 = !/[?&]k1210yama=0\b/.test(globalThis.location?.search || '');
// 12/15 kaito（西軍側の関ヶ原「これが石田の本陣？」・平地にある）：標高の格子が粗く、笹尾山の石田の本陣が野の高さ（25m）に均されていた。
//   本陣の西北の裏に頂（50m）を置いた円い山を足し、本陣の幕の所は平らな段（およそ40m）にして中腹に据える。東の麓の柵と島左近の備の所は元の地面のまま。?k1215sasao=0 で前
const SASAO1215 = !/[?&]k1215sasao=0\b/.test(globalThis.location?.search || '');
function sasaoHill(x, z, v) {
  const PX = -166 * SC - 24, PZ = -79 * SC - 30, CX = -166 * SC - 4, CZ = -79 * SC - 2;
  const dp = Math.hypot(x - PX, z - PZ);
  if (dp > 120) return v;
  const top = 50 - 0.3 * dp;
  const shelf = 50 - 0.3 * Math.hypot(CX - PX, CZ - PZ) - Math.max(0, Math.hypot(x - CX, z - CZ) - 11) * 0.6;
  return Math.max(v, top, shelf);
}
function momoHill(x, z, v) {
  const d2 = (x - 130 * SC) ** 2 + (z - 60 * SC) ** 2;
  if (d2 > 160 * 160) return v;
  return Math.max(v, 34 - 0.3 * Math.sqrt(d2 + 100));
}
function height(x, z) {
  let h = 0.35 * Math.sin(x * 0.043 / SC + 0.6) * Math.cos(z * 0.039 / SC);
  // 笹尾山の比高も横方向と同じ四分の一に近づけ、麓から登る坂を残す。
  // 12/10 クラウドか（renraku 12/09 kaito「戦場が平らすぎる。本物の地形で山と谷を」）：demSample は格子の一番低い所（dem.min＝標高60.6m）を0とした値なのに、
  //   実の標高120m（野の高さ）のつもりで120を引いていた＝野の全部（実の標高 120〜180m）が下限 −2 で切られて真っ平ら、笹尾山の高まりも2.5m だけだった。
  //   実の標高から120m を引き、高さの倍も横と同じ SC/10（実の 0.4 倍）に＝坂の傾きは本物のまま（笹尾山の石田 0.5→25m・松尾山 28→69m・宇喜多の先手 −2→7m）。?k1210yama=0 で前
  // 12/14 kaito「本陣…しかも桃配山でしょ。山」：標高の格子が粗く、桃配山（実の比高およそ二十五m）が野の低い斜面に均されていた。
  //   家康のはじめの本陣（p(130,60)）に、実の山の大きさ（裾の半径およそ百五十m）の高まりを足す（高さの倍は横と同じ SC/10）。?k1214momo=0 で前
  //   12/14 二度目：足しただけでは西の裾（x=450 で 28m）より本陣（22m）が低いままだった。本陣を頂（34m）にした円い山にし、裾は元の地面へ傾き 0.3 で下ろす（兵の登れる 0.7 より緩い）
  if (dem && YAMA1210) {
    const v = h + Math.max(-2, (demSample(dem, x * DEM_XY, z * DEM_XY) + (dem.min || 0) - 120) * SC / 10);
    const v2 = SASAO1215 ? sasaoHill(x, z, v) : v;
    return MOMO1214 ? momoHill(x, z, v2) : v2;
  }
  if (dem) return h + Math.max(-2, (demSample(dem, x * DEM_XY, z * DEM_XY) - 120) * 0.25);
  // 標高が読めない時の手書き（松尾山・天満山・笹尾山・南宮山の裾・北の伊吹の裾）
  x /= SC; z /= SC;
  h += 30 * gauss(x, z, -160, 206, 2200) + 12 * gauss(x, z, -160, 20, 700) + 16 * gauss(x, z, -166, -79, 600);
  h += 28 * gauss(x, z, 230, 90, 3000) + Math.max(0, -z - 95) * 0.5 + Math.max(0, -x - 190) * 0.45;
  return h;
}

// ---- 場所（ゲームの座標。陣跡の緯度経度から x＝(経度−136.472)×9080×2.5・z＝−(緯度−35.3655)×11100×2.5） ----
const p = (x, z) => ({ x: x * SC, z: z * SC });
// 11/9 kaito の布陣図（docs/sekigahara_layout_ref_1109.md）：井伊・松平忠吉は福島の後ろの南。福島の前を抜けて宇喜多の先手の前へ出る
const K1224E = typeof location === 'undefined' || !/[?&]k1224e=0(&|$)/.test(location.search);   // K1439：武将の攻めの間（kaito 12/12 E1・E2）
const BN_T = new WeakMap();   // K1228BN の数え（兵の字を足さない）
const K1228CW = typeof location === 'undefined' || !/[?&]k1228cw=0(&|$)/.test(location.search);
const K1228BN = typeof location === 'undefined' || !/[?&]k1228bn=0(&|$)/.test(location.search);   // 12/28 本人のすぐそばで棒立ちの敵に本人を狙わせる（update の K1228BN）
const START = p(-68, 40);         // 井伊直政・松平忠吉の陣（福島隊の後ろの南東）
// 12/08 kaito（写真 docs/status/kaito_1208/sekigahara_dan2.webp「数騎だけで前へ出て、それでも距離がある宇喜多勢に鉄砲を撃ちかける」）：
//   数騎が撃ちかける所を宇喜多の先手から九十五m（鉄砲の届く端・霧の奥）へ下げる。近寄らない。?k825=0 で前の (-284,36)
const NUKE = typeof location !== 'undefined' && /[?&]k825=0(&|$)/.test(location.search) ? A(-284, 36) : A(-262, 42);  // 抜け駆けで出る宇喜多の先手の前（福島隊の北の脇・先手まで鉄砲の届く所）
const FUKU = p(-96, 30);          // 福島正則の陣（春日神社の前）
// 11/18 クラウド k06 持ち主：段3 で (-212,52) まで七十歩退き、段4 で宇喜多先手前まで百十歩を六十秒歩き直して段4 の討ち取りが0だった。
//   退く所を福島隊の脇の後ろ（先手から七十五歩）へ寄せ、段4 の歩きを二十歩ほどに
const BACK = A(-246, 50);  // 一旦退く所（福島隊の脇の後ろ）
const UKITA_F = p(-128, 22);      // 宇喜多の先手（明石全登）
const RET825 = { x: BACK.x + 12, z: BACK.z + 2 };   // K825：口火の後に数騎が駆け戻る所（福島隊の脇・両陣の間から四十余m 東）
const K1212UH = typeof location === 'undefined' || !/[?&]k1212uh=0(&|$)/.test(location.search);   // 12/12 JPjoy t58（kaito B6「本陣にすぐ着く。戦場を広く。間に敵の備が詰まっていれば良い」）
const UKITA_H = K1212UH ? A(-480, 50) : A(-420, 48);   // 12/12：先手から百六十奥（間に宇喜多の八つの備・fujin_layout k06）。?k1212uh=0 で前の -420,48   // 宇喜多秀家の本陣（南天満山。先手から百メートル余り奥の林）
// C5（12/12）：数騎が撃つ所＝宇喜多の先手の鉄砲（UKITA_F の脇）から四十m 手前（NUKE の側）
const FIRE12 = (() => { const t = { x: UKITA_F.x + 6, z: UKITA_F.z - 4 }, dx = NUKE.x - t.x, dz = NUKE.z - t.z, L = Math.hypot(dx, dz) || 1; return { x: t.x + dx / L * 40, z: t.z + dz / L * 40 }; })();
const KONISHI = p(-158, -8);      // 小西行長（北天満山）
const SHIMAZU = A(-392, -96);  // 島津義弘（小池村の陣跡より奥の林の陰）
const SAKON = p(-148, -64);       // 島左近の隊（笹尾山の麓の柵）
const FENCE_X = SAKON.x + 16;     // 笹尾山の麓の柵（南北の線）
const FENCE = [[FENCE_X, -206 * WIDE], [FENCE_X - 2, -182 * WIDE], [FENCE_X, -160 * WIDE], [FENCE_X + 3, -136 * WIDE]];
const GAP = { x: FENCE_X - 1, z: -171 * WIDE };   // 柵の口（虎口）
const GAP_HALF = 5.5;   // wallLine の gaps [5, 6]：開口は z=-176.5〜-165.5。脇の柵を壊して通っても虎口には数えない。
const SAKON_FRONT = { x: FENCE_X + 14, z: -170 * WIDE };   // 左近が打って出る野の持ち場
const SASAO = p(-166, -79);       // 石田三成の本陣（笹尾山）
const KURODA = p(-84, -88);       // 黒田長政（岡山の烽火場の麓）
const HOSOKAWA = p(-100, -76);    // 細川忠興
const KATO_P = p(-96, -54);       // 加藤嘉明・田中吉政の手
const IEYASU0 = p(130, 60);       // 家康の本陣（はじめ・桃配山）
// 12/10 mini 係（JPjoy）kaito 12/09 夜「主人公は井伊隊として家康の本陣（桃配山）から前線へ。供は松平忠吉と鉄砲6人・赤い騎馬武者6人だけ。
//   途中ほかの軍勢を横目に、最後は福島隊を横目に最前線へ」：本人と数騎は桃配山の西の裾から出る（道は井伊の陣→福島の脇→両陣の間）。
//   井伊の槍の手と鉄砲衆は井伊の陣（START）に残る。兵の総数は同じ（騎馬・鉄砲の二ずつを陣の組から移す）。?k1210momo=0 で前
const MOMO = !/[?&]k1210momo=0\b/.test(globalThis.location?.search || '');
// 12/15 kaito（段1「戦場が広いのはいいけど、その分兵がいない」・「開戦の時から霧の向こうに西軍の列が見えるように」）：口火までの霧を見通し五十二m→百五十m に薄め、
//   霧の手前（K820・flat_rule）で描かない軽い備を、霧の奥の灰の影として見せる。?k1215fog=0 で前
const K1215SP = !/[?&]k1215sp=0\b/.test(globalThis.location?.search || '');
const K1215FOG = !/[?&]k1215fog=0\b/.test(globalThis.location?.search || '');
// 12/12 JPjoy t59（kaito 12/12 C1〜C5・docs/specs/sekigahara_kaito_1212.md）：自分の組は直政・忠吉と騎馬6・鉄砲6だけ（槍の組を作らない）・組は一つの塊で進む・
//   札は「松平忠吉・井伊直政公と前に出よう」・鉄砲は宇喜多の先手の四十m 手前まで寄って本当に撃ち、撃たれた兵が倒れる。?k1212c=0 で前
const K1212C = MOMO && !/[?&]k1212c=0\b/.test(globalThis.location?.search || '');
const NK = K1212C ? FIRE12 : NUKE;   // 段1・2 の数騎の行き先（C5 は四十m 手前）
const K1219RUN = !/[?&]k1219run=0\b/.test(globalThis.location?.search || '');
// 12/23 クラウド k06（kaito 12/19「関ヶ原、井伊と松平が遅い。あと敵と味方の前線の距離が近くて、勝手に戦が始まってる」）：描かずの足跡（prototype/tools/_k06_iigap.mjs）で
//   ①本人の駆け足は毎秒 3.7m、数騎（直政・忠吉と騎馬6・鉄砲6）は徒の混じる隊の上限と列待ちで毎秒 3m 前後（672m に 235 秒）。本人が真っすぐ駆けると着いた時に百七十m 後ろにいた
//     →①の間、数騎は本人の九m ほど後ろに付いて来る速さ（本人が離れれば 5.2 まで駆け、追い越せば 2.4 まで落とす）・地形の疲れで鈍らせない・印は数騎の十六m 先。段2で元へ。?k1223ii=0 で前
//   ②布陣の付け直し（fujin_place.js attachRows）が福島の二陣を福島の前二十m・本多政重と延原土佐の備を明石全登の前二十m に立て、東西の間が布陣図の 126m でなく 92m だった
//     →福島の二陣（skE6）は付け直さず表の所（福島の後ろと南）に立てる（fixedPos）。宇喜多の先鋒（ukS1 本多政重・ukS2 延原土佐）も付け直さず、明石全登の左右の脇に横一線（表の x −320・z 32.5 と 77.5）に据える
//       （先鋒を表の通り明石の四十五m 後ろへ下げると、口火の段の本人の百m 内の敵が 27→3 人＝12/12 kaito「先手だけが前で後ろに誰もいない」に戻るので、脇に並べて敵の列の厚みは残す。
//        表ぜんぶを noFront にする形は始めの桃配山の周りの備の並びも変わり、重さの帳の 95% が二度 ✕ だったので、この三行だけに絞った）
//   ③口火の前に、本人の前へ味方を押し出す共通の手（real_focus.js frontPush）が福島の二陣を毎秒 1.8m で本人の方へ歩かせ、宇喜多の備の三十m 前まで出ていた
//     →霧の対陣の留め（freeze1208）が解けるまで（口火の六秒後まで）は押し出さない。②③は ?k1223gap=0 で前
const K1223II = !/[?&]k1223ii=0\b/.test(globalThis.location?.search || '');
// 12/30 K1756-61：①の桃配山→宇喜多の 672m は、本人の走り 5.0m/秒 に合わせて数騎を要 4.9・兵 5.2 で駆けさせていた。K1867 で本人の走りが 6.0 になるので、
//   数騎の足も同じ割合（1.2 倍）にする（道・台詞・兵の数は同じ・段2で前の足に戻す）。?k1756ii=0 で前。本人の走りを前へ戻す ?k1867=0 の時も前
const K1756II = !/[?&]k(1756ii|1867)=0\b/.test(globalThis.location?.search || '');
const II_X = K1756II ? 1.2 : 1;
const K1224IR = !/[?&]k1224ir=0\b/.test(globalThis.location?.search || '');   // 12/24 ①の数騎の要を毎秒 4.9m まで（共通 marchPace の g.footRunCap）
// 1/2 K822・K825（kaito 12/07「ここには誰もいない」）：①の歩きで数騎は本人の 9m 後ろを付いて来る（k1223ii）ので、背中から前を見る画面に一人も写らず、60・120 秒の写真は無人の野だった。
//   ?k0102im=1（既定は切）：数騎が本人の先を駆け、本人が遅れれば足を緩めて待つ。人数・道・台詞・敵の置き場は同じ。&k0102imd=<m> で先に出る遠さ。紙 docs/specs/k06_kaisen_0102.md
const K0102IM = /[?&]k0102im=1(&|$)/.test(globalThis.location?.search || '');
const K0102D = +((/[?&]k0102imd=(\d+)/.exec(globalThis.location?.search || '') || [])[1] || 13);
const K1223GAP = !/[?&]k1223gap=0\b/.test(globalThis.location?.search || '');
if (K1223GAP && FUJIN.k06_sekigahara) for (const r of FUJIN.k06_sekigahara.rows || []) { if (r.key === 'skE6') r.fixedPos = true; else if (r.key === 'ukS1') Object.assign(r, { fixedPos: true, x: r.x * 320 / 348, z: r.z * 32.5 / 28 }); else if (r.key === 'ukS2') Object.assign(r, { fixedPos: true, x: r.x * 320 / 348, z: r.z * 77.5 / 84 }); }   // 表の値はここでは広げた後（×1.6）かも知れないので、今の値への比で動かす（広げる前の物差しで x −348→−320・z 28→32.5／84→77.5＝明石の隊の南北に十二m 空けて五つずつ）
// K492（台帳・kaito「関ヶ原は目の前に敵がほぼ見えない」）：出だしを両陣の間（①の印）の四十五m 手前に。桃配山からの長い行軍を省き、初めから宇喜多の列が正面に見える。?try=1 の裏・?k492=0 で前
const K492 = MOMO && (/[?&](try|k492)=1(&|$)/.test(globalThis.location?.search || '')) && !/[?&]k492=0(&|$)/.test(globalThis.location?.search || '');
// K1756-119：出発点を前へ寄せる案（0.6）は、出発の眺めが濃くなり関所の重さで落ちた（12/30 14:04・描く回数 50→113・三角 +355%）ので既定は 0.4。?k1756sk=1 で試せる
const K1756SK = /[?&]k1756sk=1(&|$)/.test(globalThis.location?.search || '') ? 0.6 : 0.4;
const SPAWN = K492 ? { x: NK.x + 30, z: NK.z + 2 } : MOMO ? { x: IEYASU0.x + (START.x - IEYASU0.x) * K1756SK, z: IEYASU0.z + (START.z - IEYASU0.z) * K1756SK } : START;
const IEYASU1 = p(-34, -39);      // 前へ出た本陣（陣場野）
const HONDA = p(-9, -17);         // 本多忠勝
const TODO_P = p(-82, 62);        // 藤堂高虎・京極高知
const MATSUO = p(-160, 206);      // 松尾山（小早川）
const WAKI_P = p(-150, 150);      // 脇坂・朽木・小川・赤座（松尾山の北の麓）
const OTANI = A(-470, 202);   // 大谷吉継（山中の藤川台。宇喜多の南東・中山道の南の高み。11/9 布陣図）
const HIRA = p(-152, 62);         // 平塚為広・戸田勝成（大谷の前。藤堂・京極に向く）
const HOLD5 = A(-112, -36);    // 島津の退き口を受ける所（陣場野の本陣の南の前）
const sc = (L) => L.map(([x, z]) => [x * SC, z * SC]);
const FUJI = sc([[-215, -230], [-200, -100], [-190, 0], [-170, 30], [-160, 52], [-165, 100], [-180, 160], [-200, 240]]);   // 藤古川
// 川の折れ目を丸める（角を二度削る）。八点の折れ線だと曲がり目が角ばって見えた（k365-cloud-19・川と森）
const FUJI_RIVER = [0, 1].reduce((pts) => [pts[0], ...pts.slice(0, -1).flatMap((p, i) => { const q = pts[i + 1];
  return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }), pts[pts.length - 1]], FUJI);
const NAKASENDO = sc([[240, 70], [130, 54], [40, 16], [0, 6], [-80, 8], [-150, 30], [-200, 56], [-240, 70]]);
const HOKKOKU = sc([[-60, 6], [-110, -30], [-150, -70], [-180, -150], [-200, -230]]);
// 全体の地図の山と街道（陣跡の緯度経度から写した持ち場に合わせる。天満山は北の小西と南の宇喜多の間・南宮山は毛利の備の奥の峰）
const LAND1210 = { roads: [{ name: '中山道', pts: NAKASENDO }, { name: '北国街道', pts: HOKKOKU }],
  peaks: [{ name: '笹尾山', x: SASAO.x - 14, z: SASAO.z }, { name: '天満山', x: (KONISHI.x + UKITA_H.x) / 2 - 30, z: (KONISHI.z + UKITA_H.z) / 2 },
    { name: '松尾山', x: MATSUO.x, z: MATSUO.z + 30 }, { name: '桃配山', x: IEYASU0.x + 10, z: IEYASU0.z + 24 }, { name: '南宮山', x: 610 * WIDE, z: 270 * WIDE }] };
const ISE = sc([[-6, 8], [2, 60], [12, 130], [30, 240]]);
const SHIMA_PATH = [[-300, -70], [-200, -48], [-112, -36], [-60, 40], [-10, 170], [20, 360], [60, 560]].map(([x, z]) => A(x, z));
const FOG_T0 = 8, FOG_T1 = 40;
// 12/08 kaito「井伊の鉄砲隊と前に出るまで、敵味方の陣は備えているだけ。戦場は静かで霧」：霧は口火（数騎の一発目）まで濃いまま、そこから七十秒かけて晴れる（史実：辰の刻に霧が晴れ始めて戦が始まった）
const SAKON_STRONG = !/[?&]k06sakon=0\b/.test(globalThis.location?.search || '');   // 12/10 クラウドさ：島左近の隊は強い
// 12/14 01 UTC クラウドか（Opus・重さ）：⑩の柵の段の始め（635秒・描かず iPhone 見なし）に、石田の後ろの備・島左近の後備え・島左近の隊の三組を一コマで組み
//   島左近の隊だけで 41ms（_f19 SPAWNLOG）→三組とも将と侍はその場で、足軽だけ一コマ二人ずつ（bhelp の queue 'foot'・数・並び・強さは同じ）。?k1214sk=0 で前
const K1214SK = !/[?&]k1214sk=0\b/.test(globalThis.location?.search || '');
// 12/14 02 UTC クラウドか（Opus・重さ）：⑩の石田の鉄砲衆（鉄砲八・足軽四）も同じコマに組んでいた→鉄砲と足軽も一コマ二人ずつ（数・並び・強さは同じ）。?k1214gq=0 で前
const K1214GQ = !/[?&]k1214gq=0\b/.test(globalThis.location?.search || '');
// 左近の手の侍・足軽は命を1.6倍・一撃を1.25倍（12/10 クラウドさ）。足軽を後から組む時も揃った所でもう一度（一人に一度だけ）
const sakonBuff = (g) => {
  if (!SAKON_STRONG || !g) return;
  for (const u of g.units) {
    if (!u || u.isPlayer || u.name || u.type === 'busho' || u._sakonB) continue;
    u._sakonB = true; u.hp = u.maxHp = Math.round(u.maxHp * 1.6); u.dmg *= 1.25;
  }
};
const FOG_HOLD = !/[?&]sekifog1208=0\b/.test(globalThis.location?.search || '');
const FOG_CLEAR_S = 70;   // 11/9 kaito：最初の三十秒で「見渡す限り軍勢」が見えるよう、霧は早く晴れる
const HOLD_S = 90;   // 11/15 クラウドさ K129：32→90（30分の大きさへ。島津を本陣で受ける時間）
// 11/14 クラウドか K129（kaito 11/6「30分ほど遊べる大きさ」）：本陣の前で島津を受けた後、伊勢街道へ抜ける島津を追い、道に座って撃つ捨て奸を二手まで崩す段（⑫）。
//   史実でも井伊・松平忠吉・本多は島津を追い、捨て奸に足を止められ、烏頭坂のあたりで豊久が討ち死にした
// 11/14 クラウドさ K127：一の手が本陣の前から百五十m 先で、坂まで歩くだけで四十〜八十秒かかり act bot が⑫の半ばで1260秒の時切れ。
//   同じ退き道の上で一つずつ手前へ（一の手＝道の二つ目の角の先・二の手＝元の一の手の坂）
const SUTE1 = A(-66, 34), SUTE2 = A(-36, 98);   // 捨て奸の一の手・二の手（島津の退き道 SHIMA_PATH の上）
// K661（kaito 11/25「立場を交換している戦は兵の布陣とか仕組みを全部コピー」）：退き口の兵の組（名の無い兵の数と並び）。
//   徳川編のこの戦と島津家編 s08（b_s08_sekigahara.js）が同じ表を使う。名のある将（頭）は各戦が前に足す
export const SEKI_ARMY = {
  shima: () => [{ type: 'samurai', n: 6 }, { type: 'gun', n: 8 }, { type: 'ashigaru', n: 14 }],   // 島津義弘の隊（義弘・豊久の後ろ）
  sute: () => [{ type: 'gun', n: 7 }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 8 }],     // 捨て奸の一手
  ii: () => [{ type: 'samurai', n: 8 }, { type: 'cavalry', n: 4 }, { type: 'ashigaru', n: 9 }],   // 井伊直政の手（直政・忠吉の後ろ）
  iiGun: () => [{ type: 'gun', n: 14 }],                                                          // 井伊の鉄砲衆
  honda: () => [{ type: 'cavalry', n: 3 }],                                                       // 本多忠勝の隊（忠勝の後ろ）
};
const S12_MIN = /[?&]k1756tm=0(&|$)/.test(globalThis.location?.search || '') ? 55 : 40, S12_MAX = 85;   // ⑫ 一手ごとの押し合い。坂で戦った時間だけ数える
// 11/9 kaito（docs/sekigahara_spec_1109.md）：前半十分は西軍が強い。寝返りは十分半ごろ。主人公は福島隊のそばから右翼へ、最後に島津の進路へ
const HOLD5S = 100;      // ⑤ 宇喜多の押し返しを福島隊のそばで持ちこたえる秒
const S5_MIN_T = 330;   // ⑤ は戦が始まって五分半より前には終えない（手本は3:00〜6:00。早く右翼へ着くと⑦の膠着が五分を越えて間延びする）
const RLINE = A(-272, 150);   // ⑦ 藤堂・京極の脇で大谷隊（平塚・戸田）の前進を止める線
const OTANI_FRONT = { x: RLINE.x - 14, z: RLINE.z };
const HOLD7S = 80;
// 11/14 クラウドか K129（kaito 11/6「30分ほど遊べる大きさ」）：⑨と島津の間に、笹尾山の麓の柵で島左近・石田の鉄砲衆を破る段（⑩）を差した。
//   史実でも石田の陣は宇喜多・小西より後まで持ちこたえ、黒田・細川が攻め続けた。左近は黒田の鉄砲に撃たれて退く（討てる将にはしない）
const S10_MIN = 100, S10_MAX = 150;   // ⑩ 柵の前で押し合う秒（戦線に加わった時間だけ数える）
// 11/14 クラウドし K127：寝返りは630秒より前に起こさないので、⑩200秒・⑫二手×100秒の上限が重なると act bot の1260秒を越えた（2222：⑩173秒・⑫1110秒〜時切れ）。⑩150・⑫一手30〜55秒に（2233：二の手の半ばで時切れ）
const CENTER9 = A(-350, 66);   // ⑨ 宇喜多の殿が踏みとどまる天満山の麓（大谷の陣が崩れた後、宇喜多・小西が横から押される）      // ⑦ 大谷隊の前を支える秒
const FLIP_MIN_T = 630; // 寝返りは戦が始まって十分半より前には起こさない（中盤で起こすと後半ずっと東軍の勝ちに見える）
const FALL_MAX = 190;   // ⑧ 小早川が動いてから大谷隊が崩れるまでの最長の秒（押し崩せなくても進む）
// 右上の目標（goals5・obj・setStages で同じ文）。行き先は地図で分かる名で（BU「ここ」は使わない）
//   討てる将（明石全登・島津豊久）の名は目標の文に入れない（victory_flow の namedKill が名を含む札を済みにし、段の途中で勝ちに締まる）
// 11/20 K467（kaito「十人ほどしか来ない。一気に大勢で来る」・k365-cloud-15）：西軍の「受ける」段の始めに、本人に近い布陣の塊を一度に寄せる。
//   関ヶ原の布陣の塊は五人ずつと小さいので、五人以上の六つを、本人から近い塊の方へ八歩出た所に横に並べて走り込ませる（兵は足さない・強さは変えない）。十八秒後にもう六つ
function sekiCharge(rt) {
  const me = rt.player?.u; if (!me || typeof location !== 'undefined' && /[?&]k467off/.test(location.search)) return;   // ?k467off：前後の写真の前（now_pair --flag=k467off=1）
  const go = () => {
    const P = me.pos; let best = null, bd = 1e9;
    for (const g of rt.army.groups) if (g._fjR && g.team !== me.team && g.count >= 4 && !g.routed && !g._fjGo) { const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; best = c; } }
    if (!best || bd > 220) return;
    const k = 8 / (bd || 1);
    chargeFujinBlocks(rt, { x: P.x + (best.x - P.x) * k, z: P.z + (best.z - P.z) * k }, { n: 6, min: 4, spread: 7 });
  };
  go(); rt.after(18, () => { if (!rt.over && !rt.flags.ending) go(); });
}
const G = [
  '井伊の赤備えと宇喜多先手前へ出る',
  '井伊の鉄砲衆と宇喜多の先手へ撃ちかける',
  '井伊と春日神社前の福島隊後方へ退く',
  '福島隊と宇喜多先手前で槍を合わす',
  '福島隊のそばで宇喜多の反撃に耐える',
  '中央右翼の藤堂・京極隊を救援する',
  '藤堂・京極の陣前で大谷隊を受ける',
  '藤堂・京極の陣前で大谷隊を押し崩す',
  '天満山の麓で西軍中央を突破する',
  '笹尾山の麓で石田の陣を押し崩す',
  '陣場野の本陣前で島津の突入を受ける',
  '伊勢街道の坂で島津の捨て奸を追い崩す',
];
const NOUN = ['宇喜多の先手', '井伊の鉄砲衆', '春日神社', '宇喜多の先手', '宇喜多勢', '藤堂・京極の隊', '大谷隊', '大谷隊', '宇喜多・小西の殿', '石田の陣', '島津の隊', '島津の捨て奸'];
// 目標文から地名を取り出す共通処理では、長い十段の文から名が取れず距離だけになる。
// 12/07 kaito の十五分の流れ（docs/requirements/関ヶ原_15分設計.md・「俺が送ったやつ」）：十三の任務の順へ組み替えた。
//   霧の待ち→抜け駆け→最初の射撃→福島の突撃→藤下→天満山の膠着→黒田へ→左近の柵（狙撃）→本陣の前進→寝返り（柵の前から見届ける）→三成の旗本→島津の退き口（直政の被弾）→首実検。
//   藤堂・京極の救援と大谷の正面戦（前の⑥⑦⑧）・天満山の突破（⑨）・捨て奸の追撃（⑫）は通らない。?k06old=1 で前の十二の段
const NEW15 = typeof location === 'undefined' || !/[?&]k06old=1(&|$)/.test(location.search);
// 12/08 クラウド K825（kaito 12/07「両陣が陣を組んで間合いを空けて止まる。井伊・松平の数騎で真ん中へ出て鉄砲を放つ→戦が始まる→すぐ戻る→福島勢が後ろから来る。
//   任務は『その場所に着いたら済み』で次々に進めない」）：抜け駆けは直政・忠吉と数騎（徒の鉄砲四）だけ。井伊の槍の手と鉄砲衆は陣に残り、④で福島に続いて出る。
//   段は着いた事でなく出来事（数騎の鉄砲・駆け戻り・福島勢の到来）で進む。兵の数は同じ（井伊の手と鉄砲衆から分けただけ）・?k825=0 で前
// 12/10 mini JPjoy t37（kaito 12/11 7・17「〜を待つ任務はやめる」「何もしないのに勝手に終わる」）：寝返りの前後の二段を、見る・整えるから柵の口の石田勢と斬り合う任務へ。
//   大谷の崩れは寝返りから百三十秒に加え、寝返りの後に本人が柵の前で三十秒斬り結ぶまで待つ（五分で救済）。?k1211fl=0 で前
const K1211FL = typeof location === 'undefined' || !/[?&]k1211fl=0(&|$)/.test(location.search);
// 12/11 クラウドか（kaito_play_1211 の17「何もしないのに勝手に終わる」）：描かずの初めての人の通しで、⑦「島左近の隊を退かせる」は柵の口の六十m 内に立つだけで五十五秒数えて済み、
//   ⑧「柵の口から出る石田の兵を討ち返す」は左近が撃たれて五十秒の時の切りで寝返りへ進んだ（その間の本人の討ち取り 一人ずつ）。
//   ⑦は本人のそば二十五m に敵がいる斬り合いの時だけ数え、左近が撃たれるのは本人が二人討ってから。⑧の寝返りも本人が二人討つか三十秒斬り結んでから（柵の前で五分の救い）。
//   その間に本人のそばが空かないよう、柵の口から打って出る石田の新手を左近が撃たれてから大谷の崩れまで四度足す（五→九度）。?k1211sk=0 で前
const K1211SK = typeof location === 'undefined' || !/[?&]k1211sk=0(&|$)/.test(location.search);
// 12/12 08:40 UTC クラウド k06 持ち主（act bot 携帯 0809：⑩の712〜1520秒の八百秒、本人が柵の前の印に立ったまま討ち取り8のまま・二十五m 内は逃げる兵一人＝札は救いの刻だけで進んだ）：
//   quietSally は度数を足してから組を作り、兵の上限で組が出せない時も度数だけ使って空振りした（④⑤だけ 11/29 に戻してあった）→⑩⑪⑦⑧⑨も出せなければ度数を戻し、空き五秒の後にまた出す（数・強さ・上限は同じ）。?k1212qs=0 で前
//   後の bot 二本でも⑩は新手五度を左近の被弾の前に使い切り、八十秒ほど本人のそばが空いた→⑩は左近の被弾を待たず大谷の崩れまで九度（空き五秒は同じ）
const K1212RUN = typeof location === 'undefined' || !/[?&]k1212run=0(&|$)/.test(location.search);
const K1212UK = typeof location === 'undefined' || !/[?&]k1212uk=0(&|$)/.test(location.search);
const K1212QS = typeof location === 'undefined' || !/[?&]k1212qs=0(&|$)/.test(location.search);
// 12/12 13 UTC クラウド k06 持ち主（台帳 12:40 の行：⑧の柵で島左近の隊が move のまま本人の十m 内を歩くだけで討ち取り 0〜1）：本人が隊の二十m 内に入ったら、持ち場へ着く前でもその場で槍を揃えて攻める（?k1212sa=0 で前）
const K1212IJ = typeof location === 'undefined' || !/[?&]k1212ij=0(&|$)/.test(location.search);
const K1212SA = typeof location === 'undefined' || !/[?&]k1212sa=0(&|$)/.test(location.search);
const K1212NK = K1212C && (typeof location === 'undefined' || !/[?&]k1212nk=0(&|$)/.test(location.search));   // 12/12 15:30 UTC クラウド k06：①②の印と数騎の追い付きを NK（C5 の撃つ所）に揃える
const K1212RD = typeof location === 'undefined' || !/[?&]k1212rd=0(&|$)/.test(location.search);   // 12/12 10:10 UTC クラウド k06：①で本人が数騎より先に両陣の間へ着いたら、数騎は歩きをやめて駆けて追う
const pk = (rt) => rt.stats?.kills || 0;
// 12/12 13:55 UTC クラウド k06 持ち主（台帳 12:40・13:20 の [未]「通しが 1290〜1820秒で十五分を越える」・K804 kaito 12/07「15分くらいでいい」）：
//   30分の大きさの時に伸ばした待ちの秒を縮める（本人の働きが要る条件はそのまま）。⑧左近を撃つ 90→60秒・救い 240→170秒、寝返りから大谷の崩れ 130→90秒、
//   ⑪島津を本陣で受ける 90→55秒・救い 180→120秒（?k1212tm=0 で前）
const K1212RB = typeof location === 'undefined' || !/[?&]k1212rb=0(&|$)/.test(location.search);   // 12/12 17:15 UTC クラウド k06：旗本の手前で石田の後ろの備と斬り結ぶ間も⑩の三成の数えに入れる
const K1212T57 = typeof location === 'undefined' || !/[?&]k1212t57=0(&|$)/.test(location.search);   // 12/12 JPjoy t57：④⑤で福島の手と宇喜多の備を本人の方へ寄せる
const K1212TM = typeof location === 'undefined' || !/[?&]k1212tm=0(&|$)/.test(location.search);
const K1219RC = typeof location === 'undefined' || !/[?&]k1219rc=0(&|$)/.test(location.search);
const K1219GAP = typeof location === 'undefined' || !/[?&]k1219gap=0(&|$)/.test(location.search);
// 柵の区画（wallLine と同じ分け方・segLen 6）のうち、中ほどが GAP の z から GAP_HALF の内にある物の番号
function fenceGaps() {
  const out = []; let k = 0;
  for (let i = 0; i < FENCE.length - 1; i++) {
    const [ax, az] = FENCE[i], [bx, bz] = FENCE[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 6));
    for (let j = 0; j < n; j++, k++) if (Math.abs(az + (bz - az) * (j + 0.5) / n - GAP.z) < GAP_HALF) out.push(k);
  }
  return out.length ? out : [5, 6];
}
// K1756-119：通しが 19〜20 分（決めは 12〜18 分）。討つ数の条件はそのまま、待ちの下限だけ詰める（左近を撃つ 60→45秒・寝返りから大谷の崩れ 90→60秒。下の ⑫ の下限も 55→40秒。島津を受ける 55秒は試しの決まりなので変えない。?k1756tm=0 で前）
const K1756TM = !/[?&]k1756tm=0(&|$)/.test(globalThis.location?.search || '');
const TM_SHOT = K1756TM ? 45 : K1212TM ? 60 : 90, TM_SHOT_MAX = K1212TM ? 170 : 240, TM_OTANI = K1756TM ? 60 : K1212TM ? 90 : 130, TM_HOLD = K1212TM ? 55 : 90, TM_HOLD_MAX = K1212TM ? 120 : 180;
// 12/14 kaito（関ヶ原②）：口火の前に敵を出さない・福島隊の脇で抜け駆けの掛け合い（?k1214kage=0・?k1214kani=0 で前）
const K1214KAGE = typeof location !== 'undefined' && /[?&]k1214kage=0(&|$)/.test(location.search);
const K1214KANI = typeof location === 'undefined' || !/[?&]k1214kani=0(&|$)/.test(location.search);
const K1214MEN = typeof location === 'undefined' || !/[?&]k1214men=0(&|$)/.test(location.search);
const K1219RB = typeof location === 'undefined' || !/[?&]k1219rb=0(&|$)/.test(location.search);   // 12/19 ⑪の数えに島左近・蒲生の手との斬り合いも入れる
const K1219GP = typeof location === 'undefined' || !/[?&]k1219gp=0(&|$)/.test(location.search);   // 12/19 ⑩の終わりの印を柵の口の内へ
const K1219IP = typeof location === 'undefined' || !/[?&]k1219ip=0(&|$)/.test(location.search);   // 12/19 ①の印を数騎に付ける
const K1219SP = typeof location === 'undefined' || !/[?&]k1219sp=0(&|$)/.test(location.search);   // 12/19 ⑩の新手と打って出た後備えは本人へ半ばの刃
const K1227M3 = typeof location === 'undefined' || !/[?&]k1227m3=0(&|$)/.test(location.search);   // 12/27 ③の退く道でも西軍の備が本人を追い続けない（K1219M6 と同じ型）
const K1219M6 = typeof location === 'undefined' || !/[?&]k1219m6=0(&|$)/.test(location.search);   // 12/19 ⑥の道中で西軍の備が本人を追い続けない
const K1219M11 = typeof location === 'undefined' || !/[?&]k1219m11=0(&|$)/.test(location.search);   // 12/19 ⑪の間、三成の家中でない西軍の備が本人を追い続けない
const K1224Q10 = typeof location === 'undefined' || !/[?&]k1224q10=0(&|$)/.test(location.search);   // 12/24 寝返りの後の柵の段で本人の八m 内に敵がいない間が十五秒続けば、柵の口の一番近い石田の手が本人へ打ちかかる
const K1225QW = typeof location === 'undefined' || !/[?&]k1225qw=0(&|$)/.test(location.search);   // 12/25 ⑪の打ちかかりの見張りを旗本の二百二十m まで
const K1225SA = typeof location === 'undefined' || !/[?&]k1225sa=0(&|$)/.test(location.search);   // 12/25 寝返りの前の柵の段も左近の手の本人への刃を半ばに
const K1225SM = typeof location === 'undefined' || !/[?&]k1225sm=0(&|$)/.test(location.search);   // 12/25 ⑪の受け合いの後も同時に打つのは三人まで（柵の段 K1220AM と同じ）
const K1225SK = typeof location === 'undefined' || !/[?&]k1225sk=0(&|$)/.test(location.search);   // 12/25 寝返りの後の柵の段は左近の手の本人への刃を半ばに（⑩の新手 K1219SP と同じ）
const K1219Q11 = typeof location === 'undefined' || !/[?&]k1219q11=0(&|$)/.test(location.search);   // 12/19 ⑪で本人のそばに三成の家中がいない間が十秒続けば、一番近い家中の手が本人へ打ちかかる
const K1226QT = typeof location === 'undefined' || !/[?&]k1226qt=0(&|$)/.test(location.search);   // 12/26 ⑪で呼ぶ家中の手が三人に足りなければ、旗本の後ろから旗本の手を本人へ
const K1219S12 = typeof location === 'undefined' || !/[?&]k1219s12=0(&|$)/.test(location.search);   // 12/19 ⑫の道の先駆け（far）も⑦⑧と同じく見えない間は駆けて本人へ追いつく
const K1220M10 = typeof location === 'undefined' || !/[?&]k1220m10=0(&|$)/.test(location.search);   // 12/20 柵の島左近の段（松尾山の前）も⑪と同じく、三成の家中でない西軍の備が本人を追い続けない
// 12/23 19:30 UTC クラウド k06 持ち主（描かずの足跡 _k06_s10chain：⑩の終わり (-640,-306) から⑪の受ける所 HOLD5 (-179,-58) まで五百二十m、
//   950〜1080秒の百三十秒あまり本人の二十m 内に敵0で一人野を歩いた＝act bot 1325 の⑪ 190秒 討2 の大半）：⑪の始めに本人が受ける所から二百五十m より遠ければ、
//   K667 の書いたボタン（「本陣の前へ駆け戻る」・押した時だけ移す・歩いて近づけば消える）を出す。島津の数・強さ・道は同じ。?k1223wp=0 で前
const K1223WP = typeof location === 'undefined' || !/[?&]k1223wp=0(&|$)/.test(location.search);
// 12/24 クラウド k06 持ち主（台帳 12/24 01:50 の [未]「島津の隊の生き数 6〜12 人（書いた数 30）・林の奥から出て四百五十m 歩く」）：
//   ①出所を島津の道の二つ目（SHIMA_PATH[1]＝(-320,-77)・本陣の前まで百四十m）に（前は四百m 奥の林から歩いて百三十秒かかった。見えている時は spawn_sight が脇・奥へずらす）
//   ②組んだ後に他の組の見直し（fit の shedFar）と遠い組の眠らせ（sleepFarFor）で削られないよう島津の隊に _noShed・noSleepFar。数・強さ・道は同じ。?k1224sh=0 で前
//   残り：組んだ時に十一人（書いた三十）＝出る時に上限が本人のそばで斬り合う兵で埋まり、fit が足軽・鉄砲を削る（外せる遠い兵が無い）
const K1225TE = typeof location === 'undefined' || !/[?&]k1225te=0(&|$)/.test(location.search);   // 12/25 ⑪で本人が受け合った後は島津の傷の四分の一を半ばへ戻し、受けの長引きに刻限
const K1225TN = typeof location === 'undefined' || !/[?&]k1225tn=0(&|$)/.test(location.search);   // 12/25 ⑪の島津を本人でない者の傷の全部に四分の一（失血・崩しも）
const K1224JG = typeof location === 'undefined' || !/[?&]k1224jg=0(&|$)/.test(location.search);   // 12/24 16:50 小西・島津・小早川の幕の北と東にも口（本人が内に詰まらない）
const K1224SH = typeof location === 'undefined' || !/[?&]k1224sh=0(&|$)/.test(location.search);
const K1224NP = typeof location === 'undefined' || !/[?&]k1224np=0(&|$)/.test(location.search);   // 12/24 13時 ⑪の島津を本人でない兵の刃に固く
const K1224TK = typeof location === 'undefined' || !/[?&]k1224tk=0(&|$)/.test(location.search);   // 12/24 11時 ⑪の島津の枠を、見えていない徳川方の名の無い兵を外して空ける
// 島津の出所：道の二つ目から林の出口へ戻りながら、画面に見えていない一番前の所（どこも見えていれば道の二つ目＝spawn_sight が脇・奥へずらす）
const shimaSpot = (rt) => {
  const [p0, p1] = SHIMA_PATH;
  for (const k of [1, 0.75, 0.5, 0.25, 0]) { const q = { x: p0.x + (p1.x - p0.x) * k, z: p0.z + (p1.z - p0.z) * k }; if (!seenSpot(rt, q.x, q.z)) return q; }
  return p1;
};
const K1223BR = typeof location === 'undefined' || !/[?&]k1223br=0(&|$)/.test(location.search);   // 12/23 柵の口の段で息が尽きた時だけ一呼吸（1.5秒）周りの打ち込みを引かせる（八秒に一度まで）
const K1220AM = typeof location === 'undefined' || !/[?&]k1220am=0(&|$)/.test(location.search);   // 12/20 柵の口の段（F.step 10）は本人へ同時に打ち込む数を三人まで（囲まれて命が半分より上は共通の四人のまま）
const K825 = NEW15 && (typeof location === 'undefined' || !/[?&]k825=0(&|$)/.test(location.search));
// 01/02 kaito2 フル五（自動の目 1/02・docs/specs/k0102_fuda_emono.md）：③の札「鉄砲で宇喜多の先手を撃ち倒す」は本人が撃つと読めるが、本人は槍の足軽で、撃つのは井伊の数騎の鉄砲六丁。
//   札を、起きる事（kaito 12/12 C5「鉄砲が口を切る」）と本人のする事に合わせる（?k0102em=0 で前）
const K0102EM = typeof location === 'undefined' || !/[?&]k0102em=0(&|$)/.test(location.search);
const G15 = [
  '霧の中、井伊の鉄砲衆の脇で槍を構える',
  K825 ? (K1212C ? '松平忠吉・井伊直政公と前に出よう' : '霧の中を駆け、両陣の間へ出る') : '井伊の赤備えに続き、宇喜多の先手の前へ出る',
  K825 ? (K1212C ? (K0102EM ? '口火を切る鉄砲衆の脇を固める' : '鉄砲で宇喜多の先手を撃ち倒す') : '数騎の鉄砲が口火を切る。撃ち手を槍で守る') : '井伊の鉄砲衆を守り、最初の射撃を支える',
  K825 ? '福島隊の脇へ駆け戻り、福島勢と打ちかかる' : '春日神社の前へ退き、突っ込む福島隊に続く',
  '藤下で宇喜多の先手を押し崩す',
  '宇喜多の先手を天満山の麓へ押し返す',
  '北の岡山の麓へ回り、黒田長政の隊に加わる',
  '笹尾山の麓の柵で、島左近の隊を退かせる',
  K1211FL ? '家康の本陣が前へ。柵の口から出る石田の兵を討ち返す' : '家康の本陣が前へ。柵の前で隊列を整える',
  K1211FL ? '松尾山が動いた。柵の口の石田勢を斬り、西軍を崩す' : '松尾山が動いた。柵の前を守り、大谷隊の最期を見届ける',
  '笹尾山を登り、石田三成の旗本を追い落とす',
  '陣場野の本陣の前で、島津の退き口を受ける',
  '床几場の首実検へ進み出る',
];
const NOUN15 = ['井伊の鉄砲衆', K825 ? '両陣の間' : '宇喜多の先手', K825 ? '井伊・松平の数騎' : '井伊の鉄砲衆', K825 ? '福島正則の隊' : '春日神社', '宇喜多の先手', '宇喜多勢', '黒田長政の隊', '島左近の隊', K1211FL ? '石田勢' : '家康の本陣', K1211FL ? '石田勢' : '大谷隊', '石田の陣', '島津の隊', '床几場'];
// 十五分の流れで済んだと見る印（段の番号は前の作りのまま使う：⑥＝黒田へ・⑩＝柵・⑪＝島津・⑫＝首実検）
const C15 = [(F) => F.step >= 1, (F) => F.step >= 2, (F) => F.step >= 3, (F) => F.step >= 4, (F) => F.step >= 5, (F) => F.step >= 6, (F) => F.step >= 10,
  (F) => !!F.sakonShot, (F) => !!F.flipT, (F) => !!F.otaniDown, (F) => !!F.sakonDown, (F) => F.step >= 12, (F) => !!F.won];
// 12/25 K1497：右上の任務の一覧で六つにまとめる段（G15 の番号）。まとめの最後の段が済んだ時だけ済みの印（?k1225g6=0 で前の十二）
const K1225G6 = typeof location === 'undefined' || !/[?&]k1225g6=0(&|$)/.test(location.search);
const G6_K06 = [[1, 2], [3, 4, 5], [6, 7], [8, 9, 10], [11], [12]];
const K1225QC = typeof location === 'undefined' || !/[?&]k1225qc=0(&|$)/.test(location.search);   // 12/25 ⑪の本陣の前の新手も見えない所から本人へ追いつく
const K1226M6 = typeof location === 'undefined' || !/[?&]k1226m6=0(&|$)/.test(location.search);   // 12/26 ⑥⑩の縛りに宇喜多の先鋒（本多政重・延原土佐）も
// 12/26 05:20 UTC クラウド k06 持ち主（act bot 携帯 0504＝946秒 倒れた：⑥の北への道 (-494,16) で『本多政重の備 一』十六人が本人を狙い、続く小西の手と九秒で 100→0）
//   →宇喜多の先鋒の本多政重・延原土佐の備（布陣図 docs/fujin/k06_sekigahara.md 75行）が⑥（K1216F・K1219M6）と⑩（K1219M11）の縛りの名に無かった。名に足す（数と刃は同じ）
const W6RE = K1226M6 ? /宇喜多|明石|岡越前|長船|浮田|宍甘|小西|大谷|新手|本多政重|延原/ : /宇喜多|明石|岡越前|長船|浮田|宍甘|小西|大谷|新手/;
const W10RE = K1226M6 ? /宇喜多|明石|岡越前|長船|浮田|宍甘|小西|大谷|平塚|戸田|新手|本多政重|延原/ : /宇喜多|明石|岡越前|長船|浮田|宍甘|小西|大谷|平塚|戸田|新手/;
// 12/27 21:05 UTC クラウド k06 持ち主（急がば回れ・一か所）：③（K1227M3）・⑥（K1219M6）・⑩⑪（K1219M11）の「退く道で西軍の備が本人を追い続けない」縛りは同じ型の写しが三つあった→ここ一か所に。
//   前線の部品（k06/zenmen1218.js）の組も、ここで縛った物（g._rbHold）はつなぎが attack に戻さない（12/27 21:35・?k1227rb=0 で前）。
//   一秒に一度呼ぶ。本人の六十m 内の名の合う備を、本人と逆へ二十五m の持ち場に縛り（打って出るのは十二歩まで）、本人を狙う兵が十m より離れたら狙いを外す。数と刃は同じ。key は段ごとの一度きりの印
function retreatBind(rt, P, key, re, skip) {
  for (const g of rt.army.groups) {
    if (!g || g.team !== 1 || g.routed || g.noAI || g.historicalOrders || !alive(g) || skip && skip(g)) continue;
    if (!re.test(g.name || '')) continue;
    if (!g[key]) {
      const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
      if (d <= 60) {
        const k = 25 / Math.max(1, d);
        g[key] = true; g._rbHold = true; g.order = 'hold'; g.anchor = { x: c.x + (c.x - P.x) * k, z: c.z + (c.z - P.z) * k }; g.dest = null; g.path = null; g.onArrive = null; g.guard = true; g.stay = true;
        g.aggro = Math.min(g.aggro ?? 12, 12); g.seekRange = Math.min(g.seekRange ?? 16, 16);
      }
    }
    for (const u of g.units) if (u.alive && u.target === rt.player.u && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 10) u.target = null;
  }
}
const K1226SL = typeof location === 'undefined' || !/[?&]k1226sl=0(&|$)/.test(location.search);   // 12/26 柵の段で打って出た石田の新手は柵の口の九十m より先へ本人を追わず柵へ戻る
// 12/26 10:00 UTC クラウド k06 持ち主（act bot 携帯 0944-3＝柵の段 908→1521秒の六百秒：足跡 q3 で 949〜1373秒、打って出た石田の新手 十四〜十七人が
//   本人を柵の口 (-561,-171) から東南へ二百m 余り (-436,-80) まで追い続け、本人は旗本の二百二十m の外で数えも呼び出しも止まったまま 1470秒にやっと戻った）
//   →柵の段の打って出た手（新手・後備え）は柵の口から九十m より先へ出たら追いを止め、柵の口の内へ戻って持ち場で構える（数・刃・度数は同じ。消さない）
// 12/26 11:00 クラウド k06 持ち主（10:30 の残り「柵の口で本人の二m 内の味方が〇〜二人のまま囲まれる」0742・0612・1010-3）：柵の段で本人の十二m 内に敵が六人以上・八m 内の味方が二人以下の間は、
//   黒田・加藤・数騎の攻めの手（柵の東の野にいる手だけ）の陣を本人の所へ寄せる（二秒ごと・兵は足さず数と刃は同じ・柵の口の内へは引き込まない）。?k1226sg=0 で前
const K1226SG = typeof location === 'undefined' || !/[?&]k1226sg=0(&|$)/.test(location.search);
const K1226M6P = typeof location === 'undefined' || !/[?&]k1226m6p=0(&|$)/.test(location.search);   // 12/26 ⑥（黒田の隊へ回る）にも行き先の印を立てる
const K1226H5 = typeof location === 'undefined' || !/[?&]k1226h5=0(&|$)/.test(location.search);   // 12/26 ⑤の持ちこたえに、先手の前で打ちかかる大谷方（平塚・戸田）との斬り合いも数える
// 12/26 10:15 UTC クラウド k06 持ち主（act bot 携帯 0944-3＝⑤が 337→609秒の二百七十秒：足跡 q3 で本人は宇喜多先手前の印の八十〜九十m 手前 (-550,180) で
//   平塚為広の手・備の二〜五人と百五十秒斬り合ったが、⑤の数え（fighting5）は宇喜多の名の手だけで、持ちこたえが進まなかった）
//   →先手の前の九十m 内で、西軍の生きた兵二人以上と二十m 内で斬り合う間も数える（数・刃・度数は同じ）
// 12/26 13:00 UTC クラウド k06 持ち主（act bot 携帯 1242-3＝『笹尾山を登り、三成の旗本を追い落とす』が 835→1416秒の五百八十秒・討ち取り四つ：
//   足跡 pos2 で 1069〜1259秒、宇喜多も小西も崩れた後（F.westDown）なのに『小西の二の備 右の手・左の手』（布陣の後立ちの塊）の十三人が本人を柵の口の東へ追い続け、
//   本人は旗本へ寄れず避け続けた。westFall は立っていた布陣の塊しか崩さず、後から立った塊や崩れの網から漏れた塊が残った）
//   →崩れの後の柵の段は一秒ごとに、三成の家中・島津でない西軍の塊（宇喜多・小西・大谷・平塚・戸田ほか）で崩れていない物を崩す（逃げるだけで消さない・数と刃は同じ・?k1226kr=0 で前）
const K1226KR = typeof location === 'undefined' || !/[?&]k1226kr=0(&|$)/.test(location.search);
const KR_RE = /^(宇喜多|明石|岡越前|長船|浮田|宍甘|小西|大谷|平塚|戸田|本多政重|延原)/;
// 12/26 13:15 UTC クラウド k06 持ち主（act bot 携帯 1301-1＝979秒 倒れた：⑪で島津義弘の隊二十四人が本人へ寄せ、命が満ちた所から九秒で尽きた。
//   受けた傷は鉄砲 107・侍 29＝囲む刃は三人までに絞ってある（K1225SM）が、隊の鉄砲が四分の三を占め、命が半分を切ってからも一発二十が続いた）
//   →⑪の間、本人の命が六割を切ったら島津義弘の隊の本人への倍を 0.45→0.25（鉄砲の弾にも効く）。命が戻れば元へ。味方の備への強さ・数・寄る数は同じ（?k1226sj=0 で前）
const K0102SG = typeof location === 'undefined' || !/[?&]k0102sg=0(&|$)/.test(location.search);
const K0102SS = typeof location !== 'undefined' && /[?&]k0102ss=1(&|$)/.test(location.search);   // ⑪も野に残る味方の手を本人の方へ（下の nearPull の注）。01/02 16:20 既定で切（act bot 1610 三本で井伊の止まりが小西の前へ移っただけ・独りも減らず。?k0102ss=1 で入る）
const K1226SJ = typeof location === 'undefined' || !/[?&]k1226sj=0(&|$)/.test(location.search);
// 12/26 18:20 クラウド k06 持ち主 K1226UK（act bot 携帯 1805-3＝337秒 倒れた：④⑤の藤下で布陣の表の宇喜多の後ろの備＝本多政重の備 二・延原土佐の備 一二の十八人に囲まれ、
//   命が満ちた所から足軽の突き四十を続けて三秒で尽きた。宇喜多の二・三の備（0.5）と違い、布陣の表から足した備は本人への倍が一のまま）
//   →④⑤の間、本人の命が六割を切ったら宇喜多方の備の本人への刃を 0.5 まで下げる（もっと浅い倍の備はそのまま）（命が戻れば元へ・味方への強さ・数・寄る数は同じ）。?k1226uk=0 で前
const K1226UK4 = typeof location === 'undefined' || !/[?&]k1226uk4=0(&|$)/.test(location.search);   // 12/26 ②③も同時に打つのは三人まで・命が減れば敵の本人への刃を浅く
// 12/26 23:50 UTC クラウド k06 持ち主 K1226NN（act bot 2347＝219秒 倒れた：③で命五割に下がっても名の無い敵の手の侍の一太刀が四十八のまま＝床が倍を受けず）
//   →縛りの名の照らしが /./ で、名の無い組（名が空）を外していた。②③は全部の組、④⑤⑥は名の無い組も縛りに入れる。?k1226nn=0 で前
const K1227HS = typeof location === 'undefined' || !/[?&]k1227hs=0(&|$)/.test(location.search);   // 12/27 ⑪の受ける所に着いたら一度だけ声
const K1226NN = typeof location === 'undefined' || !/[?&]k1226nn=0(&|$)/.test(location.search);
// 12/27 02:30 UTC クラウド k06 持ち主 K1227GC（act bot 0209＝443秒 倒れた：⑥で命五割五分から小西の二の備の鉄砲二十八、命二十六で二十六＝縛りの弾の倍 gunMultPlayer は
//   一発三割五分の止め〈player_hurt.js takeBullet〉に隠れて効いていなかった）→縛りの組には共通の g.gunCapPlayer で止めも下げる（命六割の下 0.6＝二十一・三割の下 0.35＝十二）。?k1227gc=0 で前
const K1227GC = typeof location === 'undefined' || !/[?&]k1227gc=0(&|$)/.test(location.search);
// 12/27 03:20 UTC クラウド k06 持ち主 K1227AL（act bot 0310＝451秒 倒れた：⑤で小西行長の隊に囲まれ命三十一で足軽の一突き四十＝④⑤の縛りの名の表に小西が無かった。
//   0222-2＝1293秒 倒れた：最後の段〈step 12〉で名無し toyotomi 四人の侍の一太刀二十二が続いた＝最後の段は縛りの外）→名の表をやめ、縛りの段（②〜⑥）は敵の全部の組に掛ける。
//   0327＝633秒 倒れた：⑩の柵で石田の新手・小西の手・岡越前の備に四十秒削られた＝⑩の表にも無かった→⑩も敵の全部の組に。
//   最後の段も②③と同じ縛り（同時に打つのは三人まで・命六割の下で刃半ば・三割の下で 0.3）。数・寄る数・味方への刃は同じ。?k1227al=0 で前
const K1227AL = typeof location === 'undefined' || !/[?&]k1227al=0(&|$)/.test(location.search);
// 12/27 04:10 UTC クラウド k06 持ち主 K1227FL（act bot 0342＝418秒 倒れた：⑤で命三割を切って縛り 0.3 が掛かった後も、明石の槍の手の足軽の一突き十二が三人から続いた。
//   十二は player_hurt.js の「構えずに受けた刃の床」（命の五割×playerTaken×組の倍 0.3）そのもの＝上限 hitCapGm より床が上で、床が刃を決めていた）
//   →縛りが三割の下（ukLow 3）の間だけ、床の下限を 0.25・床の倍を八割（共通の決まりの一番下）に、命五割の下の一呼吸の引きも五秒に一度・二秒に（⑩の HC2 と同じ手）。
//   敵の数・寄る数・味方への刃・命が満ちた時の刃は同じ。?k1227fl=0 で前
const K1227FL = typeof location === 'undefined' || !/[?&]k1227fl=0(&|$)/.test(location.search);
const K1227PB = typeof location === 'undefined' || !/[?&]k1227pb=0(&|$)/.test(location.search);   // 12/27 ⑫にも一呼吸の引き・⑩の引きの線を命三割に（下の K1226HC の所）
const K1227SG = typeof location === 'undefined' || !/[?&]k1227sg=0(&|$)/.test(location.search);   // 12/27 縛りの倍を兵から拾った組にも（下の K1227SG の所）
// 12/27 11:25 UTC クラウド k06 持ち主 K1227S11（act bot 1118＝966秒・1110-2＝1183秒 倒れた：⑪の島津の退き口で島津義弘の隊・先駆けに囲まれ、命六十一から五秒で〇＝受け合いの前は同時に打つ数に縛りが無く、一呼吸の引きも⑪に無かった）
//   →⑪は受け合いの前も同時に打つのは三人まで、命五割の下で八秒に一度の一呼吸の引き（④⑤⑥・⑫と同じ手）。敵の数・寄る数・刃は同じ。?k1227s11=0 で前
const K1227S11 = typeof location === 'undefined' || !/[?&]k1227s11=0(&|$)/.test(location.search);
const K1227U7 = typeof location === 'undefined' || !/[?&]k1227u7=0(&|$)/.test(location.search);   // 12/27 ②〜⑥・⑫の縛りに入る線を命七割に（下の ukStep の所）
// 12/27 08:30 UTC クラウド k06 持ち主 K1227F4（act bot 0633＝306秒 倒れた：④の始め 287秒、命百から三秒で四十七＝本多政重の備 二と延原土佐の備の床の一太刀が重なった。
//   命六割より上は縛り（K1226UK）の外で、囲まれると刃の後の猶予も 0.3秒まで縮み、一太刀二十余りが二つ続いた）
//   →②〜⑥で命が六割より上の時に一度に二割より深く削られたら、六秒に一度、一呼吸（1.5秒）周りの打ち込みを引かせる（K1226HC4 と同じ手）。
//   一太刀は通る・敵の数・寄る数・刃は同じ。三秒に二太刀の重なりだけを止める。?k1227f4=0 で前
// 同じ回 K1227Q5（act bot 0628：⑪の 921〜1121秒、本人は旗本の百三十〜百九十m 東で敵0・討ち2＝K1226QT の旗本の手〈三度〉を使い切った後の空き二百秒）
//   →旗本の手を五度まで（一度ごとに侍二・足軽四・本人への刃は半ばのまま）。新しい手は家中の手が尽きた時だけ。?k1227q5=0 で前
const K1227Q5 = typeof location === 'undefined' || !/[?&]k1227q5=0(&|$)/.test(location.search);
// 12/27 10:20 UTC 重さの帳 gate（BUDGET_N=3・PAIR）で F4 入り＝描く回数 86・81／同じ箱の旧 63・58（+35%）・三角 +60% が二組続いた。F4 を切ると 70・75／旧 78・73 で並ぶ
//   （打ち込みを引かせると bot が前へ出て、見える兵の塊が増える見込み）→ F4 は既定で切る（?k1227f4=1 で入り）。④の始めの重なりは別の手で
const K1227F4 = typeof location !== 'undefined' && /[?&]k1227f4=1(&|$)/.test(location.search);
const K1227GR = typeof location === 'undefined' || !/[?&]k1227gr=0(&|$)/.test(location.search);
const K1227G3 = typeof location !== 'undefined' && /[?&]k1227g3=1(&|$)/.test(location.search);   // 12/27 13:20 共通の def.floorGap に替えたので既定で切り（?k1227g3=1 で入り）   // 12/27 GR の猶予を三秒に（1255＝465秒 ⑥で命九十一から侍の床四十八が三秒に二つ）   // 12/27 F4 の代わり：敵を動かさず刃の後の猶予だけ延ばす
// 12/27 21:10 UTC クラウド k06 持ち主 K1227WK（act bot 携帯 描かず 2052＝1888秒：⑪「笹尾山を登り、石田三成の旗本を追い落とす」が 1132→1731秒の五百九十九秒＝十分の救いで済んだ。
//   その段で本人は二十一人討っていたが、数え（fought11m）は旗本の百五十m 内の斬り結びだけで、柵の口の前で追ってくる敵を討っても進まなかった。2059 は七十秒で済んで全 1113秒）
//   →崩れの後に本人が十二人討ち、崩れから百五十秒過ぎれば三成は落ちる（立つだけでは落ちない・救いの十分も同じ・?k1227wk=0 で前）
const K1227WK = typeof location === 'undefined' || !/[?&]k1227wk=0(&|$)/.test(location.search);
const K1227UN = typeof location === 'undefined' || !/[?&]k1227un=0(&|$)/.test(location.search);   // 12/27 命が減った時の縛りを、後から出た組にも掛け直す
const K1226HC = typeof location === 'undefined' || !/[?&]k1226hc=0(&|$)/.test(location.search);   // 12/26 一太刀の上限にも組の本人への倍を掛ける（hitCapGm）
const K1226UK = typeof location === 'undefined' || !/[?&]k1226uk=0(&|$)/.test(location.search);
const K1226QW = typeof location === 'undefined' || !/[?&]k1226qw=0(&|$)/.test(location.search);   // 12/26 ⑪の島津の着く前の先駆けは四人の小さな波
const K1226QN = typeof location === 'undefined' || !/[?&]k1226qn=0(&|$)/.test(location.search);   // 12/26 ⑪の島津の着く前に先駆けを一つずつ本人の二十m まで寄せる
const K1225FW = typeof location === 'undefined' || !/[?&]k1225fw=0(&|$)/.test(location.search);   // 12/25 まとめの最後の段の後の流れの札は、その段が済んでから済みに
// 前の段の文（G の番号）→十五分の流れの文
const g15 = (k) => (NEW15 ? G15[[1, 2, 3, 4, 5, 6, 6, 9, 10, 7, 11, 12][k]] : G[k]);
const PLACE = [K825 ? '両陣の間' : '宇喜多先手前', '宇喜多先手前', K825 ? '福島正則の隊' : '春日神社の福島隊後方', '宇喜多先手前', '宇喜多先手前', (NEW15 && K1226M6P ? '黒田長政の隊' : '藤堂・京極の隊'), '藤堂・京極の陣前', '藤堂・京極の陣前', '天満山の麓', '笹尾山の麓の柵', '陣場野の本陣前', '伊勢街道の坂'];

// 12/08 kaito（写真 sekigahara_dan2：「井伊の鉄砲隊と前に出るまで、敵味方の陣は備えているだけ、誰も戦ってない」「誰も動いてない」）：
//   描かずの数え（12/08）で①の間に味方百余人・敵数十人が五秒ごとに歩き（備の兵・行軍の列・後備えの attack・大谷の備の move）、斬り合いも出ていた。
//   数騎の口火（F.fireT）の六秒後まで、井伊の数騎と本人の組の外の全部の組をその場の持ち場に留め、斬り合わせない（狙い・数・強さは変えず、元の下知は口火で戻す）
function freeze1208(rt, dt) {
  const F = rt.flags;
  if ((F._fzT = (F._fzT || 0) + dt) < 0.25) return;
  F._fzT = 0;
  const on = F.fireT == null || rt.t < F.fireT + 6;
  for (const g of rt.army.groups) {
    if (!g || !g.units) continue;
    // 井伊の数騎も①（数騎が出る下知）までは陣で待つ。①からは数騎だけ放す（stage1 の goTo の前に解く）
    const free = !on || (g === F.ii && (F.step || 0) >= 1);
    if (free) { const z = g._fz; if (z) { g._fz = null; if (g.order === 'hold') { g.order = z.order; g.dest = z.dest; g.onArrive = z.onArrive; } g.anchor = z.anchor; g.noEngage = z.noEngage; g.noAI = z.noAI; g.stay = z.stay; } continue; }
    if (g.isPlayerSquad || g.routed || !g.count) continue;
    // 共通の下知（ally_goal・all_out・army_relief・ai の Commander）は noAI・stay の組を動かさない。口火で元へ戻す
    if (!g._fz) { const c = g.anchor || (g.center ? g.center({}) : null); g._fz = { order: g.order, dest: g.dest, onArrive: g.onArrive, anchor: g.anchor, noEngage: g.noEngage, noAI: g.noAI, stay: g.stay, at: c ? { x: c.x, z: c.z } : null }; }
    g.order = 'hold'; g.dest = null; g.onArrive = null; if (g._fz.at) g.anchor = g._fz.at; g.noEngage = true; g.noAI = true; g.stay = true; g.focus = null;
  }
  if (!on) F._fzDone = true;
}

// 12/14 kaito（⑥「おかしいよ、見た目」：敵の大将の明石全登が、味方の足軽の群れのど真ん中を戦わずに歩き、周りの味方も素通りしていた）：
//   手傷の退き（army_combat の woundOut：狙われない印 noTarget のまま三十m 歩く）や行き先への歩き（move）で、敵の兵が味方の中へ入り込んでいた。
//   敵の兵の四m 内に味方が三人以上・六m 内に同じ側の兵がいない時は、退きの歩きを止めてその場で斬り合いに（狙える印に戻す・命の下限 mustLive はそのまま）、
//   その組の歩きも止めて攻めに替え、近くの味方三人をその兵へ向き直らせる。味方の組が敵の中を歩いている時も同じ。口火から⑥まで（③〜⑥）だけ。?k1214mix=0 で前
const K1214MIX = typeof location === 'undefined' || !/[?&]k1214mix=0(&|$)/.test(location.search);
function mixGuard1214(rt, dt) {
  const F = rt.flags;
  if ((F._mixT = (F._mixT || 0) + dt) < 0.5) return;
  F._mixT = 0;
  const me = rt.player.u, US = rt.army.units, near3 = [];
  for (const e of US) {
    if (!e.alive || e.gone || e.fleeing || e.isStruct || e.isPlayer || e.team === me.team || e.downed) continue;
    let al = 0, own = 0; near3.length = 0;
    for (const a of US) {
      if (a === e || !a.alive || a.gone || a.isStruct || a.fleeing) continue;
      const dx = a.pos.x - e.pos.x, dz = a.pos.z - e.pos.z, d2 = dx * dx + dz * dz;
      if (d2 > 36) continue;
      if (a.team === e.team) { own++; break; }
      if (d2 < 16) { al++; if (!a.isPlayer && !a.woundOut && !a.noTarget) near3.push(a); }
    }
    if (own || al < 3) continue;
    if (e.woundOut) { e.woundOut = null; e.noTarget = false; e.moveTo = null; }
    const g = e.group;
    if (g && g.order === 'move' && !g.routed) { const c = g.center(); g.order = 'attack'; g.dest = null; g.onArrive = null; g.anchor = { x: c.x, z: c.z }; g.aggro = Math.max(g.aggro || 0, 12); g.seekRange = Math.max(g.seekRange || 0, 16); }
    for (let k = 0; k < near3.length && k < 3; k++) {
      const a = near3[k], ag = a.group;
      a.target = e;
      if (ag && ag.order === 'move' && !ag.isPlayerSquad && !ag.routed) { const c = ag.center(); ag.order = 'attack'; ag.dest = null; ag.onArrive = null; ag.anchor = { x: c.x, z: c.z }; ag.aggro = Math.max(ag.aggro || 0, 12); ag.seekRange = Math.max(ag.seekRange || 0, 16); }
    }
  }
}

// ---- 兵の装い ----
const TK = 0x24221f, WS = 0x2c2a2a;
const II = { flag: 'ii', armor: 0x8e1f16 };          // 井伊の赤備え
const FUKUSHIMA = { flag: 'mizuno', armor: TK };     // 福島沢瀉を既存の沢瀉の絵で示す
const KUR = { flag: 'kuroda', armor: TK };
const TOKU = { flag: 'tokugawa', armor: TK };
const HOSO = { flag: 'kuyo', armor: TK };            // 細川の九曜
const KATO = { flag: 'sagarifuji', armor: TK };      // 加藤嘉明の下り藤
const TODO = { flag: 'todo', armor: TK };
const UKITA = { flag: 'ukita', armor: WS };
const ISHIDA = { flag: 'ishida', armor: WS };
const SHIMA = { flag: 'shimazu', armor: 0x1c1a1a };
const OTANI_LK = { flag: 'otani', armor: WS };
const KOBA = { flag: 'sashi:kobayakawa:#ece6d6:#16140f', armor: 0x2a2622 };
const WAKI = { flag: 'wakisaka', armor: WS };
const KONI = { flag: 'konishi', armor: WS };     // 小西の中結び祇園守
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const alive = (g) => !!g && !g.routed && (g.count > 0 || !!g._f21q);   // 12/12 F21：一コマ二人ずつ組んでいる間（_f21q）も、出す備として扱う（下知が外れないように）
// 12/28 00:00 UTC クラウド k06 持ち主 K1227GZ（22:33 の [未] の根）：K1489 の関（本人が二人討つまで筋書きを止める・k1489_gate.js gateFrozen）が掛かると def.update が丸ごと止まり、
//   update の中の守りの塊（K1220AM・K1226UK の ukLow・floorGm/gunCapScene の元）も止まった。関は「近くに敵が三人以上」の時に掛かる＝一番危ない所で縛りが外れ、
//   命十二でも F.ukLow が 0 のまま（2213〜2229 の倒れの根）。塊をこの関数に移し、update と def.k89HoldTick（関の間だけ battle.js が呼ぶ）の両方から回す。中身は同じ。?k1227gz=0 で前
function k06Guard(rt, F) {
  if (!rt?.player?.u || !rt.army) return;
    if (K1220AM && rt.world?.def) {
      // 12/25 13:50 UTC クラウド k06 持ち主 K1225SM（act bot 携帯 1212＝987秒 倒れた：⑪の島津の受け合いで、K1225LS の退きの後も島津の殿・先駆け・義弘の隊の四人が同時に打ち続け、囲みが解けなかった）
      //   →⑪の受け合いの後も柵の段と同じく同時に打つのは三人まで（命が半分より上で囲まれた間は四人のまま）。寄る数・刃・敵の数・受けの時計は同じ（?k1225sm=0 で前）
      //   12/26 K1226UK：1821-1＝423秒 倒れた（⑤で長船吉兵衛の備・明石の槍の手に囲まれ、侍の一太刀四十八から十秒で尽きた）→④⑤も同時に打つのは三人まで
      if (F.step === 10 || K1225SM && F.step === 11 && (F.shiEngaged || K1227S11) || K1226UK && (F.step === 4 || F.step === 5 || F.step === 6 && !/[?&]k1226uk3=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search) || K1226UK4 && (F.step === 2 || F.step === 3) || K1227AL && F.step === 12)) rt.world.def.playerAtkMax = 3; else if (rt.world.def.playerAtkMax === 3) delete rt.world.def.playerAtkMax;
      // 同じ回の act bot 携帯 0406＝824秒 倒れた：島左近の隊の足軽の一突き四十を二秒で二つ（左近の手の一撃1.25倍・sakonBuff）。
      //   本人の命が半分を切った後だけ、左近の手の本人への刃を 0.8（＝1.25倍を本人にだけ打ち消す）。味方の備への強さはそのまま
      //   同じ回の 1816-1＝621秒 倒れた：⑩の柵の段で石田の鉄砲衆が一m 余りから一発四十を一秒に二つ（95→43→0）→⑩の石田の鉄砲衆にも同じ形で効かせる
      //   12/26 20:20 K1226UK3（1952-2＝744秒 倒れた：⑥の天満山の麓で小西の二の備 左の手・名無しの侍四人に囲まれ、退く間に侍の一太刀四十八が三秒に二つ）
      //   →⑥も④⑤と同じ形（同時に打つのは三人まで・命が六割を切ったら宇喜多方と小西の備の本人への刃を半ば、三割で 0.3）。?k1226uk3=0 で前
      const uk3 = !/[?&]k1226uk3=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search);
      //   12/26 20:55 K1226UK4（2017-3＝203秒 倒れた：②の鉄砲衆の脇で、筒先へ斬り込む宇喜多の先手の名無しの侍二人の一太刀四十八が三秒に二つ）
      //   →②③も④⑤と同じ形（同時に打つのは三人まで・命が六割を切ったら敵の備の本人への刃を半ば、三割で 0.3・命が戻れば元へ）。?k1226uk4=0 で前
      const ukStep = F.step === 4 || F.step === 5 || uk3 && F.step === 6 || K1226UK4 && (F.step === 2 || F.step === 3) || K1227AL && F.step === 12 ? 1 : F.step === 10 ? 2 : 0;
      if (K1226UK && (ukStep || F.ukLow)) {
        // 12/26 19:55 K1226UK2（1830-1＝438秒 倒れた：⑤で明石の槍の手・長船吉兵衛の備に囲まれ、本人は退きながら足軽の突き五前後を十秒余り浴び続けた）
        //   →④⑤で命が三割を切ったら、その備の本人への刃をさらに 0.3 まで（退いて間を取る暇を作る・命が戻れば 0.5 へ）。?k1226uk2=0 で前
        const pu = rt.player.u, hr = pu ? pu.hp / pu.maxHp : 1;
        // 12/27 11:10 UTC クラウド k06 持ち主 K1227U7（act bot 1052-1＝199秒 倒れた：②で命百→鉄砲で六十五→侍の床四十八が続いて〇。縛りは命六割の下からで、六割〜八割五分の間は侍の床四十八が丸ごと＝0420 と同じ所）
        //   →②〜⑥・⑫（ukStep 1）だけ、縛りに入る線を命七割に（六十四で縛りに入り、床は二十四）。⑩の線・三割の下・数・寄る数・味方への刃は同じ。?k1227u7=0 で前
        const low = ukStep && hr < (ukStep === 1 && K1227U7 ? 0.7 : 0.6) ? (ukStep === 1 && hr < 0.3 && !/[?&]k1226uk2=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search) ? 3 : ukStep) : 0;
        // 12/27 01:15 UTC クラウド k06 持ち主 K1227UN（act bot 0108-1＝413秒 倒れた：⑥で命が下がった後に出た小西の二の備 左の手の鉄砲が縛りの外のまま二十八）
        //   →縛りは命の段が変わった時だけ掛けていて、その後に出た組（⑥の二の備・足軽の順出し）は外れていた。組の数が変わった時も掛け直す（?k1227un=0 で前）
        if (low !== (F.ukLow || 0) || K1227UN && low && rt.army.groups.length !== F._ukN) {
          F.ukLow = low; F._ukN = rt.army.groups.length;
          for (const g of K1227SG && F._ukStray ? F._ukStray.splice(0).concat(rt.army.groups) : rt.army.groups) {
            if (!g || g.team === rt.player.u.team) continue;
            if (g._ukLow) { if (g._ukOld == null) delete g.dmgMultPlayer; else g.dmgMultPlayer = g._ukOld; g._ukLow = false; }
            if (g._ukGun) { if (g._ukGunOld == null) delete g.gunMultPlayer; else g.gunMultPlayer = g._ukGunOld; g._ukGun = false; }
            if (g._ukCap) { if (g._ukCapOld == null) delete g.gunCapPlayer; else g.gunCapPlayer = g._ukCapOld; g._ukCap = false; }
            if (!(low === 1 || low === 3 ? (F.step <= 3 || K1227AL ? (K1226NN ? /^/ : /./) : F.step === 6 ? (K1226NN ? /本多政重|延原|宇喜多|明石|岡越前|長船|浮田|小西|^$/ : /本多政重|延原|宇喜多|明石|岡越前|長船|浮田|小西/) : (K1226NN ? /本多政重|延原|宇喜多|明石|岡越前|長船|浮田|^$/ : /本多政重|延原|宇喜多|明石|岡越前|長船|浮田/)) : low === 2 ? (K1227AL ? /^/ : K1226HC ? /^石田の鉄砲衆|島左近の後備え|^$/ : /^石田の鉄砲衆/) : /^$/).test(g.name || '')) continue;
            // 12/26 23:15 K1226HC（2301＝819秒 倒れた：⑩で名の無い敵の手三人・島左近の後備えの鉄砲二十八・石田の鉄砲衆二十六）→⑩の縛りに島左近の後備えと名の無い敵の手も入れる（上限も hitCapGm で倍に沿う）
            // K1227FL：床は組の倍が下限より下でないと下がらない（倍 0.3＞下限 0.25 で床は 0.3 のまま・0412 で足軽の一突き十二）→三割の下の倍も 0.25 に
            const um = low === 3 ? (K1227FL ? 0.25 : 0.3) : 0.5;
            if (!(g.dmgMultPlayer <= um)) { g._ukOld = g.dmgMultPlayer; g.dmgMultPlayer = um; g._ukLow = true; }
            // 1952-1＝489秒：命二十八で宇喜多の本隊の鉄砲一発二十八（本隊は dmgMult も浅く、本人への倍が弾では一に戻る）→三割より下では弾も半ば
            if (low === 3) { g._ukGunOld = g.gunMultPlayer; g.gunMultPlayer = (g.gunMultPlayer ?? 1) * 0.5; g._ukGun = true; }
            if (K1227GC) { const cp = low === 3 ? 0.35 : 0.6; if (!(g.gunCapPlayer <= cp)) { g._ukCapOld = g.gunCapPlayer; g.gunCapPlayer = cp; g._ukCap = true; } }
          }
        }
        // 12/27 11:20 UTC クラウド k06 持ち主 K1227SG（act bot 1110＝209秒・1052-1＝199秒 倒れた：②で命五十九・縛りに入っていても名無しの豊臣の手二人の侍の床四十八＝組の倍が掛かっていない。
        //   その兵の組が rt.army.groups の外〈兵の帳の出し入れで来た組〉で、上の輪が届いていなかった）→縛りの間は一秒に一度、敵の兵の組を兵から拾って同じ倍を掛ける（外す時も同じ）。?k1227sg=0 で前
        if (K1227SG && low && rt.t >= (F._sgT || 0)) {
          F._sgT = rt.t + 1; const um = low === 3 ? (K1227FL ? 0.25 : 0.3) : 0.5, tm = rt.player.u.team, st = F._ukStray || (F._ukStray = []);
          for (const u of rt.army.units) {
            const g = u && u.alive && u.team !== tm ? u.group : null;
            if (!g || g._ukLow || g.dmgMultPlayer <= um) continue;
            g._ukOld = g.dmgMultPlayer; g.dmgMultPlayer = um; g._ukLow = true; st.push(g);
            if (low === 3) { g._ukGunOld = g.gunMultPlayer; g.gunMultPlayer = (g.gunMultPlayer ?? 1) * 0.5; g._ukGun = true; }
            if (K1227GC) { const cp = low === 3 ? 0.35 : 0.6; if (!(g.gunCapPlayer <= cp)) { g._ukCapOld = g.gunCapPlayer; g.gunCapPlayer = cp; g._ukCap = true; } }
          }
        }
      }
      if (K1226SJ && F.step === 11 && alive(F.shima)) { const pu = rt.player.u; F.shima.dmgMultPlayer = pu && pu.hp < pu.maxHp * 0.6 ? 0.25 : 0.45; }
      // 01/02 11:10 UTC クラウド k06 持ち主 K0102SG（HU0102NE-c・act bot 0911＝944〜957秒：⑪で命百のまま島津義弘の隊の鉄砲二発で 100→64→28、十三秒で倒れた。
      //   組の本人への倍 0.45 は弾にも掛かるが、島津の鉄砲の素の弾が大きく、倍の後も胴・頭の一発の止め〈player_hurt.js・命の三割五分〉に貼り付いて倍が効いていなかった）
      //   →⑪の間、島津義弘の隊の弾の一発の止めを六割（命の二割一分）、命が六割を切れば四割五分に（受け合いの gunCapPlayer と同じ口・刃・数・寄る数は同じ・?k0102sg=0 で前）
      if (K0102SG && F.step === 11 && alive(F.shima) && !F.shima._ukCap) { const pu = rt.player.u; F.shima.gunCapPlayer = pu && pu.hp < pu.maxHp * 0.6 ? 0.45 : 0.6; }
      if (F.step === 10 && F.sakonG) { const pu = rt.player.u; F.sakonG.dmgMultPlayer = pu && pu.hp < pu.maxHp * 0.5 ? 0.8 : undefined; }
      // 12/25 03:40 UTC クラウド k06 持ち主（act bot 携帯 0318＝958秒 倒れた：寝返りの後、K1224Q10 で左近の手が本人へ打ちかかり、命が満ちた所へ一撃四十八・侍三十八が十八秒で続いた）
      //   →寝返りの後の柵の段は、左近の手の本人への刃を半ば（⑩の新手と打って出た後備え K1219SP と同じ 0.5）に。味方の備への強さ・数・寄る数は同じ（?k1225sk=0 で前）
      // 12/25 12:15 UTC クラウド k06 持ち主（act bot 携帯 1157＝697秒 倒れた：寝返りの前の柵の段〈623秒〜〉で島左近の隊の侍の一撃四十八が 684・697秒と二つ続いた＝0710 の倒れも同じ所）
      //   →寝返りの前も、柵の段は左近の手の本人への刃を半ばに（味方の備への強さ・数・寄る数は同じ・?k1225sa=0 で前）
      if (K1225SK && F.step === 10 && (F.turned || K1225SA) && F.sakonG) F.sakonG.dmgMultPlayer = Math.min(F.sakonG.dmgMultPlayer ?? 1, 0.5);
      // 12/23 クラウド k06 持ち主（12/20 06:20 の [未]・act bot 0609 の足跡：⑩で石田の後ろの備・左近の隊が二〜十m に常に居るのに、囲まれて息が尽き「避」に回って 877〜1092秒 討0）
      //   →⑩の間、本人の息が尽きた（winded）時だけ、一呼吸（1.5秒）周りの打ち込みを引かせて息が戻る間を作る。八秒に一度まで。敵の数・寄る数・刃は変えない（道明寺の 1.5秒の間と同じ手・?k1223br=0 で前）
      // 12/26 23:15 K1226HC2（2307＝627秒 倒れた：⑩で命八のまま石田の鉄砲衆の足軽に二m で十四秒付きまとわれ、退いても間が開かず最後に一突き四十）
      //   →⑩で命が一割五分を切ったら、六秒に一度、二秒半だけ周りの打ち込みを引かせて退く間を作る（敵の数・寄る数・刃は同じ・?k1226hc=0 で前）
      // 12/26 23:28 K1226HC4（2319＝450秒 倒れた：⑤で本人が同じ所に四十秒立ち、明石の槍の手の足軽の突きを浴び続けて命百→〇）
      //   →④⑤⑥で命が五割を切ったら、八秒に一度、一呼吸（1.5秒）周りの打ち込みを引かせる（K1223BR と同じ手・敵の数・寄る数・刃は同じ・?k1226hc=0 で前）
      // 12/27 11:30 UTC クラウド k06 持ち主 K1227PB（act bot 1102-2＝1215秒 倒れた：⑫で名無しの豊臣の手三〜四人に囲まれ命三十一のまま十秒同じ所で削られた・
      //   1103＝700秒 倒れた：⑩で鉄砲二つで命四十→石田の新手に囲まれ七から〇。⑩の引きは命一割五分の下からで間に合わず）
      //   →一呼吸の引き（命五割の下・八秒に一度）を⑫にも、⑩の二秒半の引きの線を命三割に。敵の数・寄る数・刃は同じ。?k1227pb=0 で前
      if (K1226HC && (F.step === 4 || F.step === 5 || F.step === 6 || K1227PB && F.step === 12 || K1227S11 && F.step === 11) && rt.army && rt.player.u && rt.player.u.hp < rt.player.u.maxHp * 0.5 && rt.t >= (F._hc4T || 0)) { const lo = K1227FL && F.ukLow === 3; F._hc4T = rt.t + (lo ? 5 : 8); rt.army.playerCounterUntil = Math.max(rt.army.playerCounterUntil || 0, rt.army.time + (lo ? 2 : 1.5)); }
      // 12/27 10:45 UTC クラウド k06 K1227GR（F4 を切った版の act bot 1039＝298秒 倒れた：④の始め 269→272秒で命百→四十＝本多政重の備 二の床の一太刀が重なった＝0633 と同じ）
      //   →F4 の「周りを引かせる」は兵が動いて描く数が増えたので、敵は動かさず、本人の刃の後の猶予（meleeGraceUntil・player_hurt.js の共通の手）だけを一秒半延ばす。
      //   命六割より上から一度に二割より深く削られた時だけ・六秒に一度・②〜⑫（同じ回の二本目 1042＝723秒 ⑩で石田の鉄砲衆の弾三十五・二十三の後に槍で尽きた）。矢玉・敵の数・寄る数・刃は同じ。?k1227gr=0 で前
      if ((K1227F4 || K1227GR) && F.step >= 2 && (F.step <= 6 || (K1227GR && !K1227F4 && F.step <= 12)) && rt.army && rt.player.u) {
        const pu = rt.player.u;
        if (F._f4Hp != null && F._f4Hp >= pu.maxHp * 0.6 && F._f4Hp - pu.hp >= pu.maxHp * 0.2 && rt.t >= (F._f4T || 0)) {
          F._f4T = rt.t + 6;
          if (K1227F4) rt.army.playerCounterUntil = Math.max(rt.army.playerCounterUntil || 0, rt.army.time + 1.5);
          // 12/27 13:05 UTC クラウド k06 K1227G3（act bot 1255＝465秒 倒れた：⑥で命九十一から小西の二の備 右の手の侍の床四十八→三秒後に宇喜多の二の備の武将の四十八＝一秒半の猶予では次の床に間に合わない）
          //   →猶予を三秒に（六秒に一度のまま・敵は動かさない＝描く数は変わらない）。?k1227g3=0 で前
          else rt.player.meleeGraceUntil = Math.max(rt.player.meleeGraceUntil || 0, rt.t + (K1227G3 ? 3 : 1.5));
        }
        F._f4Hp = pu.hp;
      }
      if (K1226HC && F.step === 10 && rt.army && rt.player.u && rt.player.u.hp < rt.player.u.maxHp * (K1227PB ? 0.3 : 0.15) && rt.t >= (F._hcT || 0)) { F._hcT = rt.t + 6; rt.army.playerCounterUntil = Math.max(rt.army.playerCounterUntil || 0, rt.army.time + 2.5); }
      if (K1223BR && (F.step === 10 || K1228SB && F.step === 11 && alive(F.shima) && near(F.shima.center(), rt.player.u?.pos, 40)) && rt.army && rt.player.winded && rt.t >= (F._brT || 0)) { F._brT = rt.t + 8; rt.army.playerCounterUntil = Math.max(rt.army.playerCounterUntil || 0, rt.army.time + 1.5); }
    }
}
// 12/12 22:30 UTC クラウド k06 持ち主（act bot --mobile 2219-2 の POSLOG：寝返りの段 847〜1137秒と三成の旗本の段 1137〜1736秒の九百秒、本人は
//   赤い印「島左近の隊」(-577,-274) の七〜十三m に立ったまま二十五m 内の敵 0・討ち取り 9 のまま、二つの段とも救いの時刻（五分・十分）で進んだ。
//   印は左近の隊の真ん中（count に残る消えた兵の置き場）に立ち続け、旗本の段でも左近の印のままだった）
//   →柵の段の赤い印は、左近の隊・鉄砲・打って出た石田の新手と後備えの生きた兵の一番近い一人に立てる。宇喜多・小西が崩れた後は三成の旗本へ（印の名も替える）。?k1212mk=0 で前
const K1212MK = typeof location === 'undefined' || !/[?&]k1212mk=0(&|$)/.test(location.search);
// 12/12 23:55 UTC クラウド k06 持ち主（act bot 2229-2 の POSLOG：寝返りの段 755→1045 の二百九十秒、本人は柵の東の野 (-563,-269) で速0・二十五m 内の敵0、
//   赤い印は一番近い石田の兵 (-554,-385)＝百十m 南へ立ったが bot は歩かず、五分の救いで進んだ）→印に立てる兵は柵の東の野（SAKON_FRONT）の七十m 内に限り、
//   居なければ柵の口に立てる。寝返りを待つ間（flipWait）は柵の口の新手（quietSally ⑩）を度数で尽きさせない（五分の救いは残る）。?k1212fw=0 で前
const K1212FW = typeof location === 'undefined' || !/[?&]k1212fw=0(&|$)/.test(location.search);
// 12/28 15:45 UTC クラウド k06 持ち主（15:35 の [未] (a)・act bot 1514 の 651秒の倒れ）：⑩の印『島左近の隊』が柵の内の石田の鉄砲衆（hold・FENCE_X-7）の
//   真ん中 (-583,-289) に立ち、本人が印へ歩いて柵の内に入り十三秒で倒れた→印は柵の外（野・x≧FENCE_X-1）の兵を先に指す。野に一人も居なければ
//   二十五秒は柵の東の野（SAKON_FRONT）に立て（打って出る新手を待つ）、その後で前の通り柵の内の兵を指す。?k1228sf=0 で前
// 12/28 15:55 UTC クラウド k06 持ち主（15:35 の [未] (b)・act bot 1514 の 1028秒の倒れ：⑪で島津義弘の隊 attack 二十六が本人へ着き、息二のまま命百→〇を十七秒）
//   →⑩の「息が尽きた時だけ一呼吸（1.5秒）周りの打ち込みを引かせる・八秒に一度」（K1223BR）を、⑪で島津の隊が本人の四十m 内に居る間にも掛ける（敵は動かさない）。?k1228sb=0 で前
const K1228SB = typeof location === 'undefined' || !/[?&]k1228sb=0(&|$)/.test(location.search);
const K1228SF = typeof location === 'undefined' || !/[?&]k1228sf=0(&|$)/.test(location.search);
const _p10 = { x: 0, z: 0 };
function pin10(rt) {
  const F = rt.flags, P = rt.player.u.pos;
  if (F.westDown && !F.sakonDown) return k06_sekigahara.missionPin(rt);
  let best = null, bd = 1e12;
  let out = K1228SF;   // 一巡目は柵の外（野）の兵だけ
  const scan = (g) => { if (!alive(g)) return; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && (!K1212FW || near(u.pos, SAKON_FRONT, 70)) && (!out || u.pos.x >= FENCE_X - 1)) { const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = u.pos; } } };
  const all = () => { scan(F.sakonG); scan(F.sakonGun); for (const g of F.qs10?.groups || []) scan(g); for (const g of F.sally10 || []) scan(g); };
  all();
  if (out) {
    if (best) F._sf10T = rt.t + 25;   // 野に兵が居る間は待ちの時計を延ばす
    else if (rt.t < (F._sf10T ?? (F._sf10T = rt.t + 25))) return SAKON_FRONT;
    else { out = false; all(); }
  }
  if (!best) return K1212FW || !alive(F.sakonG) ? GAP : F.sakonG.center();
  _p10.x = best.x; _p10.z = best.z; return _p10;
}
// 11/18 cloud-31：筋書きの一斉射（込め終えた者が揃って本当に撃つ。army_ranged の scriptSalvo）
function salvo(rt, g, foes, max, range) { if (alive(g)) rt.army.scriptSalvo(g, foes, max, range); }
const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;
const NOFIGHT12 = !/[?&]k06old12=1\b/.test(globalThis.location?.search || '');   // 12/07 kaito：抜け駆けは鉄砲だけ撃って退く（斬り合わない）
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 討てない大将だけを追わず、今の段で押し返す残兵へ案内する。
// 12/12 JPjoy t58（kaito B5「宇喜多の場所は動くのに行き先のピンが動かない・押し返す敵がいないので段が進まない」）：
//   ④⑤の印と持ちこたえの数えを、固い UKITA_F でなく今の宇喜多の先手の塊（明石・二番手・本隊・二の備の生きた兵の重心のうち本人に一番近い組）に付けて動かす。?k1212pin=0 で前
const K1212PIN = typeof location === 'undefined' || !/[?&]k1212pin=0(&|$)/.test(location.search);
const K1214PIN = typeof location === 'undefined' || !/[?&]k1214pin=0(&|$)/.test(location.search);
const ukFront = (rt) => {
  const F = rt.flags;
  if (!K1212PIN) return UKITA_F;
  if (F._ukFT != null && rt.t < F._ukFT) return F._ukF || UKITA_F;
  F._ukFT = rt.t + 1;
  const P = rt.player?.u?.pos;
  let best = null, bd = 1e9;
  // 12/14 kaito（⑤「敵いない」：先手が崩れて退いたら、ピンを今敵が居る所へ）：宇喜多の八つの備（布陣の塊・本多政重ほか）の生きた兵の塊も印の相手に入れる。?k1214pin=0 で前
  const UKG = K1214PIN ? rt.army.groups.filter((g) => g.team === 1 && g.count >= 4 && !g.routed && /宇喜多|明石|本多政重|延原|長船|岡越前|宍甘|浮田/.test(g.name || '')) : [];
  for (const g of [F.akashi, F.ukita2, F.ukita3, F.ukita4, ...(F.qs4?.groups || []), ...(F.qs5?.groups || []), ...UKG]) {
    if (!g || !g.units) continue;
    let x = 0, z = 0, n = 0;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
    if (n < 4) continue;
    x /= n; z /= n;
    const d = P ? Math.hypot(x - P.x, z - P.z) : 0;
    if (d < bd) { bd = d; best = { x, z }; }
  }
  return (F._ukF = best || UKITA_F);
};
const front = (P, at, radius, g0, g1, g2, g3, g4) => {
  let target = at, best = Infinity;
  for (let k = 0; k < 5; k++) {
    const g = k === 0 ? g0 : k === 1 ? g1 : k === 2 ? g2 : k === 3 ? g3 : g4;
    if (alive(g)) for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.invuln || u.noTarget || u.campProtected || !near(u.pos, at, radius)) continue;
      const d = dist(P, u.pos);
      if (d < best) { best = d; target = u.pos; }
    }
  }
  return target;
};
const front9 = (P, F) => front(P, CENTER9, 50, F.shingari, F.koniR, F.s9rest);
// 12/07 kaito（PC の web で「重い・宇喜多先手前に誰もいない」）：描いて数えると④の本人の 40m 内に味方 123・敵 23。本多・細川・黒田の布陣の塊（持ち場は百〜二百m 先の桃配山・北の前列）が
//   起こされて宇喜多の先手の前へ寄り集まっていた（史実でも本多は家康の脇、黒田・細川は笹尾山の前）。福島・井伊・松平・寺沢の手でない味方の塊は、
//   ⑥（黒田へ回る段）までは持ち場で待たせる（起こさない・付き従わせない）。数と強さは同じ・?k06home=0 で前
const K06HOME = typeof location === 'undefined' || !/[?&]k06home=0(&|$)/.test(location.search);
const keepHome = (rt, g) => K06HOME && g && g.team === 0 && g._fjR && (rt.flags.step ?? 0) < 6 && !/福島|井伊|松平|寺沢/.test(g._fjR.name || g.name || '');
const rout = (g) => {
  if (!g) return;
  g.routed = true; g.order = 'flee'; g.onArrive = null; g.dest = null; g.focus = null;
  // 下知したコマから攻撃を解く。移動の到着予約で戦い直させない。
  for (const u of g.units) if (u.alive && !u.isPlayer) {
    u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.aiT = 0;
  }
  KIT.markRecyclable(g);
};
const nOf = (...gs) => gs.reduce((n, g) => n + (alive(g) ? (g._f21q ? Math.max(g.count, g._f21qN || 0) : g.count) : 0), 0);   // 12/12 F21：組んでいる間は組み終わる人数で数える
// 笹尾山の旗本のうち、山（本陣）から七十歩の内で踏みとどまる兵だけ（遠くへ散った兵を追い回させない・11/8 流しで西の山奥まで追った）
const nAt = (at, ...gs) => { let n = 0; for (const g of gs) if (alive(g)) for (const u of g.units) { if (!u.alive || u.gone || u.fleeing) continue; const dx = u.pos.x - at.x, dz = u.pos.z - at.z; if (dx * dx + dz * dz < 4900) n++; } return n; };   // 12/07 重さ：配列を作らずに数える
// 本物の兵は同時に REAL_CAP まで。新手を出す前に、逃げた隊・遠い隊から遠くの姿へ戻す（近づけばまた本物）
const REAL_CAP0 = +(/[?&]k06cap=(\d+)/.exec(globalThis.location?.search || '') || [])[1] || Math.min(PC_WIDE ? 340 : 250, REALCAP_Q || Infinity);   // ?realcap（device_tier.js）の時だけ下げる（既定は今のまま）
// 12/18 kaito「兵の密度は半分にしてよいので、その分を左右にも奥にも配って」：前線（k06/zenmen1218.js）の枠を先に取り分け、本人の周りの組はその残りで回す（合計は前と同じ）
// 12/19 メイン（天王寺の関所が23→10）：本人のまわりの枠は前のまま。前線の枠は別に足す（記憶の少ない携帯 MEM_BUDGET.real の時だけ合計の上限から引く）
//   重さの帳（12/19：合計が前の一割増しまで）：本人のまわりは携帯 184・パソコン 250（これより減らすと宇喜多の寄せが細る）。前線は携帯 92・パソコン 142（合計は前の一割増しの内）
const REAL_CAP = !zenmen.ZEN1218 ? REAL_CAP0 : MEM_BUDGET.real ? Math.min(REAL_CAP0, MEM_BUDGET.real) - zenmen.reserve(PC_WIDE) : REAL_CAP0 - (PC_WIDE ? 90 : 66);   // 12/08 kaito「関ヶ原は web でも重い」：描かずの量り（12/08）で一コマの重さの九割余りが兵の動き（army.update・④で 16〜22ms）。パソコンの上限 400→340   // 12/07 kaito「関ヶ原 web で重かった」：パソコンの上限 500→400（近くの味方の寄り集まりは K06HOME で帰す）   // ?k06cap=350 で試す   // 12/06 kaito「いいよ」（パソコンだけ本物の上限を500へ。近づいた備を本物で埋める）
// 12/07 kaito「右と左の敵が自分の中央に集まってくる。ちょっと遠くで味方と敵が戦ってる、があるはず」：
//   本人から 75m より遠くに持ち場のある隊は、持ち場から 35m より先へ追わない（台本の隊・自分の組は除く）。
//   左右の翼・奥の備は、その場で相手と斬り合う。真ん中へ寄らないので本物の兵が本人のまわりに溜まらない。?k06leash=0 で前
const NOLEASH = /[?&]k06leash=0\b/.test(globalThis.location?.search || '');
// 12/07 K815：本体は共通の部品（fujin_leash.js）へ移した。関ヶ原は表の塊だけでなく戦の全部の組を見る（筋書きの組＝flags に持つ組は除く）
function leashFar(rt, dt) {
  const F = rt.flags;
  if (!F._lsS || rt.t > F._lsSt) {
    const S = new Set(), add = (v) => { if (v && typeof v === 'object' && Array.isArray(v.units) && 'order' in v) S.add(v); };
    for (const v of Object.values(F)) { if (Array.isArray(v)) { if (v.length < 60) v.forEach(add); } else add(v); if (v && Array.isArray(v.groups)) v.groups.forEach(add); }
    F._lsS = S; F._lsSt = rt.t + 5;
  }
  leashFarCommon(rt, dt, { all: true, skip: F._lsS });
}
const realCount = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && u.type !== 'porter' && !u.group?._capOut ? 1 : 0), 0);   // 12/18：前線の組（zenmen1218.js・_capOut）は取り分けた枠で数える
//   逃げて遠ざかった名の無い兵は、先に戦場の外へ出た事にする（崩れた隊が枠をふさがない）
const room = (rt, n) => {
  let over = realCount(rt) + n - Math.min(REAL_CAP, realCapOf(rt.def));   // K564：記憶4GB の携帯は205
  over += 6;   // 11/28 18:10 クラウド k06 持ち主（K564）：組には旗持ち・供が付いて言った数より多く立つ（段4の宇喜多の二番手で山 256＝上限越え6）。その分も先に空ける
  // 12/23 17:20 UTC クラウド k06 持ち主（台帳 14:35 の [未]）：共通の上限（REALCAP_Q・前線の組も数える）にも空きを作る。足りない分は遠い前線の兵を外して二十秒止める（zenmen.yieldRoom）
  if (REALCAP_Q) { let all = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) all++; const o2 = all + n + 4 - REALCAP_Q; if (o2 > 0) zenmen.yieldRoom(rt, o2); }
  if (over <= 0) return;
  const P = rt.player.u.pos;
  const run = rt.army.units.filter((u) => u.alive && !u.gone && u.fleeing && !u.name && !u.isPlayer && !u.isSub && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 50);
  run.sort((a, b) => Math.hypot(b.pos.x - P.x, b.pos.z - P.z) - Math.hypot(a.pos.x - P.x, a.pos.z - P.z));
  for (const u of run) { if (over <= 0) break; if (drop(rt, u)) over--; }
  if (over > 0) KIT.freeRoom(rt, over);
};
const goAttack = (g, dest, aggro = 40, seek = 60) => {
  if (!alive(g)) return;
  g.order = 'move'; g.dest = { ...dest }; g.arriveRadius = 6;
  g.onArrive = (q) => { if (!alive(q)) return; q.order = 'attack'; q.aggro = aggro; q.seekRange = seek; q.onArrive = null; };
};
const goTo = (g, dest) => { if (!alive(g)) return; g.order = 'move'; g.dest = { ...dest }; g.onArrive = (q) => { if (!alive(q)) return; q.order = 'hold'; q.anchor = { ...dest }; q.onArrive = null; }; };
// 11/20 K470（cloud-37・spawn_sight.js）：段の途中で出る宇喜多の組を、見えている所に急に生まず画面の外（横・奥）に生んで持ち場へ歩かせる（置けない時は今までどおり）
const K1223QK = typeof location === 'undefined' || !/[?&]k1223qk=0(&|$)/.test(location.search);
// 12/24 クラウド k06 持ち主（12/24 01:50 の [未]「⑪ 島津の出の歩みの遅さ」の根）：⑪の島津の隊は林の陰の出所（SHIMAZU+106,+32）が画面に見えると
//   foe の hiddenSpot が横へ六十〜百六十m 先（(-600,-200) 付近）へ移し、受ける所まで四百四十m 余りを歩いて百三十秒かかっていた。
//   さらに共通の spawn_hide（K1214edge・新しい組は端の後詰の群れから出す）が西の奥の端 (-618,-217) へ移し直していた（足跡で確かめ）。
//   main の K1224SH（shimaSpot＝道の上の見えない所）で選んだ出所を、hiddenSpot と端の群れへの移しで動かさない（here・popOk。?k1224hr=0 で前）
const K1224HR = typeof location === 'undefined' || !/[?&]k1224hr=0(&|$)/.test(location.search);
const F21FOEQ = typeof location !== 'undefined' && /[?&]f21foeq=1(&|$)/.test(location.search);
const foe = kStep(function* (rt, name, at, list, lk, o = {}) {
  const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 20;
  const q = (rt.t || 0) > 20 && !o.here ? hiddenSpot(rt, at, (p) => Math.abs(p.x) < lim && Math.abs(p.z) < lim && rt.world?.walkable?.(p.x, p.z) !== false) || at : at;
  // 12/12 F21（?f21foeq=1・既定は切）：段の途中の組（200.5 秒の段4＝宇喜多の二番手 14 人＋福島の後備 18 人を一歩で組み 60ms）を一コマ二人ずつ組む（数・並び・強さは同じ。揃った時に上限の見直し fit）
  //   名のある将の入る組（島津義弘の隊など・出た時の人数を数えて使う）は今まで通り一度に組む
  const qo = F21FOEQ && (rt.t || 0) > 20 && !o.queue && !list.some((e) => e.type === 'busho' || e.o?.name) ? { queue: (h) => { h._f21q = false; fit(rt, h); } } : {};
  yield 1; if (rt.flags?._qsKeep && o.capKeep == null) o = { ...o, capKeep: list.reduce((a, e) => a + (e.o?.name || e.name ? 0 : e.n || 0), 0) };   // 12/23 k1223qk：本人へ打って出る新手は書いた人数まで
  const { here: _here, ...o2 } = o;
  const g = yield* enemyGroupK(rt, { name, faction: 'toyotomi', anchor: { ...q }, facing: Math.PI / 2, order: 'attack', aggro: 36, seekRange: 60, width: 10, ...o2, ...qo }, dress(list, lk));
  if (g && qo.queue && !g.count) { g._f21q = true; g._f21qN = list.reduce((a, e) => a + (e.n || 0), 0); }
  if (g && q !== at) { g.anchor = { ...at }; if (g.order !== 'attack') { g.order = 'move'; g.dest = { ...at }; g.onArrive = (h) => { h.onArrive = null; h.order = o.order || 'hold'; h.anchor = { ...at }; }; } }
  return fit(rt, g);
});
// 11/28 18:55 クラウド k06 持ち主（K564）：mem_budget 240 --mobile の山 264（上限250・170秒・段4）。山の時、本人の六十m 内で斬り合う兵が二百人近く、
//   room の空ける手（逃げる兵・遠くの姿へ戻せる組）に外せる兵が無いまま、福島の後備（十八人）が出て上限を越えた。
//   段の途中で出る組は、出た後もまだ上限を越えていれば、その組の名の無い足軽・鉄砲から越えた分だけ減らして出す（侍・将・旗持ち・馬は残す。六人は残す）
//   本人とカメラから R m 外で斬り合っていない組の名の無い兵を遠い順に外す（名のある将・旗持ち・馬・将の供は残す。一組三人は残す）。残りの越えを返す
const shedFar = (rt, over, skip, R, unseen = false) => {
  const P = rt.player.u.pos, cam = rt.camera?.position, cand = [];
  for (const h of rt.army.groups) {
    // 11/29 05:50 クラウド k06 持ち主（台帳 ⑤の始めに本人の前が二十〜六十秒空く★）：本人へ打って出る組・宇喜多の本隊の新手が、百m 先で出た四秒後に削られて一人も残らなかった→本人へ向かう組（_noShed）は外さない
    if (h === skip || h.isPlayerSquad || !h.units || h._noShed) continue;
    const hs = h.units.filter((u) => u.alive && !u.gone);
    // 11/29 01:55 クラウド k06 持ち主（act bot 0143 携帯：40人討って傷0・受け流し43回だけ＝撃ってくる鉄砲が居ない★）：三十m の手は「斬り合い」を三十m で見ていたので、
    //   本人を四十〜八十m から狙う鉄砲の組も外していた。本人を狙う組・八十m 内に的を持つ鉄砲の組は外さない
    const me = rt.player.u;
    if (hs.length <= 3 || hs.some((u) => u.atk || (u.target && u.target.alive && (u.target === me || (!u.target.pos || dist(u.target.pos, u.pos) < (u.type === 'gun' ? 80 : 30)))))) continue;
    let left = hs.length;
    for (const u of hs) {
      if (left <= 3) break;
      if (u.name || u.isPlayer || u.isSub || u.invuln || u.mounted || u.stdHeld || u.isStandard || u.keepReal || u.type === 'busho' || u.officerGuard?.alive) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      if (!hidden(rt, u)) continue;
      if (unseen ? (d < R || seenSpot(rt, u.pos.x, u.pos.z, 1.5)) : (d < R || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < R))) continue;
      cand.push({ u, d }); left--;
    }
  }
  cand.sort((a, b) => b.d - a.d);
  for (const { u } of cand) { if (over <= 0) break; if (drop(rt, u)) over--; }
  return over;
};
// 12/24 12時 クラウド k06 持ち主（台帳 12/24 01:50 の★「島津の退き口が薄い」：描かずの足跡 _k06_s11shima で⑪の島津義弘の隊が書いた三十人のうち六〜十二人で出ていた）：
//   根＝本物の兵の上限（K1270・150）で spawnSteps と fit が名の無い兵を削っていた。島津の隊だけ共通の capKeep（岩石城・天王寺と同じ・一度きり）で書いた人数を出し、
//   fit の削り・遠い組の間引き（shedFar）・遠くで眠らせる（real_focus）からも外す。書いた人数は越えない・ほかの組は上限のまま。?k1224sk=0 で前
const K1224SK = typeof location === 'undefined' || !/[?&]k1224sk=0(&|$)/.test(location.search);
const fit = (rt, g) => {
  if (!g || !g.units || (rt.t || 0) <= 20 || g._fitKeep) return g;
  let over = realCount(rt) - Math.min(REAL_CAP, realCapOf(rt.def));
  if (over <= 0) return g;
  //   19:10：六人の組（宇喜多の物見 六人二つ・八十秒の山 256）は床の六人で減らせなかった→先に、本人とカメラから百m 外で斬り合っていない他の組の名の無い兵を遠い順に外す（一組三人は残す）
  over = shedFar(rt, over, g, 100);
  if (over <= 0) return g;
  const us = g.units.filter((u) => u.alive && !u.gone);
  const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && u.type !== 'samurai' && !u.officerGuard?.alive).reverse();
  const want = Math.max(0, Math.min(over, us.length - 6, cut.length)), got = shed(rt, cut, want);
  // 映っていて外せなかった分だけ、映っていないほかの組の兵（本人の三十m より外・斬り合わない）で埋める（それより多くは減らさない）
  if (got < want) shedFar(rt, want - got, g, 30, true);
  return g;
};
// F21（12/11・重さ k06「備の一度の湧き 34ms」）：待つ備・前を埋める備の新手（十八〜二十八人）は一コマで全員を組んでいた。数・並び・強さは同じまま一コマ二人ずつ組み（bhelp の o.queue＝units.js queueSpawn）、
//   揃った時に上限の見直し（fit）と箱からの押し出しをもう一度通す。前を埋める備（frontFill・本人から 62m より先の見えない所に立つ）だけ。
//   待つ備（depthReserve）は人数 0 の組を「消えた」と見て外す作りなので、今まで通り一度に組む。?f21spawn=0 で前
const F21SPAWN = typeof location === 'undefined' || !/[?&]f21spawn=0(&|$)/.test(location.search);
// 12/12 クラウド k06 持ち主：開戦20秒ちょうどに出る宇喜多の新手（二十三人）が「> 20」の外れで一コマに組まれ 68ms（_f19 の一番の山）。三秒より後は一コマ二人ずつへ。?k1212fq=0 で前（20秒より後だけ）
const K1212FQ = typeof location === 'undefined' || !/[?&]k1212fq=0(&|$)/.test(location.search);
const spread21 = (rt) => F21SPAWN && (rt.t || 0) > (K1212FQ ? 3 : 20) ? { queue: (g) => { fit(rt, g); if (g._afterFull) g._afterFull(); } } : {};
// 12/12 クラウド k06 持ち主：待つ備（depthReserve）の宇喜多の新手（二十三人）も開戦20秒に二組を一コマで組み 68ms（_f19 の一番の山）。待つ備の数え直し・外し（alive＝人数>0）は四秒ごとなので、
//   一コマ二人ずつ（0.4秒で揃う）でも人数0のまま外される事は無い。揃った時に上限の見直し（fit）。?k1212fq=0 で前
const spreadDR = (rt) => K1212FQ ? { queue: (g) => { fit(rt, g); } } : {};
const ally = kStep(function* (rt, name, at, list, lk, o = {}) {
  // 12/12 F21（?f21foeq=1・既定は切）：段の途中の味方の組（200.5 秒の福島の後備 18 人）も一コマ二人ずつ組む（foe と同じ・名のある将の入る組は一度に）
  const qo = F21FOEQ && (rt.t || 0) > 20 && !o.queue && !list.some((e) => e.type === 'busho' || e.o?.name) ? { queue: (h) => { h._f21q = false; fit(rt, h); } } : {};
  const g = yield* allyGroupK(rt, { name, faction: 'tokugawa', anchor: { ...at }, facing: -Math.PI / 2, width: 10, aggro: 14, morale: 92, noRout: true, ...o, ...qo }, dress(list, lk));
  if (g && qo.queue && !g.count) { g._f21q = true; yield 1; g._f21qN = list.reduce((a, e) => a + (e.n || 0), 0); }
  return fit(rt, g);
});
// 総大将は本陣で床几に座る（update が座り直させる）。幕の内から出ない（aggro 0・その場に留まる）
const keepCommander = () => {};
// 12/12 JPjoy t58（kaito B7「明石隊が死なない。明石の所に兵が一人ずつ群がるだけ」）：明石を討てない壁（invuln）にせず、刃は通して手傷の下限（mustLive）で
//   共通の手傷の退き（army_combat generalWounded の retire）で隊の後ろへ三十退かせる。隊の兵は討たれれば減る。名は目標の文に入れないので段の締めは変わらない。?k1212ak=0 で前
const K1212AK = typeof location === 'undefined' || !/[?&]k1212ak=0(&|$)/.test(location.search);
const SEAT = (g, name, rt) => {
  const u = g?.units.find((o) => o.name === name);
  if (u) {
    // 12/05 クラウドか（K168）：隊の並びは大将を列の後ろへ置く。宇喜多は陣幕の西の外11m・幕の脇の置き物の箱の中に置かれ、その場を床几に固めて600秒ずっと箱の中に座っていた。座所は幕の内の床几の前（g.anchor）へ据える
    const a = g.anchor;
    if (a && rt?.world && Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 2) { u.pos.x = a.x; u.pos.z = a.z; u.pos.y = rt.world.heightAt(a.x, a.z); }
    // 本人を座らせるだけでは、共通の加勢が旗本を前線へ借り出す。本陣の手は台本の下知でだけ動かす。
    g.stay = true;
    // 索敵から外すだけでは、巻き込まれた一撃の手傷処理で討たれる。退却・自害は戦の台本に任せる。
    u.mustLive = true; u.onWound = keepCommander;
    u._crouch = true; u.noTarget = true; u._k06Seat = { ...u.pos };
  }
  return u;
};
// 索敵距離が零でも共通の応戦は働く。総大将だけを床几に留め、旗本は戦わせる。
const sit = (u) => {
  if (!u?.alive || u.gone || u.fleeing || u.group?.routed) return;
  if (u.group?.order === 'move') { u._crouch = false; if (u._k06Seat) { u._k06Seat.x = u.pos.x; u._k06Seat.y = u.pos.y; u._k06Seat.z = u.pos.z; } return; }   // 11/18 ト四：歩く間に座所を現在地へ追わせ、order が一瞬 hold になっても昔の座所へ飛ばさない
  const p = u._k06Seat;
  if (!p) return;
  u.pos.x = p.x; u.pos.y = p.y; u.pos.z = p.z;
  u.target = null; u.watch = null; u.moveTo = null;
  u.atk = null; if (!u._itsuSwing) u.swing = null; u.bind = null;   // 逸話の抜き打ち（k06/itsuwa.js）の間だけ振りを残す
  // 中盤に立っても、応戦の相手や攻撃を残して本陣から打って出させない。
  u.moving = 0; u._crouch = !u._k06Stand && !u._itsuSwing;
};
// 寝返りは所属だけを替える。兵を作り直すと、山から飛び、秀秋が消え、人数と傷も戻ってしまう。
const turnover = (rt, g, name) => {
  if (!g) return null;
  g.team = 0; g.name = name; g.faction = 'tokugawa'; g.noFrontline = false;
  for (const u of g.units) {
    u.team = 0;
    u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0;
  }
  return g;
};
// 本陣：幕（jinCamp）を張り、幕の線に沿って当たりを置く（幕は抜けられない。BU「敵の本陣に歩いて入れてしまう」）。
//   幕そのものが見える壁なので、当たりには別の形を付けない。大将は奥の床几に座る
// 11/18 クラウド k06 持ち主：act bot 1554秒 達成・討ち取り60で、受けた傷が弓の一度だけ（「簡単すぎ・もっと強い奴と斬り合いたい」）。
//   味方の大勢が先に組み合い、敵の組は本人の前を素通りする。槍を合わせる段（④⑤⑦⑧⑨⑩）だけ、本人から二十歩内で
//   攻めに出ている敵の組を一つ本人へ向ける（道明寺・木津川口の huntPlayer と同じ形）。敵の数・強さは変えない。
//   本人の命が六割を切ったら・柵を挟んだら・組が崩れたら放す。島津・捨て奸（historicalOrders・noAI）は向けない。
const HUNT_STEPS = [4, 5, 7, 8, 9, 10];
function huntPlayer(rt, F) {
  const P = rt.player.u;
  const on = P?.alive && !F.ending && HUNT_STEPS.includes(F.step) && P.hp >= P.maxHp * 0.6;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g.noAI || g.historicalOrders) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20 && !rt.army.wallBetween(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const v of cur.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
    cur = F._hunter = null;
  }
  // 11/18 21:15 クラウド k06 持ち主：討てない将（明石全登）が本人の三歩半内で六秒、狙いを持たずに立った（act bot 814秒・三回に一回）。
  //   一秒ごとに見て、本人のすぐそばで狙いの無い名のある敵の将は本人へ打ちかかる（島津・捨て奸は外す）
  // 11/19 04:50 クラウド k06 持ち主：討てない将（明石全登・invuln）が段4〜5で本人に四十秒付きまとい、退く本人を一太刀二割ずつ削って倒した（act bot 0441・230秒）。
  //   本人が討てない将は、本人の命が六割を切ったら本人を放して二秒は選び直さない（勝てない相手との斬り合いで倒させない。手の兵は向かって来る）
  const weak = P?.alive && P.hp < P.maxHp * 0.6;
  if (weak && !F.ending) for (const u of rt.army.units) if (u.invuln && u.team === 1 && u.alive && u.target === P && !u.group?.noAI && !u.group?.historicalOrders) { u.target = null; u.atk = null; u.aiT = 2; }
  if (P?.alive && !F.ending && rt.t >= (F._besideT || 0)) {
    F._besideT = rt.t + 1;
    for (const u of rt.army.units) {
      if (weak && u.invuln) continue;
      if (!u.alive || u.gone || u.team !== 1 || !u.name || u.fleeing || u.noTarget || u.target || u.atk || u.perch) continue;
      if (u.group?.noAI || u.group?.historicalOrders || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 3.5) continue;
      if (rt.army.wallBetween(u.pos, u.team, P.pos)) continue;
      u.target = P; u.aiT = 0;
    }
  }
  // 11/19 クラウド k06 持ち主：act bot 1687秒で、敵の侍が本人へ打ち込んだのは二太刀だけ（侍は組の中で味方の兵と組み合い、本人へ来るのは足軽と騎馬）。
  //   槍を合わせる段は、本人の十四歩内で崩れていない敵の侍のうち、近い二人までを本人へ打ちかからせる（一秒ごと・数と強さは変えない）
  if (on && rt.t >= (F._samT || 0)) {
    F._samT = rt.t + 1;
    let have = 0;
    const pick = F._samPick || (F._samPick = []);
    pick.length = 0;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team !== 1 || u.type !== 'samurai' || u.fleeing || u.noTarget || u.woundOut || u.group?.routed) continue;
      if (u.target === P) {
        have++;
        if (rt._k06Cut) {
          const S = rt._k06Cut, d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), v = Math.hypot(u.vel?.x || 0, u.vel?.z || 0);
          const k = d < 3 ? 'h3' : d < 6 ? 'h6' : d < 10 ? 'h10' : 'h14';
          S[k] = (S[k] || 0) + 1;
          if (d >= 3 && v < 0.3) S.hStill = (S.hStill || 0) + 1;
          if (d < 3 && !u.atk && !(u.swing && !u.swing.done)) {
            S.hIdle = (S.hIdle || 0) + 1;
            const fa = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z), ad = Math.abs(Math.atan2(Math.sin(u.heading - fa), Math.cos(u.heading - fa)));
            const r = u.stagger > 0 ? 'iSt' : u.guarding > 0 ? 'iGu' : u.cd > 0 ? 'iCd' : ad >= 0.6 ? 'iFa' : u.bind ? 'iBi' : 'iEl';
            S[r] = (S[r] || 0) + 1;
          }
          if (u.playerQueue) S.hQ = (S.hQ || 0) + 1;
          if (d >= 3 && v < 0.3 && !S.hEx) S.hEx = `${u.group?.name}:${u.group?.order}${u.group?.stay ? '・stay' : ''}${u.group?.anchor ? '・anchor' : ''}${u.bind ? '・bind' : ''}${u.pinT > rt.army.time ? '・pin' : ''}${u.dazed ? '・daze' : ''}`;
        }
        continue;
      }
      if (u.group?.noAI || u.group?.historicalOrders || u.mounted) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d < 14 && !rt.army.wallBetween(u.pos, u.team, P.pos)) pick.push([d, u]);
    }
    pick.sort((a, b) => a[0] - b[0]);
    // 記録：一秒前に向けた侍が、今どうしているか（本人のまま・味方へ替えた・待ちの列・狙い無し）
    const Sx = rt._k06Cut;
    if (Sx) for (const u of F._samSent || []) {
      if (!u.alive) { Sx.lDead = (Sx.lDead || 0) + 1; continue; }
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      const k = u.target === P ? (u.playerQueue ? 'lQ' : d < 4.5 ? 'lNear' : 'lKeep') : !u.target ? 'lNone' : 'lOther';
      Sx[k] = (Sx[k] || 0) + 1;
      if (k === 'lOther') { const b = d < 4.5 ? 'o4' : d < 9 ? 'o9' : 'o14'; Sx[b] = (Sx[b] || 0) + 1; }
    }
    const sent = F._samSent || (F._samSent = []);
    sent.length = 0;
    if (rt._k06Cut) { rt._k06Cut.on = (rt._k06Cut.on || 0) + 1; if (pick.length || have) rt._k06Cut.near = (rt._k06Cut.near || 0) + 1; }
    for (let i = 0; i < pick.length && have < 2; i++, have++) { const u = pick[i][1]; if (u.bind || u.swing && !u.swing.done) continue; u.target = P; u.atk = null; u.watch = null; u.moveTo = null; u.pullUntil = rt.army.time + 2.5; sent.push(u); if (rt._k06Cut) rt._k06Cut.sent = (rt._k06Cut.sent || 0) + 1; }
  }
  if (cur || !on) return;
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; F._hunter = g; return; }
}
// 11/18 クラウド k06 持ち主：段4・段5 は本人の一番近い敵が1〜7m なのに、本人の6m内に味方（福島・井伊・井伊の新手）が4〜15人立ち、
//   本人の前を塞いで先に討つ（段1〜6 の七分余りで本人の討ち取り1）。本人と敵の間に立つ味方の組（自分の組は外す）を、
//   本人の左右十二歩へ割って押し合わせる（数・強さ・段は変えない）。一つの組は一つの段に一度だけ割る。
function splitFront(rt, F) {
  if (F.ending || (F.step !== 4 && F.step !== 5) || rt.t < (F._splitT || 0)) return;
  F._splitT = rt.t + 2;
  const P = rt.player.u;
  if (!P?.alive) return;
  let foe = null, fd = 30;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.fleeing) { const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < fd) { fd = d; foe = u; } }
  if (!foe) return;
  const fx = (foe.pos.x - P.pos.x) / (fd || 1), fz = (foe.pos.z - P.pos.z) / (fd || 1);
  const c = F._splitC || (F._splitC = { x: 0, y: 0, z: 0 });
  for (const g of rt.army.groups) {
    if (g.team !== 0 || g.isPlayerSquad || !alive(g) || g.noAI || g.historicalOrders || g._split === F.step) continue;
    g.center(c);
    const dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz), along = dx * fx + dz * fz;
    if (d > 9 || along < 0) continue;
    g._split = F.step;
    const s = (dx * -fz + dz * fx) >= 0 ? 1 : -1;
    const at = { x: P.pos.x - fz * 12 * s + fx * 3, z: P.pos.z + fx * 12 * s + fz * 3 };
    if (g.order === 'hold') { g.anchor = at; g.dest = null; g.path = null; }
    else goAttack(g, at, 14, 20);
  }
}
// 12/12 JPjoy t58（kaito B8「石畳なども見たい」）：春日神社の福島の陣の前後百十mの中山道に、不揃いの平たい石を敷く（InstancedMesh 一つ＝描き呼び一つ・頂点は十二面体の二十。毎コマの仕事なし）。?k1212ishi=0 で前
const K1212ISHI = typeof location === 'undefined' || !/[?&]k1212ishi=0(&|$)/.test(location.search);
// 12/16 Kaito：関原軍記大成の逸話の残り（荻野の一番鉄砲・家康の指噛み・細川忠興の太刀打ち・大久保猪之助・菅六之助の盃・平塚の辞世と大谷の返し・小西と島津の横鑓・梶田が福島正之を止める）を、本人の口と使番の声と鉄砲の音で。一回きりの台詞だけ（?k1216it=0 で前）
const K1216IT = typeof location === 'undefined' || !/[?&]k1216it=0(&|$)/.test(location.search);
// 12/16 Kaito（メイン：C2・913秒の倒れ）：描かずの流しで、数騎（直政・忠吉・騎馬6・鉄砲6）は宇喜多の前で討ち減り段6で二人、柵の段では本人から三百m 後ろの宇喜多の跡に残り、
//   本人は柵の前に一人で着いて四十m 内の敵 59・味方 0 で倒れた（1079秒）。数騎は固く（受ける刃を四割に）、段6・10・11でも本人から離れたら本人の方へ寄せ、
//   石田の後備えが打って出るのは、柵の東の野に味方が本当に二十人揃ってから（一人の兵が五十m 内に入っただけで数えない）。?k1216f=0 で前
const K1216F = typeof location === 'undefined' || !/[?&]k1216f=0(&|$)/.test(location.search);
const K1216ISHI = typeof location === 'undefined' || !/[?&]k1216ishi=0(&|$)/.test(location.search);
// 1/02 kaito2 フル四（自動の目 1/02「関ヶ原 148秒 地に灰色の平たい三角の欠片が何十も散る」）：中山道の石は十二面体を平たく潰して傾けた形で、
//   面ごとの角張った陰（三角の面）と、傾きで土から浮いた縁が「欠片」に見えていた。面の角を均して丸い石の陰にし（面の数は同じ 36）、傾けずに土へ伏せる。?k0102ishi=0 で前
const K0102ISHI = typeof location === 'undefined' || !/[?&]k0102ishi=0(&|$)/.test(location.search);
// 十二面体（半径 0.5・二十の角）の角ごとの向き＝中心からの向き。同じ角を分け合う面の陰がつながり、角張った三角が消える
const ishiMarui = (geo) => { const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } n.needsUpdate = true; return geo; };
const ishidatami = (world, at, R) => {
  const pts = [];
  for (let i = 0; i + 1 < NAKASENDO.length; i++) {
    const [ax, az] = NAKASENDO[i], [bx, bz] = NAKASENDO[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    // 12/16 Kaito（iPhone 横の写真で大きな六角の板が格子に並んで見えた）：石を小さく（四十cm 前後）・並びを崩し・土に沈め・色を土寄りに（?k1216ishi=0 で前）
    const ST = K1216ISHI ? 0.44 : 0.62, KN = K1216ISHI ? 3 : 2, JT = K1216ISHI ? 0.34 : 0.2;
    for (let s = 0; s < L; s += ST) {
      const cx = ax + dx * s, cz = az + dz * s;
      if (Math.hypot(cx - at.x, cz - at.z) > R) continue;
      for (let k = -KN; k <= KN; k++) {
        const j = Math.sin(cx * 12.9898 + cz * 78.233 + k * 3.1) * 43758.5453, r = j - Math.floor(j);
        if (r < (K1216ISHI ? 0.2 + Math.abs(k) * 0.07 : 0.12)) continue;   // ところどころ石が抜けて土が見える（端ほど抜ける）
        const j2 = Math.sin(cx * 39.17 + cz * 11.71 + k * 7.3) * 24634.6345, r2 = j2 - Math.floor(j2);
        const o = k * ST + (r - 0.5) * (K1216ISHI ? 0.3 : 0.22), x = cx - dz * o + dx * (r2 - 0.5) * JT, z = cz + dx * o + dz * (r2 - 0.5) * JT;
        if (world.walkable?.(x, z) === false) continue;
        pts.push([x, z, r, Math.atan2(dz, dx)]);
      }
    }
  }
  const geo = K0102ISHI ? ishiMarui(new THREE.DodecahedronGeometry(0.5, 0)) : new THREE.DodecahedronGeometry(0.5, 0), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, pts.length)), o = new THREE.Object3D(), c = new THREE.Color();
  pts.forEach(([x, z, r, h], i) => {
    if (K1216ISHI) {
      const q = (r * 7.31) % 1;
      o.position.set(x, world.heightAt(x, z) - 0.07, z);
      if (K0102ISHI) o.rotation.set(0, -h + q * 6.28, 0); else o.rotation.set((r - 0.5) * 0.4, -h + q * 6.28, (0.5 - q) * 0.3);
      o.scale.set(0.36 + q * 0.2, 0.16 + r * 0.06, 0.32 + (1 - q) * 0.2);
    } else {
    o.position.set(x, world.heightAt(x, z) - 0.04, z);
    o.rotation.set((r - 0.5) * 0.3, -h + r * 6.28, (0.5 - r) * 0.24);
    o.scale.set(0.66 + r * 0.18, 0.2 + r * 0.08, 0.62 + (1 - r) * 0.18);
    }
    o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    const v = K1216ISHI ? 0.1 + ((r * 3.7) % 1) * 0.08 : 0.17 + r * 0.09; m.setColorAt(i, K1216ISHI ? c.setRGB(v * 1.1, v, v * 0.8) : c.setRGB(v * 1.05, v, v * 0.86));
  });
  m.count = pts.length; m.receiveShadow = true; m.castShadow = false; m.computeBoundingSphere?.();
  return m;
};
const NOMESH = () => new THREE.Group();
function camp(rt, x, z, mon, o = {}) {
  const w = o.w || 16, d = o.d || 12;
  KIT.honjin(rt, x, z, { mon, people: false, fire: false, noUma: !o.uma, ...(o.uma ? { uma: o.uma } : {}), w, d });
  if (o.wall !== false) wallLine(rt, [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], { closed: true, team: o.team ?? 1, hp: 1e9, segLen: 4, name: '陣幕', mesh: NOMESH });
  return { x, z: z - d / 2 + 2.6 };   // 床几の前（大将の座る所）
}
// 四方輿（しほうごし）：大谷吉継が乗った、四方に柱を立てて簾を巻き上げた屋形の輿。二本の長柄で担ぐ。地に下ろし、吉継はその床に座る
let KOSHI_MAT = null;
function shihoKoshi(world, x, z, rot) {
  const M = KOSHI_MAT || (KOSHI_MAT = { wood: new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 }), lac: new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.45 }), su: new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 }) });
  const g = new THREE.Group();
  const box = (w, h, d, px, py, pz, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); g.add(o); return o; };
  box(1.2, 0.1, 1.4, 0, 0.08, 0, M.lac);                                          // 床（地に下ろした輿の床。吉継はこの上に座る）
  for (const sx of [-0.56, 0.56]) for (const sz of [-0.66, 0.66]) box(0.07, 1.6, 0.07, sx, 0.9, sz, M.lac);   // 四方の柱
  box(1.45, 0.1, 1.7, 0, 1.72, 0, M.lac); box(1.1, 0.1, 1.35, 0, 1.82, 0, M.lac);   // 屋形の屋根
  for (const sz of [-0.66, 0.66]) box(1.1, 0.12, 0.12, 0, 1.6, sz, M.su);          // 巻き上げた簾
  box(1.1, 0.2, 0.05, 0, 0.28, -0.68, M.wood); box(0.05, 0.2, 1.3, -0.58, 0.28, 0, M.wood); box(0.05, 0.2, 1.3, 0.58, 0.28, 0, M.wood);   // 低い手すり
  for (const sx of [-0.68, 0.68]) { const q = box(0.08, 0.08, 4.6, sx, 0.2, 0, M.wood); q.castShadow = true; }   // 長柄
  g.position.set(x, world.heightAt(x, z), z); g.rotation.y = rot;
  return g;
}
const k06_sekigahara = {
  // 12/03 半分の枠（memGuardLim）は外した：実機 rerun_1202d で 567秒（⑦）に早まって落ちた。枠が狭いと見張りが描いていない形の配列を
  //   毎秒のように手放しては作り直し（330秒で255回・357MB）、作り直しの山がかえって増えた。
  // 12/03 既定の枠でも返しの繰り返しで WebContent が毎分約25MB 伸びて落ちた（xctrace）。返しを止めた流しは 1505秒 落ち0（rerun_1203b）
  memGuardOff: true,
  // 12/08 kaito（杭瀬川の「ギチギチしすぎ」と同じ間の取り方を関ヶ原本戦にも）：本人の六m 内の味方は人一人分（1.4m）空け、斬り合いの体の輪 1.2m、カメラに近い味方は 3.4m まで描く間だけ避ける。?gap1208=0 で前
  ...(!/[?&]gap1208=0\b/.test(globalThis.location?.search || '') ? { nearAllyFadeRadius: 3.4 } : {}),   // 本人との間・斬り合いの輪・隊の開きは world の側へ
  // 12/08 kaito（映画『関ヶ原』の騎馬の突撃の間「空間はこれくらいでいい。騎馬隊も」）：全ての隊の並びを開く（共通の units_group.js）。騎馬は一騎ごとに 5m・徒歩は 2.2m、揃えすぎずばらす。?openorder=0 で前
  // 身の回りの合戦の跡（timeslip_field.js）。関ヶ原：前の夜の雨で濡れた野と霧。ぬかるみ・水たまり・倒れた槍と旗
  timeslip: {
    wet: 0.65, dust: 0.1, trample: 0.4, debris: 1.3, arrows: 1, pools: 0.8, poolDim: 0.7,
    grass: 0x8a9456, grassTints: [0xffffff, 0xe0dcb0, 0xc4c494], grassH: 1.1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    flagColors: [0x24211e, 0x8e1f16, 0x3a3630],   // 模様の無い白い幟を地に立てない（critic60）
  },
  lethal: { max: 5, firstAt: 70, gap: 45 },   // 命懸けの戦場（docs/lethal_howto.md）
  fearKind: { kind: '天下分け目', note: '寝返りと島津の突撃で本陣に迫られる', w: { honjin: 1.8, flank: 1.4 }, line: '本陣が危ない！' },
  depth: DEPTH,   // 各家の備・二陣・旗本・南宮山の毛利（k06/depth_plan.js・docs/army_depth_howto.md）
  // 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマット」：山は ▲ と名前・街道は白い太線に名前）：全体の地図（gunbai.js drawLand）に描く。?k1210land=0 で前
  mapLand: () => LAND1210,
  // 12/10 クラウドか（renraku 12/09 kaito 布陣図の形）：右上の色の見本は東軍・西軍、寝返りの五家は紫（gunbai.js drawLegend・?k1210leg=0 で前）
  mapSides: ['東軍', '西軍'],
  mapTurn: ['小早川', '脇坂', '朽木', '小川', '赤座'],
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  frontlineDensity: false,
  enemyTactics: false,
  // 各隊の進軍は段の下知で管理する。共通の呼び寄せで本陣や寝返り前の小早川を動かさない。
  noGoalFoe: true,
  hideArmyPeek: true,
  // 11/18 クラウド k06 持ち主：段4 は春日神社から宇喜多先手前まで五十秒余り歩き、着いても三十m 内の敵が五〜六人（福島の列が先に組む）で本人の討ち取り0（act bot 3回）。
  //   段4 だけ、前を埋める備を敵の本物の数で数える（味方で前が埋まったと見なされ、宇喜多の新手が出なかった）
  frontFillFoe: (rt) => rt.flags.step === 4,
  keepBattleSigns: true,  // 行き先の▼を出している間も、武将名・兵数・目標一覧を残す。
  missionSingleLine: true,
  // 関ヶ原でほめられた目標の並びを保つ。十件を一度に広げず、今の段から五件ずつ送る。
  goalsAllRows: true,
  goalsVisibleRows: 5,
  battleDialogue: true,   // 抜け駆けの咎め・寝返り・退き口の知らせを、音を消していても読める
  // 自害は台本の使番が知らせる。倒す処理から共通の「討ち取ったり」を重ねない。
  // 生前の吉継の名と、ほかの将の討取りはそのまま出す。
  hideNameTag: (u, rt) => !!rt?.flags.otaniDown && u === rt.flags.otaniU && !u.alive,
  foeMarks: true,
  // 描画の有無だけでは山や陣幕の向こうにも印が出る。名前と▼に同じ見通しを使う。
  botStat(rt) { const S = rt._k06Cut; return S ? `槍の段${S.on || 0}秒・侍が十四歩内${S.near || 0}秒・向けた${S.sent || 0}・侍・武将の刃${S.n}（うち侍${S.sam || 0}・受け流し${S.parry}・構え${S.block}・入った${S.hit}・止め${S.zero}・傷${Math.round(S.dmg)}）・一秒後［本人へ寄る${S.lKeep || 0}・四歩半内${S.lNear || 0}・待ちの列${S.lQ || 0}・替えた${S.lOther || 0}（4内${S.o4 || 0}・9内${S.o9 || 0}・14内${S.o14 || 0}）・狙い無し${S.lNone || 0}・死${S.lDead || 0}］・本人を狙う侍の秒［3内${S.h3 || 0}（振らず${S.hIdle || 0}＝よろめき${S.iSt || 0}・構え${S.iGu || 0}・間${S.iCd || 0}・向き${S.iFa || 0}・組み${S.iBi || 0}・他${S.iEl || 0}）・6内${S.h6 || 0}・10内${S.h10 || 0}・遠${S.h14 || 0}・止まり${S.hStill || 0}・列${S.hQ || 0}・例 ${S.hEx || ''}］` : ''; },
  enemySignVisible(rt, u) {
    if (!u.mesh || u.camHidden) return false;
    // 親の隊や描画の束を隠した時も、宙に敵の印だけを残さない。
    // 場面から外した体は visible が真のままでも描かれない。
    for (let part = u.mesh; part; part = part.parent) {
      if (part.visible === false) return false;
      if (part === rt.scene) return sightScreenUnit(rt, u);
    }
    return false;
  },
  foeMarkRange: 30,
  missionPinCaption: '',
  // 11/11 クラウドか：寝返りは十分半より後（FLIP_MIN_T）・⑨⑩で約五分かかる作りなので、共通の十八分では島津を受け切った直後に打ち切られた（act bot 1067秒で受け切り→余韻の途中1080秒で失敗）。二十三分まで認め、受け切った後の余韻は打ち切らない
  // 11/13 クラウドす K129（kaito 11/6「30分ほど遊べる大きさ」）：筋は 11/9 の手本の十五分のまま、寄り道や押し合いで長引いても三十五分までは打ち切らない（天王寺と同じ）
  // 11/15 クラウドさ K129：act bot 1324秒（約22分）で30分に八分足りない。段を足さず、④⑤⑧⑨⑩⑫の押し合いの最短・最長を伸ばした（下の定数）。打ち切りは四十分
  pacingCap: 2400,
  pacingWait: (rt) => !!rt.flags.won,
  // 戦の途中の保存（battle_checkpoint.js・kaito 11/8）：段の関数を順に流して段の始まりを作り直す（前の段の声・見出しは出さない）。
  //   ⑤の持久戦も保存する。⑨の前には寝返り（flip）を流しておく
  // 十五分の流れ（NEW15）は ⑥黒田へ→⑩柵→⑪島津→⑫首実検。⑦⑧⑨は通らない
  resumeSteps: NEW15 ? [
    [1, function (rt) { this.stage1(rt); }], [2, function (rt) { rt.flags.kaniWait = false; this.stage2(rt); }], [3, function (rt) { this.stage3(rt); }], [4, function (rt) { this.stage4(rt); }],
    [5, function (rt) { this.stage5(rt); }], [6, function (rt) { this.stage6(rt); }], [10, function (rt) { this.stage10(rt); }],
    [11, function (rt) { this.sakonFall(rt, true); }], [12, function (rt) { this.stage12(rt, true); }],
  ] : [
    [1, function (rt) { this.stage1(rt); }], [2, function (rt) { rt.flags.kaniWait = false; this.stage2(rt); }], [3, function (rt) { this.stage3(rt); }], [4, function (rt) { this.stage4(rt); }],
    [5, function (rt) { this.stage5(rt); }], [6, function (rt) { this.stage6(rt); }], [7, function (rt) { this.stage7(rt); }], [8, function (rt) { this.stage8(rt); }],
    [9, function (rt) { this.otaniFall(rt); }], [10, function (rt) { this.westFall(rt, true); }], [11, function (rt) { this.sakonFall(rt, true); }], [12, function (rt) { this.stage12(rt, true); }],
  ],
  resumeAt: (rt, s) => ({ 2: NUKE, 3: NUKE, 4: BACK, 5: { x: UKITA_F.x + 20, z: UKITA_F.z + 10 }, 6: { x: UKITA_F.x + 20, z: UKITA_F.z + 10 }, 7: { x: TODO_P.x - 10, z: TODO_P.z }, 8: RLINE, 9: { x: HIRA.x + 30, z: HIRA.z - 30 }, 10: { x: SAKON_FRONT.x + 30, z: SAKON_FRONT.z + 20 }, 11: { x: HOLD5.x + 8, z: HOLD5.z + 6 }, 12: NEW15 ? { x: IEYASU1.x + 14, z: IEYASU1.z - 14 } : { x: SUTE1.x - 8, z: SUTE1.z - 40 } })[s] || null,
  horseHurtMul: 0.4,   // 11/8 critic60（一8）：馬がすぐ死んで④〜⑤を一人で歩いた。馬の傷を軽く
  // 行田市郷土博物館の合戦屏風解説・左隻四扇。ほかの戦の宇喜多旗へは遡らせない。
  flagEra: { ukita: 'sashi:字兒:#243e62:#ece6d6' },
  // 12/26 23:05 UTC クラウド k06 持ち主 K1226HC（act bot 2252＝279秒 倒れた：③で延原土佐の備の侍の一太刀四十八。②③の倒れ六本〈2017-3・2154-1・2207-1・2207-3・2213-1・2213-2〉も同じ「侍48」）
  //   K1226UK〜UK4・P2 で組の本人への倍（dmgMultPlayer）を半ば・0.3 にしても、player_hurt.js の重さ（三倍余り）で一太刀の上限（命の三割五分×playerTaken）に貼り付き、倍が効いていなかった
  //   →山崎 K1226YMC と同じ def.hitCapGm で、上限にも組の本人への倍を掛ける（下限 0.3）。倍を下げていない組・命が満ちた時の刃は前のまま。?k1226hc=0 で前
  hitCapGm: () => K1226HC ? 0.3 : 0,
  // 12/27 13:20 共通の床の重なりの止め（player_hurt.js・docs/specs/yuka_kasanari_1227.md）：前の床から三秒の内は床を掛けない。?k1227fg=0 で前
  floorGap: (typeof location === 'undefined' || !/[?&]k1227fg=0(&|$)/.test(location.search)) ? 3 : 0,
  // 12/27 10:55 UTC クラウド k06 K1227GG（act bot 1046＝519秒 倒れた：⑥で宇喜多の二の備の鉄砲に間合い一m で囲まれ、命九十八→四十六→〇を二秒で二発＝弾は刃の猶予の外）
  //   →根来・ほかと同じ共通の def.playerGunGap（army_ranged.js）：本人が弾を受けた後の二秒の内の次の弾はかすり（三割）。敵の数・狙い・弾の数・味方への弾は同じ。?k1227gg=0 で前
  playerGunGap: typeof location === 'undefined' || !/[?&]k1227gg=0(&|$)/.test(location.search) ? 2 : 0,
  // 12/27 08:45 UTC クラウド k06 持ち主 K1227AR2（act bot 0824＝558秒 倒れた：⑥で命三十四・十六の所へ宇喜多の本隊の騎馬の矢が十八・十六＝矢は組の本人への倍〈縛り K1226UK の 0.5・0.25〉が効かず、命が減った時の弱めが矢にだけ届かなかった）
  //   →信貴山・伊賀と同じ共通の arrowGroupMult を立て、組が決めた本人への倍を矢にも効かせる（軽くする向きだけ・倍を決めていない組の矢・弓の数・味方への矢は同じ・?k1227ar2=0 で前）
  arrowGroupMult: typeof location === 'undefined' || !/[?&]k1227ar2=0(&|$)/.test(location.search),
  // 12/26 23:20 K1226HC3（2314＝507秒 倒れた：⑥で長船吉兵衛の備に囲まれ、命四十七から二秒で尽きた＝構えずに受けた侍の一太刀の床が組の倍の半ばまでしか下がらない）
  //   →縛りの効いた組（命三割で 0.3）は床も 0.3 まで下げる（倍を下げていない組の床は前のまま・?k1226hc=0 で前）
  floorGmMin: (rt) => K1226HC ? (K1227FL && rt?.flags?.ukLow === 3 ? 0.25 : 0.3) : 0.5,
  floorMult: (rt) => K1227FL && rt?.flags?.ukLow === 3 ? 0.8 : 1,
  // 12/27 16:55 K1227FD（1644＝205秒 倒れた：②で命六十一＝縛りの中なのに名無し toyotomi 二人の侍の床四十八＝組を書き換える縛りが帳から来た組に届かない）
  //   →縛りの倍を組でなく場面で床に掛ける（共通の player_hurt.js の def.floorGm・命三割の下 0.25・縛りの中 0.5・外は一＝今まで通り・?k1227fd=0 で前）
  floorGm: (rt) => (typeof location !== 'undefined' && /[?&]k1227fd=0(&|$)/.test(location.search)) ? 1 : rt?.flags?.ukLow === 3 ? 0.25 : rt?.flags?.ukLow ? 0.5 : 1,
  // 12/27 19:15 K1227GS（1857＝648秒 倒れた：⑥→⑦で命二十九に宇喜多の二の備の弾二十八＝K1227GC の組の弾の止めが届いていない組）
  //   →弾の止めも組でなく場面で（共通の player_hurt.js の def.gunCapScene・縛りの中 0.6・三割の下 0.35＝GC と同じ値・外は止め無し・?k1227gs=0 で前）
  gunCapScene: (rt) => (typeof location !== 'undefined' && /[?&]k1227gs=0(&|$)/.test(location.search)) ? null : rt?.flags?.ukLow === 3 ? 0.35 : rt?.flags?.ukLow ? 0.6 : null,
  // 12/28 K1227GZ：K1489 の関が筋書き（update）を止める間も、守りの塊（k06Guard）だけは毎コマ回す（battle.js が gateFrozen の時に呼ぶ口）。?k1227gz=0 で前
  // 12/28 00:40 重さの帳 gate が一回目 ✕（95% +23%）で既定を切にした。01:00 に他を走らせず一本で測り直して通ったので既定を入りに戻す（?k1227gz=0 で前）
  k89HoldTick: (typeof location !== 'undefined' && /[?&]k1227gz=0(&|$)/.test(location.search)) ? undefined : (rt) => k06Guard(rt, rt.flags),
  foeHit: 0.85,       // 宇喜多の先手に当たると三十秒で命が尽きた（critic60）。打ち込みを軽く
  // 11/11 見回り クラウドわ：構えずに受けた刃の床（騎馬・侍で命の六割）は foeHit を通らず、act bot が宇喜多の組の騎馬（侍の四割が馬に乗る共通の決まり）に
  //   一撃60を四度受けて436秒で倒れた。軽くする分を playerTaken へ移す（ふだんの打ち込みは .85×.6≒前の .5 のまま・床と上限は六割に）
  playerTaken: 0.6,
  // 11/19 クラウドさ（Opus）写真の目（120・300秒 874×402）：本人のそばの味方の隊旗（白・黒の幟と倒れかけた幟の板）が画面の上半分を縦・斜めに塞いだ→近い味方の隊旗は布と竿を隠す（杭瀬川・今福と同じ手）
  fadeCloseStandards: true,
  // 11/4 n2（AP12・AV15・BH6・AL）：行き先は頭上の金の▼一つだけ。字は添えない（10/23）
  goalSignOnly: true,
  goalSignBare: true,
  goalSignTriangle: true,   // 画面外でも▼の向きを保ち、行き先への矢印に替えない。
  // 11/6 BU：目標はいくつでもよい（九つ）。画面には今の五つ（hud_goals.js）。場所と行いだけで、討てる将の名は入れない
  goals5(rt) {
    const at = (q) => k06_sekigahara.missionPin(q);
    // 刻限を知らせない任務は、移動や押し合いが長引いても失敗にしない。
    // 12/14 kaito「槍をかまえよってミッション意味わからないから消して」：霧の待ち（G15[0]）は任務の札の列に入れない（?k1214yari=0 で前）
    if (NEW15 && zenmen.ZEN1218) {
      // 12/18 kaito「歴史の流れをミッションと一緒に見せて（①井伊の抜け駆け→②全隊激突→③小早川の寝返り→④脇坂ら四隊→⑤大谷隊崩れ→⑥小西・宇喜多・石田の順に崩れ→⑦島津の敵中突破）」：
      //   流れの札（〔流れ〕）を自分の任務の間に挟む。済みの印は戦の旗で付く（本人が何をしても流れのとおりに進む。k06/zenmen1218.js が崩れの順と全隊の当たりを作る）
      const out = [];
      if (K1225G6 && !/[?&]k1214yari=0(&|$)/.test(location.search)) {
        // 12/25 クラウド k06 持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎて離脱される」・12/12 物差し「任務は一戦に3〜6つ」）：
        //   自分の任務の十二段を六つにまとめ、済みの印はまとめの最後の段が済んだ時だけ付ける（鉄砲の口火 二十秒・駆け戻り 二十六秒で印が続いていた）。
        //   札の字は今の細かい段のまま（textOf）。段の判定・ピン・敵は変えない。流れの札はそのまま（?k1225g6=0 で前）
        for (const ks of G6_K06) {
          const last = ks[ks.length - 1];
          // まとめの途中の段の後の流れの札は、まとめの前に置く（後に置くと、流れの済みで K1268 がまとめごと済みにする）
          for (const f of zenmen.FLOW) if (ks.includes(f.after) && f.after !== last) out.push({ kind: 'stage', k: 100 + out.length, text: f.text, noun: f.noun, flow: true, check: (q) => !!q.flags.won || f.check(q.flags), place: at });
          out.push({ kind: 'stage', k: last, text: G15[last], textOf: (q) => { for (const k of ks) if (!C15[k](q.flags)) return G15[k]; return G15[last]; }, noun: NOUN15[last], check: (q) => !!q.flags.won || C15[last](q.flags), place: at });
          // 12/25 18:20 UTC クラウド k06 持ち主（描かずの足跡 pos3：⑩の西軍の崩れ（_zm.fall）が 1001秒に済み、K1268SEQ が前の『笹尾山を登り、三成の旗本を追い落とす』を済みにして、
          //   右上は 1001〜1083秒の八十秒『島津の退き口を受ける』なのに段は⑩のまま・赤い印は三成の旗本＝札と印が食い違った）：まとめの最後の段の後の流れの札は、その段が済むまで済みにしない（?k1225fw=0 で前）
          for (const f of zenmen.FLOW) if (f.after === last) out.push({ kind: 'stage', k: 100 + out.length, text: f.text, noun: f.noun, flow: true, check: (q) => !!q.flags.won || f.check(q.flags) && (!K1225FW || C15[last](q.flags)), place: at });
        }
        return out;
      }
      G15.forEach((text, k) => {
        if (k > 0 || /[?&]k1214yari=0(&|$)/.test(location.search)) out.push({ kind: 'stage', k, text, noun: NOUN15[k], check: (q) => !!q.flags.won || C15[k](q.flags), place: at });
        for (const f of zenmen.FLOW) if (f.after === k) out.push({ kind: 'stage', k: 100 + out.length, text: f.text, noun: f.noun, flow: true, check: (q) => !!q.flags.won || f.check(q.flags), place: at });
      });
      return out;
    }
    if (NEW15) return G15.map((text, k) => ({ kind: 'stage', k, text, noun: NOUN15[k], check: (q) => !!q.flags.won || C15[k](q.flags), place: at })).filter((o) => o.k > 0 || /[?&]k1214yari=0(&|$)/.test(location.search));
    return G.map((text, k) => ({ kind: 'stage', k, text, noun: NOUN[k], check: k === 11 ? (q) => !!q.flags.won
      : k === 6 ? (q) => !!q.flags.won || !!q.flags.turned || (q.flags.step || 0) > 8
      : (q) => !!q.flags.won || (q.flags.step || 0) > k + 1, place: at }));
  },
  closeCombatAssist: true,
  // 12/19 クラウド k06 持ち主（K804「一戦は十五分ほど」・15分設計「空白の移動時間を作らない」）：act bot 携帯 1748 で一戦 1412秒、うち①の桃配山→宇喜多の先手（六百m・230秒）・
  //   ⑧の黒田へ回る（三百m・百秒）・島津を受けに陣場野へ（四百m・百五十秒）で敵の五十m 内に誰もいない歩きが八分近く。敵が五十m 内に居ない間は押さなくても駆け足（息は減らさない・player.js）。?k1219run=0 で前
  marchRun: K1219RUN ? (rt) => {
    const me = rt.player?.u; if (!me || !rt.army || rt.over) return false;
    const S = rt._k1219run || (rt._k1219run = { t: -9, v: false });
    if (rt.t - S.t < 0.5) return S.v;
    S.t = rt.t; S.v = true;
    for (const x of rt.army.units) if (x.alive && x.team !== me.team && !x.isStruct && !x.gone && Math.abs(x.pos.x - me.pos.x) < 50 && Math.abs(x.pos.z - me.pos.z) < 50 && Math.hypot(x.pos.x - me.pos.x, x.pos.z - me.pos.z) < 50) { S.v = false; break; }
    return S.v;
  } : null,
  compactIntro: true,
  // 11/21 クラウド k06 持ち主（K491 kaito「始めからもう戦が始まっている。抜け駆け→福島が怒る→開戦の順に」）：
  //   布陣の塊は開戦から十秒で起こされ（fujin_wake.js）、①の霧の中で東西の大軍が先に斬り合っていた。
  //   ③で福島が宇喜多へかかるまで、表の塊は両軍とも持ち場で待たせる（抜け駆けの井伊の手・鉄砲衆・物見は表の外なので動く）。
  //   起こす数の時の伸びも福島の突っ込みから数え直す（③で一度に大勢が起きないように）
  //   武将に付けた塊（fujin_place.js の K466）も、①で井伊の手に付いて宇喜多の先手の前まで出て、①の間に東西の塊が百人余り斬り合っていた（描かず 63秒 101人）。同じく③まで待たせる
  // 11/21 クラウド k06 持ち主（K492 kaito「見渡すと敵が少なく見える」）：描かずの数え（_k06_k492.mjs）で、石田の後備え二つ（表の『石田 後備え』）が
  //   ③〜⑥で起こされて宇喜多の前の大軍の斬り合いに混ざり討ち尽くされ、⑩笹尾山の柵の段（1200秒近く）に敵の生きた数が 22〜60・⑪は 3〜40 だった。
  //   史実で石田の陣は最後まで崩れない。⑩までは笹尾山の麓の持ち場で待たせ（起こさない・付き従わせない）、⑩で柵の口の前へ打って出る（stage10）
  ownLeash: true,   // K815：共通の遠い隊の留め（fujin_leash.js）は関ヶ原の update が全部の組へ呼ぶ（?k06leash=0 で前）
  fujinWakeHold: (rt, g) => { const F = rt.flags; if (g && g._fujinRow === '石田 後備え' && (F.step ?? 0) < 10) return true; if (keepHome(rt, g)) return true; if (!NOLEASH && g && g._fjR && rt.player?.u && Math.hypot(g._fjR.x - rt.player.u.pos.x, g._fjR.z - rt.player.u.pos.z) > 75) return true; if ((F.step ?? 0) >= 3 && rt.t - (F.s3t ?? 0) >= 5) return false; F._fwT0 = rt.t; return true; },
  fujinFollowHold: (rt, g) => { const F = rt.flags; if (g && g._fujinRow === '石田 後備え' && (F.step ?? 0) < 10) return true; if (keepHome(rt, g)) return true; return !((F.step ?? 0) >= 3 && rt.t - (F.s3t ?? 0) >= 5); },
  // 12/09 クラウドし（おかしい所 9「開戦の鉄砲の前なのに本人の周りが討たれた兵の山で、島津義弘が10m 先に立つ」）：布陣の照らしの足し（fujin_fill.js）が、
  //   始まりに居ない島津義弘（筋が⑪で北の小池村から出す F.shima）を西軍の将の真ん中の脇＝本人の組の横（-190,173）に千人で立て、3秒から組と斬り合っていた
  //   （口火の前に組の伝七・喜三郎らが討たれ「副頭の孫七が討たれた」）。島津は筋が出すので足さない（?k830fill=0 で前）
  fillSkip: ['島津義弘', '織田信高'],   // 織田信高は笹尾山のそばの備（fujin_layout.js skW9）に置く
  noHaori: true,   // 12/10 JPjoy（renraku 12/09 夜 kaito 関ヶ原「陣羽織は全員なし」）：名のある将も陣羽織を重ねない（units.js fieldLook.noHaori）
  prelude: false,      // 霧の中の会話が開戦の溜め。共通の溜め（十五秒）を重ねると、三十秒近く立ち尽くす（newbie60）
  introText: () => '慶長五年九月十五日の朝。霧の関ヶ原で、東西およそ十五万が向き合う。井伊直政の手に付き、天下分け目の口火を切る。',
  minutes: 15,
  // 12/06 クラウドわ K781（kaito「関ヶ原なら大谷・小西・島津などが左右に見えない」）：左右の翼（sayu_army.js）の敵は大谷・宇喜多・小西・石田を先に。
  //   その日動かなかった家（寝返り前の松尾山の小早川と四家・島津・南宮山の毛利・吉川・長宗我部・長束・安国寺）は斬り合わせず、二線・後詰に立たせる
  sayu: {
    // 12/08 kaito「井伊の鉄砲隊と前に出るまで誰も戦ってない」：左右の翼の斬り合いは数騎の口火の後から立てる
    on: (rt) => !FOG_HOLD || (rt.flags.vol || 0) >= 1 || (rt.flags.step || 0) >= 3,
    first: /大谷|宇喜多|小西|石田|三成|平塚|戸田|明石|島左近|蒲生/,
    still: (name, rt, flag) => /小早川|脇坂|朽木|小川|赤座|島津|長寿院|毛利|吉川|長宗我部|長束|安国寺|松尾山/.test(name) || /kobayakawa|wakisaka|shimazu|mori|kikkawa|chosokabe/.test(flag),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  noMarch: K492,   // K492：行軍の列の先頭（七十m 後ろ）へ下げない
  sides: { a: { name: '東軍', mon: 'tokugawa', faction: 'tokugawa' }, b: { name: '西軍', mon: 'ishida', faction: 'toyotomi' } },
  date: () => '慶長五年（1600）九月十五日　朝・霧　美濃国 関ヶ原',
  force(rt) {
    const F = rt.flags;
    // 下山を始めただけでは所属を替えない。兵数の棒も実際の寝返りの確定に合わせる。
    const turned = F.turned ? 15000 + (F.wakiT ? 1000 : 0) + (F.kutsukiT ? 2000 : 0) + (F.akazaT ? 1000 : 0) : 0;
    // 下山開始だけでは西軍は崩れない。大谷が倒れる⑨まで、膠着中と同じ損耗に留める。
    const k = [0, 0, 0, 0.02, 0.05, 0.05, 0.06, 0.07, 0.07, 0.6, 0.72, 0.85, 0.9][F.step || 0] || 0;
    // 動かない小早川・四家の一万九千を先に損耗へ入れず、寝返った人数は同数を移す。
    // 移籍後の人数に損耗率を掛けると、寝返るたび総数が増えてしまう。
    return { a: 75000 + turned - Math.round(75000 * k * 0.12) - (F.ak || 0) * 30, a0: 75000, b: Math.max(0, 82000 - Math.round(63000 * k) - turned - (F.ek || 0) * 30), b0: 82000 };
  },
  // 12/07 kaito「左右から真ん中へ集まる」：起こした布陣の行は、持ち場が本人から 75m より遠ければ前へ出さず、その場で構えて近くの相手と戦う（fujin_place.js）
  wakeSwap: true, wakeRoom: REAL_CAP, realCap: REAL_CAP, wakeAllyMax: 90,
  // 12/08 kaito（段5「ちょっと多いかも」「前に集中じゃなく全域に兵が散らばっている」）：本人から百五十m の内の両軍の備は、本人の前でなく布陣図の持ち場で本物に替える（一つの備は二十二人まで・上限の数は同じ）。?wakespread=0 で前
  wakeSpread: { r: 150, per: 22 },
  humQ: { max: 52 },   // 12/07 kaito「ウェブでもちょっと重い」：骨の入った人は 52 人まで（70→52。近い者から）   // 12/06 kaito「近づいたら本物になる」：遠い備は描いた兵、60m に入れば本物へ替える（battle_army_kit.js）
  world: {
    // 12/08 kaito（杭瀬川と同じ間・映画『関ヶ原』の騎馬の突撃の手本）：兵の部品は world を読む。本人の六m 内の味方は 1.4m・斬り合いの輪 1.2m・隊は徒歩 2.2m・騎馬 5m に開く。?gap1208=0・?openorder=0 で前
    ...(!/[?&]gap1208=0\b/.test(globalThis.location?.search || '') ? { allyPersonalSpace: 1.4, meleeBodySpace: 1.2, openOrder: { foot: 2.2, cav: 5 } } : {}),
    chargeDust: true,   // 11/21 K467 k365-cloud-33：寄せる大勢の後ろに泥しぶきの霞（ぬかるみ・world_haze chargeCloud）
    autumn: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：旧暦九月＝太陽暦十月。枯れ色の草と色づく木
    noboriBand: 2, blockForm: true,   // 11/14 K292 クラウドせ 14:10：司令塔「塊ごとに同じ幟を10本以上・備を厚い四角に」で四人に一人→二人に一人・blockForm（units_group.js layout）。元：K292 クラウドさ：無名の足軽・鉄砲の四人に一人を高さのそろった幟に（関ヶ原も天王寺と同じ旗の帯・図鑑の絵）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1600,
    time: 'day',
    mood: 'morning',     // 朝霧の中で始まった戦
    // 12/05 クラウド k06 持ち主（kaito の録り 20261205 sekigahara_honjin_tiles2 左＝④）：霧の中の光の筋の板が、近い松の所から斜めに白い大きな板として画面の手前をふさいだ。この戦は光の筋を立てない（山中と同じ）
    noShafts: true,
    // 11/19 K365 クラウド34（司令塔「長い戦の光の移り」）：辰の刻（朝八時）の開戦から未の刻（昼二時）の島津の退き口まで、戦はおよそ二十八分。
    //   日は東南東の低い所から南を回って南西へ（地図は北が -z・西が -x。共通の回りは北へ回る向きだった）、高さは十四度から三十五度ほどへ。
    //   毎コマ少しずつ（一秒に〇・〇五度）動かすので影はちらつかない。?sekisun=old で前
    ...(/[?&]sekisun=old/.test(globalThis.location?.search || '') ? {} : { sunDriftSign: -1, sunDriftRate: 0.0009, sunRiseRate: 0.03 }),
    // 11/14 K292 クラウドせ：霧が晴れた後（四十秒〜）も場面の霧の端が兵を描く遠さ（八十m）に縛られ、中景の旗の林が乳白に洗われていた。
    //   霧だけを空気の見通しへ離す（天王寺と同じ）。朝霧の晴れ（fog）・兵を描く遠さ・数は変えない
    clearAir: true, fogFar: 170,
    // 11/17 クラウド kaito2（cloud-07 の照らし直し「200秒の写真で大軍に見えない」）：霧が晴れた後も霞の端が百四十〜百七十m で、60m 先の宇喜多の兵と幟が乳白に洗われていた。
    //   霞の端の下限を 280m に（world_update.js clearAirFar。兵を描く遠さ・数は変えない＝重さは同じ）
    clearAirFar: 280,
    muddy: 0.4,          // 前の夜の雨で足もとがぬかるむ
    // 12/10 クラウドせ（renraku 12/09 kaito「雨上がりのぬかるみ。足が重くなり、泥がはねる」）：野の足を一段重く（徒 0.93→0.82・馬 0.90→0.79）、
    //   駆ける騎馬の蹄と近くを駆ける徒の足もとから暗い泥の粒が跳ねる（設楽原の hoofMud と同じ使い回しの粒）。?k1210mud=0 で前
    ...(/[?&]k1210mud=0/.test(globalThis.location?.search || '') ? {} : { mudHeavy: 0.88, contactMudParticles: true, hoofMud: true, footMud: true }),
    groundHalf: Math.round(650 * WIDE),     // 11/6 BU：振り返っても本陣と諸隊が見える広さ（地面の頂点数は増やさない）
    moveLim: Math.round(620 * WIDE),
    // 12/19 10:20 クラウド k06 持ち主（act bot 0742〜0803：⑩の始めに石田の新手が戦場の外 (-1012,238) に立ち端 992 へ二十m 飛んだ★★11回）：
    //   foe() は見えない所 q（hiddenSpot）に組み、持ち場 at を anchor に持つので、共通の spawn_hide が陣へ移すずれを anchor から測り「陣＋(q−at)」の端の外へ置いていた
    //   →伏見・道明寺・鴫野と同じ共通の口 f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
    f11Edge: true,
    // 北西の伊吹の広い肩と南東の南宮山。円錐の峰を繰り返さない。
    mountainProfile(a, layer) {
      const lobe = (dir, width) => Math.exp(-(1 - Math.cos(a - dir)) / width);
      return 10 + layer * 5 + (36 + layer * 25) * lobe(-2.65, 0.22)
        + (18 + layer * 9) * lobe(1.05, 0.32) + 3 * Math.sin(a * 9 + layer);
    },
    mountainStreak: 0.2,
    height,
    // 11/17 クラウド kaito2（cloud-19 の川の見直し）：幅4m・深さ1m では升目（groundHalf 650）に掘りが埋もれ、川筋のほぼ全部で水が 0〜0.3m しか無く、開戦の持ち場から川が見えなかった。升目が9m なので、岸を升目一つ外に取る幅9m・深さ2.5m に
    streams: [{ pts: FUJI_RIVER, w: 9, depth: 2.5 }],
    paths: [NAKASENDO, HOKKOKU, ISE],
    tint(x, z, h, c) {
      // 盆地の田は刈り入れ前の湿った土、山すそは濃い草、高い所は林の暗い緑
      if (h < 4) c.setRGB(c.r * 0.9 + 0.03, c.g * 0.9 + 0.025, c.b * 0.82);
      else if (h > 14) c.setRGB(c.r * 0.82, c.g * 0.92, c.b * 0.8);
      const q = 0.5 + 0.5 * Math.sin(x * 0.028 + 1.3) * Math.cos(z * 0.024);
      c.multiplyScalar(0.86 + q * 0.2);
    },
    fieldStage: 'ripe',
    paddy(x, z) {
      if (x < -320 || x > 300 || z < -150 || z > 270) return 0;
      if (Math.abs(z - 25) < 8) return 0;
      if ((Math.floor(x / 14) + Math.floor(z / 12)) % 3 === 1) return 0;
      const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.7;
    },
    clear: (x, z) => x > -360 && x < 360 && z > -230 && z < 290,
    trees: 900,
    tufts: 3600,
    treeDensity: (x, z) => (x > -360 && x < 360 && z > -230 && z < 290 ? 0 : height(x, z) > (YAMA1210 && dem ? 46.6 : 14) ? 1.2 : 0.35),   // k1210yama：木の茂る所は前と同じ実の標高（約237m より上）のまま
    groves: [{ x: MATSUO.x, z: MATSUO.z + 20, r: 60, n: 70, kind: 'sugi' }, { x: SASAO.x - 26, z: SASAO.z - 18, r: 26, n: 26 }, { x: UKITA_H.x - 20, z: UKITA_H.z, r: 30, n: 30 },
      { x: OTANI.x - 20, z: OTANI.z, r: 26, n: 24 }, { x: SHIMAZU.x + 18, z: SHIMAZU.z + 6, r: 24, n: 30, kind: 'sugi' }],
    fleeOut: (x, z, team) => (team === 1 ? x < -560 || z < -560 : x > 560),
  },

  missionPin(rt) {
    const F = rt.flags, q = F.pin || (F.pin = { x: 0, z: 0, r: 6, hide: 6 });
    if (!rt.player.u.alive || F.ending) return null;
    const s = F.step || 1, P = rt.player.u.pos, UF5 = s === 5 || K1214PIN && s === 4 ? ukFront(rt) : UKITA_F;
    // 討てない大将を追わず、今の段で押し合う相手の手前へ案内する（遠い残兵は追わせない）
    // 12/12 15:30 UTC クラウド k06 持ち主（描かずの位置の記録：C5 で数騎の撃つ所を NK＝四十m 手前へ移した後も、①②の印と数騎の追い付き（iiFol）は前の NUKE のままで、
    //   本人と騎馬は NK の五十m 手前で止まり、口火は 226秒に着いてから 298秒まで待ちの救いで切れた）：①②の印を NK に揃える（?k1212nk=0 で前）
    let T = s === 1 || s === 2 ? (K1212NK ? NK : NUKE) : s === 3 ? (K825 ? (F.fukuGone ? (!alive(F.fuku) || rt.t - F.fukuGone > 90 ? UKITA_F : F.fuku.center(F._fkP || (F._fkP = {}))) : RET825) : BACK) : (s === 4 || s === 5) && near(P, UKITA_F, 50) && F.s9alt && rt.t < F.s9alt.until && F.s9alt.u.alive && !F.s9alt.u.fleeing && near(F.s9alt.u.pos, UKITA_F, 50) ? F.s9alt.u.pos : s === 4 ? (near(P, UF5, 50) ? ((G4) => front(P, UF5, 45, F.akashi, F.akaGun, F.ukita2, G4[G4.length - 1], G4[G4.length - 2]))(F.qs4?.groups || []) : UF5)
      : s === 5 ? (near(P, UF5, 50) && F.s9alt && rt.t < F.s9alt.until && F.s9alt.u.alive && !F.s9alt.u.fleeing && near(F.s9alt.u.pos, UF5, 50) ? F.s9alt.u.pos : near(P, UF5, 50) ? front(P, UF5, 45, F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4) : UF5)
      : s === 6 ? (NEW15 ? SAKON_FRONT : RLINE)
      // 11/18 16:50 クラウド k06 持ち主：⑦で陣から打って出た平塚・戸田の新手（qs7）を印が数えず、本人は空の陣前に立ったまま討ち取り5（act bot 1621）。新しい二手も印の相手に入れる
      : s === 7 ? (near(P, RLINE, 34) ? ((G7) => front(P, RLINE, 30, F.otani, F.otaW1, F.otaW2, G7[G7.length - 1], G7[G7.length - 2]))(F.qs7?.groups || []) : RLINE)
      // 11/18 16:20 クラウド k06 持ち主：⑧で陣前の三十歩内に大谷方が残らず、印が空の陣前に立ち本人が百九十秒討ち取り0（act bot 1607：675〜820秒 速0）。九十歩まで大谷方を探して押し崩しへ導く
      // 12/05 08:20 クラウド k06 持ち主（_k06_s8g：⑧の頃には大谷方の三つの隊はほぼ尽き、印は空の陣前に147秒）→⑧の新手（qs8）も印の相手に入れる
      : s === 8 ? (near(P, RLINE, 70) ? ((G8) => ((q8) => q8 === RLINE ? front(P, RLINE, 65, F.otani, F.otaW1, F.otaW2, G8[G8.length - 1], G8[G8.length - 2]) : q8)(front(P, RLINE, 30, F.otani, F.otaW1, F.otaW2, G8[G8.length - 1], G8[G8.length - 2])))(F.qs8?.groups || []) : RLINE)
      // 麓の六十歩内で戦った時間を数えるため、印も五十歩内に留める。
      : s === 9 ? (F.s9alt && rt.t < F.s9alt.until && F.s9alt.u.alive && !F.s9alt.u.fleeing && near(F.s9alt.u.pos, CENTER9, 50) ? F.s9alt.u.pos : near(P, CENTER9, 60) ? front9(P, F) : CENTER9)
      // 柵内の鉄砲衆を行き先にすると、柵沿いを追い続けて押し合いの持ち場から外れる。
      // 11/22 05:20 クラウド k06 持ち主（act bot 0443-2：⑩の終わり 180秒、柵の口の印へ二十六m より近づけず）：描かずの足跡で、打って出た石田の新手と斬り結ぶ本人が柵の口から百二十m 東へ押し戻され、
      //   印は遠い柵の口に立ったままだった。柵の口から四十m より離れ、新手が本人の三十m 内にいる間は、一番近い新手へ印を立てる（新手と斬り合う時は押し合いに数える）
      // 12/12 14:30 UTC クラウド k06 持ち主（描かずの位置の記録 三本のうち二本：⑪の印を三成の本陣へ真っすぐ立てると、本人は柵の口の三十m 南の柵の外 (-577,-308) で五百秒止まった）：柵の外にいる間は先に柵の口へ導く（?k1212tm=0 で前）
      : s === 10 && NEW15 && F.westDown && !F.sakonDown && K1212TM && P.x > FENCE_X + 0.5 && Math.abs(P.z - GAP.z) > GAP_HALF - 1 ? { x: FENCE_X + 5, z: GAP.z }
      // 12/19 05:45 UTC クラウド k06 持ち主（act bot 携帯 0509・0520 の POSLOG：三成の旗本は柵の内の (-668,-321)。本人が柵の口の東 (-570,-278) に着くと、印は旗本へ真っすぐ立ち、
      //   その線は口の南の脇（z −279 より南）で柵に当たって進めず、印が口と旗本の間を行き来して四百〜六百秒立ち尽くし、十分の救いで進んだ）：
      //   柵の東にいる間は、印を口の十m 内（柵の内）へ立てて先に口を抜けさせ、抜けてから旗本へ（?k1219gp=0 で前）
      : s === 10 && NEW15 && F.westDown && !F.sakonDown && K1219GP && P.x > FENCE_X - 4 ? { x: FENCE_X - 10, z: GAP.z }
      : s === 10 && NEW15 && F.westDown && !F.sakonDown ? (alive(F.mitsu) ? F.mitsu.center() : SASAO)
      : s === 12 && NEW15 ? { x: IEYASU1.x + 8, z: IEYASU1.z - 8 }
      : s === 10 ? (!near(P, SAKON_FRONT, 55) || near(P, SAKON_FRONT, 40) ? SAKON_FRONT : ((q10) => q10 === P ? SAKON_FRONT : q10)(front(P, P, 30, ...(F.qs10?.groups || []).slice(-5)))) : s === 12 ? (F.sute2 ? SUTE2 : SUTE1) : s === 11 ? this.shimaPin(rt, P) : HOLD5;
    // 12/05 14:55 クラウド k06 持ち主（act bot 1440 二本とも⑧ 630〜777秒 討ち取り0・描かずの足跡 _k06_e80 900 625：本人は線 (-270,148) に百二十秒立ち、
    //   八十m 内の敵0。⑧の新手は見えない百三十〜百六十m に出て歩くが、七十m 余りで間の味方に削られて逃げ、また遠くに次が出た）
    //   →⑧で線の六十五m 内に大谷方がいない間は、寄って来る新手（qs8 の後ろ三つ）の一番近い兵へ印を出し、本人が迎えに出て途中で斬り合う（線から七十m まで・数と強さは同じ）
    if (s === 8 && T === RLINE && near(P, RLINE, 70)) {
      const G8 = F.qs8?.groups || [], t8 = front(P, RLINE, 170, G8[G8.length - 1], G8[G8.length - 2], G8[G8.length - 3]);
      if (t8 !== RLINE) { const d8 = dist(RLINE, t8), k8 = Math.min(1, 70 / Math.max(1, d8)); T = { x: RLINE.x + (t8.x - RLINE.x) * k8, z: RLINE.z + (t8.z - RLINE.z) * k8 }; }
    }
    // 12/19 05:30 UTC クラウド k06 持ち主（act bot 携帯 0509 の POSLOG：本人は 190秒に両陣の間の印へ着いたが、数騎は百三十m 後ろを歩き、口火の 239秒まで五十秒なにも起きなかった★★）：
    //   ①「忠吉・直政公と前に出よう」の間、数騎が両陣の間から三十m より遠い時は、印を数騎の十m 先に立て、本人は数騎と並んで出る（口火の時刻と数は同じ・?k1219ip=0 で前）
    if (s === 1 && K1219IP && K825 && alive(F.ii) && T === NK) {
      const c = F.ii.center(F._iiC || (F._iiC = {})), dc = Math.hypot(NK.x - c.x, NK.z - c.z);
      if (dc > 30) { const k = K1223II ? 16 : 10; T = { x: c.x + (NK.x - c.x) / dc * k, z: c.z + (NK.z - c.z) / dc * k }; }   // 12/23 k1223ii：本人は数騎の九m 前を全力で駆けられるよう印は十六m 先
    }
    q.x = T.x; q.z = T.z; q.label = PLACE[s - 1];
    // 11/18 21:00 クラウド k06 持ち主：⑪で島津を追って陣場野の本陣の北 (-87,-106) へ出た本人が、⑫の印（南の捨て奸）へ真っすぐ歩くと
    //   家康の床几と旗本の輪に当たって進めなかった（act bot 1527秒 ★★）。本陣の北にいる間は、印を本陣の東の脇へ一度立てて回らせる
    //   印のある側（⑫＝東・⑪の受け所＝西）の脇を通す
    if ((s === 11 || s === 12) && F.jinba && T.z > IEYASU1.z + 10 && near(P, IEYASU1, 26) && P.z < IEYASU1.z + 4) {
      const sd = T.x >= IEYASU1.x ? 1 : -1;
      // 11/18 21:55 クラウド k06 持ち主：本人が陣場野の幕（中心 IEYASU1.z−2・幅16・奥12）の内にいると、東の脇の印へ歩いて幕の東の壁 x−77 に当たり
      //   九百秒立ち尽くした（act bot 2122 ⑫ 時切れ・描かずに (−80,−100) へ置いて再現）。幕の内にいる間は南の口（幅6）の外へ印を立てて出す
      const cz = IEYASU1.z - 2;
      if (Math.abs(P.x - IEYASU1.x) < 9 && Math.abs(P.z - cz) < 7) { q.x = IEYASU1.x; q.z = cz + 10; }
      else if ((P.x - IEYASU1.x) * sd < 9) { q.x = IEYASU1.x + 18 * sd; q.z = IEYASU1.z + 2; }
    }
    // 11/18 クラウド k06 持ち主：⑦⑧で印が大谷勢の一番近い兵の足元に立ち、藤堂・京極の列の向こうで百八十秒16m より近づけなかった（act bot 580秒）。
    //   印は敵の兵の六歩手前（本人の側）に立てる。押し合いの列の前に立てば着いた事になる
    if ((s === 7 || s === 8) && T !== RLINE) { const d = Math.hypot(P.x - T.x, P.z - T.z); if (d > 6) { q.x = T.x + (P.x - T.x) * 6 / d; q.z = T.z + (P.z - T.z) * 6 / d; } }
    return q;
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    // 11/18 クラウド kaito2 K365：段替わりの中央の青い札（右上の任務と同じ字）と中央の声が上の端で行き先の札と重なっていた（act bot 874×402・50回）。
    //   青い札は出さず、中央の声の間は行き先の字の札を薄くする（天王寺・岡山と同じ扱い）
    yield 1; if (typeof document !== 'undefined' && !document.getElementById('k06-cc-style')) {
      const st = document.createElement('style'); st.id = 'k06-cc-style';
      st.textContent = `html:root body #hud:has(#h-prog[data-battle="k06_sekigahara"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="k06_sekigahara"]):has(#center-call .cc:not(.blue)) #goal-sign .gs-tag { opacity:0 !important; }`;
      yield 1; document.head.appendChild(st);
    }
    // 11/19 クラウド k06 持ち主：act bot 1689秒・討ち取り95で受けた傷が 鉄砲40・足軽20・侍0・武将0（ひとこと「簡単すぎる・もっと強い奴と」）。
    //   侍・武将の刃は受け流しと構えで止まっていた。腕の立つ者は同じ手を続けて食わない：同じ侍・武将の刃を受け流した後の六秒は、
    //   その者の次の刃は受け流せず構えで受ける（気力が減り浅い傷・構えが崩れればそのまま入る）。敵の数・強さ・一太刀の重さは変えない。
    { const P = rt.player, td = P.takeDamage, S = rt._k06Cut = { n: 0, parry: 0, block: 0, hit: 0, zero: 0, dmg: 0 };
      P.takeDamage = function (a, s) {
        if (!s || s.isStruct || (s.type !== 'samurai' && s.type !== 'busho') || this.u.hitKind === 'gun' || this.u.hitKind === 'arrow') return td.call(this, a, s);
        const p0 = rt.stats.parries || 0, b0 = rt.stats.blocks || 0, g0 = this.guardT, noParry = (s._k06ParT || 0) > rt.t && this.guard;
        if (noParry) this.guardT = Math.max(g0 || 0, 9);
        const d = td.call(this, a, s);
        if (noParry && this.guardT === 9) this.guardT = g0;
        S.n++; S.dmg += d || 0; if (s.type === 'samurai') S.sam = (S.sam || 0) + 1;
        if ((rt.stats.parries || 0) > p0) { S.parry++; s._k06ParT = rt.t + 6; } else if ((rt.stats.blocks || 0) > b0) S.block++; else if (d > 0) S.hit++; else S.zero++;
        return d;
      };
    }
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    // 11/11 見回り：段が変わる時の中央の青い札は右上の任務と同じ字で、任務の札と合わせて画面の47%を食っていた。
    // 青い札は出さず、残る中央の知らせは任務の札の左の細い帯（上の方）に置く（天王寺岡山・本能寺と同じ）。この戦だけに効かせる。
    yield 1; if (typeof document !== 'undefined' && !document.getElementById('k06-cc-style')) {
      const st = document.createElement('style'); st.id = 'k06-cc-style';
      st.textContent = `
html:root body #hud:has(#h-prog[data-battle="k06_sekigahara"]) #center-call { left:30vw; right:auto; top:calc(48px + env(safe-area-inset-top,0px)); width:32vw; }
html:root body #hud:has(#h-prog[data-battle="k06_sekigahara"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="k06_sekigahara"]) #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }`;
      yield 1; document.head.appendChild(st);
    }
    const F = rt.flags, W = rt.world;
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false;
    // 本陣の幕と旗。幕の中には必ず大将と旗本が座る（AV18）。家康の陣場野の幕は本陣が移ってから張る
    // 11/5：金扇の大馬印は家康だけ（三成・秀家の陣に同じ金扇を立てない）。家康の馬印は本陣が陣場野へ進む時に共に動く（umaFollow）
    const { seatI, seatM, seatU, seatO } = yield* SEKI_FIELD.camps(rt);   // K651：本陣の幕・柵・幟は SEKI_FIELD に（島津編 s08 も同じ関数で建てる）
    // 11/20 クラウド35（K474「進んだ先で敵が陣を敷いているのが見える」）：西軍で幕を張っていたのは石田・宇喜多・大谷だけで、
    //   小西（北天満山）・島津（小池村）・小早川（松尾山）は幟と兵だけだった。各陣の後ろに家紋の幕と篝火、三成の本陣の後ろに陣小屋（見た目だけ・当たり無し）。
    //   手本：『関ヶ原合戦図屏風』（大阪歴史博物館蔵）の西軍の各陣の幕
    yield 1; SEKI_FIELD.jin(rt);
    // 笹尾山の麓の柵（石田の陣の前の柵。口を一つ空け、左近の兵がそこを守る）。柵は抜けられない（越えるのは口から）
    yield 1; F.fence = yield* kCall(SEKI_FIELD, 'fence', rt);
    yield 1; yield* jinSaku.installK(rt, SEKI_AT);   // 12/10 クラウドせ：西軍の陣に馬防柵と竹束（renraku 12/09 kaito「陣には柵」・?k06saku=0 で前）
    yield 1; SEKI_FIELD.flags(rt);
    // ---- 兵：戦う所の兵は本物。各家の陣跡に、その家の旗と具足で置く ----
    // 東軍：井伊・松平（主人公が付く。鉄砲衆を引き連れる）・福島・家康の本陣（桃配山）・本多・藤堂と京極・加藤と田中
    // 11/9 重さ：始まりの本物の兵が 296 で枠（250）を大きく越えたので、名の無い兵を少し減らした（厚みは遠くの大軍で見せる）
    // 11/20 k365-cloud-42（kaito_now ③「主人公が一人にならない」）：井伊の手と鉄砲衆は本人の後ろでなく、本人の行く先（宇喜多の先手前）側の十余歩前の左右に構える
    //   （本人の後ろの陣では、駆け出す本人の背のカメラに一人も映らなかった。福島の後ろ・南という布陣図の場所の内）
    yield 1; const toN = Math.hypot(NUKE.x - START.x, NUKE.z - START.z) || 1, dN = { x: (NUKE.x - START.x) / toN, z: (NUKE.z - START.z) / toN };
    const iiAt = (fwd, lat) => ({ x: START.x + dN.x * fwd - dN.z * lat, z: START.z + dN.z * fwd + dN.x * lat });
    const momoAt = (fwd, lat) => ({ x: SPAWN.x + dN.x * fwd - dN.z * lat, z: SPAWN.z + dN.z * fwd + dN.x * lat });   // 桃配山の裾（数騎の出る所）
    // 12/08 メイン（写真 kaisen_mae：①「井伊の鉄砲衆の脇で待つ」のに本人が野原に一人。本人は進軍の道の始め＝START の四十m 東に立つ）：
    //   陣に残る井伊の鉄砲衆と槍の手は、本人の始めの立ち所の左右に整列させる（数・強さは同じ。④で福島に続いて出るのも同じ）
    const SP0 = rt.player?.u?.pos ? { x: rt.player.u.pos.x, z: rt.player.u.pos.z } : START;
    // 12/12 13 UTC クラウド k06 持ち主（act bot 1242：開戦0秒に「井伊の槍の手」が井伊の陣 (-279,166) から桃配山の本人の脇 (199,215) へ一息で飛ぶ ★★ 8回）：
    //   MOMO の時は、0.2秒に移す先（本人の立ち所＝SPAWN から両陣の間へ向いた左右）に初めから立てる（移しは残すが動きはほぼ0。?k1212ij=0 で前）
    yield 1; const mH = Math.atan2(NUKE.x - SPAWN.x, NUKE.z - SPAWN.z), mfx = Math.sin(mH), mfz = Math.cos(mH);
    const momoP = (lat) => ({ x: SPAWN.x + mfx * 3 - mfz * lat, z: SPAWN.z + mfz * 3 + mfx * lat });
    const iiAtP = MOMO && K1212IJ ? (fwd, lat) => momoP(lat > 0 ? 7 : -8) : MOMO ? iiAt : FOG_HOLD && K825 ? (fwd, lat) => ({ x: SP0.x + dN.x * fwd - dN.z * lat, z: SP0.z + dN.z * fwd + dN.x * lat }) : iiAt;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.ii = yield* ally.k(rt, '井伊直政の手', MOMO ? momoAt(6, -6) : iiAt(16, -8), [
      // 島津を追う前に共通の手傷で退場させない。直政の負傷は退き口の台本で解く。
      { type: 'busho', n: 1, o: { name: '井伊直政', invuln: true, mustLive: true, onWound: keepCommander, horse: true } }, { type: 'busho', n: 1, o: { name: '松平忠吉', invuln: true, mustLive: true, onWound: keepCommander, horse: true, flag: 'tokugawa', armor: TK } },
      ...(K825 ? [{ type: 'cavalry', n: MOMO ? 6 : 4 }, { type: 'gun', n: MOMO ? 6 : 4 }] : SEKI_ARMY.ii())], II, { fullStrength: true, formation: K825 ? 'line' : 'yari', ...(K825 ? { width: 10 } : {}) });
    // C1（12/12）：数騎は直政・忠吉と騎馬6・鉄砲6だけ。共通の供回り（lord_retinue.js）が二将へ侍を足し続け、二百秒で数騎が四十八人に膨れていた（描かずの数え）。足さない
    //   大軍の本物の足し（av_host.js の escorts）も数騎に九十人を足していた。数騎はその外に置く
    yield 1; if (K1212C && K825 && F.ii) F.ii._av = 'done';
    yield 1; if (K1216F && F.ii) F.ii.defMult = Math.max(F.ii.defMult || 1, 4);
    if (K1212C && K825 && F.ii) for (const u of F.ii.units) { yield 1; if (u.type === 'busho') u.noRetinue = true; else if (u.type !== 'cavalry' && u.type !== 'gun' && u.alive) rt.army.despawn(u); }
    // K825：数騎（直政・忠吉・騎馬四・徒の鉄砲四）の外の井伊の槍の手（侍八・足軽九）は陣に残す。④で数騎の組へ戻す
    yield 1; if (K825) F.iiFoot = yield* ally.k(rt, '井伊の槍の手', iiAtP(3, -9), [{ type: 'samurai', n: 8 }, { type: 'ashigaru', n: MOMO ? 7 : 9 }], II, { fullStrength: true, formation: 'yari', order: 'hold', aggro: 8, seekRange: 10 });
    yield 1; F.iiGun = yield* ally.k(rt, '井伊の鉄砲衆', iiAtP(3, 7), K825 ? [{ type: 'gun', n: MOMO ? 8 : 10 }] : SEKI_ARMY.iiGun(), II, { fullStrength: true, width: 16, aggro: 10, seekRange: 12, ...(K825 ? { order: 'hold' } : {}) });
    // 12/05 iMac K749（始めの十五〜三十秒が霧の野だけ）：井伊の行く先の霧の奥（本人の前 八十〜百m・福島の陣から五十m 離した北の脇）に、宇喜多の物見の小勢を二つ、
    //   大きな旗を一本ずつ立てて始めから立たせる（霧の見通し九十五m の端に灰の影と旗が浮かぶ）。①で本人が四十五m に寄るか①の十四秒で、二つとも本人へ斬りかかる（下の fogRaid）
    // 12/14 kaito「なんで完全に陣ができる前に敵がいるの。一切排除して」：霧の奥の物見の影（本人の道の二十m に立つ六人）は置かない。口火の前は、敵は自分の陣の中だけ。?k1214kage=0 で前
    yield 1; F.kage = !K1214KAGE ? [] : [[80, 36], [100, 26]].map(([f, l]) => foe(rt, '宇喜多の物見', iiAt(f, l), [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 1, o: { flagScale: 2.1 } }, { type: 'ashigaru', n: 5 }], UKITA,
      { order: 'hold', stay: true, morale: 70, aggro: 8, seekRange: 10, width: 7 })).filter(Boolean);
    for (const g of F.kage) { yield 1; g._noShed = true; g._rfNoSleep = true; for (const u of g.units) u.keepReal = true; }   // 遠い組の間引き（shedFar・real_focus）で影の兵と旗を外さない
    yield 1; F.fuku = yield* ally.k(rt, '福島正則の隊', FUKU, [
      { type: 'busho', n: 1, o: { name: '福島正則', invuln: true, horse: true } }, { type: 'samurai', n: 1, o: { name: '可児才蔵', invuln: true, horse: false } },
      { type: 'samurai', n: 7 }, { type: 'gun', n: 8 }, { type: 'ashigaru', n: 16 }], FUKUSHIMA, { fullStrength: true, order: 'hold', formation: 'yari', width: 20, facing: -Math.PI / 2 });
    yield 1; F.ieyasu = yield* ally.k(rt, '徳川家康の本陣', seatI, [
      { type: 'busho', n: 1, o: { name: '徳川家康', invuln: true, horse: false } }, { type: 'samurai', n: 8 }, { type: 'gun', n: 3 }], TOKU, { fullStrength: true, order: 'hold', aggro: 6, seekRange: 10, facing: -Math.PI / 2 - 0.4, width: 8, spacing: 3.2 });   // 旗本の侍に囲まれ床几に座る（11/18 ト四：円陣の半径は spacing で決まる＝広げて床几の一点に重ならせない）（O・AR3）
    yield 1; F.ieyasuU = SEAT(F.ieyasu, '徳川家康', rt);
    if (F.ieyasuU) F.uma = umaFollow(W, rt.scene, F.ieyasuU, 'ogi');
    // 本陣が陣場野へ進んだ後も、桃配山の幕には留守の旗本が残る（人のいない幕を作らない）
    yield 1; F.rusu = yield* ally.k(rt, '桃配山の留守', { x: IEYASU0.x + 4, z: IEYASU0.z + 2 }, [{ type: 'samurai', n: 3 }], TOKU, { order: 'hold', aggro: 4, seekRange: 6, width: 6 });
    // 振り返れば見える後ろの諸隊（中ほどの二の備え）：金森長近、加藤嘉明。旗を立てて槍衾で構え、③の後に前へ出る
    yield 1; F.kanamori = yield* ally.k(rt, '金森長近の隊', A(-236, -26), [{ type: 'busho', n: 1, o: { name: '金森長近', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 8 }], { flag: 'kanamori', armor: TK }, { order: 'hold', formation: 'yari', width: 14, aggro: 10 });
    yield 1; F.kato = yield* ally.k(rt, '加藤嘉明の隊', KATO_P, [{ type: 'busho', n: 1, o: { name: '加藤嘉明', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 8 }], KATO, { order: 'hold', formation: 'yari', width: 14, aggro: 10 });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.honda = yield* ally.k(rt, '本多忠勝の隊', HONDA, [{ type: 'busho', n: 1, o: { name: '本多忠勝', invuln: true, horse: true, flag: 'honda' } }, ...SEKI_ARMY.honda()], { flag: 'honda', armor: TK }, { order: 'hold', aggro: 8 });
    yield 1; F.todo = yield* ally.k(rt, '藤堂高虎・京極高知の隊', TODO_P, [{ type: 'busho', n: 1, o: { name: '藤堂高虎', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '京極高知', invuln: true, horse: true, flag: 'kyogoku' } },
      { type: 'gun', n: 2 }, { type: 'ashigaru', n: 5 }], TODO, { facing: Math.PI * 0.7, aggro: 20, seekRange: 30 });
    const n = RANKS[rt.G.rank]?.squad;
    if (n && !(K1212C && K825)) rt.makeSquad({ x: START.x + 2, z: START.z + 4 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(10, n) }]);
    // 12/08 kaito「自分たち数騎だけで前線に出て」：本人の組の徒は口火の後まで井伊の陣に整列して残る（③で本人のもとへ戻す＝stage3）
    yield 1; if (FOG_HOLD && K825) for (const g of rt.army.groups) if (g.isPlayerSquad) { g._k1208 = g.order; g.order = 'hold'; g.anchor = { x: START.x + 2, z: START.z + 4 }; }
    // 開戦の口火まで、戦の音（遠い斬り合い・陣太鼓・鬨）は立てない（battle.js の flags.hush）
    if (FOG_HOLD) F.hush = true;
    // 西軍：天満山の宇喜多（奥の本陣と明石の先手）・北天満山の小西・笹尾山の石田・山中の大谷と平塚・戸田・松尾山の小早川と麓の四家。島津は退き口まで出さない
    yield 1; F.hide = yield* foe.k(rt, '宇喜多秀家の本陣', seatU, [{ type: 'busho', n: 1, o: { name: '宇喜多秀家', invuln: true, horse: false } }, { type: 'samurai', n: 5 }], UKITA, { order: 'hold', aggro: 0, seekRange: 0, width: 5, noRout: true, facing: Math.PI / 2 });
    yield 1; SEAT(F.hide, '宇喜多秀家', rt);
    // 11/8 critic60（一2）：一万七千の総大将の守りに見えるよう、旗本を厚く
    yield 1; F.hideG = yield* foe.k(rt, '宇喜多の旗本', { x: UKITA_H.x + 16, z: UKITA_H.z + 2 }, [{ type: 'samurai', n: 12 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 5 }], UKITA, { order: 'hold', aggro: 10, seekRange: 14, width: 14, noRout: true, formation: 'yari' });   // 本陣の幕の前を固める
    // 11/19 cloud-10 act bot 313秒：討てない明石が三秒ごとに本人へ二割ずつ打ち込み二十五秒で倒れた→本人への一太刀は一割まで（playerHitCap）
    // 宇喜多の先手（明石全登）。霧の中、はじめから福島の前に槍衾を組んで構える。手傷の退場を止め、明石は先手と共に退く。
    yield 1; F.akashi = yield* foe.k(rt, '明石全登の隊', UKITA_F, [{ type: 'busho', n: 1, o: { name: '明石全登', horse: true, invuln: !K1212AK, mustLive: true, playerHitCap: 0.1, ...(K1212AK ? {} : { onWound: () => {} }) } }, { type: 'samurai', n: 6 }, { type: 'bow', n: 4 }, { type: 'ashigaru', n: 16 }], UKITA, { morale: 90, width: 34, noRout: true, order: 'hold', aggro: 10, seekRange: 14, formation: 'line' });   // 12/07 kaito「四角じゃなくビシッと整列」
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.akaGun = yield* foe.k(rt, '宇喜多の先手の鉄砲', { x: UKITA_F.x + 6, z: UKITA_F.z - 4 }, [{ type: 'gun', n: 6 }], UKITA, { order: 'hold', aggro: 16, seekRange: 20, width: 20, formation: 'line' });
    F.akashiU = F.akashi.leader;
    // 生存の指定だけでは通常の被害で討たれる。明石と同じく、西軍崩壊後の退却まで残す。
    yield 1; F.konishi = yield* foe.k(rt, '小西行長の隊', KONISHI, [{ type: 'busho', n: 1, o: { name: '小西行長', invuln: true, mustLive: true, onWound: keepCommander, horse: true } }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 6 }], KONI, { order: 'hold', aggro: 10, seekRange: 14, formation: 'yari' });
    // 小西は北天満山に留まる：宇喜多の先手が崩れると共通の加勢（army_relief）が小西を前へ押し出し、⑥で主人公の退き道（宇喜多先手前→藤堂・京極）を塞いで倒していた（11/10 クラウドか）
    yield 1; F.konishi.stay = true;
    yield 1; F.mitsu = yield* foe.k(rt, '石田三成の本陣', seatM, [{ type: 'busho', n: 1, o: { name: '石田三成', invuln: true, horse: false } }, { type: 'samurai', n: 4 }], ISHIDA, { order: 'hold', aggro: 0, seekRange: 0, width: 5, noRout: true, facing: Math.PI / 2 });
    F.mitsuU = SEAT(F.mitsu, '石田三成', rt);
    try { matsuoHata.setup(rt, MATSUO); } catch (e) { /* 旗の合図が建たなくても戦は続ける */ }
    if (K1212ISHI) try { rt.scene.add(ishidatami(rt.world, FUKU, 110)); } catch (e) { /* 石畳が敷けなくても戦は続ける */ }
    yield 1; ozutsu.setup(rt, { x: (SASAO.x + FENCE_X) / 2, z: SASAO.z + (GAP.z - SASAO.z) * 0.5 }, Math.PI / 2);   // 12/10 笹尾山の中腹に大筒三門（kaito 12/09「石田隊は大砲を放つ」）
    // 大谷吉継：病の吉継は四方輿に乗る（馬に乗らない）。藤川台の本陣で輿の床に座り、前で平塚為広・戸田勝成が藤堂・京極と押し合う
    F.koshi = shihoKoshi(W, seatO.x, seatO.z, 0); rt.scene.add(F.koshi);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.otaniH = yield* foe.k(rt, '大谷吉継の本陣', seatO, [{ type: 'busho', n: 1, o: { name: '大谷吉継', invuln: true, horse: false } }, { type: 'samurai', n: 4 }], OTANI_LK, { order: 'hold', aggro: 0, seekRange: 0, noRout: true, width: 5, facing: Math.PI * 0.3 });
    yield 1; F.otaniU = SEAT(F.otaniH, '大谷吉継', rt);
    // 二将の最期は寝返りの台本で扱う。共通の手傷による退場・討取りで、寝返り前の持ち場を省かない。
    // 斬られた時は持ち場に残ったまま馬上で仰け反る（空の onWound で傷が付かないように見えていた・11/11 クラウドわ）
    const reel = function () { this.hit = { kind: 'recoil', t: 0, dur: 0.6, from: 'front', side: 1, part: 'torso', res: 'gap', heavy: true, wkind: 'thrust' }; this.lastHit = this.hit; this.stagger = Math.max(this.stagger || 0, 0.5); };
    // 共通の帰陣判断と前進の下知を競合させない。持ち場での応戦は兵一人ずつの判断で続く。
    yield 1; F.otani = yield* foe.k(rt, '平塚為広・戸田勝成の隊', HIRA, [{ type: 'busho', n: 1, o: { name: '平塚為広', invuln: true, mustLive: true, onWound: reel, horse: true } }, { type: 'busho', n: 1, o: { name: '戸田勝成', invuln: true, mustLive: true, onWound: reel, horse: true } },
      { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], OTANI_LK, { order: 'hold', aggro: 12, seekRange: 16, noRout: true, facing: -Math.PI * 0.3, noAI: true, historicalOrders: true, stay: true });
    yield 1; for (const g of [F.todo, F.otani]) { g.dmgMult = 0.35; g.defMult = 1.4; }   // 藤堂・京極と平塚・戸田は朝から押し合う（寝返りまで決着しない）
    yield 1; F.kobaE = yield* foe.k(rt, '小早川秀秋の隊', MATSUO, [{ type: 'busho', n: 1, o: { name: '小早川秀秋', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '平岡頼勝', invuln: true, horse: true } }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 4 }], KOBA, { order: 'hold', aggro: 0, seekRange: 0, facing: -Math.PI * 0.8, noRout: true, formation: 'yari' });
    yield 1; F.wakiE = yield* foe.k(rt, '脇坂安治らの隊', WAKI_P, [{ type: 'busho', n: 1, o: { name: '脇坂安治', invuln: true, horse: true } }, ...['朽木元綱', '小川祐忠', '赤座直保'].map((name) => ({ type: 'busho', n: 1, o: { name, invuln: true, horse: true } })), { type: 'ashigaru', n: 5 }], WAKI, { order: 'hold', aggro: 0, seekRange: 0, facing: -Math.PI * 0.7, noRout: true, formation: 'yari' });
    // 12/07 要件定義書 v2 A-16・B-21（kaito「うん」U-14）：布陣図の竹中重門（黒田・加藤の後ろの岡山の方）・木下頼継（藤堂の正面・大谷の前の東の端）。各五人ほど
    yield 1; F.takenaka = yield* ally.k(rt, '竹中重門の隊', p(-70, -100), [{ type: 'busho', n: 1, o: { name: '竹中重門', invuln: true, horse: true } }, { type: 'ashigaru', n: 4 }], TOKU, { order: 'hold', aggro: 0, seekRange: 0 });
    F.kinoshita = yield* foe.k(rt, '木下頼継の隊', p(-130, 58), [{ type: 'busho', n: 1, o: { name: '木下頼継', invuln: true, horse: true } }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 3 }], OTANI_LK, { order: 'hold', aggro: 12, seekRange: 16, facing: Math.PI / 2 });
    yield 1; for (const g of [F.takenaka, F.kinoshita]) if (g) g.noFrontline = true;
    // 12/10 JPjoy（renraku 12/09 夜 kaito「石田の脇の豊臣家の兵」）：笹尾山の柵の内・石田の本陣の南の脇に、大坂から付けられた豊臣家の兵（黄母衣と桐の旗）。柵の内で構えて動かない。?k1210toyo=0 で前
    if (!/[?&]k1210toyo=0\b/.test(globalThis.location?.search || '')) {
      yield 1; F.toyoW = yield* foe.k(rt, '豊臣家の兵', p(-178, -60), [{ type: 'busho', n: 1, o: { name: '豊臣家の物頭', invuln: true } }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 3 }], { flag: 'sashi:toyotomi:#e8e2d2:#201f1c', armor: WS }, { order: 'hold', aggro: 8, seekRange: 10, facing: Math.PI / 2 });
      yield 1; if (F.toyoW) F.toyoW.noFrontline = true;
    }
    // 寝返りの下知までは陣に残す。討死を防ぐ指定だけでは共通の手傷で先に退場してしまう。
    yield 1; for (const g of [F.kobaE, F.wakiE]) for (const u of g.units) if (u.type === 'busho') {
      u.mustLive = true; u.onWound = keepCommander;
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const g of [F.kobaE, F.wakiE, F.hide, F.mitsu, F.otaniH]) g.noFrontline = true;
    jindate.install(rt, { UKITA_H, UKITA_F, KONISHI, SASAO, SAKON, KURODA, HOSOKAWA, KATO_P, IEYASU0, IEYASU1, HONDA, TODO_P, MATSUO, WAKI_P, OTANI, HIRA, FUKU, START, HOLD5, SHIMAZU });
    yield 1; if (!zenmen.ZEN1218) zensen.install(rt, { UKITA_F, FUKU, KONISHI, SAKON, HIRA, TODO_P, IEYASU0, SPAWN, START });   // 12/18：描いただけの前線・後詰めは出さない
    zenmen.install(rt, { nk: NK, enemyGroup, allyGroup, dress, rout, pc: PC_WIDE,
      looks: { HOSO, ISHIDA, KONI, UKITA, TOKU, OTANI: OTANI_LK, TANAKA: { flag: 'sashi:tanaka:#e8e2d2:#1d1b18', armor: TK }, TERA: { flag: 'sashi:terazawa:#e8e2d2:#1d1b18', armor: TK }, MATSU: { flag: 'tokugawa', armor: 0x8e1f16 }, KYO: { flag: 'kyogoku', armor: TK } } });
    // 12/14 kaito「本陣にほぼ誰もいないよ。史実だと3万くらい」：桃配山の本陣の幕の周りに、厭離穢土と葵の幟を輪に立て、馬廻の本物の兵を一組（近くは本物・遠くの三万は zensen の軽い作り）。?k1214momo=0 で前
    yield 1; if (MOMO1214) {
      for (let k = 0; k < 10; k++) { yield 1; const a = k / 10 * Math.PI * 2, r = 20 + (k % 2) * 6; rt.scene.add(nobori(W, IEYASU0.x + 4 + Math.sin(a) * r, IEYASU0.z + Math.cos(a) * r, k % 2 ? 'tokugawa' : 'onri')); }
      F.umamawari = yield* ally.k(rt, '徳川の馬廻', { x: IEYASU0.x - 14, z: IEYASU0.z + 4 }, [{ type: 'samurai', n: 6 }, { type: 'cavalry', n: 3 }, { type: 'gun', n: 4 }], TOKU, { order: 'hold', aggro: 6, seekRange: 10, width: 14, facing: -Math.PI / 2, formation: 'yari' });
      if (F.umamawari) F.umamawari.stay = true;
    }
    // 戦の前の会話（霧の中の対陣）
    yield 1; if (MOMO) rt.after(3, () => rt.say('徳川家康', '兵部、下野守を頼むぞ。物見と申して前へ出よ', 3.2));
    rt.after(0.5, () => rt.say('井伊直政', '霧が深い。先陣は福島殿と決まっておる。だが徳川の手で口火を切らねば、豊臣の家の戦で終わる', 5));
    rt.after(6, () => rt.say('松平忠吉', '物見と申して、福島の脇を抜け申そう。鉄砲衆も召し連れよ', 3.5));
    rt.after(10, () => rt.say(nm(rt), '豊臣の世を見届けた槍、今日は徳川の先にて振るい申す', 3.5));
    // 12/07 要件定義書 v2 M01（kaito「20秒にしよう」U-03）：霧の中の待ちを 13.5秒→20秒。待ちの終わりに隣の足軽の噂
    rt.after(14.5, () => rt.say('隣の足軽', '先陣は福島殿と決まったげな。……冷えるのう', 3));
    // 12/14 kaito「槍をかまえよってミッション意味わからないから消して」：霧の中の二十秒の待ち（会話だけ）には任務の札を出さない。①から出す
    yield 1; if (NEW15 && /[?&]k1214yari=0(&|$)/.test(location.search)) rt.obj('main', G15[0], 'main');
    rt.after(20, () => this.stage1(rt));
  },

  // ① 霧の中、福島隊の脇を抜けて宇喜多の先手の前へ（抜け駆け）。井伊の手と鉄砲衆が主人公と同じ道を進む
  stage1(rt) {
    const F = rt.flags;
    F.step = 1; F.s1t = rt.t;
    // 12/10 MOMO：桃配山から両陣の間までの道のり（小走り 4.4m/秒）の分だけ、口火の待ちの時計を遅らせる（着く前に口火を切らない）
    if (MOMO && !K492) F.s1t = rt.t + Math.max(0, (Math.hypot(SPAWN.x - START.x, SPAWN.z - START.z)) / 4.4);
    if (NEW15) rt.objDone('main');
    rt.obj('main', g15(0), 'main');
    if (F.ii?._fz) { const z = F.ii._fz; F.ii._fz = null; F.ii.anchor = z.anchor; F.ii.noEngage = z.noEngage; F.ii.noAI = z.noAI; F.ii.stay = z.stay; }   // 12/08：陣で待たせていた数騎を放す
    if (K1212C && K825 && alive(F.ii)) {
      // C2：数騎は一つの塊で進む（path は遅れた者を先頭が待つ）。騎馬も徒の鉄砲に足を合わせる。陣の鉄砲衆・槍の手は福島が出るまで陣を動かない
      const d = FIRE12;
      F.ii.order = 'path'; F.ii.path = [[d.x, d.z]]; F.ii.pathIdx = 0; F.ii.dest = null; F.ii.tailTol = 2;
      F.ii.onArrive = (q) => { if (!alive(q)) return; q.order = 'hold'; q.anchor = { ...d }; q.path = null; q.onArrive = null; };
      for (const g of [F.iiGun, F.iiFoot]) if (alive(g)) { g._c12stay = g.stay; g.stay = true; g.order = 'hold'; }
    } else
    goTo(F.ii, { x: NUKE.x + 6, z: NUKE.z - 8 });
    if (K825) {
      // 数騎だけが出る。宇喜多の先手と福島の隊は陣を組んだまま、間合いを空けて動かない（口火まで）
      rt.say('井伊直政', '槍の手と鉄砲衆は残れ。出るは数騎のみ。忠吉さま、いざ参られよ', 3.5);
      // 12/08：数騎は道中で霧の中の宇喜多の物見に斬りかからない（口火は鉄砲の撃ちかけだけ）
      if (FOG_HOLD && alive(F.ii)) F.ii.noEngage = true;
      for (const g of [F.akashi, F.akaGun, F.fuku]) if (alive(g)) { g._k825Aggro = [g.aggro, g.seekRange]; g.aggro = 0; g.seekRange = 0; }
      // 本人のそばに敵が八人を越えると味方の組を前へ押し出す共通の手（real_focus の frontPush）で、福島と陣に残る井伊の手が口火の前に出ないように
      for (const g of [F.fuku, F.ii, F.iiFoot, F.iiGun]) if (g) g._noPush = true;
    } else
    goTo(F.iiGun, { x: NUKE.x, z: NUKE.z + 2 });
    // 11/18 クラウド kaito2 K365：馬の本人が四十五秒で宇喜多の先手前へ着いても、井伊の手は歩きで遅れ、874×402 の写真で本人の40m 内の味方が12人・前が草原だけだった。
    //   抜け駆けの井伊の手は小走りで本人に付いて出る（着いた後は元の速さ）
for (const g of K825 ? [F.ii] : [F.ii, F.iiGun]) if (alive(g)) { const sp = g.speed; if (g === F.ii) F._iiSp0 = sp; g.speed = Math.max(sp || 0, 4.4); if (!(K1219RUN && g === F.ii)) rt.after(70, () => { if (alive(g) && g.speed === 4.4) g.speed = sp; }); }   // 12/19 k1219run：数騎の小走りは七十秒で切らず段2まで（本人の駆け足と揃える）
    if (K1223II && K825 && alive(F.ii)) { F.ii.tailTol = Math.max(F.ii.tailTol || 0, 12); kakareNow(F.ii); F._ii1223 = true; }   // 12/23 k1223ii：数騎は本人の足に合わせて駆ける（下の update で速さを決める）
    // 12/15 kaito「松平と井伊の進軍が遅い」（史実は福島より先に抜け駆けして宇喜多へ素早く撃ちかかった）：数騎の兵は徒の鉄砲の足（2.3m/秒）に合わせて
    //   隊の要が待ち、桃配山の裾から 672m に 287 秒かかった。段1の間だけ数騎の兵を駆け足（追い付きの走り 5.2m/秒・小谷と同じ u._catchRun）にし、隊列のまま要に付かせる（段2で戻す）。?k1215sp=0 で前
    if (K1215SP && alive(F.ii)) for (const u of F.ii.units) if (u.alive && !u.isPlayer) { if (u._run1215 === undefined) u._run1215 = u.run ?? null; { const v = (K0102IM ? 6.2 : 5.2) * II_X; u._catchRun = v; u.run = Math.max(u.run || 0, v); } }
    // 12/24 クラウド k06 持ち主（kaito 12/19「井伊と松平が遅い」・act bot 2219 の段の流れで①の歩きが 20→221秒＝二百秒討0）：描かずの足跡 _k06_iigap で数騎の要は毎秒 3.6m に貼り付いていた
    //   （共通の marchPace が「徒の混じる組は 3.6 より先へ要を出さない」）。兵は上の駆け足 5.2 が付いているので、①の間だけ要も 4.9 まで出す（段2で戻す・?k1224ir=0 で前）
    if (K1224IR && K1215SP && alive(F.ii)) F.ii.footRunCap = (K0102IM ? 5.8 : 4.9) * II_X;
    // 11/8 critic60（二3・一5）：咎めは時刻でなく、主人公と井伊の手が福島の隊の脇へ来た時に（先に駆け抜けても聞こえる所で）
    F.kaniWait = true;
  },
  // ② 井伊の鉄砲衆が宇喜多の先手へ撃ちかける（挑発）。主人公は鉄砲衆の脇で槍を立てて守る
  stage2(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.s2t = rt.t; F.vol = 0;
    if (F.ii && F.ii._sp1219 != null) { F.ii.speed = F._iiSp0 ?? F.ii._sp1219; F.ii._sp1219 = null; }   // 12/19 k1219rc：追い付きの駆け足を戻す
    else if (K1219RUN && F.ii && F._iiSp0 != null && F.ii.speed === 4.4) F.ii.speed = F._iiSp0;   // 12/19 k1219run：段1の小走りを戻す
    if (F.ii) F.ii.footRunCap = 0;   // 12/24 k1224ir：①の要の駆け足を戻す
    if (F._ii1223 && F.ii) { F._ii1223 = false; F.ii.tailTol = 2; F.ii.catchUp = false; for (const u of F.ii.units) u._sqCatch = false; if (F._iiSp0 != null) F.ii.speed = F._iiSp0; }   // 12/23 k1223ii：①の駆け足を戻す
    if (F.ii?.units) for (const u of F.ii.units) if (u._run1215 !== undefined) { u._catchRun = 0; if (u._run1215 != null) u.run = u._run1215; delete u._run1215; }
    rt.objDone('main');
    rt.award((t) => t.side.push('井伊・松平の抜け駆けに加わった'), '抜け駆けに加わった');
    rt.obj('main', g15(1), 'main');
    if (K825) { if (alive(F.ii)) { F.ii.order = 'hold'; F.ii.anchor = K1212C ? { ...FIRE12 } : { x: NUKE.x + 6, z: NUKE.z - 8 }; F.ii.path = null; F.ii.dest = null; F.ii.onArrive = null; F.ii.aggro = 0; F.ii.seekRange = 0; F.ii.noEngage = true; } rt.say('井伊直政', '火蓋を切れ。宇喜多の先手へ撃ちかけよ！', 3);
      // 12/08 kaito「それでも距離がある宇喜多勢に鉄砲を撃ちかける」：九十五m の撃ち合いは弾が届かない（音と煙と揺らぎだけ）。③で戻す
      if (FOG_HOLD && !K1212C) for (const g of [F.ii, F.akaGun]) if (alive(g) && g._dm1208 == null) { g._dm1208 = g.dmgMult ?? 1; g.dmgMult = 0; } }
    else {
    F.iiGun.order = 'attack'; F.iiGun.aggro = 50; F.iiGun.seekRange = 50; F.iiGun.anchor = { ...NUKE };
    rt.say('井伊直政', '鉄砲衆、前へ。宇喜多の先手へ撃ちかけよ！', 3);
    }
    // 鉄砲衆が六度撃ちかける（六秒半おき・約四十秒の撃ち合い）。撃つたびに先手が揺らぎ、宇喜多の鉄砲が撃ち返す
    //   11/13 クラウドさ K126：三度で十六秒の段は「三十秒ごとに次々終わる」の元。一つの段を濃く長く
    const shot = () => {
      if (F.step !== 2 || F.ending) return;
      F.vol++;
      // 11/18 cloud-31：音だけの一斉射だった（三十五秒に本物の発砲6）。音に合わせ、込め終えた鉄砲兵が揃って本当に撃つ（筒先の火・硝煙・弾）
      salvo(rt, K825 ? F.ii : F.iiGun, [F.akashi, F.akaGun], K1212C ? 6 : 5, K825 ? 100 : undefined);
      if (K1212C) sfx('volley', 1);   // C5：撃ち手の音を大きく
      if (F.vol === 1) { F.fireT = rt.t; F.hush = false; }   // 12/08：口火で霧が晴れ始め、戦の音が立つ
      // K825：口火の一発目で両陣の止まりを解く（宇喜多の鉄砲が撃ち返す。槍の先手は福島が寄るまで列で待つ＝akaWait）
      if (K825 && F.vol === 1) for (const g of [F.akaGun]) if (alive(g) && g._k825Aggro) { [g.aggro, g.seekRange] = g._k825Aggro; g._k825Aggro = null; }
      if (F.vol === 2 || F.vol === 4) rt.after(1.2, () => salvo(rt, F.akaGun, K825 ? [F.ii] : [F.iiGun, F.ii], 4, K825 ? 100 : undefined));
      rt.army.play('volley', { x: NUKE.x - 4, z: NUKE.z + 2 }, 1.6);
      if (alive(F.akashi)) F.akashi.morale = Math.max(40, F.akashi.morale - 6);
      if (F.vol === 1) { sfx('horagai', 1); rt.banner('関ヶ原の戦い　開戦'); rt.say('井伊直政', '放てっ！　徳川の戦の始まりじゃ！', 3); }
      if (F.vol === 2) { rt.army.play('volley', { x: UKITA_F.x + 6, z: UKITA_F.z - 4 }, 1.2); rt.say('明石全登', '抜け駆けの鉄砲か。撃ち返せ！', 3); }   // 先手の鉄砲は構えた所から撃ち返す（打って出ない）
      if (F.vol === 4) { rt.army.play('volley', { x: UKITA_F.x + 6, z: UKITA_F.z - 4 }, 1.2); rt.say('井伊直政', '怯むな。撃ち続けよ！', 2.6); }
      // 11/29 00:15 クラウド k06 持ち主（K582）：四度目と六度目の間の十三秒に声が無く、物見を討ち切った回は本人が行き先で六秒なにも起きなかった（act bot 0004-3 の101秒★★）
      if (F.vol === 5) { rt.army.play('volley', { x: UKITA_F.x + 6, z: UKITA_F.z - 4 }, 1.0); rt.say('宇喜多の兵', '先手の脇へ赤備えが寄せて来るぞ！', 2.6); }
      if (F.vol === 6) rt.say('明石全登', '井伊の赤備えか。槍を揃えよ、出るぞ！', 3);
      if (!NOFIGHT12 && (F.vol === 1 || F.vol === 3)) this.raid2(rt, F.vol === 1 ? 1 : 2);
      // 12/07 kaito「整列した宇喜多の先手を鉄砲で崩していく」：撃つたびに前の列の足軽が二、三人倒れ、列が揺らぐ
      if (NOFIGHT12) {
        let k = K825 && !K1212C ? 0 : 2 + (F.vol % 2);
        // C5：四十m で撃たれた先手の前の列（数騎に近い者から）が倒れる
        if (K1212C && alive(F.ii)) { const c = F.ii.center(), L = [];
          for (const g of [F.akaGun, F.akashi]) if (alive(g)) for (const u of g.units) if (u.alive && !u.gone && !u.invuln && !u.mustLive && u.type !== 'busho') L.push([Math.hypot(u.pos.x - c.x, u.pos.z - c.z), u]);
          L.sort((a, b) => a[0] - b[0]);
          for (const [, u] of L) { if (k <= 0) break; try { rt.army.damage ? rt.army.damage(u, 999, null) : (u.hp = 0); } catch (e) { u.hp = 0; } k--; }
        }   // 12/08：九十五m は届かない。撃たれて倒れる者は出さない（列が揺らぐだけ）
        for (const g of [F.akashi, F.akaGun]) if (alive(g)) for (const u of g.units) { if (k <= 0) break; if (u.alive && !u.gone && !u.invuln && !u.mustLive && u.type !== 'busho') { try { rt.army.damage ? rt.army.damage(u, 999, null) : (u.hp = 0); } catch (e) { u.hp = 0; } k--; } }
        if (F.vol === 4) { rt.say('井伊直政', '口火は切った。撃ち捨てて退け、固まれば撃たれるぞ！', 3); rt.after(2.5, () => this.stage3(rt)); }
      }
      if (F.vol < (NOFIGHT12 ? 4 : 6)) rt.after(NOFIGHT12 ? 5 : 6.5, shot);
    };
    rt.after(1.5, shot);
  },
  // ② の小競り合い：11/18 19:45 クラウド k06 持ち主：act bot 1658秒で段2「鉄砲衆を守る」の四十秒に討ち取り0・守る相手が来ない。
  //   撃ちかけの一度目と三度目に、宇喜多の先手から物見の小勢（侍二・足軽六）が鉄砲衆の脇へ斬り込む（抜け駆けの鉄砲へ先手が撃ち返し、物見が出て小競り合い＝K306 の段）。
  //   本人が鉄砲衆の三十六歩内にいる時だけ。本人へは浅く。段3 で井伊が退く時に物見も退く
  raid2(rt, n) {
    const F = rt.flags, P = rt.player.u.pos;
    if (F.step !== 2 || F.ending || !near(P, NK, 36)) return;
    room(rt, 8);
    // 本人（鉄砲衆の脇）の前（宇喜多の側）十八歩・左右十歩に置く。近くに急に湧かせない決まり（K153）で兵は七十歩ほど奥から駆けて来るので、一度目から出す（三度目・五度目では着くまで二十秒かかり、段の終わりに間に合わなかった＝描かずの見張り）
    const c0 = P;
    const dx = UKITA_F.x - c0.x, dz = UKITA_F.z - c0.z, L = Math.hypot(dx, dz) || 1, sd = n === 1 ? 10 : -10;
    const at = { x: c0.x + dx / L * 18 - dz / L * sd, z: c0.z + dz / L * 18 + dx / L * sd };
    const g = foe(rt, '宇喜多の物見', at, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], UKITA, { morale: 85, aggro: 24, seekRange: 30, width: 8 });
    if (!g) return;
    g.dmgMult = 0.6; g.dmgMultPlayer = 0.3;
    // 11/18 23:10 クラウド k06 持ち主：物見は七十歩を歩いて二十秒かかり（一度目は79秒に着く）、着いて四秒で崩れて退き、段2 の討ち取りが act bot 6回とも0（描かずの足跡 59〜100秒）。
    //   物見は駆けて来て（斬り込みの足）、段3 で退くまでは崩れない（段3 の rout で退く）
    g.speed = Math.max(g.speed || 0, 5.2); g.noRout = true; g.morale = 100;
    goAttack(g, { x: P.x, z: P.z }, 24, 30);
    (F.raid2 || (F.raid2 = [])).push(g);
    rt.say('宇喜多の兵', ['鉄砲を黙らせよ！　筒先へ斬り込め！', 'もう一度じゃ、赤備えの鉄砲を崩せ！'][n - 1], 3);
  },
  // ③ 井伊の手が一旦退く。抜け駆けに怒った福島正則が宇喜多の先手へ突っ込む
  stage3(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.s3t = rt.t;
    F.hush = false;
    for (const g of [F.ii, F.akaGun]) if (g && g._dm1208 != null) { g.dmgMult = g._dm1208; g._dm1208 = null; }
    for (const g of rt.army.groups) if (g.isPlayerSquad && g._k1208) { g.order = g._k1208; g._k1208 = null; }
    for (const g of [...(F.raid2 || []), ...(F.fogRaid || []), ...(F.kage || [])]) if (alive(g)) rout(g);
    this.ally10Back(rt);
    rt.objDone('main');
    rt.obj('main', g15(2), 'main');
    rt.say('井伊直政', '口火は切った。退け、福島殿に道を空けよ！', 3);
    if (K1216IT) rt.after(9, () => { if (F.ending) return; rt.army.play('volley', { x: SASAO.x + 45, z: SASAO.z + 4 }, 0.8); rt.after(1.6, () => rt.say('使番', '北の笹尾山の前でも鉄砲！　石田の先手、荻野鹿之助が一番に放った由！', 3.5)); });
    goTo(F.ii, K825 ? RET825 : { x: BACK.x + 4, z: BACK.z - 10 });
    if (K825) {
      // 数騎は駆け戻る。福島勢は数騎が戻ってから（遅くとも二十秒で）後ろから押し出す＝下の update の step 3。宇喜多の槍の先手は福島が寄るまで列で待つ
      for (const g of [F.akaGun]) if (alive(g) && g._k825Aggro) { [g.aggro, g.seekRange] = g._k825Aggro; g._k825Aggro = null; }
      // 駆け戻る数騎の鉄砲が狙いを持ったまま隊を止めないよう、狙いを解く（描かずの足跡：狙いの残る鉄砲四で隊が十秒動かなかった）
      if (alive(F.ii)) { F.ii.speed = Math.max(F.ii.speed || 0, 6); for (const u of F.ii.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; } }
      F.akaWait = true; F.fukuGoT = 0;
      rt.after(2.5, () => rt.say('福島の兵', '鉄砲の音じゃ！　井伊の手が先に撃ちかけたぞ！', 3));
    } else {
    goTo(F.iiGun, { x: BACK.x + 6, z: BACK.z + 4 });
    rt.after(3.5, () => rt.say('福島正則', '抜け駆けされたか！　ええい、福島の者ども、宇喜多へかかれぇっ！', 3.5));
    }
    if (!K825) rt.after(5, () => this.fukuGo(rt));
    rt.after(30, () => goAttack(F.todo, { x: HIRA.x + 14, z: HIRA.z }, 30, 40));
    // 11/13 クラウドか K127：退く井伊の手が (-290,30) で明石の兵に組み付かれ、move のまま二十秒止まった（act bot 132秒・17回）。
    //   八秒で退ききれない時は、その場で槍を合わせる（行き先があるのに止まる兵を作らない）
    if (NOFIGHT12) for (const g of [F.ii, F.iiGun]) if (alive(g)) { g.speed = Math.max(g.speed || 0, 4.6); g.noEngage = true; g.aggro = 0; g.seekRange = 0; rt.after(25, () => { if (alive(g)) { g.noEngage = false; g.aggro = 12; g.seekRange = 16; } }); }
    rt.after(8, () => {
      if (F.step !== 3 || NOFIGHT12) return;
      for (const g of [F.ii, F.iiGun]) if (alive(g) && g.order === 'move' && !near(g.center(), BACK, 16)) { g.order = 'attack'; g.aggro = 24; g.seekRange = 40; g.onArrive = null; }   // 11/28 22:20 クラウド k06 持ち主：14/24 では二十六〜三十五m の明石・小西の兵へ出られず、隊速0で二十秒立った（act bot mem=4 2205 の182秒 ★★3回）
    });
  },
  // 福島の隊が宇喜多の先手へ突っ込む（③。K825 では数騎が駆け戻ってから）
  fukuGo(rt) {
    const F = rt.flags;
    if (F.fukuGone) return;
    F.fukuGone = rt.t;
    kakareNow(F.fuku);   // 12/09 kaito：陣太鼓と「かかれ」で福島の隊はすぐ駆け出す（kakare.js）
    if (K825) {
      rt.say('福島正則', '抜け駆けされたか！　ええい、福島の者ども、宇喜多へかかれぇっ！', 3.5);
      for (const g of [F.akashi, F.akaGun, F.fuku]) if (alive(g) && g._k825Aggro) { [g.aggro, g.seekRange] = g._k825Aggro; g._k825Aggro = null; }
      if (alive(F.fuku)) F.fuku.speed = Math.max(F.fuku.speed || 0, 4.2);
      if (alive(F.ii)) { F.ii.noEngage = false; F.ii.aggro = 12; F.ii.seekRange = 16; }
      for (const g of [F.fuku, F.ii]) if (g) g._noPush = false;
      for (const g of [F.iiGun, F.iiFoot]) if (g && g._c12stay !== undefined) { g.stay = g._c12stay; g._c12stay = undefined; }
    }
    {
      goAttack(F.fuku, { x: UKITA_F.x + 18, z: UKITA_F.z + 6 }, 40, 60);
      // 11/18 夜50-20：描かずの通しで福島の隊が③〜⑤の間に三十四人→四人まで溶け、⑤「福島隊のそばで」の野に本人一人だった（200秒の写真 ✕）。
      //   福島の六千は押されても崩れていない（史実）。受ける傷を半分強に抑え、⑤の終わりまで隊の厚みを残す
      if (alive(F.fuku)) F.fuku.defMult = 1.8;
      // 11/11 クラウドへ：明石がすぐ六十歩追うと、退く井伊の足軽が (-278,44) で組み付かれ move のまま二十秒止まった（act bot 九回）。
      //   明石は福島の隊が四十五歩へ寄るまで（遅くとも三十秒）自分の列で待ち、井伊の手が退く間を空ける
      if (F.step === 3) F.akaWait = true; else if (F.step === 4 && alive(F.akashi)) { F.akashi.order = 'attack'; F.akashi.aggro = 40; F.akashi.seekRange = 60; }
    }
  },
  // ④ 福島に続いて藤下で宇喜多の先手と槍を合わせる
  stage4(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.s4t = rt.t; F.joined4 = false; F.fought4 = 0;
    rt.objDone('main');
    rt.obj('main', g15(3), 'main');
    if (K825) {
      if (!F.fukuGone) this.fukuGo(rt);   // 途中から始めた時
      // 陣に残した井伊の槍の手を数騎の組へ戻す（この後の段は井伊の手一つで動く）。鉄砲衆も福島に続いて出る
      const H = F.iiFoot;
      if (alive(F.ii) && H?.units?.length) {
        // 眠らせた兵（遠くの間引き）も同じ組へ移す（置き去りにしない）。倒れた兵だけ元の組に残す
        for (const u of H.units.filter((q) => q.alive)) { H.units.splice(H.units.indexOf(u), 1); u.group = F.ii; u.slot = F.ii.units.length; F.ii.units.push(u); u.target = null; u.atk = null; u.aiT = 0; }
        F.ii.initial = Math.max(F.ii.initial || 0, F.ii.units.length);
        if (!H.count) H.routed = true;
      }
      for (const g of [F.ii, F.iiGun]) if (g) g._noPush = false;
      rt.say('井伊直政', '槍の手、鉄砲衆、出よ！　福島殿の横を押すぞ', 3);
    }
    room(rt, 18);
    F.ukita2 = foe(rt, '宇喜多の二番手', { x: UKITA_F.x - 8, z: UKITA_F.z + 26 }, [{ type: 'samurai', n: 3 }, { type: 'bow', n: 3 }, { type: 'ashigaru', n: 12 }], UKITA, { formation: 'yari' });
    // 11/29 05:05 クラウド k06 持ち主（act bot 携帯 0439 三本・PC 0448 の四本とも④の百秒で本人の討ち取り0・「斬り合う相手が少なくて退屈」）：
    //   二番手は福島の陣へ move で歩き、本人の二十歩内を素通りした（攻めでないので huntPlayer に拾われない）→⑤の本隊の新手と同じく本人の槍の届く所へ来る（数・強さは同じ）
    { const PP = rt.player.u.pos; goAttack(F.ukita2, { x: PP.x - 14, z: PP.z + 3 }, 40, 60); }
    // 12/05 04:12 クラウド k06 持ち主（描かずの足跡 prototype/tools/_k06_s4trace2.mjs：④で二番手が本人の六歩内に1〜4人来た184〜190秒に命 100→47、
    //   本人は退いて④の九十五秒の討ち取り0。act bot 五本とも④は0）→⑤の本隊と同じく本人へは半分の傷（福島の列への押しはそのまま）
    if (alive(F.ukita2)) F.ukita2.dmgMultPlayer = 0.5;
    F.akaN = nOf(F.akashi, F.akaGun, F.ukita2);
    goAttack(F.ii, { x: UKITA_F.x + 18, z: UKITA_F.z - 14 }, 40, 50);
    goAttack(F.iiGun, { x: UKITA_F.x + 30, z: UKITA_F.z - 16 }, 40, 50);
    rt.marker('foe', () => this.missionPin(rt), '宇喜多先手前', { red: true });
    rt.say('井伊直政', '福島殿が当たった。我らも横から押せ！', 3);
    rt.after(8, () => rt.say('明石全登', '宇喜多の槍は一万七千。押し返せ、福島を川まで追え！', 3.5));
  },
  // ⑤ 宇喜多は数が多く正面に強い。福島隊が押し返される中、そばで持ちこたえる（11/9 kaito：前半は東軍が押し切れない）
  stage5(rt) {
    const F = rt.flags;
    if (F.step >= 5) return;
    F.step = 5; F.s5t = rt.t; F.held5 = 0;
    rt.after(2, () => { if (rt.flags.step === 5) sekiCharge(rt); });   // K467：宇喜多の反撃が一度に来る
    rt.objDone('main'); rt.obj('main', g15(4), 'main');
    rt.say('福島正則', '押せ押せ！　宇喜多を天満山へ追い返せ！', 3);
    if (K1216IT) rt.after(30, () => { if (!F.ending && F.step === 5) rt.say('使番', '桃配山の殿、また指を噛んでおられる……「小倅めに謀られたか」と', 3.5); });
    // 宇喜多の本隊から新手が出て、福島隊を押し返す（明石の先手は崩れない）
    room(rt, 34);
    // 11/29 05:50 クラウド k06 持ち主：新手は本人の百二十六m 先に立ち、二本に一本は途中（九十m 先）で福島の手と斬り合って本人へ来なかった。
    //   寄せきるまでは槍の届く敵だけ見て（aggro 8）、上限の外しにも掛けない。着いたら前のとおり攻める
    F.ukita3 = foe(rt, '宇喜多の本隊', { x: UKITA_H.x + 50, z: UKITA_H.z + 6 }, [{ type: 'samurai', n: 5 }, { type: 'gun', n: 6 }, { type: 'bow', n: 3 }, { type: 'ashigaru', n: 14 }], UKITA, { morale: 95, noRout: true, aggro: 8, seekRange: 10 });
    if (alive(F.ukita3)) F.ukita3._noShed = true;
    // 12/05 03:58 クラウド k06 持ち主（act bot 0351：⑤で本人の槍の届く所へ来た本隊の鉄砲・足軽に囲まれ366秒で倒れた。四本に一本）：本人へは半分の傷（福島の列への押しはそのまま）
    if (alive(F.ukita3)) F.ukita3.dmgMultPlayer = 0.5;
    { const PP = rt.player.u.pos; goAttack(F.ukita3, { x: PP.x - 14, z: PP.z + 3 }, 40, 70); }   // ホ五 11/18：段4〜6で本人の討ち取り1だった。新手は福島の列でなく本人の槍の届く所へ来る
    for (const g of [F.akashi, F.ukita2, F.ukita3]) if (alive(g)) { g.noRout = true; g.morale = 100; }
    // 福島隊は押し戻される。11/13 K127 クラウドか：春日神社の前まで六十歩を 'move' で戻すと、宇喜多の中を抜けられず、敵の2〜4m で二十秒立ち尽くした（act bot 383秒・28回）。
    //   槍を合わせたまま、今の所から神社の方へ三割だけ下がる（押し戻される形）
    if (alive(F.fuku)) { const g = F.fuku, c = g.center(); g.dmgMult = 0.5; g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g.anchor = { x: c.x + (FUKU.x - c.x) * 0.3, z: c.z + (FUKU.z - c.z) * 0.3 }; g.aggro = 10; g.seekRange = 28; }   // 11/19 cloud-10 act bot 367秒：十六歩では二十六歩前の明石の隊へ寄らず、下がった持ち場で侍が二十秒立ち尽くした→二十八歩
    rt.after(3, () => rt.say('使番', '天満山から宇喜多の新手！', 3));
    rt.after(12, () => rt.say('使番', '宇喜多勢、崩れませぬ！', 3));
    rt.after(26, () => rt.say('使番', '黒田・細川の手、石田の大筒に押されてござる！　島左近が打って出た由！', 4));
    rt.after(40.5, () => rt.say('使番', '南宮山の毛利勢、なお動かず！', 3));
    // 12/06 K793（docs/sen_nagare/k06_sekigahara.md）：石田は笹尾山で狼煙を上げ、松尾山と南宮山へ「かかれ」と合図した。どちらも動かない
    rt.after(34, () => { if (!NORO1206 || F._noro || F.ending) return; F._noro = true; noroSmoke(rt, SASAO.x - 10, SASAO.z - 14); rt.say('使番', '笹尾山に狼煙！　石田殿が松尾山へかかれの合図を！', 3.4); });
    rt.after(58, () => { if (NORO1206 && F._noro && !F.ending && (F.step || 0) < 9) rt.say('使番', '松尾山の小早川、狼煙にも動きませぬ！', 3.2); });
    rt.after(19, () => { if (!F.ending) rt.say('足軽', '退け！　いや進め！　霧で旗が見えぬ！', 3); });   // ホ五 11/18：乱戦の短い叫び（大乱関ヶ原6巻 第35話）
    rt.after(33, () => { if (!F.ending) rt.say('足軽', 'はぐれた！　あれは味方か！', 3); });
    rt.after(46, () => { if (!F.ending) rt.say('使番', '黒田殿、竹中の案内で尾根の間道へ回り込む由！', 3.4); });   // ホ五 11/18：大乱関ヶ原6巻 第36話（竹中重門の領内の間道から黒田が横を突く）
    // 11/17 K355 クラウド k365-cloud-42（大乱関ヶ原の読み書き「⑨島津の前に、動かず見ている姿を一度」・『惟新公御自記』ほかの伝え：石田の使いが馬上で加勢を求め、島津は追い返した）。最後の退き口の前置き
    rt.after(52, () => { if (!F.ending) rt.say('使番', '島津の陣、石田の使いを追い返し、一兵も出さずに見ておる由', 3.6); });
  },
  // ⑥ 福島隊が持ち直す。主人公は中央右翼（藤堂・京極）の救援へ回る。左に石田、右に大谷、山に小早川が見える道
  stage6(rt) {
    const F = rt.flags;
    if (F.step >= 6) return;
    F.step = 6; F.s6t = rt.t;
    rt.objDone('main'); rt.unmark('foe');
    rt.award((t) => t.side.push('宇喜多の押し返しを持ちこたえた'), '宇喜多の押し返しを持ちこたえた');
    rt.say('福島正則', 'まだまだ！　福島の槍、退きはせぬぞ！', 3);
    // 11/11 クラウドか：⑤で主人公が持ちこたえる所（宇喜多先手前）に宇喜多の三つの隊と福島隊が寄り合い、主人公が囲まれて右翼へ抜けられず倒れた（act bot：330秒〜582秒 (-301〜-332,38〜71) で囲まれ騎馬に討たれる）。
    //   押し合いの場を西の天満山側へ二十歩ずらし、主人公の南東（右翼への道）を空ける
    //   11/11 クラウドへ：福島の行き先が宇喜多の退いた所（-26）の二十二歩手前で、着いた後に鉄砲・足軽が二十秒余り立ち尽くした（act bot 23回）→宇喜多の八歩手前まで押し出す
    if (alive(F.fuku)) { F.fuku.dmgMult = 1; goAttack(F.fuku, { x: UKITA_F.x - 12, z: UKITA_F.z - 2 }, 30, 40); }
    if (alive(F.fukuB)) goAttack(F.fukuB, { x: UKITA_F.x - 10, z: UKITA_F.z + 12 }, 30, 40);   // 夜50-20：後備も福島の本隊の脇で押し出す   // 11/17 ト四：後ろの足軽が前の列に塞がれ (-319,55) で行き先 (-337,52) へ二十秒止まった（act bot 421秒・9回）→行き先を六歩手前へ
    // 宇喜多の先手はその場で踏みとどまる（崩れるのは寝返りの後）
    // 11/18 クラウド（k06 持ち主）：五つの手を同じ一点へ寄せていたので、着いた手に後ろの手が塞がれ、明石の侍が行き先の手前で二十秒止まった（受け持ちの流し）。
    //   宇喜多の陣（天満山の麓）に沿って、先手・鉄砲・二の手・三の手・四の手を横と奥へ並べて踏みとどまらせる
    const UK_HOLD = [[-26, -4], [-38, -18], [-30, 10], [-44, 22], [-46, -30]];
    // ④⑤で打って出た明石の槍の手も宇喜多の陣の前へ戻って踏みとどまる（本人を右翼まで追わない）
    [...(F.qs4?.groups || []), ...(F.qs5?.groups || [])].forEach((g, i) => { if (alive(g)) { goTo(g, { x: UKITA_F.x - 34, z: UKITA_F.z - 8 + (i % 3) * 12 }); g.aggro = 10; g.seekRange = 14; } });
    [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4].forEach((g, i) => { if (alive(g)) { goTo(g, { x: UKITA_F.x + UK_HOLD[i][0], z: UKITA_F.z + UK_HOLD[i][1] }); g.aggro = 10; g.seekRange = 14; } });
    // 11/19 07:10 クラウド k06 持ち主：布陣の塊「宇喜多の二の備 左の手・中の手」が右翼へ回る井伊の手に一〜九歩で付いて来て、井伊の騎馬が (-267,101) 辺りで二十秒余り歩けなかった（act bot 0653 ★★・描かずの足跡 350〜387秒 井伊の手の真ん中が一秒一歩）。
    //   名の無い宇喜多の塊も今いる所で構え直す（槍の届く敵とは斬り合うが、右翼まで追わない）
    for (const g of rt.army.groups) if (g.team !== rt.player.u.team && alive(g) && !g.routed && /^宇喜多の.+の手$/.test(g.name || '')) { g.order = 'hold'; g.anchor = { ...g.center() }; g.dest = null; g.focus = null; g.aggro = 10; g.seekRange = 14; }
    // 11/17 クラウドト四：踏みとどまる先へ着けず、福島の兵と組み付いた宇喜多の手が move のまま二十秒止まった（act bot 373秒・明石の隊 (-354,52) で12回）
    //   十八秒たっても着かない手は、その場で踏みとどまって槍を合わせる（行き先があるのに止まる兵を作らない）
    rt.after(18, () => { if (F.step !== 6 || F.ending) return; for (const g of [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, F.fuku]) if (alive(g) && g.order === 'move') { g.order = 'attack'; g.aggro = 14; g.seekRange = 20; g.onArrive = null; } });
    //   それでも前の列に塞がれる後ろの足軽は、三十秒で福島の隊ごと今の所に構え直す（槍が届く敵とは斬り合う）。次の段の下知でまた動く
    rt.after(30, () => { const g = F.fuku; if (F.step === 6 && alive(g) && g.order === 'attack') { g.order = 'hold'; g.anchor = { ...g.center() }; g.aggro = 30; g.seekRange = 40; } });
    // 補充された宇喜多の手も中央へ戻す。本人を追って右翼への退き道を塞がせない。
    let reserveLine = 0;
    for (const g of rt.army.groups) if (g.name === '宇喜多の新手' && alive(g)) {
      g.stay = true; g._rsv = false; g.isReserve = false; g.focus = null; g.path = null; g.fire = true;
      goTo(g, { x: UKITA_F.x - 42 - Math.floor(reserveLine / 4) * 14, z: UKITA_F.z - 30 + (reserveLine % 4) * 20 });
      g.aggro = 10; g.seekRange = 14; reserveLine++;
    }
    if (NEW15) {
      // 十五分の流れ M7：宇喜多は崩れず膠着。北の岡山の麓で石田を攻めあぐねる黒田の手へ回る（道中は小西と金森の押し合いの脇）。井伊の手も共に北へ
      rt.after(2, () => rt.say('使番', '黒田・細川の手、笹尾山の麓にて石田に押し返されてござる！　北へ回られよ！', 3.5));
      rt.after(8, () => rt.say(nm(rt), '宇喜多は崩れぬ……押しておるはずが、終わらぬ', 3));
      rt.obj('main', G15[6], 'main');
      // 12/26 12:55 UTC クラウド k06 持ち主（act bot 携帯 1245×3 の POSLOG：⑥「北の岡山の麓へ回り、黒田長政の隊に加わる」の百〜二百十秒、印が一つも無かった
      //   ＝⑤の印を外したまま⑥の印を立てず、行き先のピンが画面に出ない）→⑥の間は黒田の隊（missionPin の SAKON_FRONT）へ味方の印を立てる（?k1226m6p=0 で前）
      if (K1226M6P) rt.marker('foe', () => this.missionPin(rt), '黒田長政の隊');
      if (K1216F) {
        // 12/16 Kaito：段4・5で本人の方へ寄せた（K1212T57）宇喜多・小西・大谷の備が、段6で本人が北の黒田へ回っても付いて来て、本人の四十m 内に敵二百・味方四で倒れた（753秒）。
        //   本人の百m 内の西軍の備は、今いる所から本人と逆へ二十五m 退いた所を持ち場にして縛る（持ち場から四十五歩までは打って出る・数は同じ）
        const P = rt.player.u.pos;
        for (const g of rt.army.groups) {
          if (!g || g.team !== 1 || g.routed || g.noAI || g.historicalOrders || !alive(g)) continue;
          if (!W6RE.test(g.name || '')) continue;
          const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
          if (d > 100) continue;
          const k = 25 / Math.max(1, d), at = { x: c.x + (c.x - P.x) * k - 10, z: c.z + (c.z - P.z) * k };
          g.order = 'hold'; g.anchor = at; g.dest = null; g.path = null; g.onArrive = null; g.guard = true; g.stay = true; g.aggro = Math.min(g.aggro ?? 12, 12); g.seekRange = Math.min(g.seekRange ?? 16, 16);
          for (const u of g.units) if (u.alive && u.target?.team === 0 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 6) u.target = null;
        }
      }
      this.toSasao(rt);
    } else {
    rt.after(2, () => rt.say('使番', '藤堂・京極の手、大谷勢に押されてござる！　右へ回られよ！', 3.5));
    rt.obj('main', g15(5), 'main');
    goTo(F.ii, { x: TODO_P.x - 16, z: TODO_P.z - 10 });
    goTo(F.iiGun, { x: TODO_P.x - 8, z: TODO_P.z - 18 });
    }
    // 家康の本陣にも焦り：床几から立つ（中盤）
    if (F.ieyasuU) F.ieyasuU._k06Stand = true;
    rt.after(10, () => rt.say('使番', '殿、床几からお立ちになりました！', 3));
  },
  // ⑦ 膠着：藤堂・京極の脇で、平塚・戸田（大谷隊）の前進を止める。松尾山の小早川はまだ動かない
  stage7(rt) {
    const F = rt.flags;
    if (F.step >= 7) return;
    F.step = 7; F.s7t = rt.t; F.held7 = 0;
    rt.after(2, () => { if (rt.flags.step === 7) sekiCharge(rt); });   // K467：大谷隊が一度に来る
    rt.objDone('main'); rt.obj('main', g15(6), 'main');
    room(rt, 36);
    // 右翼への前進と寝返り時の反転は台本の下知。共通の帰陣・加勢で元の陣へ戻さない。
    // 12/05 12:55 クラウド k06 持ち主（描かずの足跡 _k06_e80 345 450：⑦の始め 424〜449秒、本人の三十m 内に敵0・八十m 内2〜8＝吉治の隊は平塚の陣（百二十六m 先）に出て
    //   三十秒歩いた。平塚・戸田の本隊は⑥までに一・二人に削れていた）→吉治の隊は藤堂・京極の線から平塚の陣の向きへ五十m（霧の縁）に出す（数・強さは同じ）
    const w1 = { x: HIRA.x - 16, z: HIRA.z + 14 }, w1L = Math.max(1, dist(w1, RLINE)), w1k = Math.min(1, 50 / w1L);
    F.otaW1 = foe(rt, '大谷吉治の隊', { x: RLINE.x + (w1.x - RLINE.x) * w1k, z: RLINE.z + (w1.z - RLINE.z) * w1k }, [{ type: 'busho', n: 1, o: { name: '大谷吉治', horse: true, invuln: true, mustLive: true, onWound: () => {} } }, { type: 'samurai', n: 4 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 12 }], OTANI_LK, { morale: 100, noRout: true, formation: 'yari', noAI: true, historicalOrders: true, stay: true });
    goAttack(F.otaW1, { x: RLINE.x - 6, z: RLINE.z + 4 }, 30, 40);
    goAttack(F.otani, { x: RLINE.x - 10, z: RLINE.z - 6 }, 24, 30);
    goAttack(F.todo, { x: RLINE.x + 6, z: RLINE.z + 2 }, 24, 30);
    goAttack(F.ii, { x: RLINE.x + 4, z: RLINE.z - 10 }, 24, 30);
    goAttack(F.iiGun, { x: RLINE.x + 16, z: RLINE.z - 12 }, 24, 30);
    // 11/18 夜50-20：描かずの通しで⑦の四分の間、本人の四十歩内の味方が0〜4人（藤堂・京極の隊は将二人と七人だけ。史実は二家で五千余）。
    //   陣前の線に藤堂・京極の槍の手を一つずつ並べ、本人の脇に味方の列を作る（本物の兵・大谷隊の押しを受け続ける）
    room(rt, 24);
    F.todoL = ally(rt, '藤堂の槍の手', { x: RLINE.x + 10, z: RLINE.z + 12 }, [{ type: 'samurai', n: 3 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 7 }], TODO, { fullStrength: true, formation: 'yari', width: 12, facing: -Math.PI / 2 });
    F.kyoL = ally(rt, '京極の槍の手', { x: RLINE.x + 10, z: RLINE.z - 12 }, [{ type: 'samurai', n: 3 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 7 }], { flag: 'kyogoku', armor: TK }, { fullStrength: true, formation: 'yari', width: 12, facing: -Math.PI / 2 });
    for (const [g, dz] of [[F.todoL, 8], [F.kyoL, -8]]) if (alive(g)) { g.defMult = 1.4; goAttack(g, { x: RLINE.x - 2, z: RLINE.z + dz }, 22, 28); }
    // 11/17 クラウド k06：段7で大谷吉治の騎馬と鉄砲に囲まれて本人が倒れた（act bot 545・574・608秒）→本人へは浅く（藤堂・京極の列への押しはそのまま）
    for (const g of [F.otani, F.otaW1]) { g.dmgMult = 0.6; g.defMult = 1.4; g.dmgMultPlayer = 0.3; }
    F.otaW1.dmgMult = 0.45; // 11/18 ト四：act bot 4回中2回、545・574秒に大谷吉治の騎馬と鉄砲に囲まれて倒れた（段7）
    rt.marker('foe', () => this.missionPin(rt), '藤堂・京極の陣前', { red: true });
    // 膠着の使番が次々。味方は何度も松尾山を見上げる
    rt.after(3, () => rt.say('平塚為広', '刑部さまの陣へは一歩も寄せさせぬ！', 3));
    rt.after(12, () => rt.say('藤堂高虎', '小早川はまだ動かぬのか……', 3));
    rt.after(22, () => rt.say('使番', '福島勢、宇喜多となお槍を合わせてござる！', 3));
    rt.after(32, () => rt.say('使番', '石田の陣、なお崩れず！', 3));
    rt.after(44, () => rt.say('京極高知', '松尾山の旗……動かぬな', 3));
    rt.after(56, () => rt.say('使番', '大谷勢、退きませぬ！　このままでは右が破られまする！', 3.5));
    rt.after(68, () => rt.say('使番', '毛利勢、南宮山よりなお動かず！　宰相殿は「いま兵に弁当を使わせておる」との返事にござる', 4.5));
  },
  // ⑧ 小早川の寝返り（いきなり字幕にしない）：山上の旗が動き出す→どちらへ来るか分からない→大谷の方へ→接触→確定→周りも連鎖
  stage8(rt) {
    const F = rt.flags;
    if (F.step >= 8) return;
    F.step = 8; F.s8t = rt.t;
    // 下山の向きが定まるまでは、大谷隊の前進を止める任務を続ける。
    // 次の任務は寝返りの確定時に出すので、先に済みにすると三十三秒間主目標が空く。
    rt.unmark('foe');
    rt.award((t) => t.side.push('大谷隊の前進を止めた'), '大谷隊の前進を止めた');
    // 12/07 要件定義書 v2 E-06・U-07（kaito「うん」）：家康の問鉄砲はやめ、藤堂高虎の空砲（『井伊家慶長記』）。藤堂の陣で鉄砲が鳴るが松尾山は応えない→静けさ→下山
    { const tc = alive(F.todo) ? F.todo.center() : TODO_P; rt.army.play('volley', { x: tc.x, z: tc.z }, 1.0); }
    rt.after(1.5, () => rt.say('使番', '藤堂の鉄砲……？　松尾山は、動きませぬ', 3.5));
    rt.after(10, () => this.flip(rt));
    // 小早川が動くと本陣全体が動く：家康は桃配山から陣場野へ歩いて進み、着いたら幕を張る（遠い道を島津の前に歩き終える）
    rt.after(10, () => rt.say('使番', '殿が本陣を陣場野へ進められる！', 3));
    this.advanceHonjin(rt);
  },
  advanceHonjin(rt) {
    const F = rt.flags, g = F.ieyasu;
    if (!alive(g) || F.jinba || F.honjinMoving) return;
    F.honjinMoving = true; F.honjinT = rt.t;
    // 歩く時間を確保し、旗本が遠い敵へ寄り道しない。家康も隊列の中心を歩く。
    g.order = 'move'; g.dest = { x: IEYASU1.x, z: IEYASU1.z - 5.4 };
    g.formation = 'ring'; g.speed = 4.6; g.aggro = 0; g.seekRange = 0;
    g.keepMoveOrder = true; g.arriveNoncombat = true; g.arriveRadius = 5;
    const arrive = (q, force) => {
      if (F.jinba) return;
      const u = F.ieyasuU;
      // 旗本だけ先着しても家康を飛ばさない。床几のそばまで歩いてから座る。
      // 11/18 クラウド（k06 持ち主）：着いたと見なす輪は救済（6.5m）とそろえる。5m のままだと 5〜6.5m で止まった家康が押されも座りもせず、⑪の勝ちが来なかった（act bot 2400秒）
      if (!force && u?.alive && !u.gone && !near(u.pos, q.dest, 6.5)) { q.onArrive = arrive; return; }
      q.order = 'hold'; q.onArrive = null; q.aggro = 6; q.seekRange = 10;
      q.width = 12; q.spacing = 3.2;   // 11/17 ト四：着いて座った後、旗本十二人が床几の一点に重なって二十秒動かない（act bot 1415秒・10組）→ 輪の幅を広げて散らす
      if (u?.alive && !u.gone) {
        u._k06Seat = { ...u.pos }; u._k06Stand = false; sit(u);
      }
      F.jinba = true;
      rt.scene.add(jinCamp(rt.world, IEYASU1.x, IEYASU1.z - 2, { mon: 'tokugawa', people: false, fire: false, noUma: true }));
      rt.scene.add(nobori(rt.world, IEYASU1.x - 10, IEYASU1.z - 10, 'onri', 7));   // 11/29 クラウド k06 持ち主（K564）：形は 5 の高さで作り縦の伸びで 7 に（下の nobori の写し）
    };
    g.onArrive = arrive;
    F.honjinArrive = arrive;
  },
  flip(rt) {
    const F = rt.flags;
    if (F.flipT || F.ending) return;
    F.flipT = rt.t;
    // 山の上の一万五千が動き出す（jindate.flip：はじめは北の野へ。どちらへ来るか分からない）
    if (alive(F.kobaE)) F.kobaE.speed = 4.6;
    goTo(F.kobaE, { x: MATSUO.x + 10, z: MATSUO.z - 110 });
    rt.after(18, () => { if (!F.ending) goTo(F.kobaE, { x: OTANI.x + 60, z: OTANI.z + 50 }); });
    rt.army.play('eshout', { x: MATSUO.x, z: MATSUO.z - 60 }, 2.5);
    rt.say('京極高知', '松尾山の旗が動いた！', 3);
    rt.after(6, () => rt.say(nm(rt), '……こちらへ攻め下るか？', 3));
    rt.after(12, () => rt.say('藤堂高虎', '備えよ、槍を揃えよ！', 2.5));
    rt.after(20, () => rt.say('使番', '小早川勢、大谷の陣へ向かってござる！', 3.5));
    // 11/18 K355 クラウド k365-cloud-42（tairan_sekigahara_06 の読み書き：寝返った側の兵の声を一つ。昨日までの味方へ掛かる気まずさ）
    rt.after(27, () => { if (!F.ending) rt.say('小早川の足軽', '昨日まで味方じゃった刑部様の陣へ……。ええい、下知じゃ、かかれ！', 3.4); });
    rt.after(26, () => {
      if (F.ending) return;
      F.turned = true;
      F.kobaG = turnover(rt, F.kobaE, '小早川秀秋の兵');
      goAttack(F.kobaG, HIRA);
      // 12/10 クラウドか：松尾山の麓に移した小早川の二備（fujin_layout.js skW7・skW8）も一緒に寝返り、大谷の陣へ下る。?k1210matsu=0 で前（西軍のまま残る）
      //   後から立つ（tLazy）塊も拾うよう、六十秒後にもう一度見る
      const matsuTurn = () => { if (F.ending || /[?&]k1210matsu=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) return;
        for (const g of F._fj || []) if (g && g._fujinRow === '松尾山の麓' && g.team === 1 && alive(g)) {
          turnover(rt, g, g.name); g.stay = false; g.fixed = false; g._fjMoving = true; g.speed = 4.6; goAttack(g, { x: OTANI.x + 60, z: OTANI.z + 50 }, 40, 50);
        } };
      matsuTurn(); rt.after(60, matsuTurn);
      itsuwa.kobaVolley(rt, F.kobaG, OTANI);   // 12/09 クラウドす：下山の貝・六百挺の一斉射撃・鬨（関原軍記大成・?k06koba=0 で前）
      rt.objDone('main');
      rt.obj('main', g15(7), 'main');
      if (NEW15) rt.say(nm(rt), '松尾山の旗の海が……大谷の陣へ流れ下りてゆく', 3);
      rt.banner('小早川勢、寝返り');
      for (const g of [F.akashi, F.konishi, F.otani, F.otaW1, F.hideG]) if (alive(g)) g.morale -= 12;
      for (const g of F.qs7?.groups || []) if (alive(g)) { g.morale = 40; g.noRout = false; }   // 夜50-20：⑦で打って出た平塚・戸田の新手も寝返りで崩れかける
      // 大谷吉継は寝返りに備えていた：隊を返して小早川を一度押し返す
      if (alive(F.otaW1)) goAttack(F.otaW1, { x: OTANI.x + 64, z: OTANI.z + 40 }, 40, 50);
      // 11/14 クラウドし K127：寝返りの後、線の味方（藤堂・京極・井伊と新手）が狙いの届く30mの外の大谷の残りを前に立ち尽くした（act bot 713〜774秒 (-272,148)）。
      //   崩れかけた大谷隊へ押し出す：槍・侍の隊は平塚の陣の手前まで詰め、狙いの届く広さを60mに
      for (const g of rt.army.groups || []) {
        if (!alive(g) || g.team !== 0 || g.order !== 'attack' || !near(g.center(), RLINE, 60)) continue;
        g.aggro = Math.max(g.aggro || 0, 45); g.seekRange = Math.max(g.seekRange || 0, 60);
        if (g === F.todo || g === F.ii) goAttack(g, { x: HIRA.x + 34, z: HIRA.z - 4 }, 45, 60);
      }
      if (!NEW15) rt.marker('foe', () => this.missionPin(rt), '藤堂・京極の陣前', { red: true });
    });
    rt.after(32, () => rt.say('大谷吉継', '金吾め、やはり裏切ったか……。備えはしてある。押し返せ！', 4));
    rt.after(44, () => rt.say('使番', '大谷勢、小早川を押し返してござる！', 3));
    // 麓の四家が数十秒かけて一つずつ離反する（一斉の大演出にしない）
    rt.after(56, () => { F.wakiT = rt.t; rt.say('使番', '脇坂安治も内府方に付いたぞ！', 3);
      F.wakiG = turnover(rt, F.wakiE, '脇坂安治らの兵');
      goAttack(F.wakiG, HIRA); if (alive(F.otani)) F.otani.morale -= 20; });
    rt.after(66, () => { F.kutsukiT = rt.t; rt.say('使番', '朽木・小川・赤座も寝返りましたぞ！', 3); });
    rt.after(76, () => { F.akazaT = rt.t; rt.say('使番', '赤座勢も大谷へかかる！', 3); });
  },
  // 大谷隊の崩れ：吉継は陣中で自害、平塚・戸田は討ち死に。旗が倒れ、小西・宇喜多の脇が空く
  otaniFall(rt) {
    const F = rt.flags;
    if (F.otaniDown) return;
    F.otaniDown = rt.t;
    this.ally10Back(rt);   // ⑧で四割にした味方の刃を元へ
    rt.banner('大谷勢、総崩れ');
    rt.say('使番', '大谷勢、崩れ申した！', 3);
    if (K1216IT) {
      rt.after(20, () => { if (!F.ending) rt.say('使番', '平塚因幡守より刑部殿へ辞世——「名のために棄つる命は惜しからじ」', 4); });
      rt.after(26, () => { if (!F.ending) rt.say('使番', '刑部殿の返し——「契りあらば六つの巷に待てしばし」', 4); });
    }
    // K494 名場面（通説・伝承）：吉継は輿の上で金吾をののしり、首を敵に渡すなと湯浅五助に言い置いて自害。五助は首を隠して討ち死に
    // 12/09 クラウドせ：居合わせた時は輿の前で五助の報せ・金子・介錯・首の埋めを見せる（k06/itsuwa.js startOtani・?k06otani=0 で前）
    const otaItsu = itsuwa.startOtani(rt, F.otaniU, F.otaniH, [F.wakiG, F.kobaG, F.todo]);
    if (!otaItsu) {
      rt.after(3, () => rt.say('大谷吉継', '金吾、人面獣心なり……。五助、わしの首を敵に渡すな', 3.5));
      rt.after(7, () => rt.say('使番', '刑部殿、陣中にて自害の由！', 3));
      rt.after(12, () => { if (!F.ending) rt.say('使番', '湯浅五助、刑部殿の首を隠して討ち死に！', 3); });
    }
    for (const u of rt.army.units.filter((o) => o.group === F.otani || o._lgFrom === F.otani)) if (u.alive && !u.gone && u.type === 'busho') {
      if (u.name === '平塚為広' && itsuwa.startHira(rt, u, [F.wakiG, F.kobaG, F.todo])) continue;   // 12/09 居合わせた時だけ為広の最期を見せる（k06/itsuwa.js）
      if (u.name === '戸田勝成' && itsuwa.startToda(rt, u, [F.wakiG, F.kobaG, F.todo])) continue;   // 12/10 クラウドせ：居合わせた時だけ中間の槍・津田長門守との勝負を見せる（関原軍記大成 場面4・?k06toda=0 で前）
      u.invuln = false; u.hp = 0; rt.army.kill(u, null);
    }
    rout(F.otani); rout(F.otaniH); rout(F.otaW1); rout(F.otaW2); if (alive(F.kinoshita)) rout(F.kinoshita);   // B-21 木下頼継も大谷と崩れる
    for (const g of F._fj || []) if (g._fujinRow === '大谷 二の備' || g._fujinRow === '平塚・戸田') { g.stay = false; g.fixed = false; g.noRout = false; rout(g); }   // 11/16 K292 クラウドせ：布陣の表の大谷の二の備も崩れる
    // 大谷吉治は落ち延びる（史実）。不死身のまま戦場に残ると、共通の集まり直しで戻り、遊び手が斬っても傷のつかない武将になる（11/11 クラウドわ・act bot 1000秒）
    const yoshiharu = rt.army.units.find((u) => u.name === '大谷吉治' && u.alive && !u.gone);   // K468：隊の中へ移されても探せるよう全部から
    if (yoshiharu) {
      yoshiharu.noTarget = true; yoshiharu.target = null; yoshiharu.atk = null;
      const away = () => {
        if (!yoshiharu.alive || yoshiharu.gone) return;
        const P = rt.player.u.pos;
        if (Math.hypot(yoshiharu.pos.x - P.x, yoshiharu.pos.z - P.z) > 30) rt.army.despawn(yoshiharu); else rt.after(3, away);
      };
      rt.after(6, away);
    }
    if (!otaItsu && F.otaniU?.alive && !F.otaniU.gone) { F.otaniU.invuln = false; F.otaniU.hp = 0; rt.army.kill(F.otaniU, null); }
    if (NEW15) { rt.after(6, () => this.westFall15(rt)); return; }
    this.stage9(rt);
  },
  // ⑨ 西軍中央を突破：宇喜多・小西が左右から押される。宇喜多の殿を押し破る（秀家は討たせず、旗と伝令と敗走で見せる）
  stage9(rt) {
    const F = rt.flags;
    if (F.step >= 9) return;
    F.step = 9; F.s9t = rt.t; F.fought9 = 0;
    for (const g of [...(F.qs7?.groups || []), ...(F.qs8?.groups || [])]) if (alive(g)) rout(g);   // 夜50-20：⑦の新手の残りは大谷隊と崩れる
    rt.objDone('main'); rt.unmark('foe');
    rt.award((t) => t.side.push('小早川の寝返りを見届け、大谷隊を崩した'), '大谷隊を崩した');
    rt.obj('main', g15(8), 'main');
    rt.after(4, () => rt.say('使番', '小西勢が危うい！　宇喜多の脇が空きましたぞ！', 3.5));
    room(rt, 40);
    for (const g of [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4]) rout(g);
    // 寝返り後は補充の手も宇喜多本隊と共に崩れる。
    for (const g of rt.army.groups) if (g.name === '宇喜多の新手') { g.stay = false; rout(g); }
    F.shingari = foe(rt, '宇喜多の殿', CENTER9, [{ type: 'samurai', n: 6 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 12 }], UKITA, { morale: 80, aggro: 24, seekRange: 30, formation: 'yari', width: 16, dmgMultPlayer: 0.5 });
    F.koniR = foe(rt, '小西の後備', { x: CENTER9.x - 12, z: CENTER9.z - 40 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 8 }], KONI, { morale: 70, aggro: 20, seekRange: 26, dmgMultPlayer: 0.5 });   // 11/28 クラウド k06 持ち主：⑨の殿と小西の後備は本人へ浅く（act bot 携帯 805〜808秒に小西の後備の足軽の一突き26で百→零と三秒で倒れた。⑦⑧の大谷方 0.3 と同じ手）
    F.c9N = nOf(F.shingari, F.koniR);
    for (const g of [F.fuku, F.todo, F.ii, F.iiGun, F.kobaG, F.wakiG]) if (alive(g)) goAttack(g, { x: CENTER9.x + (g === F.fuku ? 8 : 0), z: CENTER9.z + (g === F.kobaG || g === F.wakiG ? 30 : 0) }, 30, 40);
    // 夜50-20：⑦で足した藤堂・京極の槍の手と福島の後備も、天満山の麓へ横に開いて押し出す（京極の足軽が (-325,70) で二十秒立った・act bot 1666秒）
    for (const [g, dz] of [[F.todoL, -14], [F.kyoL, 14], [F.fukuB, 24]]) if (alive(g)) goAttack(g, { x: CENTER9.x + 14, z: CENTER9.z + dz }, 30, 40);
    rt.marker('foe', () => this.missionPin(rt), '天満山の麓', { red: true });
    rt.after(6, () => rt.say('徳川家康', '今ぞ！　皆かかれ！', 3));
    rt.after(14, () => rt.say('島左近', 'まだじゃ……石田の陣、一歩も退くな！', 3));
  },
  // 宇喜多・石田の退却（秀家・三成は討たせず逃がす）→ ⑩ 島津の退き口
  westFall(rt, immediate = false) {
    const F = rt.flags;
    if (F.westDown) return;
    F.westDown = rt.t; F.kWD = pk(rt);
    rout(F.shingari); rout(F.koniR); rout(F.konishi); rout(F.s9rest);
    for (const g of F.qs9?.groups || []) if (alive(g)) rout(g);   // ⑨の空きで打って出た宇喜多の旗本も崩れる
    for (const g of F._fj || []) if (/^宇喜多 /.test(g._fujinRow || '') || g._fujinRow === '小西 二の備' || g._fujinRow === '大谷 二の備' || g._fujinRow === '平塚・戸田' || g._fujinRow === '宇喜多 旗本') { g.stay = false; g.fixed = false; g.noRout = false; rout(g); }   // 11/14 クラウドし K127：布陣の表の宇喜多の二の備も崩れる
    rt.say('宇喜多秀家', '金吾めっ……！　刺し違えてくれる！', 3);
    const hideLeaves = () => { rt.say('宇喜多の近習', '殿、なりませぬ！　ここは落ちのびられませ！', 3); if (F.hide?.leader?.alive) rt.army.despawn(F.hide.leader); rout(F.hide); rout(F.hideG); };
    // 途中再開では済んだ退却をその場で戻す。島津の目標だけを作ると、本陣に総大将が復活してしまう。
    this.toSasao(rt);
    if (immediate) { hideLeaves(); this.stage10(rt); }
    else { rt.after(3, hideLeaves); rt.after(8, () => this.stage10(rt)); }
  },
  // 12/05 iMac K749：⑩の道（天満山の麓→笹尾山の麓 二百四十m）で本人が一人野を行かないよう、井伊の二隊と藤堂・京極の槍の手を宇喜多が崩れた時（⑩の八秒前）から
  //   駆け足（7.5）で柵の東の野へ出す（黒田・加藤の後ろ・柵の東に縛る・槍は浅く・鉄砲衆は後ろ）。着いたら元の足。数と強さは同じ
  toSasao(rt) {
    const F = rt.flags;
    if (F.toSasao) return;
    F.toSasao = true;
    for (const [g, dx, dz, ag] of [[F.ii, 16, 14, 14], [F.iiGun, 30, -2, 10], [F.todoL, 24, 30, 12], [F.kyoL, 36, 18, 12]]) if (alive(g)) {
      goAttack(g, { x: SAKON_FRONT.x + dx, z: SAKON_FRONT.z + dz }, ag, ag + 6);
      g.guard = true;
      const sp = g.speed, arr = g.onArrive; g.speed = Math.max(sp || 0, 7.5); g._sasaoSp = sp ?? 0;
      g.onArrive = (q) => { if (q._sasaoSp != null) { q.speed = q._sasaoSp; q._sasaoSp = null; } arr && arr(q); };
      rt.after(60, () => { if (alive(g) && g._sasaoSp != null) { g.speed = g._sasaoSp; g._sasaoSp = null; } });
      (F.sasaoG || (F.sasaoG = [])).push(g);
    }
  },
  // ⑩ 笹尾山の麓の柵。宇喜多・小西が崩れても、石田の陣は島左近と鉄砲衆が柵の口を守って持ちこたえる。黒田・細川と共に口を破る
  stage10(rt) {
    const F = rt.flags;
    if (F.step >= 10) return;
    F.step = 10; F.s10t = rt.t; F.fought10 = 0;
    rt.objDone('main'); rt.unmark('foe');
    if (NEW15) rt.award((t) => t.side.push('黒田長政の隊に加わった'), '黒田長政の隊に加わった');
    else rt.award((t) => t.side.push('西軍の中央を押し破った'), '西軍の中央を押し破った');
    rt.obj('main', g15(9), 'main');
    room(rt, 34);
    if (NEW15) rt.say('黒田長政', '来たか。島左近が柵から打って出るぞ。正面で受けよ、鉄砲は横の丘へ回してある！', 4);
    if (K1216IT) {
      rt.after(16, () => { if (F.ending || F.step !== 10) return; rt.army.play('toki', { x: HOSOKAWA.x, z: HOSOKAWA.z - 10 }, 0.9); rt.say('細川忠興', '忠興、自ら斬り込む！　与一郎、興秋、遅れるな！', 3.2); });
      rt.after(34, () => { if (!F.ending && F.step === 10 && !F.flipT) rt.say('使番', '松尾山で黒田の大久保猪之助が、平岡石見の草摺を摑んで迫っておる由！　「約束を違えるなら刺し違える」と', 4); });
    }
    else rt.say('使番', '宇喜多勢、崩れ申した！　されど笹尾山の石田の陣、まだ一歩も退きませぬ！', 4);
    // K492：笹尾山の麓で待たせていた石田の後備え二つが、柵の口の前へ打って出る（⑩の敵を厚く）
    // 11/21 10:05 クラウド k06 持ち主（act bot 0949 の二回：966・981秒に石田の後ろの備の十二人が柵の内 (-353,-159) で一点に重なり止まった）：
    //   柵の後ろから柵の口の外へ真っすぐ向かわせると、口（z -176.5〜-165.5）でない所の柵に当たって詰まる。先に柵の口の内（八歩手前）へ寄せてから外へ打って出させる
    const sallyOut = (g, dz) => {
      if (!alive(g)) return;
      // 12/12 09:10 UTC クラウド k06 持ち主（POSLOG pos4_1：打って出た後備えが本人の二十五m 内を行き来しても的にも押し合いにも入らず、859〜1530秒 立ったまま）
      //   →打って出た後備えを F.sally10 に入れ、⑩の bot の的（onTask）と押し合いの数え（fighting10）に足す（?k1212qs=0 で前）
      if (K1212QS) (F.sally10 ||= []).push(g);
      if (K1219SP) g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.5);   // 12/19 打って出た後備えも本人へ半ばの刃（下の quietSally と同じ訳）
      g.order = 'move'; g.dest = { x: GAP.x - 8, z: GAP.z }; g.arriveRadius = 5;
      g.onArrive = (q) => { if (!alive(q)) return; q.onArrive = null; goAttack(q, { x: GAP.x + 14, z: GAP.z + dz }, 30, 40); };
    };
    // 12/07 十五分の流れ：寝返りの前に柵へ着くので、石田の後備えが打って出るのは黒田・細川の塊が寄せてから（三十秒後）。北の前列の味方の布陣の塊も柵の東の野へ
    if (NEW15) {
      let k = 0;
      for (const g of rt.army.groups) if (g.team === 0 && g._fjR && !g.routed && /黒田|細川|加藤|田中|筒井|古田|金森|生駒/.test(g._fjR.name || '') && alive(g)) {
        goAttack(g, { x: SAKON_FRONT.x + 18 + (k % 3) * 12, z: SAKON_FRONT.z - 24 + Math.floor(k / 3) * 16 }, 24, 30); g.guard = true; g.stay = true; g._k06Home = true; k++;
      }
    }
    // 12/08 K824：広げた戦場（WIDE）では北の味方が柵へ着くのが遅く、本人が一人で打って出た後備えに囲まれて死んだ。
    //   打って出るのは、北の味方の塊が二つ柵の東の野（SAKON_FRONT の 50m 内）へ着いてから。待ちすぎないよう 30×WIDE² 秒で打ち切る
    const sallyAt = [];
    const sallyGo = () => { const fs = sallyAt.splice(0); for (const f of fs) f(); };
    if (NEW15) {
      const t0 = rt.t, lim = 30 * WIDE * WIDE;
      const poll = () => {
        if (F.ending || F.step !== 10 || F.sakonDown) return;
        let n = 0;
        let men = 0;
        for (const g of rt.army.groups) if (g.team === 0 && g._k06Home && alive(g)) { let m = 0; for (const u of g.units || []) if (u.alive && !u.gone && near(u.pos, SAKON_FRONT, 55)) m++; if (m >= (K1216F ? 6 : 1)) n++; men += m; }
        if (K1216F) for (const g of [F.ii, F.iiGun, F.kuroG]) if (alive(g)) for (const u of g.units) if (u.alive && !u.gone && near(u.pos, SAKON_FRONT, 55)) men++;
        if (n >= 2 && (!K1216F || men >= 20) || rt.t - t0 >= lim) sallyGo(); else rt.after(2, poll);
      };
      rt.after(WIDE > 1 ? 4 : 30, poll);
    } else rt.after(0, sallyGo);
    sallyAt.push(() => { if (F.ending) return; for (const g of F._fj || []) if (g && g._fujinRow === '石田 後備え' && alive(g)) sallyOut(g, (g._fjR?.z ?? -171) > -176 ? 10 : -10); });
    //   描かずの数え（_k06_k492j.mjs・⑩へ跳ぶ）で、二つは⑩で一度も立たなかった（携帯は取っておきの列 _fjPend に入ったまま本物の数が埋まり、
    //   PC は始めに本人の 260m の外で表から落ちる）→⑩に入った時、立っていない方を列から抜いて、枠を空けてから石田の旗の本物の備として
    //   柵の後ろ（fujin_layout.js の skW5・skW6 と同じ所）に立て、柵の口へ打って出させる
    const pend = F._fjPend || [];
    for (const r of [{ name: '石田の後ろの備', ...A(-392, -140) }, { name: '島左近の後備え', ...A(-392, -212) }]) {
      if ((F._fj || []).some((g) => g && g._fjR?.name === r.name && alive(g))) continue;
      room(rt, TOUCH ? 16 : 30);
      const g = foe(rt, r.name, { x: r.x, z: r.z }, [{ type: 'samurai', n: TOUCH ? 4 : 8 }, { type: 'ashigaru', n: TOUCH ? 12 : 22 }], ISHIDA, { order: 'hold', aggro: 20, seekRange: 24, width: 16, facing: Math.PI / 2, ...(K1214SK ? { queue: 'foot', onFull: (h) => fit(rt, h) } : {}) });
      sallyAt.push(() => { if (!F.ending) sallyOut(g, r.z > -176 * WIDE ? 10 : -10); });
    }
    if (pend.length) F._fjPend = pend.filter((q) => !q || q.row !== '石田 後備え');
    // 12/14 02 UTC クラウドか：左近の隊・石田の鉄砲衆を一コマ二人ずつ組む時、⑩の始めの人数（c10N＝崩れの物差し・討ち取りの数え）は揃い切った所で数え直す
    //   （前の回の k1214sk は将と侍だけの数で c10N を決めていた）。揃う前に討たれた者は引いて数えない
    let c10Q = (K1214SK ? 1 : 0) + (K1214GQ ? 1 : 0);
    const c10Full = () => { if (--c10Q === 0 && F.step === 10) F.c10N = Math.max(F.c10N || 0, nOf(F.sakonG, F.sakonGun)); };
    // 左近は柵の口の内で槍を揃え、鉄砲衆は柵の陰から撃つ。左近本人は討たせない（黒田の鉄砲で退く）
    F.sakonG = foe(rt, '島左近の隊', { x: GAP.x - 8, z: GAP.z }, [{ type: 'busho', n: 1, o: { name: '島左近', invuln: true, mustLive: true, onWound: () => {}, horse: false } },
      { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 14 }], ISHIDA, { morale: 95, noRout: true, aggro: 22, seekRange: 26, formation: 'column', colW: 2, noAI: true, historicalOrders: true, stay: true,
        ...(K1214SK ? { queue: 'foot', onFull: (h) => { sakonBuff(h); fit(rt, h); c10Full(); } } : {}) });
    // 12/10 クラウドさ（renraku 12/09 kaito 関ヶ原「島左近の隊は強い」）：左近の手の侍・足軽は命を1.6倍・一撃を1.25倍に
    //   （数は増やさない＝重さは同じ。名のある将と本人は触らない）。黒田の鉄砲で左近が退くまで、槍だけでは崩れにくい。?k06sakon=0 で前
    sakonBuff(F.sakonG);
    // 柵を横陣のまま横切らず、二列で虎口を抜けてから野の持ち場で槍を揃える。
    goAttack(F.sakonG, SAKON_FRONT, 22, 26);
    const sallyArrive = F.sakonG.onArrive;
    F.sakonG.onArrive = (g) => { sallyArrive(g); g.formation = 'yari'; g.width = 14; };
    F.sakonGun = foe(rt, '石田の鉄砲衆', { x: FENCE_X - 7, z: GAP.z - 18 }, [{ type: 'gun', n: 8 }, { type: 'ashigaru', n: 4 }], ISHIDA, { order: 'hold', morale: 90, aggro: 30, seekRange: 40, width: 14, noAI: true, historicalOrders: true, stay: true,
      ...(K1214GQ ? { queue: 'foot', onFull: (h) => { fit(rt, h); c10Full(); } } : {}) });
    // 12/27 K1227GC（act bot 0216-2＝725秒 倒れた：⑩の柵の段で命の満ちた本人へ、石田の鉄砲衆が一m 余りから一発四十を一秒に二つ＝98→0）
    //   →石田の鉄砲衆の本人への弾は、命が満ちていても一発の止めを 0.6（二十一）に。二発では倒れず退く間が残る（数・寄る数・味方への弾は同じ・?k1227gc=0 で前）
    if (K1227GC && F.sakonGun) F.sakonGun.gunCapPlayer = 0.6;
    F.c10N = nOf(F.sakonG, F.sakonGun);
    // 朝から石田を攻め続けた黒田の手（鉄砲衆を連れる）が本人の脇に並ぶ
    F.kuroG = ally(rt, '黒田長政の手', { x: SAKON_FRONT.x + 34, z: SAKON_FRONT.z - 12 }, [{ type: 'samurai', n: 3 }, { type: 'gun', n: 5 }, { type: 'ashigaru', n: 8 }], KUR, { order: 'attack', aggro: 26, seekRange: 34 });
    // 福島は宇喜多の跡に残す（柵の線の西へ回らせると柵に詰まって動けない＝act bot 1008秒）
    for (const g of [F.kuroG, F.kato]) if (alive(g)) goAttack(g, { x: SAKON_FRONT.x + 6, z: SAKON_FRONT.z + (g === F.kato ? -16 : 0) }, 26, 34);
    kuroYoko.start(rt, F, { ally, KUR, front: SAKON_FRONT, fenceX: FENCE_X });   // 黒田の鉄砲衆が横の丘へ（?k06yoko=0 で前）
    // 12/05 iMac K749（kaito「関ヶ原、全然天王寺レベルじゃない・兵もいない」）：描かずの数えで⑩の 900秒、本人の四十m 内に兵1・八十m 内8＝
    //   本人は笹尾山の麓へ馬で一人野を行き、一番大きい味方（井伊の手 48・鉄砲衆 46）は天満山の麓（⑨の場）に二百m 余り残っていた（写真 docs/status/k749/k06_m_900.jpg）。
    //   井伊の二隊も本人と同じ柵の東の野へ進める（黒田・加藤の後ろ・柵の東に縛る・槍は浅く・鉄砲衆は後ろで待つ）。数と強さは同じ
    this.toSasao(rt);
    // 寝返った兵も中央の追撃を終え、柵の東の野へ進む。古い攻撃先に残して敗走兵を追わせない。
    for (const g of [F.kobaG, F.wakiG]) if (alive(g)) {
      g.focus = null; g.path = null;
      for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; u.aiT = 0; }
      goAttack(g, { x: SAKON_FRONT.x + 20, z: SAKON_FRONT.z + (g === F.wakiG ? 24 : 40) }, 26, 34);
      // 11/18 クラウド k06 持ち主：攻めの味方は持ち場を今いる所へ寄せ続けるので、脇坂の兵が柵を越えて石田の本陣の幕の外まで寄り、塀の前で二十秒立った（act bot 1260秒 (-406,-201)）。
      //   柵の東の野に縛る（ai.js の loose から外す。持ち場から四十五歩までは打って出る）
      g.guard = true;
    }
    rt.marker('foe', () => (K1212MK ? pin10(rt) : alive(F.sakonG) ? F.sakonG.center() : GAP), '島左近の隊', { red: true, group: F.sakonG });
    rt.after(6, () => rt.say('黒田長政', '島左近が出てくるぞ。鉄砲を揃えて待て！', 3.5));
    rt.after(14, () => rt.say('島左近', 'かかれ、かかれぇっ！　石田の陣に一兵も入れるな！', 3.5));
    rt.after(24, () => rt.say(nm(rt), '鬼の左近……あの声だけで足がすくむ', 3));
    if (SAKON_STRONG) rt.after(40, () => alive(F.sakonG) && !F.sakonShot && rt.say('黒田長政', '左近が手の者は一人で三人に当たるぞ。槍だけで押すな、鉄砲を待て！', 3.5));
  },
  // 11/18 夜50-20：押し合う段で本人の二十二歩内に敵のいない間が十秒続けば、敵の陣から新手が本人へ打って出る（段ごとに三度まで・段の数えには入れない）
  //   ⑩：描かずの通しで260秒のうち147秒、本人のそばに敵がいなかった（左近の手は黒田・加藤・小早川に先に削られる。act bot「斬り合う相手が少なくて退屈」）。史実でも石田の陣は柵の内から何度も打って出た
  //   ⑦：藤堂・京極の陣前で 269秒のうち118秒が空き。平塚・戸田の手は寝返りまで何度も押し寄せた（大谷勢は小早川を一度押し返したほど強い）
  // 12/23 17:30 UTC クラウド k06 持ち主（台帳 14:35 の [未]・描かずの足跡 _k06_s4probe 420 150：④⑤の「明石の槍の手」は 2/2 で生まれ、前線の取り分けは 0〜3 人で外せる兵が無かった＝
  //   上限 150 を埋めているのは筋書きの組）→本人へ打って出る新手（quietSally）だけは共通の capKeep で書いた人数まで出す（一度きり・遠い前線の兵は zenmen.yieldRoom で外す）。上限の数は変えない。?k1223qk=0 で前
  quietSally(rt, dt, step) {
    rt.flags._qsKeep = K1223QK;
    try { return this.quietSally0(rt, dt, step); } finally { rt.flags._qsKeep = false; }
  },
  quietSally0(rt, dt, step) {
    const F = rt.flags, P = rt.player.u.pos, me = rt.player.u.team;
    let foeNear = false;
    // 11/18 16:10 クラウド k06 持ち主：⑦で大谷の兵が二十歩の外を行き来するだけで寄らず、本人が陣前の印に百十秒立って討ち取り1（act bot 1556：518〜630秒 速0）。
    //   ④⑤⑦は、槍の届く十四歩内に敵がいない時を「空き」と数える（⑨⑩⑪は前のまま二十二歩）。脇を歩いて過ぎるだけの隊（move）の兵は六歩内だけ数える（act bot 1614：⑦で十四歩内を move の兵が行き来し百四十秒速0）
    const R = step === 4 || step === 5 || step === 7 || step === 8 ? 14 : 22;
    // 12/05 13:05 クラウド k06 持ち主（描かずの足跡 _k06_e80 405 480：⑦ 448〜474秒 本人の三十m 内の敵1〜2＝前の手の残り一・二人がいる間は空きと数えず、
    //   次の新手は見えない百六十m に出て三十秒歩いた）→⑦は十四歩内の敵が四人以下なら空きと数える（前の手が痩せた所で次が歩き出す。度数・強さは同じ）
    // 12/05 21:00 クラウド k06 持ち主（描かずの足跡 _k06_s7trace 790 640：⑧の新手は K712 で百三十〜百六十m 先に出て三十六秒歩く。前の手が痩せて逃げてから
    //   空き十秒を待って出すので、722〜764秒の四十秒 本人の二十五m 内の敵0）→⑧も⑦と同じく十四歩内の敵が四人以下なら空きと数え、空きは五秒で出す（度数・強さは同じ）
    const nNeed = step === 7 || step === 8 ? 5 : 1; let nN = 0;
    for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== me && !u.fleeing && !u.civ && !u.invuln && !u.noTarget && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < (R === 14 && u.group?.order === 'move' ? 6 : R) && ++nN >= nNeed) { foeNear = true; break; }
    const k = 'qs' + step;
    const S = F[k] || (F[k] = { quiet: 0, n: 0, groups: [] });
    // 11/29 06:15 クラウド k06 持ち主（描かずの足跡 _k06_s5dbg：⑤の明石の槍の手が百二十五m 先に出た四秒後、depth_reserve の pruneFar に一人残らず外されていた）：
    //   pruneFar は flags の組・組の並びだけを筋書きの組と見て外さない。打って出る組の並びも flags に直に置いて、本人へ寄る途中で消さない
    if (!F[k + 'g']) F[k + 'g'] = S.groups;
    // 12/05 07:05 クラウド k06 持ち主（描かずの足跡 _k06_s7qs 630 420：⑦の新手は見えない百〜百二十五m 先に出て本人へ歩くが、四十五〜六十m 手前で止まって削られ、
    //   残りは逃げて二百m へ離れた。427〜552秒 本人は線の上で討ち取り19のまま・十四歩内に敵0）→⑦の新手は出て六秒後から三秒ごとに今の本人の所へ行き先を付け直し、
    //   途中の組み合いで止まらず本人の八歩まで歩き通させる（着いたら今まで通り攻める。数・強さ・出す度数は変えない）
    //   十六m 内へ来たら着いたとみなして攻めに替える（八m の着きを待つと十m で歩きのまま止まる組があった）
    // 12/05 08:20 クラウド k06 持ち主（描かずの足跡 _k06_s8g 640：⑧の新手三つは百〜百二十五m 先に出て、間の味方に削られ逃げた。本人は線の印に147秒立ち討ち取り0＝act bot 0743 二本とも⑧ 討0）
    //   →⑧の新手も⑦と同じく本人の所へ行き先を付け直す（数・強さ・度数は同じ）
    // 12/05 13:55 クラウド k06 持ち主（描かずの足跡 _k06_s7trace.mjs 740 660：⑧の新手は百四十m 先に出て要は毎秒3.9m で寄るが、兵は途中の味方と斬り合い（十五人のうち七〜八人が的持ち）
    //   要から六十〜八十m 遅れ、本人の十四歩に来ないまま 687〜748秒 本人の討ち取り0）→⑦⑧の新手は本人の三十m に入るまで途中の味方と斬り合わず歩き通す（noEngage）。三十m 内で外す
    // 12/05 16:05 クラウド k06 持ち主（act bot 1541 二本とも⑪ 討0・描かずの足跡 _k06_e80 1500 1100：⑪の「島津の殿」「先駆け」は見えない百二十五m 先に出て
    //   五秒で崩れ（間の旗本・味方の鉄砲に削られ）本人へ届かず、1255〜1487秒 本人の三十m 内の敵0〜1・討ち取り1）→⑪の本陣の前の新手も⑦⑧と同じく歩き通させる（数・強さ・度数は同じ）
    if (step === 7 || step === 8 || step === 11) for (const g of S.groups) {
      // 同じ足跡で noEngage だけでは、間の味方が斬りかかって十四人のうち十一人が的持ちのまま足が止まった→三十m の外の間は兵を的にもさせない（u.noTarget・自分で立てた物だけ戻す）。要が本人の十二m に着いたら兵が遅れていても外す（印が相手を見つけられるように）
      // 12/05 19:05 クラウド k06 持ち主（描かずの足跡 _k06_e80 1000：⑦ 447〜543秒 新手の兵が本人の四〜十六m にいても組の真ん中が三十m より遠く、
      //   組ごと的にならないまま本人の討ち取り21で止まり、九十秒後に崩れて逃げた）→的にしないのは三十m より遠い兵だけ（一人ずつ）。一番近い兵が二十m に来たら着いたとみなす（⑧で十六〜十七m に二十秒止まった）
      if (alive(g) && g._qsT != null) { const mv = g.order === 'move' && dist(g.anchor, P) > 12 && dist(g.center(), P) > 30; g.noEngage = mv; for (const u of g.units) if (u.alive && !u.name) { const far = mv && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 30; if (far && !u.noTarget) { u.noTarget = true; u._k06NT = true; } else if (!far && u._k06NT) { u.noTarget = false; u._k06NT = false; u.target = null; } } }
      // 12/05 19:55 クラウド k06 持ち主（描かずの足跡 _k06_s8near 790 625：⑧の新手は hiddenSpot で見えない百六十m 先に出て、本人の三十m に来るまで三十五秒歩いた。
      //   三度の新手で百秒余りが歩きの間＝⑧ 討ち取り3）→本人の五十五m より遠く画面に見えない兵は毎秒七m、見える所でも四十m より遠ければ毎秒二m 足して駆けさせる（数・強さ・度数は同じ）
      // 12/19 23:30 クラウド k06 持ち主（18:15 の照らし・22:25 の足跡：⑫の陣場野への四百七十m・百五十秒の道で本人の十二m 内の敵0）：道の先駆け（far・_k06Drift）は
      //   本人の後ろの見えない所に出て、毎秒三m で歩く本人を同じ足で追い、届かないまま⑫の始めの十五秒で三度を使い切っていた→この追いつきを far の組にも効かせる（本陣の前の手は今まで通り・?k1219s12=0 で前）
      // 12/25 23:50 UTC クラウド k06 持ち主（描かずの足跡 pos2：⑪の始めに本陣の前へ瞬き移しした後、本陣の前の新手（島津の先駆け・殿）は spawn_sight で見えない八十〜百四十m 先へずらされ、
      //   859〜951秒の九十秒 本人の二十m 内に着かず討ち取り1）→本人が本陣の前（四十五m 内）にいる間は、本陣の前の手にも同じ追いつきを効かせる（数・強さ・度数は同じ・?k1225qc=0 で前）
      //   ただし四つが一度に着くと本人の二十m 内が二十人を超え、命 100→4 で受けに回り討てなかった（pos4）→本人の二十m 内の敵が六人より少ない間だけ寄せる
      if (K1225QC && step === 11 && S._n20t !== rt.t) { S._n20t = rt.t; let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== me && !u.fleeing && Math.abs(u.pos.x - P.x) < 20 && Math.abs(u.pos.z - P.z) < 20 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 20 && ++n >= 6) break; S._n20 = n; }
      const chase = step !== 11 || K1219S12 && g._k06Drift || K1225QC && near(P, HOLD5, 45) && S._n20 < 6;
      if (alive(g) && g._qsT != null && g.order === 'move' && chase) {   // 兵だけ寄せると要（anchor）の並びへ引き戻されるので、要も同じだけ寄せる
        const ax = P.x - g.anchor.x, az = P.z - g.anchor.z, AL = Math.hypot(ax, az);
        const fa = K1226QN && step === 11 && !F.shiEngaged ? 18 : 40;   // 12/26 K1226QN：兵だけ十八m まで寄せても要が四十m に残り、並びへ引き戻された（pos5：五十一m→三十四m に二十四秒）
        if (AL > fa) { const s = Math.min(AL - fa, (AL > 55 && !seenSpot(rt, g.anchor.x, g.anchor.z, 4) ? 7 : fa < 40 ? 4 : 2) * dt); g.anchor.x += ax / AL * s; g.anchor.z += az / AL * s; }
      }
      if (alive(g) && g._qsT != null && g.order === 'move' && chase) for (const u of g.units) {
        if (!u.alive || u.gone) continue;
        const dx = P.x - u.pos.x, dz = P.z - u.pos.z, L = Math.hypot(dx, dz);
        // 12/26 05:10 UTC クラウド k06 持ち主（描かずの足跡 pos3・pos4：⑪の始め、四つの先駆けは四十m で寄せが止まり三十三〜四十五m を島津の本隊と同じ足で歩き、
        //   本人は 1000〜1053秒・899〜944秒の五十秒 敵0 のまま立ち、島津と一度に四十人が着いて受けに回り⑪ 討0〜1）→島津と組む前の⑪だけ、寄せは本人の十八m まで（?k1226qn=0 で前）
        const fl = K1226QN && step === 11 && !F.shiEngaged ? 18 : 40;   // 見える所の足し（毎秒二m）も四m に（pos7：五十二m→十九m に二十秒・島津の着く十四秒前にやっと着いた）＝島津の先駆けが駆けて来る
        if (L <= fl) continue;
        const s = Math.min(L - fl, (L > 55 && !seenSpot(rt, u.pos.x, u.pos.z, 1.5) ? 7 : fl < 40 ? 4 : 2) * dt), nx = u.pos.x + dx / L * s, nz = u.pos.z + dz / L * s;
        if (rt.world?.walkable?.(nx, nz) === false) continue;
        u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world?.heightAt?.(nx, nz) ?? u.pos.y;
      }
      if (alive(g) && rt.t - (g._qsT ?? rt.t) > 6 && g.keepMoveOrder && g.order === 'move' && (dist(g.center(), P) <= 16 || g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) <= 20))) g.onArrive?.(g);
      else if (alive(g) && rt.t - (g._qsT ?? rt.t) > 6 && !(g._k06Re > rt.t) && dist(g.center(), P) > 16) {
        g._k06Re = rt.t + 3; g.keepMoveOrder = true; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.arriveRadius = 8;
        g.onArrive = (q) => { if (!alive(q)) return; q.keepMoveOrder = false; q.noEngage = false; for (const u of q.units) if (u._k06NT) { u.noTarget = false; u._k06NT = false; } q.order = 'attack'; q.aggro = 30; q.seekRange = 40; q.onArrive = null; };
      }
    }
    S.quiet = foeNear ? 0 : S.quiet + dt;
    // 12/27 00:30 UTC クラウド k06 持ち主 K1227HS（act bot 携帯 0011＝1091秒 印「行き先」に着いて六秒、任務札も台詞も変わらず敵も来ない：前の先駆けが二十m の外を歩く間は次を出さない K1226QN で空いた）
    //   →⑪で受ける所の十m 内に初めて着いた時、一度だけ井伊の声で島津が来る事を告げる（敵の数・時計は同じ・?k1227hs=0 で前）
    if (K1227HS && !F._hsSaid && step === 11 && near(P, HOLD5, 10)) { F._hsSaid = true; rt.say('井伊直政', '島津が来るぞ！　ここで踏みとどまり、退き口を受けよ！', 3); }
    // 11/19 05:50 クラウド k06 持ち主：④で印（宇喜多先手前）に着いて六秒、敵も台詞も無かった（act bot 0538・160秒 ★★・④の討ち取り1）→④⑤は空き五秒で明石の槍の手が打って出る
    // 11/19 07:55 クラウド k06 持ち主：⑪で島津と受け合いを始めた後、印「島津義弘」に着いても六秒なにも起きない★★が二度（act bot 0739：1474・1493秒）。
    //   受け合いの後は前の三度とは別に、空き五秒で島津の殿の手が本陣の前（十四歩）へ斬り込む（三度まで。受けの時計と段送りは変えない）
    if (step === 11 && F.shiEngaged) {
      if (S.quiet <= 5 || (S.e || 0) >= 3 || F.ending || !near(P, HOLD5, 45)) return;
      S.quiet = 0; S.e = (S.e || 0) + 1; room(rt, 10);
      const c = alive(F.shima) ? F.shima.center() : { x: HOLD5.x - 30, z: HOLD5.z }, L = Math.max(1, dist(c, P)), k = Math.min(18, L * 0.5);
      const g = foe(rt, '島津の殿', { x: P.x + (c.x - P.x) / L * k, z: P.z + (c.z - P.z) / L * k }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], SHIMA, { morale: 95, aggro: 14, seekRange: 16, width: 8 });
      if (!g) { if (K1212QS) S.e--; return; }
      g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g._noShed = true;   // ⑦⑧と同じく本人へ歩く間に外さない（12/05 20:50）
      goAttack(g, P, 14, 16); g._qsT = rt.t; S.groups.push(g);
      rt.say('島津の兵', ['殿の背を守れ！　ここで食い止めよ！', '退くな！　一歩も通すな！', '島津の意地を見せよ！'][S.e - 1], 3);
      return;
    }
    // 11/28 15:55 クラウド k06 持ち主（act bot 1547 携帯・1275秒：⑪で島津が着く前に本陣の前の印に着いて六秒なにも起きない★★）：⑪も空き五秒・四度まで先駆けが打って出る
    // 11/19 cloud-10（act bot 1401・1191秒：⑩で印「島左近の隊」に着いて六秒なにも起きない）：⑩も空き五秒で石田の新手が打って出る
    // 11/21 09:55 クラウド k06 持ち主（act bot 0939：⑩が899〜1171秒の272秒で本人の討ち取り3。三度の新手を使い切った後の百秒余りが空き）：⑩だけ五度まで
    // 12/05 03:55 クラウド k06 持ち主（act bot 0338：⑦ 416〜630秒の214秒で本人の討ち取り0。描かずの足跡 _k06_s7trace.mjs：三度の新手を
    //   ⑦の始めの四十秒で使い切り、470〜553秒の八十秒余り本人の十四歩内に敵0・空きの時計81秒）→⑦だけ六度まで（空き十秒は同じ。寝返りで止む）
    if (S.quiet <= (step === 4 || step === 5 || step === 8 || step === 9 || step === 10 || step === 11 ? 5 : 10) || !(K1212FW && step === 10 && F.flipWait) && S.n >= (step === 10 || step === 7 ? (step === 7 ? 6 : (K1211SK && (F.sakonShot || K1212QS) && !F.otaniDown ? 9 : 5)) : step === 5 && K1212UK ? 8 : step === 9 || step === 4 || step === 5 || step === 11 ? 4 : 3) || F.ending || step === 10 && F.sakonDown || step === 7 && F.turned || step === 8 && F.otaniDown || step === 9 && F.westDown || step === 11 && !alive(F.shima)) return;
    if (step === 11) {   // ⑪：島津の先駆けが本隊の脇から本人へ斬りかかる（島津は福島・井伊の手の中を斬り抜けて東へ駆けた）
      // 11/18 クラウド k06 持ち主：前は島津の本隊の脇に出して本人を広く追わせ、本人が本陣を離れて⑪が189→442秒に延びた。
      //   本人が本陣の前（三十歩内）にいる時だけ、本人から二十歩先（島津の来る側）に出し、本陣の前（十四歩）へ斬り込ませる。受けの場を離れさせない
      // 11/18 14:55 クラウド k06 持ち主：笹尾山の柵から本陣の前まで本人が二百五十歩を八十秒、敵の六十歩内に入らず歩いていた（描かずの足跡）。
      //   本陣から五十歩より遠い間は、本人の二十歩先（本陣の側）に先駆けを二度まで出し、本陣の方へ進ませる（本人を本陣から引き離さない）
      if (!near(P, HOLD5, 50)) {
        // 11/21 k365-cloud-42（act bot 足跡：⑪の始め 1222〜1314秒の九十秒、本人の三十m 内に敵 0）：先駆けは本陣へ駆けて本人から離れ、本人は一人で歩いていた。
        //   本人の行く道の二十歩先に出し、そこで構えて本人を待つ（本陣へは駆けない・本人を本陣から引き離さない）。三度まで。段の長さ・受けの時計は変えない
        if ((S.far || 0) >= 3) { S.quiet = 0; return; }
        S.quiet = 0; S.far = (S.far || 0) + 1; room(rt, 10);
        // 11/21 21:10 クラウド k06 持ち主（描かずの足跡 _k06_s11trace.mjs）：道の先（本陣の側）に出すと、本人は囲まれて斬り結びながら西（笹尾山の側）へ退き、
        //   本陣から百六十→二百六十m へ押し戻されて⑪が百秒余り延びた。先駆けは本人の後ろ（島津の来た西の側）から追いすがって斬りかかる。
        //   斬り結んで退く向きが本陣の方になり、構えの場も本陣の方へずれていく（下の _k06Drift）
        const L = Math.max(1, dist(HOLD5, P)), k = -14;
        const g = foe(rt, '島津の先駆け', { x: P.x + (HOLD5.x - P.x) / L * k, z: P.z + (HOLD5.z - P.z) / L * k }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], SHIMA, { morale: 95, aggro: 12, seekRange: 14, width: 8 });
        if (!g) { if (K1212QS) S.far--; return; }
        g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g._noShed = true;   // ⑦⑧と同じく本人へ歩く間に外さない（12/05 20:50）
        // 12/20 00:50 UTC クラウド k06 持ち主（act bot 携帯 0036：k1219s12 で先駆けが本人に追いつくようになり、後ろから八人が一度に着いて命100→13 を二秒で削り倒れた〔1364秒〕）
        //   →本人の後ろから追いつく先駆けの本人への刃は 0.3→0.2（数・度数は同じ・?k1219s12=0 で前）
        if (K1219S12) g.dmgMultPlayer = 0.2;
        // 12/05 16:20 クラウド k06 持ち主（同じ足跡：この先駆けは見えない百四十〜二百m 先に出て、構えの場をそこ（g.center()）に取ったまま動かず、本人は二百五十m を一人で歩いた）
        //   →⑦⑧と同じく本人の所へ歩き通させてから斬りかかる（_qsT。数・強さ・度数は同じ）
        g.order = 'hold'; g.anchor = g.center(); g.aggro = 16; g.seekRange = 18; g._k06Drift = true; g._qsT = rt.t; S.groups.push(g);
        rt.say('島津の兵', ['道を開けい！　島津の通るぞ！', '殿の前を塞ぐ者は斬れ！', '退き口を開けよ！　押し通る！'][S.far - 1], 3);
        return;
      }
      if (!near(P, HOLD5, 30)) { S.quiet = 0; return; }
      // 12/26 同じ足跡：空き五秒ごとに四つを二十五秒で出し切り、皆が遠くを歩く間に島津と重なって着いた→前の先駆けが本人の二十m の外を歩く間（出て二十五秒まで）は次を出さない（⑦⑧と同じ形・?k1226qn=0 で前）
      if (K1226QN && !F.shiEngaged && S.groups.some((g) => alive(g) && rt.t - (g._qsT ?? -1e9) < 25 && g.units.every((u) => !u.alive || u.gone || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 20))) { S.quiet = 0; return; }
      S.quiet = 0; S.n++; room(rt, 10);
      const c = F.shima.center(), L = Math.max(1, dist(c, P)), k = Math.min(20, L * 0.5);
      // 12/26 05:25 UTC クラウド k06 持ち主（K1226QN の後の act bot 0512×2：一つ目の先駆けは島津の二十秒前に本人の四m に着くが、八人が一度に寄り本人は受けに回り⑪ 討0）
      //   →島津と組む前の先駆けは四人（侍一・足軽三）の小さな波で一つずつ寄せる（?k1226qw=0 で前）
      const w4 = K1226QW && !F.shiEngaged;
      const g = foe(rt, '島津の先駆け', { x: P.x + (c.x - P.x) / L * k, z: P.z + (c.z - P.z) / L * k }, w4 ? [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }] : [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], SHIMA, { morale: 95, aggro: 14, seekRange: 16, width: 8 });
      if (!g) { if (K1212QS) S.n--; return; }
      g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g._noShed = true;   // ⑦⑧と同じく本人へ歩く間に外さない（12/05 20:50）
      goAttack(g, HOLD5, 14, 16); g._qsT = rt.t; S.groups.push(g);
      rt.say('島津の兵', ['チェストォ！　前を塞ぐ者は斬り捨てよ！', '殿の御前を開けよ！', '一人も生きて帰らぬ覚悟じゃ！'][S.n - 1], 3);
      return;
    }
    // 12/05 05:45 クラウド k06 持ち主（描かずの足跡 _k06_s7trace.mjs 600 380：522〜553秒に新手が四つ続けて出た。百m 先から歩く間を空きと数えたため。
    //   559秒から本人の二十歩内に敵25〜35・味方0 で南へ五十m 押された）→⑦は前の新手が本人から二十歩より遠くに生きている間（出て三十秒まで）は次を出さない
    if ((step === 7 || step === 8) && S.groups.some((g) => alive(g) && rt.t - (g._qsT ?? -1e9) < 30 && dist(g.center(), P) > 20)) { S.quiet = 0; return; }
    S.quiet = 0; S.n++; room(rt, 16);
    const ten = step === 10, nine = step === 9, uk = step === 4 || step === 5;
    // 11/18 16:00 クラウド k06 持ち主：④で宇喜多の二番手が崩れて退くと、本人が空の印（宇喜多先手前）に七十秒立ち尽くし、④の討ち取り0（act bot 1551：137〜207秒 敵0〜2・速0）。
    //   ④⑤も十秒空けば、天満山の麓（宇喜多の陣の側）から明石の手の槍が打って出る（史実でも宇喜多は福島を押し返し、前半は崩れなかった）
    if (uk) {
      // 12/12 mini JPjoy t57（kaito 12/12 写真 sekigahara_1212_empty_shards：⑤「宇喜多の先手を天満山の麓へ押し返す」で本人の丘に兵がほとんどいない）：
      //   本人が宇喜多先手前から四十五m より離れていても、本人から二十八m 先（天満山の側）に十八人の塊で出す（⑤は八度まで）。数は上限の内（room）。?k1212uk=0 で前
      const far5 = K1212UK && step === 5 && !near(P, UKITA_F, 45), Lk = Math.max(1, dist(UKITA_H, P));
      const at = far5 ? { x: P.x + (UKITA_H.x - P.x) / Lk * 28, z: P.z + (UKITA_H.z - P.z) / Lk * 28 } : { x: UKITA_F.x - 24, z: UKITA_F.z + (S.n - 2) * 10 };
      if (K1212UK && step === 5) room(rt, 6);
      const g = foe(rt, '明石の槍の手', at, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: K1212UK && step === 5 ? 15 : 10 }], UKITA, { morale: 95, aggro: 30, seekRange: 40, formation: 'yari', width: 12 });
      // 11/29 02:10 クラウド k06 持ち主（act bot 0200 携帯 mem=4・④161秒 印に着いて六秒なにも起きない★★）：上限で組が出せない時も数だけ使い、台詞も敵も無いまま尽きた→出せなければ数えない（五秒後にまた試す）。⑤へ移す戦いの長さも四十→二十五秒に
      if (!g) { S.n--; return; }
      g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g._noShed = true;
      goAttack(g, P, 30, 40); S.groups.push(g);
      // 11/19 cloud-10（act bot 1353・314秒：⑤で三度の打って出を使い切った後、印「宇喜多先手前」に着いて六秒なにも起きない）：④⑤も四度まで
      rt.say('宇喜多の兵', ['福島の後ろに付いた者を討て！', '明石さまの槍、もう一度かかれ！', '宇喜多の陣へは一歩も寄せるな！', '児の字の旗の前で退くな！　押し返せ！'][S.n - 1], 3);
      return;
    }
    // ⑨：天満山の林（麓の西）から宇喜多の旗本の残りが踏みとどまって打って出る（明石全登の手は最後まで戦った）
    //   11/18 クラウド k06 持ち主：三度出しても麓の三十歩内の空きが 40/186秒残った（描かずの通し）。⑨だけ四度まで
    // 12/05 08:30 クラウド k06 持ち主（_k06_s7g 626〜790：⑧の新手は百m 先の大谷の陣前から歩く間に間の味方に削られ、本人の所へ着くのは騎馬一騎だけ・⑧ 討ち取り2）
    //   →⑧は大谷の陣前の向きへ本人から四十五m（霧の残りと味方の列の陰）に出す。⑦は前のまま
    // 12/05 09:15 クラウド k06 持ち主（描かずの足跡 _k06_s7probe 640 340：⑦ 396〜630秒で本人の六m 内に敵0 が 485〜529・538〜570秒ほか＝
    //   新手は大谷の陣前（百m 余り先）に出て二十秒余り歩くので、空き十秒＋歩き二十秒が一度ごとに空いた）→⑦も⑧と同じく本人から四十五m に出す（数・強さ・度数は同じ）
    const L8 = step === 8 || step === 7 ? Math.max(1, dist(OTANI_FRONT, P)) : 0, k8 = Math.min(45, L8 * 0.6);
    const at = ten ? { x: GAP.x + 6, z: GAP.z + (S.n - 2) * 8 } : nine ? { x: CENTER9.x - 26, z: CENTER9.z + (S.n - 2) * 12 }
      : step === 8 || step === 7 ? { x: P.x + (OTANI_FRONT.x - P.x) / L8 * k8, z: P.z + (OTANI_FRONT.z - P.z) / L8 * k8 + ((S.n - 1) % 3 - 1) * 6 }
      : { x: OTANI_FRONT.x - 10, z: OTANI_FRONT.z + ((S.n - 1) % 3 - 1) * 10 };
    const g = foe(rt, ten ? '石田の新手' : nine ? '宇喜多の旗本' : '平塚・戸田の新手', at, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 10 }], ten ? ISHIDA : nine ? UKITA : OTANI_LK, { morale: 90, aggro: 30, seekRange: 40, formation: 'yari', width: 12 });
    if (!g) { if (K1212QS) S.n--; return; }
    // 12/05 20:50 クラウド k06 持ち主（描かずの足跡 _k06_s7trace 790 620：⑧の新手は百二十五m 先に出て十四人→八十一m で十四・六十六m で九・五十m で四と、
    //   斬り合わずに歩く間に減った＝本人から遠く斬り合っていない組として shedFar に名の無い兵を外されていた。本人の十m に着いたのは一人・⑧ 討ち取り0）
    //   →④⑤の明石の手と同じく、本人へ歩く⑦⑧の新手は外さない（_noShed。数・強さ・度数は同じ）
    // 12/05 21:10 クラウド k06 持ち主（同じ足跡：⑧の新手十四人が本人の十m に着くと、本人の十m 内の味方 45〜54 人が四割の刃でも先に九人討ち、本人は二人＝20:30 の行の残り）
    //   →⑦⑧の新手は本人でない兵の刃に三倍固い（army_combat の defMultNpc・設楽原と同じ手。本人への強さ・数・度数は同じ）
    if (step === 7 || step === 8) { g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g._noShed = true; g.defMultNpc = 3; }   // ⑦の大谷方は本人へ浅く（11/17 段7で囲まれて倒れた直しと同じ）
    // 12/19 08:05 UTC クラウド k06 持ち主（act bot 携帯 0742：⑩の 683〜765秒、柵の口の前で本人の二十五m 内に石田の新手・石田の後ろの備・島左近の隊・
    //   小西の二の手の二十〜六十人。味方は二m 内に〇人で、石田の後ろの備だけで百二十一の傷を受けて 765秒に倒れた。06:16 の 0612 も同じ所で新手に囲まれて倒れた）：
    //   ⑩の新手は本人へ半ばの刃（数・度数・味方への強さは同じ・?k1219sp=0 で前）
    if (step === 10 && K1219SP) g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.5);
    g._qsT = rt.t;
    goAttack(g, P, 30, 40); S.groups.push(g);
    const L = ten ? ['柵の内から押し出せ！　治部さまの陣を守れ！', 'まだじゃ、もう一度打って出よ！', '大一大万大吉の旗の下で死ね！', '左近さまの仇じゃ！　柵の口を返せ！', '治部さまの御陣じゃ、退くな！']
      : nine ? ['中納言さまの退き口を守れ！', '児の字の旗を倒させるな！', '明石の手、まだ残っておるぞ！', '天満山へは一歩も入れるな！']
      : ['刑部さまの前へ出よ！　藤堂の槍を押し返せ！', '平塚の手、もう一度かかれ！', '戸田の者ども、退くな！', '松尾山など当てにするな！　我らだけで押し返せ！', '刑部さまは目が見えずとも采配は確かじゃ、かかれ！', '藤堂の旗を倒せ！　あと一押しじゃ！'];
    rt.say(ten ? '石田の兵' : nine ? '宇喜多の兵' : '大谷の兵', L[S.n - 1], 3);
  },
  ally10Back(rt) {   // ⑩で四割にした味方の刃を元へ
    const F = rt.flags;
    if (!F.ally10) return;
    for (const [g, m] of F.ally10) g.dmgMult = m;
    F.ally10 = null;
  },
  // 押し合いの半ばで、黒田の鉄砲衆が横の丘から左近を撃つ（史実・菅六之助）。左近は手負いで下がり、隊は崩れかける
  sakonShoot(rt) {
    const F = rt.flags;
    if (F.sakonShot) return;
    F.sakonShot = rt.t;
    F.kShot = pk(rt); F.f10shot = F.fought10 || 0;
    if (!kuroYoko.shoot(rt, F)) rt.army.play('volley', { x: SAKON_FRONT.x + 20, z: SAKON_FRONT.z - 6 }, 1.4);   // 横の丘の黒田の鉄砲衆が放つ（居なければ前の音だけ）
    rt.say(F.yokoG && kuroYoko.ON ? '菅六之助' : '黒田の鉄砲頭', '左近じゃ！　放てっ！', 2.5);
    rt.after(3, () => rt.say('島左近', 'ぐっ……まだじゃ。退くな……！', 3));
    rt.after(7, () => { const g = F.sakonG; if (g?.leader?.alive && !g.leader.gone) rt.army.despawn(g.leader); if (alive(g)) { g.morale = 60; g.noRout = (NEW15 && !F.westDown); } rt.say('石田の兵', '左近さまが撃たれた！', 2.5); });
    if (!NEW15) return;
    rt.after(10, () => rt.say(nm(rt), 'あの左近が、名もない鉄砲で……', 3));
    // 十五分の流れ M9：家康の本陣が桃配山から陣場野へ（金扇の大馬印が動く）。石田は狼煙を上げるが、南宮山も松尾山も動かない
    rt.after(14, () => {
      if (F.ending) return;
      rt.objDone('main'); rt.obj('main', G15[8], 'main');
      rt.award((t) => t.side.push('島左近の隊を退かせた'), '島左近の隊を退かせた');
      rt.say('使番', '殿が本陣を陣場野へ進められる！　金扇の大馬印が動きましたぞ！', 3.5);
      this.advanceHonjin(rt);
      if (NORO1206 && !F._noro) { F._noro = true; noroSmoke(rt, SASAO.x - 10, SASAO.z - 14); }
    });
    if (K1216IT && F.yokoG && kuroYoko.ON) rt.after(20, () => { if (!F.ending) rt.say('黒田長政', '六之助、ようやった！　戦が済めば、そちの盃で呑むぞ', 3); });
    rt.after(26, () => { if (!F.ending) rt.say('黒田長政', '南宮山も松尾山も、まだ動かぬ……腑に落ちぬ', 3.2); });
    // 十五分の流れ M10：藤堂の陣で鉄砲が鳴る（高虎の空砲・『井伊家慶長記』）→静けさ→松尾山が下る
    rt.after(40, () => {
      if (F.ending || F.flipT) return;
      const tc = alive(F.todo) ? F.todo.center() : TODO_P; rt.army.play('volley', { x: tc.x, z: tc.z }, 1.0);
      rt.say('使番', '南の藤堂の陣で鉄砲……？　松尾山は、動きませぬ', 3.5);
      if (K1211SK && NEW15) { F.flipWait = true; return; }   // 寝返りは本人が柵の口で斬り結んでから（上の step 10 の見張り）
      rt.after(10, () => this.flip(rt));
    });
  },
  // 十五分の流れ：大谷が崩れた後、宇喜多・小西も崩れる（柵の前から見届ける）→ M11 三成の旗本へ
  westFall15(rt) {
    const F = rt.flags;
    if (F.westDown) return;
    for (const g of [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, F.konishi, ...(F.qs4?.groups || []), ...(F.qs5?.groups || [])]) if (alive(g)) { g.noRout = false; rout(g); }
    for (const g of rt.army.groups) if (g.name === '宇喜多の新手') { g.stay = false; rout(g); }
    rt.award((t) => t.side.push('小早川の寝返りと大谷隊の最期を見届けた'), '大谷隊の最期を見届けた');
    this.westFall(rt);
    if (alive(F.sakonG)) F.sakonG.noRout = false;
    if (K1216IT) rt.after(4, () => { if (!F.ending) rt.say('使番', '島津は「小西殿が先に掛かれば横鑓を入れる」と申したが、小西殿は動かず……共に崩れ申した！', 4); });
    rt.after(10, () => {
      if (F.ending || F.sakonDown) return;
      rt.objDone('main'); rt.obj('main', G15[10], 'main');
      if (K1212MK) rt.marker('foe', () => pin10(rt), '石田三成', { red: true, group: F.mitsu });
      rt.say('黒田長政', '宇喜多も小西も崩れた！　今ぞ、笹尾山へ登れ！', 3.5);
    });
  },
  // 左近が黒田の鉄砲に撃たれて退き、柵の口が破れる → 三成が伊吹山へ落ちる → 島津の退き口
  sakonFall(rt, immediate = false) {
    const F = rt.flags;
    if (F.sakonDown) return;
    F.sakonDown = rt.t;
    this.ally10Back(rt);
    const leave = (g) => { if (g?.leader?.alive && !g.leader.gone) rt.army.despawn(g.leader); };
    leave(F.sakonG); rout(F.sakonG); rout(F.sakonGun);
    for (const g of F.qs10?.groups || []) if (alive(g)) rout(g);   // 夜50-20：柵の口から打って出た石田の新手も崩れる
    // 12/08 K824：打って出た石田の後備え（布陣の塊と⑩で立てた二つ）が崩れずに残り、⑪で本陣へ向かう本人を柵の前で囲んで倒した（広げた戦場の流し 1213秒）。柵の前の西軍は皆崩れる
    for (const g of rt.army.groups) if (g.team === 1 && alive(g) && g !== F.shima && !g.campProtected && near(g.center(), SAKON_FRONT, 120 * WIDE)) rout(g);
    const mitsuLeaves = () => {
      rt.say('使番', '治部少輔（三成）、伊吹山の方へ落ちた！', 3.5);
      if (F.mitsuU?.alive && !F.mitsuU.gone) rt.army.despawn(F.mitsuU);
      rout(F.mitsu);
    };
    if (immediate) { mitsuLeaves(); this.stage11(rt); return; }
    rt.say('使番', '柵の口が破れた！　石田の陣、崩れましたぞ！', 3.5);
    rt.after(5, mitsuLeaves);
    rt.after(9, () => this.stage11(rt));
  },
  // ⑩ 島津の退き口。朝から奥の林に構えていた島津の隊が、家康の本陣の前を突き抜ける
  stage11(rt) {
    const F = rt.flags;
    if (F.step >= 11) return;
    F.step = 11; F.s11t = rt.t;
    rt.after(2, () => { if (rt.flags.step === 11) sekiCharge(rt); });   // K467：島津の突入が一度に来る
    rt.objDone('main'); rt.unmark('foe');
    rt.award((t) => t.side.push('笹尾山の柵を破り、石田の陣を崩した'), '石田の陣を崩した');
    rt.obj('main', g15(10), 'main');   // 目標はすぐ出す（空く間があると全部済んだ扱いで閉じる）
    // 十五分の流れ M12：追いすがる井伊直政が島津の鉄砲に撃たれて落馬する（史実・直政はこの傷がもとで二年後に没した）
    if (NEW15) rt.after(55, () => {
      if (F.ending || F.step !== 11 || F.naomasaHit) return;
      F.naomasaHit = true;
      // 12/09 クラウドせ：直政が本当に島津の一発で鞍から落ちる（k06/itsuwa.js naomasaFall・?k06naomasa=0 で前の音だけ）
      if (itsuwa.naomasaFall(rt, F.ii, [F.shima, ...(F.qs11?.groups || [])])) rt.say('島津義弘', '前に来るは大将ぞ、撃ち落とせ！', 2.4);
      else { const c = alive(F.ii) ? F.ii.center() : HOLD5; rt.army.play('volley', { x: c.x - 6, z: c.z + 4 }, 1.2); }
      rt.after(1.2, () => rt.say('使番', '井伊殿が撃たれた！　落馬なされたぞ！', 3));
      rt.after(3.5, () => rt.say('井伊直政', '構うな……島津を、殿の陣へ入れるな……！', 3.2));
      rt.after(8, () => rt.say(nm(rt), '朝から共に駆けた殿が……', 2.8));
    });
    if (K1216IT) rt.after(22, () => { if (!F.ending && F.step === 11) rt.say('使番', '福島の若殿（正之）が島津を追わんとするを、梶田五郎左衛門が馬の口を取って止め申した！', 3.8); });
    // 途中再開でも本陣は歩いて進める。未着の隊をその場で移さない。
    this.advanceHonjin(rt);
    if (K1223WP && NEW15 && dist(rt.player.u.pos, HOLD5) > 250) {
      const at = A(-120, -30), sp = SHIMA_PATH[1];
      moveOrAsk(rt, at.x, at.z, Math.atan2(sp.x - at.x, sp.z - at.z), '本陣の前へ駆け戻る', { must: true });
    }
    for (const g of [F.kanamori, F.otani, F.otaniH, F.otaW1, F.otaW2, F.kobaG, F.wakiG, F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, F.mitsu, F.todo, F.hide, F.hideG, F.konishi, F.shingari, F.koniR, F.fuku, F.sakonG, F.sakonGun, F.kuroG]) KIT.markRecyclable(g);
    // 本陣の前で待ち受ける（遠くへ追って出ない）
    goAttack(F.ii, { x: HOLD5.x + 8, z: HOLD5.z - 26 }, 10, 12);
    goAttack(F.iiGun, { x: HOLD5.x + 24, z: HOLD5.z - 34 }, 20, 20);
    goAttack(F.honda, { x: HOLD5.x + 14, z: HOLD5.z + 8 }, 10, 12);
    // 島津の通り道の脇にいる金森・加藤の手は道を空ける（11/8 流し：金森の手と組み合い、島津が陣場野の百十歩手前で五分止まった）
    // 11/18 クラウド k06 持ち主：二つの手を同じ一点 (-246,14) へ寄せていたので、加藤の侍六人が金森の輪と重なって止まった（act bot 1698秒・重なり5組）。
    //   通り道に沿って十八歩ずらし、二つの手を並べて置く（道の脇からは出さない）。
    for (const [g, at] of [[F.kanamori, A(-246, 14)], [F.kato, A(-264, 14)]]) if (alive(g)) { goTo(g, at); g.aggro = 0; g.seekRange = 0; }
    // 12/24 13:45 UTC クラウド k06 持ち主（描かずの足跡 _k06_s11kill 二本：本陣の前の布陣の『金森・生駒の備』一〜三が島津の兵を 15〜25 人討ち、本人は 0。
    //   鉄砲の玉は defMultNpc を見ない）→⑪の間、その三つの備は撃たず追わず（数・居所は同じ・本陣の前の厚みは残す）。?k1224np=0 で前
    if (K1224NP) for (const g of rt.army.groups) if (g.team === rt.player.u.team && alive(g) && /^金森・生駒の備/.test(g.name || '')) { g.fire = false; g.aggro = 0; g.seekRange = 0; }
    rt.after(4, () => {
      sfx('horagai', 1);
      rt.say('島津義弘', '退くは前じゃ。家康の本陣の前を突き抜けよ！', 4);
      room(rt, 40);
      // 12/24 08時 クラウド k06（K1224SH の残り「組んだ時に十一人」）：room で空かない時は、崩れた西軍の残り（宇喜多・小西・大谷ほか）の名の無い兵を
      //   本人から遠い順に先に戦場の外へ出し、島津の三十人の枠を空ける（本人を狙う兵・本人の四十m 内・見えている七十m 内の兵は残す）
      if (K1224SH) {
        let over = realCount(rt) + 38 - Math.min(REAL_CAP, realCapOf(rt.def));
        if (over > 0) {
          const P = rt.player.u, cand = [];
          for (const g of [F.kanamori, F.otani, F.otaniH, F.otaW1, F.otaW2, F.kobaG, F.wakiG, F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, F.mitsu, F.hide, F.hideG, F.konishi, F.shingari, F.koniR, F.sakonG, F.sakonGun, F.kuroG]) {
            if (!g || !g.units || g.team === P.team) continue;
            for (const u of g.units) {
              if (!u.alive || u.gone || u.name || u.invuln || u.isStandard || u.stdHeld || u.type === 'busho' || u.target === P) continue;
              const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
              if (d < 40 || (d < 70 && seenSpot(rt, u.pos.x, u.pos.z, 1.5))) continue;
              cand.push({ u, d });
            }
          }
          cand.sort((a, b) => b.d - a.d);
          for (const { u } of cand) { if (over <= 0) break; if (drop(rt, u)) over--; }
          F._k1224shFree = cand.length;
          // 12/24 11時 クラウド k06（09:20 の残り「西軍の残りを外しても一人しか空かない」）：まだ足りない時は、本陣の前の受けの手（井伊・本多）と本人の組の外の
          //   徳川方の名の無い兵を、画面に見えていない所（本人の三十m より外）から遠い順に戦場の外へ出し、島津の枠を空ける（見えている兵・旗持ち・名のある将は残す・?k1224tk=0 で前）
          if (over > 0 && K1224TK) {
            const keep = new Set([F.ii, F.iiGun, F.honda, P.group].filter(Boolean)), mine = [];
            for (const u of rt.army.units) {
              if (!u.alive || u.gone || u.team !== P.team || u.isPlayer || u.isSub || u.name || u.invuln || u.isStandard || u.stdHeld || u.type === 'busho' || u.type === 'porter') continue;
              if (keep.has(u.group) || u.group?._capOut || u.group?.mustKeep) continue;
              const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
              if (d < 30 || seenSpot(rt, u.pos.x, u.pos.z, 1.5)) continue;
              mine.push({ u, d });
            }
            mine.sort((a, b) => b.d - a.d);
            for (const { u } of mine) { if (over <= 0) break; if (drop(rt, u)) over--; }
            F._k1224tkFree = mine.length;
          }
        }
        F._k1224shOver = over;
      }
      // 島津の隊はここで初めて林の陰から出る（朝から一日、陣を動かなかった）
      // 11/8：林の陰から野へ出た所で現す（林の奥から歩かせると、本陣の前に来るまでに三分かかった）
      // 義弘は退き口の下知で脱出する。共通の手傷退場で一人だけ先に消えないようにする。
      F.shima = foe(rt, '島津義弘の隊', K1224SH ? shimaSpot(rt) : { x: SHIMAZU.x + 106, z: SHIMAZU.z + 32 }, [{ type: 'busho', n: 1, o: { name: '島津義弘', invuln: true, mustLive: true, onWound: () => {}, horse: true } }, { type: 'busho', n: 1, o: { name: '島津豊久', horse: true } },
        ...SEKI_ARMY.shima()], SHIMA, { order: 'move', aggro: 10, seekRange: 12, morale: 100, noRout: true, width: 10, here: K1224HR, ...(K1224SK ? { capKeep: SEKI_ARMY.shima().reduce((a, e) => a + e.n, 0), _fitKeep: true, _noShed: true, noSleepFar: true } : {}) });
      if (K1224HR && F.shima) F.shima.popOk = true;   // 12/24：共通の spawn_hide（K1214edge）が西の奥の端の群れ (-618,-217) へ移し直していた。林の陰の出所のまま
      if (K1224SH) { F.shima._noShed = true; F.shima.noSleepFar = true; F._k1224shN0 = F.shima.count; }   // 遠い組の眠らせ（real_focus sleepFarFor）でも減らさない
      F.shiN = F.shima.count; F.shiK = 0;
      F.shima.speed = 4.6;   // 11/8 流し：歩みが遅く（一秒に一歩足らず）、本陣の前に来るまで四分かかっていた。駆け抜ける速さに
      // 11/8 critic60（九2・三2）：道の途中で主人公とぶつかって減り切り、陣場野へ来ないまま勝っていた。本陣の前に着くまでは討たれにくい
      F.shima.defMult = 6;
      // 11/22 00:00 クラウド k06 持ち主（act bot 2350・1383〜1387秒：⑪で島津の騎馬の将の一撃四十八が二度続き、命の満ちた本人が四秒で倒れた）：本人に当たる時だけ六割（捨て奸の七割と同じ形）
      // 11/29 02:20 クラウド k06 持ち主（中学生 bot 0200 携帯・⑪1466〜1500秒：島津の本隊に囲まれ侍29・足軽24・侍29・騎馬29 が四秒で続き倒れた）：六割→四割五分
      F.shima.dmgMultPlayer = 0.45;
      // 倍率だけでは主人公の一撃や鉄砲で尽きる。本陣へ着くまでは旗本が守る。
      for (const u of F.shima.units) { u.campProtected = true; u.noQualityLoss = true; }   // 11/21 K468 クラウドせ：本陣へ駆ける間、遠くの押し合いの損耗（army_quality は campProtected を見ない）で27→7人に溶け、義弘・豊久が一人で本陣の前に着いた（act bot：守りのまま討たれた兵 6〜8）
      F.shiI = 0;   // 野へ出た所から（道の一つ目は林の出口なので飛ばす）
      this.shimaStep(rt);
      // 11/18 17:20 クラウド k06 持ち主：本陣の前に着く前の島津は旗本に守られて討てず、印（義弘の足元）に着いても六秒なにも起きなかった（act bot 1707：1449・1470秒）。
      //   着くまでは印を本陣の前（受ける所）に立て、島津が本陣の三十歩内へ来るか受け合いが始まってから義弘を指す
      // 12/05 16:20 クラウド k06 持ち主（描かずの足跡 _k06_s11p 1330 1160：受け合いの 1239〜1304秒、本人の三十m 内に島津の兵 8〜22 なのに本人の討ち取り1。
      //   印が討てない義弘（不死身）の足元を指し続け、本人は義弘ばかり斬っていた＝act bot 二本とも⑪ 討0・1）→受け合いが始まったら、印は本人に一番近い討てる島津の兵を指す（居なければ義弘）
      rt.marker('foe', () => {
        const l = F.shima.leader?.alive ? F.shima.leader.pos : F.shima.center();
        if (!F.shiEngaged) return F.shiAt || near(l, HOLD5, 30) ? l : HOLD5;
        const P = rt.player.u.pos; let best = null, bd = 1e9;
        for (const u of F.shima.units) if (u.alive && !u.gone && !u.invuln && !u.fleeing && !u.noTarget && !u.campProtected) { const d = dist(u.pos, P); if (d < bd) { bd = d; best = u; } }
        return best ? best.pos : l;
      }, '島津義弘', { red: true, group: F.shima });
      rt.after(5, () => rt.say('福島の兵', '島津が来る！', 2.5));
      rt.after(9, () => rt.say(nm(rt), '落ちてゆくはずが……こちらへ来るぞ！', 3));
      rt.after(16, () => rt.say('本多忠勝', '島津の捨て奸じゃ。殿の陣へは一歩も入れるな！', 3.5));
    });
  },
  // 12/05 18:15 クラウド k06 持ち主（描かずの足跡 _k06_s11trace 2400：受け合いが始まった 1199〜1328秒、本人は本陣の前の印（HOLD5）に百三十秒立ち、
  //   島津の隊は四十〜六十m 西で福島・井伊と押し合い、本人の二十m 内の敵は0〜2・⑪の討ち取り0〜2。act bot 1756秒の回は⑪が五百六十七秒で討ち取り1）
  //   →受け合いの後、本人の十四歩内に討てる島津の兵がいない間は、本陣の六十m 内で本人に一番近い討てる島津の兵へ印を出す（受けの時計は今まで通り本陣の九十m 内で数える）
  shimaPin(rt, P) {
    const F = rt.flags;
    // 本陣手前で島津が止まった時は、受け合いを始められる距離へ案内する。
    const leader = F.shima?.leader;
    if (!F.shiEngaged && !F.ending && (F.shiAt || rt.t - F.s11t >= 120) && leader?.alive && !leader.gone && near(P, HOLD5, 90)) return leader.pos;
    if (!F.shiEngaged || F.ending || !near(P, HOLD5, 80)) return HOLD5;
    const ok = (u) => u.alive && !u.gone && !u.fleeing && !u.invuln && !u.noTarget && !u.campProtected && near(u.pos, HOLD5, 60);
    let best = null, bd = Infinity;
    for (const g of [F.shima, ...(F.qs11?.groups || [])]) if (alive(g)) for (const u of g.units) if (ok(u)) {
      const d = dist(u.pos, P);
      if (d < 14) return u.pos;
      if (d < bd) { bd = d; best = u; }
    }
    return best ? best.pos : HOLD5;
  },
  shimaStep(rt) {
    const F = rt.flags, g = F.shima;
    // 到着前に予約した次の移動も、受け合いを始めた後には進めない。
    if (!alive(g) || F.shiAt || F.ending) return;
    F.shiI = (F.shiI ?? -1) + 1;
    const q = SHIMA_PATH[Math.min(F.shiI, SHIMA_PATH.length - 1)];
    // 移動だけでは近い敵への応戦と鉄砲で列が止まる。退き道の下知で、手の届く追手だけ払い前へ抜ける。
    g.order = 'path'; g.path = [[q.x, q.z]]; g.pathIdx = 0; g.dest = { ...q };
    g.retreatOnly = true; g.noAI = true; g.keepMoveOrder = true;
    g.fire = false; g.aggro = 0; g.seekRange = 0;
    for (const u of g.units) if (u.alive && !u.gone) {
      u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0;
    }
    // 本陣の前（三つ目）で押し合う。本人との受け合いが済むまで伊勢路へは進まない。
    const i = F.shiI;
    g.onArrive = i === 2 ? null : () => { rt.after(0.5, () => { if (F.shiI === i) this.shimaStep(rt); }); };
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; F.won = true;
    rt.unmark('foe');
    rt.player.u.invuln = true;
    this.shimaAway(rt);
    for (const g of rt.army.groups) if (g.team === 1 && g !== F.shima) rout(g);
    // すぐ札へ行かず、霧の晴れた野の余韻と首実検の支度を三十秒（11/11 共通要件・k06/yoin.js が締める）
    //   主の任務の済みと手柄は締めの直前に（共通の goalsDoneTick が二秒半で勝ちに締め、余韻を切らないように）
    yoin.start(rt, { UKITA_F, SAKON, KONISHI, kubiDone: !!F.kubi, done: () => {
      rt.objDone('main');
      if (NEW15) rt.award((t) => { t.main = true; t.special = { label: '関ヶ原で寝返りを見届け、島津の退き口を受けきって首実検に立ち会った', pts: 60 }; }, '首実検に立ち会った');
      else rt.award((t) => { t.main = true; t.special = { label: '関ヶ原で寝返りを目の前で見届け、島津の退き口を追い崩した', pts: 60 }; }, '島津の捨て奸を崩した');
    } });
  },
  // 受け合いの後は伊勢路への退却を優先する（通常の移動は近い敵へ応戦し、鉄砲も撃ち続ける）
  shimaAway(rt) {
    const F = rt.flags;
    if (alive(F.shima)) {
      const g = F.shima;
      g.order = 'retreat'; g.dest = { ...SHIMA_PATH[SHIMA_PATH.length - 1] };
      g.onArrive = null; g.aggro = 0; g.seekRange = 0; g.fire = false; g.focus = null;
      // 12/27 11:00 UTC クラウド k06 K1227SA（act bot 1050＝1051秒 倒れた：⑫の首実検へ歩く所で、退く島津義弘の隊の侍・武将に間合い一m で囲まれ、命五十→〇を十七秒）
      //   →退き口を受けきった後（⑫）は、伊勢路へ抜ける島津の刃・弾の本人への倍を一割五分に（隊の数・退く道・味方への刃は同じ。⑪の受け合いは前のまま）。?k1227sa=0 で前
      if (typeof location === 'undefined' || !/[?&]k1227sa=0(&|$)/.test(location.search)) g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.15);
      for (const u of g.units) if (u.alive && !u.gone) {
        u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null;
        u.charging = false; u.aiT = 0;
      }
    }
  },
  // ⑫ 島津の捨て奸：伊勢街道の坂に鉄砲を抱えた兵が座り込み、追手を撃っては槍で踏みとどまる。一の手を崩すと二の手が坂の上に
  stage12(rt, immediate = false) {
    const F = rt.flags;
    if (F.step >= 12) return;
    F.step = 12; F.s12t = rt.t; F.fought12 = 0; F.w12 = 1; F.visited12 = false;
    if (F.tn11) { for (const u of F.tn11) u.takeNonPlayer = null; F.tn11 = null; }
    for (const g of F.qs11?.groups || []) if (alive(g)) rout(g);   // ⑪で打って出た島津の先駆けも本隊と共に伊勢路へ
    if (NEW15) {
      // 十五分の流れ M13：島津は追わない（史実でも島津は伊勢路へ抜けた）。家康は追撃を止め、床几場で首実検
      rt.objDone('main'); rt.unmark('foe');
      rt.award((t) => t.side.push('本陣の前で島津の退き口を受けきった'), '島津の退き口を受けた');
      rt.obj('main', G15[12], 'main');
      this.shimaAway(rt);
      if (alive(F.shima)) for (const u of F.shima.units) u.campProtected = true;
      for (const g of [F.ii, F.iiGun, F.honda]) if (alive(g)) goTo(g, { x: IEYASU1.x + (g === F.iiGun ? 18 : 12), z: IEYASU1.z - 12 + (g === F.honda ? 10 : 0) });
      if (immediate) return;
      rt.say('徳川家康', '追うな。もうよい……。首実検をいたす', 3.5);
      rt.after(6, () => rt.say(nm(rt), '音が、止んだ', 2.5));
      return;
    }
    rt.objDone('main'); rt.unmark('foe');
    rt.award((t) => t.side.push('本陣の前で島津の突入を受け止めた'), '島津の突入を受けた');
    rt.obj('main', g15(11), 'main');
    this.shimaAway(rt);
    if (alive(F.shima)) for (const u of F.shima.units) u.campProtected = true;   // 逃げる本隊は討たせない（追うのは捨て奸）
    room(rt, 30);
    F.sute1 = this.suteGroup(rt, '島津の捨て奸', SUTE1);
    F.c12N = nOf(F.sute1);
    // 追手は井伊の赤備え・本多の手。家康の旗本は本陣に残る
    for (const g of [F.ii, F.iiGun, F.honda]) if (alive(g)) goAttack(g, { x: SUTE1.x + (g === F.iiGun ? 14 : 0), z: SUTE1.z - 14 }, 24, 30);
    // 散った残兵の中心へ追わせず、守備の時計を数える坂へ案内する。
    rt.marker('foe', () => this.missionPin(rt), '島津の捨て奸', { red: true, group: F.sute1 });
    if (immediate) return;
    rt.say('本多忠勝', '島津を逃がすな！　伊勢路の坂まで追え！', 3.5);
    rt.after(8, () => rt.say('島津の兵', 'ここで死ぬ。殿を一歩でも遠くへ！', 3));
    rt.after(16, () => rt.say(nm(rt), '道に座り込んで撃ってくる……退く兵の構えではない', 3));
  },
  suteGroup(rt, name, at, head = []) {
    return foe(rt, name, at, [...head, ...SEKI_ARMY.sute()], SHIMA,
      { order: 'hold', morale: 100, noRout: true, aggro: 22, seekRange: 26, width: 12, facing: Math.PI, stay: true, noAI: true, historicalOrders: true, dmgMultPlayer: 0.55 });   // 11/28 クラウド k06 持ち主（act bot 1248 携帯：⑫の二の手の鉄砲だけで119を受け1587秒に倒れた・最後の四十秒に十〜四十m から八発）→七割を五割五分に。// 11/19 cloud-10 act bot 1604秒：捨て奸の鉄砲28と騎馬48二度で倒れた（三十分の終わりで一度の負け）→本人に当たる時だけ七割
  },
  skirmishFire(rt) {
    const A = rt.army, P = rt.player?.u;
    if (!P) return;
    const gs = A.groups.filter((g) => !g.routed && g.count && !g.isPlayerSquad && g.order !== 'flee' && g.order !== 'retreat' && g.units.some((u) => u.alive && u.type === 'gun' && !u.sidearm));
    for (const g of gs) {
      const c = g.center();
      if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 130) continue;
      // 本人が斬り合う相手（本人の二十五歩内の組）は味方の鉄砲で先に削らない（act bot 1401：討ち取り28・「斬る相手が少ない」）
      const foes = A.groups.filter((f) => f.team !== g.team && !f.routed && f.count && Math.hypot(f.center().x - c.x, f.center().z - c.z) < 90 &&
        (g.team !== P.team || Math.hypot(f.center().x - P.pos.x, f.center().z - P.pos.z) > 25));
      if (foes.length) A.scriptSalvo(g, foes, 6, 70);
    }
  },

  update(rt, dt) {
    const F = rt.flags;
    if (FOG_HOLD && K825 && !F._fzDone) freeze1208(rt, dt);
    // 12/24 kaito2 毎時（K1439・kaito 12/12 E1・E2「武将の攻撃の速さを今の5倍ほどに。武将が戦うのをもっと見たい」「福島正則は槍をぶん回して攻める」）：
    //   12/12 の直し（?k1212e）は足軽編（b_sekigahara.js）だけに入り、kaito が遊んだこの徳川編（松平・井伊の数騎）には入っていなかった。
    //   名のある武将（本人を除く）の攻めの間を、味方は五分の一・敵は五分の二に（敵の将が本人を五倍で打つと倒れが増えるので敵は半分の効き）。福島は払い。
    //   一秒に一度だけ見る（毎コマ回さない・兵は足さない）。?k1224e=0 で前
    if (K1224E && !(F._e1T > rt.t)) {
      F._e1T = rt.t + 1;
      for (const g of rt.army.groups) { if (!g.count) continue; for (const u of g.units) if (u.alive && u.name && !u.isPlayer && (u.type === 'busho' || u.isTaisho) && !u.cdMul) { u.cdMul = g.team === 0 ? 0.2 : 0.4; if (u.name === '福島正則') u.forceKind = 'sweep'; } }
    }
    // 12/28 12:55 UTC クラウド k06 持ち主 K1228BN（act bot 携帯 1243-2 の★「すぐそばの敵が6秒以上なにもしない」＝446秒 小西行長〈宇喜多の本隊・move〉、11:30 の (c) 木下頼継も同じ形：
    //   move・attack の組の兵が本人の三・五m 内を狙い無しのまま通り過ぎ、本人の目の前で棒立ちに見えた）
    //   →半秒に一度、本人の三・五m 内（同じ床）で狙いも振りも無い敵が三秒続いたら本人を狙わせる（hold・縛り〈_rbHold〉・退く組と、一人へ打つ数の縛り〈units.js の crowdSkip・三人まで〉で順を待つ兵は外す＝退く道の縛りと関の口はそのまま。数・刃・出し入れは同じ・?k1228bn=0 で前）
    // 12/28 14:40 UTC クラウド k06 持ち主（act bot 携帯 1419 三本のうち二本に★が残る＝288秒 明石全登・木下頼継、612秒 島左近）：外していた「順を待つ兵」
    //   （units.js の crowdSkip）は味方の一人へ四人目として寄った兵で、本人へ打つ数の縛りではない（本人を狙う兵は crowdSkip に掛からない）。本人のすぐそばで
    //   順を待つ兵は、本人へ打つ者が三人より少ない間だけ本人を狙わせる（本人へ打つ数は三人までのまま＝易しくも重くもしない・?k1228cw=0 で前）
    if (K1228BN && !(F._bnT > rt.t) && rt.player?.u?.alive && !rt.over) {
      F._bnT = rt.t + 0.5;
      const P = rt.player.u, p = P.pos, US = rt.army.units;
      for (let i = 0; i < US.length; i++) {
        const u = US[i];
        if (Math.abs(u.pos.x - p.x) > 3.5 || Math.abs(u.pos.z - p.z) > 3.5) { if (BN_T.has(u)) BN_T.delete(u); continue; }
        const g = u.group;
        if (!u.alive || u.team === P.team || u.team > 1 || u.fleeing || u.downed || u.woundOut || u.noTarget || u.isStruct || u.target || u.atk || u.reload || u.crowdSkipT > rt.army.time && !(K1228CW && (rt.army.playerAttackers || 0) < 3) || !g || g.routed || g._rbHold ||
          g.order === 'hold' || g.order === 'retreat' || g.order === 'flee' || g.fleeSet || Math.abs(u.pos.y - p.y) >= 3 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 3.5) { BN_T.delete(u); continue; }
        const t = (BN_T.get(u) || 0) + 0.5;
        if (t >= 3 && !rt.army.wallBetween(u.pos, u.team, p)) { u.target = P; u.watch = null; u.aiT = 0; BN_T.delete(u); F._bnN = (F._bnN || 0) + 1; } else BN_T.set(u, t);
      }
    }
    // 12/08 メイン：本人は進軍の道の始め（march_open が setup の後に置く）で①を待つ。陣に残る井伊の鉄砲衆と槍の手を、その立ち所の左右へ一度だけ移す
    if (FOG_HOLD && K825 && !F._iiMoved && rt.t > 0.2 && rt.player?.u) {
      F._iiMoved = true;
      const P0 = rt.player.u.pos, h = Math.atan2(NUKE.x - P0.x, NUKE.z - P0.z), fx = Math.sin(h), fz = Math.cos(h);
      for (const [g, lat] of [[F.iiGun, 7], [F.iiFoot, -8]]) {
        if (!alive(g)) continue;
        const to = { x: P0.x + fx * 3 - fz * lat, z: P0.z + fz * 3 + fx * lat }, a0 = g.anchor || g.center({}), dx = to.x - a0.x, dz = to.z - a0.z;
        for (const u of g.units) if (u.alive) { u.pos.x += dx; u.pos.z += dz; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.heading = h; }
        g.anchor = to; g.facing = h; if (g._fz) { g._fz.at = to; g._fz.anchor = to; }
      }
    }
    if (!NOLEASH) leashFar(rt, dt);   // 12/07 kaito「左右の敵味方が真ん中へ集まって全部が戦い、重くなる」：遠い隊はその場で戦う
    if (F._noro) noroTickK(rt, dt);   // 12/06 狼煙の柱を昇らせる（kakoi の囲みは関ヶ原に無いので煙だけ動く）
    // 11/27 cloud-10（act bot 二本とも⑩ 石田の陣で足軽の一太刀二十六を続けて受け、囲まれて千三十秒余りで倒れた）：⑩⑪は本人が深手で囲まれたら近い味方の組を横へ寄せる（共通 sideGuard・敵は弱めない）
    if (F.step >= 1) sideGuard(rt, { nearR: 4.5 });   // ④⑤（宇喜多の二番手）でも同じ形で倒れた（270・345秒）ので全段で
    // 11/21 クラウド k06（K493「関ヶ原は特に重い」）：携帯で生きた兵が段1〜4 の間ずっと 262〜281（上限 250）。道の始めの行軍の列（飾りの味方十八人・march_open.js）が
    //   戦の終わりまで陣の後ろに立ち続けていた。段2からは、列の誰もが本人の七十m の外なら外す（真田丸と同じ手。数の札は despawn の _shedN で足し戻る）
    const mg = F.marchG, MP = rt.player?.u;
    if (TOUCH && mg && !F._mgOff && (F.step || 0) >= 2 && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
      F._mgT = 1;
      const us = (mg.units || []).filter((u) => u.alive && !u.gone);
      if (!us.length) F._mgOff = true;
      else if (!us.some((u) => Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 70)) { if (shed(rt, us, us.length) === us.length) F._mgOff = true; }   // 霧の手前に映る列は次の秒に
    }
    // 11/21 クラウド k06 持ち主（K564）：携帯で本物の兵が端末の上限（realCapOf・記憶4GB は205）を越えた間（描かずの数え mem=4 で 245〜264）、
    //   越えた分の多くは本人から百m 外で持ち場に立つだけの筋書きの組（家康の本陣・金森・加藤・本多・宇喜多の本陣・小西・福島 各15〜32人）だった。
    //   三秒ごとに、本人とカメラから百二十m 外・hold で斬り合っていない組の名の無い兵を、遠い組から一組八人まで外す（名のある将・旗持ち・馬は残す。組は筋書きのまま動く）
    // 11/28 17:50 クラウド k06 持ち主（K564）：mem_budget 240 --mobile で終わりは 250 でも山が 271（上限越え）＝三秒の間に湧く兵が溜まった。
    //   半秒ごとに数え（軽い）、上限を越えていれば三秒を待たずに外す
    // 11/28 19:05 クラウド k06 持ち主：半秒の間に近づいて本物になる兵でなお山 259（160秒・段4）→十分の一秒ごとに数える（数えるだけで軽い）
    if (TOUCH && MP?.alive && (F._capC = (F._capC || 0) - dt) <= 0) { F._capC = 0.1; if (F._capT > 0 && realCount(rt) > realCapOf(rt.def)) F._capT = 0; }
    if (TOUCH && MP?.alive && (F._capT = (F._capT || 0) - dt) <= 0) {
      F._capT = 3;
      // 細めた将の供の数の印（L._retKeep）は、将が本人とカメラの百二十m 内へ来た・斬り合う時に解いて、lord_retinue が元の数まで足し直す
      { const cam0 = rt.camera?.position;
        for (const g of rt.army.groups) for (const u of g.units || []) if (u._retKeep != null && (!u.alive || u.atk || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 120 || (cam0 && Math.hypot(u.pos.x - cam0.x, u.pos.z - cam0.z) < 120))) u._retKeep = null; }
      let over = realCount(rt) - realCapOf(rt.def);
      if (over > 0) {
        const cam = rt.camera?.position, far = (p) => Math.hypot(p.x - MP.pos.x, p.z - MP.pos.z) > 120 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 120);
        const gs = [];
        for (const g of rt.army.groups) {
          if (g.isPlayerSquad || g.routed || g.order !== 'hold' || g._fjR || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          if (us.length <= 8 || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || !far(u.pos))) continue;
          gs.push({ g, us, d: dist(g.center(), MP.pos) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.officerGuard?.alive).reverse();   // 将の供回りは残す（外すと lord_retinue が『一人きりの将』として上限を越えて足し直し、外す・足すが回った＝390秒の罠で金森21・小西11）
          over -= shed(rt, cut, Math.min(over, us.length - 8));
        }
        // 11/22 クラウド k06 持ち主（K564）：まだ越える時は、布陣の表の後備え（_fjR・持ち場で待つだけ）も、本人とカメラから六十m 外で斬り合っていなければ一組六人まで細くする
        //   （mem=4 の描かずの数えで始めから 242＝越え37 の内、表の後備え（井伊・松平・山内 各14〜15）が本人の百m 内で外す手から漏れていた。斬り合う組・名のある将・旗持ちは残す）
        if (over > 0) {
          const near60 = (p) => Math.hypot(p.x - MP.pos.x, p.z - MP.pos.z) < 60 || (cam && Math.hypot(p.x - cam.x, p.z - cam.z) < 60);
          const fs = [];
          for (const g of rt.army.groups) {
            if (!g._fjR || g.isPlayerSquad || g.routed || g._fjGo || g._fjMoving || g.order !== 'hold' || !g.units) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= 6 || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || near60(u.pos))) continue;
            fs.push({ us, d: dist(g.center(), MP.pos) });
          }
          fs.sort((a, b) => b.d - a.d);
          for (const { us } of fs) {
            if (over <= 0) break;
            const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.officerGuard?.alive).reverse();   // 将の供回りは残す（外すと lord_retinue が『一人きりの将』として上限を越えて足し直し、外す・足すが回った＝390秒の罠で金森21・小西11）
            over -= shed(rt, cut, Math.min(over, us.length - 6));
          }
        }
        // 11/22 09:00 クラウド k06 持ち主（K564）：390秒の mem=4 の数えで 280（上限205）＝本人から百二十m 外で待つだけの組（家康の本陣・金森・加藤・本多・宇喜多・小西・石田の本陣ほか）が床の八人で並んで残っていた。
        //   まだ越える時は、百二十m 外・hold・斬り合っていない筋書きの組を一組四人まで細くする（名のある将・旗持ち・馬は残す。前線と斬り合う組は減らさない）
        if (over > 0) {
          const hs = [];
          for (const g of rt.army.groups) {
            if (g.isPlayerSquad || g.routed || g._fjR || g.order !== 'hold' || !g.units) continue;   // 表の組（_fjR）は細めない（枝の bot で表の『宇喜多の旗本の後備え』が六人で一点に重なった）
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= 4 || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || !far(u.pos))) continue;
            hs.push({ us, d: dist(g.center(), MP.pos) });
          }
          hs.sort((a, b) => b.d - a.d);
          for (const { us } of hs) {
            if (over <= 0) break;
            const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.officerGuard?.alive).reverse();   // 将の供回りは残す（外すと lord_retinue が『一人きりの将』として上限を越えて足し直し、外す・足すが回った＝390秒の罠で金森21・小西11）
            over -= shed(rt, cut, Math.min(over, us.length - 4));
          }
        }
        // 11/22 09:50 クラウド k06 持ち主（K564）：390秒の mem=4 の数えでなお 277（上限205）。百二十m 外の組は将と供回りだけに細っていたが、
        //   百八十m より遠い将（家康の本陣10・石田8・金森・加藤・本多・宇喜多 各7）の供回りが合わせて六十人ほど残っていた。
        //   まだ越える時は、本人とカメラから百八十m 外で斬り合っていない将の供回りを三人まで細くする（三人残せば lord_retinue は『一人きり』と見ず足し直さない）
        if (over > 0) {
          const far180 = (p) => Math.hypot(p.x - MP.pos.x, p.z - MP.pos.z) > 180 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 180);
          const ls = [];
          for (const g of rt.army.groups) {
            if (g.isPlayerSquad || g.routed || !g.units) continue;
            const L = g.units.find((u) => u.alive && !u.gone && u.name && u.type === 'busho' && !u.isPlayer && !u.isSub);
            // 11/22 10:55：百二十〜百八十m の将（150秒の数えで藤堂・京極、平塚・戸田 各十二人の供回り）も五人まで
            if (!L || !far(L.pos) || L.atk || (L.target && L.target.alive)) continue;
            // 11/22 13:00 クラウド k06 持ち主（K564）：390秒の mem=4 の数えでなお 251（上限205）。二百〜六百m 先の将（家康617・小早川390・石田376・本多319・加藤283・脇坂250・小西・大谷）が
            //   将・旗二・供三の六人ずつ残っていた。二百五十m より遠い将は供を一人に（旗は残す。lord_retinue の一人きりの足しは百七十m 内だけなので回らない。近づけば足し直す）
            const far250 = Math.hypot(L.pos.x - MP.pos.x, L.pos.z - MP.pos.z) > 250 && (!cam || Math.hypot(L.pos.x - cam.x, L.pos.z - cam.z) > 250);
            //   11/28 18:05 クラウド k06 持ち主（K564）：mem_budget 240 --mobile の山 260（140秒・段4）は百二十〜百五十m の二人の将の組（藤堂・京極11・平塚・戸田11・小西9）の供の五人ずつ。山の時だけ百二十m 外も三人に
            //   11/28 19:05 クラウド k06 持ち主（K564）：一コマずつ数えると越えの間の百m 外は将の供 四十二〜六十四人。この手は上限を越えた時だけ回るので、百二十m 外の供は越えの大きさを問わず三人に
            const keep = far250 ? 1 : 3;
            const gd = g.units.filter((u) => u.alive && !u.gone && u.officerGuard === L && !u.isStandard && !u.stdHeld && !u.name);   // 馬の供回りも（遠い将は三人残せば足りる）
            // 11/22 13:15（K564）：150秒の数えで 260。百二十〜百三十m の将（平塚・戸田12・小西9・藤堂・京極9）の供は斬り合い0なのに、遠くの敵へ狙いだけ付いて外されなかった。
            //   ほかの手と同じく『三十m 内の敵に狙いを付けた・振っている・逃げる』だけを斬り合いと見る
            if (gd.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)))) continue;
            L._retKeep = keep;   // lord_retinue が足し直さない（近づけば下で解く）
            if (gd.length <= keep) continue;
            ls.push({ gd, keep, d: dist(L.pos, MP.pos) });
          }
          ls.sort((a, b) => b.d - a.d);
          for (const { gd, keep } of ls) {
            if (over <= 0) break;
            gd.sort((a, b) => (b.officerGuardSlot || 0) - (a.officerGuardSlot || 0));   // 後ろの列の者から
            over -= shed(rt, gd, Math.min(over, gd.length - keep));
          }
        }
        // 11/22 10:50 クラウド k06 持ち主（K564）：390秒の mem=4 の数えでなお 263〜267（上限205）。組ごとに見ると、布陣の表の後備え
        //   （加藤・細川 各12・田中・筒井・寺沢 二つ・浅野 二つ・旗本の前 二つ 各5〜7＝合わせて九十人ほど）が前へ歩く途中（move・attack）で、
        //   本人から五十〜百m 先・斬り合い0のまま hold 待ちの手から漏れていた。まだ越える時は、本人とカメラから七十m 外で
        //   斬り合っていない表の組（歩く途中も）を一組五人まで細くする（名のある将・旗持ち・馬は残す。斬り合う組と七十m 内は減らさない）
        if (over > 0) {
          const near70 = (p) => Math.hypot(p.x - MP.pos.x, p.z - MP.pos.z) < 70 || (cam && Math.hypot(p.x - cam.x, p.z - cam.z) < 70);
          const ms = [];
          for (const g of rt.army.groups) {
            if (!g._fjR || g.isPlayerSquad || g.routed || !g.units) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= 5 || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || near70(u.pos))) continue;
            ms.push({ us, d: dist(g.center(), MP.pos) });
          }
          ms.sort((a, b) => b.d - a.d);
          for (const { us } of ms) {
            if (over <= 0) break;
            const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.officerGuard?.alive).reverse();
            over -= shed(rt, cut, Math.min(over, us.length - 5));
          }
        }
        // 11/28 17:55 クラウド k06 持ち主（K564）：mem_budget 240 --mobile の山 281〜288（上限250）。山の時（205秒・段5）の組を見ると、
        //   百m 外を歩く途中（move・attack。hold も）の筋書きの組（宇喜多の本隊22・明石の槍の手10・藤堂・京極11・小西9）は hold 待ちの手から漏れ、
        //   六十〜百四十m の表の後備え（金森・生駒 二つ・黒田の二の備 二つ・宇喜多の四の備・井伊の後備え 各5）は床の五人で残っていた。
        //   まだ越える時は、本人とカメラから百m 外で斬り合っていない歩く組を一組六人まで、六十m 外で斬り合っていない表の組を三人まで細くする（名のある将・旗持ち・馬は残す。六十m 内の前線と斬り合う組は減らさない）
        if (over > 0) {
          const near = (p, R) => Math.hypot(p.x - MP.pos.x, p.z - MP.pos.z) < R || (cam && Math.hypot(p.x - cam.x, p.z - cam.z) < R);
          const ws = [];
          for (const g of rt.army.groups) {
            if (g.isPlayerSquad || g.routed || !g.units) continue;
            const R = g._fjR ? 60 : 100, lo = g._fjR ? 3 : 6;
            //   始め（六十五秒・段1）の山 265 は百m 外で待つ hold の組（行軍の列18・藤堂・京極13・平塚・戸田11）も床の八人の手の百二十m に届かず残った＝hold も同じに見る
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= lo || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && (!u.target.pos || dist(u.target.pos, u.pos) < 30)) || near(u.pos, R))) continue;
            ws.push({ us, lo, d: dist(g.center(), MP.pos) });
          }
          ws.sort((a, b) => b.d - a.d);
          for (const { us, lo } of ws) {
            if (over <= 0) break;
            const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.officerGuard?.alive).reverse();
            over -= shed(rt, cut, Math.min(over, us.length - lo));
          }
        }
        // 11/28 19:00 クラウド k06 持ち主（K564）：一コマずつ数えると 240秒のうち二千二百コマ（四割半）が上限越え・最長三十八秒続いた（段1〜2・最大264）。
        //   上の手は組ごとの床（八・六・三人）と将の供で止まる。まだ越える時は、百m 外（それでも越えれば七十m 外）で斬り合っていない名の無い兵を、組を問わず遠い順に外す
        if (over > 0) over = shedFar(rt, over, null, 100);
        if (over > 0) over = shedFar(rt, over, null, 70);
        // 11/29 00:58 クラウド k06 持ち主（K564）：一コマずつ数えると（_k06_capsrc 600 --mobile）なお 11998コマ中 2210コマ越え・山 268・最長1412コマ（69〜192秒・段1〜2）。
        //   越えの間の兵は本人の十一〜六十m で待つ味方（布陣の表の後備え 加藤・細川12 ほか八十人・福島の隊34）で、七十m の手に掛からなかった。
        //   まだ越える時は、本人の三十m より遠く、今の画面に写っていない（カメラの後ろ・横）斬り合わない名の無い兵を遠い順に外す（見ている前では消さない）
        if (over > 0) over = shedFar(rt, over, null, 30, true);
      }
    }
    // 12/07 K06HOME：⑥より前、持ち場が本人から六十m より遠い味方の布陣の塊（福島・井伊・松平でない）が本人の五十m 内へ寄って来たら、持ち場へ帰して構えさせる
    //   （起こされた黒田・藤堂・細川の塊が宇喜多の先手の前へ寄り、本人の 40m 内が味方 190・敵 20 で重かった）
    if (K06HOME && (F.step ?? 0) < 6 && rt.t >= (F.homeT || 0)) {
      F.homeT = rt.t + 2;
      const PP = rt.player.u.pos;
      // 味方が敵の二倍と三十人を越えて寄っている時だけ帰す（敵の塊を本人一人へ向けない）。帰すのは二秒に一つ
      let nA = 0, nE = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - PP.x, u.pos.z - PP.z) < 40) { if (u.team === 0) nA++; else nE++; }
      if (nA > nE * 2 + 30) for (const g of rt.army.groups) {
        const r = g._fjR;
        if (g.team !== 0 || !r || g.routed || g._k06Home || /福島|井伊|松平/.test(r.name || '') || !Number.isFinite(r.x) || Math.hypot(r.x - PP.x, r.z - PP.z) < 60) continue;
        const c = g.center(); if (!c || Math.hypot(c.x - PP.x, c.z - PP.z) > 50) continue;
        const H = { x: r.x, z: r.z }; g._k06Home = true;
        g.order = 'move'; g.dest = H; g.focus = null; g.aggro = 6; g.seekRange = 8; g.arriveRadius = 6;
        for (const u of g.units) { u.target = null; u.aiT = 0; }
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = H; q.dest = null; q.aggro = 14; q.seekRange = 18; q.stay = true; };
        break;
      }
    }
    if (NEW15 ? !F.westDown : (F.step || 0) <= 9) loneGeneralTick(rt, { range: 160, rejoin: 30 });   // 11/21 K468 クラウドせ：旗本が二人以下になった西軍の将を九十m 内の厚い味方の備の中へ移す（島津の段の豊久・長寿院は台本が組から探すので外す）
    // 三十分を越えた後の救済でも、大谷・西軍・左近の退きの処理を通す。
    // 島津は本陣への到着と主人公の受け合いが必須なので、時間だけで飛ばさない。
    if (!F.ending && rt.t > 1800 && F.step >= 4 && F.step <= 10 && rt.t - (F['s' + F.step + 't'] ?? rt.t) > 75) {
      if (F.step === 8) this.otaniFall(rt);
      else if (F.step === 9) this.westFall(rt);
      // 十五分の流れでは左近の被弾から寝返り・大谷の最期へ続く。
      // 刻限の救済がその途中を飛ばすと、本陣移動や目標の順が崩れる。
      else if (F.step === 10) { if (!NEW15) this.sakonFall(rt); }
      else if (typeof this['stage' + (F.step + 1)] === 'function') this['stage' + (F.step + 1)](rt);
    }
    // 11/19 cloud-10（司令塔：煙が薄い＝本人の九十歩内に鉄砲が三十五挺いても二十秒に十発ほど・乱戦でほぼ撃たない）：
    //   史実の開戦は福島と宇喜多の鉄砲の撃ち合い。開戦の一斉射の後は二秒半ごとに、本人の百三十歩内の鉄砲を持つ組（敵味方とも・本物の兵だけ）が、
    //   七十歩内の敵の組へ、込め終えた者から撃ちかける（槍の間合いへ入る前から撃ち続ける。弾数・込めの長さ・当たりは今のまま。本人は狙わない）
    if (!F.ending && (F.step > 2 || F.vol >= 1) && (F.skfT = (F.skfT || 0) + dt) > 2.5) { F.skfT = 0; this.skirmishFire(rt); }
    // 11/21 クラウド k06 持ち主（K492「見渡すと敵が少なく見える」）：描かずの数えで西軍の布陣の表の塊が②〜⑥の大軍の斬り合いで討ち尽くされ、
    //   敵の生きた数が始め1036→⑦の始め74（味方は700〜1000）。史実の西軍は小早川の寝返りまで互角に持ちこたえた。寝返りの前（⑦まで）は
    //   表の西の塊（寝返る前の小早川の麓の備も）の受けを四倍にし（二倍では②〜⑤の百四十秒で宇喜多の表の塊 396→29 と変わらず。四倍で281秒 168・421秒 73・562秒 45 が残る）、⑧の寝返りから元へ戻す（刃は今のまま。本人の当たりは別の dmgMultPlayer）
    if ((F.k492dT = (F.k492dT || 0) + dt) > 1) {
      F.k492dT = 0;
      const hold = (F.step ?? 0) < 8 && !F.turned;
      for (const g of F._fj || []) {
        if (!g || g.team !== 1 || g._idleAid) continue;
        if (hold && !g._k492d && alive(g)) { g._k492d = g.defMult || 1; g.defMult = g._k492d * 4; }
        else if (!hold && g._k492d) { g.defMult = g._k492d; g._k492d = 0; }
      }
    }
    // 11/21 クラウド k06 持ち主（K457「寺沢の備が敵を前に六十秒動かず」）：布陣の表の塊のうち、斬り合いで order が attack になったのに
    //   fixed・stay が残った塊（寺沢の三つの備など）は fujin_wake.js の起こし（order が hold の塊だけ）に拾われず、持ち場に縛られ
    //   十八m より遠い敵へ出られなかった。⑤からは、そういう塊が十秒斬り合わずに立つなら、起こしと同じく縛りを解いて前へ出す
    if ((F.step ?? 0) >= 5 && !F.ending && rt.t >= (F.k457fT || 0)) {
      F.k457fT = rt.t + 2;
      // 11/28 22:10 クラウド k06 持ち主（act bot パソコン 2142 の885秒★★「宇喜多の旗本の後備え 6人 (-417,53) 号令 move・行き先無で一点に重なって止まる」）：
      //   布陣の表の塊が行き先を失ったまま歩けで残ると、歩きも構えもせず重なりの散らしも効かない。行き先の無い歩けは、その場の構えに戻す
      for (const g of F._fj || []) if (g && !g.routed && alive(g) && g.order === 'move' && !g.dest && !g.path) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
      for (const g of F._fj || []) {
        if (!g || g._fjWoke || g.routed || !alive(g) || g.order !== 'attack' || !(g.fixed || g.stay) || g._fjMoving || this.fujinWakeHold?.(rt, g)) continue;
        if (g.units.some((u) => u.alive && (u.atk || u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)))) { g._k457w = rt.t; continue; }
        if (g._k457w == null) { g._k457w = rt.t; continue; }
        if (rt.t - g._k457w < 10) continue;
        g._fjWoke = true; g._fwAt = rt.t; g.noEngage = false; g.stay = false; g.fixed = false;
        g.aggro = Math.max(g.aggro || 0, 22); g.seekRange = Math.max(g.seekRange || 0, 40); g.speed = Math.max(g.speed || 0, 3.4); g.dest = null; g.path = null;
        for (const u of g.units) { if (u._kyk) { u._kyk = false; u.idleSkip = false; if (u.mesh && !u.mesh.parent && u._kyParent) { u._kyParent.add(u.mesh); u._kyParent = null; } } u.keepReal = true; }
      }
    }
    // 11/21 クラウド k06 持ち主（act bot 1536秒）：⑫で伊勢路へ退く島津の本隊のうち、隊から離れた侍二人が (-124,43) で行き先へ二十秒歩かなかった。
    //   退く本隊の兵が十秒動かず、本人から六十m より遠ければ、伊勢路へ落ちのびたとして外す（数の札は despawn で足し戻る）
    if ((F.step ?? 0) >= 12 && alive(F.shima) && F.shima.order === 'retreat' && rt.t >= (F.shStT || 0)) {
      F.shStT = rt.t + 2; const me = rt.player?.u?.pos;
      for (const u of [...F.shima.units]) {
        if (!u.alive || u.gone || u === F.shima.leader) continue;
        const q = u._shP; if (!q || Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 1) { u._shP = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - q.t >= 10 && me && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 60) drop(rt, u);
      }
    }
    // 総大将は床几に座ったまま（幕の内から出ない）
    for (const u of [F.ieyasuU, F.hide?.leader, F.mitsuU, F.otaniU]) sit(u);
    itsuwa.tick(rt, dt, F.ieyasuU, F.ieyasu);
    itsuwa.tickHira(rt, dt);
    itsuwa.tickToda(rt, dt);
    itsuwa.tickKubi(rt, dt);   // 12/10 クラウドし：⑫ 首実検の首桶と膝をつく旗本（?k06kubi=0 で前）
    itsuwa.tickOtani(rt, dt);
    try { matsuoHata.tick(rt, F, dt); } catch (e) { /* 同上 */ }
    ozutsu.tick(rt, dt);   // 12/10 クラウドせ：石田隊の大筒が東軍の備へ撃つ（?k06ozutsu=0 で前）
    itsuwa.tickGoto(rt, dt, F.kuroG, F.sakonG);   // 12/10 クラウドす：⑩で居合わせた時だけ後藤又兵衛と大橋掃部の突き合い（関原軍記大成 場面1・?k06goto=0 で前）
    itsuwa.tickShira(rt, dt, F.kuroG, F.sakonG);   // 12/10 クラウドす：⑩で居合わせた時だけ長政の十五人の約束と白石荘兵衛の白しないの先駆け・家康の問い（関原軍記大成 場面1・?k06shira=0 で前）
    itsuwa.tickTada(rt, dt, F.ii, [F.shima, ...(F.qs11?.groups || [])]);   // 12/10 クラウドす：⑪ 直政の落馬の後、居合わせた時だけ松平忠吉と松浦三郎兵衛の太刀打ち・島沢九兵衛の首取り（関原軍記大成 場面5・?k06tada=0 で前）
    itsuwa.tickMori(rt, dt, F.shima);   // 12/10 クラウドせ：⑪ 豊久の討死の後、居合わせた時だけ長寿院盛淳が義弘を諫め『義弘入道、最期の合戦ぞ』と名乗って斬り込み山本七助に討たれる（関原軍記大成 場面5・?k06mori=0 で前）
    itsuwa.tickYama(rt, dt, F.kuroG);   // 12/10 クラウドす：左近が撃たれた後、居合わせた時だけ使番 山上郷右衛門が馬上から長政に小早川の裏切りを問い、長政が答える（関原軍記大成 場面3・?k06yama=0 で前）
    itsuwa.tickMatsuno(rt);   // 12/10 クラウドす：寝返りの時に麓の近くに居合わせた時だけ、小早川の先鋒（西の塊）が麓で止まり松野主馬が槍を合わせず見物する（jindate.js flip（関原軍記大成 場面3・?k06matsuno=0 で前）
    // 陣太鼓の打ち手は 12/10 から全戦共通で battle.js が毎コマ呼ぶ（二度打たない）
    // 吉継は輿の床に座る（輿は吉継に付く）
    if (F.koshi && F.otaniU?.alive && !F.otaniU.gone) { const u = F.otaniU; F.koshi.position.set(u.pos.x, rt.world.heightAt(u.pos.x, u.pos.z), u.pos.z); F.koshi.rotation.y = u.heading || 0; }
    F.uma?.update(dt);
    this.fog(rt);
    // 11/19 クラウド k06 持ち主：右翼へ回る井伊の手の侍二人が、行き先 (-261,143) の六十八歩手前 (-274,75) で move のまま二十秒歩かなかった（act bot 384秒・3回に1回。前の回も386秒）。
    //   ⑥⑦で井伊の手の兵が十二秒動かず行き先から十歩より遠い時は、隊ごと行き先を陣（anchor）にした槍合わせへ替える（行き先があるのに止まる兵を作らない）
    if ((F.step === 6 || F.step === 7) && rt.t >= (F.iiChkT || 0)) {
      F.iiChkT = rt.t + 2;
      for (const g of [F.ii, F.iiGun]) if (alive(g) && g.order === 'move' && g.dest) {
        let stuck = false;
        for (const u of g.units) if (u.alive && !u.gone) {
          const q = u._k06p;
          if (q && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1) { u._k06s = (u._k06s || 0) + 2; } else { u._k06p = { x: u.pos.x, z: u.pos.z }; u._k06s = 0; }
          if (u._k06s >= 12 && !near(u.pos, g.dest, 10)) stuck = true;
        }
        if (stuck) { g.order = 'attack'; g.anchor = { ...g.dest }; g.dest = null; g.path = null; g.onArrive = null; g.aggro = 14; g.seekRange = 20; for (const u of g.units) u._k06s = 0; }
      }
    }
    // 11/20 k365-cloud-42（kaito_now ③「主人公が一人にならない」）：始まりの話の間（十三秒半）と①の抜け駆けの間に本人が先へ駆けると、
    //   井伊の手と鉄砲衆は陣に残り、874×402 の写真（10秒）で本人のまわりに味方が一人も映らなかった。
    //   ①までは、本人が井伊の手の真ん中から十八歩より離れたら、二隊とも①の行き先（宇喜多の先手前）へ駆けて本人に付く（追いつけば元の足に戻す）。数と強さは同じ
    // 12/05 iMac K749：⑩の道は本人が馬（駆けて十四m/秒）で井伊の手を追い越し、前の画が空の野だった（写真 docs/status/k749/k06_b_900.jpg）。
    //   柵の東の野へ向かう四隊は、カメラの後ろ・脇（画面の外）にいる間だけ十二m/秒で駆け、画面に入れば七・五m/秒に戻す（本人の前へ回り、本人は味方の中を行く）
    //   ①の霧の中も同じ（本人が馬で先を行くと井伊の二隊が後ろに残り、三十秒の画が霧の野だけ＝k06_c_30.jpg）。①で本人を追う間（_k06Fol）の二隊も入れる
    const folG = !F.ending && (F.step || 0) <= 1 ? [F.ii, F.iiGun].filter((g) => alive(g) && g._k06Fol && g.speed >= 7.5) : [];
    if ((F.sasaoG || folG.length) && rt.t >= (F.sasaoT || 0)) {
      F.sasaoT = rt.t + 0.5;
      const C = rt.camera, cp = C?.position;
      if (cp) {
        C.getWorldDirection(F._sasaoV || (F._sasaoV = new THREE.Vector3()));
        const fv = F._sasaoV, fl = Math.hypot(fv.x, fv.z) || 1;
        for (const g of [...(F.sasaoG || []), ...folG]) if (alive(g) && (g._sasaoSp != null || folG.includes(g))) {
          const c = g.center(F._sasaoC || (F._sasaoC = {})), dx = c.x - cp.x, dz = c.z - cp.z, d = Math.hypot(dx, dz) || 1;
          g.speed = (dx * fv.x + dz * fv.z) / (d * fl) > 0.6 ? 7.5 : 12;
        }
      }
    }
    // 12/05 iMac K749（kaito「関ヶ原、全然天王寺レベルじゃない」）：描かずの数えで始めの七十五秒、本人の六十m 内で斬り合う兵が0（天王寺は十秒で34）。
    //   ①の霧の中、井伊の手（物見と称して出た）が宇喜多の物見の小勢と行き合う（霧の小競り合い）。①の三秒と二十二秒に、本人の前（宇喜多の側）二十二歩へ
    //   侍二・足軽六の物見を出し、本人と井伊の手へ斬りかからせる（本人へは浅く・崩れてよい・③で退く）。数は上限の内（room）
    const kageNear = !F.fogRaidN && (F.kage || []).some((g) => alive(g) && near(g.center(F._kgC || (F._kgC = {})), rt.player.u.pos, 45));
    // 12/07 kaito「交戦しない。鉄砲だけ放ってあとは逃げる」：①の霧の小競り合いはやめる（NOFIGHT12）
    if (!NOFIGHT12 && !F.ending && F.step === 1 && (F.fogRaidN || 0) < 2 && (kageNear || rt.t - (F.s1t || rt.t) > (F.fogRaidN ? 22 : 14))) {
      F.fogRaidN = (F.fogRaidN || 0) + 1;
      // 一度目は霧の奥に立たせていた物見の影（F.kage）が旗を立てたまま本人へ駆ける（新しく出さない）
      if (F.fogRaidN === 1 && (F.kage || []).some(alive)) {
        const P = rt.player.u.pos;
        for (const g of F.kage) if (alive(g)) { g.stay = false; g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g.speed = Math.max(g.speed || 0, 5.2); goAttack(g, { x: P.x, z: P.z }, 24, 30); (F.fogRaid || (F.fogRaid = [])).push(g); }
        rt.say('井伊直政', '霧の中に人影……宇喜多の物見か。蹴散らせ！', 3);
      } else
      {
      const P = rt.player.u.pos, dx = UKITA_F.x - P.x, dz = UKITA_F.z - P.z, L = Math.hypot(dx, dz) || 1, sd = F.fogRaidN === 1 ? 9 : -9;
      if (L > 30) {
        room(rt, 8);
        const at = { x: P.x + dx / L * 22 - dz / L * sd, z: P.z + dz / L * 22 + dx / L * sd };
        const g = foe(rt, '宇喜多の物見', at, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], UKITA, { morale: 70, aggro: 24, seekRange: 30, width: 8 });
        if (g) {
          g.dmgMult = 0.6; g.dmgMultPlayer = 0.3; g.speed = Math.max(g.speed || 0, 5.2);
          goAttack(g, { x: P.x, z: P.z }, 24, 30);
          (F.fogRaid || (F.fogRaid = [])).push(g);
          if (F.fogRaidN === 1) rt.say('井伊直政', '霧の中に人影……宇喜多の物見か。蹴散らせ！', 3);
        }
      }
      }
    }
    if (!F.ending && (F.step || 0) <= 1 && rt.t >= (F.iiFolT || 0)) {
      F.iiFolT = rt.t + 1;
      const P = rt.player.u;
      for (const [g, home] of K825 ? [[F.ii, K1212NK ? { ...NK } : { x: NUKE.x + 6, z: NUKE.z - 8 }]] : [[F.ii, { x: NUKE.x + 6, z: NUKE.z - 8 }], [F.iiGun, { x: NUKE.x, z: NUKE.z + 2 }]]) {
        if (!alive(g)) continue;
        const c = g.center(F._iiC || (F._iiC = {})), far = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 18;
        // 行き先を毎秒替えると下知の伝わる間（signalWait）が毎回かかり隊が止まる＝本人の行く先（①の行き先）へ一度だけ駆けさせる
        if (far && !g._k06Fol && !(K0102IM && F._ii1223 && g === F.ii)) { goTo(g, home); g._k06Sp = g.speed; g.speed = Math.max(g.speed || 0, 7.5); g._k06Fol = true; }
        else if (g._k06Fol && !far && g.speed >= 7.5) g.speed = g._k06Sp ?? g.speed;
      }
    }
    // 11/21 k365-cloud-42（11/19 と今の前後 60秒：本人が鉄砲衆の前へ十余歩出ると、井伊の槍の手は持ち場に残り、本人の背のカメラに味方が映らなかった）：
    //   ②の間、本人が井伊の槍の手の真ん中から十二歩より離れたら、槍の手は本人の五歩前（宇喜多の先手の側）へ寄って構える（八秒に一度だけ下知・鉄砲衆は撃つ所に残す）
    if (!K825 && !F.ending && F.step === 2 && alive(F.ii) && rt.t >= (F.iiStep2T || 0)) {
      const P = rt.player.u.pos, c = F.ii.center(F._iiC || (F._iiC = {}));
      if (Math.hypot(c.x - P.x, c.z - P.z) > 12) {
        F.iiStep2T = rt.t + 8;
        const d = Math.hypot(UKITA_F.x - P.x, UKITA_F.z - P.z) || 1;
        goTo(F.ii, { x: P.x + (UKITA_F.x - P.x) / d * 5, z: P.z + (UKITA_F.z - P.z) / d * 5 });
      }
    }
    jindate.tick(rt);
    zensen.tick(rt);
    zenmen.tick(rt, dt);
    if (K1214MIX && F.fireT != null && (F.step || 0) >= 3 && (F.step || 0) <= 6 && !F.ending) mixGuard1214(rt, dt);
    // 12/15 kaito「松平と井伊の進軍が遅い」：共通の隊列の歩み（徒の混じる組は兵の遅れ 4.5m 越えで 3m/秒以下）に、段1の数騎の要だけ一秒 2.2m を足す（兵は駆け足 5.2m/秒で付く）
    if (K1215SP && F.step === 1 && alive(F.ii) && (F.ii.order === 'path' || F.ii.order === 'move') && (F.ii._mvLag || 0) < 12 && !(K0102IM && (F._imAhead || 0) > K0102D)) {
      const q = F.ii.order === 'path' ? F.ii.path?.[F.ii.pathIdx] : F.ii.dest && [F.ii.dest.x, F.ii.dest.z];
      if (q) { const a = F.ii.anchor, dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz); if (d > 3) { const s = Math.min(d - 2, 2.2 * II_X * dt); a.x += dx / d * s; a.z += dz / d * s; } }
    }
    // 12/14 kaito（⑤の布陣図「この『わずか』が良くない」）：本物の兵は上限（250）で一つの備が数人に削られても、布陣図の札はその備が表す人数（三百を元に、減った割合で）を出す（gunbai.js の g.showMen）。?k1214men=0 で前
    if (K1214MEN && rt.t >= (F._menT || 0)) {
      F._menT = rt.t + 2;
      for (const g of rt.army.groups) {
        if (!g.count || g.isPlayerSquad || g.isRunner || !g.name || /物見|使番/.test(g.name)) continue;
        g._men0 = Math.max(g._men0 || 0, g.count);
        g.showMen = g.routed ? 0 : Math.round(300 * Math.min(1, g.count / Math.max(3, g._men0)));
      }
    }
    // 12/05 K749（kaito「関ヶ原、全然天王寺レベルじゃない・兵もいない」）：描かずの数えで本人の80m 内が始め32・敵0（天王寺176）。250 の枠の多くが
    //   二百m より遠い陣（小早川・家康の本陣・石田・大谷・脇坂・加藤…）で持ち場に待っていた。遠くで待つ組の名の無い兵を眠らせ（近づけば同じ組へ戻す）、
    //   二陣・前の補充（下の depthReserve・frontFill）より先に呼ぶ（空いた枠を先に本人の近くの組へ）。空いた枠で本人の七十m 内の味方の組と行軍の列・宇喜多の新手・布陣の塊を厚くする（real_focus.js・総数と重さは同じ・?k749off で前）
    // 12/05 10:50 クラウド k06 持ち主（K749 の残り「始め十〜六十秒は本人の80m 内 54〜109・天王寺 163〜176」）：描かずの数え（五秒）で、霧の見通し九十五m の中、
    //   百十〜二百三十m の霧の奥の組（福島 34・藤堂 16・本多・金森 各9・明石…）が『画面に映る』として起きたまま枠を持ち、行軍の列は 26/48 で止まっていた。
    //   起きている遠さ（seeR）を霧の端＋十五m に合わせる（霧の奥で見えない組は眠り、霧が晴れるにつれ霧の端から同じ組へ戻る。晴れた後は今の 230m）
    //   眠らせる遠さ（sleepR 150）・起こす遠さ（wakeR 130）も霧の中は霧の端＋十五m（下限百五m）と、その二十m 手前に（霧の奥の福島・藤堂の後ろの名無しを列へ回す）
    const fogR = Math.max(105, Math.min(230, (rt.scene?.fog?.far ?? 230) + 15));
    realFocus(rt, { cap: REAL_CAP, fillMarch: true, seeR: Math.max(110, fogR), sleepR: Math.min(150, fogR), wakeR: Math.min(130, fogR - 20), sleepGuards: true, foeOk: (r, g) => !!g._fjR || /新手|二番手/.test(g.name || ''), ...(K1212C && K825 ? { allyOk: (r, g) => g !== F.ii } : {}) });   // C1（12/12）：数騎（直政・忠吉と騎馬6・鉄砲6）は厚くしない（足しで三十四の鉄砲が付いていた）
    // 12/07 K794 続き：本人の後ろ・横の味方の組を、本人と敵の間へ押し出す（目の前で敵味方がぶつかる・real_focus.js frontPush・?k1207mae=0 で前）
    if (F.step >= 1 && F.step <= 5 && F.step !== 3 && !F.ending && !(K1223GAP && FOG_HOLD && K825 && (F.fireT == null || rt.t < F.fireT + 6))) frontPush(rt);   // 押し合う段だけ（③の退く段は動かさない）
    // 11/21 クラウド k06 持ち主 K564：二陣・前の補充（depthReserve・frontFill）も、出す前に room で上限250の枠を空ける（段2〜4 の生きた兵 261〜304 の残り）
    // 11/13 司令塔 K001・K075：激突の段は、敵の二陣・味方の二陣が本人の前後で待ち、薄い所へ一組ずつ出る（depth_reserve.js）
    // 宇喜多の補充は中央の交戦中だけ。退く段・右翼への移動・大谷の反転中には行く手を埋めない。
    // 12/12 07:45 UTC クラウド k06 持ち主：K825（口火の前は両陣が止まる）の段1＝本人が東の陣から両陣の間へ五百m 歩く間も、待つ備が本人の四十六m 前に宇喜多の新手（二十三人）を立てていた
    //   （POSLOG 54秒：本人 (106,180)・福島の陣の内に敵 23）。口火（段2）より前は立てない。?k1212dr1=0 で前
    const DR1 = !(typeof location !== 'undefined' && /[?&]k1212dr1=0(&|$)/.test(location.search)) && K825 ? 2 : 1;
    const centralReserves = F.step >= DR1 && F.step <= 5 && F.step !== 3 && !F.ending;
    depthReserve(rt, { active: () => centralReserves,
      enemy: { limit: 24, make: (r, at) => (room(r, 28), foe(r, '宇喜多の新手', at, [{ type: 'samurai', n: 6 }, { type: 'ashigaru', n: 22 }], UKITA, { order: 'hold', aggro: 15, seekRange: 16, width: 18, facing: Math.PI / 2, ...spreadDR(r) })) },
      ally: { limit: 12, make: (r, at) => (room(r, 20), ally(r, '井伊の新手', at, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }], II, { order: 'hold', aggro: 15, seekRange: 16, width: 16, fullStrength: true, ...spreadDR(r) })) } });
    // 11/15 クラウドさ（K338 天王寺の物差し）：歩いて近づく間も、本人の前 60m に本物が 40 人以上（足りなければ前 45m に新手。天王寺と同じ frontFill）
    frontFill(rt, { active: () => centralReserves, limit: 16,
      enemy: (r, at, face) => (room(r, TOUCH ? 13 : 23), foe(r, '宇喜多の新手', at, [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: TOUCH ? 8 : 18 }], UKITA, { order: 'hold', aggro: 15, seekRange: 16, width: 18, facing: face, ...spread21(r) })),
      ally: (r, at, face) => (room(r, TOUCH ? 11 : 18), ally(r, '井伊の新手', at, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: TOUCH ? 7 : 14 }], II, { order: 'hold', aggro: 15, seekRange: 16, width: 16, facing: face, fullStrength: true, ...spread21(r) })) });
    huntPlayer(rt, F);
    if (F.step === 7 && near(rt.player.u.pos, RLINE, 40)) this.quietSally(rt, dt, 7);
    // 11/19 クラウド k06 持ち主：⑧（寝返りから大谷の崩れまで 197秒）で本人の討ち取り1（act bot 1803秒）。小早川の下山を待つ間、本人の前に敵が来ない。
    //   史実でも大谷勢は寝返った小早川を二度三度押し返した。⑧も線のそばで十秒空けば、平塚・戸田の新手が本人へ打って出る（三度まで・数えには入れない）
    if (F.step === 8 && F.turned && near(rt.player.u.pos, RLINE, 80)) this.quietSally(rt, dt, 8);   // 11/19 06:15 クラウド k06 持ち主：印は線から九十歩まで大谷方を探すので、打って出る場も八十歩へ（act bot 0550・0600 三回とも⑧の討ち取り0）
    // 11/18 夜50-20：寝返った小早川・脇坂の兵が、持ち場へ戻る道で塀に当たり二十秒立った（act bot 1607秒 (-279,-91)・前の回 (-406,-201) 石田の本陣の塀）。
    //   ⑩からは持ち場が柵の内へ寄っていれば柵の東の野へ戻す。八秒動けず、持ち場との間に塀がある兵は、本人から五十歩より遠ければ外す（見えない所で消す）
    if (F.step >= 10 && rt.t >= (F.turnWallT || 0)) {
      F.turnWallT = rt.t + 2;
      const me = rt.player.u.pos;
      for (const [g, dz] of [[F.kobaG, 40], [F.wakiG, 24]]) {
        if (!alive(g)) continue;
        if (g.anchor && g.anchor.x < FENCE_X + 4) g.anchor = { x: SAKON_FRONT.x + 20, z: SAKON_FRONT.z + dz };
        for (const u of g.units) {
          if (!u.alive || u.gone || u.name) continue;
          const q = u._twP || (u._twP = { x: u.pos.x, z: u.pos.z, t: rt.t });
          if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 0.6) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
          if (rt.t - q.t < 8) continue;
          const to = u.moveTo || g.dest || g.anchor;
          if (to && rt.army.wallBetween(u.pos, -1, to) && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 50) drop(rt, u);
        }
      }
    }
    // 11/19 クラウド 夜50-35：⑨以降（1173秒）藤堂の槍の手の足軽が (-411,47) で attack のまま、塀の向こうの敵25mを行き先 (-413,45) に追って二十秒動かなかった（act bot ★★×9・行き先があるのに止まる）。
    //   藤堂・京極の手の兵が十二秒動かず、まだ行き先を持つ時は、行き先を捨てて今の場所を陣（anchor）にした槍合わせへ替える（二秒ごと）
    if (rt.t >= (F.tkChkT || 0)) {
      F.tkChkT = rt.t + 2;
      for (const g of [F.todoL, F.kyoL]) if (alive(g) && g.order === 'attack' && g.dest) {
        let stuck = false;
        for (const u of g.units) if (u.alive && !u.gone) {
          const q = u._k06q;
          if (q && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1) { u._k06t = (u._k06t || 0) + 2; } else { u._k06q = { x: u.pos.x, z: u.pos.z }; u._k06t = 0; }
          if (u._k06t >= 12) stuck = true;
        }
        if (stuck) { const c = g.center(); g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.aggro = 14; g.seekRange = 20; for (const u of g.units) u._k06t = 0; }
      }
    }
    // 11/20 クラウドさ（kaito_now 3 天王寺の出来に・本人が一人にならない）：段4〜5で本人の主の井伊の手・鉄砲衆が宇喜多の前の持ち場に残り、
    //   本人が宇喜多へ寄ると六十歩離れていた（描かずの数え 220秒 鉄砲衆の芯まで60m・三十歩内0）。四十歩より離れたら、槍を合わせたまま陣を本人の方へ六割寄せる（二秒ごと）
    // 11/20 クラウドか（同じ・後半）：⑦⑧の右翼でも、本人が大谷の手を追って線から三十歩出ると、藤堂・京極・井伊の手が線に残り
    //   三十歩内の味方が 4〜12 人に痩せた（描かずの数え 580・600秒）。⑦⑧は右翼の五つの手も、三十歩より離れたら同じく本人の方へ六割寄せる
    const late16 = K1216F && (F.step === 6 || F.step === 10 || F.step === 11);
    if ((F.step === 4 || F.step === 5 || F.step === 7 || F.step === 8 || late16) && !F.ending && rt.t >= (F.iiNearT || 0)) {
      F.iiNearT = rt.t + 2;
      const P = rt.player.u.pos, right = F.step >= 7 && !late16;
      if (late16) for (const g of [F.ii, F.iiGun]) if (alive(g) && g.order === 'move' && g.dest && Math.hypot(g.center().x - P.x, g.center().z - P.z) > 45) {
        // 段6・10・11：行き先へ歩く途中でも、本人から四十五m より離れたら行き先を本人の脇へ（数騎は本人と一つの塊で動く）
        const c = g.center(); g.dest = { x: P.x + (c.x - P.x) * 0.2, z: P.z + (c.z - P.z) * 0.2 };
      }
      for (const g of right ? [F.ii, F.iiGun, F.todo, F.todoL, F.kyoL] : [F.ii, F.iiGun]) if (alive(g) && g.order === 'attack') {
        const c = g.center();
        if (Math.hypot(c.x - P.x, c.z - P.z) > (right ? 30 : 40)) { g.anchor = { x: c.x + (P.x - c.x) * 0.6, z: c.z + (P.z - c.z) * 0.6 }; g.dest = null; g.path = null; g.onArrive = null; }
      }
    }
    // 12/12 JPjoy t57（kaito 12/12 写真 sekigahara_1212_empty_shards「段6 押し返す段なのに周りの丘に兵がいない」）：描かずの数え 533秒で本人の四十歩内は味方7・敵22、
    //   福島の二陣（百人余り）は四十五〜六十五歩後ろ・明石・岡越前の備は散っていた。兵は足さず（数は同じ＝重さ同じ）、百二十歩内の福島の手と宇喜多の備（明石・岡越前・長船・浮田）を
    //   本人から三十歩より離れたら本人の方へ半分寄せる（二秒ごと）。?k1212t57=0 で前
    if (K1212T57 && (F.step === 4 || F.step === 5) && !F.ending && rt.t >= (F.t57T || 0)) {
      F.t57T = rt.t + 2;
      const P = rt.player.u.pos, me = rt.player.u.team;
      for (const g of rt.army.groups) {
        if (!g || g.routed || g.count < 3 || g.noAI || g.historicalOrders || g.stay) continue;
        if (!(g.team === me ? /^福島/ : /明石|宇喜多|岡越前|長船|浮田/).test(g.name || '')) continue;
        const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
        if (d <= 30 || d > 120) continue;
        g.anchor = { x: c.x + (P.x - c.x) * 0.5, z: c.z + (P.z - c.z) * 0.5 }; g.dest = null; g.path = null; g.onArrive = null;
        if (g.order !== 'attack') { g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 24); g.seekRange = Math.max(g.seekRange || 0, 30); }
      }
    }
    // 11/20 クラウドわ（kaito_now 3 関ヶ原・本人が一人にならない）：描かずの数え（携帯）で段8（寝返りの後 640〜880秒）は本人の三十歩内の味方が 13→1〜8人、
    //   段10（柵の口 1080秒〜）は 1〜7人。味方は二百人余り残るのに、藤堂・京極・井伊の手は陣前の線に、黒田・加藤の手は左近の前の野に残り、本人だけが大谷の陣・柵の東の野を進んでいた。
    //   段4〜5と同じ型で、四十歩より離れた攻めの手を本人の方へ六割寄せる（二秒ごと）。段10は本人が柵の東にいる時だけ（柵の内へ引き込まない）。小早川・脇坂は柵の東に縛るので入れない
    // 01/02 15:45 UTC クラウド k06 持ち主 K0102SS（act bot 1524：⑪「笹尾山を登り」549〜845秒、井伊直政の手が柵の東の野 (-557,-298) に attack のまま『着いて待つ』三回・本人は独り 385秒）：
    //   toSasao で柵の東の野に縛った井伊の二隊・黒田・加藤の手は、⑪（左近の崩れの後・本人が山を登る間）も野に残っていた→⑪も四十歩より離れた手を本人の方へ六割寄せる（二秒ごと）。
    //   柵が間にあれば先に柵の口へ。数・刃・探す幅・出し入れは同じ・?k0102ss=0 で前
    if ((F.step === 8 && F.turned || F.step === 10 || K0102SS && F.step === 11) && !F.ending && rt.t >= (F.nearPullT || 0)) {
      F.nearPullT = rt.t + 2;
      const P = rt.player.u.pos;
      const gs = F.step === 8 ? [F.todo, F.todoL, F.kyoL, F.ii, F.iiGun] : F.step === 11 ? (K0102SS ? [F.ii, F.kuroG, F.kato] : []) : P.x > FENCE_X + 6 ? [F.kuroG, F.kato] : [];
      if (F.step === 11) for (const g of gs) if (alive(g) && g.order === 'attack' && !g.routed) {   // K0102SS：⑪は柵の線で向こうなら柵の口へ、口を越えたら本人の方へ
        const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) <= 40) continue;
        const to = rt.army.wallBetween?.(c, -1, P) ? { x: GAP.x + (c.x > GAP.x ? 6 : -6), z: GAP.z } : { x: c.x + (P.x - c.x) * 0.6, z: c.z + (P.z - c.z) * 0.6 };
        g.anchor = to; g.dest = null; g.path = null; g.onArrive = null; g.guard = false;
      }
      if (F.step !== 11) for (const g of gs) if (alive(g) && g.order === 'attack') {
        const c = g.center();
        if (Math.hypot(c.x - P.x, c.z - P.z) > 40) { g.anchor = { x: c.x + (P.x - c.x) * 0.6, z: c.z + (P.z - c.z) * 0.6 }; g.dest = null; g.path = null; g.onArrive = null; }
      }
      if (K1226SG && F.step === 10 && P.x > FENCE_X - 4 && near(P, GAP, 70)) {
        let en = 0, al = 0;
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.isStruct) continue;
          const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
          if (u.team === 1 ? d < 12 && ++en : d < 8 && u.team === 0 && ++al) { /* 数えるだけ */ }
        }
        if (en >= 6 && al <= 2) {
          const at = { x: Math.max(P.x, FENCE_X + 3), z: P.z };
          for (const g of [F.kuroG, F.kato, F.ii, F.iiGun]) if (alive(g) && !g.routed && g.order === 'attack') {
            const c = g.center(); if (c.x < FENCE_X + 2) continue;
            g.anchor = { x: at.x + (c.x - at.x) * 0.15, z: at.z + (c.z - at.z) * 0.15 }; g.dest = null; g.path = null; g.onArrive = null;
            g.aggro = Math.max(g.aggro || 0, 20); g.seekRange = Math.max(g.seekRange || 0, 24);
          }
        }
      }
    }
    splitFront(rt, F);
    // 11/18 夜50-20：藤堂・京極の隊の侍が平塚の前の行き先 (-363,153) の十三歩手前で味方に詰まり、move のまま二十秒止まった（act bot 388秒）。
    //   右翼の味方の手は、行き先の二十歩内まで来たら着いたと見て、その場で槍を合わせる（二秒ごと）
    //   11/18 21:00 クラウド k06 持ち主：⑥で右翼へ移る井伊の手・鉄砲衆も同じ型（段7 の始め 380秒ごろ持ち場の四十歩後ろで二十秒）→同じ扱いに入れる
    if (rt.t >= (F.rwArriveT || 0)) {
      F.rwArriveT = rt.t + 2;
      // 11/28 21:10 クラウド k06 持ち主（K582）：④⑤で宇喜多の前へ寄せる井伊・福島の手も、行き先の十六m 手前で move のまま隊速0で二十秒立った
      //   （act bot 2041・2052 の168〜211秒・444秒 ★★3回）→同じく二十歩内で着いたと見て槍を合わせる
      // 11/28 23:05 クラウド k06 持ち主（K582）：②で本人の前へ寄る井伊の槍の手も、行き先の三m で move のまま二十秒立った（act bot 2257 の109秒★2回）→二十歩内で着いた見なし（goTo の構えへ）
      for (const g of F.step === 2 ? [F.todo, F.todoL, F.kyoL, F.ii] : F.step === 6 ? [F.todo, F.todoL, F.kyoL, F.ii, F.iiGun] : F.step === 4 || F.step === 5 ? [F.todo, F.todoL, F.kyoL, F.ii, F.iiGun, F.fuku, F.fukuB] : [F.todo, F.todoL, F.kyoL]) if (alive(g) && g.order === 'move' && g.dest && near(g.center(), g.dest, 20)) { if (g.onArrive) g.onArrive(g); else { g.order = 'attack'; g.aggro = 24; g.seekRange = 30; } }
      // 11/28 22:55 クラウド k06 持ち主（K582）：④⑤で attack に変わった福島・井伊の槍の手が、行き先の七m 内で隊速0のまま二十秒立った
      //   （act bot 2245 の183秒 ★★4回・近い敵は布陣の表の宇喜多の二・三の備 23〜30m）→行き先に着いて四十m 内に敵の塊があれば、その塊へ行き先を移す
      // 11/28 23:20 クラウド k06 持ち主（K582）：⑩で柵の口から打って出た石田の新手が move のまま行き先を失い、一点に十人重なって止まった（act bot 2314 の1087秒★★）→本人へ槍を向け直す
      for (const g of [...(F.qs10?.groups || []), ...(F.qs9?.groups || []), ...(F.qs7?.groups || [])]) if (alive(g) && !g.routed && g.order === 'move' && !g.dest) goAttack(g, rt.player.u.pos, 30, 40);
      // 11/28 23:58 クラウド k06 持ち主（K582）：⑤の井伊の手（291秒）と⑦の藤堂・京極の隊（線の (-267,148)）も、着いた行き先で四十〜六十m 先の敵を前に
      //   attack のまま二十秒立った（act bot 2343 の2本・型＝着いて待つ）→④⑤だけだった行き先の移しを⑤〜⑧の右翼と井伊の手にも掛け、槍を交えていない時は六十m まで探す
      //   ⑥は右翼へ移る途中なので掛けない（宇喜多の前へ引き戻さない）
      const wide = F.step === 5 || F.step === 7 || F.step === 8;
      if (F.step === 4 || wide) for (const g of F.step <= 5 ? [F.fuku, F.fukuB, F.ii] : [F.todo, F.todoL, F.kyoL, F.ii]) {
        if (!alive(g) || g.order !== 'attack' || !g.dest || !near(g.center(), g.dest, 12)) continue;
        const idle = !g.units.some((u) => u.alive && (u.target || u.atk));
        const c = g.center(); let best = null, bd = wide && idle ? 60 : 40;
        //   ⑦⑧は本人の三十五歩内の塊だけ（本人の方へ寄せる下の決まりと引っ張り合わない）
        const PP = rt.player.u.pos, nearP = F.step >= 7;
        for (const h of rt.army.groups) if (h.team !== g.team && h.count >= 3 && !h.routed) { const hc = h.center(), d = Math.hypot(hc.x - c.x, hc.z - c.z); if (d < bd && (!nearP || Math.hypot(hc.x - PP.x, hc.z - PP.z) < 35)) { bd = d; best = hc; } }
        if (best && bd > 10) { g.dest = { x: best.x, z: best.z }; g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 30); }
      }
    }
    if (F.ending || !F.step) return;
    // 平塚・戸田は藤川台の前を守る。応戦で敵を追っても、笹尾山への道まで出て行かない。
    // 寝返り後の討死・敗走には帰陣の下知を重ねない。
    // ⑦からは藤堂・京極の脇の線まで押し出し、そこで押し合う
    const OA = (F.step || 0) >= 7 ? OTANI_FRONT : HIRA;
    if (!F.turned && alive(F.otani) && F.otani.order !== 'move' &&
      (!near(F.otani.center(), OA, 40) || F.otani.leader?.alive && !near(F.otani.leader.pos, OA, 40))) { if (OA === HIRA) goTo(F.otani, HIRA); else goAttack(F.otani, OA, 24, 30); }
    const P = rt.player.u.pos;
    // 11/11 クラウドわ：旗本だけ先に着くと onArrive が一度きりで掛け直されず、家康が陣場野に座らないまま⑩の勝ちが来なかった（act bot：島津を161秒受けても1260秒で失敗）。
    //   八十秒経っても未着なら到着判定を掛け直す。足止めの救済も歩幅で進め、幕・柵を越えて床几へ飛ばさない。
    // 11/11 クラウドす：床几は桃配山の幕の内にあり、家康だけが幕と床几に挟まって一歩も出られず（旗本の輪は先に陣場野へ）、八十秒後の救済も
    //   毎コマ少し揺れるので「止まった」と見なされず、⑩で島津を受け続けても勝ちが来なかった（act bot 1260秒で失敗・家康は (322,146) のまま）。
    //   三秒で一歩も進まなければ、画面の外なら旗本の輪の中へ移し（遠くで見えない）、見える所なら歩幅で押す。
    if (F.honjinMoving && !F.jinba && rt.t - (F.honjinT || 0) > 15 && alive(F.ieyasu)) {
      const g = F.ieyasu, u = F.ieyasuU, d = { x: IEYASU1.x, z: IEYASU1.z - 5.4 };
      // 11/18 クラウド（k06 持ち主）：床几の前 5.4m で止まった家康を輪の中心へ寄せ、また床几へ歩いて戻るのをくり返していた（act bot 834秒・29回）。
      //   着いたと見なす輪を 6.5m に広げ、救済は行き先（床几の前）へ歩幅で押す。押せない時だけ、画面の外なら行き先へ歩幅4mで寄せる（輪の中心へは寄せない）。
      if (u?.alive && !u.gone && !near(u.pos, d, 6.5) && (F.honjinChkT = (F.honjinChkT || 0) - dt) <= 0) {
        F.honjinChkT = 3;
        const last = F.honjinLast || (F.honjinLast = { x: u.pos.x + 9, z: u.pos.z, remaining: dist(u.pos, d) + 9 });
        // 幕の脇を往復して動いていても、行き先へ近づけていなければ足止めとみなす。
        if (dist(u.pos, last) < 1.5 || dist(u.pos, d) >= last.remaining - 1.5) {
          const length = dist(u.pos, d), step = Math.min(4, length);
          const out = F.honjinPush || (F.honjinPush = { x: 0, y: 0, z: 0 });
          const dx = (d.x - u.pos.x) / length, dz = (d.z - u.pos.z) / length;
          let q = localPoint(rt.army, u, out, u.pos.x + dx * step, u.pos.z + dz * step);
          // 幕の正面で進めない時は、通れる左右の脇へ回る。
          if (dist(q, u.pos) <= 0.3) q = localPoint(rt.army, u, out, u.pos.x - dz * step, u.pos.z + dx * step);
          if (dist(q, u.pos) <= 0.3) q = localPoint(rt.army, u, out, u.pos.x + dz * step, u.pos.z - dx * step);
          if (dist(q, u.pos) > 0.3) {
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z);
          } else if (u.offscreen) {
            const nx = u.pos.x + (d.x - u.pos.x) / length * step, nz = u.pos.z + (d.z - u.pos.z) / length * step;
            if (rt.world.walkable?.(nx, nz) !== false) { u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u.moveTo = null; }
          }
        }
        last.x = u.pos.x; last.z = u.pos.z; last.remaining = dist(u.pos, d);
      }
      // 目の前を歩く家康は到着まで待つ。近くて移せなかった時に到着だけ確定すると、
      // 桃配山の道中に座った家康と、陣場野の空の幕が離れて残ってしまう。
      g.dest = d;
      if (u?.alive && !u.gone && !near(u.pos, d, 6.5)) {
        g.order = 'move'; g.onArrive = F.honjinArrive;
      } else {
        g.onArrive = null; F.honjinArrive?.(g);
      }
    }
    // 味方の損耗だけで主人公の任務を失敗にしない。討たれた時の扱いは共通のやり直しへ。
    if (F.step === 1) {
      // 12/14 kaito「福島隊を横切る時に会話をして。『抜け駆けか？』みたいな会話も」：始まりの二十五秒で咎めると、桃配山から出た本人はまだ福島の五百m 手前で、
      //   脇を抜ける時には何も起きなかった。本人か数騎が福島の隊（今いる所）の四十五m に入った時に、福島の兵が見咎め→可児才蔵が槍で止め→井伊が物見と返す。
      //   遅れても本人が福島の陣より西へ抜けた時か二百四十秒で出す（口火は掛け合いを聞き終えてから）。?k1214kani=0 で前
      const fkC = alive(F.fuku) ? F.fuku.center(F._fkC || (F._fkC = {})) : FUKU;
      const kaniGo = K1214KANI
        ? near(P, fkC, 45) || near(P, FUKU, 45) || alive(F.ii) && (near(F.ii.center(), fkC, 40)) && near(P, fkC, 90) || P.x < Math.min(FUKU.x, fkC.x) - 20 || rt.t - F.s1t > 240
        : near(P, FUKU, 30) || alive(F.ii) && near(F.ii.center(), FUKU, 30) || rt.t - F.s1t > 25;
      if (F.kaniWait && kaniGo) {
        F.kaniWait = false;
        if (K1214KANI) {
          F.kaniDoneT = rt.t + 17.5;   // 掛け合いを聞き終えてから口火を切る
          rt.say('福島の兵', 'おい、赤備えが前へ出るぞ。抜け駆けか？', 2.8);
          rt.after(3.2, () => rt.say('可児才蔵', '待たれよ！　今日の先陣は福島左衛門大夫。抜け駆けは許さぬぞ！', 3.5));   // 咎めたのは福島の先手の可児才蔵（通説）
          rt.after(7.2, () => rt.say('井伊直政', '井伊直政でござる。松平忠吉さまと共に、物見の最中なり', 3.3));
          rt.after(10.9, () => rt.say('井伊直政', '忠吉さまは初陣ゆえ、戦の始まりようを見せたいのでござる。通られよ', 3.4));
          rt.after(14.6, () => rt.say('可児才蔵', '……物見ならば、通られよ。ただし先に撃つは許さぬ', 2.8));
        } else {
          F.kaniDoneT = rt.t + 11.8;
          rt.say('可児才蔵', '待たれよ！　今日の先陣は福島左衛門大夫。抜け駆けは許さぬぞ！', 3.5);
          rt.after(4.2, () => rt.say('井伊直政', '井伊直政でござる。松平忠吉さまと共に、物見の最中なり', 3.5));
          rt.after(8.2, () => rt.say('井伊直政', '忠吉さまは初陣ゆえ、戦の始まりようを見聞させたいのでござる。通られよ', 3.6));
        }
      }
      // 主人公・赤備え・鉄砲衆が揃ってから撃ちかける。時刻だけでは一人の抜け駆けを済みにしない。
      F.joined1 = near(P, NK, 18) ? (F.joined1 || 0) + dt : 0;
      // 12/12 10:10 UTC クラウド k06 持ち主（act bot 携帯 0952 POSLOG：本人は 209秒に両陣の間の印に着いたが、数騎は「かかれ」までの歩き（kakare.js）で二百m 後ろを
      //   毎秒二m で寄せ、口火の 282秒まで七十秒なにも起きなかった＝「行き先の印に着いても六秒なにも起きない」★★）：本人が数騎より二十m 先にいれば、数騎は駆け足で追う（?k1212rd=0 で前）
      // 12/19 05:55 UTC クラウド k06 持ち主（act bot 携帯 0538 POSLOG：本人は 213秒に印に着いたが、数騎は七十秒で小走りを戻した後の歩き（毎秒二m）で百m 後ろにいて、
      //   口火の 250秒まで四十秒なにも起きなかった＝★★「着いても六秒何も起きない」0412・0419・0538 の三本とも）：本人が印の三十m 内で待ち、数騎が三十m より後ろの間だけ
      //   数騎を駆け足（5.2・段2で戻す）で寄せる（12/12 17:05 の試しは数騎が先に駆けて本人と離れたので、本人が先に着いた時だけにした）。?k1219rc=0 で前
      if (K1219RC && K825 && alive(F.ii) && near(P, NK, 30)) {
        const c = F.ii.center(F._iiC || (F._iiC = {}));
        if (!near(c, P, 30)) {
          if (F.ii._sp1219 == null) { F.ii._sp1219 = F.ii.speed; F.ii.speed = Math.max(F.ii.speed || 0, 5.2); F.ii.tailTol = Math.max(F.ii.tailTol || 0, 18); }   // 列の伸びを十八m まで許し、角ごとに後尾を待たせない（岩崎の手と同じ g.tailTol）
        }
      }
      // 12/23 k1223ii：数騎は本人の九m ほど後ろに付いて駆ける（lead 正＝数騎が先）。本人が先へ離れれば駆け（5.2）、数騎が本人を追い越せば落として待つ（2.4）
      //   （本人の前六m を保つ形は十四騎が画面の正面に大きく映り、重さの帳が描く回数 128→153・一コマ +18% で ✕＝前と同じく本人の後ろに付ける）
      if (K1223II && K825 && F._ii1223 && alive(F.ii) && F.ii._sp1219 == null) { const c = F.ii.center(F._iiC || (F._iiC = {})), lead = dist(P, NK) - dist(c, NK); F.ii.speed = K0102IM ? Math.max(2.4, Math.min(5.8 * II_X, 4.9 * II_X + (K0102D - lead) * 0.25)) : Math.max(2.4, Math.min(5.2 * II_X, 3.8 * II_X + (-9 - lead) * 0.2)); F.ii.catchUp = true; for (const u of F.ii.units) if (u.alive && !u.isPlayer) u._sqCatch = true; }   // 地形の疲れ（army_move の u.tire・七十秒で足が六割）で鈍らせない（八尾若江の手勢と同じ印 catchUp）
      // k0102im：本人が立ち止まる・寄り道をする時は、二十二m 先でその場に止まって待ち、本人が歩き出したらすぐまた駆け出す（足を緩めるだけでは共通の足の下限で 169m まで離れ、見えなくなった）
      if (K0102IM && K825 && F._ii1223 && alive(F.ii)) {
        const g = F.ii, c = g.center(F._iiC || (F._iiC = {})), dP = dist(P, NK), ahead = F._imAhead = dP - dist(c, NK);
        F._imV = (F._imV ?? 5) + (((F._imP ?? dP) - dP) / Math.max(dt, 1e-3) - (F._imV ?? 5)) * Math.min(1, dt * 2); F._imP = dP;   // 本人が行き先へ寄る速さ（半秒ならし）
        // 下知を替えると伝わる間（signalWait）で出足が八秒遅れるので、「進む」のまま要の足の上限だけを落として止め、戻して出す
        if (!F._imW && ahead > 20 && F._imV < 1.2 && !near(c, NK, 24)) { F._imW = true; g.footRunCap = 0.01; }
        else if (F._imW && (F._imV > 2 || ahead < 12)) { F._imW = false; g.footRunCap = 5.8 * II_X; }
      }
      if (K1212RD && K825 && alive(F.ii) && !F.ii._kkDone) { const c = F.ii.center(F._iiC || (F._iiC = {})); if (Math.hypot(P.x - NK.x, P.z - NK.z) + 20 < Math.hypot(c.x - NK.x, c.z - NK.z)) kakareNow(F.ii); }
      // 11/28 14:58 クラウド k06 持ち主（act bot --mobile --q=mem=4 1448-2：81秒 本人が先手前に着いて四十秒待つ★★）：井伊の鉄砲衆が行き先を失い (-292,88) で止まった。
      //   揃う前に行き先を失った赤備え・鉄砲衆は、三秒ごとに先手前へ歩かせ直す（数と速さは同じ）
      if ((F.re1t = (F.re1t || 0) + dt) > 3) {
        F.re1t = 0;
        if (!K825 && alive(F.iiGun) && !near(F.iiGun.center(), NK, 16) && (F.iiGun.order !== 'move' || !F.iiGun.dest)) goTo(F.iiGun, { x: NK.x, z: NK.z + 2 });
        if (!F._imW && alive(F.ii) && !near(F.ii.center(), NK, 24) && (F.ii.order !== 'move' || !F.ii.dest) && F.ii.order !== 'path') goTo(F.ii, K1212C ? { ...NK } : { x: NK.x + 6, z: NK.z - 8 });
      }
      const assembled = (K825 || alive(F.iiGun) && near(F.iiGun.center(), NK, 16)) && alive(F.ii) && near(F.ii.center(), NK, 24);
      if (K825) {
        // 数騎が両陣の間に揃い、本人がそばにいる時に、直政が火蓋を切らせる（口火＝段の移り）。着いた事では済ませない。本人が来なければ数騎は待つ
        const withRiders = alive(F.ii) && near(P, F.ii.center(F._iiC || (F._iiC = {})), 26);
        // 隊列の後尾が道に詰まって中心が届かなくても、先着した数騎と本人が揃えば口火を切る。
        const ridersHere = alive(F.ii) && F.ii.units.some((u) => u.alive && !u.gone && near(u.pos, NK, 24) && near(u.pos, P, 26));
        if (!F.k825Fire && !F.kaniWait && rt.t >= (F.kaniDoneT || 0) && (assembled && (withRiders || rt.t - F.s1t > 100 && near(P, NK, 60)) || F.joined1 >= (K1212RD ? 12 : 40) && ridersHere)) {   // 12/12 k1212rd：先着の数騎と本人が揃えば十二秒で口火（前は四十秒待った）
          F.k825Fire = rt.t;
          rt.say('井伊直政', 'ここでよい。宇喜多の先手が目の前じゃ。……鉄砲、構え', 3);
          rt.after(3.5, () => { if (F.step === 1) this.stage2(rt); });
        }
      } else
      // 道中で隊の一部が詰まっても、本人が先手前で待っていれば口火を切る。
      if (near(P, NK, 18) && !F.kaniWait && rt.t >= (F.kaniDoneT || 0) && (assembled || F.joined1 >= 40)) this.stage2(rt);
      // 何もしなくても物語は進む（kaito 11/3 K203）：赤備えと鉄砲衆が先手前に揃って九十秒たてば、本人が来なくても口火を切る（本人は後から追う）
      else if (!F.kaniWait && rt.t >= (F.kaniDoneT || 0) && assembled && rt.t - F.s1t > 90 && near(P, NK, 40)) this.stage2(rt);   // 12/11 JPjoy（kaito 12/06「何もしなくても段が進むのは不可」）：本人が先手前に来た時だけ
      // 片方の隊が道で詰まっても、先手前に着いた隊がいれば開戦を止め続けない。
      else if (!F.kaniWait && rt.t >= (F.kaniDoneT || 0) && rt.t - F.s1t > 120 &&
        near(P, NK, 40) && (alive(F.iiGun) && near(F.iiGun.center(), NK, 36) || alive(F.ii) && near(F.ii.center(), NK, 36))) this.stage2(rt);
      // 両隊とも道で止まっても、咎めを聞いた後は開戦を待ち続けない。
      else if (!F.kaniWait && rt.t >= (F.kaniDoneT || 0) && rt.t - F.s1t > 150 && near(P, NK, 40)) this.stage2(rt);
    } else if (F.step === 2) {
      // 物見が残る間だけ、本人の組でない味方の刃を四割に（⑩と同じ。描かずの見張りで井伊の手が物見八人を本人より先に討ち切り、段2の討ち取り0のまま）
      const raidOn = (F.raid2 || []).some(alive);
      // 11/18 23:15 クラウド k06 持ち主：物見の組の真ん中が行き先の六歩に入らず、本人の三歩に来ても move のまま二十秒斬り合わなかった（描かずの足跡 71〜95秒）→誰か一人が本人の十二歩に入れば攻めに移す
      for (const g of F.raid2 || []) if (alive(g) && g.order === 'move' && g.units.some((u) => u.alive && !u.gone && near(u.pos, P, 12))) { g.order = 'attack'; g.aggro = 24; g.seekRange = 30; g.dest = null; g.onArrive = null; }
      if (raidOn && !F.ally10) { F.ally10 = new Map(); for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { F.ally10.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; } }
      else if (!raidOn && F.ally10) this.ally10Back(rt);
      // 三度撃ちかけ終えて、主人公が鉄砲衆の脇にいれば退く
      // 本人が鉄砲衆の脇に来なくても、撃ちかけ終えて百秒たてば井伊は退く（K203 物語は進む）
      // 11/19 クラウド k06 持ち主：物見は七十七歩奥から駆けて二十三秒で着き、着いて十秒で段3へ移り退いた（描かずの足跡 79秒着・89秒段3。act bot 段2 の討ち取り 0）。
      //   本人の十二歩内に物見の兵が残る間は、七十五秒まで退きの下知を待つ（斬り合いの途中で退かせない）
      const raidHere = (F.raid2 || []).some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 12))) && rt.t - F.s2t < 75;
      // K1489：本人が討つまで次の段へ進めない（k1489_task.js・?k1489=0 で前）
      const own2 = ownTask(rt, 'k06-2', 1, F.raid2);
      if (own2 && F.vol >= 6 && !raidHere && (rt.t - F.s2t > 40 && near(P, NK, 36) || rt.t - F.s2t > 100 && near(P, NK, 70))) this.stage3(rt);
    } else if (F.step === 3) {
      // 12/27 20:40 UTC クラウド k06 持ち主 K1227M3（act bot 携帯 2021＝289秒 倒れた：③「福島隊の脇へ駆け戻り」の 262〜289秒、退く本人を延原土佐の備 一・二と本多政重の備の十六人が
      //   attack と move で追い続け、息十八で囲まれて命百から五秒で〇＝⑥の道中と同じ「退く道で西軍の備が本人を追い続ける」形。⑥の縛り（K1219M6）は⑥の間だけだった）
      //   →③の間も一秒ごとに、本人の六十m 内の西軍の備（明石の隊と鉄砲は筋書きの押し出しなので除く）を⑥と同じ型（本人と逆へ二十五m の持ち場・持ち場から打って出るのは十二歩）で縛り、
      //   本人を狙う兵が十m より離れたら狙いを外す（数と刃は同じ・?k1227m3=0 で前）
      if (NEW15 && K1219M6 && K1227M3 && rt.t >= (F._m3At || 0)) {
        F._m3At = rt.t + 1;
        retreatBind(rt, P, '_m3', W6RE, (g) => g === F.akashi || g === F.akaGun);
      }
      if (F.akaWait && alive(F.akashi) && (!alive(F.fuku) || near(F.fuku.center(), UKITA_F, 45) || (K825 ? F.fukuGone && rt.t - F.fukuGone > 25 : rt.t - F.s3t > 35))) { F.akaWait = false; F.akashi.order = 'attack'; F.akashi.aggro = 40; F.akashi.seekRange = 60; }
      // 11/14 クラウドし K127：退く道で宇喜多の寄せに揉まれて BACK の14m に入れず③が162秒続いた回（act bot 2228）。物語は進む（K203）：45秒で40m 内・75秒で福島隊の槍合わせへ
      if (K825) {
        // 数騎が戻れば（遅くとも十八秒で）福島勢が後ろから押し出す。段は福島勢が本人の所へ来た時（出来事）に進む。着いただけでは進めない
        if (!F.fukuGone && rt.t - F.s3t > 4 && (!alive(F.ii) || near(F.ii.center(F._iiC || (F._iiC = {})), RET825, 12) || rt.t - F.s3t > 20)) this.fukuGo(rt);
        if (F.fukuGone && alive(F.fuku)) {
          const fc = F.fuku.center(F._fkC || (F._fkC = {}));
          // 福島勢が本人の所まで来た（そばを駆け抜ける・本人より宇喜多の側へ出た）時に段を移す
          const reach = F.fuku.units.some((u) => u.alive && !u.gone && near(u.pos, P, 12)) || dist(fc, UKITA_F) < dist(P, UKITA_F) - 4 && near(fc, P, 40);
          // 福島勢が先に敵陣へ着いた後は、追い続けなくても突撃を見届けたことにする。
          // 隊列が途中で詰まっても、本人が先手前まで続いていれば長く待たせない。
          if (reach && rt.t - F.fukuGone > 6 || near(fc, UKITA_F, 50) || rt.t - F.fukuGone > 90 && near(P, UKITA_F, 110)) this.stage4(rt);
        } else if (F.fukuGone && !alive(F.fuku) && near(P, UKITA_F, 110)) this.stage4(rt);
        // 福島勢も本人も道中で押し止められても、突撃の下知から二分後は戦線が進む。
        if (F.step === 3 && F.fukuGone && rt.t - F.fukuGone > 120 && near(P, UKITA_F, 110)) this.stage4(rt);
      } else
      if (near(P, BACK, 14) && rt.t - F.s3t > 6 || near(P, BACK, 40) && rt.t - F.s3t > 45 || rt.t - F.s3t > 75 && near(P, BACK, 90)) this.stage4(rt);
    } else if (F.step === 4) {
      if (F.akaWait && alive(F.akashi)) { F.akaWait = false; F.akashi.order = 'attack'; F.akashi.aggro = 40; F.akashi.seekRange = 60; }
      const left = nOf(F.akashi, F.akaGun, F.ukita2);
      F.ek = (F.akaN || 0) - left;
      // 春日神社に残ったまま味方が敵を減らしても、藤下へ続いた目標は済ませない。
      const fighting4 = (near(P, UKITA_F, 90) || K1214PIN && near(P, ukFront(rt), 60)) && [F.akashi, F.akaGun, F.ukita2, ...(F.qs4?.groups || []), ...(K1214PIN ? rt.army.groups.filter((g) => g.team === 1 && /宇喜多|本多政重|延原|長船|岡越前|宍甘|浮田/.test(g.name || '')) : [])].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25)));
      if (near(P, UKITA_F, 55) || fighting4) { F.joined4 = true; F.fought4 += dt; }
      // 散った残兵だけで止めない。前線で槍を合わせ続ければ宇喜多の反撃へ移る。
      //   11/13 クラウドさ K126：討ち減らしても七十秒は槍を合わせ続ける（三十八秒で次へ移り、段が細切れだった）
      if (near(P, UKITA_F, 55)) this.quietSally(rt, dt, 4);
      // 11/19 06:50 クラウド k06 持ち主：明石の槍の手が三度とも打って出て尽きた後、印で六秒なにも起きない★★が五回に一回（act bot 0609-2：181秒）。
      //   四度目を出すと討てない明石の付きまといで倒れた（0624-3）→三度出し切って五秒空けば、宇喜多の本隊が押し返しに出る⑤へ移す（K203 物語は進む）
      const S4 = F.qs4;
      // 前線に加わった後で押し戻されても、長い膠着の末には宇喜多の反撃が始まる。
      const own4 = ownTask(rt, 'k06-4', 5, [F.akashi, F.akaGun, F.ukita2, ...(F.qs4?.groups || [])]);
      if (own4 && F.joined4 && ((near(P, UKITA_F, 55) || fighting4) && (left <= Math.round(F.akaN * 0.85) && F.fought4 >= 100 || F.fought4 >= 160 || S4 && S4.n >= 3 && S4.quiet > 5 && F.fought4 >= 25) || F.fought4 >= 25 && rt.t - F.s4t >= 420)) this.stage5(rt);
    }
    // 11/18 夜50-20：④⑤で福島の隊が十六人を割ったら、春日神社の後ろから後備が一度だけ槍を揃えて前へ出る（本人のそばに味方の塊を残す。本物の兵）
    if ((F.step === 4 || F.step === 5) && !F.fukuB && alive(F.fuku) && F.fuku.count < 16) {
      F.fukuB = true; room(rt, 18);
      const c = F.fuku.center();
      F.fukuB = ally(rt, '福島の後備', { x: c.x + 16, z: c.z + 4 }, [{ type: 'samurai', n: 4 }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 11 }], FUKUSHIMA, { fullStrength: true, formation: 'yari', width: 14 });
      F.fukuB.defMult = 1.8;
      const pp = rt.player.u.pos;
      goAttack(F.fukuB, { x: (c.x + pp.x) / 2, z: (c.z + pp.z) / 2 }, 30, 40);
      rt.say('福島正則', '後備、前へ！　槍を揃えて宇喜多を押し返せ！', 3);
    }
    if (F.step === 5) {
      // 宇喜多は崩れない。福島隊のそばで押し返しを受けた時間だけを数える（討ち減らしの数でなく持ちこたえ）
      const UF = ukFront(rt);
      const fighting5 = (near(P, UKITA_F, 90) || near(P, UF, 60)) && [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, ...(F.qs5?.groups || [])].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25)));
      if (K1226H5 && !fighting5 && (near(P, UKITA_F, 90) || near(P, UF, 90)) && !(F._h5At > rt.t)) {
        F._h5At = rt.t + 0.5; let n = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.isStruct && !u.fleeing && !u.surrender && Math.abs(u.pos.x - P.x) < 20 && Math.abs(u.pos.z - P.z) < 20 && near(u.pos, P, 20) && ++n >= 2) break;
        F._h5F = n >= 2;
      } else if (fighting5) F._h5F = false;
      if (near(P, UKITA_F, 55) || K1212PIN && near(P, UF, 40) || fighting5 || K1226H5 && F._h5F && (near(P, UKITA_F, 90) || near(P, UF, 90))) F.held5 += dt;

      if (near(P, UKITA_F, 55)) this.quietSally(rt, dt, 5);
      if (!F.wave2b && F.held5 > 28) {
        F.wave2b = true; room(rt, 24);
        F.ukita4 = foe(rt, '宇喜多の二の備', { x: UKITA_F.x - 24, z: UKITA_F.z - 30 }, [{ type: 'samurai', n: 4 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 12 }], UKITA, { morale: 100, noRout: true, aggro: 8, seekRange: 10 });
        // 11/29 07:05 クラウド k06 持ち主（⑤の空き・描かずの足跡 _k06_s5gap 330 226）：二の備は福島の列へ向かい、本人の八十〜百m 先で斬り合ったまま⑤の終わりまで来なかった
        //   →本隊の新手と同じく、寄せきるまでは槍の届く敵だけ見て（aggro 8）上限の外しにも掛けず、本人の槍の届く所へ来る（数・強さは同じ）
        if (alive(F.ukita4)) F.ukita4._noShed = true;
        { const PP = rt.player.u.pos; goAttack(F.ukita4, { x: PP.x - 12, z: PP.z - 4 }, 40, 70); }
        rt.say('明石全登', '宇喜多の槍は一万七千。押し返せ、福島を川まで追え！', 3.5);
      }
      // 11/29 07:20 クラウド k06 持ち主（描かずの足跡 _k06_s5gap 330 226）：二の備は出た四秒後に行き先を失って attack に替わり、本人の百十m 先で⑤の終わりまで立った
      //   →本人の四十五m 内へ寄るまで、三秒に一度だけ本人の槍の届く所へ行き先を掛け直す（寄った後は前のとおり攻める・数と強さは同じ）
      //   本隊の新手（ukita3）も同じく百m 先で attack に替わって立つ事がある（足跡 gap3）ので同じく掛け直す
      const u4Chk = rt.t >= (F.u4ChkT || 0);
      if (u4Chk) F.u4ChkT = rt.t + 3;
      if (u4Chk) for (const g of [F.ukita3, F.ukita4]) if (alive(g) && !g._k06Came) {
        const c = g.center();
        if (Math.hypot(c.x - P.x, c.z - P.z) < 45) { g._k06Came = true; g.aggro = Math.max(g.aggro || 0, 40); g.seekRange = Math.max(g.seekRange || 0, 60); }
        else if (g.order !== 'move' || !g.dest || Math.hypot(g.dest.x - (P.x - 12), g.dest.z - (P.z - 4)) > 20) { goAttack(g, { x: P.x - 12, z: P.z - 4 }, 40, 70); g.aggro = 8; g.seekRange = 10; }
      }
      const own5 = ownTask(rt, 'k06-5', 4, [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, ...(F.qs5?.groups || [])]);
      if (own5 && rt.t >= S5_MIN_T && (F.held5 >= HOLD5S || rt.t - F.s5t >= 420 && F.held5 >= 30)) this.stage6(rt);   // 12/11 JPjoy：前線に出ない本人の段は進めない
    } else if (F.step === 6) {
      // 救援の印は固定の陣前へ。大将が離れたり隊が尽きても、散った隊を追い続けさせない。
      // 12/19 08:00 UTC クラウド k06 持ち主（act bot 携帯 0742-2 の POSLOG：⑥が 587→953秒の三百六十秒。本人は宇喜多の先手の前 (-620,150) で
      //   小西の二の手・長船・浮田・宍甘の備の十三〜十九人に二百五十秒追われ続けて北へ出られなかった。段の始めの縛り（K1216F）は百m 内の備だけで、
      //   後から本人の六十m 内へ寄った備は縛られず、本人を狙った兵は離れても追い続けた）：⑥の間は一秒ごとに、本人の六十m 内の縛っていない西軍の備を
      //   同じ型（本人と逆へ二十五m の持ち場）で縛り、本人を狙う兵が十m より離れたら狙いを外す（数と刃は同じ・?k1219m6=0 で前）
      if (NEW15 && K1216F && K1219M6 && rt.t >= (F._m6At || 0)) {
        F._m6At = rt.t + 1;
        retreatBind(rt, P, '_m6', W6RE, null);
      }
      if (NEW15) { if (near(P, SAKON_FRONT, 45) || rt.t - F.s6t >= 300 && near(P, SAKON_FRONT, 110)) this.stage10(rt); }
      else {
      F.near6 = near(P, RLINE, 35) ? (F.near6 || 0) + dt : 0;
      if (near(P, RLINE, 20) || F.near6 >= 12 || rt.t - F.s6t >= 420) this.stage7(rt);
      }
    }
    // 12/19 14:20 UTC クラウド k06 持ち主（act bot 携帯 1400 の POSLOG：⑪「笹尾山を登り、石田三成の旗本を追い落とす」が 878→1263秒の三百八十五秒・討ち取り二つ。
    //   本人は柵の口の三十〜百m 東 (-465〜-540,-260〜-330) で小西の二の手の四〜二十人に追われて避け続け、三成の旗本へ寄れなかった。⑥の縛り（k1219m6）は⑥の間だけだった）
    //   →⑪の間も一秒ごとに、本人の六十m 内の三成の家中でない西軍の備（小西・宇喜多・大谷の残り）を⑥と同じ型（本人と逆へ二十五m の持ち場）で縛り、本人を狙う兵が十m より離れたら狙いを外す。
    //   石田・島左近・蒲生の手は縛らない（⑪で斬り合う相手・数と刃は同じ・?k1219m11=0 で前）
    // 12/20 00:45 UTC クラウド k06 持ち主（act bot 携帯 0028＝894秒 倒れた：柵の段〈720秒〜・松尾山の前で F.westDown が立つ前〉に本人が柵の口の東 (-560,-250) で
    //   小西の二の備 右の手・小西の二の手・長船の備の十七〜十八人に囲まれ、傷の七割が小西の手。前の回の 793秒の倒れも同じ所）→この縛りを松尾山の前の柵の段にも効かせる（?k1220m10=0 で前）
    if (NEW15 && K1226KR && F.step === 10 && F.westDown && !F.sakonDown && rt.t >= (F._krAt || 0)) {
      F._krAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || g.routed || g.order === 'flee' || !alive(g) || g === F.shima || g === F.mitsu) continue;
        const nm = g.name || '';
        if (/石田|島左近|左近|蒲生|三成|島津/.test(nm) || !KR_RE.test(nm)) continue;
        g.stay = false; g.fixed = false; g.guard = false; g.noRout = false; rout(g);
      }
    }
    if (NEW15 && K1219M11 && F.step === 10 && (F.westDown || K1220M10) && rt.t >= (F._m11At || 0)) {
      F._m11At = rt.t + 1;
      retreatBind(rt, P, '_m11', W10RE, (g) => /石田|島左近|左近|蒲生|三成|島津/.test(g.name || ''));
    }
    // 12/20 04:10 UTC クラウド k06 持ち主（act bot 携帯 0124・0043・2321-3：柵の口の段で石田の後ろの備・島左近の隊の十二〜二十人に囲まれ、十二秒ほどで倒れる回が五本に一本）
    //   →柵の段（F.step 10）の間だけ def.playerAtkMax を三に（player_pressure.js：囲まれて命が半分より上は四人のまま、半分を切った後は三人）。寄る数・刃・敵の数は変えない（?k1220am=0 で前）
    // 12/28 K1227GZ：下の守りの塊（同時に打つ数・ukLow の縛り・床と弾の場面の倍の元）は k06Guard へ移した。K1489 の関（k1489_gate.js）が筋書きを止める間も def.k89HoldTick から毎コマ回す
    k06Guard(rt, F);
    // 討てない将や散った隊の中心ではなく、実際の任務の印への到着に応じる。
    // 出入りだけで声を重ねず、持ち場で敵が接近してから槍を合わせる。寝返り後の反転は妨げない。
    // 11/18 クラウド k06 持ち主：⑨天満山の麓・⑩左近の柵前で、印に着いても六秒なにも起きなかった（act bot 872秒・1129秒）。
    //   印のそばに敵がいない時は、一番近い戦える組（九十歩内）を本人へ寄せる。⑩は左近の手が柵の口から打って出る（史実でも左近は柵を出て黒田に横撃ちされた）。
    // 11/18 クラウド k06 持ち主：⑨で崩した明石・宇喜多の手の足軽が、⑪の島津の段に「攻め」の下知のまま加藤の手の脇で二十秒止まっていた（act bot 1530秒）。
    //   崩した手は二秒ごとに見て、下知が逃げでなければ崩れ直させる（崩れない印 noRout も外す）
    if ((NEW15 ? !!F.westDown : F.step >= 9) && rt.t >= (F.reRoutT || 0)) {
      F.reRoutT = rt.t + 2;
      for (const g of [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, ...(F.qs4?.groups || []), ...(F.qs5?.groups || [])]) if (alive(g) && (g.order !== 'flee' || !g.routed)) { g.noRout = false; rout(g); }
    }
    if (F.step === 4 || F.step === 5 || F.step === 7 || F.step === 8 || F.step === 9 || F.step === 10) {
      // ⑩の印は左近の隊の真ん中に立つ（柵前の点ではない）。着いたと見るのも印と同じ所で
      const pin = F.step === 10 && K1212MK ? pin10(rt) : F.step === 10 && alive(F.sakonG) ? F.sakonG.center() : this.missionPin(rt);
      if (F.contactStep !== F.step) { F.contactStep = F.step; F.contactInside = false; }
      if (!near(P, pin, 18)) F.contactInside = false;
      if (!F.contactInside && near(P, pin, 10) && rt.t - (F.contactT ?? -99) >= 8) {
        F.contactInside = true; F.contactT = rt.t;
        const right = F.step === 7 || F.step === 8;
        rt.say(right ? '平塚為広' : F.step === 10 ? (F.sakonShot ? '石田の兵' : '島左近') : F.step === 9 ? '宇喜多の兵' : '明石全登',
          right ? '刑部さまの前は一歩も通さぬ！' : F.step === 10 ? '押し返せ！　柵の口へ一歩も寄せるな！' : F.step === 9 ? '殿を落とせ！　天満山の麓で食い止めよ！' : '宇喜多の槍、受けてみよ！', 3);
        rt.army.play('eshout', pin, 1.2);
        if (F.step !== 8) {
          const groups = right ? [F.otani, F.otaW1, F.otaW2] : F.step === 10 ? [F.sakonG] : F.step === 9 ? [F.shingari, F.koniR, F.s9rest] : [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4];
          // 印のそばの戦える兵の隊だけを寄せる。護衛を失った不死身の将を一人で呼び出さない。
          const fit = (u) => u.alive && !u.gone && !u.fleeing && !u.invuln && !u.noTarget && !u.campProtected;
          let pick = groups.find((g) => alive(g) && g.units.some((u) => fit(u) && near(u.pos, pin, 12))), best = 90;
          if (!pick) for (const g of groups) if (alive(g)) for (const u of g.units) if (fit(u) && dist(u.pos, P) < best) { best = dist(u.pos, P); pick = g; }
          if (pick) goAttack(pick, P, 24, 30);
          // ⑨で殿と小西の後備が九十歩内に一人もいない時は、天満山の林から宇喜多の残兵が踏みとどまって出る（明石の手の残り）。数えには入れない
          // 11/20 k365-cloud-42：寄せた組が四十歩より遠いと六秒で届かず、印に着いて何も起きなかった（act bot 934秒）。
          //   その時も残兵を出す。前の残兵が尽きていれば三度まで出し直す
          if (F.step === 9 && (!pick || best < 90 && best > 40) && (!F.s9rest || !alive(F.s9rest)) && (F.s9n || 0) < 3) {
            F.s9n = (F.s9n || 0) + 1;
            room(rt, 10);
            const away = dist(P, CENTER9) > 1 ? { x: (CENTER9.x - P.x) / dist(P, CENTER9), z: (CENTER9.z - P.z) / dist(P, CENTER9) } : { x: -1, z: 0 };
            F.s9rest = foe(rt, '宇喜多の残兵', { x: P.x + away.x * 24 - 6, z: P.z + away.z * 24 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }], UKITA, { morale: 70, aggro: 30, seekRange: 34 });
            goAttack(F.s9rest, P, 24, 30);
          }
        }
      }
    }
    // 11/20 k365-cloud-42：⑨の印に着いた時、前に一度印の内へ入っていると（contactInside のまま）声も寄せも起きず、六秒何も無かった（act bot 934秒）。
    //   印の十歩内で二十歩内に敵が四秒いなければ、宇喜多の残兵を本人の前に出す（三度まで・数えには入れない）
    if (F.step === 9 && !F.ending) {
      const q9 = near(P, this.missionPin(rt), 10) && !rt.army.nearestEnemy(rt.player.u, 20);
      F.s9idle = q9 ? (F.s9idle || 0) + dt : 0;
      // 11/21 23:50 クラウド k06 持ち主（act bot 2339-2・870秒：⑨の九十秒目、印に着いて六秒なにも起きない★★）：残兵三度と旗本四度を使い切るか、
      //   前の残兵が生きたまま本人から三十m 外に離れていると出なかった→空き三秒で、前の残兵が近くにいなければ五度まで出す
      if (F.s9idle > 3 && (!F.s9rest || !alive(F.s9rest) || dist(F.s9rest.center(), P) > 30) && (F.s9n || 0) < 5) {
        F.s9idle = 0; F.s9n = (F.s9n || 0) + 1;
        room(rt, 10);
        const away = dist(P, CENTER9) > 1 ? { x: (CENTER9.x - P.x) / dist(P, CENTER9), z: (CENTER9.z - P.z) / dist(P, CENTER9) } : { x: -1, z: 0 };
        F.s9rest = foe(rt, '宇喜多の残兵', { x: P.x + away.x * 18, z: P.z + away.z * 18 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }], UKITA, { morale: 70, aggro: 30, seekRange: 34 });
        goAttack(F.s9rest, P, 24, 30);
        rt.say('宇喜多の兵', ['殿を落とせ！　天満山の麓で食い止めよ！', '中納言さまの背は渡さぬ！', 'まだ残っておるぞ！　かかれ！', '林から出よ！　ここで食い止めよ！', '児の字の旗の下で死ね！'][F.s9n - 1], 3);
      }
    }
    // 11/21 21:50 クラウド k06 持ち主：⑨天満山の麓で、印（一番近い殿の兵）と本人の間に藤堂・京極の列が立ち、本人が十七〜二十八m から百八十秒近づけなかった（act bot 2本）。
    //   印へ十二秒で二m も近づけず十二m より遠い時は、本人から真っすぐ味方に当たらずに行ける殿・小西・残兵の兵を探し、二十秒その兵に印を立てる（列の脇から回らせる）
    // 11/22 00:50 クラウド k06 持ち主：④の宇喜多先手前でも同じ形で、福島・井伊の列の向こうの印へ百八十秒十七〜二十九m から近づけなかった（act bot 3本とも・187〜240秒）。④⑤にも同じ回し道を使う
    if ((F.step === 9 || F.step === 4 || F.step === 5) && !F.ending) {
      if (F.s9stStep !== F.step) { F.s9stStep = F.step; F.s9st = null; F.s9alt = null; }
      const st = F.s9st || (F.s9st = { t: 0, best: Infinity });
      const pin = this.missionPin(rt), d = pin ? dist(P, pin) : 0;
      if (!pin || d < 12 || d < st.best - 2) { st.best = d; st.t = 0; } else st.t += dt;
      if (st.t > 12) {
        st.t = 0; st.best = Infinity;
        const allies = rt.army.units.filter((a) => a.alive && !a.gone && !a.isPlayer && a.team === 0 && near(a.pos, P, 60));
        let pick = null, bd = Infinity;
        const C9 = F.step === 9 ? CENTER9 : UKITA_F;
        const GS = F.step === 9 ? [F.shingari, F.koniR, F.s9rest] : [F.akashi, F.akaGun, F.ukita2, F.ukita3, F.ukita4, ...(F.qs4?.groups || []), ...(F.qs5?.groups || [])];
        for (const g of GS) if (alive(g)) for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.invuln || u.noTarget || !near(u.pos, C9, F.step === 9 ? 50 : 90)) continue;
          const dx = u.pos.x - P.x, dz = u.pos.z - P.z, L = Math.hypot(dx, dz);
          if (L > 70 || L >= bd || (pin && Math.abs(u.pos.x - pin.x) + Math.abs(u.pos.z - pin.z) < 1)) continue;
          let clear = true;
          for (const a of allies) {
            const k = ((a.pos.x - P.x) * dx + (a.pos.z - P.z) * dz) / (L * L);
            if (k <= 0 || k >= 1) continue;
            if (Math.hypot(P.x + dx * k - a.pos.x, P.z + dz * k - a.pos.z) < 1.6) { clear = false; break; }
          }
          if (clear) { bd = L; pick = u; }
        }
        F.s9alt = pick ? { u: pick, until: rt.t + 20 } : null;
      }
    }
    if (F.step === 7) {
      // 線の近くで大谷隊を受けた時間を数える。寝返りは十分半ごろ（早く着いても、線を支え続ける）
      // 前線の外へ押し戻されても、大谷の手と戦っている間は持ちこたえに数える。
      const fighting7 = near(P, RLINE, 70) && [F.otani, F.otaW1, F.otaW2, ...(F.qs7?.groups || [])].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25)));
      if (near(P, RLINE, 40) || fighting7) F.held7 += dt;
      // 12/05 04:00 クラウド k06 持ち主（描かずの足跡 _k06_s7trace.mjs：⑦で本人へ打って出た平塚・戸田の新手を、本人の八歩内の味方9〜18人が先に討ち、
      //   新手三度で本人の討ち取り5）→⑧⑩と同じく、新手が残る間だけ本人の組でない味方の刃を四割に（新手が尽きれば元へ。大谷の本隊の押しはそのまま）
      const sallyOn7 = (F.qs7?.groups || []).some(alive);
      if (sallyOn7 && !F.ally10) { F.ally10 = new Map(); for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { F.ally10.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; } }
      else if (!sallyOn7 && F.ally10) this.ally10Back(rt);
      if (!F.otaW2 && F.held7 > 36) {
        room(rt, 20);
        F.otaW2 = foe(rt, '戸田勝成の手', { x: HIRA.x - 10, z: HIRA.z - 20 }, [{ type: 'samurai', n: 3 }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 10 }], OTANI_LK, { morale: 100, noRout: true, noAI: true, historicalOrders: true, stay: true });
        F.otaW2.dmgMult = 0.6; F.otaW2.dmgMultPlayer = 0.3;
        goAttack(F.otaW2, { x: RLINE.x - 8, z: RLINE.z - 10 }, 30, 40);
        rt.say('戸田勝成', '大谷の手はまだあるぞ。押せ！', 3);
      }
      if (rt.t >= FLIP_MIN_T && (F.held7 >= HOLD7S && (near(P, RLINE, 40) || fighting7) || rt.t - F.s7t >= 420)) this.stage8(rt);
    } else if (F.step === 8) {
      if (F.turned && !F.n8) F.n8 = Math.max(1, nOf(F.otani, F.otaW1, F.otaW2));
      // 11/19 06:15 クラウド k06 持ち主：⑧の197秒、本人の討ち取りが三回とも0（act bot 0550・0600）。寝返った小早川と藤堂・京極が大谷方を先に討ち切る。
      //   ⑩と同じく、打って出た平塚・戸田の新手が残る間だけ本人の組でない味方の刃を四割に（兵の数と敵の強さは変えない）。新手が尽きるか大谷が崩れれば元へ
      const sallyOn8 = (F.qs8?.groups || []).some(alive);
      if (sallyOn8 && !F.ally10) { F.ally10 = new Map(); for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { F.ally10.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; } }
      else if (!sallyOn8 && F.ally10) this.ally10Back(rt);
      const since = F.flipT ? rt.t - F.flipT : 0;
      // 桃配山などへ離れたまま、寝返りと大谷の最期を見ずに任務が済むのを防ぐ。
      // 残兵が地形に詰まっても、本人が右翼へ戻れば最長時間の条件で進める。
      // 赤座勢の離反は下山開始から七十六秒。先に兵が減っても、四家が離反する前に大谷を自害させない。
      if (F.turned && (near(P, RLINE, 80) && (since >= 140 && nOf(F.otani, F.otaW1, F.otaW2) <= Math.round(F.n8 * 0.5) || since >= FALL_MAX) || since >= 420)) this.otaniFall(rt);
    } else if (F.step === 9) {
      const left = nOf(F.shingari, F.koniR);
      F.ek = (F.akaN || 0) + (F.c9N || 0) - left;
      // 遠くで待った時間を突破の手柄にしない。残兵が散った時の救済も、本人が中央戦線に加わった時間で数える。
      // 12/05 19:10 クラウド k06 持ち主（描かずの足跡 _k06_e80 1000：⑨ 831〜851秒 宇喜多の旗本・残兵が本人の二〜十m にいても、出た時の本人の所（goAttack の行き先）へ
      //   歩く号令のまま斬りかからず、味方に削られて崩れた＝act bot 二本とも⑨ 討0）→⑨の宇喜多・小西の組は、兵の一人が本人の二十m に来たら着いたとみなして斬りかかる
      for (const g of [F.shingari, F.koniR, F.s9rest, ...(F.qs9?.groups || [])]) if (alive(g) && g.order === 'move' && g.onArrive && !g.routed && g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) <= 20)) g.onArrive(g);
      const fighting9 = near(P, CENTER9, 90) && [F.shingari, F.koniR, F.s9rest, ...(F.qs9?.groups || [])].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25)));
      if (near(P, CENTER9, 60) || fighting9) {
        F.fought9 = (F.fought9 || 0) + dt;
        // 11/18 クラウド k06 持ち主：⑨の空き（本人の二十二歩内に敵なし 114/187秒）→⑦⑩と同じく、十秒空けば宇喜多の旗本が打って出る（三度まで）
        this.quietSally(rt, dt, 9);
        // 11/18 ホ五：麓で殿・後備・残兵が皆倒れ、印に着いても何も起きない間を作らない。八秒空なら残兵をもう一隊（二度まで・数えには入れない）
        const sees9 = [F.shingari, F.koniR, F.s9rest].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && dist(u.pos, P) < 45));
        F.empty9 = !sees9 && near(P, CENTER9, 30) ? (F.empty9 || 0) + dt : 0;
        if (F.empty9 > 5 && (F.s9n || 0) < 3 && F.fought9 < 200) {
          F.s9n = (F.s9n || 0) + 1; F.empty9 = 0; room(rt, 10);
          F.s9rest = foe(rt, '宇喜多の残兵', { x: P.x - 22, z: P.z + 8 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], UKITA, { morale: 70, aggro: 30, seekRange: 40 });
          goAttack(F.s9rest, P, 24, 30);
        }
        if (F.fought9 >= 160 && left <= Math.round(F.c9N * 0.45) || F.fought9 > 290) this.westFall(rt);
      } else if (near(P, CENTER9, 90)) {
        // 11/19 08:05 クラウド k06 持ち主：印は麓の八十歩まで敵を探して立つ（front9）ので、麓の六十歩の外の印に着くと打って出が回らず、
        //   六秒なにも起きなかった（act bot 0747-2・933秒 ★★）。印の届く九十歩内なら空きの打って出だけは回す（手柄の時は数えない）
        this.quietSally(rt, dt, 9);
      }
      // 11/19 08:15 クラウド k06 持ち主：打って出を四度出し切った後も麓で六秒なにも起きなかった（act bot 0803-2・998秒 ★★）。
      //   出し切って本人の二十二歩内に敵のいない間が五秒続き、麓で九十秒以上戦っていれば、宇喜多の殿は尽きたと見て崩れへ進める
      if ((F.qs9?.n || 0) >= 4 && F.qs9.quiet > 5 && (F.fought9 || 0) >= 90 && near(P, CENTER9, 90)) this.westFall(rt);
      // 11/28 16:20 クラウド k06 持ち主（act bot 1546-2 携帯：本人が麓の六十歩の外を行き来し、⑨が777〜1800秒の千秒止まって時切れ・任務失敗。描かずの足跡でも⑨が四百秒）：
      //   ⑧の FALL_MAX と同じく、⑨が始まって七分（四百二十秒）経てば、押し崩せなくても宇喜多の殿は崩れる（小早川の寝返りの後、宇喜多は一刻ほどで崩れた＝史実）
      if (!F.westDown && rt.t - (F.s9t || rt.t) > 420) this.westFall(rt);
    } else if (F.step === 10) {
      const left = nOf(F.sakonG, F.sakonGun);
      F.ek = (F.akaN || 0) + (F.c9N || 0) + (F.c10N || 0) - left;
      // 柵の口の前で押し合った時間だけを数える（遠くで待っても破れない）
      // 11/22 04:00 クラウド k06 持ち主（act bot 0342-3：⑩が917〜1522秒の六百秒）：柵の口から打って出た石田の新手（三手・二十一人）に追われ、
      //   本人が柵の口から百m 東 (-264,-80) まで斬り結びながら退き、六十m の外で押し合いの時が数えられず⑩が止まった。
      //   石田の新手が本人の二十五m 内にいる間は、柵の口から離れていても押し合いに数える（新手と斬り合うのも石田の陣を押す内）
      // 左近の隊に押し戻された場合も、新手との押し合いと同じく数える。
      const fighting10 = [F.sakonG, F.sakonGun, ...(F.qs10?.groups || []), ...(F.sally10 || [])].some((g) => alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25)));
      if (F.k10 == null) F.k10 = pk(rt);
      if (K1212SA && alive(F.sakonG) && F.sakonG.order === 'move' && F.sakonG.units.some((u) => u.alive && !u.gone && near(u.pos, P, 20))) {
        const g = F.sakonG; g.order = 'attack'; g.aggro = 22; g.seekRange = 26; g.onArrive = null; g.formation = 'yari'; g.width = 14; const c = g.center(); g.anchor = { x: c.x, z: c.z };
      }
      // 同じく、柵の口から打って出た石田の後備え（sally10）も本人の十二m 内に入れば行き先の前でもその場で攻める（描かずの足跡 643〜653秒：二〜十四m を move のまま歩き過ぎた）
      if (K1212SA) for (const g of F.sally10 || []) if (alive(g) && g.order === 'move' && g.units.some((u) => u.alive && !u.gone && near(u.pos, P, 12))) { g.order = 'attack'; g.aggro = 24; g.seekRange = 30; g.dest = null; g.onArrive = null; const c = g.center(); g.anchor = { x: c.x, z: c.z }; }
      if (K1226SL && !(F._slAt > rt.t)) {
        F._slAt = rt.t + 1;
        for (const g of [...(F.qs10?.groups || []), ...(F.sally10 || [])]) {
          if (!alive(g) || g.routed || g.order === 'flee' || g._k06SL) continue;
          const c = g.center(); if (dist(c, GAP) < 90 || c.x < FENCE_X + 10) continue;   // 柵の外（東）へ追って出た手だけ（柵の内の後備えが打って出る前に口へ集めない）
          g._k06SL = true; g.order = 'hold'; g.anchor = { x: GAP.x - 20, z: GAP.z + (Math.random() - 0.5) * 16 }; g.dest = null; g.path = null; g.onArrive = null;
          g.guard = true; g.stay = true; g.aggro = Math.min(g.aggro ?? 12, 14); g.seekRange = Math.min(g.seekRange ?? 16, 18);
          for (const u of g.units) if (u.alive && u.target?.team === 0) u.target = null;
        }
      }
      if (near(P, SAKON_FRONT, 60) || fighting10) {
        if (!K1211SK || fighting10) F.fought10 += dt;
        // 押し合いの半ばで、黒田の鉄砲衆が左近を撃つ（史実）。左近は手負いで下がり、隊は崩れかける
        if (!F.sakonShot && F.fought10 > 55 && (!K1211SK || pk(rt) - F.k10 >= 2)) this.sakonShoot(rt);
        // ⑧：左近が撃たれた後、本人が柵の口の石田の兵を二人討つか三十秒斬り結ぶと寝返りへ（柵の前に居て五分で救い）
        if (K1211SK && F.flipWait && !F.flipT && (pk(rt) - F.kShot >= 2 || F.fought10 - F.f10shot >= 30 || rt.t - F.sakonShot > 300)) { F.flipWait = false; this.flip(rt); }
        // 11/18 夜50-20：描かずの通しで⑩の260秒のうち147秒、本人の二十歩内に敵が一人もいなかった（左近の手は黒田・加藤・小早川に先に削られる。act bot「斬り合う相手が少なくて退屈」）。
        //   史実でも石田の陣は柵の内から何度も打って出た。本人のそばに敵がいない間が十秒続けば、柵の口から石田の新手が本人へ打って出る（三度まで・数えには入れない）
        this.quietSally(rt, dt, 10);
        // 11/18 18:10 クラウド k06 持ち主：描かずの足跡で、柵の口から打って出た石田の新手（十四人）が本人の三〜八歩に九〜十四人いても、黒田・加藤の手が十〜四十秒で討ち切り、⑩の本人の討ち取りは新手三度とも0（1110〜1202秒）。
        //   新手が残っている間だけ、本人の組でない味方の刃を四割に（三木の出城と同じ・兵の数と敵の強さは変えない）。新手が尽きるか柵が破れれば元へ
        const sallyOn10 = (F.qs10?.groups || []).some(alive);
        if (sallyOn10 && !F.ally10) { F.ally10 = new Map(); for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { F.ally10.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; } }
        else if (!sallyOn10 && F.ally10) this.ally10Back(rt);
        // 11/18 夜50-20：味方の侍が柵の外 (-342,-164) から柵の内の石田の鉄砲衆を狙い、口の前で詰まって二十秒立った（act bot 1667秒）。
        //   柵の外の味方の槍・刀は、柵の内の敵を狙わない（一秒ごとに柵の外の一番近い敵へ替える。いなければ狙いを外す）
        if (rt.t >= (F.fenceAimT || 0)) {
          F.fenceAimT = rt.t + 1;
          const me = rt.player.u.team;
          for (const u of rt.army.units) {
            if (!u.alive || u.gone || u.isPlayer || u.team !== me || u.type === 'gun' || u.type === 'bow' || u.pos.x < FENCE_X + 0.5) continue;
            const t = u.target; if (!t || !t.alive || !t.pos || t.pos.x > FENCE_X - 0.5) continue;
            let best = null, bd = 30;
            for (const o of rt.army.units) if (o.alive && !o.gone && o.team !== me && !o.fleeing && o.pos.x > FENCE_X + 0.5) { const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd) { bd = d; best = o; } }
            u.target = best; u.aiT = 0;
          }
        }
        if (!NEW15 && (F.fought10 >= S10_MIN && left <= Math.round(F.c10N * 0.45) || F.fought10 >= S10_MAX)) this.sakonFall(rt);
      }
      if (NEW15) {
        // 柵前に加わった後で敵に押し戻されても、黒田の鉄砲を四分待たせない。
        // 一度も加わっていない時は従来どおり黒田の隊が四分後に撃つ。
        if (!F.sakonShot && (K1211SK ? (F.fought10 >= 25 && rt.t - F.s10t >= TM_SHOT && pk(rt) - (F.k10 || 0) >= 2 || F.fought10 >= 25 && rt.t - F.s10t > TM_SHOT_MAX)
          : (F.fought10 >= 25 && rt.t - F.s10t >= 90 || rt.t - F.s10t > 240))) this.sakonShoot(rt);
        // 寝返りから百三十秒で大谷が崩れ（四家の離反は七十六秒まで）、六秒後に宇喜多・小西も崩れる
        if (F.turned && F.f10flip == null) { F.f10flip = F.fought10 || 0; F.kFlip = pk(rt); }
        // 12/11 クラウドか：⑦⑧の数えを斬り合いだけにしたので、寝返りの後に本人が三人討てば斬り結んだ時に足りなくても大谷は崩れる（立つだけでは崩れない）
        if (F.turned && !F.otaniDown && rt.t - F.flipT >= TM_OTANI && (!K1211FL || (F.fought10 || 0) - F.f10flip >= 30 || (K1211SK && pk(rt) - F.kFlip >= 3) || rt.t - F.flipT >= 300)) this.otaniFall(rt);
        // 12/24 16:25 UTC クラウド k06 持ち主（act bot 1617-2 の POSLOG：寝返りの後 908〜1197秒、本人は柵の口の前 (-560,-273) に速0 で立ち、二十五m 内の敵は二人だけで
        //   斬り結ばず討ち取り 14 のまま。左近の隊は柵の内 (-583,-291) に留まり、大谷の崩れは三百秒の救いまで来なかった＝1642秒の回の三百七十秒も同じ根）
        //   →寝返りの後、本人の八m 内に敵がいない間が十五秒続けば、本人の百m 内で一番近い石田の手（島左近の隊・石田の新手・後ろの備・崩れていない）が本人へ打ちかかる。
        //   新しい兵は出さず、数と刃は同じ（⑪の K1219Q11 と同じ型・?k1224q10=0 で前）
        if (K1224Q10 && F.turned && !F.otaniDown && near(P, SAKON_FRONT, 80)) {
          let busy = false; for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8) { busy = true; break; }
          F._q10 = busy ? 0 : (F._q10 || 0) + dt;
          if (F._q10 >= 15) {
            F._q10 = 0; let best = null, bd = 100;
            for (const g of rt.army.groups) if (g.team === 1 && alive(g) && !g.routed && g.order !== 'flee' && g !== F.mitsu && /^(石田|島左近)/.test(g.name || '')) { const d = dist(g.center(), P); if (d < bd) { bd = d; best = g; } }
            if (best) { best.stay = false; best.fixed = false; best.guard = false; best.noAI = false; goAttack(best, { x: P.x, z: P.z }, 30, 40); }
          }
        }
        // 三成の旗本：山の上の旗本の三十m 内で二十五秒戦うか、崩れから三分で三成は伊吹山へ落ちる
        if (F.westDown && !F.sakonDown) {
          const MP = alive(F.mitsu) ? F.mitsu.center() : SASAO;
          // 12/12 14:25 UTC クラウド k06 持ち主（描かずの位置の記録 二本：本人は本陣の幕の外の三十二〜三十七m で止まり、数えが 18秒で止まって十分の救いまで待った・前の通し 1055→1654秒）：
          //   幕の外から斬り結べる四十五m までを数える（?k1212tm=0 で前の三十m）
          if (near(P, MP, K1212TM ? 45 : 30)) F.fought11m = (F.fought11m || 0) + dt;
          // 12/12 17:15 UTC クラウド k06 持ち主（描かずの位置の記録 915〜1255秒：本人は旗本の百〜百四十m 手前で「石田の後ろの備」一〜三と十五m 内に二〜四十七人で
          //   斬り合い続け、四十五m に届かず数えは 0 のまま十分の救いを待った）：旗本の百五十m 内で石田の備と三人以上で斬り結ぶ間も、半分の重みで数える（?k1212rb=0 で前）
          else if (K1212RB && near(P, MP, 150)) {
            if (!(F._rbAt > rt.t)) {
              F._rbAt = rt.t + 0.5; let n = 0;
              // 12/19 07:20 UTC クラウド k06 持ち主（act bot 携帯 0648・0649 の POSLOG：⑪の間、本人は柵の口の前で島左近の隊の残りと蒲生郷舎の手と斬り合い、
              //   石田の名の備だけを数えたので数えは 0 のまま（0648）、0649 は石田の新手が逃げて 23秒で止まった）：三成の家中（島左近・蒲生郷舎）と二人以上で斬り結ぶ間も数える（?k1219rb=0 で前）
              const RBN = K1219RB ? 2 : 3;
              for (const g of rt.army.groups) if (g.team === 1 && alive(g) && (g.name.startsWith('石田') || K1219RB && (g.name.startsWith('島左近') || g.name.startsWith('蒲生')))) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && near(u.pos, P, 12) && ++n >= RBN) break;
              F._rbFight = n >= RBN;
            }
            if (F._rbFight) F.fought11m = (F.fought11m || 0) + dt * 0.5;
          }
          // 12/19 16:30 UTC クラウド k06 持ち主（描かずの足跡 _k06_m11 三本：⑪は 78・52・160秒。160秒の回は本人が旗本の百三十〜百四十m (-664,-185) で
          //   十二m 内に三成の家中がいないまま 1005〜1075秒の七十秒、数えが 21.3 で止まった＝立っているだけで段を待つ）：
          //   旗本の百五十m 内で家中と斬り結ばない間が十秒続けば、本人の百m 内で一番近い家中の手（石田・島左近・蒲生・崩れていない）が本人へ打ちかかる。
          //   新しい兵は出さず、数と刃は同じ。旗本（三成の組）は動かさない（?k1219q11=0 で前）
          // 12/25 10:40 UTC クラウド k06 持ち主（描かずの足跡 _k06_m11 三本 speed=4：⑪は 63・80・185秒。185秒の回は本人が旗本の百四十〜百八十m を
          //   出入りし（834〜874秒）、百五十m の外では数えも打ちかかりも止まって十二m 内に敵の無いまま歩いた。0944-3 の五百八十八秒は十分の救いで済んだ形）：
          //   打ちかかりの見張りを旗本の二百二十m まで、呼ぶ家中の手を本人の百五十m までに広げる。百五十m の外では古い斬り結びの印を消す
          //   （新しい兵は出さず、数・刃・旗本は同じ・?k1225qw=0 で前）
          if (K1225QW && !near(P, MP, 150)) F._rbFight = false;
          if (K1219Q11 && near(P, MP, K1225QW ? 220 : 150)) {
            F._q11 = F._rbFight || near(P, MP, K1212TM ? 45 : 30) ? 0 : (F._q11 || 0) + dt;
            if (F._q11 >= 10) {
              F._q11 = 0; let best = null, bd = K1225QW ? 150 : 100;
              for (const g of rt.army.groups) if (g !== F.mitsu && g.team === 1 && alive(g) && !g.routed && g.order !== 'flee' && /^(石田|島左近|蒲生)/.test(g.name || '')) { const d = dist(g.center(), P); if (d < bd) { bd = d; best = g; } }
              // 12/26 08:55 UTC クラウド k06 持ち主 K1226QT（act bot 携帯 0841-1＝⑪ 812→1411秒・十分の救いで済んだ：本人は柵の口 (-570,-276) に 1205〜1411秒、
              //   二十五m 内の敵は島左近の後備えの一人だけ＝一番近い家中の手が一人しか残っておらず、呼んでも斬り結びの数え（二人）に届かなかった）：
              //   呼ぶ手は戦える者が三人以上の手だけ。無ければ三成の旗本の後ろ（見えない所）から旗本の手（侍二・足軽四）を本人へ打って出させる（三度まで・本人への刃は半ば・?k1226qt=0 で前）
              const able = (g) => g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length;
              if (K1226QT && best && able(best) < 3) best = null;
              if (K1226QT && !best && (F._qtN || 0) < (K1227Q5 ? 5 : 3)) {
                F._qtN = (F._qtN || 0) + 1; room(rt, 6);
                const Lq = Math.max(1, dist(MP, P)), kq = Math.min(30, Lq * 0.5);
                const g = foe(rt, '石田の旗本の手', { x: P.x + (MP.x - P.x) / Lq * kq, z: P.z + (MP.z - P.z) / Lq * kq }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }], ISHIDA, { morale: 90, aggro: 30, seekRange: 40 });
                if (g) { g.dmgMultPlayer = 0.5; g._noShed = true; goAttack(g, { x: P.x, z: P.z }, 30, 40); rt.say('石田の兵', ['治部さまの御前じゃ！　一人も通すな！', '旗本の意地を見せよ！', '大一大万大吉の旗を守れ！', '退くな！　ここが死に場所ぞ！', '治部さまを落とし参らせよ！'][F._qtN - 1], 3); }
              }
              if (best) { best.stay = false; best.fixed = false; best.guard = false; best.noAI = false; goAttack(best, { x: P.x, z: P.z }, 30, 40); }
            }
          }
          // 12/11 mini JPjoy t37（kaito_play_1211 の17「何もしないのに勝手に終わる」）：崩れから三分で勝手に落ちるのをやめ、本人が旗本と斬り結ぶまで待つ（救済は十分・?k1211fl=0 で前）
          if ((F.fought11m || 0) >= 25 && rt.t - F.westDown >= 20 || K1227WK && pk(rt) - (F.kWD ?? pk(rt)) >= 12 && rt.t - F.westDown >= 150 || rt.t - F.westDown >= (K1211FL ? 600 : 180)) this.sakonFall(rt);
        }
      }
      // 11/28 14:00 クラウド k06 持ち主（act bot 携帯 1347-2：⑩が895〜1800秒の九百秒、本人が柵の口から176m 南 (-346,6) で進めず押し合いの時が0のまま）：
      //   ⑩の頭から四百二十秒（S10_MAX の倍弱）過ぎても柵の口の六十m 外にいれば、黒田・加藤・小早川の手が柵を押し破ったとして左近を崩す（三十分の救いを待たない）
      // 輪の内外を行き来すると押し合いが五十五秒に届かないまま、輪の内で救済も止まる。味方の突破は位置に関わらず進める。
      if (!NEW15 && !F.sakonDown && rt.t - (F.s10t ?? rt.t) > 420) this.sakonFall(rt);
    } else if (F.step === 12 && NEW15) {
      // 12/27 11:10 UTC クラウド k06 K1227SA2（act bot 1100＝1059秒 倒れた：⑫で本人が退く島津の侍・武将と二十五秒斬り合い、床の倍〈0.3〉で一太刀十三〜二十四が続いた）
      //   →⑫は島津が伊勢路へ抜ける所：本人の五歩内に寄った島津の兵（討たせない者も）は一秒ごとに見て、隊を離れて伊勢路へ駆け去る（⑫の旧い流れの 11/19 の手と同じ）。?k1227sa=0 で前
      if (alive(F.shima) && (typeof location === 'undefined' || !/[?&]k1227sa=0(&|$)/.test(location.search)) && rt.t >= (F._saT || 0)) {
        F._saT = rt.t + 1;
        for (const u of F.shima.units) if (u.alive && !u.gone && !u.fleeing && near(u.pos, P, 5)) { u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
      }
      // 12/11 mini JPjoy t37（kaito_play_1211 の17）：首実検は本人が床几場へ進み出た時に始める（百五十秒で勝手に始めない・救済は六分・?k1211fl=0 で前）
      if (!F.kubiT && (near(P, IEYASU1, 16) || rt.t - F.s12t >= (K1211FL ? 360 : 150))) {
        F.kubiT = rt.t;
        // 12/10 クラウドし（renraku 12/09 kaito「終わりに家康の首実検で締める」）：床几の前にむしろと首桶・旗本が桶を運んで膝をつく・輪の旗本も膝をつく。
        //   幕の口（陣場野の幕は IEYASU1 の南 z+4 に口）から入る。始まれば台詞を桶が置かれる後へ遅らせる（k06/itsuwa.js startKubi・?k06kubi=0 で前の台詞だけ）
        const kd = F.jinba && itsuwa.startKubi(rt, F.ieyasuU, F.ieyasu, { x: IEYASU1.x + 0.6, z: IEYASU1.z + 8 }) ? 6 : 0;
        rt.after(kd, () => rt.say('徳川家康', '大谷刑部の首は、いずこにある', 3));
        rt.after(kd + 3.5, () => rt.say('藤堂高刑', '……湯浅五助との約束にて、申し上げられませぬ', 3.5));
        rt.after(kd + 8, () => rt.say('徳川家康', 'よき武士の約束じゃ。咎めはせぬ', 3));
        rt.after(kd + 12, () => rt.say('使番', '「勝って兜の緒を締めよ」と、殿の仰せにございます', 3));   // 伝承：使番の台詞だけで使う
        rt.after(kd + 16, () => this.win(rt));
      }
    } else if (F.step === 12) {
      const g = F.w12 === 2 ? F.sute2 : F.sute1, at = F.w12 === 2 ? SUTE2 : SUTE1, left = nOf(g);
      // 11/18 20:20 クラウド k06 持ち主：退く島津の本隊の足軽二人が、持ち場の百歩後ろ（-184,-47）で二十秒立ち尽くした（act bot 1607秒・号令 retreat）。
      //   二秒ごとに見て、持ち場から二十歩より遠いのに八秒ほとんど動かない島津の兵は、隊を離れて散り散りに落ちる（討たせない印 campProtected はそのまま）
      F.shiStrT = (F.shiStrT || 0) + dt;
      if (F.shiStrT > 2 && F.shima) {
        F.shiStrT = 0;
        for (const u of F.shima.units) if (u.alive && !u.gone && !u.fleeing && !u.mounted && u.moveTo) {
          const S = u._shiSt || (u._shiSt = { x: u.pos.x, z: u.pos.z, n: 0 });
          const far = Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 20, still = Math.hypot(u.pos.x - S.x, u.pos.z - S.z) < 1;
          S.n = far && still ? S.n + 1 : 0; S.x = u.pos.x; S.z = u.pos.z;
          if (S.n >= 4) { u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
        }
        // 11/19 05:05 クラウド k06 持ち主：退く島津義弘（馬・討たせない）が本人の三歩内で六秒なにもせず立った（act bot 0450-2・1719秒・★）。
        //   馬の者も入れて、討たせない島津の兵が本人の四歩内で四秒打ちかからずにいれば、隊を離れて伊勢路の方へ駆け去る
        for (const u of F.shima.units) if (u.alive && !u.gone && !u.fleeing && u.campProtected) {
          const close = near(u.pos, P, 4) && !u.atk && !(u.swing && !u.swing.done);
          u._shiNear = close ? (u._shiNear || 0) + 1 : 0;
          if (u._shiNear >= 2) { u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
        }
      }
      if (F.chojuU && !F.chojuSaid && (!F.chojuU.alive || F.chojuU.gone)) {
        F.chojuSaid = true;
        rt.say('井伊の兵', '討ち取ったは……義弘ではない！　身代わりじゃ！', 3.2);
        rt.after(3.6, () => { if (!F.ending) rt.say('本多忠勝', '見事な死に様よ。……追え、本物はまだ先じゃ！', 3.2); });
      }
      // 坂の前で押し合った時間だけを数える（本陣で待っても崩れない）
      // 捨て奸の兵に押されて坂から離れても、その手と斬り合っている間は押し合いに数える。
      const fighting12 = alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 25));
      if (near(P, at, 60) || fighting12) F.fought12 += dt;
      // 11/18 23:25 クラウド k06 持ち主：捨て奸の印に着いても六秒なにも起きない（act bot 1599秒・★★）＝座った兵が味方に討たれて印のそばに残らず、押し合いの時間だけを待っていた。
      //   印の十四歩に着いて、今の手の兵が本人の二十五歩に一人もいない間が四秒続けば、その手は崩れたと見て次の手（または終わり）へ
      // 11/29 08:20 クラウド k06 持ち主（中学生 bot 0803 携帯：1342秒 ⑫の印に着いて六秒、二十m 内に敵が来ず★★）：座った手が二十〜二十五歩に残ると「崩れた」と見ず、
      //   斬りかかりの下知も四秒待ちで、寄り切る前に六秒が過ぎた。崩れの見なしを二十歩に、斬りかかりの下知を二秒半に早める（数と刃は同じ）
      const sees12 = alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 20));
      F.empty12 = near(P, at, 14) && !sees12 ? (F.empty12 || 0) + dt : 0;
      if (F.empty12 > 4) { F.empty12 = 0; F.fought12 = Math.max(F.fought12, S12_MAX); }
      // 11/21 10:20 クラウド k06 持ち主（act bot 1003-2：1722秒に印「島津の捨て奸 二の手」に着いて六秒、敵が寄らず何も起きない）：座った手（noAI）は二十五歩内にいても本人へ来ない。
      //   印の十四歩に着いて、本人の五歩内に今の手の兵がいない間が四秒続けば、その手の槍・刀の者が本人へ斬りかかる（鉄砲は座ったまま）
      const close12 = alive(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P, 5));
      F.idle12 = near(P, at, 14) && !close12 ? (F.idle12 || 0) + dt : 0;
      if (F.idle12 > 2.5 && alive(g)) {
        F.idle12 = 0;
        // 11/22 05:15 クラウド k06 持ち主（act bot 0442：1411秒 ⑫の印に着いて六秒なにも起きず★★）：二十五歩内に残ったのが座った鉄砲だけだと、槍・刀の者がおらず誰も来なかった。
        //   槍・刀の者がいない時は、三十歩内の鉄砲の者も筒を捨てて本人へ斬りかかる
        const near12 = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.mounted && near(u.pos, P, 30));
        const melee12 = near12.filter((u) => u.type !== 'gun');
        // 11/22 06:05 クラウド k06 持ち主（act bot 0543-3：1534秒 ⑫の印に着いて六秒、二十歩内に敵が来ず★★）：鉄砲の者は狙いを本人にしても筒の届く所から撃つだけで寄らなかった。
        //   鉄砲の者は脇差を抜いてから本人へ（撃つのをやめて斬りかかる）
        for (const u of melee12.length ? melee12 : near12) { if (u.type === 'gun' && !u.sidearm) { try { rt.army.drawSidearm(u); } catch (e) { /* 抜けなければそのまま */ } } u.target = rt.player.u; u.aiT = 0; }
      }
      // 味方が先に討ち切った場合も、本人が坂に着けば次へ進む。
      // 坂から押し戻された場合は、既に戦った時間を無駄にしない。
      const cleared12 = !alive(g) && (near(P, at, 60) || F.fought12 > 10);
      // 一度坂で戦ってから押し戻され、残兵や地形に阻まれて戻れない時も、長い戦いの末に殿は退く。
      // 一度も坂で戦わずに、時間だけで殿を崩さない。
      if (near(P, at, 90)) F.visited12 = true;
      // 坂の近くまで来た後、地形や残兵に阻まれて押し合いを始められない場合も、味方の追撃で殿が退く。
      const stalled12 = (F.fought12 > 10 || F.visited12) && rt.t - F.s12t >= 420;
      // 本人が坂へ戻れなくても、追撃する味方と島津の殿の戦いは進む。
      const pursuit12 = rt.t - F.s12t >= 600;
      if (cleared12 || stalled12 || pursuit12 || (near(P, at, 60) || fighting12) && (F.fought12 >= S12_MIN && left <= Math.round(F.c12N * 0.45) || F.fought12 >= S12_MAX)) {
        if (F.w12 === 1) {
          F.w12 = 2; F.s12t = rt.t; F.fought12 = 0; F.empty12 = 0; F.idle12 = 0; F.visited12 = false;
          rout(F.sute1); room(rt, 24);
          // 11/18 クラウド（k06 持ち主）：act bot「もっと強い奴と斬り合いたい」・名のある将を本人が討った数が六回とも0（敵の将は皆 討てない将）。
          //   二の手に長寿院盛淳を置く（義弘の陣羽織を着て「島津兵庫頭これにあり」と名乗り、身代わりに討ち死にした家老＝『惟新公御自記』ほかの伝え）。
          //   討てる将（不死身でない）。数えと時切れ（S12_MAX）はそのままなので、討たなくても段は進む
          F.sute2 = this.suteGroup(rt, '島津の捨て奸 二の手', SUTE2, [{ type: 'busho', n: 1, o: { name: '長寿院盛淳', horse: false } }]);
          F.chojuU = F.sute2.units.find((u) => u.name === '長寿院盛淳');
          rt.after(9, () => { if (F.chojuU?.alive && !F.ending) rt.say('長寿院盛淳', '島津兵庫頭、これにあり！　討って手柄にせよ！', 3.4); });
          F.c12N = nOf(F.sute2);
          rt.marker('foe', () => this.missionPin(rt), '島津の捨て奸 二の手', { red: true, group: F.sute2 });
          for (const q of [F.ii, F.iiGun, F.honda]) if (alive(q)) goAttack(q, { x: SUTE2.x + (q === F.iiGun ? 14 : 0), z: SUTE2.z - 14 }, 24, 30);
          rt.say('使番', '一の手、崩れた！　坂の上にまた座り込んでおりますぞ！', 3.5);
          rt.after(6, () => rt.say('島津の兵', 'チェストォ！　一人も通すな！', 2.5));
        } else this.win(rt);
      }
    } else if (F.step === 11 && F.shima) {
      k06Live = rt;   // 12/25 K1225LS：bot の受けの判定（botDefendsFort の getter）が今の戦を見る
      // 11/18 クラウド k06 持ち主：⑪の空き（本人の二十二歩内に敵なし 100/189秒）に島津の先駆けを打って出させたら、描かずの通しで⑪が189→442秒に延びた（先駆けと斬り合う間に本陣で受けられない）。呼ぶのを止めた（quietSally の⑪の枝は残す）
      this.quietSally(rt, dt, 11);   // 本陣の前で待つ間だけ島津の先駆けが斬り込む（本陣の外へは誘わない）
      // 11/21 20:55 クラウド k06 持ち主（描かずの足跡 _k06_s11trace.mjs：⑪の始め 1336〜1425秒、道に構えた先駆けと斬り合ううちに本人が西へ四十m 押し戻され、
      //   本陣の受けの所から百五十〜百八十m に九十秒留まった＝⑪が長い元）。道の先駆けは構えの場を一秒に一m半ずつ本陣の方へずらし、
      //   斬り結びながら東へ退く（島津は東へ抜ける途中＝史実）。本人は追って斬るうちに本陣へ近づく。本陣の二十五歩手前で止める
      for (const g of F.qs11?.groups || []) if (g._k06Drift && alive(g) && g.anchor && !near(g.anchor, HOLD5, 25)) {
        const L = Math.max(1, dist(g.anchor, HOLD5)), v = 1.5 * dt;
        g.anchor.x += (HOLD5.x - g.anchor.x) / L * v; g.anchor.z += (HOLD5.z - g.anchor.z) / L * v;
      }
      const n = nOf(F.shima);
      if (alive(F.shima)) F.shima.morale = 100;   // 島津は退き口の間、崩れて逃げ戻らない（前へ抜けるだけ）
      // 12/24 13:40 UTC クラウド k06 持ち主（描かずの足跡 _k06_s11kill：受け合いの五十秒で島津の兵 27 人が金森・生駒の備（15）と本多の隊（12）に討たれ、本人は 0＝act bot の⑪ 討0〜3 の根）。
      //   島津と先駆けは、本人でない兵の刃に四倍固い（g.defMultNpc・本人の刃は前と同じ・受けの時計も同じ）。?k1224np=0 で前
      if (K1224NP) for (const g of [F.shima, ...(F.qs11?.groups || [])]) if (g && !g.defMultNpc) g.defMultNpc = 4;
      // 12/25 04:30 UTC クラウド k06 持ち主（描かずの足跡 _k06_s11kill：四倍の刃の固さの後も、受け合いの百秒で島津の兵 25 人が金森・生駒の備と本多の隊に討たれ、本人は 1＝act bot 0409 の⑪ 二百秒 討0 の根。
      //   刃の一太刀の外の傷（失血・崩し・矢玉の下限）は defMultNpc を見ない）→⑪の間だけ、島津と先駆けの兵は本人でない者の傷の全部を四分の一に（共通の u.takeNonPlayer・本人の刃・数・道・受けの時計は同じ）。⑫で戻す。?k1225tn=0 で前
      if (K1225TN) for (const g of [F.shima, ...(F.qs11?.groups || [])]) if (g) for (const u of g.units) if (u.alive && !u.gone && u.takeNonPlayer == null) { u.takeNonPlayer = 0.25; (F.tn11 || (F.tn11 = new Set())).add(u); }
      F.shiK = F.shiN - n;
      // 島津が本陣の前に来て押し合い、主人公がその前に立って受け続ける（島津は勝ち負けに関わらず伊勢路へ抜けていく＝史実）
      //   11/14 クラウドさ K127：島津は着いた後も受けの輪の縁（44〜46m）を出入りし、本人は島津の兵と斬り合いながら本陣の西50〜90m にいて
      //   受けの時計が5秒のまま七十秒止まった（act bot 1031〜1096秒）。着いた後は輪を60mに、島津の兵と26m内で斬り合っていれば受けと数える。
      // 隊列が道に長く伸びても、先頭の義弘が本陣前に留まっていれば受け合いは続いている。
      const shL = alive(F.shima) && F.shima.leader?.alive && !F.shima.leader.gone ? F.shima.leader.pos : null;
      const engagedP = alive(F.shima) && F.shima.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && near(P, u.pos, 26));
      // 到着後に隊列が伸びても、本陣の近くで島津の兵を受けている間は時計を止めない。
      const receiving = alive(F.shima) && (near(F.shima.center(), HOLD5, F.shiAt ? 60 : 45) || !!F.shiAt && (!!shL && near(shL, HOLD5, 30) || engagedP && near(P, HOLD5, 90)));
      // 11/14 クラウドす K127：島津は本陣の前の受けの輪（45m）の西の縁（約43m）で止まって押し合う事が多く、その前で斬り合う本人は
      //   本陣から40m の外になり受けの時計が進まなかった（act bot：島津の段 780秒・1260秒の時切れ）。島津の隊の30m内で受けていれば数える。
      const atHold = near(P, HOLD5, 40) || receiving && (near(P, F.shima.center(), 30) || engagedP);
      // 本陣を挟んで遠くに立つだけでは、退き口を受けた事にしない。
      if (receiving && atHold && F.shima.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && near(P, u.pos, 26))) F.shiMet = true;
      // 本陣まで来た島津を受け切った後、残兵が尽きても守備の時計を止めない。
      // 到着前に減っただけでは果たさず、主人公が本陣の前にいる間だけ数える。
      const repelled = !!F.shiAt && (!alive(F.shima) || !F.shima.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.noTarget));
      // 一度受け合った後、押し合いの列が広がっても、本陣前で島津と対峙している時間は数える。
      // 残兵を退けた後も同じ持ち場で数え、隊の中心や四十歩の境界で時計を止めない。
      // 一度島津を迎え撃った後は、本陣前を守っている間も数える。残兵が味方を追って遠ざかっても、持ち場での守りが止まらない。
      // 印が案内する本陣六十歩内の敵を迎えに出た時も、同じ持ち場での守りとして数える。
      const holdingFront = F.shiEngaged && near(P, HOLD5, 80);
      // 本陣の前に着く前に兵に揉まれて止まったら、少しずつ前へ押し出す（足止めで退き口が来ないまま終わらない）
      if (!F.shiAt && alive(F.shima) && (F.shiChkT = (F.shiChkT || 0) - dt) <= 0) {
        F.shiChkT = 5;
        // 長く伸びた隊の中心は後ろの兵に引かれる。義弘の進みを見て道順と足止めを判定する。
        const c = shL || F.shima.center(), waypoint = SHIMA_PATH[Math.min(F.shiI, 2)];
        // 到着の下知が失われても、通った道を飛ばさず次の地点へ進む。
        // 縦に伸びた隊の最後尾を待ち続けず、義弘が道を通れば次へ進む。
        if (F.shiI < 2 && (near(c, waypoint, 12) || shL && near(shL, waypoint, 12))) this.shimaStep(rt);
        else if (F.shima.order !== 'path' || !F.shima.dest || !F.shima.path) {
          F.shiI--; this.shimaStep(rt);
        }
        const d = F.shima.dest;
        // 横へ押され続けても行き先へ近づいていなければ足止めとみなす。
        if (F.shiLast && d && F.shiLast.i === F.shiI && (dist(c, F.shiLast) < 8 || dist(c, d) >= F.shiLast.remaining - 1)) {
          const L = Math.max(1, dist(c, d)), ux = (d.x - c.x) / L, uz = (d.z - c.z) / L;
          // 足止めの救済でも柵・陣幕・深みは抜けない。通れる脇へ避け、入れ物は使い回す。
          const out = F.shiPush || (F.shiPush = { x: 0, y: 0, z: 0 });
          const step = Math.min(4, dist(c, d));
          for (const u of F.shima.units) if (u.alive && !u.gone) {
            let q = localPoint(rt.army, u, out, u.pos.x + ux * step, u.pos.z + uz * step);
            // 正面が塞がれた時は道の左右を試し、地形を越えずに回り込む。
            if (dist(q, u.pos) <= 0.3) q = localPoint(rt.army, u, out, u.pos.x - uz * step, u.pos.z + ux * step);
            if (dist(q, u.pos) <= 0.3) q = localPoint(rt.army, u, out, u.pos.x + uz * step, u.pos.z - ux * step);
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z);
          }
        }
        F.shiLast = { x: c.x, z: c.z, i: F.shiI, remaining: d ? dist(c, d) : Infinity };
      }
      // 11/19 04:00 クラウド k06 持ち主：印は義弘が本陣の三十歩内へ来ると義弘を指すが、隊の真ん中が受けの輪（45m）の外だと
      //   隊は退き道の下知（noAI・旗本の守り）のままで、義弘の前に着いた本人に誰も打ちかからず六秒空いた（act bot ⑪）。
      //   本人が義弘の十六歩内へ来たら、隊の真ん中を待たずに受け合いを始める
      if (!F.shiAt && alive(F.shima) && shL && near(shL, HOLD5, 30) && near(P, shL, 16) && !receiving) F._shiEarly = (F._shiEarly || 0) + 1;
      // 11/21 K468 クラウドせ：島津が遠くの損耗で溶けなくなり（十六人ほどで着く）、義弘が本陣の前に着いても後ろの兵が道に伸びて隊の真ん中が輪の外のまま、⑪が五百五十秒止まった（act bot 1回）。義弘が本陣の二十歩内に着けば着いたと見る
      // 道で隊列が伸びて義弘が押し止められても、本陣前まで来た主人公が
      // 実際に義弘を迎え撃てば、二分後から受け合いに移す。
      if (!F.shiAt && (receiving || shL && near(shL, HOLD5, 20) || shL && near(shL, HOLD5, 30) && near(P, shL, 16) ||
        rt.t - F.s11t >= 120 && shL && near(P, shL, 16) && near(P, HOLD5, 90))) {
        F.shiAt = rt.t; F.shima.defMult = 1; F.shima.order = 'attack'; F.shima.aggro = 30; F.shima.seekRange = 30;
        F.shima.onArrive = null; F.shima.path = null;
        F.shima.retreatOnly = false; F.shima.noAI = false; F.shima.keepMoveOrder = false; F.shima.fire = true;
      }
      // 11/19 05:20 クラウド k06 持ち主：受け合いを始めても、隊の真ん中が受けの輪の外だと本人が本陣の四十歩の外になり「受けた」と見なさず、
      //   島津の兵は旗本の守り（campProtected・刃が通らない）のままで、義弘の印に着いた本人に六秒なにも起きなかった（act bot 0508-2・1520秒・★★）。
      //   本人が義弘の十六歩内に来たら受けたと見なし、守りを外して斬り合う（受けの時計は今まで通り本陣の前でだけ数える）
      if (F.shiAt && !F.shiMet && shL && near(P, shL, 16)) F.shiMet = true;
      // 主人公が笹尾山から戻る前に味方だけで全滅させると、接触できず任務が止まる。
      // 到着だけでは守りを外さず、主人公が退き口を受けた所から通常の戦いにする。
      if (F.shiAt && F.shiMet && !F.shiEngaged) {
        F.shiEngaged = true; F.shiEngagedT = rt.t;
        for (const u of F.shima.units) u.campProtected = false;
        // 12/25 06 UTC クラウド k06 持ち主 K1225TE：K1225TN（四分の一）のままだと受け合いの後も味方が島津を削れず、⑪が六百十四秒に延びた（act bot 0511）。
        //   本人が受けた後は半ばへ戻す（受けの前に味方が討ち尽くす根は四分の一のまま防ぐ）。?k1225te=0 で前
        if (K1225TE && F.tn11) for (const u of F.tn11) if (u.takeNonPlayer === 0.25) u.takeNonPlayer = 0.5;
      }
      // 到着後に離れた相手を追うと、受けの時計が止まったままになる。本陣前へ戻してから押し合いを続ける。
      if (F.shiAt && !receiving && alive(F.shima) && (F.shima.order !== 'move' || !F.shima.dest)) {
        F.shima.aggro = 0; F.shima.seekRange = 0;
        // 戻った後に広く追うと、また本陣の前から離れて遠くの兵を追い続けた（act bot：島津が東へ百m流れた）。戻りの後は近くだけ受ける
        goAttack(F.shima, HOLD5, 14, 16);
        F.shiReturning = true;
      }
      if (F.shiReturning && receiving && alive(F.shima)) {
        F.shiReturning = false; F.shima.order = 'attack'; F.shima.dest = null;
        F.shima.aggro = 14; F.shima.seekRange = 16;
      }
      // 味方が島津を減らしただけでは果たさない。本陣の前で主人公が受けた時間だけを数える。
      // 主人公の到着が遅れても、受け終えるまでは島津を伊勢路へ進めない。
      if (F.shiAt && F.shiMet && ((receiving || repelled) && atHold || holdingFront)) F.shiHeld = (F.shiHeld || 0) + dt;
      // 豊久は義弘を逃がすため残って戦う殿。追った井伊直政は鉄砲で傷を負う（史実）
      if (F.shiMet && !F.toyoSaid) {
        F.toyoSaid = true;
        const toyohisa = F.shima.units.find((u) => u.name === '島津豊久' && u.alive && !u.gone && !u.woundOut);
        if (toyohisa) rt.say('島津豊久', '叔父上を落とせ！　ここは豊久が引き受け申す！', 3.5);
      }
      // 12/07 要件定義書 v2 E-07：受けた時間が十五秒に達したら、殿に残った豊久が討ち死にする（豊久だけは討たれてよい将）
      if ((F.shiHeld || 0) >= 15 && !F.toyoDead) {
        F.toyoDead = true;
        const toyohisa = F.shima.units.find((u) => u.name === '島津豊久' && u.alive && !u.gone);
        if (toyohisa) { try { rt.army.damage ? rt.army.damage(toyohisa, 999, null) : (toyohisa.hp = 0); } catch (e) { toyohisa.hp = 0; } rt.say('本多忠勝', '島津の若殿が……討ち死に！', 3); }
      }
      if ((F.shiHeld || 0) > TM_HOLD * 0.6 && !F.iiHurt) {
        F.iiHurt = true;
        const naomasa = F.ii?.units.find((u) => u.name === '井伊直政' && u.alive && !u.gone);
        if (naomasa) {
          // 知らせだけで済ませず、本人も共通の手傷の動きで戦列から退く。
          naomasa.hp = Math.min(naomasa.hp, naomasa.maxHp * 0.28);
          naomasa.onWound = null;
          rt.army.generalWounded(naomasa, F.shima.leader);
          rt.say('使番', '井伊さま、島津の鉄砲に撃たれ手負い！', 3);
        }
        if (alive(F.ii)) goTo(F.ii, { x: HOLD5.x + 20, z: HOLD5.z - 30 });
        // 12/25 K1225IF：手負いで退く井伊の手は撃ち合いを止めて退く（鉄砲が島津へ筒を向けたまま後ろ向きに歩いていた・act bot 1458 の 999秒）
        if (K1225IF && alive(F.ii)) { F.ii.fire = false; F.ii.noEngage = true; F.ii.aggro = 0; F.ii.seekRange = 0; for (const u of F.ii.units) if (u.alive && !u.isPlayer) { u.target = null; if (u.atk && u.atk.ranged) u.atk = null; } }
      }
      // 陣場野への移動中に島津を受け終えても、家康・幕・馬印が着く前に首実検へ進めない。
      // 守り切った時間は保持する。家康の到着を待つ間に持ち場から押し出されても、やり直しにしない。
      // 実際に受けた後、隊列が散って時計が止まっても、長い押し合いの末に島津は抜ける。
      // 12/25 K1225TE：受け合いが始まって四分を過ぎても受けの時計が満ちない時は、島津は押し抜けて伊勢路へ（本人が受けた後だけ）
      if (K1225TE && F.jinba && F.shiMet && F.shiAt && rt.t - F.shiAt >= 240 && F.step === 11) { this.stage12(rt); return; }
      if (F.jinba && F.shiMet && ((F.shiHeld || 0) >= TM_HOLD || (F.shiHeld || 0) >= 15 && F.shiEngagedT != null && rt.t - F.shiEngagedT >= TM_HOLD_MAX)) this.stage12(rt);
    }
  },

  // 朝霧：はじめは一町先も見えず、しだいに晴れる（霧が晴れて戦が見えてくる）
  fog(rt) {
    const F = rt.flags, f = rt.scene.fog;
    if (!f || !('far' in f)) return;
    const k = FOG_HOLD ? (F.fireT == null ? 1 : Math.max(0, 1 - (rt.t - F.fireT) / FOG_CLEAR_S))
      : rt.t < FOG_T0 ? 1 : Math.max(0, 1 - (rt.t - FOG_T0) / (FOG_T1 - FOG_T0));
    F.fogK = k;
    // 12/08 メイン（写真 kaisen_mae：霧がほとんど見えず、近い草地がくっきり・影も濃く晴れた昼に見えた）：口火までの霧は手前から掛け（near 2m）、
    //   霧の濃さを光にも渡す（world_weather の prepareNight が日の直射を散る光へ回す＝影が薄く、夜明けの薄暗さ）。遠い山も霧に溶かす。描く物・数は変えない
    const W = rt.world;
    if (FOG_HOLD && W && !W._k1208Wrap && typeof W.prepareNight === 'function') {
      W._k1208Wrap = true;
      const pn = W.prepareNight;
      W.prepareNight = function () {
        const kk = rt.flags.fogK || 0;
        if (kk > 0) this._mistNow = Math.max(this._mistNow || 0, Math.min(1, kk * 1.18));
        const r = pn.call(this);
        // 夜明けの霧の薄暗さ：日の直射を四割五分・空の光を二割五分まで弱める（霧が晴れるにつれ戻す）。prepareNight の覚え（_sunSet）も合わせて重ねがけしない
        if (this.sun && kk > 0) { this.sun.intensity *= 1 - 0.45 * kk; this._sunSet = this.sun.intensity; }
        if (this.hemi) { if (this._k1208H == null) this._k1208H = this.hemi.intensity; if (kk > 0) this.hemi.intensity = this._k1208H * (1 - 0.25 * kk); else if (this._k1208H != null) { this.hemi.intensity = this._k1208H; this._k1208H = undefined; this.prepareNight = pn; } }
        return r;
      };
    }
    if (FOG_HOLD && W?.mountU?.fogMist) W.mountU.fogMist.value = Math.max(W.mountU.fogMist.value || 0, k);
    if (k <= 0) { if (F.fogDone) return; F.fogDone = true; }
    if (F.fogFar === undefined) { F.fogNear = f.near; F.fogFar = f.far; }
    f.near = F.fogNear + ((FOG_HOLD ? 0 : 8) - F.fogNear) * k;
    // 11/19 K365 クラウド34：はじめの霧は百五十mだと晴れた野と変わらず、宇喜多の幟が素の色で見えていた。見通し九十五m（ほかの朝霧の戦と同じ）にして、
    //   六十m 先の先手と幟の林を霧の奥の灰の影に沈める。晴れ始め（八秒）と晴れ切り（四十秒）は kaito 11/9 の通り。?sekifog=150 で前
    const fogStart = globalThis.__sekiFog ?? (+(/[?&]sekifog=(\d+)/.exec(globalThis.location?.search || '')?.[1]) || (FOG_HOLD ? (K1215FOG ? 150 : 52) : 95));
    f.far = F.fogFar + (fogStart - F.fogFar) * k;
  },
};

k06_sekigahara.history = '慶長三年（1598）に豊臣秀吉が没すると、五大老の徳川家康と五奉行の石田三成の争いが深まった。慶長五年、家康が会津の上杉景勝を討ちに出た間に三成らが挙兵し、九月十五日の朝、美濃の関ヶ原で東軍およそ七万五千と西軍およそ八万（実際に戦ったのはその半ばほど）がぶつかった。\n'
  + '西軍は笹尾山に石田三成、その南に島津義弘・小西行長、天満山に宇喜多秀家、山中に大谷吉継、松尾山に小早川秀秋が陣を敷き、東軍を包む形をとった。東軍の先陣は福島正則と決まっていたが、霧の中、井伊直政と松平忠吉が鉄砲衆を連れて福島隊の脇を抜け、宇喜多隊へ鉄砲を撃ちかけて戦が始まった。先陣を奪われて怒った福島正則が宇喜多隊へ突きかかった。\n'
  + '福島隊と宇喜多隊は押し合い、黒田長政・細川忠興らは石田隊を攻め、島左近が激しく抗ったが、黒田の鉄砲に撃たれて退いた。家康は本陣を桃配山から陣場野へ進めた。昼ごろ、動かなかった小早川秀秋が東軍に寝返って大谷隊を攻め、脇坂安治・朽木元綱・小川祐忠・赤座直保も続いた。病の大谷吉継は輿に乗って指図し、敗れて自害した。西軍は総崩れとなって三成は伊吹山の方へ落ちた。\n'
  + '島津義弘は一日じゅう陣を動かず、西軍が崩れた後、東軍の中を突っ切って伊勢路へ退いた（島津の退き口）。甥の島津豊久らが捨て奸で討ち死にし、追った井伊直政は鉄砲で傷を負った。戦の後、家康は首実検を行った。\n'
  + '明石全登（掃部）は宇喜多の先手を率いて福島隊を押し返したが、崩れた後は落ちのび、のち大坂の陣でも戦った。\n'
  + '一説：家康が松尾山の小早川の陣へ鉄砲を撃ちかけさせて寝返りを迫ったという話（問鉄砲）は、のちの記録に見える一説で、確かではない。抜け駆けの時に咎めたのを可児才蔵とするのも通説。伝承：家康が勝った後に「勝って兜の緒を締めよ」と言ったという話は言い伝えである。\n'
  + '陣の位置は陣跡の緯度経度を縮めて写し、地形は国土地理院の標高によるが、藤古川の川筋・街道・隊の人数と動き・会話は遊びのための復元である。';
// 12/13 03 UTC クラウドわ（Opus・重さ・関ヶ原 k06）：布陣の二の備の筒井定次（k06/depth_plan.js tsutsui・_fjLeader）が出る一コマで馬上の将を一から組み
//   25ms（183秒・描かず iPhone 見なし）。段を持たない戦の口 def.namedLater に出る時と同じ指定で並べ、支度で作り置く（army_reserve.js warmNamedLater・天王寺岡山と同じ）。
//   姿・数・強さ・出る刻は同じ。?k1213ts=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1213ts=0(&|$)/.test(location.search))) k06_sekigahara.namedLater = [{ team: 0, faction: 'tokugawa', type: 'busho', o: { name: '筒井定次', _fjLeader: true } }];
k06_sekigahara.bushou = [{ name: '井伊直政', g: /井伊/ }, { name: '徳川家康', g: /家康/ }, { name: '島左近', g: /左近/ }, { name: '小早川秀秋', g: /小早川|金吾/ }];
// 流しの足跡（playbot の跡）：⑩で島津の居所・受けの時計・本陣の着き・段の深みの札
// 11/28 17:05 クラウド k06 持ち主：act bot（11/28 16:28 の一本）で⑨の本人が戦場の隅 (-620,-620) へ流れ、⑨が千秒止まって時切れ。
//   bot の鉄砲よけ（playbot.js cover）は毎回同じ側へ三歩横へ出るので、狙い続ける射手がいると持ち場から外へ回り流れる。
//   持ちこたえる段の持ち場（botBrain の returning と同じ輪）の外へ、今より遠ざかる横歩きは塞ぐ。端の六十歩内へも出さない
k06_sekigahara.botCoverBlocked = (b, from, to) => {
  const F = b.flags, s = F.step;
  if (Math.abs(to.x) > 560 || Math.abs(to.z) > 560) return true;
  const A = (s === 4 || s === 5) ? [UKITA_F, 45] : s === 7 ? [RLINE, 32] : s === 8 ? [RLINE, 70] : s === 9 ? [CENTER9, 55] : s === 10 ? [NEW15 && F.westDown ? SASAO : SAKON_FRONT, 55] : s === 12 ? [NEW15 ? IEYASU1 : F.sute2 ? SUTE2 : SUTE1, 55] : null;
  return !!A && !near(to, A[0], A[1]) && dist(to, A[0]) > dist(from, A[0]);
};
k06_sekigahara.botDbg = (b) => { const F = b.flags; if (F.step !== 11) return ''; const c = alive(F.shima) ? F.shima.center() : null; return `e${F._shiEarly || 0}s${c ? c.x.toFixed(0) + ',' + c.z.toFixed(0) : '-'}i${F.shiI ?? ''}${F.shiAt ? 'A' : ''}${F.shiMet ? 'M' : ''}h${Math.round(F.shiHeld || 0)}${F.jinba ? 'J' : ''}${F.dp?.on ? 'D' : ''}${b.player.u.mounted ? 'U' : ''}`; };

// 12/25 09:10 UTC クラウド k06 持ち主 K1225LS（描かずの足跡 _k06_s11gap：受け合いの 1068〜1124秒、本人の四〜七m に討てる島津の兵が二十人いても、
//   bot の共通の退き（playbot leash：十二m 内に敵四人・八m 内に味方二人未満で味方の所へ駆け戻る）と避け足が戦の頭より先に動き、
//   本人は東へ駆け戻るばかりで気力が 100→1・突き 0〜1・⑪ 討0〜2 のまま受けの時計だけ満ちた）
//   →⑪の受け合いの後、本陣の九十m 内で命が半分より上・本人の十二歩内に討てる島津の兵がいる間は、退かずに受ける（bot の手だけ。遊びの数・受けの時計は同じ）。?k1225ls=0 で前
let k06Live = null;
const K1225IF = typeof location === 'undefined' || !/[?&]k1225if=0(&|$)/.test(location.search);   // 12/25 手負いで退く井伊の手は撃ち合いを止める
const K1225LS = typeof location === 'undefined' || !/[?&]k1225ls=0(&|$)/.test(location.search);
if (K1225LS) Object.defineProperty(k06_sekigahara, 'botDefendsFort', { configurable: true, get() {
  const b = k06Live;
  if (!(b && b.def && b.def.botBrain === k06_sekigahara.botBrain && !b.over && !b.ended && b.player?.u?.alive)) return false;
  const F = b.flags, u = b.player.u;
  if (F.step !== 11 || !F.shiEngaged || F.ending || !alive(F.shima) || u.hp <= u.maxHp * 0.6 || !near(u.pos, HOLD5, 90)) return false;
  // act bot 0904：命の半分まで受け続けると、島津の侍三〜四人に一m 余りで囲まれて倒れた（965秒）。本人を狙う者が三人より多く四m 内に付いたら共通の退きへ譲る
  let mob = 0; for (const o of F.shima.units) if (o.alive && !o.gone && !o.fleeing && o.target === u && near(u.pos, o.pos, 4) && ++mob >= 3) return false;
  return F.shima.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.invuln && !o.noTarget && !o.campProtected && near(u.pos, o.pos, 12));
} });

// 素直な遊び手：近い敵を突き、いなければ段の行き先へ（③の退く間は戦わずに戻る）
const canStrikeK06 = (p, e) => !e.woundOut && !e.invuln;
k06_sekigahara.botBrain = (b, inp, { goTo: go, patientStrike }) => {
  const pl = b.player, u = pl.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  const q = b.def.missionPin(b);
  // 持ちこたえる段は線の近くにいる事が大事。遠くの残兵を追わず、線から離れたら戻る。
  const returning = (F.step === 4 || F.step === 5) && !near(u.pos, UKITA_F, 45) || F.step === 7 && !near(u.pos, RLINE, 32) || F.step === 8 && !near(u.pos, RLINE, 70) || F.step === 9 && !near(u.pos, CENTER9, 55) || F.step === 10 && !near(u.pos, NEW15 && F.westDown ? SASAO : SAKON_FRONT, 55) || F.step === 12 && !near(u.pos, NEW15 ? IEYASU1 : F.sute2 ? SUTE2 : SUTE1, 55);
  // 退く段・移動の段・本陣への移動を、脇の敵への寄り道で止めない。
  // 12/25 08:50 UTC クラウド k06 持ち主（描かずの足跡 _k06_s11gap：受け合いの 1103〜1169秒、本人の二〜七m に討てる島津の兵が二十人余りいても、
  //   島津の隊は道に伸びて真ん中が三十m の外・本人は本陣の三十五m の外＝「移動中」と見て槍を出さず、六十六秒 討0 のまま東へ押し戻された＝act bot ⑪ 討0 の根）
  //   →受け合いの後は、本人の十二歩内に討てる島津の兵がいれば移動中と見ない（bot の手だけ。遊びの決まり・数・受けの時計は同じ）
  const shiClose = F.step === 11 && F.shiEngaged && alive(F.shima) && F.shima.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.invuln && !o.noTarget && !o.campProtected && near(u.pos, o.pos, 12));
  const moving = F.step === 1 || F.step === 3 || F.step === 6 || F.step === 11 && !shiClose && !near(u.pos, HOLD5, 35) && !(F.shiAt && alive(F.shima) && near(u.pos, F.shima.center(), 30));
  // 討てない大谷の将も打ち込んでくる。攻める相手の選別より先に、実際に届く刃を受ける。
  // 移動中は救援・退き先への歩みを優先する。
  if (!moving && !returning && toyoGuard(b, inp, { goTo: go, patientStrike })) return;
  // 目標と無関係な本陣・別の持ち場へ斬り込み、通しが長引く寄り道を避ける。
  //   ⑥の抜ける道で張り付いた宇喜多の兵（三歩の内）は払う（払わず歩くと囲まれて討たれる）
  // 11/19 クラウド k06 持ち主：本人へ打って出た新手（quietSally）を bot が相手にせず、⑨で新手が四度出ても討ち取り1（act bot 1803秒）。その段の新手も目標に入れる
  const qsOn = (g) => [F.step <= 6 ? F.qs4 : null, F.step <= 6 ? F.qs5 : null, F.step === 7 || F.step === 8 ? F.qs7 : null, F.step === 8 ? F.qs8 : null, F.step === 9 ? F.qs9 : null, F.step === 10 ? F.qs10 : null].some((S) => !!S?.groups.includes(g));
  // 11/19 クラウド k06 持ち主：段2で鉄砲衆の脇へ斬り込む宇喜多の物見（raid2）も目標に（本人の五歩に物見が残っても bot が槍を出さず、段2 の討ち取り 0）
  const onTask = (g) => !!g && (qsOn(g) || F.step === 2 && !!F.raid2?.includes(g) || (F.step <= 6 ? g === F.akashi || g === F.akaGun || g === F.ukita2 || g === F.ukita3 || g === F.ukita4
    : F.step === 7 || F.step === 8 ? g === F.otani || g === F.otaW1 || g === F.otaW2
    : F.step === 9 ? g === F.shingari || g === F.koniR || g === F.s9rest
    : F.step === 10 ? g === F.sakonG || g === F.sakonGun || !!F.sally10?.includes(g)
    : F.step === 11 ? g === F.shima || !!F.qs11?.groups.includes(g)
    : F.step === 12 && (g === F.sute1 || g === F.sute2)));
  // 11/11 クラウドへ：⑥で福島と宇喜多の押し合いの中を通ると、そばを過ぎる宇喜多の兵を次々に斬り続け、右翼へ九百秒出られなかった（act bot）。
  //   ⑥で払うのは自分に打ち掛かる兵だけ
  //   ⑪の本陣へ歩く道に出る島津の先駆け（quietSally）は払って進む
  // 12/05 06:50 クラウド k06 持ち主（描かずの足跡 _k06_s7probe 600 420：⑦で本人が線から32歩より外へ押されると「戻る」で刃を出さず、
  //   本人を狙う侍三〜四人が1.5〜2m に付いたまま 426〜475秒 討ち取り13のまま・線から25→44m へ押され続けた）→戻る間も、本人を狙って三歩内にいる兵は払う
  // 12/05 09:25 クラウド k06 持ち主（描かずの足跡 _k06_s7qn 630 392：⑦ 423〜500秒、馬上の本人の一〜二m に本人を狙う侍三〜四人が付いたのに狙い無しで一度も振らず討ち取り16のまま＝
  //   付いた侍は新手でも大谷の組でもない組の兵で、目標の組の選別で外れていた）→動く段のほかは、本人を狙って三歩内にいる兵は組を問わず払う
  const close10 = (o) => F.step === 10 && !o.group && dist(o.pos, u.pos) < 3;
  const ok = (o) => (!moving || F.step === 6 && o.target === u || F.step === 11 && !!F.qs11?.groups.includes(o.group)) && (!returning || o.target === u && dist(o.pos, u.pos) < 3 || close10(o)) && (onTask(o.group) || !moving && (o.target === u && dist(o.pos, u.pos) < 3 || close10(o))) && !o.gone && !o.fleeing && !o.invuln && !o.campProtected && !o.noTarget && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 4;
  const prev = pl.botStrikeFoe;
  const r = F.step === 1 || F.step === 3 || F.step === 6 ? 3 : F.step === 2 ? 6 : 9;
  const e = prev?.alive && ok(prev) && pl.botStrikeUntil > pl.time && dist(prev.pos, u.pos) < 2.8 ? prev : b.army.nearestEnemy(u, r, ok);
  if (e) {
    const d = dist(e.pos, u.pos);
    if (pl.lock && pl.lock !== e) inp.e.add('KeyQ');
    pl.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.2) go(pl, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
    patientStrike(pl, inp, e, d, true);
    // 12/05 07:15 クラウド k06 持ち主（描かずの足跡 _k06_s7qs：⑦で馬上の本人に打ちかかる侍が一〜三m に三〜四人付いても、隙待ち（patientStrike）で一度も振らず 427〜447秒 討ち取り12のまま）。
    //   馬の上では構えて受けられないので、刃が届く間は待たずに振る（人も馬上では振り続ける）
    if (pl.mounted && !inp.leftPressed && d < 3 && canStrikeK06(pl, e) && pl.cd <= 0 && !pl.pending && pl.sta > pl.maxSta * 0.35) { inp.guardHold = false; inp.leftPressed = true; }
    return;
  }
  inp.guardHold = false;
  // ⑦は柵の口へ（柵を越える）。②は鉄砲衆の脇で待つ
  if (q && !(F.step === 2 && dist(q, u.pos) < 10)) go(pl, inp, q.x, q.z, 3); else inp.k.delete('KeyW');
  // 12/12 08:45 UTC クラウド k06 持ち主（POSLOG 携帯 0809：②の五百五十m を本人が徒の歩き 2.5m/秒で三百秒＝遊ぶ人は駆ける）：動く段（F.step 1・3・6・11＝霧の中を駆け・駆け戻り・黒田へ回る・本陣へ）は印まで三十m より遠ければ駆ける。?k1212run=0 で前
  if (K1212RUN && moving) inp.runHeld = !!q && dist(q, u.pos) > 30;
  // 12/05 11:50 クラウド k06 持ち主（K749・K494 段7 の画：420秒の写真 docs/status/k749/k06_dan7_420.jpg で、本人の80m 内に136人いるのに画面の60m 内は7人＝
  //   宇喜多の前から南東へ歩いて着いた向きのまま、大谷隊の来る西に背を向けて立っていた）→⑦⑧で印に着いて敵のいない間は、遊ぶ人と同じく大谷隊の来る方へ少しずつ向き直る
  if ((F.step === 7 || F.step === 8) && q && dist(q, u.pos) < 3.5 && near(u.pos, RLINE, 40)) {
    const G = [F.otani, F.otaW1, F.otaW2, ...(F.qs7?.groups || []), ...(F.qs8?.groups || [])].filter(alive);
    let T = OTANI_FRONT, bd = 1e9;
    for (const g of G) { const c = g.center(), d = dist(c, u.pos); if (d < bd && d < 120) { bd = d; T = c; } }
    const want = Math.atan2(T.x - u.pos.x, T.z - u.pos.z), dy = Math.atan2(Math.sin(want - pl.yaw), Math.cos(want - pl.yaw));
    pl.yaw += Math.max(-0.06, Math.min(0.06, dy));
  }
};

// 倒す数（kaito 11/2 O）：段が進む判定と同じ数え方（stages.js）
KILLS.k06_sekigahara = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  if (F.step === 9) return cut(F.c9N, nOf(F.shingari, F.koniR), Math.round(F.c9N * 0.45));
  if (F.step === 10) return cut(F.c10N, nOf(F.sakonG, F.sakonGun), Math.round(F.c10N * 0.45));
  if (F.step === 12) return cut(F.c12N, nOf(F.w12 === 2 ? F.sute2 : F.sute1), Math.round(F.c12N * 0.45));
  return null;   // 島津の退き口は討つ人数でなく、本陣の前で受けた時間で果たす
};
// 戦の進行の札（段）：F.step の 1〜12
setStages('k06_sekigahara', NEW15 ? G15.map((t, k) => (k ? [t, [0, 1, 2, 3, 4, 5, 6, 10, 10, 10, 10, 11, 12][k]] : [t])) : G.map((t, k) => (k ? [t, k + 1] : [t])));


// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：関ヶ原の戦場を建てる所だけを出す。
//   島津家編 s08（退き口）・長宗我部家編 c10 は sekiField(rt) 一つを呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。
//   中身は徳川編の setup から切り出した見た目だけの行（本陣の幕・陣・笹尾山の柵・各家の幟）。徳川編の setup の順は変えない（同じ所で呼ぶ）
// 12/06 kaito（関ヶ原の布陣図の写真）「これも布陣通りに」：開戦前の布陣図に、陣立て表（k06/depth_plan.js）の名のある備と、表に入らない島津・小早川・麓の四家・大谷の本陣を
//   全部、戦場の持ち場の所へ名と駒で置く（?skfj1206=0 で前の、立った隊だけの図）
if (typeof location === 'undefined' || !/[?&]skfj1206=0(&|$)/.test(location.search)) k06_sekigahara.introFujin = (rt) => {
  const FB = { ii: START, fuku: FUKU, kato: KATO_P, todo: TODO_P, kanamori: A(-236, -26), honda: HONDA, akashi: UKITA_F, konishi: KONISHI, hira: HIRA, ukita_h: UKITA_H, mitsu: SASAO };
  const at = (s) => {
    if (s.at) return s.at;
    try { const g = s.bind?.(rt); const us = g?.units?.filter((u) => u.alive) || []; if (us.length) { let x = 0, z = 0; for (const u of us) { x += u.pos.x; z += u.pos.z; } return { x: x / us.length, z: z / us.length }; } } catch (e) { /* 表の置き場へ */ }
    return FB[s.id] || null;
  };
  const out = [], seen = new Set();
  for (const [side, team] of [['A', 0], ['B', 1]]) for (const s of DEPTH[side].sonae) {
    const q = at(s); if (!q) continue;
    const name = s.taisho && !seen.has(s.taisho) ? s.taisho : undefined; if (name) seen.add(name);
    out.push({ team, name, x: q.x, z: q.z, men: s.men });
  }
  out.push({ team: 1, name: '大谷吉継', x: OTANI.x, z: OTANI.z, men: 600 }, { team: 1, name: '島津義弘', x: SHIMAZU.x, z: SHIMAZU.z, men: 1500 },
    { team: 1, name: '小早川秀秋', x: MATSUO.x, z: MATSUO.z, men: 15000 }, { team: 1, name: '脇坂・朽木・小川・赤座', x: WAKI_P.x, z: WAKI_P.z, men: 4200 });
  if (!seen.has('徳川家康')) out.push({ team: 0, name: '徳川家康', x: IEYASU0.x, z: IEYASU0.z, men: 30000 });
  return out;
};
export const SEKI_FIELD = {
  // 各家の本陣の幕（家康の桃配山・三成の笹尾山・秀家の南天満山・吉継の藤川台）。返すのは床几の前
  *camps(rt, o = {}) {
    yield 1; const seatI = camp(rt, IEYASU0.x + 4, IEYASU0.z, 'tokugawa', { wall: false });
    // 12/15 kaito「これが石田の本陣？」：三成の馬印（金の吹貫に九曜紋の金団扇・出所は docs/fujin/sekigahara.md）を幕の後ろに、大一大万大吉の幟を幕の回りに八本
    // o.west：西軍の側で遊ぶ戦（立花編 if14）は、西軍の幕の当たりを味方の物に（敵の物だと旗本が幕の外に締め出された）
    yield 1; const wt = o.west != null ? { team: o.west } : {};
    yield 1; const seatM = camp(rt, SASAO.x - 4, SASAO.z - 2, 'ishida', SASAO1215 ? { uma: 'ishidaUchiwa', ...wt } : wt);
    yield 1; if (SASAO1215) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.3, r = 13 + (k % 2) * 4; rt.scene.add(nobori(rt.world, SASAO.x - 4 + Math.sin(a) * r, SASAO.z - 2 + Math.cos(a) * r, 'ishida')); }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; const seatU = camp(rt, UKITA_H.x - 4, UKITA_H.z, 'ukita', wt);
    yield 1; const seatO = camp(rt, OTANI.x, OTANI.z, 'otani', { w: 12, d: 10, ...wt });
    return { seatI, seatM, seatU, seatO };
  },
  // 西軍の陣（小西・島津・小早川の幕と篝火・三成の陣小屋）
  jin(rt) {
    try {
      // 12/24 16:50 UTC クラウド k06 持ち主（描かずの足跡 _k06_m11：⑥の間、本人が小西の幕〔南だけに口〕の内へ入り、印〔柵の前・南東二百五十m〕へ北の布に押し付けられて 660〜1262秒 動けず）
      //   →三つの幕の北と東にも口を開ける（幕の当たりは本人だけ・兵は前から素通り。?k1224jg=0 で前）
      const jg = K1224JG ? { gapEast: 4, gapNorth: 4 } : {};
      for (const [P, mon] of [[KONISHI, 'konishi'], [SHIMAZU, 'shimazu'], [MATSUO, 'kobayakawa']]) enemyJin(rt, { mon, facing: Math.PI / 2, pts: [{ x: P.x, z: P.z, big: true }], ...jg });
      enemyJin(rt, { mon: 'ishida', facing: Math.PI / 2, honjin: { x: SASAO.x - 4, z: SASAO.z - 2 }, hutName: '石田の陣小屋' });
    } catch (e) { console.warn(e); }
  },
  // 笹尾山の麓の柵（口を一つ空ける）
  // 12/19 05:50 UTC クラウド k06 持ち主（act bot 携帯 0538 POSLOG：⑪「笹尾山を登り」で本人が印『石田三成』の柵の口 (-571,-274) に 1082→1676秒の六百秒立ち尽くし、十分の救いで進んだ）：
  //   gaps [5, 6] は広げる前（WIDE=1）の口の番号のままで、WIDE=1.6 では口が z=-297〜-285 にずれ、GAP（z=-274）の所は柵が塞いでいた。
  //   GAP の上下 GAP_HALF にかかる区画を開ける（同じ幅・同じ数え）。?k1219gap=0 で前
  fence: kStep(function* (rt) {
    return (yield* wallLineK(rt, FENCE, { team: 1, hp: 900, gaps: K1219GAP ? fenceGaps() : [5, 6], name: '柵' }));
  }),
  // 各家の陣跡の幟
  flags(rt) {
    const W = rt.world;
    for (const [x, z, f] of [[SASAO.x + 14, SASAO.z + 10, 'ishida'], [SAKON.x - 6, SAKON.z - 10, 'ishida'], [KONISHI.x + 8, KONISHI.z + 6, 'konishi'], [UKITA_F.x - 10, UKITA_F.z + 8, 'ukita'], [UKITA_H.x + 18, UKITA_H.z - 8, 'ukita'],
      [FUKU.x + 8, FUKU.z + 14, 'mizuno'], [-230, -18, 'kanamori'], [KATO_P.x + 6, KATO_P.z + 8, 'sagarifuji'], [START.x - 8, START.z + 6, 'ii'], [KURODA.x + 4, KURODA.z + 8, 'kuroda'], [HOSOKAWA.x, HOSOKAWA.z + 8, 'kuyo'], [TODO_P.x + 6, TODO_P.z + 8, 'todo'],
      [OTANI.x + 10, OTANI.z - 8, 'otani'], [MATSUO.x + 10, MATSUO.z - 10, KOBA.flag], [WAKI_P.x + 6, WAKI_P.z - 6, 'wakisaka'], [IEYASU0.x - 8, IEYASU0.z - 6, 'onri'], [IEYASU0.x + 14, IEYASU0.z + 8, 'tokugawa'], [HONDA.x + 4, HONDA.z + 6, 'honda']]) rt.scene.add(nobori(W, x, z, f));
  },
};
export const SEKI_WORLD = k06_sekigahara.world;
export const SEKI_TIMESLIP = k06_sekigahara.timeslip;
export function* sekiField(rt, o = {}) {
  timeslipField(rt);
  const seats = yield* SEKI_FIELD.camps(rt, o);
  SEKI_FIELD.jin(rt);
  const fence = SEKI_FIELD.fence(rt);
  SEKI_FIELD.flags(rt);
  rt.scene.add(shihoKoshi(rt.world, seats.seatO.x, seats.seatO.z, 0));   // 大谷吉継の四方輿
  yield;
  return { seats, fence };
}
// 行き先を置く物差し（徳川編の座標のまま。手で数を写さない）。−x が西軍（天満山・笹尾山）、+x が東軍（桃配山）、+z の奥が伊勢街道
export const SEKI_AT = { start: START, fuku: FUKU, nuke: NUKE, ukitaF: UKITA_F, ukitaH: UKITA_H, konishi: KONISHI, shimazu: SHIMAZU, sasao: SASAO, matsuo: MATSUO, otani: OTANI,
  ieyasu0: IEYASU0, ieyasu1: IEYASU1, honda: HONDA, hold5: HOLD5, sute1: SUTE1, sute2: SUTE2, shimaPath: SHIMA_PATH, ise: ISE, nakasendo: NAKASENDO };
// 12/23 12:10 UTC クラウド k06 持ち主（11:35 の [未]：⑩の柵の口で bot は常に囲まれ、共通の避けの中の突きが「囲まれていない時だけ」で一度も振らず討0）
//   →⑩の間、命が六割より多く息が三割より残る時は、囲まれていても目の前の一人を突く（playbot の botMobStrike・bot の手だけ・?k1223ms=0 で前）
const K1223MS = typeof location === 'undefined' || !/[?&]k1223ms=0(&|$)/.test(location.search);
k06_sekigahara.botMobStrike = (b) => K1223MS && b.flags.step === 10 && b.player.sta >= b.player.maxSta * 0.3;
//   同じ⑩で息が 1〜15 に貼り付き（避けの駆け足で息が戻らない）突きの息が無かった→⑩の間、命が六割より多ければ避けを歩きにして息を残す（伏見の botWalkRetreat と同じ口・bot だけ）
k06_sekigahara.botWalkRetreat = (b) => K1223MS && b.flags.step === 10 && b.player.u.hp > b.player.u.maxHp * 0.6;
// 12/28 10:55 UTC クラウド k06 持ち主（08:25 の [未] (a)：act bot 0815 の 729秒の倒れ＝K1489 の関の「敵」の印〈一番近い敵の足元〉が、
//   退く道の縛り（retreatBind・g._rbHold＝本人と逆へ下がって構える組）の小西の二の備の真横に立ち、本人は討つ相手の来ない組の中で四十秒 避のまま床を受け続けた）
//   →一番近い敵が縛った組の兵の間は関を閉じず（閉じていれば開き）貸しを次へ持ち越す（共通の口 def.k89Skip・k89Open＝上田・木津川口と同じ。数・刃・出し入れは同じ・?k1228rb=0 で前）
const K1228RB = typeof location === 'undefined' || !/[?&]k1228rb=0(&|$)/.test(location.search);
const _rbNear = { t: -1, v: false };
const K1228KB = typeof location === 'undefined' || !/[?&]k1228kb=0(&|$)/.test(location.search);
const K1228SR = typeof location === 'undefined' || !/[?&]k1228sr=0(&|$)/.test(location.search);
const K0102FI = typeof location === 'undefined' || !/[?&]k0102fi=0(&|$)/.test(location.search);   // 01/02 ⑩で柵の内の構えた組へ関の印を立てない
function nearIsBound(rt) {
  if (rt.t < _rbNear.t + 0.5 && _rbNear.t <= rt.t) return _rbNear.v;
  _rbNear.t = rt.t;
  if (K1228KB && (rt.flags.step || 1) <= 3) return (_rbNear.v = true);   // 下の 14:30 の訳
  const P = rt.player.u; let bg = null, bu = null, bd = 90;
  for (const g of rt.army.groups) {
    if (!g || g.team !== 1 || g.routed || g.hidden || !g.count) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.noTarget || u.isStruct || Math.abs(u.pos.y - P.pos.y) >= 4) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d < bd) { bd = d; bg = g; bu = u; }
    }
  }
  // 01/02 04:15 UTC クラウド k06 持ち主 K0102FI（act bot 携帯 0358＝571秒 倒れた：⑩「笹尾山の麓の柵で、島左近の隊を退かせる」の 551秒、任務の印『島左近の隊』は柵の外 (-510,-302)〈K1228SF〉
  //   なのに、K1489 の関の「敵」の印が柵の内の石田の鉄砲衆〈hold 七〉の足元 (-600,-276) に立ち、本人は印へ歩いて柵の線 (-579,-282) で鉄砲衆の突き八つを二十秒受けた。K1228SF の縛りの外）
  //   →⑩の間、一番近い敵が柵の内（x < FENCE_X-1）の構えた（hold）組の兵なら関を閉じず開き、貸しを柵の外の敵へ持ち越す（討つ数・敵の数と刃・出し入れは同じ・?k0102fi=0 で前）
  if (K0102FI && rt.flags.step === 10 && bu && bu.pos.x < FENCE_X - 1 && bg.order === 'hold') return (_rbNear.v = true);
  // 12/28 12:05 UTC クラウド k06 持ち主（act bot 1143-2＝1158秒 倒れた：⑪の受けきりの後に段が⑬の首実検へ替わった所で、関が閉じて「敵」の印が
  //   伊勢路へ退く島津義弘の隊〈order retreat・本人を追わない〉の列の真ん中 (-246,-64) に立ち、本人は退く列の中で避のまま十二秒 命四十八→九→倒れ）
  //   →一番近い敵の組が退く（retreat・flee）組の間も、縛った組と同じく関を閉じず開き、貸しを持ち越す（?k1228sr=0 で前）
  // 12/28 14:30 UTC クラウド k06 持ち主（act bot 携帯 1415＝213秒 倒れた：②「井伊の鉄砲衆と宇喜多の先手へ撃ちかける」の間に関が閉じ、
  //   「敵」の印が宇喜多の先手の鉄砲の列 (-504,84) そのものに立ち、本人は撃つ所 (-455,82) から列の中へ歩いて明石全登の隊〈hold〉の侍に囲まれ命七十八→二。
  //   08:12・08:25 の行の②の倒れ（-502,85）と同じ所＝今日六本目）→撃ちかけて退く①②③の間は関を閉じず開き、貸しを本戦の④へ持ち越す（②だけでは貸しが③へ移り、1426 の一本は③の退く段に印が本多政重の備 一の中 (-502,62) へ立って倒れた）（討つ数は同じ・?k1228kb=0 で前）
  return (_rbNear.v = !!bg?._rbHold || K1228SR && !!bg && (bg.order === 'retreat' || bg.order === 'flee' || !!bg.fleeSet));
}
if (K1228RB) { k06_sekigahara.k89Skip = (rt) => nearIsBound(rt); k06_sekigahara.k89Open = (rt) => nearIsBound(rt); }
export { k06_sekigahara };
export default k06_sekigahara;
