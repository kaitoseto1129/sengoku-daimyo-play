// 12/19 クラウド F72（重さ k06 関ヶ原・?f72rows=1 の時だけ・既定は切）：兵の束（BatchedMesh）の行列の絵を、使った行だけ GPU へ送る。
//   three r160 は setMatrixAt が一つでも書くと、行列の絵（unitBatch は 64×64・64KB）を丸ごと texSubImage2D で送り直す。
//   k06 200 秒では束が十四ほどあり、どれも使う行は 64 行のうち 1〜6 行なのに、一コマで約 845KB を送っていた（止めた場面でも毎コマ）。
//   直し：書いた行列（setMatrixAt・addGeometry の単位の行列）のうち一番下の行を覚え、送る時は 0 行目からその行までだけを送る。それより下の行は前に送った時から JS の中身が変わっておらず、
//   GPU の中身と同じ（絵の場所を取り直す texStorage2D の後は丸ごと送る）。GPU に乗る値は前と一つも違わないので、描く画素は同じ。
//   馬の骨の絵（horse_inst.js horseInstBones・一頭一行・毎コマ 0 行目から書き直す）も同じ口で、このコマに書いた行までを送る。
//   それより下の行は前のコマの古い値のまま残るが、どの写しもこのコマの行（0〜書いた行）しか読まないので、描く画素は同じ。
const F72ROWS = typeof location !== 'undefined' && /[?&]f72rows=1(&|$)/.test(location.search);
export const F72LEAK = typeof location !== 'undefined' && !/[?&]f72leak=0(&|$)/.test(location.search);   // 12/20 F72（K564）：battle.js の def.floorGmMin が前の戦を掴む道を断つ
export const F72_STAT = globalThis.__f72rows = { on: F72ROWS, part: 0, full: 0, kbSaved: 0 };
const HI = new WeakMap();   // 行列の絵の配列 → { w, h, hi（書いた一番下の行＋1）, fullNext }
export function __f72Set(v) { const was = F72_STAT.on; F72_STAT.on = !!v; return was; }   // 確かめ用（同じ頁で切と入を交互に描く。切の間も行は覚える）
// 書いた行を覚える（行列の絵の配列・幅・高さ・書いた行）。馬の骨の絵（horse_inst.js・一頭一行）も使う
export function f72Mark(d, w, h, row) {
  if (!F72ROWS) return;
  let e = HI.get(d);
  if (!e) { e = { w, h, hi: h, fullNext: true }; HI.set(d, e); }   // 初めて見た絵は丸ごと送る
  if (row + 1 > e.hi) e.hi = row + 1;
}
// 写しの束（InstancedMesh の写しの属性）：0〜n 番だけ書いて count=n にし needsUpdate を立てる所（印・矢の雨・炎・馬の紐・遠い兵の束）で、
//   GPU へ送るのも 0〜n 番だけにする。n 番より後ろは count の外で描かれない。どの所も毎コマ 0〜count を書き直してから needsUpdate を立てるので、
//   count が増えた時も同じコマで送り直される。n=0 の時は長さ 0（WebGL2 では「終わりまで」の意味になる）を避けて一つ分だけ送る。
export function f72Inst(attr, n) {
  if (!F72ROWS || !F72_STAT.on || !attr || !attr.addUpdateRange || attr.isInterleavedBufferAttribute) return;
  const len = Math.max(1, n | 0) * attr.itemSize;
  if (len >= attr.array.length) return;
  attr.clearUpdateRanges(); attr.addUpdateRange(0, len);
  F72_STAT.inst = (F72_STAT.inst || 0) + 1;
}
export function installF72Rows(THREE, renderer) {
  if (!F72ROWS || !renderer || !renderer.state || !THREE.BatchedMesh) return false;
  const BP = THREE.BatchedMesh.prototype;
  if (BP.__f72rows) return true;
  BP.__f72rows = true;
  // 行列を書く口は二つ：setMatrixAt と addGeometry（新しい形の行に単位の行列を書く）。どちらも書いた行を覚える
  const mark = (bm, id) => {
    const t = bm._matricesTexture, d = t && t.image && t.image.data;
    if (d && id >= 0) f72Mark(d, t.image.width, t.image.height, (id * 4) / t.image.width | 0);
  };
  const setM = BP.setMatrixAt, addG = BP.addGeometry;
  BP.setMatrixAt = function (id, m) {
    const r = setM.call(this, id, m);
    if (id < this._geometryCount && this._active[id] !== false) mark(this, id);
    return r;
  };
  BP.addGeometry = function () {
    const id = addG.apply(this, arguments);
    mark(this, id);
    return id;
  };
  const st = renderer.state, sub = st.texSubImage2D, stor = st.texStorage2D;
  let allocated = false;
  st.texStorage2D = function () { allocated = true; return stor.apply(this, arguments); };
  st.texSubImage2D = function (target, level, x, y, w, h, format, type, data) {
    const fresh = allocated; allocated = false;
    const e = data && arguments.length === 9 && HI.get(data);
    if (e && level === 0 && x === 0 && y === 0 && w === e.w && h === e.h) {
      const rows = e.hi;
      e.hi = 0;
      if (fresh || e.fullNext || !F72_STAT.on || rows >= h || rows <= 0) { e.fullNext = false; F72_STAT.full++; return sub.call(this, target, level, x, y, w, h, format, type, data); }
      F72_STAT.part++; F72_STAT.kbSaved += (h - rows) * w * 16 / 1024;
      return sub.call(this, target, level, x, y, w, rows, format, type, data.subarray(0, rows * w * 4));
    }
    return sub.apply(this, arguments);
  };
  return true;
}
