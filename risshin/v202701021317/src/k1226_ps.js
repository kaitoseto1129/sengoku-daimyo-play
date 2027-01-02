// 12/26 立身（1.14 落ちの根・起動から約33秒＝開戦の法螺貝から約18秒の WebContent の落ち）K1226PS：
//   描き方（program）を組む時の文字のゴミを減らす。three r160 の WebGLProgram は shader の文を、#include の展開・光の数の置き換え
//   （replaceLightNums＝十一回の replace）・切り抜きの数（二回）・輪の展開（一回）と、置き換えの度に文を丸ごと写していた。
//   測り（tools/_ochi33_churn.mjs・Chrome の iPhone 18 Pro Max 見なし・設楽原・起動〜開戦7秒の45秒）：program 165 個で文字のゴミ 263MB
//   （replace の作り捨ての 92%・一つ約 1.6MB）。描き始めの8秒（program 57 個）だけで 106MB。JSC（iPhone）は数の箱を作らないので、
//   作り捨ての中で文字が一番多く、WebKit の malloc（12/15 の Mac WebKit の内訳で一番大きい 800MB の置き場）に溜まる。
//   直し：three が新しい WebGLProgram を作る時だけ、同じ順・同じ式で一度に置き換えた文を渡す（展開→光と切り抜きの数を一回の replace→輪の展開）。
//   three の後の置き換えは当たる所が無いので文を写さない。出来る文は一字も同じ（下の自己確かめ ?k1226pscheck=1 で three の手と比べる）。
//   材質の onBeforeCompile・customProgramCacheKey・ShaderChunk には触らない（材質の手の並びは前のまま。印は onBuild で付け、three の WebGLProgram の中で読まれた時だけ置き換える）。
//   ?k1226ps=0・実機の -autoplay x_psold で前
import * as THREE from 'three';
import { F84EXIT } from './f84_leak.js';

export const K1226PS = () => typeof location === 'undefined' || !(/[?&]k1226ps=0\b/.test(location.search) || !!globalThis.__apx?.psold
  || /(^|,)x_psold(,|$)/.test(String(globalThis.__autoplay || new URLSearchParams(location.search).get('autoplay') || '')));
const CHECK = typeof location !== 'undefined' && /[?&]k1226pscheck=1\b/.test(location.search);
export const PS = { on: false, built: 0, same: 0, diff: 0, fail: 0, skip: 0 };
if (typeof window !== 'undefined') window.__k1226ps = PS;

// three r160 の resolveIncludes・includeReplacer と同じ（式も順も同じ）
const MAP = new Map([['encodings_fragment', 'colorspace_fragment'], ['encodings_pars_fragment', 'colorspace_pars_fragment'], ['output_fragment', 'opaque_fragment']]);
function inc(s) {
  return s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (m, name) => {
    let c = THREE.ShaderChunk[name];
    if (c === undefined) {
      const n = MAP.get(name);
      if (n !== undefined) { c = THREE.ShaderChunk[n]; console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.', name, n); } else throw new Error('Can not resolve #include <' + name + '>');
    }
    return inc(c);
  });
}
// replaceLightNums（十一）と replaceClippingPlaneNums（二）を一回に。名は互いに重ならず、長い名（…_WITH_MAPS）を先に置くので、順に置き換えた時と同じ答え
const NUMS = /NUM_(?:DIR_LIGHTS|SPOT_LIGHTS|SPOT_LIGHT_MAPS|SPOT_LIGHT_COORDS|RECT_AREA_LIGHTS|POINT_LIGHTS|HEMI_LIGHTS|DIR_LIGHT_SHADOWS|SPOT_LIGHT_SHADOWS_WITH_MAPS|SPOT_LIGHT_SHADOWS|POINT_LIGHT_SHADOWS|CLIPPING_PLANES)|UNION_CLIPPING_PLANES/g;
function nums(s, p) {
  const v = {
    NUM_DIR_LIGHTS: p.numDirLights, NUM_SPOT_LIGHTS: p.numSpotLights, NUM_SPOT_LIGHT_MAPS: p.numSpotLightMaps,
    NUM_SPOT_LIGHT_COORDS: p.numSpotLightShadows + p.numSpotLightMaps - p.numSpotLightShadowsWithMaps, NUM_RECT_AREA_LIGHTS: p.numRectAreaLights,
    NUM_POINT_LIGHTS: p.numPointLights, NUM_HEMI_LIGHTS: p.numHemiLights, NUM_DIR_LIGHT_SHADOWS: p.numDirLightShadows,
    NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS: p.numSpotLightShadowsWithMaps, NUM_SPOT_LIGHT_SHADOWS: p.numSpotLightShadows, NUM_POINT_LIGHT_SHADOWS: p.numPointLightShadows,
    NUM_CLIPPING_PLANES: p.numClippingPlanes, UNION_CLIPPING_PLANES: p.numClippingPlanes - p.numClipIntersection,
  };
  return s.replace(NUMS, (m) => String(v[m]));
}
// three r160 の unrollLoops・loopReplacer と同じ
const UNROLL = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
function unroll(s) {
  return s.replace(UNROLL, (m, start, end, snippet) => {
    let o = '';
    for (let i = parseInt(start); i < parseInt(end); i++) o += snippet.replace(/\[\s*i\s*\]/g, '[ ' + i + ' ]').replace(/UNROLLED_LOOP_INDEX/g, i);
    return o;
  });
}
export function k1226Process(s, p) { return unroll(nums(inc(s), p)); }
// 確かめ用：three の元の手と同じ順の写し（?k1226pscheck=1 の時だけ使う）
function threeWay(s, p) {
  s = inc(s);
  const c = p.numSpotLightShadows + p.numSpotLightMaps - p.numSpotLightShadowsWithMaps;
  s = s.replace(/NUM_DIR_LIGHTS/g, p.numDirLights).replace(/NUM_SPOT_LIGHTS/g, p.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, p.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, c)
    .replace(/NUM_RECT_AREA_LIGHTS/g, p.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, p.numPointLights).replace(/NUM_HEMI_LIGHTS/g, p.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g, p.numDirLightShadows)
    .replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, p.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, p.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, p.numPointLightShadows);
  s = s.replace(/NUM_CLIPPING_PLANES/g, p.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, (p.numClippingPlanes - p.numClipIntersection));
  return unroll(s);
}

let installed = false;
export function installProgStr(renderer) {
  if (installed || !renderer || !K1226PS()) return;
  installed = true; PS.on = true;
  let PEND = null, ARMED = null;
  (globalThis.__f18leakHooks ||= []).push(() => { if (F84EXIT) { PEND = null; ARMED = null; } });   // 12/28 F84 ?f84dom=1：戦を出る時に外す（最後に組んだ描き方の材料 ARMED の uniforms→uArmyRealR→_A→World.update の閉じ込めが、前の戦を題でも次の戦の初めの描き方の組みまで掴んでいた。戦を出る時は組みの途中ではない）
  // three の WebGLProgram は最初に renderer.getContext() を呼び、続けて parameters.vertexShader・fragmentShader を一度ずつ読む
  const gc0 = renderer.getContext;
  renderer.getContext = function () { if (PEND) { ARMED = PEND; PEND = null; } return gc0.call(this); };
  const inProgram = () => /WebGLProgram(?!s)/.test(new Error().stack || '');
  const P = THREE.Material.prototype, ob0 = P.onBuild;
  P.onBuild = function (object, params, r) {
    const ret = ob0.call(this, object, params, r);
    try {
      if (!params || typeof params.vertexShader !== 'string' || typeof params.fragmentShader !== 'string' || typeof params.numDirLights !== 'number' || typeof params.numClippingPlanes !== 'number' || Object.getOwnPropertyDescriptor(params, 'vertexShader')?.get) { PS.skip++; return ret; }
      const st = { ok: false, raw: { vertexShader: params.vertexShader, fragmentShader: params.fragmentShader }, out: {} };
      const armedRead = () => { if (ARMED !== params) return false; if (st.ok) return true; if (inProgram()) st.ok = true; return st.ok; };
      for (const k of ['vertexShader', 'fragmentShader']) {
        Object.defineProperty(params, k, {
          configurable: true, enumerable: true,
          get() {
            if (!armedRead()) return st.raw[k];
            if (st.out[k] === undefined) {
              try {
                st.out[k] = k1226Process(st.raw[k], params);
                if (k === 'vertexShader') PS.built++;
                if (CHECK) { if (threeWay(st.raw[k], params) === st.out[k]) PS.same++; else { PS.diff++; st.out[k] = st.raw[k]; } }
              } catch (e) { PS.fail++; st.out[k] = st.raw[k]; }   // 置き換えられない時は元の文のまま three に任せる（three が前の通りに処理・誤りも前の通り）
            }
            return st.out[k];
          },
          set(v) { st.raw[k] = v; st.out[k] = undefined; },
        });
      }
      PEND = params;
    } catch (e) { PS.fail++; }
    return ret;
  };
}
