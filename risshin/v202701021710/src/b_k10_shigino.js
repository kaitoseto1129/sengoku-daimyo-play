// ======================================================================
// 徳川編⑩　鴫野の戦い（慶長十九年十一月二十六日・1614　冬の早朝）　docs/chapter3_tokugawa.md の「10.」が正
// 手本と出所：docs/battle_refs/k10_shigino.md
// 大坂冬の陣。大坂城の東、大和川と平野川に挟まれた鴫野は低い湿地で、大軍は堤の上しか動けない。
// 豊臣方は堤に三重の柵を作り、井上頼次に二千で守らせた。上杉景勝の軍（およそ五千）の先手・須田長義と安田能元が柵を奪い、井上は討ち死に。
// 大坂城から大野治長・渡辺糺・木村宗明・竹田永翁らが一万二千で来援し、上杉の先手は一の柵まで押し戻された。
// 二番手の水原親憲が隊を堤の左右へ開いて鉄砲を一斉に放ち、安田能元が槍で突き入って押し返した。
// 家康は上杉に「退いて休め」と命じたが、景勝は戦の最中に退かぬと拒み、榊原康勝らの助けも着いて、豊臣勢は城へ退いた。
// 主人公は須田長義の先手に加わる上杉の部将。目標は五つ（STAGES）：
//   ①一の柵・二の柵の鉄砲衆を討つ ②三の柵の井上頼次を討つ ③水原の鉄砲の後ろまで退く ④渡辺・木村の隊を押し返す ⑤竹田永翁の隊を討つ
// 目標は実際の戦果で進める。最後は川越しの鉄砲で今福を救って締める。
// 11/3 kaito AP〜AV：見せかけの軍勢（farHost・clash・addDistantArmy）は置かず、見える兵は全部本物。旗は上杉（竹に雀・毘）・榊原（無）・豊臣（桐）だけ。
//   総大将の上杉景勝は東の本陣の陣幕で床几に座り、来援の大野治長は西の奥で馬上のまま旗本に囲まれ、どちらも前に出ない（AT3）。ほかの名のある将は全員馬上。
//   兵の比：柵を攻める間は上杉が多く、来援の後は豊臣が二倍を超える（押し戻される苦しさ）。
// 座標：北が −z、東が +x。堤（鴫野の道）は東西に z=0。大坂城は西（−x）の遠く。
// 地形：大阪平野の低地は平らなので、国土地理院の標高は混ぜず、手で描いた堤と湿地にした。
// ======================================================================
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const K1226BK_OFF = typeof location !== 'undefined' && /[?&]k1226bk=0\b/.test(location.search || '');
const K0102FR_OFF = /[?&]k0102fr=0\b/.test(globalThis.location?.search || '');   // 1/02 段⑤の頭の竹田勢の要の駆け（下の _k10run）
const K1226S5_OFF = typeof location !== 'undefined' && /[?&]k1226s5=0\b/.test(location.search || '');
const K1226LB_OFF = typeof location !== 'undefined' && /[?&]k1226lb=0\b/.test(location.search || '');
const K1226SH_OFF = typeof location !== 'undefined' && /[?&]k1226sh=0\b/.test(location.search || '');
// 12/28 T14（K582）：本人が南岸へ着いた後、射場へ取り付いた豊臣の手（筒衆が脇差で受けていた）が居れば、その一番近い者。印も bot もそこへ（立って待たない）。?k582vo=0 で前
function riverIntr(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (K582VO_OFF || !P || !F.riverAid || F.ending || dist(P, RIVER) > 26) return null;
  if (F._rvI && fighting(F._rvI) && dist(F._rvI.pos, RIVER) < 32) return F._rvI.pos;   // 一度決めたら討つまで替えない
  F._rvI = null; if (rt.t < (F._rvIT || 0)) return null; F._rvIT = rt.t + 0.5;
  let bd = 24;
  for (const g of rt.army.groups) if (g.team === 1 && g.units) for (const u of g.units) if (fighting(u) && !u.fleeing && u.pos.z > RIVER.z - 4 && dist(u.pos, RIVER) < 24) { const d = dist(u.pos, P); if (d < bd) { bd = d; F._rvI = u; } }
  return F._rvI ? F._rvI.pos : null;
}
// 段④⑤で本人が持ち場の線より西へ流れたか（四十m で入り・三十m で解ける。bot の癖を止める印・botEvacuating と botNoCover が見る）
function shigBack(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (K1226LB_OFF || !P || F.ending || !(F.step === 4 || F.step === 5 && !F.riverAid)) return (F._lb = false);
  if (P.x < HOLD.x - 40) F._lb = true; else if (P.x > HOLD.x - 30) F._lb = false;
  return !!F._lb;
}
const WD = wideOf('k10_shigino');   // K834 共通の倍（field_wide.js）
import { distToPolyline } from './world.js';
import { nobori, hut, yagura, jinmaku, kagaribi, umajirushi } from './props.js';
import { enemyGroup, allyGroup, nm, wallLine, prewarmSteps } from './bhelp.js';
import { k712FarSpot, seenSpot, inFrameSpot } from './spawn_sight.js';
const K582VO_OFF = /[?&]k582vo=0\b/.test(globalThis.location?.search || '');   // 12/28 T14：川越しの斉射を半分ずつ（段撃ち）。0 で前
const K0102KW_OFF = /[?&]k0102kw=0\b/.test(globalThis.location?.search || '');   // 1/02：射場の南の川へ入った本人を水原が呼び戻す。0 で前
const K1227GL_OFF = /[?&]k1227gl=0\b/.test(globalThis.location?.search || '');   // 12/27 続きの段で組から離れた者を見えない時だけ組の後ろへ
import { KIT } from './b_nagashinojo.js';
import { osakaFar } from './osaka_far.js';
import * as uesugi from './k10/uesugi.js';   // 上杉の旗の列と、家康の「上杉はやはり上杉よ」
import { GENERALS } from './units_data.js';
import { STAGES, KILLS, cut } from './stages.js';
import { TEGARA_ON } from './merit.js';
import { sfx } from './audio.js';
import { timeslipField } from './timeslip_field.js';
import { revealName } from './battle_intel.js';
import { goalsTick } from './hud_goals.js';
import { jikanPin, jikanOn } from './k780_jikan.js';   // 12/25 逆寄せの侍大将のピンを bot と人で同じに
import { fujinRealN, FUJIN } from './fujin_layout.js';
// 11/30 クラウドせ（K659・mem_budget 300 --mobile 描かず 一秒ごと：開戦〜27秒 261〜268・62秒 265・136秒 290・179秒 268＞上限250）：
//   開戦は本人の四〜四十m に布陣の表の後備え・後詰が上限＋十二まで立ち、近いので外せなかった → 伊賀・真田丸と同じく携帯だけ表の空きを二十引く（パソコンは tRoomPC 0＝今まで通り）
if (isTouch && FUJIN.k10_shigino) Object.assign(FUJIN.k10_shigino, { tRoom: -20, tRoomPC: 0 });
import { isTouch } from './touch.js';
import { MEM_BUDGET } from './device_tier.js';   // K564 記憶の予算（3GB は180・4GB は205）
import { sightScreenUnit, sightPoint } from './battle_sight.js';
import { isEn, addEn } from './i18n.js';
// K516 英語版：英語の時だけ鴫野の字の表を読む（日本語の時は読まない・重さ0）
//   表が届く前に任務の札が書かれると英に直らない（通しで『1　須田長義に続き…』が残った）→英語の時だけ読み終えてから戦を組む
if (isEn()) { try { addEn((await import('./i18n_k10_shigino.js')).default); } catch (e) {} }

const ID = 'k10_shigino';
TEGARA_ON.add(ID);

// ---- 名のある武将の甲冑（ここだけで足す。無ければ足す）。黒を基本に、威しの色だけで分ける（AV1） ----
const face = (o) => ({ w: 1.05, jaw: 1.1, chin: 1, cheek: 1, gaunt: 0.2, brow: 1.2, nose: 1, nw: 1.1, eye: 1.1, t: 5, hair: 0x15110d, age: 40, ...o });
const give = (name, g) => { GENERALS[name] ||= { horo: 0, haoriMonCol: 0xe6dfcf, skin: 0x9c7453, ...g }; };
give('上杉景勝', { armor: 0x1c1a18, lace: 0x3a2e24, hat: 'kabuto_s', haori: 0x2a241e, mon: 'none', tack: 0x2a2018, lord: true,
  face: face({ age: 59, brow: 1.4, jaw: 1.2, gaunt: 0.4, beard: { mus: 0.6, musW: 1, droop: 0.4, goat: 0.3, side: 0.2, stub: 0.6 } }) });
give('直江兼続', { armor: 0x1e1c1a, lace: 0x2a3a58, hat: 'kabuto_s', haori: 0x22283a, mon: 'none',
  face: face({ age: 55, jaw: 1, brow: 1.2, beard: { mus: 0.5, musW: 0.9, droop: 0.3, goat: 0.2, side: 0.1, stub: 0.4 } }) });
give('須田長義', { armor: 0x1e1c1a, lace: 0x4a3a2a, hat: 'kabuto_w', haori: 0x2e2620, mon: 'none',
  face: face({ age: 37, beard: { mus: 0.6, musW: 1, droop: 0.3, goat: 0.2, side: 0.2, stub: 0.6 } }) });
give('安田能元', { armor: 0x201e1c, lace: 0x5a4630, hat: 'kabuto_t', haori: 0x302820, mon: 'none',
  face: face({ age: 57, gaunt: 0.4, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.4, side: 0.4, stub: 0.8 } }) });
give('水原親憲', { armor: 0x1c1c1e, lace: 0x4a4a3a, hat: 'kabuto_m', haori: 0x28282a, mon: 'none',
  face: face({ age: 68, gaunt: 0.6, brow: 1.4, beard: { mus: 0.9, musW: 1.1, droop: 0.6, goat: 0.7, side: 0.5, stub: 1 } }) });
give('榊原康勝', { armor: 0x1e1e22, lace: 0x2a3a58, hat: 'kabuto_s', haori: 0x22283a, mon: 'none',
  face: face({ age: 25, jaw: 1, brow: 1, beard: { mus: 0.3, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.2 } }) });
// 12/05 クラウド 鴫野の持ち主（歴史好きの bot「名のある将なのに並の侍と同じ」）：堀尾忠晴は慶長四年（1599）生まれ、冬の陣で十六の若い出雲の国主。髭の無い若い顔・堀尾の分銅の紋
give('堀尾忠晴', { armor: 0x1e1c1c, lace: 0x3a4a6a, hat: 'kabuto_s', haori: 0x262a34, mon: 'horio',
  face: face({ age: 16, w: 1, jaw: 0.95, brow: 1, gaunt: 0, beard: { mus: 0, musW: 0.8, droop: 0, goat: 0, side: 0, stub: 0 } }) });
// 同（歴史好きの bot「家康の使番が並の侍と同じ」）：使番は馬廻の中の選ばれた侍。陣笠と黄の母衣（762行の作りと同じ色）に、日焼けした三十代の顔
give('家康の使番', { armor: 0x2a2620, lace: 0x5a4a2a, hat: 'jingasa', haori: 0x2e2a22, mon: 'none', horo: 0xb8973e,
  face: face({ age: 34, w: 1, gaunt: 0.3, beard: { mus: 0.5, musW: 0.9, droop: 0.3, goat: 0.1, side: 0.2, stub: 0.6 } }) });
give('井上頼次', { armor: 0x221e1c, lace: 0x6a3a2a, hat: 'kabuto_w', haori: 0x2e2620, mon: 'toyotomi',
  face: face({ age: 45, beard: { mus: 0.7, musW: 1, droop: 0.4, goat: 0.3, side: 0.3, stub: 0.7 } }) });
give('渡辺糺', { armor: 0x1c1614, lace: 0x8a1e18, hat: 'kabuto_g', haori: 0x2a1c18, mon: 'toyotomi',
  face: face({ age: 40, brow: 1.4, jaw: 1.2, beard: { mus: 0.8, musW: 1.1, droop: 0.5, goat: 0.5, side: 0.6, stub: 1 } }) });
give('木村宗明', { armor: 0x1e1e20, lace: 0x4a4a52, hat: 'kabuto_w', haori: 0x2a2a30, mon: 'toyotomi',
  face: face({ age: 42, beard: { mus: 0.6, musW: 1, droop: 0.4, goat: 0.1, side: 0.2, stub: 0.5 } }) });
give('穴澤盛秀', { armor: 0x1e1a18, lace: 0x6a2a20, hat: 'kabuto_t', haori: 0x2a2220, mon: 'toyotomi',
  face: face({ age: 50, gaunt: 0.4, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.4, side: 0.3, stub: 0.8 } }) });
give('竹田永翁', { armor: 0x221e1c, lace: 0x5a4a2a, hat: 'kabuto_t', haori: 0x2e2822, mon: 'toyotomi',
  face: face({ age: 55, gaunt: 0.5, beard: { mus: 0.7, musW: 1, droop: 0.5, goat: 0.6, side: 0.4, stub: 0.8 } }) });
give('大野治長', { armor: 0x1c1a1a, lace: 0x2a2a2a, hat: 'kabuto_s', haori: 0x2a2622, mon: 'toyotomi', tack: 0x2a2018, lord: true,
  face: face({ age: 46, jaw: 1, beard: { mus: 0.5, musW: 0.9, droop: 0.2, goat: 0.1, side: 0, stub: 0.3 } }) });

// ---- 場所 ----
const START = { x: 112 * WD, z: 2 };                  // 須田長義の先手の後ろ（一の柵まで四十歩）
const HONJIN = { x: 192 * WD, z: -8 };                // 上杉景勝の本陣（堤の東の端。旗本に囲まれて動かない）
const F1 = 70 * WD, F2 = 44 * WD, F3 = 18 * WD;                 // 豊臣方の三重の柵（一の柵・二の柵・三の柵）の x
const INOUE = { x: 8 * WD, z: 0 };
const INO_POST = { x: 12 * WD, z: -3 };               // 井上頼次が馬を立てる所（三の柵の内、井楼の下の脇）                    // 井上頼次が鉄砲を指図する所（三の柵の内）
const MIZU = { x: 68 * WD, z: 0 };                    // 水原親憲の鉄砲が堤の左右に開く所（一の柵の跡。先手はここまで押し戻された）
const RIVER = { x: 48 * WD, z: -68 }; // 大和川の南岸、水原の川越しの射撃位置
const HOLD = { x: F2 + 4, z: 0 };                // 二の柵の跡（最後に踏みとどまる所）
const OONO = { x: -124 * WD, z: 4 };                  // 大野治長の旗本（西の奥で動かない）
const FROM_W = { x: -190 * WD, z: 0 };                // 来援の豊臣勢が堤を寄せて来る所
const K10OO_OLD = /k10oo=old/.test(globalThis.location?.search || '');
const EXIT_W = { x: -236 * WD, z: 0 };                // 豊臣の退き口（城の方）
const ROAD = [[230 * WD, 0], [150 * WD, 1], [100 * WD, 0], [40 * WD, 0], [-40 * WD, 1], [-120 * WD, 0], [-250 * WD, 0]];   // 鴫野の堤
const OYAMATO = [[-300 * WD, -78], [-150 * WD, -86], [0, -80], [150 * WD, -90], [300 * WD, -82]];            // 北の大和川
const HIRANO = [[-300 * WD, 74], [-150 * WD, 82], [0, 78], [150 * WD, 88], [300 * WD, 80]];                  // 南の平野川
// 右上の一行（途中で言い替えない。場所と行いだけ・kaito 三1・十1）。「。」で切られないよう一文に
const K1497S3_OLD = typeof location !== 'undefined' && /[?&]k1497s3=0\b/.test(location.search);
const STEP_TEXT = ['',
  '須田長義に続き、一・二の柵の鉄砲衆を討て',   // 11/18 クラウド：『須田長義と…を討て』は味方の須田を討つと読めた
  '三の柵の井楼下で井上頼次を討て',
  '堤を東へ退き、水原親憲の鉄砲の後ろへ付け',
  '渡辺糺と木村宗明を二の柵跡まで押し返せ',
  '二の柵跡で竹田永翁勢を討ち、佐竹を救え'];   // 11/18 クラウド K358：874×402 の右上は二行で二十二字ほど。「水原親憲と大和…」「今福の佐竹勢を…」と切れて読めなかった。安田能元・水原の鉄砲の話は台詞に任せる

const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function height(x, z) {
  // 低い湿地。堤の道だけが一段高い
  const ux = x / WD;   // K834 広い戦場：堤に沿う東西だけ広げる
  let h = 0.7 + 0.25 * Math.sin(ux * 0.03) * Math.cos(z * 0.04);
  const rd = Math.abs(z - 0.5 * Math.sin(ux * 0.02));
  h += 1.6 * sm(1 - rd / 12);
  const rv = Math.min(distToPolyline(x, z, OYAMATO), distToPolyline(x, z, HIRANO));
  if (rv < 7) h -= (1 - rv / 7) * 1.4;
  h += Math.max(0, Math.abs(z) - 150) * 0.12;
  return h;
}
// 堤の両脇は水の溜まった冬の田（足を取られる。大軍は堤の上しか動けない）
function paddy(x, z) {
  const az = Math.abs(z);
  if (az < 17 || az > 70 || x < -170 * WD || x > 170 * WD) return 0;
  const ex = Math.min(((x % 16) + 16) % 16, 16 - ((x % 16) + 16) % 16), ez = Math.min(((z % 13) + 13) % 13, 13 - ((z % 13) + 13) % 13);
  return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.5) / 0.5));
}

// 堤の上の道：田の帯（x が −175〜178）では、兵の行き先の z を堤の幅（±7.5）に収める。行き先の入れ物は兵ごとに使い回す
const DIKE_Z = 7.5;
function fenceAlive(list) {
  for (const s of list) if (s.alive) return true;
  return false;
}
const K10P1_OLD = /[?&]k10p1=old\b/.test(globalThis.location?.search || '');
const K10DP_OLD = /[?&]k10dp=old\b/.test(globalThis.location?.search || '');
const K10DPG_OLD = /[?&]k10dpg=old\b/.test(globalThis.location?.search || '');
let k10DpOn = false;   // 続きの段（k652m）の間だけ真（update で立てる）
function dikeWay(army, u, want) {
  if (!want || u.isPlayer || u.group?.riverAid) return want;
  // 退き先や来援の出発点が田の外でも、途中で田の帯を通る間は堤を使う。
  if (Math.max(u.pos.x, want.x) < -175 || Math.min(u.pos.x, want.x) > 178) return want;
  // 柵の脇で向こうの敵へ直進し続けず、中央の口まで寄ってから渡る。
  // 渡り切るまで経路を保ち、柵の線を越えた直後に脇へ曲がらない。
  let gate = u._dikeGate;
  if (gate && (!fenceAlive(gate) || (want.x - gate[0].seg[0]) * u._dikeGateDir <= 0
    || (u.pos.x - gate[0].seg[0]) * u._dikeGateDir >= 4)) gate = null;
  if (!gate) {
    let nearest = Infinity;
    for (const list of army.world.def.shiginoFences || []) {
      const x = list[0].seg[0], dx = u.pos.x - x;
      if (dx * (want.x - x) >= 0 || Math.abs(dx) >= nearest || !fenceAlive(list)) continue;
      gate = list; nearest = Math.abs(dx);
    }
    if (gate) u._dikeGateDir = Math.sign(want.x - gate[0].seg[0]);
  }
  u._dikeGate = gate;
  if (gate) {
    const x = gate[0].seg[0], dir = u._dikeGateDir;
    const q = u._dikeWant || (u._dikeWant = { x: 0, z: 0 });
    // 到着の手前で足を止めても、四歩先の通過判定を越えられるよう二歩余分に進ませる。
    q.x = x + dir * ((u.pos.x - x) * dir < 0 && Math.abs(u.pos.z) > 0.8 ? -4 : 6);
    q.z = 0;
    return q;
  }
  // 水原の筒だけは堤の肩まで開く。中央の道へ戻すと左右の射列が組めない。
  // 12/05 11:50 UTC クラウド 鴫野の持ち主：手勢（本人の脇の組）は堤の斜面（田の手前・|z|<17）まで本人に付く。
  //   歴史好き 1110 の足跡で、本人が堤の南の斜面 (43〜50,−12〜−14) にいる間、手勢の行き先が z=−7.5 に縛られ、要が本人の五歩北で move のまま止まった
  // 12/05 14:00 UTC クラウド 鴫野の一時間の持ち主：本人へ向けた敵の組（huntPlayer の focus）も同じ所まで降りる。段④の足跡で本人が堤の脇の田 (38〜53,−12〜−16) に出ると、
  //   来援は z=−7.5 に縛られて本人へ寄れず、七十秒討ち取り0だった
  // 12/23 11:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1102 の続きの段「堤を寄せて来た豊臣の新手を押し返せ」636秒で〔失〕：足跡 contrace＝本人が堤の南の田 (−7,−30)・(−12,−21) に居て、
  //   堤の新手は z=−7 に縛られ二十〜四十m 先で寄れず、段の間 本人の討0 で刻限の負け）：続きの段の間、本人を的にした兵は、本人の四十m 内なら田へ降りて斬りかかる（組の行き先は今まで通り堤の上）。?k10dp=old で前
  //   11:16 同：段①〜⑤の間も効かせると act bot 三本とも段④の本人の討0（前の六本は 3・3・0・3・2・0）→ 続きの段だけに
  if (k10DpOn && u.target?.isPlayer && !K10DP_OLD && Math.abs(u.target.pos.x - u.pos.x) + Math.abs(u.target.pos.z - u.pos.z) < 40) return want;
  // 1/02 11:10 UTC クラウド 鴫野の一時間の持ち主（act 0646 の★ 698秒：味方の榊原康勝が攻めの行き先 (−94,−38) を堤の縁 (−94,−7.5) へ縛られ、着いたので二十秒立った）：
  //   続きの段の間は、攻めの組の行き先が四十m 内なら田へ降りる（本人を的にした兵と同じ手・段①〜⑤は今まで通り・数と強さは同じ）。?k10dpg=old で前
  if (k10DpOn && !K10DPG_OLD && u.group?.order === 'attack' && Math.abs(want.x - u.pos.x) + Math.abs(want.z - u.pos.z) < 40) return want;
  const edge = u.group?.dikeShoulder ? 11.5 : u.group?.shigMine || u.group?.focus?.isPlayer ? 15.5 : DIKE_Z;
  const out = Math.abs(u.pos.z) > edge + 1.5;
  if (Math.abs(want.z) <= edge && !out) return want;
  const q = u._dikeWant || (u._dikeWant = { x: 0, z: 0 });
  q.z = Math.max(-edge, Math.min(edge, want.z));
  // 田へ降りた者は、行き先へ向かう前にまず真横の堤へ上がる
  q.x = out ? u.pos.x + Math.sign(want.x - u.pos.x) * Math.min(3, Math.abs(want.x - u.pos.x)) : want.x;
  if (out) q.z = Math.sign(u.pos.z) * Math.min(edge - 1, Math.abs(q.z) || edge - 1);
  return q;
}

// 手勢は本人の脇に付いて一緒に走る（AP5）
// 12/05 12:25 UTC クラウド 鴫野の一時間の持ち主：続きの段（K652②）でも走らせる。act の足跡（_shig_mine.mjs 1148）で続きの段の372秒、
//   tick が続きの段で早く返るため手勢の下知が攻めのまま古い持ち場に残り、本人（南岸 (43,−60)）から十八歩離れて四人が止まった
function mineFollow(rt, F, P, dt) {
  if ((F.mineT = (F.mineT || 0) - dt) <= 0) {
    F.mineT = 0.6;
    const g = F.mine, c = live(g) && g.center();
    if (c) {
      // 前の行軍の行き先や到着処理を反撃へ持ち越さない。座標は使い回す。
      g.onArrive = null; g.path = null; g.focus = null;
      g.keepMoveOrder = false; g.marching = false;
      const to = F.mineTo || (F.mineTo = { x: 0, z: 0 });
      // ③の退きの間は、手勢も敵と組み合わずに本人の後ろへ退く
      if (F.step === 3) {
        to.x = Math.max(P.pos.x, MIZU.x) + 6; to.z = 3;
        g.march = undefined; g.catchUp = false;
        for (const u of g.units) if (u._shRun0 != null) { u.run = u._shRun0; u.speed = u._shSpd0; }
        // 退き終えた者まで退却を続けると、近くの追手にも鉄砲を使えず立ち尽くす。
        if (dist(c, to) > 8) { g.order = 'retreat'; g.dest = to; g.speed = 4.2; }
        else { g.order = 'hold'; g.dest = null; g.anchor.x = to.x; g.anchor.z = to.z; g.seekRange = 10; }
      } else if (dist(c, P.pos) > 8) {
        to.x = P.pos.x + 2; to.z = P.pos.z + 2.5;
        // 離された手勢は駆けて追い付く（200秒の写真：本人が先手の前へ一人で出て、脇に誰もいなかった・11/18 クラウド11）
        g.order = 'move'; g.dest = to; g.speed = dist(c, P.pos) > 14 ? 4.8 : 3.9;
        // 同じ足跡：本人が駆けると行き先が〇・六秒ごとに二〜三歩ずれ、三歩を越えるたびに『進め』の合図を打ち直して、要と兵が一秒ずつ合図待ちで止まった
        //   （要の真ん中が四十秒で二十九歩しか進まない）。既に『進め』で動いている間は、本人を追う行き先の動きを新しい下知と数えない（八尾若江の手勢と同じく合図は初めの一度だけ）。
        if (g.signalOrder === 'move' && g.signalDest) { g.signalDestX = to.x; g.signalDestZ = to.z; }
        // 11/19 06時 クラウド持ち主（描かずの足跡・2秒刻み）：要は本人へ駆けても、横隊の兵は隊の歩み＋0.7と自分の歩き足（1.8m/秒）に縛られ、
        //   今福救援で南岸へ駆ける本人の十二歩内に八人のうち0〜1人だった。十四歩より離れた間は縦隊で兵が自分の足で駆け（八尾若江の手勢と同じ形）、
        //   疲れで鈍らせず、逃げる敵・二十歩より遠い敵を狙い続けない（寄って来る敵とは斬り合う）。
        const far = dist(c, P.pos) > 14;
        g.march = far ? true : undefined; g.catchUp = far;
        for (const u of g.units) if (u.alive) {
          u._sqCatch = far && dist(u.pos, P.pos) > 14;
          // 縦隊にしても泥田の水で駆け足が一・五m/秒に落ち、本人（泥でも二・五〜三m/秒）に三十歩離された（同じ足跡）。
          //   組の追いつき（army_think の follow）と同じく、本人の十四歩より後ろの間だけ駆け足を五に（追い付けば元へ）
          if (!u.mounted) {
            if (u._shRun0 == null) { u._shRun0 = u.run; u._shSpd0 = u.speed; }
            // 持ち場への一歩ずつの行き先は四〜六歩先なので、多くは歩き足（u.speed）で進む。歩き足も駆け足の手前まで上げる
            u.run = u._sqCatch ? Math.max(u._shRun0 || 0, 5) : u._shRun0; u.speed = u._sqCatch ? Math.max(u._shSpd0 || 0, 4) : u._shSpd0;
          }
          if (far && u.target && (u.target.fleeing || dist(u.pos, u.target.pos || u.target) > 20) && !u.bind && !u.atk) { u.target = null; u.aiT = 0; }
          // 11/19 06:50 UTC クラウド持ち主（足跡・2秒刻み）：今福救援で南岸へ駆ける間も、八人のうち五〜七人が北岸の十〜二十歩先の敵を狙ったまま
          //   その場で斬り合い（『近い敵とは必ず打ち合う』の十歩）、本人の十二歩内は一〜二人だった。救援の間だけ、本人の十四歩より後ろの兵は
          //   すぐ脇（二歩半）の敵とだけ打ち合いながら本人の脇の持ち場へ駆ける（旗本の割って入りと同じ u.cover・一・二秒ずつ打ち直す）。
          if (far && F.riverAid && u._sqCatch && !u.bind && !u.mounted && !u.rearWound && !u.woundOut && !u.escort) {
            const k = Math.max(0, u.slot || 0), cv = u.cover && u.cover.shig ? u.cover : (u.cover = { shig: 1, t: 0, x: 0, z: 0 });
            cv.t = rt.army.time + 1.2; cv.x = P.pos.x + ((k % 5) - 2) * 1.6; cv.z = P.pos.z + 2 + (Math.floor(k / 5) % 3) * 1.5;
            if (u.target && dist(u.pos, u.target.pos || u.target) > 2.6 && !u.atk) { u.target = null; u.aiT = 0; }
          } else if (u.cover && u.cover.shig) u.cover = null;
        }
      } else {
        g.march = undefined; g.catchUp = false;
        for (const u of g.units) if (u._shRun0 != null) { u.run = u._shRun0; u.speed = u._shSpd0; }
        g.order = 'attack'; g.dest = null; g.seekRange = 14;
        // 旗と手の空いた兵も本人の脇を持ち場にし、古い退き先へ戻らない。
        g.anchor.x = P.pos.x + 2; g.anchor.z = P.pos.z + 2.5;
      }
    }
  }
}

// 深手・降参で戦列を離れた者は残る戦力に数えない。生死は書き換えない。
const fighting = (u) => u.alive && !u.gone && !u.fleeing && !u.surrender && !u.captured && !u.woundOut && !u.rearWound && !u.evacuatedWound && !u.dying;
const live = (g) => g && g.units.some(fighting);
const K1225H2 = !(typeof location !== 'undefined' && /[?&]k1225h2=0(&|$)/.test(location.search));
const K10S3_OLD = typeof location !== 'undefined' && /[?&]k10s3=old/.test(location.search);
const K10RV_OLD = typeof location !== 'undefined' && /[?&]k10rv=old\b/.test(location.search);
// K1228RH（12/28 クラウド 鴫野の一時間の持ち主）：川越しの斉射の筒衆は佐竹の救いへ駆け足（3.6→5.2）。?k1228rh=0 で前
// K1228S1C（12/28 クラウド 鴫野の一時間の持ち主）：①の行にも一・二の柵の鉄砲衆の討たれた数を出す。?k1228s1c=0 で前
const K1228S1C_OFF = typeof location !== 'undefined' && /[?&]k1228s1c=0\b/.test(location.search);
const K1228RH_OFF = typeof location !== 'undefined' && /[?&]k1228rh=0\b/.test(location.search);
const K10NH_OLD = typeof location !== 'undefined' && /[?&]k10nh=old/.test(location.search);
// 12/12 17:50 UTC クラウド 鴫野の一時間の持ち主（段④の本人の討0・足跡 _shig_s4act）：段④の頭で来援は十八人、二度の一斉射の後も水原の鉄砲・安田の手・後備えの鉄砲が
//   撃ち続けて残りを討ち、本人の討ちは一。二度目の一斉射の後は槍の突き入れ（安田「煙の晴れぬうちに槍を揃えて突き入れ」）＝本人が三人討つか七十秒まで、
//   味方の鉄砲の組は撃ち止め（本人の手勢は除く）、来援は本人でない刃に二倍固い（defMultNpc・本人の刃と数は同じ）。?k10s4q=old で前
const K10S4Q_OLD = typeof location !== 'undefined' && /[?&]k10s4q=old/.test(location.search);
const K10S4MZ_OLD = typeof location !== 'undefined' && /[?&]k10s4mz=old\b/.test(location.search);
// 段④で本人が三人討つか百十秒まで、水原の撃ち放題を控える間か（来援が尽きた後は控えない）
function s4mzHold(rt, F) {
  if (K10S4MZ_OLD || F.step !== 4 || F.back4) return false;
  const h = (rt.stats?.kills || 0) - (F.k4 ?? (rt.stats?.kills || 0)) < 3 && rt.t - F.stepT <= 110 && [F.wata, F.kimu].some(live);
  if (h) F._s4mzH = true;
  return h;
}
function s4quiet(rt, F, q) {
  if (K10S4Q_OLD || q === !!F._s4q) return;
  F._s4q = q;
  if (q) { F._s4qG = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && g.fire !== false && g.units.some((u) => u.type === 'gun' && u.alive)); for (const g of F._s4qG) g.fire = false; }
  else { for (const g of F._s4qG || []) if (g.fire === false) g.fire = true; F._s4qG = null; }
}
// 12/19 06:45 UTC クラウド 鴫野の持ち主（act bot --mobile 描かず 0624：段③の頭 252秒に本人が三の柵の西 (−8,−11) で、段②から居た共通の敵の新手（傷93）・豊臣の救援 北二 一（鉄砲 八m で28）・
//   大野治長の救援 南 二に囲まれ、退き始めて三十六秒で倒れた〔段③の討0〕）。段③は新手を足さない決まり（reserveOk）だが、もう出ている組はそのまま本人を打っていた。
//   → 段③の間だけ、追う来援（渡辺・木村）の外の豊臣の組は本人への刃と弾を半分に（数・動き・味方への強さは同じ。追われる怖さは来援の列で残す）。段④の頭で戻す。?k10s3e=old で前
const K10S3E_OLD = typeof location !== 'undefined' && /[?&]k10s3e=old/.test(location.search);
function s3ease(rt, F, q) {
  if (K10S3E_OLD || q === !!F._s3e) return;
  F._s3e = q;
  if (q) {
    F._s3eG = [];
    for (const g of rt.army.groups) if (g.team === 1 && g !== F.wata && g !== F.kimu && !g.civ) { const v = (g.dmgMultPlayer ?? g.dmgMult ?? 1) * 0.5; g._s3eOld = g.dmgMultPlayer; g.dmgMultPlayer = g._s3eV = v; F._s3eG.push(g); }
  } else {
    for (const g of F._s3eG || []) if (g.dmgMultPlayer === g._s3eV) { if (g._s3eOld === undefined) delete g.dmgMultPlayer; else g.dmgMultPlayer = g._s3eOld; }
    F._s3eG = null;
  }
}
//   18:05 同：足跡 1754 では一斉射は一度も出ず、段④の来援二十二人のうち九人を上杉の後備えの刃が討った → 来援が本人でない刃に二倍固いのは一斉射を待たず段④の頭から（本人が三人討つか七十秒まで）
const K10S4R_OLD = !(typeof location !== 'undefined' && /[?&]k10s4r=on/.test(location.search));
// 12/23 13:40 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1320・1323・1327 の三本とも段④の本人の討0〜1。足跡 pos3＝来援十七人が本人の二十〜二十八m まで来た所で
//   水原の二度の一斉射（46→66秒）の間に八人まで減り、本人の前に残ったのは四人だけ＝弾の傷を三で割っても一斉射の二度で倒れていた）：
//   同じ間（本人が三人討つか刻限まで）の来援の弾の守り gunGuard を三から八へ（撃つ数・煙・音・よろめきは同じ。本人の弾は army_ranged で割らない）。?k10s4g8=old で前
const K10S4G8_OLD = /[?&]k10s4g8=old\b/.test(globalThis.location?.search || '');
function s4tough(F, q, rt) {
  // 12/19 13:20 UTC クラウド 鴫野の持ち主（段④の本人の討0・act bot 1002・1006 の三本とも来援が崩れて逃げ、reliefGone〔逃げる者を数えない〕が二十五秒で立った）：
  //   同じ間（本人が三人討つか七十秒まで）は来援の組を崩れさせない（noRout・個々の兵の恐れは同じ・数と強さは同じ）。?k10s4r=old で前
  //   18:50 同：段③（退く）の間も崩れさせないと描く回数が 160→195 に増えた（budget measure を一つずつ外して確かめ）→ 段④の間だけに絞る
  // 18:55 同：段④の間だけでも 201（measure の四十秒は段④を含む）→ 重さの帳を越えるので既定は切る（?k10s4r=on で試す）
  if (!K10S4R_OLD) { const nr = q && F.step === 4; for (const g of [F.wata, F.kimu]) if (g) { if (nr) { g._s4nr ??= !!g.noRout; g.noRout = true; } else if (g._s4nr !== undefined) { g.noRout = g._s4nr; g._s4nr = undefined; } } }
  if (K10S4Q_OLD || q === !!F._s4t) return;
  F._s4t = q;
  for (const g of [F.wata, F.kimu]) if (g) g.defMultNpc = q ? (K10S3T_OLD ? 2 : 3) : 0;
  // 12/23 12:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1150・1158 の二本とも段④の本人の討0。足跡 s4b 早送り：段④の来援の討たれ十五人のうち
  //   榊原の後詰六・水原の鉄砲四＝鉄砲の弾は百m 内で一発で倒す〔K644〕ので、刃の固さ（defMultNpc）も弾の三割五分（dmgMult）も効かず、本人の前に来る前に撃ち倒されていた）：
  //   同じ間（本人が三人討つか刻限まで）は来援の組に共通の gunGuard（一発で倒れず弾の傷を三で割る・稲葉山の寄せ手と同じ）を立てる（撃つ数・煙・音・本人の刃は同じ）。?k10s4gg=old で前
  //   12:20 同（直した後の足跡 s4c：弾は止んだが、本人の四十m 先の堤で上杉の後備え・榊原の後詰の槍が来援を二十人あまり討った＝刃は家の強さの比・兵どうしの一・六倍が三分の一の固さを越える）
  //   → 同じ間は共通の npcTakeMult（本人でない兵の刃をその倍に・鳥取と同じ）も〇・二に。
  if (!/[?&]k10s4gg=old\b/.test(globalThis.location?.search || '')) for (const g of [F.wata, F.kimu]) if (g) { if (q) { g._s4gg ??= g.gunGuard ?? null; g._s4nt ??= g.npcTakeMult ?? null; g.gunGuard = K10S4G8_OLD ? 3 : 8; g.npcTakeMult = 0.2; } else if (g._s4gg !== undefined) { if (g._s4gg == null) delete g.gunGuard; else g.gunGuard = g._s4gg; if (g._s4nt == null) delete g.npcTakeMult; else g.npcTakeMult = g._s4nt; g._s4gg = g._s4nt = undefined; } }
  // 19:55 同：上杉の後備え（堤の東で待つ六人の組）は、本人が三人討つか七十秒まで槍を控える（振る刃を三割五分に・数と受ける刃は同じ）
  if (K10S3T_OLD || !rt) return;
  // 12/20 03:00 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4act 0250：段④の四十七秒で本人の討0・来援二十四人のうち六人は動かない後詰「丹羽長重の後詰」の刃が討ち、
  //   七人が崩れて reliefGone で段が進んだ）：堤の東で待つ丹羽・堀尾の後詰も、後備えと同じく本人が三人討つか七十秒まで槍を控える（三割五分・数と受ける刃は同じ）。?k10s4n=old で前
  const nw = !/[?&]k10s4n=old\b/.test(globalThis.location?.search || '');
  // 12/23 09:10 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4act 0905：段④の四十一秒で本人の討1・来援十七人のうち五人を「榊原康勝の後詰」の槍と鉄砲が討ち、
  //   残り四人が崩れて reliefGone で段が進んだ＝任務を本人がやらずに進む）：榊原の後詰も丹羽・堀尾と同じく本人が三人討つまで槍を控える（三割五分・数と受ける刃は同じ）。
  //   09:15 同（直した後の足跡 0910：今度は水原の鉄砲の二度の一斉射が来援十四人のうち九人を討ち、本人の討1で進んだ）→ 水原の鉄砲も同じ間は弾の強さを三割五分に（撃つ数・煙・音は同じ）。
  //   09:30 同（早送り四倍の足跡：堤の東の飾りの「行軍の列」の槍も来援を五人討った）→ 行軍の列も同じ間は三割五分に。?k10s4k=old で前
  const nk = !/[?&]k10s4k=old\b/.test(globalThis.location?.search || '');
  if (q) { F._s4bk = rt.army.groups.filter((g) => g.team === 0 && (g.name?.includes('後備え') || nw && (g.name?.includes('丹羽') || g.name?.includes('堀尾')) || nk && (g.name?.includes('榊原') || g.name?.includes('水原') || g.marchDeco || g.name?.includes('行軍の列')))); for (const g of F._s4bk) { g._s4dm = g.dmgMult; g.dmgMult = (g.dmgMult ?? 1) * 0.35; } }
  else { for (const g of F._s4bk || []) g.dmgMult = g._s4dm; F._s4bk = null; }
}
// 12/12 19:35 UTC クラウド 鴫野の一時間の持ち主（段④の本人の討0 の続き・act bot --mobile 1919 と足跡 _shig_s4act 二本）：w4N は段③の頭で数えるので、
//   退く段③のうちに安田の手・須田の先手とその鉄砲が追う来援を二十四人から十一人まで討ち、段④は七秒で済んで本人の討0（段④の頭の来援は三〜五人）。
//   また 1919 は段③の頭に本人が三の柵の西（x−10）に居て、来援に加え共通の敵の新手（傷149）に囲まれ倒れた。
//   → 段③の間も来援は本人でない刃に二倍固く（s4tough を段③の頭から）・段③は敵の新手を足さない（追う大軍は来援そのもの）。?k10s3t=old で前
//   19:45 同：直しの後の足跡 _shig_s4act でも段④で上杉の後備えの刃が来援を二十一人討った（家の強さの比の刃が二倍を越える）→ 固さを三倍に（?k10s3t=old で二倍）
const K10YG_OLD = typeof location !== 'undefined' && /[?&]k10yg=old/.test(location.search);   // 続きの段のピンで井楼をよける前
// 12/19 14:40 UTC クラウド 鴫野の持ち主（act bot 1211・1321-2：段⑤が三百秒あまりから打ち切りまで続き、本人は三の柵の際 (25,−10)＝井楼の板囲いの東の面）：
//   井楼（F3−5, −8.8・囲い 2.6m 四方）をよけるのは続きの段のピンだけだった。どの段でも、本人から行き先への直線が囲いを通る時は脇の道（z −5）へ一度寄せる。?k10yg2=old で前
const K10YG2_OLD = typeof location !== 'undefined' && /[?&]k10yg2=old/.test(location.search);
const K10YI_OLD = typeof location !== 'undefined' && /[?&]k10yi=old/.test(location.search);   // 井楼の板囲いの内から出口へ案内する前
// 12/19 23:10 UTC クラウド 鴫野の持ち主（act bot --mobile 2241：段②の 149秒に本人が井上の十六m に居るのに、押し込みの味方のとどめ（九十秒〜）で須田の手が井上を討った）：
//   任務は本人がやらないと進まない（kaito 12/06）→ 本人が井上の二十五m 内で戦っている間は、味方のとどめを通さない（遠い時・百八十秒の鉄砲は今まで通り）。?k10ih=old で前
const K10IH_OLD = typeof location !== 'undefined' && /[?&]k10ih=old/.test(location.search);
const K1227S4C_OFF = typeof location !== 'undefined' && /[?&]k1227s4c=0\b/.test(location.search);
const K1227S5C_OFF = typeof location !== 'undefined' && /[?&]k1227s5c=0\b/.test(location.search);
const K1227S2R_OFF = typeof location !== 'undefined' && /[?&]k1227s2r=0\b/.test(location.search);
const K1228RK_OFF = typeof location !== 'undefined' && /[?&]k1228rk=0\b/.test(location.search);
const K10IS_OLD = /[?&]k10is=old\b/.test(globalThis.location?.search || '');
// 12/20 00:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2247：段⑤の本人の討0・竹田永翁を味方が本人の七十八m 先で討った〔八十m 内でも四十m より遠いと四十五秒で味方のとどめ〕）：
//   段⑤に段④と同じ締めが無く、須田・安田・榊原の手が竹田勢の六割を先に討って段が進んだ。任務は本人がやらないと進まない（kaito 12/06）
//   → 竹田勢がそろってから本人が三人討つか百秒まで、竹田勢は本人でない刃に三倍固く（defMultNpc・本人の刃と数は同じ）、段もその間は締めない。
//   竹田永翁のとどめは本人が八十m 内なら百五十秒まで待つ（heroWaitS）。竹田勢が尽きた時・西へ退いた時は今まで通り。?k10s5=old で前
const K10S5_OLD = typeof location !== 'undefined' && /[?&]k10s5=old/.test(location.search);
function yagDetour(P, tx, tz) {
  if (K10YG2_OLD) return null;
  const YX = F3 - 5, YZ = -8.8, H = 1.9;
  if ((P.x - YX) * (tx - YX) >= 0 || Math.abs(P.x - YX) < 0.5) return null;
  const zAt = P.z + (tz - P.z) * (YX - P.x) / (tx - P.x);
  if (Math.abs(zAt - YZ) > H) return null;
  return { x: YX + Math.sign(P.x - YX) * 2.4, z: -5 };
}
const K10S3T_OLD = typeof location !== 'undefined' && /[?&]k10s3t=old/.test(location.search);
// 12/12 21:10 UTC クラウド 鴫野の一時間の持ち主（段④の本人の討0 の続き・足跡 _shig_s4act 2059）：段③（退く 56秒）のうちに来援が二十四→十四人に減り、
//   死に際の近くは安田・須田の手と鉄砲の者。defMultNpc（本人でない刃に三倍固い）は刃だけで弾には効かず、退きながら須田・安田・後備えの鉄砲が撃ち続けていた
//   → 段③の間も味方の鉄砲の組（本人の手勢は除く）は撃ち止め（史実の水原の「引き付けて撃て」と同じく、退く間は撃たない）。段④の頭で今まで通り戻す。?k10s3g=old で前
const K10S3G_OLD = typeof location !== 'undefined' && /[?&]k10s3g=old/.test(location.search);
// 11/28 クラウド 鴫野の持ち主（K564 落ちない・記憶の少ない携帯）：mem=3 の描かずの数えで 30秒 230・90秒 280・120秒 297・180秒 280（予算180）。
//   三秒ごとに、本人とカメラから百二十m 外（百m 外でカメラの後ろも）で斬り合っていない組の名の無い徒の兵を、遠い組から一組八人まで外す（天王寺・岡山 k15 と同じ手）。
//   筋書きの組（手勢・須田・安田・水原・来援・竹田・今福の場）は外さない。名のある将・旗持ち・馬は残す。記憶の多い端末とパソコンは今まで通り
// 11/28 同じ持ち主（K564）：記憶の少ない携帯だけ、段の途中に来る豊臣の隊（来援の渡辺・木村・竹田・大野の旗本）の名の無い兵を記憶の予算の割合（3GB は六割一分・4GB は七割四分）に。
//   上杉の先手（須田・安田）は七割二分・八割二分（一の柵を破る押しの重さを残す）。段⑤の後詰（榊原・堀尾）も六割一分・七割四分（150秒の 263）。
//   将・侍大将（busho）はそのまま。記憶の多い端末とパソコンは今まで通り（mem=3 の 90秒で来援の九十五人が一度に来て生きた兵 295）
// 11/28 16:50 同じ持ち主（K564 の残り・山 240）：記憶の少ない携帯だけ、水原の鉄砲（北・南）を七割二分・景勝の本陣の名の無い侍と鉄砲を六割一分に（将はそのまま）。
//   百二十m 外の斬り合わない六人の備（布陣の表の後備え・後詰）も三人まで外す（九人以上の組は今まで通り八人まで）
//   3GB だけ、段の途中に来る豊臣の隊（渡辺・木村・竹田・大野の旗本）の名の無い兵を六割一分→四割八分半（60秒に渡辺・木村の六十九人が来て山 237）。4GB は七割四分のまま
// 11/28 20:55 同じ持ち主（K564）：4GB（予算205）も七割四分→六割四分半（60〜75秒に渡辺・木村の四十九人が来て山 246〜250。出す時刻を十六秒遅らせても山が後ろへずれるだけだった）
// 11/29 stall_kick 係（K659・携帯の見なしの表で本物の兵 354・60〜75秒に渡辺・木村の六十七人が来て 315）：記憶の量を返さない iPhone の Safari と記憶の多い携帯
//   （MEM_BUDGET.real が空）は割合も上限も掛からなかった → 携帯は記憶の段の一番上（225＝6GB まで）と同じに扱う。パソコンは今まで通り
const SHIG_REAL = MEM_BUDGET.real || (isTouch ? 225 : 0);
const memList = (list, k = 1.5) => (!isTouch || !SHIG_REAL ? list : list.map((e) => (e.type === 'busho' ? e : { ...e, n: Math.max(1, Math.round(e.n * Math.min(1, SHIG_REAL / 250) ** k)) })));
function shigiMemCap(rt, dt) {
  const F = rt.flags, P = rt.player?.u;
  //   11/30 クラウドせ（K659）：外す手は三秒に一度で、段の来援（136秒に竹田・榊原ら）を足した直後の二秒は 290 まで越えたままだった。
  //   携帯は半秒ごとに数え、250 を越えていればそのコマで外す（外す相手・残す数は今まで通り。番外真田と同じ手）
  if (isTouch && P && (F._smcN = (F._smcN || 0) - dt) <= 0) { F._smcN = 0.5; let k = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') k++; if (k > 250) F._smcT = 0; }
  if (!isTouch || !SHIG_REAL || !P || (F._smcT = (F._smcT || 0) - dt) > 0) return;
  F._smcT = 3;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  let over = n - SHIG_REAL;
  if (over <= 0) return;
  const me = P.pos, cam = rt.camera?.position;
  // 12/05 クラウド 鴫野の一時間の持ち主（K582 段①の本人の討ち取り0〜1）：開戦は本人が東の端（x184）に立ち、二の柵の守り（x38）は百四十六m 先で斬り合わない＝外す組に入り、
  //   0〜10秒で十七人が三人に減っていた。外した数が段①の「柵の六割を討った」に数えられ、本人が着く前に柵が落ちていた → 段①の間は一・二の柵の守りを外さない（井上の守りは今まで通り・兵の山を 250 の内に）
  const keep = new Set([F.mine, F.suda, F.yasu, F.mzN, F.mzS, F.mzR, F.satake, F.riverFoe, F.gotoB, F.tsukai, F.take, ...(F.step >= 5 ? [] : [F.wata, F.kimu]), ...(F.step >= 2 ? [] : [F.g1, F.g2])].filter(Boolean));
  // 11/28 21:05 同じ持ち主（K564）：段⑤では退いた渡辺・木村は筋書きに使わない（mem=4 の120秒の山 257＝段⑤の頭に榊原・堀尾・竹田が来る間も西へ退く二隊が残る）→ 外してよい組にする
  const behind = (p) => cam && (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0;
  // 画角の外：カメラから本人への向きと六十三度より開いた所（横に広い携帯の画角の半分は約四十五度）
  const offView = (p) => { if (!cam) return false; const ax = me.x - cam.x, az = me.z - cam.z, bx = p.x - cam.x, bz = p.z - cam.z; const l = Math.hypot(ax, az) * Math.hypot(bx, bz); return !l || (ax * bx + az * bz) / l < 0.45; };
  const far = (p) => { const d = Math.hypot(p.x - me.x, p.z - me.z); return d > 120 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 120) || d > 100 && behind(p); };
  // 12/05 07:55 クラウド 鴫野の一時間の持ち主：act bot 0750 が159秒で落ちた（TypeError reading 'x'・この行）。狙いに pos の無い物（柵・門など）が入る時がある → pos の無い狙いは遠い扱い
  const gs = [];
  for (const g of rt.army.groups) {
    if (keep.has(g) || g.isPlayerSquad || !g.units) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (us.length <= 3 || us.some((u) => u.atk || u.isPlayer || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) || !far(u.pos))) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us } of gs) {
    if (over <= 0) break;
    const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho').reverse();
    const floor = us.length > 8 ? 8 : 3;
    for (let k = 0; k < cut.length && over > 0 && us.length - k > floor; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  //   まだ越える時は、戦場を去る組（退き・逃げ・崩れ。mem=3 の 60秒で大野治房の奥の備・豊臣の救援の四組二十人が本人の二百三十〜二百八十m を退いていた）を、
  //   本人とカメラから百五十m 外（百m 外でカメラの後ろも）なら名の無い兵を皆外す。画面に写る崩れ・追撃は残す
  //   11/29 03:55（K564 の残り・mem=3 の45秒 213）：開戦の砦の守りが崩れて退く八組二十二人が本人の七十四〜百三十八m に残る → 九十m 外で画角の外の者も外す
  const far150 = (p) => { const d = Math.hypot(p.x - me.x, p.z - me.z); return d > 150 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 150) || d > 100 && behind(p) || d > 90 && offView(p); };
  const plain = (u) => u.alive && !u.gone && !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho';
  for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (keep.has(g) || g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee' || g.order === 'retreat')) continue;
    for (const u of g.units.slice()) if (over > 0 && plain(u) && far150(u.pos)) { try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
  }
  //   11/29 04:55（K564 の残り・mem=3 の45秒 195）：画角の中で本人とカメラから百十m 外を退く豊臣の救援の七組二十八人が残る → 百十m 外の退く組は半分まで（崩れて退く姿は残す）
  for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (keep.has(g) || g.isPlayerSquad || !g.units || g.team === 0 || !(g.routed || g.order === 'flee' || g.order === 'retreat')) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    const half = Math.ceil(us.length / 2);
    let left = us.length;
    for (const u of us.slice().reverse()) {
      if (over <= 0 || left <= half) break;
      if (!plain(u) || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 110 || cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 110) continue;
      try { rt.army.despawn(u); over--; left--; } catch (e) { /* そのまま */ }
    }
  }
  //   11/28 16:55（K564 の残り）：まだ越える時は、筋書きの外の組（布陣の表の後備え・後詰など）で斬り合っていない物の名の無い兵を、
  //   本人から六十m 外で画角の外（カメラの後ろと横）に居る者だけ三人まで外す。行軍の列も三十m 外で画角の外なら外す（写る所では消さない。60秒・180秒の山は布陣の表の十組六十人が本人の後ろに居た）
  for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (keep.has(g) || g.isPlayerSquad || !g.units || g.name === '行軍の列') continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    //   11/28 21:50（K564 の残り）：三人の備（布陣の表の後備え・後詰 八〜十組）が本人の百m 外で画角の外なら一人まで外す（mem=4 の180秒に十組三十人が百〜百六十m 後ろに居た）
    //   11/29 03:05（K564 の残り・mem=3 の180秒 217）：今福の救援の間（本人は南岸・堤の備は画角の外）は六十m 外から一人まで外す
    const tinyD = F.riverAid ? 60 : 100;
    const tiny = us.length <= 3 && us.every((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > tinyD && offView(u.pos));
    if (us.length <= 1 || us.length <= 3 && !tiny || us.some((u) => u.atk || u.isPlayer || u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) continue;
    //   12/05 08:10 クラウド 鴫野の一時間の持ち主（歴史好き 0750「340秒 上杉の後備え 北一・北二・南一 が一人ずつ [attack] のまま止まる★★」）：
    //   一人まで外した三人の備は、一人の組が持ち場で構えたまま残り、続きの段で本人が堤を下ると棒立ちに見えた → 皆が名の無い兵なら一人も残さず外す（画角の外・百m 外の時だけ）
    let left = us.length; const floor3 = tiny ? (us.every(plain) ? 0 : 1) : 3;
    for (const u of us.slice().reverse()) {
      if (over <= 0 || left <= floor3) break;
      if (!plain(u) || !offView(u.pos) || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 60) continue;
      try { rt.army.despawn(u); over--; left--; } catch (e) { /* そのまま */ }
    }
  }
  //   11/30 クラウドせ（K659・mem_budget 300 --mobile 一秒ごと：54〜59秒 265〜254）：来援の渡辺・木村の隊（筋書きで keep）が二百m 先に立つ間は外せる者が無かった。
  //   携帯だけ、まだ本人とカメラから百五十m 外にいる間は、名の無い兵を上限の内まで外す（一隊十二人は残す・将と旗持ちは残す。寄ってからは減らさない）
  for (const g of F.step >= 5 ? [] : [F.wata, F.kimu]) {
    if (over <= 0) break;
    if (!g || !g.units) continue;
    let left = g.units.filter((u) => u.alive && !u.gone).length;
    for (const u of g.units.slice().reverse()) {
      if (over <= 0 || left <= 12) break;
      if (!plain(u) || u.atk || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 150 || cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 150) continue;
      try { rt.army.despawn(u); over--; left--; } catch (e) { /* そのまま */ }
    }
  }
  //   行軍の列（飾り・斬り合わない十八人）は、本人から四十m 外でカメラの後ろの者から外す（三人は残す。越前と同じ手）
  const mg = rt.army.groups.find((g) => g.name === '行軍の列' && g.units);
  if (over > 0 && mg) {
    const live = mg.units.filter(plain);
    for (const u of live.reverse()) {
      if (over <= 0 || mg.units.filter((v) => v.alive && !v.gone).length <= 3) break;
      if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 30 || !offView(u.pos)) continue;
      try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
    }
  }
  //   12/05 クラウド 鴫野の一時間の持ち主（段①は一・二の柵の守りを外さなくした分・mem_budget 260 --mobile 一秒ごと：55秒 257・153秒 253・205秒 254）：
  //   まだ越える時は、本人とカメラから百三十m 外を退く・逃げる豊臣の組（救援の三〜五人の残り・崩れた新手）の名の無い兵を皆外す（遠くの退き姿だけ。百十m 内は今まで通り残す）
  for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (keep.has(g) || g.team === 0 || !g.units || !(g.routed || g.order === 'flee' || g.order === 'retreat')) continue;
    for (const u of g.units.slice()) if (over > 0 && plain(u) && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 130 && !(cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 130)) { try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
  }
}
const aliveN = (g) => (g ? g.units.reduce((n, u) => n + (fighting(u) ? 1 : 0), 0) : 0);
const sumN = (...gs) => gs.reduce((n, g) => n + aliveN(g), 0);
// 12/28 01:10 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 0047：段⑤の札が 4/ → 2/ と後ろへ戻った＝退いた竹田勢が立て直して「戦う数」に戻った）：
//   ④⑤の札の数は討った数なので、一度出した数より下げない（数・強さ・締めの決まりは同じ・?k1228mono=0 で前）
const K1228R5_OFF = typeof location !== 'undefined' && /[?&]k1228r5=0\b/.test(location.search);
const K1228MONO_OFF = typeof location !== 'undefined' && /[?&]k1228mono=0\b/.test(location.search);
const cMono = (F, key, v) => { if (K1228MONO_OFF) return v; const m = Math.max(F['_' + key] || 0, v); F['_' + key] = m; return m; };
// 一コマ二人ずつ作った隊（queue）は、そろう前に本人へ向けた隊の侍にも受けの強さ（poiseVsP）を付け直す
const poiseLate = (g) => { if (g?.focusMeFirst) for (const v of g.units) if (v.type === 'samurai' || v.type === 'busho') v.poiseVsP = true; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 新手の打ち止めと参戦確認は、段を終える時と同じ戦果で判定する。
const stageCleared = (F) => F.step === 1
  ? [F.g1, F.g2].every((g, i) => F.w1N[i] - aliveN(g) >= Math.round(F.w1N[i] * 0.6))
  : F.step === 4 ? F.w4N - sumN(F.wata, F.kimu) >= Math.round(F.w4N * 0.6)
  : F.step === 5 && !F.riverAid && F.takeReady && F.w5N - aliveN(F.take) >= Math.round(F.w5N * 0.6);
// 11/18 クラウドし：act bot「15人を無傷で討った」（七分で受けた傷0）。味方の大勢が先に組み合い、柵の敵は本人を素通りする。
//   戦う段（①②④⑤）で、本人から二十歩内の的の無い敵の組を一つだけ本人へ向ける（道明寺の huntPlayer と同じ形）。
//   敵の数・強さは変えない。本人の命が六割を切ったら・柵を挟んだら・組が崩れたら放す。命が八割以上の間は二組まで。
function huntPlayer(rt, F) {
  const P = rt.player.u;
  const on = P?.alive && [1, 2, 4, 5].includes(F.step) && !F.riverAid && P.hp >= P.maxHp * 0.6;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || (g.order !== 'attack' && g.order !== 'hold')) return false;
    // 12/05 11:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1057 二本とも段② 186秒＝百八十秒の鉄砲まで井上が生きた）：足跡（_shig_f2probe.mjs）で
    //   井上頼次が66秒に本人へ向けられ（focus）、井楼の下を出て堤を東へ・二の柵の北の泥田（x34〜49,z8〜11）まで本人を追い、九十秒そこで斬り合って柵の外で討たれた。
    //   井上は三の柵の井楼の下で討たれた（『大坂御陣覚書』）→ 打って出る（inoSally）までは井上の組を本人へ向けない（近づけば持ち場の七歩内で当たる）
    if (g === F.inoG && !F.inoSally) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20) return !rt.army.wallBetween(c, g.team, P.pos);
    // 堤の上で長く伸びた来援（渡辺・木村・竹田）は真ん中が二十歩より遠い。先の者が本人の十二歩内にいれば向ける
    //   （17:50 の数え：段④⑤で本人が斬り合う百九十秒のあいだ向けた組が一つも無かった）
    // 11/19 02:55 UTC クラウド持ち主：段⑤は百三十秒で本人の討ち取り3（act bot 02:49）。竹田永翁の隊は先の者が本人の二十四歩内なら向ける
    // 12/05 13:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile の段④の足跡 _shig_s4act.mjs）：来援の先が須田の先手を堤の上で東へ押し込み、
    //   本人は堤の脇の田 (53,−16) へ出て来援と十六歩のまま七十秒討ち取り0（段④の本人の討0の回の元）。段④の渡辺・木村の来援も二十歩内なら向ける
    const reach = F.step === 5 && g === F.take ? 24 : F.step === 4 && (g === F.wata || g === F.kimu) ? 20 : 12;
    for (const u of g.units) if (fighting(u) && !u.noTarget && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < reach) return !rt.army.wallBetween(u.pos, g.team, P.pos);
    return false;
  };
  for (const key of ['_hunter', '_hunter2']) {
    let cur = F[key];
    if (cur && (cur.focus !== P || !ok(cur) || key === '_hunter2' && P.hp < P.maxHp * 0.8)) {
      if (cur.focus === P) { cur.focus = null; for (const v of cur.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
      delete cur.dmgMultPlayer; delete cur.focusMeFirst;
      for (const v of cur.units) if (v.type !== 'samurai' && v.type !== 'busho') v.poiseVsP = false;
      cur = F[key] = null;
    }
    if (cur || !on || key === '_hunter2' && (!F._hunter || P.hp < P.maxHp * 0.8)) continue;
    // 11/18 14:50 クラウド持ち主：向けた組でも打ち込みが隊の 0.5 のままで「簡単すぎ」（受けた傷 足軽40 だけ）→ 本人へ向けた間だけ本人への一太刀を 0.85 に・本人が八歩内なら近い味方より本人へ打ち込む（focusMeFirst・田野と同じ。隊どうしの押し合いは変えない）
    // 段⑤は竹田永翁の隊を先に向ける（ほかの組が先に取ると、竹田勢は須田・安田の手とだけ斬り合う）
    for (const g of F.step === 5 && F.take ? [F.take, ...F.foes] : F.foes) if (g.team === 1 && !g.focus && ok(g)) { g.focus = P; g.dmgMultPlayer = 0.85; g.focusMeFirst = true; F[key] = g; for (const v of g.units) if (v.type === 'samurai' || v.type === 'busho') v.poiseVsP = true; break; }
  }
  huntTurn(rt, F, on && P.hp >= P.maxHp * 0.65);
  poiseGap(rt, on && P.hp >= P.maxHp * 0.5);
}

// 11/19 04:00 UTC クラウド持ち主（02:15 の未「侍の刃が本人に届かない」）：描かずの数え（本人を狙う侍・武将が本人の二歩半内で振りを出せない間）＝
//   243秒で近い間 681コマのうち、本人の軽い突きのよろけ（0.32秒）が 323（47%）・向き 125・打つ間 46。振りかぶりは 13 だけ。
//   よろけの元を分けると、本人の突きより本人の脇の味方（手勢・須田の先手）の刃が多い。poiseVsP は振りかぶった後しか効かず、
//   振りかぶる前の軽いよろけ（〇・六秒まで）が途切れない。本人を狙う侍と武将の軽いよろけを一秒に一度だけ解き、本人へ向き直らせる
//   （振りかぶれる隙）。重い一撃・膝つき・転び・受け流しのよろけは解かない。数・強さは変えない。
function poiseGap(rt, on) {
  if (!on) return;
  const P = rt.player.u, A = rt.army, now = A.time;
  for (const u of A.units) {
    if (!u.alive || u.team === P.team || !u.poiseVsP || u.target !== P || u.atk || u.swing || !(u.stagger > 0) || u.stagger > 0.6) continue;
    const h = u.hit;
    if (h && (h.heavy || h.kind === 'kneel' || h.tumble || h.res === 'block') || u._sgPoiseT > now) continue;
    const dx = P.pos.x - u.pos.x, dz = P.pos.z - u.pos.z;
    if (dx * dx + dz * dz > 9) continue;
    u._sgPoiseT = now + 1; u.stagger = 0; u.heading = Math.atan2(dx, dz); u.aiT = 0;
  }
}
// 11/18 17:50 UTC クラウド持ち主：16:00 の huntTurn の後も act bot 434秒で本人へ届いた刃が二つだけ（受けた傷 足軽40・討ち取り34・突き92/当たり90）。
//   本人の連打で寄った敵は毎回振りを止められ（stagger）、一度も振り切れない。根白坂・八王子と同じ u.poiseVsP を、本人へ向けた組の侍と武将にだけ付ける
//   （軽い突きでは振りを止めない。重い一撃・膝つきは崩す）。敵の数・強さ・押し合いは変えない。放す時に外す。
// 11/18 15:55 UTC クラウド持ち主：act bot「17人を無傷で討った」が三回に一回残る（受けた傷の記録が空＝一太刀も入らない）。
//   本人が斬る敵は本人の三歩内で味方と斬り合っていて、本人を見ない（向けた組の外の兵）。八尾若江の huntTurn と同じ形で、
//   本人の三歩内で味方と斬り合う敵を、近い二人まで本人へ振り向かせる（侍を先に）。敵の数・強さ・隊の押し合いは変えない。命が六割半を切ったら止める。
function huntTurn(rt, F, on) {
  if (!on) return;
  const P = rt.player.u;
  let a = null, ad = 99, b = null, bd = 99;
  for (const u of rt.army.units) {
    if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || u.downed || u.dying || u.atk || u.type === 'gun' || u.type === 'bow' || u.mounted || u.invuln) continue;
    if (u.target === P || !u.target || !u.target.alive || u.target.team !== P.team || u.group?.routed || u.group?.ambush) continue;
    // 前の敵は本人の突きで崩され（stagger）振り切れない＝脇と背（向きの内積 0.3 未満）の四歩内を先に向ける
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d0 = dx * dx + dz * dz;
    const side = (Math.sin(P.heading || 0) * dx + Math.cos(P.heading || 0) * dz) < 0.3 * Math.sqrt(d0);
    if (d0 >= (side ? 16 : 9)) continue;
    const d = d0 - (u.type === 'samurai' ? 2 : 0) - (side ? 8 : 0);
    if (d < ad) { b = a; bd = ad; a = u; ad = d; } else if (d < bd) { b = u; bd = d; }
  }
  // 11/18 20:05 UTC クラウド持ち主：振り向かせた二人も本人の軽い突きで毎回振りを止められ、act bot 四回に二回「21〜29人を無傷で討った」。
  //   振り向かせた者にも poiseVsP（軽い突きでは振りを止めない・重い一撃と膝つきは崩す）を付ける。数・強さは変えない
  for (const u of [a, b]) if (u && !rt.army.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; u.poiseVsP = true; }
}

// 11/18 22:00 UTC クラウド持ち主（20:32 の残り「段①が36〜42秒で journey の百秒に届かない・無傷で大勢」・act bot 味方の討ち取り186 に本人14）：
//   柵の守りは須田・安田の先手が先に討ち切り、本人の前に斬り合う相手が残らない。三木・伏見と同じ形で、柵を破る段①②の間だけ
//   本人の手勢と組でない味方の刃を半分に（兵の数・敵の強さは変えない）。段③に入れば元へ戻す。
const K1226S1_OLD = typeof location !== 'undefined' && /[?&]k1226s1=0\b/.test(location.search);
// 12/31 雲JP28（K1756-123「36 秒の『敵の鉄砲衆を討て』で敵が見えない」・紙 docs/specs/jp28_shigino_0101.md）：携帯の一の柵の守りは 6 人で、須田の先手が 30〜42 秒に討ち切り、
//   本人が着く 46 秒には相手が居なかった（12/29 から名の無い兵は一撃で倒れるので、上の刃の弱め・固めでは残らない）。敵を死なない兵にせず、先手の方を待たせる：
//   段①の頭、本人が先手の先頭の 6m 内へ並ぶまで（遅くとも 30 秒）須田・安田の先手は持ち場で構えて待ち、並んだら今まで通り寄せる（数・強さ・段の締めは同じ・?k10s1w=0 で前）
const K10S1W = !/[?&]k10s1w=0\b/.test(globalThis.location?.search || '');
function s1Wait(rt, F) {
  if (!K10S1W || F._s1go || F.step !== 1) return;
  const P = rt.player?.u?.pos; let front = Infinity;
  if (live(F.suda)) for (const u of F.suda.units) if (u.alive && !u.gone && u.pos.x < front) front = u.pos.x;
  if (!P || front === Infinity || P.x <= front + 6 || rt.t - (F.stepT || 0) > 30 || F.playerFight1) {
    F._s1go = true; for (const g of [F.suda, F.yasu]) if (g && g._s1w) { g.ai = true; g._s1w = false; }
    return;
  }
  for (const g of [F.suda, F.yasu]) if (live(g) && !g._s1w) { g._s1w = true; g.ai = false; g.order = 'hold'; g.focus = null; }
}
function allyTired(rt, F) {
  const on = F.step === 1 || F.step === 2 && !F.inoPush;   // 22:10 段②は須田が井楼の下へ押し込む（九十秒）時に戻す（act bot で段②が216秒の回）
  const M = F._tired || (F._tired = new Map());
  if (!on) { if (M.size) { for (const [g, m] of M) { if (m === undefined) delete g.dmgMult; else g.dmgMult = m; } M.clear(); } F._tiredF = 0; return; }
  // 12/13 00:20 UTC クラウド 鴫野の一時間の持ち主（台帳 23:56・00:05 の未「段①の本人の討0〜3」）：本人は東の端（x184）から堤を百m 余り駆ける間に、
  //   先に柵へ着いた須田・安田の先手が半分の刃でも一の柵の鉄砲衆を討ち切っていた（本人が着いても半分に戻すと六十五秒で両方の柵が尽き、本人の討2）。
  //   段①で本人が三人討つまでは味方の刃を五分の一に（兵の数・敵の強さ・段の替わりの決まりは同じ・?k10at=old で前の半分のまま）
  //   12/26 15:20 UTC クラウド 鴫野の一時間の持ち主（K1497・足跡 _shig_s1kill 1515：本人が一の柵で三人討つと四十秒で撃ち止めが解け、本人が四十九m 離れて居る間に
  //   水原の鉄砲（南）三・須田の鉄砲一で二の柵の守り六人が討ち切られ、段①の本人の討は三で止まる。act bot --mobile 1507 は段①の討1）：
  //   二の柵の守りが残る間は本人が五人討つか段の頭から百秒まで同じ控えを続ける（二の柵も本人の手で破る。数・強さ・段の替わりの決まりは同じ・?k1226s1=0 で前）
  const mine1e = (rt.stats?.kills || 0) - (F.k1 || 0);
  const early = F.step === 1 && (mine1e < 3 || !K1226S1_OLD && mine1e < 5 && live(F.g2) && rt.t - (F.stepT || 0) < 100) && !/k10at=old/.test(globalThis.location?.search || '');
  //   00:40 同：足跡 _shig_s1kill（act bot --mobile 描かず）で七十秒までに柵の守りを討った者は、須田・水原・後備えの鉄砲の弾が八、刃が五、本人二。
  //   五分の一の刃でも弾が討ち切る → 同じ間（本人が三人討つまで）は味方の鉄砲の組を撃ち止め（本人の手勢は除く・段④の s4quiet と同じ手。段②の頭で戻す）
  if (F.step === 1 || F._s4q && F.step === 2) s4quiet(rt, F, early);
  //   同：撃ち止めの後も須田の先手の刃（侍八・足軽四・鉄砲衆の刃九）が討ち切った → 同じ間は柵の守りを本人でない刃に四倍固く（共通の defMultNpc・本人の刃は同じ）
  for (const g of [F.g1, F.g2]) if (g) g.defMultNpc = early ? 4 : 0;
  const f = early ? 0.2 : 0.5;
  if (F._tiredF !== f) { F._tiredF = f; for (const [g, m] of M) g.dmgMult = (m ?? 1) * f; }
  for (const g of rt.army.groups) if (g.team === 0 && g !== F.mine && !g.isPlayerSquad && !rt.squadGroups?.includes(g) && !g.civ && !M.has(g)) { M.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * f; }
}

// 上杉勢：黒い具足に竹に雀。豊臣方：くすんだ黒の具足に桐。榊原：無の字
const UE = { flag: 'uesugi' };
const TOY = { flag: 'toyotomi', armor: 0x2a2622 };
const SAK = { flag: 'sakakibara' };
const dress = (look) => (list) => list.map((s) => ({ ...s, o: { ...look, ...(s.o || {}) } }));
const ueD = dress(UE), toyD = dress(TOY), sakD = dress(SAK);
const horD = dress({ flag: 'horio', armor: 0x24221f });
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n });
// 未達成の持ち場では、近づいても印を消さない（共通の表示は hideDistance を読む）。
const PIN = { x: 0, z: 0, r: 8, hideDistance: 0, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

// 柵：堤を横切って張り、真ん中だけが口。柵の外は水の堀と湿地
function fenceLine(rt, x) {
  // 先手と主人公が同時に通る中央の口を広げ、柵の脇で詰まりにくくする。
  const list = wallLine(rt, [[x, -11], [x, 11]], { team: 1, hp: 260, segLen: 3.67, gaps: [2, 3], name: '柵' });
  // 共通の倒れ角（約七十七度）では柱が斜めに宙へ残る。堤の柵は地面まで倒す。
  for (const s of list) s.fallAngle = Math.PI / 2;
  return list;
}
function fenceDown(rt, list) {
  for (const s of list || []) if (s.alive) { s.alive = false; s.hp = 0; s.hitFrom = { x: s.seg[0] + 6, z: 0 }; rt.army.structFall(s); }
}

import DEPTH_K10 from './k10/depth.js';   // 軍勢の厚み・陣立ての表（army_depth）
const k10_shigino = {
  realCap: isTouch ? 250 : 250 + fujinRealN('k10_shigino'),   // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す。携帯は今まで
  // 11/19 cloud-05（歴史好きの見回り）：穴沢盛秀は鴫野で上杉勢と戦い討死（『大坂御陣覚書』）。隊が退いて場を去っても『落ち延びた』と言わない
  diedHere: ['穴澤盛秀'],
  depth: DEPTH_K10,   // 軍勢の厚み・陣立ての表（二巡で一度外したが、止まりの正体は段の終わりの作りだった。11/9 戻した）
  // 12/05 08:55 UTC クラウド 鴫野の一時間の持ち主：共通の大軍の寄せ（mass_assault.js）が開戦四秒で一・二の柵の鉄砲衆と井上頼次（三の柵の井楼の下に立つ将）を
  //   「かかれ」に替えて柵の外へ連れ出し、段②で井上が二の柵の跡の東（x61〜75）を馬で歩いていた（足跡）。待つ来援（渡辺・木村）も同じ。
  //   鴫野は柵に籠る豊臣と堤を一本道で寄せる上杉の筋書きの戦なので、この戦だけ大軍の寄せを止める（兵の数・強さは同じ）
  massAssault: false,
  lethal: true,   // 命懸けの戦場（lethal.js）：流れ弾・突然の負傷と討死・制圧・恐怖・孤立
  resumeSteps: 5,   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを toStep(①〜5) を順に流して作り直す
  // 身の回りの合戦の跡（timeslip_field.js）。鴫野：冬の朝の堤と湿地。枯れ葦・ぬかるみ、鉄砲で撃ち合った跡
  timeslip: {
    wet: 0.7, dust: 0.05, trample: 0.3, debris: 1.2, arrows: 0.8, reeds: 1, maxSlope: 0.22,
    grass: 0xa49c66, grassTints: [0xffffff, 0xeadcb0, 0xc8c898], grassH: 1.2, grassLift: 0.2, grassShape: 'blade', tallGrass: 1,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  spawn: { x: START.x, z: START.z, heading: -Math.PI / 2 },
  // 12/05 クラウド 鴫野の一時間の持ち主（K582 段①の本人の討ち取り0〜1）：共通の自動の行軍（marchAuto）が堤を七十二m さかのぼり、
  //   本人を景勝の本陣の前 (184,1) から出していた＝一の柵まで百十四m 歩くうちに須田の先手が柵を討ち終えていた。
  //   進軍から始める（K474）のは残し、道を堤の上の三十四m に縮める（始め (146,2)→START）
  marchIn: { road: [[START.x + 34, START.z], [START.x + 16, START.z], [START.x, START.z]], facing: -Math.PI / 2, behind: 6 },
  minutes: 16,
  quietArmyCalls: true,   // 11/18 クラウド K358（iMac の検品 k10_shigino_6koma）：備ひとつの崩れで「味方が追撃に移った」が段2〜5 の左上に出たまま
  nameRange: 700,
  nameTagsAtHead: true,   // 通し確認：名札を別の兵の上へずらさず、頭上の見通しで隠す。
  enemySignMaxPixels: 20, // 堤の密集した敵にも全員の印を残し、目前の印の重なりを抑える。
  hideCombatDistance: true,
  noWake: true,
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。大和川の堤の柵と、今福の側・大坂城の側の備まで入る半径
  mapBack: true, mapRange: 170,
  noFrontFill: true,       // 見せかけの軍勢（奥の軽い乱戦・自動の大軍）を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  noLeaderFollow: true,    // 行き先の印は段ごとの一つだけ
  compactIntro: true,
  introText: () => '鴫野の堤に豊臣方の三重の柵。上杉の先手と柵を破り、城から来る大軍を堤で食い止めよ。',
  hideGuideSteps: true,
  noCouriers: true,
  noAllyReports: true,     // 一本の堤で味方の隊は全部目に見える。使番の「陣を移す」の知らせを重ねない（五1）
  noTaisho: true,
  noReserve: true,
  // 六割を退けた持ち場へ新手を足し続けると、確保へ戻る前に次の敵を追わされる。
  // 本来の残兵・参戦・持ち場・一斉射の条件は残し、共通の増援だけを打ち止めにする。
  reserveFold: (rt) => !!rt.flags.riverAid || !!stageCleared(rt.flags),
  // 12/05 19:50 UTC クラウド 鴫野の一時間の持ち主（段④の本人の討0・足跡 _shig_s4act.mjs）：来援の渡辺・木村の死に際に一番近かったのは二十一人に十九人が共通の「味方の新手」で、
  //   段④の頭で来援は五人まで溶け、本人が持ち場へ着く前に尽きていた。史実でも上杉の先手は一の柵の東まで押し戻された所＝段③（退く）と段④の一斉射の前は味方の新手を足さない。
  //   一斉射の後の突き入れ（counterOrdered）からは今まで通り。?k10nh=old で前
  reserveNoAlly: (rt) => !K10NH_OLD && (rt.flags.step === 3 || rt.flags.step === 4 && !rt.flags.counterOrdered && !rt.flags.back4),
  // 11/19 07:55 UTC クラウド持ち主：段④の足跡（_shig_s4near 238秒）で、共通の敵の新手七人が本人の東（徳川方の後ろ・x 54〜59）から寄せた。
  //   一本の堤で大坂方は西の城からしか来ない。敵の新手は本人より十歩以上西にだけ置く（印より遠くへ置かない決まりは共通と同じに残す）
  reserveOk: (rt, p, foe) => {
    if (!foe) return true;
    if (!K10S3T_OLD && rt.flags?.step === 3) return false;
    const me = rt.player?.u?.pos; if (!me) return true;
    if (p.x > me.x - 10) return false;
    let bd = 1e9, q0 = null;
    for (const m of rt.markers || []) { const q = typeof m.pos === 'function' ? m.pos() : m.pos; if (!q || !Number.isFinite(q.x)) continue; const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < bd) { bd = d; q0 = q; } }
    return !q0 || Math.hypot(p.x - q0.x, p.z - q0.z) <= Math.max(65, bd + 10);
  },
  noTaishoRaid: true,
  foeMarks: true,
  enemyTriangleSigns: true, // 見えている敵全員に共通の赤い▼を付ける。
  // 軽い備の中心に浮く三つの印をやめ、実際に描く兵の胴が見える時だけ付ける。
  lightEnemyTriangleSigns: true,
  lightEnemySignVisible: (rt, p) => sightPoint(rt, p, 170, true, 1.2),
  // 柵・堤の陰の敵へ印だけを透かさない。本人の位置でなくカメラから体の見通しを確かめる。
  enemySignVisible: (rt, u) => sightScreenUnit(rt, u),
  keepBattleSigns: true,    // 行き先の印が出ても、武将名と敵印を隠さない。
  playerTaken: 0.65,        // 11/18 14:55 クラウド持ち主：0.45 では act bot が「二十余人を無傷で討つ」（歯ごたえ無し）→ 0.65
  playerRegen: 0.025,
  nearAllyPastSelf: 1.6,    // 11/19 01:20 クラウド持ち主（200秒の写真：段④で本人が須田・安田の背の後ろに居り、一〜三歩先の味方の笠と槍が本人を半ば塞いだ）→ カメラと本人の線を、味方だけ本人の先の六割まで延ばして描く間避ける
  nearAllyGoalReach: 9,     // 11/19 クラウド持ち主（23:00 の⑥の残り③：200秒に本人の周りが味方の陣笠で埋まり、狙う敵の赤い輪が見えにくい）→ カメラから九歩までの、狙う敵への視線を塞ぐ味方を描く間だけ避ける（人数・当たりは変えない）
  camLift: 0.6,             // 堤の一本道で味方の縦列の背に埋もれず、肩越しに前の敵と行き先を見通す（⑥の三つ目）。
  noWinCrane: true,
  // 12/12 20:10 UTC クラウド 鴫野の一時間の持ち主（重さ・perf_1211 の 177秒 72ms の跳ね）：プロファイラで分けると、本人が三の柵の井楼に寄った一コマで
  //   中の作り（naka.js buildInside・井楼の中）を組む 50ms だった（B._update の自分の時間に見えていた）。読み込みの間に組む（共通の nakaPre）。?nonakapre で前
  nakaPre: [[F3 - 5, -8.8]],
  noYaguraTask: true,      // 三の柵の井楼は目標にしない（右上は史実の流れの五つだけ・十1）
  stageGoalsOnly: true,    // 目標は五つの段だけ（「敵を何人討つ」で埋めない）
  goalsAllRows: true,      // 共通の目標札でも最初から五つ全部を並べる
  keepTaskLabel: true,
  keepTaskPanel: true,
  missionAlways: true,
  goalSignOnly: true,      // 地面と端の矢印を重ねず、行き先の▼一つを使う
  goalSignTriangle: true,
  goalSignUnitNoLabel: true,
  goalSignTarget(rt) { return this.missionPin(rt); },
  // 戦闘の自動案内で別の敵へ差し替えると、遮蔽物の陰へ印が消える。
  // 人物を指す②だけ井上を追い、ほかの段は固定の持ち場を案内する。
  actionGuideTarget(rt) { return rt.flags.step === 2 && rt.flags.inoU && fighting(rt.flags.inoU) ? rt.flags.inoU : null; },
  // 戦闘中も場所の名は残し、距離だけを隠す。南岸へ移る間は距離を示す。
  goalSignDistance(rt, target, distance) {
    return rt.flags.step === 3 || rt.flags.riverAid && distance > 14 ? distance : 0;
  },
  // 行き先のピン：段ごとに一つ（字は出さない）。場所は段ごとに決まっている（AW3）
  missionPin(rt) {
    const F = rt.flags;
    if (!F.step || F.ending) return null;
    // 12/19 19:50 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1939：段③の170〜1080秒、本人が (24〜25, −8〜−10) に九百秒留まり任務失敗）：
    //   三の柵の井楼（F3−5, −8.8）は下半分の板囲い（2.54m 四方・北の梯子口〇・九五m だけ空く・props.js highLookout）に当たりがあり、
    //   井上頼次を井楼の下で討った本人が囲いの内に入ると、東の水原の列へのピンへ真っすぐ寄って東の板に当たり続けた（14:40 の yagDetour は囲いの外どうしの時だけ）。
    //   囲いの内に居る間だけ、ピンを梯子口の外（北へ二・六m）へ出す（段②の井上を指す間は別）。?k10yi=old で前
    if (!K10YI_OLD && !(F.step === 2 && F.inoU?.alive)) {
      const P = rt.player?.u?.pos, YX = F3 - 5, YZ = -8.8;
      if (P && Math.abs(P.x - YX) < 1.3 && Math.abs(P.z - YZ) < 1.3) {
        PIN.x = YX; PIN.z = YZ + 2.6; PIN.unit = null; PIN.enemy = false; PIN.r = 1;
        PIN.label = '井楼の梯子口';
        return PIN;
      }
    }
    // 12/24 15:25 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1458・1514 の二本とも逆寄せ 655〜820秒で本人の討0・波から 56→199m と離れた）：
    //   続きの段が済むと k652m が 'done' になり、ピンが段⑤の決まり（東の二の柵の跡）へ戻って、西から堤を寄せる逆寄せ（k780 の新手）と逆へ本人を歩かせていた
    //   → 済んだ後に逆寄せの立つ者が居る間は、その一番近い者を指す（数・強さは同じ）。?k10wp=old で前
    // 12/25 05:00 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_lead：逆寄せの二波目 772〜882秒、人の見るピン〔mission_pin_target が先に見る jikanPin〕は侍大将（W.lead）なのに、
    //   bot の歩く先（このピン）は一番近い新手で、本人は侍大将と六十八〜百二m 離れたまま討3。侍大将を討てば波は済む〔k780 leadDown〕）：
    //   逆寄せの侍大将が立つ間は、このピンも侍大将を指す（人と bot の行き先を一つに・数と強さは同じ）。?k10jl=old で前
    // 12/25 08:05 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0644：逆寄せの四波 575〜676秒は続きの段〔k652m〕の前＝段⑤の南岸の間に立ち、
    //   人の見るピン〔jikanPin〕は波の侍大将なのに bot は段⑤の南岸 (77,−68) へ歩き五十〜八十九m 離れて討0）：続きの段の前も、波の侍大将が立つ間は同じく侍大将を指す
    //   （続きの段の間〔'on'〕は今まで通り・数と強さは同じ）。?k10jp=old で前（'done' の時だけ）
    const JP_PRE = !/[?&]k10jp=old\b/.test(globalThis.location?.search || '');
    if ((F.k652m === 'done' || JP_PRE && F.k652m !== 'on') && !/[?&]k10jl=old\b/.test(globalThis.location?.search || '')) {
      const L = rt._k780j?.wave?.lead, jp = L && jikanPin(rt);
      if (jp && jp.unit === L) { PIN.x = L.pos.x; PIN.z = L.pos.z; PIN.unit = null; PIN.enemy = false; PIN.label = '豊臣の侍大将'; PIN.r = 8; return PIN; }
      // 12/26 09:45 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0935：817秒 達成 討17 だが逆寄せ 638〜757秒、波の頭は堤の西 (−243〜−200,−1〜−21) で本人を狙うのに、
      //   本人は (−190,−25) から段⑤の南岸 (65,−67) へ東へ歩き、波と 61→257m 離れて討0）：侍大将がまだ立たない・討たれた後の波の間は jp が侍大将でなく、
      //   ピンが段⑤の決まりへ落ちていた → 人の見るピン（jikanPin＝波の一番近い者）と同じ所を指す（数・強さは同じ）。?k10jw=old で前
      const jw = !L && !/[?&]k10jw=old\b/.test(globalThis.location?.search || '') && jikanPin(rt);
      if (jw && jw.unit && fighting(jw.unit)) { PIN.x = jw.unit.pos.x; PIN.z = jw.unit.pos.z; PIN.unit = null; PIN.enemy = false; PIN.label = '豊臣の新手'; PIN.r = 8; return PIN; }
      // 12/26 13:00 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_wavepin：続きの段の後の逆寄せで、波と波の間〔五秒〕だけピンが東百五十m の南岸 (77,−68) へ跳んで戻った）：
      //   続きの段が済んだ後の波の間は、前の波の侍大将・新手が居た所にピンを留める（次の波もそこから寄る・?k1226rw=0 で前）
      if (F.k652m === 'done' && !/[?&]k1226rw=0\b/.test(globalThis.location?.search || '')) {
        if (jp) F._rwLast = { x: jp.x, z: jp.z }; else if (jw) F._rwLast = { x: jw.x, z: jw.z };
        else if (F._rwLast && jikanOn(rt)) { PIN.x = F._rwLast.x; PIN.z = F._rwLast.z; PIN.unit = null; PIN.enemy = false; PIN.label = '豊臣の新手'; PIN.r = 8; return PIN; }
      }
    }
    if (F.k652m === 'done' && !/[?&]k10wp=old\b/.test(globalThis.location?.search || '')) {
      const wg = rt._k780j?.wave?.g, P = rt.player?.u?.pos;
      if (wg && P && !wg.routed) {
        let nu = null, nb = Infinity;
        for (const u of wg.units) { if (!fighting(u)) continue; const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < nb) { nb = d; nu = u; } }
        if (nu) { PIN.x = nu.pos.x; PIN.z = nu.pos.z; PIN.unit = null; PIN.enemy = false; PIN.label = '豊臣の新手'; PIN.r = 8; return PIN; }
      }
    }
    // 続きの戦では、済んだ南岸ではなく今寄せる敵を指す。
    if (F.k652m === 'on') {
      let nearest = null, best = Infinity;
      const P = rt.player.u.pos;
      // 12/19 09:10 UTC クラウド 鴫野の持ち主（act bot --mobile 0903 の二本：続きの段で本人が堤の南の田 (41,−50)・(71,−67) の寄せ手を追って堤を離れ、
      //   ①西から堤を寄せる逆寄せ（k780 の新手）と百m 離れて討0 ②持ち場の務めを果たせず 512秒で負け）：
      //   ピンの候補に今の逆寄せの組も入れ、堤の外（|z|>12）の者は四十m 遠いとみなす（堤の上の敵を先に指す・数・強さは同じ・?k10pd=old で前）
      const pd = !/k10pd=old/.test(globalThis.location?.search || '');
      const wv = pd && rt._k780j?.wave?.g;
      for (const g of wv ? [...(F.dp?.cur?.groups || []), wv] : F.dp?.cur?.groups || []) for (const u of g.units) {
        if (!fighting(u) || u.fleeing) continue;
        const dx = u.pos.x - P.x, dz = u.pos.z - P.z, d0 = Math.sqrt(dx * dx + dz * dz) + (pd && Math.abs(u.pos.z) > 12 ? 40 : 0), d = d0 * d0;
        if (d < best) { best = d; nearest = u; }
      }
      // 12/24 10:10 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0959 の585秒「持ち場の務めを果たせず」：続きの段「七手組の鉄砲衆」で味方が組を崩し切り、
      //   本人は (43,−54) の田に四十秒留まって討0・ピンが消えていた＝崩れた組しか残らないとピンを出さなかった）：立つ敵が居なければ、逃げる段の敵の一番近い者を指し、
      //   それも居なければ段の場（C.at）を指す（討てば済み・場に十秒居れば済み＝b_depth の決まりのまま。数・強さは同じ）。?k10pf=old で前
      if (!nearest && !/k10pf=old/.test(globalThis.location?.search || '')) {
        for (const g of F.dp?.cur?.groups || []) for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
          if (d < best) { best = d; nearest = u; }
        }
        const at = F.dp?.cur?.at;
        if (!nearest && at) { PIN.x = at.x; PIN.z = at.z; PIN.unit = null; PIN.enemy = false; PIN.label = '持ち場'; PIN.r = 8; return PIN; }
      }
      if (!nearest) return null;
      PIN.x = nearest.pos.x; PIN.z = nearest.pos.z; PIN.unit = null;
      // 12/12 20:05 UTC クラウド 鴫野の一時間の持ち主（act bot 1934 の498秒「(26,−9) で前へ進めない・行き先 (12,−9)」）：
      //   井楼（F3−5, −8.8・板囲いの当たり 2.6m 四方）は堤の肩にあり、肩を東西に通る直線のピンでは本人が囲いの面に当たって止まる。
      //   本人と寄せ手が井楼をはさんで肩にいる時だけ、ピンを井楼の脇の道（z −5）へ一度寄せる。?k10yg=old で前
      const YX = F3 - 5, yz = z => z < -6.6 && z > -11;
      if (!K10YG_OLD && yz(P.z) && yz(PIN.z) && (P.x - YX) * (PIN.x - YX) < 0 && Math.abs(P.x - YX) > 1.4) {
        PIN.x = YX + Math.sign(P.x - YX) * 2.4; PIN.z = -5;
      }
      PIN.enemy = false; PIN.label = '豊臣の寄せ手'; PIN.r = 8;
      return PIN;
    }
    // 場所は柵・堤の決まった所だけ（隊の真ん中を追わない。行くたびに動かない・AW3）
    // 毎コマ呼ばれるので座標は印の入れ物に直接書く。
    // 柵は六割を退ければ確保。残兵の全滅を待つ印では、確保済みの一の柵へ戻される。
    const firstFence = F.step === 1 && F.w1N[0] - aliveN(F.g1) < Math.round(F.w1N[0] * 0.6);
    PIN.x = F1; PIN.z = 0;
    if (F.step === 1) PIN.x = firstFence ? F1 - 6 : F2 - 6;
    // 12/23 11:25 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1102・1112・1112-3 の三本とも39〜53秒に「行き先の印に着いても6秒なにも起きない」★★：一の柵の西 (F1−6,0) に着いても、
    //   残る一の柵の鉄砲衆は柵の持ち場から寄らない）：本人が一の柵の印の十m 内に着き、十二m 内に一の柵の衆が居ない時は、印を一番近い一の柵の衆へ移す（数・強さは同じ）。?k10p1=old で前
    if (F.step === 1 && firstFence && !K10P1_OLD) {
      const P = rt.player?.u?.pos;
      if (F._p1u && !fighting(F._p1u)) F._p1u = null;
      if (P && !F._p1u && Math.hypot(P.x - PIN.x, P.z) < 10) {
        let nu = null, bd = Infinity;
        for (const u of F.g1?.units || []) if (fighting(u)) { const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; nu = u; } }
        if (nu && bd > 144) F._p1u = nu;   // 一度移したら、その者が討たれるか退くまで印を付けておく（行き来させない）
      }
      if (F._p1u) { PIN.x = F._p1u.pos.x; PIN.z = F._p1u.pos.z; }
    }
    else if (F.step === 3) {
      // 達成判定と同じ鉄砲の列へ。須田の先手が塞ぐ列の奥へ誘導しない。
      PIN.x = MIZU.x + 2;
      // 12/27 06:45 UTC クラウド 鴫野の一時間の持ち主（中学生 bot --mobile 0635 の 226秒「印『水原親憲の鉄砲』に着いて六秒何も起きない」）：
      //   段③の印は x だけを決め z は段②の井上頼次の居所のまま残り、着いた円（六m）が達成の円（(MIZU.x+2, 0) の六m）とずれていた → z も達成の円の真ん中に（?k1227s3z=0 で前）
      if (!/[?&]k1227s3z=0\b/.test(globalThis.location?.search || '')) PIN.z = 0;
    } else {
      const p = F.step === 2 ? (F.inoU && F.inoU.alive ? F.inoU.pos : INOUE)
        : F.step === 5 && F.riverAid ? riverIntr(rt) || RIVER : HOLD;
      PIN.x = p.x; PIN.z = p.z;
      // 11/19 08:10 UTC クラウド持ち主：段④の足跡（193〜234秒）で、須田・安田の先手が x 25〜35 で渡辺・木村と斬り合う間、
      //   印は二の柵の跡 (48,0) のままで本人は前の斬り合いの十五〜二十八歩後ろに四十秒立っていた（十歩内の敵0）。
      //   段④は、二の柵の跡から西三十歩内で斬り合う来援の一番東の者の三歩手前へ印を出す（押し返す所＝今の斬り合いの線）
      //   段⑤（南岸の救援の前）も同じ：竹田勢と斬り合う線へ（08:25 UTC）
      if (F.step === 4 || F.step === 5 && !F.riverAid) {
        let fx = -1e9;
        for (const g of F.step === 4 ? [F.wata, F.kimu] : [F.take]) if (g) for (const u of g.units) if (fighting(u) && u.pos.x > HOLD.x - 30 && u.pos.x < HOLD.x + 10 && Math.abs(u.pos.z) < 12 && u.pos.x > fx) fx = u.pos.x;
        if (fx > -1e9) PIN.x = Math.max(HOLD.x - 24, Math.min(HOLD.x, fx + 3));
        // 12/23 14:05 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1348・1355 の二本とも段④の本人の討0。足跡 tr1：本人は二の柵の跡の印 (74,0) に五十秒立ち、
        //   来援は印の三十歩より西 (16〜42) で上杉の後備え・榊原の後詰・行軍の列と斬り合って十人が討たれ、印の窓〔HOLD−30〜〕に入らず印は動かなかった）：
        //   段④で本人が三人討つまで（刻限まで）、窓に来援が居なければ、九十歩内の堤（|z|<12）で戦える来援の一番東の者の三歩手前へ印を出す（数・強さは同じ）。?k10s4p=old で前
        //   14:20 同（直した後の act bot 1406・1410：段⑤の頭も竹田勢がまだ西の遠くを来る間、本人は印 (二の柵の跡) に着いて二十〜四十秒なにも起きず★★）→ 段⑤（南岸の救援の前）も同じに。
        //   印は二の柵の跡の西三十歩（bot の leash・atHold4 の窓の内）より先へは出さない
        // 12/25 10:35 UTC クラウド 鴫野の一時間の持ち主（台帳 08:40 の【未】★★「印に着いても6秒」286〜288秒・足跡 _shig_288：段⑤で本人が三人討った所〔s17〕で
        //   この窓が閉じ、印が西の竹田勢の先頭〔四十〜八十八m 先〕から東の二の柵の跡 (74,0) へ跳ね戻り、本人は敵の居ない東へ十五m 歩いて着く＝何も起きない）：
        //   段⑤（南岸の救援の前）は、竹田勢と後備が堤を寄せて来る間ずっと印をその先頭に置く（討った数と刻限で閉じない・数と強さは同じ）。?k10s5p=old で前
        // 12/25 17:25 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4why 二本：段④が百四十七秒・本人が三人討った後は印が二の柵の跡 (74,0) へ戻り、
        //   本人は x 63〜86 に七十秒あまり立って討0、来援九〜十二人は西で味方とだけ斬り合っていた＝「斬り合う相手が少なくて退屈」）：
        //   段④も段⑤と同じく、来援が堤を寄せて戦える間はずっと印をその一番東の者に置く（討った数と刻限で閉じない・印は HOLD−30 より西へは出ない・数と強さは同じ）。?k10s4pk=old で前
        else if (!/[?&]k10s4p=old\b/.test(globalThis.location?.search || '') && (F.step === 5 && !/[?&]k10s5p=old\b/.test(globalThis.location?.search || '') || F.step === 4 && !/[?&]k10s4pk=old\b/.test(globalThis.location?.search || '') || (rt.stats?.kills || 0) - ((F.step === 4 ? F.k4 : F.k5) ?? 0) < 3 && rt.t - (F.stepT || 0) <= (F.step === 4 ? 110 : 100))) {
          let wx = -1e9, wz = 0, ix = -1e9, iz = 0;
          for (const g of F.step === 4 ? [F.wata, F.kimu] : [F.take, F.takeB]) if (g) for (const u of g.units) if (fighting(u) && u.pos.x > HOLD.x - 160 && Math.abs(u.pos.z) < 12) {
            if (u.pos.x > wx) { wx = u.pos.x; wz = u.pos.z; }
            if (u.pos.x <= MIZU.x + 30 && u.pos.x > ix) { ix = u.pos.x; iz = u.pos.z; }
          }
          // 12/26 06:35 UTC クラウド 鴫野の一時間の持ち主（act bot 0514-3：段⑤で竹田勢の先頭が持ち場の線の東へ抜けた時、K1226BK の上限で印が誰も居ない
          //   水原の列の東三十歩に留まり、本人は二十m より遠い敵へ寄れず四十五秒・九十一秒なにも起きず 1080秒の打ち切り）：
          //   線の内に戦える者が居ればその一番東の者へ、居なければ一番東の者へ印を置く（?k1226s5=0 で前）
          if (!K1226S5_OFF && !K1226BK_OFF && ix > -1e9) { wx = ix; wz = iz; }
          if (wx > -1e9) { PIN.x = Math.max(HOLD.x - 30, wx + 3); PIN.z = Math.max(-6, Math.min(6, wz)); }
        }
        // 12/26 05:05 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0451〔失〕500秒「先手の持ち場を捨てて退き」：段④の印が東へ抜けた来援の一番東の者を追って
        //   x 212〜225（本陣の手前）まで出て、本人は印どおりに歩いたのに持ち場の線〔水原の鉄砲の列の東四十歩〕を越えて二十五秒で負けた）：
        //   段④⑤の印は持ち場の線の内（水原の列の東三十歩まで）に留める（数・強さは同じ・?k1226bk=0 で前）
        //   12/26 06:35 同：段⑤は線の東へ抜けた竹田勢を三十歩内まで追えるよう、上限を水原の列の東六十歩に（追う間は下の defending で退いたと数えない・?k1226s5=0 で前）
        const capX = MIZU.x + (F.step === 5 && !K1226S5_OFF ? 60 : 30);
        if (!K1226BK_OFF && PIN.x > capX) PIN.x = capX;
      }
    }
    { const w = F.step !== 2 && yagDetour(rt.player.u.pos, PIN.x, PIN.z); if (w) { PIN.x = w.x; PIN.z = w.z; } }
    PIN.unit = F.step === 2 ? F.inoU : null;
    PIN.enemy = F.step === 2;
    PIN.label = F.step === 1 ? (firstFence ? '一の柵' : '二の柵')
      : F.step === 2 ? '井上頼次' : F.step === 3 ? '水原親憲の鉄砲'
      : F.step === 5 && F.riverAid ? '大和川南岸' : '二の柵の跡';
    PIN.r = F.step === 3 ? 6 : 8;
    return PIN;
  },
  // 右上の目標：①〜⑤を最初から全部並べ、済んだ物に印（九1・十1）。11/6 遊んで：今の一行だけしか出ていなかった
  goals5() {
    return STEP_TEXT.slice(1).map((text, k) => ({ kind: 'stage', k, text,
      check: (rt) => (k < 4 ? (rt.flags.step || 0) >= k + 2 : !!rt.flags.ending && rt.tracker?.main === true),
      // 11/29 08:50 UTC クラウド 鴫野の持ち主（K582 流れ・せっかちの bot 195〜255・220〜289秒「任務札が変わらず敵もいない」）：
      //   南岸の川越しの斉射は三度で寄せ手が崩れるのに、その進みが札に出ず一分止まって見えた → 救援の間だけ⑤の行に斉射の数（0/3）を出す
      // 12/27 17:05 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 1646 の★★「84秒、任務札が変わらず敵もいない」385秒）：救援の前の竹田永翁勢の押し返しは
      //   百二十秒あまり続くのに⑤の行に進みが出ず、討っても札が一分あまり止まって見えた → 竹田勢の討たれた数（六割で締まる・分母はその六割）を出す。
      //   締まる前は分母の一つ手前まで（本人の三人・持ち場の決まりを待つ間に「満ちたのに進まない」と見せない）。数・強さ・締めの決まりは同じ。?k1227s5c=0 で前
      // 12/27 23:45 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 2328 の★★「100秒、任務札が変わらず敵もいない」291秒＝段④ 191〜343秒の百五十二秒・札の変わり0回）：
      //   ④の行（渡辺・木村の押し返し）にも数が無かった → ⑤と同じく渡辺・木村の討たれた数（六割で締まる・分母はその六割）を出す。締まる前は分母の一つ手前まで。
      //   数・強さ・締めの決まりは同じ。?k1227s4c=0 で前
      // 12/28 09:15 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 0902-2 の★★「66秒、任務札が変わらず敵もいない」67秒＝段① 0〜79秒・札の数が七十秒出ない）：
      //   ①の行（一・二の柵の鉄砲衆）にも数が無かった → ④⑤と同じく二つの柵の衆の討たれた数（各組の六割で締まる・分母はその和）を出す。締まる前は分母の一つ手前まで。数・強さ・締めは同じ
      ...(k === 0 && !K1228S1C_OFF ? { stageCount: true, count: (rt) => { const F = rt.flags; if (F.ending || rt.over || F.step !== 1 || !Array.isArray(F.w1N)) return null;
        let need = 0, got = 0; [F.g1, F.g2].forEach((g, i) => { const n = Math.max(1, Math.round((F.w1N[i] || 0) * 0.6)); need += n; got += Math.max(0, Math.min(n, (F.w1N[i] || 0) - aliveN(g))); });
        return [cMono(F, 'c1', Math.min(need - 1, got)), need]; } } : {}),
      ...(k === 3 && !K1227S4C_OFF ? { stageCount: true, count: (rt) => { const F = rt.flags; if (F.ending || rt.over || F.step !== 4 || F.back4 || !(F.w4N > 0)) return null;
        const need = Math.max(1, Math.round(F.w4N * 0.6)); return [cMono(F, 'c4', Math.max(0, Math.min(need - 1, F.w4N - sumN(F.wata, F.kimu)))), need]; } } : {}),
      // 12/28 01:05 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 0047・0058：⑤の札が 4/→2/・5/→2/ と下がった＝竹田勢の討の数（分母 六割）から川越しの斉射 x/3 へ替わる所）：
      //   ⑤の行は一つの数にそろえる＝分母は「竹田勢の六割＋斉射三度」、斉射の間は竹田勢の分を満ちた形で足す（数・強さ・締めは同じ・?k1228r5=0 で前）
      ...(k === 4 ? { stageCount: true, count: (rt) => { const F = rt.flags; if (F.ending || rt.over) return null;
        const n5 = !K1228R5_OFF && !K1227S5C_OFF && F.w5N > 0 ? Math.max(1, Math.round(F.w5N * 0.6)) : 0;
        if (F.riverAid) return n5 ? [cMono(F, 'c5', n5 + Math.min(3, F.riverShots || 0)), n5 + 3] : [Math.min(3, F.riverShots || 0), 3];
        if (K1227S5C_OFF || F.step !== 5 || !F.takeReady || !(F.w5N > 0)) return null; const need = Math.max(1, Math.round(F.w5N * 0.6)); return [cMono(F, 'c5', Math.max(0, Math.min(need - 1, F.w5N - aliveN(F.take)))), K1228R5_OFF ? need : need + 3]; } } : {}) }));
  },
  // 共通の任務札は今の一行だけなので、目標の札（hud_goals）で置き換え、両軍の兵の数の棒（armybar）も上に出す（九1・九3・十二1）。
  //   樫井（b_k12_kashii.js）・真田丸と同じ作り。戦が終われば元へ戻す
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('shigino-goals');
    const st = document.createElement('style');
    st.textContent = `
html:root body #hud#hud#hud.shigino-goals:not(.photo) #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.shigino-goals #armybar .clock { visibility:hidden !important; }
html:root body #hud#hud#hud.shigino-goals #armybar#armybar .gauge.one {
 display:block !important; grid-column:1 / -1; width:100%; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.shigino-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode {
 display:block !important;
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:min(280px, 28vw) !important; min-width:0 !important; max-width:calc(100vw - 24px) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li,
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li.now { font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.3; gap:6px; margin:0; padding:0; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals ul { gap:3px; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; min-width:0; overflow-wrap:anywhere; }
/* 五目標の札に共通の任務一覧を重ねて、右半分を二重に覆わない。 */
html:root body #hud#hud#hud.shigino-goals #objectives { display:none !important; }
html:root body #hud#hud#hud.shigino-goals :is(#h-prog, #jk-vit) { z-index:1; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals h3 b { display:none !important; }
/* 横長の携帯でも五目標を残し、余白と行間で戦場を覆わないようにする。 */
@media (max-height:500px) {
 html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode { padding:4px 8px !important; }
 html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li,
 html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li.now { line-height:1.15; }
 html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals ul { gap:1px; }
 /* 共通の一行省略より優先し、場所と行いを切らずに折り返す。 */
 html:root body #hud#hud#hud#hud.shigino-goals #h-prog#h-prog#h-prog.goals-all-rows .pg-goals li:not(.now),
 html:root body #hud#hud#hud#hud.shigino-goals #h-prog#h-prog#h-prog.goals-all-rows .pg-goals li:not(.now) span {
  white-space:normal !important; overflow:visible !important; text-overflow:clip !important;
 }
 html:root body #hud#hud#hud.shigino-goals #h-prog#h-prog.goal-mode .pg-goals li span { flex:1; min-width:0; }
}`;
    document.head.appendChild(st);
    const hudProgress = hud.progress;
    hud.progress = function (battle) {
      const out = hudProgress.call(this, battle);
      if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
      return out;
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      hud.progress = hudProgress;
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      hud.root.classList.remove('shigino-goals'); st.remove();
      return dispose.call(this);
    };
  },
  talk: {
    before: [['須田長義', '堤に柵が三重。柵の内に井上頼次の鉄砲が並んでおる'], ['直江兼続', '御屋形様のお下知じゃ。先手は須田殿、二番手は水原殿。堤を西へ攻め上れ'],
      ['須田長義', '堤の外は泥田じゃ。足を取られれば撃たれる。柵の口へ一気に詰めよ']],
    after: [['上杉景勝', '……鴫野の堤、確かに取った'], ['水原親憲', '謙信公の頃の戦に比べれば、これしきは子供の石合戦よ']],
  },
  world: {
    winter: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：太陽暦の十二月〜一月。冬枯れの草と木
    // 近接の判断は戦場側の設定を読む。戦の直下では追従も人数制限も届かない。
    closeCombatAssist: true, // 振りかぶる間も本人へ向き直り、槍の間合いから反撃する。
    playerAtkMax: 3,        // 堤で一度に打ち込むのは三人まで。退き口を残す。
    flankWaiters: true,     // 11/18 18:15 クラウド持ち主：act bot 受けた傷 0〜20（正面だけを突いていれば済む）。順を待つ者の三人に一人が本人の脇へ回る（有岡・小田原と同じ）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 水原の「撃つな」と川越しの合図待ちを、近距離の自衛射撃で破らせない。
    strictFireOrders: true,
    // 十一月二十六日の早朝に柵へ取り付いた（冬の朝の低い光・薄い朝霧）。大坂の平らな低地：遠くの生駒・六甲は低く霞む
    seed: 1614, time: 'day', muddy: 0.4, mist: 0.3, mountainScale: 0.16, mountainHaze: 0.85,
    groundHalf: Math.round(250 * WD), moveLim: Math.round(240 * WD),
    // 12/19 05:55 UTC クラウド 鴫野の持ち主（act bot 0537 の★★★「兵が戦場の外に出た」2852回・★★「一息で飛んだ」87秒：敵の新手が (-407,4) に出て端 -384 へ引き戻された＝bugs_1217 S02）：
    //   共通の spawn_hide が端の群れへ移す時、ずれを組の持ち場から測って群れ＋(q−p) の端の外へ置いていた → 道明寺・伏見と同じく f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
    f11Edge: true,
    // 11/18 クラウド（iMac 検品 k10_shigino_k358_3koma：450秒、壊れた柵の下に黒い四角）：堤は丸く盛った形で、柵の一区画の真ん中の高さで
    //   平らに倒すと、堤の肩の側が四十センチほど宙に浮き、朝の低い日で黒い影の板になった。両端の根元を結ぶ軸で倒し、堤の肩に沿わせる。
    slopeFenceTilt: true,
    paths: [ROAD],
    height,
    paddy,
    fieldStage: 'bare',     // 冬の田は水が溜まり泥（足を取られる・地形の 'water'）
    // 北の大和川・南の平野川と、堤の両脇の水の溜まった堀（湿地の中の一本道だと分かる）
    // 11/18 23:05 クラウド kaito2 持ち主（⑥ 300秒の写真）：大和川が真っすぐな縁の明るい灰色の帯で舗装の道に見えた。今福（b_k09_imafuku.js）と同じく
    //   岸の端を土へ沈め、岸をなだらかにする（buryBanks・softBanks）
    streams: [{ pts: OYAMATO, w: 10, depth: 0.8, buryBanks: true, softBanks: true }, { pts: HIRANO, w: 10, depth: 0.8, buryBanks: true, softBanks: true },
      { pts: [[-250 * WD, -13], [-40 * WD, -12.5], [30 * WD, -13], [100 * WD, -12.5], [175 * WD, -13]], w: 5, depth: 0.35 }, { pts: [[-250 * WD, 13.5], [-40 * WD, 13], [30 * WD, 13.5], [100 * WD, 13], [175 * WD, 13.5]], w: 5, depth: 0.35 }],
    // 堤は乾いた土の色、水辺は湿った枯れ草、遠くは冬の田
    tint(x, z, h, c) {
      const rd = distToPolyline(x, z, ROAD);
      if (rd < 6) { const k = 0.6 * (1 - rd / 6); c.setRGB(c.r * (1 - k) + 0.46 * k, c.g * (1 - k) + 0.4 * k, c.b * (1 - k) + 0.3 * k); }
      // 十一月二十六日は今の暦の一月の初め。湿地の草は枯れ色（11/6 遊んで：田の脇が春の緑に見えた・専門家の目）
      else { const k = 0.62; c.setRGB(c.r * (1 - k) + 0.44 * k, c.g * (1 - k) + 0.38 * k, c.b * (1 - k) + 0.27 * k); }
    },
    clear: (x, z) => distToPolyline(x, z, ROAD) < 9 || dist({ x, z }, HONJIN) < 18 || dist({ x, z }, OONO) < 16,
    // 木と大きな石は置かない（11/6 遊んで：遠くの木も板の絵、灰色の丸い岩は作り物に見えた・九5・八1。鴫野の低湿地に岩は無い）
    trees: 0, tufts: 3200, rocks: 0,
    treeDensity: () => 0,
    fleeOut: (x, z, team) => (team === 1 ? x < -230 * WD : x > 236 * WD),
    // 大軍は堤の上しか動けない（battle_learn 五・二1）：兵の行き先を堤の幅へ収め、田へ降りた者は堤へ戻す（主人公は泥で遅くなるだけ）
    moveWay: dikeWay,
    fleeWay: dikeWay,
  },
  // 11/21 クラウド 鴫野の持ち主（K582 の関所・act bot 35秒「榊原康勝の後詰 北 二」7人が (204,-13) で重なり止まる★★）：
  //   武将に付けた塊（fujin_place の K456）は武将の横の持ち場（堤の外の田）へ 'move' を出すが、大軍は堤の上しか歩けない（dikeWay）ので
  //   持ち場の十m 内へ着けず、開戦から終わりまで 'move' のまま堤の肩に詰まり、段で起こす下知（fujin_wake は hold の塊だけ）も届かなかった。
  //   鴫野の表の塊は武将に付いて行かず持ち場で待ち、段が進めば fujin_wake の「かかれ」で前へ出る
  fujinFollowHold: () => true,
  // 11/28 18:55 クラウド 鴫野の持ち主（K564 の残り・mem=4 の30秒の山 217）：fujin_wake が開戦十秒から布陣の表の後ろの塊
  //   （上杉の後備え・榊原／丹羽の後詰の六人の組）を起こし、30秒で本人の三〜十五m に五組三十人が寄っていた。
  //   布陣図（docs/fujin/k10_shigino.md）では丹羽・堀尾は動かない後詰（hold）。後備えと榊原の後詰は段⑤（今福の救援・榊原の来援）まで奥で待つ
  fujinWakeHold: (rt, g) => {
    const n = g?.name || '';
    // 12/12 11:40 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1118 で段①165秒に倒れ・1119 で段①200秒）：足跡（五秒ごと）＝fujin_wake が
    //   開戦十秒から布陣の表の豊臣の救援（北一・南一・大野治長・渡辺・木村の塊）を順に「かかれ」で起こし、五十秒で一の柵の前（x68〜85）へ
    //   四十〜六十人が詰めて本人を囲んでいた。史実では大野・渡辺・木村の来援は井上頼次の討死の後（段③〜④）。豊臣の表の塊は段③まで持ち場で待つ（?k10fj=old で前）
    // 12/12 14:55 UTC クラウド 鴫野の一時間の持ち主（天王寺の関所 ✕ 点45・段①の本人の百m 内の斬り合い0）：段③まで全部止めると、表の塊は百m 内に
    //   立ったまま誰とも斬り合わない。段③までは共通の foeWakeHold（起きた敵が本人の四十五m 内の味方を越えない間だけ起こす）に替える（?k10fj=hold で 11:45 の版）
    if (g?.team === 1) {
      const q = globalThis.location?.search || '';
      if (/[?&]k10fj=old\b/.test(q) || (rt.flags.step ?? 0) >= 3) return false;
      //   15:10 同：段①の頭から起こすと本人が柵でなく起きた塊と斬り合い、段①が658秒かかった回（act bot 1457-2）→ 一の柵を奪ってから起こす
      return /[?&]k10fj=hold\b/.test(q) || !rt.flags.fenceTaken1 || foeWakeHold(rt, g, 0);
    }
    if (g?.team !== 0) return false;
    if (n.includes('丹羽') || n.includes('堀尾')) return true;
    //   11/28 20:25 同：段⑤の頭で起こすと竹田の隊・榊原の手・堀尾の手の来援と同じ時に重なり mem=4 の150秒で本物の兵 255（予算205）→ 今福の救援（竹田を押し返した後）から
    if (n.includes('後備え') || n.includes('榊原')) return (rt.flags.step ?? 0) < 5 || !rt.flags.riverAid;
    return false;
  },
  sides: { a: { name: '上杉景勝の軍 五千', mon: 'uesugi' }, b: { name: '豊臣方 二千（後に来援一万二千）', mon: 'toyotomi' } },
  date: () => '慶長十九年（1614）十一月二十六日　冬の早朝',

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags, W = rt.world, S = rt.scene;
    F.step = 0; F.holdPlayer = false; F.foes = []; F.ending = false; F.ek = 0; F.ak = 0; F.shot = 0;
    // 豊臣方の三重の柵（壊せる。口は真ん中だけ）と、三の柵の井楼・小屋・桐の旗
    yield 1; F.fence1 = fenceLine(rt, F1); yield 1; F.fence2 = fenceLine(rt, F2); yield 1; F.fence3 = fenceLine(rt, F3);
    W.def.shiginoFences = [F.fence1, F.fence2, F.fence3];
    // 11/18 23:20 クラウド kaito2 持ち主（⑥ 874×402 の 70 秒の写真）：z=−12 は堤の脇の堀（z=−12.75・幅五）の水の真ん中で、井楼の脚と
    //   井上を討ちに寄った本人が灰色の水の板に立って見えた。井楼と番小屋を堤の肩（道の幅 ±7.5 の外・堀の水の手前）へ寄せる
    yield 1; S.add(yagura(W, F3 - 5, -8.8, { team: 1, mon: 'toyotomi' }));   // 井楼は堤の道の脇（道を塞がない）
    // 番小屋は堤の道から外し、三の柵の奥の脇へ（井上頼次の居る所を塞がない・軒下にはまらない）
    yield 1; S.add(hut(W, F3 - 30, 9.3, 6, 3.2, 0.05, { h: 2.4 }), hut(W, F3 - 34, -9.3, 5.5, 3.2, 0, { h: 2.4 }));
    // 柵ごとの桐の旗（奪った柵では倒し、上杉の竹に雀を立てる・十4）
    yield 1; F.flagsAt = [];
    for (const [x, z, k] of [[F1 - 4, 8, 1], [F1 - 4, -8, 1], [F2 - 4, 8, 2], [F2 - 4, -8, 2], [F3 - 4, 9, 3], [F3 - 8, -3, 3], [OONO.x - 6, OONO.z - 8, 0], [OONO.x - 6, OONO.z + 8, 0]]) {
      yield 1; const f = nobori(W, x, z, 'toyotomi', 5); S.add(f);
      if (k) { yield 1; const u = nobori(W, x + 1, z, 'uesugi', 5); u.visible = false; S.add(u); F.flagsAt.push({ k, toy: f, ue: u }); }
    }
    // 景勝本陣：『大坂御陣覚書』の紺地白丸・毘の二本と浅黄の扇。
    S.add(jinmaku(W, HONJIN.x + 4, HONJIN.z, 16, 12, 6));
    // 11/22 クラウド鴫野の持ち主（K564）：本陣の二本も形は 5 で作り、丈は縦の伸びで写す（幟の束が高さ 6・7 の形で別に割れていた）
    const tall = (k, x, z, h) => { const g = nobori(W, x, z, k, 5); g.scale.y *= h / 5; return g; };
    S.add(tall('景勝の白丸', HONJIN.x - 6, HONJIN.z + 9, 6));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; S.add(umajirushi(W, HONJIN.x + 2, HONJIN.z - 9, 0, 'kagekatsu_ogi'));
    S.add(tall('uesugi_bi', HONJIN.x - 8, HONJIN.z, 7));
    S.add(kagaribi(W, HONJIN.x - 2, HONJIN.z + 12));
    // 水辺の蘆は timeslip の枯れ葦（細い葉の束）に任せる（円錐の作り物を置かない・八1）
    // 大坂城（西の遠く）：本丸・二の丸・玉造口の馬出。osaka_far.js（兵は置かない）
    // 11/6 遊んで：城が三の柵のすぐ後ろに大きく見え、手前の惣構え（x=−178）の緑の段が地平に並んで作り物に見えた。
    //   鴫野から城まではおよそ二・五キロ（battle_refs）。天守の見かけの大きさを二・五キロ先の実の大きさに合わせ（s・big を小さく）、惣構えの段は置かない
    try { osakaFar(rt, { x: -380, z: 60, s: 0.95, big: 0.9, land: [[-700, -400, -251, 400]] }); } catch (e) { console.warn(e); }
    // 川と堀の岸の丸い川石は置かない（11/6 遊んで：堤の脇に灰色の丸い岩が並んで作り物に見えた。泥の低湿地に石は無い・八1）
    yield 1; for (const st of W.def.streams || []) if (st.rockMesh) st.rockMesh.visible = false;

    // ---- 上杉勢 ----
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'uesugi', name: '手勢', fullStrength: true, fixed: true, anchor: { x: START.x + 2, z: START.z + 3 }, facing: -Math.PI / 2, width: 5, aggro: 10, speed: 3.6, order: 'hold', noRout: true, dmgMult: 0.9 },
      ueD([uS(4), uA(9), uG(3)]));
    // 二段の槍衾では横十五人になり堤の端へ詰まる。兵を置く時から七列以内にする。
    yield 1; F.suda = yield* allyGroupK(rt, { faction: 'uesugi', name: '須田長義の先手', fullStrength: true, fixed: true, anchor: { x: 100 * WD, z: 0 }, facing: -Math.PI / 2, width: 7, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari', yariRanks: 5 },
      ueD(memList([{ type: 'busho', n: 1, o: { name: '須田長義', invuln: true, horse: true } }, uS(5), uA(18), uG(6)], 1)));
    yield 1; F.yasu = yield* allyGroupK(rt, { faction: 'uesugi', name: '安田能元の手', fullStrength: true, fixed: true, anchor: { x: 124 * WD, z: -2 }, facing: -Math.PI / 2, width: 7, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari', yariRanks: 4 },
      ueD(memList([{ type: 'busho', n: 1, o: { name: '安田能元', invuln: true, horse: true } }, uS(5), uA(16), uG(3)], 1)));
    // 二番手：水原親憲の鉄砲（来援の段で堤の左右へ開く）
    yield 1; F.mzN = yield* allyGroupK(rt, { faction: 'uesugi', name: '水原親憲の鉄砲', fullStrength: true, fixed: true, anchor: { x: 136 * WD, z: -4 }, facing: -Math.PI / 2, width: 5, aggro: 6, speed: 3.6, order: 'hold', noRout: true, fire: true },
      ueD(memList([{ type: 'busho', n: 1, o: { name: '水原親憲', invuln: true, horse: true } }, uS(2), uG(13)], 1)));
    yield 1; F.mzS = yield* allyGroupK(rt, { faction: 'uesugi', name: '水原の鉄砲（南）', fullStrength: true, fixed: true, anchor: { x: 136 * WD, z: 5 }, facing: -Math.PI / 2, width: 5, aggro: 6, speed: 3.6, order: 'hold', noRout: true, fire: true },
      ueD(memList([uS(2), uG(13)], 1)));
    F.mzN.dikeShoulder = F.mzS.dikeShoulder = true;
    F.mine.shigMine = true;
    // 一斉射二回と今福救援三回の弾を残す。普段の射撃で空になると、
    // 筒を捨てて脇差へ替わり、川岸で合図しても永遠に撃てなくなる。
    const fireGun = rt.army.fireGun;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.army.fireGun = function (u, target, launch = null, aim = null) {
      if (!F.commandedShot && (u.group === F.mzN || u.group === F.mzS) && (u.gunAmmo ?? 20) <= 6) return false;
      return fireGun.call(this, u, target, launch, aim);
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      this.army.fireGun = fireGun;
      return dispose.call(this);
    };
    // 上杉景勝の本陣：東の端で旗本に囲まれ、前に出ない（AR3・AT3）
    // 12/12 クラウド 鴫野の持ち主（天王寺の関所 ✕＝指物無し 1：上杉景勝・ikusa_rules 九「全ての兵が家の指物」）：景勝だけ flag: null で指物を外していた
    //   → 杭瀬川の家康・岐阜の輝政と同じく、床几の総大将も家の指物（上杉）を背に差す（形・色は替えない）
    yield 1; F.honjin = yield* allyGroupK(rt, { faction: 'uesugi', name: '上杉景勝の本陣', fullStrength: true, fixed: true, anchor: { x: HONJIN.x, z: HONJIN.z }, facing: -Math.PI / 2, width: 8, aggro: 4, seekRange: 10, order: 'hold', noRout: true },
      ueD([{ type: 'busho', n: 1, o: { name: '上杉景勝', invuln: true, horse: false, kosode: true, kosodeCol: 0x35342e, hat: 'none', menpo: 0 } }, { type: 'busho', n: 1, o: { name: '直江兼続', invuln: true, horse: true } }, ...memList([uS(30), uG(6)])]));
    yield 1; F.kage = F.honjin.units.find((u) => u.name === '上杉景勝');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (F.kage) F.kage._crouch = true;   // 総大将は陣幕の内で床几に腰を下ろす
    for (const g of [F.suda, F.yasu]) g.ai = true;

    // ---- 豊臣方の柵の守り（井上頼次の手。柵の内で鉄砲を構える） ----
    // 11/18 19:56 UTC クラウド持ち主：act bot 段①が37秒・本人の討ち取り2（須田の先手三十が十七人の柵をすぐ押し潰す。journey は段①で百秒）。
    //   布陣図の一・二の柵は合わせて約六百。柵ごとに侍と槍を足して二十五人に（鉄砲は変えない）
    F.g1 = yield* kCall(this, 'foe', rt, '一の柵の鉄砲衆', { x: F1 - 6, z: 0 }, [uS(4), uA(13), uG(8)], { hold: true });
    yield 1; F.g2 = yield* kCall(this, 'foe', rt, '二の柵の鉄砲衆', { x: F2 - 6, z: 0 }, [uS(4), uA(13), uG(8)], { hold: true });
    // 12/24 07:55 UTC クラウド 鴫野の一時間の持ち主（sek bot 0742 で段①が440秒・足跡 _shig_s1u.mjs）：開戦の〇秒に共通の遠い組を眠らせる手（real_focus.js sleepFarFor・fujin_place freeRoom）が
    //   一・二の柵の鉄砲衆の鉄砲五人ずつを眠らせ、「柵の六割を討った」に数えられて一秒で両方の柵が倒れ旗も替わった（本人は百m 東）。起きた鉄砲は西の x−14 などに湧き、段①の数がまた満ちて四百秒あまり締まらなかった
    //   → 段①の的の二組は眠らせない（共通の印 noSleepFar・数と強さは同じ）。?k10ns=old で前
    if (!/[?&]k10ns=old\b/.test(globalThis.location?.search || '')) for (const g of [F.g1, F.g2]) if (g) g.noSleepFar = true;
    // K712（11/28 クラウド 鴫野の持ち主）：三の柵の守り（井上頼次と鉄砲衆）は段②の始めに三の柵の内へ湧かせていた（本人の 42〜59m に二十四人が急に出た）。
    //   史実の守り手は始めから柵の内にいるので、開戦から置く。段②までは撃たず（一・二の柵の斬り合いを変えない）、段②で撃ち始める
    yield 1; this.inoueGarrison(rt);
    for (const g of [F.ino, F.inoG]) g.fire = false;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.w1N = [aliveN(F.g1), aliveN(F.g2)];
    // 目標に名を書いた敵将は、右上の一行で伏せない（「見えぬ敵の陣を物見する」に化けさせない・十1）
    for (const n of ['井上頼次', '渡辺糺', '木村宗明', '竹田永翁', '大野治長']) revealName(rt, n);
    this.goalsHud(rt);
    // ①は話の間から右上に出す（目標の表に無い「味方の旗へ」を出さない・九1）
    rt.obj('s1', STEP_TEXT[1], 'main');
    const T = this.talk.before;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // K564（11/28 クラウド 鴫野の一時間の持ち主）：段の途中で初めて出る名のある将（渡辺・穴澤・木村・竹田・大野・榊原・堀尾・使番）の作りを読み込みの間に済ませる
    //   spawn_scan で 52秒 112ms・149秒 174ms の止まりの残りが一人目の将の作り（25〜48ms ずつ）だった
    yield* prewarmSteps(rt, [
      ...['渡辺糺', '穴澤盛秀', '木村宗明', '竹田永翁', '大野治長'].map((name) => ({ team: 1, o: { faction: 'toyotomi' }, list: toyD([{ type: 'busho', n: 1, o: { name, horse: true } }, uS(1), uA(1), uG(1)]) })),
      { team: 0, o: { faction: 'tokugawa' }, list: sakD([{ type: 'busho', n: 1, o: { name: '榊原康勝', horse: true } }, uS(1), uA(1), uG(1)]) },
      { team: 0, o: { faction: 'tokugawa' }, list: horD([{ type: 'busho', n: 1, o: { name: '堀尾忠晴', horse: true } }, uS(1), uG(1)]) },
      { team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { name: '家康の使番', noRetinue: true, horse: true, flag: null, pole: false, horo: 0xb8973e, armor: 0x2a2620, hat: 'jingasa', menpo: 0 } }] },
    ]);
    yield 1; T.forEach(([who, s], i) => rt.after(0.6 + i * 3.4, () => rt.say(who, s, 3.2)));
    uesugi.install(rt, { at: 0.6 + T.length * 3.4 + 0.4 });   // k10/uesugi.js
    this.toStep(rt, 1);
  },

  // 豊臣方の隊を出す（見える所に湧かせない。柵の内か、西の遠くから寄せる）
  foe: kStep(function* (rt, name, at, list, o = {}) {
    const F = rt.flags;
    // K712（11/28 クラウド 鴫野の持ち主）：o.far の追う隊は、立てる所が本人の 120m 内なら本人から 125m 先の見えない所に立て、行き先（chase）へ駆けさせる（数と行き先は同じ）
    if (o.far && o.chase) {
      const P = rt.player?.u?.pos;
      if (P && Math.hypot(at.x - P.x, at.z - P.z) < 120) {
        const q = k712FarSpot(rt, at);
        //   11/28 09:00：堤の西は見通しが利き見えない所が無い回があり（k712FarSpot が null）、竹田永翁の隊が本人の 41〜43m に湧いた→ 堤の上を本人の西 125 歩（戦場の端まで）に立てる
        if (q) at = q; else if (at.x < P.x) { const x = Math.max(P.x - 125, -218); if (x < at.x) at = { x, z: at.z }; }
      }
    }
    yield 1; const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name, fixed: true, anchor: { x: at.x, z: at.z }, facing: Math.PI / 2, width: o.width || 6, noRout: true, formation: o.chase || o.column ? 'column' : 'line',
      morale: o.morale || 95, dmgMult: 0.5, order: o.hold ? 'hold' : 'attack', seekRange: o.hold ? 14 : 90, aggro: o.hold ? 10 : 16, speed: 3.7, fire: true, fleeDir: { x: -1, z: 0 },
      // K564（11/28 クラウド 鴫野の一時間の持ち主）：段の途中の大きな隊は将だけすぐ作り、兵は一コマ二人ずつ（spawn_scan で 56秒 175ms・160秒 236ms の止まり＝渡辺・木村・竹田の隊を一コマで作っていた）
      // K564（11/28 18:20 同じ持ち主）：将だけ先に作る時は、兵がまだ居ないと見て旗本（units.js retinueList：侍六・合わせて十四）が足されていた＝隊はもう兵を持つので足さない
      //   （mem=3 の60秒で渡辺の隊 18→32・木村 16→29・大野・竹田も同じ。パソコンでも同じく十四人ずつ多かった）
      ...(o.queue ? { queue: 'rest', onFull: o.onFull, noRetinue: list.some((e) => e.type !== 'busho' && e.n > 0) } : {}) }, toyD(memList(list, MEM_BUDGET.real && MEM_BUDGET.real <= 210 ? 2.2 : 1.5)));
    // 12/23 06:50 UTC クラウド 鴫野の一時間の持ち主（描かずの数え _shig_relcap：本物の兵の上限 150〔K1270〕で、段②に作る来援が渡辺の隊 三人・木村の隊 一人＝将だけになり、
    //   段③④「来援を押し返せ」の相手が居ず、本人の討0 のまま刻限で進んだ）：任務の相手の隊（o.capKeep）は名の無い兵をその人数まで上限を越えて出す（units.js の capKeep・一度きり）。?k10rc=old で前
    yield 1; if (o.capKeep && !/[?&]k10rc=old\b/.test(globalThis.location?.search || '')) g.capKeep = o.capKeep;
    // 追う隊：堤の上を駆け足で行き先（chase）まで詰め、着いたら当たる
    if (o.chase) this.chase(rt, g, o.chase);
    if (o.aim) { g.anchor = { x: o.aim.x, z: o.aim.z }; g.order = 'move'; g.dest = { x: o.aim.x, z: o.aim.z }; g.onArrive = (q) => { if (q.order === 'move') q.order = o.stay ? 'hold' : 'attack'; }; }
    // 寄せて来て待つ隊：堤を歩いて wait まで来て、そこで止まる（手の届く所の敵だけと当たる）
    //   11/18 クラウド持ち主：待つ間は手の届く敵（三歩）とだけ当たり、鉄砲も撃たない（段②の九十秒で本人の30〜60m に敵0＝待つ所を三の柵の奥四十〜五十歩へ寄せた。前に八歩寄せた時は待つ隊が井上の柵の戦に絡んで段②が九分止まった）
    if (o.wait) { g._wait = o.wait; g.order = 'move'; g.dest = { x: o.wait.x, z: o.wait.z }; g.seekRange = 3; g.aggro = 2; g.fire = false; g.onArrive = (q) => { if (q.order === 'move') { q.order = 'hold'; if (o.block) { q.formation = 'line'; q.width = o.block; } } }; }
    yield 1; F.foes.push(g);
    return g;
  }),
  // 三の柵の守り（井上頼次の鉄砲衆と、井楼の下の井上頼次）
  inoueGarrison(rt) {
    const F = rt.flags;
    F.ino = this.foe(rt, '井上頼次の鉄砲衆', { x: INOUE.x, z: 0 }, [uS(3), uA(6), uG(12)], { hold: true, width: 7, morale: 100 });
    // 井上頼次は鉄砲衆の列の後ろ（隊の段の奥）でなく、三の柵の内の井楼の下に馬を立てて指図する（11/6 遊んで：隊の段の奥へ下がり続け、三の柵から西へ六十も離れた）。
    //   近習二人だけの小さな組にして持ち場（INO_POST）を離れさせない
    F.inoG = this.foe(rt, '井上頼次', INO_POST, [{ type: 'busho', n: 1, o: { name: '井上頼次', invuln: false, horse: false } }, uS(2)], { hold: true, width: 3, morale: 100 });
    F.inoG.seekRange = 7;
    F.inoU = F.inoG.units.find((u) => u.name === '井上頼次');
    // 12/05 09:10 UTC クラウド 鴫野の一時間の持ち主：柵と井楼の守りは持ち場を離れない。共通の崩れた隊の助け（army_relief.js）が二十〜百秒に井上頼次の組を
    //   「かかれ」に替えて柵の外へ出し、段①のうちに二の柵の東（x56）で討たれて段②が三秒で済んでいた（足跡）。共通の兵の押し出しにも数えない（movable の noFrontline）
    for (const g of [F.g1, F.g2, F.ino, F.inoG]) if (g) g.noFrontline = true;
    //   同じ足跡：旗本が討たれて三人になると共通の『武将は一人で立たない』（army_think.js K468）で西の来援の後ろ（x−54）へ退き、段②が二分半続いた。
    //   井上は三の柵の井楼の下で指図して討たれた（『大坂御陣覚書』）ので、この将だけ井楼の下に留める（g.noLone）
    if (F.inoG) F.inoG.noLone = true;
    //   12/05 17:55 UTC 同じ持ち主（足跡 _shig_s2push.mjs）：井上は名のある将の『十六歩の挑み』（army_think.js）で本人へ馬を向け、
    //   三の柵を出て堤の x28〜34（井楼の下から十六〜二十二歩）で討たれていた。打って出る（inoSally）までは持ち場の組（stay）にして挑みに出さない
    //   （八歩の内に来た本人には今まで通り向き直って斬る・数と強さは同じ・?k10ino=old で前）
    if (F.inoG && !/k10ino=old/.test(globalThis.location?.search || '')) F.inoG.stay = true;
  },
  // 追う隊：堤の上を駆け足で行き先まで詰め、着いたら当たる
  chase(rt, g, to) {
    g.order = 'move'; g.dest = { x: to.x, z: to.z }; g.speed = 4.4; g.aggro = 5; g.seekRange = 12; g.fire = true;
    // 12/28 10:00 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 0951・0954：段④の頭 223〜287秒、来援の先頭が x −13→37 を一秒〇・八m でしか寄らず、
    //   本人は印〔二の柵の跡の西三十歩〕に四十五秒立って十m 内の敵0・0951 は「74秒 任務札が変わらず敵もいない」★★）：根＝追う隊の要が共通の marchPace の
    //   「遅れた兵を待つ（平均六・五m 越えで十二秒止まり、その後も兵の足の六割五分）」に入り、駆け足の追い（この chase）が歩みより遅くなっていた。
    //   chase は筋書きが「駆けて寄せる」とした隊なので g.paceFree（遅れた兵を待たず、遅れの間は駆け足 3.0〜3.6）を付ける（数・強さ・行き先は同じ・?k1228pf=0 で前）
    if (!/[?&]k1228pf=0\b/.test(globalThis.location?.search || '')) g.paceFree = true;
    g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.seekRange = 40; q.aggro = 16; } };
    // 今福の寄せ手は経過時間だけで崩さず、川越しの救援を受けてから退く。
    rt.after(30, () => { if (!g.riverAid) g.noRout = false; });
  },

  // 段を進める（右上の目標と行き先のピン）
  toStep(rt, n) {
    const F = rt.flags;
    if (rt.over || F.step >= n || F.ending) return;
    // 12/25 06:55 UTC クラウド 鴫野の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリアされる」「10こミッションがあるなら10チェックしかいらない」）：
    //   段③「堤を東へ退き、水原の鉄砲の後ろへ付け」は着いただけで済む段（jibunGate の free）なのに、段の替わりで達成の印が出ていた。
    //   段③は段④（来援を押し返す）へ続く動きの指図として印を出さずに札だけ替える（段の中身・数・強さは同じ・?k1497s3=0 で前）
    if (F.step === 3 && !K1497S3_OLD) rt.objRemove('s3');
    else if (F.step) rt.objDone('s' + F.step);
    F.step = n; F.stepT = rt.t;
    rt.obj('s' + n, STEP_TEXT[n], 'main');
    if (n === 1) {
      sfx('horagai', 0.8);
      rt.after(1, () => sfx('taiko', 0.8));
      F.suda.order = 'attack'; F.suda.seekRange = 40; F.suda.anchor = { x: F2 - 4, z: 0 };
      F.k1 = rt.stats?.kills || 0;
      rt.army.play('toki', { x: 104 * WD, z: 0 }, 1.5);
      rt.after(2, () => rt.say('須田長義', '掛かれ！　柵の口へ詰めよ。撃たれる前に槍を付けい！', 3));
      rt.after(16, () => rt.say('足軽', '柵の内から撃ってくる！　泥田へ降りるな、堤を行け！', 3));
    } else if (n === 2) {
      fenceDown(rt, F.fence1); fenceDown(rt, F.fence2); this.takeFlags(rt, 2);
      rt.banner('一の柵・二の柵を破った', '三の柵に井上頼次の鉄砲衆');
      if (!F.ino) this.inoueGarrison(rt);
      for (const g of [F.ino, F.inoG]) if (g) g.fire = true;
      // 井上は史実どおり討たれる守将。味方の攻撃も通し、誰が討っても柵の攻略を進める。
      F.suda.anchor = { x: F3 - 6, z: 0 }; F.suda.seekRange = 26;
      F.yasu.order = 'attack'; F.yasu.anchor = { x: F2, z: 0 }; F.yasu.seekRange = 30;
      // 12/19 12:15 UTC クラウド 鴫野の持ち主（天王寺の関所 PAR=1 T=300 で二本 ✕ 点64・68：段②の本人の百m 内の味方 31・48 人＝須田の先手が
      //   三十→一人に減り、水原の鉄砲は本陣の前 x≈220 に残ったまま本人から百五十m）：水原の鉄砲を一の柵の跡（段③で開く所と同じ）へ先に出し、
      //   堤の左右から三の柵を撃たせる（数・強さは同じ・段③の動きはそのまま・?k10mz2=old で前）
      if (!/k10mz2=old/.test(globalThis.location?.search || '')) for (const [g, z] of [[F.mzN, -9], [F.mzS, 9]]) if (live(g)) {
        g.order = 'move'; g.dest = { x: MIZU.x + 2, z }; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: MIZU.x + 2, z }; q.facing = -Math.PI / 2; };
      }
      // 柵が破れたと聞いて、城から来援の先手（渡辺糺・木村宗明）が西の堤を寄せて来て、三の柵の西（須田の手の届かない所）に詰めて待つ。
      //   11/6 遊んで：井上を討った後に遠くで湧き、退く主人公に追い付かず、③で敵を一度も見なかった（九2）。来るのが見え、退く背に食い付く
      // 二列縦隊の最後尾まで戦場内へ。端での押し戻しによる飛びや渋滞を防ぐ。
      // 12/12 23:35 UTC クラウド 鴫野の持ち主（重さ・_f19_hikkakari 600 描かず）：55.8秒の一コマ 49ms＝段の替わり（D.toStep 24ms）の中で渡辺糺と穴澤盛秀の騎馬の将を二人その場で作っていた（22ms）。
      //   穴澤は〇・一二秒後のコマに同じ隊へ一コマ二人ずつの列で足す（姿・数・所は同じ・?k10an=old で前）
      const anOld = /k10an=old/.test(globalThis.location?.search || '');
      const anazawa = { type: 'busho', n: 1, o: { name: '穴澤盛秀', horse: true } };
      F.wata = this.foe(rt, '渡辺糺の隊', { x: -124 * WD, z: -1 }, [{ type: 'busho', n: 1, o: { name: '渡辺糺', invuln: true, horse: true } }, ...(anOld ? [anazawa] : []), uS(7), uA(26), uG(10)], { wait: { x: -36 * WD, z: -1 }, column: true, width: 5, block: 9, queue: true, capKeep: 16, onFull: (g) => { F.w4N = sumN(F.wata, F.kimu); poiseLate(g); } });
      if (!anOld) rt.after(0.12, () => { if (F.wata && !F.ending && rt.army.queueSpawn) rt.army.queueSpawn(F.wata, toyD([anazawa])); });
      // 12/12 13:00 UTC クラウド 鴫野の一時間の持ち主（重さ）：100.5秒の一コマ 50ms＝渡辺糺・穴澤盛秀・木村宗明の三人の騎馬の将を同じコマにその場で作っていた。
      //   木村の隊は〇・一秒後のコマで作る（数・所・道は同じ。段③の頭に無ければそこで作る・?k10km=old で前）
      F.mkKimu = () => { if (!F.kimu) F.kimu = this.foe(rt, '木村宗明の隊', { x: -140 * WD, z: 1 }, [{ type: 'busho', n: 1, o: { name: '木村宗明', invuln: true, horse: true } }, uS(6), uA(22), uG(8)], { wait: { x: -48 * WD, z: 1 }, column: true, width: 5, block: 9, queue: true, capKeep: 12, onFull: (g) => { F.w4N = sumN(F.wata, F.kimu); poiseLate(g); } }); };
      if (/k10km=old/.test(globalThis.location?.search || '')) F.mkKimu(); else rt.after(0.1, () => F.mkKimu());
      rt.say('須田長義', '残るは三の柵じゃ。指図する井上を討てば、鉄砲は止む！', 3.2);
      rt.after(4, () => {
        if (F.step === 2 && !F.ending && F.inoU?.alive) rt.say('井上頼次', '引き付けて放て。堤の上の者を一人も通すな！', 3);
      });
      rt.after(24, () => { if (F.step === 2) rt.say('足軽', '西の堤に桐の旗の列！　城から助けが来るぞ。急げ！', 3); });
    } else if (n === 3) {
      fenceDown(rt, F.fence3); this.takeFlags(rt, 3);
      if (!F.kimu && F.mkKimu) F.mkKimu();
      sfx('taiko', 1);
      rt.banner('城から大軍', '大野治長・渡辺糺・木村宗明が一万二千で来援');
      // 柵の残りの守り手は来援に加わって、柵を奪い返しに東へ寄せる
      //   （11/6 遊んで：西へ退かせると一本の堤で東へ追う来援と正面からぶつかって詰まり、追手が三の柵の西で止まった）
      for (const g of [F.g1, F.g2, F.ino, F.inoG]) if (live(g)) { this.chase(rt, g, { x: MIZU.x - 20, z: 0 }); g.noRout = false; }
      // 大野治長は西の奥で旗本に囲まれて動かない（総大将は前に出ない）
      F.oono = this.foe(rt, '大野治長の旗本', { x: OONO.x - 50, z: OONO.z }, [{ type: 'busho', n: 1, o: { name: '大野治長', invuln: true, horse: true } }, uS(20), uG(4)], { aim: OONO, stay: true, morale: 100, queue: true });
      // 来援の先手は三の柵の奥から堤を走って追い、退く上杉の背に食い付く（目標に書いた敵は必ず来る・九2）。堤の幅に収まる細い列
      this.chase(rt, F.wata, { x: MIZU.x - 12, z: 0 });
      this.chase(rt, F.kimu, { x: MIZU.x - 16, z: 1 });
      F.w4N = sumN(F.wata, F.kimu);
      // 12/23 06:40 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0613 の一本で来援の穴澤盛秀を味方が本人の百八十九m 先で討った＝名のある将のとどめが本人の手でない）：
      //   穴澤盛秀も竹田永翁と同じく、本人が戦場のどこに居ても百五十秒まで味方のとどめを待つ（数と強さは同じ・刻限の後は今まで通り）。?k10an4=old で前
      if (!/[?&]k10an4=old\b/.test(globalThis.location?.search || '')) for (const u of F.wata?.units || []) if (u.name === '穴澤盛秀' && u.heroReach == null) { u.heroReach = 400; u.heroWaitS = 150; }
      // 上杉の先手は押されて一の柵の東へ退く。水原の鉄砲は堤の左右へ開いて待つ
      for (const [g, p] of [[F.suda, { x: MIZU.x + 6, z: 1 }], [F.yasu, { x: MIZU.x + 22, z: -1 }]]) {
        g.ai = false; g.order = 'move'; g.dest = p; g.speed = 3.9; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: p.x, z: p.z }; };
      }
      for (const [g, z] of [[F.mzN, -9], [F.mzS, 9]]) { g.order = 'move'; g.dest = { x: MIZU.x + 2, z }; g.fire = false; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: MIZU.x + 2, z }; q.facing = -Math.PI / 2; }; }
      // 12/05 19:50 UTC 同じ持ち主：もう前に出ている共通の味方の新手も先手と一緒に一の柵の東へ退く（来援を先に討ち尽くさない）。一斉射の後の突き入れで戻す
      if (!K10NH_OLD) for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && live(g)) {
        const p = { x: MIZU.x + 12 + (F._nhN = (F._nhN || 0) + 1) % 3 * 5, z: (F._nhN % 2 ? -4 : 4) };
        g.stay = false; g.focus = null; g.path = null; g.order = 'move'; g.dest = p; g.seekRange = 6; g.aggro = 4; g.fire = false; g._k10nh = true;
        g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: p.x, z: p.z }; };
      }
      rt.say('須田長義', '数が違いすぎる……！　退け、一の柵の東まで退け！', 3.2);
      // 先に退き終えた時は、古い「撃つな」の下知や追撃の知らせを次の段へ持ち越さない。
      rt.after(4, () => { if (F.step === 3 && !F.ending) rt.say('水原親憲', '鉄砲は堤の左右へ開け。味方が抜けるまで撃つな', 3.2); });
      rt.after(9, () => { if (F.step === 3 && !F.ending) rt.say('足軽', '後ろから追って来る！　止まれば囲まれるぞ！', 2.8); });
    } else if (n === 4) {
      s3ease(rt, F, false);
      F.k4 = rt.stats?.kills || 0; F._s4x = false;   // 12/05 13:05 クラウド 鴫野の持ち主：段④の本人の討ち取りを数える（下の段の締め）
      // 水原の鉄砲は、追う敵が堤の左右の筒先へ入った所で一斉に放つ（update の F.volT）→ 安田能元が槍で突き入る
      F.volT = rt.t;
      rt.say('水原親憲', '先手は左右へどけ！　引き付けて、堤に敵が詰まった所を撃つ', 3);
      // 直江兼続が戦線を整える（docs/generals_toyo_toku_1108.md の 10：景勝と兼続が戦線を保つ。二巡）
      // 11/18 クラウド持ち主：押し返す段から今福救援までの間（150〜250秒）、本人の30〜60m の敵が8〜13人と薄く「一万二千」に見えない。
      //   竹田永翁の後備が城から堤を来て、二の柵跡の西四十余歩に詰めて待つ（手の届く敵とだけ当たり、撃たない）。今福救援の下知で他の隊と城へ退く。
      if (!F.takeB) F.takeB = this.foe(rt, '竹田永翁の後備', { x: -96 * WD, z: 0 }, [uS(3), uA(17), uG(4)], { wait: { x: 4 * WD, z: 0 }, column: true, width: 5, morale: 90, queue: true, capKeep: 10 });
      rt.after(4.2, () => { if (F.step === 4 && !F.back4 && !F.ending) rt.say('直江兼続', '須田殿の組は水原の鉄砲の後ろで組み直せ。崩れるな、上杉の戦は退いてからじゃ', 3.8); });
    } else if (n === 5) {
      rt.banner('退けの命', '家康の使番が来た');
      rt.say('家康の使番', '大御所様の仰せ。上杉勢は退いて休め。堀尾忠晴に先手を代われ、と', 3.6);
      // 使番を声だけにしない：母衣を負った騎馬が東の堤を駆けて来て先手の後ろで馬を止め、返答を持って本陣へ戻る
      //   （journey 4:30「家康の使番が馬で来る」。徳川の使番の母衣は色の決まりが確かでないので、くすんだ黄の母衣を推した）
      // 12/12 12:50 UTC クラウド 鴫野の一時間の持ち主（重さ・_f19_hikkakari 描かず iPhone 見なし）：253.9秒 67ms＝竹田永翁（queue 'rest' でその場 21ms）と
      //   順番待ちの頭の使番の騎馬（12ms）が同じコマに重なっていた。使番は〇・一五秒後のコマで一人だけその場で作る（姿・数・道は同じ・?k10tk=old で前）
      const mkTsukai = () => {
        if (F.tsukai || F.ending) return;
        const tkOld = /k10tk=old/.test(globalThis.location?.search || '');
        F.tsukai = allyGroup(rt, { faction: 'tokugawa', name: '家康の使番', fullStrength: true, fixed: true, anchor: { x: HOLD.x + 70, z: 1 }, facing: -Math.PI / 2, width: 1, aggro: 0, seekRange: 0, speed: 8, noRout: true, order: 'hold', ...(tkOld ? { queue: true } : {}) },   // K564：竹田・榊原・堀尾の将と同じコマに作らない
          [{ type: 'busho', n: 1, o: { name: '家康の使番', invuln: true, noRetinue: true, horse: true, flag: null, pole: false, horo: 0xb8973e, armor: 0x2a2620, hat: 'jingasa', menpo: 0 } }]);
        const g = F.tsukai;
        g.order = 'move'; g.dest = { x: HOLD.x + 24, z: 1 };
        g.onArrive = (q) => {
          q.order = 'hold'; q.anchor = { x: HOLD.x + 24, z: 1 };
          rt.after(7, () => { if (live(q)) { q.order = 'move'; q.dest = { x: HONJIN.x - 6, z: HONJIN.z + 4 }; q.onArrive = (r) => { r.order = 'hold'; r.anchor = { x: HONJIN.x - 6, z: HONJIN.z + 4 }; }; } });
        };
      };
      if (/k10tk=old/.test(globalThis.location?.search || '')) mkTsukai(); else rt.after(0.15, mkTsukai);
      rt.after(4, () => { if (!F.ending) rt.say('上杉景勝', '……退かぬ。戦の最中に先手を人に譲るは、上杉の家にあらず', 3.8); });
      // 先に竹田勢を退けて今福救援へ移った後は、済んだ柵へ戻す下知を出さない。
      rt.after(8.5, () => { if (F.step === 5 && !F.riverAid && !F.ending) rt.say('須田長義', '聞いたか。二の柵の跡まで押し出し、一歩も退くな！', 3); });
      // K1228SH（12/28 09:20 UTC クラウド 鴫野の一時間の持ち主）：須田は「二の柵の跡まで押し出し」と言うのに、先手は段④の突き入れの attack のまま一の柵の東 (96,2) に止まり
      //   （せっかち 0854 の止まり 312・517秒・act 0854 も 282秒）、段⑤の頭で本人だけが二の柵の跡の西三十m で竹田勢と新手の二十八人に囲まれ倒れた（act 0854 519秒・せっかち 0912 399秒）
      //   → 言葉と同じく須田・安田を二の柵の跡へ押し出して持ち場を張らせる（三十m 内の敵へ寄る・数と強さは同じ・救援の段は riverAid が上書き）。?k1228sh=0 で前
      rt.after(8.5, () => { if (/[?&]k1228sh=0\b/.test(globalThis.location?.search || '') || F.step !== 5 || F.riverAid || F.ending) return;
        for (const [g, dx, z] of [[F.suda, -2, 1], [F.yasu, 10, -2]]) if (live(g)) { const p = { x: HOLD.x + dx, z };
          g.ai = false; g.focus = null; g.order = 'move'; g.dest = p; g.speed = Math.max(g.speed || 0, 3.9);
          g.onArrive = (q) => { if (F.riverAid) return; q.order = 'hold'; q.anchor = { x: p.x, z: p.z }; q.facing = -Math.PI / 2; q.seekRange = 30; q.aggro = 14; }; } });
      F.takeReady = false;
      F.take = this.foe(rt, '竹田永翁の隊', { x: -40 * WD, z: 0 }, [{ type: 'busho', n: 1, o: { name: '竹田永翁', invuln: false, horse: true } }, uS(5), uA(17), uG(7)], { chase: { x: HOLD.x - 4, z: 0 }, width: 5, morale: 98, far: true, queue: true, capKeep: 14, onFull: (g) => { F.w5N = aliveN(g); F.takeReady = true; poiseLate(g); } });
      F.w5N = aliveN(F.take);
      // 12/23 19:50 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1808-2・1814-2 の★★「印に着いても6秒なにも起きない」・段⑤の頭）：足跡（下知の書き手の記録）＝
      //   竹田永翁の隊は立てた〇・三秒後に共通の波の待ち（wave_gather.js K781：二十人に足りない組を出所で二十四秒待たせる）に掛かり、hold のまま本人の百十m 西に二十四秒立っていた。
      //   この隊は段⑤の任務の相手で一隊きり（後備は段④までに寄せ済み）＝待っても合わせる組が無い → 波の待ちから外す（k781solo）。数・強さ・行き先は同じ。?k10s5w=old で前
      //   波の待ちを外した後も（同じ足跡）、要は兵がそろうまで十二秒待ち（army_groups.js marchPace の隊列の待ち）、その後も遅れた兵に合わせて一秒に二m あまりで歩み、
      //   百二十m を来るのに五十秒かかった → 筋書きの「駆けて寄せる」隊（g.paceFree・遅れた兵を待たず駆け足で進む）にする
      if (!/[?&]k10s5w=old\b/.test(globalThis.location?.search || '')) { F.take.k781solo = true; F.take.paceFree = true; }
      // 12/25 08:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0759 の288秒 ★★「印に着いても6秒なにも起きない」段⑤の頭・足跡 _shig_s5head：竹田勢の先頭は
      //   本人の九十六m 西から一秒に三m あまりで歩き、本人に届くのに二十八秒＝bot は十秒で二の柵の跡に着き、s5d の寄せ〔二秒半待って駆け足〕までも駆けずに待っていた）：
      //   段⑤の頭から竹田勢と後備に駆け足の印（_k10run＝三十m より遠い兵だけ共通の u._catchRun で駆け、二十六m 内で元へ）を付ける（数と強さは同じ）。?k10s5r0=old で前
      if (!/[?&]k10s5r0=old\b/.test(globalThis.location?.search || '')) for (const g of [F.take, F.takeB]) if (g) g._k10run = true;
      // 12/23 23:30 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2117：段⑤の 424秒に本人が竹田永翁の隊の鉄砲七挺に四十秒撃たれ続け一発28・計192で倒れた）：
      //   本人が竹田勢と斬り合う間、後ろの鉄砲七挺（と後備の四挺）が続けて本人を撃ち、刃の相手より弾で倒れていた（任務は竹田勢を本人の刃で討つ段）。
      //   本人に当たる弾だけを五割五分に（共通の g.gunMultPlayer・兵への傷・撃つ数・煙・音は同じ）。?k10s5gm=old で前
      if (!/[?&]k10s5gm=old\b/.test(globalThis.location?.search || '')) for (const g of [F.take, F.takeB]) if (g) g.gunMultPlayer = 0.55;
      F.k5 = rt.stats?.kills || 0;
      if (!K10S5_OLD) for (const u of F.take.units) if (u.name === '竹田永翁') u.heroWaitS = 150;
      // 12/23 05:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0500：段⑤で竹田永翁を味方が本人の百九十m 先で討った＝待つのは本人が八十m 内の時だけ〔heroReach の既定〕で、
      //   本人が堤を離れていると味方がすぐ討ち、任務が本人の手でなく進んだ）：竹田永翁は本人が戦場のどこに居ても百五十秒まで味方のとどめを待つ（刻限の後は今まで通り味方が討つ・数と強さは同じ）。?k10s5r=old で前
      if (!/[?&]k10s5r=old\b/.test(globalThis.location?.search || '')) for (const u of F.take.units) if (u.name === '竹田永翁') u.heroReach = 400;
      // 11/29 07:50 UTC クラウド 鴫野の持ち主（K582 流れ・せっかちの bot --mobile 214〜286秒の72秒「任務札が変わらず敵もいない」）：
      //   竹田永翁の隊は見えない所（本人の西百二十五歩）に立つので二の柵の跡まで三十秒あまりかかり、その間 本人の三十m に敵がいなかった。
      //   段④から二の柵の跡の西四十余歩に詰めて待つ竹田の後備を、使番の下知と共に先に寄せさせる（新しく湧かせない・数は同じ）
      if (live(F.takeB) && F.takeB._wait) { F.takeB._wait = null; this.chase(rt, F.takeB, { x: HOLD.x - 8, z: 0 }); }
      // 11/19 03:20 UTC クラウド持ち主：段⑤の竹田勢は、二の柵の跡より西へ出ていた味方（段④で押し出した新手など）と x 0〜30 で斬り合い、
      //   印の二の柵の跡に立つ本人の前へ来なかった（act bot 03:14 三回とも段⑤の本人の討ち取り0〜4）。西へ出た味方の組は二の柵の跡の東へ戻して受けさせる
      for (const g of rt.army.groups) if (g.team === 0 && g !== F.mine && !g.isPlayerSquad && !g.civ && g.count > 0 && ![F.yasu, F.suda, F.mzN, F.mzS].includes(g)) {
        const c = g.center(); if (!c || c.x > HOLD.x - 6) continue;
        const to = { x: HOLD.x + 6 + Math.random() * 8, z: Math.max(-4, Math.min(4, c.z)) };
        g.order = 'move'; g.dest = to; g.path = null; g.focus = null; g.seekRange = 8;
        g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.anchor = { x: to.x, z: to.z }; q.seekRange = 16; } };
      }
      // 須田・安田の手は二の柵の跡へ戻って踏みとどまり、寄せ返す竹田の隊をそこで受ける（追って西へ出過ぎない）
      for (const [g, dx, z] of [[F.yasu, 3, -2], [F.suda, 19, 2]]) if (live(g)) { g.order = 'move'; g.dest = { x: HOLD.x + dx, z }; g.onArrive = (q) => { q.order = 'attack'; q.anchor = { x: HOLD.x + dx, z }; q.seekRange = 16; }; }
      for (const g of [F.mzN, F.mzS]) { const z = g === F.mzN ? -9 : 9; g.order = 'move'; g.dest = { x: HOLD.x + 18, z }; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: HOLD.x + 18, z }; }; }
      // 榊原康勝の手が東から堤を来る（言った物は本当に来る）
      F.saka = allyGroup(rt, { faction: 'tokugawa', name: '榊原康勝の手', fullStrength: true, fixed: true, anchor: { x: 214 * WD, z: 2 }, facing: -Math.PI / 2, width: 7, aggro: 12, speed: 3.7, noRout: true, formation: 'yari', yariRanks: 3, queue: true },   // K564：将の作り（33ms）を同じコマに重ねず、将も兵と同じく一コマずつ
        sakD(memList([{ type: 'busho', n: 1, o: { name: '榊原康勝', invuln: true, horse: true } }, uS(4), uA(12), uG(4)])));
      // 1/02 03:55 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 描かず ?fawhy=1 三本：★★ 隊列の崩れ 1001〜1078 の頭の一つ＝榊原康勝の手 171・172 組×秒〔attack・yari/M・gl・L8〕）：
      //   根＝着いた所（二の柵の跡の東 26）から要だけ二十m 西の HOLD+6 へ飛ばしていた＝須田（+19）を抜け、安田（+3）と戻した味方（+6〜14）の上へ重なって押し合い、兵が持ち場へ着けなかった。
      //   着いた所のまま二線で構え、二十歩の寄りで竹田勢を受ける（数・強さ・寄る先は同じ・?k0102sk=0 で前）
      const skOld = /[?&]k0102sk=0\b/.test(globalThis.location?.search || '');
      F.saka.order = 'move'; F.saka.dest = { x: HOLD.x + 26, z: 2 }; F.saka.onArrive = (q) => { q.order = 'attack'; q.seekRange = 20; q.anchor = skOld ? { x: HOLD.x + 6, z: 0 } : { x: HOLD.x + 26, z: 2 }; };
      rt.after(14, () => { if (F.step === 5 && !F.riverAid && !F.ending) rt.say('足軽', '東の堤に榊原の「無」の旗！　助けが来るぞ！', 3); });
      // 使番が名を出した堀尾忠晴の手も東の堤を来る（言った物は本当に来る）。景勝が先手を譲らぬので、榊原の後ろで控える。
      //   史実：堀尾・榊原は上杉と共に大和川の中州から今福へ撃ちかけた（b_k09_imafuku.js と同じ）→ 南岸の救援では鉄砲が水原の東に並ぶ
      // 12/28 15:40 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 描かず 1509・1514×2 の★★「隊列の崩れ」702〜722 の頭＝堀尾忠晴の手 118〜173 組×秒〔move・line/M・L8・as0〕。
      //   足跡：堀尾の将の馬が景勝の本陣の幕（HONJIN.x+4・z −14〜−2 の布の壁）の内へ入り、西の布 (304,−3) に当たって 381〜429秒 動けず、隊の要が将を待って止まった）：
      //   東の堤を来る道を z −3（幕の内を通る）から z +5（幕の北の外・堤の道の内）へずらす。行き先・数・強さは同じ。?k10ho=old で前
      F.horio = allyGroup(rt, { faction: 'tokugawa', name: '堀尾忠晴の手', fullStrength: true, fixed: true, anchor: { x: 228 * WD, z: /[?&]k10ho=old\b/.test(globalThis.location?.search || '') ? -3 : 5 }, facing: -Math.PI / 2, width: 6, aggro: 8, speed: 3.6, noRout: true, fire: true, queue: true },
        horD(memList([{ type: 'busho', n: 1, o: { name: '堀尾忠晴', invuln: true, horse: true } }, uS(3), uG(10)])));
      F.horio.order = 'move'; F.horio.dest = { x: HOLD.x + 58, z: -3 }; F.horio.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: HOLD.x + 58, z: -3 }; q.facing = -Math.PI / 2; };
    }
  },

  // 水原の鉄砲の一斉射撃：堤の上の寄せ手が倒れる（煙は堤の左右から）
  volley(rt) {
    const F = rt.flags;
    if (F.ending) return;
    let shots = 0;
    // 堤の左右に開いた水原の鉄砲が、一人ずつ本物の筒で放つ（火と煙は筒先から）
    const foes = [];
    for (const g of [F.wata, F.kimu]) for (const u of g?.units || []) if (fighting(u) && !u.noTarget && u.pos.x > MIZU.x - 64 && u.pos.x < MIZU.x + 6) foes.push(u);
    let k = 0;
    for (const g of [F.mzN, F.mzS]) for (const u of g.units) {
      if (!fighting(u) || u.sidearm || u.type !== 'gun' || !foes.length) continue;
      // 移動中の筒を一斉射に数えず、堤の左右へ開いた射列から放つ。
      const shoulder = g === F.mzN ? -9 : 9;
      if (Math.abs(u.pos.x - (MIZU.x + 2)) > 12 || Math.abs(u.pos.z - shoulder) > 5) continue;
      const t = foes[k++ % foes.length];
      u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
      if (this.commandShot(rt, u, t)) shots++;
    }
    // 不発・弾切れ・射程外では、一斉射の達成や見せかけの損害を与えない。
    if (!shots) return;
    F.shot++; F.lastVolley = rt.t;
    rt.say('水原親憲', '放て！', 2);
    sfx('volley', 0.9);
    rt.army.play('volley', MIZU, 1.6);
    // 火・煙・損害は fireGun の筒先と実弾に任せる。命中前に別口で兵を倒さない。
    for (const g of [F.wata, F.kimu]) if (live(g)) g.morale -= 15;
    if (F.shot === 2) rt.say('足軽', '堤の左右から、水原の鉄砲が続けて火を吹いた！', 3);
  },

  // 下知による実射だけは取り置きの弾を使う。
  commandShot(rt, u, target) {
    // 装填・転倒・ひるみ中は筒を構えられない。次の合図まで実際の込め直しを待つ。
    if (!fighting(u) || u.noTarget || u.downed || u.reload || u.atk || u.swing || u.bind
      || u.stagger > 0 || u.pinT > rt.army.time) return false;
    // 不発でも弾は減る。最後の一発を使い切る前に後続の弾薬を受け取り、
    // 脇差へ持ち替えて川越しの救援が止まるのを防ぐ。発砲の成否は実射で判定する。
    if (u.gunAmmo <= 1) {
      u.gunAmmo = 6;
      if (!rt.flags.ammoSupplied) {
        rt.flags.ammoSupplied = true;
        rt.say('水原親憲', '後続の弾薬を受け取れ。筒を捨てるな、装填を続けよ！', 3);
      }
    }
    rt.flags.commandedShot = true;
    const ammo = u.gunAmmo ?? 20;
    try {
      const fired = rt.army.fireGun(u, target);
      // 不発でも火薬と弾を使った筒は込め直す。遮蔽物などで放てなかった筒はそのまま。
      if (fired || u.gunAmmo < ammo) rt.army.startReload(u);
      return fired;
    }
    finally { rt.flags.commandedShot = false; }
  },
  // 退き口へ着いた時、以前の行軍の到着処理で持ち場へ戻さない。
  retreat(g, to) {
    if (g.routed || g.order === 'flee') return;
    g.onArrive = null; g.focus = null; g.path = null;
    g.keepMoveOrder = false; g.marching = false;
    g.order = 'retreat'; g.dest = to; g.aggro = 0; g.noRout = false;
    // 城へ引く下知の後は、近くの敵への加勢や射撃へ戻らない。
    g.retreatOnly = true; g.fire = false;
    for (const u of g.units) if (u.alive) {
      u.target = null; u.moveTo = null; u.atk = null; u.swing = null; u.bind = null;
      u.charging = false; u.aiT = 0;
    }
  },
  // 手本：battle_refs/k09_imafuku.md の大阪市・今福の戦い。北岸の佐竹を南岸から救う。
  riverAid(rt) {
    const F = rt.flags;
    F.riverAid = true; F.riverShots = 0; F.riverSecured = false; F.riverSecuredT = null;
    F.riverT0 = rt.t; F.riverK0 = rt.stats?.kills || 0;   // 12/12 クラウド 鴫野の持ち主：北岸で本人が戦った時の締め（下の update）
    // 手勢も本人と南岸へ移る。堤へ戻す補正が残ると、泥田で往復して救援に付いて来られない。
    F.mine.riverAid = true;
    for (const g of F.foes) if (live(g)) this.retreat(g, EXIT_W);
    // 既に前線へ出た新手も下知に従う。待つ備だけを畳むと残兵が射列を追う。
    for (const g of rt.army.groups) if (g.team === 1 && g.isReserveTpl && !g._far && live(g)) this.retreat(g, EXIT_W);
    // 堤の押し返しは済んだ。三隊を前後に分け、同じ守備位置へ重ねない。
    for (const [g, dx] of [[F.suda, 6], [F.yasu, 24], [F.saka, 42]]) if (live(g)) {
      g.onArrive = null; g.dest = null; g.focus = null;
      // 槍衾は七列以内にして、堤の端へ持ち場が押し潰されるのを防ぐ。
      g.formation = 'yari'; g.yariRanks = Math.max(2, Math.ceil(g.initial / 7));
      g.facing = -Math.PI / 2;
      g.order = 'hold'; g.anchor = { x: HOLD.x + dx, z: 0 }; g.seekRange = 16; g.aggro = 10;
    }
    // 個々の逃走は隊の dest を使わない。北へ逃げ続けて救援完了を妨げないよう、北岸を西へ退く道を渡す。
    // K712（11/28 クラウド 鴫野の持ち主）：寄せ手と後藤の手は本人の 94〜107m に急に湧いていた→本人の 120m 内なら 125m 先の見えない所に立て、持ち場へ駆けさせる
    const farOf = (p) => { const P = rt.player?.u?.pos; if (P && Math.hypot(p.x - P.x, p.z - P.z) < 120) { const q = k712FarSpot(rt, p); if (q) return q; } return p; };
    const rfAt = farOf({ x: 48 * WD, z: -100 }), gbAt = farOf({ x: 58 * WD, z: -112 });
    // K564（11/28 クラウド 鴫野の持ち主）：この段は寄せ手・後藤・佐竹・南岸の足軽・後続の筒の五組 74人を一コマで作っていた。
    //   救援の締め（riverFoe.units を数える）に要る寄せ手と崩れる南岸の足軽だけすぐ作り、崩れない残りの三組は一コマ二人ずつ（queue・数と並びは同じ）
    F.riverFoe = enemyGroup(rt, { faction: 'toyotomi', name: '今福の寄せ手', fixed: true, anchor: rfAt, width: 10, facing: Math.PI / 2, order: 'hold', noRout: true, fire: true,
      fleeDir: { x: -1, z: 0 }, fleePath: [[-236 * WD, -100]] }, toyD([uS(2), uA(12), uG(6)]));   // 11/18 クラウド ③：八人と四挺では対岸が三対九の小競り合いに見えた（川へ駆ける時に画面の先が空）
    F.foes.push(F.riverFoe); F.riverFoe.riverAid = true;
    this.chase(rt, F.riverFoe, { x: 76 * WD, z: -100 });
    //   11/18 クラウド持ち主 ③：南岸へ駆ける間（200秒）本人の30〜60m の敵が9〜17人と薄い。今福では木村重成を後藤基次が助けに来た（史実）→
    //   後藤基次の手を寄せ手の後ろ（北岸の奥）に二線として控えさせる。川越しには撃たず（救援の長さを変えない）、寄せ手が崩れたら共に西へ退く。
    F.gotoB = enemyGroup(rt, { faction: 'toyotomi', name: '後藤基次の手', fixed: true, anchor: gbAt, width: 8, facing: Math.PI / 2, order: 'hold', noRout: true, fire: false,
      seekRange: 6, aggro: 2, fleeDir: { x: -1, z: 0 }, fleePath: [[-236 * WD, -112]], queue: 'rest' }, toyD(memList([uS(3), uA(18)])));   // 11/28 21:50 K564：記憶の少ない携帯だけ二線の後藤の手を予算の割合に（mem=4 の180秒の山 244）
    F.gotoB.riverAid = true;
    if (gbAt.x !== 58 || gbAt.z !== -112) {
      F.gotoB.order = 'move'; F.gotoB.dest = { x: 58 * WD, z: -112 }; F.gotoB.speed = 4.4;
      F.gotoB.onArrive = (q) => { if (q.order !== 'move') return; q.order = 'hold'; q.anchor = { x: 58 * WD, z: -112 }; q.facing = Math.PI / 2; };
    }
    //   佐竹は侍四と槍十二。押されても救援の前に討ち尽くされない（defMult。前は六人が二人・零人になり『佐竹を救え』の相手が消えた）
    F.satake = allyGroup(rt, { faction: 'satake', name: '今福の佐竹勢', fixed: true, anchor: { x: 76 * WD, z: -100 }, width: 9, order: 'hold', noRout: true, defMult: 2.2, queue: 'rest' },
      memList([{ type: 'samurai', n: 4, o: { flag: 'satake', armor: 0x24221f } }, { type: 'ashigaru', n: 12, o: { flag: 'satake', armor: 0x24221f } }], 1));   // 11/29 K564：記憶の少ない携帯だけ予算の割合（3GB 十六→十二）。パソコンは今まで通り
    F.satake.riverAid = true;
    // 南岸への六十八歩を一人で野を歩かせない（司令塔 11/18：200秒が一騎だけで敵味方なし）。
    //   堤の西の田から豊臣の足軽の一手が南岸の射場を塞ぎに出て、途中で本人と斬り合う
    F.riverCut = this.foe(rt, '南岸へ回る豊臣の足軽', { x: -14 * WD, z: -40 }, [uS(2), uA(7)], { chase: { x: RIVER.x - 2, z: -38 }, width: 4, morale: 90, far: true });   // 崩れの数えが要る組（noRout 無し）なので queue にしない（空の組が崩れ扱いになる）
    F.riverCut.riverAid = true; F.riverCut.noRout = false;
    // 救援前に佐竹だけで押し返さず、北岸で押されて下がる姿を見せる。
    F.satake.order = 'retreat'; F.satake.dest = { x: 88 * WD, z: -100 }; F.satake.fire = false;
    //   下がり切ったら西へ向き直って踏みとどまる（退くのまま立ち尽くした・act bot 11/18 の止まり）。押し返しの後に着いた時は上書きしない
    F.satake.onArrive = (q) => { if (q.order !== 'retreat') return; q.order = 'hold'; q.anchor = { x: 88 * WD, z: -100 }; q.facing = -Math.PI / 2; q.seekRange = 10; };
    //   11/18 15:10 クラウド持ち主：堀尾の手がまだ東の堤を歩いている間に南岸へ回すと、堤の外の田 (155,-29) で八人が一点に重なって止まった（act bot 391秒）→ 榊原の後ろに着いて控えた後だけ回す
    for (const [g, dx] of [[F.mzN, -6], [F.mzS, 6], ...(live(F.horio) && F.horio.order === 'hold' ? [[F.horio, 13]] : [])]) {
      g.riverAid = true; g.fire = false; g.order = 'move'; g.dest = { x: RIVER.x + dx, z: RIVER.z };
      if (!K1228RH_OFF) g.speed = Math.max(g.speed || 0, 5.2);   // K1228RH：本人が南岸に着いて筒を六十秒待った（せっかち 0807-2 515秒）
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: RIVER.x + dx, z: RIVER.z }; q.facing = Math.PI; };
      g.gunReportSound = 'playerGun';
    }
    //   11/18 21:00 UTC クラウド持ち主：堤の斬り合いで水原の筒は討たれるか脇差へ持ち替え（act bot 4回とも撃てる筒0）、川越しの斉射が一度も出なかった。
    //   後続の筒衆八挺（本物の兵）が東の堤から南岸の射場へ来る
    F.mzR = allyGroup(rt, { faction: 'uesugi', name: '水原の後続の鉄砲', fullStrength: true, noEngage: true, fixed: true, anchor: { x: 124 * WD, z: -4 }, facing: -Math.PI / 2, width: 4, aggro: 2, speed: 3.8, order: 'move', noRout: true, fire: false, queue: 'rest' },
      ueD(memList([uG(8)], 1)));   // 11/29 K564：記憶の少ない携帯だけ予算の割合（3GB 八→六）
    F.mzR.riverAid = true; F.mzR.dest = { x: RIVER.x, z: RIVER.z + 3 }; if (!K1228RH_OFF) F.mzR.speed = 5.2; F.mzR.gunReportSound = 'playerGun';
    F.mzR.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: RIVER.x, z: RIVER.z + 3 }; q.facing = Math.PI; };
    rt.banner('今福から救援の求め', '大和川の北岸で佐竹勢が押されている');
    rt.say('水原親憲', '南岸へ来い！　攻めの合図で川越しに放ち、佐竹殿を救うぞ', 5);
  },
  attackAction(rt) {
    const F = rt.flags;
    if (rt.over || !rt.player.u.alive || rt.player.u.gone || !F.riverAid || F.ending || dist(rt.player.u.pos, RIVER) > 14) return false;
    // 先に味方が寄せ手を退けた場合も、本人が南岸へ来て合図し、安全を確かめて締める。
    // 空の対岸に架空の発砲数は足さず、何もしないままの達成にも変えない。
    // 救援の終了判定と同じく、手傷で離脱した者や倒れる途中の者は戦力に数えない。
    // 全員が手傷だと live は真のままになり、撃てる相手もいないので合図しても終われなかった。
    const targets = F.riverFoe.units.filter(fighting);
    F.riverCommandT ??= rt.t;
    if (!targets.length) {
      F.riverSecured = true;
      // 三度の斉射より先に全員が逃げた場合も、本人が確かめた時から退きを待つ。
      // 合図の連打で待ち始めを更新しない。
      F.riverSecuredT ??= rt.t;
      return true;
    }
    this.riverFire(rt);
    return true;
  },
  // 川越しの斉射（本人の合図か、本人が南岸の八十歩内へ来た時に水原が自ら）。
  //   11/18 20:50 UTC クラウド持ち主：act bot 852秒＝本人は堤の上で寄せ手と斬り合い南岸の十四歩へ入らず、斉射が一度も出ないまま段⑤が三百九十秒続いた
  riverFire(rt) {
    const F = rt.flags;
    // 三度の斉射で退却を始めた後は、逃げる寄せ手へ撃ち続けない。
    if (F.riverShots >= 3) return;
    if (rt.t < (F.riverNext || 0)) return;
    const targets = F.riverFoe.units.filter(fighting);
    if (!targets.length) return;
    // 倒れる途中や手傷で狙えない者へ全員が撃ち続けると、残る寄せ手への実射が止まる。
    const aimable = targets.filter((u) => !u.noTarget);
    let shots = 0, attempted = false, aimIndex = 0;
    // 12/28 T14（K582「本人が堤の南に四十秒立つ」の根）：二度目で十三挺が皆放ち、込め直し（十五〜二十五秒）が済むまで三度目が出なかった → 射場の筒の半分ずつ放ち、七秒ごとに間を空けず続ける
    let half = 99;
    if (!K582VO_OFF) { let n = 0; for (const g of [F.mzN, F.mzS, F.horio, F.mzR]) if (g) for (const u of g.units) if (fighting(u) && !u.sidearm && u.type === 'gun' && dist(u.pos, RIVER) <= 18) n++; half = Math.max(2, Math.ceil(n / 2)); }
    volley:
    for (const g of [F.mzN, F.mzS, F.horio, F.mzR].filter(Boolean)) for (const u of g.units) {
      if (!fighting(u) || u.sidearm || u.type !== 'gun' || dist(u.pos, RIVER) > 18 || !aimable.length) continue;
      // 射程外の一人への不発で、全員が同じ相手を狙い続けない。
      // 実射と同じ百歩の内から選び、放てなかった時も次の相手へ回す。
      let target = null;
      for (let i = 0; i < aimable.length; i++) {
        const candidate = aimable[aimIndex++ % aimable.length];
        if (dist(u.pos, candidate.pos) <= 100) { target = candidate; break; }
      }
      if (!target) continue;
      u.heading = Math.atan2(target.pos.x - u.pos.x, target.pos.z - u.pos.z);
      attempted = true;
      if (this.commandShot(rt, u, target) && ++shots >= half) break volley;
    }
    // 不発でも装填し直す。成功時だけ待たせると、連打で毎コマ弾を失う。
    if (attempted) F.riverNext = rt.t + 7;
    // 射手がまだ着かない間も毎コマ全員を探さず、一秒後に再確認する。
    else F.riverNext = rt.t + 1;
    if (shots) {
      F.riverShots++;
      sfx('playerGun', 1);
      // 三度の実射の後、寄せ手が崩れて佐竹が押し返す。
      if (F.riverShots === 3) {
        F.riverRetreatT = rt.t;
        this.retreat(F.riverFoe, { x: -236 * WD, z: -100 });
        for (const u of F.riverFoe.units) if (u.alive) u.fleeing = true;
        if (live(F.gotoB)) this.retreat(F.gotoB, { x: -236 * WD, z: -112 });
        F.satake.order = 'attack'; F.satake.anchor = { x: 48 * WD, z: -100 }; F.satake.seekRange = 60; F.satake.fire = true;
        rt.say('佐竹の使番', '川越しの鉄砲が効いた！　佐竹の先手が押し返したぞ', 4);
      }
    }
  },

  // 奪った柵の桐の旗を倒し、上杉の竹に雀を立てる（k は柵の番号まで）
  takeFlags(rt, k) {
    for (const f of rt.flags.flagsAt || []) if (f.k <= k) { f.toy.visible = false; f.ue.visible = true; }
  },

  win(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || !rt.player.u.alive || rt.player.u.gone) return;
    F.ending = true;
    rt.objDone('s5');
    rt.tracker.main = true;
    rt.player.u.invuln = true;
    for (const g of F.foes) if (live(g)) { this.retreat(g, { x: EXIT_W.x, z: g.riverAid ? -100 : EXIT_W.z }); g.speed = 4.2; }
    sfx('horagai', 0.8);
    rt.award((t) => { t.main = true; t.special = { label: '鴫野の堤を守り抜き、豊臣勢を城へ退けた', pts: 20 }; }, '鴫野の堤を守り抜いた');
    rt.banner('鴫野、上杉の勝ち', '大野治長の隊は城へ退いた');
    rt.after(1.2, () => rt.say('大野治長', '堤は取れなんだ……城へ引け。退き鐘を打て', 3.4));
    const A = this.talk.after;
    rt.after(5, () => rt.say(A[0][0], A[0][1], 3.4));
    rt.after(9, () => rt.say('家康の使番', '大御所様は上杉殿の返答をお聞きになり、重ねてのお下知は無かった由', 3.8));
    rt.after(13.5, () => rt.say(A[1][0], A[1][1], 4));
    rt.after(3, () => rt.army.celebrate(0));
    rt.finish({ scriptedEnd: true }, uesugi.ending(rt));   // 家康「上杉はやはり上杉よ」（k10/uesugi.js）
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
    // 討死の余韻中も共通の戦場更新は続く。救援の達成で敗北を勝利へ上書きしない。
    if (rt.over || F.ending || !F.step || !rt.player.u.alive || rt.player.u.gone) return;
    const P = rt.player.u;
    k10DpOn = F.k652m === 'on';
    shigiMemCap(rt, dt);
    // 続きの段では元の救援を再判定せず、続きの段の進行に任せる。
    //   12/05 07:25 クラウド 鴫野の持ち主（歴史好きの bot --mobile 0705 480秒「水原の後続の鉄砲[attack]6 が止まったまま」）：
    //   続きの段に入ると下の『後続の筒は射場を離れない』の hold 戻しが走らず、斬り込まない筒衆（noEngage）が attack のまま的も無く立った
    //   → 続きの段でも、的の無い後続の筒は今いる所で構えて控える（hold・西向き。数・強さは変えない）
    //   同 07:25（歴史好き 0716 375秒「水原の鉄砲（南）[attack]8 止まったまま」）：南岸の射場の水原の二組も同じ → 三組とも（一秒ごとに数える）
    //   12/05 08:20 クラウド 鴫野の一時間の持ち主（歴史好き 0750・0803 三本「上杉の後備え 北一・北二・南一・南二 が一人ずつ [attack] のまま止まる★★」340〜575秒）：
    //   布陣の表の後備え（持ち場に縛る stay・fixed の組）が討たれて一人・二人になると、攻めの下知のまま持ち場の跡に縛られ、二十五歩内の敵にも寄らない
    //   → 一秒ごとに、二人以下の後備えの組は縛りを解き、二十五歩内の敵がいれば近い一人へ斬りかからせる（いなければその場で構えて控える）。数・強さは変えない
    if (rt.t - (F.rearLoneT || 0) >= 1) {
      F.rearLoneT = rt.t;
      // 12/26 23:35 UTC クラウド 鴫野の一時間の持ち主（足跡 prototype/tools/_shig_tamawari.mjs：続きの段「田の畦を回る組」で、本人の働きが足りない時に共通の K1489 が
      //   寄せ直す「田を回る槍組 残り」六人が、出所の堤 (10,3) に hold のまま一列に立ち、本人が五十m 先で本隊と斬り合う 645〜694秒の五十秒動かなかった）：
      //   続きの段の間、敵の「〜残り」の組が斬り合わずに hold で六秒立てば、本人の所へ寄せる（数・強さ・速さは同じ・?k1226rh=0 で前）
      if (F.k652m === 'on' && !/[?&]k1226rh=0\b/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.units || !/ 残り$/.test(g.name || '') || g.routed || g.retreatOnly || g.order !== 'hold') { if (g) g._k10rhT = null; continue; }
        const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        if (!us.length || us.some((u) => u.atk || u.target?.alive)) { g._k10rhT = null; continue; }
        const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
        if (d < 25 || d > 120) { g._k10rhT = null; continue; }
        if (rt.t - (g._k10rhT ??= rt.t) < 6) continue;
        g._k10rhT = null; g.onArrive = null; g.path = null; g.keepMoveOrder = false; g.marching = false;
        g.order = 'move'; g.dest = { x: P.pos.x, z: P.pos.z }; g.seekRange = 40; g.aggro = 16;
        g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
      }
      // 12/27 00:35 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_tamawari の写し：続きの段「田の畦を回る組」で組頭の二人だけが田の奥 (−73,66) に立ち、
      //   残り九人は堤の上 (−37,4〜12) に出て、二人は六十m 離れたまま遅れて一人ずつ寄った＝ちょびちょび寄せ。元は共通の出所の選び（組頭は hideFrom の田の所・
      //   残りは堤の縛り clampFrom の所）の分かれ）：続きの段の間、敵の組で組の真ん中から三十m より離れた者は、今の所も組の真ん中の後ろの席も
      //   画面の枠の外の時だけ組の後ろへ置く（映っている兵は動かさない・消さない・数・強さ・寄せる先は同じ・?k1227gl=0 で前）
      if (F.k652m === 'on' && !K1227GL_OFF) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.units || g._dpFill || g.routed || g.retreatOnly || g.isStruct) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        if (us.length < 4) continue;
        const xs = us.map((u) => u.pos.x).sort((a, b) => a - b), zs = us.map((u) => u.pos.z).sort((a, b) => a - b);
        const cx = xs[us.length >> 1], cz = zs[us.length >> 1];
        const bx = cx - P.pos.x, bz = cz - P.pos.z, bl = Math.hypot(bx, bz) || 1;
        const tx = cx + bx / bl * 4, tz = Math.abs(cz) <= 10 ? Math.max(-6, Math.min(6, cz + bz / bl * 4)) : cz + bz / bl * 4;
        if (rt.world?.walkable?.(tx, tz) === false) continue;
        for (const u of us) {
          if (Math.hypot(u.pos.x - cx, u.pos.z - cz) < 30 || u.atk || u.target?.alive) continue;
          if (!(u.camHidden || u.mesh?.visible === false) || inFrameSpot(rt, u.pos.x, u.pos.z, 3) || inFrameSpot(rt, tx, tz, 3)) continue;
          u.pos.x = tx + (Math.random() - 0.5) * 3; u.pos.z = tz + (Math.random() - 0.5) * 3; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
          u._cpx = u.pos.x; u._cpz = u.pos.z; u.warpedOnce = true; u._groundReturn = null; if (u.mesh) u.mesh.position.copy(u.pos);
          F._glN = (F._glN || 0) + 1;
        }
      }
      // 12/26 14:10 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1302-2 ★★「537秒 丹羽長重の後詰 南 一 六人が (−2,−9) で一点に重なる〔hold・遠い兵 5〕」・815秒 南 二も (12,−8)）：
      //   足跡 _shig_niwa＝布陣の表の後詰は共通の全力（all_out.js frontSpread）で八十秒から前へ出され、本人から遠い間は持ち場の留め（fujin_leash.js）が
      //   hold のまま構える所（anchor）を一秒ごとに動かす。遠い兵（qualityAbstract）は hold だと重なりを解かない（army_move.js K1223EH は _sepHold の組だけ）ので、
      //   堤の肩に押し戻された六人が一点に重なったまま立った → 表の味方の組（_fjR）は hold でも遠い兵の重なりを解く（天王寺 K1225HS と同じ口・数・強さ・号令は同じ）。?k1226sh=0 で前
      if (!K1226SH_OFF) for (const g of F._fj || rt.army.groups) if (g && g.team === 0 && g._fjR && !g._sepHold) g._sepHold = true;
      for (const g of rt.army.groups) {
        //   12/05 08:30 同（歴史好き 0803-2「540秒 味方の新手[attack]7 が (30,2) で止まったまま」）：続きの段の加勢の新手も的の無いまま攻めで立つ → 同じ手（人数は問わない）
        const fresh = F.k652m === 'on' && g.name === '味方の新手';
        //   12/23 10:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1048-2「味方の新手」一人の組が (26,-8) で move・行き先に着いたまま 622〜743秒立つ★）：
        //   続きの段の新手が行き先に着いても move のまま立つ時は、攻めと同じく六十歩内の敵へ寄せ、いなければその場で構えて控える。?k10fm=old で前
        const fm = fresh && g.order === 'move' && !/[?&]k10fm=old\b/.test(globalThis.location?.search || '') && (!g.dest || (() => { const c = g.center(); return Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 4; })());
        if (g.team !== 0 || !g.units || !(fresh || g.name?.includes('後備え')) || g.order !== 'attack' && !fm) continue;
        const us = g.units.filter((u) => u.alive && !u.gone);
        if (!us.length || !fresh && us.length > 2 || us.some((u) => u.atk || u.target?.alive)) continue;
        const e = rt.army.nearestEnemy(us[0], fresh ? 60 : 25, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
        if (fresh && !e && !fm) continue;   // 新手は六十歩内に敵がいる時だけ寄せる（いなければ今の下知のまま）
        if (!fresh) { g.stay = false; g.fixed = false; }
        if (e) { for (const u of us) { u.target = e; u.aiT = 0; } }
        else { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.focus = null; g.dest = null; g.facing = -Math.PI / 2; }
      }
    }
    if (F.k652m === 'on') {
      if (rt.t - (F.mzHoldT || 0) >= 1) {
        F.mzHoldT = rt.t;
        // 救援後も射場への行軍が残ると、堤の肩で詰まった隊が続きの段じゅう動けない。
        // 救援は既に済んでいるので、戦っていなければ今いる場所で控える。
        for (const R of [F.mzR, F.mzN, F.mzS]) if (live(R) && (R.order === 'attack' || R.order === 'move') && !R.units.some((u) => u.alive && (u.target || u.atk))) {
          const c = R.center(); R.order = 'hold'; R.anchor = { x: c.x, z: c.z }; R.focus = null; R.dest = null; R._rcFight = null; R.facing = -Math.PI / 2;
        }
      }
      mineFollow(rt, F, P, dt);
      return;
    }
    if ((F.huntT = (F.huntT || 0) - dt) <= 0) { F.huntT = 0.5; huntPlayer(rt, F); s1Wait(rt, F); allyTired(rt, F); }
    // 11/19 16:05 UTC k365-cloud-42（中学生 bot 足跡）：段②は柵の口で気力が2〜5に尽き、本人が「避」で下がり、敵が十歩内にいても斬り込めない（段②で討3〜5）。
    //   佐和山の k07Breath と同じ形：段②の間に二度まで、気力が三割半を切り八歩内に敵がいなければ息を整えた事にして気力を満たす（二十五秒空ける）。敵の数と強さは同じ
    if (F.step !== F.sgBreathStep) { F.sgBreathStep = F.step; F.sgBreath = 0; }
    if (F.step === 2 && (F.sgBreath || 0) < 2 && rt.t > (F.sgBreathT || 0) && rt.player?.maxSta && rt.player.sta < rt.player.maxSta * 0.35) {
      const pu = rt.player.u, near = pu && rt.army.units.some((u) => u.alive && u.team !== pu.team && !u.fleeing && Math.abs(u.pos.x - pu.pos.x) < 8 && Math.abs(u.pos.z - pu.pos.z) < 8);
      if (pu && !near) { F.sgBreath = (F.sgBreath || 0) + 1; F.sgBreathT = rt.t + 25; rt.player.sta = rt.player.maxSta; }
    }
    // 11/19 02:00 UTC クラウド持ち主（21:25 の未①「受けた傷が三回中二回で0・重く斬り合いたい」）：act bot 三回とも侍から受けた傷0（騎馬の一太刀24だけ）。
    //   向けた組の外の豊臣方の侍・武将も本人の軽い突きで振りを止められる。雑賀・根来と同じく敵の侍と武将みなに共通の u.poiseVsP（兵の数と強さは変えない）
    if (rt.t >= (F._poiseAt || 0)) {
      F._poiseAt = rt.t + 1;
      for (const g of rt.army.groups) if (g.team !== P.team && !g.civ) for (const u of g.units || []) if (!u.poiseVsP && (u.type === 'samurai' || u.type === 'busho')) u.poiseVsP = true;
    }
    if ((P.swing || P.atk || rt.army.time - (P.gunShotAt ?? -100) < 1) && F.foes.some((g) => g.units.some((u) => u.alive && !u.gone && dist(u.pos, P.pos) < 12))) F['playerFight' + F.step] = true;
    mineFollow(rt, F, P, dt);
    sudaCatch(rt, F, P, dt);
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 12/28 08:07 UTC クラウド 鴫野の一時間の持ち主（K1228RK・せっかち bot の段②の倒れ 18733・18796 の根）：足跡（queueSpawn の見張り 0805）で
    //   井上頼次の組（作り＝将一人と近習）が開戦の遠い眠らせ（fujin_place sleepFarFor）で眠った分を、四十一秒に共通の起こし（real_focus.js wakeSlept）が
    //   足軽七人として井楼の下へ戻し 3→10 人。須田の先手は本人の二十五〜三十m 後ろで、段②の頭に一人で着いた本人は十人の近習に九秒で倒れた（五本に四本）。
    //   打って出る（inoSally）までは、井上の組が作りの三人を保つ間だけ眠らせた分を起こさない（遠く画面の外で既に外れた兵＝映る兵は消さない・強さ・鉄砲衆は同じ・?k1228rk=0 で前）
    if (!K1228RK_OFF && !F.inoSally && F.inoG?._rfBank?.n && F.inoG.units.filter((u) => u.alive && !u.gone).length >= 3) { F.inoG._rfBank = null; F.inoG._wkSlept = false; }
    // 共通の新手は幅十八の横隊。堤へ一律に押し戻すと端の兵が同じ一点へ
    // 集まるので、堤に沿う五列の縦隊にし、持ち場も中央へ置く。
    for (const g of rt.army.groups) if (g.isReserveTpl && !g._far && !g.riverAid && g.count > 0) {
      g.formation = 'yari'; g.yariRanks = Math.max(2, Math.ceil(g.initial / 5));
      g.width = 7; g.facing = g.team === 1 ? Math.PI / 2 : -Math.PI / 2;
      g.anchor.z = 0;
      if (g.dest) g.dest.z = 0;
    }
    // 味方が先に必要な六割を退けた時は、本人が持ち場へ来て攻めの操作で確保を確認する。
    // 討死しない敵将や残兵の全滅を待つと、戦果が足りても参戦を確認できず止まる。
    // 立って待つだけでは進めず、各段の達成判定と同じ戦果を使う。
    const cleared = stageCleared(F);
    // 打ち止めだけでは、既に前を埋めた新手は残る。城へ退く下知で射撃と追跡も解く。
    // 主目標の隊はここでは退かせず、段の本来の達成条件を保つ。
    if (cleared) for (const g of rt.army.groups) {
      if (g.team === 1 && g.isReserveTpl && !g._far && !g.retreatOnly && live(g)) this.retreat(g, EXIT_W);
    }
    if (cleared && (P.swing || P.atk || rt.army.time - (P.gunShotAt ?? -100) < 1)) {
      const pin = this.missionPin(rt);
      if (pin && dist(P.pos, pin) < 22) F['playerFight' + F.step] = true;
    }
    // 退いた敵は遠く離れたら去らせる（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      for (const g of F.foes) for (const u of g.units) if (u.alive && !u.gone && (u.fleeing || g.order === 'retreat') && u.pos.x < -150 * WD && dist(u.pos, P.pos) > 70) rt.army.despawn(u);
      // 崩れて名の無い組に分かれた敵の残りは、目の届かない所で去らせる（味方の隊が泥田へ追い回さない・九4）
      for (const g of rt.army.groups) if (g.team === 1 && !g._fjR && !F.foes.includes(g) && !g.isStruct && g.units.every((u) => !u.alive || u.gone || u.isStruct || (u.fleeing || g.order === 'retreat' || g.order === 'flee') && dist(u.pos, P.pos) > 45)) for (const u of g.units) if (u.alive && !u.gone && !u.isStruct) rt.army.despawn(u);
      // 大野治長は西の奥で旗本に囲まれて動かない（総大将は前に出ない・一2）
      const O = F.oono;
      // 12/19 06:05 UTC クラウド 鴫野の持ち主（act bot 0537 で630秒に本人が東の端 (388,5) で大野治長の旗本に倒された・足跡 _shig_oono.mjs）：
      //   旗本は段③の頭から号令 move のまま持ち場（x −198）の先へ送られ続け、段⑤に上杉の列を抜けて東へ（持ち場 x 98・芯 x 58）。上の戻しは move を外していた
      //   → 持ち場（OONO）の二十m より先への move も戻す（西の奥から出る最初の寄せは今まで通り・?k10oo=old で前）
      const oMove = O && O.order === 'move' && (K10OO_OLD || !((O.dest || O.anchor) && dist(O.dest || O.anchor, OONO) > 20));
      if (live(O) && (O.order !== 'hold' || dist(O.center(), OONO) > 8) && !oMove && O.order !== 'retreat') { O.order = 'hold'; O.anchor = { x: OONO.x, z: OONO.z }; O.seekRange = 8; O.aggro = 4; }
    }
    if (F.step === 1) {
      // 一の柵を奪って二の柵へ進む時点で旗も替える。両方の攻略が済むまで敵旗を残さない。
      for (let i = 0; i < 2; i++) {
        const k = i + 1, g = i === 0 ? F.g1 : F.g2;
        if (F['fenceTaken' + k] || F.w1N[i] - aliveN(g) < Math.round(F.w1N[i] * 0.6)) continue;
        F['fenceTaken' + k] = true;
        fenceDown(rt, i === 0 ? F.fence1 : F.fence2);
        for (const f of F.flagsAt || []) if (f.k === k) { f.toy.visible = false; f.ue.visible = true; }
      }
      // 二つの柵をそれぞれ押し返す。一方の全滅だけで、もう一方の柵まで破った扱いにしない。
      const repelled = [F.g1, F.g2].every((g, i) => F.w1N[i] - aliveN(g) >= Math.round(F.w1N[i] * 0.6));
      // 11/18 22:10 UTC クラウド持ち主（act bot 段① 44秒・本人の討ち取り1）：柵の六割が討たれても、本人が三人討つか七十秒たつか柵の守りが尽きるまで段を留める
      const mine1 = (rt.stats?.kills || 0) - (F.k1 || 0);
      //   12/13 00:25 同：柵の守りを本人でない刃に固くした後は守りが残るので、斬り合う本人には七十→百秒まで段を留める（act bot 0024 で七十秒ちょうど討2）
      //   柵へ寄らずに居る人（斬り合いの印が立たない）も、味方が二つの柵を奪って百二十秒たてば次へ（段①のまま止まらない）
      // 守兵が柵に詰まって残っても、本人が戦って柵まで押し込んだ後は先手が残りを退ける。
      const fenceStuck = rt.t - F.stepT >= 180 && F.playerFight1 && Math.hypot(P.pos.x - F2, P.pos.z) < 22;
      if (fenceStuck) for (const g of [F.g1, F.g2]) if (live(g)) this.retreat(g, EXIT_W);
      // ⑰の十（12/25・?k1225h2=0 で前）：本人が槍を合わせていなければ百二十秒の刻では進めない。柵の守りが一人も残っていなければ進む
      const wiped = !K1225H2 || [F.g1, F.g2].every((g) => g.units.every((u) => !u.alive || u.gone));
      if (fenceStuck || repelled && (F.playerFight1 && (mine1 >= 3 || rt.t - F.stepT > (/k10at=old/.test(globalThis.location?.search || '') ? 70 : 100) || !live(F.g1) && !live(F.g2)) || rt.t - F.stepT > 120 && wiped)) this.toStep(rt, 2);
    } else if (F.step === 2) {
      // 来援の先手は三の柵の西で待つ（井上の討死までは寄せない）
      for (const g of [F.wata, F.kimu]) if (live(g) && g._wait && g.order === 'attack') { g.order = 'hold'; g.anchor = { x: g._wait.x, z: g._wait.z }; g.seekRange = 3; g.aggro = 2; }
      if (live(F.ino) && F.ino.order !== 'hold') { F.ino.order = 'hold'; F.ino.anchor = { x: INOUE.x, z: 0 }; }
      if (!F.inoSally && live(F.inoG) && (F.inoG.order !== 'hold' || F.inoG.anchor?.x !== INO_POST.x || F.inoG.anchor?.z !== INO_POST.z)) { F.inoG.order = 'hold'; F.inoG.anchor = { x: INO_POST.x, z: INO_POST.z }; }
      //   12/05 11:25 UTC クラウド 鴫野の一時間の持ち主（huntPlayer から井上の組を外した後の足跡 _shig_f2probe.mjs）：井上は井楼の下に残ったが、
      //   近習の侍が一度取った相手を追って堤を東へ五十歩（x40〜57）まで出て、本人がそれを井上と取り違えて東へ引き返した（百一〜百二十秒）
      //   → 打って出るまでは、井楼の下から十四歩を越えた井上の組の者は相手を放して持ち場へ戻る（数・強さは変えない）
      if (!F.inoSally && live(F.inoG)) for (const u of F.inoG.units) {
        if (fighting(u) && dist(u.pos, INO_POST) > 14 && u.target) { u.target = null; u.aiT = 0; }
      }
      // 12/19 09:05 UTC クラウド 鴫野の持ち主（act bot --mobile 0850 の144秒「行き先の印に着いても六秒なにも起きない」★★）：
      //   井上の印（井楼の下）に着いても、近習は持ち場の外の相手を放したまま本人を見ず、台詞も出なかった。
      //   印の八歩内に着いた一度だけ、井上が下知し、持ち場の十四歩内の近習（井上は除く・柵を挟む者は除く）を本人へ向ける。
      //   数・強さは同じ。?k10ia=old で前
      if (!F.inoArrive && !/k10ia=old/.test(globalThis.location?.search || '') && F.inoU?.alive && P.alive && dist(P.pos, F.inoU.pos) < 8) {
        F.inoArrive = true;
        rt.say('井上頼次', '上杉の者が来たぞ。近習、井楼の下で討ち取れ！', 3);
        if (live(F.inoG)) for (const u of F.inoG.units) {
          if (u === F.inoU || !fighting(u) || u.noTarget || dist(u.pos, INO_POST) > 14 || rt.army.wallBetween(u.pos, u.team, P.pos)) continue;
          u.target = P; u.aiT = 0; u.poiseVsP = true;
        }
      }
      // 九十秒たっても井上が討てない時は、須田の先手が井楼の下へ押し込む（初めての人が三の柵の前で三分止まった・11/18 中学生 bot）。誰が討っても進む決まりは同じ。
      // 12/05 18:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1845 で段② 145秒・本人は柵の前の鉄砲衆と九人斬り合い井上へ届かず）：
      //   押し込み（柵の脇を破り須田を井楼の下へ）を九十秒→五十秒に早める。味方のとどめは今まで通り九十秒から（本人が先に討つ間を残す・?k10push=old で前）
      const pushAt = /k10push=old/.test(globalThis.location?.search || '') ? 90 : 50;
      const inoNear = !K10IH_OLD && F.inoU?.alive && P.alive && dist(P.pos, F.inoU.pos) < 25;
      if (inoNear && F.inoHelp && rt.t - F.stepT < 180) F.inoU.heroWaitT = rt.t;   // 本人が近い間は味方のとどめを待たせる
      // 12/20 00:35 UTC 同じ持ち主（act bot 0014-3：本人が井上の一m に居るのに味方が討った〔待999〕）：とどめを通す下知のコマに本人が近いと、次のコマの斬り合いが先に回り
      //   待ちの付け直しが間に合わなかった → 本人が二十五m 内なら、通す時も待ちを今に置く（百八十秒からは今まで通り）。?k10ih=old で前
      const inoGo = () => (inoNear && rt.t - F.stepT < 180 ? rt.t : rt.t - 999);
      if (F.inoPush && !F.inoHelp && rt.t - F.stepT > 90 && F.inoU?.alive) { F.inoHelp = true; F.inoU.heroWaitT = inoGo(); }
      // 12/27 09:40 UTC クラウド 鴫野の一時間の持ち主（せっかち bot --mobile 0920・0920-2：段②の十〜十五秒で本人が一人で三の柵の際 (21〜24,−3〜−8) へ駆け込み、
      //   須田の先手は五十秒の押し込みまで二の柵の跡に残るので、井上頼次（傷64〜70）と近習・起きた救援の塊に一人で囲まれ十五秒で倒れた（三本に二本）。
      //   史実の須田・安田の先手は柵へ一緒に懸かった → 本人が井楼の下の三十m 内（二の柵の跡を越えた所）へ入ったら、その時に押し込みを始める（09:55 同：十八m では須田が着く前の六秒で倒れた回 0948 があり三十m へ・数・強さ・味方のとどめの九十秒は同じ・?k1227s2r=0 で前）
      const rush = !K1227S2R_OFF && P.alive && dist(P.pos, INO_POST) < 30 * WD;
      if (!F.inoPush && (rt.t - F.stepT > pushAt || rush) && F.inoU?.alive) {
        F.inoPush = true;
        if (live(F.suda)) { F.suda.order = 'attack'; F.suda.anchor = { x: INO_POST.x, z: INO_POST.z }; F.suda.seekRange = 30; }
        if (rt.t - F.stepT > 90) { F.inoHelp = true; F.inoU.heroWaitT = inoGo(); }   // 押し込みからは味方のとどめも通す（後備を置いて段②が二分を超えた回があった・11/18 03:50）
        // 12/05 16:50 UTC クラウド 鴫野の一時間の持ち主（16:33 の足跡：押し込みの後も井上は井楼の下で五十秒無傷）：
        //   三の柵の口（真ん中の二間）だけでは須田の先手が詰まって井楼の下へ届かない → 押し込みで口の両脇の一間ずつを破る
        //   （史実も上杉が柵を破って井上を討つ。数・強さは同じ・?k10f3=old で前）
        if (!/k10f3=old/.test(globalThis.location?.search || '')) fenceDown(rt, (F.fence3 || []).filter((s) => s.idx === 1 || s.idx === 4));
        rt.say('須田長義', '井楼の下へ押し込め！　井上を討てば三の柵は落ちる', 3.4);
      }
      // 百五十秒たっても井上が生きていれば、井上が近習と槍を取って堤へ打って出る（史実も柵の内で戦って討死）。
      //   味方のとどめも通す（11/18 クラウド：act bot で段②が九分止まった回があった）
      if (!F.inoSally && rt.t - F.stepT > 150 && F.inoU?.alive && live(F.inoG)) {
        F.inoSally = true;
        F.inoG.stay = false;
        F.inoU.heroWaitT = K10IH_OLD ? rt.t - 999 : inoGo();
        F.inoG.order = 'attack'; F.inoG.seekRange = 40; F.inoG.aggro = 16;
        rt.say('井上頼次', 'もはやこれまで。槍を持て、打って出るぞ！', 3);
      }
      // 打って出ても二百十秒まで討たれぬ時は、須田の鉄砲が井上を撃ち倒す（史実も井上は柵の内で討死。act bot で段②が七分続いた回・11/18 04:05）
      // 11/18 22:28 UTC クラウド持ち主：act bot 六回に二回 段②が216秒（210秒の鉄砲まで井上が生きる）→ 百八十秒に
      if (!F.inoShot && rt.t - F.stepT > 180 && F.inoU?.alive) {
        F.inoShot = true;
        rt.say('須田長義', '鉄砲、井上を狙え！', 2.4);
        rt.after(2.4, () => { if (F.step === 2 && !F.ending && F.inoU?.alive) { sfx('playerGun', 1); F.inoU.invuln = false; if (!K10IS_OLD) { F.inoU.heroWaitS = 0; F.inoU.heroWaitT = rt.t - 999; F.inoU.mustLive = false; } rt.army.kill(F.inoU, null); } });
      }
      // 12/24 06:10 UTC クラウド 鴫野の一時間の持ち主（sek bot 0512・0545 で段②が五百秒あまり進まず・足跡 prototype/tools/_shig_s2sek.mjs）：
      //   百八十秒の「鉄砲、井上を狙え」の倒し（kill）は K708 で本物の撃ち手へ頼み直されるが、本人が四十m 内に居ると共通の「名のある将のとどめは本人に」
      //   （army_combat.js heroFinishCap）の待ち（百八十秒）が百八十秒の付け直しから効き、須田の弾が井上の命の一割五分の下限で止まって
      //   井上が命133のまま二百五十秒あまり生き、段②が締まらなかった → 撃つと決めた後は井上のとどめの待ちを外す（本物の弾で倒れる・数と強さは同じ）。?k10is=old で前
      if (!K10IS_OLD && F.inoShot && F.inoU?.alive && rt.t - F.stepT > 183 && F.inoU.heroWaitS !== 0) { F.inoU.heroWaitS = 0; F.inoU.heroWaitT = rt.t - 999; F.inoU.mustLive = false; }
      // 実際の討死で進める。味方が先に討っても止めず、本人の手柄とは分ける。
      if (F.inoU && !F.inoU.alive && !F.inoDown) {
        F.inoDown = true;
        // 指図役を討った知らせどおり、三の柵の鉄砲を止める。残兵は来援と槍で寄せる。
        F.ino.fire = false;
        rt.banner('井上頼次、討ち取ったり', '三の柵の鉄砲が止んだ');
        if (F.inoByMe) rt.award((t) => { t.special = { label: '井上頼次を討ち取った', pts: 24 }; }, '井上頼次を討ち取った');
        // 討死の余韻中に終戦・再開・本人の討死があれば、古い予約で来援へ飛ばさない。
        const stepT = F.stepT, commander = F.inoU, player = rt.player.u;
        rt.after(3, () => {
          if (rt.flags !== F || F.step !== 2 || F.stepT !== stepT || F.ending || F.inoU !== commander || commander.alive) return;
          if (rt.player.u !== player || !player.alive || player.gone) return;
          this.toStep(rt, 3);
        });
      }
    } else if (F.step === 3) {
      if (!K10S3T_OLD) s4tough(F, true, rt);
      if (!K10S3G_OLD) s4quiet(rt, F, true);
      s3ease(rt, F, true);
      // 鉄砲の列（x 70・z ±9）に並べば後ろに付いたとみなす。堤の真ん中は須田の先手（x 74）がふさぎ、列の奥（x 72 超）へは抜けにくい（11/9 関所：列の脇で七十秒止まって負けた）
      // 12/05 クラウド 鴫野の一時間の持ち主：act bot 0501 の三本に一本、本人がもう列の後ろに居て段③が0秒（84→84秒）で済み、水原の「鉄砲は堤の左右へ開け」（四秒）が出ないまま段④へ飛んだ。
      //   着いていても段③の始めから五秒は留め、水原の下知を聞かせてから段④へ（場所の決まりは同じ）
      // 12/05 16:15 UTC 同じ持ち主（bot 1550 二本で段③が4〜6秒＝馬の本人が六十m を駆け抜け、須田の先手が退いて来る姿も追う来援も見ないまま段④）：
      //   須田の先手の真ん中が一の柵の跡（鉄砲の列の四歩手前）まで退き着くのを待つ（遅くとも十六秒）。本人の着く所・数・強さは同じ。?k10s3=old で前
      const sc = F._s3c || (F._s3c = { x: 0, y: 0, z: 0 });
      const sudaBack = K10S3_OLD || !live(F.suda) || rt.t - F.stepT > 16 || (F.suda.center(sc), sc.x >= MIZU.x - 4);
      // 退きながら列を通り過ぎても、鉄砲の後ろに着いた事実を保持する。
      if (P.pos.x > MIZU.x + 1 && Math.abs(P.pos.z) < 16 || Math.hypot(P.pos.x - (MIZU.x + 2), P.pos.z) < 6) F.reachedMizu = true;
      if (F.reachedMizu && rt.t - F.stepT > 5 && sudaBack) this.toStep(rt, 4);
      // 時間だけで敗北にせず、追手との実際の戦闘を続ける。
    } else if (F.step === 4 && !F.back4) {
      // 追う敵が一の柵の跡へ詰めたら、堤の左右の鉄砲が一斉に火を吹く（遅くとも十五秒で。11/6 遊んで：追う隊が先に先手と組み合って崩れ、一斉射が一度も出なかった）
      if (F.shot < 2 && rt.t - (F.volleyTry ?? -100) >= 4) {
        const near = [F.wata, F.kimu].some((g) => g && g.units.some((u) => u.alive && !u.gone && u.pos.x > MIZU.x - 40));
        if (near || rt.t - F.volT > 15) {
          F.volleyTry = rt.t;
          this.volley(rt);
          // 射列が未到着・射程外・全筒不発の間は「撃つな」を守る。
          // 12/25 01:15 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0050・0101：段④の本人の討1〜2。足跡〔POSLOG の段④・死に際に一番近かった者〕＝来援十八人のうち
          //   水原の鉄砲が一度目の一斉射の後の撃ち放題で十七〜三十一秒に四人・都合八人を討ち、本人の前に残る数が減っていた）：本人が三人討つか百十秒までは、一斉射（下知の二度）の外の
          //   水原の撃ち放題を控えさせ、その後に撃ち放題へ戻す（一斉射の数・煙・音・来援の固さは同じ）。?k10s4mz=old で前
          if (F.shot > 0) for (const g of [F.mzN, F.mzS]) g.fire = !s4mzHold(rt, F);
          if (F.shot === 1 && !F.counterOrdered) {
            F.counterOrdered = true;
            const stepT = F.stepT, player = rt.player.u;
            rt.after(5, () => {
              // 次の段や今福救援へ進んだ後は、古い突撃の下知で隊を戻さない。
              if (rt.flags !== F || rt.over || F.ending || F.step !== 4 || F.stepT !== stepT || F.back4) return;
              if (rt.player.u !== player || !player.alive || player.gone) return;
              // 同じ地点へ二隊を押し込まず、安田の槍の後ろに須田の先手を続かせる。
              for (const [g, dx, z] of [[F.yasu, 3, -2], [F.suda, 19, 2]]) {
                // 退き終える前の反撃でも、古い到着処理と行軍用の隊列補正を残さない。
                g.onArrive = null; g.dest = null; g.path = null; g.focus = null;
                g.keepMoveOrder = false; g.marching = false;
                // 一の柵の跡で待たせず、二の柵の跡まで隊列ごと押し出す。
                g.order = 'move'; g.dest = { x: HOLD.x + dx, z }; g.seekRange = 30; g.aggro = 16;
                g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
              }
              for (const g of rt.army.groups) if (g._k10nh && live(g)) { g._k10nh = false; g.fire = true; g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = 30; g.aggro = 16; }
              rt.army.play('toki', { x: MIZU.x, z: 0 }, 1.5);
              rt.say('安田能元', '今じゃ！ 煙の晴れぬうちに、槍を揃えて突き入れ！', 3.2);
            });
          }
        }
      }
      // 11/18 20:12 UTC クラウド持ち主：描かずの足跡で段④の八十秒、本人の四歩内の敵0・向けた組も無し（来援は堤を詰める move のまま
      //   本人の脇を素通りし、huntPlayer の的にならない）。本人の二十歩内へ来た来援は、着いた時と同じ「当たれ」に替える
      for (const g of [F.wata, F.kimu]) if (live(g) && g.order === 'move' && !g.retreatOnly && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 20)) {
        g.order = 'attack'; g.dest = null; g.seekRange = 40; g.aggro = 16;
      }
      // 押し返す線の印に着いても戦いが続く間は、持ち場に着いたことと次の行いを伝える。
      if (!F.hold4ArriveSaid && dist(P.pos, this.missionPin(rt)) < 8) {
        F.hold4ArriveSaid = true;
        rt.say('安田能元', '二の柵の跡を守れ！　来援を押し返すぞ！', 3);
      }
      // 12/23 03:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0345：段④ 229→343秒で本人の討1・273秒に二の柵の跡の印に着いて六秒なにも起きず＝来援が印から遠い）：
      //   本人が三人討つまでの間に、本人が印の八m 内で二十五m 内に戦える来援が四秒いなければ、来援の生きた組を本人の前（西四m）へ寄せ、一度だけ渡辺に呼ばわらせる
      //   （数・強さは同じ。寄せた組は二十歩内で今の「当たれ」に替わる）。?k10s4d=old で前
      // 12/23 21:15 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2055-3 の 262秒・276秒 ★★「印に着いても6秒なにも起きない」＝段④の中で二度）：
      //   上の寄せは「印の八m 内」「二十五m 内に来援なし」が四秒続いてからで、印の十m 内に立ち・来援が二十〜二十五m に居る間は動かず、
      //   印は来援の先を追って五m ごとに替わるので二度目には渡辺の呼ばわりも出なかった。→ 印の十m 内・来援が十八m 内に居ない間が二秒半続けば寄せ、
      //   呼ばわりは二十秒に一度まで繰り返す（同じ文は続けない。数・強さは同じ）。?k10s4d2=old で前
      const S4D2 = !/[?&]k10s4d2=old\b/.test(globalThis.location?.search || '');
      // 12/26 18:50 UTC クラウド 鴫野の一時間の持ち主（16:45 の行の【未】①：K1226S4 で締めを本人の五人へ上げたが、寄せ・返せ・踏みとどまれ・西へ退いた時の取って返しは三人のままで、
      //   本人が三〜四人討った後に来援が二の柵跡の西 (x 2〜15) へ下がり、本人は印 (HOLD−30) の上で二十五秒あまり敵無しで立った＝足跡 1648・1634）：
      //   段④の寄せ四つの「本人が三人討つまで」も締めと同じ need4（五人・?k1226s4=0 で三人）に揃える（刻限・数・強さは同じ）。?k1226s4d=0 で前の三人
      const need4d = /[?&]k1226s4d=0\b/.test(globalThis.location?.search || '') || /[?&]k1226s4=0\b/.test(globalThis.location?.search || '') ? 3 : 5;
      if (!/[?&]k10s4d=old\b/.test(globalThis.location?.search || '') && (rt.stats?.kills || 0) - (F.k4 ?? 0) < need4d && dist(P.pos, this.missionPin(rt)) < (S4D2 ? 10 : 8)) {
        const near = [F.wata, F.kimu].some((g) => g && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < (S4D2 ? 18 : 25)));
        if (near) F._s4dT = rt.t;
        else if (rt.t - (F._s4dT ??= rt.t) >= (S4D2 ? 2.5 : 4)) {
          F._s4dT = rt.t;
          let drew = false;
          // 12/26 22:10 UTC クラウド 鴫野の一時間の持ち主（K175・act bot --mobile 2109 の 290秒★★／足跡 POSLOG 2146-2：段④の頭 209〜225秒、本人は二の柵の跡 (69,0) に
          //   十六秒立ち二十五m 内の敵0、来援の先頭は x 5→49 を一秒二・七m で歩いて来た＝寄せの網〔七十m〕の外か、網に入っても並足のまま）：
          //   寄せる来援は百二十m 内まで拾い、走って来させる（数・強さは同じ・?k1226s4r=0 で前）
          const S4R = !/[?&]k1226s4r=0\b/.test(globalThis.location?.search || '');
          // 12/27 00:30 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2342-2・0023 の二本〔十四本のうち〕が段④の頭 217〜239秒に渡辺糺と木村宗明の隊に囲まれ、
          //   命が百から十二秒〜二十秒で尽きて倒れた＝本人の傍に敵がいない時に寄せる二つの来援が、どちらも走って同じ所〔本人の四m 前〕へ一度に着き四方を塞いだ）：
          //   一度の寄せでは本人に一番近い来援の一つだけを寄せる（もう一つは次に本人の傍が空いた時に寄せる・数・強さ・速さは同じ・?k1227s4one=0 で前の二つとも）
          const S4ONE = !/[?&]k1227s4one=0\b/.test(globalThis.location?.search || '');
          const s4ok = (g) => live(g) && !g.routed && !g.retreatOnly && g.order !== 'retreat' && g.order !== 'flee' && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < (S4R ? 120 : 70));
          const s4d = (g) => Math.min(...g.units.filter((u) => fighting(u)).map((u) => dist(u.pos, P.pos)), 1e9);
          const s4gs = [F.wata, F.kimu].filter(s4ok);
          if (S4ONE && s4gs.length > 1) s4gs.sort((a, b) => s4d(a) - s4d(b)).length = 1;
          for (const g of s4gs) {
            g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
            if (S4R) g.speed = Math.max(g.speed || 0, 5.2);
            g.order = 'move'; g.dest = { x: P.pos.x - 4, z: Math.max(-6, Math.min(6, P.pos.z)) }; g.seekRange = 40; g.aggro = 16;
            g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
            drew = true;
          }
          if (drew && !F._s4dSaid) { F._s4dSaid = true; F._s4dSayT = rt.t; rt.say('渡辺糺', 'あの柵の跡の武者を討て！　押し戻せ！', 3); }
          else if (drew && S4D2 && rt.t - (F._s4dSayT || 0) >= 20) {
            F._s4dSayT = rt.t; F._s4dK = ((F._s4dK || 0) + 1) % 2;
            rt.say(...(F._s4dK ? ['木村宗明', '者ども、堤を詰めよ！　上杉の先手を崩せ！'] : ['安田能元', '来援がまた寄せて来るぞ！　槍を揃えて受けよ！']), 3);
          }
        }
      }
      const k = F.w4N - sumN(F.wata, F.kimu);
      // 本人も参戦して全て退けた時は、撃つ相手のいない一斉射を待たせない。
      // 射手の損耗や射列の詰まりで二度の射撃が揃わなくても、九十秒の攻防後は
      // 六割を退けて二の柵を確保した実際の戦果で締める。発砲数は足さない。
      const repelled = F.shot >= 2 || !live(F.wata) && !live(F.kimu) || rt.t - F.stepT >= 90;
      // 「二の柵の跡まで押し返す」は、本人もその場へ押し出してから果たす。
      // 11/18 クラウド：六割に届かず残兵が二の柵の跡より西へ下がったまま粘ると、段④が四分半続いた回があった（act bot 132→406秒）。
      // 百五十秒を過ぎて来援が西へ退けば、本人が持ち場に着いた時に押し返したとする。
      const pushedPast0 = rt.t - F.stepT >= 150 && ![F.wata, F.kimu].some((g) => g && g.units.some((u) => fighting(u) && u.pos.x > HOLD.x - 24));
      // 12/24 01:50 UTC クラウド 鴫野の一時間の持ち主（00:00 の行の【未】：act bot 2355-2 で段④ 151秒・本人の討1 のまま来援が西へ退いて pushedPast で締まった＝任務を本人がやらずに進む）：
      //   本人が三人討つまでは、来援が西へ退いても二百十秒までは締めず、退いた組を組ごとに一度だけ本人の前へ取って返させる（史実の鴫野も大坂方は三度押し返した。数と強さは同じ・新手は足さない）。?k10s4pp=old で前
      const S4PP = !/[?&]k10s4pp=old\b/.test(globalThis.location?.search || '');
      const mineNow4 = (rt.stats?.kills || 0) - (F.k4 ?? (rt.stats?.kills || 0));
      const pushedPast = pushedPast0 && (!S4PP || mineNow4 >= need4d || rt.t - F.stepT >= 210);
      if (S4PP && pushedPast0 && !pushedPast) {
        for (const g of [F.wata, F.kimu]) {
          if (!g || g._s4pp || g.routed || g.order === 'flee') continue;
          const keep = g.units.filter((u) => fighting(u) && dist(u.pos, P.pos) < 160);
          if (!keep.length) continue;
          g._s4pp = true;
          g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
          g.order = 'move'; g.dest = { x: P.pos.x - 4, z: Math.max(-6, Math.min(6, P.pos.z)) }; g.seekRange = 40; g.aggro = 16;
          g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
          rt.say(g === F.wata ? '渡辺糺' : '木村宗明', 'まだ終わらぬ！　もう一度、堤を押せ！', 2.8);
        }
      }
      // 味方が来援を全て退けた後に本人が持ち場へ着いても、もう参戦の相手がいない。
      // 12/23 09:35 UTC クラウド 鴫野の一時間の持ち主（act bot 0923-2：段④ 163→197秒で本人の討0＝来援が崩れて逃げ、二十五秒で reliefGone）：
      //   本人が三人討つまで（百十秒まで）は、本人の三十m 内を逃げる来援もまだ居る者として数える（逃げる者は討ちやすい・数と強さは同じ）。?k10s4g=old で前
      const s4g = !/[?&]k10s4g=old\b/.test(globalThis.location?.search || '') && (rt.stats?.kills || 0) - (F.k4 ?? 0) < need4d && rt.t - F.stepT <= 110;
      // 12/23 10:50 UTC クラウド 鴫野の一時間の持ち主（09:40 の行の【未】：段④の本人の討1 のまま、逃げる来援を本人が追い切れず百秒あまりの刻限で進む）：
      //   本人が三人討つまで（九十秒まで）、崩れた来援の組に三人以上の動ける者が本人の七十m 内に残れば、組ごとに一度だけ将が「返せ」と踏みとどまらせ、本人へ取って返す
      //   （史実の鴫野も大坂方は三度押し返した。数と強さは同じ・新手は足さない）。?k10s4b=old で前
      if (s4g && rt.t - F.stepT <= 90 && !/[?&]k10s4b=old\b/.test(globalThis.location?.search || '')) {
        for (const g of [F.wata, F.kimu]) {
          if (!g || g._s4back || !g.routed && !g.units.some((u) => u.fleeing && u.alive && !u.gone)) continue;
          const keep = g.units.filter((u) => u.alive && !u.gone && !u.surrender && !u.captured && !u.woundOut && !u.rearWound && !u.dying && !u.downed && dist(u.pos, P.pos) < 70);
          if (keep.length < 3) continue;
          g._s4back = true;
          g.routed = false; g.rallied = true; g.morale = 42; g.wavered = false; g.noRally = true;
          for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.8; }
          g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
          g.order = 'move'; g.dest = { x: P.pos.x - 4, z: Math.max(-6, Math.min(6, P.pos.z)) }; g.seekRange = 40; g.aggro = 16;
          g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
          rt.say(g === F.wata ? '渡辺糺' : '木村宗明', '引くな！　返せ、返せ！', 2.6);
        }
      }
      const reliefGone0 = rt.t - F.stepT >= 25 && ![F.wata, F.kimu].some((g) => g && g.units.some((u) => fighting(u) || s4g && u.fleeing && u.alive && !u.gone && dist(u.pos, P.pos) < 30));
      // 12/25 00:15 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4kill：段④ 215→250秒で本人の討2のまま締まった＝来援十九人のうち水原と手勢の鉄砲が六人、後詰の槍が二人を討ち、
      //   残る七人は崩れて本人の三十m より外へ逃げ、reliefGone が二十五秒で立った）：本人が三人討つまで（百十秒まで）は、本人の百六十m 内に逃げる来援が三人以上残れば締めず、
      //   組ごとに一度だけ将が呼び戻して本人へ取って返させる（数と強さは同じ・新手は足さない。刻限は今まで通り）。?k10s4rg=old で前
      let reliefGone = reliefGone0;
      if (reliefGone0 && !/[?&]k10s4rg=old\b/.test(globalThis.location?.search || '') && mineNow4 < need4d && rt.t - F.stepT < (/[?&]k10s4w=old\b/.test(globalThis.location?.search || "") ? 70 : 110)) {
        let left = 0;
        for (const g of [F.wata, F.kimu]) {
          if (!g) continue;
          const keep = g.units.filter((u) => u.alive && !u.gone && !u.surrender && !u.captured && !u.woundOut && !u.rearWound && !u.dying && !u.downed && dist(u.pos, P.pos) < 160);
          left += keep.length;
          if (g._s4rg || keep.length < 2) continue;
          g._s4rg = true;
          g.routed = false; g.rallied = true; g.morale = 42; g.wavered = false; g.noRally = true;
          for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.8; }
          g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g.marching = false;
          g.order = 'move'; g.dest = { x: P.pos.x - 4, z: Math.max(-6, Math.min(6, P.pos.z)) }; g.seekRange = 40; g.aggro = 16;
          g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
          rt.say(g === F.wata ? '渡辺糺' : '木村宗明', '踏みとどまれ！　まだ堤は渡さぬ！', 2.8);
        }
        if (left >= 3 && [F.wata, F.kimu].some((g) => g?._s4rg && g.units.some((u) => fighting(u)))) reliefGone = false;
      }
      // 来援の残兵が持ち場の近くで詰まっても、参戦して三分間二の柵を守れば押し返す。
      // 12/25 11:25 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_288：段④で本人が三人討った後も x 30〜36〔HOLD−38〜−44〕で来援と斬り合い、
      //   この窓〔HOLD−32 より東〕に入らず六割に届いても締まらなかった＝act bot 1113 の段④ 百五十三秒）：本人が三人討った後は、窓の西の端を HOLD−46 まで広げる（数・強さは同じ・?k10h46=old で前）
      const hold4W = !/[?&]k10h46=old\b/.test(globalThis.location?.search || '') && (rt.stats?.kills || 0) - (F.k4 ?? 1e9) >= 3 ? 46 : 32;
      const atHold4 = dist(P.pos, HOLD) < 22 || P.pos.x > HOLD.x - hold4W && P.pos.x < HOLD.x && Math.abs(P.pos.z) < 14;
      // 12/23 04:05 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4act 0350：段③で来援が三人まで減り、段④の頭からその三人が西へ下がり、本人が追って西の端 (−384,±200) まで出て
      //   二の柵の跡へ戻らず、段④が 214秒から千秒を越えても進まなかった）：来援が西へ退いた（pushedPast）・尽きた（reliefGone）時は、本人が二の柵の跡より西（押し返した先）に居ても持ち場に着いたとみなす。?k10s4f=old で前
      const atHold4f = atHold4 || !/[?&]k10s4f=old\b/.test(globalThis.location?.search || '') && (pushedPast || reliefGone) && P.pos.x < HOLD.x + 10;
      const reliefStuck = rt.t - F.stepT >= 180 && F.playerFight4 && atHold4;
      // 12/05 13:05 UTC クラウド 鴫野の一時間の持ち主：act bot --mobile 1253 の二本とも段④が34〜47秒・本人の討ち取り1〜2（段の中で一番薄い）＝味方の槍と一斉射が六割を先に討つ。
      //   段①と同じく、六割に届いても本人が三人討つか七十秒たつまで段を留める（来援が尽きた・西へ退いた時は今まで通り）
      const mine4 = (rt.stats?.kills || 0) - (F.k4 ?? (rt.stats?.kills || 0));
      // 12/20 06:10 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0600 の二本とも段④が68〜73秒・本人の討1〜2で七十秒の刻限で進んだ＝任務を本人がやらずに進む）：
      //   本人が三人討つまで待つ刻限を七十秒から百十秒へ（来援が尽きた・西へ退いた時は今まで通り）。?k10s4w=old で前
      // 12/25 20:10 UTC クラウド 鴫野の一時間の持ち主（17:25 の行の【未】：act bot 1658・1707・1709 で段④が本人の討1〜2のまま百十秒の刻限で進んだ＝任務を本人がやらずに進む・K1497）：
      //   百十秒で本人がまだ三人に届かず、戦える来援が三人以上残る時は、刻限を百六十秒まで延ばす（来援の固さ・撃ち止めも同じだけ続く・数と強さは同じ・尽きた・西へ退いた時は今まで通り）。?k10s4x=old で前
      // 12/26 16:45 UTC クラウド 鴫野の一時間の持ち主（K1497・足跡 _shig_s4gone 1630：段④で本人が三人討った所〔250秒〕で来援の固さと撃ち止めが解け、
      //   十五秒で上杉の刃と弾が来援十八人を十一人まで討ち、四人が崩れて段が進んだ＝来援二十四人のうち本人の手は三。act bot 1620 は段④の討2「ちょっと簡単すぎる」）：
      //   段①（K1226S1）と同じく、戦える来援が残る間は本人が五人討つまで同じ控えを続ける（刻限・数・強さ・段の替わりの決まりは同じ）。?k1226s4=0 で前の三人
      const need4 = /[?&]k1226s4=0\b/.test(globalThis.location?.search || '') ? 3 : 5;
      const w4 = /[?&]k10s4w=old\b/.test(globalThis.location?.search || '') ? 70
        : !/[?&]k10s4x=old\b/.test(globalThis.location?.search || '') && (F._s4x || mine4 < need4 && rt.t - F.stepT > 110 && sumN(F.wata, F.kimu) >= 3 && (F._s4x = true)) ? 160 : 110;
      const mineOk4 = mine4 >= need4 || rt.t - F.stepT > w4 || pushedPast || reliefGone;
      s4quiet(rt, F, F.shot >= 2 && mine4 < need4 && rt.t - F.stepT <= w4 && !reliefGone);
      if (F.shot > 0 && F._s4mzH && !s4mzHold(rt, F) && !F._s4q) { F._s4mzH = false; for (const g of [F.mzN, F.mzS]) if (g && g.fire === false) g.fire = true; }
      s4tough(F, mine4 < need4 && rt.t - F.stepT <= w4, rt);
      // 12/23 23:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2329・2338 の足跡〔段④の頭の来援と本人の x〕：段④の頭で来援十三〜二十一人は二の柵の跡 (x≈3〜19) で
      //   須田・安田の手と斬り合い、本人は水原の鉄砲の後ろ (x≈105) から八十m あまりを歩く間に、三十九秒で来援が尽き（reliefGone）本人の討2・もう一本は百十秒の刻限で討1）：
      //   本人が三人討つか刻限までの間、本人が一番近い来援から三十m より遠い時だけ、来援は本人でない刃を〇・〇二倍・弾を四十で割って受ける（近づけば今まで通り〇・二倍・八で割る。
      //   撃つ数・動き・本人の刃は同じ）。?k10s4far=old で前
      if (!/[?&]k10s4far=old\b/.test(globalThis.location?.search || '') && F._s4t) {
        let dm = 1e9; for (const g of [F.wata, F.kimu]) if (g) for (const u of g.units) if (fighting(u)) dm = Math.min(dm, dist(u.pos, P.pos));
        const far = dm > 30;
        // 12/25 01:25 UTC クラウド 鴫野の一時間の持ち主（水原の撃ち放題を控えた後の act bot 0104 二本：段④は百十秒の刻限まで続き本人の討2・2。来援は本人の五〜十一m に居るのに、
        //   榊原の後詰・行軍の列・丹羽の後詰・手勢の刃が来援を十人あまり討った＝〇・二倍でも刃の数で削られる）：本人が近い時も段④の間は本人でない刃を〇・〇七倍に（本人の刃・数・動きは同じ）。?k10s4nt=old で前
        const nearM = /[?&]k10s4nt=old\b/.test(globalThis.location?.search || '') ? 0.2 : 0.07;
        F._s4far = far;
        for (const g of [F.wata, F.kimu]) if (g && g._s4gg !== undefined) { g.npcTakeMult = far ? 0.02 : nearM; g.gunGuard = far ? 40 : 8; }
      } else F._s4far = false;
      // 12/25 17:05 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4stand：本人が三人討って二の柵の跡 (74,0) の印に着いた後、来援の残りは本人の三十m より外で味方と斬り合い、
      //   本人は印の上で二十m 内に敵の居ないまま四十秒立ち〔段④ 八十九秒〕、六割に届くのを待った）：本人が三人討って持ち場に居て、三十m 内に戦う来援が八秒続けて居なければ、
      //   残りは味方に任せて締める（数・強さは同じ・三人討つ前は今まで通り）。?k10s4q8=old で前
      let quiet4 = false;
      if (!/[?&]k10s4q8=old\b/.test(globalThis.location?.search || '') && mine4 >= 3 && atHold4) {
        const near = [F.wata, F.kimu].some((g) => g && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 30));
        if (near) F._s4q8 = null; else if (F._s4q8 == null) F._s4q8 = rt.t; else quiet4 = rt.t - F._s4q8 >= 8;
      } else F._s4q8 = null;
      // 12/27 09:55 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4sek：せっかち bot で本人が段④の七十四秒までに四人討ち二の柵の跡に立つが、来援の残りは本人の三十〜五十m で
      //   味方と斬り合い寄って来ず、K1226S4 の「五人まで」の控え（mineOk4）が百六十秒の刻限まで締めを止め、百秒あまり「任務札が変わらず敵もいない」★★）：
      //   上の八秒の静けさ（quiet4：三人討って持ち場に居て三十m 内に戦う来援が居ない）の時は、五人に届かなくても締める（数・強さは同じ・?k1227q4=0 で前）
      const q4ok = quiet4 && !/[?&]k1227q4=0\b/.test(globalThis.location?.search || '');
      if (!F.back4 && (k >= Math.round(F.w4N * 0.6) || pushedPast || reliefGone || reliefStuck || quiet4) && repelled && (mineOk4 || q4ok) && (F.playerFight4 || pushedPast || reliefGone || rt.t - F.stepT >= 90) && atHold4f) {
        s4quiet(rt, F, false); s4tough(F, false, rt);
        for (const g of [F.wata, F.kimu]) if (live(g)) { this.retreat(g, { x: -150 * WD, z: 0 }); g.speed = 4; }
        rt.say('渡辺糺', F.shot > 0 ? '上杉の鉄砲、侮れぬ……一度引け！' : '上杉の槍、侮れぬ……一度引け！', 2.8);
        // 討死・再開後に、前の押し返しの予約で⑤へ飛ばさない。
        const stepT = F.stepT, player = rt.player.u;
        rt.after(3, () => {
          if (rt.flags !== F || rt.over || F.ending || F.step !== 4 || F.stepT !== stepT) return;
          if (rt.player.u !== player || !player.alive || player.gone) return;
          this.toStep(rt, 5);
        });
        F.back4 = true; F.back4T = rt.t;
        F.back4Why = `${rt.t - F.stepT | 0}s 討${mine4} ${k >= Math.round(F.w4N * 0.6) ? '六割' : ''}${pushedPast ? '西へ' : ''}${reliefGone ? '尽き' : ''}${reliefStuck ? '詰まり' : ''}`;   // 足跡（記録だけ）
      }
    }
    // 12/24 08:40 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s4sek：sek の一本で段④の締め〔来援に「一度引け」・back4〕から段⑤まで百十八秒かかり、
    //   その間 任務札が変わらず敵もいない★★＝三秒後の一度きりの toStep が通らなかった回）：締めてから六秒たっても段④のままなら、本人が生きていれば段⑤へ進める（数と強さは同じ）。?k10b4r=old で前
    if (F.step === 4 && F.back4 && F.back4T != null && rt.t - F.back4T > 6 && !F.ending && rt.player.u?.alive && !rt.player.u.gone && !/[?&]k10b4r=old\b/.test(globalThis.location?.search || '')) this.toStep(rt, 5);
    // K673（11/25 kaito 評価の紙「敗北条件が本人が倒れるだけ。この戦固有の失敗条件を一つ」）：段④⑤（今福救援の前）に、
    //   本人が先手の持ち場（水原の鉄砲の列）を捨てて東の堤（本陣の方）へ四十歩より退いたまま二十五秒たてば負け。
    //   景勝は家康の「退いて休め」をも「戦の最中に退くは弓矢の恥」と断り、先手は一の柵の跡で踏みとどまった（docs/battle_refs/k10_shigino.md）。
    //   はじめは「豊臣が列を越えたら負け」にしたが、描かずの確かめ（_k10_breachprobe.mjs）で本人が何もしなくても水原・安田の手が来援を崩し、越える者0で起きなかった。
    if ((F.step === 4 || F.step === 5 && !F.riverAid) && rt.t >= (F.brT || 0)) {
      F.brT = rt.t + 1;
      // 持ち場の後ろへ入り込んだ敵と戦っている間は、退いたとは数えない。
      // 12/26 05:05 UTC 同：持ち場の線より東へ抜けた敵を三十歩内に追っている間も、退いたとは数えない（?k1226bk=0 で前）
      const defending = rt.army.groups.some((g) => g.team === 1 && g.units && g.units.some((u) => fighting(u) && (dist(u.pos, P.pos) < 12 || !K1226BK_OFF && u.pos.x > MIZU.x + 30 && dist(u.pos, P.pos) < 30)));
      if (P.pos.x > MIZU.x + 40 && !defending) {
        F.brS = (F.brS || 0) + 1;
        if (F.brS === 8) rt.say('須田長義', 'どこへ行く！　上杉は戦の最中に退かぬ。持ち場へ戻れ！', 3.4);
        if (F.brS >= 25) { this.lose(rt, '持ち場を捨てた', '先手の持ち場を捨てて退き、上杉の名を汚した'); return; }
      } else F.brS = 0;
    }
    if (F.step === 5) {
      // 寄せ返す隊も、本人の近くでは持ち場を素通りせず斬り合う。
      if (!F.riverAid) for (const g of [F.take, F.takeB]) if (live(g) && g.order === 'move' && !g.retreatOnly && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 20)) {
        g.order = 'attack'; g.dest = null; g.seekRange = 40; g.aggro = 16;
      }
      // 12/23 23:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 2343-2 の 297秒＝段⑤に入って二十二秒 ★★「印に着いても6秒なにも起きない」・2124-2 の 337秒も同じ）：
      //   段④の寄せ（?k10s4d2）と同じ手を段⑤（今福救援の前）にも：本人が三人討つまで（百秒まで）、本人が印の十m 内で竹田勢が十八m 内に居ない間が二秒半続けば、
      //   竹田永翁の隊と後備の生きた組を本人の前（西四m）へ寄せ、竹田永翁に呼ばわらせる（二十秒に一度まで・数と強さは同じ）。?k10s5d=old で前
      if (!F.riverAid && !/[?&]k10s5d=old\b/.test(globalThis.location?.search || '') && (rt.stats?.kills || 0) - (F.k5 ?? 0) < 3 && rt.t - (F.stepT || 0) <= 100 && dist(P.pos, this.missionPin(rt)) < 10) {
        const near = [F.take, F.takeB].some((g) => g && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 18));
        if (near) F._s5dT = rt.t;
        else if (rt.t - (F._s5dT ??= rt.t) >= 2.5) {
          F._s5dT = rt.t;
          let drew = false;
          for (const g of [F.take, F.takeB]) if (live(g) && !g.routed && !g.retreatOnly && g.order !== 'retreat' && g.order !== 'flee' && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 160)) {
            g.onArrive = null; g.path = null; g.focus = null; g.keepMoveOrder = false; g.marching = false; g._wait = null;
            g.order = 'move'; g.dest = { x: P.pos.x - 4, z: Math.max(-6, Math.min(6, P.pos.z)) }; g.seekRange = 40; g.aggro = 16;
            g.onArrive = (q) => { if (q.order === 'move') { q.order = 'attack'; q.dest = null; } };
            drew = true; g._k10run = true;
          }
          if (drew && rt.t - (F._s5dSayT ?? -100) >= 20) {
            F._s5dSayT = rt.t; F._s5dK = ((F._s5dK ?? -1) + 1) % 2;
            rt.say(...(F._s5dK ? ['安田能元', '竹田の手が堤を駆けて来るぞ！　槍を揃えて待て！'] : ['竹田永翁', '二の柵の跡の武者を討て！　者ども、駆けよ！']), 3);
          }
        }
      }
      // 12/24 22:50 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1852 の280秒 ★★「印に着いても6秒なにも起きない」・足跡 _shig_s5head）：
      //   s5d で寄せた竹田永翁の組は堤を二・五m／秒で歩き、本人は印で二十秒あまり待つだけ。寄せた組の兵が本人の三十m より遠い間だけ駆けさせる
      //   （共通の u._catchRun＝6・小谷と同じ。二十六m 内に入るか南岸の救援で元へ。数と強さは同じ）。19:40 の枝 1224h の「兵の足だけ」の版（1908 討20・問題0）。?k10s5run=old で前
      if (!/[?&]k10s5run=old\b/.test(globalThis.location?.search || '')) for (const g of [F.take, F.takeB]) if (g?._k10run) {
        const off = F.riverAid || !live(g) || g.routed || g.retreatOnly || g.order === 'retreat' || g.order === 'flee';
        let any = false;
        for (const u of g.units) {
          if (!u.alive) continue;
          const d = dist(u.pos, P.pos);
          if (!off && fighting(u) && d > 30) { u._catchRun = 6; any = true; }
          else if (u._catchRun && (off || d < 26)) u._catchRun = 0;
          else if (u._catchRun) any = true;
        }
        // 1/02 08:15 UTC クラウド 鴫野の一時間の持ち主（07:18 の足跡：段⑤の頭、竹田勢は本人の西百m から一秒に三m で来て、本人の三十m 内の敵0 が約三十秒）：
        //   根＝兵に駆け足 6 を付けても、隊の要が共通の marchPace（paceFree の遅れの間は徒 3.0・徒の混じる組は 3.6）で歩み、兵はその要の後ろの持ち場へ寄るだけ。
        //   川田・上田と同じ g.footRunCap を、要が本人の三十m より遠い間だけ 5.2 に（速さも 5.2 まで）。近づくか救援で元へ（数・強さ・行き先は同じ・?k0102fr=0 で前）
        if (!K0102FR_OFF) {
          const c = !off && any ? g.center() : null, runG = !!c && dist(c, P.pos) > 30;
          if (runG && g._k10fr === undefined) { g._k10fr = { c: g.footRunCap ?? null, s: g.speed, v: Math.max(g.speed || 0, 5.2) }; g.footRunCap = 5.2; g.speed = g._k10fr.v; }
          else if (!runG && g._k10fr !== undefined) { const o = g._k10fr; if (o.c == null) delete g.footRunCap; else g.footRunCap = o.c; if (g.speed === o.v) g.speed = o.s; g._k10fr = undefined; }
        }
        if (!any) g._k10run = false;
      }
      // 11/18 20:28 UTC クラウド持ち主：act bot 336秒 堀尾忠晴の手二十人が東の堤 (171,-3) で本陣の兵に詰まり、move のまま重なって止まった。
      //   十五秒で二歩も進まなければ、その場で西向きに控える（着いた時と同じ hold。行き先は変えない）
      const H = F.horio;
      if (live(H) && H.order === 'move' && !H.riverAid) {
        const c = H.center();
        if (!F.horioChk || dist(c, F.horioChk) > 2) F.horioChk = { x: c.x, z: c.z, t: rt.t };
        else if (rt.t - F.horioChk.t > 15) { H.order = 'hold'; H.anchor = { x: c.x, z: c.z }; H.dest = null; H.facing = -Math.PI / 2; F.horioChk = null; }
      }
      if (F.riverAid && !F.riverFoe) this.riverAid(rt);   // K363：途中から続けた時、救援の旗だけ戻って寄せ手の組が無い
      //   後続の筒衆は射場を離れない（act bot 3回とも着いた二十秒後に attack へ移り、南岸の射場を空けた）
      //   12/05 クラウド 鴫野の持ち主（歴史好きの bot 295秒「水原の鉄砲が敵のそばで棒立ち」★5回）：南岸へ回る水原の二組は 'move' のまま
      //   『南岸へ回る豊臣の足軽』の四歩脇を素通りし、十一人が止まって見えた → 途中で十m 内に来たら斬り合い、退けたら南岸への歩みに戻る
      //   12/05 07:05 同じ持ち主（描かずの足跡 309〜340秒・歴史好き 0647 265秒 水原の鉄砲[move]14 止まり）：
      //   ①南岸へ回る足軽が討たれ尽くすと live(F.riverCut) が偽になり、斬り合いの印 _rcFight が解けず attack のまま敵の無い所で立ち尽くした
      //   ②『後藤基次の手』など南岸へ回る足軽の他の組も道の脇二〜四m を素通りした
      //   → 南岸（川の手前）にいる戦える敵ならどの組でも十m 内で斬り合い、二十二m 内に一人もいなければ歩みに戻す（半秒ごとに数える）
      if (F.riverAid && rt.t - (F.rcChkT || 0) >= 0.5) {
        F.rcChkT = rt.t;
        for (const g of [F.mzN, F.mzS]) {
          if (!live(g) || g.order !== 'move' && !g._rcFight) continue;
          const c = g.center(), r = g._rcFight ? 22 : 10;
          let near = false;
          for (const fg of rt.army.groups) {
            if (fg.team === g.team || !fg.units) continue;
            if (fg.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.surrender && u.pos.z > RIVER.z - 4 && dist(u.pos, c) < r)) { near = true; break; }
          }
          if (g.order === 'move' && !g._rcFight && near) { g._rcFight = { x: g.dest?.x ?? RIVER.x, z: g.dest?.z ?? RIVER.z }; g.order = 'attack'; g.focus = null; }
          else if (g._rcFight && !near) { g.order = 'move'; g.dest = g._rcFight; g.focus = null; g._rcFight = null; }
        }
      }
      if (F.riverAid && live(F.mzR) && F.mzR.order === 'attack') { F.mzR.order = 'hold'; F.mzR.anchor = { x: RIVER.x, z: RIVER.z + 3 }; F.mzR.focus = null; F.mzR.facing = Math.PI; }
      //   本人が堤で南岸へ回る足軽と斬り合う間も（act bot で本人は南岸から五十〜七十歩）、射場の筒は水原の下知で放つ
      if (F.riverAid && !F.ending && dist(P.pos, RIVER) <= 80) this.riverFire(rt);
      // 合図の後も射手が届かず斉射が揃わない時は、佐竹勢が長い攻防の末に押し返す。
      // 本人が南岸で合図するまでは進めず、実際に放った回数も変えない。
      // 12/12 06:55 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 描かず 0638-2：救援の段が 497秒に始まり、本人は川を渡って北岸の奥 (−97,−135) まで
      //   寄せ手を追って斬り合い、南岸の射場（八十歩）へ戻らないまま斉射も合図も0で五百八十秒、十八分の打ち切りで負け）：
      //   北岸で本人が自ら三人討つか寄せ手を討った（riverByMe）上で百五十秒たてば、本人の手で佐竹が持ち直したとして同じ押し返しで締める（何もしない本人は進めない・?k10rv=old で前）
      const rvByHand = !K10RV_OLD && F.riverAid && F.riverT0 != null && rt.t - F.riverT0 >= 150 && (F.riverByMe || (rt.stats?.kills || 0) - (F.riverK0 || 0) >= 3);
      if (F.riverAid && (F.riverCommandT != null && rt.t - F.riverCommandT >= 90 || rvByHand) && F.riverShots < 3 && !F.riverFallback) {
        F.riverFallback = true; F.riverRetreatT = rt.t;
        this.retreat(F.riverFoe, { x: -236 * WD, z: -100 });
        for (const u of F.riverFoe.units) if (u.alive) u.fleeing = true;
        if (live(F.gotoB)) this.retreat(F.gotoB, { x: -236 * WD, z: -112 });
        F.satake.order = 'attack'; F.satake.anchor = { x: 48 * WD, z: -100 }; F.satake.seekRange = 60; F.satake.fire = true;
        rt.say('佐竹の使番', '佐竹の先手が押し返した！　敵が退いてゆくぞ', 4);
      }
      //   11/29 08:00 UTC クラウド 鴫野の持ち主（K582 流れ・せっかちの bot --mobile 221・263秒「行き先の印に着いても6秒なにも起きない」）：
      //   後続の筒がまだ堤を来る間に本人が南岸の射場へ着くと、何も起きずに待った → 着いた時に水原が筒の揃うのを告げる（一度だけ）
      //   1/02 06:30 UTC クラウド 鴫野の持ち主（K582 段⑤・せっかち bot 七本に三本）：射場を越えて川へ入った本人が、今福の寄せ手の筒と体当たりで十秒で倒れた
      //   （水の中は足を取られて一太刀ごとによろける＝waterSlow）。止める物が無かった → 射場の南の川へ入ったら水原が戻れと呼ぶ（二十秒に一度・数も強さも同じ）。?k0102kw=0 で前
      //   同 07:05：射場（x 76.8＝48×WD1.6）から四十m では、せっかちの倒れた川の真ん中 (34,−83・四十五m) で出なかった（_shig_kwprobe.mjs TP=1 で十六秒無言）→ 六十m
      if (!K0102KW_OFF && F.riverAid && !F.ending && P.pos.z < RIVER.z - 5 && dist(P.pos, RIVER) < 60 && !(F._kwT > rt.t) &&
          rt.world.waterFootDepthAt?.(P.pos.x, P.pos.z, P.pos.y) > 0.15) {
        F._kwT = rt.t + 20;
        rt.say('水原親憲', '川へ入るな、狙い撃たれるぞ！　射場へ戻れ、筒で撃ち払う！', 3.2);
      }
      if (F.riverAid && !F.riverArriveSaid && !F.ending && dist(P.pos, RIVER) < 14) {
        F.riverArriveSaid = true;
        if (!F.riverShots) rt.say('水原親憲', 'よう来た。筒が揃い次第、攻めの合図で川越しに放つぞ', 3);
      }
      const k = F.w5N - aliveN(F.take);
      // 「二の柵の跡で踏みとどまる」は、本人もその持ち場を確保してから果たす。
      // 段④と同じ上限：百二十秒を過ぎて戦える竹田勢が二の柵の跡の東に残っていなければ、六割に届かなくても踏みとどまったとする（act bot で段⑤が225秒の回）。
      const heldPast = rt.t - F.stepT >= 120 && !(F.take && F.take.units.some((u) => fighting(u) && u.pos.x > HOLD.x - 24));
      //   11/29 07:20 UTC クラウド 鴫野の持ち主（K582 流れ・せっかちの bot --mobile 212〜286秒の74秒「任務札が変わらず敵もいない」・267秒 行き先に着いて六秒なにも起きない）：
      //   竹田勢を味方が先に崩し本人が一人も討たないと F.playerFight5 が立たず、二の柵の跡に着いても今福の救援が始まらなかった
      //   → 戦える竹田勢が残らず段⑤に入って二十五秒たてば、本人が討たなくても二の柵の跡に着いた時に救援を始める（数・強さは変えない）
      const takeGone = !(F.take && F.take.units.some(fighting)) && rt.t - F.stepT >= 25;
      // 残兵が持ち場の近くで動けなくなると、押し返しの判定がいつまでも成立しない。
      // 本人が戦い、二の柵を三分守った時は残兵を退かせて今福へ向かう。
      const atHold = dist(P.pos, HOLD) < 22 || P.pos.x > HOLD.x - 32 && P.pos.x < HOLD.x && Math.abs(P.pos.z) < 14;
      const takeTimeout = F.takeReady && F.playerFight5 && atHold && rt.t - F.stepT >= 180;
      if (takeTimeout && !F.riverAid) {
        for (const g of [F.take, F.takeB]) if (live(g)) this.retreat(g, { x: -150 * WD, z: 0 });
        rt.say('須田長義', '竹田勢は退いた！　今福の佐竹を助けるぞ！', 3);
      }
      // 退いた残兵が西に残っていても、二分間持ち場を守って押し返せば救援へ移れる。
      // 分割して現れる竹田隊が揃う前に、空の隊を撃退済みと判定しない。
      const mine5 = (rt.stats?.kills || 0) - (F.k5 ?? (rt.stats?.kills || 0));
      const s5t = !K10S5_OLD && F.takeReady && !F.riverAid && mine5 < 3 && rt.t - F.stepT <= 100;
      if (F.take && s5t !== !!F._s5t) { F._s5t = s5t; F.take.defMultNpc = s5t ? 3 : 0; if (s5t) for (const u of F.take.units) if (u.name === '竹田永翁') u.heroWaitS = 150; }
      const mineOk5 = K10S5_OLD || mine5 >= 3 || rt.t - F.stepT > 100 || takeGone || heldPast;
      if (F.takeReady && mineOk5 && (k >= Math.round(F.w5N * 0.6) || heldPast || takeGone || takeTimeout) && (F.playerFight5 || takeGone || heldPast || rt.t - F.stepT >= 120) && !F.riverAid && atHold) this.riverAid(rt);
      // 戦える寄せ手が北岸を実際に退くまで救援を終えない。
      // 手傷で動けない兵まで退き口への到着を求めると、一人残るだけで救援が終わらない。
      const riverClear = F.riverAid && !F.riverFoe.units.some((u) =>
        u.alive && !u.gone && !u.surrender && !u.captured && !u.woundOut && !u.rearWound && !u.evacuatedWound && !u.dying &&
        (!u.fleeing || u.pos.x > RIVER.x - 10));   // 11/28：逃げ手が川の西四十歩まで去るのを南岸で待った（二十秒あまり立ち尽くす）→ 十歩に
      // 三度の実射で崩した後は、北岸の一人が退路に詰まっても延々待たない。
      // 参戦・押し返し・実射を済ませた場合だけ、退却開始から一分で締める。
      //   11/19 07:15 UTC クラウド持ち主（描かずの足跡）：三度目の斉射で十八人が崩れて西へ去っても、川岸の一人（足を止めた逃げ手）が x 60〜75 に残り、
      //   本人は南岸で三十秒あまり何もできず待った。崩れて二十五秒、戦列に戻る者がおらず北岸に残る逃げ手が二人までなら締める。
      //   11/28 クラウド 鴫野の持ち主（描かずの足跡）：三度目の斉射の後も南岸で二十五秒立ち尽くした（235→260秒・止まりに数えられた）→ 十秒に
      let riverLeftN = 0, riverLeftFleeing = true;
      if (F.riverAid) for (const u of F.riverFoe.units) {
        if (u.alive && !u.gone && !u.woundOut && !u.rearWound && !u.dying && u.pos.x > RIVER.x - 40) {
          riverLeftN++;
          if (!u.fleeing) riverLeftFleeing = false;
        }
      }
      const riverRetreated = (F.riverShots >= 3 || F.riverFallback) && F.riverRetreatT != null && (rt.t - F.riverRetreatT >= 60 ||
        rt.t - F.riverRetreatT >= (K582VO_OFF ? 10 : 6) && riverLeftN <= 2 && riverLeftFleeing);
      // 南岸で安全を確かめ、戦える敵がいない状態が十秒続けば救援を締める。
      const riverConfirmed = F.riverSecured && F.riverSecuredT != null && rt.t - F.riverSecuredT >= 10
        && !F.riverFoe.units.some(fighting);
      //   本人が寄せ手を自ら討って北岸を空けた時も締める（act bot 852秒：寄せ手0のまま本人が南岸の合図をせず二百秒）
      //   11/21 クラウド持ち主（せっかちの bot 段⑤ 181〜253秒の72秒、任務札が変わらず敵もいない）：締めの条件が揃っても
      //   rt.t 240 の床まで何も無いまま待たせた。条件が揃って十秒続けば、240秒より前でも締める。
      const riverDone = (riverClear || riverRetreated || riverConfirmed) && (F.riverShots >= 1 || F.riverSecured || F.riverByMe || F.riverFallback);
      if (!riverDone) F.riverDoneT = null; else if (F.riverDoneT == null) F.riverDoneT = rt.t;
      if (riverDone && (rt.t >= 240 || rt.t - F.riverDoneT >= 10)) this.win(rt);
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) { F.ek++; if (k?.isPlayer && (F.step !== 1 || !(rt.killHitT <= F.stepT))) F['playerFight' + F.step] = true; } else F.ak++;
    if (v.name === '井上頼次') F.inoByMe = !!k?.isPlayer;
    if (v.group?.riverAid && v.team === 1 && k?.isPlayer) F.riverByMe = true;
    if (v.name === '穴澤盛秀' && !F.ending) rt.say('足軽', '大坂方の穴澤盛秀、堤の上で討たれたぞ！', 3);
    KIT.carrion(rt, v);
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name && !rt.flags.ending) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },

  // ③は退く下知を優先し、性格の突進で追手へ引き返さない。
  // 12/26 10:20 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_wavepin・act bot --mobile 描かず 五本のうち二本：段⑤で本人が二の柵の跡から西へ (−4)→(−91)・(−55)→(−173) と流れ、
  //   竹田勢の残り十一人のまま今福の救援が始まらず 1080秒の打ち切りへ。戦の頭〔botBrain〕は leash で印〔東〕へ歩かせていたのに、
  //   後に重なる共通の性格の癖〔playbot HABIT.act の「打ち込む者へ向き詰める」「三十m 内の敵へ突進」〕と避け足〔cover〕が西の新手・竹田の後備へ向き直らせていた）：
  //   段④⑤（南岸の救援の前）で本人が持ち場の線の西四十m より先へ出た時は、三十m 内へ戻るまで「持ち場へ戻る」扱いにして癖と避け足を重ねない（bot だけ・人の遊びは同じ・?k1226lb=0 で前）
  botEvacuating: (rt) => rt.flags.step === 3 && !rt.flags.ending || shigBack(rt),
  botNoCover: (rt) => shigBack(rt),
  // bot：近い敵を突き、いなければ段の行き先へ
  botBrain(b, inp, { goTo, patientStrike, canStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.step || F.ending) return;
    // 12/26 12:35 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1218：812秒 達成 討19 だが終いの逆寄せ 698〜812秒、波の頭は堤の西 (−111〜−10) で本人を狙うのに、
    //   本人は (−57,−88) から南岸の射撃位置 (65,−70) へ東へ歩き、波と 106→120m 離れて討0・侍大将は味方が討った）：続きの段が済んだ後（k652m 'done'）も
    //   F.riverAid が立ったままで、戦の頭が南岸の射撃位置へ歩く枝に入り、行き先のピン（波の侍大将・一番近い新手）を見ていなかった
    //   → 続きの段が済んで逆寄せの波が立つ間は南岸の枝に入らず、下の近い敵とピンの決まりへ（bot だけ・数・強さは同じ・?k1226rw=0 で前）
    const rwWave = F.k652m === 'done' && !/[?&]k1226rw=0\b/.test(globalThis.location?.search || '') && !!jikanPin(b);
    // 12/28 T14：続きの段が動いている間（k652m 'on'）は、任務の印がもう新しい敵を指している。南岸に立ち続けず印へ向かう（bot だけ・?k582vo=0 で前）
    const next = !K582VO_OFF && F.k652m === 'on';
    if (F.riverAid && !rwWave && !next) {
      inp.guardHold = false;
      // 南岸への道を塞ぐ足軽は斬り払ってから進む
      const cut = riverIntr(b) && F._rvI || live(F.riverCut) && b.army.nearestEnemy(u, 7, (o) => fighting(o) && o.group === F.riverCut);
      if (cut) {
        const d = Math.hypot(cut.pos.x - u.pos.x, cut.pos.z - u.pos.z);
        p.yaw = Math.atan2(cut.pos.x - u.pos.x, cut.pos.z - u.pos.z);
        if (d > 2.2) goTo(p, inp, cut.pos.x, cut.pos.z, 2.2); else inp.k.delete('KeyW');
        patientStrike(p, inp, cut, d, true);
        return;
      }
      if (dist(u.pos, RIVER) > 12) goTo(p, inp, RIVER.x, RIVER.z, 8);
      else {
        // 入力は次のコマにも残る。川岸で前進を解き、装填を待つ間も射撃位置を守る。
        inp.k.delete('KeyW');
        if (b.t >= (F.riverNext || 0)) inp.leftPressed = true;
      }
      return;
    }
    // 12/26 13:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0950 の564秒〔失〕「持ち場の務めを果たせず」：逆寄せの段の 524〜564秒、本人は (25,−9〜−10)＝三の柵の井楼の板囲いの内で
    //   四十秒突き続け鉄砲を受けて命100→87・段の組へ寄れなかった。K10YI は印を梯子口へ出すが、九m 内の敵を斬る頭が先に立ち、囲いの内から出なかった）：
    //   囲いの内に居る間は斬り合いより先に梯子口から出る（真ん中へ寄せてから外へ二・六m・bot だけ・数・強さは同じ・?k1226yx=0 で前）
    if (!/[?&]k1226yx=0\b/.test(globalThis.location?.search || '') && !(F.step === 2 && F.inoU?.alive)) {
      const YX = F3 - 5, YZ = -8.8, dx = u.pos.x - YX, dz = u.pos.z - YZ;
      if (Math.abs(dx) < 1.3 && Math.abs(dz) < 1.3) {
        inp.guardHold = false; b._k1226yxN = (b._k1226yxN || 0) + 1;
        if (Math.abs(dx) > 0.25 && dz < 0.9) goTo(p, inp, YX, YZ + 0.6, 0.15); else goTo(p, inp, YX, YZ + 2.6, 0.3);
        return;
      }
    }
    // 井上も味方と同じ攻撃で討てる守将。遠くても持ち場へ詰める。
    // 12/19 15:05 UTC クラウド 鴫野の持ち主（act bot 1451：段⑤の 627秒から打ち切りの 1080秒まで本人が三の柵の井楼の脚の間 (24〜25,−8〜−10) で
    //   届かない一人を斬り続け、二の柵の跡へ戻らず今福の救援が始まらなかった）：同じ一人を二十秒斬って討てなければ三十秒その者を外す（bot だけ・?k10yg2=old で前）
    const skip = !K10YG2_OLD && (b._k10skip ||= new Map());
    // 12/20 01:00 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0044-3・0049-3：段⑤で竹田勢の残り十一人のまま、本人が九歩内の敵を次々に追って
    //   堤の南を西へ (51,5)→(−170,−16) と二百m 離れ、二の柵の跡に居ないので今福の救援が始まらず 1080秒の打ち切りで任務失敗）：
    //   段④・段⑤（南岸の救援の前）は二の柵の跡から西三十二m より先の敵を追わない（bot だけ・?k10lsh=old で前）
    const leash = !/k10lsh=old/.test(globalThis.location?.search || '') && (F.step === 4 || F.step === 5 && !F.riverAid);
    const ok = (o) => fighting(o) && (!o.invuln || F.step === 2 && o === F.inoU) && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3 && !(skip && skip.get(o) > b.t) && !(leash && o.pos.x < HOLD.x - 32);
    const inoue = F.step === 2 && F.inoU && ok(F.inoU) ? F.inoU : null;
    // 12/25 08:25 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_s5head：段⑤の 389〜404秒、本人は二の柵の跡の印 (44,−2) に立ち、竹田勢の残り四人が八〜十m に居るのに
    //   bot は九m 内しか狙わず十五秒立ち、s5d の寄せも「十八m 内に居る」で掛からなかった）：段④⑤で印の十m 内に立つ時は、二十m 内の敵へ自分から寄る（bot だけ・?k10b20=old で前）
    const e = F.step === 3 ? null : inoue || b.army.nearestEnemy(u, 9, ok) || ((F.step === 4 || F.step === 5) && !/[?&]k10b20=old\b/.test(globalThis.location?.search || '') && dist(u.pos, this.missionPin(b) || MIZU) < 10 ? b.army.nearestEnemy(u, 20, ok) : null);
    if (skip) {
      if (e !== b._k10e) { b._k10e = e; b._k10e0 = b.t; }
      else if (e && b.t - b._k10e0 > 20) { skip.set(e, b.t + 30); b._k10e = null; }
    }
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const w = d > 2.2 && yagDetour(u.pos, e.pos.x, e.pos.z);   // 井楼の囲いをはさむ敵へは脇の道から
      if (w) goTo(p, inp, w.x, w.z, 0.8); else if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      // 12/25 11:05 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_288：段④の 250〜300秒、本人は来援の一〜五m に五十秒居て討1。
      //   patientStrike は敵の隙〔cd・よろめき・ほかを狙う〕を待つだけで、本人を狙ったまま振らずに立つ敵には一度も打たない＝台帳 12/24 の _shig_kite と同じ形）：
      //   段④⑤（南岸の救援の前）で届く敵が一・二秒振りかぶりも振りもせず立つ間は、こちらから打つ（bot だけ・人の遊びは同じ・?k10st=old で前）
      if ((F.step === 4 || F.step === 5) && !inp.leftPressed && canStrike && !/[?&]k10st=old\b/.test(globalThis.location?.search || '') && d < (p.weapon === 'sword' ? 1.9 : 2.8)) {
        const atk = (e.atk && e.atk.target === u) || (e.swing && !e.swing.done && e.swing.target === u) || (e.charging && e.target === u);
        if (atk) b._k10st = null;
        else {
          if (!b._k10st || b._k10st.e !== e) b._k10st = { e, t: b.t };
          if (b.t - b._k10st.t > 1.2 && canStrike(p, e) && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35) {
            inp.guardHold = false; inp.leftPressed = true; b._k10st.t = b.t; b._k10stN = (b._k10stN || 0) + 1;
          }
        }
      }
      return;
    }
    inp.guardHold = false;
    const t = this.missionPin(b) || MIZU;
    // ③の印は x=70、達成は x>69。二歩手前で止まると x=68 のまま退き終えられない。
    goTo(p, inp, t.x, t.z, F.step === 3 ? 0.5 : 2);
    // 味方が先に全滅させた持ち場でも、本人の攻めの操作で確保を確認する。
    if ((F.step === 1 || F.step === 4 || F.step === 5) && dist(u.pos, t) < 8) inp.leftPressed = true;
  },
};

// 兵数は諸説。上杉勢およそ五千、柵を守る井上頼次の手およそ二千、来援の大野治長らおよそ一万二千
k10_shigino.force = (rt) => {
  const F = rt.flags, big = (F.step || 0) >= 3;
  const b0 = big ? 14000 : 2000;
  // 11/28 23:10 UTC クラウド 鴫野の持ち主（K652①「急に減る」）：勝った刻に敵の残りを三千に決め打ちしていたので、描かずの通しで 7000→3000 と一度に減った。
  //   豊臣勢は討たれずに城へ退いたので、勝った後も討死の数え（ek）のまま減らす
  return { a: Math.max(2000, Math.round(5000 - (F.ak || 0) * 20)), a0: 5000, b: Math.max(0, Math.round(b0 - (F.ek || 0) * 25)), b0 };
};
k10_shigino.canSkip = (rt) => (!rt.flags.step && rt.t > 3 ? '下知まで待つ' : '');
k10_shigino.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k10_shigino.history = '慶長十九年（1614）十一月二十六日、大坂冬の陣。大坂城の東の鴫野は低い湿地で、大軍は大和川沿いの堤の上しか動けなかった。豊臣方は堤に三重の柵を作り、井上頼次に守らせた。\n上杉景勝の軍の先手、須田長義・安田能元らが柵を次々に奪い、井上頼次は討ち死にした。城から大野治長・渡辺糺・竹田永翁・木村宗明・穴澤盛秀らが一万二千で来援し、上杉の先手は一の柵まで押し戻された。二番手の水原親憲が堤の左右から鉄砲を一斉に放ち、安田能元が槍で突き入って押し返した。\n家康は上杉に「退いて休み、堀尾忠晴と代われ」と命じたが、景勝は戦の最中に退かぬと拒んだ。堀尾・丹羽長重・榊原康勝らの助けも加わり、豊臣方は城へ退いた。同じ日、大和川の北の今福で佐竹義宣らが木村重成・後藤基次に押されると、上杉の鉄砲隊が大和川の中州から川越しに撃ちかけ、佐竹勢を助けた。';
k10_shigino.bushou = [{ name: '井上頼次', g: /頼次/ }, { name: '渡辺糺', g: /渡辺糺/ }, { name: '竹田永翁', g: /永翁/ }];

const st = (n) => (rt) => (rt.flags.step ?? 0) >= n;
STAGES[ID] = [['一の柵・二の柵の鉄砲衆を討つ'], ['三の柵の井楼の下で井上頼次を討つ', st(2)], ['堤を東へ退き、水原親憲の鉄砲の後ろに付く', st(3)], ['渡辺糺・木村宗明の隊を二の柵の跡まで押し返す', st(4)], ['二の柵の跡で竹田永翁の隊を討ち、大和川南岸から今福を救う', st(5)]];
// 倒す数（kaito 11/2 O）：段が進む判定と同じ数え方（stages.js）
KILLS[ID] = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  if (F.step === 1) {
    // 各柵で六割ずつ。片方の余分な戦果で、もう片方も済んだ表示にしない。
    let down = 0, need = 0;
    for (const [i, g] of [F.g1, F.g2].entries()) {
      const n = Math.round(F.w1N[i] * 0.6);
      need += n;
      down += Math.min(n, Math.max(0, F.w1N[i] - aliveN(g)));
    }
    return [down, need];
  }
  if (F.step === 4 && !F.back4) return cut(F.w4N, sumN(F.wata, F.kimu), F.w4N - Math.round(F.w4N * 0.6));
  // 今福救援へ移った後は、済んだ竹田隊の討伐数を目標に重ねない。
  if (F.step === 5 && !F.riverAid) return cut(F.w5N, aliveN(F.take), F.w5N - Math.round(F.w5N * 0.6));
  return null;
};

export { k10_shigino };
export default k10_shigino;
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
// 本戦が長引いても、続きの目標を戦の経過時間だけで飛ばさない。
// 続きの各段は定められた刻限で締め、残った敵は城へ退く。
const shiginoUpdate = k10_shigino.update;
k10_shigino.update = function (rt, dt) {
  const C = rt.flags.k652m === 'on' && rt.flags.dp?.cur;
  const P = rt.player?.u;
  // 南岸から堤の西へ新手を迎えに行く間も、敵へ向かう務めとして数える。
  // 遠くに湧く新手に届く前に刻限となり、攻めていた人が負けるのを防ぐ。
  let advancing = false;
  if (C?.s?.kind === 'fight' && P?.alive && !P.gone) {
    const prev = C.shiginoPrev;
    if (prev && P.pos.x < prev.x - 0.001 && Math.abs(P.pos.z) < 32) {
      advancing = C.groups?.some((g) => !g.routed && g.units.some((u) => fighting(u) && u.pos.x < P.pos.x && dist(u.pos, P.pos) < 120));
    }
    if (prev) { prev.x = P.pos.x; prev.z = P.pos.z; }
    else C.shiginoPrev = { x: P.pos.x, z: P.pos.z };
  }
  // 持ち場を離れて新手に攻めかかる間も、近くで攻撃していれば務めに数える。
  if (C?.s?.kind === 'fight' && C.at && P?.alive && !P.gone &&
      Math.hypot(P.pos.x - C.at.x, P.pos.z - C.at.z) >= 44 &&
      (advancing || C.groups?.some((g) => !g.routed && g.units.some((u) => fighting(u) && (dist(u.pos, P.pos) < 12 || (P.swing || P.atk || rt.army.time - (P.gunShotAt ?? -100) < 1) && dist(u.pos, P.pos) < 35))))) {
    C.nearT = (C.nearT || 0) + dt;
  }
  // 12/24 15:30 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_wave.mjs：続きの段 i=9 の 727〜781秒、九人の寄せ手が堤の上 (−200〜−156, −8〜17) に留まり、
  //   田の本人 (−177〜−135, −11〜−54) と二十〜三十m のまま五十余秒・討0＝斬り合う相手が来ない）：本人の三十m 内に寄せ手の立つ者が居る間は、その組を「当たれ」に替えて
  //   本人の辺りへ寄せる（段④の来援と同じ手。数・強さは同じ）。?k10dpa=old で前
  if (C?.s?.kind === 'fight' && P?.alive && !P.gone && !/[?&]k10dpa=old\b/.test(globalThis.location?.search || '')) {
    for (const g of C.groups || []) if (!g.routed && !g.retreatOnly && g.order !== 'flee' && g.units.some((u) => fighting(u) && dist(u.pos, P.pos) < 30)) {
      if (g.order !== 'attack' || (g.seekRange ?? 0) < 40) { g.order = 'attack'; g.dest = null; g.path = null; g.seekRange = 40; g.aggro = Math.max(g.aggro ?? 0, 16); }
    }
  }
  return shiginoUpdate.call(this, rt, dt);
};
// 12/23 18:10 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1752-2：段⑤が 325→722秒と長引き、その後の続きの段五つ（一つ六十六秒）を
//   全部回して 1049秒＝十八分の打ち切り（1080秒）の三十秒前に締まった）：樫井と同じ spec.endBy で、続きの段は 960秒（十六分）までに収める
//   （早く進んだ回は今まで通り五つ全部・長引いた回だけ後ろの段を減らす。数・強さは同じ）。?k10eb=old で前
if (!(typeof location !== 'undefined' && /[?&]k10eb=old\b/.test(location.search)) && MORE.k10_shigino && MORE.k10_shigino.endBy == null) MORE.k10_shigino.endBy = 960;
// 12/24 21:20 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 1952：続きの段の 280→872秒に本人の討1「斬り合う相手が少なくて退屈」・
//   足跡 _shig_kite：段の頭は一番近い敵が五十〜六十六m 先を歩いて来るだけ）：新手の出所は本人から百二十五歩先の堤の上で、六十秒の段の半分を歩いて終えていた
//   → 見えない所なら六十〜百十歩の近い方から先に選ぶ（堤の上・西＝大坂の側は同じ。無ければ前の決まり。数・強さは同じ）。?k10near=old で前
if (!(typeof location !== 'undefined' && /[?&]k10near=old\b/.test(location.search)) && MORE.k10_shigino?.fromAt) {
  const farFrom = MORE.k10_shigino.fromAt;
  MORE.k10_shigino.fromAt = (rt, P0, d) => {
    const P = rt.player?.u?.pos || P0, W = rt.world;
    for (const k of [60, 75, 90, 110]) for (const z of [0, -6, 6]) {
      const q = { x: P.x - k, z };
      if (q.x < -200) continue;
      if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0.3)) continue;
      if (!seenSpot(rt, q.x, q.z)) return q;
    }
    return farFrom(rt, P0, d);
  };
}
moreSteps(k10_shigino, MORE.k10_shigino);
const shiginoMoreWin = k10_shigino.win;
k10_shigino.win = function (rt, ...args) {
  if (!rt.flags.k652m && !rt.flags.ending && !rt.over && rt.player.u.alive && !rt.player.u.gone) rt.objDone('s5');
  return shiginoMoreWin.call(this, rt, ...args);
};

// 12/12 06:50 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 描かず 0632：逆寄せ 709〜846秒の二波とも本人の討0・波の芯が 97→197m と遠ざかり、
//   831秒に「行き先に着いても何も起きない」★★）：共通の出所（k830WaveSpot）はカメラの側＝本人の東（上杉の後ろ）に新手を出し、
//   堤の上の味方の列に吸われて本人まで届かなかった。豊臣の新手は大坂の側（西）から堤を寄せる＝本人の西の堤の上で、
//   画面に見えない一番近い所（九十五〜五十五m）から出す。数・強さは同じ。?k10wave=old で前
const K10WAVE_OLD = typeof location !== 'undefined' && /[?&]k10wave=old\b/.test(location.search);
k10_shigino.k780WavePlace = (rt, p) => {
  if (K10WAVE_OLD) return null;
  const lim = Math.round(240 * WD) - 12;
  for (const k of [55, 65, 80, 95]) {
    const x = Math.max(-lim, p.x - k);
    if (!seenSpot(rt, x, 0)) { shigWavePop = !K10WP2_OLD; return { x, z: 0 }; }
  }
  shigWavePop = false;
  return { x: Math.max(-lim, p.x - 95), z: 0 };
};
// 12/25 06:40 UTC クラウド 鴫野の一時間の持ち主（足跡 _shig_lead・act bot --mobile 描かず 0616 と 0628：逆寄せの侍大将が堤の南の田 (−76,−67)・(−143,−65) から
//   北へ歩いて現れ、本人は堤の西で討0のまま 59→162m 離れた）：選んだ堤の上の出所（画面に映らない西の五十五〜九十五m）を共通の隠し（spawn_hide.js の端の陣から歩かせる）が
//   南の田の端へ移していた → 映らない出所を選べた時だけ、そこに組む（信貴山・木津川口と同じ def.k780PlacePop。映る所しか無ければ前の通り隠しに任せる）。数・強さは同じ。?k10wp2=old で前
const K10WP2_OLD = typeof location !== 'undefined' && /[?&]k10wp2=old\b/.test(location.search);
let shigWavePop = false;
Object.defineProperty(k10_shigino, 'k780PlacePop', { configurable: true, get: () => shigWavePop });

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { needMe } from './need_cue.js';
import { nokoriTeki } from './k1226_teki.js';
import { foeWakeHold } from './ally_follow.js';
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
// 12/24 K1224SD（台帳 K835 の【難】鴫野①：堤を駆ける本人に先手が付けず、段②の頭に一人になる）：持ち場は四〜六歩先なので兵は歩き足（u.speed）で進み、組の速さや持ち場を替えても足が上がらなかった
//   → ①②の間、本人が十四m より先へ出たら、組の要と遅れた須田の先手の兵の足をいっしょに上げる（手勢の mineFollow と同じ手）。八m に戻れば元へ。斬り合う兵には触らない。数・強さは同じ。?k1224sd=0 で前
const K1224SD = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1224sd') : true);
function sudaCatch(rt, F, P, dt) {
  if (!K1224SD || (F.sdT = (F.sdT || 0) - dt) > 0) return;
  F.sdT = 0.5;
  const g = F.suda; if (!live(g)) return;
  const on = F.step === 1 || F.step === 2;
  if (!on && !F.sdOn) return;
  F.sdOn = on;
  // 要（持ち場の点）も glideHold が一秒二m で運んでいて、兵だけ・要だけを速めても片方が引き止める → 離れている間は要も駆け足で運ぶ
  const c = g.center(F._sdC || (F._sdC = {})), lag = on && c.x - P.pos.x > (F.sdLag ? 8 : 14);
  if (lag !== !!F.sdLag) { F.sdLag = lag; if (lag) { F.sdG0 = [g.speed, g.paceFree]; g.speed = 5.6; g.paceFree = true; } else { g.speed = F.sdG0[0]; g.paceFree = F.sdG0[1]; } }
  // 運び（marchPace）は遅れた兵を見て一秒三m までに落とすので、その分を足す（合わせて五・五m ほど＝兵の足 6 より遅い）
  //   ①の持ち場は二の柵の手前までなので、離れている間は行き先を本人の六m 後ろまで伸ばす
  if (lag) {
    const q = g._glideTo, tx = Math.min(q ? q.x : g.anchor.x, P.pos.x + 6), d = g.anchor.x - tx;
    if (q) q.x = tx;
    if (d > 3) g.anchor.x -= Math.min(d - 2, q ? 1.25 : 2.75);
  }
  for (const u of g.units) {
    if (!u.alive || u.mounted) continue;
    const back = u.pos.x - P.pos.x, near = u.target && u.target.pos && dist(u.pos, u.target.pos) < 5;
    const go = on && !near && !u.atk && !u.bind && back > (u._catchRun ? 8 : 14);
    if (go && !u._catchRun) { u._sdRun0 = u.run; u._sdSpd0 = u.speed; u._catchRun = 6; u.run = Math.max(u.run || 0, 6); u.speed = Math.max(u.speed || 0, 5); }
    else if (!go && u._catchRun && u._sdRun0 !== undefined) { u.run = u._sdRun0; u.speed = u._sdSpd0; u._sdRun0 = undefined; u._catchRun = 0; }
  }
}
// 12/12 12:20 クラウド 鴫野の一時間の持ち主（台帳 11:58 の未「せっかちの遊び手で段①〜④を本人の討ち取り0のまま進む」）：
//   柵・井上・二の柵の跡の印は斬り合いの只中にあり、印に着いただけで「した」に数えて段が進んでいた（112/218/243/316秒・各段の討0）
//   → 印に着いた後は、一人討つ・刃を六秒振る・四十五m 内の敵が十秒いない、のどれかまで預かる（clearOnly）。段③の退きは行き先へ着く段なので今まで通り（?k10jb=old で前）
const K10JB_OLD = typeof location !== 'undefined' && /[?&]k10jb=old\b/.test(location.search);
// K1226AR（12/26 試し遊び j の2）：上の clearOnly は、味方が討ち散らした柵の印に立って十秒いれば済んでいた（歩くだけで①が進む）
//   → ①②④は八尾若江と同じ討つ段（本人が討つ・当てる・弓鉄砲・刃を六秒。段の備が倒れるか逃げた後は一振り）。③の退きは着けば済むまま。
//   預かり中は共通の知らせ（need_cue.js）。止まって二十秒の本人が、段の敵が尽きた場では残る敵を指し（k1226_teki.js）、戦場に敵が一人も居ない時だけ印まで自分の足で歩いて進む。?k1226aruku=0 で前
const K1226AR_OFF = typeof location !== 'undefined' && /[?&]k1226aruku=0(&|$)/.test(location.search);
const k1226Spent = (g) => !g || g.routed || !g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut);
const k1226Gs = (F, n) => (n === 1 ? [F.g1, F.g2] : n === 2 ? [F.ino, F.inoG] : [F.wata, F.kimu]).filter(Boolean);
const k1226Fight = (rt, n) => !K1226AR_OFF && rt.def === k10_shigino && (n === 1 || n === 2 || n === 4);
jibunGate(k10_shigino, K10JB_OLD ? {} : { clearOnly: true, free: (rt, n) => n === 3,
  fight: k1226Fight, hand: !K1226AR_OFF,
  gone: (rt, n) => { const gs = k1226Gs(rt.flags, n); return gs.length > 0 && gs.every(k1226Spent); } });
if (!K1226AR_OFF && !K10JB_OLD) k10_shigino.needCue = (rt, n, held, key) => {
  if (!held || !k1226Fight(rt, n)) return;
  const at = n === 1 ? { x: F2, z: 0 } : n === 2 ? INOUE : HOLD;
  needMe(rt, key, at, n === 1 ? '二の柵' : n === 2 ? '三の柵' : '二の柵跡', n === 2 ? HOLD : null).push(...nokoriTeki(rt, k1226Gs(rt.flags, n)));
};
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k10_shigino, [['大和川', RIVER], ['一の柵', MIZU], ['二の柵', HOLD]]);
// 12/19 09:05 UTC クラウド 鴫野の持ち主（act bot --mobile 0856：逆寄せの四波とも本人から 53→132m と離れていき討0・段⑤の討0）：
//   波の頭と本人の所・号令を十五秒ごとに記録へ足す（記録だけ・動きは変えない）
k10_shigino.k780WaveTick = (rt, W) => {
  const g = W?.g, me = rt.player?.u, L = rt._k780j?.log;
  if (!g || !me || !L || rt.t - (g._sgHL ?? -99) < 15) return;
  g._sgHL = rt.t; let h = null, hd = Infinity;
  for (const u of g.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < hd) { hd = d; h = u; } }
  if (h) L.push(`${rt.t | 0}:頭(${h.pos.x | 0},${h.pos.z | 0})${g.order}${h.target ? '的' + (h.target === me ? '本' : h.target.team === me.team ? '味' : '') : ''}本人(${me.pos.x | 0},${me.pos.z | 0})`);
};
// 12/26 00:30 UTC クラウド 鴫野の一時間の持ち主（K1497「チェックマークが頻繁に現れると簡単すぎて離脱」：act bot --mobile 0014＝段①②④⑤の後、
//   続きの五段が 603・669・735・791・857秒と六十秒ごとに〔済〕を出し、一戦の印が九つ）→ 岩石城・千石堀・一宮・根来と同じ共通の quietWin で、
//   続きの段は終いの段だけ〔済〕・前の段は勝てば黙って次の札へ。刻切れで本人がその段で一人も討たずに過ぎた段も印を出さない（timeoutNoMark）。
//   段・敵の数・強さ・刻限は同じ。?k1226qw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1226qw=0\b/.test(location.search)) && MORE.k10_shigino) Object.assign(MORE.k10_shigino, { quietWin: true, timeoutNoMark: true });
// 12/26 21:20 UTC クラウド 鴫野の一時間の持ち主（台帳 20:40 の未 K658・K804「戦が十二分に届かない」：act bot --mobile 1957・2000・2004 の三本とも
//   逆寄せの一波目で命が二割を切り『退』で締まり 631・684・681 秒）：賤ヶ岳・道明寺・鳶ヶ巣・木津・雑賀・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない
//   （命の下限二割で倒れない・兵の数・強さ・刻は同じ）。?k1226st=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1226st=0\b/.test(location.search))) k10_shigino.k780Stay = true;
// 12/27 02:15 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0157：段⑤に入って十二秒、共通の関〔k1489_gate〕が段④の後の「討たずに段替わり」の貸しで閉じ、
//   赤い「敵」の印〔guidePriority 300〕を一番近い敵＝堤の西 (−25,−6)・田の (−14,−42) に立てた。本人は印どおり二の柵の跡〔x 70〕から西へ七十m 余り一人で出て、
//   竹田永翁の隊と新手の十九人に囲まれ 355秒で倒れた〔武将 78・足軽 57〕。この戦の印は段④⑤とも二の柵の跡の西三十歩〔味方の受けの線〕より先へは出さない決まり）：
//   段④⑤（南岸の救援の前）で、一番近い敵が線〔二の柵の跡の西三十歩〕より西に居る間は関を閉じず貸しを次へ持ち越す（上田 K1226K05CS と同じ口。
//   寄せは段の s4d・s5d が本人の前へ連れて来る・兵の数と強さは同じ）。?k1227g89=0 で前。紙 docs/specs/shigino_g89_1227.md
const K1227G89 = !(typeof location !== 'undefined' && /[?&]k1227g89=0\b/.test(location.search || ''));
k10_shigino.k89Skip = (rt) => {
  const F = rt.flags;
  if (!K1227G89 || !(F?.step === 4 || F?.step === 5 && !F.riverAid)) return false;
  const P = rt.player?.u?.pos; if (!P) return false;
  let b = null, bd = 90;
  for (const g of rt.army.groups) { if (!g || g.team !== 1 || g.routed || g.hidden || !g.count) continue; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.isStruct) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } } }
  return !!b && b.pos.x < HOLD.x - 30;
};
