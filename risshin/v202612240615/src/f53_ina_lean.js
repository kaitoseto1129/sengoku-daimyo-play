// 12/24 クラウド F53（K727 稲葉山の持ち物・?f53ina=1・既定は切）：景色の形（城・建物・柵・地形・景物の束）は、GPU へ送った後も
//   法線・uv・色・接線の配列を JS に持ったままだった（three は既定で捨てない。稲葉山 150 秒で場面の形の配列 155MB）。
//   戦が始まって 12 秒の時に一度だけ、景色の形の法線・uv・色・接線を「次に GPU へ送った直後に手放す」印を付け、一度だけ送り直させる
//   （まだ描いていない LOD の段などは、初めて描いて送った時に手放す）。位置と番号は残す（カメラ・道・落ちる所の当たりは位置と面だけを読む。
//   当たりの答えの uv・normal を読む所は無い＝grep で確かめた）。兵・馬・束ねた兵・骨入り・写しの束・点・線は触らない。
//   GPU に送った中身は同じなので描く画素は同じ。送り直しは一度だけ（数 MB の書き込み）。
import * as THREE from 'three';

export const F53INA = typeof location !== 'undefined' && /[?&]f53ina=1(&|$)/.test(location.search);
const DROP = ['normal', 'uv', 'uv1', 'uv2', 'color', 'tangent'];
const SKIP_NAME = /unit|human|hum|vat|k809|horse|uma|corpse|mukuro|flag|nobori|sashi|hata|batchHuman|soldier|arrow|ya_|spear|yari/i;
const EMPTY = { f: new Float32Array(0), u8: new Uint8Array(0), u16: new Uint16Array(0) };
const STAT = { geos: 0, attrs: 0, mb: 0, skipped: 0 };
if (typeof window !== 'undefined') window.__f53ina = STAT;

function emptyLike(a) { return a instanceof Float32Array ? EMPTY.f : a instanceof Uint16Array ? EMPTY.u16 : a instanceof Uint8Array ? EMPTY.u8 : new a.constructor(0); }
function dropAfterUpload() {
  // three の WebGLAttributes が送った直後に呼ぶ（this＝属性）。送った後の中身は GPU にあり、版（version）は変わらないので二度と読まれない
  // 12/24 F53（F22 の十戦続けの漏れの二つ目）：main.js は BufferAttribute.prototype.onUploadCallback を GPU だけの写し（F02）の帳付けに使う。
  //   一つずつの属性に onUploadCallback を置くとその帳付けが飛ばされて前の戦の物が残った。先に元（prototype）の手を呼んでから手放す
  try { THREE.BufferAttribute.prototype.onUploadCallback.call(this); } catch (e) { /* 元の手が投げても手放しは続ける */ }
  const dsc = Object.getOwnPropertyDescriptor(this, 'array'); const a = dsc && 'value' in dsc ? dsc.value : null; if (!a || !a.length) return;
  STAT.mb += a.byteLength / 1048576; STAT.attrs++;
  this.array = emptyLike(a); delete this.onUploadCallback;   // 元（prototype）の手に戻す
}

const DRY = typeof location !== 'undefined' ? +((location.search.match(/[?&]f53inadry=(\d)/) || [])[1] || 0) : 0;   // 道具だけ：1＝洗うだけ・2＝印だけ（送り直さない）
export function f53InaLean(battle) {
  const sc = battle.scene; if (!sc) return STAT;
  const unitRoots = new Set(); for (const u of battle.army?.units || []) for (const o of [u.mesh, u.human?.root, u.horse]) if (o && o.isObject3D) unitRoots.add(o);
  const isUnit = (o) => { for (let q = o; q; q = q.parent) { if (unitRoots.has(q)) return true; if (q.name && SKIP_NAME.test(q.name)) return true; if (q.userData && (q.userData.hum || q.userData.unit || q.userData.lazy || q.userData.keepAllCpu || q.userData.noLean)) return true; } return false; };
  const bad = new Set(), good = new Set();
  sc.traverse((o) => {
    const g = o.geometry; if (!g || !g.isBufferGeometry) return;
    if (/batch/i.test(o.name || '') || o.userData?.armyBatch || o.userData?.staticBatch || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.isPoints || o.isLine || o.isSprite || isUnit(o) || g.userData?.lazy || g.userData?.keepAllCpu || g.morphAttributes && Object.keys(g.morphAttributes).length) { bad.add(g); return; }
    good.add(g);
  });
  const badA = new Set(); for (const g of bad) for (const k in g.attributes) badA.add(g.attributes[k]);
  // 12/24 F53（F22 の十戦続けで ?f53ina 入りだけ JS が 645→1018MB に溜まった）：束ねの lean（static_batch K675）の元は、要る時に束の配列（dst）から写し戻す。
  //   束の配列を手放すと写し戻しが空を写し、片付けの途中で写し戻しが走ると前の戦の物が残る。束（dst）と、束ねの元・GPU だけの写し（?f02gpucopy の _gpuRef）の属性は触らない
  sc.traverse((o) => { const g = o.geometry; if (!g || !g.attributes) return; for (const k in g.attributes) { const at = g.attributes[k]; const sl = at && at._sbLean; if (sl && sl.dst) badA.add(sl.dst); if (at && (at._gpuRef || at._sbLean)) bad.add(g); } });
  for (const b0 of [globalThis.__sbBatches, globalThis.__gpuOnly?.attrs].filter(Boolean)) try { for (const x of b0) { const at = x?.geometry?.attributes || x?.attributes; if (at) for (const k in at) badA.add(at[k]); else if (x?.isBufferAttribute) badA.add(x); } } catch (e) { /* 無ければ見ない */ }
  if (DRY === 1) { STAT.geos = good.size; return STAT; }
  for (const g of good) {
    if (bad.has(g)) { STAT.skipped++; continue; }
    let n = 0;
    for (const k of DROP) { const a = g.attributes[k]; if (!a || !a.isBufferAttribute || a.isInterleavedBufferAttribute || a._unitShared || Object.prototype.hasOwnProperty.call(a, 'onUploadCallback') || a._sbLean || a._gpuRef || a._poolRef || a.keepCpu || badA.has(a)) continue; const dsc = Object.getOwnPropertyDescriptor(a, 'array'); if (!dsc || !('value' in dsc) || !dsc.value || !dsc.value.length) continue;   /* 12/24 F53：束ねの lean（static_batch の K675）は array を読むと束から写し戻すので、読まずに中身の有無を見る */ a.onUploadCallback = dropAfterUpload; if (DRY !== 2) a.needsUpdate = true; n++; }
    if (n) STAT.geos++;
  }
  return STAT;
}
