import { ASSIST } from './battle_assist.js';
import { ODA_LINE } from './state.js';
import { duelHush } from './army_duel.js';   // k1227dl：自動の一騎打ちの間も、敵の兵に打つ順番を配る

// 戦の難しさの段（0〜1）。無料の4戦（稲生〈pre〉と桶狭間・森部・墨俣）は0、稲葉山から上がり、設楽原のあと（終盤）で1。
let _ti = null;
export function battleTier(key) {
  if (!_ti) { _ti = {}; ODA_LINE.filter((b) => !b.pre).forEach((b, i) => { _ti[b.id] = i; }); for (const b of ODA_LINE) if (b.pre) _ti[b.id] = 0; }
  const i = _ti[key];
  if (i == null) return 0.3;
  if (i < 3) return 0;
  return Math.min(1, (i - 2) / 26);
}

const K3413 = typeof location !== 'undefined' && /[?&]k3413=1(&|$)/.test(location.search);
const k3413Live = (g) => !!g && g.count >= 3 && !g.routed && g.order !== 'flee' && g.units.some((u) => u.alive && !u.fleeing);
function k3413(army, p, near60) {
  const st = globalThis.__k3413 || (globalThis.__k3413 = { n: 0, log: [] });
  const G = army._k3413g;
  if (G && k3413Live(G) && G.focus === p) { army._k3413T = 0; return; }   // 向けた組が生きて本人を追う間は次を呼ばない（一度に一組）
  army._k3413g = null;
  army._k3413T = near60 > 0 ? 0 : (army._k3413T || 0) + 0.25;
  if (army._k3413T < 12) return;
  let best = null, bd = 220 * 220;
  for (const g of army.groups) {
    if (g.team === p.team || g.isPlayerSquad || !k3413Live(g) || g.hidden || g._ai?.ambushWait || g.fixed || g.stay || g.noAI || g.siegeAI || g.civ || g.focus || g.focusOnly || g.marching) continue;
    const c = g.center(); if (!c) continue;
    const dx = c.x - p.pos.x, dz = c.z - p.pos.z, d2 = dx * dx + dz * dz;
    if (d2 >= bd) continue;
    const gy = army.world?.heightAt ? army.world.heightAt(c.x, c.z) : p.pos.y;
    if (Math.abs(gy - p.pos.y) > 8) continue;   // 崖・石垣の上下は寄れない
    best = g; bd = d2;
  }
  army._k3413T = 0;
  if (!best) return;
  best.focus = p; best.order = 'attack'; best.stay = false; best.seekRange = Math.max(best.seekRange || 0, 150); best._k3413 = true;
  army._k3413g = best; st.n++; if (st.log.length < 40) st.log.push([Math.round(army.time), best.name || '', Math.round(Math.sqrt(bd)), best.count]);
}

// 四人以上が本人へ迫る時は、前の二人の後ろで順番を待つ。
// 傷の重さは変えず、味方が横から入れる場所と退き口を残す。
export function playerPressureTick(army) {
  if (army._playerPressureAt > army.time) return;
  army._playerPressureAt = army.time + 0.25;
  if (army.tier == null) army.tier = battleTier(army.world?.def?.battleKey);
  // def.playerAtkMax：乱戦の戦（稲生）は四方から同時に打たせる数を戦ごとに決める（kaito 10/29 夜「乱戦激戦」）
  //   敵の真ん中にいれば四方から斬りかかられる（kaito 11/1 C）：既定は四人が同時に打つ。
  army.playerAtkMax = Math.max(3, army.world?.def?.playerAtkMax ?? 4);   // 11/17 K360⑦：戦ごとに二人へ絞っていても、三人は同時に打ち込む
  // 11/21 クラウド k365-03（司令塔の決め (a)・cloud-21 の見つけ）：難しさの「本人へ打ちかかる数」（settings.js DIFFICULTY の attackers＝army.maxAttackers・易2／普通3／難4）を効かせる。
  //   既定は kaito の言う四人のまま（11/18 越前の決め）。易は三人まで（K360⑦ の三人は保つ）・難は一人足す・普通は戦の数のまま
  { const d = army.maxAttackers; if (d != null && d < 3) army.playerAtkMax = Math.min(army.playerAtkMax, 3); else if (d > 3) army.playerAtkMax += 1; }
  // 12/05 クラウド K383（kaito 11/19「敵の大軍の中にいても攻撃を食らわない」）：戦ごとに二人へ絞った戦（姉川・稲葉山・岩村ほか）では、
  //   敵の備の真ん中に立っても同時に打つのは三人までで、六十秒で振られた十六太刀のうち当たりは四つ・命は46で残った（三方ヶ原は四人で六秒で倒れる）。
  //   囲まれた間（units.js の playerMobbed：三方から三人以上・味方より敵が多い）で命が半分より上の間は、戦の絞りに関わらず四人が同時に打つ。
//   命が半分を切った後は戦ごとの絞り（岐阜城の山道・高遠の三の丸などの、弱った本人を一人ずつにする手当て）に戻す（act bot 岐阜城で手当てを潰すと上台所で詰まった）。易しい（maxAttackers<3）は三人のまま
  const pu = army.playerUnit;
  if (army.playerMobbed && pu && pu.hp > pu.maxHp * 0.5 && !(army.maxAttackers != null && army.maxAttackers < 3)) army.playerAtkMax = Math.max(army.playerAtkMax, 4);
  // 敵は本人を多く狙う（kaito 10/31）：寄って来る間合いと数を広げる。打つ数（playerAtkMax）は変えない。
  //   退き・行軍の段（大軍の寄せが止まる段＝_massOnV が偽）は元の数のまま。
  const mass = !!army._massOnV;
  //   kaito 11/1 C：敵は遠くからも走って向かってくる。間合いと数をさらに広げる。
  //   11/2 c_rush：本人の近く（40m）の敵の何割かが、本人と組へ絶えず向かう。近くの斬り手の数に合わせて寄せる数を決め、
  //   本人の枠（playerPullMax）が埋まった者は、本人のまわりの組・味方へ斬りかかる（playerRushMax・army_think）。
  const p = army.playerUnit;
  // 足軽のうちは狙われにくく、出世するほど狙われる（身分0＝四割強、身分5以上＝今まで通り）
  //   11/17 K341③「斬り合う相手が少ない」：足軽でも七割は狙う（前は四割強で、そばに二十人いても本人を狙うのは一、二人だった）
  const rk = Math.min(1, 0.7 + 0.06 * (army.playerRankFn ? army.playerRankFn() : 9));
  army.playerReach = Math.round(40 * (0.55 + 0.45 * rk));
  let pn = 0, rn = 0, near = 0, near20 = 0, near60 = 0;
  for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
    if (!o.alive) continue;
    // 11/17 K341③：寄せの枠は、今も本人を狙う者だけで数える（前は枠を取った後に味方へ相手を替えた兵が四割ほど枠を握り、寄せる兵が増えなかった）
    if (o.pullUntil > army.time && p && (o.target === p || o.atk?.target === p || o.swing?.target === p)) pn++;
    if (o.rushUntil > army.time) rn++;
    if (p?.alive && o.team !== p.team && !o.isStruct && !o.fleeing && !o.name && o.type !== 'busho' && o.type !== 'dummy' && o.type !== 'porter' &&
        (o.sidearm || o.type !== 'gun' && o.type !== 'bow') && Math.abs(o.pos.x - p.pos.x) < 60 && Math.abs(o.pos.z - p.pos.z) < 60) {
      const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
      if (d < 40) near++;
      if (d < 20) near20++;
      if (d < 60) near60++;
    }
  }
  army.playerPullMax = Math.max(1, Math.round(rk * Math.max((mass ? 7 : 5) + Math.round(5 * Math.pow(army.tier, 1.5)), Math.min(12, Math.round(near * 0.2)))));
  // 11/6 kaito BX・十六の1「突っ立っていれば危ない」：戦の中で本人が三秒より長く足を止め、斬りも構えもしない時は、
  //   寄って来る間合いと数を広げ（止まるほど増える）、鉄砲・弓も本人を狙う（army_think の playerIdle）。動けば元に戻る。
  const idleNow = p?.alive && !p.mounted && Math.hypot(p.vel?.x || 0, p.vel?.z || 0) < 0.4 && !p.atk && !p.swing && !p.climb && !p.perch;
  army.playerIdleT = idleNow ? (army.playerIdleT || 0) + 0.25 : 0;
  army.playerIdle = army.playerIdleT > 3 && !duelHush(army) && !p.noTarget && !p.invuln;
  if (army.playerIdle) {
    const k = Math.min(1, (army.playerIdleT - 3) / 6);
    army.playerReach = Math.round(army.playerReach * (1.2 + 0.4 * k));
    army.playerPullMax = Math.max(army.playerPullMax + 2, Math.round(army.playerPullMax * (1.4 + 0.6 * k)));
  }
  // 11/17 K341③：大軍の寄せの段で、本人の20m 内の敵が六人より少ない時は、もっと遠く（最大60m）からも本人へ押し寄せる。
  //   寄せる数も近くの斬り手の三割まで。持ち場を守る隊・伏兵・退く隊は army_think の側で外したまま。
  if (mass && p?.alive && near20 < 6) {
    army.playerReach = Math.max(army.playerReach, Math.min(60, Math.round(army.playerReach * 1.6)));
    army.playerPullMax = Math.max(army.playerPullMax, Math.min(10, Math.round(near60 * 0.3)));
  }
  army.playerRushMax = Math.round(rk * Math.min(16, Math.round(near * 0.25)));
  // 12/30 Kaito K341-3（kaito 11/16「斬り合う相手が少ない」・兵は増やさない）：戦の間に本人の六十m 内に斬り手が一人も居ない時が十二秒続いたら、
  //   二百二十m 内の一番近い、動ける敵の組（崩れ・伏兵・持ち場の固め・筋書きが動かさない組を除く）を一組だけ本人へ向ける。新しい兵は出さない。?k3413=1 の時だけ（量ってから既定へ）
  if (K3413 && p?.alive && !p.invuln && !p.noTarget && !army.over) k3413(army, p, near60);
  // 命懸けの戦場（lethal.js）：味方から離れて孤立するほど、敵が多方向から寄る（警戒 1・孤立 2）
  if (army.lethalIso) { army.playerReach = Math.round(army.playerReach * (1 + 0.15 * army.lethalIso)); army.playerPullMax += army.lethalIso * 2; }
  army.playerPullN = pn;
  army.playerRushN = rn;
  // 援護を強くした時（battle_assist.js）：敵が本人へ集まりすぎない
  if (army[ASSIST]?.support) { army.playerPullMax = Math.max(1, Math.round(army.playerPullMax * 0.65)); army.playerRushMax = Math.round(army.playerRushMax * 0.6); army.playerAtkMax = Math.max(2, army.playerAtkMax - 1); }
  const foes = army._playerPressureFoes || (army._playerPressureFoes = []);
  foes.length = 0;
  for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
    o.playerQueue = false;
    if (!p?.alive || duelHush(army) || !o.alive || o.team === p.team || o.isStruct || o.noTarget ||
        o.fleeing || o.group?.routed || o.group?.hidden || o.woundOut || o.rearWound || o.downed ||
        o.pinT > army.time || o.climb || o.perch || o.type === 'dummy' || o.type === 'porter' ||
        !o.sidearm && (o.type === 'gun' || o.type === 'bow')) continue;
    const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    if (d > 8 || Math.abs(o.pos.y - p.pos.y) > 1.8 ||
        !(o.target === p || o.atk?.target === p || o.swing?.target === p) ||
        army.wallBetween(o.pos, -1, p.pos, (o.wpnKind || o.lookWeapon) === 'spear')) continue;
    foes.push(o);
  }
  if (!foes.length) return;
  // 11/19 K365（敵将の戦い方）：名のある敵将が本人の三・五m 内で本人を狙うのに枠（playerAtkMax）が家来で埋まっている時は、
  //   振りの支度に入っていない家来を一人どかして将に枠を譲る（同時に打つ数は変えない。全63戦の照らしで、佐久間・大須賀・間宮・蒲生・大谷吉治が二十秒に〇〜三回しか振らなかった）
  if (army.playerAttackers >= army.playerAtkMax) {
    for (let _a = foes, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (!(o.name && o.type === 'busho') || o.playerMeleeUntil > army.time || Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) > 3.5) continue;
      for (let _a = foes, _k = 0, v; _k < _a.length && (v = _a[_k], true); _k++) {
        if (v === o || v.name || !(v.playerMeleeUntil > army.time) || v.atk?.target === p || (v.swing?.target === p && !v.swing.done)) continue;
        v.playerMeleeUntil = 0; army.playerAttackers--; break;
      }
      break;
    }
  }
  // 振り始めた二人を優先し、遠い後続が先に枠を取らないようにする。
  let first = null, second = null, best = Infinity, next = Infinity;
  for (let _a = foes, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
    const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    const busy = o.atk?.target === p || o.swing?.target === p && !o.swing.done;
    // 11/19 K365（敵将の戦い方）：名のある敵将は家来の後ろで順を待たず、前の二人に入る（三木の別所長治が家来六人に枠を取られ、二m 先で二十秒に四回しか振らなかった）。打つ数は変えない
    const score = d - (busy && d < 4.5 ? 10 : o.playerMeleeUntil > army.time && d < 4.5 ? 5 : 0) - (o.name && o.type === 'busho' && d < 4.5 ? 12 : 0);
    if (score < best) { second = first; next = best; first = o; best = score; }
    else if (score < next) { second = o; next = score; }
  }
  if (!first) return;   // 12/26 K603：座が数でない兵（NaN）だけが残ると first が決まらず、下の first.pos で例外になり戦が止まった（諸大名戦 豊臣）。決まらなければ何もしない
  // 退き口：一番近い味方の向き（味方がいなければ目前の敵の逆＝来た道）。この向きの90°には後続を入れない。
  let safeA = null, rank = 0;
  if (foes.length >= 4) {
    let bd = 60 * 60;
    for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o === p || !o.alive || o.team !== p.team || o.isStruct || o.noTarget || o.fleeing || o.downed ||
          o.type === 'dummy' || o.type === 'porter') continue;
      const ax = o.pos.x - p.pos.x, az = o.pos.z - p.pos.z, d2 = ax * ax + az * az;
      if (d2 < bd && d2 > 1) { bd = d2; safeA = Math.atan2(ax, az); }
    }
    if (safeA == null) safeA = Math.atan2(p.pos.x - first.pos.x, p.pos.z - first.pos.z);
    foes.sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - (a.name && a.type === 'busho' ? 6 : 0) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) + (b.name && b.type === 'busho' ? 6 : 0));
  }
  army.playerSafeA = safeA;
  // 打ち手が三人以上の戦は、近い者から playerAtkMax 人を待たせない（四方から同時に寄る）
  const N = army.playerAtkMax, free = army._playerFree || (army._playerFree = new Set());
  free.clear();
  if (N > 2 && foes.length >= 4) for (let k = 0; k < Math.min(N, foes.length); k++) free.add(foes[k]);
  for (let _a = foes, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
    if (foes.length < Math.max(4, N + 2) || o === first || o === second || free.has(o)) continue;
    // 12/05 クラウド 山崎の持ち主（act bot★『すぐそばの敵が6秒なにもしない』1本に1回：本人が順番待ちの輪 4.6〜5.8m の兵へ寄ると、二・二m 内でも待ち続けた）：
    //   本人が狙った兵・二・二m 内まで来た兵は待たせず打ち合わせる（同時に当たる数は playerMeleeSlot の四人枠のまま）
    if (p.target === o || p.atk?.target === o || p.swing?.target === o || Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 2.2) continue;
    o.playerQueue = true;
    o.playerQueueFront = Math.hypot(o.pos.x - first.pos.x, o.pos.z - first.pos.z) <
      Math.hypot(o.pos.x - second.pos.x, o.pos.z - second.pos.z) ? first : second;
    // 待つ所：前の打ち手の後ろ2.5m、本人から見て ±60° の扇。6m 内は前の二人と後続四人まで、七人目からは 8m の外。
    const f = o.playerQueueFront;
    const fa = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z);
    const off = rank === 0 ? 0 : ((rank + 1) >> 1) * 0.35 * (rank % 2 ? 1 : -1);
    let a = fa + Math.max(-1.05, Math.min(1.05, off));
    let da = Math.atan2(Math.sin(a - safeA), Math.cos(a - safeA));
    if (Math.abs(da) < Math.PI / 4) a = safeA + (da < 0 ? -1 : 1) * Math.PI / 4;
    const fd = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z);
    o.playerQueueA = a;
    o.playerQueueR = rank < 4 ? Math.min(5.8, Math.max(4.6, fd + 2.5)) : 8.5 + (rank - 4) % 3 * 0.6;
    rank++;
    // 後続の支度も止める。飛んでいる矢玉と味方への打ち込みは止めない。
    if (o.atk?.target === p && !o.atk.ranged && !o.atk.bow) o.atk = null;
    if (o.swing?.target === p) o.swing = null;
    if (o.bind?.o === p) { if (p.bind?.o === o) p.bind = null; o.bind = null; }
    o.playerMeleeUntil = 0;
    o.charging = false;
  }
  // 目前の打ち手へ、手の空いた徒歩の味方を呼ぶ。深手で退く時は三人まで。
  // 退却・行軍・射撃・筋書きの持ち場は守り、既に打ち合う者は取り上げない。
  const dx = first.pos.x - p.pos.x, dz = first.pos.z - p.pos.z;
  // 11/1 実機（iPad の田野）：何もせず立つ本人が、寄せた小勢の二、三人に斬られ続けて倒れた（味方は退く時しか呼ばなかった）。
  //   止まって打ち返さない本人へ敵が寄ったら（8m 内）、退く時と同じく近くの味方を呼んで守らせる。
  const still = Math.hypot(p.vel?.x || 0, p.vel?.z || 0) < 0.3 && !p.atk && !p.swing;
  const retreating = p.hp <= p.maxHp * 0.3 &&
    ((p.vel?.x || 0) * dx + (p.vel?.z || 0) * dz < -0.1 || Math.hypot(dx, dz) > 4.5) ||
    still;
  if (foes.length < 4 && !retreating) return;
  // 体力三割以下で 6m 内に味方がいない時は、遠くの味方も呼ぶ（20m 内の四人まで）。
  let lone = false;
  if (retreating && !((army.playerSupport || 0) > 0)) {
    lone = true;
    for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o !== p && o.alive && o.team === p.team && !o.isStruct && !o.noTarget && o.type !== 'dummy' &&
          Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 6) { lone = false; break; }
    }
  }
  let helpers = 0;
  for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
    if (helpers >= (retreating ? (lone ? 4 : 3) : 2)) break;
    if (o === p || !o.alive || o.team !== p.team || o.isPlayer || o.isStruct || o.noTarget ||
        o.fleeing || o.group?.routed || o.group?.hidden || o.mounted || o.woundOut || o.rearWound ||
        o.downed || o.dropped || o.pinT > army.time || o.stagger > 0 || o.confused > 0 ||
        o.atk || o.swing || o.bind || o.dragging || o.climb || o.perch || o.stdHeld || o.banner ||
        o.type === 'dummy' || o.type === 'porter' || !o.sidearm && (o.type === 'gun' || o.type === 'bow') ||
        !o.group || o.group.interiorHold ||
        o.group.order !== 'attack' && o.group.order !== 'follow' && !(retreating && o.group.order === 'hold') ||
        o.target?.alive && army.distTo(o, o.target) < 4) continue;
    const t = helpers === 1 && second ? second : first;
    if (Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) > (retreating ? (lone ? 20 : 14) : 9) ||
        Math.abs(o.pos.y - t.pos.y) > 1.8 || army.wallBetween(o.pos, -1, t.pos)) continue;
    o.target = t; o.aiT = Math.max(o.aiT || 0, 0.5);
    o.playerHelpUntil = army.time + (retreating ? 2 : 1); o.playerHelpSide = helpers === 0 ? 1 : -1; helpers++;
  }
}

// 当たる瞬間にも三人枠を確かめる。踏み当たりや筋書きの一撃も抜け道にしない。
export function playerMeleeSlot(army, src) {
  // 11/20 K463：同時に斬りかかれる数を三人から四人へ、枠の持ちを 0.9→0.7 秒へ（大軍に囲まれたら傷が重なる）
  // 12/04 youken C2（kaito「攻撃の間を短く、どんどん攻めてくる」）：枠の持ちを 0.7→0.5 秒へ・振り終えた後に枠を握る間も 0.5→0.3 秒（army_think）
  const slots = army._playerHitters || (army._playerHitters = [null, null, null, null]);
  let free = -1;
  for (let i = 0; i < 4; i++) {
    if (slots[i] === src && src.playerHitUntil > army.time) {
      src.playerHitUntil = army.time + 0.5; return true;
    }
    if (!slots[i]?.alive || !(slots[i].playerHitUntil > army.time)) free = i;
  }
  if (free < 0) return false;
  slots[free] = src; src.playerHitUntil = army.time + 0.5;
  return true;
}

// 部位の倍率を掛けた後の実際の傷を記録する。矢玉も近接も二秒で四割まで。
// 六十四枠を使い回し、連打のたびに入れ物を増やさない。
// K1756-60（12/31 雲JP33・文句表 1-7「急に討死する・何にやられたか分からない」の残り＝満ちた命から 20 秒以内の討死）：
//   矢玉の止めは二秒の窓（命の上限の四割）だけで、二秒ごとに四割ずつ入り続ける（三方ヶ原 act 描かず：400.5 秒から十秒で矢玉 5 本・傷 84＝上限 110 の 77%・うち鉄砲は一発 38.5）。
//   ?k0101ya=1 の時だけ、十秒の窓でも矢玉の合わせを命の上限の六割で止める（一発の重さ・二秒の窓・刃は変えない）。既定は切り（難しさの決めなので旗の陰）。紙 docs/specs/k1756_60_yadama_1231.md
const K0101YA = typeof location !== 'undefined' && /[?&]k0101ya=1\b/.test(location.search || '');
export function playerHitLimit(army, p, amount, src, kind, record = true) {
  if (!(amount > 0) || !src || src.isStruct || src.team === p.team) return amount;
  const times = army._playerHitTimes || (army._playerHitTimes = new Float64Array(64));
  const values = army._playerHitValues || (army._playerHitValues = new Float64Array(64));
  let sum = 0, free = -1;
  for (let i = 0; i < 64; i++) {
    if (values[i] > 0 && army.time - times[i] < 2) sum += values[i];
    else if (free < 0) free = i;
  }
  // 刃は一太刀で死の危機まで通す（kaito 11/1 C）。矢玉だけは二秒の上限を残す。
  const missile = kind === 'gun' || kind === 'arrow';
  const cap = kind === 'gun' ? 0.35 : kind === 'arrow' ? 0.25 : 0.75;
  let win = missile ? p.maxHp * (p.hp < p.maxHp * 0.5 ? 0.3 : 0.4) - sum : p.maxHp;
  let mt = null, mv = null, mi = -1;
  if (K0101YA && missile) {   // 十秒の窓（入れ物は戦に一つ・32 席を使い回す。毎コマ作らない）
    mt = army._plMisT || (army._plMisT = new Float64Array(32)); mv = army._plMisV || (army._plMisV = new Float64Array(32));
    let s10 = 0;
    for (let i = 0; i < 32; i++) { if (mv[i] > 0 && army.time - mt[i] < 10) s10 += mv[i]; else if (mi < 0) mi = i; }
    win = Math.min(win, p.maxHp * 0.6 - s10);
  }
  const taken = free < 0 ? 0 : Math.max(0, Math.min(amount, p.maxHp * cap, win));
  if (record && taken > 0) {
    times[free] = army.time; values[free] = taken;
    if (mv) { if (mi >= 0) { mt[mi] = army.time; mv[mi] = taken; } else mv[0] += taken; }   // 席が尽きたら一番目の席へ足す（止めが緩まない向き）
  }
  return taken;
}

// 12/30 K1756-60（文句「急に討死する」18 戦）：満ちた命から 4.6 秒で討たれ（野田福島）、倒れる寸前の合図（battle.js の brink＝命一割八分）が一度も出ない討死があった。
//   傷を渡す最後の一か所で、合図の前に命が尽きる一太刀は命を一割で止め、合図から 2.5 秒は一太刀では尽きない。一太刀で死の危機まで行く重さ（kaito 11/1 C）はそのまま。
//   「難しい」（missile.hard）・二人の時は除く。?k1756q=0 で前
const MAE = !/[?&]k1756q=0(&|$)/.test(globalThis.location?.search || ''), MAE_SEC = 2.5, MAE_HP = 0.18;
export function shiniMae(army, p, amount, hito) {
  const line = p.maxHp * MAE_HP;
  if (!MAE || !(amount > 0) || hito || army.missile?.hard) return amount;
  if (p.hp >= line) {
    if (p.hp - amount < line) p._maeAt = army.time;
    return Math.min(amount, p.hp - p.maxHp * 0.1);
  }
  if (army.time - (p._maeAt ?? -99) >= MAE_SEC) return amount;
  return Math.max(0, Math.min(amount, p.hp - Math.max(1, p.maxHp * 0.02)));
}
