// K697（11/26 kaito「クソ人形をやめる・抜本的に改革」）：人の土台の一体目。
// 骨入りの本物の人（MakeHuman CC0 の頭から足先まで一つの体＝立体の顔・本物の比）に、Blender で足軽の衣と御貸具足
// （陣笠・桶側胴・草摺・籠手・脛当・小袖・股引・草鞋）を着せた一つの形（tools/k697_body.mjs → tools/k697_ashigaru.py）。
// 骨は見本の Mixamo の骨（節の位置だけ体の比へ）なので、録った動き（CMU・ACCAD の mocap.bin）と見本の Walk・Idle・Run がそのまま効く。
// 一つの形・一つの材質・一枚の絵（2048 角）＝一体一描き。大勢へは同じ形と絵を使い回す（docs/status/k697/plan.md）。
import { K1228TX } from './k1228_tex.js';
import * as THREE from 'three';
import { GLTFLoader, ASTC_FP, imageFP } from './glb_loader.js';
import { namaYomi } from './k1801_nama.js';
import { assetBytes, binaryBytes, compressedTex } from './bin_assets.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { MOCAP } from './humans_mocap.js';
import { monMark } from './textures.js';
import { MEM_TIGHT } from './settings.js';
import { SRC, ALLB, restMatrix } from './humans_shared.js';

// lod：段ごとの形（近 12,000・中 3,000・遠 800 三角。頂点は一つを全員で使い回す。tools/k697_lod.mjs）
// names・inv・T：骨の名の並び・立ち姿の逆行列（f で縮めた物）・骨ごとの立ち姿の位置（f で縮めた物）
// f：今の骨の人（見本の骨・頭の上 1.825）と同じ背へ縮める割合（K697 の頭の上は 1.95）
export const K697 = { ready: false, src: null, clips: {}, height: 1.62, f: 0.935, lod: null, names: null, inv: null, T: null };
// K697 手順2：侍（u.type samurai）。同じ体・同じ骨に本物の当世具足（國學院 yoroi の胴・草摺・袖）と兜を Blender で写した形（tools/k697_samurai.py）
export const K697S = { ready: false, src: null, clips: {}, height: 1.62, f: 0.935, lod: null, names: null, inv: null, T: null, samurai: true };
// K697 手順5：座る人（小袖姿＝茶会の客・小姓・近習・寺の者・軍議の文官）。同じ体・骨に小袖・袴・肩衣・帯・足袋・髷（tools/k697_kosode.py）
export const K697Z = { ready: false, src: null, clips: {}, height: 1.62, f: 0.935, lod: null, names: null, inv: null, T: null, kosode: true };
// 座る女・被衣の女房衆（K697 手順5・12/1）：同じ体・骨・絵のまま、袴（二股の脚）の代わりに踝までの一枚の小袖の裾・髷の代わりに垂髪（tools/k697_kosode_w.py）。色の絵・粗さの絵は K697Z と同じ物を使う（tex は k697_kosode の物）
export const K697ZW = { ready: false, src: null, clips: {}, height: 1.62, f: 0.935, lod: null, names: null, inv: null, T: null, kosode: true, woman: true };
// K744（12/1 クラウドし）：立って戦う小袖の男（一向の門徒・町衆）。足軽と同じ作り（体を残して衣の殻を重ねる＝立ち・歩き・突きで袖が裂けない）に
//   小袖（手首まで・裾は腿の半ば）・帯・股引・脚絆・草鞋・髷・鉢巻（升 (0,2)）。升の並びと絵は座る人（K697Z）と同じ（tools/k697_tachi.py）
export const K697T = { ready: false, src: null, clips: {}, height: 1.62, f: 0.935, lod: null, names: null, inv: null, T: null, kosode: true, tachi: true };
// K1474（kaito 12/25「着物はこんなかんじ本能寺の」・手本 docs/kaito_refs_all/honnoji_ranmaru_kimono_1225.jpg・honnoji_ranmaru_ukiyoe_1225.png）：
//   本能寺の森蘭丸は、座る人の体（K697Z）の小袖が肌に貼り付く殻のまま赤茶に塗られ、肩衣も着ず、月代を剃った頭で「裸で出る」に見えた。
//   蘭丸だけの形（tools/k697_ashigaru.py --ranmaru＝同じ体・骨に、Blender で作った布の形の小袖・帯の形の衿・張りのある肩衣・腰まで上げた袴と腰板・若衆の髷）と
//   蘭丸だけの絵（白地に格子の身頃・橙の地に花と格子の段の袖・赤い襦袢の衿・水色の肩衣と袴に白い紋）へ。絵の色をそのまま出す（升ごとの色の差し替えはしない）。
//   背は座る人と同じ（髷の分だけ形の箱が高いので height で合わせる：2.0763 / 2.0135）。?try=1 の裏・?k1474r=0 で前
//   旗の名は k1474r（同じ番号 K1474 がもう一つあり、天下の地図の枝 claude/k1474-chizu が ?k1474=0 を使うので分けた＝片方を戻しても、もう片方は残る）
export const K1474R = !(globalThis.__k71off ? globalThis.__k71off('k1474r') : true);
export const K697R = { ready: false, src: null, clips: {}, height: 1.62 * 1.0312, f: 0.935, lod: null, names: null, inv: null, T: null, kosode: true, ranmaru: true };
let loadingR = null;
// K1537 (b)（12/29 v3・?k1537b=1・既定は切）：肩衣の肩の反り（裃の肩）と袖の袂を Blender の台本（tools/k697_ashigaru.py --ranmaru --k1537b）で足した蘭丸の形。絵は今の蘭丸の物を使い回す
export const K1537B = typeof location !== 'undefined' && !/[?&]k1537b=0(&|$)/.test(location.search || '');
export function loadK697R() { return loadingR || (loadingR = K1537B ? loadKind(K697R, 'k697_ranmaru2', 'k697r2_lod', 'k697_ranmaru') : loadKind(K697R, 'k697_ranmaru', 'k697r_lod')); }
//   もしもの本能寺（b_if06_honnoji.js の蘭丸＝「織田編の本能寺と同じ色・形」の小袖）も同じ形
// K1537（kaito 12/25「本能寺とか一般の、俺が送った蘭丸とか小姓とか。着物は蘭丸のを参考にして、これも 3D の Blender で」・docs/specs/k1537_kimono_1228.md）：
//   本能寺の小姓四人（坊丸・力丸・虎松・角蔵）も蘭丸の Blender の形（K697R＝小袖・肩衣・袴・若衆の髷）を着る。形・絵・骨は蘭丸と同じ一つ（読み込み・絵の枚数は増えない）。
//   人ごとの違いは升の色差しだけ（小袖は姿の色 kosodeCol・肩衣と袴は下の表）。?k1537=1 の時だけ（既定は切＝前のまま）
export const K1537 = typeof location !== 'undefined' && !/[?&]k1537=0(&|$)/.test(location.search || '');
const K1537_KATA = { '森坊丸': 0x8a98a6, '森力丸': 0x5c7060, '高橋虎松': 0x3e4c68, '菅屋角蔵': 0x6c5c7c };
export const k697Ranmaru = (u, L) => K1474R && !K697R.err && !!L && !!L.kosode && !L.bozu && !L.kazuki && !!u && !u.isPlayer && !u.mounted && (u.name === '森蘭丸' || (K1537 && K1537_KATA[u.name] !== undefined));
export function k1537Tint(u, L) {   // 蘭丸の外の小姓：蘭丸の絵の明るさ（柄・皺）を残して色だけ差す（k697ZMaterial の rc の道）
  const kata = K1537 && u ? K1537_KATA[u.name] : undefined; if (kata === undefined) return null;
  let kos = (L && (L.kosodeCol || L.cloth)) || 0x6e5a40; const kc = new THREE.Color(kos), hsl = kc.getHSL({});
  if (hsl.l < 0.30) kos = new THREE.Color().setHSL(hsl.h, hsl.s, 0.30).getHex();   // 夜の寺で暗い小袖が黒い塊にならないよう（zaTint と同じ持ち上げ）
  return { kos, hak: kata, kata, obi: (L && L.obi) || 0x30251c, bald: false, r: 1, rc: 1 };
}
let loading = null, loadingS = null, loadingZ = null, loadingZW = null, loadingT = null;
// K1538（12/29 v3・kaito 12/25「一向一揆とか一般人をこんな感じ」・?k1538=1・既定は切）：一揆衆・百姓兵の被り物。立つ小袖の男の形に Blender の作り（tools/k697_tachi.py --ikki）で頬かむりを足した形
//   （k697_tachi2.bin・升 (0,3)＝材質で色。被らない人は面を捨てる）を読む。旗が切の時は今の形（k697_tachi.bin）のまま＝読む物も描く物も前と同じ
export const K1538 = typeof location !== 'undefined' && !/[?&]k1538=0(&|$)/.test(location.search || '');
export const K1538_HO = [0xd6cfbc, 0x53617e, 0x8c6c4a, 0xcfc8b4];   // 手拭いの色：晒し・藍・柿渋・晒し
const K1890C = typeof location === 'undefined' || !/[?&]k1890c=0(&|$)/.test(location.search);   // K1890（長 12/31）：笠の菅の色 0xa89260 は小さく写ると黄色い髪に見えた → 雨風にさらした菅の色へ。?k1890c=0 で前
const K1538_KASA = K1890C ? 0x6b5d3f : 0xa89260, K1538_DO = 0x1e1c1a, K1538_YM = '1.93';   // 三段目：笠（菅の色）と腹巻の胴（黒漆）。色は Blender の台本の下絵と同じ。YM＝笠の人の髷を捨てる高さ（頭の天辺の 3cm 下）
const K1538_XE = '0.478';   // たくし上げた袖を切る所（体の座標の左右・肘 0.49 のすぐ内。tools/k697_ashigaru.py の makuri の輪 0.44〜0.502 の内）
// K1538 裸足と草鞋（1/02 kaito2 フル二・?k1538hd=1・既定は切）：立つ小袖の男は皆「肌の足＋足の裏の藁の殻」で、草鞋の人も裸足の人も見分けが無かった（全員が裸足に見える）。
//   裸足の人（humans_runtime が三人に一人に印 t.hd）は藁の殻（升 (1,3)）の面を外し、残りの人は足袋なしの素足に草鞋（藁の縁・踵の返し・鼻緒・足首の緒＝足軽と同じ k6Foot の決め）を描く。足の裏に近い肌は土で汚す。形は足さない
// K0102SO-b（1/02 kaito2 フル乙・?k0102km=0 で前）：僧兵の衣の裾（小袖の裾の内から膝の下まで）と五条袈裟（左肩から右脇へ）。Blender の作り（tools/k697_ashigaru.py --tachi --ikki の koromo・kesa）で
//   立つ小袖の男の形の後ろへ足した面（升 (2,2) の下の右半分：左＝衣の裾・右＝袈裟）。僧兵（印 t.km・t.ke）だけに出し、ほかの人は面ごと外す（紙 docs/specs/k0102_koromo.md）
export const K0102KM = K1538 && (typeof location === 'undefined' || !/[?&]k0102km=0(&|$)/.test(location.search || ''));
const k0102Q = (u4, v4) => (u4 - Math.floor(u4) >= 0.5 && v4 - Math.floor(v4) >= 0.5 ? (u4 - Math.floor(u4) < 0.75 ? 1 : 2) : 0);   // 升 (2,2) の中：1 衣の裾・2 袈裟・0 前からの笠と胴
export const K1538HD = K1538 && typeof location !== 'undefined' && /[?&]k1538hd=1(&|$)/.test(location.search || '');
const K1538HD_F = `
  if (uHd < -0.5) {   // K0102SO 僧兵：股引と脚絆の升 (3,1) は、膝から上＝衣の裾の色（遠い形の衣は脛まで）・膝から下＝白い脛巾。布の斑は半分に抑える
    vec2 sti = floor(vMapUv * 4.0);
    if (sti.x == 3.0 && sti.y == 1.0) {
      float sr = dot(diffuseColor.rgb, vec3(1.0)) / max(dot(uHak, vec3(1.0)), 0.001); sr = mix(clamp(sr, 0.55, 1.35), 1.0, 0.5);
      diffuseColor.rgb = mix(uHak, uKos * 1.12, smoothstep(0.455, 0.475, vK6.y)) * sr;
    }
  }
  if (vK6.y < 0.2) {
    vec2 hti = floor(vMapUv * 4.0);
    if (hti.x == 1.0 && hti.y == 3.0) { if (uHd > 0.5) discard; }
    else if (hti.x == 2.0 && hti.y == 0.0) {
      float Y = vK6.y, dx = abs(vK6.x) - 0.131, z = vK6.z;
      float straw = (Y < 0.02 || z > 0.085 && Y < 0.055) ? 1.0 : 0.0;
      float cord = (Y > 0.085 && Y < 0.104 || z > -0.118 && z < -0.02 && Y > 0.008 && abs(abs(dx + 0.012) - 0.58 * (z + 0.118)) < 0.009) ? 1.0 : 0.0;
      if (uHd < 0.5 && straw > 0.5) diffuseColor.rgb = vec3(0.46, 0.36, 0.18) * (0.82 + 0.18 * sin(z * 520.0 + sin(vK6.x * 300.0) * 1.5));
      else if (uHd < 0.5 && cord > 0.5) diffuseColor.rgb = vec3(0.36, 0.27, 0.13) * (0.85 + 0.15 * sin((vK6.y + vK6.z) * 900.0));
      else if (uHd < -0.5) diffuseColor.rgb = vec3(0.74, 0.71, 0.64) * mix(vec3(0.66, 0.58, 0.48), vec3(1.0), smoothstep(0.0, 0.1, Y)) * clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.42, 0.7, 1.15);   // K0102SO 僧兵：白い足袋（土で汚れる）
      else diffuseColor.rgb *= mix(vec3(0.62, 0.54, 0.44), vec3(1.0), smoothstep(0.0, 0.09, Y));   // 土の道を歩く足：地に近いほど土の色
    }
  }`;
// K1756-92（1/02 kaito2・文句「周りの人足が半裸で、戦の足軽に見えない」）：小袖の裾が左右の腿を一本ずつ包み、細い帯が褌に見えた → Blender で裾を一枚の筒にした形
//   （k697_tachi3.bin・tools/k0102_suso_bl.py。点の数・並び・絵の座標・重みは k697_tachi2 と同じ＝遠い形 k697t2_lod も束もそのまま）。?k0102suso=1 で読む（既定は切＝前の形のまま）
export const K0102SUSO = K1538 && typeof location !== 'undefined' && /[?&]k0102suso=1(&|$)/.test(location.search || '');
export function loadK697T() { return loadingT || (loadingT = K1538 ? loadKind(K697T, K0102SUSO ? 'k697_tachi3' : 'k697_tachi2', 'k697t2_lod', 'k697_kosode') : loadKind(K697T, 'k697_tachi', 'k697t_lod', 'k697_kosode')); }
// 12/4 iMac 見た目（K697 女房衆の残り）：女の形は男の体（MakeHuman の male）のままで、肩幅と背丈が男だった → 背を一回り低く（f 0.935→0.9＝約 1.56m）・肩（腕の付け根）を 14% 内へ。?k697wf=0 で前
// JP106-10（K2011・1/2 kaito2 T10・?k0102tami=1・既定は切）：戦わない人に顔と衣の違い三種。女の形に、Blender で作った頬かむりと笠を移した版
//   （tools/k697_kosode_w2.mjs・src/bin/k697_kosode_w2.bin）を読む。被らない人の面は材質が捨てる。旗が切の時は読む物も描く物も前と同じ
export const K0102TAMI = typeof location !== 'undefined' && /[?&]k0102tami=1(&|$)/.test(location.search || '');
export function loadK697ZW() { if (K697_ON.wf) K697ZW.f = 0.9; return loadingZW || (loadingZW = loadKind(K697ZW, K0102TAMI ? 'k697_kosode_w2' : 'k697_kosode_w', K0102TAMI ? 'k697zw2_lod' : 'k697zw_lod', 'k697_kosode')); }
export function loadK697Z() { return loadingZ || (loadingZ = loadKind(K697Z, 'k697_kosode', 'k697z_lod')); }
export function loadK697() { return loading || (loading = loadKind(K697, 'k697_ashigaru', 'k697_lod')); }
// 12/31 iMac JPjoy（docs/specs/k1231_yominaoshi.md）：電波の無い所で読み損ねると err が付いたまま、後の戦もずっと古い体で出た。戦の支度の始め（main.js）に印を下ろし、その場で読み直せるようにする（読めた形には触らない）
export function retryK697() {
  const again = (K) => !K.ready && K.err && !(K.err = null);
  if (again(K697)) loading = null; if (again(K697S)) loadingS = null; if (again(K697Z)) loadingZ = null; if (again(K697ZW)) loadingZW = null; if (again(K697T)) loadingT = null; if (again(K697R)) loadingR = null;
}
export function loadK697S() { return loadingS || (loadingS = loadKind(K697S, 'k697_samurai', 'k697s_lod')); }
// K736・K737（11/28 重さ）：色の絵（2048 角）を ASTC 6x6（src/bin/tex/<名>_col.astc.bin・Arm の astcenc 5.2・Apache 2.0）で読む。
//   GLB の中の jpg は戻さない（2048 角を戻して携帯で 1024 角に縮めて持つのをやめる）。GPU の記憶は 1024 角の生の絵（mip 込み約 5.6MB）→ 2048 角の ASTC（約 2.4MB）、
//   元の絵との差は PSNR 32〜35dB（1024 角）→ 41〜45dB（ASTC）で、携帯の絵も細かくなる。頂点の色を引く 256 角の画素（atlasPx）だけは jpg を 256 角で一度戻して先に持つ。
//   ASTC の無い機械（Windows など）と ?k736=0 は今のまま jpg
export async function parseAstcCol(buf, binName, K, texName = binName) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const ab = u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength ? u8.buffer : u8.slice().buffer;
  const off = typeof location !== 'undefined' && /[?&]k736=0/.test(location.search);
  const col = off ? null : await compressedTex(texName + '_col', { srgb: true, anisotropy: 4 }).catch(() => null);
  const loader = new GLTFLoader();
  if (col) {
    const dv = new DataView(ab), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl)));
    const ti = json.materials?.[0]?.pbrMetallicRoughness?.baseColorTexture?.index;
    const si = json.textures?.[ti]?.source, im = json.images?.[si], bv = im && im.bufferView != null ? json.bufferViews[im.bufferView] : null;
    // 指紋が合わない（見た目の係が GLB を作り直して色の絵が替わった）時は古い ASTC を使わず GLB の絵のまま（glb_loader.js の ASTC_FP）。
    //   絵を GLB の外へ出した形（tools/k736_strip_img.mjs・images[].uri）は、出した時の指紋（extras.k736fp）で見る
    const want = ASTC_FP[binName]?.[si];
    const fpOk = bv ? imageFP(new Uint8Array(ab, 20 + jl + 8 + (bv.byteOffset || 0), bv.byteLength)) === want : !!(im && im.uri && im.extras?.k736fp && im.extras.k736fp === want);
    if (!fpOk) K.astcStale = true;
    if (fpOk && typeof createImageBitmap === 'function' && typeof document !== 'undefined') {
      try {
        // 頂点の色を引く 256 角の画素：GLB の中の jpg を 256 角で戻す。外へ出した形は、同じ作り方で前もって作った png（<名>_atlas.png.bin）を読む
        const bmp = bv
          ? await createImageBitmap(new Blob([new Uint8Array(ab, 20 + jl + 8 + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/jpeg' }), { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' })
          : await createImageBitmap(new Blob([await binaryBytes(new URL('./bin/tex/' + texName + '_atlas.png.bin', import.meta.url))], { type: 'image/png' }));
        const cv = document.createElement('canvas'); cv.width = cv.height = 256;
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, 256, 256); bmp.close?.();
        K.atlasPx = cx.getImageData(0, 0, 256, 256).data;
      } catch (e) { K.atlasErr = String(e).slice(0, 80); }
    }
    if (ti != null && fpOk && K.atlasPx) {
      col.name = texName + '_col';
      loader.register(() => ({ name: 'k736_astc_col', loadTexture: (i) => (i === ti ? Promise.resolve(col) : null) }));
      K.astcCol = true;
    }
  }
  return loader.parseAsync(ab, '');
}
const K1749PX = typeof location === 'undefined' || !/[?&]k1749px=0(&|$)/.test(location.search);
const K697KEEP = typeof location === 'undefined' || !/[?&]k697keep=0(&|$)/.test(location.search);
function loadKind(K697, binName, lodName, texName = binName) {
  return (async () => {
    const buf = await assetBytes(binName);
    const g = await parseAstcCol(buf, binName, K697, texName);
    g.scene.traverse((o) => { if (o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.name = 'k697_ashigaru'; } });
    // 背の高さを足軽の背（約 1.62m）へ（体の比はそのまま、全体を縮める＝動きの腰の上下も同じ割合）
    // 骨の立ち姿で測る（SkinnedMesh の箱は骨の行列が要る）
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    g.scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    K697.raw = box.max.y - box.min.y;
    const k = K697.height / Math.max(0.1, K697.raw);
    g.scene.scale.multiplyScalar(k);
    K697.src = g.scene;
    for (const c of g.animations) K697.clips[c.name.toLowerCase()] = c;
    await prepRig(g.scene, K697, lodName);
    // 12/28 1.14（k1228_tex.js 'px'）：頂点の色を引く 256 角の画素は読み込みの間に取っておく。後で取ると、送り終えた元の絵を手放した後（f10_texfree.js・30 秒）で drawImage が例外になる
    if (K1228TX('px')) try { atlasPx(K697); } catch (e) { /* 後で今まで通り */ }
    // 12/25 改修01：部品の体の写し（k1345Geo・騎馬が降りる時の立ち姿）と倒れた体の丸写しは、この形の配列を戦の中でも読む。
    //   手放すと GPU から読み戻して描き終わりを待つ（小田原で戦の中に 2.0MB・6回）。読み戻した後はどのみち CPU に残るので、初めから手放さない。?k697keep=0 で前
    if (K697KEEP) for (const lg of K697.lod || []) for (const k in lg.attributes) lg.attributes[k].keepCpu = true;
    // 12/28 K1749（比叡山・描く頁）：頂点の色を引く 256 角の画素は、読み込みの間に取っておく。jpg の道（ASTC の無い機械）では後で取ると、
    //   送り終えた元の絵を手放した後（絵が幅と高さだけになる）で drawImage が例外になり、戦が始まらなかった。?k1749px=0 で前
    if (K1749PX && !K697.atlasPx) try { atlasPx(K697); } catch (e) { K697.atlasErr = String(e).slice(0, 80); }
    K697.ready = true;
  })().catch((e) => { K697.err = String(e && e.stack || e).slice(0, 300); console.warn('K697 の人を読めませんでした', e); });
}
// 一人を出す。mode：'walk'・'idle'・'run'・録った動きの名（'thrust'・'gun'・'wait' など。mocap.bin が読めていれば）
export async function spawnK697(parent, pos, yaw = 0, mode = 'idle', t0 = 0) {
  await loadK697();
  if (!K697.ready) return null;
  const root = new THREE.Group();
  const body = skClone(K697.src);
  root.add(body);
  root.position.copy(pos); root.rotation.y = yaw;
  root.userData.k697 = true;
  parent.add(root);
  const mixer = new THREE.AnimationMixer(body);
  let clip = K697.clips[mode] || (MOCAP && MOCAP.clips && MOCAP.clips[mode]) || K697.clips.idle;
  const a = mixer.clipAction(clip);
  if (MOCAP && MOCAP.clips && clip === MOCAP.clips[mode] && !MOCAP.loop?.[mode]) {
    // 一回きりの動き（構える・突く）は、溜めの頂（mk の初め）で止めて「構え」に見せる
    a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();
    const top = (MOCAP.mk?.[mode] || [0.5])[0];
    mixer.setTime(top * clip.duration); a.paused = true;
  } else { a.play(); mixer.setTime(t0); }
  root.userData.mixer = mixer;
  root.userData.kamae = !!(MOCAP && MOCAP.clips && clip === MOCAP.clips[mode] && !MOCAP.loop?.[mode]);
  // 槍（足軽の長柄。織田の三間半＝約 6.3m を携帯の画に収まる 5m に）：両手の間を通す。手が近い時（歩く）は右手で立てて担ぐ
  const yari = new THREE.Group();
  const shaft = new THREE.Mesh(SPEAR.shaft, SPEAR.wood); shaft.position.y = 0; yari.add(shaft);
  const tip = new THREE.Mesh(SPEAR.tip, SPEAR.steel); tip.position.y = 2.5 + 0.14; yari.add(tip);
  yari.traverse((o) => { o.castShadow = true; });
  root.add(yari);
  const bones = {}; body.traverse((o) => { if (o.isBone && /(Left|Right)Hand$/.test(o.name)) bones[/Left/.test(o.name) ? 'L' : 'R'] = o; });
  root.userData.yari = { g: yari, ...bones };
  return root;
}
const SPEAR = {
  shaft: new THREE.CylinderGeometry(0.016, 0.02, 5.0, 8),
  tip: new THREE.ConeGeometry(0.022, 0.28, 6),
  wood: new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.8 }),
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
// 毎コマ：出した人の動きを進め、槍を手へ合わせる（出した側が呼ぶ）
export function stepK697(list, dt) {
  for (const r of list) {
    r.userData.mixer?.update(dt);
    const y = r.userData.yari; if (!y || !y.L || !y.R) continue;
    r.updateMatrixWorld(true);
    y.R.getWorldPosition(_a); y.L.getWorldPosition(_b);
    _m.copy(r.matrixWorld).invert(); _a.applyMatrix4(_m); _b.applyMatrix4(_m);
    const s = r.children[0].scale.x || 1;
    _d.subVectors(_b, _a);
    if (r.userData.kamae) {
      // 構え：両手の間を通し、穂先は前（形の前は -z）へ少し上向き。右手の後ろへ 1.2m 残す
      _d.set(0, 0.1, -1).normalize(); _q.setFromUnitVectors(_up, _d);
      y.g.quaternion.copy(_q); y.g.position.copy(_a).add(_b).multiplyScalar(0.5).addScaledVector(_d, 1.3);
    } else {
      // 担ぐ：右手で握り、穂先は肩の上を後ろ斜め上へ
      _d.set(0.08, 1, 0.55).normalize(); _q.setFromUnitVectors(_up, _d);
      y.g.quaternion.copy(_q); y.g.position.copy(_a).addScaledVector(_d, 1.7);
    }
    void s;
  }
}

// ---- K697 手順1：今の骨の人（humans_runtime.js の足軽）へ着せる ----
// 今の骨の人の骨（見本の骨。名と立ち姿の向きは K697 と同じ）をそのまま使い、骨の位置（節の長さ）だけ K697 の比に置き直す（humans_animate.js の k697Pose）。
//   → 録った動き・突く・撃つ・倒れる・握り（humans_arms.js）は今のまま全部効き、得物は K697 の手に付く。骨を二つ持たない（骨の行列は一人一組のまま）
const nm0 = (n) => n.replace(/^mixamorig:?/, '');
// K742②（12/3 クラウドせ）：足軽の桶側胴の前が、胸の高さの輪（立ち姿の 1.39）だけ前へ 3cm 張り出し上下が引っ込んで、
//   胸のふくらみに見えた（胴を体の輪切りの張り出しから作ったので MakeHuman の胸の肉を写した）。桶側胴は鉄の横板の筒（いでたち・図解 武器と甲冑）。
//   胴の頂点（升 (0,2)）を前の縦の筋ごとに、高さに対する前の張り出しの上の凸包へ押し出す＝腰から胸へ一枚の板の張りで、下の窪みが無い。外へ出すだけ（体を抜けない）。
//   横（脇）へは寄せて消す。継ぎ目（前の中の UV の切れ目）で法線が割れないよう、同じ位置の頂点は法線を一つに。?k742mune=0 で前
const K742MUNE = typeof location === 'undefined' || !/[?&]k742mune=0/.test(location.search);
function k742Mune(g) {
  const P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal; if (!P || !U || !N) return 0;
  const sel = []; for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.25 && v > 0.5 && v < 0.75) sel.push(i); }
  if (sel.length < 200) return 0;
  let y0 = 1e9, y1 = -1e9; for (const i of sel) { const y = P.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // 筒の輪（40 頂点ほど並ぶ高さ）だけを使う。上の縁の折り返し（数の少ない高さ）は動かさない
  const cnt = new Map(); for (const i of sel) { const k = Math.round(P.getY(i) * 400); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const ring = sel.filter((i) => (cnt.get(Math.round(P.getY(i) * 400)) || 0) >= 30);
  // 縦の筋：輪ごとに頂点を周りの向きの順に並べた番（輪は 40 間・同じ位置の重なりは一つの番）＝作った時の間の番。前（向きの cos が 0.3 より上）だけ
  const rings = new Map(); for (const i of ring) { const k = Math.round(P.getY(i) * 400); let r = rings.get(k); if (!r) rings.set(k, r = []); r.push(i); }
  const col = new Map(), NA = 40;
  for (const [, r] of rings) {
    let z0 = 1e9, z1 = -1e9; for (const i of r) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); }
    const zc = (z0 + z1) / 2, pk = (i) => Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4);
    const uq = new Map(); for (const i of r) { const k = pk(i); if (!uq.has(k)) uq.set(k, Math.atan2(P.getX(i), P.getZ(i) - zc)); }
    if (uq.size !== NA) continue;
    const ord = [...uq.entries()].sort((p, q) => p[1] - q[1]).map((e) => e[0]), rank = new Map(ord.map((k, n) => [k, n]));
    for (const i of r) { const n = rank.get(pk(i)); let c = col.get(n); if (!c) col.set(n, c = []); c.push(i); }
  }
  const moved = new Set();
  for (const [n, c] of col) {
    const A = -Math.PI + 2 * Math.PI * (n + 0.5) / NA, sx = Math.sin(A), cz = Math.cos(A); if (cz < 0.3) continue;
    const w = Math.min(1, (cz - 0.3) / 0.3);
    // 高さごとの一番外（同じ高さの重なりは一つに）
    const by = new Map(); for (const i of c) { const k = Math.round(P.getY(i) * 400), z = P.getX(i) * sx + P.getZ(i) * cz; if (!by.has(k) || by.get(k).z < z) by.set(k, { y: P.getY(i), z }); }
    const pts = [...by.values()].sort((a, b) => a.y - b.y); if (pts.length < 4) continue;
    const H = []; for (const p of pts) { while (H.length >= 2) { const a = H[H.length - 2], b = H[H.length - 1];
      if ((b.y - a.y) * (p.z - a.z) - (b.z - a.z) * (p.y - a.y) >= 0) H.pop(); else break; } H.push(p); }
    const hull = (y) => { for (let k = 1; k < H.length; k++) if (y <= H[k].y + 1e-6) { const a = H[k - 1], b = H[k]; return a.z + (b.z - a.z) * (y - a.y) / Math.max(1e-6, b.y - a.y); } return H[H.length - 1].z; };
    for (const i of c) { const y = P.getY(i), z = P.getX(i) * sx + P.getZ(i) * cz;
      const d = (hull(y) - z) * w; if (d <= 0.0005) continue;
      P.setXYZ(i, P.getX(i) + sx * d, y, P.getZ(i) + cz * d); moved.add(i); }
  }
  if (!moved.size) return 0;
  P.needsUpdate = true;
  // 動かした頂点の法線を面から引き直す（同じ位置の頂点は一つの法線）
  const idx = g.index.array, acc = new Map(), key = (i) => Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c3 = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) { const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2];
    if (!moved.has(i0) && !moved.has(i1) && !moved.has(i2)) continue;
    a.fromBufferAttribute(P, i0); b.fromBufferAttribute(P, i1); c3.fromBufferAttribute(P, i2);
    const n = b.sub(a).cross(c3.sub(a));
    for (const i of [i0, i1, i2]) { if (!moved.has(i)) continue; const k = key(i); const s = acc.get(k); if (s) s.add(n); else acc.set(k, n.clone()); } }
  for (const i of moved) { const s = acc.get(key(i)); if (!s || s.lengthSq() < 1e-14) continue; const n = s.clone().normalize();
    // 元の法線と逆を向いたら（面の巻きが逆の殻）裏返す
    if (n.x * N.getX(i) + n.y * N.getY(i) + n.z * N.getZ(i) < 0) n.negate(); N.setXYZ(i, n.x, n.y, n.z); }
  N.needsUpdate = true;
  return moved.size;
}
// K744 足軽の胸板（12/3 クラウドわ）：足軽の桶側胴の上の段（立ち姿 1.44〜1.58）が前へ反り返り、胸の前 0.17〜0.19 まで張り出して
//   鳩胸の樽に見えた（docs/status/k744/kbs/wa_*_mae.jpg・胸の肉の前は 0.08〜0.09）。本物の桶側胴の胸板は胸から首の付け根へ内へ寄る（いでたち・図解 武器と甲冑）。
//   胴の頂点（升 (0,2)）の前の側（z>0）だけ、高さごとの前の一番外を、1.40 の 0.171 から上へ内へ寄る線（1.58 で 0.108・胸の肉から 3cm 外）まで z を縮める。
//   後ろ・脇・下の段は動かさない（縮めるだけで体を抜けない）。法線は z の縮めの逆で直す。?k744mune=0 で前
const K744MUNE = typeof location === 'undefined' || !/[?&]k744mune=0/.test(location.search);
function k744Munaita(g) {
  const P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal; if (!P || !U || !N) return 0;
  const Y0 = 1.40, Z0 = 0.171, SL = 0.35, T = (y) => Z0 - (y - Y0) * SL;
  const sel = []; for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.25 && v > 0.5 && v < 0.75 && P.getY(i) > Y0 && P.getZ(i) > 0) sel.push(i); }
  if (sel.length < 20) return 0;
  const zmax = new Map(), key = (i) => Math.round(P.getY(i) * 200);
  for (const i of sel) { const k = key(i); zmax.set(k, Math.max(zmax.get(k) ?? 0, P.getZ(i))); }
  let n = 0;
  for (const i of sel) {
    const y = P.getY(i), zm = zmax.get(key(i)); if (!(zm > 0)) continue;
    const s = Math.min(1, T(y) / zm); if (s > 0.995) continue;
    P.setZ(i, P.getZ(i) * s);
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i) / s, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); n++;
  }
  if (n) { P.needsUpdate = true; N.needsUpdate = true; }
  return n;
}
// K742 残り①（12/5 クラウドせ）：足軽の陣笠が頭の上の小さく平たい皿に見えた（径 43cm・高さ 9.7cm＝高さ/半径 0.45。k697_ashigaru.py の JR・JH）。
//   手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png と御貸具足の陣笠（径一尺五寸前後の深い円錐・いでたち）は肩幅ほどで、高さ/半径 0.6 ほど。
//   笠（升 (0,3)）を縁の高さはそのまま、頂の軸から外へ 1.2 倍（径 52cm＝胴の幅）、縁から上へ 1.55 倍（高さ 15cm）に。どの半径でも笠の裏は前より上＝頭を抜けない。
//   笠の内輪（升 (3,3) の頭の骨）の上の縁は新しい笠の裏へ上げ、頭と笠の間を塞ぐ。法線は縦横の伸ばしの逆で直す。?k742kasa=0 で前
const K742KASA = typeof location === 'undefined' || !/[?&]k742kasa=0/.test(location.search);
function k742Kasa(g, names) {
  const P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (!P || !U || !N) return 0;
  const KR = 1.2, KH = 1.55, JR = 0.215, prof = (t) => 0.085 * Math.pow(t, 1.25) + 0.012 * Math.max(0, t - 0.85) / 0.15;
  const hat = []; for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.25 && v >= 0.75) hat.push(i); }
  if (hat.length < 100) return 0;
  let top = hat[0], rimY = 1e9; for (const i of hat) { if (P.getY(i) > P.getY(top)) top = i; rimY = Math.min(rimY, P.getY(i)); }
  const ax = P.getX(top), az = P.getZ(top), apY = P.getY(top);
  if (apY - rimY < 0.05 || apY - rimY > 0.12) return 0;   // 作り直した笠（大きさの違う形）には掛けない
  for (const i of hat) {
    const dx = P.getX(i) - ax, dz = P.getZ(i) - az;
    P.setXYZ(i, ax + dx * KR, rimY + (P.getY(i) - rimY) * KH, az + dz * KR);
    const nx = N.getX(i) / KR, ny = N.getY(i) / KH, nz = N.getZ(i) / KR, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l);
  }
  // 内輪：頭の骨に付く升 (3,3) の頂点のうち上の半分を新しい笠の裏の 4mm 上へ
  const hb = names.indexOf('Head'); let n = hat.length;
  if (hb >= 0 && SI && SW) {
    const ring = []; for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (!(u >= 0.75 && v >= 0.75)) continue;
      let w = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === hb) w += SW.getComponent(i, c); if (w > 0.5) ring.push(i); }
    if (ring.length) { let y0 = 1e9, y1 = -1e9; for (const i of ring) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); } const mid = (y0 + y1) / 2;
      for (const i of ring) { if (P.getY(i) <= mid) continue; const r = Math.hypot(P.getX(i) - ax, P.getZ(i) - az);
        const hy = rimY + (apY - prof(Math.min(1, r / KR / JR)) - rimY) * KH; P.setY(i, hy + 0.004); n++; } }
  }
  P.needsUpdate = true; N.needsUpdate = true;
  return n;
}
// 12/5 iMac 見た目の係（K697 女の形の残り）：女の体は男の型（MakeHuman の male）のままで、胸と胴が厚く広く・腕が太く・手が大きく、
//   裾は左右の頂点が左右の脚に付き切るので歩くと二股に開いて天幕のように広がった。Blender が無いので、読み込みの時に骨の立ち姿の空間で頂点を寄せる：
//   ①胸・胴（Spine〜Spine2・肩・首）を左右 13%・前後 10% 体の芯へ ②腕（上腕・前腕）を骨の筒の周りに 16% 細く ③手と指を手首へ 18% 小さく
//   ④裾は左右の重みを少し平らに・少し膨らませ、開きは歩幅で抑える（humans_animate.js kimonoK。重みを四割五分平らにすると中の脚が裾を突き抜けた）。形・三角は増やさない
function k697WomanShape(sm, names) {
  const P = sm.geometry.attributes.position, SI = sm.geometry.attributes.skinIndex, SW = sm.geometry.attributes.skinWeight;
  if (!P || !SI || !SW) return 0;
  const id = (n) => names.indexOf(n);
  const bp = sm.skeleton.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
  const at = (n) => bp[id(n)] || null;
  const torso = new Set(['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck'].map(id).filter((i) => i >= 0));
  const seg = new Map();   // 腕の骨 → [根, 先]
  for (const sd of ['Left', 'Right']) {
    if (at(sd + 'Arm') && at(sd + 'ForeArm')) for (const nn of ['Arm', 'ArmTwist']) if (id(sd + nn) >= 0) seg.set(id(sd + nn), [at(sd + 'Arm'), at(sd + 'ForeArm')]);
    if (at(sd + 'ForeArm') && at(sd + 'Hand')) for (const nn of ['ForeArm', 'ForeArmTwist']) if (id(sd + nn) >= 0) seg.set(id(sd + nn), [at(sd + 'ForeArm'), at(sd + 'Hand')]);
  }
  const hand = new Map(); names.forEach((n, i) => { const m = /^(Left|Right)Hand/.exec(n); if (m && at(m[1] + 'Hand')) hand.set(i, at(m[1] + 'Hand')); });
  const legL = new Set(['LeftUpLeg', 'LeftLeg'].map(id).filter((i) => i >= 0)), legR = new Set(['RightUpLeg', 'RightLeg'].map(id).filter((i) => i >= 0)), hip = id('Hips');
  const c0 = at('Spine1') || at('Hips'); if (!c0) return 0;
  const v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const o = v.clone();
    let wT = 0, wH = 0, onlyLeg = true, wL = 0, wR = 0; const ws = [];
    for (let c = 0; c < 4; c++) {
      const w = SW.getComponent(i, c); if (w < 1e-4) continue; const b = SI.getComponent(i, c);
      if (torso.has(b)) wT += w;
      if (hand.has(b)) wH += w;
      if (legL.has(b)) wL += w; else if (legR.has(b)) wR += w; else if (b !== hip) onlyLeg = false;
      if (seg.has(b)) ws.push([b, w]);
    }
    if (wT > 0) { v.x = c0.x + (v.x - c0.x) * (1 - 0.13 * wT); v.z = c0.z + (v.z - c0.z) * (1 - 0.10 * wT); }
    for (const [b, w] of ws) {   // 腕：骨の筒の芯からの離れを細く
      const [a0, a1] = seg.get(b); d.subVectors(a1, a0); const L2 = d.lengthSq() || 1;
      const t = Math.max(0, Math.min(1, q.subVectors(o, a0).dot(d) / L2)); q.copy(a0).addScaledVector(d, t);
      v.addScaledVector(q.sub(o), 0.16 * w);
    }
    if (wH > 0) { let hc = null; for (let c = 0; c < 4; c++) { const b = SI.getComponent(i, c); if (hand.has(b)) { hc = hand.get(b); break; } }
      v.addScaledVector(q.subVectors(hc, o), 0.18 * wH); }
    // 裾（脚の骨と腰だけに付く頂点＝裾の筒だけ。隠れた脚は足の骨も持つので入らない）：左右の重みを三割五分平らに（左右の脚に付き切ると、脚を出すたびに真ん中で折れて袴の二股に見えた）・
    //   平らにした分、中の脚が裾から出ないよう裾を体の芯から 6% 外へ。片側だけに付く頂点は空いた枠へ反対の脚の同じ骨を入れる
    if (onlyLeg && wL + wR > 1e-3) {
      const k = 0.35; v.x = c0.x + (v.x - c0.x) * 1.06; v.z = c0.z + (v.z - c0.z) * 1.06;
      if (Math.abs(wL - wR) > 1e-3) {
        const one = wL === 0 || wR === 0, add = [];
        for (let c = 0; c < 4; c++) {
          const w = SW.getComponent(i, c); if (w < 1e-4) continue; const b = SI.getComponent(i, c);
          const own = legL.has(b) ? wL : legR.has(b) ? wR : 0; if (!own) continue;
          const tgt = (wL + wR) / 2; SW.setComponent(i, c, w * (1 - k + k * tgt / own));
          if (one) add.push([id(names[b].replace(/^Left/, '#').replace(/^Right/, 'Left').replace(/^#/, 'Right')), w * k / 2]);
        }
        for (const [ob, w] of add) { if (ob < 0) continue; let e = -1; for (let c = 0; c < 4; c++) if (SW.getComponent(i, c) < 1e-4) { e = c; break; } if (e < 0) continue; SI.setComponent(i, e, ob); SW.setComponent(i, e, w); }
      }
      SW.needsUpdate = true; SI.needsUpdate = true;
    }
    if (!v.equals(o)) { P.setXYZ(i, v.x, v.y, v.z); n++; }
  }
  // ⑤帯（升 (3,3)）：前で裾の上の端が帯より外へ出て、帯が前で切れ切れ・段違いに見えた（体の面を写した殻なので縁がぎざぎざ）
  //   →帯の頂点を一つの滑らかな輪へ：腰の芯の周りを 24 に分けた向きごとの一番外（＋2.5cm）を均した半径に、高さは帯の上と下の二つの線に揃える
  // ⑥垂髪（形の最後の 63 頂点＝横7×縦9 の格子・k697_ashigaru.py の sage）：幅 15〜19cm の平たい黒い板で、頭の後ろは箱に見えた
  //   →頭の所は頭の丸みに沿って包み、首の後ろ（元結）で細く束ね、背で少し膨らんで腰へ細る丸い髪の束へ
  const UV = sm.geometry.attributes.uv, hp = at('Hips');
  if (UV && hp && K697_ON.wo) {
    const tile = (i) => Math.floor(UV.getX(i) * 4) * 10 + Math.floor(UV.getY(i) * 4);
    const ob = []; let zs = 0, y0 = 1e9, y1 = -1e9;
    const SAGE_BACK = P.count > 63 && tile(P.count - 1) === 23 ? Math.sign(P.getZ(P.count - 4) - hp.z) || 1 : 1;   // 背の向き（垂髪の下の端は背にある）
    for (let i = 0; i < P.count; i++) if (tile(i) === 33) { ob.push(i); zs += P.getZ(i); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    if (ob.length > 20) {
      const oz = zs / ob.length, NB = 24, rb = new Float32Array(NB), ang = (i) => Math.atan2(P.getX(i) - hp.x, P.getZ(i) - oz), bin = (a) => ((Math.round((a + Math.PI) / (2 * Math.PI) * NB) % NB) + NB) % NB;
      for (const i of ob) { const b = bin(ang(i)); rb[b] = Math.max(rb[b], Math.hypot(P.getX(i) - hp.x, P.getZ(i) - oz)); }
      for (let b = 0; b < NB; b++) if (!rb[b]) { let l = b, r = b; while (!rb[(l + NB) % NB] && l > b - NB) l--; while (!rb[r % NB] && r < b + NB) r++; rb[b] = (rb[(l + NB) % NB] + rb[r % NB]) / 2; }
      const rs = rb.map((_, b) => (rb[(b + NB - 1) % NB] + 2 * rb[b] + rb[(b + 1) % NB]) / 4 + 0.025);
      const ym = (y0 + y1) / 2, ya = ym - (y1 - y0) * 0.42, yb = ym + (y1 - y0) * 0.42;
      for (const i of ob) {
        const a = ang(i), f = ((a + Math.PI) / (2 * Math.PI) * NB % NB + NB) % NB, b0 = Math.floor(f), t = f - b0, r = rs[b0] * (1 - t) + rs[(b0 + 1) % NB] * t;
        P.setXYZ(i, hp.x + Math.sin(a) * r, P.getY(i) > ym ? yb : ya, oz + Math.cos(a) * r); n++;
      }
    }
    // ⑦尻（12/5）：小袖の後ろの帯の下に男の尻の丸い張りが出ていた→帯の下〜腰の骨の 20cm 下の帯の、背の側を体の芯へ寄せて平らに（小袖の升 (2,1) は六割・小袖の色に塗った体の肌 (2,0)・股引 (3,1) は七割五分。腰の骨の 2cm 上〜10cm 下は全部、その上下は滑らかに減らす＝裾の上から体が出ない）。?k697wh=0 で前
    if (K697_ON.wh && ob.length > 20) {
      const yt = y0, ybt = hp.y - 0.24, ya1 = Math.min(y0 - 0.01, hp.y + 0.02), ya0 = hp.y - 0.1;
      let zb = 0, zn2 = 0; for (let i = 0; i < P.count; i++) if (tile(i) === 21 && P.getY(i) > ybt && P.getY(i) < yt) { zb += P.getZ(i); zn2++; }
      const cz = zn2 ? zb / zn2 : hp.z, back = SAGE_BACK;
      for (let i = 0; i < P.count; i++) {
        const ti = tile(i); if (ti !== 21 && ti !== 20 && ti !== 31) continue; const y = P.getY(i); if (y <= ybt || y >= yt) continue;
        const dz = (P.getZ(i) - cz) * back; if (dz <= 0) continue;
        const w = Math.min(1, y > ya1 ? (yt - y) / Math.max(0.01, yt - ya1) : y < ya0 ? (y - ybt) / Math.max(0.01, ya0 - ybt) : 1), sw = w * w * (3 - 2 * w);
        P.setZ(i, cz + back * dz * (1 - (ti === 21 ? 0.6 : 0.75) * sw)); n++;
      }
    }
    const NC = 7, NR = 9, s0 = P.count - NC * NR;
    let ok = s0 > 0; for (let i = s0; ok && i < P.count; i++) if (tile(i) !== 23) ok = false;
    if (ok) {
      const zc = []; for (let r = 0; r < NR; r++) { let z = 0; for (let c = 0; c < NC; c++) z += P.getZ(s0 + r * NC + c); zc.push(z / NC); }
      const back = Math.sign(zc[NR - 1] - (at('Spine1') || hp).z) || 1;
      const WID = [1.0, 0.95, 0.42, 0.5, 0.6, 0.62, 0.58, 0.5, 0.34];
      for (let r = 0; r < NR; r++) {
        let xc = 0, hw = 0; for (let c = 0; c < NC; c++) xc += P.getX(s0 + r * NC + c); xc /= NC;
        for (let c = 0; c < NC; c++) hw = Math.max(hw, Math.abs(P.getX(s0 + r * NC + c) - xc));
        for (let c = 0; c < NC; c++) {
          const i = s0 + r * NC + c, uu = hw ? (P.getX(i) - xc) / hw : 0;
          const x = xc + (P.getX(i) - xc) * WID[r], z = r < 2 ? zc[r] - back * 0.045 * uu * uu : zc[r] + back * 0.014 * (1 - uu * uu);
          P.setXYZ(i, x, P.getY(i), z); n++;
        }
      }
      // 元結（12/5）：首の後ろで束ねる所（三段目）に白い紙の帯が無かった→その段の真ん中・向き・幅と、一番重い骨を覚えて dressK697 で骨へ白い輪を付ける
      const R = 2, cen = [0, 0, 0], wb = new Map(); let hw2 = 0;
      for (let c = 0; c < NC; c++) { const i = s0 + R * NC + c; cen[0] += P.getX(i) / NC; cen[1] += P.getY(i) / NC; cen[2] += P.getZ(i) / NC; for (let k = 0; k < 4; k++) { const bi = SI.getComponent(i, k), w = SW.getComponent(i, k); if (w > 0) wb.set(bi, (wb.get(bi) || 0) + w); } }
      for (let c = 0; c < NC; c++) hw2 = Math.max(hw2, Math.abs(P.getX(s0 + R * NC + c) - cen[0]));
      const ra = s0 + (R - 1) * NC + 3, rb2 = s0 + (R + 1) * NC + 3;
      sm.userData.k697Moto = { c: cen, d: [P.getX(rb2) - P.getX(ra), P.getY(rb2) - P.getY(ra), P.getZ(rb2) - P.getZ(ra)], hw: hw2, bi: [...wb].sort((x, y) => y[1] - x[1])[0][0] };
    }
  }
  P.needsUpdate = true;
  return n;
}
// 12/07 kaito（本能寺「現代のサラリーマンじゃん」）：小袖姿の男（K697Z）の袴（升 (3,1)）が脚に沿う細い筒で、立つと洋服のズボンに見えた。
//   袴は裾へ広がる幅の広い物（『日本の服装史』の小袖袴・肖像画の袴姿）。読み込みの時に骨の立ち姿の空間で、袴の頂点を脚の骨の芯から外へ、裾ほど広げる
//   （腰は今のまま・足首で 1.9 倍・股の内側は半分）。左右にも少し開く。形・三角は増やさない。?hakama=0 で前
const HAKAMA_ON = typeof location === 'undefined' || !/[?&]hakama=0/.test(location.search);
function k697HakamaShape(sm, names) {
  const P = sm.geometry.attributes.position, SI = sm.geometry.attributes.skinIndex, SW = sm.geometry.attributes.skinWeight, UV = sm.geometry.attributes.uv;
  if (!P || !SI || !SW || !UV) return 0;
  const id = (n) => names.indexOf(n);
  const bp = sm.skeleton.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
  const at = (n) => (id(n) >= 0 ? bp[id(n)] : null);
  const hp = at('Hips'); if (!hp) return 0;
  const legs = {};
  for (const sd of ['Left', 'Right']) {
    const a0 = at(sd + 'UpLeg'), a1 = at(sd + 'Foot') || at(sd + 'Leg'); if (!a0 || !a1) return 0;
    legs[sd] = { a0, a1, ids: new Set([sd + 'UpLeg', sd + 'Leg', sd + 'Foot', sd + 'UpLegTwist', sd + 'LegTwist'].map(id).filter((i) => i >= 0)) };
  }
  const v = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < P.count; i++) {
    if (Math.floor(UV.getX(i) * 4) * 10 + Math.floor(UV.getY(i) * 4) !== 31) continue;
    let wl = 0, wr = 0; for (let c = 0; c < 4; c++) { const b = SI.getComponent(i, c), w = SW.getComponent(i, c); if (legs.Left.ids.has(b)) wl += w; else if (legs.Right.ids.has(b)) wr += w; }
    if (wl + wr < 0.3) continue;
    const L = wl >= wr ? legs.Left : legs.Right;
    v.fromBufferAttribute(P, i); d.subVectors(L.a1, L.a0); const L2 = d.lengthSq() || 1;
    const t = Math.max(0, Math.min(1, q.subVectors(v, L.a0).dot(d) / L2)); q.copy(L.a0).addScaledVector(d, t);
    const e = t * t * (3 - 2 * t), side = Math.sign(L.a0.x - hp.x) || 1;
    const inner = (v.x - q.x) * side < 0;   // 股の内側（もう一方の脚の側）
    const k = 1 + 0.9 * e * (inner ? 0.5 : 1);
    v.x = q.x + (v.x - q.x) * k + side * 0.035 * e; v.z = q.z + (v.z - q.z) * k;
    P.setXYZ(i, v.x, v.y, v.z); n++;
  }
  P.needsUpdate = true;
  return n;
}
// ?k0102hakama=0 で前（1/02 kaito2 O2・既定は入）：袴の点を Blender で直した形と重みに替える（tools/k0102_hakama.py）。上の広げ（裾を足首で 1.9 倍）は鐘の形になり、裾の重みの半分が足の骨で足首の曲げに跳ねた。
//   点の数・面・絵はそのまま（記憶も描く物も増えない）。読めない時は上の広げのまま
const K0102HAKAMA = typeof location === 'undefined' || !/[?&]k0102hakama=0(&|$)/.test(location.search);   // 1/02 フル五：立ち・正座・胡坐を前後で見て既定へ（腰の脇の欠けは tools/k0102_hakama.py の腰の張り 0.02 で消えた）。?k0102hakama=0 で前の広げ
async function k0102Hakama(sm) {
  try {
    const u = await binaryBytes(new URL('./bin/k0102_hakama.bin', import.meta.url)), b = u instanceof Uint8Array ? u.slice().buffer : u, n = new Uint32Array(b, 0, 1)[0];
    let o = 4; const ix = new Uint16Array(b, o, n); o += n * 2 + (n * 2) % 4; const p = new Float32Array(b, o, n * 3); o += n * 12; const j = new Uint8Array(b, o, n * 4); o += n * 4; const w = new Float32Array(b, o, n * 4);
    const A = sm.geometry.attributes, P = A.position, SI = A.skinIndex, SW = A.skinWeight;
    for (let i = 0; i < n; i++) { const v = ix[i]; if (v >= P.count) return 0; P.setXYZ(v, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); SI.setXYZW(v, j[i * 4], j[i * 4 + 1], j[i * 4 + 2], j[i * 4 + 3]); SW.setXYZW(v, w[i * 4], w[i * 4 + 1], w[i * 4 + 2], w[i * 4 + 3]); }
    P.needsUpdate = SI.needsUpdate = SW.needsUpdate = true; return n;
  } catch (e) { console.warn('k0102_hakama', e); return 0; }
}
async function prepRig(scene, K697, lodName) {
  let sm = null; scene.traverse((o) => { if (o.isSkinnedMesh) sm = o; });
  const f = K697.f;
  // 骨の立ち姿の位置（親から）を f 倍に。腰の高さは動き（Hips の位置）を f 倍にして合わせる
  K697.T = {}; scene.traverse((o) => { if (o.isBone || /^mixamorig/.test(o.name)) K697.T[nm0(o.name)] = o.position.clone().multiplyScalar(f); });
  K697.names = sm.skeleton.bones.map((b) => nm0(b.name));
  if (K697.woman && K697_ON.wf) for (const n of ['LeftArm', 'RightArm']) if (K697.T[n]) K697.T[n].multiplyScalar(0.86);   // 女の肩幅（loadK697ZW の説明）
  if (K697.woman && K697_ON.wb) K697.wb = k697WomanShape(sm, K697.names);
  if (K697 === K697Z && HAKAMA_ON) K697.hk = K0102HAKAMA && await k0102Hakama(sm) || k697HakamaShape(sm, K697.names);
  // 縮めた骨の立ち姿の逆行列 × 縮め（頂点も f 倍に縮む）：inv(S·R·S⁻¹)·S = S·R⁻¹
  const S = new THREE.Matrix4().makeScale(f, f, f);
  K697.inv = sm.skeleton.boneInverses.map((m) => S.clone().multiply(m));
  K697.bind = sm.bindMatrix.clone();
  K697.moto = sm.userData.k697Moto || null;
  // 段ごとの形（頂点は元のまま・面の並びだけ違う）
  // 12/06 K153・K754：足軽の遠の段（40m より遠い）は Blender の中で作り直した形（tools/k1206_lod_b3.py）。?k153far=0 で前の形（k697_lod_k153mo）
  const buf = await assetBytes(lodName === 'k697_lod' && typeof location !== 'undefined' && /[?&]k153far=0/.test(location.search) ? 'k697_lod_k153mo' : lodName);
  const u8 = buf.byteOffset % 4 ? buf.slice() : buf;
  const H = new Uint32Array(u8.buffer, u8.byteOffset, 1 + new Uint32Array(u8.buffer, u8.byteOffset, 1)[0]);
  let off = u8.byteOffset + H.byteLength;
  const base = sm.geometry;
  K697.lod = [];
  for (let i = 1; i < H.length; i++) {
    const g = new THREE.BufferGeometry();
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(u8.buffer.slice(off, off + H[i] * 2)), 1));
    off += H[i] * 2;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
    g.userData.k697 = i - 1;
    K697.lod.push(g);
  }
  K697.tris = K697.lod.map((g) => g.index.count / 3);
  if (lodName === 'k697_lod' && K742MUNE) K697.mune = k742Mune(base);
  if (lodName === 'k697_lod' && K744MUNE) K697.munaita = k744Munaita(base);
  if (lodName === 'k697_lod' && K742KASA) K697.kasa = k742Kasa(base, K697.names);
  // K697 手順2の残り（iMac・11/27）：侍が裸足に見えた（草鞋は足の裏の殻だけで、足の甲が肌のまま）。足の骨に付く肌の頂点に印を付け、材質で足袋の色にする
  if (K697.samurai) {
    const uv = base.attributes.uv, si = base.attributes.skinIndex, sw = base.attributes.skinWeight;
    const ft = new Set(K697.names.map((n, i) => /^(Left|Right)(Foot|ToeBase|Toe_End)/.test(n) ? i : -1).filter((i) => i >= 0));
    const a = new Float32Array(uv.count);
    if (si && sw) for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i), y = uv.getY(i); if (!(x >= 0.5 && x < 0.75 && y < 0.25)) continue;
      let w = 0; for (let c = 0; c < 4; c++) if (ft.has(si.getComponent(i, c))) w += sw.getComponent(i, c);
      if (w > 0.5) a[i] = 1;
    }
    const at = new THREE.BufferAttribute(a, 1); for (const g of K697.lod) g.setAttribute('k6ft', at);
    K697.footV = a.reduce((n, x) => n + x, 0);
  }
  K697.baseMat = sm.material;
  // 携帯（MEM_TIGHT）は色の絵を 1024 角に（GPU で 2048 角は mip 込み約 21MB・1024 角は約 5MB。顔の升は 512px のまま＝携帯の画で顔は 60px ほど）。粗さの絵は 512 角のまま
  const map = sm.material.map, img = map && map.image;
  if (MEM_TIGHT && img && !map.isCompressedTexture && (img.width || 0) > 1024 && typeof createImageBitmap === 'function') {
    try {
      const small = await createImageBitmap(img, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' });
      const t = map.clone(); t.image = small; t.needsUpdate = true;
      sm.material.map = t; map.dispose(); img.close?.();
      K697.mapSize = 1024;
    } catch (e) { K697.mapErr = String(e).slice(0, 80); }
  }
  K697.mapSize = K697.mapSize || (img && img.width) || 0;
  K697.sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
}
// 段の境（m）：近 12,000 → 15m から中 3,000 → 40m から遠 800（影は中から）
//   K564 11/28 クラウド sune 持ち主：携帯（MEM_TIGHT）は近の境を 8m に。8〜15m の人は横 844 の画面で六十画素ほどで中 3,000 と見分けがつかず、
//   乱戦で十人余りが 15m 内に入ると近の形だけで二十万三角を超えた（sune 172秒 iPhone 高＝K697 19回・21万三角）
export const K697_LOD = MEM_TIGHT ? [8, 40] : [15, 40];
// ---- 家の色（小袖・陣笠の漆と紋・胴と草摺の漆・縅）：絵は一枚のまま、升ごとに色を差し替える（材質は家ごと・描き方は一つ）----
export const MONC = { cv: null, tex: null, cells: new Map() };
const MON_N = 8;   // 8×8 升・一升 64px
export function monCell(kind) {   // K705：武将の陣羽織の背の紋も同じ紋の絵（8×8 升）を使い回す
  if (!kind || typeof document === 'undefined') return -1;
  if (MONC.cells.has(kind)) return MONC.cells.get(kind);
  if (!MONC.cv) {
    MONC.cv = document.createElement('canvas'); MONC.cv.width = MONC.cv.height = 64 * MON_N;
    const c = MONC.cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 64 * MON_N, 64 * MON_N);
    MONC.tex = new THREE.CanvasTexture(MONC.cv); MONC.tex.flipY = false; MONC.tex.colorSpace = THREE.NoColorSpace; MONC.tex.generateMipmaps = true;
  }
  const i = MONC.cells.size;
  if (i >= MON_N * MON_N) return -1;
  const c = MONC.cv.getContext('2d'), x = (i % MON_N) * 64 + 32, y = Math.floor(i / MON_N) * 64 + 32;
  const ok = monMark(c, kind, x, y, 26, '#ffffff');
  if (!ok) { MONC.cells.set(kind, -1); return -1; }
  MONC.cells.set(kind, i); MONC.tex.needsUpdate = true;
  return i;
}
const lin = (hex) => new THREE.Color(hex);   // three の色は線形（ColorManagement）
// K705 足軽の具足（二人目・11/29 iMac）草鞋と足袋：Blender の草鞋は足の裏だけの殻で、上や横から見ると全員が裸足に見えた
//   （手本 docs/kaito_refs_all/20261126/ashigaru_ref_figure_yari.png＝生成りの足袋に草鞋・ekaki_zouhyou.md の足半と草鞋）。
//   足の肌の升（2,0）のうち、立ち姿（bind）の座標で足首より下を足袋に、藁の底の縁・踵の返し・鼻緒の V・足首の緒を描く。形は増やさない（材質の中だけ）。
//   座標は量った値（tools/_g2_foot_probe.mjs）：足の中 |x|≈0.131・爪先 z=-0.16・踵 z=+0.12・底 y=-0.024・足の甲の上 y≈0.146。11/27 の案は爪先と踵が逆だった
const K6FOOT_V = `#ifdef USE_SKINNING
  vK6 = (bindMatrix * vec4(position, 1.0)).xyz;
#else
  vK6 = vec3(0.0, 9.0, 0.0);
#endif`;
// 0 肌のまま・1 藁（底の縁・返し）・2 緒（鼻緒・足首の緒）・3 足袋
export function k6Foot(x, y, z) {
  if (y > 0.2) return 0;
  const dx = Math.abs(x) - 0.131;
  if (y < 0.02 || z > 0.085 && y < 0.055) return 1;
  if (y > 0.085 && y < 0.104) return 2;
  if (z > -0.118 && z < -0.02 && y > 0.008 && Math.abs(Math.abs(dx + 0.012) - 0.58 * (z + 0.118)) < 0.009) return 2;
  return 3;
}
const K6FOOT_F = `
  if (vK6.y < 0.2) {
    vec2 fti = floor(vMapUv * 4.0);
    if (fti.x == 2.0 && fti.y == 0.0) {
      float Y = vK6.y, dx = abs(vK6.x) - 0.131, z = vK6.z;
      float straw = (Y < 0.02 || z > 0.085 && Y < 0.055) ? 1.0 : 0.0;
      float cord = (Y > 0.085 && Y < 0.104 || z > -0.118 && z < -0.02 && Y > 0.008 && abs(abs(dx + 0.012) - 0.58 * (z + 0.118)) < 0.009) ? 1.0 : 0.0;
      // 藁の編み目（爪先へ向かう筋）・緒の撚り・足袋の土の汚れ（地に近いほど）
      float wv = 0.82 + 0.18 * sin(z * 520.0 + sin(vK6.x * 300.0) * 1.5);
      if (straw > 0.5) diffuseColor.rgb = vec3(0.46, 0.36, 0.18) * wv;
      else if (cord > 0.5) diffuseColor.rgb = vec3(0.36, 0.27, 0.13) * (0.85 + 0.15 * sin((vK6.y + vK6.z) * 900.0));
      else diffuseColor.rgb = mix(vec3(0.30, 0.26, 0.21), vec3(0.60, 0.57, 0.49), smoothstep(0.0, 0.09, Y)) * (0.92 + 0.08 * sin(Y * 260.0));
    }
  }`;
const k6FootHook = (sh) => {
  sh.vertexShader = 'varying vec3 vK6;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + K6FOOT_V);
  sh.fragmentShader = 'varying vec3 vK6;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + K6FOOT_F);
};
const MATS = new Map();
// K705 背の総角と高紐（12/1）：?k705b=0 で前（背は無地の漆）
const K705B = typeof location !== 'undefined' && /[?&]k705b=0/.test(location.search) ? 'false' : 'true';
// K744 一：衣の下の肌を衣の色に見せる高さの上限（首の付け根・立ち姿の座標）。?k744a=0 で前（-1＝効かない）
const K744A_NECK = typeof location !== 'undefined' && /[?&]k744a=0/.test(location.search) ? -1 : 1.65;
// K744/K742/K705①（11/30 iMac 足軽の服の係）：「皆同じ黒い服で、紐・縅・布の皺が無い」を直す。
//   御貸具足（胴・草摺・陣笠）は家の揃い（漆・縅・笠＝tint）のまま、下に着る小袖と股引は人ごとの手持ち（雑兵物語・いでたちの足軽図＝柿渋・鼠・生成・茶・朽葉の木綿）。
//   家の布の色（tint.cloth）を半分残して混ぜる（赤備えは赤みが残る）。青は使わない（kaito 10/29）。
//   身分：組頭（tier≥1）は茶の小紋の小袖・白の上帯・縅を明るく。
//   紐：胴の高紐（肩上の二筋）・上帯（腰の帯と前の結び）・脛当の二筋の紐・股引の裾の紐・籠手の手首の紐。縅：草摺の素懸を上下の段へつなぐ。
//   皺：袖（脇と肘）・股引（股と膝）・小袖の襟の重ね。立ち姿（bind）の座標で描き、法線も揺らす（形は増やさない・材質の中だけ・遠くでは消す）
const KOS_PAL = [0x7a5232, 0x6a665c, 0x958a70, 0x6a4a30, 0x6e5c44, 0x86703e];   // 柿渋茶・鼠・生成・茶・枯茶・朽葉（暗い色は家の布と混ぜると黒に戻るので入れない）
const OBI_PAL = [0x8a7c62, 0x5a3a24, 0x9a8f78, 0x3a302a, 0x7a5a34, 0x6a6458];
const mixHex = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
export function k697KosCol(t, v = 0, tier = 0) {   // 小袖（sRGB の色）：家の布と人の手持ちを混ぜる
  const base = tier >= 1 ? 0x5a3e2a : KOS_PAL[v % 6];
  return t && t.cloth != null ? mixHex(t.cloth, base, 0.55) : new THREE.Color(base);
}
export function k697MomCol(t, v = 0) {   // 股引・籠手の家地：小袖より暗い
  const c = t && t.cloth != null ? mixHex(t.cloth, KOS_PAL[(v + 3) % 6], 0.45) : new THREE.Color(KOS_PAL[(v + 3) % 6]);
  return c.multiplyScalar(0.8);
}
const toLin = (c) => c.clone();   // three の Color は set(hex) で線形へ直る（ColorManagement）
// tint：humans_dress.js の soldierTint（遠い兵の束と同じ家の色）{ lac, lace, hat, cloth }。mon：陣笠の紋の鍵（L.mon）。gold：紋を金か朱か
//   v：人の手持ちの色の番（0〜5・L.vi）・tier：身分（0 足軽・1 以上 組頭）
export function k697Material(tint, mon, shu = false, v = 0, tier = 0) {
  const t = tint || {};
  v = ((v | 0) % 6 + 6) % 6; tier = tier >= 1 ? 1 : 0;
  const key = [t.lac, t.lace, t.hat, t.cloth, mon, shu, v, tier].join('|');
  let m = MATS.get(key);
  if (m) return m;
  const cell = monCell(mon);
  m = K697.baseMat.clone();
  m.side = THREE.DoubleSide;
  const lace = lin(t.lace ?? 0x5a4630); if (tier) lace.multiplyScalar(1.5);
  const U = {
    uLac: { value: lin(t.lac ?? 0x24221f) }, uLace: { value: lace }, uHat: { value: lin(t.hat ?? t.lac ?? 0x24221f) },
    uCloth: { value: toLin(k697KosCol(t, v, tier)) }, uMom: { value: toLin(k697MomCol(t, v)) },
    uObi: { value: lin(tier ? 0xd8d0bc : OBI_PAL[v]) }, uRank: { value: new THREE.Vector2(tier, v / 6) },
    uMon: { value: MONC.tex }, uMonCell: { value: new THREE.Vector3(cell % MON_N, Math.floor(cell / MON_N), cell >= 0 ? 1 : 0) },
    uMonCol: { value: lin(shu ? 0x8a2a1c : 0xc4a048) },
    uK744A: { value: new THREE.Vector2(K744A_NECK, 0) },
  };
  m.userData.k697U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float k6H = 0.0, k6Ro = -1.0;
      {
        // 升（4×4・一升 512px）ごとに、家の色へ差し替える（明るさの比は保つ）
        vec2 tq = vMapUv * 4.0; vec2 ti = floor(tq); vec2 tf = fract(tq);
        vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 P = vK6; float far = 1.0 - smoothstep(7.0, 18.0, length(vViewPosition));   // 遠くでは皺と細い紐を消す（ちらつき）
        float tw = 0.85 + 0.15 * sin((P.x + P.y + P.z) * 700.0);   // 紐の撚り
        if (ti.x == 2.0 && ti.y == 0.0 && P.y > 0.24 && P.y < uK744A.x + (abs(P.x) > 0.12 ? 0.06 : 0.0) && abs(P.x) < 0.72) {
          // K744 一（12/1 iMac 段0）：衣の下の体の肌が、動くと肩・胸・脚から小袖と股引を突き抜けて斑の肌に見えた（衣の殻が薄く体に近い）。
          //   首から下・手首より内の肌は衣の下にあるので、出てきても衣の色に見せる（形は増やさない・?k744a=0 で前）
          //   胸の V（小袖の打ち合わせの開き）も衣で閉じ、首の付け根に襦袢の白い襟を一筋（いでたちの足軽図は襟を詰めて着る）
          diffuseColor.rgb = (P.y > 0.98 ? uCloth : uMom) * 0.82; k6Ro = 0.92;
          if (abs(P.x) < 0.12 && P.y > uK744A.x - 0.016) diffuseColor.rgb = vec3(0.60, 0.56, 0.48);
        } else if (ti.x == 2.0 && ti.y == 1.0) {
          // 小袖：人ごとの木綿の色（組頭は茶の小紋）
          // 元の絵の粗い斑（明るい色にすると迷彩に見えた）を抑える
          vec3 kc = uCloth * mix(l / 0.13, 1.0, 0.65);
          if (uRank.x > 0.5) { vec2 q = fract(vec2(P.x + P.z, P.y) * 42.0) - 0.5; kc *= mix(1.0, 0.62, (1.0 - smoothstep(0.16, 0.22, length(q))) * far); }
          float ax = abs(P.x);
          if (ax > 0.2) {
            // 袖の皺：腕の周りの輪の皺（脇と肘に寄る）と、垂れた袂の縦の襞
            float an = atan(P.z + 0.03, P.y - 1.56);
            float w = 0.35 + exp(-pow((ax - 0.27) / 0.05, 2.0)) + exp(-pow((ax - 0.47) / 0.045, 2.0));
            float ring = abs(sin(ax * 105.0 + 2.4 * sin(an * 2.0 + ax * 23.0) + uRank.y * 6.0));
            float drape = abs(sin(an * 4.5 + ax * 9.0));
            // 皺は脇と肘の細い筋だけ（全体に縞を描くと鱗に見えた）
            float cr = (1.0 - smoothstep(0.0, 0.22, ring)) * smoothstep(0.35, 0.9, w);
            k6H = (cr * 0.8 + drape * 0.12) * far;
            kc *= mix(1.0, 0.72, cr * far) * mix(1.0, 0.94 + 0.06 * drape, far);
          } else if (P.z < -0.03 && P.y > 1.47) {
            // 襟：左前を上に重ねた衿の帯と、内の襦袢の白い筋
            float lx = 0.07 - (1.70 - P.y) * 0.36, d = P.x + lx;
            if (abs(d) < 0.026) { kc *= 0.72; k6H = 0.6 * far; }
            if (d > 0.026 && d < 0.036) kc = vec3(0.62, 0.58, 0.5) * (l / 0.13);
          }
          diffuseColor.rgb = kc; k6Ro = 0.92;
        } else if (ti.x == 3.0 && ti.y == 1.0 || ti.x == 3.0 && ti.y == 2.0 && c.b > c.r * 1.3) {
          // 股引・籠手の家地（青は使わない kaito 10/29）
          vec3 mc = uMom * mix(l / 0.042, 1.0, 0.65);
          if (ti.y == 1.0) {
            float lx = abs(P.x) - 0.11, an = atan(P.z, lx);
            float knee = exp(-pow((P.y - 0.585) / 0.05, 2.0)), hip = exp(-pow((P.y - 0.93) / 0.07, 2.0));
            float kr = abs(sin(P.y * 150.0 + 1.6 * sin(an * 3.0 + uRank.y * 5.0)));
            float hr = abs(sin((P.y + abs(P.x) * 1.3) * 80.0 + sin(an * 2.0) * 1.2));
            float vd = abs(sin(an * 5.0 + P.y * 6.0));
            float kc2 = (1.0 - smoothstep(0.0, 0.22, kr)) * smoothstep(0.3, 0.8, knee), hc2 = (1.0 - smoothstep(0.0, 0.2, hr)) * smoothstep(0.3, 0.8, hip);
            k6H = (kc2 + hc2 * 0.7 + vd * 0.1) * far;
            mc *= mix(1.0, 0.7, max(kc2, hc2 * 0.8) * far) * mix(1.0, 0.95 + 0.05 * vd, far);
            // 裾の紐（脛当の上を締める）と土の汚れ（地に近いほど）
            if (abs(P.y - 0.19) < 0.012) mc = uObi * 0.55 * tw;
            mc = mix(mc, vec3(0.16, 0.12, 0.08), (1.0 - smoothstep(0.15, 0.5, P.y)) * 0.45);
          } else if (abs(abs(P.x) - 0.735) < 0.012) mc = uObi * 0.5 * tw;   // 籠手の手首の紐
          diffuseColor.rgb = mc; k6Ro = 0.9;
        } else if ((ti.x == 0.0 || ti.x == 1.0) && ti.y == 2.0) {
          // 胴・草摺：黒漆を家の漆へ、草摺の素懸の縅を家の縅へ（上下の段へつないで紐に見せる）。鋲の真鍮は残す
          float lm = 0.0;
          if (ti.x == 1.0) {
            vec3 cu = texture2D(map, vMapUv + vec2(0.0, 0.017)).rgb, cd = texture2D(map, vMapUv - vec2(0.0, 0.017)).rgb;
            lm = max(c.b > c.r * 1.6 ? 1.0 : 0.0, max(cu.b > cu.r * 1.6 ? 0.8 : 0.0, cd.b > cd.r * 1.6 ? 0.8 : 0.0));
          }
          if (lm > 0.5) { diffuseColor.rgb = uLace * (c.b > c.r * 1.6 ? l / 0.12 : 0.75) * tw; k6Ro = 0.85; k6H = 0.5 * far; }
          else if (l < 0.06) {
            // 漆：人ごとの擦れ（板の縁が明るく・面に小さな傷）
            float wear = smoothstep(0.55, 1.0, sin(P.x * 47.0 + uRank.y * 9.0) * sin(P.y * 31.0 + P.z * 40.0)) * 0.35;
            diffuseColor.rgb = uLac * (l / 0.022) * (1.0 + wear); k6Ro = 0.38 + wear * 0.5;
          }
          // 胴の前の合印：御貸具足は胴の前に家の紋を描いた（陣笠と同じ紋・金か朱）。桶側胴は鋲留めなので素懸の筋は描かない
          if (ti.x == 0.0 && uMonCell.z > 0.5 && P.z < -0.1 && abs(P.x) < 0.075 && abs(P.y - 1.33) < 0.075) {
            vec2 mp = vec2(P.x, 1.33 - P.y) / 0.075;
            vec2 mu = (uMonCell.xy + 0.5 + mp * 0.5 * 0.86) / ${MON_N}.0; float mk = 1.0 - texture2D(uMon, mu).g;
            diffuseColor.rgb = mix(diffuseColor.rgb, uMonCol, smoothstep(0.35, 0.65, mk));
          }
          // 胴の高紐（肩上の二筋）
          if (ti.x == 0.0 && P.y > 1.49 && abs(abs(P.x) - 0.125) < 0.013) { diffuseColor.rgb = uLace * 1.1 * tw; k6Ro = 0.85; k6H = 0.8 * far; }
          // K705（12/1 iMac 段1）：遊ぶ時のカメラは味方の背を見るのに、胴の背が無地の黒漆だった。背の高紐（肩上から背の中へ寄る二筋）と、
          //   背の総角（あげまき：家の縅の色の蝶結びと垂れ二本・いでたち／図解 武器と甲冑の胴の背）を描く。近くだけ（far）・形は増やさない
          if (${K705B} && ti.x == 0.0 && P.z > 0.05 && far > 0.01) {
            float bt = clamp((1.49 - P.y) / 0.19, 0.0, 1.0), bx = abs(P.x);
            float strap = (P.y > 1.30 && P.y < 1.49 && abs(bx - (0.125 - 0.085 * bt)) < 0.011) ? 1.0 : 0.0;
            vec2 kq = vec2(bx, P.y - 1.275);
            float lobe = 1.0 - smoothstep(0.022, 0.028, length(vec2((kq.x - 0.032) * 0.8, kq.y)));   // 左右の輪
            float knot = 1.0 - smoothstep(0.011, 0.015, length(kq));                               // 真ん中の結び目
            float tail = (kq.y < 0.0 && kq.y > -0.11 && abs(bx - (0.012 - kq.y * 0.22)) < 0.008 + (-kq.y) * 0.03) ? 1.0 : 0.0;   // 垂れ（下へ開く）
            float ag = max(max(lobe, knot), tail) * far;
            if (strap * far > 0.5) { diffuseColor.rgb = uLace * 1.1 * tw; k6Ro = 0.85; k6H = 0.8 * far; }
            if (ag > 0.02) { diffuseColor.rgb = mix(diffuseColor.rgb, uLace * (knot > 0.5 ? 0.8 : 1.25) * (0.85 + 0.15 * sin((P.y - P.x) * 520.0)), ag); k6Ro = 0.8; k6H = max(k6H, ag * (knot > 0.5 ? 1.0 : 0.7)); }
          }
          // 上帯：胴の裾を締める帯（前で結ぶ）
          float ob = abs(P.y - 1.048);
          if (ob < 0.021) { diffuseColor.rgb = uObi * (0.88 + 0.12 * sin(P.y * 400.0)) * (ob > 0.016 ? 0.7 : 1.0); k6Ro = 0.9; k6H = (1.0 - ob / 0.021) * 0.6 * far; }
          if (P.z < -0.12 && abs(P.x - 0.03) < 0.022 && P.y > 0.95 && P.y < 1.07) { diffuseColor.rgb = uObi * (0.8 + 0.2 * sin(P.y * 300.0)); k6Ro = 0.9; }
        } else if (ti.x == 2.0 && ti.y == 2.0) {
          // 脛当の二筋の紐（上と下）
          if (abs(P.y - 0.31) < 0.011 || abs(P.y - 0.475) < 0.011) { diffuseColor.rgb = uObi * 0.6 * tw; k6Ro = 0.88; k6H = 0.6 * far; }
        } else if (ti.x == 0.0 && ti.y == 3.0) {
          // 陣笠：黒漆を家の笠の色へ、真ん中に家の紋（金か朱）。縁の朱は残す
          vec2 p = tf - 0.5; float r = length(p);
          if (l < 0.03) diffuseColor.rgb = uHat * (l / 0.008);
          if (r < 0.2) {
            float mk = 0.0;
            if (uMonCell.z > 0.5) { vec2 mu = (uMonCell.xy + 0.5 + p / 0.2 * 0.5 * 0.86) / ${MON_N}.0; mk = 1.0 - texture2D(uMon, mu).g; }
            diffuseColor.rgb = mix(uHat * 0.9, uMonCol, smoothstep(0.35, 0.65, mk));
          }
        }
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (k6Ro >= 0.0) roughnessFactor = k6Ro;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        // 皺の高さ k6H で法線を揺らす（three の perturbNormalArb と同じ手）
        vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
        vec2 dH = vec2(dFdx(k6H), dFdy(k6H)) * 1.2;
        vec3 R1 = cross(sy, normal), R2 = cross(normal, sx);
        float fDet = dot(sx, R1) * faceDirection;
        if (k6H > 0.0 || dH.x != 0.0 || dH.y != 0.0) normal = normalize(abs(fDet) * normal - sign(fDet) * (dH.x * R1 + dH.y * R2));
      }`);
    sh.fragmentShader = 'uniform vec3 uLac, uLace, uHat, uCloth, uMom, uObi, uMonCol; uniform vec2 uRank, uK744A; uniform vec3 uMonCell; uniform sampler2D uMon;\n' + sh.fragmentShader;
    k6FootHook(sh);
  };
  m.customProgramCacheKey = () => 'k697f';
  MATS.set(key, m);
  return m;
}
// 侍の材質：具足と兜の升（(0,2)〜(1,3)・(2,3)）は、スキャンの濃淡のまま漆を家の具足の漆（L.armor）へ、威の糸を家の威（L.lace）へ
//   （gusoku_scan.js gusokuMaterial と同じ見分け。青い威は暗い黒糸へ＝青は使わない）。小袖・股引・籠手の家地は足軽と同じ
const noBlueC = (hex, fb) => { const c = new THREE.Color(hex ?? fb); const h = c.getHSL({}); return h.h > 0.45 && h.h < 0.78 && h.s > 0.15 ? new THREE.Color(0x1f1b18) : c; };
const K744N = typeof location === 'undefined' || !/[?&]k744n=0/.test(location.search);   // K744 二：?k744n=0 で前（縅の彩の持ち上げのまま）
// K744 侍（12/1 クラウド・kaito 11/29「写真集と比べて遜色ない」）：?k744s=0 で前。手本と出所 docs/status/k744/kbs/tehon.md
//   前は ①小袖の袖・袴・籠手の家地が家の布の 0.45 倍で、昼の光でも全身が黒い塊 ②縅が彩 0.55・明るさ 0.3 までで灰がかり、白糸は汚れた桃色
//   ③足は白い足袋の一色で、指の形のまま素足に見えた（草鞋の描きは白で上書きされていた）④腿は黒い布だけで佩楯が無い
export const K744S = typeof location === 'undefined' || !/[?&]k744s=0/.test(location.search);
// 縅の糸：家と人の縅の色合いを、染めの色（紅・朽葉・萌黄・紫・白）の読める濃さへ寄せる。青は使わない（kaito 10/29）＝黒糸は茶糸へ
export function k697SOdo(t) {
  const odo = noBlueC(t && t.lace, 0x5a3420), o = odo.getHSL({});
  const vi = t && t.i > 0 ? t.i : 0;
  if (o.l < 0.025 || o.s < 0.12 && o.l < 0.2) return vi % 3 === 0 ? odo.setHSL(0.012, 0.8, 0.22) : vi % 3 === 1 ? odo.setHSL(0.11, 0.22, 0.4) : odo.setHSL(0.24, 0.55, 0.18);   // 黒糸・暗い無彩 → 紅・白・萌黄（12/2 三：茶糸は黒漆の上で茶色の一塊に見えた）
  if (o.s < 0.22) return odo.setHSL(0.11, 0.22, 0.4);                                         // 白糸（生成り）
  if (o.h < 0.045 || o.h > 0.93) return odo.setHSL(0.012, 0.78, 0.25);                       // 紅糸
  if (o.h < 0.13) return odo.setHSL(0.012, 0.8, 0.2);   // 朽葉・茶 → 紅（12/2 四：色を一つ減らす＝紅・白・萌黄・紫）
  if (o.h < 0.45) return odo.setHSL(0.24, 0.5, 0.2);                                         // 萌黄糸
  return odo.setHSL(0.84, 0.42, 0.1);                                                       // 紫糸
}
export const SAM_KOS = [0x8a5c34, 0x9a8a64, 0x7a4630, 0x6e6a56, 0x94703c, 0x5c5442];   // 小袖の袖：柿渋・生成り・赤茶・利休鼠・朽葉・煤竹
const SAM_HAK = [0x5a4630, 0x6a6452, 0x7a6842, 0x4e4a3c, 0x6c5236, 0x7c7058];   // 袴・家地：焦茶・鼠・枯色・墨茶・茶・砂
// K744（12/02 クラウドし）：侍の足が「白い塊」（K742）＝足の骨の肌を足首より下まで一色の生成りで塗り、足軽と同じ草鞋（藁の底・返し・鼻緒・足首の緒・K6FOOT_F）を消していた。
//   足首より下は K6FOOT_F の草鞋と土で汚れた足袋に任せ、その上（足首）は生成りでなく脚絆（股引の色）に。?k744ft=0 で前
const K744FT = typeof location !== 'undefined' && /[?&]k744ft=0/.test(location.search) ? '0.0' : '1.0';
// K744 侍の首と肩（12/2 クラウドさ）：具足の下の体の肌が、胴の上の縁から首の付け根まで裸の肩と胸に見えた。首より下・手首より内の肌は鎧直垂の色に、首の付け根に襟を一筋。?k744sk=0 で前
const K744SK = typeof location !== 'undefined' && /[?&]k744sk=0/.test(location.search) ? '-1.0' : K744A_NECK.toFixed(3);
export function k697SMaterial(tint) {
  const t = tint || {};
  const key = ['s', t.lac, t.lace, t.cloth, t.ds, t.kumi ? 1 : 0, K744S ? (t.v | 0) % 6 : 0].join('|');
  let m = MATS.get(key);
  if (m) return m;
  m = K697S.baseMat.clone();
  m.side = THREE.DoubleSide;
  // K744（11/30 iMac 侍の具足の係）：縅の色は暗く濁ると黒漆と溶けて段が読めない。彩と明るさの下限を上げる（色合いは家のまま）。組頭は一段明るく
  const odo = noBlueC(t.lace, 0x5a3420), oh = odo.getHSL({});
  odo.setHSL(oh.h, Math.min(0.85, Math.max(0.35, oh.s * (t.kumi ? 1.9 : 1.5))), Math.max(oh.l, t.kumi ? 0.28 : 0.2));
  // K744 二（12/1 iMac 段0・騎馬・侍・武将）：草木染の縅は深い色。上の持ち上げで紫（VAR_LACE の 0x5e3450）が蛍光の赤紫になり、
  //   草摺と袖が作り物に見えた（docs/status/k744/kbs/samurai_*_mae）。彩は 0.55・明るさは 0.3 まで、紫（深紫）と萌黄は一段沈める
  if (K744N) { const o2 = odo.getHSL({}); const deep = o2.h > 0.7 && o2.h < 0.95 || o2.h > 0.17 && o2.h < 0.4;
    odo.setHSL(o2.h, Math.min(o2.s, deep ? 0.42 : 0.55), Math.min(o2.l, deep ? 0.22 : 0.3)); }
  if (K744S) odo.copy(k697SOdo(t));
  const vi = (t.v | 0) % 6, hc = t.cloth != null ? new THREE.Color(t.cloth).getHSL({}) : null, own = hc && hc.l > 0.06 && !(hc.h > 0.45 && hc.h < 0.78 && hc.s > 0.15);
  const JIMI = [0x5a5648, 0x4c4a3e, 0x66604e, 0x54503e, 0x5c5442, 0x48463a];   // 12/2：徒歩の侍と同じ地味な鼠・煤竹
  const kos = new THREE.Color(JIMI[vi]), hak = new THREE.Color(JIMI[(vi + 2) % 6]).multiplyScalar(0.8);
  const lcS = noBlueC(t.lac, 0x2a2420), lhS = lcS.getHSL({});
  if (K744S && !(lhS.s > 0.45 && (lhS.h < 0.05 || lhS.h > 0.95) && lhS.l > 0.03)) lcS.set(0x18140f);   // 赤備えの外は黒漆
  const U = { uLac: { value: lcS }, uOdo: { value: odo }, uCloth: { value: lin(t.cloth ?? 0x7c6042) }, uKos: { value: kos }, uHak: { value: hak }, uS: { value: K744S ? 1 : 0 },
    // x：胴の作り（0 毛引・1 素懸・2 桶側）・y：組頭
    uK744: { value: new THREE.Vector2(t.ds === 'sugake' ? 1 : t.ds === 'okegawa' ? 2 : 0, t.kumi ? 1 : 0) } };
  m.userData.k697U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    // 足袋（裸足に見えた足の甲）：足の骨の肌に印 k6ft（prepRig）。生成りの木綿の足袋
    sh.vertexShader = 'attribute float k6ft;\nvarying float vK6ft;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vK6ft = k6ft;');
    sh.fragmentShader = 'uniform vec3 uLac, uOdo, uCloth; uniform vec2 uK744;\nuniform vec3 uKos, uHak; uniform float uS;\nvarying float vK6ft;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      // K705①：漆の板は艶（今の具足 gusokuMaterial と同じ 0.34）、威の糸は艶なし。前は升の粗さ 0.6 の一色で、具足が黒い布に見えた
      if (k6Odo >= 0.0) roughnessFactor = mix(uK744.y > 0.5 ? 0.24 : 0.34, 0.86, k6Odo);`).replace('#include <map_fragment>', `#include <map_fragment>
      float k6Odo = -1.0;
      {
        vec2 ti = floor(vMapUv * 4.0);
        vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (ti.x == 2.0 && ti.y == 0.0 && vK6ft < 0.5 && vK6.y > 0.24 && vK6.y < ${K744SK} + (abs(vK6.x) > 0.12 ? 0.06 : 0.0) && abs(vK6.x) < 0.72) {
          diffuseColor.rgb = uCloth * 0.7 * (0.9 + 0.1 * sin((vK6.x + vK6.y) * 260.0));   // 鎧直垂（具足の下の衣）
          if (abs(vK6.x) < 0.12 && vK6.y > ${K744SK} - 0.016) diffuseColor.rgb = vec3(0.60, 0.56, 0.48);   // 襟の白
        }
        else if (vK6ft > 0.5 && ${K744FT} > 0.5 && vK6.y >= 0.2) diffuseColor.rgb = (uCloth.b > max(uCloth.r, uCloth.g) * 1.08 ? vec3(dot(uCloth, vec3(0.3, 0.59, 0.11))) * vec3(1.15, 0.95, 0.75) : uCloth) * 0.5 * (0.9 + 0.1 * sin(vK6.y * 300.0));   // 足首の上は脚絆（股引の色）。12/16 kaito「青色よくない」：家の布が青の時は脚絆と足を青くせず、同じ明るさの茶鼠に
        else if (vK6ft > 0.5 && ${K744FT} < 0.5) diffuseColor.rgb = vec3(0.50, 0.46, 0.38) * (0.75 + 0.5 * fract(sin(dot(floor(vMapUv * 512.0), vec2(12.9898, 78.233))) * 43758.5453) * 0.3);
        else if (ti.x == 2.0 && ti.y == 1.0) diffuseColor.rgb = uS > 0.5 ? uKos * clamp(l / 0.13, 0.6, 1.4) : uCloth * (l / 0.13);   // K744 侍（12/2）馬上の侍：小袖・袴・籠手の家地が家の布の 0.45 倍で、昼でも黒い塊だった
        else if (ti.x == 3.0 && ti.y == 1.0 || ti.x == 3.0 && ti.y == 2.0 && c.b > c.r * 1.3) diffuseColor.rgb = uS > 0.5 ? uHak * clamp(l / 0.042, 0.6, 1.4) * (ti.y == 2.0 ? 0.7 : 1.0) : uCloth * 0.45 * (l / 0.042);
        else if (ti.x < 2.0 && ti.y >= 2.0 || ti.x == 2.0 && ti.y == 3.0) {
          float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-3);
          float lum = dot(c, vec3(0.3, 0.55, 0.15));
          float isOdo = smoothstep(0.3, 0.55, sat) * smoothstep(0.02, 0.06, lum);
          // 黒漆の家（多くの家）でも板の重ねと縅の目が見えるよう、スキャンの濃淡を今の具足（0.25）より多めに残す
          vec3 tgt = mix(uLac * lum * 10.0 + lum * 0.7, uOdo * lum * 6.0 + lum * 0.35, isOdo);
          diffuseColor.rgb = mix(c, tgt, 0.55);
          k6Odo = isOdo;
          // K744（11/30 iMac 侍の具足の係・kaito 11/29「見た目キモすぎ」）：スキャンの縅の目は細かすぎて、引きでは胴・袖・草摺が黒い布の一色に見えた。
          //   立ち姿の高さ（vK6）で、草摺（五段）・胴（長側の段）・袖（六段）の横の段を描く。段ごとに上の縁＝漆の板の頭、下＝家の縅の糸の帯（毛引）。
          //   素懸は漆の板に縦の糸の二筋ずつ、桶側は胴だけ鋲の打った板。草摺の裾の一段は赤の菱縫。組頭は縁に金の覆輪と、縅を一段明るく。
          //   手本 docs/books/katchu_idetachi.md（草摺は紺の糸で綴じた横の段がはっきり見える）・zukai_buki_katchu.md（長側五段）
          if (vK6.y < 1.75 && !(ti.x == 2.0 && ti.y == 3.0)) {
            float Y = vK6.y, ax = abs(vK6.x);
            bool kus = Y < 1.215, sode = !kus && ax > 0.17 && Y > 1.27;
            float per = kus ? 0.068 : sode ? 0.058 : 0.07;
            float q = (kus ? 1.215 - Y : sode ? 1.665 - Y : 1.62 - Y) / per, f = fract(q), row = floor(q);
            float sh = 0.78 + 0.4 * clamp(lum * 9.0 - 0.3, 0.0, 1.0);   // スキャンの濃淡は少しだけ（暗い漆で段が沈まない）
            float th = vK6.x * 0.9 + vK6.z;                                  // 糸の向き（縦）を引く横の座標
            vec3 lacC = uLac * 0.9 + 0.025 + uS * 0.02, odoC = uOdo * (0.85 + 0.15 * sin(th * 900.0) * (1.0 - uS * smoothstep(0.6, 2.5, fwidth(th * 900.0))));
            float head = 1.0 - smoothstep(0.2, 0.26, f);                     // 板の頭（漆）
            float okg = !kus && !sode && uK744.x > 1.5 ? 1.0 : 0.0;
            float suga = uK744.x > 0.5 && uK744.x < 1.5 && !kus && !sode ? 1.0 : 0.0;
            float lace = 1.0 - head;
            if (suga > 0.5 || uS > 0.5) lace *= step(abs(fract(th * 18.0) - 0.5), 0.09);   // 素懸：二筋ずつの縦の糸（12/2 馬上の侍：草摺・袖も黒漆の板に細い糸）
            if (okg > 0.5) lace = 0.0;
            vec3 col = mix(lacC * (0.75 + 0.5 * f), odoC, lace);
            col *= 0.55 + 0.45 * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.9, f);   // 段の境の影
            if (okg > 0.5 && abs(fract(th * 12.0) - 0.5) < 0.05 && abs(f - 0.5) < 0.08) col = vec3(0.55, 0.45, 0.25);   // 桶側の鋲
            if (kus && row >= 4.0 && lace > 0.5 && abs(abs(fract(th * 14.0) - 0.5) - abs(f - 0.62) * 0.9) < 0.05) col = vec3(0.55, 0.08, 0.05);   // 裾の菱縫
            if (uK744.y > 0.5 && f > 0.16 && f < 0.23) col = vec3(0.62, 0.47, 0.2);   // 組頭：金の覆輪
            diffuseColor.rgb = mix(diffuseColor.rgb, col * sh, 0.85);
            k6Odo = lace * 0.9;
          }
        }
        // 脛当を結ぶ二筋の緒（生成りの木綿。膝の下と足首の上）
        if (uS > 0.5 && vK6ft < 0.5 && vK6.y > 0.14 && vK6.y < 0.47 && abs(vK6.x) < 0.3 && min(abs(vK6.y - 0.425), abs(vK6.y - 0.205)) < 0.011)
          diffuseColor.rgb = vec3(0.47, 0.41, 0.3) * (0.8 + 0.2 * sin((vK6.x + vK6.z) * 700.0));
      }`);
    k6FootHook(sh);
  };
  m.customProgramCacheKey = () => 'k697s6';
  MATS.set(key, m);
  return m;
}
// 座る人の材質：升 (2,1) 小袖・(3,1) 袴・(0,2) 肩衣・(3,3) 帯・(2,3) 髪と髷（剃った頭の僧は外す）。絵は一枚のまま升ごとに色を差し替える
//   tint：{ kos, hak, kata（0 なら肩衣を着ない）, obi, bald }（humans_runtime.js zaTint）
const K744SODE = typeof location === 'undefined' || !/[?&]k744sode=0/.test(location.search);
import { f81On, f81Tick } from './f81_kao.js';
const K744ZERI = typeof location === 'undefined' || !/[?&]k744zeri=0/.test(location.search);
export function k697ZMaterial(tint) {
  const t = tint || {};
  const key = t.rc ? ['zrc', t.kos, t.hak, t.kata, t.obi].join('|') : t.r ? 'zr' : ['z', t.kos, t.hak, t.kata, t.obi, t.bald ? 1 : 0, t.w ? 'w' : t.t ? 't' : '', t.ho || 0, t.mk ? 1 : 0, t.ks ? 1 : 0, t.dou ? 1 : 0, K1538HD && t.hd ? 1 : 0, t.so ? 's' + (t.dl || 0) : 0, t.km ? 1 : 0, t.ke || 0].join('|');
  let m = MATS.get(key);
  if (m) return m;
  if (t.rc) {   // K1537：蘭丸の形に人ごとの色（升の並びは座る人と同じ。割る数は蘭丸の絵の升ごとの明るさ＝tex/k697_ranmaru_i0 を量った 袖の橙 0.33・袴 0.50・肩衣 0.57・帯 0.41。胴の白い小袖 (2,1) は絵のまま）
    m = K697R.baseMat.clone(); m.side = THREE.DoubleSide;
    const U = { uKos: { value: lin(t.kos) }, uHak: { value: lin(t.hak) }, uKata: { value: lin(t.kata) }, uObi: { value: lin(t.obi) } };
    m.userData.k697U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = 'uniform vec3 uKos, uHak, uKata, uObi;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec2 ti = floor(vMapUv * 4.0);
        float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        if (ti.x == 3.0 && ti.y == 2.0) {   // 袖と段替わりの橙（升 (3,2)）：色の付いた所だけ小袖の色へ。白と黒の市松は絵のまま（彩りの濃さで混ぜる）
          vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
          diffuseColor.rgb = mix(c, uKos * clamp(l / 0.33, 0.4, 1.5), clamp((mx - mn) / max(mx, 0.02) * 1.6, 0.0, 1.0));
        }
        else if (ti.x == 3.0 && ti.y == 1.0) diffuseColor.rgb = uHak * clamp(l / 0.50, 0.35, 1.4);
        else if (ti.x == 0.0 && ti.y == 2.0) diffuseColor.rgb = uKata * clamp(l / 0.57, 0.35, 1.4);
        else if (ti.x == 3.0 && ti.y == 3.0) diffuseColor.rgb = uObi * clamp(l / 0.41, 0.35, 1.4);
      }`);
    };
    m.customProgramCacheKey = () => 'k697zrc';
    MATS.set(key, m); return m;
  }
  if (t.r) { m = K697R.baseMat.clone(); m.side = THREE.DoubleSide; MATS.set(key, m); return m; }   // K1474 蘭丸：絵の色のまま（肩衣・袖口は一枚の布＝両面）
  m = (t.w ? K697ZW : t.t ? K697T : K697Z).baseMat.clone();
  m.side = THREE.DoubleSide;
  const U = { uKos: { value: lin(t.kos ?? 0x5a4a3a) }, uHak: { value: lin(t.hak ?? 0x3a3430) }, uKata: { value: lin(t.kata || 0x3a3430) }, uObi: { value: lin(t.obi ?? 0x30251c) },
    uZa: { value: new THREE.Vector2(t.kata ? 1 : 0, t.bald ? 1 : 0) } };
  const ho1538 = (K1538 && !!t.t) || (K0102TAMI && !!t.w); if (ho1538) { U.uHo = { value: new THREE.Vector4(...lin(t.ho || 0xd6cfbc).toArray(), t.ho ? 1 : 0) }; U.uMk = { value: t.mk ? 1 : 0 }; U.uKd = { value: new THREE.Vector2(t.ks ? 1 : 0, t.dou ? 1 : 0) }; U.uKc = { value: lin(K1538_KASA) }; U.uDc = { value: lin(t.so ? 0x2b2622 : K1538_DO) }; U.uDl = { value: new THREE.Vector4(...lin(t.dl || K1538_DO).toArray(), t.so && t.dl ? 1 : 0) }; U.uKe = { value: new THREE.Vector4(...lin(t.ke || 0x8a6a3a).toArray(), (t.km ? 1 : 0) + (t.ke ? 2 : 0)) }; }
  const hd1538 = (K1538HD || !!t.so) && !!t.t && (K744SODE || K744ZERI); if (hd1538) U.uHd = { value: t.so ? -1 : t.hd ? 1 : 0 };   // K0102SO：僧兵（t.so）は旗に依らず足を描く（uHd −1＝白い足袋に草鞋）
  const mkV = ho1538 && !!t.t && (K744SODE || K744ZERI);   // たくし上げた袖は体の座標（vK6）で切る
  m.userData.k697U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uKos, uHak, uKata, uObi; uniform vec2 uZa;\n' + (ho1538 ? 'uniform vec4 uHo, uDl, uKe; uniform float uMk; uniform vec2 uKd; uniform vec3 uKc, uDc;\n' : '') + (t.t && (K744SODE || K744ZERI) ? 'varying vec3 vK6;\n' : '') + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec2 ti = floor(vMapUv * 4.0);
        vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (ti.x == 2.0 && ti.y == 1.0) {${mkV ? `
          if (uMk > 0.5 && abs(vK6.x) > ${K1538_XE}) discard;   // K1538 たくし上げた袖：肘から先の袖を捨てる（縁は巻き上げた輪の内）` : ''}${t.t && K744ZERI ? `
          // K744（12/3 クラウドさ）：立って戦う小袖の男（門徒・町衆・僧兵・人夫）の小袖が、元の絵の粗い斑のまま色を差して毛の生えた肌に見えた。
          //   足軽（k697Material）と同じく斑を抑える（?k744zeri=0 で前）
          diffuseColor.rgb = uKos * mix(clamp(l / 0.13, 0.55, 1.35), 1.0, 0.65);` : `
          diffuseColor.rgb = uKos * (l / 0.13);`}
        }
        else if (ti.x == 3.0 && ti.y == 1.0) diffuseColor.rgb = uHak * (l / 0.041);
        else if (ti.x == 0.0 && ti.y == 2.0) { if (uZa.x < 0.5) discard; diffuseColor.rgb = uKata * (l / 0.055); }
        else if (ti.x == 3.0 && ti.y == 3.0) diffuseColor.rgb = uObi * (l / 0.046);${t.t && K744ZERI ? `
        else if (ti.x == 1.0 && ti.y == 2.0) {
          // K744（12/3 クラウドさ）：立って戦う小袖の男（門徒・町衆・僧兵・人夫）の衿（升 (1,2)・tools/k697_ashigaru.py の eri の殻）が、
          //   体の三角で切った縁のまま真っ白に出て、胸に稲妻のようなぎざぎざの V に写った。衿は小袖と同じ布の一段暗い帯にし（縁の段が目立たない）、
          //   襦袢の白は首の付け根の一筋（下の肌の升）だけに残す（?k744zeri=0 で前）
          diffuseColor.rgb = uKos * 0.62;
        }` : ''}
        else if (ti.x == 2.0 && ti.y == 3.0 && uZa.y > 0.5) discard;${mkV ? `
        else if (ti.x == 2.0 && ti.y == 3.0 && (uKd.x > 0.5${K0102TAMI ? ' || uHo.w > 0.5' : ''}) && vK6.y > ${K1538_YM}) discard;   // K1538 笠の人：髷と頭の天辺の髪は笠の中（?k0102tami=1 は頬かむりの人も：天辺の髷が布を抜けて黒い点に写った）` : ''}${ho1538 ? `
        else if (ti.x == 2.0 && ti.y == 2.0 && fract(vMapUv.x * 4.0) >= 0.5 && fract(vMapUv.y * 4.0) >= 0.5) {   // K0102SO-b 僧兵の衣の裾（左）と袈裟（右）：着ない人は捨てる
          bool km = fract(vMapUv.x * 4.0) < 0.75; float kf = mod(uKe.w, 2.0);
          if (km ? kf < 0.5 : uKe.w < 1.5) discard;
          diffuseColor.rgb = km ? uKos * 0.88 : uKe.rgb;
        }
        else if (ti.x == 2.0 && ti.y == 2.0) { bool ks = fract(vMapUv.x * 4.0) < 0.5; if ((ks ? uKd.x : uKd.y) < 0.5) discard; diffuseColor.rgb = ks ? uKc : uDc;${mkV ? `
          if (!ks && uDl.w > 0.5) { float rw = fract(vK6.y / 0.052); diffuseColor.rgb = rw < 0.3 ? uDl.rgb * (0.72 + 0.28 * step(0.5, fract(vK6.x * 55.0))) : uDc * (0.85 + 0.3 * smoothstep(0.3, 1.0, rw)); }   // K0102SO 僧兵の腹巻：小札の段ごとに威の糸の帯（毛引）。形は同じ
        ` : ''} }   // K1538 笠（升 (2,2) の左半分）と腹巻の胴（右半分）：着けない人は捨てる
        else if (ti.x == 0.0 && ti.y == 3.0) { if (uHo.w < 0.5) discard; diffuseColor.rgb = uHo.rgb * clamp(l / 0.212, 0.7, 1.2); }   // K1538 頬かむり（升 (0,3)）：被らない人は捨てる
        else if (ti.x == 3.0 && ti.y == 2.0) { if (uMk < 0.5) discard; diffuseColor.rgb = uKos * clamp(l / 0.036, 0.75, 1.2) * 0.86; }   // K1538 巻き上げた袖の輪（升 (3,2)）` : ''}${t.t && K744SODE ? `
        else if (ti.x == 2.0 && ti.y == 0.0 && vK6.y > 0.24 && vK6.y < 1.65 + (abs(vK6.x) > 0.12 ? 0.06 : 0.0) && abs(vK6.x) < ${ho1538 ? `(uMk > 0.5 ? ${K1538_XE} : 0.72)` : '0.72'}) {
          // K744（12/2 クラウドせ）：立って戦う小袖の男（門徒・町衆・僧兵・人夫）も、動くと肩・肘・胸で体の肌が小袖を抜けて斑に見えた。
          //   足軽（k697Material の uK744A）と同じく、首から下・手首より内の肌は衣の色に見せる（形は増やさない・?k744sode=0 で前）
          diffuseColor.rgb = (vK6.y > 0.98 ? uKos : uHak) * 0.82;
          if (abs(vK6.x) < 0.12 && vK6.y > 1.634) diffuseColor.rgb = vec3(0.60, 0.56, 0.48);
        }` : ''}
      }`);
    if (t.t && (K744SODE || K744ZERI)) sh.vertexShader = 'varying vec3 vK6;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + K6FOOT_V);
    if (hd1538) sh.fragmentShader = 'uniform float uHd;\n' + sh.fragmentShader.replace('#include <color_fragment>', K1538HD_F + '\n#include <color_fragment>');
  };
  m.customProgramCacheKey = () => (t.t && (K744SODE || K744ZERI) ? 'k697zt' + (K744SODE ? 's' : '') + (K744ZERI ? 'e' : '') : 'k697z') + (ho1538 ? 'h' : '') + (hd1538 ? 'f' : '');
  MATS.set(key, m);
  return m;
}
// 足軽をこの形にするか（u.type・姿だけで決める＝人の使い回しの鍵 humanPoolKey と同じ物から）
const K697A = K697;
export const K697_ON = { on: typeof location === 'undefined' || !/[?&]k697=0/.test(location.search), n: 0,
  // 侍（手順2）：11/26 夜は ?k697s=1 の試しの段（兜が髪の塊・具足が黒い布に見えた）。K705①（11/27）で兜を今の兜の作りへ替え・具足の漆を直して既定に。?k697s=0 で前の人形
  sam: typeof location === 'undefined' || !/[?&]k697s=0/.test(location.search) && !/[?&]k697=0/.test(location.search),
  kiba: typeof location === 'undefined' || !/[?&]k697k=0/.test(location.search),
  wm: typeof location === 'undefined' || !/[?&]k697wm=0/.test(location.search),   // 元結の白い紙（k697Motoyui）
  // 手順3（11/27）：鉄砲・弓足軽：?k697g=0 で前の形
  gun: typeof location === 'undefined' || !/[?&]k697g=0/.test(location.search),
  // 手順5 座る人（小袖姿）：?k697z=0 で前の作り
  za: typeof location === 'undefined' || !/[?&]k697z=0/.test(location.search) && !/[?&]k697=0/.test(location.search),
  kz: typeof location === 'undefined' || !/[?&]k697kz=0/.test(location.search),
  // 女の形（袴の代わりに一枚の裾・垂髪）：?k697zw=0 で名のある女は前の人形・被衣の女は前の袴の形（K697Z）
  zw: typeof location === 'undefined' || !/[?&]k697zw=0/.test(location.search),
  // 12/4 女の体の比（背・肩幅）と被衣の色：?k697wf=0 で前
  wf: typeof location === 'undefined' || !/[?&]k697wf=0/.test(location.search),
  // 12/5 女の胸・胴・腕・手と裾の比（k697WomanShape）：?k697wb=0 で前
  wb: typeof location === 'undefined' || !/[?&]k697wb=0/.test(location.search),
  // 12/5 女の帯（前の割れ）と垂髪（平たい板）：?k697wo=0 で前
  wo: typeof location === 'undefined' || !/[?&]k697wo=0/.test(location.search),
  wh: typeof location === 'undefined' || !/[?&]k697wh=0/.test(location.search),
  // K744 立って戦う小袖の男（門徒・町衆）：?k697zt=0 で前の人形
  zt: typeof location === 'undefined' || !/[?&]k697zt=0/.test(location.search) && !/[?&]k697=0/.test(location.search),
  // 12/1 クラウドせ（K744 僧兵）：裹頭・鉢巻の名の無い僧兵も同じ体へ。?k697zs=0 で前の人形
  zs: typeof location === 'undefined' || !/[?&]k697zs=0/.test(location.search) && !/[?&]k697zt=0/.test(location.search) && !/[?&]k697=0/.test(location.search),
  zp: typeof location === 'undefined' || !/[?&]k697zp=0/.test(location.search) && !/[?&]k697zt=0/.test(location.search) && !/[?&]k697=0/.test(location.search) };
// 座る人をこの形にするか：小袖姿の男（茶会・能・寺・軍議の座の人。名のある人も）。女（被衣・名）・子・本人・馬上・南蛮・鉢巻や陣笠の門徒（戦う小袖）・荷を担ぐ人夫は今のまま
const WOMAN = /夫人|の方|姫|御前|局|尼|女房|侍女|^お市|^茶々$|^初$|^江$|三法師/;
//   形は座る人のいる戦でだけ読む（初めて当てはまる人が出た時に読み始め、読めるまでは今の作り。読めた後に一度だけ作り直す＝humans_runtime.js）
// 女（被衣の名無しの女房衆・名のある女）：女の形（K697ZW）を着せる
export const k697ZWoman = (u, L) => K697_ON.zw && (!!L?.kazuki || WOMAN.test(u?.name || ''));
// 立って戦う小袖の男（K744）：名の無い小袖の兵（小袖姿は soheiLook で sohei 1・soheiV 9・monk 0 になる）（門徒の鉢巻・素の頭）で、刀・槍・旗を持つ人。人夫・僧・女・被衣・本能寺の寝間着・南蛮・笠は今のまま
// 12/1 クラウドせ（K744 一の残り・荷を担ぐ人夫）：人夫（porter）も同じ体へ。荷（units.js porterLoad）は u.mesh の子のまま背に載る。鉢巻・陣笠の無い人夫・名のある女は除く。?k697zp=0 で前の人形
const ninpuT = (u, L) => K697_ON.zp && u?.type === 'porter' && !u.isPlayer && !WOMAN.test(u.name || '');
// 12/1 クラウドせ（K744 僧兵）：名の無い僧兵（soheiLook の裹頭・鉢巻。兜の十人に一人と大将は今のまま）も同じ体へ。小袖は墨染・白の衣（SOHEI_ROBE）、裹頭は頭の骨へ別に付ける（humans_runtime.js k697Kazuki）
// 12/05 F24（古い人形の残りの数え k1111_old_body.mjs）：役の名だけの人（比叡山の「〇〇の僧兵頭」10 人・山崎の「伝令」）は、名があるだけで
//   新しい体から外れ古い部品の人形のままだった。顔の無い（武将表の顔 g: を持たない）役の名の人は、名の無い人と同じ体へ。?k697role=0 で前
const K697ROLE = typeof location === 'undefined' || !/[?&]k697role=0/.test(location.search);
const roleName = (u, L) => K697ROLE && !!u?.name && typeof L?.face !== 'string' && /(僧兵頭|伝令|使番)$/.test(u.name);
// 12/05 F24（古い人形の残り：忍城 16・小牧 10・越前一向一揆 4〜7 の人夫）：戦の定めでは笠の無い人夫（look.hat none）が、近くの姿（humanLook）で
//   陣笠へ替わり、立つ人の体（K697T）の条件（笠なし・鉢巻）から外れて古い部品の人形のままだった。元の姿が笠なし・鉢巻の人夫は、元の姿のまま新しい体へ。
//   荷（俵・天秤）は人の外の作り（porterLoad）で、体が替わっても負ったまま。?k697nimotsu=0 で前
const K697NIMOTSU = typeof location === 'undefined' || !/[?&]k697nimotsu=0/.test(location.search);
// K1345（12/23 全戦の数え）：越前一向の名のある僧の将（busho・裹頭）は、役の名（roleName）でないので僧兵の体（K697T）から外れ、古い作りの人のままだった→僧兵の体へ。?k1345so=0 で前
const K1345SO = typeof location === 'undefined' || !/[?&]k1345so=0/.test(location.search);
const ninpuKasa = (u, L) => K697NIMOTSU && ninpuT(u, L) && /^jingasa/.test(L.hat || '') && (!u.look?.hat || u.look.hat === 'none' || u.look.hat === 'hachimaki' || u.civ);   // 終幕の町の百姓（陣笠）も
export const k697Sohei = (u, L) => K697_ON.zs && !!L && !!L.sohei && !!L.monk && L.soheiV != null && L.soheiV !== 9 && (L.hat === 'kato' || L.hat === 'hachimaki') && (!u?.name || roleName(u, L) || K1345SO && u?.type === 'busho') && !u?.isPlayer && !u?.mounted && (u?.type !== 'porter' || K697NIMOTSU);   // 12/05 F24：裹頭の人夫（越前一向一揆の荷を運ぶ衆徒 3 人）も僧兵の体へ（?k697nimotsu=0 で前）
export const k697Tachi = (u, L) => k697Sohei(u, L) || K697_ON.zt && !!L && (!!L.kosode && !u?.name && u?.type !== 'porter' || ninpuT(u, L)) && !L.bozu && !L.honnoCloth && !L.kazuki && !L.kato && !(L.sohei && !(L.soheiV === 9 && !L.monk)) && !L.nanban
  && (!L.hat || L.hat === 'none' || L.hat === 'hachimaki' || ninpuKasa(u, L)) && !WOMAN.test(u?.name || '') && (L.weapon !== 'none' || !!L.flag || u?.type === 'porter');
export function k697ZKind(u, L) { return k697Ranmaru(u, L) ? K697R : k697ZWoman(u, L) ? K697ZW : k697Tachi(u, L) ? K697T : K697Z; }
// 12/05 F24（古い人形の残り：関ヶ原の大谷吉継）：頭巾の名のある将（小袖・裹頭＝look.kato・武将表の顔）は、被衣と裹頭を名の無い人だけに許す決まりで
//   古い部品の人形のままだった。小袖の体（K697Z）に、僧兵と同じ裹頭の形（k697Kazuki・目だけ出す open 0）を頭の骨へ。
//   出所：大谷吉継は病のため白い頭巾で顔を覆い輿で指揮した（『関原軍記大成』・敦賀市立博物館の解説）。?k697zukin=0 で前
const K697ZUKIN = typeof location === 'undefined' || !/[?&]k697zukin=0/.test(location.search);
// 12/22 K1304（kaito「大谷とか前作ったやつ良かったじゃん何で戦になるとこうなる」）：手本どおり頭巾まで形の中に作った具足の人（busho3d.js の SEKI_H）は小袖の体へ回さない
export const K697_B3OWN = new Set();
export const k697Zukin = (u, L) => K697ZUKIN && !K697_B3OWN.has(u?.name) && !!L && !!L.kato && !!L.kosode && !!u?.name && !u.mounted && !u.isPlayer && typeof L.face === 'string' && L.face.startsWith('g:') && !WOMAN.test(u.name);
// 12/05 F24（古い人形の残り：山崎の安国寺恵瓊＝毛利の使いの僧が馬上）：小袖の体は馬上を外す決まりで、古い部品の人形のままだった。
//   馬上の名のある僧（look.bozu・小袖）は小袖の体（K697Z）のまま鞍へ（乗り方は侍の騎馬と同じ rideHuman の骨の曲げ）。墨の衣の色は ogaeshi.js のまま。
//   出所：恵瓊は安芸安国寺の住持で毛利の外交僧（『安国寺恵瓊』河合正治・吉川弘文館）、使いの姿は僧衣。?k697ekei=0 で前
const K697EKEI = typeof location === 'undefined' || !/[?&]k697ekei=0/.test(location.search);
const k697Ekei = (u, L) => K697EKEI && !!u?.name && !!L?.bozu && !!L.kosode && !WOMAN.test(u.name);
export function k697ZWant(u, L) {
  const KK = k697ZKind(u, L);
  // 12/07 kaito（本能寺「自分だけ見た目変」）：本人も小袖の装い（honnoCloth）の間は同じ小袖・袴の体（前は本人だけ古い手組みの人形）
  if (!K697_ON.za || KK.err || !u || u.isPlayer && !(L && L.honnoCloth && !u.mounted) || u.mounted && !k697Ekei(u, L) || u.bakeRig) return false;
  if (KK === K697T) { if (L.hero || L.hero9 || (u.porterLoad || L.porterLoad) && u.type !== 'porter') return false; if (!KK.ready) { loadK697T(); return false; } return true; }   // K744 立って戦う小袖の男
  // 11/30 stall_kick 係 iMac（K697 手順5 の残り）：名の無い被衣の女（本能寺の女房衆）も同じ体へ。被衣は頭の骨へ別に付ける（humans_runtime.js k697Kazuki）。?k697kz=0 で前の人形
  const kz = !!L?.kazuki && !u.name && K697_ON.kz;
  const zk = k697Zukin(u, L);
  if (!L || !L.kosode || L.kazuki && !kz || L.kato && !kz && !zk || L.nanban || (L.hero || L.hero9) && !(u.isPlayer && L.honnoCloth) || L.hat && L.hat !== 'none' && !kz && !zk) return false;
  if (u.porterLoad || L.porterLoad) return false;
  if (WOMAN.test(u.name || '') && !k697ZWoman(u, L)) return false;   // 名のある女：?k697zw=0 で前の人形
  // 11/29 stall_kick 係（K697 手順5 の残り）：名の無い小袖の男（有岡の町衆・城下の商人など、武器も旗も持たない町人・百姓）も同じ体へ。
  //   前は手組みの人形のままだった。人夫（porter・荷）・鉢巻や陣笠の門徒（戦う小袖）・女は今のまま。肩衣は着ない（zaTint は侍と武将だけ）
  const folk = !u.name && u.type !== 'porter' && L.weapon === 'none' && !L.flag;
  if (!(L.honnoCloth || L.bozu || u.name || L.zaKosode || folk)) return false;
  if (!KK.ready) { KK.ranmaru ? loadK697R() : KK.woman ? loadK697ZW() : loadK697Z(); return false; }
  return true;
}
// 12/23 kaito「1569 までは足軽と同じ藤吉郎」（秀吉の三つの時代の一つ目）：永禄の頃（1570 より前の戦＝墨俣・稲葉山・箕作・大河内）の木下藤吉郎は、
//   名のある将の具足でなく足軽と同じ骨入りの体（陣笠・御貸具足）。馬上でも同じ体のまま。年の無い場（登用・オンライン）は今のまま。?tokichi=0・?b3k1223=0・?b3era=0・?b3era2=0 で前
const TOKICHI = typeof location === 'undefined' || !/[?&](tokichi|b3k1223|b3era2?)=0/.test(location.search);
const TOKICHI_N = new Set(['木下藤吉郎', '藤吉郎', '木下秀吉', '羽柴秀吉', '豊臣秀吉']);
// 12/25 kaito 12/24「桶狭間の時は足軽として前田利家」：1560 までの前田利家（徒歩の足軽の型で置いた時だけ）も、藤吉郎と同じ道で並の足軽の体（陣笠・胴丸）へ。?k1224t=0 で前
const K1224T_ASHI = typeof location === 'undefined' || !/[?&]k1224t=0(&|$)/.test(location.search);
// K1926（12/31）：組頭の源八は会話（K1790・陣笠と桶側胴）と戦の中（兜の侍）で別の人に見えた。戦の中も同じ足軽の体へ。強さ（u.type）は変えない。?k1926=0・?k1926gen=0 で前
const K1926GEN = typeof location === 'undefined' || !/[?&]k1926(gen)?=0(&|$)/.test(location.search), GENPACHI = /^(組頭 )?源八$/;
export const k697Tokichi = (u) => !!u && !u.isPlayer && !!u.name && (globalThis.__battleYear || 0) > 0 && (TOKICHI && globalThis.__battleYear < 1570 && TOKICHI_N.has(String(u.name).replace(/^.* /, '')) || K1224T_ASHI && globalThis.__battleYear < 1561 && u.type === 'ashigaru' && String(u.name).replace(/^.* /, '') === '前田利家' || K1926GEN && GENPACHI.test(u.name));
export function k697Want(u, L) {
  if (k697Tokichi(u)) return K697_ON.on && K697.ready && !u.bakeRig && !!L && !L.kosode && !L.sohei && !L.nanban;
  // 11/27 手順3（K697「長篠の棒人間」）：鉄砲足軽（u.type gun）・弓足軽（bow）も同じ形に。前は ashigaru だけで、柵の内の鉄砲衆が前の細い形のまま 20m に並んだ。?k697g=0 で前
  if (!K697_ON.on || !K697.ready || !u || u.isPlayer || u.mounted || u.bakeRig || u.type !== 'ashigaru' && !(K697_ON.gun && (u.type === 'gun' || u.type === 'bow'))) return false;   // 焼きの作り物（crowd_vat.js）は今の形のまま（中景の束は手順1の次の段）
  if (!L || L.hero || L.hero9 || L.sohei || L.kosode || L.nanban || L.officer || L.kacchu || L.takedaRed && false) return false;
  if ((L.tier ?? 0) >= 1 || typeof L.face === 'string') return false;
  return true;
}
// 侍をこの形にするか：名の無い徒歩の侍（u.type samurai）。名のある将・騎馬・本人・僧・小袖・南蛮・鉢巻の侍は今のまま（手順3・4）
//   手順3（11/27）：名の無い騎馬武者（馬上の侍・騎馬の兵）も同じ形を鞍へ（乗り方は今の rideHuman の骨の曲げのまま。?k697k=0 で前の人形）
// 12/04 F24（1.11・オンラインの見回り）：名のある将の本陣・旗本・馬廻の足軽・鉄砲・弓は、見た目だけ侍（units.js の esc：tier 1・名の無い当世具足・兜）。
//   k697Want は tier 1 で外し、k697SWant は u.type samurai だけを見たので、どちらの新しい体にもならず古い部品の人形のままだった
//   （オンラインの模擬合戦 織田：開戦 60 秒で本人の備の 75 人。物語の戦も総大将の備は同じ）。侍の形（徒歩）へ入れる。?k697esc=0 で前
const K697TSUKAI = typeof location === 'undefined' || !/[?&]k697tsukai=0/.test(location.search);
const K697ESC = typeof location === 'undefined' || !/[?&]k697esc=0/.test(location.search);
export const k697EscSam = (u, L) => K697ESC && !!u && !u.mounted && !u.name && (u.type === 'ashigaru' || u.type === 'gun' || u.type === 'bow')
  && !!L && (L.tier ?? 0) === 1 && !!L.kacchu?.generic && /^kabuto/.test(L.hat || '');
export function k697SWant(u, L) {
  if (!K697_ON.sam || !K697S.ready || !u || u.isPlayer || u.bakeRig) return false;
  // 手順3（11/27）：落馬した騎馬（u.type cavalry の徒歩）も同じ形のまま（K715 で空き馬へ戻る間に人を作り直しても、前の人形に替わらない）
  if (u.mounted || u.type === 'cavalry' ? !K697_ON.kiba || u.type !== 'samurai' && u.type !== 'cavalry' : u.type !== 'samurai' && !k697EscSam(u, L)) return false;
  // 12/05 F24：使番（battle.js の伝令の騎馬・名の無い officer・母衣）は officer で外れ、古い部品の人形のままだった（母衣は K744 で骨入りの体にも負える）。?k697tsukai=0 で前
  if (!L || L.hero || L.hero9 || L.sohei || L.kosode || L.nanban || L.officer && !(K697TSUKAI && (u.isCourier && !u.name || roleName(u, L) && /(伝令|使番)$/.test(u.name))) || L.hat === 'hachimaki' || L.hat === 'kato') return false;
  if (typeof L.face === 'string' || L.kacchu && !L.kacchu.generic) return false;
  return true;
}
// 今の骨の人 h に着せる。体（見本の体）は隠し、K697 の形を同じ骨へ付ける。手の皮（MakeHuman の手）・顔・具足の部品は作らない
// 元結の白い紙（12/5・K697 女房衆）：垂髪を首の後ろで束ねる白い輪。形と材質は全員で一つ。?k697wm=0 で前
let MOTO_G = null, MOTO_M = null;
export function k697Motoyui(K697, bones, invs = K697.inv, bind = K697.bind) {   // invs・bind：撮り道具（_k697_onna_view.mjs）が縮める前の骨で使う
  const mo = K697.moto, bone = mo && bones[mo.bi]; if (!bone) return;
  const M = invs[mo.bi].clone().multiply(bind);
  const sc = new THREE.Vector3().setFromMatrixScale(M).x || 1;
  if (!MOTO_G) { MOTO_G = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); MOTO_M = new THREE.MeshStandardMaterial({ color: 0xeeeadf, roughness: 0.85, side: THREE.DoubleSide }); }
  const r = new THREE.Mesh(MOTO_G, MOTO_M);
  r.name = 'k697Moto';
  r.position.fromArray(mo.c).applyMatrix4(M);
  const d = new THREE.Vector3().fromArray(mo.d).transformDirection(M);
  const x = new THREE.Vector3(1, 0, 0).transformDirection(M), z = new THREE.Vector3().crossVectors(x, d).normalize(); x.crossVectors(d, z).normalize();
  r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, z));   // 輪の幅は髪の束の横（体の左右）・厚みは背の前後
  r.scale.set((mo.hw + 0.004) * sc, 0.022 * sc, 0.011 * sc);
  r.castShadow = false; r.frustumCulled = true;
  bone.add(r);
}
// K1538 の重さ：着けない被り物・袖の輪・胴の面は、近い人も索引から外す（材質の discard だけだと三角は描く数に残る）。頂点は同じ物を共有し、組み合わせごとに一つ
function k697NearCut(base, t) {
  const key = (t.kata ? 'k' : '') + (t.ho ? 'h' : '') + (t.mk ? 'm' : '') + (t.ks ? 's' : '') + (t.dou ? 'd' : '') + (t.bald ? 'b' : '') + (K1538HD && t.hd ? 'f' : '') + (t.km ? 'r' : '') + (t.ke ? 'e' : '');
  const C = base.userData.k1538cut || (base.userData.k1538cut = new Map());
  let g = C.get(key); if (g) return g;
  const uv = base.attributes.uv, ix = base.index && base.index.array;
  if (!uv || !ix || !ix.length) return base;
  const cut = (i) => { const u = uv.getX(i) * 4, x = Math.floor(u), y = Math.floor(uv.getY(i) * 4), q = x === 2 && y === 2 ? k0102Q(u, uv.getY(i) * 4) : 0;
    if (q) return q === 1 ? !t.km : !t.ke;
    return x === 0 && y === 2 ? !t.kata : x === 0 && y === 3 ? !t.ho : x === 3 && y === 2 ? !t.mk : x === 2 && y === 2 ? !(u - 2 < 0.5 ? t.ks : t.dou) : x === 2 && y === 3 ? !!t.bald : x === 1 && y === 3 ? K1538HD && !!t.hd : false; };
  const keep = [], D = K0101Y ? new Uint8Array(uv.count) : null; if (D) for (let i = 0; i < uv.count; i++) D[i] = cut(i) ? 1 : 0;   // 1/01 一コマの山：頂点ごとに一度だけ見る（前は面の角ごと）
  if (D) { for (let q = 0; q < ix.length; q += 3) if (!D[ix[q]] && !D[ix[q + 1]] && !D[ix[q + 2]]) keep.push(ix[q], ix[q + 1], ix[q + 2]); }
  else for (let q = 0; q < ix.length; q += 3) if (!cut(ix[q]) && !cut(ix[q + 1]) && !cut(ix[q + 2])) keep.push(ix[q], ix[q + 1], ix[q + 2]);
  g = new THREE.BufferGeometry();
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(new ix.constructor(keep), 1));
  g.boundingSphere = base.boundingSphere; g.boundingBox = base.boundingBox;
  g.userData = { ...base.userData, k1538cut: undefined };
  C.set(key, g);
  return g;
}
// 1/01 一コマの山：近い人夫の形の組み合わせを前もって一つ作る（crowd_vat.js konShapes が一つずつ別のコマで呼ぶ）
export function k697TNearWarm(t, lv) { const g = K697T.ready && K697T.lod && K697T.lod[lv]; if (!(K1538 && g && t && t.t)) return false; const n = g.userData.k1538cut?.size || 0; k697NearCut(g, t); return (g.userData.k1538cut?.size || 0) > n; }   // 新しく作ったら true
export function dressK697(h, tint, mon, shu, K697 = K697A, noHelm = false) {
  const B = h.bones;
  const bones = K697.names.map((n) => B[n]);
  if (bones.some((b) => !b)) return null;
  // 侍：焼き込んだ兜（髪の塊に見えた）を外した段を使い、兜は今の兜の作り（humans_armor.js dressKabuto）を頭の骨へ（humans_runtime.js）
  const LOD = K697.samurai && noHelm && helmless(K697) || K697.lod;
  // K744：侍は胴の作り（look.doStyle）と組頭（六人に一人＝look.vi 0。army_depth の組頭 6・徒歩侍 36 の比）を材質へ（写真用の ?k744kumi は 12/24 に消した＝既定の絵は同じ）
  if (K697.samurai) { const L = h.look || h.u?.look; tint = { ...(tint || {}), ds: L?.doStyle, kumi: L ? L.vi === 0 : false, v: tint && tint.i > 0 ? tint.i : 0 }; }   // v：小袖・袴の色の番（中景の束 vatColor と同じ番＝近づいても色が替わらない）
  const t1538 = K1538 && K697 === K697T && tint && tint.t ? tint : null;
  const geo = (lv) => t1538 ? k697NearCut(LOD[lv], t1538) : LOD[lv];
  const m = new THREE.SkinnedMesh(geo(0), K697.samurai ? k697SMaterial(tint) : K697.kosode ? k697ZMaterial(tint) : k697Material(tint, mon, shu, h.look?.vi ?? Math.floor((h.seed || 0) * 6), h.look?.tier ?? 0));
  m.name = 'k697';
  m.bind(new THREE.Skeleton(bones, K697.inv), K697.bind);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = true;
  m.boundingSphere = K697.sphere;
  m.userData.k697 = true;
  h.model.add(m);
  // 骨の位置を K697 の比へ（動きが位置を書いた後にも毎コマ戻す：k697Pose）
  const T = [];
  for (const n in K697.T) { const b = B[n]; if (b && n !== 'Hips') { b.position.copy(K697.T[n]); b.updateMatrix(); T.push(b, K697.T[n]); } }
  if (K697.moto && K697_ON.wm) k697Motoyui(K697, bones);
  h.k697T = T; h.k697F = K697.f; h.k697W = !!K697.woman && K697_ON.wb;   // 女の小股（humans_animate.js kimonoK）
  if (B.Hips) { B.Hips.position.multiplyScalar(K697.f); B.Hips.updateMatrix(); }
  h.body.visible = false;
  h.parts.k697 = m;
  h.root.userData.k697 = true;
  // 段：描く直前にカメラとの距離で形を替える（影は中の形から）
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld.elements;   // 影の見なしのカメラ（BODY_SHADOW_CAMERA）には matrixWorld が無い。カメラの行列は近い段を選ぶ時だけ読む
    let lv;
    // 侍は四段（4m 内だけ細かい兜＝今の兜の kbNear と同じ考え）。o：中の段の番号
    const o = K697.samurai ? 1 : 0;
    if (cam.isOrthographicCamera) lv = o + (h.k697D2 > K697_LOD[1] * K697_LOD[1] ? 2 : 1);
    else {
      const c = cam.matrixWorld.elements;
      const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2; h.k697D2 = d2;
      lv = o && d2 < 16 ? 0 : o + (d2 < K697_LOD[0] * K697_LOD[0] ? 0 : d2 < K697_LOD[1] * K697_LOD[1] ? 1 : 2);
      if (h.u?.near10 && d2 < 400) lv = o && d2 < 16 ? 0 : o;   // K705 近くの10人（near10.js）は 20m 内まで一番細かい体の段（侍は細かい兜の段は 4m 内のまま）
    }
    const g = geo(lv); if (m.geometry !== g) m.geometry = g;
  };
  if (K697.samurai) K697_ON.ns = (K697_ON.ns || 0) + 1; else if (K697.kosode) K697_ON.nz = (K697_ON.nz || 0) + 1; else K697_ON.n++;
  return m;
}
// ---- K705①（11/26 夜）侍の兜：焼き込んだ兜（兜の升 (2,3)・軽い兜 (3,3.5)・忍緒 (3.5,3.5)）の三角を段から外す ----
//   一度だけ作り、全員で使い回す。髪（(3.5,3)）も外す（今の兜の鉢の下から額へ垂れて見えた）
const isHelmUv = (u, v) => v >= 0.75 && (u >= 0.5 && u < 0.75 || u >= 0.75 && v >= 0.875 || u >= 0.875);
function helmless(K) {
  if (K.lodNH !== undefined) return K.lodNH;
  try {
    const uv = K.lod[0].attributes.uv;
    const helm = new Uint8Array(uv.count); for (let i = 0; i < uv.count; i++) helm[i] = isHelmUv(uv.getX(i), uv.getY(i)) ? 1 : 0;
    K.lodNH = K.lod.map((g) => {
      const a = g.index.array, out = [];
      for (let t = 0; t < a.length; t += 3) if (!(helm[a[t]] | helm[a[t + 1]] | helm[a[t + 2]])) out.push(a[t], a[t + 1], a[t + 2]);
      const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]);
      n.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; n.userData.k697 = g.userData.k697;
      return n;
    });
    // 焼き込んだ兜の箱（頭の骨の座標＝今の骨の頭へ付けた物と同じ座標）：今の兜をこの箱へ合わせる
    const k = K.names.indexOf('Head'), M = K.inv[k].clone().multiply(K.bind), P = K.lod[0].attributes.position, v = new THREE.Vector3();
    const box = new THREE.Box3(); const a0 = K.lod[0].index.array;
    for (let t = 0; t < a0.length; t++) { const i = a0[t]; if (helm[i] && uv.getX(i) < 0.75) box.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(M)); }
    K.helmBox = box.isEmpty() ? null : box;
    K.helmIdx = []; for (let i = 0; i < uv.count; i++) if (helm[i] && uv.getX(i) < 0.75) K.helmIdx.push(i);
    // 12/12 t44 改修01：兜合わせ（humans_runtime.js k697FitHelm）が使う七つおきの頂点の位置と骨の重みを、CPU の写しがある今のうちに写しておく
    //   （後で兜の形ごとに体の位置・骨の配列を GPU から読み戻していた。天王寺で一戦 592KB）
    { const SI = K.lod[0].attributes.skinIndex, SW = K.lod[0].attributes.skinWeight, hi = K.helmIdx, n = Math.ceil(hi.length / 7), S = new Float32Array(n * 11);
      if (SI && SW) { for (let j = 0, o = 0; j < hi.length; j += 7, o += 11) { const i = hi[j]; S[o] = P.getX(i); S[o + 1] = P.getY(i); S[o + 2] = P.getZ(i); for (let c = 0; c < 4; c++) { S[o + 3 + c] = SI.getComponent(i, c); S[o + 7 + c] = SW.getComponent(i, c); } } K.helmSamp = S; K.helmPos = P; } }
  } catch (e) { K.lodNH = null; K.helmErr = String(e).slice(0, 120); }
  return K.lodNH;
}
// 毎コマ、録った動き（骨の位置も書く）の後で骨の位置を K697 の比へ戻す（humans_animate.js）
export function k697HelmBox(K = K697S) { helmless(K); return K.helmBox || null; }
// 頭の骨の座標での頭の箱（頭の骨に重みの大半が乗る頂点）：被衣を K697Z の頭へ合わせる（11/30 stall_kick 係 iMac・K697 手順5 の残り）
export function k697HeadBox(K = K697Z) {
  if (K.headBox !== undefined) return K.headBox;
  try {
    const k = K.names.indexOf('Head'), M = K.inv[k].clone().multiply(K.bind), g = K.lod[0], P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = new THREE.Vector3();
    const box = new THREE.Box3();
    for (let i = 0; i < P.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === k) w += SW.getComponent(i, c); if (w > 0.6) box.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(M)); }
    K.headBox = box.isEmpty() ? null : box;
  } catch (e) { K.headBox = null; K.headErr = String(e).slice(0, 120); }
  return K.headBox;
}
export function k697HelmIdx(K = K697S) { helmless(K); return K.helmIdx || null; }
export function k697HelmSamp(K = K697S) { helmless(K); return K.helmSamp ? { s: K.helmSamp, pos: K.helmPos } : null; }
export function k697Pose(h) {
  const T = h.k697T;
  for (let i = 0; i < T.length; i += 2) T[i].position.copy(T[i + 1]);
  // 馬上（手順3）：腰の高さは rideHuman が見本の腰（SRC.rest.Hips）から鞍へ合わせるので縮めない（縮めると鞍へ 6cm 沈む）
  const hp = h.bones.Hips; if (hp && !h.u?.mounted) hp.position.multiplyScalar(h.k697F);
}

// ---- 中景（VAT の焼いた動きの束・crowd_vat.js）へ同じ形を：中の段（3,000 三角）を、今の焼いた骨（見本の骨の比・骨 16 本）の座標へ写す ----
// 頂点ごとに K697 の骨の座標（K697.inv）で表し、同じ名の見本の骨の立ち姿（restMatrix）で人の根元の座標へ戻す（骨の長さの差は中景では見えない）。
// 色は絵の一枚を頂点ごとに引いて家の色を掛けた物（束の材質は頂点の色で描く）。形は家が違っても一つ（色だけ家ごと）
const CBMAP = (n) => {
  if (/^(Left|Right)Hand/.test(n)) return n.match(/^(Left|Right)/)[1] + 'Hand';
  if (/^(Left|Right)(Foot|ToeBase|Toe_End)/.test(n)) return n.match(/^(Left|Right)/)[1] + 'Foot';
  if (/^(Left|Right)ForeArm/.test(n)) return n.match(/^(Left|Right)/)[1] + 'ForeArm';
  if (/^(Left|Right)Arm/.test(n)) return n.match(/^(Left|Right)/)[1] + 'Arm';
  if (/^(Left|Right)Shoulder/.test(n)) return 'Spine2';
  if (/^(Left|Right)(UpLeg|Leg)$/.test(n)) return n;
  if (n === 'Spine') return 'Spine1';
  if (n === 'Neck' || /^Head/.test(n)) return 'Head';
  if (n === 'Hips' || n === 'Spine1' || n === 'Spine2') return n;
  return 'Spine1';
};
// 色の絵を 256 角に縮めた画素（頂点の色を引く）。足軽と侍で一枚ずつ
if (typeof window !== 'undefined') namaYomi(() => { for (const K of [K697, K697S, K697Z, K697ZW, K697T, K697R]) atlasPx(K); });   // 12/29 K1801：生の元を手放す前に、色を引く画素を読み終える
function atlasPx(K = K697) {
  if (K.atlasPx) return K.atlasPx;
  const img = K.baseMat?.map?.image; if (!img || typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, 256, 256);
  K.atlasPx = cx.getImageData(0, 0, 256, 256).data;
  return K.atlasPx;
}
// 1/01 一コマの山（小荷駄・人夫の一人目 105〜147ms・全戦共通・?k0101y=0 で前）：点ごとに三度 Math.pow を引いていた → 256 段の表（答えは同じ式の同じ数）
export const K0101Y = typeof location === 'undefined' || !/[?&]k0101y=0(&|$)/.test(location.search || '');
const S2L = K0101Y ? Float64Array.from({ length: 256 }, (_, x) => Math.pow(x / 255, 2.2)) : null;
const s2l = S2L ? (x) => S2L[x] : (x) => Math.pow(x / 255, 2.2);
const _c = new THREE.Color();
// 升ごとの家の色（材質の差し替えと同じ決め）。戻り：線形の色と素材の印（units_model.js の MK：布 0・漆 1・肌 2・鉄 3・藁 6）
const F13KAO = typeof location === 'undefined' || !/[?&]f13kao=0/.test(location.search);
function vatColor(u, v, T, out, K = K697, by = 9) {
  const P = atlasPx(K); const x = Math.min(255, Math.max(0, Math.floor(u * 256))), y = Math.min(255, Math.max(0, Math.floor(v * 256)));
  const o = (y * 256 + x) * 4; let r = s2l(P[o]), g = s2l(P[o + 1]), b = s2l(P[o + 2]);
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, tx = Math.floor(u * 4), ty = Math.floor(v * 4);
  let mk = 0;
  const set = (hex, k) => { _c.set(hex); r = _c.r * k; g = _c.g * k; b = _c.b * k; };
  if (K.samurai && (tx < 2 && ty >= 2 || tx === 2 && ty === 3)) {
    // 侍の具足と兜：材質（k697SMaterial）と同じ見分けで漆と威の色へ
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / Math.max(mx, 1e-3), lum = 0.3 * r + 0.55 * g + 0.15 * b;
    const ss = (a, b2, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b2 - a))); return t * t * (3 - 2 * t); };
    // K744：中景の束では縅の段は描けない（頂点の色）。草摺（立ち姿の高さ 1.215 より下）と胴・袖の糸を家の縅の色へ寄せ、引きでも家の色が読めるように
    const io = Math.max(ss(0.3, 0.55, sat) * ss(0.02, 0.06, lum), by < 1.75 && !(tx === 2 && ty === 3) ? (by < 1.215 ? 0.65 : 0.5) : 0);
    const la = noBlueC(T.lac, 0x2a2420), od = K744S ? k697SOdo(T) : noBlueC(T.lace, 0x5a3420);
    const tg = [0, 1, 2].map((i) => { const L0 = [la.r, la.g, la.b][i] * lum * 10 + lum * 0.7, O0 = [od.r, od.g, od.b][i] * lum * 6 + lum * 0.35; return L0 + (O0 - L0) * io; });
    r = r * 0.45 + tg[0] * 0.55; g = g * 0.45 + tg[1] * 0.55; b = b * 0.45 + tg[2] * 0.55; mk = io > 0.5 ? 0 : 1;
    out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b);
    return mk;
  }
  if (K.samurai && tx === 3 && ty === 3) { out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b); return 6; }
  if (tx < 2 && ty < 2 || tx === 2 && ty === 0 || tx === 3 && ty === 0) mk = 2;            // 顔・肌・目
  // 1.11 平たい顔（12/04 F13）：束の兵の顔は白い MakeHuman の肌の絵のまま（近い人は k705_kao.js で日焼けの肌）で、中景の足軽が白い面を付けたように見えた。顔の升を近い人と同じ日焼けへ。?f13kao=0 で前
  if (F13KAO && tx < 2 && ty < 2) { r *= 0.67; g *= 0.46; b *= 0.3; }
  else if (tx === 2 && ty === 1 && K.samurai && K744S) set(SAM_KOS[(T.i > 0 ? T.i : 0) % 6], Math.min(1.5, Math.max(0.5, l / 0.13)));   // K744 侍：近い人（k697SMaterial）と同じ小袖・袴の色（人の番は家の作り分けの番）
  else if ((tx === 3 && ty === 1 || tx === 3 && ty === 2 && b > r * 1.3) && K.samurai && K744S) { set(SAM_HAK[((T.i > 0 ? T.i : 0) + 2) % 6], Math.min(1.5, Math.max(0.5, l / 0.042)) * (ty === 2 ? 0.7 : 1)); mk = 0; }
  else if (tx === 2 && ty === 1) set(K.samurai ? T.cloth ?? 0x7c6042 : k697KosCol(T, T.i > 0 ? T.i : 0).getHex(), l / 0.13);   // K744 足軽の小袖・股引は近い人と同じ決め（人の番は家の作り分けの番）
  else if (tx === 3 && ty === 1) K.samurai ? set(T.cloth ?? 0x7c6042, 0.45 * l / 0.042) : set(k697MomCol(T, T.i > 0 ? T.i : 0).getHex(), l / 0.042);
  else if (tx === 3 && ty === 2) { mk = 1; if (b > r * 1.3) { K.samurai ? set(T.cloth ?? 0x7c6042, 0.45 * l / 0.042) : set(k697MomCol(T, T.i > 0 ? T.i : 0).getHex(), l / 0.042); mk = 0; } }
  else if ((tx === 0 || tx === 1) && ty === 2) { mk = 1; if (tx === 1 && b > r * 1.6) { set(T.lace ?? 0x5a4630, l / 0.12); mk = 0; } else if (l < 0.06) set(T.lac ?? 0x24221f, l / 0.022); else mk = 3; }
  else if (tx === 2 && ty === 2) mk = 3;
  else if (tx === 0 && ty === 3) { mk = 1; if (l < 0.03) set(T.hat ?? T.lac ?? 0x24221f, l / 0.008); }
  else if (tx === 1 && ty === 3) mk = 6;
  out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b);
  return mk;
}
function vatBase(lv = 1, K697 = K697A) {
  const VBASES = K697.vb || (K697.vb = []);
  if (VBASES[lv]) return VBASES[lv];
  if (!K697.ready || !SRC || !SRC.template || !(K697.vatCol || atlasPx(K697))) return null;
  // kacchu7（12/03）：新しい具足の形（kacchu2.js の束ね用の入れ物）は、自分の段（vatLod）と色の出し方（vatCol）を持つ
  const base = K697.vatLod ? K697.vatLod[lv] : K697.lod[lv + (K697.samurai ? 1 : 0)], idx = base.index.array, A = base.attributes;   // 侍は段が一つ多い（4m 内の細かい兜）
  const used = new Map(), list = [];
  for (let i = 0; i < idx.length; i++) if (!used.has(idx[i])) { used.set(idx[i], list.length); list.push(idx[i]); }
  const n = list.length, ft = new Uint8Array(n), by = new Float32Array(n), bx = new Float32Array(n), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uvO = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const M = {}; const v = new THREE.Vector3(), w = new THREE.Vector3(), nv = new THREE.Vector3(), nm3 = new THREE.Matrix3();
  const mat = (cb) => { if (M[cb]) return M[cb]; const k = K697.names.indexOf(cb); const m = restMatrix(cb).clone().multiply(K697.inv[k]); return (M[cb] = { m, n: new THREE.Matrix3().getNormalMatrix(m), ai: ALLB.indexOf(cb) }); };
  for (let o = 0; o < n; o++) {
    const i = list[o];
    const acc = new Map();
    for (let k = 0; k < 4; k++) { const wt = A.skinWeight.getComponent(i, k); if (!(wt > 0)) continue; const cb = CBMAP(K697.names[A.skinIndex.getComponent(i, k)]); acc.set(cb, (acc.get(cb) || 0) + wt); }
    const ws = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4); const tot = ws.reduce((s, x) => s + x[1], 0) || 1;
    w.set(0, 0, 0); nv.set(0, 0, 0);
    ws.forEach(([cb, wt], k) => { const E = mat(cb); v.fromBufferAttribute(A.position, i).applyMatrix4(E.m); w.addScaledVector(v, wt / tot);
      v.fromBufferAttribute(A.normal, i).applyMatrix3(E.n); nv.addScaledVector(v, wt / tot); si[o * 4 + k] = E.ai; sw[o * 4 + k] = wt / tot; });
    nv.normalize();
    pos.set([w.x, w.y, w.z], o * 3); nrm.set([nv.x, nv.y, nv.z], o * 3);
    uvO[o * 2] = A.uv.getX(i); uvO[o * 2 + 1] = A.uv.getY(i);
    v.fromBufferAttribute(A.position, i).applyMatrix4(K697.bind); ft[o] = k6Foot(v.x, v.y, v.z); by[o] = v.y; bx[o] = v.x;   /* K744 侍の縅の高さ */   // K705 草鞋（中の段も同じ）
  }
  // 面の向き：束の材質は携帯で片面（K697 の材質は両面）。写した先は前後が返る（restMatrix の z が負）うえ、陣笠・草鞋・草摺の薄い殻は面の巻きが揃っていない。
  //   面ごとに、巻きの向き（外積）を頂点の法線の和へそろえる（陣笠のつばの上・草鞋の上が消えて裸足・笠なしに見えた）
  const ix = new Uint16Array(idx.length), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), cr = new THREE.Vector3(), pa = new THREE.Vector3();
  const P3 = (o, out) => out.set(pos[o * 3], pos[o * 3 + 1], pos[o * 3 + 2]);
  for (let t = 0; t < idx.length; t += 3) {
    const a = used.get(idx[t]), b = used.get(idx[t + 1]), c2 = used.get(idx[t + 2]);
    P3(a, pa); P3(b, e1).sub(pa); P3(c2, e2).sub(pa); cr.crossVectors(e1, e2);
    const d = cr.x * (nrm[a * 3] + nrm[b * 3] + nrm[c2 * 3]) + cr.y * (nrm[a * 3 + 1] + nrm[b * 3 + 1] + nrm[c2 * 3 + 1]) + cr.z * (nrm[a * 3 + 2] + nrm[b * 3 + 2] + nrm[c2 * 3 + 2]);
    ix[t] = a; if (d >= 0) { ix[t + 1] = b; ix[t + 2] = c2; } else { ix[t + 1] = c2; ix[t + 2] = b; }
  }
  // K153（12/06 iMac 武将3D）：新しい具足の形（kacchu2）の笠の殻の印（k2ks・近い人の材質が笠を漆に塗る印）を束の色の出し方（vatCol）へ渡す
  const ks = A.k2ks ? Float32Array.from(list, (i) => A.k2ks.getX(i)) : null;
  VBASES[lv] = { n, pos, nrm, uvO, si, sw, ix, ft, by, bx, ks };
  return VBASES[lv];
}
const K1218KAO = typeof location === 'undefined' || !/[?&]k1218kao=0(&|$)/.test(location.search);
const VGEO = new Map();
// 12/16 クラウドさ（重さ全戦共通・桶狭間 okehazama〔実機 16.5fps〕_f41_cpuprof 60〜90秒）：束の姿の作り（crowd_vat.js lookOf）の 385ms の七割が k697VatGeo の作り直し。
//   桶狭間に出る家×作り分け×体の種類（足軽・侍・kacchu2 の七種）の組は 178 で 12 を大きく越え、古い組から外しては同じ組をまた作っていた（開戦から 55 秒で作り 913 回）。
//   上限を 256 に上げ、戦を出る時（vatReset）に空ける（K481 の戦をまたぐ増えは無し）。控えの形は束に載せた後に色の配列を手放す（vgeoSlim・一つ数百バイト）。
//   作る形・色は前と同じ。?k1216vg=0 で前（12）
const K1216VG = typeof location === 'undefined' || !/[?&]k1216vg=0(&|$)/.test(location.search);
const VGEO_MAX = K1216VG ? 256 : 12;   // 前：一つの戦に出る家と段の組はおよそ十まで
export const VGEO_STAT = { miss: 0, hit: 0 };
export function vgeoClear() { if (K1216VG) VGEO.clear(); }
// 束（crowd_vat.js addShape）に載せて答え（userData.vatMemo）を覚えた後は、色・uv の配列は二度と読まれない（同じ戦の内は答えを返すだけ）。手放して小さく持つ
const SLIM1 = new THREE.BufferAttribute(new Float32Array(3), 3);
export function vgeoSlim(g) {
  if (!K1216VG || !g || g.userData.slim || !g.userData.vatMemo) return;
  g.userData.slim = true;
  for (const k of ['uv', 'color', 'col2', 'mtl']) if (g.attributes[k]) g.setAttribute(k, SLIM1);
}
// 12/11 クラウド F51（1.11 遠くの角ばった兵・小荷駄）：立って歩く小袖の男（K697T＝人夫・小荷駄）の中景の形。近い人の材質（k697ZMaterial の t の道）と同じ色の決めを
//   頂点の色へ写す（升 (2,1) 小袖・(3,1) 股引・(0,2) 鉢巻〔無い人は面ごと外す〕・(3,3) 帯・(1,2) 衿・(2,0) の首から下の肌は衣の色）。形・骨・絵は近い人と同じ物（k697t_lod の中の段）。
//   t：humans_runtime.js zaTint の答え { kos, hak, kata, obi }
// 形の鍵（被り物・袖・笠・胴の組み合わせ）
export const k697TShapeKey = (T, lv = 1) => 'k697t_' + lv + (T.kata ? 'k' : 'n') + (K1538 ? (T.ho ? 'h' : '') + (T.mk ? 'm' : '') + (T.ks ? 's' : '') + (T.dou ? 'd' : '') + (K1538HD && T.hd ? 'f' : '') + (T.km ? 'r' : '') + (T.ke ? 'e' : '') : '');
export function k697TVatGeo(t, plainUv, lv = 1) {
  f81Tick();
  const K = K697T, B = vatBase(lv, K); if (!B || !B.bx) return null;
  const P = atlasPx(K); if (!P) return null;
  const T = t || {}, hasK = T.kata ? 1 : 0, hasH = K1538 && T.ho ? 1 : 0, hasM = K1538 && T.mk ? 1 : 0, hasS = K1538 && T.ks ? 1 : 0, hasD = K1538 && T.dou ? 1 : 0, XE = +K1538_XE, YM = +K1538_YM, kc = lin(K1538_KASA), dc = lin(K1538_DO), hasF = K1538HD && T.hd ? 1 : 0, key = ['t', T.kos, T.hak, T.kata, T.obi, lv, hasH ? T.ho : 0, hasM, hasS, hasD, hasF, T.km ? 1 : 0, T.ke || 0].join('|');
  if (VGEO.has(key)) { const g0 = VGEO.get(key); VGEO.delete(key); VGEO.set(key, g0); VGEO_STAT.hit++; return g0; }
  VGEO_STAT.miss++;
  const n = B.n, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(B.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B.nrm, 3));
  const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = plainUv[0]; uv[i * 2 + 1] = plainUv[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(B.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(B.sw, 4));
  const kos = lin(T.kos ?? 0x5a4a3a), hak = lin(T.hak ?? 0x3a3430), kata = lin(T.kata || 0x3a3430), obi = lin(T.obi ?? 0x30251c), ho = lin(T.ho || 0xd6cfbc);
  const col = new Float32Array(n * 3), mtl = new Float32Array(n), cut = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const u = B.uvO[i * 2], v = B.uvO[i * 2 + 1];
    const x = Math.min(255, Math.max(0, Math.floor(u * 256))), y = Math.min(255, Math.max(0, Math.floor(v * 256))), o = (y * 256 + x) * 4;
    let r = s2l(P[o]), gg = s2l(P[o + 1]), b = s2l(P[o + 2]);
    const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b, tx = Math.floor(u * 4), ty = Math.floor(v * 4);
    let mk = 0;
    const set = (c, k) => { r = c.r * k; gg = c.g * k; b = c.b * k; };
    if (tx === 2 && ty === 1) { set(kos, K744ZERI ? Math.min(1.35, Math.max(0.55, l / 0.13)) * 0.35 + 0.65 : l / 0.13); if (hasM && Math.abs(B.bx[i]) > XE) cut[i] = 1; }
    else if (tx === 3 && ty === 1) set(hak, l / 0.041);
    else if (tx === 0 && ty === 2) { if (hasK) set(kata, l / 0.055); else cut[i] = 1; }
    else if (tx === 3 && ty === 3) set(obi, l / 0.046);
    else if (tx === 1 && ty === 2 && K744ZERI) set(kos, 0.62);
    else if (K1538 && tx === 0 && ty === 3) { if (hasH) set(ho, Math.min(1.2, Math.max(0.7, l / 0.212))); else cut[i] = 1; }   // K1538 頬かむり：被らない人は面ごと外す（近い人の材質は discard）
    else if (hasH && tx === 2 && ty === 3) cut[i] = 1;
    else if (hasS && tx === 2 && ty === 3 && B.by[i] > YM) cut[i] = 1;   // 笠の人の髷は笠の中
    else if (K1538 && tx === 2 && ty === 2 && k0102Q(u * 4, v * 4)) { const q = k0102Q(u * 4, v * 4); if (q === 1 ? T.km : T.ke) set(q === 1 ? kos : lin(T.ke), q === 1 ? 0.88 : 1); else cut[i] = 1; }   // K0102SO-b 僧兵の衣の裾と袈裟：着ない人は面ごと外す
    else if (K1538 && tx === 2 && ty === 2) { const ks = u * 4 - 2 < 0.5; if (ks ? hasS : hasD) set(ks ? kc : dc, 1); else cut[i] = 1; }   // 笠と腹巻の胴   // 被る人の髪と髷は布の下（近い人は bald で捨てる）
    else if (K1538 && tx === 3 && ty === 2) { if (hasM) set(kos, Math.min(1.2, Math.max(0.75, l / 0.036)) * 0.86); else cut[i] = 1; }   // 巻き上げた袖の輪
    else if (tx === 2 && ty === 0 && K744SODE && B.by[i] > 0.24 && B.by[i] < 1.65 + (Math.abs(B.bx[i]) > 0.12 ? 0.06 : 0) && Math.abs(B.bx[i]) < (hasM ? XE : 0.72)) {
      set(B.by[i] > 0.98 ? kos : hak, 0.82);
      if (Math.abs(B.bx[i]) < 0.12 && B.by[i] > 1.634) { r = 0.60; gg = 0.56; b = 0.48; }
    }
    else if (hasF && tx === 1 && ty === 3) cut[i] = 1;   // K1538 裸足：足の裏の藁の殻を外す
    else if (K1538HD && tx === 2 && ty === 0 && B.by[i] < 0.2) {   // K1538 足：草鞋の人は藁と緒、裸足の人は肌のまま。どちらも地に近い肌は土の色（近い人の材質 K1538HD_F と同じ決め）
      const f = hasF ? 0 : B.ft[i];
      if (f === 1) { r = 0.46; gg = 0.36; b = 0.18; } else if (f === 2) { r = 0.36; gg = 0.27; b = 0.13; }
      else { const k = Math.min(1, Math.max(0, B.by[i] / 0.16)), e = k * k * (3 - 2 * k); r *= 0.62 + 0.38 * e; gg *= 0.54 + 0.46 * e; b *= 0.44 + 0.56 * e; mk = 2;
        if (f === 3 && B.by[i] < 0.12) { r = r * 0.55 + 0.36 * 0.45; gg = gg * 0.55 + 0.27 * 0.45; b = b * 0.55 + 0.13 * 0.45; } }   // 草鞋の人の足の甲：束は頂点が粗く緒の線が出ない＝甲を緒の色へ半分寄せて、遠目に裸足の人と色で分かれるように
    }
    else if (tx < 2 && ty < 2 || tx === 2 && ty === 0 || tx === 3 && ty === 0) mk = 2;   // 顔・肌・目（足軽の束と同じ番）
    col[i * 3] = Math.min(1, r); col[i * 3 + 1] = Math.min(1, gg); col[i * 3 + 2] = Math.min(1, b); mtl[i] = mk;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('col2', new THREE.BufferAttribute(col, 3)); g.setAttribute('mtl', new THREE.BufferAttribute(mtl, 1));
  // 鉢巻の無い人は、鉢巻の升の面を外す（近い人の材質は discard）
  let ix = B.ix;
  if (!hasK || K1538) { const keep = []; for (let q = 0; q < ix.length; q += 3) if (!cut[ix[q]] && !cut[ix[q + 1]] && !cut[ix[q + 2]]) keep.push(ix[q], ix[q + 1], ix[q + 2]); ix = Uint16Array.from(keep); }
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.userData.shapeKey = k697TShapeKey(T, lv); g.userData.k697 = true;
  // 12/23 F81（1.11 平たい顔・?f81kao=1）：小袖の男の束は頂点の色だけで、近い人が使う同じ体の絵の皺・法線が無く、胴も顔も起伏の無い面だった（長島の舟の門徒・越前）。
  //   本当の絵の座標を u+2 で渡し、束の材質がその体の色の絵の細かい濃淡と法線の絵を読む（crowd_vat.js の顔の升と同じ道・体じゅう）。絵は近い人と同じ物
  if (f81On()) {
    let mm = null; K.src?.traverse((o) => { if (!mm && o.isMesh && o.material && o.material.map) mm = o.material; });
    if (mm) { for (let i = 0; i < n; i++) { uv[i * 2] = B.uvO[i * 2] + 2; uv[i * 2 + 1] = B.uvO[i * 2 + 1]; } g.attributes.uv.needsUpdate = true; g.userData.faceTex = mm.map; g.userData.f81aux = { n: mm.normalMap || null, o: mm.aoMap || null, whole: true }; }
  }
  VGEO.set(key, g);
  while (VGEO.size > VGEO_MAX) VGEO.delete(VGEO.keys().next().value);
  return g;
}
// 12/23 F81（1.11 平たい顔・?f81kao=1・kaito 12/06 の決まりどおりコードで形は組まない）：携帯の束は中の段（3,000 三角）で、顔の升の面が粗く、
//   目のくぼみ・鼻・頬の起伏の無い平たい面だった。Blender で作った近い段（lod0・同じ形の細かい物）の顔の升の面だけを中の段の体へ差し込む。
//   中の段の顔の升の面（三点とも升の内）を外し、近い段の顔の升の面（三点とも升の内）を足す（重さ：足すのは顔の升の内だけ）
const VMIX = new WeakMap();
export const VMIX_STAT = { faceTris1: 0, faceTris0: 0 };
function vatBaseMix(K) {
  if (VMIX.has(K)) return VMIX.get(K);
  const B1 = vatBase(1, K), B0 = vatBase(0, K), FB = K.faceBox ? K.faceBox() : null;
  if (!B1 || !B0 || !FB) return B1;
  const inF = (B, o) => { const u = B.uvO[o * 2], w = B.uvO[o * 2 + 1]; return u >= FB[0] && u <= FB[2] && w >= FB[1] && w <= FB[3]; };
  const keep1 = [], add0 = [];
  for (let t = 0; t < B1.ix.length; t += 3) { const a = B1.ix[t], b = B1.ix[t + 1], c = B1.ix[t + 2]; if (inF(B1, a) && inF(B1, b) && inF(B1, c)) VMIX_STAT.faceTris1++; else keep1.push(a, b, c); }
  const map0 = new Map();
  for (let t = 0; t < B0.ix.length; t += 3) { const a = B0.ix[t], b = B0.ix[t + 1], c = B0.ix[t + 2]; if (inF(B0, a) && inF(B0, b) && inF(B0, c)) { for (const q of [a, b, c]) { if (!map0.has(q)) map0.set(q, B1.n + map0.size); add0.push(map0.get(q)); } VMIX_STAT.faceTris0++; } }
  const n = B1.n + map0.size, cat = (A1, A0, k, T) => { const out = new T(n * k); out.set(A1); for (const [q, o] of map0) for (let j = 0; j < k; j++) out[o * k + j] = A0[q * k + j]; return out; };
  const R = { n, pos: cat(B1.pos, B0.pos, 3, Float32Array), nrm: cat(B1.nrm, B0.nrm, 3, Float32Array), uvO: cat(B1.uvO, B0.uvO, 2, Float32Array), si: cat(B1.si, B0.si, 4, Uint16Array), sw: cat(B1.sw, B0.sw, 4, Float32Array),
    ft: cat(B1.ft, B0.ft, 1, Uint8Array), by: cat(B1.by, B0.by, 1, Float32Array), bx: cat(B1.bx, B0.bx, 1, Float32Array), ks: B1.ks && B0.ks ? cat(B1.ks, B0.ks, 1, Float32Array) : null,
    ix: Uint16Array.from([...keep1, ...add0]) };
  VMIX.set(K, R);
  return R;
}
// 家ごとの中景の形（crowd_vat.js の addShape へ渡す。形の鍵は一つ＝形は全員で一つ、色だけ家ごと）。plainUv：兵の絵の無地の所
//   lv：1 中の段（3,000）・0 近い段（12,000。パソコンの束の 15m 内）
export const vatBaseOf = (lv, K) => vatBase(lv, K);   // 試し（tools/_k0101_vatfix.test.mjs）
const VFIX = new WeakMap();
function vatFixOf(B, K) {
  let R = VFIX.get(B); if (R && R.K === K) return R;
  // at：頂点 → 絵の升の番（同じ升・同じ笠の印の頂点は同じ色）。rep：その升の代わりの頂点。v：色と材質。fix：家の色に依らない升（一度だけ計算する）
  const at = new Uint16Array(B.n), ids = new Map(), rep = [], fix = [];
  for (let i = 0; i < B.n; i++) {
    const u = B.uvO[i * 2], w = B.uvO[i * 2 + 1], ks = B.ks && B.ks[i] > 0.5 ? 1 : 0;
    const x = Math.min(255, Math.max(0, Math.floor((u - Math.floor(u)) * 256))), y = Math.min(255, Math.max(0, Math.floor((w - Math.floor(w)) * 256))), k = (y * 256 + x) * 2 + ks;
    let q = ids.get(k); if (q === undefined) { q = rep.length; ids.set(k, q); rep.push(i); fix.push(K.vatFix(u, w, ks) ? 1 : 0); }
    at[i] = q;
  }
  R = { K, at, rep: Uint32Array.from(rep), fix: Uint8Array.from(fix), v: new Float32Array(rep.length * 4), n: 0 }; VFIX.set(B, R); return R;
}
function vatFixRun(B, K, T, col, mtl) {
  const R = vatFixOf(B, K), { at, rep, fix, v } = R, c = [0, 0, 0];
  for (let q = 0; q < rep.length; q++) {
    if (R.n && fix[q]) continue;
    const i = rep[q], mk = K.vatCol(B.uvO[i * 2], B.uvO[i * 2 + 1], T, c, B.ks ? B.ks[i] : 0), o = q * 4;
    v[o] = c[0]; v[o + 1] = c[1]; v[o + 2] = c[2]; v[o + 3] = mk + mk * 8 + 0.35 * 0.9;
  }
  R.n++;
  for (let i = 0; i < B.n; i++) { const o = at[i] * 4, j = i * 3; col[j] = v[o]; col[j + 1] = v[o + 1]; col[j + 2] = v[o + 2]; mtl[i] = v[o + 3]; }
}
export function k697VatGeo(tint, plainUv, lv = 1, K = K697, mix = false) {
  const B = f81On() && mix && lv === 1 && K.faceBox ? vatBaseMix(K) : vatBase(lv, K); if (!B) return null;
  const T = tint || {}, key = [K.vkey || (K.samurai ? 's' : 'a'), T.lac, T.lace, T.hat, T.cloth, lv, B !== vatBase(lv, K) ? 'f81' : ''].join('|');
  if (VGEO.has(key)) { const g0 = VGEO.get(key); VGEO.delete(key); VGEO.set(key, g0); VGEO_STAT.hit++; return g0; }
  VGEO_STAT.miss++;   // 使った物を新しい側へ（下の上限で古い家から外す）
  const g = new THREE.BufferGeometry(), n = B.n;
  g.setAttribute('position', new THREE.BufferAttribute(B.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B.nrm, 3));
  const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = plainUv[0]; uv[i * 2 + 1] = plainUv[1]; }
  // 束07（12/18 kaito「兵の顔がのっぺらぼう」・iPhone）：携帯は目の前の兵も束（頂点の色だけ）で、中の段の頭は頂点が少なく目・眉・口が描けなかった。
  //   頭の島（Blender で焼いた具足の絵の顔の升）の頂点だけ、本当の絵の座標を u+2 で渡し、束の材質がその絵（近い人と同じ絵・新しい絵は作らない）から目鼻を読む。?k1218kao=0 で前
  const FB = K1218KAO && K.faceBox ? K.faceBox() : null;
  if (FB) { for (let i = 0; i < n; i++) { const u0 = B.uvO[i * 2], w0 = B.uvO[i * 2 + 1]; if (u0 >= FB[0] && u0 <= FB[2] && w0 >= FB[1] && w0 <= FB[3]) { uv[i * 2] = u0 + 2; uv[i * 2 + 1] = w0; } } g.userData.faceTex = K.faceTex; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(B.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(B.sw, 4));
  const col = new Float32Array(n * 3), mtl = new Float32Array(n), c = [0, 0, 0];
  // 1/01 一コマの山（?k0101y=0 で前）：新しい姿の色を作るたびに、家の色に依らない頂点（顔・手・足・金具）まで計算し直していた（侍一人 4〜5ms）。答えは同じなので形ごとに覚え、同じ絵の升の頂点は一度だけ計算する
  if (K0101Y && K.vatCol && K.vatFix) vatFixRun(B, K, T, col, mtl);
  else for (let i = 0; i < n; i++) { let mk = K.vatCol ? K.vatCol(B.uvO[i * 2], B.uvO[i * 2 + 1], T, c, B.ks ? B.ks[i] : 0) : vatColor(B.uvO[i * 2], B.uvO[i * 2 + 1], T, c, K, B.by[i]); if (!K.vatCol && mk === 2 && B.ft[i]) { const f = B.ft[i]; if (f === 3) { c[0] = 0.55; c[1] = 0.52; c[2] = 0.45; } else { const k = f === 1 ? 1 : 0.8; c[0] = 0.46 * k; c[1] = 0.36 * k; c[2] = 0.18 * k; } mk = f === 3 ? 0 : 6; } col.set(c, i * 3); mtl[i] = mk + mk * 8 + 0.35 * 0.9; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('col2', new THREE.BufferAttribute(col, 3)); g.setAttribute('mtl', new THREE.BufferAttribute(mtl, 1));
  g.setIndex(new THREE.BufferAttribute(B.ix, 1));
  g.userData.shapeKey = (K.vkey ? 'k2' + K.vkey + '_' : K.samurai ? 'k697s_' : 'k697_') + lv + (B.ix.length !== (vatBase(lv, K)?.ix.length) ? 'f81' : ''); g.userData.k697 = true; if (B !== vatBase(lv, K)) g.userData.f81mix = true;
  VGEO.set(key, g);
  // K481 cloud-28：家ごとの形の控えが戦をまたいで増え続けた（6戦で 16→52MB）。古い家から外す（使っている兵の形はそのまま。次に要れば作り直す）
  while (VGEO.size > VGEO_MAX) VGEO.delete(VGEO.keys().next().value);
  return g;
}
