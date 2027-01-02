// 場面の据え（kaito 12/31 志賀の陣「敵がいない。城を守る場面になっても敵が城を攻めてこない。味方は森可成も含めて後ろの方にいて、全然劣勢な感じがしない。
//   森可成が少人数で前に立ち、敵に囲まれながら敵を倒していく所を見たかった。本来こうなのに戦ではこうなってない、が各戦にまだたくさんある」）
//   戦ごとに継がず一か所で：本来の場面の表（basho_hyo.js）を一秒ごとに今の段で照らし、表と違う所を「今居る兵」で寄せ直す。兵は足さない・強さも変えない
//   （本物の兵の上限 250・描く回数・記憶は変わらない）。やる事は四つ：
//     ① 場所（place.enemy）：城・陣・町の輪に敵が足りなければ、近い順に手の空いた敵の組をその場所へ寄せる（攻めて来ない城・敵のいない町を無くす）
//     ② 将が前に立つ（shou.front / nearEnemy）：名の有る味方の将の手を、一番近い敵の塊へ進ませる（兵の後ろに居させない）
//     ③ 将が囲まれる（shou.enemy30）：将の 30m に敵が足りなければ、近い敵の組をその将へ寄せる
//     ④ 少人数（shou.ally30max）：将の 30m に味方が多すぎる時、将の手でない味方の組を一段うしろ（敵と逆の側）へ下げる＝将が前に出て見える
//     山場（okosu）：その段に入ったら一度、表の場所に火を置き旗を立てる（町が焼ける）
//     ⑤ 本人の周り（enemy100・ally30）：本人の 100m の敵が足りなければ敵の組を寄せ、30m に味方が居なければ近い味方の組を本人の脇へ付ける（一人で戦わせない）
//   動かさない組：伏兵・隠した組・本陣・大将・旗本・馬廻・筋書きが道を歩かせる組（noAI の path/move）・櫓や塀の内の守り・波をまとめて待つ組（wave_gather）・出所から歩いて来る途中の組（spawn_hide）。
//   止める：?basho=0（全部）・def.noBasho。数え：rt._basho（寄せた回数・組の数。bot の記録と関所の確かめ用）
import { BASHO } from './basho_hyo.js';
import { cpStep } from './battle_checkpoint.js';

const OFF = typeof location !== 'undefined' && /[?&]basho=0(&|$)/.test(location.search);
const GAP = 12;          // 同じ的への寄せは 12 秒に一度（着くまで待つ。8 秒は行き先の付け替えが増えて町口の敵が減った）
const MAX_G = 5;         // 一度に寄せる組は五つまで（まとまって来る・一斉に全部を動かさない。志賀の組は二〜十人と小さく、三つでは囲みに足りなかった）
const FAR = 260;         // これより遠い組は呼ばない（歩いて一分を超える）
const HQ = /本陣|旗本|馬廻|馬印/;

const d2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const live = (u) => u.alive && !u.gone && !u.isStruct && !u.civ && u.pos;

function freeFoe(g, my) {
  if (g.team === my || g.routed || !g.count || g.count < 3 || g.civ || g.people || g.hidden || g.ambush || g.interiorHold || g.honjin || g.isTaisho ||
      g.noEngage || g.retreatOnly || g.peaceful || g.isRunner || g._k781Hold || g._hideWalk || g.noBasho || HQ.test(g.name || '')) return false;
  if (g.noAI && (g.order === 'path' || g.order === 'move')) return false;   // 筋書きが道を歩かせている組（lull_push.js と同じ訳）
  return true;
}
function freeAlly(g, my, P) {
  if (g.team !== my || g.routed || !g.count || g.count < 2 || g.civ || g.people || g.hidden || g.interiorHold || g.honjin || g.isTaisho || g.noBasho ||
      g === P.group || g.isSquad || g.playerSquad || HQ.test(g.name || '')) return false;
  if (g.noAI && (g.order === 'path' || g.order === 'move')) return false;
  return true;
}

// 敵の組を的（場所か人）へ寄せる。need＝あと何人ほしいか。返り＝寄せた組の数
function pushFoes(rt, S, key, tx, tz, r, need, focus, my) {
  const t = rt.t || 0, A = rt.army;
  if (need <= 0 || t - (S.at[key] ?? -1e9) < GAP) return 0;
  const list = [];
  for (const g of A.groups) {
    if (!freeFoe(g, my)) continue;
    if (g._basho && g._basho.key === key && t - g._basho.t < 40) { need -= g.count; continue; }   // もうここへ向かっている
    if (g._basho && t - g._basho.t < 20) continue;                                                // 別の的へ寄せたばかり
    const c = g.center(); if (!c || !Number.isFinite(c.x)) continue;
    const d = d2(c, tx, tz);
    if (d <= r || d > FAR) continue;
    list.push({ g, d });
  }
  if (need <= 0 || !list.length) return 0;
  list.sort((a, b) => a.d - b.d);
  let k = 0;
  for (const { g, d } of list) {
    if (need <= 0 || k >= MAX_G) break;
    g.stay = false; g.fixed = false; g.march = false; g.path = null;
    if (focus && focus.alive) { g.order = 'attack'; g.focus = focus; g.dest = null; }
    else { g.order = 'move'; g.focus = null; g.dest = { x: tx, z: tz }; g._bashoGo = { x: tx, z: tz, r }; }
    g.seekRange = Math.max(g.seekRange || 0, Math.min(FAR, d + 15)); g.aggro = Math.max(g.aggro || 0, 18);
    g._basho = { key, t };
    need -= g.count; k++;
  }
  if (k) { S.at[key] = t; S.n++; S.groups += k; }
  return k;
}

export function bashoTick(rt) {
  if (OFF || !rt || rt.def?.noBasho || rt.over || rt.disposed) return;
  const tb = BASHO[rt.def?.key] || BASHO[rt.def?.id]; if (!tb || !tb.ugoku) return;   // 量って確かめた戦（ugoku）だけ動かす。ほかの戦の表は関所が量るだけ
  const t = rt.t || 0, S = rt._basho || (rt._basho = { next: 0, n: 0, groups: 0, mae: 0, sage: 0, tomo: 0, at: {}, by: new Map() });
  if (t < S.next) return;
  S.next = t + 1;
  const P = rt.player?.u, A = rt.army;
  if (!P || !P.alive || !P.pos || !A) return;
  if (rt.flags?.beforeWar || rt.flags?.ending || rt._prologue || (rt.prelude && rt.prelude !== 'done') || rt.hud?.introWaiting || rt.phase === 'brief' || rt.paused || rt.aftermath || rt.withdrawal || t < 8) return;
  let st; try { st = cpStep(rt); } catch (e) { st = null; }
  st = String(st ?? rt.flags?.step ?? rt.phase ?? '-');
  const D = tb.dan.find((x) => (Array.isArray(x.at) ? x.at : [x.at]).map(String).includes(st));
  if (!D) return;
  const my = P.team ?? 0, en = [], al = [];
  for (const u of A.units) { if (!live(u) || u.isPlayer) continue; (u.team === my ? al : en).push(u); }
  const cnt = (arr, x, z, r) => { let n = 0; const rr = r * r; for (const u of arr) { const dx = u.pos.x - x, dz = u.pos.z - z; if (dx * dx + dz * dz <= rr) n++; } return n; };
  const nearest = (arr, x, z, max = 1e9) => { let b = null, m = max; for (const u of arr) { if (u.fleeing || u.noTarget) continue; const d = d2(u.pos, x, z); if (d < m) { m = d; b = u; } } return b ? { u: b, d: m } : null; };

  // 組がその場所へ着いたら、あとは斬り合いへ（move のまま突っ立たない）
  for (const g of A.groups) { const q = g._bashoGo; if (!q) continue; const c = g.center(); if (!c || g.order !== 'move' || d2(c, q.x, q.z) <= q.r * 0.8) { if (g.order === 'move') { g.order = q.then || 'attack'; g.dest = null; if (q.then === 'hold') g.stay = true; } g._bashoGo = null; } }

  // ① 場所が攻められている（表の並びの順＝先に書いた場所が先に敵を取る）。enemy＝輪の内・enemy2＝輪の 2 倍の内・enemyNear＝一番近い敵が何 m 以内
  for (const p of D.place || []) {
    const ring = tb.places?.[p.at]; if (!ring) continue;
    const f = nearest(al, ring[0], ring[1], ring[2] * 1.2);
    if (p.enemy > 0) { const have = cnt(en, ring[0], ring[1], ring[2]); if (have < p.enemy) pushFoes(rt, S, 'p:' + p.at, ring[0], ring[1], ring[2], p.enemy - have, f ? f.u : null, my); }
    if (p.enemy2 > 0) { const have = cnt(en, ring[0], ring[1], ring[2] * 2); if (have < p.enemy2) pushFoes(rt, S, 'p2:' + p.at, ring[0], ring[1], ring[2] * 2, p.enemy2 - have, null, my); }
    if (p.enemyNear > 0) { const n = nearest(en, ring[0], ring[1]); if (!n || n.d > p.enemyNear) pushFoes(rt, S, 'pn:' + p.at, ring[0], ring[1], Math.max(8, p.enemyNear), 12, f ? f.u : null, my); }
  }

  // 山場を起こす（表の okosu）：その段に入ったら一度だけ。fire＝その場所に火と黒い煙（町が焼ける・陣が焼ける）。旗（flag）を立てて関所が量れるようにする
  for (const o of tb.okosu || []) {
    if (S.okita?.[o.name]) { if (o.flag && rt.flags && !rt.flags[o.flag]) rt.flags[o.flag] = true; continue; }   // 段の替わりで筋書きが旗を倒しても、起きた事は起きたまま
    if (!(Array.isArray(o.at) ? o.at : [o.at]).map(String).includes(st)) continue;
    (S.okita || (S.okita = {}))[o.name] = t;
    if (o.unless && rt.flags?.[o.unless]) continue;   // 戦の筋書きがもう起こしていれば重ねない
    try {
      for (const q of o.fire || []) rt.world?.addFire?.(q[0], q[1], { size: q[2] || 4, h: 3.5, blackSmoke: true });
      if (o.flag && rt.flags) rt.flags[o.flag] = true;
      if (o.say) rt.say?.(o.say[0], o.say[1], 3);
    } catch (e) { /* 火が置けなくても戦は進む */ }
  }

  // ②③④ 将
  for (const h of D.shou || []) {
    let u = S.by.get(h.name); if (!u || !u.alive) { u = A.units.find((q) => q.name === h.name && q.alive); if (u) S.by.set(h.name, u); }
    if (!u || !u.alive || !u.pos || u.team !== my || h.alive === false) continue;
    const g = u.group, foe = nearest(en, u.pos.x, u.pos.z, 170);
    // ② 前に立つ：敵まで nearEnemy（無ければ 10m）より遠ければ、将の手を一番近い敵へ掛からせる
    const want = h.nearEnemy ?? (h.front ? 10 : null);
    if (want != null && foe && foe.d > want && g && !g.routed && !(g.noAI && (g.order === 'path' || g.order === 'move'))) {
      if (g._bashoMae !== foe.u || g.order !== 'attack') {
        g.stay = false; g.fixed = false; g.march = false; g.path = null; g.dest = null; g.order = 'attack'; g.focus = foe.u;
        g.seekRange = Math.max(g.seekRange || 0, Math.min(170, foe.d + 15)); g.aggro = Math.max(g.aggro || 0, 30);
        g._bashoMae = foe.u; S.mae++;
      }
    }
    // ③ 囲まれる
    if (h.enemy30 > 0) { const have = cnt(en, u.pos.x, u.pos.z, 30); if (have < h.enemy30) pushFoes(rt, S, 's:' + h.name, u.pos.x, u.pos.z, 30, h.enemy30 - have, u, my); }
    // ④ 少人数：将の手でない味方の組を、敵と逆の側へ一段（28m）下げる。段ごと・組ごとに一度だけ
    if (h.ally30max != null && foe && cnt(al, u.pos.x, u.pos.z, 30) > h.ally30max + 1) {
      const dx = u.pos.x - foe.u.pos.x, dz = u.pos.z - foe.u.pos.z, L = Math.hypot(dx, dz) || 1;
      for (const q of A.groups) {
        if (q === g || !freeAlly(q, my, P) || q._bashoSage === st) continue;
        if (q.units?.some((m) => m.name && m.type === 'busho')) continue;   // ほかの名の有る将の手は動かさない
        const c = q.center(); if (!c || d2(c, u.pos.x, u.pos.z) > 32) continue;
        const to = { x: c.x + dx / L * 28, z: c.z + dz / L * 28 };
        q._bashoSage = st; q.stay = false; q.march = false; q.path = null; q.focus = null; q.order = 'move'; q.dest = to;
        if (q.anchor && q.fixed) { q.anchor = { ...q.anchor, x: to.x, z: to.z }; }
        q._bashoGo = { x: to.x, z: to.z, r: 6, then: 'hold' }; S.sage++;
      }
    }
  }

  // ⑤ 本人の周り
  // 場所を攻める段（place.enemy が有る）では、敵を本人へ呼ばない（町や城を攻める敵を、歩き回る本人が引き剥がさない）
  if (D.enemy100 > 0 && !(D.place || []).some((p) => p.enemy > 0)) { const have = cnt(en, P.pos.x, P.pos.z, 100); if (have < D.enemy100) pushFoes(rt, S, 'me', P.pos.x, P.pos.z, 60, D.enemy100 - have, P, my); }
  if (D.ally30 > 0 && cnt(al, P.pos.x, P.pos.z, 30) < D.ally30 && t - (S.at.tomo ?? -1e9) >= 20) {
    const list = [];
    for (const q of A.groups) {
      if (!freeAlly(q, my, P)) continue;
      if (q.units?.some((m) => m.name && m.type === 'busho' && m.alive && (D.shou || []).some((h) => h.name === m.name))) continue;   // 表が前に立たせる将の手は動かさない
      if (q.order === 'hold' && !q._bashoSage) continue;   // 櫓・木戸・曲輪で持ち場を守る組は呼ばない（櫓の上から降ろさない）
      const c = q.center(); if (!c) continue; const d = d2(c, P.pos.x, P.pos.z);
      if (d < 14 || d > 120) continue;
      list.push({ q, d });
    }
    list.sort((a, b) => a.d - b.d);
    let need = D.ally30 - cnt(al, P.pos.x, P.pos.z, 30), k = 0;
    for (const { q } of list) {
      if (need <= 0 || k >= 1) break;
      const a = Math.atan2(q.center().x - P.pos.x, q.center().z - P.pos.z);
      q.stay = false; q.fixed = false; q.march = false; q.path = null; q.focus = null; q.order = 'move'; q.dest = { x: P.pos.x + Math.sin(a) * 8, z: P.pos.z + Math.cos(a) * 8 };
      q._bashoGo = { x: q.dest.x, z: q.dest.z, r: 8 }; need -= q.count; k++;
    }
    if (k) { S.at.tomo = t; S.tomo += k; }
  }
}
