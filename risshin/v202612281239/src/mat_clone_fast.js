// K736（12/04 iMac 段3 重さ）：材質の写し（material.clone・copy）で、userData の中の絵を PNG に書き出さない。
//   three r160 の Material.copy は userData を JSON.parse(JSON.stringify(...)) で写すので、userData に絵（Texture）があると
//   Texture.toJSON → 絵の中身を canvas.toDataURL（PNG の書き出し）まで毎回やっていた（写した先では絵でなく JSON の残骸になる）。
//   設楽原（武田側）の測りで、戦の最中に川の濡れ（water_body.js cloneWaterMaterial・waterMaterial）・背の旗（humans_lifecycle.js nearFlagMat）・
//   人の束の色替え（army_human_batch.js variantOf）から呼ばれ、一回ごとに重いコマになっていた。
//   直し：userData に絵がある時だけ、JSON を通さず同じ形に写す。絵の所も three の Texture.toJSON の答えそのもの（前と一字も同じ）を作るが、
//   書き出した絵の中身は答えに入らず捨てられていたので、絵の中身の書き出し（Source.toJSON）だけを飛ばす。
//   絵の無い userData は今まで通り three の写し。?apx の oldclone（window.__apx.oldclone）で前の通り
// 12/27 立身（起動直後の落ち・紙 docs/specs/serialize_1227.md）：K736 は「材質の写し」で「userData の直の絵」だけを覆っていた。
//   ①物の写し（Object3D.copy＝mesh.clone・three r160 も userData を JSON.parse(JSON.stringify(...)) で写す）と絵の写し（Texture.copy）は素通り
//   ②userData の中の材質・物・形（toJSON を持つ three の物）は hasTex が見ず three の写しへ落ち、Material.toJSON → その材質の絵の全部を
//     PNG の字（canvas.toDataURL）・数の並び（Array.from(data)）に書き出していた（固めた絵は「Unable to serialize Texture.」）。
//     兜・胴の userData.surfaceFine（材質）を持つ部品の clone（humans_prepare.js humanProgramSamples ほか）が戦の支度で束になり、記憶の山で携帯が落ちた。
//   直し：三つの写し（Material.copy・Object3D.copy・Texture.copy）の皆が通るここで、userData の中の three の重い物（絵・材質・物・形・頂点の並び・骨）は
//     JSON を通さず、名札だけ（{ uuid, type, name }＝前と同じ「three の物でない素の物」）を写す。素の値は前と同じ形に写す。
//     Texture.toJSON が呼ばれた数は globalThis.__texJSON に数える（check.mjs --serialize・serialize_count.mjs が見張る。0 が物差し）。?apx の oldclone で前の通り
import * as THREE from 'three';

const OLD = () => typeof window !== 'undefined' && window.__apx?.oldclone;
const heavy = (v) => v.isTexture || v.isMaterial || v.isObject3D || v.isBufferGeometry || v.isSource || v.isBufferAttribute || v.isInterleavedBuffer || v.isInterleavedBufferAttribute || v.isSkeleton;
// userData の中に three の重い物があるか（無ければ今まで通り three の写し）
const hasHeavy = (v, d) => {
  if (!v || typeof v !== 'object' || d > 6 || ArrayBuffer.isView(v)) return false;
  if (heavy(v)) return true;
  if (typeof v.toJSON === 'function') return false;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x = v[i]; if (x && typeof x === 'object' && hasHeavy(x, d + 1)) return true; } return false; }
  for (const k in v) { const x = v[k]; if (x && typeof x === 'object' && Object.prototype.hasOwnProperty.call(v, k) && hasHeavy(x, d + 1)) return true; }
  return false;
};
const viaJSON = (v) => { const s = JSON.stringify(v); return s === undefined ? undefined : JSON.parse(s); };
const tag = (v) => ({ uuid: v.uuid, type: v.type, name: v.name });   // 名札（JSON の残骸の代わり。絵・材質の中身は書き出さない）
// JSON.parse(JSON.stringify(v)) と同じ形。ただし three の重い物は名札だけ
const copyUD = (v, d) => {
  if (v === null) return null;
  const t = typeof v;
  if (t === 'number') return Number.isFinite(v) ? v : null;
  if (t === 'string' || t === 'boolean') return v;
  if (t !== 'object') return t === 'bigint' ? viaJSON(v) : undefined;   // undefined・関数・symbol は JSON でも消える（bigint は JSON と同じく投げる）
  if (heavy(v)) return tag(v);
  if (d > 20 || typeof v.toJSON === 'function' || ArrayBuffer.isView(v)) return viaJSON(v);   // 深すぎる（輪になった）物は JSON と同じく投げる
  if (Array.isArray(v)) return v.map((x) => { const r = copyUD(x, d + 1); return r === undefined ? null : r; });
  const o = {};
  for (const k of Object.keys(v)) { const r = copyUD(v[k], d + 1); if (r !== undefined) o[k] = r; }
  return o;
};
// 三つの写しの口（材質・物・絵）。どれも three は userData を JSON で写す。重い物がある時だけ、userData を外して three の写しを通し、後から写す
for (const C of [THREE.Material, THREE.Object3D, THREE.Texture]) {
  const P = C.prototype;
  if (P.__cloneFast) continue;
  P.__cloneFast = true;
  const orig = P.copy;
  P.copy = function (source, ...rest) {
    const ud = source && source.userData;
    if (!ud || !hasHeavy(ud, 0) || OLD()) return orig.call(this, source, ...rest);
    source.userData = {};
    try { orig.call(this, source, ...rest); } finally { source.userData = ud; }
    this.userData = copyUD(ud, 0);
    return this;
  };
}
// 見張り：絵の JSON 書き出し（Texture.toJSON）の数。0 が物差し。初めの三度だけ呼び元を出す
if (!THREE.Texture.prototype.__jsonCount) {
  const TP = THREE.Texture.prototype;
  TP.__jsonCount = true;
  const tj = TP.toJSON;
  TP.toJSON = function (meta) {
    const n = globalThis.__texJSON = (globalThis.__texJSON || 0) + 1;
    if (n <= 3) { try { console.warn('[絵のJSON書き出し] ' + n + ' ' + String(new Error().stack).split('\n').slice(2, 7).map((l) => l.trim()).join(' < ')); } catch (e) { /* 出せなくてよい */ } }
    return tj.call(this, meta);
  };
}
// （二本目の回の直し・下の帯。上の名札の写しで写しの口からは JSON が出なくなったので、これは写しの間に他の道で toJSON が呼ばれた時の控え）
// 12/27 立身 K1700 の続き（司令塔 16:40 の②・docs/specs/start_stop_1227.md「⑧ 絵の書き出しの束」）：1.14 の携帯AA で落ちる直前に「THREE.Texture: Unable to serialize Texture.」が
//   一度に束で出ていた（大河内 152 回→2.4 秒後に落ち・金ヶ崎 80・稲葉山 80 回。通った稲生は 0）。呼び元を stack で絞ると、上の Material.copy ではなく
//   **Object3D.copy（part.clone）の userData の JSON 写し**だった：humans_prepare.js humanProgramSamples が兜・胴の部品を clone し、その userData の surfaceFine・surfaceBase（材質）を
//   JSON.stringify が Material.toJSON→Texture.toJSON→Source.toJSON で書き出し、canvas の絵は PNG（toDataURL）に、手放した絵（f10texfree の印）は「Unable to serialize」になる（箱の大河内で支度の中に 88 回・PNG 42 枚）。
//   写した先の userData の絵の所は JSON の残骸で誰も使わない（上の K736 と同じ）。皆が通る一か所＝three の写し（Object3D・Material・Texture・BufferGeometry の copy）の間だけ、
//   絵の元の書き出し（Source.toJSON）の中身を空（url ''・uuid はそのまま）にする。形・材質・絵・画質は触らない。?k1227ser=0 で前
const SER = !(typeof location !== 'undefined' && /[?&]k1227ser=0(&|$)/.test(location.search));
export const SER_STAT = { copies: 0, light: 0 };
if (SER && !THREE.Source.prototype.__serLight) {
  const SP = THREE.Source.prototype; SP.__serLight = true;
  let light = 0;
  const sOrig = SP.toJSON;
  SP.toJSON = function (meta) {
    if (!light) return sOrig.call(this, meta);
    const root = meta === undefined || typeof meta === 'string';
    if (!root && meta.images[this.uuid] !== undefined) return meta.images[this.uuid];
    const out = { uuid: this.uuid, url: '' };
    if (!root) meta.images[this.uuid] = out;
    SER_STAT.light++;
    return out;
  };
  for (const C of [THREE.Object3D, THREE.Material, THREE.Texture, THREE.BufferGeometry]) {
    const P = C.prototype, c0 = P.copy;
    if (typeof c0 !== 'function') continue;
    P.copy = function (...a) { light++; SER_STAT.copies++; try { return c0.apply(this, a); } finally { light--; } };
  }
  if (typeof window !== 'undefined') window.__serLight = SER_STAT;
}
