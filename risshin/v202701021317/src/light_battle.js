// 軽い型の戦（K563・12月頭に武田編・上杉編を15戦ずつ出すための型。11/21 クラウド k365-cloud-42）
//   一つの戦を「地形の丘と川・味方の組・段の並び（rest / move / fight / hold）・勝ち負けの言葉」の表だけで書く。
//   段の動き・印・右上の札・bot は今の共通の部品（b_depth.js・bhelp.js・stages.js）をそのまま使う。新しい動きは足さない。
//   使い方：export const u01_fuse = lightBattle({ id: 'u01_fuse', ... })（prototype/src/b_u01_fuse.js を手本に）
import { K1501 } from './k1501_make.js';
import { K1473, k1473Steps, k1473Back, k1473Foe } from './k1473_dan.js';
import { houseDense, hdFoeBorn } from './house_dense.js';
import * as THREE from 'three';
import { allyGroup, enemyGroup, nm, prewarmLooks } from './bhelp.js';
import { flagMaterial } from './units_flags.js';
import { RANKS } from './state.js';
import { KATA_PRE, KATA_AIR } from './kata_1227.js';
import { depthStart, depthTick, depthBot, depthJump, rest, fight, hold, move } from './b_depth.js';
// K717（12/23 kaito2 毎時・島津編 15 戦の描かずの act bot：水俣の「荷駄の道を守る」が三本続けて 60 秒で『持ち場の務めを果たせず』）：厚い戦（S.thick）は守る刻を 95 秒に伸ばすが、
//   戦の側が書いた段の上限（limit 60 など）はそのままなので、要る守り（95 秒の四割五分＝43 秒）が上限 60 秒の内に取れず、着いて守っても負けた（伊達・毛利・上杉・島津の約五十段が同じ形）。
//   上限を書いた段は、伸ばす刻を上限の十秒前までにする（書いた刻より短くはしない）。?k717hold=0 で前
// 12/30 Kaito（天王寺の関所 全214戦・docs/specs/tennoji_166_1230.md の「遠い始まり」の型）：段の敵が段の始まりに戦場の端から歩いて来るので、始めの二分に本人の 100m 内の敵が 15 人に届かない戦がある。
//   その戦の表に preAll: true を書けば、12/15 の共通の部品（b_depth.js の preAll＝後の段の敵を開戦から持ち場に置いて待たせ、段が来たら同じ組を起こす・本物の枠の内だけ）を使う。?k1230pre=0 で前
const K1230PRE_OFF = typeof location !== 'undefined' && /[?&]k1230pre=0(&|$)/.test(location.search);
// 量りの道具だけ（関所の前後の流し）：?k1230pre=1 で表に書いていない軽い型の全戦も preAll・?k1230fmx=<倍> で寄せの倍を替える。既定では読まない
const K1230PRE_ALL = typeof location !== 'undefined' && /[?&]k1230pre=1(&|$)/.test(location.search);
const K1231MIX_LB = typeof location !== 'undefined' && /[?&]k1231mix=1(&|$)/.test(location.search);   // 12/31 K1231MIX（device_tier.js と同じ旗・既定で入）
const K1230FMX = typeof location !== 'undefined' ? +((/[?&]k1230fmx=([0-9.]+)/.exec(location.search) || [])[1] || 0) : 0;
const K717HOLD = !(typeof location !== 'undefined' && /[?&]k717hold=0\b/.test(location.search));
import { dress, uS, uA, uG, uB } from './b_k_help.js';
import { STAGES } from './stages.js';
import { K1848_MIX } from './k1848_mix_nishi.js';   // K1848：西の五家の段の種類
import { bigWrap, autoBig } from './oogassen.js';
import { distToPolyline } from './world.js';
import { idleFarTick } from './idle_far.js';
import { jinName, shijitsuDef } from './shijitsu_jinbutsu.js';

export { uS, uA, uG, uB };
export const busho = (name, o = {}) => ({ type: 'busho', n: 1, o: { name: jinName(name), horse: true, invuln: true, mustLive: true, ...o } });   // 12/31 名の誤り（shijitsu_jinbutsu.js・?jinbutsu=1）

// 丘（[x, z, 半径, 高さ]）を足し合わせた地面。川は低く削る
function heightFn(W) {
  const hills = W.hills || [], river = W.river, rw = (W.riverW || 10) * 0.5 + 6;
  return (x, z) => {
    let h = 0;
    for (const [hx, hz, r, hh] of hills) { const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r); if (d2 < 9) h += hh * Math.exp(-d2); }
    if (river) { const d = distToPolyline(x, z, river); if (d < rw) h -= 1.4 * (1 - d / rw); }
    // 11/26 クラウドす K657②：二本目の川の床（W.carve＝[{pts,w}]）。丘の裾でも川床まで均して、静かな水面（sea の levelAt）が見えるように
    for (const c of W.carve || []) { const d = distToPolyline(x, z, c.pts), cr = c.w + 6; if (d < cr) { const k = 1 - d / cr, s = k * k * (3 - 2 * k); h = h * (1 - s) - 1.4 * s; } }
    if (W.coast) { const cz = W.coast(x); if (z < cz) h = Math.min(h, 0) - Math.min(3.2, (cz - z) * 0.2); }   // H3 厳島：海（coast(x) より北は浜から沖へ下がる）
    return h;
  };
}

// 本人の十八歩内の名の無い敵を、本人へ打ちかかる者が四人（共通の既定）になるまで本人へ向ける（半秒ごと・同じ高さ・塀を挟まない）。
//   元和天下返し（k16PullToPlayer）で効いた形。味方の先手が先に討ち切り、本人の前に相手が残らないのを防ぐ。敵の数と強さは変えない
function pullToPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._lbPullT = (F._lbPullT || 0) - dt) > 0 || F.ending) return;
  F._lbPullT = 0.5;
  const P = rt.player.u;
  if (!P?.alive) return;
  // 崩れた隊の名の無い兵は本人から外して背を向けさせる（act bot「崩れた部隊が、また戦っている」・塩崎と八幡原）。
  let on = 0; const cand = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.isStruct || u.civ || u.noTarget) continue;   // noTarget：調略を待つ備（H3）
    if (u.group?._k1226az) continue;   // 12/26 ⑫の卅：歩いて退く組は本人へ呼び戻さない（小豆坂 b_i02 の azNoku）
    if (u.group?.routed && !u.name && !u.isTaisho) { if (u.target === P) u.target = null; u.fleeing = true; continue; }
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d > 18 || Math.abs((u.pos.y || 0) - (P.pos.y || 0)) > 4) continue;   // 山の裾の受け（生野山）で上から来る敵を外さない
    if (u.target === P) { on++; continue; }
    if (!u.name && u.type !== 'gun' && u.type !== 'bow') cand.push([d, u]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, u] of cand) {
    if (on >= 4) break;   // 同時に打ってくる敵は共通の既定（player_pressure.js の playerAtkMax・四人）に合わせる（kaito の決め・11/21 司令塔）
    if (rt.army.wallBetween?.(u.pos, u.team, P.pos)) continue;
    u.target = P; u.aiT = 1.5; u.moveTo = null; on++;
  }
}

// 済んだ段の残りの敵の組を休ませる（12/04 クラウド F16・1.11 重さ・e09 松川の終盤）。
//   段が上限の秒（limit）で明けると、その段の敵の残りは崩れず「攻め」のまま戦の終わりまで立ち続ける（routAll は士気を0にするだけ・K645①）。
//   松川は 300 秒に明けた「福島城の外の陣」の三組 28 人が、本人から 180〜290m 先で的も無いまま最後（820 秒）まで本物の兵として数えられ、
//   終盤は敵 94〜119 人のうち三〜四割がこうした遠い残りだった（描かずの通し・docs/status/k111_e09_f16.md）。
//   今の段の組でなく・崩れておらず・本人から 120m より遠く・70m 内に相手がおらず・誰も的も刃も持たない組は、その場で「持ち場」に替えて
//   共通の休み（idle_far.js：携帯は体を場から外し遠景の束で同じ姿に描く・計算を休む）に渡す。数も強さも変えない。
//   本人が 100m 内へ寄る・相手が 60m 内へ来る・段の組に戻る・戦が終わる時は 0.5 秒で元の「攻め」と元の持ち場に戻す。?lbrest=0 で前の通り
const FARSPAWN = typeof location === 'undefined' || !/[?&]farspawn=0(&|$)/.test(location.search);
const LB_REST_OFF = typeof location !== 'undefined' && /[?&]lbrest=0\b/.test(location.search);
const fcSeen = new WeakMap();   // 両軍の数：一度立った兵の控え（倒れた数を数える。戦の flags には入れない）
// 12/25 K1325：数の控え（倒れた数・段の進み）は flags に素の数で置く＝途中の保存に入り「途中から続ける」で始めの数へ戻らない。?ninzu2=0 で前
const NINZU2 = !(typeof location !== 'undefined' && /[?&]ninzu2=0\b/.test(location.search));
const ninNum = (v) => (Number.isFinite(v) && v > 0 ? v : 0);   // 古い控え・壊れた値（NaN・負・字）は 0
function restLeftover(rt, dt) {
  const F = rt.flags;
  if (LB_REST_OFF || F._fj || (F._lbRestT = (F._lbRestT || 0) - dt) > 0) return;
  F._lbRestT = 0.5;
  const D = F.dp, P = rt.player?.u, A = rt.army;
  if (!D || !P || !A) return;
  const cur = D.cur?.groups || [], seen = F._lbSeen || (F._lbSeen = new Set());
  const wake = (g) => { const r = g._lbRest; g._lbRest = null; if (g.order === 'hold') { g.order = 'attack'; if (r.anchor) g.anchor = r.anchor; } };
  for (let i = 0; i < cur.length; i++) { const g = cur[i]; if (g && g.team !== P.team && g.units) { seen.add(g); if (g._lbRest) wake(g); } }
  const stop = !!(F.ending || rt.over || !P.alive);
  let n = 0;
  for (const g of seen) {
    if (!g.count) { if (g._lbRest) wake(g); seen.delete(g); continue; }
    if (cur.includes(g)) continue;
    const c = g.center(); if (!c) continue;
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (g._lbRest) {
      if (stop || g.routed || g.order !== 'hold' || d < 100 || A.foeNear(g, 60)) wake(g); else n++;
      continue;
    }
    if (stop || g.routed || g.order !== 'attack' || d <= 120 || g.noAI || g.keepMoveOrder || g.focus || g.marching || g.hidden || g.ambush || g._k712Walk) continue;
    let busy = false;
    for (let i = 0; i < g.units.length; i++) { const u = g.units[i]; if (u.alive && !u.gone && (u.target?.alive || u.atk || u.swing || u.fleeing || u.moveTo)) { busy = true; break; } }
    if (busy) continue;
    const keep = g.anchor;
    g.anchor = { x: c.x, z: c.z };
    if (A.foeNear(g, 70)) { g.anchor = keep; continue; }
    g._lbRest = { anchor: keep }; g.order = 'hold'; n++;
  }
  F.lbRest = n;
  if (n || F._lbRestOn) { F._lbRestOn = n > 0; F._kykT = 0; idleFarTick(rt, { only: (g) => !!g._lbRest }); }
}

// 受けの段の厚み（13・08 の気づき：受けの段で本人の討ち取りが少なく、戦が150〜240秒で終わった）。
//   受けの段には、最後の寄せの三十秒後に「三の手」（一の手と同じ数）を本人の持ち場のすぐ前から足す。受けの段は95秒より短くしない。
//   戦の表に thick: true と書いた戦だけ（u01〜u08）。u09〜u15 は段ごとに自分で厚みを書いてあるので二重に掛けない（11/21 合わせた後の act で討ち取り2〜3に落ちた）
//   後詰の無い激突の段には、四十五秒目に一の手の六割の新手を足す（thin: true の段は足さない）。継ぎ足し（refill）は使わない
// 12/12 F41（e09 松川で本庄繁長が二人）：三の手・新手は一の手の並びをそのまま写すので、一の手に名のある将（busho の名）が居ると、
//   同じ将が二人目として出ていた（e09：段の 45 秒後の「上杉の本隊の新手」に本庄繁長）。写す並びの名のある将に印（dupCopy）を付け、
//   姿・供回り・強さは前と同じのまま、頭上の名札と討ち取りの記録にだけ出さない（units.js addUnit の終わりの dupOf）。?apx nof41dup で前
function unnamedCopy(list) {
  if (!Array.isArray(list)) return list;
  return list.map((u) => (u && u.type === 'busho' && u.o?.name ? { ...u, o: { ...u.o, dupCopy: true } } : u));
}
function thickWaves(s) {
  const W = (s.waves || []).slice();
  if (s.thin || !W.length) return W;
  const last = W.reduce((a, w) => Math.max(a, w.t || 0), 0), f0 = W[0].foes?.[0];
  if (!f0) return W;
  W.push({ t: last + 30, say: ['組頭', 'まだ来る！　持ち場を離れるな！'],
    foes: [{ ...f0, list: unnamedCopy(f0.list), name: f0.name.replace(/(の)?(一の手|新手|二の手)?$/, '') + 'の三の手', from: { x: s.at.x + 6, z: s.at.z + 26 } }] });
  return W;
}
function thickLater(s) {
  const f0 = s.foes[0], list = f0.list.map((u) => (u.n > 2 ? { ...u, n: Math.max(2, Math.round(u.n * 0.6)) } : u));
  return { t: 45, say: ['組頭', '新手が来るぞ！　構えよ！'], foes: () => [{ ...f0, name: f0.name + 'の新手', list: unnamedCopy(list), from: { x: s.at.x - 18, z: s.at.z + 20 } }] };
}

// H3 毛利家編（11/24 Sanae・docs/house_mori.md ①）：「調略の糸」。敵の備の一つ（S.turncoats）は戦の始めから陣に立ったまま動かない。
//   chouryaku の段に入ると、本人からその備へ細い光の糸が伸びる（字は出さない）。本人が備の所まで密書を届け切ると、備は旗の縁が赤→藍に変わり、
//   味方として敵を向く（以後の段で味方の組と一緒に出る）。届ける前に段の時が切れると、備は敵のまま打ちかかる（戦は続く・負けではない）
function turncoatSpawn(rt, S) {
  const F = rt.flags;
  F.turn = {};
  for (const t of S.turncoats || []) {
    const g = enemyGroup(rt, { name: t.name, flag: S.foeLook?.flag, anchor: { ...t.at }, facing: t.face || 0, fixed: true, noAI: true, aggro: 0, noRout: true, order: 'hold', fullStrength: true },
      dress(t.list, S.foeLook || {}));
    for (const u of g.units) { u.invuln = true; u.noTarget = true; }
    F.turn[t.key] = { g, at: t.at, state: 'wait' };
    // 寝返った時の藍の縁の布を先に作っておく（布の仕上げは後のコマへ回るので、寝返ったその時に赤のまま見えないように）
    for (const k of new Set([S.foeLook?.flag, ...t.list.map((x) => x.o?.standard)].filter(Boolean))) flagMaterial(k, 0, 'ally');
  }
}
function turncoatEnd(rt, S, key, arrived) {
  const F = rt.flags, T = F.turn?.[key];
  if (!T || T.state !== 'wait') return;
  threadHide(rt);
  const g = T.g;
  g.noAI = false; g.fixed = false; g.noRout = false;
  if (arrived) {
    T.state = 'ally';
    g.team = 0; g.aggro = 18; g.seekRange = 24; g.order = 'hold'; g.noRout = true; g.dmgMult = S.allyDmg ?? 0.4;
    const kind = S.foeLook?.flag;
    for (const u of g.units) {
      u.team = 0; u.noTarget = false; u.invuln = false; u.target = null; u.aiT = 0;
      if (u.flag && (u.look?.flag || kind)) { const m = flagMaterial(u.look?.flag || kind, 0, 'ally'); u.flag.material = m; u.flagMat = m; }
      if (u.standardFlag && u.look?.standard) { const m = flagMaterial(u.look.standard, 0, 'ally'); u.standardFlag.material = m; u.standardFlagMat = m; }   // 幟持ちの大きな幟も藍の縁へ
    }
    for (const u of rt.army.units) if (u.target?.team === u.team) { u.target = null; u.aiT = 0; }
    (F.allies || (F.allies = [])).push(g);
  } else {
    T.state = 'foe';
    g.aggro = 18; g.seekRange = 24;
    for (const u of g.units) { u.invuln = false; u.noTarget = false; u.aiT = 0; }
  }
}
// 糸：本人の胸から備の頭上へ、垂れた弧の細い光。一本の線を使い回す（毎コマ new しない）
function threadTick(rt, S, dt) {
  const F = rt.flags, D = F.dp;
  if (!D?.on || F.ending) return threadHide(rt);
  const s = S.steps[D.i];
  const T = s?.kind === 'chouryaku' && F.turn?.[s.target];
  if (!T || T.state !== 'wait') return threadHide(rt);
  let L = F._thread;
  if (!L) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
    L = F._thread = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    L.frustumCulled = false; L.renderOrder = 5;
    rt.scene.add(L);
  }
  L.visible = true;
  const P = rt.player.u.pos, c = T.g.center?.() || T.at, W = rt.world;
  const ay = (P.y || W.heightAt(P.x, P.z)) + 1.5, by = W.heightAt(c.x, c.z) + 3.2;
  const d = Math.hypot(c.x - P.x, c.z - P.z), sag = Math.min(4, d * 0.06);
  const a = L.geometry.attributes.position;
  for (let i = 0; i < 25; i++) { const k = i / 24; a.setXYZ(i, P.x + (c.x - P.x) * k, ay + (by - ay) * k - sag * 4 * k * (1 - k), P.z + (c.z - P.z) * k); }
  a.needsUpdate = true;
  F._threadT = (F._threadT || 0) + dt;
  L.material.opacity = 0.55 + 0.35 * Math.sin(F._threadT * 3);
}
function threadHide(rt) { const L = rt.flags._thread; if (L) L.visible = false; }
// 段が一つ済むごとに本人の命を三割戻す（息を継ぐ）。本人の側の直し（敵は変えない）。11/21 上杉編の章の通しで、受けの段を続けて受けた後半に
//   傷が積もって倒れる戦が毎回一つ出た（本庄 255秒・新発田 106秒・長谷堂 217秒）。S.noBreath で外せる
function breath(rt) {
  const P = rt.player?.u;
  if (!P?.alive || rt.flags.lbNoBreath) return;
  P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.3);
}

// 12/11 クラウド K386（kaito 11/20「携帯で何千人対何千人が本当に出る事が一番大事」）：軽い型の戦（上杉・武田・伊達・島津・毛利・北条・今川・長宗我部の編）は
//   iPhone 見なしの数えで、味方の本物が百人ほどに敵の本物が中ほど七〜二十七人（臼井城 六十秒 17・百八十秒 33）と薄かった。
//   段の敵・後詰・受けの波・伏せの兵の数（三人より多い組の兵。名のある将はそのまま）を一・七倍にし、敵の一撃はその分だけ軽くする。戦ごとの S.foeMul で変えられる・?k386=0 で前
const K1848_OFF = typeof location !== 'undefined' && /[?&]k1848=0/.test(location.search);
const K1756OD_OFF = typeof location !== 'undefined' && /[?&]k1756od=0(&|$)/.test(location.search);
// 12/30 クラウド m1（K1756）：段の敵は dmg（foeDmg ÷ foeMul）で本人への一撃を軽くしてあるのに、布陣図・家の編の濃さ・遠くの備から来た敵の隊は倍が付かず（1 のまま）、
//   同じ役の兵の三倍ほどで本人に当たっていた（西の五戦の倒れの傷の三分の一）。倍の決まっていない敵の隊だけ、本人への倍を段の敵に揃える。
//   兵の数・命・兵どうしの刃は触らない。?k1756od=0 で前
function evenFoeDmg(rt, dt, m) {
  const F = rt.flags; if (K1756OD_OFF || !(m < 1) || (F._odT = (F._odT || 0) - dt) > 0) return;
  F._odT = 0.5;
  for (const g of rt.army.groups) if (g.team === 1 && g.dmgMult === 1 && g.dmgMultPlayer == null) g.dmgMultPlayer = m;
}
// 1/01 クラウド討0の係（kaito 12/06「任務は本人がやらないと進まない」）：討つ段が、本人の一撃も無いまま近くに立っていた秒（nearT）だけで済んだ
//   （上杉 生野山「北条の鉄砲を払え」：本人の当たり0・討0で済）。軽い戦の討つ段すべてに b_depth.js の「本人の手」を当てる
//   （当てる・射る・手の届く敵が居なければ刃を振る、のどれかで満たすので詰まらない）。?k0101te=0 で前
const K0101TE = !/[?&]k0101te=0(&|$)/.test(globalThis.location?.search || '');
const K386_OFF = typeof location !== 'undefined' && /[?&]k386=0/.test(location.search);
// K1325（12/25）：続けた直後は F.step が 0 のまま（保存の step は戻さない決まり・戦の出来事が読む）なので、右上の段を読む所だけは
//   「今の段より前の rest でない段の数」とも比べる。続きでない時は F.step そのもの。?ninzu2=0 で前
function doneSteps(rt, steps) {
  let n = rt.flags.step || 0;
  if (!NINZU2 || !rt.resumedFrom) return n;
  const i = rt.flags.dp?.i ?? 0;
  for (let j = 0, k = 0; j < i && j < steps.length; j++) if (steps[j].kind !== 'rest' && ++k > n) n = k;
  return n;
}
export function lightBattle(S) {
  S = shijitsuDef(S);   // 12/31 史実の照らしの字の直し（shijitsu_jinbutsu.js・?jinbutsu=1 の時だけ）
  S = k1473Steps(S);   // K1473：段を道なりの順に（書いた戦だけ・?try=1 の裏）
  S = autoBig(S);   // 12/16 大合戦の段（oogassen.js・docs/status/big_battle_1216.md の戦だけ・?oog=0 で前）
  S = houseDense(S);   // 12/14 家の編を濃く（house_dense.js：表のある戦だけ両軍の名のある備・本陣・脇の掛け合いを足す・?hd=0 で前）
  const FM = K386_OFF ? 1 : K1230FMX || (S.foeMul ?? (K1231MIX_LB && !S.noMix ? 2.4 : 1.7));
  const thk = (L) => (FM === 1 || !Array.isArray(L) ? L : L.map((f) => (Array.isArray(f?.list) ? { ...f, list: f.list.map((u) => (u && u.type !== 'busho' && u.n >= 3 ? { ...u, n: Math.round(u.n * FM) } : u)) } : f)));
  const GOALS = S.steps.filter((s) => s.kind !== 'rest').map((s) => s.obj);
  STAGES[S.id] = GOALS.map((t, i) => (i ? [t, (rt) => doneSteps(rt, S.steps) >= i] : [t]));   // 段の札（任務の一覧）。i 段済めば次の行
  const height = heightFn(S.world || {});
  const foeLook = S.foeLook || {}, allyLook = S.allyLook || {};
  const ctxOf = (rt) => ({
    faction: S.sides.b.faction, flag: foeLook.flag, armor: foeLook.armor, look: (list) => dress(list, foeLook),
    dmg: (S.foeDmg ?? 0.6) / FM, scale: 1, backing: false, fixedSpawn: true,
    ...((KATA_PRE || ((S.preAll || K1230PRE_ALL) && !K1230PRE_OFF)) && !S.noPre ? { preAll: true } : {}),   // 12/30 Kaito（天王寺の関所・遠い始まりの型）：S.preAll を書いた戦は旗なしでも段の敵を開戦から持ち場に立たせる（?k1230pre=0 で前）
      // 12/28 戦の型③（?kata1227=1&kata1227pre=1 の時だけ・kata_1227.js）：段の敵を開戦から持ち場に立たせる（b_depth.js の preAll）
    // 12/17 kaito（if02 の写真 spawn_1216_186「兵の湧き方」）：S.farSpawn を書いた戦は、段の寄せの出所が本人の 120m 内なら、出所の向こうの 120m 先の
    //   見えない所に立て、出所を通って段の場所へまとまって押し寄せる（b_depth.js の k712Far）。目の前に湧かない。?farspawn=0 で前
    ...(S.farSpawn && FARSPAWN ? { k712Far: S.farSpawn } : {}),   // K386：数を増やした分だけ一撃を軽くし、難しさは据え置く（花沢城 act bot が一・七倍だけだと達成→倒れた）
    ...(K1473 && S.k1473 ? { k1473: S.k1473, botFoeAllowed: k1473Foe } : {}),
    ...(S.foeBorn ? { foeBorn: S.foeBorn } : K1473 && S.k1473 ? { foeBorn: hdFoeBorn } : {}),   // 12/21 P43：段の寄せの立て所を戦が選ぶ（house_dense.js の hdFoeBorn・画面に見える所・本人の 45m 内に湧かせない）。書かない戦は今まで通り
    ...(S.leave89 ? { leave89: true } : {}),   // 12/30 kyou6：済んだ段の敵の残りを退かせる（b_depth.js・k1473Leave）。書いた戦だけ
    ...(S.restHp ? { restHp: S.restHp } : {}),   // K652②（11/25 Sanae）：段の途中の立て直し（heal のある rest）で命をこの割合まで戻す（b_depth.js rest）。書かない戦は今まで通り
    ...(S.botTreatAt != null ? { botTreatAt: S.botTreatAt } : {}),   // 12/08 K823：bot が手当てに下がる命の割合（b_depth.js depthBot0・既定 0.5）。書いた戦だけ
    // 11/21 cloud-41（武田編・08 の野田城でも討ち取り0〜5）：段の始めに sendFriends が味方の組を全部攻めに出し、本人より先に敵を討ち切っていた。
    //   S.friendsSend（数）を書いた戦は、本人に近い順にその数の組だけを出す（書かない戦は今まで通り全部）
    friends: () => {
      const L = (rt.flags.allies || []).filter((g) => g && g.count && !g.routed && !g.lbStay);   // 11/28 クラウド 八王子の持ち主：stay の組（持ち場の守り）は攻めに出さない
      if (!(S.friendsSend >= 0) || rt.flags._big) return L;   // 12/16 大合戦の段（oogassen.js）の間は味方の組を全部出す
      const P = rt.player?.u?.pos; if (!P) return L.slice(0, S.friendsSend);
      return L.map((g) => { const c = g.center(); return [c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9, g]; }).sort((a, b) => a[0] - b[0]).slice(0, S.friendsSend).map((q) => q[1]);
    },
  });
  // 段の表 → 共通の段の形。fight と hold と move を数えて F.step を進める（右上の札の行と同じ番号）
  const stepsOf = (rt) => {
    const F = rt.flags; let k = 0;
    return S.steps.map((s) => {
      const say = (s.say || []).map(([w, t, d]) => [w === '本人' ? (r) => nm(r) : w, t, d]);
      // 12/30 v4（下田：後半の段で味方の三備 46 人が 2 人まで減り、本人が独りで 15〜34 人と当たって倒れ・時切れ）：息入れの段に allyBack を書いた戦だけ、
      //   減った味方の備を元の人数の allyBack 割まで足す（名のある将は足さない・同じ装い・一コマ二人ずつ・見える所なら端から歩いて来る＝spawn_hide の 'rest' の道）。書かない戦は前のまま
      if (s.kind === 'rest' && s.allyBack) { const fn0 = s.fn; s = { ...s, fn: (r) => { if (fn0) fn0(r); try { (S.allies || []).forEach((a, i) => { const g = F.allies?.[i]; if (!g || g.routed || !g.units) return;
        const full = (a.list || []).reduce((n, q) => n + (q.type === 'busho' || q.o?.name ? 0 : q.n || 0), 0), miss = Math.round(full * s.allyBack) - g.count;
        if (miss >= 2) { g._swapIn = 'rest'; const a0 = g.anchor, fr = s.allyBackFrom; if (fr) g.anchor = { x: fr.x, z: fr.z };   // allyBackFrom：足す兵の立つ所（本人の後ろの遠い道）。そろったら芯を元へ戻し、歩いて追い付く
          rt.army.queueSpawn(g, dress([{ type: 'ashigaru', n: miss }], allyLook), () => { if (fr && g.anchor && g.anchor.x === fr.x && g.anchor.z === fr.z) g.anchor = a0; }); } }); } catch (e) { /* 足せない時は前のまま */ } } }; }
      if (s.kind === 'rest') return rest({ dur: s.dur || 12, heal: s.heal ?? 0.35, say, banner: s.banner, ...(s.fn ? { fn: (r) => s.fn(r) } : {}) });   // fn：場面の段で人を動かす（K652 e06 小田原の拝謁・書いた戦だけ）
      const n = ++k, done = () => { F.step = n; breath(rt); };
      const foes = () => thk(s.foes || []).map((f) => ({ mass: 100, ...f, list: f.list }));
      const later = (s.later || []).map((w) => ({ ...w, foes: () => thk(w.foes) }));
      if (s.kind === 'chouryaku') { const T0 = (S.turncoats || []).find((t) => t.key === s.target) || {}; return move({ to: s.at || T0.at, label: s.label, obj: s.obj, r: s.r || 9, say, max: s.max || 90,
        onEnd: (r, m, arrived) => { done(); turncoatEnd(rt, S, s.target, arrived);
          const L = arrived ? s.turnSay : s.failSay; if (L) rt.after(0.6, () => rt.say(L[0], L[1], L[2] || 3.4));
          if (arrived && s.reward) rt.award((t) => t.side.push(s.reward), s.reward); } }); }
      if (s.kind === 'move') return move({ to: s.at, label: s.label, obj: s.obj, r: s.r || 10, say, max: s.max || 120, ambush: s.ambush && { ...s.ambush, foes: () => thk(s.ambush.foes) }, onEnd: done });
      // K652②（11/25 Sanae・上杉編）：S.stepLimit を書いた戦は、上限を書いていない fight・hold の段をその秒で次へ進める（段を足して10分前後にした時、
      //   bot が逃げ回る鉄砲や遠い残りの敵を追って一つの段が四百秒まで延び、戦が十五分を超えた）。書かない戦は今まで通り
      if (S.stepLimit && s.limit == null && (s.kind === 'fight' || s.kind === 'hold')) s = { ...s, limit: S.stepLimit };
      if (s.kind === 'hold' && s.big) return bigWrap(hold({ at: s.at, label: s.label, obj: s.obj, r: s.r || 22, dur: s.dur || 140, say, title: s.title, sub: s.sub, waves: (s.waves || []).map((w) => ({ ...w, foes: () => w.foes })), noRefill: true, fromArrival: true, reward: s.reward, ...(s.limit != null ? { limit: s.limit } : {}), onEnd: done }), s, { flag: allyLook.flag, dress: (L) => dress(L, allyLook) });   // 12/16 大合戦の段（oogassen.js）
      // K1848（同じ「討て」の段が三つ続く所）：asHold（秒）を書いた fight の段は、同じ敵の寄せを受け止める段にする。敵の表は変えない・?k1848=0 で前
      const sec = s.asHold ?? K1848_MIX[S.id]?.[s.obj];   // 秒（段か k1848_mix_nishi.js の表）
      if (s.kind === 'fight' && sec && !K1848_OFF) return hold({ at: s.at, label: s.label, obj: s.obj, r: s.r || 16, dur: sec, say, title: s.title, sub: s.sub, waves: [{ t: 0, foes }, ...later], noRefill: true, fromArrival: true, reward: s.reward, ...(s.limit != null ? { limit: s.limit } : {}), onEnd: done });
      if (s.kind === 'hold') return hold({ at: s.at, label: s.label, obj: s.obj, r: s.r || 16, dur: S.thick ? Math.max(s.dur || 75, K717HOLD && s.limit != null ? Math.min(95, s.limit - 10) : 95) : s.dur || 75, say, title: s.title, sub: s.sub, waves: (S.thick ? thickWaves(s) : s.waves || []).map((w) => ({ ...w, foes: () => thk(w.foes) })), noRefill: true, fromArrival: true, reward: s.reward, ...(s.limit != null ? { limit: s.limit } : {}), onEnd: done });   // fromArrival：寄せを持ち場に着いてから数える（K652 b_depth.js）。limit：倒れない将のいる受けの段の上限の秒（K652② 11/25 川中島の本陣が428秒延びた）。寄せた敵が尽きたら次へ（共通の継ぎ足しで本人の討ち取りを待つと、犀川の受けの段が377秒に延びた）
      if (S.thick && !s.later && !s.thin && s.foes?.length) { const tl = thickLater(s); later.push({ ...tl, foes: () => thk(tl.foes()) }); }
      return Object.assign(fight({ at: s.at, obj: s.obj, title: s.title, sub: s.sub, say, foes, later, max: s.max || 150, ...(s.limit != null ? { limit: s.limit } : {}), ...(s.timeoutWin ? { timeoutWin: true } : {}), ...(s.via ? { via: s.via } : {}), noRefill: true, fromArrival: true, reward: s.reward, onEnd: done }), s.need89 ? { need89: s.need89 } : null, K0101TE ? { needHand: 'light' } : null);   // limit：段の上限の秒（11/21 cloud-41・倒れない大将の段が七分まで延びた。渡していなかった）／timeoutWin：刻が来たら残りは退いて済み（12/03 クラウドわ K582 鳥居峠）
    });
  };
  const def = {
    spawn: { x: S.spawn.x, z: S.spawn.z, heading: S.spawn.heading || 0 },
    ...(S.noMarch ? { marchIn: false } : {}),   // H3 厳島：浜に上がった所から始める（共通の行軍の入りが後ろ＝海へ道を引くので使わない）
    noReserve: true, noFrontFill: true, frontlineDensity: false, noTaishoRaid: true,
    ...(S.fujinWarm ? { fujinWarm: S.fujinWarm } : {}),   // 12/14 クラウドか：表の大将を支度で温める（house_dense.js が家の編に 2 を付ける・battle.js warmNamedLater）
    lightSteps: S.steps,   // 12/07 布陣図：開戦の前に敵がまだ出ていない戦も、段の敵の出所を駒で見せる（intro_map.js）
    stageGoalsOnly: true, goalsAllRows: true, keepTaskPanel: true, goalSignTriangle: true,
    missions: GOALS,
    missionOf(rt) { return Math.max(0, Math.min(GOALS.length - 1, doneSteps(rt, S.steps))); },
    playerTaken: (S.playerTaken ?? 0.6) / (K386_OFF ? 1 : K1230FMX || (S.foeMul ?? (K1231MIX_LB && !S.noMix ? 2.4 : 1.7))),   // K386：敵の数を増やした分、本人の受ける傷も軽くする（難しさは据え置き）
    minutes: S.minutes || 6,
    introText: () => S.intro,
    date: () => S.date,
    sides: S.sides,
    history: S.history,
    world: {
      noFake: true, seed: S.world?.seed || 1, time: S.world?.time || 'day', fogFar: S.world?.fogFar || 420, clearAirFar: S.world?.fogFar || 420,
      ...(KATA_AIR ? { clearAir: true, clearAirFar: 140 } : {}),   // 1/2 戦の型 照らし二十一：霧の端だけ手本の戦と同じ 140m へ（?kata1227air=1 の陰・既定は前と同じ）
      height, autumn: S.world?.autumn, winter: S.world?.winter,
      ...(S.world?.tint ? { tint: S.world.tint } : {}),   // H3 厳島（11/24）：海と浜の色（小田原の海と同じ手）
      // 11/21 K365 クラウド34（docs/weather_takeda_uesugi.md）：史実の天気を軽い型の戦でも書けるように。書かない戦は前と同じ
      ...Object.fromEntries(['snow', 'overcast', 'wetStart', 'mist', 'marchMist', 'marchMistFar', 'sunRiseRate', 'sunDriftRate', 'lightning'].filter((k) => S.world?.[k] !== undefined).map((k) => [k, S.world[k]])),
      ...(S.world?.sky || {}),   // 天気（docs/weather_takeda_uesugi.md の def の値：mist・overcast・snow・marchMist など）
      streams: (S.world?.river ? [{ pts: S.world.river, w: S.world.riverW || 10, depth: S.world.riverDepth ?? 0.6 }] : []).concat(S.world?.sea || []),   // sea：静かな広い水面（厳島の海）
      waterSlow: true,
      // 11/21 cloud-19（K563 武田編の地形・標高の asset が来るまで）：戦ごとの森（groves）と道（paths）を手書きで足せるように。書かない戦は前と同じ
      ...(S.world?.groves ? { groves: S.world.groves } : {}), ...(S.world?.paths ? { paths: S.world.paths } : {}),
      ...(S.world?.paddy ? { paddy: S.world.paddy } : {}),
      // 12/08 クラウドさ K834：広げた戦（field_wide.js）が書く地面の広さ（groundHalf）と動ける広さ（moveLim）を渡す。前は渡しておらず、倍にした奥の持ち場が地面（180）と動ける所（176）の外に出ていた（?k824=0 で書いた値も前の 180/176 のまま＝W=1 の時は各戦が書かない）
      ...(S.world?.groundHalf ? { groundHalf: S.world.groundHalf } : {}), ...(S.world?.moveLim ? { moveLim: S.world.moveLim } : {}),   // H3 長宗我部（11/24 Sanae）：一領具足の田（畦に囲まれた一段低い面・world.js def.paddy）
      trees: S.world?.trees ?? 500, tufts: S.world?.tufts ?? 1800,
      treeDensity: (x, z) => ((S.world?.river && distToPolyline(x, z, S.world.river) < 18) || (S.world?.carve || []).some((c) => distToPolyline(x, z, c.pts) < c.w + 8) ? 0 : height(x, z) > 6 ? 1.4 : 0.15),
      clear: (x, z) => Math.hypot(x - S.spawn.x, z - S.spawn.z) < 20 || S.steps.some((s) => s.at && Math.hypot(x - s.at.x, z - s.at.z) < 26)
        || (S.world?.clearAt || []).some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r),   // 11/26 クラウドす：城の丘など木を生やさない所 [x,z,半径]
    },
    // K711（kaito 11/26「布陣図ちゃんとできてるか全戦確認。川中島は敵が写ってない」）：軽い型の戦は敵が段ごとに湧くので、開戦の大きな地図に敵の駒が一つも無かった。
    //   まだ湧いていない段の敵の備（foes・waves・later の from）を、布陣の予定として大きな地図に薄い駒で出す（伏兵 ambush は出さない・終わった段は出さない・
    //   一度でも本物が戦場に出た名は出さない）。物は作らず、置き場を読むだけ（hud_map.js が描く）
    ...(S.calm ? { calmStage: () => true } : {}),
    // 12/24 クラウドし（K718 伊達 e06 小田原・e08 朝鮮出兵＝戦わない場面）：締めの札が「合戦に勝利／敵を退けた」と出ていた（敵は一人も居ない）→場面の締めの見出しと手柄の言葉で出す。?k718calmv=0 で前
    ...(S.calm && !(typeof location !== 'undefined' && /[?&]k718calmv=0\b/.test(location.search)) ? { victoryTitle: S.win?.banner, victoryCaption: S.win?.award } : {}),   // K711③：敵のいない「場面」の戦（伊達の小田原参陣・朝鮮出兵の行列など S.calm）は静かな段＝大きな地図に敵の駒が無くてよい
    mapPlan(rt) {
      const F = rt.flags, seen = F._mpSeen || (F._mpSeen = new Set()), out = [];
      for (const g of rt.army?.groups || []) if (g.team !== 0 && g.count && g.name) seen.add(g.name);
      // K711②（12/05 クラウド）：味方の備の中・本人のそば（12m 内）に湧く段の敵（追手・陣へ斬り込む手・回り込み）は、開戦の布陣図で味方の陣の中に赤い駒が
      //   重なって見えた（伊達の人取橋・長谷堂・白石、武田の三増峠・野田・鳥居峠・天目山ほか。四家の撮り 60戦で 23 駒）。その段で本物の兵として出るので予定の駒は出さない
      const P0 = rt.player?.u?.pos, camp = (rt.army?.groups || []).filter((g) => g.team === 0 && g.count > 2).map((g) => g.center());
      const inCamp = (p) => (P0 && Math.hypot(P0.x - p.x, P0.z - p.z) < 12) || camp.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 12);
      let n = 0;
      const done = doneSteps(rt, S.steps);
      for (const s of S.steps) {
        if (s.kind === 'rest') continue;
        n++; if (n <= done) continue;
        const at = s.at || S.spawn;
        const L = [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || []), ...(s.later || []).flatMap((w) => w.foes || [])];
        for (const f of L) {
          const p = f.from; if (!p || f.noMap || !(typeof p.x === 'number') || !(typeof p.z === 'number') || seen.has(f.name)) continue;   // noMap：陣の内へ斬り込む・回り込む段の湧き所（K711② 12/01 クラウドし：開戦の布陣図に味方の陣の中の敵を出さない）
          if (inCamp(p) || out.some((o) => o.name === f.name || Math.hypot(o.x - p.x, o.z - p.z) < 9)) continue;
          out.push({ name: f.name, x: p.x, z: p.z, facing: Math.atan2(at.x - p.x, at.z - p.z) });
        }
      }
      return out;
    },
    checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
    // K1501：途中の段から続けると段の数（F.step）が0のままで、結果の札が前の任務を「0件」と数えた。飛ばした任務の数に合わせる
    resumeSteps: S.steps.map((_, i) => [i + 1, function (rt) { if (K1501) rt.flags.step = Math.max(rt.flags.step || 0, S.steps.slice(0, i + 1).filter((s) => s.kind !== 'rest').length); depthJump(rt, i + 1); }]),
    ...(K1473 && S.k1473 ? { botRetreatWay: k1473Back, k780Lord: () => true } : {}),
    setup(rt) {
      const F = rt.flags;
      if (K1231MIX_LB && !S.noMix && rt.army) rt.army._k1231mix = true;   // 12/31 K1231MIX：席の配り直しを軽い型の戦に（units.js・k1433_seki.js）
      F.step = 0; F.ending = false; F.lbNoBreath = !!S.noBreath;
      if (S.world?.rain && rt.world.setRainTarget) { rt.world.setRainTarget(S.world.rain); rt.world.rainLevel = S.world.rain; }   // 雨の戦は始めから降らせる（0〜1）
      // K711②（12/01 クラウドし）：face を書いていない味方の備は、最初に敵が来る所（戦の段の一つ目の敵の湧き所の中ほど）を向く。
      //   前は 0（＋z）で、武田編の川中島・箕輪・三増峠・蒲原・花沢・二俣・高天神（一）・鳥居峠の備が敵に背を向けて並び、大きな地図の駒も後ろを向いていた
      const foe0 = (() => { for (const s of S.steps) { if (s.kind === 'rest') continue; const L = [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || [])].map((f) => f.from).filter((p) => p && typeof p.x === 'number'); if (L.length) return { x: L.reduce((t, p) => t + p.x, 0) / L.length, z: L.reduce((t, p) => t + p.z, 0) / L.length }; } return null; })();
      //   一つ目の敵が無い・備の真上の時だけ本人の向き（spawn.heading）
      //   allyFace0：一つ目の敵が退き口の先や遠い戦場から来る戦（薩摩の退き口・南宮山・長谷堂）は前のまま 0
      const faceOf = (a) => a.face ?? (S.allyFace0 ? 0 : (foe0 && Math.hypot(foe0.x - a.at.x, foe0.z - a.at.z) > 4 ? Math.atan2(foe0.x - a.at.x, foe0.z - a.at.z) : S.spawn.heading || 0));
      F.allies = (S.allies || []).map((a) => allyGroup(rt, { name: a.name, flag: a.flag || allyLook.flag, anchor: { ...a.at }, facing: faceOf(a), fullStrength: true, noRout: true, aggro: 12, morale: 95, dmgMult: a.dmg ?? S.allyDmg ?? 0.4, fixed: !!a.fixed, noAI: !!a.fixed, order: 'hold' },
        dress(a.list, allyLook)));
      (S.allies || []).forEach((a, i) => { if (a.stay && F.allies[i]) { F.allies[i].lbStay = true; F.allies[i].stay = true; } });   // g.stay：ai.js の「敵が来た・隣が斬り合う」で持ち場から出さない（近くの敵とは戦う）   // stay：その持ち場に残って近くの敵とだけ戦う組（h08 御主殿の守りが曳橋の袂で重なって止まった）
      turncoatSpawn(rt, S);
      S.setup?.(rt);   // 戦ごとの足し（舟・陣・幕など見た目だけ）
      // 12/12 クラウドせ（全アカウント最優先・重さ・軽い型の戦の全部）：段の敵の一人目（武田の番兵の騎馬 33ms・侍 19ms＝上野原 12秒の三コマ 42〜46ms）を
      //   出るコマで初めて作っていた。読み込みの間に、段の敵の備ごとに型を一人ずつ同じ姿で作って消す（bhelp.js prewarmLooks・数・場所・強さは同じ）。?k1212lbw=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1212lbw=0/.test(location.search))) {
        const rows = [], seen = new Set();
        for (const s of S.steps) {
          const L = [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || []), ...(s.later || []).flatMap((w) => w.foes || []), ...(s.ambush?.foes || [])];
          for (const f of L) {
            if (!Array.isArray(f?.list) || rows.length >= 6) continue;
            const one = [];
            for (const q of f.list) { const k = q.type + '|' + JSON.stringify(q.o || {}); if (!q.type || seen.has(k)) continue; seen.add(k); one.push({ ...q, n: 1 }); }
            //   侍の多い備・十二人を越える備は共通の horseList が侍を騎馬に替えるので、騎馬も一人（馬の形・馬上の胴の分け）
            const sm = one.find((q) => q.type === 'samurai' && !q.o?.name);
            if (sm && !seen.has('cavalry|' + JSON.stringify(sm.o || {}))) { seen.add('cavalry|' + JSON.stringify(sm.o || {})); one.push({ ...sm, type: 'cavalry' }); }
            if (one.length) rows.push({ team: 1, o: { faction: f.faction || S.sides.b.faction }, list: dress(one, foeLook) });
          }
        }
        if (rows.length) prewarmLooks(rt, rows);
      }
      const n = RANKS[rt.G.rank]?.squad;
      if (n) rt.makeSquad({ x: S.spawn.x + 2, z: S.spawn.z - 4 }, S.spawn.heading || 0, [{ kind: 'spear', n }]);
      depthStart(rt, ctxOf(rt), stepsOf(rt), () => def.win(rt));
    },
    update(rt, dt) { evenFoeDmg(rt, dt, (S.foeDmg ?? 0.6) / FM); depthTick(rt, dt); pullToPlayer(rt, dt); restLeftover(rt, dt); if (S.turncoats) threadTick(rt, S, dt); S.update?.(rt, dt); },   // S.update：戦ごとの足し（11/21 cloud-07・u12）
    win(rt) {
      const F = rt.flags;
      if (F.ending) return;
      F.ending = true;
      rt.setPhase?.('end');
      rt.objDone('main');
      rt.tracker.main = true;
      rt.player.u.invuln = true;
      rt.award((t) => { t.main = true; t.special = { label: S.win.award, pts: 20 }; }, S.win.award);
      rt.banner(S.win.banner, (typeof S.win.sub === 'function' ? S.win.sub(rt) : S.win.sub) || '');   // K717：sub は関数でもよい（関ヶ原の退き口の「出陣○名・帰還○名」＝ゲームの中の本当の数）
      let d = 1.2;
      for (const [w, t, dur] of S.win.say || []) { rt.after(d, () => rt.say(w === '本人' ? nm(rt) : w, t, dur || 3.4)); d += (dur || 3.4) + 0.4; }
      // 締めの台詞を聞く間をとる（ほかの戦の締めと同じ三十秒前後。短いと結果を読む前に戦が片付く＝bot の数が取れなかった）
      rt.finish({ scriptedEnd: true }, Math.max(d + 6, 26));
    },
    lose(rt, why) {
      const F = rt.flags;
      if (F.ending) return;
      F.ending = true;
      rt.tracker.main = false;
      rt.finish({ failureReason: why }, 6);
    },
  };
  def.botBrain = (b, inp, { goTo }) => {
    inp.quickCmd = null;
    if (!b.player.u.alive || b.flags.ending) return;
    depthBot(b, inp, goTo);
  };
  // K652（11/25 kaito 天目山「自軍170人・敵が4000→急に2600」）：段が進むたびに敵を飛ばして下げず、段の進みをなだらかにならし、
  //   目の前で討たれた（退いて去った）兵の分も減らす。自軍も減る。史実の損害の目安は S.force.lb（段の進みで敵の減る割合の上限）・la（味方）
  //   兵の少ない戦は、戦場に立っている味方の数を初めの数にして、札（両軍の人数）と目の前の数を合わせる
  //   12/25 K1325：前は「立っている兵が一番多かった時からの欠けた割合」の最大を覚えていたので、波の切れ目で九割まで落ちると、
  //     その後は幾ら討っても右上の敵の数が動かなかった（岩屋城 415・人取橋 18,134・河越 20,000）。割合でなく、倒れた兵を一人ずつ数えて引く
  def._t7id = S.id; def._force0 = S.force;   // 12/28 T7：戦の表の総勢（light_castle.js が籠もる人数を読む）
  def.force = (rt) => {
    const F = rt.flags, now = rt.t || 0;
    let C = F._fc;
    if (!C) C = F._fc = { t: -9, a: 0, b: 0, pt: now };
    // M：倒れた数 _ninA・_ninB、段の進み _ninP とその目当て _ninQ、立った味方の一番多い数 _ninN。戻す順に依らないよう、控えを持たずにいつもここを読み書きする
    const M = NINZU2 ? F : C;
    if (now - C.t > 0.4 || now < C.t) {
      let T = fcSeen.get(C);
      if (!T) fcSeen.set(C, T = { set: new WeakSet(), list: [] });
      let a = 0, b = 0;
      for (const u of rt.army?.units || []) {
        if (!u || u.isPlayer || u.civ || u.isStruct || (u.noTarget && !u.name) || u.type === 'dummy' || u.type === 'porter' || u.team > 1) continue;
        if (!u.alive || u.gone || u.dying) continue;
        if (u.team === 0) a++; else b++;
        if (!T.set.has(u)) { T.set.add(u); T.list.push(u); }
      }
      // 一度立った兵のうち、倒れた・去った者を数える（兵の表から外れた後でも数えられる）。
      //   無傷で遠景へ戻した兵（_shrunk）と、筋書きが画面の外へ歩かせて外した兵（_k153Leave）は討たれていないので数えない
      let n = 0;
      for (const u of T.list) {
        if (u.alive && !u.gone && !u.dying) { T.list[n++] = u; continue; }
        T.set.delete(u);
        if (!u._shrunk && !u._k153Leave) { if (u.team === 0) M._ninA = ninNum(M._ninA) + 1; else M._ninB = ninNum(M._ninB) + 1; }
      }
      T.list.length = n;
      C.t = now; C.a = a; C.b = b; M._ninN = Math.max(ninNum(M._ninN), a);
    }
    // 続けた直後は F.step が 0 に戻るので、目当ては保存の時より下げない（ふだんは F.step が増えるだけなので同じ）
    const N = Math.max(1, GOALS.length), tgt = Math.min(1, Math.max(NINZU2 ? ninNum(M._ninQ) : 0, (F.step || 0) / N));
    M._ninQ = tgt;
    const dt = Math.max(0, Math.min(1, now - C.pt)); C.pt = now;
    M._ninP = ninNum(M._ninP) + (tgt - ninNum(M._ninP)) * Math.min(1, dt / 25);   // 段の進みは二十五秒ほどかけてなだらかに
    const a0 = Math.max(S.force.a, S.force.a < 400 ? ninNum(M._ninN) : 0), b0 = S.force.b;
    const la = S.force.la ?? 0.2, lb = S.force.lb ?? 0.5, pf = Math.min(1, ninNum(M._ninP));
    return { a: Math.max(0, Math.round(a0 * (1 - la * pf)) - ninNum(M._ninA)), a0, b: Math.max(0, Math.round(b0 * (1 - lb * pf)) - ninNum(M._ninB)), b0 };
  };
  Object.defineProperty(def, '_lbS', { value: S, enumerable: false });   // K711② の照らしの道具（k711_face_all）が備の向きを読む
  // 12/14 20 UTC クラウドか（重さ・軽い型の戦の全て）：段の途中で湧く名の無い兵の姿の形を支度で温める（army_reserve.js warmWaveLooks・もしも編 ifLight と同じ）。
  //   描かず iPhone 見なし 140秒の 6ms 越えの作りの計：u11 七尾 134.7→48.4ms（最大 19.8→10.6）・u12 手取川 84.4→47.8ms・s05 戸次川 21.7→32.0（揺れの内）。?k1214lw=0 で前
  if (def.waveWarm == null && !(typeof location !== 'undefined' && /[?&]k1214lw=0(&|$)/.test(location.search))) def.waveWarm = true;
  return def;
}
