// 障害物の当たりを十二メートルの升へ分ける。升と候補の入れ物は使い回す。
// 毎コマは位置の変更だけ調べ、升をまたいだ時・増設した時だけ置き直す。
const CELL = 12;
const keyOf = (x, z) => (x + 20000) * 40000 + z + 20000;
const OLD_VER = () => typeof window !== 'undefined' && !!window.__apx?.gridver;   // __apx.gridver：前の全体の版で控えを捨てる（測りの比べ用）
export class CollisionGrid {
  constructor() {
    this.cells = new Map(); this.queries = new Map(); this.marks = new Uint32Array(0);
    this.bounds = new Int32Array(0); this.version = 0;
    this.time = NaN; this.stamp = 0; this.tick = 0;
  }
  update(list, time, structs) {
    if (this.list === list && this.time === time && this.length === list.length && this.structs === structs) return;
    let changed = this.list !== list || this.length !== list.length || this.structs !== structs;
    this.list = list; this.time = time; this.length = list.length; this.structs = structs;
    if (this.marks.length < list.length) {
      this.marks = new Uint32Array(list.length + 64);
      this.bounds = new Int32Array((list.length + 64) * 4); changed = true;
    }
    const rebuild = changed, B = this.bounds;
    // 11/18 K365（比叡山 障害物 9907・毎コマ 0.63ms）：囲みの生の値が前と同じ物は升の計算（割り算・切り捨て）を省く。値が変われば今までどおり
    if (!structs && (!this.raw || this.raw.length < list.length * 4)) { this.raw = new Float64Array((list.length + 64) * 4).fill(NaN); this.still = new Uint16Array(list.length + 64); }
    const R = this.raw, ST = this.still;
    // 12/01 クラウド kaito2（K738・K564 比叡山 alloc_prof）：障害物は形が25通りあり w.x0 などの読みが毎回数の箱を作る（9907個×4＝一コマ約480KB）。
    //   64回続けて動かなかった物は四コマに一度だけ見る（動き出した戸・倒れる塀も遅れは0.2秒まで。動いた物はまた毎コマ見る）
    if (!structs) { if (rebuild) ST.fill(0); this.tick = (this.tick + 1) & 3; }
    const tk = this.tick;
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      let x0, x1, z0, z1;
      if (!structs && !rebuild) {
        if (ST[i] >= 64 && ((i + tk) & 3) !== 0) continue;
        const at = i * 4, a0 = w.x0, a1 = w.x1, b0 = w.z0, b1 = w.z1;
        if (R[at] === a0 && R[at + 1] === a1 && R[at + 2] === b0 && R[at + 3] === b1) { if (ST[i] < 64) ST[i]++; continue; }
        ST[i] = 0;
        R[at] = a0; R[at + 1] = a1; R[at + 2] = b0; R[at + 3] = b1;
      } else if (!structs) { const at = i * 4; R[at] = w.x0; R[at + 1] = w.x1; R[at + 2] = w.z0; R[at + 3] = w.z1; }
      if (structs) {
        x0 = z0 = Infinity; x1 = z1 = -Infinity;
        // 開閉・倒壊は当たりの本処理でその場で判定する。候補は残し、同じコマでの復帰も拾う。
        if (w.seg) {
          x0 = Math.min(w.seg[0], w.seg[2]) - .7; x1 = Math.max(w.seg[0], w.seg[2]) + .7;
          z0 = Math.min(w.seg[1], w.seg[3]) - .7; z1 = Math.max(w.seg[1], w.seg[3]) + .7;
        }
        if (w.solidR) {
          x0 = Math.min(x0, w.x - w.solidR); x1 = Math.max(x1, w.x + w.solidR);
          z0 = Math.min(z0, w.z - w.solidR); z1 = Math.max(z1, w.z + w.solidR);
        }
      } else {
        x0 = w.x0 - .7; x1 = w.x1 + .7; z0 = w.z0 - .7; z1 = w.z1 + .7;
      }
      if (Number.isFinite(x0 + x1 + z0 + z1)) {
        x0 = Math.floor(x0 / CELL); x1 = Math.floor(x1 / CELL);
        z0 = Math.floor(z0 / CELL); z1 = Math.floor(z1 / CELL);
      } else { x0 = z0 = 1; x1 = z1 = 0; }
      const at = i * 4;
      if (B[at] !== x0 || B[at + 1] !== x1 || B[at + 2] !== z0 || B[at + 3] !== z1) {
        // 一つ動いただけで、動かない陣幕や柵まで全て置き直さない。
        // 古い升から外して新しい升へ入れる。候補の順は query で元に戻す。
        if (!rebuild) this.place(i, true);
        changed = true; B[at] = x0; B[at + 1] = x1; B[at + 2] = z0; B[at + 3] = z1;
        if (!rebuild) this.place(i, false);
      }
    }
    if (!changed) return;
    this.version++;
    if (!rebuild) return;
    this.epoch = (this.epoch | 0) + 1;
    for (const cell of this.cells.values()) { cell.length = 0; cell.v++; }
    for (let i = 0; i < list.length; i++) this.place(i, false);
  }
  // 12/11 改修11 t45：升の中は番号の小さい順に保ち（query で sort しない）、升ごとに版（cell.v）を持つ。
  //   門一つが動いても、その升に掛かる候補だけが作り直しになる（前は全部の控えを捨てた）
  place(i, remove) {
    const B = this.bounds, at = i * 4;
    for (let x = B[at]; x <= B[at + 1]; x++) {
      for (let z = B[at + 2]; z <= B[at + 3]; z++) {
        const key = keyOf(x, z);
        let cell = this.cells.get(key);
        if (remove) {
          if (!cell) continue;
          const n = cell.indexOf(i);
          if (n >= 0) { cell.splice(n, 1); cell.v++; }
        } else {
          if (!cell) { cell = []; cell.v = 1; this.cells.set(key, cell); }
          let n = cell.length;
          cell.push(i);
          while (n > 0 && cell[n - 1] > i) { cell[n] = cell[n - 1]; n--; }
          cell[n] = i; cell.v++;
        }
      }
    }
  }
  // 四角（x0..x1, z0..z1）に掛かる升の物を一度ずつ fn(i) に渡す（順は升の順。11/9 矢玉の当たり用）。升の数が多すぎる時は false
  forBox(x0, z0, x1, z1, fn) {
    const i0 = Math.floor(x0 / CELL), i1 = Math.floor(x1 / CELL), j0 = Math.floor(z0 / CELL), j1 = Math.floor(z1 / CELL);
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > this.cells.size + 16) return false;
    if (++this.stamp >= 0xffffffff) { this.marks.fill(0); this.stamp = 1; }
    for (let ix = i0; ix <= i1; ix++) for (let iz = j0; iz <= j1; iz++) {
      const cell = this.cells.get(keyOf(ix, iz));
      if (!cell) continue;
      for (let k = 0; k < cell.length; k++) { const i = cell[k]; if (this.marks[i] !== this.stamp) { this.marks[i] = this.stamp; fn(i); } }
    }
    return true;
  }
  // 12/12 F24（?f24far）：点を物（P.x・P.z）で受ける口。升の番号（整数）だけを下の _qc4 へ渡す（小数の引数の箱を作らない・同じ答え）
  queryP(P) {
    const x = P.x, z = P.z;
    return this._qc4(Math.floor((x - 2) / CELL), Math.floor((x + 2) / CELL), Math.floor((z - 2) / CELL), Math.floor((z + 2) / CELL));
  }
  query(x, z) {
    // 二メートルの余裕も含めた同じ升なら、兵ごと・二度の当たりごとに集め直さない。
    return this._qc4(Math.floor((x - 2) / CELL), Math.floor((x + 2) / CELL), Math.floor((z - 2) / CELL), Math.floor((z + 2) / CELL));
  }
  _qc4(x0, x1, z0, z1) {
    // 11/21 クラウド k365-03（K564 掃除の跳ね・小田原 alloc_prof）：鍵が三十億を超えて小さな整数に収まらず、引くたびに数の箱を作っていた。
    //   升の番号が ±511 の内（±六千m）は小さな鍵、外は元の鍵（負の数にして重ならないように）
    const key = x0 > -512 && x0 < 512 && z0 > -512 && z0 < 512
      ? ((x0 + 512) * 1024 + z0 + 512) * 4 + (x1 - x0) * 2 + z1 - z0
      : -(keyOf(x0, z0) * 4 + (x1 - x0) * 2 + z1 - z0) - 1;
    // 掛かる升の版の合計（升の版は増えるだけなので、どれか一つが変われば合計も変わる）と、全部の置き直しの回（epoch）
    const cells = this.cells, Q = this._qc || (this._qc = []);
    let sum = 0, nq = 0;
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const cell = cells.get(keyOf(ix, iz));
      if (cell) { sum += cell.v; if (cell.length) Q[nq++] = cell; }
    }
    const ver = OLD_VER() ? this.version : sum, ep = this.epoch | 0;
    let cached = this.queries.get(key);
    if (cached && cached.version === ver && cached.epoch === ep) return cached.ids;
    if (!cached) {
      if (this.queries.size >= 512) {
        const oldest = this.queries.keys().next().value;
        cached = this.queries.get(oldest); this.queries.delete(oldest);
      } else cached = { ids: [], version: -1, epoch: -1 };
      this.queries.set(key, cached);
    }
    const out = cached.ids; out.length = 0; cached.version = ver; cached.epoch = ep;
    this.misses = (this.misses | 0) + 1;
    if (nq === 1) { const c = Q[0]; for (let k = 0; k < c.length; k++) out.push(c[k]); Q[0] = null; return out; }
    // 升ごとに小さい順なので、頭を比べて合わせる（同じ番号は一度だけ）。sort しない
    const H = this._qh || (this._qh = new Int32Array(16));
    if (H.length < nq) this._qh = new Int32Array(nq * 2);
    const HH = this._qh; HH.fill(0, 0, nq);
    let last = -1;
    for (;;) {
      let best = -1, bv = Infinity;
      for (let c = 0; c < nq; c++) { const cl = Q[c]; if (HH[c] < cl.length && cl[HH[c]] < bv) { bv = cl[HH[c]]; best = c; } }
      if (best < 0) break;
      HH[best]++;
      if (bv !== last) { out.push(bv); last = bv; }
    }
    for (let c = 0; c < nq; c++) Q[c] = null;
    return out;
  }
}
