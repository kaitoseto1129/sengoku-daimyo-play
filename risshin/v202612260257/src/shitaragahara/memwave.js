// 11/28 20:40 UTC クラウドせ（K564 設楽原 携帯の本物の兵の残り）：tedoMemCap(250)・shFarThin の後も、描かずの --mobile の数え（_shitara_memcount の内訳）で
//   60秒 297・120秒 292・300秒 257（上限 250）。残りは、どの間引きも外さない keep・invuln の組＝騎馬の波（k1119.js で三つ目を待たせる）と、
//   川向こう（x128）に立つ四つの控えの備（侍1・足軽9・討たれず狙われず・寄せの合図まで動かない）。
//   まだ250を越える時だけ、誰もが本人とカメラから百二十m 外で待つ（hold・yari）控えの備を、侍1・足軽5（K356④ より前の携帯の数）まで。
//   携帯は二十八m より先を遠景の束で描くので、百二十m 先の六人と十人の差は小さい。寄せ・崩れ・追い討ちの段の動きはそのまま。パソコンは変わらない。?shwave=0 で切る
import { isTouch } from '../touch.js';
import { SH } from './side.js';   // 11/30 stall_kick 係 Mac（K659 d11）：寄せる武田の team は SH.tak（d11 は 0）
import { shVis } from './vis.js';
// 12/25 12:10 UTC クラウド 設楽原の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：携帯の上限の間引きは、
//   画面の中・霧（百七十m）の手前の兵を外さない（画面の外か霧の奥の兵だけ）。味方の兵は K153 の「退く者」に回らずその場で消えていた。?k1225vis=0 で前
// 12/08 kaito 12/04「柵の内にびっしり整列・持ち場から動かない」：柵の切れ目ない鉄砲・槍の列（shFill の組）は、遠くで休む間（army.parked・数に入らない）に
//   上限の削りで半分ずつ消され、本人が歩いて来た時には柵の内が空だった（携帯の172秒：本人の四十m に味方25・柵の組は5）。柵の列は削らない。?k808=0 で前
const K808_FENCE = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);
// 12/20 02:40 UTC クラウド 設楽原の持ち主（★「斬り合う相手が少ない」の根）：act bot --mobile 描かず（POSLOG で despawn の呼び手を数えた）で、
//   破れ目の段の主役（山県昌景の赤備え二十一人・二の備十三人）が出た五秒のうちに shHardCap（九十m 外の組を半分まで）が赤備え十二人・二の備五人、
//   shWaveThin が二人を外し、柵が破れた時は四人と六人だけ。本人が着いた時は残り一〜三人で、討ち取りは鉄砲衆が先に済ませていた。
//   breach.js が g.shNoThin を付けた二組はこの二つの間引きで外さない（越えた分はほかの遠い組から）。?k1220nt=0 で前
const K1220NT = typeof location === 'undefined' || !/[?&]k1220nt=0/.test(location.search);
const noThin = (g) => K1220NT && g.shNoThin;

export function shWaveThin(rt, dt, cap = 250) {
  const F = rt.flags;
  if (!isTouch || !rt.player?.u || !rt.army) return;
  //   11/30 stall_kick 係 Mac（K659）：寄せの波が一度に出たコマ（95秒の山県・210秒の内藤・240秒の騎馬衆 +40〜50）は 0.3 秒後に見る
  const nU = rt.army.units.length;
  if (nU > (F._shWaveN || 0) + 8 && F._shWaveT > 0.3) F._shWaveT = 0.3;
  F._shWaveN = nU;
  if ((F._shWaveT = (F._shWaveT ?? 2.2) - dt) > 0) return;   // 共通の間引き・shFarThin と拍子をずらす
  F._shWaveT = 3;
  if (typeof location !== 'undefined' && /[?&]shwave=0\b/.test(location.search)) return;
  const A = rt.army;
  let over = -cap; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position, R = 120, LO = 6;
  const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R) && !shVis(rt, p);
  for (const q of F.farReal || []) {
    if (over <= 0) break;
    if (q.routed || !(q.order === 'hold' || q.order === 'yari') || !q.units || (K808_FENCE && q.shFill)) continue;
    const us = q.units.filter((u) => u.alive && !u.gone);
    if (us.length <= LO || !us.every((u) => far(u.pos))) continue;
    const cut = us.filter((u) => u.type === 'ashigaru' && !u.name && !u.stdHeld && !u.isStandard).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > LO; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  // 11/30 stall_kick 係 Mac（K659 設楽原 携帯 mem_budget 300 --mobile peakU 305〜310）：山は寄せの波が出たコマ（川向こうで一度に四十〜五十人）。
  //   まだ 250 を越える時だけ、本人とカメラから百二十m 外を寄せて来る武田の組（崩れていない・一つ目の真田の波の keep は外さない）の名の無い足軽を、
  //   組の六割まで（遠い組から）。百二十m 先は遠景の束で、寄せの形と将・旗・騎馬は同じ。パソコンは変わらない。?shwave=0 で切る
  if (over <= 0) return;
  const gs = [];
  for (const g of A.groups) {
    if (noThin(g) || g.team !== SH.tak || g.routed || g.isPlayerSquad || !g.units || g.order === 'hold' || g.order === 'flee') continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (us.length <= LO || !us.every((u) => far(u.pos))) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us } of gs) {
    if (over <= 0) break;
    const lo = Math.max(LO, Math.ceil(us.length * 0.6));
    const cut = us.filter((u) => u.type === 'ashigaru' && !u.name && !u.keep && !u.shFoeKeep && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && !u.mounted).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
}

// 11/28 21:55 UTC クラウド設楽原（K564 携帯の本物の兵の山・続き）：描かずの --mobile の数え（120〜260秒 272〜333・上限 250）で、
//   崩れて東へ逃げ去った真田隊（十〜二十三人）が本人の三百〜五百七十m 先を二百秒余り走り続け、どの間引きも routed の組を外さなかった。
//   まだ250を越える時だけ、本人とカメラから百五十m 外（カメラの後ろなら百m 外）へ逃げ去った組の名の無い兵を外す（戦場を去った者・天王寺岡山と同じ）。
//   名のある将・旗・本人の組は残す。画面に写る崩れと追い討ちはそのまま。パソコンは変わらない。?shwave=0 で切る
export function shFledThin(rt, dt, cap = 250) {
  const F = rt.flags;
  //   追い討ちの段（川を渡って逃げる武田を追う）は、本人の行く先の逃げる兵を残すため外さない
  if (!isTouch || F.pursuit || !rt.player?.u || !rt.army) return;
  if ((F._shFledT = (F._shFledT ?? 1.4) - dt) > 0) return;
  F._shFledT = 3;
  if (typeof location !== 'undefined' && /[?&]shwave=0\b/.test(location.search)) return;
  const A = rt.army;
  let over = -cap; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position;
  const behind = (p) => cam && (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0;
  //   11/30 クラウドわ（K659 織田編 130〜145秒の山 290〜297）：赤備えが出る時、崩れた真田隊（十八人・一つ目の波の keep）が本人の六十〜百m を東へ逃げ続けていた。
  //   百五十m で外しても越える時は、七十m（カメラの後ろなら五十m）より先へ逃げた名の無い兵も外す（携帯は二十八m 先を遠景の束で描く）
  for (const [R, RB] of [[150, 100], [70, 50]]) {
  const gone = (p) => { const d = Math.hypot(p.x - me.x, p.z - me.z); return ((d > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R)) || (d > RB && behind(p))) && !shVis(rt, p); };
  for (const g of A.groups) {
    if (over <= 0) break;
    if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
    for (const u of g.units) {
      if (over <= 0) break;
      if (!u.alive || u.gone || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.type === 'busho' || !gone(u.pos)) continue;
      try { A.despawn(u); over--; } catch (e) { /* そのまま */ }
    }
  }
  }
}

// 11/30 21:30 UTC クラウドさ（今日の提出・落ちる6戦の設楽原 織田編・携帯の山の残り）：描かずの一秒ごとの数え（_k659_d11_sec 170 --scn=oda --mobile）で
//   始めの1〜5秒 274・30〜70秒 259〜262・145〜158秒 257〜263（越え74秒）。残りは、どの間引きも外さない keepReal の武田の名のある備
//   （真田・土屋・馬場・山県の赤備え・小幡の騎馬衆）と keep の一つ目の真田の波で、どれも本人の八十m より先で待つか寄せて来る。
//   携帯で250を越える時だけ、0.5秒ごとに本人とカメラから九十m 外の組（六人より多い・崩れていない）の名の無い兵を遠い組から外す。
//   組は六割・六人の多い方まで残し（一つ目の段の真田の波は八割まで）、将・旗・本人の組・討たれず（invuln）の守りは残す。パソコンは変わらない。?shwave=0 で切る
export function shHardCap(rt, dt, cap = 250) {
  const F = rt.flags;
  if (!isTouch || !rt.player?.u || !rt.army) return;
  if ((F._shHardT = (F._shHardT ?? 0) - dt) > 0) return;
  F._shHardT = 0.5;   // 波が出たコマの後を早く拾う
  if (typeof location !== 'undefined' && /[?&]shwave=0\b/.test(location.search)) return;
  const A = rt.army;
  let over = -cap; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position, R = 90, LO = 6;
  const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R) && !shVis(rt, p);
  const gs = [];
  for (const g of A.groups) {
    if (noThin(g) || g.routed || g.isPlayerSquad || g === rt.player.squad || !g.units || (K808_FENCE && g.shFill)) continue;
    const sanada = !!(g.name && /^真田信綱・昌輝隊/.test(g.name));   // 一つ目の段の相手（大宮前の柵で止める真田の波）は八割まで（11/28 20:55 の六人まで削って崩れた訳）
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (us.length <= LO) continue;
    const c = g.center ? g.center() : us[0].pos;
    if (!c || !far(c)) continue;
    gs.push({ us, sanada, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us, sanada } of gs) {
    if (over <= 0) break;
    const lo = sanada ? Math.max(LO, Math.ceil(us.length * 0.8)) : Math.max(4, Math.ceil(us.length * 0.5));   // 11/30 22:50 クラウドさ：九十m 外の組は半分・四人まで（始めの1〜5秒 264 の残り）
    const cut = us.filter((u) => !u.isPlayer && !u.name && !u.shFoeKeep && u.type !== 'busho' && !u.isStruct && !u.civ && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && !u.isSub && far(u.pos))
      .sort((a, b) => (a.mounted ? 1 : 0) - (b.mounted ? 1 : 0) || (a.keep ? 1 : 0) - (b.keep ? 1 : 0));   // 徒歩を先に・乗り手は後。K743：残す印（撃ち手）は後
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  // 12/01 クラウドさ（落ちる6戦 設楽原 携帯 _k659_d11_sec 170 --mobile：154〜169秒 261〜274）：越えた分は本人の二十〜四十m に待つ味方の備（脇備え・後備え 十二人ずつ）で、九十m の内なので外れなかった。
  //   まだ越える時だけ、本人とカメラから四十m 外で、誰も斬り合っていない待ち（hold）の組の名の無い徒歩を六割まで（遠い組から）。携帯は二十八m 先を遠景の束で描く
  if (over <= 0) return;
  const R2 = 40, far2 = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R2 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R2) && !shVis(rt, p);
  const hs = [];
  for (const g of A.groups) {
    if (noThin(g) || g.routed || g.isPlayerSquad || g === rt.player.squad || !g.units || (K808_FENCE && g.shFill) || g.order !== 'hold' || (g.name && /^真田信綱・昌輝隊/.test(g.name))) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (us.length <= LO || us.some((u) => u.atk || u.swing || u.target?.alive)) continue;
    const c = g.center ? g.center() : us[0].pos;
    if (!c || !far2(c)) continue;
    hs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  hs.sort((a, b) => b.d - a.d);
  for (const { us } of hs) {
    if (over <= 0) break;
    const lo = Math.max(LO, Math.ceil(us.length * 0.6));
    const cut = us.filter((u) => !u.isPlayer && !u.name && !u.mounted && u.type !== 'busho' && !u.isStruct && !u.civ && !u.keep && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && !u.isSub && far2(u.pos)).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
}

// 12/12 mini JPjoy t48（K838 の続き・kaito 12/11「長篠、敵がいなかった」）：携帯の本物の上限250を味方（柵の列・脇備え・後備え・行軍の列 約三百）が使い切り、
//   上の間引き（tedoMemCap・shWaveThin・shHardCap）が寄せて来る武田の備を十秒で 真田27→6・内藤26→2・山県7→2 に削っていた（描かずの iPhone の真似：戦の全部で敵16〜30人）。
//   寄せる武田の備（u.shFoeKeep）は削らず、越えた分は本人とカメラから二十八m 外の名の無い味方（柵の切れ目ない列・本人の組・名のある将・旗は残す）から遠い順に外す。
//   上の間引きより先に回すので、そちらは越えを見ずに止まる。パソコンと武田編（SH.flip）は変わらない。?k1212foe=0 で前
const K1212_FOE = typeof location === 'undefined' || !/[?&]k1212foe=0\b/.test(location.search);
export function shFoeRoom(rt, dt, cap = 250, any = false) {   // any：パソコンでも回す（K838 破れ目の段だけ・breach.js K1224SHF）
  const F = rt.flags;
  if (!K1212_FOE || !(isTouch || any) || SH.flip || !rt.player?.u || !rt.army) return;
  if ((F._shFoeT = (F._shFoeT ?? 0) - dt) > 0) return;
  F._shFoeT = rt.t < 12 ? 0 : 0.5;
  const A = rt.army, me = rt.player.u.pos, cam = rt.camera?.position, myTeam = rt.player.u.team;
  let over = -cap; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const R = 28, cand = [];   // 携帯は二十八m より先を遠景の束で描く
  for (const u of A.units) {
    if (!u.alive || u.gone || u.team !== myTeam || u.isPlayer || u.name || u.mounted || u.type === 'busho' || u.isStruct || u.civ || u.stdHeld || u.isStandard || u.invuln || u.mustLive || u.isSub || u.atk) continue;
    const g = u.group;
    if (g && (g.shFill || g.isPlayerSquad || g === rt.player.squad)) continue;
    const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z);
    if (d < R || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < R) || rt.t > 0.3 && shVis(rt, u.pos)) continue;
    cand.push({ u, d });
  }
  cand.sort((a, b) => b.d - a.d);
  // 12/13 クラウド 設楽原の持ち主（物差し④）：始めの札の間（戦の時計が0のまま）に外す二十八m 外の味方は、K153 の「退く者」へ回さずすぐ外す。
  //   回すと始めの札の間に数百人が歩く兵として更新され続け、一コマ 15〜44ms（パソコンの CPU）・0.6秒 96ms の山になっていた（12/12 23:30 の台帳）。
  //   時計が進んでからは今まで通り退かせる（目の前で消えない・K153）。?k1213fr=0 で前
  const now0 = A._despawnNow; if (K1213_FR && !(rt.t > 0.3)) A._despawnNow = true;
  try { for (let k = 0; k < cand.length && over > 0; k++) { try { A.despawn(cand[k].u); over--; } catch (e) { /* そのまま */ } } } finally { A._despawnNow = now0; }
}
const K1213_FR = typeof location === 'undefined' || !/[?&]k1213fr=0\b/.test(location.search);
export const SH_FOE_KEEP = K1212_FOE;
