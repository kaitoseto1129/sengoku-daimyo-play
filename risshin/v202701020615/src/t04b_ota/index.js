// 豊臣編 7　紀州征伐／太田城（約15分。docs/toyo15_plan_1108.md の 7）
// 水攻め：巨大な包囲陣 → 築堤の護衛 → 堰を開いて水を入れる（夕・小舟）→ 堤が崩れ、崩れ目を守る → 白旗と開城。
// 敵将を倒すのではなく、工事と包囲で勝つ。段の中身は s1〜s5、舞台は scene.js、段の運びは toyo15/kit.js。
import { stageRun, fallB } from '../toyo15/kit.js';
import { P, build, otaHeight, waterTick, guardTick, HASHIBA, SAIKA, sortieTick } from './scene.js';
import { prewarmLooks } from '../bhelp.js';
import { prewarmRunner } from '../denrei.js';
import s1 from './s1_hoi.js';
import s2 from './s2_chikutei.js';
import s3 from './s3_seki.js';
import s4 from './s4_kekkai.js';
import s5 from './s5_kaijo.js';
import { kishuFoeBorn } from './foeborn.js';   // 12/23 続きの段の寄せを出所に組む（?k1223kf=0 で前）
import { depth } from './depth.js';
import { isTouch as TOUCH } from '../touch.js';
import { fujinRealN } from '../fujin_layout.js';
import { kishuMemTrim } from './memtrim.js';
import { MEM_BUDGET } from '../device_tier.js';
import { RANKS } from '../state.js';
import { pressPlayer } from '../tottori/combat.js';
// 11/21 cloud-07（章の通し 位3・携帯 act で 167秒に二度倒れた：K467 で太くした雑賀衆の波に囲まれた）：深手で囲まれるか撃たれ続けたら四十五 m 内の味方の組を本人の横へ（本人の側の手・敵は変えない）
import { sideGuard } from '../guard_refill.js';
import { OB } from './wide.js';   // 12/09 K834

// 堤の輪（半径六十五歩）の上を回って歩く（輪の内の水と城へ斬り込まない）
function route(u, want) {
  const p = u.pos, q = u._otaWay || (u._otaWay = { x: 0, z: 0, botRadius: 2 });
  // 本陣の幕の内からは、南の開き口へ回って出る。堤へ直行すると西南の幕で止まる。
  const cx = P.camp.x, cz = P.camp.z;
  if (Math.abs(want.x - cx) < 8 && Math.abs(want.z - cz) < 6) u._otaCampExit = 0;
  else if (!u._otaCampExit && Math.abs(p.x - cx) < 8 && Math.abs(p.z - cz) < 6) u._otaCampExit = 1;
  if (u._otaCampExit) {
    // 出口へ向いた後でも、押し合いで脇へずれたら幕の内で並び直す。
    // 出口の段を保ったまま斜めに進むと、南の幕の端で止まり続ける。
    if (u._otaCampExit === 2 && p.z < cz + 6 && Math.abs(p.x - cx) > 2) u._otaCampExit = 1;
    // 出口の正面まで来た兵を、幕の奥の集合点へ引き返させない。
    if (u._otaCampExit === 1 && Math.abs(p.x - cx) < 2 && p.z >= cz + 1) u._otaCampExit = 2;
    if (u._otaCampExit === 2 && p.z >= cz + 9) u._otaCampExit = 0;
    else {
      q.x = cx; q.z = u._otaCampExit === 1 ? Math.max(p.z, cz + 3) : cz + 10;
      return q;
    }
  }
  // 北の塀の内へ追い込まれた兵は、門の正面へ並んでから外へ出る。
  // 外どうしの迂回だけでは、堰や東の堤へ直行して塀に止まり続ける。
  // 12/05 06:30 クラウド 紀州の持ち主（中学生 bot の足跡：④ 347〜379秒と⑤・続きの段 474〜526秒、本人が東の塀の外 (24,-16)〜(25,-7) で速さ0のまま五十秒）：
  //   塀は x=±23 なのに、ここが ±25 までを「塀の内」と見て、塀の外の縁の兵を門へ向けて塀へ押し付けていた。塀の内は塀の線（±23）の内だけ
  if (Math.abs(p.x) < 23 && p.z >= -25 && p.z < 25 &&
      (Math.abs(want.x) > 25 || Math.abs(want.z) > 27)) {
    // 遠くの兵も門前の同じ一点を目指すと、城内の塀際で隊が重なる。門へ寄る位置を兵ごとにずらす。
    const lane = (u.id % 5 - 2) * 0.65;
    // 塀際から門へ斜めに進むと、兵の幅が北の塀に当たり続ける。先に塀から離れて横へ進む。
    if (Math.abs(p.x) > 3 && p.z < -19) u._otaWallBack = true;
    if (p.z >= -14 || Math.abs(p.x) <= 3) u._otaWallBack = false;
    q.x = u._otaWallBack ? p.x : lane;
    // 退く途中で横移動に切り替えると、塀際へ戻って行き来する。十分離れてから門へ向かう。
    q.z = Math.abs(p.x) > 3 ? (u._otaWallBack ? -12 : -14) + (u.id % 3 - 1) * 0.5 : -34;
    return q;
  }
  u._otaWallBack = false;
  // 城の外どうしの移動でも、五十歩の内から直行すると塀を横切る。
  // 主人公・人夫・護衛・退く雑賀衆とも、行き帰りを北の塀の外へ回す。
  if ((Math.abs(p.x) > 23 || Math.abs(p.z) > 25) &&
      (Math.abs(want.x) > 25 || Math.abs(want.z) > 27)) {
    const dx = want.x - p.x, dz = want.z - p.z;
    let lo = 0, hi = 1;
    if (Math.abs(dx) < 0.001) { if (Math.abs(p.x) > 25) hi = -1; }
    else { const a = (-25 - p.x) / dx, b = (25 - p.x) / dx; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
    if (Math.abs(dz) < 0.001) { if (Math.abs(p.z) > 27) hi = -1; }
    else { const a = (-27 - p.z) / dz, b = (27 - p.z) / dz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
    if (lo <= hi) {
      if (p.z > 25 && Math.abs(p.x) <= 23) {
        q.x = want.x < 0 ? -30 : 30; q.z = Math.max(30, p.z);
        return q;
      }
      // 西・東の塀の際から斜めに北へ向かうと塀の角に押し詰まる。先に外へ離れてから北へ回る。
      if (p.z > -27 && Math.abs(p.x) > 23 && Math.abs(p.x) < 29) {
        q.x = p.x < 0 ? -32 : 32; q.z = p.z;   // 着いたと見なす幅が 2m。30 だと 28〜29 の所で着いた事になり、次の道へ進まず立ち止まった（12/30）
        return q;
      }
      q.x = p.z > -32 ? (p.x < -23 ? -30 : p.x > 23 ? 30 : p.x) : (want.x < 0 ? -32 : 32);
      q.z = -34;
      return q;
    }
  }
  const dp = Math.hypot(p.x, p.z), dw = Math.hypot(want.x, want.z);
  if (dp < 50 || dw < 50) return want;
  // 堤の外の短い寄せ足まで輪へ戻すと、敵へ寄る足と迂回が競り合う。
  // 直線が堤の内縁（半径五十七歩）を横切る時だけ、輪に沿って回す。
  // 城の塀と本陣の幕の迂回は、この判定より先に保つ。
  const dx = want.x - p.x, dz = want.z - p.z, len2 = dx * dx + dz * dz;
  const k = len2 > 0 ? Math.max(0, Math.min(1, -(p.x * dx + p.z * dz) / len2)) : 0;
  if (Math.hypot(p.x + dx * k, p.z + dz * k) >= 57) return want;
  const a = Math.atan2(p.z, p.x), end = Math.atan2(want.z, want.x);
  let d = end - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= 0.2) return want;
  const v = a + Math.sign(d) * Math.min(0.15, Math.abs(d)), r = Math.max(68, Math.min(80, dp));
  q.x = r * Math.cos(v); q.z = r * Math.sin(v); return q;
}
// 11/16 iMac act bot：人夫や堰へ向かう途中（move）の雑賀衆が、本人のすぐそばを六秒素通りした（347秒 土橋を渡る組・496秒 松明の組）。
//   本人の六 m 内へ来た敵の組はその場で打ち掛かる（段ごとの行き先の下知より目の前の侍を先に）
function passBy(rt) {
  const me = rt.player.u, F = rt.flags;
  // 開城の使者や停戦した兵の行進を、接近を理由に打ち掛かりへ変えない。
  if (F.step >= 5 || F.ending || F.passByAt > rt.t) return;
  // 描画の速さに左右されず、四分の一秒ごとに近くの敵を見回る。
  F.passByAt = rt.t + 0.25;
  for (const g of rt.army.groups) if (g.team === 1 && !g.peaceful && g.order === 'move' && !g.routed && g.count && g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 6)) { g.order = 'attack'; g.dest = null; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, 20); }
}
// 11/19 01:10 クラウド 紀州の持ち主：act bot（POSLOG）④ 245〜575秒 崩れ目で本人の二歩内に敵が三〜九人（共通の新手 三十〜四十四人が本人へ）、
//   bot が囲まれて構えたまま三百三十秒 討ち取り22のまま。本人の四歩半の内に五人を超えたら、本人へ打ちかかる者は近い四人まで（侍大将は数えない）、
//   五人目からは近くの味方の兵へ向け直す（千石堀と同じ。敵の数・強さは変えない）
function mobCap(rt) {
  const F = rt.flags, me = rt.player.u, P = me.pos;
  if (F.step >= 5 || F.ending || F.mobAt > rt.t) return;
  F.mobAt = rt.t + 0.5;
  let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 5 && Math.abs(u.pos.z - P.z) < 5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 4.5) n++;
  // 01:20：向け直しだけでは本人の五歩内に味方が居らず（POSLOG 400〜570秒 本人の二歩内に敵三〜七・味方0）、囲まれたまま下がり続けた。
  //   三人を超えたら四十五m 内の味方の組を二つまで本人の脇へ寄せて打ち掛からせる（千石堀と同じ形）
  if (n >= 3) {
    const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && !g.peaceful && !g.noAI && !g.fixed && !g.stay && g !== F.otaGozume && g !== F.friends && (!g.onArrive || g._rescueT) && g.count >= 4).map((g) => { const c = g.center(); return { g, c, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((x) => x.d < 45 && x.d > 3 && !rt.army.wallBetween(x.c, -1, P)).sort((a, b) => a.d - b.d).slice(0, 2);
    // 塀越しの救援は選ばず、二組を本人の両脇へ寄せる。
    for (let i = 0; i < ns.length; i++) { const { g, c, d } = ns[i]; if (!(g._rescueT > rt.t)) { const side = i ? 4 : -4, dx = (c.x - P.x) / d, dz = (c.z - P.z) / d; g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x + dx * 6 - dz * side, z: P.z + dz * 6 + dx * side }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; } }
  }
  if (n <= 4) return;
  const on = rt.army.units.filter((u) => u.alive && u.team === 1 && u.target === me && !u.fleeing && u.type !== 'busho').sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z));
  for (const u of on.slice(4)) { const a = rt.army.nearestEnemy(u, 16, (o) => o !== me && !o.isPlayer && !o.isStruct && !o.fleeing); if (a) { u.target = a; u.atk = null; u.aiT = 0.4; } }
}
function huntTick(rt) {
  const F = rt.flags, me = rt.player.u;
  if ((F.step || 1) < 2 || rt.t < (F.huntAt || 0)) return;
  F.huntAt = rt.t + 2;
  // act bot 248秒★：寄せた小舟の雑賀の鉄砲が本人の2.6m で六秒立つ→三歩半の内の鉄砲は脇差で本人へ（千石堀と同じ）
  for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.group?.peaceful && !u.group?.civ && u.type === 'gun' && !u.sidearm && !u.perch && !u.fleeing && !u.downed && !u.isStruct && Math.abs(u.pos.x - me.pos.x) < 3.5 && Math.abs(u.pos.z - me.pos.z) < 3.5 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 3.5 && (u.group?.order === 'move' || u.group?.order === 'attack')) { rt.army.drawSidearm(u); u.target = me; }
  const cur = F.huntG;
  if (cur && cur.focus === me && !cur.routed && cur.count && rt.t < F.huntEnd) return;
  if (cur && cur.focus === me) cur.focus = null;
  F.huntG = null;
  for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.downed && !u.civ && Math.abs(u.pos.x - me.pos.x) < 12 && Math.abs(u.pos.z - me.pos.z) < 12) return;
  let best = null, bd = 60;
  for (const g of rt.army.groups) {
    // 11/19 02:05 クラウド 紀州の持ち主：③④は待つ備を放たない（reserveRelease）のに、この狩りが二線に並んだ待つ備（stay）を一番近い組として本人へ打ち掛からせ、
    //   新手が本人を囲んで討ち取りが二百秒止まった（act bot 01:37）。並んで待つ備は狩りに選ばない
    // 12/19 17 UTC クラウド 紀州の一時間の持ち主（act bot 1657：段3 の一の舟が堰の外 (-88,-46) で本人へ漕ぎ寄せる途中、この狩りに打ち掛かりへ変えられ
    //   六十秒動かなかった）：本人へ駆け抜ける組（sortie の _otPass.me）は狩りに選ばない（二十四m 内で sortieTick が本人へ掛からせる）
    if (g.team !== 1 || g.routed || g.peaceful || g.civ || !g.count || g.focus || g.stay || g.order === 'flee' || g.order === 'retreat' || g._otPass?.me) continue;
    const c = g.center(); if (!c) continue;
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
    if (d < bd && Math.hypot(c.x, c.z) > 38) { bd = d; best = g; }
  }
  if (!best) return;
  best.focus = me; best.order = 'attack'; best.dest = null; F.huntG = best; F.huntEnd = rt.t + 15;
}
function bladeTick(rt) {
  const F = rt.flags;
  if (rt.t < (F.bladeAt || 0)) return;
  F.bladeAt = rt.t + 1;
  for (const g of rt.army.groups) if (g.team === 1 && !g.civ && g.dmgMultPlayer == null && (g.dmgMult ?? 1) < 0.5) { g.dmgMultPlayer = 0.8; g.dmgMultPlayerMelee = true; }   // 12/05 10:20 クラウド 紀州の持ち主：act bot --mobile 5戦 受けた傷 0〜41・無傷★→全戦の決まり（K360⑦ 本人を軽くするのは八割まで）の 0.8 へ。21:25：囲みを四人までにした後 act bot 受けた傷 0〜12 → 0.55→0.7
  // 11/18 22:10 クラウド 紀州の持ち主：act bot 21:55「簡単すぎる・受けた傷 足軽0・侍0」（本人の軽い突きの連打で雑賀の侍の振りが毎回止まる）。
  //   雑賀の侍・侍大将は本人の軽い突きでは振りを止めない（根白坂・八王子・木津川口と同じ共通の u.poiseVsP。数と強さは変えない）
  // 12/05 10:10 UTC クラウド 紀州の持ち主（act bot --mobile 4戦 達成だが受けた傷 0・1・2 の回が三つ＝「25人を無傷」★）：
  //   城に籠もる雑賀の地侍の足軽も、本人の軽い突き一つでは振りを止めない（雑賀 b_saika.js と同じ足軽への poiseVsP。数と強さは変えない）
  for (const g of rt.army.groups) if (g.team === 1 && !g.civ) for (const u of g.units || []) if (!u.poiseVsP && (u.type === 'samurai' || u.type === 'busho' || u.type === 'ashigaru')) u.poiseVsP = true;
}
// 12/05 10:20 UTC クラウド 紀州の持ち主（act bot --mobile 1004-3 の★★ 236秒「太田の城の東の備 一」5人が北の塀の外 (12,-26) で
//   構え（hold）のまま一点に重なって止まった）：城の内の二つの備は持ち場（塀の内）へ真っすぐ戻ろうとして北の塀に押し付く。
//   構えのまま半分より多くが塀の外に出ていたら、開城の退き（scene_end.js fallB）と同じ道筋で北の門をくぐって持ち場へ戻す（数と強さは同じ）
const OTA1212B_OFF = typeof location !== 'undefined' && /[?&]ota1212b=0\b/.test(location.search || '');
const OTA1212C_OFF = typeof location !== 'undefined' && /[?&]ota1212c=0\b/.test(location.search || '');
const OTA1212E_OFF = typeof location !== 'undefined' && /[?&]ota1212e=0\b/.test(location.search || '');
const OTA1219HS_OFF = typeof location !== 'undefined' && /[?&]k1219hs=0\b/.test(location.search || '');
const OT_HOME = { '太田の城の西の備': { x: -12, z: 8 }, '太田の城の東の備': { x: 12, z: 6 }, '太田の城の南の備': { x: 0, z: 18 }, '太田の城の北東の備': { x: 13, z: -12 } };   // 12/05 13:30：南・北東の備も
function castleHome(rt) {
  const F = rt.flags;
  if (F.ending || rt.t < (F._chAt || 0)) return;
  F._chAt = rt.t + 1;
  // 12/05 20:40 UTC クラウド 紀州の持ち主（歴史好き bot --mobile ★★ 366秒「蜂須賀の後ろの備 二」7人が城の西の塀ぎわ (-24,8) で一点に重なり止まる・
  //   370秒 蜂須賀・新手の十一人が棒立ち）：起こした寄せ手（fujin_wake の pushOn）は野の雑賀が尽きると一番近い敵＝水に囲まれた城の内の備へ持ち場を寄せ、
  //   水を渡って塀に押し付いた。太田城は水攻めで開城し寄せ手は城に入っていない。羽柴の起きた備は城の輪（中心から三十四m）の内へ持ち場を寄せず、城の内の兵を狙わない
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !g._fjWoke || g.routed || g.isPlayerSquad) continue;
    const a = g.anchor, r = a ? Math.hypot(a.x, a.z) : 99;
    if (r < 34) { const k = 34 / (r || 1); g.anchor = { x: (r ? a.x : -1) * k, z: (r ? a.z : 0) * k }; g._fitAt = 0; }
    for (const u of g.units) { const o = u.target; if (o && Math.max(Math.abs(o.pos.x), Math.abs(o.pos.z)) < 25.5 && Math.hypot(u.pos.x, u.pos.z) > 28) { u.target = null; u.atk = null; } }
  }
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || !g.name) continue;
    let key = Object.keys(OT_HOME).find((k) => g.name.startsWith(k));
    // 12/12 06:20 UTC クラウド 紀州の持ち主（act bot --mobile 206秒 ★★「遠くの備」8人が南の塀の外 (-10,26) で重なり止まる）：
    //   陣立て（depth.js の B）の雑賀の備は大将の名が無く『遠くの備』と名が付き、持ち場が塀の内 (-12,8)・(3,14) なのに攻めに出て
    //   南の塀の外で秀長の予備・蜂須賀と斬り合い、塀ぎわで詰まった。太田城は水攻めで籠もりきって開城（scene_end.js）。
    //   持ち場が塀の内の『遠くの備』は籠もる構え（hold）にし、塀の外へ出たら他の城の内の備と同じ道で持ち場へ戻す（数と強さは同じ）。?ota1212b=0 で前
    if (!key && g.name === '遠くの備' && !OTA1212B_OFF) {
      if (g._otHome === undefined) { const a = g.anchor; g._otHome = a && OT_IN(a) ? { x: a.x, z: a.z } : null; }
      // 12/12 17:50 UTC：塀の内に立った備が、塀の外十八m の寄せ手を見て待つ備の「かかれ」（depth_reserve engageNear・stay の備だけ見る）と
      //   ここの構えを毎秒行き来していた（描かずの探り 150秒で110回）。籠もる備は stay を外して構え（hold・持ち場）で留める。?ota1212e=0 で前
      if (g._otHome) { key = g; if (!g._otWay && g.order !== 'hold' && !g.focus) { g.order = 'hold'; g.stay = OTA1212E_OFF; g.dest = null; g.anchor = { ...g._otHome }; } }
    }
    if (!key) continue;
    // 12/19 11:35 UTC クラウド紀州（act bot --mobile 1054・1110 の★★ 146・151秒「太田の城の南の備 一」5人が小屋の南 (±1,14) で move・行き先無のまま重なる）：
    //   全力の前出し（all_out.js frontSpread）が開戦の後に籠もる城の内の備を北の前線 (-1,-18) へ出し、小屋 (0,9) の南の壁に押し付いていた（描かずの跡 112秒 sendFront）。
    //   太田城は水攻めで籠もりきって開城（scene_end.js）＝史実で城の内に留まった備なので、全力の前出しから外す（g.histStay・数と強さは同じ）。?k1219hs=0 で前
    if (!OTA1219HS_OFF) g.histStay = true;
    let n = 0, out = 0, cx = 0, cz = 0, fight = false;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { n++; cx += u.pos.x; cz += u.pos.z; if (Math.max(Math.abs(u.pos.x), Math.abs(u.pos.z)) > 23.5) out++; if (u.atk || u.swing) fight = true; }
    if (!n) { g._otWay = null; g._otWayWatch = null; g.noAI = false; continue; }
    cx /= n; cz /= n;
    const W = g._otWay;
    if (W) {
      if (Math.hypot(cx - W[0].x, cz - W[0].z) < 4) { W.shift(); g._otWayWatch = null; }
      if (!W.length) { g._otWay = null; g._otWayWatch = null; g.noAI = false; g.stay = true; g.order = 'hold'; g.dest = null; const h = key === g ? g._otHome : OT_HOME[key]; g.anchor = { x: h.x, z: h.z }; continue; }
      // 門や小屋で隊の中心が動けない時は、反対側から道を選び直す。
      const watch = g._otWayWatch;
      if (!watch || Math.hypot(cx - watch.x, cz - watch.z) > 2) g._otWayWatch = { x: cx, z: cz, t: rt.t };
      else if (rt.t - watch.t > 12) {
        g._otWay = null; g._otWayWatch = null; g._otSide = -(g._otSide || Math.sign(cx) || 1);
        g.noAI = false; g.stay = true; g.order = 'hold'; g.dest = null; g.anchor = { x: cx, z: cz };
        continue;
      }
      g.dest = { x: W[0].x, z: W[0].z }; g.anchor = { x: W[0].x, z: W[0].z };
      continue;
    }
    // 12/05 19:45 クラウド 紀州の持ち主（歴史好き bot --mobile 221秒 ★★「太田の城の南の備 一・8人が (0,4) で一点に重なって止まる」）：
    //   南の備の持ち場 (0,18) は城の内の小屋（scene.js hut (0,9)・十二×八）の南。北から真っすぐ戻ると小屋の北の壁 (0,4) に押し付いて重なる。
    //   小屋の北に構えのまま詰まったら、小屋の脇（x=±9）を回って持ち場へ戻す。塀の外からの戻り道も同じく脇を回る（数と強さは同じ）
    // 12/12 08:20 UTC クラウド 紀州の持ち主（06:48 の [未]・act bot 0638 の211秒 ★★「遠くの備」8人が南の塀の外 (-13,26) で move・行き先11m のまま重なる）：
    //   南の塀は z=23 なのに、塀の外を回る道へ分けるのが隊の中心 z>25 の時だけで、塀ぎわ（z 23〜25）に詰まった隊は北の門 (±1,-32) へ真っすぐ＝南の塀を抜けようとして押し付き、
    //   十二秒の見張りで構えに戻しては同じ道を選び直していた。塀の外（z>23.2）なら南の外を回る道にする（数と強さは同じ）。?ota1212c=0 で前
    const hh = key === g ? g._otHome : OT_HOME[key], behind = hh.z > 13;
    const atHut = behind && Math.abs(cx) < 8 && cz > 0 && cz < 14.5;
    if (g.order !== 'hold' || fight || (out * 2 <= n && !atHut)) continue;
    const s = g._otSide || Math.sign(cx) || 1, h = hh;
    const side = behind ? [{ x: s * 9, z: 1 }, { x: s * 9, z: 16 }] : [];
    g._otWay = atHut ? side.concat([{ x: h.x, z: h.z }]) : (cz > (OTA1212C_OFF ? 25 : 23.2) ? [{ x: s * 30, z: 31 }, { x: s * 30, z: -34 }] : Math.abs(cx) > 23.5 && cz > -27 ? [{ x: s * 30, z: -34 }] : [])
      .concat([{ x: s * 1, z: -32 }, { x: s * 1, z: -14 }], side, [{ x: h.x, z: h.z }]);
    g.noAI = true; g.stay = false; g.order = 'move';
    g.dest = { ...g._otWay[0] }; g.anchor = { ...g.dest };
    for (const u of g.units) { u.target = null; u.atk = null; }
  }
}
// 12/05 21:20 UTC クラウド 紀州の持ち主（19:40 の [未] ①・歴史好き bot --mobile 225・285秒 ★★「蜂須賀の西北の備 [attack] が本人のそばで止まったまま」）：
//   K457 の起こしで「かかれ」に出た羽柴の表の備が、城の内の雑賀（塀の内の持ち場に留まる備）を狙って城の塀の外 (-24,-17) に詰まり、
//   狙いの無いまま三人が六十秒立った（POSLOG）。太田城は水攻めで開城し、寄せ手は城に入っていない（scene_end.js）。
//   起きた寄せ手の備は塀の内の者を狙わない：塀の外に戦える雑賀がいれば（六十m 内）その手前へ、いなければ城から四十m の堤の内側に下がって構える（数と強さは同じ）
const OTA1219F_OFF = typeof location !== 'undefined' && /[?&]ota1219f=0\b/.test(location.search || '');
const OT_IN = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < 24.5;
function besiegeLeash(rt) {
  const F = rt.flags;
  if (F.ending || rt.t < (F._blAt || 0)) return;
  F._blAt = rt.t + 1;
  for (const g of rt.army.groups) {
    // 12/19 08:00 UTC クラウド 紀州の一時間の持ち主（act bot 0719 371秒・0736 607秒 ★★「味方の新手」11〜12人が北の門の外 (3〜5,-23〜-24) で一点に重なり止まる・号令 move・行き先6m＝塀の内）：
    //   共通の味方の新手も、起きた羽柴の備と同じく城の内（水に囲まれた塀の内）の雑賀を狙わせず、塀の内への行き先は外す。?ota1219f=0 で前
    // 12/23 18:45 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 1806 の★★ 436秒「行軍の列」17人が北の門 (0,-24) で一点に重なり止まる・号令 move）：
    //   続きの段（dp）で進軍の飾りの列が城の内 (13,-12) へ行き先を貰い、北の門に詰まった（POSLOG 486秒 d13,-12）。列も城の内へは入れず、
    //   行き先が塀の内なら外して、城から三十四m の輪の外で構えさせる（数と強さは同じ）。?ota1223m=0 で前
    if (g.name === '行軍の列' && g.team === 0 && !/[?&]ota1223m=0\b/.test((typeof location !== 'undefined' && location.search) || '')) {
      const t = g.dest || g.anchor;
      if (t && Math.hypot(t.x, t.z) < 34) { const r = Math.hypot(t.x, t.z) || 1; g.dest = null; g.path = null; g.order = 'hold'; g.anchor = { x: t.x / r * 36, z: t.z / r * 36 }; }
      continue;
    }
    const nw = !OTA1219F_OFF && g.name === '味方の新手';
    if (g.team !== 0 || !(g._fjWoke || nw) || g.routed || g.isPlayerSquad || !(g.count > 0)) continue;
    if (nw && g.dest && OT_IN(g.dest)) { g.dest = null; g.path = null; g.order = 'attack'; }
    let n = 0, cx = 0, cz = 0;
    for (const u of g.units) if (u.alive && !u.gone) { n++; cx += u.pos.x; cz += u.pos.z; if (u.target && u.target.team === 1 && OT_IN(u.target.pos)) { u.target = null; u.atk = null; } }
    if (!n) continue;
    cx /= n; cz /= n;
    if (g.focus && OT_IN(g.focus.pos)) g.focus = null;
    let bu = null, bd = 60;
    for (const o of rt.army.units) {
      if (o.team !== 1 || !o.alive || o.gone || o.fleeing || o.isStruct || o.civ || o.noTarget || OT_IN(o.pos)) continue;
      const d = Math.hypot(o.pos.x - cx, o.pos.z - cz); if (d < bd) { bd = d; bu = o; }
    }
    if (bu) {
      if (g._otBack) { g._otBack = false; g.order = 'attack'; g.stay = false; g.aggro = 22; }
      if (bd > 8) { const k = Math.min(30, bd - 6); g.anchor = { x: cx + (bu.pos.x - cx) / bd * k, z: cz + (bu.pos.z - cz) / bd * k }; }
      continue;
    }
    if (Math.max(Math.abs(cx), Math.abs(cz)) > 34 || g._otBack) continue;
    const r = Math.hypot(cx, cz) || 1;
    g._otBack = true; g.order = 'hold'; g.stay = true; g.aggro = 6; g.dest = null; g.path = null;
    g.anchor = { x: cx / r * 40, z: cz / r * 40 };
  }
}
// 遠くの秀長の予備は押し合いを省くため、攻めの途中で重なった兵を少しずつ離す。
function separateReserve(rt) {
  const F = rt.flags;
  if (rt.t < (F._otSepAt || 0)) return;
  F._otSepAt = rt.t + 1;
  for (const g of rt.army.groups) {
    // 12/12 05:40 UTC クラウド 紀州の持ち主（act bot --mobile 201秒 ★★「秀長の築堤の北の備 一」23人が北の門の外 (14,-25) で一点に重なり止まる・遠くの考え22人）：
    //   K457 で起きた羽柴の備（_fjWoke）も同じく、遠くの攻めの途中で重なった兵を離す（数・強さは同じ）
    if (g.team !== 0 || g.routed || !g.count || g.order !== 'attack' || !(g._fjWoke || g.name?.startsWith('秀長の予備の奥の備'))) continue;
    for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.downed && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
  }
}
// 段ごとの行き先の印（s1〜s5 の pin と同じ所）
const STEP_PIN = [P.work, P.work, P.weir, P.breach, P.bridge];
const def = {
  // 11/19 係 army-08（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す＝筋書きの新手の空きは前と同じ。携帯は今まで
  realCap: TOUCH ? Math.min(250, MEM_BUDGET.real ?? 250) : 250 + fujinRealN('t04b_ota'),   // 11/22 K564：記憶4GB 以下の携帯は予算（205・180）まで
  spawn: { x: P.spawn.x, z: P.spawn.z, heading: 0.3 },
  marchIn: { road: [[-90, -157], [-62, -134.5], [-38.7, -115.8]].map(OB.fp), facing: 0.369 },   // 11/20 K474：始めの西南の道から歩いて入る
  noWake: true, noTaishoRaid: true, noDespair: true, noFrontFill: true,
  // 12/12 23:40 UTC クラウド紀州（21:25 の［未］②重さ：_f19_hikkakari 386.9秒 67ms＝段4『雑賀の頭の組』の侍大将（騎馬の将）の一人目 41ms。
  //   支度の prewarmLooks は形の置き場（32MB）から追い出され作り直していた）→ 一宮の江村・今福の木村と同じく戦の作り置き（army_reserve.js の def.reserve・same）へ入れ、
  //   出る時は置き場の軽い形と馬を渡す。姿・数・強さ・出る時は同じ。?k1212otrs=0 で前
  reserve: (typeof location !== 'undefined' && /[?&]k1212otrs=0\b/.test(location.search || '')) ? [] : [{ team: 1, faction: 'saika', type: 'busho', same: true, o: { ...SAIKA, name: '雑賀の侍大将' } }],
  // 12/24 02:10 UTC クラウド 紀州の一時間の持ち主（00:23 の【未】太田の一戦目が十二分に届かない）：描かずの通し（tools/_ota_wavekill.mjs）で、
  //   逆寄せの八波がみな兵の上限（K1270・150）に削られ一人ずつしか出ず（送0:1〜送7:1）、一人の波は出た途端に「崩れた」に数えられ、三十五秒で八波を使い切って 580秒で締まっていた。
  //   諏訪原と同じく波を二十四人までは上限で削らない（共通の def.k780CapKeep）。?k1224otck=0 で前
  k780CapKeep: (typeof location !== 'undefined' && /[?&]k1224otck=0\b/.test(location.search || '')) ? 0 : 24,
  // 12/24 06:30 UTC クラウド 紀州の一時間の持ち主（02:50 の【未】：波は味方の人夫・侍に十〜十五秒で討たれ本人の討0）：根来・上田と同じ手を共通の口で当てる＝
  //   着いた後も本人の二十m より遠い波の兵は駆けて寄せる（def.k780RunFar）・本人の命が半分より多い間、本人の三十m 内で味方と斬り合う波の兵を本人へ向かう者が四人になるまで本人へ向け、
  //   波の兵は本人でない者の刃を三割だけ受ける（波の数・刃・出所は同じ）。?k1224otwv=0 で前
  k780RunFar: (typeof location !== 'undefined' && /[?&]k1224otwv=0\b/.test(location.search || '')) ? 0 : 20,
  //   本人が波を早く崩すので八波では十二分に届かない（描かずの通しで 718秒）→ 長篠の sune と同じ共通の口 def.k780MaxWaves で十二波まで（十三分の END で締まるのは同じ。本人が四人討てば次の波が出る）
  k780MaxWaves: (typeof location !== 'undefined' && /[?&]k1224otwv=0\b/.test(location.search || '')) ? 8 : 12,
  k780WaveTick(rt, W, dt) {
    if (/[?&]k1224otwv=0\b/.test(globalThis.location?.search || '')) return;
    if ((W.otDt = (W.otDt || 0) - dt) > 0) return;
    W.otDt = 1;
    const me = rt.player?.u;
    for (const u of W.g.units || []) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.3;
    if (!me?.alive || me.hp <= me.maxHp * 0.5 || W.g.routed) return;
    let on = 0; const cand = [];
    for (const u of W.g.units || []) {
      if (!u.alive || u.gone || u.fleeing) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (u.target === me) { if (d < 30) on++; continue; }
      if (d < 30 && u.target && !u.target.isPlayer && !u.target.isStruct) cand.push([d, u]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, u] of cand) { if (on >= 4) break; u.target = me; u.aiT = 0.8; on++; }
  },
  // 開城後の新手は水や塀の向こうを避け、本人と同じ岸から寄せる。
  k780WavePlace(rt, p) {
    const height = (x, z) => rt.world.heightAt(x, z), y = p.y ?? height(p.x, p.z), water = rt.flags.waterY;
    const wall = rt.army.wallBetween?.bind(rt.army);
    for (const r of [30, 24, 18, 12]) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      const h = height(x, z);
      if (Math.max(Math.abs(x), Math.abs(z)) < 26 || Math.abs(h - y) >= 4 || (water != null && h < water + 0.3)) continue;
      if (!wall || !wall(p, 0, { x, z })) return { x, z };
    }
    return { x: p.x, z: p.z };
  },
  // 11/18 17:30 クラウド 紀州の持ち主：act bot「⑤の終わりに (42,-19)⇄(45,-24) と一息で飛ぶ」の元は使番の騎馬。この戦は本陣の備（rt.sonae）も大将も持たず、
  //   使番の帰る所が本人の足元になり、水の満ちた崩れ目のそばで控えては置き直され、十m 余り飛んでいた（描かずの通し 404・455・464秒）。
  //   使番の知らせは台詞（reports）で届くので、騎馬の使番は出さない
  noCouriers: true,
  stackAllAttack: true,   // 11/18 クラウド 紀州の持ち主：act bot 55秒 (-18,-104) で遠くの5人の組が attack のまま重なり止まる。狙い無しで重なる attack 組を渦に散らす
  keepMix: true, noCavalryMix: true, stageGoalsOnly: true, nearbyAllySignLimit: 0, playerTaken: 0.6,
  missionSingleLine: true, hideGuideSteps: true, noDodgeCard: true, noSiegeCards: true,
  noPursuit: true,   // 11/10 関所4：囲むだけの戦で「築堤の人夫、追撃」「秀吉の本陣、追撃」が中ほどに三つ並んだ（gunsei の追撃を止める）
  depth, lethal: true,   // 囲みの備（depth.js）と命懸けの戦場（lethal.js）
  // 11/16 iMac act bot：城方の共通の新手は城の内の北門の脇 (22,-24) に置かれ、十一人が一点に重なって立った（316秒・45組）。城の島（中心から三十八 m）の内には置かない
  //   （新手を止めると①が四十五秒静まり無傷で五十五人討てた＝止めない）
  // 味方の新手も城の内の北門の脇 (22,-24) で十人重なった（718秒）。両軍とも城の島（中心から三十八 m）の外だけ
  // 11/18 クラウド（太田の持ち主）：reserveOk を持つ戦は共通の「行き先の印より遠くへ置かない」が外れる。④崩れ目（東 60,-18）を守る間、
  //   止まりで九十 m 奥へ下げた敵の新手が西の堀端 (-30,-17) に立ち、遠くで考えを間引かれたまま味方と四 m で二十秒立ち尽くした（act bot 425秒 ★★）。
  //   敵の新手は今の段の印から七十二 m の内だけに置く（味方の新手は今まで通り）
  reserveOk: (rt, p, foe) => Math.hypot(p.x, p.z) > 38 && (!foe || ((q) => !q || Math.hypot(p.x - q.x, p.z - q.z) <= 72)(STEP_PIN[(rt.flags.step || 1) - 1])),
  // 11/19 01:30 クラウド 紀州の持ち主：act bot（POSLOG）③④で共通の敵の新手が三十〜七十四人 本人の二十五m 内へ駆け寄り、本人の二歩内に敵五〜十人・討ち取りが三百秒止まった（3遊びに2）。
  //   ③④は段の筋書きの雑賀衆（小舟・松明・崩れ目・水を渡る・頭の組）と戦う場なので、敵の新手は出さず待つ備として並べるだけ（二線として見えたまま）
  reserveRelease: (rt) => (rt.flags.step || 1) < 3,
  // 12/12 17:40 UTC クラウド 紀州の一時間の持ち主（act bot 1702 の231秒 ★★「遠くの備」6人が南の塀の外 (-12,26) で重なり止まる）：描かずの探り（_kishu_toku_probe）で、
  //   陣立て（depth.js の B）の空き待ちから後で立つ雑賀の備が、画面の外の城の外（(27,51)・(51,-18) など）に立ち、塀の内の持ち場へ真っすぐ歩いて南・東の塀ぎわ
  //   (-13,26)・(24,17) に百秒あまり押し付いていた（castleHome は持ち場が塀の内の備しか戻さず、立った所の anchor が塀の外のため手が付かない）。
  //   城方（team 1）の備は塀の内（中心から十五m の四角・塊の幅が塀にかからない所）にだけ立てる。水に囲まれた城の外に城兵は出ない（数と強さは同じ）。?ota1212e=0 で前
  depthRealSpotOk: (p, team) => OTA1212E_OFF || team !== 1 || Math.max(Math.abs(p.x), Math.abs(p.z)) < 15,
  // 11/19 02:10 クラウド 紀州の持ち主：それでも act bot（02:00 二戦目）③④で「新手 attack 備」が三十四〜四十五人 本人の二十五m 内に寄り、③④の討ち取り0・名のある将0。
  //   待つ備は十八m に敵（味方の兵）が来ると待ちを解く（depth_reserve の engageNear）ので、③④の間は筋書きの「まだ寄せない」で解かせない
  reserveWait: (rt) => { const s = rt.flags.step || 1; return s >= 3 && s < 5; },
  reserveFold: (rt) => rt.flags.step >= 5,   // ⑤開城では待つ備を畳む（新手が使者の段で本人を討った。11/14 クラウドゆ）
  meleeGrace: { rate: 1, burst: 1, interval: 3 }, flagEra: { toyotomi: 'kiri53' },
  // 11/19 クラウド kaito2（見た目の見回り 874×402 の200秒）：③の堰の口で、肩越しの二〜四m の味方の幟の布が画面の上と左を大きく覆った。
  //   ほかの戦（桶狭間・設楽原・大河内など）と同じく、近い旗布は六m まで描く間だけ避け、目のすぐ脇の長柄も避ける（兵と当たりは残す）
  nearFlagFadeRadius: 6, nearLongWeaponRadius: 3.2,
  meleeGuide: () => false, guardGuideAllowed: () => false, castleFall: false,
  date: () => '天正十三年四月　春・晴',
  introPlace: '紀伊国 太田城　三月末〜四月',
  introText: '根来寺の後、雑賀衆は太田城へ籠もった。羽柴勢は城を力で攻めず、堤で囲んで水を入れる。築堤を守り、水で囲み、開城の使者を迎えよ。',
  history: '根来寺の後、雑賀の衆は太田城に籠もった。秀吉は城を囲む堤を築かせ、紀の川の水を引き入れて水攻めにした。堤は全長およそ五〜七キロメートルと復元される。城方の打ち出しや、堤の一部が崩れた伝えもある。四月二十二日に城は開け渡され、紀州の戦は収まった。築堤の護衛や堰の守り、崩れ目の守りの段は遊びの補い。',
  nameRangeSamurai: true,   // 12/28 K1749：侍の兵種で立つ堀・長谷川・筒井・中川・高山も、将と同じ距離で名を出す（箕作と同じ）
  sides: { a: { name: '羽柴勢', mon: 'toyotomi' }, b: { name: '雑賀衆', mon: 'maru' } },
  // 11/18 クラウド K358：討った数×25 だと200秒で 5,000→2,825、和睦の開城の前に 0 になり「城兵が全員死んだのに開城」と食い違う。
  //   段の進みで減らし（五段で四割まで）、段の中は討った数で少しずつ。開城は城兵が生きて出る
  force: (rt) => { const F = rt.flags, s = Math.max(0, Math.min(5, (F.step || 1) - 1)), k = Math.min(1, ((F.ek || 0) - (F.ekBase || 0)) / 50);
    return { a0: 100000, b0: 5000, a: Math.max(0, 100000 - (F.ak || 0) * 30), b: Math.round(5000 * (1 - 0.6 * (s + k * 0.9) / 5)) }; },
  world: {
    noFake: true,   // 11/14 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    farSeparateIdleAttackAllies: true, // 携帯で遠くの攻める味方が止まった時も押し合いを働かせる。
    farSpread: 'all', // 城の角を回る遠い攻撃隊も、兵ごとの持ち場にずらして一点への重なりを防ぐ。
    moveWay: (army, u, want) => route(u, want),
    seed: 158504, time: 'day', height: otaHeight, softPathSoil: true, muddy: 0.2,
    trees: 100, tufts: 900, fogFar: 330,
    clear: (x, z) => { const q = OB.fu(x, z); return Math.hypot(q.x, q.z) < 125; },
    paths: [[[0, -85], [0, -25]].map(OB.fp), [[-34, -120], [-26, -62]].map(OB.fp)],
    // 12/09 クラウドわ K834：箱（±80）の外の野を倍にした分、地面と動ける端も（176→80＋96×1.6）
    ...(OB.k > 1 ? { groundHalf: 240, moveLim: 235 } : {}),
    // 12/19 08:35 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0810・0816-2「兵が戦場の外に出た」(-250,6)(-266,39)・「一息で飛んだ」→端 -235 12〜24回）：
    //   罠（pos の書き換えの呼び出し元）で spawn_hide.js moveUnit と分かった。味方の新手の持ち場（錨 -103,-27）と生まれた所（-141,-42）が三十八m ずれ、
    //   端の群れへ移すずれを錨から測ったので端の外へ出ていた → 伏見・道明寺と同じく F11 の直し（ずれを生まれた兵の真ん中から測る）を入れる（?f11edge=0 で前）
    f11Edge: true,
  },
  *setup(rt) {
    const F = rt.flags;
    kishuFoeBorn(rt);
    F.ek = 0; F.ak = 0;
    // 11/18 08:15 クラウド 紀州の持ち主（⑥ 476秒の写真「堤の斜面に黒い横筋」）：討たれた旗持ちの幟の布が、草の上に寝た黒い長い板に見えた。
    //   道明寺・木津川口・岩村と同じく、落ちた幟は竿だけ残し布を隠す
    { const A = rt.army, dw = A && A.dropWeapon; if (dw) A.dropWeapon = function (u) { dw.call(this, u); if (u.dropped?.userData?.standard && u.standardFlag && u.dropped.parent === this.scene) u.standardFlag.visible = false; }; }
    // 任務は右上の一行で読む。中央の同じ文が命の棒を覆わず、行き先の印も消さない。
    yield 1; if (!document.getElementById('ota-notices-style')) {
      const style = document.createElement('style');
      style.id = 'ota-notices-style';
      style.textContent = `
html:root body #hud:has(#h-prog[data-battle="t04b_ota"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="t04b_ota"]):not(:has(#center-call .cc:not(.blue))) #goal-sign .gs-tag { opacity:1 !important; }`;
      document.head.appendChild(style);
    }
    yield 1; yield* buildK(rt);
    // 11/28 12:05 クラウド 紀州の持ち主（act bot「36人を無傷で討った」・受け流し45回・傷0）：八王子・関ヶ原と同じ型。
    //   同じ雑賀の侍の刃を受け流した後の六秒は、その者の次の刃は受け流せず構えで受ける（敵の数・強さ・一太刀の重さは変えない）
    { const P = rt.player, td = P && P.takeDamage;
      if (td && !P._otaCut) { P._otaCut = true; P.takeDamage = function (a, s) {
        if (!s || s.isStruct || s.team !== 1 || (s.type !== 'samurai' && s.type !== 'busho') || this.u?.hitKind === 'gun' || this.u?.hitKind === 'arrow') return td.call(this, a, s);
        const p0 = rt.stats?.parries || 0, g0 = this.guardT, np = (s._otaParT || 0) > rt.t && this.guard;
        if (np) this.guardT = Math.max(g0 || 0, 9);
        const d = td.call(this, a, s);
        if (np && this.guardT === 9) this.guardT = g0;
        if ((rt.stats?.parries || 0) > p0) s._otaParT = rt.t + 6;
        return d; }; } }
    { const T = rt._tpl || (rt._tpl = {});   // 11/20 見回り④湧き出し：布陣の表の備（fujin_place）が使う装束の手本を先に置く（最初の敵が出る23秒まで備が立たず、六百人が本人の近くで一度に現れた）
      T.E = T.E || { o: { team: 1, faction: 'saika' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
      T.A = T.A || { o: { team: 0, faction: 'toyotomi' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] }; }
    // 12/12 14:40 UTC クラウド紀州（重さ・引っかかり）：_f19_hikkakari 描かず iPhone 見なし 420秒で、戦の途中に一人目を作るコマの山＝
    //   77秒 秀吉の本陣へ足す侍 20ms・152秒 使番の騎馬 26ms・404秒 雑賀の頭の組（侍大将の騎馬）29ms（iPhone ではその数倍）。
    //   千石堀と同じく読み込みの間に同じ見た目を一度作って消す（prewarmLooks）・使番は作り置きの置き場へ（prewarmRunner）。数・強さ・出る時は同じ。?apx k1212otpw=0 で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k1212otpw === 0)) {
      try { yield* prewarmLooksK(rt, [
        { team: 0, o: { faction: 'oda' }, list: [{ type: 'samurai', n: 1, o: { ...HASHIBA } }] },
        { team: 1, o: { faction: 'saika', flag: SAIKA.flag }, list: [{ type: 'busho', n: 1, o: { ...SAIKA, name: '雑賀の侍大将' } }, { type: 'samurai', n: 1, o: { ...SAIKA } }] },
        // 12/13 01:50 UTC クラウド紀州：50.3秒『太田の城の南の備』（布陣の表の備・手本 T.E の装束）の鉄砲の一人目 17ms（そのコマ 36ms）→同じ装束の鉄砲も先に作る。?apx k1213otgun=0 で前
        ...((typeof window !== 'undefined' && window.__apx?.k1213otgun === 0) ? [] : [{ team: 1, o: { faction: 'saika' }, list: [{ type: 'gun', n: 1 }] }]),
      ]); } catch (e) { /* 出る時に作る */ }
      try { prewarmRunner(rt, 0, 'oda', 2); } catch (e) { /* 出る時に作る（同じ時に二騎走る事がある＝101秒の三騎目 23ms） */ }
    }
    yield 1; rt.setPhase('fight');
    // 12/05 17:20 UTC クラウド 紀州の持ち主（戦略家 bot ★「この戦では号令できる組が無い」）：紀州の二戦だけ本人の組が無かった。
    //   岩石城・小田原と同じく、身分の組（槍・十人まで）を出だしの後ろに付ける（侍大将の試しは共通の所で足す）
    yield 1; if (!rt.squad?.length && rt.makeSquad) { const n = Math.min(10, RANKS[rt.G.rank || 0]?.squad || 0), h = 0.3;
      if (n) try { rt.makeSquad({ x: P.spawn.x - Math.sin(h) * 5, z: P.spawn.z - Math.cos(h) * 5 }, h, [{ kind: 'spear', n }]); } catch (e) { console.warn(e); } }
    yield 1; yield* K.start.k(rt);
  },
  onKill(rt, u) { const F = rt.flags; if (F.ekStep !== F.step) { F.ekStep = F.step; F.ekBase = F.ek; } if (u.team === 1) F.ek++; else F.ak++; },
  // 11/19 クラウド 紀州の持ち主（act bot 17:53「16分で131人斬った・簡単すぎる・もっと強い奴と斬り合いたい」・受けた傷 足軽0・侍0・鉄砲0）：
  //   雑賀衆は護衛や人夫の組とばかり打ち合い、本人は横から突くだけだった。①〜④の間、本人の十m 内の雑賀の刀・槍の者を四人まで本人へ向き直らせる
  //   （鳥取の pressPlayer と同じ形。数・強さは変えない）。命が半分を切ったら向けない
  //   18:30：直した後も act bot 一回は③④で討ち取り0（本人の近くに雑賀衆が来ず、味方の大勢が先に討っていた）。②〜④で本人の十二m 内に敵が居ない時、
  //   六十m 内の一番近い雑賀の組を一つ、十五秒まで本人へ向ける（有岡・河田と同じ形。一度に一組・数と強さは変えない）
  //   11/18 20:10 クラウド 紀州の持ち主：act bot 二回とも「受けた傷 侍0」・討ち取り59/71。雑賀の組は kit の既定で攻め 0.24 倍（味方の組と打ち合う時の加減）が本人にも効いていた。
  //   本人に当たる刃だけ 0.55 倍まで上げる（鉄砲・弓は変えない＝dmgMultPlayerMelee。K360⑦ 敵の手加減外し）
  // 11/19 06:40 クラウド 紀州の持ち主：堤の後詰が持ち場へ戻った後も歩みの下知のまま（止まり ord=move (-40,-65) 二百秒）。持ち場の三m 内なら構えに戻す（一秒に一度）
  update(rt, dt) { kishuMemTrim(rt, dt); const F0 = rt.flags, gz = F0.otaGozume; if (gz && !F0.gozumeOut && gz.order === 'move' && gz.dest && rt.t > (F0.gzHomeAt || 0)) { F0.gzHomeAt = rt.t + 1; const c = gz.center(); if (c && Math.hypot(c.x - gz.dest.x, c.z - gz.dest.z) < 3) { gz.onArrive = null; gz.order = 'hold'; gz.dest = null; gz.stay = true; } }
    waterTick(rt, dt); bladeTick(rt); castleHome(rt); besiegeLeash(rt); separateReserve(rt); sortieTick(rt); const me = rt.player.u; if (me.alive) { guardTick(rt); passBy(rt); mobCap(rt); sideGuard(rt, { shot: true }); if (rt.flags._ohStep !== rt.flags.step) { rt.flags._ohStep = rt.flags.step; const mx = me.maxHp || 110; if (me.hp < mx * 0.85) me.hp = mx * 0.85; }   /* 11/21 cloud-07：段が変わる時に手当ての一息（章の通し 位3 の倒れ・敵は変えない） */ if ((rt.flags.step || 1) < 5 && !rt.flags.ending && me.hp > (me.maxHp || 100) * 0.5) { if (!(rt.flags.chiefClose > rt.t)) pressPlayer(rt); huntTick(rt); } K.tick(rt, dt); } },
  win(rt) {
    const F = rt.flags;
    if (F.ending || (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null))) return;
    F.ending = true; rt.setPhase('end'); rt.objDone('main'); rt.player.u.invuln = true; fallB(rt);
    // 12/05 クラウド 紀州の持ち主（中学生 bot 516秒・締め）：味方の新手 十二人が打ちかかりの下知のまま (9,26) で一点に重なって止まった。
    //   開城の後は敵がいないので、打ちかかりの下知の味方の組はその場で構えに戻す（持ち場の並びに散る）
    for (const g of rt.army.groups || []) if (g.team === 0 && g.order === 'attack' && !g.units.some((u) => u.isPlayer)) { g.order = 'hold'; g.dest = null; g.focus = null; g.onArrive = null; }
    rt.award((t) => { t.main = true; }, '太田城の開城を迎えた');
    rt.banner('太田城、開城', '水に囲まれた城が門を開く');
    rt.say('太田左近', '太田城を明け渡します。城の者の命をお助けください', 4);
    // 11/18 K306：史実では太田左近ら主だった五十余人の首を取り、ほかの城の者は助けて、刀と鉄砲を取り上げて村へ返した（刀狩の始まり）
    rt.after(4.5, () => rt.say('羽柴秀長', '主だった者の首だけを取る。ほかの者は刀と鉄砲を置いて村へ帰れ', 3.8));
    rt.after(9, () => rt.say('足軽', '城から出て来るのは、百姓の顔ばかりじゃ……', 3));
    rt.after(12.5, () => rt.say('羽柴秀吉', '雑賀の鉄砲もみな取り上げよ。百姓は鍬を持て。これで紀州は収まる', 4));
    rt.finish({ scriptedEnd: true }, 18);
    // 開城後の逆寄せを待つ間は、終幕の無敵と段の再実行を持ち越さない。
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) { rt.player.u.invuln = false; rt.setPhase('fight'); }
  },
};
// 12/25 00:40 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0028 786秒 達成：逆寄せの八つの波が 4・5・3・10・5・6・12・11 人と小さく、
//   共通の本物の兵の上限（K1270・既定150）で削られて「ちょびちょび湧く」形になっていた）：上田・川田と同じ口で、波は十八人までは上限で削らない。?ota1225cap=0 で前
if (!/[?&]ota1225cap=0\b/.test(globalThis.location?.search || '')) def.k780CapKeep = 18;
// 12/25 01:00 UTC 同じ持ち主（描かずの探り _ota_waveprobe.mjs：十四人の波が本人の四十〜六十m で味方の備に六秒で十人削られ、本人の討0 のまま次の波へ流れ、
//   八波が六十秒ほどで尽きた）：根来と同じ手で、波の兵は本人でない者の傷を四分の一に受ける（本人の刃・波の数と強さは同じ）。?ota1225wt=0 で前
//   あわせて（同じ探り：本人が城の脇の別の敵を討った数も波の討ちに数えられ、十四人の波が一人も減らずに十秒で次へ・八波が百秒で尽き六百六十八秒で締まった）
//   波の討ちは、その波で倒れた兵の数までに抑える。次の波が出たら前の波の残りは退く（根来と同じ・本人の周りに二波が重ならない）
const K_OTW8_OFF = /[?&]ota1225w8=0\b/.test(globalThis.location?.search || '');
// 12/26 01:15 UTC クラウド 紀州の一時間の持ち主（act bot 0053：着いた波が本人の四〜十七m で十五秒に十二→五〜六人と味方に削られ、本人の討は一波に二）：
//   下の書き換えが上の def の k780WaveTick（12/24 k1224otwv：本人の三十m 内で味方と斬り合う波の兵を、本人へ向かう者が四人になるまで本人へ向ける）を
//   消していた → 先に前の手も呼ぶ（数・強さ・出所は同じ）。?ota1226wt=0 で前
const OT_WT0 = /[?&]ota1226wt=0\b/.test(globalThis.location?.search || '') ? null : def.k780WaveTick;
if (!/[?&]ota1225wt=0\b/.test(globalThis.location?.search || '')) def.k780WaveTick = (rt, W, dt) => {
  let dead = 0;
  for (const u of W.g.units || []) { if (u.takeNonPlayer == null) u.takeNonPlayer = 0.25; if (!u.alive) dead++; }
  if (OT_WT0) OT_WT0.call(def, rt, W, dt);
  const k = rt.stats?.kills || 0; if (k - W.k0 > dead) W.k0 = k - dead;
  // 12/25 23:30 UTC クラウド 紀州の一時間の持ち主（K1497：act bot --mobile 2315 の二戦で、十二人の波が本人に三人討たれた所で〔次へ〕と数えられ（共通の三人か四分の一）、
  //   残りの九〜十一人は次の波が出ると退いた＝一波を三人で片付けられ易すぎた）：波が四人より多く残る間は、本人の討ちを二までに数える
  //   （波は四人まで減らすか侍大将を討つか時切れで次へ。波の数・兵の数・強さは同じ）。?ota1225w8=0 で前
  if (!K_OTW8_OFF && (W.g.count || 0) > 4 && k - W.k0 > 2) W.k0 = k - 2;
  const F = rt.flags, o = F._otPrevW;
  if (o && o !== W.g && !o.routed && o.count) { o.order = 'flee'; o.routed = true; o.focus = null; o.noRout = false; rt.army.routStep?.(o, 0); }
  F._otPrevW = W.g;
};
// 12/26 00:55 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 0047 786秒 達成：逆寄せの三波目が本人の七十五→六十五→五十八→七十→百二m と
//   九十秒寄らず（間の味方の組と斬り合う・本人の討0 のまま時切れで次へ）・終いの二波は十二秒で締めに切れた）：川田と同じ共通の口（k780_jikan の def.k780FocusMe）で、
//   波が本人の五十m 内に着いた後か、出て二十秒たっても着かない時は、本人が波を減らすまで寄せる的を本人に（本人の五m 内に波の兵が五人より多い間は外す）。
//   数・強さ・出所は同じ。?ota1226fm=0 で前
if (!/[?&]ota1226fm=0\b/.test(globalThis.location?.search || '')) def.k780FocusMe = (rt, W) => {
  if ((W.arr == null && rt.t - W.t0 < 20) || (W.g.count || 0) <= 4) return false;
  const P = rt.player.u.pos; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  return true;
};
// 12/25 01:10 UTC 同じ持ち主（act bot --mobile 0101 706秒：本人が波の侍大将を十秒ほどで討ち、八波が九十秒で尽き十二分〔720秒〕に届かない）：
//   長篠の sune と同じ口で波の上限を十四に・波の間を六秒に（波は十三分〔END〕で締まるのは同じ）。?ota1225mw=0 で前
if (!/[?&]ota1225mw=0\b/.test(globalThis.location?.search || '')) { def.k780MaxWaves = 14; def.k780Gap = 6; }
// 12/26 02:30 UTC クラウド 紀州の一時間の持ち主（K1497・act bot 0215 の二戦 討80・94・受けた傷 侍3・38＝感想「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」）：
//   逆寄せの十二人の波は侍二人・足軽十人で、本人は足軽ばかり斬っていた。開城を拒んで城へ取って返す者は腕に覚えのある雑賀の侍が多かったと推して、
//   波の侍を二割→三割五分に（十二人なら侍四人・足軽八人・波の数と人数は同じ。共通の k780_jikan の def.k780SamRate）。?ota1226sr=0 で前
if (!/[?&]ota1226sr=0\b/.test(globalThis.location?.search || '')) def.k780SamRate = 0.35;
// 12/26 09:15 UTC クラウド 紀州の一時間の持ち主（06:50 の【未】波が本人の討0 のまま次へ替わる）：波の替わりの訳を記録に足して act bot 0907・0911 を当てた＝
//   ①侍大将が本人の八十七m 先で味方に討たれ波が崩れる（了将・本人は斬り合わず）②出所が本人の百五十〜百七十m 先（返す点 三十m 内がカメラに映り、
//   共通の湧きのずらし guardSpawn が高さも水も塀も見ずに遠くへ移す）で、波は水と塀の向こうに止まり四十五秒の時切れ（了着）。
//   千石堀（k1226sgwv6）と同じく、①波の侍大将は本人でない者の刃を一割だけ受ける ②ずらし先は本人と高さの差四m 内・水でない・塀を挟まない所に限り、
//   返す点はカメラに映らない所（後ろ十二m より奥で三十八m 外か七十m 外）を先に選ぶ。数・強さ・波の数は同じ。?ota1226wp=0 で前
if (!/[?&]ota1226wp=0\b/.test(globalThis.location?.search || '')) {
  const WT1 = def.k780WaveTick;
  def.k780WaveTick = (rt, W, dt) => { if (W.lead && W.lead.alive && W.lead.takeNonPlayer !== 0.1) W.lead.takeNonPlayer = 0.1; return WT1.call(def, rt, W, dt); };
  def.k780WavePlace = function (rt, p) {
    const height = (x, z) => rt.world.heightAt(x, z), y = p.y ?? height(p.x, p.z), water = rt.flags.waterY;
    const A = rt.army, wall = A.wallBetween?.bind(A);
    const ok = (x, z) => { const h = height(x, z); return Math.max(Math.abs(x), Math.abs(z)) >= 26 && Math.abs(h - y) < 4 && !(water != null && h < water + 0.3); };
    if (A?.spawnGuard && !A._otGs) {
      const sg = A.spawnGuard; A._otGs = true;
      A.spawnGuard = (g, list) => {
        if (g && g.name === '取って返す新手' && g.team !== rt.player?.u?.team && !g.spawnPointOK) g.spawnPointOK = (x, z) => {
          const P = rt.player?.u?.pos; if (!P) return true;
          const y0 = height(P.x, P.z), h = height(x, z);
          if (Math.abs(h - y0) >= 4 || (water != null && h < water + 0.3)) return false;
          return !wall?.({ x: P.x, y: y0, z: P.z }, -1, { x, y: h, z });
        };
        return sg(g, list);
      };
    }
    const cam = rt.camera, e = cam?.matrixWorld?.elements;
    const unseen = (x, z) => { if (!e) return true; const c = cam.position, dx = x - c.x, dy = height(x, z) + 1 - c.y, dz = z - c.z, d = Math.hypot(dx, dz);
      return d >= 70 || (d >= 38 && -(dx * e[8] + dy * e[9] + dz * e[10]) < -12); };
    let first = null; otWavePop = false;
    for (const r of [44, 38, 30, 24, 18]) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (!ok(x, z) || (wall && wall(p, 0, { x, z }))) continue;
      if (unseen(x, z)) { otWavePop = !OTPP_OFF; return { x, z }; }
      if (!first) first = { x, z };
    }
    // 12/26 11:15：近い輪に映らない所が無い時、映る所を返すと共通の隠し（guardSpawn）が同じ向きの奥へ百二十〜百四十m ずらしていた（act bot 1104）。
    //   先に本人の五十八〜七十四m の輪で、カメラから七十m 外か後ろの所を探す（そこは隠しも動かさない）。?ota1226pp=0 で前
    if (!OTPP_OFF) for (const r of [58, 66, 74]) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      const L = (rt.world.def?.moveLim || 176) - 8;
      if (Math.abs(x) > L || Math.abs(z) > L || (rt.world.walkable && !rt.world.walkable(x, z))) continue;
      if (!ok(x, z) || (wall && wall(p, 0, { x, z })) || !unseen(x, z)) continue;
      otWavePop = true; return { x, z };
    }
    return first || { x: p.x, z: p.z };
  };
}
// 12/26 11:05 UTC クラウド 紀州の一時間の持ち主（10:27 の【未】act bot 0957 一戦目：逆寄せの四波目が本人の二百二十三m 先から出て着くまで六十秒）：
//   上の k780WavePlace で画面に映らない出所（本人の十八〜四十四m）を選んでも、この戦は k780PlacePop を持たず、共通の隠し（spawn_hide.js の端の陣）へ回され
//   二百m 余り先から歩かされていた → 岩石城・越前・志貴野と同じく、選んだ出所が今の画面に映らない時だけ、そこに組む（映る所しか無い時は前の通り隠しに任せる）。
//   映っている兵は消さず、兵の数・強さ・波の数は同じ。?ota1226pp=0 で前
let otWavePop = false;
const OTPP_OFF = /[?&]ota1226pp=0\b/.test(globalThis.location?.search || '');
Object.defineProperty(def, 'k780PlacePop', { configurable: true, get: () => otWavePop });
const K = stageRun(def, 't04b_ota', [s1, s2, s3, s4, s5], { way: route });
export const t04b_ota = def;

import { toyotomiMore, MORE } from '../toyotomi_more.js';
import { buildK } from './scene.js';
import { prewarmLooksK } from '../bhelp.js';
// 12/19 09:20 UTC クラウド紀州（08:02 の【未】act bot 0754 737秒〔失〕K780：続きの段「南の水際の柵に拠る城方を追い払え」で本人は南東の水際 (92,77) まで行き、
//   百秒の内に柵の城方へ届かず討0・命百）：千石堀（k1212sghunt）と同じく、寄せない残りの段（小舟の雑賀衆・柵の城方）も本人へ寄せ、出て四十秒は崩れない。
//   段の数・敵の数・強さは同じ・?k1219otr=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219otr=0\b/.test(location.search || ''))) for (const r of MORE.t04b_ota.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
toyotomiMore(t04b_ota, 't04b_ota');   // K674：勝った後の続きの段（一戦10任務）
// 12/19 21:20 UTC クラウド 紀州の一時間の持ち主（19:45 の【未】①「堤の人夫を襲う雑賀の組」の印に着いて六秒なにも起きない）：act bot --mobile 描かず 2056 の罠（組の focus の書き手の跡）で、
//   段の寄せ（hunt＝本人へ寄せる組）が出た0.3秒後に共通の波待ち（wave_gather.js consider）に掛かり、focus を外され出所で待たされ、放たれた後は九十m 先を回って崩れた（本人の討0）。
//   木津川口（k1212kz9）と同じく、続きの段（k652m）の組だけ待たせない（k781solo。数・強さ・出所・寄せ方は同じ）。?ota1219w=0 で前
if (!(typeof location !== 'undefined' && /[?&]ota1219w=0\b/.test(location.search || ''))) {
  const up0 = t04b_ota.update;
  t04b_ota.update = function (rt, dt) {
    const F = rt.flags;
    if (F.k652m === 'on') for (const g of F.dp?.cur?.groups || []) if (g && !g.k781solo) g.k781solo = true;
    // 12/20 04:40 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0431 606秒〔失〕：続きの段「堤の人夫を襲う雑賀の組」の残り一〜二人が
    //   本人の三十m 先 (37,-56) で歩みの下知のまま九十秒動かず、本人は (8,-57) に命百で立ち、百秒の打ち切り）：続きの段の組の残りが二人以下で、
    //   本人の十二m の外・八秒で一m も動かない時は、その残りを退かせて消す（段は締まる。数・強さ・出所は同じ）。?ota1220st=0 で前
    if (F.k652m === 'on' && !/[?&]ota1220st=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '') && rt.t > (F._otStT || 0)) {
      F._otStT = rt.t + 1;
      const me = rt.player.u.pos;
      for (const g of F.dp?.cur?.groups || []) {
        const us = (g?.units || []).filter((u) => u.alive && !u.gone); if (!us.length || us.length > 2) continue;
        const c = g.center?.(); if (!c) continue;
        const sk = g._otSt; if (!sk || Math.hypot(c.x - sk.x, c.z - sk.z) > 1) { g._otSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - sk.t > 8 && Math.hypot(c.x - me.x, c.z - me.z) > 12) for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
      }
    }
    return up0.call(this, rt, dt);
  };
}

// 開城後の逆寄せでは、使者の土橋ではなく実際に押し寄せる敵へ向かう。
const otaBot = t04b_ota.botBrain;
t04b_ota.botBrain = function (b, inp, o) {
  const S = b._k780j;
  if (S && !S.done && (S.wave || S.gap != null)) {
    const p = b.player.u.pos, units = S.wave?.g?.units || [];
    let foe = null, d = Infinity;
    for (const u of units) if (u.alive && !u.gone && !u.fleeing) {
      const n = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (n < d) { foe = u; d = n; }
    }
    if (foe) { const q = route(b.player.u, foe.pos); o.goTo(b.player, inp, q.x, q.z, q === foe.pos ? 1.8 : 2); if (d < 3) o.patientStrike(b.player, inp, foe, d, true); }
    else inp.k.delete('KeyW');
    return true;
  }
  return otaBot.call(this, b, inp, o);
};
