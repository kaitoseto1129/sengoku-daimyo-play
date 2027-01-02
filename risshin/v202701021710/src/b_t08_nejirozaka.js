// ======================================================================
// 豊臣編　根白坂の戦い（天正十五年四月十七日の夜）
// 豊臣秀長の大軍が日向の高城を囲む。宮部継潤は高城の南の根白坂に、空堀と板塀の砦を築いて島津の後詰を待ち受けた。
// 島津義久・義弘・家久らは夜にこの砦へ総がかりで攻めたが、宮部勢は持ちこたえ、藤堂高虎らの助けが来て島津は退いた。
// この負けで島津は降る道へ進む。
// 自分は部将として宮部の砦の一つの塀を受け持つ。塀に付く → 塀の上で押し返す（南と東の塀） → 破られた塀を塞ぐ → 援けまで持つ → 最後に斬り込む島津忠隣を討つ → 夜明け。
// 兵数（docs/battle_refs/t08_nejirozaka.md）：砦の宮部勢およそ一万、島津勢およそ三万五千。秀長の本隊は救援を止め（尾藤知宣の進言）、藤堂高虎・戸川達安が助け、黒田・小早川が島津の横を突いた。
// 島津の大将（義久・義弘）は坂の下の陣を動かない。前に出て討死したのは島津忠隣・猿渡信光ら。
// 向き：砦は台地の端。塀は z=0 に東西へ。島津は南（+z）の坂の下（小丸川の側の田）から登ってくる。寸法は推定。
// 地形：国土地理院の標高（prototype/tools/dem.mjs の nejirozaka）を切り出す前の、手書きの台地。
// ======================================================================
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { NEJIROZAKA_MIYABE_KACCHU } from './kacchu_data.js';
import { nobori, jinmaku, yagura, tawara, kagaribi, shogi, hut, hyoro, nabe, campfire, kagaribiBatch, farFireDots } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { nm, wallLine, prewarmLooks } from './bhelp.js';
import { startWallClimb } from './siege_ladder.js';   // 12/12 塀の段のよじ登り（kabeClimb）
import { allyGroup, enemyGroup, SH, shSide, sideDepth } from './t08_nejirozaka/side.js';   // K661：側の入れ替え（s06 島津編）
import { KIT } from './b_nagashinojo.js';
import { addSite } from './map_sites.js';
import { STAGES } from './stages.js';
import { depthStart, depthTick, rest, fight, hold, move, depthBot, depthJump, preFoes } from './b_depth.js';
import { depthRout, depthTaishoDown } from './army_depth.js';
import { withGuard } from './toyo_bot.js';
import { goalsTick } from './hud_goals.js';
import { revealName } from './battle_intel.js';
import { k712FarSpot } from './spawn_sight.js';
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 11）：段の中身は t08_nejirozaka/ に一段一ファイル
import * as jinchi from './t08_nejirozaka/jinchi.js';       // 始まり：夕暮れの砦の見回り・北の高城の囲みの遠景
import * as shuryoku from './t08_nejirozaka/shuryoku.js';
import { T08_DEPTH } from './t08_nejirozaka/depth.js';   // 軍勢の厚み（布陣図の兵数の比）
import { takatoMemCap } from './takato/memcap.js';   // K564：記憶の上限（携帯）
import { keepAllyTrim } from './tedorigawa/yasumi.js';   // 12/19 23 UTC クラウド t08：味方の布陣の待ちの備も上限の内へ
import { isTouch } from './touch.js';
import { NW } from './t08_nejirozaka/wide.js';   // 12/09 クラウドわ K834：砦と坂の上は絵図のまま、外の野だけ倍（?k824=0 で前）
import { FUJIN } from './fujin_layout.js';
import { FUJIN_TABLE } from './fujin_table.js';
import { FILL } from './fujin_fill_data.js';
// 12/19 15:10 UTC クラウド t08（13:05 の【次の回の一番】①：act bot 1258 の 450秒、段5 で本人を的にした『島津義弘の備』は、布陣の表の『寄せの大軍 島津義弘ほか』から
//   広い戦場（wide_field.js）が名を付け、大将『島津義弘』をもう一人立てていた＝天正十五年の名乗りは義珍（kaito 十4 名乗りは年に合わせる）で、坂の下の本陣の『島津義珍』と同じ人が二人。
//   照らしの足し（fujin_fill_data.js）の『島津義弘の寄せの大軍』も同じ）：この戦だけ、表の大将を『島津の寄せの衆（義珍の手）』に（名のある大将を立てず、組の名は『寄せの大軍』）、
//   足しの備も『島津の寄せの大軍』で大将を立てない。兵の数・置き場・旗は同じ。?k1219t08yh=0 で前
const K1219YH = !(typeof location !== 'undefined' && /[?&]k1219t08yh=0\b/.test(location.search));
if (K1219YH) {
  for (const s of FUJIN_TABLE.t08_nejirozaka?.sides || []) for (const r of s.rows || []) if (r.taisho === '島津義弘ほか') r.taisho = '島津の寄せの衆（義珍の手）';
  for (const f of FILL.t08_nejirozaka || []) if (f.lead === '島津義弘') { f.name = '島津の寄せの大軍'; f.lead = null; }
}
// 11/29 01:35 UTC クラウド t08 持ち主（K564・iPhone 高）：携帯の描かずの数えで 60〜90秒 284（上限250）＝布陣の表が砦の後ろ三十〜九十m に
//   羽柴の後詰の小さい備（六〜七人）を二十余り立て、みな本人の百m 内・前に見えるので記憶の上限では外せない → 田野・天王寺岡山口と同じく携帯だけ表の空きを三十引く（パソコンは tRoomPC 0＝今まで通り）
if (FUJIN.t08_nejirozaka) Object.assign(FUJIN.t08_nejirozaka, { tRoom: -30, tRoomPC: 0 });
// 12/12 04:40 UTC クラウド t08 持ち主（天王寺の関所 tennoji_gate T=180：点64・斬り合う 4〔天王寺 22〕。土橋の塀の段〔段4・71秒〕は敵 84 が百m 内にいて斬り合い 0）：
//   表の前の二つの塊（島津の寄せの後ろ 02・03）は塀の段で堀の外（z30）に立ったままで、塀に寄せて来なかった。史実の夜討ちは空堀を越えて板塀に取り付いた。
//   塀の段（4・5）だけ、その二つを空堀を越えた塀の際（x ±16・z 2.5）まで小走り（3.6）で寄せ、塀越しに宮部の槍・鉄砲と突き合わせる（兵は増やさない・夜明けの退きは前のまま）。
//   s06（島津編）は読み込みの時に写した別の行なので変わらない。?k1212kabe=0 で前
if (FUJIN.t08_nejirozaka && !(typeof location !== 'undefined' && /[?&]k1212kabe=0\b/.test(location.search))) {
  FUJIN.t08_nejirozaka.rows = FUJIN.t08_nejirozaka.rows.map((r) => ((r.key === 'nzS02' || r.key === 'nzS03') && r.moves?.length
    ? { ...r, moves: [{ ...r.moves[0], when: (rt) => (rt.flags.dp?.i ?? -1) >= 4 && (rt.flags.dp?.i ?? -1) < 6 && !rt.flags.retreating, x: r.key === 'nzS02' ? -16 : 16, z: 2.5, speed: 3.6 },
      { ...r.moves[0], when: (rt) => (rt.flags.dp?.i ?? -1) >= 6 && !rt.flags.retreating }, ...r.moves.slice(1)] } : r));   // 破れ口の段（6）からは元の堀の外（z30）へ戻す（坂へ出る本人の背に塊を残さない・act bot 297秒の倒れ）
}
import * as honjin from './t08_nejirozaka/honjin.js';       // 二巡：秀長と尾藤知宣・島津義久と家久の本陣   // 後半：右の堀（家久）→ 土橋へ戻る（義珍）→ 援け

const K1211T = !(typeof location !== 'undefined' && /[?&]k1211t=0\b/.test(location.search));   // 12/11 kaito_play_1211 の直し（?k1211t=0 で前）
// 12/12 15:40 UTC クラウド t08 持ち主（天王寺の関所 T=240：点65 ✕・斬り合う 6／天王寺 25。描かずの数えで塀の段の71秒、塀際 z4〜6 に寄せた表の島津の塊
//   〈寄せの後ろ 02・03〉の四十余人が的0 のまま立ち尽くし、塀の内の宮部・羽柴の後詰と刃を交えなかった＝塀越しの斬り合いは共通の作りで起きない）：
//   史実の夜討ちは梯子と素手で板塀を越えた（台詞「梯子を掛けおった」）。塀の段（4・5）だけ、塀際の表の塊の槍・侍を二秒に三人ずつ共通のよじ登り（siege_ladder.js）で越えさせ、
//   越えた者は塀の内の近い表の味方の備（羽柴の後詰。本人・宮部の手は除く）へ斬りかかる。内に越えた者は同時に十六人まで（負けの数え F.inside は表の塊を数えないので変わらない）。兵は増やさない。?k1212kc=0 で前
const K1212KC = !(typeof location !== 'undefined' && /[?&]k1212kc=0\b/.test(location.search));
const K0102TN = typeof location === 'undefined' || !/[?&]k0102tn=0(&|$)/.test(location.search || '');   // 1/02 忠隣の印を留めている間は場所の印に（docs/specs/k0102_via_na.md）
const K1212TADA = !(typeof location !== 'undefined' && /[?&]k1212tada=0\b/.test(location.search));   // 12/12 忠隣の馬の撃ち倒しを繰り返す（?k1212tada=0 で前）
const WALL_Z = 0;                 // 板塀の線
const WALL_X = 46;                // 塀の東西の端
const MOAT = { z: 7, hw: 3.6, d: 2.2 };   // 塀の前の空堀（土橋は x の ±4）
const EAST_MOAT = { x: WALL_X + 7, z0: -50, z1: 7, hw: 3.6, d: 1.6 }; // 右の堀は東の板塀の外（寸法は推定）
const BREACH = { x: 0, z: WALL_Z };       // 破られる塀（土橋の奥）
const POST = { x: 0, z: -5 };             // 自分の受け持ちの塀の内
const ROAD = [[0, 150], [2, 100], [0, 60], [0, 14], [0, -70]].map(NW.fp);   // K834：坂の下と砦の後ろは野の倍

// 11/21 K516：英語の時だけ字の表を読む（i18n_nejirozaka.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
if (isEn()) import('./i18n_nejirozaka.js').then((m) => addEn(m.default)).catch(() => {});
const SHIMAZU = { armor: 0x1e1c1c, lace: 0x3a3a3a, flag: 'shimazu' };
const MIYABE = { armor: 0x2a2622, flag: 'toyotomi' };
const TODO = { armor: 0x2a2622, flag: 'todo' };
const UKITA = { armor: 0x2a2622, flag: 'ukita' };
const KURODA = { armor: 0x24221f, flag: 'kuroda' };
const KOBA = { armor: 0x24221f, flag: 'kuki' };   // 左三つ巴（小早川家）
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n });
const sstep = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
const eastMoatDepth = (x, z) => {
  const dx = Math.abs(x - EAST_MOAT.x);
  if (dx >= EAST_MOAT.hw || z <= EAST_MOAT.z0 || z >= EAST_MOAT.z1) return 0;
  return EAST_MOAT.d * Math.cos(dx / EAST_MOAT.hw * Math.PI / 2)
    * sstep((z - EAST_MOAT.z0) / 4) * sstep((EAST_MOAT.z1 - z) / 4);
};

// 台地（砦）は高さ二十二。塀の前から南へ下り、坂の下は田（高さ二）。砦の後ろは丘へ緩く上る
function height(x, z) {
  let h = 22 - 20 * sstep((z - 2) / 70);
  // 砦の左右は台地の縁。東西の寄せ道は崖の上の肩に残す（寸法は推定）。
  h -= 10 * sstep((Math.abs(x) - 82) / 22) * (1 - sstep((z - 25) / 60));
  h += Math.max(0, -z - 60) * 0.12;
  h += 0.35 * Math.sin(x * 0.06 + 0.4) * Math.cos(z * 0.05) + 0.25 * Math.sin(z * 0.09 - x * 0.04);
  // 空堀：塀の前を東西に。土橋の所は掘らない
  const dz = Math.abs(z - MOAT.z), ax = Math.abs(x);
  if (dz < MOAT.hw && ax > 4 && ax < WALL_X + 4) {
    const across = Math.cos((dz / MOAT.hw) * Math.PI / 2);
    h -= MOAT.d * across * sstep((ax - 4) / 1.5) * sstep((WALL_X + 4 - ax) / 2);
  }
  return h - eastMoatDepth(x, z);
}
const inFort = (p) => p.z < WALL_Z - 1.5 && p.z > -60 && Math.abs(p.x) < WALL_X;

// 11/28 クラウド t08 持ち主（K712）：坂へ打って出た段の寄せは坂の下の端から上って来る。寄せが皆まだ本人の四十m より遠い間は、待つのを放置に数えない
const farFoes = (r, C) => { const P = r.player?.u?.pos; if (!P) return false; let any = false; for (const g of C.groups || []) { if (!g.count || g.routed) continue; any = true; const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) < 40) return false; } return any; };
function ctx(rt) {
  const F = rt.flags;
  return { faction: 'shimazu', flag: 'shimazu', armor: SHIMAZU.armor, dmg: 0.6, mass: 180, scale: 2, fixedSpawn: true, k712Far: (r) => { const k = r.flags.dp?.cur?.s?.kind; return k === 'hold' || (r.player?.u?.pos?.z ?? 0) < 15; },   // 11/28 20:30 持ち主（K712）：本人が塀の内か、守りの段なら（右の堀の段の始めに本人が坂から戻る途中＝塀の外だと、家久の先手・二の手・塀を越えた衆が本人の78〜89m に出た） idleWait: (r, C) => C.s.kind === 'hold' || (C.s.kind === 'fight' && farFoes(r, C)), look: (l) => dress(l, SHIMAZU),
    // 鉄砲は塀の内、黒田・小早川は東の尾根。共通の集合指示で破れ口へ移さない。
    friends: () => [F.miyabe, F.todo, F.togawa].filter((g) => g && g.count && !g.routed), botSeek: 80,
    // 12/12 22:45 クラウド t08（act bot --mobile 2227・2232 の三戦：忠隣を討った後〈段4 右の堀〉、気力の尽きた本人が息を継ぐ先に坂の西の端 (-48,26)
    //   の味方の残りを選び、塀の外の坂を西へ五十m 横切って表の島津『寄せの後ろ 02・12』の只中で囲まれ倒れた）：忠隣の段の後（7〜10）に塀の外で
    //   息を継ぐ先は、本人の十二m 内か塀の内（土橋から戻る）だけ。bot の退き先だけで、兵の数・強さ・持ち場は変えない。?k1212t08bk=0 で前
    botBackAllowed: K1212BK ? (b, tx, tz) => {
      const i = b.flags.dp?.i ?? -1, u = b.player?.u;
      if (i < 7 || i > 10 || !u || tz < WALL_Z - 1.5) return true;
      return Math.hypot(tx - u.pos.x, tz - u.pos.z) < 12;
    } : undefined,
    // 12/12 23:05 クラウド t08（act bot 2259：段4 右の堀〈di9〉で命100 の本人が塀の外を西 (-26,15) へ敵を追い、表の『寄せの後ろ 02・03』に囲まれた）：
    //   忠隣の後の二段（8・9）に塀の外にいる bot が追う敵は、本人の六m 内か塀の内だけ（行き先の右の堀へ戻る）。bot だけ。?k1212t08bk=0 で前
    // 12/26 08:20 UTC クラウド t08（act bot --mobile 0809 780秒〔失〕：殿の段〈di15〉の終わりの四十秒、本人が退く殿を追って東の (73,124) まで
    //   深追いの線〈z120〉の外へ出て刃を振り、段の場に数えられず『持ち場の務めを果たせず』で負けた）：殿の段の bot が追う敵は、深追いの線の内（z118 まで）か本人の四m 内だけ。bot だけ。?k1226t08dp=0 で前
    botFoeAllowed: K1212BK ? (o) => {
      const i = rt.flags.dp?.i ?? -1, u = rt.player?.u;
      if (K1226DP && i === 15 && u && o.pos.z > 118 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 4) return false;
      // 12/26 11:55 UTC クラウド t08（act bot --mobile 1145 495秒〔倒れ〕：坂へ打って出た段〈di13〉で本人が『坂に踏みとどまる島津勢』を坂の (−10,104) まで追い、
      //   坂の下 z128 に構える『猿渡信光の先手』の前の列に囲まれた〈傷の六割が猿渡〉）：打って出た段の bot が追う敵は z98 までか本人の四m 内だけ。bot だけ。?k1226t08d6=0 で前
      if (K1226D6 && i === 13 && u && o.pos.z > 98 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 4) return false;
      if ((i !== 8 && i !== 9) || !u || u.pos.z < WALL_Z + 2) return true;
      return o.pos.z < WALL_Z - 1.5 || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6;
    } : undefined };
}
// 12/13 クラウド t08（天王寺の関所 T=180 ○72 だが破れ口の段〈cp6・138秒〜〉の斬り合いが 3／天王寺 11。描かずの探り _t08_breachprobe.mjs で、
//   段の頭に立てる『破れ口の島津勢』は K712 で本人の 120m 先〈z96 余〉に立ち、坂を上って斬り合いに着くのが段の頭から二十七秒後〈165秒〉だった）：
//   塀の段の二の手（t24）の時に、同じ組を 120m 先の見えない所（k712FarSpot）に前もって立て、坂の下（z46）で構えて待たせる（preFoes）。
//   塀が倒れたら段の寄せとして起こす（spec.adopt）。数・顔ぶれ・強さは同じ。置けない時・倒れた時は今まで通り段の頭に立てる。?k1213br=0 で前
const K1213BR = !(typeof location !== 'undefined' && /[?&]k1213br=0\b/.test(location.search));
function brPre(rt) {
  if (!K1213BR || rt.flags._brPreTried) return;
  rt.flags._brPreTried = true;
  const D = rt.flags.dp, st = { x: BREACH.x, z: 46 };
  if (!D?.ctx) return;
  const q = k712FarSpot(rt, st);
  if (!q) return;
  let g = null;
  try { g = preFoes(rt, D.ctx, st, { name: '破れ口の島津勢', from: q, list: [uS(3), uA(12)] }); } catch (e) { g = null; }
  if (!g) return;
  g.anchor = { ...st };   // 構えのまま坂の下の持ち場へ歩く（見つかるまで狙わない）
  rt.flags._brPre = g;
}
//   塀が倒れたら坂の下から破れ口へ駆け上る（kaito BX「戦場では兵は走る」・k712March と同じ駆け足 3.4m を二十秒）
function brGo(rt) {
  const g = rt.flags._brPre;
  if (!g || !g.count || g.routed) return null;
  const sp0 = g.speed;
  if (sp0 >= 1.6 && sp0 < 3.4) { g.speed = 3.4; rt.after(20, () => { if (g.speed === 3.4) g.speed = sp0; }); }
  return g;
}
// 12/26 途中から続ける（?tsu3=0 で前）：普通の通しでは破れ口の島津勢は前の段の内に坂の下（z46）へ着いて待つ。続けた時はその支度が無く、
//   百二十m 先から歩き直して段の終わり際に着き、本人が任務をできずに負けた。画が出る前に、同じ組を同じ持ち場に置いて段に起こさせる
const TSU3_OFF = /[?&]tsu3=0(&|$)/.test(globalThis.location?.search || '');
function brResume(rt) {
  const D = rt.flags.dp, st = { x: BREACH.x, z: 46 };
  if (TSU3_OFF || !K1213BR || !D?.ctx || D.i !== 6) return;
  const far = D.ctx.k712Far; D.ctx.k712Far = null;   // 120m 先へ送らない（普通の通しではここまで歩き終えている）
  const g = preFoes(rt, D.ctx, st, { name: '破れ口の島津勢', from: st, list: [uS(3), uA(12)], queue: false, popOk: true });   // 画が出る前なので一度に組み（段は次のコマで起こす）、共通の隠しで砦の後ろへ移さない
  D.ctx.k712Far = far;
  if (g) { g.anchor = { ...st }; rt.flags._brPre = g; }
}
const K1219HS = !(typeof location !== 'undefined' && /[?&]k1219t08hs=0\b/.test(location.search));
const histHold = (g) => { if (g) { g.histStay = true; g.stayFirm = true; g.noAIFirm = true; g.reserveFirm = true; } };
const K1212BK = !(typeof location !== 'undefined' && /[?&]k1212t08bk=0\b/.test(location.search));
const from = (x) => NW.fw(x, 78);   // K834：坂の下の出所は野の倍

function steps(rt) {
  const F = rt.flags;
  const H = { move: tourMove, hold: defendHold, rest, fight: slopeFight, uS, uA, uG, from, POST, BREACH, STEP_TEXT, todoArrive, reliefArrive, retreatAll };
  return [
    // 0〜3. 夕暮れの砦を見て回る：右の堀 → 受け持ちの土橋の塀（t08_nejirozaka/jinchi.js）
    ...jinchi.tour(rt, H),
    // 2. 島津勢が堀を越えてくる。南の塀と東の塀の上で押し返す（砦は三方から攻められる）
    //   段の見出し（説明の札）は出さない（kaito 五1）。何が起きたかは台詞と右上の目標で分かる
    saruStep(defendHold({ at: POST, dur: 32, limit: 50,   // 11/28 19:25 持ち主：寄せが四十m 内に来るまで刻を数えない形にしたので 40→32・60→50   // 11/19 cloud-08 司令塔の決め（一戦4〜7分・中学生8〜9分）：75→55・110→80（波は四十六秒まで）   // 11/18 夜50-41：act bot で戦が584〜667秒（4〜7分を越えた）。守りの四つの段を二割五分ずつ詰める
      r: 12, label: '土橋の塀', obj: STEP_TEXT[0], handMark: true,
      say: [['宮部継潤', '来たぞ！　塀に取り付く者を突き落とせ！']],
      waves: [
        // 猿渡信光は史実で根白坂に討死した。手は崩れても退かず、塀の前で討たれるまで戦う（update が守る）
        { t: 4, say: ['足軽', '丸に十字の旗じゃ！　猿渡信光の手が坂を登ってくる！'], foes: () => [{ name: '猿渡信光の手', from: from(-12), off: { x: -6, z: 2 }, list: [{ type: 'busho', n: 1, o: { name: '猿渡信光', horse: true, hat: 'kabuto_w' } }, uS(4), uA(10)], noRout: 180 }] },
        // 本から足した（sengoku_gonbee_12 VOL.93：長篠と同じ型＝柵の内の鉄砲の数で寄せ手を一方的に撃つ）
        { t: 14, say: ['鉄砲頭', '長篠と同じ形じゃ。柵の内から撃つ者に、寄せる者は勝てぬ'], foes: () => [] },
        { t: 24, say: ['鉄砲頭', '堀の中に詰まった！　放て！'], foes: () => (brPre(rt), [{ name: '島津の二の手', from: from(14), off: { x: 8, z: 2 }, list: [uS(2), uA(9), uG(3)] }]) },
        // K355（漫画 sengoku_gonbee_12 から・自分の言葉）：柵と土塁を梯子で越えようとする島津を、塀の内の鉄砲が一斉に撃つ
        { t: 34, say: ['宮部継潤', '梯子を掛けおった！　塀の上へ出る者を、鉄砲で撃ち落とせ！'], foes: () => [] },
        { t: 46, say: ['足軽', '東の塀にも取り付いた！　横から来るぞ！'], foes: () => [{ name: '東から回った島津勢', from: NW.fw(78, -14), off: { x: 32, z: -14 }, width: 8, list: [uS(2), uA(10)] }] },
      ],
      noRefill: true, reward: '塀の上で島津の夜討ちを押し返した' })),
    rest({ dur: 6, heal: 0.25, say: [['足軽', '……息が続かぬ'], ['宮部継潤', '島津は引かぬ。夜は長い、まだ来るぞ']],
      fn: (r) => { try { r.world.setTime('night'); if (r.world.fade) r.world.fade.dur = 40; } catch (e) { /* 空の切り替えが無い時はそのまま */ } } }),
    // 3. 破られた塀に駆け、穴を塞ぐ
    //   破れ口の場所で守る形（坂の下まで敵を追って歩かせない。11/3 測り：fight の形だと bot が坂の下 z=67 まで追って討たれた）
    defendHold({ at: { x: BREACH.x, z: BREACH.z - 3 }, dur: 30, limit: 50,   // 11/28 19:25 持ち主：同じ訳で 38→30・58→50   // 11/19 cloud-08 司令塔の決め：70→50・100→75（波は三十秒まで）
      r: 12, label: '破れ口', obj: STEP_TEXT[1], nearHold: 20, needHand: true,
      say: [['足軽', '土橋の塀が倒れた！　島津が入ってくる！']],
      waves: [
        // 11/19 cloud-08（司令塔②・中学生 bot 271秒「なだれ込んだ」負け：本人の命が尽きかけ退く間、破れ口に味方が足りず島津が四十人入った）：
        //   塀が倒れた時、宮部の予備の槍衆が破れ口の内に駆け付ける（敵の数・強さは変えない）
        { t: 0, foes: () => { breakWall(rt); if (!rt.flags.breachGuard) rt.flags.breachGuard = allyGroup(rt, { name: '宮部の槍衆', anchor: { x: BREACH.x, z: BREACH.z - 7 }, facing: 0, width: 8, aggro: 14, order: 'hold', seekRange: 14, noPursue: true, historicalOrders: true, noRout: true }, dress([uS(2), uA(10)], MIYABE)); return [{ name: '破れ口の島津勢', from: { x: 0, z: 40 }, list: [uS(3), uA(12)], noRout: 15, adopt: K1213BR ? () => brGo(rt) : null }]; } },
        // 本から足した（戸次川で豊臣の先手を崩した島津・その仕返し）
        { t: 16, say: ['足軽', '戸次川を崩した島津じゃ。ここで背を見せたら、あの川の二の舞ぞ'], foes: () => [] },
        { t: 30, say: ['宮部継潤', '破れ口に槍を揃えよ！　一人も通すな！'], foes: () => [{ name: '島津の後ろの手', from: NW.fw(6, 60), list: [uS(2), uA(10)] }] },
      ],
      noRefill: true, reward: '破られた塀を塞いだ' }),
    // 5. 島津が退く前に、島津忠隣が土橋へ斬り込む（史実で討死した将）
    //   忠隣の手は土橋の前の坂（堀の下）で踏みとどまる。味方の組も一緒に打って出る（kaito AP5：周りの味方も一緒に攻める）
    //   忠隣は二十の若武者で、この坂で討死した（史実）。忠隣と近習は退かず、止めは主人公の手だけ（kaito 三4）。忠隣が倒れるまで段は終わらない
    tadaStep(fight({ at: { x: BREACH.x, z: 30 }, obj: STEP_TEXT[2], max: 120, noRefill: true,
      say: [['島津忠隣', '島津忠隣、これにあり！　この塀、越えてみせる！']],
      foes: () => { tadaComes(rt); return [{ name: '島津忠隣の手', from: NW.fw(2, 56), list: [uS(2), uA(10)], noRout: 25 }]; },
      reward: (t) => { t.special = { label: '島津忠隣の斬り込みを止めた', pts: 15 }; }, rewardLabel: '島津忠隣の斬り込みを止めた' }), rt),
    // 8〜12. 家久・義珍の主力：右の堀 → 土橋へ戻る → 援け（t08_nejirozaka/shuryoku.js）
    ...shuryoku.main(rt, H),
  ];
}

// 右上の目標の字（段の札・右上の一覧・負けの札を一つの表から出し、途中で言い替えない。kaito 十1）
// 11/18 クラウド（K358）：874×402 の右上の札は一行七〜八字。読点の間が長いと「越｜える」「島｜津勢」と語の中で折れた。読点の前は七字・後は七字までにする
const STEP_TEXT = ['土橋の塀で、敵を突き落とす', '破れ口へ走り、島津勢を討つ',
  '土橋の坂で、忠隣を自ら討つ', '右の堀で、家久の手を止める', '土橋へ戻り、塀を守り抜く',   // 12/11 kaito_play_1211 の7：「待つ」の字を外す
  '土橋から打って出て、坂の島津勢を崩す', '坂の中ほどで、義珍の旗本の殿を崩す'];   // K652②（11/25 Sanae）

// 守備は持ち場で守った刻で果たす。敵の全滅を待って止まったり、
// 持ち場から離れたまま時間切れだけで済んだりしない。残兵は end の下知で退く。
function clearMarch(g) {
  // 共通処理は退却中も以前の移動先と到着の命令を使う。寄せる下知を残さない。
  g.dest = null; g.path = null; g.onArrive = null;
  g.focus = null; g.assault = null; g.marching = false; g.keepMoveOrder = false;
  if (g.nejiroMarch) {
    Object.assign(g, g.nejiroMarch);
    g.nejiroMarch = null;
  }
}

// 潰走した兵は anchor でなく fleeDir と兵自身の逃走方向を使う。
// 東西から回った組も、砦の北へ逃げず島津の陣のある南の坂下へ戻す。
function southRetreat(g) {
  g.fleeDir = { x: 0, z: 1 };
  // 本陣の隊にも向きを確定する。未指定のままだと共通の潰走判定が上書きする。
  g.fleeSet = true;
  g.fleePath = null;
  for (const u of g.units) if (u.alive) {
    // 退却命令だけでは、頭の生きた組や不退転の本陣は逃走状態にならない。
    // 各兵の退路と、画面外で逃げ切った兵の退場を共通処理へ引き渡す。
    // 潰走にはせず、得物を保ったまま下知で退く。
    if (!u.fleeing) u.fleeT = g._t ?? 0;
    u.fleeing = true;
    u.target = null; u.atk = null; u.swing = null; u.bind = null;
    u.moveTo = null; u.watch = null; u.charging = false; u.aiT = 0;
    u.moraleFleeDir = null;
    u.fleePathIdx = 0;
    // 塀の内から真南へ逃がすと、土橋以外の板塀に突き当たる。
    // 内外の兵それぞれに、塀の北端を回って坂下へ戻る道を渡す。
    const side = u.pos.x < 0 ? -1 : 1;
    // 塀のすぐ内側（二歩未満）の兵にも退路が要る。
    u.fleePath = u.pos.z < WALL_Z && Math.abs(u.pos.x) < WALL_X + 6
      ? [[u.pos.x, -64], [side * 64, -64], [side * 64, 24], [side * 64, 150]] : null;
  }
}

// 東西の板塀には開口が無い。横から来る隊は北端を回り、
// 隊の中心だけを塀の内へ置いて兵を杭へ押し付け続けない。
function flankApproach(g) {
  if (g.nejiroApproached) return;
  g.nejiroApproached = true;
  // 11/18 23:30 持ち主（描かずの数え：段5「西の塀にも島津が回った」の二十二人が塀の西の外 (-80,-5) で二十秒以上道順のまま動かず、
  //   北端（z-64）を回る百四十m の間に段が終わっていた）：台詞どおり西の板塀を直に越えて来る（右の堀の eastRush と同じく共通のよじ登り）
  if (g.name === '西から回った島津勢') return;
  const p = g.center(), goal = g.anchor;
  // 南東から来る家久の手も、内側の持ち場へ直進すると東の板塀に当たる。
  // 出た場所の南北でなく、行き先が砦の内かどうかで迂回を決める。
  if (goal.z >= WALL_Z || Math.abs(p.x) <= WALL_X || Math.abs(goal.x) >= WALL_X) return;
  const side = p.x < 0 ? -1 : 1;
  // 中心だけ迂回しても、横隊の後列は内側の持ち場へ直進し、板塀で重なる。
  // 曲がり角を通り終えるまで各兵も既存の道順をたどり、着いたら元の陣形へ戻す。
  g.nejiroMarch = { formation: g.formation, colW: g.colW, roadColumn: g.roadColumn, followColumnRoad: g.followColumnRoad };
  g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
  g.anchor = { x: p.x, z: p.z };
  g.path = [[p.x, p.z], [side * 64, -64], [goal.x, -64], [goal.x, goal.z]];
  g.pathIdx = 1; g.order = 'path'; g.keepMoveOrder = true;
  g.onArrive = () => {
    clearMarch(g);
    g.order = 'attack';
  };
}

// 11/28 22時 クラウド t08 持ち主（K582・act bot --mobile 632秒の倒れ：坂の中ほどの殿の段で、崩れて下がる殿を (11,135) まで追い、
//   義珍の殿と坂の下の備に三十余秒囲まれた）：坂へ打って出た二段は、本人が坂の下（z112 より下）へ出たら宮部が一度だけ呼び戻し、
//   そこにいる寄せ手は本人を囲まずに本陣へ退く（敵の数・強さ・湧く所は変えない。史実でも島津は坂の下へ退いた）
// 12/23 15:30 UTC クラウド t08（act bot --mobile 1351 695秒〔失〕：殿の段〈di15〉で命百の本人が坂の中ほど (7,127) で段の外の島津と四十秒余り
//   刃を振り続けたが、段の場（土橋の前 (8,40) の四十四m）からも段の寄せ（坂の下 z170 の殿）からも離れていて K780 の「した」に数えられず
//   『持ち場の務めを果たせず』で負けた）：坂へ打って出た二段は、塀の外の坂（塀の六m 先〜深追いの線 z112 の内）で動くか刃を振っていた秒も
//   段の場に数える（段の名の通り「坂で島津を崩す」をしている）。何もせず立つ秒・深追いの線の外は数えない。兵の数・強さ・刻は変えない。?k1223t08sl=0 で前
const K1223SL = !(typeof location !== 'undefined' && /[?&]k1223t08sl=0\b/.test(location.search));
// 12/25 12:10 UTC クラウド t08（act bot --mobile 1032 597秒〔倒れ〕：殿の段〈段7〉で命百の本人が、崩れて退く『義珍の旗本の殿』に付いた
//   行き先のピンを追って坂の下 (12〜14,123〜150) まで下り、深追いの線〈wz(112)＝184〉より手前の義珍の本陣の際で『殿の鉄砲衆』『猿渡信光の先手』『新手』に囲まれた）：
//   o.deep の段（殿の段）は深追いの線を坂の中ほどの下（z120）に寄せ、段の組が退き始めたら（退く下知・崩れ）、ピンをその組から外して段の場（坂の中ほど）へ立て直す。
//   寄せ・人数・強さ・湧く所は変えない（史実でも宮部は坂の中ほどで止めた）。?k1225t08ls=0 で前
const K1225LS = !(typeof location !== 'undefined' && /[?&]k1225t08ls=0\b/.test(location.search));
// 12/25 18:30 UTC クラウド t08（act bot --mobile 1647 の四戦の倒れ三つのうち二つ：坂へ打って出た段〈段6〉と殿の段〈段7〉の間に、
//   表の足し『猿渡信光の先手』（百三十七人）が坂の中ほど z85 まで上がって来ていて、段の場から下った本人の真ん前に出て囲んだ）：
//   打って出る前後の四段（12〜15）は、猿渡の先手の真ん中が坂の z118 より上にあれば坂の下 z128 へ歩いて退かせ、そこで構えさせる
//   （黒田・小早川に横を突かれて島津の先手は坂の下へ引いた。消さない・増やさない・強さは同じ）。?k1225t08sw=0 で前
const K1225SW = !(typeof location !== 'undefined' && /[?&]k1225t08sw=0\b/.test(location.search));
function saruBack(rt, F, dt) {
  if ((F._swT = (F._swT || 0) - dt) > 0) return;
  F._swT = 1;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g._fjR || !g.count || g.routed || g.order === 'retreat' || !(g.name || '').startsWith('猿渡信光の先手')) continue;
    const c = g.center();
    if (c.z >= 118 || (g._swBack && g.order === 'move')) continue;
    const to = { x: Math.max(-70, Math.min(70, c.x)), z: 128 };
    g._swBack = true; g._fjMoving = false; g._k466A = false; g.keepMoveOrder = false;
    g._fjR = { ...g._fjR, x: to.x, z: to.z };
    g.focus = null; g.path = null; g.order = 'move'; g.dest = to; g.seekRange = 0; g.aggro = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: to.x, z: to.z }; q.dest = null; q.onArrive = null; };
    for (const u of g.units) if (u.alive && !u.swing && !u.name) { u.target = null; u.atk = null; u.aiT = Math.max(u.aiT || 0, 1.5); }
  }
}
function slopeFight(o) {
  const s = fight(o), tick = s.tick;
  const DEEP = K1225LS && o.deep ? o.deep : NW.wz(112), DEEPG = K1225LS && o.deep ? o.deep - 4 : NW.wz(108);
  if (K1223SL) s.didMission = (rt, C) => (C.slopeT || 0) >= Math.max(15, (rt.t - C.t0) * 0.5);
  s.tick = (rt, C, ...a) => {
    const p = rt.player?.u?.pos;
    if (K1223SL && p) {
      const L = C._slP, dt = L ? Math.min(0.5, Math.max(0, rt.t - L.t)) : 0;
      const act = !!rt.player.u.swing || (L && Math.hypot(p.x - L.x, p.z - L.z) > 0.05);
      if (act && p.z > WALL_Z + 6 && p.z < DEEP) C.slopeT = (C.slopeT || 0) + dt;
      C._slP = { x: p.x, z: p.z, t: rt.t };
    }
    if (p && p.z > DEEP) {
      if (!C.deepSaid) { C.deepSaid = true; rt.say('宮部継潤', '深追いするな！　坂の中ほどへ戻れ！', 3); }
      for (const g of C.groups) if (g.count && g.order !== 'retreat') { const c = g.center(); if (c.z > DEEPG) { withdrawWave({ groups: [g] }); g.nejiroSlopeRetreat = true; } }
    }
    const done = tick(rt, C, ...a);
    if (K1225LS && o.deep && C.at && !done) {
      const g = C.marked;
      if (g && C._lsG !== g && (g.order === 'retreat' || g.routed)) {
        C._lsG = g; rt.marker('dp', C.at, o.label || '坂の中ほど', { h: 3 });
      }
    }
    // 共通の呼び寄せが退却中の隊を攻撃に戻すと、本人が坂を戻っても追い続ける。
    for (const g of C.groups) if (g.nejiroSlopeRetreat && g.count && g.order !== 'retreat') withdrawWave({ groups: [g] });
    return done;
  };
  return s;
}

function withdrawWave(C) {
  for (const g of C.groups) if (g.count) {
    southRetreat(g);
    clearMarch(g);
    g.noRout = false;
    g.order = 'retreat'; g.historicalOrders = true; g.noPursue = true;
    g.anchor = { x: g.anchor.x, z: NW.wz(150) }; g.aggro = 0; g.seekRange = 0;
  }
}

function withoutZone(s) {
  const start = s.start;
  s.start = (rt, ...args) => {
    start(rt, ...args);
    // 画面の案内を消す指定だけでは、持ち場の地面の輪は残る。行き先の▼一つに揃える。
    rt.unzone('dp');
  };
  return s;
}

function tourMove(o) {
  const s = withoutZone(move(o));
  // 見回りは本人が着いてから進む。放置や七十秒の時間切れで、
  // 右の堀を見ていないのに済ませたり、塀へ着く前に夜討ちを始めたりしない。
  s.idleAdvance = false;
  s.limit = Infinity;
  s.noHardCap = true;
  // 迷っても持ち場へ向かう時間を残し、着いた瞬間の判定を刻限より先に行う。
  const tick = s.tick;
  s.tick = (rt, C, m, ctx, el, dt) => {
    if (el > 30 && !C.called && !C.arr) { C.called = true; rt.say('鉄砲頭', 'こっちじゃ！　早う並べ！', 3); }
    if (tick(rt, C, m, ctx, el, dt)) return true;
    // 塀際の兵に阻まれて印のすぐ手前で止まっても、持ち場まで来た人を待たせ続けない。
    const p = rt.player.u.pos;
    if (el >= 70 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 8) + 5) {
      C.arr = true; rt.unmark('dp'); rt.objDone('dp'); return true;
    }
    return false;
  };
  return s;
}

function defendHold(o) {
  const s = withoutZone(hold(o)), tick = s.tick, end = s.end, dur = o.dur || 90;
  if (o.needHand) s.needHand = t08_nejirozaka;   // 破れ口の段は本人の手が要る（b_depth.js・?matsu=0 で前）
  if (o.handMark) s.handMark = t08_nejirozaka;   // 塀の段は塀越しで刃の届く敵が居ない事がある：時で進め、手が無ければ済の印だけ付けない
  // 寄せが退いた後も持ち場へ戻れない場合は、十分な猶予の後に守備失敗で終える。
  // 共通の時間切れでは討ち取り数だけで成功することがあるため、ここで判定する。
  s.limit = Infinity;
  s.idleAdvance = false;
  s.noHardCap = true;
  s.tick = (rt, C, m, ctx, el0, dt) => {
    const inT = C.inT;
    // 11/28 19:30 クラウド t08 持ち主（描かずの探り _t08_wallprobe.mjs：K712 で寄せが本人の百二十m 先から歩くようになり、
    //   塀の段（55〜104秒）は寄せが四十m 内に来たのが九十六秒・破れ口の段（108〜144秒）は寄せが三十八m までしか来ず、二つの段とも討ち取り0で済んでいた）：
    //   寄せが皆まだ四十m より遠い間（長くて三十秒）は、守る刻を数えない。敵の数・強さ・湧く所は変えない
    if (!C.recalled && (C.walkT || 0) < 30 && farFoes(rt, C)) C.walkT = (C.walkT || 0) + dt;
    const el = el0 - (C.walkT || 0);
    // 手当てなどで守備の刻が不足しても、寄せ自体は刻限で終える。
    // 退却後に共通の呼び寄せを回すと、八秒ごとに攻撃へ戻ってしまう。
    if (!C.recalled) {
      // 寄せ先は各波の off で決めてある。共通の呼び寄せは三十歩離れた隊を
      // 八秒ごとに中央へ向け直すため、東西の寄せが塀の角へ集まってしまう。
      C.nudgeT = el0;
      const groupCount = C.groups.length;
      // 寄せの到着待ちで守備の刻を止めても、後続や援軍の出る刻は止めない。
      tick(rt, C, m, ctx, el0, dt);
      // 最後の寄せが刻限の直前に出ても、すぐ退かず坂を上る時間を残す。
      if (C.groups.length > groupCount) C.lastWaveAt = rt.t;
      // 島津の横からの寄せを、共通の軍師に中央攻めへ変えさせない。
      for (const g of C.groups) {
        g.historicalOrders = true;
        flankApproach(g);
      }
      // 東の寄せは板塀の北端を回るため、最後の波から二十五秒ではまだ道中のことがある。
      // 到着を待つが、道に詰まった隊を無限には待たない。
      const flankComing = C.groups.some((g) => g.count && !g.routed && g.nejiroMarch && g.order === 'path');
      // 12/05 09:10 持ち主：破れ口の段は、寄せが本人の十五m 内で斬り合っている間は二十秒まで退かせない（駆け上った寄せが着いて十秒で退いた）
      const P0 = rt.player.u.pos;
      //   12/05 16:30 同じ持ち主（act bot --mobile 1611 の二戦で破れ口の段の討 0・1：段は 130→185秒＝後ろの手の波（t30）から二十五秒で済み、
      //   駆け上った破れ口の島津勢はまだ持ち場の十八〜二十m 手前だった。描かずの探りでは着いた後の二十秒で討 8→30）：
      //   寄せの誰かが一度でも持ち場の十八m 内へ来るまでは、上限＋二十秒まで退かせず済ませない（敵の数・強さ・湧く所は変えない）
      if (o.nearHold && !C.met && C.groups.some((g) => g.count && g.units.some((u) => u.alive && !u.dying && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 18))) C.met = true;
      const nearFight = o.nearHold && el0 < (o.limit || dur + 35) + o.nearHold && (!C.met || C.groups.some((g) => g.count && !g.routed && g.units.some((u) => u.alive && !u.fleeing && !u.dying && Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) < 15)));
      if (el0 >= (o.limit || dur + 35) && !nearFight && !C.waves.length && rt.t - (C.lastWaveAt ?? -Infinity) >= (flankComing ? 60 : 25)) {
        C.recalled = true;
        withdrawWave(C);
      }
    }
    const p = rt.player.u.pos;
    // 寄せが退いた後、塀や味方に押されて持ち場の縁で止まった時も戻れたとみなす。
    const atPost = Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + (C.recalled ? 5 : 0);
    // 持ち場のすぐ前で寄せ手と戦う間も守備に数える。
    // 帰還は従来どおり持ち場への到着を求め、遠くへの深追いは数えない。
    const defending = atPost || (Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + 10
      && C.groups.some((g) => g.count && !g.routed && g.units.some((u) => u.alive && !u.fleeing && !u.dying && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 8)));
    C.inT = inT + (defending ? dt : 0);
    // 11/28 22時 クラウド t08 持ち主（act bot --mobile 295秒：右の堀の印に着いても、寄せが百二十m 先を歩く間の六秒、台詞も敵も無かった）：
    //   持ち場へ着いた時に寄せが皆まだ四十m より遠ければ、鉄砲頭が一度だけ寄せの方へ放たせる（台詞と一斉射の音・狭間の鉄砲。敵の数・強さ・湧く所は変えない）
    //   同 22:25（一度だけでは、着いて五秒後からまた六秒の間が出た）：寄せが遠い間は五秒ごとに四度まで、狭間の鉄砲と寄せの鬨の声を続ける（台詞は四つを順に）
    if (atPost && !C.recalled && (C.arrShot || 0) < 4 && rt.t >= (C.arrShotT || 0) && farFoes(rt, C)) {
      C.arrShot = (C.arrShot || 0) + 1; C.arrShotT = rt.t + 5;
      let tg = null, best = Infinity;
      for (const g of C.groups) if (g.count && !g.routed) { const c = g.center(), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < best) { best = d; tg = c; } }
      const SAY = [['鉄砲頭', '松明が寄せて来る！　狭間から放て！'], ['鉄砲頭', '次の玉を込めよ！　まだ遠いぞ'], ['足軽', '島津の鬨の声じゃ！　近いぞ！'], ['宮部継潤', '槍を揃えよ！　塀に取り付いた者から突け！']][C.arrShot - 1];
      rt.say(SAY[0], SAY[1], 3);
      if (tg) { rt.army.play('volley', { x: (tg.x + p.x) / 2, z: (tg.z + p.z) / 2 }, 1.2); if (C.arrShot > 1) rt.army.play('eshout', tg, 1.4); }
      const foes = rt.army.groups.filter((g) => g.team === 1 && g.count && !g.routed);
      for (const g of rt.army.groups) if (g.team === 0 && g.count && !g.routed && !g.isPlayerSquad) { const c = g.center(); if (Math.hypot(c.x - p.x, c.z - p.z) < 35) rt.army.scriptSalvo?.(g, foes, 5); }
    }
    // 寄せが尽きても持ち場で守った刻が足りなければ、敵零人の表示で止めない。
    rt.objProgress('dp', atPost
      ? `${o.label}で守る あと${Math.max(0, Math.ceil(Math.max(dur - el, dur * 0.45 - C.inT)))}秒`
      : `${o.label}へ戻り、守りを続けよ`);
    // 守った刻をためてから離れた時も、持ち場へ戻るまで達成にしない。
    // 刻限で寄せは退くが、持ち場に戻る前に段を閉じると守備が失敗扱いになる。
    // 持ち場かそのすぐ前で必要な刻を守れば、残敵を追わずに進める。
    if (C.recalled && defending && C.inT >= dur * 0.45) return true;
    // 寄せが退いた後も持ち場へ戻れば守備を続けられる。移動や手当てに
    // 時間がかかっただけで、任務を失敗にしない。
    // 11/19 cloud-08（司令塔：迷う所で台詞を早めに）：持ち場から三十歩より離れて十五秒たてば、宮部が一度だけ呼び戻す（字の案内は足さない）
    if (!atPost && Math.hypot(p.x - C.at.x, p.z - C.at.z) > 30) C.awayT = (C.awayT || 0) + dt; else C.awayT = 0;
    if (C.awayT > 15 && !C.calledBack) { C.calledBack = true; rt.say('宮部継潤', `${o.label}へ戻れ！　持ち場を空けるな！`, 3); }   // 11/19 中学生 bot 795・1057秒（段1が284秒・討0）→ 四十五秒に詰めた
    //   11/28 19:25 同じ持ち主（act bot 2本とも破れ口の段で討ち取り0：寄せが着いて斬り合う前に守る刻が尽き、退く下知で坂へ返っていた）：
    //   持ち場の十八m 内に島津が残る間は、上限（limit）までは済ませない
    const near = C.groups.some((g) => g.count && !g.routed && g.units.some((u) => u.alive && !u.fleeing && !u.dying && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 18));
    const flankComing = C.groups.some((g) => g.count && !g.routed && g.nejiroMarch && g.order === 'path');
    return atPost && el >= dur && !C.waves.length && C.inT >= dur * 0.45 && !near
      && (!o.nearHold || C.met || el0 >= (o.limit || dur + 35) + o.nearHold)
      && rt.t - (C.lastWaveAt ?? -Infinity) >= (flankComing ? 60 : 25);
  };
  s.end = (rt, C, ...args) => {
    // 組頭が生きている寄せ手も、退く下知で坂の下へ戻す。
    // 士気を零にするだけでは退かず、次の寄せと砦に積み重なる。
    withdrawWave(C);
    end(rt, C, ...args);
  };
  return s;
}

// 段の終わりの退却指示より先に、猿渡の討死を確定する。
function saruStep(s) {
  const start = s.start, tick = s.tick, end = s.end;
  s.start = (rt, ...args) => {
    // 見回りは夕暮れ、最初の寄せから夜討ち。守備が済むまで夕暮れを残さない。
    rt.world.setTime('night');
    if (rt.world.fade) rt.world.fade.dur = 12;
    start(rt, ...args);
  };
  const saruFalls = (rt) => {
    const sa = rt.army.units.find((u) => u.alive && u.name === '猿渡信光');
    if (sa) {
      const gun = rt.flags.guns?.units.find((u) => u.alive);
      rt.army.play('volley', sa.pos, 1);
      // この段の討死は確定。近習が将を一度救う共通処理で生き残らせない。
      sa.officerSaved = true;
      rt.army.kill(sa, gun || null);
      rt.after(0.8, () => rt.say('鉄砲頭', '猿渡信光、鉄砲に倒れたり！', 3));
    }
    rt.flags.saruDone = true;
  };
  s.tick = (rt, C, ...args) => {
    const done = tick(rt, C, ...args);
    // 主人公が持ち場へ戻るのを待つ間も、猿渡を生かして退かせない。
    if (C.recalled && !rt.flags.saruDone) saruFalls(rt);
    return done;
  };
  s.end = (rt, ...args) => {
    if (!rt.flags.saruDone) saruFalls(rt);
    end(rt, ...args);
  };
  return s;
}

// 12/26 試し遊び（K1325）：段3で▼に従うと、忠隣が 50〜70m 先の坂の下に居たまま来ず時切れ負け。描かずの記録で訳は二つ。
//   ①共通の『端から歩かせる』（spawn_hide.js）は本人の70m 内で歩きを終え、斬り込み（assault）の組の要が道の途中 (-34,83) に残って、そこに立ち続けた。
//     → 歩きが済んだら要を土橋の前 (0,14) へ戻し、坂を駆け上がらせる（飛ばさない・兵が自分で歩く／馬で走る）。
//   ②近習が三人より減ると、共通の『一人残った将は味方の後ろへ退く』（army_think.js）が働き、忠隣が西の端まで退いた。忠隣と近習は退かない（史実の斬り込み・上の段の決め）→ noLone。
//   どちらも島津の忠隣の組だけ。数・強さ・勝ち負け・刻限は変えない。?k1226nz=0 で前
const K1226SO = !(typeof location !== 'undefined' && /[?&]k1226so=0\b/.test(location.search));
const K1226NZ = !(typeof location !== 'undefined' && /[?&]k1226nz=0\b/.test(location.search));
// 忠隣の段は、寄せた手を崩しても忠隣が生きている間は終わらない
function tadaStep(s, rt) {
  // 忠隣を討つ前に共通の段の刻限で進むと、未達のまま最後に負ける。
  s.limit = Infinity;
  s.noHardCap = true;
  s.idleAdvance = false;
  // 12/29 クラウド b7（K1756-109）：共通の「本人が二人討てば段は済み」（k1489）が忠隣の生きたまま段を進め、札は「忠隣を討つ」のまま印が次の段を指した。?k1756b7=0 で前
  s.noTask = typeof location === 'undefined' || !/[?&]k1756b7=0\b/.test(location.search);
  const start = s.start, tick = s.tick, end = s.end;
  s.start = (r, C, ...args) => {
    start(r, C, ...args);
    s._leash = false; s._lateAnchor = false;
    // 忠隣の手は坂で斬り込む隊。通常の攻撃では、旗から離れた足軽が
    // 敵のそばでも旗へ戻ろうとする。土橋への突入と近い敵への応戦を保つ。
    for (const g of C.groups) {
      g.order = 'assault';
      g.historicalOrders = true;
    }
  };
  s.tick = (r, C, m, ctx, el) => {
    // 遠い隊を呼び戻す共通処理で、突入を通常の攻撃へ戻さない。
    C.nudgeT = el;
    // 手勢への退却の下知が出た後は、共通処理の呼び寄せで攻撃へ戻さない。
    // 11/18 夜50-41（act bot：忠隣の段が119〜202秒・戦が584〜667秒で4〜7分を越えた）：近習が五十秒崩れずに残っても、
    //   忠隣は待たずに近習を退かせ、本人へ斬り込む（紙の場面表では四分十秒から一分の場面）
    if (!rt.flags.tadaHandDone && (tick(r, C, m, ctx, el) || el > 50)) {
      rt.flags.tadaHandDone = true;
      // 二人以下になれば共通処理は「崩れた」と返す。九十秒の下知を
      // 待つ側も止まるため、残兵の退路はここで確定して忠隣だけを残す。
      withdrawWave(C);
    }
    const u = rt.flags.tadaU;
    if (u?.alive) C.goal = u.pos;
    if (u?.alive && rt.flags.tadaHandDone) rt.objProgress('dp', '土橋の前の坂で、島津忠隣を討ち取れ');
    // 11/18 持ち主（act bot 1260秒の切り上げ二回）：近習が尽きた後、忠隣は土橋の前 (-2,14) に一人で立ち、塀の内二十二歩の本人へ寄らず
    //   十七分そのまま止まった（寄る広さ aggro16 の外）。近習が尽きたら、忠隣は本人を目指して土橋から斬り込む（史実の斬り込み）
    const P = rt.player?.u;
    // 12/05 20:40 UTC クラウド t08（act bot --mobile 2007 の二戦とも倒れ：一騎討ちの後、深手の本人が坂を東へ退くと、忠隣が六m の間合いのまま
    //   百八十m 追い、本人は戦場の東の端 (177,48) まで出て、表の『寄せの後ろ』の弓・鉄砲に撃たれた。描かずの探り _t08_tadakite で再現）：
    //   忠隣は土橋の坂（破れ口から東西六十m・坂の中ほどまで）の外へは追わない。本人が外へ出たら坂の端で待ち、戻れば再び斬り込む。数・強さは変えない
    if (u?.alive && rt.flags.tadaHandDone && P?.alive && rt.flags.tada) {
      const G = rt.flags.tada, ox = P.pos.x - BREACH.x;
      // 12/30 b7：noTask の段は忠隣を討たないと進まない。本人が枠の外に立ったままだと二人とも待って時切れになる（根白坂 6 本中 2 本）。段に入って百五十秒たてば枠を解き、忠隣が本人の所へ来る。?k1756b7=0 で前
      const late = s.noTask && el > 150;
      if (late) {
        // 枠を解くだけでは組の持ち場が破れ口に残り、忠隣はそこから動かない（試しで 97m 先に立ったまま）。持ち場ごと本人の所へ移す（兵は自分で歩く）
        s._leash = false; G.order = 'assault'; G.focus = P;
        if (!s._lateAnchor) { s._lateAnchor = true; G.anchor = { x: P.pos.x, z: P.pos.z }; } else { G.anchor.x = P.pos.x; G.anchor.z = P.pos.z; }
        if (u.target !== P) { u.target = P; u.aiT = 0; }
      } else if (Math.abs(ox) > 60 || P.pos.z > NW.wz(100) || P.pos.z < -40) {
        if (!s._leash) { s._leash = true; G.anchor = { x: BREACH.x, z: 14 }; }
        G.focus = null; G.order = 'hold';
        G.anchor.x = BREACH.x + Math.max(-46, Math.min(46, ox));
        G.anchor.z = Math.max(16, Math.min(70, P.pos.z));
        // 12/11 クラウド lucid（kaito_play_1211 の 28・携帯の描かず 257→1435秒 段が終わらない）：本人が枠の端の一歩外 (-61,53) に立つと、忠隣は六m 先 (-55,50) で
        //   狙いを外されたまま立ち、本人も周りの島津に手を取られ、命187 のまま二十分動かなかった。端で待つ間も、本人が十二m 内に居れば忠隣は斬り合う（枠の外へは追わない＝持ち場は端のまま）。?k1211t=0 で前
        if (K1211T && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12 && Math.hypot(u.pos.x - G.anchor.x, u.pos.z - G.anchor.z) < 24) { if (u.target !== P) { u.target = P; u.aiT = 0; } }
        else {
        if (u.target === P) u.target = null;
        u.aiT = Math.max(u.aiT || 0, 0.5);
        }
      } else if (s._leash && Math.abs(ox) < 52 && P.pos.z < NW.wz(92) && P.pos.z > -32) {
        s._leash = false; G.order = 'assault'; G.anchor = { x: BREACH.x, z: 14 };
      }
    }
    if (K1226NZ && u?.alive && !s._leash && !(s.noTask && el > 150)) {
      const G = rt.flags.tada;
      if (G && !G._hideWalk && G.order === 'assault' && Math.hypot(G.anchor.x - BREACH.x, G.anchor.z - 14) > 1) G.anchor = { x: BREACH.x, z: 14 };
    }
    if (u?.alive && rt.flags.tadaHandDone && P?.alive && rt.flags.tada && !s._leash && rt.flags.tada.focus !== P) {
      rt.flags.tada.focus = P; rt.flags.tada.seekRange = Math.max(rt.flags.tada.seekRange || 0, 120); rt.flags.tada.aggro = Math.max(rt.flags.tada.aggro || 0, 60);
      u.target = P; u.aiT = 0;
    }
    // 11/18 16:35 持ち主（act bot：忠隣の段が 80〜393秒とばらつき、長い回は本人が他の島津を91人斬る間、忠隣が本人の前に来なかった）：
    //   斬り込んだ忠隣の狙いが共通の考えで外れたら、二秒ごとに本人へ向け直す（忠隣は本人を目指して討死する）
    if (u?.alive && rt.flags.tadaHandDone && P?.alive && !s._leash && u.target !== P && el - (s._reEl || 0) >= 2) { s._reEl = el; u.target = P; u.aiT = 0; }
    // 11/18 22:45 持ち主（act bot 972秒の回：忠隣の段が 199→801秒・その間に本人が他の島津を百二十人斬り、忠隣に一太刀も届かなかった）：
    //   段に入って九十秒たっても忠隣が生きていれば、周りの島津は本人を狙わず、忠隣と本人の一騎討ちにする（山中城の soloFor と同じ形。数・強さは変えない）
    // 11/19 01時 持ち主（act bot 664秒の回：忠隣の段が 261秒・本人は他の島津を五十八人斬った）：本人が四十m より遠くへ追って出ると一騎討ちに入らなかった。
    //   段に入って百五十秒たてば、間合いにかかわらず一騎討ちにする（忠隣は本人を目指して来る）
    // 12/05 11:10 UTC クラウド t08 持ち主（act bot 345秒の倒れ：忠隣の段で本人が塀の外の坂 (-11,38) へ追って出ると、一騎討ちの前に
    //   坂の下の『島津の寄せの後ろ』の鉄砲二十八を三度受けた）：忠隣が斬り込んだ後に本人が塀の外の坂（z>22）へ出たら、時を待たず一騎討ちにし、
    //   本人を狙っていた島津の鉄砲・弓は狙いを外す（数・強さは変えない）
    const outSlope = P?.alive && P.pos.z > 22;
    if (u?.alive && rt.flags.tadaHandDone && P?.alive && P.soloFor !== u && (outSlope || el > 50 && (el > 90 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40))) {
      P.soloFor = u;
      for (let i = 0, U = rt.army.units; i < U.length; i++) {
        const v = U[i];
        // 一騎討ちの指定は次の狙い選びに効くが、既に構えた近習の攻撃は残る。
        // 忠隣以外の進行中の攻撃も解き、複数の刃が同時に届くのを防ぐ。
        if (v.alive && v.team !== P.team && v !== u) {
          if (v.target === P) { v.target = null; v.aiT = 0; }
          if (v.atk?.target === P) v.atk = null;
          if (v.swing?.target === P) v.swing = null;
        }
      }
      if (!s._soloSaid) { s._soloSaid = true; rt.say('島津忠隣', '雑兵は退け！　この者は、忠隣が討つ！', 3); }
    }
    // 12/11 クラウド lucid（kaito_play_1211 の 28・30：携帯の描かず三本に二本、この段が千秒余り終わらない）：一騎討ちの間、本人を狙わない島津の兵が
    //   本人の二十五m 内に七十〜百人詰め、本人は人垣に体で塞がれて六m 先の忠隣へ一歩も寄れなかった（命100・気力100 のまま双方動かず）。
    //   「雑兵は退け」の声の通り、本人の十m 内の島津の兵（忠隣のほか）は十三m の輪の外へ下がって見守る。数・強さは変えない。?k1211t=0 で前
    if (K1211T && u?.alive && P?.alive && P.soloFor === u && !((s._ringAt || 0) > rt.t)) {
      s._ringAt = rt.t + 0.5;
      for (let i = 0, U = rt.army.units; i < U.length; i++) {
        const v = U[i];
        if (!v.alive || v.gone || v === u || v.team === P.team || v.isStruct || v.perch || v.fleeing) continue;
        const dx = v.pos.x - P.pos.x, dz = v.pos.z - P.pos.z, d = Math.hypot(dx, dz);
        if (d >= 10) continue;
        const k = 13 / Math.max(d, 0.5);
        v.target = null; v.atk = null; v.swing = null; v.aiT = Math.max(v.aiT || 0, 1.5);
        v.moveTo = { x: P.pos.x + dx * k, z: P.pos.z + dz * k };
      }
    }
    // 11/28 17:35 UTC クラウド t08 持ち主（act bot --mobile 4本に1本の倒れ・今日2回：坂 (1,40) で忠隣の太刀二十九を四秒ごとに七度、命100→0 を三十六秒。
    //   本人は退いても背から斬られた）：本人の命が四割を切ったら、忠隣は太刀を振り切った後に三秒息を継ぐ（六秒に一度まで・同 17:35 に十秒・二秒半では 213秒の倒れが残った）。その間に本人が一太刀入れれば討てる
    //   （忠隣はこれまで通り本人の一太刀で討死）。忠隣の数・太刀の重さは変えない
    if (u?.alive && rt.flags.tadaHandDone && P?.alive && P.hp < P.maxHp * 0.4 && !u.swing && el - (s._breathEl ?? -1e9) >= 6
      && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 6) {
      s._breathEl = el; u.stagger = Math.max(u.stagger || 0, 3); rt.flags.tadaBreath = (rt.flags.tadaBreath || 0) + 1;
      if (!s._breathSaid) { s._breathSaid = true; rt.say('島津忠隣', 'はっ……はっ……まだじゃ！', 2.5); }
    }
    // 11/18 18:10 持ち主（描かずの記録：忠隣が馬上のまま本人の一〜五m に七十秒いて、命も馬も減らず段が三百秒に延びた。
    //   本人は周りの寄せ手を受けるので手一杯）：本人のそばで十二秒馬上に留まったら、塀の内の鉄砲衆が忠隣の馬を撃ち倒す。
    //   徒立ちになった忠隣と本人が討ち合う（坂の土橋で馬は狙われる。共通の horseDamage の鉄砲の道で落馬）
    if (u?.alive && u.mounted && u.horse && rt.flags.tadaHandDone && P?.alive) {
      const near = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 10;
      if (!near) s._nearEl = null;
      else if (s._nearEl == null) s._nearEl = el;
      // 12/12 クラウド t08 持ち主（台帳 1806 の段3 の止まり：忠隣が馬上〔hp456M〕のまま本人の六m 先に留まり、千秒余り段が終わらない回）：
      //   撃ち倒しが一度きりで、近くの空き馬に乗り直す（K715 remountTick）か、十m の外へ一度出て戻ると二度と撃たれなかった。
      //   馬上のまま十m 内に十二秒いれば何度でも撃ち倒し、この段の間は乗り直さない。数・強さは変えない。?k1212tada=0 で前
      const again = K1212TADA && s._horseShot && el - s._nearEl >= 12;
      if (s._nearEl != null && el - s._nearEl >= 12 && (!s._horseShot || again)) {
        const first = !s._horseShot;
        s._horseShot = true; s._nearEl = el;
        const gun = rt.flags.guns?.units.find((q) => q.alive) || null;
        rt.army.play('volley', u.pos, 1);
        rt.army.horseDamage(u, 999, gun, 'gun');
        if (K1212TADA) delete u.lostHorseAt;
        if (first) rt.after(0.6, () => rt.say('鉄砲頭', '忠隣の馬を撃ち倒したぞ！　今じゃ、討て！', 3));
      }
    }
    // 忠隣が近習より先に倒れた場合も、残る近習の退却を待って段を止めない。
    // 本人の手柄はそのまま残し、味方が討った場合だけ全目標の救済を立てる。
    if (u && !u.alive) {
      if (!rt._g5?.own.has('島津忠隣')) rt.flags.tadaAlly = true;
      return true;
    }
    // 長引いた時は、忠隣を止めるよう知らせる。
    if (el >= 240 && !C.tadaTimeSaid) {
      C.tadaTimeSaid = true;
      rt.say('宮部継潤', '忠隣を止めよ！　このままでは持ちこたえられぬ！', 3);
    }
    // 忠隣を討つまで勝ちには進めず、時間だけで負けにもならない。
    return false;
  };
  s.end = (r, C, ...args) => {
    // 九十秒より早く討ち取った時も、残る寄せ手に退く下知を出す。
    // 士気を落とすだけでは組頭が生きている手が砦へ寄せ続ける。
    withdrawWave(C);
    if (rt.player?.u?.soloFor === rt.flags.tadaU) rt.player.u.soloFor = null;   // 一騎討ちの印を次の段へ残さない
    end(r, C, ...args);
  };
  s.idleAdvance = false;   // 止まっていても段は先へ飛ばない（忠隣は寄せ続ける。⑤を果たさずに勝ちにしない。kaito 三3）
  s.max = 900;
  s.limit = Infinity;   // 共通の時間切れでも、主人公の止めを飛ばさない
  s.noHardCap = true;   // 忠隣を残して次へ進むと、最後の全目標判定で永久に止まる。
  return s;
}

// 島津忠隣と近習：坂の下から土橋へ斬り込む。退かず、ほかの者の手では討たれない（主人公が弱らせ切った時だけ討ち取る）
function tadaComes(rt) {
  const F = rt.flags;
  if (F.tada) return;
  // 11/28 20:40 持ち主（K712）：忠隣の手は坂の下の道（本人から 120m 先・見えない所）に立てて土橋へ駆け上がらせる（前は (-2,62)＝本人の 41〜74m に湧いた）
  const P0 = rt.player?.u?.pos, T0 = NW.fw(-2, 62);
  const tAt = (P0 && Math.hypot(T0.x - P0.x, T0.z - P0.z) < 120 && k712FarSpot(rt, T0)) || T0;
  F.tada = enemyGroup(rt, { faction: 'shimazu', name: '島津忠隣の近習', fixed: true, anchor: tAt, facing: Math.PI, width: 6, order: 'attack', seekRange: 70, aggro: 16, noRout: true, morale: 100 },
    dress([{ type: 'busho', n: 1, o: { name: '島津忠隣', invuln: true, horse: true, hat: 'kabuto_w', haori: 0x2a2626 } }, uS(5)], SHIMAZU));
  F.tada.anchor = { x: BREACH.x, z: 14 };
  // 忠隣は本陣の将と違い、自ら斬り込んで討死する。共通の軍師に退かせず、近習と共に土橋へ進む。
  F.tada.order = 'assault'; F.tada.leaderAssault = true;
  F.tada.historicalOrders = true; F.tada.noPursue = true;
  if (K1226NZ) F.tada.noLone = true;
  F.tada.dmgMult = 0.6; F.tada.speed = 4.2;
  F.tada.dmgMultPlayer = 1;   // 11/18 持ち主：味方へは和らげたまま、本人へは忠隣と近習の刃を素のまま（act bot で武将から受けた傷0）
  const u = F.tadaU = F.tada.units.find((q) => q.name === '島津忠隣');
  if (u) {
    // 共通の武将の後退判断を外す。ほかの者には討たれない指定と、主人公の止めは下で守る。
    u.keep = true;
    // 乗り手の保護を馬まで広げると、馬に当たった刃が傷を付けずに消える。
    u.mortalHorse = true;
  }
  // 若武者一人に三分も打ち合わせない（体の強さは出た後に決まるので、一息おいて整える）
  if (u) rt.after(0.3, () => { if (u.alive) { u.maxHp = Math.min(u.maxHp, 460); u.hp = Math.min(u.hp, u.maxHp); } });
  if (u) u.onWound = (src) => {
    if (!src?.isPlayer || !u.alive) return;
    // 主人公の止めを近習の救出で取り消さない。ほかの者の手傷では討死にしない。
    u.officerSaved = true;
    u.invuln = false;
    rt.army.kill(u, src);
  };
}

// 島津の夜討ちの松明（史実の目玉の絵）：坂の下の田と、台地の東西の脇の坂を、松明の列が幾筋も砦へ寄せてくる。
//   炎と薄い煙の二つの点群を共用する。白く発光させず、塀と地形と霧が奥を隠す。
//   列は道（点の並び）を進み、田の列は坂の下で、脇の列は砦の東西の塀の外で止まって残る。夜明けで消す。毎コマ new しない
//   [道, 始めの先頭の距離, 速さ]
// 11/18 持ち主 ⑥：砦の持ち場からは一本も見えなかった（カメラの描く遠さ 150m・霧の端 80m・田の列の止まりが 122〜136m で列の大半が切れていた）。
//   田の列は坂の下の田の手前（砦から百歩ほど）で止め、炎だけは霧に沈めない（夜の火は遠くでも見える）。煙は霧のまま
const TORCH_COLS = [
  [[[0, 240], [2, 98]], 70, 1.1], [[[-140, 228], [-92, 104]], 70, 0.9], [[[140, 230], [90, 106]], 70, 0.95],
  // 脇の列は台地へ上がり、砦の東西の塀の外を後ろ（北）へ回り込む（総がかりで砦を包む）
  [[[-130, 205], [-96, 92], [-80, 34], [-72, -20], [-64, -62]], 200, 1.9], [[[130, 205], [96, 92], [80, 34], [72, -20], [64, -62]], 200, 1.9],
].map(([P, d, v]) => [P.map(NW.fp), d * NW.k, v]);   // K834：松明の道も野の倍（始めの先頭の距離も）
function torchField(rt) {
  const W = rt.world, per = MEM_TIGHT ? 14 : 22, N = TORCH_COLS.length * per, GAP = 3.4;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) seed[i] = (i * 7.31) % 10;
  // 道ごとの区切りの長さ
  const lens = TORCH_COLS.map(([P]) => { const L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return L; });
  const at = (P, L, d, o) => {
    d = Math.max(0, Math.min(L[L.length - 1], d));
    let k = 1; while (k < L.length - 1 && L[k] < d) k++;
    const t = (d - L[k - 1]) / ((L[k] - L[k - 1]) || 1);
    o.x = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t; o.z = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t;
    return o;
  };
  // 白い加算の光球をやめ、細い炎の輪郭を透過で描く。
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 12, 0, 57);
  gr.addColorStop(0, 'rgba(185,40,3,0)'); gr.addColorStop(0.4, '#df4c08');
  gr.addColorStop(0.8, '#ff9a16'); gr.addColorStop(1, '#9d2504');
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 57);
  g.bezierCurveTo(13, 53, 27, 35, 26, 27); g.bezierCurveTo(36, 36, 34, 18, 37, 10);
  g.bezierCurveTo(49, 35, 48, 50, 32, 57); g.fill();
  g.fillStyle = '#ffc145'; g.beginPath(); g.moveTo(32, 54);
  g.quadraticCurveTo(25, 48, 34, 35); g.quadraticCurveTo(40, 49, 32, 54); g.fill();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2.8, sizeAttenuation: true, vertexColors: true, transparent: true,
    blending: THREE.NormalBlending, depthWrite: false, fog: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 2;
  rt.scene.add(pts);
  // 煙は全列で一つの点群を共用し、火のすぐ上だけに薄く流す。
  const smokeCanvas = document.createElement('canvas'); smokeCanvas.width = smokeCanvas.height = 32;
  const sg = smokeCanvas.getContext('2d'), shade = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
  shade.addColorStop(0, 'rgba(65,57,49,0.3)'); shade.addColorStop(1, 'rgba(65,57,49,0)');
  sg.fillStyle = shade; sg.fillRect(0, 0, 32, 32);
  const smokePos = new Float32Array(N * 3), smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3).setUsage(THREE.DynamicDrawUsage));
  const smokeMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(smokeCanvas), size: 3.2,
    transparent: true, depthWrite: false, opacity: 0.5, fog: true });
  const smoke = new THREE.Points(smokeGeo, smokeMat); smoke.frustumCulled = false; rt.scene.add(smoke);
  let t = 0, acc = 0, marchT = 0, retreat = 0;
  const q = { x: 0, z: 0 };
  const T = {
    pts, k: 1,
    update(dt) {
      t += dt; acc += dt;
      // 夜明けは寄せ道を逆にたどって坂下へ退く。消すだけでは退却の知らせと食い違う。
      if (rt.flags.retreating) retreat += dt * 4;
      else marchT += dt;
      // 色だけを暗くすると、通常合成の炎が黒い点として残る。煙と共に透過させる。
      mat.opacity = T.k;
      smoke.visible = pts.visible; smokeMat.opacity = T.k * 0.5;
      if (acc < 0.08 || !pts.visible) return;
      acc = 0;
      let i = 0;
      TORCH_COLS.forEach(([P, d0, sp], ci) => {
        const L = lens[ci], lead = Math.min(L[L.length - 1], d0 + marchT * sp) - retreat;
        for (let j = 0; j < per; j++, i++) {
          at(P, L, lead - j * GAP, q);
          const x = q.x + Math.sin(q.z * 0.05 + ci) * 2.5 + ((j & 1) ? 1.1 : -1.1), z = q.z;
          pos[i * 3] = x; pos[i * 3 + 1] = W.heightAt(x, z) + 2.4 + Math.sin(t * 5 + seed[i]) * 0.08; pos[i * 3 + 2] = z;
          const f = 0.75 + 0.15 * Math.sin(t * 9 + seed[i] * 7) * Math.sin(t * 13.7 + seed[i]);
          col[i * 3] = f; col[i * 3 + 1] = f * 0.65; col[i * 3 + 2] = f * 0.3;
          const rise = (t * 0.35 + seed[i]) % 1;
          smokePos[i * 3] = x + rise * 0.8; smokePos[i * 3 + 1] = pos[i * 3 + 1] + 1 + rise * 1.8;
          smokePos[i * 3 + 2] = z;
        }
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      smokeGeo.attributes.position.needsUpdate = true;
    },
  };
  T.update(0.1);
  return T;
}

// 本人の歩みだけ、前の板塀を越える行き先を倒れた所へ回す（world.moveWay）。立ったままの塀しか無い間は元の行き先のまま
let FRONT_WALLS = null;
const _bw = { x: 0, z: 0 };
function breachWay(u, want) {
  if (!u?.isPlayer || !FRONT_WALLS || !want) return want;
  const p = u.pos, sz = p.z < WALL_Z ? -1 : 1, wz = want.z < WALL_Z ? -1 : 1;
  if (sz === wz || Math.abs(p.x) > WALL_X + 1 || Math.abs(want.z - p.z) < 1e-3) return want;
  const cx = p.x + (want.x - p.x) * (WALL_Z - p.z) / (want.z - p.z);
  if (Math.abs(cx) > WALL_X + 1) return want;
  // 倒れた板（alive でない前の塀）の続く間を拾い、跨ぐ所に一番近い間を選ぶ
  let a = null, b = null, best = 1e9;
  for (let i = 0; i < FRONT_WALLS.length; i++) {
    const s = FRONT_WALLS[i];
    if (s.alive || !s.seg) continue;
    let lo = Math.min(s.seg[0], s.seg[2]), hi = Math.max(s.seg[0], s.seg[2]);
    for (let j = i + 1; j < FRONT_WALLS.length && !FRONT_WALLS[j].alive && FRONT_WALLS[j].seg; j++, i++) hi = Math.max(hi, FRONT_WALLS[j].seg[0], FRONT_WALLS[j].seg[2]);
    const d = cx < lo ? lo - cx : cx > hi ? cx - hi : 0;
    if (d < best) { best = d; a = lo; b = hi; }
  }
  if (a === null || (cx > a + 1.2 && cx < b - 1.2)) return want;
  // 土橋（x ±4）の上を通る。堀の掘られた所へは回さない
  let gx = Math.max(-3, Math.min(3, cx));
  gx = Math.max(a + 1.5, Math.min(b - 1.5, gx));
  // 12/05 12:30 クラウド t08（描かずの探り _t08_eastprobe：右の堀の段で本人が破れ口の外 (3,4) に三十秒立ち止まり、段の討ち取り0）：
  //   手前の点（3.2）に着いた（0.8 の内＝z4.0 まで）のに「近い」の幅が 3.5 で、次の点へ移らなかった。幅を着いた所の外まで（4.4）広げる
  const near = Math.abs(p.x - gx) < 1.6 && Math.abs(p.z - WALL_Z) < 4.4;
  _bw.x = gx; _bw.z = WALL_Z + (near ? -sz : sz) * 3.2; _bw.botRadius = 0.8;
  return _bw;
}

// 土橋の奥の板塀を二間ほど倒す（島津が塀を押し倒した所）
function breakWall(rt) {
  rt.flags.breachT = rt.t;
  const F = rt.flags;
  if (F.broken) return;
  F.broken = true;
  for (const s of F.walls) {
    const cx = (s.seg[0] + s.seg[2]) / 2;
    if (Math.abs(cx - BREACH.x) > 6 || !s.alive) continue;
    s.alive = false; s.hp = 0; s.hitFrom = { x: cx, z: WALL_Z + 4 };
    // 共通の倒れ角では板の先が約半歩浮く。土橋の平らな内側まで寝かせる。
    s.fallAngle = Math.PI / 2;
    rt.army.structFall(s);
  }
  sfx('taiko', 0.6);
}

// 12/31 クラウドし（K1756-109 文句表「藤堂・小早川・黒田の後詰が駆けつける見せ場が写らない」）：描かず携帯の見なし（_shi_t08_kozume.mjs）で、
//   書いた十三・十一・十一・十人の後詰が、共通の本物の兵の上限（K1270）で将一騎ずつに削られて着いていた（四つの手とも生きた兵 1）。
//   寄せの波と同じ SK（書いた数の七割まで上限で削らない・重さの帳で全数は ✕ の物）を後詰の四つの手にも。持ち場・強さ・台詞・刻は同じ・?k1231shi=0 で前
const K1231SHI = !/[?&]k1231shi=0\b/.test(typeof location !== 'undefined' ? location.search : '');
const KZK = (n) => (K1231SHI ? { capKeep: Math.round(n * 0.7) } : {});
// 藤堂高虎の手が砦の後ろから駆け付ける
function todoArrive(rt) {
  const F = rt.flags;
  if (F.todo) return;
  honjin.bito(rt);
  // 藤堂は秀長の家臣で蔦の旗、戸川達安は宇喜多の手で宇喜多の旗（家ごとに隊を分ける）。説明の札は出さず、台詞と法螺で知らせる（kaito 五1）
  F.todo = allyGroup(rt, { ...KZK(13), name: '藤堂高虎の手', anchor: { x: -8, z: -50 }, facing: 0, width: 8, aggro: 18, order: 'hold', seekRange: 18, noPursue: true, historicalOrders: true, noRout: true, dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '藤堂高虎', invuln: true, horse: true, hat: 'kabuto_w' } }, uS(4), uA(8)], TODO));
  // 11/18 クラウド持ち主：寄せる幅（aggro）を探す幅（seekRange 18）に揃え、藤堂・戸川が破れ口で敵を見ながら6秒立ち尽くさないように（cloud-10 の bot の知らせ）
  F.todo.anchor = { x: BREACH.x - 3, z: BREACH.z - 6 };
  // 12/12 19時 クラウド持ち主（重さ）：_f19_hikkakari 描かず 455秒 77ms＝藤堂の手 13人・戸川の手 11人・後ろの備（140）を一コマで作っていた（spawn 57ms）。
  //   戸川の手は〇・三秒後・後ろの備は〇・六秒後に分けて作る（数・持ち場・台詞の刻は同じ）。黒田・小早川も同じ。?k1212t08st=0 で前
  const stag = !/[?&]k1212t08st=0/.test(typeof location !== 'undefined' ? location.search : '');
  const togawaGo = () => {
  if (F.togawa || F.retreating) return;
  F.togawa = allyGroup(rt, { ...KZK(11), name: '戸川達安の手', anchor: { x: 4, z: -52 }, facing: 0, width: 8, aggro: 18, order: 'hold', seekRange: 18, noPursue: true, historicalOrders: true, noRout: true, dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '戸川達安', invuln: true, horse: true, hat: 'kabuto_m' } }, uS(3), uA(7)], UKITA));
  F.togawa.anchor = { x: BREACH.x + 4, z: BREACH.z - 6 };
  };
  const todoBack = () => KIT.backOf(rt, F.todo, { flag: 'todo', armor: TODO.armor, kind: 'spear', w: 16, depth: 8, count: 140, seed: 1587 });
  if (stag) { rt.after(0.3, togawaGo); rt.after(0.6, todoBack); } else { togawaGo(); todoBack(); }
  rt.after(4, () => rt.say('藤堂高虎', '構わぬ、宮部殿を見捨てられるか。藤堂与右衛門、参ったぞ！', 4));
  rt.after(8.5, () => rt.say('戸川達安', '宇喜多が手の者、戸川達安！　破れ口へ槍を入れよ！', 3.5));
  sfx('horagai', 0.8);
}

// 黒田官兵衛・小早川隆景の後詰が東の尾根から着く（藤堂の後に続く）
function reliefArrive(rt) {
  const F = rt.flags;
  if (F.relief) return;
  // 黒田は藤巴、小早川隆景は左三つ巴（違い鎌は後の秀秋の物で、この年には使わない）
  F.relief = allyGroup(rt, { ...KZK(11), name: '黒田官兵衛の手', anchor: NW.fw(96, 30), facing: -Math.PI / 2, width: 8, aggro: 14, order: 'hold', seekRange: 18, noPursue: true, historicalOrders: true, noRout: true, dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '黒田官兵衛', invuln: true, horse: true, hat: 'kabuto_m' } }, uS(3), uA(5), uG(2)], KURODA));
  // 東の尾根から土橋前の東脇へ進み、寄せ手を射程に収める。坂下へ追わない。
  F.relief.anchor = { x: 16, z: 14 };
  const stag = !/[?&]k1212t08st=0/.test(typeof location !== 'undefined' ? location.search : '');
  const kobaGo = () => {
  if (F.koba || F.retreating) return;
  F.koba = allyGroup(rt, { ...KZK(10), name: '小早川隆景の手', anchor: NW.fw(100, 42), facing: -Math.PI / 2, width: 8, aggro: 14, order: 'hold', seekRange: 18, noPursue: true, historicalOrders: true, noRout: true, dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '小早川隆景', invuln: true, horse: true, hat: 'kabuto_w' } }, uS(3), uA(5), uG(1)], KOBA));
  F.koba.anchor = { x: 20, z: 24 };
  };
  const reliefBack = () => KIT.backOf(rt, F.relief, { flag: 'kuroda', armor: KURODA.armor, kind: 'mixed', w: 16, depth: 8, count: 120, seed: 1588 });
  if (stag) { rt.after(0.3, kobaGo); rt.after(0.6, reliefBack); } else { kobaGo(); reliefBack(); }
  rt.say('黒田官兵衛', '島津の横を突く。宮部殿の砦は、もう落ちぬ', 4);
  rt.after(4.5, () => rt.say('小早川隆景', '小早川の者ども、尾根を下って島津の横腹へ！', 3.5));
  sfx('horagai', 0.7);
}
// 退却の知らせと同時に実際の隊と松明を坂下へ戻し、味方の追撃を止める。
function retreatAll(rt) {
  rt.flags.retreating = true;
  // 待つ備の管理を終える。残すと撤退を見届ける六秒の間に、
  // 共通処理が退却中の敵を持ち場へ戻し、味方にも攻める下知を出す。
  const reserve = rt.flags._dr;
  if (reserve) { reserve.E.length = 0; reserve.A.length = 0; }
  // 遠景の備は本物の隊とは別に動く。坂下に居残らせず、崩れた島津の軍勢も退かせる。
  // 本物の本陣に結んだ備は、下の退却の下知をその隊から読む。
  const rear = rt.flags.depth?.B;
  if (rear) for (const s of rear.sonae) if (!s.bound) depthRout(rear, s);
  for (const g of rt.army.groups) {
    clearMarch(g);
    if (g.team === 0) { g.order = 'hold'; g.noPursue = true; g.historicalOrders = true; g.aggro = 0; g.seekRange = 0; }
    else {
      southRetreat(g);
      // 坂の下の大将も床几を離れて退く。着座したまま滑って逃げない。
      for (const u of g.units) if (u.alive) u._crouch = false;
      g.noAI = false; g.order = 'retreat'; g.historicalOrders = true; g.noPursue = true;
      g.anchor = { x: g.anchor.x, z: NW.wz(240) }; g.aggro = 0; g.seekRange = 0;
    }
  }
}

// K661（11/26 Sanae）：元の setup が置く両軍の布陣。元の setup の同じ所から呼ぶ（順は前と同じ）。側は t08_nejirozaka/side.js（s06 島津編は豊臣が team 1）
function shimazuHon(...a) { return drainSteps(shimazuHonK(...a)); }
function* shimazuHonK(rt) {
  const W = rt.world, F = rt.flags;
  // ---- 坂の下の島津の本陣（義弘）：旗本に囲まれ、坂の下を動かない（kaito AR3）。遠景の作り物の大軍は置かない ----
  //   この年の名乗りは義珍（義弘と名乗るのは後。kaito 十4 名乗りは年に合わせる）
  F.shHon = yield* enemyGroup.k(rt, { faction: 'shimazu', name: '島津義珍の本陣', anchor: NW.fw(4, 150), facing: Math.PI, width: 12, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold', seekRange: 4 },
    dress([{ type: 'busho', n: 1, o: { name: '島津義珍', invuln: true, mustLive: true, horse: false, hat: 'kabuto_w', haori: 0x2a2626 } }, uS(10), uA(8)], SHIMAZU));
  F.shHon.noPursue = true;
  // 12/19 クラウド t08（act bot --mobile 0607・0613 の四戦とも忠隣の段〈段3〉で倒れ・247〜317秒）：共通の『既定は前進』（all_out.js・12/14）が
  //   開戦六十秒の後に本陣の noAI を外し、坂の下 (4,150) の義珍・義久・家久の本陣が坂を上って塀の外 z5〜40 で本人へ斬り込んだ（本陣:attack 10〜18 人）。
  //   史実で三人とも坂の下を動かない（討てない）。本陣を『史実で留まった備』（histStay・stayFirm・noAIFirm）にする。夜明けの退きは retreatAll のまま。?k1219t08hs=0 で前
  yield 1; if (K1219HS) histHold(F.shHon);
  const yU = F.shHon.units.find((u) => u.name === '島津義珍');
  if (yU) {
    // 義久・家久と同じく、手傷で狙いと名札を失って本陣から離脱しない。
    // 夜明けの退却は retreatAll の下知で行う。
    yU.onWound = () => { yU.hp = Math.max(1, yU.hp); };
    yU._crouch = true;
    if (!SH.flip) rt.scene.add(shogi(W, yU.pos.x, yU.pos.z, Math.PI));   // s06 は nejiroField が床几を置く
  }
  // 本陣の後ろに旗本の控え（寄れば本物の兵に替わる）。坂の上の砦からは松明の陰に沈む
  KIT.backOf(rt, F.shHon, { flag: 'shimazu', armor: SHIMAZU.armor, kind: 'mixed', w: 22, depth: 10, count: 240, gap: 2, seed: 1589 });
}
function miyabeForces(...a) { return drainSteps(miyabeForcesK(...a)); }
function* miyabeForcesK(rt) {
  const W = rt.world, F = rt.flags;
  // ---- 味方：宮部継潤の手と、塀の内の鉄砲 ----
  // 守将の宮部継潤は砦の奥の本陣で床几に座り、旗本に囲まれて下知する（塀へは出ない。kaito AR3・AV7）
  F.miyaHon = yield* allyGroup.k(rt, { name: '宮部継潤の本陣', anchor: { x: -4, z: -48 }, facing: 0, width: 8, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold', fullStrength: true },
    dress([{ type: 'busho', n: 1, o: { name: '宮部継潤', invuln: true, mustLive: true, horse: false, hat: 'kabuto' } }, uS(10), uA(6)], MIYABE));
  yield 1; if (K1219HS) histHold(F.miyaHon);   // 12/19 t08：守将の本陣も砦の奥を動かない（上の histHold）
  F.miyaU = F.miyaHon.units.find((u) => u.name === '宮部継潤');
  if (F.miyaU) {
    // 秀長・義久と同じく、本陣で下知する将を手傷で前線から退かせない。
    // 狙いから外す指定は名札も消すため、手傷の後の処理だけを受け持つ。
    F.miyaU.onWound = () => { F.miyaU.hp = Math.max(1, F.miyaU.hp); };
    F.miyaU._crouch = true;
    if (!SH.flip) rt.scene.add(shogi(W, F.miyaU.pos.x, F.miyaU.pos.z, 0));   // s06 は nejiroField が床几を置く
  }
  F.miyabe = yield* allyGroup.k(rt, { name: '宮部の手', anchor: { x: -14, z: -7 }, facing: 0, width: 14, aggro: 10, noRout: true, order: 'hold' },
    dress([uS(8), uA(26)], MIYABE));   // 11/17 K358：act bot が 605秒「島津が砦の中へなだれ込んだ」で負けた回あり（3回中1回）。味方の厚み（侍＋2・足軽＋8）
  yield 1; F.guns = yield* allyGroup.k(rt, { name: '塀の内の鉄砲', anchor: { x: 12, z: -4 }, facing: 0, width: 12, aggro: 6, noRout: true, order: 'hold', formation: 'line' },
    dress([uS(1), uG(20)], MIYABE));   // 11/17 K358：塀の内の鉄砲 14→20
  F.guns.garrison = true;   // 11/19 cloud-08：塀の内の鉄砲は塀の持ち場に残す。共通の寄せ（goal_foe）が本人の行き先（東の塀際 38,-6）へ呼び、東向きの横陣の端が塀に掛かって九人が一点に重なった（71〜76秒・cloud-18）
  F.guns.historicalOrders = true; F.guns.noPursue = true;   // 11/17 ソ四：始めから持ち場固定（段の更新が始まる前の4秒に ally_goal が本人の目当て (34,-6) へ連れ出し、鉄砲九人が一点に重なって止まった）
}

// 12/09 クラウドわ K834：地面の色・田・空き地・木の濃さは前の座標（広げる前の物差し）で書いたまま。world では NW.ux・uz を通して引く
const paddy0 = (x, z) => (z > 92 && z < 180 && Math.abs(x) > 10 && Math.abs(x) < 165
  ? (Math.abs(x % 24) > 1.5 && Math.abs(z % 28) > 1.5 ? 0.8 : 0) : 0);
function tint0(x, z, h, c) {
  // 砦の中と空堀は踏まれた土。坂は夏草、坂の下は田
  if ((Math.abs(z - MOAT.z) < MOAT.hw && Math.abs(x) > 4 && Math.abs(x) < WALL_X + 4) || eastMoatDepth(x, z) > 0)
    c.setRGB(0.19, 0.14, 0.09);
  else if (z > 2 && z < 72 && Math.abs(x) < 4) c.setRGB(0.32, 0.25, 0.14);
  else if (z < WALL_Z + 12 && z > -60 && Math.abs(x) < WALL_X + 4) c.setRGB(c.r * 0.55 + 0.16, c.g * 0.5 + 0.13, c.b * 0.45 + 0.08);
  else if (z > 85) c.setRGB(c.r * 0.6 + 0.05, c.g * 0.7 + 0.12, c.b * 0.6 + 0.04);
}
const clear0 = (x, z) => Math.abs(x) < 70 && z > -70 && z < 90;
const treeDensity0 = (x, z) => (Math.abs(x) > 80 || z < -80 ? 1 : 0.15);
const t08_nejirozaka = {
  lethal: true,   // 命懸けの戦場（lethal.js。先取り 11/9 豊臣B）
  foeHit: 1.0,
  minutes: 15, expectMin: 15,
  // 長い守備と忠隣との戦いに猶予を与え、終幕中だけ刻限を待つ。
  pacingCap: 1500,
  pacingWait: (rt) => !!rt.flags.ending,
  playerTaken: 0.35,   // 15分の長い守り（忠隣の坂で倒れた。11/8 bot）   // 15分の構成（docs/toyo15_plan_1108.md の 11）
  meleeGrace: { rate: 1, burst: 1, interval: 3.5, k1118: true },   // 11/19 cloud-08（中学生 bot 301秒：塀の外で侍二人に三秒で29・29・48を受け倒れた）：岩石城・山中城と同じ刃の間（kaito 11/18 の許し・一打の重さは変えない）
  noWake: true,
  flankWaiters: true,   // 11/19 08:10 UTC 持ち主（act bot 455・405秒 受けた傷 足軽10・0／受け流し74・48回＝正面の構えで全部受ける）：順を待つ島津の三人に一人は本人の脇へ回る（有岡・杭瀬川・八王子と同じ共通の形）
  quietArmyCalls: true,   // 11/18 クラウド（iMac 検品 renraku 240）：砦を守る戦。備ひとつの崩れで「味方が追撃に移った」「味方が総崩れ」の字を出さない
  noCavalryMix: true,   // 夜の坂を登って塀に取り付く寄せ。島津は徒で攻めた（馬で塀の内へ乗り込む兵を作らない。11/17 クラウド）
  // 見せかけの軍勢は置かない（kaito AQ6・AF・AP9）：遠景の大軍・奥の乱戦の補い・前線の小勢を足さない。島津の大軍は松明の列と、寄せる本物の兵で見せる
  noFrontFill: true,
  // 忠隣を本人の手で討つ段は、待つ備の新手を作らず奥へ下げる（11/14 クラウドゆ act bot：新手と斬り合い続け、忠隣の段が 345〜594秒・二度遊んで討ち取り249）
  // 守備の寄せを退かせた後も新手が続くと、持ち場へ戻って守備を終えられない。
  // 次の段では recalled が消えるので、次の寄せの厚みは保つ。
  // 12/13 01:40 クラウド t08（act bot --mobile 0128：坂へ打って出た段6 (-20,72) で共通の新手 11〜17 人が二十五m 内に居続け、囲みで倒れた。0105 の段7 も同じ）：
  //   続きの二段（13・15）は黒田・小早川に横を突かれ島津が崩れ始めた所なので、新しい待つ備を作らず、待つ備は九十m の奥（二線として見えたまま）へ下げる。
  //   段の寄せ（坂の島津勢・殿）と出ている新手は変えない。?k1213t08ry=0 で前
  reserveYield: (rt) => !!rt.flags.tadaU?.alive || !!rt.flags.retreating || !!rt.flags.dp?.cur?.recalled || (K1213RY && (rt.flags.dp?.i === 13 || rt.flags.dp?.i === 15) && rt.flags.k652m !== 'on'), reserveYieldBack: true,
  // 11/18 21:05 持ち主（描かずの数え・既定の手）：忠隣を追って本人が坂の下 (−23,55) へ出た時、本人から一番近い敵の向き（砦の方）に待つ備が置かれ、
  //   島津の新手二十八人が塀の内に湧いた（271秒・砦の内の敵 3→31。四十を十五秒で負け＝240秒の負けの元）。島津の新手は塀の外（坂の側）にだけ置く
  // 12/19 04:30 UTC クラウド t08（act bot --mobile 0401 の159秒：島津の新手が砦の北の奥 (109,-254)＝羽柴方の後ろの戦場の外に置かれ、
  //   端の内へ一息に十九m 引き戻された「戦場の外」「一息で飛んだ」五十五回）：inFort は砦の内（z −60 まで）しか見ず、砦の北の奥を外せていなかった。
  //   島津の新手は塀の外の坂の側（塀の線より南）にだけ置く。?k1219t08rn=0 で前
  reserveOk: (rt, p, foe) => !foe || (!inFort(p) && (!K1219RN || p.z > WALL_Z + 4)),
  reserveFrom: 50,  // 城攻めの既定の九十秒では、九十秒の時に本人の 30〜60m の敵が24人（物差し40）。夜討ちの寄せの間から二線を見せる（11/14 クラウドゆ）
  // 援軍は藤堂・戸川と黒田・小早川の下知で出す。共通の人数補充を
  // 残すと、島津撤退を見届ける段にも予告の無い新手が現れる。
  noReinforcements: true,
  frontlineDensity: false,
  // 行き先は頭上の▼一つ（kaito AS・AT・AV15）。ついていく相手の青い印は出さない
  noLeaderFollow: true,
  noGroundGuide: true,
  dpNoMark: true,
  // 地面の輪を消す指定だけでは、共通の行き先案内に矢印が残る。画面外でも▼の形を保つ。
  goalSignTriangle: true,
  // 11/18 持ち主 ⑥（270秒 874×402 の写真）：忠隣を指す縁の印が「名・✕✕・旗の箱・▼」の四つ重ねだった。相手を指す間は旗の箱を出さない
  goalEnemyNoFlag: true,
  // 11/18 持ち主 ⑥（120秒の写真）：突ける相手の赤い輪が本人の体に透けて腰の輪に見えた。体と塀の後ろは隠す
  spearRingDepth: true,
  // 共通の任務札が一件表示でも、①〜⑤を最初から並べる。
  goalsAllRows: true,
  // 行き先の案内中も所属印と武将名を残す。共通の省略だけでは敵の▼が一つも出ない。
  keepBattleSigns: true,
  enemyTriangleSigns: true,
  // 11/18 17:20 持ち主 ⑥（150秒 破れ口 874×402）：二十五m 内の乱戦で▼が十四並び、兵より印が目立った。本人を狙う敵と近い順の六人だけに▼（一コマに一度だけ選ぶ）
  enemySignVisible: (rt, u) => {
    // 11/19 06:20 持ち主 ⑥（368秒 段5 土橋 874×402）：任務の相手の頭上の白縁の▼（hud_overlay の drawEnemyHeadPointer）の上に赤い▼がもう一つ重なり、✕✕ と三段になった。
    //   enemyTriangleAll で共通の「目標の▼と同じ兵に二つ重ねない」が外れているので、任務の相手には赤い▼を出さない
    if (u === rt.army.missionMarkedEnemy) return false;
    const me = rt.player.u, p = me.pos;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      // 12/05 クラウド t08 持ち主（K738 alloc_prof MOBILE 120秒から30コマ：この戦だけの上位 enemySignVisible 501KB＝毎コマ length=0 で置き場を捨て push・splice で作り直し）：
      //   岩石城と同じ形（距離と兵を別の置き場・番号読み・splice せず選んだ物を Infinity に）。同じ順・同じ六人
      const cd = rt._triD || (rt._triD = []), cu = rt._triU || (rt._triU = []); let n = 0;
      for (let i = 0, U = rt.army.units; i < U.length; i++) { const v = U[i]; if (!v.alive || v.team === me.team || v.isStruct) continue; const aim = v.target === me || v.atk?.target === me, d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 625 || aim) { cd[n] = d + (aim ? 0 : 1e4); cu[n] = v; n++; } }
      for (let k = 0; k < 6 && k < n; k++) { let bi = 0, bd = Infinity; for (let j = 0; j < n; j++) if (cd[j] < bd) { bd = cd[j]; bi = j; } near.add(cu[bi]); cd[bi] = Infinity; }
      for (let j = 0; j < n; j++) cu[j] = null;   // 討たれた兵を次のコマまで持たない
    }
    return rt._triNear.has(u);
  },   // 11/18 20:35 持ち主：240秒（忠隣の段）の写真で本人を狙う寄せ手が多く▼が十一並んだ→狙う敵を先に、近い順の六人だけ   // （11/18 cloud-08：200秒の写真で塀際・坂の敵の頭上に赤い▼が二十ほど並び、軍勢の絵より印が目立った。本人の二十五m 内と、本人を狙う敵だけに▼）
  enemyTriangleAll: true,
  // 近い騎馬の味方も馬上の高さまで視点との重なりを調べ、描く間だけ人馬を一緒に避ける。
  nearAllyWholeOcclusion: true,
  // 東の尾根から来る黒田・小早川の名も、砦の奥から分かる距離にする。
  nameRange: 140,
  // 距離だけでなく名札の枠も確保し、近くの将で後詰二人の名を消さない。
  nameTagLimit: 12,
  // 11/18 持ち主：塀の陰の味方の幟を縦長の白枠で囲み、空の筒が本人の横や頭上に立った（150秒・450秒の写真・kwatch「ピンと輪が二重」）。
  //   雑賀・田野と同じく実旗は囲まず、行き先は根元の小さな印一つにする
  groundFlagGuides: true,
  goalEnemyNoFrame: true, // 11/19 ⑥：忠隣・猿渡を白枠で囲まず、名と▼だけ（具足と夜の斬り合いを見せる）
  // 11/19 05:20 ⑥ 330秒の写真：四十秒前に討った忠隣と猿渡の「討死」の札二つが画面の左半分を覆い、段4 の斬り合いが見えない
  //   →亡骸の「討死」の札は討って十秒だけ出す（K353④ の「死んだと分かる」は残す。討取りの呼ばわりは hideKillWord で今まで通り）
  hideNameTag: (u, rt) => u?.alive === false && u.killedAt != null && (rt?.army?.time ?? 0) - u.killedAt > 10,
  hideKillWord: () => false,
  footFlagGuides: true,
  // 見回りと会話の間も、印の場所と名を今の持ち場に揃える。
  // 五つの目標だけで選ぶと、右の堀を「土橋の塀」と呼び、会話中は土橋へ印が戻る。
  goalTargetOverride(rt) {
    const F = rt.flags, i = F.dp?.i ?? 0;
    if (rt.over || F.ending || F.retreating) return null;
    // 続きの段は番号が振り直されるため、元の持ち場ではなく今の寄せ先を示す。
    if (F.k652m === 'on') {
      const at = F.dp?.cur?.goal || F.dp?.cur?.at;
      if (!at) return null;
      const target = F.nejiroTarget || (F.nejiroTarget = {});
      target.x = at.x; target.z = at.z; target.unit = null; target.boss = false;
      target.hideDistance = 0; target.label = ''; target.action = '島津勢を討て';
      return target;
    }
    const unit = i === 7 && F.tadaU?.alive ? F.tadaU : null;
    // 忠隣を先に討っても寄せ手との戦いは続く。印を砦の内へ戻さない。
    // 11/22 05時 持ち主 クラウド（act bot --mobile 189・201秒の倒れ：忠隣がまだ坂の下 (z60 余り) にいる間に、印を追って坂 (-1,30) へ出て、
    //   藤堂・宮部の手（坂の z18〜26 に打って出た列）より前で忠隣の手に囲まれた）：忠隣が二十四m より坂の下にいる間は、印を味方の列の前（z24）に留める。
    //   忠隣は土橋へ斬り込んで来る（史実）ので、本人は列で待って迎え討つ。頭の印は忠隣のまま
    // 11/22 16時 持ち主 クラウド（中学生 bot --mobile 279秒の倒れ：右の堀で横から命100→32 のまま、印を追って坂 (1,30) へ出て近習に討たれた）：
    //   段7 で本人の命が四割五分を切ったら、命が六割へ戻るまで印を味方の列の後ろ（z18）に留める（敵の数と傷は変えない）
    const me = rt.player?.u;
    if (me?.alive && i === 7) { const r = me.hp / (me.maxHp || 1); if (r < 0.45) F.tadaHold = true; else if (r >= 0.6) F.tadaHold = false; } else F.tadaHold = false;
    const zCap = F.tadaHold ? 18 : 24;
    // 忠隣が東西へ流れた時も、印は味方の列を離れない。深手の時は列の後ろへ戻す。
    const at = unit ? (F.tadaHold || unit.pos.z > zCap || Math.abs(unit.pos.x - BREACH.x) > 24
      ? { x: BREACH.x + Math.max(-24, Math.min(24, unit.pos.x - BREACH.x)), z: Math.min(unit.pos.z, zCap) } : unit.pos) : i < 2 ? { x: 34, z: -6 }
      : i === 7 ? { x: BREACH.x, z: F.tadaHold ? 18 : 30 }
      : i === 8 || i === 9 ? shuryoku.EAST : i === 5 || i === 6 ? BREACH : POST;
    const target = F.nejiroTarget || (F.nejiroTarget = {});
    target.x = at.x; target.z = at.z; target.unit = unit; target.boss = !!unit;
    // 見回り先で話を聞く間も、六歩内という理由だけで行き先を消さない。
    target.hideDistance = 0;
    target.label = unit ? '' : i === 7 ? '土橋の前の坂' : i < 2 || i === 8 || i === 9 ? '右の堀' : i === 5 || i === 6 ? '破れ口' : '土橋の塀';
    target.action = unit ? '島津忠隣を討ち取れ' : `${target.label}へ向かえ`;
    return target;
  },
  // 11/10 関所3：持ち場に着くと行き先の▼が消えた（六歩内は隠す共通の決まり）。▼だけは寄せる島津勢の真ん中へ移す。
  //   味方の備や敵の呼び寄せ（goalTarget を使う ally_goal・goal_foe）は持ち場のままにする
  goalSignTarget(rt) {
    if (K1226SO && rt.flags.k652m === 'on' && !rt.over && !rt.flags.ending) return contSign(rt);
    const t = this.goalTargetOverride(rt);
    // 1/02 kaito2 フル九（自動の目 根白坂 179 秒「地に寝た旗に『島津忠隣』の名札と▼」・docs/specs/k0102_via_na.md・?k0102tn=0 で前）：
    //   忠隣が坂の下（z>24）に居る間、印は味方の列の前（z24）に留める作り（11/22）で、頭の印は忠隣のまま＝忠隣の居ない所（味方の足軽・塀の際）に
    //   「島津忠隣」の名と赤い▼が立った（204〜220 秒の六コマとも・本人は 114〜31m 先）。留めている間の▼は場所の印（金の▼・土橋の前の坂）にし、
    //   忠隣が列の前まで来て印が本人へ移ったら、今まで通り名と赤い▼。▼の見せ方だけ（印の所・味方の呼び寄せ・寄せ・勝ち負けは変えない）
    if (K0102TN && t && t.unit && (t.x !== t.unit.pos.x || t.z !== t.unit.pos.z) && rt.flags.k652m !== 'on') {
      const s = rt.flags.nejiroTome || (rt.flags.nejiroTome = {});
      s.x = t.x; s.z = t.z; s.unit = null; s.boss = false; s.hideDistance = 0; s.label = '土橋の前の坂'; s.action = t.action;
      return s;
    }
    if (!t || t.unit || rt.flags.k652m === 'on') return t;
    // 寄せの刻限後は残った予備兵へ誘わず、守備を終える持ち場を指す。
    if (rt.flags.dp?.cur?.recalled) return t;
    // 見回りと段の間は、敵でなく次の持ち場へ案内する。
    const i = rt.flags.dp?.i;
    // 12/26 試し遊び（K1325）：打って出る二段（12・13 坂の島津勢／14・15 坂の中ほどの殿）は、札が「土橋から打って出て」なのに▼が砦の内 (0,-5) のままで、
    //   ▼に従う人は塀の内に残り、坂の相手が来ず「持ち場の務めを果たせず」で負けた。▼だけを段の場（土橋の前の坂・坂の中ほど）へ出す。
    //   味方の呼び寄せ（goalTargetOverride）・寄せ・勝ち負けは変えない。?k1226so=0 で前
    if (K1226SO && i >= 12 && i <= 15) {
      const c = i & 1 ? rt.flags.dp.cur?.at : null, s = rt.flags.nejiroSortie || (rt.flags.nejiroSortie = {});
      s.x = c ? c.x : i < 14 ? BREACH.x : 8; s.z = c ? c.z : i < 14 ? 30 : 55;
      s.unit = null; s.boss = false; s.hideDistance = 6;
      s.label = i < 14 ? '土橋の前の坂' : '坂の中ほど';
      s.action = `${s.label}へ向かえ`;
      return s;
    }
    // 11/18 ソ四：最後の守りで土橋に立つ間は、任務の盾のピンが足元にある。頭上の▼を重ねず二重に見せない（kwatch「ピンと輪が二重」）
    if (i === 10 || i === 11) t.hideDistance = 6;
    if (i !== 4 && i !== 6 && i !== 7 && i !== 9 && i !== 11) return t;
    const foe = foeNear(rt, t);
    if (!foe) return t;
    const s = rt.flags.nejiroSign || (rt.flags.nejiroSign = {});
    s.x = foe.x; s.z = foe.z; s.unit = foe.unit; s.boss = false;
    // 堀を見張る印にも近づける。共通の六歩内で隠す判定で、守備中の▼を消さない。
    s.hideDistance = 0;
    s.label = '';   // 11/18 持ち主：ピンの上の「空堀」「島津勢」の字を出さない（kaito 10/23 絵で分からせ字は使わない。写真 look200）
    s.action = foe.moat ? '堀を見張れ' : '島津勢を討て';
    return s;
  },
  // 猿渡の討死は名のある知らせで伝え、共通の隊崩れの札を重ねない。
  bannerAllowed: (rt, text) => !/隊が崩れた|敵の組頭が討たれた/.test(text),
  // 布陣図の地名（docs/fujin/t08_nejirozaka.md）
  depth: T08_DEPTH,   // 軍勢の厚み・陣立て（t08_nejirozaka/depth.js）
  introMapPlaces: [{ x: 0, z: -14, name: '根白坂の砦' }, { ...NW.fw(14, -96), name: '羽柴秀長の本陣' }, { ...NW.fw(4, 172), name: '島津の陣' }],
  spawn: { x: -4, z: -30, heading: 0 },
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    namedKacchu: NEJIROZAKA_MIYABE_KACCHU,
    seed: 1587,
    time: 'dusk',   // 第一波は暮れ方。破れ口の前に夜へ（15分の構成）
    nightLift: 2.2,
    // 11/10 関所1：夜の中ほど・終わりで兵が白く光る骨のように浮いた（小牧と同じ）。兵だけの補光を止め、月光と松明で照らす
    unitNightScale: 0, lowNightExposure: 1.1,
    // 坂や空堀で足元の高さが追い付かないまま倒れても、床の上と取り違えず地面へ接地させる。
    terrainContactFalls: true,
    mist: true,
    paths: [ROAD],
    // 小丸川と坂の下の田は場外側。川筋・畦の寸法は推定で、戦う道を横切らない。
    streams: [{ pts: [[-300, 218], [-120, 208], [70, 218], [300, 238]].map(NW.fp), w: 13, depth: 1.5 }],
    // K834：高さ・色・田・木の濃さ・空き地・退く先は前の座標で引く（NW.ux・uz）。坂の下と東西の肩が倍に伸びる
    ...(NW.k > 1 ? { groundHalf: 240, moveLim: 235 } : {}),
    // 12/19 12:20 UTC クラウド t08（act bot --mobile 1159 の 408秒「兵が戦場の外に出た」藤堂高虎 (-32,-252)・「一息で飛んだ」-252→-234）：
    //   藤堂の手は (-8,-50) に生まれ、同じコマに持ち場を破れ口の後ろ (-3,-6) へ替えるので、共通の spawn_hide が端の群れ (-27,-200) へ移すずれを
    //   持ち場から測り、生まれた所との差（四十四m）だけ端の外へ置いていた（_t08_out.mjs で 423秒に同じ所を見た）。伏見・道明寺・根来寺と同じ f11Edge
    //   （このコマに出た兵の真ん中から測る）を立てる。兵の数・持ち場・強さは同じ。?f11edge=0 で前
    f11Edge: true,
    paddy: (x0, z0) => { const x = NW.ux(x0), z = NW.uz(z0); return paddy0(x, z); },
    height: (x, z) => height(NW.ux(x), NW.uz(z)),
    tint: (x, z, h, c) => tint0(NW.ux(x), NW.uz(z), h, c),
    clear: (x, z) => clear0(NW.ux(x), NW.uz(z)),
    treeDensity: (x, z) => treeDensity0(NW.ux(x), NW.uz(z)),
    fleeOut: (x, z, team) => team === 1 && z > NW.wz(110),
    trees: 260,
    tufts: 2200,
    groves: [{ x: -90, z: -20, r: 14, n: 16 }, { x: 95, z: 10, r: 14, n: 16 }].map((g) => ({ ...g, ...NW.fw(g.x, g.z) })),
    // 退く島津は坂の下へ消える（fleeOut は上で野の倍）
    // 12/05 07:10 クラウド t08（act bot --mobile 5回に3回：坂の印へ向かう本人が、破れ口の西の板塀 (-5〜-11,0) に押し付いて進めなかった）：
    //   本人（遊ぶ人の歩みの案内・足もとの印・bot）だけ、前の板塀を跨ぐ行き先は倒れた所（破れ口・土橋の上）を通す。兵の歩みは変えない
    moveWay: (army, u, want) => breachWay(u, want),
  },
  prelude: false,

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; const W = rt.world, F = rt.flags;
    F.ending = false; F.inT = 0;
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は豊臣が team 0（前と同じ）
    yield 1; F.walls = yield* kCall(NEJIRO_FIELD, 'fort', rt); yield 1; FRONT_WALLS = F.walls;   // K651：砦の塀・櫓・篝火・幟・宮部の陣幕・陣小屋（島津編 s06 も同じ関数で建てる）
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; NEJIRO_FIELD.camp(rt);
    yield 1; yield* shimazuHonK(rt);   // K661：坂の下の島津の本陣（s06 は側を入れ替えて同じ関数を呼ぶ）
    yield 1; NEJIRO_FIELD.shimazuCamp(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; addSite(rt, 'fort', 0, -20, '根白坂の砦');
    F.torches = torchField(rt);
    yield 1; yield* honjin.installK(rt, { MIYABE, SHIMAZU, dress });
    yield 1; yield* miyabeForcesK(rt);   // K661：宮部継潤の本陣・宮部の手・塀の内の鉄砲（s06 は側を入れ替えて同じ関数を呼ぶ）
    yield 1; const n = RANKS[rt.G.rank || 0]?.squad || 0;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // 12/12 19時 クラウド持ち主（全アカウント最優先・重さ）：_f19_hikkakari 描かず 648秒で 50ms 越え 7。194秒 61ms＝島津忠隣の近習の
    //   一人目（忠隣・馬上・兜）を戦の中で作る 24ms。1.6秒の猿渡信光 18ms も同じ。読み込みの間に同じ見た目を一度作って消す（鳶ヶ巣・長久手と同じ prewarmLooks）。
    //   数・強さ・出る時は同じ。島津編（側の入れ替え）は外す。?k1212t08pw=0 で前
    yield 1; if (!rt.def?.sideFlip && !/[?&]k1212t08pw=0/.test(typeof location !== 'undefined' ? location.search : '')) {
      try {
        yield 1; yield* prewarmLooksK(rt, [{ team: 1, o: { faction: 'shimazu' }, list: dress([
          { type: 'busho', n: 1, o: { name: '島津忠隣', horse: true, hat: 'kabuto_w', haori: 0x2a2626 } }, uS(1)], SHIMAZU) },
          { team: 1, o: { faction: 'shimazu' }, list: [{ type: 'busho', n: 1, o: { name: '猿渡信光', horse: true, hat: 'kabuto_w' } }, uS(1), uA(1)] },
          // 後詰の将（455秒 藤堂 20ms・黒田 22ms・戸川 16ms・小早川 10ms の一人目の作り）
          { team: 0, list: [...dress([{ type: 'busho', n: 1, o: { name: '藤堂高虎', horse: true, hat: 'kabuto_w' } }], TODO), ...dress([{ type: 'busho', n: 1, o: { name: '戸川達安', horse: true, hat: 'kabuto_m' } }], UKITA),
            ...dress([{ type: 'busho', n: 1, o: { name: '黒田官兵衛', horse: true, hat: 'kabuto_m' } }], KURODA), ...dress([{ type: 'busho', n: 1, o: { name: '小早川隆景', horse: true, hat: 'kabuto_w' } }], KOBA)] }]);
      } catch (e) { /* 出来なければ戦の中で作る */ }
      yield;
    }
    yield 1; if (n) rt.makeSquad({ x: -2, z: -24 }, 0, [{ kind: 'spear', n: Math.min(n, 16) }]);

    this.goalsHud(rt);
    for (const nmk of ['猿渡信光', '島津忠隣']) revealName(rt, nmk);
    rt.setPhase('brief');
    rt.obj('main', '根白坂の砦の土橋の塀を、島津の夜討ちから守る', 'main');
    rt.say('宮部継潤', '島津は今宵来る。塀一枚で持たせよ', 4);
    rt.after(4.5, () => rt.say(rt.G.name || nm(rt), '堀の底に、もう人の気配がします', 3.5));
    rt.after(9, () => this.begin(rt));
  },

  // 共通の任務札は今の一行だけなので、目標の札（hud_goals）で置き換え、①〜⑤を最初から全部並べて済んだ物に印。
  //   両軍の兵の数の棒（armybar）も上に出す（kaito 九1・九3・十二1）。樫井・真田丸と同じ作り。戦が終われば元へ戻す
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('nejiro-goals');
    const st = document.createElement('style');
    const H = 'html:root body #hud#hud#hud.nejiro-goals', P = `${H} #h-prog#h-prog.goal-mode`;
    st.textContent = `
${H} #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
${H} #armybar .clock { visibility:hidden !important; }
/* 任務は右上の五項目で読める。重複する青い任務札を行き先の印に重ねない。 */
${H} #center-call .cc.blue { display:none !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.nejiro-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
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
${P} .pg-goals :is(h3 b, li em) { display:none !important; }
/* 中央の呼び声が出ている間は行き先の札を隠す（重なって読めない。11/17 bot） */
html:root body #hud.nejiro-goals:has(#center-call .cc) #goal-sign .gs-tag { opacity:0 !important; }`;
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
      hud.root.classList.remove('nejiro-goals'); st.remove();
      return dispose.call(this);
    };
  },

  begin(rt) {
    const F = rt.flags;
    if (F.started || rt.over) return;
    F.started = true;
    rt.setPhase('battle');
    depthStart(rt, ctx(rt), steps(rt), () => this.win(rt));
  },

  // 戦の途中の保存（battle_checkpoint.js・K211／K363 見張り「根白坂に途中から続けるが無い」）：塀・破れ口・忠隣の三つの段の始まりから続ける。
  //   段の番号は段の流れ（b_depth.js）の番号。飛ばした段の出来事（夜になる・猿渡の討死）は音もなく起こす。
  //   忠隣の後の段（右の堀・最後の塀）は、忠隣の討ち取りの目当て（goals5 の boss）を戻せないので忠隣の段から続ける
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [4, 6, 7].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun && !F.started) this.begin(rt);
    if (!F.dp?.on) return;
    if (k > 4) {
      rt.world.setTime('night');
      F.saruDone = true;
      const sa = rt.army.units.find((q) => q.alive && q.name === '猿渡信光');
      if (sa) { sa.officerSaved = true; rt.army.kill(sa, null); }
    }
    depthJump(rt, k);
  }]),
  resumeAt(rt, step) {
    const P = step === 4 ? POST : step === 6 || step === 7 ? BREACH : null;
    return P ? { x: P.x, z: P.z - 3 } : null;
  },
  // 破れ口の段を続ける時は、段の寄せを始めから出す（?tsu3=0 で前）
  cpFreeGroups: (step) => (step === 6 ? ['1|破れ口の島津勢'] : null),
  afterResume(rt) { brResume(rt); },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    if (!(F.k652m === 'done' || this.goals5().every((g) => g.check(rt)))) {
      this.lose(rt, '砦を守る務めを果たせなかった');
      return;
    }
    F.ending = true;
    F.dawn = true;
    rt.setPhase('end');
    rt.world.setTime('morning');
    if (rt.world.fade) rt.world.fade.dur = typeof location !== 'undefined' && /[?&]k1756b7=0\b/.test(location.search) ? 12 : 60;   // K1756-109：夜明けが一瞬で来ないように
    // 締めが済むまで勝ちを確定しない。確定後は台詞と戦の更新が止まる。
    retreatAll(rt);
    sfx('horagai', 0.8);
    // 夜明け。島津は都於郡・佐土原へ退き、秀長の陣は尾藤知宣の言で追わなかった（義久が降るのは五月で、この朝の話ではない）
    rt.say('藤堂高虎', 'よう持ったな。島津の勢いも、これまでよ', 4);
    rt.after(4.5, () => rt.say('使番', '島津勢、都於郡と佐土原へ退いていきまする！', 4));
    rt.after(9, () => rt.say('宮部継潤', '追うな。中納言様の陣からの下知じゃ。この砦が落ちなんだ事が、何よりの手柄よ', 5));
    // 余韻：北の高城も囲みのまま。島津は降る道へ（義久が降るのは五月）
    rt.after(14.5, () => rt.say('使番', '高城は、なお囲みの内。中納言様の本隊が押さえております', 3.6));
    rt.after(18.5, () => rt.say('藤堂高虎', '島津が降るのも遠くはあるまい。九州が平らぐぞ', 3.6));
    // 本から足した（sengoku_gonbee_12 VOL.95：島津は力を残し、勝ちは紙一重だった）
    rt.after(23, () => rt.say('宮部継潤', '勝ちは紙一重であった。島津は、まだ力を残しておる', 4));
    rt.player.u.invuln = true;
    // 戦後は最低三十秒残し、最後の知らせの後も退く島津と砦を見届ける（11/11 共通要件46）。
    rt.after(30, () => {
      rt.objDone('main');
      rt.award((t) => { t.main = true; }, '根白坂の砦を守り抜いた');
      rt.finish({ scriptedEnd: true }, 1);
    });
  },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main');
    rt.tracker.main = false;
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true, failureReason: why }, 8);
  },

  update(rt, dt) {
    const F = rt.flags;
    KIT.backTick(rt);
    // 夜明けの締めでは段を更新しない。味方が減った時の共通の補充で、
    // 「もう一押し」と新手が現れ、追うなという下知を壊すのを防ぐ。
    // 続きの段は共通の続き処理が更新する。同じコマに二度進めない。
    if (!F.ending && F.k652m !== 'on') depthTick(rt, dt);
    // 11/29 01:20 UTC クラウド t08 持ち主（K564・iPhone 高）：記憶の量を返さない iPhone（Safari の既定）では上限が効かず、--mobile の描かずの数え
    //   （prototype/tools/_nej_memcount.mjs）で本物の兵が 250〜313（120秒 313・450秒 311）と携帯の上限250 を越えた。山中城・田野と同じ cap:250。
    //   これから寄せる島津の組（崩れる前）は減らさない。坂の下の床几の島津の本陣（動かない飾りの備）と、見えない所で待つ味方の後詰・本陣・列だけ減る
    // 11/29 08:20 UTC クラウド t08 持ち主（K564 の残り）：--mobile 描かずの数えで 480秒 256・570秒 263（新手と殿が出る段替わり）。砦の奥の羽柴の後詰
    //   （本人から百二十〜百七十m・六〜七人）が六人のまま残り外す物が尽きた → 田野・三方ヶ原と同じく百m 外で見えない組は四人まで（loFar 100）、
    //   カメラの後ろは二十五m 外から外してよい（behindR 25・高遠と同じ形）。寄せる島津の組は今まで通り減らさない
    // 11/30 stall_kick 係（K659・mem_budget --mobile 240秒の三秒ごとの数え：105秒 264・140秒 256＝新手が出た直後の一瞬だけ 250 越え）：
    //   半秒ごとに数え、越えていれば三秒を待たずに次のコマで上の間引きを回す（外す組と外し方は今まで通り）
    if (isTouch && (F._nzOvT = (F._nzOvT || 0) - dt) <= 0) {
      F._nzOvT = 0.5;
      let n = 0; for (let i = 0, U = rt.army.units; i < U.length; i++) { const u = U[i]; if (u.alive && !u.gone && u.type !== 'porter') n++; }
      if (n > 250) F._tkCapT = 0;
    }
    try { takatoMemCap(rt, dt, { cap: 250, loFar: 100, behindR: 25, skip: (g) => g.team === 1 && !g.routed && g !== F.shHon && !(F.honS || []).includes(g) }); } catch (e) { /* そのまま */ }
    // 12/19 23:40 UTC クラウド t08（重さ・_f19_hikkakari 描かず iPhone 見なし 600秒：90秒に生きた兵 321・120秒 284〈上限 250〉・一コマ中央 20.9〜22.9ms・50ms 越え 39）：
    //   上の上限は布陣の表の keep の味方の待ちの備（砦の奥の後詰・本陣）を外せない。根白坂 s06 と同じく共通の keepAllyTrim で、
    //   持ち場で待つだけの味方の備を本人の四十五m 外（かカメラの後ろ）から遠い順に四人まで減らす。寄せる島津・斬り合う組・将・旗は触らない。?k1219t08ka=0 で前
    try { keepAllyTrim(rt, 250, { off: !K1219KA }); } catch (e) { /* そのまま */ }
    // 12/20 00:40 UTC クラウド t08（重さ・描かず iPhone 見なし 180秒の組ごとの数え reports/t08_grp.json：90〜110秒 生きた兵 312〜323〈上限 250〉）：
    //   残ったのは keepAllyTrim の外の味方＝道の始めの『行軍の列』十八人（本人の三十七m 先で立つだけ）と『宮部継潤の本陣』二十人（砦の奥・四十四m・hold）、
    //   それと塀の内で寄せを待つ布陣の表の後詰（attack の下知のまま斬り合っていない者）。島津の寄せ・斬り合う者・将・旗は触らない。?k1220t08tr=0 で前
    try { nzExtraTrim(rt); } catch (e) { /* そのまま */ }
    // 11/29 01:30 UTC クラウド t08 持ち主（act bot --mobile 481秒 ★★ 2回「羽柴の後詰 21 二 6人が (11,0) で一点に重なり move のまま」）：
    //   布陣の表の味方の小さい備が砦の中の行き先へ移る途中、塀の際で押し合って一点に固まった。四秒ごとに見て、斬り合っていない表の味方の備が
    //   半分より多く半m 内に重なったまま八秒動かなければ、塀から離れた砦の内（北へ八m）に持ち場を移し、立ち止まって並び直させる
    // 12/05 11:40 UTC クラウド t08 持ち主（act bot --mobile 1121 の三戦に ★★ 2回「羽柴の後詰 03 一 6人 (-27,0) attack 散らし無」「同 25 二 5人 (20,0) atk1」）：
    //   四秒ごとの見回りでは重なりを見てから散らすまで四〜八秒かかり、bot の見張り（六秒）が先に数えた。二秒ごとに見て、三秒続けば散らす。
    //   一人だけ斬り合う備も見逃していた → 斬り合う者が半分に満たなければ、斬り合っていない者だけで重なりを見る
    if ((F._nzPileT = (F._nzPileT || 0) - dt) <= 0) {
      F._nzPileT = 2;
      for (const g of rt.army.groups) {
        // 12/05 18:20 UTC クラウド t08（act bot --mobile 1807 の 617秒 ★★「藤堂高虎の手 11人 (-20,10) hold・qualityAbstract9」＝続きの段で空堀の南の縁に重なった）：
        //   名のある味方の三つの備（宮部・藤堂・戸川）も表の備と同じ見回りで散らす
        // 12/23 18:40 UTC クラウド t08（act bot --mobile 1819 の 929秒の回 819秒 ★★「小早川隆景の手 8人 (11,18) attack・qualityAbstract8・行き先17m」）：
        //   東の尾根から来た黒田・小早川の後詰もこの見回りの外だった→同じく散らす。兵の数・強さ・持ち場の段は変えない。?k1223t08kb=0 で前
        // 12/23 19:50 UTC クラウド t08（act bot --mobile 1301 の 622秒 ★★「味方の新手 (46,0)」＝共通の待つ備の新手が板塀の線で重なった）：
        //   共通の『味方の新手』もこの見回りの外だった→同じく散らす。兵の数・強さ・持ち場の段は変えない。?k1223t08ns=0 で前
        if (g.team !== 0 || !(g._fjR || g === F.todo || g === F.miyabe || g === F.togawa || (K1223KB && (g === F.koba || g === F.relief)) || (K1223NS && g.name === '味方の新手')) || g.routed || g.isPlayerSquad) continue;
        const al0 = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.mounted);
        // 12/24 クラウド t08（act bot --mobile 0011 の 316秒 ★★「羽柴の後詰 03 一 21人 (-30,-1) hold・qualityAbstract20・atk0」＝板塀の内の際）：
        //   考えを省いた遠い兵（qualityAbstract・farSim）は刃を振らないのに、塀の際で四m 内の島津を的に持つだけで斬り合いと数え、二十秒散らさなかった。
        //   振っていない遠い兵は斬り合いに数えない。散らす持ち場も、大きな備は塀から輪の幅（1.3m×√人数）だけ離す。兵の数・強さ・段は変えない
        const fightU = (u) => u.atk || (!(K1224QA && (u.qualityAbstract || u.farSim)) && u.target && u.target.alive && (u.target.pos.x - u.pos.x) ** 2 + (u.target.pos.z - u.pos.z) ** 2 < 16 && !rt.army.wallBetween?.(u.pos, -1, u.target.pos));
        const nFight = al0.reduce((n, u) => n + (fightU(u) ? 1 : 0), 0);
        const al = nFight * 2 < al0.length ? al0.filter((u) => !fightU(u)) : al0;
        // 12/05 クラウド t08 持ち主（act bot --mobile 855秒 ★★「羽柴の後詰 20 一 7人が (-16,0) で一点に重なり・号令 attack・行き先無・qualityAbstract6」）：
        //   続きの段で攻めの下知を受けた備は、遠い敵を的に持つだけで斬り合っていなくても、ここで見逃していた。斬り合い（atk か四m 内の的）の時だけ見逃す
        // 12/05 06:15 クラウド t08（act bot --mobile 526秒 ★★「羽柴の後詰 15 一 6人 (-45,-1) attack」）：板塀の内の際で、塀の向こうの四m 内の島津を的に持つだけの備も
        //   斬り合いと見て見逃していた。的との間に塀がある時は斬り合いに数えない
        if (al0.length < 5 || al.length < 4 || nFight * 2 >= al0.length) { g._nzPile = null; continue; }
        let close = 0, cx = 0, cz = 0;
        for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
        cx /= al.length; cz /= al.length;
        for (let a = 0; a < al.length; a++) for (let b = a + 1; b < al.length; b++) if ((al[a].pos.x - al[b].pos.x) ** 2 + (al[a].pos.z - al[b].pos.z) ** 2 < 0.25) close++;
        if (close <= al.length / 2) { g._nzPile = null; continue; }
        const k = g._nzPile;
        if (!k || Math.hypot(cx - k.x, cz - k.z) > 1.5) { g._nzPile = { x: cx, z: cz, t: rt.t }; continue; }
        // 12/05 10:30 クラウド t08（act bot --mobile 562秒 ★★「羽柴の後詰 15 二 6人 (-36,0) attack」）：八秒待つ間に bot の見張り（六秒）が先に重なりと数えた。四秒続けば散らす
        if (rt.t - k.t < 3) continue;
        // 遠い兵は一度に少ししか動かせない。重なりが解けるまで四秒ごとに続ける。
        g._nzPile = { x: cx, z: cz, t: k.t };
        const abstract = al.some((u) => u.qualityAbstract || u.farSim);
        // 12/05 05:20 クラウド t08 持ち主（04:40 の残り★★ 231秒 (44,10)＝塀の外の空堀の東の角）：塀の外で重なった備を北へ八m 寄せると
        //   (44,2) で板塀の際のまま押し付け合う。塀の外（z>0）の備は堀を出た坂の側（南）へ持ち場を移す
        const outside = cz > WALL_Z + 0.5;
        //   塀の内の遠い兵も、その場で散らすと塀の向こうの点が捨てられて半分が残る。塀から四m 離れた内へ
        let ax = cx, az = outside ? cz + (abstract ? 4 : 8) : abstract ? cz - 4 : cz - 8;
        if (K1224QA) { const rr = 1.3 * Math.sqrt(al.length + 0.5) + 1; az = outside ? Math.max(az, WALL_Z + rr) : Math.min(az, WALL_Z - rr); }
        if (rt.world.walkable?.(ax, az) === false) { ax = cx; az = cz + 0; }
        //   攻めの下知のまま塀へ押し付け合う備も、今まで通り持ち場で立ち止まらせて並び直させる（231秒 (44,10)・855秒 (-16,0)＝どちらも塀の際）
        g.order = 'hold'; g.anchor = { x: ax, z: az }; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g._k466Wt = rt.t + 20;
        const me = rt.player?.u?.pos;
        al.forEach((u, n) => {
          const r = 1.3 * Math.sqrt(n + 0.5), a = n * 2.4, x = ax + Math.cos(a) * r;
          let z = az + Math.sin(a) * r;
          // 12/05 06:35 クラウド t08（act bot --mobile 536秒 ★★「羽柴の後詰 25 一 6人 (-38,0) attack」＝板塀の線の上で両側に分かれて重なった）：
          //   塀の向こうに立つ兵は散らしの点が塀を挟んで捨てられていた。その兵は塀を軸に写した自分の側の点へ散らす
          if (rt.army.wallBetween?.(u.pos, -1, { x, z })) z = 2 * WALL_Z - z;
          if (rt.world.walkable?.(x, z) === false || rt.army.wallBetween?.(u.pos, -1, { x, z })) return;
          // 遠い兵は移動先を受け付けないため、少しずつ持ち場の周りに広げる。
          if (u.qualityAbstract || u.farSim) {
            // 12/05 クラウド t08：0.6m では 231秒の回に散らしの四秒後もまだ重なっていた。遠い兵（画面の奥）なので一度に1.2m まで
            // 12/05 06:20 クラウド t08：探り（_t08_pileprobe.mjs）で 142〜197秒 (43,9〜11) の11人は1.2m ずつ寄せても四秒後に元の空堀の縁へ戻り、五十余秒重なり続けた。
            //   本人から四十m より遠い（夜霧で見えない）遠い兵は、一度に五m まで寄せる（点は歩ける所・塀を挟まない所だけ。六m を越すと「一息で飛んだ」になる）
            const far = !me || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 40, lim = far ? 5 : 1.2;
            const dx = x - u.pos.x, dz = z - u.pos.z, d = Math.hypot(dx, dz), k = d > lim ? lim / d : 1;
            u.pos.x += dx * k; u.pos.z += dz * k;
            const h = rt.world.heightAt?.(u.pos.x, u.pos.z); if (h != null && Number.isFinite(h)) u.pos.y = h;
            u.moveTo = null; u._farWant = null;
          } else u.moveTo = { x, z };
        });
      }
    }
    // 11/28 クラウド t08 持ち主（act bot 497秒「兵が戦場の外に出た」(-27,178)）：退く島津は z240 へ向かうが、本人が南（坂）を向くと
    //   画面の内なので共通の退場（画面の外だけ）が働かず、戦場の端（176）を越えて歩いた。坂の下の端（z166 より先・本人から百六十m 余り・夜霧の中）まで退いた名の無い兵は消す
    if (F.retreating && (F.edgeT = (F.edgeT || 0) - dt) <= 0) {
      F.edgeT = 1;
      // 表の後備は退却後に再び攻めの下知を受けることがあり、端で重なる。
      // 坂下の端まで退いた後備も、逃げる兵と同じく戦場から外す。
      for (const u of rt.army.units.filter((q) => q.alive && !q.gone && q.team === 1 && (q.fleeing || q.group?._fjR) && !q.name && !q.isPlayer && q.pos.z > NW.wz(166))) rt.army.despawn(u);
    }
    // 11/28 06:20 UTC クラウド t08 持ち主（act bot --mobile 897秒の回・506秒＝続きの段「兵が戦場の外に出た」(98,178)・(96,179)）：
    //   退きの下知（retreating）の外でも、続きの段の島津が坂下の端（176）を越えた。端の五歩手前より外の名の無い逃げる敵は消し、ほかは枠の内へ引き戻す（小田原と同じ形）
    if ((F.limT = (F.limT || 0) - dt) <= 0) {
      F.limT = 0.25;
      const L = (rt.world?.def?.moveLim || 176) - 5, gone = F._limGone || (F._limGone = []); gone.length = 0;
      for (let i = 0, U = rt.army.units; i < U.length; i++) {
        const u = U[i];
        if (!u.alive || u.gone || !u.pos || u.isPlayer || u.isStruct) continue;
        if (Math.abs(u.pos.x) <= L && Math.abs(u.pos.z) <= L) continue;
        if (u.team === 1 && u.fleeing && !u.name) { gone.push(u); continue; }
        u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z));
      }
      for (let i = 0; i < gone.length; i++) rt.army.despawn(gone[i]);
      gone.length = 0;
    }
    // 11/19 cloud-08（中学生 bot 640・457秒の倒れ＝塀の内外で囲まれた）：岩石城と同じ割り込み（命四割五分未満か囲まれた時、近くの味方が本人と打ち手の間へ入る。敵の数・傷は変えない）
    // 11/18 cloud-08（司令塔①・高遠の形）：中学生 bot が坂・二の丸で刃に囲まれ倒れた。命が四割五分を切ったら、三十歩の内の味方（弓・鉄砲を除く）を六人まで、
    //   本人と一番近い打ち手の間（本人から二歩・敵の側）へ割り込ませ、その打ち手を味方へ向ける（受ける傷の値と敵の数は変えない）
    { const me = rt.player.u;
      // 11/21 04時 持ち主 クラウド（中学生 bot 294秒の倒れ：忠隣を討った後、坂 (-1,35)→(15,18) を塀の外のまま右の堀へ向かう間に、命72→40→0 を四秒で受けた。割り込みは四割五分を切ってからで間に合わず）：
      //   塀の外（破れ口の段・忠隣を討った後）では、命が七割を切った所で割り込む（敵の数・傷は変えない）
      // 11/22 05時 持ち主 クラウド（act bot --mobile 189秒の倒れ：忠隣の段に入って十六秒、本人が忠隣の印を追って坂 (-1,32) へ出て、忠隣の手の足軽に囲まれ命97→0 を八秒で受けた）：
      //   忠隣の段で塀の外の坂にいる時も、破れ口の段と同じく七割で割り込み、二十二m・四人まで寄せる（藤堂・宮部の手は坂の z18〜26 に打って出ている。敵の数・傷は変えない）
      const slope7 = (F.dp?.i ?? -1) === 7 && me.pos.z > 4;
      const slopeReturn = (F.dp?.i ?? -1) >= 8 && (F.dp?.i ?? -1) <= 10 && me.pos.z > 24;
      // 11/22 14時 持ち主 クラウド（act bot 178秒の倒れ：忠隣の段で坂 (-3,33) へ出て、猿渡・忠隣の手の足軽に命100→0 を六秒で受けた。七割を待つと二度しか割り込めない）：
      //   忠隣の段で列（z24）より坂の下へ出た時は、命が満ちていても狙う刃があれば割り込む（敵の数・傷は変えない）
      const outEarly = me.pos.z > 2 && ((F.dp?.i ?? -1) === 6 || slope7 || (!!F.tadaU && !F.tadaU.alive)) && (me.hp < me.maxHp * 0.7 || (slope7 && me.pos.z > 24) || slopeReturn);
      if (me.alive && (me.hp < me.maxHp * 0.45 || me.mobbed || outEarly) && (F.ipGuardT = (F.ipGuardT || 0) - dt) <= 0) {   // 11/19 cloud-08：坂で足軽に囲まれた（命は満ちていても）時も割り込む（アクション好き 306秒の倒れ・敵の数と傷は変えない）
        const ahead7 = (slope7 && me.pos.z > 24) || slopeReturn;   // 11/22 14時：坂の列より前（act bot 182秒 (3,32) で命100→0 を六秒）
        F.ipGuardT = ahead7 ? 1 : 2;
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
          // 11/19 03時 持ち主 クラウド（歴史好き bot 364秒：忠隣を討った後、土橋 (-2,8) で島津の新手に囲まれ三十秒かけて倒れた。塀の内の味方は十五m の外）：
          //   忠隣を討った後に本人が塀の外（土橋）にいる時だけ、二十二m・四人まで寄せる（敵の数・傷は変えない）
          //   11/21：破れ口の段で塀の外（堀・土橋）へ出た時も同じ（描かずの通し：段6 で (0,7) に出て三十m 内の敵九十余に囲まれ倒れた）
          const out = me.pos.z > 0 && ((!!F.tadaU && !F.tadaU.alive) || (F.dp?.i ?? -1) === 6 || slope7), cap = ahead7 ? 7 : out ? 4 : 3, reach = ahead7 ? 30 : out ? 22 : 15;   // 列より前は三十m・七人まで（塀の守りは z0 より内なので空けない）
          for (const o of rt.army.units) {
            if (sent >= cap) break;   // 11/19 cloud-08：根白坂は塀の守りを空けない（三人・十五m まで。200秒「なだれ込んだ」負け）
            if (!o?.alive || !o.pos || o.team !== me.team || o === me || o.isStruct || o.fleeing || o.woundOut || o.civ || o.type === 'gun' || o.type === 'bow') continue;
            const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
            if (d > reach || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
            o.moveTo = { x: gx + (Math.random() - 0.5) * 2, z: gz + (Math.random() - 0.5) * 2 }; o.target = foe; o.aiT = Math.min(o.aiT || 0, 0.3); sent++;
            if (!first) first = o;
          }
          if (first && sent >= 2 && foe.target === me) { foe.target = first; foe.aiT = 0; }
          F.gkCover = first ? { u: first, until: rt.t + 4 } : null;
        }
      }
    }
    // 11/18 20:10 持ち主（journey 05:35 の残り・写真 hei_minami_mae）：塀の内で外を向くと、カメラが塀の上端より半歩高いだけで
    //   塀の向こうの寄せ手が隠れた→塀の内九歩以内で塀の外を向いた時だけ、肩越しを少し持ち上げる（南の塀と東の塀）。ほかの場では元の高さ
    {
      const p = rt.player, u = p?.u;
      let want = 0;
      if (u?.alive && !p.mounted) {
        const a = (p.yaw || 0) + (p.camYawOff || 0), x = u.pos.x, z = u.pos.z;
        if (z > -9 && z < 0.5 && Math.abs(x) < WALL_X) want = Math.max(want, sstep((Math.cos(a) - 0.2) / 0.5) * sstep((z + 9) / 4));
        if (x > WALL_X - 9 && x < WALL_X + 0.5 && z < 0.5) want = Math.max(want, sstep((Math.sin(a) - 0.2) / 0.5) * sstep((x - WALL_X + 9) / 4));
      }
      const cur = rt.def.camLift || 0;
      rt.def.camLift = cur + (want * 0.8 - cur) * Math.min(1, dt * 2);
    }
    // 11/19 03時 持ち主 クラウド（中学生 bot 206秒：味方の新手十二人が砦の西の外 (-45,-5) で attack・行き先無しのまま二十秒止まった。366秒にも (10,0) で一人）：
    //   三十m 内に敵がおらず八秒動かない味方の新手は、塀の内の破れ口の後ろ（本人が塀の内なら本人のそば）へ寄せる。二秒に一度だけ見る（敵の数・強さは変えない）
    if ((F.t08FreshT = (F.t08FreshT || 0) - dt) <= 0) {
      F.t08FreshT = 2;
      const me = rt.player?.u;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.name !== '味方の新手' || !g.count || g.routed || g.order !== 'attack') { if (g) g._t08St = null; continue; }
        let x = 0, z = 0, n = 0;
        for (const q of g.units) if (q.alive && !q.gone) { x += q.pos.x; z += q.pos.z; n++; }
        if (!n) continue;
        x /= n; z /= n;
        let foe = false;
        rt.army.forNear?.(x, z, 30, (o) => { if (!foe && o.alive && o.team !== 0 && !o.fleeing && !o.civ && !o.isStruct && Math.hypot(o.pos.x - x, o.pos.z - z) < 30) foe = true; });
        const S = g._t08St;
        if (foe || !S || Math.hypot(x - S.x, z - S.z) > 3) { g._t08St = { x, z, t: rt.t }; continue; }
        if (rt.t - S.t < 8) continue;
        g._t08St = null;
        const to = me?.alive && inFort(me.pos) ? { x: Math.max(-WALL_X + 6, Math.min(WALL_X - 6, me.pos.x)), z: Math.min(me.pos.z, -5) - 3 } : { x: BREACH.x + (x < 0 ? -6 : 6), z: -8 };
        g.stay = false; g.fixed = false; g.seekRange = Math.max(g.seekRange || 0, 25); g.anchor = to;
      }
    }
    // 11/18 18:35 持ち主（act bot 4戦に2回「号令『突撃』を出したが組の6人が逃げたまま・士気0・敵から218m」）：
    //   砦の内は逃げ場が無く、段の替わり（寄せの合間）に組頭が声を掛ければ傷の浅い者は得物を取り直して本人の下へ戻る（岩村と同じ形）。
    //   深手・得物を捨てた者は戻さない。段が替わる時に一度だけ
    if (F.dp?.on && F._sqI !== F.dp.i) {
      F._sqI = F.dp.i;
      let back = 0;
      for (const g of rt.squadGroups || []) {
        if (!g.count) continue;
        let n = 0;
        for (const u of g.units) {
          if (!u.alive || u.gone || !u.fleeing || u.woundOut || u.rearWound || u.dropped || u.wpnKind === 'none' || u.downed || u.hp < u.maxHp * 0.35) continue;
          u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
          u.squadRallyTo = null; u.squadRallySince = null; u.moveTo = null; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.8;
          if (rt.squad && !rt.squad.includes(u)) rt.squad.push(u);   // 遠くへ逃げて名簿から外れた者（下）も、戻れば組に数える
          n++;
        }
        if (n || g.routed) { g.routed = false; g.wavered = false; g.morale = Math.max(g.morale, 60); }
        back += n;
      }
      if (back >= 2) rt.say('組頭', '散った者ども、戻れ！　砦の内に逃げ場は無いぞ', 3);
    }
    // 11/19 02時 持ち主（act bot 361秒の★：組の二人が皆 逃げたまま「突撃」・敵から12m＝逃げて二十秒に満たず上の戻しがまだ）：
    //   本人が「突撃」を下知した時は、組の傷の浅い逃げ者は声に応じて得物を取り直し戻る（下知の一声で踏みとどまる）。下知ごとに一度
    const lc = rt.player.lastCmd;
    if (lc && lc !== F._t08Lc && rt.squad) {
      F._t08Lc = lc;
      // 11/21 04時 持ち主 クラウド（act bot 359秒の★：組8人の6人が逃げたまま「突撃」・崩れた組は頭が討たれ士気0）：
      //   崩れた組の士気を戻しても、動ける者の割合で士気が0へ押し戻され（army_groups の ready の割合）、次のコマにまた崩れていた。
      //   崩れていない本人の組があれば、戻る者はそちらへ移す（名簿持ちの戻りと同じ形）
      const home0 = lc.id === 'attack' ? (rt.squadGroups || []).find((g) => !g.routed && g.units.some((q) => q.alive && !q.fleeing && !q.isPlayer)) : null;
      if (lc.id === 'attack') for (const u of rt.squad) {
        if (!u.alive || u.gone || u.isPlayer || !u.fleeing || u.downed || u.woundOut || u.rearWound || u.dragging || u.hp < u.maxHp * 0.35) continue;
        if (u.wpnKind === 'none' || !u.wpn) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        if (home0 && u.group !== home0 && u.group?.routed) {
          const og = u.group; if (og?.units) og.units = og.units.filter((q) => q !== u);
          u.group = home0; home0.units.push(u); home0.initial = Math.max(home0.initial || 0, home0.units.length);
          const used = new Set(home0.units.filter((q) => q !== u && q.alive && !q.gone).map((q) => q.slot));
          let sl = 0; while (used.has(sl)) sl++; u.slot = sl; home0._slotChkAt = 0; home0._fitAt = 0;
        }
        const g = u.group; if (g?.routed) { g.routed = false; g.wavered = false; g.morale = Math.max(g.morale || 0, 60); }
        u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
        u.squadRallyTo = null; u.squadRallySince = null; u.moveTo = null; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2; u._t08RosT = 0;
      }
    }
    // 11/18 21:30 持ち主（act bot の★「号令『突撃』を出したが組の6人中5人が逃げたまま・百三十七m 先」3〜4戦に1回）：
    //   坂の下や砦の奥へ四十m より遠く逃げた名無しの者は、二秒ごとに組の名簿から外す（ただの退く味方になる。越前の squadMendMid と同じ形）。
    //   段替わりの呼び戻し（上）は組の備の者を見るので、外した者も傷が浅ければ戻る
    if (rt.squad && (F._sqPruneT = (F._sqPruneT || 0) - dt) <= 0) {
      F._sqPruneT = 2; const p = rt.player.u?.pos;
      // 11/18 22時 持ち主（act bot 358秒 同じ★がまだ出た：組の三人が皆 逃げたまま・敵から194m＝砦の奥で本人の四十m 内に立つ）：
      //   四十m 内でも、逃げて十二秒たっても戻らない名無しは名簿から外す（越前の kinome と同じ形）。戻れる者は段替わりの呼び戻しで組へ戻る
      if (p) for (let i = rt.squad.length - 1; i >= 0; i--) {
        const u = rt.squad[i];
        if (!u.alive || u.roster || u.isPlayer || !u.fleeing) { if (u.alive) u._t08FleeT = 0; continue; }
        u._t08FleeT = (u._t08FleeT || 0) + 2;
        if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 40 || u._t08FleeT > 12) rt.squad.splice(i, 1);
      }
      // 同じ 22時 act bot 355秒（組の四人の三人が逃げたまま＝崩れた初めの組 15人の名簿持ちの家来・号令 flee）：
      //   名簿持ちは外せない。逃げて十二秒たち、二十五m 内に敵がいなければ、脇差を抜いて崩れていない本人の組へ戻る（越前と同じ形）
      // 11/19 01時 持ち主（act bot 287秒の★：組が名簿持ちの一人だけになり、その一人が逃げて組も崩れたまま「突撃」＝戻る先の組が無かった）：
      //   崩れていない組が無い時は、その者の組の崩れを解いて、そこへ戻す
      const home0 = (rt.squadGroups || []).find((g) => !g.routed && g.units.some((q) => q.alive && !q.fleeing && !q.isPlayer));
      if (p) for (const u of rt.squad) {
        const home = home0 || u.group;
        if (!home) continue;
        if (!u.alive || u.isPlayer || !u.roster || !u.fleeing || u.downed || u.woundOut || u.rearWound || u.dragging) { if (u.alive && u.roster) u._t08RosT = 0; continue; }
        if ((u._t08RosT = (u._t08RosT || 0) + 2) <= 12) continue;
        // 11/18 23時 持ち主（22:50 の残り：205秒 忠隣の段の始めに崩れた初めの組の七人が、八m 内に敵がいて戻れず逃げたまま「突撃」）：
        //   砦の内（塀の内）は逃げ場が無い。逃げて二十秒たった名簿持ちは、敵が近くても得物を取り直して本人の組へ戻る（追い詰められた兵は向き直る）
        let foe = false;
        // 11/19 01時 持ち主（act bot 396秒の★：塀の外で逃げた名簿持ちの三人が、二十五m 内の敵に阻まれ戻らぬまま「突撃」）：塀の外でも三十秒逃げたら向き直って戻る
        if (!((inFort(u.pos) && u._t08RosT > 20) || u._t08RosT > 30)) for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25) { foe = true; break; }
        if (foe) continue;
        if (u.wpnKind === 'none' || !u.wpn) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        if (u.group !== home) {
          const og = u.group; if (og?.units) og.units = og.units.filter((q) => q !== u);
          u.group = home; home.units.push(u); home.initial = Math.max(home.initial || 0, home.units.length);
          const used = new Set(home.units.filter((q) => q !== u && q.alive && !q.gone).map((q) => q.slot));
          let s = 0; while (used.has(s)) s++; u.slot = s; home._slotChkAt = 0; home._fitAt = 0;
        }
        if (home.routed) { home.routed = false; home.wavered = false; home.morale = Math.max(home.morale || 0, 60); }
        u.fleeing = false; u.moraleFleeDir = null; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5; u._t08RosT = 0;
      }
      // 同じ act bot 358秒：四十m 内の組の四人が皆 逃げたまま「突撃」。組の動ける者が一人もおらず、本人の十m 内に敵がいない時は、段替わりを待たず組頭が呼び戻す（三十秒に一度）
      if (p && F.dp?.on && rt.t - (F._sqCallAt ?? -99) > 30) {
        let able = 0, fled = 0;
        for (const u of rt.squad) if (u.alive && !u.isPlayer) { if (u.fleeing) fled++; else if (!u.downed) able++; }
        let foe = false;
        if (!able && fled) for (const o of rt.army.units) if (o.alive && o.team === 1 && !o.fleeing && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 10) { foe = true; break; }
        if (!able && fled && !foe) { F._sqCallAt = rt.t; F._sqI = -1; }   // 下の段替わりの呼び戻しを次のコマに一度だけ走らせる
      }
    }
    // 11/18 持ち主（act bot「島津家久の本陣 11/9・秀長の本陣 14/12＝人数が初めより多い」）：床几の本陣は兵を足さない飾りの備。
    //   手負いの戻りなどで数が初めを越えた時は、初めの数も合わせる（大坂の n-nagashino と同じ直し）。三つ四つの備なので毎コマ見る
    for (const g of [F.hidenaga, F.shHon, F.miyaHon, ...(F.honS || [])]) if (g && g.count > g.initial) g.initial = g.count;
    // 夜明けの締めでも松明は消す。段が終わった同じコマに攻撃指示を戻さない。
    const T = F.torches;
    if (T && T.pts.visible) {
      if (F.ending) { T.k = Math.max(0, T.k - dt / 6); if (!T.k) T.pts.visible = false; }
      T.update(dt);
    }
    // 撤退を見届ける段でも、下の段替わりで後詰の索敵を戻して追撃させない。
    if (F.ending || F.retreating || !F.started) return;
    for (const g of [F.miyabe, F.guns, F.todo, F.togawa, F.relief, F.koba]) if (g) { g.noPursue = true; g.historicalOrders = true; }
    // 12/24 11:30 UTC クラウド t08（act bot --mobile 1108 の 778秒 達成の回 577秒 ★★「塀の内の鉄砲 9人 (47,2) 号令 attack・行き先26m・持ち場9」
    //   ＝塀の持ち場 (12,-4) の鉄砲衆が攻めの下知に替わり、三十五m 東の右の堀の塀際まで出て一点に重なった）：塀の内の鉄砲は塀の持ち場の備。
    //   段の間は一秒ごとに下知を『待て』・持ち場を塀の内へ戻す（撃つ間合いは鉄砲の届く所のまま）。兵の数・強さは変えない。?k1224t08gh=0 で前
    if (K1224GH && F.guns && F.guns.count && !F.guns.routed && (F._ghT = (F._ghT || 0) - dt) <= 0) {
      F._ghT = 1;
      const G = F.guns;
      if (!G._ghHome) G._ghHome = { x: 12, z: -4 };
      const H = G._ghHome;
      if (G.order !== 'hold' || !G.anchor || Math.hypot(G.anchor.x - H.x, G.anchor.z - H.z) > 4) {
        G.order = 'hold'; G.anchor = { x: H.x, z: H.z }; G.dest = null; G.path = null; G.onArrive = null; G.garrison = true;
      }
      // 12/24 20:40 UTC クラウド t08（1936 の 531秒 ★★：gh の後も『塀の内の鉄砲』が (47,1) で attack のまま重なった）：
      //   共通の加勢の呼び出し（army_relief の手の空いた味方の押し出し・crowd_rescue・本陣の守り）が攻めの下知と _ai.home を
      //   本人の前の (47,1) へ書き、gh は下知と持ち場だけ戻して兵の帰る先（_ai.home）を残していた。塀の持ち場の鉄砲は加勢に呼ばない
      //   （noRescue）・帰る先も塀の内へ戻す。兵の数・強さは変えない。?k1224t08gh=0 で前
      G.noRescue = true;
      const A = G._ai;
      if (A && A.home && Math.hypot(A.home.x - H.x, A.home.z - H.z) > 4) { A.home = { x: H.x, z: H.z }; A.ax = null; A.spot = null; }
      if ((G.aggro || 0) > 14) G.aggro = 14;
    }
    // 味方の隊も段の目当てへ動く（kaito AQ7・BK1）：破れ口の段は宮部の手が土橋の内へ詰め、忠隣の段は藤堂の手と共に土橋の前の坂へ打って出る
    const di = F.dp?.i ?? -1;
    if (di !== F.allyStep) {
      F.allyStep = di;
      const go = di === 7 ? { x: BREACH.x - 4, z: 26 } : di === 9 ? { x: shuryoku.EAST.x - (K1226MB ? 18 : 6), z: -6 } : di >= 5 ? { x: BREACH.x - 5, z: BREACH.z - 5 } : null;
      // 11/8 二2：秀長の陣は追い討ちをしていない。打って出るのは土橋の前の坂まで。黒田・小早川は東の尾根で島津の横に止まり、坂を下って追わない
      // 坂へ出ても持ち場を保つ。攻撃命令のままでは、生き残った寄せ手を坂下まで追ってしまう。
      // 次の守備では索敵の広さも戻し、忠隣の段の二十二歩を引き継がない。
      if (go) for (const [i, g] of [F.miyabe, F.todo, F.togawa].entries()) if (g && g.count && !g.routed) {
        // 三つの備を同じ中心へ詰めず、土橋の左右と後ろに守りを重ねる。
        g.anchor = { x: go.x + (i === 1 ? -12 : i === 2 ? 12 : 0), z: go.z - (i ? 8 : 0) };
        g.order = 'hold'; g.seekRange = di === 7 ? 22 : K1226MB && di === 9 ? 6 : 12;
      }
      if (di >= 12) for (const g of [F.relief, F.koba]) if (g && g.count && !g.routed) { g.order = 'hold'; g.seekRange = 18; }
    }
    // 12/24 06:25 UTC クラウド t08（act bot --mobile 0618 の 850秒 達成の回：『宮部の手』十一人が右の堀の内 (29,-5) で hold・索敵十二m のまま、
    //   十二〜二十五m 先の塀の内の島津を前に321・346秒と二十秒ずつ棒立ち〈敵を前に20秒止まった〉）：名のある味方の三つの備は、
    //   誰も的を持たない間が六秒続き、塀を挟まずに行ける敵が二十二m 内にいれば、その段の間は索敵を二十二m に広げて斬りかかる（追い討ちはしない）。
    //   兵の数・強さ・持ち場は変えない。?k1224t08mw=0 で前
    if (K1224MW && (F._mwT = (F._mwT || 0) - dt) <= 0) {
      F._mwT = 1;
      for (const g of [F.miyabe, F.todo, F.togawa]) {
        if (!g || !g.count || g.routed || g.order !== 'hold' || (g.seekRange || 0) >= 22 || K1226MB && di === 9) continue;
        let n = 0, cx = 0, cz = 0, busy = false;
        for (const u of g.units) { if (!u.alive || u.fleeing) continue; n++; cx += u.pos.x; cz += u.pos.z; if (u.target || u.atk) busy = true; }
        if (!n || busy) { g._mwIdle = 0; continue; }
        g._mwIdle = (g._mwIdle || 0) + 1;
        if (g._mwIdle < 6) continue;
        const c = { x: cx / n, y: 0, z: cz / n };
        const e = rt.army.nearestEnemy({ pos: c, team: 0 }, 22, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ && !rt.army.wallBetween?.(c, -1, o.pos));
        if (e) { g.seekRange = 22; g._mwIdle = 0; }
      }
    }
    const C = F.dp && F.dp.on && F.dp.cur;
    // 猿渡が生きている間は隊を退かせない。共通の持久戦処理は残り三人や刻限で退却禁止を解く。
    // 出現時の退却禁止も塀の段の上限より長くし、軍の更新前に期限が切れる隙間を作らない。
    if (di === 4 && C) for (const g of C.groups) {
      if (g.units.some((u) => u.alive && u.name === '猿渡信光')) g.noRout = true;
    }
    if (di === 4 && C) wallRush(rt, C);
    if ((di === 4 || di === 5) && K1212KC) kabeClimb(rt, F, dt);
    else if (di >= 6 && K1212KC) kabeOut(rt, F, dt);
    if (di === 9 && C) eastRush(rt, C);
    if (di === 9 && C && K1226EC) eastClimb(rt, F, C, dt);
    // 忠隣との一騎討ちでも、別の備が貼り付けば本人が忠隣へ向かえない。
    slopeCalm(rt, F, C && (di === 9 || di === 10 || (di === 7 && F.tadaHandDone && rt.t - C.t0 > 90)) ? C : null);
    // 12/05 14:45 UTC クラウド t08（act bot 1431 の二戦目：援けの段（段5）が 323→1260秒の切り上げ・討0。描かずの探りで表の『寄せの後ろ 13』が
    //   右の堀 (26,-5) の砦の内まで本人に付いて来て囲み、本人は土橋へ戻れなかった）：表の塊（_fjR）は塀の外で寄せる大軍。組の真ん中が砦の内へ入ったら、
    //   右の堀・土橋の段（9〜11）は塀の外の持ち場（z30）へ退かせる。数・強さは変えない
    if (K1225SW && di >= 12 && di <= 15) saruBack(rt, F, dt);
    if (di >= 9 && di <= 11 && (F._fjOutT = (F._fjOutT || 0) - 1) <= 0) {
      F._fjOutT = 30;
      for (const g of rt.army.groups) if (g.team === 1 && g._fjR && g.count && !g.routed && g.order !== 'retreat') {
        const c = g.center();
        if (inFort(c)) { g.order = 'retreat'; g.dest = { x: Math.max(-70, Math.min(70, c.x)), z: 30 }; }
      }
    }
    // 忠隣を追う坂でも、段の外の遠い寄せの鉄砲が横から撃ち続けないようにする。
    // 忠隣の手と、この段の寄せはそのまま戦う。
    // 12/12 23:00 クラウド t08（act bot --mobile 2254：忠隣を討った直後〈段4 の頭 284〜305秒〉、坂 (-1,35) の本人を表の『寄せの後ろ 12・13』の鉄砲・弓が
    //   撃ち続け命65→0）：忠隣の後の二段（8・9）も、本人が坂にいる間は段の外の表の塊の鉄砲・弓は本人を狙わない。数・強さは変えない。?k1212t08gn=0 で前
    // 12/19 16:40 UTC クラウド t08（act bot --mobile 1617 二戦目 336秒：右の堀の段〈段4・di9〉で本人が塀の外すぐ (8,7) に三十秒留まり、
    //   表の『寄せの後ろ 12 一』の弓が一〜二m から射続けて倒れた〈弓の傷 107・鉄砲 33〉。段の外の鉄砲・弓を黙らせるのは塀の九m 先からだった）：
    //   右の堀へ戻る間（8・9）は、塀の線の四m 内側から段の外の鉄砲・弓は本人を狙わない（sortieMob の back と同じ線）。数・強さは変えない。?k1219t08gb=0 で前
    // 12/24 15:30 UTC クラウド t08（act bot --mobile 1518 の一戦目 501秒：殿の段〈段7・di15〉の頭、坂 (19,104) で味方と斬り合う命百の本人に、
    //   広い戦場の『島津の寄せの大軍』の鉄砲が十三〜十五m から本人の隣の味方を撃ち、その弾が本人に二度当たり〈28・28〉、構えが崩れた所へ足軽の一突き四十で倒れた）：
    //   打って出た二段（13・15）も、段の外の鉄砲・弓は本人の三m 内の者を狙わない（土橋へ戻る段の nb と同じ）。段の寄せの鉄砲・兵の数・強さは変えない。?k1224t08nr=0 で前
    if ((di === 7 || di === 13 || di === 15 || (K1212GN && (di === 8 || di === 9))) && C) sortieGunsOff(rt, F, C, K1219GB && (di === 8 || di === 9) ? WALL_Z - 4 : WALL_Z + 9, K1224NR && (di === 13 || di === 15) ? 3 : 0);
    //   17:50 同じ持ち主（act bot 1743 の二戦：忠隣を討った直後〈段4 の頭 294・330秒〉に、まだ坂にいる本人を『寄せの後ろ 12』が囲んで倒した）：右の堀へ戻る間（8・9）も同じ
    // 12/19 09:15 UTC クラウド t08（act bot --mobile 0819 388秒：右の堀の段〈段4〉で、一人だけにした間引きが表の塊しか数えず、
    //   共通の待つ備の『新手』の侍が外れて段の『猿渡信光の先手』と重なり倒れた）：右の堀へ戻る間（8・9）は新手も数えて一番近い一人だけ。
    //   段の寄せ（猿渡の手）・兵の数・強さは変えない。?k1219t08rv=0 で前
    // 12/19 15:25 UTC クラウド t08（描かずの探り _t08_ghprobe 380〜408秒：右の堀の段〈di9〉で本人が砦の内 (14〜22,-21〜-31) に居る間、
    //   塀の外だけの間引きが外れ、砦の内へ入った共通の新手〈足軽十一・鉄砲五〉と広い戦場の『寄せの大軍』が十五〜二十一人で同時に本人を的にし、命94→3）：
    //   右の堀へ戻る間（8・9）に本人が砦の内（塀の線の四m 内側より奥）に居る時も、段の外の表の塊・新手・広い戦場の組で本人を的にしてよいのは近い順に三人まで。
    //   段の寄せ（家久の先手・猿渡の手）・兵の数・強さは変えない。?k1219t08in=0 で前
    if (di >= 7 && di <= 9 && K1212SM) {
      const inF = K1219IN && di >= 8 && !!rt.player?.u && rt.player.u.pos.z < WALL_Z - 4;
      sortieMob(rt, F, C, K1219RV && di >= 8, !inF && K1219RM && di >= 8, inF);
    }
    // 12/13 01:20 クラウド t08（act bot --mobile 0105 の二戦とも忠隣の段を越えたが、坂へ打って出た続きの二段で倒れた：614秒 段6〈表の『寄せの大軍』と近習に囲み〉・
    //   741秒 段7〈共通の待つ備の『新手』二十人前後が二十五m 内に居続け、足軽の囲みで命が尽きた〉）：続きの二段（13・15）でも、段の外の表の塊と共通の新手で
    //   本人を的にしてよいのは近い順に三人まで（黒田・小早川に横を突かれ島津は崩れ始めていた）。段の寄せ・殿は変えない。兵の数・強さも変えない。?k1213t08sr=0 で前
    // 12/19 08:05 UTC クラウド t08（act bot --mobile 0732 862秒：殿の段〈段8・di15〉で本人が塀の内へ退くと、ここまでの間引きが外れ〈塀の外だけ〉、
    //   共通の待つ備の『新手』三十二人が一度に付いて倒れた）：続きの二段（13・15）は本人が塀の内へ退いても同じく近い順に三人まで。兵の数・強さは変えない。?k1219t08si=0 で前
    // 12/19 18:30 UTC クラウド t08（act bot --mobile 1617 546秒：坂へ打って出た段〈段6〉で本人が坂の下 z88〜130 まで追い、
    //   共通の『新手』の三人と段の新手に囲まれ 518〜524秒に命90→10）：本人が坂の下 z85 より先へ追う間は、段の外の表の塊と新手で
    //   本人を的にしてよいのは一番近い一人だけ（夜の坂の下で島津の本手は黒田・小早川に横を突かれ退き始めていた）。段の寄せ・殿・兵の数・強さは変えない。?k1219t08fr=0 で前
    // 12/19 19:20 UTC クラウド t08（act bot --mobile 1854 の二戦：忠隣の段〈段3・di7〉で忠隣の近習五人が一度に本人へ付き、
    //   二戦で近習の傷 209・147）：近習で本人を的にしてよいのは近い順に二人まで（残りは忠隣の脇で味方の備と斬り合う）。
    //   忠隣その人と、近習の数・強さは変えない。?k1219t08kj=0 で前
    if (di === 7 && K1219KJ) tadaGuardCap(rt, F);
    // 12/23 09:55 UTC クラウド t08（act bot --mobile 0722 584秒：殿の段〈段8・di15〉で命六割台の本人を表の足し『猿渡信光の先手』の侍二人が
    //   坂 (-3,74) で交互に斬り、三人までの間引きの内で倒れた）：打って出た二段で本人の命が七割を切ったら、段の外の表の塊・新手で
    //   本人を的にしてよいのは一番近い一人だけ。段の寄せ・殿・兵の数・強さは変えない。?k1223t08lh=0 で前
    else if ((di === 13 || di === 15) && K1213SR) { const pu = rt.player?.u; sortieMob(rt, F, C, true, (K1219FR && !!pu && pu.pos.z > 85) || (K1223LH && !!pu && pu.hp < pu.maxHp * 0.7), K1219SI); }
    // 12/23 03:30 UTC クラウド t08（act bot --mobile 0314 626秒：殿の段〈段7・di15〉で命四割の本人を、段の寄せ『義珍の旗本の殿』の槍・侍が
    //   四方から囲み〈囲み・背の傷〉、三十秒で倒れた）：打って出た二段（13・15）は、段の寄せの槍・侍で本人を的にしてよいのは近い順に三人
    //   （命が半分を割ったら二人）まで。残りは横の味方の備と斬り合う。殿の鉄砲衆・段の鉄砲は変えない。兵の数・強さは変えない。?k1223t08sc=0 で前
    if ((di === 13 || di === 15) && C && K1223SC) stageMeleeCap(rt, F, C, true);
    // 12/24 09:40 UTC クラウド t08（act bot --mobile 0923 の一戦目 648秒：殿の段〈段7・di15〉で本人が坂の下 (-2,136) まで追い、命半分を割ってから
    //   段の寄せ『殿の鉄砲衆』が十七〜二十四m から 28・14・11・28・28 と撃ち続けて倒れた〈鉄砲の傷 109・段の鉄砲は手つかずだった〉）：
    //   打って出た二段で本人の命が半分を割ったら、段の鉄砲・弓で本人を的にしてよいのは一番近い一人だけ（残りは横の味方の備を撃つ）。殿の鉄砲衆の数・強さは変えない。?k1224t08tg=0 で前
    if ((di === 13 || di === 15) && C && K1224TG) stageGunCap(rt, F, C);
    // 12/23 12:25 UTC クラウド t08（act bot --mobile 1206 444秒：土橋へ戻る段〈段5・di11〉で段の寄せ『島津義珍の旗本』の侍・足軽が
    //   本人を囲み〈距1.4〜2.2〉、430秒の足軽の一突きで命46→22、444秒に倒れた。段の外は db・dm で間引いたが段の寄せは手つかずだった）：
    //   土橋へ戻る段（10・11）も、段の寄せの槍・侍で本人を的にしてよいのは近い三人（命半分で二人・三割で一人）まで。兵の数・強さは変えない。?k1223t08ds=0 で前
    if ((di === 10 || di === 11) && C && K1223DS) stageMeleeCap(rt, F, C);
    // 12/19 07:20 UTC クラウド t08（act bot --mobile 0707 の二戦目 506秒：土橋へ戻る段〈段5・di11〉に塀の内 (14,0)〜(28,-19) で
    //   共通の待つ備の『新手』三十一人と表の『島津義弘の備』九人が段の義珍の旗本と一度に本人へ寄せ、二十五m 内の敵67・囲みで倒れた）：
    //   土橋へ戻る段（10・11）は塀の内でも、段の外の表の塊と共通の新手で本人を的にしてよいのは近い順に三人まで。段の寄せ（義珍の旗本）は変えない。
    //   兵の数・強さは変えない。?k1219t08dm=0 で前
    // 12/23 07:40 UTC クラウド t08（act bot --mobile 0722 391秒・05:46 の 424秒・05:07 の 623秒と同じ形：土橋へ戻る段〈段5・di11〉で本人が塀の外 (7,11) へ追って出て、
    //   表の『寄せの後ろ 13 二』・広い戦場の『遠くの備』・共通の『新手』の三人が横と背から足軽20・侍22・弓40 を重ね、六秒で命96→0）：
    //   土橋へ戻る段で本人が塀の四m 先に出ている間は、段の外の鉄砲・弓は本人を狙わず、表の塊・新手・広い戦場の組で本人を的にしてよいのは一番近い一人だけ
    //   （持ち場は塀の内の土橋）。段の寄せ（義珍の旗本）・兵の数・強さは変えない。?k1223t08db=0 で前
    else if ((di === 10 || di === 11) && K1219DM) {
      const out = K1223DB && !!rt.player?.u && rt.player.u.pos.z > WALL_Z + 4;
      // 12/24 02:45 UTC クラウド t08（act bot --mobile 0215 の二戦目 412秒：土橋へ戻る段〈段5〉で命の減った本人を、表の『寄せの後ろ 13 一・二』の鉄砲が
      //   9〜14m から 22・28 と撃ち込み〈鉄砲の傷 94〉倒れた。塀の四m 先に出ていない間は鉄砲の間引きが掛からなかった）：
      //   土橋へ戻る段で本人の命が半分を割ったら、塀の内でも段の外の鉄砲・弓は本人を狙わない。段の寄せ（義珍の旗本）・兵の数・強さは変えない。?k1224t08dg=0 で前
      const low = K1224DG && !!rt.player?.u && rt.player.u.hp < rt.player.u.maxHp * 0.5;
      // 12/24 07:30 UTC クラウド t08（act bot --mobile 0701 の一戦目 438秒：dg の後も、命33 の本人が段の寄せ『義珍の旗本』と組み合う間、
      //   表の『寄せの後ろ 13 一』の鉄砲が十一〜十四m から本人の隣の味方を撃ち、その弾が本人に当たって 15・14・11・11 で倒れた〈的は本人でない＝dg の外〉）：
      //   命が半分を割った間は、段の外の鉄砲・弓が本人の三m 内の者を狙う一発も止める。段の寄せ・兵の数・強さは変えない。?k1224t08nb=0 で前
      if ((out || low) && C) sortieGunsOff(rt, F, C, out ? WALL_Z + 4 : -1e9, low && K1224NB ? 3 : 0);
      sortieMob(rt, F, C, true, out, true);
    }
    // 12/24 09:00 UTC クラウド t08（act bot --mobile 0718 の二戦目 452秒：土橋へ戻る段から坂へ打って出る段への替わり目〈立て直しの段 di12〉に、
    //   塀の外 (3,11) へ出ていた本人を表の『寄せの後ろ 13 二』の足軽が囲み一突き四十を二度＝立て直しの五秒は段の外の間引きが一つも掛からなかった）：
    //   打って出る前後の立て直し（12・14）で本人が塀の四m 先にいる間は、段の外の鉄砲・弓は本人と本人の三m 内を狙わず、
    //   表の塊・新手・広い戦場の組で本人を的にしてよいのは一番近い一人だけ。兵の数・強さは変えない。?k1224t08rt=0 で前
    else if ((di === 12 || di === 14) && C && K1224RT && rt.player?.u?.alive && rt.player.u.pos.z > WALL_Z + 4) {
      sortieGunsOff(rt, F, C, WALL_Z + 4, 3);
      sortieMob(rt, F, C, true, true, false);
    }
    // 12/20 05:50 UTC クラウド t08（act bot --mobile 0441 194秒：破れ口の段〈di6〉で本人が破れ口の外の坂 (-5,35) へ追って出ると、
    //   表の『寄せの後ろ 12・13』の鉄砲二十八・足軽二十が三秒で命86→21）：破れ口の段も、本人が塀の九m 先に出たら段の外の鉄砲・弓は本人を狙わず、
    //   表の塊・新手で本人を的にしてよいのは近い順に三人（塀の十五m 先からは一番近い一人）まで。段の寄せ（破れ口の島津勢）・兵の数・強さは変えない。?k1220t08br=0 で前
    if (di === 6 && C && K1220BR) {
      sortieGunsOff(rt, F, C, WALL_Z + 9);
      sortieMob(rt, F, C, true, !!rt.player?.u && rt.player.u.pos.z > WALL_Z + 15, false);
    }
    if (di === 6 && C) breachRush(rt, C);
    else if (F._t08Run?.size) { for (const u of F._t08Run) if (u._t08Sp != null) { u.speed = u._t08Sp; u._t08Sp = null; } F._t08Run.clear(); }
    // 15分の構成：忠隣の段で手の者と九十秒斬り合ったら、寄せ手は退き、忠隣と近習は土橋へ寄り続ける（手の者を討ち尽くすまで十分続いた。11/8 bot）
    if (C && di === 7 && rt.t - C.t0 > 90 && !F.tadaHandDone) {
      F.tadaHandDone = true;
      // 組頭が生きている組は士気を下げるだけでは退かない。下知で坂の下へ退かせる。
      for (const g of C.groups) if (g !== F.tada && g.count) {
        southRetreat(g);
        clearMarch(g);
        g.noRout = false; g.morale = 0;
        g.order = 'retreat'; g.historicalOrders = true; g.noPursue = true;
        g.anchor = { x: g.anchor.x, z: NW.wz(150) }; g.aggro = 0; g.seekRange = 0;
      }
      rt.say('宮部の侍', F.tadaU?.alive
        ? '忠隣の寄せ手が退くぞ！　忠隣は、なお土橋へ斬り込んでくる！'
        : '忠隣の寄せ手が退くぞ！　土橋の前で槍を揃えよ！', 3);
    }
    huntPlayer(rt, F, dt, di);
    shimazuTorches(rt, F, dt, di);
    // 忠隣は刻限で味方に討たせない。主人公の止めまで斬り込みを続け、目標を未達のまま先へ進めない。
    // 負け方：砦の中に島津が多く入り込んだまま
    F.scan = (F.scan || 0) - dt;
    if (F.scan <= 0) {
      F.scan = 0.5;
      let k = 0;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.woundOut && u.group?.order !== 'retreat' && !u.group?._fjR && inFort(u.pos) && Math.hypot(u.pos.x - 36, u.pos.z + 4) > 18) k++;   // 11/19 cloud-08：④右の堀の持ち場（東の塀の内 36,-4）で本人が斬り合う家久の手は数えない（act bot 451秒：本人が言われた堀で戦う間に負けた）
      F.inside = k;
    }
    // 11/20 cloud-08（K457 司令塔の判断）：表の塊（_fjR・寄せの後ろの大軍）は数えない。負けは筋書きの寄せ手の侵入だけで決める
    // 四十人以上の侵入が十五秒続いた時だけ守りの破れとする。途切れた侵入を足し合わせない。
    // 11/19 cloud-08（中学生 bot 200・202・271秒「なだれ込んだ」負け＝どれも塀が倒れて四十秒前後）：塀が倒れてから六十秒は、宮部の槍衆が穴へ着くまでの間として数えない
    F.inT = F.inside >= 40 && !(rt.t - (F.breachT ?? -1e9) < 60) ? F.inT + dt : 0;
    if (F.inT >= 15)this.lose(rt, '島津が砦の中へなだれ込んだ');
  },
};

// 11/18 09:30 持ち主（描かずの数えで、塀の段の寄せ手三十人が堀の外 z 24〜32 に七十秒立ち尽くし、塀に一人も取り付かない。
//   本人の八歩内の敵は百秒の間 0〜2 人。「梯子を掛けおった」の台詞だけで、塀の上の斬り合いが無かった）：
//   塀の段の寄せ手（攻めの下知のまま堀の外にいる組）を、本人の前の塀ぎわ（塀の外一歩）へ寄せる。散って塀に押し当たった兵は共通のよじ登り（startWallClimb）で越えてくる。
//   敵の数・強さは変えない。退きの下知（withdrawWave）が出たら共通どおり坂の下へ
function kabeClimb(rt, F, dt) {
  if ((F._kcT = (F._kcT || 0) - dt) > 0) return;
  F._kcT = 2;
  const walls = F.walls || [];
  const K = F._kcSet || (F._kcSet = new Set());
  let inside = 0;
  for (const u of K) {
    if (!u.alive || u.dying || u.fleeing || u.gone) { K.delete(u); continue; }
    if (u.climb) { inside++; continue; }
    if (u.pos.z > WALL_Z + 0.3) { K.delete(u); continue; }   // 越えずに外へ戻った者は数えない
    inside++;
    // 越えた者：塀の内の近い表の味方へ。的が生きている間は替えない
    if (u.target && u.target.alive && !u.target.isPlayer) continue;
    let best = null, bd = 15 * 15;
    for (const o of rt.army.units) {
      if (!o.alive || o.team !== 0 || o.isPlayer || !o.group?._fjR || o.isStruct || o.civ || o.isCourier || o.fleeing || o.noTarget || !o.pos) continue;   // 表の味方の備（羽柴の後詰）だけ＝宮部の手は削らせない
      const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
      if (d < bd && o.pos.z < WALL_Z) { bd = d; best = o; }
    }
    if (best) { u.target = best; u.aiT = 0; }
  }
  if (inside >= 16) return;
  let n = 0;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g._fjR || !g.count || g.routed || g.order === 'retreat' || rt.flags.retreating) continue;
    for (const u of g.units) {
      if (n >= 3 || inside + n >= 16) return;
      if (!u.alive || u.dying || u.fleeing || u.climb || u.mounted || u.name || u.noTarget || K.has(u) || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
      if (u.pos.z < WALL_Z + 0.3 || u.pos.z > WALL_Z + 6 || Math.abs(u.pos.x) > WALL_X - 2 || Math.abs(u.pos.x - BREACH.x) < 5) continue;   // 土橋の前（破れ口の段で倒れる所）は越えさせない
      //   塀から二m より遠い者は、まず塀の面まで歩かせる（一息に飛ばさない）。次の見回りで登る
      if (u.pos.z > WALL_Z + 1.8) { if (n + inside < 16 && !u.target) { u.moveTo = { x: u.pos.x, z: WALL_Z + 0.9, _kc: 1 }; (F._kcPull || (F._kcPull = new Set())).add(u); } continue; }
      const s = walls.find((w) => w.alive && w.seg && Math.min(w.seg[0], w.seg[2]) - 0.3 <= u.pos.x && u.pos.x <= Math.max(w.seg[0], w.seg[2]) + 0.3 && Math.abs((w.seg[1] + w.seg[3]) / 2 - WALL_Z) < 1.5);
      if (!s || s.noClimb) continue;
      if (startWallClimb(u, s, { height: s.h })) { K.add(u); n++; }
    }
  }
}

// 12/12 17:30 クラウド t08（15:55 の残り①：塀の段で越えた表の島津が、段が済んだ後も塀の内に残り、忠隣の段（239・242秒）で本人を囲んで倒した）：
//   塀の段（4・5）を過ぎたら、越えた者は的を外して塀の面まで戻り、共通のよじ登りで塀の外へ帰る。外へ出たら数えない。兵は消さない・増やさない
function kabeOut(rt, F, dt) {
  //   塀の面へ寄せたが登らなかった者（act bot 1722 の二戦：忠隣の段 210〜265秒に塀の前の坂で本人を突いた『寄せの後ろ 12・13』）は、寄せの行き先を外して組の持ち場へ戻す
  const PL = F._kcPull;
  if (PL && PL.size) { for (const u of PL) if (u.moveTo && u.moveTo._kc) { u.moveTo = null; u.aiT = 0; } PL.clear(); }
  const K = F._kcSet;
  if (!K || !K.size || (F._kcoT = (F._kcoT || 0) - dt) > 0) return;
  F._kcoT = 1;
  const walls = F.walls || [];
  for (const u of K) {
    if (!u.alive || u.dying || u.fleeing || u.gone || u.pos.z > WALL_Z + 0.3) { K.delete(u); continue; }
    if (u.climb) continue;
    u.target = null; u.atk = null; u.aiT = 1.2;
    if (u.pos.z < WALL_Z - 1.6) { u.moveTo = { x: Math.max(-WALL_X + 3, Math.min(WALL_X - 3, u.pos.x)), z: WALL_Z - 0.9 }; continue; }
    const s = walls.find((w) => w.alive && w.seg && Math.min(w.seg[0], w.seg[2]) - 0.3 <= u.pos.x && u.pos.x <= Math.max(w.seg[0], w.seg[2]) + 0.3 && Math.abs((w.seg[1] + w.seg[3]) / 2 - WALL_Z) < 1.5);
    if (s && !s.noClimb) startWallClimb(u, s, { height: s.h });
    else u.moveTo = { x: BREACH.x, z: WALL_Z + 6 };   // 塀の倒れた所（破れ口）からは歩いて出る
  }
}

function wallRush(rt, F_C) {
  const P = rt.player.u;
  if (!P) return;
  let k = 0;
  for (const g of F_C.groups) {
    if (!g.count || g.routed || (g.order !== 'attack' && g.order !== 'assault')) continue;
    const pt = g._wallPt || (g._wallPt = { x: 0, y: 0, z: 0 });
    pt.x = Math.max(-WALL_X + 4, Math.min(WALL_X - 4, P.pos.x + (k++ % 3 - 1) * 5));
    pt.z = WALL_Z + 0.9; pt.y = rt.world.heightAt(pt.x, pt.z);
    // 塀を越えて内へ入った兵は本人へ寄る（塀の外の一点へ戻ろうとして、内で六秒立ち尽くした鉄砲：act bot 131秒）
    // 11/18 16:20 持ち主（act bot 82秒「すぐそばの島津の侍が六秒なにもしない」）：塀ぎわの一点に着いた兵はそこで立ち止まり、塀を押さないので登らなかった。
    //   塀の外三歩まで来た兵は本人を目指させ、塀に押し当たって共通のよじ登り（1.3秒押せば登る）で越えてくる
    if (g.order === 'attack') { g.order = 'assault'; g.assault = (u) => (u.pos.z < WALL_Z + 3 && P.alive ? P : pt); }
    // 11/18 22時 持ち主（act bot 80・84秒「すぐそばの島津の侍・足軽（新手・assault）が六秒なにもしない」三戦に二回）：
    //   塀ぎわで本人の三歩半の内まで来た槍・侍は、塀を押して待たず、塀越しに本人へ打ちかかる（八王子の柵越しと同じ形。数・強さは変えない）
    if (P.alive) for (const u of g.units) {
      if (!u.alive || u.dying || u.fleeing || u.noTarget || u.target || u.name || (u.type !== 'ashigaru' && u.type !== 'samurai' && u.type !== 'gun' && u.type !== 'bow')) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3) {
        // 22:45 act bot 100秒「塀ぎわの島津の鉄砲（新手・脇差0）が三m で六秒立つ」：寄られた射手は脇差を抜いて打ちかかる
        if ((u.type === 'gun' || u.type === 'bow') && !u.sidearm) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        u.target = P; u.aiT = 0;
      }
    }
  }
}

// 12/05 09:20 クラウド t08 持ち主（描かずの探り：破れ口の段 134〜185秒で、K712 で坂の下から上った「破れ口の島津勢」27人が
//   攻めの下知のまま土橋の下 (−7〜1, 27〜31) に二十秒立ち、破れ口へ一人も来ず、段の討ち取り0）：
//   破れ口の段の寄せ手は坂を駆け上り、倒れた塀（土橋の奥 x −3〜5）を目指し、破れ口を越えた兵は本人へ向かう（wallRush と同じ形。数・強さ・湧く所は変えない）
function breachRush(rt, C) {
  const P = rt.player.u;
  if (!P) return;
  let k = 0;
  for (const g of C.groups) {
    //   12/05 10:30 同じ持ち主（描かずの探り：組の速さ g.speed は遠い作りの兵にしか効かず、近い兵は一人ずつの足 2.4 のまま坂を 1.6m/秒で上り、
    //   段の五十秒に土橋の下 z21 までしか来なかった）：坂の z10 より外にいて的の無い兵は、一人ずつの足も駆け足（3.6）に。z10 の内・的を得た・段が退いたら元の足へ
    const run = g.count && !g.routed && !C.recalled && g.order !== 'retreat';
    for (const u of g.units) {
      const want = run && u.alive && !u.dying && !u.fleeing && !u.mounted && !u.target && u.pos.z > WALL_Z + 10;
      if (want && u._t08Sp == null) { u._t08Sp = u.speed; u.speed = Math.max(u.speed, 3.6); (rt.flags._t08Run || (rt.flags._t08Run = new Set())).add(u); }
      else if (!want && u._t08Sp != null) { u.speed = u._t08Sp; u._t08Sp = null; }
    }
    if (!run) continue;
    //   坂の下（百二十m 先）から上る間は駆け足（歩きでは段の五十秒に土橋の下までしか来ない）。破れ口の十m 内で元の足へ
    const c = g.center(), far = c.z > WALL_Z + 10;
    if (far && !g._t08Dash) { g._t08Dash = g.speed || 1; g.speed = Math.max(g.speed || 0, 3.9); }
    else if (!far && g._t08Dash) { g.speed = g._t08Dash; g._t08Dash = 0; }
    if (g.order !== 'attack' && g.order !== 'assault') continue;
    const pt = g._breachPt || (g._breachPt = { x: 0, y: 0, z: 0 });
    pt.x = BREACH.x + 1 + (k++ % 3 - 1) * 3;
    pt.z = WALL_Z - 1.5; pt.y = rt.world.heightAt(pt.x, pt.z);
    if (g.order === 'attack') { g.order = 'assault'; g.assault = (u) => (u.pos.z < WALL_Z + 2 && P.alive ? P : pt); }
    //   描かずの探り（直す前）：駆け上った寄せは土橋の下 z20〜28 で、塀の外へ出ていた味方の足軽に皆つかまり、破れ口へは来なかった（本人の二十m 内0）。
    //   一人おきの槍・侍は、本人の三十五m 内まで来たら本人を的に破れ口へ（残りは今まで通り外の味方と斬り合う）
    if (!P.alive) continue;
    let i = 0;
    for (const u of g.units) {
      if (!u.alive || u.dying || u.fleeing || u.noTarget || u.name || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
      if ((i++ & 1) || u.target === P || u.pos.z < WALL_Z + 3) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 35) { u.target = P; u.aiT = 0; }
    }
  }
}

// 11/18 23時 持ち主（act bot 3戦の内2戦で段4「右の堀」の討ち取り 0〜1・描かずの数えで本人の二十歩内の敵 0 のまま段が時間切れ）：
//   家久の手が塀の北端（z-64）を回って百m 余り歩く間に七十五秒が尽きていた。台詞どおり「堀に飛び込み、塀を越えて」来るように、
//   右の堀の段の寄せ手は回り道をせず、本人の前の東の板塀の外一歩へ寄せ、塀に押し当たって共通のよじ登りで越えてくる（土橋の塀の段の wallRush と同じ形）。
//   敵の数・強さは変えない。本人が塀の外にいる時は本人へ直に向かう。退きの下知（withdrawWave）が出たら共通どおり坂の下へ
function eastRush(rt, C) {
  const P = rt.player.u;
  if (!P) return;
  let k = 0;
  for (const g of C.groups) {
    if (!g.count || g.routed || g.order === 'retreat' || C.recalled) continue;
    if (!g._t08East) {
      g._t08East = true; g.nejiroApproached = true;
      if (g.nejiroMarch || g.order === 'path') { clearMarch(g); g.order = 'attack'; }
    }
    if (g.order !== 'attack' && g.order !== 'assault') continue;
    const pt = g._eastPt || (g._eastPt = { x: 0, y: 0, z: 0 });
    pt.x = WALL_X + 0.9;
    pt.z = Math.max(EAST_MOAT.z0 + 4, Math.min(WALL_Z - 2, P.pos.z + (k++ % 3 - 1) * 5));
    pt.y = rt.world.heightAt(pt.x, pt.z);
    if (g.order === 'attack') { g.order = 'assault'; g.assault = (u) => (!P.alive ? pt : P.pos.x > WALL_X || u.pos.x < WALL_X + 3 ? P : pt); }
    // 塀ぎわで本人の三歩半の内まで来た槍・侍は塀越しに打ちかかる。寄られた射手は脇差を抜く（wallRush と同じ）
    if (P.alive) for (const u of g.units) {
      if (!u.alive || u.dying || u.fleeing || u.noTarget || u.target || u.name || (u.type !== 'ashigaru' && u.type !== 'samurai' && u.type !== 'gun' && u.type !== 'bow')) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3) {
        if ((u.type === 'gun' || u.type === 'bow') && !u.sidearm) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        u.target = P; u.aiT = 0;
      }
    }
  }
}

// 12/26 07:45 UTC クラウド t08（act bot --mobile 0516・0524・0525 の五戦で右の堀の段〈段4・di9〉の本人の討 0・4・4・6・0。描かずの探り di9：
//   家久の先手・二の手は eastRush で東の板塀の外 (46〜55) まで来るが、塀に押し当たっても越えず、本人の二十m 先で塀越しに留まった）：
//   台詞どおり「塀を越えて」来るよう、土橋の塀の段の kabeClimb と同じ共通のよじ登り（startWallClimb）で、東の塀の外二m 内まで来た段の組の槍・侍を
//   一秒半に三人ずつ越えさせ、越えた者は本人を的にする（内に越えた者は同時に十二人まで）。塀の外二〜十m の者は塀の面まで歩かせる。
//   兵は増やさない・消さない・強さ同じ。退きの下知・崩れの組は越えさせない。?k1226t08ec=0 で前
const K1226D6 = !(typeof location !== 'undefined' && /[?&]k1226t08d6=0\b/.test(location.search));
const K1226DP = !(typeof location !== 'undefined' && /[?&]k1226t08dp=0\b/.test(location.search));
const K1226EC = !(typeof location !== 'undefined' && /[?&]k1226t08ec=0\b/.test(location.search));
function eastClimb(rt, F, C, dt) {
  if ((F._ecT = (F._ecT || 0) - dt) > 0) return;
  F._ecT = 1.5;
  const P = rt.player?.u;
  const segs = (F.walls && F.walls.east) || [];
  if (!P || !segs.length) return;
  const K = F._ecSet || (F._ecSet = new Set());
  let inside = 0;
  for (const u of K) {
    if (!u.alive || u.dying || u.fleeing || u.gone) { K.delete(u); continue; }
    inside++;
    if (u.climb || u.pos.x > WALL_X - 0.3) continue;
    if (P.alive && u.target !== P && !(u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 2.5)) { u.target = P; u.aiT = 0; }
  }
  if (inside >= 12 || C.recalled || rt.flags.retreating) return;
  let n = 0;
  for (const g of C.groups) {
    if (!g._t08East || !g.count || g.routed || g.order === 'retreat') continue;
    for (const u of g.units) {
      if (n >= 3 || inside + n >= 12) return;
      if (!u.alive || u.dying || u.fleeing || u.climb || u.mounted || u.name || u.noTarget || K.has(u) || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
      if (u.pos.x < WALL_X + 0.2 || u.pos.x > WALL_X + 10 || u.pos.z > WALL_Z - 1 || u.pos.z < EAST_MOAT.z0 + 2) continue;
      if (u.pos.x > WALL_X + 2) { if (!u.target || !u.target.alive) u.moveTo = { x: WALL_X + 0.9, z: u.pos.z }; continue; }
      const s = segs.find((w) => w.alive && w.seg && Math.min(w.seg[1], w.seg[3]) - 0.3 <= u.pos.z && u.pos.z <= Math.max(w.seg[1], w.seg[3]) + 0.3);
      if (!s || s.noClimb) continue;
      if (startWallClimb(u, s, { height: s.h })) { K.add(u); n++; }
    }
  }
}

// 12/05 13:20 UTC クラウド t08（描かずの探り _t08_eastprobe：右の堀の段（段9）の討ち取り0 の回）：忠隣を坂 (-22,39) で討った後、
//   本人が破れ口へ戻る間、段の外の島津（表の『寄せの後ろ 02・12』・猿渡の備）七〜十人が本人の三m 内に付いて離れず、
//   本人は百秒近く坂で足を取られ、右の堀へ着く前に家久の手が崩れた（段の討0）。忠隣の討死を見た坂の寄せは追い打ちをかけず持ち場で構える
//   （史実：忠隣の討死で坂の島津は退いた）。右の堀・土橋へ戻る段（9・10）で本人が塀の外の坂（z>9）にいる間だけ、段の外の島津の組は
//   寄せる幅を六m に絞り、本人への狙いを一度だけ外す。本人が塀の内へ戻るか段が替われば元へ戻す。敵の数・強さは変えない
// 12/05 15:20 UTC クラウド t08（描かずの探り _t08_eastprobe DLO=9：段9 の 317〜461秒）：狙いを外した表の『寄せの後ろ 02・12』・猿渡の備が
//   本人の一m 内に貼り付いたまま斬り込まず、本人も打ち込みを待って百四十秒そのまま（段の討0・右の堀へ着かず家久の手が崩れた）。
//   十八m 内の組は坂の下（敵の側）へ十二m 退かせて離す。抑えは段9・10 の間は本人が塀の内へ戻っても解かない
//   （14:40 に試した形は塀の内で元へ戻したので『13』が右の堀まで付いて来た）。段が替われば元へ。敵の数・強さは変えない
function slopeCalm(rt, F, C) {
  const P = rt.player?.u;
  const on = !!(C && P?.alive && P.pos.z > WALL_Z + 9);
  const held = F._t08Calm || (F._t08Calm = new Map());
  if (!C) {
    if (held.size) { for (const [g, o] of held) { g.aggro = o.aggro; g.seekRange = o.seek; } held.clear(); }
    return;
  }
  if (!P?.alive) return;
  if ((F._calmT = (F._calmT || 0) - 1) > 0) return;
  F._calmT = 20;   // 二十コマごと
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || !g.count || C.groups.includes(g) || g === F.tada) continue;
    if (!on && !held.has(g)) continue;   // 塀の内では、坂で抑えた組（付いて来た組）だけを見る
    const c = g.center();
    if (!held.has(g) && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 18) continue;
    if (!held.has(g)) {
      held.set(g, { aggro: g.aggro, seek: g.seekRange });
      g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = Math.min(g.seekRange ?? 6, 6);
      if (g.focus === P) g.focus = null;
      for (const u of g.units) if (u.alive && u.target === P && !u.swing) { u.target = null; u.aiT = 0; }
    }
    // 12/05 19:40 UTC クラウド t08（act bot 1903 の二戦目：右の堀の段 333→1260秒の切り上げ・討2。描かずの探り _t08_calmprobe で
    //   表の『寄せの後ろ 02 二』が _fjMoving のまま attack で本人に付いて来た）：武将に付けた塊は布陣の付き添い（fujin_place の「武将が斬り合えば塊もかかれ」）が
    //   半秒ごとに「かかれ」へ戻し、ここは _fjMoving を見て飛ばしていた。抑えた組は付き添いを止め（def の fujinFollowHold）、歩きの途中でも退かせる
    // 12/05 19:45 クラウド t08（探り _t08_calmprobe：退かせた組の兵が一m 内の本人を的に持ち直し、坂で貼り付いたままだった）：退く十二秒の間は毎回的を外す
    // 12/24 03:40 UTC クラウド t08（act bot --mobile 0315 の 256秒 ★「島津の寄せの後ろ 12 二」の足軽が本人のそばで六秒なにもしない＝号令 move・行き先無し・的外し）：
    //   退く間に的を外すだけだと、近い敵を取り直す考え（六m 内なら的に・行き先は消す）と外すのが交互になり、行き先の無いまま立ち尽くした。
    //   本人の四m 内で的を外した兵・行き先の無い兵には、組の退く先（坂の下）への行き先を持たせ、一息（一秒半）は取り直させない。兵の数・強さは変えない。?k1224t08cb=0 で前
    if ((g._t08BackT || 0) > rt.t) {
      for (const u of g.units) {
        if (!u.alive || u.swing) continue;
        const was = u.target === P;
        if (was) { u.target = null; u.aiT = Math.max(u.aiT || 0, 0.5); }
        if (K1224CB && g.dest && (was || !u.moveTo) && !u.target && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 4) {
          u.moveTo = { x: g.dest.x + (Math.random() - 0.5) * 8, z: g.dest.z + Math.random() * 4 }; u.aiT = Math.max(u.aiT || 0, 1.5);
        }
      }
      continue;
    }
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 18) continue;
    g._fjMoving = false; g._k466A = false; g.keepMoveOrder = false;
    g._t08BackT = rt.t + 12;
    // 塀の内まで付いて来た組は破れ口から塀の外へ（坂の上の二十m）
    const to = { x: c.x, z: Math.max(c.z, P.pos.z, WALL_Z + 8) + 12 };
    if (g._fjR) g._fjR = { ...g._fjR, x: to.x, z: to.z };
    g.focus = null; g.path = null; g.order = 'move'; g.dest = to;
    g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: to.x, z: to.z }; q.dest = null; q.onArrive = null; };
    for (const u of g.units) if (u.alive && u.target === P && !u.swing) { u.target = null; u.aiT = 0; }
  }
}

// 12/05 14:05 UTC クラウド t08（act bot 1330 の倒れ 579秒：坂へ打って出た続きの段で、本人を表の『島津の寄せの後ろ 00・10』の鉄砲（二十八・二十五）が
//   坂の下の遠くから撃ち続け、義珍の旗本の殿と斬り合う間に倒れた）：続きの二段（13・15）で本人が塀の外の坂にいる間は、段の外の表の塊（_fjR）の
//   鉄砲・弓は本人を狙わない（夜の坂で四十m 先の一人を狙えない・史実で島津の本手は黒田・小早川に横を突かれ退き始めていた）。
//   段の寄せ（C.groups）の鉄砲・殿の鉄砲衆はこれまで通り本人を撃つ。敵の数・強さは変えない
// 12/12 17:40 クラウド t08（act bot --mobile 1722・1729・1731 の六戦すべて、今の main でも、忠隣の段 210〜300秒で倒れた。
//   本人が段の印〈坂 z30〉へ出ると、段の外の表の塊『寄せの後ろ 12・13』の槍・侍が四方から一度に突き〈足軽四十を囲みで〉、忠隣の手に届く前に命が尽きた）：
//   忠隣の段で本人が塀の外の坂にいる間、段の外の表の塊（_fjR）で本人を的にしてよいのは近い順に三人まで。残りは的を外して一息置く（坂の斬り合いは続く）。
//   段の寄せ（C.groups）・忠隣と近習は変えない。兵の数・強さも変えない。?k1212sm=0 で前
const K1212SM = !(typeof location !== 'undefined' && /[?&]k1212sm=0\b/.test(location.search));
function sortieMob(rt, F, C, rsv, back, inside) {
  const P = rt.player?.u;
  // 12/19 08:15 UTC クラウド t08（act bot --mobile 0800 537秒：右の堀の段〈段4〉で本人が塀の線 (4,0) の破れ口を通る時、塀の外だけの間引きが外れ、
  //   表の『寄せの後ろ 03 二』が四秒に五太刀を重ねて倒れた）：右の堀へ戻る間（back）は塀の線の四m 内側まで同じく一番近い一人だけ。?k1219t08bw=0 で前
  if (!P?.alive || (!inside && P.pos.z < WALL_Z + (back && K1219BW ? -4 : 4))) return;
  if ((F._smT = (F._smT || 0) - 1) > 0) return;
  F._smT = 15;   // 毎コマ数えず、ほぼ四分の一秒ごと
  const L = F._smL || (F._smL = []);
  L.length = 0;
  const G = F._smG || (F._smG = []);
  G.length = 0;
  const lowG = K1223FG && back && P.pos.z > 130;
  for (let i = 0, U = rt.army.units; i < U.length; i++) {
    const v = U[i];
    // 12/19 12:55 UTC クラウド t08（POSLOG 1232：共通の待つ備『新手』は _rsv の印だけで isReserve が付かず、ここで一度も数えられていなかった＝
    //   12/19 の三つの直し〈右の堀・土橋・殿の段で新手も数える〉が効かず、1225 の 337秒〈新手 108〉・1232 の 523秒〈新手と旗本〉で倒れた）：_rsv も数える。?k1219t08rs=0 で前
    if (!v.alive || v.team === P.team || !(v.group?._fjR || (K1219YH && v.group?.wideReal) || (rsv && (v.group?.isReserve || (K1219RS && v.group?._rsv)))) || (C && C.groups.includes(v.group))) continue;
    if (v.type === 'gun' || v.type === 'bow') { if (lowG && (v.target === P || v.atk?.target === P)) G.push(v); continue; }
    if (v.target === P || v.atk?.target === P || v.swing?.target === P) L.push(v);
  }
  // 12/23 04:50 UTC クラウド t08（act bot --mobile 0320 561秒：殿の段〈段7・di15〉で崩れた殿を坂の下 (-1,148) まで追った本人を、
  //   表の足し『猿渡信光の先手』の鉄砲と『寄せの大軍』が一度に撃ち、深追いの呼び戻し〈z184〉より手前で倒れた）：打って出た二段で本人が坂の下
  //   （z130 より先）にいる間は、段の外の表の塊の鉄砲・弓で本人を狙ってよいのは近い順に二人まで。段の寄せの鉄砲・兵の数・強さは変えない。?k1223t08fg=0 で前
  if (G.length > 2) {
    G.sort((a, b) => (a.pos.x - P.pos.x) ** 2 + (a.pos.z - P.pos.z) ** 2 - (b.pos.x - P.pos.x) ** 2 - (b.pos.z - P.pos.z) ** 2);
    for (let i = 2; i < G.length; i++) { const v = G[i]; if (v.target === P) v.target = null; if (v.atk?.target === P) v.atk = null; v.aiT = Math.max(v.aiT || 0, 2.5); }
  }
  // 12/12 22:40 クラウド t08（act bot --mobile 2222・2227 の三戦に二戦：忠隣を討った直後〈段4 の頭 236〜274秒〉に、忠隣を追って坂の下 z50〜65 まで
  //   出ていた本人を『寄せの後ろ 02・03・12・13』が囲み、構えを崩されて足軽の一突き四十を重ね二十秒で倒れた。三人までの間引きは四秒ごとに入れ替わる）：
  //   忠隣の討死から三十秒、本人が坂の下（z30 より先）にいる間は、表の塊は大将を討たれて浮き足立ち、本人を的にするのは一番近い一人だけ（土橋へ戻る間）。
  //   数・強さは変えない。?k1212t08tm=0 で前
  const tu = F.tadaU;
  if (tu && !tu.alive && F._smTadaT == null) F._smTadaT = rt.t;
  const cap = K1212TM && F._smTadaT != null && rt.t - F._smTadaT < 30 && P.pos.z > 30 ? 1 : 3;
  // 12/19 04:10 UTC クラウド t08（act bot --mobile 0401 の二戦とも、忠隣を討った後の息継ぎ〜右の堀の段の頭〈322〜335秒・268〜326秒〉に、
  //   坂から塀の外（z5〜17）を通って右の堀へ向かう本人を『寄せの後ろ 24・30・31・32』が三人で囲み、構えを崩されて一突き二十〜四十を重ね倒れた）：
  //   右の堀へ戻る間（段の息継ぎと右の堀の段・本人が塀の外）は、表の塊で本人を的にしてよいのは一番近い一人だけ。数・強さは変えない。?k1219t08rm=0 で前
  // 12/19 19:40 UTC クラウド t08（act bot --mobile 1928 428秒：忠隣を討った直後〈418秒〉、一騎討ちで命65 まで減った本人を
  //   表の『寄せの後ろ 01・12・13』が一人ずつ入れ替わりに突き、十秒で倒れた）：忠隣の討死から八秒は、表の塊と新手は大将を討たれて浮き足立ち、
  //   本人を的にしない（息を継いで土橋へ戻る間）。段の寄せ・兵の数・強さは変えない。?k1219t08ik=0 で前
  // 12/23 13:40 UTC クラウド t08（act bot --mobile 1320 の二戦目 555秒：坂へ打って出た段〈段6・di13〉で命百の本人が坂 (24,58) へ出ると、
  //   表の『寄せの後ろ 13 二』の足軽三人が構えを崩した本人へ一突き四十を交互に重ね、三秒で命90→29・倒れた。一戦目 340秒も同じ組と家久の先手）：
  //   本人が構えを崩されている間は、段の外の表の塊・新手で本人を的にしてよいのは一番近い一人だけ（息を継ぎ構え直す間）。兵の数・強さは変えない。?k1223t08gb=0 で前
  const gb = K1223GB && rt.player.guardBroken > 0;
  const cap1 = K1219IK && F._smTadaT != null && rt.t - F._smTadaT < 8 ? 0 : back || gb ? 1 : cap;
  if (L.length <= cap1) return;
  const d2 = (v) => (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2;
  L.sort((a, b) => d2(a) - d2(b));
  for (let i = cap1; i < L.length; i++) {
    const v = L[i];
    if (v.target === P) v.target = null;
    if (v.atk?.target === P) v.atk = null;
    if (cap1 <= 1 && v.swing?.target === P) v.swing = null;
    v.aiT = Math.max(v.aiT || 0, 2.5);
    // 12/23 23:50 UTC クラウド t08（act bot --mobile 2257 537秒 ★：段の外の間引き〈sortieMob〉で的を外された兵も本人の横で六秒棒立ち）：
    //   段の寄せと同じく capBusy で近い味方へ斬りかかるか本人の輪へ回り込む。本人を狙う数・兵の数・強さは変えない。?k1223t08sf=0 で前
    if (K1223BZ && K1223SF) capBusy(rt, v, P);
  }
}
const K1223SF = !(typeof location !== 'undefined' && /[?&]k1223t08sf=0\b/.test(location.search));
const K1223NS = !(typeof location !== 'undefined' && /[?&]k1223t08ns=0\b/.test(location.search));
const K1223KB = !(typeof location !== 'undefined' && /[?&]k1223t08kb=0\b/.test(location.search));
// 12/24 00:40 UTC クラウド t08（act bot --mobile 0011 の 316秒 ★★「羽柴の後詰 03 一 21人 (-30,-1) hold・qualityAbstract20・行き先4m・行き先の種類21」）：?k1224t08qa=0 で前
const K1224CB = !(typeof location !== 'undefined' && /[?&]k1224t08cb=0\b/.test(location.search));
const K1224MW = !(typeof location !== 'undefined' && /[?&]k1224t08mw=0\b/.test(location.search));
// 12/26 05:40 UTC クラウド t08（act bot --mobile 0516・0525 の五戦のうち二戦で右の堀の段〈di9〉の本人の討0。描かずの探り＝本人は右の堀の内 (24,-4) に立ち、
//   宮部の手の持ち場 (30,-6) が本人より東〈前〉で、索敵十二〜二十二m で東の塀ぎわ (40〜55) へ出て、家久の先手・二の手と本人の二十m 先で斬り合い崩していた）：
//   右の堀の段だけ、宮部の手・藤堂・戸川の三つの備の持ち場を本人の後ろ（EAST の十八m 西）へ下げ、索敵を六m に絞る（棒立ちの見張り K1224MW もこの段は外す）。
//   敵の数・強さ・波・寄せ（eastRush）は同じ。?k1226t08mb=0 で前
const K1226MB = !(typeof location !== 'undefined' && /[?&]k1226t08mb=0\b/.test(location.search));
const K1224DG = !(typeof location !== 'undefined' && /[?&]k1224t08dg=0\b/.test(location.search));
const K1224NB = !(typeof location !== 'undefined' && /[?&]k1224t08nb=0\b/.test(location.search));
const K1224RT = !(typeof location !== 'undefined' && /[?&]k1224t08rt=0\b/.test(location.search));
const K1224QA = !(typeof location !== 'undefined' && /[?&]k1224t08qa=0\b/.test(location.search));
const K1223GB = !(typeof location !== 'undefined' && /[?&]k1223t08gb=0\b/.test(location.search));
const K1223DS = !(typeof location !== 'undefined' && /[?&]k1223t08ds=0\b/.test(location.search));
const K1223S1 = !(typeof location !== 'undefined' && /[?&]k1223t08s1=0\b/.test(location.search));
const K1223LH = !(typeof location !== 'undefined' && /[?&]k1223t08lh=0\b/.test(location.search));
const K1223DB = !(typeof location !== 'undefined' && /[?&]k1223t08db=0\b/.test(location.search));
const K1223FG = !(typeof location !== 'undefined' && /[?&]k1223t08fg=0\b/.test(location.search));
const K1223SC = !(typeof location !== 'undefined' && /[?&]k1223t08sc=0\b/.test(location.search));
const K1223TT = !(typeof location !== 'undefined' && /[?&]k1223t08tt=0\b/.test(location.search));
const K1224TG = !(typeof location !== 'undefined' && /[?&]k1224t08tg=0\b/.test(location.search));
const K1224GH = !(typeof location !== 'undefined' && /[?&]k1224t08gh=0\b/.test(location.search));
const K1224NR = !(typeof location !== 'undefined' && /[?&]k1224t08nr=0\b/.test(location.search));
const K1224SG = !(typeof location !== 'undefined' && /[?&]k1224t08sg=0\b/.test(location.search));
function stageGunCap(rt, F, C) {
  const P = rt.player?.u;
  if (!P?.alive || P.hp >= P.maxHp * 0.5 || (F._tgT = (F._tgT || 0) - 1) > 0) return;
  F._tgT = 12;
  let keep = null, kd = Infinity;
  const L = F._tgL || (F._tgL = []);
  L.length = 0;
  for (const g of C.groups) for (const v of g.units) {
    if (!v.alive || v.type !== 'gun' && v.type !== 'bow') continue;
    if (v.target !== P && v.atk?.target !== P) continue;
    L.push(v);
    const d = (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2;
    if (d < kd) { kd = d; keep = v; }
  }
  for (const v of L) if (v !== keep) {
    if (v.target === P) v.target = null;
    if (v.atk?.target === P && (v.atk.ranged || v.atk.bow)) { v.atk = null; v.shotWarnUntil = 0; }
    v.aiT = Math.max(v.aiT || 0, 1.5);
  }
}
function stageMeleeCap(rt, F, C, all) {
  const P = rt.player?.u;
  if (!P?.alive || (F._scT = (F._scT || 0) - 1) > 0) return;
  F._scT = 15;
  const L = F._scL || (F._scL = []);
  L.length = 0;
  for (const g of C.groups) for (const v of g.units) {
    if (!v.alive || v.type === 'gun' || v.type === 'bow') continue;
    if (v.target === P || v.atk?.target === P || v.swing?.target === P) L.push(v);
  }
  const hr = P.hp / (P.maxHp || 100);
  // 12/23 13:30 UTC クラウド t08（act bot --mobile 1301 643秒：殿の段〈段7・di15〉で命半分を割った本人を、段の寄せ『義珍の旗本の殿』の侍一人と
  //   共通の『新手』の足軽三人が囲み〈距1.2〜2.2〉倒れた。段の寄せ〈二人まで〉と段の外〈一人まで〉を別々に数えていたので、合わせて四人が付いた）：
  //   打って出た二段（tot）で命が半分を割ったら、段の寄せも段の外の組・新手も合わせて数え、近い二人（三割で一人）まで。兵の数・強さは変えない。?k1223t08tt=0 で前
  const tot = all && K1223TT && hr < 0.5;
  if (tot) for (let i = 0, U = rt.army.units; i < U.length; i++) {
    const v = U[i];
    if (!v.alive || v.team === P.team || v.type === 'gun' || v.type === 'bow' || C.groups.includes(v.group)) continue;
    if (v.target === P || v.atk?.target === P || v.swing?.target === P) L.push(v);
  }
  // 12/23 12:05 UTC クラウド t08（act bot --mobile 1158 497秒：打って出る段で命一割の本人を『坂に踏みとどまる島津勢』の足軽二人が囲み〈距2.2〉倒れた）：
  //   命が三割を割ったら段の寄せで本人を的にしてよいのは一番近い一人だけ。兵の数・強さは変えない。?k1223t08s1=0 で前
  // 12/24 15:45 UTC クラウド t08（act bot --mobile 1523 の一戦目 614秒：打って出た段で命四割台の本人を、段の寄せ『坂を上り返す島津の新手』と表の『寄せの後ろ 13 一』の足軽が
  //   囲み〈距1.1〜2.5〉、一発で構えを崩された所へ二人目の足軽の一突き二十で倒れた）：打って出た二段で命が半分を割り、本人が構えを崩されている間は、
  //   合わせて一番近い一人だけ（構え直す一息）。兵の数・強さは変えない。?k1224t08sg=0 で前
  const gbk = tot && K1224SG && rt.player.guardBroken > 0;
  const cap = (K1223S1 && hr < 0.3) || gbk ? 1 : hr < 0.5 ? 2 : 3;
  if (L.length <= cap) return;
  const d2 = (v) => (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2;
  L.sort((a, b) => d2(a) - d2(b));
  for (let i = cap; i < L.length; i++) {
    const v = L[i];
    if (v.target === P) v.target = null;
    if (v.atk?.target === P) v.atk = null;
    if (tot && v.swing?.target === P) v.swing = null;
    v.aiT = Math.max(v.aiT || 0, 2.5);
    if (K1223BZ) capBusy(rt, v, P);
  }
}
// 12/23 22:20 UTC クラウド t08（act bot --mobile 2211 481秒 ★「坂に踏みとどまる島津勢」の足軽と侍が本人のすぐそばで六秒立ち尽くす＝的を外された後の行き先が無い）：
//   外した兵は、十m 内の本人の組・味方の兵（名の無い者）へ斬りかかる。居なければ本人の五m の輪へ回り込み、隙を窺う（本人には振らない・兵の数・強さは変えない）。?k1223t08bz=0 で前
const K1223BZ = !(typeof location !== 'undefined' && /[?&]k1223t08bz=0\b/.test(location.search));
function capBusy(rt, v, P) {
  let best = null, bd = 100;
  for (let i = 0, U = rt.army.units; i < U.length; i++) {
    const o = U[i];
    if (!o.alive || o.team !== P.team || o === P || o.isPlayer || o.name || o.isStruct || o.civ || o.fleeing || o.noTarget || o.invuln || !o.pos) continue;
    const d = (o.pos.x - v.pos.x) ** 2 + (o.pos.z - v.pos.z) ** 2;
    if (d < bd && Math.abs(o.pos.y - v.pos.y) < 3) { bd = d; best = o; }
  }
  if (best) { v.target = best; v.moveTo = null; v.aiT = Math.min(v.aiT, 0.4); return; }
  const dx = v.pos.x - P.pos.x, dz = v.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx) + (Math.random() < 0.5 ? -0.6 : 0.6);
  v.moveTo = { x: P.pos.x + Math.cos(a) * 5, z: P.pos.z + Math.sin(a) * 5 };
}
function tadaGuardCap(rt, F) {
  const P = rt.player?.u, g = F.tada;
  if (!P?.alive || !g || (F._tgT = (F._tgT || 0) - 1) > 0) return;
  F._tgT = 15;
  const L = F._tgL || (F._tgL = []);
  L.length = 0;
  for (const v of g.units) if (v.alive && v !== F.tadaU && (v.target === P || v.atk?.target === P || v.swing?.target === P)) L.push(v);
  if (L.length <= 2) return;
  const d2 = (v) => (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2;
  L.sort((a, b) => d2(a) - d2(b));
  for (let i = 2; i < L.length; i++) {
    const v = L[i];
    if (v.target === P) v.target = null;
    if (v.atk?.target === P) v.atk = null;
    v.aiT = Math.max(v.aiT || 0, 2.5);
  }
}
const K1219KA = !(typeof location !== 'undefined' && /[?&]k1219t08ka=0\b/.test(location.search));
const K1220TR = !(typeof location !== 'undefined' && /[?&]k1220t08tr=0\b/.test(location.search));
// 12/20 クラウド t08：携帯の上限 250 を越えた時だけ、一秒に一度、見えない所で待つだけの味方を減らす（上の update の訳）
function nzExtraTrim(rt) {
  const F = rt.flags;
  if (!isTouch || !K1220TR || !rt.player?.u || !rt.army || (F._nzTrT || 0) > rt.t) return;
  F._nzTrT = rt.t + 1;
  const me = rt.player.u, P = me.pos, cam = rt.camera?.position;
  let over = -250; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  if (over > 16) over = 16;
  const far = (p, R) => Math.hypot(p.x - P.x, p.z - P.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
  const idle = (u) => !(u.isPlayer || u.name || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.banner || u.type === 'busho' || u.leader || u.isLeader || u.officerGuard || u.mounted || u.atk || u.target || u.fleeing || u.hp < (u.maxHp || u.hp));
  // ①行軍の列は三十m 外で三人まで ②宮部継潤の本陣は三十五m 外で六人まで ③布陣の表の味方の後詰で斬り合っていない者は三十m 外で組に十二人まで
  // 12/20 01:30 UTC：90秒の 271 の残り＝百二十m 奥で待つ『豊臣秀長の本陣』十三と、四十m 外で斬り合わない後詰の組。本陣は四十m 外で六人、後詰は三十m 外で組に十人・四十m 外なら八人まで（?k1220t08tr=0 で前）
  for (const [test, R, keep] of [[(g) => g.name === '行軍の列', 30, 3], [(g) => g === F.miyaHon, 35, 6], [(g) => g === F.hidenaga, 40, 6], [(g) => g._fjR && g.order === 'attack', 30, 10], [(g) => g._fjR && g.order === 'attack', 40, 8]]) {
    for (const g of rt.army.groups) {
      if (over <= 0) return;
      if (g.team !== me.team || g.isPlayerSquad || g.routed || !g.units || !test(g)) continue;
      const us = g.units.filter((u) => u.alive && !u.gone); if (us.length <= keep) continue;
      const cut = us.filter((u) => idle(u) && far(u.pos, R)).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > keep; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
    }
  }
}
const K1220BR = !(typeof location !== 'undefined' && /[?&]k1220t08br=0\b/.test(location.search));
const K1219IK = !(typeof location !== 'undefined' && /[?&]k1219t08ik=0\b/.test(location.search));
const K1219KJ = !(typeof location !== 'undefined' && /[?&]k1219t08kj=0\b/.test(location.search));
const K1219GB = !(typeof location !== 'undefined' && /[?&]k1219t08gb=0\b/.test(location.search));
const K1219WG = !(typeof location !== 'undefined' && /[?&]k1219t08wg=0\b/.test(location.search));
const K1219FR = !(typeof location !== 'undefined' && /[?&]k1219t08fr=0\b/.test(location.search));
const K1219IN = !(typeof location !== 'undefined' && /[?&]k1219t08in=0\b/.test(location.search));
const K1219RS = !(typeof location !== 'undefined' && /[?&]k1219t08rs=0\b/.test(location.search));
const K1219RV = !(typeof location !== 'undefined' && /[?&]k1219t08rv=0\b/.test(location.search));
const K1219BW = !(typeof location !== 'undefined' && /[?&]k1219t08bw=0\b/.test(location.search));
const K1219SI = !(typeof location !== 'undefined' && /[?&]k1219t08si=0\b/.test(location.search));
const K1219DM = !(typeof location !== 'undefined' && /[?&]k1219t08dm=0\b/.test(location.search));
const K1219RN = !(typeof location !== 'undefined' && /[?&]k1219t08rn=0\b/.test(location.search));
const K1219RM = !(typeof location !== 'undefined' && /[?&]k1219t08rm=0\b/.test(location.search));
const K1213RY = !(typeof location !== 'undefined' && /[?&]k1213t08ry=0\b/.test(location.search));
const K1213SR = !(typeof location !== 'undefined' && /[?&]k1213t08sr=0\b/.test(location.search));
const K1212GN = !(typeof location !== 'undefined' && /[?&]k1212t08gn=0\b/.test(location.search));
const K1212TM = !(typeof location !== 'undefined' && /[?&]k1212t08tm=0\b/.test(location.search));

function sortieGunsOff(rt, F, C, zMin = WALL_Z + 9, nearR = 0) {
  const P = rt.player?.u;
  if (!P?.alive || P.pos.z < zMin) return;
  if ((F._sgT = (F._sgT || 0) - 1) > 0) return;
  F._sgT = 6;
  for (let i = 0, U = rt.army.units; i < U.length; i++) {
    const v = U[i];
    // 12/19 18:50 UTC クラウド t08（act bot --mobile 1826 の二戦：右の堀へ戻る段〈段4〉で塀の外の本人を、表の塊ではない広い戦場の『寄せの大軍』〈二十九m〉と
    //   共通の待つ備『新手』〈三十一m〉の鉄砲が撃ち、二戦で鉄砲の傷 89・83）：段の外の広い戦場の組と新手の鉄砲・弓も、表の塊と同じく本人を狙わない。
    //   段の寄せ（C.groups）の鉄砲は変えない。数・強さも変えない。?k1219t08wg=0 で前
    const g = v.group;
    if (!v.alive || v.team === P.team || v.type !== 'gun' && v.type !== 'bow' || !(g?._fjR || (K1219WG && (g?.wideReal || g?._rsv || g?.isReserve))) || C.groups.includes(g)) continue;
    const at = v.atk?.target;
    if (nearR > 0 && at && at !== P && (v.atk.ranged || v.atk.bow) && Math.abs(at.pos.x - P.pos.x) < nearR && Math.abs(at.pos.z - P.pos.z) < nearR) { v.atk = null; v.aiT = Math.max(v.aiT || 0, 0.6); continue; }
    if (v.target === P || v.atk?.target === P) {
      if (v.target === P) v.target = null;
      if (v.atk?.target === P && (v.atk.ranged || v.atk.bow)) { v.atk = null; v.shotWarnUntil = 0; }
      v.aiT = Math.max(v.aiT || 0, 0.6);
      if (K1224GS && (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2 < 36) capBusy(rt, v, P);
    // 12/24 17:35 UTC クラウド t08（act bot --mobile 1654 509秒 ★ 新手の弓が本人の 3.1m で行き先〈本人の五m の輪・残り3m〉を持ったまま六秒立ち尽くす）：
    //   行き先が本人の七m 内なら行き先無しと同じに見て、もう一度 capBusy（近い味方へ斬りかかるか輪を回り直す）。?k1224t08gw=0 で前
    } else if (K1224GS && !v.target && !v.atk && (!v.moveTo || (K1224GW && (v.moveTo.x - P.pos.x) ** 2 + (v.moveTo.z - P.pos.z) ** 2 < 49)) && !v.fleeing && (v.pos.x - P.pos.x) ** 2 + (v.pos.z - P.pos.z) ** 2 < 36) capBusy(rt, v, P);
  }
}
// 12/24 06:40 UTC クラウド t08（act bot --mobile 0624 の二戦目 545秒 ★「島津の寄せの大軍」の鉄砲二人が脇差を抜いたまま本人の 2.7〜3.1m で六秒立ち尽くす
//   〈号令 move・行き先無・的無〉＝鉄砲の間引き〈sortieGunsOff〉で的を外された後の行き先が無い）：本人の六m 内で的を外した・的の無い段の外の鉄砲・弓は、
//   段の寄せと同じく capBusy で近い味方へ斬りかかるか本人の輪へ回り込む（本人は狙わない）。兵の数・強さは変えない。?k1224t08gs=0 で前
const K1224GW = !(typeof location !== 'undefined' && /[?&]k1224t08gw=0\b/.test(location.search));
const K1224GS = !(typeof location !== 'undefined' && /[?&]k1224t08gs=0\b/.test(location.search));

// 11/18 クラウド持ち主（act bot 508・607秒 達成・受けた傷 0・29「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」）：
//   塀（段4）・破れ口（段6）・右の堀（段9）で、本人から二十歩内に来た敵の組を一つだけ本人へ向ける（木津川口・岩村の huntPlayer と同じ形）。
//   敵の数・強さは変えない。本人の命が六割半を切ったら、塀を挟んだら、組が崩れたら放す。忠隣の段（7）と最後の土橋（11）は向けない。
function huntPlayer(rt, F, dt, di) {
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  // 11/19 07:05 UTC 持ち主（act bot 403秒 討ち取り102・受けた傷 足軽32・鉄砲27・侍0・受け流し63回＝侍の振りは全部本人の軽い突きで止まる）：
  //   千石堀・八王子と同じく、島津の侍は皆 本人の軽い突きで振りを止めない（u.poiseVsP）。数と一太刀の重さは変えない
  if (P?.alive && di >= 4) for (const u of rt.army.units) if (u.team === 1 && u.alive && !u.poiseVsP && (u.type === 'samurai' || u.type === 'busho')) { u.poiseVsP = true; u._poiseAll = true; }
  // 11/20 K463 cloud-08（act bot 362秒：討ち取り41・受けた傷0・受け流し16回＝島津が本人へ来ない。POSLOG：塀の段・右の堀の段に本人の十m 内の敵0）：
  //   本人を狙う組を、守りの段（4・6・9）だけでなく土橋へ戻る段（11）でも、二十m→三十m の内から選ぶ（数・一太刀の重さ・猶予は変えない）
  // 11/21 04時 持ち主 クラウド（中学生 bot 360秒の倒れ：坂の下 (-19,71) に迷い出て、本人へ向けた組の侍の一太刀48（1.3倍）を満ちた命で受け、六秒で倒れた）：
  //   同じ中学生 bot 371秒の倒れ：最後の土橋の段で塀の外 (8,11) に出たまま、向けた義珍の旗本に十秒で四太刀を受けた。
  //   本人へ向ける組は持ち場（塀の内・破れ口の線 z 4 まで）にいる時だけ。塀の外・坂の下へ出た時は向けない（敵の数・強さは変えない）
  const on = P?.alive && (di === 4 || di === 6 || di === 9 || di === 11) && P.hp >= P.maxHp * 0.65 && P.pos.z < 4;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g === F.tada) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 30 && !rt.army.wallBetween(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur.dmgMultPlayer = cur._huntDm; cur._huntDm = undefined;
    for (const u of cur.units) if (!u._poiseAll) u.poiseVsP = false;
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  // 一覧の先頭ではなく、塀を挟まず最も近い組を向ける。守備中に遠い組が選ばれて近くの敵が素通りするのを防ぐ。
  let nearest = null, best = Infinity;
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) {
    const d = (c.x - P.pos.x) ** 2 + (c.z - P.pos.z) ** 2;
    if (d < best) { best = d; nearest = g; }
  }
  // 守備の持ち場を狙う役は残すが、一隊全員の一太刀を増幅しない。囲まれた時に複数の重い攻撃が重なるため。
  if (nearest) { nearest.focus = P; nearest._huntDm = nearest.dmgMultPlayer; F._hunter = nearest; for (const u of nearest.units) if (u.type === 'samurai') u.poiseVsP = true; }
}

// 11/18 持ち主（journey 05:35 の残り「夜の島津の黒い具足が坂で見えない・松明を持つ寄せ手が次の手」）：
//   夜の寄せ（段4〜）で、本人から十五〜七十歩の寄せ手の足軽八人の手に松明（本物の兵の手の火・carryTorches と同じ形）。
//   火は八つを作り置いて持ち手だけ替える（毎コマ new しない）。持ち手が倒れた火は次の寄せ手へ渡し、居なければ地の下へしまう
const TORCH_N = 8;
function shimazuTorches(rt, F, dt, di) {
  const W = rt.world, P = rt.player.u;
  if (!P || di < 4) return;
  const T = F.shTorch || (F.shTorch = { list: [], scan: 0 });
  if (!T.list.length) for (let i = 0; i < TORCH_N; i++) T.list.push({ u: null, f: W.addFire(0, 0, { torch: true, h: 2.1, size: 0.55, smoke: false, blackSmoke: true }) });
  const ok = (u) => u && u.alive && !u.gone && !u.dying && !u.woundOut && !u.fleeing && u.team === 1 && u.type === 'ashigaru' && u.group?.order === 'attack' && u.group !== F.tada;
  if ((T.scan -= dt) <= 0) {
    T.scan = 1.5;
    const have = new Set();
    for (const c of T.list) {
      if (c.u && (!ok(c.u) || Math.hypot(c.u.pos.x - P.pos.x, c.u.pos.z - P.pos.z) > 80)) c.u = null;
      if (c.u) have.add(c.u);
    }
    for (const c of T.list) {
      if (c.u) continue;
      for (const u of rt.army.units) {
        if (have.has(u) || !ok(u)) continue;
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        if (d < 15 || d > 70) continue;
        c.u = u; have.add(u); break;
      }
    }
  }
  for (const c of T.list) {
    const f = c.f, u = c.u;
    if (!f) continue;
    if (!u || F.ending) { if (f.base > -50) { f.base = -100; f.flame.position.y = f.inner.position.y = -100; if (f.glow) f.glow.position.y = -100; } continue; }
    const h = u.heading || 0, x = u.pos.x + Math.cos(h) * 0.35, z = u.pos.z - Math.sin(h) * 0.35, y = W.heightAt(x, z) + 2.1;
    f.x = x; f.z = z; f.base = y + f.size * 0.3;
    f.flame.position.set(x, f.base, z); f.inner.position.set(x + f.size * .12, f.base - f.size * 0.08, z - f.size * .1);
    if (f.glow) f.glow.position.set(x, W.heightAt(x, z) + 0.06, z);
    if (f.light) f.light.position.set(x, y + 0.8, z);
  }
}

t08_nejirozaka.force = (rt) => {
  const F = rt.flags;
  return { a: Math.max(0, 10000 - (F.ak || 0) * 20), a0: 10000, b: Math.max(0, 35000 - (F.ek || 0) * 40), b0: 35000 };
};
t08_nejirozaka.onKill = (rt, v) => {
  const F = rt.flags;
  if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  // 忠隣の近習は通常の寄せ手（段の groups）とは別の隊。
  // 主が討たれたら退却禁止と斬り込みの命令を解き、右の堀の段まで攻め続けさせない。
  if (v.team === 1 && v === F.tadaU && F.tada) {
    withdrawWave({ groups: [F.tada] });
    F.tada.leaderAssault = false;
    F.tada.morale = 0;
  }
  // 遠景の先手は本物の猿渡の隊と別の備。討死を伝え、大旗と手勢も崩す。
  // 大将が生きた扱いのままだと、敗走後も坂下で再編してしまう。
  const B = F.depth?.B;
  if (v.team === 1 && v.name === '猿渡信光' && B) {
    depthTaishoDown(B, 'saruwatari');
    depthRout(B, 'saruwatari');
  }
};
t08_nejirozaka.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '塀に付く' : '');
// 始まりの札の二三行（kaito 五4）
t08_nejirozaka.introText = () => '日向の根白坂の砦。今宵、島津勢が空堀を越えて寄せて来る。土橋の塀を守り抜き、斬り込む島津忠隣を討ち取れ。';
t08_nejirozaka.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
// 11/21 cloud-08（章の通し）：本人は徒歩で（通しの足軽大将は馬上のまま坂・塀へ入り、止まる・囲まれる。山中城と同じ）
t08_nejirozaka.playerOnFoot = true;
// 12/12 20:50 クラウド t08（全アカウント最優先・重さ）：上の先作り（prewarmLooks）は携帯の形の置き場から出る前に追い出され、忠隣は 199秒にまだ 25ms で作っていた。
//   途中で出る名のある将四人を共通の作り置き（def.namedLater・army_reserve.js warmNamedLater・四人まで）に残す＝出る時は置き場から取るだけ（描かず 199秒 忠隣 25ms→8ms 未満）。
//   姿の指定は出す時（tadaComes・todoArrive・reliefArrive）と同じ。?k1212t08nl=0・?apx nof41res で前
t08_nejirozaka.namedLater = /[?&]k1212t08nl=0/.test(typeof location !== 'undefined' ? location.search : '') ? [] : [
  { type: 'busho', team: 1, faction: 'shimazu', o: { ...SHIMAZU, name: '島津忠隣', invuln: true, horse: true, hat: 'kabuto_w', haori: 0x2a2626 } },
  { type: 'busho', team: 0, faction: 'toyotomi', o: { ...TODO, name: '藤堂高虎', invuln: true, horse: true, hat: 'kabuto_w' } },
  { type: 'busho', team: 0, faction: 'toyotomi', o: { ...UKITA, name: '戸川達安', invuln: true, horse: true, hat: 'kabuto_m' } },
  { type: 'busho', team: 0, faction: 'toyotomi', o: { ...KURODA, name: '黒田官兵衛', invuln: true, horse: true, hat: 'kabuto_m' } },
];
// 12/12 21:10 クラウド t08（全アカウント最優先・重さ）：砦の東の物見櫓 (30,-4) の中を、本人が寄った 22.3秒に一コマで組んでいた（描かず 71〜77ms・naka.js buildInside 42ms）。
//   読み込みの間に組む（共通の nakaPre・有岡・越前と同じ手）。見た目と中の守りは同じ。?nonakapre で前
t08_nejirozaka.nakaPre = [[30, -4]];
t08_nejirozaka.sides = { a: { name: '豊臣方 宮部継潤', mon: 'toyotomi' }, b: { name: '島津勢', mon: 'shimazu' } };
t08_nejirozaka.date = (rt) => `天正十五年四月十七日　初夏・${rt.flags.dawn ? '夜明け' : (rt.flags.dp?.i ?? -1) < 4 ? '夕暮れ' : '夜'}`;
t08_nejirozaka.history = '天正十五年（1587）、豊臣秀長の大軍は日向の高城を囲んだ。宮部継潤らおよそ一万は、高城の南の根白坂に空堀と板塀の砦を築き、島津の後詰を待ち受けた。四月十七日の夜、島津義久・義珍（のちの義弘）らのおよそ三万五千が砦へ総がかりで攻めたが、宮部勢は空堀と板塀と鉄砲で持ちこたえた。秀長の本隊は尾藤知宣の進言で救援を止めたが、藤堂高虎・戸川達安の手勢が助けに入り、黒田官兵衛（孝高）・小早川隆景が島津勢の横を突いた。島津忠隣・猿渡信光らが討死し、島津勢は退いた。五月に義久は頭を丸めて秀吉に降った。両軍の数には諸説がある。';

// 素直な遊び手：段の間は段の的へ。始まる前は受け持ちの塀へ
t08_nejirozaka.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW');
  if (!u.alive || F.ending) return;
  // 固定位置で七割五分まで自然回復を待つと、敵が寄った時に退き続ける。
  // 共通の頭で安全な味方を探して手当てし、済んだら忠隣への止めにも戻る。
  const needsTreatment = u.hp < u.maxHp * 0.5 && p.treatmentLeft > 0 && !p.bandaged;
  const duel = F.dp?.on && F.dp.i === 7 && F.tadaHandDone && F.tadaU?.alive;
  // 一騎討ち中は疲れただけで共通の退きに渡さず、忠隣に向き合って疲れの回復を待つ。
  // 手当てが必要な深手や、守備の持ち場へ戻る指示は従来どおり優先する。
  if (F.dp?.on && (needsTreatment || (!duel && p.sta < p.maxSta * 0.22) || F.dpBack)) {
    depthBot(b, inp, goTo); return;
  }
  // ⑤：寄せ手を崩した後は遠くても忠隣へ向かう。共通の頭は討たれない指定の将を選ばない。
  const T = F.dp?.on && F.dp.i === 7 && F.tadaU?.alive && (F.tadaHandDone || Math.hypot(F.tadaU.pos.x - u.pos.x, F.tadaU.pos.z - u.pos.z) < 14) ? F.tadaU : null;
  if (T && patientStrike) {
    const ok = (o) => !o.fleeing && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3;
    const e = u.soloFor === T ? T : (b.army.nearestEnemy(u, 3, ok) || T);
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 刀は一・九歩より内側で届く。槍の間合いで止まると忠隣を討てず、戦が終わらない。
    const reach = (p.weapon === 'sword' ? 1.9 : 2.8) * 0.85;
    if (d > reach) goTo(p, inp, e.pos.x, e.pos.z, reach); else inp.k.delete('KeyW');
    patientStrike(p, inp, e, d, true);
    // 11/10 関所（bot が十五分止まる）：ほかの者の手で忠隣が手傷の下限（三割五分）まで削られると、共通の頭は「もう手傷を負わせられない」と突かない。
    //   忠隣は主人公の一撃で討てる（onWound）ので、下限でも隙があれば突く
    if (e === T && !inp.leftPressed && T.hp <= T.maxHp * 0.36 && d < reach / 0.85 && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 &&
      !(e.swing && !e.swing.done && e.swing.target === u) && (p.weapon === 'sword' || !p.guard)) inp.leftPressed = true;
    return;
  }
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  goTo(p, inp, POST.x, POST.z, 2);
};

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(t08_nejirozaka);

// 12/26 試し遊び（K1325）：勝ちの後の続きの段（⑧〜）は退きの下知（retreating）の後なので▼が一つも出ず、持ち場の印は砦の内のまま、
//   相手は坂の下・塀の外で「持ち場の務めを果たせず」になった。▼だけを今の段の一番近い相手に立てる。砦の内から外の相手へは、まず土橋の前を指す。
//   味方の呼び寄せ・寄せ・勝ち負けは変えない。?k1226so=0 で前
function contSign(rt) {
  const P = rt.player?.u?.pos, C = rt.flags.dp?.cur;
  if (!P || !C) return null;
  let best = null, bd = Infinity;
  for (const g of C.groups || []) {
    if (!g.count || g.routed) continue;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.dying) continue;
      const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
      if (d < bd) { bd = d; best = u; }
    }
  }
  if (!best) return null;
  const out = P.z < WALL_Z + 2 && Math.abs(P.x) < WALL_X && (best.pos.z > WALL_Z + 2 || Math.abs(best.pos.x) > WALL_X);
  const s = rt.flags.nejiroCont || (rt.flags.nejiroCont = {});
  s.x = out ? BREACH.x : best.pos.x; s.z = out ? 14 : best.pos.z;
  s.unit = null; s.boss = false; s.hideDistance = 6;
  s.label = out ? '土橋の前の坂' : '';
  s.action = '島津勢を討て';
  return s;
}

// 右上の目標（段の番号は steps の並び）：土橋の塀 → 破れ口 → 藤堂の援け → 島津忠隣の斬り込み。討つ数の目標は goals5 の一つだけ
const dpAt = (n) => (rt) => (rt.flags.dp?.i ?? -1) >= n;
STAGES.t08_nejirozaka = [[STEP_TEXT[0]], [STEP_TEXT[1], dpAt(6)], [STEP_TEXT[2], dpAt(7)], [STEP_TEXT[3], dpAt(9)], [STEP_TEXT[4], dpAt(11)], [STEP_TEXT[5], dpAt(13)], [STEP_TEXT[6], dpAt(15)]];
// 右上の目標5つ（goals5.js の def.goals5）：段の四つと、史実で討死した島津忠隣。「敵を何人討つ」は入れない（kaito AR1・AW3）
//   ⑤は主人公の止めだけで済む（忠隣はほかの者の手では討たれない。kaito 三4）。全部済むまで勝ちにしない（三3）
const won5 = (rt) => rt.tracker?.main === true;
const curG = (k) => (rt) => (rt.flags.dp?.on && rt.flags.dp.i === k ? rt.flags.dp.cur?.groups || [] : []);
// 11/10 関所3：持ち場（土橋・破れ口・右の堀）に着くと行き先のピンが消えた（六歩内は隠す共通の決まり）。
//   着いたら、今の段で寄せる島津の手（無ければ六十歩内の近い敵八人）の真ん中を指す。もう斬り合う所まで来ていれば一番近い敵の頭上、
//   寄せが来る前の待ちは持ち場の前の空堀（島津が越えてくる所）を指す
// 退く下知が出てから走り始めるまでの兵や、手傷で離脱した者へ誘導しない。
const signFoe = (o, me, at, radius) => o.alive && !o.gone && o.team !== me && o.team <= 1 && !o.civ && !o.isStruct
  && !o.fleeing && !o.downed && !o.woundOut && !o.noTarget && !o.group?.routed && !o.group?.noAI && o.group?.order !== 'retreat'
  && Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < radius;
function foeNear(rt, at) {
  const P = rt.player?.u?.pos;
  if (!P || Math.hypot(P.x - at.x, P.z - at.z) >= 10) return null;
  const me = rt.player.u.team;
  // 坂下で出たばかりの寄せ手へ印を移すと、守る範囲の外へ誘ってしまう。
  // 持ち場へ届いた敵だけを指し、接近中は越えて来る空堀を示す。
  const radius = rt.flags.dp?.cur?.botRadius || 14;
  // 右の堀は開口の無い東の板塀で隔てられる。塀の外を回る途中の
  // 寄せ手へ印を移さず、砦の内へ回り込んでから迎え撃たせる。
  const east = at.x > WALL_X / 2;
  let sx = 0, sz = 0, n = 0, best = null, bd = 60;
  for (const gr of rt.flags.dp?.on ? rt.flags.dp.cur?.groups || [] : []) for (const o of gr?.units || []) if (signFoe(o, me, at, radius) && (!east || (o.pos.x < WALL_X - 3 && o.pos.z < WALL_Z))) { sx += o.pos.x; sz += o.pos.z; n++; }
  // 印の更新ごとに全兵の配列・組・並べ替えを作らない。近い八人の入れ物を使い回す。
  const near = rt.flags.nejiroNear || (rt.flags.nejiroNear = new Array(8));
  const distances = rt.flags.nejiroDistances || (rt.flags.nejiroDistances = new Float64Array(8));
  let count = 0;
  for (const o of rt.army?.units || []) {
    if (!signFoe(o, me, at, radius) || (east && (o.pos.x >= WALL_X - 3 || o.pos.z >= WALL_Z))) continue;
    const d = Math.hypot(o.pos.x - P.x, o.pos.z - P.z);
    if (d < bd) { bd = d; best = o; }
    if (n || d >= 60) continue;
    let k = count;
    while (k > 0 && distances[k - 1] > d) k--;
    if (k >= 8) continue;
    for (let j = Math.min(count, 7); j > k; j--) {
      near[j] = near[j - 1]; distances[j] = distances[j - 1];
    }
    near[k] = o; distances[k] = d; count = Math.min(8, count + 1);
  }
  if (!n) for (let i = 0; i < count; i++) { sx += near[i].pos.x; sz += near[i].pos.z; n++; }
  // 前の段の兵を残さない。次の更新でも入れ物だけを使い回す。
  near.fill(null);
  const target = rt.flags.nejiroFoe || (rt.flags.nejiroFoe = {});
  target.moat = false;
  if (n >= 3 && Math.hypot(sx / n - P.x, sz / n - P.z) > 7) {
    target.x = sx / n; target.z = sz / n; target.unit = null;
    return target;
  }
  if (best) { target.x = best.pos.x; target.z = best.pos.z; target.unit = best; return target; }
  // 寄せの合間は塀の内から堀を見張る。堀の底へ案内すると、右の堀では
  // 板塀の外かつ守備範囲の外へ出てしまう。正面も土橋の守備範囲内に留める。
  target.x = at.x > WALL_X / 2 ? WALL_X - 6 : at.x;
  target.z = at.x > WALL_X / 2 ? at.z : MOAT.z - MOAT.hw - 1;
  target.unit = null; target.moat = true;
  return target;
}
// 12/05 19:40 クラウド t08：右の堀・土橋へ戻る段（9・10）で坂の抑え（slopeCalm）を掛けた島津の塊は、武将の斬り合いに付いて「かかれ」へ戻さない
t08_nejirozaka.fujinFollowHold = (rt, g) => g.team === 1 && !!rt.flags._t08Calm?.has(g);
// K1848 ②：見回りの間は印が「右の堀」なのに札が「土橋の塀で…」だった→見回りの一行を札に出す（済みの決めは同じ・?k1848=0 で前）
const K1848PIN = !/[?&]k1848=0\b/.test(globalThis.location?.search || '');
t08_nejirozaka.goals5 = () => [
  { kind: 'stage', k: 0, text: STEP_TEXT[0], noun: '土橋の塀', textOf: (rt) => (K1848PIN && rt.flags.dp?.cur?.s?.kind === 'move' && rt.objectives.find((o) => o.id === 'dp' && !o.state)?.text) || STEP_TEXT[0], place: (rt) => (rt.flags.dp?.i ?? -1) < 4 ? rt.flags.dp?.cur?.goal || POST : POST, check: (rt) => won5(rt) || (rt.flags.dp?.i ?? -1) >= 5, groups: curG(4) },
  { kind: 'stage', k: 1, text: STEP_TEXT[1], noun: '破れ口', place: () => BREACH, check: (rt) => won5(rt) || (rt.flags.dp?.i ?? -1) >= 7, groups: curG(6) },
  { kind: 'boss', k: 2, name: '島津忠隣', text: STEP_TEXT[2], check: (rt) => !!rt._g5?.own.has('島津忠隣') || !!rt.flags.tadaAlly },   // 11/19 cloud-08：忠隣の段の四分で味方が討った時も済（中学生 bot 1260秒＝全目標判定で止まった）
  { kind: 'stage', k: 3, text: STEP_TEXT[3], noun: '右の堀', place: () => shuryoku.EAST, check: (rt) => won5(rt) || (rt.flags.dp?.i ?? -1) >= 10, groups: curG(9) },
  { kind: 'stage', k: 4, text: STEP_TEXT[4], noun: '土橋の塀', place: () => POST, check: (rt) => won5(rt) || (rt.flags.dp?.i ?? -1) >= 12, groups: curG(11) },
];


// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：根白坂の戦場を建てる所だけを出す。
//   島津家編 s06 は nejiroField(rt) 一つを呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。
//   中身は豊臣の setup から切り出した見た目だけの行（兵・組・台詞・段の旗は作らない）。豊臣の setup の順は変えない（同じ所で呼ぶ）
export const NEJIRO_FIELD = {
  // 砦：前の板塀・東西の塀・櫓と篝火・幟・宮部の陣幕・陣小屋一つ。team は塀の持ち主（豊臣の側＝豊臣編は 0、島津編は 1）
  fort: kStep(function* (rt, { team = 0 } = {}) {
    const W = rt.world;
    // ---- 砦：前の板塀（登って越えられる）・東西の塀・櫓と篝火 ----
    const front = [];
    for (let x = -WALL_X; x <= WALL_X; x += 6) front.push([x, WALL_Z]);
    // 幅九十二は六で割り切れない。東の塀までつなぎ、端の二歩を通り抜けられなくする。
    front.push([WALL_X, WALL_Z]);
    // 11/8 二3：杭だけの柵でなく、杭に板を張った板塀に見せる（props.js の boardScreen）
    const BOARD = { boardScreen: true };
    const walls = yield* wallLineK(rt, front, { team, hp: 1e9, name: '板塀', segLen: 6, meshOpt: BOARD });
    yield* wallLineK(rt, [[-WALL_X, WALL_Z], [-WALL_X, -50]], { team, hp: 1e9, name: '板塀', segLen: 6, meshOpt: BOARD });
    yield 1; walls.east = yield* wallLineK(rt, [[WALL_X, WALL_Z], [WALL_X, -50]], { team, hp: 1e9, name: '板塀', segLen: 6, meshOpt: BOARD });   // 12/26 K1226EC：右の堀の段のよじ登りに使う
    for (const x of [-30, 30]) rt.scene.add(yagura(W, x, WALL_Z - 4));
    for (const x of [-38, -18, 12, 24, 40]) rt.scene.add(kagaribi(W, x, WALL_Z - 6));
    // 11/21 cloud-08（司令塔：携帯の120秒で夜の塀の内の中景が暗く兵の塊の輪郭が見えない）：光源は増やさず、篝火の台（影だけの形・一回で描く）と
    //   夜だけ灯る自発光の火の玉（farFireDots）を、塀の内の二列目（z −16）と堀の外の縁（z 12・島津の松明の列）に並べて、兵の塊を下から照らして見せる
    { const IN = [], OUT = [];
      yield 1; for (let x = -40; x <= 40; x += 16) IN.push([x + 4, WALL_Z - 16]);
      for (let x = -42; x <= 42; x += 12) OUT.push([x, WALL_Z + 12 + (x % 24 ? 2 : 0)]);
      rt.scene.add(kagaribiBatch(W, IN));
      rt.scene.add(farFireDots([...IN.map(([x, z]) => [x, W.heightAt(x, z) + 1.55, z]), ...OUT.map(([x, z]) => [x, W.heightAt(x, z) + 1.9, z])], W)); }
    for (const [x, z] of [[-22, -8], [10, -9], [34, -8], [-4, -40]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
    // 11/8 一2：宮部の本陣は前の塀から遠い砦の奥に、広い陣幕で囲む
    yield 1; rt.scene.add(jinmaku(W, -4, -48, 18, 12, 3, { mon: 'toyotomi', solid: 'player' }));
    rt.scene.add(tawara(W, 14, -30, 0.3, 4));
    // 11/19 cloud-08（写真 0509_1・4：見回りの砦の内が土だけで、人の暮らす砦に見えない）：急ごしらえの陣小屋二つ・兵糧の俵・炊き場の鍋と焚き火を
    //   出だしの本人（-4,-30・北向き）の目に入る左右に置く。持ち場（0,-5）と右の堀（36,-4）への通り道・宮部の陣幕は塞がない。形と材質は props の使い回し
    rt.scene.add(hut(W, -22, -17, 7, 4.5, 0.35, { ita: true, boardRoof: true, weatheredBoards: true, wall: 0x6e5a40 }));
    return walls;
  }),
  // 砦の内の暮らし（陣小屋の二つ目・兵糧・炊き場）
  camp(rt) {
    const W = rt.world;
    rt.scene.add(hut(W, 30, -23, 6, 4.2, -0.3, { ita: true, boardRoof: true, weatheredBoards: true, wall: 0x78654c }));
    rt.scene.add(hyoro(W, 11, -25, 0.4));
    rt.scene.add(campfire(W, -14, -23), nabe(W, -14, -23, { fire: false }));
  },
  // 坂の下の島津の本陣の幟と陣幕
  shimazuCamp(rt) {
    const W = rt.world;
    for (const [x, z] of [[-6, 146], [14, 146]].map(NW.fp)) rt.scene.add(nobori(W, x, z, 'shimazu', 7));
    { const J = NW.fw(4, 156); rt.scene.add(jinmaku(W, J.x, J.z, 12, 8, 3, { mon: 'shimazu', solid: 'player' })); }   // K834：坂の下の陣は野の倍
  },
};
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：根白坂の両軍の布陣を出す ----
//   shimazu＝坂の下の島津義珍の本陣（旗本と控え）、miyabe＝宮部継潤の本陣・宮部の手（塀の内の槍）・塀の内の鉄砲。陣立ての表は NEJIRO_DEPTH(flip)。
//   側は t08_nejirozaka/side.js の shSide（s06 は島津が team 0）
export const NEJIRO_ARMY = { shimazu: shimazuHon, miyabe: miyabeForces };
export const NEJIRO_DEPTH = (flip) => sideDepth(T08_DEPTH, flip);
export { SH as NEJIRO_SH, shSide as nejiroSide };
export const NEJIRO_WORLD = t08_nejirozaka.world;
export function* nejiroField(rt, { team = 1 } = {}) {
  const W = rt.world;
  const walls = NEJIRO_FIELD.fort(rt, { team });
  yield;
  NEJIRO_FIELD.camp(rt);
  rt.scene.add(shogi(W, -4, -48, 0));   // 宮部継潤の床几（豊臣編は将の座る所に置く）
  NEJIRO_FIELD.shimazuCamp(rt);
  { const S = NW.fw(4, 150); rt.scene.add(shogi(W, S.x, S.z, Math.PI)); }   // 島津義珍（義弘）の床几（K834 野の倍）
  yield;
  addSite(rt, 'fort', 0, -20, '根白坂の砦');
  return { walls, torches: torchField(rt) };
}
// 行き先を置く物差し（手で数を写さない）。+z が坂の下（島津）、−z が砦の奥（宮部）。塀は z=WALL_Z、土橋は x=0
export const NEJIRO_AT = { wallZ: WALL_Z, wallX: WALL_X, moat: MOAT, breach: BREACH, post: POST, road: ROAD, shimazu: NW.fw(4, 150), miyabe: { x: -4, z: -48 }, w: NW };   // w：K834 の野の倍の写し（s06 が同じ倍で座標を置く）
export { breakWall as nejiroBreak };

export { t08_nejirozaka };
export default t08_nejirozaka;

import { toyotomiMore, MORE as T08_MORE } from './toyotomi_more.js';
import { kStep, kCall, drainSteps } from './setup_steps.js';
import { prewarmLooksK, wallLineK } from './bhelp.js';
// 12/25 01:30 UTC クラウド t08 持ち主（act bot --mobile 0113 の 662秒〔失〕K780：続きの段『空堀に残る島津の鉄砲組』で本人 (43,125) の二十五m に四十秒だれも来ず
//   「持ち場の務めを果たせず」。その時 生きた本物の兵が 151 人＝共通の上限 150（K1270）で続きの段の組が二人まで削られて立っていた）：
//   上田・樫井と同じ共通の口（段の表の foes の capKeep）で、続きの段の組は書いた人数まで上限で削らない（人数・強さ・寄せは同じ・?k1225t08mk=0 で前）
//   02:20 UTC：共通の toyotomi_more.js から根白坂の物へ移した（重さの関所が根白坂だけを測る）
if (!/[?&]k1225t08mk=0\b/.test(globalThis.location?.search || '')) for (const r of (T08_MORE.t08_nejirozaka?.rows || []).filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.capKeep) f.capKeep = Math.round((f.list || []).reduce((a, e) => a + (e.n || 1), 0) * 0.7); }   // 03:20 七割（重さの帳）
toyotomiMore(t08_nejirozaka, 't08_nejirozaka');   // K674：勝った後の続きの段（一戦10任務）
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t08_nejirozaka, [['根白坂の砦', BREACH]]);
// 12/24 21:45 UTC クラウド t08（act bot --mobile 2138 の二戦目：殿の段の後の逆寄せで 送1〜送7 が一人ずつ百十六m 先に四秒おきに湧いた＝ちょびちょび〔K781〕）：
//   共通の本物の兵の上限（K1270）で波が削られていた。上田・樫井と同じ共通の口（def.k780CapKeep）で、波を十二人までは上限で削らない（数の書き・強さ・出所は同じ・?k1224t08ck=0 で前）
if (!/[?&]k1224t08ck=0\b/.test(globalThis.location?.search || '')) t08_nejirozaka.k780CapKeep = 12;

// 12/31 K658・K804（docs/specs/k658_k780st_1231.md）：逆寄せの途中で命が二割を切ると「退」で十二分前に締まっていた（act bot 697秒）→十二分までは退で締めない（命の下限は同じ・?k780st=0 で前）
if (!/[?&]k780st=0(&|$)/.test(globalThis.location?.search || '')) t08_nejirozaka.k780Stay = true;
