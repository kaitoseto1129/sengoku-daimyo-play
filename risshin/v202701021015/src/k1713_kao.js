// K1713（あいみ 12/28）：語りの場面（talk_scene.js）と武将の札（busho_portrait.js）の武将の顔を一人ずつの形に。
//   名のある武将は皆 K705 の体の同じ頭を使い、k718_face.js の掛けで少し動かすだけだったので、並べるとほぼ同じ人に見えた。
//   Blender で彫り分けた頭（bin/b3_kao_<名>.bin・tools/k1713_kao.py・約 4500 三角＝K705 の頭と首と同じ数）を、K705 の頭の代わりに同じ骨へ掛ける。
//   戦の兵と武将には使わない（呼ぶのは上の二つの場面だけ）。出所は docs/specs/k1713_busho_kao.md。?k1713=0 で前
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';
export const K1713 = typeof location === 'undefined' || !/[?&]k1713=0(&|$)/.test(location.search);
const HITO = {
  nobunaga: '織田信長', ieyasu: '徳川家康 松平元康 松平家康', katsuie: '柴田勝家', mitsuhide: '明智光秀', mitsunari: '石田三成', nobushige: '真田信繁 真田幸村',
  toshiie: '前田利家', masamune: '伊達政宗', shingen: '武田信玄 武田晴信', kenshin: '上杉謙信 上杉輝虎 上杉政虎 長尾景虎', yoshihiro: '島津義弘 島津義珍', kanbei: '黒田官兵衛 黒田孝高 黒田如水 小寺官兵衛',
  nobutada: '織田信忠', kazumasu: '滝川一益', nagaakira: '浅野長晟', nagahide: '丹羽長秀', yoshinari: '森可成', masazumi: '本多正純', hidemasa: '堀秀政',
  nobukatsu: '織田信雄', nobumori: '佐久間信盛', tadakatsu: '本多忠勝', naomasa: '井伊直政', sakon: '島左近 島清興', motonari: '毛利元就',
  takakage: '小早川隆景', katsuyori: '武田勝頼', masakage: '山県昌景', nagamasa: '浅井長政', kiyomasa: '加藤清正', masanori: '福島正則', nagamasa_k: '黒田長政',
  takatora: '藤堂高虎', ujisato: '蒲生氏郷 蒲生賦秀', motochika: '長宗我部元親', kanetsugu: '直江兼続', matabei: '後藤又兵衛 後藤基次', tsuneoki: '池田恒興', hideyori: '豊臣秀頼', hideyoshi: '羽柴秀吉 豊臣秀吉',
};
const OF = new Map(Object.entries(HITO).flatMap(([id, v]) => v.split(' ').map((nm) => [nm, id])));
export const kaoOf = (nm) => (K1713 && OF.get(nm)) || '';
// 面頬の面が顔の前に切れ端で残る具足（島津義弘・後藤又兵衛）は、会話と札の間だけその切れ端を外す（会話の顔は面頬を外す決まり＝busho_portrait.js sitStill・kaito 11/5 BQ）。
//   つながった面の塊のうち、顎〜頬の高さ（立ち姿の 1.60〜1.79m）に収まる小さな塊。武将の札の撮り（tools/k1562_raw.mjs）と同じ分け方。頂点は使い回し・戦の中の形は触らない
const KIRE = new Map([['b3_yoshihiro_h', [-0.038, -0.02]], ['b3_matabei_h', [-0.038, -0.02]], ['b3_ieyasu_h', [-0.062, -0.012]]]);   // [上下, 前後]：眉庇の低い形は、頭を下げて前へ
// 徳川家康の歯朶具足（関ヶ原から・年の無い会話と札）は、兜と黒い面頬が一続きの形。会話と札の間だけ、顔の前（眉庇の下〜喉）の面と白い口髭を外して本人の顔を出す（戦の中は手本どおり面頬のまま）
const MEN = new Map([['b3_ieyasu_h', (x, y, z) => Math.abs(x) < 0.125 && y > 1.6 && y < 1.838 && z < -0.02]]);
function noKire(g, men) {
  const P = g.attributes.position, I = g.index.array, id = new Map(), own = [], up = [], c3 = (q, t) => (q.call(P, I[t]) + q.call(P, I[t + 1]) + q.call(P, I[t + 2])) / 3, f = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  for (let v = 0; v < P.count; v++) { const k = [P.getX(v), P.getY(v), P.getZ(v)].map((q) => Math.round(q * 500)).join(); if (!id.has(k)) { id.set(k, up.length); up.push(up.length); } own[v] = id.get(k); }
  for (let t = 0; t < I.length; t += 3) { const a = f(own[I[t]]); up[f(own[I[t + 1]])] = a; up[f(own[I[t + 2]])] = f(a); }
  const S = new Map(), K = [];
  for (let t = 0; t < I.length; t += 3) { const r = f(own[I[t]]), s = S.get(r) || S.set(r, { n: 0, lo: 9, hi: 0 }).get(r); s.n++; for (let j = 0; j < 3; j++) { const y = P.getY(I[t + j]); s.lo = Math.min(s.lo, y); s.hi = Math.max(s.hi, y); } }
  for (let t = 0; t < I.length; t += 3) { const s = S.get(f(own[I[t]])); if (men ? men(c3(P.getX, t), c3(P.getY, t), c3(P.getZ, t)) : s.n < 90 && s.lo > 1.6 && s.hi < 1.79) continue; K.push(I[t], I[t + 1], I[t + 2]); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(K); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
// 頭のファイル（src/bin/b3_kao_<名>.bin・tools/k1713_kao.py の kako）：形と三枚の絵が一つに入っている。頭は一度に一人しか映らないので、直前の二人だけ取って置き、古い物は GPU からも手放す
const TOTTE = new Map();
function yomu(id) {
  let p = TOTTE.get(id); if (p) { TOTTE.delete(id); TOTTE.set(id, p); return p; }
  p = (async () => {
    const u8 = await assetBytes('b3_kao_' + id), b = u8.slice().buffer, d = new DataView(b); if (d.getUint32(0, true) !== 0x3331374b) throw new Error('頭の形でない');
    const n = d.getUint16(4, true), m = d.getUint16(6, true) * 3, L = [8, 12, 16].map((o) => d.getUint32(o, true)), J = [20, 21, 22].map((o) => d.getUint8(o)), F = [...Array(6)].map((_, i) => d.getFloat32(24 + i * 4, true)); let o = 48;
    const P = new Uint16Array(b, o, n * 3), U = new Uint16Array(b, o += n * 6, n * 2), I = new Uint16Array(b, o += n * 4, m), N = new Int8Array(b, o += m * 2, n * 3), k1 = new Uint8Array(b, o += n * 3, n), k2 = new Uint8Array(b, o += n, n); o += n;
    const pos = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) pos[i * 3 + j] = F[j] + P[i * 3 + j] / 65535 * F[3 + j]; si.set(J, i * 4); sw.set([255 - k1[i] - k2[i], k1[i], k2[i]], i * 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N, (v) => v / 127), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U.slice(), 2, true));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); geo.setIndex(new THREE.BufferAttribute(I.slice(), 1));
    const T = await Promise.all(L.map(async (l, i) => {   // 携帯は色を 512 角に縮めて載せる（圧縮しない絵なので、GPU は三枚で約 1.8MB）
      const at = o + L.slice(0, i).reduce((x, y) => x + y, 0), sm = MEM_TIGHT && !i ? { resizeWidth: 512, resizeHeight: 512, resizeQuality: 'high' } : undefined;
      const x = new THREE.Texture(await createImageBitmap(new Blob([new Uint8Array(b, at, l)], { type: 'image/jpeg' }), sm)); x.flipY = false; x.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; x.anisotropy = 4; x.needsUpdate = true; return x; }));
    return { geo, col: T[0], nrm: T[1], orm: T[2] };
  })();
  TOTTE.set(id, p); p.catch(() => TOTTE.delete(id));
  if (TOTTE.size > 2) { const [old, q] = TOTTE.entries().next().value; TOTTE.delete(old); q.then((k) => { k.geo.dispose(); for (const t of [k.col, k.nrm, k.orm]) t.dispose(); }).catch(() => { /* 読めなかった物は何も無い */ }); }
  return p;
}
// 撮影の部屋（preview.js の Preview）に立つ武将の頭を替える。具足の着替えが済んでから呼ぶ。替えたら true
// 長の決め（12/31）：信長・勝家・光秀・長秀は、K1887 の枝が入った後は年の有無にかかわらず K1887 の顔に揃える。あちらは戦の年がある時は着せない（戦の中で読む量を増やさない）ので、
//   会話と札の時だけ、あちらの形の頭と襟（手足は体の物のまま）をここで掛ける。K1887 が無い時・読めない時は K1713 の頭
const YUZURI = new Map();
async function k1887Atama(M, nm) {
  if (!M.KAO_KAIWA?.[nm] || !M.b3KaoOwn) return null;
  const y = globalThis.__battleYear; let o; try { globalThis.__battleYear = 0; o = M.b3KaoOwn(nm); } finally { globalThis.__battleYear = y; }
  await o?.p; if (!o?.lod) return null;
  if (!YUZURI.has(nm)) {
    const g = o.lod[0], P = g.attributes.position, I = g.index.array, K = [], uchi = (v) => P.getY(v) > 1.3 && Math.abs(P.getX(v)) < 0.2;
    for (let t = 0; t < I.length; t += 3) if (uchi(I[t]) && uchi(I[t + 1]) && uchi(I[t + 2])) K.push(I[t], I[t + 1], I[t + 2]);
    const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(K); YUZURI.set(nm, { geo: q, mat: o.mat });
  }
  return YUZURI.get(nm);
}
// 羽柴秀吉（長の決め 12/31）：年の無い会話は K1711 の顔付きの具足（b3_hideyoshi81_k・K1887 の枝が入ると _s）、年のある会話と札は瓢箪・馬藺の具足に前の白い顔で、二通りだった。
//   年の無い方の顔だけを抜き出した頭（tools/k1713_hideyoshi.py・同じ三角と同じ絵）を、年のある具足に掛ける
const hideOf = (M, nm, id) => id === 'hideyoshi' && M.B3_ARMOR[nm] === 'b3_hideyoshi81_s' ? 'hideyoshi_s' : id;
export async function kaoWear(pv, nm) {
  const id = kaoOf(nm), h = id && pv.hu && pv.hu.human, m = h && h.parts.k705, a = h && h.parts.k705b3;
  if (!m || !a || m.userData.k1713) return false;
  const M = await import('./busho3d.js'), { B3, B3_ARMOR, B3_MEN, b3Kao } = M;
  if (m.userData.kaoOwn) return false;   // 自分の顔の形をもう着ている人（K1887・K1911 の枝が入った後の九鬼・藤吉郎と、戦の年が無い時の信長ほか）は、そのまま
  const yuzuru = await k1887Atama(M, nm); if (!pv.alive || pv.hu?.human !== h) return false;
  const kata = B3_ARMOR[a.userData.b3own];
  if (B3_MEN.has(kata) && !b3Kao(kata) && !KIRE.has(kata) && !yuzuru) return false;   // 面頬で顔を覆うのが手本の具足（関ヶ原の家康）は、頭を重ねない決まりのまま
  let k = yuzuru; if (!k) try { k = await yomu(hideOf(M, nm, id)); } catch { return false; }   // 読めない時は前の顔のまま
  if (!pv.alive || pv.hu?.human !== h) return false;
  const mat = k.mat || new THREE.MeshStandardMaterial({ map: k.col, normalMap: k.nrm, aoMap: k.orm, roughnessMap: k.orm, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.8,
    color: new THREE.Color(0.95, 1.0, 1.08), emissive: 0xffffff, emissiveMap: k.col, emissiveIntensity: 0.12 });   // 具足（busho3d.js loadOwn）と同じ弱い照り 0.12。撮影の部屋の橙の灯りで肌が赤く沈むのを、K705 の頭（b3After）と同じ向きに少し戻す
  const o = new THREE.SkinnedMesh(k.geo, mat);
  const [dy, dz] = !yuzuru && KIRE.get(kata) || [0, 0];
  o.name = 'k1713'; o.bind(m.skeleton, m.bindMatrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, dy, dz))); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.k697 = o.userData.k705 = true;
  if (KIRE.has(kata) && B3.own.get(a.userData.b3own)?.lod) m.userData.k1713g = noKire(B3.own.get(a.userData.b3own).lod[0], MEN.get(kata));
  h.model.add(o); h.parts.k1713 = o; m.userData.k1713 = true; if (B3.extF?.[0]) m.geometry = B3.extF[0];   // 一枚だけ描く札（家の主の具足を借りる人）でも、初めのコマから前の頭を出さない。以後は k705_bushou.js dressB3 の onBeforeRender が、頭と首の無い並びへ替える
  return true;
}
