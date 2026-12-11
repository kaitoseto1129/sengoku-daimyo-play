// ======================================================================
// 弓・鉄砲を三倍に・「槍、前へ」で撃ち手は後ろへ（kaito 12/09 関ヶ原「弓・鉄砲を今の3倍に。前線が崩れたら『槍、前へ』で遠くから撃つ者は後ろへ下がる。
//   本陣の近くはしっかり構えて動かない」）
//   ① rangedList：隊の兵の表の鉄砲・弓を三倍に。足りない分は同じ隊の名の無い槍足軽から持ち替える（人数の合計は変えない＝重さは同じ）。
//      槍が無くならないよう、持ち替えるのは槍足軽の六割まで。名のある者・o.keep の行は触らない。
//   ② check：鉄砲・弓は敵が遠い間は前の列（army_groups.js gunsForward・K360④）。敵が 18m 内に寄ったら一度だけ、
//      槍の者を前の列へ、撃ち手を後ろの列へ入れ替え、組頭が「槍、前へ！」。敵が 50m 外へ離れて八秒たてば、また撃ち手を前へ。
//      本陣の旗本（hold で動かない隊）は入れ替えても持ち場を動かない（持ち場の中で列だけ替える）。
//   関ヶ原で作り、12/10 kaito「弓と鉄砲を3倍、これは全部の戦でそうだよ」で既定を全戦に（町・道場・def.noYariMae の戦は除く）。
//   ?yarimae=0 で前（全戦で切る）・?yarimae=k06 で前の関ヶ原だけ。
// 入れ方：bhelp.js の enemyGroup・allyGroup が rangedList、army_groups.js の shapeGroup が check、battle.js の update が tick。
// ======================================================================
const Q = typeof location !== 'undefined' ? location.search : '';
const OFF = /[?&]yarimae=0(&|$)/.test(Q);
const ONLY = /[?&]yarimae=k06(&|$)/.test(Q);   // 前の形（関ヶ原だけ）
export const ON_IDS = new Set(['k06_sekigahara']);
const MUL = 3;          // 撃ち手の倍
const SWAP_MAX = 0.6;   // 槍足軽から持ち替える上限
const NEAR = 18;        // 敵がこの内に来たら「槍、前へ」
const CLEAR = 50;       // この外へ離れて
const CLEAR_T = 8;      // この秒たてば撃ち手を又前へ
const HEAR = 70;        // 本人がこの内なら叫びが聞こえる
const GAP = 7;          // 叫びの間（秒）
const LINES = ['槍、前へ！', '鉄砲は下がれ！　槍、前へ出よ！', '槍衾、構え！　撃ち手は後ろへ！', '弓は退け、槍を揃えよ！'];

export const on = (rt) => !OFF && !!rt?.def && !rt.def.town && !rt.def.dojo && !rt.def.noYariMae && (!ONLY || ON_IDS.has(rt.def.key || rt.def.id));
const free = (e) => e && !(e.o && (e.o.name || e.o.keep || e.o.ashiTaisho || e.o.noGun));

// ① 兵の表（[{ type, n, o }]）の鉄砲・弓を三倍に
export function rangedList(rt, list) {
  if (!Array.isArray(list) || !on(rt)) return list;
  let gun = 0, bow = 0, ashi = 0;
  for (const e of list) {
    if (!e) continue;
    const n = e.n ?? 1;
    if (e.type === 'gun') gun += n; else if (e.type === 'bow') bow += n;
    else if (e.type === 'ashigaru' && free(e)) ashi += n;
  }
  if (!(gun + bow) || !ashi) return list;
  let take = Math.min((MUL - 1) * (gun + bow), Math.floor(ashi * SWAP_MAX));
  if (take <= 0) return list;
  let tg = Math.round(take * gun / (gun + bow));
  const total = take;
  const out = [];
  for (const e of list) {
    if (!e || e.type !== 'ashigaru' || !free(e) || take <= 0) { out.push(e); continue; }
    const n = e.n ?? 1;
    const k = Math.min(take, Math.max(0, Math.round(n * total / ashi)) || 1, n);
    const kg = Math.min(k, tg), kb = k - kg;
    take -= k; tg -= kg;
    if (n - k > 0) out.push({ ...e, n: n - k });
    if (kg) out.push({ ...e, type: 'gun', n: kg });
    if (kb) out.push({ ...e, type: 'bow', n: kb });
  }
  return out;
}

const shooter = (u) => (u.type === 'gun' || u.type === 'bow') && !u.sidearm;
const movable = (g, u) => u.alive && !u.gone && !u.isPlayer && !u.name && !u.stdHeld && u !== g.leader && u.type !== 'busho' && !u.mounted && u.slot >= 0;

// 列の入れ替え：front が前の列（小さい番号）へ
function reorder(g, front) {
  const us = g.units.filter((u) => movable(g, u));
  const a = us.filter(front), b = us.filter((u) => !a.includes(u));
  if (!a.length || !b.length) return false;
  const slots = us.map((u) => u.slot).sort((x, y) => x - y);
  let i = 0;
  for (const u of a) u.slot = slots[i++];
  for (const u of b) u.slot = slots[i++];
  g._fitAt = 0;
  return true;
}

// ② 隊ごと（army_groups.js shapeGroup から。半秒に一度）
export function check(army, g) {
  if (!army._yariMae || !g || g.isPlayerSquad || g.isGun || g.routed || g.civ || g.cav || g.cavShare > 0.1 || !g.count) return;
  if (g._ymAt > army.time) return;
  g._ymAt = army.time + 0.5;
  if (!g._ymOn) {
    if (!g._gunFwd || !army.foeNear(g, NEAR)) return;
    if (!g.units.some((u) => u.alive && shooter(u))) return;
    if (!reorder(g, (u) => !shooter(u))) return;
    g._ymOn = true; g._ymClr = 0;
    if (army._yariQ && army._yariQ.length < 8) army._yariQ.push(g);
    return;
  }
  if (army.foeNear(g, CLEAR)) { g._ymClr = 0; return; }
  g._ymClr = (g._ymClr || 0) + 0.5;
  if (g._ymClr < CLEAR_T) return;
  g._ymOn = false; g._gunFwd = false; g._gfAt = 0;   // gunsForward が撃ち手を又前の列へ
}

// battle.js の update から毎コマ
const short = (n) => String(n || '').replace(/^.* /, '');
export function tick(rt) {
  const A = rt?.army;
  if (!A) return;
  if (!on(rt) || rt.tut) { A._yariMae = false; return; }
  A._yariMae = !rt.over;
  const q = A._yariQ || (A._yariQ = []);
  if (!q.length) return;
  if (rt._prologue) { q.length = 0; return; }
  const S = rt._yariS || (rt._yariS = { next: 0, n: 0 });
  const P = rt.player?.u;
  const t = rt.t || 0;
  let pick = null;
  if (P && t >= S.next) {
    let bd = HEAR;
    for (const g of q) {
      if (!g.count || g.routed) continue;
      const d = Math.hypot(g.anchor.x - P.pos.x, g.anchor.z - P.pos.z);
      if (d < bd) { bd = d; pick = g; }
    }
  }
  q.length = 0;
  if (!pick) return;
  const L = pick.leader && pick.leader.alive && !pick.leader.fleeing ? pick.leader : null;
  const who = L && L.name ? short(L.name) : pick.team === P.team ? '組頭' : '敵の組頭';
  S.next = t + GAP;
  rt.say(who, LINES[(S.n++) % LINES.length], 2.4);
}
