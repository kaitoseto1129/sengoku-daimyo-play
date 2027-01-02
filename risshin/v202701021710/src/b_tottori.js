// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { kokugen } from './kokugen.js';
import { UX } from './unit_x.js';
import { setCastleMask } from './castle_mask.js';
import { useTerrain } from './asset_manifest.js';
import { timeslipField } from './timeslip_field.js';
import { barkTex, woodTex, thatchTex, groundDetailTex } from './nature.js';
import { rockShape, groundRocks } from './rock_shape.js';
import { pressureTick } from './battle_pressure.js';
import { drawGroundAt, guardDrawCamera, avoidCameraBodies } from './render_camera.js';
// ======================================================================
// 織田家編　鳥取城の戦い（天正九年九月〜十月）
// 羽柴秀吉は因幡の鳥取城を付城と柵で囲み、河口を舟手で塞いで兵糧を断った（鳥取の渇え殺し）。
// 城を守る吉川経家は百日余り耐えたが、城の中は飢えに苦しみ、十月二十五日、城兵の命と引き換えに自害して城を開いた。
// 足軽は羽柴秀吉の手。①夜、千代川の岸に着いた毛利の兵糧舟に火をかける ②兵糧を取りに打って出た城兵を止める
// ③開城の使いを城の木戸まで供する（戦は、ここで終わる）
// 川岸の小競り合いと城兵の出撃は推定復元。史実にない後詰の到着・総攻め・城兵への配膳分岐は置かない。
// 向き：北（-z）に鳥取城の山（久松山）。西（-x）を千代川が海へ流れる。東（+x）に秀吉の本陣（太閤ヶ平）。距離は局地用に縮める
// ======================================================================
import { yamaLift, switchback } from './yamalift.js';
import * as THREE from 'three';
import { groundCells } from './ground_cells.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S as SETTINGS } from './settings.js';
import { nobori, hut, dou, yagura, jinmaku, campfire, tawara, kagaribiBatch, kagaribiShared, farFireDots, kabukimon, tobira, dorui, hyoro, umatsunagi, makeSimpleBatch, finalizeSimpleBatch, solidCircle, castleBoardFence, hatazao, lumber, kobune, swingLeaves, solidRect } from './props.js';
import { siegeApproach } from './b_miki.js';
import { flagTexture, setFlagEra } from './textures.js';
import { castlePart } from './cgt_castle.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { battleEvent, EVENT_FIRE_START, EVENT_MESSENGER } from './battle_events.js';
import { gauss, centerOf, wallLine } from './bhelp.js';
import { SH, shSide, allyGroup, enemyGroup } from './tottori/side.js';   // K661：両軍の側（元の戦は羽柴 team 0・毛利 team 1 のまま。毛利家編 m14 が入れ替える）
import { goten, horiboriHeight } from './castle_parts.js';
import { interiorBase } from './yagura_inside.js';
import { NAKA } from './naka.js';
import { denseCamp } from './castle_bldg.js';
import { TAIKOGAHIRA, TOTTORI_TAIKOGANARA_PLAN, TOTTORI_SEATS, TOTTORI_HOUSES, TOTTORI_DITCHES } from './castles/tottori.js';
import { applyLook, NIGHT, DAWN, dress, gone as groupGone } from './b_inabayama.js';
// 深手で戦えない兵だけが残っても、敵の寄せが続くとは数えない。
// 討死の処理中や転倒中の兵も、突破人数や開城前に待つ残兵に数えない。
const outOfFight = (u) => !u.alive || u.hp <= 0 || u.dying || u.gone || u.downed ||
  u.fleeing || u.woundOut || u.rearWound || u.noTarget;
const gone = (g) => groupGone(g) || g.units.every(outOfFight);
import { volleyAt } from './b_tano.js';
import { placeGroup, placePlayer, moveOrAsk, askThen, bringHorse } from './b_opening.js';
import { camp } from './b_mid.js';
import { campWear } from './kakoi.js';
import { demRelief, demDetail } from './dem.js';
import { dressStage } from './stage_dress.js';
import { isTouch } from './touch.js';
import { pruneFar } from './depth_reserve.js';
import { realCapOf } from './device_tier.js';
import { evPerson } from './b_ev6.js';
import { K6KAWA, sakaMieru } from './k6_kawa.js';
import { install as k15Taiko } from './tottori/taiko.js';   // 15分の構成：導入（太閤ヶ平）
import { wrap as k15Nida, combatReturn as nidaReturn, prep as nidaPrep } from './tottori/nida.js';   // 米の道を断つ段
import { wrap as k15Hunger } from './tottori/hunger.js';   // 渇え殺しの段
import { T7MIERU } from './t7_mieru.js';   // 12/28 T7 K1714（kaito「本陣の幕は城の側を開け」）：太閤ヶ平の幕の西の口と、久松山の頂の山上ノ丸（絵だけ・地面と当たりは旗なしと同じ）。既定で入・?t7mieru=0 で前
import { wrap as k15Kaijo } from './tottori/kaijo.js';   // 開城の余韻
import { k15WrapBot } from './oda15_kit.js';
import { isEn, addEn } from './i18n.js';
// K516 英語版：英語の時だけ鳥取の字の表を読む（日本語の時は読まない）。クラウド 鳥取の持ち主 11/21
if (isEn()) import('./i18n_tottori.js').then((m) => { addEn(m.default); if (tottori.history && m.HISTORY) addEn([[tottori.history, m.HISTORY]]); }).catch(() => {});
import { pressPlayer as ttPress } from './tottori/combat.js';
import { ttx, ttp, TT_HALF } from './tottori/wide.js';   // 12/09 クラウドさ K834：太閤ヶ平と東の囲みだけ東へ伸ばす
let ttDem = null;
useTerrain('dem_tottori', (data) => { ttDem = data; });
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
// 羽柴の手の旗と指物は五三桐（天正十三年の関白の後に五七桐。山崎・賤ヶ岳と同じ。織田の木瓜は信長・信忠の直の手だけ）
const HF = 'kiri53';
// 柵の夜は、追加の夜襲でも月を背にして城道を見渡す。
const K0102TA = typeof location === 'undefined' || !/[?&]k0102ta=0(&|$)/.test(location.search || '');
const FENCE_NIGHT = { ...NIGHT, time: 'night', dir: [-0.25, 0.32, 0.9], sunI: 0.95, hI: 1.45, sun: 0xb8b4ae, hs: 0x8e8478, hg: 0x2e241c,
  sky: 0x121317, fog: 0x18171a, top: 0x08090c, mount: 0x0d0e10, glow: 0 };

const RIVER = [[-70, 200], [-72, 80], [-66, 0], [-74, -90], [-90, -200]];
// 山麓南西の低湿地と、袋川の流れの分かれ（水路）・湿った田（HIST_B。袋川の氾濫原を思わせる）
const BOG = { x: -118, z: 128, r: 58 };
const SUIRO = [[-70, 70], [-92, 104], [-112, 140], [-126, 186]];
// 川岸の東にそそり立つ久松山の麓（46m の急斜面）は、灰色の壁に見せず松と雑木の林にする。
const CLIFF_GROVES = [{ x: -44, z: -60, r: 7, n: 6 }, { x: 58, z: -66, r: 9, n: 6 }, { x: -14, z: -42, r: 12, n: 12 }, { x: -12, z: -62, r: 12, n: 10 }];
function cliffGrove(x, z) {
  for (const g of CLIFF_GROVES) if (Math.hypot(x - g.x, z - g.z) < g.r) return true;
  return false;
}
// 11/18 夜50-34：柵の口（段4）から北東を見ると、仕寄の西と東の久松山の裾（x 26〜82・z -32〜-3）が木の無い灰色の大きな三角の面に見えた
// （連絡帳 cloud-27 の200秒の写真）。道・仕寄・付城・城の曲輪から六歩離れた所だけに、小さな林を格子で置く。共通の木の束を使い回す。
function fenceHillGroves() {
  const out = [], walk = [...LOCAL_PATHS, [[ttx(108), -80], [60, -30], [20, 40]]];
  // 11/19 クラウド持ち主（写真⑥ 265秒・東の柵から北を見る）：林の西の端（x 26）より西、柵の口の真北の裾（x 5〜25・z -30〜-4）がまだ木の無い灰色の斜面だった。
  //   格子を西へ x 5 まで延ばす。道・仕寄・城の曲輪から六歩の空けは同じ。
  for (let x = 5; x <= 82; x += 7) for (let z = -32; z <= -3; z += 6) {
    const jx = x + ((z * 7) % 5) - 2, jz = z + ((x * 3) % 4) - 1.5;
    if (roadDistance(jx, jz, walk) < 6 || siegeClear(jx, jz) || castleClear(jx, jz) || taikoClear(jx, jz)) continue;
    out.push({ x: jx, z: jz, r: 2.6, n: 2 });
  }
  // 11/19 クラウド持ち主（写真⑥ 407秒・開城の使いの坂）：九十九折りの城道の両脇が、木の一本も無い草の斜面だった（久松山は松と雑木の山）。
  //   城道・曲輪・木戸の前から六歩離れた坂にだけ、同じ小さな林を格子で置く。木戸の前の広場（使いと城兵が向き合う所）は空ける。
  for (let x = -22; x <= 46; x += 8) for (let z = -78; z <= -36; z += 7) {
    const jx = x + ((z * 5) % 4) - 1.5, jz = z + ((x * 7) % 3) - 1;
    // 11/19 08:40 クラウド持ち主（07:05 の残り②）：木戸の前の上の坂（z −70〜−78）が草だけだった。空けは使いと城兵が向き合う輪（半径10）だけに狭める。
    if (Math.abs(jx - GATE.x) < 11 && jz < GATE.z + 13) continue;
    if (roadDistance(jx, jz, walk) < 6 || siegeClear(jx, jz) || castleClear(jx, jz) || taikoClear(jx, jz) || cliffGrove(jx, jz)) continue;
    out.push({ x: jx, z: jz, r: 2.6, n: 2 });
  }
  return out;
}
const boggy = (x, z) => Math.max(0, 1 - Math.hypot((x - BOG.x) * 0.9, z - BOG.z) / BOG.r);
const ENV_SPEED = 1.9;                    // 開城の使いの列の坂の歩み（m/秒）
const CASTLE = { x: 10, z: -150 };          // 久松山の山上の陣所
const GATE = { x: 10, z: -84 };
const riverX = (z) => z < 0 ? -66 + z * 8 / 90 : -66 - z * 6 / 80;
const BOATS = [{ x: -54, z: -30 }, { x: -52, z: -8 }];   // 岸に着いた兵糧舟
// 舟と番兵の通り道だけを川岸の持ち場とする。敗走兵を場外まで追わせない。
// 岸の北では、付城をつなぐ柵が水際の近くを通る。柵の川側は囲みの外。柵の切れ目（z -7）を回って出入りする。
const BANK_FENCE_X = (z) => z <= 1 ? -61 + (z + 7) * 5 / 8 : -56 + (z - 1) * 5 / 9;
const beyondBankFence = (x, z) => z > -7 && z < 10 && x < BANK_FENCE_X(z);
// 12/05 クラウド 鳥取の持ち主（せっかち bot --mobile 1154 の 151秒★★：川下の舟 (-54,-30) の川側二歩 (-56,-27) に立つと岸の外と見なされ、
//   放火の札が出ず印「舟へ戻る岸の道」は四m 先を指したまま六秒なにも起きなかった。舟は岸の際（riverX+14.4）に着いているので、
//   舟の四歩半の内は水際の一歩手前（riverX+11.5）まで岸の内とする（水の中は inWaterAt で別に外す）
const boatShore = (x, z) => x >= riverX(z) + 11.5 && BOATS.some((b) => Math.hypot(x - b.x, z - b.z) < 4.5);
// 12/19 クラウド 鳥取の持ち主（act bot --mobile 0339 の POSLOG：段2 の始めに本人が秀吉方の柵（(-50,16)→(0,12)）の内 (-40,16) に居て、
//   岸の内と見なされ舟へ真っすぐ向かい、柵に当たって三百秒動けず舟を焼けずに負け。印「舟へ戻る岸の道」も本人の足もとを指した）：
//   柵の内（囲みの陣の中）は岸と見なさず、戻る道は柵の口（x0〜20）を通して岸道へ（?k1219camp=0 で前）
const K1219BANK = !/[?&]k1219bank=0(&|$)/.test(globalThis.location?.search || '');
const K1219CAMP = !/[?&]k1219camp=0(&|$)/.test(globalThis.location?.search || '');
const K1219MOUTH = !/[?&]k1219mouth=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 04:50 UTC クラウド 鳥取の持ち主（act bot --mobile 0445 の617秒★★：使いの段の間、使いの供の羽柴勢五人が move のまま行き先無しで (88,-66) に重なり10組）：
//   締めの前でも、move・attack のまま四秒動かない供はその場を持ち場に hold で控えさせ、隊の並びに散らす（?k1219aid=0 で前）
// 12/19 05:00 UTC クラウド 鳥取の持ち主（act bot --mobile 0450 二本★★：『羽柴の栗谷の囲み 備 1 二』六人が move・行き先62m のまま (-23,-22) で重なり9組、
//   『備 3 二』六人が hold（遠い兵＝farSim）で (-109,-90) に重なり10組）：栗谷の囲みも太閤ヶ平の囲みと同じ、四秒止まった move は戻った平らへ構え、
//   hold の重なりは二十秒ごとに散らす（遠い兵 farSim も散らす・?k1219kuri=0 で前）
// 12/19 09:15 UTC クラウド 鳥取の持ち主（act bot --mobile 0911-2 の276秒★★：『吉川の城兵 東の曲輪 二』五人が move・行き先1m のまま (-18,-92) で重なり10組）：
//   木戸の内と同じ止まりの見張り（四秒動かない move はその場の近くの空きで構え直し・散らし）を、吉川の城兵の備の皆に（?k1219kc=0 で前）
const K1219KC = !/[?&]k1219kc=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 11:25 UTC クラウド 鳥取の持ち主（act bot 1116 の281秒★★：『麓の木戸と兵糧の番』七人が move・行き先無しで (-18,-89) に重なり8組・段 env-wait）
//   → 麓の木戸と兵糧の番にも吉川の城兵と同じ止まりの見張り（?k1219fm=0 で前）
const K1219FM = !/[?&]k1219fm=0(&|$)/.test(globalThis.location?.search || '');
const K1219KURI = !/[?&]k1219kuri=0(&|$)/.test(globalThis.location?.search || '');
const K1227EH = !/[?&]k1227eh=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 山上の経家の本陣の attack の止まりを段を問わず構え直す
const K1226HJ = !/[?&]k1226hj=0(&|$)/.test(globalThis.location?.search || '');
// 組 g の真ん中から r m 内に、生きた敵の兵がいるか
function ttFoeNear(rt, g, r) {
  const c = g.center?.(); if (!c) return true;
  for (const h of rt.army.groups) {
    if (h.team === g.team || h.routed) continue;
    for (const u of h.units) if (u.alive && !u.gone && Math.abs(u.pos.x - c.x) < r && Math.abs(u.pos.z - c.z) < r && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < r) return true;
  }
  const pu = rt.player?.u, p = pu?.pos; return !!(p && pu.alive !== false && g.team !== (pu.team ?? SH.oda) && Math.hypot(p.x - c.x, p.z - c.z) < r);
}
const K1224FS = !/[?&]k1224fs=0(&|$)/.test(globalThis.location?.search || '');   // 麓の木戸と兵糧の番に史実で留まる印（update の頭）
const TT_KURI = /^(羽柴の栗谷の囲み 備 \d [一二]|(吉川経家|奈佐日本之介|羽柴秀長)の本陣)$/;   // 12/19 05:10 act bot 0457 の231秒★★：『吉川経家の本陣』九人が move・行き先47m のまま (87,-139) で重なり6組 → 同じ見張り
// 12/19 06:50 UTC クラウド 鳥取の持ち主（act bot --mobile 0648 の181秒★★：『奈佐日本之介の本陣』九人が move・行き先54m のまま (-50,-194) で重なり5組・遠い作り8人）：
//   丸山方面の床几の本陣（奈佐・秀長）も、経家の本陣と同じ止まりの見張り（四秒止まった move は構え直し・hold の重なりは二十秒ごとに散らす・?k1219kuri=0 で前）
const K1219AID = !/[?&]k1219aid=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 15:50 UTC クラウド 鳥取の持ち主（11:45 の【未】act bot POSLOG：舟の段で本人の討ち取り百〜九十秒で0〜1＝★「斬り合う相手が少ない」の根）：
//   舟の陸の脇に毛利の荷揚げの兵（舟ごとに四人・米を下ろす姿で屈む）を置く。本人が七m 内へ寄ると立って懸かり、士気が低く数人討てば崩れる。
//   舟の番（bankBoatGuarded）には数えず、放火の札は塞がない。番が火を見て崩れる時は一緒に退く（?k1219niage=0 で前）
const K1219NIAGE = !/[?&]k1219niage=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 18:45 UTC 同じ持ち主（16:15 の【未】act bot 1550：荷揚げの兵 一が本人の着く前に、味方と舟の番の斬り合いで崩れ、舟の段の本人の討ち取り0）：
//   士気を四十→六十に上げ、本人でない者からの傷を三割五分に（共通の t.takeNonPlayer・真田丸の波と同じ型）。数・人の形・本人の受ける傷は同じ。?k1219niage2=0 で前
const K1219NIAGE2 = !/[?&]k1219niage2=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 19:50 UTC 同じ持ち主（19:05 の【未】舟の段の本人の討ち取り0）：脇道の端（舟から十m）は荷揚げの兵から十二m で、間合い七m の外を
//   回って船べりへ着き、斬り合う前に火がかかっていた。本人がその舟の十五m 内へ来たら、荷揚げの兵は俵を捨てて立ち、間合い十四m で懸かる
//   （持ち場の綱 bankGuardReturn はそのまま＝舟から十m より先は追わない）。任務の印（missionSignTarget）にも荷揚げの兵を数える。
//   その舟の荷揚げの兵が舟の六m 内に立っている間は、その舟の放火の札を出さない（崩れ・百秒の総崩れ・百七十秒の組の火移しはそのまま＝止まらない）。?k1219niage3=0 で前
const K1219NIAGE3 = !/[?&]k1219niage3=0(&|$)/.test(globalThis.location?.search || '');
// 12/20 06:00 UTC クラウド 鳥取の持ち主（台帳 05:50 の【未】討ち取りの揺れ 4〜13）：夜討ちの段（柵の口）の城兵は鉄砲の一斉射と柵の組（defMult 2.6）に
//   先に崩され、本人の討ち取りは 0〜3。荷揚げの兵・囲みの穴と同じ共通の口（npcTakeMult）で、本人でない兵の刃を三割五分に。数・強さ・本人の受ける傷は同じ。?k1220sally=0 で前
const K1220SALLY = !/[?&]k1220sally=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 01:50 UTC クラウド 鳥取の持ち主（act bot --mobile 0132：398秒で達成・段1〜4 の本人の討ち取り0・舟の段 29秒・俵の列の段 3秒＝K781「流れで段が終わる」）：
//   舟の番・川上の舟の番も味方の組に先に崩されていた。夜討ちの城兵と同じ共通の口（npcTakeMult）で本人でない兵の刃を三割五分に。数・強さ・本人の受ける傷は同じ。?k1223bank=0 で前
const K1223BANK = !/[?&]k1223bank=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 07:20 UTC クラウド 鳥取の持ち主（act bot 0706 の一秒の跡：舟の番 9→3・川上の番 7→3・荷揚げ 4→3 と本物の上限 150 で支度から削られ、
//   段2「舟を焼く」は残り六人で、本人は一人も斬らずに三十秒で済んだ＝易しすぎる（K1497）・段2 の討0 の根。削っていたのは real_focus.js の遠い組の眠らせ）：
//   岸の四組は書いた人数まで出し（共通の capKeep・一度きり）、眠らせない（noSleepFar）。?k1225bk=0 で前
const K1225BK = !/[?&]k1225bk=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 08:50 UTC クラウド 鳥取の持ち主（台帳 07:40 の【未】act bot 0730：段2 で栗谷の囲み 備1 の味方が舟の番を先に多く討ち、本人の討2）：
//   二の段の俵の列の護衛（nida.js）と同じく、本人が岸の番の二十二m 内へ来るまでは本人でない兵の刃を一割二分に、来たら三割五分へ。?k1225bg=0 で前
const K1225BG = !/[?&]k1225bg=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 12:40 UTC クラウド 鳥取の持ち主（10:40 の照らし：舟の番は数の損七割から士気で一気に崩れ、本人が着いた時には背を向けて段2 の本人の討0〜1）：
//   岸の番の組は、本人が組の十m 内へ入ってから十五秒たつまで崩れない（noRout。個人の背向けも共通の口で止まる）。十五秒の後は今までどおり士気で崩れる。?k1225br=0 で前
const K1225BR = !/[?&]k1225br=0(&|$)/.test(globalThis.location?.search || '');
const campFenceZ = (x) => 16 - (Math.min(0, x) + 50) * 4 / 50;
const inCamp = (x, z) => K1219CAMP && x > -52 && x < 4 && z > campFenceZ(x) - 0.8;
const atBank = (x, z) => (x >= riverX(z) + 13.2 || boatShore(x, z)) && x <= -34 && z >= -66 && z <= 22 && !beyondBankFence(x, z) && !inCamp(x, z);
// 境目を一歩またぐたびに下知を替えない。岸の道へ戻り切ってから放火へ向ける。
// 任務・印・自動操作で同じ判定を使う。
function bankNeedsReturn(rt) {
  const p = rt.player.u.pos, F = rt.flags;
  if (!atBank(p.x, p.z)) F.bankReturning = true;
  else if ((p.x >= riverX(p.z) + 14.4 || boatShore(p.x, p.z)) && p.x <= -35.2 && p.z >= -64.8 && p.z <= 20.8 &&
      !(p.z > -8.2 && p.z < 11.2 && p.x < BANK_FENCE_X(Math.min(10, Math.max(-7, p.z))) + 1.2)) F.bankReturning = false;
  // 11/19 クラウド持ち主（中学生の bot 226秒：印「舟へ戻る岸の道」に着いても6秒なにも起きない）：
  //   印の二歩半の内で岸に立てば戻った事にし、組頭が舟を指す（K175・着いたら必ず一つ起こす）
  else if (F.bankReturning && F.bankEntry && Math.hypot(p.x - F.bankEntry.x, p.z - F.bankEntry.z) < 2.5) F.bankReturning = false;
  // 12/19 05:50 UTC クラウド 鳥取の持ち主（中学生 bot --mobile 0541 の233秒★★：印「舟へ戻る岸の道」(-38,-4) の十m 内（陣の前の野 (-32,-4)）まで来て、
  //   岸の内（x≦-34）へ入るまでの六秒なにも起きなかった）：戻る途中で印の十m 内に入ったら、組頭が岸と舟を指す一言（十二秒おき・二度まで・?k1219bank=0 で前）
  if (K1219BANK && F.bankReturning && F.bankEntry && Math.hypot(p.x - F.bankEntry.x, p.z - F.bankEntry.z) < 10 && (F.bankNearN || 0) < 2 && rt.t - (F.bankNearSay ?? -99) > 12) {
    F.bankNearSay = rt.t; F.bankNearN = (F.bankNearN || 0) + 1;
    rt.say('組頭', F.bankNearN === 1 ? 'そこから岸へ下りよ。舟は川べりじゃ' : '岸沿いに舟へ回れ。番に気をつけよ', 2.5);
  }
  if (F.bankWasReturning && !F.bankReturning && rt.t - (F.bankBackSay || -99) > 8) {
    F.bankBackSay = rt.t; rt.say('組頭', '岸に戻ったな。舟へ回れ', 2.5);
  }
  F.bankWasReturning = !!F.bankReturning;
  return !!F.bankReturning;
}
// 戻る先は岸の判定より内側へ。歩みを止める余白を含めても川側に残らない。
// 案内の印と自動操作は同じ点を使い、毎コマ点を作らない。
function bankEntry(rt) {
  const p = rt.player.u.pos, at = rt.flags.bankEntry;
  if (inCamp(p.x, p.z)) { at.x = 9; at.z = 14; }          // 柵の内：まず口の内へ
  else if (K1219CAMP && p.x >= 4 && p.x <= 22 && p.z > (K1219MOUTH ? 9.5 : 7)) { at.x = 9; at.z = 3; }   // 口を抜けて岸道（z4）へ
  // 12/19 17:05 クラウド 鳥取の持ち主（act bot --mobile 1657：舟の段の初めに本人が柵の口の外 (8,7) に置かれ、印「舟へ戻る岸の道」(9,3) の
  //   四m の際で三百秒動かず、舟を焼けずに負け＝着いたと見なす輪の内で印が動かなかった）：口の外の岸道では、印を岸道の先（-16,4）へ送る（?k1219mouth=0 で前）
  else if (K1219MOUTH && p.x >= 4 && p.x <= 22 && p.z > -4) { at.x = -16; at.z = 4; }
  else if (beyondBankFence(p.x, p.z)) {
    // 先に柵の端まで岸沿いに進む。斜めに柵を横切ったり、川の中央を戻り先にしない。
    at.z = -11;
    at.x = p.z > -9 ? p.x : riverX(at.z) + 16;
  }
  else {
    at.z = Math.max(-62, Math.min(18, p.z));
    at.x = Math.max(riverX(at.z) + 16, Math.min(-38, p.x));
    // 柵の端でも停止の余白が外側へはみ出さない。
    if (at.z > -8.2 && at.z < 11.2) at.x = Math.max(at.x, BANK_FENCE_X(Math.min(10, at.z + 0.8)) + 2.6);
  }
  return at;
}
// 退避の札も自動操作も、舟の岸と柵の内側を持ち場にする。
// 岸の外では戻り先へ近づく一歩を許し、外れた位置で動けなくしない。
function tottoriRetreatAllowed(rt, point) {
  if (rt.world.inWaterAt(point.x, point.z)) return false;
  const p = rt.player.u.pos, step = rt.flags.step;
  if (step === 1) {
    if (atBank(p.x, p.z)) return atBank(point.x, point.z);
    const at = bankEntry(rt);
    return Math.hypot(point.x - at.x, point.z - at.z) <= Math.hypot(p.x - at.x, p.z - at.z) + 0.01;
  }
  if (step === 2) {
    const inside = point.z >= FENCE_Z + 2 && Math.hypot(point.x - GATE.x, point.z - FENCE_Z) <= 22;
    if (inside) return true;
    // 列から外れている時も、柵の内の守り場へ戻れる候補だけを残す。
    if (p.z >= FENCE_Z + 2 && atTottoriPost(p)) return false;
    return Math.hypot(point.x - GATE.x, point.z - FENCE_Z - 8) < Math.hypot(p.x - GATE.x, p.z - FENCE_Z - 8);
  }
  return true;
}
// 帰りは岸の道から柵の口へ折れる。札と自動操作が同じ曲がり角を指す。
const RETURN_ROAD = [[-42, -8], [-32, 4], [10, 4], [10, 20]];
function returnWay(rt) {
  const F = rt.flags, p = rt.player.u.pos, at = F.returnPoint;
  // 11/18 クラウド持ち主：夜討ち（段4）の守り場が柵の内の十歩奥（10,20）で、味方の槍は口の外（18,10）で城兵と打ち合い、
  //   本人は十三歩後ろで北西を向いて立つだけだった（描かずの数え・写真⑥の「味方の槍の列が左奥」）。夜討ちの間だけ、守り場を口のすぐ内（12,16）へ。
  if (F.step === 2) { at.x = 12; at.z = 16; return at; }
  if (F.step !== 1.5) { at.x = 10; at.z = 20; return at; }
  // 川へ押し出された時は先に岸へ。柵の川側から口へ直進させない。
  if (p.x < riverX(p.z) + 13.2 || beyondBankFence(p.x, p.z)) return bankEntry(rt);
  let i = F.returnIndex;
  while (i < RETURN_ROAD.length - 1 && Math.hypot(p.x - RETURN_ROAD[i][0], p.z - RETURN_ROAD[i][1]) < 3) i++;
  F.returnIndex = i;
  at.x = RETURN_ROAD[i][0]; at.z = RETURN_ROAD[i][1];
  return at;
}
// 岸の広さと、荷を守る範囲は別。舟から離れた相手を山裾まで追わない。
function atBoatPost(rt, p) {
  if (!atBank(p.x, p.z) || p.x > -34) return false;
  // 十六歩だと東の脇道（x -36）まで番兵が追い、放火へ回るたびに退避へ戻る。
  // 舟の前の列（岸側六〜九歩）は残し、脇道まで追って持ち場を空けない。
  // 焼いた舟へ居残ると、残る舟へ進む本人だけが味方の列から離れてしまう。
  for (const b of rt.flags.boats) if ((!b.burnt || rt.flags.burnt >= 2) && Math.hypot(p.x - b.x, p.z - b.z) <= 10) return true;
  return false;
}
// 番兵も寄せ手も舟の岸で戦う。片方だけ戻すと、互いを追って山裾へ流れる。
function bankGuardReturn(rt, u) {
  const F = rt.flags, g = u.group;
  if (F.step !== 1 || !g || (g !== F.guard && g !== F.guard2 && g !== F.hide && !F.niage?.includes(g)) ||
      g.routed || !u.alive || u.fleeing || u.rearWound || u.woundOut || u.noTarget) return null;
  if (g.focus && !atBoatPost(rt, g.focus.pos)) g.focus = null;
  const target = u.target;
  // 川下から来る組は岸の道を通す。舟へ着く前の行軍を追撃と取り違えない。
  if (g.order === 'path' && !target && atBank(u.pos.x, u.pos.z)) return null;
  // 持ち場を半歩出た兵も、内側から届く槍には応戦する。境で攻撃を消し続けない。
  if (atBoatPost(rt, u.pos) || target && atBoatPost(rt, target.pos) &&
      atBank(u.pos.x, u.pos.z) && Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) <= 3) {
    if (!target || atBoatPost(rt, target.pos)) return null;
    // 境の外へ半歩出た相手にも、持ち場から届く刃は合わせる。
    // ここで戻すと共通処理が振りまで消し、境で構え直し続けてしまう。
    // 銃・弓の射程で追撃範囲を広げず、舟から離れた本人は追わない。
    if (target.alive && !target.fleeing && !target.woundOut && !target.noTarget &&
        atBank(target.pos.x, target.pos.z) && (u.sidearm || u.type !== 'gun' && u.type !== 'bow') &&
        Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) <= Math.min(u.reach || 2.8, 3)) return null;
  }
  // 歩いて岸へ戻す。位置を飛ばさず、兵が持っている移動先を使い回す。
  const home = u.moralePoint;
  // 控えの元の位置は舟から離れている。そこへ戻すと再び相手を追って往復する。
  let boat = null, distance = Infinity;
  for (const b of F.boats) {
    if (b.burnt && F.burnt < 2) continue;
    const d = Math.hypot(u.pos.x - b.x, u.pos.z - b.z);
    if (d < distance) { boat = b; distance = d; }
  }
  if (!boat) return null;
  // 両軍を同じ点へ戻すと押し合いになる。番は舟側、味方は東の列へ。
  // 列の外端も十歩の持ち場に収め、東の脇道を空ける。
  home.z = boat.z + (Math.floor(u.slot / 3) % 5 - 2) * 1.2;
  home.x = boat.x + (g === F.hide ? 7 : 4.5) + (u.slot % 3) * 0.8;
  if (beyondBankFence(home.x, home.z)) home.x = BANK_FENCE_X(home.z) + 1.8;
  home.y = rt.world.heightAt(home.x, home.z);
  return home;
}
// 夜討ちは柵の口を破る寄せ。山腹や川上まで本人を追い回さない。
const G1225GB_OFF = /[?&]k1225gb=0(&|$)/.test(globalThis.location?.search || '');
const K1225GF = !/[?&]k1225gf=0(&|$)/.test(globalThis.location?.search || '');
const G1225GT_OFF = /[?&]k1225gt=0(&|$)/.test(globalThis.location?.search || '');
const atTottoriPost = (p) => Math.hypot(p.x - GATE.x, p.z - FENCE_Z) <= 24;
// 柵の正面だけでなく、口の脇で実際に槍を合わせた寄せも数える。
// 控えの行軍・柵越しの狙いだけでは、退くまでの刻を進めない。
function tottoriSallyContact(rt, u) {
  if (Math.hypot(u.pos.x - GATE.x, u.pos.z - FENCE_Z) < 14) return true;
  const foe = u.atk?.target || u.swing?.target || u.target;
  return atTottoriPost(u.pos) && foe?.alive && foe.team !== u.team &&
    !(foe.hp <= 0) && !foe.dying && !foe.downed && !foe.gone &&
    !foe.fleeing && !foe.woundOut && !foe.rearWound && !foe.noTarget && atTottoriPost(foe.pos) &&
    (u.atk || u.swing && !u.swing.done || u.guardFlash > 0) &&
    Math.abs(u.pos.y - foe.pos.y) < 3 &&
    Math.hypot(u.pos.x - foe.pos.x, u.pos.z - foe.pos.z) <= Math.min(8, (u.reach || 2.8) + 1) &&
    !rt.army.wallBetween(u.pos, -1, foe.pos, (u.sidearm || u.lookWeapon) === 'spear');
}
function holdTottoriSallies(rt) {
  for (const g of rt.flags.sallies) {
    if (!g.ttOut || g.ttRetreat || g.routed || (g.order !== 'attack' && g.order !== 'path')) continue;
    if (g.focus && !atTottoriPost(g.focus.pos)) g.focus = null;
    for (const u of g.units) {
      if (!u.alive || u.hp <= 0 || u.dying || u.downed || u.gone || u.fleeing || u.woundOut || u.rearWound || u.noTarget) continue;
      const foe = u.atk?.target || u.swing?.target || u.target;
      if (g.order === 'path' ? !foe || atTottoriPost(foe.pos)
        : atTottoriPost(u.pos) && (!foe || atTottoriPost(foe.pos))) continue;
      u.target = null; u.atk = null; u.swing = null; u.watch = null; u.charging = false;
      const home = u.moralePoint;
      if (g.order === 'path') {
        const at = g.path[Math.min(g.pathIdx, g.path.length - 1)];
        home.x = at[0]; home.z = at[1];
      } else {
        const dx = u.pos.x - GATE.x, dz = u.pos.z - FENCE_Z;
        const k = Math.min(1, 18 / Math.max(1, Math.hypot(dx, dz)));
        home.x = GATE.x + dx * k; home.z = FENCE_Z + dz * k;
      }
      home.y = rt.world.heightAt(home.x, home.z);
      u.moveTo = home; u.aiT = 0.75;
    }
  }
}
// 11/18 クラウド持ち主（act bot 227秒）：夜討ちの柵の口で、味方の足軽が行き先の8m 手前（柵の杭と木戸の扉の間）に
//   詰まったまま20秒立つ。八秒動けない味方は、行き先へ向いた横へ二歩よけて回り込み、着いたら元の行き先へ戻す。
function unjamTottoriPost(rt) {
  const F = rt.flags, T = rt.t, J = F.ttUnjam || (F.ttUnjam = new Map());
  if ((F.ttUnjamAt ?? -1) > T) return;
  F.ttUnjamAt = T + 1;
  for (const u of rt.army.units) {
    if (u.team !== 0 || u.isPlayer || outOfFight(u) || u.noTarget || u.target || u.atk || u.perch) { J.delete(u); continue; }
    const mt = u.moveTo;
    if (!mt || !atTottoriPost(u.pos) || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 2.6) { J.delete(u); continue; }
    const s = J.get(u);
    if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 0.6) { J.set(u, { x: u.pos.x, z: u.pos.z, t: T }); continue; }
    if (T - s.t < 8) continue;
    const dx = mt.x - u.pos.x, dz = mt.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
    for (const side of [1, -1]) {
      const x = u.pos.x + (dx / L) * 1.5 + (-dz / L) * 2 * side, z = u.pos.z + (dz / L) * 1.5 + (dx / L) * 2 * side;
      const to = { x, y: rt.world.heightAt(x, z), z };
      if (!rt.world.walkable(x, z) || rt.army.wallBetween(u.pos, -1, to) || rt.army.terrainBlocks(u.pos, to)) continue;
      u.moveTo = to; u.aiT = 2.5; J.set(u, { x: u.pos.x, z: u.pos.z, t: T });
      break;
    }
  }
}
// 全員を討つまで放火を隠さない。番兵から離れた舟へ、味方の隙を使って進める。
function bankBoatGuarded(rt, boat) {
  for (let i = 0; i < 2; i++) {
    const g = i ? rt.flags.guard2 : rt.flags.guard;
    if (gone(g)) continue;
    for (const u of g.units) if (u.alive && !(u.hp <= 0) && !u.dying && !u.downed && !u.gone &&
        !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget &&
        Math.hypot(u.pos.x - boat.x, u.pos.z - boat.z) < 4) return true;
  }
  return false;
}
// K1219NIAGE3：その舟の荷揚げの兵が、まだ舟の六m 内で立っているか（崩れて退く者・深手は数えない）
function niageAtBoat(rt, boat) {
  const g = K1219NIAGE3 && rt.flags.niage?.[boat.i];
  if (!g || g.routed) return false;
  for (const u of g.units) if (u.alive && !(u.hp <= 0) && !u.dying && !u.downed && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound &&
      Math.hypot(u.pos.x - boat.x, u.pos.z - boat.z) < 6) return true;
  return false;
}
function nextBankBoat(rt) {
  const F = rt.flags, current = F.bankBoat;
  // 番が一瞬離れただけでは「舟へ」と言わない。両方の舟の隙を同じ時計で測る。
  for (const b of F.boats) {
    if (b.burnt || bankBoatGuarded(rt, b)) b.clearSince = null;
    else if (b.clearSince == null) b.clearSince = rt.t;
  }
  // 決めた舟は焼くまで保つ。番の出入りでは行き先を替えず、岸の回り道で避ける。
  if (current && !current.burnt) return current;
  let boat = null, nearest = Infinity;
  for (const b of F.boats) {
    if (b.burnt || b.clearSince == null || rt.t - b.clearSince < 2) continue;
    const d = rt.distTo(b);
    if (d < nearest) { boat = b; nearest = d; }
  }
  // 焼いた舟の次も、番のいない瞬間を待って行き先を空にしない。
  // 番が残っていても岸の脇を案内し、手元の応戦と実際の放火は別に判定する。
  // 最初の一艘を選ぶ時にも同じ道順を使い、番全員を討つ役目へ戻さない。
  if (!boat) for (const b of F.boats) {
    if (b.burnt) continue;
    const d = rt.distTo(b);
    if (d < nearest) { boat = b; nearest = d; }
  }
  F.bankBoat = boat; F.bankBlockedAt = null;
  return boat;
}
// 通れる岸が空いたら、そのまま舟へ。退いた後も四角い道順を踏み直させない。
// 柵の斜めの境を含めて道中を測り、舟の番の間合いは横切らない。
function bankDirectApproach(rt, boat) {
  const p = rt.player.u.pos, dx = boat.x - p.x, dz = boat.z - p.z;
  const length2 = dx * dx + dz * dz, steps = Math.max(1, Math.ceil(Math.sqrt(length2)));
  for (let i = 0; i <= steps; i++) if (!atBank(p.x + dx * i / steps, p.z + dz * i / steps)) return false;
  for (let i = 0; i < 2; i++) {
    const g = i ? rt.flags.guard2 : rt.flags.guard;
    for (const u of g.units) {
      if (!u.alive || u.hp <= 0 || u.dying || u.downed || u.gone ||
          u.fleeing || u.woundOut || u.rearWound || u.noTarget) continue;
      const along = ((u.pos.x - p.x) * dx + (u.pos.z - p.z) * dz) / (length2 || 1);
      // 本人より後ろの乱戦から離れる道まで塞がれたと数えない。
      // 手元へ届く敵は残し、正面の番兵は従来どおり回り込む。
      if (along < 0 && !bankRouteThreat(rt, u)) continue;
      const t = Math.max(0, Math.min(1, along));
      if (Math.hypot(u.pos.x - p.x - dx * t, u.pos.z - p.z - dz * t) < 4.5) return false;
    }
  }
  return true;
}
// 乱戦が残る間は、東の岸道から近い側の船べりへ回る。
// 道の印と自動操作で同じ曲がり角を使い、点は設営時の物を使い回す。
function boatApproach(rt, boat) {
  const F = rt.flags, p = rt.player.u.pos, at = F.boatWay;
  const distance = rt.distTo(boat);
  // 一度脇道へ回り始めたら、その曲がり角まで進む。敵の半歩の移動で
  // 直進と迂回を切り替えると、本人も案内の印も乱戦の前を往復する。
  const followingDetour = F.approachBoat === boat && !F.approachDirect && F.approachStep < 3;
  if ((!followingDetour || distance <= 2.2) && bankDirectApproach(rt, boat)) {
    F.approachBoat = boat; F.approachStep = 3;
    F.approachDirect = true;
    F.approachLanded = distance <= 3;
    return boat;
  }
  // 船べりから退いたら脇道へ戻す。古い到着判定で乱戦へ直進させない。
  // 船べりから数歩退いた時点で回り直す。十四歩まで到着済みにすると、
  // 退避先から番兵の列を横切って舟へ戻る往復を続けてしまう。
  // 放火の範囲（三歩）へ入った直後に番兵が動いても、遠い脇道を踏み直させない。
  // 実際の打ち込みへの構え・退避は別の判定に任せ、四歩半離れた時だけ回り直す。
  if (F.approachBoat !== boat || F.approachDirect && distance > 4.5 || F.approachStep === 3 && (distance > 14 || F.approachLanded && distance > 4.5)) {
    F.approachBoat = boat;
    F.approachStep = 0;
    F.approachDirect = false;
    F.approachLanded = false;
    // 番兵が戻る列（x -48〜-42）の中を「脇道」にしない。
    // 回る端は舟を選んだ時だけ測る。近い端が敵で塞がれていれば反対へ。
    let best = Infinity;
    for (const side of [-1, 1]) {
      const z = boat.z + side * 10;
      if (!atBank(boat.x, z)) continue;
      let cost = Math.abs(p.z - z);
      for (const g of [F.guard, F.guard2]) for (const u of g.units) {
        // 倒れた番や深手で退く番を避けて、通れる側を遠回りしない。
        if (!u.alive || u.hp <= 0 || u.dying || u.downed || u.gone ||
            u.fleeing || u.woundOut || u.rearWound || u.noTarget) continue;
        const x = Math.max(boat.x, Math.min(-36, u.pos.x));
        const d = Math.hypot(u.pos.x - x, u.pos.z - z);
        if (d < 8) cost += (8 - d) * 8;
      }
      if (cost < best) { best = cost; F.approachZ = z; }
    }
    at.x = -36; at.z = Math.max(-62, Math.min(-8, p.z));
  }
  // 船べりへ着いたら、途中の印を踏んでいなくても放火へ。
  // 脇道の端（舟から十歩）からの接近中は、道順を最初へ戻さない。
  // 放火できる三歩より外で道順を飛ばすと、番兵の列へ切り込んでしまう。
  if (distance <= 3) { F.approachStep = 3; F.approachLanded = true; }
  if (F.approachStep === 0 && Math.hypot(p.x - at.x, p.z - at.z) < 2) F.approachStep = 1;
  if (F.approachStep === 1) {
    at.x = -36; at.z = F.approachZ;
    if (Math.hypot(p.x - at.x, p.z - at.z) < 2) F.approachStep = 2;
  }
  if (F.approachStep === 2) {
    // 近い端へ回ってから船べりへ折れる。番兵の列へ入り直さない。
    at.x = boat.x; at.z = F.approachZ;
    if (Math.hypot(p.x - at.x, p.z - at.z) < 2) F.approachStep = 3;
  }
  return F.approachStep < 3 ? at : boat;
}
// 列の向こうで味方と戦う兵と、本人の道を塞ぐ兵を区別する。
// 舟へ回る案内と自動操作で同じ間合いを使う。
function bankRouteThreat(rt, o) {
  const u = rt.player.u;
  // 倒れた番の古い狙いや、深手で退く番で、放火と岸道を塞がない。
  if (!o.alive || o.hp <= 0 || o.dying || o.downed || o.gone || o.fleeing ||
      o.woundOut || o.rearWound || o.noTarget || o.invuln || Math.abs(o.pos.y - u.pos.y) >= 3) return false;
  const distance = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
  // 狙いだけが残る八歩先の兵で、空いた脇道から味方の乱戦へ戻さない。
  // 銃・弓の射程を安全な岸道の全域へ広げず、実際の射撃案内は既存の警告に任せる。
  const melee = o.sidearm || o.type !== 'gun' && o.type !== 'bow';
  const attacking = melee && distance <= (o.reach || 2.8) + 1.5 &&
    (o.target === u || o.atk?.target === u || o.swing && !o.swing.done && o.swing.target === u);
  return (attacking || distance < 3) &&
    !rt.army.wallBetween(u.pos, -1, o.pos);
}
// 舟への道がある間は、別の味方と戦う番兵へ案内を奪わせない。
// 手元へ来る敵は示し、舟が塞がれている時は従来どおり番を退ける。
function bankEnemyGuideAllowed(rt, enemy) {
  return rt.flags.step !== 1 || bankRouteThreat(rt, enemy) ||
    !bankNeedsReturn(rt) && !nextBankBoat(rt);
}
// 止血後の軽い傷は残る。歩けないほどの傷・出血・深手だけを退く理由にする。
// 画面と岸道の案内で同じ判定を使い、放火と退避を同時に命じない。
const K6TE = !/[?&]k6te=0(&|$)/.test(globalThis.location?.search || '');
function tottoriWoundRetreatNeeded(rt) {
  const u = rt.player.u;
  // 12/30 舟の段の止まり（bot 約 60 本に 4 本・岸の舟の横で時間切れまで立つ）：手足の傷の値は手当ての後も残る（足の鉄砲傷 0.35）ので、
  //   「傷が深い。味方の後ろで」が戦の終わりまで解けず、敵が居なくても火をかけに行かなかった。手当てを済ませ血が止まれば、手足の傷だけでは退かせない（?k6te=0 で前）
  const te = K6TE && rt.player.bandaged;
  return u.wounds?.bleed > 0.0001 || u.hp < u.maxHp * 0.3 || !te && (u.woundSlow > 0.25 || u.armWound > 0.25);
}
// 傷は自然には戻らない。手当てを済ませ、近くに敵がいない岸道では任務へ戻す。
// 道案内と自動操作を同じ条件にし、深手のまま味方の後ろで待ち続けない。
function bankRouteClear(rt) {
  const F = rt.flags, p = rt.player, u = p.u;
  // 別の味方と戦う敵が八歩先にいるだけでは、岸道から列へ引き戻さない。
  // 手元の敵と、本人へ向かう敵には退避を保つ。被弾直後も無理に放火へ戻さない。
  if (F.step !== 1 || F.ending || rt.over || !u.alive || u.mobbed || p.sta < 20) return false;
  if (rt.t < (rt.retreatUntil || 0) || F.retreatMarked || tottoriWoundRetreatNeeded(rt)) return false;
  if (u.hp < u.maxHp * 0.6 && p.treatmentLeft > 0 && !(p.treatmentNext > rt.t)) return false;
  if (rt.army.nearestEnemy(u, 8, (o) => bankRouteThreat(rt, o))) return false;
  return bankNeedsReturn(rt) || !!nextBankBoat(rt);
}
const CASTLE_ROADS = [switchback([10, 20], [GATE.x, GATE.z + 4], 7, 32), switchback([GATE.x, GATE.z - 4], [CASTLE.x, CASTLE.z + 8], 7, 30)];
// 使いの横へ一定量ずらすと、道の向きによって崖へ出る。道の長さで後ろを測る。
function escortRoadPoint(F, distance, out) {
  const path = F.env.path, lengths = F.envLengths;
  let i = 1;
  while (i < path.length - 1 && lengths[i] < distance) i++;
  const a = path[i - 1], b = path[i];
  const t = Math.max(0, Math.min(1, (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)));
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t;
  return out;
}
function escortRoadPosition(F, p, out) {
  const path = F.env.path;
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d >= best) continue;
    best = d; out.x = x; out.z = z; out.segment = i; out.gap = Math.sqrt(d);
    out.distance = F.envLengths[i - 1] + (F.envLengths[i] - F.envLengths[i - 1]) * t;
  }
  return out;
}
function escortWay(rt) {
  const F = rt.flags, lengths = F.envLengths;
  const p = escortRoadPosition(F, rt.player.u.pos, F.envPlayerRoad);
  // 隊の要は実際の使いより先へ進む。見えない要でなく、侍本人の歩みを追う。
  const e = escortRoadPosition(F, F.env.units[0].pos, F.envRoad);
  // 道を外れた時は先に中央へ戻す。曲がり角の内側を斜めに横切らない。
  if (p.gap > 0.8) { F.envWay.x = p.x; F.envWay.z = p.z; return F.envWay; }
  // 供の列（一人 1.2m）まで含めて後ろへ。列の中へ入らない。
  const end = lengths[lengths.length - 1];
  // 木戸の手前では列の最後尾より前へ進む。後尾に留まると、使いも本人も到着条件を満たせず待ち続ける。
  let distance = F.envArrived || end - e.distance < 10 ? end : Math.max(0, e.distance - F.env.units.length * 1.2 - 2.5);
  if (distance > p.distance) distance = Math.min(distance, Math.max(p.distance + 0.8, lengths[p.segment]));
  else distance = Math.max(distance, Math.min(p.distance - 0.8, lengths[p.segment - 1]));
  return escortRoadPoint(F, distance, F.envWay);
}
// 供をする位置は足元でも、目で追う印は次の折れへ向ける。
// 自動操作の歩く先は変えず、崖へ外れた時と使いが待つ時は従来の戻り先を示す。
function escortGuide(rt) {
  const F = rt.flags, way = escortWay(rt), p = F.envPlayerRoad;
  if (F.envArrived || F.envWaiting || p.gap > 0.8 ||
      p.distance > F.envRoad.distance || F.envRoad.distance - p.distance > 8) return way;
  let next = p.segment;
  while (next < F.envLengths.length - 1 && F.envLengths[next] <= p.distance + 0.3) next++;
  return escortRoadPoint(F, Math.min(p.distance + 4, F.envLengths[next]), F.envGuide);
}
// 同じ折れの道にいる時だけ、行き先の札を侍本人へ結ぶ。
// 別の折れでは従来の道案内を保ち、切岸を横切る矢印にしない。
function escortGuidePerson(rt) {
  const F = rt.flags;
  escortWay(rt);
  return F.envPlayerRoad.gap <= 0.8 && F.envPlayerRoad.segment === F.envRoad.segment &&
    Math.abs(F.envRoad.distance - F.envPlayerRoad.distance) <= 16 ? F.env.units[0] : null;
}
// 出撃の控えは木戸の内の最初の折れに集める。山上から数百歩を下る間に退却させない。
const SALLY_SEATS = [0.2, 0.6, 1].map((t) => ({
  x: CASTLE_ROADS[1][0][0] + (CASTLE_ROADS[1][1][0] - CASTLE_ROADS[1][0][0]) * t,
  z: CASTLE_ROADS[1][0][1] + (CASTLE_ROADS[1][1][1] - CASTLE_ROADS[1][0][1]) * t,
}));
const inBox = (b, p) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
const FENCE_Z = 12;                        // 秀吉方の柵。山腹でなく、城道の登り口の手前の麓で囲む。
const V1TT = !(typeof location !== 'undefined' && /[?&]v1tt=0(&|$)/.test(location.search));   // K1756-98 太閤ヶ平の正面から入る道と馬印の置き場
const TAIKO = { x: ttx(152), z: -142, ...TAIKOGAHIRA }; // 内陣は東西58m・南北58m。東は +x、南は +z
const TX = TAIKO.w / 2, TZ = TAIKO.d / 2, TB = TAIKO.bankW / 2;
// 12/12 13:55 UTC クラウド 鳥取の持ち主（中学生 bot --mobile 1345：37〜87秒 印「北西の櫓台」の手前 (160,-150) で五十秒止まり★★／135〜186秒 大手口へ七人に囲まれ東へ回り道）：
//   描かずで照らすと、太閤ヶ平の秀吉の旗本（八人・槍衾）が西の坂の上り口 (155,-150) の真東に、羽柴の囲み 備 3 の三塊が大手の道 (182,-124〜-101) の真上に立っていた。
//   本人の行き先の道（tottori/taiko.js の WP・OTE_WP と同じ線）の上に持ち場がある備は、道の脇の平らな空きへ持ち場を移す（一度だけ・?k1212lane=0 で前）
const TT_LANE_ON = !(typeof location !== 'undefined' && /[?&]k1212lane=0\b/.test(location.search));
const TT_LANES = [
  { w: 4.5, pts: [[TAIKO.x - 1, TAIKO.z + 9.5], [TAIKO.x - 11, TAIKO.z + 7.5], [TAIKO.x - TX + 9, TAIKO.z - 4], [TAIKO.x - TX + 2.5, TAIKO.z - 8], [TAIKO.x - TX + 2.5, TAIKO.z - TZ + 2]] },
  { w: 6, pts: [[TAIKO.x, TAIKO.z + 12], [TAIKO.x, TAIKO.z + TZ + 16]] },
  { w: 3.5, pts: [[TAIKO.x - TX + 9, TAIKO.z - 4], [TAIKO.x, TAIKO.z + TZ - 10]] },
];
function laneDist(x, z, only) {
  let best = 1e9;
  for (const L of only ? [only] : TT_LANES) for (let i = 0; i < L.pts.length - 1; i++) {
    const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - L.w);
  }
  return best;
}
function clearTaikoLane(rt, g) {
  const a = g._fjR || g.anchor;
  if (!a) return;
  const f = g.facing ?? g._face ?? 0, wx = Math.cos(f), wz = -Math.sin(f), fx = Math.sin(f), fz = Math.cos(f);
  const footOf = (half) => {
    const FP = [];
    for (let s = -half; s <= half + 0.01; s += Math.max(1, half / Math.ceil(half / 1.5))) for (const d of [0, -1.5, -3]) FP.push([s, d]);
    return (x, z) => FP.map(([s, d]) => [x + wx * s + fx * d, z + wz * s + fz * d]);
  };
  const w0 = g.width || 8;
  // 12/12 16:55 UTC クラウド 鳥取の持ち主（act bot --mobile 1633-3 の25秒★★・中学生 1628 の30秒★★：『羽柴の囲み 備 5 二』二十四人が重なり14〜26組）：
  //   描かずの照らし（iPhone の真似）で、開戦一秒に持ち場が大手の道から西へ十七m 移り、本人が十m 余りにいるので兵は移されず（laneShiftTick は目に入る間待つ）、
  //   兵が自分で持ち場へ寄って楯列の端 (194,-130) に固まっていた。囲みの備（旗本は除く＝坂の上り口は始めに空ける）は、本人が四十m 内の間は三秒ずつ先送り（?k1212b5=0 で前）
  if (g.name !== '太閤ヶ平の秀吉の旗本' && !(typeof location !== 'undefined' && /[?&]k1212b5=0\b/.test(location.search))) {
    const me = rt.player?.u?.pos, c0 = g.center?.() || a;
    // 坂の上り口・坂道（一つ目の道＝始めに本人が歩く）に掛かる備は先送りしない（中学生 bot 1656：櫓台の印で三百秒止まり）
    const onSlope = g.units.some((u) => u.alive && !u.gone && laneDist(u.pos.x, u.pos.z, TT_LANES[0]) < 2);
    if (me && !onSlope && Math.hypot(me.x - c0.x, me.z - c0.z) < 40) { g._ttLaneOk = true; rt.after(3, () => { g._ttLaneOk = false; }, true); return; }
  }
  if (Math.abs(a.x - TAIKO.x) > TX + TAIKO.bankW + 30 || Math.abs(a.z - TAIKO.z) > TZ + TAIKO.bankW + 30 || footOf(Math.max(2, w0 / 2))(a.x, a.z).every(([x, z]) => laneDist(x, z) > 1)) { g._ttLaneOk = true; return; }
  // 探す元は組の兵の真ん中（持ち場の点は坂の上り口の当たりの中に掛かる事がある）
  const c = g.center?.() || a, W = rt.world, h0 = W.heightAt(c.x, c.z), u0 = g.units.find((u) => u.alive && !u.gone);
  // 内陣の内の備は内陣の内（土塁の上・堀へ出さない）、外の備は外のまま
  const inner = (x, z) => Math.abs(x - TAIKO.x) < TX - 1.5 && Math.abs(z - TAIKO.z) < TZ - 1.5, in0 = inner(c.x, c.z);
  // 広い組（旗本の十四m）は入る空きが無ければ八m の幅に詰めて探す
  // 坂の上り口の上に立つ旗本は、坂の当たりから探せない事があるので、内陣の南西の平場（大手の道と坂道の間）も候補に足す
  const extra = in0 && g.name === '太閤ヶ平の秀吉の旗本' ? [[TAIKO.x - 17, TAIKO.z + 15], [TAIKO.x - 15, TAIKO.z + 20], [TAIKO.x - 19, TAIKO.z + 19]] : [];
  for (const wd of w0 > 8 ? [w0, 8] : [w0]) {
    const foot = footOf(Math.max(2, wd / 2));
    const cand = [];
    for (const r of [8, 11, 14, 18, 22, 26, 30]) for (let k = 0; k < 24; k++) cand.push([c.x + Math.cos(k * Math.PI / 12) * r, c.z + Math.sin(k * Math.PI / 12) * r, false]);
    for (const [x, z] of extra) cand.push([x, z, true]);
    for (const [x, z, ex] of cand) {
      if (!ex && rt.army.wallBetween(c, -1, { x, z })) continue;
      const hc = ex ? W.heightAt(x, z) : h0;
      // 秀吉の幕の内と口の前（下知を聞く所）には置かない。内陣の南西の平場は旗本の分に空けておく
      if (!ex && x < TAIKO.x - 12 && z > TAIKO.z + 10 && in0) continue;
      if (rt.army.units.some((u) => u.alive && !u.gone && u.group !== g && !u.isPlayer && Math.abs(u.pos.x - x) < 3.5 && Math.abs(u.pos.z - z) < wd / 2 + 1) ||
          rt.army.groups.some((o) => o !== g && o._ttLaneShift && Math.hypot(o.anchor.x - x, o.anchor.z - z) < 7)) continue;   // ほかの兵の立つ所・ほかの組の移す先に重ねない
      const in1 = inner(x, z);
      if (in0 && !in1) continue;
      if (!foot(x, z).every(([px, pz]) => W.walkable(px, pz) && inner(px, pz) === in1 && Math.abs(W.heightAt(px, pz) - hc) < 1.5 && laneDist(px, pz) > 1.5 && !(Math.abs(px - TAIKO.x) < 11 && pz > TAIKO.z - 9 && pz < TAIKO.z + 9) &&
          !(u0 && rt.army.solidBlocked(u0, px, pz)) && !(rt.army.structs?.length && u0 && rt.army.structNear(u0, px, pz)))) continue;
      const dx = x - c.x, dz = z - c.z;
      if (wd !== w0) { g.width = wd; g._slotFit = null; }
      g.anchor = { x: g.anchor ? g.anchor.x + dx : x, z: g.anchor ? g.anchor.z + dz : z };
      if (g._fjR) g._fjR = { ...g._fjR, x: g._fjR.x + dx, z: g._fjR.z + dz, _gu: null };
      // 待つ兵は持ち場を歩かないので、一人ずつ本人の目に入らない時（三十m より先か、向いている方の外）に同じだけ移す
      g._ttLaneShift = { dx, dz, left: new Set(g.units) };
      laneShiftTick(rt, g);
      g._ttLaneOk = true; g.ttSpread = false;
      return;
    }
  }
  g._ttLaneOk = true;   // 空きが無ければ今のまま（毎秒探し直さない）
}
function laneShiftTick(rt, g) {
  const S = g._ttLaneShift, W = rt.world, me = rt.player?.u?.pos, yaw = rt.player?.yaw ?? 0, fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (const u of S.left) {
    if (!u.alive || u.gone) { S.left.delete(u); continue; }
    if (u.fleeing || u.downed || u.climb || u.perch || u.target || u.atk) continue;
    const nx = u.pos.x + S.dx, nz = u.pos.z + S.dz;
    const seen = (x, z) => { const ex = x - me.x, ez = z - me.z, d = Math.hypot(ex, ez); return d < 30 && (d < 4 || (ex * fx + ez * fz) / d > 0.5); };
    if (me && (seen(u.pos.x, u.pos.z) || seen(nx, nz))) continue;
    u.pos.x = nx; u.pos.z = nz; u.pos.y = W.heightAt(nx, nz);
    u.moveTo = null; u._farWant = null; u._farPin = null; u.warpedOnce = true;
    S.left.delete(u);
  }
  if (!S.left.size) g._ttLaneShift = null;
}
const TAIKO_LOOKOUTS = TOTTORI_TAIKOGANARA_PLAN.yagura.map(k => ({ ...k, x: TAIKO.x + k.at[0], z: TAIKO.z + k.at[1], innerH: TAIKO.bankInnerH + k.bankH - TAIKO.bankH }));
// 西の土塁へ内側から上がる。最後は梯子の足（櫓の南2.9m）へつなぐ。
const TAIKO_RAMPS = TAIKO_LOOKOUTS.map(k => {
  const pts = [[TAIKO.x - TX + 4, TAIKO.z], [TAIKO.x - TX + 4, k.z + 2.9], [k.x, k.z + 2.9]];
  const first = Math.abs(pts[1][1] - pts[0][1]);
  return { pts, first, total: first + pts[1][0] - k.x - 4, innerH: k.innerH };
});
const TAIKO_PATHS = TOTTORI_TAIKOGANARA_PLAN.paths.map(p => ({ ...p, pts: p.pts.map(([x, z]) => [TAIKO.x + x, TAIKO.z + z]) }));
const TAIKO_SIDES = [-1, 1];
const TAIKO_HOLLOW = TOTTORI_TAIKOGANARA_PLAN.kuruwa.find(k => k.id === 'kubochi');
const TAIKO_PATH_LISTS = TAIKO_PATHS.map(p => [p.pts]);
const TAIKO_ROADS = TAIKO_PATHS.map(p => Object.assign(p.pts, { w: p.w }));
const TAIKO_EXIT = TAIKO_PATHS[1].pts[1];
const TAIKO_LINK = switchback([ttx(112), -65], TAIKO_EXIT, 5, 14);
const TAIKO_HORI = TOTTORI_TAIKOGANARA_PLAN.hori.map(h => horiboriHeight(
  h.pts.map(([x, z]) => [TAIKO.x + x, TAIKO.z + z]), { width: h.w, depth: h.deep }));
function taikoClear(x, z) {
  if ((Math.abs(x - TAIKO.x) < TX + TAIKO.bankW + 14 && Math.abs(z - TAIKO.z) < TZ + TAIKO.bankW + 14)
    || (x > TAIKO.x + TX - 27 && x < TAIKO.x + TX + 14 && z > TAIKO.z + TZ && z < TAIKO.z + TZ + 45)) return true;
  // 11/18 夜50-34：道の距離は六歩で打ち切るので、大手道（幅13.5）の閾 8.75 が地図の全部で真になり、木と草が林の指定分しか立たなかった。打ち切りを幅に合わせる。
  for (let i = 0; i < TAIKO_PATHS.length; i++) { const lim = TAIKO_PATHS[i].w / 2 + 2; if (roadDistance(x, z, TAIKO_PATH_LISTS[i], lim + 1) < lim) return true; }
  return false;
}
import { jinkeiBuild } from './jinkei.js';

// 備えごとの人数・細かな持ち場は復元値。総勢とは別に本物の兵を増やさない。
// 名の伝わらない持ち場に架空の将を置かず、旗と紋は既存の家の物で示す。
// 本陣の大将は陣幕の内の床几に座る（徒・動かない）。陣幕と旗本は共通の camp、大将だけこの戦で置く（kaito AR3・AV7）。
function seatedCamp(rt, o) {
  const gn = o.general, c = camp(rt, { ...o, general: null });
  c.guard.name = gn.name + 'の旗本';
  const g = rt.army.addGroup({ team: o.team, faction: o.faction, order: 'hold', name: gn.name + 'の本陣', anchor: { x: o.x, z: o.z - (o.d || 12) / 2 + 3 },
    facing: o.facing, aggro: 0, width: 1, morale: 100, noRout: true, fixed: true, noAI: true });
  rt.army.spawn(g, [{ type: 'busho', n: 1, o: { name: gn.name, invuln: true, horse: false, ...(gn.hat ? { hat: gn.hat } : {}) } }]);
  c.general = g.units[0] || null;
  if (c.general) { g.leader = c.general; c.general._crouch = true; c.general._nest = true; }
  return c;
}

function sonaePlan(name, team, honjin, facing, rows) {
  const sn = Math.sin(facing), cs = Math.cos(facing);
  return { name, team, honjin, facing, sonae: rows.map(([id, role, general, soldiers, x, z, face, flag, mon, count = 0, w = 14, d = 8]) => ({
    id, role, general, soldiers, at: { right: (x - honjin.x) * cs - (z - honjin.z) * sn, front: (x - honjin.x) * sn + (z - honjin.z) * cs },
    facing: face, flag, mon, count, w, d, bindOnly: count === 0,
  })) };
}

// 作るのは準備時の軽い備えだけ。台本の近い兵・前進・退去を優先する。
function buildSonae(...a) { return drainSteps(buildSonaeK(...a)); }
function* buildSonaeK(rt, plans) {
  const hosts = [];
  for (const plan of plans) jinkeiBuild(rt, plan, (s, at) => {
    const h = rt.world.addDistantArmy({ ...at, w: s.w, d: s.d, count: s.count, facing: s.facing,
      team: plan.team, armor: plan.team ? 0x34302a : 0x526782, flagTex: flagTexture(s.flag), mon: s.mon,
      kind: 'mixed', general: s.general === '名は伝わらない' ? undefined : s.general, seed: 15810 + hosts.length });
    h.army.noWake = true;
    h.army.jinkeiGuard = true;
    hosts.push(h);
    return h;
  });
  return hosts;
}

// 太閤ヶ平を要に栗谷・円護寺・雁金山へ囲む。付城ごとの細かな位置と人数は復元。
// 雁金山の宮部継潤・垣屋駿河守の在陣は「山縣長茂覚書」による（県史だより第103回）。
// 同覚書で丸山方面を受け持つ秀長は、丸山城の西の既存の付城へ置く。距離・陣所は復元。
// https://www.pref.tottori.lg.jp/item/847202.htm
// 信長公記・経家の書状に伝わる兵糧攻め。農民は戦う兵の数に入れない。
const TOTTORI_ATTACK = sonaePlan('付城と兵糧の道の囲み', 0, TAIKO, -Math.PI / 2, [
  ['honjin', '本陣', '羽柴秀吉', 6000, TAIKO.x, TAIKO.z, -Math.PI / 2, HF, 'none'],
  ['hidenaga', '丸山方面の囲み', '羽柴秀長', 4000, -132, -210, Math.PI / 2, HF, 'none'],
  // 栗谷側は本人の持ち場のすぐ脇。近づくと消える軽い兵を置かず、柵と岸の本物の組だけで見せる（count 0）。
  ['kuridani', '栗谷側の付城', '名は伝わらない', 4000, -24, -12, Math.PI, HF, HF, 0, 14, 9],
  // 11/4：円護寺・雁金山の軽い兵の塊も、歩いて近づくと消える見せかけなので置かない（kaito AV4・AP9）。数と将の名は布陣の記録だけに残す。
  // 11/5 向き：円護寺は久松山の北（やや東）、雁金山は久松山と丸山城の間（西北西）。前は東西が逆だった（国土地理院の地図）。
  ['engoji', '円護寺側の付城', '名は伝わらない', 3000, 28, -210, Math.PI, HF, HF, 0, 24, 14],
  ['karigane', '雁金山の宮部・垣屋の備え', '宮部継潤', 3000, -14, -204, Math.PI / 2, HF, HF, 0, 18, 10],
]);
const TOTTORI_DEFEND = sonaePlan('山上と麓の守り', 1, { x: CASTLE.x, z: CASTLE.z }, 0, [
  ['honjin', '本陣', '吉川経家', 500, CASTLE.x, CASTLE.z, 0, 'sakuma', 'sakuma'],   // 経家の本陣は吉川の丸に三つ引両（textures の sakuma と同じ紋）。城兵は毛利の一文字に三つ星
  ['foot', '麓の木戸と兵糧の番', '森下道誉', 500, GATE.x + 24, GATE.z - 18, 0, 'mori', 'mori'],
  ['ridge', '山上の曲輪の控え', '中村春続', 400, CASTLE.x + 12, CASTLE.z - 6, 0, 'mori', 'mori'],
]);

// 11/5：丸山城の平場（castles/tottori.js の maruyama）の真ん中へ。前は平場の東の縁の外で、旗本が急な法面に詰まっていた。
const TOTTORI_MARUYAMA = sonaePlan('丸山城の守り', 1, { x: -56, z: -224 }, 0, [
  // 12/31 調べ物の帳 O13（K1984）：丸山城は奈佐日本之介と塩冶高清が守った。名の欄だけ（兵は増やさない）。?sj1984b=0 で前
  ['honjin', '本陣', (typeof location === 'undefined' || !/[?&]sj1984b=0(&|$)/.test(location.search)) ? '奈佐日本之介・塩冶高清' : '奈佐日本之介', null, -56, -224, 0, 'mori', 'mori'], // 城兵数は不明。鳥取城の千四百と別に扱う。
]);

// 添付の甲冑本：低い弁柄の陣笠と黒・茶の漆胴、紺の小袖へ。白い首布は付けない。
const ODA = { flag: HF, armor: 0x292520, hatColor: 0x38251f, lace: 0x4b5360, cloth: 0x293b48, kasaDrape: false };
const KUMIGASHIRA = { flagScale: 1.25 }; // 大きな指物で川岸と柵の組頭を見つけられる。
// 前線の侍は金の三日月と、頬・眉・鼻の彫りがある素顔。名のある城将の具足は保つ。
const BANK_SAMURAI = { hat: 'kabuto_f', menpo: 0, skin: 0xaa805e,
  face: { w: 0.97, jaw: 1.1, chin: 1.0, cheek: 1.3, gaunt: 0.8, brow: 1.35, nose: 1.2, nw: 1.0, eye: 1.1, t: 3 } };
const KIKKAWA = { flag: 'mori', armor: 0x49332b, hatColor: 0x63372c, lace: 0x756651, cloth: 0x343d3d, kasaDrape: false };
// 飢えた足軽の装い。追加の飢餓の段にも同じ設定を渡す。
// 12/12 クラウド 鳥取の持ち主：11/6 の「足軽は指物を捨てた」は 12/04 kaito「旗を持っていない兵は無しに」（ikusa_rules 九）で取り消し。
//   天王寺の関所で 木戸の城兵・木戸の控え・俵を担ぐ人足 が指物無し 23 → 毛利の指物を背に（飢えは細い体・鉢巻・素の頭・遅い歩みで見せる）
const HUNGRY = { flag: 'mori', armor: 0x4a463c, hatColor: 0x553b30, lace: 0x5a5444, cloth: 0x8a806a, kasaDrape: false };
// 飢えは傷と分ける。背丈と槍の長さを保ち、既存の体を細くして歩幅を抑える。
function hungryLook(g) {
  for (const u of g.units) {
    u.mesh.scale.set(0.88, 1, 0.9);
    u.speed *= 0.8; u.run = Math.min(u.run * 0.8, u.speed * 1.15);
    u.fat = Math.max(u.fat || 0, 0.7);
  }
}
// ======================================================================
// K661（11/30 stall_kick 係 iMac・docs/k651_howto.md の六の型）：元の setup の兵を置く所を、元の順のまま関数に分けた（TOTTORI_ARMY）。
//   元の戦（羽柴の足軽の本人）は SH.oda 0・SH.mori 1 で前と同じ。毛利家編 m14（舟を守る毛利の兵の本人）は shSide(true) で側を入れ替えて同じ関数を呼ぶ＝同じ所・同じ数
// ======================================================================
function* ttOda(rt) {
  const F = rt.flags;
  // ---- 川岸と柵を受け持つ組 ----
  yield 1; F.hide = yield* allyGroup.k(rt, { name: '羽柴の川岸の組', fixed: true, formation: 'line', anchor: { x: -38, z: 6 }, facing: -Math.PI / 2, width: 7, aggro: 10 },
    dress([{ type: 'samurai', n: 1, o: KUMIGASHIRA }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], ODA));
  yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
  // 11/15 K338：天王寺の出来に合わせ、柵の組は蜂須賀正勝が馬で率いる（史実：袋川の向こうに蜂須賀の陣）。
  yield 1; F.hachi = yield* allyGroup.k(rt, { name: '羽柴の柵の組', fixed: true, formation: 'line', anchor: { x: 10, z: FENCE_Z + 12 }, facing: Math.PI, width: 7, aggro: 10 },
    dress([{ type: 'busho', n: 1, o: { name: '蜂須賀正勝', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 1, o: KUMIGASHIRA }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], ODA));
  yield 1; F.hachi.leader = F.hachi.units.find((u) => u.name === '蜂須賀正勝');
  if (F.hachi.leader) { F.hachi.leader.campProtected = true; F.hachi.leader.noTarget = true; }
  F.oda = [F.hide, F.hachi];
}
function ttHonjin(...a) { return drainSteps(ttHonjinK(...a)); }
function* ttHonjinK(rt) {
  if (T7MIERU) itadaki(rt);
  rt.flags.honjin = seatedCamp(rt, { x: TAIKO.x, z: TAIKO.z, facing: Math.PI, team: SH.oda, faction: 'oda', mon: HF, guardFlag: HF, uma: 'fukube', beaconLeft: true, general: { name: '羽柴秀吉', hat: 'kabuto_bari' }, guard: V1TT ? 21 : 22, reserve: 0, runTo: { x: -20, z: 20 } });
  // 12/30 K1756-98：馬印は床几の真後ろで、行き先の印・大手門の屋根・幟の群れにいつも重なり、始めの画に写らなかった。同じ一本を陣幕の前の右手（大手口から見て札と門の屋根を外れ、空に抜ける所）へ出し、
  //   旗本二十二人のうち一人を馬印持ちとして横に立たせる（二十一＋一＝人数は同じ・持つ仕組みは orphan_flags.js のまま）。?v1tt=0 で前
  if (V1TT) {
    const x = TAIKO.x + 16, z = TAIKO.z + 11;
    rt.scene.traverse((o) => { if (o.userData?.uma === 'fukube' && !o.userData.k2Home && Math.hypot(o.position.x - TAIKO.x, o.position.z - TAIKO.z) < 14) o.position.set(x, rt.world.heightAt(x, z), z); });
    const g = rt.army.addGroup({ team: SH.oda, faction: 'oda', order: 'hold', fixed: true, name: '羽柴秀吉の馬印持ち', anchor: { x, z }, facing: 0, width: 1, aggro: 0, seekRange: 0 });
    rt.army.spawn(g, [{ type: 'ashigaru', n: 1, o: { flag: null } }]);
  }
}
function ttEhon(...a) { return drainSteps(ttEhonK(...a)); }
function* ttEhonK(rt) {
  rt.flags.ehon = seatedCamp(rt, { x: CASTLE.x, z: CASTLE.z, facing: 0, team: SH.mori, faction: 'mori', mon: 'sakuma', guardFlag: 'sakuma', general: { name: '吉川経家', hat: 'kabuto_m' }, guard: 15, guardWidth: 14, reserve: 0, guardAt: { x: CASTLE.x, z: CASTLE.z + 11, formation: 'line' }, runTo: { x: GATE.x, z: GATE.z - 8 } });
}
function ttHosts(...a) { return drainSteps(ttHostsK(...a)); }
function* ttHostsK(rt) {
  const F = rt.flags;
  // 丸山方面の秀長は西の付城から城へ向く。既存の旗本・控えを移し、兵は増やさない。
  F.hidenaga = seatedCamp(rt, { x: -132, z: -210, compact: true, facing: Math.PI / 2, team: SH.oda, faction: 'oda', mon: HF, guardFlag: HF, general: { name: '羽柴秀長' }, guard: 15, reserve: 0, runTo: { x: -132, z: -180 } });
  // 番所の戸口と襖に旗竿の束を重ねず、幕の外を通れる陣にする。
  F.nasa = seatedCamp(rt, { x: -56, z: -226, compact: true, facing: 0, team: SH.mori, faction: 'mori', mon: 'mori', general: { name: '奈佐日本之介' }, guard: 15, reserve: 0, runTo: { x: -30, z: -186 } });
  yield 1; F.castleGuards = [['森下道誉', GATE.x + 24, GATE.z - 18], ['中村春続', CASTLE.x + 16, CASTLE.z - 13]].map(([name, x, z]) => {
    const g = enemyGroup(rt, { fixed: true, noAI: true, faction: 'mori', name: name + 'と近習', anchor: { x, z }, facing: 0, width: 3, formation: 'ring', aggro: 4 },
      dress([{ type: 'busho', n: 1, o: { name, invuln: true, horse: false } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }], KIKKAWA));
    g.units[0].campProtected = true;
    return g;
  });
}
function ttAsano(...a) { return drainSteps(ttAsanoK(...a)); }
function* ttAsanoK(rt) {
  const F = rt.flags;
  F.asano = yield* allyGroup.k(rt, { fixed: true, noAI: true, noRout: true, mon: 'asano', name: '浅野長吉の手', anchor: { x: -100, z: -22 }, facing: Math.PI / 2, width: 8, formation: 'line', order: 'hold', aggro: 0, morale: 95 },
    dress([{ type: 'busho', n: 1, o: { name: '浅野長吉', invuln: true, horse: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 6 }], { ...ODA, flag: 'asano' }));   // 浅野の手の指物は違い鷹の羽
  yield 1; F.asano.leader = F.asano.units.find((u) => u.name === '浅野長吉');
  if (F.asano.leader) { F.asano.leader.campProtected = true; F.asano.leader.noTarget = true; }
}
function ttBank(...a) { return drainSteps(ttBankK(...a)); }
function* ttBankK(rt) {
  const F = rt.flags;
  // 舟の護衛と控えは始めから岸に置く。名のある城将を前線の番兵へ重ねない。
  // 11/6 kaito の目（一3）：始まりの札の後ろで、舟の番が篝火の横に一列に並んで突っ立っていた。番は荷の山を囲んで四方を見張る輪にする。
  F.guard = yield* enemyGroup.k(rt, { fixed: true, historicalOrders: true, faction: 'mori', name: '舟の番', ...(K1225BK ? { capKeep: 9 } : {}), anchor: { x: -52, z: -20 }, facing: Math.PI / 2, width: 5, formation: 'ring', aggro: 12, morale: 85, fleeDir: { x: 0, z: -1 } },
    dress([{ type: 'samurai', n: 1, o: BANK_SAMURAI }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], KIKKAWA));
  // 夜の舟の番は、寄せ手に気づくまで（舟の夜の下知まで）撃たない。組へ着く前に遠くから撃ち倒さない。
  F.guard.fire = false;
  yield 1; F.guard2 = yield* enemyGroup.k(rt, { fixed: true, historicalOrders: true, faction: 'mori', name: '川上の舟の番', ...(K1225BK ? { capKeep: 7 } : {}), anchor: { x: -54, z: -58 }, facing: Math.PI / 2, width: 4, formation: 'line', aggro: 6, morale: 85, fleeDir: { x: 0, z: -1 } },
    dress([{ type: 'samurai', n: 1, o: BANK_SAMURAI }, { type: 'ashigaru', n: 7 }], KIKKAWA));
  F.bankGroups = [F.guard, F.guard2];
  if (K1223BANK) for (const g of F.bankGroups) g.npcTakeMult = 0.35;
  yield 1; if (K1225BK) for (const g of F.bankGroups) g.noSleepFar = true;   // 本物の枠を本人の周りへ寄せる共通の眠らせ（real_focus.js）で岸の組を三人へ外さない（稲葉山の大手と同じ印）
  F.niage = [];
  if (K1219NIAGE) for (const [i, b] of BOATS.entries()) {
    yield 1; const g = yield* enemyGroup.k(rt, { fixed: true, historicalOrders: true, faction: 'mori', name: '舟の荷揚げの兵' + (i ? ' 二' : ' 一'), ...(K1225BK ? { capKeep: 4 } : {}), anchor: { x: b.x + 4.5, z: b.z - 1 }, facing: -Math.PI / 2, width: 2, formation: 'line', aggro: 7, morale: K1219NIAGE2 ? 60 : 40, dmgMult: 0.7, fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'ashigaru', n: 4, o: { hat: 'hachimaki' } }], KIKKAWA));
    g.fire = false;
    if (K1219NIAGE2) for (const u of g.units) u.takeNonPlayer = 0.35;
    if (K1225BK) g.noSleepFar = true;
    F.niage.push(g); F.bankGroups.push(g);
  }
  // 城兵は初めから木戸の内に待つ。新手はこの控えが道を通って出る。
  // 柵の実兵は共通設定で減るため、城兵も三組計二十一人に絞る。
  // 飢えた兵の打つ間を長くし、足軽大将が味方と二〜三分持ちこたえられる余地を作る。
  // 下りも退却時と同じ折れ道を使う。後列が持ち場へ直進して切岸で止まるのを防ぐ。
  yield 1; F.sallies = [0, 1, 2].map((i) => enemyGroup(rt, { fixed: true, noAI: true, faction: 'mori', name: i ? '木戸の控え' : '木戸の城兵',
    anchor: { ...SALLY_SEATS[i] }, facing: 0, width: 3, colW: 2, formation: 'column', roadColumn: true, followColumnRoad: true, aggro: 5, morale: 55, dmgMult: 1.0, fleeDir: { x: 0, z: -1 } },
    // 11/6 kaito の目：三か月飢えた城兵が、白い大きな指物をそろえた元気な隊に見えた。足軽は指物を捨て、陣笠も無く鉢巻か素の頭（組頭の侍だけ指物）。
    dress([{ type: 'samurai', n: 1, o: { ...BANK_SAMURAI, cdBase: 2, windup: 0.6, flag: 'mori', flagScale: 0.6 } },
      // 11/15 K338：天王寺の押し寄せに合わせ、三組とも厚く（一組七→十一。史実：飢えた城兵が柵へ殺到した）。
      { type: 'ashigaru', n: 5, o: { cdBase: 2.4, windup: 0.65, hat: 'hachimaki' } },
      { type: 'ashigaru', n: 5, o: { cdBase: 2.0, windup: 0.65, hat: 'none' } }], HUNGRY)));
  yield 1; for (const g of F.sallies) hungryLook(g);
  // K499 12/05 クラウド 鳥取の持ち主：鉄砲組は柵の十七m 後ろ・槍組の背に立ち、味方の背が射線を塞いで（allyInLine）
  //   描かずの通しで四発しか撃たなかった。柵の口（x 0〜20）の左の柵の内一・五m に据え、口へ寄る城兵を横から撃つ
  //   （自分の側の柵は十二m の内なら杭の間から撃てる＝army_ranged.js shotBlocked の K644）。人数は同じ十一。
  F.tgun = yield* allyGroup.k(rt, { fixed: true, name: '柵の鉄砲組', anchor: { x: -7, z: FENCE_Z + 2.4 }, facing: Math.PI, width: 9, aggro: 4, formation: 'line' },   // 12/05 鳥取の持ち主（写真 200秒）：「柵の内の鉄砲組」は下の隊の札で「柵…の鉄砲組」と切れた→五字に
    dress([{ type: 'samurai', n: 1, o: KUMIGASHIRA }, { type: 'gun', n: 10 }], ODA));
}
function ttSettle(rt) {
  const F = rt.flags;
  // 11/6 kaito の目（一3）：始まりの札の後ろ（世界が止まる間）で、舟の番と荷揚げの兵が一列に突っ立っていた。
  //   岸の番と荷揚げの兵は、半ばが荷と篝火の脇に屈んで米を下ろす姿で待つ（動き出すか狙いが付けば立つ。army_anim の _crouch）。
  for (const g of rt.army.groups) if (g === F.guard || g === F.guard2 || /^舟の荷揚げの兵/.test(g.name || ''))
    g.units.forEach((u, i) => { if (i % 2 === 0 && u.type !== 'samurai') u._crouch = true; });
  // 11/4：川上の岸で終わらずに押し合い続ける二組（β）はやめた。岸で戦うのは舟の番・荷揚げの兵と、それに懸かる羽柴の組だけ。
  // 主殿と陣所の床・護衛の持ち場を保ち、軽い備えから兵を追加しない。
  for (const g of rt.army.groups) {
    g.noAI = true;
    // 待機中の城兵も、共通の小勢の寄せで持ち場を離れない。
    // この戦の道順・接近への応戦・柵への出撃はそのまま使う。
    if (g.team === SH.mori) g.historicalOrders = true;
  }
  for (const c of [F.honjin, F.ehon, F.hidenaga, F.nasa]) {
    c.guard.guard = true; c.guard.guardSight = 18; c.guard.guardLeash = 7;
    if (c.general) { c.general.campProtected = true; c.general.noTarget = true; c.general.group.aggro = 0; }
  }
  // 名乗りの札だけでも敵味方と所属が分かる。実在の将の名は保つ。
  for (const g of rt.army.groups) for (const u of g.units) {
    if (u.isPlayer || !['samurai', 'busho', 'cavalry'].includes(u.type)) continue;
    // 名乗りに「敵の」「味方の」は付けない（当時の名乗りの形）。
    const side = g.team === SH.mori ? '毛利方' : '羽柴方';
    u.nanori = u.name ? `我こそは${side}の${u.name}なり！` : `${side}の者ども、槍をそろえよ！`;
  }
}
export const TOTTORI_ARMY = { oda: ttOda, honjin: ttHonjin, ehon: ttEhon, hosts: ttHosts, asano: ttAsano, bank: ttBank, settle: ttSettle,
  // 毛利家編 m14 が呼ぶ一続き（元の setup と同じ順。間の戦場の建て・本人の組・篝火は元の setup だけ）
  *all(rt) { yield* ttOda(rt); ttHonjin(rt); ttEhon(rt); ttHosts(rt); ttAsano(rt); yield; ttBank(rt); ttSettle(rt); } };
export { SH as TOTTORI_SH, shSide as tottoriSide, ttMobileCap as tottoriMobileCap };
const trap = (d, hw, edge) => { const t = Math.max(0, Math.min(1, (hw - d) / edge)); return t * t * (3 - 2 * t); };

const SEATS = TOTTORI_SEATS;
const BANK_FORT = SEATS.find(k => k.id === 'kuridani');
// 本の段状の曲輪を参考にした推定。寸法・道・平場は保ち、角だけ尾根へなじませる。
const seatCut = k => Math.min(6, k.w * .4, k.d * .4);
function seatEdge(k, x, z) {
  const dx = Math.abs(x - k.x), dz = Math.abs(z - k.z), cut = seatCut(k);
  return cut ? Math.max(dx - k.w, dz - k.d, (dx + dz - k.w - k.d + cut) * Math.SQRT1_2)
    : Math.max(dx - k.w, dz - k.d);
}
function seatOutline(k) {
  const x0 = k.x - k.w, x1 = k.x + k.w, z0 = k.z - k.d, z1 = k.z + k.d, c = seatCut(k);
  return c ? [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c],
    [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c], [x0 + c, z0]]
    : [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
}
// 12/26 K564（鳥取 iPhone 高の描く回数 146〜171／帳 120）：井楼二十三基の足（四本ずつの束）が櫓ごとに一回ずつ描かれ、
//   見える所だけで一コマ六回あった。動かない足なので、組み立ての終わりに材質ごとの一つの束へ移す（形・置き場・影は同じ）。?k1226ft=0 で前
function mergeLookoutFeet(rt) {
  if (typeof location !== 'undefined' && /[?&]k1226ft=0/.test(location.search)) return;
  const by = new Map();
  rt.scene.updateMatrixWorld(true);
  rt.scene.traverse((o) => { if (o.isInstancedMesh && o.count === 4 && o.parent?.userData.naka && o.parent.children[0]?.isLOD && o.parent.parent === rt.scene) { const l = by.get(o.material) || []; l.push(o); by.set(o.material, l); } });
  const m = new THREE.Matrix4(), w = new THREE.Matrix4();
  for (const [mat, list] of by) {
    if (list.length < 2) continue;
    const n = list.reduce((a, f) => a + f.count, 0), im = new THREE.InstancedMesh(list[0].geometry, mat, n);
    let i = 0;
    for (const f of list) { for (let k = 0; k < f.count; k++) { f.getMatrixAt(k, m); w.multiplyMatrices(f.matrixWorld, m); im.setMatrixAt(i++, w); } f.parent.remove(f); }
    im.castShadow = true; im.receiveShadow = true; im.name = '井楼の足の束'; im.userData.noMerge = true;
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); rt.scene.add(im);
  }
}
function tottoriLookout(W, x, z, team = 0, boarded = false, height = 8.8) {
  // 材質・形・遠景の粗い形・登れる床は共有部品をそのまま使う。
  return yagura(W, x, z, true
    ? { team, mon: team ? 'mori' : HF, boarded, logFrame: true, crossLashings: true, height } : {});
}
// 12/26 クラウド 鳥取の持ち主（17:35 の回・K564 帳の上限 120）：描く一覧に「井楼の足の根石（四本の束）」が井楼一基ごとに一回ずつ
//   （一コマ六回）描かれていた。形と材質は全基で共有なので、建て終えた後に全基の足を一つの束へ寄せる（置き場・形・材質・影は同じ。?k1226ytf=0 で前）。
const K1226YTF_OFF = typeof location !== 'undefined' && /[?&]k1226ytf=0/.test(location.search);
function tottoriLookoutFeet(rt) {
  if (K1226YTF_OFF) return;
  const feet = [];
  for (const root of rt.scene.children) {
    if (!root.isGroup || !root.userData.naka) continue;
    for (const ch of root.children) if (ch.isInstancedMesh && ch.count === 4 && !ch.children.length) feet.push(ch);
  }
  if (feet.length < 2) return;
  const geo = feet[0].geometry, mat = feet[0].material, list = feet.filter(f => f.geometry === geo && f.material === mat);
  if (list.length < 2) return;
  const im = new THREE.InstancedMesh(geo, mat, list.length * 4), m = new THREE.Matrix4(), w = new THREE.Matrix4();
  let n = 0;
  for (const f of list) {
    f.updateWorldMatrix(true, false); w.copy(f.matrixWorld);
    for (let i = 0; i < 4; i++) { f.getMatrixAt(i, m); im.setMatrixAt(n++, m.premultiply(w)); }
    f.parent.remove(f);
  }
  im.name = '井楼の足の束'; im.castShadow = true; im.receiveShadow = true;
  im.computeBoundingSphere(); rt.scene.add(im);
  tottoriSmallBake(rt, im);
}
// 12/26 クラウド 鳥取の持ち主（21:35 の回・K564 帳の上限 120）：描く一覧で、井楼の足の根石・屋根の重石・井戸の口が
//   色だけ違う同じ質（標準・ざらざら・絵なし）の小さい束で一つずつ（一コマ三回）描かれていた。建て終えた後に三つを一つの形へ焼き、
//   色は頂点の色へ移して一回で描く（置き場・形・色・影は同じ。?k1226sbk=0 で前）。
// 12/27 鳥取の係（K582）：木戸に着いた使いが、逃げる城兵一人に肩で押されて城道を三十m 下まで流され戻らなかった（0015・0038 の跡）。
//   使いの列は敵に押されない印（noShoveFoe・army_move.js の押しの一か所）を付ける。?k1227ns=0 で前
const K1227NS_OFF = typeof location !== 'undefined' && /[?&]k1227ns=0/.test(location.search);
const K1226SBK_OFF = typeof location !== 'undefined' && /[?&]k1226sbk=0/.test(location.search);
function tottoriSmallBake(rt, feet) {
  if (K1226SBK_OFF) return;
  const list = [feet, ...rt.scene.children.filter(o => o.userData.k1226sbk)].filter(o => o && o.isInstancedMesh && o.parent);
  const ok = (m) => m && m.isMeshStandardMaterial && !m.map && !m.normalMap && !m.roughnessMap && !m.transparent && !m.vertexColors
    && m.roughness >= .95 && m.metalness <= .05 && m.emissive.getHex() === 0;
  const use = list.filter(o => ok(o.material) && o.geometry.attributes.position && o.geometry.attributes.normal);
  if (use.length < 2) return;
  const geos = [], m = new THREE.Matrix4();
  let cast = false;
  for (const o of use) {
    o.updateWorldMatrix(true, false);
    const base = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
    for (const k of Object.keys(base.attributes)) if (k !== 'position' && k !== 'normal') base.deleteAttribute(k);
    const c = o.material.color, n = base.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    base.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); geos.push(base.clone().applyMatrix4(m)); }
    base.dispose(); cast = cast || o.castShadow;
  }
  const merged = mergeGeometries(geos); geos.forEach(g => g.dispose());
  if (!merged) return;
  for (const o of use) o.parent.remove(o);
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true }));
  mesh.name = '小さい石と井戸の束'; mesh.castShadow = cast; mesh.receiveShadow = true;
  merged.computeBoundingSphere(); rt.scene.add(mesh);
}
// 写真の丸太・板・縄の備えを、長囲いの持ち場の両端に集める推定復元。
// 中央の乱戦・岸への往復路には置かず、細部は近い陣だけ。更新処理と光源は増やさない。
function tottoriCampTools(rt) {
  const W = rt.world, pieces = [[], [], [], []];
  const pose = new THREE.Object3D(), color = new THREE.Color();
  const wood = 0x766044, bamboo = 0x8b8753, rope = 0xafa080, iron = 0x302c27;
  const add = (kind, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => {
    pose.position.set(x, y, z); pose.rotation.set(rx, ry, rz); pose.scale.set(sx, sy, sz);
    pose.updateMatrix(); pieces[kind].push({ matrix: pose.matrix.clone(), col });
  };
  // 七本の竹を束ねた備蓄。節と二か所の縄で、一本の緑の柱に見せない。
  for (const [x, z] of [[-24, 37], [-22.8, 37.3], [48, 29], [49.2, 29.3]]) {
    const y = W.heightAt(x, z);
    for (let j = 0; j < 7; j++) {
      const a = j * Math.PI / 3, r = j === 6 ? 0 : .19;
      const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, h = 1.85 + (j % 3) * .09;
      add(1, bx, y + h / 2, bz, .095, h, .095, j % 2 ? bamboo : 0x777849);
      for (let k = 1; k < 5; k++) add(1, bx, y + k * .37, bz, .105, .035, .105, 0x686b40);
    }
    for (const h of [.45, 1.42]) add(2, x, y + h, z, .3, .3, .65, rope, Math.PI / 2);
  }
  // 板盾を控えの脇へ立て掛ける。写真二枚目の木幌の板面と横桟を参考に、車は付けない。
  for (const [x, z] of [[-26, 40], [46, 35]]) {
    const y = W.heightAt(x, z);
    for (let k = 0; k < 3; k++) {
      const bx = x + k * 1.18;
      for (let j = 0; j < 4; j++) add(0, bx + (j - 1.5) * .25, y + .94, z,
        .24, 1.85, .065, j % 2 ? 0x867350 : 0x79674a, -.12);
      for (const h of [.4, 1.4]) add(0, bx, y + h, z + .08 - (h - .94) * .12,
        1.04, .09, .09, wood);
      add(1, bx, y + .55, z + .42, .055, 1.2, .055, wood, -.65);
    }
    // 盾の後ろに積んだ短い薪。全て同じ六角柱で端面の形を保つ。
    for (let j = 0; j < 9; j++) add(1, x + (j % 3) * .21, y + .13 + Math.floor(j / 3) * .18,
      z + 1, .1, 1.3 - (j % 2) * .15, .1, j % 2 ? wood : 0x5b4b36, Math.PI / 2);
  }
  // 既存の焚火を炊事場へ。黒い釜と口縁、吊り縄、二股の支柱と横木。
  // 火・煙は既存の二基を使い、飢えた城内には炊事場や米を置かない。
  for (const [x, z] of [[-10, 30], [20, 34]]) {
    const y = W.heightAt(x, z);
    for (const side of [-1, 1]) {
      const bx = x + side * .85, ground = W.heightAt(bx, z);
      add(1, bx, ground + .9, z, .06, 1.8, .06, wood);
      add(1, bx - side * .07, ground + 1.7, z, .035, .4, .035, wood, 0, 0, side * .45);
    }
    add(1, x, y + 1.72, z, .055, 2, .055, wood, 0, 0, Math.PI / 2);
    add(1, x, y + 1.3, z, .018, .8, .018, rope);
    add(3, x, y + .85, z, .42, .4, .42, iron);
    add(1, x, y + .8, z, .41, .015, .41, 0x24231e);
    add(2, x, y + .85, z, .42, .42, .7, iron, Math.PI / 2);
    for (const side of [-1, 1]) add(1, x + side * .32, y + .95, z,
      .022, .3, .022, iron, 0, 0, side * .45);
    // 火から離した水桶。細板の胴と二つの箍、上面は暗い水色。
    const bx = x + 1.9, bz = z + .6, by = W.heightAt(bx, bz);
    add(1, bx, by + .28, bz, .29, .55, .29, wood);
    add(1, bx, by + .56, bz, .25, .015, .25, 0x373c35);
    for (const h of [.12, .44]) add(2, bx, by + h, bz, .29, .29, .7, iron, Math.PI / 2);
  }
  const shapes = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(1, 1, 1, 6),
    new THREE.TorusGeometry(1, .06, 3, 10), new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)];
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  // 12/26 クラウド 鳥取の持ち主（20:41 の回）?k1226pm：四束（箱・六角柱・輪・半球）は形が違うだけで材質は一つ。
  //   置いた形を一つの形へ焼き、色は頂点の色に移して一回で描く（一コマ描く 3 回減。置き場・形・色・影の受けは同じ。?k1226pm=0 で前）
  if (!(typeof location !== 'undefined' && /[?&]k1226pm=0/.test(location.search))) {
    const geos = [];
    pieces.forEach((parts, kind) => {
      const base = shapes[kind].index ? shapes[kind].toNonIndexed() : shapes[kind];
      for (const part of parts) {
        const g = base.clone(); g.applyMatrix4(part.matrix); color.setHex(part.col);
        const n = g.attributes.position.count, ca = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { ca[i * 3] = color.r; ca[i * 3 + 1] = color.g; ca[i * 3 + 2] = color.b; }
        g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); geos.push(g);
      }
    });
    if (geos.length) {
      const merged = mergeGeometries(geos); geos.forEach(g => g.dispose()); shapes.forEach(g => g.dispose());
      material.vertexColors = true;
      const mesh = new THREE.Mesh(merged, material);
      mesh.receiveShadow = true; mesh.geometry.computeBoundingSphere(); rt.scene.add(mesh);
    }
    return;
  }
  pieces.forEach((parts, kind) => {
    const mesh = new THREE.InstancedMesh(shapes[kind], material, parts.length);
    parts.forEach((part, i) => { mesh.setMatrixAt(i, part.matrix); mesh.setColorAt(i, color.setHex(part.col)); });
    // 小物の影は受けるだけ。四束にまとめ、遠方の山城へ細部を複製しない。
    mesh.receiveShadow = true; mesh.computeBoundingSphere(); rt.scene.add(mesh);
  });
}
// 太閤ヶ平の内陣は百日余りの兵糧攻めの本陣。陣幕の外の北と東の縁に板葺きの陣小屋を並べ、脇に兵糧の俵を積む（本の春日山 CG の段の小屋の詰まり方）。
// 棟数と位置は推定。登り道・櫓台への坂・旗本と控えの場は空ける。
function taikoBarracks(rt, W) {
  const spots = [[-6, -23, 0], [3, -23, 0], [12, -23, 0], [21, -23, 0], [-15, -23, 0],
    // 11/19 クラウド持ち主（中学生の bot 117秒：(136,-147) で櫓台の坂の口 (125.5,-150) へ進めず二度止まり、櫓台の段が262秒）：
    //   西の一棟（-15,-8）は幕の西から坂の口へ抜ける道の上（x135〜139・z-153〜-146）に立っていた。
    //   道の北（-18,-11）へ寄せても、指の棒で坂の口を探して歩き回る所（x130〜137）に掛かり三十秒止まった。幕の北の空き地（-6,-14）へ
    [22, -13, Math.PI / 2], [-6, -14, 0]];
  const placed = [];
  for (const [dx, dz, rot] of spots) {
    const x = TAIKO.x + dx, z = TAIKO.z + dz, w = 7, d = 4, c = Math.cos(rot), s = Math.sin(rot);
    let low = Infinity, high = -Infinity, clear = true;
    for (const ex of [-w / 2 - .6, 0, w / 2 + .6]) for (const ez of [-d / 2 - .6, 0, d / 2 + .6]) {
      const px = x + ex * c + ez * s, pz = z - ex * s + ez * c, y = W.heightAt(px, pz);
      low = Math.min(low, y); high = Math.max(high, y);
      if (roadDistance(px, pz) < 2.8 || Math.abs(px - TAIKO.x) > TX - 1.5 || Math.abs(pz - TAIKO.z) > TZ - 1.5) clear = false;
    }
    if (!clear || high - low > .6) continue;
    // 塞がった箱を、鳥取の長屋と同じ土間・板間・柱梁を持つ陣小屋へ替える。
    // 手本と推定範囲は docs/tottori-interior-reference.md。表口も内戸も共通の板戸で横に滑る。
    // 部材と材質は既存の用屋を共用し、中の細工は近づいた時だけ作る。
    goten(rt, x, z, { w, d, rot, doorX: 0, team: SH.oda, tile: false,
      naka: true, noTarget: true, kind: 'nagaya', profile: 'tottori', name: '本陣の陣小屋',
      interiorH: 2.4, entryW: 1.6, fieldFort: true, weatheredBoards: true, boardRoof: true,
      boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
      eave: .65, eaveThickness: .08 });
    placed.push([x, z, rot]);
  }
  // 兵糧は小屋の妻側に二山だけ。俵の形と材質は共通の物を使い回す。
  for (const [x, z, rot] of placed.filter((_, i) => i % 3 === 1)) {
    const px = x + Math.cos(rot) * 5.2, pz = z - Math.sin(rot) * 5.2;
    if (roadDistance(px, pz) > 3) rt.scene.add(tawara(W, px, pz, rot, 6));
  }
}
// 千代川の対岸（西岸）に、川を塞ぐ羽柴方の陣小屋（板葺き）と篝火。持ち場から川越しに最初の画面の正面に入る。
// 棟数と位置は推定。水と道を避け、一つの束へ結合する。
function tottoriBankHuts(rt, W) {
  const batch = makeSimpleBatch(), placed = [];
  for (const [x, z, rot] of [[-89, 2, 1.45], [-91, -9, 1.6], [-88, 13, 1.35], [-93, 22, 1.5]]) {
    let low = Infinity, high = -Infinity, clear = true;
    // 屋根の軒先と表口の踏段まで、水際・道・急斜面を避ける。
    const highQuality = SETTINGS.quality === 'high';
    const xs = highQuality ? [-4.2, 0, 4.2] : [-3.2, 0, 3.2];
    const zs = highQuality ? [-2.7, 0, 4.8] : [-2.2, 0, 2.2];
    for (const ex of xs) for (const ez of zs) {
      const px = x + ex * Math.cos(rot) + ez * Math.sin(rot), pz = z - ex * Math.sin(rot) + ez * Math.cos(rot), y = W.heightAt(px, pz);
      low = Math.min(low, y); high = Math.max(high, y);
      if (roadDistance(px, pz) < 2.8 || W.waterDepthAt(px, pz) > 0) clear = false;
    }
    if (!clear || high - low > 1.1) continue;
    if (highQuality) {
      // 対岸の控え小屋も箱で塞がず、鳥取の陣小屋と同じ土間・板間・柱梁で組む。
      // 板壁の手本と推定範囲は docs/tottori-interior-reference.md。
      // 表戸・内戸は naka.js・naka_doors.js 共通の板戸。室内は接近時だけ作る。
      goten(rt, x, z, { w: 7, d: 4, rot, doorX: 0, team: SH.oda, tile: false,
        naka: true, noTarget: true, kind: 'nagaya', profile: 'tottori', name: '西岸の陣小屋',
        interiorH: 2.4, entryW: 1.6, fieldFort: true, weatheredBoards: true, boardRoof: true,
        boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
        eave: .65, eaveThickness: .08 });
    } else hut(W, x, z, 7, 4, rot, { ita: true, minka: false, h: 2.1, wall: placed.length % 2 ? 0x746957 : 0x82735e, batch });
    placed.push([x, z, rot]);
  }
  finalizeSimpleBatch(rt, batch);
  // 小屋の川側に篝火を二基。暗い対岸に板壁と屋根の形を浮かせ、川面へ照りを落とす。
  const fires = placed.filter((_, i) => i < 2).map(([x, z]) => [x + 5.5, z + 4.5]).filter(([x, z]) => W.waterDepthAt(x, z) <= 0);
  if (fires.length) {
    kagaribiShared(rt.scene, W, fires);
    for (const [x, z] of fires) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 16, lightColor: 0xff8a3a, lightStrength: 1.4, lightDecay: 0, waterReflection: true });
  }
}
// 持ち場の北、毛利の舟の荷揚げ場。岸へ下ろした兵糧の俵の山・篝火・毛利の幟と、川上に繋いだ小舟。
// 持ち場から最初の画面の正面に入る。俵は当たりを持たせず（岸の道順を変えない）、篝火は既存の光の付け替えだけ。
function tottoriLanding(rt, W) {
  for (const [x, z, rot, n] of [[-50, -40, .3, 6], [-47.5, -44, -.2, 6], [-52, -47, .1, 5], [-46, -50, .5, 3], [-50.5, -53, -.4, 6]]) {
    rt.scene.add(tawara(W, x, z, rot, n, { solid: false }));
  }
  // 岸の道（羽柴の川岸の組から舟まで）にも二基。暗い一枚の地面に火の照りの溜まりを作る。
  const fires = [[-45, -38], [-44, -55], [-55, -60], [-41, -14], [-47, -26]];
  kagaribiShared(rt.scene, W, fires);
  for (const [x, z] of fires) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 16, lightColor: 0xff8a3a, lightStrength: 1.4, lightDecay: 0 });
  for (const [x, z] of [[-48, -58], [-43, -60], [-53, -36]]) rt.scene.add(nobori(W, x, z, 'mori', 5.5));
  // 川上だけに隠さず、岸の組の対面から奥へ三艘を連ねる。
  // 放火する二艘より沖へ離し、同じ七歩の船体と材質を使い回す。
  for (const [z, rot] of [[10, -.10], [-10, -.05], [-26, .08]]) {
    const x = riverX(z) - 1.5, y = W.heightAt(x, z) + W.waterDepthAt(x, z);
    rt.scene.add(kobune(x, y + .05, z, rot, 7));
    // 12/06 K168 クラウドか：沖の三艘は形だけで当たりが無く、川を徒で渡ると舟の胴を素通りした（collide_audit 鳥取の疑い8の上位は全部この舟）。
    //   大坂木津の舟と同じ物差しで一艘ずつ当たり（+z が舳先）。?nok168tottoriFune で前
    if (!/[?&]nok168tottoriFune/.test(globalThis.location?.search || '')) solidRect(x - Math.sin(rot) * 1.2, z - Math.cos(rot) * 1.2, 2.2, 7 + 3.2, rot);
  }
}
// 久松山の西の斜面（川岸から見上げる面）に、段の平場と板小屋・柵を重ねる。月明かりで段の影が読める明るさの土と板。
// 段の数・位置は推定の補景。見た目だけで当たりも兵の配置も足さず、形と材質は三つの束にまとめる。
// 手前の栗谷側の付城には羽柴方の陣幕と兵糧の俵を置く。
function hisamatsuTerraces(rt, W) {
  const R = new THREE.Object3D(), pads = [], tops = [], walls = [], wood = [], lamps = [], spots = [];
  const put = (list, x, y, z, sx, sy, sz, ry, rz = 0) => list.push([x, y, z, sx, sy, sz, ry, rz]);
  for (const [li, L] of [18, 32, 46, 60].entries()) {
    for (let z = -44 - li * 3; z > -122; z -= 10 + li % 2 * 2) {
      let x0 = null;
      for (let x = -75; x < 10; x += 0.5) if (W.heightAt(x, z) >= L) { x0 = x; break; }
      if (x0 === null || roadDistance(x0, z) < 5) continue;
      const gx = W.heightAt(x0 + 1, z) - W.heightAt(x0 - 1, z), gz = W.heightAt(x0, z + 1) - W.heightAt(x0, z - 1);
      const gl = Math.hypot(gx, gz) || 1, ox = -gx / gl, oz = -gz / gl, ry = Math.atan2(-oz, ox);
      // 外へ張り出す平場と、下の切岸まで届く土の面。
      // 平場の半分は山へ埋め、外へは二歩半だけ張り出す。切岸の面は下の斜面へ潜るまで伸ばす。
      const cx = x0, cz = z, foot = W.heightAt(x0 + ox * 3, z + oz * 3);
      const depth = Math.max(1.2, Math.min(8, L - foot + 1));
      put(pads, cx, L - 0.3 - depth / 2, cz, 5, depth, 8.5, ry);
      put(tops, cx, L - 0.15, cz, 5.2, 0.3, 8.7, ry);
      // 板小屋は段の三つに二つ。山側へ寄せ、片流れの板屋根を外へ下げる。
      if ((li + Math.round(z)) % 3 !== 0) {
        const hx = x0 - ox * 0.6, hz = z - oz * 0.6;
        put(walls, hx, L + 1, hz, 2.6, 2, 4.2, ry);
        put(wood, hx + ox * 0.2, L + 2.25, hz + oz * 0.2, 3.4, 0.12, 4.8, ry, -0.32);
        // 外を向く戸口の隙から漏れる灯り。夜の山肌で段の並びを読ませる。
        put(lamps, hx + ox * 1.32, L + 0.9, hz + oz * 1.32, 0.05, 1.1, 0.5, ry);
      }
      // 段の縁の柵：杭と二本の横木。
      const ex = x0 + ox * 2.35, ez = z + oz * 2.35, tx = -oz, tz = ox;
      for (let k = -4; k <= 4; k += 1.33) put(wood, ex + tx * k, L + 0.7, ez + tz * k, 0.13, 1.4, 0.13, ry);
      for (const yy of [0.55, 1.15]) put(wood, ex, L + yy, ez, 0.07, 0.08, 8.2, ry);
      spots.push({ x0, z, L, ox, oz, ry, ex, ez, tx, tz, hut: (li + Math.round(z)) % 3 !== 0 });
    }
  }
  // 上の段には城の共通の部品：段の縁に板塀、高い段の三か所に二重の櫓（板壁・板葺き）。山腹の灯りで月夜にも屋根の形を見せる。
  let yaguraLeft = 3;
  for (const q of spots.filter(q => q.L >= 32).sort((a, b) => b.L - a.L || a.z - b.z)) {
    castlePart(W, 'hei', { pts: [[q.ex - q.tx * 4, q.ez - q.tz * 4], [q.ex + q.tx * 4, q.ez + q.tz * 4]], yAt: () => q.L, h: 2.1, kind: 'ita', sama: 1.6 }, { era: 'early' });
    if (q.hut || !yaguraLeft || q.L < 46) continue;
    yaguraLeft--;
    const yx = q.x0 - q.ox * 0.4, yz = q.z - q.oz * 0.4;
    castlePart(W, 'niju', { x: yx, z: yz, rot: q.ry, y: q.L, w: 6, d: 4.6, h1: 3.6, h2: 2.8 }, { era: 'early' });   // 天正九年は土の城：櫓の下に石垣を積まない
    W.addFire(yx + q.ox * 3.2, yz + q.oz * 3.2, { torch: true, h: q.L - W.heightAt(yx + q.ox * 3.2, yz + q.oz * 3.2) + 1.2, size: 0.5, smoke: false, lightRadius: 14, lightColor: 0xffa060, lightStrength: 1.4, lightDecay: 0 });
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (const [list, mat] of [[pads, new THREE.MeshLambertMaterial({ color: 0x4e4436, emissive: 0x0b0c10 })], [tops, new THREE.MeshLambertMaterial({ color: 0x8a7a62, emissive: 0x15171d })], [walls, new THREE.MeshLambertMaterial({ color: 0xa89878, emissive: 0x1b1c22 })],
    [wood, new THREE.MeshLambertMaterial({ color: 0x5e4f3e, emissive: 0x101116 })], [lamps, new THREE.MeshBasicMaterial({ color: 0xffa04a })]]) {
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(box, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const q = list[i]; R.position.set(q[0], q[1], q[2]); R.rotation.set(0, q[6], q[7]); R.scale.set(q[3], q[4], q[5]); R.updateMatrix(); mesh.setMatrixAt(i, R.matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); rt.scene.add(mesh);
  }
  // 手前の付城の平場：道と番所を避けた所に陣幕を一張り、脇へ兵糧の俵を二山。
  const k = BANK_FORT;
  for (const [x, z] of [[k.x + 6, k.z + 2], [k.x + 4, k.z - 4], [k.x - 2, k.z + 3]]) {
    let ok = true;
    for (const dx of [-5, 0, 5]) for (const dz of [-4, 0, 4]) if (roadDistance(x + dx, z + dz) < 3 || seatEdge(k, x + dx, z + dz) > -0.5) ok = false;
    if (!ok) continue;
    rt.scene.add(jinmaku(W, x, z, 8, 6, 4, { mon: HF, contour: true }));
    for (const [tx, tz, r] of [[x - 5.5, z + 1, 0.3], [x + 5.5, z - 1, -0.2]]) if (roadDistance(tx, tz) > 2.5) rt.scene.add(tawara(W, tx, tz, r, 6));
    break;
  }
}
// 曲輪の奥に低い物置を添え、屋敷一棟だけが広い空地に立つ並びを避ける。
// 細かな位置は推定。道・屋敷・民のいる木戸内には増やさず、共通の用屋で中まで作る。
function tottoriOutbuildings(rt) {
  const W = rt.world;
  for (const [id, x, z, w, d, rot] of [
    ['sanjo', -4, -149, 5, 3, 0],
    ['maruyama', -28, -232, 6, 3, 0],
    ['karigane', 27, -216, 4, 3, Math.PI / 2],
    ['hidenaga', 109, -92, 7, 3, 0],
    ['hamasaka', -132, -214, 4, 3, Math.PI / 2],
  ]) {
    const k = SEATS.find(k => k.id === id), c = Math.cos(rot), s = Math.sin(rot);
    let low = Infinity, high = -Infinity, clear = true;
    // 軒先まで道と切岸から離す。小屋のために平場や兵の配置は変えない。
    for (const dx of [-w / 2 - .8, 0, w / 2 + .8]) for (const dz of [-d / 2 - .8, 0, d / 2 + .8]) {
      const px = x + dx * c + dz * s, pz = z - dx * s + dz * c, y = W.heightAt(px, pz);
      low = Math.min(low, y); high = Math.max(high, y);
      if (seatEdge(k, px, pz) > -2 || roadDistance(px, pz) < 2.8) clear = false;
    }
    if (!clear || high - low > .65) continue;
    // 奥行の浅い物置は一室。表戸を開けて板間に入れ、梁・柱も既存の用屋と共用する。
    // 手本と推定範囲は docs/tottori-interior-reference.md。空腹の城に兵糧は増やさない。
    goten(rt, x, z, { w, d, rot, team: k.team, tile: false, naka: true, noTarget: true,
      kind: 'kura', profile: 'tottori', interiorUse: 'fieldStorage', name: `${k.name}の物置`,
      interiorH: 2.4, entryW: Math.min(1.6, (w - .3) / 2 - .2),
      fieldFort: true, weatheredBoards: true, boardRoof: true,
      boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
      eave: .65, eaveThickness: .08 });
  }
}
// 本の山城の板塀を参考に、上端を薄い笠板で覆う。鳥取の上段だけに適用する。
// 千代川の向こう（北西）に持ち場から見える高い山（浜坂側の付城の山・比高約70m）。川へ向く東の面に段の板塀と
// 二重の櫓、頂に大きな櫓を城の共通の部品で建て、灯りで月夜にも屋根の形を見せる（遠景だけ・当たりなし。配置は推定）。
function farHillCastle(rt, W) {
  const o = { era: 'early' };
  for (const [li, L] of [30, 50].entries()) for (const z of [-194, -206, -218]) {
    let x0 = null;
    for (let x = -88; x > -150; x -= 0.5) if (W.heightAt(x, z) >= L) { x0 = x; break; }
    if (x0 === null) continue;
    castlePart(W, 'hei', { pts: [[x0 + 1, z - 5], [x0 + 1, z + 5]], yAt: () => L + 0.2, h: 2.2, kind: 'ita', sama: 1.6 }, o);
    if ((li + Math.round(z / 12)) % 2 === 0) {
      castlePart(W, 'niju', { x: x0 - 3.5, z, rot: Math.PI / 2, y: L, w: 7, d: 5.5, h1: 3.8, h2: 3 }, o);
    }
    W.addFire(x0 + 2, z + 3, { torch: true, h: L - W.heightAt(x0 + 2, z + 3) + 1.3, size: 0.6, smoke: false, nightOnly: true, lightRadius: 16, lightColor: 0xffa060, lightStrength: 1.6, lightDecay: 0 });
  }
  // 川向こうの低い尾根の板塀と二重櫓は westRidgeCastle（石垣つき・描く遠さの内）に移した。
  const top = TOTTORI_SEATS.find(k => k.id === 'hamasaka');
  castlePart(W, 'niju', { x: top.x + 4, z: top.z + 2, rot: Math.PI / 2, y: top.y, w: 10, d: 7.5, h1: 4.4, h2: 3.4 }, o);
  W.addFire(top.x + 10, top.z + 2, { torch: true, h: top.y - W.heightAt(top.x + 10, top.z + 2) + 1.3, size: 0.7, smoke: false, nightOnly: true, lightRadius: 18, lightColor: 0xffa060, lightStrength: 1.8, lightDecay: 0 });
}
// 川向こうの低い尾根（比高8〜13m・持ち場から北西へ90〜140m）。史実では袋川の対岸に浅野・黒田・蜂須賀の陣（羽柴方）。
// 石垣も白壁も無い陣城：尾根の縁に狭間の板塀、丸太の物見櫓、篝火（docs/battle_refs/tottori.md。当たりなし・配置は推定）。
function westRidgeCastle(rt, W) {
  const o = { era: 'early' };
  for (const z of [-68, -88]) {
    let x0 = null;
    for (let x = -90; x > -140; x -= 0.5) if (W.heightAt(x, z) >= 7) { x0 = x; break; }
    if (x0 === null) continue;
    castlePart(W, 'hei', { pts: [[x0 - 1, z + 7], [x0 - 1, z - 7]], h: 2.1, kind: 'ita', sama: 1.6 }, o);
    rt.scene.add(tottoriLookout(W, x0 - 5, z, 0, true));
    W.addFire(x0 - 0.6, z + 4, { torch: true, h: 1.3, size: 1.5, smoke: false, lightRadius: 18, lightColor: 0xffa060, lightStrength: 1.8, lightDecay: 0 });
  }
}
// 久松山の麓：天正九年の鳥取城は石垣の無い土の城（石垣と麓の水堀は落城の後の宮部・池田の代）。
// 持ち場の右手の切岸の裾に狭間を切った板塀を回し、川岸の寄せ手を横から撃つ。道の交わる所は空ける（当たりなし・配置は推定）。
function hisamatsuFootIshigaki(rt, W) {
  const runs = [];
  let run = null;
  for (let z = -12; z >= -86; z -= 2) {
    let xf = null;
    for (let x = -62; x < -16; x += 0.5) if (W.heightAt(x, z) >= 2.4) { xf = x - 0.6; break; }
    const ok = xf !== null && roadDistance(xf - 2.5, z) > 3.5 && W.heightAt(xf + 4, z) > W.heightAt(xf, z) + 3;
    if (ok) (run || runs[runs.push([]) - 1]).push([xf, z]);
    run = ok ? runs[runs.length - 1] : null;
  }
  const lamps = [];
  for (const pts of runs) {
    if (pts.length < 4) continue;
    castlePart(W, 'hei', { pts, h: 2.1, kind: 'ita', sama: 1.6 }, { era: 'early' });
    for (let i = 2; i < pts.length - 1; i += 9) lamps.push([pts[i][0] - 3, pts[i][1]]);
  }
  if (!lamps.length) return;
  kagaribiShared(rt.scene, W, lamps);
  for (const [x, z] of lamps) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 20, lightColor: 0xffa060, lightStrength: 2.2, lightDecay: 0 });
}
const tottoriBoardFence = (W, seg, o = {}) => castleBoardFence(W, seg, { ...o, boardCap: true });
function tottoriRoofWeights(rt) {
  // 板屋根の押さえ桟は前巡で作成済み。今回は桟の上の平たい重石だけを補う。
  // 小祠と檜皮の主殿には置かない。全棟で形・材質と描く一束を共用する。
  const houses = TOTTORI_HOUSES.filter(b => !b.residence && b.kind !== 'shrine');
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0x777264, roughness: 1 }), houses.length * 4);
  const matrix = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  const scale = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  let i = 0;
  for (const b of houses) {
    const base = interiorBase(rt.world, b.x, b.z, b.w, b.d);
    const rd = b.d + 1.2, lz = rd * .72 / 2;
    // 切妻の棟と平行な桟へ載せる。高さは共通の板屋根と同じ勾配から求める。
    const y = base + 3 + .16 + Math.tan(.36) * (rd / 2 - lz);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const seed = i++;
      q.setFromAxisAngle(axis, seed * 1.73);
      scale.set(.26 + (seed % 3) * .035, .105, .19 + (seed % 2) * .035);
      matrix.compose(p.set(b.x + end * b.w * .3, y + .13, b.z + side * lz), q, scale);
      stones.setMatrixAt(seed, matrix);
    }
  }
  stones.castShadow = true; stones.receiveShadow = true; stones.userData.k1226sbk = 1; rt.scene.add(stones);
}
// 主殿と山上の長屋の縁側に、写真のような柱付きの板葺き下屋を掛ける。
// 二棟ぶんの板・桁・柱を一つの基本形と材質で描く。戸口と既存の床は保つ。
function tottoriLeanTo(rt) {
  // 長屋には kind があるので、未指定だけを選ぶと下屋が抜け落ちる。
  // 高画質では既存の長屋の板縁も覆い、表戸・踏段の中央は空ける。
  const houses = TOTTORI_HOUSES.filter(b => b.seat === 'sanjo'
    && (b.residence || !b.kind || SETTINGS.quality === 'high' && b.kind === 'nagaya'));
  const parts = [], pitch = Math.atan2(.3, 1.65);
  for (const b of houses) {
    const y = interiorBase(rt.world, b.x, b.z, b.w, b.d);
    const n = Math.ceil((b.w + .7) / .38), step = (b.w + .7) / n;
    for (let j = 0; j < n; j++) parts.push({ x: b.x - (b.w + .7) / 2 + (j + .5) * step,
      y: y + 2.87, z: b.z + b.d / 2 + .675, w: step - .009, h: .065,
      d: Math.hypot(1.65, .3), rot: pitch, col: j % 4 ? 0x776651 : 0x8a7963 });
    parts.push({ x: b.x, y: y + 2.65, z: b.z + b.d / 2 + 1.35,
      w: b.w + .8, h: .14, d: .13, col: 0x534633 });
    for (const t of [-.5, -.25, .25, .5]) {
      const x = b.x + b.w * t, z = b.z + b.d / 2 + 1.3;
      parts.push({ x, y: y + 1.53, z, w: .12, h: 2.26, d: .12, col: 0x62543f });
      solidCircle(x, z, .09);
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 1 }), parts.length);
  const pose = new THREE.Object3D(), color = new THREE.Color();
  parts.forEach((b, i) => {
    pose.position.set(b.x, b.y, b.z); pose.rotation.set(b.rot || 0, 0, 0);
    pose.scale.set(b.w, b.h, b.d); pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix); mesh.setColorAt(i, color.setHex(b.col));
  });
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.camBlock = true;
  rt.scene.add(mesh);
}
// 曲輪の外周とは別に主殿の敷地を板塀で囲む。写真の屋敷間の細い通路を残す。
function tottoriResidenceFence(rt, noT, batch) {
  const b = TOTTORI_HOUSES.find(b => b.residence), w = b.w / 2 + 2.8;
  const back = b.z - b.d / 2 - 3.3, front = b.z + b.d / 2 + 2.5;
  // 12/26 JPjoy：西の辺と奥の辺の角（x≒3.5、z≒-181.6）は足元が急で、入ると出られない。西の辺だけ 1.2m 外へ寄せる。?suberi3=0 で前
  const west = b.x - w - (typeof location === 'undefined' || !/[?&]suberi3=0(&|$)/.test(location.search) ? 1.2 : 0);
  const corners = [[west, front], [west, back], [b.x + w, back],
    [b.x + w, front], [west, front]];
  for (let j = 1; j < corners.length; j++) {
    const [ax, az] = corners[j - 1], [bx, bz] = corners[j];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5);
    for (let i = 0; i < n; i++) {
      const a = i / n, c = (i + 1) / n;
      // 既存の屋敷道・城道の口は塀にも当たりにも使わない。
      if (roadDistance(ax + (bx - ax) * (a + c) / 2, az + (bz - az) * (a + c) / 2) < 2.8) continue;
      noT(wallLine(rt, [[ax + (bx - ax) * a, az + (bz - az) * a],
        [ax + (bx - ax) * c, az + (bz - az) * c]],
      { team: SH.mori, hp: 1e9, name: '主殿の板塀', mesh: tottoriBoardFence, h: 2.1,
        // 屋敷の間仕切りは狭間のない板塀。内側の二段の桟で板を留める。
        meshOpt: { batch, h: 2.1, plainBoards: true, boardRailsSide: 1 } }));
    }
  }
}
const APPROACHES = SEATS.filter(k => !['sanjo', 'obi', 'kido', 'east'].includes(k.id)).map(k =>
  [[k.x, k.z + k.d + 20], [k.x, k.z + k.d], [k.x, k.z]]);
const HOUSE_PATHS = TOTTORI_HOUSES.map(b => {
  const k = SEATS.find(k => k.id === b.seat) || TAIKO;
  const frontZ = b.seat === 'east' ? -94 : k.z + 5;
  return [[k.x, frontZ], [b.x, frontZ], [b.x, b.z + b.d / 2 + 1.8]];
});
const RIDGE_PATHS = [[[10, -142], [10, -164]], [[10, -128], [26, -128], [26, -94], [34, -94]],
  switchback([28, -198], [30, -180], 3, 12), switchback([-28, -186], [-28, -198], 3, 10)];
const LOOKOUT_PATHS = SEATS.map(k => [[k.x, k.z + 5], [k.x + k.w - 4, k.z + 5], [k.x + k.w - 4, k.z + k.d - 2.1]]);
const LINK_PATHS = [TAIKO_LINK,
  switchback([-36, -110], [-36, -151], 5, 18), [[-28, -186], [-36, -171]],
  [[-14, 18], [-14, 8]], [[-132, -150], [-132, -180]], [[-132, -150], [-105, -150]]];
// 輪の位置と仕寄りの断面は、長い包囲を局地へ縮めた復元。既存の城道・川岸の任務を空ける。
const SIEGE_RING = [[-46, 18], [82, 22], [108, -80], [210, -190], [88, -222], [-112, -222], [-126, -116]].map(ttp);
const SIEGE_FORTS = [SIEGE_RING[1], SIEGE_RING[3], SIEGE_RING[4], SIEGE_RING[5], SIEGE_RING[6]];
const SHIYORI = [[54, 2], [64, -14], [50, -28], [64, -44], [52, -60]];
const SHIYORI_CUT = horiboriHeight(SHIYORI, { depth: .65, width: 4 });
const FORT_PATHS = SIEGE_FORTS.map(([x, z]) => [[x, z + 16], [x, z + 5], [x - 4, z + 5], [x - 4, z]]);
// 多くの民が城に籠もったことは県史による。外の少人数と在所・堂・道は推定復元。
// https://www.pref.tottori.lg.jp/item/847182.htm
// 近世の大きな城下町は置かず、既存の南の家々を疎らな在所として使う。
// 西の村は千代川・水路の西側、麓の町と小堂は東側を保って南へ退く。
const PEOPLE_TEMPLE = { x: ttx(95), z: 138 };
const PEOPLE_PATHS = [
  [[-145, 120], [-163, 130], [-170, 182], [-180, 238]],
  [[50, 85], [48, 116], [48, 165], [48, 238]],
  [[82, 138], [86, 170], [95, 238]].map(ttp),
  [[-156, 175], [-170, 190], [-180, 238]],
];
const peopleRoute = pts => pts.slice(1).map(([x, z]) => ({ x, z }));
const PEOPLE_BANDS = [
  { x: -145, z: 120, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'], route: peopleRoute(PEOPLE_PATHS[0]) },
  { x: 50, z: 85, kinds: ['townsman', 'merchant', 'woman', 'child'], route: peopleRoute(PEOPLE_PATHS[1]) },
  { x: 48, z: 116, kinds: ['townsman', 'farmer', 'woman', 'child'], route: peopleRoute(PEOPLE_PATHS[1].slice(1)) },
  { x: ttx(82), z: 138, kinds: ['monk', 'monk', 'woman', 'elder'], route: peopleRoute(PEOPLE_PATHS[2]) },
  // 城から脱出できた者は囲みの外の村へ。兵の組としては作らない。
  { x: -156, z: 175, kinds: ['farmer', 'woman', 'child', 'elder', 'farmer'], route: peopleRoute(PEOPLE_PATHS[3]) },
];
const siegeClear = (x, z) => SIEGE_FORTS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 16) || roadDistance(x, z, [SHIYORI]) < 5;
const LOCAL_PATHS = [...CASTLE_ROADS, RETURN_ROAD, ...APPROACHES, ...RIDGE_PATHS, ...HOUSE_PATHS, ...LOOKOUT_PATHS, ...LINK_PATHS, ...TAIKO_PATHS.map(p => p.pts), ...TAIKO_RAMPS.map(r => r.pts), SHIYORI, ...FORT_PATHS, ...PEOPLE_PATHS];
const DITCH_HEIGHTS = TOTTORI_DITCHES.map(h => horiboriHeight(h.pts, { width: h.w, depth: h.deep }));
// 道との交点は土橋にする。計算の途中で点や配列を作らない。
// 11/21 K564：地形の高さ（heightRaw・height）が一点ごとに全部の道の区間を回し、支度の組み立てで一番重い自前の処理だった。
//   道の区間を 16m の升目に分けて、近くの升の区間だけを見る（区間ごとの距離の式は同じなので、答えは前と同じ）
const ROAD_CELL = 16, ROAD_GRID = new Map();
let roadGridReady = false;
function roadGridBuild() {
  roadGridReady = true;
  for (const pts of LOCAL_PATHS) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const cx0 = Math.floor(Math.min(a[0], b[0]) / ROAD_CELL), cx1 = Math.floor(Math.max(a[0], b[0]) / ROAD_CELL);
    const cz0 = Math.floor(Math.min(a[1], b[1]) / ROAD_CELL), cz1 = Math.floor(Math.max(a[1], b[1]) / ROAD_CELL);
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const k = cx * 4096 + cz; let l = ROAD_GRID.get(k); if (!l) ROAD_GRID.set(k, l = []); l.push(a, b);
    }
  }
}
function roadDistance(x, z, paths = LOCAL_PATHS, cap = 6) {
  if (paths === LOCAL_PATHS) {
    if (!roadGridReady) roadGridBuild();
    let best = cap;
    const cx0 = Math.floor((x - cap) / ROAD_CELL), cx1 = Math.floor((x + cap) / ROAD_CELL), cz0 = Math.floor((z - cap) / ROAD_CELL), cz1 = Math.floor((z + cap) / ROAD_CELL);
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const l = ROAD_GRID.get(cx * 4096 + cz); if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {
        const a = l[i], b = l[i + 1];
        if (x < Math.min(a[0], b[0]) - best || x > Math.max(a[0], b[0]) + best || z < Math.min(a[1], b[1]) - best || z > Math.max(a[1], b[1]) + best) continue;
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
      }
    }
    return best;
  }
  let best = cap;
  for (const pts of paths) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (x < Math.min(a[0], b[0]) - best || x > Math.max(a[0], b[0]) + best || z < Math.min(a[1], b[1]) - best || z > Math.max(a[1], b[1]) + best) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
  }
  return best;
}
function heightRaw(x, z) {
  let h = 0.4 * Math.sin(x * 0.03 + 0.2) * Math.cos(z * 0.028) + 0.3 * Math.sin(z * 0.07 + x * 0.02);
  h += 40 * gauss(x, z, CASTLE.x + 10, CASTLE.z - 50, 5000);           // 久松山
  h += 125 * gauss(x, z, TAIKO.x, TAIKO.z, 10000);                       // 太閤ヶ平
  // 国土地理院の標高：戦場の外の遠い山肌にだけ、実際の起伏を足す（1 が実の約 2m）
  if (ttDem) h += demRelief(ttDem, x, z, { xy: 2, cx: 0, cz: 0, inner: 170, fade: 40, scale: 0.12 });
  // 久松山と太閤ヶ平の山肌に、実測の尾根と沢の凹凸を足す（国土地理院。手書きの山の形はそのまま）。
  // 山肌（高さ12m 超）だけに効かせ、岸・道・曲輪・付城の平場は後のならしで平らなまま。
  if (ttDem) {
    const slope = Math.max(0, Math.min(1, (h - 10) / 20));
    if (slope > 0) h += slope * demDetail(ttDem, x, z, { xy: 2, win: 40, scale: 0.22 });
  }
  h += yamaLift(x, z, LIFT);
  // 山肌だけに振幅0.4m、周期6〜9mの小起伏。道・曲輪のならしより先に足す。
  const rough = Math.max(0, Math.min(1, (h - 12) / 24));
  h += rough * (0.24 * Math.sin(x * (Math.PI * 2 / 8.2) + Math.sin(z * 0.12))
    + 0.16 * Math.sin(z * (Math.PI * 2 / 6.7) + Math.sin(x * 0.15)));
  // 平らな内陣の外に土塁と空堀。南大手・東搦手だけ土橋を残す。
  const lx = x - TAIKO.x, lz = z - TAIKO.z, dx = Math.abs(lx), dz = Math.abs(lz);
  const mainEdge = Math.max(dx - TX, dz - TZ);
  const hollowEdge = Math.max(Math.abs(lx - (TX - 8)) - 8, Math.abs(lz - (TZ + 15.5)) - 15.5);
  const edge = Math.min(mainEdge, hollowEdge);
  if (edge < TAIKO.bankW + 31) {
    const south = lz > TZ - 2 && dx < 12 ? trap(dx, TAIKO.gateW / 2 + 1, 1) : 0;
    const east = lx > TX - 2 ? trap(dz, TAIKO.eastGateW / 2 + 1, 1) : 0;
    const mouth = 1 - Math.max(south, east);
    const innerH = lx > TX - 2 && dz < 10 ? 1.8 : TAIKO.bankInnerH;
    const bank = edge >= 0 && edge <= TAIKO.bankW
      ? innerH * trap(Math.abs(edge - TB), TB, (TAIKO.bankW - TAIKO.bankTopW) / 2) * mouth : 0;
    // 下幅8m・上幅4m。堀底と内陣の基準面を分け、高さを取り違えない。
    const outside = edge > TB ? (TAIKO.bankInnerH - TAIKO.bankH + TAIKO.moatD) * (1 - trap(edge, TAIKO.bankW, TB)) : 0;
    let moat = 0;
    for (const cut of TAIKO_HORI) moat += cut(x, z);
    const bridge = Math.max(lz > TZ && dx < 12 ? trap(dx, TAIKO.southBridgeW / 2, .5) : 0,
      lx > TX ? trap(dz, TAIKO.eastBridgeW / 2, .5) : 0);
    const flat = trap(edge, TAIKO.bankW + 31, 20);
    h += (125 + outside + bank + moat * (1 - bridge) - h) * flat;
    // 南東の内法16×31mを三段の窪地にする。段差の高さは推定、斜面でつなぐ。
    if (hollowEdge < 0 && lz > TZ) {
      let drop = 0;
      for (let i = 0; i < TAIKO_HOLLOW.steps; i++) drop += TAIKO_HOLLOW.stepH * (1 - trap(lz - TZ, i * 31 / 3 + 2, 2));
      h -= drop * trap(hollowEdge, 0, 2);
    }
    // 南虎口の両脇の土塁を前へ出し、平入りの口へ横矢を掛ける。
    for (const side of TAIKO_SIDES) {
      const flank = trap(Math.max(Math.abs(lx - side * 9) - 2, Math.abs(lz - (TZ + TB + 2)) - 2), 2, 2);
      h += (127 - h) * flank;
    }
    let best = 2.4, rampH = h;
    for (const r of TAIKO_RAMPS) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], vx = b[0] - a[0], vz = b[1] - a[1], length = Math.hypot(vx, vz);
      const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (length * length)));
      const distance = Math.hypot(x - a[0] - t * vx, z - a[1] - t * vz);
      if (distance < best) {
        best = distance;
        rampH = 125 + r.innerH * Math.min(1, ((i === 1 ? 0 : r.first) + t * length) / r.total);
      }
    }
    h += (rampH - h) * trap(best, 2.4, 1);
    for (const k of TAIKO_LOOKOUTS) {
      const pad = trap(Math.max(Math.abs(x - k.x) - k.w / 2, Math.abs(z - k.z) - k.d / 2), 3, 3);
      h += (125 + k.innerH - h) * pad;
    }
  }
  const roadGap = 1 - trap(roadDistance(x, z), 5, 2);
  for (const cut of DITCH_HEIGHTS) h += cut(x, z) * roadGap;
  // 千代川と東岸は山の裾から切り離す。舟が山腹を上る川にしない。
  const rx = z < 0 ? -66 + z * 8 / 90 : -66 - z * 6 / 80;
  // 川床の二十歩は平らなまま、山裾との間を広い斜面でつなぐ。
  const valley = trap(Math.abs(x - rx), 64, 44);
  h += (0.5 + z * 0.001 - h) * valley;
  if (z > -78 && z < 38 && x > -72 && x < -12) {
    // 番兵の川下の道まで平地をつなぐ。外周は十八歩で山へ戻し、六歩幅の壁を作らない。
    const edge = Math.min(x + 72, -12 - x, z + 78, 38 - z);
    const k = Math.max(0, Math.min(1, edge / 18));
    h += (0.6 + z * 0.001 - h) * k * k * (3 - 2 * k);
  }
  for (const seat of SEATS) {
    // 曲輪の外は土の斜面へゆっくり戻す。高い平場を三歩で落とす板状の崖にしない。
    const edge = seatEdge(seat, x, z);
    const k = trap(edge, 32, 32);
    h += (seat.y - h) * k;
    // 土塁も歩く地形に入れる。柵はこの稜線に建てる。
    h += 1.1 * trap(Math.abs(edge), 1.4, 1.4) * roadGap;
    // 切岸の裾の横堀。既存の登城路と戸口の道は土橋として残す。
    h -= 1.2 * trap(Math.abs(edge - 7), 3, 2) * roadGap;
  }
  // 尾根沿いの二本の土塁と、その外の浅い堀。城道を横切る所は空ける。
  for (const off of [-10, 10]) {
    const ax = TAIKO.x - TX - TAIKO.bankW - 12, az = TAIKO.z + off, bx = 70, bz = CASTLE.z + off;
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const distance = ((x - ax - t * dx) * -dz + (z - az - t * dz) * dx) / Math.hypot(dx, dz);
    if (t > 0 && t < 1) {
      h += 0.7 * trap(Math.abs(distance), 1.3, 1.3);
      h -= 0.6 * trap(Math.abs(distance - Math.sign(off) * 3), 1.2, 1.2);
    }
  }
  for (const [fx, fz] of SIEGE_FORTS) {
    const r = Math.hypot(x - fx, z - fz);
    if (!(z > fz && Math.abs(x - fx) < 5)) h -= 1.2 * trap(Math.abs(r - 13), 2, 2);
  }
  h += 2.4 * gauss(x, z, 63, -65, 36);
  return h;
}
let BOAT_MODEL = null;
function boatMesh() {
  if (BOAT_MODEL) return BOAT_MODEL.clone();
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a7151, map: woodTex(), roughness: 0.95 });
  const outline = new THREE.Shape();
  outline.moveTo(0, -4.8); outline.lineTo(1.2, -3.4); outline.lineTo(1.2, 3.4);
  outline.lineTo(0, 4.8); outline.lineTo(-1.2, 3.4); outline.lineTo(-1.2, -3.4); outline.closePath();
  // 船底を絞り、舳先と艫を反らせる。薄い板の縁だけが水面に残る形にしない。
  const rim = [[0, -4.8], [1.2, -3.4], [1.2, 3.4], [0, 4.8], [-1.2, 3.4], [-1.2, -3.4]];
  const hull = new THREE.BufferGeometry(), hullVertices = [], hullUvs = [], hullIndices = [];
  for (const [x, z] of rim) {
    hullVertices.push(x, x === 0 ? 0.55 : 0.3, z, x * 0.55, -0.65, z * 0.85);
    hullUvs.push(z / 2, 1, z / 2, 0);
  }
  for (let i = 0; i < rim.length; i++) {
    const a = i * 2, b = ((i + 1) % rim.length) * 2;
    hullIndices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  hull.setAttribute('position', new THREE.Float32BufferAttribute(hullVertices, 3));
  hull.setAttribute('uv', new THREE.Float32BufferAttribute(hullUvs, 2));
  hull.setIndex(hullIndices); hull.computeVertexNormals();
  // 12/12 クラウド 鳥取の持ち主（全アカウント最優先の重さ）：一艘十四の描きを三つへ（木の部品・俵・苫をそれぞれ一つの形に束ねる。形・材質・位置は同じ）
  const woodParts = [hull.toNonIndexed()];
  const put = (geo, x, y, z, rx, ry, rz) => {
    const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.updateMatrix();
    const q = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrix);
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k);
    q.clearGroups(); return q;
  };
  woodParts.push(put(new THREE.ExtrudeGeometry(outline, { depth: 0.12, bevelEnabled: false }), 0, 0, 0, -Math.PI / 2, 0, 0));
  const rail = new THREE.BoxGeometry(0.16, 0.55, 6.8), tip = new THREE.BoxGeometry(0.16, 0.6, Math.hypot(1.2, 1.4));
  for (const side of [-1, 1]) {
    woodParts.push(put(rail, side * 1.2, 0.4, 0, 0, 0, 0));
    for (const end of [-1, 1]) woodParts.push(put(tip, side * 0.6, 0.43, end * 4.1, 0, Math.atan2(-side * 1.2, end * 1.4), 0));
  }
  // 荷の火災と見分けられるよう、艫の小さな灯りに木の支えを付ける。
  woodParts.push(put(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5), 0, 0.75, 3, 0, 0, 0));
  g.add(new THREE.Mesh(mergeGeometries(woodParts), wood));
  const straw = new THREE.MeshStandardMaterial({ color: 0xc1ae87, map: thatchTex(), roughness: 1 });
  const bale = new THREE.CylinderGeometry(0.35, 0.35, 0.9, 8), bales = [];
  for (let i = 0; i < 4; i++) bales.push(put(bale, 0, 0.45, -2.6 + i * 1.7, 0, 0, Math.PI / 2));
  g.add(new THREE.Mesh(mergeGeometries(bales), straw));
  // 苫は板屋根にせず、俵を覆う低い丸みを付ける。二艘で同じ形と材質を使う。
  const cover = new THREE.BufferGeometry(), vertices = [], uvs = [], indices = [];
  for (let i = 0; i <= 8; i++) {
    const x = (i / 8 - 0.5) * 2.1, y = 0.8 + 0.45 * Math.sin(i / 8 * Math.PI);
    vertices.push(x, y, -1.9, x, y, 1.9);
    uvs.push(i / 8, 0, i / 8, 2);
    if (i < 8) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  }
  cover.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  cover.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cover.setIndex(indices); cover.computeVertexNormals();
  const matCover = straw.clone(); matCover.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(cover, matCover));
  for (const m of g.children) m.castShadow = true;
  BOAT_MODEL = g;
  return g.clone();
}


// 共通の割れ・苔・滑らかな法線を使い、伸縮と向きで形を変える。
function roundedStone() {
  return rockShape(1, true);
}

function dressTottoriNature(rt) {
  const W = rt.world, bark = barkTex('pine');
  for (const m of W.treeMeshes) {
    // 幹と枝だけを樹皮の茶にそろえる。葉の色・揺れ・木の当たりは保つ。
    if (!m.material.customProgramCacheKey().startsWith('barkNear')) continue;
    m.material.map = bark; m.material.bumpMap = bark;
    m.material.color.setHex(0x8a6a4b); m.material.needsUpdate = true;
  }
  const stone = roundedStone(), matrix = new THREE.Matrix4();
  for (const m of rt.scene.children) {
    // 設営前の地面の岩だけ。木・小道具・兵の形には触れない。
    if (!m.isInstancedMesh || m.geometry.type !== 'IcosahedronGeometry') continue;
    const old = m.geometry; m.geometry = stone; old.dispose();
    m.material.color.setHex(0xd5c9b5);
    m.material.vertexColors = true; m.material.needsUpdate = true;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix);
      matrix.elements[13] -= Math.abs(matrix.elements[5]) * 0.12;
      m.setMatrixAt(i, matrix);
    }
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  }
  return stone;
}

// 鳥取の近い山肌だけを細かく分ける。描く地面の材質・水・草の割合は使い回す。
// 一枚の三角面を中心で三つに割るので、隣の区画との境に隙間を作らない。
function dressSlopes(rt, stoneGeo) {
  const W = rt.world;
  if (!W.terrain?.geometry?.index) return;
  const old = W.terrain.geometry, attrs = old.attributes;
  const names = Object.keys(attrs).filter((name) => name !== 'normal');
  const arrays = names.map((name) => Array.from(attrs[name].array));
  const pi = names.indexOf('position'), vertices = arrays[pi], indices = [];
  const index = old.userData.terrainViewIndex || old.index.array, p = attrs.position;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
    const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
    if (x < -62 || x > 78 || z < -110 || z > 8) { indices.push(a, b, c); continue; }
    const center = vertices.length / 3;
    for (let k = 0; k < names.length; k++) {
      const attr = attrs[names[k]], out = arrays[k];
      for (let j = 0; j < attr.itemSize; j++) out.push((attr.array[a * attr.itemSize + j] + attr.array[b * attr.itemSize + j] + attr.array[c * attr.itemSize + j]) / 3);
    }
    // 共通の当たりが使う補間高さに合わせる。独立した岩の板を地面に重ねない。
    vertices[center * 3 + 1] = W.heightAt(x, z);
    indices.push(a, b, center, b, c, center, c, a, center);
  }
  const geo = new THREE.BufferGeometry();
  for (let k = 0; k < names.length; k++) geo.setAttribute(names[k], new THREE.Float32BufferAttribute(arrays[k], attrs[names[k]].itemSize));
  geo.setIndex(indices); geo.computeVertexNormals();
  // 細分後は全域の索引を固定する。遠景だけ別の索引へ詰め替えると、
  // 同じ地面でも描画ごとの視点で面が欠ける余地が残る。
  // 元の格子と細分した面を一枚で描き、追加の頂点・材質・毎コマの詰め替えを作らない。
  geo.userData.terrainViewIndex = geo.index.array;
  // 共通の空処理へ戻すと、場面側の地形選別が再び有効になる。
  // 鳥取専用の空処理に替え、細分後の全索引を描画のたびに詰め直させない。
  W.terrain.onBeforeRender = function () {};
  W.terrain.geometry = geo; old.dispose();
  groundCells(W.terrain);   // K1370：画面の外の升だけ描かない（?try=1・?k1370g=0 で前）

  // 小石と草は一つずつの束。城道・曲輪・柵の口には置かない。
  // 12/26 クラウド鳥取の持ち主（K564 帳の上限 120）：下の切岸の岩（crag）は同じ形・同じ材質なのに別の束で、描く命令が一回多かった。
  //   小石の束の後ろの席（72 から先）へ切岸の岩を入れて一つで描く（置き場・形・色は同じ。地に据える groundRocks は小石の分だけ）。?k1226crg=0 で前
  const crgOne = !/[?&]k1226crg=0/.test(globalThis.location?.search || '');
  const stone = new THREE.InstancedMesh(stoneGeo, new THREE.MeshLambertMaterial({ color: 0xd5c9b5, vertexColors: true }), crgOne ? 72 + 90 : 72);
  const blades = new THREE.BufferGeometry();
  const stems = [];
  // 幅の狭い、曲がった草の葉。大きな一枚の三角板を地面へ刺さない。
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12;
    const dx = Math.cos(a) * 0.14, dz = Math.sin(a) * 0.14, h = 0.38 + k % 3 * 0.1;
    const wx = Math.cos(a + Math.PI / 2) * 0.025, wz = Math.sin(a + Math.PI / 2) * 0.025;
    const left = [x - wx, 0, z - wz], right = [x + wx, 0, z + wz];
    const bendL = [x + dx * 0.4 - wx * 0.6, h * 0.65, z + dz * 0.4 - wz * 0.6];
    const bendR = [x + dx * 0.4 + wx * 0.6, h * 0.65, z + dz * 0.4 + wz * 0.6];
    stems.push(...left, ...right, ...bendL, ...right, ...bendR, ...bendL,
      ...bendL, ...bendR, x + dx, h, z + dz);
  }
  blades.setAttribute('position', new THREE.Float32BufferAttribute(stems, 3));
  blades.computeVertexNormals();
  const grass = new THREE.InstancedMesh(blades, new THREE.MeshLambertMaterial({ color: 0x515c36, side: THREE.DoubleSide }), 108);
  const dummy = new THREE.Object3D();
  let ns = 0, ng = 0;
  for (let i = 0; i < 360 && (ns < 72 || ng < 108); i++) {
    // 三株ずつを同じ根際へ寄せ、岸の枯草と裸の通り道を分ける。総数は増やさない。
    const bank = i < 216, clump = Math.floor(i / 3), leaf = i % 3;
    const z = bank ? -92 + (clump * 19.7 % 112) + leaf * 0.28 : -108 + (i * 17.3 % 110);
    const rx = z < 0 ? -66 + z * 8 / 90 : -66 - z * 6 / 80;
    const x = bank ? rx + 19 + (clump % 5) * 1.35 + Math.sin(leaf * 2.4) * 0.35 : -55 + (i * 29.7 % 125);
    if (castleClear(x, z) || (!bank && (z > FENCE_Z - 12 || W.slopeTan(x, z) < 0.45)) || W.waterDepthAt(x, z) > 0.05) continue;
    const y = W.heightAt(x, z);
    dummy.position.set(x, y - 0.04, z); dummy.rotation.set(0.1, i * 1.7, 0.2);
    if (ns < 72) {
      dummy.scale.set(0.33 + (i % 4) * 0.13, 0.27, 0.42 + (i % 3) * 0.15);
      dummy.updateMatrix(); stone.setMatrixAt(ns++, dummy.matrix);
    }
    if (ng < 108) {
      dummy.position.set(x + 0.8, W.heightAt(x + 0.8, z) + 0.03, z);
      dummy.rotation.set(0, i * 2.3, 0); dummy.scale.setScalar(0.8 + (i % 3) * 0.18);
      dummy.updateMatrix(); grass.setMatrixAt(ng++, dummy.matrix);
    }
  }
  stone.count = ns; grass.count = ng; stone.receiveShadow = grass.receiveShadow = true;
  if (W.deferredGroundRocks) {
    groundRocks(W, W.deferredGroundRocks);
    W.deferredGroundRocks = null;
  }
  groundRocks(W, stone);
  rt.scene.add(stone);   // 10/24：草は作らない
  // 11/18 クラウド持ち主 23:00（写真⑥：舟の段120秒、本人の右に川岸の切岸（x−35→−25 で高さ1→44m）が木も岩も無い灰色の一枚の壁に見えた）：
  //   壁には木が立たないので、同じ岩の形と材質で、面に半ば埋まった岩の出っ張りを三段（高さ八・十八・三十m あたり）に置く。一つの束で描く。
  const crag = new THREE.InstancedMesh(stoneGeo, stone.material, 90);
  let nc = 0;
  for (let z = -56; z <= -24 && nc < 90; z += 2.3) {
    for (const want of [6, 13, 21, 29, 36]) {
      let fx = null;
      for (let x = -37; x <= -20; x += 0.5) if (W.heightAt(x, z) >= want) { fx = x; break; }
      if (fx == null || W.slopeTan(fx, z) < 0.9 || nc >= 90) continue;
      const k = (Math.sin(z * 12.9 + want * 3.1) + 1) / 2, s = 0.8 + k * 1.1;
      // 面の奥へ半分以上埋め、上の縁だけを出す（丸い塊が壁から浮いて見えないように）
      dummy.position.set(fx + 0.35 * s, want - 0.2 * s + Math.sin(z * 3.7 + want) * 1.2, z + (k - 0.5) * 1.2);
      dummy.rotation.set(0, z * 1.3 + want, 0);
      dummy.scale.set(s * 0.8, s * (0.45 + k * 0.3), s * (1.3 + (1 - k) * 0.7));
      dummy.updateMatrix(); crag.setMatrixAt(nc++, dummy.matrix);
    }
  }
  if (crgOne) {
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < nc; i++) { crag.getMatrixAt(i, m4); stone.setMatrixAt(ns + i, m4); }
    stone.count = ns + nc; stone.instanceMatrix.needsUpdate = true; stone.computeBoundingSphere();
    crag.dispose();
  } else {
    crag.count = nc; crag.receiveShadow = true; crag.computeBoundingSphere();
    if (nc) rt.scene.add(crag);
  }

  // 切岸の凹凸は地面の材質で表す。端点だけを接地した長い板は、
  // 途中の斜面から浮いて黒い縦筋になるため重ねない。
}

// この戦の敵の鉄砲二人だけを調べる。構えた一発につき一度、発射前に口薬の煙と音。
function warnGuns(rt) {
  const F = rt.flags, player = rt.player, p = player.u.pos;
  if (F.step !== 1 || !F.guard) return;
  for (const u of F.guard.units) {
    const a = u.atk;
    if (!u.alive || u.fleeing || u.woundOut || u.stagger > 0 || !a?.ranged || a.ttWarn || a.t > 0.65 || a.t <= 0.1 || !a.target?.alive) continue;
    if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 45 || rt.army.shotBlocked(u, a.target.pos)) continue;
    a.ttWarn = true;
    rt.army.smoke(u.pos.x, u.pos.y + 1.5, u.pos.z, 0, 0, 0.35);
    rt.army.play('hizara', u.pos, 1);
    if (a.target !== player.u || (F.gunWarnAt ?? -99) + 8 > rt.t) continue;
    F.gunWarnAt = rt.t;
    const dx = u.pos.x - p.x, dz = u.pos.z - p.z;
    const yaw = player.yaw + (player.camYawOff || 0);
    const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const direction = Math.abs(forward) >= Math.abs(right) ? forward > 0 ? '前' : '後ろ' : right > 0 ? '右' : '左';
    rt.bark(`${direction}の舟の番が鉄砲を構えた。柵の陰へ！`);
  }
}

// 足元の土と接地影は地面をなぞる一束。影の描画を切る携帯の画質でも残す。
function groundTottoriPosts(rt) {
  const W = rt.world, positions = [], colors = [];
  const vertex = (x, z, center) => {
    positions.push(x, W.heightAt(x, z) + 0.035, z);
    colors.push(center ? 0.12 : 0.3, center ? 0.09 : 0.22, center ? 0.06 : 0.13, center ? 0.72 : 0);
  };
  const patch = (x, z, rx, rz, rot = 0) => {
    if (W.inWaterAt(x, z)) return;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      vertex(x, z, true);
      const c = Math.cos(rot), s = Math.sin(rot);
      for (const angle of [a, b]) {
        const dx = Math.cos(angle) * rx, dz = Math.sin(angle) * rz;
        vertex(x + dx * c + dz * s, z - dx * s + dz * c, false);
      }
    }
  };
  for (const st of rt.army.structs) {
    if (!st.seg || !/柵|竪土塁/.test(st.name || '')) continue;
    const [ax, az, bx, bz] = st.seg, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
    for (let i = 0; i <= n; i++) patch(ax + (bx - ax) * i / n, az + (bz - az) * i / n, 1.3, 1.3);
  }
  const towers = [[-30, FENCE_Z + 8], [40, FENCE_Z + 8], [-58, -188],
    ...SIEGE_FORTS.map(([x, z]) => [x + 5, z - 5]),
    ...TAIKO_LOOKOUTS.map(k => [k.x, k.z]),
    ...SEATS.map(k => [k.x + k.w - 4, k.id === 'east' ? k.z - k.d + 3 : k.z + k.d - 5])];
  for (const [x, z] of towers) {
    patch(x, z, 2.1, 2.1);
    for (const dx of [-1.3, 1.3]) for (const dz of [-1.3, 1.3]) patch(x + dx, z + dz, 0.7, 0.7);
  }
  // 持ち場の足元から荷揚げ場まで、歩き続けた岸道の泥と左右交互の足形。
  // 柵の接地影と同じ一束へ入れ、毎コマの生成や描画の束は増やさない。
  const tracks = [[-30, 10, -42, -8], [-42, -8, -49, -32], [-49, -32, -48, -56]];
  for (const [ax, az, bx, bz] of tracks) {
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    const rot = Math.atan2(dx, dz), rightX = dz / length, rightZ = -dx / length;
    const steps = Math.ceil(length / .85);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = ax + dx * t, z = az + dz * t;
      if (W.inWaterAt(x, z) || W.slopeTan(x, z) > .45 || beyondBankFence(x, z)) continue;
      // 道幅の斑と足形を交互にずらし、均等な黒い丸の列にしない。
      if (i % 3 === 0) patch(x, z, .75 + .12 * Math.sin(i * 2.3), .9, rot);
      const side = i % 2 ? .27 : -.27;
      patch(x + rightX * side, z + rightZ * side, .16, .36, rot + .12 * Math.sin(i));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  rt.scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
    depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
}

function announceTottoriRear(rt, u) {
  if (u.ttRearAt != null) return;
  u.ttRearAt = rt.t; u.ttRearUntil = rt.t + 1.6;
  rt.army.play('step', u.pos, 0.9);
  rt.hud.damageFrom(Math.atan2(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) - rt.player.yaw);
  if (rt.flags.rearNoticeAt == null) {
    rt.flags.rearNoticeAt = rt.t;
    rt.bark('後ろに敵！　振り向いて構えよ', true);
  }
  rt.rearWindupT = rt.t;
}

// 最初の背後の打ち込みだけ、振りかぶってから一・六秒は斬らせない。矢玉と以後の斬り合いは従来どおり。
function installTottoriRearWarning(rt) {
  const player = rt.player, damage = player.takeDamage, windup = rt.army.hooks.onWindup, dispose = rt.dispose;
  const rear = rt.warnRear, W = rt.world, footprint = W.footprint;
  // 跡は四十八枚まで。乱れ幅も含めて一歩あけ、足踏みで重ねない。
  const footprints = new Float32Array(96);
  let footprintCount = 0, footprintIndex = 0;
  W.footprint = function (x, z, hoof, rot) {
    for (let i = 0; i < footprintCount; i++) {
      const dx = x - footprints[i * 2], dz = z - footprints[i * 2 + 1];
      if (dx * dx + dz * dz < 1) return;
    }
    const before = this.feetI || 0;
    footprint.call(this, x, z, hoof, rot);
    if (!this.feet || this.feetI === before) return;
    footprints[footprintIndex * 2] = x; footprints[footprintIndex * 2 + 1] = z;
    footprintIndex = (footprintIndex + 1) % 48;
    footprintCount = Math.min(48, footprintCount + 1);
    this.feetI %= 48; this.feet.count = Math.min(48, this.feet.count);
  };
  // 接近・振りかぶり・被弾の知らせを同じ一度の記録へ集める。
  rt.warnRear = function (u, target) {
    if (target.isPlayer && target.alive && !this.over && u.team !== target.team && this.army.behindOf(target, u))
      announceTottoriRear(this, u);
  };
  // 背後の敵は足音と構える猶予で知らせる。急な坂を一枚の円で
  // またぐ人工の影は、地面から離れた大きな板になるため置かない。
  rt.army.hooks.onWindup = (u, target) => {
    if (target.isPlayer && target.alive && u.team !== target.team && !rt.over && !u.atk?.ranged && rt.army.behindOf(target, u)) {
      announceTottoriRear(rt, u);
      if (!u.ttRearSwingSeen) { u.ttRearSwingSeen = true; u.ttRearUntil = rt.t + 1.6; }
      if (u.atk && !u.atk.ranged && rt.t < u.ttRearUntil) {
        u.atk.t = u.atk.dur = Math.max(u.atk.dur, u.ttRearUntil - rt.t + 0.3);
        u.playerMeleeUntil = rt.army.time + u.atk.dur + 1.4;
      }
    }
    // 初撃の長い猶予を残したまま、共通の毎回の予告・受け流しの猶予も通す。
    if (windup) windup(u, target);
  };
  player.takeDamage = function (amount, src) {
    const u = this.u, melee = u.hitKind !== 'gun' && u.hitKind !== 'arrow';
    if (amount > 0 && melee && src?.alive && !src.isStruct && src.team !== u.team) {
      // 振りかぶった後で背後へ回った相手にも、一度は向き直る余地を残す。
      if (rt.army.behindOf(u, src)) {
        announceTottoriRear(rt, src);
        if (!src.ttRearSwingSeen) { src.ttRearSwingSeen = true; src.ttRearUntil = rt.t + 1.6; }
      }
      if (rt.t < (src.ttRearUntil ?? -1)) { u.hitKind = null; u.hitHorse = false; return 0; }
    }
    return damage.call(this, amount, src);
  };
  rt.dispose = function () {
    rt.warnRear = rear; W.footprint = footprint;
    player.takeDamage = damage; rt.army.hooks.onWindup = windup; this.dispose = dispose;
    return dispose.call(this);
  };
}

function warnTottoriRear(rt) {
  const F = rt.flags;
  if (rt.t < (F.rearScanAt || 0)) return;
  F.rearScanAt = rt.t + 0.15;
  const player = rt.player.u, p = player.pos;
  let nearest = null, distance = 9;
  // 12/01 K738 stall_kick 係 Mac（鳥取 alloc_prof の next ← warnTottoriRear 52KB／30コマ）：番号読みに（同じ順・同じ答え）
  for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui];
    if (!u.alive || u.team === player.team || u.fleeing || u.woundOut || u.noTarget || u.group?.noAI ||
        u.type === 'gun' || u.type === 'bow' || !rt.army.behindOf(player, u) || Math.abs(u.pos.y - p.y) > 2) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < distance && !rt.army.wallBetween(p, -1, u.pos)) { nearest = u; distance = d; }
  }
  if (!nearest) { F.rearDistance = 99; return; }
  // 前より近くなった時の足音は半秒に一度。遠い音より近い音を強くする。
  if (rt.t >= (F.rearStepAt || 0) && distance < (F.rearDistance ?? 99) - 0.08) {
    F.rearStepAt = rt.t + 0.55;
    rt.army.play('step', nearest.pos, 0.35 + (9 - distance) * 0.07);
  }
  F.rearDistance = distance;
  announceTottoriRear(rt, nearest);
}

// 舟の役目では山肌を横歩きして登らない。小さい歩幅だと共通の
// 段差検査だけでは急斜面も通るため、足元の勾配も同じ場所で調べる。
function installTottoriBankFooting(rt) {
  const player = rt.player, W = rt.world, canStep = player.canStep, dispose = rt.dispose;
  player.canStep = function (x0, z0, x, z, y) {
    if (!canStep.call(this, x0, z0, x, z, y)) return false;
    // 柵の守りと木戸への供は元の城道・階段の判定を保つ。
    const h0 = W.heightAt(x0, z0);
    if (rt.flags.step > 1 || this.u.naka || this.u.climb || Math.abs(y - h0) > 0.35) return true;
    const limit = W.def.climbTan ?? 0.7;
    const slope = W.slopeTan(x, z), fromSlope = W.slopeTan(x0, z0);
    if (slope <= limit && fromSlope <= limit) return true;
    // 押し出された者は、元の段差検査を通る下り足で岸へ戻れる。
    // 平地から法面へ入る一歩と、法面に居続ける横歩きは通さない。
    return fromSlope > limit && W.heightAt(x, z) < h0 - 0.000001;
  };
  rt.dispose = function () {
    player.canStep = canStep; this.dispose = dispose;
    return dispose.call(this);
  };
}

// 屋外では床下・軒下をカメラの置き場にしない。線の当たりだけでは、
// 櫓の脚の間から入った視点が床と筋交いを天井のように映してしまう。
function installTottoriCamera(rt) {
  const player = rt.player, updateCamera = player.updateCamera, dispose = rt.dispose;
  const look = new THREE.Vector3();
  const game = rt.game, drawNow = game?.drawNow;
  const measure = rt.flags.tottoriView = {};
  // 建て終わった時に一度だけ拾う。屋根の張り出しと画面の端の余白を含める。
  const covers = NAKA.list.map(I => {
    const lv = I.levels[0], top = I.levels[I.levels.length - 1];
    return { I, hw: lv.w / 2 + 1.4, hd: lv.d / 2 + 1.4,
      bottom: rt.world.heightAt(I.x, I.z) - 1, top: top.y + top.h + 3 };
  });
  // 舟の苫と船べりにも視点を入れない。舟は動かないので準備時に一度だけ測る。
  for (const b of rt.flags.boats) {
    const v = b.m.position, a = b.m.rotation.y;
    covers.push({ I: { x: v.x, z: v.z, c: Math.cos(a), s: Math.sin(a) },
      hw: 1.8, hd: 5.4, bottom: v.y - 0.6, top: v.y + 2.2 });
  }
  // 通常の追従と直接描画で同じ遮蔽判定を使う。視点だけが崖の向こうへ回らない。
  const keepSight = (camera) => {
    const p = player.u.pos, v = camera.position;
    look.set(p.x, p.y + 1.4, p.z);
    const dx = v.x - look.x, dy = v.y - look.y, dz = v.z - look.z;
    const length = Math.hypot(dx, dy, dz), steps = Math.min(64, Math.max(1, Math.ceil(length / 0.4)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (look.y + dy * t >= drawGroundAt(rt.world, look.x + dx * t, look.z + dz * t) + 0.45) continue;
      let lo = (i - 1) / steps, hi = t;
      for (let j = 0; j < 6; j++) {
        const mid = (lo + hi) / 2;
        if (look.y + dy * mid >= drawGroundAt(rt.world, look.x + dx * mid, look.z + dz * mid) + 0.45) lo = mid;
        else hi = mid;
      }
      v.set(look.x + dx * lo, look.y + dy * lo, look.z + dz * lo);
      return true;
    }
    return false;
  };
  player.updateCamera = function (dt, camera) {
    updateCamera.call(this, dt, camera);
    // 実際に室内や櫓の床に上がった時は、従来の室内視点を使う。
    if (NAKA.cur || rt.game?.photo) return;
    const v = camera.position, p = this.u.pos;
    let moved = false;
    // 向きは本人の操作に任せ、地面・屋根・兵へのめり込みだけ補正する。
    for (const b of covers) {
      const I = b.I;
      if (I.disabled || v.y < b.bottom || v.y > b.top) continue;
      const dx = v.x - I.x, dz = v.z - I.z;
      let x = dx * I.c - dz * I.s, z = dx * I.s + dz * I.c;
      if (Math.abs(x) >= b.hw || Math.abs(z) >= b.hd) continue;
      // 本人が外にいる側へ出す。本人も床下なら、最寄りの外縁へ出す。
      const px = (p.x - I.x) * I.c - (p.z - I.z) * I.s;
      const pz = (p.x - I.x) * I.s + (p.z - I.z) * I.c;
      if (Math.abs(px) >= b.hw) x = Math.sign(px) * b.hw;
      else if (Math.abs(pz) >= b.hd) z = Math.sign(pz) * b.hd;
      else if (b.hw - Math.abs(x) < b.hd - Math.abs(z)) x = (Math.sign(x) || 1) * b.hw;
      else z = (Math.sign(z) || 1) * b.hd;
      v.x = I.x + x * I.c + z * I.s; v.z = I.z - x * I.s + z * I.c;
      v.y = Math.max(v.y, rt.world.heightAt(v.x, v.z) + 0.8);
      moved = true;
    }
    // 視点だけを切岸の上へ上げると、本人との間に土の壁が残る。
    // 先に交差の手前へ寄せ、その場所の地面から高さを取る。
    if (keepSight(camera)) moved = true;
    const floor = drawGroundAt(rt.world, v.x, v.z) + 0.8;
    if (v.y < floor) { v.y = floor; moved = true; }
    // 屋根・地面の補正で動いた視点も兵の胴へ入れない。接近した相手の笠だけが
    // 大写しになり、自分が白い輪郭だけになるのを防ぐ。既存の入れ物を使う。
    if (this.u.alive && !this.aiming && this.fpK < 0.5) {
      const x = v.x, y = v.y, z = v.z;
      avoidCameraBodies(rt.army.units, this.u, look, v);
      if (v.x !== x || v.y !== y || v.z !== z) moved = true;
    }
    if (moved) {
      // 鳥取の補正で動いた後も、屋根や柵を横切っていないか測り直す。
      const hit = this.camBlockHit(look, v);
      if (hit !== null) v.lerpVectors(look, v, Math.max(0, hit - 0.03));
      this.camPos.copy(v);
      camera.lookAt(look);
    }
    // 柵で寄せた後も、手前の四隅が切岸へ潜らないようにする。
    if (guardDrawCamera(rt.world, camera, measure) > 0) {
      keepSight(camera);
      camera.lookAt(look);
      guardDrawCamera(rt.world, camera, measure);
      camera.lookAt(look);
    }
    this.camPos.copy(v);
  };
  // 近寄って見る時や速回し後の直接描画も、実際の三角面を測る。
  const guardedDraw = function (fresh, scene) {
    if (this.battle === rt && (!scene || scene === rt.scene) && !NAKA.cur && !this.photo) {
      // 直接描画でも高さを動かした分だけ本人へ向き直す。坂の土だけを映さない。
      let moved = keepSight(this.camera);
      if (moved) this.camera.lookAt(look);
      if (guardDrawCamera(rt.world, this.camera, measure) > 0) moved = true;
      if (keepSight(this.camera)) moved = true;
      // 直接描く時も通常の追従と同じく、近い味方や馬の胴から視点を出す。
      // 速回し後の写真でも手前の笠・肩だけが大写しになるのを防ぐ。
      if (player.u.alive && !player.aiming && player.fpK < 0.5) {
        const v = this.camera.position, x = v.x, y = v.y, z = v.z;
        avoidCameraBodies(rt.army.units, player.u, look, v);
        if (v.x !== x || v.y !== y || v.z !== z) {
          const hit = player.camBlockHit(look, v);
          if (hit !== null) v.lerpVectors(look, v, Math.max(0, hit - 0.03));
          moved = true;
        }
      }
      if (moved) {
        this.camera.lookAt(look);
        guardDrawCamera(rt.world, this.camera, measure);
        this.camera.lookAt(look);
      }
      player.camPos.copy(this.camera.position);
    }
    return drawNow.call(this, fresh, scene);
  };
  if (drawNow) game.drawNow = guardedDraw;
  rt.dispose = function () {
    if (game?.drawNow === guardedDraw) game.drawNow = drawNow;
    player.updateCamera = updateCamera; this.dispose = dispose;
    return dispose.call(this);
  };
}

// 「番を退け」は敵を退ける下知。共通の文言判定を使わず、実際の段の合図だけを札へ添える。
function tottoriSignal(rt, objective, sound, cue, at, vol = 0.8) {
  objective.cue = cue; objective.cueT = rt.t;
  rt.army.play(sound, at, vol);
}

// 今の任務で戦える最寄りの一人。討たれた相手は待たずに選び直す。
const tottoriFighting = (u) => !!u?.alive && u.hp > 0 && !u.gone && !u.dying &&
  !u.downed && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget && !u.invuln;
function tottoriFoeAllowed(rt, u) {
  const F = rt.flags;
  return tottoriFighting(u) && (F.step === 1
    ? (u.group === F.guard || u.group === F.guard2 || K1219NIAGE3 && F.niage?.includes(u.group)) && atBank(u.pos.x, u.pos.z) && bankRouteThreat(rt, u)
    : u.group?.ttOut && !u.group.ttRetreat && u.pos.z >= FENCE_Z && atTottoriPost(u.pos));
}
function tottoriNearestFoe(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  if (F.ending || rt.over || F.step !== 1 && F.step !== 2) return null;
  if (F.step === 1 && (F.burnt >= 2 || bankNeedsReturn(rt))) return null;
  if (F.foeAt > rt.t && F.foeAt <= rt.t + .25 && tottoriFoeAllowed(rt, F.foeNear)) return F.foeNear;
  F.foeAt = rt.t + .25;
  let nearest = null, distance = Infinity;
  const groups = F.step === 1 ? F.bankGroups : F.sallies;
  for (const g of groups) for (const u of g.units) {
    if (!tottoriFoeAllowed(rt, u)) continue;
    const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (d < distance) { distance = d; nearest = u; }
  }
  F.foeNear = nearest;
  return nearest;
}

// 11/6 kaito の目（二1）：岸と柵からは、山上の城も東の太閤ヶ平の本陣も城を囲む付城も一度も見えず、囲まれた城の圧が無かった。
//   夜の囲みは篝火の列で見える。山上の城・木戸・城道、太閤ヶ平、付城、丸山に、霞に消えない小さな火の点を一つの束で置く（光源は増やさない）。
function tottoriFarFires(rt) {
  const W = rt.world, pts = [];
  const ring = (x, z, r, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; pts.push([px, W.heightAt(px, pz) + 1.6, pz]); } };
  ring(CASTLE.x, CASTLE.z, 16, 9);
  ring(CASTLE.x, CASTLE.z, 6, 4);
  ring(GATE.x, GATE.z - 3, 6, 4);
  for (const road of CASTLE_ROADS) for (let i = 1; i < road.length - 1; i++) { const [x, z] = road[i]; pts.push([x, W.heightAt(x, z) + 1.6, z]); }
  ring(TAIKO.x, TAIKO.z, 30, 12);
  ring(TAIKO.x, TAIKO.z, 10, 5);
  for (const k of SEATS) ring(k.x, k.z, Math.max(4, Math.min(k.w, k.d)), 3);
  ring(-56, -226, 8, 4);
  ring(-132, -210, 8, 4);
  // 11/10 布陣図（docs/fujin/tottori.md）：囲みの備ごとに、千人に四つの篝火を布陣図と同じ所へ（秀吉 六千・秀長 四千・円護寺 三千・雁金山 三千の比）。
  //   軽い兵の塊は近づくと消えるので置かない（kaito AV4）。栗谷は本人の持ち場で本物の組が居るので足さない。上の輪で足りている分は引く。
  const P = TOTTORI_ATTACK, sn = Math.sin(P.facing), cs = Math.cos(P.facing), have = { honjin: 17, hidenaga: 7, karigane: 3 };
  for (const s of P.sonae) {
    if (s.id === 'kuridani') continue;
    const x = P.honjin.x + s.at.right * cs + s.at.front * sn, z = P.honjin.z - s.at.right * sn + s.at.front * cs;
    const n = Math.round(s.soldiers / 250) - (have[s.id] || 0);
    if (n > 0) ring(x, z, s.id === 'honjin' ? 22 : 7 + Math.sqrt(s.soldiers) / 12, n);
  }
  // 通し確認には白い多角形の記録がある。ここも本陣の近くへ支えのない発光球を置いていた。
  // 地面に据えた共通の篝籠へ小さな炎を載せる。夜の増感を受けず、遠くでも橙を保つ。
  // 11/18 クラウド35（K289）：遠くでも見える大きさを保つ共通の火の点（props.js の farFireDots）
  const mesh = farFireDots(pts);
  const group = new THREE.Group();
  // 12/26 クラウド鳥取の持ち主（K564 帳の上限 120）：囲みの篝籠を別の鉄と薪の束（kagaribiBatch）にしていたので、岸・陣小屋・陣城の
  //   灯さない篝火の束（kagaribiShared）と合わせて籠の束が二組描かれていた（描く一覧「Mesh<篝火の並び<Group」2 回）。同じ場面の共有の束へ足す
  //   （形・材質・置き場は同じ。朝に火の点を隠しても籠は地に残る）。?k1226kgs=0 で前
  if (/[?&]k1226kgs=0/.test(globalThis.location?.search || '')) group.add(kagaribiBatch(W, pts.map(([x, , z]) => [x, z])));
  else kagaribiShared(rt.scene, W, pts.map(([x, , z]) => [x, z]));
  group.add(mesh);
  rt.scene.add(group);
  return group;
}

// 11/6 kaito の目（一6・十4）：def.flagEra で織田の旗を五三桐にしても、本人の背の旗など前の画面で作られて使い回される材質は木瓜のままだった。
//   この戦の場の中で木瓜の布を使う材質だけ、五三桐の布に替えた写しへ差し替える（共通の材質そのものは書き換えない）。
function tottoriKiriFlags(rt) {
  // 隊旗（battle.js の scanStandards）は家の名（faction 'oda'）から紋を引く。羽柴方の隊は五三桐の紋を持たせる。
  for (const g of rt.army.groups) if (g.team === 0 && !g.mon) g.mon = HF;
  const era = { ...(rt.def.flagEra || {}) };
  setFlagEra({});
  const oda = [flagTexture('oda'), flagTexture('oda', true)];
  setFlagEra(era);
  const kiri = [flagTexture(HF), flagTexture(HF, true)], swapped = new Map();
  rt.scene.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !o.material?.map) return;
    const k = oda.indexOf(o.material.map);
    if (k < 0) return;
    let m = swapped.get(o.material);
    if (!m) {
      m = o.material.clone(); m.map = kiri[k];
      if (m.emissiveMap === oda[k]) m.emissiveMap = kiri[k];
      m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey;
      swapped.set(o.material, m);
    }
    o.material = m;
  });
}

// 11/6 kaito の目（critic60 鳥取）：右上の目標の横に「3:20」「2:39」と減る時計が出て、何の時間か分からず急かされた（五1・五2）。
//   この戦の目標の札だけ時の字を隠す（有岡と同じ作り。共通の札は触らない）。
const TOTTORI_BOARD_CSS = 'html:root body #hud#hud#hud.tottori-goals #h-prog .pg-goals li em.tm { display:none !important; }';
function tottoriBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('tottori-goals');
  const style = document.createElement('style');
  style.textContent = TOTTORI_BOARD_CSS;
  document.head.appendChild(style);
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.root.classList.remove('tottori-goals'); style.remove();
    return dispose.call(this);
  };
}
// 11/6 kaito の目：馬に乗って始まり、岸で揉まれて四十秒過ぎに馬が消えて徒歩になった。舟焼きは夜の忍びの手（徒歩）で、
//   柵の口の守りも城道の供も徒歩。始めから馬を陣に置いて徒で出る（浅野長吉ら名のある将の馬はそのまま）。
function tottoriOnFoot(rt) {
  const p = rt.player;
  if (!p?.mounted) return;
  // 馬を消さず、共通の下馬で陣に待たせる。必要なら再び乗れる。
  p.mountT = 0;
  p.toggleMount(true);
}

import { jikanHold, JIKAN } from './k780_jikan.js';
const K1223JK = !/[?&]k1223jk=0(&|$)/.test(globalThis.location?.search || '');
const K1225RA = !/[?&]k1225ra=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 鳥取の係：開城の段の続き（resumeAt）で置いた使いの列を、続けた直後の三秒だけ守る。離れていれば戻し、坂の道を進む下知に戻す
function k1225RaHold(rt, F) {
  const R = F.k1225Ra, g = F.env;
  if (!g || F.step !== 3 || (rt.t || 0) > R.until) { F.k1225Ra = null; return; }
  for (const [u, x, z] of R.at) if (u.alive && Math.hypot(u.pos.x - x, u.pos.z - z) > 4) { u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; }
  g.anchor.x = R.ax; g.anchor.z = R.az; g.pathIdx = R.k; g.order = 'path'; g.dest = null;
  if (!F.envArrived && typeof g.onArrive !== 'function' && F.envOnArrive) g.onArrive = F.envOnArrive;
}
const TT_CHOME = Object.freeze({ x: TAIKO.x + 16, z: TAIKO.z + 27 });   // 使番の控えの所（毎コマ new しない）
const tottori = {
  // 01/02 鳥取の持ち主（自動の目 25秒「秀吉が床几でなく馬上」）：使番二騎が陣幕の内の秀吉の 4〜6m 脇で控え、座った秀吉が馬上に見えた。
  //   控えの所を陣幕の口の外の東（本人の入る道と馬印持ちを外す）へ。courier.js homeOf・?k0102ch=0 で前
  courierHome: () => TT_CHOME,   // 下知の間の秀吉の床几 (TAIKO+5,+12) から東南へ十五m余り。始めの一コマは大将がまだ anchor に居るので大将の位置は使わない
  // 12/12 クラウド 鳥取の持ち主（重さ・引っかかり）：太閤ヶ平の長屋の列と東の櫓の中を、本人が寄った時（6・29秒ほど）に一棟 130〜150ms で組んで止まっていた
  //   →読み込みの間に組む（naka.js nakaPrepare・本能寺・上田と同じ手・?nonakapre で前）
  nakaPre: [[176, -160], [146, -171]],
  // 12/09 クラウドさ K834：進軍の始まりを前の広さと同じ所（太閤ヶ平の南東の平場・TAIKO から (31.4, 53.2)）に留める。
  //   広げると march_prologue の autoFrom が東の土塁の外 (220,-77) を選び、act bot が本陣の口へ入れず千秒止まった
  // 12/30 K1756-98（文句「本陣は同じ形の板小屋が並ぶ。陣城も馬印も見えない」）：前の道は南東の小屋の裏から斜めに入り、始めの画が屋根と板壁だけだった。
  //   大手口の真南の尾根から北へまっすぐ、陣城の正面の口をくぐって入る（東の外柵の外から始めると、本人が柵に沿って止まる）。?v1tt=0 で前
  shingun: !V1TT ? { from: [TAIKO.x + 31.4, TAIKO.z + 53.2] }
    : { from: [179, -82], via: [[TAIKO.x, -100], [TAIKO.x, -116]] },
  lethal: { max: 4, firstAt: 90, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md。先取りの列 豊臣A 11/9）
  // 11/18 クラウド持ち主 08:50：共通の goal_foe（行き先に敵が来なければ近い備を呼ぶ）が、夜討ちの城兵の onArrive（俵へ寄せる筋書き）を
  //   上書きし、hunger.js が引数なしで呼んで落ちた（act bot 352秒 TypeError）。城兵は筋書き（hunger.js・combat.js）が寄せるので共通の呼びは止める
  noGoalFoe: true,
  // 11/21 クラウド 鳥取の持ち主（K582 act bot --mobile 296秒 env-wait：羽柴の囲み 備 3 の十二人が太閤ヶ平の北の土塁 (145,-116) で一点に重なり止まる★★）：
  //   使いの護衛で本人が城門へ寄ると、囲みの塊から五十 m より前に出たと見て、共通の起こし（fujin_wake.js の ahead）が味方の囲みを起こして城へ寄せていた。
  //   鳥取は渇え殺し（囲んで待つ）なので、味方の表の塊（羽柴の囲み・後備え）は起こさない。
  //   同じ回の次の流し（371秒 env-wait）：城方の表の塊（吉川の城兵 木戸の内）も起こされて木戸から東の野 (69,-101) へ出て五人が重なり止まった。
  //   飢えた城兵の打って出るのは筋書き（hunger.js・combat.js の夜討ち・出撃）だけなので、城方の表の塊も木戸の内で待たせる
  fujinWakeHold: (rt, g) => !!g?._fjR,
  // 11/22 クラウド 鳥取の持ち主（K582 act bot --mobile 286秒 env-wait：羽柴の栗谷の囲み 備 2 一 の七人が (72,21) で号令 move のまま一点に重なり止まる★★。
  //   11/21 の 531秒 栗谷の囲み 備 1 一 も同じ）：起こしは止めたが、武将に付けた塊は武将に付いて行く（fujin_place.js K466）ので、
  //   使いの護衛・川岸の段で動く羽柴の武将に引かれて付城から百 m 出て、行けない所で重なった。囲んで待つ戦なので、信貴山・鴫野と同じく表の塊は持ち場で待つ
  fujinFollowHold: (rt, g) => !!g?._fjR,
  resumeSteps: [[1, 'boats'], [2, 'sortie'], [3, 'envoy']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 12/25 鳥取の係（1.14 実機 iPhone 高：鳥取が 694 秒で落ちた後の続きが、開城の段で本人を約200m離れた (182,-130) に置き、使いが「離れたので待つ」のまま
  //   630 秒歩いて時切れの負けになった。Chrome の描く流しでも同じ所）：続きの共通の置き場（前の段の行き先）は、開城の段では使いの列の後ろ（envoy が置いた所）を上書きしていた。
  //   開城の段だけ envoy が置いた所と向きのまま続ける。?k1225ra=0 で前
  resumeAt: (rt, step, from) => {
    if (step !== 3 || !K1225RA) return from;
    // 使いの列も続きの共通の作り直し（備の数と置き場を戻す）で開城の前の所へ戻され、本人と互いに「待つ」で止まっていた（同じ流し）。
    //   envoy と同じく、坂の上の折れの先へ列を置き直し、本人をその後ろに付ける
    const F = rt.flags, g = F?.env, W = rt.world;
    if (!g || !g.path || !F.envLengths || F.envLengths.length < 3) { const P = rt.player?.u; return P ? { x: P.pos.x, z: P.pos.z, heading: P.heading } : from; }
    const k = Math.min(6, g.path.length - 2);
    const start = F.envLengths[k] + Math.min(8, (F.envLengths[k + 1] - F.envLengths[k]) / 2);
    const h0 = escortRoadPoint(F, start, F.envWay), tx = h0.x, tz = h0.z;
    let row = 0;
    for (const u of g.units) if (u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound) {
      const at = escortRoadPoint(F, start - row++ * 1.2, F.envWay);
      u.pos.x = at.x; u.pos.z = at.z; u.pos.y = W.heightAt(at.x, at.z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
    }
    g.anchor.x = tx; g.anchor.z = tz; g.pathIdx = k + 1; g.order = 'path'; g.noRun = true; g.speed = ENV_SPEED;
    F.envWaiting = false; F.envArrived = false;
    // 続けた直後に共通の作り直しが列をもう一度別の所へ戻す事がある（同じ流しで (105,-59)）。三秒だけ置いた所を守る（update の k1225RaHold）
    F.k1225Ra = { until: (rt.t || 0) + 3, at: g.units.map((u) => [u, u.pos.x, u.pos.z]), ax: tx, az: tz, k: k + 1 };
    const b0 = escortRoadPoint(F, start - row * 1.2 - 2.5, F.envWay), bx = b0.x, bz = b0.z;
    return { x: bx, z: bz, heading: Math.atan2(tx - bx, tz - bz) };
  },
  // 稲生の共通表示へそろえる。道順・放火・開城の判定と兵数はこの戦のものを使う。
  missionSingleLine: true, goalsAllRows: true, goalsVisibleRows: 5, hideMissionDots: true, hideGuideSteps: true,
  // 行き先のピンを出す間も、見える敵の赤い▼を共通の表示で保つ。
  enemyTriangleSigns: true, keepBattleSigns: true, nearbyAllySignLimit: 0, noDodgeCard: true, noSiegeCards: true,
  noPlayerFoot: true, quietMiss: true,
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  // 共通の字幕抑制より先に、下の許可で下知・使者の返答を選ぶ。
  taskDialogue: true,
  // 追加の段の下知・使者の返答は、目標や年月が変わる理由として残す。
  speechAllowed: (rt, who) => !!rt.flags.k15on || !!rt.flags.ending || rt.over ||
    rt.flags.step === 3 && who === '使いの侍',
  // 場面を移した理由と次の行いは消さない（軍議・荷駄・飢餓・夜討ち・開城の朝）。
  bannerAllowed: (rt, title) => !!rt.flags.k15on || !!rt.flags.ending || rt.over ||
    title === '幾日か後の夜討ち' || title === '十月二十五日　開城の朝' ||
    title === '岸の役目を終えた' || title === '城兵が退いた' ||
    title === '米舟を止められなかった' || title === '持ち場を破られた',
  compactMapAllies: true, mapCommanderAlways: true,
  // 11/4：場所と行いの言い方に（kaito AR1・AW3）。「味方と集まれ」「▼の敵を倒せ」は何をする所か分からない。
  missions: ['川岸の組へ行け', '舟に火をかけよ', '舟の番を討て', '千代川の岸を守れ', '柵へ戻れ', '柵の口を守れ', '使いに続け', '木戸へ進め'],
  noMissionCall: true, // 任務の文は右上の札だけ（左上の知らせに同じ文を重ねない）
  avoidMarkerNotices: true, // 11/18 K358（iMac の検品）：行き先の札（黒田官兵衛など）も右上の両軍の数と任務の札を避ける
  goalSignOnly: true,  // 行き先は頭上の金の▼一つだけ（地面の矢印・持ち場の輪を出さない。BH6）
  kumiLead: false,     // 組頭の青い印も出さない（印は一つ。AV15）
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻し、遠い囲みの陣も点で見せる
  noFrontFill: true,   // 作り物の乱戦を足さない（AR7）
  noHatamotoMass: true,   // 将の後ろの軽い作りの備を置かない（見える兵は全部本物。AF）
  stageGoalsOnly: true,   // 目標は三段（舟を焼く・柵の口・使いを木戸へ）だけ。「敵を何人討つ」で埋めない（AW3）
  ownEnding: true,   // 開城と助命はこの戦の終幕で描く。共通の落城進行を重ねない。
  // 開城後は戦闘を止める。終幕に逆寄せを重ねると、使いの場面のまま敵を待ち続ける。
  k780NoEndWave: (rt) => !!rt.flags.ending,
  // 12/23 開城の前の逆寄せ（K1223JK）が済んだら、締めずに戦を続け、win の開城の語りへ戻す
  k780Resume(rt) { const F = rt.flags; if (!F.ttJikanOn) return false; F.ttJikanOn = false; F.ending = false; return true; },
  // 12/23 16:25 UTC クラウド 鳥取の持ち主（act bot --mobile 1606：開城の前の逆寄せの二十一人が、木戸の前 (10,-78) で城の方を向く本人の二十四m 先＝木戸の内に出て、
  //   attack のまま木戸と塀を越えられず百五十秒寄らず、本人も立ったまま討1）：本人が木戸の外にいる時は、出所も木戸の外（城道の側）に限る。向きは前・脇・後ろの順に試す。?k1223tgo=0 で前
  // 12/25 22:20 UTC クラウド 鳥取の持ち主（21:30 の【未】波が本人の八十〜九十八m 東に立つ根）：出所の向きを本人の前（カメラの向き）から先に選んでいたため、
  //   二十四m 先の出所がカメラに映り、共通の目の前に湧かせない手（battle.js guardSpawn）が同じ向きの二十〜百三十m 奥へずらし、波は八十m より遠くに組まれて寄れなかった。
  //   移しの見張り（K1224TR・K1225WS）も同じ出所を使うので、映る所へ兵を移す恐れもあった → 後ろ・脇・斜め後ろの順に、カメラに映らない出所を先に選ぶ（無ければ前のまま）。?k1225wh=0 で前
  k780WavePlace(rt, p) {
    if (!K1223JK) return null;
    const yaw = rt.player.yaw ?? 0;
    if (K1225WH) {
      const out = p.z > GATE.z + 1 && !/[?&]k1223tgo=0(&|$)/.test(globalThis.location?.search || '');
      for (const da of [Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI * 0.75, -Math.PI * 0.75]) {
        const at = MORE2.tottori.fromAt(rt, p, yaw + da);
        if (at && (!out || at.z > GATE.z + 4) && ttHiddenAt(rt, at.x, at.z)) return at;
      }
    }
    if (/[?&]k1223tgo=0(&|$)/.test(globalThis.location?.search || '') || p.z <= GATE.z + 1) return MORE2.tottori.fromAt(rt, p, yaw);
    let at = null;
    for (const da of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) { at = MORE2.tottori.fromAt(rt, p, yaw + da); if (at && at.z > GATE.z + 4) return at; }
    return at;
  },
  k780PlacePop: true,
  // 12/23 16:15 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1556：開城の前の逆寄せが八波とも一人ずつ（送n:1）しか立たず、八十六m 先で一人が立ったまま、
  //   一人の波は即「崩れ」と数えられて四秒ごとに次へ・三十五秒で討0のまま締まった＝本物の兵の上限（K1270）で波が削られていた）：諏訪原と同じく波を二十人までは上限で削らない。?k1223tcap=0 で前
  // 12/23 16:55 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1637：開城の前の逆寄せが「送0:1〜送7:1」＝波が一人ずつしか立たず、四秒ごとに尽きて八波が三十五秒で済み、
  //   一戦 588秒・波の討ち0）：本物の兵の上限（K1270・150）で波の組まで一人に削られていた（台本の組の ttKeep と同じ根）→ 諏訪原と同じ共通の口で、波は十四人までは削らない。?k1223wck=0 で前
  // 12/23 18:40 UTC 二つの回の直し（20・14）を一つに：波は十四人までは削らない（?k1223tcap=0 か ?k1223wck=0 で前）
  k780CapKeep: /[?&]k1223(tcap|wck)=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 14,
  // 頭上の▼の札も、今の目標と同じ場所と行い（「印へ進め」では何の印か分からない。AR1）
  goalSignAction(rt) { return this.missionHeading(rt); },
  missionOf(rt) {
    const F = rt.flags;
    if (F.step === 0) return 0;
    if (F.step === 1) return F.burnt >= 2 ? 3 : tottoriNearestFoe(rt) ? 2 : 1;
    if (F.step === 1.5) return 4;
    if (F.step === 2) return F.breachT > 0 && tottoriNearestFoe(rt) ? 2 : 5;
    if (F.step === 2.5) return 5;
    return F.envArrived ? 7 : 6;
  },
  missionHeading(rt) {
    if (ttWaitsWarp(rt)) return '川岸の組のところへ進め';
    if (rt.flags.k652m === 'on') {
      const task = rt.objectives.find((o) => o.id === 'dp');
      if (task?.text) return task.text;
    }
    // 追加の物見・荷駄・見回りも、その場で受けた下知を案内する。
    if (rt.flags.k15on && !rt.flags.ending && !rt.over) {
      const task = rt.objectives.find((o) => o.id === 'main');
      if (task?.text) return task.text;
    }
    // 勝った後も③の言葉のまま（11/5 描いて遊んで：締めで「③鳥取城、開く」に言い替わっていた・十1）
    if (rt.flags.ending || rt.over) return rt.tracker.main ? '開城の使いを城の木戸まで守れ' : '味方と退け';
    // 11/6 kaito 十1：目標は三つ（stages.js の段と同じ）を地図の場所の名で言い、途中で言い替えない。
    //   前は「舟に火をかけよ」「舟の番を討て」「岸へ戻れ」「柵へ戻れ」が十秒ごとに入れ替わった。
    //   番兵や戻り道は頭上の▼で示す（字は替えない）。
    const step = rt.flags.step ?? 0;
    // 11/18 クラウド持ち主（act bot）：舟を焼き終えた退き太鼓の3.5秒（step 1.5）に、済んだ「舟に火」へ札が戻っていた。退きからは次の柵の口を言う
    return step < 1.5 ? '千代川の兵糧舟二艘に火をかけよ' : step < 3 ? '柵の口で城兵を食い止めよ' : '開城の使いを城の木戸まで守れ';
  },
  missionSignTarget: tottoriNearestFoe,
  // 経家は城内の大将として示す。討ち取りの目標にはせず、開城の史実を保つ。
  commanderSignTarget(rt) {
    const u = rt.flags.ehon?.general;
    return rt.flags.step < 3 && !rt.flags.ending && !rt.over && u?.alive &&
      !(u.hp <= 0) && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  missionPin(rt) {
    const F = rt.flags, me = rt.player.u.pos;
    if (F.ending || rt.over || !rt.player.u.alive || F.k652m === 'on') return null;
    const q = F.goalPin;
    q.unit = q.marker = null; q.enemy = q.approach = q.defend = q.waiting = q.arrived = q.route = false;
    q.always = q.silent = true; q.r = 3; q.hide = 0;
    let at;
    if (F.k15on) {
      const goal = F.k15at;
      if (goal) { at = goal.at(); q.r = goal.r; }
      else {
        // 到着後の下知の間は、各段が残した印を使う。前の目的地を勝手に復元しない。
        const marker = rt.markers?.find((m) => m.id === 'k15');
        at = marker?.pos();
        if (!at) return null;
        q.marker = marker; q.waiting = true;
      }
    } else if (F.step === 0) at = F.hide.anchor;
    else if (F.step === 1 && bankNeedsReturn(rt)) at = bankEntry(rt);
    // 舟焼きも柵の守りも、敵が近くても行き先を替えない。敵は各兵の頭上の印で示す。
    else if (F.step === 1) {
      const boat = nextBankBoat(rt);
      // 11/5 描いて遊んで：脇道の角（山裾 x -36）を指すと▼が崖・木の中・空に立ち、舟を指さなかった。▼は焼く舟の船べりに固定する。
      at = boat || F.bankPost;
      q.r = 2; q.defend = q.waiting = F.burnt >= 2;
    } else if (F.step === 1.5) at = returnWay(rt);
    else if (F.step === 2 || F.step === 2.5) {
      // 夜討ちの間は口のすぐ内（returnWay と同じ 12,16）。槍の列が口の外で打ち合うのを本人の目の前にする。
      at = F.step === 2 ? returnWay(rt) : F.guardPost; q.r = 8; q.defend = q.waiting = true;
      // 持ち場に着いても行き先を保つ。到着の表示は下の q.arrived に任せる。
    } else if (F.step === 3) {
      // 同じ折れの道で後に続ける時だけ、使いの頭上へ印を結ぶ。
      // 直線で近くても別の折れにいる使いへ誘わず、城道の次の曲がり角を示す。
      const lead = !F.envArrived && F.env?.units[0]?.alive ? escortGuidePerson(rt) : null;
      if (lead) { q.unit = lead; at = lead.pos; q.r = q.hide = .2; }
      else at = F.envArrived ? F.gatePost : escortGuide(rt);
    }
    if (!at) return null;
    q.x = at.x; q.z = at.z;
    q.arrived = !q.enemy && Math.hypot(me.x - q.x, me.z - q.z) <= q.r;
    return q;
  },
  nearAllySolidBody: true, // 肩越しの視点を近い兵の外へ置き、胴を透かし続けない。
  positionPersonGuide: true, bodyHeightGuides: true, // 頭の描画時の骨と足元を混ぜず、同じ立ち位置から印を測る。
  compactCombatGuides: true, compactEnemyFrame: true, // 胴を覆う六角形を四隅の細い印へ替える。
  enemyCornerSign: true, enemySignOnly: true, // 実際の敵の囲みも四隅にし、重なる「この敵」の札を省く。
  compactApproachGuide: true, // 接近は足元からの短い案内。敵の脇に「ここへ」の大旗を重ねない。
  noUnitContrast: true, compactPlayerSign: true, playerSignMinScale: 0.4, playerSignScale: 0.65, // 共通の大きい下限を使わず、鳥取の小さい足元の輪を有効にする。
  compactDodgeGuide: true, compactGroundGoalRing: true, compactHoldGuide: true,
  compactTravelArrow: true, // 岸道・城道の矢印を縮め、先を歩く兵を隠さない。
  smallFlagAvoidNotices: true, // 画面の端の旗と添え字も任務・台詞の札を避ける。
  routeDestinationSight: true, // 岸の曲がり角を肩越しに収め、遠い旗だけを探させない。
  smallTaskAreas: true, taskAreaFootRing: true, // 守り場は中心の小さい印。到着範囲を白い大輪で覆わない。
  // 鳥取の井楼だけ、垂直の通し柱と交互に重なる横木を使う。
  lookoutLogFrame: true,
  // 共通の民の形・材質と近景の使い回し。兵数・当たり・戦功には加えない。
  civilianCrowd: { bands: PEOPLE_BANDS },
  meleeGrace: { rate: 0.008, burst: 0.35, interval: 4 },
  // 家ごとの口ぐせをこの戦だけで替え、後世の「三本の矢」を言わせない。
  battleVoices: { lines: { ally: {
    // 囲まれた知らせに別の行き先を添えず、任務の指示を一つに保つ。
    encircle2: ['敵に囲まれた！'],
    encircle1: ['敵が脇へ回っている！'],
    rout: ['敵が退いた。追わず、持ち場へ戻れ！'],
    // 開城の後に「槍を進めよ」と言わせない（11/5 描いて遊んで、木戸の開城の直後に出た）。
    praise: ['ようやった！', 'よい働きじゃ！', '天晴れじゃ！', 'それでこそ男じゃ！'],
  }, enemy: {
    ambient: ['腹が減った……もう、動けぬ……', '米は、まだ届かぬか……', '木戸まで、戻らねば……'],
    nanori: ['式部様の御為じゃ！', '城の者を守るぞ！'],
    push: ['兵糧の道を開け！', '槍をそろえよ！'],
    pushing: ['米を城へ入れるぞ！', 'そこを退け！'],
    waver: ['力が、入らぬ……', '木戸へ退け！'],
    breaking: ['もう槍が持てぬ……', '城へ戻れ！'],
  } } },
  jinkei: [TOTTORI_ATTACK, TOTTORI_DEFEND, TOTTORI_MARUYAMA],
  noHead: true, // 首の証ではなく、放火・柵の守り・使いの供を働きとする。
  noWake: true, // 持ち場の実兵だけを使い、囲みの遠景から新しい兵を増やさない。
  frontlineDensity: false, // 舟の番・柵の夜討ちだけを使う。帰還中に共通の物見を湧かせない。
  noDistantBattle: true, botOrders: true, immediatePhaseTasks: true, immediateTaskChanges: true, taskDetails: true,
  keepTaskLabel: true, // 近くの敵へ構えても、放火・帰還・柵を守る下知を消さない。
  lineNow(rt) { return ttWaitsWarp(rt) ? '川岸の組のところへ進め' : ''; },   // 右上の一行（k1862_sukunaku.js）
  taskText(rt, text) {
    // 停戦後の短い札も使いに続く下知にそろえ、旗への汎用案内へ戻さない。
    if (rt.flags.step !== 3) return text;
    return rt.flags.envArrived ? '使いは着いた。木戸へ進め'
      : rt.flags.env?.order === 'hold' ? '待っている使いのそばへ'
        : '使いの後ろを歩き、木戸へ';
  },
  keepCombatTaskHeading: true, // 携帯の攻撃案内でも「囲みの敵へ」で守りの任務を上書きしない。
  keepTaskPanel: true, // 相手の枠へ任務札を移さず、岸・柵の下知を同じ場所で読む。
  keepApproachTaskPanel: true, // 敵へ近づく間も、舟の数と下知を上の任務札に残す。
  enemyGuideAllowed: bankEnemyGuideAllowed,
  navigationEnemyAllowed: bankEnemyGuideAllowed,
  combatTaskLabel(rt) {
    // 共通の攻撃案内でも「敵へ進め」に戻さない。負傷時の退避は共通処理を優先する。
    return rt.objectives.find((o) => o.id === 'main' && !o.state)?.text || '';
  },
  keepGuardTaskLabel: true, // 構える相手の枠へ切り替わっても、守り場の案内を保つ。
  keepCombatTask: true, // よける案内の間も、舟を焼く役目を札に残す。
  keepCombatTaskDetail: true, // 構えている間も、舟の残りと城兵の動きを読む。
  meleeApproachText: '敵へ一歩進み、構えよ',
  keepTaskWithDodge: true, // よける時も現在の役目を知らせの選別から外さない。
  keepTaskWithGuard: true, // 構える釦の間も、焼いた舟の数と次の役目を残す。
  compactWaitGuard: true, // 携帯横画面では中央を追う位置指定を外し、端で長押しする。
  retreatStepsNewLine: true, // 退く下知と歩数を分け、「あと」の途中だけで折り返さない。
  // 残った傷だけで「舟へ進め」と「味方へ下がる」を同時に出さない。
  woundEffectText: (_rt, slow) => slow ? '足のけが' : '腕のけが',
  woundRetreatNeeded: tottoriWoundRetreatNeeded,
  keepWoundRetreatReason: true,
  // 遠い番兵や退避の残り時間だけでは、放火へ向かう道に守りの釦を出し続けない。
  waitGuardAllowed: (rt, enemy) => !bankRouteClear(rt) &&
    (rt.flags.step !== 1 || !!enemy?.alive && bankRouteThreat(rt, enemy)),
  pauseTurnPractice: false, // 携帯の見回し待ちで、舟の番・兵・戦の時計を止めない。
  dodgeTurnDuration: 4,
  dodgeAvoidNotices: true,
  introTaskFirst: true,
  // 11/6 kaito の目（critic60 鳥取）：始まりの札は戦の名・年・味方対敵の数・二三行・「戦いを始める」だけ（五4）。説明の釦を出さない。
  introPeople: [],
  introSides: { a: '羽柴勢二万', b: '毛利勢千四百' },   // 携帯でも一行に収める（「千四／百」と折れない）
  compactIntro: true,
  // 横向きの携帯では最初の一手だけを読む。続く役目は任務の一行へ渡す。
  introText: (rt) => rt.flags.k15on
    ? '太閤ヶ平の本陣で、秀吉の下知を聞け。西の坂から北西の櫓台へ上り、鳥取城を見渡せ。'
    : '秀吉が鳥取城を兵糧攻めで囲む。城へ米を運ぶ舟を焼け。まず川岸の味方と集まろう。',   // 11/17 クラウド k365-26：なぜを足す
  // 手当て後も体力は自然に戻らない。岸が安全なら、残った傷だけで放火の札を隠さない。
  // 11/5 描いて遊んで：岸を走って疲れ（sta 20 未満）が残ると、舟のそばで長押ししても火がかからず、
  // 「味方の後ろで身を守れ」のまま舟の段が五分止まった。疲れや手当ての待ちでは火を止めない。手元に敵がいる時と深手の時だけ止める。
  fireWorkAllowed: (rt, it) => (it.id === 'b0' || it.id === 'b1') && rt.flags.step === 1 &&
    !niageAtBoat(rt, rt.flags.boats[it.id === 'b0' ? 0 : 1]) &&
    atBank(rt.player.u.pos.x, rt.player.u.pos.z) && !rt.player.u.mobbed && !tottoriWoundRetreatNeeded(rt) &&
    !rt.army.nearestEnemy(rt.player.u, 8, (o) => bankRouteThreat(rt, o)),
  coverGuidePlace: true,
  coverGuideLabel: '矢玉を避け、物かげへ',
  coverHitAllowed(rt, _hit, q) {
    if (rt.flags.step !== 1) return true;
    // 自動操作と同じ岸を使う。柵の外や山裾の陰へ印だけを出さない。
    const p = rt.player.u.pos;
    if (!atBank(p.x, p.z)) return false;
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z)));
    for (let i = 1; i <= n; i++) if (!atBank(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n)) return false;
    return true;
  },
  retreatGuideLabel(rt, reached) {
    const u = rt.player.u;
    if (reached) return tottoriWoundRetreatNeeded(rt) ? rt.player.treatmentLeft > 0 ? '味方の後ろで止まり、手当てを' : '味方の後ろで構えよ'
      : rt.flags.step === 1 ? '敵が離れたら舟へ戻れ' : '味方のそばで構えよ';
    const reason = u.wounds?.bleed > 0.0001 ? '血が出ている。' : tottoriWoundRetreatNeeded(rt) ? '傷が深い。' : '';
    return reason + (rt.flags.step === 1 ? '岸の味方へ退け' : '味方の後ろへ退け');
  },
  retreatDestinationLabel: (rt) => rt.flags.step === 1 ? '岸の味方の後ろへ' : '味方の後ろへ',
  namedGuideMarkers: true,
  // 供の位置までの距離を「木戸まで」と誤読させない。残りの城道は任務の補足へ。
  distanceText: () => '',
  retreatPointAllowed: tottoriRetreatAllowed,
  botRetreatStepAllowed: tottoriRetreatAllowed,
  dodgeLabel: (_rt, direction, rain) => direction ? direction.replace('にげる', 'よける') : rain ? '矢をよけよ' : '敵から離れ、構えよ',
  dodgeTurnLabel: (rt, right, touch) => `${touch ? SETTINGS.touchSwap ? '左側を' : '右側を' : '手元の操作器を'}${right ? '右' : '左'}へ${touch ? 'なぞる' : '動かす'}。${rt.flags.step === 1 ? '岸へ戻れ' : '味方へ戻れ'}`,
  dodgeGuideLabel: (rt, reached, rain) => rain ? '矢の輪の外へよけよう'
    : reached ? '敵へ槍を向け、構えよ' : rt.flags.step === 1 ? '岸の味方へ退き、構えよ' : '味方のそばへ退き、構えよ',
  dodgePointAllowed(rt, point) {
    if (rt.world.inWaterAt(point.x, point.z)) return false;
    if (rt.flags.step !== 1) return true;
    const p = rt.player.u.pos;
    if (atBank(p.x, p.z)) return atBank(point.x, point.z);
    // 既に岸の外なら、戻る道へ近づく候補だけを残す。
    const entry = bankEntry(rt);
    return Math.hypot(point.x - entry.x, point.z - entry.z) <= Math.hypot(p.x - entry.x, p.z - entry.z);
  },
  // 敵のいない岸道では舟へ案内する。接近戦や深手では守り・手当てを優先する。
  routeGuidePriority(rt) {
    if (bankRouteClear(rt)) return true;
    const F = rt.flags, p = rt.player, u = p.u;
    return !F.ending && (F.step === 0 || F.step === 1 || F.step === 1.5 || F.step === 3 ||
      F.k15stage === 'hunger' && !!F.k15at && !F.k15fight) &&
      p.inCombatT <= 0 && u.hp >= u.maxHp * 0.6 && !u.mobbed && p.sta >= 20 &&
      !rt.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.woundOut && !o.noTarget &&
        Math.abs(o.pos.y - u.pos.y) < 3);
  },
  travelGuideLabel(rt) {
    const F = rt.flags;
    // 物見・荷駄・使者の段では、古い舟焼きの持ち場へ誘わない。
    if (F.k15on) {
      const marker = rt.markers?.find((m) => m.id === 'k15');
      const label = typeof marker?.label === 'function' ? marker.label() : marker?.label;
      return marker?.pos() && label ? label : '';
    }
    if (F.step === 0) return '川岸の組へ';
    if (F.step === 1) {
      if (bankNeedsReturn(rt)) return '岸の道へ';
      const boat = nextBankBoat(rt);
      if (!boat) return F.burnt < 2 ? '舟の番へ' : '岸を守れ';
      return boatApproach(rt, boat) === boat ? '兵糧舟へ' : '脇の岸道へ';
    }
    if (F.step === 1.5) return F.returnIndex < RETURN_ROAD.length - 1 ? '柵への岸道' : '柵の口へ';
    if (F.step === 2 || F.step === 2.5) return '柵の守り場';
    if (F.step === 3) return '使いのそばへ';
    return '持ち場へ';
  },
  // 画面の外へ出た道の印にも同じ行き先を出す。「旗へ」では舟の岸を探せない。
  edgeDestinationLabel(rt) { return this.travelGuideLabel(rt); },
  edgeDestinationCaption(rt) { return this.travelGuideLabel(rt); },
  // 本人が守り続けている寄せと、停戦への移り目を共通の八分で切らない。
  // 持ち場を離れた待機は延ばさず、各段の猶予にも上限を置く。
  pacingWait(rt) {
    const F = rt.flags;
    // 寄せが来た直後も守れる時間を残す。二十五秒の守りを達成してからでは遅い。
    if (F.step === 2) return !F.breachT &&
      rt.t - F.stepT < 210 && rt.player.u.pos.z >= FENCE_Z && atTottoriPost(rt.player.u.pos);
    // 見回り・兵糧の守り・使者との交渉を、共通の刻限で失敗にしない。
    if (F.step === 2.5) return F.k15stage === 'hunger' || rt.t - F.stepT < 6;
    return F.step === 3 && (F.ending || rt.t - F.stepT < 90);
  },
  // 敵が離れたら傷を残したまま岸へ戻る。手当て・包囲・接近戦では通常の退避を保つ。
  botEvacuating: bankRouteClear,
  // 避け足で川へ入ったり、山裾へ退き続けたりしない。実際の放火・守りは本人を待つ。
  botCoverBlocked: (rt, from, to) => rt.flags.step === 1 && !atBank(to.x, to.z) ||
    rt.flags.step === 1.5 && (rt.world.inWaterAt(to.x, to.z) || to.z < from.z - 0.5) ||
    // 12/19 クラウド 鳥取の持ち主：飢えの段で避け足のまま東の付城の箱へ入らない（柵に当たって城兵へ寄れず・tottori/hunger.js ttFortBox）
    !!rt.flags.ttFortBox && inBox(rt.flags.ttFortBox, to) && !inBox(rt.flags.ttFortBox, from),
  // 深手の退避も岸の道へ。山裾の遠い味方まで下がって往復しない。
  botRetreatWay(rt, at) {
    if (rt.flags.step === 1.5) return returnWay(rt);
    if (rt.flags.step === 2) {
      at.x = Math.max(GATE.x - 10, Math.min(GATE.x + 10, at.x));
      at.z = Math.max(FENCE_Z + 4, Math.min(FENCE_Z + 18, at.z));
      return at;
    }
    if (rt.flags.step !== 1) return at;
    if (bankNeedsReturn(rt)) return bankEntry(rt);
    at.z = Math.max(-62, Math.min(18, at.z));
    at.x = Math.max(riverX(at.z) + 16, Math.min(-38, at.x));
    if (at.z > -8.2 && at.z < 11.2) at.x = Math.max(at.x, BANK_FENCE_X(Math.min(10, at.z + 0.8)) + 2.6);
    return at;
  },
  lordHata: { spear: 12 }, // 別の遊び方でも共通の百人の旗本を足さない。
  // 11/6 kaito の目（一6・十4）：本人の背の大きな黄色の幟が織田の木瓜だった。鳥取の寄せ手は羽柴の手だけ（三木と同じ）。
  //   本人・組・遠くの軍勢の織田の旗も、この戦では羽柴の五三桐で描く。
  flagEra: { oda: 'kiri53' },
  // 11/6 kaito の目：狙う敵を黄色い四角の枠で囲まない（意味の分からない印・五2）。行き先は金の▼一つ、敵は頭上の▼。
  actionGuideTarget: () => null,
  guideMarker(rt) {
    const F = rt.flags;
    if (F.k15on) return rt.markers?.some((m) => m.id === 'k15' && m.pos()) ? 'k15' : null;
    if (F.step === 0) return 'hide';
    if (F.step === 1) {
      if (bankNeedsReturn(rt)) return 'bank-road';
      // 11/5 描いて遊んで：脇道の角（山裾の x -36）を指すと▼が崖の上・空・目標の札の上に出て、舟を指さなかった。
      //   行き先は焼く舟そのものに固定する（三2）。番兵を避ける回り道は自動操作だけが使う。
      // 11/6 kaito の目：一艘も焼かないうちに「川上」「川下」と行き先が入れ替わった。決めた舟は焼くまで替えない（三2）。
      if (!F.pinBoat || F.pinBoat.burnt) F.pinBoat = nextBankBoat(rt);
      const boat = F.pinBoat;
      return boat ? 'b' + boat.i : 'bank-fight';
    }
    if (F.step === 1.5 || F.step === 2 || F.step === 2.5) return 'return';
    if (F.step === 3) return 'env';
    return null;
  },
  noTaisho: true, // 両本陣はこの戦で置く。架空の大将襲撃隊は送らない。
  // 身の回りの当時の場（timeslip_field.js）。兵糧舟の天正九年九月は今の十月末・秋の夜（開城の十月二十五日は今の十一月末）。
  // 千代川の岸は濡れてぬかるみ、枯れた葦が茂る。舟の岸と柵の前ほど、倒れた槍と吉川方の旗・矢が多い。
  timeslip: {
    wet: 0.45, dust: 0.15, trample: 0.15, debris: 1, arrows: 0.4, reeds: 0.9,
    mudColor: 0x7a6c5c, grassLift: 0.12, grass: 0x6c6648, grassTints: [0xffffff, 0xd8cca0, 0xb4ac88], grassH: 1.2, tallGrass: 1.25,   // 岸の地面を暗い一枚に見せない：枯れ草の株を濃く（10/28）
    // 夜の月に白い落ち旗が地面の白い染みに見えた（10/28）。布は煤けた色、水たまりの映りも落とす。
    flagColors: [0x6a6152, 0x24211e, 0x4a3a2c], poolDim: 0.5,
    fights: [[BOATS[0].x, BOATS[0].z, 26], [BOATS[1].x, BOATS[1].z, 22], [10, FENCE_Z, 30], [GATE.x, GATE.z, 22]],
  },
  camLift: -1.1, // 馬上の視点を下げ、持ち場から千代川の水面と舟の列を横から見せる（地面ばかりを写さない）。
  playerRegen: 0.015,   // 稲生の標準：戦っていない間は命がゆっくり戻る（岸の鉄砲・矢で削られたまま作業へ戻れない事を防ぐ）
  spawn: { x: -30, z: 10, heading: -Math.PI / 2 },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を一割八分（侍は二割）に、刃を受けた後の4秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.35,
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    groundMistScale: 0, // 通し確認の白い平たい煙を敷かない。遠景の霧と火・鉄砲の煙は保つ。
    gunHazeScale: 0.35, // 柵の斉射の名残が足元へ広く重なり、岸道と兵を覆わない。
    noShafts: true, // 夜の岸に、霧の光の筋（白い板の帯）が月の夜空を斜めに横切っていた（11/5 描いて遊んで）
    roundedFire: true, // 通し確認で残った板状の炎を、共通の丸い火の舌へ替える。
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    noHaori: true, // 本の足軽姿にそろえ、名のある将も陣羽織・母衣を付けない。
    seed: 15810, moveLim: TT_HALF, groundHalf: TT_HALF,
    climbTan: 0.7, // 道のない切岸は登らず、城道と階段から木戸へ向かう。
    maxWalkDrop: 1.2, // 山道の外へ踏み出して崖下へ落ちない。設営した階段は既存の足場判定で通す。
    keepSpawnInside: true, // 武将の後ろの持ち場と供も含め、陣形全体を場内へ収める。
    // 陰の側にも空の弱い光を残し、黒漆の胴・袖・手元を読み取れるようにする。
    // 11/02 切岸と兵の背が黒く沈んだ（携帯で形が読めない）：月を共通の強さへ戻し、散乱光を一段上げる。
    nightLift: 3.4, nightFill: 0.95, nightMoonMin: 0.95, nightMetalness: 0.18, waterFireReflections: true,
    time: 'night', unitNightScale: 0.55, // 10/31 岸の砂だけが明るく兵が黒い影だった。兵の面にだけ月の返りを残す（縁は光らせない強さ）。
    kasaDrape: false, // 本人と護送の供にも同じ陣笠の仕立て。白い首布を残さない。
    shadowBoneOrder: true, // 胴丸の軽い影も、体と共有する骨番号へそろえる。
    darkFootprints: true, // 足跡は月光で照らす泥色。道案内は既存の矢印一つ。
    contactShadows: true, infantryWeight: true, meleeGroundedFeet: true, // 接地影・重心移動に加え、突き合う間も両足を坂へ合わせる。
    drawTimeUnitParts: true, // 骨と逆行列を同じ描画で揃え、槍は兵の束だけで描く。
    fullTipMatrices: true, // 坂を下る遠い兵も手首と指をそろえ、麓まで皮膚が帯状に伸びるのを防ぐ。
    movingHiddenBones: true, // 画面外を歩く兵も、根元が動いた時は骨まで同じ位置へ移す。
    terrainTriangles: true, // 視点・歩く高さを、実際に描く三角面にそろえる。
    keepTerrainGrid: true, // 低画質でも足場と同じ格子。坂の兵・柵を地面から浮かせない。
    climbTan: 0.70, maxWalkDrop: 1.2, // 切岸を歩いて登らず、路肩からも落ちない。城道・階段は従来どおり通す。
    groundedSlopeRocks: true, deferRockGround: true, curvedRockTufts: true,
    // 形を替えてから岩を接地。斜面をまたぐ黒い扇形の影を重ねない。
    riverCross: true, // 本人も番兵も共通の水深判定を使い、深みで槍を振り続けない。
    wind: [0.7, -0.3],
    autumn: true, // 新暦十一月の雑木と枯草。積雪のない晩秋。
    winter: false,
    branchTrees: false, roundNeedles: true, lookoutKind: 'ro', // 裸の横枝と屋根なしの骨を避け、霧の中にも葉と板屋根を残す。
    branchFoliage: true, nearCedarBranches: true, // 松・雑木は共有の葉房、杉は枝の段を保ち、山腹の縦長の板を避ける。
    layeredNeedles: true, softFarNeedles: true, raggedNeedles: true, brokenNeedleTiers: true, // 共有の樹冠で枝先と下枝を崩し、円錐を積んだ輪郭を和らげる。
    variedFalls: true, spreadFalls: true, crumpledFlags: true,
    fallPaceSpread: 0.35, // 一斉に討たれても、膝が折れる間は兵ごとに違う。
    contactFalls: true, wetEarthBursts: true, // 地を打ってから具足の音と低い泥粒。湿った岸に白煙を立てない。
    settleSideFalls: true, groundedFalls: true, // 横斬りで倒れた肩を地へ寝かせ、胴の厚みを残す。
    terrainContactFalls: true, settleFallenBody: true, settleFallenLimbs: true,
    // 少し離れた亡骸も腰と胸を土へ下ろす。手足だけを接地して胴を宙に残さない。
    slopeContactFalls: true, slopeLitter: true, bareFallenHats: true,
    longitudinalSpearFalls: true, // 長柄は握りの前後の実寸で岸の坂へ沿わせる。
    // 亡骸は腰と胸の下で坂へ接地。落ちた笠と長柄も同じ斜面へ寝かせる。
    livingSpearHedge: true, // 後列は味方の肩越しへ槍を上げ、前列は間合いに合わせて短く握る。
    reachableSpearGrip: true, // 近い徒歩兵の握りも肩から届く位置へ寄せ、腕を伸ばし切った構えを避ける。
    variedMarch: true, noGroundArrows: true,
    longHoro: 'round', // 使番の母衣は既存の丸い竹籠と布を使う。背から赤い板を垂らさない。
    allyCloth: [0x6a5a48, 0x9a765b, 0xb0a181, 0x7a6a52],
    muddy: 0.35, slopeForest: 0.6, cliffRock: 0.18, tuftTint: 0x514b32,
    patchyGround: true, // 土の絵・遠い草・足元の株を同じ群落へそろえる。
    // 舟へ回る岸の帯だけ、踏まれた泥と根・濡れた窪み・土塊を出す。一色の土の平場にしない。
    trampledField: [-46, -16, 13, 42], wetFieldRuts: 'wear', churnedMud: true,
    softEarthCrust: true, // 土塊の陰を升の縁で消し、岸の地面に四角い敷石を並べない。
    stableSlopeGrain: true, // 山肌の細かな凹凸で模様の向きを回さず、長い折れ線の筋を抑える。
    stableCliffGrain: true, slopeForestTint: true, // 切岸の苔の筋を抑え、既存の土・落葉・林の斑を山肌へ残す。
    stableRockProjection: true, // 岩肌も二方向の色を混ぜ、曲がる法線で模様を細い帯へ圧縮しない。
    nearGrassTint: 0x514b32, // 足もとの草にも枯草の色を掛け、月夜の蛍光色を抑える。
    terrainTags: true,   // 急斜面・細道・森で速さ・向き変え・疲れが変わる（terrain_tags.js）
    streams: [{ pts: RIVER, w: 12, depth: 1.2, fireReflection: true }, { pts: SUIRO, w: 3.2, depth: 0.7 }],   // 袋川のほか、南西の低湿地へ分かれる水路
    paths: [...TAIKO_ROADS, [TAIKO_EXIT, [ttx(108), -80], [60, -30], [20, 40], [-30, 10], [-50, -18]], ...LOCAL_PATHS],
    height,
    // 山麓南西の低湿地：湿って暗い緑と、水路沿いの田
    tint(x, z, h, c) {
      const b = boggy(x, z);
      if (b > 0.05) c.setRGB(c.r * (1 - 0.35 * b) + 0.02, c.g * (1 - 0.18 * b) + 0.03, c.b * (1 - 0.3 * b) + 0.02);
      // 水際は湿った土、その外は草。夜でも水の青緑と岸の茶・緑を分ける。
      const rx = z < 0 ? -66 + z * 8 / 90 : -66 - z * 6 / 80;
      const bank = trap(Math.abs(Math.abs(x - rx) - 20), 10, 5);
      if (bank && z > -100 && z < 90) {
        const grass = 0.5 + 0.5 * Math.sin(x * 0.37 + z * 0.23);
        c.setRGB(c.r * (1 - bank) + (0.27 + grass * 0.05) * bank,
          c.g * (1 - bank) + (0.23 + grass * 0.17) * bank,
          c.b * (1 - bank) + (0.12 + grass * 0.04) * bank);
      }
      // 高い山肌に土と岩のまだらを残す。木・岩は既存の軽い植生を使う。
      if (h > 20) {
        const soil = Math.max(0, Math.sin(x * 0.13 + z * 0.07) * Math.cos(z * 0.19)) * Math.min(1, (h - 20) / 30);
        c.setRGB(c.r * (1 - soil) + 0.19 * soil, c.g * (1 - soil) + 0.12 * soil, c.b * (1 - soil) + 0.065 * soil);
      }
    },
    fieldStage: 'stubble',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(x, z) {
      if (boggy(x, z) < 0.12 || z < 96) return 0;
      if ((Math.floor(x / 13) + Math.floor(z / 15)) % 3 === 0) return 0;
      const ex = Math.min(((x % 13) + 13) % 13, 13 - ((x % 13) + 13) % 13), ez = Math.min(((z % 15) + 15) % 15, 15 - ((z % 15) + 15) % 15);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.8;
    },
    clear: (x, z) => castleClear(x, z) || taikoClear(x, z) || siegeClear(x, z) || (Math.abs(x) < 100 && z > -100 && z < 90 && !cliffGrove(x, z)),
    trees: 180,
    // 12/30 K1714：大手の坂の口から千代川への見通し（木を伐った切れ目）。置いた後に抜くので乱数の順は動かず、ほかの木は一本も動かない
    ...(K6KAWA ? { treeFooting: (W, x, z) => !sakaMieru(x - TAIKO.x, z - TAIKO.z) } : {}),
    tufts: 600,
    // 11/18 夜50-34：舟の段（110秒）で、篝火の地面の光の板が川岸の急な山裾に沿って立ち、白い縞の大きな面に見えた。小谷・岩村と同じく地面の画素で照らす。
    smoothGroundFire: true,
    treeDensity: (x, z) => (castleClear(x, z) || taikoClear(x, z) || siegeClear(x, z) ? 0 : Math.abs(x) < 100 && z > -100 && z < 90 && !cliffGrove(x, z) ? 0.1 : 1),
    groves: [{ x: 60, z: -20, r: 12, n: 8 }, { x: -30, z: 60, r: 12, n: 8 }, ...CLIFF_GROVES, ...fenceHillGroves()],
    fleeOut: (x, z, team) => team === 1 && (z < -210 || x < -120),
  },

  waitForPlayer: true, // 動く・構える・打つまで開戦を待ち、無操作で敗退させない。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は入れ替え無し（前と同じ team）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    const W = rt.world;
    // 左下の「馬の息」の字を出さない（帯だけ残す。字は使わない）。
    rt.hud.root.dataset.tottori = '';
    yield 1; const breathStyle = document.createElement('style');
    breathStyle.textContent = '#hud[data-tottori] #h-breath > span { display:none !important; }';
    document.head.appendChild(breathStyle);
    const disposeBreath = rt.dispose.bind(rt);
    rt.dispose = () => { breathStyle.remove(); delete rt.hud.root.dataset.tottori; disposeBreath(); };
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの濡れた岸・枯れ葦・倒れた槍と旗（def.timeslip）
    yield 1; const F = rt.flags;
    TOTTORI_FIELD.mask(rt);   // K651：見た目だけの所は TOTTORI_FIELD に（毛利編 m14 も同じ関数で建てる）
    // 共通の判断が的を選び直しても、実際の一歩で持ち場を守る。この戦の世界だけに結ぶ。
    W.def.combatSpace = (_army, u) => nidaReturn(rt, u) || bankGuardReturn(rt, u);
    // 下知が替わったら古い合図も消す。敵を「退ける」札で味方の退き太鼓を鳴らさない。
    rt.signalCue = (o) => { o.cue = ''; o.cueT = 0; };
    // 持ち越した傷は演出だけ。出血・骨の傷による減速と開始時の体力減少を持ち込まない。
    const u = rt.player.u;
    F.oldWound = !!u.wounds || u.hp < u.maxHp;
    u.hp = u.maxHp; u.wounds = null; u.woundSlow = 0; u.armWound = 0;
    yield 1; TOTTORI_FIELD.ground(rt);
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    yield 1; F.hist = { starving: 'HIST_A', taikogahira: 'HIST_A', kikkawaTsunee: 'HIST_A', kaboBoats: 'HIST_B', marsh: 'HIST_B', townsfolk: 'GAME_C', sallies: 'GAME_C' };
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 城内に逃げ込んだ民：木戸の内の曲輪に、座り込んだ者・立つ者・子ども（的にならない飾り）
    // 11/6 kaito の目（四1・九5）：木戸の内の民は円柱と球の棒人間だった。本物の姿でない人は置かない（開城の段で生き残りの城兵が木戸の内に並ぶ）。
    F.goalPin = { x: 0, z: 0 };
    F.bankPost = { x: -42, z: -8 }; F.guardPost = { x: GATE.x, z: FENCE_Z + 8 };
    F.gatePost = { x: GATE.x, z: GATE.z + 6 };
    F.step = 0; F.stepT = rt.t; F.ek = 0; F.ak = 0; F.burnt = 0; F.day = 0;
    const noT = tottoriNoT;
    yield* TOTTORI_FIELD.siege(rt);
    yield* TOTTORI_FIELD.castle(rt);
    yield 1; yield* kCall(TOTTORI_FIELD, 'boats', rt);
    yield* ttOda(rt);   // K661：川岸と柵を受け持つ羽柴の組（TOTTORI_ARMY.oda）
    const n = Math.min(30, RANKS[rt.G.rank || 0].squad || 0);
    if (n) rt.makeSquad({ x: -26, z: 22 }, -Math.PI / 2, [{ kind: 'spear', n }]);
    // ---- 太閤ヶ平の本陣と大軍（軽い作り） ----
    // 秀吉は東の陣城に置き、経家は山上に置く。近い組への命令は組頭・伝令が伝える。
    // 11/4：総大将は太閤ヶ平の陣幕の内で床几に座り、旗本に守られて前に出ない（kaito AR3・AV7）。陣の外の軽い控えは置かない。
    // 座将は camp に general を渡さないため、名から選ばれる瓢箪の馬印を明示する（千成は天正十年以降）。
    yield 1; yield* ttHonjinK(rt);   // K661：太閤ヶ平の秀吉の本陣（TOTTORI_ARMY.honjin）
    // 太閤ヶ平は攻めの本陣だけでなく、毛利の後詰が来た時の大きな野戦にも備える堅い陣城。内郭を大きな土塁で囲む
    // 南大手・東搦手を開け、北には口を作らない。
    yield* TOTTORI_FIELD.taiko(rt);
    yield 1; yield* ttEhonK(rt);   // K661：山上の経家の本陣（TOTTORI_ARMY.ehon）
    // 本の城図にある高い登り旗で城将の居所を示す。既存の材質を使い、支度時だけ置く。
    yield 1; const castleFlag = nobori(W, CASTLE.x + 3, CASTLE.z + 3, 'sakuma', 9);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.castleFlags.push(castleFlag); rt.scene.add(castleFlag);
    yield 1; yield* ttHostsK(rt);   // K661：丸山方面の秀長・奈佐・城将と近習（TOTTORI_ARMY.hosts）
    yield 1; F.jinHosts = yield* buildSonaeK(rt, this.jinkei);
    // 千代川の西岸の浅野長吉の陣（山彦館：西岸に吉川平介・浅野長吉・杉原家次が陣を張り、賀露と丸山の道を断つ）。
    // 11/4：近づくと消える軽い列をやめ、本物の兵で置く。浅野は馬上で旗本に囲まれ、川越しに舟の番へ鉄砲を向ける（kaito AV4・AR4・AV9）。
    yield 1; yield* ttAsanoK(rt);   // K661：千代川の西岸の浅野長吉の手（TOTTORI_ARMY.asano）
    yield 1; TOTTORI_FIELD.fires(rt);
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    yield 1; yield* ttBankK(rt);   // K661：岸の舟の番・木戸の城兵・柵の内の鉄砲組（TOTTORI_ARMY.bank）
    // 岸では任務の舟の番と味方の組だけが戦う。時間を持たせるための押し合いは置かない。
    yield 1; {
      // 岸道の篝火は舟の番と、そこへ進む味方を照らす。
      const kp = [[-39.6, -15.0], [-38.8, -24.0]];
      kagaribiShared(rt.scene, W, kp);
      for (const [x, z] of kp) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 24, lightColor: 0xff9a48, lightStrength: 3.0, lightDecay: 0 });
    }
    ttSettle(rt);   // K661：待つ姿・持ち場・名乗り（TOTTORI_ARMY.settle）
    // 兵の内訳と数は準備時に一度だけ固定し、途中に戦う新手を足さない。

    // 賀露の湊も塞いである（海から兵糧を入れさせない。遠景だけの軽い作り）
    rt.scene.add(tottoriLookout(W, -58, -188), nobori(W, -58, -184, HF, 6));

    yield 1; F.env = yield* allyGroup.k(rt, { name: '秀吉の使い', fixed: true, anchor: { x: 0, z: FENCE_Z + 8 }, facing: Math.PI, width: 1.4, colW: 1, roadColumn: true, followColumnRoad: true, aggro: 0, noRout: true, noAI: true, order: 'hold', formation: 'column', speed: 1.6, civ: true },
      // 11/6 kaito の目：使いと自分の二人きりで坂を登り、開城の場に見えなかった。供の人足は背の荷が茶色の板に見えた。
      //   城を受け取りに行く使いには、侍二人と槍の足軽の供が付く（人足はやめる）。
      [{ type: 'samurai', n: 1, o: { name: '使いの侍', flag: null } }, { type: 'samurai', n: 2, o: { ...ODA, flag: null } }, { type: 'ashigaru', n: 6, o: ODA }]);
    yield 1; for (const u of F.env.units) { u.noTarget = true; u.invuln = true; u.dmg = 0; if (!K1227NS_OFF) u.noShoveFoe = true; }
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 使いの名札は使いの段（③）まで出さない。柵の口を守る間に「味方 使いの侍」の札を重ねない（印は一つ。AV15）。
    F.envName = F.env.units[0]?.name; if (F.env.units[0]) F.env.units[0].name = '';
    // 月を少し高く置き、槍の影が岸を端から端まで走る黒い線にならないようにする。月明かりは岸の兵と石垣の形が読める明るさ（10/30 採点：暗すぎる）。
    // 月と反対を向いた胴・船べりにも空の光を残す。月の影と夜空は保つ。
    // 11/1 夕（鳥取70：暗くて見えない）：青い霞が岸一面を灰色に塗り、群れの形が溶けていた。夜空と霞を青みの無い炭色へ、
    //   空の光と地の返りを篝火の色寄り（暖かい灰・焦げ茶）へ。月の向きと強さは保ち、光源の数は増やさない。
    yield 1; TOTTORI_FIELD.night(rt);
    tottoriLookoutFeet(rt);
    rt.setPhase('brief');
    rt.obj('main', '千代川の岸で味方の組に加われ', 'main', true);
    this.siegeScene(rt, '鳥取城を囲んで二か月', '山の城へ米を運ぶ舟が、この岸に着いた');
    rt.say('組頭', maeKatta(rt, 'iga') ? '伊賀の夜を凌いだ組じゃな。川面の灯りを見よ。米舟二艘を焼くぞ。まず、わしらの列へ' : '川面の灯りを見よ。米舟二艘を焼くぞ。まず、わしらの列へ', 5);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    // 紙（battle_events_1101）：補給の道を断った事と、経家の入城を戦の前に。
    // 米の買い占めは『陰徳太平記』だけの話で真偽が分からない（docs/battle_learn/tottori.md）ので、台詞で事実として言わない。
    // 毛利の兵糧船は九月に千代川の河口で松井康之の舟手に破られた（信長黒印状）。岸の二艘は、その網を抜けた舟とする。
    rt.after(6, () => { if (!F.k15on && !F.ending && F.step < 1) rt.say('組頭', '付城と柵で陸の道は断った。城の米も残り少ない', 4.5); });
    yield 1; rt.after(12, () => { if (!F.k15on && !F.ending && F.step < 1) rt.say('組頭', '松井殿の舟手を抜け、米舟がこの岸に着いた', 4.5); });
    rt.after(18, () => { if (!F.k15on && !F.ending && F.step < 1) rt.say('組頭', '毛利から吉川式部少輔が入ったが、残る米の道は、この川だけじゃ', 4.5); });
    rt.marker('hide', centerOf(F.hide), '川岸の組', { group: F.hide, guideAlways: true });
    // 川上の舟へ視点を向け、最初から川面の舟と岸の組を見渡せるようにする。
    // 舟より少し川下（西）へ向け、北西に高まる対岸の山肌で画面の右半分をふさがない。
    // ただし右の端には久松山の西の斜面（段の平場・板小屋・灯り）を入れる。舟は左寄りに入る。
    const first = F.boats[1].m.position, player = rt.player;
    yield 1; player.yaw = player.u.heading = Math.atan2(first.x - 4 - player.u.pos.x, first.z + 3 - player.u.pos.z);
    this.openDay(rt);
    if (F.oldWound) rt.after(2, () => { if (!rt.over) rt.say('組頭', '古傷には布を巻いた。今夜は十分に動けるぞ', 3); });
    groundTottoriPosts(rt);
    installTottoriRearWarning(rt);
    installTottoriBankFooting(rt);
    installTottoriCamera(rt);
    tottoriBoard(rt);
    F.farFires = tottoriFarFires(rt);
    tottoriKiriFlags(rt);
    // 岸の土は砂色の滑らかな写真でなく、湿った河原の泥の写真（共通の絵を使い回す。CC0 の泥）。月夜でも土塊と窪みの濃淡が残る。
    yield 1; if (W.groundU) W.groundU.tDirt.value = W.groundU.tBank.value = groundDetailTex('mud');
    // 舟を焼きに寄る岸の手前（25秒の目線）：踏み固めた岸の土と湿った泥、半ば埋めた石と捨てた俵。建物・旗は既にある物で足りる。
    dressStage(rt, { at: { x: -46, z: -34 }, heading: 0, flag: false, huts: 0, fence: false, yagura: false, clutter: 3, rocks: 4, fire: false, wet: 0.9, trodden: 0.9, radius: 38 });
    k15Taiko(rt, K15);   // 15分の構成（docs/oda15_plan_1108.md）：太閤ヶ平の導入から始める
    tottoriOnFoot(rt);
    mergeLookoutFeet(rt);
  },

  // 日の間隔を省略して次の持ち場へ。城内の正確な数を示す軍議は開かない。
  openDay(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || (F.step !== 0 && F.step !== 1.5)) return;
    F.day = F.step === 0 ? 6 : 13;
    // 初夜は短い下知だけ。帰還の段では移動が済みしだい城兵を迎える。
    if (F.step === 1.5) {
      rt.banner('岸の役目を終えた', '次は柵の口。味方と岸沿いに戻れ');
      this.dayEvent(rt, '打って出た城兵');
    } // 初夜の下知は、本人が川岸の組へ着いてから出す。
  },
  // 日送りから戦場へ戻る時だけ知らせる。舟の夜の途中で何日も進めない。
  siegeScene(rt, title, subtitle = '城を出た者は痩せ衰え、寄せ手にも疲れが見える') {
    const F = rt.flags, st = { siege: { fatigue: 30 + F.day * 0.7, morale: 65 } }; // 囲む側の疲れの復元値。城内の残量は知らない。
    for (const g of rt.army.groups) if (g.team === 0) campWear(g, st.siege.fatigue, Math.max(35, st.siege.morale));
    rt.banner(title, subtitle);
    return st;
  },
  dayEvent(rt, kind) {
    const F = rt.flags;
    if (F.ending || rt.over) return;
    if (kind === '兵糧舟の夜' && F.step === 0) {
      this.boats(rt);
    } else if (kind === '打って出た城兵' && F.step === 1.5) F.sortieReady = true;
  },

  // ① 兵糧舟に火をかける
  boats(rt) {
    const F = rt.flags;
    if (F.step >= 1 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 1; F.stepT = rt.t; F.ak0 = F.ak || 0; F.ek0 = F.ek || 0;
    rt.setPhase('boats');
    this.siegeScene(rt, '兵糧舟の夜', '味方と舟の番を退け、岸の二艘を焼け');
    // 舟を焼く組は、選んで出した夜討ちの手。囲みの陣の疲れはあっても、番兵とぶつかってすぐには崩れない。
    F.hide.morale = Math.max(F.hide.morale, 80);
    // 舟を焼くまでは岸の組が持ち場を捨てない。討たれる者は出るが、組ごと逃げて本人だけを残さない。
    F.hide.noRout = true;
    rt.say('組頭', '合図じゃ。組で舟の番を退け、二艘に火をかけよ', 5);
    // 12/05 クラウド鳥取の持ち主（要件書 tottori_spec_1109「雨：見通しが悪く…補給隊が雨を使って突破を狙う」）：毛利の舟は小雨に紛れて寄せる。
    //   強さは三割の手前（0.28）に留め、鉄砲が湿って撃てなくなる・土煙が消える等の決まり（0.3 から）は動かさない。舟を焼き終えて次の夜（sortie）で上がる。
    rt.world.setRainTarget?.(0.28);
    rt.after(6, () => { if (F.step === 1 && !F.ending) rt.say('足軽', '雨か……毛利め、この雨に紛れて舟を寄せたな', 3.5); });
    rt.unmark('hide');
    F.bankEntry = { x: -42, z: -4 };
    F.returnPoint = { x: 10, z: 20 };
    F.boatWay = { x: -36, z: -8 };
    rt.marker('bank-road', () => bankEntry(rt), '舟へ戻る岸の道', { guideAlways: true });
    rt.marker('bank-approach', () => {
      const boat = nextBankBoat(rt);
      return boat ? boatApproach(rt, boat) : F.boatWay;
    }, '舟へ回る岸の道', { guideAlways: true });
    // 敵の現在地でなく、番兵と出会う岸の持ち場へ案内する。
    rt.marker('bank-fight', { x: -48, z: -16 }, '味方と舟の番を退けよ', { guideAlways: true });
    const task = rt.obj('main', '千代川の兵糧舟二艘に火をかけよ', 'main', true);
    tottoriSignal(rt, task, 'sig_kakari', '法螺貝と早打ち：舟の番へ', F.hide.center());
    // 夜の見通しを待たず、既存の番兵を川岸の組へ寄せる。
    F.guard.fire = true;
    // 12/11 クラウド（kaito_play_1211 の15）：次の段の俵の列（人足と護衛）は、舟を焼いた後に本人の目の前へ急に立てず、今のうちに川上の岸へ並べておく（tottori/nida.js prep）
    try { nidaPrep(rt, K15); } catch (e) { console.warn('俵の列の先置き', e); }
    F.guard.march = true; F.guard.colW = 3; F.guard.order = 'path';
    F.guard.path = [[-48, -16], [-42, -4]]; F.guard.pathIdx = 0;
    F.guard.onArrive = (g) => { g.march = false; g.order = 'hold'; g.focus = null; };
    // 夜の見通しの外でも、川岸の平地を通って番兵へ寄せる。
    F.hide.march = true; F.hide.colW = 3; F.hide.order = 'path';
    F.hide.path = [[-38, 10], [-42, -4], [-48, -16]]; F.hide.pathIdx = 0;
    F.hide.onArrive = (g) => { g.march = false; g.order = 'hold'; g.focus = null; };
    rt.marker('guard', centerOf(F.guard), '舟の番', { red: true, group: F.guard });
    // 11/4 p100：岸の作り物の押し合い（addClash）と川上の軽い列（addDistantArmy）は、歩いて近づくと消える見せかけなのでやめた（kaito AP9・AF・AV4）。
    //   岸で戦うのは本物の舟の番と川上の番だけ。
    F.bankClashes = [];
    F.upHost = null;
    // 11/2 点付け（鳥取76：暗くて見えない・敵の大軍）：夜の川上の列は月だけでは黒く沈み、大軍と読めなかった。
    //   舟から米を揚げる毛利の人数は松明で手元を照らす（陸揚げの間だけ）。松明は本物の川上の舟の番（-54, -58）の脇を照らす。
    F.upTorches = [];
    for (let i = 0; i < 6; i++) {
      const x = -50 + (i % 2 ? 7 : -7), z = -58 - i * 4;
      F.upTorches.push(rt.world.addFire(x, z, { torch: true, h: 1.6, size: 0.55, smoke: false, nightOnly: true, lightRadius: 12, lightColor: 0xffa060, lightStrength: 1.4, lightDecay: 0 }));
    }
    rt.after(12, () => {
      if (F.step !== 1 || F.ending || gone(F.guard2)) return;
      // 夜の見通しに頼って待たず、岸の通れる道を隊で寄せる。
      F.guard2.march = true; F.guard2.colW = 3; F.guard2.order = 'path';
      F.guard2.path = [[-56, -50], [-56, -34], [-48, -24], [-42, -4]]; F.guard2.pathIdx = 0;
      F.guard2.onArrive = (g) => { g.march = false; g.formation = 'yari'; g.yariRanks = 3; g.order = 'hold'; g.focus = null; g.aggro = 12; };
      rt.marker('guard2', centerOf(F.guard2), '川上から来る舟の番', { red: true, group: F.guard2 });
      rt.say('足軽', '川上から舟の番が来たぞ！', 3);
    });
    for (const b of F.boats) {
      b.name = b.i === 0 ? '川下の兵糧舟' : '川上の兵糧舟';
      rt.marker('b' + b.i, b, b.name, { h: 2, guideAlways: true });
      // 12/26 10:55 UTC クラウド 鳥取の持ち主（act bot 1036 の三本とも、舟の印から三・一m 前後の水際（歩けない川の縁）で七十〜八十秒止まった。
      //   上の舟 (-52,-8) は北東の (-49,-9)、下の舟 (-54,-30) は南東の (-52,-32)・(-53,-33)＝岸の縁が印から三m より外へ曲がる側から寄ると、
      //   人も札が出ない）：長押しの札の間合いを三・六m に。?k1226tr=0 で前の三m
      //   11:15 UTC 同じ回の続き（POSLOG_X：三・一七m で止まった時の一番近い札は落ちた鉄砲 pickgun＝舟の札が拾い物の札に隠れて、人も火をかけられない）：舟の札を先に出す（prio 3）
      rt.addInteract('b' + b.i, { x: b.x, z: b.z }, b.name + 'に火をかける', () => this.burn(rt, b), { r: /[?&]k1226tr=0(&|$)/.test(globalThis.location?.search || '') ? 3 : 3.6, hold: 2, prio: /[?&]k1226tr=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 3 });
    }
    // 舟への放火は本人の長押しで果たす。時間だけで二艘を焼き、次の夜へ進めない。
  },
  burn(rt, b) {
    const F = rt.flags;
    if (b.burnt || F.step !== 1 || F.ending || rt.over || !rt.player.u.alive) return;
    b.burnt = true;
    rt.uninteract('b' + b.i); rt.unmark('b' + b.i);
    // 船べりの灯りを燃える荷へ替え、同じ舟が点光源の枠を二つ使わない。
    rt.world.removeFire(b.lamp); b.lamp = null;
    rt.world.addFire(b.m.position.x, b.z, { size: B5 ? 4.6 : 3.2, smoke: B5, blackSmoke: B5, lightRadius: 28, lightColor: 0xff8a3a, lightStrength: 2.8, lightDecay: 0, waterReflection: true, h: b.m.position.y - rt.world.heightAt(b.m.position.x, b.z) }); rt.world.addSmokeColumn(b.m.position.x, b.m.position.y + 3, b.z, { size: 2.4 });
    F.burnt++; F.burntT = rt.t;
    // 放火の順にかかわらず、手柄が荷の搬入を止めたことを一度ずつ返す。
    rt.say('組頭', F.burnt === 1 ? '一艘は燃えた。味方と残る舟へ進め'
      : '二艘とも燃えた。追わず岸を守れ。退き太鼓で戻るぞ', 4);
    battleEvent(rt, EVENT_FIRE_START, b, null, 1, false, '毛利の兵糧舟が燃え始めた');
    const label = b.name + 'を焼いた';
    rt.award((t) => t.side.push(label), label);
    if (F.burnt >= 2) rt.obj('main', '千代川の兵糧舟二艘に火をかけよ', 'main', true);
    else {
      rt.obj('main', '千代川の兵糧舟二艘に火をかけよ', 'main', true);
      // 最初の舟の前で味方を止めない。残る舟の東の岸道を、既存の組で歩いて進む。
      // 番兵の列を横切らず、最後は舟から十歩以内の支えの位置へ着ける。
      const next = F.boats.find((boat) => !boat.burnt), g = F.hide;
      if (next && !groupGone(g)) {
        const c = g.center();
        g.focus = null; g.march = true; g.colW = 3; g.order = 'path';
        g.path = [[-38, Math.max(-62, Math.min(-8, c.z))], [-38, next.z], [next.x + 7, next.z]];
        g.pathIdx = 0;
        g.anchor.x = next.x + 7; g.anchor.z = next.z;
      }
    }
  },

  // 本人が舟を焼き、護衛を退けて次の日へ進む。
  midA(rt) {
    const F = rt.flags;
    if (F.step !== 1) return;
    F.step = 1.5; F.stepT = rt.t; rt.setPhase('return');
    for (const C of F.bankClashes || []) C.rout?.('B', { hideAfter: 30, from: 0 });
    F.bankClashes = null;
    if (F.upHost) F.upHost.visible = false;
    for (const f of F.upTorches || []) if (f) rt.world.removeFire(f);
    F.upTorches = null;
    const p = rt.player.u.pos;
    F.returnIndex = p.x >= 4 && p.z >= 4 ? 3 : p.x >= -32 ? 2 : p.z >= -8 ? 1 : 0;
    rt.unmark('guard'); rt.unmark('guard2'); rt.unmark('bank-road'); rt.unmark('bank-fight'); rt.unmark('bank-approach');
    const task = rt.obj('main', '柵の口で城兵を食い止めよ', 'main', true);   // 11/18：済んだ舟の札へ戻さない
    tottoriSignal(rt, task, 'sig_nobiki', '退き太鼓：追わず退け', F.hide.center());
    F.hide.focus = null; F.hide.noRout = false;
    rt.say('組頭', '退き太鼓じゃ。敵は追うな。岸沿いに柵の口へ戻れ', 4);
    // 11/4 p100：岸道を歩いて柵へ戻るだけの間はやめる（kaito AT10「無駄に歩かせない」）。
    //   燃える舟を少し見せてから幾日か後の夜へ飛び、柵の口で城兵を迎える。時が飛ぶので真ん中に次の目標を出す（AT7・sortie の札）。
    rt.after(3.5, () => {
      if (F.step !== 1.5 || F.ending || rt.over || !rt.player.u.alive) return;
      rt.scene.visible = false;
      // 11/6 kaito の目：柵の段の始めに自分一人が山肌を向いて立ち、味方も柵も画面に無かった。
      //   組は柵の口の内に槍をそろえ、自分はその右後ろ（口の両脇の柵と組の背が見える所）から始める。
      placeGroup(rt, F.hide, GATE.x - 2, FENCE_Z + 7);
      F.hide.retreatOnly = false; F.hide.facing = Math.PI;
      const toGate = () => moveOrAsk(rt, GATE.x + 6, FENCE_Z + 14, Math.PI, '柵の口へ進む'); // 足元の行き先と前の印を重ねない。
      if (!B5) toGate();   // K1756-98（b5「画面が真っ暗で釦だけ」）：釦は場面が戻ってから出す
      F.returnIndex = RETURN_ROAD.length - 1;
      F.day = 13; F.sortieReady = true;
      this.sortie(rt);
      rt.after(0.5, () => { rt.scene.visible = true; if (B5 && !rt.over && !F.ending && rt.player.u.alive) toGate(); });
    });
  },
  midB(rt) {
    const F = rt.flags;
    if (F.step !== 2) return;
    F.step = 2.5; F.stepT = rt.t; rt.setPhase('env-wait');
    F.gateBar.opened = false;
    swingLeaves(F.gateDoor, () => 0);   // K453：一コマで跳ねず振って閉める
    for (let i = 1; i <= 3; i++) rt.unmark('s' + i);
    rt.award((t) => t.side.push('柵の口を守った'), '柵の口を守った');
    rt.obj('main', '柵の口で城兵を食い止めよ', 'main', true);
    rt.objProgress('main', '城兵は退いた。追わず、柵の口に立て');
    rt.banner('城兵が退いた', '追わずに柵の口を守れ');
    rt.after(1.5, () => { if (F.step === 2.5 && !F.ending && !rt.over) rt.say('組頭', '追うな。柵の口で使いを待て', 4); });   // 11/17 クラウドこ：印に着いて6秒何も起きない件
    rt.after(4, () => { if (F.step === 2.5 && !F.ending && !rt.over) this.envoy(rt); });
  },

  // ② 打って出た城兵を止める
  sortie(rt) {
    const F = rt.flags;
    if (F.step >= 2 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 2; F.stepT = rt.t; F.ak0 = F.ak || 0; F.ek0 = F.ek || 0; F.holdT = 0; F.sallyPressAt = rt.t + 12;
    this.siegeScene(rt, '幾日か後の夜討ち', '飢えた城兵が打って出た。柵の口を守れ');
    rt.world.setRainTarget?.(0); rt.world.rainLevel = 0;   // 幾日か後の夜。舟の夜の小雨は上がっている（12/05）
    // 11/6 kaito の目（四6・二3）：九月末の夜なのに、柵の段は昼の曇り空に見えた。柵から北の城道を見ると、月（北東の高み）を正面に
    //   見上げる形で、月に照らされた山肌と雲が白く光っていた。夜の月は南（柵の後ろ）の低い所へ移し、城道の山肌は月の陰に沈める。
    applyLook(rt, FENCE_NIGHT);
    rt.world.lookDark = true;
    rt.world.mountU.hazeCol.value.copy(rt.world.scene.fog.color);
    // 11/18 クラウド持ち主：柵の組（z24）も鉄砲組（z29）も本人の守り場（z20）の後ろに立ち、本人が一人で柵の口の前に出て見えた
    //   （連絡帳1686 の200秒の写真で、本人と武将一人だけ）。夜討ちの場面替えで、槍の列を柵の内の六歩へ出し、本人をその二列目に。鉄砲はその後ろのまま。
    if (F.hachi && !F.hachi.routed) placeGroup(rt, F.hachi, 10, FENCE_Z + 6);
    // 12/05 18:20 クラウド鳥取の持ち主（写真 330秒・描かずの数え）：口から入った飢えた城兵に、柵の組（蜂須賀・十五人）が三十秒で九人討たれ、
    //   330秒には札が「羽柴の柵の組 0」になった。要件書は「動きが遅く・士気が低く・疲れて」いる寄せ。柵の内で待ち構えた組は刃を受けにくくする（数は減らさない）。
    if (F.hachi) F.hachi.defMult = Math.max(F.hachi.defMult || 1, 2.6);
    if (K1220SALLY) for (const g of F.sallies) g.npcTakeMult = 0.35;
    rt.setPhase('sortie');
    // 帰還の一点を指し続けず、味方と構える持ち場として案内する。
    rt.marker('return', () => returnWay(rt), '柵の内の守り場', {
      h: 0.3, guideArea: 'guard', guideRadius: 8,
      waitGuide: () => F.sallies.every((g) => gone(g) || g.routed || g.ttRetreat || g.ttReturned)
        ? '城兵は退いている。追わず、柵の口を守れ' : '坂の方を向き、味方と柵を守れ',
    });
    rt.unmark('guard'); rt.unmark('guard2'); rt.unmark('bank-road'); rt.unmark('bank-fight'); rt.unmark('bank-approach');
    for (const q of [F.guard, F.guard2]) if (q && !gone(q)) q.morale = Math.min(q.morale, 15);
    const task = rt.obj('main', '柵の口で城兵を食い止めよ', 'main', true);
    tottoriSignal(rt, task, 'horagai', '法螺貝：柵の口を守れ', { x: GATE.x, z: FENCE_Z + 8 }, 0.6);
    rt.say('組頭', '柵の口を守れ。城へ退く者は追うな', 4);
    F.sallies.forEach((g, i) => {
      // 飢えは足・息・気力へ反映する。得物の威力を一律に半分にしない。
      campWear(g, 60, 50);
      // 10/31 三組を十二秒おきに一組ずつ出さない。三組が一斉に木戸を出て、坂の折れに前後して並び、一つの群れで柵へ押し寄せる。
      // 足軽の声だけは元の刻みのまま。
      rt.after(i * 12, () => {
        if (F.step !== 2 || F.ending || gone(g)) return;
        rt.say('足軽', i === 0 ? '坂から城兵が出て来たぞ！'
          : i === 1 ? '坂に次の槍組じゃ！　柵の口を固めよ！' : 'まだ城兵が来るぞ！　味方の列を離れるな！', 3);
      });
      rt.after(0, () => {
        if (F.step !== 2 || F.ending || gone(g)) return;
        F.gateBar.opened = true; F.gateDoor.userData.open();
        // 通常の行軍形へ替えると道に沿う縦隊が外れる。山道では二列の縦隊を保つ。
        g.ttOut = true; g.march = false; g.marching = false; g.formation = 'column'; g.order = 'path'; g.pathIdx = 0;
        // 11/18 クラウド持ち主（写真⑥の②「柵の外の城兵の群れの厚みが写らない」）：麓の最後の一筋（柵の外・平ら）は二列の細い縦隊でなく、
        //   三列の詰まった塊で寄せる（十一人で四段ほど）。三組が四・十二・二十歩に続き、口の前に一つの厚い群れが見える。退く坂道では二列へ戻す。
        g.colW = 3;
        // 11/5 描いて遊んで：飢えた城兵は鉄砲の一斉射で柵に着く前に崩れ、柵の口で槍を合わせる間が二十秒余りしかなかった。
        //   死に物狂いの寄せ（史実：柵へ殺到した）は柵で戦ってから退く。退く時（ttRetreat）に崩れを戻す。
        g.noRout = true;
        const road = CASTLE_ROADS[0].slice().reverse();
        // 11/18 クラウド持ち主：道の一番下の折れ（42,6）から柵の内の登り口（10,20）へ直に結ぶと、東の柵（x20〜70）を斜めに横切り、
        //   三組とも柵に当たって（29,12）に溜まった（本人の守る口の前に城兵が来ず、柵越しに押し合って6m 跳ぶ）。柵の外の口の前（13,7）を通す。
        g.path = [[GATE.x, GATE.z - 4], ...road.filter((p) => p[1] > GATE.z && p[1] <= FENCE_Z), [GATE.x + 3, FENCE_Z - 5], [GATE.x, FENCE_Z + 10]];
        g.ttIngress = [[SALLY_SEATS[i].x, SALLY_SEATS[i].z], ...g.path];
        // 幾日か後の夜。城兵は闇にまぎれて坂の下まで降りてから見つかる。
        // 長い九十九折りを歩き切るのを待たせず、柵の手前の最後の折れから三つの波で寄せる。
        // 11/6：前は柵から四十歩の折れ（一つの折れが六十歩余り）から歩かせ、一組目が柵に着くまで九十秒、
        //   三組目は着かないまま終わった（描いて遊んで、柵の口で二分近く敵が見えなかった。kaito 九2）。
        //   一組目は最後の折れの角から、二・三組目はその前の折れの途中から。二十〜四十五秒で三組とも柵に懸かる。
        const k = g.path.findIndex((q) => q[1] > FENCE_Z - 10);
        if (k > 0) {
          // 11/5 描いて遊んで：二・三組目は前の折れの途中（柵から六十歩余り）から歩き、柵に着く前に退いて、柵の口で戦いにならなかった。
          //   一組目は最後の折れの柵寄り、二組目はその角、三組目は角の手前から。十〜三十秒で三組とも柵の口へ懸かる。
          const last = g.path[k + 1] || g.path[k];
          // 11/18 クラウド持ち主（写真⑥）：一組目は（33,6）・三組目は西の折れから東の角（42,6）へ一度戻ってから口へ来て、出撃から三十秒
          //   本人（口の内・北を向く）の目に城兵が入らなかった。一組目を口の前から十一歩（24,7）、二組目を（33,6）、三組目を角に置き、三組とも口へ真っすぐ寄せる。
          // 11/18 クラウド持ち主（写真の後）：それでも三十秒、本人の目に城兵が入らなかった。三組とも最後の折れ（42,6）→口の前（13,7）の上に、
          //   口から四・十二・二十歩（17,7）（25,6）（33,6）に置く。一組目は出撃の五秒内に口へ懸かり、本人の前に見える。
          const [a, c, f, idx] = [[g.path[k], last, 0.86, k + 1], [g.path[k], last, 0.6, k + 1], [g.path[k], last, 0.3, k + 1]][i] || [g.path[k], last, 0.3, k + 1];
          const W = rt.world, tx = a[0] + (c[0] - a[0]) * f, tz = a[1] + (c[1] - a[1]) * f;
          g.anchor.x = tx; g.anchor.z = tz; g.pathIdx = Math.min(idx, g.path.length - 1);
          const next = g.path[g.pathIdx];
          g._face = g.facing = Math.atan2(next[0] - tx, next[1] - tz);
          // 木戸内の横ずれをそのまま移さず、後列も九十九折りの道上から歩き出す。
          g._slotFit = null; g._routeCols = 0;
          // 討死の途中・転倒・深手の者を、日が変わる時に柵へ運び直さない。
          for (const u of g.units) if (!outOfFight(u)) {
            const at = g.slotPos(u.slot, g.initial);
            u.pos.x = at.x; u.pos.z = at.z; u.pos.y = W.heightAt(at.x, at.z); u.moveTo = null; u.target = null;
          }
        }
        // 両端の組は柵へ着いたら本人を目がけて押す。
        g.onArrive = (q) => { q.march = false; q.formation = 'yari'; q.width = 3; q.yariRanks = 4; q.order = 'attack'; q.seekRange = 24; if (i !== 1 && rt.player.u.alive) q.focus = rt.player.u; };
        if (i === 0) rt.army.play('eshout', g.center(), 0.7);
        rt.marker('s' + (i + 1), centerOf(g), '打って出た城兵', { red: true, group: g });
      });
    });
    // 川岸の組は口を通って戻る。左右の柵を横切る直線の命令へ戻さない。
    F.hide.onArrive = (g) => { g.order = 'hold'; g.aggro = 12; g.retreatOnly = false; };
    rt.after(5, () => { if (F.step === 2 && !F.ending) rt.say('組頭', '鉄砲組、敵を柵まで引きつけよ。槍組は列を保て', 4); });
    // 『信長公記』：柵際へ寄って助けを乞い叫ぶ城の者がいた。飢えた寄せの声を一度だけ。
    rt.after(16, () => { if (F.step === 2 && !F.ending) rt.say('足軽', '柵の外で、食い物をくれと叫んでおる……', 4); });
    volleyAt(rt, { guns: () => [F.tgun], foes: () => F.sallies.filter(g => !g.ttRetreat), who: '組頭', near: 20, drop: 0, max: 50,
      say: '放て！　槍組、持ち場を崩すな！', line: '鉄砲の煙の後ろで、槍の列を保て' });
  },

  // 十二秒ごとに既存の城兵へ下知。坂の道順を残し、柵の口の味方へ寄せる。
  pressSallies(rt) {
    const F = rt.flags;
    F.sallyPressAt = rt.t + 12;
    let pressing = false;
    for (const g of F.sallies) {
      if (!g.ttOut || g.ttRetreat || g.ttReturned || g.routed || gone(g)) continue;
      const from = g.ttPressFrom || (g.ttPressFrom = { x: 0, y: 0, z: 0 });
      from.x = g.anchor.x; from.z = g.anchor.z; from.y = rt.world.heightAt(from.x, from.z);
      if (g.order === 'path') {
        // 折れで十二秒動かない組（前の組の背に詰まる・切岸の角で止まる）は、その場から柵の口へ懸かる。
        //   坂に立ったまま終わらせない（11/6 描いて遊んで、三組目が七十秒止まって柵に来なかった）。
        const last = g.ttLastAt, moved = !last || Math.hypot(g.anchor.x - last.x, g.anchor.z - last.z) > 1.5;
        g.ttLastAt = { x: g.anchor.x, z: g.anchor.z };
        if (!moved && g.onArrive && Math.hypot(g.anchor.x - GATE.x, g.anchor.z - FENCE_Z) < 48) {
          const arrive = g.onArrive; g.onArrive = null; arrive(g); pressing = true;
        }
      }
      if (g.order === 'path') {
        const at = Math.min(g.pathIdx, g.path.length - 1), goal = g.path[at];
        let front = false;
        for (const u of g.units) if (!outOfFight(u) &&
            Math.hypot(u.pos.x - goal[0], u.pos.z - goal[1]) < 6) { front = true; break; }
        // 先頭が折れに着いたら次へ。後列待ちで長く止めず、壁や坂は飛び越さない。
        // 12/25 22:45 UTC クラウド 鳥取の持ち主（18:10 の【未】(c)：口の道へ戻した組（_ttGateT）が、先頭は折れ (13,7) の六m 内なのに組の芯が三m 内に入らず、口の外で五十秒 path のまま立った）：
        //   口の道へ戻した組だけは、先頭が折れの六m 内に着けば芯を待たず次の折れへ（壁と坂の確かめは同じ）。?k1225gf=0 で前
        if (!front || (Math.hypot(g.anchor.x - goal[0], g.anchor.z - goal[1]) >= 3 && !(K1225GF && g._ttGateT))) continue;
        const next = g.path[at + 1];
        if (next) {
          const to = g.ttPressPoint || (g.ttPressPoint = { x: 0, y: 0, z: 0 });
          to.x = next[0]; to.z = next[1]; to.y = rt.world.heightAt(to.x, to.z);
          if (rt.army.wallBetween(from, -1, to) || rt.army.terrainBlocks(from, to)) continue;
          g.pathIdx = at + 1; pressing = true;
        } else if (g.onArrive) {
          const arrive = g.onArrive; g.onArrive = null; arrive(g); pressing = true;
        }
      }
      if (g.order !== 'attack') continue;
      let foe = null, distance = Infinity;
      for (const u of rt.army.units) {
        if (u.team === g.team || outOfFight(u) || u.campProtected ||
            Math.hypot(u.pos.x - GATE.x, u.pos.z - FENCE_Z) > 24) continue;
        const d = Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z);
        if (d < distance && !rt.army.wallBetween(from, -1, u.pos) && !rt.army.terrainBlocks(from, u.pos)) {
          foe = u; distance = d;
        }
      }
      // 12/25 04:50 UTC クラウド 鳥取の持ち主（act bot 0123 の二秒の跡・段4）：寄せの組が柵の口を通らず木戸の東の柵の外 (15〜26,5〜9) に溜まり、
      //   柵の内の本人へ真っ直ぐ寄って柵に当たり、刃が届かないまま時の決めで退いていた。組の真ん中が柵の外で口（x 4〜16）から外れ、
      //   狙う相手が柵の内なら、口の外 (13,7) → 口の内 (10,20) の道へ戻し、口を抜けてから攻めに戻す。?k1225gt=0 で前
      if (foe && !G1225GT_OFF && foe.pos.z > FENCE_Z + 1 && !(g._ttGateT > rt.t - 20)) {
        const c = g.center?.() || g.anchor;
        if (c.z < FENCE_Z - 1 && (c.x > GATE.x + 6 || c.x < GATE.x - 6)) {
          g._ttGateT = rt.t; g.focus = null; g.order = 'path'; g.formation = 'column'; g.colW = 3;
          g.path = [[GATE.x + 3, FENCE_Z - 5], [GATE.x, FENCE_Z + 8]]; g.pathIdx = 0;
          g.onArrive = (q) => { q.formation = 'yari'; q.width = 3; q.yariRanks = 4; q.order = 'attack'; q.seekRange = 24; if (rt.player.u.alive) q.focus = rt.player.u; };
          for (const u of g.units) if (!outOfFight(u)) { u.target = null; u.aiT = 0; }
          pressing = true; continue;
        }
      }
      g.focus = foe;
      if (foe) {
        g.seekRange = 24; pressing = true;
        for (const u of g.units) if (!outOfFight(u) && !u.target) u.aiT = 0;
      }
    }
    if (pressing) rt.bark('また城兵が来るぞ。味方と槍をそろえよ');
  },

  // ③ 開城の使いを供する
  envoy(rt) {
    const F = rt.flags;
    if (F.step >= 3 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 3; F.stepT = rt.t;
    // 二十五日の朝には城内で自害している。山上の本陣にも生きた経家を残さず、討ち取りの手柄にはしない。
    const castleLord = F.ehon?.general;
    if (castleLord && !castleLord.gone) rt.army.despawn(castleLord);
    // 停戦後に「強い突き」の札を残さず、使いへの案内へ譲る。
    rt.hintQ.length = 0;
    clearTimeout(rt.hud.hintDefer); clearTimeout(rt.hud.hintTimer);
    rt.hud.hintCur = null; rt.hud.drawCard();
    rt.unmark('return');
    rt.setPhase('envoy');
    for (let i = 1; i <= 3; i++) rt.unmark('s' + i);
    // 助命の許しは十月の事。九月末の夜の柵では言わず、ひと月の後の朝に使いが言う。
    // 和議の返事が届いてから停戦する。城の守りを突然消さない。
    for (const g of rt.army.groups) {
      // 途中再開で渇えの段を通らなくても、夜討ちの経路と到着処理を開城へ持ち越さない。
      g.order = 'hold'; g.aggro = 0; g.seekRange = 0; g.fire = false;
      g.path = null; g.pathIdx = 0; g.onArrive = null; g.focus = null;
      g.routed = false; g.ttRetreat = false; g.retreatOnly = false; g.noRout = true;
      g.march = false; g.marching = false;
      for (const u of g.units) {
        u.target = null; u.atk = null; u.swing = null; u.watch = null; u.moveTo = null;
        u.charging = false; u.noTarget = true; u.dmg = 0;
        if (u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound) u.fleeing = false;
      }
    }
    // 11/6 kaito の目：木戸に着くと毛利の侍が一人刀を振るだけで、城兵も見えず開城の場に見えなかった。
    //   生き残った飢えた城兵は木戸の内に二列で並び、使いを迎える（槍を引いた開城の形）。
    F.sallies.forEach((g, i) => {
      // 停戦で全員 noTarget になった後なので、交戦用の gone では生存者まで除かれる。
      if (!g.units.some((u) => u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound)) return;
      g.routed = false; g.ttRetreat = false; g.noAI = true; g.order = 'hold'; g.formation = 'line'; g.width = 4;
      g.anchor.x = GATE.x + (i === 1 ? 5 : i === 2 ? -5 : 0); g.anchor.z = GATE.z - (i === 0 ? 14 : 8);
      g._face = g.facing = 0; g._slotFit = null; g._routeCols = 0;
      for (const u of g.units) if (u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound) {
        const at = g.slotPos(u.slot, g.initial);
        u.fleeing = false; u.pos.x = at.x; u.pos.z = at.z; u.pos.y = rt.world.heightAt(at.x, at.z); u.moveTo = null; u.heading = 0;
      }
    });
    applyLook(rt, DAWN);
    if (F.farFires) F.farFires.visible = false; // 朝の囲みは篝火でなく、陣と旗で見える
    rt.world.lookDark = false;
    // 1/2 文句の束11 鳥取29「ひと月後の朝がいきなり真昼」：一秒で並の朝（日の強さ 2.2）へ飛ばさず、明け方の低い日から一分かけて朝へ移ろう。?k0102ta=0 で前
    if (K0102TA) rt.after(1, () => { const W = rt.world; if (W.timeKey === 'morning' && !W.fade) W.fade = { from: W.currentLook(), to: W.lookOf('morning'), fromNight: 0, fromDusk: 0, t: 0, dur: 60, env: 0 }; });
    else rt.after(1, () => rt.world.setTime('morning'));
    // 日送りや戦功で、経家の自害と城内の助命という史実の結末を変えない。
    F.terms = '城将自害・残る城兵助命';
    this.siegeScene(rt, '十月二十五日　開城の朝', F.hungerDone
      ? '槍を収め、秀吉方の使いと木戸へ' : 'ひと月後。槍を収め、秀吉方の使いと木戸へ');
    // 坂の上の折れから供をして十数秒で木戸に着くので、使いの言葉は着く前に（10→5秒）
    rt.after(5, () => { if (F.step === 3 && !F.ending && !rt.over)
      rt.say('使いの侍', '殿は経家殿の願いを認めた。城を受け取りに行くぞ。続け', 5); });
    rt.obj('main', '開城の使いを城の木戸まで守れ', 'main', true);
    rt.objProgress('main', F.hungerDone ? '開城の朝。使いを守り、城の木戸へ' : 'ひと月後の朝。使いを守り、城の木戸へ');
    battleEvent(rt, EVENT_MESSENGER, GATE, null, 0, true, '秀吉方の使いが城を受け取りに向かう');
    const g = F.env;
    if (g.units[0] && F.envName) g.units[0].name = F.envName;
    // 使いは斬り合いの対象外だが、護送の到着では本人と人足の歩みを待つ。
    g.arriveNoncombat = true;
    // 待つ時も道に沿う縦隊を保つ。hold に替えると後列の持ち場が切岸へ直線で伸びる。
    // 11/18 クラウド持ち主：通しで8分半（4〜7分を越える）。坂の歩みを 1.6→1.9m/秒に（並の歩きのまま・走らせない）。
    g.noRun = true; g.speed = ENV_SPEED; F.envWaiting = false;
    g.order = 'path'; g.path = [[GATE.x, FENCE_Z + 8], ...CASTLE_ROADS[0].slice(1), [GATE.x, GATE.z + 6]]; g.pathIdx = 0;
    F.envLengths = [0];
    for (let i = 1; i < g.path.length; i++) F.envLengths.push(F.envLengths[i - 1] + Math.hypot(g.path[i][0] - g.path[i - 1][0], g.path[i][1] - g.path[i - 1][1]));
    F.envWay = { x: 0, z: 0 }; F.envGuide = { x: 0, z: 0 }; F.envRoad = {}; F.envPlayerRoad = {};
    // 返答の日はひと月の後。使いの列が坂の上の折れまで登った所から供をする。麓の折れを歩き直させない。
    {
      // 11/18 クラウド持ち主 08:55：通しが7分を越える（468秒）。坂の上の折れを一つ上から供をする（5→6・坂の歩き十数秒を削る）
      const k = Math.min(6, g.path.length - 2), W = rt.world;
      // 折れの頂点から始めると、視線の先が次の道でなく山肌になる。
      // 先頭も本人も折り返した先へ置き、同じ道の進む方へ向ける。
      const start = F.envLengths[k] + Math.min(8, (F.envLengths[k + 1] - F.envLengths[k]) / 2);
      const head = escortRoadPoint(F, start, F.envWay), tx = head.x, tz = head.z;
      rt.scene.visible = false;
      let row = 0;
      // 停戦の noTarget は歩ける供にも付く。討死の途中・転倒・深手だけを除き、倒れた場所へ残す。
      for (const u of g.units) if (u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound) {
        const at = escortRoadPoint(F, start - row++ * 1.2, F.envWay);
        u.pos.x = at.x; u.pos.z = at.z; u.pos.y = W.heightAt(at.x, at.z); u.moveTo = null;
      }
      g.anchor.x = tx; g.anchor.z = tz; g.pathIdx = k + 1;
      // 固定の斜めずらしでは折れの切岸へ出る。直前の道の中央で使いの後ろに付く。
      // 供の列（一人 1.2m）の後ろに付く。列の中へ本人を置かない。
      const behind = escortRoadPoint(F, start - row * 1.2 - 2.5, F.envWay);
      const P = rt.player.u, px = behind.x, pz = behind.z;
      const sx = px - P.pos.x, sz = pz - P.pos.z;
      for (const q of rt.squadGroups || []) {
        for (const u of q.units) if (u !== P && u.alive && !u.dying && !u.downed && (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound) { u.pos.x += sx; u.pos.z += sz; u.pos.y = W.heightAt(u.pos.x, u.pos.z); u.moveTo = null; u.warpedOnce = true; }
        if (q.anchor) { q.anchor.x += sx; q.anchor.z += sz; }
      }
      // 11/28 クラウド持ち主：歴史好きの bot が467秒に「本人が一コマで飛んだ 105m」。ひと月の日送り（画面を伏せた幕替え）の一度だけの置き直しなので、本能寺の幕替えと同じく印を立てる
      P.pos.x = px; P.pos.z = pz; P.pos.y = W.heightAt(px, pz); rt.warpOk = true;
      // 日送りの間に遠い麓の視点を引きずらず、使いの方へ向けて始める。
      P.heading = rt.player.yaw = Math.atan2(tx - px, tz - pz);
      bringHorse(rt);   // 降りて待つ馬も使いの列の後ろへ（関所の5）
      rt.player.pitch = -0.12; rt.player.camYawOff = 0; rt.player.camInit = false;
      rt.after(0.5, () => { rt.scene.visible = true; });
    }
    g.onArrive = () => { F.envArrived = true; F.envWaiting = false; g.speed = 0; F.gateBar.opened = true; F.gateDoor.userData.open(); if (!F.ending && !rt.over) rt.say('使いの侍', '木戸が開くぞ。前へ来られよ', 4); };   // 11/18 タ五：使いが門に着いても何も起きない件＝着いた一言
    F.envOnArrive = g.onArrive;   // 12/25 鳥取の係：続けた後に列の onArrive が消えても、着いた所で同じ知らせを出す（k1225ra）
    F.env = g;
    rt.marker('env', () => escortGuide(rt), '使いの侍に続け', {
      group: g, guideAlways: true, guidePerson: () => escortGuidePerson(rt), guideTalk: false,
      guidePersonLabel: '使いの侍を守れ',
    });
    rt.zone('gate', GATE.x, GATE.z + 6, 10);
    rt.zone('env-wait', g.anchor.x, g.anchor.z, 8);
    F.envRing = rt.rings.find((q) => q.userData.id === 'env-wait');
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step !== 3) return;
    // 11/26 クラウドす（K674）：続きの段（oda_more2.js）は木戸の前で条件を満たしてから入る。段が尽きた後は本人が岸や柵へ離れていても締める
    //   （act bot 1175秒：続きの二段が664秒で済んだ後、木戸の前へ戻るまで五百秒「使いを守れ」のまま止まっていた）
    if (F.k652m !== 'done' && (!F.defended || !F.envArrived || rt.distTo(F.env.units[0].pos) > 14 || Math.hypot(rt.player.u.pos.x - GATE.x, rt.player.u.pos.z - GATE.z - 6) > 12)) return;
    // 12/23 04:40 UTC クラウド 鳥取の持ち主（K804「一戦15分くらい」・K780。act bot --mobile 描かず 0422＝368秒で開城・討4・★「斬り合う相手が少なくて退屈」）：
    //   開城の後に逆寄せを重ねない（k780NoEndWave）ので、十二分の物差しより六分早く締まっていた。開城の語りの前に、飢えた城兵の最後の討ち入りとして
    //   共通の逆寄せ（本人が討って進む波・十二分まで）を一度だけ回し、済んだら戦を続けて（k780Resume）この締めへ戻る。出所は続きの段と同じ城道の同じ高さ。?k1223jk=0 で前
    if (K1223JK && !F.ttJikanPre && rt.t < JIKAN.MIN) {
      F.ttJikanPre = true;
      const m0 = rt.tracker.main; rt.tracker.main = true;
      if (jikanHold(rt, { scriptedEnd: true }, 0.5)) { F.ttJikanOn = true; return; }
      rt.tracker.main = m0;
    }
    F.ending = true;
    F.ttEndDeadline = rt.t + 45;
    // 終幕中に戦の更新が止まっても、余韻の後に結果へ進める。
    rt.after(45, () => {
      if (!rt.over && F.ending && !rt._k780j?.wave && rt._k780j?.gap == null) rt.finish({ scriptedEnd: true }, 0.5);
    }, true);
    rt.setPhase('end');
    rt.unmark('env'); rt.unzone('gate'); rt.unzone('env-wait');
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '鳥取城の囲みを守り、開城の使いを供した', pts: 20 }; }, '鳥取城、開く');
    sfx('kane', 0.5);
    rt.banner('鳥取城、開く', '城将は自害。残る城兵と民は助命');
    // 紙：経家は二十五日の朝、山上の城の内で腹を切った（介錯は静間源兵衛）。木戸に生きた経家を立たせない。
    // 城の外の秀吉方には、後に城代となる宮部継潤と官兵衛を。秀吉の「哀れなる義士かな」と開城後の粥の死は史料の言い伝え。
    evPerson(rt, 0, '黒田官兵衛', { x: GATE.x - 4, z: GATE.z + 12 }, Math.PI, { calm: true });
    evPerson(rt, 0, '宮部継潤', { x: GATE.x + 4, z: GATE.z + 12 }, Math.PI, { calm: true, guard: 2 });
    rt.say('伝令', '経家殿は城で腹を切られた。城の者は助ける。木戸を空けよ', 3.5);
    rt.after(3.5, () => { if (!rt.over) rt.say('黒田官兵衛', '殿は経家殿を「哀れなる義士かな」と惜しまれた', 3.5); });
    rt.after(7, () => { if (!rt.over) rt.say('語り', '城を出た者には粥が配られた。急に食べ、多くの者が命を落としたという', 3.5); });
    rt.player.u.invuln = true;
    // 11/28 クラウド 鳥取の持ち主：せっかちな bot で開城の語りが二十五秒「飛ばす」無しで続いた。三秒の後は飛ばして締められる（canSkip）
    F.ttEndSkipAt = rt.t + 3;
    rt.after(10.5, () => {
      if (rt.over || F.ttEndSkipped) return;
      rt.say('語り', '翌年、信忠の軍は信濃へ向かう。次は高遠城の戦', 3.5);
      rt.finish({ scriptedEnd: true }, 3);
    });
  },

  update(rt, dt) {
    const F = rt.flags;
    if (F.k1225Ra) k1225RaHold(rt, F);
    // 12/24 10 UTC クラウドし（天王寺の関所 ✕ 点65 の調べ・描かず 85〜170秒）：全戦共通の全力の下知（all_out.js の前線を張る）が、
    //   山腹の木戸の前 (34,-102) に籠もる『麓の木戸と兵糧の番』十六人を柵の口 (7,19) へ真っ直ぐ歩かせ、九十九折りの城道を外れて
    //   切岸の段（z −38〜−36・−26〜−18 は歩けない急な法面）に引っ掛かり、八十秒余り誰とも斬り合わず山肌に散って立っていた。
    //   兵糧攻めの城兵は昼に柵へ寄せない（紙 tottori_spec_1109：寄せは夜討ちの段の城道を下る組だけ）。本能寺の通りの備と同じ「史実で留まる印」を付け、
    //   全力の下知が触らないように（近くの斬り合い ai.js の aggro はそのまま）。?k1224fs=0 で前
    if (K1224FS && !(F.ttFsAt > rt.t)) {
      F.ttFsAt = rt.t + 1;
      for (const g of rt.army.groups || []) if (g && g.team !== rt.player?.u?.team && g.name === '麓の木戸と兵糧の番' && !g.histStay) {
        g.histStay = true;
        if (g._allOut != null && g.order === 'move') { g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g._allOut = null; }
      }
    }
    // 開城の余韻は戦固有の締めで終える。共通の目標達成判定が途中で逆寄せを始めないようにする。
    if (F.ending) rt.goalsDoneT = 0;
    // 開城後の語りや余韻の予約が途切れても、結果へ進める。
    // 開城後の逆寄せ中は勝ちの印を一時的に外すため、語りの保険で結果を出さない。
    if (F.ttEndDeadline != null && !rt.over && !rt._k780j?.wave && rt._k780j?.gap == null && rt.t >= F.ttEndDeadline) {
      F.ttEndDeadline = rt.t + 5;
      rt.finish({ scriptedEnd: true }, 0.5);
      if (rt.over) return;
    }
    // 太閤ヶ平の坂と栗谷の岸で待つ囲みの備は、遠い兵の押し合いも保つ。
    if (!rt.over && (F.ttSeparateAt == null || rt.t >= F.ttSeparateAt)) {
      F.ttSeparateAt = rt.t + 1;
      for (const g of rt.army.groups) {
        const taikoSeven = g.name === '羽柴の囲み 備 7 二';
        // 12/19 11:05 UTC クラウド 鳥取の持ち主（act bot 0925 の642秒★★：開城の後（end）に『吉川の城兵 西の曲輪 一』十八人が attack・行き先無しのまま
        //   久松山の上 (3,-183) で重なり38組）：開城の余韻は木戸の城兵と城壁の兵だけを坂へ下ろし、布陣の曲輪の城兵は攻めのまま残っていた →
        //   開城の後は、城方の備の attack をその場の構え（刃を収め・重なれば散らす）に（?k1219kj=0 で前）
        if (F.ending && g.order === 'attack' && !g.routed && /^(吉川の城兵|籠った民と城兵)/.test(g.name || '') && !(F.sallies || []).includes(g) && !(F.k15walls || []).includes(g) && !/[?&]k1219kj=0(&|$)/.test(globalThis.location?.search || '')) {
          const c = g.center?.();
          g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g.aggro = 0; g.noRout = true;
          if (c) g.anchor = { x: c.x, z: c.z };
          g._ttStuckSpread = true;
          for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; }
        }
        // 12/12 クラウド 鳥取の持ち主（act bot 0401 の30秒★★・描かず 32秒も同じ）：『羽柴の囲み 備 7 一・二』が画面の外から持ち場 (199,-127) へ歩く間（_fjMoving）、
        //   太閤ヶ平の東の土塁の裾 (194〜206,-141) で止まり、半m 内の重なり 6〜13組のまま立ち続けた。四秒で一m も進まなければ、そこを持ち場にして
        //   下の散らし（備 3 一 と同じ・歩ける同じ高さの空きへ）を掛ける（?k1212b7=0 で前）
        if (/^羽柴の囲み 備 7 [一二]$/.test(g.name) && g.order === 'move' && g._fjMoving && !g.routed && !(typeof location !== 'undefined' && /[?&]k1212b7=0\b/.test(location.search))) {
          const c = g.center?.(), S = g._ttStuck;
          if (c && (!S || Math.hypot(c.x - S.x, c.z - S.z) > 1)) g._ttStuck = { x: c.x, z: c.z, t: rt.t };
          else if (c && rt.t - S.t >= 4) {
            g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
            g.anchor = { x: c.x, z: c.z }; g._ttStuckSpread = true; g._ttStuck = null;
          }
        }
        // 12/12 10:30 クラウド 鳥取の持ち主（act bot --mobile 1008 の30秒★★：『羽柴の囲み 備 4 一』十人が持ち場 (199,-127) へ歩く間、
        //   備 7 と同じ土塁の裾 (213,-149) で止まり重なり12組のまま九十秒）。備 7 と同じ散らし（その場を持ち場）は 0930 で重なり21組に増えた
        //   （土塁に当たる所では組の形の持ち場が塞がれて寄る）。四秒で一m も進まなければ、来た側へ六〜十五m 戻った平らな空き（組の形が入る所）を持ち場に構える（?k1212b4=0 で前）
        // 12/19 05:15 act bot 0507 の401秒★★：『吉川の城兵 木戸の内 二』十人が move・行き先28m のまま (81,-110) で重なり7組 → 布陣の持ち場の歩み（_fjMoving・筋書きの onArrive の無い時）だけ同じ見張り
        // 12/19 05:55 UTC クラウド 鳥取の持ち主（act bot --mobile 0546 の261秒・せっかち 0547 の246秒★★：飢えの段（env-wait）で『羽柴の栗谷の囲み 備 3 二』六人・『吉川経家の本陣』九人が
        //   attack・行き先43〜125m のまま (-25,-28)・(-24,-47) で重なり5組）：囲みの続く段（env-wait）の attack も、四秒動かなければ move と同じ構え直し（?k1219atk=0 で前）
        // 12/26 02:45 UTC クラウド 鳥取の持ち主（台帳 01:20 の【未】②：act bot 0038・0054 の六本に二本、舟焼きの段 181秒に『吉川経家の本陣』が attack・行き先無しで
        //   山上 (-24,-136) の一点に重なる★★）：段を問わず、本陣の旗本が行き先も道も無い attack で二十m 内に敵がいない時も、四秒動かなければ同じ構え直し（?k1226hj=0 で前）
        const hjIdle = K1226HJ && g.order === 'attack' && !g.dest && !g.path && /の本陣$/.test(g.name || '') && !ttFoeNear(rt, g, 20);
        // 12/27 08:50 UTC 同じ持ち主（act bot --mobile 0838 の146秒★★：舟の段（boats）で『吉川経家の本陣』九人が attack・行き先14m のまま (-27,-132) で重なり8組・遠い作り8人）：
        //   山上の経家の本陣は、斬り合っていない attack なら段を問わず同じ構え直し（栗谷の囲みは今までどおり env-wait と逆寄せの間だけ・?k1227eh=0 で前）
        const kuriAtk = K1219KURI && g.order === 'attack' && (rt.phase === 'env-wait' || K1223TTW && rt.flags.ttJikanOn || hjIdle || K1227EH && g.name === '吉川経家の本陣' && !g.units.some((u) => u.alive && (u.atk || u.swing))) && TT_KURI.test(g.name || '') && !/[?&]k1219atk=0(&|$)/.test(globalThis.location?.search || '');
        // 12/23 06:50 同じ持ち主（台帳 05:00 の【未】★★ 562秒 栗谷の囲み 備2 が重なって止まる＝開城の前の逆寄せの間）：逆寄せの間（ttJikanOn）の attack も同じ構え直し（?k1223tw=0 で前）
        const kidoStuck = K1219KURI && (K1219KC ? (K1219FM ? /^(吉川の城兵 |麓の木戸と兵糧の番)/ : /^吉川の城兵 /) : /^吉川の城兵 木戸の内/).test(g.name || '') && (g._fjMoving || g._fjR && !g.onArrive || !g.dest && !g.path && !g.onArrive);   // 12/19 05:58 中学生 0547 の551秒★★：『木戸の内 一』五人が move・行き先無しで (78,-105) に重なり5組 → 行き先の無い move も
        // 12/26 20:10 UTC クラウド 鳥取の持ち主（act bot 1954 の351秒★★：飢えの段（env-wait）で『吉川経家の本陣の備 一』十五人が move・行き先12m のまま
        //   (20,-84) で重なり19組・遠い作り14人）：経家の本陣の備も、筋書きの着き手（onArrive）の無い歩みが四秒で一m 進まなければ、木戸の内と同じ構え直し（下の散らしが掛かる・?k1226bs=0 で前）
        const bsStuck = K1219KURI && g.order === 'move' && !g.onArrive && /^吉川経家の本陣の備/.test(g.name || '') && !/[?&]k1226bs=0(&|$)/.test(globalThis.location?.search || '');
        if ((/^羽柴の囲み 備 [1-68] [一二]$/.test(g.name) || K1219KURI && TT_KURI.test(g.name || '') || kidoStuck || bsStuck) && (g.order === 'move' || kuriAtk) && (g._fjMoving || K1219KURI && TT_KURI.test(g.name || '') || kidoStuck || bsStuck) && !g.routed && !(typeof location !== 'undefined' && /[?&]k1212b4=0\b/.test(location.search))) {
          const c = g.center?.(), S = g._ttStuck;
          if (c && (!S || Math.hypot(c.x - S.x, c.z - S.z) > 1)) g._ttStuck = { x: c.x, z: c.z, t: rt.t };
          else if (c && rt.t - S.t >= 4) {
            const W = rt.world, d = g.dest || g.anchor || c, h0 = W.heightAt(c.x, c.z), u0 = g.units.find((u) => u.alive && !u.gone);
            let bx = c.x - d.x, bz = c.z - d.z; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
            let at = null;
            for (const r of [6, 9, 12, 15]) { for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
              const ca = Math.cos(a), sa = Math.sin(a), x = c.x + (bx * ca - bz * sa) * r, z = c.z + (bz * ca + bx * sa) * r;
              let ok = true;
              for (let k = 0; k < 5 && ok; k++) { const px = x + (k === 1 ? 1.5 : k === 2 ? -1.5 : 0), pz = z + (k === 3 ? 1.5 : k === 4 ? -1.5 : 0);
                if (!W.walkable(px, pz) || Math.abs(W.heightAt(px, pz) - h0) > 3.5 || u0 && rt.army.solidBlocked(u0, px, pz) || rt.army.structs?.length && u0 && rt.army.structNear(u0, px, pz)) ok = false; }
              if (ok && !rt.army.wallBetween(c, -1, { x, z })) { at = { x, z }; break; }
            } if (at) break; }
            g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
            g.anchor = at || { x: c.x, z: c.z }; g._ttStuck = null; g._ttBack = true;
            if (g._fjR) g._fjR = { ...g._fjR, x: g.anchor.x, z: g.anchor.z, _gu: null };   // 持ち場の引き戻し（fujin_place）がまた土塁の向こうへ歩かせないように
          }
        }
        // 12/12 10:25 act bot 1020 の30秒★★：『羽柴の囲み 備 1 二』も行き先無しの move のまま (182,-165) で重なり10組 → 囲みの備は皆、行き先の消えた move をその場の構えに（散らしも掛ける）
        if (!taikoSeven && /^羽柴の囲み 備 [1-68] [一二]$/.test(g.name) && g.order === 'move' && !g.dest && !g.path && !g.routed && !(typeof location !== 'undefined' && /[?&]k1212b4=0\b/.test(location.search))) {
          const c = g.center?.();
          g.order = 'hold'; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g._ttStuckSpread = true;
          if (c) g.anchor = { x: c.x, z: c.z };
        }
        if (taikoSeven && g.order === 'move' && !g.dest && !g.path && !g._fjGo && !g.routed) {
          const c = g.center?.();
          g.order = 'hold'; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
          if (c) g.anchor = { x: c.x, z: c.z };
        }
        // 12/12 10:40 クラウド 鳥取の持ち主（act bot --mobile 1028 の206秒★★：『吉川の城兵 西の曲輪 二』十九人が hold の持ち場 (-38,-116)＝久松山の中腹の狭い曲輪で
        //   組の形の持ち場が切岸に掛かり、半m 内の重なり11組）→ 西の曲輪の城兵も同じ散らし（本人が二十五m より遠い時・二十秒ごとに見直す・?k1212nk=0 で前）
        // 12/12 14:55 クラウド 鳥取の持ち主（act bot 1045 の647秒★★：『籠った民と城兵 東 一』十八人が hold・行き先無しの (53,-151)＝久松山の山上の東で重なり15組）
        //   → 山上の東の籠った民も同じ散らし（本人が二十五m より遠い時・二十秒ごと・?k1212kt=0 で前）
        const ttCastle = (/^吉川の城兵 西の曲輪/.test(g.name || '') && !(typeof location !== 'undefined' && /[?&]k1212nk=0\b/.test(location.search))) ||
          (/^籠った民と城兵 東/.test(g.name || '') && !(typeof location !== 'undefined' && /[?&]k1212kt=0\b/.test(location.search))) ||
          // 12/26 02:20 UTC クラウド 鳥取の持ち主（act bot --mobile 0209-2 の401秒★★：『吉川経家の本陣の備 二』十四人が hold・行き先2m の (-25,-94)＝久松山の中腹で
          //   重なり9組・遠い作り13人）→ 経家の本陣の備も西の曲輪と同じ散らし（本人が二十五m より遠い時・遠い作りの兵だけ・二十秒ごと・?k1226eh=0 で前）
          (/^吉川経家の本陣の備/.test(g.name || '') && !(typeof location !== 'undefined' && /[?&]k1226eh=0\b/.test(location.search)));
        if (ttCastle && g.ttSpread && rt.t - (g._ttSpreadT || 0) > 20) g.ttSpread = false;
        // 12/12 16:40 UTC クラウド 鳥取の持ち主（中学生 bot --mobile 1628 の30秒★★：『羽柴の囲み 備 5 二』二十四人が hold・行き先無しの (207,-108) で重なり14組）：
        //   囲みの備の散らしは一度きりで、散らした後に持ち場へ寄り直すと重なったままだった → 囲みの備も二十秒ごとに見直す（重なり六組以上の時だけ・?k1212b5=0 で前）
        if (g.ttSpread && /^羽柴の囲み 備 [1-8] [一二]$/.test(g.name || '') && rt.t - (g._ttSpreadT || 0) > 20 && !(typeof location !== 'undefined' && /[?&]k1212b5=0\b/.test(location.search))) g.ttSpread = false;
        if (g._ttLaneShift) laneShiftTick(rt, g);
        if (!g._ttLaneOk && g.order === 'hold' && TT_LANE_ON && /^(羽柴の囲み 備 \d|太閤ヶ平の秀吉の旗本)/.test(g.name || '')) clearTaikoLane(rt, g);
        // 12/12 15:15 クラウド 鳥取の持ち主（act bot --mobile 1451 の35秒★★：『羽柴の囲み 備 6 二』十人が hold・行き先無しの (208,-160) で重なり6組・散らし無）
        //   → 太閤ヶ平の囲みの備は皆、hold で一点に重なれば備 3 一 と同じ散らし（本人が六十m より遠い時・一度だけ・?k1212b6=0 で前）
        const taikoHold = /^羽柴の囲み 備 [1-8] [一二]$/.test(g.name || '') && !(typeof location !== 'undefined' && /[?&]k1212b6=0\b/.test(location.search));
        const kuriHold = K1219KURI && g.order === 'hold' && TT_KURI.test(g.name || '');
        if (kuriHold && g.ttSpread && rt.t - (g._ttSpreadT || 0) > 20) g.ttSpread = false;
        if (g.order !== 'hold' || !(taikoHold || kuriHold || taikoSeven || ttCastle || g._ttStuckSpread || g._ttBack || g.name === '羽柴の囲み 備 3 一' || g.name?.startsWith('羽柴秀長・宮部の囲み 備 6') || g.name?.startsWith('羽柴の栗谷の囲み 備 1 二'))) continue;
        // 太閤ヶ平の遠い備が生成時に一点へ重なった時は、歩ける同じ側の空きへ持ち場を分ける。
        // 近くでは飛ばさず、通常の押し合いに任せる。
        if ((g.name === '羽柴の囲み 備 3 一' || taikoHold || kuriHold || g._ttStuckSpread || taikoSeven || ttCastle) && !g.ttSpread && rt.player?.u) {   // 12/12 09:30 act bot 0921 の30秒：備 7 二 十人 重なり 6組（hold・散らし無）→ 備 7 二 も散らす
          const first = g.units.find((u) => u.alive && !u.gone);
          // 12/12 クラウド 鳥取の持ち主（act bot --mobile 0353 の 25秒★★・12/11 の 0243 も同じ）：二十四人が北の土塁の上 (182〜199,-115) に
          //   半m 足らずの一列で並び（重なり 22組）、本人は四十m 余り（太閤ヶ平の幕の内）にいて六十m の見張りに掛からず散らされなかった。
          //   戦の始め三秒（始まりの札の間）は遠さを問わず散らす。重なりは先頭の周りでなく、組の半m 内の組の数で見る（bot_stack.js と同じ）
          const al = g.units.filter((u) => u.alive && !u.gone);
          let close = 0;
          for (let i = 0; i < al.length && close < 6; i++) for (let j = i + 1; j < al.length; j++) {
            const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z;
            if (dx * dx + dz * dz < 0.25) close++;
          }
          if (first && (rt.t < 3 || taikoHold && rt.t < 45 || g._ttStuckSpread || taikoSeven || Math.hypot(first.pos.x - rt.player.u.pos.x, first.pos.z - rt.player.u.pos.z) > (ttCastle ? 25 : 60)) && close >= 6) {
            let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
            const origin = { x: cx / al.length, z: cz / al.length }, h = rt.world.heightAt(origin.x, origin.z);
            let n = 0;
            for (const u of g.units) {
              if (!u.alive || u.gone || !(u.qualityAbstract || kuriHold && u.farSim) || u.fleeing || u.downed || u.climb || u.perch) continue;
              for (let tries = 0; tries < 96; tries++) {
                const i = n++, a = i * 2.39996, r = 0.8 * Math.sqrt(i + 1);
                const x = origin.x + Math.cos(a) * r, z = origin.z + Math.sin(a) * r;
                const at = { x, z };
                if (!rt.world.walkable(x, z) || Math.abs(rt.world.heightAt(x, z) - h) > 2 ||
                    rt.army.solidBlocked(u, x, z) || rt.army.wallBetween(origin, -1, at) ||
                    rt.army.structs?.length && rt.army.structNear(u, x, z)) continue;
                u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z);
                u.moveTo = null; u._farWant = null; u._farPin = null; u.warpedOnce = true;
                break;
              }
            }
            g.ttSpread = true; g._ttSpreadT = rt.t;
          }
        }
        // 離した位置を持ち場にも反映し、次の更新で同じ一点へ戻らないようにする。
        for (const u of g.units) if (u.alive && u.qualityAbstract && !u.fleeing && !u.downed && !u.climb && !u.perch && !(u.pinT > rt.army.time)) rt.army.farSeparate(u, true);
      }
    }
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && (m.group.team === 1 ? gone(m.group) : groupGone(m.group))) rt.unmark(m.id); }
    // 川岸の最後の組は、遠くで思考を省いた兵が行き先を失うと押し合いも止まる。
    // 戦闘中と締めの間、その組だけ歩ける場所で少しずつ重なりを解く。
    if (F.k652m && !rt.over) for (const g of rt.army.groups) {
      if (!g.name?.startsWith('岸の城兵') || g.order !== 'attack') continue;
      for (const u of g.units) if (u.alive && u.qualityAbstract && !u.fleeing && !u.downed && !u.climb && !u.perch && !(u.pinT > rt.army.time)) rt.army.farSeparate(u, false);
    }
    // 12/05 09:20 UTC クラウド 鳥取の持ち主（act bot --mobile 0914 の 541秒★★：締めの間、使いの供の羽柴勢五人が行き先無しの attack のまま (76,-126) で一点に重なった）：
    //   続きの段の援け（b_depth aidNow）は段が尽きても attack のまま残る。締めの間はその場で槍を立てて控える（hold・今いる所を持ち場に）
    if (F.ending || rt.over) for (const g of rt.army.groups) {
      if (g.name !== '使いの供の羽柴勢' || g.order !== 'attack' || !g.count) continue;
      const c = g.center?.(); if (!c) continue;
      g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 8;
    }
    else if (K1219AID && F.step >= 3) for (const g of rt.army.groups) {
      if (g.name !== '使いの供の羽柴勢' || (g.order !== 'attack' && g.order !== 'move') || !g.count) continue;
      const c = g.center?.(); if (!c) continue;
      const lp = g.ttStillP;
      if (!lp || Math.hypot(c.x - lp.x, c.z - lp.z) > 1.5) { g.ttStillP = { x: c.x, z: c.z }; g.ttStillT = rt.t; continue; }
      if (rt.t - g.ttStillT < 4) continue;
      // 近くに敵がいれば hold の持ち場から斬りかかる（aggro 10）。四秒の見張りはまた動いた時から数え直す
      g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 10; g.ttStillP = null;
    }
    if (F.ending || rt.over || !rt.player.u.alive) return;
    const p = rt.player.u.pos;
    // 11/16 iMac n-atsumi（act bot 1080秒で時間切れ：柵の口を守った後の env-wait（段 2.5）が 638秒から終わりまで続き、開城の使い（envoy）が始まらなかった）：
    //   midB の四秒後の呼び出しが外れても、段 2.5 が十秒続けば使いの場面へ進める
    // 11/18 ン三：印に着いて6秒何も起きない件＝着いたら二秒半で使いの場面へ（四秒待たず）
    if (F.step === 2.5 && F.k15stage !== 'hunger' && (rt.t - (F.stepT || 0) > 10 || rt.t - (F.stepT || 0) > 2.5 && rt.distTo(F.hide.center()) <= 14)) this.envoy(rt);
    warnGuns(rt);
    warnTottoriRear(rt);
    ttMobileCap(rt, dt);
    ttFledGone(rt, dt);
    // 11/28 クラウド 鳥取の持ち主：歴史好きの bot で、使いの坂の供の間（五秒の一言の後から門まで四十秒ほど）印に着いても何も起きなかった。
    //   使いの歩みが道の四割・七割半を越えた所で一言ずつ（城の飢えを見せる・字の札は足さない）
    if (F.step === 3 && F.env && !F.envArrived && F.envRoad && F.envRoad.distance > 0 && F.envLengths) {
      const fr = F.envRoad.distance / (F.envLengths[F.envLengths.length - 1] || 1);
      if (fr > 0.4 && !F.ttEnvSay1 && rt.t - (F.stepT || 0) > 11) { F.ttEnvSay1 = true; rt.say('使いの侍', '曲輪の陰に痩せた城兵がおる。槍を向けるな', 4); }
      else if (fr > 0.75 && F.ttEnvSay1 && !F.ttEnvSay2 && rt.t - (F.stepT || 0) > 20) { F.ttEnvSay2 = true; rt.say('足軽', '……城の内から、念仏の声が聞こえる', 3.5); }
      else { F.ttEnvQ ??= rt.t; }
      if (F.ttEnvSay1 && F.ttEnvSay1At == null) F.ttEnvSay1At = F.ttEnvQ = rt.t;
      if (F.ttEnvSay2 && F.ttEnvSay2At == null) F.ttEnvSay2At = F.ttEnvQ = rt.t;
      // 12/05 クラウド持ち主（中学生の bot 478秒：印「使いの侍に続け」に着いて6秒なにも起きない）：使いが本人を待って歩みが止まると、
      //   道の四割・七割半の一言まで届かず黙っていた。本人が使いの十二m 内で七秒だれも口を開かなければ、短い一言を順に（三つまで・字の札は足さない）
      const lead = F.env.units && F.env.units[0];
      const EQ = [['使いの侍', '足もとに気をつけよ。草の根を掘った跡じゃ', 4], ['足軽', '城の者は、骨と皮ばかりじゃ……', 3.5], ['使いの侍', '木戸はもうすぐじゃ。わしから離れるな', 3.5]];
      if (lead && (F.ttEnvQn || 0) < EQ.length && rt.t - F.ttEnvQ > 7 && rt.distTo(lead.pos) <= 12) {
        const q = EQ[F.ttEnvQn = (F.ttEnvQn || 0) + 1, F.ttEnvQn - 1]; F.ttEnvQ = rt.t; rt.say(q[0], q[1], q[2]);
      }
    }
    // 11/18 クラウド持ち主：斬り合いの間、本人の近くの城兵が二人まで本人へ向き直る（tottori/combat.js）。白い布の使者の明け方は除く
    if (F.step >= 1 && !(F.ttDawn && !F.ttDawn.closed)) ttPress(rt);
    if (F.step >= 1 && rt.t >= (F.pressureAt || 0)) {
      // 定時の声も任務札と同じ指示。負傷時の案内には重ねない。
      if (F.step === 2 && (F.outsideHintT > rt.t || F.breachT > 0)) F.pressureSayAt = rt.t + 8;
      const main = rt.objectives.find((o) => o.id === 'main');
      // 舟の番は岸、城兵は柵を守る。本人を遠くまで追う下知で上書きしない。
      pressureTick(rt, F.step, [], F.step === 3 ? [F.env] : F.oda,
        main?.progress || main?.text || '柵の口で、味方と槍をそろえよ');
    }
    F.guideT = (F.guideT || 0) - dt;
    const guide = F.guideT <= 0;
    if (guide) F.guideT = 0.5;
    // 短い待機で飢えまで治さない。既存の疲れた姿・歩みへ半秒ごとに渡す。
    if (guide) for (const g of F.sallies) for (const u of g.units) if (u.alive) u.fat = Math.max(u.fat || 0, 0.7);
    // 開戦の操作後は、合流か短い下知で舟の夜へ。立ち止まっても番兵は来る。
    // 放火・柵の守り・護送の達成は、引き続き本人の働きを待つ。
    if (F.step === 0 && rt.t - F.stepT >= 2 &&
        (rt.distTo(F.hide.center()) <= 8 || rt.t - F.stepT >= 8 && rt.distTo(F.hide.center()) <= 60)) this.dayEvent(rt, '兵糧舟の夜');
    // 11/18 クラウド持ち主 19:50：中学生の bot で舟の段が284秒（通し898秒）。五分の待ちは4〜7分の戦に長すぎるので、
    //   一艘も焼けずに百七十秒、または一艘を焼いて七十五秒で、組の者が残る舟に火を移す。
    if (F.step === 1 && (rt.t - F.stepT > 170 || F.burnt === 1 && rt.t - F.burntT > 75) && F.burnt < 2 && rt.player.u.alive && !F.ending) {
      // 本人が舟のそばで働いている時だけ、近くの味方が放火を助ける。遠くの二艘を時間だけで焼かない。
      for (const boat of F.boats) if (!boat.burnt && Math.hypot(p.x - boat.x, p.z - boat.z) <= 10 &&
          F.hide.units.some((u) => u.alive && !u.dying && !u.downed && !u.gone && !u.woundOut &&
            Math.hypot(u.pos.x - boat.x, u.pos.z - boat.z) <= 12)) {
        boat.burnt = true; F.burnt++; F.burntT = rt.t; rt.uninteract('b' + boat.i); rt.unmark('b' + boat.i);
        try { if (boat.lamp) rt.world.removeFire(boat.lamp); boat.lamp = null; rt.world.addFire(boat.m.position.x, boat.z, { size: 3.2, smoke: false, lightRadius: 28, lightColor: 0xff8a3a, lightStrength: 2.8, lightDecay: 0, waterReflection: true, h: boat.m.position.y - rt.world.heightAt(boat.m.position.x, boat.z) }); rt.world.addSmokeColumn(boat.m.position.x, boat.m.position.y + 3, boat.z, { size: 2.4 }); } catch (e) { /* 火を置けなくても続ける */ }
      }
      if (F.burntT === rt.t) {
        rt.say('組頭', '組の者が舟に火を移した。残る舟も押さえよ', 4);
        if (F.burnt >= 2) rt.obj('main', '千代川の兵糧舟二艘に火をかけよ', 'main', true);
      }
    }
    if (K1225BR && F.step > 1) for (const g of [F.guard, F.guard2]) if (g && !g._brDone) { g.noRout = false; g._brDone = true; }   // 段2 を出たら崩れの止めを外す
    if (F.step === 1) {
      if (K1225BG && K1223BANK) for (const g of [F.guard, F.guard2]) if (g) g.npcTakeMult = Math.hypot(p.x - g.anchor.x, p.z - g.anchor.z) < 22 ? 0.35 : 0.12;
      if (K1225BR) for (const g of [F.guard, F.guard2]) {
        if (!g || g.routed || g._brDone) continue;
        if (g._brT == null) {
          g.noRout = true;
          const c = g.count ? g.center() : g.anchor;
          if (rt.player.u.alive && Math.hypot(p.x - c.x, p.z - c.z) < 10) g._brT = rt.t;
        } else if (rt.t - g._brT >= 15) { g.noRout = false; g._brDone = true; }
      }
      // 舟を逃す刻限を先に知らせ、味方が倒れて放火を助けられない時も戦を終えられる。
      if (!F.boatDeadlineWarned && rt.t - F.stepT >= 240 && F.burnt < 2) {
        F.boatDeadlineWarned = true;
        rt.say('組頭', '舟が出るまであとわずかじゃ。残る舟に火をかけよ', 5);
      }
      if (F.burnt < 2 && rt.canFailMission()) kokugen(rt, 300 - (rt.t - F.stepT));   // 刻限の赤い線（kokugen.js）
      if (rt.t - F.stepT >= 300 && F.burnt < 2 && rt.canFailMission()) { this.lose(rt); return; }
      // 12/05 21:05 UTC クラウド 鳥取の持ち主（act bot 155秒・歴史好き bot 212秒：印「川下の兵糧舟」の十m 内に来ても6秒なにも起きない）：
      //   残る舟の九m 内へ来たら、組頭が今する事を一言（番が舟の四m 内に残れば払えと、空いていれば船べりで火をかけよと）。同じ舟で十五秒おきに二度まで
      for (const boat of F.boats) {
        if (boat.burnt || !rt.player.u.alive || Math.hypot(p.x - boat.x, p.z - boat.z) > 9 || (boat.nearSayN || 0) >= 2 || rt.t - (boat.nearSayT ?? -99) < 15) continue;
        boat.nearSayT = rt.t; boat.nearSayN = (boat.nearSayN || 0) + 1;
        rt.say('組頭', niageAtBoat(rt, boat) ? '荷揚げの者を討ち払ってから火をかけよ' : bankBoatGuarded(rt, boat) ? '舟の番を退けてから火をかけよ' : '番は退いた。船べりで火をかけよ', 3);
      }
      if (K1219NIAGE3) for (const [i, g] of (F.niage || []).entries()) {
        const boat = F.boats[i];
        if (g.ttRise || !boat || groupGone(g) || g.routed || Math.hypot(p.x - boat.x, p.z - boat.z) > 15) continue;
        g.ttRise = true; g.aggro = 14; g.focus = null;
        for (const u of g.units) u._crouch = false;
        rt.say('足軽', '荷揚げの者どもが俵を捨てて懸かってくるぞ！', 3);
      }
      // 11/21 クラウド持ち主（歴史好き bot 115・155秒：舟の番[path]8・川上の舟の番[path]6・川岸の組[path]2 が敵の前で棒立ち）：
      //   号令 path の隊は四〜七歩内の敵にしか構えず、列の遅れを待って止まると敵が十歩先でも立ったままだった。
      //   道の途中でも十六歩内に敵が来たら道を捨てて持ち場に立ち（着いた時と同じ onArrive）、その場で打ち合う
      for (const q of [F.guard, F.guard2, F.hide]) {
        if (!q || groupGone(q) || q.routed || q.order !== 'path' || !rt.army.foeNear(q, 28)) continue;   // 11/28：16→28（歴史好き bot 120秒 舟の番[path]6 が三十五m 内の敵の前で棒立ち）
        const f = q.onArrive; q.onArrive = null; q.path = null; q.march = false; q.order = 'hold'; q.focus = null;
        if (f) f(q);
      }
      // 一艘が燃えて三十秒（一艘も燃えなければ百秒）たっても残る舟の番が張り付いていれば、飢えた番兵は火を見て崩れ、城へ逃げる。
      // 番と味方が舟の前で押し合ったまま、八分の刻を使い切らない（10/27）。
      if ((F.burnt === 1 && rt.t - F.burntT > 30 || F.burnt === 0 && rt.t - F.stepT > 100) && !F.guardBroke && rt.distTo(F.hide.center()) <= 60) {
        F.guardBroke = true;
        for (const g of [F.guard, F.guard2, ...(F.niage || [])]) {
          if (groupGone(g) || g.routed) continue;
          const c = g.center(), dx = CASTLE.x - c.x, dz = CASTLE.z - c.z, L = Math.hypot(dx, dz) || 1;
          g.routed = true; g.order = 'flee'; g.fleeDir = { x: dx / L, z: dz / L }; g.fleeSet = true;
          // 救助待ちや深手の兵は alive のまま。歩ける番だけを退かせる。
          for (const u of g.units) if (u.alive && !(u.hp <= 0) && !u.dying && !u.downed && !u.gone && !u.woundOut && !u.rearWound) {
            u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.charging = false; u.moveTo = null;
          }
        }
      }
      const outside = bankNeedsReturn(rt);
      // 柵の川側では印がまず柵の端を指す。端に着いたら、回り込む道が続くと伝える。
      if (!outside) F.bankCornerSaid = false;
      else if (guide && !F.bankCornerSaid && beyondBankFence(p.x, p.z)) {
        const at = bankEntry(rt);
        if (Math.hypot(p.x - at.x, p.z - at.z) < 8) {
          F.bankCornerSaid = true; F.bankHintAt = rt.t; F.pressureSayAt = rt.t + 8;
          rt.say('組頭', '柵の端を回れ。岸へ戻って舟に向かうぞ', 4);
        }
      }
      if (outside && guide && (F.bankHintAt ?? -99) + 12 <= rt.t) {
        F.bankHintAt = rt.t; F.pressureSayAt = rt.t + 12;
        rt.say('組頭', F.burnt < 2 ? '敵を追うな。岸の道から残る舟へ戻れ'
          : '二艘は燃えた。敵を追わず岸へ戻れ。味方と退き太鼓を待て', 4);
      }
      if (guide) {
        const boat = nextBankBoat(rt);
        const around = boat && boatApproach(rt, boat) !== boat;
        const blocked = boat && rt.army.nearestEnemy(rt.player.u, 8, (o) => bankRouteThreat(rt, o));
        // 退く案内を出す間、任務の補足だけが「舟へ進め」と残らないようにする。
        // 疲れだけでは退かせない（放火の札も疲れでは止めない・fireWorkAllowed）。
        const retreat = tottoriWoundRetreatNeeded(rt) || rt.player.u.mobbed ||
          rt.t < (rt.retreatUntil || 0) || F.retreatMarked;
        // 目標は場所と行いで固定し、岸への帰還と舟の残数は補足に出す。
        const main = rt.objectives.find((o) => o.id === 'main');
        if (main) {
          main.text = '千代川の兵糧舟二艘に火をかけよ';
          // 放火の案内と「番へ懸かれ」の古い合図を重ねない。
          if (retreat || outside || boat || F.burnt >= 2) main.cue = '';
        }
        rt.objProgress('main', retreat ? `焼いた舟 ${F.burnt}／2。味方の後ろで身を守れ`
          : outside ? beyondBankFence(p.x, p.z) ? `焼いた舟 ${F.burnt}／2。柵の切れ目から岸へ` : `焼いた舟 ${F.burnt}／2。岸の道を通って舟へ`
          : blocked ? `焼いた舟 ${F.burnt}／2。敵と間をあけてから岸道へ`
          : boat ? around ? `焼いた舟 ${F.burnt}／2。番兵を避け、岸の脇から舟へ`
            : rt.distTo(boat) > 4 ? `焼いた舟 ${F.burnt}／2。舟へ進め`
            : `焼いた舟 ${F.burnt}／2。放火の札を長押し`
            : F.burnt < 2 ? `焼いた舟 ${F.burnt}／2。味方と番を退けよ`
              : '二艘は燃えた。味方の列で岸を守れ');
      }
      // 二艘を焼いた瞬間に帰還へ。残る番兵を追う待ち時間は置かない。
      if (F.burnt >= 2) this.midA(rt);
    }
    if (F.step === 1.5) {
      const d = Math.hypot(p.x - 10, p.z - FENCE_Z - 8);
      // 岸道を歩かせず、midA の時飛びで柵の口へ移る。
      if (F.sortieReady && d <= 16) this.sortie(rt);
    }
    if (F.step === 2) {
      const L = F.sallies;
      if (guide) holdTottoriSallies(rt);
      unjamTottoriPost(rt);
      if (rt.t >= F.sallyPressAt) this.pressSallies(rt);
      if (guide) {
        let returning = 0, returned = 0, engaged = 0, advancing = 0, waiting = 0;
        for (const g of L) {
          if (gone(g) || g.ttReturned) returned++;
          else if (g.ttRetreat) returning++;
          else { advancing++; if (!g.ttOut) waiting++; if (g.ttContactT != null) engaged++; }
        }
        const main = rt.objectives.find((o) => o.id === 'main');
        if (main) {
          main.text = '柵の口で城兵を食い止めよ';
          if (!advancing) main.cue = '';
        }
        // 守った刻を数える範囲と同じ中心で案内する。
        const away = Math.hypot(p.x - GATE.x, p.z - FENCE_Z);
        rt.objProgress('main', away > 24 ? `敵を追わず、柵の口へ戻れ。あと ${Math.round(away)}m`
          : p.z < FENCE_Z ? '柵の口を通って味方へ戻れ'
          : F.outsideHintT > rt.t ? '敵を向いて構え、柵の口の味方へ退け'
            : returned === L.length ? '城兵は退いた。柵の口へ戻れ'
              : returning && !advancing ? '城兵が城道を退いている。追わず柵を守れ'
                : engaged ? '寄せている城兵 ' + (advancing - waiting) + '組。' + (waiting ? '坂にも控えがいる' : '味方と柵を守れ')
                  : '坂から城兵が来る。味方と柵を守れ');
      }
      let inside = 0, nearEnemy = false, contact = false;
      for (const g of L) {
        let fighting = 0;
        // 手当てへ退く兵は寄せ・突破・接触に数えない。退避先を守り場へ上書きもしない。
        // 回復して戻った兵は次の更新から再び数え、隊が消えた扱いにはしない。
        for (const u of g.units) if (!outOfFight(u)) {
          fighting++;
          // 守りの参加は一度、退避の案内は半秒ごと。毎コマ同じ柵の当たりを調べない。
          if ((!F.defended || guide) && g.ttOut && !g.ttRetreat && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 18 &&
              !rt.army.wallBetween(u.pos, -1, p)) {
            F.defended = true; if (guide) nearEnemy = true;
            // 山道の控えの声は届けない。二列目が本人の近くで交戦してから聞かせる。
            if (guide && g === L[1] && !F.enemyCall) {
              F.enemyCall = true;
              rt.say('城兵の組頭', '城へ米を運べ！', 3);
            }
          }
          if (g.ttOut && !g.ttRetreat && u.pos.z > FENCE_Z + 22) inside++;
          // 先頭が柵へ寄せてから戦う刻を数える。行軍だけで寄せを終わらせない。
          if (g.ttOut && !g.ttRetreat && g.ttContactT == null && tottoriSallyContact(rt, u)) g.ttContactT = rt.t;
          if (g.ttOut && !g.ttRetreat && g.ttContactT != null && Math.hypot(u.pos.x - GATE.x, u.pos.z - FENCE_Z) < 24) contact = true;
        }
        g.ttFighting = fighting;
      }
      // 破られた判定と同じ四人を基準にする。一人が踏み込むたびに守った刻を消さない。
      // 本人が持ち場を離れた時と、まとまった城兵が柵を抜けた時は数え直す。
      if (inside >= 4 || p.z < FENCE_Z || Math.hypot(p.x - GATE.x, p.z - FENCE_Z) >= 24) F.holdT = 0;
      else if (contact) F.holdT += dt;
      for (const g of L) {
        // 四〜七分の戦を目安に、三組が口で戦う刻を確保する。兵数と列の密度は保つ。
        // 討ち減らすだけでなく、本人が口を守り続けても飢えた寄せは退く。
        // 接触前の行軍や、持ち場を離れた待機では進めない。帰路も同じ城道を使う。
        if (F.defended && g.ttOut && !g.ttRetreat && !g.routed && g.ttContactT != null &&
            ((g.ttFighting <= g.initial * 0.75 && rt.t - g.ttContactT > 45) ||
              (F.holdT >= 55 && rt.t - g.ttContactT > 70) || rt.t - g.ttContactT > 90 ||
              F.firstRetreatT != null && rt.t - F.firstRetreatT > 45 && rt.t - g.ttContactT > 35)) {   // 舟に手間取っても八分の内に使いまで進める。一組が退けば残りも後を追う（10/27 縮め）
          if (F.firstRetreatT == null) F.firstRetreatT = rt.t;
          g.ttRetreat = true; g.noRout = false; g.formation = 'column'; g.colW = 2; g.march = false; g.marching = false; g.focus = null;
          // 退却中の近接戦で足を止めず、同じ城道を歩いて木戸へ戻す。
          g.retreatOnly = true;
          // 遅れた兵も折れ道を戻る。隊列へ直進して切岸で止まり、護送を始められなくしない。
          g.followColumnRoad = true;
          for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.watch = null; u.charging = false; }
          g.order = 'path'; g.path = g.ttIngress.slice().reverse(); g.pathIdx = 1;
          // 接触した位置から城側の折れへ戻る。毎回柵前の終点まで歩き直させない。
          // 隊の位置は動かさず、いまいる道の区間から逆順にたどる。
          let nearest = Infinity;
          for (let i = 1; i < g.path.length; i++) {
            const a = g.path[i - 1], b = g.path[i], dx = b[0] - a[0], dz = b[1] - a[1];
            const k = Math.max(0, Math.min(1, ((g.anchor.x - a[0]) * dx + (g.anchor.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            const d = (g.anchor.x - a[0] - dx * k) ** 2 + (g.anchor.z - a[1] - dz * k) ** 2;
            if (d <= nearest) { nearest = d; g.pathIdx = i; }
          }
          g.onArrive = (q) => { q.ttReturned = true; q.order = 'hold'; q.march = false; q.aggro = 5; q.onArrive = null; };
          if (!F.withdrawSaid) {
            F.withdrawSaid = true;
            rt.say('組頭', '柵の口は守った！　退く者は追うな。味方の列を保て', 4);
          }
        }
      }
      if (guide && nearEnemy && (p.z < FENCE_Z || rt.player.u.hp < rt.player.u.maxHp * 0.55) && !(F.outsideHintT > rt.t)) {
        F.outsideHintT = rt.t + 30;
        const hint = '敵に槍を向け、柵の口の味方へ退け';
        rt.objProgress('main', hint);
        rt.say('組頭', hint, 4);
        F.pressureSayAt = rt.t + 30;
      }
      F.breachT = inside >= 4 ? (F.breachT || 0) + dt : 0;
      if (F.breachT > 0 && !(F.breachWarnAt > rt.t)) {
        F.breachWarnAt = rt.t + 12; rt.bark('城兵が柵の内へ入った！　口へ戻って押し返せ');
      }
      // 一組が退いて六十秒たてば、坂で寄せきれない残りの組も城へ退く（坂で止まった組を待って時間切れにしない）。
      if (F.firstRetreatT != null && rt.t - F.firstRetreatT > 60 && !F.salliesBroke) {
        F.salliesBroke = true;
        for (const g of L) {
          if (groupGone(g) || g.routed || g.ttRetreat || g.ttReturned) continue;
          const c = g.center(), dx = CASTLE.x - c.x, dz = CASTLE.z - c.z, D = Math.hypot(dx, dz) || 1;
          g.routed = true; g.order = 'flee'; g.fleeDir = { x: dx / D, z: dz / D }; g.fleeSet = true;
          // 時間切れの退却でも、倒れた城兵を敗走の列へ戻さない。
          for (const u of g.units) if (u.alive && !(u.hp <= 0) && !u.dying && !u.downed && !u.gone && !u.woundOut && !u.rearWound) {
            u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.charging = false; u.moveTo = null;
          }
          this.onRout?.(rt, g);   // 士気で崩れた時と同じく、入ってきた折れ道を逆にたどって城へ退く
        }
      }
      if (guide && F.breachT > 0) rt.objProgress('main', '柵の内の敵を押し返せ');
      if (F.breachT >= 8 && rt.canFailMission()) { this.lose(rt); return; }
      // 味方や遠くからの攻撃で全て退けた時も、本人が柵の内へ戻れば守りを果たす。
      // 接近した相手がもういないため、十八歩以内の遭遇だけを待つと開城へ進めない。
      // 未出撃の控えや戦える寄せが残る間は、これまでどおり迎え撃つ。
      if (!F.defended && p.z >= FENCE_Z && atTottoriPost(p) &&
          L.every((g) => gone(g) || g.routed || g.ttReturned)) F.defended = true;   // 味方が先に崩した城兵も、柵へ戻れば待ち続けない
      // 退く者のうち、まだ戦える兵が全員持ち場から離れれば次へ。
      // 深手で残った者まで含む隊の中心を待つと、守り終えても時間切れになる。
      // 11/5 描いて遊んで：最後の組が城道を歩いて戻り切るまで百秒、柵で何も起きなかった。
      // 全部の組が退き始めて十秒たてば、去りきらなくても次の場面へ。
      const allBack = L.every((g) => gone(g) || g.routed || g.ttRetreat || g.ttReturned);
      if (allBack) F.allBackT ??= rt.t; else F.allBackT = null;
      // 一度迎え撃った記録だけでは済ませず、追撃から柵の味方側へ戻るまで待つ。
      if (F.defended && p.z >= FENCE_Z && allBack && rt.t - F.allBackT >= 10 && Math.hypot(p.x - GATE.x, p.z - FENCE_Z) < 30) this.midB(rt);
      else if (F.defended && p.z >= FENCE_Z && Math.hypot(p.x - GATE.x, p.z - FENCE_Z) < 24 &&
          L.every((g) => gone(g) || g.routed || g.ttOut && (g.ttReturned ||
            g.ttRetreat && g.units.every((u) => outOfFight(u) ||
              u.pos.z < FENCE_Z - 16 && Math.hypot(u.pos.x - GATE.x, u.pos.z - FENCE_Z) > 26)))) this.midB(rt);
    }
    if (F.step === 2.5 && F.k15stage !== 'hunger' && rt.t - F.stepT >= 6) this.envoy(rt);
    // 11/6 kaito の目（八1）：夜空に白いぼやけた斑がいっぱいで、汚れた硝子越しに見ているようだった（星を消しても残る、夜の空の写真の粒）。
    //   夜の段は空の写真を使わず、月夜の暗い空と雲の濃淡だけにする。朝（開城）は写真の空に戻す。
    if (rt.world?.skyMat) {
      const U = rt.world.skyMat.uniforms;
      // 十月の見回りは同じ段のまま夕方・夜・明け方に移る。段の番号で夜を決めない。
      if (rt.world.lookDark && U.photoK.value) { F.skyPhotoK = U.photoK.value; U.photoK.value = 0; }
      else if (!rt.world.lookDark && !U.photoK.value && F.skyPhotoK) U.photoK.value = F.skyPhotoK;
    }
    // 11/28 14:55 クラウド 鳥取の持ち主（act bot 携帯 440〜471秒「使いの侍に続け」に着いて六秒なにも起きない★★ が三本に二本）：
    //   使いが木戸に着いて続きの段（oda_more2・k652m）に入った後も、供の印「使いの侍に続け」と待ちの輪が残り、段の敵でなく使いの足元を指していた
    //   → 続きの段の間は供の印・輪を外し、供の任務札も書き換えない（段が尽きたら元の win が締める）
    if (F.step === 3 && F.env && F.k652m === 'on') {
      if (!F.envOff) { F.envOff = true; rt.unmark('env'); rt.unzone('env-wait'); rt.unzone('gate'); if (F.envRing) F.envRing.visible = false; }
    } else if (F.step === 3 && F.env) {
      const c = F.env.center();
      const lead = F.env.units[0]?.pos || c;
      const d = Math.hypot(lead.x - p.x, lead.z - p.z);
      // 供の後列が坂に残っても、使い本人との距離で待ちと到着を判定する。
      // 狭い木戸では供の後列が持ち場に着けず、使い本人が着いても到着待ちが続く。
      // 本人と遊ぶ人が実際に木戸へ来た時は、後列だけを無期限に待たない。
      const envoy = F.env.units[0];
      if (!F.envArrived && envoy?.alive && !envoy.dying && !envoy.downed && !envoy.gone &&
          Math.hypot(envoy.pos.x - GATE.x, envoy.pos.z - GATE.z - 6) <= 5 &&
          Math.hypot(p.x - GATE.x, p.z - GATE.z - 6) <= 12) (F.env.onArrive || (K1225RA ? F.envOnArrive : null))?.();
      // 供の列が伸びた分（一人 1.2m）だけ、待つ・歩き出す間合いを広げる。
      if (!F.envArrived && d > 24 && !F.envWaiting) {
        // 要を隊の中心へ戻さない。折れの手前へ巻き戻すと後列が道を外れ、供待ちが終わらなくなる。
        F.envWaiting = true; F.env.speed = 0; F.envWaitT = rt.t;
        if ((F.envHintAt ?? -99) + 8 <= rt.t) {
          F.envHintAt = rt.t;
          rt.say('使いの侍', '離れたので待つぞ。わしのそばへ戻れ', 4);
        }
      }
      // 11/28 クラウド 鳥取の持ち主：坂の折れで本人が十九mより寄れず（切岸と供の列に挟まる）、使いが八百秒待ち続けて時切れ（act bot 携帯 1145）
      //   → 十六mで歩き出す。三秒待てば二十二m以内で再開し、二十四mを超えるまで止めない。境目で歩みと待ちを繰り返さない。
      // 切岸で二十二〜二十四mまでしか近づけない時も、本人が供の近くにいれば待ち続けない。
      else if (!F.envArrived && F.envWaiting && (d < 16 || d <= 24 && rt.t - (F.envWaitT ?? rt.t) >= 3)) { F.envWaiting = false; F.env.speed = ENV_SPEED; }
      if (F.envRing) {
        F.envRing.visible = !F.envArrived && F.envWaiting;
        if (F.envRing.visible) rt.drapeRing(F.envRing, c.x, c.z);
      }
      if (guide) {
        const a = F.env.arrivalStatus;
        const arrival = a && a.arrived < a.needed ? '。供の者を連れて進め' : '';
        const road = escortRoadPosition(F, p, F.envPlayerRoad);
        const left = Math.ceil(road.gap + Math.max(0, F.envLengths[F.envLengths.length - 1] - road.distance));
        rt.objProgress('main', F.envArrived ? '使いは着いた。城の木戸へ進め'
          : F.envWaiting ? '待っている使いの侍のそばへ戻れ'
            : `使いを守り、城の木戸へ進め ${left}m${arrival}`);
      }
      if (F.envArrived && (F.k652m === 'done' || d <= 14)) this.win(rt);
    }
  },

  lose(rt) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; rt.setPhase('end'); rt.objFail('main'); rt.tracker.main = false;
    rt.unmark('return'); rt.unzone('env-wait'); rt.unzone('gate');
    rt.unmark('guard'); rt.unmark('guard2'); rt.unmark('bank-road'); rt.unmark('bank-fight'); rt.unmark('bank-approach'); rt.unmark('env');
    for (let i = 1; i <= 3; i++) rt.unmark('s' + i);
    for (const b of F.boats) { rt.unmark('b' + b.i); rt.uninteract('b' + b.i); }
    rt.objProgress('main', '');
    rt.banner(F.step < 2 ? '米舟を止められなかった' : '持ち場を破られた',
      F.step < 2 ? '岸の組は後ろへ退く。舟を焼く役目は果たせなかった' : '城兵が柵の内へ入り、組は後ろの陣へ退く');
    rt.player.u.invuln = true;
    rt.finish({}, 8);
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.isStruct || v.group?.civ || v.type === 'porter') return;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    // 退く列に倒れた者を加えず、歩ける者がいない時は退却の知らせも出さない。
    // fleeing は今から退く者にも付くため、交戦用の outOfFight では選別しない。
    const walkers = g.units.filter((u) => u.alive && !u.dying && !u.downed &&
      (u.hp == null || u.hp > 0) && !u.gone && !u.woundOut && !u.rearWound);
    // 城兵は北へ直進すると九十九折りを外れて山肌へ詰まる。崩れた場所から城道へ戻す。
    // 道と兵ごとの曲がり角は、隊が崩れた時に一度だけ決める。
    if (g.ttIngress) {
      g.fleePath = g.ttIngress.slice(0, -1).reverse();
      for (const u of walkers) {
        let nearest = Infinity, at = 0;
        for (let i = 0; i < g.fleePath.length; i++) {
          const p = g.fleePath[i], d = (u.pos.x - p[0]) ** 2 + (u.pos.z - p[1]) ** 2;
          if (d < nearest) { nearest = d; at = i; }
        }
        u.fleePathIdx = at;
      }
    }
    if (!walkers.length || g.team !== 1 || g.civ || rt.t - (rt.flags.routSaidT ?? -99) < 30) return;
    rt.flags.routSaidT = rt.t;
    const c = g.center();
    if (Math.hypot(c.x - rt.player.u.pos.x, c.z - rt.player.u.pos.z) < 35) rt.say('足軽', rt.flags.step === 1 ? '舟の番が引くぞ。追うな、舟へ！' : '敵が引くぞ。柵へ戻れ！', 2.5);   // 舟の段に「柵へ戻れ」と言わない（11/5 描いて遊んで）
  },
};

// 両軍の総勢（羽柴勢 二万余り、鳥取城の兵 千四百ほどと城に逃げ込んだ人々。数には諸説ある）
// 11/6 kaito の目（九3）：目の前で何十人倒れても二万対千四百のまま減らなかった。描く兵一人を五人と数え、倒れた分だけ減らす。
tottori.force = (rt) => {
  const F = rt?.flags || {};
  return { a: 20000 - 5 * (F.ak || 0), a0: 20000, b: Math.max(0, 1400 - 5 * (F.ek || 0)), b0: 1400 };
};
tottori.sides = { a: { name: '羽柴勢', mon: HF }, b: { name: '毛利勢', mon: 'mori' } };   // 城方は毛利方の寄せ集め（吉川元春の軍は因幡へ来ていない）
// 名将を無名の前線隊へ自動追加しない。経家と秀吉は各本陣に一人ずつ。
// 兵糧舟は九月（松井康之の河口の勝ちは九月の黒印状）、出撃はその後の夜、開城は十月二十五日の朝（旧暦十月は冬）。
tottori.date = (rt) => rt.flags.step >= 3 ? '天正九年十月二十五日　冬・開城'
  : rt.flags.k15stage === 'hunger' ? '天正九年十月　冬・包囲'
    : rt.flags.step >= 2 ? '天正九年九月末　秋・夜' : '天正九年九月　秋・夜';
tottori.canSkip = (rt) => (rt.flags.ttEndSkipAt && rt.flags.ending && !rt.over && rt.t >= rt.flags.ttEndSkipAt ? '戦を締める'
  : rt.phase === 'brief' && rt.t > 3 && rt.flags.step === 0 &&
  !rt.flags.k15on && !rt.over && !rt.flags.ending && rt.player.u.alive ? '下知まで待つ' : '');
tottori.skip = (rt) => {
  if (rt.flags.ttEndSkipAt && rt.flags.ending && !rt.over) {
    if (rt.t >= rt.flags.ttEndSkipAt && !rt.flags.ttEndSkipped) { rt.flags.ttEndSkipped = true; rt.finish({ scriptedEnd: true }, 0.5); }
    return;
  }
  // 太閤ヶ平の下知・物見の途中で舟の段を始めると、残る予約と任務が二重に進む。
  if (!tottori.canSkip(rt)) return;
  rt.flags.day = 6;
  tottori.boats(rt);
};
tottori.history = '天正九年（1581）、中国攻めを進める羽柴秀吉は、因幡の鳥取城を囲んだ。秀吉は城のまわりに付城と柵を築き、陸と海の兵糧の道を断った（鳥取の渇え殺し）。毛利方は船で兵糧を運び込もうとしたが、秀吉方に阻まれた。城を守る吉川経家は百日余り耐えたが、城の中は飢えに苦しみ、十月二十五日、経家ら城将の自害と引き換えに、残る城兵や籠城した人々の助命が認められ、城は開かれた。城から出た者の多くが、与えられた食べ物を急に食べて命を落としたとも伝わる。兵の数には諸説ある。 戦う城兵は千四百ほど、避難した人々は別に数える。川岸の放火、城兵の出撃と使いの護送、各備えの人数と細かな位置、夜明けの時刻と天気は史料で確定できず、包囲の持ち場を表す復元。北の丸山城・雁金山城と長い囲みの全域、山と川の距離は縮めている。付城の輪と小屋・陣幕、仕寄り道、竹束・土俵・虎落と築山の細かな配置は、当時の攻城の備えを表す復元。経家の本陣の幕と旗本は吉川家の丸に三つ引両、寄せ集めの城兵は毛利の一文字に三つ星で示す。';
tottori.history += '\n陰徳太平記（毛利方の軍記・江戸）は、城の中は男女四千余りで一月の食べ物にも足りなかったと書く。毛利方は大船四艘に米を積んで入れようとしたが、夜半に丹後の警固船に襲われ、二十五人が討たれたという（docs/sources/intoku_taiheiki.md）。';   // K323 一次史料の照らし合わせ（docs/sources/）

// 素直な遊び手：舟の番と戦い、舟に火をかけ、打って出た城兵を止め、使いのそばを歩く
const K1225FO = !/[?&]k1225fo=0(&|$)/.test(globalThis.location?.search || '');
tottori.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  // 一歩で止まらず、下知の条件である川岸の組との合流まで歩く。
  if (F.step === 0) {
    inp.guardHold = false;
    const c = F.hide.center();
    goTo(p, inp, c.x, c.z, 6);
    if (!F.playerReady) inp.k.add('KeyW');
    return;
  }
  // 帰還中は近い敵を追わず、岸から柵の開いた口へ。川の中で斬り合いを続けない。
  if (F.step === 1.5 || F.step === 2 && Math.hypot(u.pos.x - GATE.x, u.pos.z - FENCE_Z - 8) > 24) {
    if (p.lock) inp.e.add('KeyQ');
    const at = F.step === 1.5 ? returnWay(b) : F.returnPoint;
    // 12/25 06:05 UTC クラウド 鳥取の持ち主（act bot 0539 の一秒の跡：本人が柵の内の東 (36,17) にいると、口の外 (10,4) を行き先にして東の柵に三十秒押し付いた＝段4 の本人の討0 の根）：
    //   口の外へ回すのは本人が柵の外にいる時だけ。柵の内なら内の守り場 (10,20) へ（柵の線は西 (-50,16)→(0,12)・東 (20,12)→(70,18)）。?k1225fo=0 で前
    if (F.step === 2) { const fz = u.pos.x > 20 ? FENCE_Z + (u.pos.x - 20) * 0.12 : u.pos.x < 0 ? FENCE_Z - u.pos.x * 0.08 : FENCE_Z;
      at.x = GATE.x; at.z = (K1225FO ? u.pos.z < fz : Math.abs(u.pos.x - GATE.x) > 6) || u.pos.z < FENCE_Z - 11 ? FENCE_Z - 8 : FENCE_Z + 8; }
    goTo(p, inp, at.x, at.z, 1.5);
    inp.guardHold = !!b.army.nearestEnemy(u, 4);
    return;
  }
  // 深手の退避と手当ては共通の頭に任せる。自然回復を待って任務を止めない。
  if (F.step === 1 && bankNeedsReturn(b)) {
    if (p.lock) inp.e.add('KeyQ');
    // 近い番兵がいる時だけ構え、真横の岸へ上がる。柵の川側にいる時は、柵の切れ目を回る。
    const at = bankEntry(b);
    goTo(p, inp, at.x, at.z, 0.8);
    inp.guardHold = !!b.army.nearestEnemy(u, 4);
    return;
  }
  // 舟への道は案内と同じ判定を使う。ここで先に直進すると、
  // 下の岸道・曲がり角・番兵への応戦が全て飛ばされる。
  // 11/5 描いて遊んで：脇道の回り込みと逃げる番兵の追いで、舟のそばを三分往復し、本人は一艘も焼けなかった。
  // 印と同じ舟を保ち、道を塞ぐ相手・自分を狙う者・その舟のそばの番兵だけを討つ。
  // 空いたら岸道の曲がり角を踏み、船べりで長押しする。
  // 印へ着いて長押しを始めたら、近くの番兵の構えだけで中断しない。
  // 実際の被弾・押し出しによる中断は共通の操作に任せる。
  const fireBoat = F.step === 1 ? nextBankBoat(b) : null;
  let approachEnemy = null;
  if (fireBoat) {
    const at = boatApproach(b, fireBoat);
    if (at !== fireBoat) {
      if (p.lock) inp.e.add('KeyQ');
      inp.leftPressed = false; inp.chargeHold = false;
      approachEnemy = b.army.nearestEnemy(u, 8, (o) =>
        (o.group === F.guard || o.group === F.guard2) && atBank(o.pos.x, o.pos.z) && bankRouteThreat(b, o));
      // 道を塞ぐ相手の前で、構えたまま同じ印へ歩き続けない。
      // 近くで塞がれた時だけ下の応戦へ渡し、離れた敵は追わない。
      if (!approachEnemy) {
        goTo(p, inp, at.x, at.z, 1.2);
        inp.guardHold = false;
        return;
      }
    }
  }
  // 12/26 09:10 UTC クラウド 鳥取の持ち主（act bot --mobile 0855 の一本目：川下の舟 (-54,-30) の二・二四m（船べりに当たって寄れない所）で五十秒止まり、
  //   長押しの札（三m 内で出る）が出ているのに押さず、組の者が火を移すまで待った）：bot の頭だけ、長押しを始める間合いを札と同じ三m の内（二・八m）にする。遊びは同じ。?k1226be=0 で前
  if (fireBoat && Math.hypot(fireBoat.x - u.pos.x, fireBoat.z - u.pos.z) <= (/[?&]k1226be=0(&|$)/.test(globalThis.location?.search || '') ? 2.2 : /[?&]k1226tr=0(&|$)/.test(globalThis.location?.search || '') ? 2.8 : 3.4)) {
    if (p.lock) inp.e.add('KeyQ');
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
    inp.k.add('KeyE');
    return;
  }
  const reach = p.weapon === 'sword' ? 1.9 : 2.8;
  // 手元へ届いた敵には先に応戦する。柵越しの槍と、構えを解く間の同じ相手を保つ。
  // 山道の控えや帰路の隊へは、遠くから追いかけない。
  let attacker = null, attackDist = 10, attackTime = Infinity;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.woundOut || o.noTarget || o.type === 'gun' || o.type === 'bow' ||
        F.step === 1 && (!atBank(o.pos.x, o.pos.z) || !bankRouteThreat(b, o)) ||
        Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    // 遠い控えの柵を毎コマ調べない。受ける相手は十歩以内だけ。
    if (d >= 10 || b.army.wallBetween(u.pos, -1, o.pos, (o.wpnKind || o.lookWeapon) === 'spear')) continue;
    // 近い敵の振りかぶりより、既に振り出した槍を先に受ける。
    const hitTime = o.swing && !o.swing.done ? 0 : o.charging ? d / Math.max(1, o.speed) : o.atk?.t ?? Infinity;
    if (d < 10 && (hitTime < attackTime || (hitTime === attackTime && d < attackDist))) {
      attacker = o; attackDist = d; attackTime = hitTime;
    }
  }
  // 舟の印へ進める隙は放火を優先。十歩先の敵を選び直して、岸を往復し続けない。
  // 手元への打ち込みだけは先に受ける。放火そのものは本人の長押しを待つ。
  if (F.step === 1 && !approachEnemy && !(attacker && attackDist < reach + 1 && attackTime < 1.2)) {
    const boat = nextBankBoat(b);
    // 番兵が舟に張り付いて火をかけられない時は、舟のそばの番兵へ懸かる（人も同じく番を退けてから火をかける）。
    // 十歩手前で待ち続けて、八分の刻を使い切らない。
    // 印と同じ舟のそば（七歩）にいる番兵が十四歩以内なら先に懸かる。別の舟の番へは追い戻らない。
    const boatGuard = boat && Math.hypot(boat.x - u.pos.x, boat.z - u.pos.z) > 2.2 ?
      b.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.woundOut && !o.noTarget && !o.invuln &&
        Math.abs(o.pos.y - u.pos.y) < 3 && (o.group === F.guard || o.group === F.guard2) &&
        Math.hypot(o.pos.x - boat.x, o.pos.z - boat.z) < 7 && atBank(o.pos.x, o.pos.z)) : null;
    if (boatGuard) approachEnemy = boatGuard;
    else if (boat) {
      if (p.lock) inp.e.add('KeyQ');
      inp.guardHold = false;
      const d = Math.hypot(boat.x - u.pos.x, boat.z - u.pos.z);
      // 三歩以内で放火できる。船べりや兵に押されても、印へ密着するまで歩き続けない。
      if (d > 2.2) goTo(p, inp, boat.x, boat.z, 2);
      else inp.k.add('KeyE');
      return;
    }
  }
  const close = strikeTarget(b, reach);
  // 正面だけ受けられるので、別の敵への反撃より実際の打ち手へ向き直る。
  const e = attacker || approachEnemy || (close && !close.fleeing && !close.woundOut && !close.noTarget && !close.invuln &&
    (F.step !== 1 || bankRouteThreat(b, close)) &&
    (F.step !== 2 || (close.group?.ttOut && !close.group.ttRetreat)) &&
    (!close.group?.ttRetreat || close.target === u) ? close : null) ||
    // 12/25 05:05 UTC クラウド 鳥取の持ち主（act bot 0456 の二秒の跡）：夜討ちの城兵三組は口の外 (15〜27,4〜7) で味方の槍と打ち合い、
    //   柵の内に入らないので bot は柵の内で立つだけ（段4 の本人の討0）。口の前（x 口±14・柵の外八歩まで）の城兵へは口を出て当たる（bot の頭だけ・?k1225gb=0 で前）
    b.army.nearestEnemy(u, F.step === 1 && nextBankBoat(b) ? 5 : F.step === 2 && !G1225GB_OFF ? 16 : 12, (o) => !o.fleeing && !o.woundOut && !o.noTarget && !o.invuln &&
    (F.step !== 1 || bankRouteThreat(b, o)) &&
    (F.step !== 2 || (o.group?.ttOut && !o.group.ttRetreat && (o.pos.z >= FENCE_Z || !G1225GB_OFF && o.pos.z >= FENCE_Z - 8 && Math.abs(o.pos.x - GATE.x) < 14))) &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
  if (e && F.step < 3) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > reach * 0.85 || (F.step === 2 && u.pos.z < (G1225GB_OFF ? FENCE_Z + 2 : FENCE_Z - 9))) {
      // 柵の守りでは城兵へ突進せず、味方の列がある口の内側までに留める。
      // 歩く向きと受ける向きを分け、戻る間も実際の打ち手へ構える。
      goTo(p, inp, F.step === 2 ? Math.max(GATE.x - (!G1225GB_OFF && u.pos.z < FENCE_Z - 2 ? 14 : 4), Math.min(GATE.x + (!G1225GB_OFF && u.pos.z < FENCE_Z - 2 ? 14 : 4), e.pos.x)) : e.pos.x,
        F.step === 2 ? Math.max(G1225GB_OFF ? FENCE_Z + 4 : FENCE_Z - 8, Math.min(FENCE_Z + 14, e.pos.z)) : e.pos.z, F.step === 2 ? (G1225GB_OFF ? 1 : reach * 0.85) : reach * 0.85);
      if (F.step === 2) {
        const walkYaw = p.yaw;
        p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        if (inp.k.has('KeyW')) {
          const da = walkYaw - p.yaw;
          inp.k.delete('KeyW');
          if (Math.abs(Math.cos(da)) > 0.3) inp.k.add(Math.cos(da) > 0 ? 'KeyW' : 'KeyS');
          if (Math.abs(Math.sin(da)) > 0.3) inp.k.add(Math.sin(da) > 0 ? 'KeyA' : 'KeyD');
        }
      }
    }
    patientStrike(p, inp, e, d);
    return;
  }
  inp.guardHold = false;
  if (F.step === 1) {
    const boat = nextBankBoat(b);
    if (boat) {
      const d = Math.hypot(boat.x - u.pos.x, boat.z - u.pos.z);
      // 火をかける札の内側に余白を残し、岸で立ち止まって長押しする。
      if (d > 2.2) goTo(p, inp, boat.x, boat.z, 2);
      else inp.k.add('KeyE');
      return;
    }
    // 隊の中心には、逃げた兵や深手の兵も含まれる。まだ戦える番兵へ寄る。
    // 番兵のいない中心で立ち止まり、放火にも進めなくなるのを防ぐ。
    let guard = null, gd = Infinity;
    for (let i = 0; i < 2; i++) {
      const g = i === 0 ? F.guard : F.guard2;
      if (gone(g)) continue;
      for (const o of g.units) {
        if (!o.alive || o.fleeing || o.woundOut || o.noTarget || o.invuln || !atBank(o.pos.x, o.pos.z)) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < gd) { guard = o; gd = d; }
      }
    }
    if (guard) { goTo(p, inp, guard.pos.x, guard.pos.z, 2); return; }
    const it = b.interacts.find((q) => q.id.startsWith('b'));
    if (it) { const d = Math.hypot(it.pos.x - u.pos.x, it.pos.z - u.pos.z); if (d > 1) goTo(p, inp, it.pos.x, it.pos.z, 0.8); else inp.k.add('KeyE'); }
    return;
  }
  if (F.step === 1.5) { goTo(p, inp, 10, FENCE_Z + 8, 3); return; }
  // 山道にいる控えの横位置を追わず、城兵が出てくる柵の口で迎える。
  if (F.step === 2) { goTo(p, inp, GATE.x, FENCE_Z + 4, 2); return; }
  if (F.step === 3 && F.env) {
    const at = escortWay(b);
    // 鋭い折り返しでも、手前で到着した扱いにして足を止めない。
    goTo(p, inp, at.x, at.z, 0.1);
  }
};

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。宮部継潤は雁金山の遠景にいるので重ねない。
// 12/27 05:20 UTC クラウド 鳥取の持ち主（act bot 0502-2 の777秒★『行き先があるのに20秒動かない兵』＝味方の宮部継潤（騎馬）が (49,-176) で塀に阻まれ立ったまま）：
//   宮部継潤は布陣の足し（fujin_fill『宮部継潤の雁金山の備え』）で秀吉・秀長の脇に将として立ち、しかも開城の締めで木戸の前にも evPerson で出るので、同じ名の将が二人になっていた。
//   行の兵は残し、将は締めの木戸の一人だけにする（共通の def.fillNoLead・?k830fill=0 で前）
tottori.fillNoLead = [...(tottori.fillNoLead || []), '宮部継潤'];
tottori.bushou = [{ name: '蜂須賀正勝', g: /羽柴/ }, { name: '黒田官兵衛', g: /羽柴秀吉の旗本|羽柴/ }];
// 城攻めの部品（siege_kit.js。battle.js が組み、毎コマ動かす）：城の木戸の左右の柵を狭間に借り、
// 停戦の使いまで、柵の上の陣笠と銃口から閃光と白煙・矢を見せる（遠いうちはまばら、木戸へ寄るほど激しい）。兵・塀は足さない。当てない。
tottori.siegeKit = {
  plan: { x: GATE.x, z: GATE.z, rot: 0, W: 32, yokoya: false, moat: false, kirigishi: 0, umadashi: false, sakamogi: false, shiyori: false },
  build: { team: 1, gate: false, walls: false, bridge: false, heads: true, fire: { hurt: 0, near: 100, close: 18, base: .6, peak: 4, arrows: .3 } },
  borrow: { r: 36, name: '柵' },
  when: (rt) => { const F = rt.flags; return F.step < 3 && !F.ending && !rt.over; },
};
// 15分の構成（docs/oda15_plan_1108.md 29）：段は prototype/src/tottori/ に一段一ファイル
const K15 = { TAIKO, CASTLE, GATE, FENCE_Z, FENCE_NIGHT, CASTLE_ROADS, HUNGRY, KIKKAWA, hungryLook, ODA };
k15Nida(tottori, K15); k15Hunger(tottori, K15); k15Kaijo(tottori, K15);
tottori.botBrain = k15WrapBot(tottori.botBrain);
// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：鳥取城の戦場を建てる所だけを出す。
//   毛利家編 m14 は tottoriField(rt) 一つを呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。
//   中身は織田の setup から切り出した見た目だけの行（兵・組・台詞・段の旗は作らない）。織田の setup の順は変えない（同じ所で呼ぶ）
function tottoriNoT(segs) { for (const s of segs) { s.noTarget = true; s.wall = true; } return segs; }
export const TOTTORI_FIELD = {
  // 曲輪の型抜き・付城の陣小屋・星
  mask(rt) {
    const W = rt.world, F = rt.flags;
    setCastleMask(W, [
      ...TOTTORI_SEATS.map(seatOutline),
      ...TOTTORI_TAIKOGANARA_PLAN.kuruwa.map(q => q.poly.map(([x, z]) => [TAIKO.x + x, TAIKO.z + z])),
    ]);
    // 本陣の付城に陣小屋・長屋・蔵と櫓の種類を、本の CG の密度で（兵を置いた後に縁へ並べる。castle_bldg.js）
    denseCamp(rt, TOTTORI_TAIKOGANARA_PLAN, TAIKO.x, TAIKO.z);
    // 谷の霞の中で星だけが雪粒のように白く浮かない明るさへ。この戦の空だけを調整。
    if (W.stars) { W.stars.material.opacity = 0.35; W.stars.material.size = 1; }
  },
  // 山の雑木と岩・秋の地の色・遠い山の向き・千代川の水
  ground(rt) {
    const W = rt.world, F = rt.flags;
    dressSlopes(rt, dressTottoriNature(rt));
    // 城壁用の石の目地を山全面へ貼らず、既存の土の粒を岩肌にも使う。
    // この戦の地面の指定だけを替え、城やほかの戦の材質は保つ。
    W.groundU.tStone.value = W.groundU.tDirt.value;
    // tint は草・土の配分用。実際の地色は鳥取の既存材質へ重ね、月光でも白い崖にしない。
    const groundMat = W.terrain.material, compileGround = groundMat.onBeforeCompile;
    // 平地にも湿った土の色を残す。夜の青い光で岸全体が雪原に見えるのを抑える。
    groundMat.color.setHex(0xc1b196);
    const groundKey = groundMat.customProgramCacheKey;
    groundMat.customProgramCacheKey = () => groundKey.call(groundMat) + '|tottoriAutumnBank4';
    groundMat.onBeforeCompile = function (sh, renderer) {
      compileGround.call(this, sh, renderer);
      sh.fragmentShader = sh.fragmentShader.replace('// 城の地面を確定', `
        vec3 hillN = normalize(vWN);
        float hillMask = smoothstep(12.0, 32.0, vWP.y) * smoothstep(0.025, 0.16, 1.0 - hillN.y);
        float soilPatch = smoothstep(0.25, 0.75, macro2);
        // 麓の平地にも枯草と湿った土の色を残す。山だけの補正では岸が雪原に見える。
        // 既存の斑を使い、川・田の水面と血の跡は染め直さない。
        float bankMask = (1.0 - smoothstep(8.0, 20.0, vWP.y))
          * smoothstep(0.65, 0.9, hillN.y) * (1.0 - smoothstep(0.3, 0.8, surfaceWater));
        vec3 bankTint = mix(vec3(0.76, 0.69, 0.51), vec3(0.94, 0.86, 0.67), soilPatch);
        col *= mix(vec3(1.0), bankTint, bankMask);
        // 共通の地面が横から貼った土・根・岩肌を保ち、秋の地色だけを掛ける。
        // 真上から貼った草と土で上書きすると、急坂に長い折れ線の筋が戻る。
        vec3 hillTint = mix(vec3(0.62, 0.48, 0.32), vec3(0.76, 0.62, 0.44), soilPatch);
        col *= mix(vec3(1.0), hillTint, hillMask * (1.0 - smoothstep(0.3, 0.8, surfaceWater)));
        // 持ち場脇の久松山の急な裾を、月に白く光る灰色の壁にしない：雑木と笹の暗い斑、露岩の黒い筋（10/29）。
        {
          float scSteep = smoothstep(0.12, 0.42, 1.0 - hillN.y) * smoothstep(1.5, 5.0, vWP.y) * (1.0 - smoothstep(0.3, 0.8, surfaceWater));
          float scA = texture2D(tMacro, vWP.xz * 0.05 + vec2(0.13, 0.57)).r, scB = texture2D(tMacro, vec2(vWP.x + vWP.z, vWP.y) * 0.09 + 0.31).r;
          vec3 scrub = mix(vec3(0.16, 0.15, 0.09), vec3(0.27, 0.22, 0.13), smoothstep(0.35, 0.7, scA));
          scrub = mix(scrub, vec3(0.07, 0.065, 0.055), smoothstep(0.58, 0.72, scB) * 0.8);
          col = mix(col, scrub * (0.85 + 0.3 * scA), scSteep * 0.82);
        }
        // 月明かりでも川岸に湿った土の色を残す。水面と山肌には重ねない。
        float riverBankX = vWP.z < 0.0 ? -66.0 + vWP.z * 8.0 / 90.0 : -66.0 - vWP.z * 6.0 / 80.0;
        float bankDistance = abs(vWP.x - riverBankX);
        float riverBankMask = smoothstep(12.0, 16.0, bankDistance) * (1.0 - smoothstep(28.0, 36.0, bankDistance));
        riverBankMask *= smoothstep(-100.0, -90.0, vWP.z) * (1.0 - smoothstep(80.0, 90.0, vWP.z));
        col *= mix(vec3(1.0), vec3(0.84, 0.76, 0.57), riverBankMask * (1.0 - smoothstep(0.3, 0.8, surfaceWater)));
        // 岸の平地を茶の一枚にしない：枯れ草の黄土の斑、窪みの濡れた黒い泥、舟へ通う踏み跡の筋（10/28 点付け「地面に踏み跡を」）。
        {
          float tbDry = 1.0 - smoothstep(0.3, 0.8, surfaceWater);
          float tbG = texture2D(tMacro, vWP.xz * 0.021 + 0.41).r, tbF = texture2D(tMacro, vWP.xz * 0.11 + 0.17).r;
          float tbK = bankMask * tbDry;
          col = mix(col, vec3(0.3, 0.25, 0.13) * mix(0.8, 1.15, tbF), smoothstep(0.52, 0.64, tbG) * 0.8 * tbK);
          col = mix(col, vec3(0.06, 0.05, 0.04), smoothstep(0.36, 0.27, tbG) * 0.7 * tbK);
          float tbTrack = 1.0 - smoothstep(0.0, 1.0, abs(fract(vWP.x * 0.045 + sin(vWP.z * 0.06) * 0.6 + tbF * 0.25) - 0.5) * 8.0 - 0.6);
          col = mix(col, vec3(0.16, 0.12, 0.085), clamp(tbTrack, 0.0, 1.0) * 0.55 * tbK * smoothstep(-80.0, -60.0, vWP.x));
        }
        // 11/18 クラウド持ち主（写真⑥①）：夜討ちの柵の口（12,16）の足もとが月で雪原のように白かった。
        //   天正九年の秋（九〜十月）。囲みの柵の内外は兵と荷駄に踏まれた黒い泥と、踏み残しの枯草の斑にする。
        {
          float fzDry = 1.0 - smoothstep(0.3, 0.8, surfaceWater);
          float fzK = smoothstep(-30.0, -12.0, vWP.x) * (1.0 - smoothstep(66.0, 82.0, vWP.x))
            * smoothstep(-8.0, 2.0, vWP.z) * (1.0 - smoothstep(34.0, 46.0, vWP.z))
            * (1.0 - smoothstep(6.0, 12.0, vWP.y)) * smoothstep(0.7, 0.9, hillN.y) * fzDry;
          float fzA = texture2D(tMacro, vWP.xz * 0.06 + vec2(0.71, 0.23)).r, fzB = texture2D(tMacro, vWP.xz * 0.19 + 0.53).r;
          vec3 mud = mix(vec3(0.17, 0.135, 0.095), vec3(0.25, 0.2, 0.13), smoothstep(0.35, 0.7, fzB));
          mud = mix(mud, vec3(0.3, 0.26, 0.15), smoothstep(0.6, 0.75, fzA) * 0.7);
          col = mix(col, mud, fzK * 0.78);
        }
        // 城の地面を確定`);
    };
    groundMat.needsUpdate = true;
    // 自然の崖は共通の岩肌を使う。山全体へ石垣の目地を刻まない。
    // 遠景の輪は内側だけを描く。既に内向きの面まで反転しない。
    // 法線も面に合わせ、稜線の裏側が黒い三角として垂れないようにする。
    const ma = new THREE.Vector3(), mb = new THREE.Vector3(), mc = new THREE.Vector3();
    const mn = new THREE.Vector3(), edge = new THREE.Vector3();
    for (const mountain of W.mountains.children) {
      const index = mountain.geometry.index, pos = mountain.geometry.attributes.position;
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
        ma.fromBufferAttribute(pos, a); mb.fromBufferAttribute(pos, b); mc.fromBufferAttribute(pos, c);
        mn.subVectors(mb, ma).cross(edge.subVectors(mc, ma));
        if (mn.x * (ma.x + mb.x + mc.x) + mn.z * (ma.z + mb.z + mc.z) > 0) {
          index.setX(i + 1, c); index.setX(i + 2, b);
        }
      }
      index.needsUpdate = true; mountain.geometry.computeVertexNormals();
      mountain.material.side = THREE.FrontSide; mountain.material.needsUpdate = true;
    }
    // 波は使い回し、水際だけ透かす。夜の空の照り返しを弱め、白い板にしない。
    for (const st of W.def.streams) if (st.mesh) {
      const mat = st.mesh.material, geo = st.mesh.geometry;
      // 持ち場の正面の千代川は月光を拾い、湿った土と水面を見分けられるようにする。
      // 水路は従来の明るさ。共通の波と篝火の映りを使い、光源は増やさない。
      const mainRiver = st.pts === RIVER;
      mat.color.setHex(mainRiver ? 0x687d80 : 0x59665c);
      mat.roughness = mainRiver ? 0.48 : 0.82; mat.envMapIntensity = mainRiver ? 0.22 : 0.12;
      mat.emissive.setHex(mainRiver ? 0x050a0c : 0x000000);
      // 共通の波の準備は不透明に戻すため、ここで岸の透けを有効にする。
      // 深さは川の中央に残し、透明な縁では地面や草を隠さない。
      mat.transparent = true; mat.opacity = 1; mat.depthWrite = true; mat.alphaTest = 0.01;
      const banks = new Float32Array(geo.attributes.position.count);
      for (let i = 0; i < banks.length; i++) banks[i] = i % 2;
      geo.setAttribute('tottoriBank', new THREE.BufferAttribute(banks, 1));
      const compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey();
      const nightReflection = mainRiver ? '0.55' : '0.2';
      mat.onBeforeCompile = (sh) => {
        compile.call(mat, sh);
        sh.uniforms.uTottoriNight = W.nightU;
        sh.vertexShader = 'attribute float tottoriBank; varying float vTottoriBank;\n' + sh.vertexShader
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTottoriBank = tottoriBank;');
        sh.fragmentShader = 'uniform float uTottoriNight; varying float vTottoriBank;\n' + sh.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
            float shore = smoothstep(0.0, 0.14, min(vTottoriBank, 1.0 - vTottoriBank));
            diffuseColor.a *= shore;`)
          .replace('uWaterSky * (0.08 + waterEdge * 0.3)', `uWaterSky * mix(1.0, ${nightReflection}, uTottoriNight) * (0.08 + waterEdge * 0.3)`);
      };
      mat.customProgramCacheKey = () => cacheKey + '|tottori-bank-' + nightReflection; mat.needsUpdate = true;
    }
  },
  // 囲みの柵・付城・付城をつなぐ柵・仕寄り
  *siege(rt) {
    const W = rt.world, F = rt.flags;
    const noT = tottoriNoT;
    // ---- 城を囲む柵（木戸の前は開けてある） ----
    yield 1; noT((yield* wallLineK(rt, [[-50, FENCE_Z + 4], [0, FENCE_Z]], { team: SH.oda, hp: 1e9, name: '柵', segLen: 6 })));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; noT(wallLine(rt, [[20, FENCE_Z], [70, FENCE_Z + 6]], { team: SH.oda, hp: 1e9, name: '柵', segLen: 6 }));
    yield 1; for (const [x, z] of [[-30, FENCE_Z + 8], [40, FENCE_Z + 8]]) rt.scene.add(tottoriLookout(W, x, z));
    // 囲みの柵の口は両端の旗で示す。二十歩を一本の冠木・屋根で覆わない。
    // 通り道と柵の当たりは保ち、夜討ちを迎える視界を空ける。
    yield 1; for (const x of [0, 20]) rt.scene.add(nobori(W, x, FENCE_Z + 2, HF, 6));
    // 11/18 K358（物差し3・幟の林）：柵の後ろに羽柴の幟を二列に並べ、二万の囲みの厚みを見せる（幟は束で描くので軽い。道の口は空ける）
    for (let x = -46; x <= 66; x += 7) {
      if (x > -4 && x < 24) continue;
      rt.scene.add(nobori(W, x, FENCE_Z + 12 + (x % 2 ? 1.5 : 0), HF, 5.5), nobori(W, x + 3.5, FENCE_Z + 19, HF, 6));
    }
    const siegeBatch = makeSimpleBatch();
    noT(wallLine(rt, [[70, FENCE_Z + 6], [72, 19]], { team: SH.oda, hp: 1e9, name: '付城をつなぐ柵', meshOpt: { batch: siegeBatch } }));
    const fortFires = [];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const [x, z] of SIEGE_FORTS) {
      const corners = [[x - 10, z + 10], [x - 10, z - 10], [x + 10, z - 10], [x + 10, z + 10]];
      const fenceOpt = { batch: siegeBatch, ...(farFromPlay(x, z) ? { lightFence: true } : {}) };
      yield 1; const walls = noT(wallLine(rt, corners, { team: SH.oda, hp: 1e9, name: '付城の柵', segLen: 8, meshOpt: fenceOpt }));
      yield 1; for (const pts of [[[x - 10, z + 10], [x - 4, z + 10]], [[x + 4, z + 10], [x + 10, z + 10]]]) walls.push(...noT(wallLine(rt, pts, { team: SH.oda, hp: 1e9, name: '付城の柵', meshOpt: fenceOpt })));
      for (const s of walls) dorui(W, s.seg, s.nx, s.nz, { h: .8, w: 1.8, batch: siegeBatch });
      // 包囲陣の小物置も板戸を開けて入れる一室の板間にする。
      // 板壁・貫の手本と推定範囲は docs/tottori-interior-reference.md。
      // 奥行三メートルに内戸を重ねず、共通の柱梁と接近時だけ作る内装を使う。
      for (const [px, pz] of [[x - 4, z], [x + 4, z + 3]]) {
        if (SETTINGS.quality === 'high') goten(rt, px, pz, {
          w: 4, d: 3, doorX: 0, team: SH.oda, tile: false, naka: true, noTarget: true,
          kind: 'kura', profile: 'tottori', interiorUse: 'fieldStorage', name: '包囲陣の物置',
          interiorH: 2.4, entryW: 1.6,
          fieldFort: true, weatheredBoards: true, boardRoof: true,
          boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
          eave: .65, eaveThickness: .08,
        });
        else hut(W, px, pz, 4, 3, 0, { ita: true, batch: siegeBatch });
      }
      // 高画質では小屋の北に控えの庭を取り、陣幕の裾を斜面へ沿わせる。南の口は道に合わせる。
      const high = true;
      rt.scene.add(jinmaku(W, x - 4, z + (high ? -1 : 0), high ? 8 : 7, high ? 8 : 6, 4,
        { mon: HF, ...(high ? { contour: true } : {}) }),
      tottoriLookout(W, x + 5, z - 5, 0, false, 6.4), nobori(W, x, z + 8, HF, 5));
      // 11/18 K358（iMac の検品「付城の柵の内が空」）：柵の内に篝火・俵の山・馬つなぎ・陣の幟を置き、二万の囲みの陣屋に見せる（当たりは足さず、道と口は空ける）
      fortFires.push([x - 6, z + 7], [x + 7.5, z - 8]);
      rt.scene.add(tawara(W, x + 7, z + 7, 0.3, 6, { solid: false }), tawara(W, x - 7.5, z - 7.5, -0.4, 4, { solid: false }),
        umatsunagi(W, x + 1, z - 8, 0, 6), nobori(W, x - 2, z + 7, HF, 5), nobori(W, x + 3, z - 2, HF, 5));
      // 付城の柵の外にも幟を巡らせ、遠くから囲みの線が旗の列で読めるようにする（K358 物差し3）
      for (const [ox, oz] of [[-13, -13], [-6, -13], [6, -13], [13, -13], [-13, 0], [13, 0], [-13, 13], [13, 13]]) rt.scene.add(nobori(W, x + ox, z + oz, HF, 5.5));
    }
    kagaribiShared(rt.scene, W, fortFires);
    // 南の柵は既存の二本を使う。城兵と開城の使いが通る二十歩の口をふさがない。
    const posts = [], tips = [], rails = [], pose = new THREE.Object3D();
    for (let i = 1; i < SIEGE_RING.length; i++) {
      const from = SIEGE_RING[i], to = SIEGE_RING[(i + 1) % SIEGE_RING.length];
      const dx = to[0] - from[0], dz = to[1] - from[1], inset = 10 / Math.max(Math.abs(dx), Math.abs(dz));
      const a = SIEGE_FORTS.includes(from) ? [from[0] + dx * inset, from[1] + dz * inset] : from;
      const b = SIEGE_FORTS.includes(to) ? [to[0] - dx * inset, to[1] - dz * inset] : to;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.ceil(len / 10);
      for (let j = 0; j < n; j++) {
        const ax = a[0] + (b[0] - a[0]) * j / n, az = a[1] + (b[1] - a[1]) * j / n;
        const bx = a[0] + (b[0] - a[0]) * (j + 1) / n, bz = a[1] + (b[1] - a[1]) * (j + 1) / n;
        const x = (ax + bx) / 2, z = (az + bz) / 2;
        // 川は舟を止める持ち場、道との交点は守備の口。付城の小屋にも柵を重ねない。
        if (W.inWaterAt(x, z) || roadDistance(x, z) < 5) continue;
        rt.army.addStruct({ seg: [ax, az, bx, bz], nx: -(bz - az) / (len / n), nz: (bx - ax) / (len / n), h: 2.4, team: SH.oda, hp: 1e9, noTarget: true, wall: true, name: '付城をつなぐ柵' });
        // 長い遮断線は杭・尖った先・横木の三束で描く。実兵を増やさない。
        const count = Math.ceil(len / n / .8);
        for (let k = 0; k <= count; k++) {
          const px = ax + (bx - ax) * k / count, pz = az + (bz - az) * k / count;
          const y = W.heightAt(px, pz);
          pose.position.set(px, y + 1, pz); pose.rotation.set(0, 0, 0); pose.scale.set(.12, 2.3, .12); pose.updateMatrix(); posts.push(pose.matrix.clone());
          pose.position.y = y + 2.3; pose.scale.set(.12, .3, .12); pose.updateMatrix(); tips.push(pose.matrix.clone());
        }
        for (const y of [.7, 1.7]) {
          const ya = W.heightAt(ax, az), yb = W.heightAt(bx, bz), span = len / n;
          pose.position.set(x, (ya + yb) / 2 + y, z);
          pose.rotation.set(0, -Math.atan2(bz - az, bx - ax), Math.atan2(yb - ya, span));
          pose.scale.set(Math.hypot(span, yb - ya), .13, .13); pose.updateMatrix(); rails.push(pose.matrix.clone());
        }
      }
    }
    const wood = new THREE.MeshLambertMaterial({ color: 0x756044 });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    // 12/26 クラウド 鳥取の持ち主（20:41 の回）?k1226pt：杭と尖った先は同じ置き場・同じ材質の二束で描いていた。
    //   先の円錐を杭の形の上に焼き付けて一束にする（一コマ描く 1 回・影 1 回減。杭の上端 y+2.15 に高さ .3 の先が乗るのは同じ。?k1226pt=0 で前）
    const ptOn = !(typeof location !== 'undefined' && /[?&]k1226pt=0/.test(location.search));
    let postGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
    if (ptOn) {
      const tip = new THREE.ConeGeometry(1, .3 / 2.3, 5); tip.translate(0, 1.3 / 2.3, 0);
      const m2 = mergeGeometries([postGeo.toNonIndexed(), tip.toNonIndexed()]); postGeo.dispose(); tip.dispose(); postGeo = m2;
    }
    for (const [matrices, geometry] of [[posts, postGeo], ...(ptOn ? [] : [[tips, new THREE.ConeGeometry(1, 1, 5)]]), [rails, new THREE.BoxGeometry(1, 1, 1)]]) {
      const mesh = new THREE.InstancedMesh(geometry, wood, matrices.length);
      for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.camBlock = true; rt.scene.add(mesh);
    }
    yield 1; siegeApproach(rt, SHIYORI, siegeBatch);
    // 12/26 クラウド 鳥取の持ち主（20:41 の回）?k1226sb：囲みの束と城の曲輪の束は同じ木の材質を別々に焼き、材質ごとに二回ずつ描いていた。
    //   すぐ後の castle の段（buildTottoriCastlesK）へ束を渡し、そこで一つに焼く（置き場・形・材質は同じ。?k1226sb=0 で前）
    if (!(typeof location !== 'undefined' && /[?&]k1226sb=0/.test(location.search))) { TT_SHARED_BATCH.set(rt, siegeBatch); return; }
    yield 1; yield* finalizeSimpleBatchK(rt, siegeBatch);
  },
  // 城の木戸・山上の曲輪・城の旗
  *castle(rt) {
    const W = rt.world, F = rt.flags;
    const noT = tottoriNoT;
    // ---- 鳥取城の木戸と山の上の屋敷 ----
    rt.scene.add(kabukimon(W, GATE.x, GATE.z, 7, 0, { doors: false }));
    F.gateDoor = tobira(W, GATE.x, GATE.z, 7); rt.scene.add(F.gateDoor);
    F.gateBar = rt.army.addStruct({ seg: [GATE.x - 3.5, GATE.z, GATE.x + 3.5, GATE.z], nx: 0, nz: 1, hp: 1e9, team: SH.mori, name: '城の木戸', noTarget: true });
    // 閉じる木戸だけは従来の進行に結ぶ。ほかの虎口は常に開ける。
    yield 1; yield* buildTottoriCastlesK(rt, noT);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const [x, z] of [[GATE.x - 6, GATE.z - 4], [GATE.x + 6, GATE.z - 4]]) {
      const flag = nobori(W, x, z, 'mori', 6);
      F.castleFlags.push(flag); rt.scene.add(flag);
    }
  },
  // 岸の兵糧舟と灯り・河口で焼けた米舟・岸の荷揚げ場と小屋
  boats: kStep(function* (rt) {
    const W = rt.world, F = rt.flags;
    // ---- 岸の兵糧舟 ----
    const boats = F.boats = BOATS.map((b, i) => {
      const x = riverX(b.z);
      // 川幅の端へ着け、岸から火をかけられるようにする。
      // 川の縁は、描く地面の三角面によって浅くなる。船底と舳先まで水のある
      // 所へ最大一・二歩だけ寄せる。岸の放火の印と道順は動かさない。
      let bx = x + 10.2;
      const c = Math.cos(-0.09), s = Math.sin(-0.09);
      for (let j = 0; j < 4; j++) {
        let depth = Infinity;
        for (const [px, pz] of [[0, -4.8], [0, 4.8], [-1.2, -3.4], [1.2, -3.4], [-1.2, 3.4], [1.2, 3.4]]) {
          depth = Math.min(depth, W.waterDepthAt(bx + px * c + pz * s, b.z - px * s + pz * c));
        }
        if (depth >= 0.18 || j === 3) break;
        bx -= 0.4;
      }
      // 岸の地面が水面より高くても、舟を地面の上へ持ち上げない。
      const m = boatMesh(), y = W.heightAt(x, b.z) + W.waterDepthAt(x, b.z);
      m.position.set(bx, y + 0.15, b.z); m.rotation.y = -0.09; rt.scene.add(m);
      // 火をかける印は船べりの岸側へ。川の曲がりで舟と印が離れない。
      // 印は岸の内へ一歩寄せる。川岸の境に立って、川へ入ったと数えない。
      return { ...b, x: x + 15, m, i };
    });
    // 苫と俵のそばの小さな灯り。舟を焼く前から川面に船べりが見える。
    yield 1; for (const b of F.boats) {
      yield 1; const x = b.m.position.x + Math.sin(b.m.rotation.y) * 3, z = b.z + Math.cos(b.m.rotation.y) * 3;
      b.lamp = W.addFire(x, z, { torch: true, size: 0.2, smoke: false, lightRadius: 10, lightColor: 0xff8a3a, lightStrength: 0.6, lightDecay: 0, waterReflection: true, h: b.m.position.y - W.heightAt(x, z) + 1.2 });
    }
    // 舟の番の篝火：岸の舟を持ち場から見えるように、船べりの岸側へ一基ずつ（毛利の荷揚げの番。位置は推定）。
    const boatBeacons = F.boats.map((b) => [b.m.position.x + 5, b.z + 4]);
    yield 1; kagaribiShared(rt.scene, W, boatBeacons);
    for (const [x, z] of boatBeacons) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 22, lightColor: 0xff8a3a, lightStrength: 2.4, lightDecay: 0, waterReflection: true });
    // 河口で松井康之の舟手が焼いた米舟。北の遠い川面に炎と煙が見え、焼く仕事が分かる。
    // 11/5 描いて遊んで：岸の北（z -50・-76）で燃えていると、焼く二艘より先に燃える舟が見え、「もう焼いたのに目標が終わらない」と見えた。遠い川下へ。
    for (const [z, rot, size] of [[-128, 0.35, 4.4], [-150, -0.2, 3.6]]) {
      yield 1; const x = riverX(z) + 4, m = boatMesh(), y = W.heightAt(x, z) + W.waterDepthAt(x, z);
      m.position.set(x, y - 0.1, z); m.rotation.set(0.06, rot, -0.12); rt.scene.add(m);
      W.addFire(x, z, { size, smoke: false, lightRadius: 30, lightColor: 0xff7a2a, lightStrength: 3.2, lightDecay: 0, waterReflection: true, h: m.position.y - W.heightAt(x, z) + 0.6 });
      W.addSmokeColumn(x, y + 3, z, { size: size + 0.4 });
    }
    tottoriLanding(rt, W);
    yield 1; tottoriBankHuts(rt, W);
    return boats;
  }),
  // 太閤ヶ平の陣城の柵と門・櫓・山の段・遠い城・尾根の遮断線
  *taiko(rt) {
    const W = rt.world, F = rt.flags;
    const noT = tottoriNoT;
    const west = TAIKO.x - TX - TB, east = TAIKO.x + TX + TB;
    const north = TAIKO.z - TZ - TB, south = TAIKO.z + TZ + TB;
    const gap = TAIKO.gateW / 2, eastGap = TAIKO.eastGateW / 2;
    const [nw, sw] = TAIKO_LOOKOUTS;
    const nx = nw.x - nw.w / 2 - 1, sx = sw.x - sw.w / 2 - 1;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; for (const pts of [
      // 台の外を回って柵を置き、内側の登り道と梯子は空ける。
      [[TAIKO.x - gap, south], [TAIKO.x - 7, south], [TAIKO.x - 7, south + 4],
        [TAIKO.x - 11, south + 4], [TAIKO.x - 11, south], [west, south],
        [sx, sw.z + sw.d / 2 + 1], [sx, sw.z - sw.d / 2 - 1], [west, sw.z - sw.d / 2 - 1],
        [west, nw.z + nw.d / 2 + 1], [nx, nw.z + nw.d / 2 + 1],
        [nx, nw.z - nw.d / 2 - 1], [east, north], [east, TAIKO.z - eastGap]],
      [[TAIKO.x + gap, south], [TAIKO.x + 7, south], [TAIKO.x + 7, south + 4],
        [TAIKO.x + 11, south + 4], [TAIKO.x + TX - 16 - TB, south + 31],
        [east, south + 31], [east, TAIKO.z + eastGap]],
    ]) noT((yield* wallLineK(rt, pts, { team: SH.oda, hp: 1e9, name: '柵', segLen: 8 })));
    yield 1; rt.scene.add(kabukimon(W, TAIKO.x, south, TAIKO.gateW, 0), kabukimon(W, east, TAIKO.z, TAIKO.eastGateW, Math.PI / 2));
    for (const k of TAIKO_LOOKOUTS) rt.scene.add(tottoriLookout(W, k.x, k.z, 0, true));
    // 11/19 クラウド持ち主（中学生の bot 36〜61秒：幕の口から西へ抜ける所 (145,-133) で俵の山に当たり二十五秒止まる）：
    //   俵の山（当たり z-133〜-131）が幕の口の印 (151,-132) から西の印 (141,-134) への道の上にあった。三m 南へ寄せ、幕との間を空ける
    rt.scene.add(hyoro(W, TAIKO.x - 8, TAIKO.z + 13, 0.4), umatsunagi(W, TAIKO.x + 10, TAIKO.z - 8, 0.3, 8));
    yield 1; taikoBarracks(rt, W);
    yield 1; hisamatsuTerraces(rt, W);
    farHillCastle(rt, W);
    westRidgeCastle(rt, W);
    // 11/6 kaito の目（八1）：岸の右の切岸の裾に赤茶の狭間の板塀がぽつんと見え、何の壁か分からなかった。
    //   寄せ手の持つ岸の脇に、人のいない城方の塀を回さない（麓の守りは木戸と曲輪だけ）。hisamatsuFootIshigaki は使わない。
    if (true) {
      // 兵糧は寄せ手の陣にだけ置く。空腹の城内へ米俵を増やさない。
      rt.scene.add(hatazao(W, TAIKO.x + 20, TAIKO.z + 12, 0, 5, HF),
        lumber(W, TAIKO.x - 19, TAIKO.z - 17));
    }
    // 東西の尾根沿いの二重の遮断線。麓の木戸や川岸の退路は横切らない。
    for (const off of [-10, 10]) {
      yield 1; noT(wallLine(rt, [[TAIKO.x - TX - TAIKO.bankW - 12, TAIKO.z + off], [70, CASTLE.z + off]], { team: SH.oda, hp: 1e9, name: '竪土塁', segLen: 10 }));
      // 土塁の形は高さの関数にある。柵の下に模型を重ねて二重に盛らない。
    }
  },
  // 西岸と柵の篝火・焚き火・陣の道具・賀露の湊の番
  fires(rt) {
    const W = rt.world, F = rt.flags;
    {
      const westFires = [[-92, -44], [-93, -18], [-95, 12]];
      kagaribiShared(rt.scene, W, westFires);
      for (const [x, z] of westFires) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 18, lightColor: 0xff8a3a, lightStrength: 1.6, lightDecay: 0, waterReflection: true });
    }
    const beaconPoints = [[-40, FENCE_Z + 14], [0, FENCE_Z + 14], [40, FENCE_Z + 14], [60, 100]];
    // 脚と薪の籠を四基まとめ、既存の炎の照明だけを使う。
    kagaribiShared(rt.scene, W, beaconPoints);
    for (const [x, z] of beaconPoints) {
      W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 18, lightColor: 0xff8a3a, lightStrength: 1.6, lightDecay: 0 });
    }
    for (const [x, z] of [[-10, 30], [20, 34]]) { rt.scene.add(campfire(W, x, z)); W.addFire(x, z, { lightRadius: 18, lightColor: 0xff8a3a, lightStrength: 1.6, lightDecay: 0 }); }
    tottoriCampTools(rt);
  },
  // 夜の色（月・霞・星）
  night(rt) {
    const W = rt.world, F = rt.flags;
    applyLook(rt, { ...NIGHT, time: 'night', dir: [0.8, 0.48, -0.4], sunI: 1.3, hI: 1.75, sun: 0xc4beb4, hs: 0xa0948a, hg: 0x3a2c22,
      sky: 0x1c1d22, fog: 0x221f1d, top: 0x0d0f14, mount: 0x111214 }); rt.world.lookDark = true;
    // 出陣札の間は世界の更新が止まる。遠景の霞もここで夜色にそろえる。
    W.mountU.hazeCol.value.copy(W.scene.fog.color);
    W.mountU.vis.value = W.lookOf('night').vis;
    W.prepareNight();
    // 携帯でも雪の粒に見えない、細かな星。点の数や光は増やさない。
    if (W.stars) {
      W.stars.material.size = 0.7; W.stars.material.opacity = 0.25;
      // 星の数も絞る。霞の濃い岸で、空いっぱいの白粒を雪と見誤らせない。
      W.stars.geometry.setDrawRange(0, 180);
    }
  },
};
export const TOTTORI_WORLD = tottori.world;
export const TOTTORI_TIMESLIP = tottori.timeslip;
export function* tottoriField(rt) {
  const W = rt.world;
  timeslipField(rt);
  TOTTORI_FIELD.mask(rt);
  TOTTORI_FIELD.ground(rt);
  yield;
  yield* TOTTORI_FIELD.siege(rt);
  yield* TOTTORI_FIELD.castle(rt);
  const boats = TOTTORI_FIELD.boats(rt);
  yield* TOTTORI_FIELD.taiko(rt);
  TOTTORI_FIELD.fires(rt);
  rt.scene.add(tottoriLookout(W, -58, -188), nobori(W, -58, -184, HF, 6));   // 賀露の湊も塞いである
  rt.scene.add(seatFlag(W));
  yield;
  TOTTORI_FIELD.night(rt);
  tottoriFarFires(rt);
  if (W.groundU) W.groundU.tDirt.value = W.groundU.tBank.value = groundDetailTex('mud');
  dressStage(rt, { at: { x: -46, z: -34 }, heading: 0, flag: false, huts: 0, fence: false, yagura: false, clutter: 3, rocks: 4, fire: false, wet: 0.9, trodden: 0.9, radius: 38 });
  return { boats };
}
function seatFlag(W) { return nobori(W, CASTLE.x + 3, CASTLE.z + 3, 'sakuma', 9); }   // 城将の居所の高い登り旗
// 行き先を置く物差し（手で数を写さない）。−x が千代川、−z が久松山（城）、+x の奥が太閤ヶ平。柵は z=FENCE_Z、柵の口は x 0〜20
export const TOTTORI_AT = { castle: CASTLE, gate: GATE, boats: BOATS, fenceZ: FENCE_Z, taiko: { x: TAIKO.x, z: TAIKO.z }, returnRoad: RETURN_ROAD, riverX: (z) => riverX(z), bankPost: { x: -42, z: -8 } };
export const TOTTORI_HF = HF;

// 12/23 クラウド 鳥取の持ち主（重さの帳 gate の描く回数 159〜169／上限 154）：付城の櫓・長屋・塀の形は同じ材質（建物の写しの絵）でも
//   32m の升に六つ揃わず束にならず、一つずつ描かれていた（描く一覧で同じ材質の camBlock の形が十余り）。墨俣・金ヶ崎・三木と同じく升を 300m に広げ二つからまとめる（形・材質・見た目は同じ。描く一覧 T0=40 iPhone 真似：一コマの描く命令 172.8→160.4。100m では 168.2）。?k1223sbt=0 で前
if (!/[?&]k1223sbt=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) { tottori.staticBatchCell = 300; tottori.staticBatchMinN = 2; }
export { tottori };

// 山城の高さ（kaito 10/3）：本物の山の比高に近づける。麓の陣は今まで通りの高さ、本丸のほうへ向かって高くなる（yamalift.js）
const LIFT = { x: 10, z: -150, tx: 10, tz: -110, w: 40, R: 120, rise: 110 };

const BENCH_SEGMENTS = LOCAL_PATHS.flatMap(pts => pts.slice(1).map((b, i) => {
  const a = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
  return { x: a[0], z: a[1], dx, dz, l2: dx * dx + dz * dz || 1,
    x0: Math.min(a[0], b[0]) - 4.4, x1: Math.max(a[0], b[0]) + 4.4,
    z0: Math.min(a[1], b[1]) - 4.4, z1: Math.max(a[1], b[1]) + 4.4 };
}));
function benchedHeight(x, z) {
  const h = gradedCastleHeight(x, z);
  // 実測の土橋と土塁は高さの関数で完成している。幅8.8mの共通の道ならしを重ねない。
  const lx = x - TAIKO.x, lz = z - TAIKO.z;
  if (Math.min(Math.max(Math.abs(lx) - TX, Math.abs(lz) - TZ),
    Math.max(Math.abs(lx - (TX - 8)) - 8, Math.abs(lz - (TZ + 15.5)) - 15.5)) < TAIKO.bankW + TAIKO.moatW) return h;
  let best = 4.4, bx = 0, bz = 0;
  for (const s of BENCH_SEGMENTS) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l2));
    const xx = s.x + s.dx * t, zz = s.z + s.dz * t, d = Math.hypot(x - xx, z - zz);
    if (d < best) { best = d; bx = xx; bz = zz; }
  }
  return best < 4.4 ? h + (gradedCastleHeight(bx, bz) - h) * trap(best, 4.4, 1.8) : h;
}
function height(x, z) {
  let h = roadDistance(x, z, CASTLE_ROADS) < 2.6 ? gradedCastleHeight(x, z) : benchedHeight(x, z);
  // 地形の一升は約3.5m。建物だけの小さな平場では補間した地面が床を突き抜ける。
  // 戸口・外階段の下と梯子の手前まで、一升ぶん余裕のある同じ高さの平場にする。
  for (const b of BUILDING_PADS) {
    // 床の平場は保ち、外側十二歩で山へ戻す。四歩幅の高い柱を作らない。
    const k = trap(Math.max(Math.abs(x - b.x) - b.hw, Math.abs(z - b.z) - b.hd), 12, 12);
    if (k) h += (b.y - h) * k;
  }
  // 城道のならしが川岸を再び持ち上げないよう、最後に舟と岸道をつなぐ。
  // 東端は城道の折れ（x -22）より手前で元へ戻す。木戸・曲輪の高さは保つ。
  const bankRoad = trap(x + 34, 12, 12) * trap(-72 - x, 8, 8)
    * Math.min(trap(-66 - z, 12, 12), trap(z - 22, 12, 12));
  h += (0.6 + z * 0.001 - h) * bankRoad;
  // 柵・味方の列・戻りの印を同じ低い平場に載せる。山の木戸までは城道を登る。
  // 平場の広さと東西・南側の三十二歩の斜面を保ち、北の山裾は四十歩でつなぐ。
  // 各方向の弱い方を使い、角でも元の斜面の形を保つ。柵の前を巨大な土の壁にしない。
  const bankZ = z < 6 ? trap(6 - z, 40, 40) : trap(z - 50, 32, 32);
  const bank = Math.min(trap(Math.abs(x - 10) - 64, 32, 32), bankZ);
  h += (1.8 - h) * bank;
  // 持ち場の前（西）の岸を川へゆるく下げ、平場の縁で千代川の水面と舟が隠れないようにする。
  // 平場のならしで干上がっていた川床も下げ、持ち場の正面に水を張る。
  const lipX = Math.max(0, Math.min(1, (-42 - x) / 18, (x + 92) / 14));
  const lip = lipX * lipX * (3 - 2 * lipX) * trap(Math.abs(z - 5), 43, 18) * bank;
  h -= 1.6 * lip;
  // 栗谷側の番所は岸と同じ低い曲輪。低地のならしを重ねた後にも平場を
  // 保ち、床を支える地面を坂へ引き下げない。外周は八歩の斜面で戻す。
  const fortPad = trap(seatEdge(BANK_FORT, x, z), 12, 8);
  h += (BANK_FORT.y - h) * fortPad;
  const rx = z < 0 ? -66 + z * 8 / 90 : -66 - z * 6 / 80;
  const shore = trap(Math.abs(Math.abs(x - rx) - 20), 7, 4);
  if (shore && z > -100 && z < 90 && roadDistance(x, z) > 4.5) {
    h += shore * (0.22 + 0.16 * Math.sin(z * 0.43) * Math.cos(x * 0.61));
  }
  h += SHIYORI_CUT(x, z);
  // 山裾や建物の平場で城道まで押し下げると、折れの途中が崖になる。
  // 最後に道幅をならす。麓の二折れは柵と同じ平場、そこから木戸へ登る。
  let influence = 0, weights = 0, floors = 0;
  for (const r of CLIMB_GRADES) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    const k = trap(d, 20, 16.8);
    if (!k) continue;
    // 隣の折れへ最寄りが替わる境でも高さを飛ばさない。
    // 道の中心は保つ。外の肩を十六歩余りでつなぎ、八乗の重みで
    // 隣の道へ急に切り替わる細長い壁を作らない。
    const distance = 0.25 + d * d, weight = k / (distance * distance);
    floors += weight * castleRoadGrade(r, i, t);
    weights += weight; influence = Math.max(influence, k);
  }
  // 岸道をならした後に城道の肩を重ねると、舟へ回る東の道（x -36）が
  // 二十歩以上の山腹へ戻ってしまう。岸道の内側では低い足場を保ち、
  // 東端の城道（x -22）まで既存のなだらかな重みでつなぐ。
  if (weights) h += (floors / weights - h) * influence * (1 - bankRoad);
  return h;
}
// 12/28 T7 K1714（?t7mieru=1）：久松山の頂（x59・高さ150）が山上の曲輪（高さ140）より高く、太閤ヶ平の幕から城が山の裏に隠れていた。
//   正面に見える山頂に、遠見の城（t7_mieru.js）に山上ノ丸の塀と櫓を載せる。山頂は城道・木戸から霧の届きより遠く、本物の形は要らない。
//   史実の注：戦国の山上ノ丸の建物は伝わらない。土の山城の塀と物見の櫓として推した（天守は置かない）
//   12/29：地面は変えない（山頂をならした形は、舟の段の時間切れが 旗あり 28 本中 5・旗なし 27 本中 0 と増えた。絵だけにする）
const IT = { x: 58, z: -157 };
function itadaki(rt) {
  const P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P.push([IT.x + Math.cos(a) * 14, IT.z + Math.sin(a) * 14]); }
  rt._t7tomi = { x: IT.x, z: IT.z, hei: P.map((p, i) => ({ seg: [...p, ...P[(i + 1) % 9]], name: '山上ノ丸の土塀' })),
    ya: [[11, 5, 6, 5], [8, -9, 5, 5], [-2, 0, 9, 7]].map(([x, z, w, d]) => ({ k: 'r', x: IT.x + x, z: IT.z + z, hw: w / 2, hd: d / 2, c: 1, s: 0 })) };
}

// 曲輪の中と戸口の道から木を除く。土塁の見た目と当たりは同じ区画で作る。
function castleClear(x, z) {
  for (const k of SEATS) if (Math.abs(x - k.x) < k.w + 4 && Math.abs(z - k.z) < k.d + 4) return true;
  return roadDistance(x, z) < 4.5;
}
const BUILDING_PADS = [
  { x: PEOPLE_TEMPLE.x, z: PEOPLE_TEMPLE.z, hw: 10, hd: 8, y: heightRaw(PEOPLE_TEMPLE.x, PEOPLE_TEMPLE.z) },
  ...SIEGE_FORTS.map(([x, z]) => ({ x, z, hw: 6, hd: 6, y: heightRaw(x, z) })),
  ...TOTTORI_HOUSES.map(b => ({ x: b.x, z: b.z + 2, hw: b.w / 2 + 4, hd: b.d / 2 + 6,
    y: SEATS.find(k => k.id === b.seat)?.y ?? 125 })),
  ...SEATS.map(k => ({ x: k.x + k.w - 4, z: k.z + k.d - 3, hw: 5, hd: 7, y: k.y })),
  ...TAIKO_LOOKOUTS.map(k => ({ x: k.x, z: k.z, hw: k.w / 2, hd: k.d / 2, y: 125 + k.innerH })),
];
const CLIMB_GRADES = CASTLE_ROADS.map((pts, i) => {
  const lengths = [0];
  for (let j = 1; j < pts.length; j++) lengths.push(lengths[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  return { pts, lengths, total: lengths[lengths.length - 1], start: i ? 0 : lengths[2], low: i ? 104 : 1.8, high: i ? 140 : 104 };
});
function castleRoadGrade(r, i, t) {
  const a = Math.max(0, r.lengths[i - 1] - r.start), b = Math.max(0, r.lengths[i] - r.start);
  const length = r.lengths[i] - r.lengths[i - 1], landing = Math.min(6, length * 0.2);
  // 折り返しは水平な踊り場。内側で隣の道を拾っても、足元の高さを飛ばさない。
  const along = Math.max(0, Math.min(1, (t * length - landing) / (length - landing * 2)));
  return r.low + (r.high - r.low) * (a + (b - a) * along) / (r.total - r.start);
}
function gradedCastleHeight(x, z) {
  // 道の平らな幅は保ち、外の山肌へ二十七歩余りかけて戻す。
  // 百歩高い城道の肩を広げ、川から見える細長い壁を和らげる。
  let h = heightRaw(x, z), influence = 0, weights = 0, floors = 0;
  for (const r of CLIMB_GRADES) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    const k = trap(d, 30, 27.4);
    if (!k) continue;
    // 最寄りの折れだけを選ぶと、二本の道の中間で高さが飛び、長い壁になる。
    // 近い道を強く残しつつ、隣の折れとの間も連続する山肌にする。
    const distance = 1 + d * d;
    const weight = k * k * k * k / (distance * distance);
    floors += weight * castleRoadGrade(r, i, t);
    weights += weight; influence = Math.max(influence, k);
  }
  // 木戸の下にも短い平場を残し、二本の登り道を同じ高さでつなぐ。
  if (weights) h += (floors / weights - h) * influence;
  const gatePad = trap(Math.max(Math.abs(x - GATE.x) - 6, Math.abs(z - GATE.z) - 3), 24, 24);
  return h + (104 - h) * gatePad;
}
// 11/18 クラウド持ち主（組立て 5.2秒・柵の形づくりが一秒）：本人が通る所（本陣の内・川岸・柵の口・城道と木戸）から
//   九十m より遠い曲輪と付城の柵は、細い杭と二段の横木の軽い作り（palisade の lightFence）。近くの柵は今のまま。
const TOTTORI_PLAY_SPOTS = [[TAIKO.x - 7, -145], [-48, -25], [20, 22], [-10, -70], [10, -84]];
const farFromPlay = (x, z) => TOTTORI_PLAY_SPOTS.every(([px, pz]) => Math.hypot(x - px, z - pz) > 90);
function buildTottoriCastles(...a) { return drainSteps(buildTottoriCastlesK(...a)); }
const TT_SHARED_BATCH = new WeakMap();
function* buildTottoriCastlesK(rt, noT) {
  const W = rt.world, batch = TT_SHARED_BATCH.get(rt) || makeSimpleBatch(); TT_SHARED_BATCH.delete(rt);
  rt.flags.castleFlags = [];
  // 遠い曲輪も柵・板葺き小屋を材質ごとにまとめる。実兵は追加しない。
  // K666（kaito 11/25「城とか砦系はこういう隙間がないか全部チェック」）：曲輪の柵は道の通る所を空けるので、道の口に建てた冠木門の
  //   脇に柵が無く、斜面に門だけが立っていた（門の柱と柵の間 4〜17m）。門の両脇の柱の 4.5m 内に柵がある時だけ門を建てる
  //   （近い隙間は gate_fill.js の袖塀が埋める。柵の無い道の口は門の無い口のまま＝通れる幅は今までどおり）
  const fenceSegs = [];
  const fencedGate = (x, z, w, rot) => {
    const tx = Math.cos(rot), tz = -Math.sin(rot), h = w / 2 + 0.25;
    return [-1, 1].every((sd) => {
      const px = x + sd * tx * h, pz = z + sd * tz * h;
      return fenceSegs.some(([ax, az, bx, bz]) => {
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
        return Math.hypot(ax + dx * t - px, az + dz * t - pz) < 4.5;
      });
    });
  };
  yield 1; for (const k of SEATS) {
    yield 1; const x0 = k.x - k.w, x1 = k.x + k.w, z0 = k.z - k.d, z1 = k.z + k.d;
    const outline = seatOutline(k);
    for (let edge = 1; edge < outline.length; edge++) {
      const [ax, az] = outline[edge - 1], [bx, bz] = outline[edge];
      // 上の曲輪は板塀、斜面を見下ろす南側と小さな付城は透ける柵。
      const board = true && ['sanjo', 'kido', 'maruyama'].includes(k.id) && (az + bz) / 2 < k.z + k.d - 1;
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, mx = ax + (bx - ax) * (t0 + t1) / 2, mz = az + (bz - az) * (t0 + t1) / 2;
        // 門の柱と同じ幅だけ空け、道が斜めに横切る口も塞がない。
        if (roadDistance(mx, mz) < 5) continue;
        fenceSegs.push([ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1]);
        noT((yield* wallLineK(rt, [[ax + (bx - ax) * t0, az + (bz - az) * t0], [ax + (bx - ax) * t1, az + (bz - az) * t1]],
          { team: k.team, hp: 1e9, name: board ? '板塀' : '柵', ...(board ? { mesh: tottoriBoardFence, h: 2.4 } : {}), meshOpt: { batch, ...(board ? { h: 2.4 } : farFromPlay(k.x, k.z) ? { lightFence: true } : {}) } })));
      }
    }
    if (['sanjo', 'obi', 'east'].includes(k.id)) {
      yield 1; const mouths = [];
      for (const path of [...CASTLE_ROADS, ...RIDGE_PATHS]) for (let j = 1; j < path.length; j++) {
        const a = path[j - 1], b = path[j], dx = b[0] - a[0], dz = b[1] - a[1];
        for (const [axis, edge] of [[0, x0], [0, x1], [1, z0], [1, z1]]) {
          const span = b[axis] - a[axis]; if (!span) continue;
          const t = (edge - a[axis]) / span; if (t < 0 || t > 1) continue;
          const x = a[0] + dx * t, z = a[1] + dz * t;
          if (x < x0 + 2 || x > x1 - 2) { if (axis !== 0 || z < z0 + 2 || z > z1 - 2) continue; }
          if (z < z0 || z > z1 || mouths.some(p => Math.hypot(p[0] - x, p[1] - z) < 8)) continue;
          mouths.push([x, z]); if (fencedGate(x, z, 7, Math.atan2(dx, dz))) rt.scene.add(kabukimon(W, x, z, 7, Math.atan2(dx, dz), { doors: false }));
        }
      }
    }
    if (!['sanjo', 'obi', 'kido', 'east'].includes(k.id) && fencedGate(k.x, z1, 7, 0)) rt.scene.add(kabukimon(W, k.x, z1, 7, 0, { doors: false }));
    // 東の長屋の外階段へ櫓の根石を重ねない。
    const lx = x1 - 4, lz = k.id === 'east' ? z0 + 3 : z1 - 5;
    // 主曲輪の高井楼に対し、狭い帯曲輪と小さな付城は低い物見にする。
    // 高さは外形・梯子・登れる床へ同じ値を渡す。二種類に絞り、遠景の形も共用する。
    const lookoutHeight = ['sanjo', 'maruyama', 'hidenaga'].includes(k.id) ? 8.8 : 6.4;
    rt.scene.add(tottoriLookout(W, lx, lz, k.team, k.id === 'sanjo', lookoutHeight));
    if (true) {
      // 旗を全曲輪の同じ隅へ一本ずつ立てず、大きな曲輪では尾根の両端へ分ける。
      // 南西の既存の旗は残し、北西は屋敷と道のない縁だけを使う。
      yield 1; const flags = [[x0 + 3, z1 - 3, 5.5]];
      if (['sanjo', 'maruyama', 'hidenaga'].includes(k.id)) flags.push([x0 + 3, z0 + 3, 4.6]);
      for (const [x, z, h] of flags) {
        if (roadDistance(x, z) < 2.6) continue;
        // 経家の本陣がある山上の主曲輪は吉川の紋。麓と丸山の毛利方の旗と分ける。
        const flag = nobori(W, x, z, k.team ? (k.id === 'sanjo' ? 'sakuma' : 'mori') : HF, h);
        if (k.team === 1 && k.id !== 'maruyama') rt.flags.castleFlags.push(flag);
        rt.scene.add(flag);
      }
    }
    if (!['obi', 'kido', 'east'].includes(k.id)) {
      // 曲輪隅の板小屋も全体を塞ぐ箱にせず、表の板戸を開けて入れる物置にする。
      // 既存の小物置と同じ一室の板間・柱梁を使い、浅い奥行に内戸を重ねない。
      // 板壁の手本は docs/tottori-interior-reference.md の旧山下家板倉。用途・位置は推定。
      yield 1; yield* gotenK(rt, x1 - 5, z0 + 4, { w: 5, d: 3, doorX: 0, team: k.team,
        tile: false, naka: true, noTarget: true, kind: 'kura', profile: 'tottori',
        interiorUse: 'fieldStorage', name: `${k.name}の隅の物置`,
        interiorH: 2.4, entryW: 1.6,
        fieldFort: true, weatheredBoards: true, boardRoof: true,
        boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
        eave: .65, eaveThickness: .08 });
    }
  }
  for (const b of TOTTORI_HOUSES) {
    yield 1; const k = SEATS.find(k => k.id === b.seat);
    // 写真の曲輪ごとの屋敷は用途で作り分ける。全棟を白い障子と入母屋にしない。
    // 既存の板葺き・板戸・連子窓を使い、材質別に結合する。床と戸口の寸法は保つ。
    const high = true, plain = !b.residence && b.kind !== 'shrine';
    yield* gotenK(rt, b.x, b.z, { w: b.w, d: b.d, doorX: 0, team: k?.team ?? 0, tile: false,
      naka: true, noTarget: true, interiorH: 2.4, entryW: Math.min(1.6, (b.w - .3) / 2 - .2),
      // 番所・長屋・空蔵は灰茶の重ね板葺きと縦板の妻壁。主殿と小祠は従来の葺き方。
      // 既存の部品の指定だけを変え、床・戸口・押さえ桟と重石の高さを保つ。
      ...(high ? { earth: b.kind === 'kura' ? 0xb8a88a : 0xc7b899, fieldFort: plain,
        weatheredBoards: plain, boardRoofColors: [0x79705e, 0x696354, 0x897960, 0x726655],
        boardRoof: !b.residence } : {}),
      eave: .65, eaveThickness: .08, kind: b.kind || 'house', profile: 'tottori', name: b.name });
  }
  yield 1; if (true) {
    tottoriOutbuildings(rt);
    tottoriRoofWeights(rt);
    tottoriLeanTo(rt);
    tottoriResidenceFence(rt, noT, batch);
  }
  // 木戸の脇は閉門の幅を残し、土塁と柵で外の縁へ結ぶ。
  for (const sd of [-1, 1]) noT((yield* wallLineK(rt, [[GATE.x + sd * 3.6, GATE.z], [GATE.x + sd * 30, GATE.z]],
    { team: SH.mori, hp: 1e9, name: '柵', meshOpt: { batch } })));
  for (const [x, z] of [[-138, 168], [-154, 158], [-143, 147], [62, 145], [ttx(77), 154]]) {
    // 茅屋根と外寸を保ち、在所の宿小屋にも土間・板間・柱梁と横へ滑る板戸を通す。
    // 用途と内装は推定。手本は docs/tottori-interior-reference.md。
    yield 1; hut(W, x, z, 7, 4, 0, { batch,
      ...(SETTINGS.quality === 'high' ? {
        interior: { name: '在所の宿小屋', kind: 'nagaya', profile: 'tottori' },
      } : {}),
    });
  }
  // 寺名・規模・位置は未確定。後世の大寺院を写さず、在所の小堂を一つだけ置く。
  // 正面を西の避難道へ向ける。民の立つ所へ階段・建物の当たりを重ねない。
  rt.scene.add(dou(W, PEOPLE_TEMPLE.x, PEOPLE_TEMPLE.z, 6, 4, -Math.PI / 2, {
    interior: { name: '在所の小堂', kind: 'hondo', profile: 'tottori' },
  }));
  // 空の井戸の口。二基を同じ形・材質で描き、円の当たりを見た目に合わせる。
  yield 1; const wells = [[-6, -157], [TAIKO.x + 8, -134]], ring = new THREE.CylinderGeometry(.8, 1, .65, 10, 1, true);
  const mouths = new THREE.InstancedMesh(ring, new THREE.MeshStandardMaterial({ color: 0x655b49, roughness: 1 }), wells.length);
  const matrix = new THREE.Matrix4();
  wells.forEach(([x, z], i) => { matrix.makeTranslation(x, W.heightAt(x, z) + .33, z); mouths.setMatrixAt(i, matrix); solidCircle(x, z, 1); });
  mouths.userData.k1226sbk = 1; rt.scene.add(mouths);
  // 北西の海は地形の外の遠景だけ。川・低湿地・刈田と山並みは既存の地形を使う。
  yield 1; const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 110), new THREE.MeshStandardMaterial({ color: 0x303e40, roughness: .9, envMapIntensity: .12, transparent: true, depthWrite: false }));
  // 地形の外の海も、四辺を霞へほどいて長方形の境を残さない。
  sea.material.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vTottoriSea;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTottoriSea = uv;');
    sh.fragmentShader = 'varying vec2 vTottoriSea;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 edge = min(vTottoriSea, 1.0 - vTottoriSea);
        diffuseColor.a *= smoothstep(0.0, 0.08, min(edge.x, edge.y));`);
  };
  sea.rotation.x = -Math.PI / 2; yield 1; sea.position.set(-160, .7, -350); sea.userData.camBlock = false; rt.scene.add(sea);
  yield* finalizeSimpleBatchK(rt, batch);
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, MORE2 } from "./oda_more2.js";
import { drainSteps, kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { wallLineK } from './bhelp.js';
import { finalizeSimpleBatchK } from './props.js';
import { gotenK } from './castle_parts.js';
// K1756-98（b5 12/29「505秒から終わりまで急な土の斜面ばかり」）：続きの段（柵へ寄せる城兵・千代川の岸）と開城の前の逆寄せは、使いを木戸へ届けた
//   山の上で始まっていた（高さ九十〜百歩の切岸の斜面）。名の通り柵の口（麓）で戦う：使いが着いたら「柵の口へ戻る」の釦を出し（K667・勝手には移さない）、
//   押せばそこで続きの段へ。二十秒押さなければ今まで通り木戸の前で始める。?k1756b5=0 で前
const B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');
// K1756-98：太閤ヶ平から川岸へは歩いて行ける道が無く（地形で測ると城の山越し 676m）、行き先のピンも出ないので、「川岸の組のところへ進む」を
//   押さない人は止まったままになる。釦が出ている間は任務の一行を釦と同じ言葉にする（移すのは押した時だけ＝K667 のまま・?k1886kishi=0 で前）
const K1886KISHI = !/[?&]k1886kishi=0(&|$)/.test(globalThis.location?.search || '');
// 自動の目 1/02（86→88 秒 札が「川岸の組のところへ進め」↔「兵糧舟に火をかけよ」を行き来）：釦は岸の暗転の 3.4 秒後に出るので、その間だけ
//   一行が「舟に火」→釦で「川岸の組」→押して「舟に火」と二度替わった。暗転から釦までの 3.6 秒も「川岸の組」と言う（?k0102kw=0 で前）
const K0102KW = !/[?&]k0102kw=0(&|$)/.test(globalThis.location?.search || '');
const ttWaitsWarp = (rt) => K1886KISHI && rt.flags.step === 0 && rt.flags.k15stage === 'bank' &&
  (!!rt._warpBtn || K0102KW && rt.flags.ttKishiT != null && rt.t - rt.flags.ttKishiT < 3.6);
const ttAtGate = (rt) => { const F = rt.flags; return !(F.ending || rt.over || !rt.player.u.alive || F.step !== 3) && !!F.defended && !!F.envArrived && rt.distTo(F.env.units[0].pos) <= 14 && Math.hypot(rt.player.u.pos.x - GATE.x, rt.player.u.pos.z - GATE.z - 6) <= 12; };
odaMore2(tottori, 'tottori', (rt) => rt.flags.ttBack === 2 && !rt.over && rt.player.u.alive || ttAtGate(rt));
{ const seq = tottori.win;
  tottori.win = function (rt, ...a) {
    const F = rt.flags;
    if (B5 && !F.k652m && !F.ttBack && ttAtGate(rt)) {
      F.ttBack = 1; F.ttBackT = rt.t;
      const x = GATE.x + 6, z = FENCE_Z + 14;
      askThen(rt, x, z, '柵の口へ戻る', () => { placePlayer(rt, x, z, Math.PI); F.ttBack = 2; seq.call(this, rt, ...a); }, { must: true });
      return;
    }
    if (F.ttBack === 1) { if (rt.t - F.ttBackT < 20) return; F.ttBack = 3; rt._warpBtn?.remove(); rt._warpBtn = null; }
    return seq.call(this, rt, ...a);
  };
}

// 12/12 17:00 UTC クラウド 鳥取の持ち主（act bot --mobile 1641-2 の466秒★★：『吉川の城兵 二の丸 東 一』七人が崩れて（flee・行き先無し）
//   久松山の奥 (-2,-213) で重なり6組のまま、開城の使いの間ずっと立っていた）：崩れて逃げた城兵の組が六秒で一m も動かず、
//   本人から五十m より遠ければ、城の奥へ退いた事にして場から外す（斬り合い・倒れた者・本人の近くは変えない・?k1212fl=0 で前）
const TT_FLED_ON = !(typeof location !== 'undefined' && /[?&]k1212fl=0\b/.test(location.search));
function ttFledGone(rt, dt) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (!TT_FLED_ON || !me || (F._ttFledT = (F._ttFledT || 0) - dt) > 0) return;
  F._ttFledT = 2;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.order !== 'flee' || !g.count || !/^(吉川の城兵|籠った民)/.test(g.name || '')) { if (g._ttFled) g._ttFled = null; continue; }
    const c = g.center?.(); if (!c) continue;
    const S = g._ttFled;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 1) { g._ttFled = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - S.t < 6 || Math.hypot(c.x - me.x, c.z - me.z) < 50) continue;
    for (const u of [...g.units]) {
      if (!u.alive || u.gone || u.downed || u.dying || u.atk || u.target || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 45) continue;
      try { rt.army.despawn(u); } catch (e) { /* そのまま */ }
    }
    g._ttFled = null;
  }
}
// 11/28 クラウド 鳥取の持ち主（K564）：携帯の関所（release_gate --mobile・400秒）で本物の兵の山 276（上限 250 越え）。
//   諏訪原・越前と同じく、携帯で上限を越える間だけ、本人から百三十m／八十m より遠い名無しの味方で斬り合っていない者から外す。
//   城兵（吉川）・筋書きの組・斬り合い・パソコンは変えない
function ttMobileCap(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  if (!isTouch || !me) return;
  if ((F._ttCapT = (F._ttCapT || 0) - dt) > 0) return;
  F._ttCapT = 1;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  const over = n - realCapOf(rt.def);
  if (over <= 0) return;
  F._ttCapT = 0.5;
  let left = over - pruneFar(rt, me, over, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk, 130);
  if (left > 0) left -= pruneFar(rt, me, left, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !u.target, 80);
  // 鳥取の羽柴の組はみな筋書きの組（pruneFar が外さない）。なお越える時は、羽柴の備（旗本・本陣・囲み）の名無しで、
  //   斬り合わず画面の外で本人の八十m 外の者から外す（一組六人は残す＝振り返ると備が見える）
  if (left <= 0) return;
  const far = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
  for (const g of rt.army.groups) {
    if (left <= 0) break;
    if (g.team !== me.team || g.isPlayerSquad) continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    let keep = live.length;
    for (const u of live.sort((a, b) => far(b) - far(a))) {
      if (left <= 0 || keep <= 6) break;
      if (u.name || u.isPlayer || u.type === 'busho' || u.type === 'porter' || u.atk || u.target || u.offscreen === false || far(u) < 80) continue;
      try { rt.army.despawn(u); left--; keep--; } catch (e) { /* そのまま */ }
    }
  }
  // 12/15 クラウドか（重さ・m14 鳥取の始め 30秒 生きた兵 266・敵 141）：毛利家編 m14 は側が入れ替わり、羽柴の布陣の備がみな敵になる＝
  //   上の味方の間引きでは足りない。なお越える時は、開戦の時から居た羽柴の布陣の備（段の波の組は除く）の名無しで、
  //   誰とも狙い合わない待つ備の、画面の外で本人の八十m 外の者から外す（味方の間引きと同じ距離・一組六人は残す＝見渡すと備が見える）。織田家編の鳥取は変えない・?k1215tt=0 で前
  if (left <= 0 || !rt.def?.sideFlip || (typeof location !== 'undefined' && /[?&]k1215tt=0(&|$)/.test(location.search))) return;
  const form = rt._ttFormG || (rt._ttFormG = new WeakSet(rt.army.groups.filter((g) => g.team !== me.team)));
  for (const g of rt.army.groups) {
    if (left <= 0) break;
    if (g.team === me.team || !form.has(g)) continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    if (live.some((u) => u.atk || u.target)) continue;   // 斬り合い・狙い合う備は丸ごと残す（待つ備だけ薄くする）
    let keep = live.length;
    for (const u of live.sort((a, b) => far(b) - far(a))) {
      if (left <= 0 || keep <= 6) break;
      if (u.name || u.type === 'busho' || u.type === 'porter' || u.isStruct || u.keepReal || u.atk || u.target || u.offscreen === false || far(u) < 80) continue;
      try { rt.army.despawn(u); left--; keep--; } catch (e) { /* そのまま */ }
    }
  }
}

// 12/23 06:50 UTC クラウド 鳥取の持ち主（台帳 05:00 の【未】★★：開城の前の逆寄せ（K1223JK）の「毛利勢の侍大将」が城道の塀の向こう (58,-31) で
//   行き先 (54,-47) へ二十秒寄れず・三回。新手は組の幅十二で並ぶので、出所（塀の手前と確かめた点）から外れた端の者が塀の向こうに立つ）
//   → 波の兵が八秒で半m も動かず、本人との間に塀があり、画面の外か三十m より遠ければ、本人と塀を挟まない波の仲間の脇へ移す（数・強さ・寄せは同じ）。
//   あわせて波の兵も夜討ちの城兵と同じく本人でない兵の刃を三割五分に（共通の npcTakeMult・★「斬り合う相手が少ない」）。?k1223tw=0 で前
const K1223TTW = !/[?&]k1223tw=0(&|$)/.test(globalThis.location?.search || '');
const K1223WA = !/[?&]k1223wa=0(&|$)/.test(globalThis.location?.search || '');
const K1223TWS = !/[?&]k1223tws=0(&|$)/.test(globalThis.location?.search || '');
const K1224TR = !/[?&]k1224tr=0(&|$)/.test(globalThis.location?.search || '');
const K1224LV = !/[?&]k1224lv=0(&|$)/.test(globalThis.location?.search || '');
const K1225WS = !/[?&]k1225ws=0(&|$)/.test(globalThis.location?.search || '');
const K1225DB = !/[?&]k1225db=0(&|$)/.test(globalThis.location?.search || "");
const K1225WH = !/[?&]k1225wh=0(&|$)/.test(globalThis.location?.search || "");
const K1225DM = !/[?&]k1225dm=0(&|$)/.test(globalThis.location?.search || "");
// 波の出所がカメラに映らないか（battle.js guardSpawn の hidden と同じ物差し：六十二m＋広がりより遠いか、二十八m＋広がりより遠く画面の外）
const _ttFr = new THREE.Frustum(), _ttPV = new THREE.Matrix4(), _ttSph = new THREE.Sphere();
function ttHiddenAt(rt, x, z, rad = 8) {
  const cam = rt.camera; if (!cam) return true;
  const c = cam.position, d = Math.hypot(x - c.x, z - c.z);
  if (d >= 62 + rad) return true;
  if (d < 28 + rad) return false;
  cam.updateMatrixWorld(); _ttPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _ttFr.setFromProjectionMatrix(_ttPV);
  _ttSph.center.set(x, rt.world.heightAt(x, z) + 1, z); _ttSph.radius = rad + 2;
  return !_ttFr.intersectsSphere(_ttSph);
}
if (K1223TTW) { const wt0 = tottori.k780WaveTick;
  tottori.k780WaveTick = function (rt, W, dt) {
    wt0?.call(this, rt, W, dt);
    const g = W?.g, me = rt.player?.u;
    if (!g || !me?.alive) return;
    if (g._ttNpc !== true) { g._ttNpc = true; g.npcTakeMult = 0.35; }
    if (g.routed || (W._ttT ?? -9) > rt.t - 2) return;
    W._ttT = rt.t;
    // 12/23 17:05 UTC クラウド 鳥取の持ち主（act bot --mobile 1645：波が十五人で立つようになった後、五波とも本人の二十二〜四十六m 先の出所に立ったまま寄らず、
    //   本人は使いの供の印で百三十五秒止まり、波の討ち0）：寄せる先（anchor）が出所のままで、本人が aggro 三十m の外だと出所に留まっていた
    //   → 波の寄せる先を二秒ごとに本人の所へ付け替える（本人の所へ歩いて来る・数・強さは同じ）。?k1223wa=0 で前
    //   ただし波の真ん中と本人の間に塀か四m を越える高さの差がある時は付け替えない（1652 で城道の坂の下に十二人が一点に重なった★★）
    const wc = g.count && g.center ? g.center() : null, wOk = wc && Math.abs(rt.world.heightAt(wc.x, wc.z) - me.pos.y) < 4 && !(() => { try { return !!rt.army.wallBetween?.({ x: wc.x, y: rt.world.heightAt(wc.x, wc.z), z: wc.z }, -1, me.pos); } catch (e) { return false; } })();
    if (K1223WA && wOk && g.anchor && Math.hypot(g.anchor.x - me.pos.x, g.anchor.z - me.pos.z) > 4) { g.anchor.x = me.pos.x; g.anchor.z = me.pos.z; g.order = 'attack'; }
    const A = rt.army, P = me.pos, live = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
    // 12/24 03:40 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 0317：開城の前の逆寄せの二波目が本人の六十八〜七十九m 先で塀・高さの差の向こうに残り、
    //   百秒近く寄れず討0・三波目四波目も二十四〜三十八m に立ったまま＝★「斬り合う相手が少なくて退屈」）：波の真ん中が本人の四十m より遠く、
    //   塀か高さの差で寄せ先を付け替えられないまま十秒たったら、映っていない兵だけを本人の前の新しい出所（k780WavePlace）へ移す（数・強さは同じ・warpedOnce）。?k1224tr=0 で前
    if (K1224TR && wc) {
      // 12/24 08:50 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 0836：二〜四波目が本人の三十四〜三十八m 先で塀・高さの差の向こうに百二十秒立ち、
      //   四十m の線の内なので移されず討0）：線を二十m に（?k1224tr2=0 で前の四十m）
      // 12/25 21:10 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 POSLOG 2052 の三本目：逆寄せの五波目が本人の八十七m 東 (84,-75) に出て、
      //   同じ高さ・塀なし（wOk）なので移しの見張りに掛からず、間の尾根か当たりに詰まって六十二m 先 (80〜85,-68) に十三人が一点に重なり百秒寄らず、
      //   本人も (22,-76) で東へ進めず立った＝1753 の二本目の「逆寄せの間に本人が九十秒立つ」と同じ形）
      //   → 波の真ん中が本人の二十m より遠く、十二秒たっても三m も寄って来ない時は、塀・高さの差が無くても「寄れない」とみなし、映っていない兵だけ本人の前の出所へ移す
      //   （映っている兵は動かさない・消さない・数と強さは同じ・warpedOnce）。?k1225ws=0 で前
      const dW = Math.hypot(wc.x - P.x, wc.z - P.z);
      if (K1225WS) {
        if (dW <= 20) { W._ttStall = false; W._ttBest = dW; W._ttBestT = rt.t; }
        else if (W._ttBest == null || dW < W._ttBest - 3) { W._ttBest = dW; W._ttBestT = rt.t; }
        else if (!W._ttStall && rt.t - W._ttBestT >= 12) { W._ttStall = true; W._ttFar = rt.t - 10; rt.flags.ttWaveStall = (rt.flags.ttWaveStall || 0) + 1; }
      }
      const far = dW > (/[?&]k1224tr2=0(&|$)/.test(globalThis.location?.search || '') ? 40 : 20) && (!wOk || !!W._ttStall);
      if (!far) W._ttFar = null; else if (W._ttFar == null) W._ttFar = rt.t;
      else if (rt.t - W._ttFar >= 10) {
        W._ttFar = null;
        const at = tottori.k780WavePlace?.(rt, P);
        if (at && Math.hypot(at.x - P.x, at.z - P.z) < 40) {
          let n = 0;
          for (const u of live) {
            if (!u.offscreen) continue;
            const q = { x: at.x + (Math.random() - 0.5) * 8, z: at.z + (Math.random() - 0.5) * 8 };
            if (rt.world.walkable?.(q.x, q.z) === false) continue;
            if (K1224LV && Math.abs(rt.world.heightAt(q.x, q.z) - P.y) >= 4) continue;   // 12/24 17:50 切岸の上下に散らさない
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z); u.moveTo = null; u.aiT = 0; u.warpedOnce = true; UX(u)._ttSt = { x: q.x, z: q.z, t: rt.t }; n++;
          }
          if (n && g.anchor) { g.anchor.x = P.x; g.anchor.z = P.z; g.order = 'attack'; }
          rt.flags.ttWaveRe = (rt.flags.ttWaveRe || 0) + n;
        }
      }
    }
    const walled = (q) => { try { return !!A.wallBetween?.(q, -1, P); } catch (e) { return false; } };
    let open = null;
    for (const u of live) {
      const S = UX(u)._ttSt;
      if (!S || Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.5) { UX(u)._ttSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
      if (rt.t - S.t < 8 || u.atk || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 6) continue;
      // 12/23 18:45 UTC クラウド 鳥取の持ち主（act bot 1645〜1659 の★★「兵が一息で飛んだ」13回＝この塀越しの移し）：映っている兵（三十m 先でも画面の内）は移さず、
      //   移す先も映っていない仲間の脇か出所に限り、映らない所どうしの意図した移しとして warpedOnce を付ける。?k1223tws=0 で前
      if (K1223TWS ? (!u.offscreen || !walled(u.pos)) : (!(u.offscreen || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 30) || !walled(u.pos))) continue;
      if (open === null) open = live.filter((v) => v !== u && !walled(v.pos) && (!K1223TWS || v.offscreen));
      const v = open.reduce((b, q) => !b || Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < Math.hypot(b.pos.x - u.pos.x, b.pos.z - u.pos.z) ? q : b, null);
      const at = v ? { x: v.pos.x + (Math.random() - 0.5) * 2, z: v.pos.z + (Math.random() - 0.5) * 2 } : MORE2.tottori.fromAt(rt, P, rt.player.yaw ?? 0);
      if (!at || rt.world.walkable?.(at.x, at.z) === false) continue;
      u.pos.x = at.x; u.pos.z = at.z; u.pos.y = rt.world.heightAt(at.x, at.z); u.moveTo = null; u.aiT = 0; if (K1223TWS) u.warpedOnce = true;
      UX(u)._ttSt = { x: at.x, z: at.z, t: rt.t };
      (rt.flags.ttWaveWarp = (rt.flags.ttWaveWarp || 0) + 1);
    }
  };
}

// 12/24 17:50 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1618 の三秒の跡 pos_gyakuyose_1618.txt：逆寄せ六波とも波の十五人が一人も減らず、
//   侍大将は本人の二十〜四十m 先だが三十八〜四十六m 下（切岸の下）か三〜十三m 上（城道の段の上）に立ち、互いに刃が届かない。高さの差四m 越えで寄せる先の付け替え（K1223WA）も掛からず、
//   波は時切れ→次の波、古い波の兵は消えずに本人の二十五m 内に四十二人溜まった）
//   → ①波の兵（侍大将も）で本人と高さの差が四m 以上・六十m 内・映っていない者は、二秒ごとに本人と同じ高さの出所（k780WavePlace）へ移す（数・強さは同じ・warpedOnce）
//     ②時切れ・崩れで次の波に替わった古い波は崩れて退き、映っていない所で消す（開いた枠は次の波に回る）。?k1224lv=0 で前
if (K1224LV) { const wt1 = tottori.k780WaveTick;
  tottori.k780WaveTick = function (rt, W, dt) {
    wt1?.call(this, rt, W, dt);
    const g = W?.g, me = rt.player?.u, F = rt.flags;
    if (!g || !me?.alive) return;
    // 12/24 18:10 UTC（act bot 1801 の三秒の跡：波の間ずっと本人が noTarget＝開城の使いの段の停戦（envoy）で本人の組まで「狙えない」にされたまま。
    //   波の兵は本人の三〜六m に立っても本人を狙えず（nearestEnemy が外す）、六波とも討ち合いが起きなかった＝逆寄せの討0 の根）
    //   → 逆寄せの波の間だけ、本人と本人の組の noTarget を外す（開城の締めは invuln で守る）
    if (!F.ending) for (const u of me.group?.units || [me]) if (u.noTarget && u.alive && !u.gone && (u === me || !u.isStruct)) { u.noTarget = false; F.ttWaveNT = (F.ttWaveNT || 0) + 1; }
    // 18:25 act bot 1815：狙えるようになった十五人が一度に本人へ寄り、四十秒で命が二割を切って『退』で締まり、一戦 484秒 → 波の本人への刃は三割五分（g.dmgMultPlayer・数・本人の刃は同じ）
    if (g.dmgMultPlayer == null) g.dmgMultPlayer = 0.35;
    if ((W._lvT ?? -9) > rt.t - 2) return;
    W._lvT = rt.t;
    const old = F._ttOldWaves || (F._ttOldWaves = []);
    if (!old.includes(g)) old.push(g);
    for (let i = old.length - 1; i >= 0; i--) {
      const og = old[i];
      if (og === g) continue;
      // 18:20 act bot 1808：古い波が画面の内に残り、本人の一〜二m に四十〜六十人溜まった → 替わった波は崩れて退く（逃げる向きは本人から離れる方）
      if (!og.routed) { const oc = og.center?.(); og.noRout = false; og.morale = 0; og.routed = true; og.order = 'flee'; og.focus = null; og.fire = false; if (oc) { const dx = oc.x - me.pos.x, dz = oc.z - me.pos.z, dl = Math.hypot(dx, dz) || 1; og.fleeDir = { x: dx / dl, z: dz / dl }; og.fleeSet = true; } }
      let left = 0;
      for (const u of og.units) { if (!u.alive || u.gone) continue; if (u.offscreen && !u.atk) { try { rt.army.despawn(u); F.ttWaveGone = (F.ttWaveGone || 0) + 1; } catch (e) { left++; } } else left++; }
      if (!left) old.splice(i, 1);
    }
    const P = me.pos, y0 = rt.world.heightAt(P.x, P.z);
    let at = null, n = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.downed || !u.offscreen) continue;
      if (Math.abs(rt.world.heightAt(u.pos.x, u.pos.z) - y0) < 4 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 60) continue;
      if (at === null) { at = tottori.k780WavePlace?.(rt, P) || false; if (at && Math.abs(rt.world.heightAt(at.x, at.z) - y0) >= 4) at = false; }
      if (!at) break;
      const q = { x: at.x + (Math.random() - 0.5) * 6, z: at.z + (Math.random() - 0.5) * 6 };
      const h = rt.world.heightAt(q.x, q.z);
      if (rt.world.walkable?.(q.x, q.z) === false || Math.abs(h - y0) >= 4) continue;
      u.pos.x = q.x; u.pos.z = q.z; u.pos.y = h; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; UX(u)._ttSt = { x: q.x, z: q.z, t: rt.t }; n++;
    }
    if (n) { F.ttWaveLv = (F.ttWaveLv || 0) + n; if (g.anchor) { g.anchor.x = P.x; g.anchor.z = P.z; g.order = 'attack'; } }
  };
}

// 12/26 02:40 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 0209 の三本の二秒の跡：柵の口の段（sortie）の本人の討 0・1・2。本人は命 110 のまま
//   柵の内で『避』『庇』（五歩内の三人で囲まれたと退く共通の頭）を続け、城兵は柵の組に討たれて段が済んだ）。逆寄せの波と同じく、柵の口の段の間は
//   命が半ばより上なら受けて立つ（bot の頭だけ・遊びは同じ・?k1226sd=0 で前）
if (!/[?&]k1226sd=0(&|$)/.test(globalThis.location?.search || '')) { const sd0 = tottori.botDuel;
  tottori.botDuel = (b) => sd0?.(b) ?? (b.flags?.step === 2 && b.phase === 'sortie' && !b.flags.ending && b.player?.u?.hp > b.player.u.maxHp * 0.5 ? true : null);
}
// 12/26 22:55 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 POSLOG 2235 の一本目〔失〕703秒：envoy の続きの段②『千代川の岸へ出た城兵の組を追い返せ』で
//   本人は (0,-69) で『避』（囲まれたと退く共通の頭）のまま速さ0（退き口が塞がる）で十四秒、決死組・岸の城兵の突きを打ち返さず受け 110→14、最後は岸の弓衆の鉄砲で倒れた）。
//   逆寄せの波・柵の口の段と同じく、続きの段の斬り合い（dp の kind fight）の間も命が半ばより上なら受けて立つ（bot の頭だけ・遊びは同じ・?k1226dpd=0 で前）
if (!/[?&]k1226dpd=0(&|$)/.test(globalThis.location?.search || '')) { const dd0 = tottori.botDuel;
  tottori.botDuel = (b) => dd0?.(b) ?? (b.flags?.dp?.on && b.flags.dp.cur?.s?.kind === 'fight' && !b.flags.ending && b.player?.u?.hp > b.player.u.maxHp * 0.5 ? true : null);
}
// 12/24 19:55 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1941 の跡：逆寄せの波の兵は本人の一〜三m で本人を狙うのに、bot は五歩内三人で『囲まれた』と
//   退き（避）続け、六波とも波の討0）。越前・天王寺（botDuel）と同じく、逆寄せの波の間は命が半ばより上なら受けて立つ（bot の頭だけ・遊びは同じ・?k1224bd=0 で前）
if (!/[?&]k1224bd=0(&|$)/.test(globalThis.location?.search || '')) { const bd0 = tottori.botDuel;
  tottori.botDuel = (b) => bd0?.(b) ?? (b._k780j?.wave && !b._k780j.done && b.player?.u?.hp > b.player.u.maxHp * 0.5 ? true : null);
  // 20:05 act bot 1952 の跡（posx）：受けて立っても討0 のまま＝波の間は開城の締め（F.ending）で戦の頭が何もせず返り、本人の二〜三m で本人を狙う新手に一太刀も振らなかった。
  //   波の間は戦の頭から共通の頭（近い敵を討つ）へ譲る（false）
  const bb0 = tottori.botBrain;
  tottori.botBrain = function (b, inp, h) { if (b._k780j?.wave && !b._k780j.done && b.player?.u?.alive) return false; return bb0.call(this, b, inp, h); };
}

// 12/24 04:00 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 0327 の★★「馬に乗ろうとしても乗れなかった」156秒・一回・訳なし）：
//   この戦は始めから徒（11/6 kaito の目・tottoriOnFoot）だが、討たれた城兵の将の馬（共通の空馬 K433）が「乗る」の札を出したまま崖道に留まり、
//   指の端末で乗れない身分の本人が手を伸ばして乗れなかった。長篠城（k1212horse）と同じく、一秒ごとに留まる空馬を駆け去る馬に戻す（乗れない馬に札を出さない）。
//   本人の馬（陣に待たせた馬・kept）はそのまま。?k1224horse=0 で前
if (!/[?&]k1224horse=0(&|$)/.test(globalThis.location?.search || '')) { const up0 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up0.call(this, rt, dt);
    const F = rt.flags;
    if ((F._ttLooseT = (F._ttLooseT || 0) - dt) <= 0) {
      F._ttLooseT = 1;
      for (const o of rt.army?.looseHorses || []) if (!o.kept && o !== rt.player?.loose && (o.lord || o.tame || o.calm)) {
        o.lord = o.tame = o.calm = undefined; o.stay = 0; o.spd = Math.max(o.spd || 0, 4);
        if (o.h?.userData.horse) o.h.userData.horse.spook = 1;
      }
    }
    return r;
  };
}

// 12/27 05:20 UTC クラウド 鳥取の持ち主（act bot 0502-2 の784秒★★『兵が一息で飛んだ』＝下の ?k1225dm と ?k1226wb の映らない所への移し（(-8,-91)→(0,-42)）に warpedOnce が無く、意図した移しを飛びと数えていた）→ 二か所に warpedOnce を付けた（audit が一コマで外す・動きは同じ）
// 12/24 23:00 UTC クラウド 鳥取の持ち主（act bot 1948 の跡 pos_1948_dp2stuck.txt・1957 の posx：開城の使いの段（envoy）の停戦で全部の組に noTarget を付けた後に
//   続きの段（b_depth・『柵へ寄せる城兵の最後の組を討て』『千代川の岸へ出た城兵の組を追い返せ』）が始まるので、本人と本人の組が「狙えない」のまま。
//   岸の城兵は本人を狙えず切岸の上に立ち続け、bot は持ち場 (3,-77) で五百五十〜千二百八十秒動かず時切れ）。逆寄せの波（K1224LV）と同じく、
//   続きの段の斬り合い（kind fight）の間だけ、本人と本人の組の noTarget を外し、その段の組の兵（降参・深手・名乗りの輪を除く）も狙える者に戻して本人へ寄せる（hunt）。?k1224dpn=0 で前
if (!/[?&]k1224dpn=0(&|$)/.test(globalThis.location?.search || '')) { const up1 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up1.call(this, rt, dt);
    const F = rt.flags, C = F.dp?.on ? F.dp.cur : null, me = rt.player?.u;
    if (!C || C.s?.kind !== 'fight' || F.ending || rt.over || !me?.alive || F.step < 3) return r;
    if ((F._ttDpnT = (F._ttDpnT || 0) - dt) > 0) return r;
    F._ttDpnT = 1;
    for (const u of me.group?.units || [me]) if (u.noTarget && u.alive && !u.gone && !u.isStruct && !u.woundOut && !u.surrender && !u.duelW) { u.noTarget = false; F.ttDpNT = (F.ttDpNT || 0) + 1; }
    for (const g of C.groups || []) {
      if (!g || g.team === me.team) continue;
      let n = 0;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.dying || u.downed) continue;
        n++;
        if (u.noTarget && !u.woundOut && !u.surrender && !u.duelW && !u.invuln) { u.noTarget = false; u.aiT = 0; F.ttDpNT = (F.ttDpNT || 0) + 1; }
      }
      if (n && !g.routed && !g.focus) { g.focus = me; g.aggro = Math.max(g.aggro || 0, 18); g.seekRange = Math.max(g.seekRange || 0, 50); if (g.order === 'hold') g.order = 'attack'; }
    }
    // 12/25 22:40 UTC クラウド 鳥取の持ち主（18:10 の【未】(a)(b)：act bot 1740 の跡 pos_1740_dp2stuck.txt＝続きの段②『千代川の岸へ出た城兵の組を追い返せ』で、
    //   残った『岸の弓衆』二人が本人の二十五m 内で attack のまま寄らず射ず、本人の討が四百七十四秒から千二百八十秒まで動かず、K1489 の段の待ちで七分の打ち切りも回らなかった）：
    //   続きの斬り合いの段で討が三十秒動かず、段の組に残るのが弓・鉄砲だけの時、その射手は脇差を抜いて本人へ寄る（共通の drawSidearm・消さない・数は同じ）。?k1225db=0 で前
    if (K1225DB && rt.army?.drawSidearm) {
      const k = rt.stats?.kills || 0;
      if (F._ttDbC !== C || F._ttDbK !== k) { F._ttDbC = C; F._ttDbK = k; F._ttDbT = rt.t; }
      else if (rt.t - F._ttDbT >= 30) {
        const left = []; let melee = 0;
        for (const g of C.groups || []) if (g && g.team !== me.team) for (const u of g.units) {
          if (!u.alive || u.gone || u.dying || u.downed || u.fleeing || u.surrender) continue;
          if ((u.type === 'bow' || u.type === 'gun') && !u.sidearm && !u.mounted) left.push(u); else melee++;
        }
        if (left.length && !melee) {
          for (const u of left) { try { u.perch = null; rt.army.drawSidearm(u); u.target = me; u.watch = null; u.aiT = 0; F.ttDpSide = (F.ttDpSide || 0) + 1; } catch (e) { /* 抜けなければそのまま */ } }
          F._ttDbT = rt.t;
        } else if (K1225DM && melee && melee <= 4) {
          // 12/25 23:45 UTC クラウド 鳥取の持ち主（act bot 2332-3 の跡 pos_2332_3_dp2stuck.txt＝1740 と同じ段②で、残ったのは弓でなく『岸の弓衆』の足軽二人＝上の脇差の手は掛からず、
          //   二人は本人の二十五m 内で attack のまま寄らず、討23 のまま五百五十四秒から千二百八十秒まで時切れ）：残りが四人以下で討が三十秒動かない時、
          //   カメラに映っていない残りの兵だけを、逆寄せと同じ映らない出所（k780WavePlace＝本人の後ろ・脇の歩ける所）へ移して本人へ向かわせる。映っている兵は動かさず消さない。?k1225dm=0 で前
          const at = tottori.k780WavePlace(rt, me.pos);
          if (at && ttHiddenAt(rt, at.x, at.z, 4)) {
            for (const g of C.groups || []) if (g && g.team !== me.team) for (const u of g.units) {
              if (!u.alive || u.gone || u.dying || u.downed || u.fleeing || u.surrender || u.mounted) continue;
              if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 6 || !ttHiddenAt(rt, u.pos.x, u.pos.z, 2)) continue;
              u.pos.x = at.x + (Math.random() - 0.5) * 3; u.pos.z = at.z + (Math.random() - 0.5) * 3; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
              u.perch = null; u.target = me; u.watch = null; u.aiT = 0; u.warpedOnce = true; F.ttDpMv = (F.ttDpMv || 0) + 1;
            }
          }
          F._ttDbT = rt.t;
        }
      }
    }
    return r;
  };
}

// 12/26 07:25 UTC クラウド 鳥取の持ち主（06:25 の【未】：act bot 0625-2 の〔失〕1280秒＝段②『千代川の岸へ出た城兵の組を追い返せ』で残った
//   『岸の弓衆』二人が attack のまま寄らず、印は持ち場 (2,-77) を指したまま、討18 が四百七十四秒から動かず、段の負けの刻も七分の打ち切りも回らなかった
//   ＝上の脇差（?k1225db）と映らない所からの寄せ（?k1225dm）は、二人が映っている・塀の向こうで掛からなかった）：
//   続きの斬り合いの段で討が四十五秒動かず、段の組に残る歩ける兵が三人以下で本人の十二m 内に誰も来ない時は、印をその一番近い兵へ向け直す（本人が討ちに行ける）。
//   さらに四十五秒（合わせて九十秒）動かなければ、残りは背を向けて城へ退く（追い返した・消さない・歩いて退く）とし、段を済ませる（共通の T.noFoe）。?k1226kb=0 で前
const K1226WB = !/[?&]k1226wb=0(&|$)/.test(globalThis.location?.search || '');
const K1226CAP = !/[?&]k1226cap=0(&|$)/.test(globalThis.location?.search || '');
if (!/[?&]k1226kb=0(&|$)/.test(globalThis.location?.search || '')) { const up4 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up4.call(this, rt, dt);
    const F = rt.flags, C = F.dp?.on ? F.dp.cur : null, me = rt.player?.u;
    if (!C || C.s?.kind !== 'fight' || F.ending || rt.over || !me?.alive || F.step < 3) { F._ttKb = null; return r; }
    if ((F._ttKbT = (F._ttKbT || 0) - dt) > 0) return r;
    F._ttKbT = 1;
    const k = rt.stats?.kills || 0;
    if (!F._ttKb || F._ttKb.C !== C || F._ttKb.k !== k) { F._ttKb = { C, k, t: rt.t, t0: rt.t, pin: false }; return r; }
    const left = [];
    for (const g of C.groups || []) if (g && g.team !== me.team) for (const u of g.units) {
      if (!u.alive || u.gone || u.dying || u.downed || u.fleeing || u.surrender) continue;
      left.push(u);
    }
    if (!left.length || left.length > 3 && !K1226WB) return r;
    let near = null, bd = 1e9;
    // 12/26 19:15 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 POSLOG 1858 の三本で二本〔失〕：段①『柵へ寄せる城兵の最後の組』の
    //   決死組八人が柵・塀の向こう（印 (49,-75)・本人 (55〜77,-73〜-78) の六〜二十m）に attack のまま残り寄れず、本人も斬れず、討15 が六百四十四秒から千六十九秒まで動かず、
    //   その間ずっと決死組の鉄砲二挺が塀越しに撃ち続けて（鉄砲 425）倒した。残りが四人より多いので上の三人以下の手は掛からなかった）：
    //   残りが四人より多い時も、塀の向こうの兵は「近い」に数えない。四十五秒動かなければ映っていない塀の向こうの兵だけを本人の後ろ・脇の歩ける所（逆寄せと同じ出所）へ移して斬り合わせ、
    //   九十秒なら残りは城へ歩いて退く（消さない）。映っている兵は動かさない。?k1226wb=0 で前
    const many = left.length > 3, wb = (u) => many && rt.army.wallBetween?.(me.pos, -1, u.pos, false);
    for (const u of left) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < bd && !wb(u)) { bd = d; near = u; } }
    if (!near) for (const u of left) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < bd) { bd = d; near = u; } }   // 皆が塀の向こうなら一番近い兵
    // 12/26 20:05 UTC クラウド 鳥取の持ち主（act bot 1943 の三本目〔失〕1324秒：段①『柵へ寄せる城兵の最後の組』で決死組五人・木戸の城兵一人が本人の十二m 内に
    //   attack のまま居続けるが寄らず（寄0）、本人は孤立の退き（避）を繰り返し、討15 が七百四十三秒から千三百二十四秒まで動かなかった。近くに居る間は時計を戻すので、
    //   向け直しも退きも一度も掛からなかった）：討が百五十秒動かなければ、近くに兵が居ても九十秒と同じに残りを城へ歩いて退かせ段を済ませる（消さない）。?k1226cap=0 で前
    const cap = K1226CAP && rt.t - (F._ttKb.t0 ?? F._ttKb.t) >= 150;
    if (bd < 12 && !wb(near) && !cap) { F._ttKb.t = rt.t; return r; }   // 斬り合っている間は待つ
    const st = cap ? Math.max(90, rt.t - F._ttKb.t) : rt.t - F._ttKb.t;
    if (many && st >= 45 && !F._ttKb.mv && !cap) {
      F._ttKb.mv = true;
      const at = tottori.k780WavePlace(rt, me.pos);
      if (at && ttHiddenAt(rt, at.x, at.z, 4)) for (const u of left) {
        if (u.mounted || !wb(u) && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 12 || !ttHiddenAt(rt, u.pos.x, u.pos.z, 2)) continue;
        u.pos.x = at.x + (Math.random() - 0.5) * 3; u.pos.z = at.z + (Math.random() - 0.5) * 3; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
        u.perch = null; u.target = me; u.watch = null; u.aiT = 0; u.moveTo = null; u.warpedOnce = true; F.ttKbMv = (F.ttKbMv || 0) + 1;
      }
    }
    if (st >= 45 && !F._ttKb.pin && near && bd < 120) {
      F._ttKb.pin = true; C.goal = { x: near.pos.x, z: near.pos.z };
      rt.marker('dp', { x: near.pos.x, z: near.pos.z }, near.group?.name || '岸の城兵', { h: 3 });
      F.ttKbPin = (F.ttKbPin || 0) + 1;
    }
    if (st >= 90 && k > 0) {
      for (const g of C.groups || []) if (g && g.team !== me.team && !g.routed) {
        const c = g.center?.() || near.pos, dx = CASTLE.x - c.x, dz = CASTLE.z - c.z, L = Math.hypot(dx, dz) || 1;
        g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.focus = null; g.fire = false; g.fleeDir = { x: dx / L, z: dz / L }; g.fleeSet = true;
        for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut) { u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.charging = false; u.moveTo = null; }
      }
      if (C.k89) C.k89.noFoe = true;
      C.goal = C.at;
      F.ttKbBack = (F.ttKbBack || 0) + 1; if (cap) F.ttKbCap = (F.ttKbCap || 0) + 1; F._ttKb = null;
    }
    return r;
  };
}

// 12/25 15:55 UTC クラウド 鳥取の持ち主（台帳 13:10 の【未】envoy の時切れ〔失〕：act bot --mobile 描かず THREE_LOCAL 1529 の三本目 pos6＝使いの段が 427秒に始まり、
//   停戦の後も『木戸の上の城兵』『吉川経家の本陣の備 二』が attack のまま城道 (-22〜-3,-62〜-74) に十五〜四十人で詰め、使いの侍が (-14,-69) から千五十秒まで進まず、
//   本人も noTarget で斬れず討15 のまま五百五十秒止まった）：使いが木戸に着くまで（続きの段・逆寄せの間を除く）、一秒ごとに停戦を見直し、

//   attack・path に戻った城方の組は槍を引いて木戸の内（使いを迎える列と同じ所）へ退かせる（消さない・数は同じ・歩いて退く）。?k1225ce=0 で前
if (!/[?&]k1225ce=0(&|$)/.test(globalThis.location?.search || '')) { const up2 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up2.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (F.step !== 3 || F.envArrived || F.k652m === 'on' || F.ttJikanOn || F.ending || rt.over || !me?.alive || (F.dp?.on && F.dp.cur)) return r;
    if ((F._ttCeT = (F._ttCeT || 0) - dt) > 0) return r;
    F._ttCeT = 1;
    let k = 0;
    for (const g of rt.army.groups) {
      if (!g || g.team === me.team || g === F.env || !g.count || g.routed) continue;
      if (g.order !== 'attack' && g.order !== 'path' && !g.focus) continue;
      const at = { x: GATE.x + ((k % 3) - 1) * 7, z: GATE.z - 16 - Math.floor(k / 3) * 5 }; k++;
      g.order = 'hold'; g.focus = null; g.aggro = 0; g.seekRange = 0; g.fire = false;
      g.path = null; g.pathIdx = 0; g.onArrive = null; g.noRout = true;
      g.anchor = at; g._slotFit = null;
      for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.charging = false; u.noTarget = true; u.moveTo = null; }
      F.ttCeaseN = (F.ttCeaseN || 0) + 1;
    }
    return r;
  };
}

// 12/25 18:30 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 POSLOG 1753 の三本目〔失〕1280秒・跡 docs/evidence_cloud_1225/tottori_1820/pos_1753_3.txt）：
//   開城の使いの段が 541秒に始まり、使いの侍は折れ (-22,-66) まで来た後、城道の折れを逆に (42,-51)→(-15,-36) と麓へ下り、案内の印も本人もそれを追って
//   千二百八十秒まで木戸へ着かなかった（使いの列は一人・道の歩み columnWay は行き先が後ろの区間にあると折れを逆に歩く）。
//   → 使いが木戸に着くまで、一秒ごとに使いの道の上の一番先の所を覚え、そこから六m より後ろへ戻ったら、行き先（要）と道の番号をその一番先の所の前へ戻す
//   （消さない・飛ばさない・歩いて登り直す）。?k1225eb=0 で前
if (!/[?&]k1225eb=0(&|$)/.test(globalThis.location?.search || '')) { const up3 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up3.call(this, rt, dt);
    const F = rt.flags, g = F.env;
    if (F.step !== 3 || !g || F.envArrived || F.k652m === 'on' || F.ending || rt.over || !F.envLengths || !g.path) return r;
    if ((F._ttEbT = (F._ttEbT || 0) - dt) > 0) return r;
    F._ttEbT = 1;
    const e = g.units[0];
    if (!e?.alive || e.gone || e.dying || e.downed) return r;
    const q = escortRoadPosition(F, e.pos, F._ttEbRoad || (F._ttEbRoad = {}));
    if (!(q.distance >= 0)) return r;
    if (F._ttEbBest == null || q.distance > F._ttEbBest) { F._ttEbBest = q.distance; return r; }
    if (q.distance >= F._ttEbBest - 6) return r;
    const L = F.envLengths, best = F._ttEbBest;
    let i = 1;
    while (i < L.length - 1 && L[i] <= best + 0.5) i++;
    const at = escortRoadPoint(F, Math.min(best + 3, L[L.length - 1]), {});
    g.order = 'path'; g.pathIdx = Math.max(g.pathIdx || 0, i); g.anchor.x = at.x; g.anchor.z = at.z; g._slotFit = null;
    if (!F.envWaiting) g.speed = ENV_SPEED;
    e.moveTo = null;
    F.ttEnvBack = (F.ttEnvBack || 0) + 1;
    return r;
  };
}

// 12/26 01:20 UTC クラウド 鳥取の持ち主（台帳 00:10・00:17 の【未】envoy の時切れ〔失〕の三型目：pos_2332_2＝使いの侍が最後の折れ (-22,-66) から木戸 (10,-80) への
//   道の途中 (-7,-72) で四百八十六秒から千二百八十秒まで止まり、本人も三m 脇で待ち続けた。0038 の三本（POSLOG_X で使いの要・道の番号・合図待ち・周りの兵）では起きず根は未）：
//   使いが木戸に着くまで、本人が使いの十四m 内に居て待ちでもないのに、使いの道の上の進みが二十秒で一・五m に届かない時は、
//   ①使いの三・五m 内の城方の組を槍を引かせて木戸の内へ退かせ（消さない・歩いて退く）、②使いの組の合図待ち・後列待ち・押しの待ちを解き、
//   ③要を使いの今の所から道の先三m へ置き直す（飛ばさない・歩いて進む）。一度で動かなければ二十秒ごとに繰り返す。?k1226ek=0 で前
if (!/[?&]k1226ek=0(&|$)/.test(globalThis.location?.search || '')) { const up4 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up4.call(this, rt, dt);
    const F = rt.flags, g = F.env, me = rt.player?.u;
    if (F.step !== 3 || !g || F.envArrived || F.k652m === 'on' || F.ending || rt.over || !F.envLengths || !g.path || !me?.alive) return r;
    if ((F._ttEkT = (F._ttEkT || 0) - dt) > 0) return r;
    F._ttEkT = 1;
    const e = g.units[0];
    if (!e?.alive || e.gone || e.dying || e.downed) return r;
    const q = escortRoadPosition(F, e.pos, F._ttEkRoad || (F._ttEkRoad = {}));
    if (!(q.distance >= 0)) return r;
    const near = Math.hypot(me.pos.x - e.pos.x, me.pos.z - e.pos.z) <= 14;
    if (F.envWaiting || !near || F._ttEkD == null || q.distance > F._ttEkD + 1.5) { F._ttEkD = q.distance; F._ttEkAt = rt.t; return r; }
    if (rt.t - F._ttEkAt < 20) return r;
    F._ttEkD = q.distance; F._ttEkAt = rt.t;
    let k = 0;
    for (const o of rt.army.groups) {
      if (!o || o === g || o.team === me.team || !o.count) continue;
      if (!o.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z) <= 3.5)) continue;
      const at = { x: GATE.x + ((k % 3) - 1) * 7, z: GATE.z - 16 - Math.floor(k / 3) * 5 }; k++;
      o.order = 'hold'; o.focus = null; o.aggro = 0; o.seekRange = 0; o.fire = false;
      o.path = null; o.pathIdx = 0; o.onArrive = null; o.noRout = true; o.anchor = at; o._slotFit = null;
      for (const u of o.units) { u.target = null; u.atk = null; u.swing = null; u.charging = false; u.noTarget = true; u.moveTo = null; }
    }
    const L = F.envLengths, ahead = Math.min(q.distance + 3, L[L.length - 1]);
    let i = 1;
    while (i < L.length - 1 && L[i] <= ahead) i++;
    const at = escortRoadPoint(F, ahead, {});
    g.order = 'path'; g.pathIdx = Math.max(g.pathIdx || 0, i); g.anchor.x = at.x; g.anchor.z = at.z; g._slotFit = null;
    g.signalUntil = 0; g._waitT = 0; g.pressureWait = 0; g.speed = ENV_SPEED;
    e.moveTo = null; e.target = null; e.atk = null;
    F.ttEnvKick = (F.ttEnvKick || 0) + 1;
    return r;
  };
}

// 12/27 03:20 UTC クラウド 鳥取の持ち主（台帳 12/27 00:50 の【未】：使いが木戸に着いた後、続きの段の間に逃げる城兵が肩に触れたまま城道を下ると、
//   押し合いでその速さのまま一緒に流され、木戸から三十m 下 (-21,-59)〜(-23,-66) に立ったまま戻らない。歩みを付けて戻す直しは押しに乗って効かなかった）：
//   使いが着いた後は、使いの組の者の二m 内に城方が居る間だけ、その者を前のコマの所に留める（城方の押しで流されない。城方の側は使いの押しで脇へ退く）。
//   城方が居ない時は留めない（持ち場へ歩く足はそのまま）。消さない・飛ばさない。?k1227ep=0 で前
if (!/[?&]k1227ep=0(&|$)/.test(globalThis.location?.search || '')) {
  const hold = (rt) => {
    const F = rt.flags, g = F.env, A = rt.army;
    if (!g || !F.envArrived || rt.over || !A?.forNear) return;
    const P = F._ttPins || (F._ttPins = new Map());
    for (const u of g.units) {
      if (!u?.alive || u.gone || u.dying || u.downed) continue;
      // POSLOG_X（0319 の二本目）で見ると、着いた後の流れの主は押しでなく、使い（傷を与えない・狙われない）が寄った城兵を的に取って追い歩く事だった（tg1 のまま (7,-79)→(14,-82)）＝的を持たせない
      if (u.target || u.atk || u.charging) { u.target = null; u.atk = null; u.charging = false; F.ttEnvTg = (F.ttEnvTg || 0) + 1; }
      let foe = false;
      A.forNear(u.pos.x, u.pos.z, 2, (o) => { if (!foe && o !== u && o.alive && o.team !== u.team && !o.isStruct && (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2 < 4) foe = true; });
      const pin = P.get(u);
      if (foe && pin && Math.hypot(u.pos.x - pin.x, u.pos.z - pin.z) < 1.5) {
        u.pos.x = pin.x; u.pos.z = pin.z;
        if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
        F.ttEnvPin = (F.ttEnvPin || 0) + 1;
      } else if (pin) { pin.x = u.pos.x; pin.z = u.pos.z; } else P.set(u, { x: u.pos.x, z: u.pos.z });
    }
  };
  const up5 = tottori.update;
  tottori.update = function (rt, dt) {
    const r = up5.call(this, rt, dt);
    if (!rt.flags.ending) hold(rt);
    return r;
  };
  // 逆寄せ（k780）の間は戦の update が止まり F.ending も立つ（0323 の一本目：その間に的を取って (7,-79)→(25,-80) へ流れた）＝毎コマ回る口でも留める
  const kh = tottori.k780HoldTick;
  tottori.k780HoldTick = function (rt, dt) { if (kh) kh.call(this, rt, dt); hold(rt); };
}

// 12/27 06:10 UTC クラウド 鳥取の持ち主（act bot --mobile 0538・0600 の二本とも「馬に乗れる場面がなかった」★／「馬に乗ろうとしても乗れなかった」★★ 162秒・訳なし）：
//   この戦は始めから徒（11/6 kaito の目・tottoriOnFoot）で、留まる空馬も一秒ごとに駆け去らせている（?k1224horse）のに、bot の頭は R を押して馬を探しに行った。
//   佐和山（徒で登る戦）と同じく、bot はこの戦で馬に手を出さない（bot の頭だけ・遊びは同じ）。?k1227bm=0 で前
if (!/[?&]k1227bm=0(&|$)/.test(globalThis.location?.search || '')) tottori.botMountAllowed = () => false;
