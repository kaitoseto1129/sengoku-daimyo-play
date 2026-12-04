// K736（12/04 iMac 段3 重さ）：材質の写し（material.clone・copy）で、userData の中の絵を PNG に書き出さない。
//   three r160 の Material.copy は userData を JSON.parse(JSON.stringify(...)) で写すので、userData に絵（Texture）があると
//   Texture.toJSON → 絵の中身を canvas.toDataURL（PNG の書き出し）まで毎回やっていた（写した先では絵でなく JSON の残骸になる）。
//   設楽原（武田側）の測りで、戦の最中に川の濡れ（water_body.js cloneWaterMaterial・waterMaterial）・背の旗（humans_lifecycle.js nearFlagMat）・
//   人の束の色替え（army_human_batch.js variantOf）から呼ばれ、一回ごとに重いコマになっていた。
//   直し：userData に絵がある時だけ、JSON を通さず同じ形に写す。絵の所も three の Texture.toJSON の答えそのもの（前と一字も同じ）を作るが、
//   書き出した絵の中身は答えに入らず捨てられていたので、絵の中身の書き出し（Source.toJSON）だけを飛ばす。
//   絵の無い userData は今まで通り three の写し。?apx の oldclone（window.__apx.oldclone）で前の通り
import * as THREE from 'three';

const M = THREE.Material.prototype;
if (!M.__cloneFast) {
  M.__cloneFast = true;
  const orig = M.copy;
  const hasTex = (v, d) => {
    if (!v || typeof v !== 'object' || d > 6 || ArrayBuffer.isView(v)) return false;
    if (v.isTexture) return true;
    if (typeof v.toJSON === 'function') return false;
    for (const k of Object.keys(v)) if (hasTex(v[k], d + 1)) return true;
    return false;
  };
  const viaJSON = (v) => { const s = JSON.stringify(v); return s === undefined ? undefined : JSON.parse(s); };
  // JSON.parse(JSON.stringify(v)) と同じ結果。絵は toJSON に「その絵の中身はもう書いた」印（meta.images）を渡し、中身の書き出しを飛ばす
  const texJSON = (v) => { const meta = { textures: {}, images: {} }; if (v.source) meta.images[v.source.uuid] = { uuid: v.source.uuid }; return viaJSON(v.toJSON(meta)); };
  const copyUD = (v, d) => {
    if (v === null) return null;
    const t = typeof v;
    if (t === 'number') return Number.isFinite(v) ? v : null;
    if (t === 'string' || t === 'boolean') return v;
    if (t !== 'object') return t === 'bigint' ? viaJSON(v) : undefined;   // undefined・関数・symbol は JSON でも消える（bigint は JSON と同じく投げる）
    if (v.isTexture) return texJSON(v);
    if (d > 20 || typeof v.toJSON === 'function') return viaJSON(v);   // 深すぎる（輪になった）物は JSON と同じく投げる
    if (Array.isArray(v)) return v.map((x) => { const r = copyUD(x, d + 1); return r === undefined ? null : r; });
    const o = {};
    for (const k of Object.keys(v)) { const r = copyUD(v[k], d + 1); if (r !== undefined) o[k] = r; }
    return o;
  };
  M.copy = function (source) {
    const ud = source.userData;
    if (!hasTex(ud, 0) || (typeof window !== 'undefined' && window.__apx?.oldclone)) return orig.call(this, source);
    source.userData = {};
    try { orig.call(this, source); } finally { source.userData = ud; }
    this.userData = copyUD(ud, 0);
    return this;
  };
}
