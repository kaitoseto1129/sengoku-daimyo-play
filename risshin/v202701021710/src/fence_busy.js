// K713（kaito 11/26「なんで止まってるの」）：敵の柵の前で足が止まった兵を、全戦で同じ決まりで動かす共通の部品。兵は足さず、強さ・柵の命・当たりの決まりは変えない。
//   敵の柵（馬防柵 horse・noCharge の seg）から十一m 内で、二秒半 動かず何もしていない兵：
//   ①徒の槍・刀 … 柵へ向いて突き入れる（穂先の届く柵の内の敵がいれば柵越しに本当に突く）
//   ②騎馬・鉄砲弓 … 柵沿いに二、三歩 寄せ直す（逃げる者・行き先のある者は柵から離れる）
//   守る者が二十五m 内にいない所、隠れて待つ組（hidden）、本人の組は触らない。?fencebusy=0 で前
//   12/06：描いて撮ると立つ兵の九割は本人から遠い軽い兵（farSim）で、持ち場に着いて・下知を待って立っていた。遠い兵は行き先（_farWant）は書き換えず、
//   二秒だけの寄せ先（_fbWant・_fbFar）へ柵沿いに一、二歩ずれて持ち場へ戻る（army_move の advanceFar。書き換えた版は引き返す騎馬が柵前に溜まった）
import { spearReach } from './weapon_reality.js';
import { onF84Exit } from './f84_leak.js';

const OFF = /[?&]fencebusy=0/.test(globalThis.location?.search || '');
const DUEL_ON = !/[?&]k1212lg=0/.test(globalThis.location?.search || '');
const CELL = 12, NEAR = 11, IDLE = 2.5;
const key = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + (Math.floor(z / CELL) + 4096);

// 12/26 F76（?f76gc=1・既定は切）：二秒ごとの作り直しで升の並び（[]）を全部作り捨てていた（d11 設楽原 110 秒で 2.5MB が古い世代へ）。
//   升の並びは長さ 0 にして使い回す（空の升は nearFence で「無し」と同じ＝false。入れる順・中身は同じ）
const F76GC = /[?&]f76gc=1(&|$)/.test(globalThis.location?.search || '');
function fenceGrid(army, S) {
  if (F76GC) { for (const L of S.grid.values()) L.length = 0; } else S.grid.clear(); let n = 0;
  for (const s of army.structs) {
    if (!s.alive || s.opened || !(s.horse || s.noCharge) || !s.seg) continue;   // 馬防柵は horse、城の柵は noCharge
    const [x0, z0, x1, z1] = s.seg, len = Math.hypot(x1 - x0, z1 - z0), steps = Math.max(1, Math.ceil(len / (CELL / 2)));
    let last = -1;
    for (let i = 0; i <= steps; i++) {
      const px = x0 + (x1 - x0) * i / steps, pz = z0 + (z1 - z0) * i / steps;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const k = key(px + a * NEAR, pz + b * NEAR);
        let L = S.grid.get(k); if (!L) S.grid.set(k, L = []);
        if (L[L.length - 1] !== s) L.push(s);
      }
      last = i;
    }
    if (last >= 0) n++;
  }
  S.n = n;
}

// 一番近い敵の柵の上の点を out へ。無ければ false
function nearFence(S, u, out) {
  const L = S.grid.get(key(u.pos.x, u.pos.z)); if (!L) return false;
  let bd = NEAR * NEAR;
  out.s = null;
  for (let i = 0; i < L.length; i++) {
    const s = L[i]; if (s.team === u.team || !s.alive || s.opened) continue;
    const g = s.seg, dx = g[2] - g[0], dz = g[3] - g[1];
    const t = Math.max(0, Math.min(1, ((u.pos.x - g[0]) * dx + (u.pos.z - g[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = g[0] + dx * t, z = g[1] + dz * t, d = (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2;
    if (d < bd) { bd = d; out.s = s; out.x = x; out.z = z; }
  }
  out.d = Math.sqrt(bd);
  return !!out.s;
}

const skip = (u) => !u.alive || u.isPlayer || u.gone || u.dying || u.downed || u.woundOut || u.rearWound || u.climb || u.perch || u.naka || u.dragging || u.surrender || u.civ || u.duelW || u.type === 'dummy' ||
  !u.group || u.group.isPlayerSquad || u.group.hidden || u.idleSkip ||
  (DUEL_ON && u.cover?.duel);   // 12/12 16:20 UTC クラウド 設楽原の持ち主（K582）：名乗って本人へ来る将（cover duel）を柵沿いの寄せ直しで引き戻さない（破れ目の山県が三十秒で三m しか進まなかった）。?k1212lg=0 で前
const acting = (u) => u.swing || u.atk || u.bind || u.reload || u.aiming || u.hit || u.stagger > 0;
// 12/23 F51（K564 戦の後に前の戦を掴む・?f51leak=1 の時だけ）：一番近い柵の一節（F.s）が戦の後もモジュールに残り、柵の束（BatchedPart）→影の閉じた関数（props_batch.js）→World
//   →前の戦（Battle）を題の画面の間ずっと掴んでいた（d11 設楽原・iPad の道・六本の旗入り 60 秒のヒープの写しの根からの道）。一コマの見張りの終わりに外す（答えは同じ）
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);
const F = { s: null, x: 0, z: 0, d: 0 };
const foeBox = { u: null, foe: null, bd: 0 };
function seeFoe(o) {
  const u = foeBox.u;
  if (o.team === u.team || !o.alive || o.gone || o.isStruct || o.fleeing || o.downed || o.noTarget || o.type === 'dummy' || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
  const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
  if (d < foeBox.bd) { foeBox.bd = d; foeBox.foe = o; }
}
// 12/23 F84（?f84leak=1 の時だけ呼ばれる）：F.s（最後に近かった柵＝前の戦の構え）→ 柵の束の部品 → 柵の形の影の閉じ包み → World → allySide → 前の戦（Battle）が、
//   題へ戻った後も残った（iPhone の見なし・旗を全部入れた d11 設楽原 90 秒のヒープの写しで、根からの道はこれ一本）。次の兵の見回りで必ず書き直す控えなので空にする
onF84Exit(() => { F.s = null; foeBox.u = null; foeBox.foe = null; });
const anyBox = { team: 0, yes: false };
const seeAny = (o) => { if (o.team !== anyBox.team && o.alive && !o.gone && !o.fleeing && !o.civ) anyBox.yes = true; };

export function fenceBusyTick(rt, dt) {
  const army = rt.army;
  if (OFF || rt.over || rt.def?.fenceBusy === false || !army?.structs?.length || (rt.prelude && rt.prelude !== 'done') || !(dt > 0)) return;
  const S = rt._fenceBusy || (rt._fenceBusy = { grid: new Map(), n: 0, gridAt: -1, scanAt: -1, list: [] });
  const now = army.time;
  if (now >= S.gridAt) { S.gridAt = now + 2; fenceGrid(army, S); }
  if (!S.n) { S.list.length = 0; return; }
  if (now >= S.scanAt) {
    S.scanAt = now + 0.5; S.list.length = 0;
    for (const u of army.units) {
      if (skip(u) || !nearFence(S, u, F)) { u._fbT = undefined; continue; }
      if (u._fbT === undefined || Math.hypot(u.pos.x - u._fbX, u.pos.z - u._fbZ) > 0.6 || (acting(u) && !u.fleeing)) { u._fbT = now; u._fbX = u.pos.x; u._fbZ = u.pos.z; }
      if (u._fbStep > now || now - u._fbT > IDLE) S.list.push(u);
    }
  }
  const L = S.list;
  for (let i = 0; i < L.length; i++) {
    const u = L[i];
    if (skip(u)) continue;
    const far = u.farSim || u.qualityAbstract;
    if (far ? u._fbFar > now : u._fbStep > now) { if (!far && u._fbDid !== army.time) army.steer(u, dt, u._fbWant, u._fbSpd, u._fbFace); continue; }
    if (u._fbT === undefined || now - u._fbT <= IDLE || (u._fbNext || 0) > now || (acting(u) && !u.fleeing)) continue;
    if (!nearFence(S, u, F)) continue;
    anyBox.team = u.team; anyBox.yes = false;
    army.forNearIn(u.pos.x, u.pos.z, 25, 25, seeAny);
    if (!anyBox.yes && !u.fleeing) { u._fbNext = now + 2; continue; }
    const w = u.wpnKind || u.lookWeapon || u.weapon;
    const toF = Math.atan2(F.x - u.pos.x, F.z - u.pos.z);
    // 突きが出なかった（出せない組の兵）・続けて二度突いた時は、次は足で寄せ直す（突きの空回りで立ち続けない）
    if (!far && !u.mounted && !u.fleeing && (u._fbHits || 0) < 2 && (w === 'spear' || w === 'sword') && F.d < (w === 'spear' ? 5 : 2.2)) {
      const R = (w === 'spear' ? spearReach(u, 'thrust') : u.reach) + 0.25;
      foeBox.u = u; foeBox.foe = null; foeBox.bd = R * R;
      army.forNearIn(u.pos.x, u.pos.z, R, R, seeFoe);
      const foe = foeBox.foe;
      u.heading = foe ? Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z) : toF + (Math.random() - 0.5) * 0.4;
      army.startSwing(u, w === 'spear' ? 'thrust' : 'slash', foe);
      if (foe && u.swing && w === 'spear') u.swing.overWall = true;
      if (u.swing) {
        u._fbHits = (u._fbHits || 0) + 1;
        u._fbNext = now + 1.4 + Math.random() * 0.9;
        u._fbT = now - IDLE;
        u.fbActT = now;
        continue;
      }
    }
    u._fbHits = 0;
    // 寄せ直し：柵沿いに左右どちらかへ。逃げる者は柵から離れる
    const nx = u.pos.x - F.x, nz = u.pos.z - F.z, nl = Math.hypot(nx, nz) || 1;
    const g = F.s.seg, sx = g[2] - g[0], sz = g[3] - g[1], sl = Math.hypot(sx, sz) || 1;
    const go = !far && (u.fleeing || u.group.order === 'move' || u.group.order === 'path');   // 行き先のある者が引っ掛かった時は柵から離して通す
    const side = Math.random() < 0.5 ? -1 : 1, along = go ? 2 : far ? (u.mounted ? 2.6 : 1.7) : (u.mounted ? 4.5 : 2.4), off = go ? 5 : 0.3 + Math.random() * 0.8;
    const q = u._fbWant || (u._fbWant = { x: 0, z: 0 });
    q.x = u.pos.x + sx / sl * side * along + nx / nl * off;
    q.z = u.pos.z + sz / sl * side * along + nz / nl * off;
    if (far) { u._fbFace = toF; u._fbFar = now + 2; u._fbNext = now + 2.5 + Math.random(); u._fbT = now - IDLE; continue; }
    u._fbSpd = u.fleeing ? Math.max(u.speed, 3) : (u.mounted ? 4 : 1.8);
    u._fbFace = u.fleeing ? Math.atan2(nx, nz) : toF;
    u._fbStep = now + (u.fleeing ? 2.2 : 1.8);
    u._fbNext = now + 3 + Math.random();
    army.steer(u, dt, q, u._fbSpd, u._fbFace);
  }
  if (F51LEAK) F.s = null;   // 12/23 F51：数え終えた柵の一節を外す（下の F の注）
}
