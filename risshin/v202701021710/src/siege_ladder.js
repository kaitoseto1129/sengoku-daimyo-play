// 梯子（siege_ladder.js）… docs/siege-plan.md C3／docs/siege-spec.md 29〜31章・castle-fort-system-spec.md 40章（束23）
// floors.js の FL.ladders（床の層の土台）に、army の兵を一人ずつ登らせる薄い層。
// 呼び手（城攻めの戦。b_kinome.js など）は：
//   1) placeLadder(world, o) で梯子を立てる（foot・topY・topX/topZ・team・hp・deck・autoKnock・rt）
//   2) 兵が足もとに着いたら startClimb(u, ladder) を呼ぶ（ふさがっていれば自動で並ぶ）
//   3) 毎コマ updateLadders(army, dt) を呼ぶ（登りを進め、着いたら床の高さへ立たせる。運んでいる組も一緒に進む）
//   4) 守り手が押し倒す・梯子を壊す時は knockDown(ladder, army) を呼ぶ（登っている一人が落ちる）
// 束23（瞬間移動にしない）：carryLadder(rt, o) を呼ぶと、二人の兵が梯子を担いで歩き、
//   着いたら「掛ける」→「固定」を経て自動で placeLadder と同じ物になる（updateLadders が一緒に進める）。
// army_move.js の steer() は u.climb がある間は歩み・押し合いで動かさず、
// army_anim.js は u.climb がある間は登る形（poseClimb）を出す。
// 登っている間は u.stagger を切らさず立て直す＝攻撃も込め直しも起きない（既にどの手も見ている「竸り合い中」の印）。
// 登っている間の u._tdef（受ける損の倍率。army_combat.js が既に読む束21の口に乗せる。army_combat.js は直さない）。
import { FL, groundAt } from './floors.js';
import { hashigo } from './props.js';

const FALLS = []; // 落ちる兵も登りの印で歩みを止め、地面へ着いてから怪我を入れる
const RUN = new Map();   // ladder.id -> { u: 登っている兵 | null, queue: [兵] }

function runOf(ladder) {
  let r = RUN.get(ladder.id);
  if (!r) { r = { u: null, queue: [] }; RUN.set(ladder.id, r); }
  return r;
}

// 梯子を新しく立てる。floors.js の FL.ladders を土台に、登る先（topX/topZ）を持たせる
// o.autoKnock：true なら、守り手が近くにいる時に自動で押し倒す（束23）。o.rt：その知らせ（logEvent）を出す先
export function placeLadder(world, o) {
  const foot = o.foot;
  const l = {
    id: FL.ladders.length, x: foot.x, z: foot.z,
    y0: world.heightAt(foot.x, foot.z), y1: o.topY,
    topX: o.topX ?? foot.x, topZ: o.topZ ?? foot.z,
    deck: o.deck ?? null, hp: o.hp ?? 40, maxHp: o.hp ?? 40, team: o.team, name: o.name || '梯子',
    speed: o.speed ?? 1.5, placed: true,
    landing: o.landing || null, onLand: o.onLand || null,
    autoKnock: !!o.autoKnock, rt: o.rt || null, _akT: 6 + Math.random() * 4,
  };
  FL.ladders.push(l);
  return l;
}

// 梯子を壊す・片付ける（門・塀と同じく hp<=0 で崩れる）。登っている兵は落ちる
export function removeLadder(ladder, army) {
  const r = runOf(ladder);
  ladder.hp = 0; ladder.placed = false;
  if (ladder.bridge) ladder.bridge.visible = false;
  r.queue.length = 0;
  if (r.u) knockDown(ladder, army);
}

export function ladderAlive(ladder) { return !!(ladder && ladder.placed && ladder.hp > 0); }

// 升目の候補には遠い兵も入る。待つ間に離れた兵も、足もとから登り直す。
function atFoot(u, ladder) {
  return u.alive && !u.fleeing && !u.mounted && !u.climb
    && (ladder.team == null || u.team === ladder.team)
    && Math.hypot(u.pos.x - ladder.x, u.pos.z - ladder.z) <= 2.4
    && Math.abs(u.pos.y - ladder.y0) < 2;
}

// 兵一人を梯子へ取り付かせる：空いていれば登り始め、ふさがっていれば足もとで並ぶ
export function startClimb(u, ladder) {
  if (!ladderAlive(ladder) || !atFoot(u, ladder)) return false;
  const r = runOf(ladder);
  if (r.u) { if (!r.queue.includes(u)) r.queue.push(u); return false; }
  begin(u, ladder, r);
  return true;
}

function begin(u, ladder, r) {
  r.u = u;
  u.climb = {
    ladder, t: 0,
    dur: Math.max(1.4, (ladder.y1 - ladder.y0) / (ladder.speed || 1.5)) + (ladder.landing ? 1.2 : 0),
    heading: Math.atan2(ladder.topX - ladder.x, ladder.topZ - ladder.z),
    frac: 0,
  };
  u.target = null; u.atk = null; u.swing = null; u.reload = false;
  u.mv.x = 0; u.mv.z = 0; u.push.x = 0; u.push.z = 0;
  // 登る間は受ける損 1.5 倍（army_combat.js が既に読む _tdef・_tdefHigh の口。束21と同じ仕組み）
  u._tdefPrev = u._tdef; u._tdefHighPrev = u._tdefHigh;
  u._tdef = 1.5; u._tdefHigh = false;
}

// 登り終わり・落ちた時に、受ける損の倍率を元へ戻す
function endClimbDef(u) {
  u._tdef = u._tdefPrev; u._tdefHigh = u._tdefHighPrev;
  u._tdefPrev = undefined; u._tdefHighPrev = undefined;   // 12/12 クラウドわ：delete は兵を辞書の形にする
}

// 並んでいる次の一人を登らせる
function advance(ladder, r) {
  if (!ladderAlive(ladder)) { r.queue.length = 0; return; }
  while (r.queue.length && !r.u) {
    const nu = r.queue.shift();
    if (atFoot(nu, ladder)) begin(nu, ladder, r);
  }
}

// 登っている一人を落とす（守り手が押し倒す・梯子が壊れる）。frac が高いほど大きな怪我
export function knockDown(ladder, army) {
  const r = runOf(ladder);
  const u = r.u;
  if (!u) return null;
  const c = u.climb;
  r.u = null;
  if (c && u.alive && army) {
    c.falling = true; c.t = 0;
    c.fromX = u.pos.x; c.fromZ = u.pos.z; c.fromY = u.pos.y;
    c.toX = ladder.x; c.toZ = ladder.z; c.toY = army.world.heightAt(ladder.x, ladder.z);
    c.fallDur = Math.max(0.25, Math.sqrt(Math.max(0, c.fromY - c.toY) / 4.9));
    c.hurt = 8 + c.frac * 40;
    FALLS.push(u);
  } else { u.climb = null; endClimbDef(u); }
  advance(ladder, r);
  return u;
}

// 12/30 K582 の続き（近づく試しの「地に沈んだ」）：登り・落ちで pos を進めた兵は、描く位置もその場で合わせる。
//   姿の回し（animate）は遠い兵では間引くので、登っている兵が塀の足もとに 1〜1.5m 取り残されて描かれ、後で跳ね上がった。?k1230hs=0 で前
const K1230HS = !/[?&]k1230hs=0(&|$)/.test(globalThis.location?.search || '');
function drawAt(u) {
  const m = K1230HS && u.mesh;
  if (!m) return;
  m.position.copy(u.pos);
  if (!m.matrixAutoUpdate) { m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
}

// 毎コマ：登っている兵を梯子沿いに進め、頂に着いたら床（塀の上）の高さへ立たせる。
// 守りの頭（autoKnock）の押し倒しと、運んでいる組（carryLadder）の歩みも一緒に進める
export function updateLadders(army, dt) {
  const world = army.world;
  for (const ladder of FL.ladders) {
    if (!ladder.placed) continue;
    const r = runOf(ladder);
    if (ladder.hp <= 0) { if (r.u) knockDown(ladder, army); continue; }
    // 守りの頭：梯子の上の端の4m内に守りの兵がいれば、6〜10秒に一度35%で押し倒す（束23・o.autoKnockの梯子だけ）
    if (ladder.autoKnock && r.u) {
      ladder._akT = (ladder._akT ?? 6) - dt;
      if (ladder._akT <= 0) {
        ladder._akT = 6 + Math.random() * 4;
        let near = 0;
        if (typeof army.forNear === 'function') {
          army.forNear(ladder.topX, ladder.topZ, 4, (o) => { if (o.alive && !o.isStruct && !o.fleeing && !o.climb && o.team !== r.u.team
            && Math.abs(o.pos.y - ladder.y1) < 2) near++; });
        }
        if (near > 0 && Math.random() < 0.35) {
          const fallen = knockDown(ladder, army);
          if (fallen && ladder.rt && typeof ladder.rt.logEvent === 'function') ladder.rt.logEvent('ladderDown', { team: ladder.team, who: fallen.id });
          continue;
        }
      }
    }
    // o.autoUse の梯子（castle_plan の castleLadders）：足もとに来た味方の兵（自分以外）を、二人まで並ばせて登らせる
    if (ladder.autoUse && typeof army.forNear === 'function') {
      ladder._auT = (ladder._auT ?? 0.6) - dt;
      if (ladder._auT <= 0) {
        ladder._auT = 0.6;
        let n = (r.u ? 1 : 0) + r.queue.length;
        army.forNear(ladder.x, ladder.z, 2.4, (o) => {
          if (n >= 3 || o.isStruct || o.isPlayer || !atFoot(o, ladder) || r.queue.includes(o)) return;
          startClimb(o, ladder); n++;
        });
      }
    }
    const u = r.u;
    if (!u) { advance(ladder, r); continue; }
    if (!u.alive || !u.climb) { r.u = null; advance(ladder, r); continue; }
    const c = u.climb;
    c.t += dt;
    c.frac = Math.min(1, c.t / c.dur);
    // 塀の頂まで登ってから、内側へ足を下ろす。石垣の高さも実際の地面から測る。
    const land = ladder.landing, up = land ? Math.min(1, c.t / (c.dur - 1.2)) : c.frac;
    const down = land ? Math.min(1, Math.max(0, (c.t - (c.dur - 1.2)) / 1.2)) : 0;
    u.pos.x = ladder.x + (ladder.topX - ladder.x) * up + (land ? (land.x - ladder.topX) * down : 0);
    u.pos.z = ladder.z + (ladder.topZ - ladder.z) * up + (land ? (land.z - ladder.topZ) * down : 0);
    u.pos.y = ladder.y0 + (ladder.y1 - ladder.y0) * up + (land ? (land.y - ladder.y1) * down : 0);
    u.heading = c.heading;
    drawAt(u);
    // 登っている間は無防備（その間は打てない・込め直せない）
    u.stagger = Math.max(u.stagger || 0, 0.5);
    if (c.frac >= 1) {
      u.climb = null; r.u = null;
      endClimbDef(u);
      u.pos.y = groundAt(world, u.pos.x, u.pos.z, land ? land.y : ladder.y1);
      drawAt(u);
      u._cpx = undefined;   // K361 12/05：足もとの位置を残すと、上の最初の一歩が「壁を跨いだ」と見て足もとへ引き戻した（天王寺の物見櫓）
      if (ladder.onLand) ladder.onLand(u);
      advance(ladder, r);
    }
  }
  for (let i = FALLS.length - 1; i >= 0; i--) {
    const u = FALLS[i], c = u.climb;
    if (!u.alive || !c || !c.falling) { if (c && c.falling) u.climb = null; endClimbDef(u); FALLS.splice(i, 1); continue; }
    c.t += dt;
    const f = Math.min(1, c.t / c.fallDur);
    u.pos.x = c.fromX + (c.toX - c.fromX) * f;
    u.pos.z = c.fromZ + (c.toZ - c.fromZ) * f;
    u.pos.y = c.fromY + (c.toY - c.fromY) * f * f;
    drawAt(u);
    u.stagger = Math.max(u.stagger || 0, 0.5);
    if (f === 1) {
      u.climb = null; endClimbDef(u); FALLS.splice(i, 1);
      if (u.mesh) u.mesh.rotation.x = u.mesh.rotation.z = 0;
      u.hp -= c.hurt; u.lastHitT = 0;
      if (u.hp <= 0) army.kill(u, null); else u.stagger = Math.max(u.stagger || 0, 1.2);
    }
  }
  if (CARRY.length) updateCarries(dt);
  if (WALLCLIMB.length) updateWallClimbs(army, dt);
}

export function resetLadders() { FALLS.length = 0; RUN.clear(); for (const j of CARRY) { if (j.mesh && j.rt && j.rt.scene) j.rt.scene.remove(j.mesh); } CARRY.length = 0; for (const m of MARCH) m.remove(); MARCH.length = 0; WALLCLIMB.length = 0; }

// ---- 柵・塀・石垣を、梯子なしで素手でよじ登る（梯子の poseClimb をそのまま使い回す。kaito 10/2） ----
// army_move.js の collide() が、柵へ押し続けて止まった兵（u._wallStuckT）を見つけたら startWallClimb を呼ぶ。
// u.climb の形は梯子と同じ（frac・heading を army_anim.js の poseClimb がそのまま読む）が、.ladder の代わりに .wall を持つ。
const WALLCLIMB = [];   // 今よじ登っている兵の一覧
const K1212CLB_OFF = /[?&]k1212clb=0/.test(globalThis.location?.search || '');
// 梯子の無い戦でも、素手でよじ登る兵は毎コマ進める（11/16 クラウドせ：真田丸で柵の上に登りかけのまま百秒余り止まった兵）
export function wallClimbing() { return WALLCLIMB.length > 0; }

export function startWallClimb(u, s, o = {}) {
  if (!u || !u.alive || u.climb || u.mounted || u.isPlayer) return false;
  let nx = s.nx || 0, nz = s.nz || 1;
  // 柵・塀の向こう側（相手の持ち場）へ、越えた先に立つ
  let side = u.team === s.team ? -1 : 1;
  const h = Math.min(3.2, Math.max(1.1, o.height ?? s.h ?? 2.0));
  const fromY = u.pos.y || 0;
  let fromX = u.pos.x, fromZ = u.pos.z;
  let toX = u.pos.x + nx * side * 1.3, toZ = u.pos.z + nz * side * 1.3;
  // 線の塀（seg）は、兵が今いる側から見て向こう側へ越える。外向きの決まり（nx・nz）が塀ごとに逆の事があり、
  // 登りながら塀から離れて外へ浮いていた（信貴山「塀の外で宙に浮いた兵」。見回り 10/2）。登り始めは塀の面に寄せる
  if (s.seg) {
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az) || 1;
    nx = -(bz - az) / L; nz = (bx - ax) / L;
    const d = (u.pos.x - ax) * nx + (u.pos.z - az) * nz;
    const sg = d >= 0 ? 1 : -1, off = Math.min(Math.abs(d), 0.45);
    fromX = u.pos.x - nx * sg * (Math.abs(d) - off); fromZ = u.pos.z - nz * sg * (Math.abs(d) - off);
    toX = u.pos.x - nx * sg * (Math.abs(d) + 1.1); toZ = u.pos.z - nz * sg * (Math.abs(d) + 1.1);
    side = -sg;
  }
  u.climb = {
    wall: s, t: 0, dur: Math.max(1.3, h / (o.speed ?? 1.1)),
    heading: Math.atan2(nx * side, nz * side), frac: 0,
    fromX, fromZ, fromY, toX, toZ, h,
    foeTeam: 1 - u.team, akT: 1.0 + Math.random() * 1.5,
  };
  u.target = null; u.atk = null; u.swing = null; u.reload = false;
  u.mv.x = 0; u.mv.z = 0; u.push.x = 0; u.push.z = 0;
  u._tdefPrev = u._tdef; u._tdefHighPrev = u._tdefHigh;
  u._tdef = 1.5; u._tdefHigh = false;
  WALLCLIMB.push(u);
  return true;
}

// 登っている途中で守り手に打たれた・柵が壊れた時：下りの側へ転げ落ちる
export function knockDownWall(u, army) {
  if (!u || !u.climb || !u.climb.wall) return;
  const frac = u.climb.frac, c0 = u.climb;
  // 11/19 K168：落ちた所に置いたままだと足が塀の線の上に残り、次の押し戻しで線の向こうへ出る事があった。
  //   頂より前で落ちたら登り口の側へ、頂を越えてから落ちたら向こうの下り口へ置く（どちらも塀の線から体の幅より外）
  if (c0.fromX != null && c0.toX != null) {
    const back = frac < 0.55, x = back ? c0.fromX : c0.toX, z = back ? c0.fromZ : c0.toZ;
    u.pos.x = x; u.pos.z = z; u._cpx = x; u._cpz = z;
    if (army?.world) u.pos.y = groundAt(army.world, x, z, back ? c0.fromY : u.pos.y);
  }
  u.climb = null; endClimbDef(u);
  const i = WALLCLIMB.indexOf(u); if (i >= 0) WALLCLIMB.splice(i, 1);
  if (u.alive) {
    u.hp -= 6 + frac * 30; u.lastHitT = 0;
    if (u.hp <= 0 && army) army.kill(u, null); else u.stagger = Math.max(u.stagger || 0, 1.1);
  }
}

function updateWallClimbs(army, dt) {
  const world = army.world;
  for (let i = WALLCLIMB.length - 1; i >= 0; i--) {
    const u = WALLCLIMB[i];
    const c = u && u.climb;
    if (!u || !u.alive || !c || !c.wall) { if (u) endClimbDef(u); WALLCLIMB.splice(i, 1); continue; }
    if (c.wall.hp <= 0 || !c.wall.alive) { u.climb = null; endClimbDef(u); WALLCLIMB.splice(i, 1); continue; }
    // 12/12 クラウド 越前の持ち主（act bot --mobile 1533：丹羽長秀の後詰が筋書きの置き直しで (1,-236) へ移された後、
    //   この登りの続きが元の塀 (7,-485) へ引き戻し、二百五十m 一息に飛んだ）：今の位置が登りの線から六m 超離れていれば、
    //   よそで移された者として登りを止める（塀へ引き戻さない）。?k1212clb=0 で前
    if (!K1212CLB_OFF && Math.hypot(u.pos.x - (c.fromX + (c.toX - c.fromX) * (c.frac || 0)), u.pos.z - (c.fromZ + (c.toZ - c.fromZ) * (c.frac || 0))) > 6) {
      u.climb = null; endClimbDef(u); WALLCLIMB.splice(i, 1); continue;
    }
    c.t += dt;
    c.frac = Math.min(1, c.t / c.dur);
    const k = c.frac;
    // 柵の向こうに守り手がいれば、たまに押し落とされる（梯子の autoKnock と同じ作り）
    if (k > 0.25 && k < 0.92) {
      c.akT -= dt;
      if (c.akT <= 0) {
        c.akT = 2.2 + Math.random() * 2.2;
        let near = 0;
        if (typeof army.forNear === 'function') army.forNear(c.toX, c.toZ, 3.5, (o) => { if (o.alive && !o.isStruct && o.team === c.foeTeam) near++; });
        if (near > 0 && Math.random() < 0.22) { knockDownWall(u, army); continue; }
      }
    }
    u.pos.x = c.fromX + (c.toX - c.fromX) * k;
    u.pos.z = c.fromZ + (c.toZ - c.fromZ) * k;
    // 前半で柵の上まで上がり、後半は向こう側へ下りる（頂で少し間を置く）
    const destY = groundAt(world, c.toX, c.toZ, c.fromY);
    const topY = Math.max(c.fromY, destY) + c.h;
    u.pos.y = k < 0.55 ? c.fromY + (topY - c.fromY) * (k / 0.55) : topY + (destY - topY) * ((k - 0.55) / 0.45);
    u.heading = c.heading;
    drawAt(u);
    u.stagger = Math.max(u.stagger || 0, 0.5);
    if (k >= 1) {
      u.climb = null; endClimbDef(u);
      u.pos.y = groundAt(world, u.pos.x, u.pos.z, destY);
      drawAt(u);
      WALLCLIMB.splice(i, 1);
    }
  }
}

// ---- 束23：梯子を運ぶ→掛ける→固定（瞬間移動にしない） ----

const CARRY = [];   // carryLadder で作った運びの組の記録

// やり直す時は、登っている兵と待ち列・運びの組も同じ時点へ戻す。
export const ladderRetryState = { running: RUN, carrying: CARRY, climbing: WALLCLIMB, falling: FALLS };

function carrierCenter(job) {
  const alive = job.carriers.filter((u) => u.alive);
  if (!alive.length) return null;
  let x = 0, z = 0;
  for (const u of alive) { x += u.pos.x; z += u.pos.z; }
  return { x: x / alive.length, z: z / alive.length };
}

// 担ぎ手が討たれて二人に満たない間、同じ隊の近い者が拾い直す
function refillCarriers(job) {
  job.carriers = job.carriers.filter((u) => u.alive);
  if (job.carriers.length >= 2) return;
  const pool = (job.group && job.group.real && job.group.real.units) || (job.group && job.group.units) || [];
  const c = carrierCenter(job) || job.from;
  let best = null, bd = Infinity;
  for (const u of pool) {
    if (!u.alive || u._carry || u.climb || job.carriers.includes(u)) continue;
    const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
    if (d < bd) { bd = d; best = u; }
  }
  if (best) { best._carry = job; best.atk = null; best.target = null; job.carriers.push(best); }
}

// 12/12 クラウド 長篠城の持ち主（重さ・全アカウント最優先・全戦の梯子の運び）：携帯の見なしの割り当ての抜き取り（信長で出陣 100〜130秒・六百コマ）で、
//   運ぶ間の毎コマ hashigo（竹の柱と横木の形を世界の座標で組んで束ねる）を作り直し、三十秒で約260MB を捨てていた（GC の −100〜−190MB の跳ね 45〜67ms の元。
//   古い形は scene から外すだけで dispose されず、描く時は GPU にも溜まった）。運ぶ梯子は長さも高さも変わらないので、形は組ごとに一度だけ
//   （足を原点・頂を +z に置いて組む）作り、毎コマは位置と向きだけ動かす。見た目は同じ。坂などで足と頂の高さが違う時と ?k1212lad=0 は前のまま
const K1212LAD = !/[?&]k1212lad=0/.test(globalThis.location?.search || '');
function placeCarryMesh(job, foot, top) {
  const dx = top.x - foot.x, dz = top.z - foot.z, len = Math.hypot(dx, dz);
  if (K1212LAD && Math.abs(top.y - foot.y) < 1e-3 && len > 0.1) {
    const sc = job.rt.scene;
    if (!job.mesh || !job._carryOwn || Math.abs(job._carryLen - len) > 1e-3) {
      if (job.mesh) { sc.remove(job.mesh); if (job._carryOwn) job.mesh.geometry?.dispose(); }
      job.mesh = hashigo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: len });
      job._carryOwn = true; job._carryLen = len;
    }
    job.mesh.position.set(foot.x, foot.y, foot.z);
    job.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
    if (job.mesh.parent !== sc) sc.add(job.mesh);
    return;
  }
  if (job.mesh) { job.rt.scene.remove(job.mesh); if (job._carryOwn) job.mesh.geometry?.dispose(); }
  job._carryOwn = false;
  job.mesh = hashigo(foot, top);
  job.rt.scene.add(job.mesh);
}

// 梯子を運ぶ組を作る：group（real.units を持つ備）から二人の兵を取り、担いで歩かせる。
// 着いたら「掛ける」3秒→「固定」2秒（その間は登れない）→ placeLadder と同じ物になる
// o: { team, from:{x,z}, to:{ foot:{x,z}, topY, topX, topZ, landing? }, carriers:2, group, autoKnock, hp }
export function carryLadder(rt, o) {
  const { team, from, to, carriers: nCarry = 2, group, autoKnock = false, hp = 40 } = o;
  const pool = (group && group.real && group.real.units) || (group && group.units) || [];
  const units = pool.filter((u) => u.alive && !u._carry && !u.climb).slice(0, nCarry);
  if (!units.length) return null;
  const job = {
    rt, team, group, from: { x: from.x, z: from.z }, to, hp, autoKnock,
    carriers: units, phase: 'carry', t: 0, mesh: null, ladder: null,
  };
  for (const u of units) { u._carry = job; u.atk = null; u.target = null; }
  placeCarryMesh(job,
    { x: from.x, y: rt.world.heightAt(from.x, from.z) + 0.9, z: from.z - 1 },
    { x: from.x, y: rt.world.heightAt(from.x, from.z) + 0.9, z: from.z + 1 });
  CARRY.push(job);
  return job;
}

// 1/02 城攻めの共通（紙 siege_common_1227.md 十八回目）：はしごの組が塀の下へ寄せる間、先の二人が はしごを肩に担いで歩く見た目（一組に形一つ・兵の動きには触らない）。
//   根＝carryLadder は塀の下 7m に着いてから始まるので、札「はしごで塀に取り付け」が出てから約 60 秒 はしごが場のどこにも無かった（上田 90→150 秒）。
//   形は組ごとに一度だけ作り、毎コマは位置と向きだけ（placeCarryMesh の今の作法）。tick()＝毎コマ・remove()＝塀の下で carryLadder に渡す時
const MARCH = [], _mf = { x: 0, y: 0, z: 0 }, _mt = { x: 0, y: 0, z: 0 };
export function shoulderLadder(rt, group, len = 3) {
  const job = { rt, mesh: null }, ok = (u) => u && u.alive && !u.gone && !u.downed && !u.dying && !u.climb;
  let a = null, b = null, hx = 0, hz = 1, dead = false, nTick = 0, px = null, pz = 0;
  const M = {
    get mesh() { return job.mesh; },   // 確かめの数え用
    tick() {
      if (dead) return;
      // 担ぐ二人＝組の真ん中に一番近い二人（半秒に一度 見直す。初めの二人が竹束の脇に残り、はしごが出た所に置き去りになった＝十八回目の確かめ）
      if (nTick++ % 30 === 0 || !ok(a) || !ok(b)) {
        const c = group.center(), far = (u) => !ok(u) || Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 6;
        if (far(a) || far(b)) {
          a = b = null; let da = 1e9, db = 1e9;
          for (const u of group.units) { if (!ok(u) || u.name || u.mounted) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < da) { b = a; db = da; a = u; da = d; } else if (d < db) { b = u; db = d; } }
        }
      }
      if (!a || !b) { if (job.mesh) job.mesh.visible = false; return; }
      const cx = (a.pos.x + b.pos.x) / 2, cz = (a.pos.z + b.pos.z) / 2;
      // 向き＝二人の真ん中が進む向きをなだらかに追う（兵の体の向きだと曲がり角で はしごが横を向いた）
      if (px !== null) { const mx = cx - px, mz = cz - pz, d = Math.hypot(mx, mz); if (d > 0.01 && d < 2) { hx += (mx / d - hx) * 0.12; hz += (mz / d - hz) * 0.12; const n = Math.hypot(hx, hz) || 1; hx /= n; hz /= n; } }
      else { const h = a.heading || 0; hx = Math.sin(h); hz = Math.cos(h); }
      px = cx; pz = cz;
      const y = rt.world.heightAt(cx, cz) + 1.3, k = len / 2;
      _mf.x = cx - hx * k - hz * 0.35; _mf.y = y; _mf.z = cz - hz * k + hx * 0.35;
      _mt.x = cx + hx * k - hz * 0.35; _mt.y = y; _mt.z = cz + hz * k + hx * 0.35;
      placeCarryMesh(job, _mf, _mt);
      if (job.mesh) job.mesh.visible = true;
    },
    remove() { if (dead) return; dead = true; if (job.mesh) { rt.scene.remove(job.mesh); if (job._carryOwn) job.mesh.geometry?.dispose(); job.mesh = null; } },
  };
  MARCH.push(M);
  return M;
}

export function carryAlive(job) { return !!(job && job.phase !== 'lost' && job.phase !== 'done'); }

function finishCarry(job) {
  const l = placeLadder(job.rt.world, {
    foot: job.to.foot, topY: job.to.topY, topX: job.to.topX, topZ: job.to.topZ,
    team: job.team, hp: job.hp, name: '運んだ梯子', autoKnock: job.autoKnock, rt: job.rt,
    landing: job.to.landing || null,   // 11/19 長篠城の持ち主：運んだ梯子でも、頂から塀の内へ降りる所（to.landing）を渡す（無い戦は今まで通り）
    onLand: job.to.onLand || null,     // 11/19 02:40 長篠城の持ち主：降りた者への手（to.onLand）も渡す（無い戦は今まで通り）
  });
  if (job.mesh) job.rt.scene.remove(job.mesh);
  l.mesh = hashigo({ x: l.x, y: l.y0, z: l.z }, { x: l.topX, y: l.y1, z: l.topZ });
  job.rt.scene.add(l.mesh);
  for (const u of job.carriers) if (u.alive) u._carry = null;
  job.ladder = l; job.phase = 'done';
  if (typeof job.rt.logEvent === 'function') job.rt.logEvent('ladderSet', { team: job.team });
}

// 毎コマ：運んでいる組を進める（updateLadders から呼ぶ。単独でも呼べる）
export function updateCarries(dt) {
  for (let i = CARRY.length - 1; i >= 0; i--) {
    const job = CARRY[i];
    if (job.phase === 'done' || job.phase === 'lost') { CARRY.splice(i, 1); continue; }
    refillCarriers(job);
    const alive = job.carriers.filter((u) => u.alive);
    if (!alive.length) { job.phase = 'lost'; if (job.mesh) job.rt.scene.remove(job.mesh); CARRY.splice(i, 1); continue; }
    if (job.phase === 'carry') {
      const c = carrierCenter(job);
      const dx = job.to.foot.x - c.x, dz = job.to.foot.z - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2) { job.phase = 'set'; job.t = 0; continue; }
      const hx = dx / dist, hz = dz / dist;
      for (const u of alive) {
        const sp = (u.speed || 1.6) * 0.7;
        u.pos.x += hx * sp * dt; u.pos.z += hz * sp * dt;
        u.pos.y = groundAt(job.rt.world, u.pos.x, u.pos.z, u.pos.y);
        u.heading = Math.atan2(hx, hz);
        if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
      }
      const gy = job.rt.world.heightAt(c.x, c.z) + 0.9;
      placeCarryMesh(job, { x: c.x - hx * 0.6 - hz * 0.8, y: gy, z: c.z - hz * 0.6 + hx * 0.8 },
                           { x: c.x + hx * 1.6 - hz * 0.8, y: gy, z: c.z + hz * 1.6 + hx * 0.8 });
    } else if (job.phase === 'set') {
      job.t += dt;
      for (const u of alive) if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
      if (job.t >= 3) { job.phase = 'fix'; job.t = 0; }
    } else if (job.phase === 'fix') {
      job.t += dt;
      for (const u of alive) if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
      if (job.t >= 2) finishCarry(job);
    }
  }
}

// ---- 12/27 城攻めの共通の部品（docs/specs/siege_common_1227.md ②・?siege1227=1 の時だけ siege1227.js が呼ぶ） ----
// 今 登っている兵（素手で塀をよじ登る者と、梯子の上の者）を一人ずつ fn へ渡す。入れ物は作らない（梯子の巡りだけ）
export function forClimbers(fn) {
  for (let i = 0; i < WALLCLIMB.length; i++) { const u = WALLCLIMB[i]; if (u && u.alive && u.climb) fn(u); }
  for (const r of RUN.values()) if (r.u && r.u.alive && r.u.climb && !r.u.climb.falling) fn(r.u);
}
// 登っている兵を、今ある落とし方（素手＝knockDownWall・梯子＝knockDown）で落とす口。落とせたら true
export function knockClimber(u, army) {
  const c = u && u.climb;
  if (!c || c.falling) return false;
  if (c.wall) { knockDownWall(u, army); return true; }
  if (c.ladder) { const r = RUN.get(c.ladder.id); if (r && r.u === u) { knockDown(c.ladder, army); return true; } }
  return false;
}
