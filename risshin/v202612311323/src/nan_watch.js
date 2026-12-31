// 12/30 Kaito（1.15 の関所・小谷 223 秒の WebContent reason=3）：NaN の形・undefined の色を出す元を探す見張り。
//   ?nanwatch=1 か window.__nanwatch の時だけ入る（無い頁は何もしない＝重さ 0）。見つけた物は window.__nanFindings（同じ元は一つに・最初の stack）。
//   (a) Material.setValues に undefined の値（color ほか） (b) computeBoundingSphere/Box が NaN (c) 2 秒ごとに場の形・InstancedMesh の行列・matrixWorld を数える
//   (d) Vector3.set・Matrix4.compose・InstancedMesh.setMatrixAt に NaN が来た時の stack
import * as THREE from 'three';

const ON = typeof window !== 'undefined' && (window.__nanwatch || (typeof location !== 'undefined' && /[?&]nanwatch=1(&|$)/.test(location.search)));

export const NAN_WATCH = !!ON;

if (ON) {
  const F = (window.__nanFindings = window.__nanFindings || []);
  const seen = new Map();
  const stackOf = () => { const s = (new Error().stack || '').split('\n').slice(3, 12).map((l) => l.trim().replace(/https?:\/\/[^/]+\//, '')); return s.join(' | '); };
  const rec = (kind, info, stack) => {
    const st = stack ?? stackOf();
    const key = kind + '|' + (info.key || '') + '|' + st.split(' | ').slice(0, 4).join('|');
    const e = seen.get(key);
    if (e) { e.n++; return; }
    if (F.length >= 300) return;
    const t = window.__game?.battle?.t;
    const f = { kind, ...info, n: 1, t: typeof t === 'number' ? Math.round(t) : null, battle: window.__game?.battle?.def?.id || null, stack: st };
    seen.set(key, f); F.push(f);
  };
  const bad = (v) => v !== v || v === Infinity || v === -Infinity;
  const chain = (o) => { const a = []; for (let p = o, i = 0; p && i < 8; p = p.parent, i++) a.push((p.name || p.type) + (p.userData?.kind ? ':' + p.userData.kind : '')); return a.join(' < '); };

  // (a) undefined の値
  const sv0 = THREE.Material.prototype.setValues;
  THREE.Material.prototype.setValues = function (values) {
    if (values) for (const k in values) if (values[k] === undefined) rec('matUndef', { key: k, mat: this.type, name: this.name || '' });
    return sv0.call(this, values);
  };
  // (b) 囲みが NaN（geo_fast.js が後で囲みの手を差し替えるので、全部の読み込みの後に包む）
  const G = THREE.BufferGeometry.prototype;
  const nanGeo = new WeakSet();
  setTimeout(() => {
  const cbs0 = G.computeBoundingSphere;
  G.computeBoundingSphere = function () {
    const r = cbs0.call(this);
    if (this.boundingSphere && bad(this.boundingSphere.radius)) { nanGeo.add(this); rec('bsphereNaN', { key: this.name || this.type, geo: this.name || this.type, verts: this.attributes.position?.count }); }
    return r;
  };
  const cbb0 = G.computeBoundingBox;
  G.computeBoundingBox = function () {
    const r = cbb0.call(this);
    const b = this.boundingBox;
    if (b && (bad(b.min.x) || bad(b.min.y) || bad(b.min.z) || bad(b.max.x) || bad(b.max.y) || bad(b.max.z)) && !(b.min.x === Infinity && b.max.x === -Infinity)) { nanGeo.add(this); rec('bboxNaN', { key: this.name || this.type, geo: this.name || this.type, verts: this.attributes.position?.count }); }
    return r;
  };

  }, 0);
  // (d) NaN が入る所の stack
  const v3s0 = THREE.Vector3.prototype.set;
  THREE.Vector3.prototype.set = function (x, y, z) {
    if (x !== x || y !== y || z !== z) rec('v3setNaN', { key: 'Vector3.set' });
    return v3s0.call(this, x, y, z);
  };
  const cmp0 = THREE.Matrix4.prototype.compose;
  THREE.Matrix4.prototype.compose = function (p, q, s) {
    if (p.x !== p.x || p.y !== p.y || p.z !== p.z || q.x !== q.x || q.y !== q.y || q.z !== q.z || q.w !== q.w || s.x !== s.x || s.y !== s.y || s.z !== s.z) rec('composeNaN', { key: 'Matrix4.compose' });
    return cmp0.call(this, p, q, s);
  };
  // 位置が NaN の物の持ち主（兵なら兵の中身の NaN の字）
  const um0 = THREE.Object3D.prototype.updateMatrix;
  THREE.Object3D.prototype.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale;
    if (p.x !== p.x || p.y !== p.y || p.z !== p.z || q.x !== q.x || q.w !== q.w || s.x !== s.x || s.y !== s.y || s.z !== s.z) {
      const u = window.__game?.battle?.army?.units?.find?.((x) => x.mesh === this);
      rec('objNaN', { key: chain(this), mesh: chain(this), pos: [p.x, p.y, p.z].join(','), q: [q.x, q.w].join(','), s: [s.x, s.y].join(','),
        unit: u ? { type: u.type, team: u.team, alive: u.alive, taiko: !!u._taikoTaken, pos: [u.pos.x, u.pos.y, u.pos.z].join(','), heading: u.heading, nanKeys: Object.keys(u).filter((k) => typeof u[k] === 'number' && u[k] !== u[k]) } : null });
    }
    return um0.call(this);
  };
  const ta0 = THREE.Matrix4.prototype.toArray;
  THREE.Matrix4.prototype.toArray = function (a, o) {
    const e = this.elements;
    if (e[0] !== e[0] || e[5] !== e[5] || e[10] !== e[10] || e[12] !== e[12] || e[13] !== e[13] || e[14] !== e[14]) rec('m4toArrayNaN', { key: 'Matrix4.toArray' });
    return ta0.call(this, a, o);
  };
  // 向き（四元数）が NaN になった所
  for (const fn of ['setFromEuler', 'slerp', 'slerpQuaternions', 'setFromAxisAngle', 'setFromUnitVectors', 'setFromRotationMatrix', 'multiplyQuaternions', 'rotateTowards', 'set', 'copy']) {
    const f0 = THREE.Quaternion.prototype[fn];
    if (!f0) continue;
    THREE.Quaternion.prototype[fn] = function (...a) {
      const r = f0.apply(this, a);
      if (this._x !== this._x || this._w !== this._w || this._y !== this._y) rec('quatNaN', { key: 'Quaternion.' + fn, args: a.map((v) => v && typeof v === 'object' ? ['x', 'y', 'z', 'w', '_x', '_y', '_z', '_w'].filter((k) => k in v).map((k) => v[k]).join(',') : String(v)).join(' / ') });
      return r;
    };
  }
  const sma0 = THREE.InstancedMesh.prototype.setMatrixAt;
  THREE.InstancedMesh.prototype.setMatrixAt = function (i, m) {
    const e = m.elements;
    for (let k = 0; k < 16; k++) if (e[k] !== e[k]) { rec('instNaN', { key: this.name || 'InstancedMesh', mesh: chain(this) }); break; }
    return sma0.call(this, i, m);
  };

  // (c) 2 秒ごとの見回り（同じ形の同じ版は一度だけ数える）
  const checked = new WeakMap();
  const arrNaN = (a, n) => { for (let i = 0; i < n; i++) { const v = a[i]; if (v !== v) return i; } return -1; };
  function scan() {
    const sc = window.__game?.battle?.scene || window.__game?.scene;
    if (!sc) return;
    sc.traverse((o) => {
      const me = o.matrixWorld?.elements;
      if (me && (me[12] !== me[12] || me[13] !== me[13] || me[14] !== me[14] || me[0] !== me[0])) rec('worldNaN', { key: chain(o), mesh: chain(o), pos: [o.position.x, o.position.y, o.position.z].join(',') }, 'scan');
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      const g = o.geometry, p = g?.attributes?.position;
      if (p && p.array && !p.isInterleavedBufferAttribute) {
        if (checked.get(p) !== p.version) {
          checked.set(p, p.version);
          const i = arrNaN(p.array, Math.min(p.array.length, p.count * p.itemSize));
          if (i >= 0) rec('posNaN', { key: chain(o), mesh: chain(o), geo: g.name || g.type, idx: i, verts: p.count, mat: o.material?.type }, 'scan');
        }
      } else if (g && nanGeo.has(g)) rec('posNaN', { key: chain(o), mesh: chain(o), geo: g.name || g.type }, 'scan');
      if (o.isInstancedMesh) {
        const im = o.instanceMatrix;
        if (checked.get(im) !== im.version) {
          checked.set(im, im.version);
          const i = arrNaN(im.array, o.count * 16);
          if (i >= 0) rec('instMatNaN', { key: chain(o), mesh: chain(o), idx: i >> 4, count: o.count }, 'scan');
        }
      }
      const m = o.material;
      const ms = Array.isArray(m) ? m : [m];
      for (const x of ms) if (x && 'color' in x && (x.color === undefined || (x.color && x.color.r !== x.color.r))) rec('matColorBad', { key: chain(o), mesh: chain(o), mat: x.type }, 'scan');
    });
  }
  setInterval(() => { try { scan(); } catch (e) { rec('scanErr', { key: String(e) }, String(e.stack || '')); } }, 2000);
  window.__nanScan = scan;
}
