// ======================================================================
// 徳川編 12　樫井の戦い（慶長二十年＝1615 四月二十九日。和泉国 樫井＝今の泉佐野。夏の陣の始まり）
// 筋書きの正：docs/chapter3_tokugawa.md の「12. 樫井」。手本と出所：docs/battle_refs/k12_kashii.md
// 紀州から北上した浅野長晟の軍（およそ五千）は、大野治房の先手を見つけて樫井まで退き、亀田高綱を安松に殿に残した。
// 朝八時ごろ、塙団右衛門の手（二〜三百）が熊野街道を寄せ、安松の八丁畷で戦が始まる。亀田は鉄砲で撃っては退き、敵を樫井の村へ引き寄せた。
// 樫井の村の中で両軍が入り乱れ、上田宗箇・浅野知近らが加わる。岡部則綱は横から攻めたが退き、塙と淡輪重政は討ち死に（名のある者十二人）。
// 総大将の大野治房は貝塚から動かず、戦場へ来なかった（ゲームでも出さない。AT3）。浅野長晟も川の南の本陣から出ない（AR3）。
// 亀田高綱は樫井で死なない（のちに浅野家を去り寛永まで生きた）。
// 主人公は亀田高綱の殿に加わる浅野の家老。目標は五つ（STAGES）：
//   ①八丁畷で塙の先手を討つ ②樫井の村の備えまで退く ③村に攻め入る塙・淡輪の隊を討つ ④東の田から横を突く岡部の隊を押し返す ⑤塙団右衛門を討つ
// 時間の制限は目標ごと（AP8）。負け：本人が討たれる・殿が取り残される・村を破られる・横を破られる。
// 11/3 kaito AP〜AV：見せかけの軍勢（addDistantArmy・clash・farHost）は置かず、見える兵は全部本物。旗は浅野の違い鷹の羽と豊臣の桐だけ。
//   名のある将は全員馬上で侍の旗本を連れる。兵の比：八丁畷では殿の少数で大勢を受け（苦しい所）、村で味方が揃うと浅野が多い。
// 11/4 kaito「史実どおりの布陣と流れ」：浅野長晟は川の南の本陣で床几に座り、侍の旗本に囲まれる。行き先の▼は段ごとに一か所に固定（AW3）。
//   布陣・距離・兵数比・流れの目標は docs/battle_refs/k12_kashii.md の「11/4 布陣と流れ」。A〜BK の○×は docs/check60/k12_kashii.md。
// 向き：北（−z）が貝塚・大坂の側、南（＋z）が紀州。熊野街道が南北に通り、樫井川（東西）を浅瀬で渡る。東（＋x）が和泉の山、西（−x）が海。
// 地形：樫井川の下の平野で標高の起伏はごく小さいため、国土地理院の標高は混ぜず、手で描いた形にした（tools/dem.mjs に鍵を足せば混ぜられる）。
// ======================================================================
// 11/5 n6（描いて遊んだ：docs/check60/k12_kashii.md の「11/5 n6」）：
//   右上に①〜⑤を最初から並べ、両軍の数の棒を出す（九1・九3・十二1）。目標の字は戦の間ずっと同じ（十1）。
//   八丁畷の水田に水と早苗、安松を焼く火、池の堤に伏せた鉄砲、街道沿いの樫井の村（家並みの間で乱戦）、
//   殿は撃っては退く。塙団右衛門は村の北の口から斬り込み、主人公が止めを刺した時だけ討ち取ったり（三4）。
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k12_kashii');   // K834 共通の倍（field_wide.js）
import { enemyGroup, allyGroup, nm } from './bhelp.js';
import { nobori, jinmaku, kagaribi, shogi, hut, dorui } from './props.js';
import { distToPolyline } from './world.js';
import { GENERALS } from './units_data.js';
import { STAGES, KILLS, cut } from './stages.js';
import { sfx } from './audio.js';
import { timeslipField } from './timeslip_field.js';
import { goalsTick } from './hud_goals.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { isTouch } from './touch.js';
import { makeTownWay } from './inabayama_town_way.js';
import { revealName } from './battle_intel.js';
import * as jin12 from './k12/jindate.js';
import { k281Tick, k281Stat } from './k281_count.js';
import { prewarmRunner } from './denrei.js';
import { seenSpot, k830WaveSpot, inFrameSpot } from './spawn_sight.js';
import { DEPTH12 } from './k12/depth.js';   // 陣立ての表（army_depth.js）   // 陣立ての厚み（浅野の本隊・治房の遅れた後続）・家臣の守り・騎馬（11/8）
import { isEn, addEn, tr } from './i18n.js';
import { realCapOf, MEM_BUDGET, REALCAP_Q } from './device_tier.js';
import { takatoMemCap } from './takato/memcap.js';
const _fwK = new THREE.Vector3();   // 11/22 K564 記憶4GB 以下の携帯で本物の兵を予算（205）に収める（高遠・山中城と同じ手）
// K516 英語版：英語の時だけ樫井の字の表を読む（日本語の時は読まない・重さ0）。表を読み終えてから戦を組む（鴫野と同じ）
if (isEn()) { try { addEn((await import('./i18n_kashii.js')).default); } catch (e) {} }

// ---- 名のある武将の甲冑（ここだけで足す。無ければ足す）。黒を基本に、威しの色だけで分ける（AV1） ----
const face = (o) => ({ w: 1.05, jaw: 1.1, chin: 1, cheek: 1, gaunt: 0.2, brow: 1.2, nose: 1, nw: 1.1, eye: 1.1, t: 5, hair: 0x15110d, age: 40, ...o });
const give = (name, g) => { GENERALS[name] ||= { horo: 0, haoriMonCol: 0xe6dfcf, skin: 0x9c7453, ...g }; };
give('塙団右衛門', { armor: 0x1c1a1a, lace: 0x1c1a1a, hat: 'kabuto', haori: 0, mon: 'none', flag: 'sashi:字塙団右衛門:#ece6d6:#201f1c', tack: 0x3a1a14,
  face: face({ age: 50, brow: 1.5, jaw: 1.3, beard: { mus: 1, musW: 1.2, droop: 0.6, goat: 0.8, side: 0.8, stub: 1.2 } }) });
give('岡部則綱', { armor: 0x1e1e20, lace: 0x4a4a52, hat: 'kabuto_w', haori: 0x2a2a30, mon: 'toyotomi', tack: 0x2a2a30,
  face: face({ age: 48, gaunt: 0.4, beard: { mus: 0.7, musW: 1, droop: 0.5, goat: 0.1, side: 0.2, stub: 0.5 } }) });
give('淡輪重政', { armor: 0x221e1c, lace: 0x6a4a2a, hat: 'kabuto_w', haori: 0x2e2620, mon: 'toyotomi',
  face: face({ age: 44, beard: { mus: 0.7, musW: 1, droop: 0.4, goat: 0.2, side: 0.3, stub: 0.7 } }) });
give('浅野長晟', { armor: 0x1c1a1a, lace: 0x6a4026, hat: 'kabuto', haori: 0, mon: 'asano', tack: 0x1c2438, lord: true,
  face: face({ age: 29, jaw: 1, brow: 1, beard: { mus: 0.5, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.1 } }) });
give('亀田高綱', { armor: 0x22201e, lace: 0x5a4a2a, hat: 'kabuto_t', haori: 0x2e2822, mon: 'none',
  face: face({ age: 57, beard: { mus: 0.8, musW: 1, droop: 0.4, goat: 0.2, side: 0.3, stub: 0.8 } }) });
give('上田宗箇', { armor: 0x1e1c1a, lace: 0x2a3448, hat: 'kabuto_m', haori: 0x26282e, mon: 'none',
  face: face({ age: 53, gaunt: 0.5, beard: { mus: 0.6, musW: 0.9, droop: 0.3, goat: 0.5, side: 0.4, stub: 0.6 } }) });
give('浅野知近', { armor: 0x1e2028, lace: 0x34445e, hat: 'kabuto_s', haori: 0x242c40, mon: 'none',
  face: face({ age: 40, beard: { mus: 0.5, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.3 } }) });

// ---- 場所（ゲームの座標。北が −z） ----
const YASU = { x: -4 * WD, z: -128 * WD };             // 安松の八丁畷（亀田高綱の殿が構える畷の上）
const START = { x: -2 * WD, z: -112 * WD };
const FORD = { x: 0, w: 26 };                // 熊野街道が川を渡る浅瀬（幅の半分）
const FORD2 = { x: 92 * WD, w: 10 };
const VILLAGE = { x: -2 * WD, z: -46 * WD };           // 樫井の村の辻（熊野街道の両側に家並み。家には当たりがある）
const LINE = { x: 0, z: -20 * WD };               // 村の南の端：上田宗箇・浅野知近の備え
const EAST = { x: 36 * WD, z: -42 * WD };              // 岡部の隊が横を突いて来る村の東の口
const HATA = { x: -4 * WD, z: -80 * WD };              // 塙団右衛門が侍衆と構える村の北の口
const POND = { x: -46 * WD, z: -80 * WD, rx: 13 * WD, rz: 9 * WD };   // 安松と樫井の間の溜め池（東の堤に浅野の鉄砲が伏せる）
const BANK_X = POND.x + 15 * WD;                          // 池の東の堤の上
const YASUMATSU = [[14, -84, 0.1], [24, -76, -0.2], [17, -70, 0.25]].map(([x, z, r]) => [x + 18 * WD - 18, z - 77 * WD + 77, r]);   // K834 広い戦場：家は大きさを変えず、広げた持ち場へ寄せる   // 安松の家（亀田が退く時に焼く）
// 樫井の村の家：街道の両側に棟を街道へ向けて並べ、間に路地。裏にも一棟ずつ（街道の幅は十五間ほど空ける）
const KASHII_HOUSES0 = [[-12, -62, Math.PI / 2], [-12, -50, Math.PI / 2 + 0.05], [-12, -38, Math.PI / 2], [-12, -27, Math.PI / 2 - 0.04],
  [9, -60, Math.PI / 2], [9, -48, Math.PI / 2 - 0.05], [9, -36, Math.PI / 2],
  [-24, -56, 0.08], [-24, -42, -0.06], [21, -54, -0.05], [21, -40, 0.06]];
const KASHII_HOUSES = KASHII_HOUSES0.map(([x, z, r]) => [x - 2 * WD + 2, z - 46 * WD + 46, r]);   // 村の辻（VILLAGE）へ寄せる
// 家の寸法と向きに合わせて角を回る。道網は一度だけ作り、兵ごとの歩き先も使い回す。
let villageWay = null;
function houseWay(army, u, want) {
  villageWay ||= makeTownWay([
    ...KASHII_HOUSES.map(([x, z, r]) => [x, z, r, 8, 5.5]),
    ...YASUMATSU.map(([x, z, r]) => [x, z, r, 7, 5]),
  ], { minZ: -226, maxZ: 226, halfX: 226 });
  return villageWay(army, u, want);
}
const RIVER = [[-230 * WD, 6 * WD], [-110 * WD, -3 * WD], [-30 * WD, 1], [40 * WD, -1], [110 * WD, 5 * WD], [230 * WD, -2 * WD]];
const ROAD = [[6 * WD, 230 * WD], [4 * WD, 150 * WD], [4 * WD, 90 * WD], [2 * WD, 30 * WD], [0, 0], [-2 * WD, -50 * WD], [-4 * WD, -120 * WD], [-4 * WD, -230 * WD]];
const ASANO_HON = { x: 6 * WD, z: 120 * WD };          // 浅野長晟の本陣（川の南で動かない）
const FROM_N = { x: -4 * WD, z: -212 * WD };           // 豊臣の先手が寄せて来る所（貝塚・佐野の側）
const FROM_E = { x: 150 * WD, z: -110 * WD };          // 岡部の隊が回り込んで来る所（東の田の向こう）
const OKA_WAIT = { x: 104 * WD, z: -78 * WD };         // 岡部の隊が控える所（蟻通の松原の陰）
const OKA_NEAR = { x: EAST.x + (OKA_WAIT.x - EAST.x) * 0.4, z: EAST.z + (OKA_WAIT.z - EAST.z) * 0.4 };   // 12/24 ③の後半に岡部が控え直す所（東の口の四十余m 先の畦の陰）
const K12_ON_OFF = /[?&]k1224k12on=0\b/.test(globalThis.location?.search || '');   // 12/24 遅れて出す岡部の控えを近い陰に（前に戻す旗）
const K12_Q_OFF = /[?&]k1225k12q=0\b/.test(globalThis.location?.search || '');   // 12/25 ③の辻に着いた本人へ九十歩内の塙・淡輪を向ける（前に戻す旗）
// 12/25 クラウド 樫井の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」・近づく試し kieru_walk TOUCH=1：岡部の先手へ歩く途中、
//   画面の中の塙の先手の足軽が外しで消えた）：この戦の外し（上限の空け・遠い者の片付け・止まった者の片付け・退いた岡部の下げ）は、画面の枠の中（霧の手前）の兵を外さない。
//   画面の外か霧の奥へ外れた時に次の見直しで外す（?k1225k12fr=0 で前）
const K12_FR_OFF = /[?&]k1225k12fr=0\b/.test(globalThis.location?.search || '');
function k12Drop(rt, u) { if (!K12_FR_OFF && u?.pos && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5)) return false; rt.army.despawn(u); return true; }
const K12_NR_OFF = /[?&]k1225k12nr=0\b/.test(globalThis.location?.search || '');   // 12/25 ③で足す塙・淡輪の後続を、見えなければ辻の北百五m に出す（前に戻す旗）
const K12_N3B_OFF = /[?&]k1225k12n3b=0\b/.test(globalThis.location?.search || '');   // 12/25 ③の和らげの間、辻の四十歩内の本人の前の塙・淡輪は他の者からの傷を一割二分に（前に戻す旗）
const K12_OL_OFF = /[?&]k1225k12ol=0\b/.test(globalThis.location?.search || '');   // 12/25 ③の三十秒の内に遅れて出す岡部も近い陰に（前に戻す旗）
// 12/25 17:50 UTC クラウド 樫井の持ち主（act bot --mobile 1740「行き先の印に着いても六秒なにも起きない」352秒）：団右衛門の討死の後、印は村の辻に立つが、
//   淡輪の手は北の口から歩いて来る途中で、辻に着いた本人は空の辻で待つだけだった（K175）。本人が辻の十二歩内に着き、淡輪がまだ二十歩より遠ければ、
//   印を淡輪の上へ移し、淡輪の手を駆け足（6.8）にして、浅野の侍の一声で知らせる（?k1225k12ap=0 で前）
const K12_AP_OFF = /[?&]k1225k12ap=0\b/.test(globalThis.location?.search || '');
// 12/25 20:40 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 2019・2020：③で団右衛門の侍衆と淡輪の手が北の口に着いて hold になると、共通の全力（all_out.js の波の前進「持ち場 stay の備も開戦二十秒で前線へ」）に stay を外され、
//   attack・探す広さ四十五で村へ出て③の内に浅野勢に討たれ、九〜十三人が一〜二人に減って⑤の団右衛門の斬り込みが空になった）：⑤まで控えの二隊に stayFirm を付ける（?k1225k12sf=0 で前）
const K12_SF_OFF = /[?&]k1225k12sf=0\b/.test(globalThis.location?.search || '');
// 12/25 21:50 UTC クラウド 樫井の持ち主（上の sf の後の act bot 2026・2026-2：二隊は持ち場で hold のままだが、持ち場へ寄せる浅野勢に③④で討たれ hata 8→1）：
//   ⑤で斬り込むまで控えの二隊の名無しの兵を狙わせない（noTarget・⑤の斬り込みで外す。?k1225k12nt=0 で前）
const K12_NT_OFF = /[?&]k1225k12nt=0\b/.test(globalThis.location?.search || '');
const k12Shield = (g) => { if (K12_NT_OFF || !g) return; for (const u of g.units) if (!u.name && !u.noTarget) { u.noTarget = true; u.k12nt = true; } };
const k12Unshield = (g) => { if (!g) return; for (const u of g.units) if (u.k12nt) { u.k12nt = false; if (u.alive && !u.woundOut) u.noTarget = false; } };
const EXIT_N = { x: -4 * WD, z: -224 * WD };           // 豊臣の退き口
// 段の目安の時間（秒）。時が尽きても負けにはしない（主人公のせいでない失敗を作らない。十一1・十二3）。史実の流れで次へ進む
// 11/18 23:15 クラウド（POSLOG 5本）：塙・淡輪は③の始めに安松の北から歩いて三十〜六十秒後に村へ着き、着いてすぐ八十秒の和らげが切れて備えが一気に討っていた（本人の手0）。
//   ③の時計は塙・淡輪が村（本人）に着いた時から数える：着く前は三十秒で止め、着いてから五十秒和らげる。九十秒着かなければ明ける
const s3El = (r) => { const F = r.flags, e = r.t - (F.stepT || 0), contact = Math.min(F.s3ContactT ?? Infinity, (F.stepT || 0) + 90); return Math.max(Math.min(e, 30), 30 + r.t - contact); };
const s3Quiet = (r) => r.flags.step === 3 && (r.flags.s3Kills || 0) < 4 && s3El(r) < 80;
// 12/05 13:55 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：戦の時計が遅い回（③〜⑤が各七十五〜九十秒）は、⑤と淡輪の最期を詰めて七分に収める（?k12end=old で前）
const K12_WAKE_OLD = typeof location !== 'undefined' && /[?&]k12wake=old/.test(location.search);
const K12_M4B_OFF = typeof location !== 'undefined' && /[?&]k1225k12m4b=0\b/.test(location.search);
const K12_NT4_OFF = typeof location !== 'undefined' && /[?&]k1226k12nt4=0\b/.test(location.search);
const K12_GG4_OFF = typeof location !== 'undefined' && /[?&]k1226k12gg4=0\b/.test(location.search);
const K12_OR4_OFF = typeof location !== 'undefined' && /[?&]k1226k12or4=0\b/.test(location.search);   // 12/26 遅れた岡部の控えの前に共通の上限の空きも作る（前に戻す旗）
const K12_PK_OFF = typeof location !== 'undefined' && /[?&]k1225k12pk=0\b/.test(location.search);
const K12_END_OLD = typeof location !== 'undefined' && /[?&]k12end=old/.test(location.search);
// 12/12 15時 クラウド 樫井の持ち主（K804「4〜7分なんて決めてないよ。15分くらいでいい」・kaito 12/06「任務は本人がやらないと進まない」）：
//   12/05 の一戦4〜7分（K582）で足した『戦が三百三十五秒を過ぎれば④は四十秒で上田が押し返す』『三百五十五／三百八十秒を過ぎれば⑤の団右衛門を味方が討つ』の近道を外す。
//   段の刻限の救い（④ el>T4+120・⑤ el>170 ほか）は残す。?k1212t=0 で前
const K12_T804 = !(typeof location !== 'undefined' && /[?&]k1212t=0\b/.test(location.search));
// 12/05 16:10 UTC クラウド 樫井の持ち主（物差し⑥・史実）：亀田高綱の殿は①の八丁畷で二十五人から一人まで討たれ、②「撃ちながら退き」に撃つ兵が残らなかった（_k12_kametrace.mjs）。
//   史実の亀田は鉄砲で応じつつ樫井まで退いて生き延びた。②が済むまで殿は十二人を割らせない（傷は負うが倒れない・?k12kame=old で前）
const K12_KAME_OLD = typeof location !== 'undefined' && /[?&]k12kame=old/.test(location.search);
// 12/12 09時 クラウド 樫井の持ち主（天王寺の関所 点69 ✕・①②の味方 100m の内が 12＝天王寺 249）：殿は浅野の表で三百（DEPTH12 kame）なのに、
//   本物は二十三で①の内に十二まで減り、本人の手勢十一は②までに全滅して本人一騎で大勢に囲まれた（T111・T119）。史実の殿は鉄砲で撃っては退く厚い手。
//   殿の鉄砲を十→十四、②までは殿を十八・手勢を八より割らせない（傷は負うが倒れない）。③からは前のまま。?k1212k100=0 で前
const K12_K100_OFF = typeof location !== 'undefined' && /[?&]k1212k100=0/.test(location.search);
// 12/12 クラウド 樫井の持ち主（重さ・引っかかり）：②の十秒後に塙・淡輪の控えと団右衛門の侍衆（四隊・四十六〜六十三人）を一コマで組み、
//   その一コマが 150ms 止まった（描かず・iPhone 横の真似・143秒）。②の間に出す時（安松の北・見えない所）は名の無い塙・淡輪の隊を一コマ二人ずつ
//   （bhelp の queue:'rest'・数と並びと強さは同じ。名のある将の二隊は旗本の足しが変わらぬようその場のまま）。③の始め・途中から続ける時は前のまま。?k1212kb=0 で前
const K12_KB = !(typeof location !== 'undefined' && /[?&]k1212kb=0\b/.test(location.search));
const K12_ARR_OFF = typeof location !== 'undefined' && /[?&]k1212arr=0\b/.test(location.search);
const K12_ARR2_OFF = typeof location !== 'undefined' && /[?&]k1219k12arr=0\b/.test(location.search);
// 12/24 04:20 UTC クラウド 樫井の持ち主（act bot --mobile 0413 の 182秒 ★★「着いて6秒なにも起きない」の再来・台詞は声の無い戦で落ちる事がある）：
//   初めて辻に着いた時に塙・淡輪の先頭がまだ三十歩より遠ければ、行軍の足を駆け足（7.5）に上げて目に見えて寄せる。着いた時の様子を bot の記録へ（arriveNote）。?k1224k12ar=0 で前
const K12_ARR3_OFF = typeof location !== 'undefined' && /[?&]k1224k12ar=0\b/.test(location.search);
// 12/12 12時 クラウド 樫井の持ち主（[未]①の本人の周りの野が空く・写真24秒）：_k12_nocount.mjs で 11〜19 秒に本人の四十歩内の敵 0・味方 0〜13。
//   塙の先手は話の終わり（十一秒）まで畷の六十歩北に構え、寄せ始めてから本人の四十歩へ入るのが二十一〜二十五秒だった。
//   話の初め「先を争って、熊野街道を寄せて来る」の通り、話の三秒目から畷の三十四歩北まで歩いて寄せ、そこで構える（殿の鉄砲は①の始めと同じく込めたまま待つ）。?k1212near=0 で前
const K12_CAM_OFF = typeof location !== 'undefined' && /[?&]k1212cam=0\b/.test(location.search);
const K12_NEAR = !(typeof location !== 'undefined' && /[?&]k1212near=0\b/.test(location.search));
const K12_CK_OLD = typeof location !== 'undefined' && /[?&]k1223k12ck=0\b/.test(location.search);
const K12_TR_OLD = typeof location !== 'undefined' && /[?&]k1223k12tr=0\b/.test(location.search);
const K12_T3_OLD = typeof location !== 'undefined' && /[?&]k1224k12t3=0\b/.test(location.search);
const K12_HOLD1 = typeof location !== 'undefined' && /[?&]k1223k12h=0\b/.test(location.search) ? 70 : 100;
const K12_UEDA_OLD =typeof location !== 'undefined' && /[?&]k12ueda=old/.test(location.search);
const OLD_CAM = typeof location !== 'undefined' && /[?&]k12cam=old/.test(location.search);   // 12/05 20時 クラウド：前の家よけ（振り〇・六まで）
const T1 = 130, T2 = 80, T3 = 120, T4 = 70;   // 11/19 クラウド：act bot で③④が刻限まで続き戦が九分余り。③ 150→120・④ 90→70秒。11/18 16:58 クラウド：② 100→80秒（act bot 3本で②が百二十〜百四十秒・戦が九〜十分）。11/18 クラウド k365-cloud-28：③ 210→150秒（act bot で③が二百秒余り・戦が九分）
// 目標の字は右上の①〜⑤・段の一覧（STAGES）・負けの札で同じ（十1：言い替えない）。場所は地図で分かる名で
const STEP_TEXT = ['',
  // 11/18 クラウド（写真）：右上の札で「斬り／込む」と語の途中で折れた。読点で切れる短い句にし、札は読点でだけ折る（keep-all）
  '八丁畷で殿と並び、塙の先手を討て',
  '撃ちながら退き、上田宗箇の備えへ戻れ',
  // 11/19 08:15 クラウド（写真 874×402・画質「高」）：④が「東の口で、／岡部の隊を押し返せ…」と人数ごと切れた（二行目は十五字まで。①の「塙の先手を討て（21／28人）」が十五字）。
  //   二行目を七字＋人数に：③「塙・淡輪を討て」・④「岡部を押し返せ」
  '村の辻で、塙・淡輪を討て',
  '東の口で、岡部を押し返せ',   // 11/18 クラウド kaito2：後ろの人数（岡部の隊 n／m人）が入りきらず「…」で切れた。「村の」を外す
  '村の北の口で、塙団右衛門を討て'];
const STEP_T = [0, T1, T2, T3, T4, 0];
// 殿が撃っては退く足場（畷の上を南へ。足場ごとに北を向いて撃つ）
const LEGS = [-110, -94, -78, -62, -44].map((z) => z * WD).concat(LINE.z + 8);

const sm = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function riverZ(x) {
  for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i], b = RIVER[i + 1], ax = a[0], az = a[1], bx = b[0], bz = b[1]; if (x >= ax && x <= bx) return az + (bz - az) * (x - ax) / (bx - ax); }
  return 0;
}
// 川の両岸は低い河原と田。東は和泉の山すそへゆるく上がり、西は海へ下りる砂丘
function height(x, z) { return height0(x / WD, z / WD); }   // K834 広い戦場：地形は前の座標で測って引き伸ばす
function height0(x, z) {
  const rz = z - riverZ(x * WD) / WD;
  let h = 1.3 + 0.3 * Math.sin(x * 0.02 + 0.5) * Math.cos(z * 0.017) + 0.2 * Math.sin(z * 0.06 - x * 0.03);
  h -= 0.8 * (1 - sm(12, 36, Math.abs(rz)));
  h += 20 * sm(120, 230, x) + 1.8 * sm(30, 150, Math.abs(rz)) * sm(60, 200, x);
  h += 1.6 * sm(-150, -230, x);
  // 溜め池：すり鉢に掘り下げ、縁（とくに東の堤）を盛り上げる
  const pr = Math.hypot((x - POND.x / WD) / (POND.rx / WD), (z - POND.z / WD) / (POND.rz / WD));
  if (pr < 1.6) h += -1.5 * (1 - sm(0.55, 1.0, pr)) + (0.9 + 0.7 * sm(-36, -30, x)) * sm(0.92, 1.12, pr) * (1 - sm(1.18, 1.55, pr));
  return h;
}
// 八丁畷：熊野街道の左右は水を張った田。畷（道）の上だけが乾いていて、兵は畷を寄せる（足が取られる田は避ける）
const paddy = (x, z) => paddy0(x / WD, z / WD);
function paddy0(x, z) {
  if (z < -175 * WD || z > -92 * WD) return 0;
  const rx = x - (-4);
  if (Math.abs(rx) < 5 || Math.abs(rx) > 66) return 0;
  const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
  return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.85;
}

// 田の水面と早苗（旧暦四月末＝今の六月初め。田植えの済んだ泉州の田）。地面の絵の水は斜めから白い染みに、上からは乾いた土に見えた（11/5 n6 遊んで）。
//   水面は地表に沿う小面を一つにまとめ、早苗は立った葉を別の一つにまとめる（携帯の描く回数を抑える）
let riceTex = null;
function seedlingTex() {
  if (riceTex) return riceTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  // 水は空の明るさを映した濁りの灰緑（暗い色では遠くから黒い板に見えた。11/7 遊んで）
  // 11/19 クラウドす：#6e7666 は線形の光で一割余りの明るさになり、画質「高」で乾いた土の横に黒い四角が浮いた→空の映る濁り水の明るさへ
  g.fillStyle = '#9ca291'; g.fillRect(0, 0, 256, 256);
  // 濁りのむら
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${130 + (i * 37) % 30},${134 + (i * 17) % 22},${116 + (i * 11) % 16},0.22)`; g.beginPath(); g.arc((i * 97) % 256, (i * 61) % 256, 8 + (i * 13) % 22, 0, 7); g.fill(); }
  // 苗は水面に描かず、下の立った葉にする。繰り返す緑の格子を水面へ焼き付けない。
  riceTex = new THREE.CanvasTexture(c); riceTex.wrapS = riceTex.wrapT = THREE.RepeatWrapping; riceTex.colorSpace = THREE.SRGBColorSpace; riceTex.anisotropy = 4;
  return riceTex;
}
const NAE_OLD = typeof location !== 'undefined' && /[?&]k111nae=0/.test(location.search);   // 12/04 クラウド F10：?k111nae=0 で前の早苗（黒い三角の点）
function paddyWater(W) {
  const pos = [], uv = [], idx = [], leaves = [], col = [];
  // 11/19 クラウドせ（K-k12【難】t300 の残り）：水面の縁が地面と一直線に切れ、野の中に暗い四角の板が浮いて見えた。
  //   本物の田は畦の泥から水へ移る。縁の一間（約一m半）を泥の色へ寄せ、水は空を映す明るさへ少し上げる（形・描く回数は同じ）
  let B = null;
  const quad = (x0, z0, x1, z1) => {
    const n = pos.length / 3;
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
      pos.push(x, W.heightAt(x, z) + 0.06, z);
      uv.push(x / 7.2, z / 7.2);
      const e = Math.min(1, Math.min(x - B[0], B[1] - x, z - B[2], B[3] - z) / 1.4);
      col.push(1.18 - 0.18 * e, 1.06 - 0.06 * e, 0.84 + 0.16 * e);
    }
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  for (let z = -168 * WD; z < -96 * WD; z += 12) for (let x = -70 * WD; x < 62 * WD; x += 14) {
    const cx = x + 7, cz = z + 6;
    if (paddy(cx, cz) < 0.8) continue;
    const x0 = x + 1.1, x1 = x + 12.9, z0 = z + 1.1, z1 = z + 10.9;
    B = [x0, x1, z0, z1];
    // 最低の隅に大きな板を置くと、ほかの隅と中央が地面へ埋まる。
    // 小さく区切り、実際の地表に沿わせる。設営時に一つの形へまとめる。
    for (let iz = 0; iz < 8; iz++) for (let ix = 0; ix < 8; ix++)
      quad(x0 + (x1 - x0) * ix / 8, z0 + (z1 - z0) * iz / 8,
        x0 + (x1 - x0) * (ix + 1) / 8, z0 + (z1 - z0) * (iz + 1) / 8);
    // 一株を交差した二枚の細い葉で表す。材質と描く回数は田全体で一つ。
    for (let iz = 0; iz < 12; iz++) for (let ix = 0; ix < 14; ix++) {
      // 田をまたいで同じ格子が続くと敷物に見える。手植えの列を残し、株ごとに位置と葉の向きを少しずらす。
      // 設営時だけの計算で、葉の面数・材質・描く回数は増やさない。
      const seed = Math.sin(x * 12.9898 + z * 78.233 + ix * 39.346 + iz * 11.135) * 43758.5453;
      const jitter = seed - Math.floor(seed);
      const px = x0 + (ix + 0.5 + (jitter - 0.5) * 0.4) * (x1 - x0) / 14;
      const pz = z0 + (iz + 0.5 + (Math.sin(seed) * 0.2)) * (z1 - z0) / 12;
      // 12/04 クラウド F10（1.11 黒い三角）：前は底辺 18cm・高さ 18〜25cm の寝た三角で、法線が横向きのため日が当たらず、田いちめんに黒い三角の点が並んで見えた。
      //   早苗らしい細い立ち葉（底辺 6cm・高さ 26〜36cm）にし、法線は下で上向きに揃える（面の数・材質・描く回数は同じ）
      const y = W.heightAt(px, pz) + 0.065, h = NAE_OLD ? 0.18 + jitter * 0.072 : 0.26 + jitter * 0.1;
      const angle = jitter * Math.PI, hw = NAE_OLD ? 0.09 : 0.03, dx = Math.cos(angle) * hw, dz = Math.sin(angle) * hw;
      leaves.push(px - dx, y, pz - dz, px + dx * 0.44, y + h, pz + dz * 0.44, px + dx, y, pz + dz,
        px + dz, y, pz - dx, px - dz * 0.44, y + h, pz + dx * 0.44, px - dz, y, pz + dx);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  // 照りは抑える（斜めから見て空が白く映り、白い塗料の染みに見えない程度）
  // 11/19 クラウドす：MeshStandard は空の映りの元（envMap）が無い戦で、横の乾いた田より一段暗い黒い四角の板に見えた（画質「高」874×402 の①）。
  //   地面と同じ光の受け方（Phong）にして、弱い照りだけ残す（せ の縁の泥の頂点色はそのまま）
  const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: seedlingTex(), color: 0xf2f2e6, vertexColors: true, specular: 0x30342e, shininess: 24 }));
  m.receiveShadow = true; m.userData.noMerge = true;
  const sprouts = new THREE.BufferGeometry();
  sprouts.setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3));
  // 上向きの法線＝地面と同じ明るさ（横向きだと黒い三角になる）。両面の材質は裏で法線が下へ返って暗くなるので、表だけの材質にして面の並びを表裏の二つ持つ
  if (NAE_OLD) sprouts.computeVertexNormals(); else { const up = new Float32Array(leaves.length); for (let i = 1; i < up.length; i += 3) up[i] = 1; sprouts.setAttribute('normal', new THREE.BufferAttribute(up, 3));
    const nv = leaves.length / 3, ix = new Uint32Array(nv * 2); for (let i = 0; i < nv; i += 3) { ix[i] = i; ix[i + 1] = i + 1; ix[i + 2] = i + 2; ix[nv + i] = i; ix[nv + i + 1] = i + 2; ix[nv + i + 2] = i + 1; } sprouts.setIndex(new THREE.BufferAttribute(ix, 1)); }
  const plants = new THREE.Mesh(sprouts, NAE_OLD ? new THREE.MeshLambertMaterial({ color: 0x64813c, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color: 0x86a04c }));
  plants.userData.noMerge = true;
  const field = new THREE.Group(); field.add(m, plants);
  return field;
}
// 溜め池の水面（縁は盛り土に沈めて、水際を地面に任せる）
function pondWater(W) {
  const geo = new THREE.CircleGeometry(1, 40); geo.rotateX(-Math.PI / 2); geo.scale(POND.rx * 1.08, 1, POND.rz * 1.08);
  const y = W.heightAt(POND.x, POND.z) + 1.1;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2e3a33, roughness: 0.35, metalness: 0 }));
  m.position.set(POND.x, y, POND.z); m.userData.noMerge = true;
  return m;
}

const live = (g) => g && g.units.some((u) => u.alive && !u.gone && !u.fleeing);
// 生存していても深手で戦列を離れた者は、目標の残存戦力に数えない。
// 控えの将を動かす live とは分け、表示と段を進める数を同じにする。
const combatant = (u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed;
const aliveN = (g) => (g ? g.units.reduce((n, u) => n + (combatant(u) ? 1 : 0), 0) : 0);
const sumN = (...gs) => gs.reduce((n, g) => n + aliveN(g), 0);
// 岡部本人は史実どおり退くため討てない。本人だけが残った時は、隊を撃退済みとする。
const okabeCleared = (F) => F.oka && !F.oka.units.some((u) => combatant(u) && u !== F.okaU);
// 人数だけ満たしても本人の参戦までは未達成。数の横に残る行いを示し、満数のまま止まったように見せない。
function participationLeft(rt, count) {
  if (!count || count[0] < count[1]) return '';
  const F = rt.flags;
  if (F.step === 1 && !F.vanguardJoined) return sumN(F.hana1, F.oka1) ? '安松の八丁畷で槍を合わせよ' : '安松の八丁畷へ進め';
  if (F.step === 3 && !F.villageJoined) return sumN(F.hana, F.awa) ? '村の辻で槍を合わせよ' : '村の辻へ進め';
  if (F.step === 4 && !F.eastJoined) return !okabeCleared(F) ? '東の口で岡部の隊を迎え撃て' : '村の東の口へ進め';
  return '';
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 浅野勢：黒い具足に浅野の旗（丸に違い鷹の羽）。豊臣方の浪人衆：くすんだ黒の具足に豊臣の桐
const ASA = { flag: 'asano' };
const TOY = { flag: 'toyotomi', armor: 0x2a2622 };
const asaD = (list) => list.map((s) => ({ ...s, o: { ...ASA, ...(s.o || {}) } }));
const toyD = (list) => list.map((s) => ({ ...s, o: { ...TOY, ...(s.o || {}) } }));
const PIN = { x: 0, z: 0, r: 8, hide: 6, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };
// 本陣の総大将は床几に腰を掛けたまま（army_move の陣中の座り。立つのは敵が寄った時だけ）
const seat = (u) => { if (u) u.jinchu = { standing: false, t: 99, danger: false }; };
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// 11/28 12時 K564：記憶4GB の携帯だけ、布陣の表の備（浅野の二陣・後備え）を本物の兵の予算より十二少なく立てる（mem=4 の数えで始めの二十秒が 219〜221・予算205。表の備が空きいっぱいまで埋めていた）
// 11/29 クラウド 樫井の持ち主（K564）：記憶の量を返さない iPhone（予算なし・上限250）は開戦から 265（表の備が上限＋12 まで立ち、筋書きの組と合わさった）→
//   伊賀・長久手・田野と同じく携帯だけ表の空きを三十引く（パソコンは tRoomPC 0＝今まで通り・記憶の予算のある携帯は tRoomMem −12 のまま）
if (FUJIN.k12_kashii) Object.assign(FUJIN.k12_kashii, { tRoom: -30, tRoomPC: 0, tRoomMem: -12 });
// 11/29 同：予算なしの携帯も上限250 で控えを詰め・後ろの備を外す（LOW）。越えた分を敵味方から外す trimOver は流れを崩さないよう②から（①から回すと①が二百八十秒に延びた）
const LOW = !!(MEM_BUDGET.real || isTouch);
const lowTrim = (rt) => !!MEM_BUDGET.real || (isTouch && (rt.flags.step || 0) >= 2);
let camHigh = 0;   // ①の始めの見下ろし（0〜1）
const K12_PT_OFF = typeof location !== 'undefined' && /[?&]k1220k12pt=0\b/.test(location.search);
const K12_YW_OFF = typeof location !== 'undefined' && /[?&]k1220k12yw=0\b/.test(location.search);
const k12_kashii = {
  realCap: isTouch ? 250 : 250 + fujinRealN('k12_kashii'),   // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す。携帯は今まで
  botStat(b) { return k281Stat(b); },   // 11/19 クラウド kaito2：K281 の段ごとの数え（bot の記録だけ）
  // 身の回りの合戦の跡（timeslip_field.js）。樫井：四月末（今の六月初め）の初夏。青い草と田の水、押し合った跡
  timeslip: {
    // 雨の記録は無い（初夏の晴れの朝）。踏み跡の水たまりは置かない（白い塗料の染みに見えた。11/5 n6）
    wet: 0.12, pools: 0, dust: 0.3, trample: 0.35, debris: 1.2, arrows: 0.9, reeds: 0.4,
    grass: 0x7e9a4c, grassTints: [0xffffff, 0xe4ecc4, 0xc8d49c], grassH: 1.15, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.9,
    flagColors: [0xe6dfcc, 0x3a4a6a, 0xdaaf3c],
  },
  spawn: { x: START.x, z: START.z, heading: Math.PI },
  // 12/12 クラウド 樫井の持ち主（重さ）：②の控えで出る淡輪重政・塙団右衛門と④の岡部則綱（馬つき）の形を、その場で組んで一コマ 133ms 止まっていた
  //   （描かず・iPhone 横の真似・CylinderGeometry・merge の山）。支度で同じ姿の鍵の見本を温める（army_reserve.js warmNamedLater・foe の toyD と同じ指定）。?apx nof41busho で前
  namedLater: [
    { type: 'busho', faction: 'toyotomi', o: { ...TOY, name: '淡輪重政', invuln: true, horse: true } },
    { type: 'busho', faction: 'toyotomi', o: { ...TOY, name: '塙団右衛門', flag: 'sashi:字塙団右衛門:#ece6d6:#201f1c', invuln: true, horse: true } },
    { type: 'busho', faction: 'toyotomi', o: { ...TOY, name: '岡部則綱', mustLive: true, horse: true } },
  ],
  minutes: 15,
  // 11/18 20:40 クラウドさ（K-k12①【難】）：始めは本人が殿の列の十二歩後ろに立ち、肩越しのカメラの前を味方の列と幟が塞いで、畷の北の塙の先手が見えなかった。
  //   ①で槍を合わせるまでは、カメラを二m 高く・一m 半後ろへ置いて列の頭越しに北の畷を見せる（槍を合わせたら六秒ほどかけて普段の肩越しへ戻す）
  //   11/18 21:20 クラウドせ：二m・一m 半では本人（画面 y332）と七十三歩先の塙の先手（y53＝上の小さな地図の横・霧の中）の間が三十度あり、
  //   敵が画面の上の端へ逃げていた（look_phone で写した点を測った）。引きを八m にして二つの間を狭め、高さは四m（列と幟の上を越す）
  get camLift() { return camHigh * 4; },
  get camPull() { return camHigh * 8; },
  // せ：見る先を前へ延ばし、上げた目が下を向きすぎないように（player_camera.js def.camLookFar）
  get camLookFar() { return camHigh * 4.5; },
  noWake: true,
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。北の熊野街道の塙・岡部の列、南の樫井川の浅野の本隊まで入る半径
  mapBack: true, mapRange: 170,
  // 11/18 04:58 クラウド（act bot・位置の記録）：本人が段の場所から北へ離れた所（−15,−155）で、共通の新手が次々に出て本人の二十五歩内に五十〜百人。
  //   本人は逃げ続けて村へも東の口へも行けず、③④⑤で討ち取り十五。新手を出す・放つのは、本人が段の行き先の六十歩内に居る間だけ
  //   11/18 05:50 クラウド（act bot 533秒・位置の記録）：⑤で東の口の本人のまわりに共通の新手が二十〜三十人出て本人は斬り続け、三十七歩先の団右衛門に届かず刻限で味方に討たれた。
  //   ⑤（団右衛門が生きる間）は新手を出さない（団右衛門の侍衆と淡輪の手で戦う）
  //   11/18 16:00 クラウド（act bot・位置の記録）：②の退きの間に新手が四十〜六十人出て、安松の家並み (5,−91) で本人の二十五歩内に敵が九十〜百人。
  //   本人は囲まれて避け続け、②③の百四十秒で討ち取り0・無傷のまま。②は殿の退き（追手は筋書きの塙の追手と新手）なので、共通の新手は出さない
  // 11/18 18:05 クラウド（位置の記録 1755 二本）：③で放たれた共通の敵の新手が本人の二十五歩内に十一〜二十七人居て、本人は息を切らして避け続け、
  //   ③の本人の討ち取り0・0（塙・淡輪は味方が討った）。③は本人が塙・淡輪を四人討つまで（遅くとも八十秒）共通の新手を放たない・前を埋めない
  // 11/19 07:55 クラウド（act bot・位置の記録 pos2）：④の始めに村の辻 (13,−49) で共通の新手が本人の二十五歩内に三十八人放たれ、
  //   本人は④の九十秒を避け続けて討ち取り0・岡部の隊は味方が十六人討った。④は岡部の隊が横を突く筋書きの段なので、岡部が退くまで共通の新手を放たない・前を埋めない
  frontFillWhen: (r) => { const q = k12_kashii.missionPin(r), u = r.player?.u; return r.flags.step > 2 && !s3Quiet(r) && !(r.flags.step === 4 && !r.flags.okaBack) && !(r.flags.step === 5 && !r.flags.hanaDown) && (!q || !u || dist(u.pos, q) < 60); },
  reserveRelease: (r) => { const q = k12_kashii.missionPin(r), u = r.player?.u; return r.flags.step > 2 && !s3Quiet(r) && !(r.flags.step === 4 && !r.flags.okaBack) && !(r.flags.step === 5 && !r.flags.hanaDown) && (!q || !u || dist(u.pos, q) < 60); },
  // 11/18 16:05 クラウド（act bot・位置の記録 1553）：③で共通の新手が六十〜九十人生きていて、本人は辻へ行けず村の北東 (25,−85) で囲まれ避け続け、③の討ち取り0。
  //   ③は塙・淡輪の隊（筋書きの隊）と斬り合う段。共通の新手は二十四組→八組まで（樫井の豊臣方は先手の数千。見える兵は筋書きの隊が主）
  reserveLimit: 8,
  // 11/19 02:05 クラウド（act bot・位置の記録 pos3_2）：②③で囲まれた bot の避けが北の味方（殿の残り）へ下がり続け、
  //   本人が貝塚の側 (−4,−184)・(36,−194) まで出て③の討ち取り0・④を東の口でなく北の端で迎えた。②③で村より北に居る間は、避けて下がる先を南（村の側）にだけ取る
  botRetreatWay: (b, back) => {
    const F = b.flags, u = b.player.u;
    let q = back;
    if ((F.step === 2 || F.step === 3) && u.pos.z < VILLAGE.z - 15 && back.z < u.pos.z + 4) {
      q = b._k12Back || (b._k12Back = { x: 0, z: 0 });
      q.x = back.x + (-2 - back.x) * 0.3; q.z = u.pos.z + 6;
    }
    return b.world.def.moveWay ? b.world.def.moveWay(b.army, u, q) : q;
  },
  reserveBound: (p) => (p.z < -222 * WD ? null : p),   // 11/18 クラウドい：新手が戦場の北の端（z -226）の外 (-64,-257) に湧き、一息で端へ飛ぶ・外に出ていた（act）
  noFrontFill: true,       // 見せかけの軍勢（奥の軽い乱戦・自動の大軍）を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  noLeaderFollow: true,    // 行き先の印は段ごとの一つだけ（AL：黄色と青を同時に出さない）
  playerGunGap: 4,   // 村の北の口で三秒おきに別の鉄砲から続けて撃たれて倒れるため、最初の一発の後、四秒は次の弾をかすりにする。
  burnFloor: 0.25,         // 11/19 02:15 クラウド（act bot 228秒 倒れ）：③で本人が亀田の焼いた安松の家 (24,−76) の火の脇で斬り合い、斬られた傷は29なのに火の熱だけで命が36→0（三十秒）。熱と咳と画面の赤みは残し、火だけでは命の四分の一より下げない（越前と同じ）
  noTravelArrow: true,     // 移動案内の足元・画面端の矢印も出さず、行き先の▼に揃える（五3・BH6）
  compactIntro: true,
  introText: () => '安松の八丁畷で殿を務め、塙団右衛門の先手を樫井の村まで引き寄せて討て。',
  hideGuideSteps: true,
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  // 行き先のない遠方の味方も押し合い、浅野の後備えが一点に重なり続けないようにする。
  farSeparateIdleAttackAllies: true,
  // 12/05 15:10 UTC クラウド 樫井の持ち主（布陣図・史実＝浅野は樫井まで退いて受けた）：共通の起こし（fujin_wake.js K457）が開戦十秒から浅野の二陣・後備えを起こし、
  //   八丁畷の北（z −100〜−140）まで出て塙・淡輪の寄せを途中で討ち、③で本人は村の辻に立つだけ・討ち取り0（_k12_s3kill.mjs）。浅野の表の塊は⑤まで川の南の持ち場で待つ（?k12wake=old で前）
  fujinWakeHold: (rt, g) => !K12_WAKE_OLD && g.team === rt.player?.u?.team && (rt.flags.step || 0) < 5,
  fujinFollowHold: (rt, g) => !K12_WAKE_OLD && g.team === rt.player?.u?.team && (rt.flags.step || 0) < 5,
  foeMarks: true,
  // 通し確認：目前の赤い印で村の戦いを覆わない。実兵と軽い軍勢の印に同じ上限を掛ける。
  foeSignMaxPixels: 20,
  enemySignMaxPixels: 20,
  // 控えの将も敵の所属は見せる。攻撃を受け付ける指定とは分ける。
  foeMarkVisible: (rt, u) => u === rt.flags.hanaU || u === rt.flags.awaU,
  nameTagLimit: 7,        // 亀田・上田・知近・長晟・塙・淡輪・岡部の名を、近い二人だけの枠で消さない（九3・五2）
  waitForPortrait: true,  // 顔が撮れるまで影を出さず、撮れた顔を一度だけ表示する（五6）
  stageGoalsOnly: true,    // 目標は五つの段だけ（「敵を何人討つ」で埋めない。三1）
  goalsAllRows: true,      // 共通の札にも五行を作らせる。表示用の指定だけでは残り四行が作られない。
  goalsKeepCompleted: true, // 塙の討死後も一覧と兵数を同じ札に残し、淡輪の斬り込みと締めまで崩さない。
  // 戦の途中の保存（battle_checkpoint.js・kaito 11/8）：段の始まりを toStep を順に流して作り直す（前の段の声・見出しは出さない）
  resumeSteps: [1, 2, 3, 4, 5].map((n) => [n, function (rt) { rt.flags.holdPlayer = false; if (n >= 3) this.bringUp(rt); this.toStep(rt, n); }]),
  resumeAt: (rt, n) => { const p = [null, YASU, LINE, VILLAGE, EAST, VILLAGE][n]; return p ? { x: p.x, z: p.z + 14, heading: Math.PI } : null; },
  playerAtkMax: 3,
  playerTaken: 0.45,
  // 12/23 13:50 UTC クラウド 樫井の持ち主（act bot --mobile 1340：①の 76〜82秒、塙の先手の足軽に三人がかりで命 93→1 を六秒。本人への刃を六割にしても
  //   一太刀の床（player_hurt・命の五割×倍の半分まで）が残り一太刀十余り）：①②の間は床の倍の下限を四分の一に（下の dmgMultPlayer が床にも効く・?k1223k12gw=0 で前）
  floorGmMin: (rt) => (rt.flags && (rt.flags.step === 1 || rt.flags.step === 2) && !/[?&]k1223k12gw=0\b/.test(globalThis.location?.search || '') || !K12_DP_OFF && rt.flags?.dp?.on && rt.player?.u && rt.player.u.hp < rt.player.u.maxHp * 0.4 ? 0.25 : 0.5),   // 12/26 続きの段で命四割を割れば同じ（?k1226k12dp=0 で前）
  playerRegen: 0.025,
  closeCombatAssist: true,
  noWinCrane: true,
  // 見出しは「〇〇、討ち取ったり」と勝ち負けだけ（五1・五3）。一騎打ち・敵将が倒れた・塙と淡輪の「討たれた」は、討ち取ったりと重ねない
  // 家の箱の中へ入ったカメラを、主人公のいる側の壁の外へ出す（根来の clampCamera と同じ作り）
  clampCamera(rt, pos) {
    const B = rt.flags.camBoxes, pu = rt.player && rt.player.u;
    if (!B || !pu) return;
    const ox = pos.x, oy = pos.y, oz = pos.z;
    // カメラが家の向こう側へ抜けた場合も、視線が最初に当たる壁の手前で止める。
    // 終点だけの判定では、両端が屋外でも壁が画面を覆っていた。
    const eyeY = pu.pos.y + 1.5;
    let stop = 1;
    for (const b of B) {
      const gx = pu.pos.x - b.x, gz = pu.pos.z - b.z;
      const q0 = gx * b.c - gz * b.s, q1 = gx * b.s + gz * b.c;
      // 軒の余白に本人がいる場合は、下の押し出しで処理する。
      if (Math.abs(q0) < b.hw && Math.abs(q1) < b.hd && eyeY >= b.y0 && eyeY <= b.y1) continue;
      const dx = pos.x - pu.pos.x, dz = pos.z - pu.pos.z;
      let enter = 0, leave = stop;
      for (let axis = 0; axis < 3; axis++) {
        const start = axis === 0 ? q0 : axis === 1 ? q1 : eyeY;
        const delta = axis === 0 ? dx * b.c - dz * b.s : axis === 1 ? dx * b.s + dz * b.c : pos.y - eyeY;
        const lo = axis === 0 ? -b.hw : axis === 1 ? -b.hd : b.y0;
        const hi = axis === 0 ? b.hw : axis === 1 ? b.hd : b.y1;
        if (Math.abs(delta) < 0.000001) {
          if (start < lo || start > hi) { leave = -1; break; }
        } else {
          const a = (lo - start) / delta, z = (hi - start) / delta;
          enter = Math.max(enter, Math.min(a, z)); leave = Math.min(leave, Math.max(a, z));
        }
        if (enter > leave) break;
      }
      if (enter <= leave && enter > 0) stop = Math.min(stop, Math.max(0, enter - 0.2 / Math.max(0.001, Math.hypot(dx, pos.y - eyeY, dz))));
    }
    if (stop < 1) {
      pos.x = pu.pos.x + (pos.x - pu.pos.x) * stop;
      pos.y = eyeY + (pos.y - eyeY) * stop;
      pos.z = pu.pos.z + (pos.z - pu.pos.z) * stop;
    }
    for (const b of B) {
      if (pos.y < b.y0 || pos.y > b.y1) continue;
      const fx = pos.x - b.x, fz = pos.z - b.z;
      let p0 = fx * b.c - fz * b.s, p1 = fx * b.s + fz * b.c;
      if (Math.abs(p0) >= b.hw || Math.abs(p1) >= b.hd) continue;
      const gx = pu.pos.x - b.x, gz = pu.pos.z - b.z, q0 = gx * b.c - gz * b.s, q1 = gx * b.s + gz * b.c;
      if (Math.abs(q0) >= b.hw && (Math.abs(q1) < b.hd || Math.abs(q0) - b.hw > Math.abs(q1) - b.hd)) p0 = Math.sign(q0) * (b.hw + 0.15);
      else if (Math.abs(q1) >= b.hd) p1 = Math.sign(q1) * (b.hd + 0.15);
      // 軒の余白に本人がいる時も、カメラを壁の内側に残さない。
      // 本人は家の外でも、余白を含む箱の内側になるため、近い側の面へ出す。
      else if (Math.abs(q0) / b.hw >= Math.abs(q1) / b.hd) p0 = (Math.sign(q0) || 1) * (b.hw + 0.15);
      else p1 = (Math.sign(q1) || 1) * (b.hd + 0.15);
      pos.x = b.x + p0 * b.c + p1 * b.s; pos.z = b.z - p0 * b.s + p1 * b.c;
    }
    // 11/18 21:00 クラウド（物差し⑥の②）：④の東の口で、カメラが家の壁のすぐ横（軒の箱の外・一歩内）に付き、画面の左三分の一を壁と庇が覆った。
    //   壁の横に付いたカメラは、本人の居る側（街道・広場）へ壁から二歩半まで離す。本人の方が壁に近い時は動かさない（壁の向こうへ押し出さない）
    const E = 2.4;
    for (const b of B) {
      if (pos.y > b.y1 + 1.5) continue;
      const fx = pos.x - b.x, fz = pos.z - b.z;
      let p0 = fx * b.c - fz * b.s, p1 = fx * b.s + fz * b.c;
      const o0 = Math.abs(p0) - b.hw, o1 = Math.abs(p1) - b.hd;
      if (o0 >= E || o1 >= E || (o0 < 0 && o1 < 0)) continue;
      const gx = pu.pos.x - b.x, gz = pu.pos.z - b.z, q0 = gx * b.c - gz * b.s, q1 = gx * b.s + gz * b.c;
      if (o0 >= o1) { if (Math.sign(q0) !== Math.sign(p0) || Math.abs(q0) - b.hw <= o0 + 0.3) continue; p0 = Math.sign(p0) * (b.hw + Math.min(E, Math.abs(q0) - b.hw)); }
      else { if (Math.sign(q1) !== Math.sign(p1) || Math.abs(q1) - b.hd <= o1 + 0.3) continue; p1 = Math.sign(p1) * (b.hd + Math.min(E, Math.abs(q1) - b.hd)); }
      pos.x = b.x + p0 * b.c + p1 * b.s; pos.z = b.z - p0 * b.s + p1 * b.c;
    }
    // 11/19 クラウドさ（K-k12【難】・325秒の写真）：③〜⑤の村で家の脇を通ると、壁よけでカメラが本人から一〜二m まで寄るのに高さは三〜四m のまま残り、
    //   真上から見下ろして家の壁と屋根の透かしが画面の左半分を覆った（描かずに測って③〜⑤で七十八コマ）。
    //   家の近くでカメラが寄った時だけ、寄った分だけ低くして肩越しの目の高さへ下ろす（本人と家の間の空いた所なので壁は挟まらない）
    const hx = pos.x - pu.pos.x, hz = pos.z - pu.pos.z, hd = Math.hypot(hx, hz);
    if (hd < 2.6) {
      let nearHouse = false;
      for (const b of B) {
        const fx = pu.pos.x - b.x, fz = pu.pos.z - b.z;
        if (Math.abs(fx * b.c - fz * b.s) < b.hw + 3 && Math.abs(fx * b.s + fz * b.c) < b.hd + 3) { nearHouse = true; break; }
      }
      if (nearHouse) pos.y = Math.min(pos.y, eyeY + 0.3 + 0.45 * hd);
      // 11/19 クラウドす（K-k12【難】・325秒の写真の続き）：家と家の間の小路（幅四m）では、高いカメラの線が軒に当たって本人の一m 余り後ろまで寄せられ、
      //   低くしても本人の背を真上から見下ろす画のままだった（測って 横1.2m・高さ2.5m）。軒の下の目の高さなら小路の向きに線が通るので、
      //   同じ向きのまま、軒の箱（余白つき）に当たらない所まで三〜四m 引いて肩越しに戻す
      if (nearHouse && hd > 0.05) {
        const ux = hx / hd, uz = hz / hd, ly = eyeY + 0.3;
        const blocked = (x, y, z) => {
          for (const b of B) {
            const gx = pu.pos.x - b.x, gz = pu.pos.z - b.z;
            const q0 = gx * b.c - gz * b.s, q1 = gx * b.s + gz * b.c;
            const dx = x - pu.pos.x, dz = z - pu.pos.z, dy = y - eyeY;
            const d0 = dx * b.c - dz * b.s, d1 = dx * b.s + dz * b.c;
            // 本人が軒の余白の内に立つ家は、余白を除いた壁の箱で見る（壁から離れる向きなら引ける）
            const m = Math.abs(q0) < b.hw && Math.abs(q1) < b.hd ? 1.1 : 0;
            let enter = 0, leave = 1;
            for (const [s0, dd, lo, hi] of [[q0, d0, m - b.hw, b.hw - m], [q1, d1, m - b.hd, b.hd - m], [eyeY, dy, b.y0, b.y1]]) {
              if (Math.abs(dd) < 1e-6) { if (s0 < lo || s0 > hi) { leave = -1; break; } continue; }
              const a = (lo - s0) / dd, c = (hi - s0) / dd;
              enter = Math.max(enter, Math.min(a, c)); leave = Math.min(leave, Math.max(a, c));
            }
            if (enter <= leave) return true;
          }
          return false;
        };
        for (const R of [4.2, 3.6, 3.0]) {
          if (R <= hd + 0.3) break;
          const x = pu.pos.x + ux * R, z = pu.pos.z + uz * R, y = Math.max(ly, rt.world.heightAt(x, z) + 0.65);
          if (!blocked(x, y, z)) { pos.x = x; pos.y = y; pos.z = z; break; }
        }
      }
    }
    // 11/19 クラウドす（K-k12【難】・325秒の写真の二枚目）：上の押し出しが重なると、カメラが隣の家の屋根の中・土壁のすぐ前に残り（画面いっぱいの連子窓）、
    //   家の前を歩くと軒の余白をかすめただけで本人の頭まで寄り切った（描かずに測って 道の上の一万七百通りのうち 屋根や壁の中121・一m 半より近い792）。
    //   最後に、壁（地面から二m 八十五まで）と屋根（軒の余白つき・五m 半まで）に当たらず本人の目まで線が通るかを見て、だめなら
    //   同じ向き（左右へ少しずつ振る）で、遠い所・高い所から順に空いた所を探して置き直す
    {
      const solid = (x, y, z, pad = 0) => {
        for (let bi = 0; bi < B.length; bi++) {   // K738：線の上を三十cm ごとに何度も呼ぶので番号読み
          const b = B[bi], g = b.y0 + 1; if (y < g - 0.5 - pad || y > g + 5.5 + pad) continue;
          const fx = x - b.x, fz = z - b.z, p0 = Math.abs(fx * b.c - fz * b.s), p1 = Math.abs(fx * b.s + fz * b.c);
          const m = (y < g + 2.85 ? 1.1 : 0) - pad;
          if (p0 < b.hw - m && p1 < b.hd - m) return true;
        }
        return false;
      };
      const ex = pu.pos.x, ez = pu.pos.z;
      const clear = (x, y, z) => {
        const L = Math.hypot(x - ex, y - eyeY, z - ez), n = Math.max(2, Math.ceil(L / 0.3));
        for (let i = 2; i <= n; i++) { const t = i / n; if (solid(ex + (x - ex) * t, eyeY + (y - eyeY) * t, ez + (z - ez) * t)) return false; }
        return true;
      };
      // 12/05 20時：押し出した所が家の足もとの四角の内・壁の七十cm 内なら、共通の寄せで畳み直されるので、ここで空いた所を探し直す（?k12cam=old で前）
      //   カメラの真上二m 半に軒があっても、共通の頭上の寄せ（player_camera.js の overK）で本人の側へ畳まれるので、軒の下も選ばない
      const roofOver = (x, y, z) => solid(x, y + 0.8, z) || solid(x, y + 1.6, z) || solid(x, y + 2.4, z);
      const tight = !OLD_CAM && (solid(pos.x, pos.y, pos.z, 0.7) || roofOver(pos.x, pos.y, pos.z) || !!rt.player?.camInSolid?.(pos));
      if (tight || Math.hypot(pos.x - ex, pos.z - ez) < 2.2 || !clear(pos.x, pos.y, pos.z)) {
        const vx = ox - ex, vz = oz - ez, R0 = Math.max(2.4, Math.hypot(vx, vz)), a0 = Math.atan2(vx, vz), top = Math.max(eyeY + 0.3, oy);
        let got = null, gotDa = 0;
        // 12/05 20時 クラウド 樫井の持ち主（物差し⑥・_k12_camwall.mjs）：家と家の間の小路（幅五m）で背中を家 (21,−40) の壁に向けて西を向くと、
        //   左右〇・六の振りでは全部が家と軒の余白の中で空きが無く、カメラが本人の〇・二m まで寄り切って左右とも六割余り塞がった。
        //   振りを〇・九・一・二まで広げ、高さも軒の余白の上（目の一m 半上）まで探す。振った時は下の frameCamera で本人を画の真ん中へ向け直す（?k12cam=old で前）
        const wide = !OLD_CAM;
        for (const da of wide ? [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2] : [0, 0.3, -0.3, 0.6, -0.6]) {
          const sa = Math.sin(a0 + da), ca = Math.cos(a0 + da);
          for (let R = R0; R >= 2.2 && !got; R -= 0.5) {
            for (let y = wide ? Math.max(top, eyeY + 1.5) : top; y >= eyeY + 0.2 && !got; y -= 0.5) {
              const x = ex + sa * R, z = ez + ca * R, yy = Math.max(y, rt.world.heightAt(x, z) + 0.65);
              // 壁から七十cm 内の所・家の足もとの四角（共通の camClampSolid）の内は、共通の寄せで本人の頭まで畳み直されるので選ばない（_k12_camwall.mjs で〇・四〜〇・七m に畳まれた）
              if ((!wide || (!solid(x, yy, z, 0.7) && !roofOver(x, yy, z) && !rt.player?.camInSolid?.({ x, y: yy, z }))) && clear(x, yy, z)) got = [x, yy, z];
            }
          }
          if (got) { gotDa = da; break; }
        }
        if (got) { pos.x = got[0]; pos.y = got[1]; pos.z = got[2]; if (wide && Math.abs(gotDa) > 0.45) rt.flags._camSwingT = rt.t; }
      }
      // 11/19 クラウドす（K-k12【難】・④の230秒の写真 fuda_0820_ato）：馬上では共通の肩の選び直し（clearWallView）が効かず、
      //   東の口へ向かう小路で、カメラが家の横の壁に沿って付き、壁が画面の右半分を覆った。
      //   画面の横を左右三本ずつの線で八歩先まで見て、片側の壁が二本以上を塞ぐ時だけ、本人への向きはそのまま反対の側へ半歩ずつ（三歩まで）ずらす（写真で壁が画面の右四割→三割弱）
      const cam = rt.camera, cx = pu.pos.x - pos.x, cz = pu.pos.z - pos.z, cd = Math.hypot(cx, cz);
      if (cam && cd > 0.5) {
        const fx = cx / cd, fz = cz / cd, rx = -fz, rz = fx, tw = Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
        const side = (x, y, z) => {
          let L = 0, R = 0;
          for (const k of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) {
            const sx = fx + rx * k * tw, sz = fz + rz * k * tw, n = Math.hypot(sx, sz);
            for (let d = 0.6; d <= 8; d += 0.6) if (solid(x + sx / n * d, y, z + sz / n * d)) { if (k < 0) L++; else R++; break; }
          }
          return [L, R];
        };
        const [L0, R0] = side(pos.x, pos.y, pos.z);
        if (Math.max(L0, R0) >= 2 && L0 !== R0) {
          const sg = R0 > L0 ? -1 : 1, bx = pos.x, by = pos.y, bz = pos.z;
          let worst = Math.max(L0, R0);
          for (let s = 0.5; s <= 3; s += 0.5) {
            const x = bx + rx * sg * s, z = bz + rz * sg * s, y = Math.max(by, rt.world.heightAt(x, z) + 0.65);
            if (solid(x, y, z) || !clear(x, y, z)) break;
            const [L, R] = side(x, y, z);
            if (Math.max(L, R) < worst) { worst = Math.max(L, R); pos.x = x; pos.y = y; pos.z = z; if (!worst) break; }
          }
        }
      }
    }
  },
  // 12/05 20時 クラウド 樫井の持ち主：上の家よけでカメラを大きく横へ振ったコマは、見る先を本人の向こうへ置き直し、本人を画の真ん中に入れる
  frameCamera(rt, pos, look) {
    const F = rt.flags, pu = rt.player && rt.player.u;
    if (OLD_CAM || !pu || F._camSwingT !== rt.t) return;
    const dx = pu.pos.x - pos.x, dz = pu.pos.z - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) return;
    // 見る先は本人の向こう十二歩・本人の胸の高さ（真下を覗き込まない。描かずの測りで見下ろし二十七度→八度前後）
    const L = Math.max(12, Math.hypot(look.x - pos.x, look.z - pos.z));
    look.x = pos.x + dx / d * L; look.z = pos.z + dz / d * L;
    look.y = pu.pos.y + 1.3;
  },
  bannerAllowed: (rt, t) => t !== '一騎打ち' && t !== '敵将が倒れた' && !/^(塙団右衛門|淡輪重政)が討たれた/.test(t),
  // 12/24 クラウド 樫井の持ち主：行き先に着いた時の様子（bot の「着いて6秒なにも起きない」の訳を切り分ける）
  arriveNote(rt) {
    const F = rt.flags; if (F.step !== 3) return '';
    let near = 1e9; for (const g of [F.hana, F.awa]) if (g) for (const u of g.units) if (combatant(u)) near = Math.min(near, dist(u.pos, VILLAGE));
    return `塙淡輪${sumN(F.hana, F.awa)}・先頭${near < 1e9 ? Math.round(near) + 'm' : 'なし'}・告${F.s3WaitN || 0}・行軍${[F.hana, F.awa].some((g) => live(g) && g.keepMoveOrder) ? 1 : 0}・合${F.villageJoined ? 1 : 0}`;
  },
  // 行き先のピン：段ごとに一つ（字は出さない）。場所は段ごとに決まっていて動かない（AW3・BK4）。塙の段だけ本人の上
  missionPin(rt) {
    const F = rt.flags;
    // 最初の下知を聞く間も①は出ているので、同じ八丁畷の印を消さない。
    if (F.ending) return null;
    let p = YASU;
    if (F.step === 2) p = LINE;
    else if (F.step === 3) p = VILLAGE;
    // ④も目標に書いた東の口へ固定する。岡部には東の口への攻撃命令を出し、印で主人公を田へ引き離さない。
    else if (F.step === 4) p = EAST;
    // 塙の討死後も淡輪の斬り込みは操作中。死んだ塙に印を残さず、迎え撃つ村の辻を示す。
    else if (F.step === 5) p = F.hanaDown ? VILLAGE : F.hanaU?.alive ? F.hanaU.pos : HATA;
    // 12/05 06時 クラウド 樫井の持ち主（K582）：首を取る刻を過ぎても淡輪が命1のまま浅野勢の刃の届かない所に六十秒立ち、続きの段まで「何もする事が無い」（せっかち bot 0608）。
    //   刻を過ぎて淡輪がまだ立つなら、印を淡輪の上へ移し、本人が止めを刺しに行ける（史実で淡輪の首を取ったのは浅野の侍）
    // 12/05 07時 同（K582・描かずの位置の記録）：保護が解けて命百八十の淡輪に浅野勢の二百人が十二歩内で二十秒向いても一太刀も通らず、本人は印の辻で待つだけ（討死から勝ちまで四十〜百十秒）。
    //   保護が解けたら（村へ入る・二十秒）すぐ印を淡輪の上へ移し、本人が斬り込みを迎え撃って首を取れるようにする（?k12awa=60 で前）
    if (F.step === 5 && F.hanaDown && F.awaU?.alive && !F.awaU.gone && F.awaPin) p = F.awaU.pos;
    if (F.step === 5 && F.hanaDown && F.awaU?.alive && !F.awaU.gone && (F.awaDoomNext || (!F.awaU.noTarget && F._awaDoomS !== 60))) p = F.awaU.pos;
    PIN.x = p.x; PIN.z = p.z; PIN.r = F.step === 2 ? 12 : 8;
    return PIN;
  },
  // 右上の目標：①〜⑤を最初から全部並べ、済んだ物に印（九1・十1）。時の数字は出さない（時が尽きても負けにしない）
  goals5() {
    return STEP_TEXT.slice(1).map((text, k) => ({ kind: 'stage', k, text,
      // 段を進める数と同じ表を使う。名前から控えの別隊まで数え直さない。
      count: (rt) => rt.flags.step === k + 1 ? KILLS.k12_kashii(rt) : null,
      check: (rt) => (k < 4 ? (rt.flags.step || 0) >= k + 2 : !!rt.flags.hanaDown) }));
  },
  // 共通の任務札は今の一行だけなので、目標の札（hud_goals）で置き換え、両軍の兵の数の棒（armybar）も上に出す（九1・九3・十二1）。
  //   真田丸（b_k11_sanadamaru.js）と同じ作り。戦が終われば元へ戻す
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('kashii-goals');
    const st = document.createElement('style');
    st.textContent = `
html:root body #hud#hud#hud#hud#hud.kashii-goals #armybar#armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud#hud#hud.kashii-goals #armybar#armybar .gauge.one { display:block !important; grid-column:1 / -1; width:100%; }
html:root body #hud#hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; }
html:root body #hud#hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals .goals-toggle { display:none !important; }
html:root body #hud#hud#hud.kashii-goals #armybar .clock { visibility:hidden !important; }
html:root body #hud#hud#hud.kashii-goals #center-call#center-call { top:calc(54px + env(safe-area-inset-top,0px)) !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.kashii-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; word-break:keep-all; overflow-wrap:anywhere; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.kashii-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em.tm) { display:none !important; }`;
    document.head.appendChild(st);
    const hudProgress = hud.progress;
    hud.progress = function (battle) {
      const out = hudProgress.call(this, battle);
      if (battle === rt && this.prog && !rt.over) {
        goalsTick(this.prog, rt);
        const count = KILLS.k12_kashii(rt);
        const em = this.prog.querySelector('.pg-goals li.now em:not(.tm)');
        if (count && em) {
          const left = participationLeft(rt, count);
          // 11/28 K516 クラウド（英語の act bot --mobile）：英語の画面に「（0／28人）」の括弧と「人」が残った。英語は (0/28 · 行き先) の形に
          const text = isEn() ? ` (${count[0]}/${count[1]}${left ? ' · ' + tr(left) : ''})` : ` ${count[0]}/${count[1]}${left ? '・' + left : ''}`;   // 12/12 クラウド 樫井の持ち主（okashii_1000_tokugawa T115「（0／28人）と括弧と全角の斜線。他の戦は 0/9」）：共通の hud_goals.js と同じ 0/28 の形に
          if (em.textContent !== text) em.textContent = text;
        }
      }
      return out;
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      hud.progress = hudProgress;
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      hud.root.classList.remove('kashii-goals'); st.remove();
      return dispose.call(this);
    };
  },
  // 戦の前と後の会話（docs/chapter3_tokugawa.md の 12）
  talk: {
    before: [['亀田高綱', '佐野の北に塙と岡部の旗。先を争って、熊野街道を寄せて来る'], ['使番', '但馬守様の御下知。本隊は樫井の村にて構える。亀田殿は安松にて殿を'],
      ['亀田高綱', '承った。畷は一筋、田は足を取る。鉄砲を前へ。撃っては退き、敵を樫井まで引き寄せるぞ']],
    after: [['浅野長晟', '団右衛門も淡輪も果てたか。……亀田、ようも殿を務めた'], ['亀田高綱', '治房の本隊は貝塚から来ませなんだ。先手だけが突き出たのが、敵の負けにござる'],
      ['上田宗箇', '団右衛門を突き崩したのは、この宗箇の手の者ぞ'], ['亀田高綱', '何を申される。殿で引き付けたればこそ、団右衛門も討てたのじゃ']],
  },
  world: {
    moveWay: houseWay,
    fleeWay: houseWay,
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 16150429,
    time: 'day',
    // 南（＋z）の和泉山脈は東西につながる稜線。海側と北側は低く開ける。
    mountainProfile(a, layer) {
      const south = Math.pow(Math.max(0, Math.cos(a)), 0.55);
      const ridge = 25 + layer * 13 + Math.sin(a * 7 + layer * 0.6) * 5
        + Math.sin(a * 13 - layer * 0.4) * 2.5 + Math.cos(a * 21) * 1.2;
      return 2 + south * ridge;
    },
    mountainStreak: 0.25,
    // 11/18 21:05 クラウド（物差し⑥・初めての人の目）：風の向きを決めていなかったので共通の南寄りの風になり、幟が南北に流れて、
    //   北を向いて戦う本人の目には布が真横から薄く見え、竿だけが電柱のように立って見えた（t10 の右の竿）。
    //   当日の風は記録に無い。朝なので山すそ（東）から海（西）へ吹く陸風に推し、布を東西へ流して北からも南からも広く見せる
    wind: [-0.95, -0.25],
    mist: 0.3,
    // 11/18 クラウドす K-k12【難】：朝霧（史実）は残し、見通しの上限だけ共通の八十歩→百四十歩へ（姉川・森部と同じ）。
    //   八十歩の霞に携帯の七割が掛かって六十四歩で白く切れ、畷の二十六歩先の塙の先手が影も無かった（su_2050_spawn34_t18）。兵数は増やさない
    battleViewDistance: 140,
    // 11/18 22:00 クラウドさ（K-k12①【難】の残り・朝霧で遠い敵が淡い）：mist の見通しは共通で九十五歩へ寄せられ、上の百四十歩を始めの一分ほど打ち消して
    //   七十歩先の塙・岡部の先手が白く消えていた。朝霧は地面の靄（groundMistScale）と遠い山の霞で残し、見通しの寄せ先だけ百四十歩に（霧が畷の上で晴れていく形）
    mistFar: 140,
    // 11/18 クラウドせ（K-k12①）：mist は真偽で読まれ、始めの九十秒は野の靄が最も濃い六十枚になって畷の先を白く隠した。朝霧は残し、靄の数だけ四割に
    groundMistScale: 0.4,
    // 11/18 22:00 クラウド（物差し⑥ t201 の①）：カメラのすぐ前の味方の槍の柄が、画面の左上から下まで斜めに横切った（共通の透かしは柄に掛からない）。
    //   視点から四歩半の内の味方の長柄・竿・幟だけ描く間避ける（敵の槍は構えと間合いを見せるため残す）
    //   11/19 03:00 クラウドす：見下ろしでは六歩先の味方の幟の竿が画面を縦に割った→天王寺・大河内と同じ十歩の内まで避ける
    nearLongWeaponRadius: 10,
    nearEnemyWeaponSolid: true,
    // 11/19 クラウドす：それでも敵の長柄・十歩より先の竿が見下ろしで画面を縦に割る（su_1119_t250）→画面を割る竿だけ描く間避ける（狙いの相手の得物は残す）
    nearScreenSplitPole: true,
    nearFlagScreenArea: 0.05,   // 11/19 クラウドす：東の口の240秒、近い旗持ちの隊旗が灰色の板として画面の右を覆った→真田丸と同じ五分を越えて写る近い幟・隊旗を描く間避ける
    mountedAllyView: true,      // 11/21 クラウド：③の201秒、上田宗箇の手の馬上の味方が本人の真後ろ（カメラと本人の間）に立ち、馬の体で本人と敵を丸ごと隠した→馬上の味方は 3.2m・幅 1.7m まで消す（units.js）
    groundHalf: Math.round(235 * WD),
    moveLim: Math.round(226 * WD),
    // 12/19 クラウド 樫井の持ち主（act bot 99秒「兵が戦場の外に出た」淡輪重政 (−70,−444)・塙団右衛門 (−68,−448)→端 −361 へ「一息で飛んだ」49回）：
    //   控えの将は安松の北 (z−336) に生まれ、持ち場（aim＝村の北の口）を anchor に持つので、端の群れへ移すずれが持ち場から測られ戦場の外へ出ていた。伏見と同じ共通の口（spawn_hide.js f11Edge）。?f11edge=0 で前
    f11Edge: true,
    height,
    paddy,
    fieldStage: 'seedling',  // 旧暦四月末：田植えの済んだ水田
    patchyGround: true,
    noGroundRipples: true,
    riverCross: true,
    wadeDepth: 0.85,
    streams: [{ pts: RIVER, w: 12, depth: 1.5, fords: [FORD, FORD2] }],
    paths: [{ pts: ROAD, w: 3.4 }],
    // 旧暦四月二十九日（今の六月初め）：水を張った田、濃い草
    tint(x, z, h, c) {
      const a = Math.sin(x * 0.05 + 1.1) * Math.cos(z * 0.04 - 0.4);
      const k = 0.5 + 0.5 * a;
      if (h < 3.2 && Math.abs(x) < 120 * WD) c.setRGB(c.r * (0.7 + k * 0.2), c.g * (0.9 + k * 0.2), c.b * (0.62 + k * 0.2));
      else c.setRGB(c.r * (0.8 + k * 0.2), c.g * (0.9 + k * 0.2), c.b * (0.78 + k * 0.2));
    },
    // 安松〜樫井の両側の松原（東に蟻通の松原、西に樫井の松原が海まで続く。現地の史跡碑）。杉や傘のような木は置かない
    groves: [
      { x: -130 * WD, z: 30 * WD, r: 28, n: 60, kind: 'matsu' }, { x: -150 * WD, z: -60 * WD, r: 26, n: 50, kind: 'matsu' },
      { x: -96 * WD, z: -130 * WD, r: 22, n: 40, kind: 'matsu' }, { x: 96 * WD, z: -120 * WD, r: 22, n: 40, kind: 'matsu' },
      { x: 120 * WD, z: -40 * WD, r: 24, n: 44, kind: 'matsu' }, { x: 150 * WD, z: 60 * WD, r: 24, n: 50, kind: 'matsu' },
      { x: 62 * WD, z: 150 * WD, r: 14, n: 18, kind: 'matsu' },
    ],
    pineOnly: true,          // 林の外の木と、その周りに足す木も松に揃える（杉・竹を混ぜない）
    treeMix: { sugi: 0, matsu: 1 },
    trees: 150,
    tufts: 2200,
    treeDensity: (x, z) => (distToPolyline(x, z, ROAD) < 14 || Math.abs(z - riverZ(x)) < 22 || paddy(x, z) > 0 || dist({ x, z }, VILLAGE) < 34 ||
      Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1.7 || dist({ x, z }, { x: 18 * WD, z: -77 * WD }) < 16 ? 0.05 : 0.6),
    clear: (x, z) => distToPolyline(x, z, ROAD) < 10 || Math.abs(z - riverZ(x)) < 24,
    fleeOut: (x, z, team) => (team === 1 ? z < -218 * WD : z > 228 * WD),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags, W = rt.world;
    // 11/19 クラウドさ（K-k12【難】・す の t250 の残り）：討たれた旗持ちの幟の布が、手前の草の上に寝た黒い長い板に見えた。道明寺・木津川口と同じく、落ちた幟は竿だけ残し布を隠す
    { const A = rt.army, dw = A.dropWeapon; if (dw) A.dropWeapon = function (u) { dw.call(this, u); if (u.dropped?.userData?.standard && u.standardFlag && u.dropped.parent === this.scene) u.standardFlag.visible = false; }; }
    // 下知は歩きながら聞く。八丁畷へ向かう操作を冒頭の台詞で止めない。
    F.step = 0; F.holdPlayer = false; F.foes = []; F.ending = false; F.ek = 0; F.ak = 0;
    // 樫井の村：熊野街道の両側に家並み（街道沿いの村。家には当たりがあり、カメラも壁で止まる）。畑の箱・竹林・炊事の煙は置かない
    //   （住む者は逃げた後。11/5 n6：緑の箱の畑・傘を重ねたような竹が作り物に見えた）
    //   カメラは家の壁と屋根で止める（茅葺きの中へめり込まない。十一2）
    yield 1; for (const [x, z, r] of KASHII_HOUSES) { yield 1; const h = yield* hutK(W, x, z, 8, 5.5, r, { groundedHome: true }); yield 1; h.traverse((m) => { if (m.isMesh) m.userData.camBlock = true; }); rt.scene.add(h); }
    // 安松の家（亀田が退く時に火を放つ）・溜め池と東の堤・田の水面と早苗
    // 安松の家もカメラを壁と屋根で止める（燃える家の中にカメラが入った。11/7 遊んで）
    yield 1; F.yasuHouses = YASUMATSU.map(([x, z, r]) => { const h = hut(W, x, z, 7, 5, r, { groundedHome: true }); h.traverse((m) => { if (m.isMesh) m.userData.camBlock = true; }); rt.scene.add(h); return { x, z, r }; });
    yield 1; rt.scene.add(paddyWater(W), pondWater(W));
    // 家の中へカメラが入らないよう、壁と軒の箱で外へ押し出す（11/6 遊んで：村の辻と東の口で家の中・屋根の上から写った）
    F.camBoxes = [...KASHII_HOUSES.map(([x, z, r]) => [x, z, r, 8, 5.5]), ...YASUMATSU.map(([x, z, r]) => [x, z, r, 7, 5])].map(([x, z, r, w, d]) => {
      const y = W.heightAt(x, z); return { x, z, c: Math.cos(r), s: Math.sin(r), hw: w / 2 + 1.1, hd: d / 2 + 1.1, y0: y - 1, y1: y + 7.5 };
    });
    { const g = dorui(W, [BANK_X + 1.5, POND.z - 10, BANK_X + 1.5, POND.z + 10], 1, 0, { w: 2.4, h: 0.55 }); yield 1; if (g && !g.isBatchedPart) rt.scene.add(g); }
    rt.scene.add(jinmaku(W, ASANO_HON.x, ASANO_HON.z + 2, 14, 10, 4, { mon: 'asano' }));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(shogi(W, ASANO_HON.x, ASANO_HON.z - 0.6, Math.PI));
    for (const [x, z] of [[ASANO_HON.x - 10, ASANO_HON.z + 2], [ASANO_HON.x + 22, ASANO_HON.z + 4], [LINE.x - 22, LINE.z + 6], [LINE.x + 20, LINE.z + 6], [YASU.x + 8, YASU.z + 8]]) rt.scene.add(nobori(W, x, z, 'asano', 6));
    // 11/18 クラウド（物差し③幟の林）：浅野の上田・知近の備えの後ろに幟を並べ、北の貝塚の方には樫井へ来なかった大野治房の本隊の幟だけを遠く立てる（布陣図 {26,−200}・兵は置かない＝K285）
    yield 1; [-31, -22, -13, 13, 22, 31].forEach((dx, i) => rt.scene.add(nobori(W, LINE.x + dx, LINE.z + 9 + (i % 2) * 2.5, 'asano', 6)));   // 街道（x≈0）の上は空ける
    for (let i = 0; i < 9; i++) rt.scene.add(nobori(W, 26 - 20 + i * 5 + (i % 3) * 0.7, -200 - (i % 2) * 4 - (i % 3), 'toyotomi', 6.5));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [x, z] of [[ASANO_HON.x + 4, ASANO_HON.z - 6]]) rt.scene.add(kagaribi(W, x, z));
    // 亀田高綱の殿（安松の八丁畷）と主人公の手勢。鉄砲が多い（撃っては退く）
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'tokugawa', name: '手勢', fullStrength: true, fixed: true, anchor: { x: START.x + 2, z: START.z + 4 }, facing: Math.PI, width: 5, aggro: 10, speed: 3.6, order: 'hold', noRout: true, dmgMult: 0.9 },
      asaD([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 5 }]));
    // 12/28 K1749：塙団右衛門と渡り合った浅野の侍、八木新左衛門（亀田の手）・横井平左衛門（上田の家人）・多胡助左衛門（知近の弓の手）。侍の一人ずつを替えた（数は同じ）
    yield 1; F.kame = yield* allyGroupK(rt, { faction: 'tokugawa', name: '亀田高綱の殿', fullStrength: true, fixed: true, anchor: { x: YASU.x, z: YASU.z + 4 }, facing: Math.PI, width: 6, aggro: 12, speed: 3.6, order: 'hold', noRout: true, defMult: 1.3 },
      asaD([{ type: 'busho', n: 1, o: { name: '亀田高綱', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '八木新左衛門', invuln: true, horse: false } }, { type: 'samurai', n: 3 }, { type: 'gun', n: K12_K100_OFF ? 10 : 14 }, { type: 'ashigaru', n: 8 }]));
    // 樫井の村の南の端で待つ浅野の備え（上田宗箇・浅野知近）
    yield 1; F.ueda = yield* allyGroupK(rt, { faction: 'tokugawa', name: '上田宗箇の手', fullStrength: true, fixed: true, anchor: { x: LINE.x + 16, z: LINE.z }, facing: Math.PI, width: 9, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari' },
      asaD([{ type: 'busho', n: 1, o: { name: '上田宗箇', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '横井平左衛門', invuln: true, horse: false } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 6 }]));
    yield 1; F.tomo = yield* allyGroupK(rt, { faction: 'tokugawa', name: '浅野知近の手', fullStrength: true, fixed: true, anchor: { x: LINE.x - 16, z: LINE.z }, facing: Math.PI, width: 9, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari' },
      asaD([{ type: 'busho', n: 1, o: { name: '浅野知近', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '多胡助左衛門', invuln: true, horse: false } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 16 }, { type: 'bow', n: 4 }]));
    // 浅野長晟の本陣：川の南（信達の側）の陣幕の中で床几に座り、侍の旗本に囲まれて前に出ない（O・AR3・AV7）
    yield 1; F.honjin = yield* allyGroupK(rt, { faction: 'tokugawa', name: '浅野長晟の本陣', fullStrength: true, fixed: true, anchor: { x: ASANO_HON.x, z: ASANO_HON.z }, facing: Math.PI, width: 8, aggro: 0, seekRange: 10, order: 'hold', noRout: true },
      asaD([{ type: 'busho', n: 1, o: { name: '浅野長晟', invuln: true, horse: false } }, { type: 'samurai', n: 22 }, { type: 'gun', n: 4 }]));
    yield 1; seat(F.honjin.units.find((u) => u.name === '浅野長晟'));
    // 池の堤に伏せた浅野の鉄砲（亀田の手。退く殿を追う敵の横腹を撃つ）。堤の上で膝をつき、街道を向く
    yield 1; F.pondGuns = yield* allyGroupK(rt, { faction: 'tokugawa', name: '池の堤の鉄砲', fullStrength: true, fixed: true, anchor: { x: BANK_X, z: POND.z }, facing: Math.PI * 0.62, width: 2, aggro: 34, seekRange: 0, order: 'hold', noRout: true },
      asaD([{ type: 'gun', n: 8 }, { type: 'samurai', n: 1 }]));
    F.pondGuns.units.forEach((u, i) => { u.pos.x = BANK_X + (i % 2) * 0.8; u.pos.z = POND.z - 8 + i * 2; if (u.type === 'gun') u._crouch = true; });
    // 殿だけが自分で動く。上田・知近の備えは③まで村の南の端で構えたまま（八丁畷は殿の少ない手で受ける。一1）
    F.kame.ai = true;
    //   傷の道は幾つもあるので、倒れる所（army.kill）で止める：殿が十二人以下の間は、倒れかけた兵を命一割半で立たせる
    if (!K12_KAME_OLD) { const A = rt.army, K = F.kame, kl = A.kill;
      A.kill = function (t, ...r) {
        // 12/05 17:20 UTC クラウド（物差し⑥）：③〜⑤で殿がまた一人まで討たれ、⑤の下の札が「1」だった。史実の亀田は樫井の戦を生き延びたので、③からも八人は割らせない（?k12kame=old で前）
        if (t && t.group === K && !t.isPlayer && !F.ending) {
          // 12/05 19:20 UTC クラウド：写真の⑤で下の札が「6」＝深手で運ばれる兵（dying・evacuatedWound）も数えていた。札（group.count）と同じ数え方に
          let n = 0; for (const o of K.units) if (o.alive && !o.dying && !o.evacuatedWound) n++;
          if (n <= ((F.step || 0) <= 2 ? (K12_K100_OFF ? 12 : 18) : 8)) { t.hp = Math.max(t.hp || 0, t.maxHp * 0.15); return; }
        }
        if (!K12_K100_OFF && t && t.group === F.mine && !t.isPlayer && !F.ending && (F.step || 0) <= 2) {
          let n = 0; for (const o of F.mine.units) if (o.alive && !o.dying && !o.evacuatedWound) n++;
          if (n <= 8) { t.hp = Math.max(t.hp || 0, t.maxHp * 0.15); return; }
        }
        return kl.call(this, t, ...r); }; }
    // 目標に名を書いた敵将は、右上の一行・頭上の名で伏せない（「見えぬ敵の陣を物見する」に化けさせない・十1）
    yield 1; for (const n of ['塙団右衛門', '淡輪重政', '岡部則綱']) revealName(rt, n);
    this.goalsHud(rt);
    // ①は話の間から右上に出す（目標の表に無い「味方の旗へ」を出さない・九1）
    rt.obj('s1', STEP_TEXT[1], 'main');
    // 11/18 20:50 クラウドさ（K-k12①）：話の間（〜十秒）に畷の北に敵が一人も見えず、大軍対大軍に見えなかった（塙の先手は①に入ってから八十歩北に湧いていた）。
    //   話の初め「佐野の北に塙と岡部の旗」の通り、塙の先手は始めから畷の六十歩北（z−188）に旗を並べて構え、①で寄せに移る
    // 12/23 10:00 UTC クラウド 樫井の持ち主（_k12_capprobe・?mem=4 描かず：組を作った時から units 8）：共通の本物の兵の上限 150（units.js REALCAP_Q・K1270）に
    //   支度の終わりで百四十余りが居て、塙の先手 31 が八人に削られていた。作る前に、本人から遠い名無しの兵を先手の分だけ下げて空ける（総数は 150 のまま・?k1223k12ck=0 で前）
    yield 1; if (!K12_CK_OLD) this.capRoom(rt, 25);
    yield 1; F.hana1 = yield* kCall(this, 'foe', rt, '塙の先手', { x: FROM_N.x, z: FROM_N.z + 24 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 22 }, { type: 'gun', n: 6 }], { width: 4, rout: 90 });
    yield 1; F.hana1.order = 'hold'; F.hana1.seekRange = 0; F.hana1.aggro = 0; F.hana1._wait = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const T = this.talk.before;
    T.forEach(([who, s], i) => rt.after(0.6 + i * 3.4, () => rt.say(who, s, 3.2)));
    yield 1; rt.after(0.6 + T.length * 3.4, () => { F.holdPlayer = false; this.toStep(rt, 1); });
    if (K12_NEAR) rt.after(3, () => { const H = F.hana1; if (F.ending || F.step || !H?._wait) return; const d = { x: FROM_N.x, z: YASU.z - 34 * WD }; H.order = 'move'; H.dest = d; H.onArrive = (q) => { if (q._wait && q.order === 'move') { q.anchor = { x: d.x, z: d.z }; q.order = 'hold'; } }; });
    jin12.install(rt, this);
    // 12/12 12時 クラウド 樫井の持ち主（重さ・_f19_hikkakari 300秒の一番長いコマ）：71.6秒に知らせの使番（team 0・家 'oda'＝自分の隊の家と違い支度の作り置きに当たらない）を
    //   その場で騎馬一人ごと作り 50ms（spawnLog）。戸次川と同じく支度の間に二騎作り置く（姿・速さは同じ）。?k1212k12dr=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212k12dr=0\b/.test(location.search))) try { prewarmRunner(rt, 0, 'oda', 2); } catch (e) { /* 出る時に作る */ }
  },

  // 段を進める（右上の目標と行き先のピン）
  toStep(rt, n) {
    const F = rt.flags;
    if (F.step >= n || F.ending) return;
    if (F.step) rt.objDone('s' + F.step);
    F.step = n; F.stepT = rt.t;
    // 途中から続ける（②〜）で構えたままの塙の先手は北へ下げる
    if (n > 1 && F.hana1?._wait) { const g = F.hana1; g._wait = false; g.order = 'retreat'; g.dest = { x: FROM_N.x, z: EXIT_N.z }; g.aggro = 0; g.seekRange = 0; }
    rt.obj('s' + n, STEP_TEXT[n], 'main');
    if (n === 1) {
      sfx('horagai', 0.8);
      rt.after(1, () => sfx('taiko', 0.8));
      F.kame.order = 'attack'; F.kame.seekRange = 30;
      // 塙の先手が貝塚の側から畷を寄せる。少し遅れて岡部の先手も（先陣を争う二つの隊）
      //   殿 40 で先手 56 を受ける（一番苦しい所。一1）
      // 11/18 クラウドさ：塙の先手は話の間から畷の北に構えている（下の setup）。ここで寄せに移る
      const H = F.hana1;
      if (H) { H._wait = false; H.anchor = { x: YASU.x, z: YASU.z }; H.order = 'attack'; H.seekRange = 90; H.aggro = 16; }
      else F.hana1 = this.foe(rt, '塙の先手', { x: FROM_N.x, z: FROM_N.z }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 22 }, { type: 'gun', n: 6 }], { aim: YASU, width: 4, rout: 80 });
      // 12/19 08:40 UTC クラウド 樫井の持ち主（act bot 0543：①97秒に倒れた＝塙の先手の鉄砲に一m 内で撃たれ 61→67秒に命 99→28）：
      //   ①の先手（塙・岡部）の弾は本人へ一発を三割五分の半分まで（gunCapPlayer・共通の口）。刃と味方への弾は同じ・?k1219k12g=0 で前
      if (!K12_G1_OFF && F.hana1) F.hana1.gunCapPlayer = 0.5;
      F.w1S = aliveN(F.hana1);
      // 11/28 K564（?mem=4 の数え：45秒に塙の先手と岡部の先手が重なり本物の兵236・予算205）：記憶の少ない端末は空きを二秒ごとに待ち、遅くとも三十四秒に出す
      const okaGo = (t0) => { if (F.ending || F.step !== 1 || F.oka1) return; if (rt.t - t0 < 12 && !this.okaRoom(rt, 25)) { rt.after(2, () => okaGo(t0)); return; } spawnOka1(); };
      rt.after(22, () => okaGo(rt.t));
      const spawnOka1 = () => { if (!F.ending && F.step === 1) { if (LOW) { this.trimMarch(rt); this.thinRear(rt, 25, true); } if (!K12_CK_OLD) this.capRoom(rt, 20); F.oka1 = this.foe(rt, '岡部の先手', { x: FROM_N.x + 6, z: FROM_N.z - 6 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 5 }], { aim: YASU, width: 4, rout: 60, ...(K12_KB ? { queue: true, onFull: (g) => { F.w1S += aliveN(g); } } : {}) }); if (!K12_KB) F.w1S += aliveN(F.oka1); if (!K12_G1_OFF && F.oka1) F.oka1.gunCapPlayer = 0.5; } };   // 12/19 ①の先手の弾も同じ半分 // 12/12 K12_KB：二十五人を一コマ二人ずつ（そろってから先手の数に足す）
      F.w1N = 56;
      // 11/18 09:05 クラウド：act bot 3本とも①は六十秒余りで終わり討ち取り2〜5。先手は三十秒で崩れ得る（noRout を解く）ため、
      //   本人が畷に着いた頃には半ばが逃げていた。先手は八十秒（岡部は着いてから六十秒）踏み止まって斬り合う
      rt.after(2.5, () => { if (!F.ending && F.step === 1) rt.say('亀田高綱', '来たぞ。畷に並んだ所を引き付けて、放て！', 3); });
      rt.after(24, () => { if (!F.ending && F.step === 1 && live(F.oka1)) rt.say('使番', '岡部の隊も畷に並んだ！　塙に先を越されまいと急いでおる', 3.4); });
    } else if (n === 2) {
      rt.say('亀田高綱', 'もう十分じゃ。撃ちながら退け！　樫井の村で上田殿が待っておる', 3.4);
      // 殿は畷の足場ごとに止まり、北を向いて撃っては次の足場へ退く（LEGS）。update が回す
      F.leg = 0; F.legT = rt.t; this.kameLeg(rt);
      // 追手：残りの先手と、塙の新手が背中を追う（後ろの北から。横や前には湧かせない）
      for (const g of [F.hana1, F.oka1]) if (live(g)) { g.order = 'attack'; g.seekRange = 120; g.speed = 3.9; g.anchor = { x: LINE.x, z: LINE.z - 20 }; }
      // 11/19 クラウド kaito2（K281：90秒に本人の30〜60m の敵が5人＝追手が北の端 (z−206) から出て、畷の本人の七十歩余り後ろ）：追手は本人の五十歩後ろ（北）から出す。北の端より手前には出さない
      const chZ = Math.max(FROM_N.z + 6, Math.min(FROM_N.z + 6 + 60, (rt.player?.u?.pos.z ?? FROM_N.z) - 50));
      if (LOW) { this.thinRear(rt, 20, true); this.trimOver(rt, 20); }   // 11/29 K564：予算なしの携帯も、追手二十人の前に空ける（69秒に 245→260）
      F.chase = this.foe(rt, '塙の追手', { x: FROM_N.x, z: chZ }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 3 }], { aim: { x: VILLAGE.x, z: VILLAGE.z - 10 }, queue: K12_KB });   // 12/12 K12_KB：一コマ二人ずつ
      F.chase.speed = 4.4; F.chase.seekRange = 120;
      rt.after(9, () => { if (!F.ending && F.step === 2 && this.okaRoom(rt, 13)) { F.chase2 = this.foe(rt, '塙の新手', { x: FROM_N.x + 4, z: Math.max(FROM_N.z, Math.min(FROM_N.z + 60, (rt.player?.u?.pos.z ?? FROM_N.z) - 55)) }, [{ type: 'ashigaru', n: 10 }, { type: 'gun', n: 3 }], { aim: { x: VILLAGE.x, z: VILLAGE.z - 10 }, queue: K12_KB }); F.chase2.speed = 4.4; F.chase2.seekRange = 120; } });
      rt.after(5, () => { if (!F.ending && F.step === 2) rt.say('足軽', '後ろから追って来る！　足を止めるな！', 2.8); });
      // 亀田は安松の家に火を放って退く（史実。煙と火で追手の足を止める）
      rt.after(7, () => {
        if (F.ending || F.step !== 2) return;
        rt.say('亀田高綱', '安松の家に火をかけよ！　煙で敵の足を止める', 3);
        if (rt.world.addBlaze) F.yasuHouses.forEach((h, i) => rt.after(i * 1.4, () => {
          if (!F.ending) { rt.world.addBlaze(h.x, h.z, { w: 7, d: 5, h: 4, rot: h.r }); F.yasuLit = true; }
        }));
      });
      rt.after(14, () => { if (!F.ending && F.step === 2) rt.say('亀田高綱', '池の堤の鉄砲が横から撃つ。畷を外れるな、堤の前を駆け抜けよ', 3.2); });
      // 11/28 K564（?mem=4 の数え：90秒に塙・淡輪の控えと団右衛門の侍衆六十三人が一度に出て本物の兵248・予算205）：
      //   記憶の少ない端末は、空きが出るまで二秒ごとに待つ（③の始めの bringUp で必ず出る）。記憶の多い端末とパソコンは今まで通り十秒で出す
      //   控えの数は記憶の少ない端末だけ四十六人に詰め（bringUp）、空きが無ければ百m 外の味方の持ち場の組の名の無い兵を一組三人まで外して空ける
      const up = () => { if (F.ending || F.step !== 2 || F.hana) return; if (!this.okaRoom(rt, 46)) { this.thinRear(rt, 46); this.trimOver(rt, 46); } if (this.okaRoom(rt, 46)) this.bringUp(rt, false, true); else rt.after(2, up); };
      rt.after(10, up);
    } else if (n === 3) {
      sfx('taiko', 1);
      // 11/18 18:25 クラウド（位置の記録 1808 ほか）：②の退きで息を使い切った本人（sta 2〜35）が③の始めに避け続け、③の本人の討ち取り0〜2。
      //   村の備えまで戻れたなら、備えの陰で息を整えてから村の戦へ（志賀の段の替わりと同じ形）
      if (rt.player?.u && dist(rt.player.u.pos, LINE) < 45) rt.player.sta = rt.player.maxSta;
      // 先の追手は村の前で合流して戦い続ける。遠く残った者は北へ退かせ、本物の兵の枠を空ける
      for (const g of [F.hana1, F.oka1, F.chase, F.chase2]) if (live(g)) for (const u of g.units) if (u.alive && dist(u.pos, LINE) > 110) k12Drop(rt, u);
      // 安松の北で控えていた塙・淡輪の隊が、街道を村の辻へ押し込む（村の家並みの間で入り乱れる。九2）
      if (!F.hana) { this.thinRear(rt, 46, true); this.trimOver(rt, 46); }   // 22時：斬り合う遠い兵からも先に空ける（出す時に 210→234）。 11/28 K564：②で出せなかった時も空きを作ってから（12時：カメラの後ろの組からも）
      // 11/28 13時 K564（mem=4 の数え：外せる組が足りず③の始め130秒に 236〜245）：空けても足りない時は控えの足軽と鉄砲を詰めて出す（侍と名のある将はそのまま）
      F.tight3 = !F.hana && !this.okaRoom(rt, 46); this.bringUp(rt, F.tight3); if (F.tight3) this.thinRear(rt, 0, true); this.trimOver(rt);   // 出した後にも越えた分をすぐ外す（三秒ごとの外しを待たない）
      // 北の残兵との乱戦へ引き返さず、まず隊で村へ入る。到着は一人でなく隊の中心で確かめる。
      // 11/18 15:10 クラウド（位置の記録）：②で本人と畷で斬り合った塙・淡輪が十四人まで減り、③の村の戦が空だった（本人の討ち取り0）。
      //   減っていれば、貝塚から続く後続（史実で塙の手は三千）を北の端から村へ寄せる。残った者も一緒に村へ入る
      // 12/25 10:40 UTC クラウド 樫井の持ち主（_k12_s3pos.mjs：③の始めに足す淡輪の後続が辻から百二十余m の北の端に出て、着くまで③の和らげの半分を歩いた）：
      //   本人から見えなければ辻の北百五m（霧の奥）に出す。見えれば元の北の端（?k1225k12nr=0 で前）
      const nr3 = (x, z0) => K12_NR_OFF || seenSpot(rt, x, VILLAGE.z - 105, 14) ? z0 : Math.max(z0, VILLAGE.z - 105);
      const rest = [];
      if (LOW && (sumN(F.hana) < (F.tight3 ? 8 : 14) || sumN(F.awa) < (F.tight3 ? 6 : 9))) { this.thinRear(rt, 22, true); this.trimOver(rt, 22); }   // 11/29 K564：後続を足す前にも空ける（107秒に 233→260）
      if (sumN(F.hana) < (F.tight3 ? 8 : 14)) { if (live(F.hana)) rest.push(F.hana); F.hana = this.foe(rt, '塙団右衛門の隊', { x: -6 * WD, z: K12_S3_OLD ? -214 * WD : nr3(-6 * WD, Math.max(-214 * WD, VILLAGE.z - 170)) }, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 4 }], { aim: { x: VILLAGE.x, z: VILLAGE.z - 4 }, width: 5, rout: 999 }); }
      if (sumN(F.awa) < (F.tight3 ? 6 : 9)) { if (live(F.awa)) rest.push(F.awa); F.awa = this.foe(rt, '淡輪重政の隊', { x: 4 * WD, z: K12_S3_OLD ? -216 * WD : nr3(4 * WD, Math.max(-216 * WD, VILLAGE.z - 173)) }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], { aim: { x: VILLAGE.x, z: VILLAGE.z - 4 }, width: 5, rout: 999 }); }
      F.rest3 = rest;
      if (rest.length) this.trimOver(rt);   // 22時 K564：後続を足した時も越えた分をすぐ外す（mem=4 で 247）
      for (const g of [F.hana, F.awa, ...rest]) {
        for (const u of g.units) u.keepReal = true;
        g.aggro = 16;
        g.order = 'move'; g.dest = { x: VILLAGE.x, z: VILLAGE.z - 4 };
        g.onArrive = null; g.focus = null; g.keepMoveOrder = true;
        g.speed = K12_S3_OLD ? 4.4 : 6.5; g.seekRange = 0; g.noRout = true;
        if (!K12_S3_OLD) rt.after(30, () => { if (g.speed === 6.5) g.speed = 4.4; });   // 駆けて村へ入った後は元の足に
        // 11/18 クラウド k12：寄せる途中で二十歩先の殿の遅れ・池の堤の鉄砲・手勢へ自分から寄せ、一秒に半歩しか進まず村へ着かなかった（描かずの通し）。村の辻までは道の上の敵に構わず進む
        g.marching = true; g.noEngage = true;
        for (const u of g.units) { u.target = null; u.aiT = 0; }
      }
      // 村の戦が終わった後に、古い命令で退く隊の索敵を戻さない。
      rt.after(40, () => { if (!F.ending && F.step === 3) for (const g of [F.hana, F.awa]) if (g && !g.keepMoveOrder) { g.seekRange = 40; g.noRout = (F.s3Kills || 0) < 4; } });
      rt.after(80, () => { if (!F.ending && F.step === 3) for (const g of [F.hana, F.awa]) if (g) g.noRout = false; });
      // 池の堤の鉄砲は役目を終えて村へ下がる（村へ来る敵を道の途中で撃ち減らさない）
      if (live(F.pondGuns)) { F.pondGuns.fixed = false; F.pondGuns.aggro = 0; F.pondGuns.order = 'move'; F.pondGuns.dest = { x: -14 * WD, z: -18 * WD }; F.pondGuns.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: -14 * WD, z: -18 * WD }; }; F.pondGuns.units.forEach((u) => { u._crouch = false; }); }
      // 岡部の隊は東の田の向こう（蟻通の松原の陰）へ回り込んで控える（④で村の東の口へ）
      // 11/28 クラウド 樫井の持ち主（K564・?mem=4 の数え）：③の始めに塙・淡輪の後続と岡部の控え四十人が重なり、本物の兵 229（予算205）。
      //   記憶の少ない端末は、岡部の控えを本物の兵に空きが出てから出す（update の okaLate。④の始めまでに必ず出す）
      // 12/24 17:30 UTC クラウド 樫井の持ち主（act bot 1705 の一本：③が二十九秒で済み、岡部の控えは東の田の向こう FROM_E（東の口から二百十余m）のまま④へ入り、
      //   ④を百三十八秒歩いて本人の討ち2）：③の始めに出す時も、本人から見えていなければ控えの持ち場の松原の陰（OKA_WAIT）に出す（歩いて着く所へ先に置く・?k1224k12on=0 で前）
      if (!F.oka) { if (this.okaRoom(rt)) this.okaWait(rt, !K12_ON_OFF && !seenSpot(rt, OKA_WAIT.x, OKA_WAIT.z, 20) ? OKA_WAIT : FROM_E); else F.okaLate = true; }
      F.w3N = sumN(F.hana, F.awa);
      // 上田・知近の備えは村の辻へ出て迎え撃つ。殿も村へ
      // 11/18 16:45 クラウド（act bot・位置の記録）：上田・知近の備えと殿が街道の上（辻の南八〜十六歩）に横に並び、村の南の端から来た本人が
      //   味方の列に塞がれる間に、備えが塙・淡輪を討っていた。上田は東の家並みの裏の路地、知近は西の家並みの裏の路地に割って構え、
      //   殿は東の裏手で控える＝辻へ通る街道は本人のために空ける（家を楯に横から槍を合わせる。四の後は上田が東の口へ）
      F.ueda.anchor = { x: VILLAGE.x + 16, z: VILLAGE.z + 2 }; F.tomo.anchor = { x: VILLAGE.x - 16, z: VILLAGE.z }; F.ueda.width = F.tomo.width = 4;
      // 備えは家並みで構え、街道に入った敵に横から槍を合わせる（村の外へ出て行かない）
      F.kame.anchor = { x: VILLAGE.x + 17, z: VILLAGE.z + 18 };
      // 殿を待つ猶予で村の戦へ移った時も、途中の足場への到着で迎撃命令を上書きしない。
      F.kame.onArrive = null; F.kame.keepMoveOrder = false; F.kame.marching = false; F.kame.retreatOnly = false; F.legHold = false;
      for (const g of [F.ueda, F.tomo, F.kame]) { g.order = 'hold'; g.seekRange = 18; g.aggro = 16; g.ai = false; }
      // 11/18 クラウド k12：刻限で③へ移った時、殿がまだ村の北四十歩（z−85）で退く途中だと、塙・淡輪はそこで殿と斬り合って村へ入らず、
      //   本人は辻で五十秒立ち尽くした（描かずの通し）。殿は振り返らずに村の辻の後ろまで駆け込み、追う敵を村へ連れて来る
      const kc3 = live(F.kame) && F.kame.center();
      if (kc3 && kc3.z < VILLAGE.z - 8) {
        const g = F.kame, a = g.anchor;
        // 退く下知（retreat）なら、手の届く敵とも打ち合わずに村へ下がる（move では五歩内の敵と打ち合って足が止まった）。着いたら持ち場に（update の kameRun）
        g.order = 'retreat'; g.dest = { x: a.x, z: a.z }; g.keepMoveOrder = true; g.retreatOnly = true;
        g.seekRange = 0; g.aggro = 0; g.speed = 4.4; g.focus = null; F.kameRun = { x: a.x, z: a.z };
        for (const u of g.units) { u.target = null; u.aiT = 0; }
      }
      // 12/05 15:25 UTC クラウド 樫井の持ち主（_k12_s3kill.mjs：③で塙・淡輪は村の北 z−115〜−150 で浅野の二陣・後備えの表の塊に討たれ、辻へ一人も来ず本人の討ち取り0）：
      //   史実の浅野は樫井まで退いて敵を引き込んだ。③の始めに村より北へ出ている浅野の表の塊は、殿と同じく振り返らずに村の南の端の後ろへ退き、着いたら構える（?k12wake=old で前）
      if (!K12_WAKE_OLD) for (const g of F._fj || []) {
        if (!g || g.team !== rt.player.u.team || g.routed || !live(g)) continue;
        const c = g.center(); if (!c || c.z > VILLAGE.z - 8) continue;
        g.order = 'retreat'; g.dest = { x: Math.max(-44 * WD, Math.min(36 * WD, c.x)), z: LINE.z + 16 }; g.keepMoveOrder = true; g.retreatOnly = true; g.stay = false;
        g.seekRange = 0; g.aggro = 0; g.speed = 4.2; g.focus = null;
        for (const u of g.units) { u.target = null; u.aiT = 0; }
        g.onArrive = (q) => { q.order = 'hold'; q.keepMoveOrder = false; q.retreatOnly = false; q.seekRange = 18; q.aggro = 14; };
      }
      // 敗北の余韻中も段の番号は残る。終戦後は迎撃へ戻さない。
      rt.after(30, () => { if (!F.ending && F.step === 3) for (const g of [F.ueda, F.tomo, F.kame]) if (live(g) && !g.keepMoveOrder) { g.order = 'attack'; g.seekRange = 30; } });
      rt.army.play('toki', { x: -4 * WD, z: -110 * WD }, 1.5);
      rt.say('上田宗箇', '亀田殿、ようも引き付けた。村の家を楯に迎え撃つ。一人も川へ通すな！', 3.4);
      rt.after(4, () => { if (!F.ending && F.step === 3) rt.say('塙団右衛門', '先陣は我が物じゃ。岡部に遅れを取るな、村へ押し込め！', 3); });
    } else if (n === 4) {
      // 控えの間に崩れていたら（遠くの乱戦の動揺など）、東の田の向こうから新しく寄せる（④の敵は必ず来る。九2）
      if (F.okaLate && !F.oka) { F.okaLate = false; this.thinRear(rt, 40, true); this.trimOver(rt, 40); if (!K12_OR4_OFF) this.capRoom(rt, 40); this.okaWait(rt, OKA_WAIT, !this.okaRoom(rt)); }   // 11/28 13時 K564：空けても足りない回は足軽と鉄砲を詰めて出す（mem=4 の④の始め 224）
      if (!live(F.oka)) {
        F.oka = this.foe(rt, '岡部則綱の隊', FROM_E, [{ type: 'busho', n: 1, o: { name: '岡部則綱', mustLive: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 26 }, { type: 'gun', n: 7 }], { aim: EAST, rout: 999 });
        F.okaU = F.oka.units.find((u) => u.name === '岡部則綱');
        for (const u of F.oka.units) u.keepReal = true;
        if (!K12_OKA_OFF) F.oka.dmgMultPlayer = F.oka._k12pm = (F.oka.dmgMult ?? 1) * .6;   // 12/12 18:35 UTC 持ち主：act bot 1810 で④326秒に岡部の隊の鉄砲（20・13・20）で十五秒に命148を失い倒れた（三本に一本）→ 本人に当たる弾と刃だけ六割（味方へは同じ・?k1212oka=0 で前）   // 東の田で控える間に上限の外しで消させない
      }
      F.oka.stay = false;
      // 12/24 02:20 UTC クラウド 樫井の持ち主（m7 の act bot 0123 三本：④の本人の討ち 0・0・0＝本人が辻から東の口まで三十〜四十秒歩く間に岡部は東の口で上田の備えと斬り合い、④の七十秒が減る）：
      //   岡部の隊は東の口を越えて村寄り（辻へ三分の一）まで押し出し、辻から来る本人と道の半ばで槍を合わせる（史実も岡部は村の横へ回り込んだ・?k1224k12o4=0 で前）
      const o4 = !/[?&]k1224k12o4=0\b/.test(globalThis.location?.search || '');
      F.okaMeet = o4 ? { x: EAST.x + (VILLAGE.x - EAST.x) * 0.35, z: EAST.z + (VILLAGE.z - EAST.z) * 0.35 } : { x: EAST.x, z: EAST.z };
      F.oka.order = 'move'; F.oka.dest = { x: F.okaMeet.x, z: F.okaMeet.z }; F.oka.onArrive = null;
      F.oka.focus = null; F.oka.keepMoveOrder = true; F.oka.seekRange = 0; F.oka.speed = 4.3; F.oka.noRout = true;
      // 12/25 04:40 UTC 同じ持ち主（同じ POSLOG：④の始めに岡部の旗の中が東の口から百八十m 先にあり、着くまで八十余秒）：④の始めに道の半ばから七十m より遠ければ、
      //   着くまで駆け足（6.2）で寄せる（見えない遠くを急ぐだけ。?k1225k12ol=0 で前）
      if (!K12_OL_OFF) { const oc = F.oka.units.filter((u) => u.alive); const ox = oc.reduce((a, u) => a + u.pos.x, 0) / (oc.length || 1), oz = oc.reduce((a, u) => a + u.pos.z, 0) / (oc.length || 1); if (oc.length && Math.hypot(ox - F.okaMeet.x, oz - F.okaMeet.z) > 70) { F.oka.speed = 6.2; F._okaRush = 1; } if (!K12_OKA_OFF) F.oka.dmgMultPlayer = F.oka._k12pm = (F.oka.dmgMult ?? 1) * .45; }   // 12/25 05:00 同じ（act bot 0450：近い陰から崩れぬ三十余人で着き、④の358秒に岡部の侍の囲みで倒れた）→ 本人に当たる傷は四割五分
      for (const u of F.oka.units) { u.target = null; u.aiT = 0; }
      rt.after(30, () => { if (!F.ending && F.step === 4 && F.oka) F.oka.noRout = false; });
      F.w4N = aliveN(F.oka);
      // 11/19 08:25 クラウド（位置の記録 pos_0804）：④で岡部の二十八〜三十六人が一つの塊で東の口の本人へ寄り、上田の手は十二歩後ろで、本人は独りで受けて避け続けた（④の討ち取り0〜2）。上田の手は東の口で本人と並ぶ
      // 12/05 18:15 UTC クラウド（物差し⑥・写真 ④ と描かずの位置の記録 _k12_okatrace.mjs）：attack のままでは上田の手は村の南西（6,−58）で残りの敵を探し、
      //   ④の始めから四十秒、東の口の本人から三十歩離れたまま＝本人が独りで岡部の四十人を受けた（写真では田に本人一騎）。先に東の口へ駆けさせ、着いてから斬り合う（?k12ueda=old で前）
      if (live(F.ueda)) {
        const ua = { x: EAST.x - 5, z: EAST.z + 3 };
        F.ueda.order = 'attack'; F.ueda.anchor = ua; F.ueda.seekRange = 50;
        if (!K12_UEDA_OLD) {
          F.ueda.focus = null; F.ueda.speed = Math.max(F.ueda.speed || 0, 5); F.ueda.seekRange = 10;   // 道中は北の口の残りの敵に掛からず東の口へ
          rt.after(14, () => { if (!F.ending && F.step === 4 && live(F.ueda)) F.ueda.seekRange = 50; });
          for (const u of F.ueda.units) if (u.alive && !(u.target && dist(u.target.pos, u.pos) < 4)) { u.target = null; u.aiT = 0; }
        }
      }
      // 11/19 08:05 クラウド（act bot・位置の記録 pos_0759_ato2）：③で放たれた名無しの敵の新手（二十〜三十人）が④も本人に付き従い、
      //   岡部の二十八人と合わせて本人の二十五歩内に四十〜六十人。本人は避け続けて④の討ち取り0〜2。④の始めに名無しの新手は村の北の口へ寄せ直す（東の口は岡部の隊と斬り合う所）
      // 11/19 08:50 クラウド（位置の記録 pos_0826_c）：③の残り（塙団右衛門の隊・淡輪重政の隊の生き残り七〜八人）も村の西で本人に打ち掛かり続け、本人は東の口へ一度も行けず④を避け続けた。③の残りも北の口へ寄せ直す
      const left3 = [F.hana, F.awa, ...(F.rest3 || [])];
      for (const g of rt.army.groups) if (g.team !== rt.player?.u?.team && (!F.foes.includes(g) || left3.includes(g)) && g !== F.hata && g !== F.awaG && !g.stay && g.order === 'attack' && g.units.some((u) => u.alive && !u.name)) {
        g.focus = null; g.anchor = { x: VILLAGE.x, z: VILLAGE.z - 14 }; g.seekRange = 22;
        for (const u of g.units) if (u.alive && u.target?.isPlayer && dist(u.pos, rt.player.u.pos) > 6) { u.target = null; u.aiT = 0; }
      }
      rt.say('使番', '東の田に岡部の旗！　村の横へ回って来る！', 3);
      rt.after(3.4, () => { if (!F.ending && F.step === 4 && !F.okaBack) rt.say('上田宗箇', '横を破られれば村は持たぬ。我らと東の口を固めよ！', 3.2); });
    } else if (n === 5) {
      // 団右衛門は侍衆を連れて村の北の口から辻へ斬り込む。討てるのは主人公の止めだけ（onWound）
      //   斬り込む先は村の辻のまわりだけ（広く追わせると馬で村の外の田まで駆け回り、主人公が四分も追い回した。11/7 遊んで）
      if (live(F.hata)) {
        // 控えの移動・到着処理を切り、侍衆も斬り込んだ場所で打ち返す。
        F.hata.onArrive = null; F.hata.keepMoveOrder = false; F.hata.marching = false;
        F.hata.order = 'attack'; F.hata.anchor = { x: VILLAGE.x, z: VILLAGE.z - 6 };
        F.hata.seekRange = 24; F.hata.aggro = 16; F.hata.noRout = true; F.hata.speed = 4; F.hata.stay = false; F.hata.stayFirm = false;
        k12Unshield(F.hata);
      }
      // 団右衛門の命は名のある将として強いが、一人の槍で討てる所まで（総大将の倍掛けが重なって千を超え、二分余り突いても討てなかった。11/7 遊んで）
      // 二巡（11/9）：bot が三百では四分突いても手傷まで届かなかった。百八十に
      // 味方の槍も通して弱らせる。下限では onWound が主人公の止めを待つ。
      // 無敵のまま allyOk が無いと共通の索敵から外れ、味方の包囲も援護も起きない。
      const H = F.hanaU; if (H?.alive) { H.noTarget = false; H.mustLive = false; H.allyOk = true; H.maxHp = Math.min(H.maxHp, 180); H.hp = Math.min(H.hp, H.maxHp); }
      //   馬上の一撃も、組み合った主人公が三四合は受けられる強さに（十秒で命の四分の三を削られて二度討たれた。11/7 遊んで）
      if (H?.alive) H.dmg = Math.min(H.dmg || 18, 12);
      for (const g of [F.ueda, F.tomo, F.kame]) if (live(g)) { g.order = 'attack'; g.seekRange = 60; g.anchor = { x: VILLAGE.x, z: VILLAGE.z - 4 }; }
      // 畷からの先手と追手も北の口へ集める。古い追撃のままでは村の外で囲み続け、団右衛門に届かない。
      for (const g of [F.hana1, F.oka1, F.chase, F.chase2]) if (live(g)) {
        g.focus = null; g.order = 'move'; g.dest = { x: VILLAGE.x, z: VILLAGE.z - 14 };
        g.keepMoveOrder = true; g.marching = true; g.seekRange = 0; g.aggro = 0;
        g.onArrive = (q) => { q.order = 'attack'; q.anchor = { x: VILLAGE.x, z: VILLAGE.z - 14 }; q.keepMoveOrder = false; q.marching = false; q.seekRange = 26; q.aggro = 16; };
        for (const u of g.units) { u.target = null; u.aiT = 0; }
      }
      // 11/18 06:10 クラウド（act bot 3本・位置の記録）：③④で出た敵の新手（十五〜三十人）が⑤も村の外で本人と斬り合い、本人は団右衛門へ届かず二本で刻限に味方が討った。
      //   ⑤の始めに名無しの敵の新手は村の北の口へ寄せ直す（団右衛門の斬り込みに加わる形。戦の塊は辻に集まる）
      for (const g of rt.army.groups) if (g.team !== rt.player?.u?.team && !F.foes.includes(g) && !g.stay && g.order === 'attack' && g.units.some((u) => u.alive && !u.name)) {
        g.focus = null; g.anchor = { x: VILLAGE.x, z: VILLAGE.z - 14 }; g.seekRange = 26;
        for (const u of g.units) if (u.alive && u.target?.isPlayer && dist(u.pos, rt.player.u.pos) > 6) { u.target = null; u.aiT = 0; }
      }
      rt.after(1.2, () => { if (!F.ending && !F.hanaDown && F.hanaU?.alive) rt.say('塙団右衛門', '塙団右衛門直之、これにあり！　首が欲しくば取りに来い！', 3.4); });
      rt.after(5, () => { if (!F.ending && !F.hanaDown && F.hanaU?.alive) rt.say('亀田高綱', 'あれが団右衛門よ。侍衆を剥がして、そなたの槍で止めを！', 3); });
      // 11/17 K355 クラウド k365-cloud-42（『大坂御陣覚書』ほかの伝え：冬の陣の本町橋の夜討ちで、塙は「夜討の大将 塙団右衛門」と書いた木札を撒いて名を売った）
      rt.after(9.4, () => { if (!F.ending && !F.hanaDown && F.hanaU?.alive) rt.say('浅野の足軽', '冬の夜討ちで、己の名を書いた木の札を撒いて行った男じゃ……', 3.2); });
    }
  },

  // 豊臣方の隊を出す（見える所に湧かせない。北と東の遠くから寄せる）
  foe: kStep(function* (rt, name, at, list, o = {}) {
    const F = rt.flags;
    const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name, fixed: true, anchor: { x: at.x, z: at.z }, facing: 0, width: o.width || 7, noRout: true, formation: 'line',
      morale: o.morale || 95, dmgMult: 0.5, order: o.hold ? 'hold' : 'attack', seekRange: o.hold ? 26 : 90, aggro: 16, speed: 3.7,
      ...(o.queue ? { queue: 'rest', onFull: (q) => { if (!q.leader) q.leader = q.units.find((u) => u.type === 'busho') || q.units.find((u) => u.type === 'samurai'); o.onFull?.(q); } } : {}) }, toyD(list));
    if (o.aim) g.anchor = { x: o.aim.x, z: o.aim.z };
    if (o.hold) { g.order = 'move'; g.dest = { x: o.aim.x, z: o.aim.z }; g.onArrive = (q) => { if (q.order === 'move') q.order = 'hold'; }; }
    yield 1; if (o.rout !== 999) rt.after(o.rout || 30, () => { if (g !== F.hata) g.noRout = false; });
    F.foes.push(g);
    return g;
  }),

  // 12/23 クラウド 樫井の持ち主：共通の上限 REALCAP_Q に want 人の空きを作る（本人から八十m 外・名無し・斬り合っていない者を遠い順に。組に三人は残す。筋書きの先手・殿・本人の組は外さない）
  capRoom(rt, want) {
    const A = rt.army, me = rt.player?.u?.pos, F = rt.flags; if (!REALCAP_Q || !A?.despawn || !me) return 0;
    let alive = A.pendingSpawn || 0; for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
    let over = alive + want - REALCAP_Q; if (over <= 0) return 0;
    const cand = [];
    for (const u of A.units) {
      if (!u.alive || u.gone || u.isPlayer || u.isStruct || u.name || u.isSub || u.invuln || u.mustLive || u.keep || u.keepReal || u.isStandard || u.stdHeld || u.type === 'busho' || u.atk || u.swing || u.target) continue;
      const g = u.group; if (!g || g.isPlayerSquad || g === F.kame || g === F.mine || g === F.hana1 || g === F.oka1) continue;
      const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z); if (d > 80) cand.push([d, u]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    let freed = 0;
    for (const [, u] of cand) { if (over <= 0) break; if (u.group.units.filter((v) => v.alive && !v.gone).length <= 3) continue; try { if (k12Drop(rt, u)) { over--; freed++; } } catch (e) { /* そのまま */ } }
    return freed;
  },
  // 岡部は横を突いたが退く（史実）
  // 岡部の隊を東の田の向こうに控えさせる（③の始め。記憶の少ない端末は空きが出てから）
  okaWait(rt, at, tight = false) {
    const F = rt.flags;
    F.oka = this.foe(rt, '岡部則綱の隊', at, [{ type: 'busho', n: 1, o: { name: '岡部則綱', mustLive: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: tight ? 17 : 26 }, { type: 'gun', n: tight ? 4 : 7 }], { aim: OKA_WAIT, hold: true, rout: 999 });
    F.oka.seekRange = 6; F.okaU = F.oka.units.find((u) => u.name === '岡部則綱');
    if (!K12_OKA_OFF) F.oka.dmgMultPlayer = F.oka._k12pm = (F.oka.dmgMult ?? 1) * .6;   // 同じ（④で本人だけ六割）
    F.oka.stay = true;   // 11/18 05:20 クラウド（act bot・位置の記録）：控えの岡部の隊が③で共通の寄せに起こされ、二百歩西の本人 (−93,−131) へ二十八人で寄せた。④まで共通の寄せから外す
    for (const u of F.oka.units) u.keepReal = true;   // 東の田で控える間に上限の外しで消させない
  },
  // 11/28 12時 K564：記憶の少ない端末だけ、岡部の先手を出す前に、道の始めの行軍の列（飾り・斬り合わない）のうちカメラの後ろで十二m 外か六十m 外の者を外す（六人は残す。55秒に本物の兵 237）
  trimMarch(rt) {
    const mg = rt.flags.marchG, me = rt.player?.u?.pos, cam = rt.camera?.position;
    if (!mg || !me || !cam || !rt.camera.getWorldDirection) return;
    const fw = rt.camera.getWorldDirection(_fwK);
    const far = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && Math.hypot(p.x - cam.x, p.z - cam.z) > R;
    const behind = (p) => ((p.x - cam.x) * fw.x + (p.z - cam.z) * fw.z) < -0.3 * Math.hypot(p.x - cam.x, p.z - cam.z);
    const us = (mg.units || []).filter((u) => u.alive && !u.gone && !u.name && !u.stdHeld && !u.isStandard);
    for (let k = us.length - 1, n = us.length; k >= 0 && n > 6; k--) if (far(us[k].pos, 60) || (behind(us[k].pos) && far(us[k].pos, 12))) { try { if (k12Drop(rt, us[k])) n--; } catch (e) { /* そのまま */ } }
  },
  // 本物の兵に need 人の空きがあるか（記憶の少ない携帯は予算205で量る。11/28 K564：②の塙の新手・③の岡部の控え）
  okaRoom(rt, need = 40) {
    if (!LOW) return true;   // パソコンは今まで通り
    let n = rt.army.pendingSpawn || 0;   /* 11/29 K564：組み立て待ちの兵も数える（③の始めに控え四十六人の直後に岡部の四十人が出て262） */ for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) n++;
    return n + need <= realCapOf(rt.def) + 10;
  },
  // 11/28 22時 K564（mem=4 の一コマずつの数え：③の始め124秒に 233〜245・予算215を三十秒越えた。thinRear は斬り合う組を外せず足りない）
  //   越えた時だけ、本人とカメラから四十五m 外（カメラの後ろなら本人から二十五m・カメラから十五m 外）の名の無い徒の兵を、遠い順に越えた分だけ外す（敵味方とも・筋書きの兵 keepReal と本人の組は外さない）
  trimOver(rt, need = 0) {
    if (!lowTrim(rt) || !rt.player?.u) return;
    const me = rt.player.u.pos, cam = rt.camera?.position || me, F = rt.flags;
    let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) n++;
    // 11/30 stall_kick 係（K659・mem_budget --mobile 240秒の三秒ごとの数え：②の80秒 256・③の始め100秒 259＝250 越え）：記憶の量を返さない iPhone（予算なし）は余り十を足さず 250 で外す
    let over = n + need - (realCapOf(rt.def) + (MEM_BUDGET.real ? 10 : 0)); if (over <= 0) return;
    const fw = rt.camera?.getWorldDirection ? rt.camera.getWorldDirection(_fwK) : null;
    const cand = [];
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.isStruct || u.keepReal || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.type === 'porter') continue;
      const g = u.group; if (!g || g.isPlayerSquad || g === F.kame) continue;
      // 12/23 08:00 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG で外しの出所を数えた）：①の塙の先手は話の間から二十五→八人、①の四十五秒に八→二人を
      //   この外し（本人から四十五m 外）で消され、消えた者が「先手を討った数」に入って本人の討ち0〜1のまま五十九秒で②へ進んだ（三本に一本の①59秒 討0 の根）。
      //   takatoMemCap と同じく、①が済むまで塙・岡部の先手は外さない（?k1223k12tr=0 で前）
      if (!K12_TR_OLD && (F.step || 0) <= 1 && (g === F.hana1 || g === F.oka1)) continue;
      // 12/24 08:40 UTC クラウド 樫井の持ち主（main＋m8 の act bot --mobile 0811：③が五十四秒・本人の討ち0／味方三十歩内に四十三人）：①と同じ根で、
      //   安松から寄せて来る塙・淡輪の隊が本人から四十五m 外の間にこの外しで消え、残り四人を切って③が本人の手なしに済んでいた。
      //   ③の和らげの間（s3Quiet）の塙・淡輪と、④で押し返すまでの岡部の隊も外さない（上限は他の遠い兵から外す・?k1224k12t3=0 で前）
      if (!K12_T3_OLD && (s3Quiet(rt) && (g === F.hana || g === F.awa) || F.step === 4 && !F.okaBack && (g === F.oka || g === F.okaKiba))) continue;
      const dp = Math.hypot(u.pos.x - me.x, u.pos.z - me.z), dc = Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z);
      const bh = fw && ((u.pos.x - cam.x) * fw.x + (u.pos.z - cam.z) * fw.z) < -0.3 * dc;
      if ((dp > 45 && dc > 45) || (bh && dp > 25 && dc > 15)) cand.push([bh ? dp + 100 : dp, u]);   // カメラの後ろを先に
    }
    cand.sort((a, b) => b[0] - a[0]);
    for (let k = 0; k < cand.length && over > 0; k++) { try { if (k12Drop(rt, cand[k][1])) over--; } catch (e) { /* そのまま */ } }
  },
  // 11/28 K564：記憶の少ない端末だけ、本人から百m 外で持ち場に構える味方の組（後備え・脇の手）の名の無い徒の兵を、一組三人まで外して need 人の空きを作る
  // mv：③④の間は、村へ寄せて来る味方の後ろの備（move）も、カメラの後ろで三十五m 外なら外してよい（11/28 10時 K564：③の始めに浅野の二陣・後備えが本人の五十m 内へ集まり 239）
  thinRear(rt, need, mv = false) {
    if (!LOW || !rt.player?.u) return;
    const me = rt.player.u.pos, cap = realCapOf(rt.def) + 10, cam = rt.camera?.position;
    const fw = mv && cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(_fwK) : null;
    const behind = (p) => fw && ((p.x - cam.x) * fw.x + (p.z - cam.z) * fw.z) < -0.3 * Math.hypot(p.x - cam.x, p.z - cam.z);
    const ok = (g, u) => { const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z); return d >= 100 || ((g.order === 'move' || g.order === 'hold') && d > 35 && behind(u.pos)); };   // 11/28 12時 K564：持ち場の組もカメラの後ろ三十五m 外なら（高遠の共通の外しと同じ形。③の始めに 239）
    let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) n++;
    let over = n + need - cap; if (over <= 0) return;
    const gs = [];
    for (const g of rt.army.groups) {
      if (g.team !== 0 || g.isPlayerSquad || g === rt.flags.kame || !(g.order === 'hold' || (fw && g.order === 'move')) || !g.units) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 3 || us.some((u) => u.atk || !ok(g, u))) continue;
      gs.push({ us, d: Math.hypot(us[0].pos.x - me.x, us[0].pos.z - me.z) });
    }
    gs.sort((a, b) => b.d - a.d);
    for (const { us } of gs) {
      const cut = us.filter((u) => !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho')).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 3; k++) { try { if (k12Drop(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
      if (over <= 0) break;
    }
  },
  okabeBack(rt) {
    for (const g of [rt.flags.oka, rt.flags.okaKiba]) if (g) { g.npcTakeMult = null; if (!K12_GG4_OFF) g.gunGuard = 0; }   // 12/26 nt4・gg4：退けば外す
    const F = rt.flags;
    if (F.okaBack) return;
    F.okaBack = true;
    for (const g of [F.oka, F.okaKiba]) if (live(g)) {
      // 横を突く騎馬にも退く下知を伝え、古い攻撃・移動の命令を残さない。
      g.onArrive = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
      g.order = 'retreat'; g.dest = { x: FROM_E.x, z: EXIT_N.z }; g.speed = 4.3; g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.target = null; u.aiT = 0; }
    }
    if (F.okaU?.alive) F.okaU.invuln = true;
    // 11/18 cloud-30 の見回り（710秒・岡部則綱を斬っても傷がつかない）：退く岡部（史実で落ちのびる）と供は斬り合いの相手から外し、見えない所まで退いたら戦場から下げる
    // 退く下知を受けた兵も追撃の目標から外す。家の間まで追い、壁に詰まるのを防ぐ。
    for (const g of [F.oka, F.okaKiba]) if (g) for (const u of g.units) if (u.alive && !u.gone) { u.noTarget = true; u.target = null; }
    rt.after(1.2, () => { if (!F.ending && F.step === 4) rt.say('岡部則綱', '横からも破れぬか……。引け、引け！', 2.8); });
    rt.after(4, () => this.toStep(rt, 5));
  },

  // 塙・淡輪の隊と塙団右衛門の侍衆を、追手の後ろから安松の北まで寄せて控えさせる（③で村へ。見える所には湧かせない）
  bringUp(rt, tight = false, spread = false) {
    const F = rt.flags;
    if (F.hana) return;
    // spread：一コマ二人ずつ組む（K12_KB）。後から来た兵にも keepReal を付ける
    const q = spread && K12_KB ? { queue: true, onFull: (g) => { for (const u of g.units) u.keepReal = true; } } : {};
    const lm = LOW;   // 11/28 K564：記憶の少ない端末は控えを六十三→四十六人に詰める（tight：空きが足りない時は三十四人）
    F.hana = this.foe(rt, '塙団右衛門の隊', { x: -6 * WD, z: -205 * WD }, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: tight ? 6 : lm ? 10 : 18 }, { type: 'gun', n: tight ? 2 : lm ? 4 : 6 }], { aim: { x: -3 * WD, z: -170 * WD }, hold: true, morale: 98, width: 5, rout: 999, ...q });
    F.awa = this.foe(rt, '淡輪重政の隊', { x: 2 * WD, z: -214 * WD }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: tight ? 5 : lm ? 8 : 12 }, { type: 'gun', n: tight ? 2 : 3 }], { aim: { x: 7 * WD, z: -176 * WD }, hold: true, width: 5, rout: 999, ...q });
    // 淡輪重政は団右衛門の脇（村の北の口）に馬を立てて控え、団右衛門が討たれてから斬り込む（史実の順）
    // 隊の後列まで北端の内に置く。中心を端に置くと供の侍が場外から動き始めてしまう。
    F.awaG = this.foe(rt, '淡輪重政の手', { x: HATA.x + 9, z: -210 * WD }, [{ type: 'busho', n: 1, o: { name: '淡輪重政', invuln: true, horse: true } }, { type: 'samurai', n: 3 }], { aim: { x: HATA.x + 9, z: HATA.z - 4 }, hold: true, morale: 100, width: 3, rout: 999 });
    F.awaG.seekRange = 0; F.awaG.aggro = 0; F.awaG.stay = true;   // stay の訳は下の侍衆の所（11/18 04:55）
    if (!K12_SF_OFF) F.awaG.stayFirm = true;   // 共通の全力の波に持ち場を外させない（上の K12_SF_OFF の所）
    k12Shield(F.awaG);
    F.awaU = F.awaG.units.find((u) => u.name === '淡輪重政');
    // 団右衛門の討死までは控えの将。討てない相手を追って止まらず、史実の斬り込み前にも討たせない。
    F.awaU.noTarget = true; F.awaU.mustLive = true;
    // 11/18 09:20 クラウド（act bot・位置の記録）：②で塙・淡輪の本隊が畷の南（z−114）まで出て、北で追手と斬り合う本人とそこでぶつかり、
    //   ③の前に三十六人が八人まで減って③の村の戦が空（3／3人）になった。②の間は安松の北（z−170）で控え、自分からは寄せない
    // 11/18 15:10 クラウド（位置の記録）：それでも②の九十九秒で塙・淡輪が attack に替わり、北に残った本人と畷（z−110〜−160）で斬り合って
    //   三十六人が十四人に減り、③の村の戦は本人の討ち取り0・0・4だった。②の間は寄せの気付き（aggro）も五歩に絞る（③で戻す）
    for (const g of [F.hana, F.awa]) { g.speed = 4.4; g.seekRange = 5; g.aggro = 5; }
    // 11/18 クラウド：北で控える塙・淡輪の隊（本人から百歩より遠い）が、本物の兵の上限の外し（depth_reserve.js pruneFar）で
    //   出た時から消され、③が兵0で六秒で済んだ・残りが少なく辻で百秒待った。筋書きの隊は外させない。
    for (const g of [F.hana, F.awa, F.awaG]) for (const u of g.units) u.keepReal = true;
    const mkHata = () => {
    // 塙団右衛門は侍衆を連れて村の北の口に構える（⑤まで前に出ない）。止めは主人公の手だけ（三4）
    F.hata = this.foe(rt, '塙団右衛門の侍衆', { x: HATA.x, z: -210 * WD }, [{ type: 'busho', n: 1, o: { name: '塙団右衛門', flag: 'sashi:字塙団右衛門:#ece6d6:#201f1c', invuln: true, horse: true } }, { type: 'samurai', n: tight ? 5 : lm ? 7 : 10 }, { type: 'gun', n: 2 }], { aim: HATA, hold: true, morale: 100 });
    for (const u of F.hata.units) u.keepReal = true;
    F.hata.seekRange = 0; F.hata.aggro = 0;   // ⑤まで村の北の口から動かない（村の乱戦に先に紛れ込まない）
    // 11/18 04:55 クラウド（act bot・位置の記録）：③で控えの侍衆が共通の寄せ（重なった move の隊を attack に替える等）に起こされ、
    //   討てない団右衛門ごと本人を戦場の北東の隅（140,−165）まで追い回した。本人は逃げ続けて③④⑤で討ち取り8。控えの二隊は stay で共通の寄せから外す
    F.hata.stay = true;
    if (!K12_SF_OFF) F.hata.stayFirm = true;
    k12Shield(F.hata);
    F.hanaU = F.hata.units.find((u) => u.name === '塙団右衛門');
    // 控えの間は討てない将へ注視・攻撃を吸わせない。⑤の斬り込みで狙えるようにする。
    F.hanaU.noTarget = true; F.hanaU.mustLive = true;
    F.hanaU.onWound = (src) => {
      if (F.ending || rt.over || !src?.isPlayer || F.step !== 5 || !F.hanaU.alive) return;
      // 「討ち取ったり」を先に出す（後から出すと、共通の「〇〇が討たれた」の知らせに重ねて消される。五3）
      F.hanaU.invuln = false; F.hanaByMe = true; rt.banner('塙団右衛門、討ち取ったり'); F.hanaBanner = true; rt.army.kill(F.hanaU, src);
    };
    };
    // 12/12 K12_KB：②で控えを出す時は侍衆を三コマ後（0.15秒・安松の北の見えない所）に組み、淡輪の手と同じコマに馬つきの将を二人重ねない
    if (q.queue) rt.after(0.15, () => { if (!F.ending && !F.hata) mkHata(); }); else mkHata();
  },

  // 殿の撃っては退く：足場（LEGS）で北を向いて構え、鉄砲を放ってから次の足場へ駆ける
  kameLeg(rt) {
    const F = rt.flags, g = F.kame;
    if (!live(g) || F.leg >= LEGS.length) return;
    // 12/05 16:20 UTC クラウド：①で殿が畷の南（z−91）まで押されていると、北の足場（z−110）へ戻れず「move」のまま三十秒立った。自分より北の足場は飛ばす（?k12kame=old で前）
    if (!K12_KAME_OLD) { const c0 = g.center(); while (c0 && F.leg < LEGS.length - 1 && LEGS[F.leg] < c0.z - 4) F.leg++; }
    const z = LEGS[F.leg], x = F.leg === LEGS.length - 1 ? LINE.x - 2 : -3;
    // 撃つ足場へ着くまでは退く下知を守り、北の追手へ引き返さない。
    g.focus = null; g.keepMoveOrder = true; g.marching = true; g.retreatOnly = true; g.seekRange = 0;
    for (const u of g.units) { u.target = null; u.aiT = 0; }
    g.order = 'move'; g.dest = { x, z }; g.speed = 3.8; g.aggro = 0;
    g.onArrive = (q) => {
      if (F.step !== 2 || F.ending) return;
      q.keepMoveOrder = false; q.marching = false; q.retreatOnly = false;
      q.order = 'hold'; q.anchor = { x, z }; q.facing = Math.PI; q.aggro = 24; q.seekRange = 0;
      F.legT = rt.t; F.legHold = true;
      // 到着だけでは斉射音を鳴らさない。実際の射撃と、生きた鉄砲兵・射程内の敵を確かめる kerai.tick に任せる。
    };
    F.legHold = false;
  },

  // 塙団右衛門の最期（主人公が止めを刺した時だけ。onWound が呼ぶ。三4）
  hanawaFalls(rt) {
    const F = rt.flags;
    // 11/18 クラウド k365-cloud-28：味方や刻限で団右衛門が討たれた時も⑤を締める（本人の手柄の時だけ !hanaByMe で戻ると、淡輪も勝ちも来ず千八十秒の時切れで負けた・act bot）
    if (F.hanaDown || F.step !== 5) return;
    F.hanaDown = true; F.hanaDownT = rt.t;
    F._awaDoomS ??= (typeof location !== 'undefined' && /[?&]k12awa=60/.test(location.search) ? 60 : 28);
    // 討死の知らせと同時に目標も済ませる。淡輪の斬り込みを待つ間に未達成を残さない。
    rt.objDone('s5');
    if (!F.hanaBanner) rt.banner(F.hanaByMe ? '塙団右衛門、討ち取ったり' : '塙団右衛門、討ち死に');
    if (F.hanaByMe) rt.award((t) => { t.special = { label: '塙団右衛門を討ち取った', pts: 32 }; }, '塙団右衛門を討ち取った');
    // 士気を落とすだけでは、組頭の残る隊に攻撃命令が残る。
    // 侍衆・前線の隊・騎馬に加え、畷から残った先手と追手にも退く下知を伝える。
    // 別隊の淡輪本人だけが最後に斬り込み、古い追撃命令の残兵は村を攻め続けない。
    for (const g of [F.hata, F.hana, F.awa, F.hanaKiba, F.hana1, F.oka1, F.chase, F.chase2]) if (live(g)) {
      g.onArrive = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
      g.noRout = false; g.morale = Math.min(g.morale, 15);
      g.order = 'retreat'; g.dest = { x: EXIT_N.x, z: EXIT_N.z }; g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.target = null; u.aiT = 0; }
    }
    // 淡輪重政は団右衛門の死を見て敵中へ斬り込み、永田治兵衛に首を取られた（史実の順。それまでは討たれない）。
    //   討死と勝ちは固定の秒数で先取りせず、村で浅野勢と槍を合わせてから締める。
    const awa = F.awaU;
    if (awa?.alive) {
      // 村へ斬り込む前に、北の口で味方の槍に討たれたり手傷で退いたりさせない。
      awa.noTarget = true; awa.mustLive = true; awa.invuln = true;
      awa.onWound = () => {};
      // 北の口で敵を追うと、討てないまま村へ入れず終戦も止まる。まず辻へ斬り込む。
      if (live(F.awaG)) {
        const g = F.awaG;
        g.stay = false; g.stayFirm = false; g.order = 'move'; g.dest = { x: VILLAGE.x, z: VILLAGE.z - 6 }; g.anchor = { ...g.dest };
        k12Unshield(g);
        g.onArrive = null; g.focus = null; g.keepMoveOrder = true; g.marching = true;
        g.seekRange = 0; g.aggro = 0; g.speed = 4.6;
        for (const u of g.units) { u.target = null; u.aiT = 0; }
      }
      rt.after(0.4, () => { if (awa.alive) rt.say('淡輪重政', '団右衛門殿が果てたか。六郎兵衛も続くぞ！', 2); });
    } else rt.after(1.2, () => rt.say('浅野の侍', '団右衛門、討ち取ったり！', 2.6));
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.objDone('s5');
    rt.tracker.main = true;
    rt.player.u.invuln = true;
    for (const g of F.foes) if (live(g)) {
      // 村へ戻る途中の侍衆にも退く下知を残す。古い到着処理で再び攻撃へ戻さない。
      g.onArrive = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
      g.order = 'retreat'; g.dest = { x: EXIT_N.x, z: EXIT_N.z }; g.speed = 4.2; g.aggro = 0;
    }
    sfx('horagai', 0.8);
    // 団右衛門を討った手柄を、締めの小さい手柄で上書きしない。
    rt.award((t) => { t.main = true; if ((t.special?.pts || 0) < 20) t.special = { label: '樫井で塙の先手を破った', pts: 20 }; }, '樫井で塙の先手を破った');
    rt.banner('樫井の戦い、浅野の勝ち');
    const A = this.talk.after;
    rt.after(1.2, () => rt.say('使番', '申し上げます。治房の本隊は塙の死を聞き、貝塚から大坂へ引き上げた由', 3.4));
    rt.after(5, () => rt.say(A[0][0], A[0][1], 3.6));
    rt.after(9, () => rt.say(A[1][0], A[1][1], 3.6));
    rt.after(13, () => rt.say(A[2][0], A[2][1], 3.2));
    // 亀田と上田の手柄の争い（のちに亀田が浅野家を去るもと。battle_learn）
    rt.after(16.5, () => rt.say(A[3][0], A[3][1], 3.4));
    rt.after(20.2, () => rt.say(nm(rt), '国の一揆を鎮め、大坂へ攻め上りましょうぞ', 3.2));
    // 11/17 K355 クラウド k365-cloud-42：名を売って死んだ浪人の締め（木札の伝え）
    rt.after(24, () => { if (!rt.over && !rt.ended) rt.say('浅野の侍', '団右衛門の骸の懐に、名を書いた木の札が一枚……', 3); });
    rt.after(27.4, () => { if (!rt.over && !rt.ended) rt.say('亀田高綱', '名を残すために来た男よ。手厚く葬ってやれ', 3); });
    // 締めの会話の後も戦場の余韻を残す（全戦共通の戦後は最低三十秒）。
    rt.finish({ scriptedEnd: true }, 30);
  },

  lose(rt, title, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.objFail('s' + (F.step || 1));
    rt.banner(title, why);
    rt.finish({ scriptedEnd: true, failureReason: why }, 6);
  },

  update(rt, dt) {
    const F = rt.flags;
    k281Tick(rt, dt, F.step || 0);
    // ①は目標の塙・岡部の先手で戦う。別の後詰を本人の周りに補い続けると、
    // 討っても目標が進まず囲まれるため、既存の布陣と先手だけで受ける。
    try { jin12.tick(rt, dt); } catch (e) { if (!rt.flags._jinErr) { rt.flags._jinErr = 1; console.warn("樫井の陣立て", e); } }
    // 12/12 18時 クラウド 樫井の持ち主（17:30 の［未］K804 通しが九〜十一分）：逆寄せの波（十八人）が本人の二十五m 内の味方七十〜百に先に討たれ、
    //   本人の討ちは波ごと0〜4・波は十〜二十秒で崩れて八波で終わった。波が出ている間だけ、本人の四十五m 内の味方の組（本人の組でない）の刃を三割五分に（三十m では 18:00 の bot 3本で波ごとの本人の討ちが0〜2のまま）
    //   （高遠 tkAllyBlade と同じ形・人は足さない）。波が無い時・離れたら元へ戻す（?k1212k12b=0 で前）
    if (!K12_B_OFF && (F.k12BladeT = (F.k12BladeT || 0) - dt) <= 0) {
      F.k12BladeT = .5;
      const W = rt._k780j, on = !!(W && W.wave && !W.done && !rt.over), pp = rt.player.u.pos, tm = rt.player.u.team;
      if (on || F.k12BladeN) {
        let n = 0;
        for (const g of rt.army.groups) {
          if (g.team !== tm || g.isPlayerSquad) continue;
          const c = on && g.count && g.center?.();
          const near = c && Math.hypot(c.x - pp.x, c.z - pp.z) < 45;
          if (near && g._k12BladeBase === undefined) { g._k12BladeBase = g.dmgMult; g.dmgMult = (g.dmgMult ?? 1) * .35; }
          else if (!near && g._k12BladeBase !== undefined) { g.dmgMult = g._k12BladeBase; g._k12BladeBase = undefined; }
          if (g._k12BladeBase !== undefined) n++;
        }
        F.k12BladeN = n;
      }
    }
    // 11/22 クラウド 樫井の持ち主（K564）：?mem=4 の描かずの数えで 60秒 252・120秒 279・160秒 271・180秒 260（予算205）。
    //   三秒ごとに、カメラの後ろか百m 外の持ち場の組（上田・知近・本陣・後備え）の名の無い徒の兵を遠い組から外す。記憶の多い端末とパソコンは今まで通り
    // 11/28 K564：これから本人が斬り合う控えの敵（①の塙の先手・岡部・⑤の団右衛門と淡輪の手）は、着く前に減らさない（mem=4 の描かずの通しで、畷の北に構えた塙の先手が二十五→六人に外され、①が討つ数の決めに届かず刻限まで百八十秒続いた）
    // 12/01 stall_kick 係 Mac K738：渡す決まり（skip の閉包つき）を毎コマ作らず、戦ごとに一度だけ作る（F は戦の間同じ）
    // ⑤で控えが持ち場を出たら狙わせない印を外す（K12_NT_OFF の所。斬り込みの道が幾つもあるので毎コマ見る）
    if (F.step >= 5) { if (!F._k12ntH && F.hata && !F.hata.stay) { F._k12ntH = true; k12Unshield(F.hata); } if (!F._k12ntA && F.awaG && !F.awaG.stay) { F._k12ntA = true; k12Unshield(F.awaG); } }
    try { takatoMemCap(rt, dt, F._k12CapOpt ??= { skip: (g) => g === F.hana1 || g === F.oka1 || g === F.oka || g === F.hata || g === F.awaG }); } catch (e) { /* そのまま */ }
    // 11/28 10時 K564：記憶の少ない端末は③④の間、三秒ごとに予算を越えた分だけ味方の後ろの備を外す（③の始め 239・④の始め 234 だった）
    // 11/28 12時 K564：前夜の話（段0）と①②の間も同じ（mem=4 の数えで始めから 215〜221・岡部の先手が出る55秒に 238）
    if (LOW && F.step <= 4 && !F.ending && (F.thinT = (F.thinT || 0) - dt) <= 0) { F.thinT = 3; try { this.thinRear(rt, 10, true); } catch (e) { /* そのまま */ } }
    if (lowTrim(rt) && !F.ending && (F.overT = (F.overT || 0) - dt) <= 0) { F.overT = 0.5; try { this.trimOver(rt); } catch (e) { /* そのまま */ } }
    // 11/28 K564：記憶の少ない端末で後に回した岡部の控えを、③の間に空きが出たら出す（遠い松原の陰へ。④で東の口へ寄せる）
    if (F.okaLate && !F.oka && F.step === 3 && !F.ending && (F.okaLateT = (F.okaLateT || 0) - dt) <= 0) {
      F.okaLateT = 2;
      // 12/26 08:20 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 0806：岡部の控えが③の間に出ず、④の始めに四十人のうち五人しか立たず本人の討ち0で④が済んだ＝共通の上限 REALCAP_Q に空きが無かった）：
      //   thinRear・trimOver の後に、①と同じ capRoom（本人から八十m 外・画面の外・斬り合っていない名無しだけ）でも四十人の空きを作る（?k1226k12or4=0 で前）
      if (!this.okaRoom(rt)) { this.thinRear(rt, 40, true); this.trimOver(rt, 40); if (!K12_OR4_OFF) this.capRoom(rt, 40); }   // 22時：遠い兵からも（④の始め 218〜221）。11/28 10時 K564：岡部の四十人の前に、カメラの後ろの寄せる味方の備から空きを作る（④の始めに 223 だった）
      // 12/24 17:00 UTC クラウド 樫井の持ち主（act bot 1651 の毎秒の記録：岡部の控えは空きを待って③の終わりの十秒前に東の田の向こう FROM_E（東の口から二百十余m）に出て、
      //   ④の七十秒の刻限のうち六十秒を歩き、本人の討ち0のまま刻限で済んだ）：③の三十秒を過ぎて遅れて出す時は、本人から見えていなければ畦の陰（OKA_NEAR）、次に松原の陰に出す（?k1224k12on=0 で前）
      // 12/25 04:40 UTC 同じ持ち主（act bot --mobile 0433 の POSLOG：③が三十秒で済み、岡部の控えは③の二十二秒目に空きが出て『三十秒の内』の決まりで FROM_E（東の口から二百m）に出て、
      //   ④の七十秒のうち八十七秒を歩き本人の討ち1）：三十秒の内でも、見えていなければ近い陰に出す（?k1225k12ol=0 で前）
      if (this.okaRoom(rt)) { F.okaLate = false; this.okaWait(rt, K12_ON_OFF || (K12_OL_OFF && rt.t - F.stepT <= 30) ? FROM_E : !seenSpot(rt, OKA_NEAR.x, OKA_NEAR.z, 20) ? OKA_NEAR : !seenSpot(rt, OKA_WAIT.x, OKA_WAIT.z, 20) ? OKA_WAIT : FROM_E); }
    }
    // 12/24 02:35 UTC クラウド 樫井の持ち主（act bot 0201 三本の POSLOG：④の始めに岡部の旗の中は東の口から百〜百二十m 先＝まだ松原へ歩く途中で、東の口へ着くまで四十〜五十秒。
    //   その間に④の七十秒の刻限が減り、本人の討ち 1・2・2）：③の三十秒を過ぎたら、岡部の控えを松原の陰から東の口の四十余歩先の畦の陰（OKA_NEAR）へ寄せて控える（?k1224k12o4=0 で前）
    if (F.step === 3 && F.oka && F.oka.stay && !F._okaNear && !F.ending && rt.t - F.stepT > 30 && !/[?&]k1224k12o4=0\b/.test(globalThis.location?.search || '')) {
      F._okaNear = 1; const g = F.oka;
      g.order = 'move'; g.dest = { x: OKA_NEAR.x, z: OKA_NEAR.z }; g.anchor = { x: OKA_NEAR.x, z: OKA_NEAR.z }; g.speed = Math.max(g.speed || 0, 4.3);
      g.onArrive = (q) => { if (q.order === 'move') q.order = 'hold'; };
    }
    // 11/18 クラウドせ（K-k12①【難】）：す の見下ろし（camHigh）を、vanguardJoined でなく敵との間で切る（味方の鉄砲が当たっただけで立ち、
    //   始めの数秒で肩越しへ戻っていた）。塙・岡部の先手が本人の三十五歩内に来るまで上から見せ、寄れば二秒ほどで戻す
    {
      const u0 = rt.player?.u;
      let want = 0, nearU = null;
      if (u0?.alive && !F.ending && (F.step || 0) <= 1) {
        let near = 1e9;
        // K738：毎コマの二つの組の入れ物と空の配列を作らない（同じ順・同じ答え）
        for (let gi = 0; gi < 2; gi++) { const us = (gi ? F.oka1 : F.hana1)?.units; if (us) for (let i = 0; i < us.length; i++) { const v = us[i]; if (v?.alive) { const d2 = (v.pos.x - u0.pos.x) ** 2 + (v.pos.z - u0.pos.z) ** 2; if (d2 < near) { near = d2; nearU = v; } } } }
        // 12/12 12時 クラウド 樫井の持ち主（okashii_1000_tokugawa T112「視点が遠く、自分が画面の真ん中の小さな赤い点・甲冑も見えない」8〜60秒）：
        //   広い戦場（K834）で本人の出だしから畷の先手まで百m 余りあり、歩く三十〜四十秒ずっと見下ろしのままだった。見下ろしは先手が三十五〜七十五歩に見えている間だけ（遠い間は肩越し）。?k1212cam=0 で前
        if (near > 35 * 35 && (K12_CAM_OFF || near < 75 * 75)) want = 1;
      }
      camHigh = dt >= 0.5 || !rt.t ? want : camHigh + (want - camHigh) * Math.min(1, dt * (want ? 2 : 1.2));
      // 12/20 02時 UTC クラウド 樫井の持ち主（物差し⑥・_k12_camy.mjs：見下ろしの間、塙の先手の頭が画面の高さ 0.80〜1.13＝上の端の外。カメラは下へ十〜二十度向き、
      //   見る先を前へ延ばしても下向きのまま地面を見ていた）：見下ろしの間だけ、上下の見回しの下向きを一秒に〇・六ずつ水平近く（−0.04）まで戻す（自分で上を向いた時はそのまま・?k1220k12pt=0 で前）
      if (!K12_PT_OFF && camHigh > 0.3 && rt.player && rt.player.pitch < -0.04) rt.player.pitch = Math.min(-0.04, rt.player.pitch + dt * 0.6);
      // 12/20 03時 UTC クラウド 樫井の持ち主（02:30 の［未］・_k12_camy.mjs：見下ろしの間、塙・岡部の先手が本人の向きの横＝画面の横の外 x 1.0〜1.5 の回がある）：
      //   見下ろしの間だけ、自分で目を回していない時（一秒半触らない）、一番近い先手が向きから二十六度より外なら、一秒に〇・七ずつ向きを寄せる（?k1220k12yw=0 で前）
      const PL = rt.player;
      if (!K12_YW_OFF && camHigh > 0.3 && nearU && PL && !PL.lock && (PL.lookIdle ?? 9) > 1.5) {
        const cy = PL.yaw + (PL.camYawOff || 0);
        let d = Math.atan2(nearU.pos.x - u0.pos.x, nearU.pos.z - u0.pos.z) - cy;
        d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        if (Math.abs(d) > 0.45) PL.yaw += Math.sign(d) * Math.min(Math.abs(d) - 0.3, dt * 0.7);
      }
    }
      // 12/12 クラウド 樫井の持ち主（写真 24秒「①の本人の周りの野が空く」・_k12_nocount.mjs）：手勢十六は組み立ての持ち場（START の脇）に残り、
      //   本人は道の始め（共通の進軍の列で動いた所）に居て、始めから六十歩離れていた。①の二十五秒まで追い付かず、本人の四十歩の味方は0〜6
      //   → 話の間（段0・本人は止まっている）に一度だけ、手勢を本人の後ろ四〜八歩へ並べ直す（?k12mine=old で前）
    { const P = rt.player?.u, g = F.mine, c = live(g) && g.center();
      if (c && !F._mineFit && !K12_MINE_OLD && !F.step && P?.alive && dist(c, P.pos) > 20) {
        F._mineFit = true;
        // 12/26 クラウド 樫井の持ち主（物差し⑥ 写真 0352_1・POSLOG：共通の行軍の列は上限で0人、手勢十七は本人の後ろ＝開戦の一枚が野原に一人）
        //   → 手勢は本人の前（殿の向き）六歩へ並べ、①の歩みの間も前を歩かせる（?k1226k12mf=0 で前）
        const fw = K12_MF_OFF ? null : k12Ahead(P.pos), ox = fw ? fw.x * 6 + fw.z * 2 : 2, oz = fw ? fw.z * 6 - fw.x * 2 : 5;
        const dx = P.pos.x + ox - c.x, dz = P.pos.z + oz - c.z;
        for (const u of g.units) if (u.alive && !u.gone) {
          const nx = u.pos.x + dx, nz = u.pos.z + dz;
          if (rt.world?.walkable?.(nx, nz) === false) continue;
          u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
        }
        if (g.anchor) { g.anchor.x = P.pos.x + ox; g.anchor.z = P.pos.z + oz; }
        c.x += dx; c.z += dz; F.mineC = { x: c.x, z: c.z };
      }
    }
    if (F.ending || !F.step) return;
    const P = rt.player.u;
    // 11/19 クラウド kaito2（K281・司令塔の決め）：②の退きで、本人に置いて行かれた追手（本人の六十五m より遠い）は、三秒ごとに本人の四十五m 後ろ（北・本人の背の向こう＝画面の外）へ寄せる。数は変えない
    // 11/21 クラウド（act bot 504秒・★★二十五回『兵が一息で飛んだ』：塙の追手・新手が三秒ごとに二十〜三十m 前へ飛んだ）：
    //   置き場を書き換えて寄せるのをやめ、置いて行かれた隊は駆け足（6.6）で本人を追い、五十m 内に追い付けば元の足（4.4）に戻す
    if (F.step === 2 && P?.alive && (F._chT = (F._chT || 0) - dt) <= 0) {
      F._chT = 1;
      for (const g of [F.chase, F.chase2]) if (g && !g.routed) {
        let n = 0, far = 0;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing) continue;
          n++; if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 55 && u.pos.z < P.pos.z) far++;
        }
        g.speed = n && far * 2 >= n ? 6.6 : 4.4;
        if (g.speed > 5) { g.anchor = { x: P.pos.x, z: P.pos.z - 10 }; g.seekRange = 120; }
      }
    } else if (F.step !== 2) for (const g of [F.chase, F.chase2]) if (g && g.speed > 5) g.speed = 4.4;
    // 12/05 20時 UTC クラウド 樫井の持ち主（物差し⑥・史実・K285）：道の始めの行軍の列（飾り・狙われない十八人）が①で八丁畷の南 (-15,-115) へ
    //   共通の寄せに起こされ（order attack）、狙われないまま①で四十〜七十五人を討っていた（_k12_ektrace.mjs：①の敵の討死 289 のうち列が七十五）。
    //   史実の浅野の本隊は樫井へ退いており、八丁畷で受けたのは亀田の殿だけ → 列は①から斬り合わず、村の南の備えの後ろ（上田の手の後ろ）へ退く（?k12march=old で前）
    if (F.marchG && !K12_MARCH_OLD && !F.marchG._k12back && (F.step || 0) >= 1) {
      const g = F.marchG; g._k12back = true;
      // 12/12 クラウド 樫井の持ち主（act bot --mobile 1131：列が (-14,-175) で ord=path のまま百秒立った）：共通の列の掛け直し（march_open.js の keep・九十秒まで）が
      //   この退きの move を半秒ごとに path へ戻していた → 退きを決めたら列の歩みは済んだ事にする（?k12march=old で前）
      g._marchDone = true;
      g.peaceful = true; g.fire = false; g.aggro = 0; g.seekRange = 0; g.noEngage = true; g.focus = null;
      g.order = 'move'; g.dest = { x: LINE.x - 10, z: LINE.z + 14 }; g.keepMoveOrder = true; g.marching = true; g.path = null;
      for (const u of g.units) { u.target = null; u.atk = null; u.moveTo = null; }
      g.onArrive = (q) => { q.order = 'hold'; q.keepMoveOrder = false; q.marching = false; q.facing = Math.PI; q.anchor = { x: LINE.x - 10, z: LINE.z + 14 }; };
    }
    // 退いた岡部の隊は、本人から六十m 離れたら戦場から下げる（取り残された無敵の将を斬り続けない）
    // 崩れて逃げる岡部の兵を追って安松の家に詰まらないよう、退く兵は狙いから外す。
    if (F._okaRush && F.oka && (F.step !== 4 || F.okaBack || F.oka.order !== 'move' || F.oka.units.some((u) => u.alive && dist(u.pos, F.okaMeet || EAST) < 35))) { F._okaRush = 0; F.oka.speed = 4.3; }   // 12/25 駆け足は道の半ばの三十五m 手前まで
    if (F.step === 4 && F.oka && !F.okaBack) for (const u of F.oka.units) {
      if (u.alive && !u.gone && u.fleeing) u.noTarget = true;
    }
    if (F.okaBack && (F.okaGoneT = (F.okaGoneT || 0) - dt) <= 0) {
      F.okaGoneT = 1;
      for (const g of [F.oka, F.okaKiba]) if (g) for (const u of g.units.slice()) if (u.alive && !u.gone && dist(u.pos, P.pos) > 60) k12Drop(rt, u);
    }
    // 11/18 03:15 クラウド（act bot 153秒）：控えの淡輪重政の手の侍が北の口へ寄る途中 (7,-107) で、行き先 (5,-86) を前に move のまま二十秒止まった
    //   （控えは索敵0で、すぐ脇の新手に道を塞がれる）。控えの二隊（淡輪の手・団右衛門の侍衆）は、move のまま六秒動かない兵を行き先へ一歩半ずつ送る
    if ((F.resvT = (F.resvT || 0) - dt) <= 0) {
      F.resvT = 1;
      // 村へ行軍する塙・淡輪の隊も、味方と重なって足が止まることがある。
      for (const g of [F.awaG, F.hata, ...(F.step === 3 ? [F.hana, F.awa, ...(F.rest3 || [])] : [])]) {
        if (!live(g) || g.order !== 'move' || !g.dest) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.atk || u.mounted && u.name) { u._k12r = null; continue; }
          const d = dist(u.pos, g.dest), s = u._k12r;
          if (d < 4 || !s || dist(u.pos, s) > 0.3) { u._k12r = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
          if (++s.n < 6) continue;
          const k = Math.min(1.5, d - 3) / d, nx = u.pos.x + (g.dest.x - u.pos.x) * k, nz = u.pos.z + (g.dest.z - u.pos.z) * k;
          if (rt.world?.walkable?.(nx, nz) === false) continue;
          u.pos.x = nx; u.pos.z = nz; u.aiT = 0; u._k12r = null;
        }
      }
    }
    // 11/18 08:12 クラウド（act bot 530秒）：上田宗箇の手の馬の侍が (15,-54) で、四歩先の行き先 (16,-58) を前に attack のまま二十秒止まった
    //   （味方と0.5mに重なり、馬なので浅野の備えの重なり解きからも外れていた）。浅野の三つの備は、打ち合っていない兵が
    //   行き先の三歩より外で八秒動かなければ、行き先へ一歩半ずつ送る（馬の侍も。名のある将は外す）
    if ((F.asaPushT = (F.asaPushT || 0) - dt) <= 0) {
      F.asaPushT = 1;
      // 11/19 クラウド（act bot 465秒：敵を前に二十秒止まった五回）：③〜⑤で殿の手が討たれ尽き亀田高綱ひとり（不死身の馬上）になると、
      //   attack のまま敵の前で立ち続けた。手勢を失った将は村の南（上田の備えの後ろ）へ下がって采配を振る（史実も亀田は生き残った）
      const kg = F.kame;
      if (F.step >= 3 && live(kg) && !kg._alone && !kg.units.some((u) => u.alive && !u.gone && !u.name)) {
        kg._alone = true; kg.order = 'hold'; kg.anchor = { x: VILLAGE.x + 10, z: VILLAGE.z + 26 }; kg.seekRange = 0; kg.aggro = 0; kg.focus = null;
        kg.keepMoveOrder = false; kg.marching = false; kg.onArrive = null; F.kameRun = null;
        for (const u of kg.units) if (u.alive) { u.target = null; u.aiT = 0; }
      }
      if (kg?._alone && kg.order !== 'hold') { kg.order = 'hold'; kg.anchor = { x: VILLAGE.x + 10, z: VILLAGE.z + 26 }; kg.seekRange = 0; kg.aggro = 0; }
      for (const g of [F.ueda, F.tomo, F.kame]) {
        if (!live(g)) continue;
        for (const u of g.units) {
          const to = (u.qualityAbstract || u.farSim) ? u._farWant : u.moveTo;
          if (!u.alive || u.gone || u.fleeing || u.downed || u.atk || u.swing || u.name || !to) { u._k12p = null; continue; }
          const d = dist(u.pos, to), s = u._k12p;
          if (d < 3 || !s || dist(u.pos, s) > 0.3) { u._k12p = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
          if (++s.n < 8) continue;
          // 11/19 05:50 クラウド（act bot 384秒）：上田宗箇の手の二人が (−1,−65) で行き先 (−8,−49) を前に二十秒＝真っ直ぐ先が家で塞がれ、送りが掛からなかった。
          //   真っ直ぐが歩けなければ左右へ四十五度・九十度振った一歩半を試し、どれも塞がれて十六秒経てば今の所を持ち場とする
          const ux = (to.x - u.pos.x) / d, uz = (to.z - u.pos.z) / d, st = Math.min(1.5, d - 2);
          let moved = false;
          for (const a of [0, 0.785, -0.785, 1.571, -1.571]) {
            const c = Math.cos(a), sn = Math.sin(a), nx = u.pos.x + (ux * c - uz * sn) * st, nz = u.pos.z + (ux * sn + uz * c) * st;
            if (rt.world?.walkable?.(nx, nz) === false) continue;
            u.pos.x = nx; u.pos.z = nz; u.aiT = 0; u._k12p = null; moved = true; break;
          }
          if (!moved && s.n >= 16) { u.moveTo = { x: u.pos.x, z: u.pos.z }; if (u._farWant) u._farWant = { x: u.pos.x, z: u.pos.z }; u._k12p = null; }
        }
      }
    }
    // 12/12 22時 UTC クラウド 樫井の持ち主（_k12_grptrace.mjs・描かず act の頭）：⑤で団右衛門と淡輪が果てた後、上田・知近・亀田の三つの備（七十余り）が
    //   同じ一点（村の辻 (−2,−78)・討つ的の居た所）を持ち場のまま、動かず一塊に重なって百秒立った（330〜430秒）。二人とも果てたら一度だけ、
    //   村の北の口の東・西・辻の後ろへ持ち場を分け、北を向いて構えさせる（数・強さは同じ・?k1212spr=0 で前）
    if (!K12_SPR_OFF && F.step >= 5 && F.hanaDown && !F._k12spr && !(F.awaU?.alive)) {
      F._k12spr = true;
      const spots = [[F.ueda, 13, -6], [F.tomo, -13, -6], [F.kame, 0, 8]];
      for (const [g, ox, oz] of spots) {
        if (!live(g) || g._alone) continue;
        let a = { x: VILLAGE.x + ox, z: VILLAGE.z + oz };
        for (const dz of [0, 4, -4, 8]) { const q = { x: a.x, z: VILLAGE.z + oz + dz }; if (rt.world?.walkable?.(q.x, q.z) !== false) { a = q; break; } }
        g.focus = null; g.order = 'attack'; g.anchor = a; g.facing = Math.PI; g.seekRange = 40; g.aggro = Math.max(g.aggro || 0, 16);
        for (const u of g.units) if (u.alive && !u.atk && !(u.target?.alive)) { u.target = null; u.aiT = 0; }
      }
    }
    // 11/18 04:55 クラウド：⑤の前に控えの二隊が持ち場（北の口）から二十五歩より離れたら、持ち場へ戻す（共通の頭に attack へ替えられても追い回させない）
    if ((F.homeT = (F.homeT || 0) - dt) <= 0) {
      F.homeT = 2;
      for (const [g, at] of [[F.hata, HATA], [F.awaG, { x: HATA.x + 9, z: HATA.z - 4 }], [F.oka, F._okaNear ? OKA_NEAR : OKA_WAIT]]) {   // 12/24：③の後半は東の口寄りの控え（OKA_NEAR）を持ち場に
        if (!live(g) || !g.stay || (F.step || 0) < 2 || g.order === 'move' && g.dest && dist(g.dest, at) < 2) continue;
        const c = g.center();
        if (g.order === 'hold' && dist(c, at) < 25 && !g.focus) continue;
        g.focus = null; g.seekRange = 0; g.aggro = 0;
        if (dist(c, at) < 25) { g.order = 'hold'; g.anchor = { x: at.x, z: at.z }; }
        // 11/19 クラウド（act bot 302秒 ★：団右衛門の侍衆が持ち場へ戻る move のまま本人のすぐそばで六秒何もしない）：戻る道でも三歩半内の相手には槍を合わせる
        else { g.order = 'move'; g.dest = { x: at.x, z: at.z }; g.keepMoveOrder = true; g.marching = true; g.aggro = 3.5; g.onArrive = (q) => { q.keepMoveOrder = false; q.marching = false; if (q.order === 'move') { q.order = 'hold'; q.aggro = 0; } }; }
        for (const u of g.units) if (u.target?.isPlayer && dist(u.pos, P.pos) > 4) { u.target = null; u.aiT = 0; }
      }
    }
    // 11/18 クラウド：⑤で浅野知近の手（残り5人・うち4人は遠くの軽い兵）が辻 (1,-49) で一点に重なって止まった（act bot 733秒）。
    //   共通の散らし（depth_reserve.js）は hold か新手の attack で五人からしか効かないので、浅野の三つの備は三人から、
    //   斬り合っていない兵が半分より重なって四秒続いたら、その場で一人ずつ渦の形（1.4m 間）に並べ直す（一回2.5mまで）
    if ((F.asaUnT = (F.asaUnT || 0) - dt) <= 0) {
      F.asaUnT = 1;
      for (const g of [F.ueda, F.tomo, F.kame]) {
        if (!live(g)) continue;
        const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed);
        let close = 0;
        for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
        // 11/19 クラウド（act bot 389秒・★一件）：⑤の後、知近の手の足軽が西の路地 (-15,-55) で持ち場 (-18,-52) の三歩半手前に二十秒立った
        //   （持ち場が家の軒に掛かり、そこへ寄れない）。斬り合っていない兵が持ち場の六歩内で六秒動けなければ、今の所を持ち場とする
        for (const u of al) {
          const mt = u.moveTo, still = !u.atk && !u.target && mt && Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 6 && Math.hypot(u.vel?.x || 0, u.vel?.z || 0) < 0.15;
          u._asaStill = still ? (u._asaStill || 0) + 1 : 0;
          if (u._asaStill >= 6) { u._asaStill = 0; u.moveTo = { x: u.pos.x, z: u.pos.z }; u.aiT = Math.max(u.aiT || 0, 8); }
        }
        if (al.length < 3 || close < Math.max(2, al.length * 0.5) || al.some((u) => u.atk)) { g._asaSt = 0; continue; }
        if ((g._asaSt = (g._asaSt || 0) + 1) < 4) continue;
        g._asaSt = 0;
        let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
        al.forEach((u, i) => {
          const r = 1.4 * Math.sqrt(i + 0.5), a = i * 2.4, p = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r };
          if (rt.world?.walkable?.(p.x, p.z) === false) return;
          const dd = Math.hypot(p.x - u.pos.x, p.z - u.pos.z), k = dd > 2.5 ? 2.5 / dd : 1;
          u.pos.x += (p.x - u.pos.x) * k; u.pos.z += (p.z - u.pos.z) * k; u.moveTo = p; u.aiT = 3;
        });
      }
    }
    // 11/19 03:47 クラウド（act bot 466秒・321s）：味方の新手の生き残り一人が東の口 (58,-62) で、行き先を前に敵の八歩内で attack のまま二十秒立った
    //   （狙いが外れたまま、塞がれた行き先へ歩けない）。攻めの組は、狙いの無い兵が四秒動かず八歩内に敵が居れば、その敵を狙わせる
    if ((F.newStT = (F.newStT || 0) - dt) <= 0) {
      F.newStT = 1;
      for (const g of rt.army.groups) {
        // 03:52 act bot 406s：遠くの備（陣立ての表の備が本物になった物）の生き残り一人も (-6,-105) で同じく立った → 筋書きで立たせない attack の組は皆（名のある将は外す）
        // 11/19 04:55 クラウド（POSLOG）：味方の新手・遠くの備は陣立ての型から fixed を受け継ぐので、fixed で外すと止まり解きが一度も掛からなかった
        //   （遠くの備が北 (-7,-108) で行き先無しに二十秒・味方の新手十二人が (26,-45) で狙い無しに立つ）→ 外すのは筋書きの隊（F が持つ組）の fixed だけ
        // 11/19 06:10 クラウド（act bot 491秒）：③の後の亀田高綱の殿（残り一〜二人）が (15,−24)・(5,−15) で着いて待つまま、敵を六十歩内に attack で二十秒。殿も③からは止まり解きに入れる
        // 村の乱戦では上田・知近の手も狙いを失って立ち続けるため、殿と同じ止まり解きに入れる。
        if (g.order !== 'attack' || g.stay || g.noAI || g.fixed && Object.values(F).includes(g) && !((g === F.kame || g === F.ueda || g === F.tomo) && F.step >= 3) || g.isPlayerSquad || g === F.hata || g === F.awaG) continue;
        // 04:00 act bot 301s：味方の新手十二人が村の南 (14,1) で、狙いも行き先も無く敵を六十歩内に二十秒立った（寄せの広さの外）。
        //   組の皆が狙い無しで八秒同じ所に居て六十歩内に敵が居れば、その敵の所を構え所にして寄せの広さを二十五歩に・一人ずつ近い敵を狙わせる
        const gc = g.center?.(), gq = g._k12g;
        if (gc && g.units.every((u) => !u.alive || !u.target?.alive)) {
          if (!gq || dist(gc, gq) > 1) g._k12g = { x: gc.x, z: gc.z, n: 0 };
          else if (++gq.n >= 8) {
            g._k12g = null;
            const e = rt.army.nearestEnemy({ pos: gc, team: g.team }, 60, (o) => o.alive && !o.gone && !o.fleeing && !o.noTarget);
            if (e) {
              if (g.anchor) { g.anchor.x = e.pos.x; g.anchor.z = e.pos.z; }
              g.seekRange = Math.max(g.seekRange || 0, 25);
              // 05:10 クラウド（act bot 572秒）：遠くの備の生き残り一人が北 (-7,-110) で狙いを渡しても四十秒立った（狙いが寄せの広さの外で外され、持ち場の輪へ戻る）
              //   → 敵が二十歩より遠ければ、その敵の所へ move で歩かせ、着いたら攻めに戻す
              if (dist(gc, e.pos) > 20) { g.order = 'move'; g.dest = { x: e.pos.x, z: e.pos.z }; g.onArrive = (q) => { q.order = 'attack'; q.onArrive = null; q.seekRange = Math.max(q.seekRange || 0, 25); }; }
              // 04:11 act bot：遠くの備の生き残り一〜二人は構え所を移しても狙いを持たずに立った → 一人ずつ一番近い敵を狙わせる
              for (const u of g.units) if (u.alive && !u.gone && !u.name && !u.isPlayer) { const t = rt.army.nearestEnemy(u, 60, (o) => o.alive && !o.gone && !o.fleeing && !o.noTarget) || e; u.target = t; u.moveTo = { x: t.pos.x, z: t.pos.z }; if (u.farSim || u.qualityAbstract) u._farWant = { x: t.pos.x, z: t.pos.z }; u.aiT = 2; }   // 04:18：遠くの軽い兵は _farWant へ歩くので、そちらも敵へ
            }
          }
        } else g._k12g = null;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.isPlayer || u.name || u.fleeing || u.downed || u.atk || u.swing || u.target?.alive) { u._k12n = null; continue; }
          const s = u._k12n;
          if (!s || dist(u.pos, s) > 0.3) { u._k12n = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
          if (++s.n < 4) continue;
          const e = rt.army.nearestEnemy(u, 8, (o) => o.alive && !o.gone && !o.fleeing && !o.noTarget);
          if (e) { u.target = e; u.moveTo = { x: e.pos.x, z: e.pos.z }; u.aiT = 2; u._k12n = null; continue; }
          // 11/19 06:25 クラウド（act bot 487秒）：一人残った新手 (56,−180)・遠くの備 (−6,−105) が『敵の前で歩けず』二十秒（家の壁で敵へ歩けない）。
          //   八秒動けず二十五歩内に敵が居れば、その敵の方へ一歩半（真っ直ぐが塞がれれば左右へ四十五・九十度）送る
          // 11/19 06:50 クラウド（act bot 494秒）：遠くの備の一人が村の南 (−30,17) で『敵が遠く歩けず』二十秒（六十歩内の敵が二十五歩より遠い）→ 送る輪を六十歩まで
          if (s.n < 8) continue;
          const f = rt.army.nearestEnemy(u, 60, (o) => o.alive && !o.gone && !o.fleeing && !o.noTarget);
          if (f) {
            const d = dist(u.pos, f.pos), ux = (f.pos.x - u.pos.x) / d, uz = (f.pos.z - u.pos.z) / d;
            for (const a of [0, 0.785, -0.785, 1.571, -1.571]) {
              const c = Math.cos(a), sn = Math.sin(a), nx = u.pos.x + (ux * c - uz * sn) * 1.5, nz = u.pos.z + (ux * sn + uz * c) * 1.5;
              if (rt.world?.walkable?.(nx, nz) === false) continue;
              u.pos.x = nx; u.pos.z = nz; u.target = f; u.moveTo = { x: f.pos.x, z: f.pos.z }; if (u.farSim || u.qualityAbstract) u._farWant = { x: f.pos.x, z: f.pos.z }; u.aiT = 2; break;
            }
          }
          u._k12n = null;
        }
      }
    }
    // 11/18 クラウド（act bot『17人を無傷で討った』＝歯ごたえが無い）：③④の村の乱戦で、本人から二十歩内の敵の組を一つだけ本人へ向ける
    //   （河田・根白坂の huntPlayer と同じ形）。敵の数と強さは変えない。命が六割半を切ったら・組が崩れたら放す。鉄砲組と団右衛門の侍衆は向けない
    if ((F._huntT = (F._huntT || 0) - dt) <= 0) {
      F._huntT = 0.5;
      // 11/18 07:50 クラウド：act bot 5本中、足軽の傷は全て0・一本は『無傷で22人』。①の畷の先手と⑤の村でも一組を向け、輪を二十→二十六歩に
      //   （③④は四十〜九十秒で終わる回が多く、向く組が来る前に段が過ぎていた）。侍の居る組を先に選ぶ（足軽の槍は構えで止まる）
      // 11/18 17:08 クラウド（act bot 3本の傷が足軽20・0・8だけ）：②の退きでも追手の一組を本人へ向け（撃ちながら退く間に背を突かれる）、放す命を六割半→五割に
      // 12/13 01時 UTC クラウド 樫井の持ち主（act bot --mobile 0111：483秒に任務を果たし、逆寄せの一波目（二十四人）に二十八秒で命が二割を切って 517秒『退』で締め＝K804 の十二分に届かず）：
      //   逆寄せの間もこの「本人へ向ける組」が波の組を拾い、本人への刃を並（1）に戻していた。逆寄せの間は向けない（波は自分で本人へ寄せる）・波の本人への刃は四割（有岡・長篠と同じ口・?k1213k12wp=0 で前）
      const kw = !K12_WP_OFF && !!(rt._k780j?.wave && !rt._k780j.done);
      const on = P?.alive && F.step >= 1 && F.step <= 5 && P.hp >= P.maxHp * 0.5 && !kw;
      const c = { x: 0, y: 0, z: 0 };
      const ok = (g) => {
        if (!on || g.routed || !g.count || g === F.hata || g === F.oka || g === F.awaG || g.order === 'retreat' || g.order === 'stay' || g.units.every((u) => !u.alive || u.type === 'gun')) return false;
        g.center(c);
        // 11/18 18:10 クラウド（位置の記録 1801）：③で本人が辻の東に着いた十秒で、上田の手・殿が塙・淡輪を八人討った（本人の討ち取り0）。
        //   ③の始め（s3Quiet）は塙・淡輪の隊を四十五歩内から先に本人へ向ける（街道を下る隊が本人へ槍を揃えて来る）
        // 12/25 05:30 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 0515：③で本人が辻の印に着いて四十二秒、二十五歩内に敵0のまま立ち、
        //   塙・淡輪の隊は四十五歩の外で上田の手・殿と斬り合い十二のうち七を味方が討った＝③の本人の討ち0）：本人が辻の十五歩内に居る和らげの間は、九十歩内の塙・淡輪を本人へ向ける（?k1225k12q=0 で前）
        const r = s3Quiet(rt) && (g === F.hana || g === F.awa) ? (K12_Q_OFF || dist(P.pos, VILLAGE) > 15 ? 45 : 90) : 26;
        return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < r;
      };
      const sam = (g) => g.units.some((u) => u.alive && u.type === 'samurai');
      // 11/18 08:00 クラウド：一組だけでは⑤で七十四人を無傷（足軽・侍の打ちは構えで止まる）。囲みで傷が通るよう、⑤は二組まで向ける
      const max = F.step === 5 ? 2 : 1;
      F._hunters = (F._hunters || (F._hunter ? [F._hunter] : [])).filter((g) => {
        const yieldHana = s3Quiet(rt) && g !== F.hana && g !== F.awa && [F.hana, F.awa].some((h) => h && !h.focus && ok(h));
        if (g.focus === P && ok(g) && !yieldHana && !kw) return true;
        if (g.focus === P) { g.focus = null; delete g.dmgMultPlayer; delete g.dmgMultPlayerMelee; if (g._k12pm != null) g.dmgMultPlayer = g._k12pm; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
        return false;
      });
      while (on && F._hunters.length < max) {
        let pick = null;
        if (s3Quiet(rt)) for (const g of [F.hana, F.awa]) if (g && g.team !== P.team && !g.focus && ok(g)) { pick = g; break; }
        if (!pick) for (const g of rt.army.groups) if (g.team !== P.team && !g.focus && !g.isPlayerSquad && ok(g)) { if (sam(g)) { pick = g; break; } pick = pick || g; }
        if (!pick) break;
        // 11/18 クラウド：向いた組の打ちが敵の既定（dmgMult 0.5）のままで、act bot の足軽の傷は0のまま。本人へ向く間だけ本人への打ちを並に戻す
        // 11/29 10:20 UTC クラウド 樫井の持ち主（K582・act bot --mobile 0957・1003 の六本に二本、⑤で鉄砲 110〜219 を受けて倒れた）：この並への戻しが鉄砲の弾にも効き、
        //   向いた組の鉄砲が一発14→28（倍）になっていた → 刃だけに効かせる（dmgMultPlayerMelee・今福・太田と同じ）。弾は敵の既定のまま
        pick.focus = P; pick.dmgMultPlayer = pick._k12pm != null ? pick._k12pm / (pick.dmgMult ?? 1) : 1; pick.dmgMultPlayerMelee = true; F._hunters.push(pick);   // 12/12 18:40 岡部の隊（_k12pm）は向いた間も六割（act bot 1835：向いた岡部の侍・足軽の一太刀20〜24で④276秒に倒れた）。12/24 Kaito：push がこの注の中に入って消えていた（向いた組が手放されず・上限の一〜二組も効かず）を戻した
      }
      F._hunter = F._hunters[0] || null;
    }
    // 11/19 クラウド kaito2（act bot 3回：③④⑤の本人の討ち取り1〜9・三回目は合わせて6）：本人へ向いた組（_hunters）も、本人へ届く前に
    //   上田の手・殿に先に討たれていた。③〜⑤の間、向いた組の兵のうち本人の十四歩より外の者だけ味方の刃と玉を弾く（真田丸・八尾若江と同じ形）。本人の一撃は通る
    if ((F._kShT = (F._kShT || 0) - dt) <= 0) {
      F._kShT = 0.5;
      const hs = new Set(F.step >= 3 && F.step <= 5 && P?.alive && !F.ending ? (F._hunters || []) : []);
      for (const u of rt.army.units) {
        const on = u.alive && !u.gone && !u.fleeing && hs.has(u.group) && !u.group.routed && u.group.focus === P;
        if (on && !u._kSh && u.invuln) continue;
        const want = on && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 14;
        if (want) { u._kSh = true; u.invuln = true; } else if (u._kSh) { u._kSh = false; u.invuln = false; }
      }
    }
    // 手勢は本人の脇に付いて一緒に走る（AP5）
    if ((F.mineT = (F.mineT || 0) - dt) <= 0) {
      F.mineT = 0.6;
      const g = F.mine, c = live(g) && g.center(); let fwM;
      if (c) {
        // 11/17 クラウド：手勢の鉄砲が (-26,-116) で行き先へ進めず、近い敵を前に move のまま二十秒止まった（act bot）。
        //   追う間に四秒動けず敵が二十五歩内なら、その場で撃ち合わせる（主人公が三十歩より離れたら又追う）。
        const moved = F.mineC ? dist(c, F.mineC) : 9;
        F.mineC = { x: c.x, z: c.z };
        F.mineStill = g.order === 'move' && moved < 0.6 ? (F.mineStill || 0) + 0.6 : 0;
        // 12/05 クラウド樫井の持ち主（歴史好き bot 25秒「手勢[move] 6人のうち5人が棒立ち」）：本人がゆっくり歩くと手勢は追う先の手前で立ち止まり、
        //   四秒・二十五歩を待つ間に敵が三十歩へ来ても move のまま立っていた → 一秒半動かず三十歩内に敵なら、その場で構えて打ち合う
        const stuck = F.mineStill >= 1.8 && dist(c, P.pos) < 30 && rt.army.nearestEnemy({ pos: c, team: P.team }, 30, (o) => o.alive && !o.fleeing);
        if (stuck) {
          g.keepMoveOrder = false; g.order = 'attack'; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = 20; F.mineStill = 0;
          for (const u of g.units) u.aiT = 0;
        } else if (F.mineStill >= 6 && g.dest) {
          // 11/19 05:25 クラウド（act bot 473秒）：手勢の最後の一人が畷 (9,-116) で本人を追う move のまま二十秒立った（二十五歩内に敵が無く、上の撃ち合いへも移れない）
          //   → 六秒動けなければ、追う先へ三歩まで送る（歩ける所だけ）
          for (const u of g.units) {
            if (!u.alive || u.gone || u.atk || u.swing) continue;
            for (let k = 0; k < 3; k++) {
              const dx = g.dest.x - u.pos.x, dz = g.dest.z - u.pos.z, d = Math.hypot(dx, dz);
              if (d < 2) break;
              const nx = u.pos.x + dx / d, nz = u.pos.z + dz / d;
              if (rt.world?.walkable?.(nx, nz) === false) break;
              u.pos.x = nx; u.pos.z = nz;
            }
          }
          F.mineStill = 0;
        } else if (g.order === 'attack' && F.mineStill === 0 && dist(c, P.pos) < 30 && dist(c, P.pos) > 8 && rt.army.nearestEnemy({ pos: c, team: P.team }, 25, (o) => o.alive && !o.fleeing)) {
          // 撃ち合いの最中は、本人が三十歩内にいる間は留まって撃つ
        } else if (dist(c, P.pos) > 8 || (fwM = K12_MF_OFF || F.step !== 1 || rt.army.nearestEnemy(P, 45, (o) => o.alive && !o.fleeing) ? null : k12Ahead(P.pos))) {
          // 遠くの敵への狙いを解き、走る主人公へ手勢も駆けて追い付く。
          g.focus = null; g.onArrive = null; g.keepMoveOrder = true;
          const fw = fwM !== undefined ? fwM : K12_MF_OFF || F.step !== 1 || rt.army.nearestEnemy(P, 45, (o) => o.alive && !o.fleeing) ? null : k12Ahead(P.pos);   // 12/26 ①の歩みの間は本人の前を歩く（?k1226k12mf=0 で前）
          g.order = 'move'; g.dest = fw ? { x: P.pos.x + fw.x * 7 + fw.z * 2, z: P.pos.z + fw.z * 7 - fw.x * 2 } : { x: P.pos.x + 2, z: P.pos.z + 3 }; g.speed = 5;
        } else {
          // 追い付いた場所で戦う。出発点や途中の古い拠点へ戻らせない。
          g.anchor.x = P.pos.x + 2; g.anchor.z = P.pos.z + 3;
          g.keepMoveOrder = false; g.order = 'attack'; g.seekRange = 14;
        }
      }
    }
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 12/19 14:00 UTC クラウド 樫井の持ち主（act bot --mobile 1336 の一本：⑤の後の続きの段 411〜417秒、村の北東 (56,−174) で陣立ての厚みの
    //   「豊臣の先手 2東 一・二」の鉄砲に一発28〜36 を三つ続けて受け、命百が六秒で零）：①の先手と同じく、④からは陣立ての厚みの先手の弾も本人へ一発を
    //   三割五分の半分まで（gunCapPlayer・共通の口）。刃と味方への弾は同じ・?k1219k12g2=0 で前
    if (F.step >= 4 && !(F._k12g2 > rt.t) && !/[?&]k1219k12g2=0\b/.test(globalThis.location?.search || '')) {
      F._k12g2 = rt.t + 2;   // 後から立つ組も拾う（二秒ごと）
      for (const g of rt.army.groups) if (g.team === 1 && /^豊臣の先手/.test(g.name || '') && g.gunCapPlayer == null) g.gunCapPlayer = 0.5;
    }
    // 12/26 05:10 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 0500：塙の討死の後の続きの段「村の北の口に残った兵を払え」595〜615秒、北口の残党七人に
    //   囲まれ一太刀二十（床）で命 100→38 を八秒、立ち止まったまま十四m の北口の鉄砲 19・13・13 で倒れた＝五本に一本・任務失敗）：続きの段の組（F.dp.cur）は
    //   命が四割を割れば弾の止めを三割五分の三分の一に、刃の床の下限を四分の一に（①②と同じ手当て。数・味方への刃と弾は同じ・?k1226k12dp=0 で前）
    if (!K12_DP_OFF && F.dp?.on && F.dp.cur) {
      const low = P?.alive && P.hp < P.maxHp * 0.4;
      for (const g of F.dp.cur.groups || []) { if (low) { g._k12dp = 1; g.gunCapPlayer = 0.33; } else if (g._k12dp) { g._k12dp = 0; delete g.gunCapPlayer; } }
    }
    // 12/20 01時 UTC クラウド 樫井の持ち主（act bot --mobile 0101 の一本：①の 64〜81秒、岡部の先手に囲まれ一〜一m半の鉄砲 14・20・14・19・20 と
    //   陣立ての「豊臣の先手 1東 二」の一発で命 93→13→0。kaito T111「85秒で討たれる」と同じ所）：①でも陣立ての先手の弾を半分の止めに（④からと同じ）、
    //   ①の間は命が四割を割れば、①の先手の弾の止めを四分の一に（河田の米野と同じ手当て。刃・敵の数・味方への弾は同じ・?k1220k12g3=0 で前）
    // 12/20 04:40 UTC 同じ持ち主（act bot --mobile 0424・0432 の二本：②の撃ちながら退く 118〜154秒、塙の追手・新手の鉄砲 21・28 ほかで命百が十秒余りで零）：
    //   ②の退きの間も同じ止め（塙の追手・新手も入れる。刃・敵の数・味方への弾は同じ・?k1220k12g4=0 で前）
    const g4 = F.step === 2 && !/[?&]k1220k12g4=0\b/.test(globalThis.location?.search || '');
    if ((F.step === 1 || g4) && !(F._k12g3 > rt.t) && !/[?&]k1220k12g3=0\b/.test(globalThis.location?.search || '')) {
      F._k12g3 = rt.t + 0.5;
      // 12/23 13:40 UTC クラウド 樫井の持ち主（main の act bot --mobile 1321・1326：①の 70〜94秒、二十五人に厚くなった塙の先手と「豊臣の先手 1東」に一〜二m で囲まれ、
      //   鉄砲足軽の打ちと足軽の刃で命 92→37 を六秒・二本に一本が九十秒余りで倒れた。11:35 の①96秒・12:35 の枝 k12-bk の見立てと同じ所）：①の間
      //   は塙・岡部の先手と陣立ての先手（1〜3 の東西）の本人への刃と弾を六割（dmgMultPlayer・弾にも効く）、命六割を割れば四割に。待ちの間だけにした一本（1331）は
      //   百秒で待ちが明けた途端に「豊臣の先手 2西・3西」に囲まれ 84→33 を六秒で倒れたので①の間ずっと。②の撃ちながら退く間も同じ（1336：①を抜けた 113秒に「豊臣の先手 1西 二」の二十二m の弾 14・7・4 で倒れた）。数・味方への刃・弾は同じ・?k1223k12gw=0 で前
      const gw = (F.step === 1 || g4) && !/[?&]k1223k12gw=0\b/.test(globalThis.location?.search || '');
      const cap = P?.alive && P.hp < P.maxHp * 0.4 ? 0.25 : 0.5;
      // 12/25 06:07 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 0559：①の 63〜73秒に塙・岡部の先手三十人に囲まれ命 100→27、待ちの明けた百秒に「豊臣の先手 1東・1西」が加わり二十五歩内に敵五十余り、
      //   息が尽き避けきれず 71→0 を十秒で倒れた＝二本に一本）：①②の間、命が四割を割れば本人への刃と弾を四割→四分の一に（数・味方への刃・弾は同じ・?k1225k12g5=0 で前）
      const pm = P?.alive && P.hp < P.maxHp * 0.4 && !/[?&]k1225k12g5=0\b/.test(globalThis.location?.search || '') ? 0.25 : P?.alive && P.hp < P.maxHp * 0.6 ? 0.4 : 0.6;
      for (const g of rt.army.groups) if (g.team === 1 && (g === F.hana1 || g === F.oka1 || /^豊臣の先手/.test(g.name || '') || (g4 && (g === F.chase || g === F.chase2 || /^塙の(追手|新手)/.test(g.name || ''))))) {
        g.gunCapPlayer = cap;
        if (gw) { g._k12gw = 1; g.dmgMultPlayer = (g.dmgMult ?? 1) * pm; } else if (g._k12gw) { g._k12gw = 0; delete g.dmgMultPlayer; }
      }
    }
    // 11/19 02:10 クラウド（act bot・位置の記録 pos2）：貝塚の側で動かなかった大野治房・治胤の後続（陣立ての表の hold の備が本物になった物）が、
    //   ②の始め（百三秒）に共通の寄せで stay を外され attack（探す広さ六十八歩）に替わり、畷の北で退く本人を追った（②で本人の二十五歩内に敵五十余り・本人は避け続けて村へ戻れず②が百二十秒）。
    //   史実は治房の本隊は樫井へ来ない（K-k12 06:05 の幟だけの備と同じ）。この備は持ち場（貝塚の側）に留め、近づいた者だけ払う
    for (const g of rt.army.groups) {
      if (g.team !== 1 || !g._fjN || !g.count || g.routed) continue;
      g._k12Home ??= g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null;
      if (!g._k12Home || (g.stay && g.order === 'hold')) continue;
      g.stay = true; g.order = 'hold'; g.focus = null; g.dest = null; g.seekRange = 16; g.aggro = 12;
      g.anchor = { x: g._k12Home.x, z: g._k12Home.z };
    }
    // 11/19 02:20 クラウド（act bot 228秒 倒れ）：焼いた安松の家の脇（熱の届く四歩内）に敵味方が立ったまま斬り合い、本人がそこへ引き込まれて火の熱で命を削られた。
    //   共通の火（castle_fall.js）は筋書きの炎（addBlaze）の兵を押し出さないので、燃えた家の六歩半内の兵（本人と馬上の将は除く）は外へ半歩ずつよける
    if (F.yasuLit) for (const o of rt.army.units) {
      if (!o.alive || o.isStruct || o.isPlayer || o.rider || o === P) continue;
      for (const h of F.yasuHouses) {
        const dx = o.pos.x - h.x, dz = o.pos.z - h.z, d = Math.hypot(dx, dz);
        if (d < 6.5 && d > 0.01) { o.pos.x += dx / d * 0.5; o.pos.z += dz / d * 0.5; break; }
      }
    }
    // 12/25 11:55 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 1124-2：④の 286〜306秒、本人は (28,−86) で速さ0・二・二m 内に味方と敵が八人詰まって振れず、
    //   上田の備えが四割の包みのまま岡部を十九人討ち、本人の討ち0）：④で本人が三人討つまで、本人の二・四m 内に味方の名無しの兵が三人以上なら（POSLOG 1158 で味方三人・速さ0）、
    //   その味方を本人から外へ一歩半ずつ開く（押し合いの解き。数・刃は同じ・?k1225k12sp=0 で前）
    if (F.step === 4 && P?.alive && !F.okaBack && (F.s4Kills || 0) < 3 && !/[?&]k1225k12sp=0\b/.test(globalThis.location?.search || '')) {
      const near = [];
      for (const o of rt.army.units) {
        if (!o.alive || o.gone || o.isStruct || o.isPlayer || o === P || o.team !== P.team || o.name || o.rider) continue;
        if (Math.abs(o.pos.x - P.pos.x) < 2.4 && Math.abs(o.pos.z - P.pos.z) < 2.4 && dist(o.pos, P.pos) < 2.4) near.push(o);
      }
      if (near.length >= 3) {
        const om = F.okaMeet || EAST, fx = om.x - P.pos.x, fz = om.z - P.pos.z, fl = Math.hypot(fx, fz) || 1;
        for (const o of near) {
          let dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z; const d = Math.hypot(dx, dz) || 0.01; dx /= d; dz /= d;
          // 岡部の側（前）に立つ味方は横へ、それ以外は外へ
          const fr = (dx * fx + dz * fz) / fl;
          if (fr > 0.3) { const sx = -fz / fl, sz = fx / fl, s = (dx * sx + dz * sz) >= 0 ? 1 : -1; dx = sx * s; dz = sz * s; }
          const nx = o.pos.x + dx * 0.38, nz = o.pos.z + dz * 0.38;
          if (rt.world?.walkable?.(nx, nz) === false) continue;
          o.pos.x = nx; o.pos.z = nz;
        }
        F._k12spN = (F._k12spN || 0) + 1;
      }
    }
    // 12/25 12:05 UTC 同（act bot --mobile POSLOG 1158：④で味方の備えが寄らず、本人一人で岡部の三十四人に当たり命 100→23→2 を十二秒、そのまま四十秒で倒れた）：
    //   ①②と同じく、④で命が四割を割れば岡部の隊の本人への刃と弾を半分に（数・味方への刃は同じ・?k1225k12h4=0 で前）
    if (F.step === 4 && P?.alive && !K12_OKA_OFF && !/[?&]k1225k12h4=0\b/.test(globalThis.location?.search || '')) {
      const low = P.hp < P.maxHp * 0.4 ? 0.5 : 1;
      for (const g of [F.oka, F.okaKiba]) if (g && g._k12pm != null) { const b = g.dmgMultPlayerMelee ? g._k12pm / (g.dmgMult ?? 1) : g._k12pm; g.dmgMultPlayer = b * low; }
    }
    const el = rt.t - F.stepT;
    // 村の戦は敵が着く前の移動時間で刻限を使い切らない。
    const left = STEP_T[F.step] - (F.step === 3 ? s3El(rt) : el);
    // 殿が村の辻の後ろへ下がり切ったら（遅くとも三十五秒で）持ち場に戻して村で戦わせる
    if (F.kameRun && (F.step !== 3 || !live(F.kame) || dist(F.kame.center(), F.kameRun) < 8 || el > 35)) {
      const g = F.kame, a = F.kameRun; F.kameRun = null;
      if (live(g) && F.step <= 3 && !F.ending) { g.keepMoveOrder = false; g.retreatOnly = false; g.order = 'hold'; g.anchor = { x: a.x, z: a.z }; g.dest = null; g.seekRange = 18; g.aggro = 16; }
    }
    // 村と東の口への寄せは、全員の到着を待たない。家に残った一兵で迎撃が始まらない事を防ぐ。
    const incoming = F.step === 3 ? [F.hana, F.awa, ...(F.rest3 || [])] : F.step === 4 && !F.okaBack ? [F.oka] : null;
    if (incoming) for (const g of incoming) {
      if (!g || !(g.keepMoveOrder || g.order === 'move') || !live(g)) continue;
      const at = F.step === 3 ? VILLAGE : EAST;
      // 先頭の一人だけで寄せを解くと、後列が家の裏に残ったまま近くの敵へ向き直る。
      // 隊の中心が口へ入るまで行軍を続け、最後の一人の到着は待たない。
      // 11/18 クラウド（act bot 479秒）：岡部の隊の侍が東の口 (41,-43) で、八歩先の敵を前に move のまま二十秒立った。
      //   寄せて二十秒過ぎ、口の十二歩内に着いた兵が居れば、隊の中心を待たずに斬り合いへ移す。
      if (dist(g.center(), at) < 18 || (el > 20 && g.units.some((u) => u.alive && !u.gone && dist(u.pos, at) < 12))) {
        g.keepMoveOrder = false; g.marching = false; g.noEngage = false; g.onArrive = null;
        g.order = 'attack'; g.anchor.x = at.x; g.anchor.z = at.z;
        g.seekRange = 24; g.aggro = 16;
        // 11/18 15:15 クラウド：③は本人が四人討つまで（遅くとも八十秒）崩れない（四十五秒で塙の隊が崩れ、本人の討ち取り0のまま③が済んだ）
        if (el > 40 && (F.step !== 3 || (F.s3Kills || 0) >= 4 || s3El(rt) >= 80)) g.noRout = false;
      }
    }
    // 退いた敵は遠く離れたら去らせる（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - 0.25) <= 0) {
      F.gcT = 1;
      for (const g of F.foes) for (const u of g.units) if (u.alive && !u.gone && (u.fleeing || g.order === 'retreat') && (u.pos.z < -170 * WD || u.pos.x > 140 * WD) && dist(u.pos, P.pos) > 70) k12Drop(rt, u);
      // 11/17 クラウド（act bot 286秒）：本人から遠い東の田 (57,-117) で、敵の新手の足軽が七歩先の味方を前に attack のまま二十秒立ち尽くした。
      //   本人から四十五歩より遠く、十二秒動かない名無しの敵は戦場から下げる（見えない所の止まりで本物の兵の枠を埋めない）
      for (const u of rt.army.units) {
        // 11/18 クラウド（act bot 444秒）：敵の新手の鉄砲が本人の二歩先で、狙いを持たず六秒立った（本人は十三分で討ち取り0）。
        //   本人の三歩半内で狙いの無い名無しの敵は本人へ向かせる（控えの備＝aggro 0 は外す）
        // 12/12 クラウド 樫井の持ち主（act bot --mobile 1131 の★「崩れた部隊が、また戦っている」岡部の先手・flee）：崩れてまだ背を向ける前の兵にも本人を狙わせていた → 崩れた組は外す（army_desperate.js と同じ）
        if (u.alive && !u.gone && u.team !== P.team && !u.name && !u.fleeing && !u.group?.routed && !u.target && !u.atk && !u.noTarget && P.alive && !P.noTarget &&
            u.group?.aggro !== 0 && dist(u.pos, P.pos) < 3.5) { u.target = P; u.aiT = 0; }
        if (!u.alive || u.gone || u.team === P.team || u.name || u.isPlayer || u.fleeing || u.group?.order !== 'attack' || u.group?.stay || F.foes.includes(u.group)) { u._k12s = null; continue; }   // 筋書きの隊・控えて待つ備は外す（新手だけ）
        const s = u._k12s;
        if (!s) { u._k12s = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (dist(u.pos, s) > 0.6) { s.x = u.pos.x; s.z = u.pos.z; s.t = rt.t; continue; }
        if (rt.t - s.t > 12 && dist(u.pos, P.pos) > 45) k12Drop(rt, u);
      }
    }
    // 戦場から下がった将も決着済みとして扱い、姿の無い相手を待ち続けない。
    if (F.hanaU && (!F.hanaU.alive || F.hanaU.gone) && !F.hanaDown) this.hanawaFalls(rt);
    if (F.hanaDown) {
      const awa = F.awaU;
      // 北の口から辻までは三十歩余り。斬り込む前に倒さず、接敵後は実際の槍・弾で討たれる。
      if (awa?.alive) {
        // 11/17 クラウド kaito2（K365）：淡輪の手が北の口で新手の群れに阻まれて辻へ着けず、⑤が四分以上止まった。四十秒で辻の外でも迎え撃てるように
        // 12/05 09時 クラウド 樫井の持ち主（K582 一戦4〜7分）：描かずの位置の記録で、本人が北の口で淡輪の二〜三歩先に二十秒張り付いても、淡輪は守られたまま（村の辻の二十歩の外）で本人の槍が通らなかった。
        //   本人が八歩内で向き合えば、団右衛門の討死の六秒後から迎え撃てるように（史実でも淡輪は敵中へ斬り込んで討たれた）
        const awaFace = rt.player?.u && dist(awa.pos, rt.player.u.pos) < 8 && rt.t - F.hanaDownT > 6;
        if (!K12_AP_OFF && !F.awaPin && rt.player?.u && dist(rt.player.u.pos, VILLAGE) < 12 && dist(awa.pos, rt.player.u.pos) > 20) {
          F.awaPin = true;
          if (live(F.awaG) && F.awaG.order === 'move') F.awaG.speed = 6.8;
          rt.say('浅野の侍', '淡輪の手が北から斬り込んで来るぞ！　迎え撃て', 2.4);
        }
        if (awa.noTarget && (dist(awa.pos, VILLAGE) < 20 || rt.t - F.hanaDownT > 20 || awaFace)) {
          // 接敵前の保護は残し、村へ入った将を浅野勢も迎え撃てるようにする。
          // 無敵のままでは索敵から外れ、六歩以内の接触待ちが長引く。
          awa.noTarget = false; awa.allyOk = true;
          if (live(F.awaG)) { F.awaG.stay = false; F.awaG.order = 'attack'; F.awaG.anchor = { x: VILLAGE.x, z: VILLAGE.z - 6 }; F.awaG.keepMoveOrder = false; F.awaG.marching = false; F.awaG.seekRange = 40; F.awaG.aggro = 16; }
        }
        // 村へ入って迎撃を受けた後は、追い合いで辻から離れても保護を戻さない。
        if (F.awaContactT == null && !awa.noTarget &&
            // 倒れた者や戦列を離れた負傷者のそばを通っただけでは、槍を合わせた事にしない。
            rt.army.nearestEnemy(awa, 6, (u) => u.alive && !u.gone && !u.fleeing && !u.noTarget &&
              !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.isStruct && !u.civ)) {
          F.awaContactT = rt.t;
          awa.mustLive = false; awa.invuln = false; delete awa.onWound;
          awa.maxHp = Math.min(awa.maxHp, 180); awa.hp = Math.min(awa.hp, awa.maxHp);
        }
      }
      // 接触できずに足止めされた場合も、実際の攻撃で決着できるよう保護を解く。
      if (awa?.alive && !F.awaReleased && rt.t - F.hanaDownT > 28) {
        F.awaReleased = true; awa.noTarget = false; awa.invuln = false; awa.mustLive = false; delete awa.onWound;
        awa.maxHp = Math.min(awa.maxHp, 180); awa.hp = Math.min(awa.hp, awa.maxHp);
        if (live(F.awaG)) { F.awaG.stay = false; F.awaG.order = 'attack'; F.awaG.keepMoveOrder = false; F.awaG.marching = false; F.awaG.seekRange = 60; F.awaG.aggro = 20; }
        for (const g of [F.ueda, F.tomo, F.kame]) if (live(g)) { g.order = 'attack'; g.anchor = { x: awa.pos.x, z: awa.pos.z }; g.seekRange = 60; }
      }
      // 11/29 クラウド（K582）：保護を解いた後も淡輪が逃げ回って討たれなければ⑤が終わらない。六十秒を過ぎたら史実どおり浅野の永田治兵衛が首を取る（終わらない戦にしない・act bot で⑤が二百二十七秒延びた）
      if (awa?.alive && rt.t - F.hanaDownT > 28 && (F.awaHelpT = (F.awaHelpT || 0) - dt) <= 0) {
        F.awaHelpT = 3;
        // 実際の一撃で決着するよう、近くの浅野勢を淡輪へ向ける。
        for (const g of [F.ueda, F.tomo, F.kame]) if (live(g)) {
          g.stay = false; g.noEngage = false; g.keepMoveOrder = false; g.marching = false;
          g.order = 'attack'; g.anchor = { x: awa.pos.x, z: awa.pos.z }; g.seekRange = 80; g.focus = awa;
          for (const u of g.units) if (u.alive && !u.fleeing && !u.dying && u.target !== awa) { u.target = awa; u.aiT = 0; }
        }
      }
      // 一度目に撃ち手がいない、または弾が外れた時も、実際の一撃を六秒ごとに頼み直す。
      // 12/05 クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 648秒のうち団右衛門の討死から淡輪の最期まで四十五秒・その後の締め三十秒。首を取る刻を六十→四十秒に（?k12awa=60 で前）
      // 12/05 12:30 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 401秒の回で団右衛門の討死（316秒）から続きの段（345秒）まで二十九秒、ほか二本も七十〜九十秒の⑤の後に同じ空き。首を取る刻を四十→二十八秒に（近ければ十三秒）
      // 12/05 08:50 UTC クラウド 樫井の持ち主（K582）：699秒の回で団右衛門の討死から続きの段まで七十六秒（淡輪の最期待ち）。本人が淡輪の三十歩内に居れば首を取る刻を四十→二十五秒に
      const awaNear = F._awaDoomS === 28 && awa?.alive && rt.player?.u && dist(awa.pos, rt.player.u.pos) < 30;
      // 12/05 13:55 UTC：団右衛門の討死が三百六十五秒より後なら、首を取る刻は十秒・その八秒後に勝ち（七分に収める）
      const awaEndLate = !K12_END_OLD && F._awaDoomS === 28 && F.hanaDownT > 365;
      if (awa?.alive && rt.t - F.hanaDownT > ((awaEndLate ? 10 + (awaNear ? 15 : 0) : (F._awaDoomS ??= (typeof location !== 'undefined' && /[?&]k12awa=60/.test(location.search) ? 60 : 28))) - (awaNear ? 15 : 0)) && rt.t >= (F.awaDoomNext || 0)) {
        F.awaDoomNext = rt.t + 6; awa.invuln = false; awa.mustLive = false; rt.army.kill(awa);
        // 12/05 クラウド 樫井の持ち主（K582）：kill は K708 で本物の一撃待ちになり、淡輪が手の者と田を駆け回ると浅野勢が追い付けず、団右衛門の討死から勝ちまで二百秒余り空いた（act bot --mobile 808秒）。
        //   首を取ると決めた後は、淡輪の手をその場に踏み止まらせ（手負いの最期の踏ん張り）、浅野勢の槍と弾が届くようにする
        if (!F.awaStand && live(F.awaG)) {
          F.awaStand = true;
          const g = F.awaG;
          g.stay = false; g.keepMoveOrder = false; g.marching = false; g.focus = null;
          g.order = 'hold'; g.anchor = { x: awa.pos.x, z: awa.pos.z }; g.dest = { ...g.anchor }; g.seekRange = 3; g.aggro = 3; g.speed = 1.2;
        }
        // 12/05 06時 クラウド 樫井の持ち主（K582）：せっかち bot --mobile で団右衛門の討死（253秒）から淡輪の最期（343秒）まで九十秒、続きの段まで百九秒「何もする事が無い」。
        //   踏み止まりの下知の十二秒後には淡輪の手が本人へ向く組・寄せの共通の仕組みで attack へ戻され、手負いの淡輪（命21→5）が三十九歩先まで駆けて浅野勢の槍が届かなかった。
        //   首を取ると決めた後は、六秒ごとに踏み止まりをかけ直し、命を一突きで落ちる所まで下げる（?k12awa=60 で前）
        if (F._awaDoomS === 28) {
          awa.hp = Math.min(awa.hp, 1); awa.focus = null;   // 0603：命12でも一撃が二〜三しか通らず命4〜6で五十秒立った＝次の本物の当たりで倒れる所まで
          if (live(F.awaG)) { const g = F.awaG; g.focus = null; g.order = 'hold'; g.keepMoveOrder = false; g.marching = false; g.anchor = { x: awa.pos.x, z: awa.pos.z }; g.dest = { ...g.anchor }; g.seekRange = 3; g.aggro = 3; g.speed = 1.2; }
          //   せっかち bot（0559）：踏み止まった淡輪の三十歩内に浅野勢が来ず、命4のまま五十秒立った。史実の淡輪は敵中へ斬り込んで討たれた＝一番近い浅野の兵（本人は外す）へ淡輪から斬り込む
          const P = rt.player?.u;
          // 12/05 10:20 UTC クラウド 樫井の持ち主（K582）：act bot --mobile 587秒の回で、命1の淡輪が本人の九〜二十三歩先で浅野の兵を追って駆け回り、首を取る刻から五十秒近く討たれなかった。
          //   本人が十四歩内に居れば、淡輪は本人へ斬り込む（迎えて一突きで首を取れる）
          if (P?.alive && dist(awa.pos, P.pos) < 14) {
            if (live(F.awaG)) { const g = F.awaG; g.order = 'attack'; g.focus = P; g.anchor = { x: P.pos.x, z: P.pos.z }; g.dest = { ...g.anchor }; g.seekRange = 20; g.aggro = 20; g.speed = 4.2; }
            if (awa.target !== P) { awa.target = P; awa.aiT = Math.max(awa.aiT || 0, 1.6); }
          }
          const foe = !(P?.alive && dist(awa.pos, P.pos) < 14) && rt.army.nearestEnemy(awa, 90, (o) => o.alive && !o.gone && o !== P && !o.isPlayer && !o.fleeing && !o.dying && !o.isStruct && !o.civ && !o.noTarget);
          if (foe) {
            if (live(F.awaG)) { const g = F.awaG; g.order = 'attack'; g.focus = foe; g.anchor = { x: foe.pos.x, z: foe.pos.z }; g.dest = { ...g.anchor }; g.seekRange = 90; g.aggro = 20; g.speed = 4.2; }
            if (awa.target !== foe) { awa.target = foe; awa.aiT = 0; }
            if (foe.group && foe.group !== P?.group && foe.target !== awa) { foe.target = awa; foe.aiT = 0; }
          }
        }
      }
      // 12/05 12:35 UTC クラウド 樫井の持ち主（K582）：act bot --mobile 517秒の回で団右衛門の討死から続きの段まで百十七秒（命1の淡輪に本物の一撃が届かない）。首を取る刻の十八秒後には勝ちとし、淡輪は命1のまま残す（次の本物の当たりで倒れる）
      const awaLate = F._awaDoomS !== 60 && rt.t - F.hanaDownT > (awaEndLate ? (F.hanaDownT > 395 ? 6 : 18) : (F._awaDoomS || 28) + 18);   // 12/05 17:30 UTC クラウド：団右衛門の討死が三百九十五秒より後（act bot --mobile 422秒）なら六秒で勝ち・団右衛門が味方の手に掛かる刻も三百九十五→三百八十秒（七分に収める・?k12end=old で前）
      if ((!awa?.alive || awa.gone || awaLate) && rt.t - F.hanaDownT >= 2.6) this.win(rt);
      return;
    }
    // 11/18 クラウド k12：①の討ち取りが0〜2のまま（9本）。先手が畷に着く前に殿・池の堤の鉄砲が半ばを崩していた。
    //   本人が先手に三度当てるまで（遅くとも七十秒）殿と堤の鉄砲は込めたまま待ち、先手を本人の槍の間合いまで通す（近すぎる敵は撃つ）
    //   一本目（718秒）は①56秒・討ち取り2のまま＝殿の槍と手勢が先に半ばを討っていた。①の間は殿・手勢の打ちを和らげ（受けて支える役）、
    //   本人が先手を四人討つまで（遅くとも七十秒）続ける
    // 12/23 04:20 UTC クラウド 樫井の持ち主（act bot 0409＝①84秒・本人の討ち1）：七十秒で待ちが切れた途端に殿と堤の鉄砲が先手を崩し、残り四人を切って②へ進んだ。
    //   待ちを①の刻限の進みの百秒（left <= T1 - 100 と同じ）まで延ばす（?k1223k12h=0 で前の七十秒）
    { const hold = F.step === 1 && (F.s1Kills || 0) < 4 && rt.t - F.stepT < K12_HOLD1 || K12_NEAR && !F.step;
      for (const g of [F.kame, F.pondGuns]) if (g) g.fire = !hold;
      // 12/23 04:30 UTC クラウド 樫井の持ち主（act bot 0413 の三本＝①59〜65秒・本人の討ち0〜1）：殿の打ちを和らげても、先手は本人の外（上田・後備え・逃げ）で
      //   四人を切って②へ進んだ。①の待ちの間は、先手の兵も本人でない者からの傷を四割に（逆寄せの波と同じ包み。本人の刃・先手の数は同じ・?k1223k12h=0 で前）
      if (K12_HOLD1 > 70 && F.step === 1 && rt.army) {
        const A = rt.army;
        if (!A._k12np) { A._k12np = 1; const d0 = A.damage; A.damage = function (t, amount, src, opts) { if (t?._k12np && amount > 0 && !src?.isPlayer) amount *= t._k12np === 2 ? 0.12 : 0.4; return d0.call(this, t, amount, src, opts); }; }
        for (const g of [F.hana1, F.oka1]) for (const u of g?.units || []) u._k12np = hold ? 1 : 0;
      }
      // 12/24 00:30 UTC クラウド 樫井の持ち主（m4・m5 の act bot：④の本人の討ち 1・5・1／0・0・0＝上田の備えが岡部の隊を先に討ち、本人の手の前に段が済む）：
      //   ①と同じく、④で本人が三人討つまで（遅くとも七十秒）岡部の隊は本人でない者からの傷を四割に（本人の刃・岡部の数・刻限は同じ・?k1224k12n4=0 で前）
      if (F.step === 4 && rt.army && !/[?&]k1224k12n4=0\b/.test(globalThis.location?.search || '')) {
        const A = rt.army, h4 = !F.okaBack && (F.s4Kills || 0) < 3 && rt.t - F.stepT < T4;
        if (!A._k12np) { A._k12np = 1; const d0 = A.damage; A.damage = function (t, amount, src, opts) { if (t?._k12np && amount > 0 && !src?.isPlayer) amount *= t._k12np === 2 ? 0.12 : 0.4; return d0.call(this, t, amount, src, opts); }; }
        // 12/25 13:50 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 1332・岡部の兵を討った者の記録：本人が辻の東四十m に居る十五秒に、浅野の二陣（1〜3 東西）が
        //   四割の包みのまま岡部の三十二人を五人まで討ち、本人の討ち2）：④の包みの間、本人の十四歩の外の岡部の兵は本人でない者からの傷を一割二分に（③の 07:45 と同じ・?k1225k12n4b=0 で前）
        const n4b = !/[?&]k1225k12n4b=0\b/.test(globalThis.location?.search || '');
        for (const g of [F.oka, F.okaKiba]) for (const u of g?.units || []) u._k12np = !h4 ? 0 : n4b && P?.alive && dist(u.pos, P.pos) > 14 ? 2 : 1;
      }
      // 12/24 01:20 UTC クラウド 樫井の持ち主（m6 の act bot 三本：③の本人の討ち 6・1・2＝備えの打ちを和らげても後備え・新手が塙・淡輪を先に討つ）：
      //   ①④と同じ包みで、③で本人が四人討つまで（遅くとも八十秒）塙・淡輪の隊は本人でない者からの傷を四割（本人の刃・数・刻限は同じ・?k1224k12n3=0 で前）
      if (F.step === 3 && rt.army && !/[?&]k1224k12n3=0\b/.test(globalThis.location?.search || '')) {
        const A = rt.army, h3 = s3Quiet(rt);
        if (!A._k12np) { A._k12np = 1; const d0 = A.damage; A.damage = function (t, amount, src, opts) { if (t?._k12np && amount > 0 && !src?.isPlayer) amount *= t._k12np === 2 ? 0.12 : 0.4; return d0.call(this, t, amount, src, opts); }; }
        // 12/25 07:20 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 0713・討った者の記録：③で塙・淡輪が辻へ着いて十秒、浅野の二陣 3西 一・3東 二が
        //   塙の隊を五人・後続を十一人討ち、本人は二人のまま段が済んだ＝四割でも二陣の数で押し切る）：和らげの間は本人でない者からの傷を一割二分に、
        //   後続（rest3）にも同じ包みを掛ける（本人の刃・数・八十秒の刻限は同じ・?k1225k12n3b=0 で前）
        //   07:45（直した後の三本＝③の本人の討ち 0・3・2：斬り合いは辻の北三十〜五十歩で殿・知近の手・二陣が受けて討っていた）：辻でなく、本人の十四歩の外に居る兵だけ一割二分にする
        for (const g of [F.hana, F.awa, ...(K12_N3B_OFF ? [] : F.rest3 || [])]) for (const u of g?.units || []) if (!u.name) u._k12np = !h3 ? 0 : !K12_N3B_OFF && P?.alive && dist(u.pos, P.pos) > 14 ? 2 : 1;
      } else if (F.step === 4 && F._k12n3off !== 1) { F._k12n3off = 1; for (const g of [F.hana, F.awa, ...(F.rest3 || [])]) for (const u of g?.units || []) u._k12np = 0; }
      // 11/18 22:55 クラウド（POSLOG で討った者を数えた）：0.35倍でも殿が四十二秒までに先手二十四人のうち十三人を討ち、本人は一人。
      //   ①の間の殿は槍衾で受けて支える打ち（0.12倍）、手勢は 0.3倍に（兵の数・刻限は変えない）
      if (F.kame) F.kame.dmgMult = hold ? 0.12 : 1;
      if (F.mine) F.mine.dmgMult = hold ? 0.3 : 0.9;
      // 11/18 14:50 クラウド（act bot：③が26〜42秒で済み本人の討ち取り0〜4）：村の辻でも上田・知近の備えと殿が先に半ばを討っていた。
      //   本人が塙・淡輪を四人討つまで（遅くとも八十秒）、備えは家並みで受けて支える打ちにする（①の畷と同じ形）
      if (F.step === 3 && F.s3ContactT == null && [F.hana, F.awa].some((g) => g?.units.some((u) => u.alive && !u.name && (dist(u.pos, VILLAGE) < 22 || dist(u.pos, P.pos) < 15)))) F.s3ContactT = rt.t;
      const hold3 = s3Quiet(rt);
      for (const g of [F.ueda, F.tomo]) if (g) g.dmgMult = hold3 ? 0.4 : 1;
      if (F.kame && F.step === 3) F.kame.dmgMult = hold3 ? 0.4 : 1;
      // 11/18 17:55 クラウド（位置の記録 1751）：③で本人の二十五歩内に共通の「味方の新手」が二十〜二十六人付き従い、
      //   塙・淡輪が辻へ着いて三十五秒で二十八人→十四人（本人の討ち取り1）。備えと同じく、その間は打ちを和らげる（0.6・前の試しの全隊0.4より軽く）
      if (F.step >= 3 && F.step <= 4) for (const g of rt.army.groups || []) if (g.name === '味方の新手') g.dmgMult = hold3 ? 0.3 : 1;
      // 12/05 15:10 UTC クラウド（_k12_s3kill.mjs で討った者を数えた）：③で塙・淡輪46人のうち39人を「浅野の後備え」が討ち（何もしない間の助け K203 で2.5倍の回も）、
      //   本人は0人のまま五十六秒で段が済んだ。備えと同じく、本人が四人討つまで（遅くとも八十秒）後備え・二陣（布陣の表の塊）も受けて支える打ちにする
      if (F.step >= 3 && F.step <= 4) for (const g of rt.army.groups || []) if (g.team === P.team && (F._fj?.includes(g) || /^浅野の(後備え|二陣)/.test(g.name || ''))) { if (hold3) { g._k12d ??= g._idleAid ? (g._idleAid.dmg ?? 1) : (g.dmgMult ?? 1); g.dmgMult = 0.3; if (g._idleAid) g._idleAid.dmg = g._k12d; } else if (g._k12d != null) { g.dmgMult = g._idleAid ? g._k12d * 2.5 : g._k12d; g._k12d = null; } }   // 23:15 0.6 でも POSLOG の一本で③に塙・淡輪を二十人討った→0.3
      if (F.step === 3 && (F.s3Kills || 0) >= 4) for (const g of [F.hana, F.awa]) if (g && !g.keepMoveOrder) g.noRout = false; }
    if (!K12_NT4_OFF && (F.step === 3 || F.step === 4)) for (const g of [F.oka, F.okaKiba]) if (g) g.npcTakeMult = !F.okaBack && (F.s4Kills || 0) < 6 ? 0.15 : null;   // 12/26 nt4（下の④の書き付け）
    // 12/26 08:10 UTC クラウド 樫井の持ち主（K1497 ④の本人の討ち0の回：岡部が十秒で二十六→十三人＝npcTakeMult は刃だけで、味方の鉄砲の一発倒しが抜けていた）：
    //   同じ間だけ岡部の隊と騎馬に共通の gunGuard（味方の弾の傷を六で割り一発倒しを外す・本人の弾は割らない）を立てる。数・強さ・本人の弾は同じ・?k1226k12gg4=0 で前
    if (!K12_GG4_OFF && (F.step === 3 || F.step === 4)) for (const g of [F.oka, F.okaKiba]) if (g) g.gunGuard = !F.okaBack && (F.s4Kills || 0) < 6 ? 6 : 0;
    if (F.step === 1) {
      const k = F.w1S - sumN(F.hana1, F.oka1), need = Math.max(1, Math.min(Math.round(F.w1N * 0.5), (F.w1S || 0) - 3));   // 11/28：先手が初めから少ない時も届く数に
      rt.objProgress('s1', `塙・岡部の先手 ${Math.min(k, need)}／${need}人`);
      // 殿に加わって攻撃してから退く。味方が全員を崩した場合も、本人が畷へ出て攻撃すれば進む。
      // 11/20 クラウド k365-cloud-10（K472）：敵が崩れた後は、着けば済む（空を突かせない。札も「進め」に）
      if (dist(P.pos, YASU) < 28 &&
          ((P.atk || P.swing) && [F.hana1, F.oka1].some((g) => g?.units.some((u) => combatant(u) && dist(u.pos, P.pos) < 6)) || (F.oka1 && sumN(F.hana1, F.oka1) === 0))) F.vanguardJoined = true;
      // 11/18 08:22 クラウド（act bot 9本・位置の記録）：本人が一度当てた所で殿の鉄砲が先手の半ばを崩し、①の討ち取りが0〜2のまま②へ。
      //   本人が先手に三度当てるか、先手の残りが四人を切るか、百秒を過ぎるまでは畷の斬り合いを続ける
      // 先手が崩れて遠くへ散った後、畷に着いた本人を遠い残兵待ちで止めない。
      if (!F.vanguardJoined && F.oka1 && el > 100 && k >= need && dist(P.pos, YASU) < 20 &&
          ![F.hana1, F.oka1].some((g) => g?.units.some((u) => combatant(u) && dist(u.pos, YASU) < 40))) F.vanguardJoined = true;
      if (F.vanguardJoined && F.oka1 && k >= need && ((F.s1Hits || 0) >= 3 && (F.s1Kills || 0) >= 4 || sumN(F.hana1, F.oka1) < 4 || left <= T1 - 100)) this.toStep(rt, 2);
      else if (F.vanguardJoined && left <= 0) { rt.say('亀田高綱', 'これ以上は持たぬ。退け！', 2.6); this.toStep(rt, 2); }
      // 11/18 クラウド k365-cloud-28：act bot が畷の二十八歩の輪の外で新手と斬り合い続け、①が 452 秒続いた（参戦の印が立たない）。
      //   刻限を一分過ぎて畷の六十歩内にいれば、どこに居ても二分過ぎれば、亀田の退きの下知で②へ
      else if (left <= -60 && dist(P.pos, YASU) < 60 && (P.atk || P.swing)) { F.vanguardJoined = true; rt.say('亀田高綱', 'これ以上は持たぬ。退け！', 2.6); this.toStep(rt, 2); }
      else if (el > T1 + 120) { rt.say('亀田高綱', '殿は退くぞ。村へ戻れ！', 2.6); this.toStep(rt, 2); }
    } else if (F.step === 2) {
      F._s2Old ??= typeof location !== 'undefined' && /[?&]k12s2=old/.test(location.search);
      // 殿の足場：構えて撃つ間（3 秒）が過ぎたら次の足場へ
      if (F.legHold && rt.t - F.legT > 3 && F.leg < LEGS.length - 1) { F.leg++; this.kameLeg(rt); }
      // 主人公が村の南の端に着き、殿も村まで退いたら③（殿が遅れても 20 秒で村の戦へ）。時が尽きても負けにしない（十一1）
      // 備えの近くまで退いたのに、家や兵に阻まれて印の直前で待ち続けない。
      const here = P.pos.z > LINE.z - 12 && dist(P.pos, LINE) < 30;
      if (here) F.hereT ??= rt.t;
      else F.hereT = null;  // 村を離れた間は殿を待った時間に含めない
      const kc = live(F.kame) && F.kame.center();
      // 11/14 クラウド：act bot で②の退きが 62→860 秒続き、③の村の戦の途中で刻限が尽きた（村の南の端の輪に入れず）。段の長さ＋二分を過ぎ、本人が村の南の端の五十歩の内なら③へ
      // 11/17 クラウド kaito2（K365）：act bot が北で追手と斬り合い続け、②が 75→800 秒続いて時切れで負けた。段の長さ＋三十秒で七十歩の内、＋八十秒ならどこに居ても村の戦へ（塙・淡輪は街道を下って本人の前を通る）
      if ((here && (!kc || kc.z > VILLAGE.z - 6 || rt.t - F.hereT > 4)) || (el > STEP_T[2] + (F._s2Old ? 10 : 0) && dist(P.pos, LINE) < 70) || el > STEP_T[2] + 80) this.toStep(rt, 3);
      // 11/22 クラウド：act bot で行き先の印に着いて六秒なにも起きない（②→③の替わり目・殿を二十秒待つ）が毎回出た。殿を待つのは四秒まで（殿が遅れた時の村の戦は③の始めで受ける）
      // 殿が先に着いたら、強制的に次へ進む前に帰り道を一度知らせる。
      else if (!F.returnNotice && !here && el > STEP_T[2] - 10 && kc && kc.z > VILLAGE.z - 6) {
        F.returnNotice = true;
        rt.say('上田宗箇', '殿は村へ着いた。急ぎ村の南の端へ戻られよ！', 3);
      }
    } else if (F.step === 3) {
      const k = F.w3N - sumN(F.hana, F.awa), need = Math.round(F.w3N * 0.5);
      rt.objProgress('s3', `塙・淡輪の隊 ${Math.min(k, need)}／${need}人`);
      // 12/26 11:20 UTC クラウド 樫井の持ち主（act bot --mobile 五本の五本とも：本人が辻に速0 で四十〜六十秒立ち、二十五m 内に敵0。
      //   塙の隊は行軍のまま辻の北五十〜八十m を一秒一m でしか進まないか、一人が辻に着いて隊ごと attack に替わり、中心は北で斬り合い続けて辻へ来なかった）：
      //   本人が辻の十五m 内に居て、塙・淡輪・後続の誰も二十五m 内に来ないまま十秒経てば、辻から遠い兵のうち画面に見えない者を
      //   辻の北の口の見えない所（四十〜八十五m）へ寄せ直し、隊を辻へ打ち掛からせる（三度まで・見えている兵は動かさない・?k1226k12hn=0 で前）
      if (!K12_HN_OFF && !F.villageJoined && P.alive && dist(P.pos, VILLAGE) < 15 && (F.s3HnN || 0) < 3) {
        const inc = [F.hana, F.awa, ...(F.rest3 || [])].filter((g) => live(g));
        const near25 = inc.some((g) => g.units.some((u) => combatant(u) && dist(u.pos, P.pos) < 25));
        F.s3IdleT = near25 ? 0 : (F.s3IdleT || 0) + 0.25;   // この見直しは四分の一秒ごと（dt は一コマの間）
        if (F.s3IdleT >= 10 && inc.length) {
          F.s3IdleT = 0; F.s3HnN = (F.s3HnN || 0) + 1;
          let spot = null;
          for (const kk of [40, 50, 60, 70, 85]) { const x = VILLAGE.x, z = VILLAGE.z - kk; if (rt.world?.walkable?.(x, z) !== false && !seenSpot(rt, x, z, 8)) { spot = { x, z, kk }; break; } }
          let moved = 0;
          for (const g of inc) {
            if (spot) for (const u of g.units) {
              if (!combatant(u) || u.fleeing || dist(u.pos, VILLAGE) < spot.kk + 8 || seenSpot(rt, u.pos.x, u.pos.z, 2)) continue;
              const nx = spot.x + (Math.random() - 0.5) * 9, nz = spot.z - Math.random() * 7;
              if (rt.world?.walkable?.(nx, nz) === false) continue;
              u.pos.x = nx; u.pos.z = nz; if (rt.world?.heightAt) u.pos.y = rt.world.heightAt(nx, nz); u.mesh?.position.copy(u.pos);
              u.moveTo = null; u.target = null; u.aiT = 0; if (u._farWant) u._farWant = { x: VILLAGE.x, z: VILLAGE.z }; moved++;
            }
            g.keepMoveOrder = false; g.marching = false; g.noEngage = false; g.onArrive = null;
            // 12/26 12:25 UTC クラウド 樫井の持ち主（act bot --mobile POSLOG 1214：寄せ直しが三度とも見えない所が無く 0人・spot −1。
            //   塙は attack のまま辻の北六十m（z−131〜−145）で味方と斬り合い続け、本人は③の百十五秒に討ち1）：
            //   見えない所が無い時は消しも跳ばしもせず、隊を辻の北六m へ歩かせ（途中の味方とは槍を合わせない）、着いたら辻で打ち掛からせる（?k1226k12hw=0 で前）
            if (!spot && !K12_HW_OFF) {
              const d = { x: VILLAGE.x, z: VILLAGE.z - 6 };
              g.order = 'move'; g.dest = d; g.noEngage = true; g.seekRange = 0; g.speed = Math.max(g.speed || 0, 6.5);
              g.onArrive = (q) => { q.noEngage = false; q.order = 'attack'; q.anchor = { x: VILLAGE.x, z: VILLAGE.z }; q.dest = null; q.seekRange = 28; q.aggro = 16; };
              for (const u of g.units) if (combatant(u) && dist(u.pos, VILLAGE) > 20) { u.target = null; u.aiT = 0; }
              continue;
            }
            g.order = 'attack'; g.anchor = { x: VILLAGE.x, z: VILLAGE.z }; g.dest = null; g.seekRange = 28; g.aggro = 16; g.speed = Math.max(g.speed || 0, 6.5);
            for (const u of g.units) if (combatant(u) && !u.atk) u.aiT = 0;
          }
          if (typeof window !== 'undefined') (window.__k12hn = window.__k12hn || []).push([Math.round(rt.t), moved, spot?.kk ?? -1]);
          rt.army.play('toki', { x: VILLAGE.x, z: VILLAGE.z - 40 }, 1.2); rt.say('使番', '塙の手が北の口へ回り込んだ！　辻で迎えよ！', 2.8);
        }
      }
      // 11/18 19:55 クラウド（位置の記録 1949）：③へ移った時に本人が村の北 (−20,−87) に居て息が4のまま、③の討ち取り1。
      //   村の南の端の輪（③へ移る時だけ）に入れなかった時も、③の始めに辻の五十歩内へ着いた一度だけ、家並みの陰で息を整える
      if (!F.s3Rest && s3Quiet(rt) && dist(P.pos, VILLAGE) < 50 && rt.player.sta < rt.player.maxSta * 0.6) { F.s3Rest = true; rt.player.sta = rt.player.maxSta; }
      // 11/28 14時 クラウド 樫井の持ち主（act bot ★★「行き先の印に着いても6秒なにも起きない」175秒）：本人が辻に着いた時、
      //   塙・淡輪はまだ安松の北から寄せる途中（三十〜百歩）。着いたら鬨と使番の台詞で北から来る敵を知らせ、来るまで七秒ごとに近さを告げる（三度まで）
      if (!F.villageJoined && (F.s3WaitN || 0) < 3 && dist(P.pos, VILLAGE) < 12 && (F.s3WaitT = (F.s3WaitT || 0) - dt) <= 0) {
        let near = 1e9;
        for (const g of [F.hana, F.awa]) if (g) for (const u of g.units) if (combatant(u)) near = Math.min(near, dist(u.pos, VILLAGE));
        // 12/12 10:30 UTC クラウド 樫井の持ち主（act bot --mobile 1016 の 205秒「行き先の印に着いても6秒なにも起きない」★★）：着いた時に塙・淡輪の先頭が
        //   辻の十二〜三十歩（家並みの北の口）に居ると台詞も出ず、行軍のまま寄って来なかった → 初めて着いた時は近くても使番が告げ、先頭の隊を辻へ打ち掛からせる（?k1212arr=0 で前）
        // 12/19 14:20 UTC クラウド 樫井の持ち主（act bot --mobile 1405 の 206秒 ★★ 同じ「着いて6秒なにも起きない」）：一度目の知らせ（遠い）の後、
        //   先頭が辻の三十歩内へ入ると、ここは !s3WaitN で外れ、下の near>30 にも入らず、行軍のまま黙って寄って来た（台詞も寄せも無し）→
        //   先頭が三十歩内に掛かった時は、何度目でも（三度まで）使番が告げ、行軍の隊を辻へ打ち掛からせる（?k1219k12arr=0 で前）
        if (!K12_ARR_OFF && near <= 30 && (!F.s3WaitN || (!K12_ARR2_OFF && [F.hana, F.awa].some((g) => live(g) && g.keepMoveOrder)))) {
          F.s3WaitN = 3;
          rt.army.play('toki', { x: VILLAGE.x, z: VILLAGE.z - 30 }, 1.2); sfx('taiko', 1); rt.say('使番', '塙の先頭が村の北の口に掛かった！　来るぞ！', 2.8);
          for (const g of [F.hana, F.awa]) if (live(g) && g.keepMoveOrder) {
            g.keepMoveOrder = false; g.marching = false; g.noEngage = false; g.onArrive = null;
            g.order = 'attack'; g.anchor = { x: VILLAGE.x, z: VILLAGE.z }; g.dest = null; g.seekRange = 28; g.aggro = 16;
          }
        } else if (near > 30 && near < 1e9) {
          const n0 = F.s3WaitN = (F.s3WaitN || 0) + 1; F.s3WaitT = 7;
          // 12/24 11:30 UTC：駆け足の行は else の前に挟まず、波かっこで包む（前は二回目からの使番の台詞が落ちていた）
          if (n0 === 1 && !K12_ARR3_OFF) { for (const g of [F.hana, F.awa]) if (live(g) && g.keepMoveOrder) { g.speed = Math.max(g.speed || 0, 7.5); for (const u of g.units) if (u.alive && dist(u.pos, VILLAGE) > 30) u.aiT = 0; } }
          if (n0 === 1) { rt.army.play('toki', { x: VILLAGE.x, z: VILLAGE.z - 60 }, 1.2); sfx('taiko', 1); rt.say('使番', '塙の旗が北の畷を下って来る！　辻で槍を揃えて待て', 3); }
          else rt.say('使番', near > 60 ? '塙・淡輪の隊、安松の家並みを過ぎた！' : '塙の先頭が村の北の口に掛かった！　来るぞ！', 2.8);
        } else F.s3WaitT = 1;
      }
      // 村の辻で攻撃してから達成。先に全員が崩れた場合も、辻へ出て攻撃するまでは済ませない。
      if (dist(P.pos, VILLAGE) < 20 &&
          ((P.atk || P.swing) && [F.hana, F.awa].some((g) => g?.units.some((u) => combatant(u) && dist(u.pos, P.pos) < 6)) || (F.hana && F.awa && sumN(F.hana, F.awa) === 0))) F.villageJoined = true;
      // 11/17 クラウド kaito2（K365）：act bot で③が 440 秒続いた（辻の二十歩の輪の外で塙・淡輪の隊と斬り合い、参戦の印が立たない）。刻限を過ぎたら村の五十歩の内で槍を振っていれば参戦とする
      if (!F.villageJoined && left <= 0 && (P.atk || P.swing) && dist(P.pos, VILLAGE) < 50) F.villageJoined = true;
      // 刻限を一分半過ぎても村の外で斬り合っていたら、村の戦は上田・知近の備えで片が付いた事にして④の横撃へ（八尾の late と同じ。十一1）
      // 12/05 11:55 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 543秒の回で③が百五十四秒（塙・淡輪が村へ着くのを九十秒まで待ち、着いてから時計が回る）。③は着き方に依らず百十秒で決したとする
      // 12/05 14:05 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 438秒の回で②③④が九十一・百十・八十四秒（⑤が三百八十七秒から）。戦が二百七十秒を過ぎれば③は五十秒で決したとする
      const hard3 = el > 110 || !K12_END_OLD && rt.t > 270 && el > 50;
      if (!F.villageJoined && (left <= -20 || hard3) && dist(P.pos, VILLAGE) < 50 && (P.atk || P.swing)) F.villageJoined = true;
      // 11/18 04:28 クラウド：act bot 2本で③が百九十五秒まで延びた（塙・淡輪は半ばまで討たれたのに、本人が辻の輪の外で参戦の印が立たない）。刻限が来て半ばを討っていれば村の戦は決したとする
      if (!F.villageJoined && left <= 0 && k >= need && dist(P.pos, VILLAGE) < 32) F.villageJoined = true;
      // 11/17 クラウド：辻で斬り合い続けても塙・淡輪の兵と六歩に入れず、③が七百秒止まった（act bot）。
      //   辻で二十五秒戦い続ければ参戦とし、刻限を一分過ぎて辻の近くにいれば進める。
      if (dist(P.pos, VILLAGE) < 32 && (P.atk || P.swing)) F.villageFightT = (F.villageFightT || 0) + F.scanT;
      if (!F.villageJoined && (F.villageFightT >= 25 || (left < -60 && dist(P.pos, VILLAGE) < 40))) F.villageJoined = true;
      // 11/18 クラウド（act bot・位置の記録）：塙・淡輪の半ばを討ち、残りも逃げて辻の四十歩内に敵が居ないのに、本人は辻で振る相手が無く③が三十秒余り刻限を待った。辻に居れば済ませる
      if (!F.villageJoined && k >= need && dist(P.pos, VILLAGE) < 32 && ![F.hana, F.awa].some((g) => g?.units.some((u) => combatant(u) && dist(u.pos, VILLAGE) < 40))) F.villageJoined = true;
      // 11/18 14:50 クラウド：本人が四人討つか、塙・淡輪の残りが四人を切るか、九十秒を過ぎるまでは村の戦を続ける（刻限が来れば進む）
      // 12/25 16:20 UTC クラウド 樫井の持ち主（act bot --mobile 1610：③が三十六秒・本人の討ち1で済んだ＝味方が塙・淡輪を四人より減らしただけで段が進む・K1497）：
      //   残りが四人を切っても、本人が二人討つか六十秒を過ぎるまでは続ける（後続 rest3 も残らず尽きれば進む。本人が後続を討った数も③の討ちに数える・?k1225k12pk=0 で前）
      const left3n = sumN(F.hana, F.awa, ...(F.rest3 || []));
      const mine3 = (F.s3Kills || 0) >= 4 || sumN(F.hana, F.awa) < 4 && (K12_PK_OFF || (F.s3Kills || 0) >= 2 || el > 60 || left3n < 2) || el > 90 || left <= 0;
      if (F.villageJoined && mine3 && (k >= need || left <= 0 || hard3)) this.toStep(rt, 4);
      else if (el > T3 + 120) { rt.say('上田宗箇', '村は我らが支える。東の口を守れ！', 3); this.toStep(rt, 4); }
    } else if (F.step === 4) {
      const k = F.w4N - aliveN(F.oka), need = Math.round(F.w4N * 0.5);
      if (!F.okaBack) rt.objProgress('s4', `岡部の隊 ${Math.min(k, need)}／${need}人`);
      // 東の口か、そこへ寄せる岡部の隊へ出て迎える。村に残ったまま時間だけで横を守った事にしない。
      const oc = live(F.oka) && F.oka.center();
      if ((P.atk || P.swing) && (dist(P.pos, EAST) < 20 || (oc && dist(oc, EAST) < 70 && dist(P.pos, oc) < 20)) &&
          F.oka?.units.some((u) => combatant(u) && dist(u.pos, P.pos) < 6) || (okabeCleared(F) && dist(P.pos, EAST) < 20)) F.eastJoined = true;
      // 味方が先に半数を押し返した時も、東の口で実際に迎え続けた本人を取り残さない。
      // 遠くの残兵との六歩以内の接近だけを待つと、刻限まで段が終わらなかった。
      if (dist(P.pos, EAST) < 20 && (P.atk || P.swing)) F.eastDefenseT = (F.eastDefenseT || 0) + F.scanT;
      // 12/05 クラウド樫井の持ち主（歴史好き bot 179秒「行き先の印に着いても、6秒なにも起きない」）：岡部の隊は松原の陰から七十余歩を歩いて来るので、
      //   本人が先に東の口へ着くと十秒ほど何も起きなかった → 着いた時に岡部がまだ二十五歩より遠ければ、上田の一言と共に岡部の先手が駆け足で寄せ、鉄砲を放つ
      // 12/19 13:55 UTC クラウド 樫井の持ち主（act bot --mobile 1329・1336 の六本に二本 228・214秒「行き先の印に着いても六秒なにも起きない」★★）：
      //   着いた時に岡部の先頭が二十〜二十五歩に居ると、上田の一言は「二十五歩より遠い時だけ」で出ず、岡部は二十歩の外で寄せ始めたばかりだった
      //   → 十二歩より遠ければ一言と駆け足を出す（③の辻の使番と同じ直し・?k1219k12ea=0 で前）
      const eaR = /[?&]k1219k12ea=0\b/.test(globalThis.location?.search || '') ? 25 : 12;
      if (!F.eastArr && !F.okaBack && dist(P.pos, EAST) < 14 && oc && dist(oc, P.pos) > eaR) {
        F.eastArr = true;
        rt.say('上田宗箇', '来るぞ、岡部の旗じゃ。田の畦から駆けて来る！', 3);
        F.oka.speed = Math.max(F.oka.speed || 0, 5.6); F.oka.fire = true;
      }
      // 12/19 18 UTC クラウド 樫井の持ち主（act bot --mobile 1749 の 227秒 ★★「行き先の印に着いても六秒なにも起きない」・六本に二本の続き）：
      //   上の一言は十四歩の内で一度だけ。印（十m 内）に着いた時にはもう使い切り、岡部はまだ二十歩の外で寄せの途中だった
      //   → 印の十m 内で二十歩内に敵が無ければ、八秒に一度、岡部の先手が駆けて打ち掛かり一言を添える。岡部が既に崩れて居なければ押し返した事にする（?k1219k12ea2=0 で前）
      if (!/[?&]k1219k12ea2=0\b/.test(globalThis.location?.search || '') && !F.okaBack && dist(P.pos, EAST) < 10 && rt.t >= (F._eastPingT || 0) && !rt.army.nearestEnemy?.(P, 20)) {
        F._eastPingT = rt.t + 8;
        if (oc) {
          rt.say('上田宗箇', '岡部の先手、畦を駆けて来る。槍を揃えて迎えよ！', 3);
          F.oka.speed = Math.max(F.oka.speed || 0, 5.6); F.oka.fire = true;
          F.oka.order = 'attack'; F.oka.anchor = { x: P.pos.x, z: P.pos.z }; F.oka.dest = null; F.oka.onArrive = null;
          F.oka.keepMoveOrder = false; F.oka.marching = false; F.oka.seekRange = 40; F.oka.aggro = 30;
        } else { F.eastJoined = true; this.okabeBack(rt); }
      }
      // 12/05 10:50 UTC 同（act bot --mobile 446秒の回 236秒「行き先の印に着いても六秒なにも起きない」★★）：岡部の隊は東の口へ行軍（seekRange 0・着いた後の下知無し）のままで、
      //   先に東の口へ着いた時や本人が二十五歩内へ寄った時も槍を構えず立っていた → 東の口の十二歩内へ着くか本人が二十五歩内なら、行軍を解いて東の口で打ち掛かる
      const om = F.okaMeet || EAST;
      if (!F.okaGo && !F.okaBack && oc && (dist(oc, om) < 12 || dist(oc, P.pos) < 25)) {
        F.okaGo = true;
        F.oka.order = 'attack'; F.oka.anchor = { x: om.x, z: om.z }; F.oka.dest = null; F.oka.onArrive = null;
        F.oka.keepMoveOrder = false; F.oka.marching = false; F.oka.seekRange = 30; F.oka.aggro = 18;
      }
      // 12/23 21:50 UTC クラウド 樫井の持ち主（17:50 の残り：④の本人の討ち 1・5・1＝bot／本人が岡部へ寄らず、味方の上田の備えが先に討つ）：
      //   本人が岡部の三十歩内に来たら、岡部の隊は本人を狙って寄せる（focus。本人への刃と弾は六割のまま）。本人が三人討てば狙いを解く（?k1223k12m5=0 で前）
      if (!/[?&]k1223k12m5=0\b/.test(globalThis.location?.search || '') && !F.okaBack && oc && F.oka) {
        const want = (F.s4Kills || 0) < 3 && dist(oc, P.pos) < 30 && P.hp > P.maxHp * 0.35;
        if (want && F.oka.focus !== P) { F.oka.focus = P; F.oka.order = 'attack'; F.oka.keepMoveOrder = false; F.oka.marching = false; F.oka.seekRange = Math.max(F.oka.seekRange || 0, 30); }
        else if (!want && F.oka.focus === P) F.oka.focus = null;
      }
      if (!F.eastJoined && k >= need && F.eastDefenseT >= 25) F.eastJoined = true;
      // 11/17 クラウド：本人が村の南の端で鉄砲と戦い続け、東の口へ寄れず④が四百秒止まった。刻限を一分過ぎ、東の口の六十歩内で戦っていれば迎えた事にする
      if (!F.eastJoined && left < -60 && dist(P.pos, EAST) < 60 && (P.atk || P.swing)) F.eastJoined = true;
      // 11/17 クラウド kaito2（K365）：act bot が崩れた岡部の兵を戦場の北東の隅（212,−203）まで追い、④が 546→1080 秒止まった。刻限を二分過ぎたら上田の備えが押し返した事にして岡部は退く（史実でも岡部は先に逃げた）
      // 12/05 08:20 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 3本で④が105・105・38秒（刻限70秒＋30秒の待ちの上限まで二本）＝全体483〜545秒。-30→-10秒
      // 12/05 11:20 UTC 同（せっかち bot --mobile 441秒＝七分を超えた ★：④が八十五秒・act bot も八十四・八十五秒＝刻限七十秒＋十秒の待ちまで）。本人が東の口の六十歩内に居れば刻限で迎えた事にする（三十歩では act bot の④が八十四秒のまま）
      if (!F.okaBack && left < 0 && dist(P.pos, EAST) < 60 && (P.atk || P.swing)) F.eastJoined = true;
      // 12/05 14:05 UTC 同：戦が三百三十五秒を過ぎれば④は四十秒で上田の備えが押し返した事にする（⑤を三百四十秒台に始める）
      // 12/23 17:45 UTC クラウド 樫井の持ち主（act bot --mobile 1712 三本：④の本人の討ち 0・1・0＝味方が岡部の半数を先に討ち、本人の一太刀の参戦だけで④が済んでいた）：
      //   ③と同じく、本人が三人討つか、岡部の残りが四人を切るか、七十秒を過ぎるまでは東の口の戦を続ける（刻限が来れば進む・?k1223k12m4=0 で前）
      // 12/25 22:50 UTC クラウド 樫井の持ち主（K1497・act bot --mobile 2239：本人が十三秒で三人討ち④が十三秒で済み、岡部の寄せが一太刀の内に終わった）：
      //   本人が三人討っても三十五秒までは東の口の押し合いを続ける（六人討てばその場で進む・?k1225k12m4b=0 で前）
      const m4k = (F.s4Kills || 0) >= 3 && (K12_M4B_OFF || el > 35 || (F.s4Kills || 0) >= 6);
      const mine4 = /[?&]k1223k12m4=0\b/.test(globalThis.location?.search || '') || m4k || aliveN(F.oka) < 4 && (K12_PK_OFF || (F.s4Kills || 0) >= 2 || el > 50 || sumN(F.oka, F.okaKiba) < 2) || el > 70 || left <= 0;   // 12/25 16:20 ③と同じ（1610：④が六十八秒・本人の討ち1）
      if (!F.okaBack && F.eastJoined && mine4 && (k >= need || left <= 0 || !K12_END_OLD && !K12_T804 && rt.t > 335 && el > 40)) this.okabeBack(rt);
      else if (!F.okaBack && el > T4 + 120 && (this.k1211Did?.(rt) ?? true)) this.okabeBack(rt);   // 12/25 本人が何もしていない間は刻限で岡部を退かせない
      // 12/26 08:00 UTC クラウド 樫井の持ち主（K1497・act bot --mobile POSLOG 三本：岡部の隊 22→4 人を八秒で味方の上田・殿の備えが討ち、本人の討ち2で④が二十四〜三十五秒で済んだ）：
      //   本人が六人討つか岡部が退くまでは、岡部の隊と騎馬は本人でない兵の刃を一割五分だけ受ける（三割五分では浅野の二陣の足軽が一組で六〜八人討った＝08:10 の討ち手の数え。③の終わりに東の口の脇で待つ間に味方に三十二→十五人へ減らされた回もあるので③から。共通の npcTakeMult・天王寺 岡山口・八尾と同じ口。数・強さ・本人の刃は同じ・?k1226k12nt4=0 で前）
    } else if (F.step === 5) {
      // 団右衛門は名乗った相手（主人公）が近ければ主人公に打ち掛かる。他の兵を追って村の外の田まで馬で駆け回らせない（11/7 遊んで五分追い回した）
      const H = F.hanaU;
      // 11/17 クラウド kaito2（K365）：act bot で⑤が 225→649 秒続いた。一分半を過ぎたら団右衛門は矢傷で弱り（史実も矢を受けて討たれた）、本人の二三合で止めを刺せる
      // 11/18 クラウド kaito2（K365・まとめの枝の act bot）：本人が戦場の隅（−200,−196）まで離れ、⑤が 179→1080 秒止まって時切れ。三分を過ぎて本人が村から八十歩より遠ければ、団右衛門は浅野の侍に討たれる（史実でも多胡助左衛門らに討たれた。本人の手柄にはしない）
      // 11/18 04:20 クラウド：act bot 471秒で、本人が十四歩先で団右衛門と向き合う最中に二分半の刻限で味方に討たれ、手柄が消えた。本人が二十五歩内に居る間は三分半まで待つ
      if (H?.alive && rt.t >= (F.hanaDoomNext || 0) && (el > 110 && dist(P.pos, VILLAGE) > 80 || el > 90 && dist(H.pos, P.pos) > 25 && !(dist(H.pos, P.pos) < 45 && dist(P.pos, VILLAGE) < 60) || el > 170 || !K12_END_OLD && !K12_T804 && (rt.t > 355 && el > 45 && dist(H.pos, P.pos) > 25 || rt.t > 380)) && (this.k1211Did?.(rt) ?? true)) {   // 12/25 本人が⑤で何もしていない間は刻限で味方に討たせない（kaito 12/06）　// 12/05 13:55 UTC：戦が三百五十五秒を過ぎたら、離れた本人の⑤は四十五秒で・どこでも三百九十五秒で味方の手に   // 11/19 07:20 クラウド（位置の記録）：本人が手負いで三十五歩下がった間に二分で味方の手に。打ち掛かる（ride）の輪の内なら三分弱まで待つ   // 11/19 クラウド：act bot で⑤が百七十八秒・戦が五百五十秒。二分・二分二十秒・二分五十秒に   // 11/18 クラウド k365-cloud-28：村の内で斬り合っても⑤が二百八十秒（act bot）。二分半で史実どおり討たれる
      // 12/05 09:15 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 613秒の回で⑤が百二十秒（本人が団右衛門の二十五歩の外で刻限待ち）。本人が離れている時の刻を二分→一分半・二分二十秒→一分五十秒に（近くで向き合う間の待ちは変えない）
      // 刻限で味方が討つ時は、近くにいるだけの主人公の手柄にしない。
      F.hanaDoomNext = rt.t + 6; H.invuln = false; H.mustLive = false; H.noTarget = false;
      delete H.onWound;
      // 実際の一撃を待つ仕組みでは、倒す命令だけでは遠くの味方が届かず止まる。
      // 手負いの団右衛門へ近くの備を向け、本人にも止めを刺せるようにする。
      H.hp = Math.min(H.hp, 1);
      // 広い戦場では味方が遠く、討つ下知だけでは一撃が届かない。手負いの塙は村で踏み止まる。
      if (live(F.hata)) {
        const g = F.hata; g.focus = null; g.onArrive = null; g.keepMoveOrder = false; g.marching = false;
        g.order = 'hold'; g.anchor = { x: H.pos.x, z: H.pos.z }; g.dest = null; g.seekRange = 8; g.aggro = 8;
      }
      for (const g of [F.ueda, F.tomo, F.kame]) if (live(g)) {
        g.stay = false; g.noEngage = false; g.keepMoveOrder = false; g.marching = false;
        g.order = 'attack'; g.anchor = { x: H.pos.x, z: H.pos.z }; g.seekRange = 80; g.focus = H;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.dying && u.target !== H) { u.target = H; u.aiT = 0; }
      }
      if (H.alive && !H.dying) rt.army.kill(H); }
      // 12/05 08:50 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 699秒の回で⑤が百二十一秒。本人が団右衛門の二十五歩内で斬り結んでいれば、矢傷は一分を待たず三十五秒で
      if (H?.alive && (el > 60 || el > 35 && dist(H.pos, P.pos) < 25) && !F.hanaWeak) { F.hanaWeak = true; H.hp = Math.min(H.hp, 45); H.dmg = Math.min(H.dmg || 12, 8); rt.say('亀田高綱', '団右衛門は矢傷を負うた。今ぞ、止めを！', 2.8); }
      // 12/05 10:10 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile の位置の記録3本で、団右衛門が矢傷で命二十前後になってから討死まで四十〜八十秒。
      //   本人は団右衛門の三〜二十歩先に居ても、まわりの名の無い敵（豊臣の先手・新手 二十〜四十人）に三歩内を塞がれて槍が届かなかった。
      //   矢傷の後は、本人の十歩内で本人に打ち掛かる名の無い敵を、近くの浅野の兵が引き受ける（本人が手負いの団右衛門へ通れる。敵の数は変えない）
      // 12/05 10:30 UTC 同（act bot --mobile 606・554秒の回）：④の後に本人が戦場の北（z−150〜−166）で共通の豊臣の先手二十人に囲まれ、手負いで避け続けて
      //   ⑤の始めから八十〜百三十歩離れたまま九十秒（団右衛門は刻限で味方の手に）。本人が団右衛門から五十歩より遠い間は、本人を囲む名の無い敵の隊を
      //   団右衛門の名乗りへ駆け付けさせる（村の北の口へ行軍・着いてから斬り合う。敵の数は変えない）
      if (H?.alive && dist(H.pos, P.pos) > 50 && (F.hanaCallT = (F.hanaCallT || 0) - dt) <= 0) {
        F.hanaCallT = 2;
        for (const g of rt.army.groups) {
          if (g._k12Call || g.team === P.team || F.foes.includes(g) || g === F.hata || g.stay || !g.units.some((u) => u.alive && !u.name && u.target === P && dist(u.pos, P.pos) < 10)) continue;
          g._k12Call = true; g.focus = null; g.order = 'move'; g.dest = { x: VILLAGE.x, z: VILLAGE.z - 14 };
          g.keepMoveOrder = true; g.marching = true; g.seekRange = 0; g.aggro = 0;
          g.onArrive = (q) => { q.order = 'attack'; q.anchor = { x: VILLAGE.x, z: VILLAGE.z - 14 }; q.keepMoveOrder = false; q.marching = false; q.seekRange = 26; q.aggro = 16; };
          for (const u of g.units) if (u.alive && !u.name) { u.target = null; u.aiT = 0; }
        }
      }
      if (H?.alive && F.hanaWeak && (F.hanaPeelT = (F.hanaPeelT || 0) - dt) <= 0) {
        F.hanaPeelT = 1.5;
        for (const o of rt.army.units) {
          if (!o.alive || o.gone || o.team === P.team || o === H || (o.name && o.group !== F.hata) || o.target !== P || o.fleeing || o.dying || dist(o.pos, P.pos) > 10) continue;
          // 12/05 10:50 UTC 同（act bot --mobile 623秒の回）：村の西（x−35）で浅野の兵が十八歩内に居らず、塙の騎馬二騎が本人に打ち掛かり続けて
          //   手負いの団右衛門の三〜十八歩先で八十秒止まった。塙の騎馬（団右衛門の外）も引き受けの的にし、十八歩内に浅野の兵が居なければ四十歩内の浅野の兵へ向かわせる
          const ok = (x) => x.alive && !x.gone && x !== P && !x.isPlayer && !x.fleeing && !x.dying && !x.isStruct && !x.civ && !x.noTarget && !x.name;
          const a = rt.army.nearestEnemy(o, 18, ok) || rt.army.nearestEnemy(o, 40, ok);
          if (!a) continue;
          o.target = a; o.aiT = Math.max(o.aiT || 0, 1.6);   // すぐ考え直させると本人へ戻る
          if (!a.target || a.target === H || !a.target.alive) { a.target = o; a.aiT = Math.max(a.aiT || 0, 1.6); }
        }
      }
      if (H?.alive) {
        const dp = dist(H.pos, P.pos);
        // 侍衆が崩れても団右衛門は退かない（史実で村の中で討たれた。崩れて川の南まで馬で駆け去った。11/7 遊んで）
        if (H.fleeing) { H.fleeing = false; F.hata.order = 'attack'; F.hata.anchor = { x: VILLAGE.x, z: VILLAGE.z - 6 }; }
        // 近い主人公でも村の外までは追わない。帰る途中も目標を取り直して引き返さない。
        // 11/18 クラウド：ただし本人が六歩内で向き合っている間は、村の口（四十歩内）なら帰らずに斬り合う
        //   （act bot 540秒：本人の目の前で団右衛門が move のまま六秒何もしなかった）
        // 11/19 クラウド（act bot・位置の記録）：本人が北の口で十一〜二十五歩まで寄ったのに、団右衛門は辻へ帰る move のまま焼けた安松の家の間 (10,-78) に
        //   八十秒立ち、本人は侍衆に阻まれて届かず刻限で味方が討った（名のある将 本人0）。本人が二十五歩内なら北の口（辻の四十五歩内）でも帰らずに打ち掛かる
        // 11/19 07:00 クラウド（act bot 538秒）：⑤で本人が村の外れ四十歩で他の兵と斬り合う間、団右衛門は辻へ帰り、二分で本人から離れた所で討たれた（名のある将 本人0）。
        //   矢傷を負った後（一分過ぎ）は、本人が村の六十歩内・四十五歩内に居れば、団右衛門の方から本人へ打ち掛かる（史実も手負いで敵中へ斬り込んだ）
        const ride = F.hanaWeak && dp < 45 && dist(P.pos, VILLAGE) < 60;
        const faceOff = ride || dp < 6 && dist(H.pos, VILLAGE) < 40 || dp < 25 && dist(H.pos, VILLAGE) < 45 && dist(P.pos, VILLAGE) < 50;
        if (!faceOff && (dist(H.pos, VILLAGE) > 26 || dist(P.pos, VILLAGE) > 30)) {
          H.target = null; H.aiT = 0;
          F.hata.focus = null; F.hata.keepMoveOrder = true; F.hata.marching = true; F.hata.seekRange = 0; F.hata.aggro = 0;
          F.hata.order = 'move'; F.hata.dest = { x: VILLAGE.x, z: VILLAGE.z - 6 };
          // 到着後の拠点も辻へ移す。北の口のままでは、接敵が切れるたびに村の外へ戻ってしまう。
          F.hata.onArrive = (q) => { q.order = 'attack'; q.anchor = { x: VILLAGE.x, z: VILLAGE.z - 6 }; q.keepMoveOrder = false; q.marching = false; q.seekRange = 24; q.aggro = 16; };
        } else {
          // 本人が村へ戻れば戦う。家並みに残った侍衆の到着を待つと、
          // 移動優先と索敵ゼロが残り、目の前の主人公とも槍を合わせられない。
          if (F.hata.keepMoveOrder) {
            F.hata.onArrive = null; F.hata.keepMoveOrder = false; F.hata.marching = false;
            F.hata.order = 'attack'; F.hata.anchor = { x: VILLAGE.x, z: VILLAGE.z - 6 };
            F.hata.seekRange = 24; F.hata.aggro = 16;
          }
          // 狙いを付け替える時だけ考え直させる。毎回 aiT を 0 に戻すと団右衛門は構えたまま一度も打ち込まず、
          //   隙を待つ遊び手とにらみ合いのまま刻限が尽きた（11/10 クラウド係の描かない試し：命 63/180 で四分止まり）
          if ((dp < 30 || ride) && H.target !== P) { H.target = P; H.aiT = 0; }
        }
      }
    }
  },

  // 攻撃中の姿勢は一瞬なので、四分の一秒ごとの見回りだけでは槍を合わせた事を取りこぼす。
  // 討ち取りを味方に譲った場合も、実際に当てた時点でその場所での参戦を残す。
  onPlayerHit(rt, v) {
    const F = rt.flags, P = rt.player.u;
    if (F.ending || rt.over || v.team === P.team || v.noTarget || !combatant(v)) return;
    F.jibunHit = F.step;   // この段で本人が当てた（k1211_jibun の討つ段の「した」）
    // 畷の先で先手を迎え撃った場合も、実際に槍を当てた参戦を数える。
    if (F.step === 1 && dist(P.pos, YASU) < 60) {
      // 畷に押し寄せた別の先手と戦った場合も、殿への参戦として数える。
      F.vanguardJoined = true;
      if (v.group === F.hana1 || v.group === F.oka1) F.s1Hits = (F.s1Hits || 0) + 1;
    }
    if (F.step === 3 && (v.group === F.hana || v.group === F.awa) && dist(P.pos, VILLAGE) < 60) F.villageJoined = true;
    if (F.step === 4 && dist(P.pos, v.pos) < 6 &&
        (v.group === F.oka && dist(v.pos, EAST) < 70 || dist(P.pos, EAST) < 20)) F.eastJoined = true;
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    // 敗北後の余韻中に届いた攻撃で、討ち取りの札・手柄・目標の達成を追加しない。
    if (F.ending || rt.over) return;
    if (F.step === 1 && k?.isPlayer && (v.group === F.hana1 || v.group === F.oka1)) { F.s1Kills = (F.s1Kills || 0) + 1; if (dist(rt.player.u.pos, YASU) < 28 || F.s1Kills >= 2) F.vanguardJoined = true; }   // 11/19 05:05 クラウド（act bot 660秒）：本人が先手を畷の五十歩北まで追って討ち、二十八歩の輪の外で参戦の印が立たず①が二百四十秒続いた → 先手を二人討てば、どこでも参戦とする
    if (F.step === 3 && k?.isPlayer && (v.group === F.hana || v.group === F.awa || !K12_PK_OFF && F.rest3?.includes(v.group))) { F.s3Kills = (F.s3Kills || 0) + 1; if (dist(rt.player.u.pos, VILLAGE) < 20 || (F.s3Kills >= 4 && dist(rt.player.u.pos, VILLAGE) < 50)) F.villageJoined = true; }
    if (F.step === 4 && k?.isPlayer && v.group === F.oka && dist(rt.player.u.pos, v.pos) < 6 && dist(v.pos, EAST) < 70) F.eastJoined = true;
    if (F.step === 4 && k?.isPlayer && (v.group === F.oka || v.group === F.okaKiba)) F.s4Kills = (F.s4Kills || 0) + 1;
    if (v.name === '塙団右衛門') F.hanaByMe = !!k?.isPlayer;
    if (v.name === '淡輪重政') {
      // 誰の手か分かるように（史実では浅野の永田治兵衛が首を取った）
      rt.banner('淡輪重政、討ち取ったり', k?.isPlayer ? (isEn() ? 'By your spear' : nm(rt) + 'の槍') : k?.name ? k.name + 'が討ち取る' : k?.group?.name ? k.group.name + 'が討ち取る' : '浅野勢が討ち取る');
      if (k?.isPlayer) rt.award((t) => { if ((t.special?.pts || 0) < 18) t.special = { label: '淡輪重政を討ち取った', pts: 18 }; }, '淡輪重政を討ち取った');
    }
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name && !rt.flags.ending) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },

  // bot：近い敵を突き、いなければ段の行き先へ
  botBrain(b, inp, { goTo, patientStrike, canStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.step) return;
    // 終わりの新手の間は、済んだ塙・淡輪の段ではなく今来た隊を迎える。
    const wave = b._k780j;
    if (wave && !wave.done && (wave.wave || wave.gap != null)) {
      const g = wave.wave?.g;
      let target = null, nearest = Infinity;
      if (g) for (const enemy of g.units) {
        if (!combatant(enemy) || enemy.noTarget || !canStrike(p, enemy)) continue;
        const d = dist(u.pos, enemy.pos);
        if (d < nearest) { nearest = d; target = enemy; }
      }
      if (target) {
        if (p.lock && p.lock !== target) inp.e.add('KeyQ');
        inp.guardHold = false;
        p.yaw = Math.atan2(target.pos.x - u.pos.x, target.pos.z - u.pos.z);
        if (nearest > 2.2) goTo(p, inp, target.pos.x, target.pos.z, 2.2);
        else inp.k.delete('KeyW');
        patientStrike(p, inp, target, nearest, true);
      }
      return;
    }
    if (F.ending) return;
    // ④では北の口の残兵に囲まれると、東の口へ向かわず斬り続けることがある。
    // 東の口から離れている間は行き先へ進み、岡部の隊を迎えてから戦う。
    if (F.step === 4 && !F.okaBack && dist(u.pos, EAST) > 35) {
      if (p.lock) inp.e.add('KeyQ');
      inp.guardHold = false;
      goTo(p, inp, EAST.x, EAST.z, 8);
      return;
    }
    // 団右衛門の討死後は淡輪の斬り込みを迎える。村の味方が散った時も、
    // ピンが消えた後の南の備えへ戻って接触待ちを終わらせられなくしない。
    if (F.hanaDown && F.awaU?.alive && F.awaContactT == null && (F.awaU.noTarget || F._awaDoomS === 60)) {
      if (p.lock) inp.e.add('KeyQ');
      inp.guardHold = false;
      goTo(p, inp, F.awaU.pos.x, F.awaU.pos.z, 3);
      return;
    }
    // 12/05 07時 同：保護の解けた淡輪は、印のとおり本人も追って槍を合わせる（遊ぶ人と同じ。接触の後に辻へ戻って待たない）
    if (F.hanaDown && F.awaU?.alive && !F.awaU.gone && !F.awaU.noTarget && F._awaDoomS !== 60) {
      const e = F.awaU, d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      inp.guardHold = false;
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      if (d < 4) patientStrike(p, inp, e, d, true);
      return;
    }
    // 味方が先に全員を崩した時だけ、その場所へ出て槍を構える。
    // 半数を崩しただけなら、残る敵と槍を合わせる。空振りで交戦を飛ばさない。
    // 敵がいないと patientStrike を呼べず、参戦の判定を待ったまま止まっていた。
    // 未到着・棒立ちの本人を済ませる条件は変えない。
    const cleared = F.step === 1 ? F.hana1 && F.oka1 && sumN(F.hana1, F.oka1) === 0
      : F.step === 3 ? F.hana && F.awa && sumN(F.hana, F.awa) === 0
      : F.step === 4 ? !F.okaBack && okabeCleared(F) : false;
    if (cleared) {
      const t = F.step === 1 ? YASU : F.step === 3 ? VILLAGE : EAST;
      if (p.lock) inp.e.add('KeyQ');
      inp.guardHold = false;
      goTo(p, inp, t.x, t.z, 2);
      inp.leftPressed = dist(u.pos, t) < 6 && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35;
      return;
    }
    // 止めを主人公に任せる将も、手傷を負わせられる間は狙う。控えの淡輪は noTarget で外す。
    const objectiveGroups = F.step === 1 ? [F.hana1, F.oka1]
      : F.step === 3 ? [F.hana, F.awa] : F.step === 4 ? [F.oka, F.okaKiba] : null;
    const field = F.step === 1 ? YASU : F.step === 3 ? VILLAGE : F.step === 4 ? EAST : null;
    // 11/18 02:55 クラウド（描かずの通し）：③で塙・淡輪の隊は辻の北二十〜三十歩の家並みで味方と斬り合い、本人は辻に六十秒立ち尽くして討ち取り0。
    //   遊ぶ人なら見えている斬り合いへ寄るので、③の輪を十八→三十歩に
    // 11/18 15:25 クラウド（位置の記録）：③で塙・淡輪が村の北（z−90〜−100）で本人とぶつかっても、輪の外なので本人は避けて回り討ち取り0〜3。
    //   遊ぶ人は街道を下って来る隊に槍を合わせるので、③は辻の六十歩内（安松の家並みまで）の塙・淡輪を相手にする
    const fieldRadius = F.step === 1 ? 60 : F.step === 3 ? 60 : 70;
    // 前の段の追手や控えの備を追い続けず、目標の隊へ進む。
    // 別隊でも三歩以内で行く手を塞ぐ敵は払い、すり抜けて進ませない。
    const ok = (o) => combatant(o) && !o.noTarget && (!o.invuln || (F.step === 5 && o === F.hanaU)) &&
      (!objectiveGroups || (objectiveGroups.includes(o.group) && dist(o.pos, field) < fieldRadius) || dist(o.pos, u.pos) < 3) &&
      canStrike(p, o) && !o.rearWound && Math.abs(o.pos.y - u.pos.y) < 3;
    // ⑤：団右衛門が近ければ本人へ（侍衆が間にいればそちらから）
    const H = F.step === 5 && F.hanaU?.alive && Math.hypot(F.hanaU.pos.x - u.pos.x, F.hanaU.pos.z - u.pos.z) < 14 ? F.hanaU : null;
    // ⑤：団右衛門が遠い間は、行く手を塞ぐ者（三歩以内）だけ払って本人へ向かう。北の口に湧く後詰と九歩の輪で斬り合い続け、
    //   団右衛門に届かず八分止まって刻限が尽きた（11/10 クラウド係の流し：段5で 571→1080 秒）
    const reach = F.step === 5 && F.hanaU?.alive ? 3 : 9;
    // 畷や辻に着いても目標の隊が少し離れていれば、印の上で立ち止まらず迎えに行く。
    const seek = field && dist(u.pos, field) < fieldRadius ? fieldRadius : reach;
    // 12/23 15:40 UTC クラウド 樫井の持ち主（act bot 三本とも②の本人の討ち0）：②は bot が敵を一切見ずに退いていた。
    //   遊ぶ人は背に追いついた追手（本人へ向いた一組）を振り向いて払うので、②は四歩内に寄った敵だけ突く（bot だけ・?k1223k12b2=0 で前）
    const s2Back = F.step === 2 && !(typeof location !== 'undefined' && /[?&]k1223k12b2=0/.test(location.search));
    const e = F.step === 2 ? (s2Back ? b.army.nearestEnemy(u, 4, ok) : null) : (b.army.nearestEnemy(u, seek, ok) || H);
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    // 退く時や、討てない控えの将を外した時は、前の相手への注視も解いて行き先へ向く。
    if (p.lock) inp.e.add('KeyQ');
    inp.guardHold = false;
    // 家を横切る仮の行き先は作らず、兵と同じ角回りを goTo の moveWay で辿る。
    const t = this.missionPin(b) || LINE;
    goTo(p, inp, t.x, t.z, 2);
  },
};
// 陣立ての厚み（army_depth.js）・命懸けの戦場（lethal.js）・この戦の怖さ（殿が取り残される・家並みの乱戦）
k12_kashii.depth = DEPTH12;
k12_kashii.lethal = true;
// 12/12 14時 クラウド 樫井の持ち主（_k12_s1trace.mjs・描かず・bot の頭）：①で本人が畷（印）の四十〜二百m 東の野を百秒さまよい、塙・岡部の先手に一太刀も合わせなかった。
//   訳＝陣立ての厚みの鉄砲（豊臣の先手 1東 一 など）が三十m 先から代わる代わる本人を狙い、共通の鉄砲の避け足（playbot cover・survive）が
//   戦の頭より先に毎コマ横走りさせ続けた（戦の頭が呼ばれない間 25秒）。遊ぶ人は避けながらも印の畷へ向かう。
//   ①〜⑤で本人が印から二十五歩より外にいる間は、命が三割を割るまで戦の頭（印へ向かう）を先にする（?k12cover=old で前）
// 12/12 14:30 同（_k12_s1trace.mjs FROM=190）：③の始めに塙・淡輪の後続が村の辻の二百七十m 北（z−342）に出て一秒四・四m で歩き、
//   辻に着くまで本人が五十秒立つだけだった。後続は辻の百七十m 北（見通しの外の街道）から出し、団右衛門の「村へ押し込め」で駆け足（六・五・三十秒）で寄せる（?k12s3=old で前）
const K12_S3_OLD = typeof location !== 'undefined' && /[?&]k12s3=old/.test(location.search);
const K12_COVER_OLD = typeof location !== 'undefined' && /[?&]k12cover=old/.test(location.search);
const K12_WB_OFF = typeof location !== 'undefined' && /[?&]k1220k12wb=0(&|$)/.test(location.search);
Object.defineProperty(k12_kashii, 'botDefendsFort', { configurable: true, get() {
  if (K12_COVER_OLD) return false;
  const b = typeof window !== 'undefined' ? window.__game?.battle : null, F = b?.flags, u = b?.player?.u;
  // 12/20 00時 UTC クラウド 樫井の持ち主（21:10 の［未］：逆寄せの一波目が本人の十四〜三十三m に六十秒いても bot は波へ向かわず歩き続けた）：
  //   逆寄せの間は戦の頭（波の一番近い兵へ寄って突く）が呼ばれる前に、共通の鉄砲の避け足（陣立ての厚みの鉄砲）が毎コマ横走りさせていた。
  //   波が本人の四十m 内にいて命が三割より多い間は、戦の頭を先にする（bot の動きだけ。敵・傷・波は同じ・?k1220k12wb=0 で前）
  if (!K12_WB_OFF && b && b.def?.botBrain === k12_kashii.botBrain && u?.alive && !b.withdrawal && u.hp > u.maxHp * 0.3) {
    const W = b._k780j;
    if (W && !W.done && W.wave?.g?.units?.some((o) => o.alive && !o.fleeing && dist(o.pos, u.pos) < 40)) return true;
  }
  if (!b || b.def?.botBrain !== k12_kashii.botBrain || !u || !F || !(F.step >= 1 && F.step <= 5) || F.ending || b.withdrawal) return false;
  const q = k12_kashii.missionPin(b);
  return !!q && dist(u.pos, q) > 25;
} });
// 戦の頭の後の避け足（playbot の botNoCover）も同じ間は足さない（足すと印へ歩く足を横走りへ書き換え、東の野へ流れた）
k12_kashii.botNoCover = (b) => k12_kashii.botDefendsFort;
// 締めの新手は家の中や遠い田に現れず、北の街道から村へ寄せる。
// 街道から離れている時も、主人公に気付ける距離で戦場の内に置く。
// 12/12 19時 UTC クラウド 樫井の持ち主（写真 560・700秒「新手が目の前の野に湧く」・K830 目の前に敵が急に湧く）：出所は本人の北四十五m で、
//   北を向いて受ける本人の画面の真ん中に十八人が一度に現れていた。見えていれば同じ街道の上を北へ十m ずつ（九十五m まで）下げ、
//   それでも見えれば共通の画面の外の出所（k830WaveSpot）へ。?k1212wsee=0 で前
const K12_WSEE_OFF = typeof location !== 'undefined' && /[?&]k1212wsee=0\b/.test(location.search);
k12_kashii.k780WavePlace = (rt, p) => {
  const x = Math.max(-190 * WD, Math.min(190 * WD, p.x)), zc = (k) => Math.max(-200 * WD, Math.min(VILLAGE.z - 40, p.z - k));
  const S = rt._k780j, lg = (m) => S && (S.log || (S.log = [])).push(`${rt.t | 0}:${m}`);
  if (K12_WSEE_OFF || !seenSpot(rt, x, zc(45))) { lg('k12出45'); return { x, z: zc(45) }; }
  for (let k = 55; k <= 95; k += 10) { const z = zc(k); if (rt.world?.walkable?.(x, z) !== false && !seenSpot(rt, x, z)) { lg('k12出' + k); return { x, z }; } }
  const q = k830WaveSpot(rt, true);
  lg(q ? 'k12出外' : 'k12出見');
  return q || { x, z: zc(95) };
};
// 12/12 17時 UTC クラウド 樫井の持ち主（16:25 の［未］K804 通しが九〜十一分の訳）：逆寄せの始めに生きた本物の兵が五百余り（浅野の二陣・後備えなど陣立ての厚み）で
//   上限250の空きが無く、波は毎回最少の六人＝本人が十五〜二十秒で討ち八波で二百秒しか伸びない。逆寄せの始めに一度だけ、本人から百二十m より遠く画面の外の
//   名無しの兵（筋書きの隊・本陣・固定の備・本人の手勢・斬り合う者は外す）を三十人まで退かせ（despawn＝討ち取りに数えない）、波に空きを作る。味方の遠い厚みから先に（?k1212k12w=0 で前）
const K12_W_OFF = typeof location !== 'undefined' && /[?&]k1212k12w=0\b/.test(location.search);
const K12_OKA_OFF = typeof location !== 'undefined' && /[?&]k1212oka=0\b/.test(location.search);
const K12_N_OFF = typeof location !== 'undefined' && /[?&]k1212k12n=0\b/.test(location.search);
const K12_B_OFF = typeof location !== 'undefined' && /[?&]k1212k12b=0\b/.test(location.search);
const K12_SPR_OFF = typeof location !== 'undefined' && /[?&]k1212spr=0\b/.test(location.search);
const K12_G1_OFF = typeof location !== 'undefined' && /[?&]k1219k12g=0\b/.test(location.search);
const K12_WP_OFF = typeof location !== 'undefined' && /[?&]k1213k12wp=0\b/.test(location.search);
// 12/19 10:40 UTC クラウド 樫井の持ち主（act bot 1019 の一本：⑤の村の斬り合いで命が二割余りのまま逆寄せに入り、始まった同じ秒に『退』で締め 561秒＝十二分に届かず）：
//   逆寄せの始めに、段の変わり目の一息として本人の命を六割まで戻す（山中・木津川口と同じ手当て。波の数と刃は同じ・?k1219k12hp=0 で前）
const K12_HP_OFF = typeof location !== 'undefined' && /[?&]k1219k12hp=0\b/.test(location.search);
k12_kashii.k780Start = (rt) => {
  { const u = rt.player?.u; if (!K12_HP_OFF && u?.alive && u.maxHp) { const h0 = u.hp; u.hp = Math.max(u.hp, u.maxHp * 0.6); if (u.hp > h0 && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:k12息${Math.round(h0 / u.maxHp * 100)}`); } }
  const P = rt.player?.u?.pos; if (K12_W_OFF || !P || !rt.army?.despawn) return;
  const keep = new Set(Object.values(rt.flags || {}).filter((v) => v && v.units));
  const pick = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing) continue;
    const g = u.group; if (!g || g.isPlayerSquad || g.fixed || keep.has(g)) continue;
    if (!u.offscreen) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 120) continue;
    pick.push([u, (u.team === rt.player.u.team ? 1000 : 0) + d]);
  }
  pick.sort((a, b) => b[1] - a[1]);
  let freed = 0;
  for (const [u] of pick) { if (freed >= 30) break; rt.army.despawn(u); freed++; }
  if (freed && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:k12空${freed}`);
};
// 同じ回（_k12_wave の探り）：遠くを三十退かせても、逆寄せの始めに生きた兵がなお四百九十余り（陣立ての厚みの浅野の二陣〔軽い束・遠く画面の外〕）で、
//   共通の空きの数え（上限250−生きた兵の全部）では波は最少の六人のまま。百五十m 内でも四百四十九（本人は東の端 (200,−300) で豊臣の先手の厚みの中・百m 内二百十・六十m 内二十一）。
//   樫井では空きを本人の六十m 内（斬り合いの輪）の兵で数える。波は一度に一つで、始めに退かせた三十より少ない（十四〜三十）ので、本物の兵の総数は前より増えない
// 同じ回 18時：刃を浅くしても波は十〜二十五秒で崩れ、八波で 534〜600秒に締まった（bot 3本）→ 長篠 sune と同じく波の上限を上げる（十三分 END で締まるのは同じ）
if (!K12_B_OFF) k12_kashii.k780MaxWaves = 20;   // 十四では 637〜805秒（3本中2本が十二分に届かず）→ 二十（十三分 END で締まる）
// 12/25 23:08 UTC クラウド 樫井の持ち主（K804・act bot --mobile 2150：646秒で締まり十二分に届かなかった＝逆寄せの間に命が二割を切ると『退』で締まる）：
//   稲生・賤ヶ岳・道明寺・根来と同じ共通の口（def.k780Stay）で、十二分までは命の二割で締めない（逆寄せの間は命の下限二割で倒れない・?k1225k12st=0 で前）
if (!/[?&]k1225k12st=0\b/.test(globalThis.location?.search || '')) k12_kashii.k780Stay = true;
// 12/24 03:40 UTC クラウド 樫井の持ち主（main の act bot --mobile 0321：逆寄せ 570〜586秒の五波が続けて一人ずつ＝「送1:1」〜「送5:1」・本人の百〜百三十m 先。
//   共通の本物の兵の上限（K1270・既定150）が波を一人に削り、一人の波は次の見張りで「崩れた」と数えられて四秒ごとに次の一人が湧いた＝ちょびちょび湧く）：
//   波は十二人までは上限で削らない（上田・川田と同じ共通の口 def.k780CapKeep・k780_jikan.js。波の兵の数の書きは同じ・?k1224k12ck=0 で前）
if (!/[?&]k1224k12ck=0\b/.test(globalThis.location?.search || '')) k12_kashii.k780CapKeep = 12;
k12_kashii.k780Live = (rt, all) => {
  if (K12_W_OFF) return all;
  const P = rt.player.u.pos; let n = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy' && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 60) n++;
  // 12/12 19時 UTC クラウド 樫井の持ち主（_k12_wave 495〜615秒・本人が村の中 (-5,-60)）：村では本人の六十m 内が二百四十余り（上田・知近・亀田の備の厚み）で、
  //   波は二波目から最少の六人に戻っていた（17:45 の十八は本人が東の端の時）。六十m 内が上限に近い時だけ、画面の外（本人の後ろ・南）の名無しの味方
  //   （筋書きの隊・本人の手勢・斬り合う者は外す）を足りない分だけ退かせ（despawn＝討ち取りに数えない）、波十八の空きを作る。本物の兵の総数は増えない（?k1212k12n=0 で前）
  const want = n - (250 - 2 - 18);
  if (want > 0 && !K12_N_OFF && rt.army.despawn) {
    // 逆寄せの間は筋書きの段は済んでいる。上田・知近・亀田の備も、名無しで画面の外の者は退かせてよい（組に三人は残す・本人の手勢は外す）
    const tm = rt.player.u.team, pick = [];
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team !== tm || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing || u.target || !u.offscreen) continue;
      const g = u.group; if (!g || g.isPlayerSquad || g === rt.flags.mine || (g.count || 0) <= 3) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d >= 60) continue;
      pick.push([u, d]);
    }
    pick.sort((a, b) => b[1] - a[1]);
    let freed = 0;
    for (const [u] of pick) { if (freed >= want) break; if ((u.group.count || 0) <= 3) continue; rt.army.despawn(u); n--; freed++; }
    if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:k12近${n + freed}空${freed}`);   // 足りなければ波は小さいまま（見える兵は消さない）
  }
  // 17:33 重さ：波三十では斬り合いの輪（味方百と波三十）で 537秒に 78・68ms のコマ（_f19_hikkakari）→ 波は十八まで
  return Math.max(n, 250 - 2 - 18);
};
// 広い戦場で新手が古い出現位置を探し続けないよう、主人公のいる辺りへ寄せる。
k12_kashii.k780WaveTick = (rt, wave, dt) => {
  if (!K12_WP_OFF && wave.g && !wave._k12wp) { wave._k12wp = 1; wave.g.dmgMultPlayer = (wave.g.dmgMult ?? 1) * 0.4; }   // 12/13 01時（上の _hunters の訳）
  // 12/19 16:40 UTC クラウド 樫井の持ち主（act bot --mobile 1627：821秒 達成・討13 ★「十四分で十三人」。逆寄せ 413〜821秒の十二波で本人の討ち6・
  //   波は出て十五秒は「かかれ」前の歩み（一秒一・七m）で寄せ、本人の三十五〜五十m で上田・知近の備（追う間合い二十五m）に先に崩され、二十四m より内へ来なかった）：
  //   逆寄せの波は取って返して斬り込む新手なので、出てすぐ駆けて寄せ（かかれ済み）、上田・知近の追う間合いを十五m に縮めて本人の脇で受けさせる
  //   （波の数・強さ・味方の数は同じ・?k1219k12kk=0 で前）
  if (!K12_KK_OFF && wave.g && !wave.g._kkDone) wave.g._kkDone = true;
  // 12/19 17時 UTC クラウド 樫井の持ち主（1632・1635：波は本人の四〜二十一m まで来るが、逆寄せの中の本人の討ちは 3・3。脇の上田・知近が先に斬り崩していた）：
  //   波の兵は本人でない者からの傷を四割に（味方は斬り合い続けるが、波は本人の前まで持ちこたえる。本人の刃・波の数と強さは同じ・?k1219k12np=0 で前）
  if (!K12_NP_OFF && wave.g) {
    const A = rt.army;
    if (A && !A._k12np) {   // この戦の軍勢だけを包む（共通の部品は触らない）
      A._k12np = 1; const d0 = A.damage;
      A.damage = function (t, amount, src, opts) { if (t?._k12np && amount > 0 && !src?.isPlayer) amount *= t._k12np === 2 ? 0.12 : 0.4; return d0.call(this, t, amount, src, opts); };
    }
    for (const u of wave.g.units || []) u._k12np = 1;
  }
  wave.k12AimT = (wave.k12AimT || 0) - dt;
  if (wave.k12AimT > 0) return;
  wave.k12AimT = 3;
  const p = rt.player.u.pos;
  wave.g.anchor.x = p.x; wave.g.anchor.z = p.z;
  // 12/19 08:55 UTC クラウド 樫井の持ち主（act bot 0826 三本の二本：逆寄せの間 456〜521秒、亀田高綱の殿 九人が村の (−3,−61) で「行き先無し・着いて待つ」＝本人が波を受けているのに立っていた）：
  //   逆寄せの間は、手勢の残る殿を本人の南十m（村から五十m まで）へ寄せて波と斬り結ばせる（本人を囲む数・波の数は変えない・?k1219k12kw=0 で前）
  const F = rt.flags, K = F.kame;
  if (!K12_KW_OFF && K && !K._alone && K.units?.some((u) => u.alive && !u.gone) && !F.ending) {
    const tx = p.x, tz = p.z + 10, dx = tx - VILLAGE.x, dz = tz - VILLAGE.z, d = Math.hypot(dx, dz), k = d > 50 ? 50 / d : 1;
    K.order = 'attack'; K.anchor = { x: VILLAGE.x + dx * k, z: VILLAGE.z + dz * k }; K.seekRange = 40; K.aggro = 20;
  }
  // 12/19 11:00 UTC クラウド 樫井の持ち主（act bot 1044：逆寄せ 502〜797秒の二十波で本人の討ちは一人だけ。波は本人の北四十五m に出て、
  //   その辺り（村の北 z−120）で斬り合いに出ていた上田・知近の備に十五〜二十秒で崩され、本人の五十m 内へ一度も来なかった）：
  //   逆寄せの間は、上田・知近の備を本人の左右十二m・半歩後ろへ寄せ、追う間合いを二十五m に縮めて、波を本人と肩を並べて受けさせる
  //   （波の数・強さ・味方の数は同じ・?k1219k12uw=0 で前）
  if (!K12_UW_OFF && !F.ending) for (const [g, ox] of [[F.ueda, 12], [F.tomo, -12]]) {
    if (!g || g._alone || !g.units?.some((u) => u.alive && !u.gone)) continue;
    let a = { x: p.x + ox, z: p.z + 4 };
    if (rt.world?.walkable?.(a.x, a.z) === false) a = { x: p.x + ox * 0.5, z: p.z + 6 };
    g.order = 'attack'; g.focus = null; g.anchor = a; g.seekRange = K12_KK_OFF ? 25 : 15; g.aggro = Math.min(g.aggro || 16, 16);
    g.stay = false; g.keepMoveOrder = false; g.marching = false;
    for (const u of g.units) if (u.alive && !u.atk && u.target && Math.hypot(u.target.pos.x - p.x, u.target.pos.z - p.z) > 30) { u.target = null; u.aiT = 0; }
  }
};
const K12_NP_OFF = typeof location !== 'undefined' && /[?&]k1219k12np=0\b/.test(location.search);
// 12/20 04時 UTC クラウド 樫井の持ち主（act bot --mobile 0406：818秒 達成・討20 だが逆寄せ 550〜817秒の七波で本人の討ちは1。波は本人の三十八〜六十四m に留まり、
//   寄せる先（anchor）は本人でも、手前の上田・知近・亀田の組へ寄って斬り合っていた＝00:40 からの［未］「逆寄せの中の本人の討ちが少ない」）：
//   天王寺・河田・越前と同じ共通の口（k780_jikan の def.k780FocusMe）で、波の真ん中が本人の八十m 内に来たら、本人が波の四分の一を討つまでは寄せる的を本人に
//   （本人の五m 内に波の兵が五人より多い間は外す）。波の数・強さ・出所・刃は同じ・?k1220k12fm=0 で前
const K12_FM_OFF = typeof location !== 'undefined' && /[?&]k1220k12fm=0\b/.test(location.search);
k12_kashii.k780FocusMe = (rt, W) => {
  if (K12_FM_OFF || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  const pu = rt.player.u, P = pu.pos; let n = 0;
  // 0428：一波目二十五人が本人に寄り 584秒で命が二割を切って『退』（十二分に届かず）→ 本人の命が半分を割った間は寄せず、前の通り手前の味方と斬り合わせる（一息）
  if (pu.maxHp && pu.hp < pu.maxHp * 0.5) return false;
  // 樫井の波は本人の北四十五m（組の真ん中は五十五〜六十二m）に出るので、共通の「五十m 内に着いた」（W.arr）を待つと着く前に味方に崩された（0417）→ 真ん中が八十m 内なら寄せる
  if (W.arr == null) { const c = W.g.center?.(); if (!c || Math.hypot(c.x - P.x, c.z - P.z) > 80) return false; }
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  return true;
};
const K12_KK_OFF = typeof location !== 'undefined' && /[?&]k1219k12kk=0\b/.test(location.search);
const K12_UW_OFF = typeof location !== 'undefined' && /[?&]k1219k12uw=0\b/.test(location.search);
const K12_KW_OFF = typeof location !== 'undefined' && /[?&]k1219k12kw=0\b/.test(location.search);
k12_kashii.fearKind = { kind: '殿', note: '少ない殿で大勢を受け、退く', w: { losses: 1.3, iso: 1.5 }, line: '取り残されるぞ！' };
k12_kashii.sides = { a: { name: '浅野勢', mon: 'asano' }, b: { name: '塙・岡部の先手', mon: 'toyotomi' } };
// 12/05 17:55 UTC クラウド 樫井の持ち主（物差し⑥・史実）：写真で②（212秒）にもう「敵 1,061人」＝塙・淡輪の本隊が来る③の前に、敵が三分の一に見えて勝負が付いたように見えた（一人を七人・一戦で三百五十〜四百五十討つと五百〜零）。
//   史実の先手は名のある十二人と数百を討たれて崩れ、大坂へ退いた（全滅ではない）→ 敵は一人を三人、千二百を割らない（?k12force=old で前）
const K12_FORCE_OLD = typeof location !== 'undefined' && /[?&]k12force=old/.test(location.search);
const K12_MINE_OLD = typeof location !== 'undefined' && /[?&]k12mine=old/.test(location.search);
const K12_HN_OFF = typeof location !== 'undefined' && /[?&]k1226k12hn=0\b/.test(location.search);
const K12_HW_OFF = typeof location !== 'undefined' && /[?&]k1226k12hw=0\b/.test(location.search);
const K12_MF_OFF = typeof location !== 'undefined' && /[?&]k1226k12mf=0\b/.test(location.search);
const K12_DP_OFF = typeof location !== 'undefined' && /[?&]k1226k12dp=0\b/.test(location.search);   // 12/26 05:10 UTC 樫井の持ち主：?k1226k12dp=0 で続きの段の命四割の手当てを外す（前）
// 本人から殿（安松の八丁畷）へ向く単位の向き。殿の三十歩内まで来たら null（並んだ後は今まで通り脇に付く）
function k12Ahead(p) { const dx = YASU.x - p.x, dz = YASU.z + 4 - p.z, d = Math.hypot(dx, dz); return d > 30 ? { x: dx / d, z: dz / d } : null; }
const K12_MARCH_OLD = typeof location !== 'undefined' && /[?&]k12march=old/.test(location.search);
k12_kashii.force = (rt) => ({ a: Math.round(5000 - (rt.flags.ak || 0) * 5), a0: 5000, b: K12_FORCE_OLD ? Math.max(0, Math.round(3000 - (rt.flags.ek || 0) * 7)) : Math.max(1200, Math.round(3000 - (rt.flags.ek || 0) * 3)), b0: 3000 });
// 11/17 クラウド kaito2（K365）：味方の討死一人を二十人にすると、勝った浅野が 5,000 から 1,920 まで減って見えた（史実は浅野の損は少ない）。味方は一人を五人、敵は七人に   // 討った一人を十人に。先手は崩れて退き、零にはならない（遊んで敵が残るのに 0 と出た）
k12_kashii.date = () => '慶長二十年（1615）四月二十九日　朝';
// 12/05 06時 クラウド 樫井の持ち主（K582）：せっかち bot --mobile が三本に二本「飛ばせない台詞が長く続いた（25秒）」＝勝った後の締めの台詞と余韻。天王寺と同じく、勝って終わった後は戦後の札へ進める
k12_kashii.canSkip = (rt) => (rt.over && rt.flags.ending && rt.tracker.main === true ? '戦後の札へ進む' : !rt.flags.step && rt.t > 3 ? '下知まで待つ' : '');
k12_kashii.skip = (rt) => { if (rt.over && rt.flags.ending && rt.tracker.main === true) { rt.endT = 0; return; } for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k12_kashii.history = '慶長二十年（1615）四月、大坂城は堀を埋められて再び戦になった（夏の陣）。紀州の浅野長晟はおよそ五千で北上したが、大野治房の軍の先手を見つけて樫井まで退くと決め、亀田高綱を安松に殿として残した。二十九日の朝八時ごろ、塙団右衛門（直之）の手が熊野街道を寄せ、安松の八丁畷で戦が始まった。亀田は鉄砲で撃っては退き、敵を樫井の村へ引き寄せた。村の中で両軍が入り乱れ、上田宗箇・浅野知近らが加わる。岡部則綱は横から攻めたが退き、塙と淡輪重政ら名のある者十二人が討たれた。治房の本隊は貝塚から動かず、大坂へ引き上げた。のちに亀田と上田は団右衛門を討った手柄を争い、亀田は浅野家を去った。';
// kaito 12/11（kaito_play_1211.md 26・43「時代と家を考えて作る」・okashii_1000_tokugawa T113 史実）：この戦で討ち死にしていない将が「〇〇 討ち死に」と出ていた。
//   刃で倒れず手傷で退く（hist_survive.js の survives。数・強さは変えない）
// kaito 12/11（kaito_play_1211.md 5「始まる前なのに敵がいる」・15・okashii_1000_tokugawa T111「85秒で討たれる」T113）：布陣の埋め（fujin_fill.js）が
//   「岡部則綱の先手」三百を本人の出だしの五十九m 先に立て、立っているだけの本人が開戦三十七秒で討たれた（描かず：30秒 命50・37秒 命0。?fjfill=0 では90秒 命100）。
//   岡部は筋で後から東の口に出る（①の「岡部の先手」・④の「岡部則綱の隊」）ので、埋めには足さない
// 12/12 12時 クラウド 樫井の持ち主（_k12_hz.mjs で本人の七十歩内の敵を隊の名で数えた）：埋めの「大野治胤の備」三十人が本人の出だしの二十〜四十m に立ち、
//   ①の間ずっと戦わずに並んでいた（kaito 12/11 の5「始まる前なのに敵がいる」と同じ根）。治胤（道犬）は陣立ての表（k12/depth.js harutane）で貝塚の側の動かない備に既に居る
k12_kashii.fillSkip = [...(k12_kashii.fillSkip || []), '岡部則綱', '淡輪重政', '大野治胤'];   // 淡輪も筋で③の村の辻に出る（岡部を外すと同じ所に「淡輪重政の一陣」が立ち四十四秒で討たれた）
k12_kashii.survives = [...(k12_kashii.survives || []), '岡部則綱', '上田宗箇', '亀田高綱', '浅野長晟', '浅野知近'];
k12_kashii.bushou = [{ name: '塙団右衛門', g: /団右衛門/ }, { name: '岡部則綱', g: /則綱/ }, { name: '淡輪重政', g: /重政/ }];

const st = (n) => (rt) => (rt.flags.step ?? 0) >= n;
// 段の一覧も右上の①〜⑤と同じ字（負けの札・勝ちの札で言い替えない。十1）
STAGES.k12_kashii = STEP_TEXT.slice(1).map((s, k) => (k ? [s, st(k + 1)] : [s]));
// 倒す数（kaito 11/2 O）：段が進む判定と同じ数え方（stages.js）
KILLS.k12_kashii = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  if (F.step === 1) return cut(F.w1N, F.w1N - (F.w1S - sumN(F.hana1, F.oka1)), F.w1N * 0.5);
  if (F.step === 3) return cut(F.w3N, sumN(F.hana, F.awa), (F.w3N || 1) * 0.5);
  if (F.step === 4 && !F.okaBack) return cut(F.w4N, aliveN(F.oka), (F.w4N || 1) * 0.5);
  return null;
};

// K674（11/26 Sanae）：樫井の続きの段（tokugawa_more2.js・敵を軽く・休みを段ごとに）
import { moreSteps, MORE } from './tokugawa_more.js';
const K12_FROM_OFF = typeof location !== 'undefined' && /[?&]k1212k12from=0\b/.test(location.search);
moreSteps(k12_kashii, { ...MORE.k12_kashii,
  // 続きの段は本人の近くから出所を選ぶ。戦場の端では隊列の奥も内側に収める。
  // 12/12 19時 UTC クラウド 樫井の持ち主（act bot --mobile 1940 の424秒〔失〕「村の北の口に残った兵を払え」：本人が村の北 (7,−148) に命百のまま四十秒立ち、
  //   討0のまま K780 の「持ち場の務めを果たせず」で負けた。16:25 の (5,−140)「家の陰の鉄砲」も同じ所）：出所が村の家・塀の向こうや歩けない所に立つと、寄せが本人へ届かない。
  //   岩石城・一宮と同じく、本人から歩ける所・間に塀や家を挟まない所を向きを回して探す（段の数・敵の数・強さは同じ・?k1212k12from=0 で前）
  fromAt: (rt, p, dir) => {
    const cl = (x, z) => ({ x: Math.max(-205 * WD, Math.min(205 * WD, x)), z: Math.max(-205 * WD, Math.min(205 * WD, z)) });
    const q0 = cl(p.x + Math.sin(dir) * 40, p.z + Math.cos(dir) * 40);
    if (K12_FROM_OFF || !rt.world) return q0;
    const P = rt.player?.u?.pos || p, wk = (x, z) => rt.world.walkable?.(x, z) !== false, wb = rt.army?.wallBetween?.bind(rt.army);
    for (const r of [40, 32, 24]) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const q = cl(P.x + Math.sin(dir + da) * r, P.z + Math.cos(dir + da) * r);
      if (!wk(q.x, q.z)) continue;
      let ok = true;
      for (let j = 1; j < 10 && ok; j++) if (!wk(q.x + (P.x - q.x) * j / 10, q.z + (P.z - q.z) * j / 10)) ok = false;
      if (!ok) continue;
      try { if (wb && wb(P, -1, q)) continue; } catch (e) { continue; }
      return q;
    }
    return q0;
  },
});

export { k12_kashii };
export default k12_kashii;

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { hutK } from './props.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { needMe } from './need_cue.js';
// kaito 12/06・12/25：②（退く段）のほかは討つ段。印の上に立つだけ・味方が倒しただけでは、刻限が来ても進めない
const KIN = { 1: [YASU, 28], 3: [VILLAGE, 32], 4: [EAST, 20] };   // 討つ相手が尽きた時に本人が居るべき場と半径
jibunGate(k12_kashii, {
  fight: (rt, n) => n !== 2,
  ok: (rt, n) => rt.flags.jibunHit === n,
  gone: (rt, n) => {
    const F = rt.flags, at = KIN[n];
    if (!at || dist(rt.player.u.pos, at[0]) > at[1]) return false;
    return n === 1 ? !!(F.hana1 && F.oka1) && !sumN(F.hana1, F.oka1) : n === 3 ? !!(F.hana && F.awa) && !sumN(F.hana, F.awa) : !!(F.okaBack || okabeCleared(F));
  },
});
// 共通の知らせ（need_cue.js）：①③④で段が本人待ち（預かり中か、段の敵が尽きた）の時
k12_kashii.needCue = (rt, n, held, key) => {
  const F = rt.flags, at = KIN[n];
  if (!at) return;
  const a = n === 1 ? F.hana1 : n === 3 ? F.hana : F.oka, b = n === 1 ? F.oka1 : n === 3 ? F.awa : F.okaKiba;
  if (!a || n !== 4 && !b) return;
  const rest = n === 3 ? F.rest3 || [] : [];
  if (!held && !(n === 4 ? F.okaBack || okabeCleared(F) : !sumN(a, b, ...rest))) return;
  needMe(rt, key, at[0], n === 1 ? '安松の畷' : n === 3 ? '村の辻' : '東の口', n === 1 ? LINE : n === 3 ? EAST : VILLAGE, false, F.okaU).push(a, b, ...rest);
};
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k12_kashii, [['樫井', VILLAGE], ['安松', YASU], ['蟻通の松原', OKA_WAIT]]);
// 12/26 03:50 UTC クラウド 樫井の持ち主（act bot --mobile 描かず 0329・0334・0339・0344 の足跡・毎秒）：⑤の始めに印（団右衛門）が五十〜百m 先なのに、
//   本人は④の東の口の脇 (32〜42,-85〜-94) に速0 で三十〜四十五秒立った。戦の頭の行き先は本人の足元のまま・キー無し＝共通の首の長押し（一つ六秒で諦めて次の首）と
//   首へ歩く足が戦の頭より先に回り、首袋は四本とも0（取れずに時だけ使う）。k02 と同じ口で、段の印が二十五m より遠い間と、逆寄せの波が十八m 内に居る間は
//   首の長押しも首へ歩くのもしない（bot の手だけ・遊ぶ人と戦の作りは同じ・?k1226k12nh=0 で前）
if (!/[?&]k1226k12nh=0\b/.test(globalThis.location?.search || '')) {
  const k12PinFar = (b) => {
    const F = b.flags, P = b.player?.u?.pos; if (!P || !F || !(F.step >= 1 && F.step <= 5) || F.ending) return false;
    const q = k12_kashii.missionPin(b); return !!q && Math.hypot(q.x - P.x, q.z - P.z) > 25;
  };
  const k12WaveNear = (b) => {
    const j = b._k780j, g = j && !j.done && j.wave?.g, P = b.player?.u?.pos; if (!g || !P) return false;
    for (const o of g.units) if (o.alive && !o.fleeing && !o.downed && Math.abs(o.pos.x - P.x) < 18 && Math.abs(o.pos.z - P.z) < 18) return true;
    return false;
  };
  k12_kashii.botNoHeadWalk = (b) => k12PinFar(b) || k12WaveNear(b);
  k12_kashii.botNoHeadHold = (b) => k12PinFar(b) || k12WaveNear(b);
}
