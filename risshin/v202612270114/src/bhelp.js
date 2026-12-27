// 戦の定義で使う共通の道具（battles.js と、戦ごとの b_*.js から使う）
import * as THREE from 'three';
import { palisade, stumps, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { GENERALS } from './units_data.js';
import { scenario } from './state.js';
import { mixFor, C1_OFF } from './army_mix.js';
import { MEM_TIGHT } from './settings.js';
import { k712FarSpot } from './spawn_sight.js';
import { waveGate } from './wave_gather.js';
import { jikanScale } from './k780_jikan.js';
import { rangedList } from './yari_mae.js';
import { vatPreLook } from './crowd_vat.js';
import { COATS, buildHorse } from './units_model.js';   // 12/09 kaito 関ヶ原「弓・鉄砲を今の3倍に」（?yarimae=0 で前）
import { softSteps } from './setup_steps.js';
import { drainSteps } from './setup_steps.js';
import { finalizeSimpleBatchK } from './props.js';

export const gauss = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s);

// 数を日本語の数詞に（1500→千五百、15000→一万五千）。兵力の差の札で使う
const KANJI_D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function jpNum(n) {
  n = Math.round(n);
  if (n <= 0) return '0';
  const man = Math.floor(n / 10000), rest = n % 10000;
  const four = (x) => {
    if (x <= 0) return '';
    const sen = Math.floor(x / 1000), hya = Math.floor(x / 100) % 10, ju = Math.floor(x / 10) % 10, ichi = x % 10;
    let s = '';
    if (sen) s += (sen > 1 ? KANJI_D[sen] : '') + '千';
    if (hya) s += (hya > 1 ? KANJI_D[hya] : '') + '百';
    if (ju) s += (ju > 1 ? KANJI_D[ju] : '') + '十';
    if (ichi) s += KANJI_D[ichi];
    return s;
  };
  return (man ? four(man) + '万' : '') + four(rest);
}
// 兵力の差を数の札で見せる（長篠城で始めた物を、戦の定義の兵数から共通で出す。kaito 10/2）
// ally・enemy は戦の定義が持つ数（実際に出す本物の数ではなく、史実・設定の総数）
export function strengthBanner(rt, ally, enemy) {
  rt.banner('兵力の差', `味方 ${jpNum(ally)}、敵 ${jpNum(enemy)}`);
}

// 深手の大将はこの戦の間、奥で手当てを続ける。短時間で傷を治して戦列へ戻さない。
// 史実の接触を進行条件にしている者だけ、呼び出し側で例外を明示する。
export function guardRecover(rt, u, dt, o = {}) {
  if (!u || !u.alive || !u.invuln || !u.woundOut) return;
  if (!u._recov) {
    u._recov = true;
    if (o.line) rt.say(o.line[0], o.line[1], o.line[2] ?? 3);
  }
  if (!o.historicalReturn) return;
  const heal = o.heal ?? 0.04, back = o.back ?? 0.85;
  u.hp = Math.min(u.maxHp, u.hp + u.maxHp * heal * dt);
  if (u.hp >= u.maxHp * back && u.noTarget) {
    u._recov = false; u.noTarget = false; u.woundOut = null;
    if (o.backLine) rt.say(o.backLine[0], o.backLine[1], o.backLine[2] ?? 2.5);
  }
}

// 近い（20m 以内）・傷ついた本物の兵の頭上に、小さな体力の棒を出す（InstancedMesh 一つ。kaito 10/2）
// 味方は青、敵は赤。設定 K.hpBars が false の時は呼び出し側で update を止めれば消える
export function hpBarSystem(rt, cap = 48) {
  const geo = new THREE.PlaneGeometry(0.8, 0.1);
  geo.translate(0.4, 0, 0);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: true, transparent: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  mesh.count = 0;
  mesh.frustumCulled = false;
  rt.scene.add(mesh);
  const dummy = new THREE.Object3D();
  const ALLY = new THREE.Color(0x4fd0ff), ENEMY = new THREE.Color(0xff5a3c);
  const NEAR2 = 400;   // 20m
  return {
    mesh,
    dispose() { rt.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); },
    update(groups) {
      const P = rt.player.u.pos;
      const yaw = (rt.player.yaw || 0) + (rt.player.camYawOff || 0);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      let n = 0;
      for (let gi = 0; gi < groups.length && n < cap; gi++) {
        const g = groups[gi];
        if (!g || !g.units) continue;
        for (let i = 0; i < g.units.length && n < cap; i++) {
          const u = g.units[i];
          if (!u.alive || u.hp >= u.maxHp || u.hp <= 0 || u.type === 'dummy' || u.type === 'porter') continue;
          const dx = u.pos.x - P.x, dz = u.pos.z - P.z;
          if (dx * dx + dz * dz > NEAR2) continue;
          const ratio = Math.max(0.03, u.hp / u.maxHp);
          dummy.position.set(u.pos.x - rx * 0.4, (u.pos.y || 0) + 2.05, u.pos.z - rz * 0.4);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(ratio, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          const c = u.team === 0 ? ALLY : ENEMY;
          mesh.instanceColor.setXYZ(n, c.r, c.g, c.b);
          n++;
        }
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

// 援兵・伏兵の出る位置は戦の定義が決めた場所を保つ。視線で反対側へ移さない。
export function hiddenFrom(rt, pos) { return pos; }

// o.fixed は既存の戦の定義との互換のために残す。持ち場はどの隊も動かさない。
// o.ambush: true を付けると、見つかって動き出す（敵に気付く・u.target が付く）までしゃがんで旗を倒した姿で待つ（army_anim.js の u._crouch）
// 兵の割合（kaito 10/28 の表・army_mix.js）：槍だけの大きな組（足軽 8 人から）の一部を、後ろの列の鉄砲と弓に。
//   鉄砲は戦の年で（稲生・桶狭間は少なく、長篠から表どおり）。鉄砲・弓を既に持つ組・名のある者・o.keep・def.keepMix は替えない。人数の合計は変えない
// 11/7 kaito（全戦）：家ごとの兵の作り。島津・伊達・織田・雑賀・明智は鉄砲が多い、武田は騎馬が多い、毛利・細川は弓が多い。
//   家（faction）か旗（flag）の名で引く。戦の定義が鉄砲・弓・騎馬を自分で決めた組はそのまま
const CLAN_MIX = {
  shimazu: { gun: 0.12 }, date: { gun: 0.12 }, oda: { gun: 0.06 }, saika: { gun: 0.25 }, akechi: { gun: 0.1 },
  takeda: { cav: 0.75 }, akazonae: { cav: 0.75 },
  mori: { bow: 0.2 }, hosokawa: { bow: 0.2 },
};
function clanOf(g) { return CLAN_MIX[g?.faction] || CLAN_MIX[g?.flag] || null; }
function mixList(rt, list, ally, g = null) {
  if (!Array.isArray(list) || rt.def?.keepMix || list.some((e) => e && (e.type === 'gun' || e.type === 'bow'))) return list;
  // K291：通常は鉄砲数％・弓三％。家の割合は加算せず下限にし、鉄砲を集めた戦と指定済みの隊を優先する。
  const clan = clanOf(g), m = mixFor(rt.def?.key), gr = Math.max(m.gun * (ally ? 1 : 0.9), clan?.gun || 0), br = Math.max(m.bow, clan?.bow || 0);
  const out = [];
  for (const e of list) {
    if (!e || e.type !== 'ashigaru' || !(e.n >= (C1_OFF ? 8 : 1)) || (e.o && (e.o.name || e.o.keep))) { out.push(e); continue; }
    if (C1_OFF) { const g0 = e.o?.noGun ? 0 : Math.round(e.n * gr), b0 = Math.round(e.n * br); out.push({ ...e, n: e.n - g0 - b0 }); if (g0) out.push({ ...e, type: 'gun', n: g0 }); if (b0) out.push({ ...e, type: 'bow', n: b0 }); continue; }
    // youken C1（kaito 12/03「飛び道具が少ない」）：八人より小さな足軽の行（待つ備の手本は一人ずつの行）と、八〜十二人の組の丸めで、
    //   敵の鉄砲・弓が0人の備ばかりだった（桶狭間の今川の備 四十二人に一人もいない）。端数を同じ側の次の行へ持ち越し、表の割合どおりに混ぜる
    const cr = rt._mixCarry || (rt._mixCarry = [{ g: 0, b: 0 }, { g: 0, b: 0 }]), c = cr[ally ? 0 : 1];
    const fg = e.o?.noGun ? 0 : e.n * gr + c.g, fb = e.n * br + c.b;   // o.noGun：鉄砲を持たせない兵（比叡山の僧兵・kaito 11/9）
    const ng = Math.min(Math.floor(fg + 1e-6), e.n), nb = Math.min(Math.floor(fb + 1e-6), e.n - ng);
    if (!e.o?.noGun) c.g = fg - ng; c.b = fb - nb;
    if (e.n - ng - nb > 0) out.push({ ...e, n: e.n - ng - nb });
    if (ng) out.push({ ...e, type: 'gun', n: ng });
    if (nb) out.push({ ...e, type: 'bow', n: nb });
  }
  return out;
}
// 騎馬隊（十八の7・BZ「騎馬に乗るのが侍大将だけ」）：名の無い侍が三人より多い組は、その四割を騎馬武者に（馬廻・騎馬の組）。
//   城や塀の内では units.js が馬を下りさせる。戦の定義が騎馬を決めている組（cavalry がある）と def.noCavalryMix の戦はそのまま
// 11/8 kaito（樫井・全戦）：敵の騎馬が少ない。兵の割合の表（army_mix.js：騎馬武者4・侍大将組頭1 ＝ 5%）を敵の組の下限にする。
//   侍の少ない組（2〜3人）も、組の人数の5%ほどを馬に乗せる（足で残す侍は一人以上。侍がいなければ槍足軽から一人）。人数の合計は変えない
const ENEMY_CAV = 0.05;
function horseList(rt, list, g = null, enemy = false) {
  // 待つ備・前を埋める新手（depth_reserve.js の「新手」「味方の新手」）は徒のまま（11/14 クラウドゆ act bot：伏見城で新手の騎馬に一太刀六割ずつ斬られ393秒で倒れ、受けた傷230のうち180が新手の騎馬）
  if (!Array.isArray(list) || rt.def?.noCavalryMix || rt.def?.keepMix || g?.isReserveTpl || list.some((e) => e && e.type === 'cavalry')) return list;
  const out = [];
  // 12/12 クラウド 小牧の持ち主：o.noCav の兵（籠城の城兵など徒の組）は騎馬に替えない（ほかの替え・数の縮めは今まで通り）
  const free = (e) => e && !(e.o && (e.o.name || e.o.keep || e.o.ashiTaisho || e.o.noCav));
  for (const e of list) {
    if (!e || e.type !== 'samurai' || !(e.n >= 4) || !free(e)) { out.push(e); continue; }
    const nc = Math.round(e.n * (clanOf(g)?.cav || 0.4));
    out.push({ ...e, n: e.n - nc }, { ...e, type: 'cavalry', n: nc });
  }
  if (!enemy) return out;
  const total = out.reduce((s, e) => s + (e?.n || 0), 0);
  let need = total >= 12 ? Math.round(total * ENEMY_CAV) - out.reduce((s, e) => s + (e?.type === 'cavalry' ? e.n : 0), 0) : 0;
  for (const kind of ['samurai', 'ashigaru']) {
    for (let i = 0; i < out.length && need > 0; i++) {
      const e = out[i];
      if (!free(e) || e.type !== kind || !(e.n >= 2)) continue;
      const k = Math.min(need, kind === 'samurai' ? e.n - 1 : 1);
      if (k <= 0) continue;
      out.splice(i, 1, { ...e, n: e.n - k }, { ...e, type: 'cavalry', n: k });
      need -= k; i++;
    }
  }
  return out;
}
// 侍が多すぎる（kaito 11/9 天王寺の声 11「足軽を増やす。旗本は別」）：旗本・馬廻・本陣・近習・小姓の組と、大将のいる組の外では、
//   名の無い徒歩の侍の三人に二人を槍足軽にする（一人以上は侍のまま。騎馬武者・名のある者・o.keep・足軽大将はそのまま）。人数の合計は変えない
const GUARD_RE = /(旗本|馬廻|本陣|近習|小姓)/;
function footList(rt, list, g) {
  if (!Array.isArray(list) || rt.def?.keepMix || (g && (GUARD_RE.test(g.name || '') || g.lordHere))) return list;
  if (list.some((e) => e && e.o && e.o.name && GENERALS[e.o.name.replace(/^.* /, '')]?.lord)) return list;
  const out = [];
  for (const e of list) {
    if (!e || e.type !== 'samurai' || !(e.n >= 2) || (e.o && (e.o.name || e.o.keep || e.o.ashiTaisho || e.o.horse))) { out.push(e); continue; }
    const keep = Math.max(1, Math.round(e.n / 3));
    const { saya, sode, menpo, hat, ...o } = e.o || {};
    out.push({ ...e, n: keep }, { ...e, type: 'ashigaru', n: e.n - keep, o });
  }
  return out;
}
// 足軽大将（kaito 11/1 の手本 docs/ashigaru_ref_1101 の ref5・6）：武将のいない足軽の組の、名の無い侍の一人目を足軽大将の姿に（units.js の o.ashiTaisho）
function taishoList(list) {
  if (!Array.isArray(list) || list.some((e) => e && e.type === 'busho') || !list.some((e) => e && ['ashigaru', 'gun', 'bow'].includes(e.type))) return list;
  const i = list.findIndex((e) => e && e.type === 'samurai' && e.n >= 1 && !(e.o && (e.o.name || e.o.hat || e.o.armor)));
  if (i < 0) return list;
  const e = list[i], out = list.slice();
  out.splice(i, 1, { ...e, n: 1, o: { ...(e.o || {}), ashiTaisho: 1 } }, ...(e.n > 1 ? [{ ...e, n: e.n - 1 }] : []));
  return out;
}
const K1226AW = !(typeof location !== 'undefined' && /[?&]k1226aw=0\b/.test(location.search));
// 11/13 司令塔 K271：その戦の兵の装束（旗・具足）を覚えておき、depth_reserve.js の自動の待つ備が同じ装束で作る
function tplNote(rt, side, go, list) {
  const foot = (list || []).filter((e) => e && !(e.o && e.o.name) && (e.type === 'ashigaru' || e.type === 'samurai' || e.type === 'gun' || e.type === 'bow') && e.n >= 1);
  if (foot.reduce((a, e) => a + e.n, 0) < 8) return;
  const { anchor, name, leader, ambush, team, ...rest } = go || {};
  // 12/26 K1226AW：覚えるのは装束だけ。一人ずつの置き場（o.x・o.z・heading）まで覚えると、その手本で作る布陣の表の備（depth_reserve.js realFromLight）と
  //   待つ備が、行の持ち場でなく手本を覚えた所に出る（姉川の追いすがる浅井の小勢を覚えた後、遠い備 十数組が本人の 2〜12m に現れた）。?k1226aw=0 で前
  const kit = !K1226AW ? foot : foot.map((e) => { if (!e.o || (e.o.x == null && e.o.z == null && e.o.heading == null)) return e; const { x, z, heading, ...o } = e.o; return { ...e, o }; });
  // K661 11/25：team を渡された組（側を入れ替えた戦・武田編 d11）は、その team の側の装束として覚える（渡さない戦は前のまま）
  (rt._tpl || (rt._tpl = {}))[team === 1 ? 'E' : team === 0 ? 'A' : side] = { o: rest, list: kit };
}
// 11/17 K363（kaito 天王寺・岡山「毛利勝永が2体出てきた」・全戦）：段の作りが名のある将を本物で出した時、布陣図の列の頭に立てた同じ名の将
//   （depth_reserve.js realFromLight の _fjLeader）が生きていれば、そちらの名を外す（名の無い騎馬の侍大将として列に残る。同じ名が二人並ばない）
function dedupeNamed(rt, g) {
  const names = new Set();
  for (const u of g.units) if (u.name && !u._fjLeader) names.add(u.name);
  if (!names.size) return;
  for (const q of rt.army.units) if (q.group !== g && q._fjLeader && q.name && names.has(q.name) && !q.gone) { q.name = null; q._fjLeader = false; q.k363Unnamed = true; }
}
// K712 その四：持ち場と本人の間に塀・門・柵がある（城の門の外・塀の向こうから寄せる筋書き＝見えない所から来る）組は動かさない。
//   伏見の act の流しで、門の外の寄せ手を 120m 先へ移すと門と堀を回れず、段の敵が来ないまま止まった（11/27 kaito2）
// K712：120m 先に立てた寄せる組（attack は敵が seek の内に入るまで持ち場へ歩かない）を、持ち場へ行軍（move）させ、着いたら元の下知へ戻す（九十秒で必ず戻す）
export function k712March(rt, g, to) {
  const ord = g.order, dest = { x: to.x, z: to.z };
  // 12/05 クラウド 関ヶ原の持ち主：行軍の兵は組の速さ（敵の組は 2.2）で一人ずつ歩き、坂とぬかるみ（×0.72）で毎秒一m 余りになって、
  //   要（battlePace の駆け足）に置いて行かれた。関ヶ原の押し返しの段では 120m 先の寄せが六十〜七十秒着かず、段の終わりまで斬り合わなかった。
  //   行軍の間だけ兵も駆け足（3.4m・kaito BX「戦場では兵は走る」）にし、着いたら元の速さへ戻す（わざと遅い組・noRun は今まで通り）
  const sp0 = g.speed, run = !g.noRun && !g.march && sp0 >= 1.6 && sp0 < 3.4;
  const back = (q) => { if (q.order === 'move' && q._k712Walk) { q.order = ord; q.dest = null; q.anchor = { x: dest.x, z: dest.z }; } if (q._k712Walk) { q._k712BackAt = rt.t || 0; if (run && q.speed === 3.4) q.speed = sp0; } q._k712Walk = false; };
  g._k712Walk = true; g._k712Ord = ord; g._k712At = rt.t || 0; g.order = 'move'; g.dest = dest; g.onArrive = back;
  if (run) g.speed = 3.4;
  // 本人の 70m 内まで来た・持ち場の 20m 内・九十秒のどれかで元の下知へ（行軍のまま本人の前を素通りして斬り合わない事が無いように。三方ヶ原で倒れが 48→14 に減った）
  const t0 = rt.t || 0;
  const tick = () => {
    if (!g._k712Walk) return;
    const P = rt.player?.u?.pos, c = g.center ? g.center() : g.anchor;
    if (!g.count || g.routed || (rt.t || 0) - t0 > 90 || (P && Math.hypot(c.x - P.x, c.z - P.z) < 70) || Math.hypot(c.x - dest.x, c.z - dest.z) < 20) { back(g); return; }
    rt.after?.(1, tick);
  };
  rt.after?.(1, tick);
}
function k712Walled(rt, a, p) { try { return !!rt.army?.wallBetween?.(a, -1, p); } catch (e) { return true; } }
export function enemyGroup(...a) { return drainSteps(enemyGroupK(...a)); }
export function* enemyGroupK(rt, o, list) {
  const { ambush, queue, onFull, queueLead, ...go } = o;
  let anchor = (!go.fixed && go.anchor) ? hiddenFrom(rt, go.anchor) : go.anchor;
  // K712 その四（kaito 11/26「兵が近くでループしてくるのはやめて」・「新しい波は120mより遠くから」）：戦の途中（開戦6秒の後）に立てる敵の組は、
  //   持ち場が本人の 120m 内なら、本人から 120m 先の見えない所に立てて持ち場へ歩かせる。寄せて来る組（order attack・yari）だけ。伏兵・筋書きが動かす組（noAI）・
//   go.fixed（戦の作りが出所を決めた組・城攻めの門の外など）・go.k712here（その場に居る事が筋の組）・持ち場で構える組（hold）は今まで通り。
  //   置ける所が無ければ元の所（狭い戦場・城の内）。
  const P = rt.player?.u;
  let walkTo = null;
  yield 1; if (anchor && !ambush && !go.noAI && !go.k712here && !go.fixed && (go.order === 'attack' || go.order === 'yari') && P && P.pos && (rt.t || 0) > 6 && (go.team ?? 1) !== P.team && Math.hypot(anchor.x - P.pos.x, anchor.z - P.pos.z) < 120 && !k712Walled(rt, anchor, P.pos)) {
    const q = k712FarSpot(rt, anchor);
    if (q) { walkTo = { x: anchor.x, z: anchor.z }; anchor = q; }
  }
  const g = rt.army.addGroup({ team: 1, order: 'hold', aggro: 8, ...go, ...(anchor ? { anchor } : {}) });
  yield 1; if (walkTo) {
    k712March(rt, g, walkTo);
    const L = rt.flags && (rt.flags._k712g || (rt.flags._k712g = { n: 0 })); if (L) L.n++;
  }
  list = jikanScale(rt, { ...go, ambush }, list);   // K780 遊び時間：段の歩みが物差しより速い戦だけ、寄せの人を足す（k780_jikan.js）
  const made = taishoList(footList(rt, horseList(rt, rangedList(rt, mixList(rt, scaleTight(list, 0.8), false, g)), g, true), g));
  // 11/27 K582 cloud-06：o.queue は一コマ二人ずつ組み立てる（allyGroup と同じ。段の途中で大きな新手を出す所の跳ねを消す）。数と並びは同じ
  const finish = () => {
    const lead = g.units.find((u) => u.type === 'busho') || g.units.find((u) => u.type === 'samurai');
    if (lead) g.leader = lead;
    if (ambush) { g.ambush = true; for (const u of g.units) u._crouch = true; }
    dedupeNamed(rt, g);
  };
  yield 1; tplNote(rt, 'E', go, list);
  if (queue === 'rest' && rt.army.queueSpawn) {
    // 'rest'：名のある将（o.name）だけその場で作り、残りの兵を一コマ二人ずつ（将の印・持ち場・狙いの外しはすぐ使える）
    const rest = [...(yield* spawnNowK(rt, g, made.filter((e) => e?.o?.name))), ...made.filter((e) => !e?.o?.name)];
    finish();
    if (rest.length) rt.army.queueSpawn(g, rest, () => { if (ambush) for (const u of g.units) u._crouch = true; if (onFull) onFull(g); });
    else if (onFull) onFull(g);
  } else if (queue === 'foot' && rt.army.queueSpawn) {
    // 12/12 山中城の持ち主（重さ・本丸の段の始め 212ms）：'foot'＝将と侍はその場で作り、足軽と鉄砲足軽だけ一コマ二人ずつ（組の数がすぐ零にならない）
    const isFoot = (e) => e?.type === 'ashigaru' || e?.type === 'gun';
    // 12/14 04 UTC クラウドわ（Opus・重さ）：queueLead＝その場で作る将・侍・騎馬を先頭の queueLead 人だけにし、残りの騎馬・侍も足軽の前に並べて一コマ二人ずつ（数・並びは同じ）
    yield 1; let now = made.filter((e) => !isFoot(e)), later = [];
    if (queueLead > 0) {
      let left = queueLead; const n0 = now; now = [];
      for (const e of n0) {
        yield 1; const n = e?.n ?? 1;
        if (left >= n || e?.o?.name) { yield 1; now.push(e); left -= n; }
        else if (left > 0 && e.n > 1) { now.push({ ...e, n: left }); later.push({ ...e, n: n - left }); left = 0; }
        else later.push(e);
      }
    }
    const rest = [...(yield* spawnNowK(rt, g, now)), ...later, ...made.filter(isFoot)];
    finish();
    if (rest.length) rt.army.queueSpawn(g, rest, () => { if (ambush) for (const u of g.units) u._crouch = true; if (later.length && !g.leader) finish(); if (onFull) onFull(g); });
    else if (onFull) onFull(g);
  } else if (queue && rt.army.queueSpawn) { if (ambush) g.ambush = true; yield 1; rt.army.queueSpawn(g, made, () => { finish(); if (typeof queue === 'function') queue(g); }); }
  else { yield* rt.army.spawnK(g, made); finish(); }
  // K781 ①：戦の途中の小さい寄せは出所で集め、まとまった波で放つ（wave_gather.js）
  if (!ambush) waveGate(rt, g, made.reduce((a, e) => a + (e?.n ?? 1), 0));
  return g;
}
// 名のある武将の護衛（同じ隊の侍・騎馬）は、その武将の家の具足の色と威に揃える（馬廻・旗本が大将と同じ色で固まって見えるよう）
// 足軽は家の揃いのまま。list の中で、すでに色を決めてある者（o.armor・o.lace）はそのまま
function escortLook(list) {
  const lead = list.find((e) => e && e.type === 'busho' && e.o && e.o.name && GENERALS[e.o.name.replace(/^.* /, '')]);
  if (!lead) return list;
  const gd = GENERALS[lead.o.name.replace(/^.* /, '')];
  return list.map((e) => (e === lead || !e || (e.type !== 'samurai' && e.type !== 'cavalry')) ? e
    : { ...e, o: { armor: gd.armor, lace: gd.lace, ...(e.o || {}) } });
}
// 本物の味方の兵は、どの戦でも6〜7割ほどに（kaito 10/1「味方が多すぎてごちゃごちゃ。もう少し軽くてもいい」）
//   名のある武将（o.name）・o.keep を付けた兵・o.fullStrength を付けた隊（大殿の旗本など）は減らさない
// 11/13 K073（携帯の 33ms が先）：携帯は本物の兵を 敵は8割・味方はさらに 8割（ALLY_SCALE 0.65 の上）。名のある将・o.keep の兵は減らさない。厚みは軽い大軍の帯と待つ備で補う
const scaleTight = (list, k) => MEM_TIGHT ? list.map((e) => (!e || !(e.n > 2) || (e.o && (e.o.name || e.o.keep))) ? e : { ...e, n: Math.max(2, Math.round(e.n * k)) }) : list;
const ALLY_SCALE = 0.65;
function scaleAllyList(list, full) {
  if (full) return list;
  return list.map((e) => {
    if (!e || !(e.n > 1) || (e.o && (e.o.name || e.o.keep))) return e;
    return { ...e, n: Math.max(1, Math.round(e.n * ALLY_SCALE)) };
  });
}
export function allyGroup(...a) { return drainSteps(allyGroupK(...a)); }
export function* allyGroupK(rt, o, list) {
  const { fullStrength, queue, ...go } = o || {};
  // 味方の新手も、戦の定義が決めた持ち場から進む。
  const anchor = (!go.fixed && go.anchor) ? hiddenFrom(rt, go.anchor) : go.anchor;
  // 11/17 kaito K360③：家を書かない味方の隊を織田にしていた（徳川編・豊臣編の味方に織田の旗）。その戦の自分の側の家にする。
  const g = rt.army.addGroup({ team: 0, faction: rt.def?.sides?.a?.faction || scenario().faction || 'oda', order: 'hold', aggro: 9, ...go, ...(anchor ? { anchor } : {}) });
  const made = taishoList(footList(rt, escortLook(horseList(rt, rangedList(rt, mixList(rt, scaleTight(scaleAllyList(list, fullStrength), fullStrength ? 1 : 0.8), true, g)), g)), g));
  // 11/27 K582 cloud-06：o.queue は一コマ二人ずつ組み立てる（queueSpawn）。賤ヶ岳の大返しで三つの隊・57人を一コマで作り 250ms 止まった。
  //   数と並びは同じ。そろった時に o.queue（関数なら）を隊で呼ぶ
  yield 1; if (queue === 'rest' && rt.army.queueSpawn) {
    // 'rest'：名のある将（o.name）だけその場で作り、残りの兵を一コマ二人ずつ（enemyGroup と同じ）
    const rest = [...(yield* spawnNowK(rt, g, made.filter((e) => e?.o?.name))), ...made.filter((e) => !e?.o?.name)];
    if (rest.length) rt.army.queueSpawn(g, rest);
  } else if (queue && rt.army.queueSpawn) { rt.army.queueSpawn(g, made, () => { dedupeNamed(rt, g); if (typeof queue === 'function') queue(g); }); }
  else yield* rt.army.spawnK(g, made);
  // 名のある武将の隊は、戦の秒数・合図で動く。自由な判断は g.ai = true で明示する。
  yield 1; tplNote(rt, 'A', go, list);
  g.historicalOrders = list.some((e) => e.o && e.o.name && (e.type === 'busho' || e.type === 'samurai'));
  dedupeNamed(rt, g);
  return g;
}
// 11/27 K582 cloud-06：段の途中で初めて出る名のある将（具足の形・馬・旗の布の描き）は、一人目の作りに 80〜190ms かかる（二人目からは 12ms）。
//   全戦の走査で、小牧の軍議（四将 187ms）・長久手の旗本（193ms）・賤ヶ岳の丹羽・毛受（95〜118ms）がその一コマの止まりだった。
//   読み込みの間に同じ見た目の兵を一度作って消し、作りの覚え（形・布・馬）を先に満たす。rows：[{ team, o（隊の家など）, list }]。
//   消す時は隊から外してから消す（無傷で退いた数・同じ名の将の片付け・名の外しに数えない）。setup が段分け（generator）なら一行ごとに一コマ返す
// 12/12 クラウド k13_domyoji（全アカウント最優先・重さ）：'rest' で名の将だけ今のコマで立てると、共通の旗本の足し（units.js retinueList）が将一人だけを見て
//   侍六・足軽八の十四人を同じコマで作っていた（道明寺の後藤又兵衛の旗本・片倉重綱・伊達政宗の出が 25〜65ms）。足す人数と並び・姿は同じまま、足す分を
//   残りの兵の列（一コマ二人ずつ）の頭へ回す。返すのは列へ足す分。?apx k1212ret0 で前
function spawnNow(...a) { return drainSteps(spawnNowK(...a)); }
function* spawnNowK(rt, g, now) {
  const A = rt.army;
  if (!A.retinueOf || (typeof window !== 'undefined' && window.__apx?.k1212ret0)) { A.spawn(g, now); return []; }
  const full = A.retinueOf(g, now), pre = full.slice(now.length);
  if (!pre.length) { A.spawn(g, now); return []; }
  const nr = g.noRetinue; g.noRetinue = true;
  try { A.spawn(g, now); } finally { g.noRetinue = nr; }
  return pre;
}
export function* prewarmSteps(rt, rows) {
  const A = rt?.army; if (!A || !A.spawnSteps) return;
  for (const r of rows || []) {
    try {
      const team = r.team ?? 0, go = { team, order: 'hold', anchor: { x: 0, z: 0 }, ...(team === 0 ? { faction: rt.def?.sides?.a?.faction || scenario().faction || 'oda' } : {}), ...(r.o || {}), name: '先の作り' };
      const g = A.addGroup(go);
      const made = team === 1 ? taishoList(footList(rt, horseList(rt, mixList(rt, r.list, false, g), g, true), g))
        : taishoList(footList(rt, escortLook(horseList(rt, mixList(rt, r.list, true, g), g)), g));
      // 12/09 クラウド F41（d11 設楽原の重さ・全戦共通）：見本の兵を作って捨てるだけだと、携帯の形の置き場（geoCache・32MB）は読み込みの終わりにもう満ちていて、
      //   捨てた見本の形は戦が始まる前に追い出される（d11：開戦0秒で山県昌景の一人目が 13〜34ms・鐙の形まで作り直し・同じ姿の二人目は 1ms）。
      //   名のある将は作り置き（army_reserve.js の reservedModel・reservedHorse＝名と姿の鍵で取る置き場）にもう一組作って残し、戦の途中で本物が出る時にそれを使う。
      //   姿・数・強さは同じ（同じ addUnit の道で作った物をそのまま渡す）。ただし作り置きは使われるまで戦の間ずっと持つ（d11 で将14人・8.3MB）ので、
      //   携帯の記憶を優先して既定は切。?apx の f41pwres で入る（d11 の湧く名のある将の計 95→51ms・箱）
      const keep = !!(typeof window !== 'undefined' && window.__apx?.f41pwres);
      if (keep && !A.reserve) A.reserve = { model: new Map(), horse: new Map(), hits: 0 };
      const rv0 = A.reserving; if (keep) A.reserving = true;
      try { for (const w = A.spawnSteps(g, made); !w.next().done;) yield 1; } finally { A.reserving = rv0; }
      // 12/12 クラウドせ（全アカウント最優先・重さ・全戦共通）：見本の騎馬の馬は一つの毛色だけ。兵の馬の毛色は三つ（栗毛・鹿毛・黒鹿毛）で、
      //   二騎目に毛色が変わると戦の中で馬の形を作っていた（上野原 12.2秒 二騎目 20ms）。同じ拵えで残りの毛色の形も先に作る（形の置き場へ入れるだけ・見た目と数は同じ）。?k1212coat=0 で前
      if (!(typeof window !== 'undefined' && window.__apx?.k1212coat === 0) && !(typeof location !== 'undefined' && /[?&]k1212coat=0/.test(location.search))) {
        const done = new Set();
        for (const u of g.units) {
          const st = u.type === 'cavalry' && u.horse?.userData?.style;
          if (!st || done.has(st.tack + '|' + st.tassels)) continue;
          done.add(st.tack + '|' + st.tassels);
          for (const C of COATS) if (C.w > 0 && C.coat !== st.coat) { try { buildHorse({ ...st, coat: C.coat, mane: C.mane, points: C.points }); } catch (e) { /* 戦の中で作る */ } }
        }
      }
      for (const u of g.units) vatPreLook(u);   // 12/12 クラウドか：束の姿も支度で（crowd_vat.js PRE_LOOK）
      for (const u of [...g.units]) { u.group = null; u.name = null; A.despawn(u); }
      g.units.length = 0;
      const i = A.groups.indexOf(g); if (i >= 0) A.groups.splice(i, 1);
    } catch (e) { /* 先の作りが出来なくても、その時に作る */ }
    yield;
  }
}
export function prewarmLooks(rt, rows) { const w = prewarmSteps(rt, rows); while (!w.next().done) { /* 一度に */ } }
export function* prewarmLooksK(rt, rows) { yield* softSteps(prewarmSteps(rt, rows)); }
// 家来が遊び手を呼ぶ名。信長で遊ぶ時は「殿」（家来が主君を呼び捨てにしない。lord.js が「殿殿」などを整える）
export const nm = (rt) => (rt.G.lord ? '殿' : rt.G.name);
export const centerOf = (g) => () => { if (!g) return null; const c = g.center(); return { x: c.x, z: c.z }; };
// 兵がまだ出ていない隊（g.units[0] が無い）でも落とさない（11/8 小谷の伏兵で戦の更新が止まった。docs/crash_1108.md）
export const unitPos = (u) => () => (u?.alive ? { x: u.pos.x, z: u.pos.z, y: u.pos.y } : null);

// 狭間（塀の撃つ穴）の並び：長さ len の区画を step ごとに割り、その真ん中（0〜1 の割合）に穴を開ける
// 塀の形（穴の見た目）と、兵が立って撃つ所（units.js の samasOf）は、どちらもこれで決める
export function samaTs(len, step = 1.5) {
  const n = Math.max(1, Math.round(len / step));
  return Array.from({ length: n }, (_, i) => (i + 0.5) / n);
}
// 形の上に描いた穴（{ x, z, y, kind }）を、いちばん近い塀の区画の狭間にする（塀の形を別に描く城で使う）
export function attachSama(segs, holes) {
  for (const s of segs) s.sama = s.sama || [];
  for (const h of holes) {
    let best = null, bd = 0.35;
    for (const s of segs) { const d = segDist(h.x, h.z, s.seg); if (d < bd) { bd = d; best = s; } }
    if (!best) continue;
    const [ax, az, bx, bz] = best.seg, L = Math.hypot(bx - ax, bz - az) || 1;
    best.sama.push({ s: best, x: h.x, z: h.z, y: h.y, kind: h.kind, nx: -(bz - az) / L, nz: (bx - ax) / L, by: null });
  }
}
function segDist(x, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

// 塀・柵の線：点の並び pts（[[x,z],…]）を区画に分けて、当たりと体力のある柵にする
// o: { team = 0, hp = 400, segLen = 6, closed = false, gaps = [区画の番号…], name = '柵', mesh = palisade, tall }
// o.sama：狭間の間合い（m）。塀の形（mesh）には meshOpt.samaStep として渡すので、同じ所に穴を描く。o.h：塀の高さ（上越しに撃てるか・矢が越えるか）
// 区画の外向き（nx, nz）は、点の並びの左手側。閉じた輪を時計回りに並べると外向きになる
export function wallLine(...a) { return drainSteps(wallLineK(...a)); }
export function* wallLineK(rt, pts, o = {}) {
  const { team = 0, hp = 400, segLen = 6, closed = false, gaps = [], name = '柵', side = '' } = o;
  const out = [];
  const P = closed ? [...pts, pts[0]] : pts;
  let k = 0;
  // 普通の柵の線は、区画（壊れる単位）を保ったまま一つの束で描く（区画ごとに一回ずつ描いていた）
  const own = !o.mesh && !(o.meshOpt && o.meshOpt.batch) ? makeSimpleBatch() : null;
  if (own) o = { ...o, meshOpt: { ...(o.meshOpt || {}), batch: own } };
  for (let i = 0; i < P.length - 1; i++) {
    yield 1; const [ax, az] = P[i], [bx, bz] = P[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / segLen));
    for (let j = 0; j < n; j++, k++) {
      if (gaps.includes(k)) continue;
      const t0 = j / n, t1 = (j + 1) / n;
      const seg = [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1];
      const nx = -(bz - az) / len, nz = (bx - ax) / len;
      const s = rt.army.addStruct({ seg, side, nx, nz, hp, maxHp: hp, team, name, idx: k });
      if (o.sama) s.samaStep = o.sama;
      if (o.h) s.h = o.h;
      s.mesh = (o.mesh || palisade)(rt.world, seg, o.sama ? { ...(o.meshOpt || {}), samaStep: o.sama } : o.meshOpt || {});
      if (!s.mesh.isBatchedPart) rt.scene.add(s.mesh);
      out.push(s);
    }
  }
  yield 1; if (own) yield* finalizeSimpleBatchK(rt, own);
  return out;
}
// 円い囲い（砦・馬出）。gapAt：口を開ける向き（ラジアン、0 = +z）、gapW：口の幅（ラジアン）
export function ringWall(rt, cx, cz, r, o = {}) {
  const n = Math.max(6, Math.round((2 * Math.PI * r) / (o.segLen || 5)));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (o.gapAt !== undefined) {
      let d = Math.abs(((a - o.gapAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < (o.gapW || 0.5) / 2) { pts.push(null); continue; }
    }
    pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]);
  }
  // 口のところで線を切って、いくつかの線にする
  const runs = []; let cur = [];
  const order = o.gapAt !== undefined ? rotateToGap(pts) : [...pts, pts[0]];
  for (const p of order) { if (!p) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); }
  if (cur.length > 1) runs.push(cur);
  return runs.flatMap((pp) => wallLine(rt, pp, { ...o, segLen: 999 }));
}
function rotateToGap(pts) {
  const i = pts.indexOf(null);
  return [...pts.slice(i), ...pts.slice(0, i), null];
}
// 壊れた柵の跡（切り株）を置く
export function brokenWall(rt, s) {
  s.stumps = stumps(rt.world, s.seg);
  rt.scene.add(s.stumps);
}
// 柵の破れ目を探す（攻め手が入り込む所）
export function nearestGap(segs, x, z) {
  let gap = null, gd = Infinity;
  for (const s of segs) {
    if (s.alive) continue;
    const d = Math.hypot(x - (s.seg[0] + s.seg[2]) / 2, z - (s.seg[1] + s.seg[3]) / 2);
    if (d < gd) { gd = d; gap = s; }
  }
  return gap;
}
