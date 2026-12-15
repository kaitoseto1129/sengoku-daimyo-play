// perch.js … 櫓門・隅櫓・物見櫓の上の守り（城攻め共通）。
// buildCastlePlan が建てた C.towers（隅櫓・物見櫓）と C.gateObjs（櫓門）の床に、本物の鉄砲・弓の兵を少数立たせる。
// 兵は床の上に据え（u.perch。units.js が毎コマ足もとを止める）、近づく攻め手を撃ち下ろす。
// 床へ登って斬る・下から撃って落とせる。上の兵がいなくなれば、その櫓は「落ちた」と記録され、門前が楽になる。
// 本物の数は少なく（隅櫓3・櫓門3・物見2。画質低は一つ減らす）、butai.js の本物の枠（rt.__perchReal）から引く。
import { FL } from './floors.js';
import { S as SETTINGS } from './settings.js';
import { FACTION } from './units_data.js';
// 12/12 F08：櫓の守りを束で描く。12/12 司令塔「部品の体に見えてしまう番兵だけに絞る（骨の人は変えない）」＋新しい直しは既定で切：
//   ?f08yagura=0＝切（12/12 より前）／既定（=1）＝骨の人で描かれていない時だけ束（骨の人の割り振りは前と同じ）／?f08yagura=2＝12/12 の形（遠くの骨の人も束へ）
const F08_YAGURA = (() => { const m = typeof location !== 'undefined' && /[?&]f08yagura=([012])(&|$)/.exec(location.search); return !m || m[1] === '1' ? 'soft' : m[1] === '2'; })();   // 12/12 司令塔の判断：既定＝soft（入り）・=0 で前・=2 で 12/12 以前の束の形

const MIX = { sumi: ['gun', 'gun', 'bow'], gate: ['gun', 'gun', 'bow'], monomi: ['bow', 'gun'] };

function deckSpots(d, n) {
  const hx = Math.abs(d.x1 - d.x0) / 2, hz = Math.abs(d.z1 - d.z0) / 2;
  const r = d.rot || 0, c = Math.cos(r), s = Math.sin(r);
  const alongX = hx >= hz, half = alongX ? hx : hz, step = Math.min(1.5, (half * 1.6) / Math.max(1, n - 1));
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * step;
    const lx = alongX ? t : 0, lz = alongX ? 0 : t;
    out.push({ x: d.cx + lx * c - lz * s, z: d.cz + lx * s + lz * c, y: d.y });
  }
  return out;
}

function collectPosts(C) {
  const posts = [];
  for (const t of C.towers || []) {
    const id = t.decks ? t.decks[t.decks.length - 1] : t.deckId;
    if (id == null || !FL.decks[id]) continue;
    posts.push({ id: t.id || `tower${posts.length}`, name: t.kind === 'sumi' ? '隅櫓' : '物見櫓', kind: t.kind === 'sumi' ? 'sumi' : 'monomi', deckId: id, spots: t.loopSpots });
  }
  const one = (o, id) => { if (o && o.deckId != null && FL.decks[o.deckId]) posts.push({ id, name: '櫓門', kind: 'gate', deckId: o.deckId, spots: o.loopSpots }); };
  for (const [k, g] of Object.entries(C.gateObjs || {})) {
    if (!g) continue;
    if (g.inner || g.outer) { one(g.inner, `${k}_inner`); one(g.outer, `${k}_outer`); }
    else one(g, k);
  }
  return posts;
}

// C：buildCastlePlan の戻り。o.team：守りの側（既定 1）。o.n：一つの櫓の人数の上限（既定 3）。o.look：兵の装い（旗など）
export function makePerchGuards(rt, C, o = {}) {
  const team = o.team ?? 1;
  const low = false;
  const posts = collectPosts(C);
  const P = { posts, team, started: false, fallen: {}, t: 0, total: 0 };
  rt.perch = P;

  function start() {
    P.started = true;
    const A = rt.army;
    const ref = A.groups.find((g) => g.team === team && g.units.length);
    // 家の決まらない櫓の守りは、その側の家（豊臣・徳川編の noOda・戦の sides）に。前は敵なら誰でも武田で、一宮城の長宗我部の櫓に花菱が立った（K365 11/18）
    const S = rt.def?.sides?.[team === 1 ? 'b' : 'a'], sideFac = [A.noOda?.[team === 1 ? 1 : 0], S?.faction, S?.mon].find((k) => k && FACTION[k]);
    const faction = o.faction || (ref && ref.faction) || sideFac || (team === 1 ? 'takeda' : 'oda');
    let total = 0;
    for (const p of posts) {
      const mix = MIX[p.kind];
      const n = Math.max(1, Math.min(o.n ?? 3, mix.length) - (low && p.kind !== 'monomi' ? 1 : 0));
      const d = FL.decks[p.deckId];
      // 中に入れる櫓（naka.js）は、格子窓のすぐ内に立たせ、外を向かせる（窓から姿と筒先が見える。kaito 10/2）
      const spots = p.spots && p.spots.length >= n ? p.spots.slice(0, n) : deckSpots(d, n);
      const g = A.addGroup({ team, faction, name: `${p.name}の守り`, order: 'hold', anchor: { x: d.cx, z: d.cz }, facing: spots[0].heading ?? 0, morale: 100, noRout: true, aggro: 2 });
      const list = mix.slice(0, n).map((type, i) => ({ type, n: 1, o: { ...(o.look || {}), x: spots[i].x, z: spots[i].z } }));
      const us = A.spawn(g, list);
      us.forEach((u, i) => {
        u.pos.set(spots[i].x, spots[i].y, spots[i].z); u.perch = { x: spots[i].x, y: spots[i].y, z: spots[i].z }; u.mesh.position.copy(u.pos);
        // 12/12 F08（1.11「遠くの角ばった兵」）：櫓・櫓門の守りは、骨の人の枠（携帯十六）から外れると部品の体（箱の人形）で櫓の上に立っていた（一宮 c06：7〜80m に 6 人）。
        //   真田丸の武者走り・木津川の舟と同じく、台の高さのまま焼いた束で描く（形・色・数は同じ。描き方だけ）。?f08yagura=0 で前
        u.perchVat = F08_YAGURA;
        if (spots[i].heading != null) { u.heading = spots[i].heading; u.mesh.rotation.y = u.heading; }
      });
      p.group = g; total += us.length;
    }
    rt.__perchReal = total;
    P.total = total;
  }

  P.tick = (dt) => {
    if (!rt.army) return;
    if (!P.started) { start(); return; }
    P.t += dt;
    if (P.t < 1) return;
    P.t = 0;
    for (const p of posts) {
      if (!p.group || P.fallen[p.id]) continue;
      if (p.group.count === 0) {
        P.fallen[p.id] = true;
        rt.__siegeLog = rt.__siegeLog || [];
        rt.__siegeLog.push(`${Math.round(rt.t || 0)}s ${p.name}（${p.id}）の上の守りがいなくなった`);
      }
    }
  };
  return P;
}
