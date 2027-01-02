// 12/27 力攻めの段取り（共通の部品・kaito の手本 shirozeme_1227_05・06「力攻め・突入」・紙 docs/specs/siege_common_1227.md の「力攻めの段取り」）。
//   一枚の場に同時に起きる事を、今ある共通の部品を束ねて順に進める：
//     竹束の陰から寄せる（taketaba.js addTaba＝玉と矢を本当に止める束）→ 堀を越えてはしごを塀に掛けて登る（siege_ladder.js carryLadder）
//     → 丸太で門を打ち破る（hajo.js makeRam・門の struct の hp を本当に削る）→ 門の内（虎口）へ突入して守りを討つ。
//   守りの側（塀の天端から石・槍で落とす／虎口の道の横矢）は siege1227.js が全戦共通で受け持つ。ここは寄せ手の段取りと任務の一行だけ。
//   本物の兵は一人も足さない（門の内の守りは戦のファイルが自分の作り方で出す＝o.spawnInner）。毎コマの new は無い。
//   戦のファイルからの使い方（上田が最初。ほかの城も同じ形で呼べる）：
//     assaultTabas(rt, 門, 外向き)                      // setup：門の前の道の両脇に竹束の列
//     F.as = makeAssault(rt, { gate, gateAt, out, ladderAt, crews: { ram, ladders }, reserve, crewVia, inner, inside, spawnInner, voices, onStage });
//     F.as.start(); 毎コマ F.as.tick(dt); F.as.text()＝任務の一行／F.as.pin()＝行き先／F.as.done で次の段へ
import { carryLadder, carryAlive, ladderAlive, shoulderLadder } from './siege_ladder.js';
// 1/02 十八回目：寄せる間のはしごを肩に担ぐ見た目（?s27katsugi=0 で前＝塀の下に着くまで はしご無し）
const S27KATSUGI = typeof location === 'undefined' || !/[?&]s27katsugi=0(&|$)/.test(location.search);
// 十九回目：はしごの段のピンは堀の水の手前の岸を指す（塀の下 3.2m は上田では堀の水の中＝本人が水の中で石垣の角に貼り付きカメラが石の中）。?s27pin=0 で前
const S27PIN = typeof location === 'undefined' || !/[?&]s27pin=0(&|$)/.test(location.search);
import { addTaba, tickTabas, patchGunCover } from './taketaba.js';
import { makeRam } from './hajo.js';
import { sfx } from './audio.js';
import { isEn } from './i18n.js';

const fit = (u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.dying && !u.woundOut;
const liveG = (g) => !!g && !g.routed && g.units.some(fit);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 12/31 任務の見直し（kaito「本人がやらないと進まない。何もしなくても段が進むのは不可」）：段の時切れ（hashigoMax など）の時計を、本人が門から 30m の内か塀の内に居る間だけ進める。
//   手を離した照らしで上田の段が 27→128→223 秒と勝手に進んだ（docs/specs/k1231_muryou4_ninmu.md）。?k1231shiro=1 の時だけ
// 1/02 kaito2 フル二（自動の目 1/02 上田 90 秒「はしごで塀に取り付け」にはしごも塀も映らない）：はしごの段の入りに、はしごの組はまだ 50〜90m 後ろ（74 秒＝72m・110m）で、
//   ピンは誰も居ない塀の下（組の立ち所）を指し、馬の本人が先に着いて空の塀の裾で 30 秒待っていた（104 秒でも組は 20〜30m 手前・掛かったはしご 0）。
//   → 組が塀の下（立ち所から 10m の内）へ着くまで、ピンは はしごの組を指す＝本人は組と並んで塀へ寄せ、着いた所ではしごが掛かる。?k0102hp=1 の陰（既定は切＝前と同じ）
const K0102HP = typeof location !== 'undefined' && /[?&]k0102hp=1(&|$)/.test(location.search);
const _crewC = { x: 0, z: 0 };
function crewAt(g) { let n = 0, x = 0, z = 0; for (const u of g.units) if (fit(u) && !u.climb) { n++; x += u.pos.x; z += u.pos.z; } if (!n) return null; _crewC.x = x / n; _crewC.z = z / n; return _crewC; }
const K1231SH = typeof location !== 'undefined' && /[?&]k1231shiro=1(&|$)/.test(location.search);
function segD(px, pz, seg) {
  const ax = seg[0], az = seg[1], dx = seg[2] - ax, dz = seg[3] - az, l2 = dx * dx + dz * dz || 1;
  const f = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - ax - dx * f, pz - az - dz * f);
}

// 門の前の道の両脇に、据えた竹束の列（道の真ん中は空ける＝丸太と人の波の道）。rows＝門からの遠さ・lat＝道の軸からの横
export function assaultTabas(rt, gateAt, out, o = {}) {
  const rows = o.rows || [13, 22], lat = o.lat || [4.4, 7.2], team = o.team ?? 0, W = rt.world, list = [];
  const rot = Math.atan2(-out.x, -out.z);   // 門へ向く
  for (const d of rows) for (const s of [-1, 1]) for (const l of lat) {
    const x = gateAt.x + out.x * d - out.z * s * l, z = gateAt.z + out.z * d + out.x * s * l;
    if (W.walkable && !W.walkable(x, z, W.heightAt(x, z))) continue;
    try { list.push(addTaba(rt, x, z, team, { rot, fixed: true })); } catch (e) { /* 束が置けない所は空ける */ }
  }
  if (list.length) patchGunCover(rt);   // 束の陰の者には前からの矢玉がほとんど当たらない（taketaba.js の今の決まり）
  return list;
}

const TXT = {
  hashigo: ['堀を越え、はしごで塀に取り付け', 'Cross the moat and scale the wall'],
  mon: ['丸太で門を打ち破れ', 'Break the gate with the ram'],
  koguchi: ['門の内へ突入し、虎口の敵を討て', 'Storm the gate and clear the enclosure'],
  // 12/27 夜 kaito「城攻めが約3分で終わる」＝山場を 6〜8 分に：一の門→枡形→二の門→郭の内→城方の逆襲（o.gate2・o.spawnCounter を渡した戦だけ）
  masugata: ['枡形の敵を討て。塀の上の横矢に備えよ', 'Clear the gate yard. Beware fire from the walls'],
  ninomon: ['二の門を打ち破れ', 'Break the second gate'],
  gyakushu: ['城方の逆襲だ。門の外へ切り抜けよ', 'The defenders strike back. Fight your way out of the gate'],
};

export const assaultText = (stage) => { const t = TXT[stage]; return t ? (isEn() ? t[1] : t[0]) : ''; };   // 右上の一行（戦の def.goals5 から）
export function makeAssault(rt, o) {
  const A = rt.army, W = rt.world;
  const gate = o.gate, G = o.gateAt, nx = o.out.x, nz = o.out.z;
  const wallTeam = o.wallTeam ?? gate.team ?? 1, team = o.team ?? 0;
  const V = o.voices || {};
  const inside = o.inside || ((p) => (p.x - G.x) * nx + (p.z - G.z) * nz < -1.5);
  const gateIn = { x: G.x - nx * 3, z: G.z - nz * 3 }, gateOut = { x: G.x + nx * 4, z: G.z + nz * 4 };
  // 二の門（o.gate2 = { struct, at, out, onOpen }）：一の門が破れたら閉まり、枡形の敵を払った後に丸太で破る。無い城は今まで通り 門→虎口
  const g2 = o.gate2 && o.gate2.struct ? o.gate2 : null;
  const gate2Out = g2 ? { x: g2.at.x + g2.out.x * 4, z: g2.at.z + g2.out.z * 4 } : null;
  const yard = o.masugataAt || gateIn, fallback = o.fallback || { x: G.x + nx * 16, z: G.z + nz * 16 };
  const follow = o.follow || [];   // 後に続く味方の組（門が破れたら続いて入り、逆襲で共に退く）
  const txt = (st) => { const t = (o.texts && o.texts[st]) || TXT[st]; return t ? (isEn() ? t[1] : t[0]) : ''; };
  const kills = () => rt.stats?.kills || 0;
  const say = (who, s, at = 0) => { if (!who || !s) return; const st = S.stage; rt.after(at, () => { if (!rt.over && !rt.ended && (S.stage === st || at === 0)) rt.say(who, s, 2.8); }); };
  const S = {
    stage: 'idle', done: false, breached: false, breached2: false, tStart: 0, t0: 0, k0: 0, inT: 0, ladN: 0, ram: null, inner: null, lads: [], _pin: { x: G.x, z: G.z },
    text() { return txt(S.stage); },
    pin() {
      const P = rt.player.u.pos, p = S._pin;
      if (S.stage === 'hashigo') {
        let best = null, bd = 1e9;
        let bx = 0, bz = 0;
        for (const L of S.lads) {
          let q = L.job?.ladder && ladderAlive(L.job.ladder) ? L.spec.foot : L.pinAt;
          if (K0102HP && !L.job && liveG(L.g)) { const c = crewAt(L.g); if (c && d2(c, L.stand) > 10) q = c; }   // 組がまだ塀の下に着いていない：はしごの組を指す
          const d = d2(q, P) - (L.job?.ladder ? 30 : 0); if (d < bd) { bd = d; best = q; bx = q.x; bz = q.z; }
        }
        if (best) { p.x = bx; p.z = bz; return p; }
      }
      const q = S.stage === 'koguchi' ? (o.inner || gateIn) : S.stage === 'masugata' ? yard : S.stage === 'ninomon' ? gate2Out : S.stage === 'gyakushu' ? fallback : gateOut;
      p.x = q.x; p.z = q.z; return p;
    },
    start() {
      if (S.stage !== 'idle') return;
      enter('hashigo'); S.tStart = rt.t;
      // 門は本当に打ち破れる強さにする（丸太の組と本人の刃が hp を削る）
      gate.maxHp = gate.hp = o.gateHp ?? 520; gate.noTarget = false; gate.opened = false;
      // 丸太とはしごの組は、塀の上からの矢玉の下でも掛け終えるまで保つ（suwahara の門破りの組と同じ defMult。数は足さない）
      //   鉄砲の玉は命の下限（一発で深手）を持つので、組の者には「本人でない者からの傷」の割り（takeNonPlayer・army_combat.js の今の口）も掛ける
      for (const g of [o.crews?.ram, ...(o.crews?.ladders || [])]) if (g) tough(g);
      for (const g of follow) if (g) for (const u of g.units) if (u.alive && !u.isPlayer && !u.name && u.takeNonPlayer == null) u.takeNonPlayer = o.followTake ?? 0.22;   // 後に続く組も塀の鉄砲で十秒で溶けない（数は足さない）
      // 竹束を先に立てて寄せる（組の前について動く束。着いたらその場に据える）
      for (const g of [o.crews?.ram, ...(o.crews?.ladders || [])]) if (liveG(g)) {
        const c = g.center(); g._asTabas = [];
        for (const off of [-1.1, 1.1]) { try { g._asTabas.push(addTaba(rt, c.x - nx * 2.2, c.z - nz * 2.2, team, { van: g, dir: { x: -nx, z: -nz }, off, vanDist: 2.2, rot: Math.atan2(-nx, -nz) })); } catch (e) { /* 束無しで寄せる */ } }
      }
      patchGunCover(rt);
      if (liveG(o.crews?.ram)) giveRam(o.crews.ram);
      (o.crews?.ladders || []).forEach((g, i) => {
        const pt = o.ladderAt?.[i]; if (!pt || !liveG(g)) return;
        const stand = { x: pt.x + nx * 3.2, z: pt.z + nz * 3.2 };
        let pinAt = stand;   // 本人のピン：塀の下が堀の底（水の中か、外の岸より 0.8m より低い）なら、外へ 1m ずつ 16m まで探して岸に上がった所の 1.5m 外（戦の頭に一度だけ）
        if (S27PIN) { const h0 = W.heightAt(stand.x, stand.z), wet = (x, z) => W.waterDepthAt?.(x, z) > 0.15; for (let k = 1; k <= 16; k++) { const qx = stand.x + nx * k, qz = stand.z + nz * k; if (W.heightAt(qx, qz) > h0 + 0.8 && !wet(qx, qz)) { pinAt = { x: qx + nx * 1.5, z: qz + nz * 1.5 }; break; } } }
        send(g, stand, () => { g.order = 'hold'; g.anchor = { ...stand }; g.seekRange = 8; }, o.crewVia?.(g));
        S.lads.push({ g, pt, stand, pinAt, spec: ladderSpec(pt), job: null, t: rt.t, set: false, mar: S27KATSUGI ? shoulderLadder(rt, g) : null });
      });
      sfx('taiko', 1); sfx('horagai', 0.5);
      say(V.ally, V.startLine || 'はしごを持て！　堀を越えて塀に取り付け！', 0.4);
      say(V.lord, V.ramLine || '丸太を前へ。門を打ち破れ！', 8.6);
    },
    tick(dt) {
      if (S.stage === 'idle' || S.done) return;
      const P = rt.player.u, mine = kills() - S.k0;
      if (K1231SH) { if (S.peAt !== S.t0) { S.peAt = S.t0; S.pe = 0; } if (inside(P.pos) || d2(P.pos, gateOut) < 30) S.pe += dt; }
      const el = K1231SH ? S.pe : rt.t - S.t0;
      if (S.ram) S.ram.tick(dt);
      if (o.tickTabas !== false) tickTabas(rt, dt);
      // 丸太の組が担ぎ手を半ば失って止まったら、控えの組（o.reserve）か塀の下の組が丸太を拾って続ける（四秒に一度見る）
      if ((!S.breached || (S.stage === 'ninomon' && !S.breached2)) && (!S.ram || S.ram.stopped) && (S.reT = (S.reT || 0) + dt) > 4) {
        S.reT = 0;
        let best = null, bn = 2;
        for (const g of [...(o.reserve || []), ...(o.crews?.ladders || [])]) {
          if (!liveG(g) || g === S.ramG) continue;
          let n = 0; for (const u of g.units) if (fit(u) && !u.climb && !u._carry && !u.mounted && u.type !== 'gun' && u.type !== 'bow') n++;
          if (n > bn) { bn = n; best = g; }
        }
        if (best) { giveRam(best); say(V.ally, V.reRamLine || '丸太を拾え！　門を打ち続けよ！'); }
      }
      // ---- はしご：組が塀の下に着いたら二人が担いで掛ける。倒されたら掛け直す ----
      for (const L of S.lads) if (L.mar) { if (S.breached || L.job || !liveG(L.g)) { L.mar.remove(); L.mar = null; } else L.mar.tick(); }   // 寄せる間の肩のはしご（塀の下で carryLadder に渡したら外す）
      if (!S.breached) for (const L of S.lads) {
        if (L.job) {
          if (!L.set && L.job.phase === 'done' && L.job.ladder) {
            L.set = true; S.ladN++; L.job.ladder.autoUse = true; L.job.ladder.name = isEn() ? 'ladder' : 'はしご';
            // はしごが掛かったら、組は塀・石垣の根まで詰める（はしごを待つ者の脇で、手の空いた者が素手でよじ登る＝siege1227.js ⑬）
            if (liveG(L.g) && L.g.order === 'hold') { L.g.anchor = { x: L.pt.x + nx * 1.4, z: L.pt.z + nz * 1.4 }; L.g.width = Math.max(L.g.width || 3, 6); }
            if (S.ladN === 1) say(V.ally, V.ladderLine || 'はしごが掛かった！　登れ！');
          }
          if (!carryAlive(L.job) && !(L.job.ladder && ladderAlive(L.job.ladder))) { L.job = null; L.set = false; L.t = rt.t - 12; }
          continue;
        }
        if (!liveG(L.g)) continue;
        let near = 0, cx = 0, cz = 0;
        for (const u of L.g.units) if (fit(u) && !u.climb && !u._carry && d2(u.pos, L.stand) < (o.ladPick || 7)) { near++;   /* 1/02 上田：o.ladPick（既定 7m）＝控えの組は段の始めから担ぐ */ cx += u.pos.x; cz += u.pos.z; }
        if (near >= 2 && (near >= 3 || rt.t - L.t > 20)) {
          L.job = carryLadder(rt, { team, from: { x: cx / near, z: cz / near }, to: L.spec, carriers: 2, group: L.g, autoKnock: true, hp: 40 });
          if (L.job) { const y = rt._y3; if (y && y.jobs) y.jobs.push(L.job); }   // 寄せ道具の見た目（siege_yose3d.js）が掛かった梯子を同じ形に替える
        }
      }
      // ---- 埋門からの突き出し（o.umemon = { door（castle_parts.js umemon）, spawn, hpFrac=0.75, after=45, shut=40 }）：丸太が門を四半ほど削った時（か力攻めの始めから after 秒）に、塀の裾の小さな口が開き、守り手が寄せ手の横腹を突く ----
      const um = o.umemon;
      if (um && um.door && !S.umT && !S.breached && (S.stage === 'hashigo' || S.stage === 'mon') && (gate.hp < gate.maxHp * (um.hpFrac ?? 0.75) || rt.t - S.tStart > (um.after ?? 45))) {
        S.umT = rt.t;
        try { um.door.open(); S.sally = um.spawn ? um.spawn() : null; } catch (e) { console.warn(e); S.sally = null; }
        sfx('horagai', 0.6);
        say(V.foe, V.umemonLine || '埋門を開け。寄せ手の横腹を突け！');
        say(V.ally, V.umemonWarn || '横から敵じゃ！　埋門から出て来たぞ！', 3.2);
      }
      if (um && S.umT && um.door.isOpen && rt.t - S.umT > (um.shut ?? 40)) { try { um.door.shut(); } catch (e) { console.warn(e); } S.umOut = S.sally ? S.sally.units.reduce((n, u) => n + (inside(u.pos) ? 0 : 1), 0) : 0; }   // umOut＝口から外へ出た人数（確かめの数）
      if (!S.breached) {
        let open = gate.hp <= 0;
        if (!open && S.stage === 'mon' && el > (o.monMax ?? 95)) open = true;   // 丸太の組が尽きても戦は止めない
        if (!open && inside(P.pos) && d2(P.pos, gateIn) < 5 && !A.nearestEnemy(P, 5, fit)) open = true;   // 塀を越えた本人が門の内を払えば、閂を外す
        if (open) { breach(); return; }
      }
      const cleared = (need) => { const g = S.inner, n0 = S.innerN || 1, left = g ? g.units.reduce((n, u) => n + (fit(u) ? 1 : 0), 0) : 0; return S.inT > 6 && (mine >= need || (g && left <= n0 * 0.4 && mine >= 1)); };
      if (S.stage === 'masugata') {
        // 枡形：一の門の内の四角い庭。三方の塀の上から横矢と石（siege1227.js）。庭の守りを払うと二の門へ
        if (inside(P.pos) || d2(P.pos, G) < 5) S.inT += dt;
        if (cleared(o.innerKills ?? 3) || el > (o.masugataMax ?? 90)) {
          enter('ninomon', S.inT > 6 && mine >= 1);
          const rg = liveG(S.ramG) ? S.ramG : [o.crews?.ram, ...(o.reserve || []), ...(o.crews?.ladders || [])].find(liveG);
          if (rg) giveRam(rg);
          say(V.lord, V.gate2Line || '二の門じゃ。丸太を枡形へ入れよ！', 0.4);
        }
      } else if (S.stage === 'ninomon') {
        if (g2.struct.hp <= 0 || el > (o.ninomonMax ?? 80)) { breach2(); return; }
      } else if (S.stage === 'gyakushu') {
        // 城方の逆襲：埋門・郭の奥から新手が突いて出る。寄せ手は門の外へ退く（退きを札でなく敵の動きで起こす）
        const out = !inside(P.pos) && d2(P.pos, G) > 8;
        const elr = rt.t - S.t0;   // 逆襲は門の外へ退く段なので、本人が離れても実の時で進める（K1231SH の外）
        if (elr > (o.counterMax ?? 55) || (out && elr > (o.counterMin ?? 25))) finish(mine >= 1);
      } else if (S.stage === 'hashigo') {
        const over = inside(P.pos);
        if ((S.ladN >= 1 && (over || (mine >= 2 && el > 30))) || el > (o.hashigoMax ?? 75)) { if (!S.breached) enter('mon', over || mine >= 2); }
      } else if (S.stage === 'koguchi') {
        if (inside(P.pos) || d2(P.pos, G) < 5) S.inT += dt;
        if (cleared(o.innerKills ?? 3) || el > (o.koguchiMax ?? 85)) {
          const by = S.inT > 6 && mine >= 1;
          if (o.spawnCounter) counter(by); else finish(by);
        }
      }
    },
  };
  function tough(g) { g.defMult = Math.max(g.defMult || 1, o.crewDef ?? 3); const k = o.crewTake ?? 0.22; for (const u of g.units) if (u.alive && !u.isPlayer && !u.name) u.takeNonPlayer = u.takeNonPlayer != null ? Math.min(u.takeNonPlayer, k) : k; }
  function giveRam(rg) {
    const two = S.stage === 'ninomon', tg = two ? g2.struct : gate, at = two ? gate2Out : gateOut;   // 今打つ門（一の門か二の門）
    const hit = () => (tg.alive && !(two ? S.breached2 : S.breached) ? tg : null); hit.gateOnly = true;
    tough(rg);
    send(rg, at, () => { rg.order = 'assault'; rg.assault = hit; rg.focus = tg; }, two ? (inside(rg.center()) ? null : [gateOut, gateIn]) : d2(rg.center(), gateOut) > 30 ? o.crewVia?.(rg) : null);
    if (S.ram) { S.ram.mesh.visible = false; rt.scene.remove(S.ram.mesh); for (const q of [gate, g2 && g2.struct]) if (q && q._ramMesh === S.ram.mesh) q._ramMesh = null; S.ram = null; }
    if (!tg._ramMesh) S.ram = makeRam(rt, { group: rg, gate: { struct: tg, get breached() { return two ? S.breached2 : S.breached; } }, kind: '丸太' });
    S.ramG = rg;
  }
  function finish(by) { S.done = true; const prev = S.stage; S.stage = 'done'; if (o.onStage) o.onStage('done', prev, by); }
  function toInner(to, via) { for (const g of [o.crews?.ram, ...(o.crews?.ladders || []), ...follow]) if (liveG(g)) { g.assault = null; send(g, to, () => { g.order = 'attack'; g.anchor = { ...to }; g.seekRange = 24; }, via); } }
  function breach2() {
    S.breached2 = true;
    const s2 = g2.struct, by = s2.hp <= 0;
    s2.hp = 0; s2.opened = true; s2.alive = !S.breached2;   // 門の扉（当たりの struct）を開ける。兵ではない＝army.kill の道の外
    sfx('gateBreak', 1); sfx('taiko', 0.9);
    try { if (g2.onOpen) g2.onOpen(); } catch (e) { console.warn(e); }
    enter('koguchi', by && d2(rt.player.u.pos, g2.at) < 30);
    S.inT = 0;
    try { S.inner = o.spawnInner2 ? o.spawnInner2() : null; } catch (e) { console.warn(e); S.inner = null; }
    S.innerN = S.inner ? S.inner.units.length : 0;
    toInner(o.inner || gateIn, [gate2Out]);
    say(V.ally, V.breach2Line || '二の門も破れた！　郭の内へ！');
  }
  function counter(by) {
    enter('gyakushu', by);
    try { S.counter = o.spawnCounter(); } catch (e) { console.warn(e); S.counter = null; }
    sfx('horagai', 0.9); sfx('taiko', 1);
    // 寄せ手の組は門の外へ退く（逆襲に押し出される）
    for (const g of [o.crews?.ram, ...(o.crews?.ladders || []), ...follow]) if (liveG(g)) { g.assault = null; send(g, fallback, () => { g.order = 'hold'; g.anchor = { ...fallback }; g.seekRange = 10; }, g2 && S.breached2 && inside(g.center()) ? [gateIn, gateOut] : [gateOut]); }
    say(V.foe, V.counterLine || '今ぞ。埋門を開け、寄せ手を堀へ追い落とせ！');
    say(V.ally, V.fallLine || '逆襲じゃ！　門の外へ退け！', 4.5);
  }
  function enter(st, byPlayer = false) {
    const prev = S.stage;
    S.stage = st; S.t0 = rt.t; S.k0 = kills();
    if (o.onStage) o.onStage(st, prev, byPlayer);
    // 新手（o.refill）：門の内へ入るたびに、後ろから味方の新手が続いて来る（kaito の目「空っぽ」＝人数の札に見合う兵が行き先に居る）。戦が見えない所から歩かせて出す
    if (o.refill && (st === 'mon' || st === 'masugata' || st === 'ninomon' || st === 'koguchi') && !(st === 'mon' && S.breached)) {
      let g = null; try { g = o.refill(st); } catch (e) { console.warn(e); }
      if (g) {
        follow.push(g);
        const k = o.followTake ?? 0.22; for (const u of g.units) if (u.alive && !u.isPlayer && !u.name) u.takeNonPlayer = u.takeNonPlayer != null ? Math.min(u.takeNonPlayer, k) : k;
        const to = st === 'koguchi' ? (o.inner || gateIn) : st === 'mon' ? { x: G.x + nx * 9, z: G.z + nz * 9 } : yard;
        send(g, to, () => { g.order = 'attack'; g.anchor = { ...to }; g.seekRange = 24; }, [...(o.crewVia?.(g) || []), ...(st === 'mon' ? [] : [gateOut]), ...(st === 'koguchi' && g2 ? [gateIn, gate2Out] : [])]);
      }
    }
  }
  function breach() {
    S.breached = true;
    const by = gate.hp <= 0 || inside(rt.player.u.pos);
    gate.hp = 0; gate.opened = true; gate.alive = !S.breached;   // 門の扉（当たりの struct）を開けたままにする。兵ではない＝army.kill の道の外
    sfx('gateBreak', 1); sfx('taiko', 0.9);
    if (S.stage !== 'mon') enter('mon', false);
    if (o.onBreach) o.onBreach();
    if (g2) { const s2 = g2.struct; s2.alive = true; s2.opened = false; s2.noTarget = false; s2.maxHp = s2.hp = o.gate2Hp ?? o.gateHp ?? 520; }   // 二の門を閉ざす
    enter(g2 ? 'masugata' : 'koguchi', by && d2(rt.player.u.pos, G) < 30);
    S.inT = 0;
    try { S.inner = o.spawnInner ? o.spawnInner() : null; } catch (e) { console.warn(e); S.inner = null; }
    S.innerN = S.inner ? S.inner.units.length : 0;
    toInner(g2 ? yard : (o.inner || gateIn), [gateOut]);
    say(V.ally, V.breachLine || '門が破れた！　突っ込め！');
    say(V.foe, V.innerLine || '虎口に入れてから討て。横矢を掛けよ', 6);
  }
  function send(g, p, then, via) {
    const route = [...(via || []), p]; let leg = 0;
    g.keepMoveOrder = true; g.march = false; g.focus = null; g.fixed = false;
    g.order = 'move'; g.dest = { ...route[0] }; g.speed = Math.max(g.speed || 0, 4.2);
    g.onArrive = function adv(q) {
      if (q.order !== 'move') return;
      if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = adv; return; }
      q.dest = null; q.keepMoveOrder = false; q.onArrive = null;
      if (q._asTabas) { for (const tb of q._asTabas) { tb.van = null; tb.fixed = true; } q._asTabas = null; }   // 着いた所に束を据える
      then();
    };
  }
  function ladderSpec(pt) {
    let s = null, bd = 6;
    for (const q of A.structs) {
      if (!q.alive || !q.seg || q.team !== wallTeam || q === gate || !/塀|柵|石垣|土塁/.test(q.name || '')) continue;
      const d = segD(pt.x, pt.z, q.seg); if (d < bd) { bd = d; s = q; }
    }
    const foot = { x: pt.x + nx * 1.8, z: pt.z + nz * 1.8 };
    const top = s && typeof A.wallTop === 'function' ? A.wallTop(s, pt.x, pt.z) : W.heightAt(pt.x, pt.z) + 2.6;
    const landing = { x: pt.x - nx * 2.2, z: pt.z - nz * 2.2 }; landing.y = W.heightAt(landing.x, landing.z);
    return { foot, topY: top + 0.1, topX: pt.x, topZ: pt.z, landing };
  }
  return S;
}
