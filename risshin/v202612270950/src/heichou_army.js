// 兵の帳と Army のつなぎ（?heichou=1 の時だけ。docs/specs/heichou_1226.md の 10・18・19、部品の紙 docs/specs/heichou_bu_1227.md）
//   一段目（12/27）：戦の本物の兵（Army.units）を全部、帳の番号（u._hid）で帳に載せ、毎コマ今の所・向き・命を書き戻す。
//   despawn は一か所（Army.prototype.despawn）を包む：筋書きが外した兵が画面に映っている（視界の中・霧の手前）なら、
//   体（u.mesh）は場に残して「影」にし、画面の外か霧の奥へ出たコマで外す（kaito 12/25 一番の禁止「映っている兵が消える」）。
//   数え（隊の人数・狙い・討ち取り）は今まで通りその場で抜けるので、任務の段の進みは変わらない。
//   units.js に寄らない（循環を作らない）：units.js の末尾が heichouAttach(Army) を呼ぶ。
import * as THREE from 'three';
import { HEICHOU_ON, heichou, heichouReset } from './heichou.js';

const GHOST_MAX = 160;   // 場に残す影の上限（これを超えても映っている影は外さない。数えるだけ）
const _sph = new THREE.Sphere(new THREE.Vector3(), 1.6);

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

  Army.prototype.addUnit = function (g, o) {
    const t0 = this.time > 0 ? performance.now() : 0;
    const u = addUnit.call(this, g, o);
    if (t0 && this._hStat && u && !u.isPlayer) {   // 三段目の物差し：戦の途中で new した体の数と時間（体の使い回しで 0 へ寄せる・heichou_bu_1227.md 三段目）
      const ms = performance.now() - t0, S = this._hStat; S.midN++; S.midMs += ms; if (ms > S.midMax) S.midMax = ms; if (ms > 8) S.mid8++; if (u.name) S.midNamed++;
    }
    if (u && u._hid === undefined) {
      if (!this._hLedger) { this._hLedger = heichouReset(); this._hGhosts = []; this._hStat = { ghosts: 0, ghostPeak: 0, ghostFreed: 0, savedVisible: 0, ghostOver: 0, midN: 0, midMs: 0, midMax: 0, mid8: 0, midNamed: 0, shedAlive: 0 }; if (typeof window !== 'undefined') window.__heichou = { army: this, ledger: this._hLedger, stat: this._hStat }; }
      u._hid = this._hLedger.add({ x: u.pos.x, z: u.pos.z, yaw: u.heading || 0, hp: u.hp ?? 1, team: teamNo(this, u.team), named: !!u.name });
    }
    return u;
  };

  Army.prototype.despawn = function (u) {
    if (!u || u.gone) return despawn.call(this, u);
    const keep = !this._despawnNow && !u.isPlayer && u.mesh && this._hCam && (seen(this, u, this._hCam, this._hFrustum) || nearMe(this, u));   // 12/27 自分の周り15m（決まり 16）は視界の外でも残す
    const shed = u.alive && u.hp > 0 && !u.name && !u.isPlayer && !u.fleeing;   // 無傷で外された名の無い兵（使い回せた体の数の見込み）
    despawn.call(this, u);
    if (!u.gone) return;   // K153 の退く者になった（画面の外へ歩いてから外れる）
    if (shed && this._hStat) this._hStat.shedAlive++;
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
    for (let i = 0; i < U.length; i++) {
      const u = U[i], id = u._hid; if (id === undefined || u.gone) continue;
      if (u.alive) L.sync(id, u.pos.x, u.pos.z, u.heading, u.hp); else if (L.state(id) === 1) L.kill(id);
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

// 帳から出す口（地図・人数・音が使う。?heichou=1 の時だけ値を返す）
export function heichouCount(army, team) { return army?._hLedger ? army._hLedger.count(teamNo(army, team)) : -1; }
export { heichou };
