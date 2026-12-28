// 兵の帳と Army のつなぎ（?heichou=1 の時だけ。docs/specs/heichou_1226.md の 10・18・19、部品の紙 docs/specs/heichou_bu_1227.md）
//   一段目（12/27）：戦の本物の兵（Army.units）を全部、帳の番号（u._hid）で帳に載せ、毎コマ今の所・向き・命を書き戻す。
//   despawn は一か所（Army.prototype.despawn）を包む：筋書きが外した兵が画面に映っている（視界の中・霧の手前）なら、
//   体（u.mesh）は場に残して「影」にし、画面の外か霧の奥へ出たコマで外す（kaito 12/25 一番の禁止「映っている兵が消える」）。
//   数え（隊の人数・狙い・討ち取り）は今まで通りその場で抜けるので、任務の段の進みは変わらない。
//   units.js に寄らない（循環を作らない）：units.js の末尾が heichouAttach(Army) を呼ぶ。
import * as THREE from 'three';
import { HEICHOU_ON, HEICHOU_ST, heichou, heichouReset } from './heichou.js';
import { poseArms } from './units_model.js';

const GHOST_MAX = 160;   // 場に残す影の上限（これを超えても映っている影は外さない。数えるだけ）
const _sph = new THREE.Sphere(new THREE.Vector3(), 1.6);
// 三段目（体の使い回し・heichou_bu_1227.md）：外した名の無い徒の体を溜め、次に同じ姿（reserveKey）で出る兵へ被せる。?hrec=0 で切
const HKILL = typeof location === 'undefined' || !/[?&]hkill=0(&|$)/.test(location.search);
const HREC = typeof location === 'undefined' || !/[?&]hrec=0(&|$)/.test(location.search);
// 亡骸（決まり 4・22）：片付ける亡骸を 15m 先から群れの軽い形へ（前は 30m 内の片付けは消しっぱなし）。?hcorpse=0 で切
const HCORPSE = typeof location === 'undefined' || !/[?&]hcorpse=0(&|$)/.test(location.search);
const REC_KEY = 6, REC_ALL = 60, REC_TYPE = new Set(['ashigaru', 'gun', 'bow']);
const PARTS = ['mesh', 'body', 'head', 'legL', 'legR', 'shinL', 'shinR', 'hand', 'wpn', 'flag', 'uma', 'armR', 'armL', 'lookWeapon', 'look', 'reach', 'standardFlag', 'standardFlagMat', 'standardFlagFaded', 'gunRainCover'];
const HOLLOW = new THREE.Mesh(); HOLLOW.name = 'hRecHollow'; HOLLOW.add = function () { return this; };
const POSE = ['body', 'head', 'legL', 'legR', 'shinL', 'shinR', 'hand', 'armR', 'armL'];
function snapPose(u) { const a = []; for (const k of POSE) { const o = u[k]; a.push(o ? [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z] : null); } return a; }
function kidsN(u) { return u.mesh.children.length + (u.body ? u.body.children.length : 0) + (u.hand ? u.hand.children.length : 0); }
// 溜めてよい体：徒・名無し・無傷・馬も荷も竹束も無い・槍も笠も落としていない・作りの直後と子の数が同じ（刺さった矢などが無い）・旗の材質の包みの無い戦
function clean(A, u) {
  return u._hKey && u._hPose && REC_TYPE.has(u.type) && !u.name && !u.isPlayer && u.alive && u.hp > 0 && !(u.maxHp > u.hp) && !u.mounted && !u.horse && !u.tatake && !u.dropped && !u.hatOff
    && u.mesh && !u.mesh._f21h && u.wpn && u.wpn.parent === u.hand && kidsN(u) === u._hKids && !A.world?.def?.unitFlagMaterial && !u.stain && !u._hGhost;
}
function recPut(A, u) {
  const M = (A._hRec ||= new Map()); let L = M.get(u._hKey);
  if ((A._hRecN || 0) >= REC_ALL || (L && L.length >= REC_KEY)) return;
  const b = { pose: u._hPose, kids: u._hKids }; for (const k of PARTS) b[k] = u[k];
  if (!L) M.set(u._hKey, (L = [])); L.push(b); A._hRecN = (A._hRecN || 0) + 1; A._hStat.recPut++;
  for (const k of PARTS) { const v = u[k]; if (v && v.isObject3D) u[k] = HOLLOW; }   // 同じ体を二人が持たない：外した兵（gone でも兵の表に暫く残り、影の選びなどが触る）の形の鍵は空の置き物へ（unit_shed.js の GONE_PART と同じ考え）
}
function recTake(A, u, key) {
  if (!HREC || A.reserving || u.isPlayer || !REC_TYPE.has(u.type)) return false;
  u._hKey = key;   // 支度の兵も鍵を持つ（外れた時に溜められるように）
  if (!(A.time > 0)) return false;
  const b = A._hRec?.get(key)?.pop();
  if (!b) { if (A._hStat) A._hStat.recMiss++; if ((A._hMissK ||= []).length < 12) A._hMissK.push(key); return false; }
  A._hRecN--; A._hStat.recHit++;
  for (const k of PARTS) u[k] = b[k];
  for (let i = 0; i < POSE.length; i++) { const o = u[POSE[i]], p = b.pose[i]; if (o && p) { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3], p[4], p[5]); } }
  u.mesh._unit = u; u.mesh.visible = true; u._hPose = b.pose; u._hKids = b.kids;
  if (u.flag) u.flag.visible = true;
  if (u.wpn) u.wpn.visible = true;
  poseArms(u);
  return true;
}

// 帳は戦ごとに一つ（World は戦ごとに作られる）。兵より先に絵の兵（armyHost）が載る戦でも、後の addUnit で消さない（heichou_bu_1227.md 二段目の留意）
function ledgerOf(w) { if (!w) return heichouReset(); if (!w._hLedger) w._hLedger = heichouReset(); return w._hLedger; }
function teamNo(A, t) { const m = (A._hTeam ||= new Map()); let k = m.get(t); if (k === undefined) { k = m.size & 255; m.set(t, k); } return k; }

function seen(A, u, cam, frustum) {
  if (!u.mesh) return false;
  const fogFar = A.world?.scene?.fog?.far ?? A.scene?.fog?.far ?? 180;
  const p = u.mesh.position, c = cam;   // cam は battle.js が渡すカメラの位置（Vector3）
  if (c && Math.hypot(p.x - c.x, p.z - c.z) > fogFar) return false;   // 霧の奥
  if (!frustum) return !u.offscreen;
  _sph.center.set(p.x, p.y + 0.9, p.z);
  return frustum.intersectsSphere(_sph);
}

// 決まり 16：本人の周り15m の兵は、視界の外（背中）でも外さない（後ろの斬り合いが消えない）
function nearMe(A, u) { const f = A._hFocus, p = u.mesh?.position || u.pos; return !!f && !!p && Math.abs(p.x - f.x) < 15 && Math.abs(p.z - f.z) < 15 && Math.hypot(p.x - f.x, p.z - f.z) < 15; }

export function heichouAttach(Army) {
  if (!HEICHOU_ON || Army.prototype._heichouOn) return;
  Object.defineProperty(Army.prototype, '_heichouOn', { value: true });
  const addUnit = Army.prototype.addUnit, despawn = Army.prototype.despawn, update = Army.prototype.update;
  if (HREC) Army.prototype._hRecycleTake = function (u, key) { return recTake(this, u, key); };
  const clearCorpse = Army.prototype.clearCorpse;
  if (clearCorpse) Army.prototype.clearCorpse = function (i) {   // 物差し：片付けた亡骸が群れに数えられたか（corpseHeap）・消しっぱなしか（corpseLost）
    const S = this._hStat, b = this.k786s?.heapBodies || 0;
    if (HCORPSE && S) this._heapNear = 15;   // gore_k786.js k786Heap が読む（帳の載った戦だけ）
    const r = clearCorpse.call(this, i);
    if (S) { if ((this.k786s?.heapBodies || 0) > b) S.corpseHeap = (S.corpseHeap || 0) + 1; else S.corpseLost = (S.corpseLost || 0) + 1; }
    return r;
  };

  Army.prototype.addUnit = function (g, o) {
    const t0 = this.time > 0 ? performance.now() : 0;
    const u = addUnit.call(this, g, o);
    if (HREC && u && u._hKey && u.mesh && !u._hPose) { u._hPose = snapPose(u); u._hKids = kidsN(u); }   // 作りの直後の構えと子の数（被せる時に戻す・汚れの見分け）
    if (t0 && this._hStat && u && !u.isPlayer) {   // 三段目の物差し：戦の途中で new した体の数と時間（体の使い回しで 0 へ寄せる・heichou_bu_1227.md 三段目）
      const ms = performance.now() - t0, S = this._hStat; S.midN++; S.midMs += ms; if (ms > S.midMax) S.midMax = ms; if (ms > 8) S.mid8++; if (u.name) S.midNamed++;
    }
    if (u && u._hid === undefined) {
      if (!this._hLedger) { this._hLedger = ledgerOf(this.world); if (this.world) this._hTeam = (this.world._hTeam ||= new Map()); this._hGhosts = []; this._hStat = { ghosts: 0, ghostPeak: 0, ghostFreed: 0, savedVisible: 0, ghostOver: 0, midN: 0, midMs: 0, midMax: 0, mid8: 0, midNamed: 0, shedAlive: 0, recPut: 0, recHit: 0, recMiss: 0 }; if (typeof window !== 'undefined') window.__heichou = { army: this, ledger: this._hLedger, stat: this._hStat }; }
      u._hid = this._hLedger.add({ x: u.pos.x, z: u.pos.z, yaw: u.heading || 0, hp: u.hp ?? 1, team: teamNo(this, u.team), named: !!u.name });
    }
    return u;
  };

  Army.prototype.despawn = function (u) {
    if (!u || u.gone) return despawn.call(this, u);
    const keep = !this._despawnNow && !u.isPlayer && u.mesh && this._hCam && (seen(this, u, this._hCam, this._hFrustum) || nearMe(this, u));   // 12/27 自分の周り15m（決まり 16）は視界の外でも残す
    const shed = u.alive && u.hp > 0 && !u.name && !u.isPlayer && !u.fleeing;   // 無傷で外された名の無い兵（使い回せた体の数の見込み）
    const rec = HREC && !keep && this._hStat && clean(this, u);
    despawn.call(this, u);
    if (!u.gone) return;   // K153 の退く者になった（画面の外へ歩いてから外れる）
    if (shed && this._hStat) this._hStat.shedAlive++;
    if (rec && u.mesh && !u.mesh.parent) recPut(this, u);
    if (u._hid !== undefined && this._hLedger) this._hLedger.park(u._hid);
    if (keep) {
      this.scene.add(u.mesh); u._hGhost = true; if (u.imp) { u.imp = false; u.mesh.visible = true; }   // 遠い板（impostor）で描かれていた者は体で残す
      this._hGhosts.push(u); this._hStat.savedVisible++;
      if (this._hGhosts.length > GHOST_MAX) this._hStat.ghostOver++;
    }
  };

  Army.prototype.update = function (dt, focus, cam, frustum) {
    const r = update.call(this, dt, focus, cam, frustum);
    if (!this._hLedger) return r;
    try { heichouStep(this, dt, focus, cam, frustum); } catch (e) { if (!this._hErr) { this._hErr = String(e && e.message); console.warn('heichou', e); } }   // 帳の誤りで戦のコマを止めない
    return r;
  };
}

function heichouStep(A, dt, focus, cam, frustum) {
  {
    if (cam) { A._hCam = cam; A._hFrustum = frustum; }
    if (focus) A._hFocus = focus;
    const L = A._hLedger, U = A.units;
    // 本物の兵が帳の正しさを書き戻す（決まり 18）。倒れた者は帳でも倒れ（死体は帳に残る・決まり 4）
    // 見えている斬り合いの速さを帳の見えない減り方へ寄せる（決まり 14・noteRealKill。?hkill=0 で切）：相手と組んでいる本物の数を組ごとに数える
    const E = HKILL ? (A._hEng ||= new Map()) : null; if (E) E.clear();
    let dead = null;
    for (let i = 0; i < U.length; i++) {
      const u = U[i], id = u._hid; if (id === undefined || u.gone) continue;
      if (u.alive) { L.sync(id, u.pos.x, u.pos.z, u.heading, u.hp); if (E && u.target) E.set(u.team, (E.get(u.team) || 0) + 1); }
      else if (L.state(id) === 1) { L.kill(id); if (E && !u._hGhost) (dead ||= (A._hDead ||= [])).push(u.team); }
    }
    if (E) { let k = 0; for (const c of E.values()) k += c; L.setEngaged(k); }
    if (dead) {
      for (let j = 0; j < dead.length; j++) { let foes = 0; for (const [t, c] of E) if (t !== dead[j]) foes += c; L.noteRealKill(foes); A._hStat.realKills = (A._hStat.realKills || 0) + 1; }
      dead.length = 0; A._hStat.killRate = L.cfg.killRate;
    }
    // 影：画面の外か霧の奥へ出たコマで外す
    const G = A._hGhosts;
    for (let i = G.length - 1; i >= 0; i--) {
      const u = G[i];
      if (!cam || !seen(A, u, cam, frustum) && !nearMe(A, u)) { A.scene.remove(u.mesh); u._hGhost = false; G[i] = G[G.length - 1]; G.pop(); A._hStat.ghostFreed++; }
    }
    A._hStat.ghosts = G.length; if (G.length > A._hStat.ghostPeak) A._hStat.ghostPeak = G.length;
    if (cam) {
      // battle.js は (dt, 本人の位置, カメラの位置, 視界) を渡す。向きは三人称のカメラ→本人、横の視界は携帯横の約100°
      const fx = (focus?.x ?? cam.x) - cam.x, fz = (focus?.z ?? cam.z) - cam.z, ok = fx * fx + fz * fz > 0.01;
      L.tick(dt, { x: cam.x, z: cam.z, dx: ok ? fx : 0, dz: ok ? fz : 1, fov: 1.75, px: focus?.x ?? cam.x, pz: focus?.z ?? cam.z });
    } else L.tick(dt, null);
  }
}

// 二段目の一歩（12/27）：後詰めの絵の兵（world_army.js armyHost）を帳へ kind=1（体の無い隊）で載せる。
//   人数・地図の点・任務の数えの元を帳一つにする（決まり 2）。体は被せない（bindPainted は溜め _hPool が出来てから）。
//   置き場は隊の真ん中だけ（一人ずつの並び S はまだ載せない）。world.js の部品を移した後の一行が呼ぶ。
export function heichouAttachWorld(World) {
  if (!HEICHOU_ON || World.prototype._heichouOn) return;
  Object.defineProperty(World.prototype, '_heichouOn', { value: true });
  const armyHost = World.prototype.armyHost; if (typeof armyHost !== 'function') return;
  World.prototype.armyHost = function (o) {
    const h = armyHost.call(this, o);
    try {
      if (h && h.n > 0 && h.cx !== undefined) {
        const L = ledgerOf(this), t = teamNo(this, o && o.foe ? 1 : 0), s = L.squad({ team: t, x: h.cx, z: h.cz });
        if (s >= 0) { for (let i = 0; i < h.n; i++) L.add({ x: h.cx, z: h.cz, yaw: h.facing || 0, team: t, squad: s, kind: 1 }); this._hHostN = (this._hHostN || 0) + h.n; }
      }
    } catch (e) { if (!this._hErr) { this._hErr = String(e && e.message); console.warn('heichou host', e); } }   // 帳の誤りで支度を止めない
    return h;
  };
}

// 二段目の二歩（12/27）：布陣の表の取っておきの行（fujin_place.js の _fjPend・_fjNext・止めた _fjHeld）を、行ごとに kind=1 の隊で帳へ載せる。
//   地図の駒・mae_gate の b が数える「本物のいない駒」の元を帳に入れる（決まり 2・9）。本物で立った行（列から抜けた行）は帳から抜き、隊を空ける。
//   体は被せない（bindPainted が切の間）。一人ずつの持ち場は行の幅・奥行きに向きつきで格子に並べる（乱数を使わない＝同じ戦は同じ帳・決まり 8）。
//   fujinTick が一秒に一度呼ぶ（fujin_place.js に一行）。人数は行の数（count）を ROW_MAX で頭打ち（帳の CAP 20000 に収める）
const ROW_MAX = 300;
// 三歩（12/27）：帳の出す枠（視界＋25°・カメラから 80m・本人の周り15m＝heichou.js rebuildGrid の vis 2）に入った行に r._hView を付ける。
//   fujin_place.js が本人の 50m の輪（nearMust）と同じに扱い、その行を本物で立てる（枠は freeRoom が画面の外の兵から空ける＝映っている兵は外さない）。
//   体は今まで通り Army.addUnit が作る（名の無い徒は三段目の溜めから被せる）。帳の行は本物で立てば列から抜け、帳から park される。?hview=0 で切
const HVIEW = typeof location === 'undefined' || !/[?&]hview=0(&|$)/.test(location.search);
// 12/27 21時 手①：?hview2=1＝カメラの向きの ±25° かつ 220m 内の待つ行に r._hFar（fujin_place.js の遠さの判じを 220m に。上限の判じはそのまま）
const HFAR = typeof location !== 'undefined' && /[?&]hview2=1(&|$)/.test(location.search);
const FAR_D = 220, FAR_CO = Math.cos(25 * Math.PI / 180);
function inFar(L, x, z) { const c = L.cam; if (!c || !c.ok) return false; const vx = x - c.x, vz = z - c.z, d = Math.hypot(vx, vz); return d < 30 || (d < FAR_D && (vx * c.dx + vz * c.dz) / d >= FAR_CO); }
function inView(L, ids, lv = 2) { const st = Math.max(1, ids.length >> 4); for (let i = 0; i < ids.length; i += st) if (L.isViewCell(ids[i]) >= lv) return true; return false; }
// 12/28 先立て（決まり 1・17）：近づく試しで天王寺 30m の一秒、出す枠に駒だけ在り本物が居ない（5 駒）＝行を立てる印が出す枠（vis 2）に入ってからで、一秒の拍の遅れが映る。
//   立てる印だけ外す枠（vis 1＝100m・左右 40°・本人 20m）で先に出し、出す枠へ入る前に本物を立てる。地図の口の5つ目（関所の b）は出す枠のまま。?hpre=0 で前
const HBACK = typeof location === 'undefined' || !/[?&]hback=0(&|$)/.test(location.search);
const HPRE = typeof location === 'undefined' || !/[?&]hpre=0(&|$)/.test(location.search);
export function heichouFujin(rt) {
  const w = rt && rt.world, F = rt && rt.flags; if (!HEICHOU_ON || !w || !F) return;
  try {
    const L = ledgerOf(w), M = (w._hRows ||= new Map()), on = new Set();
    for (const P of [F._fjPend, F._fjNext, F._fjHeld]) {
      if (!P) continue;
      for (const r of P) {
        if (!r || r._cpR || !(r.x === r.x) || !(r.z === r.z)) continue;
        const k = `${r.key}|${r.name || ''}|${Math.round(r._off || 0)}`; if (on.has(k)) continue; on.add(k);
        if (HFAR) { r._hFar = inFar(L, r.x, r.z); if (r._hFar) w._hFarRows = (w._hFarRows || 0) + 1; }   // fujin_place.js rowKey と同じ名札
        let e = M.get(k);
        if (e && e.ids.length) {
          // 12/28 決まり 14 の後半：帳だけで討たれた数を行の人数（r.count）へ返す。立つ時に名目の人数へ戻ると、振り向いた所で人数が跳ねる。?hback=0 で前
          if (HBACK && L.stat.hiddenKills !== e.hk) { e.hk = L.stat.hiddenKills; let a = 0; for (const id of e.ids) if (L.state(id) === HEICHOU_ST.ALIVE) a++; if (a < e.n) { r.count = Math.max(1, Math.round(e.c0 * a / e.n)); w._hBack = (w._hBack || 0) + 1; } }
          L.goal(e.s, r.x, r.z); r._hView = HVIEW && inView(L, e.ids, HPRE ? 1 : 2); if (r._hView) w._hViewRows = (w._hViewRows || 0) + 1; continue; }   // 武将に付いた行・段の行き先は持ち場が動く
        const t = teamNo(w, r.side ? 1 : 0), s = L.squad({ team: t, x: r.x, z: r.z }); if (s < 0) continue;
        if (!e) M.set(k, (e = { s, ids: [], f: r.facing || 0 })); else { e.s = s; e.f = r.facing || 0; }
        e.hk = L.stat.hiddenKills; e.c0 = Math.max(1, Math.round(r.count || 200));
        const n = Math.max(1, Math.min(ROW_MAX, Math.round(r.count || 200))), W = Math.max(4, r.w || 20), D = Math.max(2, r.d || 10);
        const cols = Math.max(1, Math.round(Math.sqrt(n * W / D))), rows = Math.ceil(n / cols), f = r.facing || 0, c = Math.cos(f), sn = Math.sin(f);
        for (let i = 0; i < n; i++) {
          const a = ((i % cols) + 0.5) / cols - 0.5, b = (Math.floor(i / cols) + 0.5) / rows - 0.5, lx = a * W, lz = b * D;
          const id = L.add({ x: r.x + lx * c + lz * sn, z: r.z - lx * sn + lz * c, yaw: f, team: t, squad: s, kind: 1 }); if (id < 0) break; e.ids.push(id);
        }
        e.n = e.ids.length;
        w._hRowAdd = (w._hRowAdd || 0) + 1;
      }
    }
    for (const [k, e] of M) {
      if (on.has(k)) continue;
      if (e.ids.length) { for (const id of e.ids) L.park(id); e.ids.length = 0; w._hRowOut = (w._hRowOut || 0) + 1; }
      if (L.freeSquad(e.s)) M.delete(k);
    }
    w._hRowN = on.size;
  } catch (e) { if (!w._hErr) { w._hErr = String(e && e.message); console.warn('heichou fujin', e); } }   // 帳の誤りで布陣の拍を止めない
}

// 帳から出す口（地図・人数・音が使う。?heichou=1 の時だけ値を返す）
// 地図の駒を帳から（12/27・決まり 2・9）：hud_map.js の K711 の薄い駒は _fjPend・_fjHeld の置いた所（動かない）を描いていた。
//   ?heichou=1 の時は帳の隊（取っておきの行）の今の真ん中を描く＝地図の点と帳が一つ。cb(x, z, facing, 人数, 出す枠)。帳の行が無ければ 0 を返し、呼ぶ側は前の描き方のまま
//   12/28 出す枠（5つ目）：その行が帳の出す枠（視界＋25°・80m・本人の15m＝vis 2）に掛かるか。関所の b は「枠の中の駒に本物がいない」を数える（枠の外は体を持たない作り・決まり 9）
const _xz = { x: 0, z: 0 };
export function heichouRowsForMap(world, cb) {
  const L = HEICHOU_ON && world && world._hLedger, M = world && world._hRows; if (!L || !M || !M.size) return 0;
  let k = 0; const wantV = cb.length > 4;
  for (const e of M.values()) { if (!e.ids.length) continue; const n = L.squadXZ(e.s, _xz); if (n > 0) { cb(_xz.x, _xz.z, e.f || 0, n, wantV && inView(L, e.ids)); k++; } }
  return k;
}
// 関所（mae_probe の b）の為の口：(x,z) の r m 内に、その組（team 0=味方 1=敵）の帳の人数が何人いるか（体の有無を問わない）。帳が無ければ -1
export function heichouNear(world, x, z, r, team) {
  const L = HEICHOU_ON && world && world._hLedger; if (!L) return -1;
  const t = teamNo(world, team), out = (world._hMapBuf ||= new Float32Array(4 * 512)), k = L.mapPoints(out); let c = 0;
  for (let i = 0; i < k; i++) if (out[i * 4 + 2] === t && Math.hypot(out[i * 4] - x, out[i * 4 + 1] - z) < r) c += out[i * 4 + 3];
  return c;
}
// 音の戦線の為の口（12/27・決まり 6）：帳の隊（体の無い取っておきの行・後詰め）を一つずつ cb(x, z, 戦の組, 人数, 斬り合い中)。
//   sound_front.js が半秒に一度、army.groups の後に足す（体の無い行の斬り合いも、その向きから鳴る）。帳が無ければ 0
export function heichouSquads(world, cb) {
  const L = HEICHOU_ON && world && world._hLedger, T = world && world._hTeam; if (!L || !T || !L.squadsOut) return 0;
  const out = (world._hSqBuf ||= new Float32Array(5 * 256)), inv = (world._hTeamInv ||= []), k = L.squadsOut(out);
  if (inv.length !== T.size) { inv.length = 0; for (const [t, i] of T) inv[i] = t; }
  for (let i = 0; i < k; i++) { const o = i * 5; cb(out[o], out[o + 1], inv[out[o + 2]] ?? out[o + 2], out[o + 3], out[o + 4] > 0); }
  return k;
}
export function heichouCount(army, team) { return army?._hLedger ? army._hLedger.count(teamNo(army, team)) : -1; }
export { heichou };
