// 旗と指物の素材・遠くの兵の軽い形（LOD・IMP）・顔の選び方
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { makeWeapon, flagMatCache, geoCache, paint, at, merge, PLAYER_FACE, FACES, UNIT_GRIME, UNIT_WET, UNIT_NIGHT } from './units_model.js';
// 11/19 K365：雨に濡れた旗の色の沈み（?flagwet=0 で切る。前後の比べは globalThis.__flagWetK.value）
const FLAG_NIGHT_K = globalThis.__flagNightK ??= { value: typeof location !== 'undefined' && /[?&]flagnight=0/.test(location.search) ? 0 : 1 };   // 11/19 K365：夜の白い布を月の光の灰へ（?flagnight=0 で切る）
// 12/3 kaito（youken H1「旗が暗い。明るく、本物の染めの色に」・長篠 d11 武田側）：染めの赤 (154,42,32) が画面で (70,25,15) の茶に沈んでいた。
//   元は重なった陰り＝しわの谷 0.62 倍・裏 0.82 倍・近い指物の泥 0.55 と色抜き 15〜25%・回り光の少なさ。谷と裏の陰りを浅く、回り光を幟並みに、
//   最後に染めの彩りを少し戻す（白・黒・赤い縁はそのまま）。形・材質の数・描く回数は同じ。?h1=0 で前
export const FLAG_H1 = typeof location === 'undefined' || !/[?&]h1=0/.test(location.search);
const FLAG_WET_K = globalThis.__flagWetK ??= { value: typeof location !== 'undefined' && /[?&]flagwet=0/.test(location.search) ? 0 : 1 };
import * as THREE from 'three';
import { onF84Exit } from './f84_leak.js';
import { S, MEM_TIGHT } from './settings.js';
import { flagTexture, plainFlagTexture, flagCanvas, flagCanvasLater, flagCopied } from './textures.js';
import { GENERALS } from './units_data.js';
import { GUST, flagMoonlight } from './world.js';
import { cloneWaterMaterial } from './water_body.js';

export function weaponMesh(kind, extra = 0, sk) { return makeWeapon(kind, extra, sk); }

// カメラから三メートル以内の布・長柄と、本人の胸までの視線を塞ぐ物を隠す。
// 持ち主の足もとではなく、傾き・縮尺を含む実際の形で判定する。入れ物は共有。
const flagInverse = new THREE.Matrix4();
const flagEye = new THREE.Vector3(), flagAim = new THREE.Vector3(), flagHit = new THREE.Vector3();
const flagBox = new THREE.Box3(), flagRay = new THREE.Ray();
// 12/04 F21（重さ k06・560 秒の味方と旗の透かし）：同じ旗へ続けて別の点（本人・敵の胸・頭上・行き先）を当てる時、
//   二本目からは根までの行列の作り直しを省く（間に形も大きさも変わらないので答えは同じ）。keep を渡す呼び手だけ。?__apx.f21flagOff で前の通り
let freshFlag = null;
export function flagBlocksView(f, cam, person, nearRadius = 3, keep = false) {
  // 前の判定で隠した布や親も調べ直す。表示状態を条件にすると、止まった視点でも一コマおきに布が戻る。
  if (!keep) freshFlag = null;
  if (!f || !person) return false;
  // 前のコマの行列で、カメラと視線から十分に離れた旗は親の行列を遡って直さずに外す（骨の入った人の旗は根元から骨までたどり直していた。10/28 姉川）。
  //   旗・幟は大きくても 6m ほど。動いた分も見込んで 8m の余裕を取る
  { const e = f.matrixWorld.elements, px = e[12], py = e[13], pz = e[14];
    const ax = person.x - cam.x, ay = person.y + 1.4 - cam.y, az = person.z - cam.z, L2 = ax * ax + ay * ay + az * az;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((px - cam.x) * ax + (py - cam.y) * ay + (pz - cam.z) * az) / L2)) : 0;
    const qx = cam.x + ax * t - px, qy = cam.y + ay * t - py, qz = cam.z + az * t - pz, m = nearRadius + 8;
    if ((px || py || pz) && qx * qx + qy * qy + qz * qz > m * m) return false; }
  const upd = !(keep && freshFlag === f) || !!globalThis.__apx?.f21flagOff;
  if (upd) f.updateWorldMatrix(true, false);
  // 子まで全部を直し終えた時（＝当たらずに戻った時）だけ、次の keep の呼びで省ける
  const hit = flagPartBlocksView(f, cam, person, nearRadius, upd);
  freshFlag = hit ? null : f;
  return hit;
}
function flagPartBlocksView(f, cam, person, nearRadius, upd = true) {
  // 親の行列は入口で一度だけ更新する。飾り・竿のたびに兵まで遡らない。
  if (f.geometry && !f.isInstancedMesh && flagShapeBlocksView(f, cam, person, nearRadius)) return true;
  // 長柄は柄・穂先を束ねた組にもなる。親に形が無くても実際の子を調べる。
  for (const child of f.children) if (child.visible) {
    if (upd) child.updateWorldMatrix(false, false);
    if (flagPartBlocksView(child, cam, person, nearRadius, upd)) return true;
  }
  return false;
}
function flagShapeBlocksView(f, cam, person, nearRadius) {
  if (!f.geometry.boundingBox) f.geometry.computeBoundingBox();
  flagBox.copy(f.geometry.boundingBox).expandByScalar(0.1);
  // 傾き・縮尺を含めた外箱で先に除外する。近接範囲にも視線にも
  // 届かない旗では、逆行列・局所座標への変換・線との交差を省く。
  const e = f.matrixWorld.elements, lo = flagBox.min, hi = flagBox.max;
  const x = (lo.x + hi.x) * 0.5, y = (lo.y + hi.y) * 0.5, z = (lo.z + hi.z) * 0.5;
  const hx = (hi.x - lo.x) * 0.5, hy = (hi.y - lo.y) * 0.5, hz = (hi.z - lo.z) * 0.5;
  const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
  const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
  const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
  const rx = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz;
  const ry = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
  const rz = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
  const dx = Math.max(0, Math.abs(cam.x - wx) - rx);
  const dy = Math.max(0, Math.abs(cam.y - wy) - ry);
  const dz = Math.max(0, Math.abs(cam.z - wz) - rz);
  if (dx * dx + dy * dy + dz * dz > nearRadius * nearRadius && (
    Math.max(cam.x, person.x) < wx - rx || Math.min(cam.x, person.x) > wx + rx ||
    Math.max(cam.y, person.y + 1.4) < wy - ry || Math.min(cam.y, person.y + 1.4) > wy + ry ||
    Math.max(cam.z, person.z) < wz - rz || Math.min(cam.z, person.z) > wz + rz)) return false;
  flagInverse.copy(f.matrixWorld).invert();
  flagEye.copy(cam).applyMatrix4(flagInverse);
  flagBox.clampPoint(flagEye, flagHit);
  flagHit.applyMatrix4(f.matrixWorld);
  if (flagHit.distanceToSquared(cam) <= nearRadius * nearRadius) return true;
  flagAim.set(person.x, person.y + 1.4, person.z).applyMatrix4(flagInverse).sub(flagEye);
  const length = flagAim.length();
  if (!length) return false;
  flagRay.set(flagEye, flagAim.multiplyScalar(1 / length));
  return !!flagRay.intersectBox(flagBox, flagHit) && flagHit.distanceToSquared(flagEye) < length * length;
}
// 乱戦で画面の真ん中を塞ぐ、近い味方の槍：透けた材質（元の材質ごとに一つ）
const fadedWpnCache = new Map();
export function fadedWeapon(m) {
  if (m.userData.faded) return m;
  if (!fadedWpnCache.has(m)) { const f = cloneWaterMaterial(m); f.transparent = true; f.opacity = 0.3; f.depthWrite = false; f.forceSinglePass = true; f.userData.faded = true; f.onBeforeCompile = m.onBeforeCompile; f.customProgramCacheKey = m.customProgramCacheKey; fadedWpnCache.set(m, f); }
  return fadedWpnCache.get(m);
}
// 視線を横切る旗だけ薄くする。材質は槍と同じ写しを共有し、離れたら戻す。
export function fadeViewFlag(f, fade) {
  if (f.material && !Array.isArray(f.material)) {
    if (fade && !f.material.userData.faded) {
      f.userData.viewFlagMaterial = f.material;
      f.material = fadedWeapon(f.material);
    } else if (!fade && f.userData.viewFlagMaterial) {
      if (f.material.userData.faded) f.material = f.userData.viewFlagMaterial;
      f.userData.viewFlagMaterial = null;
    }
  }
  for (const child of f.children) fadeViewFlag(child, fade);
}
// 倒れた者の指物：土に落ちて汚れた色（元の材質ごとに一つ）
// 12/10 クラウドさ（おかしい所 758・759 高遠「地面に黒い細い三角の破片が刺さったように散らばる・黒い大きな板が斜めに浮く」＝1.11 の黒い三角）：
//   武田の黒などの黒地の指物は、黒さが絵（map）の側にあるので材質の色に泥を掛けても黒いまま、地に伏せると紋の無い黒い板・低い視点では黒い楔に見えた。
//   布の暗い所だけを泥の濃い茶まで持ち上げる（明るい布・赤い縁・紋は今まで通り。形・数・描く回数は同じ）。倒れた隊旗（battle.js stdMud）も同じ式。?k758=0 で前
export const K758 = !(typeof location !== 'undefined' && /[?&]k758=0/.test(location.search));
export const MUD_LIFT_GLSL = 'diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.1, 0.082, 0.058));';
const muddyCache = new Map();
function muddyFlag(m) {
  if (!m || m.userData.muddy) return m;
  // 倒れた旗は元の材質から汚し、近い旗への戻し替えも終える。
  if (m.nearFlagBase) m = m.nearFlagBase;
  if (!muddyCache.has(m)) {
    const f = cloneWaterMaterial(m);
    delete f.userData.nearFlag;
    f.color = new THREE.Color(0x8a7c68); f.userData.muddy = true;
    f.onBeforeCompile = (sh, r) => {
      m.onBeforeCompile(sh, r);
      if (sh.uniforms.uFlagStill) sh.uniforms.uFlagStill.value = 1;
      if (K758) sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', MUD_LIFT_GLSL + '\n#include <alphamap_fragment>');
    };
    f.customProgramCacheKey = () => '地に伏せた布' + (K758 ? '758' : '') + m.customProgramCacheKey();
    muddyCache.set(m, f);
  }
  return muddyCache.get(m);
}
// 旗の時計（はためきの位相）
export const FLAG_T = { value: 0 };
// 本人（カメラの見る先）の足元。カメラと本人の間に入った兵の指物を、目の前を塞ぐ間だけ描かない（置き幟の nearNoboriMaterial と同じ決め）
export const FLAG_FOCUS = { value: new THREE.Vector3(0, 0, 0) };
// 11/19 K365 クラウド38（司令塔：籠城・長い戦の旗が新しすぎる。物差し Ghost of Tsushima）：布の古び 0〜1。戦ごとに humans_runtime.js が決める。
//   日焼けで染めが褪せて白っぽく、裾に泥と雨じみ、裾と先の端がほつれて欠ける。敵味方の赤い縁は褪せさせない。材質・絵・形は増やさない
export const FLAG_AGE = { value: 0 };
export const FLAG_AGE_GLSL = `
  if (uFlagAge > 0.0) {
    float agRed = smoothstep(0.18, 0.4, diffuseColor.r - max(diffuseColor.g, diffuseColor.b));
    float agL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    vec3 agFade = mix(diffuseColor.rgb, vec3(agL) * vec3(1.04, 1.0, 0.92) + 0.05, 0.38);
    diffuseColor.rgb = mix(diffuseColor.rgb, agFade, uFlagAge * (1.0 - agRed * 0.85));
    float agN = fract(sin(dot(floor(vMapUv * vec2(9.0, 13.0)), vec2(12.9898, 78.233))) * 43758.5453);
    float agHem = smoothstep(0.42, 0.0, vMapUv.y) * (0.55 + 0.45 * agN);
    float agSpot = smoothstep(0.7, 0.95, sin(vMapUv.x * 11.0 + agN * 4.0) * sin(vMapUv.y * 15.0 - agN * 3.0) * 0.5 + 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.55, 0.44), clamp((agHem * 0.42 + agSpot * 0.16) * uFlagAge, 0.0, 0.5));
    // ほつれ：縦糸（裾）・横糸（先の端）ごとに長さの違う糸の抜け。所々に深い裂け。点の欠けにしない
    float agC = floor(vMapUv.x * 90.0), agR = floor(vMapUv.y * 120.0);
    float agD = fract(sin(agC * 12.9898 + 4.1) * 43758.5453), agD2 = fract(sin(floor(vMapUv.x * 9.0) * 78.233) * 24634.6345);
    float agHemCut = uFlagAge * (0.012 + 0.03 * agD * agD + 0.05 * step(0.8, agD2) * agD);
    float agE = fract(sin(agR * 39.346 + 1.7) * 43758.5453);
    float agFlyCut = uFlagAge * (0.008 + 0.025 * agE * agE);
    if (vMapUv.y < agHemCut || vMapUv.x > 1.0 - agFlyCut) discard;
  }`;
// 風の向き（world.js の WIND_STATE から毎コマ写す）。突風の帯が風下へ隊を横切り、旗が順に翻る
const FLAG_W = { value: new THREE.Vector2(0.565, 0.825) };
// 本人の背の旗（色・ほのかな光）
// 11/5 自ら光る色を半ばに：染めた布は日の当たりで明暗が付く（強い光りで黄色い板・絵に見えた）。地の色も少し落ち着いた染めの色へ
const PLAYER_FLAG = { player_gold: [0xe2ac22, 0x2c1c03], player_shu: [0xc83c28, 0x26080a], player_shiro: [0xece6d8, 0x1e1c18] };
export const isPlayerFlag = (kind) => !!PLAYER_FLAG[kind];
function flagMaterial(kind, boost = 0, enemy = false, mon = null) {
  const key = (boost ? kind + '|' + boost : kind) + (enemy === 'ally' ? '|a' : enemy ? '|e' : '') + (mon && PLAYER_FLAG[kind] ? '|m' + mon : '');
  if (flagMatCache.has(key)) return flagMatCache.get(key);
  if (PLAYER_FLAG[kind]) {
    // 無地・つや消し。近景の布への交換も避け、しわ・破れ・点滅を付けない。金のほかは見た目の品（cosmetics.js）
    const [color, emissive] = PLAYER_FLAG[kind];
    // 11/5 common_1105i：無地でも麻の布目・染めのむら・縫った縁（plainFlagTexture。色は染め色のまま掛ける）
    // 11/8 critic60（十4・稲生）：本人の指物だけ紋の無い無地だった。家の紋の旗の絵に染め色を掛け、周りの味方と同じ紋を入れる
    const plain = plainFlagTexture();
    let map = plain;
    if (mon) { try { map = flagTexture(mon, false, false) || map; } catch (e) { /* 紋の絵が無ければ無地 */ } }
    const m = new THREE.MeshLambertMaterial({ color, emissive, map, side: THREE.DoubleSide, alphaTest: map === plain ? 0 : 0.5 });
    m.userData.nearFlag = true;
    flagMatCache.set(key, m);
    return m;
  }
  const m = S.simpleMaterials ? new THREE.MeshPhongMaterial({ map: flagTexture(kind, false, enemy), side: THREE.DoubleSide, shininess: 4, specular: 0x171717, alphaTest: 0.5 }) : new THREE.MeshStandardMaterial({ map: flagTexture(kind, false, enemy), side: THREE.DoubleSide, roughness: 0.95, alphaTest: 0.5 });
  // 薄暮の味方だけ紋の地色を残す。強めた材質も旗ごとに共有する。
  if (boost) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = boost; }
  // パソコンは、ほつれと乳の抜きを重ね描きの濃淡で柔らかく（携帯は今まで通り。草木と同じ決め）
  // 11/8 critic60 信貴山 17：画面の重ね描きは二枚（main.js の ms=2）なので、濃淡が二段の点描の網目になり、目の前の味方の指物・母衣が透けた幽霊に見えた。
  //   重ね描きの濃淡では抜かず、alphaTest の切り抜きだけにする（草木と同じ決め。world_vegetation.js の A2C_SAMPLES）
  // if (!MEM_TIGHT) m.alphaToCoverage = true;
  // 布のはためき：竿から離れるほど大きく波打つ。旗ごとに位相をずらす
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFlagT = FLAG_T;
    sh.uniforms.uFlagW = FLAG_W;
    sh.uniforms.uGust = GUST;
    sh.uniforms.uFlagStill = { value: 0 };
    if (S.flagMotion) sh.vertexShader = '#define NOBORI_FLAT ' + (typeof location !== 'undefined' && /[?&]noboriflat=0/.test(location.search) ? '0.0' : '1.0') + '\nuniform float uFlagT, uGust, uFlagStill;\nuniform vec2 uFlagW;\n#ifdef USE_INSTANCING\n#define FLAG_M (modelMatrix * instanceMatrix)\n#else\n#define FLAG_M modelMatrix\n#endif\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 fo = FLAG_M * vec4(0.0, 0.0, 0.0, 1.0);
      float ph = fo.x * 0.73 + fo.z * 0.41;
      // 旗ごとに拍子を少し変える（同じ拍子で揃って揺れないように）。人ごとの背丈（縦の縮尺）を種にする（歩いても変わらない）
      float hs = fract(length(FLAG_M[1].xyz) * 97.0);
      float fr = 5.2 * (0.8 + hs * 0.4);
      ph += hs * 6.28;
      // 突風の帯：風下へ野を渡り、通った所の旗が大きく翻る
      float gw = dot(fo.xz, uFlagW) * 0.05 - uFlagT * 1.2;
      float gu = uGust * (0.45 + 0.55 * smoothstep(-0.3, 0.9, sin(gw)));
      gu *= 1.0 - uFlagStill;
      float k = clamp(position.x / 0.36, 0.0, 1.0) * clamp((0.36 - position.y) / 0.72, 0.0, 1.0);
      // 11/17 K365（kaito「兵が白く透ける」・味方の幟の帯がねじれて広い・狭い・広いに見えた）：縦長の大きな幟（縦÷横 1.4 以上・大きさ 2 以上。騎馬の細い旗は吹流しなので外す）は横手で上を張った布。
      //   波の位相を高さで回さず、奥行きの揺れも横幅に合わせる（奥行きの縮尺 2.8 が横 2.0 より大きく、布が縦にねじれていた）。?noboriflat=0 で前
      float nbA = 1.0, nbY = 1.0;
      { float sxN = length(FLAG_M[0].xyz), nbK = NOBORI_FLAT * smoothstep(1.4, 1.9, length(FLAG_M[1].xyz) / max(sxN, 1e-4)) * smoothstep(1.9, 2.3, length(FLAG_M[2].xyz)); nbA = mix(1.0, 0.55 * sxN / max(length(FLAG_M[2].xyz), 1e-4), nbK); nbY = 1.0 - 0.85 * nbK; }
      transformed.z += (sin(position.x * 24.0 + position.y * 3.0 * nbY) * 0.05 * (1.0 - uFlagStill) + (sin(uFlagT * fr + position.x * 16.0 + position.y * 4.0 * nbY + ph) * 0.09 + sin(uFlagT * 2.3 + ph) * 0.04) * gu) * k * nbA;`)
      // 波打つ布の向き（法線）も同じ波から求める：光が波の山と谷で変わり、板でなく布に見える
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      {
        vec4 fo = FLAG_M * vec4(0.0, 0.0, 0.0, 1.0);
        float hs = fract(length(FLAG_M[1].xyz) * 97.0);
        float fr = 5.2 * (0.8 + hs * 0.4);
        float ph = fo.x * 0.73 + fo.z * 0.41 + hs * 6.28;
        float gw = dot(fo.xz, uFlagW) * 0.05 - uFlagT * 1.2;
        float gu = uGust * (0.45 + 0.55 * smoothstep(-0.3, 0.9, sin(gw)));
        gu *= 1.0 - uFlagStill;
        float kx = clamp(position.x / 0.36, 0.0, 1.0);
        float ky = clamp((0.36 - position.y) / 0.72, 0.0, 1.0);
        float nbA = 1.0, nbY = 1.0;
      { float sxN = length(FLAG_M[0].xyz), nbK = NOBORI_FLAT * smoothstep(1.4, 1.9, length(FLAG_M[1].xyz) / max(sxN, 1e-4)) * smoothstep(1.9, 2.3, length(FLAG_M[2].xyz)); nbA = mix(1.0, 0.55 * sxN / max(length(FLAG_M[2].xyz), 1e-4), nbK); nbY = 1.0 - 0.85 * nbK; }
        float fold = position.x * 24.0 + position.y * 3.0 * nbY;
        float ar = uFlagT * fr + position.x * 16.0 + position.y * 4.0 * nbY + ph;
        float zz = sin(fold) * 0.05 * (1.0 - uFlagStill) + (sin(ar) * 0.09 + sin(uFlagT * 2.3 + ph) * 0.04) * gu;
        float dzdx = ((cos(fold) * 1.2 * (1.0 - uFlagStill) + cos(ar) * 1.44 * gu) * kx + zz / 0.36) * ky * nbA;
        float dzdy = ((cos(fold) * 0.15 * (1.0 - uFlagStill) + cos(ar) * 0.36 * gu) * kx * ky * nbY - zz * kx / 0.72) * nbA;
        if (uFlagStill < 0.5) objectNormal = normalize(vec3(-dzdx, -dzdy, 1.0));
      }`);
    flagMoonlight(sh);
    // 一本ごとの褪せ・汚れの差（背丈を種にするので歩いても変わらない）と、裏は染めが透けて暗く灰がかる。
    // 襞の深さ：形に焼いた奥行きから布全体の孕み（units_model.js の旗の形と同じ式）を引き、置き幟（幅 0.75）と同じ割合にする。
    sh.vertexShader = 'varying float vFold;\nvarying vec3 vFlagTint;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFold = (position.z - 0.022 * sin(uv.x * 2.8274) * (1.0 - uv.y * 0.7)) * 2.0833;
      {
        #ifdef USE_INSTANCING
        float tH = fract(length((modelMatrix * instanceMatrix)[1].xyz) * 97.0);
        #else
        float tH = fract(length(modelMatrix[1].xyz) * 97.0);
        #endif
        float tH2 = fract(tH * 31.7 + 0.37);
        vFlagTint = (0.87 + tH2 * 0.15) * mix(vec3(1.0), vec3(1.02, 0.99, 0.9), fract(tH * 7.3));
      }`);
    // 襞の谷の陰（置き幟と同じ作り）。止まった布でも光の当たり方だけでなく色の濃淡で襞を見せ、板に見せない。
    // 11/8 kaito「遠くの敵が黒い塊で、近づくと急に兵になる」：旗の絵の縮めた段（mip）では抜きの所と平均されて濃さが 0.5 を割り、
    //   alphaTest で旗が丸ごと消えていた（50m より先の指物が無く、近づくと急に赤い旗が現れた）。縮めた段ほど濃さを持ち上げて形を残す
    sh.uniforms.uFlagGrime = UNIT_GRIME; sh.uniforms.uFlagWet = UNIT_WET; sh.uniforms.uFlagWetK = FLAG_WET_K; sh.uniforms.uFlagNight = UNIT_NIGHT; sh.uniforms.uFlagNightK = FLAG_NIGHT_K; sh.uniforms.uFlagAge = FLAG_AGE;
    sh.fragmentShader = 'varying float vFold;\nvarying vec3 vFlagTint;\nuniform float uFlagGrime, uFlagWet, uFlagWetK, uFlagNight, uFlagNightK, uFlagAge;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec2 fTs = vec2(textureSize(map, 0)), fdx = dFdx(vMapUv * fTs), fdy = dFdy(vMapUv * fTs);
        diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(max(dot(fdx, fdx), dot(fdy, fdy)), 1e-8))) * 0.25;
      }
      diffuseColor.rgb *= ${FLAG_H1 ? 'mix(vec3(1.0), vFlagTint, 0.5) * clamp(1.0 + (gl_FrontFacing ? vFold : -vFold) * 2.4, 0.8, 1.08)' : 'vFlagTint * clamp(1.0 + (gl_FrontFacing ? vFold : -vFold) * 3.4, 0.62, 1.08)'};
      if (!gl_FrontFacing) diffuseColor.rgb *= ${FLAG_H1 ? 'vec3(0.93, 0.92, 0.9)' : 'vec3(0.82, 0.8, 0.77)'};
      // 11/16 K341④（kaito「イラスト調」）：背旗の白地が晒したての白で強く、紙に描いた絵に見えた。手本の陣で使い込んだ絹・麻の指物は
      //   白地が生成りへ黄ばみ、裾ほど土埃と泥で煤け、ところどころに雨じみ。白い所ほど強く（紋の黒・地の色は大きく変えない）。戦が進むほど裾が汚れる
      {
        float wF = smoothstep(0.55, 0.85, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)));
        float sdF = fract(vFlagTint.r * 13.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 0.84, 0.7), wF * (0.45 + 0.35 * sdF));
        float hemF = smoothstep(0.32, 0.0, vMapUv.y) * (0.35 + 0.65 * uFlagGrime) + smoothstep(0.035, 0.0, min(vMapUv.x, 1.0 - vMapUv.x)) * 0.35;
        float stF = smoothstep(0.62, 0.95, (sin(vMapUv.x * 17.0 + vMapUv.y * 5.0 + sdF * 6.0) * sin(vMapUv.y * 23.0 - vMapUv.x * 3.0) * 0.5 + 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.25, 0.18), clamp(hemF * 0.38 + stF * 0.12 * wF, 0.0, 0.5));
        // 11/19 K365 クラウド34：雨に濡れた絹・麻は水を吸って色が深く沈む（乾いた日の明るい黄・白のままだと雨の中で浮いた）。
        //   染めの色は濃く、白地は灰に。上の縁（竿の側）から先に濡れ、裾は泥水で濃い。形・数・光は増やさない。?flagwet=0 で前
        //   敵味方を分ける旗の赤い縁（赤みの強い所）は沈めない（司令塔 11/19）
        float wetF = uFlagWet * uFlagWetK * (1.0 - smoothstep(0.18, 0.4, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)));
        diffuseColor.rgb *= 1.0 - wetF * (0.2 + 0.08 * wF + 0.06 * smoothstep(0.4, 0.0, vMapUv.y));
        diffuseColor.rgb = max(mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 1.0 + wetF * 0.2), 0.0);
        // 11/19 K365 クラウド34：夜の白い布は月の光で青灰に沈む（信貴山・本能寺：白い幟が闇の中で昼の白さのまま光って浮いた）。
        //   白い所だけ。赤い縁と紋の黒・地の色はそのまま。篝火の照りは光の側で足されるので火の近くは明るいまま
        float flagNightL = 0.0;
        #ifdef USE_FOG
          flagNightL = 1.0 - smoothstep(0.1, 0.3, dot(fogColor, vec3(0.3, 0.59, 0.11)));   // 霧の式（world_weather.js）と同じ夜の見分け
        #endif
        float nightW = max(smoothstep(0.4, 0.85, uFlagNight), flagNightL) * uFlagNightK * wF * (1.0 - smoothstep(0.18, 0.4, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.64, 0.72), nightW);
      }
      ${FLAG_AGE_GLSL}
      ${FLAG_H1 ? `{
        // 染めの彩りを戻す：色のある所（藍・紅・朱・黄）だけ彩度と明るさを少し上げる。白地・墨の黒・褪せた灰はほぼそのまま
        float dyL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float dyC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float dyK = smoothstep(0.03, 0.15, dyC);
        diffuseColor.rgb = max(mix(vec3(dyL), diffuseColor.rgb, 1.0 + 0.18 * dyK), 0.0) * (1.0 + 0.3 * dyK);
      }` : ''}`);
    // 日を背にした旗は、布を透かして明るむ（紙の板に見せない）
    // 11/14 クラウドし（K293・司令塔「赤備えの背の指物が黒い小旗」）：携帯（simpleMaterials・Phong）はこの透けを入れる前に戻っていたので、
    //   日を背にした側から見る指物（寄せて来る赤備えを正面から見る時）が日の当たらない面だけになり黒い板に見えた。携帯にも入れ、染めの絹らしく少し強く
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        { float bt = max(0.0, dot(-normal, directionalLights[0].direction)); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * bt * 0.8 * RECIPROCAL_PI; }
      #endif
      // 11/18 クラウド k365-cloud-38（姉川の寄りの写真：足軽の背の指物が曇りの影で黒灰の板。同じ布の置き幟は空の回り光を 1.6 倍にして家の色が残る）：
      //   指物も薄い絹・麻なので、空の回り光を布の両面から受けて少し明るむ（幟より控えめ。白く透けて見えない程度）
      reflectedLight.indirectDiffuse *= ${typeof location !== 'undefined' && /[?&]sashilift=0/.test(location.search) ? '1.0' : FLAG_H1 ? '1.6' : '1.35'};`);
    // 11/18 クラウド k365-cloud-38（司令塔・cloud-50 の撮り直し：三方ヶ原でカメラと本人の間に入った敵の指物が画面いっぱいに被さり前が見えない）：
    //   旗の付け根がカメラから本人より近く（一歩半より手前）、画面の真ん中寄りで六 m の内にある間は、布ごと画面の外へ逃がす。二 m の内は真ん中でなくても逃がす。
    //   本人の指物（本人と同じ遠さ）と、本人より向こうの兵の指物はそのまま描く。透かさないので点の砂嵐も出ない。
    sh.uniforms.uFlagFocus = FLAG_FOCUS;
    sh.vertexShader = 'uniform vec3 uFlagFocus;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {
        #ifdef USE_INSTANCING
        vec4 nfR = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
        vec4 nfR = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        vec4 nfV = viewMatrix * nfR;
        float nfD = length(nfR.xz - cameraPosition.xz), nfP = length(uFlagFocus.xz - cameraPosition.xz);
        vec2 nfS = abs(nfV.xy * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / max(0.1, -nfV.z));
        bool nfMid = nfS.x < 0.75 && nfS.y < 1.1;
        if (${typeof location !== 'undefined' && /[?&]nearflag=0/.test(location.search) ? 'false' : 'true'} && -nfV.z > 0.0 && nfD < nfP - 1.5 && (nfD < 2.0 || nfMid && nfD < 6.0)) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
      }`);
    if (S.simpleMaterials) return;
    // 麻の経糸・緯糸。遠い旗では画素幅に合わせて消し、ちらつく縞を残さない。
    // 全ての指物が同じ材質を使い、画像や描く回数は増やさない。
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec2 flagThread = vMapUv * vec2(210.0, 320.0);
      vec2 threadFade = vec2(1.0) - smoothstep(vec2(0.15), vec2(0.5), fwidth(flagThread));
      float threadH = dot(sin(flagThread * 6.283185) * threadFade, vec2(0.00012));
      vec3 threadDx = dFdx(-vViewPosition), threadDy = dFdy(-vViewPosition);
      vec3 threadR1 = cross(threadDy, normal), threadR2 = cross(normal, threadDx);
      float threadDet = dot(threadDx, threadR1) * faceDirection;
      normal = normalize(abs(threadDet) * normal - sign(threadDet)
        * (dFdx(threadH) * threadR1 + dFdy(threadH) * threadR2));`);
  };
  // 11/28 K564（クラウド k365-cloud-03・手取川 u12）：遠い指物は家に関わらず一つの束で描く（flagArrLayer）。強めた材質・後で書き換えた材質は外す
  if (!FLAG_OBC) FLAG_OBC = m.onBeforeCompile;   // 12/13 F20：はためきの描き方（旗ごとに同じ式・模様の値だけ違う）の見本用
  if (!boost) m.userData.flagArr = { map: m.map };
  flagMatCache.set(key, m);
  return m;
}

// 11/28 K564（クラウド k365-cloud-03・手取川 u12 の描く回数の揺れ）：指物の束は家の旗の材質ごとに一回ずつ描き、近くに映る家の数だけ 11〜15 回増えた。
//   4m より先の指物は、旗の絵を半分の大きさ（128×256）で一枚の重ね絵（DataArrayTexture）に写し、家に関わらず一つの材質の束で描く（層の番号を一人ずつ持つ）。
//   4m より先では元の絵（256×512）も縮めた段を読むので見た目は同じ。はためき・染め・汚れ・赤い縁・夜・濡れの式は元の材質の物をそのまま使う。
//   近くの指物・本人の旗・強めた旗・後で書き換えた旗は今まで通り。?autoplay=x_noflagarr で前の通り
const FA = { tex: null, data: null, cap: 0, n: 0, layer: new Map(), ver: new Map(), U: { value: null }, mats: new Map(), keyOf: new WeakMap(), cv: null, cx: null, w: [{ frame: -1, work: 0 }, { frame: -1, work: 0 }, { frame: -1, work: 0 }] };
// 12/24 F84（K564・?f84leak=1 の時だけ呼ばれる）：鍵ごとの派生の材質の控え（FA.mats）は、元の材質（戦ごとの布など）とその onBeforeCompile を閉じ込めたまま次の戦の後まで残り、
//   描く頁の iPhone で森部・金ヶ崎などが題へ戻った後も前の戦（Battle）ごと残った（ヒープの写しの道：FA.mats → 材質 → onBeforeCompile の包み → b_moribe.js の布のはためき → rt）。
//   戦を出たら空にする（次の戦で作り直す・描き方は鍵が同じなので組み直さない）
onF84Exit(() => { FA.mats.clear(); });
const FA_W = 128, FA_H = 256, FA_SZ = FA_W * FA_H * 4;
function faGrow() {
  const cap = FA.cap ? FA.cap * 2 : 16, data = new Uint8Array(cap * FA_SZ);
  if (FA.data) data.set(FA.data);
  const t = new THREE.DataArrayTexture(data, FA_W, FA_H, cap);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  if (FA.tex) FA.tex.dispose();
  FA.tex = t; FA.data = data; FA.cap = cap; FA.U.value = t;
}
// 旗の絵（canvas）を層へ写す（上下を返す：DataArrayTexture は flipY を使えない）。一コマに二枚まで
function faCopy(src, i) {
  const im = flagCanvasLater(src);   // 12/12 t08：放した布は裏で描き直し、描き上がるまで元の束で描く（textures.js）。K727：canvas を放した旗は描き直した物を受け取る（旗でない絵は image のまま）
  if (!im || !(im.width > 0) || typeof im.getContext !== 'function' && !(typeof globalThis.ImageBitmap !== 'undefined' && im instanceof globalThis.ImageBitmap)) return false;
  if (!FA.cv) { FA.cv = document.createElement('canvas'); FA.cv.width = FA_W; FA.cv.height = FA_H; FA.cx = FA.cv.getContext('2d', { willReadFrequently: true }); }
  FA.cx.clearRect(0, 0, FA_W, FA_H); FA.cx.drawImage(im, 0, 0, FA_W, FA_H);
  const px = FA.cx.getImageData(0, 0, FA_W, FA_H).data, row = FA_W * 4, base = i * FA_SZ;
  for (let y = 0; y < FA_H; y++) FA.data.set(px.subarray(y * row, (y + 1) * row), base + (FA_H - 1 - y) * row);
  FA.ver.set(src, src.version); FA.tex.needsUpdate = true;
  flagCopied(src);   // K727：写し終えた旗の canvas は放してよい（textures.js）
  return true;
}
// その材質の旗の層の番号（束へ入れてよくなければ -1）
export function flagArrLayer(m, frame, ch = 0) {
  // 12/12 K365（kaito2 毎時・重さ）：川に濡れた段の旗の材質（water_body.js waterMaterial の写し）は、写す時に userData が JSON で写り flagArr.map が別物になって
  //   いつも外れ、水のある戦（長島ほか）で濡れた指物が家×濡れの段ごとに一つずつ描かれていた（長島 206秒 iPhone 高で十回）。写しは元の材質の flagArr で見る。
  //   束の材質は濡れの段ごとに分ける（flagArrayMaterial・濡れの暗さは同じ）。?apx nowetflagarr で前の通り
  const ws = m.userData.waterLevel && !(typeof window !== 'undefined' && window.__apx?.nowetflagarr) ? m.userData.waterSource : null;
  const fa = ws ? ws.userData?.flagArr : m.userData.flagArr;
  // 版（version）は描き方の選び直しで上がるので見ない。絵・色・透けが作った時のままの旗だけ（戦が書き換えた旗は元の束）。
  //   描き方の手（火の照り・夜など後から包まれる）は、束の材質を描き方の鍵ごとに分けて同じ物を使う（flagArrayMaterial）
  //   置き幟の束（ch=1）は色と自ら光る色を一本ずつ持つので、色の違いは見ない
  if (!fa || m.map !== fa.map || m.transparent || m.opacity < 1 || !m.map || !ch && (m.color.r !== 1 || m.color.g !== 1 || m.color.b !== 1
    || m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) || m.emissiveMap && m.emissiveMap !== fa.map
    || typeof window !== 'undefined' && window.__apx?.noflagarr) return -1;
  // 12/07 K809c1：置き幟の束（props.js nbPut・ch=1）も同じ重ね絵を使う。一コマに写す枚数は指物と別に数える（違う数え方のコマの番号で互いに数えを消さない）
  return flagTexLayer(m.map, frame, ch ? 1 : 0);
}
// 12/12 クラウド持ち主 小田原 t12（重さ）：旗の絵そのものから層の番号を返す（材質の確かめは呼ぶ側）。全軍の束（army_batch.js）の指物だけの形が家ごとに別の束で描かれていたのを一つにする。
//   一コマに写す枚数は ch ごとに数える（0＝指物・1＝置き幟・2＝全軍の束）
export function flagTexLayer(src, frame, ch = 0) {
  const W = FA.w[ch] || FA.w[0];
  if (W.frame !== frame) { W.frame = frame; W.work = 0; }
  let i = FA.layer.get(src);
  if (i === undefined) {
    if (W.work >= 2) return -1;
    if (FA.n >= FA.cap) faGrow();
    W.work++;
    if (!faCopy(src, FA.n)) return -1;
    i = FA.n++; FA.layer.set(src, i);
  } else if (FA.ver.get(src) !== src.version) {
    // 布の仕上げ（にじみ・汚し）を後で描き足した絵は写し直す。間に合わないコマは元の束で描く
    if (W.work >= 2) return -1;
    W.work++; if (!faCopy(src, i)) return -1;
  }
  return i;
}
// 12/07 K809c1：重ね絵の uniform（置き幟の束の材質が読む。戦ごとに作り直しても同じ入れ物）
export const flagArrUniform = () => FA.U;
// 束の材質：元の旗の材質の写しに、絵を重ね絵から読む手を足す（同じ式・同じ光）。描き方の鍵（customProgramCacheKey）ごとに一つ
// 12/13 F20（?f20comp・battle_programs.js）：火の照りを足す前の指物の材質のはためきの処理。後から湧いた隊の指物は、照りが足される前に重ね絵の束（flag-array）へ入り、
//   その描き方が戦の中で組まれていた（e09 130〜150秒 142〜175ms）。支度で同じ鍵の写しを組むために返す（材質は作らない）
let FLAG_OBC = null;
export function flagObc() { return FLAG_OBC; }
export function flagArrayMaterial(src) {
  let k = FA.keyOf.get(src);
  if (k === undefined || k.f !== src.onBeforeCompile) { k = { f: src.onBeforeCompile, key: src.customProgramCacheKey() + '|' + src.type + '|' + src.side + '|' + src.alphaTest + (src.userData.waterLevel ? '|w' + src.userData.waterLevel : '') }; FA.keyOf.set(src, k); }
  const have = FA.mats.get(k.key);
  if (have) return have;
  const m = src.clone(), ob = src.onBeforeCompile, ck = k.key;
  m.userData = {};
  m.onBeforeCompile = (sh, r) => {
    ob.call(src, sh, r);
    sh.uniforms.uFlagArr = FA.U;
    sh.vertexShader = 'attribute float flagL;\nvarying float vFlagL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFlagL = flagL;');
    sh.fragmentShader = 'uniform sampler2DArray uFlagArr;\nvarying float vFlagL;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture(uFlagArr, vec3(vMapUv, vFlagL));\n diffuseColor *= sampledDiffuseColor;')
      .split('textureSize(map, 0)').join('ivec2(256, 512)');   // 元の絵の大きさ（textures.js flagTexture の W・H）で縮めた段の濃さの持ち上げを同じに
  };
  const pk = ck.replace(/\|w\d+$/, '');   // 濡れの段は uWet の値だけの違い。描き方（program）は乾いた束と同じ鍵で使い回す（戦の途中で組まない）
  m.customProgramCacheKey = () => 'flag-array-1|' + pk;
  FA.mats.set(ck, m);
  return m;
}
// 束の形：元の形の属性を共有し、層の番号（一人ずつ）だけを足す（元の形に足すと、鏡写しの束と番号が混ざる）
export function flagArrGeo(e, old, geo) {
  const g = new THREE.BufferGeometry();
  if (geo.index) g.setIndex(geo.index);
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox;
  const a = new THREE.InstancedBufferAttribute(new Float32Array(e.cap), 1);
  a.setUsage(THREE.DynamicDrawUsage);
  if (old?.flA) a.array.set(old.flA.array.subarray(0, Math.min(old.n, e.cap)));
  g.setAttribute('flagL', a);
  e.im.geometry = g; e.flA = a;
}
export function flagArrReset() { if (FA.tex) FA.tex.dispose(); FA.tex = null; FA.data = null; FA.cap = 0; FA.n = 0; FA.layer.clear(); FA.ver.clear(); FA.U.value = null; }

// 組番号を布へ後付けせず、家紋・念仏など元の旗印をそのまま使う。
// 組の見分けは号令の札に任せ、旗の材質を全員で使い回す。
function numberedFlag(kind) {
  return flagMaterial(kind);
}

// 馬印：金扇・紺地朱日の丸扇・逆さ瓢箪・三階笠・金のつり笠・金の分銅・日輪・三つ団子・白吹貫・金幣・竹に金短冊。結合した形を種類ごとに使い回す。
function umaGeometry(kind) {
  const k = 'uma' + kind;
  if (geoCache.has(k)) return geoCache.get(k);
  const gold = 0xd4ab4e, parts = [];
  // 三つ団子は上の球まで竿を通す。下端は据え台と背負う位置に共通の高さを保つ。
  // 竿の長さと先端の出は構造の復元。部品を増やさず、結合済みの形を使い回す。
  const poleBottom = .9, poleTop = kind === 'dango' ? 4.6 : kind === 'sennari' ? 3.95 : 3.3;
  parts.push(paint(at(new THREE.CylinderGeometry(0.02, 0.022, poleTop - poleBottom, 5), 0, (poleBottom + poleTop) / 2, 0), kind === 'ii_haetori' ? 0xa52b1c : 0x2a1c10));
  if (kind === 'ii_haetori') {
    // 彦根城博物館の井伊家伝来の写し。金箔の蠅取形・朱の絹垂れと朱塗竿を近似。
    // 本体高九九・五、下径四七・七センチ。垂れの寸法と曲面は復元案。
    // 材質付きの部品を一つに結合し、既存の保存先で使い回す。毎コマ作らない。
    parts.push(paint(at(new THREE.CylinderGeometry(.075, .2385, .995, 12), 0, 3.45, 0), gold));
    parts.push(paint(at(new THREE.TorusGeometry(.2385, .018, 4, 12), 0, 2.9525, 0, Math.PI / 2), gold));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      parts.push(paint(at(new THREE.BoxGeometry(.075, .65, .008), Math.sin(a) * .2385, 2.63, Math.cos(a) * .2385, 0, a), 0xa52b1c));
    }
  } else if (kind === 'sakakibara_kikyo') {
    // 東博の金箔押桔梗形馬印。高さ六十二・幅六十センチを目安に下に開く筒を略復元。
    const bell = new THREE.CylinderGeometry(.075, .3, .62, 20, 3, true);
    const p = bell.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (.31 - p.getY(i)) / .62, a = Math.atan2(p.getX(i), p.getZ(i));
      const f = 1 + .12 * t * Math.cos(a * 5);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) - .04 * t * Math.cos(a * 5), p.getZ(i) * f);
    }
    bell.computeVertexNormals();
    // 内面も同じ金の材質。既存の形の保存先へ結合し、毎コマ作らない。
    const inner = bell.clone(), ix = inner.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
    inner.computeVertexNormals();
    parts.push(paint(at(bell, 0, 3.25, 0), gold), paint(at(inner, 0, 3.25, 0), gold));
  } else if (kind === 'date_torige') {
    // 『御馬印』の黒鳥毛二段笠。寸法・毛の輪郭は復元案。結合済みの形と材質を共用する。
    for (const [y, r] of [[2.88, .55], [3.35, .43]]) {
      parts.push(paint(at(new THREE.ConeGeometry(r, .25, 12), 0, y, 0), 0x181818));
      parts.push(paint(at(new THREE.CylinderGeometry(r, r * .94, .12, 12), 0, y - .16, 0), 0x181818));
    }
    // 12/05 F20（1.11・伊達 e10 道明寺 110m の写真で「竿の先に浮く黒い円盤」に見えた）：笠の縁から下へ垂れる鳥毛の房を足し、
    //   平たい円盤でなく毛の笠に見せる（形は一度だけ結合・数は笠ひとつ 22／18 本）。?f20kasa=0 で前の形
    if (typeof location === 'undefined' || !/[?&]f20kasa=0\b/.test(location.search)) {
      for (const [y, r, n] of [[2.88, .55, 22], [3.35, .43, 18]]) for (let i = 0; i < n; i++) {
        const a = (i + (y > 3 ? .5 : 0)) / n * Math.PI * 2, tilt = .5 + ((i * 7) % 5) * .06, len = .26 + ((i * 3) % 4) * .03;
        const f = new THREE.ConeGeometry(.05, len, 4); f.translate(0, len / 2, 0); f.rotateZ(-(Math.PI / 2 + tilt));
        parts.push(paint(at(f, Math.cos(a) * r * .9, y - .2, -Math.sin(a) * r * .9, 0, a), 0x26221d));
      }
    }
    const tuft = new THREE.SphereGeometry(.16, 8, 6); tuft.scale(1, 2.3, 1);
    parts.push(paint(at(tuft, 0, 3.77, 0), 0x181818));
    parts.push(paint(at(new THREE.CylinderGeometry(.02, .02, .65, 5), 0, 3.52, 0), 0x2a1c10));
  } else if (kind === 'fan') {
    // 開いた扇：要（かなめ）を下にした半円。裏からも見えるよう両面に
    for (const ry of [0, Math.PI]) parts.push(paint(at(new THREE.CircleGeometry(0.7, 18, Math.PI * 0.12, Math.PI * 0.76), 0, 3.05, 0, 0, ry), gold));
    for (const ry of [0, Math.PI]) parts.push(paint(at(new THREE.CircleGeometry(0.17, 14), 0, 3.5, ry ? -0.01 : 0.01, 0, ry), 0xb8231a));
    for (let k = 0; k < 7; k++) { const a = Math.PI * 0.12 + (k / 6) * Math.PI * 0.76; parts.push(paint(at(new THREE.BoxGeometry(0.015, 0.7, 0.03), Math.cos(a) * 0.35, 3.05 + Math.sin(a) * 0.35, 0, 0, 0, a - Math.PI / 2), 0x6a4a1a)); }
  } else if (kind === 'konOgi') {
    // 上杉謙信の「紺地朱日の丸扇」の馬標（上杉家伝来。絹地を紺に染め朱で日の丸、骨は竹）。寸法は復元案。
    //   金扇（家康）と遠目で分かれるよう、地を紺・日の丸を大きく。両面に貼り、骨は竹の色で七本
    for (const ry of [0, Math.PI]) parts.push(paint(at(new THREE.CircleGeometry(0.78, 18, Math.PI * 0.12, Math.PI * 0.76), 0, 3.0, 0, 0, ry), 0x1d2748));
    for (const ry of [0, Math.PI]) parts.push(paint(at(new THREE.CircleGeometry(0.24, 16), 0, 3.47, ry ? -0.01 : 0.01, 0, ry), 0xb8231a));
    for (let k = 0; k < 7; k++) { const a = Math.PI * 0.12 + (k / 6) * Math.PI * 0.76; parts.push(paint(at(new THREE.BoxGeometry(0.015, 0.78, 0.03), Math.cos(a) * 0.39, 3.0 + Math.sin(a) * 0.39, 0, 0, 0, a - Math.PI / 2), 0x8a7a4a)); }
  } else if (kind === 'whiteFukinuki') {
    // 白布の筒と下端の裂。上下を塞がず、内側は使う側の両面材質で描く。
    // 寸法と裂の本数は復元。形は一度だけ結合し、毎コマの布や形の作り直しはしない。
    const white = 0xe4dfd1;
    parts.push(paint(at(new THREE.CylinderGeometry(.02, .02, .9, 5), 0, 3.7, 0), 0x2a1c10));
    parts.push(paint(at(new THREE.TorusGeometry(.28, .018, 4, 16), 0, 4.12, 0, Math.PI / 2), white));
    parts.push(paint(at(new THREE.CylinderGeometry(.28, .3, .9, 16, 1, true), 0, 3.65, 0), white));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      parts.push(paint(at(new THREE.BoxGeometry(.15, .5, .015),
        Math.sin(a) * .3, 2.95, Math.cos(a) * .3, 0, a), white));
    }
  } else if (kind === 'gohei') {
    // 金幣。『旗馬印画図』の「柴田修理」の絵：竿の頭に「金」と書いた五角の金の駒、その下から金の紙垂が房のように広がって垂れる。
    //   紙垂は三段の輪に重ね、下ほど広げる（寸法は絵の割合からの復元案）
    const koma = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 5); koma.rotateX(Math.PI / 2); koma.scale(1, 1.15, 1);
    parts.push(paint(at(koma, 0, 3.86, 0), gold));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const a = (i + r * 0.5) / 9 * Math.PI * 2, rad = 0.12 + r * 0.14;
      parts.push(paint(at(new THREE.BoxGeometry(0.17, 0.42, 0.012), Math.sin(a) * rad, 3.6 - r * 0.28, Math.cos(a) * rad, -0.18 - r * 0.08, a), gold));
    }
  } else if (kind === 'bamboo_tanzaku') {
    // 丹羽長秀の伝承の馬印。枝ぶりと六枚の短冊は復元案。
    // 竿・枝・短冊を一つへ結合し、毎コマの揺れや個別の材質を増やさない。
    const bamboo = 0x777344;
    parts.push(paint(at(new THREE.CylinderGeometry(.018, .022, .75, 5), 0, 3.55, 0), bamboo));
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
      const y = 3.2 + i * .25, span = .55 - i * .1;
      parts.push(paint(at(new THREE.CylinderGeometry(.009, .012, span, 4),
        sd * span * .43, y, 0, 0, 0, -sd * 1.05), bamboo));
      parts.push(paint(at(new THREE.BoxGeometry(.075, .32, .006),
        sd * span * .86, y + span * .25 - .16, 0, 0, sd * .18, sd * .08), gold));
      // 竹の細い葉を枝の途中に添える。寸法・向きは実測ではない。
      const leaf = new THREE.ConeGeometry(.025, .19, 3);
      leaf.scale(1, 1, .25);
      parts.push(paint(at(leaf, sd * span * .5, y + .08, .015, 0, 0, -sd * .8), bamboo));
    }
  } else if (kind === 'dango') {
    // 金の三つ団子。『旗馬印画図』（1800 年頃・BYU 蔵・Commons）の「滝川左近」の絵は、竿に平たい金の円盤を三つ縦に重ねる。
    //   正面からは円盤、横からも消えないよう前後に潰した球にする
    for (let i = 0; i < 3; i++) { const d = new THREE.SphereGeometry(0.27, 14, 8); d.scale(1, 1, 0.38); parts.push(paint(at(d, 0, 3.25 + i * .55, 0), gold)); }
  } else if (kind === 'sennari') {
    // 古橋懐古館の伝秀吉馬印。小瓢箪が群れる輪郭を十二個で省略する復元案。
    // 球と紐は一度だけ結合し、共有する。毎コマの形や材質は増やさない。
    const lower = new THREE.SphereGeometry(.075, 6, 4), upper = new THREE.SphereGeometry(.047, 6, 4);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + row * .5, r = .18 + row * .065;
      const x = Math.sin(a) * r, z = Math.cos(a) * r, y = 3.6 - row * .24;
      parts.push(paint(at(lower.clone(), x, y, z), gold), paint(at(upper.clone(), x, y + .1, z), gold));
      parts.push(paint(at(new THREE.CylinderGeometry(.008, .008, .18, 4), x, y + .23, z), 0x752b21));
      parts.push(paint(at(new THREE.CylinderGeometry(.009, .009, r, 4).rotateZ(Math.PI / 2).rotateY(a + Math.PI / 2), x / 2, y + .32, z / 2), 0x752b21));
    }
    lower.dispose(); upper.dispose();
  } else if (kind === 'gourd') {
    // 秀吉の小馬印「金の逆さ瓢箪に金の切裂」（Wikipedia「馬印」）。大きい実を上、小さい実を下にし、口の下から金の切裂を垂らす。
    //   持ち手の頭幅ほどの実にする。倒れた時も人の胴より大きい金の球に見せない。
    const agedGold = 0xa8853d;
    parts.push(paint(at(new THREE.SphereGeometry(0.19, 12, 8), 0, 3.5, 0), agedGold));
    parts.push(paint(at(new THREE.SphereGeometry(0.12, 12, 8), 0, 3.23, 0), agedGold));
    parts.push(paint(at(new THREE.CylinderGeometry(0.045, 0.025, 0.1, 8), 0, 3.08, 0), agedGold));
    // 『旗馬印画図』の秀吉の小馬印：口の下に紐で結んだ金の切裂の暖簾（横に広く、裾が切れて波打つ）。五枚の布で
    for (let i = 0; i < 5; i++) parts.push(paint(at(new THREE.BoxGeometry(0.085, 0.3 + (i % 2) * 0.04, 0.008), (i - 2) * 0.085, 2.86 - (i % 2) * 0.02, Math.abs(i - 2) * -0.015), gold));
    parts.push(paint(at(new THREE.BoxGeometry(0.44, 0.025, 0.02), 0, 3.02, 0), agedGold));
  } else if (kind === 'sangaigasa') {
    // 佐々成政の馬印「三階笠」：浅い菅笠を三つ縦に重ねて竿を通す。色は『旗馬印画図』（1800 年頃・ブリガムヤング大学蔵・Wikimedia Commons の写し・パブリックドメイン）の「カキ」＝柿色の笠に黒い竿
    //   （Wikipedia「佐々成政」は逸話で「金の三階菅笠」とするが、絵のある画図に従う）。寸法は絵の割合から
    const kaki = 0x9c5a34;
    for (let i = 0; i < 3; i++) parts.push(paint(at(new THREE.ConeGeometry(0.4, 0.13, 14), 0, 2.95 + i * 0.32, 0), kaki));
  } else if (kind === 'fundo') {
    // 筒井順慶の馬印「金の分銅」（『旗馬印画図』1800 年頃・BYU 蔵・Commons の「筒井順慶」の絵）：丸い金の板の両脇を半円にえぐった分銅形
    // 外の円の弧と、左右の縁を中心にした小さな円の弧（内へえぐる側）を交互につなぐ
    const R = 0.36, n = 0.17, al = Math.acos(1 - n * n / (2 * R * R)), b0 = Math.atan2(n * Math.sqrt(1 - (n / (2 * R)) ** 2), n * n / (2 * R)), pts = [];
    const arc = (cx, r, a0, a1) => { for (let k = 0; k <= 10; k++) { const a = a0 + (a1 - a0) * k / 10; pts.push(new THREE.Vector2(cx + Math.cos(a) * r, Math.sin(a) * r)); } };
    arc(0, R, al, Math.PI - al); arc(-R, n, b0, -b0); arc(0, R, Math.PI + al, 2 * Math.PI - al); arc(R, n, Math.PI + b0, Math.PI - b0);
    const fd = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.04, bevelEnabled: false }); fd.translate(0, 0, -0.02);
    parts.push(paint(at(fd, 0, 3.6, 0), gold));
  } else if (kind === 'kinKarakasa') {
    // 11/21 K586 織田信長の馬印「金塗りの唐傘」（ja.wikipedia「馬印」有名な武将の馬印・旗印）：竿の頭に開いた金の唐傘。浅い笠と十二本の骨。寸法は復元案
    parts.push(paint(at(new THREE.ConeGeometry(0.62, 0.3, 16, 1, true), 0, 3.42, 0), gold));
    parts.push(paint(at(new THREE.ConeGeometry(0.6, 0.28, 16, 1, true).scale(-1, 1, 1), 0, 3.41, 0), 0x9a7a2e));   // 笠の裏（面を内へ返す。下から見ると骨の入った裏が見える）
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; parts.push(paint(at(new THREE.BoxGeometry(0.012, 0.012, 0.6), Math.sin(a) * 0.3, 3.36, Math.cos(a) * 0.3, -0.45, a), 0x6a4a1a)); }
    parts.push(paint(at(new THREE.SphereGeometry(0.05, 8, 6), 0, 3.6, 0), gold));
    parts.push(paint(at(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), 0, 3.42, 0), 0x2a1c10));
  } else if (kind === 'ishidaUchiwa') {
    // 11/21 K586 石田三成の馬印「金の吹貫に九曜紋の金団扇」（ja.wikipedia「馬印」）：上に九曜の金の団扇、下に金の吹貫の筒と裂。寸法は復元案
    parts.push(paint(at(new THREE.CylinderGeometry(.02, .02, .7, 5), 0, 3.65, 0), 0x2a1c10));
    for (const ry of [0, Math.PI]) parts.push(paint(at(new THREE.CircleGeometry(0.36, 18), 0, 4.15, ry ? -0.012 : 0.012, 0, ry), gold));
    for (const ry of [0, Math.PI]) for (let i = 0; i < 9; i++) { const r = i ? 0.21 : 0, a = i * Math.PI / 4; parts.push(paint(at(new THREE.CircleGeometry(i ? 0.065 : 0.1, 10), Math.sin(a) * r, 4.15 + Math.cos(a) * r, ry ? -0.016 : 0.016, 0, ry), 0x2a2420)); }
    parts.push(paint(at(new THREE.CylinderGeometry(.22, .24, .7, 14, 1, true), 0, 3.4, 0), gold));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; parts.push(paint(at(new THREE.BoxGeometry(.07, .5, .008), Math.sin(a) * .23, 2.8, Math.cos(a) * .23, 0, a), gold)); }
  } else if (kind === 'tsurigasa') {
    // 河尻秀隆の馬印「金のつり笠」（Wikipedia「河尻秀隆」・『旗馬印画図』の絵）：竿の頭から紐で金の笠を横に吊る。笠の頂は外、口は竿の側
    parts.push(paint(at(new THREE.ConeGeometry(0.62, 0.52, 14), -0.36, 3.0, 0, 0, 0, 1.19), gold));
    parts.push(paint(at(new THREE.BoxGeometry(0.012, 0.3, 0.012), -0.14, 3.27, 0, 0, 0, 1.0), 0x5a4a30));
    parts.push(paint(at(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), 0, 3.6, 0), 0x2a1c10));
  } else {
    parts.push(paint(at(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 20), 0, 3.5, 0, Math.PI / 2), gold));
    parts.push(paint(at(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 18), 0, 3.5, 0.01, Math.PI / 2), 0xb8231a));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; parts.push(paint(at(new THREE.BoxGeometry(0.03, 0.22, 0.02), Math.sin(a) * 0.5, 3.5 + Math.cos(a) * 0.5, 0, 0, 0, -a), gold)); }
  }
  const g = merge(parts);
  // 12/15 kaito「旗が小さい」：馬印の竿は 5〜6m（背の据えから竿頭まで。『御馬印』の図・彦根城博物館の井伊家の馬印の朱塗竿）。前は竿頭が 3.3m で人の背丈の倍に届かなかった。
  //   竿の下端（背の据え 0.9m）は残し、上の飾りごと竿頭を 5.4m へ上げる（形は増やさない）。?k1215fl=0 で前
  if (K1215FL) { const lift = Math.max(0, 5.4 - poleTop), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > poleBottom + 0.2) P.setY(i, P.getY(i) + lift); P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); }
  geoCache.set(k, g);
  return g;
}
export const K1215FL = typeof location === 'undefined' || !/[?&]k1215fl=0(&|$)/.test(location.search);

// 近い兵だけ細かい形で描く（描く直前にカメラとの距離で形を入れ替える）
export const LOD = { near: 16, on: true, low: false };
// 遠い兵（カメラから far m より先）は、一人ずつの形をやめて軽い兵の形でまとめて描く（world.makeImpostor。描く回数を減らす）
// 騎馬・武将・名のある者・倒れかけの者は、そのまま一人ずつ描く
export const IMP = { on: true, far: 48 };
// 軽い兵をまとめて描く（Army.batchDraw）。?nobatch で切る（比べる時）
export const BATCH = { on: typeof location === 'undefined' || !/[?&]nobatch\b/.test(location.search) };
// 待つ兵の小さな動き（idleFx・遠くの兵の揺れ）。見比べる時は on を false に
export const IDLE = { on: true };
function lodSwap(mesh, hi, lo, near) {
  mesh.geometry = hi;
  if (hi === lo) return;
  mesh.userData.lod = [hi, lo, near];   // まとめて描く時（Army.batchDraw）に、遠さに合う形を選ぶ
  mesh.onBeforeRender = (r, s, cam) => {
    const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements;
    const dx = e[12] - c[12], dy = e[13] - c[13], dz = e[14] - c[14];
    const nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
    // 画質「低」：カメラの近くで透かした味方（描く間だけ半透明の材質）は、細かい形にしない（薄く見えるだけなので。一人一万面ほど浮く）
    const want = !LOD.on || (dx * dx + dy * dy + dz * dz < nr * nr && !(LOD.low && mesh.material?.transparent)) ? hi : lo;
    if (mesh.geometry !== want) mesh.geometry = want;
  };
}
// 11/18 K214・K365（クラウド12）：lodSwap と同じだが、近くの細かい形（hi）は初めて要った時に作る（makeHi）。戦の組立てで、遠くにいる兵の分まで
//   名のある将の細かい甲冑と頭を先に作っていた（越前で 1.5 秒余り）。userData.lod[0] を読む所（束で描く・写し）も読んだ時に作る。?apx eagerhi で前のまま
function lodSwapLazy(mesh, makeHi, lo, near) {
  if (typeof window !== 'undefined' && window.__apx?.eagerhi) { lodSwap(mesh, makeHi(), lo, near); return; }
  let hi = null;
  const getHi = () => { if (hi) return hi; HI_MADE.n++; const t0 = performance.now(); hi = makeHi(); const d = performance.now() - t0; HI_MADE.ms += d; if (d > HI_MADE.max) HI_MADE.max = d; if (HI_MADE.cb) HI_MADE.cb(mesh, hi); return hi; };
  const L = [null, lo, near];
  Object.defineProperty(L, 0, { get: getHi, set(v) { hi = v; }, enumerable: true, configurable: true });
  if (typeof window !== 'undefined' && (window.__apx?.f20pre || window.__apx?.f20ahead || /[?&]f20(pre|ahead)=1/.test(location.search))) LAZY_HI.push({ m: new WeakRef(mesh) });   // F20 ?f20pre・?f20ahead：先作りの巡る表。L（遠近の表）は持たない：L の作り手（getHi）が mesh を握るので、L を持つと WeakRef が効かず前の戦の兵を全部掴んでいた（12/19 F22 の五戦続け +270MB）。L は mesh.userData.lod から読む
  L.peekHi = () => hi;   // 作らずに覗く（手放しの巡回が形を作ってしまわないように）
  mesh.geometry = lo;
  mesh.userData.lod = L;
  mesh.onBeforeRender = (r, s, cam) => {
    const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements;
    const dx = e[12] - c[12], dy = e[13] - c[13], dz = e[14] - c[14];
    const nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
    const near2 = !LOD.on || (dx * dx + dy * dy + dz * dz < nr * nr && !(LOD.low && mesh.material?.transparent));
    // まだ作っていない細かい形は、一コマに 4ms までだけ作る（近くの将が一度に揃って現れた時に一コマが固まらない。作るまでは遠い形のまま）
    let want = lo;
    if (near2) {
      if (hi) want = hi;
      else { const f = r.info.render.frame; if (HI_BUDGET.f !== f) { HI_BUDGET.f = f; HI_BUDGET.ms = 0; } if (HI_BUDGET.ms < 4) { const t0 = performance.now(); want = getHi(); HI_BUDGET.ms += performance.now() - t0; } }
    }
    if (mesh.geometry !== want) mesh.geometry = want;
  };
}
export const HI_BUDGET = { f: -1, ms: 0 };
// 12/12 F20：細かい形を作った数（units.js の先作り ?f20pre が、そのコマにほかの作りが無かったかを見る）
// 12/12 F10（?f10fallq=1）：cb＝細かい形を作った時に知らせる口（army_ground.js が倒れた形の作り置きの列に足す）・max は量り用
export const HI_MADE = { cb: null, n: 0, ms: 0, max: 0 };
if (typeof window !== 'undefined') window.__hiMade = HI_MADE;
export const LAZY_HI = [];
// F21（12/11・?f21uuid=1&f21split=1・既定は切）：戦の途中に湧く兵の軽い形（胴・頭・脚・脛・腕）を、次のコマで作る。
//   乱数・番号・名簿は addUnit の今のコマのまま。形の入れ物（Mesh）も今のコマに置き、形だけ「後で入る」印にする。
//   形・遠近の表（userData.lod）・描く前の手（onBeforeRender）のどれかを誰かが読む／書くと、その場で元の手順（setup）を先に済ませてから進む
//   ＝読む所から見た順は前と同じ（束・影・焼いた動き・倒れた体・戦ごとの着せ替えを一つずつ直さなくて済む）。形が入るまで兵は描かない（f21Hide）。
export const F21SPLIT = typeof location !== 'undefined' && /[?&]f21split=1(&|$)/.test(location.search) && !/[?&]f21uuid=0(&|$)/.test(location.search);
export const F21STAT = { pend: 0, early: 0, fill: 0, units: 0, maxMs: 0, earlyBy: [] };
if (typeof window !== 'undefined' && F21SPLIT) window.__f21split = F21STAT;
let f21S = 0x85ebca6b; const f21Rnd = () => { f21S ^= f21S << 13; f21S ^= f21S >>> 17; f21S ^= f21S << 5; return (f21S >>> 0) / 4294967296; };   // 札（uuid）用の別の乱数
let F21_GEO = null;
export function f21PendGeo() { return F21_GEO || (F21_GEO = new THREE.BufferGeometry()); }
// 形を待てる入れ物：形（geometry）と描く前の手（onBeforeRender）は型の側の読み書きの口を通す（一つずつの入れ物に口を後付けすると V8 の「速い形」が消えるため）
const OBR0 = THREE.Object3D.prototype.onBeforeRender;
export class F21Mesh extends THREE.Mesh {
  get geometry() { const s = this._f21s; if (s) s(); return this._g; }
  set geometry(v) { const s = this._f21s; if (s) s(); this._g = v; }
  get onBeforeRender() { const s = this._f21s; if (s) s(); return this._o || OBR0; }
  set onBeforeRender(v) { const s = this._f21s; if (s) s(); this._o = v; }
}
export function f21Pend(mesh, setup) {
  const run = (queued) => {
    if (mesh._f21s !== run) return;
    mesh._f21s = null;
    if (queued === true) F21STAT.fill++; else { F21STAT.early++; if (F21STAT.earlyBy.length < 12) F21STAT.earlyBy.push((new Error().stack || '').split('\n').slice(2, 6).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?[^:)]*/, '')).join(' < ')); }
    const r0 = Math.random; Math.random = f21Rnd;
    try { setup(); } finally { Math.random = r0; }
  };
  mesh._f21s = run; F21STAT.pend++;
  // 遠近の表（userData.lod）：新しい項目の口なので速い形のまま。形が入った後も口は残す（中の値を返すだけ）
  let lod;
  Object.defineProperty(mesh.userData, 'lod', { configurable: true, enumerable: true, get() { const s = mesh._f21s; if (s) s(); return lod; }, set(v) { const s = mesh._f21s; if (s) s(); lod = v; } });
}
// 形が入るまで兵を描かない：印だけ付け、描く直前の束ね（Army.batchDraw）が描く間だけ隠す（今ある hiddenRoots の道・描いた後に戻る）。
//   visible そのものは変えない（戦の側で visible を読む所＝静かな物の見張りなどの進み方を動かさない）
export function f21Hide(root) { root._f21h = true; }
// コマの頭（Army.update）で、待っている兵の形を作る。一コマに少なくとも一人・budget ms まで（置き場にある形は軽いのでまとめて済む）
export function f21Drain(A, budget = 3) {
  const q = A._f21q;
  if (!q || !q.length) return;
  const t0 = performance.now();
  let n = 0;
  while (q.length && (n === 0 || performance.now() - t0 < budget)) {
    const e = q.shift(), t1 = performance.now();
    for (const m of e.p) if (m._f21s) m._f21s(true);
    e.root._f21h = false;
    F21STAT.units++; F21STAT.maxMs = Math.max(F21STAT.maxMs, performance.now() - t1);
    n++;
  }
}
// 顔の形の値を引く（名のある武将・本人・兵の顔の番号）
function faceOf(look) {
  const f = look.face;
  if (f && typeof f === 'object') return f;
  if (f === 'player') return PLAYER_FACE;
  if (typeof f === 'string' && f.startsWith('g:')) return (GENERALS[f.slice(2)] || {}).face || FACES[0];
  return FACES[(f | 0) % FACES.length];
}

export { lodSwap, lodSwapLazy, faceOf, flagMaterial, umaGeometry, muddyFlag, numberedFlag, FLAG_W };

// 戦ごとの旗の写しは、元の共有材質への参照も手放す。
// K643（11/24 クラウド Sanae）：家ごとの旗の材質（flagMatCache）を戦を出る時に手放す。布の表（textures.js dropFlagCache）を空にしても、
//   材質が前の戦の布を掴んで残っていた
export function flagMatsRelease() { for (const m of flagMatCache.values()) if (m && m.isMaterial) m.dispose(); flagMatCache.clear(); }
export function disposeBattleFlags(resources) {
  freshFlag = null;   // 12/11 改修02：前の戦の旗を掴み続けない
  resources.add([fadedWpnCache, muddyCache]);
  fadedWpnCache.clear(); muddyCache.clear();
}
