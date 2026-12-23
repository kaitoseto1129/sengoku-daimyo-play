// 人の処理：衣服と装備。外部向けの入口は humans.js。
import { P as armorPaint, at as armorAt, MK, dequantize, LruMap, iroLaceColor } from './units_model.js';
import { namedKacchu } from './named_kacchu.js';
import { DOMARU, wantsDomaru, crowdDomaru } from './humans_armor.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAC_BLACK, LAC_SABI, LAC_AKA, LAC_MIX1, LAC_MIX2, KIND_AKA, KIND_SABI, ASHI_ONE } from './lacquer_kind.js';
import { SRC, limbFit, kusaPlates, plateOf, HEAD, humanLook } from './humans_shared.js';
import { katoGeometry, headEnvelope } from './units.js';
import { IMP_TINT } from './imp_tint.js';
import { MEM_TIGHT } from './settings.js';
import { REAL_BODY } from './humans_crowd_body.js';


// 近距離専用の打ち出しと縅。元の形は変えず、骨へ付ける前に同じ部品へ結合する。
// 遠距離・影の lookParts(false) は打ち出しを重ねない（色の作り分け soldierVariety だけ layParts で掛ける）。形は姿ごとに共有し、描く回数は増やさない。
// 12/09 F20（K564・iPhone の記憶）：描く画面の上の五戦（小谷・設楽原・有岡・本能寺・長島 60秒）で、近い具足の重ね（enhance）が 6〜15MB 残り、
//   手放した人の分も 320 件まで抱えていた。携帯（MEM_TIGHT）は形の置き場（units_model.js geoCache）と同じく MB の枠（4MB）と弱い参照で持ち、
//   枠から外した形もまだ兵が着ていれば拾い直す（同じ形を二つ作らない）。誰も着ていない形は手放せる。形と色は同じ。?f20dress=0 で前の通り
const F20_DRESS = MEM_TIGHT && !(typeof location !== 'undefined' && /[?&]f20dress=0\b/.test(location.search));
const nearArmorGeos = new LruMap(320, F20_DRESS ? 4 : 0, F20_DRESS);   // 人ごとの鍵（src.uuid）。人を手放した後も残るので上限つき（10/19）
if (F20_DRESS && typeof WeakRef === 'function') nearArmorGeos.weak = new Map();
let armorBox = null;
// ---- 兵の具足の作り分け（共通の差の3「兵が灰・黒の同じ形で単調」。10/31）----
// 身分（足軽・侍）と家ごとに、漆・威糸・脚絆・陣笠の色と形を六通りに分ける。人の鍵（vi%6）は lookParts の形の鍵に入っているので、
//   形の数も材質の数も増えない（頂点の色を塗り替えるだけ。共通の UNIT_MAT のまま）。名のある武将・本人・僧兵・小袖は触らない。
//   色は戦国の実物の具足の色（黒漆・溜塗・茶・錆・朱の褪せ）。青（紺・縹）は使わない（kaito 10/29）。
// 足軽の御貸具足の色（kaito 10/31 夜・docs/risshin_tasks.md）：軍ごとに三通り。陣笠と胴は同じ色。青は使わない。
//   ①黒漆（多くの家）：真っ黒の平らな塗りでなく、照りの差・下地の茶の剥げ・泥で六通り
//   ②錆地（一揆・雑賀・小さな家・寄せ集め）：くすんだ茶がかった鉄色に、所々の錆の赤茶
//   ③赤備え（武田・井伊・真田）：朱の濃さと褪せで六通り
// 表は lacquer_kind.js（遠い大軍と同じ）
// 侍（具足の作り分けは前のまま）
const VAR_LAC1 = [[null, 0, 1], [0x16120f, 0.9, 1], [0x4a2414, 0.85, 1], [0x5e4028, 0.8, 1], [0x6a2a1a, 0.7, 1], [0x4a4642, 0.8, 1]];
const VAR_RED = [[null, 0, 1], [0x6a2216, 0.5, 1], [0x8a3420, 0.45, 1], [0x4a1e14, 0.5, 1], [0x7a3020, 0.4, 1], [0x5a1a12, 0.55, 1]];
const VAR_LACE = [[null, 0], [0x7a4e2a, 0.7], [0x6a6e3a, 0.65], [0x8e3024, 0.65], [0xbcb294, 0.6], [0x5e3450, 0.6]];
const VAR_PERM = [3, 0, 4, 1, 5, 2];
const varCol = new THREE.Color(), varTmp = new THREE.Color();
function soldierVar(L) {
  if (L.hero || L.oldGood || L.sohei || L.kosode || L.nanban || namedKacchu(L) || (L.tier || 0) >= 2 || L.kacchu || typeof L.face === 'string' || L.takedaRed) return null;
  const T = L.tier || 0, vi = (L.vi || 0) % 6;
  let h = 2166136261;
  // 家ごとの並べ替え（同じ家の中では人ごとの鍵 vi だけで決まる）
  for (const ch of String(L.mon || '') + '|' + (L.lace | 0) + '|' + T) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const rot = (h >>> 0) % 6, iL = (vi + rot) % 6, iC = VAR_PERM[(vi + rot) % 6], iK = (vi + 2 * rot + 1) % 6, iS = (vi + 3 * rot + 4) % 6;
  const base = new THREE.Color(L.armor ?? 0x24221f), hs = base.getHSL({});
  const red = hs.s > 0.45 && (hs.h < 0.05 || hs.h > 0.95) && hs.l > 0.15;
  const f = String(L.flag || L.mon || '');
  const hk = T > 0 ? 0 : red || KIND_AKA.has(f) || KIND_AKA.has(L.mon) ? 3 : !ASHI_ONE && KIND_SABI.has(f) ? 2 : 1;   // 12/04 1.11①：錆地の家も足軽は黒漆に揃える
  // 11/3 kaito の手本 docs/ashigaru_ref_1101/ref8_uniform「一つの家の足軽は全員同じ姿。隊の中ではばらつかせない」：
  //   足軽（T 0）は家の一つの漆・縅・袴・袖・笠の形に揃え、人ごとの差は使い込みの照り（明るさの倍）だけ。前の六通りの色の表（縅・袴・袖・笠の形・笠の漆）はやめた
  const ashT = [LAC_AKA, LAC_MIX2, LAC_MIX1][hk === 3 ? 0 : hk === 2 ? 1 : 2][0];
  const wear = [1, 1.08, 0.94, 1.04, 0.97, 1.11][iL];
  const lacT = T === 0 ? [ashT[0], ashT[1], ashT[2] * wear] : (red ? VAR_RED : VAR_LAC1)[iL];
  return { iL, iC, iK, iS, T, hk, lac: lacT, lace: T === 0 ? [null, 0] : VAR_LACE[iC], kya: [null, 0], sode: [null, 0], hat: T === 0 && /^jingasa/.test(L.hat || '') ? [1, 1] : null, hatLac: T === 0 ? lacT : (red ? VAR_RED : VAR_LAC1)[(iL + (vi % 2 ? 2 : 0)) % 6] };
}
// 遠い軽い兵の束（world_army.js の makeImpostor）へ渡す、近い兵と同じ作り分けの色（胴の漆・威糸・笠）。
//   同じ soldierVar（同じ種と色の表）から、近い形の塗り替え（nearArmorParts・recolorGeo）と同じ混ぜ方で出す。作り分けの無い者は null
// K705 家ごとの色（12/1 iMac 家の係）：足軽の家の縅（units.js が旗の名から一色選ぶ look.odoshi）が、K697 の体（近くの骨の人と
//   焼いた動きの束）には届かず、どの家も同じ茶の縅（lace 0x5a4d3e）に並んだ（docs/status/k705/ie_*）。足軽は家の縅を体の縅へ。
//   一つの家は一色（kaito 11/3「一つの家の足軽は全員同じ姿」）：人ごとの明るさの差（六通り）は家の基の色へ寄せ、形の数を増やしすぎない。?ieodo=0 で前
const ODO_BASE = [0x86963e, 0xb23a2a, 0xa67238, 0xc8be9e, 0x86507a, 0x3a5c98, 0x62a2aa].map((c) => new THREE.Color(c));
const ODO_ON = typeof location === 'undefined' || !/[?&]ieodo=0/.test(location.search);
const _odo = new Map(), _oc = new THREE.Color();
function houseOdo(L) {
  // 12/04 kaito 1.11①：足軽の縅を家ごとに萌黄・紅・橙・白・紫へ分けるのをやめ、全家で一つ（units.js の look.lace のまま）。?ashione=0 で前
  if (!ODO_ON || ASHI_ONE || L.odoshi == null || (L.tier ?? 0) > 0) return null;
  let v = _odo.get(L.odoshi);
  if (v === undefined) {
    _oc.set(L.odoshi); const s = _oc.r + _oc.g + _oc.b || 1;
    let best = 0, bd = Infinity;
    ODO_BASE.forEach((b, i) => { const t = b.r + b.g + b.b, d = Math.abs(_oc.r / s - b.r / t) + Math.abs(_oc.g / s - b.g / t) + Math.abs(_oc.b / s - b.b / t); if (d < bd) { bd = d; best = i; } });
    v = _oc.copy(ODO_BASE[best]).multiplyScalar(0.84).getHex(); _odo.set(L.odoshi, v);
  }
  return v;
}
function soldierTint(look0) {
  const L = humanLook(look0), V = soldierVar(L);
  if (L.sohei || L.nanban || L.kosode || L.hero) return null;
  const ho = houseOdo(L);
  // 作り分けの無い者（名のある具足など）も、近い形と同じ漆・笠の色（humanLook の後の色）にそろえる
  if (!V) return { lac: L.armor ?? 0x24221f, lace: ho ?? L.lace ?? 0x5a4630, hat: L.hatColor ?? L.armor ?? 0x24221f, cloth: L.cloth ?? null, i: -1 };
  const armor = L.armor ?? 0x24221f;
  let lac = armor, lace = ho ?? L.lace ?? 0x5a4630;
  if (V.lac[0] != null) lac = varCol.set(armor).lerp(varTmp.set(V.lac[0]), V.lac[1]).getHex();
  else if (V.iL) lac = varCol.set(armor).multiplyScalar(0.8).getHex();
  if (V.lace[0] != null) lace = varCol.set(lace).lerp(varTmp.set(V.lace[0]), V.lace[1] * (V.T === 0 ? 0.8 : 1)).getHex();
  let hat = lac;
  if (V.hat) {
    const hb = L.hatColor ?? armor, H = V.hatLac;
    hat = H[0] != null ? varCol.set(hb).lerp(varTmp.set(H[0]), H[1]).getHex() : varCol.set(hb).multiplyScalar(0.8).getHex();
  }
  return { lac, lace, hat, cloth: L.cloth ?? null, i: V.iL };   // cloth：脚・腕の布（world_army.js の aVarT.w）
}
IMP_TINT.fn = soldierTint;
// 塗り替え：元の色 base に近い頂点（同じ色合い・陰の明るさ）だけを、明るさの比を保って target へ寄せる
function remapNear(arr, i, base, bl, target, amt) {
  const r = arr[i], g = arr[i + 1], b = arr[i + 2], l = r * 0.3 + g * 0.59 + b * 0.11;
  if (bl < 1e-4 || l < 1e-4) return false;
  const k = l / bl;
  if (k < 0.55 || k > 1.12) return false;
  const sr = r + g + b, sb = base.r + base.g + base.b;
  if (Math.abs(r / sr - base.r / sb) + Math.abs(g / sr - base.g / sb) + Math.abs(b / sr - base.b / sb) > 0.12) return false;
  arr[i] = r + (target.r * k - r) * amt; arr[i + 1] = g + (target.g * k - g) * amt; arr[i + 2] = b + (target.b * k - b) * amt;
  return true;
}
// 漆の所（陣笠・胴の板・裏の色 col2）は指定の色が所ごとに違うので、漆ならどれも塗る。
//   陰（頂点の明るさ ÷ 形の漆の平均）は保ち、色と明るさは target（×br）にする。target が無い時は元の色を br 倍
function remapLac(arr, i, target, meanL, amt, br) {
  const r = arr[i], g = arr[i + 1], b = arr[i + 2], l = r * 0.3 + g * 0.59 + b * 0.11;
  const sh = target ? Math.min(1.3, Math.max(0.35, l / meanL)) * br : br;
  const tr = target ? target.r * sh : r * sh, tg = target ? target.g * sh : g * sh, tb = target ? target.b * sh : b * sh;
  arr[i] = r + (Math.min(1, tr) - r) * amt; arr[i + 1] = g + (Math.min(1, tg) - g) * amt; arr[i + 2] = b + (Math.min(1, tb) - b) * amt;
}
function requantize(g, name, Ctor) {
  const a = g.attributes[name];
  if (!a || !Ctor || Ctor === Float32Array || !(a.array instanceof Float32Array)) return;
  const max = Ctor === Uint8Array ? 255 : 65535, src = a.array, out = new Ctor(src.length);
  for (let i = 0; i < src.length; i++) out[i] = Math.round(Math.min(1, Math.max(0, src[i])) * max);
  g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, true));
}
function recolorGeo(g, L, V, name) {
  const col = g.attributes.color, c2 = g.attributes.col2, mtl = g.attributes.mtl;
  if (!col || !mtl || !col.array || !mtl.array) return false;
  const laceB = new THREE.Color(L.lace ?? 0x5a4630), clothB = new THREE.Color(L.cloth ?? 0x2b2622);
  const lacV = (name === 'head' || name === 'hat') && V.hat ? V.hatLac : V.lac;
  const lacT = lacV[0] == null ? null : new THREE.Color(lacV[0]), lacA = lacV[0] == null ? (V.iL === 0 && lacV === V.lac ? 0 : 1) : lacV[1], lacBr = lacV[0] == null ? 0.8 : lacV[2];
  // 形の漆の平均の明るさ（陰の物差し）
  let lacSum = 0, lacN = 0;
  for (let v = 0; v < col.count; v++) {
    const m = Math.floor(mtl.array[v] + 0.001);
    if (m % 8 === MK.lac) { const i = v * 3, a = col.array; lacSum += a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; lacN++; }
  }
  const meanL = Math.max(1e-4, lacN ? lacSum / lacN : 0.02);
  const laceT = V.lace[0] == null ? null : new THREE.Color(V.lace[0]), laceA = V.lace[1] * (V.T === 0 ? 0.8 : 1);
  const kyaT = V.kya[0] == null ? null : new THREE.Color(V.kya[0]);
  const lC = laceB.r * 0.3 + laceB.g * 0.59 + laceB.b * 0.11, lK = clothB.r * 0.3 + clothB.g * 0.59 + clothB.b * 0.11;
  const legs = /^(leg|thigh)/.test(name), arms = /^(upper|fore)/.test(name);
  const sodeT = arms && V.sode[0] != null ? new THREE.Color(V.sode[0]) : null;
  let any = false;
  const n = col.count;
  for (let v = 0; v < n; v++) {
    const m = Math.floor(mtl.array[v] + 0.001), k1 = m % 8, k2 = Math.floor(m / 8) % 8;
    for (const [a, kk] of [[col.array, k1], [c2 && c2.array, k2]]) {
      if (!a) continue;
      const i = v * 3;
      if (arms) { if (kk === MK.cloth && sodeT && remapNear(a, i, clothB, lK, sodeT, V.sode[1])) any = true; continue; }   // 腕は袖の布だけ（籠手の漆・糸は元のまま）
      if (kk === MK.lac && lacA > 0) { remapLac(a, i, lacT, meanL, lacA, lacBr); any = true; }      else if (kk === MK.cloth) {
        if (laceT && remapNear(a, i, laceB, lC, laceT, laceA)) any = true;
        else if (legs && kyaT && remapNear(a, i, clothB, lK, kyaT, V.kya[1])) any = true;      }
    }
  }
  if (any) { col.needsUpdate = true; if (c2) c2.needsUpdate = true; }
  return any;
}
// 塗り替えた形は nearArmorGeos（戦の片付け・gpu_gc の守る表）に入れる。腕・足・腰の刀などは色が変わらないので写さない
// 塗る所の無かった形の鍵（元の形をそのまま使う）
const varSame = new Set();
const VAR_PARTS = new Set(['torso', 'hips', 'head', 'hat', 'sodeP', 'sodeN', 'thigh', 'leg', 'upperP', 'upperN', 'foreP', 'foreN']);   // hat：骨の入った人の笠（swHat）も頭と同じ笠の漆に。腕：足軽の袖の布（VAR_SODE）
function soldierVariety(parts) {
  const L = parts.look, V = soldierVar(L);
  if (!V) return parts;
  const out = { ...parts };
  for (const name of Object.keys(parts)) {
    const src = parts[name];
    if (!VAR_PARTS.has(name) || !src || !src.isBufferGeometry || src.userData.soldierVar) continue;
    const key = (name === 'hat' ? ['var', name, src.uuid, V.iL, V.hk] : /^(upper|fore)/.test(name) ? ['var', name, src.uuid, V.T ? '' : V.iS] : ['var', name, src.uuid, V.iL, V.iC, V.iK, V.hk, V.hat ? 'h' : '']).join('|');   // 腕は袖の布の色だけで分ける   // 笠だけの形は漆の色だけで分ける
    if (varSame.has(key)) continue;
    if (!nearArmorGeos.has(key)) {
      const reshape = name === 'head' && V.hat && (V.hat[0] !== 1 || V.hat[1] !== 1);
      let g = src.clone();
      g.userData = {};   // clone は userData を元の形と共有するので、別にする（元の形の鍵 ck を書き換えない）
      const qc = g.attributes.color?.array?.constructor, q2 = g.attributes.col2?.array?.constructor;
      dequantize(g, 'color'); dequantize(g, 'col2');
      let ok = recolorGeo(g, L, V, name);
      // 塗った後は元の細かさ（8・16 ビット）へ戻す（浮動小数のままだと色の配列が四倍。10/31 iPhone の落ち）
      requantize(g, 'color', qc); requantize(g, 'col2', q2);
      if (reshape) {
        g.computeBoundingBox();
        const y0 = g.boundingBox.min.y;
        g.translate(0, -y0, 0); g.scale(V.hat[0], V.hat[1], V.hat[0]); g.translate(0, y0, 0);
        g.computeBoundingSphere(); ok = true;
      }
      if (!ok) { g.dispose(); if (varSame.size > 4000) varSame.clear(); varSame.add(key); continue; }
      g.userData.soldierVar = 1;
      nearArmorGeos.set(key, g);
    }
    out[name] = nearArmorGeos.get(key);
  }
  // 侍の袖：六人に一人は袖を着けない（籠手だけの軽い姿）
  if (V.T === 1 && (L.vi || 0) % 6 === 4) { out.sodeP = null; out.sodeN = null; }
  return out;
}
function nearArmorParts(parts0) {
  const L = parts0.look;
  if (L.sohei || L.kosode || L.nanban || namedKacchu(L)) return parts0;
  // 身分と家ごとの具足の作り分け（色と陣笠の形・袖の有無）。重ねる縁と鋲も同じ漆と糸の色にする
  const parts = soldierVariety(parts0), V = soldierVar(L);
  // 本物の胴丸には段・糸・金具が揃っているので、重ねる形を作らない。
  if (DOMARU.ready && (wantsDomaru(L) || crowdDomaru(L))) return parts;
  const out = { ...parts }, T = L.tier || 0, b = [0.94, 1, 1.05, 1.08][T];
  let lac = L.armor ?? 0x24221f, lace = L.lace ?? 0x5a4630;
  if (V) {
    if (V.lac[0] != null) lac = varCol.set(lac).lerp(varTmp.set(V.lac[0]), V.lac[1]).getHex();
    else if (V.iL) lac = varCol.set(lac).multiplyScalar(0.82).getHex();
    if (V.lace[0] != null) lace = varCol.set(lace).lerp(varTmp.set(V.lace[0]), V.lace[1] * (V.T === 0 ? 0.8 : 1)).getHex();
  }
  if (!armorBox) armorBox = new THREE.BoxGeometry(1, 1, 1);
  const enhance = (name, build) => {
    const src = parts[name];
    if (!src) return;
    const key = [name, src.uuid, lac, lace, T, L.hat, (L.vi || 0) % 6].join('|');
    if (!nearArmorGeos.has(key)) {
      const extra = [];
      const add = (g, col, mk, reg) => extra.push(armorPaint(g, col, { mk, reg, dirt: L.dirt ?? 0.35 }));
      const box = (w, h, d, x, y, z, col, mk, ry = 0, rz = 0) =>
        add(armorAt(armorBox.clone().scale(w, h, d), x, y, z, 0, ry, rz), col, mk, mk === MK.cloth ? 'cord' : 'lacq');
      // 横の縁を、板と板が重なる厚みとして打ち出す。
      const band = (r, y, span, a, squash = 1, x = 0, z = 0) => {
        const g = new THREE.CylinderGeometry(r, r + 0.002, 0.009, Math.max(3, Math.ceil(span * 4)), 1, true, a, span);
        g.scale(1, 1, squash); g.translate(x, y, z);
        add(g, lac, MK.lac, 'lacq');
      };
      build({ add, box, band });
      if (extra.length) {
        // 部品（8 bit の色）は float に戻した写しで束ねる
        const srcF = src.clone(); dequantize(srcF, 'color'); dequantize(srcF, 'col2');
        const g = mergeGeometries([srcF, ...extra]);
        srcF.dispose();
        for (const e of extra) e.dispose();
        nearArmorGeos.set(key, g);
      } else nearArmorGeos.set(key, src);
    }
    out[name] = nearArmorGeos.get(key);
  };
  enhance('torso', ({ box, band }) => {
    // 桶側は縦矧の板を保ち、腹巻・侍は札板の六段を強調する。
    const oke = T === 0 && (L.vi || 0) % 3 !== 2;
    // 足軽の桶側（横矧）は板の段と縁を形に持つので、重ねない
    if (oke && !L.doStyle || L.lacquer != null) return;   // 簡素な貸し具足（体に沿う胴）も重ねない
    const profile = [[0.2, 0.88], [0.205, 0.95], [0.212, 1.05], [0.232, 1.18], [0.248, 1.3], [0.238, 1.38]];
    for (let row = 0; row < (oke ? 2 : 5); row++) {
      const y = oke ? 0.94 + row * 0.37 : 0.977 + row * 0.097;
      let r = 0.248;
      for (let j = 1; j < profile.length; j++) if (y <= profile[j][1]) {
        const [ra, ya] = profile[j - 1], [rb, yb] = profile[j];
        r = ra + (rb - ra) * (y - ya) / (yb - ya); break;
      }
      band(r * b + 0.006, y, Math.PI * 2, 0, 0.8);
      // 鋲頭は小さく、漆の中で鉄だけが鈍く光る。
      for (const a of [-0.65, 0.65, Math.PI - 0.65, Math.PI + 0.65])
        box(0.007, 0.007, 0.004, Math.sin(a) * (r * b + 0.009), y + 0.015, Math.cos(a) * (r * b + 0.009) * 0.8, 0x3a3e42, MK.iron, a);
    }
  });
  enhance('hips', ({ box, band }) => {
    // 足軽にも下二段の重なりを残す。近い姿の同じ束へ結合し、描画回数は増やさない。
    if (L.lacquer != null) return;   // 簡素な貸し具足の短い草摺は段を重ねない
    const np = T === 0 ? 5 : 7, step = Math.PI * 2 / np;
    for (let k = 0; k < np; k++) {
      const a = k * step + (np === 5 ? Math.PI / 5 : 0) + Math.PI;
      for (let row = 0; row < (T === 0 ? 2 : 5); row++) {
        // K348：名の無い侍の草摺は裾を張らせない（units_model.js の kusazuriNarrow と同じ形に重ねる）
        const y = 0.644 + row * 0.048, r = (L.kusazuriNarrow ? 0.238 - 0.036 * (y - 0.63) / 0.27 : 0.27 - 0.056 * (y - 0.63) / 0.27) * b + 0.01;
        band(r, y, step * 0.94, a - step * 0.47, 0.86);
        // 二列の素懸縅。糸を斜めに交差させ、段をつなぐ。
        const color = T >= 1 && !L.doLaceBands && L.kusazuriColor == null && !L.takedaRed
          ? iroLaceColor(Math.floor(8 - (L.kusazuriLaceRows ?? (T === 1 ? 4 : 5)) * (y + 0.021 - 0.63) / 0.254)) : lace;
        for (const sd of [-1, 1]) {
          const th = a + sd * step * 0.19;
          box(0.006, 0.031, 0.005, Math.sin(th) * (r + 0.004), y + 0.021, Math.cos(th) * (r + 0.004) * 0.86, color, MK.cloth, th, sd * 0.23);
        }
      }
    }
  });
  // 袖の折り返しと縅は共通の板に含める。筒状の帯を二重に足さない。
  if (T >= 1 && (L.vi || 0) % 3 !== 2) enhance('thigh', ({ box }) => {
    // 佩楯は布の上の独立した小札。膝の曲げを妨げない長さ。
    for (let row = 0; row < 3; row++) for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.32, y = -0.075 - row * 0.069;
      box(0.028 * b, 0.048, 0.006, Math.sin(a) * 0.12 * b, y, Math.cos(a) * 0.12 * b + 0.017, lac, MK.lac, a);
    }
  });
  for (const side of ['P', 'N']) enhance('fore' + side, ({ box }) => {
    // 篠籠手の細い鉄の筋。素肌の腕には部品自体が無いので付けない。
    if (T === 0 || L.hero) return;
    const sd = side === 'P' ? 1 : -1;
    for (const da of [-0.3, 0.3]) {
      const a = sd * Math.PI * 0.65 + da;
      box(0.006, 0.175, 0.006, Math.sin(a) * 0.054 * b, -0.385, Math.cos(a) * 0.054 * b, 0x3a3e42, MK.iron, a);
    }
  });
  enhance('leg', ({ box }) => {
    // 臑当の蝶番を留める鋲。足軽の脚絆だけの者には付けない。
    if (T === 0) return;   // 足軽に臑当は着けない（脚絆だけ）
    for (const y of [-0.065, -0.23]) for (const a of [-0.48, 0.48]) {
      const r = (0.081 - (-y - 0.03) * 0.016 / 0.22) * b;
      box(0.006, 0.007, 0.005, Math.sin(a) * (r + 0.003), y, Math.cos(a) * (r + 0.003) - 0.004, 0x3a3e42, MK.iron, a);
    }
  });
  enhance('head', ({ add }) => {
    if (!(L.hat || '').startsWith('kabuto') || /namazu|suwa|bari/.test(L.hat)) return;
    // 筋兜の鉢は、絵の筋に加えて細い鉄を立てる。頭形は三枚の継ぎ板。
    const zunari = L.hat === 'kabuto' && (L.vi || 0) % 2 === 1, n = zunari ? 3 : 12;
    for (let j = 0; j < n; j++) {
      const g = new THREE.TorusGeometry(0.193, 0.0025, 3, 7, Math.PI / 2 - 0.13);
      g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.rotateY(j * Math.PI * 2 / n);
      g.scale(0.84, (zunari ? 0.86 : 0.94) * 0.9, 1.05 * 0.84);
      g.translate(0, 1.654, 0.0016);
      add(g, 0x3a3e42, MK.iron, 'iron');
    }
  });
  return out;
}

// 部品の置き方（本人の組み方と兵のまとめ方で同じ）：put(名, 骨, 形, 行列)
function layParts(P, L, put) {
  // 遠目・束ねた形（lookParts(look, false)）にも同じ作り分けを（近い形から来た部品は済みの印で二度塗らない）
  if (P && P.look && !(L.sohei || L.kosode || L.nanban)) P = soldierVariety(P);
  const R = SRC.rest, RD = SRC.radius;
  const { fitT, fitH } = SRC;
  put('torso', 'Spine1', P.torso, fitT);
  // 鎧下の肩と背の上（胴の上から小袖の肩がのぞく）。見本の体の襟の装備の名残を覆う
  if (!L.sohei && SRC && !(L.tier >= 1 && DOMARU.ready && !L.nanban)) put('yoke', 'Spine2', yokeGeo(L), fitT);
  // 草摺は腰に。陣羽織・母衣・袖は胸に（袖は肩から紐で吊るすので、胴について行き、腕を上げても顔の横へ立たない）
  put('hips', 'Hips', P.hips, fitT);
  put('haori', 'Spine2', P.haori, fitT);
  put('back', 'Spine2', P.back, fitT);
  // 腰の刀は胴の下の骨に（録った動きの腰の骨は大きくひねっているので、腰の骨に付けると刀が横へ突き出る）
  put('koshi', 'Spine1', P.koshi, namedKacchu(L) ? SRC.fitK : fitT);
  // 指物の竿（受筒を支点にしなる。背の旗は竿に付ける）
  put('pole', 'Spine2', P.pole, fitT);
  // 足軽の御貸具足の小さな袖と袖印（units_model.js：肩 x=±0.27・y=1.37 の外に吊る）は二の腕の骨に付ける。
  //   胸の骨に付けると、この体の肩は本編の肩より狭いので、腕の外の宙に板が浮き、腕を振っても残った（ashigaru_real_1102）。袖の筒の外（6cm）へ寄せる
  const loanSode = L.lacquer != null && (L.tier || 0) === 0 && !L.sohei;
  if (loanSode) {
    put('sodeP', 'RightArm', P.sodeP, limbFit('RightArm', 'RightForeArm', 0.27, 1).multiply(new THREE.Matrix4().makeTranslation(-0.21, -1.37, 0)));
    put('sodeN', 'LeftArm', P.sodeN, limbFit('LeftArm', 'LeftForeArm', 0.27, 1).multiply(new THREE.Matrix4().makeTranslation(0.21, -1.37, 0)));
  } else {
    put('sodeP', 'Spine2', P.sodeP, fitT);
    put('sodeN', 'Spine2', P.sodeN, fitT);
  }
  // 裹頭は実写の顔に合わせて下で作る（units.js の遠目の裹頭は使わない）
  // 僧兵の鉢巻も実写の頭に沿わせて下で作る
  // 鉢巻は誰のも実写の頭に沿わせて下で作る（遠目の形の鉢巻は頭から浮いた白い輪に見える）
  // 11/19 クラウド kaito2（battle_queue 1.8 必ず・kaito 11/12「大谷吉治＝父 吉継の頭巾と具足」）：zukin（色）は具足のまま兜を外し、裹頭の頭巾を被る（体は僧兵にしない）
  put('hat', 'Head', (L.sohei && L.hat === 'kato') || L.hat === 'hachimaki' || L.zukin ? null : P.head, fitH);
  put('face', 'Head', P.face, fitH);
  // 腕：籠手（二の腕・前腕・手甲）。+x が本編の「右手」（槍を持つ手）
  const rA = (nm, ours) => Math.max(1, ((RD[nm] || { r: ours }).r * 1.12) / ours);
  for (const [sd, side] of [[1, 'Right'], [-1, 'Left']]) {
    const S_ = sd > 0 ? 'P' : 'N';
    put('upper' + S_, side + 'Arm', P['upper' + S_], limbFit(side + 'Arm', side + 'ForeArm', 0.27, rA(side + 'Arm', 0.058)));
    // 籠手の無い腕：小袖の袖（肩山から肘まで、ゆったりした筒）。見本の体の肩当ての名残を覆う
    if (!P['upper' + S_] && !L.sohei && SRC) put('sleeve' + S_, side + 'Arm', sleeveGeo(L), limbFit(side + 'Arm', side + 'ForeArm', 0.27, 1));
    // 本人の前腕の籠手は実の太さ（中の体の前腕は描かない。bodyMaterial の nh）
    // 本人の籠手の無い腕（足軽）は、筒袖を手首まで（手本 ref1：前腕も暗い布。素肌の前腕を出さない）
    const fore = P['fore' + S_] || (L.hero && !P['upper' + S_] && !L.sohei && SRC ? foreSleeveGeo(L) : null);
    put('fore' + S_, side + 'ForeArm', fore, limbFit(side + 'ForeArm', side + 'Hand', 0.23, L.hero ? 1 : rA(side + 'ForeArm', 0.05), 0.27));
    put('hand' + S_, side + 'Hand', P['hand' + S_], limbFit(side + 'Hand', side + 'HandMiddle1', 0, 1, 0.5));
    put('thigh' + S_, side + 'UpLeg', P.thigh, limbFit(side + 'UpLeg', side + 'Leg', 0.4, rA(side + 'UpLeg', 0.11)));
    put('leg' + S_, side + 'Leg', P.leg, limbFit(side + 'Leg', side + 'Foot', 0.3, rA(side + 'Leg', 0.078)));
  }
  // 関節の内張り（11/1）：肩の付け根・肘・腿の付け根・膝で、甲冑と腕・草摺と腿・脛当と膝の間から向こうが透けていた。
  //   中に暗い布の玉を一つずつ入れて、どの角度からも抜けないようにする（低い面数・形は色ごとに共有）
  // 11/2 1.6.5 の実機：一人に部品が八つ（描く回数も八回）増え、iPhone の設楽原の5分が落ちるようになった。iPhone（MEM_TIGHT）は入れない
  // 11/3 kaito「肘が玉」：MakeHuman の体（近くは体そのもの・遠くは humans_crowd_body.js）が関節を埋めるので、玉は入れない
  if (!MEM_TIGHT && !(REAL_BODY.on && SRC.scene?.userData?.mhbody)) for (const side of ['Right', 'Left']) {
    const sx = side === 'Right' ? 'P' : 'N';
    // 本人の籠手の無い腕は小袖の袖が肩を覆う（肩の玉が袖の上に黒い丸として出ていた。11/2）
    if (!(L.hero && !P['upper' + sx])) put('jSh' + sx, side + 'Arm', jointGeo(L, 'sh'), limbFit(side + 'Arm', side + 'ForeArm', 0, 1));
    put('jEl' + sx, side + 'ForeArm', jointGeo(L, 'el'), limbFit(side + 'ForeArm', side + 'Hand', 0, 1));
    put('jHp' + sx, side + 'UpLeg', jointGeo(L, 'hp'), limbFit(side + 'UpLeg', side + 'Leg', 0, 1));
    put('jKn' + sx, side + 'Leg', jointGeo(L, 'kn'), limbFit(side + 'Leg', side + 'Foot', 0, 1));
  }
  // 足：足首を原点に（本編の脛の座標で足首は y=-0.3）
  for (const side of ['Left', 'Right']) {
    const a = R[side + 'Foot'];
    put('foot' + side, side + 'Foot', P.foot, new THREE.Matrix4().makeTranslation(a.x, a.y + 0.3 - 0.02, a.z));
  }
  // 僧兵：裹頭（袈裟と衣は胴まわりの部品に入っている）
  if (L.sohei && L.hat === 'kato') put('kato', 'Head', soheiKato(L), fitH);
  else if (L.zukin) put('kato', 'Head', soheiKato({ kato: L.zukin, vi: 2 }), fitH);
  if (L.hat === 'hachimaki') put('kato', 'Head', soheiHachi(L.sohei ? L : { kato: L.hachi || 0x958b77 }), fitH);
}
// 草摺の形を、揺糸の帯と板一枚ずつに分ける（形は元の形ごとに覚える）
const kzSplit = new Map();
function splitKusazuri(h, L) {
  const hp = h.parts.hips, g = hp.geometry;
  if (!kzSplit.has(g.uuid)) {
    const KP = kusaPlates(L), src = g.index ? g.toNonIndexed() : g, pos = src.attributes.position;
    const groups = Array.from({ length: KP.np + 1 }, () => []);
    for (let t = 0; t < pos.count; t += 3) {
      const x = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, y = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3, z = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
      groups[plateOf(x, y, z, KP) + 1].push(t);
    }
    const pick = (list) => {
      const o = new THREE.BufferGeometry();
      for (const [nm, at] of Object.entries(src.attributes)) {
        const n = at.itemSize, arr = new at.array.constructor(list.length * 3 * n);
        list.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < n; c++) arr[(j * 3 + v) * n + c] = at.array[(t + v) * n + c]; });
        o.setAttribute(nm, new THREE.BufferAttribute(arr, n, at.normalized));
      }
      o.computeBoundingSphere();
      return o;
    };
    kzSplit.set(g.uuid, groups.map(pick));
  }
  const G = kzSplit.get(g.uuid);
  hp.geometry = G[0];
  h.kzMesh = [];
  for (let k = 1; k < G.length; k++) {
    const m = new THREE.Mesh(G[k], hp.material);
    m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false;
    hp.add(m); h.kzMesh.push(m);
  }
}

// ---- 名のある武将：本物の胴丸の上に、その人の兜・実写の顔・陣羽織（背に家紋）・母衣・太刀と脇差 ----
// 陣羽織は近くでは着せない：本の写真の具足は陣羽織なしで、胴の上の陣羽織は板の箱に見えた（kaito 10/27「陣羽織なし」・10/28「イラストすぎる」）。
//   遠くの軽い兵（units.js の形）には残す（家の色の目印）
const NAMED_KEEP = new Set(['hat', 'back', 'koshi', 'pole']);
// 兜の形から、鉢・錣・吹返し・眉庇を除き、前立などの飾りだけを残す（三角の中心で選ぶ）
// 残す物：白い毛（諏訪法性の白熊）、眉庇より上で金の物、鉢から離れて立つ物（鹿角・鯰尾・天衝）
const CREST_OFF = { y: -0.033, z: -0.03 };   // y は兜の下げ（HELM_FIT.dy）に合わせる
const crestGeos = new Map();
function crestOnly(g) {
  if (!g) return g;
  if (crestGeos.has(g.uuid)) return crestGeos.get(g.uuid);
  const src = g.index ? g.toNonIndexed() : g, pos = src.attributes.position, col = src.attributes.color, mtl = src.attributes.mtl;
  const keep = [];
  for (let i = 0; i + 2 < pos.count; i += 3) {
    let x = 0, y = 0, z = 0, r = 0, gg = 0, b = 0, mk = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k) / 3; y += pos.getY(i + k) / 3; z += pos.getZ(i + k) / 3; if (col) { r += col.getX(i + k) / 3; gg += col.getY(i + k) / 3; b += col.getZ(i + k) / 3; } }
    if (mtl) mk = Math.floor(mtl.getX(i)) % 8;
    const fur = col && r > 0.7 && gg > 0.7 && b > 0.62;
    const d = Math.hypot(x, y - 1.654, z - 0.01);
    if (fur || (y > 1.715 && (mk === 4 || d > 0.2))) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const nm of Object.keys(src.attributes)) {
    const a = src.attributes[nm], arr = new a.array.constructor(keep.length * a.itemSize);
    keep.forEach((v, j) => { for (let c = 0; c < a.itemSize; c++) arr[j * a.itemSize + c] = a.array[v * a.itemSize + c]; });
    out.setAttribute(nm, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
  out.computeBoundingSphere();
  crestGeos.set(g.uuid, out);
  return out;
}

// ---- 僧兵の装い：裹頭（白い頭巾で頭と顔を包み、目だけ出す）と袈裟 ----
// 形は units.js の部品と同じ作り（UNIT_MAT の色・素材の値）で、体の座標で作る
const PLAIN_UV = [(1216 + 32) / 2048, 1 - (768 + 128) / 1024];   // 無地の升（units_model の REG.plain）の真ん中。前の (1152,896) の空きは家紋の升になった（K063）
// 鎧下の肩：胴の上の縁から首の付け根まで、肩と背の上を覆う低い丸み（体の座標）
const yokeGeos = new Map();
function yokeGeo(L) {
  const hex = sodeHex(L), k = hex + '|' + (L.tier || 0);
  if (!yokeGeos.has(k)) {
    const b = [0.94, 1.0, 1.05, 1.08][L.tier || 0];
    const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    // 10/31 見直し：肩の丸みが大きく、首が肩に埋まって見えた。細い胴に合わせて低く狭く
    g.scale(0.2 * b, 0.062, 0.14 * b); g.translate(0, 1.405, -0.012);
    yokeGeos.set(k, paintG(g.toNonIndexed(), hex, 0, 0.6, [1.35, 0.12]));
  }
  return yokeGeos.get(k);
}
// 関節の内張り：骨の座標（関節を原点に下 -y へ）の暗い布の玉。太さは体の腕と脚の実の太さに合わせる
const jointGeos = new Map();
const JOINT = { sh: ['Arm', 0.058, 1.0, 1.45, -0.035], el: ['ForeArm', 0.05, 0.95, 1.3, 0], hp: ['UpLeg', 0.1, 0.97, 1.5, -0.07], kn: ['Leg', 0.07, 0.95, 1.35, 0] };
function jointGeo(L, j) {
  const base = new THREE.Color(L.cloth || 0x2b2622).multiplyScalar(0.42), k = base.getHex() + '|' + j;
  if (!jointGeos.has(k)) {
    const [bn, def, kr, ky, dy] = JOINT[j], RD = SRC.radius || {};
    const r = ((RD['Right' + bn] || RD['Left' + bn] || { r: def }).r || def) * kr;
    const g = new THREE.SphereGeometry(1, 7, 5);
    g.scale(r, r * ky, r); g.translate(0, dy, 0);
    jointGeos.set(k, paintG(g.toNonIndexed(), base.getHex(), 0, 0.5));
  }
  return jointGeos.get(k);
}
// 小袖の袖：肩山の丸みと、肘へ少し細る筒（腕の骨の座標：関節を原点に下 -y へ）
const sleeveGeos = new Map();
// 足軽の小袖の色：家の布に、人ごとの袖の組（VAR_SODE）を混ぜる（11/2：籠手の無い足軽の袖と肩が皆同じ灰に見えた）。形は色ごとに共有
function sodeHex(L) {
  const hex = L.cloth || 0x2b2622, V = (L.tier || 0) === 0 ? soldierVar(L) : null;
  return V && V.sode[0] != null ? varCol.set(hex).lerp(varTmp.set(V.sode[0]), V.sode[1]).getHex() : hex;
}
function sleeveGeo(L) {
  const hex = L.hero ? L.cloth || 0x2b2622 : sodeHex(L), k = hex + '|' + (L.tier || 0) + (L.hero ? '|本人' : '');
  // 11/8 足軽の上げた腕がのっぺりした棒：一般の足軽の袖は三段の滑らかな筒に一色の塗りで、腕を上げると棒に見えた。
  //   足軽（T 0）も本人と同じ、肘の皺と縦の襞を形と陰に焼いた筒袖にする（頂点は一本 126。束ねた形なので描く回数は増えない）
  if ((L.hero || (L.tier || 0) === 0) && !sleeveGeos.has(k)) {
    // 本人（足軽・組頭）の筒袖：手本 ref1 の細い鎧下の袖。肩山の玉を作らず、肩口は胴の下へ入れる。
    //   肘の皺と縦の襞を形と陰に焼き、布の織り目の絵（cloth）を貼る（一色ののっぺりした筒にしない）
    const tube = new THREE.CylinderGeometry(0.055, 0.047, 0.32, 14, 8, true); tube.translate(0, -0.14, 0);
    const tp = tube.attributes.position, tuv = tube.attributes.uv, n = tp.count, sh = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), t = THREE.MathUtils.clamp((0.02 - y) / 0.32, 0, 1), a = Math.atan2(z, x);
      const elbow = Math.exp(-((t - 0.86) ** 2) / 0.004), pl = Math.sin(a * 6 + t * 3) * 0.6 + Math.sin(a * 13 + 1.1) * 0.4;
      const f = 1 + Math.sin(t * Math.PI) * 0.06 + pl * 0.035 * (0.4 + t) + elbow * 0.05 * Math.cos(a * 3 + y * 60);
      tp.setXYZ(i, x * f, y, z * f - 0.012 * Math.sin(t * Math.PI));
      sh[i] = 0.82 + pl * 0.1 - elbow * 0.14 * (0.5 + 0.5 * Math.cos(a * 3 + y * 60)) - Math.max(0, -Math.sin(a)) * 0.08;
      tuv.setXY(i, tuv.getX(i) * 2 % 1, t);
    }
    tube.computeVertexNormals();
    const g = armorPaint(tube, new THREE.Color(hex).multiplyScalar(L.hero ? 0.62 : 1.0).getHex(), { reg: 'cloth', dirt: (L.tier || 0) === 0 ? 0.8 : 0.5 });
    for (const nm of ['color', 'col2']) { const c = g.attributes[nm]; for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * sh[i], c.getY(i) * sh[i], c.getZ(i) * sh[i]); }
    sleeveGeos.set(k, g);
  }
  if (!sleeveGeos.has(k)) {
    // 10/31 見直し：太い筒と肩山の半球が、肩に丸い玉・腕が胴から浮いた形に見えた。筒を細く、肩山を低く
    const tube = new THREE.CylinderGeometry(0.064, 0.056, 0.29, 12, 3, true); tube.translate(0, -0.13, 0);
    // 肩から垂れる布を肘で絞る。同じ頂点で袂と縫い目の襞を作り、筒の輪郭を崩す。
    const tp = tube.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
      const t = THREE.MathUtils.clamp((.02 - y) / .29, 0, 1), a = Math.atan2(z, x);
      const belly = Math.sin(t * Math.PI);
      const fold = 1 + belly * (.05 + .035 * Math.cos(a * 5 + t * 2));   // 11/2：膨らみを控えめに（腕が腸詰めの風船に見えた。中の腕が透けない太さは保つ）
      tp.setXYZ(i, x * fold, y, z * fold - .018 * belly);
    }
    tube.computeVertexNormals();
    const cap = new THREE.SphereGeometry(0.064, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, 0.28, 1); cap.translate(0, 0.015, 0);
    // 袖口：少し厚みのある折り返し
    const cuff = new THREE.TorusGeometry(0.056, 0.006, 4, 12); cuff.rotateX(Math.PI / 2); cuff.translate(0, -0.275, 0);
    const g = mergeGeometries([tube, cap, cuff].map((x) => { x = x.toNonIndexed(); for (const a of Object.keys(x.attributes)) if (a !== 'position' && a !== 'normal') x.deleteAttribute(a); return x; }));
    sleeveGeos.set(k, paintG(g, hex, 0, (L.tier || 0) === 0 ? 0.8 : 0.5, [-0.3, 0.33]));
  }
  return sleeveGeos.get(k);
}
// 本人の前腕の筒袖（腕の座標：肘 y -0.27・手首 -0.5。units_model.js armGeometry と同じ）。手首は紐で絞り、手の甲へ布の手甲を少し掛ける
function foreSleeveGeo(L) {
  const hex = L.cloth || 0x2b2622, k = 'fore|' + hex;
  if (!sleeveGeos.has(k)) {
    const tube = new THREE.CylinderGeometry(0.048, 0.037, 0.25, 14, 6, true); tube.translate(0, -0.385, 0);
    const tp = tube.attributes.position, tuv = tube.attributes.uv, n = tp.count, sh = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), t = THREE.MathUtils.clamp((-0.26 - y) / 0.25, 0, 1), a = Math.atan2(z, x);
      const pl = Math.sin(a * 5 + t * 4) * 0.6 + Math.sin(a * 11 + 0.5) * 0.4, wrist = Math.max(0, t - 0.82) / 0.18;
      const f = 1 + pl * 0.04 * (1 - wrist) + Math.sin(t * Math.PI) * 0.05 - wrist * 0.08;
      tp.setXYZ(i, x * f, y, z * f * 0.9);
      sh[i] = 0.8 + pl * 0.1 - wrist * 0.12 - Math.max(0, -Math.sin(a)) * 0.08;
      tuv.setXY(i, tuv.getX(i) * 2 % 1, t);
    }
    tube.computeVertexNormals();
    const g = armorPaint(tube, new THREE.Color(hex).multiplyScalar(0.62).getHex(), { reg: 'cloth', dirt: 0.8 });
    for (const nm of ['color', 'col2']) { const c = g.attributes[nm]; for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * sh[i], c.getY(i) * sh[i], c.getZ(i) * sh[i]); }
    const cord = armorPaint(armorAt(new THREE.TorusGeometry(0.036, 0.0045, 4, 14), 0, -0.492, 0, Math.PI / 2), 0x2e2720, { reg: 'cord' });
    const strip = (x) => { x = x.toNonIndexed(); for (const a of Object.keys(x.attributes)) if (!['position', 'normal', 'color', 'col2', 'uv', 'mtl'].includes(a)) x.deleteAttribute(a); return x; };
    sleeveGeos.set(k, mergeGeometries([strip(g), strip(cord)]));
  }
  return sleeveGeos.get(k);
}
// cloth：布の絵（units_model.js の REG.cloth＝1024,512 の 256 角。織り目・皺・継ぎ当て・しみ）を筒に巻いて貼る [y の下端, 高さ]。
//   無地の一色の袖は、近くで塗った樹脂の筒に見えた（ashigaru_real_1102）。形・材質は増やさない
function paintG(g, hex, mk = 0, dirt = 0.35, cloth = null) {
  if (!g.index) { const n = g.attributes.position.count; const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex);
  const a = new Float32Array(n * 3), uv = new Float32Array(n * 2), pos = g.attributes.position;
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
    if (cloth) {
      const s = Math.atan2(pos.getZ(i), pos.getX(i)) / (Math.PI * 2) + 0.5, t = Math.min(1, Math.max(0, (pos.getY(i) - cloth[0]) / cloth[1]));
      uv[i * 2] = (1025.5 + s * 253) / 2048; uv[i * 2 + 1] = 1 - (513.5 + (1 - t) * 253) / 1024;
    } else { uv[i * 2] = PLAIN_UV[0]; uv[i * 2 + 1] = PLAIN_UV[1]; }
  }
  // 筒の継ぎ目（背の真ん中）をまたぐ三角は、絵の幅を全部縮めて貼らないよう端へ寄せる
  if (cloth) { const ix = g.index.array, uL = 1025.5 / 2048, uR = 1278.5 / 2048; for (let t = 0; t + 2 < ix.length; t += 3) { const u0 = uv[ix[t] * 2], u1 = uv[ix[t + 1] * 2], u2 = uv[ix[t + 2] * 2]; if (Math.max(u0, u1, u2) - Math.min(u0, u1, u2) > 0.06) for (let k = 0; k < 3; k++) { const j = ix[t + k] * 2; uv[j] = uv[j] < (uL + uR) / 2 ? uL : uR; } } }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('col2', new THREE.BufferAttribute(a.slice(), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('mtl', new THREE.BufferAttribute(new Float32Array(n).fill(mk + mk * 8 + dirt * 0.9), 1));
  return g;
}
const soheiCache = new Map();
// 裹頭：袈裟の布で頭を包み、目のまわりだけを細く出す。布は実写の顔と遠目の顔の両方の一回り外に沿う
// （頭の点の群れから包みの下地を作る。鼻と口は布の下、窓からは目元だけ）。色と包み方（窓の高さ・垂れの長さ）は人ごとに少し変える
// 頭の包みの下地（実写の顔と遠目の顔の一回り外）。一度だけ作る
let SOHEI_HEAD = null;
function soheiHead() {
  if (SOHEI_HEAD && SOHEI_HEAD.scan === !!HEAD) return SOHEI_HEAD;
  const C = { x: 0, y: 1.6, z: 0.012 };
  const pts = [];
  // 遠目の顔（units.js の頭）：頭の楕円と鼻、首
  for (let j = 0; j <= 20; j++) for (let i = 0; i < 32; i++) {
    const th = (i / 32) * Math.PI * 2, ph = (j / 20 - 0.5) * Math.PI, c = Math.cos(ph);
    const rz = Math.cos(th) < 0 ? 0.117 * 1.08 : 0.117;
    pts.push(Math.sin(th) * c * 0.104, 1.6 + Math.sin(ph) * 0.135, 0.012 + Math.cos(th) * c * rz);
  }
  for (const dx of [-0.012, 0, 0.012]) pts.push(dx, 1.585, 0.148);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (const y of [1.4, 1.46, 1.52]) pts.push(Math.sin(a) * 0.062, y, 0.006 + Math.cos(a) * 0.062); }
  // 実写の顔（顔の幅の作り分けの分だけ横を広げる）
  if (HEAD) {
    const p = HEAD.geo.attributes.position, kk = HEAD.k;
    for (let i = 0; i < p.count; i += 2) if (p.getY(i) > -0.6) pts.push(p.getX(i) * kk * 1.04, 1.568 + kk * (p.getY(i) - 1.2), 0.006 + kk * (p.getZ(i) - 0.1));
  }
  SOHEI_HEAD = { C, R: headEnvelope(pts, C, 48, 28), scan: !!HEAD };
  return SOHEI_HEAD;
}
function soheiKato(L) {
  const vi = (L.vi || 0) % 6;
  const k = (L.kato || 0) + '|' + vi + (HEAD ? '|s' : '') + (L.open ? '|o' : '');
  if (soheiCache.has(k)) return soheiCache.get(k);
  const { C, R } = soheiHead();
  // L.open（11/30 K697 被衣の女）：被衣は頭から掛けた布で顔は出る。目の細い窓でなく、眉から顎までの楕円を開ける（前は顔ごと袋に包まれて見えた）
  const win = L.open ? { x: -0.005, y: 1.578, hw: 0.074, hh: 0.078 } : { x: -0.005, y: 1.607, hw: 0.078, hh: 0.038 + 0.002 * (vi % 3) };
  const g = katoGeometry(R, C, { col: L.kato || 0xe2dccf, vi, hi: true, win, drop: [1, 1.15, 0.9, 1.25, 1.05, 0.95][vi] });
  soheiCache.set(k, g);
  return g;
}
// 鉢巻（剃った頭の額に白い布を巻き、後ろで結んで端を垂らす）：頭の形に沿わせる
function soheiHachi(L) {
  const k = 'hachi|' + (L.kato || 0) + (HEAD ? '|s' : '');
  if (soheiCache.has(k)) return soheiCache.get(k);
  const { C, R } = soheiHead();
  const col = L.kato || 0xe2dccf, pr = [];
  const NU = 40, pos = [], idx = [];
  // 額は眉の上、後ろは少し下がる。布の厚みで外と内の二枚
  for (const [lay, off] of [[0, 0.006], [1, 0.001]]) {
    const b0 = pos.length / 3;
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= NU; i++) {
      const th = -Math.PI + (i / NU) * Math.PI * 2, bk = (1 - Math.cos(th)) / 2;
      const y = 1.655 - 0.03 * bk + (j ? 0.03 : 0);
      let ph = 0.4; for (let n = 0; n < 4; n++) ph = Math.asin(Math.max(-1, Math.min(1, (y - C.y) / (R(th, ph) + off))));
      const r = R(th, ph) + off + 0.0015 * Math.sin(th * 9);
      pos.push(C.x + Math.sin(th) * Math.cos(ph) * r, C.y + Math.sin(ph) * r, C.z + Math.cos(th) * Math.cos(ph) * r);
    }
    for (let i = 0; i < NU; i++) { const a = b0 + i, b = a + 1, c = a + NU + 1, d = c + 1; if (lay) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  const band = new THREE.BufferGeometry(); band.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); band.setIndex(idx); band.computeVertexNormals();
  pr.push(paintG(band, col, 0, 0.45));
  const kr = R(Math.PI, 0.3) + 0.012, kp = [C.x, 1.64, C.z - Math.cos(0.3) * kr];
  const knot = new THREE.SphereGeometry(0.017, 8, 6); knot.scale(1.3, 1, 0.8); knot.translate(...kp);
  pr.push(paintG(knot, col, 0, 0.45));
  for (const sd of [-1, 1]) { const t = new THREE.BoxGeometry(0.026, 0.11, 0.004); t.translate(0, -0.055, 0); t.rotateZ(sd * 0.22); t.rotateX(-0.2); t.translate(kp[0] + sd * 0.01, kp[1] - 0.005, kp[2] - 0.006); pr.push(paintG(t, col, 0, 0.45)); }
  const g = mergeGeometries(pr);
  soheiCache.set(k, g);
  return g;
}
// 薙刀：柄は長さ 2.1m ほど、反りのある刃。槍と同じ握り（右手の所が原点、+z が前）
let NAGINATA = null;
function naginata(u) {
  // 長柄（槍）を持つ僧兵だけ。弓・鉄砲の僧兵はそのまま
  if (!u.wpn || u.lookWeapon !== 'spear' || (u.wpnKind && u.wpnKind !== 'spear') || u.wpn.userData.bow || u.wpn.userData.ram) return;
  if (!NAGINATA) {
    const pr = [];
    const shaft = new THREE.CylinderGeometry(0.019, 0.022, 2.05, 6); shaft.rotateX(Math.PI / 2); shaft.translate(0, 0, 0.12);
    pr.push(paintG(shaft, 0x2a1c12, 1));
    const tsuba = new THREE.CylinderGeometry(0.04, 0.04, 0.012, 10); tsuba.rotateX(Math.PI / 2); tsuba.translate(0, 0, 1.16);
    pr.push(paintG(tsuba, 0x2a2622, 3));
    const hab = new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6); hab.rotateX(Math.PI / 2); hab.translate(0, 0, 1.05);
    pr.push(paintG(hab, 0x1b1a18, 0));
    // 刃：反りのある片刃（刃は下、峰は上）
    const s = new THREE.Shape();
    s.moveTo(0, 0.012); s.quadraticCurveTo(0.34, 0.02, 0.6, 0.11); s.quadraticCurveTo(0.42, 0.03, 0.0, -0.028); s.closePath();
    const bl = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 8 });
    bl.translate(0, 0, -0.003); bl.rotateY(-Math.PI / 2); bl.translate(0, 0, 1.17);
    pr.push(paintG(bl, 0xb5b9bb, 3, 0.1));
    const sb = new THREE.CylinderGeometry(0.015, 0.02, 0.06, 6); sb.rotateX(Math.PI / 2); sb.translate(0, 0, -0.93);
    pr.push(paintG(sb, 0x3a3e42, 3));
    NAGINATA = mergeGeometries(pr);
    NAGINATA.computeBoundingSphere();
  }
  // 槍のしなり（units.js）は、長柄の槍の形に入れ替えるので止める
  const F = u.wpn.userData.flex;
  if (F) { if (F._a ?? F.a) (F._a ?? F.a).visible = false; u.wpn.userData.flex = null; }
  u.wpn.geometry = NAGINATA;
  u.wpn.userData.tip = 1.8; u.wpn.userData.butt = -0.95;
}

export { soldierTint, soldierVar, nearArmorGeos, nearArmorParts, layParts, kzSplit, splitKusazuri, NAMED_KEEP, CREST_OFF, crestGeos, crestOnly, PLAIN_UV, yokeGeos, sleeveGeos, soheiCache, SOHEI_HEAD, NAGINATA, naginata, soheiKato };
