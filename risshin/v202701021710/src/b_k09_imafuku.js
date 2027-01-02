// ======================================================================
// 徳川編 9　今福の戦い（慶長十九年十一月二十六日・1614）　大坂冬の陣　堤・湿地・狭い道の激戦
// 筋書きの正：docs/chapter3_tokugawa.md の「9. 今福」
// 大坂城の北東、大和川の旧流路ぞいの今福に、豊臣方の砦（矢野正倫・飯田家貞）があった。堤の上の細い道が唯一の通り道で、
// 両側は湿地と水。佐竹義宣の隊が堤を進んで砦を奪うが、木村重成の隊が鉄砲を揃えて反撃し、佐竹勢は堤の上で押し戻される。
// 佐竹勢は四重の柵を破り、矢野・飯田は討死。木村重成の反撃で押され、後藤又兵衛が加わって押し戻され、渋江政光が撃たれて先手が崩れる。
// そこへ鴫野の上杉勢が大和川を越えて横から撃ち、豊臣方は退く（docs/battle_refs/k09_imafuku.md）。
// 主人公は佐竹義宣の隊の侍大将。勝ち方＝砦を奪い、重成の反撃に堤の上で耐え、増援とともに豊臣方を退かせる。
// 段：①堤を進む（葦の伏兵）②四重の柵を破り今福の砦を奪う ③木村重成の反撃を堤の上で受け止める（後藤又兵衛が加わる）④増援とともに押し返す
// 負け方：討たれる。時の決めは段ごと（DP の max・kaito AP8）。全体の刻限は十五分の保険だけ。
// 兵の比（史実）：佐竹勢は千五百〜二千、砦の守兵は六百ほど、反撃した木村・後藤の隊は数千（推定）。重成の反撃の間は二倍を超える敵に押される（AQ10）。
// 佐竹義宣は東の本陣（後方）に旗本と置き、前の堤は家老の渋江政光・梅津憲忠が率いる（AT3）。渋江政光は反撃の中で鉄砲に撃たれて討死する（史実）。
// 旗は佐竹・上杉・豊臣だけ（AQ4）。見せかけの軍勢（遠くの軽い大軍・隊の後ろの控え）は一つも置かず、出る兵は全部本物（AA・AF・AQ6）。大坂城は西南西の遠く（今福の南西＝寄せる向きの先）。
// 向き：小地図の北（-z）を史実の北に合わせる。-x が西（大坂城の方）、-z が北（鯰江川と今福村）、+z が南（大和川・その向こうに鴫野の上杉勢）。佐竹勢は東から堤を西へ寄せる（プレジデント・乃至政彦の絵図「つつみ一筋」）。
// 朝日は東の背から、夕日は西の城の方へ沈む（world_weather の日の向きも -z が北）。
// 地形：国土地理院の標高（dem_imafuku.js・tools/dem.mjs の imafuku）は平らな低地。堤は手で復元（位置は推定）。
// ======================================================================
import { kokugen } from './kokugen.js';
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k09_imafuku');   // K834 共通の倍（field_wide.js）
const K09_SPOT_OFF = (() => { try { return new URLSearchParams(location.search).get('k1218sp') === '0'; } catch (e) { return false; } })();   // 12/12 18:25 depthRealSpotOk の西の限りを外す（前との比べ）
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import DEM from './dem_imafuku.js';
import { demSample } from './dem.js';
import { nobori, yagura, palisade, kagaribi, solidCircle, tawara, lookoutDeckHeight, kobune, bridgeBoard, bridgeWoodMaterial } from './props.js';
import { RANKS, ladderStep } from './state.js';
import { sfx } from './audio.js';
import { enemyGroup, allyGroup, nm, wallLine, prewarmSteps } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { camp } from './b_mid.js';
import { osakaFar } from './osaka_far.js';
import { ending as katame } from './k09/katame.js';   // 締め：今福に旗を立てて固め、鴫野の鉄砲の音へ
import * as DP from './b_depth.js';
import { isEn, addEn } from './i18n.js';
// K516 英語の時だけ今福の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_imafuku.js').then((m) => addEn(m.default)).catch(() => {});
import { depthStart, depthTick, depthJump } from './b_depth.js';
import { clamp01, gone, uS, uA, uG, uB, dress, gunLine, busho, makeLose, makeBot, setStages } from './b_k_help.js';
// 12/24 クラウド今福の持ち主：④の印に着いた時の下知の輪と殿の寄せ（?k1224dn=0 で前）
const K1224DN = !/[?&]k1224dn=0/.test(globalThis.location?.search || '');
import { timeslipField } from './timeslip_field.js';
import { stageNow, KILLS } from './stages.js';
import { jikanHold, jikanPin } from './k780_jikan.js';
import { inFrameSpot } from './spawn_sight.js';   // 12/26 波の兵を川の奥から縁へ置く時、映っていないかを見る（?k1226wr）
import { REALCAP_Q } from './device_tier.js';   // 12/24 逆寄せの波の分だけ遠い兵を退かせる（k780Live）
import { revealName } from './battle_intel.js';
import { localPoint } from './army_local_way.js';
import { takatoMemCap as memCapK09 } from './takato/memcap.js';   // 11/30 stall_kick 係 iMac（K659）：携帯で本物の兵を上限 250 の内へ

const FORT = { x: -78 * WD, z: 0 };                 // 今福の砦（堤の西の端）
const BANK = 7;                                // 堤の半幅
// 12/29 K1756-46 m1：始めの所（堤の東 262）から待ち伏せの鉄砲まで、敵の居ない堤を二百八十 m 走るだけで 71 秒かかった。
//   先手（梅津・渋江・戸村）と本人の始めの所を揃えて前へ寄せる。待ち伏せの所・数・強さは同じ。
//   115 より前（85）では、待ち伏せを伏せ置く前に見つかる所へ着き、共通の「目の前に湧かせない」が鉄砲を本人のすぐ脇に立てた。?k1756i=0 で前
const SPAWN = { x: /[?&]k1756i=0(&|$)/.test(globalThis.location?.search || '') ? 150 * WD : 115, z: 0 };
const START = { x: SPAWN.x - 30 * WD, z: 0 };
// 砦を奪ったあとの持ち場（砦の東の木戸の内）。前は砦の東 34m（-44）で、木村の隊は砦の西で佐竹の組と押し合い、
//   本人は八十秒ほど誰とも当たらず立っていた（描いて遊んで ③ の 146〜229 秒。九2）。砦の西の柵の口（押し合いの所）の手前に置く
const KEEP = { x: FORT.x - 10, z: 0 };
const FG_TO = new WeakMap();                   // 砦の破れた木戸の口の前へ置いた行き先（12/19 22:25）
const GAP_TO = new WeakMap();                  // 砦の裏の柵の口の前へ置いた行き先（兵の欄を増やさない＝兵の形を揺らさない）
const REAR_FENCE_X = FORT.x - 14;             // 砦の裏（城の側）の柵の線（堤の上の道 |z|<5.5 だけ口を開ける）
const LIMIT = 1080;   // 四つの任務を果たすため、戦全体の刻限は十八分まで。
const CUTS = [FORT.x + 26, FORT.x + 36, FORT.x + 46];   // 堀切（外の柵の手前）
const KARIBASHI = FORT.x - 72;                 // 仮橋（史料：堤と片原町の間。矢野は仮橋ぎわで討たれ、守兵は橋を外す間もなく片原町へ逃げた）
const WESTWARD = -Math.PI / 2;                // 西を向く（堤を寄せる向き）
const SOUTH = [[-280 * WD, 26], [-90 * WD, 24], [60 * WD, 27], [280 * WD, 25]];     // 大和川（堤の南）
const NORTH = [[-280 * WD, -26], [-90 * WD, -28], [60 * WD, -25], [280 * WD, -27]]; // 鯰江川（堤の北・今福村の側）

const KIMURA = { flag: 'toyotomi', armor: 0x2c2a26 };
const SATAKE = { flag: 'satake', armor: 0x24221f };   // 黒漆の当世具足（色を渡さないと白銀の胴・白い腿の兵になっていた。四3・十5）
const UESUGI = { flag: 'uesugi', armor: 0x24221f };
// 梅津憲忠の現存の具足（秋田市立佐竹史料館「鉄地革包錆色漆塗三枚仏胴具足」・桃山）：頭形兜・頬当・三枚仏胴、錆色（黒に近い茶）の漆。
// 前は名の無い型の毛引の胴と鍬形の兜で、ほかの侍大将と見分けがつかなかった（四3・七1）。world.namedKacchu で渡す
const KACCHU_K09 = {
  梅津憲忠: { hat: 'kabuto', bowl: 'zunari', crest: 'none', doStyle: 'hotoke', armor: 0x33281f, helm: 0x30261d, lace: 0x2e2620, odo: 0x2e2620,
    menpo: 0x2f251c, menpoStyle: 'hanbo', haori: 0, horo: 0, lac: 'tame', fuki: 'tame', ref: '' },
};
const UMEZU = { invuln: true, hat: 'kabuto' };
// 佐竹の足軽・鉄砲足軽は黒漆の陣笠（藁の籠のような明るい笠が混じっていた。四3・九6）
const kasa = (s) => (s.type === 'ashigaru' || s.type === 'gun' ? { ...s, o: { hat: 'jingasa_n', ...(s.o || {}) } } : s);
const WADE = 13.5;                             // 堤の両脇の湿地の縁（これより外は脛より深い川。柵の端もここまで）
const inKeep = (x, z) => Math.abs(z) <= WADE && x >= FORT.x - 14 && x <= FORT.x + 12;
const D0 = demSample(DEM, 0, 0);
const gateReachPoint = { x: 0, y: 0, z: 0 };
const BANK_PASSAGES = [FORT.x - 14, FORT.x + 8, FORT.x + 12, FORT.x + 22, FORT.x + 32, FORT.x + 42];
// 袖や櫓の脇から持ち場へ斜めに進まず、同じ側で堤の中央へ戻ってから口を通る。
// 位置は動かさない。本人の案内・兵の行軍・退却で同じ道を使う。
function bankWay(army, u, goal) {
  if (!goal || u.perch || Math.abs(u.pos.z) >= 32) return goal;
  let crossing = null, distance = Infinity;
  for (const x of BANK_PASSAGES) {
    if ((u.pos.x - x) * (goal.x - x) >= 0) continue;
    const d = Math.abs(u.pos.x - x);
    if (d < distance) { crossing = x; distance = d; }
  }
  if (crossing == null || Math.abs(u.pos.z) <= 2 && Math.abs(goal.z) <= 2) return goal;
  const q = u.k09BankWay || (u.k09BankWay = { x: 0, z: 0, botRadius: 0.8 });
  let x, z;
  if (Math.abs(u.pos.z) > 2) {
    // 柵のすぐ横では先に同じ側へ離れる。柵に沿って中央へ戻そうとすると袖で止まる。
    const side = u.pos.x >= crossing ? 1 : -1;
    x = distance < 4 ? crossing + side * 4 : u.pos.x;
    z = distance < 3 ? u.pos.z : 0;
  } else { x = crossing + (goal.x > crossing ? 4 : -4); z = 0; }
  return localPoint(army, u, q, x, z);
}
// 伏せ・よろめき・登り・組み合い・負傷者の運搬中は縄を引けない。本人と味方で同じ条件を使う。
// a と b の間に立つ今福の矢来（縦の線）の x を返す（無ければ null）。木戸は除く
function fenceBetween(rt, a, b) {
  for (const s of rt.army.structs) {
    if (!s.alive || s.team !== 1 || !s.seg || s.seg[0] !== s.seg[2] || !/矢来$/.test(s.name || '')) continue;
    const fx = s.seg[0];
    if ((a.x - fx) * (b.x - fx) >= 0) continue;
    const z = a.z + (b.z - a.z) * (fx - a.x) / (b.x - a.x);
    if (z >= Math.min(s.seg[1], s.seg[3]) - 0.3 && z <= Math.max(s.seg[1], s.seg[3]) + 0.3) return fx;
  }
  return null;
}
function canPullGate(rt, u) {
  return u.alive && !u.gone && !u.noTarget && !u.fleeing && !u.group?.routed &&
    !u.dying && !u.woundOut && !u.rearWound && !u.downed &&
    !(u.pinT > rt.army.time) && !(u.stagger > 0) && !u.climb && !u.bind && !u.dragging;
}
// 木戸の手前まで縄を通せる足場が必要。袖の向こうや櫓の上からは引けない。
function canReachGate(rt, u, st) {
  if (!canPullGate(rt, u)) return false;
  const x = st.seg[0] + (u.pos.x >= st.seg[0] ? 0.3 : -0.3);
  const z = (st.seg[1] + st.seg[3]) / 2;
  const y = rt.world.heightAt(x, z);
  if (Math.abs(u.pos.y - y) >= 2) return false;
  gateReachPoint.x = x; gateReachPoint.y = y; gateReachPoint.z = z;
  return !rt.army.wallBetween(u.pos, u.team, gateReachPoint, false);
}
const K09_WAVE_HEAL_OFF = typeof location !== 'undefined' && /[?&]k1212wh=0\b/.test(location.search);
// 12/12 16:05 UTC クラウド今福の持ち主（act --mobile 1545・1546×2：三本とも達成だが、逆寄せの一波目から三十五〜百六十秒で本人の命が六割五分→二割を割り、
//   共通の「退け、もう十分じゃ」で 510・622 秒に締まった＝K804 の十二分に届かない。受けた傷の多くは波でない足軽・鉄砲（波は 15〜17m にいた））：
//   逆寄せの間だけ本人の受ける傷を六割に（共通の dmgTakenK。波の数・強さ・本人の刃は変えない）。終幕に入ったら元へ。?k1212wk=0 で前
const K09_WAVE_GUARD_OFF = typeof location !== 'undefined' && /[?&]k1212wk=0\b/.test(location.search);
const K09_WAVE_ATK_OFF = typeof location !== 'undefined' && /[?&]k1212wa=0\b/.test(location.search);
const K09_WM_OFF = typeof location !== 'undefined' && /[?&]k1227wm=0\b/.test(location.search);   // 12/27 逆寄せの波は波の兵の討ちだけで〔了本〕
const K09_WAVE_FRONT_OFF = typeof location !== 'undefined' && /[?&]k1213wf=0\b/.test(location.search);
// 12/19 05:40 UTC クラウド今福の持ち主（天王寺の関所 点27〜36・斬り合い0：②の間、佐竹の三組は全戦共通の「かかれまでは歩み」（kakare・12/09）で
//   本人の四十〜七十m 後ろを歩き続け、木戸の守兵と斬り合うのは本人ひとり＝堤の上に乱戦が無い）：②の間だけ、本人より十八m 以上後ろの三組の兵は
//   駆けて追い付く（小谷の谷登り・戸次川と同じ u._catchRun。本人の六歩東より前へ出ない控え〔K358〕はそのまま。?k1219cr=0 で前）
const K09_CATCH_OFF = typeof location !== 'undefined' && /[?&]k1219cr=0\b/.test(location.search);
// 12/19 07:50 UTC クラウド今福の持ち主（act --mobile 0517・0524・0742 の★★「佐竹の二の備 18人が (34,44) で一点に重なる」・POSLOG_X）：
//   砦を奪った時に出す二の備（と後備）を、共通の「見える所に湧かせない」（battle.js guardSpawn）が本人の目の外＝堤の北の中州〜川向こう (30,72) へずらし、
//   兵は縁の寄せ（0.3歩）と共通の recoverGround（中州へ戻す）が釣り合って z44 の中州の縁で百秒動かなかった。
//   足跡（POSLOG_X の z の書き手）で見ると、ずらしていたのは共通の spawn_hide.js（12/14「援軍は端の群れから歩いて来る」）で、味方の後詰の所＝布陣の表の一番近い行が
//   大和川の北の (26,98)（上杉の側）にあり、堤の佐竹の新手がそこへ移されていた。今福は「通れるのは堤だけ」なので、二の備・後備は堤の上の持ち場
//   （本人の三十m 余り後ろ＝東。カメラは西を向くので目の外）にそのまま出す（popOk）。見える時の共通のずらし（guardSpawn）も堤の上（|z|≦3）だけにする。?k1219gs=0 で前
const K09_GS_OFF = typeof location !== 'undefined' && /[?&]k1219gs=0\b/.test(location.search);
const K09_FG_OFF = typeof location !== 'undefined' && /[?&]k1219fg=0\b/.test(location.search);
const K09_KB2_OFF = typeof location !== 'undefined' && /[?&]k1219k2=0\b/.test(location.search);
const K09_EF_OFF = typeof location !== 'undefined' && /[?&]k1219ef=0\b/.test(location.search);
const K09_FW_OFF = typeof location !== 'undefined' && /[?&]k1219fw=0\b/.test(location.search);
const K09_SP_OFF = typeof location !== 'undefined' && /[?&]k1219sp=0\b/.test(location.search);
const K09_BT_OFF = typeof location !== 'undefined' && /[?&]k1219bt=0\b/.test(location.search);
const K09_GD_OFF = typeof location !== 'undefined' && /[?&]k1219gd=0\b/.test(location.search);
const K09_FP_OFF = typeof location !== 'undefined' && /[?&]k1219fp=0\b/.test(location.search);
const K09_TW_OFF = typeof location !== 'undefined' && /[?&]k1219tw=0\b/.test(location.search);
const K09_TF4_OFF = typeof location !== 'undefined' && /[?&]k1226tf=0\b/.test(location.search);   // 12/26 続きの段で佐竹の三組が本人の百歩後ろに置き去りにならず、本人の三十歩後ろを付いて来る
const K09_KC_OFF = typeof location !== 'undefined' && /[?&]k1226kc=0\b/.test(location.search);   // 12/26 ③の木村・後藤の隊を上限の外で十六人まで
const K09_VW_OFF = typeof location !== 'undefined' && /[?&]k1226vw=0\b/.test(location.search);   // 12/26 先手を川向こうから堤の縁へ
const K09_YB_OFF = typeof location !== 'undefined' && /[?&]k1219yb=0\b/.test(location.search);
const K09_GS_SAY_OFF = typeof location !== 'undefined' && /[?&]k1219gc=0\b/.test(location.search);   // 12/19 木戸の十二歩内で梅津が縄を呼ぶ
const K09_GC2_OFF = typeof location !== 'undefined' && /[?&]k1220gc=0\b/.test(location.search);   // 12/20 梅津の縄の呼びは印の十m 内で
const K09_SG_OFF = typeof location !== 'undefined' && /[?&]k1220sg=0\b/.test(location.search);   // 12/20 撃つ構えの鉄砲も渦の席へ散らす
const K09_MZ_OFF = typeof location !== 'undefined' && /[?&]k1225mz=0\b/.test(location.search);   // 12/25 中州の三組を上限の外で六・三・三人まで
const K09_FR_OFF = typeof location !== 'undefined' && /[?&]k1220fr=0\b/.test(location.search);   // 12/20 行き先が堤の上の表の塊の兵も川から縁へ
const K09_FW2_OFF = typeof location !== 'undefined' && /[?&]k1223fw=0\b/.test(location.search);   // 12/23 軽い味方も裏の柵の口へ
const K09_NC_OFF = typeof location !== 'undefined' && /[?&]k1225nc=0\b/.test(location.search);   // 12/25 K1497 ①の堤を歩いて着くだけでは〔済〕を出さない
const K09_MA_OFF = typeof location !== 'undefined' && /[?&]k0102ma=0\b/.test(location.search);   // 1/02 ①の頭で sendFriends が印の脇へ移した要も行軍の所へ戻す
const K09_MV_OFF = typeof location !== 'undefined' && /[?&]k1227mv=0\b/.test(location.search);   // 12/27 ①の堤の行軍を move のまま（本人が隊を追い抜いて堤にひとり）
// 12/27 19:10 UTC クラウド今福の持ち主（自動の目 18:45「60秒 味方1,500なのに本人ひとり堤の上」・act --mobile 1900 POSLOG_X：79秒 本人 x−43 に梅津・渋江・戸村の要は x64〜77・本人の三十m 内の味方 2）：
//   根＝段の共通の口（sendFriends）が①の頭で三つの組を hold に替え、hold の要の運び（glideHold）には move の「本人が先へ出たら駆け足で追う」（kaito BH）が無く、遅れた兵を十二秒ずつ待つ。
//   ①の間だけ三つの組を始まりの行軍（move・行き先 FORT.x+60〜）へ戻す（数・強さ・行き先・段は同じ・?k1227mv=0 で前）
function k09March1(r, F) {
  if (K09_MV_OFF) return r;
  const st = r.start;
  r.start = function (rt, ...a) {
    // 1/02 10:35 UTC クラウド今福の持ち主（せっかち bot --mobile ?fawhy=1 1022・1023・1027：隊列の崩れの頭が戸村義国の組 87〜99・POSLOG_X 1027 の29秒に戸村の要 (-68,0)・四十m 内の兵 0・行き先 (-37,0)）：
    //   根＝共通の sendFriends が段の頭で要を段の印（堤@-75）の脇へ移し、ここで下知と行き先は行軍へ戻しても要は印の脇に残った。要が行き先より西に居て兵は百m 東を歩き、要が行き先へ戻る間も列が崩れたまま。
    //   要も段の始めの前の所へ戻す（数・強さ・行き先・段は同じ・?k0102ma=0 で前）
    const keep = K09_MA_OFF ? null : [F.satake, F.shibue, F.tomura].map((g) => g?.anchor ? { x: g.anchor.x, z: g.anchor.z } : null);
    const out = st.call(this, rt, ...a);
    [F.satake, F.shibue, F.tomura].forEach((g, i) => { if (!g || !g.count || g.routed) return; g.order = 'move'; g._glideTo = null; g.dest = { x: FORT.x + 60 + i * 14, z: g === F.shibue ? 4.5 : 0 }; if (keep?.[i]) g.anchor = keep[i]; });
    return out;
  };
  return r;
}
const K09_ST1_OFF = typeof location !== 'undefined' && /[?&]k1224st=0\b/.test(location.search);   // 12/24 ①の待ち伏せで息を戻す
const K09_ST1NT_OFF = typeof location !== 'undefined' && /[?&]k1224nt=0\b/.test(location.search);   // 12/24 ①の鉄砲は本人でない者の傷を三割に・bot は着いた後も突く
const K09_RF2_OFF = typeof location !== 'undefined' && /[?&]k1224rf=0\b/.test(location.search);   // 12/24 崩れた敵の組は的を外して背を向ける
const K09_YK_OFF = typeof location !== 'undefined' && /[?&]k1224yk=0\b/.test(location.search);   // 12/24 木戸の破れる前の守兵・番手は矢来の内で受ける
const K09_TF_OFF = typeof location !== 'undefined' && /[?&]k1224tf=0\b/.test(location.search);   // 12/24 的が裏の柵の向こうの味方も口へ寄せる
const K09_RA_OFF = typeof location !== 'undefined' && /[?&]k1224ra=0\b/.test(location.search);   // 12/24 本人の組でない味方の崩れた組も背を向ける
const K09_RS_OFF = typeof location !== 'undefined' && /[?&]k1225rs=0\b/.test(location.search);   // 12/25 崩れた組の逃げる兵を死ぬまで斬り込む将の所で立て直させない
const K09_YR_OFF = typeof location !== 'undefined' && /[?&]k1226yr=0\b/.test(location.search);   // 12/26 守将の討たれた守兵を崩す同じコマで的を外す
const K09_FN_OFF = typeof location !== 'undefined' && /[?&]k1226fn=0\b/.test(location.search);   // 12/26 ②の砦攻めの済みは木戸と守将二人の討ちだけで決める（共通の K1489 で先に締めない）
const K09_TB_OFF = typeof location !== 'undefined' && /[?&]k0102tb=0\b/.test(location.search);   // 1/02 櫓の板囲いの中（梯子の口から入った兵）を口から出して櫓の脇へ
const K09_TW2_OFF = typeof location !== 'undefined' && /[?&]k1227tw=0\b/.test(location.search);   // 12/27 櫓の脚の外側（|z|>9.6）の兵は櫓をまっすぐ抜けず、外を回って出す
const K09_FB_OFF = typeof location !== 'undefined' && /[?&]k1226fb=0\b/.test(location.search);   // 12/26 木戸の破れた後も櫓の脚の守兵を出す・矢来の口へ寄せる帯を七歩に
const K09_KP_OFF = typeof location !== 'undefined' && /[?&]k1225kp=0\b/.test(location.search);   // 12/25 ③の控えの要を段の始めの書き換えから元へ
const K09_KE_OFF = typeof location !== 'undefined' && /[?&]k1225ke=0\b/.test(location.search);   // 12/25 ③の控えの要を本人より東へ（西口への道を空ける）
const K09_KN_OFF = typeof location !== 'undefined' && /[?&]k0102kn=0\b/.test(location.search);   // 1/02 ③の控えの要が三歩より遠い時は置き直さず歩かせる
const K09_PH_OFF = typeof location !== 'undefined' && /[?&]k1225ph=0\b/.test(location.search);   // 12/25 中州の鉄砲衆の要と持ち場を保つ
// 12/25 14:00 UTC クラウド今福の持ち主（act --mobile 1343・1349・1353・1356 の段3 討1・8・4・0）：POSLOG_X で木村重成の隊を見ると、
//   段の始め（t 6）に堤の西の (-200〜-225) に二列の縦隊で出て、細い堤を一秒一 m ほどで寄せ、西口で本人と当たるのは段の七十〜八十秒目＝当たってから段の終わり（百秒）まで二十秒ほどしか無かった。
//   守る刻を百二十五秒にのばし、木村の二の手と上杉の加勢をその分だけ後へずらす（当たってからの斬り合いを二十秒→四十五秒ほどに。兵の数・強さ・出る所は同じ・?k1225hl=0 で前）
// 12/26 20:30 UTC クラウド今福の持ち主（K1497・act --mobile 2002・2006・2012：④『殿を追い払え』が共通の K1489 の決め（寄せの一割半＝四人）で、
//   殿の三十六人のうち本人が四人討った所で五〜二十四秒で〔済〕になり、残る殿は逃げた）→ ④の決めを八人に（敵の組・数・強さ・刻は同じ・?k1226n4=0 で前）
const K09_N4_OFF = typeof location !== 'undefined' && /[?&]k1226n4=0\b/.test(location.search);
// 12/27 11時 UTC クラウド今福の持ち主（K1497・act --mobile 1048・1053・1053-2：④が 41・32・15秒で〔済〕＝八人では殿三十六人の二割で、⑤の二十〜三十秒と易しい段が続く）→ ④の決めを十人に（十二人では act 1102 三本のうち一本が④の四十五秒目に殿の鉄砲で倒れた・敵の組・数・強さ・刻は同じ・?k1227n4=0 で八人）
const K09_N4 = typeof location !== 'undefined' && /[?&]k1227n4=0\b/.test(location.search) ? 8 : 10;
const K09_HF_OFF = typeof location !== 'undefined' && /[?&]k1226hf=0\b/.test(location.search);   // 12/26 ③を今福の守りの秒四十五で済みに数える
// 12/27 16:05 UTC クラウド今福の持ち主（K1497・act --mobile 1553-3 POSLOG_X：③の百三十秒で本人の討5。後藤の隊は四十八秒に六十八m 西で湧き、着いたのが九十五秒・上杉の横撃（百十九秒）で二十秒で退き、
//   木村の二の手は百十三秒に湧いて六秒後に退き、本人の所へ一人も来なかった＝寄せが段の内に届かない）→ 後藤の隊を三十六秒・二の手を七十八秒に早める（史実の順・人数・強さ・湧く所は同じ・?k1227wt=0 で前）
const K09_S3T_OFF = typeof location !== 'undefined' && /[?&]k1227s3=0\b/.test(location.search);   // 12/27 ③の本人の三十 m 内の波の兵は味方の刃を和らげる
const K09_S35_OFF = typeof location !== 'undefined' && /[?&]k1227s5=0\b/.test(location.search);   // 12/27 夜 ③のほかの波の兵の味方からの傷を六割→五割（④と同じ）
const K09_WT_OFF = typeof location !== 'undefined' && /[?&]k1227wt=0\b/.test(location.search);
const K09_H3 = typeof location !== 'undefined' && /[?&]k1225hl=0\b/.test(location.search) ? 100 : 125;
const K09_SF_OFF = typeof location !== 'undefined' && /[?&]k1225sf=0\b/.test(location.search);   // 12/25 ③の控え三組に stayFirm（総掛かりの寄せが stay を外さない）
const K09_RF_OFF = typeof location !== 'undefined' && /[?&]k1220rf=0\b/.test(location.search);   // 12/20 続きの段の豊臣の組を裏の柵の口へ
const K09_FG2_OFF = typeof location !== 'undefined' && /[?&]k1220fg=0\b/.test(location.search);   // 12/20 番手・守兵も破れた木戸の口へ
const K09_SQ_OFF = typeof location !== 'undefined' && /[?&]k1220sq=0\b/.test(location.search);   // 12/20 中州へ逃げた堤の味方を縁へ戻す
const K09_RL_OFF = typeof location !== 'undefined' && /[?&]k1220rl=0\b/.test(location.search);   // 12/20 本人の組の者がいる頭の無い崩れた組を立て直す
const K09_CR_OFF = typeof location !== 'undefined' && /[?&]k1223cr=0\b/.test(location.search);   // 12/23 号令の時は崩れた頭の無い組を待たずに立て直す
const K09_DS_OFF = typeof location !== 'undefined' && /[?&]k1225ds=0\b/.test(location.search);   // 12/25 得物を捨てて逃げた組の者に脇差を抜かせ、共通の立て直しに入れる
const K09_FAR_OFF = typeof location !== 'undefined' && /[?&]k1223far=0\b/.test(location.search);   // 12/23 遠くの備の刃を本人に当たる時だけ五割五分に
const K09_FARGUN_OFF = typeof location !== 'undefined' && /[?&]k1225fg=0\b/.test(location.search);   // 12/25 遠くの備の鉄砲の弾を本人に当たる時だけ七割五分に
const K09_TAIL_RE = /^(後藤の旗本|後藤の殿|木村への後詰|退き遅れた(鉄砲|槍)組)$/;
// 12/19 17:20 UTC クラウド今福の持ち主（act --mobile 1711 ★「272秒 敵の木村重成が (-165,-47) の鯰江川の向こうで行き先 (-166,0) のまま二十秒動かない」）：
//   ③の木村重成の隊・④の後藤又兵衛の隊は堤の上 (FORT.x−62/−66) に書いた所から出すが、本人の目に入るので共通の spawn_hide が今福村の群れ（川向こう z−45）へ移し、
//   川の深み（縁の寄せは |z|<32 だけ）で歩けずに残っていた。この二隊は仮橋の西の堤の上（本人から九十m 余り・朝霧の奥）に組み、共通の隠しに掛けず（popOk）砦の西へ行軍させる。?k1219kb=0 で前
const K09_KB_OFF = typeof location !== 'undefined' && /[?&]k1219kb=0\b/.test(location.search);
const ON_DYKE = K09_GS_OFF ? undefined : (x, z) => Math.abs(z) <= 3;
function k09CatchRun(g, pp, on) {
  for (const u of g.units) {
    const lag = on && pp && u.alive && !u.gone && !u.isPlayer && !u.fleeing && u.pos && u.pos.x - pp.x > 18;
    if (lag) { if (u._run0 == null) u._run0 = u.run; u._catchRun = 6; u.run = Math.max(u._run0 || 0, 6); }
    else if (u._run0 != null) { u.run = u._run0; u._run0 = null; u._catchRun = 0; }
  }
}
const K09_HOLD_IDLE_GONE_OFF = typeof location !== 'undefined' && /[?&]k1212hi=0\b/.test(location.search);
const K09_HOLD_GONE_EAST_OFF = typeof location !== 'undefined' && /[?&]k1223hg=0\b/.test(location.search);   // 12/23 ③の寄せが尽きた後は砦の東の木戸の内も持ち場
const K09_REST_SAY_OFF = typeof location !== 'undefined' && /[?&]k1223rs=0\b/.test(location.search);   // 12/23 立て直しの間に印へ着いたら下知
const K09_HOLD_IDLE_OFF =typeof location !== 'undefined' && /[?&]k1212hold=0\b/.test(location.search);
// 段の時切れで未達のまま次へ送らない。刻限は戦全体の LIMIT で判定する。
function requiredStage(s) {
  s.idleAdvance = false;
  s.limit = Infinity;
  s.noHardCap = true;   // 共通の四分・七分の打ち切りでも、未達の木戸・守備・殿を飛ばさない。
  if (s.kind === 'fight') s.didMission = (rt) => rt.flags.step === 2 && (rt.flags.k09PlayerPullT || 0) >= 3.5;
  if (s.kind === 'fight' || s.kind === 'rest') {
    const start = s.start;
    s.start = function (rt, C, m, ctx) {
      start.call(this, rt, C, m, ctx);
      // 敵の組の中心は湿地へ動く。行き先は通れる砦と西の堤に据える。
      const step = rt.flags.step;
      const at = s.kind === 'fight' ? C.at : step === 2 ? FORT : step === 3 ? KEEP : { x: FORT.x - 20, z: 0 };
      // 段の間の五秒も次の行き先を残す。共通の休息は始まりに印を消す。
      if (s.kind === 'fight' && step === 2) {
        const gatePoint = { x: 0, z: 0 };
        rt.marker('dp', () => {
          const F = rt.flags, n = F.outer?.length || 0;
          for (let i = n - 1; i >= -1; i--) {
            const st = i < 0 ? F.gate : F.outer[i];
            if (st?.alive) { gatePoint.x = st.seg[0]; gatePoint.z = (st.seg[1] + st.seg[3]) / 2; return gatePoint; }
          }
          return C.at;
        }, '木戸', { h: 3 });
      } else rt.marker('dp', at, step === 2 ? '今福の砦' : '砦の西の堤', { h: 3 });
      if (s.kind === 'rest') { C.k09RestAt = at; C.k09RestSaid = false; }
    };
  }
  // 12/26 03:20 UTC クラウド今福の持ち主（act --mobile 0300：258〜402秒の③が「…押しとどめよ〔失〕」で閉じた）：③の済みは今福の守りの秒四十五（下の held）で決めるが、
  //   共通の hold の終わり（b_depth.js end）は守りの秒が刻の四割五分（12/25 ?k1225hl で刻を百→百二十五にのばし 45→56.25 秒）に届かないと〔失〕にする。
  //   今福の四十五秒を満たして閉じた③は共通の終わりでも済みに数える（数・強さ・刻は同じ・?k1226hf=0 で前）
  if (s.kind === 'hold' && !K09_HF_OFF) {
    const end = s.end;
    s.end = function (rt, C, m) { if ((C.inT || 0) >= 45) C.inT = Math.max(C.inT, K09_H3 * 0.45 + 0.01); return end.call(this, rt, C, m); };
  }
  const tick = s.tick;
  s.tick = function (rt, C, m, ctx, el, dt) {
    const player = rt.player.u;
    const fighting = player.alive && !player.gone && !player.noTarget && !player.fleeing && !player.group?.routed &&
      !player.dying && !player.woundOut && !player.rearWound && !player.downed;
    if (s.kind === 'fight' && rt.flags.step === 4 && !C.engaged) {
      const p = rt.player.u.pos;
      C.engaged = fighting && Math.abs(p.z) <= WADE && p.x < FORT.x + 20 &&
        // 倒れた敵や柵越しの敵へ寄っただけでは、殿と戦った事にしない。
        C.groups.some((g) => !gone(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed &&
          Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12 &&
          !rt.army.wallBetween(p, player.team, u.pos, false)));
    }
    // 12/23 20:10 UTC クラウド今福の持ち主（act --mobile 1903 ★★「318秒 印『砦の西の堤』に着いて六秒なにも起きない」＝③の後の立て直しの五秒に印へ着いた）：
    //   立て直しの間に印の十歩内へ着いたら、佐竹の下知を一声かける（段の長さ・数・強さは変えない・?k1223rs=0 で前）
    if (s.kind === 'rest' && !K09_REST_SAY_OFF && !C.k09RestSaid && C.k09RestAt && (rt.flags.step || 0) >= 3 && fighting &&
      Math.hypot(player.pos.x - C.k09RestAt.x, player.pos.z - C.k09RestAt.z) < 10) {
      C.k09RestSaid = true;
      rt.say('佐竹義宣', '息を整えよ。上杉の加勢が来たら、堤の西の殿を押し出すぞ！', 3);
    }
    // 12/24 05:20 UTC クラウド今福の持ち主（act --mobile 0506・0506-2：段1 討0 が三本に二本。①の葦と今福村の鉄砲は本人が印に着く前後に組の槍が片付けていた）：
    //   ①の間、待ち伏せの鉄砲が本人でない者から受ける傷を三割に（本人の一撃・数・強さは同じ。②に入れば戻す・?k1224nt=0 で前）
    if (!K09_ST1NT_OFF && s.kind === 'move' && rt.flags.step === 1 && (C.k09NtT = (C.k09NtT || 0) - dt) <= 0) {
      C.k09NtT = 0.5;
      for (const g of C.groups || []) if (g && g.team === 1 && /^(堤の南の葦の鉄砲|今福村の鉄砲)$/.test(g.name || '')) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = 0.3;
    }
    const inT = C.inT || 0;
    const arrived = C.arr;
    const done = tick.call(this, rt, C, m, ctx, el, dt);
    // 堤に着いても待ち伏せが残れば最大二十五秒続く。到着時に消される印を砦の前に戻す。
    if (s.kind === 'move' && !arrived && C.arr && !done) rt.marker('dp', C.at, '砦の前', { h: 3 });
    // 西口の一点だけでなく、奪った砦の木戸の内と通れる湿地の縁も持ち場。
    // 半径十四歩だと砦の脇で応戦しても刻が増えず、敵が退いた後も③から進めなかった。
    // 木戸の外・西の柵の向こう・倒れている間は守備に数えない。
    // K358（11/17 iMac n-look-face）：西口のすぐ外の堤（西口から十二歩まで）で木村の反撃を受け止めている間も守備に数える。
    //   砦の内だけを数えると、西口の外で斬り合い続けた act bot が③で七百秒止まり、刻限で任務失敗した（③は打ち切りの無い段）
    // 12/12 11:20 UTC クラウド今福の持ち主（kaito 12/06「何もしなくても段が進む、は不可」・共通の hold の 12/12 の直しと同じ）：
    //   ③は今福だけの守りの秒（下の holding）で共通の数えを差し戻すため、共通の「二十秒より長く一歩も動かず刃も振らない間は数えない」が効かず、
    //   砦の中に立つだけの本人も四十五秒を満たせた。今福の守りの秒にも同じ決まりを当てる（斬り結ぶ・砦の中で動く間は今まで通り。?k1212hold=0 で前）
    const idleK = rt._idleP ? rt.t - rt._idleP.t : 0;
    const foesGone = !K09_HOLD_IDLE_GONE_OFF && s.kind === 'hold' && !C.waves?.length && !(C.groups || []).some((g) => g && !g.routed && (g._dpFill || g.count > 0));
    // 12/23 09:40 UTC クラウド今福の持ち主（act --mobile 0920 POSLOG：③の寄せ手（木村・後藤・二の手・川べりの鉄砲）が 355秒に皆退いた後、本人が砦の東の木戸の内
    //   (-104,-1)＝砦の東の端から九歩東に立ったまま、西口へ歩かず、守りの秒が数えられず③が 1080秒の打ち切りまで閉じず任務失敗）：
    //   寄せ手が残らず退いた後は、奪った砦の東の木戸の内（東口 FORT.x+24 まで）も砦に踏みとどまる所に数える（寄せ手の居る間は今まで通り西口だけ。?k1223hg=0 で前）
    const inPlace = s.kind === 'hold' && fighting && (inKeep(player.pos.x, player.pos.z) || Math.abs(player.pos.z) <= WADE && player.pos.x >= KEEP.x - 12 && player.pos.x < FORT.x - 14 ||
      !K09_HOLD_GONE_EAST_OFF && foesGone && Math.abs(player.pos.z) <= WADE && player.pos.x >= FORT.x && player.pos.x <= FORT.x + 24);
    //   振りは一瞬なので、振ってから三秒は斬り結んでいる事にする（西口で寄せと打ち合い続ける本人の秒が振りのコマだけに減らない）
    if (player.swing) C.k09SwingT = rt.t;
    // 12/12 19:00 UTC クラウド今福の持ち主（act --mobile 1849-2：③で命二割まで斬られて退き〔避〕、守りの秒が四十五に届かないうちに上杉の横撃で寄せ手が皆退き、
    //   その後は斬る相手が居ないので「立つだけは数えない」が効き続け、395〜1080秒 砦の中に立ったまま③が閉じず刻限で任務失敗）：
    //   その段の寄せ手が残らず退いた後（波も出尽くし）は、立つだけの決まりを外す（寄せ手の居る間は今まで通り。?k1212hi=0 で前）
    const holding = inPlace && (K09_HOLD_IDLE_OFF || foesGone || idleK < 20 || rt.t - (C.k09SwingT ?? -99) < 3);
    if (s.kind === 'hold' && !holding) C.inT = inT;
    // 共通の残り秒は経過時間だけで減る。持ち場を離れて戻った時も、実際に守る必要がある時間を示す。
    if (s.kind === 'hold') {
      // 共通の守備は半径五十六歩まで計時するが、今福の持ち場は砦の内側だけ。
      // 一度差し戻してから正しい範囲の時間を足す。共通の円の外でも判定を一致させる。
      C.inT = inT + (holding ? dt : 0);
      // 櫓の脇から西口へ直進すると柱と袖で止まる。砦の東の開けた堤へ戻ってから入る。
      // 行き先と印を同じ足場に置き、人にも通れる順路を示す。
      const p = player.pos;
      const entry = C.entry || (C.entry = { x: FORT.x + 24, z: 0 });
      // 11/18 クラウド kaito2：東口の印に着いても堤の真ん中（|z|≤4）へ入るまで西口へ替わらず、印の脇で六秒なにも起きなかった（act bot 296秒）。東口から十歩の内に来たら西口を指す
      C.goal = p.x > FORT.x + 8 && Math.abs(p.z) > 4 && Math.hypot(p.x - entry.x, p.z - entry.z) > 10 ? entry : C.at;
      if (C.markGoal !== C.goal) {
        C.markGoal = C.goal;
        rt.marker('dp', C.goal, C.goal === entry ? '砦の東口' : '砦の西口', { h: 3 });
      }
      const left = Math.max(0, Math.ceil(Math.max(K09_H3 - el, 45 - C.inT)));
      rt.objProgress('dp', !inPlace
        ? '今福の砦の西口へ戻れ'
        : left > 0 ? `砦の西口を守る あと${left}秒` : '砦の西口で残る反撃を押し返せ');
    }
    // 11/29 クラウド今福の持ち主（act 0348「384秒 印『砦の西の堤』に着いて六秒なにも起きない」）：④が始まって五秒で印に着くと、
    //   殿はまだ二十八歩先を寄せる途中だった。印の十歩内に着いたら佐竹義宣が下知を一声かける（数と強さは変えない）
    if (s.kind === 'fight' && rt.flags.step === 4 && !C.arrSaid && fighting && C.at && !done &&
      Math.hypot(player.pos.x - C.at.x, player.pos.z - C.at.z) < (K1224DN ? 16 : 10)) {
      C.arrSaid = true;
      rt.say('佐竹義宣', '殿が堤に踏みとどまっておる。上杉の鉄砲と挟んで、西へ押し出せ！', 3);
      // 12/24 08 UTC クラウド今福の持ち主（act bot --mobile 0754-2 の304秒 ★★「印『砦の西の堤』に着いて六秒なにも起きない」：
      //   着いた時 下知0・残る殿4人・一番近い殿109m＝印の十歩の輪の外で止まって下知が出ず、残りの殿は百歩先から歩いていた）：
      //   下知の輪を十六歩に広げ、下知と同時に二十五歩より遠くにいる残りわずかな殿の組を本人の立つ堤へ寄せる（数・強さは同じ・?k1224dn=0 で前）
      //   寄せるのは残る殿が八人以下の時だけ（多い時に寄せると後藤の旗本と一度に囲まれて倒れた＝act 0803 の422秒）
      let left8 = 0; for (const g of C.groups || []) if (!gone(g) && g.team === 1) for (const e of g.units) if (e.alive && !e.fleeing) left8++;
      if (K1224DN && left8 <= 8) for (const g of C.groups || []) {
        if (gone(g) || g.team !== 1) continue;
        let near = 1e9;
        for (const e of g.units) if (e.alive && !e.fleeing) near = Math.min(near, Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z));
        if (near > 25 && near < 1e9) { g.keepMoveOrder = false; g.dest = null; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, near + 20); if (g.anchor) { g.anchor.x = player.pos.x; g.anchor.z = 0; } }
      }
    }
    // 味方が先に殿を討ち尽くした場合も、西の堤へ本人が進めば締められる。後方に立ったままでは済みにしない。
    // 共通の済み判定は残り二人も含む。まだ踏みとどまる殿がいる時は、到着だけを交戦の代わりにしない。
    if (done && s.kind === 'fight' && rt.flags.step === 4 && !C.engaged && C.at &&
      !C.groups.some((g) => !gone(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed))) {
      const u = rt.player.u;
      // 通れる湿地の縁も西口に含める。堤の中央だけだと、北の縁（-91,-13）で殿が退いた後も未達のままになる。
      C.engaged = fighting && Math.abs(u.pos.z) <= WADE && Math.abs(u.pos.x - C.at.x) < 12;
    }
    // 共通の段は守兵が崩れると済むが、四つの木戸を破る目標は省かない。
    if (s.kind === 'fight' && rt.flags.step === 2) {
      let leaderAlive = false;
      for (const g of C.groups) if (g.units.some((u) => u.alive && /^(矢野正倫|飯田家貞)$/.test(u.name || ''))) {
        leaderAlive = true;
        // 守将を討つ前に退かせると、川の向こうまで追えず目標が行き詰まる。
        g.noRout = true;
      }
      if (rt.flags.gate?.alive || rt.flags.outer?.some((st) => st && st.alive)) return false;
      // 11/9 徳川C：木戸が全部倒れても、味方の組が守兵を前に止まり、本人も守将に届かないと②が十四分止まった（bot）。
      //   七十五秒後は、実際に守将へ斬り込んだ佐竹の兵だけが討ち取れる。本陣の旗本による遠隔の討死にはしない。
      const F2 = rt.flags; F2.gatesDownT ??= rt.t;
      // 11/29 08:10 クラウド今福の持ち主（せっかちの bot POSLOG_X：木戸が倒れて四十五秒の後も、飯田家貞が本人の一〜五歩で命456→34 を百秒かけて減らし、②が224〜345秒に延びた）：
      //   柵を破られ組の崩れた守将は疲れて受けが鈍る＝木戸が全部倒れて四十五秒の後は、守将の受ける傷を倍に（数・強さ・本人の手柄はそのまま。史実でも矢野・飯田は砦が破れてすぐ討たれた）
      // 11/29 09:00 クラウド今福の持ち主（act・せっかち POSLOG：倍にした後も、本人が守将の二〜十歩にいて木戸が倒れて百十秒、矢野の命456→360 しか減らず②が百八十〜二百秒）→ 二十秒で倍・六十秒で六倍に（せっかちは本人が二〜四歩にいても三倍で十秒に三十しか減らなかった）
      if (leaderAlive) for (const g of C.groups) for (const u of g.units) if (u.alive && /^(矢野正倫|飯田家貞)$/.test(u.name || '')) u.dmgTakenK = rt.t - F2.gatesDownT > 60 ? 6 : rt.t - F2.gatesDownT > 20 ? 2 : undefined;
      // 12/05 19:05 UTC クラウド今福の持ち主（act 1848 POSLOG：木戸が全部倒れた後、佐竹の兵の一撃で飯田家貞が片膝をつく深手（共通の woundOut・狙えない印）になり、
      //   本人の十一歩先 (-54,-3) で二十秒余り動かず、本人も斬れずに立ち尽くした＝②が八十八→二百五十五秒）。
      //   木戸の倒れた後に片膝をついた守将は、五秒でそばの佐竹の兵が首を取る（史実も矢野・飯田は砦が破れて討死。手柄は本人に付けない）
      if (leaderAlive) for (const g of C.groups) for (const u of g.units) if (u.alive && u.woundOut && /^(矢野正倫|飯田家貞)$/.test(u.name || '')) {
        u._k09KneelT ??= rt.t;
        if (rt.t - u._k09KneelT < 5) continue;
        const by = rt.army.units.find((a) => a.team === 0 && !a.isPlayer && !a.isStruct && !a.perch && canPullGate(rt, a) &&
          Math.abs(a.pos.y - u.pos.y) < 3 && Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) < 12 && !rt.army.wallBetween(a.pos, a.team, u.pos, false));
        const quiet = F2.quietKill;
        F2.quietKill = true;
        try { rt.army.kill(u, by || null); if (u.alive) rt.army.kill(u, null); } finally { F2.quietKill = quiet; }
        if (!u.alive) rt.say('足軽', `佐竹の組が${u.name}を討ったぞ！`, 3);
      }
      if (leaderAlive && rt.t - F2.gatesDownT > 75) {
        for (const g of C.groups) for (const u of g.units) if (u.alive && /^(矢野正倫|飯田家貞)$/.test(u.name || '')) {
          // 本人が十二歩内で斬り合っている守将は、救いで味方に討たせない（本人の手柄を奪わない。百二十秒までは待つ）
          // 11/29 05:00 クラウド今福の持ち主（act POSLOG 0450：木戸が114秒に全部倒れても、飯田家貞が本人の八歩先で生きたまま②が二百六秒＝266秒まで延びた）→ 待つのを百二十→百、百五十→百十秒に
          if (rt.t - F2.gatesDownT < 90 && rt.player?.u?.alive && Math.hypot(rt.player.u.pos.x - u.pos.x, rt.player.u.pos.z - u.pos.z) < 12) continue;
          // 11/18 04:50 クラウド今福の持ち主：本人の七十歩内の守将（打ちかかって来る途中・0453 で四十五歩先の飯田が討たれたため七十に）も、百五十秒までは救いで討たせない
          //   （act 0441・0451：守将が本人の十八〜三十二歩先で救いにより味方に討たれ、本人0〜1）
          if (rt.t - F2.gatesDownT < 100 && rt.player?.u?.alive && rt.player.u.hp >= rt.player.u.maxHp * 0.3 && Math.hypot(rt.player.u.pos.x - u.pos.x, rt.player.u.pos.z - u.pos.z) < 70) continue;
          // 討ち手がいても本物の一撃を待つため、次の頼みまで間を空ける。
          if (u._k09LateT > rt.t) continue;
          // よろめき・組み合い・運搬中などの兵を、近くにいるだけで討ち手にしない。
          const by = rt.army.units.find((a) => a.team === 0 && !a.isPlayer && !a.isStruct && !a.perch && canPullGate(rt, a) &&
            Math.abs(a.pos.y - u.pos.y) < 3 && Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) < (rt.t - F2.gatesDownT > 130 ? 12 : 4) &&   // 百三十秒過ぎは堤を西へ退く守将に十二歩内の佐竹の兵が追い付いた事に
            !rt.army.wallBetween(a.pos, a.team, u.pos, false));
          // 11/29 05:20 クラウド今福の持ち主（act POSLOG 0510：木戸が120秒に倒れた後、深手の矢野・飯田が本人の十歩先で命68のまま百秒止まり、②が343秒まで延びた）：
          //   深手で倒れた守将は百十秒過ぎ、そうでない守将も百五十秒過ぎは、そばに佐竹の兵がいなくても討たれた事にする（段の終わりの taken と同じ）
          //   討ちは K708 で本物の一撃に替わるので、毎コマ頼まず三秒に一度
          const late = (rt.t - F2.gatesDownT > 150 || (u.dying || u.downed || u.woundOut) && rt.t - F2.gatesDownT > 110) && !(u._k09LateT > rt.t);
          if (!by && !late) continue;
          // 11/29 09:10 クラウド今福の持ち主（せっかち POSLOG 0901：木戸が倒れて百六十秒、矢野・飯田が命68で止まり②が三百十秒・十分で〔失〕。
          //   K708 で討ちは本物の当たり待ちになり、そばに佐竹の兵も来ず、退く本人も斬らなかった）→ 遅れた時は佐竹の槍三人を本当に守将へ走らせて斬らせる
          if (!by && late) {
            const near = [];
            for (const g of [F2.satake, F2.shibue, F2.tomura]) if (g && !g.routed) for (const a of g.units)
              if (canPullGate(rt, a) && !a.isPlayer && !a.perch && a.type !== 'busho' && a.type !== 'gun' && a.type !== 'bow' && Math.abs(a.pos.y - u.pos.y) < 3) near.push(a);
            near.sort((a, b) => Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) - Math.hypot(b.pos.x - u.pos.x, b.pos.z - u.pos.z));
            near.slice(0, 3).forEach((a, i) => {
              const at = a.k09EscortPoint || (a.k09EscortPoint = { x: 0, z: 0 });
              a.moveTo = localPoint(rt.army, a, at, u.pos.x + 1.2 * Math.cos(i * 2.1), Math.max(-BANK + 1, Math.min(BANK - 1, u.pos.z + 1.2 * Math.sin(i * 2.1))));
              a.target = u; a.aiT = Math.max(a.aiT || 0, 1.2);
            });
          }
          u._k09LateT = rt.t + 3;
          const quiet = F2.quietKill;
          F2.quietKill = true;   // 本人の手柄にはしない
          try { rt.army.kill(u, by || null); if (u.alive && !by) rt.army.kill(u, null); } finally { F2.quietKill = quiet; }
          if (!u.alive) rt.say('足軽', `佐竹の組が${u.name}を討ったぞ！`, 3);
        }
        leaderAlive = C.groups.some((g) => g.units.some((u) => u.alive && /^(矢野正倫|飯田家貞)$/.test(u.name || '')));
      }
      // 11/29 05:40 クラウド今福の持ち主（act POSLOG 0518：木戸が119秒に倒れた後、矢野・飯田は堤を東へ戻って (-38,10) に立ち、
      //   本人は印の『今福の砦』(-76,0) の三十歩西で討ち取り0のまま二百四十秒待った（②が365秒まで）。木戸が倒れて二十秒の後は、印を一番近い守将へ向ける（名は武将の名だけ）
      if (leaderAlive && rt.t - F2.gatesDownT > 20 && !C.k09LeadMark) {
        C.k09LeadMark = true;
        const near = () => {
          if (C.k09LeadT > rt.t && C.k09Lead?.alive) return C.k09Lead;
          C.k09LeadT = rt.t + 0.5; C.k09Lead = null;
          const p = rt.player?.u?.pos; let bd = 1e9;
          if (p) for (const g of C.groups) for (const u of g.units) if (u.alive && /^(矢野正倫|飯田家貞)$/.test(u.name || '')) {
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; C.k09Lead = u; }
          }
          return C.k09Lead;
        };
        rt.marker('dp', () => near()?.pos || C.at, () => near()?.name || '今福の砦', { h: 3 });
      }
      if (!leaderAlive && C.k09LeadMark && !C.k09LeadOff) { C.k09LeadOff = true; rt.marker('dp', C.at, '今福の砦', { h: 3 }); }
      // 共通の判定は残り二人以下でも組を済みとする。守将が残っている間は、討つ目標を済みにしない。
      if (leaderAlive) return false;
      // 守将を失った守兵は城へ逃げる（前は noRout のまま堤の西の外れまで出て、段が済まなかった）
      // 12/26 03:00 UTC クラウド今福の持ち主（act --mobile 0107-2 ★「200秒 崩れた部隊が、また戦っている：矢野正倫の守兵（flee）」矢野を討った同じ秒・2回）：
      //   ここで崩した組の兵が的を持ったまま、毎コマの背を向ける型（?k1224rf）より先に見張りに数えられた。崩す同じコマで的を外して背を向けさせる（?k1226yr=0 で前）
      for (const g of C.groups) if (!gone(g) && /^(矢野正倫|飯田家貞)の守兵$/.test(g.name || '')) {
        g.noRout = false; g.routed = true; g.order = 'flee';
        if (!K09_YR_OFF) { g.focus = null; g.onArrive = null; for (const u of g.units) if (u.alive && !u.isPlayer && !u.lastStand) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; if (!u.moraleFleeDir) u.moraleFleeDir = g.fleeDir || { x: -1, z: 0 }; } }
      }
    }
    // 殿が袖の外に残ると、本人との接触を待つ保護と横撃の退却が互いを待ち続ける。
    // 西口を実際に三十秒押さえ、殿の段を百五十秒戦っても残る隊は横撃で退く。
    // 後方待機・柵越し・倒れている時間では進めない。
    if (s.kind === 'fight' && rt.flags.step === 4 && el >= 300) for (const g of C.groups) if (!gone(g) && !g.routed) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; }   // 五分たっても残る殿は城へ退く
    if (s.kind === 'fight' && rt.flags.step === 4) {
      const pushing = fighting && Math.abs(player.pos.z) <= WADE &&
        Math.hypot(player.pos.x - C.at.x, player.pos.z - C.at.z) < 14 &&
        !rt.army.wallBetween(player.pos, player.team, C.at, false);
      C.rearPushT = pushing ? (C.rearPushT || 0) + dt : 0;
      // 上杉の横撃で殿は退くが、本人が後方にいるだけでは交戦を済みにしない。
      // 退却後も西の堤へ着けば、上の到着判定で任務を果たせる。
      if (el >= 150 && !C.uesugiDone) {
        C.uesugiDone = true;
        for (const g of C.groups) if (!gone(g)) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; }
        rt.say('水原親憲', '上杉の鉄砲が殿を崩したぞ！　木村・後藤は城へ退く！', 3.6);
      }
      if (el >= 150 && C.rearPushT >= 30) {
        C.engaged = true;
        for (const g of C.groups) if (!gone(g)) {
          g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee';
        }
      }
    }
    // 少人数になった時に共通処理が noRout を外すため、横撃前の本隊と未交戦・出た直後の殿は保護を戻す。
    // 11/18 08:25 クラウド今福の持ち主（POSLOG：本人が殿に当たって数秒で、段の始めから三十秒の守りが切れ、殿の三十八人がいっせいに逃げた＝④の討ち取り0〜2）：
    //   殿は本人に当たってから二十秒は崩れない（その後は上杉の横撃の気挫けで一分足らずで退く）
    const engT = rt.flags.dp?.cur?.k09EngT ?? C.k09EngT;
    // 11/18 08:55 クラウド今福の持ち主（POSLOG 0848：本人と当たって六秒で木村の殿の気が94→0に崩れ、④の本人の討ち取り0〜1）：
    //   本人が④で四人討つまでは、当たった後も九十秒までは殿を踏みとどまらせる（上杉の打ち切り・五分の退き・押し返しの退きはそのまま）
    const mine4 = (rt.stats?.kills || 0) - (rt.flags.kills4 ?? 0);
    const protect = (s.kind === 'hold' && el < 100) || (s.kind === 'fight' && rt.flags.step === 4 && !C.uesugiDone &&
      (el < 30 || !C.engaged || (mine4 < 4 && el < 90 && (rt.flags.press || 0) < 70) || (engT != null && rt.t - engT < 20)));
    if (protect) for (const g of C.groups) if (!gone(g) && /^(木村重成|後藤又兵衛)の(隊|二の手|殿)$/.test(g.name || '')) g.noRout = true;
    // ③の寄せが尽きて百秒過ぎても、堤の脇の湿地に取り残された弓・鉄砲が一人二人立ち尽くし、段が終わらず刻限まで詰んだ（二巡の bot）。
    //   刻を大きく過ぎたら、残る寄せ手は城へ退かせる（重成・又兵衛の隊も退く。討たれはしない）
    if (s.kind === 'hold' && el >= 100 && !C.waves?.length) for (const g of C.groups) {
      // 出現途中の隊は待つ。残り二人以下の隊は共通の段と同じく崩れたものとして退かせる。
      if (!g || g.routed || g._dpFill) continue;
      if (el >= 200 || g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing || u.woundOut || u.downed || u.dying)) {
        g.noRout = false; g.routed = true; g.order = 'flee';
      }
    }
    // 持ち場に戻らず反撃だけが終わった場合も、守った時間を満たしてから済みにする。
    // 退却の下知を出したコマでも完了を判じる。守備を果たした後、押し合いで
    // 西口の縁へ動いただけで持ち場への帰還を永遠に待たせない。
    // 本人が持ち場で守った時間を満たす。離れていた場合は印を頼りに戻れる。
    const held = s.kind === 'hold' && fighting && C.inT >= 45 && el >= 100 && !C.waves?.length &&
      !C.groups.some((g) => g && !g.routed && (g._dpFill || g.count > 0));
    // 砦の攻めで長く木戸を破り、守将を追って場を離れた後は、
    // 経過時間の半分という共通判定だけが増え続けて段が閉じないことがある。
    // 砦の場で四十五秒を費やし、木戸と守将の条件を果たした時に限る。
    if (done && s.kind === 'fight' && rt.flags.step === 2 && fighting && (C.nearT || 0) >= 45)
      C.nearT = Math.max(C.nearT, el * 0.5);
    // 殿を追って持ち場の外へ出た後も、実際に交戦して押し返したなら共通の参加判定を満たす。
    // 後方で待っただけの場合は交戦・押し返しの条件を満たさない。
    if (done && s.kind === 'fight' && rt.flags.step === 4 && fighting && C.engaged && el >= 30 &&
      !C.groups.some((g) => !gone(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing &&
        !u.dying && !u.woundOut && !u.rearWound && !u.downed)))
      C.nearT = Math.max(C.nearT || 0, el * 0.5);
    return (done || held) && (s.kind !== 'hold' || held) &&
      // 一度交戦していても、本人が倒れた後に味方だけで殿を崩して勝ちにはしない。
      // 共通は残り二人でも済みとするが、交戦済みでも踏みとどまる殿を残して締めない。
      // 残兵を探して全滅させる必要はなく、横撃による退却の下知でも済む。
      (s.kind !== 'fight' || rt.flags.step !== 4 || (el >= 30 && C.engaged && fighting &&
        !C.groups.some((g) => !gone(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing &&
          !u.dying && !u.woundOut && !u.rearWound && !u.downed))));
  };
  return s;
}
// 竹の矢来の木戸（史料：堤の先々に竹の矢来の柵が四つ）。冬の枯れた竹を斜めに交え、上下の貫で留め、両端は丸太の柱。
// 形は世界の座標のまま一つに束ね、組の位置は原点のまま（引き倒す時に army_fx の structTilt が傾けられる）
let YARAI = null;
function yaraiGate(W, x, z0, z1, h) {
  if (!YARAI) YARAI = { pole: new THREE.CylinderGeometry(0.045, 0.055, 1, 6), post: new THREE.CylinderGeometry(0.11, 0.14, 1, 7),
    bam: new THREE.MeshLambertMaterial({ color: 0x8a7a54 }), wood: new THREE.MeshLambertMaterial({ color: 0x4e4134 }) };
  const y0 = W.heightAt(x, (z0 + z1) / 2) - 0.25, bam = [], wood = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3();
  const stick = (out, geo, ax, ay, az, bx, by, bz) => {
    V.set(bx - ax, by - ay, bz - az); const L = V.length(); V.divideScalar(L);
    Q.setFromUnitVectors(UP, V); P.set((ax + bx) / 2, (ay + by) / 2 + y0, (az + bz) / 2); S.set(1, L, 1);
    out.push(geo.clone().applyMatrix4(M.compose(P, Q, S)));
  };
  const n = Math.round((z1 - z0) / 0.55);
  for (let i = 0; i <= n; i++) {
    const z = z0 + 0.1 + i * ((z1 - z0 - 0.2) / n), j = Math.sin(i * 12.9898 + x) * 0.06;
    if (z + 0.8 <= z1) stick(bam, YARAI.pole, x - 0.05, 0, z, x - 0.05 + j, h + j, z + 0.8);
    if (z - 0.8 >= z0) stick(bam, YARAI.pole, x + 0.05, 0, z, x + 0.05 - j, h - j * 0.5, z - 0.8);
  }
  for (const y of [0.55, h - 0.35]) stick(bam, YARAI.pole, x + 0.13, y, z0 - 0.1, x + 0.13, y + 0.04, z1 + 0.1);
  for (const z of [z0, z1]) stick(wood, YARAI.post, x, -0.2, z, x, h + 0.35, z);
  const g = new THREE.Group();
  for (const [parts, mat] of [[bam, YARAI.bam], [wood, YARAI.wood]]) {
    const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    for (const q of parts) q.dispose();
  }
  return g;
}
// 堤：中央の細い高まり。両側は低い湿地
// 12/05 13:55 クラウド今福の持ち主：③④の木村・後藤の鉄砲の揃え撃ち（update から呼ぶ・訳はそこに）
function kimuraVolley(rt, F, dt) {
  const P = rt.player?.u;
  if ((F._kvT = (F._kvT ?? 6) - dt) > 0) return;
  F._kvT = 6 + Math.random() * 3;
  const fresh = () => (P.lastHitT ?? 99) < 5;
  if (!P?.alive || P.hp < P.maxHp * 0.75 || fresh()) return;
  const ready = [];
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g.order === 'retreat' || g.order === 'flee' || !/^(木村重成|後藤又兵衛)/.test(g.name || '') || /舟/.test(g.name)) continue;
    for (const u of g.units) {
      if (!u.alive || u.type !== 'gun' || u.reload || u.fleeing || u.downed || u.mounted || u.sidearm || u.perch) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d > 18 && d < 70 && Math.abs(u.pos.y - P.pos.y) < 6 && !rt.army.wallBetween(u.pos, 1, P.pos)) ready.push([d + Math.random() * 12, u]);
    }
  }
  ready.sort((a, c) => a[0] - c[0]);
  ready.slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.25, () => {
    if (!u.alive || u.fleeing || u.group?.routed || u.group?.order === 'retreat' || u.group?.order === 'flee' || !P.alive || P.hp < P.maxHp * 0.75 || (k > 0 && fresh())) return;
    const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
    const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
    u.gunAmmo = Math.max(u.gunAmmo ?? 20, 1);
    u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
    if (u.mesh) u.mesh.rotation.y = u.heading;
    if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
  }));
}

function height(x, z) {
  const ux = x / WD;   // K834 広い戦場：堤に沿う東西だけ広げる（地形の起伏は前の座標で測って引き伸ばす）
  let h = (demSample(DEM, ux * 4, z * 4) - D0) * 0.5;
  h += 0.12 * Math.sin(ux * 0.03 - z * 0.07);
  const d = Math.abs(z);
  const bank = clamp01((BANK + 5 - d) / 7);
  h += 1.3 * bank;
  h -= 0.7 * clamp01((d - 14) / 14);
  // 堀切三か所（史料：四重の矢来と堀切三つ）。外の三つの柵の手前（東）で堤を湿地の高さまで断ち切る。幅六ほど、法は緩く（歩いて降りて登る。足は遅くなる）
  for (const c of CUTS) { const dx = Math.abs(x - c); if (dx < 3.2) h -= (0.8 * bank + 0.15) * (0.5 + 0.5 * Math.cos(Math.PI * dx / 3.2)); }
  // 仮橋の下の掘り割り（幅九ほど）。橋の板の下の細い筋だけは堤の高さのまま残し、その上を歩いて渡る
  { const dx = Math.abs(x - KARIBASHI); if (dx < 4.5) h -= (1.3 * bank + 0.35) * (0.5 + 0.5 * Math.cos(Math.PI * dx / 4.5)) * (1 - clamp01((2 - d) / 0.6)); }
  return h;
}

import DEPTH_K09 from './k09/depth.js';   // 軍勢の厚み・陣立ての表（army_depth）
const k09_imafuku = {
  depth: DEPTH_K09,
  heroAssist: true,   // 11/18 クラウド11：本人が命の四分の一を削った兵は、味方の縦隊がとどめを刺しても本人の手柄（battle.js onKill）
  // 幅十八の共通の新手は川際へ折り畳まれて重なり、段の寄せの枠と進路も塞いだ。
  // 今福は下の先手・二の備・後備と、木村・後藤の反撃で陣立てを作る。
  ownReserve: true,
  noReserve: true,
  // 12/12 15:50 UTC クラウド今福の持ち主（act 1539-3 ★★「421秒 佐竹の後備 13人〔軽い兵7〕が (-128,0) で一点に重なる・号令 attack」・台帳 9970 も同じ型）：
  //   攻める味方の遠い軽い兵の重なりを解く共通の印（河田・樫井・八尾と同じ。?k1212k09fs=0 で前）
  farSeparateIdleAttackAllies: !(typeof location !== 'undefined' && /[?&]k1212k09fs=0\b/.test(location.search)),
  // 12/12 16:00 UTC 同じ持ち主（台帳 10070 ★★「245秒 味方の遠くの備 五人〔軽い兵・号令 move〕が (283,0) で一点に重なる」）：号令 move の遠い兵も重なりを解く（?k1212k09fi=0 で前）
  farSeparateIdle: !(typeof location !== 'undefined' && /[?&]k1212k09fi=0\b/.test(location.search)),
  // 12/12 15:40 UTC クラウド今福の持ち主（重さ・_f19_hikkakari 描かず 0〜752秒：50ms 越え3のうち二つが 336秒の③の反撃で
  //   「木村重成の隊」の木村重成をその場で 34ms かけて作るコマ）→支度の間に同じ姿で作り置き、出る時は置き場から取る（戸次川・姉川と同じ手。見た目・強さ・番号は同じ。?apx nof41res で前）
  reserve: [{ team: 1, faction: 'toyotomi', type: 'busho', same: true, o: { name: '木村重成', horse: true, invuln: true, mustLive: true } }],   // 配列で書く（bushou_roster.js が def.reserve を配列として読む）
  noReinforcements: true,
  noFrontFill: true,
  lethal: true,   // 命懸けの戦場（lethal.js）：流れ弾・突然の負傷と討死・制圧・恐怖・孤立
  // 身の回りの合戦の跡（timeslip_field.js）。今福：冬の堤と湿地。枯れ葦・ぬかるみ・水たまり、堤の上の倒れた槍
  timeslip: {
    wet: 0.55, dust: 0.1, trample: 0.3, debris: 1.2, arrows: 1, reeds: 0.5, maxSlope: 0.22,
    grass: 0xa49c66, grassTints: [0xffffff, 0xeadcb0, 0xc8c898], grassH: 1.2, grassLift: 0.2, grassShape: 'blade', tallGrass: 1,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: WESTWARD },
  // 12/05 14:25 クラウド今福の持ち主（描いて act bot の「開戦」の一枚：本人が暗い堤に一人で立ち、前にも周りにも味方が見えない）：
  //   11/20 の道は西→東（x78→144）で、本人を梅津・渋江・戸村の三つの組（x84・108・132）より西の先頭に置き、行進の列は敵と逆の東へ歩いていた
  //   （注の「東へ下げ、西へ歩いて入る」と逆）。道を東→西に直し、本陣の陣幕（x185〜199）の前から入る。三つの組は本人の前（11/18 の決め）。
  //   列は道の終わりで堤の上（四歩横）に寄せる（既定の八歩は堤の外の湿地）
  // 12/28 クラウド 今福の持ち主（文句表 今福4「始まりで前を歩く列の幟が白地に三つの葵」）：共通の行軍の列（march_open.js）は色を渡さないと隊の家（徳川）の葵の幟と白銀の胴になる。
  //   列の中身は同じ数（侍2・足軽16＝共通の既定）のまま、佐竹の扇に月と黒漆に（隊旗も下の update で佐竹に）。?mk1228mr=0 で前
  marchIn: { road: [[SPAWN.x + 14 * WD, 0], [SPAWN.x + 4 * WD, 0], [SPAWN.x, 0]], facing: -1.5708, behind: 4,
    ...(/[?&]mk1228mr=0\b/.test(globalThis.location?.search || '') ? {} : { column: [{ type: 'samurai', n: 2, o: SATAKE }, { type: 'ashigaru', n: 16, o: SATAKE }] }) },
  // 始まりの札の二三行（五の4）。無いと共通の「組の旗と一緒に進もう。」が出ていた
  // 始まりの札の味方対敵は数で（五4。史実：佐竹勢千五百ほど・砦の守兵六百ほど）
  introSides: { a: '佐竹　千五百', b: '豊臣　六百' },   // 「豊臣方　六百」だと札の幅で「六／百」と折り返していた
  introText: () => '夜明け前の今福。鯰江川と大和川にはさまれた一筋の堤を、梅津憲忠の隊と西へ寄せる。豊臣方の四重の柵を破り、砦を奪え。',
  cutFloor: 0.5,
  // 11/29 07:00 UTC クラウド今福の持ち主（K582・act bot 0645/0648/0655 の任務の流れ）：②で矢野正倫を討つと共通の namedKill が「…矢野正倫と飯田家貞を討て」の札を
  //   その場で〔済〕にし、飯田と残りの守兵を討つ 16〜60 秒の間、札は済のまま次の案内が無かった（149→190・195→255・170→186）。札の済みは段の終わり（b_depth の end）に任せる
  namedKillCompletesObjectives: false,
  meleeGrace: { rate: 1, burst: 1, interval: 3 },   // 刃を受けた後の3秒は次の刃を通さない（bot が堤の上で続けての太刀で倒れた）
  playerGunGap: 1.5,   // 11/28 21:58 act bot（2158）：続きの段の田の鉄砲組六人が囲んで一歩の間から三秒に三発（25ずつ）浴びせ、満の命が六秒で尽きて〔失〕。刃の meleeGrace と同じく、弾を受けた直後の一秒半の次の弾はかすり（数・狙い・強さは変えない。根来と同じ）
  wakeOK: (rt) => (rt.flags.step || 0) >= 2,   // 近づいた軽い兵は本物に替える（AA）。堤を進む間は静かに
  // 11/21 クラウド今福の持ち主（K564・K582）：布陣の表の川向こうの塊（大和川の南の上杉・鯰江川の北の今福村）が共通の起こし（fujin_wake）で
  //   起きて川を渡り、堤の上 (-88,40)・(-58,-43) で七人が一点に重なって止まった（act bot 0544・0552）。史実で上杉は川を渡らず中州から撃つだけ。
  //   川向こう（|z| 30 より外）の塊は起こさず持ち場で待たせる（生きた兵も減る＝段②の 1コマの山 32ms を下げる）
  fujinWakeHold: (rt, g) => Math.abs(g?._fjR?.z ?? 0) > 30,
  // 12/12 04:50 UTC クラウド今福の持ち主（act 0418・0426 の二本とも：味方の『遠くの備』五人が鯰江川の向こう (207,44) に画面の外から立てられ、
  //   堤の上の持ち場へ渡れずに34秒から773秒まで一点に重なって止まった・bot の★★）→ 画面の外から立てる所は堤と湿地の縁の内（|z|≦WADE）だけ
  // 12/12 18:25 UTC クラウド今福の持ち主（act --mobile 1758・1817 の★★「遠くの備 5人 号令 move・行き先無が (283,0) で一点に重なる」・POSLOG_X：
  //   遠くの備#237 が持ち場 (209,0) へ速2.2 で歩くのに (301,0) から三百秒動かない）＝画面の外の立て場が本陣の陣幕（x 300〜314）の際や東の幟の列（x 253・275）の脇に選ばれ、
  //   陣幕と幟に塞がれて堤を西へ出られなかった → 立て場は本陣の幟（x 172×WD）より西だけ（持ち場 (209,0) 辺りへは今まで通り歩く。数・持ち場は同じ。?k1218sp=0 で前）
  depthRealSpotOk: (p) => Math.abs(p.z) <= WADE && (K09_SPOT_OFF || p.x < 168 * WD),
  minutes: 14,
  // 12/12 21 UTC クラウド今福の持ち主（重さ・全アカウントの最優先）：砦の二つの物見櫓 (-117,±9) の中を、本人が③で寄った 222〜280 秒に一棟ずつ組み、
  //   一コマ 59〜80ms 止まっていた（sub_prof の内訳で nakaTick→buildInside）。読み込みの間に組む（naka.js nakaPrepare・?nonakapre で前）
  nakaPreNames: ['物見櫓'],
  noReachedRing: true,   // 11/18 クラウド（iMac の検品 k09_imafuku_6koma）：③の持ち場で本人の輪と行き先の輪が二重に見えた（hud_ground.js）
  // 12/20 bot の「着いても何も起きない」の調べ：着いた時と六秒後の、次の木戸と本人の間・呼んだか・縄の引き具合
  arriveNote(b) {
    const F = b.flags, g = F?.k09NextGate, u = b.player?.u;
    // 12/24 クラウド今福の持ち主：④の印「砦の西の堤」の照らし（下知・殿の数と一番近い殿・隠しで移されたか）
    if (u && F?.step === 4 && F.dp?.cur?.s.kind === 'fight') {
      const C = F.dp.cur; let n = 0, near = 1e9, hid = 0;
      for (const q of b.army.groups) if (q.team === 1 && /^(木村重成|後藤又兵衛)の殿$/.test(q.name || '')) {
        if (q._hideWalk || q._hideD) hid++;
        for (const e of q.units) if (e.alive && !e.fleeing) { n++; near = Math.min(near, Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z)); }
      }
      return `④ 下知${C.arrSaid ? 1 : 0} 殿${n} 近${Math.round(near)}m 隠${hid} 本人(${Math.round(u.pos.x)},${Math.round(u.pos.z)})`;
    }
    if (!g || !u) return '';
    return `木戸x${Math.round(g.seg[0])} 本人(${Math.round(u.pos.x)},${Math.round(u.pos.z)}) 呼${g.k09Said ? 1 : 0} 引${(g.pullT || 0).toFixed(1)}`;
  },
  quietArmyCalls: true,   // 11/18 クラウド K358（写真）：②の木戸の前で「味方が追撃に移った」が上に出たまま（鴫野と同じ）
  // 堤の上の徒の寄せ（史料「通れるのは堤だけ」）。本人だけ馬で駆け抜け、組を二十も後ろに置いて砦へ一人で入っていた（一5）。名のある将は馬上のまま（busho の horse）
  noHorse: true,
  nameRangeSamurai: true,   // 12/28 K1749：侍の兵種で立つ黒沢・大塚も、将と同じ距離で名を出す（箕作と同じ）
  // 段の共通操作より先に、下の木戸の口へ寄せる操作を通す。省くと袖の柵で止まり続ける。
  botBrainDepth: true,
  // ③で矢玉を避け続けて持ち場を離れると、守備の刻が足りないまま刻限になる。
  // 範囲外では避け足で帰還を遮らず、範囲内でも堤と守備の円から出ない側を選ぶ。
  botCoverBlocked: (rt, from, to) => {
    const C = rt.flags.dp?.cur;
    // 11/18 01:20 クラウド今福の持ち主（POSLOG）：②の百秒あまり、act bot が櫓の鉄砲を避けて堤の南の外（−52〜−59, z−12）の陰に隠れたまま、木戸の守兵と当たらなかった。②は堤の上の陰だけを選ぶ
    if (rt.flags.step === 2 && C?.s.kind === 'fight' && Math.abs(to.z) >= BANK) return true;
    // 11/18 クラウド11（POSLOG）：②で木戸から出た番手・守兵が五歩内にいても、櫓の鉄砲を避ける足ばかりで突かず、討ち取り0のまま百二十秒（act 三回とも）。刃の届く敵がいれば避けずに斬り合う
    if ((rt.flags.step === 2 && C?.s.kind === 'fight' || rt.flags.step === 3 && C?.s.kind === 'hold') && rt.army.nearestEnemy(rt.player.u, 5, (o) => !o.fleeing && !o.woundOut && !o.isStruct && !o.perch && o.type !== 'gun' && o.type !== 'bow')) return true;
    return C?.s.kind === 'hold' && (!inKeep(from.x, from.z) || Math.hypot(from.x - C.at.x, from.z - C.at.z) >= C.botRadius ||
      !inKeep(to.x, to.z) || Math.abs(to.z) >= BANK || Math.hypot(to.x - C.at.x, to.z - C.at.z) >= C.botRadius);
  },
  // 近接の退避も持ち場を離れない。後方の味方へ退き続けると、守備の刻が足りず③で刻限になる。
  // すでに外へ押された時は、堤と持ち場へ近づく足を許して戻れるようにする。
  botRetreatStepAllowed: (rt, to) => {
    const C = rt.flags.dp?.cur;
    if (C?.s.kind !== 'hold') return true;
    const from = rt.player.u.pos;
    return (Math.abs(to.z) < BANK || Math.abs(to.z) < Math.abs(from.z)) &&
      (inKeep(to.x, to.z) && Math.hypot(to.x - C.at.x, to.z - C.at.z) < C.botRadius ||
        Math.hypot(to.x - C.at.x, to.z - C.at.z) < Math.hypot(from.x - C.at.x, from.z - C.at.z));
  },
  noCouriers: true,   // 乗り手の無い伝令の馬が堤と川べりを走っていた（BL7）
  noYaguraTask: true,      // 砦の櫓を脇の目標「物見櫓の中へ入り、守りを追い出せ」にしない（右上は①〜④だけ。三3・十1）
  dpNoMark: true,         // 行き先を敵部隊の中心へ替えず、堤の上の一か所に保つ。
  goalSignNoLabel: true,   // ▼の上に「印へ進め」などの字を出さない（三の1・五の1）
  goalSignOnly: true,      // 通し確認の宙の青い小旗を重ねず、行き先は既存の▼と距離一つにする。
  stageGoalsOnly: true,    // 右上は四つの段だけ（「敵を何人討つ」で埋めない。三の1・AW3）
  goalsAllRows: true,      // 共通の既定は今の一件だけ。①〜④を最初から並べ、済みに印を付ける。
  goalsVisibleRows: 4,     // 現在の進行札が読む件数。四段とも初めから描く。
  forceBarAlways: true,   // 人数を渡すだけでは共通の棒が隠れる。佐竹・豊臣の残りを戦の間ずっと示す。
  keepBattleSigns: true,  // 行き先の案内中も、人数の棒・武将名・四つの目標を隠さない。
  enemyTriangleSigns: true, // 見える敵の頭上に共通の赤い▼を出す。
  enemyTriangleAll: true,   // 密集した敵や行き先の近くの敵も、所属の▼を間引かない。
  // 11/18 20:10 クラウド今福の持ち主 ⑥（150秒 柵の木戸 874×402）：柵越しの守兵の頭上に赤い▼が九つ並び、兵より印が目立った（根白坂・岩石城と同じ）。
  //   本人を狙う敵と、本人の二十五m 内で近い順の六人だけに▼（一コマに一度だけ選ぶ）
  enemySignVisible: (rt, u) => {
    const me = rt.player?.u; if (!me) return true; const p = me.pos;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      // 12/01 K738 stall_kick 係 Mac（今福 alloc_prof の上位 enemySignVisible・上田 075d016354 と同じ手）：距離と兵を別の置き場に・番号読み・splice せず選んだ物を Infinity に（同じ順・同じ六人）
      const cd = rt._triD || (rt._triD = []), cu = rt._triU || (rt._triU = []); let n = 0;
      for (let i = 0, U = rt.army.units; i < U.length; i++) { const v = U[i]; if (!v.alive || v.team === me.team || v.isStruct) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 625) { cd[n] = d; cu[n] = v; n++; } }
      for (let k = 0; k < 6 && k < n; k++) { let bi = 0, bd = Infinity; for (let j = 0; j < n; j++) if (cd[j] < bd) { bd = cd[j]; bi = j; } near.add(cu[bi]); cd[bi] = Infinity; }
      cu.length = n;
    }
    return u.target === me || u.atk?.target === me || rt._triNear.has(u);
  },
  nameTagLimit: 12,        // 既存の名札の枠内で、見える将の名を二、三人だけに絞らない。
  nameRange: 120,          // 共通の四十メートル制限で、堤の先の木村・後藤や後方の家老の名が消えないようにする。
  gateGuide: false,        // 竹の矢来の木戸は、前に立てば組の者と縄で引き倒す（update）。「木戸を打て（長押し）」の操作の字と「門が開いた」は出さない（五の1）
  noSiegeFeel: true,      // 木戸も共通の城門判定に含まれる。低湿地の矢来へ落石・破城槌を出さず、専用の縄と本物の射手だけを使う。
  hidePlayerSign: true,    // 足元の白い輪（写真に無い作り物の印）を出さない（八の1）
  hideDefenseArea: true,  // 11/18 クラウド ⑥ 150秒の写真：本人の足元から敵の赤い輪へ向く生成りの大きな楕円と矢印（守りの持ち場）が二重に重なった→出さない（設楽原と同じ）。本人の足元の淡い金の輪は K208（kaito「自分の姿が見づらい」）なので残す
  goalSignBare: true,      // 真上の▼に「この人について行く」の字を添えない（五の1）
  nearFlagWholeOcclusion: true, // 狭い堤で視点を覆う幟は、網目にせず描く間だけ全体を避ける。
  fadeCloseStandards: true, // 11/19 クラウド ⑥ 330秒の写真：カメラから五歩の味方の隊旗（高さ2.6の板）が左上を塞いだ→近い味方の隊旗は布と竿を隠す（杭瀬川・田野と同じ）。
  // 右上は戦の間ずっと今の段の一行（三の3）。梅津の後ろに付いた時に「梅津憲忠について行く」へ替えない
  missionHeading: (rt) => { const s = stageNow(rt); return s ? '①②③④'[s.i] + s.line : ''; },
  foeHit: 0.9,   // 物かげの無い一本の堤で、見えない矢玉に三度に二度討たれていた（十二3）
  // 11/6 十五回目（専門家の目・三1・五1）：段の合間の共通の「次の下知を待て」（合図を待つ言い方）、一本の堤に無い「横槍」の声（五秒おきに二度）、
  // 渋江の討死の札に重なる共通の「味方の大将が討たれた」と、目の前の討死を六秒後に言い直す使番の声を出さない
  speechAllowed: (rt, who, text) => !/次の下知を待て|横槍が入った|^横槍じゃ|^味方の大将が討たれた$|^渋江政光が討たれた$/.test(String(text || '')) &&
    !(who === '使番' && /渋江政光、討死/.test(String(text || ''))),
  // 砦の中の乱戦に「一騎打ち」の見出しだけが名も無く出ていた（今福に一騎打ちの話は無い）。名の無い「敵の隊が崩れた」も出さない（五1）
  // 渋江の討死の後の名の無い「味方の隊が崩れた」も出さない（渋江の札が「佐竹の先手が崩れる」と告げている）
  // 12/05 09:05 クラウド今福の持ち主（写真⑥ 渋江の討死の一秒後：近くに寄った後藤又兵衛の頭上の名が、画面の真ん中の「渋江政光、討死」の札の真上に重なった）：
  //   渋江の札が出ている四秒半の間は、渋江の亡骸の札のほかの武将の頭上の名を出さない
  hideNameTag: (u, rt) => rt.flags.shibueBannerT != null && rt.t - rt.flags.shibueBannerT < 4.5 && u.name !== '渋江政光',
  bannerAllowed: (rt, t) => t !== '一騎打ち' && t !== '敵の隊が崩れた' && t !== '味方の隊が崩れた' && t !== '味方の大将が討たれた',
  // 一本の堤の上で、戸村の組（本人の二十歩ほど後ろ）の様子を使番が走って「後方にて攻めかかっておる」と告げていた（目で見える。五1）
  allyReports: false,
  noFlankCry: true,   // 一本の堤で共通の「横槍じゃ！」が④に出ていた（上杉は槍でなく中州の鉄砲）
  world: {
    winter: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：太陽暦の十二月〜一月。冬枯れの草と木
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1614126,
    namedKacchu: KACCHU_K09,   // 梅津憲忠の現存の具足（佐竹史料館）
    // 史実：佐竹の寄せは卯の刻（夜明け前）。東の空だけ白む暗さで始め、堤に着く頃に夜が明ける（setTime('morning')）
    time: 'night',
    // 写真の空は時刻名が変わった直後に昼へ差し替わる。空も九十秒の夜明けの光に合わせる。
    proceduralSky: true,
    // 夜明け前の暗さ（旗と兵が昼のように照らされていた。二3）：空も霧も沈め、東の地平の白みだけ残す
    // 空からの返りの光を青白くしない（黒漆の具足が夜明け前に白銀と水色に光り、腿が白く浮いていた。九6・十5）
    nightLight: { sky: 0x2a3140, fog: 0x30384a, top: 0x0e1422, sun: 0x8a7e80, sunPos: [60, 6, 95], glow: 0xb08068, glowK: 0.3, hemiSky: 0x4a4640 },
    nightLift: 1.5,
    // 11/6 fixc0806：月と空の散る光も下限近くに（篝火と東の白みで形を読ませる）
    nightFill: 0.3, nightMoonMin: 0.35,
    // 兵の面の夜の補光（月明かりの青白い足し）を掛けない：黒漆の具足が白銀と水色に光り、腿が白く見えていた（写真で確かめた。四3・十5）
    unitNightScale: 0,
    mist: true,
    // 12/19 21:10 UTC クラウド今福の持ち主（17:50 の残り［未］①「味方の名の無い三人の組（_swapIn）が大和川の北 z45 で行き先のまま開戦70秒から終わりまで動かない」）：
    //   堤に中心がある幅の広い味方の軍勢から、川向こう（|z| が縁+3 より外）の軽い兵まで本物に替わり、渡れずに立っていた。味方は縁の内の兵だけ替える（?k1219wk=0 で前）
    ...(typeof location !== 'undefined' && /[?&]k1219wk=0\b/.test(location.search) ? {} : { wakeOk: (x, z, team) => team !== 0 || Math.abs(z) <= WADE + 3 }),
    groundHalf: Math.round(260 * WD), moveLim: Math.round(240 * WD),   // 佐竹の本陣（x 194）を動ける所の内に（176 の外で本陣の兵が 176 へ飛んだ。二巡）
    farReliefScale: 0.15,   // 大坂の北東は河内の低湿地。地図の外も丘にせず、低く平らにつなぐ
    // 遠くの山並みも低く霞ませる（四方に高い山がそびえていた。生駒は東の遠くに低く見えるだけ。四5）
    // 西（大坂の町・海の方）にも山の背が見えていた。河内の低地は地平まで平ら（八1）
    mountainScale: 0.1, mountainHaze: 0.9,
    height,
    // 11/14 クラウド：bankWay（堤の口を通す道）を兵の歩みに入れた後、act bot が二回とも柵の前 (-33,-11) で立ち、敵も寄らず討ち取り 0 のまま
    //   刻限で失敗した（押した数 2〜4）。外すと 443 秒で達成。直すまで兵の歩みには使わない（関数は残す）
    // moveWay: bankWay, fleeWay: bankWay,
    // 河内の沖積の低地。堤の法と川べりに人より大きな白い半球の岩が出ていた（始まりの札の後ろ。八1）→ 泥に埋まる小さな礫だけ
    alluvialRocks: true,
    muddy: 0.5,
    waterSlow: true,
    // 大和川（幅二百m）と鯰江川は徒では渡れない。深みには入れず、柵を川へ回り込んで抜けられない（一8・史料「通れるのは堤だけ」）
    riverCross: true,
    // 脛より深い水には入れない（前は胸まで入れ、砦の後は本人も組の足軽も川に浸かって立っていた。一8・十一2）
    // 11/6 描いて遊んで：脛まで（0.3）でも、砦の北の縁で本人と組が川面の上に立って見えた（砦の段 125 秒。一8）→ 足の甲まで
    wadeDepth: 0.12,
    // 水の板の直線が草地へ露出しないよう、浅い岸は泥の凹凸になじませる（通し確認の指摘）。
    streams: [{ pts: SOUTH, w: 22, depth: 3.4, buryBanks: true, softBanks: true }, { pts: NORTH, w: 22, depth: 3.4, buryBanks: true, softBanks: true }],
    paths: [[[240 * WD, 0], [150 * WD, 0], [60 * WD, 0], [-40 * WD, 0], [-70 * WD, 0]]],
    tint(x, z, h, c) {
      // 冬の枯れ葦の湿地。堤の上は土の色
      const d = Math.abs(z);
      if (d < BANK + 2) c.setRGB(c.r * 0.55 + 0.2, c.g * 0.5 + 0.16, c.b * 0.4 + 0.08);
      else c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.2, c.b * 0.4 + 0.07);
    },
    clear: (x, z) => Math.abs(z) < 14 && x > -110 * WD && x < 200 * WD,
    trees: 70,
    rocks: 0,   // 河内の低湿地の泥に岩は無い（水際に白い半球の岩が並んでいた。八1）
    tufts: 3200,
    treeDensity: (x, z) => (Math.abs(z) > 60 ? 0.9 : 0.1),
    fleeOut: (x, z, team) => (team === 1 ? x < -170 * WD : x > 230 * WD),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const W = rt.world, F = rt.flags;
    // 共通の川石（径二 m 近い丸石）が堤のすぐ脇の水に白い半球で浮いて見えた（始まりの札の後ろ・砦の北の縁。八1）。河内の泥の川に大石は無い
    for (const st of W.def.streams || []) if (st.rockMesh) st.rockMesh.visible = false;
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    rt.army.heroAssistAll = true;   // 名無しの兵への本人の傷も数える（army_combat.js・def.heroAssist）
    // ---- 今福の砦：堤をふさぐ四重の柵（史実）・櫓・篝火。外の三重は木戸の弱い柵で、一つずつ破って進む ----
    F.outer = [];
    const yaraiStart = rt.army.structs.length;
    // 名は史料どおり「矢来」。共通の城攻めは「木戸」も拾うため、noSiegeFeel で落石・破城槌を除外する（八1・十3）。
    //   矢玉は櫓と柵の内の本物の鉄砲・弓が撃つ
    // 柵の線は外（東＝寄せ手の側）が表になる向きに引く。両端は川の深みまで杭を打ち込み、湿地を回り込めない
    yield 1; for (const dx of [22, 32, 42]) {
      yield 1; const x = FORT.x + dx;
      // 木戸の両脇（堤の上の幅いっぱい）は木戸と一緒に引き倒す袖の柵。外は川の縁まで
      yield 1; const wing = [...(yield* wallLineK(rt, [[x, -3], [x, -BANK - 1]], { team: 1, hp: 70, name: '外の矢来', segLen: 5 })), ...(yield* wallLineK(rt, [[x, BANK + 1], [x, 3]], { team: 1, hp: 70, name: '外の矢来', segLen: 5 }))];
      yield 1; yield* wallLineK(rt, [[x, -BANK - 1], [x, -WADE - 2]], { team: 1, hp: 70, name: '外の矢来', segLen: 5 });
      yield* wallLineK(rt, [[x, WADE + 2], [x, BANK + 1]], { team: 1, hp: 70, name: '外の矢来', segLen: 5 });
      const st = rt.army.addStruct({ seg: [x, 3, x, -3], nx: 1, nz: 0, hp: 90, maxHp: 90, team: 1, name: '外の矢来の木戸' });
      st.mesh = yaraiGate(W, x, -3, 3, 2.5); rt.scene.add(st.mesh); st.wing = wing; st._shattered = true;
      F.outer.push(st);
    }
    yield 1; const fortWing = [...(yield* wallLineK(rt, [[FORT.x + 12, -3.4], [FORT.x + 12, -BANK - 1]], { team: 1, hp: 1e9, name: '砦の矢来', segLen: 5 })), ...(yield* wallLineK(rt, [[FORT.x + 12, BANK + 1], [FORT.x + 12, 3.4]], { team: 1, hp: 1e9, name: '砦の矢来', segLen: 5 }))];
    yield* wallLineK(rt, [[FORT.x + 12, -BANK - 1], [FORT.x + 12, -WADE - 2]], { team: 1, hp: 1e9, name: '砦の矢来', segLen: 5 });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield* wallLineK(rt, [[FORT.x + 12, WADE + 2], [FORT.x + 12, BANK + 1]], { team: 1, hp: 1e9, name: '砦の矢来', segLen: 5 });
    yield 1; F.gate = rt.army.addStruct({ seg: [FORT.x + 12, 3.4, FORT.x + 12, -3.4], nx: 1, nz: 0, hp: 200, maxHp: 200, team: 1, name: '砦の木戸' });
    F.gateMesh = yaraiGate(W, FORT.x + 12, -3.4, 3.4, 3.1); rt.scene.add(F.gateMesh);
    F.gate.mesh = F.gateMesh; F.gate.wing = fortWing; F.gate._shattered = true;
    // 刀・火矢では破壊の知らせより先に割れの演出が走る。木戸だけでなく袖と外側の矢来も、置く時から木片を出さない。
    for (let i = yaraiStart; i < rt.army.structs.length; i++) {
      const st = rt.army.structs[i];
      st._shattered = true;
      // 通し確認：共通の約七十七度止めでは竹・丸太の先が宙に残る。今福の矢来は地面まで倒す。
      st.fallAngle = Math.PI / 2;
    }
    // 櫓は木戸の両脇の二つだけ（奥の櫓は堤の真ん中だと裏の柵の口の正面をふさいで木村・後藤の隊が砦の裏で詰まり（九2）、
    //   堤の縁へ寄せると砦の中で戦う本人のカメラを壁でふさいだ（十一2））
    const TOWERS = [[FORT.x + 8, 9], [FORT.x + 8, -9]];
    F.fortFlags = [];
    yield 1; for (const [x, z] of TOWERS) {
      // 櫓に付く幟も、砦を奪った時に下ろす。建物本体は残す。
      yield 1; const tower = yagura(W, x, z, { mon: 'toyotomi', rot: Math.PI / 2 });
      yield 1; tower.traverse((m) => {
        if (m.userData.flag && m.userData.kind === 'toyotomi') {
          m.userData.noMerge = true;
          F.fortFlags.push(m);
        }
      });
      rt.scene.add(tower);
    }   // team を渡さない：共通の櫓の守りと脇の目標を重ねない。守りは下の三人
    // 櫓の上の鉄砲と弓（二の3・二の7：砦へ近づくほど上から撃たれる）。櫓の床に立たせ、砦が落ちたら討たれる
    F.towerU = [];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const [x, z] of TOWERS) {
      yield 1; const g = rt.army.addGroup({ team: 1, faction: 'toyotomi', name: '櫓の守り', order: 'hold', anchor: { x, z }, facing: Math.PI / 2, morale: 100, noRout: true, aggro: 2 });
      g.dmgMult = 0.3;   // 櫓の矢玉も段の敵と同じ重さに（前は素の重さで、堤の上の本人が見えない所からの矢で倒れた。十二3）
      const y = W.heightAt(x, z) + lookoutDeckHeight() + 0.08;
      yield 1; yield* kMap((yield* rt.army.spawnK(g, ['gun', 'gun', 'bow'].map((type, i) => ({ type, n: 1, o: { ...KIMURA, x: x + 0.4, z: z + 0.6 - i * 0.6 } })))), (u, i) => {
        u.pos.set(x + 0.4, y, z + 0.6 - i * 0.6); u.perch = { x: u.pos.x, y, z: u.pos.z }; u.mesh.position.copy(u.pos); F.towerU.push(u);
      });
    }
    // 12/05 クラウド今福の持ち主（K168・写真 430秒）：砦の真ん中 (FORT.x, 0) の篝火に当たりが無く、本人も兵も鉄の籠の中を素通りし、
    //   本人が籠の脚の中に立って写った。真ん中の一つは堤の北の縁へ寄せ（木村・後藤が詰まる道の真ん中を空ける）、三つとも籠の太さの当たりを持たせる
    yield 1; for (const [x, z] of [[FORT.x + 16, 6], [FORT.x + 16, -6], [FORT.x - 2, -BANK + 1.6]]) { yield 1; try { yield 1; rt.scene.add(kagaribi(W, x, z)); solidCircle(x, z, 0.5); } catch (e) { console.warn(e); } }
    for (const [x, z] of [[FORT.x + 2, 8], [FORT.x + 2, -8], [FORT.x - 12, 5]]) {   // 奥の幟は③の持ち場の真ん中を外す
      yield 1; const m = nobori(W, x, z, 'toyotomi', 7); m.userData.noMerge = true; rt.scene.add(m); F.fortFlags.push(m);
    }
    // 砦の裏（城の側）の柵。堤の上の道だけ口を開け、木村・後藤の隊も守兵もそこを通る（柵を抜けて来ない。一8）
    // 口は堤の上の道の幅いっぱい（狭いと重成の寄せが柵の裏で詰まり、堤の押し合いにならなかった。九2）
    rt.scene.add(palisade(W, [REAR_FENCE_X, WADE + 2, REAR_FENCE_X, 5.5], { h: 2.6, solid: true }));
    rt.scene.add(palisade(W, [REAR_FENCE_X, -5.5, REAR_FENCE_X, -WADE - 2], { h: 2.6, solid: true }));
    // 仮橋（砦の西、片原町へ渡る板の橋）：横板・両の桁・掘り割りに立つ橋脚。手すりの無い急ごしらえ
    yield 1; { const bx = KARIBASHI, parts = [], put = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); parts.push(g); };
      const y = Math.max(W.heightAt(bx - 4.6, 0), W.heightAt(bx, 0), W.heightAt(bx + 4.6, 0)) + 0.05;
      for (let x = bx - 4.8; x <= bx + 4.8; x += 0.36) put(bridgeBoard(3.3, 0.1, 0.32, true), x, y + 0.02 * Math.sin(x * 7), 0, Math.PI / 2);
      for (const z of [-1.5, 1.5]) put(bridgeBoard(10, 0.22, 0.18, true), bx, y - 0.16, z);
      yield 1; for (const x of [bx - 2.2, bx + 2.2]) for (const z of [-1.5, 1.5]) put(bridgeBoard(0.2, 2.6, 0.2, true), x, y - 1.4, z);
      const m = new THREE.Mesh(mergeGeometries(parts), bridgeWoodMaterial()); for (const g of parts) g.dispose();
      m.castShadow = m.receiveShadow = true; rt.scene.add(m); }
    // ---- 佐竹の本陣（東の後方）：床几の義宣と旗本だけ ----
    // 本陣は堤の上（前は z -14 の湿地の縁で、床几の義宣と旗本が脛まで水に浸かっていた。一8）。陣幕は堤の幅に収まるよう小さく
    yield 1; const hq = yield* campK(rt, { x: 192 * WD, z: -4, w: 14, d: 10, facing: WESTWARD, team: 0, faction: 'tokugawa', mon: 'satake', armor: 0x24221f,
      guard: 25, guardFlag: 'satake', reserve: 0, runTo: { x: 160 * WD, z: 0 } });
    // 総大将は本陣の床几に座り、旗本に囲まれて前に出ない。camp の大将は名のある将として馬に乗り、馬の上で床几に座る形になって
    //   堤の東の宙に浮いて見えた（描いて遊んで、③の間に振り返るたび。一2・九6）→ 徒の義宣を陣幕の内に据える
    // 旗本は camp の二十五人が守る。床几だけの組へ供回りを自動追加すると、陣幕に阻まれた全員が義宣の背後の一点へ置かれる。
    yield 1; const hqG = rt.army.addGroup({ team: 0, faction: 'tokugawa', name: '佐竹義宣の本陣', order: 'hold', anchor: { x: 194 * WD, z: -4 }, facing: WESTWARD, aggro: 4, width: 1, morale: 100, noRout: true, noRetinue: true });
    yield* rt.army.spawnK(hqG, dress([busho('佐竹義宣', { horse: false, invuln: true, hat: 'kabuto', haori: 0, flag: 'sashi:satake:#202638:#c9a653' })], SATAKE));
    if (hqG.units[0]) { hqG.leader = hqG.units[0]; hqG.units[0]._crouch = true; }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (hq) hq.general = hqG.units[0] || null;
    // 11/28 クラウド今福の持ち主（K516 en_left_probe：camp に大将を渡さず作るので旗本が「大将の旗本」の名になり、英語の味方の札に日本語のまま出た）→ 佐竹義宣の旗本と名を付ける
    if (hq?.guard && hq.guard.name === '大将の旗本') hq.guard.name = '佐竹義宣の旗本';
    yield 1; for (const g of rt.army.groups) if (g.team === 0 && !g.mon) g.mon = 'satake';   // 本陣の旗本の隊旗も佐竹の扇に月（徳川の葵にしない）
    for (const [x, z] of [[158 * WD, 8], [158 * WD, -8], [172 * WD, 0]]) rt.scene.add(nobori(W, x, z, 'satake', 7));
    rt.scene.add(tawara(W, 196, -8, 0.2, 4));   // 兵糧の俵は本陣の内に（始まりの札の後ろの川べりに積んであった。八1）
    // 大坂城（西南西の三 km ほど先＝堤を寄せる向きの先。前は大和川のすぐ向こうに近すぎた）：北の石垣の二の丸と京橋口の馬出、手前の惣構えの北（大川）と東（猫間川）。osaka_far.js
    // 城の形は北が -z の作りなので、北の惣構えは城の北（-z）、東の惣構えは城の東（+x）に引き、外の堀は今福の側に向く
    yield 1; try { yield 1; osakaFar(rt, { x: -950, z: 520, s: 1.05, big: 1.45,   // 描ける奥の限りに置き、形を小さめにして三 km 先の見かけに（④の写真で城がおもちゃのように近く大きかった。八1）
 land: [[-1420, -10, -881, 890], [-881, 451, -520, 990]], sogamae: [{ pts: [[-1180, 360], [-790, 360]], side: -1, water: true, s: 1.6 }, { pts: [[-790 * WD, 360], [-790 * WD, 710]], side: -1, water: true, s: 1.6 }] }); } catch (e) { console.warn(e); }

    // ---- 味方：梅津憲忠の隊（主人公）・渋江政光の組。佐竹義宣は東の本陣に残る ----
    // 11/18 クラウド K358（iMac 検品の20秒の写真）：始まりの夜の堤で本人の周りに味方が一人も見えなかった（一番近い戸村の組が四十二歩先）。
    //   三つの組を本人の前へ寄せ、戸村の組の背が十八歩先に見えるようにする（並びの順は布陣図のまま）
    yield 1; F.satake = yield* allyGroupK(rt, { faction: 'tokugawa', name: '梅津憲忠の隊', anchor: { x: SPAWN.x - 66, z: 0 }, facing: WESTWARD, width: 7, aggro: 8, noRout: true, formation: 'column' },
      // 12/28 K1749：戸村・梅津とともに今福の働きで秀忠の感状を受けた黒沢道家（甚兵衛）・大塚資郷（九郎兵衛）。侍の一人を替えた（数は同じ・秋田県公文書館）
      dress([busho('梅津憲忠', UMEZU), { type: 'samurai', n: 1, o: { name: '黒沢道家', vatNameOk: true, horse: false, invuln: true } }, uS(2), uA(24), uG(8)], SATAKE).map(kasa));
    yield 1; F.shibue = yield* allyGroupK(rt, { faction: 'tokugawa', name: '渋江政光の組', anchor: { x: SPAWN.x - 42, z: 0 }, facing: WESTWARD, width: 7, aggro: 8, noRout: true, formation: 'column' },
      dress([busho('渋江政光', { invuln: true }), uS(3), uA(18), uG(6)], SATAKE).map(kasa));
    // 史実：戸村十太夫義国は渋江とともに第四の柵まで取り、秀忠から感状と刀を受けた（文春・秋田県公文書館）。
    // 渋江の組の後ろの堤に一人だけ置く（前は北の鯰江川の向こう岸に取り残され、梅津の隊にも同じ名の将がいた）
    yield 1; F.tomura = yield* allyGroupK(rt, { faction: 'tokugawa', name: '戸村義国の組', anchor: { x: SPAWN.x - 18, z: 0 }, facing: WESTWARD, width: 6, aggro: 8, noRout: true, formation: 'column' },
      dress([busho('戸村義国', { invuln: true }), { type: 'samurai', n: 1, o: { name: '大塚資郷', vatNameOk: true, horse: false, invuln: true } }, uS(1), uA(10), uG(3)], SATAKE).map(kasa));
    // 味方の隊旗は各家の紋で（隊の家紋 g.mon を渡さないと徳川の家の葵の幟になり、佐竹の列の中に葵の大幟が立っていた。一6・十4）
    for (const g of [F.satake, F.shibue, F.tomura]) { g.mon = 'satake'; g.defMult = 1.5; g.dmgMult = 1.0; g.aggro = 24; }
    // 12/23 クラウド今福の持ち主（描かずの数え 0505：本物の兵の上限150（K1303）で②の矢野・飯田の守兵が各一〜四人だけ＝任務で討てと言う守将の柵の内に討つ相手がいない）：
    //   二人の守兵の一コマ二人ずつの残り（queueSpawn）は、上限を越えても将のほか十二人まで出す（共通の capKeep。数の書きは同じ・?k1223ck=0 で前）
    yield 1; if (!/[?&]k1223ck=0\b/.test(typeof location !== 'undefined' ? location.search : '')) { const A = rt.army, qs = A.queueSpawn;
      // 12/23 15:55 UTC 同（act --mobile 1538 POSLOG_X：続きの段の寄せを堤の上に組むと〔?k1223tb〕上限150で組頭の二人だけが立ち、残りを待って四十秒 hold のまま、二人で寄せてすぐ崩れた）：
      //   続きの段の豊臣の組（K09_TAIL_RE）も上限を越えて十人まで出す（数の書きは同じ・?k1223tk=0 で前）
      const tk = !/[?&]k1223tk=0\b/.test(typeof location !== 'undefined' ? location.search : '');
      // 12/23 19:10 UTC 同（act --mobile 1848 POSLOG_X：続きの段の「退き遅れた二組」と「後藤の旗本」が本人の九十m 西の堤に組んだまま order hold で二十四〜二十八秒立ち、
      //   本人は討0 で待った＝共通の波のまとめ（wave_gather の二十人に足りない組を二十四秒待たせる）に掛かっていた）：続きの段の組は木津川口・八尾若江と同じく
      //   波を待たせない（k781solo。数・強さ・出所・寄せ方は同じ・?k1223wv=0 で前）
      yield 1; const k1223wv = !/[?&]k1223wv=0\b/.test(typeof location !== 'undefined' ? location.search : '');
      if (qs) A.queueSpawn = function (g, list, done) { if (g && g.team === 1 && !g._k09Ck && (/^(矢野正倫|飯田家貞)の守兵$/.test(g.name || '') || tk && K09_TAIL_RE.test(g.name || ''))) { g._k09Ck = true; g.capKeep = /の守兵$/.test(g.name || '') ? 12 : 10; if (k1223wv && K09_TAIL_RE.test(g.name || '')) g.k781solo = true; } if (g && g.team === 1 && !g._k09Kc && !K09_KC_OFF && /^(木村重成|後藤又兵衛)の隊$/.test(g.name || '')) { g._k09Kc = true; g.capKeep = Math.max(g.capKeep || 0, 16); } return qs.call(this, g, list, done); }; }
    // 12/26 15:55 UTC クラウド今福の持ち主（act --mobile POSLOG_X 1534：③の木村重成の隊が書いた三十五人のうち十一人、後藤又兵衛の隊は三十五人のうち二人しか立たず＝上限150（K1303）で削られ、
    //   本人の③の討が 1・1・5・4。史実の重成・又兵衛の反撃が将と数人に見えていた）→ 二つの隊も上限の外（capKeep）で将のほか十六人まで出す（書いた人数・強さ・湧く所は同じ・?k1226kc=0 で前）
    // 11/18 クラウド（見回り「7分で本人の討ち取り4人・味方が209」）：味方の刃を 1.3→1.0 に。守りの硬さ（1.5）は残し、斬り合いを長くして本人の斬る相手を残す
    // 細い堤の先頭で囲まれやすい。刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ。高遠・木津川と同じ作り）
    // 重成と又兵衛は今福では死なない（深手で担がれて退く。onKill）。共通の「木村重成が討たれた」の知らせは史実に反するので出さない
    yield 1; { const ok = rt.onKill.bind(rt); rt.onKill = (v, k) => { const q = F.quiet; if (v.type === 'busho' && v.team === 1 && /木村重成|後藤又兵衛/.test(v.name || '')) F.quiet = true; try { return ok(v, k); } finally { F.quiet = q; } }; }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; return td.call(this, s && !s.isStruct && !m && a > 0 ? a * k : a, s); }; }   // 11/18 クラウド K358：前は減らした値を返すだけで命には効いていなかった（天王寺の 11/8 と同じ誤り）。受ける量そのものを減らす
    const n = RANKS[rt.G.rank].squad;
    // 本人の組も佐竹の黒漆の具足と陣笠で（共通の組は色を渡さず、夜明け前の堤で白銀の胴・藁の笠の兵になっていた。四3・十5）
    yield 1; if (n) { const sp = rt.army.spawn; rt.army.spawn = (g, list) => sp.call(rt.army, g, dress(list, SATAKE).map(kasa));
      try { rt.makeSquad({ x: SPAWN.x + 2, z: 0 }, WESTWARD, [{ kind: 'spear', n: Math.min(n, 16) }]); } finally { rt.army.spawn = sp; } }

    rt.setPhase('brief');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // 11/29 クラウド今福の持ち主（K564）：spawn_scan で 364秒 上杉の加勢（水原・榊原・堀尾の将を初めて作る）が 135〜143ms の止まりで残っていた。
    //   段の途中で初めて出る名のある将（上杉の三将・木村・後藤）の作りを読み込みの間に一行一コマで済ませる（鴫野と同じ）。数と並びは同じ
    yield* prewarmSteps(rt, [
      { team: 0, o: { faction: 'tokugawa' }, list: dress([busho('水原親憲', { invuln: true }), uS(1), uG(1)], UESUGI) },
      { team: 0, o: { faction: 'tokugawa' }, list: dress([busho('榊原康勝', { invuln: true }), uS(1), uG(1)], { flag: 'sakakibara', armor: 0x24221f }) },
      { team: 0, o: { faction: 'tokugawa' }, list: dress([busho('堀尾忠晴', { invuln: true }), uS(1), uG(1)], { flag: 'horio', armor: 0x24221f }) },
      { team: 1, o: { faction: 'toyotomi' }, list: dress([busho('木村重成', {}), uS(1), uA(1), uG(1)], KIMURA) },
      { team: 1, o: { faction: 'toyotomi' }, list: dress([busho('後藤又兵衛', {}), uS(1), uA(1), uG(1)], KIMURA) },
    ]);
    yield 1; rt.obj('main', '堤を西へ進み、四重の柵を破って今福の砦を奪う', 'main');
    rt.banner('今福', '慶長十九年十一月二十六日　大坂城の北東');
    // 史実：卯の刻、まず川向うの鴫野で上杉が始め、佐竹は遅れて軍監に「油断」と咎められた（梅津憲忠が受けた）
    sfx('volleyFar', 0.45); rt.after(1.6, () => sfx('volleyFar', 0.35));
    rt.say('梅津憲忠', '鴫野で鉄砲が鳴った。上杉はもう寄せておる。軍監殿に「佐竹は油断」と咎められたぞ', 4);
    rt.after(4.4, () => rt.say('渋江政光', '通れるのはこの堤だけじゃ。夜の明けぬうちに、堤の陰に身を低うして寄る。声を立てるな', 3.8));
    rt.after(8.6, () => {
      // 夜明け前の忍び寄り（渋江「声を立てるな」）に、総大将の大声の「進め！」と寄せの法螺貝は合わない。貝は見つかって柵へかかる時に吹く
      // 主君は家臣を通称・官途名で呼ぶ（梅津半右衛門憲忠・渋江内膳政光）
      rt.say('佐竹義宣', '大坂城は目と鼻の先。半右衛門、内膳、先陣は任せた。音を立てずに寄せよ', 3.4);
    });
    // 下知を待って八秒以上止まらず、始まりから堤の陰を寄せる。
    // 北の今福村から見えにくい南の肩へ渋江の列を通す。
    yield 1; [F.satake, F.shibue, F.tomura].forEach((g, i) => {
      if (!g || !g.count) return;
      g.calm = false; g.order = 'move';
      // 隊の中心は出発点に残し、兵と一緒に進める。行き先へ飛ばすと列が八十歩以上も離れる。
      g.dest = { x: FORT.x + 60 + i * 14, z: g === F.shibue ? 4.5 : 0 };
    });
    rt.after(11.5, () => this.begin(rt));
  },

  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：②砦を奪う・③木村の反撃・④押し返すの始まりから続ける。
  //   段の番号は段の流れ（b_depth.js）の番号（間の休みは飛ばす）。飛ばした段の出来事（夜明け・砦を奪う・渋江の討死・上杉の加勢）は resumeFx で音もなく
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [2, 4, 6].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun) this.begin(rt);
    if (!F.dp?.on) return;
    for (let j = F.dp.i; j < k; j++) this.resumeFx(rt, j);
    depthJump(rt, k);
  }]),
  resumeFx(rt, j) {
    const F = rt.flags;
    if (j === 0) { F.step = 2; this.dawn(rt); }
    if (j === 2) this.taken(rt);
    if (j === 4) { this.shibueFalls(rt); this.reinforce(rt); }
  },
  resumeAt(rt, step) {
    const P = step === 2 ? { x: FORT.x + 50, z: 0 } : step === 4 || step === 6 ? { x: KEEP.x + 4, z: 0 } : null;
    return P;
  },
  dawn(rt) {
    if (rt.flags.dawn) return;
    rt.flags.dawn = true;
    // 全戦の通しで夜から昼へ急に明るく見えた。発見された寄せの途中から、
    // 砦へ迫る間も九十秒かけて白ませる。到着時に移ろいを掛け直さない。
    rt.world.setTime('morning');
    if (rt.world.fade) rt.world.fade.dur = 90;
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t; F.step = 1;
    rt.setPhase('siege');
    // 砦の守将と反撃の将の名は佐竹の陣で知れていた（目標の名が「見えぬ敵の陣を物見する」に伏せられ、組頭が物見の話をしていた。二2）
    for (const n of ['矢野正倫', '飯田家貞', '木村重成', '後藤又兵衛']) revealName(rt, n);
    // 主の札は段の目標（①〜④）に任せる。残すと段の合間に組頭が済んだ①②の言葉を言い直していた（十1）
    rt.objRemove('main');
    const ctx = { faction: 'toyotomi', flag: 'toyotomi', armor: KIMURA.armor, dmg: 0.21, backing: false, scale: 1.4, look: (l) => dress(l, KIMURA),
      // 12/19 22:20 UTC クラウド今福の持ち主（17:50 の残り［未］act 1732-2 ★「217秒 ③の札のまま45秒なにも起きない」＝木村の隊が仮橋の西 FORT.x−92 から歩いて来る間）：
      //   組む所を仮橋の六歩西（FORT.x−78）へ寄せ、③の守りの合間を縮める（数・強さは同じ・?k1219k2=0 で前）
      ...(K09_KB_OFF ? {} : { foeBorn: (rt2, f, sp) => (/^(木村重成|後藤又兵衛)の隊$/.test(sp?.name || '') ? { x: Math.min(f.x, KARIBASHI - (K09_KB2_OFF ? 20 : 6)), z: 0 } : null) }),
      friends: () => [F.satake, F.shibue, F.tomura, ...(F.reinf || [])].filter((g) => g && g.count && !g.routed && !g.k09Withdrawn && !g.units.some((u) => u.perch)), botSeek: 40, botSeekHold: true,
      // 舟・櫓の射手は堤から斬れない。深みに向かって歩き続けず、堤の上の相手を追う。
      // 12/05 11:10 UTC クラウド今福の持ち主（act 1059 POSLOG：②の219秒から、命七割の矢野・飯田が堤の南の縁 z−7 に狙い無く立ち、本人は八〜十歩の所で百三十秒立ち尽くした（②が318秒）。
      //   堤の半幅7ちょうどで bot の相手から外れていた）→ 名乗った守将は通れる湿地の縁（WADE）まで相手に数える
      // 12/05 14:50 UTC クラウド今福の持ち主（act 1446 POSLOG：①の待ち伏せの鉄砲は堤の下の湿地の縁 |z|10〜11 に伏せて撃ち、堤の半幅7の外なので bot の相手に数えられず、
      //   本人は撃たれながら横を素通りして①の討ち取り0）→ ①の待ち伏せの鉄砲も通れる湿地の縁（WADE）まで相手に数える
      botFoeAllowed: (u) => !u.perch && !u.isStruct && Math.abs(u.pos.z) < (/^(矢野正倫|飯田家貞)$/.test(u.name || '') || /^(堤の南の葦の鉄砲|今福村の鉄砲)$/.test(u.group?.name || '') ? WADE : BANK) &&
        (F.dp?.cur?.s.kind !== 'hold' || inKeep(u.pos.x, u.pos.z) ||
          Math.abs(u.pos.z) <= WADE && u.pos.x >= KEEP.x - 12 && u.pos.x < FORT.x - 14),
      // 中州の加勢を手当ての相手に選ぶと、渡れない川の手前で止まる。
      // ③の手当ても、守備として数える砦の内側へ退く。木戸の外で待ち続け、刻限にならないようにする。
      // 到着とみなす一・五歩の手前で止まっても持ち場を出ないよう、二歩の余裕を取る。
      botBackAllowed: (rt2, x, z) => {
        const C = rt2.flags?.dp?.cur;
        return Math.abs(z) < BANK && (C?.s.kind !== 'hold' || inKeep(x, z) && Math.hypot(x - C.at.x, z - C.at.z) < C.botRadius - 2);
      },
      routeFight: true };
    // 木村・後藤の隊は片原町から堤の上を寄せる（隠れた所から湧かせると堤の外の深みに置かれ、後ろの兵が動けずに砦の裏で詰まった。九2）。川べりの鉄砲衆も指定した湿地の縁から出す。
    // 共通の隠れた出現位置へ移すと、川の深みに置かれて動けなくなる。
    const onBank = (l) => {
      ctx.fixedSpawn = true;
      // 11/18 22:50 クラウド今福の持ち主（act 2245・POSLOG：③の川べりの鉄砲衆七人が共通の guardSpawn で画面の外の川の深み (-125,38) へずらされ、一点に重なって六十秒撃てずにいた）→ 鉄砲は書いた湿地の縁から出す
      for (const sp of l) if (sp.kind !== 'gun') sp.formation = 'column'; else sp.noGuard = true;
      return l;
    };
    // 12/28 14:06 UTC クラウド今福の持ち主（10:20・10:23 の回の続き・①の待ち伏せの鉄砲が印の百六十 m 東＝本人の後ろに立つ）：根＝待ち伏せで組む時（開戦十一秒の後・本人の八十 m 内）に
    //   共通の「目の前に湧かせない」（bhelp.js enemyGroupK の K1228①→hiddenFrom）が、狭い堤の上で見えない所＝本人の後ろ（東）を選んでいた（popOk・fixed は K1228① を外さない）。
    //   共通の口は触らず、二組を始め（本人から三百 m 余り・夜の霧の奥）に葦と今福村の陰へ伏せて置き（preFoes・屈み・見つかるまで狙われない）、待ち伏せで同じ組を起こす（spec.adopt）。
    //   数・強さ・出所は同じ。?k1228amb=0 で前
    const K09_AMB = !K09_ST1_OFF && !/[?&]k1228amb=0\b/.test(typeof location !== 'undefined' ? location.search : '');
    const ambGx = FORT.x + 46, ambGz = 9.5, ambPre = {};
    const ambSpecs = () => [gunLine('堤の南の葦の鉄砲', { x: ambGx, z: ambGz }, 4, { dmg: 0.21, mass: 0, queue: true, popOk: true, noRout: 30 }), gunLine('今福村の鉄砲', { x: ambGx, z: -ambGz }, 7, { dmg: 0.21, mass: 0, queue: true, popOk: true, noRout: 30 })];
    if (K09_AMB) {
      for (const sp of onBank(ambSpecs())) { try { const g = DP.preFoes(rt, ctx, sp.from, sp, { crouch: true }); if (g) ambPre[sp.name] = g; } catch (e) { /* 置けなければ前の通り段で出す */ } }
      const hide = () => { for (const k in ambPre) { const g = ambPre[k]; if (g && !g._k09Up) for (const u of g.units) u.noTarget = true; } };
      hide(); rt.after(2, hide); rt.after(6, hide);   // 一コマ二人ずつの残りが立った後も
    }
    const ambAdopt = (name) => () => { const g = ambPre[name]; if (!g || !g.count || g.routed) return null; g._k09Up = true; for (const u of g.units) u.noTarget = false; return g; };
    depthStart(rt, ctx, [
      // ① 堤を進む。葦の中から鉄砲（鉄砲は川の中に立たせず、堤の下の湿地の縁に伏せる）
      k09March1(Object.assign(DP.move({ to: { x: FORT.x + 50, z: 0 }, label: '堤', r: 8, max: 240, obj: '堤の上を西へ、砦の前まで進め',
        // K1497（kaito 12/25「走っただけでミッションクリア」）：①は堤を歩いて着くだけなので〔済〕の印と音を出さず②の札へ黙って替える（段の進み・兵の数と強さは同じ・?k1225nc=0 で前）
        noCheck: !K09_NC_OFF,
        say: [['渋江政光', '堤から外れるな！　足を取られて動けなくなるぞ！']],
        // 12/28 15:10 UTC クラウド今福の持ち主（せっかち bot --mobile 1402 ★★「61秒 待たされた」＝堤の二百四十 m を敵の居ない間に歩く）：伏せた鉄砲は始めから印の脇に居るので、
        //   見つかる所を印の七十 m 手前から百二十 m 手前へ（十二秒ほど早く撃ち掛けられ、起きた鉄砲が堤を寄せて来る所で斬り合う。数・強さ・出所は同じ・?k1228ad=0 で前）
        ambush: { d: K09_AMB && !/[?&]k1228ad=0\b/.test(typeof location !== 'undefined' ? location.search : '') ? 120 : 70, say: ['足軽', '気づかれた！　今福村と葦の中から鉄砲じゃ！　堤の両側に伏せておる！'], foes: () => {
          this.dawn(rt);
          // 12/24 03:50 クラウド今福の持ち主（act --mobile 0348 POSLOG：堤の二百三十 m を駆けて息2で印に着き、退いて息を整える間に鉄砲が片付き段1 討0）：
          //   撃ち掛けられた所で息を戻す（驚いて身が締まる。印までの六十 m を駆けても息が残る。命と傷の重さは変えない・?k1224st=0 で前）
          { const pl = rt.player; if (!K09_ST1_OFF && pl && pl.maxSta) pl.sta = pl.maxSta; }
          // 11/18 クラウド今福の持ち主（journey 0:50「撃ってくる者が見えない・数が少ない」）：今福村の屋敷の陰と南の葦の奥から、
          //   火の手が北と南に並んで走るように白い煙と遠い音（兵の絵は置かない・K285。字も出さない）。斬れる鉄砲は前のまま十一人
          for (let i = 0; i < 10; i++) {
            const n = i % 2 === 0, x = FORT.x + 112 - i * 7 + (n ? 0 : 3), z = (n ? -1 : 1) * (17 + (i % 3) * 5);
            rt.after(0.3 + i * 0.55, () => {
              if (rt.over || rt.flags.step !== 1) return;
              rt.world.gunSmoke(x, z, 0xcfccc2);   // 環境の煙の枠（32）は霞で埋まっていて出なかった（52秒の写真）。射撃の煙として置く
              rt.army.playFar('gun', { x, y: rt.world.heightAt(x, z) + 1.5, z }, 0.5);
            });
          }
          // 12/24 04:00 クラウド今福の持ち主（act --mobile 0350 POSLOG：印に着いて三十秒、鉄砲は |z|11 の線から横へ伸びて湿地の縁の外 (-49,-14) に立ち、本人は届かず段1 討0）：
          //   伏せる所を印の脇の湿地の内（|z|9.5・印から四 m 西＝着いた所で斬り合う）へ寄せ、共通の隠し（spawn_hide）で今福村の奥（z−45〜−77）へ移さず葦から立たせる（popOk。数・強さは同じ・?k1224st=0 で前）
          const gx = K09_ST1_OFF ? FORT.x + 70 : FORT.x + 46, gz = K09_ST1_OFF ? 11 : 9.5;
          if (K09_AMB) return ambSpecs().map((sp) => ({ ...sp, adopt: ambAdopt(sp.name) }));
          return onBank([gunLine('堤の南の葦の鉄砲', { x: gx, z: gz }, 4, { dmg: 0.21, mass: 0, queue: true, popOk: !K09_ST1_OFF, ...(K09_ST1_OFF ? {} : { noRout: 30 }) }), gunLine('今福村の鉄砲', { x: gx, z: -gz }, 7, { dmg: 0.21, mass: 0, queue: true, popOk: !K09_ST1_OFF, ...(K09_ST1_OFF ? {} : { noRout: 30 }) })]);   // 11/28 K564：一コマ二人ずつ（開戦の繰り出しと同じコマで52ms）
        } },
        onEnd: (rt2) => {
          rt2.flags.step = 2;
          sfx('horagai', 0.8);   // 見つかったからには忍ばず、貝を吹いて柵へかかる
          this.dawn(rt2);   // 待ち伏せを経ずに着いた場合も夜明けを始める。
          // 葦の鉄砲は撃ち掛けたあと砦へ逃げ込む（砦の段で横から撃ち続けない）
          // 生きた組頭がいる鉄砲衆は士気を零にするだけでは退かない。砦へ退く下知を明示する。
          for (const g of rt2.army.groups) if (g.team === 1 && /葦の鉄砲|今福村の鉄砲/.test(g.name || '') && g.count && !g.routed) {
            g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee';
          }
          this.yaraiGuards(rt2);
        } }), { idleAdvance: false }), F),
      // 11/18 17:15 クラウド今福の持ち主（POSLOG 1712：堤の百五十歩を駆けて息14で柵に着き、②の百八十秒を息8〜15のまま退いて討ち取り0〜2）：
      //   柵の前の立て直しで息を整える（命と傷の重さは変えない）
      ((r) => { const st = r.start; r.start = function (rt, ...a) { const p = rt.player; if (p && p.maxSta) p.sta = Math.max(p.sta, p.maxSta); return st.call(this, rt, ...a); }; return r; })(DP.rest({ dur: 5, heal: 0.7 })),
      // ② 砦を奪う
      // 立ち止まっても時切れで〔失〕のまま次へ進めない（三2）。木戸は味方の組も引き倒し、守兵は味方とともに討つ
      Object.assign(DP.fight({ at: { x: FORT.x + 2, z: 0 }, title: '今福の砦', sub: '堤をふさぐ四重の柵', obj: '四つの柵の木戸を破り、矢野正倫と飯田家貞を討て', max: 360, noRefill: true,   // 守兵は史実の六百（各三百）だけ。新手は湧かせない
        say: [['梅津憲忠', '木戸を破れ！　柵を一つずつ越えて砦へ迫れ！']],
        // 守兵は砦の中に籠る（見えない所から湧かせず、柵の内で待つ）。この段だけ出す所を決めたままにする
      // 11/18 ム三：act bot「9分で2人・斬り合う相手が少ない」。矢野・飯田の守兵の足軽を各六→十三人に（同じ数のまま）。
        foes: () => { ctx.fixedSpawn = true; return [{ name: '矢野正倫の守兵', from: { x: FORT.x - 4, z: 0 }, list: [busho('矢野正倫', { horse: false, keep: true }), uS(2), uA(13), uG(4)], dmg: 0.19, noRout: 9999, queue: true },
          { name: '飯田家貞の守兵', from: { x: FORT.x - 12, z: -6 }, list: [busho('飯田家貞', { horse: false, keep: true }), uS(2), uA(13), uG(4)], dmg: 0.19, noRout: 9999, queue: true }]; },   // 矢野・飯田は各三百で同じ数。守将が討たれた組から西の仮橋へ退く。
        // 11/19 03:50 クラウド今福の持ち主（act 0342 倒れ・POSLOG_X 0346）：守将二人に共通の旗本の輪（taisho_guard.js の名の無い侍の組・各二〜四人）が付き、
        //   この戦の決まり（重さ0.19・柵越しに狙わない・打ち合いを空ける）の外で、柵の東の角の本人を一太刀60で三度斬り（侍210）、守将への道も塞いだ（名のある将 本人0/味方2）。
        //   旗本は守兵の組（侍二・足軽十三・鉄砲四）が務めるので、輪は付けない（keep）
        reward: '今福の砦を奪った', onEnd: (rt2) => { ctx.fixedSpawn = false; this.taken(rt2); } }), { idleAdvance: false },
        // 12/26 23:10 UTC クラウド今福の持ち主（act --mobile 2257 POSLOG_X：本人が一つ目の木戸を三秒半引くと、共通の K1489 が didMission で済みとし、
        //   ②が八秒で〔済〕・矢野と飯田は命456のまま生き、木戸三つは taken で倒れた＝「木戸を破り守将を討て」を本人がしないまま進んだ。K1497）
        //   → 済みはこの戦の tick（木戸が全部倒れ・守将二人が討たれた）だけで決める＝fin89（数・強さ・刻は同じ・?k1226fn=0 で前）
        K09_FN_OFF ? {} : { fin89: true }),
      DP.rest({ dur: 5, heal: 0.7 }),
      // ③ 木村重成の反撃：堤の上で受け止める。後藤又兵衛が加わる
      // 寄せは史実の五つの波（重成・鉄砲衆・又兵衛と舟・渋江の討死・二の手）で数百人。継ぎ足しの新手（AB）は足さない
      // （足すと決めの数が二百を超え、どの遊び方でも七分の上限まで延びて、戦が十分を超えた）
      // 立ち止まっても段を早めに打ち切らない（前は四十五秒の立ち止まりで重成の二の手が出る前に③が済んでいた）
      // 11/18 クラウド今福の持ち主（POSLOG・③の百秒）：r 26 だと砦の東の端（-66）も持ち場の内で、act bot はそこに立ち、西口（-88）で押し合う木村の寄せと二十歩離れて当たらなかった（本人の討ち取り2〜4）。持ち場を西口の十六歩に絞る（砦の内なら守りの刻は inKeep で今まで通り数える）
      Object.assign(DP.hold({ at: KEEP, dur: K09_H3, r: 16, noRefill: true, label: '今福の砦', title: '木村重成の反撃', sub: '細い堤の上に鉄砲が並ぶ',
        obj: '奪った今福の砦に踏みとどまり、木村重成の反撃を押しとどめよ',
        waves: [
          // 重成（討死は翌年の若江）と又兵衛（道明寺）は今福では死なない。深手も又兵衛の脇腹の傷だけ（学び 六）
          // 共通の戦闘は invuln だけの敵将を本人の一撃で討つ。史実で生き延びる二人には mustLive も渡す。
          // 二人の隊は上杉の横撃まで崩れない（前は又兵衛の隊が加わって四十秒で、重成の隊も上杉の前に退いていた。史実は上杉の横撃で初めて支えきれず退く。二2）。
          //   上杉の鉄砲は段の終わりの六秒前に中州へ並び（t 94）、段の終わりに共通の hold が本隊の気を挫く。堤に残る殿は④で追い払う
          { t: 6, say: ['足軽', '旗は木村長門守！　若い大将が自ら出てきた！'], foes: () => onBank([{ name: '木村重成の隊', from: { x: FORT.x - 62, z: 0 }, list: [busho('木村重成', { invuln: true, mustLive: true }), uS(6), uA(20), uG(8)], width: 6, mass: 150, noRout: 9999, dmg: 0.25, queue: true }]) },
          { t: 28, say: ['足軽', '堤の両側から鉄砲が並んだ！　横から撃たれる！'], foes: () => onBank([gunLine('大和川べりの鉄砲衆', { x: FORT.x - 20, z: 11 }, 5), gunLine('鯰江川べりの鉄砲衆', { x: FORT.x - 20, z: -11 }, 5)]) },
          { t: K09_WT_OFF ? 48 : 36, say: ['足軽', '後藤又兵衛じゃ！　川からも舟で鉄砲が寄せてくる！'], foes: () => { this.gotoBoats(rt); rt.world.setTime('afternoon'); return onBank([{ name: '後藤又兵衛の隊', from: { x: FORT.x - 66, z: 2 }, list: [busho('後藤又兵衛', { invuln: true, mustLive: true }), uS(6), uA(22), uG(6)], width: 6, mass: 200, noRout: 9999, dmg: 0.25, queue: true }]); } },
          // 史実：渋江の討死は重成の指図した狙い撃ち。撃たれる六秒前に下知の声
          { t: 64, say: ['木村重成', 'あの馬上の指物が佐竹の侍大将じゃ。鉄砲、狙え！'], foes: () => [] },
          { t: 70, say: ['足軽', '渋江様が撃たれた！　渋江内膳様、お討死！'], foes: () => { this.shibueFalls(rt); return []; } },
          { t: K09_WT_OFF ? K09_H3 - 12 : K09_H3 - 47, say: ['足軽', '木村の新手が堤を押してくる！　下がるな！'], foes: () => onBank([{ name: '木村重成の二の手', from: { x: FORT.x - 62, z: -2 }, list: [uS(2), uA(20), uG(6)], width: 6, mass: 160, noRout: 9999, dmg: 0.24, queue: true }]) },
          { t: K09_H3 - 6, foes: () => { this.uesugi(rt); return []; } },
        ],
        reward: '堤の上で踏みとどまった', onEnd: (rt2) => this.reinforce(rt2) }), { idleAdvance: false }),
      DP.rest({ dur: 5, heal: 0.7 }),
      // ④ 増援とともに押し返す
      // K1497（12/25 クラウド今福の持ち主）：④は上杉の横撃と佐竹の手だけで殿が崩れても済んだ。本人が④で一人も討たずに済んだ時は〔済〕の印と音を出さず札を黙って外す（段の進み・兵の数と強さ・手柄は同じ・?k1225nc=0 で前）
      ((r) => { const e = r.end; r.end = function (rt, ...a) {
        if (K09_NC_OFF || (rt.stats?.kills || 0) - (rt.flags.kills4 ?? 0) > 0) return e.call(this, rt, ...a);
        const own = Object.prototype.hasOwnProperty.call(rt, 'objDone'), od = rt.objDone;
        rt.objDone = function (id) { if (id === 'dp') return this.objRemove('dp'); return od.call(this, id); };
        try { return e.call(this, rt, ...a); } finally { if (own) rt.objDone = od; else delete rt.objDone; }
      }; return r; })(Object.assign(DP.fight({ at: { x: FORT.x - 20, z: 0 }, title: '押し返す', sub: '上杉の鉄砲が中州から撃ちかける', obj: '上杉の加勢とともに、砦の西の堤から木村・後藤の殿を追い払え', max: 150, noRefill: true,   // 史実は上杉の横撃で豊臣方が城へ引く。殿を崩せば締める（戦を四〜七分に）
        say: [['水原親憲', '佐竹を見捨てるな！　中州から堤の敵を横から撃て！']],
        foes: () => onBank([{ name: '木村重成の殿', from: { x: FORT.x - 48, z: 0 }, list: [uS(2), uA(16), uG(5)], width: 6, mass: 140, dmg: 0.25, noRout: 55, queue: true },
          // 殿は退きながらも堤の上で踏みとどまって撃つ（前は出て十一秒で崩れ、④を本人が戦う間が無かった。描いて遊んで）。三十秒は崩れない
          // 11/18 22:22 クラウド今福の持ち主（POSLOG 2219）：三十秒は出た時から数えるので、堤を四十歩寄せて本人に着いた六秒後に崩れて④が済んだ（④の本人の討ち取り2〜8）。着いてから三十秒ほど崩れない五十五秒に
          // 11/18 23:10 クラウド今福の持ち主（act 2243「340秒 印『砦の西の堤』に着いて六秒なにも起きない」）：殿は四十〜四十八歩先から寄せ、印の本人が待たされた。二十八〜三十五歩先から出す
          // K358（11/17 iMac n-look-face）：値が 9999（ずっと崩れない）で、四割まで討ち減らすしかなく、act bot は④で五百八十秒止まり刻限で任務失敗。説明どおり三十秒に
          { name: '後藤又兵衛の殿', from: { x: FORT.x - 55, z: 2 }, list: [uS(2), uA(14), uG(4)], width: 6, mass: 120, dmg: 0.25, noRout: 55, queue: true }]),   // 11/29 クラウド今福の持ち主（K564）：spawn_scan の 371秒 89ms（三十七人を一コマ）→ 二の手と④の殿は一コマ二人ずつ
        reward: '増援とともに豊臣方を退けた' }), { idleAdvance: false, ...(K09_N4_OFF ? {} : { need89: K09_N4 }) })),
    // 残兵は requiredStage の二百秒の退却で解く。守備時間と持ち場への復帰は省かない。
    ].map(requiredStage), (rt2) => this.win(rt2));
  },

  // 刀・槍や火矢で壊した時も、縄で倒す時と同じく袖まで開く。
  // 共通処理は木戸だけを倒すため、そのままでは袖が残り、味方の列が詰まる。
  onStructDestroyed(rt, st) {
    if (st.wing) this.pull(rt, st);
  },

  // 木戸を縄で引き倒す。両脇の袖の柵も一緒に倒れ、堤の上の幅いっぱいが開く（六尺の口だけだと、組が柵の前で詰まって立ち尽くした。一5）
  // 縄で引いた矢来は割れずに倒れる。共通の「割れる演出」の木片が二十ほど宙へ飛び、黒い板が空に浮いて見えた（描いて遊んで 73 秒。八1）→ 割れの演出を止め、土埃と倒れる音だけ
  pull(rt, st) {
    const c = { x: (st.seg[0] + st.seg[2]) / 2, z: (st.seg[1] + st.seg[3]) / 2 };
    for (const s of [st, ...(st.wing || [])]) if (s.alive) { s._shattered = true; s.alive = false; s.hp = 0; rt.army.structFall(s); }
    if (rt.world.dustCloud) { rt.world.dustCloud(c.x, c.z, true); rt.world.dustCloud(c.x - 1.5, c.z, true); }
    sfx('crash', 0.9);
  },

  taken(rt) {
    const F = rt.flags;
    F.step = 3;
    // 柵へ寄せる下知を終え、次の守備で古い行き先へ歩き戻らせない。
    // 11/18 クラウド今福の持ち主（K358・斬る相手が少ない）：③で佐竹の三組が共通の「敵が来た、持ち場から出て戦う」で砦の西口の外へ打って出て、
    //   木村の寄せを本人より先に討ち尽くしていた（本人の討ち取り0〜3・味方170〜200）。③の間は砦の東の半ば（西口から十六歩後ろ）に控えさせ（stay）、
    //   木村の寄せはまず西口の本人と当たる。④（reinforce）で控えを解き、上杉の加勢とともに押し返す
    for (const g of [F.satake, F.shibue, F.tomura]) if (g) k09CatchRun(g, null, false);   // ②の追い付きの駆けを元へ（12/19）
    for (const g of [F.satake, F.shibue, F.tomura]) if (g && !g.routed) {
      g.keepMoveOrder = false; g.dest = null; g.order = 'hold'; g.stay = true;
      // 12/25 11:10 UTC クラウド今福の持ち主（10:45 の行の残り：act 1018 の 276秒に戸村の組の stay が③の途中で外れ、西口へ出た）：
      //   共通の総掛かり（all_out.js の corps・開戦二十秒の後の前出し）が stayFirm の無い stay を外していた。③の間だけ stayFirm を付け、④で外す（?k1225sf=0 で前）
      if (!K09_SF_OFF) g.stayFirm = true;
      // 12/24 23:30 UTC クラウド今福の持ち主（act --mobile 2155 ★★「521秒 戸村義国の組 13人（軽い兵11）が (-128,8) で一点に重なる・hold・行き先1m・持ち場13」）：
      //   堤を来た二列の縦隊（column）のまま砦に控えると、敵が尾の側に来た時に共通の遠い兵の寄せ（units.js の _farApp）が前より四m 先の段を皆同じ深さへ寄せ、
      //   横の並びが二つしか無いので二点に重なった。砦に入って控える所からは横に開いた備（line）にする（縦の段が浅く、横の並びが組の幅だけある）
      if (g.formation === 'column') g.formation = 'line';
      if (g.anchor && (K09_KN_OFF || Math.hypot(g.anchor.x - KEEP.x - 12, g.anchor.z) <= 3)) { g.anchor.x = KEEP.x + 12; g.anchor.z = 0; }   // 1/02 遠い要は置き直さず、下の③の輪（K1225KP）が歩かせる（?k0102kn=0 で前）
    }
    rt.banner('砦を奪った', '矢野正倫と飯田家貞の首を挙げた');   // 史料：矢野は仮橋ぎわで討たれ首実検。「討死」の字だと、砦の中にいる本人へ使番が走って運び直していた（五1）
    // 史実：義宣は奪った今福村・蒲生村に三段構えの付城を普請させかけた
    rt.say('佐竹義宣', 'よし、今福を取ったぞ！　今福村に付城を急げ。……西に鉄砲の列が見える、気を許すな', 4);
    // 残った木戸も引き倒す（hp だけ 0 にすると、反撃の段で本人が近づいた時に「木戸が倒れた」がもう一度出ていた）
    for (const st of [F.gate, ...(F.outer || [])]) if (st && st.alive) this.pull(rt, st);
    // 12/05 クラウド今福の持ち主（act bot POSLOG 0607・0549：K708 で「討つ」は本物の当たり待ちになり、櫓の床の上の三人には刃が届かず、
    //   奪った砦の櫓から③④の終わりまで撃ち続けた〔櫓の守り:attack2〕）：砦が落ちたら櫓を降り（足もとへ・平らな位置は同じ）、片原町へ逃げる
    for (const u of F.towerU || []) if (u.alive) {
      if (u.group) { u.group.noRout = false; u.group.routed = true; u.group.order = 'flee'; }
      u.perch = null; u.fleeing = true; u.target = null; u.moveTo = null;
      u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); if (u.mesh) u.mesh.position.y = u.pos.y;
      rt.army.kill(u, null);   // 逃げ遅れれば、追った佐竹の本物の一撃で倒れる（K708）
    }
    // 12/23 クラウド今福の持ち主：上限を越えて出した守兵・番手（capKeep）が砦を奪った後も砦の内に残ると、③の木村の寄せの本物の兵の枠（K1303 の150）を食う。
    //   史料どおり守兵は仮橋を渡って片原町へ逃げる（組の fleePath は仮橋の西。?k1223ck=0 で前）
    if (!/[?&]k1223ck=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const g of rt.army.groups) {
      if (g.team !== 1 || !g.count || !/^(矢野正倫の守兵|飯田家貞の守兵|矢来の番手)$/.test(g.name || '')) continue;
      g.noRout = false; g.routed = true; g.order = 'flee'; g.fleePath = [[KARIBASHI, 0], [KARIBASHI - 70, 0]];
      for (const u of g.units) if (u.alive && !u.isStruct) { u.fleeing = true; u.target = null; u.atk = null; u.moveTo = null; }
    }
    // 奪った砦に豊臣の桐の幟が立ったままだった（佐竹が引き抜く。七1）
    for (const m of F.fortFlags || []) m.visible = false;
    // 史実：矢野・飯田は逃げずに討死（矢野は仮橋ぎわ）。段の終わりにまだ生きていれば、ほかの佐竹の者が討った事にする（本人の手柄にはしない）
    // 知らせ（「〇〇が討たれた」）も札と重ねない（F.quiet）。深手で担がれている（dying）将は一度目の kill で手当てが終わるだけなので二度
    F.quietKill = true; F.quiet = true;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && u.type === 'busho' && /矢野正倫|飯田家貞/.test(u.name || '')) { rt.army.kill(u, null); if (u.alive) rt.army.kill(u, null); }
    F.quietKill = false; F.quiet = false;
    // 先に討たれていた時の「矢野正倫が討たれた」が、砦を奪った札のあとも待ちに残り、札を何百回も出し直していた（流しの刻 176〜178）。取り下げる
    for (const e of (rt.events && rt.events.slots) || []) if (e && e.pending && /矢野正倫|飯田家貞/.test(e.text || '')) e.pending = false;
    // 史実：佐竹は奪った後に兵を入れ替えようと堤に集まった（その隙を重成・又兵衛に突かれた）。二の備が東から砦の前の堤へ上がる
    //   （先手は砦の段で討ち減らされ、反撃の段は本人がほとんど一人で受けていた。九4）
    const ni = allyGroup(rt, { faction: 'tokugawa', name: '佐竹の二の備', anchor: { x: KEEP.x + 60, z: 0 }, facing: WESTWARD, width: 7, aggro: 10, speed: 3.4, morale: 90, noRout: true, formation: 'column', spawnPointOK: ON_DYKE, popOk: !K09_GS_OFF },
      dress([uS(4), uA(24), uG(6)], SATAKE).map(kasa));
    // 隊の要も東の出発点から進める。先に到着点へ移すと、列が追いつく前に砦へ集まった扱いになる。
    ni.mon = 'satake'; ni.defMult = 1.8; ni.order = 'move'; ni.dest = { x: KEEP.x + 16, z: 0 }; ni.stay = true;
    F.reinf = [ni];
  },

  // 11/18 クラウド11（司令塔：今福の 5・3 の回）：段②は守兵が砦の内に籠り、本人は三重の矢来の間で斬る相手がいないまま百二十秒を過ごした（act 五回とも段②の本人の討ち取り0）。
  //   矢来ごとに木戸の内に番手を四人置く。木戸が破れれば、そこで本人と斬り合う（数は守兵と別。重さは守兵と同じ）
  yaraiGuards(rt) {
    const F = rt.flags;
    if (F.yaraiG) return;
    F.yaraiG = [];
    for (const dx of [18, 28, 38]) {
      const x = FORT.x + dx;
      const g = rt.army.addGroup({ team: 1, faction: 'toyotomi', name: '矢来の番手', order: 'hold', anchor: { x, z: 0 }, facing: Math.PI / 2, morale: 100, noRout: true, aggro: 6, seekRange: 7 });
      // 12/23 クラウド今福の持ち主（描かずの数え 0505：本物の兵の上限150（K1303）で番手が各二人、矢野・飯田の守兵も各一〜四人だけ＝②の柵の内に討つ相手がいない）→ 番手は五人まで、守兵は将のほか十二人まで上限を越えて出す（?k1223ck=0 で前）
      if (!/[?&]k1223ck=0\b/.test(typeof location !== 'undefined' ? location.search : '')) g.capKeep = 5;
      g.dmgMult = 0.19;
      // 11/19 01:17 クラウド今福の持ち主（act 0111・0113：②の百九十秒で本人の討ち取り3〜7・act の声「簡単すぎる」）→ 番手の足軽を三から五へ（重さはそのまま）
      rt.army.spawn(g, [{ type: 'samurai', n: 1, o: { ...KIMURA, x, z: 0 } }, { type: 'ashigaru', n: 5, o: { ...KIMURA, x: x - 1.5, z: 0 } }]);
      F.yaraiG.push(g);
    }
  },
  // 後藤又兵衛の舟（史実：堤から撃つだけでなく、舟で水の上からも寄せた）。南の大和川の堤寄りに三艘、一艘に鉄砲三
  gotoBoats(rt) {
    const F = rt.flags, W = rt.world;
    if (F.boats) return;
    F.boats = [];
    const g = rt.army.addGroup({ team: 1, faction: 'toyotomi', name: '後藤又兵衛の舟の鉄砲', order: 'hold', anchor: { x: FORT.x, z: 23 }, facing: Math.PI, morale: 100, noRout: true, aggro: 30, seekRange: 60 });
    g.dmgMult = 0.3;
    for (const x of [FORT.x + 6, FORT.x + 18, FORT.x + 30]) {
      const z = 23, y = W.heightAt(x, z) + W.waterDepthAt(x, z) + 0.05;
      const mesh = kobune(x, y, z, Math.PI / 2, 7); rt.scene.add(mesh);   // 舳先を堤に沿って東西へ
      const us = rt.army.spawn(g, [0, 1, 2].map((i) => ({ type: 'gun', n: 1, o: { ...KIMURA, x: x - 1.6 + i * 1.6, z } })));
      us.forEach((u, i) => { u.pos.set(x - 1.6 + i * 1.6, y + 0.1, z); u.perch = { x: u.pos.x, y: u.pos.y, z: u.pos.z }; u.k09Boat = { dx: -1.6 + i * 1.6, y: u.pos.y }; u.mesh.position.copy(u.pos); });
      F.boats.push({ mesh, us });
    }
  },

  // 渋江政光の討死（史実：重成の反撃の中で鉄砲に当たる）
  shibueFalls(rt) {
    const F = rt.flags;
    if (F.shibueFell && !K09_SH_OFF) return;   // 12/27 二度は呼ばない（③の波と④の始めの拾いの両方から来る）
    F.shibueFell = true;
    const u = F.shibue && F.shibue.units.find((q) => q.alive && q.type === 'busho');
    // 共通の「味方の大将が討たれた」は札と重なり、八秒おきに四度出ていた（流しの刻 224〜248）。知らせを止め、組の頭を失った印も消す
    if (u) { sfx('gun', 0.9); F.quiet = true; u.invuln = false; u.hp = 0; rt.army.kill(u, null); if (u.alive) rt.army.kill(u, null); F.quiet = false; F.shibue.commanderLostAt = undefined;
      // 見出しは本人の目の前の出来事として直に出す（共通の見出しは見届けの判じで使番の運びに替わり、その声も言い直しとして止めているので、何も出ずに渋江が消えていた。二2）
      rt._bannerT = rt.t; rt.flags.shibueBannerT = rt.t; rt.hud.banner('渋江政光、討死', '佐竹の先手が崩れる'); }
    // 史実：渋江の討死で佐竹の先手が崩れる。渋江の組は東へ下がり、梅津の隊と自分の組だけで堤に残る
    //   （崩れの印にすると、共通の「味方の隊が崩れた」が札の後に八秒おきに四度出た。組は崩さず、東の堤へ引かせる）
    // ④の sendFriends が後退した組を再び前線へ送らないよう、以後の進軍から外す。
    if (F.shibue) {
      const g = F.shibue;
      // 「待て」では近くの敵へ十歩まで斬りかかる共通処理が優先され、退く下知にならなかった。
      // 隊の要を瞬時に飛ばさず、敵に向き合ったまま東の堤へ引く。
      g.k09Withdrawn = true; g.order = 'retreat'; g.aggro = 2;
      g.dest = { x: KEEP.x + 90, z: 0 }; g.facing = WESTWARD;
      // 退く下知で撃ちかけと古い接近先を捨て、共通の加勢でも前線へ戻さない。
      g.retreatOnly = true; g.fire = false; g.focus = null; g.path = null;
      g.keepMoveOrder = false; g.marching = false;
      for (const q of g.units) if (q.alive) {
        q.target = null; q.watch = null; q.moveTo = null; q.atk = null; q.swing = null; q.bind = null;
        q.charging = false; q.aiT = 0;
      }
      // 12/27 03:30 UTC クラウド今福の持ち主（act --mobile 0302・0308・0308-2 の三本とも「渋江政光の組 十二〜十五人が (-122,0) で敵を前に二十秒止まる・型=持ち場で待つ」）：
      //   退いた後も aggro 2 のままで、東の堤に着いてから寄って来た豊臣の兵を前にして刃を上げずに立っていた。着いたら aggro を八に戻し、十歩内の敵だけは受けて斬る
      //   （前線へは戻さない＝k09Withdrawn・retreatOnly はそのまま。数・強さは同じ。?k1227sb=0 で前）
      const K1227SB = !(typeof location !== 'undefined' && /[?&]k1227sb=0\b/.test(location.search));
      g.onArrive = (group) => { group.order = 'hold'; group.dest = null; if (K1227SB) group.aggro = 8; };
    }
    rt.after(3.2, () => rt.say('梅津憲忠', '内膳殿の分まで踏みとどまれ！　ここを抜かれれば佐竹は終わりじゃ', 3.6));
  },

  // 木村重成の反撃を耐え抜いた → 上杉の加勢（必ず。鴫野から川を越えて来る）
  // 上杉の横撃（史実：鴫野の上杉・堀尾・榊原が大和川の中州から撃ちかけ、豊臣方は支えきれず退く）。③の終わりの六秒前に並ぶ（④の始まりでも呼ぶ。一度だけ）
  uesugi(rt) {
    const F = rt.flags;
    if (F.uesugi) return;
    F.uesugi = true;
    sfx('taiko', 1); sfx('horagai', 0.8);
    rt.banner('上杉の加勢', '鴫野の上杉勢が大和川の中州から撃ちかける');
    // 史実：上杉の横撃で豊臣方が退くのは午後四時過ぎ（冬の日の傾く頃）。一分ほどかけて西の城の方へ日が傾く
    rt.world.setTime('dusk');
    rt.say('足軽', '大和川の中州に上杉の鉄砲じゃ！　竹に雀の旗が並んだ！', 3.6);
    // 川べりに伏せた豊臣の鉄砲衆は、中州からの横撃をまともに受けて先に退く（残ると、持ち場から離れた湿地の縁で
    //   いつまでも崩れず、③が三分近く延びて本人は立ち尽くした。描いて遊んで 236〜419 秒。二5）
    // 本隊も横撃を受けて退く。士気を三十まで下げるだけでは踏みとどまり、③が長引く場合がある。
    // ④で堤に残る殿は含めず、本人が持ち場を守った条件も requiredStage で残す。
    rt.after(6, () => {
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed &&
        /川べりの鉄砲衆|^(木村重成|後藤又兵衛)の(隊|二の手)$/.test(g.name || '')) {
        // 組頭が健在なら士気が零でも共通処理では崩れない。横撃を受けた退却の下知を明示する。
        g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee';
      }
    });
    // 加勢から九秒で又兵衛が負傷し、舟も退く。③が長引いても④への移行を待たない。
    // 史実：又兵衛は上杉の鉄砲の弾で脇腹に傷（左腕とも）。討たれはしない。舟は西へ漕ぎ戻る
    rt.after(9, () => {
      const g = rt.army.groups.find((q) => q.team === 1 && q.name === '後藤又兵衛の隊');
      const u = g && g.units.find((q) => q.alive && q.type === 'busho');
      if (u) { u.hp = Math.max(1, Math.round(u.hp * 0.6)); g.morale -= 30; rt.say('後藤又兵衛', '上杉の弾か……脇腹をやられた。構わぬ、退きながら撃て！', 3.6); }
      F.boatBack = true;
    });
    F.reinf = F.reinf || [];
    // 上杉は川を渡らず、水原親憲の鉄砲衆が南の大和川の中州（鴫野の側）に並んで川越しに横から撃つ（史実の横撃）。
    // 12/25 19:20 UTC クラウド今福の持ち主（台帳 16151・本物らしさ）：本物の兵の上限150（K1303・K1433 の味方の席）で出た時、中州の三組が将一人ずつ（POSLOG_X 1851：水原1・榊原1・堀尾1）
    //   になり、史実の川越しの横撃が三人の将に見えていた。上限の外（capKeep）で水原は六人・榊原と堀尾は三人まで出す（書いた人数・強さは同じ・据えて撃つだけで歩かない・?k1225mz=0 で前）
    const mzk = (n) => (K09_MZ_OFF ? {} : { capKeep: n });
    const mz = allyGroup(rt, { faction: 'tokugawa', name: '水原親憲の鉄砲衆', anchor: { x: KEEP.x - 6, z: 46 }, facing: Math.PI, width: 10, aggro: 4, seekRange: 70, order: 'hold', fixed: true, noRout: true, morale: 100, formation: 'line', ...mzk(6) },
      dress([busho('水原親憲', { invuln: true }), uS(3), uG(14)], UESUGI));
    // 史実：景勝の下の堀尾忠晴・榊原康勝も大和川の中州から横撃した。水原の東に並ぶ
    // 11/28 22:30 UTC クラウド今福の持ち主（K564）：水原・榊原・堀尾の三組（と佐竹の後備）を一コマで作ると spawn_scan で 93〜156ms の止まり。
    //   榊原・堀尾は 0.2 秒ずつずらして作る（中州に並ぶのは見た目に同じ）
    const perch = (g) => { for (const u of g.units) {
      const q = g.slotPos(u.slot, g.initial), y = rt.world.heightAt(q.x, q.z);
      u.pos.set(q.x, y, q.z); u.mesh.position.copy(u.pos);
      u.perch = { x: q.x, y, z: q.z };
    } g.k09Perch = { x: g.anchor.x, z: g.anchor.z }; F.reinf.push(g); };
    mz.mon = 'uesugi';
    // 中州の鉄砲衆は川を渡らない。fixed は隊の要を据えるだけで、兵の移動と押し合いは止まらず一点へ寄っていた（全戦の通し）。
    // 櫓の射手と同じ持ち場を各人に渡し、隊の列を保って川越しに撃たせる。
    perch(mz);
    rt.after(0.2, () => {
      const sk = allyGroup(rt, { faction: 'tokugawa', name: '榊原康勝の鉄砲衆', anchor: { x: KEEP.x + 18, z: 46 }, facing: Math.PI, width: 8, aggro: 4, seekRange: 70, order: 'hold', fixed: true, noRout: true, morale: 100, formation: 'line', ...mzk(3) },
        dress([busho('榊原康勝', { invuln: true }), uS(2), uG(10)], { flag: 'sakakibara', armor: 0x24221f }));
      sk.mon = 'sakakibara'; perch(sk);
    });
    rt.after(0.4, () => {
      const ho = allyGroup(rt, { faction: 'tokugawa', name: '堀尾忠晴の鉄砲衆', anchor: { x: KEEP.x + 40, z: 46 }, facing: Math.PI, width: 8, aggro: 4, seekRange: 70, order: 'hold', fixed: true, noRout: true, morale: 100, formation: 'line', ...mzk(3) },
        dress([busho('堀尾忠晴', { invuln: true }), uS(2), uG(10)], { flag: 'horio', armor: 0x24221f }));   // 堀尾の分銅の旗（textures の horio）
      ho.mon = 'horio'; perch(ho);
    });
  },

  reinforce(rt) {
    const F = rt.flags;
    F.step = 4; F.reinfT = rt.t; F.kills4 = rt.stats?.kills || 0;
    // 12/27 05:45 UTC クラウド今福の持ち主（act --mobile 0523：渋江政光の組が 492〜678秒 ord=attack のまま堤の西 (-174) に立ち、討死も退きも無かった）：
    //   根＝渋江の討死は③の持ち場の波（t 70）で出すが、共通の K1489（k1489_task.js）は本人が決めの数に届いて九十秒たつと波の残りを待たず③を閉じるので、
    //   本人の着きが遅い回は t 70 の波が来ないまま④へ移り、史実の討死（本と紙の①）が抜けていた。④の始めにまだなら、十二秒後に同じ討死を出す（数・強さは同じ・?k1227sf=0 で前）
    if (!F.shibueFell && !K09_SH_OFF) rt.after(12, () => { if (F.shibueFell || F.ending) return; rt.say('足軽', '渋江様が撃たれた！　渋江内膳様、お討死！', 3.4); this.shibueFalls(rt); });
    // ③の控え（taken）を解き、④は佐竹の組も殿へ押し出す。
    // 11/18 クラウド今福の持ち主：味方の列が本人より先に殿へ着いて討ち切り、本人の十歩内の敵が0〜2のまま④が四十秒で済む回があった（act POSLOG）。
    //   本人が砦の西口を出るか三十秒たつまで、佐竹の三組と二の備は控えたまま（本人が殿の先頭に当たる）。加勢の組は今まで通り出る
    for (const g of [F.satake, F.shibue, F.tomura]) if (g) g.stayFirm = false;   // ③だけの stayFirm を外す（12/25 ?k1225sf）
    F.holdFour = [F.satake, F.shibue, F.tomura, (F.reinf || [])[0]].filter(Boolean);
    for (const g of F.holdFour) g.stay = true;
    for (const g of (F.reinf || [])) if (!F.holdFour.includes(g)) g.stay = false;
    rt.player.treatWounds(0.6);
    this.uesugi(rt);
    // 須田長義は同じ時に鴫野の先手で大野治長の反撃を受けており、今福の堤には来ていない。堤を西へ上がるのは佐竹の後備
    // 佐竹の後備も上杉の三組と別のコマで作る（止まりを分ける）
    rt.after(0.6, () => {
      const su = allyGroup(rt, { faction: 'tokugawa', name: '佐竹の後備', anchor: { x: KEEP.x + 70, z: 0 }, facing: WESTWARD, width: 7, aggro: 8, speed: 3.4, morale: 90, formation: 'column', spawnPointOK: ON_DYKE, popOk: !K09_GS_OFF },
        dress([uS(4), uA(18), uG(6)], SATAKE).map(kasa));
      su.mon = 'satake'; su.order = 'move'; su.dest = { x: KEEP.x + 14, z: 0 };
      F.reinf.push(su);
    });

  },

  // 12/20 04:50 UTC クラウド今福の持ち主（act --mobile 0049-3 ★「761秒 号令『続け』で本人の組の七人が動かず・足の行き先 (-140,44)」・POSLOG_X 0430〜0443）：
  //   本人の組が減ると共通の regroupSquad が一番近い味方の組から兵を回すが、それが大和川の中州の上杉の鉄砲衆（櫓・舟と同じ持ち場 perch の兵）で、
  //   回された兵は持ち場を持ったまま中州 (-119,46) に据わり、続け・かかれの号令に一歩も動かなかった。持ち場に据えた兵の組・川向こうの布陣の表の塊からは回さない（?k1220sq=0 で前）
  noRegroupFrom: (rt, g) => !K09_SQ_OFF && (!!g._fjR || g.units.some((u) => u.alive && (u.perch || u.k09Boat))),

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 逆寄せの前に終幕へ入ると無敵と旗立てが先に始まり、刻限にも引っ掛かる。
    rt.tracker.main = true;
    // 12/12 13:10 UTC クラウド今福の持ち主（act --mobile 1259：任務を果たした時の命が二割を割ったまま逆寄せに入り、427 秒の始めで「退け」に締まった）：
    //   逆寄せに入る前に、組頭の「息を整えよ」と同じく命を七割まで持ち直す（?k1212wh=0 で前）
    if (!K09_WAVE_HEAL_OFF && !F.k09AwaitWave && rt.player?.u?.alive) { const pu = rt.player.u; if (pu.hp < pu.maxHp * 0.7) pu.hp = pu.maxHp * 0.7; }
    if (jikanHold(rt, {}, 13)) { F.k09AwaitWave = true; if (!K09_WAVE_GUARD_OFF && rt.player?.u) rt.player.u.dmgTakenK = 0.6; return; }
    if (rt.player?.u?.dmgTakenK === 0.6) rt.player.u.dmgTakenK = null;
    F.ending = true;
    rt.setPhase('end');
    rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '今福堤で踏みとどまった', pts: 40 }; }, '今福を保ち、豊臣方を退けた');
    rt.player.u.invuln = true;
    // 11/18 21:58 クラウド今福の持ち主（act POSLOG：締めで佐竹の二の備の要が東の (-16,0) へ飛び、堤の細道を引き返す列が一点に重なった・夜50-33 の386秒）：
    //   締めの間、味方の隊は今いる所で持ち場を固める（旗を立てる場面と合う。散らばったまま立つ）
    for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.routed && g.count > 0 && g.anchor) {
      const al = g.units.filter((u) => u.alive && !u.fleeing && !u.perch);
      if (!al.length) continue;
      g.anchor.x = al.reduce((s, u) => s + u.pos.x, 0) / al.length; g.anchor.z = al.reduce((s, u) => s + u.pos.z, 0) / al.length;
      g.order = 'hold'; g.dest = null; g.stay = true; g.onArrive = null;
    }
    rt.banner('豊臣方、退く', '佐竹勢は今福の堤を保った');   // 史料は「決着つかず・付城は築けず」。今福を取りきった言い方にしない
    // 殿まで退いた後の決着。これから堤を守る下知ではなく、城へ退く下知にする。
    rt.say('後藤又兵衛', '長門殿、城へ引かれよ。殿も退くぞ、仮橋を渡れ！', 4);
    // 締めは四秒半ほどで勝ちの札になるので、その前に（real_common の大河内の書き込み）
    rt.after(2.2, () => rt.say('梅津憲忠', '内膳殿を失うた……堤の上に、これだけ倒れるとは', 4));
    rt.finish({}, katame(rt, { at: KEEP }));   // 旗を立てて持ち場を固め、鴫野の鉄砲の音を聞かせてから勝ちの札（k09/katame.js）
  },

  lose: makeLose('堤の上で潰えた', '佐竹勢は今福から押し戻された', '堤が……！　皆、東へ退け！', '足軽'),

  update(rt, dt) {
    const F = rt.flags;
    KIT.backTick(rt);
    // 11/30 stall_kick 係 iMac（K659）：携帯の見なし（mem_budget --mobile 描かず）で 85〜135秒に本物の兵 280〜296（上限 250 越え・持ち場で待つ上杉の鉄砲の備・佐竹の旗本・行軍の列が残る）。
    //   見えない所で持ち場に待つ名の無い兵だけを外す（舟の鉄砲衆は舟ごと動くので外さない。パソコンと記憶の多い端末は今まで通り）
    if (F.marchG && !F.marchG.mon && !/[?&]mk1228mr=0\b/.test(globalThis.location?.search || '')) F.marchG.mon = 'satake';   // 行軍の列の隊旗も佐竹（文句表 今福4）
    // 1/02 クラウド今福の持ち主（act --mobile 描かず 0459 の POSLOG_X）：布陣の表の『上杉の鉄砲の備』（大和川の南・stayPut・noEngage）が、共通の all_out.js の既定の前進（sendFront）で
    //   111 秒から今福村 (29,-100)・堤 (-183,-2) へ送られ、大和川を渡れず川の中 (-29,43)〜(-33,38) を五百秒近く歩いた（せっかち bot ★★「隊列の崩れ」の頭 196）。
    //   史実の上杉は川を渡らず中州から撃つだけ＝今福村の備（K1219IE）と同じ histStay を一秒に一度付けて既定の前進から外す（数・持ち場は同じ。?k0102iu=0 で前）
    if (!K09_IU_OFF && (F._iuT = (F._iuT || 0) - dt) <= 0) { F._iuT = 1; for (const g of rt.army.groups) if (g._fjR && !g.histStay && g.team === 0 && /^上杉の鉄砲の備/.test(g.name || '')) { g.histStay = true; g.stayFirm = true; } }
    try { memCapK09(rt, dt, { cap: 250, skip: (g) => !!(F.boats && F.boats.some((b) => b.us[0]?.group === g)) }); } catch (e) { /* そのまま */ }
    k09MarchKeep(rt);
    if (!K09_HS_OFF) k09HataUnstick(rt, dt);
    // 舟の上の鉄砲に逃げの下知が出ると（段の総退き・共通の崩れ）、足場から堤へ一息に飛んだ（11/28 act bot：(-164,23)→(-164,14)）。
    //   舟の者は舟ごと漕ぎ戻るので、逃げは取り消して舟に乗せたまま撃つのを止める
    if (F.boats && F.boats.length) {
      // 共通の処理で舟の者の足場（perch）が外れると、堤の縁の押し戻し（WADE）で水の上から堤へ九歩飛んだ（11/28 跡の取り：(-174,23)→(-174,14)）。舟の上へ足場を戻す
      for (const b of F.boats) for (const u of b.us) if (u.alive && !u.perch && u.k09Boat) {
        u.perch = { x: b.mesh.position.x + u.k09Boat.dx, y: u.k09Boat.y, z: 23 }; u.pos.set(u.perch.x, u.perch.y, u.perch.z); u.warpedOnce = true; u.moveTo = null; if (u.mesh) u.mesh.position.copy(u.pos);
      }
      const bg = F.boats[0].us[0]?.group;
      // 11/28 22:03 act bot（2203）：的から外しても、佐竹の兵を狙った弾の流れが命5の本人に当たり（305秒・15）倒れた。命が三割を切った本人へは舟の弾を通さない
      const PU = rt.player?.u;
      // 12/19 19:15 UTC クラウド今福の持ち主（act --mobile 1859 の倒れ「512秒 逆寄せの波と斬り合う本人へ、西へ漕ぎ戻る舟の鉄砲が三十歩先から29・23 を撃ち、命六割→0」・act の声「何でやられたか分かるように」）：
      //   逆寄せ（k780 の波）の間は本人は目の前の波と斬り合う。目の外の舟の弾は本人へ通さない（舟は佐竹の組を撃つ。数・強さは同じ・?k1219bt=0 で前）
      const KJ = rt._k780j, waveOn = !K09_BT_OFF && !!KJ && !KJ.done && (!!KJ.wave || KJ.gap != null);
      // 12/24 08:20 UTC クラウド今福の持ち主（act bot --mobile 0811 の倒れ「483〜509秒 段 end・西へ漕ぎ戻る舟の鉄砲が背の三十〜四十歩から六発、命99→16」）：
      //   上杉の横撃で退く舟（boatBack）の弾も本人へは通さない（退く舟に背から撃たれて倒れるのは何でやられたか分からない・舟は佐竹の組を撃つ・?k1224bb=0 で前）
      const bbOn = !!F.boatBack && !/[?&]k1224bb=0/.test(globalThis.location?.search || '');
      if (bg) bg.dmgMultPlayer = PU && (waveOn || bbOn || PU.hp < PU.maxHp * 0.3) ? 0 : undefined;
      if (bg && (bg.routed || bg.order === 'flee')) {
        bg.routed = false; bg.order = 'hold'; bg.noRout = true; bg.fire = false; bg.noEngage = true; bg.focus = null; F.boatBack = true;
        for (const b of F.boats) for (const u of b.us) if (u.alive && u.perch) { u.fleeing = false; u.moveTo = null; u.target = null; u.pos.set(u.perch.x, u.perch.y, u.perch.z); u.mesh.position.copy(u.pos); }
      }
    }
    // 又兵衛の舟は上杉の横撃で西へ漕ぎ戻る（乗った鉄砲衆ごと。城の方の遠くで止まる）
    if (F.boatBack && F.boats && F.boats.length && F.boats[0].mesh.position.x > FORT.x - 110) {
      for (const b of F.boats) {
        b.mesh.position.x -= dt * 2.6;
        // 舟上で討たれた者も舟と一緒に退く。生存者だけを動かすと、屍が川の上に取り残される。
        for (const u of b.us) if (u.perch) { u.perch.x -= dt * 2.6; u.pos.x = u.perch.x; u.mesh.position.x = u.pos.x; }
      }
    }
    // 舟の上の鉄砲は共通の頭では的を選ばず、一発も撃たなかった（一3）。舟から堤の佐竹勢を一人ずつ狙い、弾込めを挟んで撃つ。
    // 又兵衛の「退きながら撃て」の下知どおり、西へ漕ぎ戻る間も射程内では撃つ。
    if (F.boats && !F.ending) for (const bt of F.boats) for (const u of bt.us) {
      // 舟の専用射撃も、離脱・組み合い・運搬・登りなどで戦えない兵には行わせない。
      // fireGun は生死だけを確かめるため、ここで戦える状態を確かめる。
      u.k09Shot = (u.k09Shot ?? 2 + Math.random() * 6) - dt;
      if (!u.alive || u.gone || u.noTarget || u.dying || u.woundOut || u.downed || u.rearWound || u.fleeing ||
        u.group?.routed || u.group?.noEngage || u.stagger > 0 || u.pinT > rt.army.time ||
        u.reload || u.atk || u.swing || u.bind || u.dragging || u.climb ||
        u.k09Shot > 0) continue;
      u.k09Shot = 7 + Math.random() * 4;
      // 専用射撃も共通の鉄砲と同じ射線の決まりに従う。近い相手が柵や味方に隠れていれば、撃てる別の相手を探す。
      const t = rt.army.nearestEnemy(u, 55, (o) => !o.isStruct && !o.noTarget && !o.gone && !o.fleeing &&
        !o.dying && !o.woundOut && !o.downed && !o.rearWound && Math.abs(o.pos.z) < WADE &&
        // 11/28 21:50 act bot（2146）：木村の反撃を凌いだ直後、深手（命22）で退く本人を舟の一発（24）が段の替わり目に討ち、達成の後に倒れて負け。
        //   舟の狙いは堤の佐竹勢。本人は命が三割を切ったら舟の的から外す（柵の木戸の三割の決まりと同じ）
        !(o.isPlayer && (o.hp < o.maxHp * 0.3 || (!K09_BT_OFF && rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)))) &&
        !rt.army.shotBlocked(u, o.pos) && !rt.army.hiddenBehind(u, o) && !rt.army.terrainBlocks(u.pos, o.pos) &&
        !rt.army.allyInLine(u, o, Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z)));
      if (t) {
        u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
        rt.army.fireGun(u, t);
        // 共通の射撃と同じく、不発でも弾込めを挟む。弾込め中・照準中に専用処理で重ねて撃たせない。
        rt.army.startReload(u);
      }
    }
    // 12/26 16:55 UTC クラウド今福の持ち主（act --mobile 1603 の残り・1648 POSLOG_X：続きの段 478〜788秒、戸村義国の組十二人が (-150,-3) の攻めの下知のまま三百秒立ち、本人は百歩西 (-240〜-267) で戦っていた）：
    //   続きの段の加勢は本人の八十歩内の組だけを選ぶ（tokugawa_more.js friendsNear）ので、③の要 (-154) に残った佐竹の三組は段の外に置き去りになり、堤の西へ押す本人の後ろに味方の列が無かった。
    //   17:15 同（1711 POSLOG_X）：続きの段の締め（k652m 'done'）の後も本人は堤の西で三百秒戦うのに、梅津・戸村の組が (-168〜-174) に残った→締めの後（F.ending）も同じく付ける（締めで update が返る前に置く）
    //   続きの段の間、本人の四十五歩より東に残った佐竹の三組は、本人の二十八歩東（後ろ）の堤の上へ控えのまま歩かせる（前に出て討ち取りを奪わない・数と強さは同じ・?k1226tf=0 で前）
    k09TfTick(rt, dt);
    if (F.ending) return;
    // 11/18 09:10 クラウド今福の持ち主（POSLOG 0903：④で殿が本人の前に踏みとどまっても、佐竹・上杉が百秒で26→2人に討ち切り、本人の④の討ち取り1〜4）：
    //   本人が④で四人討つまで（九十秒まで）は、殿は本人でない者からの傷を六割に（本人の一太刀はそのまま。数と強さは変えない）
    if (F.step === 4 && (F.rearT = (F.rearT || 0) - dt) <= 0) {
      F.rearT = 1;
      const cur = F.dp?.cur;
      const keep = cur?.s.kind === 'fight' && (rt.stats?.kills || 0) - (F.kills4 ?? 0) < 4 && rt.t - (cur.t0 ?? rt.t) < 90;
      for (const g of rt.army.groups) if (g.team === 1 && /^(木村重成|後藤又兵衛)の殿$/.test(g.name || '')) for (const u of g.units) u.takeNonPlayer = keep ? 0.6 : null;
    }
    // 12/05 08:55 クラウド今福の持ち主（act 0508：④の始め 268秒、木村重成の殿の鉄砲が本人の〇・六〜〇・九m で二発 25 ずつ撃って倒した。
    //   共通は三歩半に一秒いてから脇差を抜くので、その一秒に構え済みの筒が至近で放たれた）：④の殿の鉄砲は、本人が二歩半に入ったらその場で脇差を抜く（数と強さは同じ）
    if (F.step === 4 && (F.pbT = (F.pbT || 0) - dt) <= 0) {
      F.pbT = 0.2;
      const pu = rt.player?.u;
      if (pu?.alive) for (const g of rt.army.groups) if (g.team === 1 && /^(木村重成|後藤又兵衛)の殿$/.test(g.name || '')) for (const u of g.units) {
        if (!u.alive || u.type !== 'gun' || u.sidearm || u.fleeing || u.mounted || Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 2.5) continue;
        rt.army.drawSidearm(u); u.target = pu; u.watch = null;
      }
    }
    // 12/05 13:55 クラウド今福の持ち主（act bot --mobile 1344：411秒で達成・129人を無傷で討った＝「歯ごたえがない」★）：
    //   史実の重成の反撃は「鉄砲を揃えて」堤の佐竹勢を撃った。③④の間、18〜70歩の木村・後藤の鉄砲が二、三挺そろえて本人を間を置いて撃つ
    //   （数・強さは変えない。命が七割五分を切った時・五秒の内に傷を受けた時は撃たない＝斬り合いに重ねず、深手から退かせない。道明寺の hondaFire と同じ形）
    if ((F.step === 3 || F.step === 4) && F.dp?.on) kimuraVolley(rt, F, dt);
    // 11/18 クラウド今福の持ち主：②の守将（矢野正倫・飯田家貞）は act で毎回味方が討っていた（名のある将 本人0・味方2）。
    //   本人でない者からの傷を三割半に（本人の一太刀はそのまま）。一秒に一度、出た将に付ける
    // 11/19 04:15 クラウド今福の持ち主（act 0408 の数え：②の後半 146〜275秒、本人の六十歩内の敵が51→3人・三十〜六十歩は4→0人。守兵が討ち減ると堤の奥が空になる）：
    //   ②に入って七十秒、砦の西の堤の奥（六十歩先）に木村重成の先手（本物の侍二・足軽二十）を東向きに控えさせる。史実は砦が落ちた後に重成が城から寄せた。
    //   先手は持ち場から出ず（寄せは③）、③の木村重成の隊が同じ所に出た時に入れ替わる
    if (F.step === 2 && F.dp?.on) {
      if (F.k09S2T == null) F.k09S2T = rt.t;
      if (!F.k09Van && rt.t - F.k09S2T > 70) {
        F.k09Van = enemyGroup(rt, { faction: 'toyotomi', name: '木村重成の先手', fixed: true, anchor: { x: FORT.x - 60, z: 0 }, facing: Math.PI / 2, width: 6, aggro: 1, seekRange: 3, noRout: true, morale: 100, noAI: true },
          [{ type: 'samurai', n: 2, o: { ...KIMURA } }, { type: 'ashigaru', n: 20, o: { ...KIMURA } }]);
        F.k09Van.dmgMult = 0.2; F.k09Van.stay = true;   // 共通の②の寄せに引かれて砦へ駆け込み、佐竹に討たれていた（0414）。考えを止めて持ち場に立たせる
      }
      // 11/19 04:50 クラウド今福の持ち主（act 0442 の数え：②の後半 173〜285秒、本人の三十〜六十歩の敵 2〜11人。本人は柵の前 x−40 にいて、先手は百歩先）：
      //   先手の持ち場を本人の五十歩西に合わせて堤を寄せる（砦の西の柵の外 x−108 より東へは来ない。x−100 では西へ退く守兵を追う佐竹に十八→0人に討たれ、佐竹の侍がその先手へ寄って二十秒止まった）。本人でない者からの傷は一割半（三割では討ち切られた）（考えを止めた組で斬り返さない）
      if (F.k09Van && (F.k09VanT = (F.k09VanT || 0) - dt) <= 0) {
        F.k09VanT = 2;
        const pu = rt.player?.u;
        if (pu?.alive && F.k09Van.anchor) F.k09Van.anchor.x = Math.max(FORT.x - 60, Math.min(FORT.x - 30, pu.pos.x - 50));
        // 11/19 05:45 クラウド今福の持ち主：先手を十八→1人に減らしていたのは共通の遠くの押し合いの損耗（army_quality.js・takeNonPlayer を通らない）＝控えの先手はその損耗で消さない
        for (const o of F.k09Van.units) if (o.alive) { o.takeNonPlayer = 0.15; o.noQualityLoss = true; }
      }
      // 12/26 15:30 UTC クラウド今福の持ち主（act --mobile 1415 ★「315秒 木村重成の先手の足軽 (-116,-45) が行き先 (-144,-4) のまま二十秒止まる」）：
      //   共通の「見える所に湧かせない」（spawn_hide）が先手を今福村の川向こう（z−45）へずらし、先手は考えを止めた組（noAI）なので堤へ歩けず川に立ち続けた。
      //   湿地の縁より外の先手は、今も縁の席も画面の枠の外なら縁の内へ置き、映っていれば0.2秒に0.3歩ずつ縁へ寄せる（逆寄せの波の ?k1226wr と同じ手・数・強さは同じ・?k1226vw=0 で前）
      if (!K09_VW_OFF && F.k09Van && (F.k09VwT = (F.k09VwT || 0) - dt) <= 0) {
        F.k09VwT = 0.2;
        for (const o of F.k09Van.units) {
          if (!o.alive || o.gone || o.fleeing) continue;
          const az = Math.abs(o.pos.z); if (az <= WADE) continue;
          const hid = o.camHidden || o.mesh?.visible === false;
          if (hid && !inFrameSpot(rt, o.pos.x, o.pos.z, 3) && !inFrameSpot(rt, o.pos.x, Math.sign(o.pos.z) * (WADE - 1), 3)) {
            o.pos.z = Math.sign(o.pos.z) * (WADE - 1); o.pos.y = rt.world.heightAt(o.pos.x, o.pos.z); o._cpx = o.pos.x; o._cpz = o.pos.z; o.warpedOnce = true; o._groundReturn = null; if (o.mesh) o.mesh.position.copy(o.pos);
            F.k09VwN = (F.k09VwN || 0) + 1;
          } else {
            o.pos.z = Math.sign(o.pos.z) * Math.max(WADE, az - 0.3); if (o.mesh) o.mesh.position.z = o.pos.z;
            if (!hid) { o._groundCheckAt = rt.army.time + 0.5; o._groundReturn = null; }
          }
        }
      }
    }
    if (F.step >= 3 && F.k09Van && !F.k09VanGone && rt.army.groups.some((g) => g.team === 1 && g.name === '木村重成の隊' && g.count)) {
      F.k09VanGone = true; for (const o of F.k09Van.units) if (o.alive) rt.army.despawn(o);
    }
    // 12/19 23:25 UTC クラウド今福の持ち主（act --mobile 2317 ★「169秒 矢来の番手の足軽が (-116,-11) で行き先 (-108,-9)＝砦の南の物見櫓の脚・間に塀のまま二十秒」）：
    //   守将の櫓の脚の出し（下の k09TowerOut）は守将だけで、番手・守兵の足軽は櫓の脚へ寄って止まっていた。木戸が立つ間、櫓の脚の三歩半内の豊臣方の兵も堤の真ん中の側へ出す（?k1219tw=0 で前）
    // 12/26 08:10 UTC クラウド今福の持ち主（act --mobile 0717 の見つけ「172秒 矢野正倫の守兵の足軽 (-118,11) が行き先 (-102,11)・間に塀のまま二十秒」三本に一回）：
    //   (-118,11) は木戸の破れた後の南北の櫓の脚（FORT.x+8, ±9）の脇で、矢来（FORT.x+12）から五・二歩＝下の口への寄せ（五歩内）の外。櫓の脚の出しも木戸の破れる前だけだった。
    //   木戸の破れた後も②の間は櫓の脚の出しを続け、口への寄せの帯を守兵・番手は七歩に（数・強さ・的は同じ・?k1226fb=0 で前）
    if (!K09_TW_OFF && F.step === 2 && (F.gatesDownT == null || !K09_FB_OFF) && (F.twT = (F.twT || 0) - dt) <= 0) {
      F.twT = 1;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && u.type !== 'busho' && !u.perch && !u.k09Boat && !u.fleeing && Math.abs(u.pos.z) > 5 && Math.hypot(u.pos.x - (FORT.x + 8), u.pos.z - Math.sign(u.pos.z) * 9) < 3.5 &&
        (F.gatesDownT == null || u.moveTo && !(u.target?.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3))) {
        // 12/27 14:00 UTC クラウド今福の持ち主（act --mobile 1108-3 ★「160秒 飯田家貞の守兵の足軽 (-118,11) が行き先 (-99,9)・間に塀のまま二十秒・速0」）：
        //   (-118,11) は櫓 (FORT.x+8, 9) の外側。出す先 (FORT.x+4, 2.5) への真っすぐの道が櫓の柱と板囲いを抜けるので、兵は櫓の外壁に当たって止まっていた。
        //   櫓の外側（|z|>9.6）の兵は、まず櫓の外を西へ回る（|z|12.2 へ出て FORT.x+4 へ・act 1357 で |z|11 は板囲いに擦れて止まった）。数・強さ・的は同じ・?k1227tw=0 で前
        const out = !K09_TW2_OFF && Math.abs(u.pos.z) > 9.6 && u.pos.x > FORT.x + 5.4;
        const at = u.k09TowerOut || (u.k09TowerOut = { x: 0, y: 0, z: 0 }); at.x = FORT.x + 4; at.y = u.pos.y; at.z = Math.sign(u.pos.z) * (out ? Math.max(12.2, Math.abs(u.pos.z)) : 2.5);
        u.target = null; u.moveTo = at; u.aiT = Math.max(u.aiT || 0, 1.2);
      }
    }
    if (F.step === 2 && (F.leadT = (F.leadT || 0) - dt) <= 0) {
      F.leadT = 1;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && u.type === 'busho' && /矢野正倫|飯田家貞/.test(u.name || '')) {
        u.takeNonPlayer = u.target && u.target === rt.player?.u ? 0.15 : 0.35;   // 本人へ打ちかかる途中は一割半
        // 木戸が倒れて三十秒の後は、毎秒本人へ向け直す（四秒ごとだと、間に近くの佐竹の兵へ向き直って斬り合い、そこで討たれた）
        const pu = rt.player?.u;
        if (pu?.alive && F.gatesDownT != null && rt.t - F.gatesDownT > 30 && pu.hp >= pu.maxHp * 0.5 && Math.hypot(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z) < 70) { u.target = pu; u.moveTo = null; u.aiT = Math.max(u.aiT || 0, 0.9); }   // 考え直しで近くの兵へ向き直らないよう一秒近く保つ
        // 12/05 クラウド今福の持ち主（act POSLOG 0549：守将の矢野が砦の東の矢来の外、北の縁の袋 (-59,-13) に入り、砦の中の本人へ矢来越しに向いたまま
        //   221〜349秒の百三十秒立ち尽くし、②が294秒に延びた）：砦の矢来の線（FORT.x+12）を挟んで本人と分かれた守将は、倒れた木戸の口（堤の真ん中）を回って寄る
        const across = pu?.alive && (u.pos.x > FORT.x + 12) !== (pu.pos.x > FORT.x + 12) && Math.abs(u.pos.z) > 3;
        // 12/05 クラウド今福の持ち主（act POSLOG 0621：矢野が木戸の脇の櫓 (FORT.x+8,9) の脚に入り、本人が九歩でも届かず 166〜358秒動かず②が305秒）：
        //   櫓の脚の三歩半内の守将は、堤の真ん中の側へ出る（櫓に隠れて打ち合いを止めない）
        if (Math.abs(u.pos.z) > 5 && Math.hypot(u.pos.x - (FORT.x + 8), u.pos.z - Math.sign(u.pos.z) * 9) < 3.5) {
          const at = u.k09TowerOut || (u.k09TowerOut = { x: 0, y: 0, z: 0 }); at.x = FORT.x + 4; at.y = u.pos.y; at.z = Math.sign(u.pos.z) * 2.5;
          u.target = null; u.moveTo = at; u.aiT = Math.max(u.aiT || 0, 1.2);
        } else if (F.gatesDownT == null && u.target?.alive && u.target !== pu && !u.target.isStruct && (u.pos.x > FORT.x + 12) !== (u.target.pos.x > FORT.x + 12)) {
          // 12/05 09:00 クラウド今福の持ち主（act 0508：106秒 飯田家貞が砦の北の縁 (-93,-13) から、矢来の向こうの渋江の組 (-63,-15) へ寄ろうとして二十秒止まった）：
          //   木戸が立つ間、矢来の向こうの佐竹の兵を狙った守将は、矢来のこちら側の二十五歩内の佐竹へ向け直す。いなければ砦の真ん中へ戻る
          const side = u.pos.x > FORT.x + 12;
          const e = rt.army.nearestEnemy(u, 25, (o) => !o.isStruct && !o.fleeing && !o.noTarget && (o.pos.x > FORT.x + 12) === side);
          if (e) { u.target = e; u.moveTo = null; }
          else { const at = u.k09Inner || (u.k09Inner = { x: 0, y: 0, z: 0 }); at.x = side ? FORT.x + 16 : FORT.x + 2; at.y = u.pos.y; at.z = u.pos.z * 0.4; u.target = null; u.moveTo = at; }
          u.aiT = Math.max(u.aiT || 0, 1.2);
        } else if (across && u.target === pu) { const at = u.k09GateWay || (u.k09GateWay = { x: 0, y: 0, z: 0 }); at.x = FORT.x + 12 + (u.pos.x > FORT.x + 12 ? 3 : -3); at.y = u.pos.y; at.z = 0; u.target = null; u.moveTo = at; u.aiT = Math.max(u.aiT || 0, 1.2); }
        // 11/18 19:50 クラウド今福の持ち主（act 1804・1817・POSLOG 1828：守将が本人の三歩内まで来ても、本人は手前の守兵を突き続け、救いで味方が守将を討った）：
        //   名乗った守将が本人の十歩内に来たら、守将より本人に近い守兵（鉄砲・弓を除く）は狙いを解いて守将の後ろへ引くか近くの佐竹と斬り合い、本人と守将の打ち合いを空ける（数と強さは同じ）
        // 11/19 04:00 クラウド今福の持ち主（act 0350：命六割で柵の東の角 (-35,11) に退いた本人へ、三十秒後に向けた守将が残り、命が半分を切っても一太刀30を六つ浴びせて倒した（武将181・本人の突き0））：
        //   本人の命が半分を切ったら、本人へ向けた守将は狙いを解いて砦の方へ六歩引く（命が戻ればまた上で向け直す）
        if (pu?.alive && pu.hp < pu.maxHp * 0.5 && u.target === pu) {
          // 12/05：砦の矢来の東にいる守将は砦の真ん中へ引くと矢来に突き当たって北の縁の袋で止まった＝木戸の口の前へ引く
          const dx = (u.pos.x > FORT.x + 12 ? FORT.x + 15 : FORT.x) - u.pos.x, dz = -u.pos.z, L = Math.hypot(dx, dz) || 1;
          // 11/19 06:50 クラウド今福の持ち主（act 0644：204秒 矢野正倫が本人の脇で六秒なにもしない＝毎秒狙いを解かれて引く途中で立ち尽くした）：
          //   八歩内に佐竹の兵がいれば、その者と斬り合う（本人は狙わない）。いなければ砦の方へ六歩引く
          const ally = rt.army.nearestEnemy(u, 8, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget);
          if (ally) { u.target = ally; u.moveTo = null; }
          else { u.target = null; u.moveTo = { x: u.pos.x + dx / L * 6, y: u.pos.y, z: u.pos.z + dz / L * 6 }; }
          u.aiT = Math.max(u.aiT || 0, 2.5); u.takeNonPlayer = 0.35;
        }
        const dB = pu?.alive ? Math.hypot(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z) : 99;
        if (u.target === pu && dB < 10) for (const v of u.group?.units || []) {
          if (v === u || !v.alive || v.fleeing || v.type === 'gun' || v.type === 'bow' || v.perch) continue;
          const dv = Math.hypot(pu.pos.x - v.pos.x, pu.pos.z - v.pos.z);
          if (dv > dB + 1.5 || dv > 8) continue;
          const ax = u.pos.x - pu.pos.x, az = u.pos.z - pu.pos.z, al = Math.hypot(ax, az) || 1;
          const side = (v.id ?? 0) % 2 ? 1 : -1;
          const at = v.k09Watch || (v.k09Watch = { x: 0, z: 0 });
          // 近くの佐竹の兵がいれば、その者と斬り合う（本人のそばで立ち尽くさない・act 1943 の200秒）。いなければ守将の後ろ四歩へ引く
          const ally = rt.army.nearestEnemy(v, 8, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget);
          if (ally) { v.target = ally; v.moveTo = null; }
          else { v.target = null; v.moveTo = localPoint(rt.army, v, at, u.pos.x + ax / al * 4 - az / al * side * 1.5, Math.max(-BANK + 1, Math.min(BANK - 1, u.pos.z + az / al * 4 + ax / al * side * 1.5))); }
          v.aiT = Math.max(v.aiT || 0, 1.2);
        }
      }
    }
    if (F.holdFour && F.step === 4) {
      const pp = rt.player && rt.player.u && rt.player.u.pos;
      if ((pp && pp.x < FORT.x - 14) || rt.t - F.reinfT > 30) { for (const g of F.holdFour) g.stay = false; F.holdFour = null; }
    }
    // 11/18 クラウド今福の持ち主（act bot「6分で4人・斬り合う相手が少なくて退屈」・味方の討ち取り146）：佐竹と上杉の列が寄せ手を先に討ち切っていた。
    //   ②からは本人の組でない味方の刃を半ばに（三木の出城と同じ。兵の数・敵の強さ・守りの硬さは変えない）。一秒に一度、後から出た組・共通が戻した値にも掛け直す
    if ((F.step || 0) >= 2 && (F.allyCutT = (F.allyCutT || 0) - dt) <= 0) {
      F.allyCutT = 1;
      // この戦は櫓の守りを独自に置いている。共通の物見櫓の守りが重なると、素の鉄砲で堤を撃ち続ける。
      for (const g of rt.army.groups) if (g.team === 1 && !g.k09PerchRemoved && g.name === '物見櫓の守り') {
        g.k09PerchRemoved = true;
        for (const u of g.units) if (u.alive) rt.army.despawn(u);
      }
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.civ || g._idleAid) continue;
        if (g.dmgMult !== g.k09Cut) { g.dmgMult = (g.dmgMult ?? 1) * 0.5; g.k09Cut = g.dmgMult; }
      }
      // 11/18 10時 クラウド今福の持ち主（act bot「6分で36人・ちょっと簡単すぎる」・受けた傷 侍0・足軽0＝K360⑦）：
      //   守兵・木村・後藤の刃は 0.19〜0.25 で、受けた一撃の一割二分は一にも届かなかった。本人に当たる時だけ 0.55 に（味方との斬り合いの重さは変えない・鉄砲の組は除く）
      for (const g of rt.army.groups) {
        // 櫓の守り（鉄砲二・弓一）も除く：名に「鉄砲」が無く 0.55 が付き、弾は本人へ 0.55/0.3＝一倍八割増しで当たっていた（army_ranged の playerDamageScale。十二3 の「段の敵と同じ重さ」に背く）
        if (g.team !== 1 || g.civ || g.dmgMultPlayer != null || /鉄砲|櫓/.test(g.name || '')) continue;
        if ((g.dmgMult ?? 1) <= 0.3) { g.dmgMultPlayer = 0.55; g.dmgMultPlayerMelee = true; }   // 組の中の鉄砲の弾は前の重さのまま（act 1700：守兵の鉄砲の一発35で命64→②の百秒を避け続けた）
        // 12/23 10:15 UTC クラウド今福の持ち主（act --mobile 0944-1 ★★「333秒で倒れた・最後の一撃は『遠くの備』の侍の四十五」）：共通の遠くの備（depth_real・wide_field が軽い兵から立てる本物の組）は
        //   素の重さのまま本人を斬り、木村・後藤の侍（三十）より重かった。本人に当たる時だけ段の寄せ手と同じ五割五分に（味方との斬り合いの重さは変えない・?k1223far=0 で前）
        // 12/25 23:20 UTC クラウド今福の持ち主（act --mobile 2304 ★★「272秒で倒れた・最後の一撃は『遠くの備』の鉄砲の三十五（十四m）」）：遠くの備の鉄砲の弾は
        //   刃だけの五割五分が効かず素の重さ（三十五）で、③の川べりの鉄砲衆（二十四〜二十九）より重かった。本人に当たる弾だけ七割五分に（味方への弾・数・強さは同じ・?k1225fg=0 で前）
        else if (!K09_FAR_OFF && g.name === '遠くの備') { g.dmgMultPlayer = 0.55; g.dmgMultPlayerMelee = true; if (!K09_FARGUN_OFF) g.gunMultPlayer = 0.75; }
      }
      // 11/19 01:50 クラウド今福の持ち主（act 0143「6分で81人・簡単すぎる」・受けた傷 鉄砲35・弓14・刃0）：③④の木村・後藤の隊は本人の刃を一度も当てなかった。
      //   ③からは寄せ手の刃を本人に当たる時だけ七割五分に・侍と武将は本人の軽い突きで振りを止めない（八王子と同じ u.poiseVsP）。②の柵の角の倒れ（0057）は触らない
      if (F.step >= 3) for (const g of rt.army.groups) {
        if (g.team !== 1 || g.civ || g.k09Hard || /鉄砲|櫓|弓/.test(g.name || '')) continue;
        g.k09Hard = true;
        // 討てない木村・後藤の馬上の一撃は前の重さのまま（0153：重成の馬の三十を三つで倒れた）
        //   組の侍だけは軽い突きで振りを止めない（木村・後藤の隊は③の寄せ手の大半＝外したままでは③の侍が本人に一度も振り切れない）
        if ((g.units || []).some((u) => u.invuln || u.mustLive)) { for (const u of g.units || []) if (u.type === 'samurai') u.poiseVsP = true; continue; }
        if (g.dmgMultPlayerMelee || g.dmgMultPlayer == null) { g.dmgMultPlayer = Math.max(g.dmgMultPlayer ?? 0, 0.75); g.dmgMultPlayerMelee = true; }
        for (const u of g.units || []) if (u.type === 'busho' || u.type === 'samurai') u.poiseVsP = true;
      }
    }
    // 11/19 02:05 クラウド今福の持ち主：0.75 にしても act 0158〜0202 の三回とも③④で刃の傷0（討ち取り50〜60）。本人の三〜四歩内の寄せ手は味方と斬り合っていて本人を見ない。
    //   鴫野の huntTurn と同じ形で、③④の間・本人の命が六割半以上の時だけ、半秒に一度、味方と斬り合う近い二人（脇と背を先・侍を先）を本人へ振り向かせる。数・強さ・押し合いは変えない
    if (F.step >= 3 && !F.ending && (F.huntT = (F.huntT || 0) - dt) <= 0) {
      F.huntT = 0.5;
      const P = rt.player && rt.player.u;
      if (P && P.alive && P.hp >= P.maxHp * 0.65) {
        let a = null, ad = 99, b = null, bd = 99;
        for (const u of rt.army.units) {
          if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || u.downed || u.dying || u.atk || u.type === 'gun' || u.type === 'bow' || u.mounted || u.invuln) continue;
          if (u.target === P || !u.target || !u.target.alive || u.target.team !== P.team || u.group?.routed) continue;
          const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d0 = dx * dx + dz * dz;
          const side = (Math.sin(P.heading || 0) * dx + Math.cos(P.heading || 0) * dz) < 0.3 * Math.sqrt(d0);
          if (d0 >= (side ? 16 : 9)) continue;
          const d = d0 - (u.type === 'samurai' ? 2 : 0) - (side ? 8 : 0);
          if (d < ad) { b = a; bd = ad; a = u; ad = d; } else if (d < bd) { b = u; bd = d; }
        }
        for (const u of [a, b]) if (u) { u.target = P; u.aiT = 0; u.poiseVsP = true; }
      }
    }
    // 共通の「右の目標を全部果たしたら締める」は、③が済んで④の札が出るまでの合間に、済んだ③だけを見て勝ちにしていた
    // （④の殿を追い払わないうちに「合戦に勝利」。三3）。この戦は④が済んだ所で win が締める
    rt.goalsDoneT = 0;
    // 12/24 00:05 UTC クラウド今福の持ち主（act --mobile 2356 ★「363秒 崩れた部隊が、また戦っている」＝木村重成・後藤又兵衛の隊 号令 flee）：
    //   ③の寄せ手が退いた後も兵が本人を的に持ったまま斬りかかった。崩れた敵の組の兵は的を外して背を向けさせる（道明寺・信貴山と同じ型・?k1224rf=0 で前）
    if (!K09_RF2_OFF) for (const g of rt.army.groups) {
      // 12/24 12:30 UTC クラウド今福の持ち主（act --mobile 1117 ★「293秒 崩れた部隊が、また戦っている」＝③で波の前）：
      //   上の型は敵の組だけで、木村・後藤の寄せに崩れた味方（佐竹の先手・渋江の組）の兵が的を持ったまま斬り合っていた。
      //   本人の組でない味方の崩れた組も同じく背を向ける。死ぬまで斬り込む将（lastStand）はそのまま（?k1224ra=0 で前）
      if ((!g.routed && g.order !== 'flee') || g.isPlayerSquad || (g.team === rt.player.u.team && K09_RA_OFF) || !g.units?.length) continue;
      g.focus = null; g.onArrive = null;
      for (const u of g.units) {
        // 12/25 16:55 UTC クラウド今福の持ち主（act --mobile 1628 ★「329秒 崩れた部隊が、また戦っている」木村・後藤の隊 flee・2回）：
        //   死ぬまで斬り込む将（lastStand）は背を向けないので、逃げる兵が共通の一人ずつの立て直し（army_morale.js squadRally）でその将の所に集まって背を戻し、
        //   次のコマにここで外すまで一コマ斬りかかっていた。崩れた組の逃げる兵は立て直しの数えを毎コマ消す（?k1225rs=0 で前）
        if (!K09_RS_OFF && u.alive && u.fleeing) { u.squadRallySince = null; u.squadRallyTo = null; }
        if (!u.alive || u.isPlayer || (!K09_RA_OFF && u.lastStand) || (u.fleeing && !u.target && !u.atk && !u.swing)) continue;
        u.target = null; u.atk = null; u.swing = null; u.fleeing = true;
        if (!u.moraleFleeDir) u.moraleFleeDir = g.fleeDir || { x: -1, z: 0 };
      }
    }
    depthTick(rt, dt);
    // 12/25 10:20 UTC クラウド今福の持ち主（台帳 15072 の［未］★★③で本人の討ち取りが0〜2・act --mobile 1007 段3 討2）：
    //   taken が③の控え（梅津・渋江・戸村）を砦の東の半ば（KEEP.x+12）・二の備を KEEP.x+16 に留めても、共通の段の始め（b_depth.js の sendFriends 'hold'）が
    //   味方の組の要を段の印（砦の西口 KEEP.x）へ書き換え、控えが木村の寄せより先に西口へ出て、木村の隊 42人を二十秒で討ち尽くしていた（POSLOG 1010：292→313秒 42→13）。
    //   ③の間（F.step 3）は控えの要を毎コマ元の所へ戻す（stay・hold のまま。数と強さは同じ。④で解く・?k1225kp=0 で前）
    if (!K09_KP_OFF && F.step === 3) {
      for (const g of [F.satake, F.shibue, F.tomura, ...(F.reinf || [])]) {
        const three = g === F.satake || g === F.shibue || g === F.tomura;
        if (!g || g.routed || !g.count || (three && !g.stay) || (g.k09Perch && !K09_PH_OFF) || (g.k09Withdrawn && !K09_SH_OFF)) continue;   // 中州の鉄砲衆の要は堤へ移さない（12/25 ?k1225ph）
        // 12/25 11:55 UTC クラウド今福の持ち主（台帳 15706 の［未］★★③の討ち 0〜3・POSLOG 1120 の 252〜341秒）：本人が砦の東 (-104〜-110) から西口へ向かう時、
        //   控えの三組が KEEP.x+12 に堤の幅いっぱいに並び、本人が百秒ほど西口へ出られなかった。本人がまだ控えより東にいる間は、控えの要を本人の八歩東（砦の東の端まで）へ下げ、
        //   本人が控えの線より西へ出たら元の KEEP.x+12 に戻す（数と強さは同じ・?k1225ke=0 で前）
        const pp = rt.player?.u?.alive ? rt.player.u.pos : null;
        const kx = three && !K09_KE_OFF && pp && pp.x > KEEP.x + 10 && Math.abs(pp.z) <= WADE ? Math.min(FORT.x + 10, Math.max(KEEP.x + 12, pp.x + 8)) : KEEP.x + (three ? 12 : 16);
        if (!three && g.order === 'move' && g.dest && Math.abs(g.dest.x - kx) < 2) continue;   // 二の備は東から歩いて来る間はそのまま（着いた後に共通の段の寄せが stay を外して西口へ出していた）
        // 1/02 11:10 UTC クラウド今福の持ち主（台帳 19995 の未・せっかち 1032 の戸村の崩れ 83：③の頭 156秒に要が砦の東 KEEP.x+12 へ一息に置き直され L36）：
        //   要が三歩より遠い時は置き直さず move の行き先で歩かせ（兵は要について列のまま来る）、着いてから hold・stay に（所・数・強さは同じ・?k0102kn=0 で前）
        const far = g.anchor ? Math.hypot(g.anchor.x - kx, g.anchor.z) : 0;
        if (!K09_KN_OFF && far > 3) {
          if (g.order !== 'move' || !g.dest || Math.abs(g.dest.x - kx) > 1 || Math.abs(g.dest.z) > 1 || !g.stay) { g.order = 'move'; g.dest = { x: kx, z: 0 }; g.onArrive = null; g.stay = true; }
          continue;
        }
        if (!g.anchor || Math.abs(g.anchor.x - kx) > 1 || Math.abs(g.anchor.z) > 1 || !g.stay || g.order !== 'hold') { g.anchor = { x: kx, z: 0 }; g.order = 'hold'; g.dest = null; g.onArrive = null; g.stay = true; }
      }
    }
    // 最終段が済むと、この呼び出しの中で締めに入る。続けて刻限の敗北を重ねない。
    // 12/19 22:10 UTC クラウド今福の持ち主（21:35 の残り［未］act --mobile 2116-2 ★「801秒 号令 follow の四人の足の行き先 (-114,45)＝大和川の北のまま動かない」）：
    //   締め（F.ending）に入ると下の堤の縁の寄せが止まり、本人の組の行き先が川向こうのまま残っていた。締めの間も本人の組の行き先は縁の内へ（?k1219ef=0 で前）
    if (F.ending) {
      if (!K09_EF_OFF && (F.efT = (F.efT || 0) - dt) <= 0) {
        F.efT = 0.2;
        for (const u of rt.army.units) {
          if (!u.alive || u.team !== 0 || !u.group?.isPlayerSquad || u.perch) continue;
          const mt = u.moveTo;
          if (mt && Math.abs(mt.z) > WADE) { if (mt.isVector3) u.moveTo = { x: mt.x, y: mt.y, z: Math.sign(mt.z) * (WADE - 1.5) }; else mt.z = Math.sign(mt.z) * (WADE - 1.5); }
        }
        for (const g of rt.army.groups) if (g.isPlayerSquad) { if (g.anchor && Math.abs(g.anchor.z) > WADE) g.anchor.z = Math.sign(g.anchor.z) * BANK; if (g.dest && Math.abs(g.dest.z) > WADE) g.dest.z = Math.sign(g.dest.z) * BANK; }
      }
      return;
    }
    // 史実：同じ日、大和川の向こうの鴫野では上杉と豊臣方（井上頼次・大野治長）が昼まで撃ち合っていた。川向うの遠い鉄砲の音を絶やさない
    if (F.begun && (F.step || 0) < 4) { F.farT = (F.farT ?? 6) - dt; if (F.farT <= 0) { F.farT = 9 + 8 * Math.random(); sfx('volleyFar', 0.18 + 0.12 * Math.random()); } }
    // 史実：上杉・堀尾・榊原の川越しの横撃に豊臣方は支えきれず城へ引いた（二の5：何もしなくても物語は進む）。
    // 加勢から四十秒を過ぎると、堤の上の豊臣方の気が少しずつ挫ける。本人が砦の西の堤で殿に当たる間は速く（一分ほどで崩れる）、
    // 殿と当たる前に全隊を退かせると、相手が消えて④を果たせなくなる。本人が戦いに入ってから退かせる（三3・④）
    const p = rt.player && rt.player.u && rt.player.u.pos;
    const rear = F.dp && F.dp.cur;
    // 11/18 07:55 クラウド今福の持ち主（POSLOG：本人が殿に当たったのは④の三十五秒目で、段の始めから三十秒を既に過ぎていたため気挫けがその場で始まり、
    //   十四秒で殿の半ばが逃げた＝本人の④の討ち取り0〜2）：気挫けは本人が殿に当たってから十五秒の後に始める
    if (F.step === 4 && rear && rear.engaged && rear.k09EngT == null) rear.k09EngT = rt.t;
    if (F.step === 4 && rear && rear.engaged && rt.t - rear.t0 >= 30 && rt.t - rear.k09EngT >= 15 && F.reinfT != null && rt.t - F.reinfT > 40) {
      const front = p && Math.abs(p.z) < 14 && p.x < FORT.x + 20 && p.x > FORT.x - 70;
      // 11/18 08:50 クラウド今福の持ち主（act 0747〜0752：④の本人の討ち取り0〜3・④が四十〜六十秒で済む）：
      //   本人が④で四人討つまでは、堤の前に立っても殿の気の挫けを半ばの速さに（殿が本人の前で踏みとどまる間をのばす。上の百五十秒の打ち切りはそのまま）
      const mine4 = (rt.stats?.kills || 0) - (F.kills4 ?? 0);
      F.press = (F.press || 0) + dt * (front ? (mine4 >= 4 ? 2 : 1) : 0.6);
      const cap = 100 - F.press;
      // 横撃で退くのは殿と反撃の隊。後から取って返す新手まで即座に崩さない。
      for (const g of rt.army.groups) if (g.team === 1 && !g.routed && g.count && /^(木村重成の(隊|二の手|殿)|後藤又兵衛の(隊|殿)|大和川べりの鉄砲衆|鯰江川べりの鉄砲衆)$/.test(g.name || '')) {
        // 本人が④で四人討つまで（九十秒・気の挫け七十まで）は、ここで殿の踏みとどまりを外さない（段の protect と同じ。外すと当たって数秒で崩れた＝POSLOG 0858）
        if (mine4 >= 4 || F.press >= 70 || rt.t - rear.t0 >= 90) g.noRout = false;
        g.morale = Math.min(g.morale, cap);
        // 生きた組頭がいる殿にも、押し返された時は城へ退く下知を出す。
        if (cap < 22) { g.routed = true; g.order = 'flee'; }
      }
    }
    // 主を失った馬は川の深みへ駆け込まない（川の中で横倒しにもがいていた。一8）。湿地の縁で堤の方へ向き直る
    if ((F.horseT = (F.horseT || 0) - dt) <= 0) {
      F.horseT = 0.4;
      // 討たれた主の馬は堤を駆け回らず、倒れた主のそばに留まる（乗り手の無い鞍付きの馬が堤を走っていた。BL7）
      for (const o of rt.army.looseHorses || []) { const hp = o.h && o.h.position; if (o.t > 1.2 && !o.tame) { o.tame = o.calm = true; o.spd = Math.min(o.spd || 1, 0.8); } if (hp && Math.abs(hp.z) > WADE) { hp.z = Math.sign(hp.z) * Math.max(WADE, Math.abs(hp.z) - 0.5); o.heading = hp.z > 0 ? Math.PI : 0; } }
      // 12/05 07:05 UTC クラウド今福の持ち主（台帳 06:33 の未「後藤の騎馬が川の中 |z|18〜20 から堤の縁 |z|13 へ一コマで跳ぶ」）：主を失った馬を縁（WADE）へ一度に置くと
      //   川の中から七歩跳んで見えた。0.4秒に半歩ずつ縁へ寄せる（向きは堤の方なので、そのまま歩いて上がる）
    }
    // 史料「通れるのは堤だけ」：堤の両脇の湿地の縁（WADE）より外へは誰も出ない。退く豊臣方は西の仮橋（片原町の方）へ。
    //   描いて遊んで：④で本人と組が砦の西の鯰江川べりに脛まで入って八十秒立ち、豊臣方の殿は鯰江川の向こう岸の野を退いていた（一8・二1）
    // 12/20 00:55 UTC クラウド今福の持ち主（act --mobile 0040-3 ★「720秒 突撃の号令で組の三人が皆逃げ（士気0・頭無・敵との距離303m）」・2229-2 も同じ）：
    //   本人の組の者が属する味方の組が崩れると、組頭が討たれた組は共通の立て直し（rallyGroup は組頭が要る）に掛からず、敵の三百m 先でも逃げ続けた。
    //   本人の組の者がいる頭の無い味方の組は、崩れて十六秒たち、組の中ほどの四十五m 内に敵がいなければ、その場で立て直す（数・強さは同じ・?k1220rl=0 で前）
    // 12/23 09:55 UTC クラウド今福の持ち主（台帳 12329 の残り［未］②0049-1「509秒 突撃の号令で本人の組の四人が逃げ（士気250%・組は routed・頭無・敵11m）」）：
    //   上の立て直しは敵四十五m 内では掛けないので、士気が満ちたまま頭を失って崩れた組の者は、本人が「かかれ」「ついて来い」と呼んでも逃げ続けた。
    //   本人が号令（突撃・続け・集まれ・前進）を出した二秒の間は、士気が五十以上の頭の無い崩れた組を、敵が近くても十六秒を待たずにその場で立て直す。
    //   号令で組に置いた order・行き先はそのまま（hold へ戻さない）。数・強さは同じ・?k1223cr=0 で前
    const pc = rt.player;
    const lc = pc?.lastCmd;
    const cmdNow = !K09_CR_OFF && pc && ((lc && /^(attack|follow|gather|move)$/.test(lc.id) && rt.t - lc.t < 2) || (pc.unfitAttackSaid > rt.t + 6));
    if (!K09_RL_OFF && ((F.rlT = (F.rlT || 0) - dt) <= 0 || cmdNow)) {
      F.rlT = 1;
      for (const s of rt.squad || []) {
        const g = s?.group;
        if (!g || !s.alive || !s.fleeing || g.team !== 0 || !g.routed || g.isPlayerSquad || (g._k09Rl && !cmdNow) || (g.leader && g.leader.alive)) continue;
        if (g._routAt === undefined) g._routAt = rt.army.time;
        const byCmd = cmdNow && (g.morale || 0) >= 50 && !g.noRally;
        if (!byCmd && (g._k09Rl || rt.army.time - g._routAt < 16)) continue;
        const keep = g.units.filter((u) => u.alive && !u.isPlayer && !u.dropped && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget);
        if (!keep.length) continue;
        let cx = 0, cz = 0; for (const u of keep) { cx += u.pos.x; cz += u.pos.z; } cx /= keep.length; cz /= keep.length;
        if (!byCmd && rt.army.nearestEnemy(keep[0], 45, (o) => !o.fleeing && !o.isStruct && !o.noTarget && Math.hypot(o.pos.x - cx, o.pos.z - cz) < 45)) continue;
        g._k09Rl = true; g.routed = false; g.rallied = true; g.wavered = false; g.morale = Math.max(g.morale || 0, 42);
        if (!byCmd || g.order === 'flee') {
          g.order = 'hold'; g.focus = null;
          g.anchor = { x: cx, z: Math.max(-BANK, Math.min(BANK, cz)) }; g.marching = false; g.dest = null; g.path = null;
        }
        for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.fright = 0; u.aiT = 0.3 + Math.random() * 1.2; }
      }
    }
    // 12/25 20:30 UTC クラウド今福の持ち主（act --mobile 1938・1945 ★「号令『突撃』…組の多くが戦列を離れている」・POSLOG_X 2008：本人の組の崩れた組（routed・士気0〜3）の
    //   逃げる者は皆、崩れた時に得物を捨て（落）、共通の rallySquad は得物を持つ者（!u.dropped）しか集めないので、組が四百秒余り routed のまま百m 先へ逃げ続けた）：
    //   逃げて十二秒たった深手でない組の者で得物を捨てた者は脇差を抜く（共通の drawSidearm・手の骨の無い者は値だけ）。そうすれば共通の rallySquad が本人の後ろへ集める。
    //   深手で退いた者（woundOut）はそのまま。数・強さは同じ（脇差は槍より弱い）・?k1225ds=0 で前
    k09DsTick(rt, dt);
    if ((F.bankT = (F.bankT || 0) - dt) <= 0) {
      F.bankT = 0.2;
      // 12/19 18:00 UTC クラウド今福の持ち主（台帳 11730・11750 の残り［未］★★「451秒 佐竹の後備 10人 (-119,10) 行き先1m・持ち場10」「406秒 佐竹の後備 15人 (-145,-7)」で一点に重なる）：
      //   着いた持ち場で皆の行き先が同じ一点になり、共通の散らしの六秒後にまた戻っていた。逆寄せの波と同じ渦の席へ三秒ごとに寄せ、一人ずつの行き先もその席へ（数・強さは同じ・?k1219sp=0 で前）
      // 12/19 19:10 UTC クラウド今福の持ち主（18:15 の残り［未］act 1808 ★★「141秒 敵の飯田家貞の守兵 35人（軽い兵32）が (-126,-10) で一点に重なる・行き先12m」）：
      //   砦の守兵（矢野・飯田）も堤の組＝同じ渦の席へ（数・強さ・持ち場は同じ・?k1219gd=0 で前）
      if (!K09_SP_OFF && (F.spT = (F.spT || 0) - 0.2) <= 0) { F.spT = 3; for (const g of rt.army.groups) if ((g.team === 0 ? !g.isPlayerSquad : !K09_GD_OFF && /^(矢野正倫|飯田家貞)の守兵$/.test(g.name || '')) && !g._fjR && !g.routed && g.count >= 5 && !/舟/.test(g.name || '')) k09Spread(rt, g, true); }
      // 12/25 19:00 UTC クラウド今福の持ち主（act --mobile 1635 ★「663秒 水原親憲の鉄砲衆 14人 (-140,28) で一点に重なる perch5」・POSLOG_X 1843）：
      //   中州の上杉・榊原・堀尾の鉄砲衆の要が③の控えの寄せ（KEEP.x+16,0）と共通の寄せで堤へ動かされ（1843：水原 (-132,25)・榊原と堀尾 (-119,0)）、
      //   後から組に入った持ち場の無い兵は川の向こうの持ち場へ歩いて縁の寄せと釣り合い、川の中の一点に重なっていた。
      //   中州の組の要は置いた所に留め、持ち場の無い兵は見えない間だけ中州の持ち場へ置いて据える（見える者は動かさない。数と強さは同じ・?k1225ph=0 で前）
      if (!K09_PH_OFF) for (const g of F.reinf || []) {
        const h = g && g.k09Perch;
        if (!h || !g.count) continue;
        if (g.anchor && (g.anchor.x !== h.x || g.anchor.z !== h.z)) { g.anchor.x = h.x; g.anchor.z = h.z; }
        for (const u of g.units) {
          if (!u.alive || u.perch || u.fleeing || u.isPlayer || u.downed || u.dying || u.woundOut || u.dragging || !(u.camHidden || u.mesh?.visible === false)) continue;
          const q = g.slotPos(u.slot, g.initial);
          if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z)) continue;
          const y = rt.world.heightAt(q.x, q.z);
          u.pos.set(q.x, y, q.z); u.perch = { x: q.x, y, z: q.z }; u.moveTo = null; u._cpx = q.x; u._cpz = q.z; u.warpedOnce = true; u._groundReturn = null;
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
      }
      const P0 = rt.player?.u?.alive ? rt.player.u.pos : null;
      for (const u of rt.army.units) {
        if (!u.alive || u.isStruct || u.perch || u.k09Boat) continue;
        // 中州（z 46）の上杉・堀尾・榊原の鉄砲衆は外す。川を渡りかけた者（z 32 まで）は堤の縁へ戻す
        const az = Math.abs(u.pos.z);
        // 11/29 クラウド今福の持ち主（act 0403「632秒 佐竹の二の備 十八人が (-107,40) の大和川の上で一点に重なって止まる」）：
        //   堤の組（布陣の表の川向こうの塊でない味方）は三十二歩より外へ出ても堤の縁へ戻す（軽い兵の要が川向こうの敵へ寄り、列ごと川の上へ置かれていた）
        const bankAlly = u.team === 0 && !u.group?._fjR;
        // 1/02 08:30 UTC クラウド今福の持ち主（act --mobile 0605 ★★「377秒 佐竹の後備 14人 (-121,9) で一点に重なる」・stackdbg 0642「572秒 佐竹の二の備 5人 (-117.5,8.3〜9.8)・持ち場 (-133,-5〜1)」）：
        //   根＝12/31 の共通の櫓の四面の当たり（props.js K1231YAG）で、木戸の脇の物見櫓（FORT.x+8, ±9・rot 90度）の板囲いが箱になり、梯子の上り口（東・|z−9|<0.48）から入った兵が
        //   西の持ち場へ歩くと西の板に当たって出られなかった（櫓の脚の出し k09TowerOut は②の敵だけ）。本人の上り口は塞がず、箱の中の兵（本人・櫓の上の守り・中の守りを除く）を
        //   0.3歩ずつ口へ出し、口の前一・六歩の帯に立つ兵は堤の真ん中の側へ0.3歩ずつ寄せて、櫓の脇を回らせる（数・強さ・持ち場は同じ・兵を消さない・?k0102tb=0 で前）
        if (!K09_TB_OFF && !u.isPlayer && !u._interiorGuard && az > 6.5 && az < 11.5) {
          const tz = Math.sign(u.pos.z) * 9, dx = u.pos.x - (FORT.x + 8), dz = u.pos.z - tz;
          if (Math.abs(dx) < 1.35 && Math.abs(dz) < 1.35) { u.pos.x += Math.min(0.3, 1.5 - dx); u.pos.z -= Math.sign(dz || 1) * Math.min(0.1, Math.abs(dz)); if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; } }
          else if (dx >= 1.35 && dx < 3 && Math.abs(dz) < 1.6) { const q = u.moveTo || u._farWant; if (q && q.x < FORT.x + 8) { u.pos.z -= Math.sign(u.pos.z) * Math.min(0.3, 1.6 + dz * Math.sign(u.pos.z)); if (u.mesh) u.mesh.position.z = u.pos.z; } }
        }
        // 11/29 06:25 クラウド今福の持ち主（act ★「兵が一息で飛んだ」：使番 (-55,43)→(-55,14)・後藤の殿の鉄砲 (-48,-29)→(-48,-13)）：
        //   遠く外れた者は一度に縁へ移さず、0.2秒に0.3歩ずつ縁へ寄せる（移動と重なっても一息に飛ばない）
        // 12/12 06:40 UTC クラウド今福の持ち主（act 0544「197秒 矢野正倫の守兵の足軽が鯰江川の向こう (-141,-46) に二十秒速0」）：
        //   砦の守兵（矢野・飯田）は堤と砦だけの者で、三十二歩より外へ追い出されても戻らず川向こうで立っていた。守兵は味方の堤の組と同じに縁へ戻す
        // 12/19 12:05 UTC クラウド今福の持ち主（act --mobile 1147-3 ★「319秒 矢来の番手の足軽が鯰江川の向こう (-140,-46) に行き先 (-134,-6) のまま二十秒速0・考え169秒前」）：
        //   矢来の番手も守兵と同じく堤と矢来だけの者で、川向こうへ押し出されても戻れず立っていた。番手も縁へ戻す（?k1219yb=0 で前）
        const bankFoe = u.team === 1 && (K09_YB_OFF ? /の守兵$/ : /の守兵$|^矢来の番手$|^(木村重成|後藤又兵衛)の殿$/).test(u.group?.name || '');
        // 12/12 10:15 UTC クラウド今福の持ち主（09:30 の未「矢野正倫の守兵 十人が鯰江川の上 (-117,-45) に百六十秒動かない」・POSLOG_X act 1009）：
        //   十人とも描かずの隠れ（camHidden・_formHid）で中州（|z|46・歩ける）の上に立ち、0.3 歩で川の深みへ出ると共通の recoverGround が十四m 内の中州へ歩いて戻していた。
        //   見えていない守兵は一息に縁の内へ置く（見えないので跳んで見えない・warpedOnce で飛びと数えない）。跨ぎの見張りの元（_cpx）も置いた所にする。使番など味方は今までどおり
        // 12/20 04:40 UTC クラウド今福の持ち主（act --mobile 0049-3 ★「761秒 号令『続け』で本人の組の七人が動かず・足の行き先 (-140,44)」・POSLOG_X 0430：
        //   崩れた本人の組の者が大和川を渡って中州 (-142,44) へ逃げ、縁への 0.3 歩の寄せと共通の recoverGround（中州へ戻す）が釣り合って、行き先 (-104,14) へ戻れなかった）：
        //   堤の組の味方（布陣の表の塊・中州の鉄砲衆〔perch〕でない）が |z| 縁+2 より外にいれば、見えない者は守兵と同じく縁の内へ置き、見える者は中州へ戻さず縁へ寄せ続ける（?k1220sq=0 で前）
        const sqOut = !K09_SQ_OFF && bankAlly && az > WADE + 2 && u.pos.x < 230 && !/舟/.test(u.group?.name || '');
        //   0434 の照らし：中州に残った者の行き先は退き場（moralePoint (-145,43)＝大和川の北）で、崩れたままの組の考えが毎度そこへ戻していた。堤の組の味方の退き場も縁の内へ
        const mpq = u.moralePoint;
        if (!K09_SQ_OFF && bankAlly && mpq && Math.abs(mpq.z) > WADE && u.pos.x < 230 && !/舟/.test(u.group?.name || '')) mpq.z = Math.sign(mpq.z) * (WADE - 1.5);
        if (sqOut && !(u.camHidden || u.mesh?.visible === false)) { u._groundCheckAt = rt.army.time + 0.5; u._groundReturn = null; }
        if (az > WADE + 2 && (bankFoe || sqOut) && u.pos.x < 230 && (u.camHidden || u.mesh?.visible === false)) { u.pos.z = Math.sign(u.pos.z) * (WADE - 1); u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u._cpx = u.pos.x; u._cpz = u.pos.z; u.warpedOnce = true; u._groundReturn = null; if (u.mesh) u.mesh.position.copy(u.pos); continue; }
        // 12/20 00:40 UTC クラウド今福の持ち主（act --mobile 0018-3 ★「取って返す新手の段 名の無い味方の侍 (-195,38) が行き先 (-180,6)＝堤の上のまま二十秒速0（軽い兵）」）：
        //   布陣の表の塊（_fjR）の兵は川を渡りかけても縁へ戻さず、行き先が堤の上でも川の中で止まっていた。行き先（一人の行き先・持ち場・組の行き先）が堤の上の味方は、
        //   |z|44 までの川の中からも縁へ寄せる（中州の上杉の鉄砲衆は perch で上で外れる・数と強さは同じ・?k1220fr=0 で前）
        const wIn = !K09_FR_OFF && u.team === 0 && az > WADE && az < 44 && !/舟/.test(u.group?.name || '') && [u.moveTo, u._farWant, u.group?.dest].some((q) => q && Math.abs(q.z) <= WADE + 1);
        if (az > WADE && (az < 32 || bankAlly || bankFoe || wIn) && u.pos.x < 230) { u.pos.z = Math.sign(u.pos.z) * Math.max(WADE, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z; }
        // 12/12 05:45 UTC クラウド今福の持ち主（act --mobile 0533・0538「梅津憲忠が行き先があるのに二十〜四十秒動かない」・POSLOG_X 三秒ごと）：
        //   一人ずつの行き先（moveTo）が川の中 (-205,-20)・(-159,-25)〜(-161,-31) にあり、上の寄せで縁へ戻されて縁で速0 のまま止まっていた。
        //   堤の兵（舟・布陣の表の塊でない）の一人の行き先が縁の外なら、縁の内へ置き直す（他の兵の位置を指す物は書き換えず新しく作り、それ以外はその物の z だけ直して moveTo === の照らしを保つ）
        // 12/12 08:55 UTC クラウド今福の持ち主（act 0651-2「味方の侍 (-188,-15) が行き先 (-186,-15) で二十秒速0」）：縁より一歩外に立つ味方は
        //   0.3 歩の寄せと行き先へ歩くのが釣り合って |z|14.5 を割らず、置き直しが効かなかった → 堤の組の味方（bankAlly）は立つ所に関わらず行き先を縁の内へ
        // 12/19 18:10 UTC クラウド今福の持ち主（act --mobile 1803 ★「630・696秒 号令 follow の七人が足の行き先 (-147,43)＝大和川の北のまま一人も動かない」・17:30 の残り［未］の (-96,45) と同じ形）：
        //   |z|40 より外の行き先は中州の上杉の鉄砲衆の為に外していたが、上杉の兵は perch で上の頭で外れる。堤の組の味方は |z|40 より外の行き先も縁の内へ（?k1219fw=0 で前）
        const mt = u.moveTo;
        if (mt && Math.abs(mt.z) > WADE && (Math.abs(mt.z) < 40 || (bankAlly && !K09_FW_OFF)) && !u.group?._fjR && !/舟/.test(u.group?.name || '') && (az <= WADE + 1 || bankAlly)) { if (mt.isVector3) u.moveTo = { x: mt.x, y: mt.y, z: Math.sign(mt.z) * (WADE - 1.5) }; else mt.z = Math.sign(mt.z) * (WADE - 1.5); }
        // 12/12 10:05 UTC クラウド今福の持ち主（act --mobile 0956 ★★「642秒 佐竹の後備 八人が (-138,8) で一点に重なって止まる・行き先29m・行き先の種類8」）：
        //   砦の裏の柵（FORT.x−14・|z| 5.5〜15.5 の当たりだけの柵 solidSeg）は共通の回り道（wallBetween は army.structs だけを見る）に入らず、
        //   柵の向こうの行き先へまっすぐ歩いた兵が柵に貼り付いていた。柵の線の五歩内で口（|z|<5.5）の外に立ち、行き先が柵の向こうの兵は、まず自分の側の口の前へ寄せる
        const mt2 = u.moveTo, rx = u.pos.x - REAR_FENCE_X;
        if (u.team === 0 && mt2 && Math.abs(rx) < 5 && az > 5 && az < WADE + 3 && (mt2.x - REAR_FENCE_X) * rx < 0 && !u.group?._fjR) { const gp = { x: REAR_FENCE_X + Math.sign(rx) * 1.4, y: u.pos.y, z: Math.sign(u.pos.z) * 3.2 }; u.moveTo = gp; GAP_TO.set(u, gp); }
        //   口の前に着いたら（|z|≦5）置いた行き先を外し、すぐ考え直させて元の行き先へ（口の前で立ち止まらない）。豊臣方の木村・後藤の寄せは筋書きの道（口）を通るので触らない
        // 12/12 11:55 UTC クラウド今福の持ち主（act 1146-2：退く佐竹の後備の二人が柵の西 (-139,11) で行き先 (-130,13) のまま百秒）：逃げの考えは毎コマ行き先を柵の向こうへ置き直すので、
        //   退く味方は柵の同じ側を0.3歩ずつ口（|z|3.2）へ寄せる（縁の寄せと同じ形）
        if (u.team === 0 && mt2 && (u.fleeing || u.group?.order === 'flee') && Math.abs(rx) < 5 && az > 5 && az < WADE + 3 && (mt2.x - REAR_FENCE_X) * rx < 0 && !u.group?._fjR) { u.pos.z = Math.sign(u.pos.z) * Math.max(3.2, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z; }
        // 12/20 00:50 UTC クラウド今福の持ち主（act --mobile 0031-1：続きの段「返して来た後藤の旗本を討て」で本人が裏の柵の東 (-137,-4) で四十秒打ち続け命100のまま、
        //   段の刻が切れて「持ち場の務めを果たせず」で負け）：続きの段で湧く豊臣の組（後藤の旗本・殿・木村への後詰・退き遅れた組）は本人へ真っすぐ寄り、
        //   裏の柵（|z|5.5〜）の西に貼り付いていた。柵の線の五歩内で口の外に立ち、柵の向こうに本人がいる者は、0.3歩ずつ口（|z|3.2）へ寄せる（数・強さは同じ・?k1220rf=0 で前）
        else if (!K09_RF_OFF && u.team === 1 && P0 && Math.abs(rx) < 5 && az > 5 && az < WADE + 3 && (P0.x - REAR_FENCE_X) * rx < 0 && K09_TAIL_RE.test(u.group?.name || '')) { u.pos.z = Math.sign(u.pos.z) * Math.max(3.2, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z; }
        // 12/23 22:15 UTC クラウド今福の持ち主（act --mobile 2157-1 ★★「562秒 戸村義国の組 14人（軽い兵12）が (-136,15) で一点に重なる・号令 attack・行き先18m」）：
        //   (-136,15) は砦の裏の柵の端。軽い兵は moveTo でなく持ち場（_farWant）へ歩くので、上の口への寄せ（moveTo だけを見る）に入らず、柵の端と縁の寄せの間に貼り付いていた。
        //   軽い味方も持ち場が柵の向こうなら、柵の同じ側を0.3歩ずつ口（|z|3.2）へ寄せる（数・強さ・持ち場は同じ・?k1223fw=0 で前）
        else if (!K09_FW2_OFF && u.team === 0 && (u.qualityAbstract || u.farSim) && u._farWant && !GAP_TO.has(u) && Math.abs(rx) < 5 && az > 5 && az < WADE + 3 && !u.group?._fjR &&
          Math.abs(u._farWant.x - REAR_FENCE_X) > 1 && (Math.abs(rx) < 0.8 || (u._farWant.x - REAR_FENCE_X) * rx < 0)) { u.pos.z = Math.sign(u.pos.z) * Math.max(3.2, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z; }
        // 12/24 16:20 UTC クラウド今福の持ち主（act --mobile 1422 ★★「567秒 戸村義国の組 10人が (-142,-9) で一点に重なる」・1616 も 516秒に同じ組が砦の裏で二十秒止まる）：
        //   (-142,-9) は裏の柵（FORT.x−14）の西・口の外。上の寄せは行き先（moveTo・持ち場）だけを見るので、行き先を持たず敵を的にして柵の向こうへ斬りかかる味方は柵に貼り付いていた。
        //   的が柵の向こうにいる味方も、柵の同じ側を0.3歩ずつ口（|z|3.2）へ寄せる（数・強さ・的は同じ・?k1224tf=0 で前）
        else if (!K09_TF_OFF && u.team === 0 && !u.moveTo && u.target?.pos && !GAP_TO.has(u) && Math.abs(rx) < 5 && az > 5 && az < WADE + 3 && !u.group?._fjR &&
          (u.target.pos.x - REAR_FENCE_X) * rx < 0) { u.pos.z = Math.sign(u.pos.z) * Math.max(3.2, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z; }
        else if (GAP_TO.has(u) && (az <= 5 || u.moveTo !== GAP_TO.get(u))) { if (u.moveTo === GAP_TO.get(u)) { u.moveTo = null; u.aiT = 0; } GAP_TO.delete(u); }
        // 12/19 22:25 UTC クラウド今福の持ち主（act --mobile 2205-3 ★「584秒 戸村義国（騎馬）が砦の矢来 (-105,12) で行き先 (-113,15)・間に塀のまま二十秒」）：
        //   木戸が破れた後も砦の矢来（FORT.x+12・|z| 3.4〜縁）は残り、向こうの行き先へまっすぐ寄った味方が矢来に貼り付いていた。裏の柵と同じく、まず破れた木戸の口の前へ寄せる（?k1219fg=0 で前）
        // 12/20 00:55 UTC クラウド今福の持ち主（act --mobile 0031-2 ★「矢来の番手の足軽 (-113,-11) が行き先 (-62,-10)・間に塀のまま二十秒速0」）：
        //   破れた木戸の口へ寄せる直しは味方だけで、本人を追って東へ出る番手・守兵は砦の矢来に貼り付いていた。番手・守兵も同じく口の前へ（?k1220fg=0 で前）
        if (!K09_FG_OFF && F.gatesDownT != null && !u.isPlayer && !u.group?._fjR && (u.team === 0 || !K09_FG2_OFF && u.team === 1 && /^(矢来の番手|(矢野正倫|飯田家貞)の守兵)$/.test(u.group?.name || ''))) {
          const mt3 = u.moveTo, fx = u.pos.x - (FORT.x + 12);
          if (mt3 && !FG_TO.has(u) && !(u.k09TowerOut && mt3 === u.k09TowerOut) && Math.abs(fx) < (u.team === 1 && !K09_FB_OFF ? 7 : 5) && az > 3.4 && az < WADE + 3 && (mt3.x - (FORT.x + 12)) * fx < 0) { const gp = { x: FORT.x + 12 + Math.sign(fx) * 1.6, y: u.pos.y, z: Math.sign(u.pos.z) * 1.4 }; u.moveTo = gp; FG_TO.set(u, gp); }
          else if (FG_TO.has(u) && (az <= 2.4 || u.moveTo !== FG_TO.get(u))) { if (u.moveTo === FG_TO.get(u)) { u.moveTo = null; u.aiT = 0; } FG_TO.delete(u); }
        }
        // 12/24 19:10 UTC クラウド今福の持ち主（act --mobile 1902 ★「155秒 矢野正倫の守兵の足軽 (-118,11) が行き先 (-100,14)・間に塀のまま二十秒」）：
        //   砦の木戸が破れる前は砦の矢来（FORT.x+12）は一続きの塀で、外の本人を追う守兵・番手の行き先が矢来の外に出て、塀の内で止まっていた。
        //   木戸の破れる前は、守兵・番手の行き先を矢来の内（一・六歩手前）に留め、塀越しに受ける（数・強さ・的は同じ・?k1224yk=0 で前）
        else if (!K09_YK_OFF && F.gatesDownT == null && u.team === 1 && !u.group?._fjR && u.moveTo && u.pos.x < FORT.x + 12 && u.pos.x > REAR_FENCE_X && az < WADE + 3 && u.moveTo.x > FORT.x + 10.4 &&
          /^(矢来の番手|(矢野正倫|飯田家貞)の守兵)$/.test(u.group?.name || '')) { const m4 = u.moveTo; u.moveTo = { x: FORT.x + 10.4, y: m4.y, z: m4.z }; }
      }
      for (const g of rt.army.groups) if (g.team === 0 && !g._fjR && !g.units.some((u) => u.perch)) {
        if (g.anchor && Math.abs(g.anchor.z) > WADE) g.anchor.z = Math.sign(g.anchor.z) * BANK;
        if (g.dest && Math.abs(g.dest.z) > WADE) g.dest.z = Math.sign(g.dest.z) * BANK;
      }
      // 12/12 05:40 UTC クラウド今福の持ち主（act --mobile 0506「161秒 飯田家貞の守兵 三十四人が (-121,-28) の鯰江川の上で一点に重なって止まる」）：
      //   豊臣方の組の持ち場・行き先が縁の外のままで、兵は川へ歩いては上の 0.3 歩の寄せで縁へ戻され、一点で揺れていた。堤の組（舟・布陣の表の塊でない）は豊臣方も縁の内へ
      for (const g of rt.army.groups) if (g.team === 1 && !g._fjR && !/舟/.test(g.name || '') && !g.units.some((u) => u.perch || u.k09Boat)) {
        // 12/19 12:15 UTC（act --mobile 1155-3 ★★「396秒 後藤又兵衛の殿 二十人が鯰江川の向こう (-142,-46) で一点に重なる・行き先7m」）：殿も堤で受け止める組＝持ち場・行き先を縁の内へ（?k1219yb=0 で前）
        const far = (K09_YB_OFF ? /の守兵$/ : /の守兵$|^(木村重成|後藤又兵衛)の殿$/).test(g.name || '') ? 1e9 : 32;
        if (g.anchor && Math.abs(g.anchor.z) > WADE && Math.abs(g.anchor.z) < far) g.anchor.z = Math.sign(g.anchor.z) * BANK;
        if (g.dest && Math.abs(g.dest.z) > WADE && Math.abs(g.dest.z) < far) g.dest.z = Math.sign(g.dest.z) * BANK;
      }
      if (p && Math.abs(p.z) > WADE) { p.z = Math.sign(p.z) * WADE; }
      for (const g of rt.army.groups) if (g.team === 1 && !/舟/.test(g.name || '')) g.fleeDir = { x: -1, z: 0 };
    }
    // 柵の木戸：本人が木戸の前に二秒いると、組の者と縄を掛けて引き倒す（柵の前で止まって撃たれ続けない）。砦の木戸は砦の段から。
    // 砦の段では味方の組も木戸に取り付き、八秒で引き倒す（本人が遅れても寄せが止まらない。二5）
    if ((F.gateScanT = (F.gateScanT || 0) - dt) <= 0) {
      F.gateScanT = 0.5;
      // 砦の段の味方の組は、次に残る木戸の前まで堤を歩いて寄せ、着いたら斬りかかる（「かかれ」の組は柵の向こうの敵を見ず、
      // 柵の東で立ち止まったまま砦へ寄せなかった。一5・九4）
      // 史実：矢野・飯田が討たれると、守兵は仮橋を外す間もなく片原町へ逃げた。将を失った守兵の組は崩れて西へ退く
      if (F.step === 2) for (const g of rt.army.groups) if (g.team === 1 && /の守兵$/.test(g.name || '') && g.count && !g.routed && !g.units.some((u) => u.alive && u.type === 'busho')) { g.noRout = false; g.morale = 0; }
      // 守兵も木戸の西の袖へ寄ると、柵越しの敵を追って止まる。櫓の柱を避けて堤へ戻し、開いた木戸から応戦させる。
      if (F.step === 2 && F.gate && !F.gate.alive) for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || !/^(矢野正倫|飯田家貞)の守兵$/.test(g.name || '')) continue;
        for (const u of g.units) {
          if (u.type === 'gun' || u.type === 'bow' || u.perch) continue;
          // 西の柵（砦から十四歩）の外へ押された守兵も、その場で中央へ戻して口を通す。
          if (Math.abs(u.pos.z) <= 4 || u.pos.x < FORT.x - 18 || u.pos.x > F.gate.seg[0]) { u.k09DefenderPass = false; continue; }
          if (!canPullGate(rt, u) || u.atk || u.swing) continue;
          if (u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < u.reach + 1 &&
            !rt.army.wallBetween(u.pos, u.team, u.target.pos, false)) continue;
          if (!u.k09DefenderPass && Math.abs(u.pos.z) <= BANK + 1) continue;
          u.k09DefenderPass = true;
          const at = u.k09DefenderPoint || (u.k09DefenderPoint = { x: 0, z: 0 });
          // 11/18 23:25 クラウド今福の持ち主（act 2309：101秒 矢野の守兵25人が行き先1m の内に重なり (-67,4) で止まった）：口の中の行き先を一人ずつ南北に三歩までばらす
          if (u.k09PassZ == null) u.k09PassZ = (Math.random() * 2 - 1) * 3;
          u.moveTo = localPoint(rt.army, u, at, Math.abs(u.pos.z) > 2 ? u.pos.x : FORT.x, u.k09PassZ);
          u.target = null; u.watch = null; u.aiT = Math.max(u.aiT, 0.6);
        }
      }
      // 柵の内に入れば、そこからは「かかれ」で守兵と斬り合う（歩かせたままにすると敵の中を素通りして討たれた）
      let nextGate = null;
      if (F.step === 2) {
        for (let i = (F.outer?.length || 0) - 1; i >= -1; i--) {
          const st = i < 0 ? F.gate : F.outer[i];
          if (st?.alive) { nextGate = st; break; }
        }
      }
      // 11/19 03:15 クラウド今福の持ち主（act 0244 三回：②の赤い▼は柵の奥の守兵の真ん中 (-76,0) を指し、本人が外の矢来の東 (-18〜-29) で百秒立ち、
      //   縦隊も本人の六歩東に控えたまま木戸が倒れなかった。「180秒で最も近づけたのは30m」）→ ②の間、▼は次に立つ木戸の東の口を指す（木戸が全部倒れたら前の通り守兵）
      if (F.step === 2) {
        const m = (rt.markers || []).find((q) => q.id === 'dp');
        if (m && !m.k09Gate) {
          const orig = m.pos; m.k09Gate = true;
          m.pos = () => { const p = orig(); const ng = F.step === 2 ? F.k09NextGate : null; return p && ng?.alive ? { x: ng.seg[0] + 1.5, z: 0 } : p; };
        }
      }
      F.k09NextGate = nextGate;
      // 12/19 13:30 UTC クラウド今福の持ち主（act --mobile 1312 ★★「154秒 印『木戸』に着いても六秒なにも起きない」）：本人は木戸の▼の八m 東 (-83,-4) で矢来の鉄砲を避けて止まり、
      //   縦隊は木戸の口へ寄せ始めていたが、二十m 内に敵も台詞も無かった。本人が立つ木戸の十二歩内に来たら、その木戸ごとに一度、梅津が縄を掛けよと呼ぶ（縦隊が口へ寄る合図・?k1219gc=0 で前）
      if (!K09_GS_SAY_OFF && nextGate && !nextGate.k09Said && rt.player?.u?.alive) {
        const pp = rt.player.u.pos, dx = pp.x - nextGate.seg[0];
        // 12/20 00:30 UTC クラウド今福の持ち主（act --mobile 2317 ★★「141秒 印『木戸』に着いても六秒なにも起きない」）：呼ぶ所が「十二歩東・堤の上」で、
        //   印（木戸の一歩半東）の十m 内に入る所と食い違い、堤の縁から寄ると呼びが早く出て着いた時に何も起きなかった。印の十m 内に入った時に呼ぶ（?k1220gc=0 で前）
        const near = K09_GC2_OFF ? dx > -2 && dx <= 12 && Math.abs(pp.z) < BANK + 2 : dx > -2 && Math.hypot(dx - 1.5, pp.z) <= 10;
        if (near) {
          nextGate.k09Said = true;
          rt.say('梅津憲忠', nextGate === F.gate ? '砦の木戸じゃ！　縄を掛けよ、皆で引き倒せ！' : '木戸に縄を掛けよ！　引き倒して押し通れ！', 2.6);
        }
      }
      // 本人が木戸から離れて動けない時は、縦隊の控えを解いて味方が木戸へ寄せる。
      if (F.step === 2 && nextGate && rt.player?.u?.alive) {
        const pp = rt.player.u.pos;
        if (F.k09WaitGate !== nextGate || F.k09WaitX == null || Math.hypot(pp.x - F.k09WaitX, pp.z - F.k09WaitZ) > 2) {
          F.k09WaitGate = nextGate; F.k09WaitX = pp.x; F.k09WaitZ = pp.z; F.k09WaitT = rt.t;
        }
      } else { F.k09WaitGate = null; F.k09WaitT = rt.t; }
      // 柵越しの突き（act 1544）：立つ木戸の内の兵は、柵の東の本人を半秒ごとに狙いから外す（共通の考えが近い本人を拾い直すため。櫓の上の射手は除く）
      if (nextGate && rt.player?.u?.alive && (F.fenceT = (F.fenceT || 0) - dt) <= 0) {
        F.fenceT = 0.5; const pu = rt.player.u, gx = nextGate.seg[0];
        if (pu.pos.x > gx) for (const g of rt.army.groups) if (g.team === 1 && g.count) for (const u of g.units)
          if (u.alive && u.target === pu && !u.perch && u.type !== 'gun' && u.type !== 'bow' && u.pos.x < gx + 0.5) {
            // 行き先を消すだけだと砦の内で一点に固まった（act 1618・飯田の守兵25人・106秒）。木戸の内の三〜七歩西へ、横に散って控える
            u.target = null; const at = u.k09FenceAt || (u.k09FenceAt = { x: 0, z: 0 }), sd = (u.id ?? 0) % 7;
            u.moveTo = localPoint(rt.army, u, at, gx - 3 - (sd % 3) * 2, Math.max(-BANK + 1.5, Math.min(BANK - 1.5, (sd - 3) * 1.6))); u.aiT = Math.max(u.aiT || 0, 1);
          }
      }
      // 11/18 クラウド11（今福の堤・本人が斬り合えない）：段②で本人が木戸の三十歩内まで来たら、矢野・飯田の守兵（足軽と侍）を
      //   本人へ打って出させる（数は同じ・守将は木戸の内に残る）。縦隊は上で本人の後ろに控えるので、先に味方に討たれない。四秒ごとに寄せ直す
      // 11/18 クラウド今福の持ち主（POSLOG）：③で西口の本人の二十五歩内に木村・後藤の兵が十五〜三十人いても、みな佐竹の組へ向かい、本人の命は百のまま討ち取り3〜5。
      //   ③も同じく、本人に近い五人を本人へ向ける（数と強さは変えない）
      const s3 = F.step === 3 && F.dp?.cur?.s.kind === 'hold';
      // 11/18 07:50 クラウド今福の持ち主（act 0742：④の殿の段 53秒で本人の討ち取り0・印「砦の西の堤」に着いて六秒なにも起きない）：
      //   ④も本人の四十五歩内の殿の近い三人を本人へ向ける（数と強さは変えない。殿は退きながら踏みとどまって打ちかかる）
      const s4 = F.step === 4 && F.dp?.cur?.s.kind === 'fight';
      if ((F.step === 2 || s3 || s4) && rt.player?.u?.alive && (F.sallyT = (F.sallyT || 0) - dt) <= 0) {
        F.sallyT = s4 ? 1.5 : 4;   // ④は短い（一分ほど）ので一秒半ごと
        const pp = rt.player.u.pos;
        const foeRe = s4 ? /^(木村重成|後藤又兵衛)の殿$/ : s3 ? /^(木村重成の(隊|二の手)|後藤又兵衛の隊)$/ : /^((矢野正倫|飯田家貞)の守兵|矢来の番手)$/;
        if (s3 || s4 ? true : Math.hypot(pp.x - FORT.x, pp.z - FORT.z) < 48) {   // 11/18 クラウド11：30 では砦の手前（x−30〜−52）で鉄砲に釘付けの本人へ誰も来ず、段②の百二十秒を討ち取り0で過ごした回（act 0437）
          // 一度に寄せるのは本人に近い五人まで（十一人が一度に寄ると、遊び手は囲まれて退くだけになった＝act bot が避けで四十秒離れた）
          const foot = [];
          for (const g of rt.army.groups) if (g.team === 1 && foeRe.test(g.name || '') && g.count && !g.routed)
            for (const u of g.units) if (u.alive && !u.fleeing && u.type !== 'busho' && u.type !== 'gun' && (!(s3 || s4) || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < (s4 ? 45 : 30))) {
              // 11/18 15:50 クラウド今福の持ち主（act 1544：外の柵の端 (-35,-13) で本人が四十秒、柵の内の守兵の槍に柵越しに突かれ 25 ずつ四つで倒れた・cloud-31 の (-36,12) も同じ）：
              //   まだ立つ木戸の西（柵の内）の守兵は、柵の東の本人へ向けない。向けていた者も解く（木戸が破れてから斬り合う）
              if (nextGate && pp.x > nextGate.seg[0] && u.pos.x < nextGate.seg[0] + 0.5) { if (u.target === rt.player.u) { u.target = null; u.moveTo = null; } continue; }
              // 11/19 08:10 クラウド今福の持ち主（act 0802：木戸が全部倒れた後の195〜255秒、本人が堤の外の湿地 (-45,10) に退き、
              //   守兵十二人が堤の外の矢来（倒れずに残る袖の外）越しに本人を狙って押し合い、六十秒どちらも当たらず討ち取り0）：
              //   本人との間に立つ矢来がある守兵は、本人を狙わずに堤の口（倒れた木戸の跡）を回って本人の側へ出る
              if (!s3 && !s4) {
                const fx = fenceBetween(rt, u.pos, pp);
                if (fx != null) {
                  if (u.target === rt.player.u) u.target = null;
                  u.moveTo = { x: fx + (pp.x > fx ? 2.5 : -2.5), y: u.pos.y, z: Math.max(-BANK + 1.5, Math.min(BANK - 1.5, pp.z)) };
                  u.aiT = Math.max(u.aiT || 0, 2);
                  continue;
                }
              }
              foot.push(u);
            }
          foot.sort((a, b) => Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) - Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z));
          // 本人の命が半分を切ったら追いを解く（退く背中を守兵が追い続け、突かずに倒れた＝act 203秒）
          if (rt.player.u.hp < rt.player.u.maxHp * 0.5) {
            for (const u of foot) if (u.target === rt.player.u) {
              u.target = null;
              // 11/19 07:00 クラウド今福の持ち主（act 0650：④の443秒 命9で東へ退く本人を、木村の殿の足軽が四十五歩追って467秒に討った）：
              //   ④の殿は命が半分を切った本人を追わず、六歩西へ退いて堤を引く（史実：殿は退きながら踏みとどまる。数と強さは同じ）
              if (s4) { u.moveTo = { x: u.pos.x - 6, y: u.pos.y, z: u.pos.z }; u.aiT = Math.max(u.aiT || 0, 2.5); }
              // 11/19 07:06 同じ持ち主（act 0658：③の394秒 後藤の侍が本人の脇で狙いを解かれ六秒なにもしない）：③は八歩内の佐竹の兵と斬り合う
              else if (s3) {
                const ally = rt.army.nearestEnemy(u, 8, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget);
                if (ally) { u.target = ally; u.moveTo = null; u.aiT = Math.max(u.aiT || 0, 2.5); }
              }
            }
            // 11/19 07:55 クラウド今福の持ち主（act 0748：③の287〜315秒 命2〜15で退く本人を、木村重成の隊の武将が一太刀30で討った。武将は foot から外れ、命の半ばの解きが効かなかった）：
            //   ③④の武将も、命が半分を切った本人への狙いを解き、八歩内の佐竹と斬り合う（いなければ六歩西へ退く。数と強さは同じ）
            if (s3 || s4) for (const g of rt.army.groups) if (g.team === 1 && foeRe.test(g.name || '') && g.count)
              for (const u of g.units) if (u.alive && u.type === 'busho' && u.target === rt.player.u) {
                const ally = rt.army.nearestEnemy(u, 8, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget);
                u.target = ally || null;
                u.moveTo = ally ? null : { x: u.pos.x - 6, y: u.pos.y, z: u.pos.z };
                u.aiT = Math.max(u.aiT || 0, 2.5);
              }
          }
          else for (const u of foot.slice(0, s3 || s4 ? 3 : 4)) { u.target = rt.player.u; u.moveTo = null; }
          // 12/05 19:50 クラウド今福の持ち主（act 1905：③の236秒 後藤又兵衛の隊の侍が本人の三歩半内で六秒なにもしない＝見0・押1。
          //   本人へ向ける三人から外れ、狙いも無いまま押し合いの中に立っていた）：③で本人の四歩内にいて狙いの無い者は、
          //   八歩内の佐竹の兵と斬り合う（いなければ三歩西へ退いて押し合いを抜ける。本人を狙う数は三人のまま・数と強さは同じ）
          if (s3) for (const u of foot) {
            if (u.target === rt.player.u || (u.target && u.target.alive) || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 4) continue;
            const ally = rt.army.nearestEnemy(u, 8, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget);
            if (ally) { u.target = ally; u.moveTo = null; }
            else u.moveTo = { x: u.pos.x - 3, y: u.pos.y, z: u.pos.z };
            u.aiT = Math.max(u.aiT || 0, 2);
          }
          // 11/18 16:50 クラウド今福の持ち主（POSLOG 1644：②の百九十秒で本人の討ち取り2・味方54。本人の二十五歩内に守兵二十〜三十人、
          //   本人へ向けた五人も寄る途中で縦隊に討たれ、残りの押し寄せに囲まれて避けるばかり）：②は本人へ向ける近い四人まで、
          //   その四人は本人でない者からの傷を三割に（④と同じ。数と強さは変えない）
          if (!s3 && !s4) foot.forEach((u, i) => { u.takeNonPlayer = i < 4 && u.target === rt.player.u ? 0.3 : u.takeNonPlayer === 0.3 ? null : u.takeNonPlayer; });
          // ④（act 0747・0749・0752：本人へ向けても、寄る途中で上杉の鉄砲と佐竹に討たれ④の討ち取り0〜3）：本人へ向かう殿の三人は、本人でない者からの傷を三割に
          //   POSLOG 08:26：本人が当たって十三秒で殿の二十一人が味方の手で討たれた（本人2）。本人の四十五歩内の殿は、本人でない者からの傷を半ばに
          if (s4) foot.forEach((u, i) => { u.takeNonPlayer = i < 3 && u.target === rt.player.u ? 0.3 : 0.5; });
          // 12/27 18:40 UTC クラウド今福の持ち主（act --mobile 1820×2 POSLOG_X：③の本人の討 4・3。本人の十五 m 内に味方の佐竹が七十人あまり詰み、
          //   木村の隊 17→3・後藤の隊 18→3 を三十秒で味方が討ち、本人は討一〜五）：③の本人の三十 m 内の波の兵は、本人へ向かう三人は本人でない者からの傷を三割、
          //   ほかは六割に（④と同じ形。数・強さ・本人への刃・湧きは同じ・?k1227s3=0 で前）
          // 12/27 20:50 UTC クラウド今福の持ち主（act --mobile 2033：③の本人の討5。s3 の後の六本で 15・13・11・18・11・5＝平均12・物差し17に届かず）：
          //   ほかの波の兵の味方からの傷を六割→五割に（④の殿と同じ値。数・強さ・本人への刃・湧きは同じ・?k1227s5=0 で六割）
          if (s3 && !K09_S3T_OFF) foot.forEach((u, i) => { u.takeNonPlayer = i < 3 && u.target === rt.player.u ? 0.3 : K09_S35_OFF ? 0.6 : 0.5; });
        }
        // 11/18 04:30 クラウド今福の持ち主（act 0422：矢野・飯田とも本人の二十五〜三十五歩先で、木戸の後七十五秒の救いにより味方が討った）：
        //   木戸が全部倒れて三十秒、守将は四十五歩内の本人へ自ら名乗って打ちかかる（本人の命が半分ある間だけ。数と強さは同じ）
        if (!s3 && !s4 && F.gatesDownT != null && rt.t - F.gatesDownT > 30 && rt.player.u.hp >= rt.player.u.maxHp * 0.5) {
          for (const g of rt.army.groups) if (g.team === 1 && foeRe.test(g.name || '') && g.count)
            for (const u of g.units) if (u.alive && u.type === 'busho' && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 70) { u.target = rt.player.u; u.moveTo = null; u.takeNonPlayer = 0.15; }
        }
      }
      // 11/18 05:55 クラウド今福の持ち主（POSLOG 三秒ごと：③の百秒、本人の三歩内に敵、本人を狙う五〜九人、命は百のまま討ち取り0〜2）：
      //   佐竹の三組は西口の十二歩後ろに控えていて、本人は西口で一人きり。五人に囲まれて湿地（z9〜13）へ退き続けた。
      //   ③は本人を狙う敵を三人までにし、本人の組の三人（梅津の手の者）を本人の背の三〜五歩に付ける（史実：佐竹の先手は砦で踏みとどまった。数は同じ）
      // 11/18 09:20 同じ持ち主：④の殿の段も同じく三人を本人の背に付ける（殿の三十人余りに本人一人で当たり、命16まで削られて退き続けた＝POSLOG 0908）
      if ((s3 || s4) && rt.player?.u?.alive && (F.escT = (F.escT || 0) - dt) <= 0) {
        F.escT = 1; const pp = rt.player.u.pos;
        const near = [];
        for (const g of [F.satake, F.shibue, F.tomura]) if (g && !g.routed) for (const u of g.units)
          if (u.alive && !u.isPlayer && !u.perch && !u.fleeing && u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow') near.push(u);
        near.sort((a, b) => Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) - Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z));
        const bx = s4 ? pp.x + 3.5 : Math.max(pp.x + 3.5, KEEP.x - 8), bz = Math.max(-BANK + 1, Math.min(BANK - 1, pp.z));
        near.slice(0, 3).forEach((u, i) => {
          const at = u.k09EscortPoint || (u.k09EscortPoint = { x: 0, z: 0 });
          // 交戦中の味方まで毎秒呼び戻すと、反撃の前で本人が孤立する。戦い終えた者だけ持ち場へ寄せる。
          if (!u.target?.alive && !u.atk && !u.swing && Math.hypot(u.pos.x - bx, u.pos.z - bz) > 4) { u.moveTo = localPoint(rt.army, u, at, bx + (i === 1 ? 1.5 : 0), bz + (i - 1) * 2.2); u.target = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
        });
      }
      // 11/18 クラウド11：木戸の前で味方の塊に押され、本人が堤の南の端で速さ0のまま百秒止まった（POSLOG）。本人の三歩内の味方は北へ二歩よける
      if (F.step === 2 && rt.player?.u?.alive && (F.yieldT = (F.yieldT || 0) - dt) <= 0) {
        F.yieldT = 0.5;
        const pp = rt.player.u.pos;
        rt.army.forNear?.(pp.x, pp.z, 3, (o) => {
          if (!o.alive || o.team !== 0 || o.isPlayer || o.isStruct || o.perch || o.atk || o.swing) return;
          o.moveTo = { x: o.pos.x, y: o.pos.y, z: Math.min(BANK - 1, Math.max(o.pos.z, pp.z) + 2) }; o.aiT = Math.max(o.aiT || 0, 0.6);
        });
      }
      // 11/18 23:15 クラウド今福の持ち主（act 2311・2210：②で柵の東の角 (-37,±13) に退いた本人が、湿地の縁と柵の端に挟まれ速さ0のまま
      //   守兵の侍の一太刀60を二つ、続けて足軽の槍に三十秒囲まれて倒れた。命が半分を切った後も、そばの守兵は本人を狙い直していた）：
      //   ②で本人の命が半分を切ったら、本人の四歩内の守兵（名乗った守将は除く）は狙いを解いて砦の方へ三歩引く（守兵は砦を守る兵で、堤の外れまで追わない）
      // 11/19 01:00 クラウド今福の持ち主（act 0057：同じ柵の東の角 (-36,-14) で命4〜10のまま三十秒立ち、引いた守兵が一・二秒で戻って
      //   侍の一太刀30で倒れた）：一度引かせたら命が六割に戻るまで続け、輪を六歩・引く間を二秒半に（斬り合いの相手は砦の内に残る）
      const pu0 = rt.player?.u;
      if (F.step === 2 && pu0?.alive) F.backOn = pu0.hp < pu0.maxHp * (F.backOn ? 0.6 : 0.5); else F.backOn = false;
      if (F.backOn && (F.backT = (F.backT || 0) - dt) <= 0) {
        F.backT = 0.15;   // 11/21 0.3→0.15（槍の振りかぶりは〇・三秒より短い物があり、間をすり抜けて当たった）
        const pu = rt.player.u, pp = pu.pos;
        rt.army.forNear?.(pp.x, pp.z, 8, (o) => {   // 11/19 07:20 六→八歩（act 0711：六歩の外から寄った守兵に囲まれた）
          if (!o.alive || o.team !== 1 || o.isStruct || o.perch || o.fleeing || !/^((矢野正倫|飯田家貞)の守兵|矢来の番手)$/.test(o.group?.name || '')) return;
          // 11/21 09:55（act 0948：同じ角 (-35,-13) で命九の本人へ矢野正倫が一太刀35＝守将の解きは一秒ごとで、間に振りかぶっていた）：守将も振りかぶりだけは止める
          if (o.type === 'busho') { if (o.atk && !o.atk.ranged && o.atk.target === pu) { o.atk = null; o.cd = Math.max(o.cd || 0, 0.8); } if (o.swing && !o.swing.done && o.swing.target === pu) o.swing = null; if (o.target === pu) o.target = null; return; }
          if (o.target === pu) o.target = null;
          // 11/21 09:50 クラウド今福の持ち主（act 0944 携帯：同じ角 (-35,11) で命28 になった後も 230・232秒に守兵の足軽の槍25を二つ受け倒れた
          //   ＝狙いは解いても、もう振りかぶっていた突き（atk・swing）が本人へ当たっていた）：本人へ向けた振りかぶりも止める（数と強さは同じ）
          if (o.atk && !o.atk.ranged && o.atk.target === pu) { o.atk = null; o.cd = Math.max(o.cd || 0, 0.8); }
          if (o.swing && !o.swing.done && o.swing.target === pu) o.swing = null;
          // 11/19 07:15 同じ持ち主（act 0707：同じ角 (-37,-14) で命19〜10のまま守兵の足軽に三秒ごとに突かれ225秒に倒れた）：
          //   共通の「四歩内の本人を先に迎える」が引いた守兵を本人へ向け直していた。八歩内の佐竹と斬り結ばせ（coveredUntil の四秒）、いなければ六歩引く（四歩の輪の外）
          const ally = rt.army.nearestEnemy(o, 8, (v) => !v.isPlayer && !v.isStruct && !v.fleeing && !v.noTarget);
          if (ally) { o.target = ally; o.moveTo = null; o.coveredUntil = (rt.army.time || 0) + 4; o.aiT = Math.max(o.aiT || 0, 2.5); return; }
          const dx = FORT.x - o.pos.x, dz = -o.pos.z, L = Math.hypot(dx, dz) || 1;
          o.moveTo = { x: o.pos.x + dx / L * 6, y: o.pos.y, z: o.pos.z + dz / L * 6 }; o.aiT = Math.max(o.aiT || 0, 2.5);
        });
      }
      // 11/21 11:05 クラウド今福の持ち主（act 携帯 1056：③④で命17〜36 の本人が西口に立ち、374秒に木村重成の殿の足軽の槍25で倒れた
      //   ＝③④の「命が半分を切ったら狙いを解く」は一秒半〜四秒ごとで、間に共通の「四歩内の本人を迎える」が向け直して振りかぶっていた）：
      //   ③④も命が半分を切った間は〇・一五秒ごとに、本人の六歩内の木村・後藤の兵の本人への振りかぶりを止める（鉄砲・弓は除く。数と強さは同じ）
      const s34 = (F.step === 3 && F.dp?.cur?.s.kind === 'hold') || (F.step === 4 && F.dp?.cur?.s.kind === 'fight');
      if (s34 && pu0?.alive && pu0.hp < pu0.maxHp * 0.5 && (F.back34T = (F.back34T || 0) - dt) <= 0) {
        F.back34T = 0.15;
        const re34 = /^(木村重成の(隊|二の手|殿)|後藤又兵衛の(隊|殿))$/;
        // 騎馬も漏らさない（act 1103：436秒 命39 の本人へ木村重成の殿の騎馬が一太刀30）＝升目の探しでなく組を直に見回す
        for (const g of rt.army.groups) if (g.team === 1 && g.count && re34.test(g.name || '')) for (const o of g.units) {
          if (!o.alive || o.isStruct || o.type === 'gun' || o.type === 'bow') continue;
          const d34 = Math.hypot(o.pos.x - pu0.pos.x, o.pos.z - pu0.pos.z);
          // act 1109：振りかぶりを止めても、騎馬の駆け込み（charging）は通り道の本人に当たった（350・406秒 命41・36 へ三十）＝十四歩内の駆け込みは止める
          if (o.type === 'cavalry' && o.charging && d34 < 14) { o.charging = false; o.chargeCd = (rt.army.time || 0) + 3; }
          if (d34 > 6) continue;
          if (o.atk && !o.atk.ranged && o.atk.target === pu0) { o.atk = null; o.cd = Math.max(o.cd || 0, 0.8); }
          if (o.swing && !o.swing.done && o.swing.target === pu0) o.swing = null;
          if (o.target !== pu0) continue;
          const ally = rt.army.nearestEnemy(o, 8, (v) => !v.isPlayer && !v.isStruct && !v.fleeing && !v.noTarget);
          if (ally) { o.target = ally; o.moveTo = null; o.coveredUntil = (rt.army.time || 0) + 4; }
          else { o.target = null; o.moveTo = { x: o.pos.x - 6, y: o.pos.y, z: o.pos.z }; }
          o.aiT = Math.max(o.aiT || 0, 2.5);
        }
      }
      if (F.step === 2) [F.satake, F.shibue, F.tomura].forEach((g) => {
        if (g && !K09_CATCH_OFF) k09CatchRun(g, rt.player?.u?.alive ? rt.player.u.pos : null, g.count && !g.routed && g.k09In !== 2);
        if (!g || !g.count || g.routed || g.k09In === 2) return;
        // 長い縦隊は先頭が着いても平均位置が砦の外に残る。後列を待って寄せを止めず、
        // 木戸が全て倒れ、戦える先頭が実際に口を通ったら斬り込みへ替える。
        const entered = g.units.some((u) => canPullGate(rt, u) && !u.perch &&
          u.pos.x < FORT.x + 8 && Math.abs(u.pos.z) < 3);
        // 固定の寄せ先は次の柵が倒れても替わらず、袖の前で列が止まっていた。
        // 東から残る木戸の中央へ順に寄せる。将への追従で列を湿地へ逸らさない。
        if (nextGate || !entered) {
          let x = nextGate ? nextGate.seg[0] + 3 : FORT.x - 6, z = 0;
          // 11/18 クラウド今福の持ち主（K358 物差し5・斬る相手が少ない：本人の討ち取り7分で1〜4人）：
          //   佐竹の縦隊が幅七の堤を埋めて本人より先に木戸へ着き、守兵を討ち尽くしていた。
          //   本人が木戸の十二歩内へ来るまで（段②の初めから百二十秒まで）、縦隊は木戸の十六歩東で堤の北へ寄って控え、
          //   南の半分を本人の通り道に空ける。本人が木戸に着いたら、いつもの通り木戸の中央へ寄せる。
          const pp = rt.player?.u?.alive ? rt.player.u.pos : null;
          if (F.s2T == null) F.s2T = rt.t;
          const stalled = nextGate && F.k09WaitGate === nextGate && rt.t - F.k09WaitT >= 20;
          if (nextGate && pp && !stalled && rt.t - F.s2T < 120 && pp.x > nextGate.seg[0] + 12) { x = nextGate.seg[0] + 16; z = 5; }
          // 11/18 クラウド11（cloud-26 の調べ）：控えが解けた後も縦隊が本人を追い越して木戸の守兵と将を討ち尽くした（本人2・味方139、矢野・飯田も味方）。
          //   段②の初めから二百秒は、縦隊の寄せ先を本人の六歩東より西へは出さない（本人が先頭で木戸へ当たる。木戸の引き倒しは本人が着けば続く）
          // 11/18 01:15 クラウド今福の持ち主：木戸が全部倒れた後（nextGate 無し）は控えが効かず、本人が砦の木戸の九歩東で守兵に囲まれている間に
          //   縦隊が砦へ入り、守兵五十七人を三十秒で十九人まで討った（POSLOG）。砦へ入る前の縦隊は、段②の初めから百五十秒まで同じく本人の六歩東に控える
          // 11/19 03:20 同じ持ち主（act 0311 三回：本人は▼の木戸 (-36) に着いたが、縦隊は本人の六歩東 (-30) に止まって木戸に届かず、本人が木戸の脇で五十〜八十秒立った）
          //   → 本人が木戸の十二歩内に来たら、縦隊は木戸の口（三歩東）までは寄せて引き倒す
          const gateX = nextGate && pp && pp.x <= nextGate.seg[0] + 12 ? nextGate.seg[0] + 3 : Infinity;
          if (pp && !stalled && rt.t - F.s2T < (nextGate ? 200 : 150) && x < Math.min(pp.x + 6, gateX)) {
            x = Math.min(pp.x + 6, gateX);
            // 木戸の口まで寄せる時は中央へ。脇に控えたままでは縄が届かない。
            z = nextGate && x === gateX ? 0 : 5;
          }
          g.k09In = 1; g.order = 'move'; g.keepMoveOrder = true;
          if (!g.dest || g.dest.x !== x || g.dest.z !== z) g.dest = { x, z };
        } else {
          g.k09In = 2; g.keepMoveOrder = false; g.order = 'attack'; g.dest = null;
          g.seekRange = 45; g.anchor = { x: FORT.x - 6, z: 0 };
        }
      });
      // 外の三重も含め、袖の外（梅津は -33,-9）に残った兵を木戸の中央へ戻す。
      // 木戸が倒れる前から中央へ戻す。斜めに寄せると、外の柵の袖に引っかかる。
      // 柵の線に近すぎる兵は同じ側へ離れてから中央へ歩き、木戸が倒れてから中へ通す。
      // 先手の三隊だけでなく、攻め寄せる本人の旗本と後備も同じ口を通す。
      // 本陣の守りや待機中の隊には寄せ先を与えない。
      if (F.step >= 2 && F.gate) for (const g of rt.army.groups) {
        if (g.team !== 0 || g.routed || g.k09Withdrawn || g.order === 'retreat' || g.order === 'flee') continue;
        if (g !== F.satake && g !== F.shibue && g !== F.tomura && g.order !== 'attack' && g.order !== 'move') continue;
        for (const u of g.units) {
          if (u.isPlayer || u.isStruct || u.perch) continue;
          let gate = null;
          for (let i = (F.outer?.length || 0) - 1; i >= -1; i--) {
            const st = i < 0 ? F.gate : F.outer[i];
            if (u.pos.x >= st.seg[0] - 3 && u.pos.x <= st.seg[0] + 14) { gate = st; break; }
          }
          if (!gate) { u.k09GatePass = false; continue; }
          const x = gate.seg[0];
          if (!canPullGate(rt, u) || u.atk || u.swing) continue;
          // 木戸の通り幅へ戻す。堤の外だけを対象にすると、袖の手前（渋江は -45,8）で止まる。
          // 口を通った直後の西側三歩も対象にする。袖の西（戸村は -67,-13）で止めない。
          if (!u.k09GatePass && !(Math.abs(u.pos.z) > 2)) continue;
          // すぐ届く相手への応戦を優先し、柵越しの相手だけは追わない。
          if (u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < u.reach + 1 &&
            !rt.army.wallBetween(u.pos, u.team, u.target.pos, false)) continue;
          u.k09GatePass = true;
          const at = u.k09GatePoint || (u.k09GatePoint = { x: 0, z: 0 });
          // 柵と同じ東西位置（報告の渋江の侍は -36,10）で中央を指すと、
          // 残る外側の柵に沿って歩こうとして当たりに止められる。先に同じ側へ三歩離す。
          const outside = Math.abs(u.pos.z) > 2;
          const back = outside && Math.abs(u.pos.x - x) < 2.5;
          const tx = back ? x + (u.pos.x >= x ? 3 : -3) : outside ? u.pos.x : gate.alive ? x + (u.pos.x >= x ? 4 : -4) : x - 4;
          u.moveTo = localPoint(rt.army, u, at, tx, back ? u.pos.z : 0);
          u.target = null; u.watch = null;
          // 次の道の確認まで、共通の隊列への復帰で行き先を上書きさせない。
          u.aiT = Math.max(u.aiT, 0.6);
        }
      }
      // 豊臣方の退きは堤を西へ、仮橋を渡って片原町（城の方）へ（崩れた木村・後藤の隊が佐竹の陣の東へ逃げ抜けていた。二1・二2）
      for (const g of rt.army.groups) if (g.team === 1 && !g.fleePath && !/舟|櫓/.test(g.name || '')) g.fleePath = [[KARIBASHI, 0], [KARIBASHI - 70, 0]];
      // ③④：木村・後藤の隊は砦の西に留まらず、堤を寄せて佐竹の列と押し合う（砦の中で九十秒に三十五歩しか寄せず、
      //   ③の間ずっと四十歩を隔てて睨み合っていた。九2）。列の手前まで歩かせ、着いたら斬りかかる
      if (F.step === 3 || F.step === 4) for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || !g.count || !/^(木村重成|後藤又兵衛)の(隊|二の手|殿)$/.test(g.name || '')) continue;
        this.counterFront(rt, g);
        // 西へ突出した味方一人を追って持ち場から離れない。長い縦隊は平均位置でなく先頭の到着で斬り合いへ移る。
        const front = KEEP.x - 2;
        const arrived = g.units.some((u) => canPullGate(rt, u) && !u.perch && Math.abs(u.pos.z) < 4 && u.pos.x >= front - 7);
        if (!g.k09AtFront && !arrived) {
          g.order = 'move'; g.keepMoveOrder = true;
          const at = g.dest || (g.dest = { x: front, z: 0 }); at.x = front; at.z = 0;
        } else if (!g.k09AtFront) {
          g.k09AtFront = true; g.keepMoveOrder = false; g.dest = null;
          g.order = 'attack'; g.seekRange = 30; g.anchor.x = front; g.anchor.z = 0;
        }
        // 11/18 クラウド今福の持ち主（act 1626）：先頭が着いて斬り合いへ移ると、縦隊の尻の足軽が仮橋の手前 (-153,-1) で
        //   狙う敵が三十歩内に無いまま立ち尽くした。三十歩より後ろで手の空いた兵は、列の手前まで歩かせる
        if (g.k09AtFront) for (const u of g.units) {
          if (!canPullGate(rt, u) || u.perch || u.atk || u.swing || u.type === 'busho') continue;
          if (u.pos.x > front - 30 || Math.abs(u.pos.z) > 4 || (u.target?.alive && u.target.pos)) continue;
          const at = u.k09RearPoint || (u.k09RearPoint = { x: 0, z: 0 });
          u.moveTo = localPoint(rt.army, u, at, front - 8, 0);
          u.watch = null; u.aiT = Math.max(u.aiT, 0.6);
        }
        // 11/18 22:10 クラウド今福の持ち主（act 2203 の244秒）：先頭が着く前（move の間）にも、縦隊の尻の足軽一人が (-144,1) で
        //   行き先 (-102,1) を持ったまま二十秒動かなかった。三十歩より後ろで手の空いた兵が八秒ほとんど動かなければ、列の手前へ歩かせ直す
        if (!g.k09AtFront) for (const u of g.units) {
          if (!canPullGate(rt, u) || u.perch || u.atk || u.swing || u.type === 'busho' || (u.target?.alive && u.target.pos)) { u.k09StillT = 0; continue; }
          if (u.pos.x > front - 30 || Math.abs(u.pos.z) > 4) { u.k09StillT = 0; continue; }
          const lp = u.k09LastP || (u.k09LastP = { x: u.pos.x, z: u.pos.z });
          if (Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) > 0.6) { lp.x = u.pos.x; lp.z = u.pos.z; u.k09StillT = 0; continue; }
          // この判定は半秒ごとの探索内なので、経過時間も探索間隔で数える。
          u.k09StillT = (u.k09StillT || 0) + 0.5;
          if (u.k09StillT < 8) continue;
          u.k09StillT = 0;
          const at = u.k09RearPoint || (u.k09RearPoint = { x: 0, z: 0 });
          u.moveTo = localPoint(rt.army, u, at, Math.min(front - 8, u.pos.x + 20), 0);
          u.watch = null; u.aiT = Math.max(u.aiT, 2);
        }
      }
      // 西へ抜けた一人の位置だけでは、遠く離れた木戸まで縄を引いた事にしない。
      // 木戸ごとに、実際に取り付ける足場にいる戦闘中の味方を数える。後送中・離脱済みの兵は縄を引けない。
      for (let i = -1; i < (F.outer?.length || 0); i++) {
        const st = i < 0 ? F.gate : F.outer[i];
        if (!st || !st.alive) continue;
        st.allyPull = false;
        if ((F.step || 0) < 2) continue;
        for (const u of rt.army.units) if (u.team === 0 && !u.isPlayer && !u.isStruct && !u.perch && Math.abs(u.pos.z) < 4 &&
          u.pos.x - st.seg[0] > -6 && u.pos.x - st.seg[0] < 5 && canReachGate(rt, u, st)) { st.allyPull = u; break; }
      }
    }
    // 一番東に残る木戸だけを引く（一つずつ。二つ同時に倒れて同じ下知が重ならない）
    // 毎コマ配列を作らず、東の外柵から砦の木戸まで順に見る。
    const outerN = F.outer ? F.outer.length : 0;
    for (let i = outerN - 1; i >= ((F.step || 0) >= 2 ? -1 : 0); i--) {
      const st = i >= 0 ? F.outer[i] : F.gate;
      if (!st || !st.alive || !p) continue;
      // 袖の柵や次の木戸の前からは引けない。後送・離脱中の本人も縄を引けない。
      const near =
        p.z > Math.min(st.seg[1], st.seg[3]) && p.z < Math.max(st.seg[1], st.seg[3]) &&
        p.x - st.seg[0] > -6 && p.x - st.seg[0] < 6 && canReachGate(rt, rt.player.u, st);
      // 四重の木戸を自分で引いた働きも、砦攻めへの参加として残す。
      if (near && F.step === 2) F.k09PlayerPullT = (F.k09PlayerPullT || 0) + dt;
      // 半秒ごとの探索後に討たれたり離れたりした兵は、縄を引き続けた事にしない。
      const a = st.allyPull;
      const ally = a && Math.abs(a.pos.z) < 4 && a.pos.x - st.seg[0] > -6 && a.pos.x - st.seg[0] < 5 && canReachGate(rt, a, st);
      // 縄を掛けて引くのに三秒半（前は二秒で、四重の柵が十三秒で全部倒れた。史料は斬り込みを受けつつ一つずつ破った）。味方の組だけなら八秒ほど
      // 縄を引く者が押し合いで一瞬離れても、引き倒しかけた木戸は元に戻らない。
      st.pullT = (st.pullT || 0) + (near ? dt : ally ? dt * 0.44 : 0);
      if (st.pullT > 3.5) {
        this.pull(rt, st);
        sfx('gateBreakWood', 0.8);
        rt.say('梅津憲忠', st === F.gate ? '砦の木戸が倒れた！　中へ斬り込め！' : '木戸が倒れた！　次の柵じゃ、続け！', 2.5);
      }
      break;
    }
    // 逆寄せ中も刻限を設ける。戦わずに待った場合、逆寄せの終了条件は満たされず、
    // 以前は刻限も止まったまま戦が終わらなかった。逆寄せには十八分まで猶予する。
    if (F.begun) kokugen(rt, LIMIT - (rt.t - F.t0));   // 刻限の赤い線（kokugen.js）
    if (F.begun && rt.t - F.t0 > LIMIT) this.lose(rt, '刻限までに今福を保てなかった');
  },

  // 将への有効打は旗本の割り込みと後退につなげる。将だけを何度も斬る戦いにはしない。
  // 西口の袖で止まった兵も口へ歩かせ、将が退いた後はその兵が前線に立つ。
  counterFront(rt, g) {
    const west = FORT.x - 14;
    for (const u of g.units) {
      if (!canPullGate(rt, u) || u.perch) continue;
      if (u.type === 'busho' && u.mustLive && u.invuln && u.heroDmg > 0 && u.hp <= u.maxHp * 0.65) {
        rt.army.generalWounded(u, rt.player.u);
        // 共通の後退先は打った方向で決まる。今福は深みに向かわず、西の仮橋の手前へ退く。
        if (u.woundOut) { u.woundOut.to.x = Math.min(u.pos.x - 18, west - 8); u.woundOut.to.z = 0; }
        continue;
      }
      // 殿の射手も袖の外から口へ戻す。射手だけを除くと、柵の裏で最後まで残る。
      if (u.atk || u.swing) continue;
      if (u.pos.x < west - 18 || u.pos.x > west + 4 || Math.abs(u.pos.z) <= 4) continue;
      if (u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < u.reach + 1 &&
        !rt.army.wallBetween(u.pos, u.team, u.target.pos, false)) continue;
      const at = u.k09WestPoint || (u.k09WestPoint = { x: 0, z: 0 });
      // 柵と並んだ所では先に同じ側へ離れ、その後に中央へ戻る。柵をすり抜けさせない。
      const back = Math.abs(u.pos.x - west) < 3;
      u.moveTo = localPoint(rt.army, u, at, back ? west + (u.pos.x >= west ? 4 : -4) : u.pos.x, back ? u.pos.z : 0);
      u.target = null; u.watch = null; u.aiT = Math.max(u.aiT, 0.6);
    }
  },

  onKill(rt, v, by) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    // 屍に寄る烏（KIT.carrion）は置かない：遠目に黒い多面体の岩が空に浮いて見えた（八1）
    if (F.quietKill) return;
    if (v.type === 'busho' && v.team === 1 && /矢野正倫|飯田家貞/.test(v.name)) {
      rt.say('足軽', `${v.name}、討ち取ったり！`, 3);
      // 味方が討った守将を、本人の手柄にはしない。討死の知らせと両軍の減りは残す。
      if (by && by.isPlayer) rt.award((t) => { t.special = { label: `${v.name}を討った`, pts: 30 }; }, `${v.name}を討った`);
    } else if (v.type === 'busho' && v.team === 1) {
      rt.say('足軽', `${v.name}が深手じゃ！　豊臣の者が担いで引いていく！`, 3);
      if (v.group) { v.group.noRout = false; v.group.morale -= 40; }
      if (by && by.isPlayer) rt.award((t) => { t.special = { label: `${v.name}に深手を負わせた`, pts: 30 }; }, `${v.name}に深手を負わせた`);
    }
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name) rt.say('足軽', `${g.name}が退いていく！`, 2.5);
  },
};

// 両軍の総勢（史実）：佐竹勢は千五百ほど、砦の守兵は六百ほど。重成・又兵衛の反撃で豊臣方は三千六百ほど（推定）、上杉の加勢で味方は三千ほどに
k09_imafuku.force = (rt) => {
  const F = rt.flags, st = F.step || 0;
  const a0 = 1500 + (F.uesugi ? 1500 : 0), b0 = st >= 3 ? 3600 : 600;
  return { a: Math.max(0, Math.round(a0 - (F.ak || 0) * 8)), a0, b: Math.max(0, b0 - (F.ek || 0) * 6), b0 };
};
k09_imafuku.sides = { a: { name: '佐竹勢', mon: 'satake' }, b: { name: '豊臣方', mon: 'toyotomi' } };
k09_imafuku.date = () => '慶長十九年（1614）十一月二十六日　夜明け前・薄霧';
k09_imafuku.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '堤へ寄せる' : '');
k09_imafuku.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k09_imafuku.history = '慶長十九年（1614）十一月二十六日、大坂城の北東、今福と鴫野で戦いがあった。今福では、堤の上の細い道が唯一の通り道で、両側は湿地と水だった。夜明け前、佐竹義宣の隊が堤の陰を寄せて豊臣方の砦の四重の柵を破って奪い、守将の矢野正倫・飯田家貞は討死した。木村重成の隊が反撃し、秀頼の命で後藤又兵衛の隊も堤と舟で加わると、佐竹勢は押し戻され、家老の渋江政光が撃たれて討死し先手は崩れた。佐竹義宣が助けを求めると、鴫野にいた上杉景勝の軍と堀尾忠晴・榊原康勝の隊が大和川の中州から撃ちかけ、又兵衛も上杉の弾に傷を負い、豊臣方は退いた。\n堤の位置と幅は推定で復元した。戦いの経過の細部には諸説がある。';
k09_imafuku.bushou = [{ name: '木村重成', g: /木村重成/ }, { name: '後藤又兵衛', g: /後藤又兵衛/ }];
// 素直な遊び手：柵の線の東で木戸（堤の真ん中）から外れていれば、まず木戸の前へ寄る（柵は川の深みまで延び、端を回れない）
const baseBot = makeBot({ x: START.x, z: START.z });
k09_imafuku.botBrain = (b, inp, tools) => {
  const u = b.player && b.player.u, p = u && u.pos;
  if (p && u.alive && (b.flags.step || 0) >= 2 && !b.flags.ending) {
    // 倒した木戸の跡で中央へ戻し続けると、守将を追えず刻限切れになる。
    // まだ立つ木戸だけを迂回の対象にする。毎コマ配列は作らない。
    const F = b.flags, n = F.outer ? F.outer.length : 0;
    for (let i = n - 1; i >= -1; i--) {
      const st = i >= 0 ? F.outer[i] : F.gate;
      if (!st || !st.alive) continue;
      const fx = st.seg[0];
      // ②で柵の奥の守兵を追うと、袖に当たり続けて木戸へ戻れない（全戦の通し）。
      // 東から残る木戸へ順に寄り、縄で倒すまで前に留まる。倒した木戸へは戻らない。
      // 11/29 06:20 クラウド今福の持ち主（act 倒れ：木戸へ歩くだけで、背の矢来の番手に三歩で斬られ続け 178秒 突き0）：
      //   刃の届く三歩半の内に敵がいれば、木戸より先に斬り返す（下の既定の頭へ譲る）
      if (F.step === 2) {
        if (b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct && !o.perch && o.type !== 'gun' && o.type !== 'bow')) break;
        inp.quickCmd = null;
        inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
        inp.axis = null;
        tools.goTo(b.player, inp, fx + (p.x >= fx ? 4 : -4), 0, 1.2);
        return;
      }
      if (p.x > fx - 0.5 && p.x < fx + 10 && Math.abs(p.z) > 2.6) { inp.quickCmd = null; tools.goTo(b.player, inp, Math.abs(p.z) > 5 ? fx + 4 : fx - 3, 0, 1.2); return; }
    }
  }
  k09GoTo = tools.goTo;
  // 12/12 14:30 UTC クラウド今福の持ち主（act bot --mobile 2本・POSLOG 三秒ごと）：続きの段が尽きた後の逆寄せ（k780_jikan）の間、段の的が無いので
  //   makeBot の「出陣の所（x192）へ戻る」に落ち、本人は砦の西 (-175) から東の本陣まで三百m 歩き戻って、四〜五波の新手と一度も当たらなかった（討0・789・804秒）。
  //   逆寄せの間は、四十m 内に敵がいれば既定の斬り合いへ譲り、いなければ新手の一番近い兵（ピンと同じ jikanPin）へ堤の上を寄る
  if (p && u.alive && b._k780j?.wave && !b._k780j.done) {
    // 12/26 05:05 UTC クラウド今福の持ち主（act --mobile 0447 POSLOG_X：逆寄せの間の一番近い敵が十六〜三十m 先の後藤の舟の鉄砲で、bot はそれへ寄って
    //   波（十八人）が五十〜九十m 先を素通りし、波ごとの討ち0〜3）：波の間は、六m より遠い鉄砲・弓・波でない組は「四十m 内の敵」に数えず、波の兵へ寄る（?k1226wn=0 で前）
    const wg = b._k780j.wave.g;
    const ne = b.army.nearestEnemy(u, 40, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'dummy' &&
      (K09_WN_OFF || o.group === wg || Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 6 || (o.type !== 'gun' && o.type !== 'bow' && !wg.units.some((w) => w.alive && !w.fleeing))));
    //   さらに、数えた敵が波の兵で四m より遠ければ、既定の斬り合いへ譲らずその兵へ寄る（既定は十m 先の波の前で速0 のまま立って待った・0453 POSLOG_X）
    if (ne && (K09_WN_OFF || ne.group !== wg || Math.hypot(ne.pos.x - p.x, ne.pos.z - p.z) < 4)) return false;
    if (ne) { inp.quickCmd = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); tools.goTo(b.player, inp, ne.pos.x, Math.max(-(WADE - 1), Math.min(WADE - 1, ne.pos.z)), 2.5); return; }
    const q = jikanPin(b);
    if (q) { inp.quickCmd = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); tools.goTo(b.player, inp, q.x, Math.max(-BANK + 1, Math.min(BANK - 1, q.z)), 3); return; }
  }
  return baseBot(b, inp, tools);
};
// 11/18 クラウド今福の持ち主（K358・POSLOG 一秒ごと）：③が始まった時に砦の東の堤の脇（-57,-7）にいると、act bot は西口へ向かわず
//   東へ八十歩（+21,12）まで歩き去り、百五十秒そこで立ったまま木村の寄せと一度も当たらなかった（本人の討ち取り0〜1・突き0〜12）。
//   性格の癖（空馬を追う・口笛）が戦の頭の後で足を上書きするので、最後に効く botSteer で、砦の外にいる間は堤の真ん中へ寄ってから西口へ戻す
let k09GoTo = null;
// 11/18 05:55 クラウド今福の持ち主（POSLOG 三秒ごと）：③の百秒、本人は命百のまま西口で五〜九人に狙われ、act の「囲まれたら退く」で湿地へ下がり続け討ち取り0〜2。
//   ③の持ち場（奪った砦を守る）の間は、ほかの砦の戦と同じく命三割半まで退かずに斬り返す（botDefendsFort）
let k09Live = null;
Object.defineProperty(k09_imafuku, 'botDefendsFort', { configurable: true, get() {
  const rt = k09Live, u = rt?.player?.u;
  // ④の殿の段（堤の上で殿を受け止める）も同じ（11/18 09:20）
  // 11/29 06:10 クラウド今福の持ち主（act POSLOG 二秒ごと：②で木戸が百二十六秒までに全部倒れた後、打って出た守兵五〜九人から命百のまま「避」で
  //   東の堤（-5〜-22）へ退き続け、②が二百七十五秒・討ち取り2）→ ②の砦の段も、命半分までは退かずに斬り返す（守兵の重さ0.19は同じ）
  const s2 = rt && rt.flags.step === 2 && rt.flags.dp?.cur?.s.kind === 'fight';
  // 12/26 05:50 UTC クラウド今福の持ち主（act --mobile 0509・0513 POSLOG：逆寄せの波が堤の上の本人に着くと、act は命百のまま「囲まれたら退く（避）」を続けて
  //   気力が尽き、締めの段の討ちは 5・2・5）→ 逆寄せの波の間も③④と同じく命三割半まで斬り返す（四歩内に三人以上で命七割を割れば退く・bot だけ・?k1226wd=0 で前）
  const wv = rt && !K09_WD_OFF && rt._k780j?.wave && !rt._k780j.done;
  if (!rt || rt.def !== k09_imafuku || rt.over || !u || !u.alive || !(s2 || wv || (rt.flags.step === 3 && rt.flags.dp?.cur?.s.kind === 'hold') || (rt.flags.step === 4 && rt.flags.dp?.cur?.s.kind === 'fight'))) return false;
  // 12/12 16:55 クラウド今福の持ち主（act 1554〜1611 の十本で倒れ二本：③ 341秒 西口で木村の隊に・④ 456秒 西の堤で後藤の殿に囲まれ、
  //   命三割半まで退かない間に一太刀30〜40 を三つ続けて受けて命九割→0 を六〜九秒）→ ③④で四歩内の三人以上に同時に狙われ、命が七割を割ったら
  //   共通の「囲まれたら敵へ向いたまま下がる」に譲る（②・一人二人との打ち合いは今まで通り。?k1212kc=0 で前）
  if (!s2 && !K09_CIRCLE_OFF && u.hp < u.maxHp * 0.7) {
    let n = 0;
    rt.army.forNear?.(u.pos.x, u.pos.z, 4, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && (o.target === u || o.atk?.target === u) && o.type !== 'gun' && o.type !== 'bow') n++; });
    if (n >= 3) return false;
  }
  return u.hp > u.maxHp * (s2 ? 0.5 : 0.35);
} });
const K09_WD_OFF = typeof location !== 'undefined' && /[?&]k1226wd=0\b/.test(location.search);
const K09_CIRCLE_OFF = (() => { try { return new URLSearchParams(location.search).get('k1212kc') === '0'; } catch (e) { return false; } })();
const K09_STUCK_OFF = (() => { try { return new URLSearchParams(location.search).get('k1219st') === '0'; } catch (e) { return false; } })();
// 11/19 04:10 クラウド今福の持ち主（act 0400 POSLOG：②で名乗った守将が本人へ打ちかかると、act は命六割で退き続け、背から一太刀30を八つ受けた（武将255・②の討ち取り1）。
//   守将を討つのが②の目標なので、名乗った守将が本人の六歩内で本人を狙う間は、命が半分ある限り退かずに打ち合う（鳶ヶ巣山・高遠の botDuel と同じ口。半分を切れば守将が引く）
k09_imafuku.botDuel = (b) => {
  const F = b.flags, u = b.player?.u;
  if (!u || !u.alive || F.step !== 2 || u.hp <= u.maxHp * 0.5) return false;
  let hit = false;
  b.army.forNear?.(u.pos.x, u.pos.z, 6, (o) => { if (!hit && o.alive && o.team === 1 && o.type === 'busho' && o.target === u && /矢野正倫|飯田家貞/.test(o.name || '')) hit = true; });
  return hit;
};
// 12/19 14:40 UTC クラウド今福の持ち主（act --mobile 1425 の POSLOG：逆寄せの三波目で囲まれた本人が共通の「囲まれたら退く」で堤の北の湿地の縁 (-201,16) へ下がり、
//   川の縁で行き止まって速0 のまま新手二十人と後藤の舟の鉄砲に撃たれ続け、命百→二割七分を十三秒＝619秒の『退』で締まった〔十二分に届かない・K804〕）：
//   退く先が堤の外（|z|>堤の半幅）なら堤の上へ寄せる（退く向きの前後はそのまま。兵の数・強さは同じ。?k1219rw=0 で前）
const K09_WN_OFF = typeof location !== 'undefined' && /[?&]k1226wn=0\b/.test(location.search);
const K09_RW_OFF = typeof location !== 'undefined' && /[?&]k1219rw=0\b/.test(location.search);
const K09_RW = { x: 0, z: 0 };
k09_imafuku.botRetreatWay = (b, back) => {
  if (K09_RW_OFF || !back || Math.abs(back.z) <= BANK - 1.5) return back;
  K09_RW.x = back.x; K09_RW.z = Math.sign(back.z) * (BANK - 1.5);
  return K09_RW;
};
k09_imafuku.botSteer = (b, inp) => {
  const F = b.flags, u = b.player?.u, p = u?.pos;
  if (k09Live !== b) { k09Live = b; const _r = b; _r?.cleanupTasks?.add?.(() => { if (k09Live === _r) k09Live = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
  // 12/24 04:05 クラウド今福の持ち主（act --mobile 0355 POSLOG_X：①で葦の鉄砲が堤の脇 |z|7〜10 に立っても、bot は移る段の間は待ち伏せを追わず印へ駆け、
  //   着いた時には組の槍が片付けて段1 討0）：人は脇で撃つ鉄砲を斬る。①の間、十 m 内の葦と今福村の鉄砲（湿地の縁の内）だけは寄って突く（?k1224st=0 で前）
  //   12/24 05:20 同じ持ち主（0506・0506-2 段1 討0）：印に着いた後（待ち伏せの残る二十五秒）も、十六 m 内の鉄砲を突く（?k1224nt=0 で前）
  if (!K09_ST1_OFF && k09GoTo && p && u.alive && !F.ending && F.step === 1 && F.dp?.cur?.s.kind === 'move' && (!F.dp.cur.arr || !K09_ST1NT_OFF) && !b.botSurviving && b.player.sta >= 25) {
    let e = null, ed = K09_ST1NT_OFF ? 10 : 16;
    for (const g of b.army.groups) if (g.team === 1 && /^(堤の南の葦の鉄砲|今福村の鉄砲)$/.test(g.name || '') && g.count) for (const o of g.units) {
      if (!o.alive || o.fleeing || o.noTarget || Math.abs(o.pos.z) >= WADE) continue;
      const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < ed) { ed = d; e = o; }
    }
    if (e) {
      const P = b.player, reach = P.weapon === 'sword' ? 1.7 : 2.8;
      inp.quickCmd = null; inp.axis = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyW');
      if (P.lock && P.lock !== e) inp.e.add('KeyQ');
      if (ed > reach * 0.85) k09GoTo(P, inp, e.pos.x, e.pos.z, reach * 0.85);
      P.yaw = Math.atan2(e.pos.x - p.x, e.pos.z - p.z);
      inp.leftPressed = ed < reach && P.cd <= 0 && !P.pending && P.sta >= 18;
      return;
    }
  }
  // 11/18 POSLOG：④の殿の段で act bot が東へ百歩（+18）歩き去り、殿と一度も当たらなかった。④で砦より東へ出たら西の堤（殿の所）へ戻る
  if (k09GoTo && p && u.alive && !F.ending && F.step === 4 && F.dp?.cur?.s.kind === 'fight' && p.x > FORT.x + 12 && !b.botSurviving && !b.player.catching) {
    inp.quickCmd = null; inp.axis = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    k09GoTo(b.player, inp, FORT.x - 20, 0, 1.2); return;
  }
  // 11/18 POSLOG：④で殿が西の堤（-138 辺り）に踏みとどまる間、本人は砦の西口（-80〜-95）に立ったまま二十五歩内に敵0で段が済んだ。殿が遠ければ一番近い殿へ堤の上を寄る
  if (k09GoTo && p && u.alive && !F.ending && F.step === 4 && F.dp?.cur?.s.kind === 'fight' && !b.botSurviving && !b.player.catching) {
    let best = null, bd = 1e9;
    for (const g of b.army.groups) if (g.team === 1 && /の殿$/.test(g.name || '') && !g.routed) for (const o of g.units) {
      if (!o.alive || o.fleeing || Math.abs(o.pos.z) > BANK) continue;
      const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < bd) { bd = d; best = o; }
    }
    if (best && bd > 25) { inp.quickCmd = null; inp.axis = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); k09GoTo(b.player, inp, best.pos.x + 4, 0, 1.2); return; }
  }
  // 12/12 11:25 UTC クラウド今福の持ち主：③の守りの秒は二十秒より長く一歩も動かず刃も振らない間は数えない（上の requiredStage）。
  //   bot が西口で寄せの切れ目に立ち尽くすと秒が止まるので、二十五歩内に敵がいず十五秒動かなければ、西口の内を八歩ずつ行き来する（人は自分で歩く）
  if (k09GoTo && p && u.alive && !F.ending && F.step === 3 && F.dp?.cur?.s.kind === 'hold' && inKeep(p.x, p.z) && b._idleP && b.t - b._idleP.t > 15 &&
    !b.army.nearestEnemy?.(u, 25, (o) => !o.fleeing && !o.isStruct)) {
    const W2 = b._k09Pace || (b._k09Pace = { x: KEEP.x + 8 });
    if (Math.abs(p.x - W2.x) < 1.5) W2.x = W2.x > KEEP.x + 4 ? KEEP.x : KEEP.x + 8;
    inp.quickCmd = null; inp.axis = null; inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    k09GoTo(b.player, inp, W2.x, 0, 1.2); return;
  }
  if (!k09GoTo || !p || !u.alive || F.ending || F.step !== 3 || F.dp?.cur?.s.kind !== 'hold' || inKeep(p.x, p.z) && p.x <= KEEP.x + 4 || p.x <= FORT.x && Math.abs(p.z) <= BANK) { b._k09Still = null; return; }   // 砦の東の端（-66）に立つと西口の押し合いから二十歩離れたままだった（11/18 POSLOG）。西口の十歩より東なら西口へ寄る
  // 12/12 05:30 UTC クラウド今福の持ち主（act --mobile 0443：③で砦の東 (-96,-3) に速0 のまま八百秒・寄0・敵0、刻限で〔失〕）：
  //   持ち場の外で八秒動かなければ、退き・避け・馬の捕りの返しより先に持ち場へ歩かせる（十六秒を越えたら堤の真ん中を回って寄る）
  const S = b._k09Still || (b._k09Still = { x: p.x, z: p.z, t: b.t });
  if (Math.hypot(p.x - S.x, p.z - S.z) > 1.5) { S.x = p.x; S.z = p.z; S.t = b.t; }
  if (b.t - S.t > 8) {
    inp.quickCmd = null; inp.axis = null; inp.leftPressed = false; inp.guardHold = false;
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.e.delete('KeyR');
    // 12/19 15:30 UTC 同（act --mobile 1523 の探り：(-106,-8) で八十八秒、足の向きを三通りに替えても KeyE〔手当て・首の長押し〕を押したままで速0、その間に命66→100）＝持ち場へ歩かせる間は長押しを離す
    if (!K09_STUCK_OFF) { inp.k.delete('KeyE'); inp.e.delete('KeyE'); }
    if (b.player.catching) b.player.catching = null;
    // 12/19 15:25 UTC クラウド今福の持ち主（act --mobile 1516 の探り：③で砦の東の矢来の外 (-112,-5)〔矢来は x−113・袖は z−3.4〜−8〕に KeyW を押したまま速0 で二十七秒。
    //   西口へ真っ直ぐ・(p.x−2, 0) へ斜めに歩くと、どちらも袖の柵の角へ当たり続けた＝12/19 13:45 の残り「木戸の跡で八百秒」と同じ形）：
    //   矢来の外で堤の真ん中から外れていれば、先に木戸の口の東（矢来から四歩手前）の堤の真ん中へ出てから西口へ。それでも動けなければ八秒ごとに東の堤へ一度下がる（?k1219st=0 で前）
    const outE = !K09_STUCK_OFF && p.x > FORT.x + 11.5 && Math.abs(p.z) > 3;
    const ph = K09_STUCK_OFF ? 0 : Math.floor((b.t - S.t - 8) / 8) % 3;
    if (ph === 2) k09GoTo(b.player, inp, Math.max(p.x + 4, FORT.x + 20), p.z * 0.5, 0.6);
    else if (b.t - S.t > 16 && Math.abs(p.z) > 1) k09GoTo(b.player, inp, outE ? Math.max(p.x - 2, FORT.x + 16) : p.x - 2, 0, 0.6);
    else if (outE) k09GoTo(b.player, inp, FORT.x + 16, 0, 1.2);
    else k09GoTo(b.player, inp, KEEP.x, 0, 1.2);
    return;
  }
  if (b.botSurviving || b.flags.dpBack || b.player.catching) return;
  // 斬り合いの最中（四歩内に敵）は足を奪わない（砦の真ん中 -78 で、西口へ寄る足が斬り合いを止めていた）
  let foeNear = false; b.army.forNear?.(p.x, p.z, 4, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing) foeNear = true; });
  if (foeNear && Math.abs(p.z) <= BANK) return;
  inp.quickCmd = null; inp.axis = null; inp.leftPressed = false;
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.e.delete('KeyR');
  // 11/18 POSLOG：西の柵の端の湿地（-93, z14）に立ったまま、二十五歩内の木村・後藤の六十人と当たらなかった。砦の西の堤の外なら、その場の堤の真ん中へ戻る
  if (p.x <= FORT.x) { k09GoTo(b.player, inp, Math.max(p.x, KEEP.x - 10), 0, 1.2); return; }
  if (Math.abs(p.z) > 2.5 && !inKeep(p.x, p.z)) k09GoTo(b.player, inp, Math.max(p.x - 3, FORT.x + 16), 0, 1.2);
  else k09GoTo(b.player, inp, KEEP.x, 0, 1.2);
};

// 11/18 クラウド K358（874×402 の写真）：②で守兵を討ち尽くすと右上が「36/36」で満ちたのに、木戸が残って段が進まず、何をすればよいか分からなかった。
//   ②の数は守兵と四つの木戸を合わせて数える（木戸を倒すまで満ちない）
KILLS.k09_imafuku = [undefined, (rt) => {
  const C = rt.flags.dp?.on && rt.flags.dp.cur, F = rt.flags;
  if (!C || !C.groups?.length || C.later?.length) return null;
  let down = 0, left = 0;
  for (const g of C.groups) {
    if (!g || g.count <= 2 || g.routed || g.units.every((u) => !u.alive || u.fleeing)) { down += g ? g.units.length : 0; continue; }
    for (const u of g.units) if (u.alive && !u.dying && !u.evacuatedWound) left++; else down++;
  }
  for (const st of [F.gate, ...(F.outer || [])]) if (st) { if (st.alive) left++; else down++; }
  return [down, down + left];
}];
setStages('k09_imafuku', [['堤を西へ進み、砦の前へ', 0], ['四重の柵を破り今福の砦を奪う', 2], ['奪った砦で木村重成の反撃を止める', 3], ['砦の西の堤で木村・後藤の殿を追い払う', 4]]);
// 12/19 15:10 UTC クラウド今福の持ち主（act --mobile 1455×3・1501×2・1506 の POSLOG：③の守り〔F.step 3〕で砦の西口の白い丸に着くと、共通の「着いた印」（goalsArrived）で
//   右上の今の行が④「砦の西の堤で木村・後藤の殿を追い払う」へ進み、木村重成の反撃を受け止める八十秒のあいだ④の字が出ていた。真田丸と同じく着いた印で見せる行を進めない
//   （済の決め・行き先の印・守りの数えはそのまま。?goalarr=1 で前）
k09_imafuku.goalArrOff = true;
k09_imafuku.holdUnstack = true; k09_imafuku.stackAllAttack = true;   // 11/18 夜50-18：act bot 341秒 鯰江川べりの鉄砲衆7人が (-78,-46) に重なる★★＝共通の渦の散らしを使う（比叡山・稲葉山と同じ）
function k09Spread(rt, g, seat) {
  const A = rt.army;
  // 12/20 00:35 UTC クラウド今福の持ち主（act --mobile 0018-3 ★「491秒 佐竹の後備 15人（鉄砲9）が (-128,4) で一点に重なる」）：撃つ構えの鉄砲（atk.ranged）も
  //   外していたので、鉄砲の多い組は散らしても半ばが同じ一点に残った。撃つ構えの者も渦の席へ寄せる（斬りかかる途中の者は今までどおり外す・?k1220sg=0 で前）
  let al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !(u.atk && (K09_SG_OFF || !u.atk.ranged)) && !u.perch && !u.climb);
  // 堤の組（seat）は組の一部の塊だけでも見る（act 1757-3 ★★「346秒 梅津憲忠の隊 6人・重なり10組」は三十人余りの組の半分に届かず散らさなかった）：
  //   0.5m 内に二人以上を持つ兵を一人見つけたら、その兵の二m 内の者を一つの塊として渦の席へ
  if (seat) {
    const hub = al.find((u) => { let n = 0; for (const v of al) if (v !== u && (v.pos.x - u.pos.x) ** 2 + (v.pos.z - u.pos.z) ** 2 < 0.25 && ++n >= 2) return true; return false; });
    if (!hub) return;
    al = al.filter((v) => (v.pos.x - hub.pos.x) ** 2 + (v.pos.z - hub.pos.z) ** 2 < 4);
    if (al.length < 4) return;
  } else if (al.length < 5) return;
  let close = 0, cx = 0, cz = 0;
  for (let i = 0; i < al.length; i++) { cx += al[i].pos.x; cz += al[i].pos.z; for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; } }
  if (!seat && close <= al.length * 0.5) return;
  cx /= al.length; cz = Math.max(-(WADE - 2), Math.min(WADE - 2, cz / al.length));
  al.forEach((u, i) => {
    const r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4;
    const tx = cx + Math.cos(a) * r, tz = Math.max(-(WADE - 1), Math.min(WADE - 1, cz + Math.sin(a) * r));
    const dx = tx - u.pos.x, dz = tz - u.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.3) return;
    let k = Math.min(1, 1.2 / d), nx = u.pos.x + dx * k, nz = u.pos.z + dz * k;
    const bad = (x, z) => rt.world?.walkable?.(x, z) === false || A.wallBetween?.(u.pos, -1, { x, z }) || A.solids?.length && A.solidBlocked && (A.solidBlocked(u, x, z) || A.solidCrossed?.(u, u.pos.x, u.pos.z, x, z));
    if (bad(nx, nz)) {
      // 12/20 同じ：席への一歩が塀・柱に当たる時は、半歩だけでも寄せる（柵の脇の塊が一人も動かなかった）
      if (K09_SG_OFF) return;
      k *= 0.4; nx = u.pos.x + dx * k; nz = u.pos.z + dz * k;
      if (bad(nx, nz)) return;
    }
    u.pos.x = nx; u.pos.z = nz;
    // 堤の組は一人ずつの行き先も渦の席へ（皆が同じ一点を指していると、散らした後にまた戻って重なる）
    if (seat && u.moveTo && Math.hypot(u.moveTo.x - cx, u.moveTo.z - cz) < 1.5) u.moveTo = { x: tx, y: u.pos.y, z: tz };
    // 12/19 23:00 UTC クラウド今福の持ち主（act --mobile 2210-2 ★「371秒 佐竹の後備 15人（軽い兵14）が (-117,8) で一点に重なる・散らし6秒前」）：
    //   軽い兵は moveTo でなく持ち場（_farWant）へ歩き、渦の席へ寄せても次の数秒で同じ一点へ戻っていた。越前（12/19）と同じく、置いた席を持ち場として留める
    //   （units.js の _farPin。号令・合図・行き先が変われば外れる。数・強さは同じ・?k1219fp=0 で前）
    if (seat && !K09_FP_OFF && (u.qualityAbstract || u.farSim) && u._farWant && u.group) { u._farPin = { x: tx, z: tz, o: u.group.order, s: u.group.signalSerial, qx: u._farWant.x, qz: u._farWant.z, sc: true }; u._farSepO = null; }
    if (u.mesh) { u.mesh.position.x = nx; u.mesh.position.z = nz; }
  });
}
// 12/24 11:20 UTC クラウド今福の持ち主（act --mobile 1109 の逆寄せ：送1・送2 が一人ずつ・送5 が三人で百五〜百十五m 先に湧き、四秒で次の波へ＝ちょびちょび〔K781〕）：
//   共通の本物の兵の上限（K1270）で波が削られていた。河田・根来・賤ヶ岳と同じ共通の口（def.k780CapKeep）で、波を十八人までは上限で削らない（数の書き・強さ・出所は同じ・?k1224ick=0 で前）
// 12/24 14:20 UTC クラウド今福の持ち主（重さの帳 gate 12:35：一コマ中央 +12%＝波の分だけ本物の兵が上限を越えた）：
//   波を送る時（k780Live）に、上限を越える人数だけ、画面の外で本人から九十m より遠く斬り合っていない名無しの兵（筋書きの隊・本人の手勢・名のある将は外す・組に四人は残す）を
//   遠い順に退かせる（despawn＝無傷で遠景へ・討ち取りに数えない）。本物の兵の総数は上限のまま（樫井 12/12 と同じ型・?k1224ib=0 で前）
if (!/[?&]k1224ick=0\b/.test(globalThis.location?.search || '')) {
  k09_imafuku.k780CapKeep = 18;
  if (!/[?&]k1224ib=0\b/.test(globalThis.location?.search || '')) k09_imafuku.k780Live = (rt, all) => {
    const cap = REALCAP_Q, A = rt.army;
    if (!cap || !A?.despawn) return all;
    let alive = 0; for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
    const want = alive + 18 - cap;
    if (want <= 0) return all;
    const P = rt.player.u.pos, pick = [];
    for (const u of A.units) {
      if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.type === 'dummy' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing || u.target || !u.offscreen) continue;
      const g = u.group; if (!g || g.isPlayerSquad || g === rt.flags?.mine || g === rt._k780j?.wave?.g || (g.count || 0) <= 4) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 90) continue;
      pick.push([u, d]);
    }
    pick.sort((a, b) => b[1] - a[1]);
    const left = new Map(); let freed = 0;
    for (const [u] of pick) {
      if (freed >= want) break;
      const g = u.group, c = left.has(g) ? left.get(g) : (g.count || 0);
      if (c <= 4) continue;
      left.set(g, c - 1); A.despawn(u); freed++;
    }
    if (freed && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:退${freed}`);
    return all;
  };
}
k09_imafuku.k780WavePlace = (rt, p) => ({ x: Math.max(-270, p.x - 40), z: 0 });
// 12/12 05:00 UTC クラウド今福の持ち主（act --mobile 0433・0438 の逆寄せの記録：送0〜送2 の二十五人ずつを堤の佐竹の組が先に討ち切り、本人の討ち取りは波ごとに0〜1。
//   送3・送4 は本人が東へ離れる間に波が百二十〜二百七十m 後ろに取り残され、446〜794秒の三百五十秒で討ち取り1）：
//   波の兵は本人でない刃を三割五分に（守将・殿と同じ takeNonPlayer。数・強さ・本人への刃は変えない）、三秒ごとに波の寄せる先を本人の辺りへ（樫井と同じ）
k09_imafuku.k780WaveTick = (rt, wave, dt) => {
  // 12/27 00:30 UTC クラウド今福の持ち主（act --mobile 0012：終の逆寄せの十一波のうち七波が、本人が四十〜八十m 先の波でない敵を六人討っただけで
  //   十〜十五秒で〔了本〕になり、手付かずの二十一人が退かされて次の二十一人が湧く＝波と斬り合わないまま入れ替わる）：
  //   この戦の波は、本人がその波の兵を討った数だけで「本人が崩した」と数える（共通の k780_jikan の mine は全部の討ちを数えるので、波でない討ちの分だけ W.k0 を寄せる。
  //   波の数・強さ・刻・寄せる先は同じ・将が討たれた・崩れた・時切れの替わりは前のまま・?k1227wm=0 で前）
  if (!K09_WM_OFF) {
    const tot = rt.stats?.kills || 0;
    if (wave.k0o == null) { wave.k0o = wave.k0; wave.wm = new Set(); }
    for (const u of wave.g.units) if (!u.alive && u.heroHitAt >= wave.t0) wave.wm.add(u);   // 使い回しの兵の前の命の当たりは数えない
    wave.k0 = Math.min(tot, Math.max(wave.k0o, tot - wave.wm.size));
  }
  // 12/12 19:05 UTC クラウド今福の持ち主（act --mobile 1845・1855 の達成の回が 493・621・672 秒の「退け」で締まり K804 の十二分に届かない。
  //   波が本人に着くと同時に打ち込む四人〔4/4〕に囲まれ、命百→三割二分を十六秒）：逆寄せの間、本人の命が半分を切ったら同時に打ち込むのは三人まで（共通の下限・道明寺と同じ）、七割に戻れば元へ。
  //   波の数・強さ・本人の刃は変えない。?k1212wa=0 で前
  if (!K09_WAVE_ATK_OFF && rt.world?.def) {
    const P = rt.player?.u;
    if (P?.alive && P.hp < P.maxHp * 0.5) rt.world.def.playerAtkMax = 3;
    else if (!P?.alive || P.hp >= P.maxHp * 0.7) rt.world.def.playerAtkMax = undefined;
  }
  wave.k09T = (wave.k09T || 0) - dt;
  if (wave.k09T > 0) return;
  wave.k09T = 3;
  // 12/12 09:30 UTC クラウド今福の持ち主（act --mobile 0908 POSLOG_X 三秒ごと：波は四十五秒で次へ移るが、前の波の兵は味方の刃三割五分のまま本人の辺りに残り、
  //   590〜700秒に本人の二十五歩内の新手が五十二〜八十九人に積み重なって bot は囲まれの退き（避）を二百五十秒続け、波ごとの討ち取り0）：
  //   次の波が出たら、前の波の兵は味方の刃を元に戻し（佐竹の組が普通に斬り合う）、前の波の残りは西の仮橋へ退かせる（一つの波＝二十五人ずつで押し寄せ、前の波と重ねて五十人越えで囲まない。数・強さ・今の波の寄せは変えない）
  //   （09:40 後＝二つ前だけ退かせる形では act 0913 二本とも本人の二十五歩内が三十五〜五十四人に積もり避が百三十秒続いた → 一つ前から退かせる）
  const F = rt.flags, old = F.k09Waves || (F.k09Waves = []);
  if (old[old.length - 1] !== wave.g) {
    for (const g of old) for (const u of g.units) if (u.takeNonPlayer === 0.35) u.takeNonPlayer = null;
    old.push(wave.g);
    for (const g of old.slice(0, -1)) if (!g.routed && g.count > 0) { g.order = 'flee'; g.fleeDir = { x: -1, z: 0 }; g.routed = true; g.focus = null; rt.army.routStep?.(g, 0); }
    // 12/12 13:10 UTC クラウド今福の持ち主（act --mobile 1250・1251：逆寄せの始めに砦の戦いで命が減ったままの本人が一波〜四波で命二割を切り、
    //   共通の「退け、もう十分じゃ」で 549・684 秒に締まった＝K804 の十二分に届かない）：新しい波が来る時（組頭の「息を整えよ」）に命を六割五分まで持ち直す
    //   （一波の数・強さ・本人への刃は変えない。?k1212wh=0 で前）
    const pu = rt.player?.u;
    // 12/12 20:05 UTC クラウド今福の持ち主（act --mobile 1942・1944・1948・1949 の四本＝615〔退〕・819〔退〕・808〔締〕・715〔退〕。傷の出所を hp の差で記すと
    //   波の間の傷の九割が本人の退き（避）の間の波の足軽・弓の四歩内の刃＝波の頭ごとに六割五分から二割まで四十〜五十秒）：持ち直しを八割に（?k1212wh8=0 で六割五分）
    // 12/27 07:25 UTC クラウド今福の一時間の持ち主（K1497・act --mobile 0658：達成 819秒・討82・倒れ0・一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」）：
    //   八割は k780Stay（十二分までは『退』で締めない・命の下限二割）の無かった頃の値。今は退で締まらないので、波ごとの持ち直しを六割五分へ戻す（数・強さ・刃は同じ。?k1227wh=0 で八割）
    const hk = /[?&]k1212wh8=0\b/.test(globalThis.location?.search || '') || (k09_imafuku.k780Stay && !/[?&]k1227wh=0\b/.test(globalThis.location?.search || '')) ? 0.65 : 0.8;
    if (!K09_WAVE_HEAL_OFF && pu?.alive && pu.hp < pu.maxHp * hk) pu.hp = pu.maxHp * hk;
  }
  for (const u of wave.g.units) if (u.alive && !u.fleeing) u.takeNonPlayer = 0.35;
  const p = rt.player?.u?.pos;
  // 12/13 00:45 UTC クラウド今福の持ち主（act --mobile 0021 が 612 秒の「退け」で締まった：二波目の二十五人が本人の立つ所へ寄せ続け、東へ退く本人を後ろからも囲み、
  //   命八割→二割二分を四十八秒・本人の討ち取り0）：波の寄せる先は本人の四歩西（波の来る城の側）にし、堤の上で前から押し寄せる形に（数・強さ・刃は同じ。?k1213wf=0 で前）
  if (p && wave.g.anchor && !wave.g.routed) { wave.g.anchor.x = p.x - (K09_WAVE_FRONT_OFF ? 0 : 4); wave.g.anchor.z = Math.max(-BANK, Math.min(BANK, p.z)); }
  // 12/12 06:45 UTC クラウド今福の持ち主（act --mobile 0544「612秒 取って返す新手 二十一人が (-127,-9) で一点に重なる・行き先無・散らし無」）：
  //   共通の散らし（depth_reserve.js）は組の中に一人でも振りの最中・四m 内の相手を持つ者がいると組ごと散らさない。波の組は本人の辺りへ寄せ続けるので、
  //   振っていない兵の半分より多くが 0.5m 内に重なったら、三秒ごとに一人 1.2m まで渦の席（1.3m 間・堤の縁の内）へ寄せる（跳びの見張りの 2.6m より小さく）
  k09Spread(rt, wave.g, false);
};
k09_imafuku.k780Resume = (rt) => {
  if (!rt.flags.k09AwaitWave) return false;
  rt.flags.k09AwaitWave = false;
  k09_imafuku.win(rt);
  return true;
};

// 12/24 クラウド今福の持ち主（⑥写真の目 act --mobile --render 0938_3：終わりの札が共通の「合戦に勝利／敵を退けた」で今福の戦に合わない）：
//   今福の戦の終わりの札の字（金の勝ちの札・victory_card.js が読む。字だけで兵・描き方は同じ）
k09_imafuku.victoryTitle = '今福の砦を守り抜いた';
k09_imafuku.victoryCaption = '木村・後藤の反撃を、上杉とともに押し返した';
// 12/27 01:45 UTC クラウド今福の一時間の持ち主（K1497・act bot --mobile 描かず 0136：達成 739秒・討70・一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」。
//   終の逆寄せ八波のうち五波が『了将』＝波の侍大将が着いて十〜三十秒で倒れ、本人の討0〜3で次の波へ移った）：越前・諏訪原・雑賀・須々木と同じ共通の
//   def.k780LeadSec（本人が最初に当てた刻から二十五秒より早くは倒れない・本人が当てる前は味方の刃で六割より減らない）。人数・寄せ方・描く物は同じ。?k1227ls=0 で前
if (!/[?&]k1227ls=0(&|$)/.test(globalThis.location?.search || '')) k09_imafuku.k780LeadSec = 25;
// 同じ回の試し 0145：大将との斬り合いが二十五〜二十六秒に延び（了将の波が五十六・四十四秒に）、受けた傷が武将 32→129 に増えて 676秒に命が二割を切り『退』で締めた
//   （K658・K804 の十二分に四十四秒足りない）：賤ヶ岳・道明寺・鳶ヶ巣・木津川口と同じ共通の口 k780Stay＝十二分までは『退』で締めない（命の下限二割は前のまま）。?k1227st=0 で前
if (!/[?&]k1227st=0(&|$)/.test(globalThis.location?.search || '')) k09_imafuku.k780Stay = true;

export { k09_imafuku };
export default k09_imafuku;
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
import { kMap } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { campK } from './b_mid.js';
import { allyGroupK, wallLineK } from './bhelp.js';
moreSteps(k09_imafuku, MORE.k09_imafuku);
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k09_imafuku, [['今福の砦', FORT]]);
// 12/25 05:55 UTC クラウド今福の持ち主（台帳 15086・15114 の［未］act --mobile 0051 ★「774秒 名の無い味方の侍 (-195,38) が行き先 (-185,6) のまま二十秒速0（取って返す新手の段）」）：
//   終の逆寄せ（503秒〜）の間は共通の jikanFrozen で戦の update が止まり、update の中の「川の中の味方を堤の縁へ戻す」寄せ（?k1220sq・fr）が回っていなかった。
//   逆寄せの間も毎コマ回る口（k780HoldTick）で、味方の縁への寄せだけを0.2秒ごとに回す（見えない者は縁の内へ置き・見える者は0.3歩ずつ・数と強さは同じ・?k1225hb=0 で前）
if (!/[?&]k1225hb=0\b/.test(globalThis.location?.search || '')) {
  let hbT = 0;
  k09_imafuku.k780HoldTick = (rt, dt) => {
    if ((hbT -= dt || 0) > 0) return; hbT = 0.2;
    for (const u of rt.army?.units || []) {
      if (!u.alive || u.team !== 0 || u.isStruct || u.perch || u.k09Boat || u.pos.x >= 230 || /舟/.test(u.group?.name || '')) continue;
      const az = Math.abs(u.pos.z); if (az <= WADE) continue;
      const bankAlly = !u.group?._fjR;
      const hid = u.camHidden || u.mesh?.visible === false;
      if (!K09_SQ_OFF && bankAlly && az > WADE + 2 && hid) { u.pos.z = Math.sign(u.pos.z) * (WADE - 1); u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u._cpx = u.pos.x; u._cpz = u.pos.z; u.warpedOnce = true; u._groundReturn = null; if (u.mesh) u.mesh.position.copy(u.pos); continue; }
      const wIn = !K09_FR_OFF && az < 44 && [u.moveTo, u._farWant, u.group?.dest].some((q) => q && Math.abs(q.z) <= WADE + 1);
      if (az < 32 || bankAlly || wIn) {
        if (!hid) { u._groundCheckAt = rt.army.time + 0.5; u._groundReturn = null; }
        u.pos.z = Math.sign(u.pos.z) * Math.max(WADE, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z;
      }
    }
  };
}
function k09DsTick(rt, dt) {
  const F = rt.flags;
  if (!K09_DS_OFF && (F.dsT = (F.dsT || 0) - dt) <= 0) {
    F.dsT = 1;
    // POSLOG_X 2028：残りの少ない組は立て直した途端に共通の士気の上限（動ける者÷初めの数）で士気3に落ち、また崩れて脇差を捨て、四秒ごとに崩れ直していた。
    //   一度立て直した本人の組は崩れない組にする（天王寺の ?k1224sq と同じ。一人ずつの恐れの退きは残る）
    for (const g of rt.squadGroups || []) if ((g.rallied || g.routed) && !g.noRout && g.count) { g.noRout = true; g._dsNR = 1; }   // 崩れている間に付けておけば、共通の rallySquad が立て直した後に崩れ直さない
    for (const u of rt.squad || []) {
      if (!u.alive || u.gone || u.isPlayer || !u.fleeing || !u.dropped || u.downed || u.dragging || u.woundOut || u.rearWound || u.noTarget || u.mounted) continue;
      if (rt.army.time - (u.fleeT ?? rt.army.time) < 12) continue;
      if (u.hand) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
      else if (u.mesh) continue;
      else { u.wpnKind = 'sword'; u.sidearm = true; u.dropped = null; u.range = 0; u.cdBase = 1.7; u.cd = Math.min(u.cd ?? 0.6, 0.6); u.windup = 0.5; u.dmg = 9; u.reach = 1.25; u.reload = null; u.atk = null; u.swing = null; }
      if (u.group && !u.group.routed && u.group.isPlayerSquad) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.target = null; u.atk = null; u.aiT = 0.3; }
    }
  }
}
// 12/26 05:15 UTC クラウド今福の持ち主（act --mobile 0459 POSLOG_X 723秒：逆寄せの波の兵の芯が堤の外の川（z −16〜−28・湿地の縁 13.5 より外）に残り、
//   川の中の佐竹の兵と斬り合って、堤の本人には届かなかった＝締めの段が味方任せ）：味方と同じく、波の兵も湿地の縁より外なら0.2秒ごとに0.3歩ずつ縁へ戻す
//   （見えない者も歩みは同じ。数・強さ・寄せる先は同じ・?k1226wz=0 で前）
const K09_SH_OFF = /[?&]k1227sf=0\b/.test(globalThis.location?.search || '');
const K09_WR_OFF = /[?&]k1226wr=0\b/.test(globalThis.location?.search || '');
if (!/[?&]k1226wz=0\b/.test(globalThis.location?.search || '')) {
  const h0 = k09_imafuku.k780HoldTick; let wzT = 0;
  k09_imafuku.k780HoldTick = function (rt, dt) {
    if ((wzT -= dt || 0) <= 0) {
      wzT = 0.2;
      const g = rt._k780j?.wave?.g;
      if (g && !rt._k780j.done) for (const u of g.units) {
        if (!u.alive || u.fleeing || u.isStruct || u.perch) continue;
        const az = Math.abs(u.pos.z); if (az <= WADE) continue;
        // 12/26 13:00 UTC クラウド今福の持ち主（act --mobile 1245-2・1254 POSLOG_X：共通の「見える所に湧かせない」が波の兵を堤の南の川 z −95〜−99 へずらし、
        //   送5 の芯が本人から百七〜百二十八m・脛より深い川を百秒歩いて着かず時切れ）：川の奥（縁から二十m 超）の兵は、今も行き先の縁の席も画面の枠の外の時だけ
        //   縁の内へ置く（映っている兵は動かさない・数・強さ・寄せる先は同じ・?k1226wr=0 で前）
        if (!K09_WR_OFF && az > WADE + 20 && (u.camHidden || u.mesh?.visible === false) && !inFrameSpot(rt, u.pos.x, u.pos.z, 3) && !inFrameSpot(rt, u.pos.x, Math.sign(u.pos.z) * (WADE - 1), 3)) {
          u.pos.z = Math.sign(u.pos.z) * (WADE - 1); u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u._cpx = u.pos.x; u._cpz = u.pos.z; u.warpedOnce = true; u._groundReturn = null; if (u.mesh) u.mesh.position.copy(u.pos);
          rt._k780j.wrN = (rt._k780j.wrN || 0) + 1;
          continue;
        }
        u.pos.z = Math.sign(u.pos.z) * Math.max(WADE, az - 0.3); if (u.mesh) u.mesh.position.z = u.pos.z;
        if (!(u.camHidden || u.mesh?.visible === false)) { u._groundCheckAt = rt.army.time + 0.5; u._groundReturn = null; }
      }
    }
    return h0 ? h0.call(this, rt, dt) : undefined;
  };
}
// 終の逆寄せ（503秒〜）の間は共通の jikanFrozen で update が止まるので、上の脇差の手（?k1225ds）は逆寄せの間も毎コマ回る口（k780HoldTick）からも回す
//   （POSLOG_X 2019：逆寄せの 706秒に崩れて五十二秒の組の者が得物を捨てたまま五十一m 先に逃げていた）
{ const h0 = k09_imafuku.k780HoldTick;
  k09_imafuku.k780HoldTick = function (rt, dt) { if (!K09_DS_OFF) k09DsTick(rt, dt); return h0 ? h0.call(this, rt, dt) : undefined; };
}
// 12/26 続きの段（と締めの後）で、本人の四十五歩より東に残った佐竹の三組を本人の二十八歩後ろへ控えのまま歩かせる（?k1226tf=0 で前）。
//   18:20 UTC クラウド今福の持ち主（1711〜1727 POSLOG_X：締め k652m 'done' の後は終の逆寄せで共通の jikanFrozen が戦の update を止め、F.tf4T が止まったまま
//   梅津・渋江・戸村が (-123〜-200) に残った）：update と逆寄せの間も毎コマ回る口（k780HoldTick）の両方から回す（?k1226tg=0 で逆寄せの間は回さない＝前）
// 12/27 06:00 UTC クラウド今福の持ち主（act --mobile 0542 三本の POSLOG_X：渋江の討死で東へ退かせた組が、三本のうち二本で退かずに堤の西 (-121〜-154) に残り attack で斬り合いへ戻った）：
//   根＝退きの下知（shibueFalls）は一度きりで、その後を共通の寄せが毎コマ書き換えていた（ally_charge.js の本人の斬り合いへの呼び・guard_refill.js の本人の守り・
//   b_depth.js の sendFriends・③の控えの要の戻し）。どれも retreatOnly を見ない口なので、組の持ち主のこの戦で毎半秒、退く先（KEEP.x+90）へ着くまでは retreat、
//   着いたら hold・aggro 8（十歩内だけ受ける）に戻す（数・強さは同じ。?k1227sf=0 で前）
function k09ShibueKeep(rt, dt) {
  const F = rt.flags, g = F.shibue;
  if (K09_SH_OFF || !g || !g.k09Withdrawn || !g.count || g.routed || (F.shkT = (F.shkT || 0) - dt) > 0) return;
  F.shkT = 0.5;
  const home = { x: KEEP.x + 90, z: 0 }, c = g.center();
  if (!g.k09Home && Math.hypot(c.x - home.x, c.z - home.z) < 10) g.k09Home = true;
  g.retreatOnly = true; g.stay = false; g.focus = null; g._apCharge = false;
  if (!g.k09Home) {
    if (g.order !== 'retreat' || !g.dest || Math.abs(g.dest.x - home.x) > 1) { g.order = 'retreat'; g.aggro = 2; g.dest = { x: home.x, z: home.z }; g.anchor = K09_KN_OFF ? { x: home.x, z: home.z } : { x: c.x, z: c.z };   /* 1/02 要は兵の真ん中から退く先へ歩かせる（一息に九十歩東へ置くと兵が L24 で崩れに数えられた・せっかち 1103 渋江 90・?k0102kn=0 で前） */ g.facing = WESTWARD; g.path = null; g.keepMoveOrder = false; g.marching = false; }
    // 1/02 12:45 UTC クラウド今福の持ち主（せっかち --mobile ?fawhy=1 1220：隊列の崩れの頭 渋江政光の組 110＝retreat・line・L8〜12 が 34）：
    //   共通の歩みの合わせ（marchPace）は move だけで retreat には掛からず、敵に向いたまま後ずさる兵を要が置いて九十歩東へ先に行っていた。
    //   半秒ごとに要が兵の真ん中より三歩を越えて先なら、真ん中から退く先へ三歩の所へ引き戻す（兵を消さない・所・数・強さは同じ。?k0102sr=0 で前）
    else if (!K09_SR_OFF && g.order === 'retreat' && g.anchor) {
      const ax = g.anchor.x - c.x, az = g.anchor.z - c.z, hx = home.x - c.x, hz = home.z - c.z, hd = Math.hypot(hx, hz);
      if (hd > 3 && Math.hypot(ax, az) > 3) { g.anchor.x = c.x + hx / hd * 3; g.anchor.z = c.z + hz / hd * 3; }
    }
  } else if (g.order !== 'hold' || g.aggro !== 8 || !g.anchor || Math.abs(g.anchor.x - home.x) > 1) { g.order = 'hold'; g.dest = null; g.aggro = 8; g.anchor = { x: home.x, z: home.z }; g.facing = WESTWARD; }
}
const K09_SR_OFF = /[?&]k0102sr=0\b/.test(globalThis.location?.search || '');
// 1/02 13:30 UTC クラウド今福の持ち主（せっかち --mobile ?fawhy=1 1258・1303：隊列の崩れの頭 渋江政光の組 88｜move・column・L8・as2 が 28＋8＋6、梅津憲忠の隊も 8〜14）：
//   POSLOG_X 1303 で始めの堤の行軍（18〜64秒）の渋江は遅れ L6.0〜6.6・要の歩み 1.6 のまま四十秒。共通の歩みの合わせ（marchPace）は遅れ 6.5 を越えた時だけ待ち、
//   その手前は「兵の歩みの六割五分・下は 1.6」で進むので、かかれ前の歩き（1.6）の兵と要が同じ速さになり、始めに開いた六m の遅れが縮まず崩れに数えられた。
//   先手の三つの組（梅津・渋江・戸村）が move で誰も斬り合わず遅れ 4.5〜30m の間だけ、毎コマ要の進みを半分に戻す（兵は 1.6 で要は 0.8＝二秒で遅れが縮む）。
//   要が一コマに一m 越え動いた時（置き直し）は戻さない。兵は消さない・所・数・強さ・行き先は同じ。新しい物は作らない（数の代入だけ）。?k0102mk=0 で前
const K09_MK_OFF = /[?&]k0102mk=0\b/.test(globalThis.location?.search || '');
function k09MarchKeep(rt) {
  if (K09_MK_OFF) return;
  const F = rt.flags;
  for (let i = 0; i < 3; i++) {
    const g = i === 0 ? F.satake : i === 1 ? F.shibue : F.tomura;
    if (!g || !g.anchor) continue;
    const lag = g._mvLag || 0;
    if (g.order === 'move' && !g.isPlayerSquad && lag > 4.5 && lag < 30 && !(g._mvWait > 0) && g._k09mkX != null && Math.abs(g.anchor.x - g._k09mkX) + Math.abs(g.anchor.z - g._k09mkZ) < 1 && !k09MkFighting(g)) {
      g.anchor.x -= (g.anchor.x - g._k09mkX) * 0.5; g.anchor.z -= (g.anchor.z - g._k09mkZ) * 0.5;
    }
    g._k09mkX = g.anchor.x; g._k09mkZ = g.anchor.z;
  }
}
function k09MkFighting(g) { const us = g.units; for (let j = 0; j < us.length; j++) { const u = us[j]; if (u.alive && (u.target || u.atk)) return true; } return false; }
const K09_IU_OFF = /[?&]k0102iu=0\b/.test(globalThis.location?.search || '');
const K09_TI_OFF = /[?&]k1227ti=0\b/.test(globalThis.location?.search || '');
function k09TfTick(rt, dt) {
  k09ShibueKeep(rt, dt);
  const F = rt.flags;
  if (K09_TF4_OFF || !(F.k652m === 'on' || F.k652m === 'done') || (F.tf4T = (F.tf4T || 0) - dt) > 0) return;
  F.tf4T = 2;
  const pp = rt.player?.u?.alive ? rt.player.u.pos : null;
  if (pp) [F.satake, F.shibue, F.tomura].forEach((g, i) => {
    if (!g || !g.count || g.routed || g.k09Withdrawn || g.stay || g.units.some((u) => u.perch)) return;
    const c = g.center();
    // 12/27 23:30 UTC クラウド今福の持ち主（act --mobile 2321-3 ★「552秒 戸村義国の組 n=1 attack (-118,-1)・着いて待つ・二十秒」・16:00 の行の 547秒 n6 (-117,-4) も同じ所）：
    //   本人の十五〜四十五歩東（砦の中）に残った組は、攻めの下知のまま砦の柵（wallBetween）越しの敵へは寄らず（army_think の NE_FOE_STAND_OPEN）、将は寄らない作り（busho）なので立っていた。
    //   誰も斬り合っていない組なら、十五歩より東でも四十五歩と同じく本人の後ろの堤へ控えさせる（斬り合い中の組はそのまま。数・強さは同じ。?k1227ti=0 で前）
    if (c.x - pp.x < (!K09_TI_OFF && !g.units.some((u) => u.alive && (u.target || u.atk)) ? 15 : 45)) return;
    const to = { x: Math.max(-262, pp.x + 28 + i * 7), z: (i - 1) * 3 };
    g.onArrive = null; g.calm = false;
    // 1/02 11:15 UTC クラウド今福の持ち主（台帳 19995 の未：せっかち 1032 の⑦ 431秒に戸村の要が五十m 飛ぶ L35）：
    //   要が三歩より遠い時は置き直さず move の行き先で歩かせ（兵は要について来る）、近ければ今まで通り hold で置く（所は同じ・?k0102kn=0 で前）
    if (!K09_KN_OFF && g.anchor && Math.hypot(g.anchor.x - to.x, g.anchor.z - to.z) > 3) { g.order = 'move'; g.keepMoveOrder = false; g.dest = to; return; }
    g.order = 'hold'; g.dest = null;
    g.anchor = to;
  });
}
if (!/[?&]k1226tg=0\b/.test(globalThis.location?.search || '')) {
  const h0 = k09_imafuku.k780HoldTick;
  k09_imafuku.k780HoldTick = function (rt, dt) { k09TfTick(rt, dt); return h0 ? h0.call(this, rt, dt) : undefined; };
}
// 12/27 02:10 UTC クラウド 今福の一時間の持ち主（K1497・K781。act bot --mobile 描かず THREE_LOCAL 0159：締めの逆寄せ十波のうち八波が〔了将〕で、
//   三・四・五・七波目は本人の六十九〜七十二m 先で波の侍大将が味方に討たれ、十九人の波が本人と一太刀も交えず崩れて次の波へ移った＝本人の討 0 のまま締めが進む）：
//   雑賀・諏訪原・越前・長篠と同じ共通の口（k780_jikan の def.k780LeadSec）で、波の侍大将は本人が当てる前は味方の刃で六割より減らず、
//   本人が当ててから二十五秒より早くは倒れない（大将を討てば波が崩れる決まり・人数・出所・寄せ方・描く物は同じ）。?k1227ls=0 で前。紙 docs/specs/k09_imafuku_tsuzuki_1226.md の末
if (!/[?&]k1227ls=0(&|$)/.test(globalThis.location?.search || '')) k09_imafuku.k780LeadSec = 25;

// k0102hs（1/02 15:20 UTC クラウド今福の持ち主・せっかち bot --mobile 描かず speed4 1458・1502 二本の「後ろ向きに進む兵 4・12（佐竹義宣の旗本 hold）」）：
//   大坂の前田利光の本陣（b_osaka osk0102hs・同じ日）と同じ型＝陣幕の内の旗本の持ち場が幕・床几の当たりに掛かり、歩む力のまま一歩も進まず後ろ歩きの足踏み。
//   → 佐竹義宣の旗本（hold）だけ、歩む力があるのに二秒続けて〇・一五m も進まない者は、その持ち場を今の立ち所（要からの差）に替える（一秒に一度・二十五人だけ見る）。
//   数・強さ・出し入れ・並びの形は同じ。共通は触らない。?k0102hs=0 で前。紙 docs/specs/k09_hata_unstick_0102.md
const K09_HS_OFF = /[?&]k0102hs=0\b/.test(globalThis.location?.search || '');
const K09_HS_W = new WeakMap();   // 兵に字を足さない（兵の字の見張り）
function k09HataUnstick(rt, dt) {
  const F = rt.flags;
  if ((F._k09HsT = (F._k09HsT || 0) + dt) < 1) return;
  F._k09HsT = 0;
  let g = F._k09HsG;
  if (!g || !g.units) {
    if ((F._k09HsN = (F._k09HsN || 0) + 1) % 10 !== 1) return;
    g = null;
    for (const o of rt.army.groups || []) if (o && o.team === 0 && o.name === '佐竹義宣の旗本' && typeof o.slotPos === 'function') { g = o; break; }
    if (!g) return;
    const orig = g.slotPos, ov = g._k09HsOv = new Map();
    g.slotPos = function (i, n, out) { const o = ov.get(i); if (o) { out = out || {}; out.x = this.anchor.x + o.x; out.z = this.anchor.z + o.z; return out; } return orig.call(this, i, n, out); };
    F._k09HsG = g;
  }
  if (g.order !== 'hold' || !g.anchor) return;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.target || u.atk || !(u.slot >= 0) || !u.mv) continue;
    let X = K09_HS_W.get(u); if (!X) K09_HS_W.set(u, X = { x: u.pos.x, z: u.pos.z, n: 0 });
    const walk = Math.hypot(u.mv.x, u.mv.z) > 0.8, still = Math.hypot(u.pos.x - X.x, u.pos.z - X.z) < 0.15;
    X.n = walk && still ? X.n + 1 : 0; X.x = u.pos.x; X.z = u.pos.z;
    if (X.n >= 2 && !g._k09HsOv.has(u.slot)) { g._k09HsOv.set(u.slot, { x: u.pos.x - g.anchor.x, z: u.pos.z - g.anchor.z }); X.n = 0; F._k09HsFix = (F._k09HsFix || 0) + 1; }
  }
}
