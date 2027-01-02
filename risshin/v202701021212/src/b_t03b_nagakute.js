import { REALCAP_Q } from './device_tier.js';
// ======================================================================
// 豊臣編　小牧・長久手 二（長久手の戦い・天正十二年四月九日）。調べは docs/battle_refs/t03_komaki.md。
// 小牧の対陣（b_t03_komaki.js）の続き。AR の 2（kaito 11/3）：三河中入りの羽柴秀次隊が白山林で襲われ、
// 堀秀政が檜ヶ根で押し返して退き、仏ヶ根で池田恒興・元助・森長可が家康の勢に押し包まれて討たれる。羽柴方には非常に苦しい戦。
// 天正十二年の秀次はまだ三好信吉（孫七郎）と名乗る（十4）。画面の名と台詞は「三好信吉」「信吉様」。
// ①白山林：朝飯の最中（鍋の火・腰を下ろした兵）、東の後ろと北の横から挟まれる。信吉様の陣の前で寄せる徳川勢を押し返す
// ②信吉様と西の檜ヶ根の堀秀政様の陣まで走る（連れた兵も駆け足で付いて来る。着けばすぐ③）
// ③檜ヶ根の丘で、坂を登る榊原の手を通さない（堀の鉄砲が撃つ。柵は史料に無いので置かない・battle_learn 七）
// ④御旗山に家康の金扇の馬印が立ち、堀様は退く。南の仏ヶ根の森長可様の鶴丸の旗まで走る
// ⑤仏ヶ根の森長可様の旗の前で、東の井伊の赤備えを食い止める。北東の御旗山から家康の旗本の先手、東から水野の鉄砲も寄せ、挟まれる。森・池田父子が討たれる
// ⑥西の細ヶ根の堀秀政様の旗まで退く（赤備えが後ろと横から追う）
// 負け：堀の陣を破られる・刻限・自分の深手。連れた兵が討たれても負けにしない（十一1）。目標の場所へ着く前は時間だけで達成にしない。
// 家康と信雄は④から御旗山（香流川の南の低い丘）の本陣。金扇の馬印の下、陣幕の床几に座り、旗本に守られ前に出ない（AR の 3・AV の 7）。
// 名のある敵の将（大須賀康高・榊原康政・水野忠重・丹羽氏次・井伊直政）は馬上で旗本の組に囲まれ、先手の後ろに控える（討てない・AR の 4）。
// 向き：西（−x）が退く道、東（+x）が白山林、中ほどの丘が檜ヶ根、南（+z）が仏ヶ根・長久手。間隔は縮めた復元。行き先は段ごとに固定（AW の 3）。
// 地形：国土地理院の標高（asset_dem_nagakute.js）の尾根と谷を、道と戦う床から離れた所へ足す。
// ======================================================================
import { k708Shoot } from './k708_real_death.js';   // K516 12/24：討死の台詞の前に本物の一撃を打ち直す
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('t03b_nagakute');   // K834 共通の倍（field_wide.js）
const K1756B6 = !/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '');   // 12/29 K1756-102 長久手の戦ごとの文句（番所・二人目の森長可・守りの秒・丘の形）
import { demDetail } from './dem.js';
import { enemyGroup, allyGroup, gauss, prewarmLooks } from './bhelp.js';
import { jikanOn, jikanPin } from './k780_jikan.js';
import { distToPolyline } from './world.js';
import { nabe, umajirushi, nobori, jinCamp } from './props.js';
import { slopeLitter, contactLitter } from './army_ground.js';
import { sfx } from './audio.js';
import { withGuard } from './toyo_bot.js';
import { STAGES } from './stages.js';
import { KIT } from './b_nagashinojo.js';
import { TOKU, fl, dressT, foeKnot, live, aliveN, dist, walls } from './b_t03_komaki.js';
// 15分の段（kaito 11/8 夜 docs/toyo15_plan_1108.md）：段の中身は t03b_nagakute/ に
import * as March from './t03b_nagakute/march.js';
import { isTouch as TOUCH } from './touch.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { chargeFujinBlocks } from './mass_charge.js';   // K467：布陣の太い塊を一度に寄せる（cloud-47 の形・cloud-27 の部品）
import { sideGuard } from './guard_refill.js';   // 深手で囲まれたら近くの味方の組が横へ（設楽原の shGuard の共通形）
import * as Ikeda from './t03b_nagakute/ikeda.js';
import * as Retreat from './t03b_nagakute/retreat.js';
import { readCheckpoint } from './battle_checkpoint.js';   // 12/26 ⑭：続ける時に保存の時の段を読む（下の tsu2Catch）
import { k1345WarmSteps, k1345WarmLate } from './k1345_buhin.js';   // 12/24 K697 の写しの作り置き
import { T03B_DEPTH } from './t03b_nagakute/depth.js';
import { isEn, addEn } from './i18n.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { headGroupTick } from './head_group.js';   // 11/21：本人の前に討てる組頭の小組
import { inFrameSpot } from './spawn_sight.js';   // 12/25 kaito 一番の禁止：映っている兵は外さない
// 12/25 23時 UTC クラウド 長久手の持ち主（全アカウントの一番の禁止「映っている兵が近づくと消える」）：描かずの見張り _t03b_despvis.mjs で、
//   枠の上限を空ける外し（trimCap・freeFar）と段の替わり目の片付けが、画面の枠の中・霧の手前の兵を消していた（60秒 秀次の陣の北の備 一の味方 4人を七十五m・
//   112秒 榊原の手を百五十m）。共通の despawn は敵の九十m 内だけ退く者に替えるので、味方と九十m より先の敵は映ったまま消えた。
//   枠の中の兵は外さず、上限の外しは次の兵（枠の外）へ回す。一度きりの片付けは、枠の外へ出てから外す（一秒ごとに見直す）。?nt1225fv=0 で前
const NT1225FV = !/[?&]nt1225fv=0(&|$)/.test(globalThis.location?.search || '');
const ntSeen = (rt, u) => NT1225FV && !(u.team === 1 && rt.camera && Math.hypot(u.pos.x - rt.camera.position.x, u.pos.z - rt.camera.position.z) < 90) && inFrameSpot(rt, u.pos.x, u.pos.z, 2);
function ntDespawn(rt, u) { if (!u || u.gone) return false; if (u.alive && ntSeen(rt, u)) return false; rt.army.despawn(u); return true; }
function ntLater(rt, u) {   // 待たせる敵は退く者（共通の k153Leave＝狙われず本人から離れて走る）に替えて、段の寄せに加わらせない
  if (ntDespawn(rt, u) || !u || u.gone) return;
  if (u.team === 1 && !u._k153Leave && rt.army.k153Leave) rt.army.k153Leave(u);
  (rt.flags._ntPend || (rt.flags._ntPend = [])).push(u);
}
function ntTick(rt, dt) {
  const F = rt.flags, L = F._ntPend; if (!L || !L.length || (F._ntT = (F._ntT || 0) - dt) > 0) return; F._ntT = 1;
  F._ntPend = L.filter((u) => u.alive && !u.gone && !ntDespawn(rt, u));
}
// K516 英語版：英語の時だけ長久手の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_nagakute.js').then((m) => addEn(m.default)).catch(() => {});

// 通常の深手による終戦も、戦の側の敗北と同じく予約を止める。
// 11/21 cloud-06（act bot「自分のすぐそばの敵が6秒以上なにもしない」）：三歩半の内で狙いの無い敵（手傷で下がる者・鉄砲弓は除く）は、塀を挟まなければ本人へ打ちかかる
//   （一宮・桶狭間と同じ形。敵の数・刃は変えない）
function wakeBeside(rt) {
  const F = rt.flags; if ((F._wakeAt || 0) > rt.t) return; F._wakeAt = rt.t + 0.5;
  const P = rt.player?.u; if (!P?.alive || P.noTarget) return;
  const us = rt.army.units; // 12/01 K738：番号読みに（同じ順・同じ答え）
  for (let i = 0; i < us.length; i++) { const u = us[i];
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.woundOut || u.noTarget || u.target || u.civ || u.isStruct || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
    if (Math.abs(u.pos.x - P.pos.x) > 3.6 || Math.abs(u.pos.z - P.pos.z) > 3.6) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
  }
}
const stopped = (rt) => !!(rt.flags.ending || rt.over || rt.player?.u?.alive === false);

const XW = 158 * WD, ZN = -120 * WD, ZS = 120 * WD;
const ROAD = [[156 * WD, -30 * WD], [112 * WD, -26 * WD], [64 * WD, -18 * WD], [12 * WD, -10 * WD], [-50 * WD, -14 * WD], [-110 * WD, -18 * WD], [-156 * WD, -22 * WD]];
const SOUTH = [[12 * WD, -10 * WD], [24 * WD, 30 * WD], [34 * WD, 72 * WD]];       // 檜ヶ根から仏ヶ根へ下る道
const CAMP = { x: 112 * WD, z: -26 * WD };                     // 白山林の秀次の陣
const HINOKI = { x: 12 * WD, z: -10 * WD };                    // 檜ヶ根（堀秀政の陣）
const HIDE_STOP = { x: -2 * WD, z: -14 * WD };                 // 秀次が堀隊の後ろで息をつく所
const HOTOKE = { x: 34 * WD, z: 76 * WD };                     // 仏ヶ根（池田・森の陣）
const EXIT = { x: -130 * WD, z: -20 * WD };                    // 細ヶ根の堀秀政の殿
const HONJIN = { x: 82 * WD, z: 50 * WD };                     // 御旗山（富士ヶ根）の家康・信雄の本陣。檜ヶ根と仏ヶ根の間へ割り込んだ低い丘（battle_learn 四）
// 香流川：檜ヶ根・色金山の側（北）と、御旗山・仏ヶ根の側（南）を分ける小さな川。谷の底を流れ、岸は坂（八3）
const KANAREGAWA = [[160 * WD, 30 * WD], [96 * WD, 26 * WD], [50 * WD, 21 * WD], [20 * WD, 20 * WD], [-40 * WD, 25 * WD], [-100 * WD, 21 * WD], [-160 * WD, 27 * WD]];
// 仏ヶ根の西の低い田（長久手の谷あいの田。畦で区切る）
function paddy0(x, z) {
  if (x < -96 * WD || x > -18 * WD || z < 50 * WD || z > 108 * WD) return 0;
  const ex = Math.abs(x - Math.round(x / 22) * 22), ez = Math.abs(z - Math.round(z / 18) * 18);
  return Math.max(0, Math.min(1, (Math.min(ex, ez) - 1.1) / 0.8)) * 0.7;
}
const paddy = (x, z) => paddy0(x / WD, z / WD);   // K834 広い戦場：田は引き伸ばす
const REAL_CAP = Math.min(236, REALCAP_Q || Infinity);   // ?realcap（device_tier.js）
// 本陣の三十二人も動きと当たり判定を持つ本物の兵。増援の枠から除くと二百六十八人まで増える。
// 記憶4GB 以下の携帯（K564）では寄せの前に外す目安を記憶の予算に下げる（外せなくても寄せは REAL_CAP まで出す）
const memCap = () => (TOUCH && MEM_BUDGET.real ? Math.min(REAL_CAP, MEM_BUDGET.real) : REAL_CAP);
// 11/28 12:20 UTC クラウド 長久手の持ち主（K564）：mem=3 の spawn の記録で 340秒 185〜188（予算180）。将の旗本・本陣の旗本は一コマ二人ずつ組み立てる（queueSpawn）ので、
//   出す前の数えにまだ生まれていない兵が入らず、外した後に残りが生まれて越えた。組み立て待ちの兵（pendingSpawn）も数える
const activeMen = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && !u.isStruct && u.type !== 'porter' ? 1 : 0), rt.army.pendingSpawn || 0);
const TIME_UP = 1500;   // 15分の構成（11/8 夜）で刻限を延ばした
// 11/18 K358：⑥の退きは百五十秒だと、細ヶ根に着いてから二分ほど追手を待って立つだけだった（指示書は四十秒・描かずの通し 600〜711秒）
const RETREAT_T = 50;   // 11/18 K365 iMac n-k15：100→70秒（細ヶ根で追手を待つ間が長い）／11/19 クラウド 長久手の持ち主：一戦 8〜9分→ 70→50秒（act bot 515秒の回で退く段が75秒・討ち取り0）
// 井伊の赤備え：朱の具足と、赤地に井桁の旗（ii）
// 11/8 critic60（八1・九6「つるつるの橙色のおもちゃの人形。陣笠も胴も同じ一色」）：胴は深い朱漆、小袖は煤けた茶、威は明るい緋で段を分ける
const AKA = { armor: 0x641610, cloth: 0x3a2a22, lace: 0x9a2e20, flag: 'ii' };
// 榊原・水野の旗（その家の紋）
const SAKA = { ...TOKU, flag: 'sakakibara' }, MIZU = { ...TOKU, flag: 'mizuno' };
const W = -Math.PI / 2, E = Math.PI / 2;   // 西向き・東向き

// 本陣の陣幕の前を囲む旗本。動かず、討てない（壁の外なので数えない）
const K1212HJ = !/[?&]k1212hj=0(&|$)/.test(globalThis.location?.search || '');
const K1213WQ = !/[?&]k1213wq=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 22:20 UTC クラウド 長久手の持ち主（重さ・_f19_hikkakari 描かず）：段4の始めの一コマ 87ms（本陣の幕と陣の者 27ms＋仏ヶ根の三隊と幟十二本）→本陣の幕と幟を別のコマへ。?k1212hj2=0 で前
const K1212HJ2 = !/[?&]k1212hj2=0(&|$)/.test(globalThis.location?.search || '');
const K1212HJ3 = !/[?&]k1212hj3=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 23:10 UTC 仏ヶ根の三隊を一コマ一隊ずつ
function campGuard(rt, at, facing, name, flag, n, faction, lord) {
  // 11/28 07:30 UTC クラウド 長久手の持ち主（K564）：記憶3GB の携帯（予算180）で仏ヶ根の本戦に191まで越えた（mem=3 の描かずの数え 320秒）。討てない本陣の旗本は外しの手が届かないので、
  //   記憶3GB 以下の携帯だけ旗本の兵を予算の割り（180/236）に減らす。将と旗は残す。記憶の多い端末とパソコンは今まで通り
  if (memCap() < 190) n = Math.max(4, Math.round(n * memCap() / REAL_CAP));
  const list = [...(lord ? [{ type: 'busho', n: 1, o: { name: lord, keep: true } }] : []), { type: 'samurai', n: Math.round(n * 0.45), o: { keep: true } }, { type: 'ashigaru', n: Math.round(n * 0.35), o: { flagScale: 1, keep: true } }, { type: 'gun', n: Math.round(n * 0.2), o: { keep: true } }];
  // 11/27 K582 cloud-06：本陣の旗本は将だけすぐ作り、兵は一コマ二人（段替わりに四隊・75人を一コマで作り 400ms 止まった）。討てない印はそろってからも付け直す
  const guardAll = (q) => { for (const u of q.units) { u.invuln = true; u.noTarget = true; if (lord && u.name === lord) { u.mustLive = true; u._crouch = true; u._nest = true; u.backSayT = Infinity; } } };
  const g = enemyGroup(rt, { name, anchor: { ...at }, facing, width: 10, formation: 'line', aggro: 3, seekRange: 6, order: 'hold', fixed: true, noRout: true, morale: 99, faction, queue: 'rest', noRetinue: true, onFull: (q) => guardAll(q) },
    dressT(fl(list, flag)));
  g.honjin = true;
  guardAll(g);
  return g;
}

// 水野の鉄砲組の一人の居場所（森長可を撃つ音の出所）
function F_GUN_U(rt) {
  const g = rt.flags.mizunoGun;
  return (g && g.units.find((q) => q.alive && !q.gone && q.type === 'gun')) || null;
}

let nkDem = null, heightDem = null, heightFixed = false;
BATTLE_ASSETS.t03b_nagakute = Object.freeze([...assetsForBattle(''), 'dem_nagakute']);
useTerrain('dem_nagakute', (data) => { nkDem = data; heightDem = null; heightFixed = false; });
function heightBase(x, z) {
  const ux = x / WD, uz = z / WD;   // K834 広い戦場：自然の起伏は前の座標で測って引き伸ばす
  let h = 1.6 * Math.sin(ux * 0.021 + 0.4) * Math.cos(uz * 0.018 - 0.3) + 0.9 * Math.sin(ux * 0.07 - uz * 0.05);
  h += 5 * gauss(ux, uz, 128, -40, 2600);                       // 白山林の丘
  h += (K1756B6 ? 9.5 : 6.5) * gauss(ux, uz, HINOKI.x / WD + 6, HINOKI.z / WD - 6, 1500);   // 檜ヶ根（K1756-102「平らな草の野」）
  h += 4 * gauss(ux, uz, -60, -70, 3800);                       // 色金山の方の高み
  h += (K1756B6 ? 6 : 3) * gauss(ux, uz, HOTOKE.x / WD - 6, HOTOKE.z / WD + 4, 900);      // 仏ヶ根
  h += 7 * gauss(ux, uz, HONJIN.x / WD, HONJIN.z / WD + 8, 700);          // 御旗山（家康の本陣）
  h -= 2 * gauss(ux, uz, 70, 80, 3000);                         // 長久手の低地
  const kd = distToPolyline(x, z, KANAREGAWA) / WD;
  h -= 1.6 * Math.exp(-kd * kd / 160);                        // 香流川の谷（岸は坂）
  return h;
}
function height(x, z) {
  if (!heightFixed) { heightFixed = true; heightDem = nkDem; }
  let h = heightBase(x, z);
  if (heightDem) {
    const away = Math.max(0, Math.min(1, (Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, SOUTH), dist({ x, z }, HOTOKE) - 16, distToPolyline(x, z, KANAREGAWA) - 6) - 18) / 16));
    if (away > 0 && z < ZS) h += away * demDetail(heightDem, x / WD, z / WD, { xy: 8, win: 80, scale: 0.35 });
  }
  return h;
}

const K1211T = !/[?&]k1211t=0(&|$)/.test(globalThis.location?.search || '');
const K1212S2 = !/[?&]k1212s2=0(&|$)/.test(globalThis.location?.search || '');
const K1212BN5 = !/[?&]k1212bn5=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 17:45 ①番所の床を0.3に（守りと加勢の本人への刃と合わせて）
// 12/12 17:50 UTC クラウド 長久手の持ち主：act bot --mobile 1737 の六遊びとも②〜④（200〜330秒）で大須賀・榊原・水野の手に囲まれ倒れた（受けた傷 300〜500・一太刀の床 15〜27 が続く）。
//   深手の間の和らげ（0.45→0.3・0.6→0.4）を命が半分を切ってからでなく六割五分を切った時から掛け、八割五分へ戻るまで続ける。数・寄せは同じ。?k1212lw=0 で前
const K1212LW = !/[?&]k1212lw=0(&|$)/.test(globalThis.location?.search || '');
const K1212S4 = !/[?&]k1212s4=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 16:45 ④の深手の間の和らげ
const K1219S1C = !/[?&]k1219s1c=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 09:20 ②白山林の深手の間、布陣の備は本人に群がらない
const TRY1 = /[?&]try=1(&|$)/.test(globalThis.location?.search || '');
// 12/24 14時 UTC クラウド 長久手の持ち主（act bot --mobile 1411-2 の641秒 倒れ★★：続きの段 細ヶ根の道 (−159,19) で榊原の手に囲まれ、命半分を切っても侍17・足軽14 の一太刀が続き 55→0 を十秒。
//   ①②④の深手の間の和らげ〔0.45→0.3・0.6→0.4・倍無し→三分の二〕が続きの段に無く、床も 0.45 のままだった）→続きの段（k652m）の間も同じ和らげと床 0.25 を入れる（数・寄せ・味方への刃は同じ）。?k1224mo=0 で前
const K1224MO = !/[?&]k1224mo=0(&|$)/.test(globalThis.location?.search || '');
const K1223RN = !/[?&]k1223rn=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 22:55 ③の走る段でも、深手の間は布陣の備が本人に群がらない（下の K1219S1C）
const K1224S2E = !/[?&]k1224s2e=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 17時 ③の走る段の入り十五秒は、命八割五分を切っていれば布陣の備が本人に群がらない（下の K1219S1C）
const K1225S3C = !/[?&]k1225s3c=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 18時 段3（檜ヶ根）も、命が七割を切った間は段の寄せでない布陣の備（織田信雄の備・徳川の北東の備など）が本人に群がらない（下の K1219S1C）
const K1226MN = !/[?&]k1226mn=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 03時 長久手の持ち主（物差し⑥の残り③「走る段で本人が野に一人」）：連れた兵（信吉隊の足軽十七）が 200秒までに一人残らず居なくなり、②の走る段に付いて来る兵が居なかった。根＝十七のうち十二は 123秒に枠を空ける外し（freeFar・本人から九十m 外の名の無い味方）で外されていた（本人が先に駆け、連れが後ろ百m に居た間）（別の遊びでは 88秒に枠の上限の外し 1087 行で五人）→連れた兵は freeFar と枠の上限の外しで外さない。残る五も①の斬り合いで討たれ尽くすので、②の走る段を終えるまで連れた兵の受ける傷を三割五分に（数・刃・敵は同じ）
const K1226MC = !/[?&]k1226mc=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 04時 長久手の持ち主（K1226MN の続き）：走る段で連れが本人の六十七〜九十四m 後ろ＝共通の歩み（marchPace の徒 3.6 の頭打ち・u.run 4.5 前後）で要も兵も追いつけなかった。走る段の間だけ要の上限を 6.2（footRunCap）・兵の駆けを 6.5（u._catchRun・小谷と同じ）に上げる（下の連れた兵）
const K1226SG = !/[?&]k1226sg=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 06時 長久手の持ち主（K1226MC の続き・描かずの見張り _t03b_menprobe.mjs）：走る段で連れの要が毎秒 1.6〜2.4m しか進まず（速さ 6.2 なのに）0〜36秒で本人の八十五m 後ろ。根＝本人が六m 動くたびに行き先を替え、替えるたびに合図の待ち（army_signals.js 0.95秒）が入り、要が四分の三の間止まっていた→連れが移動のまま行き先だけ替わる時は合図を待たない（号令が替わる時は今まで通り）
const K1226NE = !/[?&]k1226ne=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 06時 長久手の持ち主（K1226SG の続き・_t03b_menprobe.mjs）：SG で要は本人に付いたが、①の道で番所の敵へ連れの兵が一人ずつ足を止め（狙い 9〜16人）、本人が駆け去った後 31〜90秒の間 本人の四十五〜七十五m 後ろに残った→走る段で本人が駆けていて（毎秒二m 超）連れの中ほどが八m より離れた間だけ、連れは自分から寄せず鉄砲も撃たない（g.noEngage・g.fire=false。二m 内の敵とは打ち合う・本人が止まれば前のとおり）
const K1226S1 = !/[?&]k1226s1=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 06時半 長久手の持ち主（K1226NE の続き・_t03b_menprobe.mjs）：段1（白山林）で本人が南西へ四十m 駆けると、連れの要は毎秒一m ほどしか寄らず（徒の頭打ち 3.6 と遅れ待ち）二十五秒ほど本人の四十〜五十八m 後ろ→段1 も連れの中ほどが本人から二十五m より離れた間だけ K1226MC の駆け（要 6.2・兵 6.5）で寄る（斬り合いの決まりは前のまま）
const K1226SB = !/[?&]k1226sb=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 08時 長久手の持ち主（K1226S1 の残り「白山林に残る五人は最大六十五m」・_t03b_menprobe の跡）：段1 で本人が駆けた後、元の斬り合いの所 (235,20) に連れの五〜六人が狙い（二十五〜四十五m 先の敵）を持ったまま足を止め、本人の七十m 後ろに残った→段1 も本人の三十m より遠い連れは狙いを捨てて本人のそばへ駆け、離れている間は討たれない（走る段と同じ・?k1226sb=0 で前）
const K1226PG = !/[?&]k1226pg=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 長久手の持ち主（物差し⑥の写真 230秒）：天正十二年四月九日（今の暦で五月の半ば）の尾張の野が、斑の地肌（patchyGround）で一面の土と小石に見えた＝斑を外して若草の野に。?k1226pg=0 で前
const K1225G3 = !/[?&]k1225g3=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 19時 段3（檜ヶ根）も、命が半分を切った間は八m より遠い鉄砲・矢の傷を半分に（下の K1224GS。act bot --mobile 1859 の302秒の倒れ＝(41,−11) で榊原康政の手の鉄砲 13〜16m に命30→0 を十二秒）
const K1224IK = !/[?&]k1224ik=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 21時 ⑤を出たら井伊の物頭は本人を追い回さず刃 0.35・5.5 と⑥も深手の床 0.25（下の K1224IK）
const K1224S2D = !/[?&]k1224s2d=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 21時 ③の走る段で命三割五分を切った間は『の手・の旗本』の本人への刃を六割に（下の K1224S2D）
const K1219KW = !/[?&]k1219kw=0(&|$)/.test(globalThis.location?.search || '');
const K1212MONO = !/[?&]k1212ban=0(&|$)/.test(globalThis.location?.search || '');
const STAGE_TEXT = ['',
  '白山林で信吉様の陣を守る',
  '信吉様と西の檜ヶ根の堀様の陣へ走る',
  '檜ヶ根の丘で榊原の手を通さない',
  '仏ヶ根の森長可様の旗まで走る',   // 11/18 K358：⑤と同じ字だった（journey の三）
  '南の仏ヶ根で井伊の赤備えを食い止める',
  '西の細ヶ根の堀様の旗まで退く'];
// 15分の段で足した段（①の前の行軍・⑤の後の池田勝入の救い）
const BAN_TEXT = '三河への道で徳川方の番所を焼く', IKE_TEXT = '仏ヶ根の池田勝入様の旗本へ駆けつける';
// 11/18 15:59 定時の act bot（477秒★1×2「崩れた部隊が、また戦っている」池田恒興の旗本）：旗本は noRout なので崩れても兵が相手を持ったまま斬り合う。
//   崩した時に名の無い兵の相手を外して背を向けさせる（木津川口 b_k08 と同じ形）
// 崩れた組（本人の組を除く・敵味方とも）は、兵を毎コマ背を向けたままにする（update と lateUpdate の両方で）
const routHold = (rt) => { for (const g of rt.army.groups) if (g && g.routed && !g.isPlayerSquad && g.units) for (const u of g.units) if (u.alive && !u.gone && !u.isPlayer && (!u.fleeing || u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; } };
const routOff = (g) => { for (const u of g.units) if (u.alive && !u.name && !u.invuln && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; } };
const textOf = (n) => (n === 0.5 ? BAN_TEXT : n === 5.5 ? IKE_TEXT : STAGE_TEXT[n]);
// 段ごとの行き先（固定。人の動きに付いて動かさない・AW の 3）
// 仏ヶ根は森と元助の間。将が持ち場から八歩動いても、到着範囲の全体が両者の三十五歩以内に収まる。
// 森の北で到着扱いにすると、印が消えたまま元助の最期を待ち続ける位置ができる。
const GOAL = [null, { x: CAMP.x - 6, z: CAMP.z + 2 }, HIDE_STOP, { x: HINOKI.x + 12, z: HINOKI.z }, { x: HOTOKE.x + 6, z: HOTOKE.z + 8 }, { x: HOTOKE.x + 6, z: HOTOKE.z + 8 }, EXIT];
// 到着と印を消す距離をそろえる。細ヶ根は退き切ったと認める距離に合わせる。
// 細ヶ根では旗の周りの味方や追手に押され、十六歩の境で進めないことがある。
const GOAL_R = [0, 14, 14, 14, 12, 12, 20];
const goalOf = (n) => (n === 0.5 ? March.BANSHO : n === 5.5 ? Ikeda.at(null, HOTOKE) : GOAL[n]);
const goalR = (n) => (n === 0.5 ? 14 : n === 5.5 ? 20 : GOAL_R[n]);
const PIN = { x: 0, z: 0, r: 8, hide: 6, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

const t03b_nagakute = {
  // 12/11 kaito_play_1211 の5・19「始まる前の敵・任務と中身の不一致」：①番所を焼く間（白山林の奇襲の前）に、布陣の表の徳川の備（水野の一の備・信雄の本陣の備・徳川の東南/北東の備 ほか）が
  //   番所の三十〜五十m に立って本人を囲んでいた（描かず・携帯の道 92〜154秒：番所の守り十人の所に敵 38 人・「家康の兵はおらなんだな」の台詞と合わない）。
  //   徳川の行は奇襲（段1）が始まるまで出さない（fujin_place.js の fujinRowHold）。水野・大須賀の陣立ての備も同じ（depth.js late1211・下の stage）。?k1211t=0 で前
  //   12/11 同（30・31「味方が少なく自分一人が残る」）：②白山林の間、陣と番所の間・陣の南（本人の道）に立つ三行（徳川の南の備・信雄の本陣の備・水野の一の備＝携帯で六十人余り）が
  //   筋書きの寄せ（大須賀・丹羽・井伊の先手）に重なり、上限 250 の内で敵 165〜195・味方 3〜40 になっていた（味方は遠い者から外される）。この三行は③（檜ヶ根へ走る）まで出さない
  fujinRowHold: (rt, r) => K1211T && r.side === 1 && ((rt.flags.stage || 0) < 1 || (rt.flags.stage || 0) < 3 && /^ngT(7|9|10)$/.test(r.key || '')),
  // 11/19 係 army-08（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す＝筋書きの新手の空きは前と同じ。携帯は今まで
  realCap: TOUCH ? 250 : 250 + fujinRealN('t03b_nagakute'),
  // 11/28 09:50 UTC クラウド 長久手の持ち主（K564）：mem=4 の毎コマの数えで③檜ヶ根の 221秒 230（予算205）。共通の新手は予算いっぱいまで足すので、寄せの後に越えた。記憶の少ない携帯だけ新手の上限を予算の二十五人下に
  reserveCap: memCap() < REAL_CAP ? memCap() - 25 : undefined,
  // 11/28 11:25 UTC クラウド 長久手の持ち主（K564）：mem=4 の毎コマの数えで 27秒 207（予算205）。広い戦場（wide_field.js）の「大須賀康高の備」十五人が、上限を 236 で見て 192 の上に立った。
  //   記憶4GB 以下の携帯だけ、立てた後も予算の十人下に収まる時だけ広い戦場の行を立てる。記憶の多い端末とパソコンは今まで通り
  wideRowOk: (rt, r) => !(K1211T && r && r.team === 1 - (rt.player?.u?.team ?? 0) && (rt.flags.stage || 0) < 1) && !(memCap() < REAL_CAP && activeMen(rt) + 16 > memCap() - 10),   // 12/11：奇襲の前は広い戦場の徳川の行も立てない
  stackAllAttack: true,   // 11/18 レ三：act bot 376秒 遠くの備5人が attack のまま (89,51) に重なる（小牧でも 11/17 に榊原の手10人）。狙い無しで重なる attack 組を渦に散らす
  quietArmyCalls: true,   // 11/17 K358 iMac n-k15：中央の「味方が総崩れ」「敵が横から回り込む」「味方が追撃に移った」を出さない（場面が変わって味方の数が落ちた時に崩れと出た・字の札は出さない決まり）
  flagEra: { sakakibara: '榊原の日輪無' }, // 東博の康政像の日輪と無（当日の使用は復元）
  spawn: { x: 0, z: -12 * WD, heading: E },
  // K474：中入りの列の後ろとして、西の道（ROAD）を西から東へ進んで始めの持ち場に着く（進んだ先に白山林の秀次の陣）
  marchIn: { road: [[-72 * WD, -15 * WD], [-50 * WD, -14 * WD], [-24 * WD, -12 * WD], [-8 * WD, -12 * WD]], name: '中入の後尾', facing: Math.PI / 2 },   // 中入りの列の中（西の道）。白山林の陣へ追い付き、番所へ   // 12/05 18:40 UTC クラウド 長久手の持ち主（⑥写真 60秒）：下の札で「中入… の後尾」と切れた→五字に（札は幅80px・12px で五字まで）
  minutes: 15,
  expectMin: 15,
  depth: T03B_DEPTH,   // 軍勢の厚み・陣立て（t03b_nagakute/depth.js）
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 命懸けの戦場（docs/lethal_howto.md）。森・池田父子の死は筋書きの fall のまま
  fearKind: { kind: 'ambushed_column', note: '追う側から追われる側へ。前と横から押し包まれる', w: { flank: 1.6, losses: 1.3, routed: 1.4, iso: 1.3 }, line: '押し包まれるぞ！' },
  compactIntro: true,
  introText: () => '三河へ回り込む中入りの列。白山林の東の徳川の番所を焼き、道を開く。',
  introSides: { a: '羽柴勢　二万', b: '徳川・信雄勢　一万四千' },   // 五4：始まりの札に味方対敵の数（battle_learn 二）
  // 七件を順番に保ち、今する目標から五件を表示。終盤は済んだ印も残す。
  goalsVisibleRows: 5,   // 通常の目標札と簡素な進行札の双方へ、現在を含む五件を渡す。
  goalRowsAhead: true,
  hideGuideSteps: true,
  hideMissionDots: true,
  enemyTriangleSigns: true,
  enemyTriangleAll: true,   // 遠方の密集や行き先の印との重なりでも、敵一人ごとの赤い▼を省かない。
  // 討てない本陣の兵にも敵の所属印を付ける。前へ出さず、攻撃の対象にも戻さない。
  foeMarkVisible: (rt, u) => !!(u.group?.honjin || u.group?.general),
  goalSignNoLabel: true,   // ▼の上に「印へ進め」などの字を出さない（三の1・五の1）
  singleDestinationArrow: true,
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  noFrontFill: true,   // 作り物の乱戦を足さない（AR の 7）
  // 11/16 iMac act bot：共通の新手が壁（x=±158）の外 (188,19) に置かれ、毎コマ引き戻されて179回飛び・戦場の外に38回出た。待つ備・前を埋める備は壁の内だけ
  //   組の後ろの列は本人から見て奥へ二十 m 余り伸びるので、置き場は壁から四十 m 内へ（XW-20 では 169 まで出て 23 回飛んだ）
  reserveBox: { xw: XW - 40, zn: ZN + 40, zs: ZS - 40 },
  // ⑥の退き・走る段（②④⑤半）は味方の新手を並べ直さない（11/16 iMac：②で白山林に残った味方の新手が二十秒立った 220秒・18回）
  reserveNoAlly: (rt) => [2, 4, 5.5, 6].includes(rt.flags.stage),
  // 共通の新手は守る段（③檜ヶ根・⑤仏ヶ根）だけ。走る段・退く段に残ると、攻めのまま二十秒立ち・一点に重なった（11/16 iMac act bot 416・446秒）。小牧（t03_komaki）と同じ決まり
  reserveFold: (rt) => rt.flags.stage !== 3 && rt.flags.stage !== 5,
  reserveOk: (rt) => rt.flags.stage === 3 || rt.flags.stage === 5,
  // 12/19 06:30 UTC クラウド 長久手の持ち主（天王寺の関所・描かずの跡 tl：終の逆寄せ 687〜815秒 本人の百m 内の敵 0〜5）：
  //   場の兵が上限の二百五十近くで新手が六人しか立たず、出所の無い戦なので百五十六m 先に立ち、百二十秒歩いても本人の百m に入らなかった。
  //   ①逆寄せの始めに、本人から百六十m より遠く見えない所で戦っていない名の無い兵を退かせて（despawn＝遠景へ・討ち取りに数えない）新手の枠を空ける
  //   ②新手は徳川の追手が来る東（本人の東 六十五m・場の内）から出す。数・強さ・波の数は共通（k780_jikan.js）のまま。?k1219kw=0 で前（①②③とも）
  ...(K1219KW ? {
    k780Start: (rt) => {
      const P = rt.player?.u?.pos; if (!P || !rt.army.despawn) return;
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
      let want = live - 250 + 32;
      if (want <= 0) return;
      const far = [];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.isUma || u.banner || u.mounted) continue;
        if (u.target && u.target.alive) continue;
        if (!u.offscreen && (u.camD ?? 0) < 160) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        if (d > 160) far.push([d, u]);
      }
      far.sort((a, b) => b[0] - a[0]);
      for (const [, u] of far) { if (want-- <= 0) break; rt.army.despawn(u); }
    },
    // ③新手は途中の味方と斬り合って本人の八十〜百十m に留まり、本人に届く前に崩れていた（描かずの跡 tl 599〜690秒）→本人の五十m に着くまでは
    //   寄せる先を本人に置き直し、見て掛かる間合いを三十五m に（着いたら共通の八十m へ戻す）
    k780WaveTick: (rt, W) => {
      const P = rt.player?.u?.pos; if (!P || !W.g) return;
      if (W.arr == null) { W.g.anchor = { x: P.x, z: P.z }; W.g.seekRange = 35; } else if (W.g.seekRange === 35) W.g.seekRange = 80;
    },
    k780WavePlace: (rt, P) => {
      const a = (Math.random() - 0.5) * 1.2;   // 東（+x）から左右に三十度余り
      return { x: Math.max(-(XW - 20), Math.min(XW - 20, P.x + 65 * Math.cos(a))), z: Math.max(ZN + 20, Math.min(ZS - 20, P.z + 65 * Math.sin(a))) };
    },
  } : {}),
  goalSignOnly: true,  // 行き先は頭上の金の▼一つだけ（BH の 6）
  kumiLead: false,     // 印は一つ（AV の 15）
  noLeaderFollow: true,
  noHatamotoMass: true,   // 見える兵は全部本物（AF）
  frontlineDensity: false,   // 小勢を足さない（本物の兵の枠を段の寄せに残す）
  alwaysMelee: false,
  foeMarks: true,
  playerAtkMax: 3,
  playerTaken: 0.8,   // 11/21 cloud-06（司令塔：本人の受ける傷は 0.8 倍が下限の決まり）：0.5→0.8 に戻す。前の訳：仏ヶ根の挟み撃ちで十秒で倒れない（十二3）。11/18 K358 act bot 3回とも「簡単すぎる」・受けた傷0〜72（0.35）→0.5
  gunGroupMult: true,   // 本人への傷を抑えた寄せの組は、鉄砲にもその組の倍率を反映する（下限は半分）
  // 12/23 04時 UTC クラウド 長久手の持ち主（act bot --mobile 0348-2 の842秒 倒れ★★：続きの段 細ヶ根の道 (−178,0) で、寄せない鉄砲の手「旗本の先手の鉄砲」（倍 0.22）が
  //   本人の一m 内から十五秒に五度 14〜18 を撃ち、命 83→0。上の弾の倍は下限が半分で、組の 0.22 が効いていなかった）→続きの段（k652m）の間だけ、弾の下限を刃の床と同じ 0.25 に。
  //   本筋の五段・数・置き場・寄せ・台詞・刻限は同じ。?k1223gm=0 で前
  gunGmMin: (rt) => (rt.flags?.k652m === 'on' && !/[?&]k1223gm=0(&|$)/.test(globalThis.location?.search || '') ? 0.25 : undefined),
  meleeGrace: { rate: 0.04, burst: 0.2, interval: 1.8 },   // 囲まれても刃の傷は一息ごと（同じ刻みに二太刀を受けて倒れない・十二3）
  // 11/19 08:30 クラウド 長久手の持ち主：中学生 bot が⑤〜⑦（赤備え・榊原の旗本）で一太刀24・20が続いて倒れた（三回に一回）。⑤からは命が六割を切ったら床を八割に（戸次川と同じ。act は受け流しで傷0〜30なので変わらない）
  floorMult: (rt) => { const P = rt.player?.u; return P && P.hp < P.maxHp * 0.6 ? 0.8 : 1; },
  // 12/05 12:10 UTC クラウド 長久手の持ち主：act bot 1159 の279秒の倒れ（③丘の西で榊原の手に囲まれ、足軽の一太刀16が続いた）。
  //   榊原・大須賀の手に決めた本人への刃 0.45 が、共通の床（player_hurt）の「半分まで」で 0.5 に止まっていた→床もその倍（0.45）まで下げる（新手 0.5 などはそのまま）
  //   12/05 21:25 UTC：③で命が半分を切った間の 0.3（下の③の和らげ）も床で止めない
  //   12/12 17:55 UTC：act bot 1742 の186・197秒の倒れ（①白山林で大須賀康高の手の侍の一太刀が命の半分を切っても床の18〜21）→①〜④で命が半分を切った間は床の下限を共通の最小 0.25 に（?k1212lw=0 で前）
  //   12/12 17:45 UTC：act bot --mobile 1734 の二遊びとも①番所で倒れた（95・135秒。番所の加勢・守りの侍12・足軽10・騎馬28 が四十秒続いた。守り十六・加勢十六は本人でない兵の刃に固い＝先手が減らさず本人へ寄る）→①の段は床を0.3に（守りと加勢の本人への刃も 0.3・march.js）。?k1212bn5=0 で前
  //   12/12 16:50 UTC：①（番所への道・白山林）と④の深手の間の和らげ（下の K1212S4）も床で止めない（和らげていない間は前の 0.45 のまま）
  floorGmMin: (rt) => (K1212LW && rt.player?.u && rt.player.u.hp < rt.player.u.maxHp * 0.5 && ([0.5, 1, 2, 3, 4].includes(rt.flags?.stage) || (K1224IK && (rt.flags?.stage === 5.5 || rt.flags?.stage === 6)) || (K1224MO && rt.flags?.k652m === 'on'))) ? 0.25 : (rt.flags?.stage === 3 || (K1212BN5 && rt.flags?.stage === 0.5) || (K1212S2 && rt.flags?.stage === 2) || (K1212S4 && rt.player?.u && rt.player.u.hp < rt.player.u.maxHp * 0.7 && [0.5, 1, 4].includes(rt.flags?.stage)) ? 0.3 : 0.45),
  playerRegen: 0.015,   // 11/17 無傷で済む（難しさの並び 36）→ 手当ての戻りを遅く
  botDefendsFort: true,
  closeCombatAssist: true,
  noWinCrane: true,
  // 12/05 11時 クラウド長久手の持ち主 ⑥写真 240秒（874×402・仏ヶ根）：突ける相手の赤い輪が透けて本人の前の兵の腰に浮いて見えた→体の後ろの輪は隠す（小牧一・根白坂と同じ）
  spearRingDepth: true,
  // 同 130秒（白山林）：狙う敵の足元の黄の輪が離れた兵の群れの縁に浮き、本人の輪と二つに見えた→敵は頭上の▼だけ（小牧一と同じ）
  noEnemyFootRing: true,
  // 主目標の字は一つを更新するため、やり直しの写しは果たした段の数で残す。
  retryGoalCount: (rt) => { const n = rt.flags.stage || 0; return n >= 6 ? 6 : n >= 5.5 ? 5 : n >= 4 ? 4 : n >= 1 ? Math.floor(n) : 0; },
  onPlayerHit(rt, target) {
    if (target.team !== rt.player.u.team && (rt.flags.stage === 1 || rt.flags.stage === 3)) rt.flags.defended = true;
  },
  // 目標の五つ（史実の順）。④は仏ヶ根へ走って赤備えを食い止める一つの目標（中で二段）
  goals5(rt) {
    const F = rt.flags, won = () => rt.tracker?.main === true, at = (n) => () => (dist(rt.player.u.pos, goalOf(n)) < goalR(n) ? null : { x: goalOf(n).x, z: goalOf(n).z }), past = (n) => () => won() || (F.stage || 0) >= n;
    return [
      { kind: 'stage', k: 0, text: BAN_TEXT, noun: '徳川の番所', place: at(0.5), check: past(1) },
      { kind: 'stage', k: 1, text: STAGE_TEXT[1], noun: '信吉様の陣', place: at(1), check: past(2) },
      // 12/25 08:45 UTC クラウド 長久手の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…全部治して」）：②の後の「檜ヶ根の堀様の陣へ走る」は着いただけで ✓ が出ていた。
      //   走る段の行を立てず、着いた先の「檜ヶ根の丘で榊原の手を通さない」を守り終えた時に一つだけ ✓（走る間のピンは前の通り堀様の陣）。段の進め方・数・強さは同じ。?k1225rn=0 で前
      ...(K1225RN ? [] : [{ kind: 'stage', k: 2, text: STAGE_TEXT[2], noun: '堀秀政様の陣', place: at(2), check: past(3) }]),
      { kind: 'stage', k: 3, text: STAGE_TEXT[3], noun: '檜ヶ根の丘', place: K1225RN ? () => ((F.stage || 0) < 3 ? at(2)() : at(3)()) : at(3), check: past(4) },
      { kind: 'stage', k: 4, text: STAGE_TEXT[4], noun: '森長可様の旗', place: at(4), check: past(5.5) },
      { kind: 'stage', k: 5, text: IKE_TEXT, noun: '池田勝入様の旗本', place: at(5.5), check: past(6) },
      { kind: 'stage', k: 6, text: STAGE_TEXT[6], noun: '堀秀政様の旗', place: at(6), check: won },
    ];
  },
  // 12/11 kaito_play_1211 の5・15・30（act bot 60〜150秒：番所を焼く段で、番所のまわりの徳川の布陣の備〔水野・信雄・徳川の東南〕が起きて道へ寄せ、
  //   敵15→403・味方556→124 で本人は番所の百m 手前で囲まれた）：徳川の本隊が白山林へ追いつくのは①から（史実の四月九日の夜明け）。番所の段の間は布陣の備（両方）を起こさない。?k1211_5=0 で前
  fujinWakeHold: (rt, g) => !/[?&]k1211_5=0/.test(globalThis.location?.search || '') && (rt.flags.stage || 0) < 1,
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    // 12/12 クラウド 長久手の持ち主（act bot 0418 の2遊びとも「行き先のピンへ行けず：456秒（180秒で最も近づけたのは22m）」）：細ヶ根に着いて続きの段（追手を討つ）に入っても
    //   細ヶ根の▼が出たままで、追手と斬り合って離れるたび「戻れ」と指していた（543秒 23m→603秒 98m）。岐阜城・川田と同じく、続きの段の間は細ヶ根の▼を出さない（追手は頭上の印）
    if (F.k652m === 'on') return null;
    // 12/19 06:40 UTC 同（描かずの跡 tl 634〜795秒）：終の逆寄せの間も細ヶ根の▼が出たまま、本人が新手に背を向けて▼へ走り、新手が追い付けず崩れていた→逆寄せの間は新手の一番近い兵を指す（越前・伊賀と同じ共通の jikanPin）
    if (K1219KW && jikanOn(rt)) return jikanPin(rt);
    // 開戦直後の下知待ちも、最初の番所への行き先を示す。
    const stage = F.stage || 0.5, p = goalOf(stage);
    // 着いた行き先の▼は消す（空に浮いたまま残さない・九1）。離れればまた出す
    if (dist(rt.player.u.pos, p) < goalR(stage)) return null;
    PIN.x = p.x; PIN.z = p.z; PIN.r = stage === 6 ? 10 : 8;
    return PIN;
  },
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    seed: 15840,
    spawnNextFrame: true,   // 12/24 K1224QF：開戦に積んだ援軍の一人目は次のコマから（その場で作る先頭の侍と同じコマに重ねない・units.js updateSpawnJobs）
    noGroundArrows: true,   // 11/8 critic60（八1・BL5「槍や矢が宙で横になったまま・宙から刺さったように残る」）：遠くの乱戦の矢を着地で消す
    time: 'morning',
    // 11/8 陣立ての見せ場（霧を薄く）：mist は値によらず有れば朝靄を一揃え掛け、林の向こうの大須賀・榊原の備も檜ヶ根の堀の陣も白く消えていた。
    //   朝靄は地を這う薄い霧だけ残し、見通しを百二十歩へ（天正十二年四月九日の白山林は夜明け後の奇襲）
    mist: 0, groundMistScale: 0.35, battleViewDistance: 120,
    mountainScale: 0.3, mountainHaze: 0.75,   // 尾張東部の低い丘陵。遠くの山は低く霞ませる（四5）
    groundHalf: Math.round(220 * WD),
    moveLim: Math.round(176 * WD),   // K834 12/09 クラウドさ：既定の176のままだと広げた白山林の陣（x179）・殿の口（x-208）へ届かない
    height,
    paddy,
    streams: [{ pts: KANAREGAWA, w: 2.4, depth: 0.4 }],
    paths: [{ pts: ROAD, w: 3.5 }, { pts: SOUTH, w: 2.5 }],
    patchyGround: !K1226PG,
    // 12/05 17時 クラウド 長久手の持ち主（12:30 の⑥写真 90秒）：番所と朝飯の火が平たい黄色の板に見えた→田野・本能寺と同じ丸く細る炎の舌（数と重さは同じ）
    roundedFire: true,
    tint(x, z, h, c) {
      const a = Math.sin(x * 0.04 + 1.1) * Math.cos(z * 0.035 - 0.4);
      const k = 0.5 + 0.5 * a;
      c.setRGB(c.r * (0.84 + k * 0.3), c.g * (0.9 + k * 0.24), c.b * (0.8 + k * 0.26));
    },
    groves: [
      { x: 132 * WD, z: -44 * WD, r: 30, n: 120, sx: 1.2, sz: 1 },   // 白山林
      { x: 104 * WD, z: -66 * WD, r: 18, n: 40, kind: 'matsu' },
      { x: 150 * WD, z: 4 * WD, r: 16, n: 34, kind: 'matsu' },
      { x: 30 * WD, z: -46 * WD, r: 18, n: 36 },
      { x: -64 * WD, z: -78 * WD, r: 26, n: 60, kind: 'sugi' },
      { x: -100 * WD, z: 40 * WD, r: 22, n: 40 },
      { x: HONJIN.x + 30, z: HONJIN.z + 26, r: 16, n: 30 },
      // 12/29 K1756-102：檜ヶ根（檜の根）の西の肩と仏ヶ根の南西の肩に杉の小さな木立（道と陣の輪の外）。丘の形が遠目に分かる
      ...(K1756B6 ? [{ x: HINOKI.x - 34, z: HINOKI.z - 16, r: 11, n: 16, kind: 'sugi' }, { x: HINOKI.x - 30, z: HINOKI.z + 24, r: 10, n: 14, kind: 'sugi' },
        { x: HOTOKE.x - 34, z: HOTOKE.z + 18, r: 11, n: 16, kind: 'sugi' }] : []),
    ],
    clearGroves: true,
    clear: (x, z) => dist({ x, z }, CAMP) < 16 || dist({ x, z }, HINOKI) < 22 || dist({ x, z }, HOTOKE) < 24 || dist({ x, z }, HONJIN) < 20 || distToPolyline(x, z, ROAD) < 6 || distToPolyline(x, z, SOUTH) < 5,
    trees: 220,
    tufts: 2200,
    treeDensity: (x, z) => (Math.abs(z) < 90 * WD && Math.abs(x) < 150 * WD ? 0.25 : 1),
    fleeOut: (x, z, team) => (team === 1 ? x > 170 * WD || z > 170 * WD : x < -170 * WD),
  },

  // 戦の途中の保存（K363）：stages.js の段の番号（k）で記録し、続ける時は段の始まりを順に流し直す（stage(rt, n, true) は黒幕の場面替えを飛ばす）
  resumeSteps: [1, 2, 3, 4, 5, 6].map((k) => [k, function (rt) {
    rt.flags.holdPlayer = false;
    const from = [1, 2, 3, 4, 5.5, 6][k - 1], old = new Set(rt.timers);
    this.stage(rt, from, true);
    if (TSU2) this.tsu2Catch(rt, k, from, old);
  }]),
  // 12/26 ⑭（1.14 途中から続ける）：段の記録の番号は右上の任務の表の段で、12/25 K1225RN で②の行を外してからは一つの番号に二つの段が入る
  //   （番号2＝②③・3＝④⑤・4＝5.5・5＝⑥）。流し直しは手前の段までで、flags の stage だけが先へ戻り、寄せの並び（F.w3・F.aka・森と池田の隊）と
  //   時の約束が無いまま「F.w3 is not iterable」が毎コマ出る・⑤が終わらない。最後の段の流し直しの中で、保存の時の段まで順に音も無く立てる
  //   （討たれた将を外す・兵の数を戻すのは、この後の共通の仕事がそのまま掛かる）。今の段の残りの約束は、続けた後で掛け直す（?tsu2=0 で前）
  tsu2Catch(rt, k, from, old) {
    const cp = readCheckpoint(), to = cp?.flags?.stage;
    if (!cp || cp.id !== 't03b_nagakute' || cp.step !== k || !(to > from) || cp.flags.ending || stopped(rt)) return;
    const list = [2, 3, 4, 5, 5.5, 6].filter((n) => n > from && n <= to);
    if (!list.length) return;
    const F = rt.flags, now = rt.t, hud = rt.hud, A = rt.army, was = { say: rt.say, banner: rt.banner, award: rt.award, bark: hud.bark, hbanner: hud.banner, play: A.play };
    const hush = () => {};
    rt.say = hush; rt.banner = hush; rt.award = hush; hud.bark = hush; hud.banner = hush; A.play = hush;
    const mine = (q) => !old.has(q);
    // t0 からの約束を早い順に span 秒ぶん起こし、残りは span を引いて待たせる（battle_checkpoint.js の applyStart と同じ）
    const run = (span, t0) => {
      let gone = 0;
      for (let i = 0; i < 400; i++) {
        let tm = null;
        for (const q of rt.timers) if (mine(q) && (!tm || q.t < tm.t)) tm = q;
        if (!tm || gone + Math.max(0, tm.t) > span) break;
        const d = Math.max(0, tm.t);
        for (const q of rt.timers) if (mine(q)) q.t -= d;
        gone += d;
        rt.timers.splice(rt.timers.indexOf(tm), 1);
        rt.t = t0 + gone;
        try { tm.fn(rt); } catch (e) { console.error('段の約束の作り直し', e); }
      }
      for (const q of rt.timers) if (mine(q)) q.t -= span - gone;
    };
    // 次の段へ移る前に、前の段の残りの約束（次の段へ送る物を含む）は捨てる。陣と旗本を立てる約束だけ先に起こす
    const close = (n) => { run(n === 4 ? 25 : 1, now); for (let i = rt.timers.length - 1; i >= 0; i--) if (mine(rt.timers[i])) rt.timers.splice(i, 1); rt.t = now; };
    try {
      let prev = from;
      for (const n of list) { close(prev); this.stage(rt, n, true); prev = n; }
      const st0 = Number.isFinite(cp.flags.st0) ? cp.flags.st0 : now;
      F.st0 = st0;
      run(Math.max(0, now - st0), st0);
      // 残りは共通の流し直しに起こされないように預かる（下の afterResume で戻す）
      rt._tsu2Later = rt.timers.filter(mine);
      for (const q of rt._tsu2Later) rt.timers.splice(rt.timers.indexOf(q), 1);
    } finally {
      rt.t = now;
      rt.say = was.say; rt.banner = was.banner; rt.award = was.award; hud.bark = was.bark; hud.banner = was.hbanner; A.play = was.play;
    }
  },
  afterResume(rt) {
    const later = rt._tsu2Later;
    if (!later) return;
    rt._tsu2Later = null;
    for (const q of later) {
      // ③の二の手は後から来る。続けた直後の備の詰め（保存の時の数へ）で消されないように
      if (rt.flags.stage === 3 && q.t > 3) { const fn = q.fn; q.fn = (r) => { if (r._cpWatch) delete r._cpWatch.saved['1|榊原康政の手']; fn(r); }; }
      rt.timers.push(q);
    }
  },
  *setup(rt) {
    // 11/28 08:20 UTC クラウド 長久手の持ち主（K564）：記憶の少ない携帯で、布陣の表は予算（180）まで近くの備を立て、この戦の外し（予算の十人下）がすぐ外す、を一秒半ごとに繰り返した
    //   （mem=3 の一秒ごとの数え 170→178→170・始めの22秒に最多182）。記憶の予算のある携帯だけ、表の立てる上限を外しの下（予算−22）に揃えて、立てては外す揺れを止める
    // 11/28 11:10 UTC クラウド 長久手の持ち主（K564）：mem=4 の毎コマの数えで 27秒 210（予算205）。表は本人の八十m 内の行だけ上限＋十二まで立てるので、195 で大須賀康高の備（十五）が立った。
    //   上乗せを −22→−28 に（近くの行は 189 まで・十五人立っても 204。記憶3GB は 164＋15＝179）。記憶の多い端末とパソコンは今まで通り
    if (TOUCH && MEM_BUDGET.real && FUJIN.t03b_nagakute) FUJIN.t03b_nagakute.tRoom = -28;
    // 任務は右上の五件で伝える。中央へ同じ文を重ねず、横向きの携帯でも戦場を空ける。
    yield 1; if (typeof document !== 'undefined' && !document.getElementById('nagakute-hud')) {
      const st = document.createElement('style'); st.id = 'nagakute-hud';
      st.textContent = `
html:root body #hud:has(#h-prog[data-battle="t03b_nagakute"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="t03b_nagakute"]) #center-call { left:34vw; right:auto; top:calc(48px + env(safe-area-inset-top,0px)); width:28vw; }
html:root body #hud:has(#h-prog[data-battle="t03b_nagakute"]) #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }
@media(max-height:500px) {
 html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="t03b_nagakute"].goal-mode { padding:4px 6px !important; }
 html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="t03b_nagakute"].goal-mode .pg-goals li { font-size:max(12px,calc(12px * var(--text-scale,1))) !important; }
 html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="t03b_nagakute"].goal-mode .pg-goals li.now { font-size:max(16px,calc(16px * var(--text-scale,1))) !important; }
}`;
      document.head.appendChild(st);
    }
    // 11/29 02:20 UTC クラウド 長久手の持ち主（K582・act bot --mobile「歯ごたえがない」508秒で七十四人・650秒で百一人を無傷で討った。受けた傷は受け流し60回・55回だけ）：
    //   有岡・田野と同じ型。受け流された徳川方の組は六秒の間、次の刃を受け流させず構えで受けさせる（気力が減り浅い傷・気力が尽きれば入る）。
    //   敵の数・強さ・一太刀の重さ・受け流しの間は変えない（鉄砲と矢はそのまま）
    { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const sk = s && !s.isStruct && this.u.hitKind !== 'gun' && this.u.hitKind !== 'arrow', p0 = rt.stats?.parries || 0, g0 = this.guardT, sg = sk && s.group;
      const np = sk && this.guard && Math.max(s._nkParT || 0, sg?._nkParT || 0) > rt.t;
      if (np) this.guardT = Math.max(g0 || 0, 9);
      const d = td.call(this, a, s);
      if (np && this.guardT === 9) this.guardT = g0;
      if (sk && (rt.stats?.parries || 0) > p0) { s._nkParT = rt.t + 6; if (sg) sg._nkParT = rt.t + 6; }
      return d; }; }
    // 12/23 06:00 UTC クラウド 長久手の持ち主（act bot 0347・0348 の倒れ 285・338秒：③檜ヶ根で榊原・大須賀の手に囲まれ命 31→0 を一秒半）：
    //   囲まれると刃の猶予が〇・三秒まで縮み、低い命の間の組の倍（0.15・0.05）を一太刀の床（命の一割二分半）が打ち消して三太刀続けて入っていた。
    //   命が三割半を切った間だけ、刃の傷は一・二秒に一太刀まで（鉄砲・矢・敵の数・強さ・床は同じ）。?k1223lw=0 で前
    yield 1; if (!/[?&]k1223lw=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const u = this.u, lo = s && !s.isStruct && s.team !== u.team && u.hitKind !== 'gun' && u.hitKind !== 'arrow' && u.hp < (u.maxHp || 100) * 0.35;
      if (lo && rt.t - (this._k1223T ?? -9) < 1.2) { u.hitKind = null; u.hitHorse = false; return 0; }
      const d = td.call(this, a, s);
      if (lo && d > 0) this._k1223T = rt.t;
      return d; }; }
    // 12/24 08:10 UTC クラウド 長久手の持ち主（act bot 0644 の倒れ 314秒：段3 白山林を退く間、六十m 内の敵の鉄砲弓 平均14.5・本人を狙う5.7＝
    //   徳川の東南の備 二・北東の備 一・大須賀の鉄砲に背と横から続けて撃たれ命32→0）：上の刃の猶予と同じく、命が三割半を切った間だけ
    //   鉄砲・矢の傷は一・五秒に一発まで（敵の数・撃つ数・狙い・強さは同じ。外れた弾の音と煙もそのまま）。?k1224rg=0 で前
    yield 1; if (!/[?&]k1224rg=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const u = this.u, lo = (u.hitKind === 'gun' || u.hitKind === 'arrow') && u.hp < (u.maxHp || 100) * 0.35;
      if (lo && rt.t - (this._k1224rgT ?? -9) < 1.5) { u.hitKind = null; u.hitHorse = false; return 0; }
      const d = td.call(this, a, s);
      if (lo && d > 0) this._k1224rgT = rt.t;
      return d; }; }
    // 12/24 17時 クラウド 長久手の持ち主（act bot 1640 の405秒の倒れ・14477 の①と同じ型：④で本人が檜ヶ根 (36,−9) に残り、
    //   十三m 先の榊原康政の手の鉄砲に一発 2〜14 を二〜三秒おきに二十秒受け続け命 70→1。④⑤の calm〔仏ヶ根から五十歩より遠い時は本人を的にしない〕は刃の組にしか効かず、
    //   鉄砲は的を外しても見える本人を撃ち続けた）→④⑤で本人が仏ヶ根から五十歩より遠く、命が半分を切った間だけ、八m より遠い鉄砲・矢の傷を半分に（数・撃つ数・狙い・音と煙は同じ）。?k1224gs=0 で前
    yield 1; if (!/[?&]k1224gs=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const u = this.u, St = rt.flags.stage;
      const far = (St === 4 || St === 5 || (K1225G3 && St === 3)) && (u.hitKind === 'gun' || u.hitKind === 'arrow') && u.hp < (u.maxHp || 100) * 0.5 && dist(u.pos, HOTOKE) > 50 && s?.pos && dist(s.pos, u.pos) > 8;
      return td.call(this, far ? a * 0.5 : a, s); }; }
    const F = rt.flags;
    F.stage = 0; F.holdPlayer = true; F.waves = []; F.pursuit = [];
    const me = rt.G?.name || '自分';
    const o = { fullStrength: true, noRout: true, dmgMult: 0.5 };
    // 三好信吉（後の羽柴秀次。中入りの総大将・馬上）と馬廻
    yield 1; F.hideG = yield* allyGroupK(rt, { ...o, name: '三好信吉の馬廻', anchor: { ...CAMP }, facing: E, width: 5, aggro: 2, seekRange: 4, speed: 4.2, order: 'hold', fixed: true },   // 総大将は馬印の前から動かない
      fl([{ type: 'busho', n: 1, o: { name: '三好信吉', horse: true } }, { type: 'samurai', n: 9 }, { type: 'ashigaru', n: 5, o: { flagScale: 1 } }], 'toyotomi'));
    yield 1; F.hideU = F.hideG.units.find((u) => u.name === '三好信吉');
    F.hideU.maxHp = F.hideU.hp = 900;
    F.hideU.invuln = true;
    // 連れた兵（主人公の組）は中入りの列の主人公のそばから出る。白山林に置くと百歩以上離れて始まる。
    yield 1; F.men = yield* allyGroupK(rt, { ...o, name: '信吉隊の足軽', anchor: { x: rt.player.u.pos.x - 4, z: rt.player.u.pos.z + 4 }, facing: E, width: 5, aggro: 10, speed: 3.9, order: 'hold' },
      fl([{ type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'ashigaru', n: 3 }, { type: 'samurai', n: 2 }, { type: 'gun', n: 2 }], 'toyotomi'));
    // 主人公の組は追従と近場の防衛に専念し、共通の判断で別の前線へ向かわせない。
    F.men.noAI = true;
    yield 1; F.menN0 = aliveN(F.men);
    if (K1226SG) { const H = rt.army.hooks, prev = H.onSignal; H.onSignal = (g, kind, at) => { if (g === F.men) { const was = g._sgOrd; g._sgOrd = g.order; if (was === 'move' && g.order === 'move') return false; } return prev ? prev(g, kind, at) : undefined; }; }
    if (K1226MN) { const H = rt.army.hooks, prev = H.rescueDamage; H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; return u.group === F.men && (F.stage || 0) <= 2 && a > 0 ? a * 0.35 : a; }; }
    // 秀次隊のほかの手（朝飯の最中。林の中で崩れていく）
    F.camp = yield* allyGroupK(rt, { ...o, noRout: false, name: '信吉隊', anchor: { x: CAMP.x + 14, z: CAMP.z - 8 }, facing: E, width: 7, aggro: 9, speed: 3.2, order: 'hold', dmgMult: 0.4 },
      fl([{ type: 'ashigaru', n: 16, o: { flagScale: 1 } }, { type: 'samurai', n: 4 }, { type: 'bow', n: 3 }, { type: 'gun', n: 3 }], 'toyotomi'));
    // 朝飯中に共通の判断が「攻めよ」へ替えると、番所へ出陣して白山林の陣が空になる。
    // 奇襲の段で出す攻撃命令と、次の段の撤退命令を守らせる。
    F.camp.noAI = true;
    // 朝飯の最中：林の中に炊事の鍋の火と煙。兵は腰を下ろして休む（寄せが来て立つ・二3）
    yield 1; if (rt.scene && rt.world) for (const [dx, dz] of [[16 * WD, -12 * WD], [26 * WD, -4 * WD], [12 * WD, -22 * WD], [24 * WD, -20 * WD]]) rt.scene.add(nabe(rt.world, CAMP.x + dx, CAMP.z + dz));
    yield 1; for (const g of [F.camp, F.men, F.hideG]) for (const u of g.units) if (u.type !== 'busho' && !u.mounted && !u.stdHeld) u._crouch = true;
    // 檜ヶ根の堀秀政の隊（丘の上で鉄砲を並べる。柵・堀を築いた記述は無いので置かない・battle_learn 七）
    yield 1; F.hori = yield* allyGroupK(rt, { ...o, name: '堀秀政の手', anchor: { x: HINOKI.x + 4, z: HINOKI.z }, facing: E, width: 12, aggro: 10, speed: 3.4, order: 'hold' },
      fl([{ type: 'busho', n: 1, o: { name: '堀秀政', horse: true } }, { type: 'gun', n: 12 }, { type: 'ashigaru', n: 12, o: { flagScale: 1 } }, { type: 'samurai', n: 5 }], 'hori'));
    yield 1; F.horiU = F.hori.units.find((u) => u.name === '堀秀政');
    // 11/18 物差し⑥（200秒の写真）：檜ヶ根の堀の陣が丘の上の一列の幟に見え、塊に見えない。鉄砲の列の後ろに堀の幟を二段に互い違いに立て、幟の林にする（K297。幟は束で描くので軽い）
    F.horiFlags = [];
    yield 1; if (rt.scene && rt.world) for (let i = 0; i < 10; i++) {
      const row = i % 2, x = HINOKI.x - 3 - row * 5, z = HINOKI.z - 15 + i * 3.3;
      const flag = nobori(rt.world, x, z, 'hori', 5.5 + row * 0.8);
      flag.rotation.y = Math.atan2(1, 0);   // 布の面を東の坂（寄せの来る方・主人公の来る方）へ
      rt.scene.add(flag); F.horiFlags.push(flag);
    }
    if (F.horiU) F.horiU.invuln = true;
    yield 1; rt.obj('main', BAN_TEXT, 'main');
    const L = [[me, '後ろの小牧の家康が、気づかねばよいが……', 8.4],
    ];
    for (const [who, s, t] of L) rt.after(t, () => { if (!stopped(rt)) rt.say(who, s, 2.8); });
    // 11/27 K582 cloud-06：段の途中で初めて出る名のある将（徳川の旗本の将・仏ヶ根の池田と森）の作りを読み込みの間に済ませる（159秒 193ms・222秒 458ms の止まり）
    yield 1; yield* prewarmLooksK(rt, [
      ...[['大須賀康高', undefined], ['榊原康政', SAKA], ['井伊直政', AKA], ['水野忠重', MIZU]].map(([name, kit]) => ({ team: 1, o: { faction: 'tokugawa' },
        list: dressT([{ type: 'busho', n: 1, o: { name, horse: true } }, { type: 'samurai', n: 1, o: { keep: true } }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'gun', n: 1 }], kit) })),
      ...(K1212HJ2 ? [{ team: 1, o: { faction: 'tokugawa' }, list: dressT([{ type: 'busho', n: 1, o: { name: '井伊の物頭', horse: false } }, { type: 'samurai', n: 1, o: { keep: true } }], AKA) }] : []),
      ...[['池田恒興', 'ageha'], ['池田元助', 'ageha'], ['森長可', 'tsuru']].map(([name, flag]) => ({ team: 0,
        list: fl([{ type: 'busho', n: 1, o: { name, horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'gun', n: 1 }], flag) })),
      // 11/28 K564 spawn_scan：273秒 本陣の家康・信雄（床几・馬無し）を初めて作り 41・64ms＝一コマ 231ms。読み込みの間に済ませる
      ...[['徳川家康', 'tokugawa'], ['織田信雄', 'nobukatsu']].map(([name, flag]) => ({ team: 1, o: { faction: 'tokugawa' },
        list: dressT(fl([{ type: 'busho', n: 1, o: { name, keep: true } }, { type: 'samurai', n: 1, o: { keep: true } }], flag)) })),
      // 12/12 21:30 UTC クラウド 長久手の持ち主（重さ）：開戦 1.2秒に番所の守り・物見（徳川の名の無い侍・足軽・鉄砲）と信吉隊の先手を初めて作り 56ms。読み込みの間に済ませる。?k1212hj=0 で前
      ...(K1212HJ ? [{ team: 1, o: { faction: 'tokugawa' }, list: dressT([{ type: 'cavalry', n: 1 }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'gun', n: 1 }]) },
        { team: 0, list: fl([{ type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'samurai', n: 1 }], 'toyotomi') }] : []),
    ]);
    // 12/12 21:20 UTC クラウド 長久手の持ち主（重さ）：段4で初めて作る徳川の本陣の幕と金扇の作り（絵・形の置き場）を読み込みの間に一度作って捨てる
    //   （場には置かない。人は作らない）。段4の本陣立て 57ms の跳ねを減らす。?k1212hj=0 で前
    yield 1; if (K1212HJ && rt.world) try { jinCamp(rt.world, HONJIN.x, HONJIN.z + 6, { mon: 'tokugawa', fire: false, yoroi: false, people: false }); umajirushi(rt.world, HONJIN.x, HONJIN.z, 0, 'ogi'); } catch (e) { /* 先作りは無くても遊べる */ }
    // 12/24 10:15 UTC クラウド 長久手の持ち主（重さ）：開戦 1.2秒の番所の守りの一人目（侍 33〜57ms・騎馬 20〜43ms・一コマ 55〜91ms）の根は、上の先作りの時に
    //   侍の形（K697S）がまだ読めておらず、部品の体の写し（k1345_buhin.js k1345Geo・三万二千の三角を骨で曲げる）を戦の中で初めて作っていた事（CPU の標本で addUnit の中の k1345Geo が六割）。
    //   賤ヶ岳と同じく読み込みの間に作り、侍の形が後から読めた時は戦の前の札の間に作る（k1345WarmLate）。形・見た目は同じ。?k1224kw=0 で前
    yield 1; if (!/[?&]k1224kw=0(&|$)/.test(globalThis.location?.search || '')) { try { for (const _ of k1345WarmSteps()) { /* 一度に作る */ } k1345WarmLate(rt); } catch (e) { /* 戦の中で作る */ } }
    yield 1; rt.after(1.2, () => { if (!stopped(rt)) { F.holdPlayer = false; this.stage(rt, 0.5); } });
  },

  stage(rt, n) {
    const F = rt.flags;
    if (stopped(rt)) return;   // 敗北後の予約から次の段を始めない
    // 檜ヶ根での一時的な和らげを次の段に持ち越さない。
    if (F.stage === 3 && n !== 3) for (const g of rt.army.groups) {
      if (g._nagakuteSoft) { g.dmgMultPlayer = 0.45; delete g._nagakuteSoft; }
    }
    if ((F.stage === 4 || F.stage === 0.5 || F.stage === 1) && n !== F.stage) for (const g of rt.army.groups) {   // 12/12 16:45 ①④の和らげも次の段へ持ち越さない
      if (g._nagakuteSoft && F.stage === 4) { g.dmgMultPlayer = 0.45; delete g._nagakuteSoft; }
      if (g._nagakuteSoft6) { g.dmgMultPlayer = 0.6; delete g._nagakuteSoft6; }
      if (g._nagakuteSoftN) { g.dmgMultPlayer = null; delete g._nagakuteSoftN; }
    }
    if (F.stage === 0.5 && n !== 0.5 && F._horiHush && F.hori) { F.hori.holdFire = false; F.hori.aggro = F._horiHush.a; F.hori.seekRange = F._horiHush.s; delete F._horiHush; }   // 12/23 ①の間の堀の手の撃ち止め（march.js K1223HH）を戻す
    F.stage = n; F.st0 = rt.t; F.there = false; F.defended = false;
    if (n >= 1 && !F._tkCome) { F._tkCome = true; const B = F.depth && F.depth.B; if (B) for (const s of B.sonae) if (s.o && s.o.late1211 && s.arrive === Infinity) s.arrive = 0; }   // 12/11：奇襲が始まれば水野・大須賀の備が現れる
    F.breachTime = 0;
    { const u = rt.player.u; if (u?.alive && n > 1 && u.hp < u.maxHp * 0.5) u.hp = u.maxHp * 0.5; }   // 11/18 cloud-06（司令塔：段の替わりの息つき）：段の変わり目で命を半ばまで（一太刀の重さは変えない）
    F.guardTime = 0; F.guardShown = -1; F.guardNear = 0;
    rt.obj('main', textOf(n), 'main');
    rt.objProgress('main', '');
    // 段が替わる時、本人から遠い味方の新手（共通の待つ備）は去らせる（前の持ち場に残って立ち尽くさない）
    //   近い組は走る段・退く段ではその場で並んで残り、殿として前の持ち場を守る（攻めのまま本人の後を追えず二十秒立った 315秒）
    { const P = rt.player?.u?.pos; if (P) for (const g of rt.army.groups) if (g.team === 0 && (g.isReserve || g._rsv) && live(g)) {
      const c = g.center();
      if (dist(c, P) > 35) { for (const u of [...g.units]) if (u.alive && !u.gone) ntLater(rt, u); continue; }
      if (n === 3 || n === 5) continue;
      g.order = 'hold'; g.stay = true; g.noAI = true; g.focus = null; g.formation = 'line'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.aggro = 6; g.seekRange = 8;
      for (const u of g.units) { u.target = null; u.moveTo = null; }
    } }
    if (rt.flags._dr && [2, 4, 5.5, 6].includes(n)) rt.flags._dr.A.length = 0;
    // 守る段を離れる時、出ていた敵の新手も本人から遠い者は去らせ、近い者は本人へ向ける（共通の畳みは並んで待つ組だけ）
    // 12/05 09:10 UTC act bot 368秒の倒れ：④（堀と退く段）の始めに檜ヶ根の新手が本人を的に追い、退く本人に新手の傷134。
    //   ④では近い新手も丘を取った事にして本人を的にせず、六歩内に来た者とだけ斬り合う（数・刃は同じ）
    if (n !== 3 && n !== 5) { const P = rt.player?.u?.pos; if (P) for (const g of rt.army.groups) if (g.team === 1 && (g.isReserve || g._rsv) && live(g)) { if (dist(g.center(), P) > 30) { for (const u of [...g.units]) if (u.alive && !u.gone) ntLater(rt, u); } else if (n === 4) { g.stay = true; g.order = 'hold'; g.focus = null; g.aggro = 6; g.seekRange = 8; for (const u of g.units) if (u.target === rt.player.u) u.target = null; } else { g.stay = false; g.order = 'attack'; g.focus = n === 6 ? null : rt.player.u; g.aggro = 14; g.seekRange = 30; } } }
    if (n === 0.5) { March.start(rt, this.ctx(rt)); return; }
    if (n === 5.5) { Ikeda.start(rt, this.ctx(rt)); return; }
    if (n === 1) {
      // 行軍中の馬上の采配で離れていても、守る場所は白山林の馬印から替えない。
      F.hideHome = { ...CAMP };
      // 奇襲の声で朝飯をやめて立つ。描画を省く流しでも、休む姿勢を戦いへ持ち越さない。
      for (const g of [F.camp, F.men, F.hideG]) for (const u of g.units) if (u.alive) u._crouch = false;
      // 布陣図どおり：大須賀の手が後ろ（東・行軍の来た道の林）から、十八秒後に榊原の手が横（北）から（挟まれる）。水野・丹羽は②で後ろから続く
      sfx('horagai', 0.9);
      F.w1 = [0, 1, 2].map((i) => this.wave(rt, { x: CAMP.x + 38, z: CAMP.z - 12 + i * 14 }, 12, CAMP, '大須賀康高の手')).filter(Boolean);
      this.general(rt, '大須賀康高', { x: CAMP.x + 28, z: CAMP.z + 22 }, null, W);   // 11/16 iMac：+42 では後ろに付く旗本が壁（x=158）の外 165 に出て十一回飛んだ
      rt.army.play('toki', { x: CAMP.x + 34, z: CAMP.z }, 1.4);
      F.camp.order = 'attack'; F.camp.seekRange = 16;
      rt.after(18, () => {
        if (stopped(rt) || F.stage !== 1) return;
        F.w1.push(...[0, 1].map((i) => this.wave(rt, { x: CAMP.x - 10 + i * 18, z: ZN + 8 }, 12, CAMP, '榊原康政の手', null, SAKA)).filter(Boolean));
        this.general(rt, '榊原康政', { x: CAMP.x + 6, z: ZN + 2 }, SAKA, 0);
        // 五十五秒で丹羽氏次の手も後ろ（東）から続く。横（北）から襲う榊原の手と挟む（布陣図）。
        rt.after(37, () => { if (!stopped(rt) && F.stage === 1) { const g = this.wave(rt, { x: CAMP.x + 38, z: CAMP.z + 20 }, 10, CAMP, '丹羽氏次の手'); if (g) { F.w1.push(g); rt.say('物見', '東の後ろから丹羽の手も！　後ろの組が崩れるぞ！', 2.6); } } });
        rt.army.play('toki', { x: CAMP.x, z: ZN + 14 }, 1.4);
        rt.say('物見', '北の横からも！　榊原の旗じゃ、挟まれた！', 2.8);
      });
      F.w1N = () => F.w1.reduce((s, g) => s + (g ? g.units.length : 0), 0);
    } else if (n === 2) {
      rt.say('三好信吉', '馬を引け！　ここは捨てる！　檜ヶ根の久太郎の陣へ', 2.8);
      // 11/21 cloud-21 K467（司令塔「④の寄せの塊を段の前から坂の下に置き、段の始めから一気に来る形に」）：本人が檜ヶ根へ走る間に、
      //   本人に近い布陣の塊三つを檜ヶ根の南東の坂の下（堀の陣から五十m）へ移して控えさせる（斬り込まない）。③の始めに坂を駆け上がらせる
      chargeFujinBlocks(rt, { x: HINOKI.x + 40, z: HINOKI.z + 36 }, { n: 3, maxD: 220, aggro: 0, seekRange: 0 });
      F.k467Pre = rt.army.groups.filter((g) => g._charge && g._fjGo && g.team !== 0 && !g._k467i);
      F.k467Pre.forEach((g, i) => { g._k467i = i + 1; });
      // 11/18 15:10 act bot（4回とも）：檜ヶ根の堀の陣 (1,−10) に共通の厚みが立てた名無しの槍五人（遠くの備・待ち）が、
      //   坂を上る榊原の手を二十歩先にして二十秒立った（共通の解きは十八歩）。③の間は丘の上の待つ備を二十八歩で槍を合わせに出す
      const hinokiWake = () => {
        if (stopped(rt) || (F.stage !== 2 && F.stage !== 3)) return;   // 16:30 定時：止まりは③の前の走る段（208〜226秒）から始まっていた→②半から見る
        for (const g of rt.army.groups) {
          // 16:25 定時：布陣の表から本物にした備（depth_real の _fjN・hold のまま）も起こす（act bot 231〜246秒 (1,−10)・毎回）
          // 12/05 06:10 UTC act bot 191秒（遠くの備 (−3,−11) attack・的が倒れた後に着いて待つ二十秒）：的を失った攻めの備も拾い直す
          const lostAim = g.order === 'attack' && !(g.focus && g.focus.alive && !g.focus.fleeing);
          if (g.team !== 0 || !(g._far || g._rsv || g._fjN) || !(g.stay || g.order === 'hold' || lostAim) || !live(g) || dist(g.center(), HINOKI) > 30) continue;
          const e = rt.army.nearestEnemy({ pos: g.center(), team: 0 }, 28, (o) => !o.fleeing);
          if (!e) continue;
          // 12/05 05:10 UTC act bot 181秒（遠くの備 (−2,−10) attack・行き先無しで20秒）：号令 attack でも敵が遠い間は兵の寄る輪が十四歩で、14〜28歩の敵へ出なかった→見つけた敵を的にする
          g.stay = false; g.order = 'attack'; g.aggro = 18; g.seekRange = 30; g.dest = null; g.path = null;
          if (!g.focus || !g.focus.alive || g.focus.fleeing) g.focus = e;
        }
        rt.after(2, hinokiWake);
      };
      rt.after(2, hinokiWake);
      // 11/18 16:52 act bot 222秒：白山林 (122,−20) に残った味方の遠くの備の侍が、大須賀の手を十九歩先に行き先 (106,−31) を持ったまま二十秒立った。
      //   ②の十秒から十秒おきに、白山林（x>70 * WD）に残った味方の遠くの備・待つ備で、本人から五十歩より遠い者は林の奥へ落ちのびた事にする
      const campStray = () => {
        if (stopped(rt) || (F.stage !== 2 && F.stage !== 3)) return;
        const P = rt.player.u.pos;
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !(g._far || g._rsv || g._fjN || g.isReserve) || !live(g)) continue;
          for (const u of [...g.units]) if (u.alive && !u.gone && !u.isPlayer && !u.name && u.pos.x > 70 * WD && dist(u.pos, P) > 50) rt.army.despawn(u);
        }
        rt.after(10, campStray);
      };
      rt.after(10, campStray);
      // 史実の信吉は馬を失いながら逃れた。遅れて討たれ、主人公のせいでなく負けにしない（十一1）
      F.hideU.invuln = true;
      // 信吉は堀の陣へ駆ける（AY の 5）。馬廻は斬り合いに留まらず縦に駆ける。徳川勢は信吉の首を狙って追う
      F.hideG.fixed = false; F.hideG.order = 'move'; F.hideG.dest = { ...HIDE_STOP }; F.hideG.speed = 4.4; F.hideG.march = true; F.hideG.aggro = 1;
      F.camp.routed = true; F.camp.order = 'retreat'; F.camp.dest = { x: CAMP.x + 40, z: ZN + 4 };   // 林の奥へ散る
      routOff(F.camp);   // 11/18 17:22 歴史好き bot 203秒：崩れた信吉隊が相手を持ったまま斬り合った（★1）→ 崩した時に相手を外し背を向けさせる
      F.camp.onArrive = () => { for (const u of F.camp.units) if (u.alive) rt.army.despawn(u); };
      // 後ろ（東）から寄せた徳川勢は信吉の首を狙って追うが、足軽の足で馬上の信吉と馬廻には追いつかない（白山林で揉み合いに留めない）
      //   寄せた手はまず崩れた陣の兵と荷に掛かり（八秒）、それから信吉を追う。その間に信吉・馬廻・主人公が揉み合いを抜ける
      // 11/19 07:35 クラウド 長久手の持ち主：守りの上限を62秒に詰めると、白山林の寄せ手が四割五分より多く残り、退く道で本人の前を塞いで③が73〜99秒に延びた（act 0715・0722）。
      //   残りが四割五分を超える分は、本人から二十五歩より遠い者から陣の荷に掛かって留まった事にして去らせる
      {
        const P = rt.player.u.pos, keep = Math.ceil((F.w1N?.() || 0) * 0.45);
        const rest = F.waves.filter((g) => live(g) && !g.general).flatMap((g) => g.units.filter((q) => q.alive && !q.gone && !q.name));
        if (keep > 0 && rest.length > keep) {
          rest.sort((x, y) => dist(y.pos, P) - dist(x.pos, P));
          for (const u of rest.slice(0, rest.length - keep)) if (dist(u.pos, P) > 25) rt.army.despawn(u);
        }
      }
      // 退き始めに白山林の追手が重なって連続して斬るため、本人への刃だけ退く間は和らげる。
      for (const g of F.waves) if (live(g) && !g.general) g.dmgMultPlayer = 0.45;
      for (const g of F.waves) if (live(g) && !g.general) { const al = g.units.filter((q) => q.alive); if (al.length) g.anchor = { x: al.reduce((s, q) => s + q.pos.x, 0) / al.length, z: al.reduce((s, q) => s + q.pos.z, 0) / al.length }; g.order = 'hold'; g.seekRange = 3; g.speed = Math.min(g.speed || 3.6, 3.1); }
      for (const u of F.hideG.units) if (u.alive) { u.target = null; u.watch = null; }
      rt.after(8, () => { if (stopped(rt) || F.stage !== 2) return; for (const g of F.waves) if (live(g) && !g.general && g.order === 'hold') { g.order = 'attack'; g.seekRange = 50; g.focus = F.hideU; } });
      for (const g of F.waves) if (live(g) && g.general) { g.order = 'hold'; g.seekRange = 4; }
      rt.after(3.2, () => { if (!stopped(rt) && F.stage === 2) rt.say('使番', '木下祐久様、お討死！　信吉様の馬も撃たれましてござる', 3); });
      rt.after(10, () => { if (!stopped(rt) && F.stage === 2) { this.wave(rt, { x: CAMP.x + 30, z: CAMP.z + 20 }, 10, null, '水野忠重の手', F.hideU, MIZU); this.general(rt, '水野忠重', { x: CAMP.x + 32, z: CAMP.z + 30 }, MIZU); } });
      rt.after(26, () => { if (!stopped(rt) && F.stage === 2) { this.wave(rt, { x: CAMP.x + 24, z: CAMP.z - 18 }, 10, null, '丹羽氏次の手', F.hideU); this.general(rt, '丹羽氏次', { x: CAMP.x + 34, z: CAMP.z - 28 }, null, 0); } });
      // 11/18 K281：退く道（白山林→檜ヶ根）の間、本人の六十歩内に敵が一人も居なかった（描かずの数え 135〜160秒）。
      //   史実の信吉勢は退く道で横から討たれ続けた。南と北の横から徳川の手を退く道の先へ回り込ませ、駆け抜ける本人と三十〜五十歩で行き合わせる
      // 12/05 08:10 UTC act bot 0754（241秒 退く道で倒れた・傷の九割が榊原の手91・大須賀の手44）：上の和らげ（0.45）は退き始めに居た組だけで、
      //   1.5秒・5秒後に回り込む二つの手は本人へ全き刃のまま、駆ける本人を挟んで討ち切った→ 回り込みの手も退く間は同じ和らげ（③で元に戻る）
      const cut = (dx, dz, n, name, kit) => { const P = rt.player.u.pos; const at = { x: Math.max(HINOKI.x + 24, Math.min(XW - 20, P.x + dx)), z: Math.max(ZN + 16, Math.min(ZS - 16, P.z + dz)) }; const g = this.wave(rt, at, n, { x: Math.max(HINOKI.x + 20, at.x - 6), z: (P.z + HIDE_STOP.z) / 2 }, name, null, kit); if (g) { g.dmgMultPlayer = 0.45; g._cutRoute = true; } return g; };
      rt.after(1.5, () => { if (!stopped(rt) && F.stage === 2) cut(-46, 42, 12, '大須賀康高の手'); });
      rt.after(5, () => { if (!stopped(rt) && F.stage === 2 && cut(-40, -40, 10, '榊原康政の手', SAKA)) rt.say('物見', '横から回り込んで来る！　足を止めるな！', 2.6); });
      // 12/12 12:35 UTC クラウド 長久手の持ち主（天王寺の関所 段2 の敵が少ない）：駆ける本人が始めの二手を百十m 後ろに置き去り、退く道の後ろ半分（205〜221秒）は百m 内の敵が 3〜19 だった。
      //   道の半ばで、もう一手（大須賀の別の手）を道の先の南の藪から横へ当てる（史実の信吉勢は退く道で横から討たれ続けた）。?k1212ban=0 で前
      if (K1212MONO) rt.after(15, () => { if (!stopped(rt) && F.stage === 2 && !F.there) cut(-50, 34, 10, '大須賀康高の手'); });
    } else if (n === 3) {
      rt.say('堀秀政', '鉄砲、構えよ。坂の半ばまで引き付けて撃て！', 2.8);
      // 12/05 11:25 UTC act bot 1120（224秒 ③の丘の西で倒れた・最後の傷は回り込みの大須賀・榊原の手が一太刀45〜49）：退く道の回り込みの二手は
      //   ③でも丘の西で本人に付いたまま全き刃に戻り、囲んで討ち切った→回り込みの手だけ本人への刃 0.45 を残す（数・寄せ・隊どうしの刃は同じ）
      for (const g of F.waves) if (g.dmgMultPlayer === 0.45 && !g._cutRoute) g.dmgMultPlayer = null;
      // 11/18 定時の持ち主の act bot 233秒：信吉の馬廻が一人、白山林の西 (88,−23) で行き先を持ったまま二十秒立った（隊速0）。
      //   ③に入って二十秒と四十秒で、信吉から四十歩より遅れ、本人から五十歩より遠い馬廻は去らせる（落ちのびた事にする）
      const hideStray = () => {
        if (stopped(rt) || F.stage !== 3 || !F.hideU?.alive) return;
        const H = F.hideU.pos, P = rt.player.u.pos;
        for (const u of [...F.hideG.units]) if (u !== F.hideU && u.alive && !u.gone && dist(u.pos, H) > 40 && dist(u.pos, P) > 50) ntLater(rt, u);
      };
      rt.after(20, hideStray); rt.after(40, hideStray);
      // 11/18 K306・K355（センゴク一統記14巻 VOL.124）：堀は草に鉄砲を伏せ、馬上の者を撃ち倒せば百石と約した。落ちて来た信吉の兵には水を二杯だけ
      rt.after(3.4, () => { if (!stopped(rt) && F.stage === 3) rt.say('堀秀政', '草に伏せて火縄を隠せ。馬上の者を一人撃ち倒せば百石じゃ', 3); });
      rt.after(7, () => { if (!stopped(rt) && F.stage === 3) rt.say('組頭', '白山林の落人には水を二杯だけ飲ませよ。すぐ列へ戻せ', 2.8); });
      //   台詞だけでなく姿でも：堀の鉄砲は膝を突いて草に伏せて待つ（狙う敵ができると立って撃つ＝army_anim の _crouch の解け）
      for (const u of F.hori.units) if (u.alive && u.type === 'gun' && !u.mounted) u._crouch = true;
      // 信吉は堀の陣の後ろで息をつく（守る相手が先へ去らない）。④で堀と共に西へ退く
      F.hideU.invuln = true;
      F.hideG.order = 'move'; F.hideG.dest = { ...HIDE_STOP };
      F.hideG.onArrive = (g) => { g.march = false; g.order = 'hold'; g.fixed = true; };
      for (const g of F.waves) for (const u of [...g.units]) if (u.alive && u.pos.x > 60 * WD) ntLater(rt, u);
      // 白山林で崩れた信吉隊は林の奥へ散った（見えない所の兵を残すと、崩れては戻るを繰り返して札が続く）
      if (live(F.camp)) for (const u of [...F.camp.units]) if (u.alive) ntLater(rt, u);
      // 11/18 08:50 定時の act bot：番所を焼いた信吉隊の先手の残り一人が、白山林の陣 (129,−13) に hold のまま301〜426秒の二分立った。
      //   陣の兵と同じく、本人から四十歩より遠い者は林の奥へ散った事にする（近い者は本人に付いて来る兵として残す）
      if (live(F.vanG)) for (const u of [...F.vanG.units]) if (u.alive && !u.gone && dist(u.pos, rt.player.u.pos) > 40) ntLater(rt, u);
      // 榊原の手は南東の香流川を渡り、檜ヶ根の坂を登って来る（白山林からの道は信吉様と連れた兵が走って来るので、その背を突かせない。
      //   同じ日に別の係が見つけた形・11/6 fixc1753 の版から取り込み）。着いてすぐ見える四十〜六十 m に
      // 12/05 13:20 UTC クラウド 長久手の持ち主（⑥写真 190秒・描かずの数え）：③に入った時、本人の四十歩内に味方が二百人余り詰まって兵の枠（236）が埋まり、
      //   榊原の手の三つの寄せが一つも出ず（F.w3 が空）、檜ヶ根の丘に敵が一人も来ないまま③が時で締まった→寄せと二の手の分（三十七人）だけ、
      //   堀の手・本人の組・信吉の馬廻・名のある者・旗持ちを除く名の無い兵を、本人と目から遠い順に外して枠を空ける（数の多い味方の塊から先に減る）
      if (REAL_CAP - activeMen(rt) < 37) {
        const P = rt.player.u.pos, cam = rt.camera?.position, pool = [];
        for (const q of rt.army.groups) if (q && q.units && !q.isPlayerSquad && q !== F.hori && q !== F.hideG && !q.honjin && !q.general) for (const u of q.units) {
          if (u.alive && !u.gone && !u.isPlayer && !u.name && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.isStruct && dist(u.pos, P) > 15 && (!cam || dist(u.pos, cam) > 20)) pool.push(u);
        }
        pool.sort((a, b) => dist(b.pos, P) - dist(a.pos, P));
        for (const u of pool.slice(0, 37 - (REAL_CAP - activeMen(rt)))) rt.army.despawn(u);
      }
      F.w3 = [0, 1, 2].map((i) => this.wave(rt, { x: HINOKI.x + 34 + i * 12, z: HINOKI.z + 52 - i * 6 }, 9, HINOKI, '榊原康政の手', null, SAKA)).filter(Boolean);
      this.general(rt, '榊原康政', { x: HINOKI.x + 56, z: HINOKI.z + 62 }, SAKA, -Math.PI * 0.75);
      F.hori.facing = Math.PI / 4;   // 南東の坂へ向く
      F.w3N = F.w3.reduce((s, g) => s + aliveN(g), 0);
      // 12/05 09:25 UTC act bot 252秒の倒れ：③の丘の西の縁で榊原の手に囲まれ、一太刀19が三つで命 92→30（傷の八割が榊原の手）。
      //   ②の回り込みの手と同じく、榊原の手の本人への刃だけ 0.45 に（数・寄せ・隊どうしの刃は同じ）
      for (const g of F.w3) g.dmgMultPlayer = 0.45;
      //   四十五秒で榊原の二の手が坂の下から登り直す（押し返す山を二つに）
      rt.after(45, () => {
        if (stopped(rt) || F.stage !== 3) return;
        const g = this.wave(rt, { x: HINOKI.x + 46, z: HINOKI.z + 40 }, 10, HINOKI, '榊原康政の手', null, SAKA);
        if (g) { g.dmgMultPlayer = 0.45; F.w3.push(g); F.w3N += aliveN(g); rt.army.play('toki', { x: HINOKI.x + 46, z: HINOKI.z + 40 }, 1.2); rt.say('物見', '榊原の二の手が登って来る！', 2.6); }
      });
      rt.army.play('toki', { x: HINOKI.x + 64, z: HINOKI.z }, 1.4);
      // 堀の手は丘の上に留まり、鉄砲は届く敵を撃ち、槍は登って来た敵とだけ打ち合う（坂を下りて散らばらない・二の1）
      F.hori.order = 'hold'; F.hori.aggro = 7; F.hori.seekRange = 8;
      // 11/21 cloud-21 K467：②で坂の下に控えさせた布陣の塊（F.k467Pre）を、段の始めに堀の陣の前の坂へ一度に走り込ませる（兵は足さない）
      for (const g of F.k467Pre || []) {
        if (!g.count || g.routed) continue;
        g.anchor = { x: HINOKI.x + 16 + (g._k467i - 1) * 12, z: HINOKI.z + 16 }; g.aggro = 7; g.seekRange = 11; g.allOutRun = true; g.morale = Math.max(g.morale || 0, 90);
      }
    } else if (n === 4) {
      // 家康の本隊が御旗山（檜ヶ根と仏ヶ根の間）に金扇の馬印を立てる。堀はそれを見て退く（battle_learn 四・十の3）
      this.honjinUp(rt);
      // 堀が丘を退いた後に幟の林だけが残らないよう、退き始めて二十秒で檜ヶ根の幟を下ろす
      rt.after(20, () => { for (const f of F.horiFlags || []) f.visible = false; });
      rt.say('使番', '御旗山に金扇の馬印！　家康の本隊が池田・森の後ろへ回っておりまする！', 3.2);
      rt.after(3.4, () => { if (!stopped(rt) && F.stage === 4) rt.say('堀秀政', 'あの金扇は家康自らぞ。わしは深追いせず退く。おぬしは南の仏ヶ根の武蔵守の旗へ走れ', 3.4); });
      // 11/17 K355（センゴク一統記14巻）：家康は重い大具足でなく小具足の軽い姿で、騎馬の先頭に立って駆けた
      rt.after(7.4, () => { if (!stopped(rt) && F.stage === 4) rt.say('物見', '家康は大具足でなく軽い小具足じゃ。自ら馬の先頭に立って駆けて来まする！', 3.2); });
      // 11/18 cloud-06（中学生の bot：仏ヶ根へ98m 走る間に30秒、印だけで何も起きず迷った）：走る道の途中に南の鉄砲の音と組頭の声を置く（戦の筋は変えない）
      rt.after(15, () => { if (!stopped(rt) && F.stage === 4) { const p = rt.player.u.pos; rt.army.play?.('gun', { x: p.x + 30, z: p.z + 40 }, 1.2); rt.say('組頭', '南で鉄砲じゃ！　武蔵守様の陣が撃たれておる、急げ！', 2.8); } });
      rt.after(25, () => { if (!stopped(rt) && F.stage === 4) rt.say('足軽', '鬼武蔵の旗が見えた！　あの丘の先じゃ！', 2.6); });
      F.hori.order = 'move'; F.hori.dest = { x: EXIT.x + 6, z: EXIT.z + 12 }; F.hori.speed = 3.6; F.hori.march = true;
      F.hori.onArrive = (g) => { g.march = false; g.order = 'hold'; };
      F.hideG.fixed = false; F.hideG.order = 'move'; F.hideG.dest = { x: EXIT.x - 4, z: EXIT.z + 4 }; F.hideG.speed = 3.8; F.hideG.march = true;
      // 信吉は細ヶ根の堀の旗の後ろで止まる（消すと「味方の大将が討たれた」と出る）
      // 12/05 05:05 UTC act bot 521・557秒（敵を前に20秒）：着いた馬廻が細ヶ根 (−86,−16) で aggro 1 のまま、追手を前に立った→着いたら十歩内の追手へ出る（信吉は invuln で討たれない）
      F.hideG.onArrive = (g) => { g.march = false; g.order = 'hold'; g.fixed = true; g.aggro = 10; };
      for (const g of F.waves) for (const u of g.units) if (u.alive) rt.army.despawn(u);
      if (live(F.camp)) for (const u of F.camp.units) if (u.alive) rt.army.despawn(u);
      if (live(F.vanG)) for (const u of F.vanG.units) if (u.alive && !u.gone) rt.army.despawn(u);
      // 仏ヶ根の池田恒興・元助・森長可（引き返して陣を構えた。本物の兵の枠のため、この段で置く）
      // 11/28 09:35 UTC クラウド 長久手の持ち主（K564）：mem=3 の毎コマの数えで 249秒 209（予算180）。池田・森の三隊64人と本陣の旗本が一コマ二人ずつ揃う間に一秒半の見回りが追いつかなかった。
      //   記憶の少ない携帯だけ、立てる前に三隊と本陣の旗本の分（九十）を空ける
      // 11/28 09:40 UTC 同：mem=4 では 257秒 230（予算205）。③の共通の新手（敵の「新手」・味方の「味方の新手」）が檜ヶ根に残ったまま仏ヶ根の三隊が立った。
      //   記憶の少ない携帯だけ、④に入る時に本人から三十m 外の新手を下げる（④は走る段で、新手は畳む段 reserveFold）
      // 12/12 22:30 UTC 重さ：仏ヶ根の三隊（池田恒興・元助・森の馬上の将）を段4の始めの一コマから〇・一秒後へ（段の始めの 58ms を二つに）。段5へ先に入れば段5の始めで立てる。?k1212hj2=0 で前
      // 12/12 23:10 UTC 重さ：三隊（馬上の将三人と兵六十）を一コマで立てると 40〜61ms → 外す（memTrim）のを〇・一秒・一コマ一隊ずつ〇・一六／〇・二二／〇・二八秒。段5へ先に入れば残りをその場で全部。?k1212hj3=0 で前
      let hk = 0; const o = { facing: E, width: 7, aggro: 8, speed: 3.6, order: 'hold', noRout: true, dmgMult: 0.5, fullStrength: !(memCap() < REAL_CAP), queue: 'rest', noRetinue: true };
      const hotokeMk = [
        () => { F.ikeG = allyGroup(rt, { ...o, name: '池田恒興の旗本', anchor: { x: HOTOKE.x - 8, z: HOTOKE.z + 18 } },
          fl([{ type: 'busho', n: 1, o: { name: '池田恒興', horse: true } }, { type: 'samurai', n: 7 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], 'ageha')); },
        () => { F.ikeSaki = allyGroup(rt, { ...o, name: '池田元助の先手', anchor: { x: HOTOKE.x + 6, z: HOTOKE.z + 20 } },
          fl([{ type: 'busho', n: 1, o: { name: '池田元助', horse: true } }, { type: 'ashigaru', n: 12, o: { flagScale: 1 } }, { type: 'gun', n: 5 }, { type: 'samurai', n: 6 }], 'ageha')); },
        () => { F.moriG = allyGroup(rt, { ...o, name: '森長可の旗本', anchor: { x: HOTOKE.x + 4, z: HOTOKE.z - 6 } },
          fl([{ type: 'busho', n: 1, o: { name: '森長可', horse: true } }, { type: 'samurai', n: 7 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], 'tsuru')); },
      ];
      const hotokeUp = (all = true) => {
      if (hk === 0) {
      if (memCap() < REAL_CAP) { const P = rt.player.u.pos; for (const g of rt.army.groups) if (g && !g.isPlayerSquad && (g.isReserve || g.name === '新手' || g.name === '味方の新手')) for (const u of g.units) if (u.alive && !u.gone && !u.name && !u.isPlayer && dist(u.pos, P) > 30) rt.army.despawn(u); }
      this.memTrim(rt, 90);
      hk = 0.5; if (!all) return;   // 外すコマと立てるコマを分ける
      }
      if (hk === 0.5) hk = 0;
      while (hk < 3) { hotokeMk[hk++](); if (!all) break; }
      if (hk < 3) return;
      F.hotokeUp = null;
      // o の訳：11/28 12:30 noRetinue：下の general() の訳と同じ（将だけ先に作ると、共通の旗本の足し（retinueList）が将一人を見て十四人を足し、残りの兵と合わせて倍になった）   // 記憶4GB 以下の携帯（予算180・205）だけ三隊を味方の常の割り（0.65）に。将は残す（09:35 の数えで 249秒 209）   // 11/27 K582 cloud-06：三隊・60人を一コマで作り 300ms 止まった。将はすぐ・兵は一コマ二人
      F.moriU = F.moriG.units.find((u) => u.name === '森長可');
      // 兵の反撃と将の持ち場を分ける。将まで敵を追い続けると、固定の行き先から
      // 三十五歩以内で最期を見届けられず、森・元助・恒興の段が進まなくなる。
      F.hotokeLords = [F.moriG, F.ikeSaki, F.ikeG].map((g) => ({
        u: g.units.find((q) => q.type === 'busho'), x: g.anchor.x, z: g.anchor.z,
      }));
      // 森の旗本の後ろに鶴丸の大きな幟（④の目標の「森長可様の旗」がどれか、遠くから分かるように）
      const moriUp = () => { if (rt.scene && rt.world && !F.moriNobori) {
        F.moriNobori = true;
        F.moriFlags = [];
        for (const [dx, dz] of [[-5 * WD, -3 * WD], [-5 * WD, 3 * WD]]) {
          const x = HOTOKE.x + 4 + dx, z = HOTOKE.z - 6 + dz;
          const flag = nobori(rt.world, x, z, 'tsuru', 7);
          // 檜ヶ根から来る主人公に布の正面を向け、鶴丸が細い線にならないようにする。
          flag.rotation.y = Math.atan2(HINOKI.x - x, HINOKI.z - z);
          rt.scene.add(flag);
          F.moriFlags.push(flag);
        }
      } };
      if (K1212HJ2) rt.after(0.18, () => { if (!stopped(rt)) moriUp(); }); else moriUp();
      // 11/18 08:10 持ち主 ⑥（420秒の写真）：仏ヶ根の池田の陣が十数人の薄い組に見え、二万の中入りの主力に見えない。
      //   恒興の旗本と元助の先手の後ろ（西）に揚羽蝶の幟十本を二段互い違いに立て、幟の林に（束で描くので軽い）。恒興の討死で倒す
      if (rt.scene && rt.world && !F.ikeFlags) {
        F.ikeFlags = [];
        const ikeUp = (i0, i1) => { if (!stopped(rt)) for (let i = i0; i < i1; i++) {
          const row = i % 2, x = HOTOKE.x - 16 - row * 5, z = HOTOKE.z + 8 + i * 3.2;
          const flag = nobori(rt.world, x, z, 'ageha', 5.5 + row * 0.8);
          flag.rotation.y = Math.atan2(1, 0);   // 布の面を東（寄せの来る方）へ
          rt.scene.add(flag); F.ikeFlags.push(flag);
        } };
        if (K1212HJ2) { rt.after(0.3, () => ikeUp(0, 5)); rt.after(0.42, () => ikeUp(5, 10)); } else ikeUp(0, 10);
      }
      for (const u of [...F.ikeG.units, ...F.ikeSaki.units, ...F.moriG.units]) if (u.type === 'busho') u.invuln = true;
      }; F.hotokeUp = hotokeUp; if (K1212HJ2 && K1212HJ3) { for (const t of [0.1, 0.16, 0.22, 0.28]) rt.after(t, () => { if (!stopped(rt)) F.hotokeUp?.(false); }); } else if (K1212HJ2) rt.after(0.1, () => { if (!stopped(rt)) F.hotokeUp?.(); }); else hotokeUp();
    } else if (n === 5) {
      F.hotokeUp?.();
      // 東から井伊の赤備え（正面）、北東の御旗山から家康の旗本の先手（右翼）。挟まれる
      rt.say('森長可', '家康め、来おったか。鬼武蔵の槍を見せてくれる！', 2.8);
      sfx('horagai', 1);
      for (const g of F.waves) for (const u of g.units) if (u.alive && dist(u.pos, HOTOKE) > 60) rt.army.despawn(u);
      // 11/18 夜50-36 act bot 374秒：退く堀の手の侍が一人、檜ヶ根 (7,-12) に残って行き先を持ったまま二十秒立った。
      //   ⑤に入って十秒と三十秒で、組の塊から三十五歩より遅れ、本人から五十歩より遠い堀の兵は去らせる（細ヶ根へ退き切った事にする）
      const horiStray = () => {
        if (stopped(rt) || !live(F.hori)) return;
        const c = F.hori.center(), P = rt.player.u.pos;
        for (const u of [...F.hori.units]) if (u.alive && !u.gone && u.type !== 'busho' && dist(u.pos, c) > 35 && dist(u.pos, P) > 50) ntLater(rt, u);
      };
      rt.after(10, horiStray); rt.after(30, horiStray);
      // 布陣図：徳川は右（北・御旗山の側）に家康の旗本、左（南東）に井伊の赤備え。赤備えは東の正面から森・池田の先手へ
      // 12/12 21:00 UTC クラウド 長久手の持ち主（重さ・_f19_hikkakari 描かず）：段5の始め 333.2秒に赤備え二組と井伊直政の旗本を一コマで作り 57ms（spawn 42ms）
      //   →二組目と井伊直政は〇・二五秒・〇・五秒後に（数・並び同じ）。?k1212hj=0 で前
      if (!K1212HJ) {
        F.aka = [0, 1].map((i) => this.akazonae(rt, { x: HOTOKE.x + 54, z: HOTOKE.z - 6 + i * 22 }, HOTOKE));
        this.general(rt, '井伊直政', { x: HOTOKE.x + 76, z: HOTOKE.z + 14 }, AKA);
      } else {
        F.aka = [this.akazonae(rt, { x: HOTOKE.x + 54, z: HOTOKE.z - 6 }, HOTOKE)];
        rt.after(0.25, () => { if (!stopped(rt) && F.stage === 5) F.aka.push(this.akazonae(rt, { x: HOTOKE.x + 54, z: HOTOKE.z + 16 }, HOTOKE)); });
        rt.after(0.5, () => { if (!stopped(rt) && F.stage === 5) this.general(rt, '井伊直政', { x: HOTOKE.x + 76, z: HOTOKE.z + 14 }, AKA); });
      }
      // 森長可は先手の前の持ち場に留まって槍を振るう（名が見える所で最期を迎える）
      // 11/18 15:00 act bot：元助の先手二十五人が攻めのまま、五十歩先に来る赤備えを待って二十秒立った（341・366秒）。
      //   先手は赤備えの正面へ出て槍を合わせる（元助本人は持ち場へ引き戻されるので最期は見届けられる）。
      F.moriG.order = 'hold'; F.moriG.seekRange = 8; F.ikeSaki.order = 'attack'; F.ikeSaki.seekRange = 60;
      // 18:05 歴史好き bot 330秒（★★）：まだ立った＝攻めの号令でも敵が三十八歩より遠いと兵は十四歩までしか寄らない（army_think engage）。
      //   先手を赤備えの来る道の半ばまで駆けさせ、着いたら攻めへ（そこで赤備えと槍を合わせる）
      F.ikeSaki.order = 'move'; F.ikeSaki.dest = { x: HOTOKE.x + 22, z: HOTOKE.z + 14 };
      F.ikeSaki.onArrive = (g) => { g.order = 'attack'; g.seekRange = 60; };
      rt.after(14, () => {
        if (stopped(rt) || F.stage !== 5) return;
        // 家康の旗本の先手は右翼（北東の御旗山の側）から森の旗へ下りて来る
        // 11/18 16:55 act bot 348・380秒：二つ目の先手が御旗山の本陣の旗本 (80,48) の横に生まれ、攻めの号令のまま 1.8m で詰まって二十秒立った
        //   → 二つの先手を本陣の旗本から十五歩より離して生ませる（西へ六歩寄せる）
        F.side = [0, 1].map((i) => this.wave(rt, { x: HOTOKE.x + 10 + i * 14, z: HOTOKE.z - 36 }, 12, HOTOKE, '徳川家康の旗本の先手'));
        // 12/05 08:15 UTC act bot 0757（370秒 ⑤で倒れた・傷の六割が家康の旗本の先手87・(27,35) で九秒囲まれ60）：二十四人の先手が全き刃のまま
        //   本人を囲んだ（赤備えは akaDuel で二人まで・0.55 なのに）→ 先手の本人への刃を 0.7 に（数と寄せは変えない）
        for (const g of F.side) if (g) g.dmgMultPlayer = 0.7;
        rt.army.play('toki', { x: HOTOKE.x + 26, z: HOTOKE.z - 32 }, 1.6);
        rt.say('物見', '北東の御旗山から金扇の旗本が！　挟まれまする！', 2.8);
      });
      // 水野の鉄砲組が東の畑の際から撃ちかける（森長可を撃った杉山孫六は水野家の鉄砲足軽・battle_learn 六）
      const mizunoUp = () => {
        if (stopped(rt) || F.stage !== 5 || F.mizunoGun) return;
        // 遠くの味方が枠を塞いでいる時は先に空け、鉄砲組を待たせ続けない。
        if (activeMen(rt) + 8 > memCap()) this.freeFar(rt, activeMen(rt) + 8 - memCap());
        this.memTrim(rt, 8);
        // 空けられない時も、鉄砲組そのものを省かない。
        if (activeMen(rt) + 8 > REAL_CAP) { rt.after(2, mizunoUp); return; }
        F.mizunoGun = enemyGroup(rt, { faction: 'tokugawa', name: '水野忠重の鉄砲組', anchor: { x: HOTOKE.x + 34, z: HOTOKE.z - 22 }, facing: W, width: 6, formation: 'line', morale: 90, dmgMult: 0.4,
          // 射撃位置を守る隊。隊の自由判断を止め、護衛も射手も持ち場から応戦する。
          order: 'hold', guard: true, noAI: true, seekRange: 10, aggro: 4, speed: 3.4, noRout: true }, dressT([{ type: 'gun', n: 6 }, { type: 'ashigaru', n: 2, o: { flagScale: 1 } }], { ...TOKU, flag: 'mizuno' }));
        F.waves.push(F.mizunoGun);
        rt.say('物見', '東の畑の際に水野の鉄砲！　武蔵守様を狙うておりまする！', 2.8);
      };
      rt.after(30, mizunoUp);
      // 11/18 15:20 act bot（6回とも「簡単すぎる」・受けた傷 侍・足軽0）：赤備えの徒の侍・足軽は近い池田・森の兵とだけ斬り合い、本人へ来ない。
      //   ⑤の間、本人の十八歩内で狙いの無い赤備えの徒を二人まで本人へ向ける（命が四割を切ったら向けない）
      const akaDuel = () => {
        if (stopped(rt) || F.stage !== 5) return;
        const P = rt.player.u;
        if (P.alive && P.hp > P.maxHp * 0.4) {
          let on = 0;
          const near = [];
          for (const g of F.aka || []) if (live(g)) for (const u of g.units) {
            if (!u.alive || u.gone || u.fleeing || u.mounted || !(u.type === 'samurai' || u.type === 'ashigaru')) continue;
            const d = dist(u.pos, P.pos);
            if (u.target === P) { on++; continue; }
            if (d < 40 && !u.atk) near.push([d, u]);   // 11/18 23:20 せっかち bot 372〜437秒（★★ 65秒 敵もいない）：赤備えは前へ出た元助の先手とだけ斬り合い、森の旗の前の本人に届かなかった→ 四十歩内から呼ぶ
          }
          near.sort((a, b) => a[0] - b[0]);
          for (const [, u] of near.slice(0, Math.max(0, 2 - on))) { u.target = P; u.moveTo = null; u.aiT = 2; }
        }
        rt.after(3, akaDuel);
      };
      rt.after(20, akaDuel);
      // 12/12 05:10 UTC クラウド 長久手の持ち主（台帳 12/05 21:35 の未①・act bot 4遊び みな「名のある将 本人0」）：
      //   名のある将（井伊・榊原・大須賀・水野）は史実で討たれず討てない作りのため、本人が名乗る敵と斬り合う場が無かった。
      //   本人が仏ヶ根に着いて二十秒、赤備えの物頭（名は役名だけ・史実の人名は使わない）が手の者三人と名乗って本人へ来る（小牧の丹羽氏重と同じ形）。
      //   本人への刃は 0.55（赤備えの徒と同じ並び）・名乗った後は崩れず本人を的にし続ける。空きが無ければ二秒待って出し直す
      const monogashira = () => {
        if (stopped(rt) || F.stage !== 5 || F.akaMono) return;
        if (!F.there) { rt.after(2, monogashira); return; }
        if (activeMen(rt) + 4 > memCap()) this.freeFar(rt, activeMen(rt) + 4 - memCap());
        this.memTrim(rt, 4);
        if (activeMen(rt) + 4 > REAL_CAP) { rt.after(2, monogashira); return; }
        const P = rt.player.u;
        const at = { x: Math.max(-XW + 4, Math.min(XW - 4, P.pos.x + 18)), z: Math.max(ZN + 4, Math.min(ZS - 4, P.pos.z + 4)) };
        const g = enemyGroup(rt, { faction: 'tokugawa', name: '井伊の物頭', anchor: at, facing: W, fleeDir: { x: 1, z: 0 }, width: 2, formation: 'dense', morale: 99, dmgMult: 0.4,
          dmgMultPlayer: 0.55, order: 'attack', seekRange: 40, aggro: 30, speed: 4, noRout: true, noAI: true,
          // 12/12 22:25 UTC 重さ：物頭と共通の旗本の足し十五人を一コマで作り 52ms（379.7秒）→物頭だけ今のコマ・残りは一コマ二人ずつ（数・並び同じ）。?k1212hj2=0 で前
          ...(K1212HJ2 ? { queue: 'rest', onFull: (q) => { for (const u of q.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); } } } : {}) },
          dressT([{ type: 'busho', n: 1, o: { name: '井伊の物頭', horse: false } }, { type: 'samurai', n: 3, o: { keep: true } }], AKA));
        if (!g) { rt.after(2, monogashira); return; }
        for (const u of g.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); }
        F.waves.push(g); F.akaMono = g;
        rt.say('井伊の物頭', '井伊兵部が手の者なり！　鬼武蔵の手の者、いざ勝負！', 2.8);
        const chase = () => {
          if (stopped(rt) || F.stage !== 5 || !live(g)) return;
          const Q = rt.player.u;
          if (Q.alive) for (const u of g.units) if (u.alive && !u.gone && u.type === 'busho') { u.fleeing = false; u.target = Q; u.moveTo = null; u.aiT = 2; }
          rt.after(1, chase);
        };
        chase();
      };
      rt.after(20, monogashira);
      // 百四十秒から、主人公が武蔵守の 35m 内に戻るまで待つ。離れたまま時だけで討死させない。
      const moriEnd = () => {
        if (stopped(rt) || F.stage !== 5) return;
        const m = F.moriU, P = rt.player.u.pos;
        // 先に赤備えが動き出しても、本人が仏ヶ根に着くまでは目標を飛ばさない。
        if (!F.there || rt.t - F.at0 < 12) { rt.after(1, moriEnd); return; }
        // 11/19 03:25 中学生 bot：命が赤くなって退いた本人を待ち、⑤が百七十秒に延びた→段に入って百十秒を過ぎたら見ていなくても討死を知らせる
        if (m && m.alive && dist(m.pos, P) > 35 && rt.t - F.st0 < 110) { rt.after(1, moriEnd); return; }
        this.fall(rt, F.moriG, '森長可', '森武蔵守様、眉間を撃たれお討死！', true);
        // 元助も主人公の見える所で最期を迎える。森の討死からの時刻だけで消さず、見届けてから救援へ進む。
        const motosukeEnd = () => {
          if (stopped(rt) || F.stage !== 5) return;
          const u = F.ikeSaki?.units.find((q) => q.name === '池田元助' && q.alive);
          if (u && dist(u.pos, rt.player.u.pos) > 35 && rt.t - F.st0 < 125) { rt.after(1, motosukeEnd); return; }
          this.fall(rt, F.ikeSaki, '池田元助', '之助様、安藤直次に討たれましてござる！');
          const go = () => { if (stopped(rt) || F.stage !== 5) return; if (TRY1 && F.moriU?.alive && !F.moriU.gone && rt.t - F.st0 < 240) { rt.after(1, go); return; } this.stage(rt, 5.5); };   // K516 12/24：森が倒れる前に「武蔵守様お討死」を言わない（?try=1）
          rt.after(5, go);
        };
        rt.after(8, motosukeEnd);
      };
      //   森長可の強引な反撃：四十秒で鶴丸の旗本が赤備えへ突きかかる（激戦）。榊原の旗も見える。撃たれるのは百四十秒から
      rt.after(32, () => {   // 11/19 07:10 クラウド 長久手の持ち主：40→32秒（森の討死を46秒へ早めたのに合わせる）
        if (stopped(rt) || F.stage !== 5 || !live(F.moriG)) return;
        // 反撃相手が四十歩ほど離れても探せるようにする。二十六歩では旗のそばで止まる。
        // 横隊の後列は近い敵だけに応戦するため、反撃時は密集して全列で押す。
        F.moriG.formation = 'dense';
        F.moriG.order = 'attack'; F.moriG.seekRange = 50; F.moriG.aggro = 18;
        rt.say('森長可', '押し返せ！　赤備えなど蹴散らせぇ！', 2.8);
        rt.army.play('toki', { x: HOTOKE.x + 20, z: HOTOKE.z - 4 }, 1.3);
      });
      rt.after(44, () => {   // 11/19 07:10：58→44秒（討死の前に榊原の旗が見えるように）
        if (stopped(rt) || F.stage !== 5) return;
        // 檜ヶ根の榊原隊は④で去っている。知らせだけにせず、御旗山の麓へ旗本を置く。
        const g = this.general(rt, '榊原康政', { x: HOTOKE.x + 20, z: HOTOKE.z - 32 }, SAKA);   // 本陣の旗本の脇で詰まらないよう西へ六歩
        if (!g) return;
        g.order = 'move'; g.dest = { x: HOTOKE.x - 8, z: HOTOKE.z + 18 }; g.seekRange = 30;
        g.onArrive = (q) => { q.order = 'attack'; };
        // 途中の斬り合いで六割が持ち場に揃わなくても、移動の下知を残し続けない。
        // 回り込む時間を取った後は、その場から池田の手へ攻め掛かる。
        rt.after(24, () => {
          if (stopped(rt) || F.stage !== 5 || !live(g) || g.routed || g.order !== 'move') return;
          g.onArrive = null; g.dest = null; g.order = 'attack';
        });
        rt.say('物見', '御旗山の麓にも榊原の「無」の旗！　池田様の横へ回っておりまする！', 3.2);
      });
      rt.after(40, () => { if (!stopped(rt) && F.stage === 5) rt.say('森長可', 'まだじゃ……まだ鬼武蔵は倒れぬぞ！', 2.8); });
      rt.after(36, () => { if (!stopped(rt) && F.stage === 5) rt.say('池田元助', '武蔵守殿の旗が揺らいだ！　支えよ、支えよ！', 2.8); });
      rt.after(46, moriEnd);   // 11/19 07:10 クラウド 長久手の持ち主：56→46秒（段5 仏ヶ根が87〜93秒・一戦7分半）   // 11/19 クラウド 長久手の持ち主：66→56秒（act bot 一戦 7分半〜8分半）   // 11/18 23:20 クラウド 長久手の持ち主：80→66秒（せっかち bot 586秒・7分を超える★★）   // 11/18 K365 iMac n-k15：100→80秒（戦が698秒）。11/17 K358 iMac n-k15：140→100秒（⑤が176秒・戦が11〜12分）
    } else if (n === 6) {
      // 大きな札は共通の「〇〇が討たれた」に任せる（重ねると共通の札が出られず毎コマ出し直す）。退く下知は台詞で
      rt.say('使番', '勝入様・之助様・武蔵守様、お討死！　西の細ヶ根の堀様の旗まで退かれよ！', 3.4);
      F.menN0 = Math.max(F.menN0r || 0, aliveN(F.men));
      // 堀隊が道で遅れていても、細ヶ根への移動を打ち切らない。
      // 到着後の構えは④で渡した onArrive に任せる。
      if (F.hori.order !== 'move') F.hori.order = 'hold';
      for (const g of [F.moriG, F.ikeG, F.ikeSaki]) if (live(g)) { g.routed = true; g.order = 'retreat'; g.dest = { ...EXIT }; routOff(g); g.onArrive = () => { for (const u of g.units) if (u.alive) rt.army.despawn(u); }; }
      // 仏ヶ根で戦った徳川の組は、主人公から離れた者を去らせ、追手（赤備え）の枠を空ける
      const P = rt.player.u.pos;
      for (const g of F.waves) if (live(g)) for (const u of g.units) if (u.alive && !u.gone && (g.general || dist(u.pos, P) > 30)) rt.army.despawn(u);
      // 11/22 クラウド 長久手の持ち主：携帯の見なし act bot 五遊びのうち三遊びで、退きの下知の時に本人の二十五歩内に仏ヶ根の徳川勢が四十五〜七十五人残り、
      //   十人に囲まれて（寄10・速0）六十〜百秒動けず、この段が162〜238秒（一戦 579・602秒）。近い六人だけ本人と打ち合い、残りは首を取る間（八秒）その場で一歩退かせる。
      //   消さないので兵は見えたまま、八秒の後はまた追ってくる（追手の赤備えは別）
      const near = [];
      // 布陣から来た徳川の備も退路を塞ぐため、台本の寄せと同じように囲みを緩める。
      for (const g of rt.army.groups) if (g.team === 1 && !g.honjin && live(g)) for (const u of g.units) if (u.alive && !u.gone) { const d = dist(u.pos, P); if (d < 30) near.push([d, u]); }
      near.sort((a, b) => a[0] - b[0]);
      for (const [d, u] of near.slice(6)) {
        const k = 3 / (d || 1);
        u.target = null; u.watch = null; u.moveTo = { x: u.pos.x + (u.pos.x - P.x) * k, z: u.pos.z + (u.pos.z - P.z) * k }; u.aiT = 8;
      }
      // 11/19 02:15 クラウド 長久手の持ち主：中学生 bot 496秒で倒れた（⑥で赤備えの騎馬28が三度・侍28）。⑤の赤備えの本人への刃（dmgMultPlayer 1）が退く段にも残り、
      //   追手の「騎馬の一撃で十秒に倒さない（0.34）」も上書きしていた。退く段は本人への刃を半分強に（追われる怖さの傷は残す）
      //   11/19 04:20 中学生 bot 0410 476秒で倒れた（退く段に残った家康の旗本の先手の侍・榊原の旗本の騎馬に囲まれ、組の刃 0.6 のまま）→ 残る組の全部を 0.55 に
      for (const g of rt.army.groups) if (g.team === 1 && !g.honjin && live(g)) g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.55);
      // 11/16 iMac act bot：味方の新手（共通の待つ備）は攻めの号令のまま仏ヶ根に残り、敵を十 m 前に二十秒立った（605秒・16回）。
      //   退きの下知で、遠い組は消し、近い組は細ヶ根へ一緒に退く
      for (const g of rt.army.groups) {
        if (g.team !== 0 || !(g.isReserve || g._rsv) || !live(g)) continue;
        if (dist(g.center(), P) > 35) { for (const u of [...g.units]) if (u.alive && !u.gone) ntLater(rt, u); continue; }
        g.stay = false; g.focus = null; g.order = 'move'; g.dest = { x: EXIT.x + 8, z: EXIT.z + 6 }; g.aggro = 6; g.seekRange = 8;
        g.onArrive = (q) => { q.order = 'hold'; q.stay = true; };
        for (const u of g.units) { u.target = null; u.moveTo = null; }
      }
      if (rt.flags._dr) rt.flags._dr.A.length = 0;   // 待つ味方の新手も新しく並べない（下で reserveNoAlly）
      // 同 bot：敵の新手も仏ヶ根の北 (15,98) で攻めのまま、五 m の味方を前に二十秒立った（587秒・9回）。追手は赤備えに任せ、本人から遠い敵の新手は去らせ、近い者は本人へ向ける
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !(g.isReserve || g._rsv) || !live(g)) continue;
        if (dist(g.center(), P) > 30) { for (const u of [...g.units]) if (u.alive && !u.gone) ntLater(rt, u); continue; }
        //   11/19 04:20 同 0410：名指しで本人へ向けると一手目の追手（名指し）と重なって本人ひとりを囲んだ→ 名指しはせず、近い敵（落ち武者・殿・本人）に掛からせる
        g.stay = false; g.order = 'attack'; g.focus = null; g.aggro = 14; g.seekRange = 30; g.dmgMultPlayer = 0.55;
      }
      // 仏ヶ根の旧手が退路まで重なって追い続けると、新しい追手と挟まれて動けない。
      // 赤備えは残し、他の旧手は目の前から東へ引かせる。追撃は次に出る赤備えが担う。
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.honjin || !live(g) || (F.aka || []).includes(g)) continue;
        g.stay = false; g.noAI = true; g.march = false; g.focus = null;
        g.order = 'retreat'; g.dest = { x: 170 * WD, z: 60 * WD }; g.onArrive = null; g.aggro = 0; g.seekRange = 0;
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.watch = null; u.moveTo = null; }
      }
      F.nextPursuit = rt.t + 2;
      Retreat.start(rt, this.ctx(rt));
    }
  },

  // 段の中身（t03b_nagakute/*.js）へ渡す道具
  ctx(rt) {
    const F = rt.flags;
    return { RETREAT_T, CAMP, HOTOKE, EXIT, fl, dressT, live, aliveN, pushWave: (g) => F.waves.push(g), fall: (g, name, line) => this.fall(rt, g, name, line),
      next: () => this.stage(rt, F.stage === 0.5 ? 1 : 6), aka: (at, to) => this.akazonae(rt, at, to) };
  },
  // 11/18 K358：本物の兵が上限に当たり、檜ヶ根の二の手・仏ヶ根の赤備えが出ず、本人が百秒ほど敵の来ない丘に立っていた（描かずの通し）。
  //   寄せ手を出す時は、本人から九十 m より遠い名の無い味方を遠い順に退かせて枠を空ける（近くの厚みは残す）
  freeFar(rt, need) {
    const P = rt.player.u.pos;
    const far = rt.army.units.filter((u) => u.alive && !u.gone && u.team === 0 && !u.isPlayer && !u.isStruct && !u.name && u.type !== 'busho' && !u.group?.honjin && !u.isCourier && !(K1226MN && u.group === rt.flags.men) && dist(u.pos, P) > 90);
    far.sort((a, b) => dist(b.pos, P) - dist(a.pos, P));
    let gone = 0; for (const u of far) { if (gone >= need) break; if (ntDespawn(rt, u)) gone++; }
    // 11/22 12:20 クラウド 長久手の持ち主（K564）：記憶4GB 以下の携帯では、寄せの前に両軍の布陣の表の厚みの備（_fujinRow）の名の無い徒も、七十m 外から頭一人まで外す
    //   （80秒の大須賀の寄せで本物の兵が予算205を越えて240まで上がった）。記憶の多い端末とパソコンは今まで通り
    need -= gone;
    if (need > 0 && memCap() < REAL_CAP) {
      const cam = rt.camera?.position;
      for (const g of rt.army.groups) {
        if (need <= 0) break;
        if (!g._fujinRow || g.isPlayerSquad || !g.units) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.name && !u.isPlayer && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.atk && dist(u.pos, P) > 70 && (!cam || dist(u.pos, cam) > 70));
        for (const u of us.slice(1)) { if (need <= 0) break; if (ntDespawn(rt, u)) need--; }
      }
    }
  },
  // 記憶4GB 以下の携帯で、予算の十人下を越えた分を外す（update の一秒半ごとの見回りと、寄せを出す直前に呼ぶ。extra＝これから出す人数）
  // 11/28 09:20 UTC クラウド 長久手の持ち主（K564）：mem=3 の毎コマの数えで 28秒 185・118秒 202・271秒 207。一秒半の見回りの合間に寄せ・旗本・赤備えが一度に出て
  //   予算180を越えた（寄せは freeFar の味方九十m 外しか外さず、六割は必ず出す）。寄せの前にもこの外しを、出す人数を足して回す
  memTrim(rt, extra) {
    if (!(TOUCH && rt.player?.u)) return;
    // 11/28 18:00 UTC クラウド 長久手の持ち主（K564）：記憶の分からない iPhone（15 Pro・16 Pro など MEM_BUDGET.real 無し）の描かずの数えで
    //   始めの百秒 255〜273・270秒 252（上限250越え）。伊賀・越前と同じく、予算が無くても戦の上限（realCapOf＝250）で外す
    const bud = realCapOf(rt.def);
    let over = extra + (rt.army.pendingSpawn || 0); for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;   // 組み立て待ちも数える（activeMen と同じ）
    // 11/22 15:00 同：三秒の間に寄せや新手が出て、数えた時に予算を206〜215 と少し越えた（mem=4 の描かずの数え 40〜100秒・320秒）。外す時は予算より十人下まで外す
    if (over > bud - 10) over -= bud - 10; else over = 0;
    if (over > 0) {
      const me = rt.player.u.pos, cam = rt.camera?.position, pt = rt.player.u.team;
      const plain = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho';
      for (const [ally, R] of (K1211T ? [[false, 80], [true, 60]] : [[true, 60], [false, 80]])) {   // 12/11 kaito_play_1211 の30：越えた分は遠い敵の待つ備から先に外す（前は味方から）
        if (over <= 0) break;
        const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
        const gs = [];
        for (const g of rt.army.groups) {
          // 11/22 12:20 同：80秒の山（240）は布陣の表の厚みの小さな備（_fujinRow・三〜六人）が遠くで move/attack のまま残っていた。表の備は持ち場を問わず遠ければ頭一人まで減らす
          const fill = !!g._fujinRow;
          if (g.isPlayerSquad || (K1226MN && g === rt.flags.men) || g.routed || !g.units || (g.team === pt) !== ally) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          // 11/22 15:20 同：300〜320秒（仏ヶ根の本戦）に味方の堀秀政の手が百八十m 先で move のまま九人残り、予算を越えた。動いている組も百二十m 外なら外す
          if (g.order !== 'hold' && !fill && us.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 120 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 120))) continue;
          const keep = fill ? 1 : ally ? 3 : 5;
          if (us.length <= keep || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) || !far(u.pos))) continue;
          let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; }
          gs.push({ us, keep, d: Math.hypot(cx / us.length - me.x, cz / us.length - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us, keep } of gs) {
          if (over <= 0) break;
          const cut = us.filter(plain).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > keep; k++) { try { if (ntDespawn(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
        }
      }
      for (const g of rt.army.groups) {
        if (over <= 0) break;
        if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
        for (const u of g.units) {
          if (over <= 0) break;
          if (!u.alive || u.gone || !plain(u) || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 100 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) <= 100)) continue;
          try { if (ntDespawn(rt, u)) over--; } catch (e) { /* そのまま */ }
        }
      }
      // 11/28 07:55 UTC クラウド 長久手の持ち主（K564）：記憶3GB（予算180）で300秒 186。森長可と家康の旗本が仏ヶ根で斬り合う時、組の誰かが斬り合うと組ごと残していた。
      //   それでも越える時だけ、斬り合う組の後ろの列（一人ずつ見て、斬っていない・三十m 内に相手がいない・本人とカメラから五十m 外の名の無い徒）を、組に五人残して外す
      // 11/28 08:10 UTC 同：記憶3GB で始めの6〜22秒に 176〜182（予算180）。中入りの列の本人の後ろ三十五〜四十五m に布陣の表の味方の備（森長可の後ろの備・羽柴の殿の備 十二人）が
      //   待っていて、六十m 内なので外せなかった。越える時だけ、三十五m 外で待つ（hold）表の味方の備を六人まで減らす
      for (const g of rt.army.groups) {
        if (over <= 0) break;
        if (!g._fujinRow || g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units || g.team !== pt) continue;
        const us = g.units.filter((u) => u.alive && !u.gone);
        if (us.length <= 6 || us.some((u) => u.atk || (u.target && u.target.alive) || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 35 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 35))) continue;
        const cut = us.filter(plain).reverse();
        for (let k = 0; k < cut.length && over > 0 && us.length - k > 6; k++) { try { if (ntDespawn(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
      }
      if (over > 0) {
        const cand = [];
        for (const g of rt.army.groups) {
          if (g.isPlayerSquad || (K1226MN && g === rt.flags.men) || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          if (us.length <= 5) continue;
          const rear = us.filter((u) => plain(u) && !u.atk && !u.fleeing && !(u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)
            && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 50 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 50));
          for (const u of rear.slice(0, us.length - 5)) cand.push({ u, d: Math.hypot(u.pos.x - me.x, u.pos.z - me.z) });
        }
        cand.sort((a, b) => b.d - a.d);
        for (const { u } of cand) { if (over <= 0) break; try { if (ntDespawn(rt, u)) over--; } catch (e) { /* そのまま */ } }
      }
    }
  },
  wave(rt, at, n, to, name = '徳川勢', focus, kit) {
    const F = rt.flags;
    if (activeMen(rt) + n > memCap()) this.freeFar(rt, activeMen(rt) + n - memCap());
    this.memTrim(rt, n);
    // 11/22 13:00 クラウド 長久手の持ち主（K564）：記憶3GB の携帯（予算180）で外しても足りず、100秒の大須賀・榊原の寄せで202まで越えた（mem=3 の描かずの数え）。
    //   記憶の少ない端末だけ、外した後も空きが足りなければ寄せの組を空きまで詰める（六割は必ず出す）。記憶の多い端末とパソコンは今まで通り
    // 12/26 01時 UTC クラウド 長久手の持ち主（K1225NT の重さ）：映っている兵を外さなくなった分、空きが足りない時の寄せは記憶の多い端末でも空きまで詰める
    //   （六割は必ず出す＝まとまった数で押し寄せるのは同じ）。budget gate で外さない分の兵が残り一コマ +11% だった元。?nt1225fv=0 で前
    if (memCap() < REAL_CAP || NT1225FV) { const room = memCap() - activeMen(rt); if (room < n) n = Math.max(Math.ceil(n * 0.6), room); }
    if (activeMen(rt) + n > REAL_CAP) return null;
    const g = enemyGroup(rt, { faction: 'tokugawa', name, anchor: at, facing: W, fleeDir: { x: 1, z: 0 }, width: 4, formation: 'line', morale: 85, dmgMult: 0.6,   // 11/17 難しさの並び：後の戦なのに無傷（act bot 736秒・傷0）→ 寄せの刃を重く
      order: to ? 'move' : 'attack', seekRange: 50, aggro: 14, speed: 3.6, noRout: true, noAI: true, ...(focus ? { focus } : {}),
      // 12/13 01:50 UTC クラウド 長久手の持ち主（重さ・_f19_hikkakari 描かず 0〜814秒 50ms 越え 18）：131秒 67ms＝①白山林の横から榊原の手二組（二十四人）を一コマで作る。
      //   赤備えと同じく、侍はその場で、足軽と鉄砲は一コマ二人ずつ（数・並び同じ・組がすぐ零にならない）。?k1213wq=0 で前
      ...(K1213WQ ? { queue: 'foot', onFull: (q) => { for (const u of q.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); } } } : {}) }, foeKnot(n, kit));
    // 寄せる場所は段の下知どおり。自由な立て直しで坂の下に止まらず、届く敵とは進みながら戦う。
    if (to) { g.dest = { x: to.x, z: to.z }; g.onArrive = (q) => { if (q.order === 'move') q.order = 'attack'; }; }
    // 11/18 K358 act bot 594秒：退く段の追手の騎馬が壁の外 (−29,129) に生まれ、次のコマに壁で (−29,120) へ一息に戻された（8回）→ 生まれた時に壁の内へ置く
    for (const u of g.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); }
    F.waves.push(g);
    return g;
  },
  // 井伊の赤備え：騎馬と侍の多い組
  akazonae(rt, at, to) {
    const F = rt.flags;
    if (activeMen(rt) + 12 > memCap()) this.freeFar(rt, activeMen(rt) + 12 - memCap());
    this.memTrim(rt, 12);
    const room = REAL_CAP - activeMen(rt);
    if (room < 6) return null;
    const g = enemyGroup(rt, { faction: 'tokugawa', name: '井伊の赤備え', anchor: at, facing: W, fleeDir: { x: 1, z: 0 }, width: 4, formation: 'line', morale: 90, dmgMult: F.stage === 5 ? 0.4 : 0.5,   // 仏ヶ根の長い押し合い（15分の段）で騎馬の打ち込みが重なり過ぎない
      // 11/18 夜50-36：act bot 602秒で受けた傷が0（足軽0・侍0・騎馬の当たりも無し）。池田・森を崩した赤備えの怖さが本人に来ない。隊どうしは軽いまま、本人へだけ元の強さ（天王寺の毛利・真田と同じ dmgMultPlayer）
      dmgMultPlayer: 1,
      order: to ? 'move' : 'attack', seekRange: 60, aggro: 16, speed: 4.2, noRout: true, noAI: true,
      // 12/12 21:10 UTC クラウド 長久手の持ち主（重さ・_f19_hikkakari）：段5の赤備え一組目を一コマで作り 33ms（389秒 82ms のコマ）→騎馬と侍はその場で、足軽と鉄砲は一コマ二人ずつ（数・並び同じ）。?k1212hj=0 で前
      ...(K1212HJ ? { queue: 'foot', onFull: (q) => { for (const u of q.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); } } } : {}) },
    // 11/28 08:30 UTC クラウド 長久手の持ち主（K564）：記憶4GB の携帯で⑤に入る時（315秒）、赤備えの二組と井伊が一度に出て本物の兵が 223（予算205）まで跳ねた。
    //   記憶の少ない端末で外しても空きが足りない時だけ、赤備えの組を騎馬三・侍三にする（足軽と鉄砲を出さない）。記憶の多い端末とパソコンは今まで通り
    dressT(room < 12 || (memCap() < REAL_CAP && activeMen(rt) + 12 > memCap()) ? [{ type: 'cavalry', n: 3 }, { type: 'samurai', n: 3 }]
      : [{ type: 'cavalry', n: 3 }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 4, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], AKA));
    if (to) { g.dest = { x: to.x, z: to.z }; g.onArrive = (q) => { if (q.order === 'move') q.order = 'attack'; }; }
    // 11/18 K358 act bot 594秒：退く段の追手の騎馬が壁の外 (−29,129) に生まれ、次のコマに壁で (−29,120) へ一息に戻された（8回）→ 生まれた時に壁の内へ置く
    for (const u of g.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); }
    F.waves.push(g);
    return g;
  },
  // 御旗山の家康・信雄の本陣：陣幕と金扇の馬印、床几の家康と信雄、前を固める旗本（動かず、討てない。数えない）
  honjinUp(rt) {
    const F = rt.flags;
    if (F.honjin) return;
    if (K1212HJ2) rt.after(0.06, () => { if (!stopped(rt)) KIT.honjin(rt, HONJIN.x, HONJIN.z + 6, { mon: 'tokugawa', fire: false, yoroi: false }); });
    else KIT.honjin(rt, HONJIN.x, HONJIN.z + 6, { mon: 'tokugawa', fire: false, yoroi: false });
    const umaUp = () => {
      if (!rt.scene || !rt.world) return;
      const x = HONJIN.x - 3, z = HONJIN.z - 1;
      // 檜ヶ根と仏ヶ根の中間へ正面を向け、どちらからも金扇の面が見えるようにする。
      const rot = Math.atan2((HINOKI.x + HOTOKE.x) / 2 - x, (HINOKI.z + HOTOKE.z) / 2 - z);
      const um = umajirushi(rt.world, x, z, rot, 'ogi');
      um.scale.setScalar(1.6); rt.scene.add(um);
    };
    if (K1212HJ) rt.after(0.12, umaUp); else umaUp();
    const face = Math.atan2(HOTOKE.x - HONJIN.x, HOTOKE.z - HONJIN.z);   // 仏ヶ根の方を見下ろす
    const mk = [() => campGuard(rt, { x: HONJIN.x - 2, z: HONJIN.z - 2 }, face, '徳川家康の旗本', 'tokugawa', 22, 'tokugawa', '徳川家康'),
      () => campGuard(rt, { x: HONJIN.x + 16, z: HONJIN.z - 8 }, face, '織田信雄の旗本', 'nobukatsu', 8, 'nobukatsu', '織田信雄')];
    // 12/12 20:50 UTC クラウド 長久手の持ち主（全アカウント最優先の重さ・_f19_hikkakari 描かず）：段4の始め 305.9秒に
    //   本陣の幕・金扇の馬印・家康と信雄の旗本三十人を一コマで作り 118ms（honjinUp 78ms）跳ねた→旗本は〇・二五秒・〇・五秒後に一組ずつ（数・並び同じ）。?k1212hj=0 で前
    if (!K1212HJ) { F.honjin = mk.map((f) => f()); return; }
    F.honjin = [null, null];
    mk.forEach((f, i) => rt.after(0.25 * (i + 1) + 0.05, () => { if (!stopped(rt)) F.honjin[i] = f(); }));
  },
  // 名のある敵の将：馬上で、旗本（侍・足軽・鉄砲）の組に囲まれて、先手の後ろに控える。討てない（AR の 3・4）
  general(rt, name, at, kit, facing = W) {
    if (activeMen(rt) + 15 > memCap()) this.freeFar(rt, activeMen(rt) + 15 - memCap());
    this.memTrim(rt, 15);
    if (activeMen(rt) + 15 > REAL_CAP) return null;
    const g = enemyGroup(rt, { faction: 'tokugawa', name: name + 'の旗本', anchor: { ...at }, facing, width: 5, formation: 'line', morale: 95, dmgMult: 0.5,
      order: 'hold', seekRange: 10, aggro: 6, speed: 3.4, noRout: true, noAI: true,   // 持ち場と回り込みは段の下知に従い、自由な後退判断を残さない
      // 11/28 K564 spawn_scan：117秒・205秒に旗本12人を一コマで作り 48ms・25ms 跳ねた→将はすぐ・兵は一コマ二人（数・並び同じ）。遅れて生まれた兵も壁の内へ
      // 11/28 12:30 UTC クラウド 長久手の持ち主（K564）：mem=3 の spawn の記録で旗本を出すたび +15（将一人＋共通の旗本の足し十四人）、残りの十二人が後から生まれ 26〜27人の旗本になり、
      //   173秒 188・348秒 186（予算180）。'rest' で将だけ先に作ると retinueList が将一人を見て足すため。足しを切り、前の足し分（侍一・足軽一）は表に書く
      noRetinue: true,
      queue: 'rest', onFull: (q) => { for (const u of q.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); } } },
    // 11/28 09:30 UTC クラウド 長久手の持ち主（K564）：mem=4 の毎コマの数えで⑤に入る 300秒 228（予算205）。外しても空きが足りない時だけ、将の旗本を侍三・足軽二にする（将と馬は残す）
    dressT(memCap() < REAL_CAP && activeMen(rt) + 15 > memCap() ? [{ type: 'busho', n: 1, o: { name, invuln: true, horse: true } }, { type: 'samurai', n: 3, o: { keep: true } }, { type: 'ashigaru', n: 2, o: { flagScale: 1 } }]
      : [{ type: 'busho', n: 1, o: { name, invuln: true, horse: true } }, { type: 'samurai', n: 6, o: { keep: true } },
      { type: 'ashigaru', n: 6, o: { flagScale: 1 } }, { type: 'gun', n: 2 }], kit || undefined));
    // 討てない将へ攻撃し続けて兵が留まらないよう、本陣の将と同じく狙いから外す。護衛とは打ち合える。
    for (const u of g.units) if (u.type === 'busho' && u.name === name) u.noTarget = true;
    g.general = true;
    // 11/18 K358 act bot 203秒：水野忠重の旗本が壁の外 (172,18) に生まれ (158,18) へ一息に戻された（5回）→ 生まれた時に壁の内へ
    for (const u of g.units) { u.pos.x = Math.max(-XW + 1, Math.min(XW - 1, u.pos.x)); u.pos.z = Math.max(ZN + 1, Math.min(ZS - 1, u.pos.z)); }
    rt.flags.waves.push(g);
    return g;
  },
  // 名のある将の討死（史実どおり。将のいなくなった隊は崩れて退く）
  fall(rt, g, name, line, shot) {
    if (!g) return;
    const u = g.units.find((q) => q.name === name && q.alive);
    if (u) {
      // 撃たれた時は、東の鉄砲組の方から一発の音
      // 撃ち手が見える所にいれば、その筒先から火と白煙を吹かせる（どこから撃たれたかが絵で分かる）
      if (shot) {
        const gu = F_GUN_U(rt);
        let fired = false;
        if (gu) { gu.heading = Math.atan2(u.pos.x - gu.pos.x, u.pos.z - gu.pos.z); const wasNT = u.noTarget; u.noTarget = false; u.invuln = true; fired = rt.army.fireGun(gu, u); u.noTarget = wasNT; }
        if (!fired) { const m = gu ? gu.pos : { x: u.pos.x + 24, z: u.pos.z - 10 }; rt.army.play('gun', m, 1.4); if (rt.army.smoke) rt.army.smoke(m.x, (rt.world.heightAt ? rt.world.heightAt(m.x, m.z) : 0) + 1.5, m.z, -1, 0, 1.35); }
      }
      u.invuln = false; rt.army.kill(u);
    }
    // K516 12/24：倒しは本物の一撃が当たるまで待たされる（K708）。台詞・幟が先に出て、討たれた本人が二十秒ほど立っていた→倒れてから出す（?try=1 の時だけ）
    const done = () => {
      if (u) {
        // 置き幟も討死に合わせて倒す。旗本が崩れた後まで鶴丸だけ立てておかない。
        if (name === '森長可' || name === '池田恒興') for (const flag of (name === '森長可' ? rt.flags.moriFlags : rt.flags.ikeFlags) || []) {
          // 立っていた時の風向き・傾きを残さず、布と竿を一緒に地面へ寝かせる。
          flag.rotation.set(Math.PI / 2, flag.rotation.y, 0, 'YXZ');
          if (flag.userData.flag) rt.army.foldGroundFlag(flag.userData.flag);
          slopeLitter(flag, rt.world, flag.position.y);
          contactLitter(flag, rt.world, flag.position.y, 0.025);
        }
        // 大きな札は共通の「〇〇が討たれた」一つに任せる（二つ重ねると共通の札が出られず、毎コマ出し直していた）
      }
      if (line) rt.say('使番', line, 3);
      if (!g.units.some((q) => q.alive && q.type === 'busho')) { g.routed = true; g.order = 'retreat'; g.dest = { ...EXIT }; routOff(g); }
    };
    if (TRY1 && u && u.alive) { const wait = () => { if (stopped(rt)) return; if (u.alive && !u.gone) { k708Shoot(rt.army, u, null, true, true); rt.after(1.5, wait); } else done(); }; rt.after(0.5, wait); } else done();
  },
  // 退く段の追手（赤備え）：主人公の後ろ（東）と横（南）から。騎馬の多い組が駆け足で追いつく（九2「目標に書いた敵は必ず来る」）
  pursue(rt) {
    const F = rt.flags, P = rt.player.u.pos, k = F.pursuit.length;
    // 一手目は南の横から退く道の先へ回り込む騎馬（横槍。馬で駆け抜けても行く手で出会う）、ほかは後ろ（東）と南から
    // 11/18 クラウド（長久手の持ち主）：一手目を (−26,+26) に出すと、細ヶ根へ向く本人の目の四十五度外で、退く段の写真に追手が一人も写らなかった（retreat_after）。
    //   細ヶ根への道の三十二歩先・南へ十四歩（目の二十五度内）から行く手を断ちに来させる
    const dl = Math.hypot(EXIT.x - P.x, EXIT.z - P.z) || 1, ux = (EXIT.x - P.x) / dl, uz = (EXIT.z - P.z) / dl;
    const ahead = dl > 50 ? { x: P.x + ux * 32 + uz * 14, z: P.z + uz * 32 - ux * 14 } : { x: P.x - 26, z: P.z + 26 };
    const at = !k ? ahead : k % 2 ? { x: P.x - 6, z: P.z + 30 } : { x: P.x + 30, z: P.z + (k % 4 ? 10 : -10) };
    // 12/05 10:20 UTC クラウド 長久手の持ち主（⑥写真 380・480秒と描かずの数え）：退く段で兵の枠が埋まり、追手が一手（残りの三人）しか出ず、
    //   その三人も本人へ届かないまま百五十秒の待ちで締まり、退く段が二百五十秒を超えた。freeFar は味方しか外さないので、
    //   本人と目から七十歩より遠い、追手でない徳川の名の無い兵（仏ヶ根に残った者）を遠い順に外して赤備え一手分の枠を空ける
    if (REAL_CAP - activeMen(rt) < 12) {
      const cam = rt.camera?.position, far = [];
      for (const q of rt.army.groups) if (q.team === 1 && !q.honjin && !q.general && !F.pursuit.includes(q) && q.units) for (const u of q.units) {
        if (u.alive && !u.gone && !u.name && !u.mounted && !u.stdHeld && !u.isStandard && u.type !== 'busho' && !u.isStruct && dist(u.pos, P) > 70 && (!cam || dist(u.pos, cam) > 70)) far.push(u);
      }
      far.sort((a, b) => dist(b.pos, P) - dist(a.pos, P));
      for (const u of far.slice(0, 12 - (REAL_CAP - activeMen(rt)))) rt.army.despawn(u);
    }
    const g = this.akazonae(rt, { x: Math.max(-XW + 4, Math.min(XW - 4, at.x)), z: Math.max(ZN + 16, Math.min(ZS - 16, at.z)) }, null);
    if (!g) {
      // 兵の枠が埋まった時は、仏ヶ根から残った赤備えを追手に回す。
      if (!k) {
        // 赤備えも尽き、兵の枠が空かない時は、近くに残る徳川勢を追手に回す。
        // 新しい兵を増やさず、実際の追撃を待つ条件を満たせるようにする。
        const remaining = (F.aka || []).find((q) => Retreat.chasing(q)) ||
          rt.army.groups.find((q) => q.team === 1 && !q.honjin && !q.general && Retreat.chasing(q));
        if (remaining) {
          remaining.stay = false; remaining.noAI = false; remaining.march = false; remaining.order = 'attack';
          remaining.dest = null; remaining.onArrive = null;
          remaining.focus = rt.player.u; remaining.aggro = 16; remaining.seekRange = 70;
          remaining.dmgMultPlayer = 0.55;
          F.pursuit.push(remaining);
          rt.say('物見', '赤備えが追うて来る！　後ろと南から！', 2.6);
        }
      }
      return;
    }
    g.speed = 4.9; g.seekRange = 70; g.dmgMult = 0.34; g.dmgMultPlayer = 0.55;   // 赤備えの本人への刃（1）を退く段は半分強に（11/19 中学生 bot 496秒で倒れた）   // 追いすがる手は数で押す（騎馬の一撃で十秒に倒さない・十二3）
    if (!k) { g.noAI = false; g.focus = rt.player.u; }   // 最初の追手は自ら主人公を追う。後続は退く兵にも掛かる。
    // 後続は細ヶ根への退路を進む。自由な回り込み・後退で出現地点に留まらせない。
    if (k) {
      g.noAI = true;
      g.order = 'move';
      // 細ヶ根の到着範囲の西端と従来の進出先は最大二十八歩離れる。
      // 先着した主人公を追う時は、その場所まで進んで実際に追撃を届かせる。
      g.dest = dist(P, EXIT) < GOAL_R[6] ? { x: P.x, z: P.z } : { x: EXIT.x + 12, z: EXIT.z };
      // 自由判断を止めた隊には到着後の下知も必要。移動のまま立ち止まらせない。
      g.onArrive = (q) => {
        if (stopped(rt) || F.stage !== 6 || F.pursuitClosed || q.routed || q.order !== 'move') return;
        q.dest = null; q.march = false; q.noAI = false; q.order = 'attack';
      };
    }
    F.pursuit.push(g);
    rt.army.play('toki', g.anchor, 1.2);
    if (k === 0) rt.say('物見', '赤備えが追うて来る！　後ろと南から！', 2.6);
  },

  update(rt, dt) {
    const F = rt.flags;
    wakeBeside(rt);
    ntTick(rt, dt);
    // 11/29 01:00 UTC クラウド 長久手の持ち主（K582・act bot --mobile 342秒★「崩れた部隊が、また戦っている」池田恒興の旗本・池田元助の先手 7回）：
    //   退きの下知の時に routOff で一度背を向けさせても、追手の赤備えが寄ると共通の手が名の無い兵を立ち直らせて相手を拾い直した。
    //   崩れて退く三組（勝入・元助・森の討死で崩れた時も）は、本人の組でない兵を毎コマ背を向けたままにする（名のある将も討死の後なので同じ）
    //   11/29 01:10 同：次の act bot で 465秒に崩れた井伊の赤備え・井伊の組頭の手（追手）も同じ（★2回）→ 崩れた組は敵味方とも（本人の組を除く）
    routHold(rt);
    // 12/10 JPjoy（おかしい所 860・act bot --mobile 176秒 倒れ：② 白山林で『大須賀康高の手』『徳川の北東の備』に囲まれ、命95→24 を三十秒）：
    //   本人の命が七割を切ったら、本人に刃を向ける敵の組すべての刃を一段（四割五分で二段・二割五分で三段）弱める。③ 走る段で 4% のまま斬り合い続けて倒れた（300秒）。戻れば元へ（?k860=0 で前）
    if (K860 && (F.k860T = (F.k860T || 0) - dt) <= 0) {
      F.k860T = 0.5;
      const pu = rt.player.u, r = pu.maxHp > 0 ? pu.hp / pu.maxHp : 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1) continue;
        if (r < 0.7) { if (!g._k860) g._k860 = { v: g.dmgMultPlayer }; g.dmgMultPlayer = Math.min(g._k860.v ?? 1, r < 0.25 ? 0.05 : r < 0.45 ? 0.15 : 0.3); }
        else if (g._k860) { g.dmgMultPlayer = g._k860.v; g._k860 = null; }
      }
    }
    // 12/05 05:30 UTC act bot 91・106秒（池田元助の後ろの備・池田恒興の東の備の一人が白山林 (86,−25)(106,−4) で keepMoveOrder の attack のまま着いて待ち、敵を前に20秒）：
    //   ①白山林の間、陣から五十歩内の味方の布陣の備で、二十五歩内に敵がいる組は持ち場を離れて、その敵を的にする（二秒おき）
    if (F.stage === 1 && (F.campWakeT = (F.campWakeT || 0) - dt) <= 0) {
      F.campWakeT = 2;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 0 || g.isPlayerSquad || !(g._far || g._rsv || g._fjN || g.keepMoveOrder) || !live(g) || g.routed || (g.focus && g.focus.alive)) continue;
        const c = g.center(); if (dist(c, CAMP) > 50) continue;
        const e = rt.army.nearestEnemy({ pos: c, team: 0 }, 25, (o) => !o.fleeing && !o.noTarget);
        if (!e) continue;
        g.keepMoveOrder = false; g.stay = false; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 28); g.focus = e;
      }
    }
    headGroupTick(rt, dt, { names: ['大須賀の組頭', '水野の組頭', '井伊の組頭'], faction: 'tokugawa', look: { flag: 'tokugawa' }, active: (r) => (r.flags.stage || 0) >= 1 });   // 11/21 cloud-06：『歯ごたえがない』→本人の前に討てる組頭の小組（head_group.js）
    // 12/12 05:35 UTC クラウド 長久手の持ち主：act bot 0525 の509秒の倒れ（退く道で「大須賀の組頭の手」十人が全き刃で本人を囲み、侍45・足軽44・24 が五秒に続いた。0446 も水野の組頭の手で同じ）。
    //   組頭の手（共通の小組・全員が本人を的にする）の本人への刃を 0.6 に、本人の命が半分を切った間は 0.35 に（数・寄せ・隊どうしの刃は同じ）
    if (rt.army.groups) for (const g of rt.army.groups) {
      if (g.team === 0 || !/の組頭の手$/.test(g.name || '')) continue;
      const P = rt.player?.u;
      g.dmgMultPlayer = P && P.hp < P.maxHp * 0.5 ? 0.35 : 0.6;
    }
    // 11/21 cloud-21（司令塔）：⑦の退く段で仏ヶ根の敵四十人に囲まれて倒れた（act bot 380秒）。本人が深手で囲まれたら、近くの味方の組が本人の横へ寄る（設楽原の shGuard と同じ・共通の sideGuard）
    if (F.stage >= 5) sideGuard(rt);
    // 11/22 クラウド 長久手の持ち主（K564 落ちない）：記憶4GB 以下の携帯（MEM_BUDGET.real 205）で本物の兵が予算を越えた（mem=4 の描かずの数えで
    //   最多256・398秒の大半で越え）。伊賀（b_iga.js）と同じ手で、三秒ごとに本人とカメラから離れて持ち場で待つ（hold）・斬り合っていない組の名の無い徒を、
    //   味方（六十m 外）→敵（八十m 外）→百m 外へ逃げ去った組の順に外す。名のある将・旗・馬・本人の組・前線の斬り合いは残す。記憶の多い端末とパソコンは今まで通り
    // 11/28 11:35 UTC 同：mem=4 の毎コマの数えで④に入る 270秒 229（予算205）。本陣の旗本（家康・信雄）と仏ヶ根の三隊が一コマ二人ずつ揃う間に、一秒半の見回りまで
    //   0.7秒越えたまま（見回りで 229→195）。数えは軽いので毎コマ数え、予算を越えたら一秒半を待たず（0.2秒おき）外す
    if (TOUCH && rt.player?.u) {
      F._nkCapT = (F._nkCapT || 0) - dt;
      if (F._nkCapT <= 0 || (F._nkCapT <= 1.3 && activeMen(rt) > realCapOf(rt.def) - 4)) {
        F._nkCapT = 1.5;
        this.memTrim(rt, 0);
      }
    }
    // 11/19 08:00 クラウド 長久手の持ち主：中学生 bot 323秒 ④檜ヶ根 (14,−1) で名無しの侍の一太刀48に倒れた。
    //   布陣の表・広い戦場が立てた敵の備（_far・_fjN）は打ち込みの倍を持たず、一太刀の床が命の四割八分のまま（台本の寄せは0.5〜0.6で床24〜29）。
    //   一秒おきに、倍を持たない敵の備へ本人だけの倍0.6を付ける（台本の寄せと揃える。隊どうしの斬り合いはそのまま）
    F.foeMultT = (F.foeMultT || 0) - dt;
    if (F.foeMultT <= 0) {
      F.foeMultT = 1;
      const gs = rt.army.groups; // 12/01 K738 stall_kick 係 Mac：毎秒・毎コマの巡りを番号読みに（同じ順・同じ答え）
      for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.team === 1 && g.dmgMultPlayer == null && !((g.dmgMult ?? 1) < 1)) g.dmgMultPlayer = 0.6; }
    }
    // 11/18 08:50 定時の act bot：広い戦場（wide_field.js）が、布陣の表で「置き場：本物」（この台本が段ごとに出す）の池田元助の行を、
    //   置き場の無い行として檜ヶ根の脇 (50,−24) に本物の備で立てた（331・451秒に一人〜四人が攻めのまま二十秒立つ。仏ヶ根の元助と二人になる）。
    //   台本の出す将（信吉・堀・森・池田父子・井伊）の行は立てず、間違った所の幟も抜く（遠くの軍勢は depth.js の陣立てが受け持つ）
    if (F.wide?.rows && !F.wideOwned) {
      F.wideOwned = true;
      //   本多忠勝は小牧に残り、この戦場にいない（depth.js の頭書き）。行を作った一コマ目に立った備（r.g）も外す（名のある将が二人になる）
      for (const r of F.wide.rows) if (/三好信吉|秀次|堀秀政|森長可|池田元助|池田恒興|井伊直政|本多忠勝|^最後尾$|^秀次の陣の守り$/.test(r.name || '')) {
        r.spent = true;
        if (r.g) { for (const u of r.g.units) if (u.alive && !u.gone) rt.army.despawn(u); r.g = null; F.wide.live--; }
        if (r.pole) { r.pole.parent?.remove(r.pole); r.pole = null; }
      }
    }
    countFallen(rt);
    // 11/18 夜50-36：壁は段の止まり（本人の倒れ・終わりの演出）の間も効かせる。止まりの間に壁の外 z=141 へ駆け抜けた赤備えの騎馬が、戻った時に一息で 21m 引き戻された（act bot 559秒・9回）
    // 同 act bot（161・200・497・507秒）：組が順に出す兵（一コマに数人ずつ）は持ち場の後ろの列が壁の外に生まれ、次のコマに壁で 9〜15m 戻された。
    //   生まれて一秒内の兵は、壁の内へ置き直すのを生まれ場所の直しとして扱う（歩いた者は今までどおり壁で止める）
    { const now = rt.army.time, us = rt.army.units;
      for (let i = 0; i < us.length; i++) { const u = us[i];
        if (!u.alive || u.gone || u.isPlayer || u.group?.honjin || !(now - (u._bornT ?? -99) < 1)) continue;
        const x = Math.max(-XW + 2, Math.min(XW - 2, u.pos.x)), z = Math.max(ZN + 2, Math.min(ZS - 2, u.pos.z));
        if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u.mesh?.position.copy(u.pos); }
      }
    }
    // 12/12 クラウド 長久手の持ち主（act bot 0432 の732秒★「兵が一息で飛んだ」7回：崩れた池田恒興の旗本・元助の先手が南の壁の外 z=−279 まで逃げ、壁で z=−192 へ八十m 戻された）：
    //   壁の外へ三歩より出て逃げる名の無い味方は、戻さずに去らせる（見えない所。名のある将と本人の組は今まで通り壁で止める）
    for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 0 && u.fleeing && !u.name && !u.isPlayer && u.group !== F.men && (u.pos.z > ZS + 3 || u.pos.z < ZN - 3 || Math.abs(u.pos.x) > XW + 3)) rt.army.despawn(u);
    // 12/19 20時 クラウド 長久手の持ち主（act bot --mobile 2036-2 の805秒★「兵が一息で飛んだ」7回：続きの段で味方の堀秀政の手が北の壁の外 (-220,229) から
    //   壁 z=192 へ一息に三十七 m 戻された）：壁の外へ三歩より出た味方（逃げていない・本人の組は除く）も、敵と同じく一息に戻さず駆ける足で壁へ寄せる。?k1219wl=0 で前
    let wlN = 0;
    if (K1219WL) for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team !== 0 || u.isPlayer || u.group === F.men || u.group?.honjin) continue;
      if (!(u.pos.z > ZS + 3 || u.pos.z < ZN - 3 || Math.abs(u.pos.x) > XW + 3)) { if (u._wlPull) u._wlPull = false; continue; }
      u._wlPull = true; wlN++;
      const st = Math.min(0.5, 6 * dt);
      if (u.pos.x > XW) u.pos.x = Math.max(XW, u.pos.x - st); else if (u.pos.x < -XW) u.pos.x = Math.min(-XW, u.pos.x + st);
      if (u.pos.z > ZS) u.pos.z = Math.max(ZS, u.pos.z - st); else if (u.pos.z < ZN) u.pos.z = Math.min(ZN, u.pos.z + st);
    }
    // 寄せている味方は壁で一息に戻さない（小牧の walls は触らず、その兵を除いた並びを渡す。寄せる兵がいる時だけ並びを作る）
    if (wlN) { const B = WL_RT.buf; B.length = 0; for (const u of rt.army.units) if (WL_KEEP(u)) B.push(u); WL_RT.wrap.units = B; WL_RT.army = WL_RT.wrap; WL_RT.flags = rt.flags; walls(WL_RT, XW, ZN, ZS); WL_RT.army = null; WL_RT.wrap.units = null; B.length = 0; }
    else walls(rt, XW, ZN, ZS);
    // 同 act bot 161秒：大須賀の旗本の侍が持ち場（組の後ろの列）を壁の外 x=167 に取り、遠くの間引いた歩みで出ては壁で 9m 戻された（15回）。
    //   敵の組の持ち場の中心を壁から十八歩内に留める（後ろの列まで壁の内に並ぶ）
    if ((F.anchorT = (F.anchorT || 0) - dt) <= 0) {
      F.anchorT = 0.5;
      const gs = rt.army.groups;
      for (let i = 0; i < gs.length; i++) { const g = gs[i];
        const a = g.anchor;
        if (g.team !== 1 || g.honjin || !a) continue;
        a.x = Math.max(-XW + 18, Math.min(XW - 18, a.x)); a.z = Math.max(ZN + 18, Math.min(ZS - 18, a.z));
      }
    }
    if (stopped(rt) || !F.stage) return;
    // 11/18 cloud-06（中学生の bot 431秒：檜ヶ根の丘で榊原の手に囲まれ、気力切れのまま27秒で倒れた）：本人の四歩半の内に敵が二人より多い時は、
    //   二十五歩の内の味方（連れた兵・堀の手）六人までが本人を囲む敵へ斬り掛かる（味方の割り込み。一太刀の重さ・敵の数は変えない）
    if ((F.rescT = (F.rescT || 0) - dt) <= 0) {
      F.rescT = 0.5;
      const me = rt.player.u, foes = [];
      const us = rt.army.units;
      if (me?.alive) for (let i = 0; i < us.length; i++) { const o = us[i]; if (o.alive && !o.gone && o.team !== me.team && !o.fleeing && Math.abs(o.pos.x - me.pos.x) < 5 && Math.abs(o.pos.z - me.pos.z) < 5 && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 4.5) foes.push(o); }
      // 命が三割半を切った時は、寄った敵が一人でも割り込む（中学生の bot：命16のまま30秒、赤備えに削られた）
      if (foes.length >= 3 || (foes.length >= 1 && me.hp < me.maxHp * 0.35)) {
        let k = 0;
        for (let i = 0; i < us.length; i++) { const o = us[i];
          if (k >= 6) break;
          if (!o.alive || o.gone || o.isPlayer || o.team !== me.team || o.civ || o.noTarget || o.fleeing || o.woundOut || o.type === 'gun' || o.type === 'bow' || o.invuln) continue;
          if (o.target && foes.includes(o.target)) { k++; continue; }
          const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
          // 白山林では番所から戻る本人と陣の味方が離れやすい。陣の近くに限り、
          // 先手や信吉隊も三十五歩から割り込み、堀の檜ヶ根の持ち場は動かさない。
          const rescueRange = F.stage === 1 && dist(me.pos, CAMP) < 35 && (o.group === F.camp || o.group === F.vanG || o.group === F.men) ? 35 : 25;
          if (d > rescueRange) continue;
          let best = null, bd = 1e9;
          for (let j = 0; j < foes.length; j++) { const e = foes[j]; const de = Math.hypot(e.pos.x - o.pos.x, e.pos.z - o.pos.z); if (de < bd) { bd = de; best = e; } }
          if (best) { o.target = best; o.moveTo = null; o.aiT = 2; k++; }
        }
      }
    }
    const P = rt.player.u;
    const run = F.stage === 0.5 || F.stage === 2 || F.stage === 4 || F.stage === 6 || F.stage === 5.5;
    // 11/19 cloud-06（中学生 bot 1231：檜ヶ根で442秒・464秒に倒れた。倒れる前、本人の十二歩内に敵20〜28・味方3）：
    //   割り込みは二十五歩内の味方だけなので、近くに味方がいないと働かない。走る段でない時、十二歩内の敵が十以上・味方が六より少なければ、
    //   堀秀政の手を本人の所へ寄せて斬り合わせる（敵の数・刃は変えない。味方の厚みを本人の所へ）
    // 12/05 クラウド 長久手の持ち主（⑥写真 140秒）：この寄せが①白山林（百 m 東）でも働き、堀の手（鉄砲の列ごと）が檜ヶ根を離れて白山林で
    //   討たれ（残り三人）、③で本人が着いた檜ヶ根の丘に堀の旗も鉄砲も無かった→寄せるのは③檜ヶ根の段で、堀の手が六十歩内の時だけ
    if (!run && F.stage === 3 && (F.horiPullT = (F.horiPullT || 0) - dt) <= 0) {
      F.horiPullT = 2;
      const me = P;
      let en = 0, fr = 0;
      if (me?.alive) for (const o of rt.army.units) {
        if (!o.alive || o.gone || o === me) continue;
        const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z;
        if (dx * dx + dz * dz > 144) continue;
        if (o.team === me.team) { if (!o.civ && !o.noTarget) fr++; } else if (!o.fleeing) en++;
      }
      if (en >= 10 && fr < 6 && live(F.hori) && !F.hori.routed) {
        const c = F.hori.center?.();
        if (c && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 8 && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 60) {
          F.hori.order = 'move'; F.hori.speed = 4.2; F.hori.dest = { x: me.pos.x, z: me.pos.z };
          F.hori.onArrive = (q) => { q.order = 'attack'; q.aggro = 14; q.seekRange = 18; q.onArrive = null; };
        }
      }
    }
    // 12/05 06:00 UTC act bot 527秒の回（堀秀政の手の残り (16,−9) が hold のまま、二十五歩内の榊原の手を前に二十秒誰も打たず）：
    //   ③の間（166秒の回は②で本人が丘の四十歩内に来た時から）、堀の手で狙う相手を持つ者が一人もいず、陣の二十五歩内に敵がいれば、その敵を的に槍を出す。敵が尽きれば丘の上の持ち場へ戻る
    // 12/05 14:40 UTC クラウド 長久手の持ち主（act bot 1431 の496秒・堀の手の残り (−27,13) が hold のまま敵を前に二十秒）：⑤より後も同じく起こす
    if ((F.stage === 3 || F.stage >= 5 || (F.stage === 2 && dist(P.pos, HINOKI) < 40)) && live(F.hori) && !F.hori.routed && F.hori.order !== 'move' && (F.horiWakeT = (F.horiWakeT || 0) - dt) <= 0) {
      F.horiWakeT = 2;
      const c = F.hori.center();
      const busy = F.hori.units.some((u) => u.alive && (u.target || u.atk));
      // 本人と斬り合う敵（本人を狙う・本人の六歩内）は取らない（③の本人の討ち取りを堀の手が奪わない）
      const e = !busy && rt.army.nearestEnemy({ pos: c, team: 0 }, 25, (o) => !o.fleeing && !o.noTarget && o.target !== P && dist(o.pos, P.pos) > 6);
      if (e) { F.hori.order = 'attack'; F.hori.focus = e; F.hori.seekRange = 28; F.hori._wk = true; }
      else if (F.hori._wk && !(F.hori.focus && F.hori.focus.alive) && !rt.army.nearestEnemy({ pos: c, team: 0 }, 25, (o) => !o.fleeing)) {
        F.hori._wk = false; F.hori.focus = null; F.hori.order = 'hold'; F.hori.aggro = 7; F.hori.seekRange = 8;
      }
    }
    // 細ヶ根へ退いた残兵も、持ち場を離れず近くの追手と打ち合う。
    if (F.stage >= 6 && (F.rearWakeT = (F.rearWakeT || 0) - dt) <= 0) {
      F.rearWakeT = 2;
      for (const g of [F.hori, F.hideG]) if (live(g) && g.order === 'hold') for (const u of g.units) {
        if (!u.alive || u.gone || u === F.hideU || u.type === 'busho' || u.target || u.atk) continue;
        const e = rt.army.nearestEnemy(u, 10, (o) => !o.fleeing && !o.noTarget && o !== P);
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
      }
    }
    // 12/05 07:00 UTC act bot 499秒の回（⑤⑥の南の野で敵を前に20秒 3回：遠くの備 (25,96) attack 行き先無し／堀の北の二の手 (89,41) 敵の前で歩けず／
    //   羽柴の殿の南の備 (92,45) 着いて待つ）：⑤⑥の間は二秒おきに、足も狙いも無い兵（本人の組・将・逃げる者を除く・どちらの方も）に
    //   二十歩内（構えの備は十六歩内）の敵を狙わせる（持ち場を大きく空けない）
    // 12/05 08:35 UTC act bot --mobile 0814 の446〜531秒：信吉の馬廻の一人が (−12,7) に取り残され、行き先無しのまま八十五秒立った（信吉は細ヶ根 (−134,−16)）。
    //   ④より後は五秒おきに、信吉から四十歩より遅れ、本人から五十歩より遠く、狙いの無い馬廻を去らせる（③の hideStray と同じ・落ちのびた事にする）
    if (F.stage >= 4 && (F.hideStrayT = (F.hideStrayT || 0) - dt) <= 0) {
      F.hideStrayT = 5;
      // 12/05 14:25 UTC クラウド 長久手の持ち主（act bot 1414 の 486〜536秒・敵を前に20秒）：退いた堀の手の残り一人が細ヶ根の手前 (−83,−21)・(−123,−47) で
      //   行き先を持ったまま詰まって立った→⑤より後、狙いの無い堀の兵で五秒に〇・六歩も進まず本人から五十歩より遠い者は、二度続けば細ヶ根へ退き切った事にする（将は除く）
      //   14:35 act bot 1425：本人の五十歩内でも信吉の馬廻・堀の兵の一人が (−87,−24)・(−59,−8) で行き先へ歩けず立った→近い者は行き先の方へ一歩ずつ押し出す（一息に飛ばさない）
      if (F.stage >= 5) for (const u of [...(live(F.hori) ? F.hori.units : []), ...(live(F.hideG) ? F.hideG.units : [])]) {
        if (!u.alive || u.gone || u === F.hideU || u.type === 'busho' || u.name || u.target || u.atk || !u.moveTo || dist(u.pos, u.moveTo) <= 3) continue;
        const q = u._hrP; u._hrP = { x: u.pos.x, z: u.pos.z };
        if (q && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 0.6) {
          const far = dist(u.pos, P.pos) > 50;
          if (far && (u._hrN = (u._hrN || 0) + 1) >= 2) rt.army.despawn(u);
          else if (!far && u.moveTo && dist(u.pos, u.moveTo) > 3) { const dx = u.moveTo.x - u.pos.x, dz = u.moveTo.z - u.pos.z, l = Math.hypot(dx, dz) || 1; u.pos.x += dx / l * 1.2; u.pos.z += dz / l * 1.2; }
        } else u._hrN = 0;
      }
      if (live(F.hideG) && F.hideU?.alive) for (const u of [...F.hideG.units]) if (u.alive && !u.gone && u !== F.hideU && !u.target && !u.atk && dist(u.pos, F.hideU.pos) > 40 && dist(u.pos, P.pos) > 50) rt.army.despawn(u);
    }
    // 12/05 08:20 UTC act bot --mobile 0810 の310秒：檜ヶ根 (14,−13) で共通の控え「新手」の侍四人に二秒で命 54→0（傷の五割が新手）。
    //   姉川・越前一向一揆と同じく、この戦の新手の刃を 0.5 までに（数・出る時は変えない）
    if ((F.rsvT = (F.rsvT || 0) - dt) <= 0) {
      F.rsvT = 2;
      for (const g of rt.army.groups) if (g.team === 1 && g.name === '新手' && !g._ngRsv) { g._ngRsv = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.5); }
    }
    // 12/19 11:30 UTC クラウド 長久手の持ち主（act bot 1038 の二遊び目：171〜196秒 秀次の陣の北の備 二・276〜296秒 堀の北の二の手 一/二・416秒 輪の侍四人が
    //   行き先無しで敵を前に20秒立った）：③④にも同じ（②白山林は act bot 1150 の170秒 倒れ＝大須賀の手に囲まれたので入れない）二秒おきの「二十歩内の敵を狙う」を広げる（本人は狙わせない＝群がりは増えない・?k1219lk=0 で前）
    if ((F.stage === 5 || F.stage === 5.5 || F.stage === 6 || (F.stage >= 3 && F.stage < 5 && K1219LK) || (F.stage === 2 && K1219ST2) || (F.stage === 1 && K1220S1)) && (F.lateKickT = (F.lateKickT || 0) - dt) <= 0) {
      F.lateKickT = 2;
      // ③④は本人の三十歩内の兵は動かさない（act bot 1142 の322秒：③で本人の周りの徳川の侍が寄って囲み倒れた＝本人の周りの寄りは元のまま）
      const early = F.stage < 5;
      for (const g of rt.army.groups) if (g !== F.men && !g.general && live(g)) {
        if (F.stage === 2 && (g === F.hideG || g.units.filter((x) => x.alive && !x.gone).length !== 1)) continue;
        // 12/20 04時 クラウド 長久手の持ち主（act bot 0426 の151・171秒：②白山林の守りの間（段2/7）に味方の一人残り『池田恒興の東の備 一』(159〜160,−49) が ord=attack のまま敵を前に二十秒立った。
        //   19時の直し（味方の一人残りを動かす）は檜ヶ根へ走る段だけで、白山林の守りの間に掛かっていなかった）→守りの間も、一人だけ残った味方の組だけ動かす（敵は動かさない＝本人への群がりは増えない・?k1220s1=0 で前）
        if (F.stage === 1 && (g === F.hideG || g.team !== P.team || g.units.filter((x) => x.alive && !x.gone).length !== 1)) continue;   // 12/19 16時 クラウド 長久手の持ち主：②白山林は一人だけ残った組（秀次の陣の北の備 二 など）だけ・本人の五十m 外（?k1219st2=0 で前）
        const lone = K1219LN && g.units.filter((x) => x.alive && !x.gone).length === 1;   // 12/19 18時 クラウド 長久手の持ち主：一人だけ残った組は四十歩まで狙う（『着いて待つ』秀次の陣の北の備 一・池田恒興の東の備 二＝相手が二十歩の外・六十歩の内・?k1219ln=0 で前）
        // 12/20 05時 クラウド 長久手の持ち主（act bot 0513 の291・311秒：味方の一人残り『堀の北の二の手 二』(201,−22)・『池田恒興の東の備 一』(178,−59) が行き先無し／着いて待つで敵を前に二十秒＝相手が四十歩の外）
        //   →味方の一人残りは六十歩まで狙う（敵の一人残りは四十歩のまま＝本人への群がりは増えない・?k1220lr=0 で前）
        const r = lone ? (K1220LR && g.team === P.team ? 60 : 40) : g.order === 'hold' ? 16 : 20;
        for (const u of g.units) {
          if (F.stage === 2 && (!K1219AL || u.team !== P.team) && dist(u.pos, P.pos) < 50) continue;   // 12/19 19時 クラウド 長久手の持ち主：本人の五十m 内を除くのは敵だけ（味方の一人残り『着いて待つ』池田恒興の東の備 一・二 (156〜160,−45〜−49) が本人の脇で156〜181秒 立った。味方は本人を狙わないので群がりは増えない・?k1219al=0 で前）
          if (!u.alive || u.gone || u.isPlayer || u.type === 'busho' || u.name || u.fleeing || u.noTarget || u.civ || u.target || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
          if (early && !(F.stage === 1 && K1220S1) && (!K1219HP || P.hp < P.maxHp * 0.7) && dist(u.pos, P.pos) < 30) continue;   // 12/19 13時 クラウド 長久手の持ち主：三十歩内を除くのは本人の命が七割を切った間だけ（止まり 5/5→ を見る・?k1219hp=0 で前）
          const e = rt.army.nearestEnemy(u, r, (o) => !o.fleeing && !o.noTarget && o !== P);
          if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
        }
      }
    }
    // 12/25 00:50 UTC クラウド 長久手の持ち主（act bot 2339・0034 の二遊びで②白山林の「三好信吉の馬廻 持ち場で待つ」(176,−45)。描かずの跡 _naga_lone_probe.mjs＝
    //   馬廻が討たれ尽くした後、馬上の信吉一人が hold・aggro 2 のまま、一〜七m に寄せ手が居ても四十秒余り刀を抜かず立った〔将は上の二秒おきの狙いから外す〕）
    //   →②の間、信吉は六m 内の寄せ手に馬上から打ち掛かる（持ち場は動かない・fixed のまま・信吉は討たれない invuln のまま・?k1225sy=0 で前）
    if (K1225SY && F.stage === 1 && F.hideU?.alive && (F.syT = (F.syT || 0) - dt) <= 0) {
      F.syT = 1;
      const H = F.hideU;
      if (!(H.target && H.target.alive && !H.target.fleeing)) {
        const e = rt.army.nearestEnemy(H, 6, (o) => !o.fleeing && !o.noTarget);
        if (e) { H.target = e; H.aiT = 1; }
      }
    }
    // 連れた兵：走る段は斬り合いに留まらず縦に駆けて付いて来る（前は②で白山林に残って討たれた・一5・九4）。着けば構えて打ち合う
    if ((F.menT = (F.menT || 0) - dt) <= 0) {
      F.menT = 0.5;
      const c = live(F.men) && F.men.center();
      if (c) {
        const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
        let farthest = d;
        let lagging = false;
        const slot = F.menFollowSlot || (F.menFollowSlot = { x: 0, z: 0 });
        F.men.ai = false;
        // 走る段で離れた兵は、目の前の斬り合いを捨てて駆け出す（掴み合ったまま白山林に残らない）
        //   駆けて追いつく間（主人公から 14m より外）は、追いすがる敵に討たれ尽くさない（追いつけば元どおり打ち合う）
        for (const u of F.men.units) if (u.alive && !u.gone) {
          const distance = dist(u.pos, P.pos), lost = K1226SB && F.stage === 1 && distance > 30, away = (run && distance > 14) || lost;
          u._sbLost = lost;
          if (lost) { u.target = null; u.watch = null; u.atk = null; const a = Math.atan2(u.pos.z - P.pos.z, u.pos.x - P.pos.x); u.moveTo = { x: P.pos.x + Math.cos(a) * 4, z: P.pos.z + Math.sin(a) * 4 }; u.aiT = 0.6; }
          farthest = Math.max(farthest, distance);
          if (distance > 14 && dist(u.pos, F.men.slotPos(u.slot, F.men.initial, slot)) > 3.5) lagging = true;
          if (distance > 14) { u.target = null; u.watch = null; }
          if (away !== !!u._runSafe) { u._runSafe = away; u.invuln = away; }
        }
        // 後れた組も先行した組も主人公のそばへ。任務地点へ直行させると、途中で止まった主人公を置き去りにする。
        // 行き先を半秒ごとに替えると、
        //   替わるたびに隊の合図の待ち（army_signals.js）が入り足が止まるので、移動中は6m より大きく離れた時だけ替える
        // 主人公を追い越した組はそばへ戻す。行き先だけを追うと、立ち止まった主人公を置いて先へ走り続ける。
        // 縦隊の後列は要から離れて並ぶ。持ち場に着いた後列まで遅れと見なすと、
        // 行き先で止まったまま移動命令が残る。要の距離と、持ち場から離れた兵で集合を決める。
        // 11/18 クラウド（長久手の持ち主）：要が主人公のそばに着いても、遠くの一人が遅れと見なされ続けると、
        //   行軍の号令が残って行き先に詰めかけ、群れの後ろの兵が東の壁の手前 (140,10) で20秒立った。遅れの待ちは6秒まで
        const near = dist(F.men.anchor, P.pos) <= (run ? 5 : 8);
        F.menLagT = near && lagging ? (F.menLagT || 0) + 0.5 : 0;
        const far = !near || (lagging && F.menLagT <= 6);
        const want = { x: P.pos.x + 2, z: P.pos.z + 2 };
        // 古い行き先に着いた隊は、小さな移動にも追従を再開する。
        // 更新の6m待ちと集合の5m判定の間で、行軍命令のまま止まり続けない。
        const arrived = F.men.dest && dist(F.men.anchor, F.men.dest) <= 0.3;
        if (far && (F.men.order !== 'move' || !F.men.dest || dist(F.men.dest, want) > (arrived ? 1 : 6))) F.men.dest = { x: want.x, z: want.z };
        // 守備中の集合も行軍にする。通常の横隊のままだと十歩先の敵に応戦し、
        // 移動命令があっても主人公へ戻らない。集合中は目の前の敵だけを払う。
        // 11/18 cloud-29 の見回り（信吉隊の足軽が行き先(148,11)の8m 手前の東の壁で20秒止まる）：寄る途中で四秒ほとんど動かず、行き先の十二m 内なら、そこで止まって構える
        const mc = F.men.center?.();
        if (far && mc && F.men.order === 'move' && F.men.dest && dist(mc, F.men.dest) < 12) {
          if (!F.menStuck || dist(mc, F.menStuck) > 1) { F.menStuck = { x: mc.x, z: mc.z }; F.menStuckT = rt.t; }
          else if (rt.t - F.menStuckT > 4) { F.menStuck = null; F.men.order = 'hold'; F.men.dest = null; F.men.anchor.x = mc.x; F.men.anchor.z = mc.z; F.men.march = false; F.men.aggro = 6; F.men.seekRange = 8; F.menHoldT = rt.t; }
        } else F.menStuck = null;
        if (K1226MC) {
          const catchUp = (run || (K1226S1 && F.stage === 1 && d > 25)) && farthest > 10;
          F.men.footRunCap = catchUp ? 6.2 : 0;
          if (K1226NE) { const pv = Math.hypot(P.vel?.x || 0, P.vel?.z || 0), ne = run && pv > 2 && d > 8; if (ne !== !!F.men._k1226ne) { F.men._k1226ne = ne; F.men.noEngage = ne; F.men.fire = ne ? false : undefined; if (ne) for (const u of F.men.units) if (u.alive && !u.gone && u.target && dist(u.target.pos, u.pos) > 2) u.target = null; } }
          for (const u of F.men.units) {
            if ((catchUp || u._sbLost) && u.alive && !u.gone) { if (u._run0 == null) u._run0 = u.run; u._catchRun = 6.5; u.run = Math.max(u._run0 || 0, 6.5); }
            else if (u._run0 != null) { u.run = u._run0; u._run0 = null; u._catchRun = 0; }
          }
        }
        if (far && !(F.menHoldT && rt.t - F.menHoldT < 8 && dist(P.pos, F.men.anchor) < 16)) { F.men.order = 'move'; F.men.speed = K1226MC && (run || (K1226S1 && F.stage === 1 && d > 25)) && farthest > 10 ? 6.2 : run || farthest > 16 ? 5.4 : 4.4; F.men.march = true; F.men.aggro = 2; }
        else if (far) { /* 詰まりで止めた直後（八秒・本人が十六m 内）は動かし直さない */ }
        else {
          // 戻った直後に自由な攻撃へ替えると、また敵を追って主人公の周りが空になる。
          F.men.order = 'hold'; F.men.anchor.x = want.x; F.men.anchor.z = want.z;
          F.men.march = false; F.men.aggro = 6; F.men.seekRange = 8;
        }
      }
    }
    // 18:25 歴史好き bot 330秒（★★ 2回）：檜ヶ根から細ヶ根へ退く堀の手九人が、二十一歩先の徳川の新手を前に移動の下知のまま立った。
    //   退く間は二秒おきに、足も狙いも無く二十二歩内に敵がいる堀の兵（将を除く）を振り向かせて打ち合わせる（殿の槍）
    //   11/18 19:58 歴史好き bot 355秒（★★）：退き始めの一秒、二十二〜三十歩に榊原の残りがいる堀の兵十九人が列の歩き出しを待って立った→ 振り向く輪を三十歩へ
    if (F.stage === 4 && live(F.hori) && F.hori.order === 'move' && (F.horiKickT = (F.horiKickT || 0) - dt) <= 0) {
      F.horiKickT = 2;
      for (const u of F.hori.units) {
        if (!u.alive || u.gone || u.fleeing || u.type === 'busho' || u.target || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
        const e = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget);
        // 20:24 歴史好き bot 350秒：十二歩より遠い敵へ向けても列の歩みが狙いを消し、九人が立った→ 遠い敵の時は細ヶ根の方へ六歩ずつ歩かせる（退く足）
        if (e && dist(e.pos, u.pos) < 12) { u.target = e; u.moveTo = null; u.aiT = 2; }
        else if (e && F.hori.dest) { const dx = F.hori.dest.x - u.pos.x, dz = F.hori.dest.z - u.pos.z, l = Math.hypot(dx, dz) || 1; u.moveTo = { x: u.pos.x + dx / l * 6, z: u.pos.z + dz / l * 6 }; u.aiT = 2; }
      }
    }
    // 11/18 20:05 歴史好き bot 375秒（★★）：仏ヶ根へ走る④で、檜ヶ根に残った共通の新手十一人が攻めの号令のまま狙い無しで立った（段替えで本人へ向けたが本人は走り去る）。
    //   ④の間は二秒おきに、足も狙いも無い新手の兵に三十歩内の敵を狙わせる（どちらの方も）
    // 11/18 21:52 クラウド（長久手の持ち主）：③でも act bot 261秒、檜ヶ根の西 (−59,−28) で味方の新手の足軽が十五 m の敵を前に二十秒立った。
    //   ③も同じく（構えの号令の新手は十八歩内の敵だけ。持ち場を空けない）
    if ((F.stage === 3 || F.stage === 4 || F.stage === 5) && (F.rsvKickT = (F.rsvKickT || 0) - dt) <= 0) {
      F.rsvKickT = 2;
      for (const g of rt.army.groups) if ((g.isReserve || g._rsv) && live(g) && (g.order === 'attack' || (F.stage === 3 && g.order === 'hold'))) for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.target || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
        const e = rt.army.nearestEnemy(u, g.order === 'hold' ? 18 : 30, (o) => !o.fleeing && !o.noTarget);
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
      }
    }
    // 11/18 20:51 歴史好き bot 100秒（★★）：白山林の大須賀の手九人が、移動の下知のまま十二人の輪の中で立った（行き先の手前で揉み合いに詰まり着いた事にならない）。
    //   二秒おきに、移動の下知の寄せ手で足も狙いも無い兵は、十四歩内の敵を狙わせる。隊の真ん中が行き先の八歩内なら着いた事にして攻めへ
    if ((F.wvKickT = (F.wvKickT || 0) - dt) <= 0) {
      F.wvKickT = 2;
      for (const g of F.waves) if (live(g) && !g.general && g.order === 'move') {
        if (g.dest && dist(g.center(), g.dest) < 8) { g.order = 'attack'; g.dest = null; continue; }
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.target || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
          const e = rt.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.noTarget);
          if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
        }
      }
    }
    // 11/18 21:21 歴史好き bot 110秒（★★）：白山林で信吉隊の先手六人と水野忠重の備四人が、攻めの号令のまま狙い無しで向き合って立った。
    //   ①②の間は二秒おきに、攻めの号令で足も狙いも無い兵（どちらの方も・本人の組は除く）に二十五歩内の敵を狙わせる
    if ((F.stage === 1 || F.stage === 2) && (F.atkKickT = (F.atkKickT || 0) - dt) <= 0) {
      F.atkKickT = 2;
      for (const g of rt.army.groups) if (g !== F.men && !g.general && g.order === 'attack' && live(g)) for (const u of g.units) {
        if (!u.alive || u.gone || u.isPlayer || u.fleeing || u.noTarget || u.target || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
        const e = rt.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget);
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
      }
    }
    // 11/18 20:10 act bot（前にも 348・380秒）：御旗山の麓 (75,51) で敵の侍が本陣の旗本に一・八 m で詰まり、行き先を持ったまま二十秒立った（★1）。
    //   二秒おきに、本陣の旗本の三 m 内で足の止まった敵の兵（狙い無し）を、旗本の脇を回る五 m 先へ歩かせる
    if (F.honjin && (F.stage === 4 || F.stage === 5 || F.stage === 5.5) && (F.hjKickT = (F.hjKickT || 0) - dt) <= 0) {
      F.hjKickT = 2;
      const guards = [...F.honjin.filter(Boolean), ...[F.moriG, F.ikeSaki, F.ikeG].filter((g) => live(g) && g.order === 'hold')].flatMap((g) => g.units.filter((q) => q.alive && !q.gone));   // 21:31 act bot 368秒：森長可の旗本の脇でも敵の侍が四十二 m 先の狙いを持ったまま二十秒詰まった→ 構える森の旗本も回り道の的に
      // 21:07 歴史好き bot 376秒：敵の新手（共通の待つ備）十三人も (81,50) の本陣の脇で一点に重なって止まった→ 新手も同じく回らせる
      // 21:56 act bot 350秒：同じ (75,51) で、新手でも寄せ手でもない敵の組の侍が行き先 (31,7) を持ったまま森の旗本に二 m で詰まった→ 構えでない敵の組は全部回り道の的に
      for (const g of new Set([...F.waves, ...rt.army.groups.filter((q) => q.team === 1 && !q.general && (q.isReserve || q._rsv || q.order !== 'hold'))])) if (live(g)) for (const u of g.units) {
        // 20:32 歴史好き bot：本人を狙ったまま (75,51) で詰まった侍もいた→ 狙いが十四歩より遠ければ同じく回らせる
        if (!u.alive || u.gone || u.fleeing || (u.target && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 14) || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
        const q = guards.find((v) => Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 3);
        if (!q) continue;
        const dx = u.pos.x - q.pos.x, dz = u.pos.z - q.pos.z, l = Math.hypot(dx, dz) || 1;
        // 11/19 クラウド act bot（0136）：池田元助の先手の脇でも同じ詰まり→ 構える元助の先手・勝入の旗本も的に。
        // 11/19 クラウド act bot 368秒：同じ (75,51) でまた二十秒（五歩の回りでは旗本の列の次の兵に当たる）→ 三度回しても詰まる兵は九歩外へ大きく回す
        const k = (u._hjN = (u._hjN || 0) + 1) >= 3 ? 2 : 1;
        u.moveTo = { x: u.pos.x + (dx / l) * 2 * k - (dz / l) * 4.5 * k, z: u.pos.z + (dz / l) * 2 * k + (dx / l) * 4.5 * k }; u.aiT = 2 * k; u.target = null;
      }
    }
    // 信吉の馬廻は走る間、追いすがる敵との斬り合いに留まらず駆け抜ける（白山林に残ると堀の陣へ着かない）
    if ((F.stage === 1 || F.stage === 2 || F.stage === 3 || F.stage === 4) && F.hideG.order === 'move' && (F.hideT = (F.hideT || 0) - dt) <= 0) {
      F.hideT = 0.5;
      for (const u of F.hideG.units) if (u.alive && !u.gone && u.target) { u.target = null; u.watch = null; }
    }
    // 信吉が揉み合いや骸に引っかかって馬が進まない時は、行き先の方へ少し押し出す（白山林に取り残さない）
    // 12/05 14:15 UTC クラウド 長久手の持ち主（act bot 1353 の二遊び目 451〜541秒・敵を前に20秒 4回）：信吉が細ヶ根の手前 (−90,−28) で九十秒詰まった
    //   （馬廻の組は先に着いて hold・押し出しは④までだった）→⑤より後も、細ヶ根の行き先へ着くまで同じく押し出す
    if (F.stage >= 2 && F.hideU && F.hideU.alive && (F.hsT = (F.hsT || 0) - dt) <= 0) {
      F.hsT = 2;
      const H = F.hideU, D = F.stage >= 4 ? F.hideG.dest : HIDE_STOP, last = F.hsP;
      F.hsP = { x: H.pos.x, z: H.pos.z };
      if (D && last && Math.hypot(H.pos.x - last.x, H.pos.z - last.z) < 0.6 && dist(H.pos, D) > 10) {
        const dx = D.x - H.pos.x, dz = D.z - H.pos.z, l = Math.hypot(dx, dz) || 1;
        H.pos.x += dx / l * 2.2; H.pos.z += dz / l * 2.2; H.target = null;
      }
      // 11/18 16:52 act bot 211秒：馬廻（十九人）も白山林 (110,−29) で行き先を持ったまま二十秒立った（敵は遠い）。
      //   信吉と同じく、二秒で〇・六歩も進めない馬廻は行き先の方へ一歩ずつ押し出す（一息に飛ばさない）
      if (D && F.hideG.order === 'move') for (const u of F.hideG.units) {
        if (u === H || !u.alive || u.gone) continue;
        const q = u._hsP; u._hsP = { x: u.pos.x, z: u.pos.z };
        if (q && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 0.6 && dist(u.pos, D) > 10) {
          const dx = D.x - u.pos.x, dz = D.z - u.pos.z, l = Math.hypot(dx, dz) || 1;
          u.pos.x += dx / l * 1.2; u.pos.z += dz / l * 1.2; u.target = null; u.watch = null;
          // 11/19 07:20 クラウド 長久手の持ち主（act bot 0710 194秒★）：押し出しても (79,−23) で二十秒立った馬廻（敵 13m）。
          //   三度続けて詰まり本人から四十歩より遠い者は、細ヶ根へ落ち延びた事にして去らせる。近い者は行き先を持たせ直す
          u._hsN = (u._hsN || 0) + 1;
          if (u._hsN >= 3 && dist(u.pos, rt.player.u.pos) > 40 && u.type !== 'busho') rt.army.despawn(u);
          else { u.moveTo = { x: D.x, z: D.z }; u.aiT = 3; }
        } else if (q) u._hsN = 0;
      }
    }
    // 仏ヶ根の将は反撃中も旗のそばで戦い、主人公の行き先から姿を消さない。
    if (F.stage >= 4 && F.stage <= 5.5 && F.hotokeLords) for (const h of F.hotokeLords) {
      const u = h.u;
      if (!u || !u.alive || u.gone) continue;
      const dx = u.pos.x - h.x, dz = u.pos.z - h.z, d = Math.hypot(dx, dz);
      if (d > 8) {
        // 11/18 K358：一コマ0.6歩（毎秒三十六歩）で引くと、段の始めに池田・森が6m飛んで見えた（bot 4回）→ 歩く速さ（毎秒四歩）で寄せる
        const k = Math.max(8, d - 4 * dt) / d;
        u.pos.x = h.x + dx * k; u.pos.z = h.z + dz * k;
        // 12/05 05:25 UTC act bot 381秒（池田恒興の旗本 n=1「持ち場へ歩けず」・敵を前に20秒）：持ち場の八歩の縁で毎コマ相手を外され、赤備えを前に立ち尽くした
        //   →縁でも四歩内の相手とは斬り合いを続ける（遠い相手を追って旗から離れるのは今まで通り止める）
        if (!u.target || !u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 4) u.target = null;
        u.watch = null;
      }
    }
    // 御旗山の本陣の旗本と床几の大将は持ち場（陣幕の前）から離れない
    if (F.honjin) for (const g of F.honjin) if (g) for (const u of g.units) {
      if (!u._home) u._home = { x: u.pos.x, z: u.pos.z };
      else if (u.alive && Math.hypot(u.pos.x - u._home.x, u.pos.z - u._home.z) > 3) {
        // 12/12 クラウド 長久手の持ち主（act bot 0418 の★「兵が一息で飛んだ」1136回：家康の旗本 (138,83)→(132,81)）：持ち場が陣の幕・床几の箱の内に掛かった兵は
        //   押し出されて三歩を越え、持ち場へ一息に戻され、また押し出される（毎コマ六m の往復）→持ち場が箱の内なら今の所を持ち場にし、外なら歩く速さ（毎秒四歩）で三歩の縁へ寄せる
        const A = rt.army, hx = u._home.x, hz = u._home.z;
        if (A.solids?.length && A.solidBlocked?.(u, hx, hz)) u._home = { x: u.pos.x, z: u.pos.z };
        else { const dx = u.pos.x - hx, dz = u.pos.z - hz, d = Math.hypot(dx, dz), k = Math.max(3, d - 4 * dt) / d; u.pos.x = hx + dx * k; u.pos.z = hz + dz * k; }
        u.target = null;
      }
    }
    // 御旗山の本陣の旗本（討てない）は陣幕の前から出ない。斬り合いに引き込まれて丘を下り、主人公を斬らない（総大将は前に出ない）
    if (F.honjin && (F.hjT = (F.hjT || 0) - dt) <= 0) {
      F.hjT = 0.4;
      for (const g of F.honjin) if (g) { g.order = 'hold'; g.fixed = true; g.aggro = 0; g.seekRange = 0; for (const u of g.units) if (u.alive) { u.target = null; u.watch = null; } }
    }
    // 細ヶ根に退いた後の続きの任務には、それぞれの刻限がある。元の戦の刻限で途中から負けにしない。
    if (rt.t > TIME_UP && !F.k652m) return this.lose(rt, '赤備えに囲まれた');
    // 連れた兵が討たれても負けにしない（主人公のせいでない負けを作らない・十一1・十二3）
    // 行軍中の番所はまだ攻める相手。出発地点から遠くても、焼くまでは守りと加勢を残す。
    // それ以外の遠く離れた敵は去らせる（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      for (const g of F.waves) {
        if (F.stage === 0.5 && !F.banFire && (g === F.banG || g === F.banG2)) continue;
        // 12/12 11:50 UTC クラウド 長久手の持ち主（天王寺の関所 敵が少ない 40%）：道の半ばの物見も、出発の地点から百九十m 先で開戦一秒に去らされていた（十五人が0）。番所を焼くまでは残す。?k1212ban=0 で前
        if (K1212MONO && F.stage === 0.5 && !F.banFire && g === F.monoG) continue;
        if (F.stage === 0.5 && !F.banFire && g === F.mihaG) continue;   // 12/19 番所の見張り（march.js K1219NGM）も同じ
        // 12/19 08:57 UTC クラウド 長久手の持ち主：見張りの組を足すと act bot が段3（檜ヶ根）で倒れる回が出た（9遊び中5）。焼いた後に退く見張りは退き先（170,60）が
        //   段3 の本人の百二十m 内に入り、下の片付けに掛からず場の兵の枠を占め続けた→焼いて十二秒の後は、本人の四十五m より遠い見張りを去らせる
        if (g === F.mihaG && F.banFire && rt.t - F.banFire > 12) { for (const u of g.units) if (u.alive && !u.gone && dist(u.pos, P.pos) > 45) ntDespawn(rt, u); continue; }
        for (const u of [...g.units]) if (u.alive && !u.gone && dist(u.pos, P.pos) > 120) ntDespawn(rt, u);
      }
    }
    const el = rt.t - F.st0;
    const atGoal = dist(P.pos, goalOf(F.stage)) < goalR(F.stage);
    if (!F.there && atGoal) { F.there = true; F.at0 = rt.t; }
    // 兵に押されて持ち場の境に届かなくても、すぐそばで守り続けた場合は到着とする。
    // 離れた場所で待つだけでは進まず、守りの時間も引き続き必要。
    if (!F.there && (F.stage === 1 || F.stage === 3)) {
      const close = dist(P.pos, goalOf(F.stage)) < 20;
      // 敵に押されて境界を何度も跨いでも、持ち場の近くで守った時間は失わない。
      if (close) F.guardNear = (F.guardNear || 0) + dt;
      // 12/23 12時 UTC クラウド 長久手の持ち主（act bot --mobile 1229 の一遊び目：③檜ヶ根の段が 298→687秒の三百九十秒。丘の手前で榊原の手・新手と斬り合い続け、
      //   「百八十秒で最も近づけたのは十五m」＝二十歩の内に十秒いられず、着いた事にならず守りの数も進まなかった。そのせいで⑦細ヶ根の続きの段の途中で十八分が尽きた）
      //   →段に入って九十秒の後は、丘の三十五歩内で斬り合った時を半分の速さで数える（二十秒で着いた事に。遠くで待つだけでは進まない・?k1223cn=0 で前）
      else if (K1223CN && el > 90 && dist(P.pos, goalOf(F.stage)) < 35 && F.defended) F.guardNear = (F.guardNear || 0) + dt * 0.5;
      if (F.guardNear >= 10) { F.there = true; F.at0 = rt.t; }
    }
    // 味方が先に敵を倒しても、持ち場で守り抜けば進める。陣を離れた時間は数えない。
    // 攻撃を当てるまで終われない条件だけでは、敵のいない丘で刻限まで待たされる。
    if (F.stage === 1 || F.stage === 3) {
      const limit = 62;   // 11/19 07:15 六十二秒へ（act 426〜456秒で一戦7分強）。06:05 七十二秒へ（一戦を7分へ）。04:00 段の上限は両方とも九十秒（札が「／125」「／130」のまま九十秒で次へ進んでいた）
      // 11/22 クラウド 長久手の持ち主：act bot（mem=4）で丘の輪の外で斬り合い続け、守る時が進まず③が252秒（一戦 645秒）。輪の二倍内で戦う間は半分の速さで数える
      // 12/29 K1756-102（文句「敵の来ない持ち場で 0／62 秒を数える」）：敵が持ち場か本人の三十m に来るまで数えず、札の秒も出さない
      //   （二十秒たっても来なければ数え始める＝待たされ続けない）。?k1756b6=0 で前
      // 試し（t1225_goals1_nagakute）はこの区切りだけを切り出して流す：旗や兵の帳が無い場では前の数え方
      const foeWait = typeof K1756B6 !== 'undefined' && K1756B6 && !!rt.army;
      if (foeWait && F.guardFoeStage !== F.stage) {
        const g0 = goalOf(F.stage);
        if (atGoal) F.guardWait = (F.guardWait || 0) + dt;
        if (F.guardWait > 20 || rt.army.units.some((q) => q.alive && !q.gone && !q.fleeing && q.team === 1 && (dist(q.pos, g0) < 30 || dist(q.pos, P.pos) < 30))) { F.guardFoeStage = F.stage; F.guardWait = 0; }
      }
      const counting = !foeWait || F.guardFoeStage === F.stage;
      if (!counting) { /* まだ数えない */ }
      else if (atGoal) F.guardTime = Math.min(limit, F.guardTime + dt);
      // 到着と認める二十歩の範囲でも守りの時間を進める。境目で押し合うと到着済みなのに数が止まり、長く囲まれて倒れていた。
      else if (dist(P.pos, goalOf(F.stage)) < Math.max(20, goalR(F.stage) * 2.2)) F.guardTime = Math.min(limit, F.guardTime + dt * 0.5);
      // 一度持ち場に着いた後、敵に押されて離れても味方の守りは続く。戻った時にいつまでも守り直させない。
      // 12/25 ⑤の九：ただし丘・陣の三十五歩内まで。前はどこまで離れていても秒が貯まり段が済んだ（?g1225nk=0 で前）
      else if (F.there && el >= 110 && (!G1225NK || dist(P.pos, goalOf(F.stage)) < 35)) F.guardTime = Math.min(limit, F.guardTime + dt);
      const seconds = Math.floor(F.guardTime);
      if (counting && seconds !== F.guardShown) {
        F.guardShown = seconds;
        rt.objProgress('main', `持ち場の守り ${seconds}／${limit}秒`);
      }
    }
    // 12/05 15:05 UTC クラウド 長久手の持ち主（act bot 1500 の353秒の倒れ）：④⑤で本人が檜ヶ根 (12〜25,−17〜−37) に残り、
    //   丘に残った敵の新手（共通の待つ備は十八歩に敵が来ると aggro 18 で起き直す）・大須賀の手・布陣の備が九十秒追い続けた（傷 新手61・大須賀55）。
    //   ④⑤の間、本人が仏ヶ根から五十歩より遠い時、本人の四十歩内で仏ヶ根から遠い敵の組（赤備えを除く）は本人を的にせず、六歩内の相手とだけ斬り合う（数・刃・寄せは変えない）
    if ((F.stage === 4 || F.stage === 5) && (F.calmT = (F.calmT || 0) - dt) <= 0) {
      F.calmT = 1;
      const PU = rt.player.u;
      if (PU?.alive && dist(PU.pos, HOTOKE) > 50) for (const g of rt.army.groups) if (g && g.team === 1 && live(g) && !g.routed && g.name !== '井伊の赤備え') {
        const c = g.center(); if (!c || dist(c, HOTOKE) < 50 || dist(c, PU.pos) > 40) continue;
        g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = Math.min(g.seekRange ?? 8, 8);
        if (g.focus === PU) g.focus = null;
        for (const u of g.units) if (u.target === PU && dist(u.pos, PU.pos) > 6) u.target = null;
      }
    }
    // 12/12 16:45 UTC クラウド 長久手の持ち主：act bot 1626 の一遊び目 326秒の倒れ（★★・④檜ヶ根から仏ヶ根へ走る (21,−9)→(41,−27) で榊原康政の手に囲まれ、
    //   命が半分を切っても一太刀10〜12が十五秒続いた 43→1。②③の和らげは④で効かず、檜ヶ根の残り・布陣の備（0.6）は全き刃のまま）。
    //   同じ回の 1636・1639 の三遊びも①番所・白山林（110〜143秒）で番所の守り・大須賀康高の旗本（0.6）の一太刀18〜24に倒れた。
//   ②と同じく①（番所への道・白山林）と④も、命が半分を切った間だけ 0.45 の手を 0.3、0.6 の手を 0.4 に（七割へ戻れば元に。⑤へは持ち越さない）。組頭の手は別の決め。?k1212s4=0 で前
    // 12/19 21時 クラウド 長久手の持ち主（20時の行の残り＝②〜③の囲み倒れ。一太刀 20〜45 の元は数でなく、布陣の備・大須賀康高の旗本など本人への倍 0.6 の手が
    //   ②③では和らがず、床が命の三割六分のままだった＝①④だけの 0.6→0.4 を②③にも（命が半分を切った間だけ・七割五分へ戻れば元に。数・寄せ・隊どうしの刃は同じ）。?k1219s6=0 で前
    if (K1212S2 && (F.stage === 2 || (K1224MO && F.k652m === 'on') || (K1212S4 && (F.stage === 4 || F.stage === 0.5 || F.stage === 1))) && (F.s3SoftT = (F.s3SoftT || 0) - dt) <= 0) {
      F.s3SoftT = 1;
      const PU = rt.player.u, low = PU.hp < PU.maxHp * (K1212LW ? 0.65 : 0.5), ok = PU.hp > PU.maxHp * (K1212LW ? 0.85 : 0.7), s4 = F.stage !== 2 || K1219S6;
      for (const g of rt.army.groups) if (g && g.team === 1) {
        if (low && g.dmgMultPlayer === 0.45) { g.dmgMultPlayer = 0.3; g._nagakuteSoft = true; }
        else if (ok && g._nagakuteSoft) { g.dmgMultPlayer = 0.45; delete g._nagakuteSoft; }
        else if (s4 && low && g.dmgMultPlayer === 0.6 && !/の組頭の手$/.test(g.name || '')) { g.dmgMultPlayer = 0.4; g._nagakuteSoft6 = true; }
        else if (ok && g._nagakuteSoft6) { g.dmgMultPlayer = 0.6; delete g._nagakuteSoft6; }
        else if (s4 && low && g.dmgMultPlayer == null) { g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.67; g._nagakuteSoftN = true; }   // 倍を持たない組（番所の守り 0.35 など）は隊の刃の三分の二
        else if (ok && g._nagakuteSoftN) { g.dmgMultPlayer = null; delete g._nagakuteSoftN; }
      }
    }
    // 12/25 23:45 UTC クラウド 長久手の持ち主（act bot --mobile 2315・2330・2341 の六遊びで三つ倒れ、三つとも走る段〔F.stage 2・白山林→檜ヶ根〕の 232〜266秒：
    //   (135,−32) などで回り込みの榊原・大須賀の手の三〜四人に同時に囲まれ、命 51→7 を三秒。刃の倍はもう 0.3 まで下げてあり、残る元は同時の太刀の数）：
    //   ⑦の K1225RT と同じく、走る段で命が半分を切ったら（十五秒おき・三度まで）本人の七m 内で本人を狙う敵のうち近い二人を残し、ほかは一・二秒よろめかせて
    //   本人から六歩離す（数・刃・寄せ・刻限は同じ＝易しくはせず、背と横から一度に討ち切られない）。?k1225r2=0 で前
    if (K1225R2 && F.stage === 2 && (F.r2T = (F.r2T || 0) - dt) <= 0) {
      F.r2T = 0.5;
      const PU = rt.player.u;
      if (PU.alive && PU.hp < PU.maxHp * 0.5 && (F.r2N || 0) < 3 && rt.t > (F.r2At || -99) + 15) {
        const ring = [];
        for (const o of rt.army.units) if (o.alive && !o.gone && o.team !== PU.team && !o.fleeing && !o.isStruct && (o.target === PU || o.atk?.target === PU) && dist(o.pos, PU.pos) < 7) ring.push(o);
        if (ring.length > 2) {
          F.r2At = rt.t; F.r2N = (F.r2N || 0) + 1;
          ring.sort((a, b) => dist(a.pos, PU.pos) - dist(b.pos, PU.pos));
          for (const o of ring.slice(2)) {
            o.atk = null; o.swing = null; o.stagger = Math.max(o.stagger || 0, 1.2); o.pullUntil = 0;
            const dx = o.pos.x - PU.pos.x, dz = o.pos.z - PU.pos.z, l = Math.hypot(dx, dz) || 1; o.target = null; o.moveTo = { x: o.pos.x + dx / l * 6, z: o.pos.z + dz / l * 6 }; o.aiT = 2.5;
          }
        }
      }
    }
    // 12/19 09:20 UTC クラウド 長久手の持ち主（act bot --mobile 0900〜0910 の十六遊びで四つ倒れ、三つは②白山林の守り 183〜247秒）：
    //   描かずの跡で、②の白山林の陣 (179,−42) の本人の四十m 内に、段の寄せ（大須賀・榊原・丹羽の手）の外の布陣の備（大須賀康高の備 37・徳川の北東の備 二・三・東南の備・織田信雄の備・井伊の先手）が
    //   百人近く寄り、命が三割を切っても全部が本人を的にした（受けた傷の三分の一が布陣の備）。④⑤の calmT と同じく、②で命が半分を切った間だけ、
    //   段の寄せでない布陣の備は本人を的にせず六歩内の相手とだけ斬り合う（味方とは斬り合い続ける）。命が八割五分に戻るか段が替われば元の寄せに。数・刃は同じ。?k1219s1c=0 で前
    if (K1219S1C && (F.s1cT = (F.s1cT || 0) - dt) <= 0) {
      F.s1cT = 1;
      // 12/23 22:55 UTC クラウド 長久手の持ち主（枝 hh の act bot 2233 の282秒の倒れ）：白山林を出て檜ヶ根へ走る段（F.stage 2）に入ると back で元の寄せに戻り、
      //   命三割の本人の二十五m 内に布陣の備（北東の備 二・大須賀康高の備・水野忠重の備・東南の備）が戻って八十余人に囲まれ、逃げ道を失って東へ押し戻された→走る段も同じく深手の間は群がらない。?k1223rn=0 で前
      const runOn = K1223RN && F.stage === 2;
      // 12/24 17時 クラウド 長久手の持ち主（act bot 1601 の268秒の倒れ：段の替わりで命を半ばまで戻した直後＝命五割ちょうどで『半分を切った間』に入らず、
      //   走る段の入り十八秒目に織田信雄の備・大須賀康高の備・北東の備 二・東南の備 一など六つの備に一度に囲まれ十一秒で 0）
      //   →走る段の入り十五秒は、命が八割五分を切っていれば群がらない（数・刃は同じ）。?k1224s2e=0 で前
      const s2e = K1224S2E && runOn && rt.t - (F.st0 || 0) < 15;
      // 12/25 18時 クラウド 長久手の持ち主（16004 の［未］：act bot --mobile 1532 の281秒・1547 の252秒の倒れ。段3 に入って五十秒足らずで、榊原・大須賀の手に加え
      //   徳川の北東の備 一・織田信雄の備にも背から囲まれ一太刀も返せず倒れた。信雄の勢は家康と御旗山から仏ヶ根へ向かい、檜ヶ根の堀の陣には懸かっていない＝史実にも外れる）
      //   →段3 も、命が七割を切った間は段の寄せ（F.w3・『の手』『の旗本』）でない布陣の備は本人を的にせず六歩内の相手とだけ斬り合う。榊原の寄せ・数・刃は同じ。?k1225s3c=0 で前
      const s3On = K1225S3C && F.stage === 3;
      const PU = rt.player.u, on = (F.stage === 1 || runOn || s3On) && PU?.alive && PU.hp < PU.maxHp * (s2e ? 0.85 : s3On ? 0.7 : 0.5), back = (F.stage !== 1 && !runOn && !s3On) || !PU?.alive || PU.hp > PU.maxHp * (s2e ? 0.9 : 0.85);
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1) continue;
        if (g._k1219c) { if (back) { g.aggro = g._k1219c.a; g.seekRange = g._k1219c.s; delete g._k1219c; } continue; }
        if (!on || !live(g) || g.general || (F.w1 && F.w1.includes(g)) || (F.w3 && F.w3.includes(g)) || /の手$|の旗本$/.test(g.name || '')) continue;
        const c = g.center(); if (!c || dist(c, PU.pos) > 40) continue;
        g._k1219c = { a: g.aggro, s: g.seekRange };
        g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = Math.min(g.seekRange ?? 8, 8);
        if (g.focus === PU) g.focus = null;
        for (const u of g.units) if (u.target === PU && dist(u.pos, PU.pos) > 6) u.target = null;
      }
    }
    // 12/24 21時 クラウド 長久手の持ち主（act bot 1832 の四遊び目 257秒の倒れ：③の走る段 (145,−22)→(164,−20) で大須賀康高の旗本・大須賀康高の手・北東の備 二に押し戻され、
    //   命32 から一太刀10 が続いた。段の寄せの『の手・の旗本』は K1219S1C の外で、命三割を切っても 0.3/0.4 のまま）
    //   →走る段で命が三割五分を切った間だけ、『の手・の旗本』の本人への刃をさらに六割に（打つ数・寄せ・隊どうしの刃は同じ。命六割へ戻るか段が替われば元に）。?k1224s2d=0 で前
    if (K1224S2D && (F.s2dT = (F.s2dT || 0) - dt) <= 0) {
      F.s2dT = 0.5;
      const PU = rt.player?.u, deep = F.stage === 2 && PU?.alive && PU.hp < PU.maxHp * 0.35, up = F.stage !== 2 || !PU?.alive || PU.hp > PU.maxHp * 0.6;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1) continue;
        if (g._k1224d) { if (up) { if (g.dmgMultPlayer === g._k1224d.v) g.dmgMultPlayer = g._k1224d.o; delete g._k1224d; } continue; }
        if (!deep || g.general || !/の手$|の旗本$/.test(g.name || '')) continue;
        const o = g.dmgMultPlayer, v = (o ?? (g.dmgMult ?? 1)) * 0.6;
        g._k1224d = { o, v }; g.dmgMultPlayer = v;
      }
    }
    // 12/24 21時 クラウド 長久手の持ち主（act bot 2056 の一遊び目 464秒の倒れ：⑤の後の勝入様への走り〔5.5〕に入っても、名乗った井伊の物頭〔本人への刃 0.55・崩れず本人を的に〕が
    //   (48,135) で付きまとい、命72 から九秒で 0。5.5・⑥は深手の床が 0.45 のままだった）
    //   →⑤を出たら物頭は本人を追い回さず（六歩内の相手とだけ斬り合う）、本人への刃を 0.35 に。5.5・⑥も命が半分を切った間は床 0.25（上の floorGmMin）。数は同じ。?k1224ik=0 で前
    if (K1224IK && F.stage !== 5 && F.akaMono && !F._ikMono && live(F.akaMono)) {
      F._ikMono = true;
      const g = F.akaMono, PU = rt.player.u;
      g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 0.55, 0.35); g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = Math.min(g.seekRange ?? 8, 8);
      if (g.focus === PU) g.focus = null;
      for (const u of g.units) if (u.target === PU && dist(u.pos, PU.pos) > 6) u.target = null;
    }
    if (F.stage === 0.5) { March.tick(rt, this.ctx(rt), dt); return; }
    if (F.stage === 5.5) { Ikeda.tick(rt, this.ctx(rt)); return; }
    // 12/12 12:10 UTC クラウド 長久手の持ち主：act bot 1203 の268秒の倒れ（②白山林から檜ヶ根へ走る (150,−24) で大須賀・水野の手に囲まれ、三秒で命 90→19）。
    //   ③と同じく②の走る段も、命が半分を切った間だけ 0.45 の手の本人への刃を 0.3 に（数・寄せは同じ。段の替わりで③へ持ち越し、③を出る時に戻す）。?k1212s2=0 で前
    if (F.stage === 1) {
      // 隊への移動命令だけでは、敵を狙う本人が馬印を離れてしまう。本人の持ち場も毎コマ守る。
      const H = F.hideU, home = F.hideHome || CAMP;
      F.hideOff = dist(H.pos, home) > 6;
      // 行軍から戻る途中で離れていた時は、一息で馬印の前へ飛ばさず、馬の足で戻す（bot が 15m の飛びを見た）。
      if (F.hideOff) {
        const dx = home.x - H.pos.x, dz = home.z - H.pos.z, d = Math.hypot(dx, dz), step = Math.min(d, 5 * dt);
        H.pos.x += dx / d * step; H.pos.z += dz / d * step;
      }
      // 12/25 02:00 UTC クラウド 長久手の持ち主：K1225SY の狙いはここで毎コマ消されていた（描かずの罠で 594 回とも此処）→持ち場の六m 内に居る間は、六m 内の生きた寄せ手への狙いだけ残す（?k1225sy=0 で前）
      const keepT = K1225SY && !F.hideOff && H.target && H.target.alive && !H.target.fleeing && dist(H.target.pos, H.pos) < 6;
      if (!keepT) H.target = null;
      H.watch = null; H.moveTo = null;
      F.hideG.order = 'hold'; F.hideG.fixed = true;
      const left = F.w1.reduce((s, g) => s + aliveN(g), 0);
      // 一度持ち場に着き、守りの時間を果たした後は、押し出されて輪の外にいても退きの下知を出す。
      // 12/25 03:40 UTC クラウド 長久手の持ち主（act bot --mobile 0326 の二遊び目 270秒の倒れ・枝 sy2 の 193秒の倒れ：②白山林の陣 (176,−40) で守りの数が満ちる前に、
      //   大須賀康高の旗本・織田信雄の備に囲まれ命31→3。命が六割を切ると侍の一太刀は床の十二〔共通 player_hurt の 0.6×0.8×0.25〕より下がらず、組の刃をいくら和らげても効かない）
      //   →陣に着いて三十秒守った後、命が三割五分を切ったら、信吉様の馬廻に陣を預けて檜ヶ根へ走る段へ（段の替わりの手当てと走る段の和らげに渡す）。?k1225sd=0 で前
      const sdOut = K1225SD && F.there && F.guardTime >= 30 && P.hp < P.maxHp * 0.35;
      if (sdOut && !F._sdSaid) { F._sdSaid = true; rt.say('使番', '陣は馬廻が支える！　檜ヶ根へ走られよ！', 2.6); }
      if (sdOut || (atGoal && ((F.defended && F.guardTime > 44 && left <= F.w1N() * 0.45) || (F.guardTime > 36 && left <= F.w1N() * 0.15))) || (F.there && F.guardTime >= 62)) {
        if (F.there) rt.award((t) => t.side.push('白山林で信吉様の陣を守った'), '白山林で信吉様の陣を守った');
        this.stage(rt, 2);
      }
    } else if (F.stage === 2) {
      // 主人公が堀の陣に着けば、すぐに榊原の手が坂の下に現れる（着いて待たせない・三2）。遅れても飛ばさない（二の6）
      const H = F.hideU, hArr = dist(H.pos, HIDE_STOP) < 12;
      // 12/12 12:30 UTC クラウド 長久手の持ち主（天王寺の関所 段2 の敵が少ない 50%）：檜ヶ根に着いた本人が、追手を振り切って六十m 内に敵の無いまま信吉を十五秒待った（241〜257秒 本人の百m 内の敵0）。
      //   着いて六秒、本人の六十m 内に敵が無ければ榊原の寄せ（③）へ進む。?k1212ban=0 で前
      const quiet = K1212MONO && F.there && rt.t - F.at0 > 6 && !rt.army.nearestEnemy(rt.player.u, 60, (o) => !o.fleeing);
      if (F.there && ((atGoal && (hArr || (el > 6 && dist(H.pos, HIDE_STOP) < 45))) || rt.t - F.at0 > 15 || quiet)) {   // 一度着けば、追手に押し戻されても十五秒で次へ進む
        if (hArr) rt.say('三好信吉', '……助かった。堀の陣じゃ', 2.4);
        if (!K1225RN && dist(P.pos, HIDE_STOP) < 30) rt.award((t) => t.side.push('信吉様と檜ヶ根まで走った'), '信吉様と檜ヶ根まで走った', H.pos);   // K1497：走って着いただけの手柄の札は出さない
        this.stage(rt, 3);
      }
    } else if (F.stage === 3) {
      // 12/05 21:25 UTC クラウド 長久手の持ち主：act bot 2025・2119 の220〜226秒の倒れ（③丘の西 (11,−11) で榊原の手に囲まれ、0.45 の刃でも侍22・鉄砲21が五秒に続いた）。
      //   ③で本人の命が半分を切った間だけ、0.45 の手（榊原の寄せ・二の手・回り込み）の本人への刃を 0.3 に。七割へ戻れば 0.45 に（数・寄せ・隊どうしの刃は同じ）
      if ((F.s3SoftT = (F.s3SoftT || 0) - dt) <= 0) {
        F.s3SoftT = 1;
        const PU = rt.player.u, low = PU.hp < PU.maxHp * (K1212LW ? 0.65 : 0.5), ok = PU.hp > PU.maxHp * (K1212LW ? 0.85 : 0.7);
        for (const g of rt.army.groups) if (g && g.team === 1) {
          if (low && g.dmgMultPlayer === 0.45) { g.dmgMultPlayer = 0.3; g._nagakuteSoft = true; }
          else if (ok && g._nagakuteSoft) { g.dmgMultPlayer = 0.45; delete g._nagakuteSoft; }
          else if (K1219S6 && low && g.dmgMultPlayer === 0.6 && !/の組頭の手$/.test(g.name || '')) { g.dmgMultPlayer = 0.4; g._nagakuteSoft6 = true; }
          else if (ok && g._nagakuteSoft6) { g.dmgMultPlayer = 0.6; delete g._nagakuteSoft6; }
        }
      }
      // 堀の陣を破られる：戦える徳川の兵が鉄砲の列の後ろ（西）に十二人。
      // 倒れた兵や退く兵が残っていても、陣を突破した人数には数えない。
      // 12/05 09:00 UTC act bot 228秒の負け：本人が丘の西の縁 (7,−12) で斬り合い、本人に群がった榊原の手が「列の後ろ」に数えられて〔失〕。
      //   本人の九歩内の敵・本人を狙う敵は、陣を抜けた者でなく本人と斬り合う者なので数えない
      //   09:30 act bot 242秒：榊原の手の行き先は檜ヶ根 (12,−10) そのもので、着いて広がった者が x<10 * WD で「抜けた」に数えられ、段の三十三秒で〔失〕→抜けの線は丘の八歩西（信吉の息つく所の手前）に
      let inside = 0;
      const pp = P.pos;
      for (const g of F.w3) if (g && !g.routed && g.order !== 'retreat' && g.order !== 'flee') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && u.pos.x < HINOKI.x - 8 && Math.abs(u.pos.z - HINOKI.z) < 26 && u.target !== P && (u.pos.x - pp.x) ** 2 + (u.pos.z - pp.z) ** 2 > 81) inside++;
      // 丘の上で交戦中の兵が一瞬線を越えただけでは突破としない。
      F.breachTime = inside >= 12 ? F.breachTime + dt : 0;
      if (F.breachTime >= 8) return this.lose(rt, '堀様の陣を破られた');
      // 11/19 04:00 act bot 0352：③で本人の討ち取り0（堀の鉄砲が坂の半ばで寄せ手を倒し、丘の前の本人に誰も届かない）。
      //   持ち場に着いて十秒過ぎ、本人の十四歩内に寄せ手が無ければ、四秒おきに一番近い榊原の組を本人の前へ登らせる（鉄砲で倒し切らせない）
      if (atGoal && F.guardTime > 10 && (F.s3PullT = (F.s3PullT || 0) - dt) <= 0) {
        F.s3PullT = 4;
        const P0 = P.pos; let near = false, best = null, bd = 1e9;
        for (const g of F.w3) if (live(g) && !g.routed) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { const d = dist(u.pos, P0); if (d < 14) near = true; if (d < bd) { bd = d; best = g; } }
        if (!near && best && bd < 70) { best.order = 'move'; best.dest = { x: P0.x + 5, z: P0.z + 3 }; best.onArrive = (q) => { if (!stopped(rt) && F.stage === 3 && !q.routed && q.order === 'move') q.order = 'attack'; }; best.focus = rt.player.u; }
      }
      // 12/05 14:10 UTC クラウド 長久手の持ち主（act bot 1326 の★「229秒 榊原の手の足軽が move のまま本人の横で六秒」）：
      //   組の頭が行き先に着くまで、先に着いた者が本人の横で歩く下知のまま立っていた→組の誰かが本人の七歩内に来たら、その組はすぐ斬り掛かる
      for (const g of F.w3) if (live(g) && !g.routed && g.order === 'move') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && dist(u.pos, P.pos) < 7) { g.order = 'attack'; g.focus = rt.player.u; break; }
      const left = F.w3.reduce((s, g) => s + aliveN(g), 0);
      // 時間切れの救済も、持ち場に着いて実際に守った後に限る。
      if ((atGoal && ((F.defended && F.guardTime > 44 && left <= F.w3N * 0.4) || (F.guardTime > 32 && left <= F.w3N * 0.2))) || (F.there && F.guardTime >= 62) || (F.there && F.guardTime >= 32 && el > 150)) {
        rt.say('堀秀政', '押し返したぞ！', 2.2);
        if (F.there) rt.award((t) => t.side.push('檜ヶ根で追手を押し返した'), '檜ヶ根で追手を押し返した');
        this.stage(rt, 4);
      }
    } else if (F.stage === 4) {
      if (F.there) {
        if (F.there) rt.say(rt.G?.name || '自分', '武蔵守様！　家康の本隊が後ろに！', 2.6);
        this.stage(rt, 5);
      } else if (el > 40) {
        // 11/21 クラウド 長久手の持ち主：act bot 四回に一回、仏ヶ根へ走る道で斬り合い続けこの段が140秒（ふだん16〜22秒・一戦 519秒）。
        //   四十秒を過ぎたら着くのを待たずに赤備えを寄せる（行き先は同じ仏ヶ根・⑤の討死は本人が三十五歩内に来るのを待つ）
        rt.say('使番', '井伊の赤備えが仏ヶ根へ！　武蔵守様の陣へ急がれよ！', 2.8);
        this.stage(rt, 5);
      }
    } else if (F.stage === 5) {
      F.menN0r = Math.max(F.menN0r || 0, aliveN(F.men));
    } else if (F.stage === 6) {
      // 12/24 23:45 UTC クラウド 長久手の持ち主（act bot --mobile 2335 の756秒の倒れ：K1224NF で続きの二段目『旗本の先手』の場が本人の所 (−19,−99) になり、
      //   十二人の寄せ手と後の『旗本の二の手』に六十五秒囲まれ命 98→1）→続きの段（F.dp）の間、本人の命が三割五分を切ったら、本人の三十m 内の敵の組の本人への刃を 0.3 までに。
      //   六割へ戻れば元へ（数・寄せ・刻限・隊どうしの刃は同じ）。?k1224dp=0 で前
      // 12/25 04:50 UTC 同（台帳 15212：枝 sy2 の act bot 0240 の660秒の倒れ＝⑦の本番〔F.dp の前〕に榊原の手・番所の加勢に囲まれ 33→22→7→0）：
      //   上の和らげを⑦の本番にも広げ、加えて命が三割五分を切ったら堀の殿が割って入る（K1225RT 下）。?k1225rt=0 で前
      if ((F.dp || K1225RT) && K1224DP && (F.dpSoftT = (F.dpSoftT || 0) - dt) <= 0) {
        F.dpSoftT = 1;
        const PU = rt.player.u, low = PU.hp < PU.maxHp * 0.35, ok = PU.hp > PU.maxHp * 0.6;
        for (const g of rt.army.groups) if (g && g.team !== PU.team) {
          if (low && !g._k1224dp && live(g) && g.units.some((x) => x.alive && !x.gone && dist(x.pos, PU.pos) < 30)) { g._k1224dp = { v: g.dmgMultPlayer }; g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.3); }
          else if (ok && g._k1224dp) { g.dmgMultPlayer = g._k1224dp.v; delete g._k1224dp; }
        }
      }
      // 12/25 04:50 UTC 同（K1225RT）：⑦の本番で命が三割五分を切ったら（二十秒おき・三度まで）、本人の七m 内で本人を狙う寄せ手のうち近い二人を残し、
      //   ほかは一・二秒よろめかせて近くの味方（落ち武者・堀の殿）へ狙いを替え、堀の殿を本人の所へ寄せる。共通の床（侍十二）は下がらないので、同時の太刀の数を減らす
      if (K1225RT && !F.dp && !F.pursuitClosed && (F.rtSaveT = (F.rtSaveT || 0) - dt) <= 0) {
        F.rtSaveT = 1;
        const PU = rt.player.u;
        if (PU.alive && PU.hp < PU.maxHp * 0.35 && (F.rtSaveN || 0) < 3 && rt.t > (F.rtSaveAt || -99) + 20) {
          const ring = [];
          for (const o of rt.army.units) if (o.alive && !o.gone && o.team !== PU.team && !o.fleeing && !o.isStruct && (o.target === PU || o.atk?.target === PU) && dist(o.pos, PU.pos) < 7) ring.push(o);
          if (ring.length > 2) {
            F.rtSaveAt = rt.t; F.rtSaveN = (F.rtSaveN || 0) + 1;
            ring.sort((a, b) => dist(a.pos, PU.pos) - dist(b.pos, PU.pos));
            for (const o of ring.slice(2)) {
              o.atk = null; o.swing = null; o.stagger = Math.max(o.stagger || 0, 1.2); o.pullUntil = 0;
              const e = rt.army.nearestEnemy(o, 14, (q) => q !== PU && !q.fleeing && !q.noTarget);
              if (e) { o.target = e; o.moveTo = null; }
              else { const dx = o.pos.x - PU.pos.x, dz = o.pos.z - PU.pos.z, l = Math.hypot(dx, dz) || 1; o.target = null; o.moveTo = { x: o.pos.x + dx / l * 6, z: o.pos.z + dz / l * 6 }; }
              o.aiT = 2.5;
            }
            if (live(F.hori) && !F.hori.routed) {
              const c = F.hori.center?.();
              if (c && dist(c, PU.pos) < 80) {
                F.hori.order = 'move'; F.hori.march = false; F.hori.speed = 4.4; F.hori.dest = { x: PU.pos.x, z: PU.pos.z };
                F.hori.onArrive = (q) => { if (stopped(rt) || F.stage !== 6) return; q.order = 'attack'; q.aggro = 14; q.seekRange = 18; q.onArrive = null; };
              }
            }
            if (!F._rtSaid) { F._rtSaid = true; rt.say('堀秀政', '退く者を討たすな！　殿は押し返せ！', 2.6); }
          }
        }
      }
      // 細ヶ根へ先回りしても、出た追手は下の下知で本人へ寄せる。
      // 追手が近づく前に味方に討たれても、五手を超えて際限なく新手を出さない。
      // 枠待ちで一手も出せないまま百五十秒を越えても、追手の出現を省かない。
      if (!F.pursuitClosed && (el < RETREAT_T || !F.pursuitMet) && (!atGoal || !F.pursuitMet) && rt.t > F.nextPursuit && F.pursuit.length < 5) {
        // 11/18 クラウド（長久手の持ち主）：十四秒おきでは本人が細ヶ根へ駆ける四十秒に追手が三手しか出ず、三十 m 内の敵が1〜7人（描かずの通し 622〜643秒）。
        //   駆ける間は九秒おきに出し、五手で後ろと南から追いすがらせる（着いた後は元の十四秒）
        F.nextPursuit = rt.t + (atGoal ? 14 : 9); this.pursue(rt);
      }
      // 11/19 05:00 せっかち bot 443秒（★★「61秒 任務札が変わらず敵もいない」）：細ヶ根に着いた本人の三十歩内に追手が一人も来ず、退く段の六十秒を待つだけだった。
      //   着いて八秒を過ぎ、二十六歩内に敵がいなければ、三秒おきに一番近い生きた追手の組を本人の前へ寄せる
      if (atGoal && !F.pursuitClosed && el > 8 && (F.pullT = (F.pullT || 0) - dt) <= 0) {
        F.pullT = 3;
        if (!rt.army.nearestEnemy(rt.player.u, 26, (o) => !o.fleeing && !o.noTarget)) {
          let best = null, bd = 1e9;
          for (const g of F.pursuit) if (Retreat.chasing(g)) { const d = dist(g.center(), P.pos); if (d < bd) { bd = d; best = g; } }
          if (best) {
            best.noAI = true; best.march = true; best.focus = null;
            for (const u of best.units) if (u.alive && !u.gone) { u.target = null; u.watch = null; }
            best.order = 'move'; best.dest = { x: P.pos.x + 6, z: P.pos.z + 4 };
            best.onArrive = (q) => { if (stopped(rt) || F.stage !== 6 || F.pursuitClosed || q.routed) return; q.dest = null; q.march = false; q.noAI = false; q.order = 'attack'; };
          }
        }
      }
      // 隊の後尾が遅れて到着の下知が出なくても、先頭が退く者に迫れば追撃に移る。
      if (!F.pursuitClosed) for (const g of F.pursuit) if (Retreat.chasing(g) && g.order === 'move') {
        for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
          let target = dist(u.pos, P.pos) < 7 ? P : null;
          if (!target && F.ochi) for (const v of F.ochi.units) {
            if (v.alive && !v.gone && !v.fleeing && dist(u.pos, v.pos) < 7) { target = v; break; }
          }
          if (target) {
            g.dest = null; g.onArrive = null; g.march = false; g.noAI = false; g.order = 'attack'; g.focus = target;
            break;
          }
        }
      }
      // 11/18 17:13 歴史好き bot 570秒：本人の三十五歩内の赤備えの追手六人が、攻めの号令のまま狙いを持たず棒立ちした（★★ 2回）。
      //   追撃が止む前は二秒おきに、三十歩内に敵がいて足も狙いも無い追手へ一番近い敵を狙わせる
      if ((F.akaKickT = (F.akaKickT || 0) - dt) <= 0) {   // 21:16 歴史好き bot 540秒：追撃が止んだ後も攻めのまま残る赤備え四人が立った→ 攻めの号令の組は止んだ後も見る（止んだ組は退きの号令）
        F.akaKickT = 2;
        for (const g of [...F.pursuit, ...(F.aka || [])]) if (live(g) && g.order === 'attack') for (const u of g.units) {   // 20:24 歴史好き bot 500秒：⑤から残る井伊の赤備え四人も立った→ 追手と同じく
          // 18:00 歴史好き bot 535秒：狙いが倒れた・逃げた・三十歩より遠い追手も棒立ちした（★★）→ 狙いを持ち直させる
          const tg = u.target, lost = tg && (!tg.alive || tg.gone || tg.fleeing || Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) > 30);
          if (!u.alive || u.gone || u.fleeing || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) { u._akSt = 0; continue; }
          // 20:55 歴史好き bot 515秒（★★）：狙いを持ったまま三十歩内の落ち武者と向き合い、足を出さず四人が立った→ 狙いがあっても四秒立てば狙いの足元へ歩かせる
          if (u.target && !lost) { if ((u._akSt = (u._akSt || 0) + 1) >= 2 && dist(tg.pos, u.pos) > 2.2) { u.moveTo = { x: tg.pos.x, z: tg.pos.z }; u.aiT = 2; u._akSt = 0; } continue; }
          const e = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget);
          if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
        }
      }
      // 11/19 クラウド act bot 430秒（★）：崩れて退く赤備えの足軽が (-70,20) で行き先 (92,67) を持ったまま二十秒立った（十二歩に落ち武者）。
      //   退きの号令で足の止まった敵は、三秒おきに行き先へ八歩ずつ歩かせ、本人から四十歩より遠ければ片付ける
      if ((F.rtKickT = (F.rtKickT || 0) - dt) <= 0) {
        F.rtKickT = 3;
        for (const g of rt.army.groups) if (g.team !== P.team && (g.order === 'retreat' || g.routed) && g.dest) for (const u of g.units) {
          if (!u.alive || u.gone || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
          if (dist(u.pos, P.pos) > 40) { rt.army.despawn(u); continue; }
          const dx = g.dest.x - u.pos.x, dz = g.dest.z - u.pos.z, l = Math.hypot(dx, dz) || 1;
          u.target = null; u.moveTo = { x: u.pos.x + dx / l * 8, z: u.pos.z + dz / l * 8 }; u.aiT = 3;
        }
      }
      // 18:33 歴史好き bot 585秒（★★）：落ち武者六人が赤備えの追手五人と向き合ったまま、互いに打ちかからず立った（逃げる隊は六歩までしか寄らない）。
      //   二秒おきに、足も狙いも無く十歩内に追手がいる落ち武者を振り向かせて打ち合わせる
      if (live(F.ochi) && (F.ochiKickT = (F.ochiKickT || 0) - dt) <= 0) {
        F.ochiKickT = 2;
        let e2;
        for (const u of F.ochi.units) {
          if (!u.alive || u.gone || u.fleeing || u.atk || Math.hypot(u.vel.x, u.vel.z) > 0.1) continue;
          // 20:55 歴史好き bot 515秒：狙いを持ったまま立つ落ち武者も、十歩内の狙いなら打ちかかる足を出させる
          if (u.target) { const t = u.target; if (t.alive && !t.gone && dist(t.pos, u.pos) < 10 && dist(t.pos, u.pos) > 2.2) { u.moveTo = { x: t.pos.x, z: t.pos.z }; u.aiT = 2; } continue; }
          const e = rt.army.nearestEnemy(u, 10, (o) => !o.fleeing && !o.noTarget);
          if (e) { u.target = e; u.moveTo = null; u.aiT = 2; if (!e.target) { e.target = u; e.aiT = 2; } }
          // 21:16 歴史好き bot 540秒：十〜三十歩の赤備えと向き合ったまま九人が立った（列の歩きの六歩が効かない）→ 狙いの無い追手の方を落ち武者へ寄せる
          else if ((e2 = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget && !o.target && o.group?.order === 'attack'))) { e2.target = u; e2.moveTo = null; e2.aiT = 2; }
          // 20:24 歴史好き bot 500秒：十〜三十歩に追手がいる落ち武者八人が、列の歩き出しを待って立った→ 細ヶ根の方へ六歩ずつ逃げさせる
          else if (F.ochi.dest && rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget)) { const dx = F.ochi.dest.x - u.pos.x, dz = F.ochi.dest.z - u.pos.z, l = Math.hypot(dx, dz) || 1; u.moveTo = { x: u.pos.x + dx / l * 6, z: u.pos.z + dz / l * 6 }; u.aiT = 2; }
        }
      }
      // 落ち武者が細ヶ根の十四歩内まで来たら、並びの揃いを待たずに着いた事にして構えさせる（歴史好き bot 615秒：移動の下知のまま八人棒立ち）
      //   18:00 歴史好き bot 535秒（★★）：要（anchor）は着いたが、追手と打ち合う遅れ者で隊の真ん中が十四歩より遠く、着いた四人が移動の下知のまま立った→要が四歩内に着いても締める
      if (live(F.ochi) && F.ochi.order === 'move' && F.ochi.dest && (dist(F.ochi.center(), F.ochi.dest) < 14 || dist(F.ochi.anchor, F.ochi.dest) < 4)) { F.ochi.march = false; F.ochi.order = 'hold'; F.ochi.dest = null; }
      if (Retreat.done(rt, this.ctx(rt), atGoal, el)) this.win(rt);
    }
  },

  // 11/29 02:10 UTC クラウド 長久手の持ち主（K582・act bot --mobile 417秒★「崩れた部隊が、また戦っている」家康の旗本・井伊の赤備え flee 4回）：
  //   update の後に走る共通の手（軍の頭の連鎖崩壊・本陣の守り・大将の囲み）が組を崩すと、次のコマの兵の動きの間だけ兵が相手を持ったままだった。
  //   一コマの終わり（兵を描く前）にも同じ押さえを回す。数と強さは同じ
  lateUpdate(rt) { routHold(rt); },

  lose(rt, why) {
    const F = rt.flags;
    if (stopped(rt)) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.objFail('main');
    rt.finish({ scriptedEnd: true, failureReason: why }, 6);
  },

  win(rt) {
    const F = rt.flags;
    if (stopped(rt)) return;
    F.ending = true;
    rt.objDone('main');
    if (K1226MK) { const o = rt.objectives.find((x) => x.id === 'mono4'); if (o && !o.state) { o.state = 'done'; rt.lastMainDone = o.text; } }
    rt.tracker.main = true;
    rt.player.u.invuln = true;
    // 11/18 20:55・21:07 歴史好き bot 490・515秒（★★）：勝った後の二十八秒の間、仏ヶ根から残る赤備え（追手の数に入らない）四人と落ち武者が向き合って立った（終わりの間は段の下知が止まる）。
    //   勝った時、残る徳川の手は家康の本隊の退きに合わせて東（小幡城の方）へ引き揚げ、落ち武者はその場で構える
    for (const g of F.waves) if (live(g) && !g.general) {
      g.noAI = true; g.focus = null; g.order = 'retreat'; g.onArrive = null; g.dest = { x: 170 * WD, z: 60 * WD }; g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.target = null; u.watch = null; }
    }
    if (live(F.ochi)) { F.ochi.march = false; F.ochi.order = 'hold'; F.ochi.dest = null; for (const u of F.ochi.units) { u.target = null; u.moveTo = null; } }
    const n = Retreat.saved(rt, this.ctx(rt)), txt = n > 0 ? `兵${n}人を連れて細ヶ根まで退いた` : '細ヶ根まで生きて退いた';
    rt.award((t) => t.side.push(txt), txt);
    rt.banner('長久手　羽柴軍敗北', n > 0 ? '兵を連れて退いた' : '生きて退いた');
    rt.say('堀秀政', '勝入殿も之助も武蔵守も討たれた。よう生きて戻った', 3);
    rt.after(3.4, () => rt.say('使番', '家康の本隊は小幡城へ退きましてござる。本多忠勝は小牧の守りに残ったとの知らせにござる', 3.6));
    rt.after(10, () => rt.say('羽柴秀吉', '家康は、戦では勝てぬ男よ', 3));
    rt.after(13.6, () => rt.say('使番', '筑前様の本隊は無事。竜泉寺の川を越えて参られました', 3.4));
    rt.after(18.2, () => rt.say('羽柴秀吉', '十万の兵がおっても、家康を屈ませることはできなんだか', 3.4));
    rt.after(22.6, () => rt.say('羽柴秀吉', 'ならば信雄殿と和を結び、家康が出て来ずにおれぬようにしてやる', 3.6));
    // 11/18 k41：六つの声を23秒に詰めると、長い使番の知らせ（六秒）で待ち列が21秒遅れ、最後の二言が終わりに間に合わなかった→読む長さに合わせて広げ、終わりを28秒に
    rt.finish({ scriptedEnd: true }, 28);
  },

  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.stage) return;
    const ok = (o) => !o.fleeing && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3;
    const t = goalOf(F.stage);
    const run = (F.stage === 5.5 && !F.ikeFight) || F.stage === 2 || F.stage === 4 || F.stage === 6 || Math.hypot(t.x - u.pos.x, t.z - u.pos.z) > 14;   // K1226IK：勝入様の旗本に着いた後の赤備えとの斬り合いは走らない
    // 走る間は、行き先までの道を塞ぐ敵だけを払う。横や後ろの追手へ向き直って足を止めない。
    const dx = t.x - u.pos.x, dz = t.z - u.pos.z, len = Math.hypot(dx, dz);
    const ahead = (o) => {
      if (!ok(o)) return false;
      if (!run) return true;
      if (len < 2) return false;
      const ex = o.pos.x - u.pos.x, ez = o.pos.z - u.pos.z;
      const forward = (ex * dx + ez * dz) / len;
      return forward > 0 && forward < len && Math.abs(ex * dz - ez * dx) / len < 1.4;
    };
    const e = b.army.nearestEnemy(u, run ? 2.6 : 10, ahead);
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    goTo(p, inp, t.x, t.z, 2);
    if (run) inp.runHeld = true;
  },
};
// 11/21 cloud-08（章の通し）：足軽大将（位3）からは馬上で出陣し、味方より先に番所へ着いて番所の守りに一人で囲まれ、29〜36秒で倒れた（通し二回・位3と4で再現）。
//   番所を焼く段は徒歩の働きなので本人は徒歩で（軍勢の馬はそのまま。敵の数と強さは変えない）。徒歩なら位3で二回とも達成（431・429秒）
// 11/21 cloud-19：本人だけ徒歩（08）は、全戦共通の騎馬の供（battle.js makeHorseTomo）が入ったので外した（司令塔の決め）
// 11/21 19:00 クラウド 長久手の持ち主：騎馬の供が付いても、位3・4の馬上では番所へ一人先に着き二回とも30秒台に倒れた（act bot 章の見なし campfrom=3・camprank=3／4）→本人だけ徒歩に戻す（敵の数と強さは変えない）
t03b_nagakute.playerOnFoot = true;
// 12/12 23:40 UTC クラウド 長久手の持ち主（act bot 2319 の361秒★★19回「戦う兵が遠景の大軍 #9 の中」＝描かずの照らしで #9 は徳川の名のある将の周りの軽い輪〔taisho_guard〕で、
//   退く道を西へ動いていた）：布陣図の足し（fujin_fill.js）が『井伊直政の先手』『織田信雄の信雄の本陣』『大須賀康高の二の備』に将を立て、台本が後から出す井伊直政（⑤）・信雄（④の本陣）・
//   大須賀（②）と同じ名の将が二人になっていた（212・227秒に井伊直政が二度生まれる）。行の兵はそのまま、将だけ立てない。?k830fill=0 で前
t03b_nagakute.fillNoLead = ['井伊直政', '織田信雄', '大須賀康高', '徳川家康'];
// 12/29 K1756-102（文句「檜ヶ根の押し合いに森長可の名札」）：広い戦場の表（wide_field.js）が、④で仏ヶ根に出る森長可・池田父子を開戦から檜ヶ根の北にも立て、
//   同じ将が二人いた（描かずの跡：273秒に本人の31mに「森長可の備」）。三人の表の行は置かない（台本が仏ヶ根に立てる）。?k1756b6=0 で前
if (!/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '')) t03b_nagakute.wideSkip = (r) => /^(森長可|池田恒興|池田元助)$/.test(r.taisho || '');
// 12/12 23:35 UTC クラウド 長久手の持ち主（全アカウント最優先・重さ）：上の先作り（prewarmLooks）は携帯の形の置き場から出る前に追い出され、描かず 216秒 水野忠重の一人目の作り 35ms（一コマ 61ms）・
//   232秒 丹羽氏次 18ms が残った。途中で出る名のある将四人を共通の作り置き（def.namedLater・army_reserve.js warmNamedLater・四人まで）に残す。姿の指定は general() と同じ。?k1212t03bnl=0・?apx nof41res で前
t03b_nagakute.namedLater = /[?&]k1212t03bnl=0/.test(typeof location !== 'undefined' ? location.search : '') ? [] :
  [['水野忠重', MIZU], ['丹羽氏次', TOKU], ['井伊直政', AKA], ['榊原康政', SAKA]].map(([name, kit]) => ({ type: 'busho', team: 1, faction: 'tokugawa', o: { ...kit, name, invuln: true, horse: true } }));
// 12/25 08:30 UTC クラウド 長久手の持ち主（K1225NW・重さ）：上の namedLater の作り置きは、読み込みの時に敵の組がまだ無く家（faction）が決まらず一人も作られていなかった
//   （b.namedWarm＝n:0・reserve の model が空・描かず 188秒 丹羽氏次の作り 19ms／193.9秒 水野忠重 34ms）。敵の家を sides.b に書く（出る時の家と同じ 'tokugawa'）。?k1225nw=0 で前
const K1225RN = !/[?&]k1225rn=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 K1497 走る段（②の後）の行を立てない
const TSU2 = !/[?&]tsu2=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ⑭：途中から続けた時の段の作り直し（下の afterResume）
const K1225NW = !/[?&]k1225nw=0(&|$)/.test(globalThis.location?.search || '');
t03b_nagakute.sides = { a: { name: '羽柴勢（中入り）', mon: 'toyotomi' }, b: { name: '徳川・織田信雄勢', mon: 'tokugawa', ...(K1225NW ? { faction: 'tokugawa' } : {}) } };
// 画面の兵数は始まりの札と同じ中入り二万対一万四千。局地戦へ移っても初期人数を替えない。
// 退去・逃走・後続の到着を討死と取り違えず、倒れた兵だけ一度数える。
function countFallen(rt) {
  const F = rt.flags;
  // やり直しの写しで集合も戻す。写されない弱い集合では、復活後の討死を数え損ねる。
  if (!F.countedFallen) { F.countedFallen = new Set(); F.fallen = [0, 0]; }
  // 12/01 K738 stall_kick 係 Mac：毎コマ呼ぶので番号読みに（同じ順・同じ答え）
  const us = rt.army.units;
  for (let i = 0; i < us.length; i++) { const u = us[i];
    if (u.alive || !(u.hp <= 0) || u.isStruct || u.isPlayer || u.civ || (u.team !== 0 && u.team !== 1) || F.countedFallen.has(u)) continue;
    F.countedFallen.add(u); F.fallen[u.team]++;
  }
}
t03b_nagakute.force = (rt) => {
  if (rt?.flags && rt.army) countFallen(rt);
  const fallen = rt?.flags?.fallen;
  // 小牧の対陣と同じく、本物の兵一人を二十人に見立てる。
  return { a: Math.max(0, 20000 - (fallen?.[0] || 0) * 20), a0: 20000,
    b: Math.max(0, 14000 - (fallen?.[1] || 0) * 20), b0: 14000, casualtiesCounted: true };
};
t03b_nagakute.date = () => '天正十二年四月九日　朝・初夏';
t03b_nagakute.history = '小牧で家康とにらみ合う中、池田恒興の策で、池田恒興・元助、森長可、堀秀政、三好信吉（秀吉の甥。翌年に羽柴秀次と名を改める）のおよそ二万が、家康の留守の三河を突こうと東へ回り込んだ（中入り）。家康はこれを知って小牧山を出て追い、四月九日の朝、白山林で休んでいた信吉の隊を後ろと横から襲って崩した。信吉は馬を失いながら逃れた。堀秀政は檜ヶ根で鉄砲を揃えて追手を押し返したが、家康の本隊が池田・森の後ろへ回ったと知って退いた。家康と信雄は堀と池田・森の間の御旗山（富士ヶ根）に金扇の馬印を立てて本陣を置き、井伊直政の赤備えらを前に出した。長久手で池田・森の勢は前と横から押し包まれ、森長可は眉間を撃たれ、池田元助は安藤直次に、恒興は永井直勝に討たれた。秀吉は戦では家康に勝てず、この年の十一月に信雄と和睦し、家康とも手を結んだ。その翌年の十一月、家康の重臣 石川数正が岡崎を出て、秀吉のもとへ走った。白山林・檜ヶ根・仏ヶ根の間隔と向きは縮めた復元で、主人公の組の動きは遊びのための筋書き。檜ヶ根に柵・堀を築いた記述は無いので置かない。香流川の流れと仏ヶ根の西の田は地形の写しの推定。';
t03b_nagakute.famous = [];
t03b_nagakute.botGuardFlee = (b) => b.flags.stage === 2 || b.flags.stage === 4 || b.flags.stage === 6 || (b.flags.stage === 5.5 && !b.flags.ikeFight);
t03b_nagakute.botEvacuating = (b) => b.flags.stage === 6;
// 12/25 05:30 UTC クラウド 長久手の持ち主（act bot --mobile 0521 の247秒の倒れ・枝 sy2 0240 の660秒の倒れ）：走る段（③檜ヶ根へ・⑤仏ヶ根へ・5.5・⑦細ヶ根へ）で命が三割を切ると、
//   共通の退き（playbot survive）が味方の列＝東の白山林の陣・仏ヶ根の方へ下がらせ、百人の寄せ手の中へ戻って倒れた（描かずの跡 POSLOG：216〜249秒 (146,−36)→(196,−46) 避・敵100）。
//   走る段は戦の頭（行き先のピンへ走る・道を塞ぐ敵だけ払う）に任せる。遊ぶ人も深手ならピンへ走る。?k1225or=0 で前
if (!/[?&]k1225or=0(&|$)/.test(globalThis.location?.search || '')) t03b_nagakute.botOwnRetreat = (b) => b.flags.stage === 2 || b.flags.stage === 4 || (b.flags.stage === 5.5 && !b.flags.ikeFight) || b.flags.stage === 6;
// 11/18 22:10 せっかち bot 538秒（★★ 2回）：勝った後の六つの声（二十八秒）に「飛ばす」が出なかった→ 勝った後は飛ばして結果へ進める（読みたい人は待てば全部流れる）
t03b_nagakute.canSkip = (rt) => (rt.over && rt.tracker.main === true && rt.flags.ending && rt.player.u.alive && (rt.endT ?? 0) > 2 ? '結果へ進む' : '');
t03b_nagakute.skip = (rt) => { rt.endT = Math.min(rt.endT ?? 1.2, 1.2); };
// 目標の並び（goals5.js）。段の一行は行いと場所で書く（AR の 1・AW の 3）
const st = (n) => (rt) => (rt.flags.stage ?? 0) >= n;
STAGES.t03b_nagakute = [[BAN_TEXT], [STAGE_TEXT[1], st(1)], ...(K1225RN ? [] : [[STAGE_TEXT[2], st(2)]]), [STAGE_TEXT[3], K1225RN ? st(2) : st(3)], [STAGE_TEXT[4], st(4)], [IKE_TEXT, st(5.5)], [STAGE_TEXT[6], st(6)]];
withGuard(t03b_nagakute);

export { t03b_nagakute };
export default t03b_nagakute;

const K1219S6 = !/[?&]k1219s6=0(&|$)/.test(globalThis.location?.search || '');
const K1225SY = !/[?&]k1225sy=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 ②白山林で馬廻の尽きた信吉が六m 内の寄せ手に打ち掛かる
const K1219WL = !/[?&]k1219wl=0(&|$)/.test(globalThis.location?.search || '');
const WL_KEEP = (u) => u._wlPull !== true;   // 壁の外へ三歩より出た味方は上の寄せに任せる
const WL_RT = { army: null, flags: null, buf: [], wrap: { units: null } };   // 12/25 06時 寄せる兵を除いた並びは毎コマ new せず使い回す
const K1219LN = !/[?&]k1219ln=0(&|$)/.test(globalThis.location?.search || '');
const K1219AL = !/[?&]k1219al=0(&|$)/.test(globalThis.location?.search || '');
const K1220S1 = !/[?&]k1220s1=0(&|$)/.test(globalThis.location?.search || '');
const K1223CN = !/[?&]k1223cn=0(&|$)/.test(globalThis.location?.search || '');
const K1220LR = !/[?&]k1220lr=0(&|$)/.test(globalThis.location?.search || '');
const K1225R2 = !/[?&]k1225r2=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 23時 走る段で深手なら囲みを二人に
const K1225RT = !/[?&]k1225rt=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 ⑦の本番で深手なら囲みを二人に・堀の殿が割って入る
const K1225SD = !/[?&]k1225sd=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 ②白山林で三十秒守って深手なら走る段へ
const G1225NK = !/[?&]g1225nk=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 ⑤の九：離れたままでは守りの秒を数えない
const K1224DP = !/[?&]k1224dp=0(&|$)/.test(globalThis.location?.search || '');
const K1219ST2 = !/[?&]k1219st2=0(&|$)/.test(globalThis.location?.search || '');
const K1219HP = !/[?&]k1219hp=0(&|$)/.test(globalThis.location?.search || '');
const K1219LK = typeof location === 'undefined' || !/[?&]k1219lk=0(&|$)/.test(location.search);
const K860 = typeof location === 'undefined' || !/[?&]k860=0(&|$)/.test(location.search);
import { toyotomiMore, MORE as TMORE } from './toyotomi_more.js';
import { allyGroupK, prewarmLooksK } from './bhelp.js';
// 12/24 22:40 UTC クラウド 長久手の持ち主（act bot --mobile 2056 の803秒〔失〕K780：続きの最後の段で『持ち場の務めを果たせず』・命100 のまま西へ走る途中）：
//   続きの三段の場は勝った時の本人の所一つきり（toyotomi_more の P）で、前の段の hunt の組を追って本人が離れると、次の段の印が遠くに残り、歩く間に段の上限が来た。
//   段の始めに本人が元の場の四十五m より遠い時だけ、その段の場を本人の今の所にする（近い時は元の場のまま）。段の数・敵・刻限は同じ。?k1224nf=0 で前
if (TMORE.t03b_nagakute && !/[?&]k1224nf=0(&|$)/.test(globalThis.location?.search || '')) {
  TMORE.t03b_nagakute.followPlayer = true;
  TMORE.t03b_nagakute.followAt = (rt) => {
    const p = rt.player?.u?.pos; if (!p) return null;
    const P0 = rt.flags._k1224nf || (rt.flags._k1224nf = { x: p.x, z: p.z });
    return Math.hypot(p.x - P0.x, p.z - P0.z) <= 45 ? P0 : null;
  };
}
toyotomiMore(t03b_nagakute, 't03b_nagakute');   // K674：勝った後の続きの段（一戦10任務）

// 12/12 物差し 問い1（JPjoy t71）：番所〜退く道の十一の札を五つの任務にまとめる（段の判定・ピン・敵は変えない。k1212_mono.js・?k1212mono=0 で前）
t03b_nagakute.missionGroups = [
  [/番所/, '三河への道で徳川方の番所を焼く'],
  [/白山林|檜ヶ根の堀様の陣へ走る/, '白山林で信吉様の陣を守り、檜ヶ根へ走る'],
  [/榊原の手を通さない|森長可様の旗まで走る/, '檜ヶ根で榊原の手を止め、仏ヶ根へ走る'],
  [/南の仏ヶ根で井伊|池田勝入/, '仏ヶ根で井伊の赤備えを止め、勝入様を救う'],
  [/細ヶ根|退く道|追う徳川|北の尾根/, '細ヶ根へ退き、追う徳川を討つ'],
];
// 12/26 12:30 UTC クラウド 長久手の持ち主（K1497「チェックマークが頻繁に現れると簡単すぎる」・act bot --mobile 1208 の任務の流れ 565→571秒・649→655秒）：
//   細ヶ根に着いた所で⑤『細ヶ根へ退き、追う徳川を討つ』に〔済〕が付き、六秒後に続きの段（追手を討つ）の札で同じ行が出直して〔済〕が消える、を二度くり返した。
//   ⑤の中の段が済んでも〔済〕にしない（共通の monoKeepOpen・音だけ）。⑤の〔済〕は戦の最後の勝ちで一度だけ付ける（win）。段の判定・ピン・敵は同じ。?k1226mk=0 で前
const K1226MK = !/[?&]k1226mk=0(&|$)/.test(globalThis.location?.search || '');
if (K1226MK) t03b_nagakute.monoKeepOpen = ['mono4'];
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t03b_nagakute, [['白山林', CAMP], ['檜ヶ根', HINOKI], ['仏ヶ根', HOTOKE], ['御旗山', HONJIN]]);
