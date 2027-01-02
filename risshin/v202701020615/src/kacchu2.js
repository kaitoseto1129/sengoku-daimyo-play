// 具足を根から（kaito 12/02）：Blender で板を一枚ずつ厚みのある形として組んだ当世具足（tools/kacchu2_build.py。仕様は docs/status/kacchu_order/spec.md）。
//   胴（桶側・長側五段・立挙・胸板・押付板・脇板・肩上）・草摺七間五段・当世袖・筋兜（鉢・眉庇・錣四段・吹返・前立）・面頬と垂・佩楯・脛当・籠手・上帯。
//   形：src/bin/kacchu2.bin（LOD0・1・2 の三つの形。骨と Bind Pose は K705 の体と同じ＝k705_bushou.js の骨の並び・逆行列をそのまま使う）
//   絵：src/bin/tex/kacchu2_{col,nrm,orm,msk}（2K の Base Color・Normal・ORM・Color Mask。ASTC があれば ASTC、無ければ jpg）
//   色：Color Mask（R 漆・G 縅・B 布）で、家の漆・人ごとの縅・小袖の色へ（色違いごとに絵を持たない）。
// 既定は今の形のまま。?kacchu2=1 で名の無い侍（徒歩・馬上）に着せる（兜・面頬・首元は形に入っているので、今の兜の作りは付けない）
import { T2TE } from './t2te.js';
import { K1858M, hayago } from './k1858_kodogu.js';   // K1858 早合（?k1858m=1）
import * as THREE from 'three';
import { kPause } from './setup_steps.js';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, binaryBytes, compressedTex } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';
import { unitContour } from './units_model.js';
import { KAO1204, kaoBusho, kaoBushoU } from './k1204_kao.js';   // 1.11「平たい顔」：武将の顔を立体に（眉・目・くぼみの陰・髪）
// 12/25 F76（?f76kfrag=1・既定切・近寄りで画素が変わる所があったので ?f76frag から分けた）：具足の升の絵（uK2Msk）を一画素で四回読んでいたのを一回に（答えは同じ。金物の絵の二度読みは三の読みの値に替えると画素が変わったので触らない）
const F76K2 = typeof location !== 'undefined' && /[?&]f76kfrag=([a-z0-9,]*)/.test(location.search) && /^(1|.*\bk2\b.*)$/.test(location.search.match(/[?&]f76kfrag=([a-z0-9,]*)/)[1]);   // =1 で三つ全部・=k2,kao,kb で一つずつ（確かめ用）

// kacchu5（12/02）：形・UV・骨・ORM・マスクは同じまま、色と法線だけ AI（Rodin）の具足 2001.642 から焼き写した絵（tools/kacchu5_build.py）。?kacchu5=1
//   色は手本の配色が主。色替えは布と、朱の漆の家（赤備え）だけ効かせる（?k5tint=1 で漆・縅も人ごとの色へ）
export const K5_ON = typeof location !== 'undefined' && /[?&]kacchu5=1/.test(location.search);
const K5_TINT = typeof location !== 'undefined' && /[?&]k5tint=1/.test(location.search);
// kacchu6（12/02）：騎馬の侍だけ。同じ形に、Rodin の騎馬武者の具足（Met の朽葉糸の具足 DT11520〜22 から）の色と法線を焼き写した絵（tools/kacchu5_build.py --src=kiba）。?kacchu6=1
//   徒歩の侍は ?kacchu2=1・?kacchu5=1 の指定のまま（無ければ今の形）
export const K6_ON = typeof location !== 'undefined' && /[?&]kacchu6=1/.test(location.search);
export const K2_ON = typeof location !== 'undefined' && (/[?&]kacchu2=1/.test(location.search) || K5_ON);
// kacchu7（kaito 12/03 の七種類の手本）：?kacchu7=1 で、足軽（槍・弓・鉄砲）・雑兵・侍（足軽大将）・騎馬武者・武将を、同じ作りの形へ。
//   足軽＝kacchu2_ashigaru（鉄の陣笠・手拭い・黒漆の桶側胴・袖印・茶の裁着袴）／雑兵＝kacchu2_zohyo（腹巻の胴・鉢巻）／侍＝kacchu2_taisho（頭形兜・金の胸板・紺の縅）
//   騎馬武者＝侍の形（kacchu2）に kacchu5 の絵（黒っぽい具足）／武将＝kacchu2_busho（奥平信昌の具足）
//   12/03 kaito「今日全部アプリに入れよう。今のやつはクソだから」＝既定で入。?kacchu7=0 で前の形
export const K7_ON = typeof location === 'undefined' ? false : !/[?&]kacchu7=0/.test(location.search);
// 携帯は絵の持ち分を抑える：弓・鉄砲足軽の形は槍足軽の形で代える（持ち物の違いだけ）
const K153K2 = typeof location === 'undefined' || !/[?&]k153k2=0(&|$)/.test(location.search), URU_K = /^(ashigaru|zohyo)/;   // K153：束の足軽の笠と漆（下の vatCol）
const A5_ORM = typeof location === 'undefined' || !/[?&]a5=0(&|$)/.test(location.search);   // youken A5：束の兵の色に鉄と陰（ORM）を
// youken B1（12/04 クラウドす・kaito「甲冑のテカリがイラストっぽい」）：漆が鏡のように空を映し（envMap 2.2）、板が一枚残らず同じ照りで塗りたての玩具に見えた。
//   本物の当世具足は：漆は半艶（擦れて曇る）・鉄は黒錆で鈍い・糸と布は照らない・下（草摺・佩楯・脛）ほど泥と土埃。
//   粗さの下限（漆0.42・鉄0.5・糸布0.85）・板ごと人ごとの擦れのむら・下ほど泥（色を少し落とし、照りを消す）・空の映り込み 2.2→1.25。?b1=0 で前
const B1_ON = typeof location === 'undefined' || !/[?&]b1=0(&|$)/.test(location.search);
const K7_KINDS = MEM_TIGHT ? ['ashigaru', 'zohyo', 'taisho', 'busho'] : ['ashigaru', 'ashigaru_yumi', 'ashigaru_teppo', 'zohyo', 'taisho', 'busho'];
export const k7Ready = () => !!(K2.ready && K2.v && K2.v.ashigaru);
export function k7Kind(u, L) { const t = u && u.type; const k = L && L.hat === 'hachimaki' ? 'zohyo' : t === 'bow' ? 'ashigaru_yumi' : t === 'gun' ? 'ashigaru_teppo' : 'ashigaru'; return K2.v && K2.v[k] ? k : 'ashigaru'; }
export const K2_ANY = K2_ON || K6_ON || K7_ON;
const K705_HAK = typeof location === 'undefined' || !/[?&]k705ashi=0/.test(location.search);
const K1204_RIDER = typeof location === 'undefined' || !/[?&]k1204rider=0/.test(location.search);
// K739 襟と縁取り（12/05 kaito2 毎時）：手本の羅紗の陣羽織（上杉謙信・豊臣秀吉の所蔵品）は前の開きから首の回りへ黒天鵞絨の襟が一筋通り、裾にも縁がある。
//   前は地の一色のままで、開きの縁が切りっぱなしの布に見えた。武将の形（kacchu2_busho）の陣羽織の色の所で、襟と裾の縁を描く（形・三角は増やさない）。?k739eri=0 で前
const K739ERI = typeof location === 'undefined' || !/[?&]k739eri=0/.test(location.search);
// K739 裾の揺れ（12/06 クラウドわ）：武将の陣羽織（kacchu2_busho の u が 1 より上の三角）は具足に貼り付いた板のまま、歩いても風でも裾が一つも動かなかった。
//   腰（y 1.14）から下ほど、裾（y 0.80）を体の外へ膨らませ、横へ振る（内へは入れない＝草摺と脚に潜らない）。時は旗と同じ時計（FLAG_T・units.js が写す）で、
//   「動きを減らす」の時は止まる。形・三角は増やさない（描き方の中だけ）。?k739yure=0 で前
const K739YURE = typeof location === 'undefined' || !/[?&]k739yure=0/.test(location.search);
export const K2_T = { value: 0 };
const K739YURE_V = `
      if (uv.x > 1.0 && position.y < 1.16) {   // K739 陣羽織の裾の揺れ
        float yw = 1.0 - smoothstep(0.80, 1.14, position.y); yw *= yw;
        vec2 rd = vec2(position.x, position.z + 0.07); rd /= max(length(rd), 1e-3);
        float ph = dot(modelMatrix[3].xz, vec2(0.37, 0.61));
        float s = 0.6 * (0.5 + 0.5 * sin(uK2T * 2.3 + ph + position.y * 4.0 + atan(rd.x, rd.y) * 1.5)) + 0.4 * (0.5 + 0.5 * sin(uK2T * 3.9 + ph * 1.7 + position.x * 9.0));
        transformed.xz += (rd * (0.008 + 0.03 * s) + vec2(-rd.y, rd.x) * 0.012 * sin(uK2T * 1.7 + ph)) * yw;
        transformed.y += 0.012 * yw * s;
      }`;
export const K2 = { ready: false, lod: null, tex: null, err: null, n: 0 };
// K744 顔と肌（12/04 クラウドし・朝の表「顔は平たいまま」・K632「画像がみんな死んでるみたい」）：kacchu7 の足軽・雑兵・侍・武将の顔は、
//   ①目が黒い切れ目だけ＝眼球の焼いた AO（ORM の R）がほぼ0（34/255 と 0）で、笠と眉の影の中で間接光が全部消えて白目が真っ黒
//   ②眉が一本も無い（焼いた顔の絵に眉が無い）③顔と手が白い桃色の人形の肌、の三つで、目の死んだ平たい顔に見えた。
//   形の座標（position・骨の前の立ち姿。目の中 |x| 0.033・y 1.846・z -0.157・前は -z は七つの形で同じ）で、
//   ①眼球の球の内だけ AO を 0.8 へ戻し、白目を生成りへ、②目の上に眉頭の太い毛の帯と目の周りの窪みの影、③頭と手の肌（赤みのある色）を日焼けへ。
//   形と絵は増やさない（材質の中だけ・描き方は一つ）。?k2kao=0 で前
const K2KAO = typeof location === 'undefined' || !/[?&]k2kao=0(&|$)/.test(location.search);
const K2KAO_F = `
      float k2Eye = 0.0;
      {
        vec3 kp = vK2P; float ax = abs(kp.x);
        float er = length(vec3(ax - 0.033, kp.y - 1.846, kp.z + 0.157));
        if (er < 0.0185 && kp.z < -0.145) {
          k2Eye = 1.0;
          float lw = dot(diffuseColor.rgb, vec3(0.333));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.77, 0.70) * clamp(lw / 0.6, 0.6, 1.15), smoothstep(0.35, 0.55, lw));   // 灰の白目 → 生成り
        } else if (kp.y > 1.72 || kp.y > 1.6 && ax < 0.13 || ax > 0.78 && kp.y > 1.45) {
          vec3 c2 = diffuseColor.rgb;
          float skin = step(0.18 * c2.r, c2.r - c2.g) * step(c2.b, c2.g) * step(0.12, c2.r);
          if (skin > 0.5) diffuseColor.rgb = c2 * uK2Hada;   // 外で戦う男の日に焼けた肌
          if (kp.z < -0.165 && abs(kp.y - 1.858) < 0.02 && ax < 0.06) {
            float dy = kp.y - 1.846, s = clamp((ax - 0.013) / 0.04, 0.0, 1.0);
            float by = 0.0138 + 0.0042 * sin(s * 2.6) - 0.002 * s, bh = mix(0.0048, 0.0022, s);
            float hair = 0.8 + 0.2 * sin(ax * 2600.0 + dy * 900.0);
            float brow = (1.0 - smoothstep(bh * 0.3, bh, abs(dy - by))) * smoothstep(0.009, 0.014, ax) * (1.0 - smoothstep(0.05, 0.056, ax)) * skin;
            float cr = length(vec2((ax - 0.033) * 0.8, dy));
            float cav = smoothstep(0.009, 0.013, cr) * (1.0 - smoothstep(0.013, 0.02, cr)) * (dy > 0.0 ? 1.0 : 0.5) * skin;
            diffuseColor.rgb *= 1.0 - 0.16 * cav;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.034, 0.026) * hair, brow * 0.8);
          }
        }
      }`;
// 12/05 F12（重さ d11「近くの人」）：具足の陰・粗さ・金属は一枚の ORM の絵（T.orm）の r・g・b で、three の作りは同じ画素で同じ絵を
//   四回読んでいた（陰・粗さ・金属・B1 の鉄の見分け）。粗さで読んだ一回（texelRoughness）を残りの三つに使う。絵も座標も同じなので色は一画素も変わらない。
//   設楽原 153 秒の同じコマで金属の読みだけ外すと一コマ −46ms（33〜75）＝骨入りの人の描く時間の三分の一。?f12orm=0 で前
const F12ORM = typeof location === 'undefined' || !/[?&]f12orm=0(&|$)/.test(location.search);
function ormOnce(sh) {
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\n\tvec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );\n\troughnessFactor *= texelRoughness.g;\n#endif')
    .replace('texture2D(metalnessMap, vMetalnessMapUv)', 'texelRoughness')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n\tmetalnessFactor *= texelRoughness.b;\n#endif')
    .replace('#include <aomap_fragment>', '#ifdef USE_AOMAP\n\tfloat ambientOcclusion = ( texelRoughness.r - 1.0 ) * aoMapIntensity + 1.0;\n\treflectedLight.indirectDiffuse *= ambientOcclusion;\n\t#if defined( USE_ENVMAP ) && defined( STANDARD )\n\t\tfloat dotNV = saturate( dot( geometryNormal, geometryViewDir ) );\n\t\treflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );\n\t#endif\n#endif');
}
const K2KAO_AO = `vec3 k2IdPre = reflectedLight.indirectDiffuse;
      #include <aomap_fragment>
      if (k2Eye > 0.5) reflectedLight.indirectDiffuse = k2IdPre * 0.8;`;
// K737（12/04 iMac 重さ）：具足の絵の ASTC（tools/k737_kacchu_astc.py）を読む。前は ASTC の版が無く、携帯も jpg を戻した生の絵だった。?k737tex=0 で前
const K737TEX = typeof location === 'undefined' || !/[?&]k737tex=0(&|$)/.test(location.search);
// ASTC の無い機械：jpg を戻した絵の上へ手の切れ端を重ねる（読み込みの時に一度だけ）。'T2TJ' 数(2) ＋ [x y 幅 高さ(2×4) 長さ(4) jpg]
async function ateruJpg(bmp, ate, small) {
  const b = await binaryBytes(new URL('./bin/tex/' + ate + '.jpg.bin', import.meta.url)); if (!b) return bmp;
  const d = new DataView(b); if (d.getUint32(0, false) !== 0x5432544A) return bmp;
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; const cx = cv.getContext('2d'), k = small ? bmp.width / (/_col$/.test(ate) ? 2048 : 1024) : 1; cx.drawImage(bmp, 0, 0);
  for (let o = 6, n = d.getUint16(4, true); n > 0; n--) {
    const [x, y, w, h] = [0, 2, 4, 6].map((q) => d.getUint16(o + q, true)), L = d.getUint32(o + 8, true); o += 12;
    const p = await createImageBitmap(new Blob([new Uint8Array(b, o, L)], { type: 'image/jpeg' })); cx.drawImage(p, x * k, y * k, w * k, h * k); p.close?.(); o += L;
  }
  const r = await createImageBitmap(cv); bmp.close?.(); cv.width = cv.height = 0; return r;
}
const ATE = ['kacchu2_ashigaru_col', 'kacchu2_ashigaru_teppo_col', 'kacchu2_ashigaru_yumi_col', 'k1834_zohyo_col', 'kacchu2_busho_col', 'kacchu2_taisho_col', 'k742hk_ashigaru_nrm', 'k742hk_ashigaru_teppo_nrm', 'k742hk_ashigaru_yumi_nrm', 'kacchu2_zohyo_nrm', 'kacchu2_busho_nrm', 'kacchu2_taisho_nrm'];   // T2（?t2te=1）：手の升（爪・節の皺・筋）だけを差し替える絵（tools/t2te_ate.py）
async function tex(name, srgb, small) {
  const ate = T2TE && ATE.includes(name) ? 't2te_' + name : '';
  const t = K737TEX ? await compressedTex(name, { srgb, anisotropy: 4, wrap: THREE.RepeatWrapping, ate }).catch(() => null) : null;
  if (t) return t;
  const ab = await binaryBytes(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!ab) throw new Error('絵が無い ' + name);
  const blob = new Blob([ab], { type: 'image/jpeg' });
  const bmp = await createImageBitmap(blob, small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(ate ? await ateruJpg(bmp, ate, small).catch(() => bmp) : bmp);
  x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4;
  x.wrapS = x.wrapT = THREE.RepeatWrapping; x.needsUpdate = true;   // 陣羽織の面は u を 1 ずらしてある
  return x;
}
// K705 近くの10人・光と影（12/19 iMac chikaku-hikari）：束の兵（4〜40m）の頂点の色は具足の絵（256 角）の一画素を点で読んでいた。
//   縅の細い線・札の縁・肌の升に当たった頂点だけが明るい色を三角の全面へ広げ、胴と草摺に銅色〜肌色の太い斑が出て、
//   隣の骨の人（GPU が絵を距離に応じて均して描く＝黒漆に細い線）と別の具足に見えた（docs/status/k705/chikaku1219_anegawa_mae_1600x900_yori.jpg）。
//   GPU の均し（ミップ）と同じく、絵と升を 5×5 で均した写しを一度だけ作り、そこから読む（形・絵・色の数は変えない。頂点ごとの手間は同じ）。?k1219vb=0 で前
const K1219VB = typeof location === 'undefined' || !/[?&]k1219vb=0(&|$)/.test(location.search);
//   均しは読み込みの間（下の K7_ON の読み込み）に一度だけ・走る和で一枚 数ms（戦の最中には作らない＝引っかかりを出さない）
function k1219Blur(src, R = 2) {
  if (!src || src.length !== 262144) return null;
  const t = new Uint16Array(262144), d = new Uint8Array(262144), n = 2 * R + 1, nn = n * n, cl = (x) => x < 0 ? 0 : x > 255 ? 255 : x;
  for (let y = 0; y < 256; y++) for (let c = 0; c < 4; c++) { const r0 = y * 1024 + c; let s = 0; for (let k = -R; k <= R; k++) s += src[r0 + cl(k) * 4];
    for (let x = 0; x < 256; x++) { t[r0 + x * 4] = s; s += src[r0 + cl(x + R + 1) * 4] - src[r0 + cl(x - R) * 4]; } }
  for (let x = 0; x < 256; x++) for (let c = 0; c < 4; c++) { const c0 = x * 4 + c; let s = 0; for (let k = -R; k <= R; k++) s += t[c0 + cl(k) * 1024];
    for (let y = 0; y < 256; y++) { d[c0 + y * 1024] = (s + (nn >> 1)) / nn; s += t[c0 + cl(y + R + 1) * 1024] - t[c0 + cl(y - R) * 1024]; } }
  return d;
}
// 束ねて描く兵（crowd_vat.js）の頂点の色を引くための 256 角の画素
async function pix(name) {
  try {
    const ab = await binaryBytes(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url)); if (!ab) return null;
    const bmp = await createImageBitmap(new Blob([ab], { type: 'image/jpeg' }), { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' });
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, 256, 256); bmp.close?.();
    return cx.getImageData(0, 0, 256, 256).data;
  } catch (e) { return null; }
}
// youken A5：ORM の画素（256 角×4 バイト）を一画素一バイト（上の6ビット＝陰・下の2ビット＝2 鉄／1 照る面／0 ほか）に詰める（携帯の記憶を増やさない）
function ormPack(d) { if (!d) return null; const n = d.length >> 2, q = new Uint8Array(n); for (let i = 0; i < n; i++) { const R = d[i * 4], G = d[i * 4 + 1], B = d[i * 4 + 2]; q[i] = (R >> 2) << 2 | (B > 128 ? 2 : G < 150 ? 1 : 0); } return q; }
// K742（12/04 クラウドし・kaito「兵の見た目が気持ち悪い」の残り①）：足軽三種（kacchu2_ashigaru*）の陣笠が頭の上 7cm に浮き、縁も目の 5cm 上で、
//   横から見ると笠の下に頭の頂との隙が黒く空き、小さく平たく高く載った皿に見えた（手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png は
//   眉まで深く被る円錐）。笠（頭の骨だけに付き、頭の軸から 17cm より外に届く繋がった殻＝笠・縁・裏）を、頂を 3.6cm・縁を 3cm 下げ（縁は目の 2cm 上＝眉）、
//   横へ 6% 広げる。笠の内に入る頭の頂・手拭いの巻きは笠の裏の 6mm 下まで押し下げる（見えない所）。頂点の数・並び・uv・重みは変えない。?k742kasa=0 で前
const K742SIRO = typeof location === 'undefined' || !/[?&]k742siro=0(&|$)/.test(location.search);
// K742② 残り（12/04 クラウドさ）：腰の帯（三種とも絵の v 0.44〜0.47・u 0〜0.44 の長い晒しの帯、y 1.16〜1.22 m に巻く）も明るい晒しの白のままで、
//   黒漆の胴と茶の袴の間に白い輪が光った（docs/status/k742/siro_yumiteppo_1204_mae_ato.jpg の下）。袖印と同じく煤けた生成りへ沈める。?k742obi=0 で前
const K742OBI = typeof location === 'undefined' || !/[?&]k742obi=0(&|$)/.test(location.search);
const SIRO_U = { ashigaru: [0.29, 0.52], ashigaru_yumi: [0.34, 0.64], ashigaru_teppo: [0.34, 0.64] };   // K742② 袖印・手拭いの晒しの箱の u の幅（絵の上の段・v＜0.09）
const K742KASA = typeof location === 'undefined' || !/[?&]k742kasa=0(&|$)/.test(location.search);
const K742KASA2 = typeof location === 'undefined' || !/[?&]k742kasa2=0(&|$)/.test(location.search);
const K742TARE = typeof location === 'undefined' || !/[?&]k742tare=0(&|$)/.test(location.search);
function k742Kasa(lg, bones) {
  const hi = bones.findIndex((b) => /Head$/.test(b.name)); if (hi < 0) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I = lg.index && lg.index.array; if (!P || !SI || !SW || !I) return 0;
  const n = P.count, hw = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === hi) hw[i] += SW.getComponent(i, c);
  let ap = -1; for (let i = 0; i < n; i++) if (hw[i] > 0.99 && (ap < 0 || P.getY(i) > P.getY(ap))) ap = i;
  if (ap < 0) return 0;
  const ax = P.getX(ap), az = P.getZ(ap), RX = 0.215, RZ = 0.235;
  const ell = (i) => Math.hypot((P.getX(i) - ax) / RX, (P.getZ(i) - az) / RZ);
  // 笠の殻：頭の軸から外（楕円で 0.75 より外）に届く頭だけの頂点から、面で繋がる頂点を辿る
  const nb = new Map(); const link = (a, b) => { let s = nb.get(a); if (!s) nb.set(a, s = []); s.push(b); };
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (hw[a] > 0.99 && hw[b] > 0.99 && hw[c] > 0.99) { link(a, b); link(b, c); link(c, a); link(b, a); link(c, b); link(a, c); } }
  const H = new Uint8Array(n), st = [];
  for (let i = 0; i < n; i++) if (hw[i] > 0.99 && ell(i) > 0.75 && P.getY(i) > P.getY(ap) - 0.25) { H[i] = 1; st.push(i); }
  while (st.length) { const i = st.pop(); for (const j of nb.get(i) || []) if (!H[j]) { H[j] = 1; st.push(j); } }
  let za = -1e9, zb = 1e9, cnt = 0; for (let i = 0; i < n; i++) if (H[i]) { cnt++; za = Math.max(za, P.getY(i)); zb = Math.min(zb, P.getY(i)); }
  if (cnt < 40 || za - zb > 0.3) return 0;   // 笠が無い形（鉢巻・兜）は触らない
  if (K742URU) { const ks = new Float32Array(n); for (let i = 0; i < n; i++) ks[i] = H[i]; lg.setAttribute('k2ks', new THREE.BufferAttribute(ks, 1)); }   // K742 黒漆：笠の殻の印（描き方で漆に塗る）
  zb += 0.007;   // 縁の折り返しの下 7mm
  // K742（12/05 iMac 見た目の係・足軽の顔ののっぺり）：縁を 3cm 下げた後、縁は眉でなく目の高さ（鼻筋の 3.5〜4cm 上の描いた目のちょうど上）に掛かり、
  //   顔の寄りでも群れでも目が笠の縁とその陰に隠れ、目の無いのっぺりの顔に見えた（docs/evidence_now/k742_kao/ の左）。縁を 2cm・頂を 1.6cm 戻し、縁を眉の上へ。?k742kasa2=0 で前
  const KS2 = K742KASA2 ? 1 : 0, S = 1.06, za2 = za - 0.036 + 0.016 * KS2, zb2 = zb - 0.03 + 0.02 * KS2;
  const prof = (t, A, B) => A - (A - B) * Math.pow(Math.min(1, t), 1.18);
  for (let i = 0; i < n; i++) if (H[i]) {
    const t = Math.pow(ell(i), 1 / 0.92), dz = P.getY(i) - prof(t, za, zb);
    P.setXYZ(i, ax + (P.getX(i) - ax) * S, prof(t, za2, zb2) + dz, az + (P.getZ(i) - az) * S);
  }
  // 笠の内に入った頭の頂・手拭いの巻きを笠の裏の 6mm 下へ
  for (let i = 0; i < n; i++) if (!H[i] && hw[i] >= 0.5) {
    const e = ell(i) / S; if (e >= 1) continue;
    const lim = prof(Math.pow(e, 1 / 0.92), za2, zb2) - 0.011;
    if (P.getY(i) > lim) P.setY(i, lim);
  }
  // うなじへ垂れる手拭い（頭 0.7・首 0.3 の重みの布）：耳の後ろから横へ張り出した板に見えた（横から見て耳の後ろに立つ生成りの板）。
  //   後ろの真ん中へ幅を 72% に寄せ、裾ほど首へ 1.5cm 寄せて、笠の下から首の後ろに沿って垂れる布に
  const ni = bones.findIndex((b) => /Neck$/.test(b.name)), D = [];
  if (ni >= 0) for (let i = 0; i < n; i++) { if (H[i] || Math.abs(hw[i] - 0.7) > 0.02) continue;
    let w = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === ni) w += SW.getComponent(i, c); if (Math.abs(w - 0.3) < 0.02) D.push(i); }
  if (D.length >= 8) {
    const Nn = lg.attributes.normal; let sx = 0, sz = 0, y0 = 1e9, y1 = -1e9;
    for (const i of D) { const dx = P.getX(i) - ax, dz = P.getZ(i) - az, l = Math.hypot(dx, dz) || 1; sx += dx / l; sz += dz / l; y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    const fm = Math.atan2(sx, sz);
    for (const i of D) { const dx = P.getX(i) - ax, dz = P.getZ(i) - az, r = Math.hypot(dx, dz), f = Math.atan2(dx, dz);
      let d = f - fm; d = Math.atan2(Math.sin(d), Math.cos(d)); const f2 = fm + d * 0.72, t = (y1 - P.getY(i)) / Math.max(1e-4, y1 - y0), r2 = Math.max(0.05, r - 0.015 * t);
      P.setX(i, ax + Math.sin(f2) * r2); P.setZ(i, az + Math.cos(f2) * r2);
      if (Nn) { const a = f2 - f, c = Math.cos(a), s = Math.sin(a), nx = Nn.getX(i), nz = Nn.getZ(i); Nn.setX(i, nx * c + nz * s); Nn.setZ(i, -nx * s + nz * c); } }
    // K742（12/04 クラウドす）：寄せた後も、この垂れ（幅 14cm・高さ 10cm・後ろ頭から 4cm 浮く平たい布）は後ろから見ると笠の下に立つ茶の四角い箱だった
    //   （docs/status/k742/tare_ushiro_1204_mae_ato.jpg の上）。後ろ頭（軸から 9cm）の内の 7cm へ畳み、裾を上から 4cm までに上げて頭と首の内に隠す
    //   （笠の下には後ろ頭の髪と首の手拭いの巻きが見える）。頂点の数・並び・uv・重みは変えない。?k742tare=0 で前
    if (K742TARE) for (const i of D) { const dx = P.getX(i) - ax, dz = P.getZ(i) - az, r = Math.hypot(dx, dz) || 1, r2 = Math.min(r, 0.07);
      P.setX(i, ax + dx / r * r2); P.setZ(i, az + dz / r * r2); P.setY(i, Math.max(P.getY(i), y1 - 0.04)); }
    if (Nn) Nn.needsUpdate = true;
  }
  P.needsUpdate = true;
  return cnt;
}
// K742 残り（12/04 クラウドせ）：足軽三種の太腿（草摺の下〜膝）は骨に貼り付いた細い茶の筒で、近くで見ると素足・全身の肌着に見えた
//   （docs/status/k744/mure/yori_1600x900_ato.jpg）。裁着袴は腿がゆるく膝下で締まる。腿の頂点（UpLeg・Leg の重みが半分以上・y 0.56〜0.95）を
//   脚の軸（同じ高さの同じ脚の頂点の真ん中）から外へ最大 2.6cm 膨らませ、袴の縦の襞と膝の下の締めの寄りを絵に足し（材質の中だけ・遠くでは消す）、股の内側は 3 割に抑える（左右の腿が重ならない）。膝と草摺の際は 0 へ。
//   頂点の数・並び・uv・重みは変えない（同じ場所の頂点は同じだけ動く＝継ぎ目は割れない）。?k742haka=0 で前
const K742HAKA = typeof location === 'undefined' || !/[?&]k742haka=0(&|$)/.test(location.search);
// K742（12/05 クラウドす）：足軽三種の脛当の上と下を締める緒が晒しの白のまま、黒い脛の上に白い輪が二本ずつ浮いてプラスチックの帯に見えた（docs/status/k742/tekou_1205_mae_ato.jpg）。
//   脛の高さ（骨の前の立ち姿の y 0.08〜0.56）の明るく彩の無い布だけ、紺に染めた木綿の緒へ沈める（形・絵は変えない）。?k742sune=0 で前
// K742（12/05 クラウドさ）：雑兵（kacchu2_zohyo）の腰の縄の帯が晒しの白のままで、夜の戦でも胴と袴の間に白い輪が光った（docs/status/k742/zohyo_obi_1205_mae_ato.jpg の左）。
//   足軽の帯（K742OBI）と同じ煤けた生成りへ沈める。雑兵の絵の並びは足軽と違うので、形の高さ（作りの姿勢の y）と体の幅で帯の帯域を選ぶ。?k742obz=0 で前
const K742OBZ = typeof location === 'undefined' || !/[?&]k742obz=0(&|$)/.test(location.search);
// K742（12/05 クラウドさ）：徒歩の侍（kacchu2_taisho・足軽大将の形）の胴の上帯が晒しの真っ白な輪のままで、黒漆の胴の腰に白い管を巻いた人形に見えた（図鑑の侍・docs/status/k742/taisho_obi_1205_mae_ato.jpg の左）。
//   雑兵の帯（K742OBZ）と同じく、腰の高さの明るく彩の無い布だけ煤けた生成りへ沈める（形・絵は変えない）。?k742obt=0 で前
const K742OBT = typeof location === 'undefined' || !/[?&]k742obt=0(&|$)/.test(location.search);
// K742④（12/05 クラウドさ）：雑兵の腹巻の胴の毛引の縅が生成り（Met の腹巻の糸）のままで、群れの中で黄色い縞の筒（kaito 11/29「胴はプラスチックの縞の筒」）に見えた。
//   雑兵の御貸具足は黒漆の板を紺の木綿糸で威した数物（足軽の御貸具足と同じ）。胴と草摺の高さの黄の糸だけ紺へ沈め、明るさの段（縞の形）は残す。肌（赤みの強い色）は触らない。前後 docs/status/k742/zohyo_do_1205_mae_ato.jpg・?k742doz=0 で前
// K742（12/05 クラウドさ）：雑兵の太腿（腹巻の草摺の下〜膝）が骨に貼り付いた細い紫茶の筒のままで、全身の肌着（タイツ）に見えた（docs/status/k742/zohyo_haka_1205_mae_ato.jpg の左）。
//   足軽の裁着袴の直し（k742Haka の腿の膨らみ・縦の襞と膝の下の締めの寄り）を雑兵にも掛ける。腿の軸（K742HC）は足軽で量った値のまま（雑兵では書き換えない）。?k742hkz=0 で前
// K742（12/05 クラウドし）：裁着袴の縦の襞（一周11本・谷を4割暗く）が細かく規則正しい暗い縞になり、群れで縦縞の寝間着に見えた（docs/status/k742/plt_1205_mae_ato.jpg の左）。
//   本物の裁着袴は腿のたるみが四〜五本の不揃いな大きな襞。一周4本＋揺らぎ・谷の暗さ2割・高さで濃淡を変える。形は触らない。?k742plt=0 で前
const K742PLT = typeof location === 'undefined' || !/[?&]k742plt=0(&|$)/.test(location.search);
const K742HKZ = typeof location === 'undefined' || !/[?&]k742hkz=0(&|$)/.test(location.search);
const K742DOZ = typeof location === 'undefined' || !/[?&]k742doz=0(&|$)/.test(location.search);
// K742（12/05 クラウドさ）：雑兵の草摺の一番下の板（菱縫の板）の紅の×の縫いが、K742④ で紺に沈めた糸の中で生成りと混ざった桃色のまま残り、
//   裾に桃色の雑な帯（字のような斑）が一周浮いた（docs/status/k742/sori_1205_mae_ato.jpg の裾）。生成りと紅の混ざった所は紺へ、紅の強い所だけ深い紅の糸に分ける。?k742hsh=0 で前
const K742HSH = typeof location === 'undefined' || !/[?&]k742hsh=0(&|$)/.test(location.search);
const K742SUNE = typeof location === 'undefined' || !/[?&]k742sune=0(&|$)/.test(location.search);
// K742（12/05 クラウドさ）：足軽・雑兵の足首より下が一面の藁の茶（草鞋の色）で塗られ、甲まで丸く盛った茶の長靴・モカシンの塊に見えた（docs/status/k744/mure の寄り）。
//   草鞋は薄い藁の底に緒を掛けた物で、甲は足袋（紺・煤けた木綿）。足首の上の巻き〜底の上（y 0.024〜0.12）の茶を紺の足袋へ、底の縁と甲を渡る緒だけ藁に残す。?k742tabi=0 で前
const K742TABI = typeof location === 'undefined' || !/[?&]k742tabi=0(&|$)/.test(location.search);
// K742（12/05 クラウドす・kaito「兵の見た目が気持ち悪い」の残り）：足軽・雑兵の黒漆の胴と陣笠が、群れで青鼠の樹脂の板に見えた（docs/status/k742/uru_1205_mae_ato.jpg の上）。
//   元＝漆の升を金物（metalness 1）・半艶の粗さで描き、空の映りがぼけて面いっぱいに薄く乗る（黒の上に空の青鼠の膜）。漆は金物でない（塗りの膜）ので、漆の升だけ
//   （足軽の御貸具足の鉄の胴と笠も黒漆を掛けた物なので鉄の升と笠の殻〔k742Kasa の印 k2ks〕も同じ）金物を外し・地の色を黒へ沈め・艶を上げる（映りは縁と稜線の細い照りに寄る＝黒漆）。擦れと泥のむらはそのまま。?k742uru=0 で前
const K742URU = typeof location === 'undefined' || !/[?&]k742uru=0(&|$)/.test(location.search);
// K742（12/05 クラウドす）：袴を膨らませた後も、図鑑の雑兵・足軽は草摺の下〜膝が細い焦げ茶の筒で黒いタイツに見えた（手本 docs/kaito_refs_all/20261126/ashigaru_ref_jitsubutsu.webp・
//   ashigaru_ref_figure_yari.png は腿から膝の上で大きくたるみ、脛当の上へ被さる）。膨らみを 2.6→4.4cm に上げ、一番太い所を膝の上（y 0.63〜0.8）へ下ろす。股の内は同じく 3 割。?k742hk2=0 で前
const K742HK2 = typeof location === 'undefined' || !/[?&]k742hk2=0(&|$)/.test(location.search);
// K742（12/05 クラウドさ）：膨らみ 4.4cm が後ろ（尻の側・uz<0）に一番大きく掛かり、横から見た群れで腿の後ろが丸い風船の尻に見えた（docs/status/k742/siri_1205_mae_ato.jpg の上）。
//   裁着袴のたるみは腿の横と前で膝の上へ落ち、尻は帯と草摺で締まる。後ろの膨らみを 4 割へ（真後ろほど小さく・横は今のまま）。?k742siri=0 で前
const K742SIRI = typeof location === 'undefined' || !/[?&]k742siri=0(&|$)/.test(location.search);
const K742HC = new THREE.Vector2(0.12, 0.0);   // 腿の軸（立ち姿の |x| と z）＝k742Haka が量って入れる
function k742Haka(lg, bones, keepHC) {
  const L = [], R = [];
  bones.forEach((b, i) => { if (/Left(UpLeg|Leg)$/.test(b.name)) L.push(i); else if (/Right(UpLeg|Leg)$/.test(b.name)) R.push(i); });
  if (!L.length || !R.length) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, Nn = lg.attributes.normal; if (!P || !SI || !SW) return 0;
  const n = P.count, side = new Int8Array(n), Y0 = 0.56, Y1 = 0.95, BIN = 0.02, NB = Math.ceil((Y1 - Y0) / BIN) + 1;
  const acc = [new Float64Array(NB * 3), new Float64Array(NB * 3)];
  for (let i = 0; i < n; i++) {
    const y = P.getY(i); if (y < Y0 || y > Y1) continue;
    let wl = 0, wr = 0; for (let c = 0; c < 4; c++) { const j = SI.getComponent(i, c), w = SW.getComponent(i, c); if (L.includes(j)) wl += w; else if (R.includes(j)) wr += w; }
    if (wl < 0.5 && wr < 0.5) continue;
    const s = wl >= wr ? 0 : 1; side[i] = s + 1;
    const k = Math.round((y - Y0) / BIN) * 3, A = acc[s]; A[k] += P.getX(i); A[k + 1] += P.getZ(i); A[k + 2]++;
  }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let cnt = 0;
  for (let i = 0; i < n; i++) {
    if (!side[i]) continue;
    const s = side[i] - 1, A = acc[s], y = P.getY(i), k = Math.round((y - Y0) / BIN) * 3; if (A[k + 2] < 3) continue;
    const cx = A[k] / A[k + 2], cz = A[k + 1] / A[k + 2], dx = P.getX(i) - cx, dz = P.getZ(i) - cz, r = Math.hypot(dx, dz); if (r < 0.01) continue;
    const ux = dx / r, uz = dz / r, outX = ux * (cx < 0 ? -1 : 1);   // 外（体の真ん中から離れる向き）ほど大きく
    const amt = (K742HK2 ? 0.044 * ss(Y0, 0.63, y) * (1 - ss(0.8, Y1, y)) : 0.026 * ss(Y0, 0.7, y) * (1 - ss(0.84, Y1, y))) * (0.3 + 0.7 * Math.min(1, Math.max(0, 0.5 + 0.6 * outX))) * (uz > 0 ? 0.85 : K742SIRI ? 1 - 0.6 * uz * uz : 1);
    if (amt <= 0) continue;
    P.setX(i, P.getX(i) + ux * amt); P.setZ(i, P.getZ(i) + uz * amt); cnt++;
  }
  if (!keepHC) { let sx = 0, sz = 0, m = 0; for (const s of [0, 1]) { const A = acc[s]; for (let k = 0; k < A.length; k += 3) if (A[k + 2] >= 3) { sx += Math.abs(A[k] / A[k + 2]); sz += A[k + 1] / A[k + 2]; m++; } } if (m) K742HC.set(sx / m, sz / m); }
  if (cnt) { P.needsUpdate = true; if (Nn) Nn.needsUpdate = true; }
  return cnt;
}
// K742（12/05 クラウドす・kaito「兵の見た目が気持ち悪い」の残り）：足軽・雑兵の腕（肩〜手首）が骨に貼り付いた細い紫茶の筒のままで、
//   袴を直した腿と並ぶと腕だけ全身の肌着（タイツ）に見えた（docs/status/k742/zohyo_haka_1205_mae_ato.jpg の右）。小袖の袖は二の腕でゆるく、
//   肘から下は手甲へ向けて細る。腕の頂点（Arm・ForeArm の重みが半分以上）を、作りの姿勢の肩→肘→手首の軸から外へ最大 2.4cm 膨らませる
//   （肩の付け根と手首は 0 へ・体の側は 4 割・下側は 7 割＝胴と擦れない）。頂点の数・並び・uv・重みは変えない（同じ場所の頂点は同じだけ動く）。?k742sode=0 で前
const K742SODE = typeof location === 'undefined' || !/[?&]k742sode=0(&|$)/.test(location.search);
// K742（12/05 クラウドす）：袖のゆるみを足した後も、筒袖は皺の無いなめらかな茶の筒で、ゴムの肌着に見えた（docs/status/k742/haka2_1205_mae_ato.jpg の腕）。
//   木綿の筒袖は肘の内で斜めの折れ皺が重なり、二の腕は下へたるむ長い襞、手甲の上で寄る。k742Sode が腕の頂点に「肩0〜肘1〜手首2」と軸の周りの向きを
//   印（k2sw）に残し、描き方で布の所（漆・糸の升の外）だけ陰を付ける（形・頂点・材質の数は変えない・遠く 9〜22m で消す）。?k742swr=0 で前
const K742SWR = typeof location === 'undefined' || !/[?&]k742swr=0(&|$)/.test(location.search);
function k742Sode(lg, sk) {
  const bones = sk.bones, inv = sk.boneInverses; if (!inv || !inv.length) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, Nn = lg.attributes.normal; if (!P || !SI || !SW) return 0;
  const at = (re) => bones.findIndex((b) => re.test(b.name));
  const jp = (i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv[i]).invert());
  const sides = [];
  for (const sd of ['Left', 'Right']) {
    const a = at(new RegExp(sd + 'Arm$')), f = at(new RegExp(sd + 'ForeArm$')), h = at(new RegExp(sd + 'Hand$'));
    if (a < 0 || f < 0 || h < 0) return 0;
    sides.push({ a, f, S: jp(a), E: jp(f), W: jp(h) });
  }
  const mid = new THREE.Vector3().addVectors(sides[0].S, sides[1].S).multiplyScalar(0.5);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const v = new THREE.Vector3(), q = new THREE.Vector3(), ax = new THREE.Vector3(), rd = new THREE.Vector3(), out = new THREE.Vector3();
  let cnt = 0;
  const k2r1 = new THREE.Vector3(), k2r2 = new THREE.Vector3(), k2r3 = new THREE.Vector3(), k2Z = new THREE.Vector3(0, 0, 1);
  const SW2 = K742SWR ? new Float32Array(P.count * 2) : null;   // K742SWR 袖の皺の印（1＋肩0〜肘1〜手首2・軸の周りの向き）
  for (let i = 0, n = P.count; i < n; i++) {
    let best = null, wu = 0, wf = 0;
    for (const sd of sides) { let a = 0, f = 0; for (let c = 0; c < 4; c++) { const j = SI.getComponent(i, c), w = SW.getComponent(i, c); if (j === sd.a) a += w; else if (j === sd.f) f += w; } if (a + f > wu + wf) { best = sd; wu = a; wf = f; } }
    if (!best || wu + wf < 0.5) continue;
    v.fromBufferAttribute(P, i);
    const A = wu >= wf ? best.S : best.E, B = wu >= wf ? best.E : best.W;
    ax.subVectors(B, A); const L2 = ax.lengthSq(); if (L2 < 1e-6) continue;
    const t = Math.min(1, Math.max(0, q.subVectors(v, A).dot(ax) / L2)), u = (wu >= wf ? 0 : 1) + t;   // 0＝肩・1＝肘・2＝手首
    rd.subVectors(v, q.copy(A).addScaledVector(ax, t)); const r = rd.length(); if (r < 0.008) continue; rd.multiplyScalar(1 / r);
    if (SW2) { k2r1.copy(ax).normalize(); k2r2.crossVectors(k2r1, k2Z); if (k2r2.lengthSq() < 1e-4) k2r2.set(1, 0, 0); k2r2.normalize(); k2r3.crossVectors(k2r1, k2r2); SW2[i * 2] = 1 + u; SW2[i * 2 + 1] = Math.atan2(rd.dot(k2r3), rd.dot(k2r2)); }   // 軸の周りの向き（軸と前の直交の枠）
    out.subVectors(q, mid).setY(0); if (out.lengthSq() > 1e-6) out.normalize();
    const side = 0.4 + 0.6 * Math.min(1, Math.max(0, 0.5 + 0.7 * rd.dot(out)));   // 体の側（胴に触れる）は 4 割
    const low = rd.y < -0.3 ? 0.7 : 1;
    const amt = 0.024 * ss(0.12, 0.42, u) * (1 - ss(1.25, 1.8, u)) * (u > 1 ? 0.75 : 1) * side * low;
    if (amt <= 0) continue;
    P.setXYZ(i, v.x + rd.x * amt, v.y + rd.y * amt, v.z + rd.z * amt); cnt++;
  }
  if (cnt) { P.needsUpdate = true; if (Nn) Nn.needsUpdate = true; }
  if (SW2) lg.setAttribute('k2sw', new THREE.BufferAttribute(SW2, 2));
  return cnt;
}
// K742（12/05 クラウドせ）：足軽三種の腰に刀が無かった。前の部品の体は足軽に打刀を差していた（units.js の look.saya・kaito 11/1 の手本 docs/ashigaru_ref_1101
//   「腰に打刀」・12/05 の手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png も左の腰に黒鞘の打刀）が、骨入りの新しい体（kacchu2_ashigaru*）に替えた時に落ちた。
//   読み込みの時に、鞘・鍔・柄を一つの形にして腰の骨（Hips）に重み1で同じ形へ足す（描く回数は増えない・頂点は約百二十）。帯（y 1.19）の左を、刃を上に、
//   柄を前上へ約28°・鞘尻を後ろ下外へ差す（草摺の外を通る）。色は笠の殻と同じ印（k2ks）で胴と同じ黒漆に塗る。遠くの束（VAT）は胴の前の絵の色。?k742tou=0 で前
const K742TOU2 = typeof location === 'undefined' || !/[?&]k742tou2=0(&|$)/.test(location.search);
const K742TOU = typeof location === 'undefined' || !/[?&]k742tou=0(&|$)/.test(location.search);
// K742（12/05 クラウドせ）：雑兵（kacchu2_zohyo）の腰も空だった。御貸具足の雑兵も腰に打刀を差す（手本 ashigaru_ref_figure_yari.png と同じ）→同じ k742Katana を雑兵の形にも足す。?k742touz=0 で前
const K742TOUZ = typeof location === 'undefined' || !/[?&]k742touz=0(&|$)/.test(location.search);
// K742（12/05 クラウドせ）：腰の打刀が真っ直ぐの筒で、図鑑の雑兵の寄りで黒い棒に見えた（手本 ashigaru_ref_figure_yari.png は反りのある鞘が刃を上に腰から垂れる）→鞘を六節にして鐺へ向けて上（刃の側）へ反らせる（鐺で3.2cm）。頂点の数だけ少し増え描く回数は同じ。?k742sori=0 で前
const K742SORI = typeof location === 'undefined' || !/[?&]k742sori=0(&|$)/.test(location.search);
// K742（12/05 クラウドせ）：反りを付けた後も、柄・鍔・鞘が一色の黒漆で、図鑑の雑兵の寄りで鍔の無い一本の黒い棒に見えた（docs/status/k742/sori_1205_mae_ato.jpg）。
//   手本 ashigaru_ref_figure_yari.png は柄が紺の柄巻（糸の菱の間に鮫皮の生成りが覗く）で艶が無く、鍔の所で鞘の艶の黒と分かれる→柄の頂点に印 k2ks＝2＋柄の長さの位置を持たせ、
//   描き方で柄巻の糸の紺と、約2.8cm おきの鮫皮の生成りの菱の帯に塗り艶を消す。鍔は携帯（lv≧2）にも足す（頂点は約三十増え・描く回数は同じ）。?k742tka=0 で前
const K742TKA = typeof location === 'undefined' || !/[?&]k742tka=0(&|$)/.test(location.search);
// K742（12/05 クラウドせ）：立つ構え（図鑑の雑兵・足軽）は腰の骨が胸より約35°左の腰を前へ捻っており、柄を内へ 0.3 向けた打刀は鞘尻が腰の外へ 47cm・後ろへ 6cm しか出ず、
//   前から見ると鞘が腿の前を斜めに横切る棒に見えた（骨の後の数で量った：柄 x0・尻 x-0.47 z-0.06）→柄の内への向きを 0 に（捻りの無い歩きでは柄が真っ直ぐ前・鞘尻が真後ろ）。?k742tou3=0 で前
const K742TOU3 = typeof location === 'undefined' || !/[?&]k742tou3=0(&|$)/.test(location.search);
function k742Katana(lg, bones, lv) {
  const hi = bones.findIndex((b) => /Hips$/.test(b.name)), s1 = bones.findIndex((b) => /Spine1$/.test(b.name)); if (hi < 0) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I0 = lg.index && lg.index.array;
  if (!P || !SI || !SW || !I0) return 0;
  const n = P.count;
  // 帯の高さの胴の左の端と、絵の色を借りる胴の前の頂点
  let xo = 0, ref = -1;
  for (let i = 0; i < n; i++) { const y = P.getY(i), x = P.getX(i);
    if (Math.abs(y - 1.19) < 0.03 && x < 0 && x > -0.4) xo = Math.min(xo, x);
    if (s1 >= 0 && SI.getComponent(i, 0) === s1 && SW.getComponent(i, 0) > 0.99 && Math.abs(x) < 0.05 && (ref < 0 || P.getZ(i) > P.getZ(ref))) ref = i; }
  if (xo > -0.15 || xo < -0.32) return 0;   // 体の形が違う（想定の帯の高さに胴が無い）
  // K742TKA：柄が胴の中に埋もれていた（鍔の位置 z -0.06 が胴の前の面より奥）→帯の高さの胴の左前の面を量り、鍔をその面の 1.5cm 内に置く
  let zf = 0; if (K742TKA) for (let i = 0; i < n; i++) { const y = P.getY(i), x = P.getX(i); if (Math.abs(y - 1.2) < 0.04 && x > xo && x < xo + 0.12) zf = Math.min(zf, P.getZ(i)); }
  if (ref < 0) ref = 0;
  const seg = lv >= 2 ? 5 : 8;
  const parts = [];
  const add = (g, y0) => { g.translate(0, y0, 0); parts.push(g); };
  // 軸＝+Y が柄の向き（鍔が 0）。断面は刃の向き（Z）に広く横（X）に狭い
  const saya = new THREE.CylinderGeometry(0.021, 0.017, 0.74, seg, K742SORI ? 6 : 1, false); add(saya, -0.37);
  if (K742SORI) { const sp = saya.attributes.position; for (let j = 0; j < sp.count; j++) { const t = Math.min(1, Math.max(0, -sp.getY(j) / 0.74)); sp.setZ(j, sp.getZ(j) + 0.032 * t * t); } saya.computeVertexNormals(); }   // 反り（+Z＝刃の向き＝上）
  const tsuka = new THREE.CylinderGeometry(0.018, 0.0195, 0.25, Math.max(5, seg - 2), 1, false); add(tsuka, 0.135);
  if (lv < 2 || K742TKA) { const tb = new THREE.CylinderGeometry(0.045, 0.045, 0.012, seg + 2, 1, false); add(tb, 0.006); }
  for (const g of parts) g.scale(0.72, 1, 1);
  // 柄（parts[1]）の頂点の印＝2＋柄の位置（0 鍔〜1 柄頭）。ほかは 1（黒漆）
  const kvs = parts.map((g, pi) => { const ng = g.index ? g.toNonIndexed() : g, gp = ng.attributes.position, kv = new Float32Array(gp.count);
    for (let j = 0; j < gp.count; j++) kv[j] = K742TKA && pi === 1 ? 2 + Math.min(0.999, Math.max(0, (gp.getY(j) - 0.01) / 0.25)) : 1; parts[pi] = ng; return kv; });
  const C = new THREE.Vector3(xo + 0.02, 1.2, K742TKA && zf < -0.08 ? zf + 0.015 : -0.06), f = new THREE.Vector3(K742TOU3 ? 0 : K742TKA && zf < -0.08 ? 0.3 : 0.22, K742TOU2 ? 0.88 : 0.55, -1).normalize();   // この形の前は -z（図鑑の写真で確かめた）。K742TOU2（12/05 クラウドせ）：28°では走る群れで鞘が水平の棒に見え隣へ突き出た→手本の通り約40°に立てる
  const up = new THREE.Vector3(0, 1, 0), zA = up.clone().addScaledVector(f, -up.dot(f)).normalize(), xA = new THREE.Vector3().crossVectors(f, zA).normalize();
  const M = new THREE.Matrix4().makeBasis(xA, f, zA).setPosition(C);
  let m = 0; const gs = parts.map((g) => { const ng = g.index ? g.toNonIndexed() : g; ng.applyMatrix4(M); m += ng.attributes.position.count; return ng; });
  const tot = n + m, out = {};
  for (const k in lg.attributes) { const a = lg.attributes[k], sz = a.itemSize, arr = new a.array.constructor(tot * sz); arr.set(a.array.subarray(0, n * sz)); out[k] = { a, sz, arr }; }
  let o = n;
  for (let gi = 0; gi < gs.length; gi++) { const g = gs[gi], kv = kvs[gi], gp = g.attributes.position, gn = g.attributes.normal, c = gp.count;
    for (let j = 0; j < c; j++, o++) for (const k in out) { const { a, sz, arr } = out[k], b = o * sz;
      if (k === 'position') { arr[b] = gp.getX(j); arr[b + 1] = gp.getY(j); arr[b + 2] = gp.getZ(j); }
      else if (k === 'normal') { arr[b] = gn.getX(j); arr[b + 1] = gn.getY(j); arr[b + 2] = gn.getZ(j); }
      else if (k === 'skinIndex') { arr[b] = hi; for (let q = 1; q < sz; q++) arr[b + q] = 0; }
      else if (k === 'skinWeight') { arr[b] = a.normalized && a.array instanceof Uint8Array ? 255 : a.normalized && a.array instanceof Uint16Array ? 65535 : 1; for (let q = 1; q < sz; q++) arr[b + q] = 0; }
      else if (k === 'k2ks') arr[b] = kv[j];
      else for (let q = 0; q < sz; q++) arr[b + q] = a.array[ref * sz + q]; } }
  for (const k in out) { const { a, sz, arr } = out[k]; const na = new THREE.BufferAttribute(arr, sz, a.normalized); lg.setAttribute(k, na); }
  if (!lg.attributes.k2ks && K742URU) { const ks = new Float32Array(tot); let q = n; for (const kv of kvs) { ks.set(kv, q); q += kv.length; } lg.setAttribute('k2ks', new THREE.BufferAttribute(ks, 1)); }
  const I = new (tot > 65535 ? Uint32Array : I0.constructor)(I0.length + m); I.set(I0); for (let j = 0; j < m; j++) I[I0.length + j] = n + j;
  lg.setIndex(new THREE.BufferAttribute(I, 1));
  if (lg.groups && lg.groups.length) lg.groups[lg.groups.length - 1].count += m;
  return m;
}
// K742（12/05 クラウドさ・kaito「兵の見た目が気持ち悪い」の残り）：雑兵の顎の脇〜首の横に、黒い縁の付いた肌の切れ端がぎざぎざに跳ね出て見えた
//   （図鑑の雑兵の顔の寄り・docs/status/k742/kubi_zohyo_1205_mae_ato.jpg）。元は雑兵の形（kacchu2_zohyo）の首の周りの細い輪（41 点・胴 0.6 と首 0.4 の重み・
//   付け根 1.64〜1.72m）で、その uv が絵の顔の島の上の縁（u 0.6〜0.75・v 0.21〜0.235＝肌と黒い地の境）を指し、首を前へ倒すと首から離れて
//   顎の脇に肌の破れのように出ていた（輪だけを外すと切れ端が消え、首の肌がそのまま見える）。その輪の頂点を首の芯の一点へ畳む（面の大きさ 0＝描かれない）。
//   頂点の数・並び・uv・重みは変えない。?k742kubi=0 で前
// 12/05 15:20 クラウド 高遠の持ち主：クラウドさ（首の輪を畳む）としの（首の重みを胸へ）の二つの K742 が同じ名（K742KUBI・k742Kubi）で main に入り、文法の誤りで全戦が読めなかった。さの方を K742RING・k742Ring に改め両方残す
const K742RING = typeof location === 'undefined' || !/[?&]k742kubi=0(&|$)/.test(location.search);
function k742Ring(lg) {
  const UV = lg.attributes.uv, P = lg.attributes.position; if (!UV || !P) return 0;
  let cnt = 0;
  for (let i = 0; i < P.count; i++) {
    const u = UV.getX(i), v = UV.getY(i), y = P.getY(i);
    if (u < 0.6 || u > 0.75 || v < 0.205 || v > 0.24 || y < 1.6 || y > 1.76 || Math.abs(P.getX(i)) > 0.13) continue;
    P.setXYZ(i, 0, 1.66, -0.04); cnt++;
  }
  if (cnt) P.needsUpdate = true;
  return cnt;
}
// K742（12/05 クラウドさ・kaito「兵の見た目が気持ち悪い」の残り）：足軽三種の肩の札の重ね（肩上の四段・左の袖印の生成りの布）が、作りの姿勢で
//   腕の軸の 8〜19cm 上に高く積まれ、重みは腕だけなので、腕を下ろすと肩の上で横へ 15cm ほど跳ね出た厚紙の板（肩章）に見えた
//   （箕作の昼 織田の足軽12人の寄り。手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png の肩当は肩に沿って小さい）。
//   腕の重みだけの繋がった塊で、腕の付け根より 2cm 以上上にある物（肩の札の四段・袖印＝付け根の 3〜16cm 上）の高さを、付け根の 5mm 上を底に 3 割へ詰める＝腕に沿って寝る。
//   頂点の数・並び・uv・重みは変えない。?k742kata=0 で前
// 12/15 23 UTC クラウドさ（重さ・具足の読み込み）：同じ位置（0.5mm に丸めた xyz）の頂点を繋ぐ。鍵を字でなく一つの数にして作り捨てを無くす（繋ぐ順と答えは字の鍵と同じ）。
//   4m を越える座標がある形は前の字の鍵に戻す。?k1215k2k=0 で前
const K1215K2K = typeof location === 'undefined' || !/[?&]k1215k2k=0(&|$)/.test(location.search);
function k742PosJoin(P, par, f) {
  const n = P.count, A = P.array, st = P.itemSize, off = P.offset || 0;
  let num = !!A && !P.isInterleavedBufferAttribute && !P.normalized;
  const key = num ? new Float64Array(n) : null;
  if (num) for (let i = 0; i < n; i++) { const b = i * st + off, x = Math.round(A[b] * 2000), y = Math.round(A[b + 1] * 2000), z = Math.round(A[b + 2] * 2000);
    if (x < -8192 || x > 8191 || y < -8192 || y > 8191 || z < -8192 || z > 8191) { num = false; break; }
    key[i] = ((x + 8192) * 16384 + (y + 8192)) * 16384 + (z + 8192); }
  const pk = new Map();
  for (let i = 0; i < n; i++) { const k = num ? key[i] : Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); const o = pk.get(k); if (o === undefined) pk.set(k, i); else par[f(i)] = f(o); }
}
const K742KATA = typeof location === 'undefined' || !/[?&]k742kata=0(&|$)/.test(location.search);
function k742Kata(lg, sk) {
  const bones = sk.bones, inv = sk.boneInverses; if (!inv || !inv.length) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I = lg.index && lg.index.array; if (!P || !SI || !SW || !I) return 0;
  const n = P.count; let cnt = 0;
  // 12/15 23 UTC クラウドさ（重さ・具足の読み込み）：繋がった塊の辿りは左右で同じ答えなので一度だけ作る・同じ位置の鍵は字でなく数（k742PosKey）。
  //   Chrome で足軽三種 149ms（一種 50ms の長い仕事）だった。選ぶ頂点と動かし方は同じ。?k1215k2k=0 で前
  let par0 = null, f0 = null;
  if (K1215K2K) { par0 = new Int32Array(n); for (let i = 0; i < n; i++) par0[i] = i;
    f0 = (i) => { while (par0[i] !== i) i = par0[i] = par0[par0[i]]; return i; };
    for (let t = 0; t < I.length; t += 3) { par0[f0(I[t])] = f0(I[t + 1]); par0[f0(I[t + 1])] = f0(I[t + 2]); }
    k742PosJoin(P, par0, f0); }
  for (const sd of ['Left', 'Right']) {
    const a = bones.findIndex((b) => new RegExp(sd + 'Arm$').test(b.name)); if (a < 0) continue;
    const jy = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv[a]).invert()).y;
    const aw = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let w = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === a) w += SW.getComponent(i, c); if (w > 0.99) aw[i] = 1; }
    // 繋がった塊（面と同じ位置の頂点で）を辿り、全部が腕だけ・一番下が付け根の 6cm より上の塊を選ぶ
    const par = par0 || new Int32Array(n); if (!par0) for (let i = 0; i < n; i++) par[i] = i;
    const f = f0 || ((i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; });
    if (!par0) { for (let t = 0; t < I.length; t += 3) { par[f(I[t])] = f(I[t + 1]); par[f(I[t + 1])] = f(I[t + 2]); }
      const pk = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); const o = pk.get(k); if (o === undefined) pk.set(k, i); else par[f(i)] = f(o); } }
    const bad = new Uint8Array(n), lo = new Float32Array(n).fill(9);
    for (let i = 0; i < n; i++) { const r = f(i); if (!aw[i]) bad[r] = 1; lo[r] = Math.min(lo[r], P.getY(i)); }
    let y0 = 9, y1 = -9; const pick = [];
    for (let i = 0; i < n; i++) { const r = f(i); if (bad[r] || lo[r] < jy + 0.02) continue; pick.push(i); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    if (pick.length < 20 || y1 - y0 > 0.25) continue;
    const base = jy + 0.005;
    for (const i of pick) P.setY(i, base + (P.getY(i) - y0) * 0.3);
    cnt += pick.length;
  }
  if (cnt) P.needsUpdate = true;
  return cnt;
}
// K742（12/05 クラウドし）：雑兵・足軽の首の脇（顎の下〜肩の付け根）に、ぎざぎざの肌の切れ端が肩から跳ね上がって見えた（docs/status/k742/kubi_1205_mae_ato.jpg の左）。
//   元＝首の付け根の脇の頂点（首の軸から 5.5〜8cm・首の骨の高さ付近）に首の骨の重みが 5〜7割あり、顔を横へ向けると肩の衣と離れて首と一緒に回り、
//   伸びた三角に肌の絵の縁（ぎざぎざ）が引き伸ばされていた（12/05 09:30 クラウドさの見込み「首の頂点の形」）。
//   首の軸から離れて低い頂点ほど、首の重みを胸（Spine2）へ移す（軸から 5.5cm で 0・8cm で全部／首の骨の 3cm 上から 6.5cm 上で 0 へ）。頂点の数・並び・uv は変えない。?k742kubi=0 で前
const K742KUBI2 = typeof location === 'undefined' || !/[?&]k742kubi=0(&|$)/.test(location.search);
function k742KubiW(lg, sk) {
  const bones = sk.bones, inv = sk.boneInverses; if (!inv || !inv.length) return 0;
  const ni = bones.findIndex((b) => /Neck$/.test(b.name)), si = bones.findIndex((b) => /Spine2$/.test(b.name)); if (ni < 0 || si < 0) return 0;
  const np = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv[ni]).invert());
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight; if (!P || !SI || !SW) return 0;
  let cnt = 0;
  for (let i = 0; i < P.count; i++) {
    let k = -1; for (let j = 0; j < 4; j++) if (SI.getComponent(i, j) === ni && SW.getComponent(i, j) > 0) k = j; if (k < 0) continue;
    const r = Math.hypot(P.getX(i) - np.x, P.getZ(i) - np.z), y = P.getY(i);
    const t = Math.min(1, Math.max(0, (r - 0.055) / 0.025)) * (1 - Math.min(1, Math.max(0, (y - np.y - 0.03) / 0.035))); if (t <= 0) continue;
    let s = -1; for (let j = 0; j < 4; j++) if (SI.getComponent(i, j) === si && SW.getComponent(i, j) > 0) s = j;
    if (s < 0) for (let j = 0; j < 4; j++) if (SW.getComponent(i, j) === 0) { s = j; SI.setComponent(i, j, si); break; }
    if (s < 0) continue;
    const w = SW.getComponent(i, k), mv = w * t; SW.setComponent(i, k, w - mv); SW.setComponent(i, s, SW.getComponent(i, s) + mv); cnt++;
  }
  if (cnt) { SI.needsUpdate = true; SW.needsUpdate = true; }
  return cnt;
}
// K742（12/05 クラウドさ）：雑兵（kacchu2_zohyo）の胴の肩上（綿噛）の二本の帯が、作りの姿勢で肩の 2〜4cm 上に浮いた水平の板のままで、
//   腕を下ろすと肩の線が下がり、帯の前の坂が胸の上に立つ灰色の板（肩章・箱の角）に見えた（図鑑の雑兵の寄り docs/status/k742/wata_1205_mae_ato.jpg）。
//   手本 ashigaru_ref_figure_yari.png の肩上は肩に沿って寝る細い帯→胸（Spine2）だけの重みの細い帯（幅 9cm 未満・前後 25cm 超・頂が 1.62m より上）を選び、
//   1.5cm 下げて肩に載せ、外の縁ほど下げる（首から外へ 1cm につき 4mm）。頂点の数・並び・uv・重みは変えない。?k742wata=0 で前
const K742WATA = typeof location === 'undefined' || !/[?&]k742wata=0(&|$)/.test(location.search);
function k742Wata(lg, bones) {
  const s2 = bones.findIndex((b) => /Spine2$/.test(b.name)); if (s2 < 0) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I = lg.index && lg.index.array; if (!P || !SI || !SW || !I) return 0;
  const n = P.count, par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
  const f = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let t = 0; t < I.length; t += 3) { par[f(I[t])] = f(I[t + 1]); par[f(I[t + 1])] = f(I[t + 2]); }
  if (K1215K2K) k742PosJoin(P, par, f); else { const pk = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); const o = pk.get(k); if (o === undefined) pk.set(k, i); else par[f(i)] = f(o); } }
  const box = new Map();
  for (let i = 0; i < n; i++) { const r = f(i); let b = box.get(r); if (!b) box.set(r, b = { x0: 9, x1: -9, y1: -9, z0: 9, z1: -9, ok: 1 });
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
    if (!(SI.getComponent(i, 0) === s2 && SW.getComponent(i, 0) > 0.99)) b.ok = 0; }
  let cnt = 0;
  for (let i = 0; i < n; i++) { const b = box.get(f(i)); if (!b.ok || b.x1 - b.x0 > 0.09 || b.z1 - b.z0 < 0.25 || b.y1 < 1.62) continue;
    const cx = (b.x0 + b.x1) / 2; if (Math.abs(cx) < 0.07 || Math.abs(cx) > 0.16) continue;
    const xin = cx < 0 ? b.x1 : b.x0, out = Math.abs(P.getX(i) - xin);
    P.setY(i, P.getY(i) - 0.015 - 0.4 * out); cnt++; }
  if (cnt) P.needsUpdate = true;
  return cnt;
}
// K742（12/05 クラウドし）：鉄砲足軽の右の腰の外に、黒い小箱が体から離れて宙に浮いて見えた（12/05 クラウドすの調べ・図鑑 nana ashigaru_teppo の前と後ろ）。
//   出所＝kacchu7 の鉄砲足軽の形（kacchu2_ashigaru_teppo）の胴乱（kacchu2_build.py の doran：胴の面から 5cm 外に浮かせて置き・重み Spine 半 Hips 半）。
//   作りの紙（.py）を直しても焼いた形は変わらないので、読み込みで胴乱の五面（二十の頂点）だけを胴の面へ 4.5cm 寄せ、重みを Hips だけにする（腰の捻りで外へ振れない）。?k742doran=0 で前
const K742DORAN = typeof location === 'undefined' || !/[?&]k742doran=0(&|$)/.test(location.search);
function k742Doran(lg, bones) {
  const hi = bones.findIndex((b) => /Hips$/.test(b.name)), si = bones.findIndex((b) => /Spine$/.test(b.name)); if (hi < 0 || si < 0) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight; if (!P || !SI || !SW) return 0;
  const pick = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (x < 0.16 || x > 0.26 || y < 1.065 || y > 1.145 || z < -0.256 || z > -0.147) continue;   // 胴乱の箱（0.164〜0.256・1.069〜1.141・−0.252〜−0.150）だけ
    let wh = 0, ws = 0; for (let j = 0; j < 4; j++) { const b = SI.getComponent(i, j), w = SW.getComponent(i, j); if (b === hi) wh += w; else if (b === si) ws += w; }
    if (Math.abs(wh - 0.5) < 0.03 && Math.abs(ws - 0.5) < 0.03) pick.push(i);
  }
  if (pick.length < 8 || pick.length > 40) return 0;   // 形が変わっていたら触らない
  let cx = 0, cz = 0; for (const i of pick) { cx += P.getX(i); cz += P.getZ(i); } cx /= pick.length; cz /= pick.length;
  const r = Math.hypot(cx, cz), dx = -cx / r * 0.045, dz = -cz / r * 0.045;
  for (const i of pick) {
    P.setXYZ(i, P.getX(i) + dx, P.getY(i) - 0.01, P.getZ(i) + dz);
    SI.setXYZW(i, hi, 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0);
  }
  P.needsUpdate = true; SI.needsUpdate = true; SW.needsUpdate = true;
  return pick.length;
}
// K742・K705（12/05 iMac 見た目の係・kaito「見た目キモすぎ」の着こなし）：足軽・雑兵の草摺（三段・板 5.4cm）が帯の下 17cm で終わり、
//   群れの寄りで腰の下に短い黒い縁が付くだけ・膨らんだ袴の太腿が丸出しで、腰の短い上着に股引の姿に見えた（手本 docs/kaito_refs_all/20261126/
//   ashigaru_ref_figure_yari.png・ashigaru_ref_jitsubutsu.webp は草摺が腿の半ばまで下がり裾が開く）。読み込みの時に草摺の板（腰と腿の骨だけに掛かる
//   腰の高さの小さな塊）だけを、一番上の縁を据えて縦に 1.6 倍へ伸ばし（裾 0.93→0.83m）、下ほど外へ開く（裾で 3.2cm）。板の数・頂点の数・uv・重みは同じ。?k742kz=0 で前
const K742KZ = typeof location === 'undefined' || !/[?&]k742kz=0(&|$)/.test(location.search);
const K742KZU = typeof location === 'undefined' || !/[?&]k742kzu=0(&|$)/.test(location.search);
// 12/14 kaito（関ヶ原⑥「おかしいよ、見た目」）：徒歩の侍と本陣の足軽（kacchu7 の足軽大将の形 taisho）は黒漆（K742URU）を足軽と雑兵にしか掛けておらず、
//   胴・草摺・袖の板が金物のまま空を映して灰と白の太い縞に光り、歩くとちらついた。足軽と同じく漆の膜（金属を切り・半艶・色は家の漆）に。?k1214taisho=0 で前
const K1214TAISHO = typeof location === 'undefined' || !/[?&]k1214taisho=0(&|$)/.test(location.search);
function k742Kusa(lg, bones) {
  const ok = new Set(); bones.forEach((b, i) => { if (/(Hips|UpLeg)$/.test(b.name)) ok.add(i); });
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I = lg.index && lg.index.array; if (!P || !SI || !SW || !I || ok.size < 3) return 0;
  const n = P.count, par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
  const f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let t = 0; t < I.length; t += 3) { const a = f(I[t]); par[f(I[t + 1])] = a; par[f(I[t + 2])] = a; }
  if (K1215K2K) k742PosJoin(P, par, f); else { const at = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); const j = at.get(k); if (j === undefined) at.set(k, i); else par[f(i)] = f(j); } }
  const C = new Map(); for (let i = 0; i < n; i++) { const r = f(i); let v = C.get(r); if (!v) C.set(r, v = []); v.push(i); }
  const pick = []; let YT = -9;
  for (const v of C.values()) {
    if (v.length > 400) continue;
    let y0 = 9, y1 = -9, bad = false;
    for (const i of v) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; for (let c = 0; c < 4 && !bad; c++) if (SW.getComponent(i, c) > 0.001 && !ok.has(SI.getComponent(i, c))) bad = true; if (bad) break; }
    if (bad || y0 < 0.9 || y1 > 1.13 || y1 - y0 > 0.09) continue;
    pick.push(v); if (y1 > YT) YT = y1;
  }
  if (pick.length < 12 || pick.length > 40) return 0;   // 形が変わっていたら触らない
  let cx = 0, cz = 0, m = 0; for (const v of pick) for (const i of v) { cx += P.getX(i); cz += P.getZ(i); m++; } cx /= m; cz /= m;
  const S = 1.6, FL = 0.032, D = (YT - 0.93) * S;
  for (const v of pick) for (const i of v) {
    const y2 = YT - (YT - P.getY(i)) * S, t = Math.min(1, Math.max(0, (YT - y2) / D)), dx = P.getX(i) - cx, dz = P.getZ(i) - cz, r = Math.hypot(dx, dz) || 1, o = FL * t * t;
    P.setXYZ(i, P.getX(i) + dx / r * o, y2, P.getZ(i) + dz / r * o);
  }
  P.needsUpdate = true; if (lg.attributes.normal) lg.attributes.normal.needsUpdate = true;
  // K742（12/06 iMac）：草摺の板が空を映す銀の金物に光り（図鑑の正面・昼）、胴と笠の黒漆（K742URU）と分かれて見えた。板の点に漆の印（0.48＝笠の地の塗り替えは掛けない）を付け、同じ塗りの膜へ。?k742kzu=0 で前
  if (K742URU && K742KZU) { let ks = lg.attributes.k2ks; if (!ks) { ks = new THREE.BufferAttribute(new Float32Array(n), 1); lg.setAttribute('k2ks', ks); } for (const v of pick) for (const i of v) ks.setX(i, 0.48); ks.needsUpdate = true; }
  return pick.length;
}
// K742③（12/06 iMac 見た目の係・kaito 11/29「頭が白く丸い・髷も鉢巻も無い」）：雑兵（鉢巻の兵）の頭は短く刈った黒い髪の殻だけで、
//   群れでも寄りでも黒い丸い帽子を被った頭に見えた（docs/evidence_now/k742_mage/ の左）。読み込みの時に、頭の頂（頭の骨だけの一番高い点）の上へ、
//   後ろの根元の結び（径 2.6cm）から前へ頭の丸みに沿って寝かせた髷（長さ 5.8cm・径 1.9→1.4cm）を足す。色は頭の頂の髪の絵（同じ uv）、頭の骨に重み 1。
//   描く回数は増えない（同じ形に足す・段0で約百の頂点）。?k742mage=0 で前
const K742MAGE = typeof location === 'undefined' || !/[?&]k742mage=0(&|$)/.test(location.search);
function k742Mage(lg, bones, lv) {
  const hi = bones.findIndex((b) => /Head$/.test(b.name)); if (hi < 0) return 0;
  const P = lg.attributes.position, SI = lg.attributes.skinIndex, SW = lg.attributes.skinWeight, I0 = lg.index && lg.index.array; if (!P || !SI || !SW || !I0) return 0;
  const n = P.count; let top = -1;
  for (let i = 0; i < n; i++) if (SI.getComponent(i, 0) === hi && SW.getComponent(i, 0) > 0.99 && (top < 0 || P.getY(i) > P.getY(top))) top = i;
  if (top < 0 || P.getY(top) < 1.7 || P.getY(top) > 2.1) return 0;   // 形が違えば触らない
  const tx = P.getX(top), ty = P.getY(top), tz = P.getZ(top), rs = lv >= 2 ? 4 : 6;
  const parts = [];
  const tube = new THREE.CylinderGeometry(0.0095, 0.007, 0.058, rs, 1); tube.rotateX(Math.PI / 2 - 0.3); tube.translate(0, 0.001, -0.01); parts.push(tube);   // 根元（後ろ・太い）から前（−z）へ頭の丸みに沿って寝かせ、先を下げて頭に着ける
  const knot = new THREE.SphereGeometry(0.013, rs, Math.max(3, rs - 2)); knot.scale(1.1, 0.75, 1); knot.translate(0, 0.0, 0.02); parts.push(knot);   // 後ろの根元の結び
  let m = 0; const gs = parts.map((g) => { const ng = g.index ? g.toNonIndexed() : g; ng.translate(tx, ty, tz); m += ng.attributes.position.count; return ng; });
  const tot = n + m, out = {};
  for (const k in lg.attributes) { const a = lg.attributes[k], sz = a.itemSize, arr = new a.array.constructor(tot * sz); arr.set(a.array.subarray(0, n * sz)); out[k] = { a, sz, arr }; }
  let o = n;
  for (const g of gs) { const gp = g.attributes.position, gn = g.attributes.normal, c = gp.count;
    for (let j = 0; j < c; j++, o++) for (const k in out) { const { a, sz, arr } = out[k], b = o * sz;
      if (k === 'position') { arr[b] = gp.getX(j); arr[b + 1] = gp.getY(j); arr[b + 2] = gp.getZ(j); }
      else if (k === 'normal') { arr[b] = gn.getX(j); arr[b + 1] = gn.getY(j); arr[b + 2] = gn.getZ(j); }
      else if (k === 'skinIndex') { arr[b] = hi; for (let q = 1; q < sz; q++) arr[b + q] = 0; }
      else if (k === 'skinWeight') { arr[b] = a.normalized && a.array instanceof Uint8Array ? 255 : a.normalized && a.array instanceof Uint16Array ? 65535 : 1; for (let q = 1; q < sz; q++) arr[b + q] = 0; }
      else if (k === 'k2ks') arr[b] = 0;
      else for (let q = 0; q < sz; q++) arr[b + q] = a.array[top * sz + q]; } }
  for (const k in out) { const { a, sz, arr } = out[k]; lg.setAttribute(k, new THREE.BufferAttribute(arr, sz, a.normalized)); }
  const I = new (tot > 65535 ? Uint32Array : I0.constructor)(I0.length + m); I.set(I0); for (let j = 0; j < m; j++) I[I0.length + j] = n + j;
  lg.setIndex(new THREE.BufferAttribute(I, 1));
  if (lg.groups && lg.groups.length) lg.groups[lg.groups.length - 1].count += m;
  return m;
}
// K742・K754（12/06 クラウド）：足軽三種の顔の彫り（眉の骨・目の窪み・鼻筋・頬骨・頬の下・顎先）は Blender の中で元の形を彫った k742bl_*（prototype/tools/k742_kao_bl.py）を読む。?k742bl=0 で前の形
const K742BL = typeof location === 'undefined' || !/[?&]k742bl=0(&|$)/.test(location.search);
// K742・K754（12/06 クラウド）：足軽三種の裁着袴の腿が皺の無い黒い風船の筒に見えた。Blender の中で袴の面の写しを細かく割って皺（腿の縦の襞・膝の上の溜まり・股の引き）を彫り、
//   元の形へ焼いた凹凸と陰の絵 k742hk_*_{nrm,orm}（prototype/tools/k742_hakama_bl.py・絵の大きさは同じ）を読む。?k742hk=0 で前
const K742HK = typeof location === 'undefined' || !/[?&]k742hk=0(&|$)/.test(location.search);
// K156（12/26 kaito2 毎時・kaito 11/3「首が無い」の残り）：雑兵（鉢巻）の首の裾の肌が裾広がりに開き、襟の上へ肌のぎざぎざの三角がはみ出ていた。Blender の中で首の裾を首の太さに納め、
//   縁を襟の内へ下ろした k742bl_zohyo（prototype/tools/k156_zohyo_kubi_bl.py・点の数と絵は同じ）を読む。?k156zk=0 で前の形
const K156ZK = typeof location === 'undefined' || !/[?&]k156zk=0(&|$)/.test(location.search);
const K1834KZ = typeof location === 'undefined' || !/[?&]k1834=0(&|$)/.test(location.search);
let K705N = null;   // 骨の名（loadGeo で読む。早合の重みを置く骨を名で探す）
async function loadGeo(bin, file) {
  // K1834・K1833（kaito 12/29「太ももが草摺を突き抜ける」）：草摺の板の重みを Blender で直した形（tools/k1834_kusazuri_bl.py・点と絵は同じ・重みの帳だけ）。?k1834=0 で前の形
  const bl = K742BL && /^kacchu2_ashigaru/.test(bin) || K156ZK && bin === 'kacchu2_zohyo';
  let buf = file ? await assetBytes(file) : null;   // K1836：本人だけの形（loadHonnin）は同じ通り道を別の入れ物から
  if (!buf && bl && K1834KZ) { try { buf = await assetBytes(bin.replace(/^kacchu2_/, 'k1834bl_')); } catch (e) { buf = null; } }
  if (!buf) buf = await assetBytes(bl ? bin.replace(/^kacchu2_/, 'k742bl_') : bin);
  const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
  const g = await new GLTFLoader().parseAsync(ab, '');
  const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
  ms.sort((a, b) => (a.name < b.name ? -1 : 1));
  if (ms.length < (file ? 2 : 3)) throw new Error('具足の形が足りない ' + bin);
  if (K1858M && /^kacchu2_ashigaru/.test(bin)) K705N = ms[0].skeleton.bones.map((b) => b.name);
  return ms.map((m, i) => {
    const lg = m.geometry;
    lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
    lg.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
    lg.userData.k705 = i; lg.userData.k2 = i;
    if (K744HACHI && bin === 'kacchu2_zohyo' && !file) hachiFit(lg);
    if (K742KASA && /^kacchu2_ashigaru/.test(bin)) lg.userData.k742kasa = k742Kasa(lg, m.skeleton.bones);
    if (K742HAKA && /^kacchu2_ashigaru/.test(bin)) lg.userData.k742haka = k742Haka(lg, m.skeleton.bones);
    else if (K742HAKA && K742HKZ && /^kacchu2_zohyo/.test(bin)) lg.userData.k742haka = k742Haka(lg, m.skeleton.bones, true);   // K742 雑兵の腿も袴に
    if (K742KZ && /^kacchu2_(ashigaru|zohyo)/.test(bin)) lg.userData.k742kz = k742Kusa(lg, m.skeleton.bones);   // K742 草摺を腿の半ばまで
    if (K742SODE && /^kacchu2_(ashigaru|zohyo)/.test(bin)) lg.userData.k742sode = k742Sode(lg, m.skeleton);   // K742 小袖の袖のゆるみ
    if (K742RING && /^kacchu2_zohyo/.test(bin)) lg.userData.k742ring = k742Ring(lg);   // K742 首の周りの輪が肌の破れに見える
    if (K742KATA && /^kacchu2_ashigaru/.test(bin)) lg.userData.k742kata = k742Kata(lg, m.skeleton);   // K742 肩の札を腕に沿わせる
    if (K742KUBI2 && /^kacchu2_(ashigaru|zohyo)/.test(bin) && !(K156ZK && bin === 'kacchu2_zohyo')) lg.userData.k742kubiW = k742KubiW(lg, m.skeleton);   // K742 首の脇の肌の切れ端
    if (K742WATA && /^kacchu2_zohyo/.test(bin)) lg.userData.k742wata = k742Wata(lg, m.skeleton.bones);   // K742 雑兵の肩上の帯を肩に寝かせる
    if (K742DORAN && bin === 'kacchu2_ashigaru_teppo') lg.userData.k742doran = k742Doran(lg, m.skeleton.bones);   // K742 鉄砲足軽の胴乱を腰へ寄せる
    if (K742TOU && (/^kacchu2_ashigaru/.test(bin) || K742TOUZ && /^kacchu2_zohyo/.test(bin))) lg.userData.k742tou = k742Katana(lg, m.skeleton.bones, i);
    if (K742MAGE && bin === 'kacchu2_zohyo') lg.userData.k742mage = k742Mage(lg, m.skeleton.bones, i);   // K742③ 雑兵の髷（打刀の後・頂点を足す）   // K742 腰の打刀（最後に足す：上の直しは頂点の数を変えない）
    return lg;
  });
}
// K744（12/05 クラウドす・朝の表「顔と肌が平たい」の続き）：雑兵の鉢巻が頭から 1.4cm 浮いて（横：髪 0.085 に布 0.099・前：額 0.113 に布 0.128）、
//   額の上に厚い生成りの輪（笠の縁）を載せたように見えた。布は頭に締めて巻く物なので、読み込みの時に布の頂点を、同じ向き・同じ高さの頭（肌と髪）の面の 3mm 外へ寄せる。
//   布の真ん中の二段は 3mm だけ膨らませて厚みを残す。結び目と垂れ（後ろ・v<0.05）は触らない。?k744hachi=0 で前
const K744HACHI = typeof location === 'undefined' || !/[?&]k744hachi=0(&|$)/.test(location.search);
function hachiFit(lg) {
  const P = lg.attributes.position, U = lg.attributes.uv; if (!P || !U) return;
  const CZ = -0.07, band = [], head = [];
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i); if (y < 1.84 || y > 1.94) continue;
    const u = U.getX(i), v = U.getY(i);
    if (u >= 0.37 && u <= 0.67 && v >= 0.715 && v <= 0.74) band.push(i);
    else if (v > 0.06) head.push(i);
  }
  if (band.length < 8 || head.length < 30) return;
  const hy = head.map((i) => P.getY(i)), ha = head.map((i) => Math.atan2(P.getX(i), P.getZ(i) - CZ)), hr = head.map((i) => Math.hypot(P.getX(i), P.getZ(i) - CZ));
  let y0 = 9, y1 = -9; for (const i of band) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ym = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  for (const i of band) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i) - CZ, a = Math.atan2(x, z), r = Math.hypot(x, z);
    let rh = 0;
    for (let k = 0; k < head.length; k++) {
      if (Math.abs(hy[k] - y) > 0.014) continue;
      let d = Math.abs(ha[k] - a); if (d > Math.PI) d = 2 * Math.PI - d;
      if (d < 0.22 && hr[k] > rh) rh = hr[k];
    }
    if (!rh || rh >= r) continue;
    const t = (rh + 0.003 + (Math.abs(y - ym) < hh * 0.6 ? 0.003 : 0)) / r;
    if (t >= 1) continue;
    P.setX(i, x * t); P.setZ(i, z * t + CZ);
  }
  P.needsUpdate = true;
}
// K742（12/05 クラウドす）：足軽・雑兵の耳が後ろの寄りで黒い切り抜きの穴に見えた（図鑑 nana の顔の寄り・docs/status/k742/mimi_1205_mae_ato.jpg）。
//   元＝髪の殻（絵の黒い島）が耳と同じ位置に耳の形のまま重なり（同じ座標の点が肌の島と髪の島の二つ）、黒が耳を塗っていた。
//   読み込みの時に、耳の箱（横 7cm より外・鼻の高さの −1.8〜+6.3cm・頭の芯の前後）にある髪の殻の点（絵が黒い）だけを、横 7cm より外の分の半分を内へ折り返して頭の中へ沈める。
//   肌の耳と頭の横の髪は触らない（耳の髪の塗りは k705_kao.js の K742MIMI）。?k742mimi=0 で前
const K742MIMI = typeof location === 'undefined' || !/[?&]k742mimi=0(&|$)/.test(location.search);
function k742Mimi(lg, px) {
  const P = lg.attributes.position, U = lg.attributes.uv; if (!P || !U) return 0;
  let n = 0;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x);
    if (ax <= 0.07 || ax > 0.112 || y < 1.785 || y > 1.866 || z < -0.1 || z > -0.02) continue;   // 耳の外の端は 10.4cm（笠の縁は 17cm より外なので入らない）
    const uu = U.getX(i), vv = U.getY(i); if (uu < 0 || uu > 1 || vv < 0 || vv > 1) continue;
    const o = (Math.min(255, Math.floor(vv * 256)) * 256 + Math.min(255, Math.floor(uu * 256))) * 4;
    if (px[o] + px[o + 1] + px[o + 2] > 60) continue;   // 肌（耳）と鉢巻は触らない
    P.setX(i, Math.sign(x) * (0.07 - (ax - 0.07) * 0.5)); n++;
  }
  if (n) P.needsUpdate = true;
  return n;
}
let loading = null;
export function retryK2() { if (K2.ready || !K2.err) return null; K2.err = null; loading = null; return loadK2(); }   // 前に読み損ねた具足を、戦の支度の始めに読み直す（k705_bushou.js の retryK705）
export function loadK2() {
  if (loading) return loading;
  loading = (async () => {
    K2.lod = await loadGeo('kacchu2');
    const sm = MEM_TIGHT ? 1024 : 0, k5 = K5_ON || K7_ON;
    const [col, nrm, orm, msk] = await Promise.all([tex(k5 ? 'kacchu5_col' : 'kacchu2_col', true, sm), tex(k5 ? 'kacchu5_nrm' : 'kacchu2_nrm', false, sm), tex('kacchu2_orm', false, 1024), tex('kacchu2_msk', false, 1024)]);
    K2.tex = { col, nrm, orm, msk };
    if (K6_ON) { const [c6, n6] = await Promise.all([tex('kacchu6_col', true, sm), tex('kacchu6_nrm', false, sm)]); K2.tex6 = { col: c6, nrm: n6, orm, msk }; }
    if (K7_ON) {
      K2.v = {};
      for (const n of K7_KINDS) {
        try {
          const b = 'kacchu2_' + n;
          const hk = K742HK && /^ashigaru/.test(n) ? 'k742hk_' + n : b;   // K742 袴の皺（Blender の焼き）
          const s2 = MEM_TIGHT ? 512 : 1024;
          const cb = K1834KZ && !/[?&]k1836e=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search) && n === 'zohyo' ? 'k1834_zohyo' : b;   // K1834・K1836：雑兵の絵（首の肌・破れた短い袖・継ぎと泥。tools/k1834_zohyo_e.py）。?k1834=0・?k1836e=0 で前の絵
          const [lod, c, nr, o, mk, pc, pm, po] = await Promise.all([loadGeo(b), tex(cb + '_col', true, sm), tex(hk + '_nrm', false, s2), tex(hk + '_orm', false, s2), tex(cb + '_msk', false, s2), pix(cb + '_col'), pix(cb + '_msk'), A5_ORM ? pix(b + '_orm').then(ormPack) : null]);
          const v = K2.v[n] = { lod, tex: { col: c, nrm: nr, orm: o, msk: mk }, px: pc, pm, po };
          if (K1858M && n === (MEM_TIGHT ? 'ashigaru' : 'ashigaru_teppo')) v.lodT = lod.map((lg, i) => hayago(lg, i, K705N, MEM_TIGHT ? [0.086, 0.04] : [0.142, 0.042]));   // K1858：鉄砲足軽だけの形（早合を足した写し）
          if (K742MIMI && n !== 'busho' && n !== 'taisho' && lod && pc) v.k742mimi = lod.map((lg) => k742Mimi(lg, pc));   // K742 耳に重なる黒い髪の殻を頭の内へ
          if (K1219VB) { await kPause(); v.pxB = k1219Blur(pc); await kPause(); v.pmB = k1219Blur(pm); await kPause(); }   // K705 束の頂点の色を均した絵から（上の k1219Blur）
          // 12/05 F20（重い五戦の続き）：顔の場所の表（k705_kao.js の vatSkin・k7Info）は段 0・1 の位置と絵の座標を CPU で読む。手放すと遠くの兵の束を
          //   支度する時に GPU から読み戻して描き終わりを待っていた（三方ヶ原で二回 194KB・15ms）。その二つだけ CPU の配列を持ったまま（main.js の keepCpu・一つの種類で約200KB）。?apx の k7nokeep で前の通り
          if (!(typeof window !== 'undefined' && window.__apx?.k7nokeep)) for (const g of [lod && lod[0], lod && lod[1]]) for (const a of [g?.attributes?.position, g?.attributes?.uv]) if (a) a.keepCpu = true;
          if (n === 'busho') {   // 陣羽織（u が 1 より上の三角）を着ない武将の段
            v.lodN = lod.map((lg) => { const I = lg.index.array, U = lg.attributes.uv, keep = []; for (let t = 0; t < I.length; t += 3) if (U.getX(I[t]) < 1) keep.push(I[t], I[t + 1], I[t + 2]);
              const g = new THREE.BufferGeometry(); for (const k in lg.attributes) g.setAttribute(k, lg.attributes[k]); g.setIndex(new THREE.BufferAttribute((lg.index.array.constructor === Uint32Array ? Uint32Array : Uint16Array).from(keep), 1));
              g.boundingSphere = lg.boundingSphere; g.boundingBox = lg.boundingBox; g.userData.k705 = lg.userData.k705; g.userData.k2 = lg.userData.k2; return g; });
          }
        } catch (e) { console.warn('具足（' + n + '）を読めませんでした', e); }
      }
    }
    K2.ready = true;
  })().catch((e) => { K2.err = String(e && e.stack || e).slice(0, 300); console.warn('具足（kacchu2）を読めませんでした', e); });
  return loading;
}
// K1836（12/29 親の決め「本人だけの形」）：本人が雑兵の時だけ読む形（tools/k1836_honnin_bl.py＝鉢巻を頭の内へ・袴をふくらませ膝下で絞る。点の数・絵は雑兵と同じ）。
//   他の位・他の兵は読まない（+0）。読めたら cb(lod)。?k1836h=0 で切
// K1849（aimi 12/29「侍大将これ使って」）：侍大将の本人の描き方。絵は織り柄 512px 一枚だけ足す（tools/k1849_e.py）。
//   陣羽織の形は絵の座標に 回り s（u 1.01〜1.355）と高さ t（v 0.65〜0.782）を持つ（tools/k1849_samurai_bl.py）
let k49T = null;
const k49Tex = () => { if (!k49T) { k49T = new THREE.TextureLoader().load(new URL('../assets/home/k1849_nishiki.webp', import.meta.url).href); k49T.wrapS = k49T.wrapT = THREE.RepeatWrapping; k49T.anisotropy = 4; } return k49T; };
const K49_F = `
        if (vMapUv.x > 1.0) {   // 錦の陣羽織：暗い金茶の地に金の唐草・赤茶の縁
          vec2 st = vec2((vMapUv.x - 1.01) / 0.300, (vMapUv.y - 0.65) / 0.132); vec3 nk = texture2D(uK49, vec2(st.x * 9.0, st.y * 6.3), -0.6).rgb; nk.r = smoothstep(0.12, 0.46, nk.r);   // 柄は前も後ろも一つ 17cm
          c = uK2Haori * (0.35 + 0.9 * nk.g); c = mix(c, uK2Lace * (0.80 + 0.5 * nk.b), nk.r * mix(0.68, 0.34, smoothstep(2.2, 4.5, length(vViewPosition))));   /* 離れるほど柄を地へ沈める（後ろからの遊びの画面で網目に見えた） */ k49Nui = nk.r; k49Mae = 1.0 - smoothstep(-0.12, 0.02, vK2P.z);
          float aki = 0.098 + 0.055 * (1.0 - smoothstep(0.678, 1.15, vK2P.y));   // 前の開きの幅（形の数）
          float fuchi = vK2P.z < -0.10 ? 1.0 - smoothstep(0.026, 0.030, abs(vK2P.x) - aki) : 0.0;
          fuchi = max(fuchi, 1.0 - smoothstep(0.022, 0.026, vK2P.y - 0.678)); fuchi = max(fuchi, smoothstep(0.268, 0.272, abs(vK2P.x)) * step(1.46, vK2P.y));
          c = mix(c, vec3(0.040, 0.014, 0.009) * (0.7 + 0.6 * nk.g), fuchi); k49Nui *= 1.0 - fuchi;
        } else {
          if (mk.g > 0.02) {   // 小札：黒漆の札に金の札頭が並ぶ（前は面ごと金茶で黄が勝った）
            vec2 q = vMapUv * vec2(160.0, 92.0), fq = abs(fract(q) - 0.5), aw = max(fwidth(q), vec2(1e-3)); float far = smoothstep(0.35, 0.9, max(aw.x, aw.y));
            float kin = (1.0 - smoothstep(0.30 - aw.x, 0.30 + aw.x, fq.x)) * (1.0 - smoothstep(0.24 - aw.y, 0.24 + aw.y, fq.y)); kin = mix(kin, 0.29, far);
            c = mix(c, mix(uK2Lac * 1.3 + vec3(0.004), uK2Lace * 1.25 * clamp(l / uK2Ref.y, 0.6, 1.4), kin), mk.g);
          }
          if (mk.r > 0.4 && mk.g < 0.3 && vK2P.y > 0.58 && vK2P.y < 0.97 && abs(vK2P.x) < 0.40) {   // 腿の板：無地の漆が空を映して灰色に見えた → 胴と同じ黒漆に金の札頭
            vec2 q = vec2(atan(vK2P.z + 0.03, abs(vK2P.x) - 0.12) * 7.5, vK2P.y * 46.0), fq = abs(fract(q) - 0.5), aw = max(fwidth(q), vec2(1e-3)); aw.x = min(aw.x, 0.5); float far = smoothstep(0.35, 0.9, max(aw.x, aw.y));
            float kin = (1.0 - smoothstep(0.30 - aw.x, 0.30 + aw.x, fq.x)) * (1.0 - smoothstep(0.24 - aw.y, 0.24 + aw.y, fq.y)); kin = mix(kin, 0.29, far);
            c = mix(uK2Lac * 1.3 + vec3(0.004), uK2Lace * 1.1, kin); k49Ita = 1.0;
          }
          if (vK2P.y < 0.60) { float shiro = smoothstep(0.07, 0.16, dot(c, vec3(0.3333))) * (1.0 - mk.b); c = mix(c, vec3(0.030, 0.017, 0.011), shiro); }   // 膝と脛の白い縁・紐 → 黒に近い焦げ茶
          if (mk.b > 0.4 && vK2P.y > 0.44 && vK2P.y < 1.0 && abs(vK2P.x) < 0.36) {   // 茶の袴：鎖の絵を消した木綿・縦の襞
            k49Hak = 1.0; float an = atan(vK2P.z + 0.03, abs(vK2P.x) - 0.12), pl = sin(an * 7.0 + 0.9 * sin(an * 2.0 + vK2P.y * 5.0));
            c = mix(c, uK2Cloth * (0.92 + 0.16 * k2n(vMapUv * 300.0)) * (1.0 - 0.32 * smoothstep(0.35, 1.0, pl)) * (0.62 + 0.38 * smoothstep(0.47, 0.58, vK2P.y)), mk.b);
          }
        }`;
export const K1836H = K1834KZ && !/[?&]k1836h=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search);
export function loadHonnin(n, cb) {
  const v = K1836H && K2.v && K2.v[n]; if (!v || n !== 'zohyo' && n !== 'busho') return;
  if (v.lodH) { cb(v.lodH); return; }
  (v.lodHp = v.lodHp || loadGeo('kacchu2_' + n, (n === 'busho' ? 'k1849h_' : 'k1836h_') + n).then((l) => (v.lodH = n === 'busho' ? [l[0], l[1], v.lod[2]] : l)).catch((e) => { console.warn('本人の形を読めませんでした', e); return null; })).then((l) => { if (l) cb(l); });
}
// sp.k7（kacchu7 の種類）の形。無ければ侍の形
export function k2Lods(sp) { const v = sp && sp.k7 && K2.v && K2.v[sp.k7]; if (v && sp.teppo && v.lodT) return v.lodT; /* K1858 早合 */ return v ? (v.lodN && !sp.haori ? v.lodN : v.lod) : K2.lod; }
// 束ねて描く中景の兵（crowd_vat.js → k697_body.js k697VatGeo）用の入れ物：種類ごとの段と、頂点の色（絵の色に、漆・縅・布の色替えを掛けた物）
//   names・inv・bind は K705 の体の物（呼ぶ側が渡す）。spec(tint) は k705SamSpec
const VATK = {}, VC = [0, 0, 0];
// 12/23 F81（1.11 平たい顔・?f81kao=1）：束の顔の絵に、同じ種の法線と陰の絵を添える（crowd_vat.js が読む。絵の userData に入れると three の写しで絵ごと JSON にされるので外の表に）
export const F81AUX = new WeakMap();
import { f81On, f81Tick } from './f81_kao.js';   // 旗の無い道は前と同じ（表に何も入れない）
// 12/12 クラウドわ（重さ）：束の兵の家の色ごとの形（k697VatGeo）は一つ作るたびに頂点 3,000〜8,000 の色をここで数え、関ヶ原で 30秒に 41 回・一回 1.3〜12ms（新しい布の色の兵が出る度）。
//   画素は 0〜255 の整数なので、明るさへの直し（2.2 乗）を先に 256 の表にして引く（答えは同じ）・足軽かの見分けも家ごとに一度。?k1212vc=0 で前
const K1212VC = typeof location === 'undefined' || !/[?&]k1212vc=0(&|$)/.test(location.search);
const S2L = new Float64Array(256); for (let i = 0; i < 256; i++) S2L[i] = Math.pow(i / 255, 2.2);
const s2l = K1212VC ? (x) => S2L[x] : (x) => Math.pow(x / 255, 2.2);
export function k2VatK(kind, K705, spec) {
  const v = K2.v && K2.v[kind]; if (!v || !v.px || !K705.ready) return null;
  if (VATK[kind]) return VATK[kind];
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, cl = (x, a, b) => Math.min(b, Math.max(a, x));
  const PX = K1219VB && v.pxB || v.px, PM = v.pm ? K1219VB && v.pmB || v.pm : null;
  const SP = new Map(), C = new THREE.Color(), uruK = URU_K.test(kind);
  return (VATK[kind] = { ready: true, vkey: kind, names: K705.names, inv: K705.inv, bind: K705.bind, vatLod: [v.lod[0], v.lod[1]],
    // 束07（12/18）：束の兵の顔の升（絵の座標の箱）と、その絵（近い人の材質と同じ T.col）。k705_kao.js の頭の島から
    faceTex: v.tex && v.tex.col && (f81Tick() && F81AUX.set(v.tex.col, { n: v.tex.nrm, o: v.tex.orm, zo: kind === 'zohyo' }), v.tex.col), faceBox: () => (K2.vatFace && v.tex && v.tex.col ? K2.vatFace(kind) : null),
    // 1/01 一コマの山（k697_body.js k697VatGeo）：その頂点の色が家の色（T）に依らないか＝塗り分けのマスクが 0・笠の殻でない・足軽の袴の升でない。依らない頂点は形ごとに一度だけ計算する
    vatFix(u, w, ks = 0) {
      if (ks > 0.5) return false;
      const x = Math.min(255, Math.max(0, Math.floor((u - Math.floor(u)) * 256))), y = Math.min(255, Math.max(0, Math.floor((w - Math.floor(w)) * 256))), o = (y * 256 + x) * 4;
      return !PM || !PM[o] && !PM[o + 1] && !PM[o + 2] && !(kind === 'ashigaru' && x < 69 && y > 66 && y < 115);
    },
    vatCol(u, w, T, out, ks = 0) {
      const x = Math.min(255, Math.max(0, Math.floor((u - Math.floor(u)) * 256))), y = Math.min(255, Math.max(0, Math.floor((w - Math.floor(w)) * 256))), o = (y * 256 + x) * 4;
      let r = s2l(PX[o]), g = s2l(PX[o + 1]), b = s2l(PX[o + 2]);
      if (PM) {
        let sp = SP.get(T); if (!sp) { const q = spec(T); sp = { lac: C.set(q.lac).toArray(), lace: C.set(q.lace).toArray(), cloth: C.set(q.cloth).toArray() }; SP.set(T, sp); }
        const l = lum(r, g, b), mr = PM[o] / 255, mg = PM[o + 1] / 255, mb = PM[o + 2] / 255;
        const kr = cl(l / 0.0058, 0.35, 3.2), kg = cl(l / 0.075, 0.35, 1.8), kb = cl(l / 0.055, 0.4, 1.7);
        r += ((sp.lac[0] + 0.02) * kr - r) * mr; g += ((sp.lac[1] + 0.02) * kr - g) * mr; b += ((sp.lac[2] + 0.02) * kr - b) * mr;
        r += ((sp.lace[0] * 1.25 + 0.01) * kg - r) * mg; g += ((sp.lace[1] * 1.25 + 0.01) * kg - g) * mg; b += ((sp.lace[2] * 1.25 + 0.01) * kg - b) * mg;
        r += (sp.cloth[0] * kb - r) * mb; g += (sp.cloth[1] * kb - g) * mb; b += (sp.cloth[2] * kb - b) * mb;
        if (K705_HAK && kind === 'ashigaru' && x < 69 && y > 66 && y < 115 && mr < 0.25 && mg < 0.25 && mb < 0.25 && r > b * 1.3) { const kh = 0.8 * cl(l / 0.025, 0.4, 1.7); r = sp.cloth[0] * kh; g = sp.cloth[1] * kh; b = sp.cloth[2] * kh; }   // K705① 足軽の裁着袴（近い人と同じ）
      }
      if (K742SIRO && SIRO_U[kind] && (y < 23 && x > SIRO_U[kind][0] * 256 && x < SIRO_U[kind][1] * 256 || K742OBI && y > 111 && y < 123 && x < 114) && (!v.pm || v.pm[o] < 64 && v.pm[o + 1] < 64 && v.pm[o + 2] < 64)) { const l2 = lum(r, g, b), mx = Math.max(r, g, b); if (l2 > 0.18 && mx - Math.min(r, g, b) < 0.35 * mx) { const k = cl(l2 / 0.45, 0.7, 1.15); r = 0.135 * k; g = 0.11 * k; b = 0.078 * k; } }   // K742② 束の兵も袖印・手拭いの晒しを煤けた生成りへ（近い人と同じ）
      // youken A5（12/03 クラウド Sanae・kaito「遠くでは黒い兵なのに近づくと見た目が変わる」）：近い人の材質（k2Material）は ORM の鉄（B）と陰（R）で
      //   陣笠・籠手の鉄を照りの鉄に、窪みを暗く描くが、束の頂点の色は絵の色のまま＝鉄の陣笠が明るい灰茶の笠に見え、近づくと黒い鉄の笠に替わった。
      //   束でも陰を掛け、鉄の所は束の鉄の材質（mk 3）で描く。?a5=0 で前
      if (K2.vatSkin) { VC[0] = r; VC[1] = g; VC[2] = b; K2.vatSkin(kind, v, o, VC); r = VC[0]; g = VC[1]; b = VC[2]; }   // 1.11 平たい顔（12/04 F13）：束の兵の顔も日焼けの肌・髪・眉の帯へ（k705_kao.js）
      // K153（12/06 iMac 武将3D・40m で束に替わると陣笠が灰白に跳ぶ）：近い人の材質（k2Material の K742 黒漆・uK2Uru＝足軽と雑兵）と同じ決めを束の頂点にも掛ける。
      //   笠の殻（k2ks）は家の漆の色＋0.008、漆の升（マスクの赤）と鉄の升（ORM の青）は ×0.38 の塗りの膜（金物でなく照る漆）。数は近い人の材質のまま。?k153k2=0 で前
      if (K153K2 && (K1212VC ? uruK : URU_K.test(kind)) && v.po) {
        const q0 = v.po[o >> 2], iron = (q0 & 3) === 2, mr0 = v.pm ? v.pm[o] / 255 : 0, t = Math.min(1, Math.max(0, (mr0 - 0.4) / 0.4)), lq = Math.max(t * t * (3 - 2 * t), iron ? 1 : 0);
        if (ks > 0.5 && SP.get(T)) { const L = SP.get(T).lac; r = L[0] + 0.008; g = L[1] + 0.008; b = L[2] + 0.008; }
        else if (lq > 0) { const f = 1 - 0.62 * lq; r *= f; g *= f; b *= f; }
        if (ks > 0.5 || lq > 0.5) { const ao = 0.35 + 0.65 * (q0 >> 2) / 63; out[0] = r * ao; out[1] = g * ao; out[2] = b * ao; return 1; }   // 照る漆（鉄の束の材質にしない）
      }
      if (v.po) { const q = v.po[o >> 2], ao = 0.35 + 0.65 * (q >> 2) / 63; r *= ao; g *= ao; b *= ao; out[0] = r; out[1] = g; out[2] = b; const k = q & 3; return k === 2 ? 3 : k === 1 && v.pm && v.pm[o] > 128 ? 1 : 0; }   // 鉄＝束の鉄（3）・照る漆（マスクの R・粗さが低い）＝束の漆（1）・ほか＝布
      out[0] = r; out[1] = g; out[2] = b; return 0;
    } });
}
const K5_REF = [0.19, 0.075, 0.055];   // kacchu5 の漆・縅・布の明るさの物差し（kacchu5_build.py が出す数）
const MATS = new Map();
// sp：k705_bushou.js の k705Spec・k705SamSpec（lac 漆・lace 縅・cloth 布）
export function k2Material(sp) {
  const k6 = K6_ON && !!sp.kiba && !!K2.tex6, v7 = sp.k7 && K2.v && K2.v[sp.k7];
  // 12/04 クラウドさ（1.11『武将の見た目（騎馬武者と分ける）』）：名の無い騎馬武者（sp.kiba）の兜の金の前立を黒漆の練革に。金の立物は名のある武将の印（設楽原で名の無い赤備え61騎が金の立物・名のある武将は立物無しで、見分けが付かなかった）。?k1204rider=0 で前
  const kin = K1204_RIDER && !!sp.kiba && !v7;
  const key = [sp.lac, sp.lace, sp.cloth, k6 ? 6 : 0, v7 ? sp.k7 : '', sp.haori || 0, kin ? 'k' : '', K742SIRO ? 's' : '', sp.kao ? sp.kao.join(',') : '', sp.hada ? sp.hada.join(',') : '', sp.k49 ? 'k49' : ''].join('|');
  // K705①（12/04 iMac 足軽の服の係）：槍足軽の形（kacchu2_ashigaru）は裁着袴の絵がマスクの外（茶の焼き込みのまま）で、家の布の色が袖にしか乗らなかった。袴の升（u＜0.27・0.26＜v＜0.45 の茶）も布として家の色へ（小袖より暗く）。?k705ashi=0 で前
  const hak = K705_HAK && sp.k7 === 'ashigaru';
  // K742②（12/04 クラウドさ）：足袋は今の足軽（kacchu7）では草鞋の茶で白く浮かない（docs/status/k742/siro_1204_mae_ato.jpg）。白く浮いて見えたのは肩の袖印と首の後ろの手拭い＝
  //   晒しの白の箱が黒漆と茶の中で一番明るく、群れの中で紙の札のように浮いた（手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png に白い四角は無い）。
  //   絵の上の段（u 0.29〜0.52・v＜0.09＝袖印・手拭いの升）の明るく彩の無い布だけ、汗と土で煤けた生成りへ沈める（形・絵は変えない）。?k742siro=0 で前
  //   12/04 クラウドす：PC の弓・鉄砲足軽の形（kacchu2_ashigaru_yumi・_teppo）は絵の並びが違い、晒しの箱が u 0.35〜0.63 にあって白のままだった。種類ごとの幅（SIRO_U）で同じく沈める
  const siro = K742SIRO && SIRO_U[sp.k7];
  let m = MATS.get(key); if (m) return m;
  const T = v7 ? v7.tex : k6 ? K2.tex6 : K2.tex;
  m = new THREE.MeshStandardMaterial({ map: T.col, normalMap: T.nrm, aoMap: T.orm, roughnessMap: T.orm, metalnessMap: T.orm, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  m.normalScale.set(1.3, 1.3); m.aoMapIntensity = 1; m.envMapIntensity = B1_ON ? 1.25 : 2.2;   // 黒漆は空の映り込みで板の形が読める（B1：映り込みは控えめに・半艶）
  // 色替えの効き（漆・縅・布）と、明るさの物差し。kacchu5 は焼き写した手本の色を残す
  const lc = new THREE.Color(sp.lac), lh = lc.getHSL({}), red = lh.s > 0.45 && (lh.h < 0.05 || lh.h > 0.95) && lh.l > 0.03;
  const k5 = (K5_ON || K7_ON) && !v7;
  const amt = k6 ? new THREE.Vector3(0, 0, 1) : !k5 || K5_TINT ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(red ? 1 : 0, 0, 1);   // kacchu6 は手本の朽葉の具足の色のまま（布だけ人ごと）
  const ref = k5 && !k6 ? new THREE.Vector3(K5_REF[0], K5_REF[1], K5_REF[2]) : new THREE.Vector3(0.0058, 0.075, 0.055);
  const U = { uK2Haori: { value: new THREE.Color(sp.haori || 0x3a3028) }, uK2Amt: { value: amt }, uK2Ref: { value: ref }, uK2Msk: { value: T.msk }, uK2Lac: { value: new THREE.Color(sp.lac) }, uK2Lace: { value: new THREE.Color(sp.lace) }, uK2Cloth: { value: new THREE.Color(sp.cloth) }, uK2Hada: { value: new THREE.Vector3(...(sp.hada || [0.84, 0.70, 0.57])) },   /* K1836：肌の焼け具合（既定＝外で戦う男の日焼け。本人の雑兵だけ明るく） */ uK2Kin: { value: kin ? 1 : 0 }, uK2Hak: { value: hak ? 1 : 0 }, uK2HakA: { value: K742HAKA && (/^ashigaru/.test(sp.k7 || '') || K742HKZ && sp.k7 === 'zohyo') ? 1 : 0 }, uK2Sun: { value: K742SUNE && /^(ashigaru|zohyo)/.test(sp.k7 || '') ? 1 : 0 }, uK2Uru: { value: K742URU && (/^(ashigaru|zohyo)/.test(sp.k7 || '') || K1214TAISHO && sp.k7 === 'taisho') ? 1 : 0 }, uK2Obz: { value: K742OBZ && sp.k7 === 'zohyo' ? 1 : 0 }, uK2Obt: { value: K742OBT && sp.k7 === 'taisho' ? 1 : 0 }, uK2HC: { value: K742HC }, uK2Siro: { value: siro ? new THREE.Vector3(1, siro[0], siro[1]) : new THREE.Vector3() } };
  const kao = KAO1204 && !!v7 && sp.k7 === 'busho';
  const k49 = !!sp.k49 && sp.k7 === 'busho' && K2KAO && B1_ON; if (k49) U.uK49 = { value: k49Tex() };
  const yure = K739YURE && !!v7 && sp.k7 === 'busho' && !!sp.haori;
  if (kao) Object.assign(U, kaoBushoU(key, sp.kao));
  m.userData.k2U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    // youken A5（12/03 クラウド Sanae）：束の兵（crowd_vat・units_model の MAT）と骨の人のほかの材質（humans_materials・兜）は補光と縁の光（unitContour）を受けるのに、
    //   この新しい具足の体だけ受けず、近づいて骨の人に替わると同じ兵が一段暗い黒の塊に替わった（姉川・設楽原）。同じ補光を掛ける。?a5=0 で前
    if (A5_ORM) unitContour(sh);
    if (B1_ON) {   // youken B1：形の高さ（骨の前の立ち姿の y・足元 0〜頭 1.7m）を渡し、下ほど泥
      // 12/04 クラウドせ（1.11 一番「近づくと兵が消える」）：下の前立の直し（K1204_RIDER）も vK2Y を宣言して渡すので、ここでも宣言すると二重の宣言で
      //   描き方の組み立てが失敗し、新しい具足の体（騎馬武者・侍・武将）が全部描かれず、馬と槍と指物だけが残った。高さは下の一つ（骨の前の立ち姿の y）を使う
      sh.fragmentShader = 'float k2h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat k2n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(k2h(i), k2h(i + vec2(1.0, 0.0)), f.x), mix(k2h(i + vec2(0.0, 1.0)), k2h(i + vec2(1.0, 1.0)), f.x), f.y); }\n' + sh.fragmentShader;
    }
    // 絵の既定の色（黒漆・紅糸・鼠の布）の明るさを物差しに、板の照り・糸目・織り目の濃淡を残して色だけ替える
    sh.vertexShader = 'varying float vK2Y;\n' + (K2KAO ? 'varying vec3 vK2P;\n' : '') + (K742URU ? 'attribute float k2ks; varying float vK2Ks;\n' : '') + (K742SWR ? 'attribute vec2 k2sw; varying vec2 vK2Sw;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${K2KAO ? '\n      vK2P = position;' : ''}${K742URU ? '\n      vK2Ks = k2ks;' : ''}${K742SWR ? '\n      vK2Sw = k2sw;' : ''}
      #ifdef USE_SKINNING
        vK2Y = (bindMatrix * vec4(position, 1.0)).y;
      #else
        vK2Y = 0.0;
      #endif`);
    if (K2KAO) sh.fragmentShader = 'varying vec3 vK2P;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', K2KAO_AO + (k49 ? '\n      if (k49Hak > 0.5) reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, k2IdPre * 0.62);   // 焼いた陰が草摺の下で 0 に近く、ふくらんだ袴が真っ黒に抜けた\n      if (!gl_FrontFacing && vMapUv.x < 1.0 && vK2P.y < 1.0) { reflectedLight.indirectDiffuse *= 0.16; reflectedLight.directDiffuse *= 0.16; }   // 袴の裾の裏は暗い（共通の補光が暗い色を持ち上げ、膝の下で白い三日月に見えた）\n      reflectedLight.indirectDiffuse *= 1.0 + 0.15 * k49Mae;   // 前身頃は兜と腕の陰に入り、織り柄が沈んだ' : ''));
    sh.fragmentShader = (K742URU ? 'varying float vK2Ks;\n' : '') + (K742SWR ? 'varying vec2 vK2Sw;\n' : '') + (F76K2 ? 'vec3 f76Msk;   // 12/25 F76：同じ升の絵を一度だけ読んで使い回す\n' : '') + (k49 ? 'uniform sampler2D uK49; float k49Nui = 0.0, k49Hak = 0.0, k49Mae = 0.0, k49Ita = 0.0;\n' : '') + 'varying float vK2Y; uniform sampler2D uK2Msk; uniform vec3 uK2Lac, uK2Lace, uK2Cloth, uK2Amt, uK2Ref, uK2Haori, uK2Hada; uniform float uK2Kin, uK2Hak, uK2HakA, uK2Sun, uK2Obz, uK2Obt, uK2Uru; uniform vec2 uK2HC; uniform vec3 uK2Siro;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        ${F76K2 ? 'f76Msk = texture2D(uK2Msk, vMapUv).rgb; vec3 mk = f76Msk * uK2Amt;' : 'vec3 mk = texture2D(uK2Msk, vMapUv).rgb * uK2Amt;'}
        float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 c = diffuseColor.rgb;
        ${F76K2 ? 'vec3 mk0 = f76Msk;' : 'vec3 mk0 = texture2D(uK2Msk, vMapUv).rgb;'}
        if (uK2Kin > 0.5 && vK2Y > 1.66 && max(mk0.r, max(mk0.g, mk0.b)) < 0.3 && c.r > 0.08 && c.r > c.b * 1.8 && c.g > c.b * 1.2) c = vec3(0.018) * clamp(l / 0.25, 0.6, 2.4);   // 金の前立 → 黒漆
        c = mix(c, (uK2Lac + vec3(0.02)) * clamp(l / uK2Ref.x, 0.35, 3.2), mk.r);
        c = mix(c, (uK2Lace * 1.25 + vec3(0.01)) * clamp(l / uK2Ref.y, 0.35, 1.8), mk.g);
        c = mix(c, uK2Cloth * clamp(l / uK2Ref.z, 0.4, 1.7), mk.b);
        if (uK2Hak > 0.5 && vMapUv.x < 0.27 && vMapUv.y > 0.26 && vMapUv.y < 0.45 && max(mk0.r, max(mk0.g, mk0.b)) < 0.25 && c.r > c.b * 1.3) c = uK2Cloth * 0.8 * clamp(l / 0.025, 0.4, 1.7);   // 足軽の裁着袴
        if (uK2Siro.x > 0.5 && (vMapUv.y < 0.09 && vMapUv.x > uK2Siro.y && vMapUv.x < uK2Siro.z${K742OBI ? ' || vMapUv.y > 0.435 && vMapUv.y < 0.48 && vMapUv.x < 0.445' : ''}) && max(mk0.r, max(mk0.g, mk0.b)) < 0.25) { float mxs = max(c.r, max(c.g, c.b)), mns = min(c.r, min(c.g, c.b)); if (l > 0.18 && (mxs - mns) < 0.35 * mxs) c = vec3(0.135, 0.11, 0.078) * clamp(l / 0.45, 0.7, 1.15); }   // K742② 袖印・手拭いの晒し → 煤けた生成り
        ${K742OBZ && K2KAO ? 'if (uK2Obz > 0.5 && vK2P.y > 0.80 && vK2P.y < 1.40 && abs(vK2P.x) < 0.3 && max(mk0.r, max(mk0.g, mk0.b)) < 0.25) { float mxz = max(c.r, max(c.g, c.b)), mnz = min(c.r, min(c.g, c.b)); if (l > 0.18 && (mxz - mnz) < 0.35 * mxz) c = vec3(0.135, 0.11, 0.078) * clamp(l / 0.45, 0.7, 1.15); }   // K742 雑兵の腰の縄の帯：晒しの白 → 煤けた生成り' : ''}
        ${K742OBT && K2KAO ? 'if (uK2Obt > 0.5 && vK2P.y > 0.85 && vK2P.y < 1.30 && abs(vK2P.x) < 0.3 && max(mk0.r, max(mk0.g, mk0.b)) < 0.25) { float mxt = max(c.r, max(c.g, c.b)), mnt = min(c.r, min(c.g, c.b)); if (l > 0.18 && (mxt - mnt) < 0.35 * mxt) c = vec3(0.135, 0.11, 0.078) * clamp(l / 0.45, 0.7, 1.15); }   // K742 侍の上帯：晒しの白 → 煤けた生成り' : ''}
        ${K742DOZ && K2KAO ? 'if (uK2Obz > 0.5 && vK2P.y > 0.78 && vK2P.y < 1.56 && abs(vK2P.x) < (vK2P.y < 1.1 ? 0.32 : 0.24) && l > 0.14 && c.r > c.b * 1.3 && c.g > c.b * 1.1 && c.g > c.r * 0.66) c = vec3(0.042, 0.046, 0.072) * clamp(l / 0.45, 0.45, 1.6);   // K742④ 雑兵の胴の生成りの縅 → 紺の木綿糸' : ''}
        ${K742DOZ && K742HSH && K2KAO ? 'if (uK2Obz > 0.5 && vK2P.y > 0.78 && vK2P.y < 1.1 && abs(vK2P.x) < 0.32 && l > 0.02 && c.r > c.b * 1.3 && c.g <= c.r * 0.66 && c.b < c.g * 0.9 && !(vMapUv.x < 0.77 && vMapUv.y > 0.125 && vMapUv.y < 0.64 && !(vMapUv.y < 0.175 && (vMapUv.x > 0.335 && vMapUv.x < 0.47 || vMapUv.x > 0.575)))) { float qh = (c.r - c.g) / max(c.r, 1e-4); c = mix(vec3(0.042, 0.046, 0.072) * clamp(l / 0.45, 0.45, 1.6), vec3(0.2, 0.028, 0.026) * clamp(l / 0.12, 0.6, 1.3), smoothstep(0.8, 0.92, qh)); }   // K742 菱縫の板：桃色の混ざり → 紺・紅の×だけ深い紅（肌の升〔手・顔〕は絵の座標で外す）' : ''}
        ${K742SUNE && K2KAO ? 'if (uK2Sun > 0.5 && vK2P.y > 0.08 && vK2P.y < 0.56 && max(mk0.r, max(mk0.g, mk0.b)) < 0.25) { float mxu = max(c.r, max(c.g, c.b)), mnu = min(c.r, min(c.g, c.b)); if (l > 0.14 && (mxu - mnu) < 0.4 * mxu) c = vec3(0.05, 0.058, 0.082) * clamp(l / 0.4, 0.75, 1.25); }   // K742 脛当の緒：晒しの白 → 紺の木綿（足軽三種・12/05 雑兵も）' : ''}
        ${K742TABI && K2KAO ? 'if (uK2Sun > 0.5 && vK2P.y < 0.12 && vK2P.y > 0.024 && max(mk0.r, max(mk0.g, mk0.b)) < 0.25 && c.r > c.b * 1.15) { float ox = vK2P.z * 9.0 + abs(vK2P.x) * 3.0; float o = (1.0 - smoothstep(0.012, 0.02, abs(fract(ox) - 0.5) * 0.11)) * step(0.035, vK2P.y) * step(vK2P.y, 0.068); vec3 tb = vec3(0.034, 0.036, 0.05) * clamp(l / 0.3, 0.7, 1.35); c = mix(tb, c * 0.8, o * 0.85); }   // K742 草鞋の足：甲の茶 → 紺の足袋（藁の底と緒は残す）' : ''}
        ${K742HAKA && K2KAO ? `if (uK2HakA > 0.5 && vK2P.y > 0.56 && vK2P.y < 0.95 && abs(vK2P.x) < 0.3 && max(mk0.r, mk0.g) < 0.25) {   // K742 裁着袴の腿：縦の襞と膝の下の締めの寄り
          float hy = vK2P.y, an = atan(vK2P.z - uK2HC.y, abs(vK2P.x) - uK2HC.x);
          ${K742PLT ? `float pl = sin(an * 4.0 + 1.1 * sin(an * 2.0 + 1.7) + 0.8 * sin(hy * 6.0 + an * 1.3)), vly = smoothstep(0.45, 1.0, pl) * (0.55 + 0.45 * sin(hy * 4.0 + an * 3.0)), rdg = smoothstep(0.2, 0.9, -pl);   // K742PLT 襞は四〜五本の不揃いな大きなたるみ（縦縞の寝間着に見えない）
          float gath = (1.0 - smoothstep(0.58, 0.68, hy)) * (0.5 + 0.5 * sin(an * 7.0 + hy * 26.0)) * 0.6;` : `float pl = sin(an * 11.0 + 0.25 * sin(hy * 9.0 + an * 3.0)), vly = smoothstep(0.62, 1.0, pl), rdg = smoothstep(0.1, 0.8, -pl);
          float gath = (1.0 - smoothstep(0.58, 0.68, hy)) * (0.5 + 0.5 * sin(an * 17.0 + hy * 40.0));`}
          float w = smoothstep(0.56, 0.61, hy) * (1.0 - smoothstep(0.88, 0.95, hy)) * (1.0 - smoothstep(9.0, 22.0, length(vViewPosition)));
          c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.3 * w);   // 木綿の鈍い色（肌の赤みから離す）
          c *= (1.0 - w * (${K742PLT ? '0.2' : '0.4'} * vly + 0.2 * gath)) * (1.0 + w * ${K742PLT ? '0.05' : '0.08'} * rdg);
        }` : ''}
        ${K742SWR ? `if (vK2Sw.x > 0.5 && max(mk0.r, mk0.g) < 0.25) {   // K742SWR 筒袖の皺：肘の内の斜めの折れ・二の腕のたるみ・手甲の上の寄り
          float ss0 = vK2Sw.x - 1.0, sa = ${K2KAO ? 'atan(vK2P.z + 0.04, vK2P.y - 1.56)' : 'vK2Sw.y'};   // 向きは作りの姿勢（腕は横へ水平）の位置から（頂点の角は粗く、間で回りが割れる）
          float elb = exp(-pow((ss0 - 1.0) / 0.24, 2.0)) * (0.6 + 0.4 * abs(sin(sa)));
          float cr = smoothstep(0.5, 1.0, sin(ss0 * 30.0 + sa * 1.4 + 1.2 * sin(sa * 2.0 + ss0 * 5.0))) * elb;
          float sag = smoothstep(0.25, 1.0, sin(sa * 3.0 + 0.9 * sin(ss0 * 6.0) + ss0 * 2.2)) * (1.0 - smoothstep(1.5, 1.7, ss0));
          float gat = smoothstep(1.55, 1.72, ss0) * (1.0 - smoothstep(1.86, 1.95, ss0)) * smoothstep(0.35, 1.0, sin(ss0 * 46.0 + sa * 2.0));
          float rg = smoothstep(0.3, 0.9, -sin(sa * 3.0 + 0.9 * sin(ss0 * 6.0) + ss0 * 2.2)) * (1.0 - smoothstep(1.5, 1.7, ss0));
          float ws = 1.0 - smoothstep(9.0, 22.0, length(vViewPosition));
          c *= (1.0 - ws * min(0.65, 0.55 * cr + 0.42 * sag + 0.35 * gat)) * (1.0 + ws * 0.32 * rg);
        }` : ''}
        if (vMapUv.x > 1.0) c = uK2Haori * clamp(l / 0.2, 0.55, 1.5);   // 陣羽織：布の織り目の濃淡のまま武将の羽織の色へ
        ${K739ERI && K2KAO ? `if (vMapUv.x > 1.0) {   // K739 襟（前の開き x=±0.10 に沿う幅三cm・首の回り）と裾（y=0.80）の縁。地の明るい羽織は黒天鵞絨、暗い羽織は金茶の金襴
          float er = vK2P.z < -0.12 && vK2P.y < 1.58 ? 1.0 - smoothstep(0.026, 0.032, abs(vK2P.x) - 0.10) : 0.0;
          er = max(er, smoothstep(1.605, 1.615, vK2P.y));
          float su = 1.0 - smoothstep(0.018, 0.024, vK2P.y - 0.80);
          float hl = dot(uK2Haori, vec3(0.2126, 0.7152, 0.0722));
          vec3 ec = hl > 0.035 ? vec3(0.016, 0.014, 0.013) * clamp(l / 0.2, 0.7, 1.4) : vec3(0.2, 0.13, 0.045) * clamp(l / 0.2, 0.6, 1.5);
          c = mix(c, ec, max(er, su));
        }` : ''}
        ${k49 ? K49_F : ''}
        diffuseColor.rgb = c;
      }` + (K2KAO ? (kao ? '\n      float k2Eye = 0.0;   // 武将の形の顔は k1204_kao.js（F14）が描く。ここの日焼けと眉を重ねると二重になる' : K2KAO_F) : '') + (B1_ON ? `
      float k2Wear = k2n(vMapUv * 38.0) * 0.6 + k2n(vMapUv * 170.0) * 0.4;   // 擦れ・曇りのむら（板ごと・場所ごと）
      float k2Mud = (1.0 - smoothstep(0.08, 0.75, vK2Y)) * (0.55 + 0.45 * k2n(vMapUv * 60.0 + 3.1));   // 下ほど泥と土埃
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.085, 0.065), k2Mud * 0.32);
      diffuseColor.rgb *= 0.93 + 0.07 * k2Wear;` : '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (B1_ON ? `
      {
        ${F76K2 ? 'vec3 mk1 = f76Msk;' : 'vec3 mk1 = texture2D(uK2Msk, vMapUv).rgb;'}
        float rlo = max(mix(0.42, 0.85, max(mk1.g, mk1.b)), 0.5 * step(0.5, texture2D(metalnessMap, vMetalnessMapUv).b));   // 漆は半艶・鉄は黒錆で鈍い・糸と布は照らない
        roughnessFactor = max(roughnessFactor, rlo) + (k2Wear - 0.5) * 0.16 + k2Mud * 0.45;
        roughnessFactor = clamp(roughnessFactor, 0.0, 1.0);
      }` : '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (B1_ON && K742URU ? `
      if (uK2Uru > 0.5) {   // K742 黒漆：漆の升は金物でなく塗りの膜
        float lq = max(smoothstep(0.4, 0.8, ${F76K2 ? 'f76Msk.r' : 'texture2D(uK2Msk, vMapUv).r'} * uK2Amt.r), max(step(0.5, texture2D(metalnessMap, vMetalnessMapUv).b), step(${K742KZU ? '0.45' : '0.5'}, vK2Ks)));   // 漆の升と、鉄の升（足軽の胴・笠は鉄に黒漆を掛けた物）
        metalnessFactor = mix(metalnessFactor, 0.0, lq);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.38, lq * (1.0 - k2Mud * 0.6));
        roughnessFactor = mix(roughnessFactor, clamp(0.3 + (k2Wear - 0.5) * 0.22 + k2Mud * 0.5, 0.0, 1.0), lq);
        ${K742KZU ? 'if (abs(vK2Ks - 0.48) < 0.02) { roughnessFactor = max(roughnessFactor, 0.5); metalnessFactor = 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, (uK2Lac + vec3(0.004)) * 0.38 * (0.85 + 0.3 * k2Wear), 0.85); }   // K742 草摺：腰の下で擦れて曇った漆（空の照りの白い筋を消す）・地の色は胴と同じ黒漆へ寄せる（絵の糸と板の段は二割残す）' : ''}
        if (vK2Ks > 0.5) diffuseColor.rgb = (uK2Lac + vec3(0.008)) * (0.85 + 0.3 * k2Wear);   // 笠：絵の明るい鼠の地をやめ、胴と同じ黒漆の地へ
        if (vK2Ks > 1.5) {   // K742 打刀の柄：紺の柄巻の糸と、約2.8cm おきに覗く鮫皮の生成りの菱（艶なし）
          float tk = abs(fract((vK2Ks - 2.0) * 9.0) - 0.5);
          diffuseColor.rgb = mix(vec3(0.03, 0.033, 0.05) * (0.85 + 0.3 * k2Wear), vec3(0.3, 0.27, 0.22) * (1.0 - k2Mud * 0.5), smoothstep(0.2, 0.06, tk) * 0.4);
          roughnessFactor = 0.82;
        }
      }` : ''));
    if (yure) { sh.uniforms.uK2T = K2_T; sh.vertexShader = 'uniform float uK2T;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + K739YURE_V); }
    if (k49) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      if (vMapUv.x > 1.0) roughnessFactor = mix(0.86, 0.5, k49Nui); if (k49Ita > 0.5) roughnessFactor = max(roughnessFactor, 0.66);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n      if (vMapUv.x > 1.0) metalnessFactor = 0.1 * k49Nui;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n      if (vMapUv.x > 1.0) normal = nonPerturbedNormal;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n      if (vMapUv.x > 1.0 || vK2P.y < 1.0) { material.specularColor *= 0.45; material.specularF90 = 0.12; }   // 布と腿・膝の板：逆光の縁の照り返しで白く浮いた').replace('#include <opaque_fragment>', 'float k49Ashi = vMapUv.x > 1.0 ? 0.0 : 1.0 - smoothstep(0.94, 1.0, vK2P.y); vec3 k49Moto = outgoingLight - totalEmissiveRadiance * 0.92;\n#include <opaque_fragment>\n      gl_FragColor.rgb = mix(gl_FragColor.rgb, k49Moto, k49Ashi);   // 本人の縁の光（battle_readability）と逆光の縁の光（units_model）は腰から下の袴・脛でだけ効かせない（腿と膝の縁が白い板に見えた。兜・腕・陣羽織の縁には残る）');
    if (kao) kaoBusho(sh, A5_ORM);
    if (F12ORM) ormOnce(sh);
  };
  m.customProgramCacheKey = () => (A5_ORM ? 'kacchu2c5' : 'kacchu2c') + 'k' + (B1_ON ? 'b1' : '') + (K2KAO ? 'kao' : '') + (kao ? 'b' : '') + (F12ORM ? 'o1' : '') + (yure ? 'y' : '') + (k49 ? '49' : '');
  MATS.set(key, m);
  return m;
}
