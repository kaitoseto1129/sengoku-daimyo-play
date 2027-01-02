// 人の処理：本物の甲冑。外部向けの入口は humans.js。
import { COMPILE } from './humans_face_materials.js';
import { nearSurfaceMaterial } from './humans_near_surface.js';
import { k1849Kuwa } from './k1849_kuwa.js';
import { F95KABUTO } from './f95_hero.js';
import { F95_KABUTO_FIT } from './f95_kabuto_fit.js';
import { loadSkins } from './skin_load.js';
import { HUM, preparationFrame, prepBody, prepHead, prepHeadMH, v0, v1, v2, SRC, qualityKeeper, attachBody, isNamed, isSohei, restMatrix, humanBoneMap } from './humans_shared.js';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, texOr, textureAtMost, compressedTex } from './bin_assets.js';
import { OKE_VAR } from './gusoku_vars.js';
import * as THREE from 'three';
import { moptTier } from './mopt_lod.js';   // K1377（?k1377b）
import { S as SETTINGS } from './settings.js';
// 模様と色を保ち、鉄・布・革を共通の軽い照明で描く。形と骨には触れない。
// pbr：近くの細かい甲冑（本人・名のある武将・物頭の近い形）だけは、軽い設定でも写真の作り（PBR：空の映り込み・漆の深い照り・金具の金属）で描く。
//   数は限られる（細かい形は近い数人だけ）ので重さはほぼ同じ。遠い兵・群れは軽い照明のまま（10/28 kaito「イラストすぎる」）
const NEAR_PBR = true;
function armorMaterial(opts, pbr = false) {
  if (!SETTINGS.simpleMaterials || (pbr && NEAR_PBR && !globalThis.__noPbr)) return new THREE.MeshStandardMaterial(opts);
  const { roughness, metalness, envMapIntensity, normalMap, normalScale, ...rest } = opts;
  return new THREE.MeshPhongMaterial({ ...rest, shininess: 18, specular: 0x333333 });
}
import { prepHand } from './humans_hands.js';
import { bodyLoGeo, BSPH } from './humans_lod.js';
import { lighterGeo } from './qem_index.js';
import { GENERALS, haoriFold } from './units.js';
import { HAORI_DRAPE } from './units_model.js';
import { namedKacchu, namedCrestGeometry } from './named_kacchu.js';
import { realCrestGeometry, isRealCrest, furMaterial } from './kabuto_real.js';
import { isMaedate } from './kabuto_maedate.js';
import { hachiGeo, MY_FUKI, maeGeo, maeMon, maeMat, tareru, kabuse } from './k1840_kata.js';   // K1840：大名が自分で作る兜の鉢
import { iroHachi, iroHyo, tachiGeo, monBan, bowlOf, setOldCrest } from './k1861_kata.js';   // K1861 自由な兜
import { buildBands } from './gusoku_bands.js';
import { unitContour } from './units_model.js';
import { c2Body } from './k1756c2.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { WET } from './world.js';
import { GRIME, FP_CUT, FP_HAND } from './humans_materials.js';
import { drawMon } from './textures.js';
import { KEBIKI_PH } from './people_tex.js';
import { loadMocap } from './humans_mocap.js';
import { prepareRealBody } from './humans_crowd_body.js';
const F76KB = typeof location !== 'undefined' && /[?&]f76kfrag=([a-z0-9,]*)/.test(location.search) && /^(1|.*\bkb\b.*)$/.test(location.search.match(/[?&]f76kfrag=([a-z0-9,]*)/)[1]);   // =1 で三つ全部・=k2,kao,kb で一つずつ（確かめ用）   // 12/25 F76（?f76kfrag=1・既定切・近寄りで画素が変わる所があったので ?f76frag から分けた）：兜の塗りの同じ絵の二度読みを一度に
     // 実写の顔の形と絵
let loading = null;

// ---------------- 読み込み ----------------
// 12/28 T8（K1753・?k1753=1）：通信で読み損ねた人・具足を、もう一度読めるようにする（読めた物には触らない）
export function retryBody() {
  if (HUM.failed && !HUM.ready) { loading = null; HUM.failed = false; }
  if (DOMARU.failed && !DOMARU.ready) { dmLoading = null; DOMARU.failed = false; }
}
function loadHumans() {
  if (loading) return loading;
  if (typeof location !== 'undefined' && (window.__norender === true || /[?&]norender/.test(location.search))) { HUM.on = false; return (loading = Promise.resolve()); }
  loading = (async () => {
    const L = new GLTFLoader();
    // .glb は公開の場所に置けないので、base64 の文字にした .js（tools/glb2js.mjs で作る）を読んで、ここで元に戻す
    // 生の bytes（src/bin/<名>.bin。無ければ base64 の asset_<名>.js）を読んで GLB に
    const glb = async (name) => {
      const buf = await assetBytes(name);
      await preparationFrame();
      return L.parseAsync(buf.buffer, '');
    };
    // 頭：MakeHuman の写実の頭（CC0。アジアの顔と肌・年と顔の形の作り分け。tools/mhhead.mjs）。?leehead で前の実写スキャンの頭
    const lee = window.__leehead === true || /[?&]leehead/.test(location.search);
    // 体：MakeHuman の写実の体（CC0。アジアの男の形と手。骨と動きは見本の体のまま。tools/mhbody.mjs）。?soldierbody か読めなければ見本の体
    const oldBody = window.__soldierbody === true || /[?&]soldierbody/.test(location.search);
    const sol = await (oldBody ? Promise.reject(new Error('old')) : glb('mhbody')).catch(() => glb('soldier'));
    prepBody(sol);
    // ASTC の使える機械（iPhone）は、体の絵（1024角）を前もって縮めた物（tools/astc_js.mjs）に替える。GPU の記憶 5.3MB → 1.3MB
    if (sol.scene.userData.mhbody && SRC.tex) {
      const c = await compressedTex('mhbody_col', { srgb: true, anisotropy: SRC.tex.anisotropy || 4 }).catch(() => null);
      if (c) { c.wrapS = SRC.tex.wrapS; c.wrapT = SRC.tex.wrapT; SRC.tex.image?.close?.(); SRC.tex.dispose(); SRC.tex = c; }
    }
    loadMocap();   // 録った動き（小さい。待たずに裏で読む）
    await preparationFrame();
    const head = await glb(lee ? 'head' : 'mhhead');
    const tl = new THREE.TextureLoader();
    // 本人の写実の手。体と頭の展開を終えてから読む。
    const hand = await glb('mhhand').catch(() => null);
    if (hand) await texOr('mhhand_col', new URL('../assets/mh/hand_skin.jpg', import.meta.url).href).then((t) => prepHand(hand, t)).catch(() => {});
    if (lee) {
      const [col, nrm, spec] = await Promise.all(['Map-COL.jpg', 'Infinite-Level_02_Tangent_SmoothUV.jpg', 'Map-SPEC.jpg'].map((f) => tl.loadAsync(new URL('../assets/head/' + f, import.meta.url).href)));
      for (const t of [col, nrm, spec]) { t.flipY = false; t.anisotropy = 4; }
      col.colorSpace = THREE.SRGBColorSpace;
      prepHead(head, col, nrm, spec);
    } else {
      const sk = await loadSkins((u) => tl.loadAsync(u), ['young', 'mid', 'old'].map((f) => new URL('../assets/mh/skin_' + f + '.jpg', import.meta.url).href));   // 12/31：一枚欠けても人を止めない（skin_load.js）
      prepHeadMH(head, sk);
    }
    // 簡易具足で人を作って貸出枠へ残さないよう、甲冑も支度中に読み終える。
    await loadDomaru();
    await loadKabuto();
    // 中景・遠景の兵の体と頭（humans_crowd_body.js）：面を減らすのは別の糸で、待つのは一度だけ
    await prepareRealBody();
    HUM.ready = true;
  })().catch((e) => { HUM.failed = true; HUM.err = String(e && e.stack || e).slice(0, 400); console.warn('骨の入った人を読めませんでした（今の形で描きます）', e); });
  return loading;
}

// ---------------- 本物の胴丸（甲冑一揃いの3Dスキャン） ----------------
// 博物館に飾られた本物の胴丸（胴・袖・草摺・佩楯・籠手・脛当・兜・面頬）を、着ている人形の顔と手ごと、骨の入った人に着せる
// ・形：assets/domaru_lite/domaru.glb（tools/domaru.mjs で台と槍を取り、約2万8千・1万6千・8千面に減らし、量子化と骨の重みを付けた物）。同梱の形を読む
// ・作者表記（CC BY 4.0）：This work is based on "Armadura Samurai Do-maru, BMVB" by Giravolt（docs/CREDITS.md）
// ・人形は腕を下ろして立っているので、骨をその姿に合わせた「着せる時の立ち姿」を作り、そこからの動きで甲冑を動かす
// crowd：侍・騎馬武者・武将（兵）にも着せる（人形の兜と顔は描かず、兵ごとの兜と顔を付ける）
// hiCap：細かい形（胴丸hi 約2.8万面・兜hi 約1.6万面）を同時に出す人数の上限（カメラに近い順。名のある武将と本人は数えず必ず細かい形）
const DOMARU = { on: true, kebiki: true, ready: false, failed: false, near: 17, crowd: true, hiCap: 40, hiNear: 3.5, midNear: 8, loanNear: 3, kbNear: 4 };
let DM = null;
let dmLoading = null;
function loadDomaru() {
  if (dmLoading) return dmLoading;
  dmLoading = (async () => {
    const buf = await assetBytes('domaru');
    const tl = new THREE.TextureLoader();
    const [gl, col, nrm] = await Promise.all([
      new GLTFLoader().parseAsync(buf.buffer, ''),
      ...['domaru_col', 'domaru_nrm'].map((n) => texOr(n, new URL('../assets/domaru_lite/' + n + '.jpg', import.meta.url).href, { srgb: /col$/.test(n), anisotropy: /col$/.test(n) ? 8 : 4 })),
    ]);
    const geo = {};
    gl.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, p = g.attributes.position;
      // 量子化の節の倍率を形へ戻す。骨の逆行列は従来のメートルのまま共有する。
      if (p.array instanceof Int16Array) {
        const a = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) * o.scale.x; a[i * 3 + 1] = p.getY(i) * o.scale.y; a[i * 3 + 2] = p.getZ(i) * o.scale.z; }
        g.setAttribute('position', new THREE.BufferAttribute(a, 3));
        g.computeBoundingBox(); g.computeBoundingSphere();
      }
      geo[o.name] = g;
    });
    const levels = ['hi', 'mid', 'lo'].filter(k => geo[k]);
    for (const k of levels) {
      const g = geo[k];
      g.setAttribute('skinIndex', g.getAttribute('_joints')); g.setAttribute('skinWeight', g.getAttribute('_weights'));
      g.deleteAttribute('_joints'); g.deleteAttribute('_weights');
    }
    const ex = gl.parser.json.extras || {};
    // 前腕・手と胴（腰・脚）にまたがる三角は外す：人形は腕を下ろして前腕が胴に触れているので、腕を上げると細く伸びて線に見える
    for (const k of levels) {
      const g = geo[k], J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), I = g.index;
      const grp = (i) => { let bi = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (w > bw) { bw = w; bi = J.getComponent(i, c); } } const n = ex.bones[bi] || ''; return /ForeArm|Hand/.test(n) ? n[0] : /Arm/.test(n) ? 'a' : /Shoulder/.test(n) ? 's' : 'b'; };
      const lgrp = (i) => { let bi = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (w > bw) { bw = w; bi = J.getComponent(i, c); } } const n = ex.bones[bi] || ''; return /UpLeg/.test(n) ? n[0] + 'T' : /Leg|Foot|Toe/.test(n) ? n[0] + 'S' : /Arm|Shoulder|Hand/.test(n) ? 'A' : 'B'; };
      const keep = [];
      for (let t = 0; t < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2);
        const s = new Set([grp(a), grp(b), grp(c)]);
        if ((s.has('R') || s.has('L')) && (s.has('b') || (s.has('R') && s.has('L')))) continue;
        // 二の腕と胴にまたがる長い三角（袖の紐など）も、腕を上げると伸びるので外す。肩（鎖骨）の骨に付いた三角は残す
        //   （11/8 肩の骨も二の腕と数えて肩上・袖の付け根の三角を外していたので、肩板の縁がぎざぎざに欠けていた。肩は腕を上げてもほとんど動かない）
        // 11/1 足軽の黒い長い三角：左右の脚・腿と脛・胴と脛にまたがる草摺と佩楯の三角は、歩く・膝をつく・馬に乗ると細く長く伸びる
        const lg = [lgrp(a), lgrp(b), lgrp(c)];
        if ((lg.includes('LT') || lg.includes('LS')) && (lg.includes('RT') || lg.includes('RS'))) continue;
        if (lg.includes('LS') || lg.includes('RS')) {
          const sh = lg.includes('LS') ? 'L' : 'R';
          if (lg.includes(sh + 'T') || lg.includes('B')) { const P_ = g.attributes.position, e = Math.max(v0.fromBufferAttribute(P_, a).distanceTo(v1.fromBufferAttribute(P_, b)), v0.distanceTo(v2.fromBufferAttribute(P_, c)), v1.distanceTo(v2)); if (e > 0.04) continue; }
        }
        if (s.has('a') && s.has('b')) { const P_ = g.attributes.position, e = Math.max(v0.fromBufferAttribute(P_, a).distanceTo(v1.fromBufferAttribute(P_, b)), v0.distanceTo(v2.fromBufferAttribute(P_, c)), v1.distanceTo(v2)); if (e > 0.05) continue; }
        keep.push(a, b, c);
      }
      g.setIndex(keep);
    }
    // 一般兵は共通の1024角。本人・名将の2048角と形・法線はそのまま保つ。
    // 中遠景は既存の縮小段を描画器が選ぶ。毎コマの距離判定・材質の交換を足さない。
    const crowdCol = await textureAtMost(col, 1024);
    // 御貸具足は兜・顔を別に描く。隠す頭は絵の処理で捨てず、共有の形から一度だけ外す。
    const head = ex.bones.indexOf('Head');
    const withoutHead = (g) => {
      const J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, keep = [];
      const hidden = (v) => {
        let weight = 0;
        for (let c = 0; c < 4; c++) if (J.getComponent(v, c) === head) weight += W.getComponent(v, c);
        return weight > 0.02;
      };
      // 11/8 肩板の縁のぎざぎざ：人形の兜の錣（肩へ垂れた威の板）は頭の骨に付く。三つの頂点が全部頭の三角だけを外していたので、
      //   境の三角（一つ二つが頭）が肩の上に欠けた歯のように残り、朱と白の威の切れ端が袖の縁のぎざぎざに見えた。頭に少しでも付く三角は外す
      for (let t = 0; t < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2);
        if (!hidden(a) && !hidden(b) && !hidden(c)) keep.push(a, b, c);
      }
      const out = new THREE.BufferGeometry();
      out.attributes = { ...g.attributes }; out.setIndex(keep);
      out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
      return out;
    };
    DM = { hi: geo.hi, mid: geo.mid || geo.lo, lo: geo.lo, stand: geo.stand, bones: ex.bones, joints: ex.joints, col, crowdCol, nrm, inv: null,
      loanMid: withoutHead(geo.mid || geo.lo), loanLo: withoutHead(geo.lo), far: bodyLoGeo(geo.lo, 1 / 48) || geo.lo };
    keepCpuGeo(DM.hi); keepCpuGeo(DM.lo); keepCpuGeo(DM.loanLo);   // 胴の帯（buildBands）と遠い胴の面減らし（lighterGeo）が読む
    // 11/22 K626：具足の手足（gusoku_scan.js limbsOf）は中の形・借りた中の形・遠い形も CPU で読む。手放すと最初の着せで GPU から読み戻し、描き終わりを 0.2 秒待った（設楽原の下稽古）
    keepCpuGeo(DM.mid); keepCpuGeo(DM.loanMid); keepCpuGeo(DM.far);
    DOMARU.ready = true;
  })().catch((e) => { DOMARU.failed = true; DOMARU.err = String(e && e.stack || e).slice(0, 400); console.warn('本物の胴丸を読めませんでした（今の形で描きます）', e); });
  return dmLoading;
}

// 11/18 K365：後で CPU で読む型（胴の帯を作る胴丸・遠い兜の面減らし）は GPU へ送った後も CPU の写しを手放さない（main.js の keepCpu）
export function keepCpuGeo(g) { if (!g) return; for (const k in g.attributes) g.attributes[k].keepCpu = true; if (g.index) g.index.keepCpu = true; }
// 本物の兜の3Dスキャン（名のある武将の兜。胴丸の人形の兜と入れ替える）
// ・形：assets/kabuto_lite/kabuto.glb（tools/kabuto_watt.mjs でワット館の兜のスキャンの鍬形を外し、約1万6千面と約3千面に減らした物。10/28 までは tools/kabuto.mjs のコペンハーゲンの兜）。src/asset_kabuto.js に base64 で入れてある
// ・作者表記（CC BY 4.0）：This work is based on "Samurai helmet" by The Watt Institution（ワット館の兜。docs/CREDITS.md）
// ・形の座標：錣の裾が y=0、鉢の軸が x=z=0、前が +z、1 = 1m。頭の骨（Head）の立ち姿の位置から KB_FIT だけずらしてかぶせる
// on：ワット館の兜のスキャンをかぶせる
const KABUTO = { on: true, ready: false, failed: false };
// 11/5 kaito 九の6「顔の形に対して兜が外にブカッと付けただけ」：1.04 倍では鉢と吹返しが顔の倍を超えて張り出した。
//   鉢が頭に沿う 0.95 倍へ締め、眉庇の高さ（形の y 約 0.16）は前と同じ所に残すよう、縮めた分だけ上げる
// 11/8 critic60 関ヶ原（九6「兜が黒いバケツのように大きく頭でっかち」）：0.95 から一回り小さく。高さは同じ式で縮めた分だけ下げる
const KB_FIT = { y: -0.03 + 0.16 * (1.04 - 0.91), z: 0.012, s: 0.91 };
let KB = null;
let kbLoading = null;
function loadKabuto() {
  if (kbLoading) return kbLoading;
  kbLoading = (async () => {
    const buf = await assetBytes('kabuto');
    const [gl, col] = await Promise.all([
      new GLTFLoader().parseAsync(buf.buffer, ''),
      texOr('kabuto_col', new URL('../assets/kabuto_lite/kabuto_col.jpg', import.meta.url).href, { srgb: true, anisotropy: 8 }),
    ]);
    const geo = {};
    // 兜の形の向き：前のコペンハーゲンのスキャンは前が +x へ約27°回っていた（rotY -0.47）。今のワット館の兜（tools/kabuto_watt.mjs）は正面が +z（rotY 0）
    const kx = gl.parser.json.extras || {}, rotY = kx.rotY ?? -0.47;
    gl.scene.traverse((o) => { if (o.isMesh) { if (rotY) o.geometry.rotateY(rotY); kbHineno(o.geometry, kx.rim ? kx.rim[0] : 0.124); o.geometry.computeVertexNormals(); geo[o.name] = o.geometry; } });
    // 鉢の前の龍を潰す形は、龍のあるスキャンの時だけ（ワット館の兜には龍が無い）
    const hiN = kx.flat === false ? geo.hi : kbFlatten(geo.hi), loN = kx.flat === false ? geo.lo : kbFlatten(geo.lo);
    for (const g of [geo.hi, geo.lo]) g.setAttribute('kbFlat', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    // 鉢の縁の高さ（x）と吹返しの上下（y・z）。前の兜は 0.124・0.118〜0.24、ワット館の兜は glb の extras
    const rim = new THREE.Vector3(...(kx.rim || [0.124, 0.118, 0.24]));
    KB = { hi: geo.hi, lo: geo.lo, hiN, loN, col, mats: new Map(), fuki: kbFuki(geo.hi), menpo: null, rim, bowls: new Map() };
    for (const g of [geo.hi, geo.lo, hiN, loN]) keepCpuGeo(g);   // 遠い兜の面減らし（qem）が読む
    // 名のある武将の兜の材質を先に作っておく（戦の中で new しない）
    for (const nm of new Set([...Object.keys(GENERALS), ...Object.keys(KB_BY)])) { const st = kabutoStyle({ face: 'g:' + nm }); kabutoMat(st, !!st.mon && !!KB.fuki[0] && !!KB.fuki[1]); }
    KABUTO.ready = true;
    // Rodin で作った武将の兜（メトロポリタン美術館の筋兜・阿古陀形 16世紀を手本。docs/rodin_1107.md）。RODIN_KB の武将だけ。読めなければ今の兜のまま
    try {
      const rg = await new GLTFLoader().parseAsync((await assetBytes('rodin_busho_kabuto')).buffer, '');
      rg.scene.updateMatrixWorld(true);
      let g = null, mat = null; rg.scene.traverse((o) => { if (o.isMesh && !g) { g = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; if (at && !(at.array instanceof Float32Array)) { const n = at.itemSize, f = new Float32Array(at.count * n); for (let i = 0; i < at.count; i++) { f[i * n] = at.getX(i); f[i * n + 1] = at.getY(i); if (n > 2) f[i * n + 2] = at.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, n)); } } g.applyMatrix4(o.matrixWorld); mat = o.material; } });
      g.computeBoundingBox(); const bb = g.boundingBox, s = RODIN_KB_W / (bb.max.x - bb.min.x);
      g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(s, s, s); g.computeBoundingSphere();
      mat.metalness = 0.3; mat.roughness = 0.5;
      KB.rodin = { geo: g, mat }; keepCpuGeo(g);
    } catch (e) { console.warn('Rodin の兜を読めませんでした（今の兜で描きます）', e); }
    // Lupa（Tripo H3.1）で作った黒漆の筋兜・金の鍬形（11/13 kaito の Pro 契約・台帳 K061・K062「騎馬武者の兜の形が変」）。
    //   名の無い騎馬の侍（騎馬武者）にかぶせる。形は reports/lupa/kabuto_suji_kuwagata.glb を絵 1024 の JPEG に縮めて meshopt で包んだ物（asset_lupa_kabuto_kuro）。読めなければ今の兜のまま
    if (LUPA_TEXT_KB) try {
      const lg = await new GLTFLoader().parseAsync((await assetBytes('lupa_kabuto_kuro')).buffer, '');
      lg.scene.updateMatrixWorld(true);
      let g = null, mat = null; lg.scene.traverse((o) => { if (o.isMesh && !g) { g = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; if (!at) continue; const n = at.count, isz = at.itemSize, arr = new Float32Array(n * isz); for (let i = 0; i < n; i++) { arr[i * isz] = at.getX(i); if (isz > 1) arr[i * isz + 1] = at.getY(i); if (isz > 2) arr[i * isz + 2] = at.getZ(i); if (isz > 3) arr[i * isz + 3] = at.getW(i); } g.setAttribute(k, new THREE.BufferAttribute(arr, isz)); } g.applyMatrix4(o.matrixWorld); mat = o.material; } });   // 量子化・interleaved の属性を普通の float に戻す（meshopt の形）
      if (!g || !mat) throw new Error('形が無い');
      g.rotateY(LUPA_KB_ROT);   // 切り出した兜の正面は +x（メトロポリタン美術館の二枚胴具足の写真から作った Lupa Image・K283）。-90° で +z へ
      g.computeBoundingBox(); const bb = g.boundingBox, s = LUPA_KB_W / (bb.max.x - bb.min.x);
      g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(s, s, s);
      lupaDome(g);
      g.computeVertexNormals(); lupaDomeNormals(g); g.computeBoundingSphere();
      mat.metalness = 0.35; mat.roughness = 0.45; if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; }
      KB.lupa = { geo: g, mat }; keepCpuGeo(g);
    } catch (e) { console.warn('Lupa の兜を読めませんでした（今の兜で描きます）', e); }
    // 面頬（denis_cliofas「Menpō - Samurai Mask」CC BY 4.0）：名のある武将で面頬を付ける人に。読めなければ今の打ち出しの面頬のまま
    try {
      const mbuf = await assetBytes('menpo');
    // K257：写真一枚から作った頭形兜（メトロポリタン美術館 22097「Helmet (Kabuto)」17世紀初・CC0 の正面写真 → 手元の TripoSG（MIT）で形 → 写真を正面から貼る）。
    //   名の無い徒歩の侍の半分にかぶせる（兜の顔ぶれに幅）。読めなければ今の兜のまま
    try {
      const tg = await new GLTFLoader().parseAsync((await assetBytes('tsg_kabuto_zunari')).buffer, '');
      tg.scene.updateMatrixWorld(true);
      let g = null, mat = null; tg.scene.traverse((o) => { if (o.isMesh && !g) { g = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; if (!at) continue; const n = at.count, isz = at.itemSize, arr = new Float32Array(n * isz); for (let i = 0; i < n; i++) { arr[i * isz] = at.getX(i); if (isz > 1) arr[i * isz + 1] = at.getY(i); if (isz > 2) arr[i * isz + 2] = at.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(arr, isz)); } g.applyMatrix4(o.matrixWorld); mat = o.material; } });
      if (!g || !mat) throw new Error('形が無い');
      g.rotateY(TSG_KB_ROT);
      g.computeBoundingBox(); const bb = g.boundingBox, s = TSG_KB_W / (bb.max.x - bb.min.x);
      g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(s, s, s); g.computeVertexNormals(); g.computeBoundingSphere();
      mat.metalness = 0.25; mat.roughness = 0.32; mat.transparent = false; mat.alphaTest = 0; if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; }
      KB.tsg = { geo: g, mat }; keepCpuGeo(g);
    } catch (e) { console.warn('写真の頭形兜を読めませんでした（今の兜で描きます）', e); }
    // K257：写真一枚から作った星兜（メトロポリタン美術館 24790「Helmet (Hoshi-Kabuto)」17世紀・奈良の家久作・CC0 の正面写真 → TripoSG（MIT）→ 写真を正面から貼る）。
    //   天王寺岡山の名のある武将（大谷吉治・岡山口の大野治房。どちらも本人の具足は伝わらないので同じ時代の現存の星兜を手本に推した）にかぶせる。読めなければ今の兜のまま
    try {
      const tg = await new GLTFLoader().parseAsync((await assetBytes('tsg_kabuto_hoshi')).buffer, '');
      tg.scene.updateMatrixWorld(true);
      let g = null, mat = null; tg.scene.traverse((o) => { if (o.isMesh && !g) { g = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; if (!at) continue; const n = at.count, isz = at.itemSize, arr = new Float32Array(n * isz); for (let i = 0; i < n; i++) { arr[i * isz] = at.getX(i); if (isz > 1) arr[i * isz + 1] = at.getY(i); if (isz > 2) arr[i * isz + 2] = at.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(arr, isz)); } g.applyMatrix4(o.matrixWorld); mat = o.material; } });
      if (!g || !mat) throw new Error('形が無い');
      g.rotateY(HOSHI_KB_ROT);
      g.computeBoundingBox(); const bb = g.boundingBox, s = HOSHI_KB_W / (bb.max.x - bb.min.x);
      g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(s, s, s); g.computeVertexNormals(); g.computeBoundingSphere();
      mat.metalness = 0.12; mat.roughness = 0.42; mat.color.setScalar(0.5); mat.transparent = false;   // 正面の写真の照りで白く見えるので、黒漆と金の筋の濃さへ落とす mat.alphaTest = 0; if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; }
      KB.hoshi = { geo: g, mat }; keepCpuGeo(g);
    } catch (e) { console.warn('写真の星兜を読めませんでした（今の兜で描きます）', e); }
      const tl = new THREE.TextureLoader();
      const [mg, mc, mn] = await Promise.all([new GLTFLoader().parseAsync(mbuf.buffer, ''), ...['menpo_col', 'menpo_nrm'].map((n) => texOr(n, new URL('../assets/menpo_lite/' + n + '.jpg', import.meta.url).href, { srgb: /col$/.test(n), anisotropy: 4 }))]);
      let g = null; mg.scene.traverse((o) => { if (o.isMesh) g = o.geometry; });
      g.computeVertexNormals();
      // 一般兵の口元は共用の軽い形。元の輪郭と絵を保ち、支度中に一度だけ作る。
      KB.menpo = { geo: g, crowdGeo: bodyLoGeo(g, 1 / 96) || g, mc, mn, mats: new Map() };
    } catch (e) { console.warn('面頬の形を読めませんでした（今の面頬で描きます）', e); }
  })().catch((e) => { KABUTO.failed = true; KABUTO.err = String(e && e.stack || e).slice(0, 400); console.warn('本物の兜を読めませんでした（胴丸の兜で描きます）', e); });
  return kbLoading;
}
// 錣を日根野形に寄せる（11/2 kaito_play E「兜が丸い」）：スキャンの兜の錣は平たく横へ張る笠錣で、後ろや斜めから陣笠の鍔に見えた。
//   当世具足の多くの兜（日根野錣。伝来の頭形・桃形・筋兜の写真）は、錣が首を包むように肩へ下りる。鉢の縁より下の点を、軸へ寄せて下げる。読み込みの時に一度だけ
function kbHineno(g, rimY) {
  const p = g.attributes.position;
  let R0 = 0;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > rimY && y < rimY + 0.02) R0 = Math.max(R0, Math.hypot(p.getX(i), p.getZ(i))); }
  if (!R0) return;
  const r0 = R0 * 0.96;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (y > rimY + 0.004 || r <= r0) continue;
    // 前（眉庇の下・吹返し）は少しだけ。後ろと横ほど強く寄せる
    const back = 0.55 + 0.45 * (0.5 - 0.5 * z / r);
    const ex = r - r0, k = 1 - 0.68 * back, nr = r0 + ex * k;
    p.setXYZ(i, x / r * nr, y - ex * 0.62 * back, z / r * nr);
  }
  p.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
}
// 本人の鉢の形を位ごとに（11/2 kaito_play E「兜の鉢が一つ」）。スキャンは二十枚張の星兜の丸い鉢なので、鉢（縁より上・鉢の面の内）だけを寄せて作り分ける：
//   zunari 頭形（徒士）：額は立てたまま、頂を平らに、後ろへ低く流す（Commons「Zunari kabuto」・MAP の頭形兜）
//   momo 桃形（侍）：左右の板が頂で合う稜。横を絞り、真ん中の筋を上へ（バルビエ＝ミュラー館の桃形兜）
//   筋兜（侍大将から）は形は丸いまま、絵の側（kabutoMat）で六十二間の筋を立てる（メトロポリタン美術館の筋兜・阿古陀形）
// 形は本人の分だけ、初めて着せる時に一度だけ作って使い回す（毎コマ作らない）
// 12/12 F21（k06 の一番長いコマ：開戦 0.15 秒に筋兜・桃形の鉢を初めて作る 19.5ms・0.35 秒に 15.9ms）：支度の間に先に作る（kbWarmBowls）。
//   形は同じ手順・同じ元から作るので同じ。作る中で引いた乱数（形の札 uuid）の数を覚え、戦の中で初めて使う時に同じ数だけ戦の乱数を進める＝戦の進みも絵も前と同じ
// 12/12 司令塔の決め：形だけの場面で入↔切の画素 0（8 形）・乱数の数も同じを示して既定で入（?f21bowl=0 で前。docs/status/f21_omosa_top.md 6-28）
const F21BOWL = typeof location !== 'undefined' && !/[?&]f21bowl=0(&|$)/.test(location.search);
const KB_PRE = new Map();   // 先に作った鉢の鍵 → その時に引いた乱数の数
if (F21BOWL && typeof window !== 'undefined') window.__f21bowl = { pre: KB_PRE, made: 0, ms: 0 };   // 量る道具が読む（残りの鍵＝まだ戦で使っていない先作り）
function kbWarmBowls(kinds, bases = [KB?.hiN, KB?.loN]) {
  if (!F21BOWL || !KB || !KB.hiN || !KB.loN) return 0;
  let n = 0, rx = 0x2f6b;
  for (const kind of kinds) for (const base of bases) {
    const key = kind + '|' + base.uuid; if (KB.bowls.has(key)) continue;
    let c = 0; const R0 = Math.random; Math.random = () => { c++; return (rx = (Math.imul(rx, 1103515245) + 12345) >>> 0) / 4294967296; };
    const t0 = performance.now();
    try { kbBowlGeo(base, kind); } finally { Math.random = R0; }
    if (typeof window !== 'undefined' && window.__f21bowl) { window.__f21bowl.made++; window.__f21bowl.ms += performance.now() - t0; }
    if (KB.bowls.has(key)) { KB_PRE.set(key, c); n++; if (typeof window !== 'undefined' && window.__f21bowl) (window.__f21bowl.cnt ||= {})[key] = c; }
  }
  return n;
}
function kbBowlGeo(base, kind) {
  const key = kind + '|' + base.uuid;
  if (KB.bowls.has(key)) {
    if (KB_PRE.size) { const c = KB_PRE.get(key); if (c != null) { KB_PRE.delete(key); for (let i = 0; i < c; i++) Math.random(); } }
    return KB.bowls.get(key);
  }
  const g = base.clone(), p = g.attributes.position, rim = KB.rim.x;
  // 鉢の後ろの面の半径を高さごとに測る（吹返し・眉庇は鉢の面より外にあるので寄せない）
  const B = 0.005, rb = new Float32Array(80);
  let top = rim;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.07) top = Math.max(top, y);
    // 鉢は前の方が張る（後ろだけで測ると前の面を寄せ損ねた）。眉庇の高さより上は前も測る
    if (y > rim && (z < 0 || y > rim + 0.03) && Math.abs(x) < 0.05) { const k = Math.min(79, Math.floor((y - rim) / B)); rb[k] = Math.max(rb[k], r); }
  }
  for (let k = 1; k < 80; k++) if (!rb[k]) rb[k] = rb[k - 1];
  // 頂の近くは面が寝ていて一つの段の中で半径がばらつく（点の少ない段で鉢の点を寄せ損ね、頂が裂けていた）。前後二段の大きい方を取る
  const rbs = rb.map((_, k) => Math.max(...rb.slice(Math.max(0, k - 2), k + 3)));
  const H = Math.max(0.05, top - rim), bowlV = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y <= rim + 0.002) continue;
    const r = Math.hypot(x, z), k = Math.min(79, Math.floor((y - rim) / B));
    if (r > (rbs[k] || 0.15) + 0.016) continue;
    const h = Math.min(1, (y - rim) / H), w = smooth01((y - rim - 0.006) / 0.03), zb = z / Math.max(0.05, rb[0] || 0.13);
    let ny = y;
    if (kind === 'zunari' || kind === 'zunari_s') {
      // 頂の肩を持ち上げて平らに、全体を少し低く、後ろへ下げて流す
      ny = rim + H * (0.78 * h + 0.38 * h * (1 - h)) - 0.045 * h * h * Math.max(0, -zb);
      if (z < 0) z *= 1 + 0.07 * h;
      x *= 1 + 0.03 * h * (1 - h);
    } else if (kind === 'sengoku_kasa') {
      // 上田市の伝秀久所用具足の編笠形。鉢だけを円錐に寄せ、頂を折る略復元。
      const cone = (1 - h) / Math.max(0.06, Math.sqrt(Math.max(0, 1 - h * h)));
      const fold = Math.max(0, (h - 0.72) / 0.28);
      x *= cone; z = z * cone - H * 0.36 * fold * fold;
      ny = rim + H * (1.62 * h - 0.25 * fold * fold);
    } else if (kind === 'kiyomasa_eboshi') {
      // 本妙寺伝来の長烏帽子。既存の鉢を伸ばし、頂点数を増やさない復元。
      const cone = (1 - h) / Math.max(0.06, Math.sqrt(Math.max(0, 1 - h * h)));
      x *= cone; z *= cone * 0.85; ny = rim + 0.6 * h;
    } else if (kind === 'toppai') {
      // 昌幸の突盔鉢。鉢だけを円錐へ寄せ、錣・眉庇と頂点数は保つ。
      const cone = (1 - h) / Math.max(.06, Math.sqrt(Math.max(0, 1 - h * h)));
      x *= cone; z *= cone; ny = rim + H * 1.34 * h;
    } else if (kind === 'eboshi') {
      // 12/05 クラウドす（K618 ③）：烏帽子形（東京国立博物館・烏帽子形兜の類）。鉢を高く・左右を薄く・頂を後ろへ折る（頂点数は保つ）
      x *= 1 - 0.42 * Math.pow(h, 1.4);
      ny = rim + H * (1.5 * h + 0.12 * h * (1 - h));
      z = z * (1 - 0.18 * h * h) - 0.085 * h * h * h;
    } else if (kind === 'namazu') {
      // 鯰尾（蒲生氏郷所用の銀鯰尾兜・岩手県立博物館）。鉢を薄い板の様に高く伸ばし、後ろへ反らせる
      x *= 1 - 0.72 * Math.pow(h, 1.2);
      ny = rim + H * 2.3 * h;
      z = z * (1 - 0.25 * h) - 0.11 * h * h;
    } else if (kind === 'momo') {
      // 横を絞って切妻の断面に、真ん中の稜を高く（頂は少し後ろへ）
      x *= 1 - 0.16 * h * h;
      ny = rim + H * 1.06 * h + 0.032 * h * h * Math.exp(-((x / 0.045) ** 2));
      z -= 0.012 * h * h * h;
    }
    p.setXYZ(i, p.getX(i) + (x - p.getX(i)) * w, y + (ny - y) * w, p.getZ(i) + (z - p.getZ(i)) * w);
    bowlV[i] = w;
  }
  // 鉢の面をならす：スキャンの星兜の鋲の粒と撮り損ねの凸凹が、塗った漆の照りで黒い棘の山に見えた。
  //   鉢の点だけを隣の点の真ん中へ数回寄せる（絵の継ぎ目で分かれた同じ位置の点は一緒に動かす）。読み込みの後に一度だけ
  const gid = new Int32Array(p.count), keyOf = new Map(); let ng = 0;
  for (let i = 0; i < p.count; i++) { const kk = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); let id = keyOf.get(kk); if (id === undefined) { id = ng++; keyOf.set(kk, id); } gid[i] = id; }
  const P = new Float32Array(ng * 3), W = new Float32Array(ng), nb = Array.from({ length: ng }, () => new Set());
  for (let i = 0; i < p.count; i++) { const id = gid[i]; P[id * 3] = p.getX(i); P[id * 3 + 1] = p.getY(i); P[id * 3 + 2] = p.getZ(i); W[id] = Math.max(W[id], bowlV[i]); }
  const ix = g.index ? g.index.array : null, nT = ix ? ix.length / 3 : p.count / 3;
  for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) { const a = gid[ix ? ix[t * 3 + e] : t * 3 + e], b = gid[ix ? ix[t * 3 + (e + 1) % 3] : t * 3 + (e + 1) % 3]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
  // 縮まないよう、寄せる回と戻す回を交互に（Taubin のならし）
  for (let it = 0; it < 10; it++) {
    const Q = P.slice();
    for (let id = 0; id < ng; id++) {
      if (!(W[id] > 0) || !nb[id].size) continue;
      let sx = 0, sy = 0, sz = 0, n = 0; for (const j of nb[id]) { if (!(W[j] > 0)) continue; sx += Q[j * 3]; sy += Q[j * 3 + 1]; sz += Q[j * 3 + 2]; n++; }
      if (!n) continue;
      const k = (it % 2 ? -0.64 : 0.6) * W[id];
      P[id * 3] += (sx / n - Q[id * 3]) * k; P[id * 3 + 1] += (sy / n - Q[id * 3 + 1]) * k; P[id * 3 + 2] += (sz / n - Q[id * 3 + 2]) * k;
    }
  }
  // ならしで動かすのは 6mm まで（鉢の形そのものは変えない）
  for (let i = 0; i < p.count; i++) {
    const id = gid[i], dx = P[id * 3] - p.getX(i), dy = P[id * 3 + 1] - p.getY(i), dz = P[id * 3 + 2] - p.getZ(i), d = Math.hypot(dx, dy, dz), s = d > 0.006 ? 0.006 / d : 1;
    p.setXYZ(i, p.getX(i) + dx * s, p.getY(i) + dy * s, p.getZ(i) + dz * s);
  }
  // 名の無い侍の兜（zunari_s）：錣を短く（垂れを六割）・吹返しと錣の張り出しを鉢へ寄せる。眉庇（前の真ん中）はそのまま。形は一度だけ作って皆で使う
  if (kind === 'zunari_s') {
    const r0 = rb[0] || 0.13;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y > rim - 0.004 || (z > 0.05 && Math.abs(x) < 0.085 && y > rim - 0.035)) continue;
      const r = Math.hypot(x, z);
      if (r < r0 * 0.85) continue;
      // 11/28 クラウド kaito2（K705 侍の兜が黒い帽子に見える）：垂れ六割・張り出し五割では錣が耳の上の細い帯になり、椀の帽子に見えた。
      //   当世の頭形兜の日根野錣は短くても耳の下まで三段下り、裾は肩へ開く（docs/status/k705/face_kabuto_naoshigaki.md）。垂れ八割五分・張り出し七割五分に
      const s = r > r0 ? (r0 + (r - r0) * 0.75) / r : 1;
      p.setXYZ(i, x * s, rim - (rim - y) * 0.85, z * s);
    }
  }
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  KB.bowls.set(key, g);
  return g;
}
const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// 名のある武将の顔に、面頬の形を付ける（頭の骨の立ち姿の位置から MP_FIT だけずらす。形は上の縁が y=0・奥が z=0・前が +z）
// 11/1 kaito「面頬がお面のように顔に貼り付く」：顔より大きく浮いた面にしない。顔の形に沿う大きさへ縮め、頬と顎へ寄せる
const MP_FIT = { y: 0.076, z: 0.036, s: 1.14 };
const MP705 = { dy: -0.04, s: 0.9 };   // K705 の顔の面頬（目の下から。下の dressMenpo）
const K744MP = typeof location === 'undefined' || !/[?&]k744mp=0/.test(location.search);
const K744MZ = typeof location === 'undefined' || !/[?&]k744mz=0(&|$)/.test(location.search);
// 色：絵は朱漆。武将の面頬の色（look.menpo）が赤でなければ、絵の明るさだけを残してその色の漆に塗り替える
function menpoMat(col) {
  const c = new THREE.Color(col || 0x6a1c14), hsl = c.getHSL({});
  const red = hsl.s > 0.4 && (hsl.h < 0.05 || hsl.h > 0.95);
  const key = red ? 'red' : c.getHex();
  const M = KB.menpo.mats;
  if (!M.has(key)) {
    const m = armorMaterial({ map: KB.menpo.mc, normalMap: KB.menpo.mn, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.6, side: THREE.DoubleSide }, true);
    const tint = c.clone().multiplyScalar(2.2);
    // K744（12/03 クラウドせ）：黒漆の面頬（名の無い侍ほか）は色が 0 に近く、絵の明るさを掛けても真っ黒の塊になり、鼻・頬・髭の彫りが見えなかった
    //   （寄りの写真 docs/status/k744/kbs/menpo_kuro_mae.jpg）。黒漆も光で形が読める暗い焦げ茶の下限を置く。?k744mp=0 で前
    if (K744MP && !red) { const lo = 0.12, l = Math.max(tint.r, tint.g, tint.b); if (l < lo) { tint.setRGB(lo, lo * 0.9, lo * 0.8).lerp(tint, l / lo); m.roughness = 0.32; m.envMapIntensity = 1.0; } }   // 黒漆の照り：鼻筋・頬骨・唇の縁に細い光
    // 色は uniform で渡す（色を描き方の字に書き込むと、武将ごとに別の program が乱戦の途中で組まれていた。10/26）
    const tintU = { value: new THREE.Vector3(tint.r, tint.g, tint.b) };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uMenpoTint = tintU;
      sh.fragmentShader = 'uniform vec3 uMenpoTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          ${red ? 'diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 0.8) * 0.85;' : 'diffuseColor.rgb = min(vec3(1.0), uMenpoTint * (0.35 + lum));'} }
        diffuseColor.rgb *= gl_FrontFacing ? 1.0 : 0.3;`);
    };
    m.customProgramCacheKey = () => 'menpo|' + (red ? 'red' : 'tint');
    M.set(key, m);
  }
  return M.get(key);
}
// 12/14 kaito（伊達編の騎馬の寄り）「顔が潰れてる」：面頬の型（一つのスキャンを全員で使い回す）は K705・K697 の顔に合わず、寄りで顔の下半分が黒い潰れた塊に見えた。
//   名のある武将の具足（b3_hito.py）も面頬を外して顔を見せる作り（nomen）なので、K705・K697 の体の人（武将・侍・足軽）には面頬を着けない。?k1214mp=0 で前
const K1214MP = typeof location === 'undefined' || !/[?&]k1214mp=0(&|$)/.test(location.search);
function dressMenpo(h) {
  if (h.parts.menpo) return;
  if (K1214MP && (h.k705 || h.k705s || h.k697 || h.root?.userData?.k697)) return;
  const hd = SRC.rest.Head, k = MP_FIT.s;
  // 12/3 クラウドし K744：K705 の当世具足の体（名のある武将）は顔が SRC より奥にあり、頭の骨で測ると面頬の前が鼻の先より 4.9cm 前に浮いて
  //   顔の前の別の面に見えた（docs/status/k744/nana/busho_shi_kao.jpg）。K705 だけ 1.6cm 奥へ（3cm では頬が面頬を抜けた。前は鼻の先の 3.3cm 前）。?k744mz=0 で前
  const dz = h.k705 && K744MZ ? -0.016 : 0;
  // youken I1 の残り（12/4 クラウドせ）：K705 の顔は SRC より小さく低い。面頬の上の縁が目の上に来て、寄りで眉庇と面頬の間に目が無く見えた
  //   （docs/status/kaito_1203/i1/maeda_ato.jpg）。本物の目の下の面（頬当）は鼻筋から下：K705 だけ上の縁を目の下まで下げ、顔に合わせて一回り小さく。?k744mz=0 で前
  const k705f = h.k705 && K744MZ, dy = k705f ? MP705.dy : 0, ks = k705f ? k * MP705.s : k;
  const fit = new THREE.Matrix4().makeTranslation(hd.x, hd.y + MP_FIT.y + dy, hd.z + MP_FIT.z + dz).multiply(new THREE.Matrix4().makeScale(ks, ks, ks));
  const geo = qualityKeeper(h.u) ? KB.menpo.geo : KB.menpo.crowdGeo;
  const m = attachBody(h, 'Head', geo, fit, menpoMat(h.look && (h.look.menpoScan || h.look.menpo)));
  // 口元は共有の実物を保つ。小さな面頬のために影の描画を追加しない。
  m.castShadow = false;
  h.parts.menpo = m;
}
// 名のある武将の頭に、本物の兜をかぶせる（遠くは軽い形）
// 武将ごとの兜の作り（GENERALS の兜・具足の色・家紋から決める）：
// ・漆：kuro 黒漆・shu 朱漆・sabi 錆地・natural スキャンのまま。鉢・眉庇・吹返しを塗り替え、金の筋と覆輪は残す
// ・前立：kuwa 鍬形・kuwaL 大鍬形・mika 三日月・nichi 日輪の板・nichiR 朱の日輪・tentsuki 天衝・tsuno 鹿角・none 無し
// ・スキャンの鉢の前の龍は、下の数人だけに残す（ほかの人は龍を鉢へ寄せて潰し、地の漆で塗る）
// ・吹返しの金の丸は、家紋がある人はその家の紋（金）に替える
// 龍はスキャンの兜の元の前立。華やかな兜で知られる今川義元だけに残す
// Rodin（Hyper3D）で作った兜をかぶる武将と、兜の横幅（吹返しの端から端・m）
const RODIN_KB = new Set(['明智光秀']), RODIN_KB_W = 0.5;
// Lupa の筋兜：吹返しを含む横幅と、形の正面の向き（Tripo の形は前が +z。違えば数を直す）
const LUPA_KB_W = 0.36, LUPA_KB_ROT = -Math.PI / 2;
// K744（12/02 クラウドさ）：騎馬武者の Lupa の筋兜は、鉢が縁（0.14m）から頂（0.38m）まで真っ直ぐ細る円錐で、尖った三角の帽子に見えた
//   （手本の筋兜は縁から丸く立ち上がる椀＝高さは半径の七割ほど）。鉢の頂点を、縁からの高さの割合 t のまま、同じ半径の椀の面の高さへ移す
//   （円錐で t の所の半径は R(1-t)。半径 R・高さ H の椀ではその半径の高さは H√(1-(1-t)²)）。縁より下（錣・吹返し・眉庇）と、
//   別の塊の鍬形（前に立つ 26 点）は動かさない。点の数・絵・横幅は同じ（記憶・重さは変わらない）。?k744lupah=0 で前
const LUPA_RIM = 0.14, LUPA_BOWL_H = 0.1;
function lupaDome(g) {
  if (typeof location !== 'undefined' && /[?&]k744lupah=0(&|$)/.test(location.search)) return;
  const P = g.attributes.position, n = P.count, I = g.index;
  // つながった塊を分ける（同じ位置の点は一つに）。一番大きい塊が鉢・錣・吹返し、ほかは鍬形
  const id = new Map(), par = [], rep = new Int32Array(n), f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(4) + ',' + P.getY(i).toFixed(4) + ',' + P.getZ(i).toFixed(4); if (!id.has(k)) { id.set(k, par.length); par.push(par.length); } rep[i] = id.get(k); }
  const tc = I ? I.count : n; for (let t = 0; t < tc; t += 3) { const a = f(rep[I ? I.getX(t) : t]), b = f(rep[I ? I.getX(t + 1) : t + 1]), c = f(rep[I ? I.getX(t + 2) : t + 2]); par[a] = b; par[f(b)] = c; }
  const cnt = new Map(); for (let i = 0; i < n; i++) { const r = f(rep[i]); cnt.set(r, (cnt.get(r) || 0) + 1); }
  let main = -1, mc = 0; for (const [r, c] of cnt) if (c > mc) { mc = c; main = r; }
  let top = LUPA_RIM, ax = 0, az = 0; for (let i = 0; i < n; i++) if (f(rep[i]) === main && P.getY(i) > top) { top = P.getY(i); ax = P.getX(i); az = P.getZ(i); }
  const span = top - LUPA_RIM; if (span < 0.05) return;
  const dome = [], rs = [];
  for (let i = 0; i < n; i++) {
    const y = P.getY(i); if (y <= LUPA_RIM || f(rep[i]) !== main) continue;
    const t = Math.min(1, (y - LUPA_RIM) / span), u = 1 - t;
    P.setY(i, LUPA_RIM + LUPA_BOWL_H * Math.sqrt(Math.max(0, 1 - u * u)));
    dome.push(i); if (u > 0.2) rs.push(Math.hypot(P.getX(i) - ax, P.getZ(i) - az) / u);
  }
  rs.sort((p, q) => p - q);
  g.userData.lupaDome = { idx: dome, ax, az, R: rs.length ? rs[rs.length >> 1] : 0.12 };
  P.needsUpdate = true; g.computeBoundingBox();
}
// K744（12/03 クラウドせ）：上の椀へ移した後も、点が 446 と粗いので computeVertexNormals の法線が面ごとに折れ、
//   鉢の面に角（三角の継ぎ目の明暗）が出ていた。鉢の点の法線を、移した先の椀（横の半径 R・高さ LUPA_BOWL_H の楕円の面）の
//   法線そのものに置き換える＝光が丸く回る。点・三角・絵の数は同じ。縁より下と鍬形はそのまま。?k744lupan=0 で前
function lupaDomeNormals(g) {
  const D = g.userData.lupaDome; if (!D || !g.attributes.normal) return;
  if (typeof location !== 'undefined' && /[?&]k744lupan=0(&|$)/.test(location.search)) return;
  const P = g.attributes.position, N = g.attributes.normal, R2 = D.R * D.R, H2 = LUPA_BOWL_H * LUPA_BOWL_H, v = new THREE.Vector3();
  for (const i of D.idx) {
    v.set((P.getX(i) - D.ax) / R2, (P.getY(i) - LUPA_RIM) / H2, (P.getZ(i) - D.az) / R2).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  N.needsUpdate = true;
}
// 11/14 束B（kaito 11/13 K283「Lupa の甲冑クオリティ低い・Text で作った五つは使わない」）：文から作った筋兜（旧 asset_lupa_kabuto_kuro・消した）は使わない。
//   所蔵品の写真から Image で作り直した物が置き場に来たら、その形で true に戻す
const LUPA_TEXT_KB = true;   // K283：Text で作った兜は止め、CC0 写真から Lupa Image で作った黒漆の鍬形兜（lupa_kabuto_kuro）を名の無い騎馬武者へ
const lupaKabutoFor = (u, L) => !!(LUPA_TEXT_KB && KB?.lupa && u && !u.isPlayer && !isNamed(L) && (u.type === 'cavalry' || (u.mounted && u.type === 'samurai')));
const KB_DRAGON = new Set(['今川義元']);
const KB_SABI = new Set(['saito', 'asakura', 'azai', 'rokkaku', 'maru']);
// K257：写真から作った頭形兜（Met 22097）。錣の端から端の横幅（m）・正面の向き・下げる高さ
const TSG_KB_W = 0.48, TSG_KB_ROT = 0, TSG_KB_Y = 0.03;   // 縦の幅（0〜0.31m）はスキャンの兜（-0.03〜0.28m）と揃う。Lupa・Rodin と同じく 3cm 上げる
// K257：写真から作った星兜（Met 24790）をかぶる名のある武将と、吹返しの端から端の横幅（m）・正面の向き・下げる高さ
const HOSHI_KB = new Set(['大谷吉治', '大野治房']), HOSHI_KB_W = 0.54, HOSHI_KB_ROT = 0, HOSHI_KB_Y = -0.05;   // 眉庇を眉の高さへ下げる
// 11/17 K348（天王寺・岡山の真田の赤備えの侍の半分が、朱の具足に写真の黒い兜＝kaito「黒や紫の兜」）：写真の兜は黒漆の一色なので、
//   兜の色が朱の家（赤備え・朱の helm）にはかぶせない（家の朱の兜のまま）。?armortex=0 で前
const tsgRed = (L) => { if (typeof location !== 'undefined' && /[?&]armortex=0/.test(location.search)) return false; const h = L?.helm ?? L?.armor; if (h == null) return !!L?.takedaRed; const c = new THREE.Color(h), hsl = c.getHSL({}); return !!L.takedaRed || (hsl.s > 0.4 && (hsl.h < 0.06 || hsl.h > 0.94) && hsl.l > 0.12); };
const tsgKabutoFor = (u, L) => !!(KB?.tsg && u && !u.isPlayer && !isNamed(L) && !L.officer && !u.mounted && u.type === 'samurai' && !tsgRed(L) && (String(u.id ?? u.name ?? '').split('').reduce((s, c) => s + c.charCodeAt(0), 0) & 1));
// 名のある大将は史実の具足に寄せて決める。lac 鉢の漆・crest 前立・fuki 吹返し（lac 鉢と同じ・kin 金・shu 朱・kuro 黒・kawa 革）・odo 威の色
// ・家康：歯朶の前立に黒漆（歯朶具足）　・秀吉：馬藺の後立に黒漆と金の吹返し　・利家：金箔押の兜　・勝家：錆地に大鍬形
// ・信玄・勝頼：諏訪法性の兜に寄せて黒漆に大鍬形（白い毛は付けない）　・謙信：日輪と瑞雲　・忠勝：黒漆に鹿角　・直政・信繁：朱漆（赤備え）
const KB_BY = {
  織田信長: { lac: 'kuro', crest: 'kuwa', fuki: 'kin', odo: 0x4b4034 },   // 味方は紺を使わない（kaito 10/28 夜）
  今川義元: { lac: 'natural', crest: 'none', fuki: 'lac', odo: 0x7a2418 },
  徳川家康: { lac: 'kuro', crest: 'shida', fuki: 'kuro', odo: 0x24211e },
  羽柴秀吉: { lac: 'kuro', crest: 'bari', fuki: 'kin', odo: 0x8a6a2e },
  木下藤吉郎: { lac: 'sabi', crest: 'none', fuki: 'kawa', odo: 0x6a4a26 },
  前田利家: { lac: 'kin', crest: 'none', fuki: 'kin', odo: 0x7a5a2a },
  柴田勝家: { lac: 'sabi', crest: 'kuwaL', fuki: 'kawa', odo: 0x4a2418 },
  明智光秀: { lac: 'kuro', crest: 'kuwa', fuki: 'kawa', odo: 0x3d342b },
  浅井長政: { lac: 'kuro', crest: 'kuwa', fuki: 'shu', odo: 0x34503e },
  武田信玄: { lac: 'kuro', crest: 'kuwaL', fuki: 'kin', odo: 0x8a2418 },
  武田勝頼: { lac: 'kuro', crest: 'kuwaL', fuki: 'shu', odo: 0x8a2a1c },
  上杉謙信: { lac: 'kuro', crest: 'mika', fuki: 'kin', odo: 0x4a3a62 },
  本多忠勝: { lac: 'kuro', crest: 'tsuno', fuki: 'kuro', odo: 0x24211e },
  井伊直政: { lac: 'shu', crest: 'none', fuki: 'shu', odo: 0x1c1a1a },
  真田信繁: { lac: 'shu', crest: 'tsuno', fuki: 'lac', odo: 0x232c40 },
  山県昌景: { lac: 'shu', crest: 'kuwa', fuki: 'shu', odo: 0xa8301f },
  森可成: { lac: 'sabi', crest: 'nichiR', fuki: 'kawa' },
  丹羽長秀: { lac: 'sabi', crest: 'mika', fuki: 'kawa' },
  滝川一益: { lac: 'kuro', crest: 'mika', fuki: 'kawa' },
  佐々成政: { lac: 'kuro', crest: 'kuwaL', fuki: 'shu' },
  黒田官兵衛: { lac: 'kuro', crest: 'none', fuki: 'kuro' },
};
const KB_CREST = { kabuto_m: 'kuwa', kabuto_b: 'kuwaL', kabuto_g: 'kuwaL', kabuto_r: 'kuwa', kabuto_f: 'mika', kabuto_w: 'nichi', kabuto_s: 'nichiR', kabuto_suwa: 'kuwaL', kabuto_shida: 'shida', kabuto_t: 'kuwa', kabuto_tentsuki: 'tentsuki', kabuto_shika: 'tsuno', kabuto_sanada: 'tsuno', kabuto_bari: 'bari' };
const HERO_CREST = { kabuto_m: 'kuwaH', kabuto_b: 'kuwaHL' };
const KB_TABLE_BOWL = { zunari: 'zunari', momonari: 'momo', suji: 'suji', eboshi: 'eboshi', namazu: 'namazu', tokan: 'zunari' };   // 12/05 クラウドす：烏帽子形・鯰尾も形に。唐冠（高虎）は冠を前立 todo_tokan の cap が被せるので、その下の鉢は低い頭形に（丸い星兜の頂が冠を突き抜けない。真田信之・水野勝成の唐冠と同じ）   // 表の鉢の名 → 骨入りの兜の鉢の作り（kbBowlGeo・kabutoMat）
function kabutoStyle(L) {
  const nm = typeof L.face === 'string' ? L.face.slice(2) : '', gd = GENERALS[nm] || {}, hat = gd.hat || L.hat || '', by = namedKacchu(L) || KB_BY[nm] || {};
  let hs = 0; for (const ch of nm) hs = (hs * 31 + ch.charCodeAt(0)) >>> 0;
  const hsl = new THREE.Color(gd.armor ?? L.armor ?? 0).getHSL({});
  const red = /^kabuto_(r|tentsuki|sanada)$/.test(hat) || (hsl.s > 0.5 && hsl.l > 0.2 && (hsl.h < 0.05 || hsl.h > 0.95));
  const mon = by.toriiFushimi ? by.mon : gd.mon || L.mon;
  // 決まりの無い人は家ごと（具足の色・家紋）と名前の散らしで
  // kbLac・kbCrest：本人の見た目の品（cosmetics.js）。名のある武将の決まりより先にする
  // 11/6 共通：決まりの無い人は黒漆を基本に（錆地・スキャンの地の色が茶色の土の塊に見えた。kaito「基本は黒」）
  let lac = L.kbLac || by.lac || (red ? 'shu' : KB_SABI.has(mon) ? (hs % 3 ? 'kuro' : 'sabi') : 'kuro');
  if (SHIB1206 && nm === '柴田勝家' && lac === 'sabi') lac = 'sabiS';   // 12/06 柴田の兜（下の KB_LAC.sabiS）
  const fuki = by.fuki || (red ? 'shu' : ['lac', 'kawa', 'lac', 'kin', 'kawa'][(hs >>> 3) % 5]);
  // 錣の威は兜の糸（shikoroLace）を先に。無ければ具足の威
  const odo = (L.k1834 ? L.kbOdo : undefined) ?? by.shikoroLace ?? by.odo ?? gd.lace ?? L.lace ?? 0x3a2a20;   // K1849：位の本人の錣の威（k1834_sugata.js の表）
  const dragon = KB_DRAGON.has(nm);
  // 本人の前立は伝来の鍬形の作り（鍬形台から細い茎で立ち、先が剣の形に開く。HERO_CREST）
  const crest = L.kbCrest || (L.takedaRed ? 'hishi' : by.crest || (L.face === 'player' && HERO_CREST[hat]) || KB_CREST[hat] || 'none');
  // 本人の鉢の形（player.js playerLook の kbBowl：zunari 頭形・momo 桃形・suji 筋兜）
  // 11/9 kaito「侍イメージ」（docs/samurai_look_ref_1109.md）：名の無い侍（kacchu_generic）は丸い椀の頭形の鉢に、短い錣・小さな吹返し（zunari_s）
  // 12/05 クラウドす（K618 ③「甲冑が全部の武将で似ている」）：表の鉢（kacchu_required の suji 185人・zunari 132人・momonari 95人）は近くの骨入りの兜では読まれず、
  //   名のある武将の大半が同じ二十枚張の丸い星兜だった。頭形・桃形・筋兜の三つは名の無い侍と本人の作りで形と絵があるので、表の通りに着せる（烏帽子形 31人・鯰尾・唐冠も 12/05 に）
  const bowl = L.face === 'player' && L.kbBowl || (['toppai', 'sengoku_kasa', 'kiyomasa_eboshi'].includes(by.bowl) ? by.bowl : '') || (nm && !globalThis.__noTableBowl && KB_TABLE_BOWL[by.bowl]) || ((L.kacchu?.generic || L.face !== 'player') && !nm ? 'zunari_s' : '');
  // K300（11/15 Fable）：名の無い兵（足軽・侍）の兜もスキャンの鉢のままでなく頭形の鉢に寄せる。崩れたスキャンの鉢が、近くでしわくちゃに光る袋に見えた（鳥取の毛利の兵・before_tottori.jpg）
  if (L.myKb?.j) { const b = bowlOf(L.myKb); return { lac: 'kuro', crest: 'none', kara: b === 'kara' ? 'kara' : '', crestInk: null, dragon: false, fuki: 'lac', odo: L.myKb.j.c[9], mon: mon && mon !== 'none' ? mon : null, bowl: b === 'kara' ? 'zunari' : b, myKb: true, kata: L.myKb.fuki || 'maru', kane: 'kin', j: L.myKb.j, jid: L.myKb.sig }; }   // K1861
  if (L.myKb) return { lac: L.myKb.lac, crest: L.myKb.crest, kara: kabuse(L.myKb.crest), crestInk: null, dragon: false, fuki: 'lac', odo: L.myKb.lace, mon: mon && mon !== 'none' ? mon : null, bowl: kabuse(L.myKb.crest) === 'suji' ? 'suji' : kabuse(L.myKb.crest) ? 'zunari' : L.myKb.bowl, myKb: true, kata: L.myKb.fuki || 'maru', kane: L.myKb.kane || 'kin', sakakibaraLace: false };   // K1840：大名が自分で作った兜（kabuto_jisaku.js）
  return { lac, crest, crestInk: by.crestInk || null, dragon, fuki, odo, mon: mon && mon !== 'none' ? mon : null, bowl, sakakibaraLace: (nm === '榊原康政' && by.flag === '榊原の日輪無') || !!by.toriiFushimi };
}
// 兜の形の座標での、鉢の前の面（楕円の鉢で近く見る）
const kbFront = (x, y) => { const R = 0.135 * Math.sqrt(Math.max(0, 1 - ((y - 0.13) / 0.155) ** 2)); return Math.sqrt(Math.max(0, R * R - x * x)); };
// 鉢の前の龍を鉢へ寄せて潰した形（kbFlat=1 の所は漆で塗る）。読み込みの時に一度だけ
function kbFlatten(g) {
  const n = g.clone(), p = n.attributes.position, f = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(x) > 0.08 || y < 0.158 || y > 0.265 || z < 0.05) continue;
    const zb = kbFront(x, y);
    if (z < zb + 0.004) continue;
    p.setZ(i, zb + 0.002 + (z - zb) * 0.06); f[i] = 1;
  }
  n.setAttribute('kbFlat', new THREE.BufferAttribute(f, 1));
  n.computeVertexNormals();
  return n;
}
// 吹返しの金の丸の場所と向き（左右）。形から測る（外を向く面の点を集める）
function kbFuki(g) {
  const p = g.attributes.position, nr = g.attributes.normal, out = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Vector3(s * 0.15, 0.172, 0.1), P = new THREE.Vector3(), N = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if ((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 > 0.025 ** 2) continue;
      if (nr.getX(i) * s * 0.6 + nr.getZ(i) * 0.8 < 0.2) continue;
      P.x += x; P.y += y; P.z += z; N.x += nr.getX(i); N.y += nr.getY(i); N.z += nr.getZ(i); k++;
    }
    out.push(k > 8 ? { p: P.multiplyScalar(1 / k), n: N.normalize() } : null);
  }
  return out;
}
// 漆の色（kin は金箔押）。吹返しは lac（鉢と同じ）か下の色。威（錣の糸）は武将ごとの色に染め直す
// gin：銀箔押・銀の鉢（信長の銀の兜。kaito 10/28「信長は黒と銀の南蛮胴に銀の兜」）
// 12/06 クラウド sanae-1206-shibata（kaito_1205 見た目 3「柴田勝家の兜が黒い塊で細部が読めない」）：名のある武将は近くでも細かい材質（surfaceFine）へ替わらず
//   （humans_runtime.js の qualityKeeper の人は surfaceBase のまま）、錆地の鉢は 0x2e2420 の艶の無い色だけで塗られ、桃形の稜も錣の段も陰が出ず一つの黒い塊に写った。
//   柴田の錆地（sabiS）だけ：鉄の錆地の焦げ茶（kacchu_required の D.sabi）に鉄の照り（金属・粗さ低め）で鉢の稜と丸みを読ませ、錣の板は黒漆にして鉢と分ける。
//   ほかの錆地の武将（秀吉・森可成・丹羽ほか）は変えない。?shibata1206=0 で前
const SHIB1206 = typeof location === 'undefined' || !/[?&]shibata1206=0(&|$)/.test(location.search);
const KB_LAC = { natural: null, kuro: 0x16120f, shu: 0x8e2416, sabi: 0x2e2420, sabiS: 0x4a3a2e, kin: 0xa8823a, gin: 0xa4a8ae, kon: 0x1b2131, sei: 0x223228, tame: 0x3a1a12 };   // kon：K753 名の無い武将の濃紺の鉢（kaito 12/05 の手本の写真）
const KB_FUKI = { kin: 0xa8823a, shu: 0x8e2416, kuro: 0x16120f, kawa: 0x5c3a20 };
// 材質は（漆・吹返し・威・紋）の組ごとに一つ。読み込みの時に名のある武将の分を先に作り、あとは使い回す（形の作りは一つ＝描き分けは uniform だけ）
const K744H = typeof location === 'undefined' || !/[?&]k744hachi=0/.test(location.search);   // K744（12/02 クラウドさ）：?k744hachi=0 で前（鉢の裂け目の裏の面が黒い網）
const K744M = typeof location === 'undefined' || !/[?&]k744mabi=0/.test(location.search);   // K744（12/02 クラウドせ）：?k744mabi=0 で前（眉庇の上の帯の網）
const K744KBF = typeof location === 'undefined' || !/[?&]k744kbf=0/.test(location.search);   // K744（12/03 クラウドす）：?k744kbf=0 で前（武将の兜の腰巻の帯と鍬形の根元の前が裏の面の黒い粒の塊）
const K744SHK = typeof location === 'undefined' || !/[?&]k744shk=0/.test(location.search);   // K744（12/02 クラウドわ）：?k744shk=0 で前（錣の糸の横帯＝縞の笠）
const F82KBKEY = typeof location !== 'undefined' && /[?&]f82kbkey=1(&|$)/.test(location.search);
function kabutoMat(st, kill = false, fine = false) {
  const lk = st.lac, fk = st.fuki === 'lac' || !st.fuki ? lk : st.fuki, odo = st.odo ?? null, bw = st.bowl || '';
  const key = lk + '|' + fk + '|' + (odo ?? '-') + (kill ? '|mon' : '') + (fine ? '|fine' : '') + (bw ? '|' + bw : '') + (st.sakakibaraLace ? '|康政所用' : '') + (st.kbLace ? '|k744' + (K744SHK ? 's' : '') : '') + (st.myKb ? '|my' + (st.kane || '') : '') + (st.j ? '|j' + st.jid : ''); const iro = st.j && iroHyo(st.j, st.jid);   // 同じ入れ物を使い回す（組む時に古い色で書き戻さない）
  if (KB.mats.has(key)) return KB.mats.get(key);
  const c = KB_LAC[lk], fc = KB_FUKI[fk] ?? KB_LAC[fk], foil = lk === 'kin' || lk === 'gin';
  // 11/8 critic60 刀根坂（八1・BR「土を被ったような茶色のもじゃもじゃの兜」）：漆の色の指定が無い兜もスキャンの茶の地のままにせず、黒漆を八割五分かける
  const lac = new THREE.Color(c ?? 0x16130f), disc = c == null ? new THREE.Color(0xa08a68) : foil ? new THREE.Color(0x2a1c12) : lac;
  const fuki = new THREE.Color(fc ?? 0x3a2418), odoC = st.sakakibaraLace || st.myKb ? new THREE.Color(odo ?? 0x3a2418) : noBlue(new THREE.Color(odo ?? 0x3a2418));
  const F = KB.fuki || [], far = new THREE.Vector3(9, 9, 9);
  // スキャンの絵は光が焼き込まれているので、照らしは控えめ（粗さ高め）。塗った漆は少し艶。金箔は金物らしく。裏（鉢の内・錣の裏）は暗く
  const mat = armorMaterial({ map: KB.col, roughness: c == null ? 0.62 : foil ? 0.38 : 0.5, metalness: foil ? 0.6 : 0.18, envMapIntensity: 0.8, side: THREE.DoubleSide  }, fine);
  if (st.kbLace && K744S && mat.roughness !== undefined) { mat.roughness = 0.36; mat.envMapIntensity = 1.1; }   // K744 侍：漆の鉢と錣の板の艶（昼の光で鉢の丸みが照りで読める）
  mat.onBeforeCompile = (sh) => {
    unitContour(sh);
    if (st.j) { const p = iro; Object.assign(sh.uniforms, { uPal: { value: p.c }, uPq: { value: p.q } }); }
    Object.assign(sh.uniforms, { uLac: { value: lac }, uDisc: { value: disc }, uLacK: { value: c == null ? 0.85 : 1 }, uKill: { value: kill ? 1 : 0 },
      uFuki: { value: fuki }, uFukiK: { value: fc == null ? 0 : 1 }, uOdo: { value: odoC }, uOdoK: { value: odo == null ? 0 : 1 },
      uF0: { value: F[0] ? F[0].p : far }, uF1: { value: F[1] ? F[1].p : far }, uKbRim: { value: KB.rim } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kbFlat; varying vec3 vKb; varying float vKbF; uniform vec3 uKbRim; varying vec3 vKbN; varying float vKbU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKb = position; vKbF = kbFlat;' + (st.kbLace && K744S ? '\n{ float kd = clamp((uKbRim.x - position.y) / max(0.01, uKbRim.x), 0.0, 1.0) * (1.0 - smoothstep(0.02, 0.08, position.z)); transformed.xz *= 1.0 + 0.24 * kd * kd + 0.07 * kd; transformed.y -= 0.035 * kd; }   // K744 侍（12/2）：錣を裾へ向けて外へ開く（真下へ落ちる箱の形に見えた。眉庇と吹返しの前は動かさない）' : ''))
      // 11/14 K157・K103（鉢がくしゃくしゃの崩れたスキャン）：スキャンの鉢は面の向きが細かく乱れ、黒漆の鉢に凸凹の陰の粒が出た。
      //   鉢（錣の付け根より上・吹返しの外）の面の向きを丸い鉢の向きへ寄せ、漆の鉢の滑らかな照りにする（形は変えない。全武将と本人）
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        { float kbUp = smoothstep(uKbRim.x + 0.004, uKbRim.x + 0.02, position.y) * (1.0 - smoothstep(0.15, 0.17, length(position.xz)));
          // 眉庇（鉢の前の下の庇）も：面の乱れが空を照り返し、額の上に灰色の星形の板が出ていた
          kbUp = max(kbUp, smoothstep(uKbRim.x - 0.045, uKbRim.x - 0.025, position.y) * smoothstep(0.03, 0.07, position.z) * (1.0 - smoothstep(${K744M ? '0.11, 0.14' : '0.07, 0.1'}, abs(position.x))));
          vec3 dn = normalize(position - vec3(0.0, uKbRim.x - 0.04, 0.0));
          ${st.myKb ? 'kbUp = 0.0; dn = objectNormal;   // K1840：Blender の鉢は自分の面の向きのまま' : ''}
          if (dot(dn, objectNormal) > -0.2) objectNormal = normalize(mix(objectNormal, dn, 0.8 * kbUp));
          // K744（12/02 クラウドさ）：鉢の前の左の裂け目から内の面（裏向き・内向き）が透け、黒い網とまだらに見えた（docs/status/k744/nana/samurai_hachi_*）。
          //   描く所で、表・裏・面の巻きの向きに関わらず鉢の丸い外の向きを使う（下の normal_fragment_begin）
          vKbN = normalize(normalMatrix * dn); vKbU = kbUp; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLac, uDisc, uF0, uF1, uFuki, uOdo, uKbRim; uniform float uLacK, uKill, uFukiK, uOdoK; varying vec3 vKb; varying float vKbF; varying vec3 vKbN; varying float vKbU;')
      .replace('#include <normal_fragment_begin>', K744H ? '#include <normal_fragment_begin>\n      { float kbN = max(clamp(vKbU * 1.25, 0.0, 1.0), smoothstep(uKbRim.x - 0.006, uKbRim.x + 0.006, vKb.y) * (1.0 - smoothstep(0.15, 0.17, length(vKb.xz)))); ' + (K744KBF ? 'kbN = max(kbN, smoothstep(0.04, 0.07, vKb.z) * (1.0 - smoothstep(0.11, 0.14, abs(vKb.x))) * smoothstep(uKbRim.x - 0.055, uKbRim.x - 0.045, vKb.y) * (1.0 - smoothstep(uKbRim.x + 0.04, uKbRim.x + 0.06, vKb.y)));' : '') + (st.myKb ? ' kbN = 0.0;' : '') + ' if (kbN > 0.001) { normal = normalize(mix(normal, normalize(vKbN), kbN)); nonPerturbedNormal = normal; }' + (K744KBF ? `
        // K744（12/03 クラウドす）：鉢の腰巻の帯（半径 0.15m より外）と鍬形の根元の前は、裂けたスキャンの裏の面が表と細かく混じり黒い粒の塊に見えた。
        //   鉢（錣の付け根より上・吹返しの外）の裏の面は、半径に関わらず鉢の丸い外の向きで照らす
        else if (!gl_FrontFacing) { float kbF = smoothstep(0.145, 0.155, length(vKb.xz)) * smoothstep(0.02, 0.05, vKb.z) * smoothstep(0.08, 0.1, abs(vKb.x)) * smoothstep(uKbRim.y - 0.006, uKbRim.y + 0.006, vKb.y) * (1.0 - smoothstep(uKbRim.z - 0.01, uKbRim.z + 0.01, vKb.y));
          float kbO = smoothstep(uKbRim.x - 0.006, uKbRim.x + 0.006, vKb.y) * (1.0 - kbF); if (kbO > 0.001) { normal = normalize(mix(normal, normalize(vKbN), kbO)); nonPerturbedNormal = normal; } }` : '') + ' }' : '#include <normal_fragment_begin>')
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
        float lum = dot(c, vec3(0.3, 0.59, 0.11));
        float gold = smoothstep(0.6, 0.75, (mx - mn) / (mx + 1e-4)) * smoothstep(0.4, 0.5, c.g / (c.r + 1e-4)) * smoothstep(0.1, 0.16, mx);
        // 11/14 K157（崩れたスキャンの兜）：鋲と糸の撮りむらの小さな金茶の粒が、黒漆の鉢と錣の上に茶色のまだらとして残った。
        //   ぼかした絵でも金に見える所（金具の帯・前立の座）だけを金に残し、粒は黒漆に塗る（全武将の兜に効く）
        ${F76KB ? 'vec3 f76cb = texture2D(map, vMapUv, 3.0).rgb;   // 12/25 F76：金の見分けと鉢の明るさで同じぼかした絵を二度読まない' : ''}
        { vec3 cb = ${F76KB ? 'f76cb' : 'texture2D(map, vMapUv, 3.0).rgb'}; float bx = max(cb.r, max(cb.g, cb.b)), bn = min(cb.r, min(cb.g, cb.b));
          gold *= smoothstep(0.4, 0.65, (bx - bn) / (bx + 1e-4)) * smoothstep(0.2, 0.32, bx); }
        float disc = uKill * (1.0 - smoothstep(0.024, 0.032, min(distance(vKb, uF0), distance(vKb, uF1))));
        float up = smoothstep(uKbRim.x - 0.006, uKbRim.x + 0.006, vKb.y);
        // 吹返し：鉢の外の前の左右の返り
        float fk = smoothstep(0.145, 0.155, length(vKb.xz)) * smoothstep(0.02, 0.05, vKb.z) * smoothstep(0.08, 0.1, abs(vKb.x)) * smoothstep(uKbRim.y - 0.006, uKbRim.y + 0.006, vKb.y) * (1.0 - smoothstep(uKbRim.z - 0.01, uKbRim.z + 0.01, vKb.y));${bw ? `
        // 本人の鉢（頭形・桃形・筋兜）：スキャンの星兜の鋲の列と金の篠垂が鉢の上に残らないよう、鉢はぼかした明るさで塗る
        float bowlK = up * (1.0 - fk) * smoothstep(uKbRim.x + 0.004, uKbRim.x + 0.014, vKb.y);
        lum = mix(lum, dot(texture2D(map, vMapUv, 4.0).rgb, vec3(0.3, 0.59, 0.11)), up * (1.0 - fk));
        gold *= 1.0 - bowlK;` : ''}
        // 11/6 共通（土を被った・籠・鳥の巣の兜）：スキャンの鋲の粒と錣の糸の撮りむらが、茶色の凸凹の塊に見えた。
        //   鉢と錣の明るさはぼかした絵から取り、黒漆の板の照りだけ残す（伝来の当世具足の兜は黒漆の鉢と錣が基本）
        float lumB = dot(${F76KB ? 'f76cb' : 'texture2D(map, vMapUv, 3.0).rgb'}, vec3(0.3, 0.59, 0.11));
        lum = mix(lum, lumB, 0.9 - 0.25 * fk);   // 11/14 K157：吹返しも撮りむらの粒を残さない（以前は吹返しだけ元の絵の明るさのまま）   // 11/8 critic60 八王子：まだ穴だらけ・土を被ったように見えた。ぼかした明るさを九割に
        // 11/14 束B（kaito 11/3 K157「兜が崩れたスキャン」）：鉢と錣のスキャンの錆の粒を金と見て残し、明るさのむらも四倍に開いていたので、
        //   胸像で茶色と金のまだらの兜に写った。金は吹返しだけで拾い、漆と吹返しのむらは半分ほどに締める（板の照りは残る）
        gold *= fk;
        c = mix(c, uLac * (0.66 + 0.75 * lum)${st.kbLace && K744S ? ' * 1.5 + 0.01' : ''}, uLacK * up * (1.0 - fk) * (1.0 - gold) * (1.0 - disc));
        c = mix(c, uFuki * (0.6 + 0.9 * lum), uFukiK * fk * (1.0 - gold) * (1.0 - disc));
        // 威：錣（鉢より下）は黒漆の板に、武将の色の糸を細く通す（糸の色で錣ぜんぶを塗ると茶色や赤の毛の塊に見えた）。
        //   板の段は錣の高さで規則正しく刻む（五段）
        { float row = fract(vKb.y / max(0.01, uKbRim.x) * 5.0);
          float cord = smoothstep(0.62, 0.72, row) * (1.0 - smoothstep(0.86, 0.96, row));
          // K744 二（12/1 iMac 段0）：細い糸一筋では、名の無い侍の錣が黒い髪の塊に見えた（docs/status/k744/kbs/samurai_*_mae）。
          //   毛引の錣は板の頭の黒漆の一筋の下を縅の糸が覆う（いでたち：錣は段になって外へ開く板）。糸の帯を板の六割に広げ、縦の糸目を刻む
          // K744（12/02 クラウドわ）：名の無い侍の錣の糸の横帯（五段・板の四分の一の幅で明るい）が、引きで赤と黒の縞の笠に見えた（docs/status/k744/kbs/shikoro_*）。
          //   胴と同じ素懸に：黒漆の板に、二本一組の縦の糸を間を空けて通す（横に続く帯は板の頭の細い耳糸だけ）。?k744shk=0 で前
          ${st.kbLace && K744S && K744SHK ? '' : '//'}{ float sa = fract(atan(vKb.x, vKb.z) / 6.2831853 * 16.0); float vc = smoothstep(0.30, 0.34, sa) * (1.0 - smoothstep(0.40, 0.44, sa)) + smoothstep(0.52, 0.56, sa) * (1.0 - smoothstep(0.62, 0.66, sa)); cord = max(0.9 * vc * smoothstep(0.08, 0.16, row) * (1.0 - smoothstep(0.9, 0.97, row)), 0.35 * smoothstep(0.84, 0.88, row) * (1.0 - smoothstep(0.92, 0.96, row))); }
          ${st.kbLace && !K744S ? '' : '//'}cord = max(cord, 0.75 * smoothstep(0.3, 0.38, row) * (1.0 - smoothstep(0.9, 0.97, row)) * (0.8 + 0.2 * step(0.35, fract(atan(vKb.x, vKb.z) * 40.0))));
          vec3 plate = (uLacK > 0.5 && dot(uLac, vec3(0.3, 0.59, 0.11)) < 0.08${lk === 'sabiS' ? ' && false' : ''} ? uLac : vec3(0.02, 0.017, 0.014)) * (0.6 + 1.2 * lumB);   // 11/8 critic60 雑賀（四4）：後ろから錣が光の無い黒い塊に見え、首が無いように見えた。黒漆の板に少し地の色を残す
          vec3 shk = mix(plate, min(vec3(1.0), uOdo * (${st.kbLace ? (K744S ? '1.0 + 1.2' : '2.6 + 2.0') : '0.55 + 1.6'} * lumB)), uOdoK * (0.08 + ${st.kbLace ? (K744S ? '0.75' : '0.68') : '0.45'} * cord));
          shk *= 1.0 - 0.35 * smoothstep(0.0, 0.12, row) * (1.0 - smoothstep(0.12, 0.3, row));
          c = mix(c, shk, (1.0 - up) * (1.0 - fk) * (1.0 - gold)); }
        c = mix(c, uDisc * (0.6 + 0.8 * lum), disc);
        c = mix(c, uLac * (0.55 + 0.8 * lum), ${st.myKb ? 'min(1.0, vKbF)' : 'vKbF'});${st.myKb ? `
        // K1840：大名が自分で作った兜（k1840_kata.js の形）。漆・覆輪の金・錣の毛引威（板の裾の漆を残して糸が覆う。細い縦の糸目）
        ${st.j ? 'int pt = int(vKbPt + 0.5); vec3 uLac = pt < 4 ? uPal[pt] : uPal[0], uOdo = uPal[pt];' : ''}
        c = uLac * 1.05; kbMyGold = step(2.3, vKbF) * step(vKbF, 2.7);
        { float row = vKbF - 3.0, on = step(2.9, vKbF), ga = atan(vKb.x, vKb.z) / 6.2831853 * 150.0, fw = fwidth(ga), st1 = mix(smoothstep(0.1, 0.4, abs(fract(ga) - 0.5) * 2.0), 0.7, smoothstep(0.3, 0.7, fw));
          kbMyCord = on * smoothstep(0.2, 0.25, row);
          c = mix(c, uOdo * (0.5 + 0.42 * st1) * (1.0 - 0.45 * smoothstep(0.78, 0.98, row)), kbMyCord); }
        ${st.j ? 'kbQ = pt < 3 ? uPq[pt] : pt == 3 ? 2.0 : uPq.x; if (kbQ > 0.5 && kbQ < 1.5) c *= mix(1.0, 0.8 + 0.2 * sin(vKb.x * 610.0 + 2.0 * sin(vKb.y * 430.0)) * sin(vKb.y * 570.0 + 2.0 * sin(vKb.z * 390.0)), 1.0 - kbMyCord);' : ''}
        c = mix(c, ${st.j ? 'uPal[3]' : `vec3(${st.kane === 'gin' ? '0.62, 0.65, 0.69' : '0.72, 0.51, 0.17'})`}, kbMyGold); bowlK = step(1.5, vKbF) * step(vKbF, 2.2) * smoothstep(uKbRim.x + 0.004, uKbRim.x + 0.014, vKb.y);` : ''}${bw === 'suji' ? `
        // 筋兜：六十二間の板の縁を折り返した細い筋（鉢の腰巻の上から頂の天辺の座の手前まで）。筋の背は照り、間は陰る
        { float sa = fract(atan(vKb.x, vKb.z) / 6.2831853 * 62.0), sd = min(sa, 1.0 - sa);
          float ribM = bowlK * smoothstep(0.014, 0.03, length(vKb.xz));
          float fw = fwidth(atan(vKb.x, vKb.z) / 6.2831853 * 62.0);
          kbRib = (1.0 - smoothstep(0.05, 0.2 + fw, sd)) * ribM * (1.0 - smoothstep(0.2, 0.45, fw));
          c *= mix(1.0, 0.8 + 0.5 * kbRib, ribM * (1.0 - smoothstep(0.2, 0.45, fw)));
          // 天辺の座（頂の小さな金の輪）
          float tp = (1.0 - smoothstep(0.012, 0.016, length(vKb.xz))) * smoothstep(0.006, 0.01, length(vKb.xz)) * bowlK;
          c = mix(c, vec3(0.62, 0.47, 0.22) * (0.7 + 0.6 * lum), tp); }` : ''}
        // K744（12/02 クラウドさ）：鉢（錣の付け根より上・吹返しの外）の裏の面は暗くしない＝裂けたスキャンの内の面が黒い網にならず、外の黒漆と同じ照りで続く
        ${K744H ? 'float kbBack = up * (1.0 - fk) * (1.0 - smoothstep(0.15, 0.17, length(vKb.xz)));' : 'float kbBack = 0.0;'}
        ${K744KBF ? `// K744（12/03 クラウドす）：鍬形の根元の前（鉢の前の眉庇から腰巻の帯・錣の付け根の上下）はスキャンの裏の面が表と細かく混じり、金茶の粒の毛羽立った塊だった（docs/status/k744/kbs/su_kabuto_dbg：青＝裏の面） → 黒漆の一色（ぼかした明るさ）で塗り、裏も表と同じ明るさ
        { float kbFr = smoothstep(0.04, 0.07, vKb.z) * (1.0 - smoothstep(0.11, 0.14, abs(vKb.x))) * smoothstep(uKbRim.x - 0.055, uKbRim.x - 0.045, vKb.y) * (1.0 - smoothstep(uKbRim.x + 0.04, uKbRim.x + 0.06, vKb.y)) * (1.0 - fk);
          ${st.myKb ? '' : 'c = mix(c, (uLacK > 0.5 ? uLac : vec3(0.06, 0.05, 0.045)) * (0.66 + 0.75 * lumB), kbFr);'}   /* K1863：自分で作る兜に裂けは無い。明るい漆の額に四角い濃い跡が出ていた */ kbBack = max(kbBack, kbFr); }` : ''}
        ${K744H && K744KBF ? 'kbBack = max(kbBack, up * (1.0 - fk));   // K744（12/03 クラウドす）：腰巻の帯と鍬形の根元の前の裏も表と同じ明るさ' : ''}
        // K744（12/02 クラウドせ）：眉庇とその上の帯も、裂けたスキャンの裏の面が暗い網の目に見えた（docs/status/k744/nana/samurai_mabisashi_*）→ 裏も表と同じ明るさ（眉庇の幅も吹返しの手前まで広げた）
        ${K744M ? 'kbBack = max(kbBack, clamp(vKbU * 1.25, 0.0, 1.0) * (1.0 - fk));' : ''}
        diffuseColor.rgb = c * (gl_FrontFacing ? 0.82 : mix(0.25, 0.82, kbBack)); }`);
    if (st.j) { sh.vertexShader = 'attribute float kbPt; varying float vKbPt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKbPt = kbPt;'); sh.fragmentShader = 'uniform vec3 uPal[10]; uniform vec3 uPq; varying float vKbPt; float kbQ = 0.0;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = kbQ < 0.5 ? 0.2 : kbQ < 1.5 ? 0.68 : 0.32;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = kbQ < 0.5 ? 0.12 : kbQ < 1.5 ? 0.3 : 0.75;'); }   // K1861：漆の艶・錆地・箔
    if (st.myKb) sh.fragmentShader = 'float kbMyGold = 0.0, kbMyCord = 0.0;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, 0.3, kbMyGold), 0.85, kbMyCord);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(mix(metalnessFactor, 0.75, kbMyGold), 0.0, kbMyCord);');
    if (bw === 'suji') sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hb = kbRib * 0.0009; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection;
        normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hb) * r1 + dFdy(hb) * r2)); }`);
    sh.fragmentShader = 'float kbRib = 0.0;\n' + sh.fragmentShader;
    if (fine && !mat.isMeshPhongMaterial) {
      // 吹返しの革・漆・金箔と錣の糸を、同じ一枚の形の中で描き分ける。
      // 模様の明るさを磨きと擦れにも使い、新しい絵や形は足さない。
      sh.fragmentShader = 'float kbFinishGold, kbFinishLeather, kbFinishCord, kbFinishWear, kbFinishLac;\n' + sh.fragmentShader
        .replace('c = mix(c, uLac * (0.45 + 1.4 * lum)', `
          kbFinishGold = max(gold, max(up * (1.0 - fk) * ${foil ? '1.0' : '0.0'}, fk * ${fk === 'kin' || fk === 'gin' ? '1.0' : '0.0'}));
          kbFinishLeather = fk * ${fk === 'kawa' ? '1.0' : '0.0'} * (1.0 - gold);
          kbFinishCord = (1.0 - up) * (1.0 - fk) * (1.0 - gold);
          kbFinishWear = 1.0 - smoothstep(0.12, 0.48, lum);
          kbFinishLac = uLacK * up * (1.0 - fk) * (1.0 - gold) * ${foil || c == null ? '0.0' : '1.0'};
          c = mix(c, uLac * (0.45 + 1.4 * lum)`)
        .replace('c = mix(c, uDisc * (0.6 + 0.8 * lum), disc);', `c = mix(c, uDisc * (0.6 + 0.8 * lum), disc);
          ${lk === 'sabi' ? `{ vec3 q = vKb * 60.0; float n = fract(sin(dot(floor(q), vec3(12.9898, 78.233, 37.719))) * 43758.5453) * 0.4 + fract(sin(dot(floor(q * 0.33), vec3(39.3, 11.1, 71.7))) * 24634.63) * 0.6;
            c = mix(c, c * mix(vec3(0.86, 0.82, 0.78), vec3(1.12, 1.0, 0.9), n), kbFinishLac); }` : lk === 'kuro' ? 'c = mix(c, c * 0.72, kbFinishLac);' : lk === 'shu' ? 'c = mix(c, c * vec3(1.08, 0.82, 0.78), kbFinishLac);' : lk === 'gin' ? 'c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * 1.7, gold);' : ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(0.34, 0.7, kbFinishWear);
          // 塗った漆は深い色に細い照り。錆地は艶を消す
          roughnessFactor = mix(roughnessFactor, ${lk === 'sabi' ? '0.72 + kbFinishWear * 0.1' : lk === 'sabiS' ? '0.4 + kbFinishWear * 0.1' : '0.13 + kbFinishWear * 0.22'}, kbFinishLac);
          roughnessFactor = mix(roughnessFactor, 0.24 + kbFinishWear * 0.24, kbFinishGold);
          roughnessFactor = mix(roughnessFactor, 0.74 + kbFinishWear * 0.14, kbFinishLeather);
          roughnessFactor = mix(roughnessFactor, 0.86, kbFinishCord);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor = kbFinishGold * (0.82 - kbFinishWear * 0.25) * (1.0 - kbFinishLeather) * (1.0 - kbFinishCord);`);
    }
  };
  // 12/24 F82（K564・読み込みの長さ）：?f82kbkey=1（既定切）で、描き方の鍵に鉢の形の名（頭形・桃形・突盔 ほか）を入れず、文の変わる三つ（形の指定無し・筋兜・その他の形）だけを分ける。
  //   上の onBeforeCompile が鉢の形を読むのは「bw があるか（本人の鉢のぼかし）」と「bw === 'suji'」の二所だけ（伏見城で同じ文の描き方を鉢の形ごとに 4 度ずつ組んでいた）。
  //   初めは筋兜だけを分けて「形の指定無し」と混ぜていた＝文の違う物を使い回していた（場面の外の兜の材質まで一つずつ文を比べて見つけた。_f82_kbsrc2_ev.js）
  mat.customProgramCacheKey = () => (fine ? 'kabuto-finish4|' + lk + '|' + fk : 'kabuto2' + (lk === 'sabiS' ? '|sabiS' : '')) + (F82KBKEY ? (bw ? (bw === 'suji' ? '|suji' : '|bw') : '') : bw ? '|' + bw : '') + (st.kbLace ? '|k744' : '') + (st.myKb ? '|my' + (st.kane || '') : '') + (st.j ? '|j1' : '');   // K744 二：名の無い侍の錣の糸は描き方が別
  KB.mats.set(key, mat);
  return mat;
}
// 前立の形（兜の形の座標。台は眉庇の上の真ん中）。形も材質も一つずつ作って使い回す
const CREST_GEO = new Map();
let CREST_MAT = null;
function crestMats() {
  if (!CREST_MAT) {
    const S = THREE.DoubleSide;
    CREST_MAT = {
      // 金箔押し・鍍金：写真では日陰でも黄金に読める。地の色を本物の金の明るさに（暗い茶では黒い板に見えた）
      gold: armorMaterial({ color: 0xd2a346, metalness: 0.85, roughness: 0.34, side: S }, true),
      // 大滝寺の一益の銀水牛脇立。形と同じく材質も一度だけ作って共有する。
      silver: armorMaterial({ color: 0xdfe3e8, metalness: 0.75, roughness: 0.24, side: S }, true),   // 磨いた銀（灰色の板に見せない。K157）。11/14 束B：金属の度を 0.92 にすると暗い周りを映して灰色の板に写った（胸像）。0.75 で銀の地の色と照りを両方出す
      black: armorMaterial({ color: 0x14110f, metalness: 0.1, roughness: 0.3, side: S }, true),
      red: armorMaterial({ color: 0x8e2416, metalness: 0.05, roughness: 0.35, side: S }, true),
      // 本人の鍬形：使い込んだ鍍金の銅（メトロポリタン美術館の鍬形は、淡い金に擦れと手擦れの茶の曇りが斑に乗る。塗った黄色の板にしない）
      oldgold: armorMaterial({ color: 0xdeb460, metalness: 0.72, roughness: 0.34, side: S }, true),
    };
    // 本の前立は鍍金の真鍮：地は沈んだ金、照りは金色で強く、板の上に磨きむら（照り返しの帯）が走る。
    // 形・材質の数・描く回数は同じ。絵は位置から作る（形に絵の座標が無いので）
    const g = CREST_MAT.gold;
    if (g.isMeshPhongMaterial) { g.color.setHex(0x8a6a2a); g.specular.setHex(0xffcf6a); g.shininess = 38; g.emissive.setHex(0x1a1206); }
    // 写真の金具・漆に寄せる：磨かれた所と曇った所の照りのむら、窪みの黒ずみ（金は茶に、漆は擦れて下地の茶）、細かな打ち傷
    //   縞の模様（sin の帯）は作り物に見えるので使わない。位置から作る斑だけ。形・材質の数・描く回数は同じ
    for (const [k, m] of Object.entries(CREST_MAT)) {
      if (m.isMeshPhongMaterial) continue;
      const lac = k === 'black' || k === 'red';
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = 'varying vec3 vCrP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCrP = position;');
        sh.fragmentShader = `varying vec3 vCrP;
float crH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float crN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(crH(i), crH(i + vec3(1,0,0)), f.x), mix(crH(i + vec3(0,1,0)), crH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(crH(i + vec3(0,0,1)), crH(i + vec3(1,0,1)), f.x), mix(crH(i + vec3(0,1,1)), crH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float crTarn, crPol;
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        {
          float n1 = crN(vCrP * 18.0), n2 = crN(vCrP * 90.0 + 3.0), n3 = crN(vCrP * 6.0 + 11.0);
          crTarn = smoothstep(0.5, 0.85, n3 * 0.55 + n1 * 0.45);
          crPol = smoothstep(0.62, 0.9, n1 * 0.5 + n2 * 0.5) * (1.0 - crTarn);
          ${lac
    ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.7 + vec3(0.07, 0.045, 0.025), crTarn * 0.55);'
    : k === 'silver' ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.46, 0.46, 0.48), crTarn * 0.5) * (0.95 + 0.1 * n2);'
    : k === 'oldgold' ? 'crTarn = smoothstep(0.45, 0.85, n3 * 0.5 + n1 * 0.5); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.38, 0.24), crTarn * 0.6) * (0.92 + 0.16 * n2);'
    : 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.42, 0.26), crTarn * 0.5) * (0.95 + 0.1 * n2);'}
        }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = ${lac ? 'mix(mix(0.2, 0.62, crTarn), 0.14, crPol)' : 'mix(mix(0.26, 0.58, crTarn), 0.14, crPol)'};`)
          .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - crTarn * ${lac ? '0.0' : '0.3'};`)
          // 写真の金具は、映る景色の明暗（上の明るい空・地平の光る帯・下の暗い地面）で強い濃淡が出る。
          // 一様な空を映すと塗った黄色の板に見えるので、映り込みを向きで分ける（反りと面取りの所で帯が流れる）
          // 打ち出し・槌目のゆるい凹凸：平らな板が一様な色に映らないよう、面の向きを少しずつ揺らす
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float crHb = (crN(vCrP * 24.0 + 5.0) * 0.8 + crN(vCrP * 70.0 + 9.0) * 0.2) * ${lac ? '0.0003' : '0.0008'};
          vec3 csx = dFdx(-vViewPosition), csy = dFdy(-vViewPosition);
          vec3 cr1 = cross(csy, normal), cr2 = cross(normal, csx);
          float cdet = dot(csx, cr1) * faceDirection;
          normal = normalize(abs(cdet) * normal - sign(cdet) * (dFdx(crHb) * cr1 + dFdy(crHb) * cr2));
        }`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          vec3 crV = normalize(vViewPosition);
          vec3 crR = (vec4(reflect(-crV, normal), 0.0) * viewMatrix).xyz;
          float crSky = smoothstep(-0.08, 0.3, crR.y), crHz = exp(-pow((crR.y - 0.06) / 0.07, 2.0));
          reflectedLight.indirectSpecular *= ${lac ? 'mix(0.4, 1.15, crSky) + 0.5 * crHz' : 'mix(0.55, 1.15, crSky) + 0.9 * crHz'};
          // 磨きのむら：大きな斑で照りの強さを変える（鏡のように一様な板にしない）
          reflectedLight.indirectSpecular *= ${lac ? '1.0' : '0.45 + 0.9 * crN(vCrP * 9.0 + 2.0)'};
        }`);
      };
      // 12/24 F82 ?f82kbkey=1（既定切）：漆の前立（black・red）は描き方の文が同じ＝鍵を一つに。金属（金・銀・古金）は後で金だけに足す描き分けがあり文が違うので、名のまま分ける
      //   （初めは金属もまとめたが、松川で銀・古金の文が使い回しの中から消えた＝文の違う物を混ぜていた。二つの頁の文の組を比べて見つけた）
      m.customProgramCacheKey = F82KBKEY ? () => 'crest-' + (lac ? 'lac' : k) : () => 'crest-' + k;
    }
  }
  return CREST_MAT;
}
// 前立の台（鍬形台・角元）：前立が鉢の前に浮いた切り抜きに見えないよう、下の端に金の受けを付ける。形ごとに一度だけ作る
const CREST_MOUNT = new Map();
function crestMount(g) {
  if (CREST_MOUNT.has(g.uuid)) return CREST_MOUNT.get(g.uuid);
  const p = g.attributes.position;
  let minY = Infinity; for (let i = 0; i < p.count; i++) minY = Math.min(minY, p.getY(i));
  let n = 0, cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < minY + 0.015) { cx += p.getX(i); cz += p.getZ(i); n++; x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); }
  let out = null;
  if (n && isFinite(minY)) {
    cx /= n; cz /= n;
    const w = Math.min(0.07, Math.max(0.03, (x1 - x0) * 0.6));
    // 下へすぼまる受け（前は丸く膨らむ）と、鉢へ留める細い帯
    const sock = new THREE.CylinderGeometry(w * 0.5, w * 0.36, 0.032, 14, 1); sock.scale(1, 1, 0.42); sock.translate(cx, minY + 0.004, cz - 0.004);
    const band = new THREE.CylinderGeometry(w * 0.56, w * 0.56, 0.006, 14, 1); band.scale(1, 1, 0.46); band.translate(cx, minY + 0.02, cz - 0.004);
    out = mergeGeometries([sock.toNonIndexed(), band.toNonIndexed()].map((q) => { q.deleteAttribute('uv'); return q; }));
  }
  CREST_MOUNT.set(g.uuid, out);
  return out;
}
const CREST_NAMED = new THREE.Matrix4();
const CREST_M = new THREE.Matrix4().makeTranslation(0, 0.162, 0.142).multiply(new THREE.Matrix4().makeRotationX(-0.14));
const CREST_BACK = new THREE.Matrix4().makeTranslation(0, 0.25, -0.07).multiply(new THREE.Matrix4().makeRotationX(0.25));
const MY_CRESTZ = { hishi: new THREE.Matrix4().makeTranslation(0, 0.016, 0.02), nichiR: new THREE.Matrix4().makeTranslation(0, 0.02, 0.022), mika: new THREE.Matrix4().makeTranslation(0, 0.006, 0.012) };
setOldCrest((kind) => { const own = realCrestGeometry(kind, true, true) !== undefined || !!namedCrestGeometry(kind), mx = own ? CREST_NAMED : MY_CRESTZ[kind] ? MY_CRESTZ[kind].clone().multiply(CREST_M) : CREST_M, L = crestGeo(kind); return L?.length ? L.flatMap(([g, key]) => { const mt = isRealCrest(kind) ? null : crestMount(g); return [[g, key, mx], ...(mt ? [[mt, key, mx]] : [])]; }) : null; });   // K1861：前からの前立（羽・水牛・三鈷剣・菱・売り物の三つ）も重ねられるように渡す
// 1/01 一コマの山：立物の形・吹返しの紋だけを先に作る（k0101_yoi.js・戦の乱数は引かない）
const noRand = (f) => { const R0 = Math.random; let x = 0x1d37; Math.random = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296; try { f(); } finally { Math.random = R0; } };
export const crestYoi = (kind, lo) => noRand(() => { if (!lo) { const L = crestGeo(kind); if (!isRealCrest(kind) && !/^kuwaH/.test(kind)) for (const [g] of L || []) crestMount(g); } else if (isMaedate(kind)) realCrestGeometry(kind, false, true); });
// 1/01 一コマの山の残り（?k0101y2=0 で前）：遠い兜・立物の軽い形（頂点のまとめ直し＋面減らしの依頼）を初めて描くコマで作って 40ms 止まっていた。同じ物を先に一つずつ作る
export const farBowlYoi = (kind) => { const g = kind ? kbBowlGeo(KB.loN, kind) : KB.loN; keepCpuGeo(g); lighterGeo(kbIndexed(g), 900, THREE); };
export const farCrestYoi = (kind) => noRand(() => { for (const [g] of crestGeo(kind) || []) { keepCpuGeo(g); lighterGeo(kbIndexed(g), 400, THREE); } });
// 名のある将の兜の絵の仕組み（shader）も鉢の型ごとに先に組む（出たコマで setHumanCompiler が組むのと同じ口・同じ鍵。突盔形の一つで 23ms）
export const kbProgYoi = (kind) => noRand(() => { if (COMPILE) COMPILE(new THREE.Mesh(kbBowlGeo(KB.hiN, kind), nearSurfaceMaterial(kabutoMat({ lac: 'kuro', fuki: 'lac', bowl: kind, crest: 'none' }), 'kabuto'))); });   // 近くの面の手当て（描く時と同じ材質）
export const monYoi = (mon) => noRand(() => { if (KB.fuki[0] && KB.fuki[1]) monDecal(mon, 0xc9a24a); });
function crestGeo(kind) {
  // 名のある武将の立物は、添えの形（鹿角・白熊・纓など）も材質ごとに付ける
  const real = realCrestGeometry(kind, true, true);
  const named = real !== undefined ? real : namedCrestGeometry(kind);
  if (named) return [[named[0], named[1]], ...(named[2] || [])];
  if (CREST_GEO.has(kind)) return CREST_GEO.get(kind);
  const flat = (pts, d = 0.004) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; };
  // 刃：二次の曲線を芯に、幅 w0→w1 で細る板（sd で左右）
  const blade = (sd, p1, p2, w0, w1) => {
    const L = [], R = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, a = (1 - t) ** 2, b = 2 * (1 - t) * t, e = t * t;
      const x = b * p1[0] + e * p2[0] + a * 0.012, y = b * p1[1] + e * p2[1];
      const dx = 2 * (1 - t) * (p1[0] - 0.012) + 2 * t * (p2[0] - p1[0]), dy = 2 * (1 - t) * p1[1] + 2 * t * (p2[1] - p1[1]);
      const l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
      L.push([sd * (x - dy / l * w), y + dx / l * w]); R.push([sd * (x + dy / l * w), y - dx / l * w]);
    }
    return flat(sd > 0 ? [...R, ...L.reverse()] : [...L, ...R.reverse()]);
  };
  const dai = () => { const g = new THREE.BoxGeometry(0.05, 0.026, 0.007); g.translate(0, 0.008, 0); return g.toNonIndexed(); };
  const parts = [];   // [形, 材質の鍵]
  const kuwa = (sp, h, w0, w1) => { for (const sd of [1, -1]) parts.push([blade(sd, [0.07, 0.03], [sp, h], w0, w1), 'gold']); parts.push([dai(), 'gold']); };
  if (kind === 'hishi') parts.push([flat([[0, 0.025], [0.065, 0.075], [0, 0.125], [-0.065, 0.075]]), 'gold']);
  // 本人の鍬形（kuwaH・大きな kuwaHL）：メトロポリタン美術館の筋兜（阿古陀形・DT304722）の鍬形に寄せる。
  //   眉庇の上の鍬形台（U の字の受け）から、細い茎が立ち、先で外へ剣のように開き、内に丸い耳と切り込み。
  //   板は縁を丸めた厚み（切り絵にしない）、左右の先は鉢の丸みに沿って後ろへ反る。地は擦れて曇った古い鍍金（oldgold）
  if (kind === 'kuwaH' || kind === 'kuwaHL') {
    const s = kind === 'kuwaHL' ? 1.22 : 1, bev = { depth: 0.0024, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 6 };
    const ext = (pts) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), bev); g.translate(0, 0, -0.0012); return g.toNonIndexed(); };
    const B = [[0.036, 0.035], [0.038, 0.09], [0.045, 0.15], [0.05, 0.19], [0.044, 0.225], [0.046, 0.25], [0.06, 0.262], [0.074, 0.252], [0.085, 0.24], [0.118, 0.255], [0.165, 0.265], [0.125, 0.235], [0.09, 0.2], [0.07, 0.16], [0.058, 0.1], [0.05, 0.035]];
    for (const sd of [1, -1]) { const pts = B.map(([x, y]) => [sd * (0.036 + (x - 0.036) * s), 0.035 + (y - 0.035) * s]); parts.push([ext(sd > 0 ? pts : pts.reverse()), 'oldgold']); }
    // 鍬形台：外は丸い U、内は浅い U の受け。真ん中に剣を受ける小さな座
    const dai = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.08 + 0.84 * i / 12); dai.push([Math.cos(a) * 0.062, 0.05 + Math.sin(a) * 0.05]); }
    for (let i = 12; i >= 0; i--) { const a = Math.PI * (1.12 + 0.76 * i / 12); dai.push([Math.cos(a) * 0.044, 0.056 + Math.sin(a) * 0.032]); }
    parts.push([ext(dai), 'oldgold']);
    const za = new THREE.CylinderGeometry(0.009, 0.009, 0.005, 10); za.rotateX(Math.PI / 2); za.translate(0, 0.012, 0.003); parts.push([za.toNonIndexed(), 'oldgold']);
    for (const [g] of parts) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - 0.55 * x * x); } }
  }
  if (kind === 'kuwa') kuwa(0.085, 0.16, 0.016, 0.007);
  if (kind === 'kuwaL') kuwa(0.12, 0.22, 0.018, 0.008);
  if (kind === 'tentsuki') { for (const sd of [1, -1]) parts.push([blade(sd, [0.03, 0.12], [0.1, 0.3], 0.022, 0.05), 'gold']); parts.push([dai(), 'gold']); }
  if (kind === 'mika') {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI * 1.12 + (i / 20) * Math.PI * 0.76; pts.push([Math.cos(a) * 0.15, 0.155 + Math.sin(a) * 0.15]); }
    for (let i = 20; i >= 0; i--) { const a = Math.PI * 1.12 + (i / 20) * Math.PI * 0.76; pts.push([Math.cos(a) * 0.143, 0.179 + Math.sin(a) * 0.143]); }
    parts.push([flat(pts), 'gold'], [dai(), 'gold']);
  }
  if (kind === 'nichi' || kind === 'nichiR') {
    const d = new THREE.CylinderGeometry(0.048, 0.048, 0.004, 28); d.rotateX(Math.PI / 2); d.translate(0, 0.07, 0);
    const st = new THREE.BoxGeometry(0.01, 0.03, 0.005); st.translate(0, 0.012, 0);
    parts.push([d.toNonIndexed(), kind === 'nichiR' ? 'red' : 'gold'], [st.toNonIndexed(), 'gold'], [dai(), 'gold']);
    if (kind === 'nichiR') { const r = new THREE.TorusGeometry(0.049, 0.0035, 5, 28); r.translate(0, 0.07, 0); parts.push([r.toNonIndexed(), 'gold']); }
  }
  // 歯朶（家康の歯朶具足の前立）：台から扇に開く金の葉を左右に三枚ずつと真ん中に一枚
  if (kind === 'shida') {
    for (const sd of [1, -1]) {
      parts.push([blade(sd, [0.02, 0.07], [0.04, 0.135], 0.026, 0.005), 'gold']);
      parts.push([blade(sd, [0.045, 0.055], [0.08, 0.1], 0.024, 0.005), 'gold']);
      parts.push([blade(sd, [0.06, 0.03], [0.105, 0.055], 0.02, 0.004), 'gold']);
    }
    parts.push([blade(1, [0.0, 0.08], [-0.012, 0.15], 0.022, 0.005), 'gold'], [dai(), 'gold']);
  }
  // 馬藺（秀吉の馬藺の後立）：鉢の後ろから光のように開く細い金の葉。形の座標は後ろの台が原点
  if (kind === 'bari') {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2.3, Ln = 0.27;
      const sx = Math.abs(Math.sin(a)), sd = a < 0 ? -1 : 1;
      parts.push([blade(sd, [sx * Ln * 0.5 + 0.006, Math.cos(a) * Ln * 0.5], [sx * Ln, Math.cos(a) * Ln], 0.012, 0.003), 'gold']);
    }
  }
  if (kind === 'tsuno') {
    for (const sd of [1, -1]) {
      const main = new THREE.CatmullRomCurve3([[0.015, 0, 0], [0.05, 0.05, -0.01], [0.075, 0.12, -0.03], [0.06, 0.2, -0.06]].map(([x, y, z]) => new THREE.Vector3(sd * x, y, z)));
      const tine = new THREE.CatmullRomCurve3([[0.062, 0.085, -0.02], [0.095, 0.12, -0.02], [0.11, 0.16, -0.03]].map(([x, y, z]) => new THREE.Vector3(sd * x, y, z)));
      parts.push([new THREE.TubeGeometry(main, 12, 0.007, 5).toNonIndexed(), 'black'], [new THREE.TubeGeometry(tine, 6, 0.005, 5).toNonIndexed(), 'black']);
    }
  }
  // 材質ごとに一つの形にまとめる
  const by = {};
  for (const [g, k] of parts) { for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); (by[k] = by[k] || []).push(g); }
  const out = Object.entries(by).map(([k, gs]) => { const g = mergeGeometries(gs); g.computeVertexNormals(); g.computeBoundingSphere(); return [g, k]; });
  CREST_GEO.set(kind, out);
  return out;
}
const MON_PLANE = new THREE.PlaneGeometry(0.058, 0.058);
const MON_FUKI = new WeakMap();   // 兜の型ごとの、左右の吹返の紋を一つにした形
let SHINOBI = null;
const SHINOBI_MAT = new Map();
// 忍緒：鉢の裏の鐶から出て、面頬の頬の折釘に掛けて回し、顎の下で結ぶ丸組の組紐（三本の束を組んだ目）
// 形の座標は兜と同じ（錣の裾が y=0・前が +z）。面頬は頭の骨から MP_FIT（兜の座標で頬の折釘はおよそ ±0.084, 0.052, 0.06）
// 結び方・寸法は千葉県立中央博物館「忍緒」の図を手掛かりにした復元案
const SHINOBI_HOOK = [0.084, 0.052, 0.062];
function shinobiGeo() {
  if (SHINOBI) return SHINOBI;
  const parts = [], [hx, hy, hz] = SHINOBI_HOOK;
  for (const sd of [-1, 1]) {
    // 鐶（吹返の裏）→ 頬の外 → 折釘の下を回る → 顎の下の結び目
    const path = new THREE.CatmullRomCurve3([[0.13, 0.15, 0.02], [0.122, 0.1, 0.045], [hx + 0.016, hy + 0.012, hz - 0.004], [hx + 0.013, hy - 0.012, hz + 0.01],
      [0.07, -0.02, 0.1], [0.028, -0.048, 0.125], [0.008, -0.052, 0.13]].map(([x, y, z]) => new THREE.Vector3(sd * x, y, z)));
    // 三本の束を組む（丸組）。束ごとに位相を 120° ずらし、目が斜めに走って見える
    const M = 56;
    for (let k = 0; k < 3; k++) {
      const ph = k * Math.PI * 2 / 3, pts = [];
      for (let i = 0; i <= M; i++) {
        const t = i / M, p = path.getPoint(t), tg = path.getTangent(t), n = new THREE.Vector3(0, 0, 1).cross(tg).normalize(), b = tg.clone().cross(n);
        const a = t * 34 + ph; pts.push(p.addScaledVector(n, Math.cos(a) * 0.0011).addScaledVector(b, Math.sin(a) * 0.0011));
      }
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 84, 0.0011, 4).toNonIndexed());   // 細い忍緒（K157：太すぎた）
    }
  }
  // 顎の下の結び目（片蝶の輪）と房のない二本の垂れ
  const knot = new THREE.TorusKnotGeometry(0.007, 0.0028, 24, 4, 2, 3); knot.translate(0, -0.054, 0.131); parts.push(knot.toNonIndexed());
  for (const sd of [-1, 1]) {
    const loop = new THREE.TorusGeometry(0.012, 0.0026, 4, 12); loop.scale(1, 0.6, 1); loop.rotateZ(sd * 0.35); loop.translate(sd * 0.018, -0.05, 0.13); parts.push(loop.toNonIndexed());
    const tail = new THREE.CylinderGeometry(0.0027, 0.0022, 0.06, 5); tail.rotateZ(sd * 0.2); tail.translate(sd * 0.008, -0.085, 0.128); parts.push(tail.toNonIndexed());
  }
  for (const g of parts) for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  SHINOBI = mergeGeometries(parts); SHINOBI.computeBoundingSphere();
  return SHINOBI;
}
// 面頬の頬の折釘（緒を掛ける L 字の釘）。面頬を付ける人だけ
let SHINOBI_HOOKS = null;
function shinobiHooks() {
  if (SHINOBI_HOOKS) return SHINOBI_HOOKS;
  const parts = [], [hx, hy, hz] = SHINOBI_HOOK;
  for (const sd of [-1, 1]) {
    const peg = new THREE.CylinderGeometry(0.0035, 0.004, 0.016, 6); peg.rotateZ(Math.PI / 2); peg.translate(sd * (hx + 0.002), hy, hz); parts.push(peg.toNonIndexed());
    const tip = new THREE.CylinderGeometry(0.003, 0.0035, 0.012, 6); tip.translate(sd * (hx + 0.01), hy + 0.005, hz); parts.push(tip.toNonIndexed());
  }
  for (const g of parts) for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  SHINOBI_HOOKS = mergeGeometries(parts); SHINOBI_HOOKS.computeBoundingSphere();
  return SHINOBI_HOOKS;
}
function shinobiMat(col) {
  const k = col ?? 0x3a2a20;
  // 本物の忍緒は紺か茶の沈んだ色（K157 11/3「顎紐が真っ青」）：威の色の鮮やかさと明るさを落とす
  if (!SHINOBI_MAT.has(k)) { const c = new THREE.Color(k), h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.6, Math.min(h.l, 0.03)); SHINOBI_MAT.set(k, armorMaterial({ color: c, metalness: 0, roughness: 0.85 }, true)); }
  return SHINOBI_MAT.get(k);
}
// 遠い兜（KB_FAR m より先・本人の外）は面を減らした形（K210：60m 先の騎馬武者の兜が一つ七千面のままだった）
const KB_FAR = 22;
const KB_CORD = 8;   // 忍緒・折釘を描く近さ（m）
// 面を減らす（lighterGeo）には番号付きの形が要る。番号の無い立物は一度だけ頂点をまとめた形を作って持たせる
const kbIndexed = (g) => {
  if (g.index) return g;
  const ud = g.userData;
  if (ud.kbIdx === undefined) { try { ud.kbIdx = g.attributes.position.count > 1200 ? mergeVertices(g, 1e-4) : null; } catch (e) { ud.kbIdx = null; } }
  return ud.kbIdx || g;
};
function kbFarLod(m, h, hi) {
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld.elements, c = cam.matrixWorld.elements;
    const far = !h.u.isPlayer && (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2 > KB_FAR * KB_FAR;
    const want = far && lighterGeo(kbIndexed(hi), 900, THREE) || hi;
    if (m.geometry !== want) m.geometry = want;
  };
  m.userData.lodObr = m.onBeforeRender;   // 形を選ぶだけ＝兵の束（army_human_batch.js）が先に呼んで束へ入れてよい（11/24 K564【難】）
}
const K744N = typeof location === 'undefined' || !/[?&]k744n=0/.test(location.search);   // K744 二：?k744n=0 で前（錣は家の糸の細い一筋）
const K1204_RIDER = typeof location === 'undefined' || !/[?&]k1204rider=0/.test(location.search);
const K753 = typeof location === 'undefined' || !/[?&]k753=0/.test(location.search);   // K753 名の無い武将の見た目（kaito 12/05）
const K744S = typeof location === 'undefined' || !/[?&]k744s=0/.test(location.search);   // K744 侍：?k744s=0 で前（前立無し・錣の糸が沈む・艶の無い鉢）
// K705（12/04 iMac 顔と兜の係）：名のある武将（K705 の体）の頭は SRC より小さく低いのに、兜は SRC の頭の高さに座っていた。
//   眉庇と眉の間に額と頭の地肌が指二本ほど出て、帽子を載せたように浮いて見えた（docs/status/k705/k1204_kabuto_*（mae・ato））。
//   本の着付け（いでたち）は眉庇が眉のすぐ上・錣が耳の後ろを覆う。K705 の体だけ兜を 2.5cm 下げ、鉢を 1.08 倍に（3cm 下げて大きさそのままでは、鉢の割れ目から頭の地肌が覗いた）。?k705kb=0 で前・?k705kb=<cm> で下げを試す
const KB705 = (() => { const q = typeof location === 'undefined' ? '' : location.search, m = q.match(/[?&]k705kb=(-?[\d.]+)/); const cm = m ? +m[1] : 2.5; return cm ? { dy: -cm / 100, dz: 0, s: 1.08 } : { dy: 0, dz: 0, s: 1 }; })();
function kb705(h, fit, kind = 'gen') { const M0 = h.k705 ? new THREE.Matrix4().makeTranslation(0, KB705.dy, KB705.dz).multiply(fit).multiply(new THREE.Matrix4().makeScale(KB705.s, KB705.s, KB705.s)) : fit;
  // K1228b（F95・?f95kabuto=1）：今の置き方の後に、Blender（tools/f95_kabuto.py）が頭と兜の形から測った合わせ（兜の受けの座標の行列）を掛ける。数値はここに持たない
  if (F95KABUTO && h.k705 && (F95_KABUTO_FIT[kind] || F95_KABUTO_FIT.gen)) { h.f95kb = kind;   /* 確かめの道具が鉢の型を読む */ const R = restMatrix('Head'); return new THREE.Matrix4().copy(R).multiply(_f95kbC.fromArray(F95_KABUTO_FIT[kind] || F95_KABUTO_FIT.gen)).multiply(_f95kbR.copy(R).invert()).multiply(M0); }
  return M0; }
const _f95kbC = new THREE.Matrix4(), _f95kbR = new THREE.Matrix4();
function dressKabuto(h) {
  const hd = SRC.rest.Head, k = KB_FIT.s, L = h.look || {};
  // Rodin の兜の武将：鍬形・吹返しも形と絵に入っているので、前立・紋は足さない
  if (KB.rodin && RODIN_KB.has(typeof L.face === 'string' ? L.face.slice(2) : '')) {
    // 1.11 平たい顔（12/04 F14）：K705 の体（顔が低く小さい）では +3cm で眉庇が額の上へ浮き、額と頭の上が丸ごと見えた（光秀）。K705 の体だけ上げない。?kao1204=0 で前
    const fit = new THREE.Matrix4().makeTranslation(hd.x, hd.y + KB_FIT.y + (h.k705 && !/[?&]kao1204=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 0.03), hd.z + KB_FIT.z);   // 眉庇が目にかからない高さ
    const m = attachBody(h, 'Head', KB.rodin.geo, kb705(h, fit, 'rodin'), KB.rodin.mat);
    m.userData.surfaceBase = m.material; m.frustumCulled = true; h.parts.kabuto = m; kbFarLod(m, h, KB.rodin.geo);
    return;
  }
  // 写真から作った星兜の武将（K257）：吹返し・錣も形と絵に入っているので、前立・紋は足さない
  if (KB.hoshi && (HOSHI_KB.has(typeof L.face === 'string' ? L.face.slice(2) : '') || HOSHI_KB.has(String(h.u?.name || '').replace(/^.* /, '')))) {   // 武将表に無い人（大谷吉治）は名で拾う
    const fit = new THREE.Matrix4().makeTranslation(hd.x, hd.y + KB_FIT.y + HOSHI_KB_Y, hd.z + KB_FIT.z);
    const m = attachBody(h, 'Head', KB.hoshi.geo, kb705(h, fit, 'hoshi'), KB.hoshi.mat);
    m.userData.surfaceBase = m.material; m.frustumCulled = true; h.parts.kabuto = m; kbFarLod(m, h, KB.hoshi.geo);
    return;
  }
  // 名の無い騎馬武者：Lupa の筋兜（鍬形・錣込み）。前立・紋は足さない
  if (!L.kbTri && lupaKabutoFor(h.u, L)) {   // K1849：侍大将の本人（look.kbTri）は表の兜（黒に金の小ぶりの鍬形）。乗馬の兵の筋兜の枝を通さない
    const fit = new THREE.Matrix4().makeTranslation(hd.x, hd.y + KB_FIT.y + 0.03, hd.z + KB_FIT.z);
  // 名の無い徒歩の侍の半分：写真から作った頭形兜（K257）。前立・紋は足さない
  if (!h.k697 && tsgKabutoFor(h.u, L)) {   // K705①：K697 の侍は焼き込んだ兜と同じワット館の兜（頭形兜の写真の形は毛の塊に見えた）
    const fit = new THREE.Matrix4().makeTranslation(hd.x, hd.y + KB_FIT.y + TSG_KB_Y, hd.z + KB_FIT.z);
    const m = attachBody(h, 'Head', KB.tsg.geo, fit, KB.tsg.mat);
    m.userData.surfaceBase = m.material; m.userData.surfaceFine = m.material; m.frustumCulled = true; h.parts.kabuto = m; kbFarLod(m, h, KB.tsg.geo);
    return;
  }
    const m = attachBody(h, 'Head', KB.lupa.geo, fit, KB.lupa.mat);
    m.userData.lupa = true; m.userData.surfaceBase = m.material; m.userData.surfaceFine = m.material; m.frustumCulled = true; h.parts.kabuto = m; kbFarLod(m, h, KB.lupa.geo);   // 名の無い兵は遠近で材質を替える（surfaceFine が無いと材質が undefined になり描画が落ちた）
    return;
  }
  const st = kabutoStyle(L);
  // K744 二（12/1 iMac 段0）：名の無い侍（K697 の体）の錣の糸は、胴・袖・草摺と同じ縅の色に（胴は人ごとの縅なのに、錣だけ家の黒い糸で、兜が髪の塊に見えた）
  if (K744N && !L.myKb && h.kbOdo != null && (K744S || !namedKacchu(L))) { st.odo = h.kbOdo; st.kbLace = true; }   // K744 侍（12/1）：戦の型の具足（kacchu.generic）の侍は namedKacchu が真で、ここを通らず錣が黒いままだった（h.kbOdo は名の無い侍にしか付かない）
  // K744 侍（12/1 クラウド）：名の無い侍の兜に前立（三日月・日輪・鍬形）。前は全員が立物無しで、黒い鉢が髪の塊に見えた。
  //   （六人に一人は立物無し）形と材質は名のある武将の前立と同じ物の使い回し（手本：メトロポリタン美術館 04.4.9 の金の前立・2001.642 の筋兜。docs/status/k744/kbs/tehon.md）
  if (K744S && st.kbLace) st.bowl = Math.floor((h.seed || 0) * 89) % 3 ? 'suji' : 'momo';   // 12/2：頭形の小さい椀（zunari_s）は鉢が帽子のように小さく見えた。筋兜と桃形に
  // 12/04 クラウドさ（1.11『武将の見た目（騎馬武者と分ける）』・設楽原で名の無い騎馬武者が金の鍬形で名のある武将と同じ姿）：名の無い騎馬武者（kabuto_m・赤備えの割菱も）の立物は黒漆の練革に。金の立物は名のある武将の印。?k1204rider=0 で前
  // K753（kaito 12/05「名前は出さない武将これとかいいね」・本『騎馬武者スタイル』96頁の写真）：名の無い武将（u.type busho・武将表に無い人）は、濃紺の鉢・黒の吹返し・
  //   金の高い鍬形（大鍬形）。名の無い騎馬武者の黒い立物（K1204_RIDER）にはしない（武将は騎馬武者と分ける印）。名のある武将は変えない。?k753=0 で前
  const k753 = K753 && !L.k1834 && h.u?.type === 'busho' && !h.u?.isPlayer && L.face !== 'player' && !(typeof L.face === 'string' && L.face.startsWith('g:')) && !L.kbCrest && !L.sohei && !L.kosode;
  if (k753) { st.lac = 'kon'; st.fuki = 'kuro'; if (st.crest === 'none') st.crest = 'kuwa'; st.crestInk = null; st.crestInkAll = false; st.bowl = 'suji'; st.k753 = true; }   // 立物は戦の型の具足の鍬形（置き場を持つ形）のまま金で
  if (!k753 && !L.k1834 && K1204_RIDER && !h.u?.isPlayer && L.face !== 'player' && !(typeof L.face === 'string' && L.face.startsWith('g:')) && (L.hat === 'kabuto_m' || h.u?.type === 'cavalry' || h.u?.mounted || h.u?.horse) && !L.kbCrest) { st.crestInk = 'black'; st.crestInkAll = true; }
  if (K744S && st.kbLace && st.crest === 'none') st.crest = ['mika', 'nichi', 'none', 'kuwa', 'nichi', 'mika'][Math.floor((h.seed || 0) * 67) % 6];
  if (L.myKb) { st.k753 = false; Object.assign(st, kabutoStyle(L), { crestInkAll: false }); }   // K1840：作った兜は、上の体ごとの上書き（名の無い武将の鍬形・騎馬武者の黒い立物）を受けない
  const fit = kb705(h, new THREE.Matrix4().makeTranslation(hd.x, hd.y + KB_FIT.y, hd.z + KB_FIT.z).multiply(new THREE.Matrix4().makeScale(k, k, k)), 'gen_' + (st.dragon ? 'hi' : st.bowl || 'n'));   // K1228b：鉢の型ごとの合わせ（旗 ?f95kabuto の時だけ使う）
  // 吹返しの紋（家紋の絵は陣羽織と同じ作り。金で）
  const monMat = st.mon && KB.fuki[0] && KB.fuki[1] ? (monDecal(st.mon, st.myKb ? (st.kane === 'gin' ? 0xeef1f5 : 0xf6e3b4) : 0xc9a24a) || {}).material : null;
  const my = st.myKb && (st.j ? iroHachi : hachiGeo)(st.kara || st.bowl, st.kata);
  const G = my ? [my, my] : st.dragon ? [KB.hi, KB.lo] : st.bowl ? [kbBowlGeo(KB.hiN, st.bowl), kbBowlGeo(KB.loN, st.bowl)] : [KB.hiN, KB.loN];
  keepCpuGeo(G[1]);   // 遠い兜の面減らしが読む（11/18 K365）
  // K1849（12/29）：侍大将の本人は体（kacchu7 の武将の形 16,471）＋兜（15,999）で武将（約 28,000）を超える → 兜は軽い方の形へ（look.kbTri が印）。k1834_sugata.js の表だけが入れる
  if (L.k1834 && L.kbTri) G[0] = G[1];   // 遠い時の形（もう読み込んである軽い兜）を近くでも使う
  // 12/06 柴田の錆地（sabiS）：名のある武将は近くでも surfaceBase のまま（humans_runtime.js qualityKeeper）なので、細かい材質（漆の照り・錣の糸の粗さ）を元にする
  const m = attachBody(h, 'Head', G[0], fit, kabutoMat(st, !!monMat, st.lac === 'sabiS'));
  m.userData.surfaceBase = m.material;
  m.userData.surfaceFine = kabutoMat(st, !!monMat, true);
  m.frustumCulled = true;
  let kbHi = false;
  // 名のある武将の前立（kabuto_maedate.js）は近い兜の時だけ細かい形。遠い兜では枚数を落とした形に替える（kaito 10/30）
  const crestLod = [];
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld.elements, c = cam.matrixWorld.elements;
    const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2;
    // 10/24：本人のほかは 4m の内だけ細かい兜（1万6千。その先は3千。以前は武将は何m先でも細かい・兵は 17m まで）
    const near = DOMARU.kbNear + (kbHi ? 0.5 : 0);
    let want = !cam.isOrthographicCamera && (h.u.isPlayer || d2 < near * near && (qualityKeeper(h.u) || m.userData.hiOK !== false)) ? G[0] : G[1];
    if (!cam.isOrthographicCamera) kbHi = want === G[0];
    // 遠い兜と立物（KB_FAR m より先）は、さらに面を減らした形（K210：60m 先の武将の鍬形が一つ四千五百面のままだった）
    const far = !h.u.isPlayer && d2 > KB_FAR * KB_FAR;
    if (far) want = lighterGeo(kbIndexed(G[1]), 900, THREE) || G[1];
    if (m.geometry !== want) m.geometry = want;
    // K744 面頬（12/2 クラウドさ）：K705 の体の人は遠い形への替え（setFar）を通らず、面頬が何m先でも一つずつ描かれる。兜と同じく KB_FAR より先は描かない（一コマ遅れで足りる）
    if ((h.k705 || h.k705s) && h.parts.menpo && !cam.isOrthographicCamera) h.parts.menpo.visible = !far;
    for (const [c, hi, lo] of crestLod) { const g = kbHi ? hi : far && lighterGeo(lo, 400, THREE) || lo; if (c.geometry !== g) c.geometry = g; }
    for (const c of m.children) {
      // 忍緒・吹返しの紋（kbTiny）は KB_FAR より先では見分けられないので描かない（道明寺155秒で遠い名のある将の頭の小物が一つずつ描く回数を使っていた・K564）。影の目では替えない
      // 11/28 クラウドわ（K564 上杉の手取川）：忍緒と面頬の折釘（太さ数ミリ・一本一万三千頂点）は 8m より先では一画素にも満たないので、本人の外は 8m の内だけ描く（乱戦で名のある将ごとに一回ずつ描いていた）
      if (c.userData.kbTiny) { if (!cam.isOrthographicCamera) c.visible = c.userData.kbCord ? h.u.isPlayer || d2 < KB_CORD * KB_CORD : !far; continue; }
      const base = c.userData.kbBase || (keepCpuGeo(c.geometry), c.userData.kbBase = c.geometry);   // 前立・吹返しの元の形も面減らしが読む
      if (crestLod.some((x) => x[0] === c)) continue;
      const g = (far || c.userData.kbJ && d2 > KB_FAR * KB_FAR) && lighterGeo(kbIndexed(base), 400, THREE) || base;   // K1861：重ねた飾りは本人でも遠い形へ
      if (c.geometry !== g) c.geometry = g;
    }
  };
  // 11/24 K564【難】手取川（クラウドさ）：この描く前の手は兜と立物の形・小物の見せ隠しを選ぶだけ。兵の束はこれを先に呼んでから束へ入れる
  //   （これまで onBeforeRender を持つ兜は束に入らず、乱戦の名のある将・騎馬の兜が一つずつ描かれていた＝手取川126秒で sock:Head の下の兜 19回）
  m.userData.lodObr = m.onBeforeRender;
  const add = (geo, mat, mx) => { keepCpuGeo(geo); const c = new THREE.Mesh(geo, mat); c.matrixAutoUpdate = false; c.matrix.copy(mx); c.castShadow = true; m.add(c); return c; };
  if (st.j) { const g = tachiGeo(st.j, st.kara || st.bowl, my.index.count / 3); if (g) Object.assign(add(g, maeMat('kin', 0, iroHyo(st.j, st.jid)), CREST_NAMED).userData, { kbCrest: true, kbJ: 'k' }); }   // K1861：四か所の飾りを一つの形に
  const mae = st.myKb && !st.j && maeGeo(st.crest), mmon = st.myKb && (st.j ? monBan(st.j, st.kara || st.bowl) : maeMon(st.crest));   // K1844：Blender で作った前立（兜の座標のまま・一回で描く）
  if (mae) add(mae, maeMat(st.kane, st.odo), CREST_NAMED).userData.kbCrest = true;
  else if (st.crest !== 'none') {
    const CM = crestMats();
    // 龍の人の鍬形は、龍の頭の後ろ（鉢の前）から立てる
    // 名のある武将の立物の形（named_kacchu・kabuto_real）は鉢の前の高さ（y 0.17・z 0.15）を形の中に持つ。重ねて CREST_M でずらすと、
    //   鉢から 15cm 上・前へ浮いた金の板になっていた（本人の侍の鍬形。kaito_play E「前立がイラスト」）
    // K744 侍（12/1）：名の無い侍（st.kbLace）は戦の型の具足で namedKacchu が真になり、置き場を持たない三日月・日輪が鉢の中（頬の横）に出た。形が置き場を持つ時だけ
    const ownPos = namedKacchu(L) && !(K744S && st.kbLace) || realCrestGeometry(st.crest, true, true) !== undefined || !!namedCrestGeometry(st.crest);
    let mx = ownPos ? CREST_NAMED : st.crest === 'bari' ? CREST_BACK : st.dragon ? new THREE.Matrix4().makeTranslation(0, 0.2, 0.118).multiply(new THREE.Matrix4().makeRotationX(-0.2)) : st.myKb && MY_CRESTZ[st.crest] ? MY_CRESTZ[st.crest].clone().multiply(CREST_M) : CREST_M;   // K1840：低い前立は、ならした鉢の前へ出して下が埋まらないように
    // K1849・K1841（kaito 12/29「侍大将…武将より格下な感じで」）：位の本人の鍬形を台の所を軸に小ぶりに（look.kbCrestS・k1834_sugata.js の表だけが入れる）
    if (L.k1834 && L.kbCrestS) { const pv = ownPos ? [0, 0.17, 0.15] : [0, 0, 0]; mx = mx.clone().multiply(new THREE.Matrix4().makeTranslation(pv[0], pv[1], pv[2])).multiply(new THREE.Matrix4().makeScale(...(Array.isArray(L.kbCrestS) ? L.kbCrestS : [L.kbCrestS, L.kbCrestS, L.kbCrestS]))).multiply(new THREE.Matrix4().makeTranslation(-pv[0], -pv[1], -pv[2])); }
    // 白熊は艶の無い毛の材質（一つだけ作って使い回す）
    if (!CM.white) CM.white = furMaterial();
    const real = isRealCrest(st.crest);
    const lo = !(L.k1834 && L.kbCrestG) && isMaedate(st.crest) ? realCrestGeometry(st.crest, false, true) : null;
    const loList = lo ? [[lo[0], lo[1]], ...(lo[2] || [])] : null;
    const kg = L.k1834 && L.kbCrestG === 'k1849'; if (kg) mx = CREST_NAMED;   // K1849：侍大将の小ぶりの鍬形（Blender の形）
    const hiList = kg ? [[k1849Kuwa(), 'gold']] : crestGeo(st.crest);
    hiList.forEach(([g, key], i) => { const c = add(g, CM[((i === 0 || st.crestInkAll) && st.crestInk) || key] || CM.gold, mx); c.userData.kbCrest = true; c.userData.kbFur = c.material === CM.white;   /* 12/06 武将の3D（busho3d.js b3After）が前立の板だけを大きくする印 */   /* 11/24 SSR：同じ形の前立を色で分ける（kacchu_required の crestInk） */ if (loList?.length === hiList.length && loList[i][0]) { keepCpuGeo(loList[i][0]); crestLod.push([c, g, loList[i][0]]); } const mt = kg || real || /^kuwaH/.test(st.crest) ? null : crestMount(g); if (mt) add(mt, CM[key] || CM.gold, mx); });
  }
  // 忍緒：吹返しの裏から顎の下で結ぶ組紐（二本を撚った形）。威の色で
  //   youken I1 の残り（12/4）：K705 の顔は面頬を MP705.dy 下げたので、折釘と忍緒も同じだけ下げる（頬の上に黒い釘だけ浮いた）
  //   12/04 iMac：兜を KB705 で下げた分は忍緒を戻す（面頬の高さに合わせたまま）
  const oK = L.menpoScan && KB.menpo ? 'o_men' : 'o_kao'; if (st.myKb) Object.assign(tareru(add(maeGeo(oK), st.j ? maeMat('kin', 0, iroHyo(st.j, st.jid)) : maeMat(st.kane, st.odo), CREST_NAMED), oK, h.bones).userData, { kbTiny: true, kbCord: true });   // K1844：太い組紐の結びと房
  else if (namedKacchu(L)) { const cm = h.k705 ? new THREE.Matrix4().makeTranslation(0, ((K744MZ ? MP705.dy : 0) - KB705.dy) / (k * KB705.s), 0) : new THREE.Matrix4(); Object.assign(add(shinobiGeo(), shinobiMat(st.odo), cm).userData, { kbTiny: true, kbCord: true }); if (L.menpoScan) Object.assign(add(shinobiHooks(), crestMats().black, cm).userData, { kbTiny: true, kbCord: true }); }
  if (monMat) {
    // 左右の吹返の紋は同じ材質なので一つの形にまとめて一回で描く（天王寺の近い兵で一人二回ずつ描いていた。11/17 K365）。置き場と向きは元のまま
    const FK = st.myKb ? MY_FUKI[st.kata + (mmon && !st.j ? st.crest : '')] ||= [] : KB, F = st.myKb ? [...MY_FUKI[st.kata] || MY_FUKI.maru, ...(mmon ? [mmon] : [])] : KB.fuki; let g = st.j && mmon ? null : MON_FUKI.get(FK);
    if (!g) {
      const parts = F.map((f) => {
        const z = f.n, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
        return (f.w ? new THREE.PlaneGeometry(f.w, f.w) : MON_PLANE.clone()).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(f.p.clone().addScaledVector(z, f.w ? 0 : 0.003)));
      });
      g = parts.length > 1 ? mergeGeometries(parts) : parts[0];
      if (g) { g.computeBoundingSphere(); if (!(st.j && mmon)) MON_FUKI.set(FK, g); }
    }
    if (g) Object.assign(add(g, monMat, new THREE.Matrix4()).userData, { kbTiny: true, ...(st.j ? { kbJ: 'm' } : {}) });
  }
  h.parts.kabuto = m;
}
// 人と具足の素材は、出陣や姿の見本で必要になった時だけ読む。
// 本物の胴丸を着る人：名のある武将と、look.real の人（侍大将より上の本人）
// 小袖・僧衣は衣そのものが胴と腕を描く。名将でも鎧の経路へ送って中の体を隠さない。
// 胴丸のスキャンは主人公だけの甲冑（kaito 10/27 夜「あの甲冑は主人公オンリー」）。名のある武将は kacchu_data.js のそれぞれの具足、侍も胴丸のスキャンを着ない
// 足軽の簡素な貸し具足（look.lacquer。units.js）は胴丸のスキャンを着せず、体に沿う軽い胴（units_model.js の ashiDo）で描く（kaito 10/30）
const loanSimple = (look) => (look.lacquer != null || !!look.oldGood) && (look.tier ?? 0) < 1;   // 10月初めの足軽（look.oldGood）も部品の具足（スキャンを着ない）   // 主人公も足軽・組頭の間は御貸具足（kaito 11/1）
// 11/1 kaito「古い形の甲冑は使わない」：胴丸のスキャン（大袖・胴丸の古い形）は本人だけ（侍から。look.real）。名のある武将・騎馬武者は当世具足（kacchu_data・bodyGeometry）で描く
function wantsDomaru(look) { return DOMARU.on && !!look && !look.kosode && !isSohei(look) && !!look.hero && !!look.real && !loanSimple(look); }
// 近い一般兵は全員スキャンの具足。遠景は dressCrowd の元の姿を使う。
const crowdDomaru = (look) => DOMARU.on && DOMARU.crowd && !!look && !look.kosode && !isSohei(look) && !wantsDomaru(look) && !isNamed(look) && (look.tier ?? 0) < 1 && !loanSimple(look);
// 着せる時の骨の立ち姿（人の根元の座標）の逆行列。腕と脚の骨は人形の腕・脚の向きへ回し、どの骨も人形の関節の位置へ
function domaruInverses() {
  if (DM.inv) return DM.inv;
  const J = DM.joints, R = SRC.rest;
  // 骨 → [骨の立ち姿での子の関節, 人形の子の関節]
  const AIM = {
    RightArm: ['RightForeArm', 'RightForeArm'], RightForeArm: ['RightHand', 'RightHand'], RightHand: ['RightHandMiddle1', 'RightFinger'],
    LeftArm: ['LeftForeArm', 'LeftForeArm'], LeftForeArm: ['LeftHand', 'LeftHand'], LeftHand: ['LeftHandMiddle1', 'LeftFinger'],
    RightUpLeg: ['RightLeg', 'RightLeg'], RightLeg: ['RightFoot', 'RightFoot'], LeftUpLeg: ['LeftLeg', 'LeftLeg'], LeftLeg: ['LeftFoot', 'LeftFoot'],
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion();
  DM.inv = DM.bones.map((nm) => {
    const j = new THREE.Vector3(...J[nm]), r = R[nm];
    const M = new THREE.Matrix4().makeTranslation(j.x, j.y, j.z);
    if (AIM[nm]) {
      a.copy(R[AIM[nm][0]]).sub(r).normalize(); b.set(...J[AIM[nm][1]]).sub(j).normalize();
      M.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q.setFromUnitVectors(a, b)));
    }
    M.multiply(new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)).multiply(restMatrix(nm));
    return M.invert();
  });
  return DM.inv;
}
// 材質：スキャンの絵そのまま。威糸（紺）だけ、武将の威しの色へ塗り替える（紺の武将はそのまま）
// 赤備えなど、小札の色が黒でない家は、黒い漆の所をその色へ塗る（隊の色をそろえる）
// noHead：兵の侍に着せる時は、人形の兜と顔を描かない（兵ごとの兜・顔を上に付ける）
const dmMats = new Map();
// 具足に青は使わない（kaito 10/29「色は黒漆・茶・柿渋・生成りで青は使わない」）。紺・縹の値は、明るさを保って茶・生成りへ寄せる
// dark：名のある武将の暗い紺糸（0x232c40 など）は、茶でなく黒糸に寄せる。茶へ寄せると、後の明るさ・鮮やかさの持ち上げと毛引の写真で
//   錆びた橙の縞になり、黒漆の具足が茶色の毛の胴に見えた（姉川の浅井長政 11/14・台帳 K105・K157）
const noBlue = (c, dark = false) => {
  const hsl = c.getHSL({});
  if (!(hsl.h > 0.45 && hsl.h < 0.75 && hsl.s > 0.12)) return c;
  if (dark && hsl.l <= 0.3) return c.setHSL(0.075, Math.min(0.12, hsl.s * 0.4), Math.max(0.07, hsl.l * 0.8));
  return hsl.l > 0.42 ? c.setHex(0xcbbf9f) : c.setHSL(0.065, Math.min(0.42, hsl.s * 0.9), Math.max(0.1, hsl.l * 0.95));
};
const armorTint = (hex) => { const c = noBlue(new THREE.Color(hex ?? 0x1c1a1a)); const hsl = c.getHSL({}); return hsl.s > 0.35 && hsl.l > 0.12 ? c : null; };
// 人形の顔と面頬の所（胴丸の形の座標：前が +z）。この中の頭の頂点を抜く
const DM_FACE = { z: 0.02, x: 0.105, y: 1.695 };
// 武将の兜の合わせ：鉢の広げ（前後左右）と下げ（m）。実写の顔は人形の顔より小さく低いので、眉庇が眉の少し上に来るまで深くかぶせる
const HELM_FIT = { w: 1.08, dy: 0.055 };
// 1.11 平たい顔（12/04〜05 F14）：胴丸のスキャンの体の顔（兜と面頬の間の本人の肌）の描き（主人公 heroMaterial0929）。blue＝威の糸の見分けの名。?kao1204=0 で前
//   胴丸の体の名のある将（37 人）は頭を外した体（domaru-nh）に別の顔（scanhead）を付けるので、ここは通らない（12/05 数えで確かめた）
const KAO_FACE_ON = !/[?&]kao1204=0(&|$)/.test(globalThis.location?.search || '');
const dmFaceGlsl = (blue) => `
        // 1.11 平たい顔（12/04 F14・主人公）：兜と面頬の間の本人の顔の肌は、色が濃く明るいので「威の糸」と「金具」に数えられ、
        //   顔じゅうに糸の編み目（毛引の目）と金物の照りが乗って、橙の編み物の面に見えた（docs/status/k1204_kao/shujinko_kao_mae_ato.jpg）。
        //   顔の箱の中の肌色は糸・金具に数えず、橙を日に焼けた肌の色へ寄せる。面頬・忍緒・兜は変えない。?kao1204=0 で前
        {
          float fcK = step(${DM_FACE.z.toFixed(3)}, vDmP.z) * step(abs(vDmP.x), ${DM_FACE.x.toFixed(3)}) * step(vDmP.y, ${DM_FACE.y.toFixed(3)}) * step(1.56, vDmP.y);
          float skK = fcK * smoothstep(0.012, 0.045, c.r - c.b) * smoothstep(0.03, 0.08, c.r) * (1.0 - ${blue});
          dmCloth *= 1.0 - fcK * (1.0 - ${blue}); dmGold *= 1.0 - skK;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.12, 0.86, 0.68), skK * 0.45);
          // 起こし直し（12/04 F14 の続き・武将の顔 k1204_kao.js と同じ描き方）：本人の顔は写真の絵のままで、灰色の肌に眉が薄く、目のくぼみ・頬のこけの陰が無く平たく見えた。
          //   手本は kaito の「顔イメージこれで」（docs/kaito_refs_all/20261006/25e4e1a8.jpg：細面・きつく上がる濃い眉・深い目のくぼみ・こけた頬・日に焼けた肌）。
          //   場所は形の座標（立ち姿・前が +z）で測った数（目 x±0.035 y1.657・眉 y1.67〜1.677・面頬の上の縁 y1.645・眉庇の下 y1.69）。肌の所（skK）だけに描き、面頬・兜は変えない
          {
            float dx = abs(vDmP.x), y = vDmP.y;
            vec3 fc = diffuseColor.rgb; float fl = dot(fc, vec3(0.3, 0.59, 0.11));
            // ① 日に焼けた肌（灰に寄せた分を、明るさは保ったまま赤茶へ戻す）
            fc = fl * vec3(1.22, 0.8, 0.55);
            // ② 眉庇の下の額の陰（兜の縁から下へ薄れる）・こめかみ
            fc *= 1.0 - 0.45 * smoothstep(1.676, 1.692, y) - 0.25 * smoothstep(0.06, 0.09, dx) * smoothstep(1.645, 1.67, y);
            // ③ 目のくぼみ（眉の下から目の下まで・目頭は深く）と、鼻筋の脇
            float sock = smoothstep(1.0, 0.2, length(vec2((dx - 0.036) / 0.03, (y - 1.66) / 0.014)));
            float inner = smoothstep(0.012, 0.0, abs(dx - 0.014)) * smoothstep(0.016, 0.0, abs(y - 1.658));
            fc *= 1.0 - sock * 0.42 - inner * 0.3;
            // ④ 上瞼の際の濃い線（目を切れ長に）
            float lid = smoothstep(0.0028, 0.0, abs(y - (1.6625 + 0.05 * (dx - 0.035) * (dx - 0.035) * -40.0))) * smoothstep(0.018, 0.024, dx) * smoothstep(0.056, 0.048, dx);
            fc *= 1.0 - lid * 0.55;
            // ⑤ 眉：目頭の上から外へきつく上がる濃い眉（毛の筋）
            float by = 1.6695 + 0.16 * (dx - 0.014) - 6.0 * max(dx - 0.042, 0.0) * max(dx - 0.042, 0.0);
            float bw = mix(0.005, 0.0032, smoothstep(0.016, 0.06, dx));
            float brow = smoothstep(bw, bw * 0.35, abs(y - by)) * smoothstep(0.009, 0.015, dx) * smoothstep(0.066, 0.056, dx);
            float bh = dmHb(vec3(floor(vDmP.x * 1400.0), floor((y - 0.2 * vDmP.x) * 520.0), 3.0));
            fc = mix(fc, vec3(0.03, 0.022, 0.017), brow * (0.85 + 0.15 * bh));
            // ⑥ 鼻筋の照り（眉間から面頬の鼻の上まで）
            fc *= 1.0 + 0.16 * smoothstep(0.008, 0.0, dx) * smoothstep(1.645, 1.655, y) * smoothstep(1.675, 1.665, y);
            // ⑦ 頬骨の下のこけ（面頬の横に見える頬）と、鬢（耳の前の髪）
            fc *= 1.0 - 0.3 * smoothstep(0.012, 0.0, abs(dx - 0.072)) * smoothstep(1.645, 1.625, y) * smoothstep(1.59, 1.605, y);
            float bin = smoothstep(0.082, 0.092, dx) * smoothstep(1.6, 1.615, y);
            fc = mix(fc, vec3(0.02, 0.017, 0.014) * (0.8 + 0.4 * bh), bin * 0.85);
            diffuseColor.rgb = mix(diffuseColor.rgb, fc, skK);
          }
        }`;
// 胴丸の材質の道具（値の揺らぎと、高さの変わりから法線を傾ける）
const DM_GLSL = `
float dmHb(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dmVn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dmHb(i), dmHb(i + vec3(1,0,0)), f.x), mix(dmHb(i + vec3(0,1,0)), dmHb(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dmHb(i + vec3(0,0,1)), dmHb(i + vec3(1,0,1)), f.x), mix(dmHb(i + vec3(0,1,1)), dmHb(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// 素懸の小札（足軽）：横の段は 3.6cm、札は幅 1.5cm（段ごとに半枚ずらす）、二本の縦糸の組を 5.4cm ごと。糸は撚りの斜めの目。
// 画素より細かい所は平均の色へ（遠くでちらつかせない）。h は凹凸、laceM は糸の所
vec3 dmSugake(vec3 q, float rad, vec3 lacC, vec3 laceC, out float h, out float laceM) {
  float s = atan(q.x, q.z + 0.03) * rad;
  float rv = q.y / 0.036, tr = fract(rv), row = floor(rv);
  float det = 1.0 - smoothstep(0.35, 0.8, max(fwidth(s / 0.015), fwidth(rv) * 2.5));
  float rowS = mix(0.52, 1.08, smoothstep(0.0, 0.22, tr)) * (1.0 + 0.25 * smoothstep(0.8, 0.95, tr) * (1.0 - smoothstep(0.95, 1.0, tr)));
  float ks = s / 0.015 + row * 0.5, kc = fract(ks);
  float seam = 1.0 - smoothstep(0.0, 0.09, min(kc, 1.0 - kc));
  float kv = fract(sin(floor(ks) * 12.9898 + row * 78.233) * 43758.5453);
  vec3 col = lacC * mix(0.92, 0.8 + 0.4 * kv, det) * mix(0.86, rowS * (1.0 - 0.45 * seam), det);
  float lp = fract(s / 0.054 + 0.5) * 0.054;
  float d = min(abs(lp - 0.0225), abs(lp - 0.0315));
  float th = 1.0 - smoothstep(0.0017, 0.0017 + max(fwidth(s), 1e-5) * 1.2, d);
  float tw = 0.72 + 0.28 * sin(q.y * 1500.0 + lp * 1100.0);
  laceM = mix(0.12, th, det);
  col = mix(col, laceC * mix(1.0, tw, det) * (0.8 + 0.2 * smoothstep(0.0, 0.25, tr)), laceM);
  h = ((smoothstep(0.0, 0.22, tr) - 0.6) * 0.1 - seam * 0.03 + th * 0.05) * det;
  return col;
}
vec3 dmBump(vec3 sp, vec3 sn, vec2 dH, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp);
  vec3 R1 = cross(sy, sn), R2 = cross(sn, sx);
  float det = dot(sx, R1) * fd;
  vec3 g = sign(det) * (dH.x * R1 + dH.y * R2);
  return normalize(abs(det) * sn - g);
}
`;
// 使い込みの四通り（x 刀傷・擦り傷の多さ、y 汚れの濃さ、z 日焼けの褪せ、w 傷の場所のずらし）。人ごとに選ぶ（材質は四つまで増える）
const DM_WEAR = [[0.25, 0.7, 0.1, 0.0], [0.7, 1.0, 0.3, 3.1], [1.0, 1.35, 0.5, 5.7], [0.45, 0.85, 0.75, 8.3]];
function domaruMaterial(look, noHead = false, wv = 0, detailed = true) {
  // 絵の威糸はもとが紺。紺の武将も茶・黒へ塗り替える（青を残さない）
  const lace = (look.flag === '榊原の日輪無' || look.toriiFushimi) && look.preserveLace ? new THREE.Color(look.lace ?? 0x3a2a20) : noBlue(new THREE.Color(look.lace ?? 0x3a2a20), !!namedKacchu(look));
  const blueLace = false;
  // 本の写真の威糸は明るい部屋で鮮やかに見える。表の色（暗く沈めた値）のままだと黒い塊に見えるので、明るさと鮮やかさを少し上げる（白は上げない）
  { const hl = lace.getHSL({}); if (hl.s > 0.12) lace.setHSL(hl.h, Math.min(0.85, hl.s * 1.18), Math.min(0.5, Math.max(hl.l * 1.35, hl.l + 0.06))); }
  // 具足の作り分け（kacchu_data.js の名のある武将）：kozaneColor は胴・袖の小札の漆の色だけを変える（兜の色は変えない）。
  //   plateDo は胴の前後を一枚の板に描く（nanban：鎬の立つ南蛮胴・hotoke：鎬の無い仏胴・sendai：縦五枚矧ぎの仙台胴）。silver は金具を銀に
  const nk0 = namedKacchu(look);
  let tint = armorTint(nk0?.kozaneColor ?? look.kozaneColor ?? look.armor);
  // 足軽の作り分け（okeVar）は、家の茶の具足色で全員を塗りつぶさない（赤備えの朱だけは家の色を守る）
  if (look.okeVar != null && tint) { const th = tint.getHSL({}); if (!(th.s > 0.5 && (th.h < 0.035 || th.h > 0.95))) tint = null; }
  const plate = { nanban: 1, hotoke: 2, sendai: 3 }[nk0?.plateDo ?? look.plateDo] || 0;
  const silver = !!(nk0?.silver ?? look.silver);
  const ladder = !!(nk0?.ladderMon ?? look.ladderMon);
  // 義宣の肌色革包は胴だけ。色の付かない具足は従来の材質を共有する。
  const doLeather = nk0?.doLeather ?? look.doLeather;
  const leatherColor = doLeather != null ? new THREE.Color(doLeather).toArray().map((v) => v.toFixed(5)).join(', ') : null;
  // noHead：true は兜と顔を描かない。'helm' は兜（鉢・錣・吹返し・眉庇）を残し、人形の顔と面頬だけを抜く（名のある武将：スキャンの兜に、その人の顔と前立）
  const helm = noHead === 'helm';
  // 名のある武将の黒漆の具足（色の漆・一枚胴でない）：スキャンの朱漆と錆び色の所も黒漆に（茶色の毛の胴に見えた。姉川の浅井長政 11/14・K105）
  const kuro = !!nk0 && !tint && !plate && !leatherColor;
  const k = (blueLace ? 'blue' : lace.getHex()) + '|' + (tint ? tint.getHex() : 0) + (helm ? '|hm' : noHead ? '|nh' : '') + '|w' + wv + (detailed ? '|detail' : '|crowd') + (plate ? '|pl' + plate : '') + (silver ? '|ag' : '') + (ladder ? '|梯子' : '') + (leatherColor ? '|革胴' + doLeather : '') + (kuro ? '|黒' : '');
  // 足軽（御貸具足）：胴丸の形のまま、胴の所に横矧の桶側胴の板の段と胸の家紋を描く（本の足軽具足の写真）。
  // 侍・武将は胴丸のまま。家紋の絵は家ごとに一枚（monDecal と共用）。描く回数・形は変えない
  const oke = (look.tier || 0) === 0 && !look.kacchu && !look.nanban && look.doStyle !== 'sugake';
  const okeMon = oke && look.mon ? (monDecal(look.mon, 0xc9a24a) || {}).material?.map || null : null;
  // 本の御貸具足の胴は明るい革・茶の漆。足軽の胴の色（貸し具足の革色）が明るい時はその色で桶側の板を塗る（黒い胴に沈ませない。同じ足軽は一つの材質）
  const okeLight = oke && !tint && look.armor != null && (look.lacquer != null || new THREE.Color(look.armor).getHSL({}).l > 0.3) ? new THREE.Color(look.armor) : null;   // 足軽の漆（look.lacquer）は陣笠と同じ色で塗る
  const ov = oke && look.lacquer == null && look.okeVar != null ? OKE_VAR[look.okeVar] : null;
  const ovC = ov ? new THREE.Color(ov.armor) : null;
  const okeC = ov ? new THREE.Vector3(ovC.r, ovC.g, ovC.b) : okeLight ? new THREE.Vector3(okeLight.r * (look.lacquer != null ? 1.0 : 0.68), okeLight.g * (look.lacquer != null ? 1.0 : 0.68), okeLight.b * (look.lacquer != null ? 1.0 : 0.68)) : new THREE.Vector3(0.19, 0.105, 0.055);
  // 毛引威の人（名のある武将は kacchu_data.js の胴の作り、ほかの侍は侍大将より上）：黒漆の胴を、美術館の本物の毛引威の写真（CC0）でその人の威の色に描き替える
  // 写真の毛引の段を重ねるか（DOMARU.kebiki）
  const nk = namedKacchu(look), kebiki = DOMARU.kebiki && !oke && (nk ? nk.doStyle === 'kebiki' : (look.tier || 0) >= 2 && (look.doStyle || 'kebiki') === 'kebiki');
  const kk = k + (oke ? '|oke' + (okeMon ? ':' + look.mon : '') + (okeLight ? ':' + okeLight.getHex() : '') + (ov ? ':v' + look.okeVar : '') : '') + (kebiki ? '|kb' : '');
  if (dmMats.has(kk)) return dmMats.get(kk);
  // 両面で描き、裏（甲冑の内側）は暗く塗る：腕を上げた時の脇など、スキャンに写っていない所が、抜けずに暗い隙間に見える
  const m = armorMaterial({ map: detailed ? DM.col : DM.crowdCol, normalMap: DM.nrm, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.55, metalness: 0.15, envMapIntensity: 0.9, side: THREE.DoubleSide }, detailed);
  const simple = m.isMeshPhongMaterial;
  if (m.isMeshPhongMaterial) m.shininess = 46;   // 漆の照りは細く鋭く（強さは絵の材の見分けで画素ごとに）
  const U = { uLace: { value: lace }, uLaceAmt: { value: blueLace ? 0 : 1 }, uArm: { value: tint || new THREE.Color(0) }, uArmAmt: { value: tint ? 1 : 0 }, uWV: { value: new THREE.Vector4(...(DM_WEAR[wv] || DM_WEAR[0])) }, uOkeMon: { value: okeMon }, uOkeC: { value: okeC }, uOkeSug: { value: ov ? ov.sug : 0 }, uOkeWear: { value: ov ? ov.wear : 0.5 }, uSilver: { value: silver ? 1 : 0 } };
  const hi = noHead ? humanBoneMap(DM.bones, domaruInverses())[DM.bones.indexOf('Head')] : -1;
  m.onBeforeCompile = (sh) => {
    unitContour(sh);
    Object.assign(sh.uniforms, U);
    if (plate) sh.fragmentShader = '#define DM_PLATE ' + plate + '\n' + sh.fragmentShader;
    if (kuro) sh.fragmentShader = '#define DM_KURO\n' + sh.fragmentShader;
    if (kebiki) { sh.uniforms.uKb = KEBIKI_PH.tex; sh.uniforms.uKbOn = KEBIKI_PH.on; sh.uniforms.uKbH = KEBIKI_PH.h; sh.uniforms.uKbIro = KEBIKI_PH.iro; sh.fragmentShader = '#define DM_KEBIKI\nuniform sampler2D uKb;\nuniform float uKbOn, uKbH, uKbIro;\n' + sh.fragmentShader; }
    // 一般兵は頭の面を形から除いてあるので、画素を捨てる処理も不要。
    if (noHead && (detailed || helm)) {
      sh.vertexShader = 'varying float vHd;\nvarying vec3 vHP0;\n' + sh.vertexShader.replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
        vHd = 0.0; vHP0 = position;
        for (int i = 0; i < 4; i++) { float bi = skinIndex[i]; if (abs(bi - ${hi}.0) < 0.5) vHd += skinWeight[i]; }`);
      // 兜は少し深く（下げて）、鉢を少し広げてかぶる（武将の頭は人形の頭より大きい）
      if (helm) sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `{
          float hw = 0.0; for (int i = 0; i < 4; i++) { if (abs(skinIndex[i] - ${hi}.0) < 0.5) hw += skinWeight[i]; }
          if (hw > 0.5) { vec3 c = vec3(0.0, 1.66, -0.02); transformed = c + (transformed - c) * vec3(${HELM_FIT.w.toFixed(3)}, 1.0, ${HELM_FIT.w.toFixed(3)}); transformed.y -= ${HELM_FIT.dy.toFixed(3)}; }
        }
        #include <skinning_vertex>`);
      sh.fragmentShader = 'varying float vHd;\nvarying vec3 vHP0;\n' + sh.fragmentShader.replace('void main() {', helm
        ? 'void main() {\n if (vHd > 0.5 && vHP0.z > ' + DM_FACE.z.toFixed(3) + ' && abs(vHP0.x) < ' + DM_FACE.x.toFixed(3) + ' && vHP0.y < ' + DM_FACE.y.toFixed(3) + ') discard;'
        : 'void main() {\n if (vHd > 0.5) discard;');
    }
    sh.uniforms.uWet = WET;
    sh.uniforms.uGrime = GRIME;
    // 着せる前の立ち姿の位置（m。足の裏が 0、前が +z）：縅の目・汚れの場所を、動いても甲冑に貼り付いたまま描く
    const handBones = humanBoneMap(DM.bones, domaruInverses());
    const rightHand = handBones[DM.bones.indexOf('RightHand')], leftHand = handBones[DM.bones.indexOf('LeftHand')];
    sh.vertexShader = 'varying vec3 vDmP;\nvarying vec2 vDmGlove;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vDmP = position;')
      .replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
        float handWeight = 0.0;
        #ifdef USE_SKINNING
        for (int i = 0; i < 4; i++) {
          if (abs(skinIndex[i] - ${rightHand}.0) < 0.5 || abs(skinIndex[i] - ${leftHand}.0) < 0.5) handWeight += skinWeight[i];
        }
        #endif
        vDmGlove = vec2(smoothstep(0.35, 0.75, handWeight), smoothstep(0.15, 0.7, normal.z));`);
    sh.fragmentShader = (okeMon ? 'uniform sampler2D uOkeMon;\n#define OKE_MON\n' : '') + 'uniform vec3 uLace, uArm, uOkeC;\nuniform float uOkeSug, uOkeWear, uLaceAmt, uArmAmt, uWet, uGrime, uSilver;\nuniform vec4 uWV;\nvarying vec3 vDmP;\nvarying vec2 vDmGlove;\nfloat dmCloth, dmGold, dmLacq, dmLeather, dmH, dmWv, dmEdge, dmDust, dmPlate = 0.0, dmLaceM = 0.0, dmRowH = 0.0, dmGloveK = 0.0;\n' + DM_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        // スキャンの絵は博物館の暗い照明で撮られているので、少し明るく戻す
        diffuseColor.rgb = min(diffuseColor.rgb * 1.55, vec3(1.0));
        vec3 c = diffuseColor.rgb;
        float laceMask = smoothstep(1.08, 1.45, c.b / (max(c.r, c.g) + 0.002)) * smoothstep(0.003, 0.012, c.b);
        float blue = laceMask * uLaceAmt;
        dmLaceM = laceMask;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), ll = dot(uLace, vec3(0.2126, 0.7152, 0.0722));
        // 黒い漆（暗く、色の薄い所）
        float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + 0.01);
        // 黒漆も漆として判定する。染め直しの有無を材質判定へ混ぜない。
        float lac = smoothstep(0.2, 0.06, l) * smoothstep(0.55, 0.2, sat) * (1.0 - laceMask);
        // 色の漆は深く沈んだ色に（明るい斑をそのまま持ち上げると、塗りたての玩具の赤に見える）
        vec3 armC = uArm * (0.5 + l * 3.2);
        diffuseColor.rgb = mix(c, uLace * min(3.0, l / max(ll, 0.002)) * 1.2, blue);
        diffuseColor.rgb = mix(diffuseColor.rgb, armC, lac * uArmAmt);
        #ifdef DM_KURO
        {
          // 朱・錆び色の鮮やかな所（金具の明るい黄は除く）を黒漆に。漆として照りも付ける
          float rd = smoothstep(0.3, 0.55, sat) * smoothstep(1.25, 1.7, c.r / max(c.b, 0.003)) * (1.0 - laceMask)
            * (1.0 - smoothstep(0.15, 0.35, (c.r + c.g) * 0.5 - c.b) * smoothstep(0.12, 0.25, l));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.018, 0.016) * (0.75 + 4.0 * l), rd);
          lac = max(lac, rd);
        }
        #endif
        // 藍の威糸は、洗いざらしの褪せた藍に（スキャンの鮮やかな青のままだと染めたての作り物に見える）
        float blue0 = laceMask * (1.0 - uLaceAmt);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.45, 0.25))) * vec3(0.92, 0.97, 1.12), blue0 * 0.3);
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012, 0.01, 0.009);
        // 11/6 共通（土を被った・籠・鳥の巣の兜）：胴丸の人形の兜の鉢と錣は、毛引の糸の撮りむらが一面を覆い、茶や赤の編み籠の塊に見えた。
        //   鉢と錣は黒漆の板に、糸は段の耳と縦の二筋だけ残す（伝来の当世具足の兜の素懸の見え方）。顔（面頬）と金物は変えない
        {
          float hm = smoothstep(1.54, 1.6, vDmP.y) * (1.0 - smoothstep(0.2, 0.26, length(vDmP.xz)))
            * (1.0 - step(${DM_FACE.z.toFixed(3)}, vDmP.z) * step(abs(vDmP.x), ${DM_FACE.x.toFixed(3)}) * step(vDmP.y, ${DM_FACE.y.toFixed(3)}));
          float yelH = smoothstep(0.15, 0.35, (c.r + c.g) * 0.5 - c.b) * smoothstep(0.08, 0.2, l);
          float trH = fract(vDmP.y / 0.034), cuH = fract(atan(vDmP.x, vDmP.z) * 1.7);
          float cordH = max((1.0 - smoothstep(0.0, 0.12, abs(trH - 0.82))) * 0.8,
            (1.0 - smoothstep(0.012, 0.03, min(abs(cuH - 0.44), abs(cuH - 0.56)))) * step(0.12, trH) * (1.0 - step(0.93, trH)));
          float lumH = dot(texture2D(map, vMapUv, 3.0).rgb, vec3(0.3, 0.59, 0.11));
          vec3 lacH = vec3(0.014, 0.012, 0.011) * (0.75 + 4.0 * lumH) * (1.0 - 0.3 * smoothstep(0.0, 0.1, trH) * (1.0 - smoothstep(0.1, 0.25, trH)));
          diffuseColor.rgb = mix(diffuseColor.rgb, lacH, hm * (1.0 - yelH) * (1.0 - laceMask * cordH) * (gl_FrontFacing ? 1.0 : 0.0));
        }
        // 材の見分け：糸（威し・色の濃い明るい所）は布の艶消し、金具（黄みの強い明るい所）は金属の照り、黒い漆は滑らかだが擦れて斑
        float yel = smoothstep(0.15, 0.35, (c.r + c.g) * 0.5 - c.b) * smoothstep(0.08, 0.2, l);
        dmGold = yel * (1.0 - laceMask);
        dmCloth = max(laceMask, (1.0 - smoothstep(0.1, 0.4, lac + dmGold)) * smoothstep(0.35, 0.6, sat));
        dmLacq = lac;
        // 茶の革帯を鉄の鏡面へ混ぜない。元の絵の色から読み、威糸と金具は除く。
        dmLeather = smoothstep(1.12, 1.6, c.r / max(c.g, 0.003))
          * smoothstep(1.06, 1.5, c.g / max(c.b, 0.003))
          * (1.0 - max(dmGold, max(dmCloth, dmLacq)));
        // 手の肌は出さず、黒い布と手甲の鈍い鉄に替える（形・材質は全員で共有）。
        // 11/8 上げた腕がのっぺりした棒：人形の籠手の下半分（手首から肘の手前）も手の骨に付くので、手と一緒に一色の黒い布へ塗り潰していた。
        //   黒く塗るのは手首（立ち姿の高さ 0.88m）より下の手と、肌の色の所だけにし、前腕の籠手はスキャンの篠・鎖を残す
        float skinG = smoothstep(0.02, 0.07, c.r - c.b) * smoothstep(0.06, 0.16, c.r) * (1.0 - laceMask);
        float glove = vDmGlove.x * max(1.0 - smoothstep(0.86, 0.91, vDmP.y), skinG), plate = vDmGlove.y;
        dmGloveK = glove;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.018, 0.021, 0.019), vec3(0.055, 0.061, 0.058), plate), glove);
        dmCloth = mix(dmCloth, 1.0 - plate, glove);
        dmLeather *= 1.0 - glove; dmGold *= 1.0 - glove; dmLacq *= 1.0 - glove;
        diffuseColor.rgb *= 1.0 - uWet * 0.25 * dmCloth;
        // 足：スキャンは素足に紐だけ。肌色の所を墨茶の足袋に、足の裏の厚みは藁の草鞋に（素足で戦に立たない。10/28）
        {
          float footM = 1.0 - smoothstep(0.09, 0.13, vDmP.y);
          vec3 fc0 = diffuseColor.rgb;
          float skinF = footM * smoothstep(0.02, 0.08, fc0.r - fc0.b) * smoothstep(0.05, 0.14, fc0.r);
          float fl = dot(fc0, vec3(0.3, 0.59, 0.11));
          vec3 tabi = vec3(0.028, 0.025, 0.021) * (0.8 + 0.6 * fl);
          vec3 waraji = vec3(0.3, 0.24, 0.14) * (0.7 + 0.8 * fl);
          diffuseColor.rgb = mix(fc0, mix(tabi, waraji, 1.0 - smoothstep(0.012, 0.026, vDmP.y)), skinF);
          dmCloth = max(dmCloth, skinF); dmLacq *= 1.0 - skinF; dmGold *= 1.0 - skinF;
        }
        // 絵の細かな起伏：ぼかした明るさとの差。小札の段の影・縅の目・金具の縁が、後で凹凸になる（絵の段にそろう）
        float lb = min(dot(texture2D(map, vMapUv, 2.5).rgb * 1.55, vec3(0.2126, 0.7152, 0.0722)), 1.0);
        dmH = clamp(l - lb, -0.25, 0.25);
        dmWv = 0.5; dmEdge = 0.0; dmDust = 0.0;
        // 軽い光（Phong・法線の絵なし）でも、小札の段・縅の目の起伏を絵の明暗で残す（本の黒漆の具足は段ごとに光が切れる）
        ${simple ? 'diffuseColor.rgb *= clamp(1.0 + dmH * 2.4 / (lb + 0.06), 0.55, 1.4);' : ''}
        {
          // 本の黒漆の具足：横に並ぶ札の段（上の縁が光り、下は重なりの影）と、段の下の縁に並ぶ威の糸の目。漆の所だけ・遠くでは消す
          float fwR = fwidth(vDmP.y / 0.034);
          float rowM = dmLacq * smoothstep(0.62, 0.68, vDmP.y) * (1.0 - smoothstep(1.42, 1.48, vDmP.y)) * (1.0 - vDmGlove.x) * (1.0 - smoothstep(0.25, 0.6, fwR)) * (gl_FrontFacing ? 1.0 : 0.0);
          #ifdef DM_KEBIKI
          if (rowM > 0.0 && uKbOn > 0.5) {
            // 写真の三段を胴のまわりに巻く（一段 3.4cm、横 512 画素で 27cm）。糸の所はその人の威の色、札の頭は漆の色のまま明るさだけ写真から
            vec3 kq = texture2D(uKb, vec2(atan(vDmP.x, vDmP.z + 0.03) * 0.625, vDmP.y / uKbH)).rgb;
            // 写真の明るさは 1 を超えない所で頭打ちにし、白く飛んだ縞（照りの映り込みの焼き込み）を本の写真の落ち着いた明るさへ（10/28）
            float kl = min(1.0, kq.r * 1.275);
            kl = kl * (0.8 - 0.25 * smoothstep(0.7, 1.0, kl));
            // 色々威（スキャンの段）：白糸の段は、その人の威の色を生成り（少し古びた）へ寄せた薄い糸。ほかの段はその人の威の色
            vec3 laceK = mix(uLace, mix(uLace, vec3(0.6, 0.56, 0.47), 0.5), kq.b * uKbIro);
            vec3 kc = mix(diffuseColor.rgb * (0.6 + 0.5 * kl), laceK * (0.35 + 0.75 * kl), kq.g);
            diffuseColor.rgb = mix(diffuseColor.rgb, kc, rowM);
            dmCloth = max(dmCloth, kq.g * rowM); dmLacq *= 1.0 - kq.g * rowM;
            // 札の段の重なり：段の裾が下の段の頭へ被さる（裾ほど前へ出て、裾の下に段差の影）。形でなく法線で、近くだけ
            float trK = fract(vDmP.y / uKbH * 3.0);
            dmRowH = (1.0 - trK) * smoothstep(0.0, 0.07, trK) * 0.0028 * rowM;
          } else
          #endif
          if (rowM > 0.0) {
            float tr = fract(vDmP.y / 0.034);
            float rs = mix(0.5, 1.12, smoothstep(0.0, 0.3, tr)) + 0.4 * smoothstep(0.75, 0.92, tr) * (1.0 - smoothstep(0.92, 1.0, tr));
            vec2 dv = vec2(fract(atan(vDmP.x, vDmP.z + 0.03) * 9.5) - 0.5, (tr - 0.13) * 3.0);
            float lo = (1.0 - smoothstep(0.1, 0.18, length(dv))) * rowM;
            vec3 laceC = mix(vec3(0.12, 0.1, 0.08), uLace * 0.9, uLaceAmt);
            diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, rs, rowM), laceC, lo * 0.85);
            dmCloth = max(dmCloth, lo); dmLacq *= 1.0 - lo;
            // 札の段の重なりと、一枚ずつの札の合わせ目（幅 1.3cm ほど）。法線だけで、近くだけ
            float colS = 1.0 - smoothstep(0.0, 0.07, abs(fract(atan(vDmP.x, vDmP.z + 0.03) * 9.5 + 0.5) - 0.5));
            dmRowH = ((1.0 - tr) * smoothstep(0.0, 0.07, tr) * 0.003 - colS * 0.0005 * smoothstep(0.2, 0.5, tr)) * rowM;
          }
          // 毛引の威（紺糸で一面を覆った袖・草摺）も、札の段ごとに重なりの影を付ける。糸だけの一枚の平たい板に見せない（本の紺糸威の袖）
          float lrM = laceMask * (1.0 - vDmGlove.x) * (1.0 - smoothstep(0.3, 0.7, fwR)) * (gl_FrontFacing ? 1.0 : 0.0);
          if (lrM > 0.0) {
            float tl = fract(vDmP.y / 0.034 + 0.5);
            float ls = mix(0.5, 1.06, smoothstep(0.0, 0.22, tl)) * (1.0 + 0.3 * smoothstep(0.78, 0.93, tl) * (1.0 - smoothstep(0.93, 1.0, tl)));
            diffuseColor.rgb *= mix(1.0, ls, lrM);
            // 毛引の段も、段の裾が下の段へ被さる段差を法線で
            dmRowH += (1.0 - tl) * smoothstep(0.0, 0.08, tl) * 0.0024 * lrM;
          }
        }
        #ifdef DM_PLATE
        {
          // 板の胴：胴の高さの前後だけ（袖・草摺・腕は小札のまま）。小札の段と威を消し、一枚の打ち出しの鉄に漆を掛けた面にする
          vec3 q = vDmP; float ax = abs(q.x);
          float pm = smoothstep(0.222, 0.198, ax) * smoothstep(0.958, 0.985, q.y) * smoothstep(1.445, 1.415, q.y) * (1.0 - vDmGlove.x) * (gl_FrontFacing ? 1.0 : 0.0);
          if (pm > 0.0) {
            float front = smoothstep(-0.02, 0.03, q.z);
            float yT = 1.42, yB = 0.975;
            // 胴の色：南蛮胴・仏胴は黒漆（家康は茶を帯びた黒）、仙台胴は深い黒
            vec3 base = ${leatherColor ? 'vec3(' + leatherColor + ')' : 'uArmAmt > 0.5 ? uArm * 0.55 : vec3(0.026, 0.024, 0.022)'};
            float h = 0.0, rim = 0.0, riv = 0.0;
            #if DM_PLATE == 3
            // 政宗所用具足は縦五枚矧ぎ。前一枚・左右各二枚の継ぎ目を側方へ置く。
            // 正面に横五段や鋲列を描かず、蝶番の線を細く近似する。
            float a = abs(atan(q.x, q.z));
            float seam = min(min(abs(a - 0.84), abs(a - 1.93)), abs(a - 3.14159265));
            float joint = 1.0 - smoothstep(0.012, 0.028, seam);
            h = (dmVn(q * 55.0) - 0.5) * 0.035 - joint * 0.12;
            base *= 1.0 - joint * 0.3;
            #else
            // 南蛮胴・仏胴：胸から腹へ一枚。南蛮胴は前の真ん中に鎬（縦の稜）が立ち、腰の上で前へ張り出す
            #if DM_PLATE == 1
            h = (1.0 - smoothstep(0.0, 0.11, ax)) * 0.22 * front;
            h += smoothstep(1.12, 1.05, q.y) * smoothstep(0.99, 1.04, q.y) * 0.08 * front;
            #endif
            // 槌目：打ち出しの鉄の細かなうねり（近くだけ）
            h += (dmVn(q * 55.0) - 0.5) * 0.05 + (dmVn(q * 160.0 + 2.0) - 0.5) * 0.02;
            // 胴の裾の板（腰の板）を一筋、横に入れる
            float ws = smoothstep(0.006, 0.0, abs(q.y - 1.035));
            h -= ws * 0.12;
            // 鋲：覆輪の内に一列（胸と裾）
            vec2 rv = vec2(fract(atan(q.x, q.z + 0.03) * 7.6) - 0.5, (min(abs(q.y - (yT - 0.024)), abs(q.y - (yB + 0.02))) ) * 26.0);
            riv = 1.0 - smoothstep(0.1, 0.16, length(rv));
            #endif
            // 覆輪：胸板の上と胴の裾の縁を、細い金具で包む（銀の人は銀、ほかは漆の縁）
            rim = smoothstep(0.011, 0.006, abs(q.y - yT)) + smoothstep(0.011, 0.006, abs(q.y - yB));
            rim = clamp(rim, 0.0, 1.0);
            float lum = 0.85 + 0.3 * smoothstep(-0.1, 0.12, h);
            vec3 metal = mix(vec3(0.5, 0.36, 0.14), vec3(0.6, 0.61, 0.62), uSilver);
            vec3 col = base * lum;
            col = mix(col, metal * (0.75 + 0.35 * lum), max(rim, riv) * (uSilver > 0.5 ? 1.0 : 0.55));
            #if DM_PLATE == 1
            // 銀の人：鎬の頂きに沿って銀の細い筋（磨き出し）
            col = mix(col, metal * 0.9, smoothstep(0.006, 0.002, ax) * front * uSilver * 0.8);
            #endif
            // 昌幸の銀梯子。材質内で描くため、重ねる面や描画回数を増やさない。
            ${ladder ? `vec2 lp = mat2(0.8, -0.6, 0.6, 0.8) * vec2(q.x, q.y - 1.2);
            float rails = 1.0 - smoothstep(0.003, 0.005, abs(abs(lp.x) - 0.045));
            float rungs = (1.0 - smoothstep(0.003, 0.005, abs(mod(lp.y + 0.025, 0.05) - 0.025))) * (1.0 - smoothstep(0.043, 0.047, abs(lp.x)));
            float ladderInk = max(rails, rungs) * (1.0 - smoothstep(0.168, 0.172, abs(lp.y))) * front;
            col = mix(col, vec3(0.48, 0.48, 0.45), ladderInk);` : 'float ladderInk = 0.0;'}
            diffuseColor.rgb = mix(diffuseColor.rgb, col, pm);
            float met = max(ladderInk, max(rim, riv) * (uSilver > 0.5 ? 1.0 : 0.5));
            dmPlate = pm;
            dmLacq = mix(dmLacq, 1.0 - met, pm); dmGold = mix(dmGold, met, pm);
            dmCloth *= 1.0 - pm; dmLeather *= 1.0 - pm;
            ${leatherColor ? 'dmLeather = max(dmLeather, pm); dmLacq *= 1.0 - pm; dmGold *= 1.0 - pm;' : ''}
            dmH = mix(dmH, h * 0.6, pm);
          }
        }
        #endif
        if (${detailed && !simple ? 'gl_FrontFacing' : 'false'}) {
          vec3 p = vDmP;
          float n1 = dmVn(p * 16.0), n2 = dmVn(p * 75.0 + 3.1), n3 = dmVn(p * 260.0 + 7.7);
          // 縅糸の編み目：糸は縦に通る（胴・袖・草摺・錣）。一筋 1cm ほどの平組に、杉綾の目。遠くでは消す
          {
            float au = atan(p.x, p.z + 0.03) * 0.21 * 100.0, av = p.y * 330.0;
            float fu = fract(au), gap = smoothstep(0.0, 0.14, min(fu, 1.0 - fu));
            float chev = fract(av + abs(fu - 0.5) * 1.6), rib = smoothstep(0.0, 0.3, chev) * smoothstep(1.0, 0.7, chev);
            float fw = fwidth(av) + fwidth(au) * 4.0;
            dmWv = mix(0.5, gap * (0.35 + rib * 0.65), (1.0 - smoothstep(0.3, 0.9, fw)) * dmCloth);
            diffuseColor.rgb *= mix(1.0, 0.72 + dmWv * 0.5, dmCloth);
            // 糸の毛羽と色むら（染めの濃い薄い、日に焼けた所）
            diffuseColor.rgb *= mix(1.0, 0.86 + n1 * 0.2 + (n3 - 0.5) * 0.12, dmCloth);
          }
          // 擦れ：板の角・縁（丸みの強い所）で漆が薄くなり、下地の茶が出る。金具の角は明るく光る
          {
            vec3 vp = -vViewPosition, dpx = dFdx(vp), dpy = dFdy(vp);
            float curv = dot(dFdx(vNormal), dpx) / max(dot(dpx, dpx), 1e-10) + dot(dFdy(vNormal), dpy) / max(dot(dpy, dpy), 1e-10);
            dmEdge = smoothstep(14.0, 55.0, curv) * smoothstep(0.3, 0.7, n2 * 0.7 + n1 * 0.3);
            // 絵の中の明るい斑（元から擦れた所）も擦れに数える
            dmEdge = max(dmEdge, smoothstep(0.05, 0.14, dmH) * smoothstep(0.55, 0.75, n2));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.085, 0.045), dmEdge * dmLacq * 0.7);
            // 漆の細かな剥げ：小さな斑に下地の茶が覗く（新品の一色の黒にしない）
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.065, 0.035), smoothstep(0.72, 0.9, n3 * 0.55 + n2 * 0.45) * dmLacq * 0.5);
          }
          // 金具：金の照り（黄みを少し深く）。角は擦れて明るい
          diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * vec3(1.12, 1.0, 0.7) + vec3(0.03, 0.02, 0.0) + dmEdge * 0.08, vec3(1.0)), dmGold * (1.0 - uSilver));
          // 銀の金具（信長）：金の黄みを抜いて、少し青みの冷たい銀に
          diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(1.18, 1.2, 1.26) + 0.04 + dmEdge * 0.1, vec3(1.0)), dmGold * uSilver);
          // 使い込んだ汚れ：溝（小札の重なり・糸の目）に埃が溜まり、上を向いた面に土埃。腰から下（草摺の裾・佩楯・脛当）は泥
          float up = dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
          float cav = smoothstep(0.0, -0.12, dmH);
          float dust = (cav * 0.6 + smoothstep(0.35, 0.9, up) * 0.45) * (0.3 + 0.7 * n1) * (0.45 + 0.7 * uGrime) * (1.0 - uWet * 0.7);
          float mudA = smoothstep(0.66, 0.12, p.y) * (0.3 + 0.7 * smoothstep(0.35, 0.7, n1 * 0.6 + n2 * 0.4)) * (0.3 + 0.7 * uGrime);
          mudA += smoothstep(0.8, 0.92, n3 * 0.5 + n2 * 0.5) * smoothstep(0.95, 0.4, p.y) * 0.6 * (0.3 + 0.7 * uGrime);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.1, 0.07), clamp(dust, 0.0, 0.7) * 0.36);   // 11/19 K365（cloud-06 賤ヶ岳 400秒）：灰の埃が汚れ最大（360秒〜）で黒漆を銀のざらつきに見せた。土の茶へ・薄く
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.078, 0.055), clamp(mudA, 0.0, 1.0) * 0.6 * (1.0 - uWet * 0.3));
          dmDust = clamp(dust * 0.5 + mudA * 0.7, 0.0, 1.0);
          // 人ごとの汚れの濃さ
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.11), clamp(dmDust * (uWV.y - 0.8), 0.0, 0.4));
          // 日焼けの褪せ：色の漆は茶へ、威糸は白っぽく褪せる（肩と兜の上ほど）
          float sunU = smoothstep(1.0, 1.6, p.y) * uWV.z;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.85, 0.72, 0.6) + vec3(0.03, 0.02, 0.01), dmLacq * sunU * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.2 + 0.03, dmCloth * sunU * 0.4);
          // 刀傷と擦り傷：胴と袖の前に、斜めの細い切れ目。漆が削れて下地が白く、縁は暗い
          {
            vec3 q = p + vec3(uWV.w, uWV.w * 0.7, 0.0);
            float cut = 0.0;
            // 消える距離・背面・布・金具では、最後にゼロを掛ける傷の計算を省く。
            // 微分は分岐の外で求め、近くの傷と遠くで消える境目を保つ。
            float fw = fwidth(p.y) * 60.0;
            if (fw < 1.2 && p.z >= 0.0 && dmCloth < 1.0 && dmGold < 1.0) {
              for (int i = 0; i < 3; i++) {
                float fi = float(i);
                vec2 d = normalize(vec2(cos(fi * 2.1 + uWV.w), sin(fi * 2.1 + uWV.w)));
                float ln = dot(q.xy, d) * 7.0 + dmVn(q * 3.0 + fi) * 0.8;
                float line = 1.0 - smoothstep(0.0, 0.016, abs(fract(ln) - 0.5));   // 11/16 K348：丸武・現存品の擦り傷は細く短い（太い線は白い筋になった）
                // 傷は短く途切れ途切れに（胴に長く走ると、紐を巻いたように見える）
                // 線の外は傷がないので、途切れを作る二つの雑音も読まない。
                if (line > 0.0) {
                  float seg = smoothstep(0.86, 0.95, dmVn(q * 5.5 + fi * 4.0)) * smoothstep(0.35, 0.7, dmVn(q * 23.0 + fi));
                  cut = max(cut, line * seg);
                }
              }
            }
            cut *= uWV.x * (0.3 + 0.7 * uGrime) * (1.0 - dmCloth) * (1.0 - dmGold);
            cut *= 1.0 - smoothstep(0.4, 1.2, fw);
            // 削れた所は下地の錆び色（明るい白にしない）。縁の暗さも少し
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.3, 0.22, 0.15), 0.8), cut * 0.6);
            dmEdge = max(dmEdge, cut * 0.35);   // 11/16 K348：傷の縁の照りが白い筋に光って、胴・兜・面に落書きの線が走って見えた
          }
        }
      ${oke ? `{
        // 御貸具足の桶側胴：胴の高さの前後だけ（腕・草摺・袖は胴丸のまま）。板は横に七段、上の縁に鋲、下の縁は重なりの影
        vec3 q = vDmP;
        float okeM = smoothstep(0.215, 0.19, abs(q.x)) * smoothstep(0.955, 0.985, q.y) * smoothstep(1.40, 1.37, q.y) * (1.0 - vDmGlove.x) * (gl_FrontFacing ? 1.0 : 0.0);
        // 使い込みの擦れ：漆が薄れて下地の茶が覗く所（人の作り分けごとに多い少ない）
        float okeScuff = smoothstep(0.74, 0.93, dmVn(q * vec3(85.0, 26.0, 85.0) + uOkeWear * 7.0) * 0.7 + dmVn(q * 240.0 + 3.0) * 0.3) * uOkeWear;
        if (okeM > 0.0 && uOkeSug > 0.5) {
          // 素懸の小札の胴（人の作り分けの二通り）
          vec3 sb = uArmAmt > 0.5 ? uArm * 0.8 : uOkeC;
          float sh0, sl0;
          vec3 sc = dmSugake(q, 0.21, sb, uLace * 0.85, sh0, sl0);
          sc = mix(sc, vec3(0.2, 0.12, 0.07), okeScuff * 0.55 * (1.0 - sl0));
          diffuseColor.rgb = mix(diffuseColor.rgb, sc, okeM);
          dmLacq = mix(dmLacq, (1.0 - sl0) * (1.0 - okeScuff * 0.6), okeM); dmCloth = mix(dmCloth, sl0, okeM); dmLeather *= 1.0 - okeM; dmGold *= 1.0 - okeM;
          dmH = mix(dmH, sh0, okeM);
        } else if (okeM > 0.0) {
          float pv = (q.y - 0.97) / 0.055, t = fract(pv), row = floor(pv);
          vec3 base = uArmAmt > 0.5 ? uArm * 0.8 : uOkeC;   // 本の桶側胴の漆（人ごとに黒・茶・朱）
          base *= 0.9 + 0.2 * fract(sin(row * 12.9898 + 4.1) * 43758.5453);
          // 打ち出しの鉄の板の槌目（細かな明暗のむら）
          base *= 0.9 + 0.2 * dmVn(q * vec3(160.0, 60.0, 160.0));
          float shade = mix(0.45, 1.0, smoothstep(0.0, 0.2, t)) * (1.0 + 0.6 * smoothstep(0.82, 0.94, t) * (1.0 - smoothstep(0.94, 1.0, t)));
          vec2 rv = vec2((fract(atan(q.x, q.z) * 6.4) - 0.5) * 1.5, (t - 0.88) * 3.0);
          float rivet = 1.0 - smoothstep(0.07, 0.11, length(rv));
          // 本の御貸具足の胴：茶の漆の上に、擦れた金の斑（金箔押しの剥げ）
          float gm = smoothstep(0.5, 0.82, dmVn(q * 26.0) * 0.65 + dmVn(q * 70.0 + 2.3) * 0.35);
          vec3 col = mix(base, vec3(0.3, 0.22, 0.1), gm * 0.3) * shade + vec3(0.07, 0.05, 0.032) * rivet;
          col = mix(col, vec3(0.12, 0.07, 0.038), smoothstep(0.95, 1.0, t) * 0.55);
          col = mix(col, vec3(0.2, 0.12, 0.07), okeScuff * 0.5);
          float monA = 0.0;
          #ifdef OKE_MON
          vec2 mu = vec2(q.x / 0.15 + 0.5, (q.y - 1.2) / 0.15 + 0.5);
          if (q.z > 0.0 && mu.x > 0.0 && mu.x < 1.0 && mu.y > 0.0 && mu.y < 1.0) monA = texture2D(uOkeMon, mu).a * 0.92;
          col = mix(col, vec3(0.5, 0.34, 0.1), monA);
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, col, okeM);
          dmLacq = mix(dmLacq, (1.0 - monA) * (1.0 - okeScuff * 0.6), okeM); dmCloth *= 1.0 - okeM; dmLeather *= 1.0 - okeM;
          dmGold = mix(dmGold, max(monA, gm * 0.2), okeM);   // 金の剥げは控えめに（金色の玩具に見えた。10/28）
          dmH = mix(dmH, (smoothstep(0.0, 0.18, t) - 0.5) * 0.12, okeM);
        }
        // 草摺：スキャンの黒い板の上に、細かな素懸の小札（札の目・二本の縦糸・撚り）。漆の色は人ごと
        float kusM = smoothstep(0.69, 0.72, q.y) * (1.0 - smoothstep(0.93, 0.955, q.y)) * smoothstep(0.32, 0.29, abs(q.x)) * (1.0 - vDmGlove.x)
          * smoothstep(0.1, 0.35, dmLacq + dmLaceM) * (gl_FrontFacing ? 1.0 : 0.0);
        if (kusM > 0.0) {
          float kh, kl;
          vec3 kb = (uArmAmt > 0.5 ? uArm * 0.8 : uOkeC) * mix(1.0, 0.75, uOkeSug);
          vec3 kc = dmSugake(q + vec3(0.0, 0.006, 0.0), 0.25, kb, uLace * 0.85, kh, kl);
          kc = mix(kc, vec3(0.2, 0.12, 0.07), okeScuff * 0.5 * (1.0 - kl));
          diffuseColor.rgb = mix(diffuseColor.rgb, kc, kusM);
          dmLacq = mix(dmLacq, (1.0 - kl) * (1.0 - okeScuff * 0.6), kusM); dmCloth = mix(dmCloth, kl, kusM); dmGold *= 1.0 - kusM; dmLeather *= 1.0 - kusM;
          dmH = mix(dmH, kh, kusM);
        }
        // 腕：本の足軽は大袖の漆でなく、茶の布の籠手（紺は使わない）（腕・袖の所の漆を紺の布に。手は除く）
        float armM = smoothstep(0.205, 0.235, abs(q.x)) * smoothstep(0.86, 0.9, q.y) * (1.0 - smoothstep(1.5, 1.56, q.y) * smoothstep(0.27, 0.25, abs(q.x))) * (1.0 - dmGloveK) * (gl_FrontFacing ? 1.0 : 0.0);
        if (armM > 0.0) {
          float lv = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
          vec3 armCloth = vec3(0.1, 0.085, 0.066) * (0.75 + 2.2 * lv);
          // 11/8 篠籠手（東京藝術大学大学美術館の篠籠手・佐竹史料館の三本篠籠手。docs/kacchu_ref_1108.md）：麻の地に、前腕の外へ細長い鉄の篠を五本、
          //   篠の間と肘の内は鎖、手首に鉄の輪。二の腕は麻の刺子。前は腕の全部を一色の布にしていて、上げた腕がのっぺりした棒に見えた
          float sR = step(0.0, q.x);
          float aA = atan(q.z - mix(0.03, 0.0, sR), abs(q.x) - mix(0.23, 0.25, sR));
          float fore = smoothstep(0.885, 0.9, q.y) * (1.0 - smoothstep(1.15, 1.17, q.y));
          float fwK = fwidth(q.y) * 140.0;
          float detK = 1.0 - smoothstep(0.35, 0.9, fwK);
          float spP = fract(aA / 0.42 + 0.5);
          float spl = smoothstep(0.1, 0.2, spP) * smoothstep(0.8, 0.7, spP) * smoothstep(1.3, 1.1, abs(aA)) * fore
            * smoothstep(0.895, 0.91, q.y) * (1.0 - smoothstep(1.13, 1.145, q.y));
          float spRound = 1.0 - abs(spP - 0.5) * 2.0;
          vec2 kv = vec2(aA * 0.045, q.y) / 0.0065;
          vec2 fk = fract(kv + vec2(0.5 * mod(floor(kv.y), 2.0), 0.0)) - 0.5;
          float ring = smoothstep(0.16, 0.26, length(fk)) * smoothstep(0.5, 0.4, length(fk));
          float chain = fore * (1.0 - spl) * smoothstep(1.7, 1.3, abs(aA));
          float cuff = smoothstep(0.86, 0.87, q.y) * (1.0 - smoothstep(0.895, 0.905, q.y));
          vec3 iron = vec3(0.026, 0.024, 0.022) * (0.85 + 0.5 * spRound);
          vec3 chC = mix(vec3(0.03, 0.03, 0.029), vec3(0.075, 0.074, 0.07) * (0.6 + 0.8 * ring), detK);
          // 二の腕の刺子：横に細かく縫った糸の段（麻の地の上に、明るい糸の点線）
          float stY = fract(q.y / 0.011), stX = fract(aA * 0.045 / 0.006);
          float stitch = (1.0 - smoothstep(0.0, 0.12, abs(stY - 0.5))) * step(0.35, stX) * detK * (1.0 - fore) * (1.0 - cuff);
          vec3 kc = mix(armCloth, armCloth * 1.9 + vec3(0.02), stitch * 0.5);
          kc = mix(kc, chC, chain); kc = mix(kc, iron, max(spl, cuff));
          diffuseColor.rgb = mix(diffuseColor.rgb, kc, armM * 0.92);
          float metal = max(max(spl, cuff), chain * 0.55);
          dmCloth = mix(dmCloth, 1.0 - metal, armM); dmLacq = mix(dmLacq, metal, armM); dmGold *= 1.0 - armM; dmLeather *= 1.0 - armM;
          dmH = mix(dmH, (spl * (0.1 + 0.12 * spRound) + cuff * 0.12 + chain * (ring - 0.5) * 0.14 * detK - stitch * 0.04) - 0.05, armM);
        }
        // 白い上帯：胴の裾に巻いて前で結ぶ（本の足軽の着用の頁）
        float obiM = smoothstep(0.022, 0.014, abs(q.y - 0.955)) * smoothstep(0.25, 0.22, abs(q.x)) * (gl_FrontFacing ? 1.0 : 0.0);
        if (obiM > 0.0) {
          float wr = 0.85 + 0.15 * step(0.5, fract((q.x + q.y) * 60.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.54) * wr, obiM);
          dmCloth = mix(dmCloth, 1.0, obiM); dmLacq *= 1.0 - obiM; dmGold *= 1.0 - obiM;
        }
        // 脚：本の足軽は佩楯・臑当でなく、柿渋と生成りの縞の股引に、茶の脚絆（膝下）。手は除く
        float legM = (1.0 - smoothstep(0.66, 0.7, q.y)) * smoothstep(0.1, 0.13, q.y) * (1.0 - vDmGlove.x) * (gl_FrontFacing ? 1.0 : 0.0);
        if (legM > 0.0) {
          float kya = 1.0 - smoothstep(0.4, 0.43, q.y);
          float st = step(0.5, fract(atan(q.x - sign(q.x) * 0.1, q.z) * 2.5465));   // 本の股引の縞は脚に沿って縦にまっすぐ（斜めの波にしない）
          vec3 hakama = mix(vec3(0.42, 0.38, 0.3), vec3(0.085, 0.062, 0.042), st);   // 生成りと柿渋の縞（藍・紺は使わない。kaito 10/28 夜）
          // 本の足軽の脛：茶の脚絆に、膝下と足首の白い紐（生成りの明るい脛にしない）
          float tie = smoothstep(0.012, 0.004, abs(q.y - 0.4)) + smoothstep(0.012, 0.004, abs(q.y - 0.17));
          vec3 kyahan = mix(vec3(0.075, 0.066, 0.052) * (1.0 - 0.3 * step(0.82, fract(q.y * 28.0))), vec3(0.5, 0.48, 0.42), clamp(tie, 0.0, 1.0));
          vec3 lc = mix(hakama, kyahan, kya) * (0.85 + 0.3 * smoothstep(-0.1, 0.1, dmH));
          diffuseColor.rgb = mix(diffuseColor.rgb, lc, legM);
          dmCloth = mix(dmCloth, 1.0, legM); dmLacq *= 1.0 - legM; dmGold *= 1.0 - legM; dmLeather *= 1.0 - legM;
        }
      }` : ''}
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        // 漆は擦れ・埃で照りに斑（新品の一律の照りにしない）。滑らかな所は深い照り、擦れた所は曇る
        float wear = ${detailed ? 'dmVn(vDmP * 40.0) * 0.7 + dmVn(vDmP * 140.0) * 0.3' : '0.5'};
        // 露出した鉄は酸化と擦れのある鈍い面。革・布・漆の照りを別々にする。
        roughnessFactor = 0.43 + wear * 0.2;
        roughnessFactor = mix(roughnessFactor, ${'0.36 + wear * 0.22 + dmEdge * 0.16'}, dmLacq);
        roughnessFactor = mix(roughnessFactor, 0.72 + wear * 0.14, dmLeather);
        // 板の胴（南蛮胴・仙台胴）は磨いた鉄に漆：小札より滑らかで、空と日の照りが一枚の面に長く映る
        roughnessFactor = mix(roughnessFactor, 0.15 + wear * 0.12 + dmEdge * 0.12, dmPlate * dmLacq);
        roughnessFactor = mix(roughnessFactor, ${'1.0'}, dmCloth);
        // 金具：磨かれた照りに、細かな引っ掻き傷
        float scr = ${detailed ? 'smoothstep(0.55, 0.8, dmVn(vec3(vDmP.x * 600.0, vDmP.y * 40.0, vDmP.z * 600.0)))' : '0.5'};
        roughnessFactor = mix(roughnessFactor, 0.24 + scr * 0.22, dmGold);
        roughnessFactor = mix(roughnessFactor, 0.95, dmDust);
        // 雨：漆と金具は濡れて照りが増し、糸は水を吸って暗く重くなる（照りは少しだけ）
        // 濡れた漆も使い込んだ擦れを残す。鉄板と威糸を同じ鏡面へしない。
        roughnessFactor *= 1.0 - uWet * mix(0.18, 0.06, max(dmCloth, dmLeather));
      }`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      ${'metalnessFactor = 0.82 * (1.0 - dmDust);'}
      metalnessFactor = mix(metalnessFactor, 0.0, max(dmLeather, max(dmCloth, dmLacq)));
      metalnessFactor = mix(metalnessFactor, 0.85, dmGold * (1.0 - dmDust));`).replace('#include <normal_fragment_maps>', (plate ? `#include <normal_fragment_maps>
      // 板の胴はスキャンの小札の起伏（法線の絵）を外し、形の面の向きに戻す
      normal = normalize(mix(normal, normalize(vNormal) * faceDirection, dmPlate * 0.9));` : '#include <normal_fragment_maps>') + (simple ? '' : `
      {
        // 小札の段・縅の目の凹凸（絵の細かな起伏と、編み目の高さ）
        // 小札と威の凹凸を分ける。画素より細かい所は消し、遠景のちらつきを防ぐ。
        float dmDetail = 1.0 - smoothstep(0.003, 0.018, max(length(dFdx(vMapUv)), length(dFdy(vMapUv))));
        float hB = (dmH * mix(0.009, 0.005, dmCloth) + (dmWv - 0.5) * 0.0022 * dmCloth)
          * dmDetail * (1.0 - dmDust * 0.45);
        hB += dmRowH * (1.0 - dmPlate) * dmDetail;
        // 板の胴の鎬・板の段・槌目をはっきり（板の面の照りが段と鎬で切れる）
        hB += dmH * dmPlate * 0.07 * dmDetail;
        // 布の皺：威糸でない布（籠手の布・佩楯の下の袴・脇の引合の布）に、縦に流れる柔らかな皺。肘・膝のあたりは横の寄り皺
        {
          float clothOnly = dmCloth * (1.0 - dmLaceM) * (1.0 - dmPlate);
          if (clothOnly > 0.01) {
            vec3 p = vDmP;
            float fold = dmVn(vec3(p.x * 34.0, p.y * 6.0, p.z * 34.0)) * 0.65 + dmVn(vec3(p.x * 70.0, p.y * 14.0, p.z * 70.0) + 4.2) * 0.35;
            float bunch = dmVn(vec3(p.x * 9.0, p.y * 46.0, p.z * 9.0) + 1.7);
            float kneeElb = smoothstep(0.06, 0.0, abs(p.y - 0.5)) + smoothstep(0.07, 0.0, abs(p.y - 1.12)) * smoothstep(0.2, 0.26, abs(p.x));
            float wr = mix(fold, bunch, clamp(kneeElb, 0.0, 1.0) * 0.7);
            hB += (wr - 0.5) * 0.0045 * clothOnly * dmDetail;
          }
        }
        normal = dmBump(-vViewPosition, normal, vec2(dFdx(hB), dFdy(hB)), faceDirection);
      }`)).replace('#include <lights_fragment_end>', simple ? '#include <lights_fragment_end>' : `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        // 漆の艶：日の光が細く鋭く映る（塗りの上の透けた層の照り）。金具は少し広く、金色に光る
        // directLight は日差しの最後の値（影が掛かった色）
        vec3 Hd = normalize(directLight.direction + normalize(vViewPosition));
        float nh = clamp(dot(normal, Hd), 0.0, 1.0), nl = clamp(dot(normal, directLight.direction), 0.0, 1.0);
        float cc = dmLacq * (1.0 - dmDust) * (1.0 - dmEdge * 0.7) * (gl_FrontFacing ? 1.0 : 0.0);
        reflectedLight.directSpecular += directLight.color * nl * (pow(nh, 180.0) * 0.7 * cc + pow(nh, 70.0) * 0.45 * dmGold * (1.0 - dmDust) * mix(vec3(1.0, 0.84, 0.52), vec3(0.95, 0.97, 1.0), uSilver));
      }
      #endif
      {
        // 光源によらない白い縁光は足さず、実際の空と篝火の照りで素材を読む。
        // 黒漆の空の映り込みを抑え、金具の反射と威糸の艶消しを分ける。
        // 雨空の広い照りを残し、黒漆の袖と胴の面を曇天でも分ける。
        reflectedLight.indirectSpecular *= mix(1.0, 0.48 + uWet * 0.28, dmLacq);
        reflectedLight.indirectSpecular *= 1.0 + dmPlate * 1.8;
        reflectedLight.indirectSpecular *= mix(1.0, 0.42, dmLeather);
        reflectedLight.indirectSpecular *= mix(1.0, 0.25, dmCloth);
      }`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
      {
        // 既存の絵の谷を遮光に使う。段が画素より細かい距離では消してちらつきを避ける。
        float detail = 1.0 - smoothstep(0.003, 0.018, max(length(dFdx(vMapUv)), length(dFdy(vMapUv))));
        float cavity = (1.0 - smoothstep(-0.1, 0.0, dmH)) * detail;
        // 糸の谷も遮光する。遠くでは細部を消し、直接光と金具の反射は保つ。
        float weaveShade = mix(1.0, 0.72 + 0.28 * dmWv, dmCloth * detail);
        // 板の谷と革帯の重なりを曇天の回り込みにも残す。直接光は既存の影を使う。
        float occlusion = (1.0 - cavity * (0.55 + dmLeather * 0.16)) * weaveShade;
        reflectedLight.indirectDiffuse *= occlusion;
        reflectedLight.indirectSpecular *= occlusion;
      }`).replace('#include <specularmap_fragment>', simple ? `#include <specularmap_fragment>
      // 軽い光：黒漆は強く細い照り、金具は金の照り、威糸・革・布は照らない（材質は同じ一つ）
      specularStrength = (0.35 + 2.6 * dmLacq * (1.0 - 0.45 * uArmAmt) + 2.6 * dmGold) * (1.0 - 0.9 * dmCloth) * (1.0 - 0.7 * dmLeather) * (gl_FrontFacing ? 1.0 : 0.0);
      // 11/17 K348（小谷の浅井の侍の寄り）：振り上げた腕の籠手と手甲は、スキャンの皺の細かな面ごとに強い照りが立ち、丸めた銀紙の袋に見えた。
      //   腕（立ち姿で胴の外・腰の上）と手の照りは五分の一に（胴と袖の漆の照りは今のまま。色と形・描く回数は同じ）
      { float dmArmS = smoothstep(0.205, 0.235, abs(vDmP.x)) * smoothstep(0.86, 0.9, vDmP.y) * (1.0 - smoothstep(1.5, 1.56, vDmP.y) * smoothstep(0.27, 0.25, abs(vDmP.x)));
        specularStrength *= 1.0 - 0.8 * max(dmArmS, dmGloveK); }` : '#include <specularmap_fragment>');
    // 一人称：目のすぐ前（FP_CUT の球の中）に来た自分の袖・肩の板は描かない（目の前を塞がない。他の人は目から遠いので消えない）
    if (detailed) {
      sh.uniforms.uFpCut = FP_CUT;
      sh.vertexShader = 'varying vec3 vFpW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.uniforms.uFpHand = FP_HAND;
      sh.fragmentShader = 'uniform vec4 uFpCut;\nuniform vec3 uFpHand[2];\nvarying vec3 vFpW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (uFpCut.w > 0.0 && (distance(vFpW, uFpCut.xyz) < uFpCut.w || (length(vFpW.xz - uFpCut.xz) < 0.3 && vFpW.y < uFpCut.y - 0.1 && vFpW.y > uFpCut.y - 1.1) || (length(vFpW.xz - uFpCut.xz) < 0.55 && vFpW.y < uFpCut.y + 0.3 && vFpW.y > uFpCut.y - 1.9 && min(distance(vFpW, uFpHand[0]), distance(vFpW, uFpHand[1])) > 0.10))) discard;').replace('#include <dithering_fragment>', FP_HAND_TONE);
    }
  };
  m.customProgramCacheKey = () => 'domaru' + (helm ? '-hm' : noHead ? '-nh' : '') + (detailed ? '-detail' : '-crowd') + (oke ? (okeMon ? '-okem' : '-oke') : '') + (kebiki ? '-kb' : '') + (plate ? '-pl' + plate : '') + (ladder ? '-梯子' : '') + (leatherColor ? '-革胴' + doLeather : '') + (kuro ? '-黒' : '');
  dmMats.set(kk, m);
  return m;
}
// 一人称：手のそばの胴丸の籠手・手甲（両手の FP_HAND から 30cm の内＝手甲と前腕の籠手）は、スキャンの黒漆の色のままだと画面の下で黒い塊に見え、手に見えなかった（K098）。
// その所だけ明るさを持ち上げ、甲の真ん中は鉄、縁は鹿革の色へ寄せる（絵の濃淡は残す）。他の人の籠手は本人の手の所に無いので変わらない
// 12/18 kaito の姉川の写真二枚（anegawa_bug_1218・_2）：一人称で、手を握る所（8cm）だけ残した胴丸の籠手は、腕から切り離された黒い殻になり、
//   槍の柄のそばの地面に落ちた「黒い笠の欠け」に見えた（二枚とも画面の下の同じ所）。一人称では本人の籠手を手の所も描かない（槍は残る・他の人は変わらない・?k1218hand=0 で前）
const K1218HAND = !(typeof location !== 'undefined' && /[?&]k1218hand=0(&|$)/.test(location.search));
const FP_HAND_TONE = `#include <dithering_fragment>
 if (uFpCut.w > 0.0) {
  float fpD = min(distance(vFpW, uFpHand[0]), distance(vFpW, uFpHand[1]));
  // 11/14 司令塔「一人称の下に腕の板が大きく映る」（K098）：明るくしても手の所の籠手は画面の下で大きな板に見えた。
  //   一人称の時だけ、手を握る所（8cm）だけ鹿革の色で残し、その先の籠手（8〜30cm）は描かない（他の人の籠手は本人の手の所に無いので変わらない）
  if (fpD > ${K1218HAND ? '-1.0' : '0.08'} && fpD < 0.30) discard;
  // 握る所（8cm）は塗り替えない（鹿革の一色に塗ると、比叡山の一人称で茶色の丸い塊に見えた。11/14 クラウドB）
 }`;
// 段の形（gusoku_bands.js）の材質：胴丸の材質の写しに、段の陰・篠の黒漆の鉄・籠手の鎖の目を足す（aBand で見分ける）。
// 元の材質ごとに一つ（近くの写しの材質も、その写しごとに一つ）。毎コマ作らない
const BAND_MATS = new WeakMap();
function bandMaterial(base) {
  let m = BAND_MATS.get(base);
  if (m) return m;
  m = base.clone();
  m.userData = { ...base.userData };
  const before = base.onBeforeCompile, key = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(base, sh, r);
    sh.vertexShader = 'attribute vec3 aBand;\nvarying vec3 vBand;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBand = aBand;');
    sh.fragmentShader = 'varying vec3 vBand;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', `
      if (gl_FrontFacing) {
        if (vBand.x < 1.5) {
          // 札の段：段の頭は上の段の裾に覆われて暗く、裾の縁は日を受けて明るく、裾の下の戻りの面は深い陰。草摺は胴より深く
          float b = vBand.z;
          float ao = b < 1.0 ? mix(0.42, 1.0, smoothstep(0.0, 0.5, b)) * (1.0 + 0.14 * smoothstep(0.75, 1.0, b)) : mix(0.45, 0.22, b - 1.0);
          diffuseColor.rgb *= mix(1.0, ao, vBand.x > 0.5 ? 1.0 : 0.75);
        } else if (vBand.x < 2.5) {
          // 篠：黒漆を掛けた鉄の筋。稜は漆が擦れて鉄の地が少し覗く
          float rid = 1.0 - smoothstep(0.0, 0.22, abs(vBand.z - 0.5));
          diffuseColor.rgb = mix(vec3(0.026, 0.023, 0.02), vec3(0.085, 0.075, 0.064), rid * 0.55);
          dmLacq = 1.0 - rid * 0.4; dmCloth = 0.0; dmGold = 0.0; dmLeather = 0.0; dmLaceM = 0.0; dmPlate = 0.0; dmRowH = 0.0;
        } else {
          // 鎖：柿渋の布の上に、丸い輪と楕円のつなぎの輪を交互に組んだ鉄の目（輪の間 7mm）。目が画素より細かい所は平均の色に
          vec2 cp = vec2(vBand.z, vBand.y) / 0.0072;
          vec2 f1 = fract(cp) - 0.5, f2 = (fract(cp + 0.5) - 0.5) * vec2(1.0, 1.7);
          float ring = max(1.0 - smoothstep(0.0, 0.085, abs(length(f1) - 0.3)), 1.0 - smoothstep(0.0, 0.075, abs(length(f2) - 0.25)));
          float nearC = 1.0 - smoothstep(0.2, 0.55, fwidth(cp.x) + fwidth(cp.y));
          float mI = mix(0.55, ring, nearC);
          diffuseColor.rgb = mix(vec3(0.085, 0.048, 0.028), vec3(0.15, 0.14, 0.13), mI);
          dmCloth = 1.0 - mI; dmLacq = 0.0; dmGold = 0.0; dmLeather = 0.0; dmLaceM = 0.0; dmPlate = 0.0;
          dmRowH = ring * 0.0009 * nearC;
        }
      }
      #include <alphamap_fragment>`);
  };
  m.customProgramCacheKey = () => key + '|band';
  BAND_MATS.set(base, m);
  return m;
}
// 本人の胴丸：9/29「侍大将で出陣」の頃の材質をそのまま（黒漆に朱の威糸。毛引の写真・札の段の糸目・手甲の塗り替えは描かない。kaito 10/31）
// 人形の兜・面頬・顔ごと描く（noHead なし）。材質は威糸の色と使い込みごとに一つ（本人だけなので一つか二つ）
// noHead：本物の兜（ワット館のスキャン）をかぶせる時は、人形の丸い兜と顔を描かない（kaito 11/2「兜が丸い」）
function heroMaterial0929(look, wv = 0, noHead = false) {
  const lace = new THREE.Color(look.lace ?? 0xb8342a);
  const tint = armorTint(look.armor);
  const shu = look.shu ? new THREE.Color(look.shu) : null, keb = !shu && !!look.keb;
  const k = 'h9|' + lace.getHex() + '|' + (tint ? tint.getHex() : 0) + '|w' + wv + (shu ? '|s' + shu.getHex() : '') + (keb ? '|keb' : '') + (noHead ? '|nh' : '');
  const hdI = noHead ? humanBoneMap(DM.bones, domaruInverses())[DM.bones.indexOf('Head')] : -1;
  if (dmMats.has(k)) return dmMats.get(k);
  const m = new THREE.MeshStandardMaterial({ map: DM.col, normalMap: DM.nrm, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.55, metalness: 0.15, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const U = { uLace: { value: lace }, uLaceAmt: { value: 1 }, uArm: { value: tint || new THREE.Color(0) }, uArmAmt: { value: tint ? 1 : 0 }, uWV: { value: new THREE.Vector4(...(DM_WEAR[wv] || DM_WEAR[0])) }, uShu: { value: shu || new THREE.Color(0) } };
  m.onBeforeCompile = (sh) => {
    c2Body(sh);   // 12/28 K1756 C2（?k1756c2=1 の時だけ）：本人の胴丸は兵の補光（unitContour）を受けておらず、夜と逆光で一人だけ真っ黒に沈んでいた
    Object.assign(sh.uniforms, U);
    if (shu) sh.fragmentShader = '#define H9_SHU\nuniform vec3 uShu;\n' + sh.fragmentShader;
    else if (keb) sh.fragmentShader = '#define H9_KEB\n' + sh.fragmentShader;
    sh.uniforms.uWet = WET;
    sh.uniforms.uGrime = GRIME;
    // 着せる前の立ち姿の位置（m。足の裏が 0、前が +z）：縅の目・汚れの場所を、動いても甲冑に貼り付いたまま描く
    sh.vertexShader = 'varying vec3 vDmP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDmP = position;');
    sh.fragmentShader = 'uniform vec3 uLace, uArm;\nuniform float uLaceAmt, uArmAmt, uWet, uGrime;\nuniform vec4 uWV;\nvarying vec3 vDmP;\nfloat dmCloth, dmGold, dmLacq, dmH, dmWv, dmEdge, dmDust, dmSm;\n' + DM_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        dmSm = 0.0;
        // スキャンの絵は博物館の暗い照明で撮られているので、少し明るく戻す
        diffuseColor.rgb = min(diffuseColor.rgb * 1.55, vec3(1.0));
        vec3 c = diffuseColor.rgb;
        float blue = smoothstep(1.08, 1.45, c.b / (max(c.r, c.g) + 0.002)) * smoothstep(0.003, 0.012, c.b) * uLaceAmt;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), ll = dot(uLace, vec3(0.2126, 0.7152, 0.0722));
        // 黒い漆（暗く、色の薄い所）
        float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + 0.01);
        float lac = smoothstep(0.2, 0.06, l) * smoothstep(0.55, 0.2, sat) * uArmAmt * (1.0 - blue);
        vec3 armC = uArm * (0.55 + l * 5.0);
        // 明るい威（城主の白糸威）は、スキャンの暗い紺の明るさの比のままだと灰の黒に沈んでいた（胴が黒漆一色に見えた）。
        //   明るい糸は明るさの起伏だけを残して糸の色へ（Commons「Tosei gusoku armor with white lacing」の生成りの糸）
        diffuseColor.rgb = mix(c, uLace * mix(min(3.0, l / max(ll, 0.002)) * 1.2, 0.45 + min(l, 0.4) * 1.6, smoothstep(0.25, 0.6, ll)), blue);
        diffuseColor.rgb = mix(diffuseColor.rgb, armC, lac);
        // 藍の威糸は、洗いざらしの褪せた藍に（スキャンの鮮やかな青のままだと染めたての作り物に見える）
        float blue0 = smoothstep(1.08, 1.45, c.b / (max(c.r, c.g) + 0.002)) * smoothstep(0.003, 0.012, c.b) * (1.0 - uLaceAmt);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.45, 0.25))) * vec3(0.92, 0.97, 1.12), blue0 * 0.3);
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012, 0.01, 0.009);
        // 足：スキャンは素足に紐だけ。肌色の所を墨茶の足袋・藁の草鞋に（素足で戦に立たない。10/28 の直しは残す）
        {
          float footM = 1.0 - smoothstep(0.09, 0.13, vDmP.y);
          vec3 fc0 = diffuseColor.rgb;
          float skinF = footM * smoothstep(0.02, 0.08, fc0.r - fc0.b) * smoothstep(0.05, 0.14, fc0.r);
          float fl = dot(fc0, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(fc0, mix(vec3(0.028, 0.025, 0.021) * (0.8 + 0.6 * fl), vec3(0.3, 0.24, 0.14) * (0.7 + 0.8 * fl), 1.0 - smoothstep(0.012, 0.026, vDmP.y)), skinF);
        }
        // 11/6 共通（主人公の兜が後ろから焦げ茶の籠・土を被ったよう）：人形の兜の鉢と錣は、毛引の糸が一面を覆い、暗い所で茶色の編み籠に見えた。
        //   鉢と錣は黒漆の板に、糸は段の耳と縦の二筋だけ残す（伝来の当世具足の兜の素懸の見え方）。顔（面頬）と金物は変えない
        {
          float hm = smoothstep(1.54, 1.6, vDmP.y) * (1.0 - smoothstep(0.2, 0.26, length(vDmP.xz)))
            * (1.0 - step(${DM_FACE.z.toFixed(3)}, vDmP.z) * step(abs(vDmP.x), ${DM_FACE.x.toFixed(3)}) * step(vDmP.y, ${DM_FACE.y.toFixed(3)}));
          float yelH = smoothstep(0.15, 0.35, (c.r + c.g) * 0.5 - c.b) * smoothstep(0.08, 0.2, l);
          float trH = fract(vDmP.y / 0.034), cuH = fract(atan(vDmP.x, vDmP.z) * 1.7);
          float cordH = max((1.0 - smoothstep(0.0, 0.12, abs(trH - 0.82))) * 0.8,
            (1.0 - smoothstep(0.012, 0.03, min(abs(cuH - 0.44), abs(cuH - 0.56)))) * step(0.12, trH) * (1.0 - step(0.93, trH)));
          float lumH = dot(texture2D(map, vMapUv, 3.0).rgb, vec3(0.3, 0.59, 0.11));
          vec3 lacH = vec3(0.014, 0.012, 0.011) * (0.75 + 4.0 * lumH) * (1.0 - 0.3 * smoothstep(0.0, 0.1, trH) * (1.0 - smoothstep(0.1, 0.25, trH)));
          diffuseColor.rgb = mix(diffuseColor.rgb, lacH, hm * (1.0 - yelH) * (1.0 - blue * cordH) * (gl_FrontFacing ? 1.0 : 0.0));
        }
        // 材の見分け：糸（威し・色の濃い明るい所）は布の艶消し、金具（黄みの強い明るい所）は金属の照り、黒い漆は滑らかだが擦れて斑
        float yel = smoothstep(0.15, 0.35, (c.r + c.g) * 0.5 - c.b) * smoothstep(0.08, 0.2, l);
        dmGold = yel * (1.0 - blue);
        dmCloth = max(blue, (1.0 - smoothstep(0.1, 0.4, lac + dmGold)) * smoothstep(0.35, 0.6, sat));
        dmLacq = lac;
        ${KAO_FACE_ON ? dmFaceGlsl('blue') : ''}
        #ifdef H9_SHU
        {
          // 侍大将の朱漆の具足：スキャンの紺の毛引（胴・袖・草摺・錣）を、くすんだ朱漆の札に黒茶の威糸を通した素懸に描き替える。
          // 糸は札の段の頭の耳糸と、縦の二筋だけ。ほかは漆の照り。曇り・雨でも朱が沈まないよう、暗い所も下を持ち上げる
          // 胴と草摺は黒漆の札も朱に（兜・面頬・籠手・脛当は黒漆のまま。立ち姿の高さと胴の芯からの近さで分ける）
          // 袖（肩から二の腕の外、立ち姿の高さ 1.08〜1.42m）も朱の札に（籠手は黒漆のまま）
          float sodeR = mix(0.26, 0.46, smoothstep(0.94, 1.0, vDmP.y) * (1.0 - smoothstep(1.4, 1.44, vDmP.y)));
          float bodyS = (smoothstep(0.5, 0.56, vDmP.y) - smoothstep(1.36, 1.42, vDmP.y) * step(abs(vDmP.x), 0.2) - smoothstep(1.44, 1.48, vDmP.y) * (1.0 - step(abs(vDmP.x), 0.2))) * (1.0 - smoothstep(sodeR - 0.06, sodeR, length(vDmP.xz)));
          float lacS = smoothstep(0.2, 0.06, l) * smoothstep(0.55, 0.2, sat) * (1.0 - blue);
          // 胴・袖の中は金具のほかを全部朱の札に（暗い糸の隙間がスキャンのまま残り、黒い格子に見えた）
          float smA = max(blue, mix(lacS, 1.0 - dmGold, 0.85) * bodyS), sm = smA * (gl_FrontFacing ? 1.0 : 0.0);
          // 11/2 本物の素懸威（伝来の当世具足の写真）に寄せる：糸は二本一組の縦の筋を 6cm ほどの間を空けて通すだけ。
          //   前の作り（1.6cm ごとの縦の筋と段ごとの横の糸）は赤と黒の格子の模様に見えた（イラスト）。段の境は糸でなく、札の重なりの影と縁の照りで見せる
          float trS = fract(vDmP.y / 0.042 + 0.5), aS = atan(vDmP.x, vDmP.z + 0.03), cuS = fract(aS * 1.7);
          float thS = (1.0 - smoothstep(0.012, 0.03, min(abs(cuS - 0.44), abs(cuS - 0.56)))) * step(0.12, trS) * (1.0 - step(0.93, trS));
          // 耳糸：段の上の縁の細い糸（札の頭を綴じる）
          thS = max(thS, (1.0 - smoothstep(0.02, 0.05, abs(trS - 0.06))) * 0.4);
          // 遠くでは筋が潰れるので、糸と漆の混ざった色に
          thS = mix(thS, 0.1, smoothstep(0.3, 0.8, fwidth(vDmP.y / 0.042)));
          // 札の段の影（上の段の裾が落とす影・段の下ほど暗く）と、札一枚ごとの縁（1.3cm ごとの細い暗み）、漆の塗りむら
          float rowS = mix(0.68, 1.0, smoothstep(0.0, 0.2, trS)) * (0.9 + 0.1 * smoothstep(0.2, 0.9, trS)) * (1.0 + 0.18 * (1.0 - smoothstep(0.85, 0.99, trS)) * step(0.85, trS));
          // 札一枚ずつの縦の筋は描かない（素懸の札は漆で塗り固めた一枚の段に見える。筋を足すと煉瓦の目に見えた）
          // スキャンの絵の明るさは、毛引の細かな糸目（1cm ごとの縦の筋）を持つので、ぼかした明るさだけを使う（糸目が朱の上に格子で残っていた）
          float lS = min(dot(texture2D(map, vMapUv, 3.5).rgb * 1.55, vec3(0.2126, 0.7152, 0.0722)), 1.0);
          vec3 shuC = uShu * (0.85 + clamp(lS, 0.0, 0.3) * 1.3) * rowS * (0.86 + 0.2 * dmVn(vDmP * 23.0) + 0.06 * dmVn(vDmP * 160.0));
          // 糸は黒茶に朱が透ける色（真っ黒な線の格子にしない）
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(shuC, mix(uLace * (0.8 + lS * 2.0), shuC * 0.5, 0.5), thS * 0.85), sm);
          // 袖・胴の裏（内の面）も、黒い穴に見えないよう暗い朱の漆に（前は裏が紺・黒の欠けに見えた）
          if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, uShu * 0.3, smA);
          dmLacq = mix(dmLacq, 1.0 - thS, sm); dmCloth = mix(dmCloth, thS, sm); dmSm = sm;
        }
        #endif
        #ifdef H9_KEB
        {
          // 家老の本人：黒漆の札を、緋の糸で隙間なく威した毛引威に（11/2。メトロポリタン美術館・東博の紅糸威の当世具足に寄せる。
          //   前は胴が黒漆一色で侍と見分けが付かなかった）。段ごとに札の頭の黒漆の細い縁が覗き、糸は縦に密に並ぶ。金具はそのまま
          float sodeR = mix(0.26, 0.46, smoothstep(0.94, 1.0, vDmP.y) * (1.0 - smoothstep(1.4, 1.44, vDmP.y)));
          float bodyS = (smoothstep(0.5, 0.56, vDmP.y) - smoothstep(1.36, 1.42, vDmP.y) * step(abs(vDmP.x), 0.2) - smoothstep(1.44, 1.48, vDmP.y) * (1.0 - step(abs(vDmP.x), 0.2))) * (1.0 - smoothstep(sodeR - 0.06, sodeR, length(vDmP.xz)));
          float lacS = smoothstep(0.2, 0.06, l) * smoothstep(0.55, 0.2, sat) * (1.0 - blue);
          float sm = max(blue, lacS * bodyS * (1.0 - dmGold)) * (gl_FrontFacing ? 1.0 : 0.0);
          float trK = fract(vDmP.y / 0.034 + 0.3), cuK = fract(atan(vDmP.x, vDmP.z + 0.03) * 0.21 * 100.0);
          float edgeK = 1.0 - smoothstep(0.06, 0.16, trK);
          float fwK = fwidth(vDmP.y / 0.034);
          edgeK *= 1.0 - smoothstep(0.35, 0.8, fwK);
          float lS = min(dot(texture2D(map, vMapUv, 3.5).rgb * 1.55, vec3(0.2126, 0.7152, 0.0722)), 1.0);
          vec3 keb = uLace * (0.62 + clamp(lS, 0.0, 0.3) * 1.2) * (0.82 + 0.18 * smoothstep(0.0, 0.25, min(cuK, 1.0 - cuK)) * (1.0 - smoothstep(0.3, 0.8, fwK))) * (0.9 + 0.12 * dmVn(vDmP * 30.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(keb, vec3(0.03, 0.025, 0.022), edgeK * 0.85), sm);
          dmCloth = mix(dmCloth, 1.0 - edgeK, sm); dmLacq = mix(dmLacq, edgeK, sm); dmSm = sm;
        }
        #endif
        diffuseColor.rgb *= 1.0 - uWet * 0.25 * dmCloth;
        // 絵の細かな起伏：ぼかした明るさとの差。小札の段の影・縅の目・金具の縁が、後で凹凸になる（絵の段にそろう）
        float lb = min(dot(texture2D(map, vMapUv, 2.5).rgb * 1.55, vec3(0.2126, 0.7152, 0.0722)), 1.0);
        dmH = clamp(l - lb, -0.25, 0.25) * (1.0 - 0.75 * dmSm);
        dmWv = 0.5; dmEdge = 0.0; dmDust = 0.0;
        if (gl_FrontFacing) {
          vec3 p = vDmP;
          float n1 = dmVn(p * 16.0), n2 = dmVn(p * 75.0 + 3.1), n3 = dmVn(p * 260.0 + 7.7);
          // 縅糸の編み目：糸は縦に通る（胴・袖・草摺・錣）。一筋 1cm ほどの平組に、杉綾の目。遠くでは消す
          {
            float au = atan(p.x, p.z + 0.03) * 0.21 * 100.0, av = p.y * 330.0;
            float fu = fract(au), gap = smoothstep(0.0, 0.14, min(fu, 1.0 - fu));
            float chev = fract(av + abs(fu - 0.5) * 1.6), rib = smoothstep(0.0, 0.3, chev) * smoothstep(1.0, 0.7, chev);
            float fw = fwidth(av) + fwidth(au) * 4.0;
            dmWv = mix(0.5, gap * (0.35 + rib * 0.65), (1.0 - smoothstep(0.3, 0.9, fw)) * dmCloth);
            diffuseColor.rgb *= mix(1.0, 0.72 + dmWv * 0.5, dmCloth);
            // 糸の毛羽と色むら（染めの濃い薄い、日に焼けた所）
            diffuseColor.rgb *= mix(1.0, 0.86 + n1 * 0.2 + (n3 - 0.5) * 0.12, dmCloth);
          }
          // 擦れ：板の角・縁（丸みの強い所）で漆が薄くなり、下地の茶が出る。金具の角は明るく光る
          {
            vec3 vp = -vViewPosition, dpx = dFdx(vp), dpy = dFdy(vp);
            float curv = dot(dFdx(vNormal), dpx) / max(dot(dpx, dpx), 1e-10) + dot(dFdy(vNormal), dpy) / max(dot(dpy, dpy), 1e-10);
            dmEdge = smoothstep(14.0, 55.0, curv) * smoothstep(0.3, 0.7, n2 * 0.7 + n1 * 0.3);
            // 絵の中の明るい斑（元から擦れた所）も擦れに数える
            dmEdge = max(dmEdge, smoothstep(0.05, 0.14, dmH) * smoothstep(0.55, 0.75, n2));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.085, 0.045), dmEdge * dmLacq * 0.7);
            // 漆の細かな剥げ：小さな斑に下地の茶が覗く（新品の一色の黒にしない）
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.065, 0.035), smoothstep(0.72, 0.9, n3 * 0.55 + n2 * 0.45) * dmLacq * 0.5);
          }
          // 金具：金の照り（黄みを少し深く）。角は擦れて明るい
          diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * vec3(1.12, 1.0, 0.7) + vec3(0.03, 0.02, 0.0) + dmEdge * 0.08, vec3(1.0)), dmGold);
          // 使い込んだ汚れ：溝（小札の重なり・糸の目）に埃が溜まり、上を向いた面に土埃。腰から下（草摺の裾・佩楯・脛当）は泥
          float up = dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
          float cav = smoothstep(0.0, -0.12, dmH);
          float dust = (cav * 0.6 + smoothstep(0.35, 0.9, up) * 0.45) * (0.3 + 0.7 * n1) * (0.45 + 0.7 * uGrime) * (1.0 - uWet * 0.7);
          float mudA = smoothstep(0.66, 0.12, p.y) * (0.3 + 0.7 * smoothstep(0.35, 0.7, n1 * 0.6 + n2 * 0.4)) * (0.3 + 0.7 * uGrime);
          mudA += smoothstep(0.8, 0.92, n3 * 0.5 + n2 * 0.5) * smoothstep(0.95, 0.4, p.y) * 0.6 * (0.3 + 0.7 * uGrime);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.1, 0.07), clamp(dust, 0.0, 0.7) * 0.36);   // 11/19 K365（cloud-06 賤ヶ岳 400秒）：灰の埃が汚れ最大（360秒〜）で黒漆を銀のざらつきに見せた。土の茶へ・薄く
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.078, 0.055), clamp(mudA, 0.0, 1.0) * 0.6 * (1.0 - uWet * 0.3));
          dmDust = clamp(dust * 0.5 + mudA * 0.7, 0.0, 1.0);
          // 人ごとの汚れの濃さ
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.11), clamp(dmDust * (uWV.y - 0.8), 0.0, 0.4));
          // 日焼けの褪せ：色の漆は茶へ、威糸は白っぽく褪せる（肩と兜の上ほど）
          float sunU = smoothstep(1.0, 1.6, p.y) * uWV.z;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.85, 0.72, 0.6) + vec3(0.03, 0.02, 0.01), dmLacq * sunU * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.2 + 0.03, dmCloth * sunU * 0.4);
          // 刀傷と擦り傷：胴と袖の前に、斜めの細い切れ目。漆が削れて下地が白く、縁は暗い
          {
            vec3 q = p + vec3(uWV.w, uWV.w * 0.7, 0.0);
            float cut = 0.0;
            for (int i = 0; i < 3; i++) {
              float fi = float(i);
              vec2 d = normalize(vec2(cos(fi * 2.1 + uWV.w), sin(fi * 2.1 + uWV.w)));
              float ln = dot(q.xy, d) * 7.0 + dmVn(q * 3.0 + fi) * 0.8;
              float line = 1.0 - smoothstep(0.0, 0.016, abs(fract(ln) - 0.5));   // 11/16 K348：丸武・現存品の擦り傷は細く短い（太い線は白い筋になった）
              float seg = smoothstep(0.8, 0.92, dmVn(q * 4.5 + fi * 4.0)) * step(0.0, p.z);   // 11/16 K348：長い傷が胴を横切る白い線に見えた。短く途切れさせる
              cut = max(cut, line * seg);
            }
            cut *= uWV.x * (1.0 - dmCloth);
            float fw = fwidth(p.y) * 60.0;
            cut *= 1.0 - smoothstep(0.4, 1.2, fw);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.33, 0.24), cut * 0.75);
            dmEdge = max(dmEdge, cut * 0.35);   // 11/16 K348：傷の縁の照りが白い筋に光って、胴・兜・面に落書きの線が走って見えた
          }
        }
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        // 漆は擦れ・埃で照りに斑（新品の一律の照りにしない）。滑らかな所は深い照り、擦れた所は曇る
        float wear = dmVn(vDmP * 40.0) * 0.7 + dmVn(vDmP * 140.0) * 0.3;
        roughnessFactor = mix(roughnessFactor, 0.26 + wear * 0.3 + dmEdge * 0.25, dmLacq);
        roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.42), dmSm);
        roughnessFactor = mix(roughnessFactor, 0.9, dmCloth);
        // 金具：磨かれた照りに、細かな引っ掻き傷
        float scr = smoothstep(0.55, 0.8, dmVn(vec3(vDmP.x * 600.0, vDmP.y * 40.0, vDmP.z * 600.0)));
        roughnessFactor = mix(roughnessFactor, 0.24 + scr * 0.22, dmGold);
        roughnessFactor = mix(roughnessFactor, 0.95, dmDust);
        // 雨：漆と金具は濡れて照りが増し、糸は水を吸って暗く重くなる（照りは少しだけ）
        roughnessFactor *= 1.0 - uWet * mix(0.45, 0.2, dmCloth);
      }`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor = mix(metalnessFactor, 0.0, max(dmCloth, dmLacq));
      metalnessFactor = mix(metalnessFactor, 0.85, dmGold * (1.0 - dmDust));`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        // 小札の段・縅の目の凹凸（絵の細かな起伏と、編み目の高さ）
        float hB = dmH * 0.005 + (dmWv - 0.5) * 0.0014 * dmCloth;
        // 朱の札の所は、スキャンの毛引の糸目の凹凸（法線の絵）を弱める（糸目が細かな格子の陰に見えた）
        normal = normalize(mix(normal, normalize(vNormal) * faceDirection, dmSm * 0.75));
        normal = dmBump(-vViewPosition, normal, vec2(dFdx(hB), dFdy(hB)), faceDirection);
      }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        // 漆の艶：日の光が細く鋭く映る（塗りの上の透けた層の照り）。金具は少し広く、金色に光る
        // directLight は日差しの最後の値（影が掛かった色）
        vec3 Hd = normalize(directLight.direction + normalize(vViewPosition));
        float nh = clamp(dot(normal, Hd), 0.0, 1.0), nl = clamp(dot(normal, directLight.direction), 0.0, 1.0);
        // 朱の札は照りの点を弱く（白い筋の照りがプラスチックの赤に見えた）
        float cc = dmLacq * (1.0 - dmDust) * (1.0 - dmEdge * 0.7) * (1.0 - 0.6 * dmSm) * (gl_FrontFacing ? 1.0 : 0.0);
        reflectedLight.directSpecular += directLight.color * nl * (pow(nh, 240.0) * 1.4 * cc + pow(nh, 70.0) * 0.45 * dmGold * (1.0 - dmDust) * vec3(1.0, 0.84, 0.52));
      }
      #endif
      {
        // 縁の光：空の明るさが甲冑の縁を回り込む（輪郭が背景に沈まない）。糸は柔らかく、漆と金具は細く強く
        float nvR = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float rim = pow(1.0 - nvR, mix(4.0, 2.5, dmCloth));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * rim * 0.35 * dmCloth;
        reflectedLight.indirectSpecular += vec3(0.55, 0.57, 0.6) * rim * 0.12 * (1.0 - dmCloth) * (1.0 - 0.6 * dmSm) * (gl_FrontFacing ? 1.0 : 0.0);
      }`);
    // 一人称：目のすぐ前（FP_CUT の球の中）に来た自分の袖・肩の板は描かない（目の前を塞がない。他の人は目から遠いので消えない）
    sh.uniforms.uFpCut = FP_CUT;
    sh.vertexShader = 'varying vec3 vFpW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.uniforms.uFpHand = FP_HAND;
    sh.fragmentShader = 'uniform vec4 uFpCut;\nuniform vec3 uFpHand[2];\nvarying vec3 vFpW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (uFpCut.w > 0.0 && (distance(vFpW, uFpCut.xyz) < uFpCut.w || (length(vFpW.xz - uFpCut.xz) < 0.3 && vFpW.y < uFpCut.y - 0.1 && vFpW.y > uFpCut.y - 1.1) || (length(vFpW.xz - uFpCut.xz) < 0.55 && vFpW.y < uFpCut.y + 0.3 && vFpW.y > uFpCut.y - 1.9 && min(distance(vFpW, uFpHand[0]), distance(vFpW, uFpHand[1])) > 0.10))) discard;').replace('#include <dithering_fragment>', FP_HAND_TONE);
    if (noHead) {
      sh.vertexShader = 'varying float vHd;\n' + sh.vertexShader.replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
        vHd = 0.0; for (int i = 0; i < 4; i++) { if (abs(skinIndex[i] - ${hdI}.0) < 0.5) vHd += skinWeight[i]; }`);
      sh.fragmentShader = 'varying float vHd;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vHd > 0.5) discard;');
    }
  };
  m.customProgramCacheKey = () => 'domaru-h9' + (shu ? '-shu' : keb ? '-keb' : '') + (noHead ? '-nh' : '');
  dmMats.set(k, m);
  return m;
}
// 骨の入った人に本物の胴丸を着せる（顔も手も人形の物を使う）。noHead の時は兜と顔を描かない
// K744（12/2 クラウドす）：本人の胴丸の籠手（手の甲と指）は手首の骨だけに付いていて、指の骨が無かった。curlFingers が指を曲げても形は開いた板の手のまま、
//   槍の柄が掌の前に浮いて見えた（docs/status/k744/nana/shujinko_ato.jpg）。隠れている元の体（指の骨に付いた手）の重みを、手の近い頂点から籠手へ写し、
//   籠手に指の骨を足す（本人だけ・形は一度だけ作って本人で使い回す。ほかの兵の胴丸と骨の数は変えない）。?k744fing=0 で前
const _fM = new THREE.Matrix4(), _fV = new THREE.Vector3();
const R45WAKI = !/[?&]r45waki=0(&|$)/.test(globalThis.location?.search || '');
function* smoothArmpitK(G, nJ, nW, names) {
  const P = G.attributes.position, I = G.index, n = P.count;
  const torso = names.map((nm) => /^(Hips|Spine\d*|(Left|Right)Shoulder)$/.test(nm)), limb = names.map((nm) => /^(Left|Right)(Arm|UpLeg)$/.test(nm));
  // 同じ位置の継ぎ目の頂点は一つに数える
  const key = new Int32Array(n), km = new Map();
  // 12/27 立身 4・5番（1.14 有岡・本能寺の signal 9・支度の人の支度の山）：継ぎ目の鍵を一頂点ごとの字（'x,y,z'）でなく一つの数で作る（±32m の内なら同じ組・同じ番号の順＝答えは同じ。外れる形は前の字の鍵）。?r45waki=0 で前
  const NUMK = R45WAKI && (() => { for (let v = 0; v < n; v++) if (Math.abs(Math.round(P.getX(v) * 2000)) >= 65536 || Math.abs(Math.round(P.getY(v) * 2000)) >= 65536 || Math.abs(Math.round(P.getZ(v) * 2000)) >= 65536) return false; return true; })();
  for (let v = 0; v < n; v++) { const k = NUMK ? ((Math.round(P.getX(v) * 2000) + 65536) * 131072 + (Math.round(P.getY(v) * 2000) + 65536)) * 131072 + (Math.round(P.getZ(v) * 2000) + 65536) : Math.round(P.getX(v) * 2000) + ',' + Math.round(P.getY(v) * 2000) + ',' + Math.round(P.getZ(v) * 2000); let id = km.get(k); if (id === undefined) { id = km.size; km.set(k, id); } key[v] = id; }
  const N = km.size, nb = Array.from({ length: N }, () => new Set()), w = Array.from({ length: N }, () => null), seed = new Uint8Array(N);
  for (let v = 0; v < n; v++) {
    if (!(v & 1023)) yield 1;
    const id = key[v]; let t = 0, l = 0;
    for (let c = 0; c < 4; c++) { const j = nJ[v * 4 + c], x = nW[v * 4 + c]; if (x <= 0) continue; if (torso[j]) t += x; else if (limb[j]) l += x; }
    if (t >= 0.05 && l >= 0.05) seed[id] = 1;
    if (!w[id]) { const m = new Map(); for (let c = 0; c < 4; c++) { const x = nW[v * 4 + c]; if (x > 0) m.set(nJ[v * 4 + c], (m.get(nJ[v * 4 + c]) || 0) + x); } w[id] = m; }
  }
  for (let t = 0; t < I.count; t += 3) {
    if (!(t % 6144)) yield 1;
    const a = key[I.getX(t)], b = key[I.getX(t + 1)], c = key[I.getX(t + 2)];
    if (R45WAKI) { if (a !== b) { nb[a].add(b); nb[b].add(a); } if (b !== c) { nb[b].add(c); nb[c].add(b); } if (c !== a) { nb[c].add(a); nb[a].add(c); } }   // 同じ順で足す（並びを作り捨てない）
    else for (const [x, y] of [[a, b], [b, c], [c, a]]) if (x !== y) { nb[x].add(y); nb[y].add(x); }
  }
  // 割れた頂点とその二輪の隣
  let reg = new Set(); for (let i = 0; i < N; i++) if (seed[i]) reg.add(i);
  if (!reg.size) return 0;
  for (let r = 0; r < 2; r++) { const add = []; for (const i of reg) for (const k of nb[i]) if (!reg.has(k)) add.push(k); for (const k of add) reg.add(k); }
  let cur = w;
  for (let it = 0; it < 4; it++) {
    yield 1; const nx = cur.slice();
    for (const i of reg) {
      const ns = nb[i]; if (!ns.size) continue;
      const o = new Map(); for (const [j, x] of cur[i]) o.set(j, x * 0.5);
      for (const k of ns) for (const [j, x] of cur[k]) o.set(j, (o.get(j) || 0) + x * 0.5 / ns.size);
      nx[i] = o;
    }
    cur = nx;
  }
  let moved = 0;
  for (let v = 0; v < n; v++) {
    if (!(v & 1023)) yield 1;
    const id = key[v]; if (!reg.has(id)) continue;
    const top = [...cur[id]].sort((a, b) => b[1] - a[1]).slice(0, 4); let sum = 0; for (const t of top) sum += t[1];
    for (let c = 0; c < 4; c++) { nJ[v * 4 + c] = top[c] ? top[c][0] : 0; nW[v * 4 + c] = top[c] ? top[c][1] / sum : 0; }
    moved++;
  }
  if (typeof window !== 'undefined') window.__k744waki = { seed: seed.reduce((a, b) => a + b, 0), reg: reg.size, moved };
  return moved;
}
// K1360（12/26）：一度きりの 150ms の作りを段に分けた形（buildHuman が先に回す。作る物は同じ）
const fingersWant = (h) => DM.fing === undefined && !!DM.hi && !!h.u?.isPlayer && !!h.look?.hero9 && !/[?&]k744fing=0/.test(globalThis.location?.search || '');
function domaruFingers(h) { if (DM.fing !== undefined) return DM.fing; for (const _ of domaruFingersSteps(h)); return DM.fing; }
function* domaruFingersSteps(h) {
  let done = false;
  try { DM.fing = yield* domaruFingers0(h); done = true; } finally { if (!done) DM.fing = undefined; }
}
function* domaruFingers0(h) {
  const body = h.body, F = SRC.fingers;
  if (!body || !body.isSkinnedMesh || !F || !DM.hi) return null;
  const vb = body.skeleton.bones.map((b) => b.name.replace(/^mixamorig:?/, '')), vInv = body.skeleton.boneInverses;
  const inv = domaruInverses(), names = [...DM.bones], invs = [...inv];
  const VG = body.geometry, VP = VG.attributes.position, VJ = VG.attributes.skinIndex, VW = VG.attributes.skinWeight;
  if (!VP || !VJ || !VW || VP.array instanceof Int16Array) return null;
  const G = DM.hi, P = G.attributes.position, J = G.attributes.skinIndex, W = G.attributes.skinWeight;
  const nJ = new Uint16Array(J.count * 4), nW = new Float32Array(J.count * 4);
  for (let i = 0; i < J.count; i++) for (let c = 0; c < 4; c++) { nJ[i * 4 + c] = J.getComponent(i, c); nW[i * 4 + c] = W.getComponent(i, c); }
  let moved = 0; const hv = new Map();
  for (const sd of ['Right', 'Left']) {
    const hn = sd + 'Hand', dh = DM.bones.indexOf(hn), vh = vb.indexOf(hn);
    if (dh < 0 || vh < 0) continue;
    // 元の体の手の骨の内（手と指）→ 籠手の骨の番
    const own = new Map();
    own.set(vh, dh);
    vb.forEach((n, i) => {
      if (!n.startsWith(hn) || n === hn || !F[n] || !h.bones[n]) return;
      own.set(i, names.length); names.push(n);
      // 指の骨の逆行列：手と指の立ち姿の間柄（元の体）を、籠手の手の逆行列へ掛ける
      invs.push(new THREE.Matrix4().copy(vInv[i]).multiply(_fM.copy(vInv[vh]).invert()).multiply(inv[dh]));
    });
    if (own.size < 2) continue;
    const pts = [], wts = [];
    for (let v = 0; v < VP.count; v++) {
      let sh = 0; for (let c = 0; c < 4; c++) if (own.has(VJ.getComponent(v, c))) sh += VW.getComponent(v, c);
      if (sh < 0.6) continue;
      _fV.fromBufferAttribute(VP, v).applyMatrix4(body.bindMatrix).applyMatrix4(vInv[vh]);
      pts.push(_fV.x, _fV.y, _fV.z);
      const ww = []; for (let c = 0; c < 4; c++) { const j = VJ.getComponent(v, c), w = VW.getComponent(v, c); if (w > 0 && own.has(j)) ww.push(own.get(j), w / sh); }
      wts.push(ww);
    }
    if (!pts.length) continue;
    // 近さの限り：骨の内の座標は元の体の単位（cm の事がある）なので、手の長さ（手首から指先）の三割で測る
    let hl = 0; for (let k = 1; k < pts.length; k += 3) hl = Math.max(hl, pts[k]);
    // 12/2 クラウドす（残りの親指の脇の棘）：三割の外に出る籠手の縁（手の甲の板の端）は手の骨のまま残り、指が握ると縁だけ開いた手の形で外へ突き出た。
    //   縁も近い元の体の頂点の重みに従わせる（手の長さの六割まで。?k744thumb=0 で前の三割）
    const lim = ((/[?&]k744thumb=0/.test(globalThis.location?.search || '') ? 0.3 : 0.6) * hl) ** 2;
    yield;
    for (let v = 0; v < P.count; v++) {
      if ((v & 511) === 511) yield;
      let hw = 0; for (let c = 0; c < 4; c++) if (nJ[v * 4 + c] === dh) hw += nW[v * 4 + c];
      if (hw < 0.05) continue;
      _fV.fromBufferAttribute(P, v).applyMatrix4(inv[dh]);
      let bi = -1, bd = 1e9;
      for (let k = 0, n = pts.length / 3; k < n; k++) { const dx = pts[k * 3] - _fV.x, dy = pts[k * 3 + 1] - _fV.y, dz = pts[k * 3 + 2] - _fV.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; bi = k; } }
      if (bi < 0 || bd > lim) continue;
      // 手の分の重みを、近い元の体の頂点の手と指の重みに分ける（前腕などほかの骨の分はそのまま）
      const acc = new Map();
      for (let c = 0; c < 4; c++) { const j = nJ[v * 4 + c], w = nW[v * 4 + c]; if (w > 0 && j !== dh) acc.set(j, (acc.get(j) || 0) + w); }
      const ww = wts[bi]; for (let k = 0; k < ww.length; k += 2) acc.set(ww[k], (acc.get(ww[k]) || 0) + ww[k + 1] * hw);
      hv.set(v, acc);
    }
  }
  if (!hv.size) return null;
  // 籠手の指は一枚の革のように繋がっていて、元の体の指の分かれ目と合わない。近い頂点の指をそのまま写すと、隣の頂点が別の指へ引かれて
  //   籠手が裂けて棘が出た。人差し指から小指までは同じ節（付け根・中・先）の四本へ等しく分け（四本一緒に握る）、親指だけ別にする
  const lvOf = names.map((n) => { const m = /Hand(Index|Middle|Ring|Pinky)(\d)$/.exec(n); return m ? n.replace(/Hand(Index|Middle|Ring|Pinky)\d$/, '') + ':' + m[2] : null; });
  const lvBones = new Map(); lvOf.forEach((k, i) => { if (k) { if (!lvBones.has(k)) lvBones.set(k, []); lvBones.get(k).push(i); } });
  for (const [v, acc] of hv) {
    const add = new Map();
    for (const [j, w] of [...acc]) { const k = lvOf[j]; if (!k) continue; acc.delete(j); add.set(k, (add.get(k) || 0) + w); }
    for (const [k, w] of add) { const bs = lvBones.get(k); for (const j of bs) acc.set(j, (acc.get(j) || 0) + w / bs.length); }
  }
  // 12/3 クラウドす（K744 下ろした手の籠手の欠片）：籠手の親指の覆いの板は元の体の親指より手首寄りにあり、親指の一・二の節で回すと
  //   板が手首の下へ一枚垂れた。親指の一・二の節の分は手の甲の骨へ付ける（親指の先の節だけ握りで回す）。?k744oya=0 で前
  if (!/[?&]k744oya=0/.test(globalThis.location?.search || '')) {
    const thumbBase = names.map((n) => /HandThumb[12]$/.test(n));
    const handOf = names.map((n) => { const m = /^(Right|Left)HandThumb[12]$/.exec(n); return m ? names.indexOf(m[1] + 'Hand') : -1; });
    for (const acc of hv.values()) for (const [j, w] of [...acc]) if (thumbBase[j] && handOf[j] >= 0) { acc.delete(j); acc.set(handOf[j], (acc.get(handOf[j]) || 0) + w); }
  }
  // 重みを面の隣どうしで三度ならす（同じ位置の継ぎ目の頂点は一つに数える）。節の境で形が折れて裂けないように
  const key = (v) => Math.round(P.getX(v) * 2000) + ',' + Math.round(P.getY(v) * 2000) + ',' + Math.round(P.getZ(v) * 2000);
  const grp = new Map(), gOf = new Map();
  for (const v of hv.keys()) { const k = key(v); if (!grp.has(k)) grp.set(k, []); grp.get(k).push(v); gOf.set(v, k); }
  const nb = new Map(); for (const k of grp.keys()) nb.set(k, new Set());
  const I = G.index;
  for (let t = 0; t < I.count; t += 3) {
    const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2);
    for (const [x, y] of [[a, b], [b, c], [c, a]]) { const kx = gOf.get(x), ky = gOf.get(y); if (kx && ky && kx !== ky) { nb.get(kx).add(ky); nb.get(ky).add(kx); } }
  }
  yield;
  let gw = new Map(); for (const [k, vs] of grp) gw.set(k, hv.get(vs[0]));
  for (let it = 0; it < 3; it++) {
    const nx = new Map();
    for (const [k, acc] of gw) {
      const o = new Map(); for (const [j, w] of acc) o.set(j, w * 0.5);
      const ns = nb.get(k); if (!ns.size) { nx.set(k, acc); continue; }
      for (const kk of ns) for (const [j, w] of gw.get(kk)) o.set(j, (o.get(j) || 0) + w * 0.5 / ns.size);
      nx.set(k, o);
    }
    gw = nx;
  }
  for (const [k, vs] of grp) {
    const top = [...gw.get(k)].sort((a, b) => b[1] - a[1]).slice(0, 4); let sum = 0; for (const t of top) sum += t[1];
    for (const v of vs) for (let c = 0; c < 4; c++) { nJ[v * 4 + c] = top[c] ? top[c][0] : 0; nW[v * 4 + c] = top[c] ? top[c][1] / sum : 0; }
    moved += vs.length;
  }
  yield;
  // 12/2 クラウドに（K744 本人の胴丸の脇と草摺の脇の棘）：脇・腰の頂点が腕（腿）の骨と胴の骨に割れて付き、腕を前へ出すと隣どうしが別の骨へ引かれて伸び、棘になった。
  //   胴と上腕・腿にまたがる頂点とその二輪の隣だけ、重みを面の隣どうしで四度ならす（?k744waki=0 で前）
  if (!/[?&]k744waki=0/.test(globalThis.location?.search || '')) moved += yield* smoothArmpitK(G, nJ, nW, names);
  const g = new THREE.BufferGeometry();
  for (const k in G.attributes) if (k !== 'skinIndex' && k !== 'skinWeight') g.setAttribute(k, G.attributes[k]);
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(nJ, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(nW, 4));
  g.setIndex(G.index); g.groups = G.groups; g.boundingBox = G.boundingBox; g.boundingSphere = G.boundingSphere;
  const fing = { geo: g, names, invs, moved };
  if (typeof window !== 'undefined') window.__k744fing = { moved, bones: names.length };
  return fing;
}
function dressDomaru(h, noHead = false) {
  // 元の体は隠す（現代の服の膨らみが甲冑の外へ出るので）。脇の、スキャンに写っていない所は、甲冑の裏（暗い）が見える
  h.body.visible = false;
  // K744 本人の籠手の指（domaruFingers）：指の骨を足した骨組と、指へ重みを写した細かい形（本人の胴丸の材質＝heroMaterial0929 の時だけ。
  //   domaruMaterial は手首の骨の重みで籠手を塗り分けるので、指へ重みを移すと指の籠手が胴の色になる）
  const FG = h.u?.isPlayer && !!h.look?.hero9 && noHead !== 'helm' && !/[?&]k744fing=0/.test(globalThis.location?.search || '') ? domaruFingers(h) : null;
  const sk = FG ? new THREE.Skeleton(FG.names.map((nm) => h.bones[nm]), FG.invs) : new THREE.Skeleton(DM.bones.map((nm) => h.bones[nm]), domaruInverses());
  const detailed = qualityKeeper(h.u) || !!h.u.name;
  // 一般兵は足軽も武者も頭を除いた中精細スキャンを共有する。
  h.loanedDomaru = noHead === true && !detailed;
  const variant = detailed ? Math.floor(((h.seed || 0) * 5.37) % 1 * 4) : 0;
  // 足軽の御貸具足は、人ごとに六通りの漆・威糸・胴の作り・傷みから選ぶ（同じ人が並んで見えないように）
  const L0 = h.look, okeLook = (L0.tier || 0) === 0 && !L0.kacchu && !L0.nanban && L0.doStyle !== 'sugake' && !h.u?.name && L0.face !== 'player';
  const ovi = ((L0.vi || 0) % 6 + 6) % 6;
  //   11/3（ref8「全部統一」）：縅は家の物のまま。胴の作りと傷みだけ六通り
  const lk = okeLook && L0.loanWorn ? { ...L0, okeVar: ovi } : L0;
  // 侍大将から上の本人：9/29 の胴丸の材質のまま、兜はワット館のスキャンをかぶせる（noHead が true の時は人形の兜と顔を抜く）
  const hero9 = !!L0.hero9 && noHead !== 'helm' && !!h.u?.isPlayer;
  const m = new THREE.SkinnedMesh(h.loanedDomaru ? DM.loanMid : FG ? FG.geo : DM.hi, hero9 ? heroMaterial0929(L0, variant, !!noHead) : domaruMaterial(lk, noHead, variant, detailed));
  m.userData.surfaceBase = m.material;
  // 一般兵の凹凸と汚れはスキャンの絵・法線で描く。画素ごとの多重雑音は本人・武将だけ。
  m.userData.surfaceFine = hero9 ? m.material : detailed ? domaruMaterial(lk, noHead, variant, true) : m.material;
  m.bind(sk, new THREE.Matrix4());
  // 一般兵の影は、元からある具足の一体形で描く。胴丸の影は追加しない。
  m.castShadow = !h.loanedDomaru; m.receiveShadow = true;
  m.frustumCulled = true; m.boundingSphere = BSPH;
  // 遠くは軽い形（影を描く時も軽い形）
  let lv = 0;   // 今の段（2 細かい・1 借りた中の形）。境目で行き来しないよう
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld.elements, c = cam.matrixWorld.elements;
    const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2;
    // 10/24 面の数を半分に（iPhone の頂点の重さ）：本人は細かいまま。ほかは 3.5m の内だけ細かい形（2万8千）、8m までは中（1万6千）、
    //   35m までは軽い形（8千）、その先は軽い形をさらに三割に減らした形。借りた胴丸の兵は 3m の内が中の形、その先は軽い形
    //   （以前は武将は何m先でも細かい形・兵は 17m まで中の形）。境目は 0.5m の幅
    const ortho = cam.isOrthographicCamera, keepHi = DOMARU.hiNear + (lv === 2 ? 0.5 : 0), keepMid = (h.loanedDomaru ? DOMARU.loanNear : DOMARU.midNear) + (lv === 1 ? 0.5 : 0);
    const far = !ortho && d2 > 35 * 35 && !HUM.lodOff;
    const want = h.loanedDomaru
      ? !ortho && d2 < keepMid * keepMid ? DM.loanMid : far && lighterGeo(DM.loanLo, 2000, THREE) || DM.loanLo
      : !ortho && (h.u.isPlayer || d2 < keepHi * keepHi && (qualityKeeper(h.u) || m.userData.hiOK !== false)) ? DM.hi
        : !ortho && d2 < keepMid * keepMid ? DM.mid
          : far ? lighterGeo(DM.lo, 2400, THREE) || DM.far : DM.lo;
    if (!ortho) lv = want === DM.hi ? 2 : want === DM.mid || want === DM.loanMid ? 1 : 0;
    let wantG = FG && want === DM.hi ? FG.geo : want;
    if (!ortho && (want === DM.hi || want === DM.mid)) wantG = moptTier(wantG, d2);   // K1377（?k1377b）：一画素に満たない誤差の軽い形（mopt_lod.js）
    if (m.geometry !== wantG) m.geometry = wantG;
    // 形の段（名のある武将の近い時だけ）。材質は胴丸と同じ物を使う
    // 10/30：肩越しのカメラ（主人公の後ろ 4.4m）から主人公の 1.1m 前の武将は 5〜6m 先。細かい形の外（中の形）でも 7.5m までは、
    //   胴の段を除いた軽い段（草摺と籠手。約1600面）を重ねる
    if (bands && !ortho) {
      bands.visible = lv === 2 || lv === 1 && !!bandsLite && d2 < 7.5 * 7.5;
      if (bands.visible) { bands.geometry = lv === 2 ? bandsFull : bandsLite; bands.material = bandMaterial(m.material); }
    }
  };
  // 名のある武将の近い具足：胴・草摺の小札の段と籠手の篠を形で重ねる（gusoku_bands.js。形は全員で一つ）
  let bands = null, bandsFull = null, bandsLite = null;
  // 12/25 JPjoy K1325（鳶ヶ巣 本人が信長：Shader Error）：本人の 9/29 の胴丸（hero9）には段を重ねない。段の材質が使う印（dmLeather ほか四つ）が無く、
  //   組めないまま一画素も描かれていなかった。印を足して描かせると籠手の板が腕から浮き黒い筋が顔に掛かる（docs/evidence_now/k1325_obi）ので、今までの見た目のまま層を作らない。?k1325obi=0 で前
  const noBand = hero9 && !/[?&]k1325obi=0(&|$)/.test(globalThis.location?.search || '');
  if (isNamed(h.look) && !h.loanedDomaru && !noBand) {
    // 板の胴（南蛮胴・仏胴・仙台胴）の人は、胴の段を重ねない（草摺と籠手だけ）
    const nk = namedKacchu(h.look), bk = nk?.plateDo ?? h.look.plateDo ? 'plate' : 'kozane';
    DM.bands = DM.bands || {};
    for (const k of new Set([bk, 'plate'])) if (DM.bands[k] === undefined) { try { DM.bands[k] = buildBands(DM, k === 'kozane'); } catch (e) { DM.bands[k] = null; console.warn('小札の段の形を作れませんでした', e); } }
    bandsFull = DM.bands[bk]; bandsLite = DM.bands.plate;
    if (bandsFull) {
      bands = new THREE.SkinnedMesh(bandsFull, bandMaterial(m.material));
      bands.bind(sk, new THREE.Matrix4());
      bands.castShadow = false; bands.receiveShadow = true; bands.frustumCulled = true; bands.boundingSphere = BSPH; bands.visible = false;
      h.root.add(bands); h.parts.domaruBands = bands;
    }
  }
  h.root.add(m);
  h.parts.domaru = m;
}
// 本陣の飾り甲冑：飾り台に据えた胴丸（台・人形・槍ごと。約1万2千面）。読み込みを待ってから返す
// 使い方：const g = await displayArmor(); g.position.set(x, 地面の高さ, z); g.rotation.y = 向き; scene.add(g)
async function displayArmor({ scale = 1 } = {}) {
  await loadDomaru();
  if (!DM) return null;
  const g = new THREE.Group();
  const m = new THREE.Mesh(DM.stand, domaruMaterial({}));
  // 形は人形の足の裏が 0。台の底（約 -0.4m）を地面に
  DM.stand.computeBoundingBox();
  m.position.y = -DM.stand.boundingBox.min.y;
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  g.scale.setScalar(scale);
  return g;
}

// 本陣の飾りの具足一式（櫃に腰掛けた姿の3Dスキャン。約2万面・遠くは4千面）。読み込みを待ってから返す
// ・yoroi：國學院大學栃木学園参考館「yoroi」（CC BY 4.0）。既定はこれ
// ・tokyo：TokyoDigitalHeritage「Samurai Armor, Tokyo National Museum (Ueno)」（CC BY 4.0）。館の中での撮影の決まり（写真の商用利用）を kaito が確かめるまでは出さない（YOROI.tokyo を true にすると出る）
// 形は台（櫃）の底が y=0、前が +z。使い方：const g = await displayYoroi(); g.position.set(x, 地面, z); g.rotation.y = 向き; scene.add(g)
const YOROI = { on: true, tokyo: false };
let YR = null;
let yrLoading = null;
function loadYoroi() {
  if (yrLoading) return yrLoading;
  yrLoading = (async () => {
    const buf = await assetBytes('yoroi');
    const gl = await new GLTFLoader().parseAsync(buf.buffer, '');
    YR = { geo: {}, mat: {} };
    gl.scene.traverse((o) => { if (o.isMesh) { o.geometry.computeVertexNormals(); YR.geo[o.name] = o.geometry; } });
  })().catch((e) => { YR = null; console.warn('飾りの具足を読めませんでした', e); });
  return yrLoading;
}
function yoroiDisplayMat(col) {
  const m = armorMaterial({ map: col, color: 0xd8d8d8, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= gl_FrontFacing ? 1.0 : 0.3;'); };
  m.customProgramCacheKey = () => 'yoroi';
  return m;
}
const YMATP = new WeakMap();   // F02：飾りの具足の絵の読みの約束（YR.mat の表ごと。表が作り直されれば別）
async function displayYoroi({ kind = 'yoroi', scale = 1 } = {}) {
  if (!YOROI.on || (kind === 'tokyo' && !YOROI.tokyo)) return null;
  await loadYoroi();
  if (!YR || !YR.geo[kind]) return null;
  if (!YR.mat[kind]) {
    // 12/05 F02（K564 絵の二重）：飾りの具足を一度に幾つも置く戦では、絵を読む間（await）に次の呼び出しも絵を読み、具足ごとに同じ絵（1024²）と材質が
    //   別々に GPU に載っていた（設楽原 ×3・鳥取 ×4＝2.7〜4MB）。読みの約束を一つにして、同じ材質（同じ絵）を使い回す。?apx の yoroidup で前の通り
    const P = YMATP.get(YR.mat) || {}; YMATP.set(YR.mat, P);
    const load = () => texOr(kind + '_col', new URL('../assets/yoroi_lite/' + kind + '_col.jpg', import.meta.url).href, { srgb: true, anisotropy: 8 });
    // スキャンの絵は館の明かりが焼き込まれているので、照らしは控えめに（粗く、少し暗く）
    // K481 cloud-28：材質の手（onBeforeCompile）をこの関数の中で作ると、下の飾りの具足（Mesh）と同じ入れ物（context）を抱え、
    //   共有の材質から最初の戦の場面・地形・軍が丸ごと残った。材質は外の関数（yoroiDisplayMat）で作る
    if (window.__apx?.yoroidup) YR.mat[kind] = yoroiDisplayMat(await load());
    else { const col = await (P[kind] || (P[kind] = load())); if (!YR.mat[kind]) YR.mat[kind] = yoroiDisplayMat(col); }
  }
  const hi = YR.geo[kind], lo = YR.geo[kind + '_lo'] || hi;
  const m = new THREE.Mesh(hi, YR.mat[kind]);
  m.castShadow = true; m.receiveShadow = true;
  // 近く（25m の内）だけ細かい形
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld.elements, c = cam.matrixWorld.elements;
    const want = !cam.isOrthographicCamera && (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2 < 625 ? hi : lo;
    if (m.geometry !== want) m.geometry = want;
  };
  const g = new THREE.Group();
  g.add(m); g.scale.setScalar(scale);
  return g;
}
// 家紋の絵：旗の絵（textures.js）から紋の形だけを抜き、紋の色で塗る
const monMats = new Map();
let MON_GEO = null;
function monDecal(kind, col) {
  const key = kind + '|' + col;
  if (!monMats.has(key)) {
    const W = 256, H = 400, cy = Math.round(H * 0.32);
    const src = document.createElement('canvas'); src.width = W; src.height = H;
    // 読み出す絵は、画面の描画（GPU）でなく手元（CPU）の絵に描く：GPU の絵からの読み出しは、混んだ機械では一枚に何秒もかかり、戦の始めに固まる元だった
    const sg = src.getContext('2d', { willReadFrequently: true });
    drawMon(sg, kind, W, H);
    const d = sg.getImageData(0, cy - 128, W, 256).data;
    // 地の色（四隅）から離れた所が紋
    const bg = [d[(10 * W + 128) * 4], d[(10 * W + 128) * 4 + 1], d[(10 * W + 128) * 4 + 2]];
    const out = document.createElement('canvas'); out.width = out.height = 256;
    const og = out.getContext('2d', { willReadFrequently: true }), img = og.createImageData(256, 256);
    const c = new THREE.Color(col);
    let n = 0;
    for (let i = 0; i < 256 * 256; i++) {
      const x = i % 256;
      const dd = Math.abs(d[i * 4] - bg[0]) + Math.abs(d[i * 4 + 1] - bg[1]) + Math.abs(d[i * 4 + 2] - bg[2]);
      const a = x < 20 ? 0 : Math.min(255, Math.max(0, (dd - 60) * 3));
      if (a > 128) n++;
      img.data[i * 4] = c.r * 255; img.data[i * 4 + 1] = c.g * 255; img.data[i * 4 + 2] = c.b * 255; img.data[i * 4 + 3] = a;
    }
    og.putImageData(img, 0, 0);
    if (n < 200) { monMats.set(key, null); return null; }
    const tex = new THREE.CanvasTexture(out); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const gold = c.r > 0.6 && c.b < 0.45;
    monMats.set(key, armorMaterial({ map: tex, alphaTest: 0.5, roughness: gold ? 0.35 : 0.85, metalness: gold ? 0.7 : 0, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }));
  }
  const mat = monMats.get(key);
  if (!mat) return null;
  if (!MON_GEO) {
    // 陣羽織（units.js の形）の背の外側に、少し浮かせて貼る（体の座標。武将の体つき 1.08）
    const r0 = 1.08, rAt = (y) => 0.35 * r0 + (0.262 * r0 - 0.35 * r0) * ((y - 0.8) / 0.64) - HAORI_DRAPE * Math.min(1, Math.max(0, (1.44 - y) / 0.64));
    const y0 = 1.02, y1 = 1.38;
    MON_GEO = new THREE.CylinderGeometry(rAt(y1) + 0.007, rAt(y0) + 0.007, y1 - y0, 12, 1, true, Math.PI - 0.62, 1.24);
    MON_GEO.translate(0, (y0 + y1) / 2, 0);
    const p = MON_GEO.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = Math.hypot(x, z) || 1; const d = haoriFold(Math.atan2(x, z), y); p.setXYZ(i, x * (1 + d / r), y, z * (1 + d / r) - 0.004); }
    MON_GEO.computeVertexNormals();
  }
  const m = new THREE.Mesh(MON_GEO, mat);
  m.frustumCulled = false;
  return m;
}

export { fingersWant, domaruFingersSteps, kabutoMat, lupaKabutoFor, loading, loadHumans, DOMARU, DM, dmLoading, loadDomaru, KABUTO, KB, kbLoading, loadKabuto, kbBowlGeo, kbWarmBowls, F21BOWL, dressMenpo, kabutoStyle, CREST_GEO, CREST_MAT, crestMats, CREST_MOUNT, dressKabuto, wantsDomaru, crowdDomaru, dmMats, domaruMaterial, dressDomaru, displayArmor, YOROI, YR, displayYoroi, monMats, MON_GEO, monDecal };
