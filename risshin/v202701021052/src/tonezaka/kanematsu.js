// ======================================================================
// 刀根坂 任務③「裸足の兼松に追いつき、朝倉の武者を討て」（1/02 競4-2・docs/specs/k0102_tone_kanematsu.md。?k0102km3=0 で前の「坂の上の細道で朝倉勢を押し破れ」）
//  ・『信長公記』巻六：兼松又四郎は武者一騎を山中へ追い、裸足のまま首を取って来た。足が紅に染まるのを見た信長は、日頃腰に付けた足半（あしなか）を与えた
//  ・兼松は信長の馬廻の侍の一人（今いる兵から選ぶ。新しく立てない）。本人の先を走って追い、荷駄で詰まった坂の上で朝倉の供に囲まれる。本人は追いついて供を討つ
//  ・済みは共通の決め（本人が決めの人数を討つ。k1489_task.js）。武者の名は出所に無いので付けない
// ======================================================================
import { fight } from '../b_depth.js';
import { sfx } from '../audio.js';

export const KM = !globalThis.process?.versions?.node && !/[?&]k0102km3=0(&|$)/.test(globalThis.location?.search || '');
export const OIKAKE = '裸足の兼松に追いつき、朝倉の武者を討て';
const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut;

// 馬廻の侍の一人を自分だけの組へ移す
function pick(rt, K) {
  const F = rt.flags, P = rt.player.u.pos;
  const back = (v) => d(v.pos, P) + (K.along(v.pos.x, v.pos.z) > K.along(P.x, P.z) - 2 ? 40 : 0);   // 本人より先に居る者を先に選ぶ（後ろから出ると追いつく形にならない）
  let u = null, from = null, bd = 110;
  // 馬廻から。居なければ（討たれた・馬上だけ）傍の織田の組の侍から
  for (const L of [[F.uma], [F.late, F.hashiba, ...(F.followers || [])], rt.army.groups.filter((q) => q.team === rt.player.u.team && !q.civ && !q.people && !q.hidden)]) {
    for (const q of L) for (const v of q?.units || []) if (ready(v) && v.type === 'samurai' && !v.name && !v.mounted && !v.isPlayer && !v.stdHeld && !v.isStandard && back(v) < bd) { bd = back(v); u = v; from = q; }
    if (u) break;
  }
  if (!u) return null;
  const g = rt.army.addGroup({ team: u.team, faction: from.faction || 'oda', name: '兼松又四郎', order: 'hold', anchor: { x: u.pos.x, z: u.pos.z }, formation: 'column', width: 1, morale: 100, aggro: 0, noRout: true });
  from.units.splice(from.units.indexOf(u), 1);
  if (from.leader === u) from.leader = from.units.find(ready) || null;
  for (let i = 0; i < from.units.length; i++) from.units[i].slot = i;
  g.historicalOrders = true;
  u.group = g; u.slot = 0; g.units.push(u); g.leader = u; g.initial = 1; g.dmgMult = from.dmgMult;
  u.target = null; u.moveTo = null; u.aiT = 0; u.invuln = true;   // 史実で生きて帰る人なので討たせない
  return u;
}

export function kanematsu(K, roadAt, POST) {
  const k = fight({ at: POST, title: '裸足の兼松又四郎', sub: '朝倉の武者を追って、一人で坂を駆け上がる', obj: OIKAKE, max: 240,
    say: [['組頭', '兼松が裸足で追って行く！　一人で討たせるな、続け！', 3.4]],
    foes: () => [{ name: '朝倉の武者の供', from: roadAt(-130), list: [K.S(2), K.A(10)], formation: 'yari', mass: 0 }],
    later: [{ t: 30, whenClear: true, say: ['組頭', '荷駄の陰から敵が出るぞ！'], foes: () => [{ name: '荷駄を守る朝倉の兵', from: roadAt(-136), list: [K.S(1), K.A(8)], formation: 'column', mass: 0 }] }],
    reward: '兼松又四郎に追いつき、朝倉の武者を討った' });
  k.noHardCap = true; k.idleAdvance = false; k.limit = Infinity;
  k.toneDestination = POST; k.tonePlace = '坂の上の狭い道';
  const start0 = k.start, tick0 = k.tick, end0 = k.end;
  k.start = function (rt, C, m, ctx) {
    start0.call(this, rt, C, m, ctx);
    k.noTask = true;
    const u = C.kane = pick(rt, K);
    if (!u) return;
    const z0 = K.along(u.pos.x, u.pos.z), path = [];
    for (let z = z0 - 12; z > -114; z -= 12) path.push([roadAt(z).x, roadAt(z).z]);
    path.push([POST.x, POST.z]);
    K.march(u.group, path, (g) => { g.order = 'attack'; g.aggro = 12; g.seekRange = 16; });
    u.group.speed = 4.6;
    rt.marker('kanematsu', () => u.pos, '兼松又四郎', { person: true });
  };
  k.tick = function (rt, C, m, ctx, el, dt) {
    const u = C.kane;
    // 兼松に追いつく（または坂の上へ着く）までは済みを数えない（登る途中で討った二人だけで、武者の供と一度も向き合わずに済んだ）
    if (!C.met && (u && el > 20 && d(u.pos, rt.player.u.pos) < 9 || d(rt.player.u.pos, POST) < 22)) {
      C.met = true; k.noTask = false; C.k0 = rt.stats?.kills || 0; C.t0 = rt.t;
      if (u) rt.say('兼松又四郎', '草鞋など、とうに切れたわ！　あの武者、逃がさぬ！', 3.2);
    }
    const fin = tick0.call(this, rt, C, m, ctx, el, dt);
    return C.met ? fin : false;
  };
  k.end = function (rt, C, m, ctx) {
    const u = C.kane;
    if (u) { rt.unmark('kanematsu'); u.invuln = false; rt.flags.kanematsu = u; u.group.noRout = false; u.group.order = 'follow'; u.group.aggro = 12; }
    end0.call(this, rt, C, m, ctx);
  };
  return k;
}
// 手柄の後：信長が腰の足半を与える（遠ければ使番が伝える）
export function ashinaka(rt) {
  if (!rt.flags.kanematsu) return;
  const near = rt.flags.nobuU && d(rt.flags.nobuU.pos, rt.player.u.pos) < 40;
  sfx('taiko', 0.5);
  if (near) rt.say('織田信長', '又四郎、その足、血に染まっておるな。わしの足半を履け', 4);
  else rt.say('使番', '殿が兼松殿に、腰の足半を賜りましたぞ！', 3.6);
}
