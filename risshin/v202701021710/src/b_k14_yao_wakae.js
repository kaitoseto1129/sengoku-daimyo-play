// ======================================================================
// 徳川編 14　八尾・若江の戦い（慶長二十年 1615・五月六日の朝）　大坂夏の陣、河内の田の中の二つの戦
// 筋書きの正：docs/chapter3_tokugawa.md の「14. 八尾・若江」。一つの大きな地図で二正面を同時に戦う。
// 右（北）＝若江：木村重成のおよそ四千七百と、井伊直孝の赤備えおよそ三千二百の正面の戦い。木村重成は討死（必ず）。
// 左（南）＝八尾：長宗我部盛親のおよそ五千三百が長瀬川の堤に伏せ、藤堂高虎の五千を迎え撃つ。
//   藤堂の先手は崩れ、藤堂高刑・桑名吉成らが次々に討たれる。若江で木村が崩れると、横を突かれるのを恐れて長宗我部は大坂へ退いた。
// 主人公は徳川方、井伊直孝の手に付く。手本の調べ：docs/battle_refs/k14_yao_wakae.md
// 見せかけの軍勢は置かない（AA・AF・AP9・AQ6・AT4）。見える兵は全部本物で、初めから持ち場に並ぶ（湧かせない。AT17）。
//   兵の比は史実どおり：徳川方 8200（井伊3200・藤堂5000）対 大坂方 10000（木村4700・長宗我部5300）。本物もおよそ百対百二十。
//   井伊直孝・藤堂高虎は後ろの本陣、長宗我部盛親は長瀬川の向こうの本陣で旗本に囲まれ動かない（AR3・AT3）。木村重成は史実で自ら戦ったので若江の堤に。
// 段（11/8 kaito docs/toku15_plan_1108.md の 14：主人公は真ん中から、まず八尾、伝令を受けて若江へ移る）：
//   ①八尾の北の長宗我部の横の備 ②若江の南の田の内藤長秋の隊 ③北の田の山口弘定の隊 ④若江の堤の木村重成
// 勝ち＝木村重成が討たれて若江が崩れ、横を突かれるのを恐れた長宗我部が八尾から大坂へ退く（二つの戦場がつながる）。刻限だけでは達成にも負けにもしない。
// 向き：北が -z、東が +x。徳川方は東（生駒の麓の方）から西（大坂）へ向かう。西を向くと右が若江、左が八尾。
// 地形：国土地理院の標高（asset_dem_yaowakae.js。node prototype/tools/dem.mjs yaowakae で作る）。河内の低い田で起伏はほぼ無い。
//   今の道や堤の高まりは丸めて薄め、旧大和川の分かれ（玉串川・長瀬川）と堤は手で描き戻す。間隔は縮めた復元（実の若江と八尾は 2km あまり）。
// ======================================================================
import { tanboWater } from './v1_tanbo.js';
import { BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k14_yao_wakae');   // K834 共通の倍（field_wide.js）
import { demDetail } from './dem.js';
import { nobori } from './props.js';
import { RANKS } from './state.js';
import { GENERALS } from './units_data.js';
import { sfx } from './audio.js';
import { kakareNow } from './kakare.js';   // 01/01 クラウドさ：立った伏せ槍はすぐ駆ける
import { nm, prewarmLooks } from './bhelp.js';
import { prewarmRunner } from './denrei.js';
import { SH, shSide, allyGroup, enemyGroup, shMe, shGhostTick } from './k14/side.js';   // K661：両軍の側（元の戦と長宗我部編 c15 が同じ setup・update を使う）
import { distToPolyline } from './world.js';
import { sightPoint, sightScreenUnit } from './battle_sight.js';
import { KIT } from './b_nagashinojo.js';
import { timeslipField } from './timeslip_field.js';
import { KILLS, cut, standing as fieldStanding } from './stages.js';
import { setStages } from './b_k_help.js';
import * as jin14 from './k14/jindate.js';
import { DEPTH14 } from './k14/depth.js';
import { k281Tick, k281Stat } from './k281_count.js';
import { keepReserve } from './k281_reserve.js';
import { fujinRealN as fujinRealNYW } from './fujin_layout.js';
import { takatoMemCap as memCapYW } from './takato/memcap.js';   // 11/30 stall_kick 係（K659）：携帯で本物の兵を上限 250 の内へ
import { isTouch as isTouchYW } from './touch.js';   // 陣立ての表（army_depth.js）   // 二正面の軽い大軍と遠くの乱戦・家臣の守り・棒立ちなし（11/8）

import { isEn, addEn } from './i18n.js';
import { realCapOf as realCapOfYW } from './device_tier.js';   // 12/24 段2 の物見の枠を携帯の本当の上限で空ける
const TN_GRID = typeof location === 'undefined' || !/[?&]k1212tn=0(&|$)/.test(location.search);
if (isEn()) { try { addEn((await import('./i18n_k14_yao_wakae.js')).default); } catch (e) {} }
BATTLE_ASSETS.k14_yao_wakae = Object.freeze([...assetsForBattle('k14_yao_wakae')]);
const dem = null; // 標高の素材は素材の枝で入れる（今は平らな地形）

// ---- 場所（ゲームの座標。1 は実の 12m ほど） ----
const DEM_XY = 12;
const START = { x: 96 * WD, z: 6 * WD };            // 主人公の寄せ口（二つの戦場の真ん中の東。左＝南に八尾、右＝北に若江）
const II_FRONT = { x: 86 * WD, z: -92 * WD };       // 井伊勢の寄せ口（若江の東の田）
const WAKAE = { x: -6 * WD, z: -96 * WD };           // 若江の堤（木村重成の陣）
const YAMA = { x: 16 * WD, z: -128 * WD };           // 木村の右翼・山口弘定（北）
const NAITO = { x: 14 * WD, z: -66 * WD };           // 木村の左翼・内藤長秋（南）
const YAO = { x: -150 * WD, z: 108 * WD };           // 長宗我部盛親の本陣（長瀬川の堤の向こう）。11/20 K458：−84→−150（x −40 を軸に西へ2.5倍・大坂の奥の備も同じ。fujin_layout.js mkOsakaWide）
const YAO_FRONT = { x: 2 * WD, z: 100 * WD };        // 八尾の前線（藤堂勢と長宗我部勢がぶつかる所）
const CHO_A = { x: -22 * WD, z: 100 * WD };          // 長宗我部の先手（長瀬川の堤の前）
const FUSE = { x: -48 * WD, z: 98 * WD };            // 長瀬川の東岸の堤上に伏せた槍（①で主人公の目の前で一斉に立つ）
const FLANK = { x: -22 * WD, z: 70 * WD };           // 長宗我部の横の備（先手の北の端。北から突く所）
const FLANK_GO = { x: FLANK.x + 10, z: FLANK.z - 16 };   // ④で井伊の隊が駆ける先（一度だけ出す。行き先を替え続けると隊は合図を待って動かない）
const TODO_HQ = { x: 118 * WD, z: 118 * WD };        // 藤堂高虎の本陣
const II_HQ = { x: 122 * WD, z: -104 * WD };         // 井伊直孝の本陣
const TAMA = [[46 * WD, -260 * WD], [40 * WD, -150 * WD], [48 * WD, -60 * WD], [40 * WD, 30 * WD], [46 * WD, 140 * WD], [40 * WD, 260 * WD]];        // 玉串川（北へ流れる）
// 11/19 クラウド持ち主 ⑥（180秒 長瀬川に立つ写真：川面が灰色の石の板）：旧大和川の分かれは土砂の多い天井川で、五月の細流は濁る。浅い所は泥の茶緑、深い所は暗い茶。
const MUDDY = [0x4a4a32, 0x2a2a1c];
const NAGASE = [[-62 * WD, -260 * WD], [-56 * WD, -150 * WD], [-64 * WD, -40 * WD], [-52 * WD, 60 * WD], [-58 * WD, 160 * WD], [-52 * WD, 260 * WD]]; // 長瀬川（八尾の堤）
const WAKAE_DIKE = [[-8 * WD, -150 * WD], [-6 * WD, -120 * WD], [-8 * WD, -96 * WD], [-5 * WD, -70 * WD], [-8 * WD, -44 * WD]];   // 若江の堤（村の東を南北に通る。木村の本隊が立つ）
const ROAD = [[250 * WD, -40 * WD], [160 * WD, -60 * WD], [90 * WD, -20 * WD], [44 * WD, 0], [-10 * WD, 10 * WD], [-60 * WD, 6 * WD], [-250 * WD, 0]];  // 東西の道（八尾と若江の間）
// ①は前の字（南の八尾へ駆け、藤堂勢を押す…伏せ槍を退ける・40字）が 874×402 の右上の札で五行に折れ、画面の半分を覆った（11/11 見回り さ）。札は一行か二行に。
// 11/17 クラウド kaito2（K365 874×402）：④は「立／つ木村重成」と名の途中で折り返していた。名を頭に置く／11/18 ②③も二行に収まる長さに（iMac の検品：②が切れる）
// 1/02 競4-2（docs/specs/k0102_yao_ihara.md）：③は、川手良列の討死の後に先手を継いだ庵原朝昌が山口の手に囲まれる。本人が駆け寄って助け、山口の隊を退ける。?k0102ih=0 で前の「山口弘定を追い払う」
const K0102IH = !globalThis.process?.versions?.node && !/[?&]k0102ih=0(&|$)/.test(globalThis.location?.search || '');
const STEP_TEXT = ['', '八尾で長宗我部の横の備と伏せ槍を退ける', '内藤長秋を追い払う',
  K0102IH ? '山口勢に囲まれた庵原朝昌を救え' : '山口弘定を追い払う', '木村重成を若江の堤で討つ'];   // 「崩す」は使わない（kaito_standard 三1）
// 11/19 07時 クラウド持ち主 ⑥写真230秒（874×402）：「内藤長秋の／隊を追い払う 0/11」と名の後の「の」で折れた→「の隊」を外し、折れ目を「を」の後だけにした
// 段が変わる時の中央の青い札は右上の任務と同じ字で、874×402 では右上の札の下端に重なっていた（11/11 見回り さ・賤ヶ岳と同じ直し）。この戦では出さない。
function yaoNoBlueCall(rt) {
  const root = rt.hud?.root;
  if (!root || typeof document === 'undefined') return;
  root.classList.add('yao-goals');
  const style = document.createElement('style');
  style.textContent = 'html:root body #hud#hud#hud.yao-goals #center-call .cc.blue { display:none !important; }';
  document.head.appendChild(style);
  const dispose = rt.dispose;
  rt.dispose = function () { root.classList.remove('yao-goals'); style.remove(); return dispose?.call(this); };
}
const STEP_T = [0, 34, 30, 30, 50];   // 12/05 21:15 UTC クラウド八尾の持ち主（act --mobile 描かずの足跡：段1は着いて十四秒で伏せ槍が立ち、その後四十五秒で締め＝段1 114〜131秒）：八尾40→34秒（数・強さ・段の数は同じ）
//   // 12/05 18:30 UTC クラウド八尾の持ち主（act --mobile 447秒・中学生 474秒で七分を越えた。描かずの足跡 _k14_s4trace.mjs act：段2は着いて押し50秒・段3も押し50秒で締め、その間の討ち取りは四十秒で五〜八人）：八尾45→40・内藤と山口38→30秒（数・強さ・段の数は同じ）
// 以前 [0, 45, 38, 38, 50]   // 12/05 10:25 UTC クラウド八尾の持ち主（せっかち --mobile 484秒・段2 88秒・段3 87秒＝着いて刻限45秒＋後の待ち15秒）：内藤・山口の刻限を45→38秒・後の待ち15→10秒（数・強さは同じ）
// 以前 [0, 45, 45, 45, 50]   // 12/05 05:55 クラウド八尾の持ち主（せっかち --mobile 543秒「一つの戦が長い」・描かずの足跡 5秒ごと）：段1は着いて伏せ槍が立ってから八十五秒、段2は着いて八十六秒、刻限の後の待ちまで斬り合いが続き（段1 138秒・段2 115秒）、全体が七分を超えた。八尾・内藤の刻限を六十→四十五。
// 以前 [0, 60, 60, 45, 50]   // 11/20 K458（クラウド kaito2）：若江の三段の刻限を詰めた（act bot 493秒・段3 179秒・段4 137秒→全体を7分の内へ。広げた戦場の分の余り）。
// 以前 [0, 60, 80, 70, 70]。11/18 08時：伏せ槍が横の備の半ばで立つようになり、八尾の刻限を八十→六十（段1が198秒に延びる回があった）
// 元の書き：現地へ着いてからの秒。長引けば味方の押しが強まる（負けにも、果たせなかった印にもしない。二5・三3・十二3）
const STEP_AT = [null, FLANK, NAITO, YAMA, WAKAE];
const YW_S3R_OFF = typeof location !== 'undefined' && /[?&]k1228s3r=0\b/.test(location.search);
const YW_KIM_OFF = typeof location !== 'undefined' && /[?&]k1228kim=0\b/.test(location.search);   // 12/28 09時 木村の本隊の手応え（紙 docs/specs/k14_kim_1228.md）
const PIN_NAME = ['', '八尾の横の備', '若江の内藤隊', '若江の山口隊', '若江の木村重成'];
const NAITO_GO = { x: NAITO.x + 22, z: NAITO.z + 10 };   // ②で八尾から若江の南の田へ駆ける先
// 11/18 23時 クラウド持ち主：八尾から若江へ戻る四十秒余り、田に敵が一人もいなかった（K306 の物見・小競り合いの段）。
//   内藤の隊が南の田の畦に出した物見（弓二・足軽三）が、駆け戻る井伊勢を矢で迎え、三人を切ると内藤の陣へ退く。
const MONOMI = { x: 26 * WD, z: -26 * WD };   // 八尾へ向かう道（START→FLANK_GO）から六十歩外・内藤の持ち場の四十歩手前
// 11/19 04時 クラウド持ち主（act bot 345秒「庵原朝昌の隊の足軽 行き先(38,-148)・隊速0 で二十秒」）：前の x+22 は玉串川の堤の内の法（川筋から四歩）で、
//   庵原の行き先 (38,-148) は流れの中だった。横十歩の備が川と堤に掛かり着けず止まった。川筋から十四歩の田（x+10）へ寄せる。
const YAMA_GO = { x: YAMA.x + 10, z: YAMA.z };   // ③で赤備えが北の田へ寄せる先
const KEEP = 0.4;                          // 段の隊は四割まで減れば崩れて退く（倒す数＝六割）
const ARMOR = KIT.ARMOR;
// 井伊の赤備え・藤堂勢・木村勢・長宗我部勢の装い
const II = { armor: ARMOR.akazonae, cloth: 0x8e2a1e, lace: 0xa0402a, flag: 'ii' };
const TODO = { armor: 0x24221f, cloth: 0x4a4632, lace: 0x5a5a3a, flag: 'todo' };
const KIMURA = { armor: 0x2c2a2a, cloth: 0x4a3a2a, lace: 0x6a5a2a, flag: 'toyotomi' };
const CHOSO = { armor: 0x2a2622, cloth: 0x3a4a2a, lace: 0x4a6a2a, flag: 'chosokabe' };
// 野の途中の斬り合いの組（update で立てる）：todoO・choO と同じ構え（setup の内の定数は update から見えない）
const YW_TODO_O = { faction: 'tokugawa', facing: -Math.PI / 2, order: 'hold', noRout: true, formation: 'yari' };
const YW_CHO_O = { faction: 'toyotomi', facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, noRout: true, formation: 'yari', morale: 96 };
const dress = (list, kit) => list.map((s) => ({ ...s, o: { ...kit, ...(s.o || {}) } }));
// 名のある武将の姿（その人だけの具足・兜・陣羽織）
const LOOK = {
  井伊直孝: { armor: 0xa52b1c, lace: 0x6b5a40, hat: 'kabuto_tentsuki', mon: 'ii', horse: true },   // 手本：docs/generals_look_1108/井伊直孝.md（燻韋威・陣羽織は伝わらない）
  // 重成は白い母衣を負って馬上で戦い、庵原朝昌の十文字槍に母衣を掛けられて落ちたと伝わる（battle_learn）
  木村重成: { horo: 0xe8e2d4, horse: true }, // 具足・兜・紋は共通の復元案に揃える。母衣は従来の伝承表現。
  長宗我部盛親: { horse: true }, // 甲冑・兜・旗は共通表の復元案に揃える。
  藤堂高虎: { armor: 0x151312, lace: 0x3a3a2a, hat: 'kabuto_t', haori: 0x3a2a1a, mon: 'todo', horse: true },
  山口弘定: { armor: 0x2a2420, lace: 0x7a5a2a, hat: 'kabuto_f', haori: 0x4a3a22 },
  内藤長秋: { armor: 0x22241e, lace: 0x6a4a3a, hat: 'kabuto_w', haori: 0x3a2e24 },
  藤堂高刑: { armor: 0x24221f, lace: 0x5a4630, hat: 'kabuto_m', haori: 0x3a3424 },
  桑名吉成: { armor: 0x22241e, lace: 0x4a5a3a, hat: 'kabuto_f', haori: 0x2e3a2a },
  庵原朝昌: { armor: 0x9a2a1c, lace: 0xa0402a, hat: 'kabuto_f', haori: 0x7a1a12 },
  川手良列: { armor: 0x9a2a1c, lace: 0xa0402a, hat: 'kabuto_m', haori: 0x7a1a12 },
  安藤重勝: { armor: 0x9a2a1c, lace: 0xa0402a, hat: 'kabuto_f', haori: 0x6a1a12 },
};
// 12/30 クラウド v1（K1756-127）：内藤と山口は顔の表（GENERALS）に名が無く、名の無い侍と同じ具足で立っていた。樫井・鴫野と同じ口で足す（無い時だけ）。
//   具足は今ある「普通の当世具足」の形を busho3d.js の V1_H が名で引く（内藤＝紺・山口＝茶）。歳は伝わらないので中年に。?v1kata=0 で前（形は busho3d.js の V1_H）
if (typeof location === 'undefined' || !/[?&]v1kata=0(&|$)/.test(location.search)) {
  const f0 = { w: 1.05, jaw: 1.1, chin: 1, cheek: 1, gaunt: 0.2, brow: 1.2, nose: 1, nw: 1.1, eye: 1.1, t: 5, hair: 0x15110d };
  const give = (name, face) => { GENERALS[name] ||= { horo: 0, haoriMonCol: 0xe6dfcf, skin: 0x9c7453, ...LOOK[name], haori: 0, mon: 'toyotomi', face: { ...f0, ...face } }; };
  give('内藤長秋', { age: 36, jaw: 1, beard: { mus: 0.5, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.3 } });
  give('山口弘定', { age: 45, brow: 1.4, jaw: 1.2, beard: { mus: 0.8, musW: 1, droop: 0.4, goat: 0.3, side: 0.3, stub: 0.7 } });
}
const named = (name, type = 'samurai', o = {}) => ({ type, n: 1, o: { name, ...LOOK[name], ...o } });

const sm = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// 深手で伏せた者を案内し続けない。残兵・同行・行き先を同じ戦力判定に揃える。
const standing = (u) => !!u && fieldStanding(u) && !u.downed && !u.rearWound && u.hp > 0;
const stepAlive = (F) => aliveN(F.stepG) + (F.step === 1 ? aliveN(F.fuseG) : 0);   // 八尾では横の備と伏せ槍を合わせて数える
const live = (g) => g && g.units.some(standing);
// 段が変わっても、退く下知と敗走を前進・攻撃で取り消さない。
const canMarch = (g) => live(g) && !g.routed && g.order !== 'retreat' && g.order !== 'flee';
// 深手で戦えない者・後送済みの者は、目標の残兵に数えない（共通の戦力判定と揃える）。
const aliveN = (g) => { if (!g) return 0; let n = 0; for (let i = 0; i < g.units.length; i++) if (standing(g.units[i])) n++; return n; };   // 毎コマ数えるので reduce の閉包を作らない（K738）
// 12/01 stall_kick 係 Mac K738：任務の印を選ぶ度に、兵ごとに some の閉包を作っていた（八尾・若江 30コマ 約420KB）。番号読みで同じ順・同じ答え
function hasMate(units, u) {
  for (let i = 0; i < units.length; i++) {
    const v = units[i];
    if (v !== u && standing(v) && (v.pos.x - u.pos.x) ** 2 + (v.pos.z - u.pos.z) ** 2 < 100) return true;
  }
  return false;
}
// 横の備の討取りで伏せ槍の分を埋めない。両隊それぞれ六割を退ける。
const yaoLeft = (g) => Math.max(0, aliveN(g) - Math.floor(g.units.length * KEEP));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 到着と任務達成は、本人が戦える間だけ。次の段・終戦を待つ予約にも同じ条件を使う。
const canProgress = (rt) => { const me = shMe(rt); return !rt.over && !rt.ended && standing(me) && !me.downed && !me.rearWound && me.hp > 0; };   // K661：c15 では元の本人の代わり
// 共通の被弾処理は invuln の武将も本人の攻撃で討つか、手傷で退かせる。
// 本陣の総大将と、まだ出番でない木村は持ち場を守り、出番で保護を外す。
const holdStoryPost = () => {};
// 11/29 08時 クラウド八尾の持ち主（K564 重さ）：筋書きの討死（川手・藤堂高刑・桑名・木村の救い）は K708 の関所で
//   「本物の撃ち手へ頼む」に変わり、倒れるまで毎コマ army.kill を呼び直していた（呼び元の写し＋百歩の撃ち手探し）。
//   段4が長引いた回に重くなった元。共通の再試行と同じ六秒間隔にし、一斉射の予約を重ね過ぎない。
function storyKill(rt, u) {
  if (!u || !u.alive || u.gone || rt.t < (u._k14KillT ?? -Infinity)) return;
  u._k14KillT = rt.t + 6;
  rt.army.kill(u);
}
function storyGuard(u, guarded) {
  if (!u) return;
  u.invuln = guarded;
  u.onWound = guarded ? holdStoryPost : null;
}

// ---- 地形：平らな河内の田。二本の川の堤だけが高い。国土地理院の起伏は丸めて薄く ----
// 旧大和川の分かれは天井川：細い流れの両岸に、田より背丈ほど高い堤（八3）
// 11/9 重さ：地面の高さを読むたびに三本の線への距離を五回測っていた（一コマの約 4%）。どの項も 24m より遠ければ同じ値なので、
//   線の四角から 24m 外なら測らずに遠い（Infinity）とする（sm は端で 0／1 に張り付くので答えは同じ）
const NEAR_BOX = new WeakMap();
function nearDist(x, z, line) {
  const pts = line.pts || line;
  let b = NEAR_BOX.get(pts);
  if (!b) {
    b = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [px, pz] of pts) { b[0] = Math.min(b[0], px); b[1] = Math.max(b[1], px); b[2] = Math.min(b[2], pz); b[3] = Math.max(b[3], pz); }
    b[0] -= 24; b[1] += 24; b[2] -= 24; b[3] += 24; NEAR_BOX.set(pts, b);
  }
  if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return Infinity;
  return distToPolyline(x, z, line);
}
// 12/12 クラウド八尾の持ち主（重さ）：田の水の深さ（def.paddy）は兵ごとに毎コマ waterDepthAt から呼ばれ、四本の線への近さを測っていた（描かずの一歩の山に 5〜6ms）。
//   一m 升ごとに「升の真ん中の近さ」を一度だけ覚え、升のどこでも答えが決まる升（間合いの境から 0.71m 以上離れた升）は測らない。境の升だけ今まで通り測る（答えは同じ）。?k1212pd=0 で前
const PD_OFF = typeof location !== 'undefined' && /[?&]k1212pd=0\b/.test(location.search);
const PD_X0 = -330, PD_Z0 = -240, PD_W = 580, PD_H = 480, PD_R = Math.SQRT1_2 + 1e-6;
let PD_GRID = null;
// 12/30 クラウド v1（K1756-127「堤の高まりが無い」）：戦場だけ 1.6 倍に広げ（K834）、堤の太さは前のままだった。地面の格子は一目 7.6m で、太さ三〜五m の堤は拾えず、
//   決めた高さ 2.4〜2.7m のうち 0.5〜1.6m しか描かれていなかった。堤の太さと、田が堤から離れる間も同じ倍にする（格子の数・面の数は同じ。?v1tan=0 で前）
const V1TAN = !(typeof location !== 'undefined' && /[?&]v1tan=0\b/.test(location.search)), LW = V1TAN ? WD : 1, DRY = 12 * LW, DIKE = 6 * LW;
const paddyDryExact = (x, z) => Math.min(nearDist(x, z, TAMA), nearDist(x, z, NAGASE)) < DRY || nearDist(x, z, WAKAE_DIKE) < DIKE || nearDist(x, z, ROAD) < 5;
function paddyDry(x, z) {
  const ix = Math.floor(x - PD_X0), iz = Math.floor(z - PD_Z0);
  if (PD_OFF || ix < 0 || iz < 0 || ix >= PD_W || iz >= PD_H) return paddyDryExact(x, z);
  const k = iz * PD_W + ix;
  let v = (PD_GRID ||= new Uint8Array(PD_W * PD_H))[k];
  if (!v) {
    const cx = PD_X0 + ix + 0.5, cz = PD_Z0 + iz + 0.5;
    const r = Math.min(nearDist(cx, cz, TAMA) - DRY, nearDist(cx, cz, NAGASE) - DRY, nearDist(cx, cz, WAKAE_DIKE) - DIKE, nearDist(cx, cz, ROAD) - 5);
    v = PD_GRID[k] = r > PD_R ? 1 : r < -PD_R ? 2 : 3;   // 1 乾かない（遠い）・2 乾く（近い）・3 境
  }
  return v === 1 ? false : v === 2 ? true : paddyDryExact(x, z);
}
function levee(x, z, line, a = 3, b = 5, c = 7.5, e = 12) {
  const d = nearDist(x, z, line);
  return 2.4 * sm(a * LW, b * LW, d) * (1 - sm(c * LW, e * LW, d));
}
function height(x, z) {
  const ux = x / WD, uz = z / WD;   // K834 広い戦場：自然の起伏は前の座標で測って引き伸ばす（堤は広げた線のまま）
  let h = 0.5 + 0.18 * Math.sin(ux * 0.031 + 0.7) * Math.cos(uz * 0.027) + 0.12 * Math.sin(uz * 0.06 - ux * 0.02);
  h += levee(x, z, TAMA) + levee(x, z, NAGASE, 3.5, 5.5, 8, 13) * 1.1;
  { const d = nearDist(x, z, WAKAE_DIKE); h += 1.6 * (1 - sm(2.5 * LW, 7 * LW, d)); }
  // 東の端は生駒の麓へゆるく上がる
  h += 0.06 * Math.max(0, ux - 200);
  if (dem) {
    const away = sm(12, 24, Math.min(nearDist(x, z, TAMA), nearDist(x, z, NAGASE)));
    const r = demDetail(dem, ux, uz, { xy: DEM_XY, win: 14, scale: 0.22 });
    h += away * Math.max(-0.6, Math.min(0.6, r));
  }
  return h;
}

// 共通の行き先表示は hide でなく hideDistance を読む。未達成の間は六歩以内でも消さない。
const PIN = { x: 0, z: 0, r: 8, hide: 6, hideDistance: 0, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

// K651：八尾・若江の旗・本陣・村（見た目だけ。兵・組・台詞・段は作らない）
function* yaoScenery(rt) {
  const W = rt.world;
  // 水を張った田（def.paddy の升のまま）。戦う所のまわりは早苗を密に、遠い升は粗く（v1_tanbo.js）
  if (V1TAN) { const near = [YAO_FRONT, FLANK, WAKAE, YAMA, NAITO, START, II_FRONT];
    yield 1; rt.scene.add(tanboWater(W, { paddy: W.def.paddy, x0: -140, x1: 196, z0: -264, z1: 216, cw: 14, cd: 12, grid: 3, rice: (x, z) => { const d = Math.min(...near.map((p) => Math.hypot(p.x - x, p.z - z))); return d < 34 ? [9, 7] : [6, 3]; } })); }
  // ---- 旗・本陣・村（旗は井伊・藤堂・豊臣・長宗我部だけ。AQ4） ----
  // 陣幕の奥の大将の床几（幕の真ん中から 4 北）が、総大将の居場所（旗本の隊の真ん中）に来るように置く（一2・十三4）
  // 11/19 K365 馬印の照らし（cloud-05・docs/uma_check_1119.md）：井伊直孝の本陣に井伊家伝来の金の蝿取（彦根城博物館の写し。前は馬印が無かった）
  yield 1; KIT.honjin(rt, II_HQ.x, II_HQ.z + 4, { mon: 'ii', uma: 'ii_haetori', people: false, fire: false });   // 朝の七時：篝火は消してある
  yield 1; KIT.honjin(rt, TODO_HQ.x, TODO_HQ.z + 4, { mon: 'todo', people: false, fire: false });
  yield 1; KIT.honjin(rt, YAO.x, YAO.z + 4, { mon: 'chosokabe', people: false, fire: false });
  yield 1; for (const [x, z] of [[II_FRONT.x + 8, II_FRONT.z - 10], [II_FRONT.x + 8, II_FRONT.z + 10]]) rt.scene.add(nobori(W, x, z, 'ii', 6));
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  for (const [x, z] of [[WAKAE.x - 10, WAKAE.z - 8], [WAKAE.x - 10, WAKAE.z + 8], [YAMA.x - 8, YAMA.z], [NAITO.x - 8, NAITO.z]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
  for (const [x, z] of [[CHO_A.x - 10, CHO_A.z - 12], [CHO_A.x - 10, CHO_A.z + 12], [YAO.x - 4, YAO.z - 8], [YAO.x - 4, YAO.z + 8]]) rt.scene.add(nobori(W, x, z, 'chosokabe', 6));
  for (const [x, z] of [[TODO_HQ.x - 8, TODO_HQ.z - 8], [TODO_HQ.x - 8, TODO_HQ.z + 8], [74, 92], [74, 112]]) rt.scene.add(nobori(W, x, z, 'todo', 6));
  yield 1; KIT.farVillage(rt, -48, -150, { rot: Math.PI / 2, n: 6, fields: 6, seed: 1406 });   // 若江の村
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  KIT.farVillage(rt, -110, 160, { rot: Math.PI / 2, n: 6, fields: 6, seed: 1407 });   // 八尾の村
}
// 12/11 クラウドか（kaito_play_1211 の30・31「味方は大将ばかりで兵が少なくかわいそう」「味方は前にいて一緒に戦う」）：
//   描かずの bot（段4 298〜560秒）で本人の二十五m 内の味方は0・敵は二十〜八十のまま、井伊・藤堂の後備えは東の田（x 百五十）の持ち場に立ったままだった
//   （先手・庵原の隊は段2・3で数人に減る）。段4の間、東の田の後備え・旗本の後ろ・予備（立っている本物の組）を三つまで本人の八m 後ろへ寄せ、四秒ごとに本人へ付け直す
//   （_fjGo＝持ち場へ戻さない。兵の数と強さは同じ）。木村の討死の後は今いる所で構える。?k1211yw=0 で前
const YW_BACK_OFF = typeof location !== 'undefined' && /[?&]k1211yw=0\b/.test(location.search);
const YW_BACK = /^(井伊|藤堂)の(後備え|旗本の後ろ|予備|二陣の後ろ)/;
// 12/11 クラウドか 二（上の残り「段4の始め八十秒は後備えが立つ前で寄せられない」）：描かずの探り _k1211yw_probe.mjs で、段3の終わり（240秒）から段4の始め（305秒）まで
//   本人の二十五m 内の味方0〜1・敵十五〜四十五（先手・庵原は数人に減り、井伊の後備えは本人が東の田へ寄るまで立たない＝lazy）。その間も百m 東の味方の本物
//   「遠くの備」（三十六人・持ち場で立つだけ）がいた→段3から寄せを始め、後備えが無い間は遠くの備（味方・百六十m 内）も寄せる（後備えが先）。?k1211yw2=0 で前
const YW_BACK2_OFF = typeof location !== 'undefined' && /[?&]k1211yw2=0\b/.test(location.search);
// 12/12 09時 クラウド八尾の持ち主（天王寺の関所 T=420 描かず：段2 味方100m 内18・段3 8・斬り合う5・3＝本人だけが木村勢（敵196〜392）の前に出ていた）：
//   上の寄せを段2（八尾から若江へ移り内藤の隊と当たる段）から始める（兵の数と強さは同じ）。?k1212yw3=0 で前（段3から）
const YW_AB_OFF = typeof location !== 'undefined' && /[?&]k1219ab=0\b/.test(location.search);
const YW_BACK3_OFF = typeof location !== 'undefined' && /[?&]k1212yw3=0\b/.test(location.search);
const YR_OFF = typeof location !== 'undefined' && /[?&]k1212yr=0\b/.test(location.search);
// 12/12 クラウド八尾の持ち主（重さ）：戦の途中の後詰（二十二人）・野の新手と一手（十人ずつ）・段の後備（二十人）を一コマで組んでいた（描かずの一歩の山 60〜90ms の幾つかが兵の形作り）
//   → 共通の queue で一コマ二人ずつ組む（数・並び・強さは同じ）。?k1212yq=0 で前（一コマで全部）
const YQ = !(typeof location !== 'undefined' && /[?&]k1212yq=0\b/.test(location.search));
// 12/23 19時 クラウド八尾の持ち主（12/19 12:42 の［未］段1 の味方の薄さ）：足跡 _k14_allyprobe act 0〜200秒＝段1 の本人の百m 内の味方は 31〜41 人で、
//   その半分は本人の組（手勢・名の無い組）。藤堂の先手（高刑・桑名・鉄砲衆）は着く前に 11→1・10→2 と崩れ、藤堂高虎の旗本（侍十）は本陣で百五十五〜二百十m 先に立ったままだった
//   → 段1 で本人が八尾の前の百六十m 内に入ったら、旗本の侍を本人の二十m 後ろ（東）へ出して備を厚くする（兵は足さない・高虎は本陣に残る）。?k1223tf=0 で前
const YW_TF_OFF = typeof location !== 'undefined' && /[?&]k1223tf=0\b/.test(location.search);
const YW_TF5_OFF = typeof location !== 'undefined' && /[?&]k1224tf5=0\b/.test(location.search);
function k14TodoFwd(rt, F, dt) {
  if (YW_TF_OFF || F.step !== 1 || !F.todoG || F.ending || rt.over) return;
  if ((F.ywTfT = (F.ywTfT || 0) - dt) > 0) return;
  F.ywTfT = 3;
  const P = shMe(rt); if (!P?.alive) return;
  if (!F.ywTf && dist(P.pos, YAO_FRONT) > 160) return;
  // 12/24 0時 クラウド八尾の持ち主（gate の 95% +10.3% ✕）：旗本の全部（侍十）でなく名の無い侍五人だけを別の備に分けて出す（高虎と残りの五人は本陣のまま）。?k1224tf5=0 で十人の前
  let g = F.ywTfG;
  if (!g) {
    const src = F.todoG; F.ywTf = true;
    if (YW_TF5_OFF) g = src;
    else {
      g = rt.army.addGroup({ team: src.team, faction: src.faction || 'tokugawa', name: '藤堂高虎の旗本の先', order: 'hold', anchor: { x: P.pos.x + 20, z: P.pos.z },
        facing: src.facing ?? -Math.PI / 2, formation: 'yari', width: 5, morale: src.morale || 90, aggro: 12, noRout: true });
      g.dmgMult = src.dmgMult; g.noFrontline = src.noFrontline;
      let n = 0;
      for (let i = src.units.length - 1; i >= 0 && n < 5; i--) {
        const u = src.units[i];
        if (!u.alive || u.gone || u.name || u.stdHeld || u.isStandard || u.type !== 'samurai') continue;
        src.units.splice(i, 1); u.group = g; u.slot = g.units.length; u.target = null; u.moveTo = null; u.aiT = 0; g.units.push(u); n++;
      }
      for (let i = 0; i < src.units.length; i++) src.units[i].slot = i;
      src.initial = src.units.length; g.initial = g.units.length; g.leader = g.units[0];
      if (!n) return;
    }
    F.ywTfG = g;
  }
  g.fixed = false; g.stay = false; g.noAI = false; g._fjGo = true; g.depthFree = true; g.onArrive = null; g.path = null;
  g.order = 'hold'; g.speed = Math.max(g.speed || 0, 4.6); g.seekRange = Math.max(g.seekRange || 0, 18); g.aggro = Math.max(g.aggro || 0, 12);
  g.anchor = { x: P.pos.x + 20, z: P.pos.z };
}
// 12/28 14時 クラウド八尾の持ち主（act bot 1304a・b：木村の後の止まり九回は皆 n=1 の残り＝庵原朝昌の隊×7・安藤重勝の手×2。
//   庵原は下の輪に入らず古い寄せ先のまま、安藤は八十歩内の守られた敵へ寄っては着いて待つ）：
//   木村を討った後、二人以下に減った先手・庵原・安藤・騎馬の残りは、散った兵が近くの備へ馳せ加わるように本人の八m 後ろ（東）に付いて構える
//   （本人が斬り合えば十六m 内の敵へ掛かる。兵の数と強さは同じ）。?k1228lf=0 で前
//   木村を討った後は勝ちの締め（F.ending）で本戦の update が止まるので、締めの続きの段の間も回るよう一秒ごとの別の手にした。
const K14_S1R_OFF = /[?&]k1228s1r=0\b/.test(globalThis.location?.search || '');
// 12/28 16時：崩れた高刑・桑名の残りの退き先。前は前線の五十m 東で、追ってきた長宗我部の兵が十六〜二十五m 先に立ち「持ち場で待つ」（act bot 1559 の 106〜217秒）
//   → 高虎の本陣の前（西二十四m）まで退いて備え直す（史実でも藤堂の先手は崩れて退いた）。?k1228s1r=0 で前
const k14YaoBack = (g, F) => K14_S1R_OFF ? { x: YAO_FRONT.x + 50, z: g.anchor.z } : { x: TODO_HQ.x - 24, z: TODO_HQ.z + (g === F.kuwanaG ? 14 : -6) };
function k14LoneFollow(rt, F, dt) {
  if (K14_LF_OFF || !F.kimuraDone || rt.over || (F._ywLfT = (F._ywLfT || 0) - dt) > 0) return;
  F._ywLfT = 1;
  const P = shMe(rt);
  if (P?.alive) for (const kb of [F.sakiG, F.iharaG, F.andoG, F.kibaG]) if (canMarch(kb) && kb.count <= 2 && !kb.units.some((u) => standing(u) && standing(u.target) && dist(u.pos, u.target.pos) < 4)) {
    const tx = P.pos.x + 8 + (kb === F.iharaG ? 0 : kb === F.andoG ? 2 : kb === F.kibaG ? -2 : 4), tz = P.pos.z + (kb === F.iharaG ? 4 : kb === F.andoG ? -4 : kb === F.kibaG ? 8 : -8);
    if (kb.order !== 'hold' || !kb.anchor || Math.hypot(kb.anchor.x - tx, kb.anchor.z - tz) > 6) {
      kb.focus = null; kb.dest = null; kb.path = null; kb.onArrive = null; kb.fixed = false; kb.stay = false; kb.order = 'hold';
      kb.anchor = { x: tx, z: tz }; kb.facing = -Math.PI / 2; kb.aggro = 16; kb.seekRange = 20; kb.speed = Math.max(kb.speed || 0, 4.6);
    }
  }
}
function k14AllyBack(rt, F, dt) {
  if (YW_BACK_OFF || !(F.step === 4 || (F.step === 3 && !YW_BACK2_OFF) || (F.step === 2 && !YW_BACK2_OFF && !YW_BACK3_OFF)) || F.kimuraDone || F.ending || rt.over) return;
  const P = shMe(rt); if (!P?.alive || !rt.army) return;
  if ((F._ywBackT = (F._ywBackT || 0) - dt) > 0) return;
  F._ywBackT = 4;
  const sent = (F._ywBack ||= []).filter((g) => g && !g.routed && g.count >= 2);
  // 12/19 12時半 クラウド八尾の持ち主（天王寺の関所 T=480：段4 味方100m 内62・200m 内182＝味方の百二十人が百〜二百m に立ったまま・天王寺210）：
  //   パソコンだけ段4は寄せる組を五つまで・遠くの備は二百m 内から（携帯は三つ・百六十m のまま）。?k1219ab=0 で前
  const abOn = !YW_AB_OFF && !isTouchYW && F.step === 4, nB = abOn ? 5 : 3;
  if (sent.length < nB) {
    const far2 = (g) => !YW_BACK2_OFF && g.name === '遠くの備' && (g.count || 0) >= 8 && dist(g.center(), P.pos) < (abOn ? 200 : 160);
    const cand = rt.army.groups.filter((g) => g && g.team === P.team && !g.routed && !sent.includes(g) && (g.count || 0) >= 4 && g.center?.() && (YW_BACK.test(g.name || '') || far2(g)))
      .map((g) => [/^井伊/.test(g.name) ? 0 : g.name === '遠くの備' ? 2 : 1, dist(g.center(), P.pos), g]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, , g] of cand.slice(0, nB - sent.length)) sent.push(g);
  }
  F._ywBack = sent;
  sent.forEach((g, i) => {
    const c = g.center(); const d = Math.max(1, dist(c, P.pos));
    const side = (i < 3 ? i - 1 : i === 3 ? -2 : 2) * 7, k = (i < 3 ? 8 : 16) / d;   // 四つ目・五つ目は一列後ろの外の脇
    g._fjGo = true; g.depthFree = true; g.stay = false; g.fixed = false; g.noAI = false; g._far = false; g.onArrive = null; g.dest = null; g.path = null; g.focus = null;
    g.order = 'attack'; g.speed = Math.max(g.speed || 0, 4.6); g.seekRange = Math.max(g.seekRange || 0, 28); g.aggro = Math.max(g.aggro || 0, 16);
    // 12/11 クラウドか 二：本人から三十五m より遠い間は道中の敵に寄り道しない（探りで遠くの備が百m の道の途中で三十秒打ち合い 36→6 に減って着かなかった）
    //   （攻めの下知のまま探りを狭めると歩かずに立ち止まったので、遠い間は「歩け」で行き先＝本人の後ろへ）
    if (!YW_BACK2_OFF && d > 35) { g.order = 'move'; g.dest = { x: g.anchor.x, z: g.anchor.z }; g.speed = Math.max(g.speed, 5.4); g.marching = false; }
    g.anchor = { x: P.pos.x + (c.x - P.pos.x) * k + side * (c.z - P.pos.z) / d, z: P.pos.z + (c.z - P.pos.z) * k - side * (c.x - P.pos.x) / d };
  });
}
// 12/12 09時 クラウド八尾の持ち主（描かずの探り prototype/tools/_k14_allyprobe.mjs act：本人が八尾にいる百六十秒の間に、若江で木村勢と向き合う
//   井伊の先手 18→3・庵原 16→3・安藤 4→3＝相手の内藤・山口は本人の十四歩外で味方の刃と玉を弾く（下の far の守り）のに、井伊の兵は弾かず一方的に削られ、
//   本人が若江に着く段2・段3は本人の百m 内の味方が十五〜二十人だけ（天王寺の関所 段2 18・段3 8）＝本人だけが木村勢の前に出ていた）：
//   段3が済むまで、本人から四十m 外の井伊の先手・庵原・安藤の名の無い兵も同じく弾く（槍を合わせる絵は残す・数と強さは同じ）。寄れば元に戻す。?k1212ii=0 で前
const YW_TR_OFF = typeof location !== 'undefined' && /[?&]k1212tr=0\b/.test(location.search);
const YW_C2_OFF = typeof location !== 'undefined' && /[?&]k1212c2=0\b/.test(location.search);
const YW_II_OFF = typeof location !== 'undefined' && /[?&]k1212ii=0\b/.test(location.search);
// 同じ探りで、井伊の先手・庵原・安藤は戦の始めから四人ずつ（十八・十六人の組が共通の上限 250 の切り詰めで遠い所から削られた）。
//   段2・段3の始めに、本人から百三十m 外で見えない八尾の後ろの味方（藤堂の先手・鉄砲衆・遠くの備の名の無い徒）を外した分だけ、
//   若江の井伊の寄せ口に井伊の新手（十六人）を一組ずつ立て、その段の相手へ向かわせる（上限の内で八尾から若江へ兵を回す・一コマ二人ずつ組む）
const II_FILL = [null, null, { nm: '井伊の先手の二番', at: { x: 62 * WD, z: -80 * WD }, to: NAITO }, { nm: '庵原の二番', at: { x: 58 * WD, z: -126 * WD }, to: YAMA }];
function k14IiFill(rt, F) {
  const S = II_FILL[F.step]; const key = '_ywIiF' + F.step;
  if (!S || F[key] || F.kimuraDone || F.ending || rt.over) return;
  const P = shMe(rt); if (!P?.alive) return;
  F[key] = true;
  const cam = rt.camera?.position, R = 130;
  const far = (p) => Math.hypot(p.x - P.pos.x, p.z - P.pos.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
  const cap = rt.def.realCap ?? 250, N = 16;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
  let need = live + N - cap;
  if (YW_IBS) need = Math.min(need, N);   // 12/12 21時50分：パソコンは上限を越えたままで先手の二番が一度も出ていなかった → 出す数だけ空ければ出す（入れ替え）
  if (need > 0) for (const g of [F.todoGun, F.kuwanaG, F.takanoriG, ...rt.army.groups.filter((q) => q.team === P.team && q.name === '遠くの備')]) {
    if (!g || need <= 0) continue;
    for (const u of [...g.units]) { if (need <= 0) break; if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || !far(u.pos)) continue; if (ywSeen(rt, u)) continue; try { rt.army.despawn(u); need--; } catch (e) { /* そのまま */ } }
  }
  if (need > 0) return;
  const g = allyGroup(rt, { faction: 'tokugawa', name: S.nm, anchor: { ...S.at }, facing: Math.atan2(S.to.x - S.at.x, S.to.z - S.at.z), width: 9, aggro: 14, seekRange: 26, order: 'attack', noRout: true, formation: 'yari', dmgMult: 0.6, ...(YQ ? { queue: true } : {}) },
    dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], II));
  (F._ywIiG ||= []).push(g);
}
// 12/12 13時 クラウド八尾の持ち主（天王寺の関所 T=420 描かず ✕ 点50＝段3 味51・敵320、段4 味23・敵277（天王寺 味187 敵79）：
//   若江の山口・木村の段で本人のまわりは木村勢ばかり、井伊の兵は寄せ口の持ち場に残り本人の百m 内に来ない。史では井伊直孝の本隊が木村に当たった）：
//   段3・段4の間、本人の百m 内の味方が敵の三分の一に満たなければ、本人の後ろ五十五m（見えない所）に井伊の後詰（十八人・赤備え）を生み、
//   本人の横十二m へ歩かせて本人の相手と斬り合わせる（傷は浅く崩れない・本人のとどめは残る）。上限は百三十m 外で見えない名の無い兵（敵味方）を外して空ける。
//   六秒ごとに本人の横へ付き直す（瞬間移動はしない）。?k1212ib=0 で前
const YW_IB_OFF = typeof location !== 'undefined' && /[?&]k1212ib=0\b/.test(location.search);
const YW_IB2_OFF = typeof location !== 'undefined' && /[?&]k1212ib2=0\b/.test(location.search);
// 12/12 14時半 クラウド八尾の持ち主（天王寺の関所 T=330 描かず・組ごとの足跡 _k14_gatedump_tmp）：パソコンは上限が五百四十で、段2・段3の本人の百m 内は
//   木村・山口・内藤の後ろの備（布陣の表の奥・四十余人ずつ六〜七組）で敵 二百〜三百、味方は井伊の先手・庵原の残り四十〜五十だけ（全体でも味方は百余り）。
//   井伊・藤堂の後備えは東の田の lazy のまま立たない。→ パソコンだけ（携帯の上限 250 は今のまま）井伊の後詰を段2から出し、並べる組を段2・3は三つ・段4は四つ、
//   一戦に八組まで（一組十八人・傷は浅く崩れない。上限は百三十m 外の見えない名の無い兵を外して空ける＝本物の兵の総数は増やさない）。?k1212ibp=0 で前
const YW_IBQ_OFF = typeof location !== 'undefined' && /[?&]k1212ibq=0\b/.test(location.search);
const YW_CL_OFF = typeof location !== 'undefined' && /[?&]k1219cl=0\b/.test(location.search);
const YW_CL2_OFF = typeof location !== 'undefined' && /[?&]k1219cl2=0\b/.test(location.search);
// 12/19 09時 クラウド八尾の持ち主（足跡：段1 の長宗我部の一手が生まれて一拍で wave_gather.js〔K781 の波〕に「二十人に足りない小さい組」と見られ、
//   (5,21) に hold で二十五秒待たされ、藤堂の新手と一度も槍を合わせなかった）：野の斬り合いと道の中ほどの物見は、筋書きが向かい合わせて立てる一対なので波に入れない（k781solo）。?k1219ws=0 で前
// 12/19 11時半 クラウド八尾の持ち主（act bot --mobile 1126-2 198秒「崩れた部隊が、また戦っている」木村の物見・山口の後備 flee）：
//   崩れと立てた組の兵が狙いを解かれただけで振りと寄せを持ったまま、追う味方と打ち合っていた。内藤の物見（12/05）と同じく、崩れたその場で
//   振り・寄せを解き、背を向ける順（routStep）を付ける（数・強さは同じ）。?k1219rb=0 で前
const YW_RB_OFF = typeof location !== 'undefined' && /[?&]k1219rb=0\b/.test(location.search);
const YW_PN_OFF = typeof location !== 'undefined' && /[?&]k1220pn=0\b/.test(location.search);
const YW_S1P_OFF = typeof location !== 'undefined' && /[?&]k1223s1p=0\b/.test(location.search);   // 12/23 段1 の締め待ちの印を残る敵へ
const YW_NL_OFF = typeof location !== 'undefined' && /[?&]k1223nl=0\b/.test(location.search);   // 12/23 昼 段2・3 の隊の縛りの輪を本人が近い間は広く
const YW_C2CAP_OFF = typeof location !== 'undefined' && /[?&]k1224c2cap=0\b/.test(location.search);   // 12/24 段2 の物見の枠を携帯の本当の上限（記憶の予算）で数える
const YW_C2S_OFF = typeof location !== 'undefined' && /[?&]k1224c2s=0\b/.test(location.search);   // 12/24 段2 の二組目の物見は枠が足りなければ減らして立てる
const YW_C2F_OFF = typeof location !== 'undefined' && /[?&]k1226c2f=0\b/.test(location.search);   // 12/26 段2 の一組目の物見も枠が足りなければ減らして立てる
const YW_C2L_OFF = typeof location !== 'undefined' && /[?&]k1227c2l=0\b/.test(location.search);   // 12/27 20時 段2 の物見を道筋の百十m 内で立てる
const YW_C2N_OFF = typeof location !== 'undefined' && /[?&]k1227c2n=0\b/.test(location.search);   // 12/27 20時 段2 の物見の枠を、映っていない八尾の味方から空ける
const YW_C2W_OFF = typeof location !== 'undefined' && /[?&]k1227c2w=0\b/.test(location.search);   // 12/27 段2 の木村の物見は出た時から本人へ歩く
const YW_C2M_OFF = typeof location !== 'undefined' && /[?&]k1224c2m=0\b/.test(location.search);   // 12/24 段2 の木村の物見を本人へ向けて歩かせる
const YW_S3E_OFF = typeof location !== 'undefined' && /[?&]k1223s3=0\b/.test(location.search);
// 12/27 00時 クラウド八尾の持ち主（K1497・kaito 12/06「任務は本人がやらないと進まない」・act bot 七本で段2・段3 の本人の討 0〜1 が五本）：段2・段3 は本人がその段で二人討つか、
//   目標の隊の兵の六m 内で六秒を過ごすか、隊の立つ兵が尽きるまで、味方の削り・時の上限・空きでは締めない（k15 の K1219OWN と同じ形・紙 docs/specs/k14_own_1227.md）。?k1227own=0 で前
const YW_SW_OFF = typeof location !== 'undefined' && /[?&]k1227sw=0\b/.test(location.search);   // 12/27 段2・段3 の六m 内の秒は本人が三秒内に振った間だけ（紙 docs/specs/k14_sw_1227.md）
const YW_TK_OFF = typeof location !== 'undefined' && /[?&]k1227tk=0\b/.test(location.search);   // 12/27 段2・段3 の本人の討は目標の隊の兵だけ（紙 docs/specs/k14_tk_1227.md）
const YW_S1O_OFF = typeof location !== 'undefined' && /[?&]k1227s1o=0\b/.test(location.search);
// 01/01 20時 クラウドさ（Opus・八尾の段1 の空き）：伏せ槍は本人が堤の八十五〜百十m に来た所で鬨とともに立つが、共通の「かかれまでは歩いて寄せる」（kakare.js：敵が四十五m 内に
//   入るまで毎秒 1.6m）に留められ、本人の四十m 内に届くまで二十五〜三十秒、画面の寄せ手が 0〜3 人になった（me_gate 描かずの足跡 ME_EVAL：立って 0→27 秒 四十m 内 0・速さ 1.1〜1.5）。
//   伏兵が立つのは号令そのもの＝筋書きが号令を先に出す時の口 kakareNow（関ヶ原の福島と同じ）をその場で呼ぶ（数・強さ・締め・本人の足は同じ・?k0101fr=0 で前・紙 docs/specs/k14_fuse_run_0101sa.md）
const YW_FR_OFF = typeof location !== 'undefined' && /[?&]k0101fr=0\b/.test(location.search);
const fuseRunOn = (F) => { if (!YW_FR_OFF && F.fuseG) kakareNow(F.fuseG); };
const YW_S1H_OFF = typeof location !== 'undefined' && /[?&]k1227s1h=0\b/.test(location.search);   // 12/27 11時 段1 の締め待ちで印が空の持ち場を指さない（紙 docs/specs/k14_s1h_1227.md）
const YW_OWN_OFF = typeof location !== 'undefined' && /[?&]k1227own=0\b/.test(location.search);   // 12/23 昼 若江の段2・段3 は持ち場の外で目標の隊を崩しても締める
const YW_C2P_OFF = typeof location !== 'undefined' && /[?&]k1220c2p=0\b/.test(location.search);
const YW_PK_OFF = typeof location !== 'undefined' && /[?&]k1219pk=0\b/.test(location.search);
// 野の斬り合い・道の物見の敵のうち、本人の十五m 内の近い三人までを本人へ向ける（一秒ごと・本人の命が半分を切れば止める）
function ywPkTurn(rt, g, P, dt) {
  if ((g._ywPkT = (g._ywPkT || 0) - (dt || 0.016)) > 0) return;
  g._ywPkT = 1;
  if (!P?.alive || P.hp < P.maxHp * 0.5) return;
  const near = [];
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u.gone) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < 15) near.push([d, u]);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < near.length && i < 3; i++) { const u = near[i][1]; if (u.target !== P) { u.target = P; u.aiT = 0.8; } }
}
function ywRoutNow(rt, q) {
  for (const u of q.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
  q.focus = null; q.morale = 0; rt.army?.routStep?.(q, 0);
}
const YW_WS_OFF = typeof location !== 'undefined' && /[?&]k1219ws=0\b/.test(location.search);
const YW_EA_OFF = typeof location !== 'undefined' && /[?&]k1219ea=0\b/.test(location.search);
// 12/19 09時半 クラウド八尾の持ち主（関所の足跡：段1 の初め 31〜46秒、本人が開戦の所から八尾の横へ駆ける野の道に百m 内の敵が0）：野の斬り合いを道の中ほどの北の脇（x 十八歩東）へ寄せ、
//   駆け出してすぐ右手前に斬り合いが見えるように。?k1219mv=0 で前
const YW_MV = typeof location !== 'undefined' && /[?&]k1219mv=0\b/.test(location.search) ? 0 : 18;
// 12/19 18時 クラウド八尾の持ち主（足跡 _k14_gp5：段1 の 31〜61秒、本人は (127,68)→(100,69) と z 七十の野を駆けるのに、野の斬り合いは z 九十三で二十m 北の脇＝
//   本人の三十m 内に入らず（斬り合い 0〜4・一手は本人を狙っても追い付かず）、藤堂の新手と一手も二十五m 離れて構え、槍を合わせるのは一〜四人だった）：
//   しかも藤堂の新手は味方の縮め（scaleAllyList・0.8）で十二→八人になり、十八人の一手に開戦前に五人まで減らされていた）：
//   斬り合いを本人の駆ける道の上（z 四十八歩）へ下ろし、藤堂の新手は数のまま十二人（fullStrength・数えの上限は前から十二人で見ていた）・受け 1.5→2.5 にし、藤堂と一手の間を二十五m→六m に詰める（槍を合わせた形で立てる。道の物見と同じ）。?k1219pt=0 で前
const YW_PT_OFF = typeof location !== 'undefined' && /[?&]k1219pt=0\b/.test(location.search);
const YW_PZ = YW_PT_OFF ? 58 : 48, YW_PG = YW_PT_OFF ? 0 : 6;
const YW_C4_OFF = typeof location !== 'undefined' && /[?&]k1219c4=0\b/.test(location.search);
const YW_C3_OFF = typeof location !== 'undefined' && /[?&]k1219c3=0\b/.test(location.search);
// 12/19 クラウド八尾の持ち主：上限に貼り付いた時、本人から百五十m 外で待つ（hold）敵の・斬り合っていない組の、名の無い徒の兵を n 人まで外す（一組四人は残す）。外した数を返す
function k14FreeFar(rt, F, n) {
  if (n <= 0 || !rt.army?.groups) return 0;
  const me = rt.player.u.pos, keepG = new Set([F.mine, F.kibaG, F.kimuraG, F.yamaG, F.naitoG, F.stepG, F.choG, F.choSide, F.fuseG, F.choA]);
  const gs = [];
  for (const g of rt.army.groups) {
    if (!g.units || g.isPlayerSquad || keepG.has(g) || g.routed || g.order !== 'hold') continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (!us.length || us[0].team === rt.player.u.team) continue;   // 味方は外さない（若江で待つ井伊・藤堂の備は後の段の味方の厚み）。若江の奥で待つ敵の備だけ
    if (us.length <= 4 || us.some((u) => u.atk || u.fleeing || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 150 || (u.target && u.target.alive))) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  let k = 0;
  for (const { us } of gs) {
    const cut = us.filter((u) => !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho')).reverse();
    for (let i = 0; i < cut.length && k < n && us.length - i > 4; i++) { if (ywSeen(rt, cut[i])) continue; try { rt.army.despawn(cut[i]); k++; } catch (e) { /* そのまま */ } }
    if (k >= n) break;
  }
  return k;
}
const YW_IBS = !isTouchYW && !(typeof location !== 'undefined' && /[?&]k1212ibs=0\b/.test(location.search));   // 12/12 21時50分：入れ替えで出す・崩れにくく（下の k14IiBack）
const YW_IBP = !isTouchYW && !(typeof location !== 'undefined' && /[?&]k1212ibp=0\b/.test(location.search));
function k14IiBack(rt, F) {
  if (YW_IB_OFF || SH.flip || !rt.army || F.ending || rt.over || (F.step !== 3 && F.step !== 4 && !(YW_IBP && F.step === 2) && !(F.step === 1 && !YW_IBQ_OFF))) return;
  const S1 = F.step === 1;   // 12/12 22時半：段1（八尾）は藤堂の後詰として出す（下）
  const me = shMe(rt); if (!me?.alive) return;
  const P = me.pos, tg = F.stepG?.units?.find((u) => u.alive && !u.gone) || F.kimuraU;
  const tx = (tg?.pos?.x ?? WAKAE.x) - P.x, tz = (tg?.pos?.z ?? WAKAE.z) - P.z, tl = Math.hypot(tx, tz) || 1;
  const side = { x: P.x - tz / tl * 12 + tx / tl * 6, z: P.z + tx / tl * 12 + tz / tl * 6 };
  // 12/12 13時半：段4（若江の堤・木村の本隊）は二組まで並べる（一組では本人の百m 内の味方 29・敵 241 のまま）。二組目は本人の反対の横へ
  const liveB = (F._ywIiBs ||= []).filter((g) => g && g.count > 0 && !g.routed && (S1 || !g._ywTb));   // 段1の藤堂の後詰は段2から付き従わない（その場の持ち場に残る）
  F._ywIiBs = liveB;
  liveB.forEach((g0, i) => {
    const sd0 = i % 2 ? { x: 2 * P.x - side.x + tx / tl * 12, z: 2 * P.z - side.z + tz / tl * 12 } : side;
    const sd = i < 2 ? sd0 : { x: sd0.x - tx / tl * 10 * (i >> 1), z: sd0.z - tz / tl * 10 * (i >> 1) };   // パソコンの三組目から：同じ横の十m 後ろ
    let cx = 0, cz = 0, n = 0; for (const u of g0.units) if (u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
    if (n && Math.hypot(cx / n - sd.x, cz / n - sd.z) > 25 && rt.world?.walkable?.(sd.x, sd.z) !== false) Object.assign(g0, { order: 'attack', anchor: sd, dest: sd });
  });
  if (!S1 && liveB.length >= (YW_IBP ? (F.step === 4 ? 4 : 3) : F.step === 4 && !YW_IB2_OFF ? 2 : 1)) return;
  if (!S1 && (F._ywIiBN || 0) >= (YW_IBP ? 8 : YW_IB2_OFF ? 3 : 4)) return;   // 一戦に三組（段4の二組目を足して四組）まで
  // 12/12 22時半 クラウド八尾の持ち主（天王寺の関所 T=420 描かず：段1 百四十秒で 味28〜30・敵26〜37（天王寺 味215）。描かずの足跡で段1は生きた兵が上限 250 に
  //   貼り付き（241〜250）、keepReserve の藤堂の後詰は「上限の上へ湧かせない」で一度も出ていなかった）→ 段1も、本人の百m 内の味方が敵の二倍に満たなければ、
  //   百三十m 外の見えない名の無い兵を外して空け、藤堂の後詰（十八人・同じ傷の浅さ）を本人の後ろから横へ歩かせる。段1は井伊の数と別に二組並べ・三組まで（総数は上限の内）。?k1212ibq=0 で前
  if (S1 && (liveB.length >= 2 || (F._ywTbN || 0) >= 3)) return;
  let a = 0, e = 0;
  for (const u of rt.army.units) { if (!u.alive || u.gone || u.isStruct || u.isPlayer || u.fleeing) continue; const dx = u.pos.x - P.x, dz = u.pos.z - P.z; if (dx * dx + dz * dz > 10000) continue; if (u.team === me.team) a++; else e++; }
  // 12/12 22時半 クラウド八尾の持ち主（天王寺の関所 T=420 描かず：味32 敵164（天王寺 味185 敵78）＝パソコンは味方が敵の五分の一でも
  //   「三分の一に満たない」の前で一組ずつしか出ず、二組目以降が出ない）→ パソコンだけ、味方が敵に満たなければ出す（携帯は今のまま三分の一）。?k1212ibq=0 で前
  // 12/12 22時50分 同じ回（携帯の道の足跡 _k14_ibprobe・act 0〜424秒）：段3・4 は 味42〜64・敵70〜110 で「三分の一」に届かず井伊の後詰は一組だけ（十一人→四人に減る）、
  //   生きた兵は 204〜247 で上限に空きもあった → 携帯も段3・4 は味方が敵の半分に満たなければ出す（並べる組・一戦の組の数は今のまま・総数は上限の内）
  if (S1 ? a >= e * 2 : YW_IBP && !YW_IBQ_OFF ? a >= e : a * (YW_IBQ_OFF ? 3 : 2) >= e) return;
  const back = { x: P.x - tx / tl * 55, z: P.z - tz / tl * 55 };
  if (rt.world?.walkable?.(back.x, back.z) === false || rt.world?.walkable?.(side.x, side.z) === false) return;
  const cam = rt.camera?.position, N = 18;
  const far = (q) => Math.hypot(q.x - P.x, q.z - P.z) > 130 && (!cam || Math.hypot(q.x - cam.x, q.z - cam.z) > 130);
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
  let need = live + N - (rt.def.realCap ?? 250);
  // 12/12 21時50分 クラウド八尾の持ち主（天王寺の関所の足跡・パソコンの道）：全体が上限 540 を二十〜四十越えたままで need が四十〜六十に膨らみ、
  //   空ける兵が足りず段2・3で井伊の後詰が一組も出ていなかった（出たのは段4の361秒から・本人の百m 内 味25〜94・敵250〜300）。
  //   → パソコンは出す数（十八）と同じ数だけ空ければ出す（入れ替え＝総数は増やさない）。?k1212ibs=0 で前
  if (YW_IBS) need = Math.min(need, N);
  const keepG = new Set([F.mine, F.kibaG, F.kimuraG, F.yamaG, F.naitoG, F.stepG, F.sakiG, F.iharaG, F.andoG, F.choG, F.choSide, F.fuseG, ...(F.ywClash || []), ...(F._ywIiG || [])]);
  if (need > 0) for (const g of rt.army.groups) {
    if (need <= 0) break;
    if (!g || keepG.has(g) || g.isPlayerSquad || g.fixed) continue;
    for (const u of [...g.units]) { if (need <= 0) break; if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || u.isPlayer || !far(u.pos)) continue; if (ywSeen(rt, u)) continue; try { rt.army.despawn(u); need--; } catch (er) { /* そのまま */ } }
  }
  // 12/12 14時50分 同じ足跡：パソコンは全体が上限を三十余り越えたままで百三十m 外の空ける兵が尽き、段2・3の後詰は一組だけだった
  //   → パソコンだけ、木村の後ろの三つの塊（持ち場に控える・K14_WAKE_HOLD）の名の無い徒で、本人から六十m 外・斬り合っていない者を外して空ける（敵はなお天王寺の三倍）
  if (need > 0 && YW_IBP && !S1) for (const g of rt.army.groups) {
    if (need <= 0) break;
    if (!g || g.team === me.team || !K14_WAKE_HOLD.test(g.name || '')) continue;
    for (const u of [...g.units]) { if (need <= 0) break; if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || u.target || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 60) continue; if (ywSeen(rt, u)) continue; try { rt.army.despawn(u); need--; } catch (er) { /* そのまま */ } }
  }
  if (need > 0) return;
  if (S1) F._ywTbN = (F._ywTbN || 0) + 1; else F._ywIiBN = (F._ywIiBN || 0) + 1;
  const gB = allyGroup(rt, { faction: 'tokugawa', ...(S1 ? YW_TODO_O : {}), name: S1 ? '藤堂の後詰' : '井伊の後詰', anchor: back, facing: Math.atan2(tx, tz), width: 9, aggro: 14, seekRange: 22, order: 'attack', dest: side, noRout: true, formation: 'yari', morale: 90, dmgMult: 0.3, defMult: YW_IBS ? 3 : 1.5, ...(YQ ? { queue: true } : {}) },
    dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], S1 ? TODO : II));
  if (gB && S1) gB._ywTb = true;
  if (gB) { const j = liveB.length, s0 = j % 2 ? { x: 2 * P.x - side.x + tx / tl * 12, z: 2 * P.z - side.z + tz / tl * 12 } : side;
    gB.anchor = j < 2 ? s0 : { x: s0.x - tx / tl * 10 * (j >> 1), z: s0.z - tz / tl * 10 * (j >> 1) }; gB.dest = gB.anchor; F._ywIiBs.push(gB); }
}
function k14IiGuard(rt, F, dt) {
  if (YW_II_OFF || SH.flip || !rt.army || (F._ywIiT = (F._ywIiT || 0) - dt) > 0) return;
  F._ywIiT = 0.5;
  try { k14IiFill(rt, F); } catch (e) { /* そのまま */ }
  if ((F._ywIiBT = (F._ywIiBT || 0) - 0.5) <= 0) { F._ywIiBT = 3; try { k14IiBack(rt, F); } catch (e) { /* そのまま */ } }
  const P = shMe(rt); const on = !!P && F.step >= 1 && F.step <= 3 && !F.kimuraDone && !F.ending && !rt.over;
  for (const g of [F.sakiG, F.iharaG, F.andoG, ...(F._ywIiG || [])]) if (g) for (const u of g.units) {
    if (!u.alive || u.name) continue;
    const want = on && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 40;
    if (want && !u.invuln) { u.invuln = true; u._ywIi = true; } else if (!want && u._ywIi) { u.invuln = false; u._ywIi = false; }
  }
}
// 12/19 21時 クラウド八尾の持ち主（天王寺の関所 T=180 携帯の窓 ✕ 点32＝段1 味方100m 内 43（天王寺 270）。描かずの足跡 _k14_tbprobe：
//   生きた兵は上限 250 に貼り付き、百三十m 外は若江で待つ筋書きの組ばかりで空ける兵が無く、段1の藤堂の後詰は 120秒まで一組も出なかった。
//   一方、始めの進軍の列（march_open.js の飾り・狙われず斬り合わない十八人）は井伊の陣の後ろに立ったまま上限の内を占めていた）
//   → 段1で本人が列から三十m 離れたら、列を本人の手勢の後の組（狙われ斬り合う本物の兵・傷は浅く崩れない）に変え、本人の後ろ横へ付き従わせる。
//   兵の数は増やさない（同じ十八人）。?k1219mj=0 で前
const YW_MJ_OFF = typeof location !== 'undefined' && /[?&]k1219mj=0\b/.test(location.search);
function k14MarchJoin(rt, F, dt) {
  if (YW_MJ_OFF || SH.flip || !rt.army || F.ending || rt.over || !(F.step >= 1) || F.kimuraDone) return;
  if ((F._ywMjT = (F._ywMjT || 0) - dt) > 0) return;
  F._ywMjT = 3;
  const me = shMe(rt); if (!me?.alive) return;
  const P = me.pos;
  let g = F._ywMjG;
  if (!g) {
    const m = F.marchG; if (!m || !m.units?.some((u) => u.alive)) return;
    const c = m.center?.(); if (!c || dist(c, P) < 30) return;
    g = F._ywMjG = m;
    m._marchDone = true; m.marchDeco = false; m.roadColumn = false; m.arriveNoncombat = false; m.onArrive = null;
    m.fixed = false; m.noAI = false; m.ai = true; m.guard = true; m.stay = false; m.path = null; m.dest = null;
    m.formation = 'yari'; m.order = 'attack'; m.aggro = 14; m.seekRange = 22; m.noRout = true; m.morale = 90; m.dmgMult = 0.3; m.defMult = 3; m.speed = Math.max(m.speed || 0, 5.2);
    m.name = '井伊の手勢の後';
    for (const u of m.units) u.noTarget = false;
  }
  if (!g.units.some((u) => u.alive && !u.gone)) { F._ywMjG = null; F.marchG = null; return; }
  // 本人の後ろ八m・右六m（本人の相手の方を前に見る。相手が無ければ本人の向き）
  const tg = me.target?.alive ? me.target : null;
  const h = tg ? Math.atan2(tg.pos.x - P.x, tg.pos.z - P.z) : (me.heading ?? me.rot ?? 0);
  const fx = Math.sin(h), fz = Math.cos(h);
  const sd = { x: P.x - fx * 8 + fz * 6, z: P.z - fz * 8 - fx * 6 };
  if (rt.world?.walkable?.(sd.x, sd.z) === false) return;
  const c = g.center(); if (!c) return;
  const far = dist(c, P);
  if (far > 25) { g.order = 'move'; g.dest = sd; g.anchor = sd; g.speed = Math.max(g.speed || 0, 5.6); }
  else if (dist(c, sd) > 12) { g.order = 'attack'; g.anchor = sd; g.dest = sd; }
}
// 遠くの表の塊の重なりほぐし（段の進みと終わりの語りの間も回す）
function k14Unpile(rt, F, dt) {
  const P = shMe(rt); if (!P || !rt.army) return;
  // 12/05 クラウド八尾の持ち主（act bot --mobile 301秒 ★★「藤堂の後備え 一 二」6人が (97,114) で attack のまま重なり5組・行き先46m）：
  //   本人から六十m 外（または兵がみな画面の外）の表の塊が、八秒動かず斬り合いも無く半分が一m 内に重なれば、
  //   その場で三列の升目に並べ直して持ち場で待たせる（数と強さは同じ・見えない所だけ）。?k14ov=0 で切る
  if ((F._k14OvT = (F._k14OvT || 0) - dt) <= 0 && !(typeof location !== 'undefined' && /[?&]k14ov=0\b/.test(location.search))) {
    F._k14OvT = 1;
    for (const g of rt.army.groups) {
      if (!g || (!g._fjR && g !== F.choG) || g.routed || !(g.count > 0) || g.isPlayerSquad || g === F.mine) continue;
      const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.mounted && !u.isPlayer);
      if (al.length < 3) { g._k14Ov = null; continue; }
      let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
      if ((Math.hypot(cx - P.pos.x, cz - P.pos.z) < 60 && !al.every((u) => u.offscreen)) || al.some((u) => u.atk || (u.target && u.target.alive && dist(u.target.pos, u.pos) < 8))) { g._k14Ov = null; continue; }
      const st = g._k14Ov;
      if (!st || Math.hypot(cx - st.x, cz - st.z) > 2) { g._k14Ov = { x: cx, z: cz, t: rt.t }; continue; }
      if (rt.t - st.t < 8) continue;
      st.t = rt.t;
      let close = 0, base = null, bn = 0;
      for (let i = 0; i < al.length; i++) { let n = 0; for (let j = 0; j < al.length; j++) if (j !== i && dist(al[i].pos, al[j].pos) < 1) n++; close += n; if (n > bn) { bn = n; base = al[i].pos; } }
      if (close < al.length || !base) continue;   // 重なりの組（二重に数えた）が兵の半分に満たない
      // 盛親の旗本は動かない本陣の守りなので、散らした後も元の持ち場と下知を守る。
      if (g === F.choG && g.order === 'hold') {
        for (const u of al) {
          const p = g.slotPos(u.slot, g.initial);
          u.pos.x = p.x; u.pos.z = p.z; u.pos.y = rt.world.heightAt(p.x, p.z);
          u.mesh.position.copy(u.pos); u.moveTo = null;
        }
        continue;
      }
      // 塊が二つに分かれていると真ん中は空き地になり、そこへ移すと二十m 飛んだ（act bot 207秒 (111,117)→(100,97)）。
      //   重なった所を基に、その兵だけを一・六m の升目へ少しずつ散らす（一人の移しは三m 内）
      const bx = base.x, bz = base.z, pile = al.filter((u) => dist(u.pos, base) < 1.5);
      pile.forEach((u, i) => { u.pos.x = bx + ((i % 3) - 1) * 1.6; u.pos.z = bz + (Math.floor(i / 3) - Math.floor((pile.length - 1) / 3) / 2) * 1.6; u.moveTo = null; u.aiT = 0; });
      // 重なった所が本陣の床几の内（藤堂・井伊の本陣の二十四歩内）なら、持ち場は本陣から三十歩の外（重なった向き）へ出して歩かせる（長宗我部の本陣も・12/05 戦略家の bot 506秒 長宗我部の後備え 二 一）
      let at = { x: bx, z: bz };
      for (const hq of [TODO_HQ, II_HQ, YAO]) { const d = dist(base, hq); if (d < 24) { const k = 30 / (d || 1); at = d > 0.5 ? { x: hq.x + (bx - hq.x) * k, z: hq.z + (bz - hq.z) * k } : { x: hq.x + (hq === YAO ? 30 : -30), z: hq.z }; } }
      g.order = 'hold'; g.anchor = at; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g._fjGo = true; g.stay = false; g.fixed = false;
    }
  }
}
const k14_yao_wakae = {
  botStat(b) { return k281Stat(b); },   // 11/19 クラウド kaito2：K281 の段ごとの数え（bot の記録だけ）
  resumeSteps: 4,   // 現在の四段の始まりを順に流して作り直す
  pacingWait: () => true,   // 共通の十八分打ち切りでも任務失敗にしない。各戦場への到着と突破を待つ（十二3）。
  // 身の回りの合戦の跡（timeslip_field.js）。八尾・若江：五月初めの田と堤。水を張った田の畦、ぬかるみ・水たまり、堤の葦
  timeslip: {
    wet: 0.6, dust: 0.1, trample: 0.3, debris: 1.2, arrows: 0.9, reeds: 0.45, maxSlope: 0.22,
    grass: 0x7e9a4c, grassTints: [0xffffff, 0xe4ecc4, 0xc8d49c], grassH: 1.15, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.9,
    flagColors: [0xe6dfcc, 0x24211e, 0x8e1f16],
  },
  noFrontFill: true,         // 見せかけの軍勢（奥の軽い乱戦・自動の大軍）を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  farSeparateIdleAttackAllies: true, // 遠くで攻める味方の兵が一点に重なった時も押し合いで間を空ける。
  // 12/25 09時 クラウド八尾の持ち主（act bot --mobile act_kw3_0653 の 648秒 ★★「長宗我部の後備え 二 二」9人〈号令 attack・軽い兵9・行き先の種類9・散らし1秒前〉が (181,192) で一点に重なる）：
  //   共通の散らしの後も、押し合いを通らない軽い敵の兵が止まったまま寄り直していた。攻める敵の遠い兵も、止まっている時だけ共通の farSeparate で 0.25m ずつ離す
  //   （関ヶ原・一宮・山中・八王子と同じ口・数・強さ・行き先は同じ・?k1225fsa=0 で前）
  farSeparateIdleAttack: !(typeof location !== 'undefined' && /[?&]k1225fsa=0\b/.test(location.search)),
  noWake: true,
  // 12/07 クラウドわ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、その日斬り合った八尾の藤堂・長宗我部と
  //   若江の井伊・木村（山口・内藤）を先に。河内口の本隊の先で出なかった前田利常・松平忠直の後詰は二線に立つだけ（布陣図 docs/fujin/k14_yao_wakae.md）
  sayu: {
    first: /藤堂|長宗我部|井伊|木村|山口|内藤|川手|庵原|桑名|増田|吉田/,
    still: (name, rt, flag) => /前田|忠直|後詰/.test(name) || flag === 'maeda',
  },
  noLeaderFollow: true,      // 行き先の印は段ごとの一つだけ
  stageGoalsOnly: true,      // 目標の札は五つの段だけ（段が五つあるので、埋めの「敵を八人討つ」で一段目が札から落ちていた。n6 X6）
  goalsAllRows: true,        // 八尾から若江への四目標を最初から並べ、済んだ行も残す（critic60 九1・十1）。
  keepBattleSigns: true,    // 行き先を案内している間も、将の名前と目標一覧を残す。
  goalSignOnly: true,       // 共通の目標推測より、この戦が選んだ横の備・伏せ槍・木村への案内を優先する。
  goalSignNoLabel: true,     // ▼の上に「印へ進め」を出さない（何の印か分からない。三の1・AR1。n6 X7）
  goalSignDistanceAlways: true, // 十歩以内でも行き先の距離を消さない（critic60 五3）。
  distanceUnit: 'metres',    // 今の共通案内にも、場所名と距離を渡す。
  goalSignTriangle: true,    // 共通の行き先案内も、画面の端で回転する矢印に替えず▼で示す。
  noTaishoRaid: true,
  quietArmyCalls: true,      // 11/17 iMac 検品（kenpin/k14_yao_wakae_3koma.jpg）：245秒に中央へ「味方が追撃に移った」の字が浮いた。字は出さず、退く敵の背と幟で見せる
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  ownReserve: true,         // 二正面の備は開戦時に配置済み。自動の新手が持ち場の兵を消し、印から遠方へ誘うのを防ぐ。
  frontlineDensity: false,
  enemyTactics: false,       // 敵の動きはこの定義が決める（伏兵・崩れ・退き）
  noFieldMap: true,
  // 両軍の今の兵の数の棒は出す（hideArmyPeek を外した。九3・十二1）
  forceBarAlways: true,     // 共通の updateTug はこの指定が無い戦の棒を隠す。行き先の案内中も両軍の数を残す。
  hideGuideSteps: true,
  noPlayerFoot: true,
  nearbyAllySignLimit: 0,
  foeMarks: true,
  enemyTriangleSigns: true,
  // 12/30 クラウド v1（K1756-127）：井伊の赤備えの頭上に、奥の敵の赤い▼が乗って味方が敵に見えた（描いた 33 場面・読めた▼ 約 70 のうち 7）。戸次川と同じ共通の部品で、手前の味方に頭を隠された敵の▼だけ描かない（本人を狙う敵は残す・?v1tan=0 で前）
  foeSignBehindAlly: V1TAN,
  enemyTriangleAll: true,   // 遠い木村勢・長宗我部勢も、密集を理由に敵の印を省かない（critic60 九3）。
  // 軽い二陣・予備も、隊の中心に印だけを置かず、実際に描かれる兵の胴を確かめる。
  lightEnemyTriangleSigns: true,
  lightEnemySignVisible: (rt, p) => sightPoint(rt, p, 170, true, 1.2),
  // 堤の向こうに体が隠れる者や、深手で伏せた者へ印だけを浮かせない。
  // 主人公からの見通しだけでなく、実際のカメラから胴が見えるかを調べる。
  // 11/18 21時 クラウド持ち主 ⑥（70秒 段1 横の備の写真：赤い▼が五つ横に並び、兵より先に目に入る）：岩石城・根白坂と同じく、
  //   本人の二十五m 内では本人を狙う敵と近い六人だけに▼。二十五m より遠い木村勢・長宗我部勢の印はそのまま（critic60 九3）。
  enemySignVisible: (rt, u) => {
    if (!(u.hp > 0 && !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.evacuatedWound)) return false;
    const me = rt.player.u, p = me.pos, du = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (du < 625 && u.target !== me && u.atk?.target !== me) {
      if (rt._triT !== rt.t) {
        rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
        const c = rt._triCand || (rt._triCand = []); c.length = 0;
        // 12/12 18:45 八尾の持ち主（重さ）：毎コマ全部の兵（二百五十余り）を見ていた（描かずの一歩の山で self 82 採り）→ 升目（forNear）で二十七m 内だけ見る。
        //   升は同じコマの前に作るので 2m 広く取り、二十五m の判定は同じ（選ぶ六人は同じ・?k1212tn=0 で前）
        const pick = (v) => { if (!v.alive || v.team === me.team || v.isStruct || v.downed) return; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 625) c.push(d, v); };
        if (TN_GRID && rt.army.forNear && rt.army.gList) rt.army.forNear(p.x, p.z, 27, pick); else for (const v of rt.army.units) pick(v);
        for (let k = 0; k < 6 && c.length; k++) { let bi = 0; for (let j = 2; j < c.length; j += 2) if (c[j] < c[bi]) bi = j; near.add(c[bi + 1]); c.splice(bi, 2); }
      }
      if (!rt._triNear.has(u)) return false;
    }
    return sightScreenUnit(rt, u);
  },
  horseHurtMul: 0.45,   // 11/8 critic60（BH7）：馬がすぐ死んで八尾まで歩いた。馬の傷を軽く
  playerAtkMax: 3,
  playerTaken: 0.5,
  // 11/18 クラウドせ（K281 厚み）：前を埋める備を敵の本物だけで数える。味方の井伊・藤堂の列で前の六十歩が埋まり、30〜60m の敵が 90秒4・200秒9 人しかいなかった
  frontFillFoe: true,
  playerRegen: 0.025,
  // 動いて斬り続ける者にも後列の弓・鉄砲が応戦する。射線・射程と同時に狙う人数は共通の制限を守る。
  playerRangedFocus: true,
  closeCombatAssist: true,
  steadyMeleeCamera: true,
  noWinCrane: true,
  compactIntro: true,
  keepMix: false,
  minutes: 16,
  introText: () => '井伊直孝の赤備えに付く。南の八尾で長宗我部の横の備を突き破り、長瀬川の堤の伏せ槍を退ける。使番の知らせで北の若江へ戻り、内藤・山口の隊を追い払い、堤の木村重成を討つ。',
  // 行き先のピン：段ごとに一つ。場所の名と距離だけを添える。
  missionPin(rt) {
    const F = rt.flags;
    // 終わりの新手も、討たれた木村ではなく戦える兵へ案内する。
    const wave = rt._k780j?.wave;
    if (wave) {
      const pos = shMe(rt).pos;
      let target = null, nearest = Infinity;
      for (const u of wave.g.units) {
        if (!standing(u) || u.fleeing || u.gone) continue;
        const d = (u.pos.x - pos.x) ** 2 + (u.pos.z - pos.z) ** 2;
        if (d < nearest) { nearest = d; target = u; }
      }
      if (!target) return null;
      PIN.x = target.pos.x; PIN.z = target.pos.z; PIN.r = 8;
      PIN.label = PIN.destinationName = '敵の新手';
      PIN.destinationDistance = Math.ceil(dist(pos, PIN));
      return PIN;
    }
    if (F.ending) return null;
    // 続きの段では、討たれた木村ではなく今の敵の持ち場を指す。
    if (F.k652m === 'on') {
      const cur = F.dp?.cur;
      if (!cur || cur.s?.kind !== 'fight') return null;
      // 隊の重心や新手待ちの空き地ではなく、戦える敵を案内する。
      const pos = shMe(rt).pos;
      let target = null, nearest = Infinity;
      for (const g of cur.groups || []) if (!g.routed) for (const u of g.units) {
        if (!standing(u) || u.fleeing || u.gone) continue;
        const d = (u.pos.x - pos.x) ** 2 + (u.pos.z - pos.z) ** 2;
        if (d < nearest) { nearest = d; target = u; }
      }
      if (!target) return null;
      PIN.x = target.pos.x; PIN.z = target.pos.z; PIN.r = 8;
      PIN.label = PIN.destinationName = '敵の備';
      PIN.destinationDistance = Math.ceil(dist(shMe(rt).pos, PIN));
      return PIN;
    }
    // 下知を待つ間も、最初の目標と同じ八尾の場所を示す。
    if (!F.step) {
      PIN.x = FLANK.x; PIN.z = FLANK.z; PIN.r = 8;
      PIN.label = PIN.destinationName = PIN_NAME[1]; PIN.destinationDistance = Math.ceil(dist(shMe(rt).pos, PIN));
      return PIN;
    }
    // 横の備が持ち場から離れて長引いた時も、伏せ槍の堤へ案内する。
    const fuseReady = F.step === 1 && F.stepNear && F.yaoNearAt != null && rt.t - F.yaoNearAt > 5 &&
      (F.fuseG?.ambush || (live(F.fuseG) && yaoLeft(F.fuseG) > 0));
    const g = F.step === 1 && (fuseReady || aliveN(F.stepG) <= Math.floor(F.stepG.units.length * KEEP)) && (F.fuseG?.ambush || live(F.fuseG)) ? F.fuseG : F.stepG;
    const at = g === F.fuseG ? FUSE : STEP_AT[F.step];
    let p = at;
    // 交戦で持ち場から離れても、残る敵を案内する。隊の重心は敗走兵や
    // 後送される兵に引かれ、元の場所へ戻すと無人の田で足止めになる。
    // 既に必要な人数を退けた隊は追わせず、持ち場への到着を待つ。
    const remaining = aliveN(g);
    const keep = F.step === 1 ? Math.floor(g.units.length * KEEP)
      : g.units.length - Math.round(g.units.length * (1 - KEEP));
    if (!g.ambush && remaining > keep) {
      let nearest = Infinity;
      const pos = shMe(rt).pos;
      // 11/18 21時 クラウド持ち主 ⑥（410秒 段3 8/11 の写真：印が逃げ遅れの一人の上で、画の中に他の敵も味方もいない）：
      //   逃げていない者で、十歩内に仲間が立つ者（塊）を先に指す。塊が無ければ今まで通り一番近い者。
      // 11/19 01時 クラウド持ち主 ⑥（215秒 段2 1/11 の写真：印が五歩先の▼の無い者の上＝逃げる者には▼が出ず、黒い具足の手勢と見分けられない）：
      //   塊が無い時も、逃げていない一番近い者を先に指す。皆が逃げている時だけ今まで通り一番近い者。
      let best = Infinity, bp = null, nearStand = Infinity, np = null;
      // 12/20 01時半 クラウド八尾の持ち主（足跡 _k14_s23probe 段3 312〜348秒：山口の隊は段2 の間に持ち場の百二十m 南へ出て本人の三十一〜三十七m に立つのに、
      //   下の決まり（持ち場の六十m 内か本人の三十m 内の兵だけ）で一人も当たらず、印は百二十m 先の空の持ち場を指していた）：当たる兵が一人もいない時は、隊の立つ兵の全部から選ぶ（?k1220pn=0 で前）
      const anyNear = YW_PN_OFF || F.step < 2 || F.step > 3 || g.units.some((u) => standing(u) && (dist(u.pos, at) < 60 || dist(u.pos, pos) < 30));
      for (const u of g.units) if (standing(u) && (!anyNear || F.step < 2 || F.step > 3 || dist(u.pos, at) < 60 || dist(u.pos, pos) < 30)) {
        const dx = u.pos.x - pos.x, dz = u.pos.z - pos.z, d = dx * dx + dz * dz;
        if (d < nearest) { nearest = d; p = u.pos; }
        if (d < nearStand && !u.fleeing) { nearStand = d; np = u.pos; }
        if (d < best && !u.fleeing && hasMate(g.units, u)) { best = d; bp = u.pos; }
      }
      if (bp && (!np || Math.sqrt(best) <= Math.sqrt(nearStand) + 25)) p = bp; else if (np) p = np;
    }
    // 横の備が崩れた後は、立ち上がった伏せ槍も退けるまで案内する。
    // 伏兵が立った瞬間に、空になった横の備へ印を戻さない。
    // 横の備が退いても、堤の伏せ槍を見届けるまでは八尾を離れない。
    // 横の備だけが六割減ったら伏せ槍へ案内する。両隊の合計を条件にすると、
    // 横の備の全十八人が倒れても合計三十二人の六割に届かず、印が切り替わらない。
    if (F.step === 1 && F.fuseG?.ambush && aliveN(F.stepG) <= Math.floor(F.stepG.units.length * KEEP)) p = FUSE;
    if (F.step === 4 && F.kimuraU && standing(F.kimuraU)) p = F.kimuraU.pos;
    // 12/23 クラウド八尾の持ち主（act bot --mobile 2本とも 162・190秒「行き先の印に着いても6秒なにも起きない」★★。足跡 _k14_s23probe：
    //   152〜172秒、横の備が崩れて逃げ散り〔逃げる者も数に残るので締めは刻限待ち〕、印は空の持ち場を指し本人は二十秒 敵二十m 内 0 の田に立っていた。
    //   長宗我部の後詰 七〜八人は五十〜八十m 先に立つ）→ 段1 で伏せ槍が立った後、横の備・伏せ槍の戦う兵が本人の六十m 内に一人もいなければ、
    //   本人の百m 内で一番近い戦う敵（逃げていない）を指す（段の締め・数・強さは同じ・?k1223s1p=0 で前）
    // 12/27 11時 クラウド八尾の持ち主（足跡 _k14_pinprobe.mjs act SPEED=4：段1 の札 13/14 の 192秒から、伏せ槍が六割退いたので印は堤の空の持ち場〔−77,157〕を指し、
    //   本人は四十秒〔204〜240秒〕敵のいない田を百m 西へ歩いた。その間、段1 の締め〔s1o・本人の手〕は横の備と伏せ槍の立つ兵が残るので締まらなかった＝印と締めが食い違う）
    //   → 伏せ槍が立った後の段1 で、印が持ち場〔空き地〕を指す時は、横の備・伏せ槍の逃げていない立つ兵の一番近い者を指す（数・強さ・締めは同じ・?k1227s1h=0 で前）
    //   12/27 11時50分：段2・段3 も同じ（足跡 STEP=2：内藤の隊が六割退いた 390秒から印は空の持ち場〔22,−106〕を指し、本人の討 1・近さ 2秒で締めの own が満たず止まった）→ 段2・段3 は目標の隊の立つ兵を指す
    const s1h = F.step === 1 ? !!F.fuseG && !F.fuseG.ambush && (p === at || p === FUSE) : F.step >= 2 && F.step <= 3 && p === at;
    if (!YW_S1H_OFF && !SH.flip && s1h) {
      const pos = shMe(rt).pos;
      let bd = 100 * 100, bu = null;
      for (const q of F.step === 1 ? [F.stepG, F.fuseG] : [g]) if (q) for (const u of q.units) {
        if (!standing(u) || u.fleeing || u.gone) continue;
        const d = (u.pos.x - pos.x) ** 2 + (u.pos.z - pos.z) ** 2;
        if (d < bd) { bd = d; bu = u; }
      }
      if (bu) p = bu.pos;
    }
    if (!YW_S1P_OFF && F.step === 1 && F.fuseG && !F.fuseG.ambush) {
      const pos = shMe(rt).pos, myT = shMe(rt).team;
      let fighting = false;
      for (const q of [F.stepG, F.fuseG]) if (q) for (const u of q.units) if (standing(u) && !u.fleeing && dist(u.pos, pos) < 60) { fighting = true; break; }
      if (!fighting) {
        let bd = 100 * 100, bu = null;
        for (const u of rt.army.units) {
          if (u.team === myT || u.isStruct || u.gone || u.fleeing || !standing(u)) continue;
          const dx = u.pos.x - pos.x, dz = u.pos.z - pos.z, d = dx * dx + dz * dz;
          if (d < bd) { bd = d; bu = u; }
        }
        if (bu) p = bu.pos;
      }
    }
    const ih = F.step === 3 ? tasukeAt(F.ihT) : null; if (ih) p = ih.pos;   // 1/02 競4-2：膝をついた庵原を先に指す
    PIN.x = p.x; PIN.z = p.z; PIN.r = 8;
    PIN.label = PIN.destinationName = ih ? '庵原朝昌' : g === F.fuseG ? '長瀬川の伏せ槍' : PIN_NAME[F.step];
    PIN.destinationDistance = Math.ceil(dist(shMe(rt).pos, PIN));
    return PIN;
  },
  // K661 c15：元の本人の代わり（SH.ghost）が追う所。元の任務の印のまま。八尾の横の備は元の本人が崩す所なので、
  //   段1の始めから七十秒たっても伏せ槍が立たない時は伏せ槍（堤）へ向かう（c15 の本人が法螺で起こせば、それより前に立つ）
  ghostPin(rt) {
    const F = rt.flags;
    if (F.step === 1 && F.fuseG?.ambush && rt.t - (F.stepT ?? rt.t) > 70) return FUSE;
    return k14_yao_wakae.missionPin(rt);
  },
  // K661 c15：長瀬川の堤の伏せ槍が立つ（本人が法螺の台で吹いた時。中身は update の「元の本人が堤へ寄った時」と同じ）
  fuseRise(rt) {
    const F = rt.flags;
    if (F.step !== 1 || !F.fuseG?.ambush) return false;
    F.stepNear = true;
    F.fuseG.ambush = false; F.fuseG.fixed = false; F.fuseG.order = 'attack'; F.fuseG.seekRange = 40; F.fuseG.aggro = 14;
    for (const u of F.fuseG.units) u._crouch = false;
    F.choA.defMult = 0.9;
    rt.army.play('toki', FUSE, 1.6);
    fuseRunOn(F);
    return true;
  },
  // 右上の小さな地図の赤いひし形：今の目標の隊の居場所
  mapMarks(rt) {
    const pin = this.missionPin(rt);
    return pin ? [pin] : null;
  },
  sides: { a: { name: '徳川方', mon: 'ii' }, b: { name: '大坂方', mon: 'toyotomi' } },
  // 戦の前と後の会話（docs/chapter3_tokugawa.md の 14）。戦の中の台詞として出す
  talk: {
    before: [['井伊直孝', '若江に木村長門守（重成）の旗。若いが、死ぬ気の者は手強いぞ'], ['使番', '八尾には長宗我部盛親。藤堂殿が向かわれました'],
      ['井伊直孝', 'まず南の八尾へ駆け、藤堂勢を助けよ。使番が呼んだら若江へ戻り、木村を討て']],
    after: [['井伊直孝', '木村長門守の首は、大御所様の御前へお届けいたす'], ['藤堂高虎', '八尾では身内を多く失うた……長宗我部は退いた']],
  },
  spawn: { x: START.x - 6, z: START.z + 4, heading: -Math.PI / 2 },
  noEnemyFootRing: true,   // 11/19 05時 クラウド持ち主 ⑥写真280秒：狙う敵の足元の太い輪が本人の前の兵の腰に重なり、二つ目の輪に見えた→敵は頭上の▼だけ（木津川口・道明寺・有岡と同じ）
  spearRingDepth: true,   // 11/19 07時 クラウド持ち主 ⑥写真90秒（874×402）：槍の穂先の赤い輪が本人の真ん前の相手の足元で透けて描かれ、本人の腰に巻いた輪に見えた→体の後ろの輪は隠す（根白坂と同じ）
  realCap: isTouchYW ? 250 : 290 + fujinRealNYW('k14_yao_wakae'),   // 11/30 stall_kick 係（K659・mem_budget --mobile 240秒で本物の兵 272・山 287＝上限 250 越え）：携帯は 270→250（パソコンは今まで）
  //   // 11/19 クラウド kaito2（質を一段・Total War の物差し）：八尾へ向かう野の途中に斬り合う本物の組を二つ足す分（四戦で一番軽い 1コマ9.5ms）
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1615506,
    noGroundArrows: true,   // 11/8 critic60（八1・BL5「槍や矢が宙で横になったまま・宙から刺さったように残る」）：遠くの乱戦の矢を着地で消す
    time: 'morning',
    mood: 'morning',          // 夜明けから朝の戦（井伊と木村は午前七時ごろ。低い朝日。二2）
    mist: 0.15,               // 河内の朝靄
    mistFar: 180,             // 朝靄で二つの戦場の間を白い壁にしない。
    smokeFogFloor: 80,        // 乱戦の硝煙でも、十歩先の兵を霧だけで消さない。
    clearAir: true,           // 遠い生駒と地平線を残す。兵の描画距離は増やさない。
    muddy: 0.5,               // 深田（足を取られる田）
    bloodInRiver: true,       // 水田も水中の判定になる。斬った跡を省かず、水面に赤い濁りを残す（critic60 四6）。
    groundHalf: Math.round(340 * WD),   // 11/20 K458：260→340（大坂の奥を西へ広げた分）
    moveLim: Math.round(330 * WD),
    mountainScale: 0.38, mountainHaze: 0.62,   // 11/10 関所の写真：四方が白い野だけで地平が見えなかった。東の生駒・西の上町台地の影を薄く出す
      // 河内の平らな田：四方を高い山で囲まない。生駒は遠く霞む（八1・四5）
    mountainProfile(a, layer) {
      // 高さを縮めるだけでは四方の山の輪が残る。東の生駒だけを立て、ほかは裾（-12）へ沈める。
      const east = sm(0.5, 0.9, Math.sin(a));
      return -60 + (60 + [28, 62, 118][layer] * (0.8 + 0.2 * Math.cos(a * 5))) * east;
    },
    patchyGround: true,
    height,
    fieldStage: 'seedling',   // 旧暦五月六日（今の六月の初め）：植えたばかりの稲と水の張った田
    paddy(x, z) {
      // 11/9 重さ：兵の足元の水の深さのたびに呼ばれる。安い外し（端・畦の升）を先にし、線は四角の外なら測らない（答えは同じ）
      if (x > 230 * WD || x < -320 * WD || Math.abs(z) > 230 * WD) return 0;   // K458：西へ広げた大坂の奥も田
      const cell = Math.floor(x / 14) + Math.floor(z / 12);
      if (((cell % 4) + 4) % 4 === 1) return 0;
      if (paddyDry(x, z)) return 0;
      const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.95;
    },
    riverCross: true,
    wadeDepth: 0.7,
    streams: [{ pts: TAMA, w: 2.6, depth: 0.55, waterColor: MUDDY, waterSheen: 0.3, plainWater: true }, { pts: NAGASE, w: 3.2, depth: 0.65, waterColor: MUDDY, waterSheen: 0.3, plainWater: true }],   // 細い流れ（幅広の川の中で斬り合わない）
    paths: [{ pts: ROAD, w: 3 }, { pts: [[START.x, START.z], [90, -94], [WAKAE.x, WAKAE.z], [-120, -100]], w: 2.4 }, { pts: [[TODO_HQ.x, TODO_HQ.z], [60, 106], [YAO.x, YAO.z], [-230, 110]], w: 2.4 }],
    tint(x, z, h, c) {
      // 堤の草（濃い緑）と道の土
      if (h > 1.4) { c.setRGB(c.r * 0.8, c.g * 0.9, c.b * 0.74); return; }
      const k = 0.5 + 0.5 * Math.sin(x * 0.05 + 0.3) * Math.cos(z * 0.045 - 1.1);
      c.setRGB(c.r * (0.86 + k * 0.2), c.g * (0.92 + k * 0.16), c.b * (0.8 + k * 0.2));
    },
    // 村（若江・八尾）の屋敷林と、堤の竹と松
    groves: [
      { x: -40 * WD, z: -122 * WD, r: 18, n: 30, kind: 'sugi' }, { x: -70 * WD, z: 130 * WD, r: 18, n: 28, kind: 'sugi' },
      { x: 52 * WD, z: -180 * WD, r: 14, n: 16, kind: 'matsu' }, { x: -60 * WD, z: -10 * WD, r: 12, n: 14, kind: 'matsu' },
      { x: 200 * WD, z: 30 * WD, r: 22, n: 26 }, { x: -170 * WD, z: 60 * WD, r: 20, n: 22 }, { x: 120 * WD, z: 200 * WD, r: 18, n: 18 },
    ],
    clearGroves: true,
    clear: (x, z) => dist({ x, z }, WAKAE) < 40 || dist({ x, z }, YAO_FRONT) < 50 || dist({ x, z }, FLANK) < 22 || dist({ x, z }, START) < 22 || distToPolyline(x, z, ROAD) < 5
      // 11/19 02時 クラウド持ち主 ⑥（300秒 段2 の写真：若江の東の玉串川の堤の松が本人のすぐ前で画の真ん中を塞ぐ）：段2・段3で本人が歩く堤（若江の東）の松を払う。
      || (z > -135 * WD && z < -40 * WD && distToPolyline(x, z, TAMA) < 12),
    trees: 160,
    tufts: 3000,
    treeDensity: (x, z) => (Math.min(distToPolyline(x, z, TAMA), distToPolyline(x, z, NAGASE)) < 18 ? 0.8 : 0.12),
    fleeOut: (x, z, team) => (team === 1 ? x < -315 * WD : x > 240 * WD),   // K458：西へ広げた分
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    shSide(!!this.sideFlip);   // K661：長宗我部編 c15（sideFlip）は側を入れ替える（元の戦では徳川方 0・大坂方 1 のまま）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; yaoNoBlueCall(rt);
    const F = rt.flags, W = rt.world;
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false; F.holdPlayer = true;
    yield* yaoScenery(rt);   // K651：旗・本陣・村（中身と順は前と同じ。長宗我部編 c15 も同じ物を呼ぶ）

    // ---- 徳川方（若江）：井伊直孝は東の本陣で旗本の侍に囲まれ動かない。先手（川手良列）・安藤重勝・自分の手勢が前へ ----
    yield 1; F.iiG = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '井伊直孝の旗本', fixed: true, fullStrength: true, anchor: { ...II_HQ }, facing: -Math.PI / 2, width: 6, aggro: 5, seekRange: 8, order: 'hold', noRout: true, formation: 'yari' },
      dress([named('井伊直孝', 'busho', { invuln: true, horse: false }), { type: 'samurai', n: 12 }], II));
    yield 1; F.iiU = F.iiG.units.find((u) => u.name === '井伊直孝');
    yield 1; F.sakiG = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '井伊の先手', fullStrength: true, anchor: { x: II_FRONT.x - 14, z: II_FRONT.z - 18 }, facing: -Math.PI / 2, width: 10, aggro: 10, order: 'hold', noRout: true, formation: 'yari', dmgMult: 0.8 },
      dress([named('川手良列', 'samurai', { invuln: true }), { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9, o: { flagScale: 1 } }, { type: 'gun', n: 6 }], II));
    // 井伊の右の先鋒・庵原朝昌（北の田の山口へ向かう。若江は徳川方が数で勝る：幕府九千五百 対 木村六千。battle_refs）
    yield 1; F.iharaG = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '庵原朝昌の隊', fullStrength: true, anchor: { x: II_FRONT.x - 18, z: II_FRONT.z - 34 }, facing: -Math.PI / 2, width: 10, aggro: 10, order: 'hold', noRout: true, formation: 'yari', dmgMult: 0.8 },
      dress([named('庵原朝昌', 'samurai', { invuln: true }), { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], II));
    F.mine = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '手勢', directOrders: true, fullStrength: true, anchor: { x: START.x - 10, z: START.z + 12 }, facing: -Math.PI / 2, width: 8, aggro: 10, order: 'hold', noRout: true, formation: 'yari', dmgMult: 0.8 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5, o: { flagScale: 1 } }, { type: 'gun', n: 2 }, { type: 'bow', n: 1 }], II));
    yield 1; F.andoG = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '安藤重勝の手', fullStrength: true, anchor: { x: II_FRONT.x + 2, z: II_FRONT.z - 4 }, facing: -Math.PI / 2, width: 4, aggro: 8, seekRange: 10, order: 'hold', noRout: true, dmgMult: 0.6 },
      dress([named('安藤重勝', 'samurai', { invuln: true }), { type: 'ashigaru', n: 3 }], II));
    // 井伊の騎馬武者（赤備えの騎馬）。④では主人公の脇を同じ馬の速さで八尾へ駆ける（徒の隊は馬に追いつけず、主人公一人が着いていた。一5・九4）
    F.kibaG = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '井伊の騎馬', directOrders: true, fullStrength: true, anchor: { x: START.x - 4, z: START.z - 8 }, facing: -Math.PI / 2, width: 6, aggro: 10, order: 'hold', noRout: true, dmgMult: 0.8 },
      dress([{ type: 'cavalry', n: 6 }], II));
    const n = RANKS[rt.G.rank]?.squad;
    yield 1; if (n) rt.makeSquad(SH.flip ? { x: this.spawn.x + 2, z: this.spawn.z - 6 } : { x: START.x - 2, z: START.z + 8 }, SH.flip ? this.spawn.heading : -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 10) }]);   // K661：c15 の本人の組は長宗我部の中

    // ---- 大坂方（若江）：木村重成の本隊（堤）と両翼（北の田の山口弘定・南の田の内藤長秋） ----
    // 11/17 クラウド kaito2（K365）：act bot が「21人を無傷で討った」（歯ごたえが無い）。木村勢の打ち返しを 0.4→0.52 に
    const kimO = { faction: 'toyotomi', facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, fixed: true, stay: true, noAI: true, noRout: true, formation: 'yari', morale: 95, dmgMult: 0.52, dmgMultPlayer: 0.85, defMult: 1.1 };
    // 11/18 クラウド持ち主：act bot 四回とも受けた傷が二十余り「重く斬り合いたい」。前線どうしの削り合いは変えず、本人に当たる一太刀だけ重く（army_combat.js の dmgMultPlayer）
    // 堤の守備は共通の出撃・武将の退避で野へ移さない。間近の敵には持ち場で応戦する。
    yield 1; F.kimuraG = yield* enemyGroup.k(rt, { ...kimO, name: '木村重成の本隊', fixed: true, stay: true, anchor: { ...WAKAE }, width: 8, aggro: 4, seekRange: 6, order: 'hold' },
      dress([named('木村重成', 'busho', { invuln: true, keep: true }), { type: 'samurai', n: 7 }, { type: 'ashigaru', n: 6, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], KIMURA));
    yield 1; F.kimuraU = F.kimuraG.units.find((u) => u.name === '木村重成');
    // 12/28 09時 クラウド八尾の持ち主（K1497・act bot 0804/0808/0808b の感想『ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい』：命の最低 64・92・87%、
    //   受けた傷のうち侍・武将は一戦で 2〜5 だけ）：堤の木村の本隊だけ本人への一太刀が 0.85 のままで、両翼の山口・内藤（1.2）より軽かった。
    //   本隊も 1.2 に揃え、旗本の侍七人の命を一倍半に（数・寄せ方・刻限・木村本人の命は同じ・?k1228kim=0 で前）
    if (!YW_KIM_OFF) { F.kimuraG.dmgMultPlayer = 1.2; for (const u of F.kimuraG.units) if (u.type === 'samurai') { u.maxHp *= 1.5; u.hp = u.maxHp; } }
    storyGuard(F.kimuraU, true);
    // 11/18 04:35 クラウド持ち主：段2・段3で本人が隊と斬り合うようになっても受けた傷0（act bot 三回）。内藤・山口の本人への一太刀だけ 0.85→1.2。
    // 11/18 05時 クラウド持ち主：描かずの数え（0.5秒ごと）で、本人を狙う足軽が二歩内に来ても、本人の近い突きは足軽には受けられず（army_combat の closeHit）一突き半で倒れ、
    //   振り出す前に討たれていた（突き45・当たり45で28人・受けた傷0）。木村勢の内藤・山口の隊は若江で踏み止まった侍の隊（battle_refs）。人数は変えず、侍を三→五・足軽を十→八に（侍は受けて打ち返す。六・七では段3が二分半〜四分に延び、全体が九分を超えた回があった）。
    yield 1; F.yamaG = yield* enemyGroup.k(rt, { ...kimO, name: '山口弘定の隊', anchor: { ...YAMA }, width: 10, aggro: 12, seekRange: 24, order: 'hold', dmgMultPlayer: 1.2 },
      dress([named('山口弘定'), { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 8, o: { flagScale: 1 } }, { type: 'gun', n: 5 }], KIMURA));
    yield 1; F.naitoG = yield* enemyGroup.k(rt, { ...kimO, name: '内藤長秋の隊', anchor: { ...NAITO }, width: 10, aggro: 12, seekRange: 24, order: 'hold', dmgMultPlayer: 1.2 },
      dress([named('内藤長秋'), { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 8, o: { flagScale: 1 } }, { type: 'bow', n: 4 }], KIMURA));
    yield 1; F.monoG = yield* enemyGroup.k(rt, { ...kimO, name: '内藤の物見', anchor: { ...MONOMI }, facing: -Math.PI / 2, width: 5, aggro: 18, seekRange: 26, order: 'hold', noAI: false, stay: false, noRout: false, morale: 70, ambush: true, fixed: true, dmgMultPlayer: 1 },
      dress([{ type: 'bow', n: 2 }, { type: 'ashigaru', n: 3, o: { flagScale: 1 } }], KIMURA));
    for (const u of F.monoG.units) { u.invuln = true; }   // 段2までは畦に伏せて見つからない（八尾の段の間に味方の玉で崩れない）

    // ---- 八尾：藤堂の先手（高刑・桑名）・鉄砲衆・高虎の本陣、長宗我部の先手（堤の前に伏せる）・横の備・盛親の本陣 ----
    // 八尾は長宗我部が藤堂の先手を崩した戦（史実）。藤堂勢の槍は浅く、⑤の前に長宗我部の先手を削り切らない（二1）
    const todoO = { faction: 'tokugawa', facing: -Math.PI / 2, order: 'hold', noRout: true, formation: 'yari', dmgMult: 0.22 };
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.takanoriG = yield* allyGroup.k(rt, { ...todoO, name: '藤堂高刑の隊', fullStrength: true, anchor: { x: YAO_FRONT.x + 40, z: YAO_FRONT.z - 12 }, width: 10, aggro: 10 },
      dress([named('藤堂高刑', 'samurai', { invuln: true }), { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9, o: { flagScale: 1 } }], TODO));
    yield 1; F.kuwanaG = yield* allyGroup.k(rt, { ...todoO, name: '桑名吉成の隊', fullStrength: true, anchor: { x: YAO_FRONT.x + 44, z: YAO_FRONT.z + 12 }, width: 10, aggro: 10 },
      dress([named('桑名吉成', 'samurai', { invuln: true }), { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8, o: { flagScale: 1 } }], TODO));
    yield 1; F.todoGun = yield* allyGroup.k(rt, { ...todoO, name: '藤堂の鉄砲衆', fullStrength: true, anchor: { x: 76 * WD, z: 102 * WD }, width: 8, aggro: 8, seekRange: 20 },
      dress([{ type: 'samurai', n: 2 }, { type: 'gun', n: 8 }], TODO));
    F.todoG = yield* allyGroup.k(rt, { ...todoO, name: '藤堂高虎の旗本', fixed: true, fullStrength: true, anchor: { ...TODO_HQ }, width: 6, aggro: 5, seekRange: 8 },
      dress([named('藤堂高虎', 'busho', { invuln: true, horse: false }), { type: 'samurai', n: 10 }], TODO));
    const choO = { faction: 'toyotomi', facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, noRout: true, formation: 'yari', morale: 96, dmgMult: 0.4, dmgMultPlayer: 0.85, defMult: 1.15 };
    // 先手は藤堂の先手を崩す側。主人公が堤の伏せ槍へ寄るまでは固い。
    // 12/25 02時 クラウド八尾の持ち主（足跡 _k14_s1probe：段1 の始めから 横の備 1人・伏せ槍 2人・先手 2人。12/21 K1270 の本物の上限 150 で、
    //   後に立てる八尾の敵の組が名の無い兵を削られていた＝段1 は本人の三十m 内の敵 0〜2・討ち取り 0〜1）：共通の capKeep（一度きり）で、
    //   段1 の三組だけ横の備 12・伏せ槍 10・先手 8 人まで本物で出す（書いた人数より少なく・兵は足さない）。?k1225ck=0 で前
    yield 1; const CK = !(typeof location !== 'undefined' && /[?&]k1225ck=0\b/.test(location.search)) ? (n) => ({ capKeep: n }) : () => ({});
    yield 1; F.choA = yield* enemyGroup.k(rt, { ...choO, name: '長宗我部の先手', defMult: 1.8, ...CK(8), anchor: { ...CHO_A }, width: 14, aggro: 12, seekRange: 22, order: 'hold', ambush: true },
      dress([{ type: 'samurai', n: 4, o: { keep: true, horse: false } }, { type: 'ashigaru', n: 14, o: { keep: true, horse: false, flagScale: 1 } }, { type: 'gun', n: 4 }], CHOSO));
    // 長瀬川の堤に伏せた槍（盛親は騎馬を下ろして槍を持たせ、堤に伏せた。battle_refs）。⑤で主人公が寄ると一斉に立つ（二3・十二4）
    yield 1; F.fuseG = yield* enemyGroup.k(rt, { ...choO, name: '長宗我部の伏せ槍', facing: Math.PI / 2, ...CK(10), anchor: { ...FUSE }, width: 12, aggro: 4, seekRange: 6, order: 'hold', ambush: true, fixed: true,
      dmgMultPlayer: 1.2 },   // 11/18 07時：立って本人へ掛かる槍。0.85 のままでは act bot 三回に二回「無傷で大勢討った」
      // 共通の兵種調整で騎馬・弓・鉄砲へ替えない。堤で伏せる十四人は全員徒歩の槍。
      // 11/18 07時：侍二・足軽十二では、本人の突きに足軽が受けられず振り出す前に倒れ、三回に二回「無傷」。人数は十四のまま侍を五に（侍は受けて打ち返す）
      dress([{ type: 'samurai', n: 5, o: { keep: true, horse: false, weapon: 'spear' } }, { type: 'ashigaru', n: 9, o: { keep: true, horse: false, flagScale: 1 } }], CHOSO));
    yield 1; F.choSide = yield* enemyGroup.k(rt, { ...choO, name: '長宗我部の横の備', facing: Math.PI, ...CK(12), anchor: { ...FLANK }, width: 10, aggro: 10, seekRange: 18, order: 'hold', morale: 90, dmgMult: 0.55, dmgMultPlayer: 1 },
      // 布陣表だけの名にせず、横の備を率いる増田盛次を実際の侍一人に割り当てる（兵数は十八人のまま）。
      dress([named('増田盛次'), { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 13, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], CHOSO));
    // 11/19 クラウド k365-26（受け持ちの濃さ）：八尾の段（百五十秒）は本人の討ち取り2（act bot 395秒）。井伊・藤堂の味方が先に斬り尽くす。
    //   味方の刃（army_combat の strike）だけ半分に効く固さに。本人の太刀（army.damage）はそのまま
    yield 1; for (const g of [F.choSide, F.fuseG, F.naitoG]) if (g) g.defMult = 2.2;   // 内藤の段（九十秒）も討ち取り1
    // 12/23 12時半 クラウド八尾の持ち主（足跡 _k14_naprobe.mjs：段2 で本人は内藤の隊の四〜十m で三十秒打ち合い、十二人に狙われても討ち取り 5→6）：上の固さは
    //   「味方の刃だけ」の積もりだったが、共通の当たり（army_combat の strike）は本人の刃にも同じ二・二で割っていた → 本人の刃が名の無い兵に当たる時だけ固さ1（天王寺 k15 と同じ口 defMultPlayer。
    //   味方の刃への固さ・名のある将・数は同じ）。?k1223dp=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1223dp=0\b/.test(location.search))) for (const g of [F.fuseG, F.naitoG]) if (g) g.defMultPlayer = 1;
    yield 1; F.choG = yield* enemyGroup.k(rt, { ...choO, name: '長宗我部盛親の旗本', fixed: true, stay: true, noAI: true, anchor: { ...YAO }, width: 7, aggro: 5, seekRange: 8, order: 'hold' },
      dress([named('長宗我部盛親', 'busho', { invuln: true, horse: false, keep: true }), { type: 'samurai', n: 11, o: { keep: true, horse: false } }, { type: 'gun', n: 2, o: { keep: true } }], CHOSO));
    F.choU = F.choG.units.find((u) => u.name === '長宗我部盛親');
    // 床几は幕の奥。東向きの槍衾と主の周囲への追従では、幕の裏へ回り込んで詰まる。
    // 控える旗本は徒歩で幕の内の三列へ。退く下知の後は通常の隊列に戻す。
    const choSlots = F.choG.slotPos;
    F.choG.slotPos = function (i, n, out) {
      if (this.order !== 'hold') return choSlots.call(this, i, n, out);
      out = out || {};
      const k = i > F.choU.slot ? i - 1 : i;
      out.x = YAO.x + (i === F.choU.slot ? 0 : (k % 5 - 2) * 2);
      out.z = YAO.z + (i === F.choU.slot ? 0 : 3 + Math.floor(k / 5) * 1.8);
      return out;
    };
    yield 1; for (const u of F.choG.units) {
      yield 1; const p = F.choG.slotPos(u.slot, F.choG.initial);
      u.pos.x = p.x; u.pos.z = p.z; u.pos.y = W.heightAt(p.x, p.z);
      u.mesh.position.copy(u.pos);
    }
    // 総大将は陣幕の内の床几に腰を下ろし、動かない（一2・十三4）
    for (const [u, at] of [[F.iiU, II_HQ], [F.choU, YAO], [F.todoG.units.find((q) => q.name === '藤堂高虎'), TODO_HQ]]) if (u) { storyGuard(u, true); u.pos.x = at.x; u.pos.z = at.z; u._crouch = true; u._nest = true; }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const g of [F.iiG, F.todoG, F.choG]) g.noFrontline = true;
    // 11/18 19時 クラウド持ち主（act bot 461秒「隊が一点に重なって止まる・遠くの備・8人」・描かずの足跡）：遠くの備（depth_reserve の realFromLight）は
    //   最後に作った敵の組の下知を手本に写す。手本が長宗我部の旗本（noAI・床几の陣）になり、長宗我部の本陣の裏の遠くの備も noAI のまま、
    //   藤堂の兵が十八 m に寄って待ちが解けると、動けず一点に重なって立っていた。手本から noAI を外す（待つ間は今までどおり stay・fixed で立つ）。
    for (const k of ['E', 'A']) if (rt._tpl?.[k]?.o?.noAI) { const { noAI, ...o } = rt._tpl[k].o; rt._tpl[k] = { ...rt._tpl[k], o }; }

    // 12/12 23:30 UTC クラウド八尾の持ち主（重さ最優先・_f19 描かず iPhone 見なし 450秒）：255.9秒に布陣の表の二線「前田利常の後詰」の大将（馬上）の一人目の作り 34ms。
    //   読み込みの間に同じ姿を一度作って消す（共通の prewarmLooks・数・強さ・出る時は同じ）。?k1212mw=0 で前
    yield 1; if (!/[?&]k1212mw=0/.test(globalThis.location?.search || '')) {
      try { yield 1; yield* prewarmLooksK(rt, [{ team: 0, o: { faction: rt._tpl?.A?.o?.faction, flag: 'maeda' }, list: [{ type: 'busho', n: 1, o: { name: '前田利常', _fjLeader: true } }] }]); } catch (e) { /* 温められなくても戦は同じ */ }
    }
    // 12/13 01:10 UTC クラウド八尾の持ち主（重さ最優先・_f19 描かず iPhone 見なし 834秒 ADDLOG）：446秒 続きの段「長宗我部の殿」の騎馬の一騎目の作り 58ms（その一コマ 80ms）。
    //   同じ組（侍二・足軽十二・長宗我部の旗）を読み込みの間に一度作って消す（数・強さ・出る時は同じ）。?k1213cw=0 で前
    yield 1; if (!/[?&]k1213cw=0/.test(globalThis.location?.search || '')) {
      try { yield 1; yield* prewarmLooksK(rt, [{ team: 1, o: { faction: 'chosokabe', flag: 'chosokabe' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }] }]); } catch (e) { /* 温められなくても戦は同じ */ }
    }
    // 12/13 01:25 UTC クラウド八尾の持ち主（同じ _f19）：144.9秒 使番の騎馬の一騎目の作り 33ms（denrei.js の作り置きは一騎だけ・同じ時に二騎走ると二騎目を作る）。
    //   天王寺・鳶ノ巣と同じく本人の側の家の使番を二騎作り置く（姿・速さ・強さは同じ）。?k1213dr=0 で前
    yield 1; if (!/[?&]k1213dr=0/.test(globalThis.location?.search || '')) try { prewarmRunner(rt, 0, rt.player?.group?.faction || 'tokugawa', 2); } catch (e) { /* 出る時に作る */ }
    yield 1; W.setTime('morning');
    rt.setPhase('brief');
    rt.obj('s1', STEP_TEXT[1], 'main');   // 下知までの間も右上は①（共通の「味方の旗へ」を出さない。十1）
    // 戦の前：夜明けの若江。道明寺の又兵衛の討死は昼前なので、ここでは言わない（二2）
    const me = nm(rt);
    // 下知までの待ちは15秒の内（五4）
    const L = [['使番', '朝靄の向こう、若江にも八尾にも大坂方の旗！', 0.5], ['井伊直孝', '若江の堤に木村長門守（重成）。八尾には長宗我部盛親', 2.9],
      ['使番', '八尾の藤堂殿、長宗我部の伏兵に押されておりまする', 5.5], ['井伊直孝', 'そなたは手勢と騎馬を連れて南へ駆け、長宗我部の横を突け', 8.1],
      [me, '承知。若江は', 10.4], ['井伊直孝', '若江はわしが受ける。呼んだら、すぐ戻れ', 12.3]];
    // 次の声と開戦の下知で、まだ読んでいる声を切らない。
    yield 1; for (let i = 0; i < L.length; i++) {
      yield 1; const [who, s, t] = L[i];
      const duration = Math.min(2.5, (L[i + 1]?.[2] ?? 14.6) - t);
      rt.after(t, () => rt.say(who, s, duration));
    }
    rt.after(14.6, () => this.begin(rt));
    jin14.install(rt, this);
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t; F.holdPlayer = false;
    rt.setPhase('battle');
    sfx('horagai', 0.9);
    rt.after(1.2, () => sfx('taiko', 0.8));
    this.toStep(rt, 1);
    // 若江：井伊の先手は玉串川の東で木村勢と向き合って構える（②の伝令で交戦）。八尾：藤堂の先手が堤へ寄る
    for (const g of [F.sakiG, F.iharaG, F.andoG]) { g.order = 'move'; g.dest = { x: g.anchor.x - 18, z: g.anchor.z }; g.speed = 2.6; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { ...q.dest }; }; }
    for (const g of [F.takanoriG, F.kuwanaG]) { g.order = 'move'; g.dest = { x: YAO_FRONT.x + 6, z: g.anchor.z }; g.speed = 3.2; }
    F.todoGun.order = 'move'; F.todoGun.dest = { x: YAO_FRONT.x + 30, z: YAO_FRONT.z }; F.todoGun.speed = 3;
    // 敵前では押し合いで持ち場からずれる。六割の兵が八歩以内まで来れば射撃へ移る。
    // 共通の三歩半で整列を待つと、移動中のまま刻限の加勢からも外れ続ける。
    F.todoGun.arriveRadius = 8;
    // 開戦時の移動が①の攻撃命令を上書きする。到着後は射程外の敵にも寄せて援護する。
    // 移動のままでは八尾の東で止まり、刻限の加勢からも移動中として外れ続ける。
    F.todoGun.onArrive = (g) => {
      if (F.ending || rt.over || rt.ended || !canMarch(g)) return;
      g.order = 'attack'; g.seekRange = 60;
    };
    rt.army.play('toki', { x: YAO_FRONT.x + 20, z: YAO_FRONT.z }, 1.4);
    // 八尾の出来事（二正面を同時に）：長宗我部の伏兵が立つ → 藤堂高刑・桑名吉成が次々に討たれる
    rt.after(14, () => this.yaoAmbush(rt));
    // 討死は update で主人公が八尾へ着いてから起こす。時刻だけで遠方の声にしない。
  },

  // 段を進める（済んだ目標に印・新しい目標を足す）
  toStep(rt, n) {
    if (rt.over || rt.ended || rt.flags.ending) return;
    // 達成後の待ち時間に倒れても、回復した後の伝令を失わない。
    if (!canProgress(rt)) { rt.flags.pendingStep = n; return; }
    const F = rt.flags;
    F.pendingStep = 0;
    // 予約した討死が共通処理で見送られても、二将を生かしたまま若江へ移らない。
    // 一人ずつ実際の討死を確かめ、知らせを読み終えてから伝令を出す。
    if (n === 2 && F.step === 1) {
      for (const [g, name, line] of [[F.takanoriG, '藤堂高刑', '八尾で藤堂高刑様、お討死！'],
        [F.kuwanaG, '桑名吉成', '桑名吉成様もお討死！　藤堂勢、崩れかかっております']]) {
        if (!g.units.some((u) => u.name === name && u.alive && !u.gone)) continue;
        // 11/28 クラウド21：K708（倒れは本物の当たりだけ）で、八尾の敵が崩れた後は二将を撃つ敵が近くにおらず、
        //   三・六秒ごとの討死の確かめが終わらず段1のまま千二百六十秒止まった（act bot・章の通し）。三度で倒れなければ待たず、隊を退かせて若江へ
        const tr = F.fallTry || (F.fallTry = {});
        // 12/24 04時 クラウド八尾の持ち主（act bot --mobile 描かずの足跡 _k14_s1end.mjs 二本：段1 を締めた後、二将を撃つ敵が近くにおらず三・六秒ごとの確かめが
        //   一人三度ずつ回り、若江への伝令まで十四〜二十四秒、本人は逃げる横の備を指す印の前で何も起きずに立った＝bot の★★「印に着いても6秒なにも起きない」169〜175秒）
        //   → 確かめは一人一度まで（倒れなければ隊を退かせてすぐ次へ。待ちは七秒ほど）。?k1224fl=0 で三度の前
        if ((tr[name] = (tr[name] || 0) + 1) > (/[?&]k1224fl=0\b/.test(globalThis.location?.search || '') ? 3 : 1)) { if (!g.routed && g.order !== 'flee') { g.order = 'retreat'; g.dest = k14YaoBack(g, rt.flags); } continue; }
        this.fall(rt, g, name, line);
        rt.after(3.6, () => this.toStep(rt, 2));
        return;
      }
    }
    if (F.step) rt.objDone('s' + F.step);
    if (F.ihT && n !== 3) { tasukeEnd(rt, F.ihT); F.ihT = null; }
    F.next = false; F.pushed = false; F.stepNear = false; F.pressureAt = null;
    F.step = n; F.st0 = rt.t; F.stepT = rt.t;
    F.stepG = [null, F.choSide, F.naitoG, F.yamaG, F.kimuraG][n];
    // 伝令を待つ間に味方が討った兵も数える。残兵だけを始めの数にすると、全滅済みの隊で段が止まる。
    F.stepN = Math.max(1, F.stepG.units.length + (n === 1 ? F.fuseG.units.length : 0));
    rt.obj('s' + n, STEP_TEXT[n], 'main');
    if (n === 1) {
      // 八尾へ：手勢と井伊の騎馬は主人公の脇を南へ駆ける（update が主人公の脇へ寄せ続ける。一5・九4）
      // 横の備の打ち返しは配置時の強さを保つ。到着待ちで攻撃力まで下げると、突っ込んでも押し返されない。
      F.choSide.order = 'hold'; F.choSide.seekRange = 12; F.choSide.defMult = 0.9;   // 赤備えが着くまでは槍を構えて待つ
      if (canMarch(F.todoGun)) { F.todoGun.order = 'attack'; F.todoGun.seekRange = 60; }
      for (const g of [F.mine, F.kibaG]) if (canMarch(g)) { g.order = 'move'; g.dest = FLANK_GO; g.speed = 6.2; g.noRun = false; g.focus = null; }
      rt.after(3, () => rt.say(nm(rt), '皆、南へ！　藤堂殿を助ける', 2.4));
    } else if (n === 2) {
      // 伝令：若江で井伊の隊と木村重成がぶつかった。八尾の戦いは後ろで続く
      rt.say('使番', '井伊隊、木村重成と交戦！　若江へお戻りを！', 3);
      rt.after(3.4, () => rt.say(nm(rt), '承知。皆、北へ！', 2));
      for (const g of [F.mine, F.kibaG]) if (canMarch(g)) { g.order = 'move'; g.dest = NAITO_GO; g.speed = 6.2; g.noRun = false; g.focus = null; }
      for (const g of [F.sakiG, F.iharaG, F.andoG]) if (canMarch(g)) {
        // 近い山口や木村へ散らず、まず南の田の任務へ寄せる。
        g.order = 'move'; g.dest = g === F.sakiG ? NAITO_GO : { x: NAITO_GO.x + (g === F.andoG ? 8 : 0), z: NAITO.z - 12 }; g.focus = null; g.speed = 4.6;
        // 援護の到着は敵前の整列ではなく、兵の六割が持ち場の八歩以内へ寄った時。
        g.arriveRadius = 8;
        g.onArrive = (q) => {
          if (F.step !== 2 || F.ending || !canMarch(q)) return;
          q.order = 'attack'; q.seekRange = 40; q.aggro = 14;
        };
      }
      // 南北の田を守る隊を六十歩先まで追わせない。寄せる赤備えと持ち場で戦う。
      F.naitoG.order = 'hold'; F.naitoG.aggro = 18; F.naitoG.seekRange = 24;
      if (canMarch(F.monoG)) { F.monoG.ambush = false; F.monoG.fixed = false; for (const u of F.monoG.units) u.invuln = false; F.monoG.order = 'attack'; F.monoG.seekRange = 30; F.monoG.aggro = 22; }
      if (canMarch(F.choSide)) { F.choSide.order = 'move'; F.choSide.dest = { ...CHO_A }; }
    } else if (n === 3) {
      rt.say('井伊直孝', K0102IH && !SH.flip ? '庵原が深入りして、北の田で山口に囲まれた！　救え！' : '内藤は崩れた。北の田の山口を討て！', 2.8);
      if (K0102IH && !SH.flip) F.ihT = tasukeStart(rt, { u: F.iharaG?.units.find((u) => u.name === '庵原朝昌'), key: 'ihara', label: '庵原朝昌', clear: 3.2, hold: 5,
        run: F.yamaG,   // 山口の隊の中へ突き進み、取り囲まれた所で膝をつく
        down: ['庵原朝昌', '足をやられた……！　まだ、山口に背は見せぬぞ！', 3.2], come: ['庵原朝昌', 'おお、赤備えの衆か！　背を頼む！', 2.6], up: ['庵原朝昌', 'かたじけない。この十文字槍、まだ折れてはおらぬ！', 3] });
      F.yamaG.order = 'hold'; F.yamaG.aggro = 18; F.yamaG.seekRange = 24;
      // 南で攻撃を続けると北の山口が索敵の外に残る。徒歩の先手も段の行き先へ。
      for (const g of [F.sakiG, F.iharaG, F.andoG]) if (canMarch(g)) {
        g.order = 'move'; g.dest = g === F.sakiG ? YAMA_GO : { x: YAMA_GO.x + (g === F.andoG ? 8 : 0), z: YAMA_GO.z - 20 }; g.focus = null; g.speed = 4.6;
        g.arriveRadius = 8;
        g.onArrive = (q) => {
          if (F.step !== 3 || F.ending || !canMarch(q)) return;
          q.order = 'attack'; q.seekRange = 40; q.aggro = 14;
        };
      }
      // 南の田から北の田へも同行する。内藤の近くで攻め続けると、北の山口は索敵の外に残る。
      if (canMarch(F.kibaG)) { F.kibaG.order = 'move'; F.kibaG.dest = YAMA; F.kibaG.speed = 6.2; F.kibaG.focus = null; }
    } else if (n === 4) {
      rt.say('井伊直孝', '両翼が崩れた。堤の木村の本隊へかかれ！', 2.8);
      rt.after(3, () => rt.say('木村重成', '長門守重成これにあり。両将軍の首を取らずに、どこへ退けようか！', 3));
      storyGuard(F.kimuraU, dist(shMe(rt).pos, F.kimuraU.pos) > 25);
      // すでに受けた傷を段の切替で回復させない。
      F.kimuraU.maxHp = Math.min(F.kimuraU.maxHp, 110);
      F.kimuraU.hp = Math.min(F.kimuraU.hp, F.kimuraU.maxHp);
      // 木村の本隊は若江の堤の上で迎え撃つ（野の中へ出て行かない。十1「堤に立つ」）
      if (canMarch(F.kimuraG)) { F.kimuraG.order = 'hold'; F.kimuraG.seekRange = 6; F.kimuraG.aggro = 4; }
      // 直孝は本陣から重ねて下知する。隊の後退を確かめていないので、庵原が押し返されたと断定しない。
      rt.after(6.4, () => rt.say('井伊直孝', '堤の木村の本隊へ、もう一押しじゃ！', 3));
      // 11/17 K355 クラウド k365-cloud-42（『常山紀談』ほかの伝え：重成は前の日から食を細くし、兜に香を焚きしめて出た）。討たれる覚悟の怖さを寄せ手の口から一つ
      rt.after(11, () => { if (F.step === 4 && !F.kimuraDone && !F.ending) rt.say('井伊の足軽', '捕らえた木村の兵が申すには、長門守は昨夜から湯漬けも喉を通さなんだと……', 3.4); });
      rt.after(15, () => { if (F.step === 4 && !F.kimuraDone && !F.ending) rt.say('井伊の侍', '死ぬ気の者ほど退かぬ。囲んで、一人で掛かるな！', 2.8); });
      // 井伊の手の安藤重勝が木村の首を狙って寄る（史実で首を取った者）
      if (canMarch(F.andoG)) { F.andoG.onArrive = null; F.andoG.order = 'attack'; F.andoG.seekRange = 50; F.andoG.focus = F.kimuraU; }
      // 先手と庵原の隊も堤の木村の本隊へ寄せる（主人公一人で堤へ行かせない）
      for (const g of [F.sakiG, F.iharaG, F.kibaG]) if (canMarch(g)) { g.onArrive = null; g.focus = null; g.order = 'attack'; g.noRun = false; g.seekRange = 70; g.aggro = 16; }
      // 11/18 03時 クラウド持ち主（act bot の止まり 256〜366秒「井伊の先手・庵原朝昌の隊 ord=attack mv=false」が北の田 (34,-124) に残った）：
      //   堤の木村は持ち場に縛られ、七十歩の索敵でも寄せ先にならず、徒の二隊は北の田で棒立ちだった。堤の東の田（二十二歩手前）まで歩かせ、本人の後ろの二の備として構える。
      //   堤の前まで掛からせると、本人の前の木村の兵を味方が先に取り、act bot 三回とも無傷の訴えに戻った（二の備は寄られた時だけ打ち合う）。
      for (const [g, dz] of [[F.sakiG, -14], [F.iharaG, 14]]) if (canMarch(g)) {
        g.order = 'move'; g.dest = { x: WAKAE.x + 22, z: WAKAE.z + dz }; g.speed = 4.6; g.arriveRadius = 8;
        g.onArrive = (q) => { if (F.step !== 4 || F.ending || !canMarch(q)) return; q.order = 'hold'; q.anchor = { ...q.dest }; q.facing = -Math.PI / 2; q.seekRange = 8; q.aggro = 6; };
      }
    }
  },

  // 長宗我部の伏兵：堤に伏せた兵が、藤堂の先手が寄るのを待って一斉に立つ
  yaoAmbush(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || rt.ended) return;
    // 予約より先に退く下知が届いていたら、伏兵も藤堂勢も再突撃させない。
    if (canMarch(F.choA) && F.choA.ambush) {
      rt.army.play('toki', YAO_FRONT, 1.5);
      F.choA.order = 'attack'; F.choA.seekRange = 40;
      F.choA.ambush = false;
      for (const u of F.choA.units) u._crouch = false;
      rt.after(1.5, () => {
        if (!F.ending && !rt.over && !rt.ended) rt.say('使番', '八尾の長宗我部、堤に槍を伏せて待っておった！', 2.8);
      });
    }
    for (const g of [F.takanoriG, F.kuwanaG]) if (canMarch(g) && !g._regrouped) { g.order = 'attack'; g.seekRange = 40; }
  },

  // 名のある将の討死（筋書きどおり）
  fall(rt, g, name, line) {
    const F = rt.flags;
    if (F.ending || rt.over || rt.ended || !g) return;
    const u = g.units.find((q) => q.name === name && q.alive && !q.gone);
    if (!u) return;
    u.invuln = false; storyKill(rt, u);
    // 共通の踏みとどまりで討死が見送られた時は、知らせも退く下知も出さない。
    if (u.alive) return;
    if (name === '藤堂高刑') { F.takanoriFell = true; F.takanoriFellAt = rt.t; }
    if (name === '桑名吉成') F.kuwanaFell = true;
    F.yaoFallAt = rt.t;
    if (line) rt.say('使番', line, 3.2);
    if (!g.routed) { g.order = 'retreat'; g.dest = k14YaoBack(g, rt.flags); }
    // 長宗我部の先手は堤の前へ戻って構え直す（横の備と先手を、主人公が来てから崩す）
    // 二将の討死が続いても、既に届いた退く下知を前進で取り消さない。
    if (canMarch(F.choA)) { F.choA.order = 'move'; F.choA.dest = { ...CHO_A }; F.choA.speed = 3; }
  },

  // 若江：木村重成の最期（討てなければ安藤重勝が首を取る）
  kimuraEnd(rt, byMe) {
    const F = rt.flags;
    if (F.kimuraDone || !canProgress(rt)) return;
    const U = F.kimuraU;
    // 主人公の復帰を待つ間に遺体が片付けられても、成立した討死は失わない。
    // 生きたまま退場した場合は討取りにしない。
    if (!U || (U.alive && U.gone)) return;
    if (U?.alive) { U.invuln = false; rt.army.kill(U); }
    // 討死が成立してから若江の崩れと勝ちを予約する。
    if (U.alive) return;
    F.kimuraDone = true;
    rt.banner('木村重成、討死', '若江の堤に散る　二十三歳');
    // 勝ちの印（t.main）はここで立てない。立てると目標の札が勝ったと見て、④⑤の残りの時が止まり、果たさずに印が付く（三3）
    if (byMe) rt.award((t) => { t.special = { label: '木村重成を討ち取った', pts: 40 }; }, '木村重成を討ち取った', U?.pos);
    else { rt.award((t) => t.side.push('木村勢を崩した'), '木村勢を崩した'); }
    // 実際の討ち手に合わせる。別の兵や流れ弾で倒れた時に安藤の手柄にしない。
    const ando = F.kimuraKiller === '安藤重勝';
    rt.say(byMe ? nm(rt) : ando ? '安藤重勝' : '使番', byMe ? '木村長門守、討ち取ったり！' : ando ? '木村長門守重成、安藤長三郎が討ち取ったり！' : '若江の堤で木村長門守重成、討死！', 3);
    rt.after(3.4, () => rt.say('井伊直孝', '木村長門守、見事な最期よ。若江は取った', 3.4));
    for (const g of [F.kimuraG, F.yamaG, F.naitoG]) if (live(g)) {
      g.order = 'flee'; g.routed = true; g.noRally = true; g.focus = null;
      for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; }
    }
    F.winReadyAt = rt.t + 7.4;
    rt.after(7.4, () => { if (canProgress(rt)) this.win(rt); });
  },

  // 長宗我部が退く（勝ち）
  win(rt) {
    const F = rt.flags;
    if (F.ending || F.step !== 4 || !F.kimuraDone || !canProgress(rt)) return;
    F.ending = true;
    rt.setPhase('end');
    if (!SH.flip) rt.player.u.invuln = true;
    for (const g of [F.choA, F.choG, F.choSide, F.fuseG]) if (live(g)) {
      g.fixed = false; g.ambush = false; g.order = 'flee'; g.routed = true;
      for (const u of g.units) { u._nest = false; u._crouch = false; }
    }
    // 12/05 クラウド八尾の持ち主（歴史好き bot --mobile 520秒 段 end ★★「棒立ち」：井伊の後備え 一〜三が attack のまま、退く敵の脇で狙いも無く立つ）：
    //   退き太鼓の後、追わぬ味方（攻めの下知のまま狙う相手の無い組）は今いる所で槍を揃えて構え直す（hold：十五m 内に残る敵とは斬り合う）。
    //   「追う力は残っておらぬ」の高虎の言葉の通り、深追いはさせない。本人の組・騎馬は本人に付いたまま
    const regroup = () => {
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g === F.mine || g === F.kibaG || g.order !== 'attack' || g.routed) continue;
        const al = g.units.filter((u) => u.alive && !u.gone);
        if (!al.length || al.some((u) => u.target && u.target.alive && !u.target.fleeing)) continue;
        let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
        g.order = 'hold'; g.anchor = { x: cx / al.length, z: cz / al.length }; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g.stay = false; g.fixed = false;
      }
    };
    rt.after(2, regroup); rt.after(9, regroup);
    sfx('horagai', 0.9);
    rt.banner('長宗我部、退く', '慶長二十年五月六日　八尾・若江の戦い');
    rt.say('使番', '八尾の長宗我部、若江の崩れを聞いて大坂へ退きまする！', 3.2);
    rt.after(3.6, () => rt.say('藤堂高虎', '……長宗我部が退くぞ。だが、追う力は残っておらぬ', 3.4));
    // 12/25 ③の九：段1で倒しが通らず隊を退かせた時は二将が生きている事がある。弔うのは二人とも討死した時だけ。?k1225tm=0 で前
    const lost = (g, name) => !g?.units.some((u) => u.name === name && u.alive);
    rt.after(7.4, () => {
      if (/[?&]k1225tm=0\b/.test(globalThis.location?.search || '') || (lost(F.takanoriG, '藤堂高刑') && lost(F.kuwanaG, '桑名吉成')))
        rt.say('藤堂高虎', '八尾では身内を多く失うた。高刑も、桑名も……', 3.4);
    });
    rt.after(11, () => rt.say('使番', '大御所様より。明日、天王寺と岡山で総懸かりとの仰せ', 3.4));
    // 11/17 K355 クラウド k365-cloud-42：戦の後の場面を足す（余韻の三十秒の空きに）。
    //   重成の首に香が焚きしめてあった（『常山紀談』の伝え）・藤堂の渡辺了が下知を待たず長宗我部を追い、高虎が止めた（『渡辺水庵覚書』の伝え）
    const late = (t, who, line, d) => rt.after(t, () => { if (!rt.over && !rt.ended) rt.say(who, line, d); });
    late(15, '井伊の侍', '殿、木村殿の兜から香の匂いが……。髪にまで焚きしめてござる', 3.4);
    late(18.8, '井伊直孝', '討たれる時を見定めて出たか。その首、粗末に扱うな', 3.4);
    late(22.6, '藤堂の侍', '渡辺勘兵衛殿、下知を待たず長宗我部の後ろへ追いすがっておりまする！', 3.4);
    late(26.4, '藤堂高虎', '勘兵衛を呼び戻せ。今日は、もう十分に死んだ', 3.2);
    // finish は直ちに勝利を出し、戦固有の update を止める。
    // 後備えまで退く下知を渡し、主人公が動ける間に退却と最後の声を見届けてから締める。
    // 戦後の余韻は三十秒以上（kaito_yoken_1111 の46）。退く旗本を見届ける時間を残す。
    rt.after(30, () => {
      if (rt.over || rt.ended) return;
      rt.objDone('s4');
      rt.award((t) => { t.main = true; t.special = t.special || { label: '長宗我部を八尾から退かせた', pts: 30 }; }, '長宗我部を八尾から退かせた');
      rt.finish({ scriptedEnd: true }, 1.5);
    });
  },

  update(rt, dt) {
    const F = rt.flags;
    // 11/30 stall_kick 係（K659）：携帯では見えない所で待つ組の名の無い徒の兵だけを外して 250 の内に収める
    //   （本人の組・騎馬・長宗我部と木村の旗本・今の段の相手・野の斬り合い・名のある将と旗持ちは減らさない。見えない所で待つ組だけ。パソコンは今まで通り）
    // 11/30 19:20 UTC stall_kick 係 Mac（K659）：外す手が三秒に一度なので、湧いた直後の二〜三秒 251〜255 が残った（38〜55秒・109秒・169秒）
    //   → 携帯で 0.1 秒ごとに数え、越えた時は外す手をすぐ回す（番外天王寺と同じ手）
    if (isTouchYW && rt.army && (F._ywcT = (F._ywcT || 0) - dt) <= 0) { F._ywcT = 0.1; let k = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') k++; if (k > 250) F._tkCapT = 0; }
    try {
      memCapYW(rt, dt, { cap: 250, skip: (g) => g === F.mine || g === F.kibaG || g === F.choG || g === F.kimuraG || g === F.choSide || g === F.fuseG || g === F.naitoG || g === F.yamaG || (F.ywClash || []).includes(g), fill: /予備|後備え|旗本の後ろ|後詰|二陣の後ろ/, fillLo: 2 });   // 11/30 19:55 UTC stall_kick 係 Mac（K659）：目標の組（内藤・山口・伏せ槍・横の備）を外さない物にした後は 260〜267 が残った → 百m 外の見えない埋めの小組を二人まで
        // 11/30 stall_kick 係 Mac（K659）：百九十m 先で寄せの下知のまま見えない予備・後備えの六〜十二人組も外してよい（狙いの無い・見えない所だけ）
    } catch (e) { /* そのまま */ }
    // 続きの段はその段の進行に任せ、終わった本戦の探索や指揮を繰り返さない。
    try { k14Unpile(rt, F, dt); } catch (e) { /* そのまま */ }
    try { k14AllyBack(rt, F, dt); } catch (e) { /* そのまま */ }
    try { k14LoneFollow(rt, F, dt); } catch (e) { /* そのまま */ }
    try { k14TodoFwd(rt, F, dt); } catch (e) { /* そのまま */ }
    try { k14IiGuard(rt, F, dt); } catch (e) { /* そのまま */ }
    try { k14MarchJoin(rt, F, dt); } catch (e) { /* そのまま */ }
    if (F.k652m === 'on') return;
    k281Tick(rt, dt, F.step || 0);
    // K281：本人の30〜60m に長宗我部・木村の後詰（二十・遠くから歩いて出てくる本物の組）を置き続ける（段の長さは変えない・上限の内）
    keepReserve(rt, dt, '_k281R', (at, face) => {
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
      if (live + 22 > (rt.def.realCap ?? 250) + (isTouchYW ? 0 : 10)) return null;   // 11/30 stall_kick 係 Mac（K659）：携帯は上限の上へ湧かせない（40〜65秒 260〜262 の元）
      // K661 c15：本人（長宗我部の側）の30〜60m に置くのは藤堂の後詰（元の戦で井伊の本人の前に長宗我部の後詰を置くのと同じ数・同じ形）
      // 12/12 11時 クラウド八尾の持ち主（天王寺の関所 ✕ 点49＝本人の百m 内の味方43・敵148（天王寺 196・68））：段1は後詰が敵ばかり（二十二人ずつ上限まで）で、
      //   本人の前は長宗我部の塊だけ・藤堂の兵が薄い。百m 内の味方が敵の半分に満たない時は、同じ数・同じ形の藤堂の後詰を本人の前へ出す（上限の内・敵の数を足さない分を回す）。?k1212tr=0 で前
      if (!SH.flip && !YW_TR_OFF && F.step === 1) {
        const me = shMe(rt), P = me.pos; let a = 0, e = 0;
        for (const u of rt.army.units) { if (!u.alive || u.gone || u.isStruct || u.isPlayer || u.fleeing) continue; const dx = u.pos.x - P.x, dz = u.pos.z - P.z; if (dx * dx + dz * dz > 10000) continue; if (u.team === me.team) a++; else e++; }
        // 12/12 22時半 同じ関所（段1 百四十八秒で 味30・敵37・斬5＝天王寺の味215 の七分の一）：パソコンは上限五百四十に空きがあるので、味方が敵に満たなければ藤堂の後詰を出す（携帯は今のまま半分）。?k1212ibq=0 で前
        if (!isTouchYW && !YW_IBQ_OFF ? a < e : a * 2 < e) return allyGroup(rt, { ...YW_TODO_O, name: '藤堂の後詰', anchor: at, facing: face, width: 11, order: 'hold', aggro: 10, seekRange: 14, morale: 90, dmgMult: 0.3 },
          dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], TODO));
      }
      if (SH.flip) return allyGroup(rt, { ...YW_TODO_O, name: '藤堂の後詰', anchor: at, facing: face, width: 11, order: 'hold', aggro: 10, seekRange: 14, morale: 90, dmgMult: 0.3, fleeDir: { x: 1, z: 0 }, ...(YQ ? { queue: true } : {}) },
        dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], TODO));
      return enemyGroup(rt, { faction: 'toyotomi', name: F.step >= 2 ? '木村の後詰' : '長宗我部の後詰', anchor: at, facing: face, width: 11, order: 'hold', aggro: 10, seekRange: 14, noRout: true, formation: 'yari', morale: 90, dmgMult: 0.3, fleeDir: { x: -1, z: 0 }, ...(YQ ? { queue: 'rest' } : {}) },
        dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], F.step >= 2 ? KIMURA : CHOSO));
    }, () => !F.ending && (SH.flip ? F.step >= 1 : F.step === 1));   // K661：c15 の本人は八尾に残るので、終わりまで藤堂の後詰を置く   // 全段に置くと段2〜4で味方が後詰に引かれ870秒に延びた。段1（長宗我部の先手・野の段）だけ
    // 11/19 クラウド kaito2（司令塔「近くに兵の組を直に置く」・Total War の物差し）：開戦の野で本人の六十歩内が味方60・敵36と薄かった。
    //   本人が八尾の横の備へ向かう野の途中（本人が七十歩内に寄った時に立てる。開戦に立てると本人が着く前に討ち合い尽きた）（x 36〜52・z 58）に、藤堂の新手と長宗我部の一手を向かい合わせて斬り合わせる（本物の兵・上限の内）
    if (SH.flip) shGhostTick(rt, dt, F.step ? this.ghostPin(rt) : null, { x: START.x - 6, z: START.z + 4 }, 6);   // K661 c15：元の本人の代わり（任務の印を追う）で段を進める
    // 12/19 クラウド八尾の持ち主（天王寺の関所 点43・段1 の野で本人の百m 内の敵0 が五十秒＝少41%）：立てる所の印が広げる前（K834）の (44,58) のままで、
    //   生きた兵が上限（携帯250・パソコン540）に貼り付いていたので、この斬り合いは一度も立っていなかった。→ 印を広げた座標に直し、本人が百二十m 内に寄った時に、
    //   遠い（百五十m 外）待ちの組の名の無い徒の兵を空きの分だけ外してから立てる（?k1219cl=0 で前）
    const clR = YW_CL_OFF ? Math.hypot(shMe(rt).pos.x - 44, shMe(rt).pos.z - 58) < 70 : Math.hypot(shMe(rt).pos.x - (44 + YW_MV) * WD, shMe(rt).pos.z - YW_PZ * WD) < 120;
    // 12/19 07時 クラウド八尾の持ち主（関所の足跡 _k14_gp2：段1 百二十秒 斬り合う0〜1・この斬り合いは 04:20 の直しの後も一度も立っていなかった）：
    //   パソコンは開戦から生きた兵が 553（上限 540）で、外せる遠い敵は長宗我部の後備え 四組（百七十六人・布陣図の備で keep）だけ＝空きが作れず、
    //   しかも一度しくじると F.ywClash＝[] のまま二度と試さなかった → しくじったら二秒後にまた試す。パソコンは他の後詰と同じく上限の上四十までは立てる
    //   （携帯は上限 250 の内のまま）。?k1219cl2=0 で前
    // 12/19 09時 クラウド八尾の持ち主（関所の足跡：段1 で立てると spawn_hide.js〔12/14 援軍は端から歩く〕が二組を両軍の端へ移し、
    //   藤堂の新手は東の端・一手は西の端から歩いて、本人が着くまで一度も槍を合わせなかった＝段1 斬 3〜4・天王寺 27）：
    //   開戦の前（段0・二十秒の内＝湧きの隠しの前）に持ち場へ向かい合わせて置き（構えて待つ・寄られなければ打たない）、段1 で本人が百二十m 内に寄った時に打ち掛からせる。?k1219ea=0 で前
    const clEarly = !YW_EA_OFF && !YW_CL_OFF && F.step === 0 && (rt.t || 0) > 1 && (rt.t || 0) < 24;
    if (F._ywEarly && F.ywClash && F.step === 1 && clR) {
      F._ywEarly = false;
      for (const g of F.ywClash) if (g && g.count) { g.order = 'attack'; g.aggro = 14; g.seekRange = 24; g.stay = false; }
    }
    if (!F.ywClash && (F.step === 1 || clEarly) && rt.player?.u && (clR || clEarly) && (YW_CL2_OFF || (F._ywClT = (F._ywClT || 0) - dt) <= 0)) {
      F.ywClash = [];
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
      const clN = YW_CL_OFF ? 20 : 26;   // 12/19：野の斬り合いを藤堂十二・長宗我部十四に（前 十・十。敵が十五に届かず少の秒のまま）
      // 12/19 12時半 クラウド八尾の持ち主（天王寺の関所 T=480：段1 敵100m 内 23・少40%＝一手十四人では十五の線をまたぐ）：パソコンだけ長宗我部の一手を十八人に（空きは若江の奥で待つ敵を外す・携帯は今のまま）。?k1219c4=0 で前
      const clN2 = YW_CL_OFF || isTouchYW || YW_C4_OFF ? clN : 30;
      const clCap = (rt.def.realCap ?? 250) + (YW_CL2_OFF || isTouchYW ? 0 : clEarly ? 50 : 40);   // 開戦の前のパソコンは生きた兵 561（後詰の外せる敵が無い）で四十の上では入らなかった → 開戦前の一対だけ五十の上まで
      if (!YW_CL_OFF) live -= k14FreeFar(rt, F, live + clN2 - clCap);
      if (live + clN2 > clCap && !YW_CL2_OFF) { F.ywClash = null; F._ywClT = 2; }
      else if (live + clN2 <= clCap) {
        const a = allyGroup(rt, { ...YW_TODO_O, name: '藤堂の新手', anchor: { x: (52 - YW_PG + YW_MV) * WD, z: YW_PZ * WD }, width: 8, aggro: 14, seekRange: 24, order: 'attack', dmgMult: 0.15, defMult: YW_PT_OFF ? 1.5 : 2.5, ...(YW_PT_OFF ? {} : { fullStrength: true }), ...(YQ ? { queue: true } : {}) },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: clN === 20 ? 9 : 11, o: { flagScale: 1 } }], TODO));
        const e = enemyGroup(rt, { ...YW_CHO_O, name: '長宗我部の一手', anchor: { x: (36 + YW_PG + YW_MV) * WD, z: YW_PZ * WD }, width: 8, aggro: 14, seekRange: 24, order: 'attack', dmgMult: 0.15, dmgMultPlayer: 0.85, defMult: 1.5, ...(YQ ? { queue: 'rest', onFull: (gg) => { gg._ywFull = true; } } : {}) },   // 互いの傷は浅く、本人が通るまで押し合いを続ける
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: clN === 20 ? 9 : clN2 - 13, o: { flagScale: 1 } }], CHOSO));
        a.fire = true; e.fire = true; F.ywClash = [a, e]; if (!YW_WS_OFF) e.k781solo = true;
        if (clEarly) { F._ywEarly = true; for (const g of F.ywClash) { g.order = 'hold'; g.aggro = 4; g.seekRange = 6; g.defMult = 10; g._ywDef = true; } }   // 本人が着くまで討ち合い尽きないよう、受けを厚く（本人が四十m 内で元の 1.5 へ）
      }
    }
    // 11/19 03時 クラウド持ち主（act bot・描かずの足跡）：長宗我部の一手（崩れず・受け1.5）が本人の通り道に立ち、本人は三十秒余り打ち合って一人しか討てず、
    //   伏せ槍が立つのが百七十秒・段1が二百十秒余りに延びた（前は百四十〜百六十秒）。本人が十二歩内に五秒いるか一人を討てば、一手は崩れて西へ退く（03:30 六歩・十二秒・二人では段1 百八十〜二百十秒のまま）
    //   （野の斬り合いの絵は本人が寄るまでの間に見せる。本人の足は止めない）。
    const ce = F.ywClash?.[1];
    if (ce && !ce._ywBroke && rt.player?.u && (!YQ || ce._ywFull || F.step > 1)) {   // 組み終わる前（兵0）に崩れと見なさない
      // 12/12 08時 クラウド八尾の持ち主（重さ）：毎コマ一手の兵を filter して並びを作り捨てていた → 数えと近さを一つの輪で（崩れの決まりは同じ）
      const P = shMe(rt); let nA = 0, nearA = false;
      for (const u of ce.units) if (u.alive) { nA++; if (!nearA && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12) nearA = true; }
      if (nearA) ce._ywT = (ce._ywT || 0) + dt;
      // 12/19 09時：波に待たされなくなって藤堂の新手と本当に斬り合うと、藤堂が一人討っただけで（本人が八十m 先でも）崩れて退いた → 一人減りで崩れるのは本人が三十m 内の時だけ（?k1219ws=0 で前）
      if (ce._ywDef) { let nr = false; for (const u of ce.units) if (u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40) { nr = true; break; } if (nr) for (const g of F.ywClash) if (g && g._ywDef) { g._ywDef = false; g.defMult = 1.5; } }
      let nearB = YW_WS_OFF; if (!nearB) for (const u of ce.units) if (u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30) { nearB = true; break; }
      if (nearB && ce._ywN0 == null) ce._ywN0 = YW_EA_OFF ? ce.units.length : nA;   // 12/19 09時：本人が寄る前に藤堂と討ち合って減った分は数えない（寄ってから一人減れば崩れる）
      // 12/19 12時 クラウド八尾の持ち主（act bot の★「斬り合う相手が少なくて退屈」・段1 の本人の討ち 0〜1）：一手は本人が寄って五秒か一人減りで崩れ、本人は一太刀で通り過ぎていた
      //   → 本人が三人討つか、十二歩内に十五秒いるか、四人減るまで崩さず、本人の十五m 内の三人までを本人へ向ける（ywPkTurn）。?k1219pk=0 で前
      if (nearB && ce._ywK0 == null) ce._ywK0 = rt.stats?.kills || 0;
      if (!YW_PK_OFF && nA) ywPkTurn(rt, ce, P, dt);
      const pkOut = YW_PK_OFF ? ((ce._ywT || 0) > 5 || (nearB && nA <= (ce._ywN0 ?? ce.units.length) - 1))
        : ((ce._ywT || 0) > 15 || (ce._ywK0 != null && (rt.stats?.kills || 0) - ce._ywK0 >= 3) || (nearB && nA <= (ce._ywN0 ?? ce.units.length) - 4));
      if (!nA || pkOut || F.step > 1) {
        ce._ywBroke = true; ce.noRout = false; ce.defMult = 1; ce.order = 'flee'; ce.routed = true;
        for (const u of ce.units) if (u.alive) { u.target = null; u.aiT = 0; }
        if (!YW_RB_OFF) ywRoutNow(rt, ce);
      }
    }
    // 12/12 11時 クラウド八尾の持ち主（天王寺の関所 段2＝本人の百m 内の斬り合い2・敵が少ない時間32%：八尾から若江の内藤へ駆ける百余m の道のりに斬り合いが無い）：
    //   段1の野の一手と同じく、道の中ほど（本人が六十m 内に寄った時）に井伊の物見と木村の物見（十人ずつ・互いの傷は浅い）を向かい合わせて立てる。
    //   本人が十二歩内に五秒いれば木村の物見は崩れて退く（本人の足は止めない）。上限は百三十m 外の見えない八尾の後ろの味方を外して空ける。?k1212c2=0 で前
    if (!YW_C2_OFF && !SH.flip && !F.ywClash2 && F.step === 2 && rt.player?.u && rt.army && (F._ywC2T = (F._ywC2T || 0) - dt) <= 0) {
      F._ywC2T = 1;
      const P = shMe(rt), M0 = { x: (FLANK.x + NAITO_GO.x) / 2, z: (FLANK.z + NAITO_GO.z) / 2 };
      // 置き場：本人から内藤の方へ三十五m 先の両脇三m（槍を合わせた形で立てる）（歩けなければ次の見直しに）。内藤の五十m 内まで来たら立てない
      const gx = NAITO_GO.x - P.pos.x, gz = NAITO_GO.z - P.pos.z, gl = Math.hypot(gx, gz) || 1;
      // 12/19 08時 クラウド八尾の持ち主（関所の足跡 _k14_gp3：段2 の 136〜166秒＝八尾を発って最初の四十五秒は本人の百m 内の敵 8〜27・斬0〜4・少35〜89%）：
      //   中ほどの六十m 内に入るまで立てず、立てても三十五m 先で本人がすぐ通り過ぎた → 百十m 内から、五十m 先に立てる（本人が歩いて寄る間も見える）。
      //   一組目が崩れたら、内藤の八十m 手前まではもう一組（二組まで）。パソコンは他の後詰と同じく上限の上四十まで（携帯は 250 の内のまま）。?k1219c3=0 で前
      //   木村の物見は K712 で百二十m 先から歩いて来るので、井伊の物見は七十m まで探して迎え撃つ（本人が通る前に槍を合わせる）。パソコンは井伊の物見を減らさない（十二人）
      const ah = YW_C3_OFF ? 35 : 50;
      const M = { x: P.pos.x + gx / gl * ah, z: P.pos.z + gz / gl * ah }, sx = -gz / gl * 3, sz = gx / gl * 3;
      const A = { x: M.x + sx, z: M.z + sz }, E = { x: M.x - sx, z: M.z - sz };
      const okW = (q) => rt.world?.walkable?.(q.x, q.z) !== false;
      // 12/27 20時 クラウド八尾の持ち主（足跡 _k14_c2grp：本人が八尾の北（24,135）に四十余秒留まった回は道の中ほどから百二十八m で、物見が一組も立たなかった）：
      //   中ほどの一点でなく、八尾の横の備から内藤の行き先までの道筋から百十m 内で立てる（数・強さ・出所は同じ・?k1227c2l=0 で前）
      const segD = (() => { const vx = NAITO_GO.x - FLANK.x, vz = NAITO_GO.z - FLANK.z, l2 = vx * vx + vz * vz || 1, k = Math.max(0, Math.min(1, ((P.pos.x - FLANK.x) * vx + (P.pos.z - FLANK.z) * vz) / l2)); return Math.hypot(P.pos.x - FLANK.x - vx * k, P.pos.z - FLANK.z - vz * k); })();
      if ((YW_C2L_OFF || YW_C3_OFF ? Math.hypot(P.pos.x - M0.x, P.pos.z - M0.z) : segD) < (YW_C3_OFF ? 60 : 110) && gl > (YW_C3_OFF ? 50 : 80) && okW(A) && okW(E)) {
        const cam = rt.camera?.position;
        const far = (q) => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > 130 && (!cam || Math.hypot(q.x - cam.x, q.z - cam.z) > 130);
        let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
        // 12/19 クラウド八尾の持ち主（関所 段2 少41%：木村の物見十人では本人の百m 内の敵が十五に届かない）：井伊十二・木村十四に。味方で空かない分は若江の奥で待つ敵の兵を外す（?k1219cl=0 で前）
        const c2N = YW_CL_OFF ? 20 : 26;
        // 12/24 07時 クラウド八尾の持ち主（足跡 _k14_s1end 168〜250秒：木村の物見は十四人のはずが二人・五人しか立たず、本人の三十m 内の敵 0〜2・斬り合い 0 のまま若江へ着いた。
        //   空ける数を def.realCap（250）で数えていたが、携帯の本当の上限は記憶の予算で百五十ほど＝外す数が足りず敵の組が上限で削られた）：本当の上限（realCapOf）で数える（数・強さは同じ・?k1224c2cap=0 で前）
        let need = live + c2N - (YW_C2CAP_OFF ? (rt.def.realCap ?? 250) : realCapOfYW(rt.def)) - (YW_C3_OFF || isTouchYW ? 0 : 40);
        const wakae = [F.sakiG, F.iharaG, F.andoG, ...(F._ywIiG || [])];
        if (need > 0) for (const g of [F.todoGun, F.kuwanaG, F.takanoriG, ...rt.army.groups.filter((q) => q.team === P.team && q !== F.mine && q !== F.kibaG && !q.isPlayerSquad && !wakae.includes(q))]) {
          if (!g || need <= 0) continue;
          for (const u of [...g.units]) { if (need <= 0) break; if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || !far(u.pos)) continue; if (ywSeen(rt, u)) continue; try { rt.army.despawn(u); need--; } catch (e) { /* そのまま */ } }
        }
        if (need > 0 && !YW_CL_OFF) need -= k14FreeFar(rt, F, need);
        // 12/27 20時 クラウド八尾の持ち主（足跡 _k14_c2fill act --mobile：段2 の 233〜294秒、生きた兵 150（携帯の枠）の多くは八尾に残って本人の十五〜百m で戦う藤堂の後詰・新手・鉄砲衆で、
        //   百三十m 外の味方は無く need 26 のまま六十秒、木村の物見が一組も立たなかった）：まだ足りない時は、本人とカメラの六十m 外で画面に映っていない八尾の味方（名の無い徒）を遠い順に外す
        //   （映っている兵・本人の組・手勢・騎馬・若江の備は外さない・数・強さは同じ・?k1227c2n=0 で前）
        if (need > 0 && !YW_C2N_OFF) {
          const cam2 = rt.camera?.position, d60 = (q) => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > 60 && (!cam2 || Math.hypot(q.x - cam2.x, q.z - cam2.z) > 60);
          const pool = [];
          for (const g of [F.todoGun, F.kuwanaG, F.takanoriG, ...rt.army.groups.filter((q) => q.team === P.team && q !== F.mine && q !== F.kibaG && !q.isPlayerSquad && !wakae.includes(q))]) {
            if (!g?.units) continue;
            for (const u of g.units) if (u.alive && !u.gone && !u.name && !u.isPlayer && !u.isSub && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho' && u.team === P.team && d60(u.pos) && !ywSeen(rt, u)) pool.push(u);
          }
          pool.sort((a, b) => Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) - Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z));
          for (const u of pool) { if (need <= 0) break; try { rt.army.despawn(u); need--; } catch (e) { /* そのまま */ } }
        }
        // 12/24 13時 クラウド八尾の持ち主（足跡 _k14_s1end 182〜262秒：一組目が六十m 内に来て二組目を待ったが、空ける枠が 12〜24 足りず八十秒立たず、
        //   本人は斬り合い 0・三十m 内の敵 0 のまま若江へ着いた）：二組目は枠が足りない分だけ減らして立てる（井伊の物見を先に四人まで・木村の物見は八人まで・?k1224c2s=0 で前）
        let cutA = 0, cutE = 0;
        // 12/26 05時 クラウド八尾の持ち主（足跡 _k14_s2walk act --mobile：段2 の 186〜243秒＝八尾を発って五十七秒、本人の六十m 内の敵 0。
        //   枠の足りない分 need は 14〜27 のまま一組目の物見が一度も立たなかった＝減らして立てるのが二組目だけだった）：一組目も足りない分が十八までなら減らして立てる。
        //   減らすのは井伊の物見を先に十まで（本人の斬る相手の木村の物見を残す・数の上限 250 の内・強さは同じ）。?k1226c2f=0 で前
        if (need > 0 && !YW_C2S_OFF && c2N === 26 && !YW_C2F_OFF && need <= 18) { cutA = Math.min(10, need); cutE = need - cutA; need = 0; }
        if (need > 0 && !YW_C2S_OFF && c2N === 26 && YW_C2F_OFF && (F._ywC2n || 0) >= 1 && need <= 14) { cutA = Math.min(8, need); cutE = need - cutA; need = 0; }
        if (need <= 0) {
          const a = allyGroup(rt, { faction: 'tokugawa', name: '井伊の物見', anchor: A, facing: Math.atan2(E.x - A.x, E.z - A.z), width: 8, aggro: 14, seekRange: YW_C3_OFF ? 24 : 70, ...(YW_C3_OFF || isTouchYW ? {} : { fullStrength: true }), order: 'attack', noRout: true, formation: 'yari', dmgMult: 0.15, defMult: 1.5, ...(YQ ? { queue: true } : {}) },
            dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: (c2N === 20 ? 9 : 11) - cutA, o: { flagScale: 1 } }], II));
          const e = enemyGroup(rt, { ...YW_CHO_O, name: '木村の物見', anchor: E, facing: Math.atan2(A.x - E.x, A.z - E.z), width: 8, aggro: 14, seekRange: 24, order: 'attack', dmgMult: 0.15, dmgMultPlayer: 0.85, defMult: 1.5, ...(YQ ? { queue: true } : {}) },
            dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: (c2N === 20 ? 9 : 13) - cutE, o: { flagScale: 1 } }], KIMURA));
          a.fire = true; e.fire = true; F.ywClash2 = [a, e]; if (!YW_WS_OFF) e.k781solo = true; F._ywC2n = (F._ywC2n || 0) + 1;
        } else F._ywC2Need = need;
      }
    }
    // 12/20 01時 クラウド八尾の持ち主（足跡 _k14_s23probe 段2：二組目の木村の物見は一組目が崩れてから陣を出て歩くので、188秒に出て本人と槍を合わせたのは
    //   224秒＝本人は三十六秒、斬り合い 0〜5 の野を歩いた）：一組目が本人の六十m 内へ来た時に二組目を出し、一組目と斬り合う間に陣から歩かせる（数・強さは同じ・?k1220c2p=0 で前）
    if (!YW_C2P_OFF && F.ywClash2 && !F._ywC2Pre && F.step === 2 && (F._ywC2n || 0) < 2 && !F.ywClash2[1]._ywBroke && rt.player?.u && F.ywClash2[1].units.some((u) => u.alive && Math.hypot(u.pos.x - shMe(rt).pos.x, u.pos.z - shMe(rt).pos.z) < 60)) {
      F._ywC2Pre = true; (F._ywC2Old ||= []).push(F.ywClash2); F.ywClash2 = null; F._ywC2T = 0;
    }
    for (const pr of [F.ywClash2, ...(F._ywC2Old || [])]) {
      if (!pr) continue;
      const [ca2, ce2] = pr;
      // 12/19 08時半 同じ足跡：木村の物見は百二十m 先から歩いて来るので、井伊の物見（その場で待つ）と槍を合わせる前に本人が通り過ぎていた（段2 斬0）。
      //   一秒ごとに、井伊の物見を木村の物見の先頭へ向けて歩かせ、十八m に入ったら打ち掛かる（?k1219c3=0 で前）
      if (!YW_C3_OFF && YW_C2M_OFF && ca2 && ce2 && !ce2._ywBroke && (ca2._ywC2G = (ca2._ywC2G || 0) - dt) <= 0) {
        ca2._ywC2G = 1;
        let e0 = null; for (const u of ce2.units) if (u.alive && !u.gone) { e0 = u; break; }
        let a0 = null; for (const u of ca2.units) if (u.alive && !u.gone) { a0 = u; break; }
        if (e0 && a0) {
          if (Math.hypot(e0.pos.x - a0.pos.x, e0.pos.z - a0.pos.z) > 18) { ca2.order = 'move'; ca2.dest = { x: e0.pos.x, z: e0.pos.z }; ca2.noRun = false; }
          else if (ca2.order !== 'attack') { ca2.order = 'attack'; ca2.dest = null; }
        }
      }
      // 12/24 05時半 クラウド八尾の持ち主（足跡 _k14_s1end 130〜230秒：物見は二組とも立った〔158・188秒〕のに、本人の三十m 内の敵 0・斬り合い 0 のまま
      //   井伊の物見とだけ打ち合って崩れた＝本人は印〔内藤〕へ歩き、五十m 先の斬り合いの脇を通らなかった）：井伊の物見の迎え撃ち（12/19 08時半）はやめ、一秒ごとに、木村の物見を本人へ向けて歩かせ、十六m に入ったら打ち掛かる（数・強さは同じ・?k1224c2m=0 で前）
      if (!YW_C2M_OFF && ce2 && !ce2._ywBroke && rt.player?.u && (ce2._ywC2M = (ce2._ywC2M || 0) - dt) <= 0) {
        ce2._ywC2M = 1;
        const P = shMe(rt); let e0 = null; for (const u of ce2.units) if (u.alive && !u.gone) { e0 = u; break; }
        const k = e0 ? Math.hypot(e0.pos.x - P.pos.x, e0.pos.z - P.pos.z) : 0;
        // 12/27 15時 クラウド八尾の持ち主（足跡 _k14_c2grp act --mobile：木村の物見は隠れた出所から本人の百四十五〜百五十八m に出るので九十m 内の寄せが掛からず、
        //   古い置き場へ歩いて一組目は本人の七十八m より近づかず、段2 の 198〜264秒は本人の六十m 内の敵 0〜2）：出た時から本人へ歩かせる（二百二十m 内・数・強さ・出所は同じ・?k1227c2w=0 で前）
        if (e0 && k > 16 && k < (YW_C2W_OFF ? 90 : 220)) { ce2.order = 'move'; ce2.dest = { x: P.pos.x, z: P.pos.z }; ce2.noRun = false; }
        else if (e0 && k <= 16 && ce2.order !== 'attack') { ce2.order = 'attack'; ce2.dest = null; }
      }
      if (ce2 && !ce2._ywBroke && rt.player?.u) {
        const P = shMe(rt); let nA = 0, nearA = false, full = 0;
        for (const u of ce2.units) if (u.alive) { nA++; if (!nearA && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12) nearA = true; }
        full = ce2._ywMax = Math.max(ce2._ywMax || 0, nA);
        if (nearA) ce2._ywT = (ce2._ywT || 0) + dt;
        let near2 = false; for (const u of ce2.units) if (u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30) { near2 = true; break; }
        if (near2 && ce2._ywK0 == null) ce2._ywK0 = rt.stats?.kills || 0;
        if (!YW_PK_OFF && nA) ywPkTurn(rt, ce2, P, dt);   // 12/19 12時：段1 の一手と同じ（本人が三人討つか十五秒で崩れ）
        const pk2 = YW_PK_OFF ? (ce2._ywT || 0) > 5 : ((ce2._ywT || 0) > 15 || (ce2._ywK0 != null && (rt.stats?.kills || 0) - ce2._ywK0 >= 3));
        if ((full >= 8 && !nA) || pk2 || F.step > 2) {   // 味方の物見が一人討っただけでは崩さない（立てて四秒で崩れ、本人が着く前に斬り合いが消えた）
          ce2._ywBroke = true; ce2.noRout = false; ce2.defMult = 1; ce2.order = 'flee'; ce2.routed = true;
          for (const u of ce2.units) if (u.alive) { u.target = null; u.aiT = 0; }
          if (!YW_RB_OFF) ywRoutNow(rt, ce2);
          if (!YW_C3_OFF && F.step === 2 && (F._ywC2n || 0) < 2 && pr === F.ywClash2) { F.ywClash2 = null; F._ywC2T = 4; }   // 二組目（12/19 08時）
        }
      }
    }
    // 11/19 06時 クラウド持ち主（act bot・描かずの足跡）：横の備の一人が味方を追って東西の道の南（若江の方）へ流れ、印がその一人を指して
    //   本人は若江の物見・内藤の隊の前へ連れ出され、段1が三百三十秒に延びた（本人の討ち取り0〜1の回の訳）。道の南へ出た横の備は本隊の方へ逃げ戻る。
    if (F.step === 1 && F.stepG && rt.army) for (const u of F.stepG.units) {
      if (!u.alive || u.fleeing || u.pos.z >= 22 * WD) continue;
      const dx = CHO_A.x - u.pos.x, dz = CHO_A.z - u.pos.z, l = Math.hypot(dx, dz) || 1;
      u.moraleFleeDir = { x: dx / l, z: dz / l }; u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
    }
    // 11/19 クラウド kaito2（K281：90秒・200秒に本人の30〜60m の敵の本物が7・14＝敵の組が本人の近く（十〜三十m）か遠く（百m 余り）に分かれ、中ほどが空）：
    //   段1は長宗我部の後詰、段4は木村の後備（各二十）を、本人から目当ての大将の方へ四十五m の所に控えさせる（持ち場に立つ塊。上限の内だけ）
    //   段1は本人が長宗我部の先手の四十m 内に寄った時、先手の後ろ二十五m（本人から見て先手の向こう）に。段4は木村の本隊の向こうへ
    const ctr = (g) => { const v = g?.units?.filter((u) => u.alive && !u.gone); if (!v?.length) return null; return { x: v.reduce((k, u) => k + u.pos.x, 0) / v.length, z: v.reduce((k, u) => k + u.pos.z, 0) / v.length }; };
    // 12/12 クラウド八尾の持ち主（重さ）：段1・段3の間、毎コマ組の兵を filter して真ん中を出していた → 0.25秒ごと（寄った見分けは同じ・?k1212yr=0 で前）
    const resTick = (F._ywResT = (F._ywResT || 0) - dt) <= 0 || YR_OFF;
    if (resTick) F._ywResT = 0.25;
    if (resTick) for (const [key, st, grp, nm, look] of [['ywRes1', 1, F.choA, '長宗我部の後詰', CHOSO], ['ywRes3', 3, F.yamaG, '山口の後備', KIMURA]]) {   // 段4の木村の後備は段4を185〜371秒に延ばした回があり外した（11/19 kaito2）
      if (F[key] || F.step !== st || !rt.player?.u) continue;
      const c = ctr(grp); if (!c) continue;
      const P = shMe(rt).pos, dx = c.x - P.x, dz = c.z - P.z, L = Math.hypot(dx, dz) || 1;
      if (L > 40) continue;
      F[key] = true;
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
      if (live + 20 > (rt.def.realCap ?? 250) + (isTouchYW ? 0 : 20)) continue;   // 11/30 stall_kick 係 Mac（K659）：携帯は上限の上へ湧かせない
      const at = { x: c.x + dx / L * 25, z: c.z + dz / L * 25 };
      if (rt.world?.walkable?.(at.x, at.z) === false) continue;
      F[key + 'G'] = enemyGroup(rt, { faction: 'toyotomi', name: nm, anchor: at, facing: Math.atan2(-dx, -dz), width: 10, order: 'hold', aggro: 10, seekRange: 14, noRout: true, formation: 'yari', morale: 90, dmgMult: 0.4, fleeDir: { x: -1, z: 0 }, ...(YQ ? { queue: 'rest' } : {}) },
        dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 16, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], look));
    }
    // 12/05 10:05 UTC クラウド八尾の持ち主（せっかち --mobile 489秒・描かずの足跡 4秒ごと）：段2に入っても段1の長宗我部の後詰（noRout・持ち場に立つ）が八尾の南に残り、
    //   若江へ向かう本人が百八十〜二百十秒に八尾 (31,56) まで引き戻されて三十余秒打ち合った（段2 113秒・内藤の討ち0）。段が過ぎた後詰は keepReserve と同じく崩れて退く（数・強さは同じ）
    for (const [key, st] of [['ywRes1G', 1], ['ywRes3G', 3]]) {
      const q = F[key];
      if (!q || q._ywGone || !(F.step > st) || !q.count) continue;
      q._ywGone = true; q.noRout = false; q.focus = null; q.onArrive = null; q.order = 'flee'; q.routed = true;
      if (!YW_RB_OFF) ywRoutNow(rt, q);
    }
    try { jin14.tick(rt, dt); } catch (e) { if (!rt.flags._jinErr) { rt.flags._jinErr = 1; console.warn("八尾若江の陣立て", e); } }
    if (F.ending || !F.begun) return;
    KIT.backTick(rt);
    const P = shMe(rt);   // K661：c15 では元の本人の代わり
    // 見えない壁
    if ((F.wallT = (F.wallT || 0) - dt) <= 0) {
      F.wallT = 0.25;
      const cl = (v, lo, hi) => (v > hi ? Math.max(hi, v - 4) : v < lo ? Math.min(lo, v + 4) : v);   // 12/12 08時：兵ごとに作り直さず輪の外で一度
      for (const u of rt.army.units) {
        if (!u.alive || u.gone) continue;
        // 11/28 クラウド八尾の持ち主（act bot 789秒の★★「兵が一息で飛んだ」15回：続きの段で退く長宗我部の八尾の南の備が壁の外 (267,-181) まで出て、
        //   壁で一度に (248,-181) へ戻された＝19m の飛び）→壁の外の者は一度に四歩までずつ内へ戻す（0.25秒ごと＝走る速さの内）
        u.pos.x = cl(u.pos.x, -325, 248);   // K458：西は広げた大坂の奥まで
        u.pos.z = cl(u.pos.z, -248, 248);
      }
      // 11/28 06時 クラウド八尾の持ち主（act bot --mobile 794秒 ★★「隊が一点に重なって止まる」：長宗我部の八尾の南の備 一（9人）が
      //   続きの段で徳川の後ろの東の隅 (249,-213) まで流れ、壁に重なって止まった）→ 大坂方の組が徳川の備（x 190 まで）より東へ出て
      //   本人から百二十歩より遠ければ、西（大坂の方）へ逃げ散らせる（壁の隅に溜めない・見えない所）
      const pp = P?.pos;
      if (pp) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || !g.center || g._ywWest || F.dp?.cur?.groups?.includes?.(g)) continue;
        const c = g.center();
        if (!c || c.x < 215 * WD || Math.hypot(c.x - pp.x, c.z - pp.z) < 120) continue;
        g._ywWest = true; g.noRout = false; g.noEngage = true; g.focus = null; g.dest = null; g.onArrive = null; g.keepMoveOrder = false; g._fjMoving = false;
        g.fleeDir = { x: -1, z: 0 }; g.order = 'flee'; g.routed = true; g.morale = 0;
        for (const u of g.units) if (u.alive) u.moraleFleeDir = null;
      }
    }
    // 11/19 03:30 クラウド持ち主（描かずの足跡 10秒ごと）：畦に伏せて隠れた物見（ambush・fixed）が段1の間に持ち場 (24,-26) から八尾の斬り合いへ
    //   五十歩余り南へ流れ（46秒 z-5→168秒 z27）、段2で戻り道でなく八尾の脇で立っていた。伏せている間は伏せた場所に留める。
    if (F.monoG?.ambush) for (const u of F.monoG.units) {
      if (!u.alive) continue;
      // 11/19 夜50-15（act bot 27秒 battle：物見の弓が (33,0)→(26,-25) へ一息で飛ぶ★・2回とも）：出した直後の位置は隊形が組まれる前の (33,0) で、
      //   そこを伏せ場所に覚えていたため、伏せを解く時に持ち場 (26,-26) へ飛んだ。隊形が組まれた後（二秒後）の位置を伏せ場所に覚える
      if (!u._ywHome) { if ((rt.t || 0) < 2) continue; u._ywHome = { x: u.pos.x, z: u.pos.z }; }
      u.pos.x = u._ywHome.x; u.pos.z = u._ywHome.z; if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
    }
    // 物見は三人を切るか段3に入れば内藤の陣の方（西）へ退く
    if (F.monoG && canMarch(F.monoG) && F.step >= 2 && (aliveN(F.monoG) <= 2 || F.step >= 3)) {
      // 12/05 11:30 UTC クラウド八尾の持ち主（戦略家 bot --mobile 187秒「崩れた部隊が、また戦っている」内藤の物見 flee）：flee にした後も兵が狙いと振りを持ったまま斬り合った。
      //   岩屋城（t07）と同じく、崩れた時に一度だけ狙い・振りを解いて西（内藤の陣の方）へ背を向けさせる
      const q = F.monoG; q.order = 'flee'; q.routed = true;
      if (!q._ywFled) { q._ywFled = true; q.noRout = false; q.fleeSet = true; q.fleeDir = { x: -1, z: 0 }; q.morale = 0; q.focus = null; q.path = null; q.dest = null;
        for (const u of q.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.routIn = 0; }
        rt.army.routStep?.(q, 0); }
    }
    // 手勢は主人公の近くで戦う（離れたら寄る）。④で南へ駆ける間は、先手と安藤の手も主人公の脇を同じ向きへ駆ける（一5・九4）
    if ((F.menT = (F.menT || 0) - dt) <= 0) {
      F.menT = 0.5;
      // 護衛の追従でも、退く下知と敗走を攻撃へ戻さない。
      const c = live(F.mine) && !F.mine.routed && F.mine.order !== 'retreat' && F.mine.order !== 'flee' && F.mine.center();
      if (c) {
        // 行き先は主人公から 10m 外れた時だけ出し直す（出し直すたびに隊は合図を待つので、毎回替えると動かない）
        // 11/18 クラウド（見回り cloud-11 の150秒の写真）：②へ向かう間、手勢が本人の後ろに付き、画面には本人一人だけが野を歩いていた。
        // 持ち場から四十歩より遠い行き来の間は、行き先の向きの七歩前・五歩右へ寄せ、背中から撮る画面に味方の槍が入るようにする。
        const AT0 = F.step >= 1 && F.step <= 3 ? (F.step === 1 && yaoLeft(F.stepG) === 0 ? FUSE : STEP_AT[F.step]) : null;
        const far = AT0 && dist(P.pos, AT0) > 40;
        let want = { x: P.pos.x + 2, z: P.pos.z + 3 };
        if (far) {
          const ux0 = AT0.x - P.pos.x, uz0 = AT0.z - P.pos.z, d0 = Math.hypot(ux0, uz0) || 1, ux = ux0 / d0, uz = uz0 / d0;
          want = { x: P.pos.x + ux * 14 - uz * 5, z: P.pos.z + uz * 14 + ux * 5 };   // 縦隊は要の後ろへ伸びるので、要は十四歩前に置く
        }
        const gap = dist(c, want);
        // 十二歩の境目で移動と攻撃を往復すると、そのたびに合図待ちになる。
        // 追従を始めた隊は八歩まで寄せ、以前の敵を追う下知も外す。
        if (gap > 12 || F.mine.order === 'move' && gap > 8) {
          if (F.mine.order !== 'move' || !F.mine.dest || dist(F.mine.dest, want) > 10) {
            F.mine.order = 'move'; F.mine.dest = want;
          }
          F.mine.focus = null; F.mine.speed = far ? (P.mounted ? 7 : 5.4) : 4.6;
          // 11/18 クラウド（八尾若江の持ち主・150〜175秒の位置の測り）：槍の横隊は兵の足を隊の歩み＋0.7に縛るので、
          //   要は本人に付いても兵は四十歩後ろを歩いたまま追いつかず、画面は本人一人だった。遠い行き来の間は縦隊に組み、兵が自分の足で駆ける。
          F.mine.march = far ? true : undefined;
        } else { F.mine.order = 'attack'; F.mine.seekRange = 18; F.mine.march = undefined; }
        // 11/18 18時 クラウド持ち主（290秒の写真で②へ向かう本人の周りに手勢が一人もいない・描かずの足跡）：
        //   段2・段3の持ち場へ向かう間、手勢の弓・鉄砲が八尾の逃げる敵を狙ったまま追い、本人と逆へ五十〜七十歩離れていた。
        //   鉄砲は三十〜五十歩先の残りの敵へ足を止めて撃っていた。行き来の間は逃げる敵と二十歩より遠い敵を狙わない（寄ってくる敵とは斬り合う）。
        if (far && F.step >= 2 && !F.stepNear) for (const u of F.mine.units) if (u.alive && u.target && (u.target.fleeing || dist(u.pos, u.target.pos) > 20) && !u.bind && !u.atk) { u.target = null; u.aiT = 0; }
        // 11/18 19時 クラウド持ち主（描かずの足跡 5秒ごと・187〜205秒）：②へ向かう間、無傷でも疲れ（1.0）の足軽は二・一 m/s で本人の十九歩後ろ、
        //   脚の手傷の侍・足軽は一・五〜二 m/s で三十五歩後ろに残った。遠い行き来の間、本人の十四歩より後ろの者は組の追いつきと同じく疲れで鈍らせない
        //   （army_think の catchUp。脚の手傷の鈍りはそのまま＝手負いは本当に遅れる）。
        F.mine.catchUp = !!(far && F.step >= 2 && !F.stepNear);
        for (const u of F.mine.units) if (u.alive) u._sqCatch = F.mine.catchUp && dist(u.pos, P.pos) > 14;
      }
      // 八尾・内藤・山口へ騎馬も同行する。行き先は替えず、先なら控え、遅れれば馬を急がせる。
      const kb = F.kibaG;
      const GO = F.step === 1 ? (yaoLeft(F.stepG) === 0 ? FUSE : FLANK_GO) : F.step === 2 ? NAITO_GO : YAMA;
      // 一度斬り合った騎馬も、主から離れたら同行へ戻す。
      // 横の備の跡で戦い続け、伏せ槍や若江へ主だけを走らせない。
      // 21時：本人を待たずに掛かった騎馬（kbAtT）は、その段の要の四十歩内で斬り合う間は呼び戻さない（呼び戻すと八秒ごとに掛かっては立つ）。
      const AT0 = F.step === 1 && yaoLeft(F.stepG) === 0 ? FUSE : STEP_AT[F.step];
      if (F.step <= 3 && canMarch(kb) && dist(kb.center(), P.pos) > 24 &&
          !(F.kbOwn === F.step && kb.order === 'attack' && AT0 && dist(kb.center(), AT0) < 40) &&
          (kb.order !== 'move' || kb.dest !== GO)) {
        kb.order = 'move'; kb.dest = GO; kb.focus = null;
      }
      if (F.step <= 3 && canMarch(kb) && kb.order === 'move') {
        const dx = GO.x - P.pos.x, dz = GO.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
        const ahead0 = ((kb.anchor.x - P.pos.x) * dx + (kb.anchor.z - P.pos.z) * dz) / d;
        // 11/18 18時 クラウド持ち主（②へ向かう間の足跡）：要が本人の四歩より前にあると馬を歩ませ、騎馬の兵は要の二十〜四十歩後ろに
        //   残ったまま本人に離された（段2の初めに四十〜五十歩後ろ・追いつくまで二十五秒）。要と騎馬の真ん中の後ろの方で速さを決める。
        const kc = kb.center(), ahead = Math.min(ahead0, ((kc.x - P.pos.x) * dx + (kc.z - P.pos.z) * dz) / d);
        // 共通の駆け足補正（騎馬は最低6.5）で、待つ速さや徒歩の主への足並みを上書きさせない。
        kb.noRun = true;
        // 11/17 クラウド kaito2（K365 874×402）：30秒の写真で主人公が一騎で野を駆け、騎馬が後ろに置いて行かれていた。馬上の主には同じ速さで並ぶ
        // 11/18：後ろに付くと背中から撮る画面に映らない。主の四〜十四歩前を駆けさせる。
        kb.speed = ahead > 14 ? 1.5 : ahead < 4 ? 9 : P.mounted ? 7.2 : 4.4;
      }
      // 着いた隊から横の備へかかる（徒の隊は着くまで駆け続ける）
      if (F.step <= 3) {
        const AT = F.step === 1 && yaoLeft(F.stepG) === 0 ? FUSE : STEP_AT[F.step];
        // 持ち場の反対側どうしでは八十歩近く離れる。主人公の脇へ揃うまで同行を切らない。
        // 11/18 21時 クラウド持ち主（act bot 76秒「井伊の騎馬 ord=move mv=false @-13,54 敵が遠く歩けず」）：騎馬が持ち場に着いても本人が十八歩より離れていると
        //   同行の待ちのまま横の備の前で二十秒立っていた。持ち場の四十歩内に八秒いたら、本人が離れていても掛かる。
        const kNear = canMarch(kb) && kb.order === 'move' && dist(kb.center(), AT) < 40;
        F.kbAtT = kNear ? (F.kbAtT ?? rt.t) : null;
        if (kNear && ((dist(P.pos, AT) < 40 && dist(kb.center(), P.pos) < 18) || rt.t - F.kbAtT > 8)) { kb.order = 'attack'; kb.noRun = false; kb.seekRange = 40; F.kbAtT = null; F.kbOwn = F.step; }
      }
      // 若江へ移動中に行き先を失った隊は、その段の持ち場へ再び向かう。
      if (F.step === 2 || F.step === 3) for (const g of [F.sakiG, F.iharaG, F.andoG]) {
        if (!canMarch(g) || g.order !== 'move' || g.dest) continue;
        const go = F.step === 2 ? NAITO_GO : YAMA_GO;
        g.dest = g === F.sakiG ? go : { x: go.x + (g === F.andoG ? 8 : 0), z: F.step === 2 ? NAITO.z - 12 : go.z - 20 };
        const step = F.step;
        g.onArrive = (q) => {
          if (F.step !== step || F.ending || !canMarch(q)) return;
          q.order = 'attack'; q.seekRange = 40; q.aggro = 14;
        };
      }
      // 11/18 20時 クラウド持ち主（act bot 3回とも 256〜316秒「安藤重勝の手 ord=attack mv=false 行き先無し」@69,-96）：段2・段3の刻限の押しで攻めの下知を受けても、
      //   寄せ先（focus）が無い攻めの隊は十四 m 内しか敵を探さず、内藤・山口の隊（六十歩先）へ寄らず若江の東の田で棒立ちだった。その段の敵の一番近い者を寄せ先にする。
      //   20:30 同じ形の止まり（井伊の先手 301〜401秒 @37,-112・庵原朝昌の隊 186〜246秒 @37,-79）も同じく寄せ先を与える。
      // 21時：段3の安藤（寄せ先が逃げる者のまま着いて待つ @69,-96）・段4の井伊の先手（寄せ先無し @9,-106）も同じ止まり→段4まで、逃げる寄せ先も三秒ごとに選び直す。
      const reFoc = !(F.reFocT > rt.t - 3); if (reFoc) F.reFocT = rt.t;
      // 21:50：段4は木村の旗本が本人の十四歩外で味方の刃を弾く（守り）。弾く者を寄せ先にすると、着いても斬れず「着いて待つ」と数えられた
      //   →弾かれない者（本人の近く）を先に選び、弾く者は本人に近い順（本人の脇へ寄って二の備になる）。弾く者を追う隊も三秒ごとに選び直す。
      // 11/19 05時 クラウド持ち主（act bot 416・436秒 段4「井伊の騎馬 n=2 行き先無し @-9,-102」「藤堂の新手 n=1 行き先無し @8,-85」）：騎馬と野の新手の残りも同じく寄せ先を与える。
      for (const an of [F.andoG, F.sakiG, F.iharaG, F.kibaG, F.ywClash?.[0]]) if (an && F.step >= 2 && F.step <= 4 && canMarch(an) && an.order === 'attack' && (!an.focus || !standing(an.focus) || reFoc) && live(F.stepG)) {
        const ac = an.center(); let best = null, bd = 1e9;
        for (const u of F.stepG.units) if (standing(u) && !u.fleeing) { const d = u.invuln ? 1e4 + dist(u.pos, P.pos) : dist(u.pos, ac); if (d < bd) { bd = d; best = u; } }
        an.focus = best; // 退く敵しか残っていなければ古い寄せ先を外す。
      }
      // 12/25 02時 クラウド八尾の持ち主（act bot 3本：段1 の間 本人の三十〜六十m 内の敵 1〜4・★少し「斬り合う相手が少なくて退屈」）：
      //   横の備は本人が三十六m 内に入るまで構えて待ち、寄っても三十m しか追わなかった → 六十m 内に入ったら掛かり、四十m まで追う（兵は足さない）。?k1225s1w=0 で前
      const s1w = !(typeof location !== 'undefined' && /[?&]k1225s1w=0\b/.test(location.search)), s1r = s1w ? 60 : 36;
      if (F.step === 1 && F.choSide.order === 'hold' && (dist(P.pos, FLANK) < s1r || [F.mine, F.kibaG].some((g) => live(g) && dist(g.center(), FLANK) < 36))) {
        F.choSide.order = 'attack'; F.choSide.seekRange = s1w ? 40 : 30;
      }
    }
    // 崩れて退いた兵は遠く離れたら去らせる（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      // 11/18 03時 クラウド持ち主（act bot の止まり 126〜151秒「藤堂高刑の隊 ord=retreat mv=false」）：将を討たれて退いた隊は、
      //   退き先に着いたら退く下知のまま棒立ちにせず、その場で西へ向き直って備え直す（寄られれば持ち場で打ち合う）。
      for (const g of [F.takanoriG, F.kuwanaG]) {
        // 八尾の戦いの後、相手を失った残兵はその場で備え直す。
        if (F.step >= 2 && live(g) && !g.routed && g.order === 'attack' && !standing(g.focus) && !g.units.some((u) => standing(u) && standing(u.target))) {
          const at = g.center();
          g.anchor.x = at.x; g.anchor.z = at.z; g.focus = null; g.order = 'hold'; g.facing = -Math.PI / 2; g.aggro = K14_S1R_OFF ? 6 : 16; g.seekRange = K14_S1R_OFF ? 10 : 20; g._regrouped = true;
        }
        // 12/28 16時 クラウド八尾の持ち主（act bot 1428・1507：段1 の 61秒に三人以下に減った高刑・桑名の残りが攻めの下知のまま「着いて待つ」@10,148）：
        //   段1 でも三人以下に減り、斬り合わずに八秒動かない残りは、将を討たれた隊と同じ退き先（前線の五十m 東）へ退かせ、着けば上の備え直しに入る。備え直した残りは十六m 内に寄る敵へ掛かる（前は六m で、寄られても「持ち場で待つ」だった。兵の数・強さは同じ）。?k1228s1r=0 で前
        if (!K14_S1R_OFF && F.step === 1 && live(g) && !g.routed && g.order === 'attack' && g.count <= 3 && !g.units.some((u) => standing(u) && standing(u.target) && dist(u.pos, u.target.pos) < 4)) {
          const c = g.center();
          if (!g._s1At || dist(c, g._s1At) > 1.5) { g._s1At = { x: c.x, z: c.z }; g._s1T = rt.t; }
          else if (rt.t - g._s1T > 8) { g.focus = null; g.order = 'retreat'; g.dest = k14YaoBack(g, rt.flags); g._rtAt = null; }
        }
        // 11/19 06時：退き先の十九歩手前（33,111）で退く下知のまま八秒以上動かない残りも「行き先無し」で棒立ちだった（act bot 191〜251秒）→その場で備え直す。
        let stuck = false;
        if (live(g) && !g.routed && g.order === 'retreat' && g.dest) {
          const c = g.center();
          if (!g._rtAt || dist(c, g._rtAt) > 1.5) { g._rtAt = { x: c.x, z: c.z }; g._rtT = rt.t; } else stuck = rt.t - g._rtT > 8;
        }
        if (live(g) && !g.routed && g.order === 'retreat' && g.dest && (stuck || dist(g.center(), g.dest) < 6)) {
          const at = stuck ? g.center() : g.dest;
          g.anchor.x = at.x; g.anchor.z = at.z; g.order = 'hold'; g.facing = -Math.PI / 2; g.aggro = K14_S1R_OFF ? 6 : 16; g.seekRange = K14_S1R_OFF ? 10 : 20; g._regrouped = true;
        }
      }
      // 木村を討った後、残り一騎は続きの段の加勢に選ばれないため、古い寄せ先のまま止まる。
      // 続きの敵がいれば寄せ、いなければその場で備える。
      for (const kb of [F.kibaG, F.andoG]) if (F.kimuraDone && K14_LF_OFF && canMarch(kb) && kb.count <= 2) {
        const at = kb.center();
        let target = null, nearest = 80;
        for (const g of F.dp?.cur?.groups || []) if (!g.routed) for (const u of g.units) if (standing(u) && !u.fleeing) {
          const d = dist(at, u.pos); if (d < nearest) { nearest = d; target = u; }
        }
        // 12/12 23:45 UTC クラウド八尾の持ち主（act bot 2334 の 471〜648秒「安藤重勝の手 ord=attack n=1 @2,-154 行き先無し／着いて待つ」を十回）：
        //   寄せ先が八十歩内にいても、残り一人が十二秒動かず誰とも斬り合っていなければ、追いかけ直さずその場で備える（寄られれば打ち合う）。?k1212ad=0 で前
        if (target && !/[?&]k1212ad=0/.test(globalThis.location?.search || '')) {
          if (!kb._adAt || dist(at, kb._adAt) > 1.5) { kb._adAt = { x: at.x, z: at.z }; kb._adT = rt.t; }
          else if (rt.t - kb._adT > 12 && !kb.units.some((u) => standing(u) && standing(u.target) && dist(u.pos, u.target.pos) < 4)) target = null;
        }
        if (target) { kb.order = 'attack'; kb.focus = target; kb.seekRange = 80; }
        else if (kb.order === 'attack') { kb.focus = null; kb.order = 'hold'; kb.anchor.x = at.x; kb.anchor.z = at.z; kb.aggro = 6; kb.seekRange = 10; }
      }
      // 木村を討った後、先手の残兵が古い寄せ先を追って無人の若江で待ち続けない。
      if (F.kimuraDone && live(F.sakiG) && !F.sakiG.routed && F.sakiG.order === 'attack' && !F.sakiG.units.some((u) => standing(u) && standing(u.target))) {
        const at = F.sakiG.center();
        F.sakiG.anchor.x = at.x; F.sakiG.anchor.z = at.z; F.sakiG.focus = null; F.sakiG.order = 'hold'; F.sakiG.aggro = 6; F.sakiG.seekRange = 10;
      }
      // 11/18 20時 クラウド持ち主（act bot 406・461秒「遠くの備 九人が一点に重なる」@-78,107・描かずの足跡）：長宗我部の本陣の裏の遠くの備は、
      //   重なりの直し（depth_reserve）が持ち場を今の真ん中へ置き直すたびに東へ寄り（-92→-71）、陣幕の内の旗本の床几の列へ入り込んで重なった。
      //   持ち場は本陣（床几）から十六歩の外に留める。
      for (const g of rt.army.groups) if (g._far && g.team === SH.osk && g.anchor && !g.routed) {
        const dx = g.anchor.x - YAO.x, dz = g.anchor.z - YAO.z, d = Math.hypot(dx, dz);
        if (d < 16) { const k = 16 / (d || 1); g.anchor.x = YAO.x + (d ? dx * k : -16); g.anchor.z = YAO.z + (d ? dz * k : 0); }
      }
      // 床几の直孝に付いた後備えが本陣へ引き戻されると、陣幕の中で重なる。投入後は前線へ向かわせる。
      for (const g of rt.army.groups) if (g._fjR?._gu === F.iiU && F.iiU?._nest && g.order === 'attack' && !g._fjGo && g.anchor && !g.routed && dist(g.anchor, II_HQ) < 24) {
        g._fjGo = true; g.depthFree = true; g.stay = false; g.fixed = false;
        g.anchor.x = II_HQ.x - 30; g.anchor.z = II_HQ.z;
        g.dest = null; g.path = null; g.onArrive = null; g.keepMoveOrder = false;
      }
      for (const g of [F.kimuraG, F.yamaG, F.naitoG, F.choSide]) if (g) for (const u of g.units) if (u.alive && !u.gone && u.fleeing && dist(u.pos, P.pos) > 45 && !ywSeen(rt, u)) rt.army.despawn(u);
    }
    huntPlayer(rt, F, dt);
    huntTurn(rt, F, dt);
    if (!canProgress(rt)) return;
    if (F.pendingStep) { this.toStep(rt, F.pendingStep); return; }
    if (F.ihT && F.step === 3) tasukeTick(rt, F.ihT, dt);   // 1/02 競4-2：庵原の傍で寄る敵を払う秒を数える
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // その戦場へ寄ってから達成を判定する。後方で待つだけでは目標に印を付けない。
    // 押し合いで隊が動いた時も、実際に案内した印へ着けば到着とする。
    // 元の布陣位置だけを見ると、印の所で敵を退けても段が止まる。
    const pin = k14_yao_wakae.missionPin(rt);   // K661：c15 の写しは元の任務の印を持たない
    if (dist(P.pos, STEP_AT[F.step]) < 34 || (pin && dist(P.pos, pin) < pin.r)) F.stepNear = true;
    // 11/20 K458（act bot 457秒・段3 が三回とも 144〜213秒：本人が山口の三十四歩内へ入るまで刻限が始まらず、手前の田で内藤の残りや木村の兵と打ち合う間は数えなかった）：
    //   若江の二段（内藤・山口）は、段の始めから二十五秒たって本人が持ち場の八十歩内にいれば着いたとみなして刻限を数える
    // 12/05 09:10 UTC クラウド八尾の持ち主（act bot --mobile 描かずの足跡 4秒ごと）：段3は本人が山口の後ろの備と若江の南寄りの田（山口の持ち場から百歩前後）で
    //   四十四秒打ち合う間、八十歩の外なので刻限が始まらなかった（段3 76秒）。段3は百十歩内なら着いたとみなす（内藤の田と山口の田は六十歩しか離れていない同じ若江の野）。
    if (F.step >= 2 && F.step <= 3 && rt.t - F.stepT > 25 && dist(P.pos, STEP_AT[F.step]) < (F.step === 3 ? 110 : 80)
        && F.stepG.units.some((u) => standing(u) && !u.fleeing && dist(u.pos, P.pos) < 20)) F.stepNear = true;
    // 若江の田で目標の隊が待ち続け、本人が手前の敵に阻まれる時は、その隊から打って出る。
    // 到着や刻限は実際に近づいてから数え、離れた所で待つだけでは進めない。
    // 12/28 08時 クラウド八尾の持ち主（足跡 _k14_s3trace act --mobile 描かず SPEED=4 三本：段3 は三本とも山口の隊が持ち場 (27,-206) で hold のまま、
    //   本人は若江の南の田（持ち場の百十八〜百三十m）で木村の兵と打ち合い、隊の六十m 内の敵 0 で百八十〜二百秒待ち、うち二本は段3 で討たれた）：
    //   打って出る口だけ百十→百四十m に（着いた扱い・刻限・数・強さは同じ・?k1228s3r=0 で前・紙 docs/specs/k14_s3r_1228.md）
    if (F.step >= 2 && F.step <= 3 && !F.stepNear && rt.t - F.stepT > 25 &&
        dist(P.pos, STEP_AT[F.step]) < (F.step === 3 ? (YW_S3R_OFF ? 110 : 140) : 80) && canMarch(F.stepG) &&
        F.stepG.units.some((u) => standing(u) && !u.fleeing)) {
      F.stepG.stay = false; F.stepG.fixed = false; F.stepG.order = 'attack';
      F.stepG.focus = P; F.stepG.seekRange = 70;
    }
    // 12/05 18:30 UTC クラウド八尾の持ち主（中学生 --mobile 492秒・段1 149秒。描かずの足跡 _k14_s4trace.mjs chu：本人は 72〜120秒 横の備の十二〜六十歩で打ち合い十人討っていたが、
    //   持ち場の三十四歩内でないので着いた扱いにならず、伏せ槍も刻限も九十三秒始まらなかった）→ 段1は二十五秒たって横の備の立つ兵が本人の十五歩内にいれば着いた扱い。?k14n1=0 で切る
    if (F.step === 1 && !F.stepNear && rt.t - F.stepT > 25 && F.stepG && F.stepG.units.some((u) => standing(u) && dist(u.pos, P.pos) < 15)
      && !(typeof location !== 'undefined' && /[?&]k14n1=0\b/.test(location.search))) F.stepNear = true;
    // 堤の手前で木村の旗本と戦っている時も、木村の近くまで来ていれば刻限を数える。
    // 印の三十四歩内へ入れず、救いの下知が始まらないまま長引くのを防ぐ。
    if (F.step === 4 && rt.t - F.stepT > 25 && F.kimuraU?.alive &&
        dist(P.pos, WAKAE) < 80 && dist(P.pos, F.kimuraU.pos) < 60) F.stepNear = true;
    // 12/05 14:25 UTC クラウド八尾の持ち主（せっかち bot --mobile 1354：段4で本人が若江の堤の三十四歩をわずかに越えた (15,-69)＝三十四・二歩で鉄砲を撃ち続け、木村は味方と
    //   打ち合って本人の六十歩の外。着いた扱いにならず救いも打って出るも始まらず、段4が二百三十秒で十分の切り上げ）→ 段4は二十五秒たって堤の五十歩内なら着いた扱い
    if (F.step === 4 && rt.t - F.stepT > 25 && dist(P.pos, WAKAE) < 50) F.stepNear = true;
    // 11/20 K458：戦が五分を過ぎたら急ぎの段（若江の段は着いて三十秒で味方が押し崩す・木村は四十秒で討たれる）。全体を七分の内へ（act bot 463〜539秒）
    // 12/05 10:15 UTC クラウド八尾の持ち主（せっかち --mobile 516秒：段1〜3が早まり段4が293秒に始まって急ぎにならず百四秒）→ 段4は四分を過ぎたら急ぎ
    const hurry = rt.t - (F.t0 ?? 0) > (F.step === 4 ? 240 : 300);
    if (F.step === 1 && !F.next && dist(P.pos, YAO_FRONT) < 60) {
      if (!F.takanoriFell && rt.t - F.t0 >= 50) {
        this.fall(rt, F.takanoriG, '藤堂高刑', '八尾で藤堂高刑様、お討死！');
      }
      if (!F.kuwanaFell && rt.t - F.t0 >= 110 && rt.t - F.takanoriFellAt >= 3.6) {
        this.fall(rt, F.kuwanaG, '桑名吉成', '桑名吉成様もお討死！　藤堂勢、崩れかかっております');
      }
    }
    if (F.step >= 2 && !F.kawate && dist(P.pos, F.sakiG.center()) < 55 && (rt.t - F.stepT > 40 || F.step >= 3)) {
      // 井伊の先手の川手良列が深入りして討たれる（史実）。堤の鉄砲に撃たれ、右の先鋒の庵原朝昌が代わる
      const u = F.sakiG.units.find((q) => q.name === '川手良列' && q.alive);
      if (u) {
        u.invuln = false; storyKill(rt, u);
        // 共通の討死処理が見送った時は、交代の知らせも済みの印も出さず次に確かめる。
        if (!u.alive) {
          F.kawate = true;
          rt.say('井伊の侍', '川手良列殿、深入りして伏兵に討たれ、お討死！', 2.8);
          rt.after(3.2, () => rt.say('井伊の侍', '庵原朝昌殿が先手を継がれる。押せ！', 2.6));
        }
      }
    }
    // ①：長瀬川の堤に伏せた槍が、主人公が寄るのを待って一斉に立つ（八尾の芯。二3）
    // 11/18 07時 クラウド持ち主（描かずの足跡）：横の備を六割討っても、本人が堤の三十四歩内へ歩くまで伏せ槍は立たず、
    //   立った後も一人ずつ寄せて四十秒討ち取り0（段1＝135〜172秒・全体が七分を超える訳の一つ）。横の備が半ば崩れたら、
    //   本人が横の備で戦っている間に堤から槍が立って横から掛かる（藤堂の先手が寄った所を伏兵が一斉に突いた史実の形）。
    // 11/18 22時 クラウド持ち主（描かずの足跡 0.6秒ごと）：横の備は十三秒で六割討たれたのに、本人が横の備の東（堤の八十〜九十歩手前）で残りの四、五人と打ち合う間、
    //   伏せ槍は「堤の六十歩内」を待って四十六秒伏せたまま（本人の討ち取り0〜1・段1＝156〜198秒）→横の備が半ば崩れたら百十歩内で立つ（槍は本人へ駆けて来る）。
    // 12/05 09:25 UTC クラウド八尾の持ち主（せっかち bot --mobile 描かずの足跡 4秒ごと）：本人が八尾の横の備に着いてから伏せ槍が立つまで四十八秒（横の備の半ばを討つ待ち）・段1 132秒。
    //   着いて二十五秒、本人が横の備と打ち合っていれば（堤の百十歩内）伏せ槍が立つ（藤堂の先手が寄った所を伏兵が突いた形は同じ）。
    // 12/05 20:20 UTC クラウド八尾の持ち主（せっかち --mobile 426秒「七分」・描かずの足跡：着いて56秒→伏せ槍が立つ80秒の二十四秒待ち）：二十五→十八秒
    if (F.step === 1 && F.stepNear && F.yaoNearAt == null) F.yaoNearAt = rt.t;
    // 横の備が持ち場から離れても、本人がその兵と戦っていれば伏せ槍が出る。
    // 堤からの距離だけで待つと、到着済みでも刻限が始まらず段が止まる。
    const flankEngaged = F.step === 1 && F.stepNear && rt.t - F.yaoNearAt > 5 &&
      F.stepG.units.some((u) => standing(u) && !u.fleeing && dist(u.pos, P.pos) < 15);
    if (F.step === 1 && F.fuseG?.ambush && (dist(P.pos, FUSE) < 34 || flankEngaged ||
        F.stepNear && dist(P.pos, FUSE) < 110 && (aliveN(F.stepG) <= Math.ceil(F.stepG.units.length * 0.5) || rt.t - F.yaoNearAt > 2))) {   // K830 12/08（act bot 91秒「印に着いても6秒なにも起きない」）：着いて五→二秒で伏せ槍が立つ
      F.stepNear = true;   // 印に従って堤へ着いた場合も、八尾の戦場へ到着したと数える。
      F.fuseG.ambush = false; F.fuseG.fixed = false; F.fuseG.order = 'attack'; F.fuseG.seekRange = 40; F.fuseG.aggro = 14;
      for (const u of F.fuseG.units) u._crouch = false;
      fuseRunOn(F);
      // 立った槍は藤堂の先手でなく、横を突いた本人の組へ掛かる（離れた藤堂の前へ流れると本人は五十秒討てなかった）
      if (!SH.flip) F.fuseG.focus = P;   // K661：c15 では伏せ槍は本人の味方
      F.choA.defMult = 0.9;   // 伏兵を見届けた後は赤備えの横槍が通る。段の組み替えで切替が抜けていた（B3）。
      rt.army.play('toki', FUSE, 1.6);
      rt.say('足軽', '堤から槍が立った！ 伏せておったぞ！', 2.8);
    }
    // 移動に掛かった時を救済の刻限に含めない。八尾から若江へ戻る間に
    // 内藤隊が弱まり、到着直後に残兵まで退くと、打ち合う前に段が終わる。
    // 八尾は伏せ槍が立ってから数え、現地で長引いた時の救済は残す。
    if (F.pressureAt == null && F.stepNear && (F.step !== 1 || !F.fuseG.ambush)) F.pressureAt = rt.t;
    const fightingTime = F.pressureAt == null ? 0 : rt.t - F.pressureAt;
    const left = STEP_T[F.step] - fightingTime;
    // 現地で刻限を過ぎたら味方の押しが強まる（負けにはしない。二5・十二3）
    if (left <= 0 && !F.pushed && !F.next) {
      F.pushed = true;
      const g = F.stepG;
      // 士気や攻撃力が零の隊を、刻限の加勢で持ち直させない。
      for (const q of [g, F.step === 1 && F.fuseG]) if (q) { q.morale = Math.min(q.morale ?? 100, 40); q.dmgMult = (q.dmgMult ?? 1) * 0.6; }
      // 若江の刻限で藤堂勢を強めない。北の山口へ同行中の騎馬も、到着判定まで進軍を続ける。討死後の退く下知も守る。
      const pushing = F.step === 1 ? [F.mine, F.kibaG, F.todoGun, F.takanoriG, F.kuwanaG] : [F.mine, F.sakiG, F.iharaG, F.andoG, F.kibaG];
      for (const a of pushing) if (live(a) && !a.routed && a.order !== 'retreat' && a.order !== 'flee' && !a._regrouped && !(F.step <= 3 && a.order === 'move')) { a.order = 'attack'; a.seekRange = 80; a.dmgMult = Math.max(a.dmgMult || 1, 1.2); }
      if (F.step >= 2 && F.step <= 3) rt.say('井伊直孝', '先手が押しておる。遅れるな！', 2.6);
    }
    if (F.step === 4) {
      // 木村の討死後の待ち時間に倒れた場合も、復帰後に締めへ進む。
      if (F.kimuraDone && rt.t >= F.winReadyAt) { this.win(rt); return; }
      // 木村は主人公が堤へ来てから戦う。刻限だけで安藤の討取りを起こさない。
      // 11/18 17:10 UTC クラウド持ち主：act bot 7回のうち4回で段4が12〜33秒＝本人が木村へ真っすぐ寄って数突きで討ち、11秒・15秒の台詞（湯漬け・一人で掛かるな）が出ずに一番の山が終わった。
      //   段4の初め二十秒は木村は討たれない（手傷も退かず堤で打ち合う）。二十秒を過ぎれば今まで通り本人の一撃で倒れる。
      // 11/19 08時 クラウド持ち主（act bot 614秒の回：本人が若江の野に入った後、木村を味方が本人の八十八歩先で討ち、本人は段4で討ち取り0のまま二十六秒待った）：
      //   若江の野へ着いた（stepNear）後も、本人が木村の四十五歩より外なら味方の刃を弾く（二十五歩では旗本と打ち合う本人が三十五歩で八十秒止まり、段4が百三十秒に延びた）。長引きの救い（下の一行）は今まで通り。
      // 11/28 13:10 UTC クラウド持ち主（act bot 1214秒の回：段4が885秒。下の長引きの救いの倒しは K708 の門で「本物の一撃で倒れる予約」に変わるが、
      //   本人が四十五歩より外だとこの守りが毎回刃を弾き直し、木村は誰にも討たれず本人が囲まれて倒れた）：救いを出した後は守りを掛け直さない。
      if (F.kimuraU?.alive) storyGuard(F.kimuraU, !F.kimuraRescue && (dist(P.pos, F.kimuraU.pos) > 45 || rt.t - F.stepT < 20));
      // 11/19 08:30 クラウド持ち主（act bot 465秒の回：本人が木村の二十歩前で旗本と打ち合い続け、木村は長引きの救いで倒れ名のある討ち取り0）：
      //   段4で四十秒打ち合っても本人が木村の六歩内に来なければ、重成が自ら本人へ打って出る（四十歩内の時だけ・堤の前で一騎打ちの形。三十歩では三十三歩で打ち合う本人に届かず三回に一回は救いで倒れた）。
      // 11/21 クラウド持ち主（act bot 391秒の回：五分を過ぎた段4で本人が木村の五十歩先の旗本と打ち合い、四十秒の長引きの救いで木村が倒れ名のある討ち取り0）：
      //   五分を過ぎたら十五秒で打って出る・七十五歩内まで届く（救いの四十秒より前に本人の前へ来る）。
      if (F.kimuraU?.alive && !F.kimuraDone && F.stepNear && fightingTime > (hurry ? 15 : 30)) {   // K458：四十→三十秒
        const dK = dist(P.pos, F.kimuraU.pos);
        // 加勢が崩れた後も、現地で長く戦った本人には木村自身が寄る。
        // 遠いまま味方の一撃だけを待つと、救いの討死が成立せず段が止まる。
        const comeOut = dK < 75 || fightingTime > 90;
        if (dK > 6 && comeOut && F.kimuraU.target !== P) { F.kimuraU.target = P; F.kimuraU.aiT = 0; F.kimuraU.moveTo = null; }
        // 本隊が持ち場に縛られている（stay）間は木村も堤へ引き戻される。
        if (dK > 6 && comeOut) {
          F.kimuraG.stay = false; F.kimuraG.fixed = false;
          // 堤で長く戦った後は、構えの下知が木村の追撃を妨げないようにする。
          if (fightingTime > 90 && canMarch(F.kimuraG)) { F.kimuraG.order = 'attack'; F.kimuraG.focus = P; F.kimuraG.seekRange = 120; }
        }
      }
      // 現地で戦った後の長引きだけを救う。遠くで待っても木村の討取りにはしない。
      // 12/05 10:15 UTC クラウド八尾の持ち主（act bot --mobile 663秒・描かずの足跡 4秒ごと：五分を過ぎた段4で本人が木村の二十四〜三十七歩で旗本と打ち合い、
      //   救いの下知（六十秒）から味方が届くまで四十秒、段4が九十五秒）→ 五分を過ぎた段4の救いは三十歩内で四十五秒・外で三十秒（木村が打って出る十五秒は同じ）
      if (F.stepNear && !F.kimuraDone && F.kimuraU?.alive && fightingTime > (hurry ? (dist(P.pos, F.kimuraU.pos) < 30 ? 45 : 30) : (STEP_T[4] || 70) + 30)) {
        // 安藤の手が崩れていたり、寄せ先が別の兵に変わっていても、残る味方が実際に木村へ掛かる。
        // 一度だけの下知では移動中や交戦中の隊が届かず、討死の予約が繰り返されて段が終わらない。
        if (!F.kimuraAidAt || rt.t >= F.kimuraAidAt) {
          F.kimuraAidAt = rt.t + 6;
          for (const g of [F.mine, F.andoG, F.sakiG, F.iharaG, F.kibaG]) if (canMarch(g)) {
            // 堤の手前で構え直した隊も持ち場を離れ、木村への加勢に向かう。
            g.onArrive = null; g.stay = false; g.fixed = false; g.dest = null; g.path = null;
            g.order = 'attack'; g.focus = F.kimuraU; g.seekRange = 120;
            for (const u of g.units) if (standing(u)) { u.target = F.kimuraU; u.moveTo = null; u.aiT = 0; }
          }
        }
        if (!F.kimuraRescue) F.kimuraRescueT = rt.t;
        // 同じ足跡（直した後）：命一のまま百十秒、本人の四〜六歩でも倒れなかった＝名のある将のとどめを本人に残す待ち（heroFinishCap・本人が四十歩内なら三分）が
        //   味方の刃を命の一割五分で止めていた。救いを出した後は待たない（味方の本物の一撃で倒れる）
        // 12/24 16時 クラウド八尾の持ち主（act bot --mobile 九本のうち四本で、救いの後に本人が木村の七〜十六m で打ち合うのに味方が先に討った「味方9m待12」「味方7m待19」「味方8m待23」）：
        //   本人が四十五m 内（木村が打って出て本人へ向かう間合い・守りの四十五歩と同じ）で立っている間は、救いの後も三十秒は本人のとどめを待つ（二十m では 1605・1608 の「味方38m待4」「味方26m待6」が残った。離れていれば今まで通り待たない）。?k1224kw=0 で前
        // 12/24 22時 同じ持ち主（足跡 _k14_kwprobe act：救いの後 本人は木村の十三〜十五m まで寄ったが、六m 内の木村の家来三人と斬り合う間に三十秒が切れ、味方九人が先に討った）
        //   → 本人が二十m 内で木村の家来と斬り合っている間は、待ちを七十五秒まで延ばす（兵の数・強さは同じ・離れれば今まで通り・?k1224kw2=0 で前）
        // 12/25 06時 同じ持ち主（act bot --mobile 3本のうち二本で「木村重成 味方22m待40」「味方22m待43」：本人は木村の家来と二十二m で斬り合う間に三十秒が切れた）
        //   → 七十五秒の待ちの間合いを二十m から三十m へ（兵の数・強さは同じ・?k1225kw3=0 で前）
        { const pd = P.alive ? dist(P.pos, F.kimuraU.pos) : 1e9; F.kimuraU.heroWaitS = !YW_KW_OFF && pd < 45 ? (!YW_KW2_OFF && pd < (YW_KW3_OFF ? 20 : 30) ? 75 : 30) : 0; }
        F.kimuraRescue = true; storyGuard(F.kimuraU, false);
        // 加勢が全滅しても、現地で戦った本人へ重成が向かい、一撃を交わせるようにする。
        F.kimuraG.stay = false; F.kimuraG.fixed = false;
        if (canMarch(F.kimuraG)) { F.kimuraG.order = 'attack'; F.kimuraG.focus = P; F.kimuraG.seekRange = 120; }
        F.kimuraU.target = P; F.kimuraU.moveTo = null;
        storyKill(rt, F.kimuraU);
        // 12/05 17:20 UTC クラウド八尾の持ち主（gate4 の手 描かずの足跡 10秒ごと：救いの下知 315秒から木村の討死 420秒まで百五秒、命が 110→48→14→5 と浅手ばかりで
        //   本人は木村の二十〜五十歩で立ち尽くし、終わりの写真が倒れた体ばかりになった）→ 救いから二十秒たてば木村は深手（命一）で、次の本物の一撃で倒れる（倒すのは本物の当たりのまま・K708）
        if (rt.t - F.kimuraRescueT > 20 && F.kimuraU.hp > 1 && !/[?&]k14rs=0/.test(globalThis.location?.search || '')) F.kimuraU.hp = 1;
      }
      if (!F.kimuraDone && F.kimuraU && !F.kimuraU.alive) this.kimuraEnd(rt, F.kimuraByMe);
      return;
    }
    // 12/23 11時半 クラウド八尾の持ち主（act bot 描かずの足跡 _k14_s3trace.mjs：段2 の締め〔F.next〕の後、二・五秒後の伝令の予約が来ず〔直前から再開の写しに予約は残らない〕、
    //   段2 のまま二百五十秒止まった）→ 締めた後に次の段へ移らないまま十五秒〔段1 は討死の知らせの分で二十五秒〕たてば、伝令をもう一度出す（?k1223s3=0 で前）
    if (F.next && !YW_S3E_OFF && F.step >= 1 && F.step <= 3) {
      if (F._k14NxS !== F.step) { F._k14NxS = F.step; F._k14NxT = rt.t; }
      else if (rt.t - F._k14NxT > (F.step === 1 ? 25 : 15)) { F._k14NxT = rt.t; this.toStep(rt, F.step + 1); return; }
    }
    if (F.next) return;
    const g = F.stepG;
    if (!F.stepN) F.stepN = Math.max(1, g.units.length + (F.step === 1 ? F.fuseG.units.length : 0));
    const gone = F.stepN - stepAlive(F);
    const cleared = F.step === 1 ? !F.fuseG.ambush && yaoLeft(g) === 0 && yaoLeft(F.fuseG) === 0 : gone >= Math.round(F.stepN * (1 - KEEP));
    // 現地に着いた後は残兵の深追いで止めない。八尾は伏せ槍が立つ見せ場も必要。
    // 時刻だけで到着扱いにすると、野の端にいるまま四目標が済んでしまう。
    // 12/12 10時 クラウド八尾の持ち主（act bot --mobile 描かずの足跡 4秒ごと：伏せ槍が本人へ届いた 126秒の十四秒後 140秒に刻限で締まり、
    //   本人の十四歩内の十二人が逃げに入って段1の本人の討ち取り0）：本人の十二歩内に横の備・伏せ槍の立つ兵が二人以上いて打ち合う間は、
    //   刻限の後も二十秒まで締めを待つ（数・強さは同じ。打ち合いが切れればすぐ締める）。?k1212s1=0 で前
    let s1Hold = false;
    if (F.step === 1 && !F.fuseG.ambush && P.hp > P.maxHp * 0.3 && fightingTime < (STEP_T[1] || 80) + 25 && !(typeof location !== 'undefined' && /[?&]k1212s1=0\b/.test(location.search))) {
      let n = 0;
      for (const q of [g, F.fuseG]) for (const u of q.units) if (standing(u) && !u.fleeing && Math.abs(u.pos.x - P.pos.x) < 12 && Math.abs(u.pos.z - P.pos.z) < 12 && dist(u.pos, P.pos) < 12 && ++n >= 2) break;
      s1Hold = n >= 2;
    }
    const late = !s1Hold && F.step <= 3 && (F.step !== 1 || !F.fuseG.ambush) && fightingTime >(hurry && F.step >= 2 ? 30 : (STEP_T[F.step] || 80) + (F.step === 1 ? 5 : 6));   // 12/05 21:15 UTC クラウド八尾の持ち主（act・中学生 --mobile 429秒で七分を九秒越える）：段2・段3の押した後の待ちを十→六秒（押しの強さ・数は同じ）   // 12/05 09:10 UTC クラウド八尾の持ち主（同じ足跡）：段1は伏せ槍が立ってから七十秒・横の備と伏せ槍が尽きた後も待った→段1の刻限の後の待ちは五秒   // 11/20 K458：刻限の後の待ち四十→二十五秒（act bot 450秒・段1 155秒・段3 146秒）
    // 12/05 07:10 クラウド八尾の持ち主（act bot --mobile 494〜650秒・描かずの足跡：刻限で押した後も段2は二十五秒待って締めた）：押した後の待ちを二十五→十五秒（押しの強さ・数は同じ）
    // 11/18 クラウド：若江の段は、味方と押して目標の隊を退け終えた時に本人が同じ若江の野（持ち場から八十歩内）にいれば進める。
    // 持ち場の三十四歩内だけを見ると、退いた後の無人の田へ歩くまで九十秒止まった（act bot 段3 155秒・札は 9/9）。
    if (cleared && F.step >= 2 && dist(P.pos, STEP_AT[F.step]) < 80) F.stepNear = true;
    // 12/23 11時 クラウド八尾の持ち主（act bot 描かずの足跡 _k14_s3trace.mjs：山口の隊は段2 の間に持ち場の百二十m 南へ出て、段3 の始めから本人の二十〜三十m で打ち合い
    //   十九人が二人まで減った〔六割を越えて崩れた〕のに、本人は持ち場（北の田）の百五十m 南にいて着いた扱いにならず、印は空の持ち場を指して段3 が二百秒を越えて止まった）
    //   → 段2・段3 は、目標の隊の兵が本人の四十m 内に立っていた（打ち合った）三十秒の内に隊が六割崩れていれば、持ち場の外でも着いた扱いで締める（数・強さは同じ・?k1223s3=0 で前）
    if (!YW_S3E_OFF && F.step >= 2 && F.step <= 3) {
      for (let i = 0; i < g.units.length; i++) { const u = g.units[i]; if (standing(u) && (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 < 1600) { F._k14EngT = rt.t; break; } }   // 毎コマなので閉包を作らない（K738）
      if (cleared && F._k14EngT != null && F._k14EngT >= F.stepT && rt.t - F._k14EngT < 30) F.stepNear = true;
    }
    // 12/05 05:25 クラウド八尾の持ち主（せっかち --mobile「94秒 任務札が変わらず敵もいない」・04:35 の残り）：若江の段2・段3で本人が持ち場の四十歩内にいて、
    //   目標の隊の立つ兵が本人の四十歩内に一人もいない（退いた残兵だけが数に残る）まま二十秒たてば、刻限の後と同じく段を締める。
    //   04:35 に同じ形で倒れた二本は、木村の後ろの塊が段3の入りで囲んだもの（05:20 に綱で止めた）。?k14wh=0 で切る
    let empty = false;
    if (F.step >= 2 && F.step <= 3 && !(typeof location !== 'undefined' && /[?&]k14wh=0\b/.test(location.search))) {
      if (dist(P.pos, STEP_AT[F.step]) < 40 && !g.units.some((u) => standing(u) && !u.fleeing && dist(u.pos, P.pos) < 40)) {
        if (F._k14EmT == null) F._k14EmT = rt.t;
        if (rt.t - F._k14EmT > 20) { empty = true; F.stepNear = true; }
      } else F._k14EmT = null;
    }
    let own = true;
    // 12/27 07時半 クラウド八尾の持ち主（act bot 0723：段1 の本人の討 0 のまま横の備と伏せ槍が六割退いて締まった＝K1497）→ 段1 も段2・段3 と同じ本人の手で締める
    //   （横の備と伏せ槍の兵を二人討つ・一人討って十秒・振って二十秒打ち合う・両隊の立つ兵が尽きる）。?k1227s1o=0 で前（紙 docs/specs/k14_s1o_1227.md）
    const s1o = !YW_S1O_OFF && !SH.flip && F.step === 1 && F.fuseG && !F.fuseG.ambush;   // c15（大坂方の側）は前のまま
    if (!YW_OWN_OFF && (F.step >= 2 && F.step <= 3 || s1o)) {
      if (F._ywOwnS !== F.step) { F._ywOwnS = F.step; F._ywOwnK0 = rt.stats?.kills || 0; F._ywOwnNear = 0; F._ywOwnLt = rt.t; F._ywOwnTk = 0; }
      let near = false, any = false;
      for (let gi = 0; gi < (s1o ? 2 : 1) && !near; gi++) {
        const q = gi ? F.fuseG : g;
        for (let i = 0; i < q.units.length; i++) {   // 毎 0.25 秒・閉包を作らない（K738）
          const u = q.units[i]; if (!standing(u) || u.fleeing) continue; any = true;
          if ((u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 < 36) { near = true; break; }
        }
      }
      // 12/27 02時 クラウド八尾の持ち主（足跡 _k14_natrace.mjs act SPEED=4：段2 は本人の討 0・本人の六m 内の二十秒〔304〜324秒〕で締まり、
      //   内藤の隊の九人は手勢と井伊の先手が討っていた＝立っているだけで進む・K1497）→ 近さの秒は本人が三秒内に振った間だけ数える（?k1227sw=0 で前）
      if (!YW_SW_OFF && (rt.player.pending || rt.player.cd > 0.05 || P.swing)) F._ywOwnSw = rt.t;
      if (near && (YW_SW_OFF || rt.t - (F._ywOwnSw ?? -99) < 3)) F._ywOwnNear += Math.min(0.5, rt.t - F._ywOwnLt);
      F._ywOwnLt = rt.t;
      // 12/27 01時 クラウド八尾の持ち主（足跡 _k14_owntrace.mjs act SPEED=4：段2 の「二人討つ」の一人は目標の隊の二百八十m 先の別の敵、
      //   段3 は本人の討 1 のまま六m 内の六秒〔近くを通っただけ〕で締まった＝K1497 易しすぎ）→ 討は目標の隊の兵だけを数え、
      //   近さは「目標の隊を一人討って十秒」か「二十秒」で締める（隊が尽きれば締まるのは前のまま・?k1227tk=0 で前）
      if (YW_TK_OFF) own = !any || (rt.stats?.kills || 0) - F._ywOwnK0 >= 2 || F._ywOwnNear >= 6;
      else own = !any || F._ywOwnTk >= 2 || (F._ywOwnTk >= 1 && F._ywOwnNear >= 10) || F._ywOwnNear >= 20;
    }
    const saved = F.step !== 3 || !F.ihT || F.ihT.ph === 2;   // 庵原を救うまで③は済まない
    if (F.stepNear && (cleared || late || empty) && own && saved) {
      F.next = true; F._k14EmT = null;
      for (const q of g.units) if (q.alive && q.name && !q.invuln) { rt.army.kill(q); break; }   // 隊の将も崩れの中で討たれる
      for (const q of F.step === 1 ? [g, F.fuseG] : [g]) { q.order = 'flee'; q.routed = true; }
      if (F.step === 1) {
        rt.award((t) => t.side.push('八尾で長宗我部の横を突いた'), '長宗我部の横を突いた');
        // 早く横の備を退けても、八尾の討死を飛ばして若江へ戻らない。
        // 時刻だけに任せると二将が生きたまま終戦し、弔う台詞だけが出る。
        // 直前の討死の知らせを読み終えてから次を伝える。
        // 達成待ちの間は上の時刻判定を止め、予約した順を守る。
        let delay = Math.max(0, 3.6 - (rt.t - (F.yaoFallAt ?? -Infinity)));
        for (const [q, name, line] of [[F.takanoriG, '藤堂高刑', '八尾で藤堂高刑様、お討死！'],
          [F.kuwanaG, '桑名吉成', '桑名吉成様もお討死！　藤堂勢、崩れかかっております']]) {
          if (!q.units.some((u) => u.name === name && u.alive)) continue;
          rt.after(delay, () => this.fall(rt, q, name, line));
          delay += 3.6;
        }
        rt.after(Math.max(2.5, delay), () => this.toStep(rt, 2));
      }
      else if (F.step === 2) { rt.award((t) => t.side.push('若江で内藤長秋の隊を崩した'), '内藤長秋の隊を崩した'); rt.after(2.5, () => this.toStep(rt, 3)); }
      else if (F.step === 3) { rt.award((t) => t.side.push('若江で山口弘定の隊を崩した'), '山口弘定の隊を崩した'); rt.after(2.5, () => this.toStep(rt, 4)); }
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === SH.osk) F.ek++; else F.ak++;   // K661：大坂方の討死（c15 では team 0）
    if (k?.isPlayer && (F.step === 2 || F.step === 3 || F.step === 1 && !YW_S1O_OFF && !SH.flip) && F.stepG && (v.group === F.stepG || F.step === 1 && v.group === F.fuseG)) F._ywOwnTk = (F._ywOwnTk || 0) + 1;   // 12/27 段2・段3 の本人の討（目標の隊の兵だけ）
    if (v.name === '木村重成') {
      F.kimuraByMe = !!k?.isPlayer;
      F.kimuraKiller = k?.name || null;
    }
    if (v.team === 1 && k && k.isPlayer && (v.name === '山口弘定' || v.name === '内藤長秋')) rt.award((t) => { t.special = { label: `${v.name}を討ち取った`, pts: 15 }; }, `${v.name}を討ち取った`, v.pos);
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name && !rt.flags.ending) rt.bark(`${g.name}が崩れた`);
  },

  // bot：目標の隊の近い敵を先に突き、いなければ段の行き先へ
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.step || F.ending) return;
    const ok = (o) => standing(o) && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3;
    const at = k14_yao_wakae.missionPin(b) || WAKAE;
    // 八尾の先手を斬り続けても、横の備と伏せ槍の目標は進まない。
    // 印と同じ隊を優先し、横の備を六割退けた後は伏せ槍へ切り替える。
    const goal = b._k780j?.wave?.g || (F.step === 1 && yaoLeft(F.stepG) === 0 ? F.fuseG : F.stepG);
    // 12/24 21時半 クラウド八尾の持ち主：救いの後（木村が深手で本人のとどめ待ち）は四十五m 内なら木村だけを追って突く（あきらめの八秒・印からの三十m も外す）
    const kwDuel = ywKwDuel(b);
    let e = kwDuel ? F.kimuraU : F.step === 4 && F.kimuraU && ok(F.kimuraU) && dist(F.kimuraU.pos, u.pos) < 14 ? F.kimuraU
      : (!goal?.ambush && b.army.nearestEnemy(u, 9, (o) => o.group === goal && ok(o) && dist(o.pos, at) <= 30)) || b.army.nearestEnemy(u, 9, ok);
    if (e && !ok(e)) e = null;
    const ih = F.step === 3 ? tasukeAt(F.ihT) : null;   // 1/02 競4-2：庵原を救う間は庵原の三・二m 内と自分の二・四m 内の敵だけを払い、駆け寄る（bot の頭だけ）
    if (ih) {
      e = b.army.nearestEnemy(u, 2.4, ok);
      if (!e && dist(u.pos, ih.pos) < 9) for (const o of b.army.units) if (o.team !== u.team && ok(o) && !o.fleeing && dist(o.pos, ih.pos) < 3.2) { e = o; break; }
      if (!e) { inp.guardHold = false; goTo(p, inp, ih.pos.x, ih.pos.z, 2.5); return; }
    }
    // 12/25 14時 同じ持ち主：逆寄せの波の間は印（missionPin・遠い敵の備）でなく本人へ寄る波を相手にする。
    //   act bot --mobile 1404 で波の兵が本人の十〜二十三m に来ても印の三十m 外として捨て、三波目は本人が印へ二百m 歩いて討1 だった（九十m 内の波の一番近い兵へ寄る）
    const wv = ywWaveFight(b) ? b._k780j.wave.g : null;
    if (wv && !kwDuel && (!e || e.group !== wv)) {
      let best = null, bd = 90;
      for (const o of wv.units) { if (!ok(o)) continue; const k = dist(o.pos, u.pos); if (k < bd) { bd = k; best = o; } }
      if (best) e = best;
    }
    // 目標の隊から離れた敵は追わない（追って遠くへ行くと終わらない）
    // 12/25 18時 クラウド八尾の持ち主（足跡 _k14_s4probe 二本：段4 の入り 344〜470秒、行き先は木村（5,-117）なのに本人が東へ百九十m 流れ、段4 が四百秒に延びた。
    //   山口の段の後に長宗我部盛親の旗本が本人の三〜七m に付いて来ても「印の三十m 外」として捨て、背を向けて歩くたびに共通の survive（孤立・囲み）が
    //   東の味方へ退かせ、旗本も付いて来た）：本人の四m 内で本人を打つ敵は、印から遠くても払う（八秒のあきらめはそのまま）。bot の頭だけ。?k1225lk=0 で前
    const hitsMe = (o) => !YW_LK_OFF && dist(o.pos, u.pos) < 4 && (o.target === u || o.atk?.target === u || o.swing?.target === u);
    // 12/26 21時 クラウド八尾の持ち主（足跡 _k14_ymtrace2 act SPEED=4：段3 の 416〜456秒、山口の隊が持ち場から本人へ打って出て本人の四〜十六m に十〜十七人いるのに、
    //   隊は印（持ち場 27,−205）の九十m 手前で「印の三十m 外」として捨てられ、本人は一太刀も振らず北へ退き、段は筋書きの救いで締まって本人の討 0）：
    //   段2・段3 は、目標の隊（内藤・山口）の兵が本人の二十m 内へ打って出て来たら、印から遠くても相手にする。bot の頭だけ・敵の数と強さは同じ。?k1226go=0 で前（紙 docs/specs/k14_go_1226.md）
    const goalOut = (o) => !YW_GO_OFF && (F.step === 2 || F.step === 3) && !!goal && o.group === goal && dist(o.pos, u.pos) < 20;
    if (!kwDuel && !wv && (!e || e.group !== goal) && !YW_GO_OFF && (F.step === 2 || F.step === 3) && goal?.units) {
      let best = null, bd = 20;
      for (const o of goal.units) { if (!ok(o)) continue; const k = dist(o.pos, u.pos); if (k < bd) { bd = k; best = o; } }
      if (best && (!e || bd < dist(e.pos, u.pos) + 6)) e = best;
    }
    // 12/27 07時 クラウド八尾の持ち主（足跡 _k14_s3walk act SPEED=4：段3 の 352〜408秒、本人は敵の列（木村の北の備・内藤の後ろの備）の八〜十三m に挟まれ、
    //   印の三十m 外として相手にせず横へ抜けを繰り返して百秒動けなかった）：六秒で一・五m 動けない時は、十m 内の届く敵を印から遠くても十秒払う（横へ抜けより先・八秒のあきらめはそのまま）。
    //   bot の頭だけ・敵の数と強さは同じ。?k1227sf=0 で前（紙 docs/specs/k14_sf_1227.md）
    const sf = !YW_SF_OFF && F.botSF && b.t - F.botSFT < 10 && u.hp >= u.maxHp * 0.5 && ok(F.botSF) && dist(F.botSF.pos, u.pos) < 12 ? F.botSF : null;
    if (sf && !kwDuel && !wv && (!e || e.group !== goal || dist(e.pos, at) > 30)) e = sf;
    if (!ih && e && e !== sf && !kwDuel && !(wv && e.group === wv) && dist(e.pos, at) > 30 && !hitsMe(e) && !goalOut(e)) e = null;
    // 同じ敵を8秒突いても倒れない時は、あきらめて行き先へ進む（突き続けて動けなくなるのを防ぐ）
    if (e && !kwDuel && !wv) {
      if (F.botFoe !== e) { F.botFoe = e; F.botFoeT = b.t; }
      if (b.t - F.botFoeT > 8) { if (b.t - F.botFoeT > 14) F.botFoeT = b.t; e = null; }
    } else F.botFoe = null;
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      // 12/25 14時 同じ持ち主：波の十人に狙われると共通の patientStrike の safe が立たず突かない（天王寺 12/23 と同じ根）。波の間に三秒突いていなければ届く敵を突く
      const reach = p.weapon === 'sword' ? 1.9 : 2.8;
      // 12/27 02時半 同じ持ち主（足跡 _k14_owntrace・_k14_natrace act SPEED=4：段2 で内藤の隊の二〜四人が本人の六m 内に二十秒いても本人は振らず〔player.cd が尽きたまま〕、
      //   隊は手勢と井伊の先手に討たれた）→ 段2・段3 で目標の隊と組み合う間（ywGoalFight）も波と同じく三秒振っていなければ届く敵を突く（bot の頭だけ・?k1227gs=0 で前）
      if ((ywWaveFight(b) || (!YW_GS_OFF && e.group === F.stepG && ywGoalFight(b))) && p.cd < -3 && d < reach && !inp.leftPressed && !p.pending && p.sta > p.maxSta * 0.35 && (p.weapon === 'sword' || p.weapon === 'spear')) {
        inp.guardHold = false;
        inp.leftPressed = p.weapon === 'sword' || !p.guard && p.time - (p.guardOffT ?? -9) > 0.45;
      }
      return;
    }
    inp.guardHold = false;
    // 6秒たっても1.5mも動けない時は、味方の人垣に挟まれている：3秒だけ横へ抜ける
    if (!F.botPos || Math.hypot(F.botPos.x - u.pos.x, F.botPos.z - u.pos.z) > 1.5) { F.botPos = { x: u.pos.x, z: u.pos.z }; F.botPosT = b.t; }
    else if (b.t - F.botPosT > 6) {
      const near = YW_SF_OFF || u.hp < u.maxHp * 0.5 ? null : b.army.nearestEnemy(u, 10, ok);   // 命が五割を切ったら払わず前の横へ抜け（0729 で横の備と組み続けて鉄砲に削られ倒れた）
      if (near) { F.botSF = near; F.botSFT = b.t; F.botPosT = b.t; return; }
      F.botWig = b.t + 3; F.botWigA = Math.random() * Math.PI * 2; F.botPosT = b.t;
    }
    if (F.botWig > b.t) { goTo(p, inp, u.pos.x + Math.cos(F.botWigA) * 12, u.pos.z + Math.sin(F.botWigA) * 12, 1); return; }
    goTo(p, inp, at.x, at.z, 2.5);
  },
};

// 陣立ての厚み（army_depth.js）・命懸けの戦場（lethal.js）・この戦の怖さ（深田と堤の伏兵・横槍）
const DEPTH14_FLIP = { ...DEPTH14, A: { ...DEPTH14.A, team: 1 }, B: { ...DEPTH14.B, team: 0 } };   // K661
k14_yao_wakae.depth = (rt) => (rt.def?.sideFlip ? DEPTH14_FLIP : DEPTH14);   // K661：長宗我部編 c15（大坂方の側）は奥の層の側も入れ替える
// 締めの新手が百六十歩先から来て戦う前に刻限を迎えないよう、大坂へ退く北側から寄せる。
k14_yao_wakae.k780WavePlace = (rt, p) => {
  const lim = (rt.def?.moveLim || 330 * WD) - 20;
  return { x: Math.max(-lim, Math.min(lim, p.x)), z: Math.max(-lim, Math.min(lim, p.z - 55)) };
};
// 12/19 10時 クラウド八尾の持ち主（act bot --mobile 0952 の逆寄せ：波の真ん中が 62→53→40→23m と十五秒に十m ほどしか寄らず、三波で本人の討ち取り2・
//   関所の足跡で段4の後半 e100 7〜28・斬り合い0〜15）：波の寄せ先（anchor）が出所（本人の北五十五歩）のまま動かず、着いた兵はそこで待ち、
//   本人が動けば離れた。波が攻めの間は三秒ごとに寄せ先を本人の所へ移す（道明寺と同じ手。出所・人数・強さは同じ）。?k1219wa=0 で前
k14_yao_wakae.k780WaveTick = (rt, W, dt) => {
  if (/[?&]k1219wa=0\b/.test(globalThis.location?.search || '') || (W.ywT = (W.ywT || 0) - dt) > 0) return;
  W.ywT = 3;
  const p = shMe(rt)?.pos;
  if (p && !W.g.routed && W.g.order === 'attack') W.g.anchor = { x: p.x, z: p.z };
  if (W.ywSp != null && p) { const c = W.g.center ? W.g.center() : W.g.anchor; if (!c || W.g.routed || Math.hypot(c.x - p.x, c.z - p.z) < 60) { if (W.g.speed === 3.4) W.g.speed = W.ywSp; W.ywSp = null; } }
  // 12/25 21:50 UTC クラウド八尾の持ち主（18:40・18:45 の［未］③：逆寄せの二波目・三波目の組が order move のまま本人から百三十→二百二十m へ離れ、
  //   前の波の残りだけが本人に掛かった）：共通の出所の歩き（spawn_hide.js walk）は出た時の出所（本人の北五十五歩）へ歩かせ、本人が動いても行き先が古いまま。
  //   歩きの間は行き先（dest と歩きの的）を三秒ごとに本人の所へ移し（本人の七十m 内で元の攻めへ戻る）、歩きの無い move のままの組は攻めへ戻す。?k1225wm=0 で前
  if (p && !W.g.routed && W.g.order === 'move' && !/[?&]k1225wm=0\b/.test(globalThis.location?.search || '')) {
    const hw = W.g._hideWalk;
    // 12/26 04:30 UTC クラウド八尾の持ち主（03:30 の［未］：二波目が歩直のまま 97→78m を六十秒、78m に三十秒留まり、本人に掛かったのは締めの二十秒前）：
    //   行き先を三秒ごとに移す move は、移すたびに縦隊の組み直しで足が止まっていた。一波目（攻めの寄せ先を本人へ・69→42m を十五秒）と同じく、
    //   歩きを終えて攻めに替え、寄せ先を本人の所へ（出所は見えない所のまま・人数・強さは同じ。走る足は本人の六十m 内で元へ）。?k1226wa2=0 で前
    if (hw && !/[?&]k1226wa2=0\b/.test(globalThis.location?.search || '')) { W.ywSp = hw.keep.speed; W.g._hideWalk = null; W.g._hideD = null; W.g.order = 'attack'; W.g.dest = null; W.g.path = null; W.g.onArrive = hw.keep.onArrive; W.g.anchor = { x: p.x, z: p.z }; }
    else if (hw && W.g.dest && Math.hypot(W.g.dest.x - hw.to.x, W.g.dest.z - hw.to.z) < 1) { hw.to = { x: p.x, z: p.z }; W.g.dest = { x: p.x, z: p.z }; }
    else if (!hw) { W.g.order = 'attack'; W.g.dest = null; W.g.anchor = { x: p.x, z: p.z }; }
    if (!W.ywMv) { W.ywMv = 1; const L = rt._k780j?.log; if (L) L.push(`${rt.t | 0}:歩${hw ? (W.g._hideWalk ? '直' : '替') : '攻'}`); }
  }
  // 12/19 11時半 クラウド八尾の持ち主（act bot --mobile 1130 逆寄せ四波・各二十五人で本人の討ち 0〜2「斬り合う相手が少なくて退屈」）：
  //   波は本人の二十〜三十m まで来るが近い味方と斬り合って本人の前で減っていた → 天王寺と同じく、波は味方の刃にだけ二倍半固く（本人の刃と数・寄せは同じ）、
  //   本人の三十m 内（高さ四m 内）の波の兵から近い順に四人までを本人へ向ける。?k1219wv=0 で前
  if (/[?&]k1219wv=0\b/.test(globalThis.location?.search || '') || !W.g || W.g.routed) return;
  if (!W.g.defMultNpc) W.g.defMultNpc = 2.5;
  const P = shMe(rt);
  if (!p || !P?.alive || P.noTarget) return;
  // 12/26 12:40 UTC クラウド八尾の持ち主（main の act bot --mobile 三本 1221・1224・1226 と 0859・0901：逆寄せの一波二十三人で本人の討 0〜3。
  //   波の真ん中は本人の四十〜五十五m で味方と打ち合ったまま十五〜三十秒留まり、三十m 内の四人だけが本人に掛かっていた）：
  //   本人へ向ける兵を四十五m 内から近い順に六人までにする（波の人数・強さ・出所は同じ）。?k1226wv6=0 で前
  const W6 = !/[?&]k1226wv6=0\b/.test(globalThis.location?.search || ''), NMAX = W6 ? 6 : 4, RAD = W6 ? 45 : 30;
  let on = 0;
  for (const u of W.g.units) if (u.alive && !u.fleeing && u.target === P) on++;
  if (on >= NMAX) return;
  const cand = [];
  for (const u of W.g.units) { if (!u.alive || u.fleeing || u.downed || u.dying || u.target === P) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < RAD && Math.abs(u.pos.y - p.y) < 4) cand.push([d, u]); }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, u] of cand) { if (on >= NMAX) break; u.target = P; u.atk = null; u.aiT = 0; on++; }
};
k14_yao_wakae.lethal = true;
k14_yao_wakae.fearKind = { kind: '二正面', note: '深田と堤の伏兵', w: { flank: 1.5, losses: 1.2 }, line: '横を突かれるぞ！' };
k14_yao_wakae.force = (rt) => ({ a: Math.max(0, 8200 - (rt.flags.ak || 0) * 18), a0: 8200, b: Math.max(0, 10000 - (rt.flags.ek || 0) * 22), b0: 10000 });
// 12/05 05時 クラウド八尾の持ち主（せっかちの bot --mobile 3本に2本、段3の入り 270〜340秒で倒れた：受けた傷は「木村の若江の北の備」「山口弘定の後ろの備」
//   「内藤長秋の後ろの備」の侍と鉄砲＝布陣の表の奥の塊が共通の起こし（fujin_wake）で段2・段3のうちに起き、山口へ向かう本人を内藤・山口の隊と一緒に囲んだ）：
//   木村の後ろの三つの塊は、重成が堤で討たれるまで起こさない（史実も重成の本隊が崩れるまで後ろの備は堤の西に控えた）。討たれた後の続きの段で今まで通り起きる。
//   （段4の入りで起こすと、木村の本隊の鉄砲と三つの塊が一度に掛かり、段4の七秒で倒れた回があった）?k14wh=0 で切る
const K14_WAKE_HOLD = /^(木村の若江の北の備|山口弘定の後ろの備|内藤長秋の後ろの備)/;
k14_yao_wakae.fujinWakeHold = (rt, g) => !(typeof location !== 'undefined' && /[?&]k14wh=0\b/.test(location.search))
  && g.team === 1 && ((!rt.flags.kimuraDone && K14_WAKE_HOLD.test(g.name || '')) || ((rt.flags.step || 0) >= 2 && K14_CHO_HOLD.test(g.name || '')));
// 12/05 08時 クラウド八尾の持ち主（act bot 描かずの足跡：段2の入り 166〜272秒、本人は八尾から若江へ向かう東西の道の北（−9,44 あたり）で
//   「長宗我部の後備え 一」「長宗我部の旗本の後ろ」と百秒打ち合い内藤へ着けず、段2が百六十六秒・975秒の回は段3が三百二十八秒に延びた）：
//   八尾の段が済んだ後は、長瀬川の西の長宗我部の奥の備（後備え・旗本の後ろ・予備）を起こさず、持ち場から二十二歩より前へ出た兵を持ち場へ戻す
//   （史実も盛親は八尾で藤堂を崩した後、若江の木村勢が崩れるのを見て大坂へ退き、若江の野へは出ていない）。?k14wh=0 で切る
const K14_CHO_HOLD = /^長宗我部の(後備え|旗本の後ろ|予備)/;
const K14_LF_OFF = typeof location !== 'undefined' && /[?&]k1228lf=0\b/.test(location.search);   // 12/28 14時 木村の後の二人以下の残りは本人の後ろに付く
const K14_S4K_OFF = typeof location !== 'undefined' && /[?&]k1228s4k=0\b/.test(location.search);   // 12/28 11時 段4 の本隊の受ける刃（紙 docs/specs/k14_s4n_1228.md）
const K14_NT_OFF = typeof location !== 'undefined' && /[?&]k1220nt=0\b/.test(location.search);
const K0102YS = !(typeof location !== 'undefined' && /[?&]k0102ys=0\b/.test(location.search));   // 1/02 K0102YS1：下の allOutSkip
const K14_OF_OFF = typeof location !== 'undefined' && /[?&]k1227of=0\b/.test(location.search);   // 12/27 05時 段2・段3 の守りは本人の手（own）が済むまで外さない（紙 docs/specs/k14_of_1227.md）
const K14_WH4_OFF = typeof location !== 'undefined' && /[?&]k1220wh4=0\b/.test(location.search);
// 12/19 23時 クラウド八尾の持ち主（21時の残り「若江・長瀬川の西で待つ組が上限 250 の四割を占め、段1 の本人の周りへ回す枠が無い」）：
//   描かずの足跡 _k14_tbprobe（携帯の窓・act）で、段1 の 88〜128秒に布陣の表の「長宗我部の後備え 一・二」（長瀬川の西 x −180・行の倍率 2.5 で立つ遠さが広い）が
//   本人の 240〜290m に四十二人立ち、斬り合わず持ち場で待つだけで上限を埋め、本人の三十〜六十m に置く後詰（K281・上限の内）が立てなかった。
//   → 携帯だけ、段1 が済むまで長瀬川の西の長宗我部の奥の四行（後備え 一・二・旗本の後ろ・予備）を取っておきに待たせる（大きな地図には薄い駒で出す）。
//   段2 からは今まで通り立つ（立った後は K14_CHO_HOLD で起こさない）。パソコン・長宗我部編 c15 は前のまま。?k1219ch=0 で前
const YW_CH_OFF = typeof location !== 'undefined' && /[?&]k1219ch=0\b/.test(location.search);
// 12/26 05時半 クラウド八尾の持ち主（足跡 _k14_chorow・_k14_choanc：段2 から長瀬川の西の「長宗我部の後備え 一・二」が、組の寄せ先を本人の近くへ移され、
//   八尾と若江の間の道・若江の田で十〜二十人が本人に掛かった。寄せ先を書き替えていたのは共通の K466（fujin_place.js fujinMoves：付けた武将の二十m 内へ寄る）で、
//   付けた武将が八尾から若江へ動くのに付いて行った＝史実に無い長宗我部勢の若江入り。上の K14_CHO_HOLD の兵ごとの戻しは組の寄せに負けていた）：
//   八尾の段が済んだ後は、長宗我部の奥の備は武将に付いて行かず持ち場に残る（兵は消さない・数と強さは同じ・長宗我部編 c15 は前のまま・?k1226ch=0 で前）
k14_yao_wakae.fujinFollowHold = (rt, g) => !rt.def?.sideFlip && !(typeof location !== 'undefined' && /[?&]k1226ch=0\b/.test(location.search))
  && g.team === 1 && (rt.flags?.step || 0) >= 2 && K14_CHO_HOLD.test(g.name || '');
// 12/26 06時半 同じ持ち主（足跡 _k14_chorow・_k14_choanc 二本目：上の口の後も、組が order move のまま寄せ先を本人の方へ少しずつ移され、
//   若江の田 (86,−94) で本人の二十m に来た。移していたのは共通の全力の寄せ（all_out.js frontSpread の前へ広げる move）。
//   同じ長宗我部の奥の備を、八尾の段が済んだ後は全力の寄せに使わない（兵は消さない・近くに来た敵とは今まで通り斬り合う・c15 は前のまま・?k1226ao=0 で前）
k14_yao_wakae.allOutSkip = (rt, g) => (!(typeof location !== 'undefined' && /[?&]k1226ao=0\b/.test(location.search)) && k14_yao_wakae.fujinFollowHold(rt, g))
  // 12/26 06時50分 同じ持ち主（act bot 3本の段の流れ：段3「山口弘定を追い払う」が 12〜47秒・本人の討ち 0〜1 で済む＝易しすぎ K1497。
  //   山口の隊は段2 の間に全力の寄せで持ち場の百二十m 南の内藤の田へ出て味方に削られ、段3 の入りには六割減っていた〔12/20・12/23 の足跡と同じ〕）：
  //   山口の隊は段3 まで全力の寄せに使わず北の田の持ち場で待つ（兵の数・強さは同じ・近くの敵とは斬り合う・c15 は前のまま・?k1226ym=0 で前）
  // 12/26 13時半 同じ持ち主（足跡 _k14_ymtrace act：上の口で段2 まで北の田に残った山口の隊が、段3 に入った 340秒から全力の寄せで order move→attack にされ
  //   持ち場 (27,−205) から東へ (115,−202) まで九十m 歩き去り、本人〔南から寄る (37,−67)〕は空の田へ着いて段3 の討ち 0〜1 のまま刻限で締まった〔今日の act bot 十六本の段3 討 0〜4〕）：
  //   段3 の間も山口の隊は全力の寄せに使わず持ち場に残す（本人へ打って出る縛り解き〔hunt〕はそのまま・兵の数・強さは同じ・c15 は前のまま・?k1226ym3=0 で段2 までに戻す）
  || (!rt.def?.sideFlip && g === rt.flags?.yamaG && (rt.flags?.step || 0) < (typeof location !== 'undefined' && /[?&]k1226ym3=0\b/.test(location.search) ? 3 : 4) && !(typeof location !== 'undefined' && /[?&]k1226ym=0\b/.test(location.search)))
  // 1/02 立身の係 K0102YS1（①の足跡 12 本に 1 本：本人が伏せ槍と打ち合う間に、横の備の残り六人が全力の寄せの move で三百m 先へ離れ、本人の目当てがそちらへ移って①が締まらない）：
  //   山口・盛親の旗本と同じに、①の間は横の備と伏せ槍を全力の寄せに使わない（兵の数・強さは同じ・近くの敵とは斬り合う・c15 は前のまま・?k0102ys=0 で前。紙 docs/specs/k0102_yao_ys1.md）
  || (K0102YS && !rt.def?.sideFlip && (rt.flags?.step || 0) === 1 && (g === rt.flags.choSide || g === rt.flags.fuseG))
  // 12/26 07時半 同じ持ち主（足跡 _k14_choord：盛親の旗本〔床几の陣を守り動かない・AR3・AT3〕が 139秒に全力の寄せ（all_out.js frontSpread の sendFront）で
  //   hold→move にされ、八尾の本陣を出て前へ歩き 9→1 人まで削られ、段4 の 477秒には残りが move のまま一点に重なった）：
  //   盛親の旗本は全力の寄せに使わず本陣に残す（兵は消さない・近くの敵とは斬り合う・c15 は前のまま・?k1226hg=0 で前）
  || (!rt.def?.sideFlip && g === rt.flags?.choG && !(typeof location !== 'undefined' && /[?&]k1226hg=0\b/.test(location.search)));
k14_yao_wakae.fujinRowHold = (rt, r) => isTouchYW && !YW_CH_OFF && !rt.def?.sideFlip && !((rt.flags?.step || 0) >= 2) && /^ywC[1-4]$/.test(r.key || '');
k14_yao_wakae.fujinHoldOnMap = true;
k14_yao_wakae.date = () => '慶長二十年（1615）五月六日　朝・初夏　河内国 若江・八尾';
// 下知は十四・六秒で終わる。予約を一斉に縮めると、六つの声が重なり、
// 最後の下知を聞く前に戦が始まるため、話は順に読み終えてから進む。
k14_yao_wakae.history = '慶長二十年（1615）五月六日、大坂夏の陣で大坂方は城を出て河内の田の中で徳川方を迎え撃った。同じ日の道明寺では、のちに後藤又兵衛も討たれた。若江では木村重成のおよそ四千七百が、井伊直孝の赤備えおよそ三千二百と正面からぶつかった。木村勢は藤堂勢の右翼を退けたが、井伊勢との戦いで山口弘定・内藤長秋らが討たれ、重成も井伊家の安藤重勝（長三郎）に討たれた。二十三歳であった。八尾では長宗我部盛親のおよそ五千三百が長瀬川の堤に兵を伏せ、寄せてきた藤堂高虎の先手を一斉に迎え撃って崩し、藤堂高刑・桑名吉成ら藤堂家の将が次々に討たれた。しかし若江の木村勢が崩れると、横を突かれるのを恐れた長宗我部は大坂へ退いた。藤堂・井伊とも損害が大きく、翌日の天王寺・岡山の戦いでは先手を外された。\n重成の首実検で、兜に香が焚き込められていたのを家康が褒めたという話は、後の書物に伝わる逸話である。主人公の組の動き、二つの戦場の間の道のり（実は二キロあまり）は遊びのための筋書きで、兵の数は史料により異なる。';

// 倒す数（kaito 11/2 O）：右上の目標に「（倒した数／倒す数）」。段が進む判定と同じ数え方（stages.js）
KILLS.k14_yao_wakae = (rt) => {
  const F = rt.flags;
  if (F.ending || !F.step || F.step === 4 || !F.stepN) return null;
  if (F.step === 3 && F.ihT && F.ihT.ph !== 2) return null;   // 1/02 競4-2：庵原を救うまでは数を出さない（札の字だけ）
  if (F.step === 1) {
    const need = [F.stepG, F.fuseG].reduce((n, g) => n + g.units.length - Math.floor(g.units.length * KEEP), 0);
    return cut(need, yaoLeft(F.stepG) + yaoLeft(F.fuseG));
  }
  return cut(F.stepN, stepAlive(F), Math.round(F.stepN * KEEP));
};
// 11/18 クラウド持ち主（act bot 316秒 達成・討ち取り20・受けた傷 侍24だけ「もっと重く斬り合いたい」）：
//   八尾（段1）・内藤（段2）・山口（段3）で、本人から二十歩内に来た敵の組を一つだけ本人へ向ける（根白坂・木津川口の huntPlayer と同じ形）。
//   敵の数・強さは変えない。本人の命が六割半を切ったら、組が崩れたら、持ち場に縛られた組（伏せ槍・堤の木村・盛親の旗本）は向けない。
function huntPlayer(rt, F, dt) {
  if (SH.flip) return;   // K661：元の本人へ敵を向ける所（c15 の本人は長宗我部の側）
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  const on = P?.alive && F.step >= 1 && F.step <= 3 && !F.next && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  // 11/18 03時 クラウド持ち主：内藤（段2）・山口（段3）の隊は持ち場に縛る stay のため、兵が本人を狙う決まり（army_think の pull）から外れ、
  //   本人の4歩内に入る敵が0〜3人・命は段4まで100のままだった。その段の隊だけ、隊の真ん中が持ち場から二十歩内の間は縛りを解き、本人へ打ち掛からせる。
  //   二十歩より出たら縛り直す（六十歩先まで追わせない決まりは守る）。本人の命が六割半を切ったら縛り直す。
  for (const [g, at, s] of [[F.naitoG, NAITO, 2], [F.yamaG, YAMA, 3]]) {
    if (!g) continue;
    if (g.routed || g.order === 'flee') { g.npcTakeMult = null; if (g._shield) { g._shield = false; for (const u of g.units) u.invuln = false; } continue; }
    g.center(c);
    // 手前で戦う本人へ打って出た隊を、次の探索で直ちに持ち場へ縛り直さない。
    const advancing = !F.stepNear && g.focus === P && Math.hypot(P.pos.x - at.x, P.pos.z - at.z) < (s === 3 ? 110 : 80);
    // 12/23 12時半 クラウド八尾の持ち主（足跡 _k14_naprobe.mjs act --mobile：段2 で内藤の隊は本人へ打って出て持ち場の四十三m 外に出た所で本人が着き〔stepNear〕、
    //   縛りの輪が三十五→二十m に縮んで持ち場へ縛り直され、十二人が本人を狙うのに二十〜三十m 先で止まり、279〜312秒 本人の討ち取り0・隊は味方の押しで崩れた）
    //   → 本人が隊の真ん中の四十m 内にいる間は、着いた後も輪を五十五m（六十歩の内）に保つ（数・強さは同じ・?k1223nl=0 で前）
    const engaged = !YW_NL_OFF && F.step === s && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 40;
    // 12/26 21時 クラウド八尾の持ち主（足跡 _k14_ymtrace2 段3 428秒：山口の隊は本人へ打って出て〔advancing〕、本人の二十七m〔engaged〕でも輪が三十五m のままで
    //   持ち場の三十八m で縛られ、本人の四〜五m に立って振らずに並んでいた）：打って出て本人と組み合った時は、輪を広い方（五十五m＝六十歩の内）にする。?k1226lr=0 で前
    const free = on && F.step === s && Math.hypot(c.x - at.x, c.z - at.z) < (advancing && engaged && !YW_LR_OFF ? 55 : advancing ? 35 : engaged ? 55 : 20);
    g.stay = !free;
    // 11/18 04時 クラウド持ち主：act bot の足跡（3秒ごと）で、段2・段3の間 本人の二十五歩内の敵は0人＝内藤・山口の隊は本人が八尾から駆け戻る前に
    //   井伊の先手だけで討たれ尽くし（段2は37秒・段3は35秒で済）、本人は空の田を走って通り過ぎていた（「27人を無傷で討った」「歯ごたえがない」）。
    //   本人の三十歩内にその隊の兵が一人もいない間は、味方の刃と玉を通さない（槍を合わせて押し合う絵は残す）。本人が寄ったら元の固さに戻す。
    // 04:30 寄った時に印を一度に外すと、味方の玉と槍が本人の前の兵を先に取った（act bot 討ち取り3の回）。兵ごとに、本人の十四歩より外の者だけ守る。
    //   本人が寄らずに刻限が来れば、段の救い（late）で隊は退く。
    // 11/18 22時 クラウド持ち主（足跡 3/9→7/9 のまま段3が五十秒止まった・本人は木村の本隊と打ち合い、残りの山口の兵は十四歩外で守られ味方も討てない）：
    //   段を締めるまで残り二人を切ったら守りを外し、味方の押しで締めさせる。
    // 12/27 05時 クラウド八尾の持ち主（足跡 _k14_ymkstack：段3 山口の隊 19 人を本人でない刃が 17 討ち、うち 12 は締め〔fin〕で守りが外れた後・本人の周りの味方 20〜28 人）：
    //   締めで守りを外すのは、その段の本人の手（締めの own と同じ）が済んだ後だけ。手が済むまで本人でない刃は一割五分。?k1227of=0 で前
    const ownOK = K14_OF_OFF || F.step !== s || F._ywOwnS !== s || F._ywOwnTk >= 2 || (F._ywOwnTk >= 1 && F._ywOwnNear >= 10) || F._ywOwnNear >= 20;
    const fin = ownOK && F.step === s && F.stepN && (F.stepN - stepAlive(F)) >= Math.round(F.stepN * (1 - KEEP)) - 2;
    const far = F.step <= s && !fin && !(F.step === s && F.pushed);
    // 刃を減らすだけでは井伊の先手の鉄砲（十挺）の玉が通り、二十秒で六人が倒れた。味方の刃と玉は甲冑で弾く印（invuln：本人の一撃は通る）を付け外しする。
    // 本人の近くでも味方が先に討ち尽くさないよう、押しが強まるまで相手を残す。本人の攻撃は通る。
    if (far || g._shield) {
      for (const u of g.units) if (u.alive) u.invuln = !!(far && dist(u.pos, P.pos) > 14);
      g._shield = far;
    }
    // 12/20 04時半 クラウド八尾の持ち主（足跡 _k14_s23probe 段3 312〜340秒：本人は山口の隊の二〜十六m に立つのに、十四歩内の守りの外れた兵を
    //   藤堂の後詰・井伊の手勢の後が先に斬り（斬り合い 5〜9）、段3 の本人の討ち 0・隊は 19→11 で締まった）：守りのある間は、この隊が本人でない兵から
    //   受ける刃を三割五分に（鳥取・川田と同じ共通の口 npcTakeMult。本人の刃・数・強さは同じ）。締め（fin）・刻限（pushed）で外す。?k1220nt=0 で前
    if (!K14_NT_OFF) g.npcTakeMult = far && F.step === s ? (ownOK ? 0.35 : 0.15) : null;
  }
  // 11/18 16:50 UTC クラウド持ち主：act bot 段1（八尾・159秒）で本人の討ち取り1（前の回も1・6・3）＝横の備と立った伏せ槍を、
  //   本人が着く前と脇にいる間に藤堂勢・井伊の騎馬が先に斬り尽くしていた。段2・段3と同じく、本人の十四歩より外の兵だけ味方の刃と玉を弾く。
  //   刻限（STEP_T[1]＝六十秒・F.pushed）を過ぎたら外し、味方の押しで段を締める（段1を延ばさない）。
  for (const g of [F.choSide, F.fuseG]) {
    if (!g) continue;
    const sh = F.step === 1 && !F.next && !F.pushed && !g.ambush && !g.routed && g.order !== 'flee';
    // 12/12 10時 クラウド八尾の持ち主（act bot --mobile 描かずの足跡 4秒ごと：130秒 本人の十四歩内に横の備と伏せ槍が二十四人・本人を狙う者二十人なのに、
    //   二十四人とも invuln＝本人の刃でも下限で手傷を負って退くだけ（army_combat playerMayKill）で討ち取り0・段1〜3 で本人の討ち取り各1）：
    //   上の書き置きのとおり、本人の十四歩より外の者だけ弾く（段2・段3・木村の本隊と同じ）。?k1212s1=0 で前
    const near14 = !(typeof location !== 'undefined' && /[?&]k1212s1=0\b/.test(location.search));
    if (sh || g._shield) { for (const u of g.units) if (u.alive) u.invuln = sh && (!near14 || dist(u.pos, P.pos) > 14); g._shield = sh; }
  }
  // 11/18 17:00 UTC クラウド持ち主：段4（堤の木村）で本人の討ち取り 0〜3（百秒余り討ち取り0の回あり）＝木村の旗本を井伊の先手が先に取る。
  //   木村が討たれるまで、本人の十四歩より外の旗本だけ味方の刃と玉を弾く（木村重成本人の守り storyGuard には触らない）。段の長さは木村の討死で決まるので延びない。
  if (F.kimuraG) {
    // 11/19 08時 クラウド持ち主（描かずの足跡）：段3（北の田の山口）の間に井伊の先手が堤の木村の本隊へ寄り、十八人が五〜十人に減って段4の山が痩せていた
    //   （段4で本人の討ち取り1、木村は長引きの救いで倒れる回）。木村の本隊は段4まで堤で持ちこたえる（史実も重成の討死まで崩れず）→段1〜段4の間、同じく本人の十四歩外は弾く。
    const sh = F.step >= 1 && F.step <= 4 && !F.kimuraDone && !F.kimuraG.routed;
    // 同じ足跡で、木村の本隊の兵が寄せる赤備えを追って堤から二十歩東の田（14,-77 など）へ出て、北の田の山口へ向かう本人の道で打ち合い、
    //   本人は命を六割削られ避けに入って段3・段4が延びた（638秒の回）。段3までは堤から十歩より東へ出た兵を堤へ戻す（段4は本人を迎えて打ち合う）。
    const leash = F.step >= 1 && F.step <= 3 && !F.kimuraG.routed;
    for (const u of F.kimuraG.units) {
      if (u === F.kimuraU || !u.alive) continue;
      if (leash && !u.fleeing && u.pos.x > WAKAE.x + 10 && !(u.target === P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 6)) {
        u.target = null; u.moveTo = { x: WAKAE.x + 2, z: Math.max(-120 * WD, Math.min(-72 * WD, u.pos.z)) }; u.aiT = 1.5;
      }
      if (sh) { u.invuln = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 14; u._ykSh = true; }
      else if (u._ykSh) { u.invuln = false; u._ykSh = false; }
    }
    // 12/28 11時 クラウド八尾の持ち主（足跡 _k14_s4sam に倒れ手を足した act SPEED=4 一本：段4 の入りで本人を狙って三〜九m まで来た旗本の侍四人を、
    //   本人の組下（名の無い組・本人の三〜六m）が三人・井伊の後詰が一人斬り、本人の討は 18 のまま＝十四歩内で守りが外れた侍を本人のそばの味方が取る）
    //   一割五分の刃（npcTakeMult）を試した足跡二本目でも、本人が削った侍を庵原の二番が三m で取り本人の討は 10 のまま）
    //   → 段4 で木村が討たれるまで、旗本の侍は本人でない刃・矢玉では命三割五分より下がらない（真田丸の番の槍と同じ共通の傷の上限の口 heroFinishCap の u._k780cap。
    //   前の口は包んで残し、段を出れば外す。数・強さ・本人の刃・描く物は同じ）。?k1228s4k=0 で前
    const s4k = !K14_S4K_OFF && F.step === 4 && sh;
    for (const u of F.kimuraG.units) {
      if (u.type !== 'samurai' || u === F.kimuraU) continue;
      if (s4k && u.alive && !u._k14ab) { const pv = u._k780cap; u._k14ab = pv || 1; u._k780cap = (am, sr) => { if (pv) am = pv(am, sr); return sr && sr.isPlayer ? am : Math.min(am, Math.max(0, u.hp - u.maxHp * 0.35)); }; }
      else if (!s4k && u._k14ab) { u._k780cap = u._k14ab === 1 ? null : u._k14ab; u._k14ab = 0; }
    }
  }
  // 12/05 05時 クラウド八尾の持ち主：起こし（fujin_wake）を止めても、木村の後ろの三つの塊（K14_WAKE_HOLD）は寄せる赤備えとの斬り合いに引かれて
  //   段2・段3のうちに持ち場から五十m 余り出て、山口へ向かう本人を囲んだ（せっかち --mobile 236秒 山口弘定の後ろの備 一・351秒 木村の若江の北の備 一 で倒れた）。
  //   重成が討たれるまでは、木村の本隊と同じく持ち場から二十二歩より前へ出た兵を持ち場へ戻す（本人と六歩内で斬り合う者は除く・数と強さは同じ）。?k14wh=0 で切る
  if (!(typeof location !== 'undefined' && /[?&]k14wh=0\b/.test(location.search))) {
    for (const g of rt.army.groups) {
      if (g.team !== 1 || g.routed || !(g.count > 0)) continue;
      const cho = K14_CHO_HOLD.test(g.name || '');
      if (cho && !g._k14Home && g.anchor) g._k14Home = { x: g.anchor.x, z: g.anchor.z };   // 長宗我部の奥の備は八尾の段のうちに持ち場を覚える
      if (cho ? (F.step || 0) < 2 : (F.kimuraDone || !K14_WAKE_HOLD.test(g.name || ''))) continue;
      if (!g._k14Home) { if (!g.anchor) continue; g._k14Home = { x: g.anchor.x, z: g.anchor.z }; }
      const H = g._k14Home;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.gone) continue;
        const dh = Math.hypot(u.pos.x - H.x, u.pos.z - H.z);
        // 12/20 03時 クラウド八尾の持ち主（足跡 _k14_nkprobe：段4 の堤の間「内藤長秋の後ろの備 二」二十四人が攻めの下知で味方を狙うのに、
        //   狙う相手は二十七〜四十七m 先＝持ち場の二十二歩から出るたびに戻され、百三十秒 斬り合い 0〜数人で行き来していた）：
        //   段4 からは、本人でない味方を狙う者だけ四十五歩まで出す（本人を囲ませない決まりは同じ・数と強さも同じ）。?k1220wh4=0 で前
        const tgA = !cho && !K14_WH4_OFF && F.step >= 4 && u.target && u.target.alive && u.target !== P && u.target.team !== g.team;
        if (dh <= (tgA ? 45 : 22) || (u.target === P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 6)) continue;
        // 12/05 13時 クラウド八尾の持ち主（戦略家 bot --mobile 338秒 ★「長宗我部の後備え 一 一」12人が最多2人の敵に五人討たれた）：
        //   四歩内の敵と打ち合う最中の者まで背を向けて戻され、一方的に斬られた。持ち場から四十歩内で四歩内の敵と斬り合う者は戻さない（四十歩より出たら今まで通り戻す）
        const tg = u.target;
        if (dh <= 40 && tg && tg.alive && tg.team !== g.team && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 4) continue;
        u.target = null; u.atk = null; u.moveTo = { x: H.x + (u.pos.x - H.x) / dh * 12, z: H.z + (u.pos.z - H.z) / dh * 12 }; u.aiT = 1.5;
      }
    }
  }
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.fixed || g.noAI || g.ambush || g.order === 'flee' || g.order === 'retreat') return false;
    g.center(c);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 30;   // 11/18 08時：二十歩では寄る組が少なく、act bot 三回に二回 無傷。三十歩の組まで本人へ向ける
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; if (g.order === 'hold') g.order = 'attack'; F._hunter = g; return; }
}

// 11/18 09:50 UTC クラウド持ち主（act bot「21人を無傷で討った」が三回に一回のまま・突き35/当たり35）：
//   本人の前からの打ち込みは構えで受け流され、傷は横と後ろからの刃と矢玉でしか入らない。本人の三歩内で味方と斬り合う敵は、
//   近い二人まで本人へ振り向く（脇を突かれた者が向き直る・川田と同じ形）。あわせて、その段の隊（内藤の弓・山口の鉄砲）の飛び道具は
//   本人が四十歩内なら本人を狙う（若江で木村勢が田の畦から撃ちかけた）。敵の数・強さは変えない。本人の命が六割半を切ったら止める。
function huntTurn(rt, F, dt) {
  if (SH.flip) return;   // K661：元の本人を助ける所（c15 の本人は長宗我部の側）
  if ((F._turnT = (F._turnT || 0) - dt) > 0) return;
  F._turnT = 0.4;
  const P = rt.player.u;
  // 22:30 段4（堤の木村）も本人の三歩内で味方と斬り合う敵は近い二人まで振り向く（無傷の回が三回に一回のまま）
  const on = P?.alive && F.step >= 1 && F.step <= 4 && !F.next && P.hp >= P.maxHp * 0.65;
  const g = F.step === 2 ? F.naitoG : F.step === 3 ? F.yamaG : F.step === 1 ? F.choSide : null;
  if (g) {
    const want = on && !g.routed && g.order !== 'flee';
    for (const u of g.units) {
      if (!u.alive || (u.type !== 'gun' && u.type !== 'bow') || u.fleeing) continue;
      const dP = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), near = want && dP < 40;
      // 11/18 23時 クラウド持ち主（描かずの足跡・段1の百二十秒で本人への発砲0）：射線に味方（手勢・組・騎馬）が立つと射手は射線の空いた別の敵へ筒を向け直すが、
      //   ここが〇・四秒ごとに本人へ戻すので、構えたまま一発も撃たなかった。射線が空いている時だけ本人へ向け直す（塞がれていれば目の前の敵を撃つ）。
      if (near && u.target !== P && !rt.army.allyInLine(u, P, dP)) { u.target = P; u.aiT = 0; }
    }
  }
  // 12/05 15:55 UTC クラウド八尾の持ち主（せっかち bot --mobile 1358・1420：段3の終わり〜段4の入りで本人が堤の三十歩前後に立ち止まると、
  //   木村の本隊の鉄砲が射程の内の味方（井伊の先手）に構わず本人だけを撃ち続け、305秒・291秒で倒れた）：段3・段4の間、木村の本隊の鉄砲で
  //   本人を狙うのは二挺まで（本人の命が半分を切れば一挺）。余る筒は射程の内で射線の空いた一番近い味方へ向ける（鉄砲の数・強さは同じ）。?k14ks=0 で切る
  if (P?.alive && (F.step === 3 || F.step === 4) && !F.next && F.kimuraG && !F.kimuraG.routed && !(typeof location !== 'undefined' && /[?&]k14ks=0\b/.test(location.search))) {
    const cap = P.hp < P.maxHp * 0.5 ? 1 : 2;
    let n = 0;
    for (const u of F.kimuraG.units) {
      if (!u.alive || u.type !== 'gun' || u.fleeing || u.target !== P) continue;
      if (++n <= cap) continue;
      let best = null, bd = (u.range || 40) * 0.85;
      for (const o of rt.army.units) {
        if (!o.alive || o.team !== P.team || o.isPlayer || o.fleeing || o.isStruct || o.civ || o.gone) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < bd && !rt.army.allyInLine(u, o, d)) { bd = d; best = o; }
      }
      if (best) { u.target = best; u.watch = null; u.aiT = 1.2; }
    }
  }
  // 12/05 20:05 UTC クラウド八尾の持ち主（せっかち bot --mobile 1958：木村の討死の後の続きの段「八尾の堤」で、堤の鉄砲組 G7 と前の段の殿の鉄砲組が
  //   本人だけを撃ち、353〜371秒に鉄砲で命100→0＝倒れた）：続きの段の間も、敵の鉄砲で本人を狙うのは二挺まで（命が半分を切れば一挺）。
  //   余る筒は射程の内で射線の空いた一番近い味方へ向ける（鉄砲の数・強さは同じ）。?k14ks=0 で切る
  if (P?.alive && F.k652m === 'on' && F.dp?.on !== false && !(typeof location !== 'undefined' && /[?&]k14ks=0\b/.test(location.search))) {
    const cap = P.hp < P.maxHp * 0.5 ? 1 : 2;
    let n = 0;
    for (const u of rt.army.units) {
      if (!u.alive || u.team === P.team || u.type !== 'gun' || u.fleeing || u.group?.routed || u.group?.order === 'flee' || u.target !== P) continue;
      if (++n <= cap) continue;
      let best = null, bd = (u.range || 40) * 0.85;
      for (const o of rt.army.units) {
        if (!o.alive || o.team !== P.team || o.isPlayer || o.fleeing || o.isStruct || o.civ || o.gone) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < bd && !rt.army.allyInLine(u, o, d)) { bd = d; best = o; }
      }
      if (best) { u.target = best; u.watch = null; u.aiT = 1.2; }
    }
  }
  if (!on) return;
  // 11/18 22時 クラウド持ち主（描かずの足跡）：立った伏せ槍は本人へ駆けるが、間の藤堂・赤備えと打ち合ったまま本人の二十〜三十歩先に三十秒留まり、
  //   本人の命は減らず討ち取り1だった。本人の二十五歩内で味方と打ち合う伏せ槍は、本人を狙う者が四人になるまで本人へ向き直る。
  // 11/19 06時 クラウド持ち主（描かずの足跡）：四人が一度に掛かると本人は囲まれて退き続け、伏せ槍と三十秒余り打ち合わず討ち取り0〜1（段1）→三人まで。
  if (F.step === 1 && F.fuseG && !F.fuseG.ambush && !F.fuseG.routed && F.fuseG.order !== 'flee') {
    let n = 0;
    for (const u of F.fuseG.units) if (u.alive && u.target === P) n++;
    for (const u of F.fuseG.units) {
      if (n >= 3) break;
      if (!u.alive || u.fleeing || u.downed || u.dying || u.target === P || !u.target?.alive || u.target.team !== P.team) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25) { u.target = P; u.aiT = 0; n++; }
    }
  }
  // 23時：本人を狙って寄る槍・刀が、間に立つ味方（手勢・組・騎馬）に阻まれ、本人の五〜十歩先で十数人が構えたまま何もしていなかった（段1の百二十秒で本人へ打ち込み一）。
  //   本人を狙う者で、目の前（二歩半内）の味方が本人への道をふさぐ者は、その味方と斬り合う（ふさぐ者が倒れるか退けば、また本人へ寄る）。
  if ((F._blkT = (F._blkT || 0) - 0.4) <= 0) {
    F._blkT = 1.2;
    for (const u of rt.army.units) {
      if (!u.alive || u.team === P.team || u.target !== P || u.fleeing || u.downed || u.atk || u.type === 'gun' || u.type === 'bow' || u.isStruct || u.group?.ambush || u.group?.routed || u.group?.order === 'flee') continue;
      const ax = P.pos.x - u.pos.x, az = P.pos.z - u.pos.z, L = Math.hypot(ax, az);
      if (L < 3.5 || L > 12) continue;
      let bl = null, bt = 3;
      for (const o of rt.army.units) {
        if (!o.alive || o.team !== P.team || o.isPlayer || o.fleeing || o.isStruct || o.civ || Math.abs(o.pos.x - u.pos.x) > 2.6 || Math.abs(o.pos.z - u.pos.z) > 2.6) continue;
        const t = ((o.pos.x - u.pos.x) * ax + (o.pos.z - u.pos.z) * az) / L;
        if (t < 0.2 || t > 2.6) continue;
        if (Math.hypot(o.pos.x - u.pos.x - ax / L * t, o.pos.z - u.pos.z - az / L * t) < 1 && t < bt) { bt = t; bl = o; }
      }
      if (bl) { u.target = bl; u.aiT = 0; }
    }
  }
  // 23時：三歩では本人の突きで先に崩れて振り向けない回が三回に二回（受けた傷0）→四歩内の者まで
  let a = null, ad = 16, b = null, bd = 16;
  for (const u of rt.army.units) {
    if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || u.downed || u.dying || u.atk || u.type === 'gun' || u.type === 'bow' || u.mounted) continue;
    if (u.target === P || !u.target || !u.target.alive || u.target.team !== P.team || u.group?.routed || u.group?.ambush) continue;
    const d = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
    if (d >= 16) continue;
    if (d < ad) { b = a; bd = ad; a = u; ad = d; } else if (d < bd) { b = u; bd = d; }
  }
  for (const u of [a, b]) if (u) { u.target = P; u.aiT = 0; }
}

// 戦の進行の札（段）：F.step の 1〜5
setStages('k14_yao_wakae', [[STEP_TEXT[1]], [STEP_TEXT[2], 2], [STEP_TEXT[3], 3], [STEP_TEXT[4], 4]]);

// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：八尾・若江の戦場を建てる所だけを出す。
//   長宗我部編 c15 は yaoField(rt) を呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。徳川の setup の順は変えない
// 12/27 03時 クラウド八尾の持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎる」・act bot --mobile 0237/0239/0242：
//   木村の討死の後の続きの五段〔木村の家来・長宗我部の殿・堤の鉄砲組・木村主計の殿・増田盛次〕が六〜五十五秒ごとに〔済〕＝一戦に〔済〕九つ）：
//   続きの五段を一つの任務『若江と八尾に残る豊臣の手を追い崩す』にまとめ（共通の missionGroups）、中の段が済んでも〔済〕にせず
//   最後の段で一度だけ〔済〕（山崎 k1225ymo と同じ monoKeepOpen）。〔済〕は一戦に五つ。段・敵の数・強さ・刻限は同じ。紙 docs/specs/k14_mono_1227.md・?k1227mo=0 で前
if (typeof location === 'undefined' || !/[?&]k1227mo=0(&|$)/.test(location.search)) {
  k14_yao_wakae.missionGroups = [[/^(堤に残った木村の家来を追い払え|八尾から退く長宗我部の殿を崩せ|堤から撃つ長宗我部の組を追い落とせ|大坂へ退く木村主計の殿を押し崩せ|斬り込んで来る増田盛次の組を討て)/, '若江と八尾に残る豊臣の手を追い崩す']];
  const keep = { rt: null, includes(id) {
    const rt = this.rt;
    if (id !== 'mono0' || !rt || rt.def !== k14_yao_wakae) return false;
    if (rt.objectives?.find((x) => x.id === 'mono0')?.state === 'done') return true;   // 最後の段で〔済〕になった行は締めの片付けで消さず残す
    const dp = rt.flags?.dp;
    if (!dp?.steps) return false;
    for (let j = (dp.i ?? -1) + 1; j < dp.steps.length; j++) if (dp.steps[j]?.kind === 'fight' && !dp.steps[j].skip) return true;
    return false;
  } };
  k14_yao_wakae.monoKeepOpen = keep;
  const up0 = k14_yao_wakae.update;
  k14_yao_wakae.update = function (rt, ...a) { keep.rt = rt; return up0.call(this, rt, ...a); };
}

export const YAO_WORLD = k14_yao_wakae.world;
export const YAO_TIMESLIP = k14_yao_wakae.timeslip;
export function* yaoField(rt) { timeslipField(rt); yield* yaoScenery(rt); }
// 行き先を置く物差し（手で数を写さない）。北が −z・東が +x。長瀬川（八尾の堤）は x −55 ほど、藤堂は東から
export const YAO_AT = { yao: YAO, yaoFront: YAO_FRONT, choA: CHO_A, fuse: FUSE, flank: FLANK, todoHq: TODO_HQ, nagase: NAGASE, road: ROAD };
export { k14_yao_wakae };
export default k14_yao_wakae;
// K652②（11/25 Sanae）：木村の討死の後の続きの段（堤の残り・長宗我部の殿）。tokugawa_more.js（yaoField は触らない）
import { moreSteps, MORE } from './tokugawa_more.js';
moreSteps(k14_yao_wakae, MORE.k14_yao_wakae);
// 01/02 11時 クラウド八尾の持ち主（K1497・紙 docs/specs/k14_tono_cap_0102.md 直し五）：続きの段の組は本人の八十〜百五十m 先に出て、
//   本人が組み合う前に刻限三十五秒（timeoutWin）で退いて段が替わり、〔済〕が出ていた。出所（K153 の見えない所）は触らず、
//   上田・天王寺・岡山と同じ共通の口を付ける：本人がその段で一人討つまでは刻切れを五十秒まで延ばし（killFirst）、近くに居ただけでは済まさず（nearKill）、
//   討たずに刻切れで済んだ段は〔済〕を出さない（timeoutNoMark）。敵の数・強さ・出所は同じ。?k0102kf=0 で前
if (MORE.k14_yao_wakae && !(typeof location !== 'undefined' && /[?&]k0102kf=0\b/.test(location.search))) Object.assign(MORE.k14_yao_wakae, { killFirst: 50, nearKill: true, timeoutNoMark: true });
// 01/02 13時 クラウド八尾の持ち主（act bot --mobile 描かず 1247-2：続きの段の終い『増田盛次の組』の間に、前の段で討ち減らして済んだ『殿の鉄砲 残り』が
//   崩れず本人を狙い続け、山口の隊と三つに囲まれて命 100→0 を三十秒で失い 833秒で倒れた）：三木と同じ共通の口 wonFlee を付け、討ち減らして済んだ段の残りも
//   刻切れと同じく崩して逃がす（消さない・走って去るだけ。段の数・敵の数・強さは同じ）。?k0102yw=0 で前
if (MORE.k14_yao_wakae && !(typeof location !== 'undefined' && /[?&]k0102yw=0\b/.test(location.search))) MORE.k14_yao_wakae.wonFlee = true;
// 12/19 11時 クラウド八尾の持ち主（関所の足跡 _k14_gp4：続きの段『長宗我部の殿』の寄せ十四人が段の始めに本人の六十m 先で hold のまま立ち、
//   刻限三十五秒の段で本人の討ち取りが0の段が四つ）：共通の波待ち（wave_gather.js・二十人に足りない組を出所で最長二十四秒待たせる）が続きの段の寄せを止めていた。
//   木津川口と同じく、続きの段の組だけ波を待たせない（k781solo。数・強さ・出所・寄せ方は同じ）。?k1219ms=0 で前
const YW_KW_OFF = typeof location !== 'undefined' && /[?&]k1224kw=0\b/.test(location.search);
// 12/24 21時半 クラウド八尾の持ち主（足跡 prototype/tools/_k14_kwprobe.mjs：救いの後、木村は命一で五十秒立ったまま、遊び手の bot は命百でも
//   囲まれ・孤立の退き（共通の survive）に入り続け、木村の四〜十一m から七十一m まで下がって味方が討った＝任務「木村重成を若江の堤で討つ」が本人の手で済まない）
//   → 救いの後・木村が四十五m 内（本人のとどめ待ちの間合い）・本人の命が四割より多い間は、bot は退かずに木村へ掛かる（遊び手の側だけ。敵の数・強さ・刃は同じ）。?k1224bd=0 で前
const YW_BD_OFF = typeof location !== 'undefined' && /[?&]k1224bd=0\b/.test(location.search);
function ywKwDuel(b) {
  const F = b.flags, P = b.player?.u, K = F?.kimuraU;
  if (YW_BD_OFF || !P?.alive || F.step !== 4 || !F.kimuraRescue || F.kimuraDone || !K || !standing(K) || K.noTarget) return false;
  if (!(Math.hypot(K.pos.x - P.pos.x, K.pos.z - P.pos.z) < 45 && Math.abs(K.pos.y - P.pos.y) < 3 && P.hp > P.maxHp * 0.4)) return false;
  // 12/25 00時 クラウド八尾の持ち主（act bot --mobile 3本の一本目 416秒で倒れた：救いの間に木村へ歩み寄る間、「内藤長秋の後ろの備 二」の侍に囲まれ
  //   命 90→29 を三秒で失い、四割を切ってから退いても間に合わなかった）→ 本人の四m 内に木村の外の敵が三人より多い間は掛からず、共通の退き（survive）に任せる
  //   （遊び手の側だけ。敵の数・強さ・刃は同じ。待ちは二十m 内なら七十五秒あるので一度退いても間に合う）。?k1225bs=0 で前
  if (YW_BS_OFF || !b.army) return true;
  if (F._k14BsT === b.t) return F._k14BsV;
  let n = 0;
  for (const o of b.army.units) {
    if (o === K || o.team === P.team || !o.alive || o.fleeing || o.downed || o.isStruct || o.noTarget) continue;
    const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z;
    if (dx * dx + dz * dz < 16 && ++n >= 3) break;
  }
  F._k14BsT = b.t; F._k14BsV = n < 3;
  return F._k14BsV;
}
const YW_BS_OFF = typeof location !== 'undefined' && /[?&]k1225bs=0\b/.test(location.search);
// 12/25 14時 クラウド八尾の持ち主（10:35 の［未］締めの逆寄せで本人が斬れない）：足跡 _k14_wvprobe に bot の層を足した＝波の兵が本人の四m に来ると
//   共通の survive（囲み・孤立で退く）が立ち、命 100 のまま気力 100→4 まで走って退き続けた（642〜788秒・本人の振り0）。人は命が有るうちは波と斬り合う
//   → 逆寄せの波の間は命が五割を超える間だけ受けて立つ（越前と同じ口・bot の頭だけ・波の数と強さは同じ）。?k1225wd=0 で前
const YW_WD_OFF = typeof location !== 'undefined' && /[?&]k1225wd=0\b/.test(location.search);
const YW_LK_OFF = typeof location !== 'undefined' && /[?&]k1225lk=0\b/.test(location.search);
const YW_LR_OFF = typeof location !== 'undefined' && /[?&]k1226lr=0\b/.test(location.search);
const YW_GS_OFF = typeof location !== 'undefined' && /[?&]k1227gs=0\b/.test(location.search);
const YW_SF_OFF = typeof location !== 'undefined' && /[?&]k1227sf=0\b/.test(location.search);
const YW_GO_OFF = typeof location !== 'undefined' && /[?&]k1226go=0\b/.test(location.search);
const ywWaveFight = (b) => !YW_WD_OFF && !!b._k780j?.wave && !b._k780j.done && !b._k780j.wave.g?.routed && b.player?.u?.hp > b.player.u.maxHp * 0.5;
// 12/26 21時半 同じ持ち主（足跡 _k14_ymtrace2 段3 416〜456秒：山口の隊が本人へ打って出て四〜十六m に来ると、共通の survive〔囲み・孤立〕で本人は北へ二十m 退き、
//   命 100 のまま振らなかった）→ 段2・段3 で目標の隊（内藤・山口）の兵が本人の十二m 内にいて命が五割を超える間は受けて立つ（波と同じ口・bot の頭だけ・敵は同じ）。?k1226go=0 で前
const ywGoalFight = (b) => {
  const F = b.flags, u = b.player?.u;
  // 1/02 K0102YS1：①も同じ（横の備が尽きた後、伏せ槍 5〜9 人を 5〜10m 後ろに連れて三百秒後ずさりし続け、本人の討 0〜1 で段が締まらなかった）
  const s1 = K0102YS && F.step === 1 && F.fuseG && !F.fuseG.ambush;
  if (YW_GO_OFF || !u || !(F.step === 2 || F.step === 3 || s1) || F.ending || !F.stepG?.units || u.hp <= u.maxHp * 0.5) return false;
  for (const o of F.stepG.units) if (standing(o) && !o.invuln && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 12) return true;
  if (s1) for (const o of F.fuseG.units) if (standing(o) && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 12) return true;
  return false;
};
// 01/02 10時 クラウド八尾の持ち主（K1497・紙 docs/specs/k14_tono_cap_0102.md の【次の回】①：木村の後の続きの段で、本人を的にした段の組の十三人が
//   本人の二十七〜三十四m に来ても、bot の本人は命100のまま組み合わず行き先へ東へ六十m 歩き、組は刻限三十五秒で退いて本人の討ちが少なかった）
//   → 続きの段（k652m）で、本人を的にした段の組の兵が三十五m 内（十二m 内なら的でなくても）にいて命が六割五分を超え五m 内が二人までの間は、行き先へ歩かず
//   その兵へ向き直って寄り、届けば突く（人の遊び手は向き直る。bot の頭だけ・敵の数・強さ・刻限は同じ）。?k0102tq=0 で前
const YW_TQ_OFF = typeof location !== 'undefined' && /[?&]k0102tq=0\b/.test(location.search);
function ywTonoFoe(b) {
  const F = b.flags, u = b.player?.u;
  if (YW_TQ_OFF || !u?.alive || F.k652m !== 'on' || F.ending || u.hp <= u.maxHp * 0.65) return null;
  if (F._k14TfT === b.t) return F._k14TfV;
  let best = null, bd = 1e9, near = 0;
  for (const g of F.dp?.cur?.groups || []) for (const o of g?.units || []) {
    if (!standing(o) || o.fleeing || o.gone || o.noTarget || o.invuln || Math.abs(o.pos.y - u.pos.y) > 3) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < 5) near++;
    if ((d < 35 && o.target === u || d < 12) && d < bd) { bd = d; best = o; }
  }
  if (near >= 3) best = null;   // 10:50 act bot 三本目（829秒 倒れ・囲まれて退く間に三〜五十の傷）：五m 内に三人より多い間は掛からず共通の退きに任せる・命は六割五分より上だけ
  F._k14TfT = b.t; F._k14TfV = best;
  return best;
}
k14_yao_wakae.botDuel = (b) => (ywKwDuel(b) || ywWaveFight(b) || ywGoalFight(b) || ywTonoFoe(b) ? true : null);
// 同じ足跡（botDuel を入れた後）：退きは止んだが、共通の頭の手前（人垣からの戻り・首取り）が本人を木村の三十一m から五十m へ歩かせ、待ちが切れて味方が討った
//   → 救いの間は最後に木村へ向き直って歩み寄り、届けば突く（道明寺の botSteer と同じ口・遊び手の側だけ）
// 12/26 03時 クラウド八尾の持ち主（枝 k14-nc2-1226 の六行を playbot.js に触れずに入れ直し）：act bot 1831 の足跡＝波の十人が本人の三〜四m で狙っても
//   playbot の cover（鉄砲の陰へ寄る避け足）が戦の頭より先に回り、本人の振りが三十秒無かった → 逆寄せの波と斬り合う間は避け足の休み（_cvRest）を延ばし、
//   cover を取らせず波と斬り合う（bot の頭だけ・遊びの画面と重さは同じ）。?k1225nc=0 で前
const YW_NC_OFF = typeof location !== 'undefined' && /[?&]k1225nc=0\b/.test(location.search);
k14_yao_wakae.botSteer = (b, inp) => {
  if (!YW_NC_OFF && ywWaveFight(b) && !(b._cvRest > b.t + 0.5)) b._cvRest = b.t + 0.6;
  if (!ywKwDuel(b)) {
    const E = ywTonoFoe(b), p = b.player;
    if (!E || p.catching) return;
    const u = p.u, d = Math.hypot(E.pos.x - u.pos.x, E.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.9 : 2.8;
    if (d > reach * 0.8) {   // 届くまでは向き直って寄る（届いた後の打ち合い・構え・避けは共通の頭のまま）
      if (p.lock && p.lock !== E && d > 8) inp.e.add('KeyQ');
      p.yaw = Math.atan2(E.pos.x - u.pos.x, E.pos.z - u.pos.z); inp.axis = null;
      for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
      inp.k.add('KeyW'); inp.runHeld = d > 8;
    }
    if (!inp.leftPressed && d < reach && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 && (p.weapon === 'sword' || !p.guard)) { inp.leftPressed = true; inp.guardHold = false; }
    return;
  }
  if (b.player.catching) return;
  const p = b.player, u = p.u, K = b.flags.kimuraU;
  const d = Math.hypot(K.pos.x - u.pos.x, K.pos.z - u.pos.z);
  if (p.lock && p.lock !== K) inp.e.add('KeyQ');
  p.yaw = Math.atan2(K.pos.x - u.pos.x, K.pos.z - u.pos.z); inp.axis = null;
  for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
  const reach = p.weapon === 'sword' ? 1.9 : 2.8;
  if (d > reach * 0.8) { inp.k.add('KeyW'); inp.runHeld = d > 8; } else inp.k.delete('KeyW');
  inp.leftPressed = d < reach && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 && (p.weapon === 'sword' || !p.guard);
  if (inp.leftPressed) inp.guardHold = false;
};
const YW_KW3_OFF = typeof location !== 'undefined' && /[?&]k1225kw3=0\b/.test(location.search);
const YW_KW2_OFF = typeof location !== 'undefined' && /[?&]k1224kw2=0\b/.test(location.search);
const YW_MS_OFF = typeof location !== 'undefined' && /[?&]k1219ms=0\b/.test(location.search);
if (!YW_MS_OFF) {
  const upM = k14_yao_wakae.update;
  k14_yao_wakae.update = function (rt, dt) {
    const r = upM.call(this, rt, dt);
    const F = rt.flags;
    if (F.k652m === 'on') for (const g of F.dp?.cur?.groups || []) if (g && !g.k781solo) g.k781solo = true;
    return r;
  };
}

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { timeslipFieldK } from './timeslip_field.js';
import { prewarmLooksK } from './bhelp.js';
// 12/26 09時 八尾の持ち主（CLAUDE.md の一番の禁止「映っている兵が近づくと消える」：この戦の消し〔逃げる兵を本人の四十五m 外で消す・上限の空け〕は
//   距離だけで見ていて、画面に映る兵も消していた）：消すのは画面の外か霧の奥の兵だけにする（u.offscreen・u.camD は army が毎コマ書く・?k1226sn=0 で前）
const YW_SN_OFF = typeof location !== 'undefined' && /[?&]k1226sn=0\b/.test(location.search);
function ywSeen(rt, u) { return !YW_SN_OFF && !!u?.mesh && !u.offscreen && (u.camD ?? 999) < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5); }
import { needMe } from './need_cue.js';
import { tasukeStart, tasukeTick, tasukeEnd, tasukeAt } from './tasuke.js';   // 1/02 競4-2：③庵原朝昌を救う
// 12/26 ⑧の四十三：①②③（退ける・追い払う）は戦う段。印の上に立つだけ・場に着くだけでは進まない（討つ・当てる・弓鉄砲・刃を六秒。
//   段の組が皆倒れるか逃げた後は一振りで済む）。借りた戦（c15 八尾）は前のまま。?matsu=0 で前
const MATSU_OFF = typeof location !== 'undefined' && /[?&]matsu=0(&|$)/.test(location.search);
const yaoSpent = (g) => !g || !g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut);
jibunGate(k14_yao_wakae, {
  fight: (rt, n) => !MATSU_OFF && rt.def === k14_yao_wakae && n >= 1 && n <= 3,
  hand: true,
  gone: (rt, n) => !!rt.flags.stepG && (rt.flags.stepG.routed || yaoSpent(rt.flags.stepG)) && (n !== 1 || yaoSpent(rt.flags.fuseG)),
});
// 共通の知らせ（need_cue.js）：①②③で段の備は退いたのに本人がまだ何もしていない（預かり中）間だけ。印まで自分の足で歩いても進む
k14_yao_wakae.needCue = (rt, n, held, key) => {
  if (MATSU_OFF || rt.def !== k14_yao_wakae || !held || n < 1 || n > 3) return;
  const F = rt.flags;
  needMe(rt, key, STEP_AT[n], PIN_NAME[n], STEP_AT[n + 1]).push(F.stepG, n === 1 ? F.fuseG : null);
};
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k14_yao_wakae, [['若江', WAKAE], ['八尾', YAO_FRONT], ['長瀬川', FUSE]]);
