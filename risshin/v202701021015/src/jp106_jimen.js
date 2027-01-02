// 1/1 JP106 上位1（地面・草・石ころ）：?jp106gnd=1（既定は切）。紙 docs/specs/jp106_jimen_0102.md
//   根：①近くの粒の四枚（ground_d_*.jpg）は大きなむらを抜いて幅をそろえた、ほぼ砂嵐の絵で、遠目に消えた分を最大 3.2 倍に強めて掛けていた＝画素ごとの粒・2.4m の繰り返し
//       ②その上に揺らぎの式だけの丸い斑を何重にも重ねていた＝ぼけた雲の染み
//   直し：粒の四枚を、置き場に既にある地面の写真（草・乾いた土・石まじりの道・泥の塊）の明暗に替え、近くは 2.2m・遠くは 7.5m の大きさで読む。並びは斑ごとにずらして繰り返しを割る。
//       草・土・砂利・泥の四つの肌は、写真の高さの勝った方を出す（境が草の茎と小石の形で割れる）。代わりに揺らぎの斑・描いた小石・株・足跡の計算を外す（絵の数・描く回数は同じ）
//   ゲームの中の草の株は足さない（10/24 kaito「足元の草・草むらは全戦で作らない」のまま）
const URL_ON = typeof location !== 'undefined' && /[?&]jp106gnd=1(&|$)/.test(location.search);
export const jp106gnd = () => ((typeof window !== 'undefined' && window.__jp106gnd != null) ? !!window.__jp106gnd : URL_ON);   // 試しの道具が同じコマで入切を替える（材質の作りの鍵にも入れる）
// 粒の四枚（r 砂利・g 土・b 草・a 泥）：どれも既に同梱の CC0 の写真（docs/CREDITS.md）。std＝明暗の幅
export const JP106_KINDS = [['ground_b_rocky_trail', 46], ['ground_b_mitsukuri', 38], ['ground_b_kanegasaki', 42], ['ground_b_nagashima', 40]];
// 一枚の写真（RGBA の画素 N×N）を、大きな明暗（N/8 の升の平均・端は反対へ回す）を抜いた白黒にして out の c 番へ書く
export function jp106Luma(px, N, out, c, std) {
  const B = 8, S = N / B, low = new Float32Array(B * B), L = new Float32Array(N * N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const v = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11; L[i] = v; low[(y / S | 0) * B + (x / S | 0)] += v; }
  for (let i = 0; i < B * B; i++) low[i] /= S * S;
  let s = 0;
  for (let y = 0, i = 0; y < N; y++) {
    const fy = (y + 0.5) / S - 0.5, y0 = Math.floor(fy), ty = fy - y0, a = ((y0 + B) % B) * B, b = ((y0 + 1) % B) * B;
    for (let x = 0; x < N; x++, i++) {
      const fx = (x + 0.5) / S - 0.5, x0 = Math.floor(fx), tx = fx - x0, p = (x0 + B) % B, q = (x0 + 1) % B;
      const m = (low[a + p] * (1 - tx) + low[a + q] * tx) * (1 - ty) + (low[b + p] * (1 - tx) + low[b + q] * tx) * ty;
      L[i] -= m; s += L[i] * L[i];
    }
  }
  const k = std / Math.max(1e-3, Math.sqrt(s / (N * N)));
  for (let i = 0; i < N * N; i++) out[i * 4 + c] = Math.max(0, Math.min(255, 128 + L[i] * k));
}
const OFF = ['if (lsNearA > 0.001) {', 'if (lsNearB > 0.0) {', 'if (lsNk > 0.001) {', 'if (lsCl > 0.001) {', 'if (lsDist < 240.0) {', 'if (lsBk > 0.0) {', 'if (uLsFeat.x > 0.0 && lsDist < 90.0) {', 'if (uLsFeat.y > 0.0 && lsDist < 110.0) {'];
export function jp106Ground(f) {
  const miss = [], r = (a, b) => { if (!f.includes(a)) { miss.push(a.slice(0, 50)); return; } f = f.replace(a, () => b); };
  f = f.replace('if (nearK > 0.0) {', 'if (false && nearK > 0.0) {');   // 足もとの写真の濃淡（二読み）。下地を差し替えた戦には無い
  for (const x of OFF) r(x, x.replace('if (', 'if (false && '));
  r('float lsHash(vec2 p)', `// 繰り返しを割る読み：斑 k ごとに置き場をずらした二枚を、偶数と奇数の番で受け持つ（番が替わるのは重みが 0 の時だけ＝継ぎ目が出ない）
  vec4 j6Tex(vec2 uv, float k) {
    float n = floor(k), t = fract(k), o = mod(n, 2.0);
    vec2 a = sin(vec2(3.0, 7.0) * (n + o)), b = sin(vec2(3.0, 7.0) * (n + 1.0 - o));
    float w = smoothstep(0.3, 0.7, t); w = mix(w, 1.0 - w, o);
    vec4 c = vec4(0.0);
    if (w < 1.0) c += texture2D(tLsDetail, uv + a) * (1.0 - w);
    if (w > 0.0) c += texture2D(tLsDetail, uv + b) * w;
    return c - 0.5;
  }
  float lsHash(vec2 p)`);
  r('vec4 lsDv = lsDA * (lsNearA * 0.7 * lsGainA) + lsDB * (lsNearB * mix(0.6, 0.4, lsNearA) * lsGainB);', `float j6k = lsM2 * 7.0 + lsM1 * 1.5;
      float j6n = 1.0 - smoothstep(9.0, 20.0, lsDist), j6f = 1.0 - smoothstep(90.0, 170.0, lsDist);
      vec4 j6a = vec4(0.0), j6b = vec4(0.0);
      if (j6n > 0.0) {
        if (lsSt < 0.999) j6a = j6Tex(lsP.xz * 0.45, j6k);
        if (lsSt > 0.001) j6a = mix(j6a, j6Tex(lsSide * 0.45, j6k), lsSt);
      }
      if (j6n < 1.0 && j6f > 0.0) {
        vec2 j6q = vec2(lsP.z * 0.8 + lsP.x * 0.6, lsP.z * 0.6 - lsP.x * 0.8);
        if (lsSt < 0.999) j6b = j6Tex(j6q * 0.133, j6k);
        if (lsSt > 0.001) j6b = mix(j6b, j6Tex(lsSide * 0.133, j6k), lsSt);
      }
      vec4 lsDv = mix(j6b * j6f, j6a, j6n);
      lsD = lsDv * 0.5;`);
  // 揺らぎの肌（24m・7m・1.8m）の境を、写真の粒で割る
  r('float lsLv = max(dot(lsC,', 'lsVbN += lsDv.g * 0.35; lsVcN += lsDv.g * 0.9;\n        float lsLv = max(dot(lsC,');
  r('lsC *= 1.0 + lsVcN * 0.32 * lsVk;', '');
  r('lsC = mix(lsC, lsSoil, lsFoot * 0.85);', 'lsC = mix(lsC, lsSoil, lsFoot * 0.3);');   // 踏み跡は白い線でなく、草が負けて土が出る所として見せる（下の j6g）
  r('lsC = mix(lsC, lsSoil * mix(0.7, 0.36, lsRutWet), lsRut * 0.9);', 'lsRut *= 1.0 - 0.85 * smoothstep(8.0, 40.0, lsDist); lsC = mix(lsC, lsSoil * mix(0.7, 0.36, lsRutWet), lsRut * 0.8);');   // 轍は遠くで薄く（ぼけた斑を外すと細い網に浮いた）
  r('lsV * uLsGap.y * lsGk', 'lsV * uLsGap.y * 0.5 * lsGk');
  r('lsC *= max(0.25, 1.0 + lsDet * lsNear * (1.7 + uLsNight * 0.9));', `{
        // 四つの肌：草・土・砂利・泥の重みに写真の高さを足し、勝った肌を出す
        float j6o = lsOn * (1.0 - lsSnow), j6fl = max(dot(lsC, vec3(0.3, 0.59, 0.11)), 0.03);
        float j6g = clamp(lsGreen * 1.3 + min(uLsFeat.y * 4.0, 1.0) * (0.6 + uLsFeat.y * 0.6) * smoothstep(0.44, 0.66, lsM3 * 0.55 + lsM1 * 0.45) - lsFoot * 0.5 - lsRut, 0.0, 1.0) * j6o;
        float j6v = clamp(min(uLsFeat.x * 6.0, 1.0) * (0.35 + uLsFeat.x * 0.8) * smoothstep(0.4, 0.62, 1.0 - lsM3 * 0.55 - lsM2 * 0.45 + lsDry * 0.15) + lsGv * 0.5 + uLsFeat.x * lsFoot * 0.4 + (1.0 - lsOn) * 0.6, 0.0, 1.0) * (1.0 - lsSnow);
        float j6m = clamp((uLsFeat.z * 0.7 + uLsWet * 0.5) * smoothstep(0.5, 0.78, 1.0 - lsM1 * 0.7 - lsM3 * 0.3) + lsDamp * 0.3 + lsRut * 0.8, 0.0, 1.0) * j6o;
        vec4 j6w = vec4(j6v, 0.5, j6g, max(j6m, lsSnow));
        vec4 j6h = j6w + lsDv * vec4(0.9, 0.7, 0.9, 0.8);
        j6h = max(j6h - max(max(j6h.r, j6h.g), max(j6h.b, j6h.a)) + 0.16, 0.0); j6h /= j6h.r + j6h.g + j6h.b + j6h.a;
        float j6s = lsNear * (1.0 + uLsNight * 0.5) * (1.0 - lsSt * 0.5);
        #define J6L(h) ((h) / max(dot((h), vec3(0.3, 0.59, 0.11)), 1e-4) * j6fl)
        vec3 j6gc = uLsGrade.x > 0.0 ? mix(uLsGradeG0, uLsGradeG1, lsM3) * vec3(1.06, 1.0, 0.72) : mix(vec3(0.27, 0.34, 0.13), vec3(0.42, 0.40, 0.19), lsM3);
        j6gc = mix(mix(J6L(j6gc), lsC, lsGreen * 0.7), J6L(vec3(0.50, 0.42, 0.22)), clamp(uLsSeason.x * 0.9 + smoothstep(0.06, 0.24, lsDv.b) * 0.5, 0.0, 0.9));   // 明るい茎は枯れ色
        vec3 j6vc = mix(lsC, J6L(uLsStoneC), 0.35 + 0.4 * smoothstep(-0.05, 0.15, lsDv.r));
        vec3 j6sc = mix(lsC * vec3(1.0, 1.0, 0.9), lsC * vec3(1.07, 1.02, 0.84), smoothstep(-0.05, 0.2, lsDv.g));
        vec3 j6mc = mix(lsC * vec3(0.66, 0.62, 0.58), lsC, lsSnow);
        lsC = j6gc * max(0.2, 1.0 + lsDv.b * 3.0 * j6s) * 0.94 * j6h.b + j6vc * max(0.2, 1.0 + lsDv.r * 2.6 * j6s) * 1.08 * j6h.r
          + j6sc * max(0.2, 1.0 + lsDv.g * 2.4 * j6s) * j6h.g + j6mc * max(0.2, 1.0 + lsDv.a * mix(2.2, 0.9, lsSnow) * j6s) * j6h.a;
        #undef J6L
        lsHgt = dot(lsDv, j6h * vec4(0.05, 0.03, 0.04, 0.06)) * (1.0 - smoothstep(0.004, 0.011, length(fwidth(lsP)))) * (1.0 - lsSt);   // 凹凸は粒が画素より大きい所だけ（遠くで拾うとゆず肌になる）
      }`);
  if (miss.length) globalThis.__jp106Miss = miss;
  return f;
}
