import { arcCull } from './arc_cull.js';
import * as THREE from 'three';
import { rng } from './world_common.js';
import { skyPhotoKey, loadSkyPhoto, skyEnvKey, loadSkyEnv } from './sky_photo.js';
import { F59_CGT, f59EnvSet } from './f59_env.js';
import { K1228TX } from './k1228_tex.js';
const TX_ENV = K1228TX('env');

let SHARED_PMREM = null;   // 映り込みを焼く道具（戦をまたいで一つ）
// 12/17 20 UTC クラウドせ（重さ全戦共通・稲葉山の翌朝）：時間帯を替えると、setTime の焼き直し・空の光（HDR）の届き・空の写真の届きで
//   映り込み（PMREM＝六面の描きと十数回のぼかし）を続けて三度焼いていた（三コマの引っかかり）。読み込みの待ちがある間は焼かずに印だけ付け、
//   最後の一枚が届いた時に一度だけ焼く（?k1217env=0 で前）
const ENVQ = !(typeof location !== 'undefined' && /[?&]k1217env=0/.test(location.search));
const _envLook = new THREE.Color(), _envTmp = new THREE.Color();
// K214：three の PMREM は焼くたびに地の色の箱（MeshBasic・裏面）の材質を作って捨てるので、その描き方も毎回組み直していた（本能寺の支度で一回 0.8〜1秒・五回）。
//   同じ鍵の材質を何も描かない形で焼く場面に置いておき、描き方を手放させない（絵は同じ）
let ENV_KEEP = null;
function envKeeper() {
  if (ENV_KEEP) return ENV_KEEP;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  g.setDrawRange(0, 0);
  ENV_KEEP = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'PMREM.Background', side: THREE.BackSide, depthWrite: false, depthTest: false }));
  ENV_KEEP.frustumCulled = false; ENV_KEEP.renderOrder = -1e9;
  return ENV_KEEP;
}
// 11/01 夜の背の明るさの下限（描く一コマの間だけ）：空・地平・霞・遠山が紺の暗い一枚だと、携帯の小さな画面で
//   兵・旗・山の形が背と溶けて見えなかった（大河内・三木・有岡・鳥取など）。戦ごとの色（applyLook・setTime・直書き）の後に
//   描く直前だけ持ち上げ、描いたら戻す（戦の色の値・移ろいは変えない）。紺は灰の銀へ寄せる（青い夜にしない。信貴山の月夜が手本）。
//   下限は線形の明るさ（sRGB で空 0.30・霞 0.29・天頂 0.16 ほど）。光の数・影・材質は増やさない。毎コマ new しない。
// 11/02 夜の背が灰の霞に寄りすぎ、携帯の夜の増感（3〜4倍）と重なって空と遠くが手前の兵より明るく、曇りの昼に見えた（信貴山・三木・根白坂）。
//   灰へ寄せる量と下限を下げ、増感の分の一部を背だけ打ち消す（dim：増感の 0.45 乗で割る）。空と遠くは手前より暗い月夜に残し、手前の兵と地面は変えない。
// 12/12 F41：夜の地平寄りの空を霧の色へ寄せる（?f41sky または ?apx f41sky の時だけ・既定は切。kaito が前後の写真を見て決める）
const F41SKY = typeof location !== 'undefined' && (/[?&]f41sky\b/.test(location.search) || /[?&]apx=[^&]*f41sky/.test(location.search));
const NIGHT_BACK = { sky: 0.05, fog: 0.05, top: 0.014, mount: 0.04, grey: 0.3, maxLift: 3.2, dim: 0.45 };
const _nbSave = { bg: new THREE.Color(), fog: new THREE.Color(), top: new THREE.Color(), bottom: new THREE.Color(), haze: new THREE.Color(), mist: new THREE.Color(), mount: [new THREE.Color(), new THREE.Color(), new THREE.Color()] };
function liftDark(c, save, floor, k, dim) {
  save.copy(c);
  const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  // 灰へ寄せる時は、少しだけ月夜の青みを残す（純粋な灰は死んだ色に、暖色は夕方に見える）。背だけで兵の色は変えない
  c.lerp(_envTmp.setRGB(l * 0.97, l, l * 1.05), NIGHT_BACK.grey * k);
  c.multiplyScalar((l < floor ? 1 + (Math.min(NIGHT_BACK.maxLift, floor / Math.max(l, 1e-4)) - 1) * k : 1) * dim);
}

// 空の映り込み（漆や鉄に空が映る）を作るために、描画器を借りる
let RENDERER = null;
export function setRenderer(r) { RENDERER = r; }
export function hasMultiDraw() { return !!RENDERER?.extensions?.has('WEBGL_multi_draw'); }


export class WorldSky {

  buildSky() {
    // 空：地平から天頂への色、太陽と光の輪、ゆっくり流れる雲（雑音を重ねて作る）
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x6a88a8) }, bottom: { value: new THREE.Color(0xa9b7bd) }, glow: { value: new THREE.Color(0xff9a50) }, glowK: { value: 0 }, flash: { value: 0 },
        sunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) }, sunCol: { value: new THREE.Color(0xfff0d8) }, time: { value: 0 }, cover: { value: 0.4 }, cloudDark: { value: 0.1 }, pall: { value: 0 },
        rain: { value: 0 }, age: { value: 0 },
        f41K: { value: 0 }, f41Fog: { value: new THREE.Color() },   // 12/12 F41（?f41sky）：夜の地平寄りの空を霧の色へ寄せる重みと霧の色
        cloudTime: { value: 0 }, cloudShift: { value: new THREE.Vector2() }, lowDetail: { value: 0 },
        tPhoto: { value: null }, photoK: { value: 0 }, photoSun: { value: 0.6 },
        // 11/7 雲は空に留める：写真の雲の向きは読んだ時の日の方位で一度だけ決める（今の日に付けて回すと、日が動く戦で雲が空ごと回った。kaito「雲が速い」）
        //   天気が替わる時は前の写真を photoB の重みで残し、四十五秒ほどかけて新しい雲へ溶かす（いきなり別の空に替えない）
        photoAz: { value: 0 }, photoLow: { value: 0.1 }, tPhotoB: { value: null }, photoB: { value: 0 }, photoSunB: { value: 0.6 }, photoAzB: { value: 0 },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform vec3 top, bottom, glow, sunCol, sunDir, f41Fog; uniform float f41K; uniform vec2 cloudShift; uniform float glowK, flash, time, cover, cloudDark, pall, rain, age, cloudTime, photoLow, lowDetail, photoK, photoSun, photoAz, photoB, photoSunB, photoAzB; uniform sampler2D tPhoto, tPhotoB; varying vec3 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        // 低でも雲の大きな形と縁は残す。細かい三段だけ省き、濃さをそろえる
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { if (lowDetail > 0.5 && k >= 2) break; v += a * n(p); p *= 2.03; a *= 0.5; } return v * mix(1.0, 0.96875 / 0.75, lowDetail); }
        float fbm3(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 3; k++) { v += a * n(p); p *= 2.03; a *= 0.5; } return v / 0.875; }
        // 写真の両端は平均の濃さへ溶かす。前後の天気と二層目も同じ処理を使う。
        // 読む回数を増やさず、方位の境に立つ縦の板を消す。
        vec4 cloudPhoto(sampler2D photo, vec2 uv) {
          float edge = min(fract(uv.x), 1.0 - fract(uv.x));
          return mix(vec4(0.5), texture2D(photo, uv), smoothstep(0.0, 0.025, edge));
        }
        void main(){
          vec3 d = normalize(vP);
          // 雨の日は雲が空を覆い、暗く重い
          float cov = clamp(max(cover, rain * 0.9), 0.0, 0.97), cdk = max(cloudDark, rain * 0.5);
          float hgt = clamp(d.y * 1.5 + 0.04, 0.0, 1.0);
          // 地平の霞から中空の灰青、天頂の深い青へ。新しい雑音は足さない。
          vec3 middle = mix(bottom, top, 0.55) * vec3(0.97, 0.99, 1.02);
          vec3 c = mix(bottom, middle, smoothstep(0.0, 0.42, hgt));
          c = mix(c, top, smoothstep(0.18, 1.0, hgt));
          float sd = max(0.0, dot(d, normalize(sunDir)));
          // 夜は月の淡い輪だけ。雲も空の明るさを受け、昼の白い雲にならない
          float skyLight = dot(top, vec3(0.2126, 0.7152, 0.0722));
          float daylight = smoothstep(0.015, 0.1, skyLight);
          float cloudLight = clamp(skyLight * 5.0, 0.035, 1.0);
          c += sunCol * (pow(sd, 8.0) * 0.1 + pow(sd, 64.0) * 0.22) * (1.0 - cov * 0.6) * mix(0.12, 1.0, daylight);
          c += sunCol * smoothstep(0.9993, 0.9997, sd) * 1.2 * (1.0 - cov) * daylight;
          // 朝焼け・夕焼け：日の沈む（昇る）方の地平は橙、その少し上は薔薇色、天頂は紫がかった藍。
          // 日と反対の地平すれすれは地球の影の青で、その上に薄紅の帯。夕暮れは時が経つほど（age）橙から紅へ
          float toSun = max(0.0, dot(normalize(d.xz + 0.0001), normalize(sunDir.xz + 0.0001)));
          float low = 1.0 - smoothstep(0.0, 0.35, normalize(sunDir).y), anti = 1.0 - toSun;
          vec3 gl2 = mix(glow, glow * vec3(1.05, 0.6, 0.55), age);
          c += gl2 * glowK * exp(-abs(d.y) * 7.0) * (0.25 + 0.75 * toSun * toSun);
          c += vec3(0.95, 0.55, 0.62) * glowK * low * exp(-pow((d.y - 0.15) * 6.0, 2.0)) * (0.08 + 0.22 * toSun) * (1.0 - cov * 0.5);
          c = mix(c, c * vec3(0.78, 0.84, 1.0), glowK * low * anti * exp(-abs(d.y) * 12.0) * 0.55);
          c += vec3(0.5, 0.3, 0.38) * glowK * low * anti * exp(-pow((d.y - 0.1) * 9.0, 2.0)) * 0.2 * (1.0 - cov * 0.5);
          c = mix(c, c * vec3(1.02, 0.93, 1.1), glowK * smoothstep(0.15, 0.9, d.y) * 0.5);
          // 地平の明るさ：昼は地平ほど白く霞み（木の幹の間に見える空は白い）、日の方の地平はさらに明るい。天頂は少し深く。
          // 地平すれすれ（d.y=0）は霧の色のまま残し、地面との境に段を作らない
          float hz = exp(-max(d.y, 0.0) * 9.0) * smoothstep(-0.02, 0.03, d.y);
          vec3 hwhite = vec3(dot(bottom, vec3(0.2126, 0.7152, 0.0722))) * vec3(1.06, 1.04, 1.0) + 0.06;
          c = mix(c, max(c, hwhite + sunCol * 0.08 * toSun * toSun), hz * daylight * (1.0 - glowK * 0.6) * mix(0.55, 0.25, cov));
          c *= mix(1.0, 0.9, smoothstep(0.45, 1.0, d.y) * daylight * (1.0 - cov));
          // 曇天・雨：天頂の方が明るく、中空に重い雲の帯（平らな灰の板にしない）
          float rk0 = clamp(max(rain, cov - 0.6) * 1.6, 0.0, 1.0);
          c *= 1.0 + rk0 * (0.12 * smoothstep(0.25, 0.95, d.y) - 0.14 * smoothstep(0.0, 0.18, d.y) * (1.0 - smoothstep(0.18, 0.5, d.y)));
          // 夜：月の大きな暈と、地平の淡い明るみ（真っ黒な一色の天井にしない）
          float nk0 = 1.0 - daylight;
          c += sunCol * nk0 * (pow(sd, 4.0) * 0.05 + pow(sd, 32.0) * 0.08) * (1.0 - cov * 0.5);
          c = mix(c, bottom * 1.15, nk0 * exp(-max(d.y, 0.0) * 6.0) * 0.5);
          // 雲（写真）：CC0 の空の写真から雲の濃淡の比だけを借り、今の空の色に掛ける。日の位置は写真の日を今の日へ回して合わせる
          if (d.y > 0.0 && photoK > 0.0) {
            float az0 = atan(d.z, d.x), az = az0 - photoAz;
            vec2 puv = vec2(fract(az * 0.15915494 + photoSun + cloudTime * 0.00002), clamp(asin(clamp(d.y, 0.0, 1.0)) * 0.63661977, 0.004, 0.996));
            vec3 pr = cloudPhoto(tPhoto, puv).rgb;
            if (photoB > 0.002) pr = mix(pr, cloudPhoto(tPhotoB, vec2(fract((az0 - photoAzB) * 0.15915494 + photoSunB + cloudTime * 0.00002), puv.y)).rgb, photoB);
            pr = pr * pr * 4.0;
            float nk2 = 1.0 - daylight, rk2 = clamp(max(rain, cov - 0.6) * 1.6, 0.0, 1.0);
            // 雲の層：同じ写真を大きく引き伸ばしてもう一度重ね、遠い雲の帯と近い雲の塊を分ける（低では一枚のまま）
            if (lowDetail < 0.5) {
              // 全周を整数回で回す。半周分のずれを残すと、方位の境に雲の縦の切れ目が立つ。
              vec3 pr2 = cloudPhoto(tPhoto, vec2(fract(puv.x * 2.0 + 0.37 + cloudTime * 0.00003), puv.y * 0.8 + 0.1)).rgb;
              pr *= mix(vec3(1.0), clamp(pr2 * pr2 * 4.0, 0.4, 2.0), 0.4 * max(rk2, nk2));
            }
            // 曇り・雨・夜の写真は濃淡が薄い。比を強めて、雲の腹の暗さと切れ間の明るさを出す（平らな灰・一色の紺にしない）
            pr = pow(clamp(pr, vec3(0.2), vec3(2.2)), vec3(1.0 + 0.6 * rk2 + 1.2 * nk2));
            pr = min(pr, vec3(2.6));
            // 雨と夜の雲は色を持たせず濃淡だけ（黄ばんだ空にしない）
            pr = mix(pr, vec3(dot(pr, vec3(0.3333))), max(rk2, nk2));
            pr = mix(vec3(1.0), pr, mix(0.85, 0.8, max(nk2, rain)));
            // 11/14 クラウドわ（K289）：写真は方位×高さの帯なので、真上へ近いほど横に引き伸ばされ、星や雲が放射状の筋になる。真上の近くは写真を溶かして平らな空の色に（夜は星の点が筋に見えるので低めから。星は this.stars の点が受け持つ）
            float pf = smoothstep(0.0, photoLow, d.y) * (1.0 - smoothstep(mix(0.88, 0.6, nk2), mix(0.985, 0.88, nk2), d.y)) * photoK;
            c = mix(c, c * pr, pf);
            // 夜：雲の明るい所は月の光を受けて青白く浮かび、月の近くほど縁が光る
            float pl = dot(pr, vec3(0.3333));
            c += sunCol * nk2 * max(pl - 0.9, 0.0) * (0.03 + 0.16 * pow(sd, 6.0)) * pf * (1.0 - rain * 0.6);
          }
          // 雲：空の丸天井に投影した雑音（写真が無い時だけ）
          if (d.y > 0.0 && photoK < 0.5) {
            vec2 uv = d.xz / (d.y + 0.12) * 1.3 - cloudShift;
            // 形を少し歪めて、もくもくした塊に。歪みはゆっくり別に動くので、雲は流れながら形を変える
            vec2 warp;
            if (lowDetail > 0.5) warp = vec2(n(uv * 0.7 + 3.1 + cloudTime * 0.002));
            else warp = vec2(fbm3(uv * 0.7 + 3.1 + cloudTime * 0.002), fbm3(uv * 0.7 - 1.7));
            // 低い日は横に伸びた雲、雨は大きく重なる雲。雑音の回数は増やさない。
            vec2 uvw = uv * mix(vec2(1.0), vec2(0.7, 1.65), glowK * (1.0 - rain))
              + (warp - 0.5) * mix(0.9, 0.45, max(rain, cov - 0.4));
            float cl = fbm(uvw * 1.4);
            float dens = smoothstep(1.0 - cov - 0.1, 1.0 - cov + 0.25, cl);
            // 厚み：日の方へ少しずらした所の濃さとの差で、日の当たる縁と陰になった腹を分ける
            float cl2;
            if (lowDetail > 0.5) cl2 = cl - (n(uvw * 2.8 + normalize(sunDir.xz + 0.0001) * 0.16) - 0.5) * 0.08;
            else cl2 = fbm(uvw * 1.4 + normalize(sunDir.xz + 0.0001) * 0.12);
            float lit = clamp(0.8 + (cl - cl2) * 2.4, 0.0, 1.2) - cdk;
            vec3 ccol = mix(vec3(0.6, 0.62, 0.65), vec3(1.0, 0.98, 0.95), clamp(lit, 0.0, 1.0)) * mix(vec3(1.0), sunCol, 0.25);
            // 日が低い時は、雲の底が焼けて橙・紅に染まる（日の方ほど濃い）
            ccol = mix(ccol, ccol * 0.5 + gl2 * 0.95, glowK * low * (0.3 + 0.7 * toSun) * smoothstep(0.2, 0.9, dens) * (1.0 - cdk));
            float fade = smoothstep(0.0, 0.18, d.y);
            // 日の近くの雲は、薄い縁ほど光を通して白く輝く（雲の銀の縁）
            ccol += sunCol * pow(sd, 5.0) * (1.0 - smoothstep(0.2, 0.9, dens)) * 0.3 * (1.0 - cdk);
            // 雲の厚み：濃い所ほど底が暗く（雲の腹の影）、縁は明るい
            float belly = smoothstep(0.35, 0.95, dens) * (0.22 + cdk * 0.3);
            ccol *= 1.0 - belly * (1.0 - pow(sd, 3.0) * 0.6);
            // 曇天（雨）と夜：雲は空の地の色から大きく離れない。暗い雲の板が地平の上に垂れて「洞窟の天井」や逆さの山に見えないよう、
            // 地平へ向かってなだらかに霞へ溶かし、濃淡だけを残す
            float rk = clamp(max(rain, cov - 0.6) * 1.6, 0.0, 1.0), nk = 1.0 - daylight;
            vec3 cc = ccol * mix(0.55 + hgt * 0.55, 0.95, rk) * cloudLight;
            cc = mix(cc, c * (0.84 + 0.26 * clamp(lit, 0.0, 1.0)), max(rk * 0.72, nk * 0.8));
            c = mix(c, cc, dens * mix(fade, smoothstep(-0.05, 0.55, d.y), max(rk, nk)) * 0.92);
            // 高い所の薄い筋雲（ゆっくり、別の向きに流れる）。低い雲の隙間に見える
            vec2 uv2 = d.xz / (d.y + 0.05) * 0.55 - cloudShift * 0.35 + vec2(cloudTime * 0.0004, -cloudTime * 0.0003);
            // 高い薄雲は三段で十分。空一面の雑音計算を減らして光と煙の調整分を抑える。
            float thin = lowDetail > 0.5 ? n(uv2 * vec2(2.4, 0.7)) : fbm3(uv2 * vec2(2.4, 0.7));
            float ci = smoothstep(0.55, 0.85, thin) * (1.0 - dens) * fade * (1.0 - cov * 0.8);
            c = mix(c, mix(vec3(1.0), sunCol, 0.3) * (0.9 + pow(sd, 4.0) * 0.3) * cloudLight, ci * 0.35);
          }
          // 大きな火の煙の帳：空が茶色く濁り、日が陰る（上の方ほど濃い）
          c = mix(c, dot(c, vec3(0.3, 0.55, 0.15)) * vec3(0.92, 0.74, 0.56), pall * (0.45 + 0.4 * hgt));
          // 雨の日：空は暗く沈み、遠くの地平には斜めに垂れる灰色の雨脚
          if (rain > 0.01) {
            // 方位角は背面で一周分飛ぶ。連続した視線の成分で同じ二回の雑音を読み、雨脚を全周でつなぐ。
            vec2 rainP = d.xz * 38.0 + vec2(d.y * 22.0, time * 0.04);
            float cur = n(rainP) * n(d.xz * 10.26 + vec2(d.y * 5.94 + 5.0, time * 0.01));
            c = mix(c, bottom * 0.78, rain * smoothstep(0.3, 0.75, cur) * exp(-max(d.y, 0.0) * 8.0) * 0.55);
            c *= 1.0 - rain * 0.2;
          }
          // 12/12 F41（?f41sky・既定は切）：夜は空の方が霧の色より暗く、霧に沈んだ丘の稜線が段々に切り抜かれて見えた（根白坂）。地平から上 0.45 までを霧の色へ寄せる
          c = mix(c, f41Fog, f41K * (1.0 - smoothstep(0.0, 0.45, d.y)));
          c += vec3(0.8, 0.85, 1.0) * flash;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), this.skyMat);
    this.sky.scale.setScalar(0.2); // 空・星・月も描画距離の内へ収め、角度と色は保つ。
    this.sky.renderOrder = -2;
    // 12/05 F17（重ね塗り）：空の球は雲の重い計算を全画面で一番先に塗り、後から地面や兵で上塗りされていた（画素あたり 0.8〜1.2 回の無駄）。
    //   空を不透明の物の後（描く順 900）へ回し、頂点の段で奥行きを一番奥（z=w）に置いて、何も塗られていない画素だけに描く。空は奥行きを書かないので、
    //   後の透ける物（山の稜線・霞・煙・星）の重ね方は前と同じ。戦が空の材質を差し替えても、描く直前に同じ一行を足す。?f17sky=0 で前
    if (!/[?&]f17sky=0/.test(globalThis.location?.search || '')) {
      this.sky.renderOrder = 900;
      const farSky = (m) => {
        if (!m || m.userData?.f17FarSky) return;
        const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
        m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); const i = sh.vertexShader.lastIndexOf('}'); if (i > 0) sh.vertexShader = sh.vertexShader.slice(0, i) + '  gl_Position.z = gl_Position.w;   // F17：空は一番奥\n' + sh.vertexShader.slice(i); };
        if (key) m.customProgramCacheKey = () => key() + '|f17farSky';
        // 戦が差し替える空（越前の画面いっぱいの三角など）は奥行きを試さない作りもある。後へ回すので必ず試す（z=w の一番奥なので、何も無い画素だけに塗る）
        m.depthTest = true;
        m.userData = m.userData || {}; m.userData.f17FarSky = true; m.needsUpdate = true;
      };
      farSky(this.sky.material);
      // 戦が空の材質を差し替えた時も、差し替えた時点で同じ形にする（描く直前の onBeforeRender は戦の側が上書きするので使わない）
      let skyMat = this.sky.material;
      Object.defineProperty(this.sky, 'material', { configurable: true, enumerable: true, get: () => skyMat, set: (v) => { skyMat = v; for (const m of [].concat(v)) farSky(m); } });
    }
    this.scene.add(this.sky);
    // 星：空の球の内側に小さな光の点を散らす（霧に沈まない。空と一緒に動く）。月：淡い光の丸
    {
      const N = 900, pos = new Float32Array(N * 3), R = rng(909);
      for (let i = 0; i < N; i++) {
        const u = 0.08 + R() * 0.92, a = R() * Math.PI * 2, r = 440, h = Math.sqrt(1 - u * u);
        pos[i * 3] = Math.cos(a) * h * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = Math.sin(a) * h * r;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6f4, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
      this.stars.renderOrder = -1; this.stars.visible = false; this.stars.frustumCulled = false;
      this.sky.add(this.stars);
      const mc = document.createElement('canvas'); mc.width = mc.height = 64;
      const mg = mc.getContext('2d'), gr = mg.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(240,244,255,1)'); gr.addColorStop(0.28, 'rgba(230,236,250,0.95)'); gr.addColorStop(0.36, 'rgba(180,196,230,0.25)'); gr.addColorStop(1, 'rgba(120,140,190,0)');
      mg.fillStyle = gr; mg.fillRect(0, 0, 64, 64);
      this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mc), fog: false, transparent: true, depthWrite: false }));
      this.moon.scale.setScalar(46); this.moon.visible = false; this.moon.name = 'moon'; this.moon.renderOrder = -1;
      this.sky.add(this.moon);
    }
    // 遠くの山並み：三重に重ね、遠いほど霞ませる。山肌には杉林の筋と雑木の斑、近い山の裾には棚田
    const M = rng(this.def.seed || 5);
    this.mountMats = [];
    this.mountains = new THREE.Group();
    this.mountU = { skyCol: this.skyMat.uniforms.top, highDetail: { value: 1}, hazeCol: { value: new THREE.Color() }, sunDir: this.skyMat.uniforms.sunDir, sunCol: this.skyMat.uniforms.sunCol, glow: this.skyMat.uniforms.glow, glowK: this.skyMat.uniforms.glowK, mist: { value: 0 }, fogMist: { value: 0 }, vis: { value: 500 }, rain: { value: 0 }, night: this.nightU };
    // 一番奥の峰は高く（峰で 150m ほど）、稜線を細かく刻んで、平たい丘の輪に見えないように
    // 山は描く距離の外でも一番奥の深さで見せる（三回の描画だけ。遠い林・村は nearView のまま作らない）
    ([[330, 28, 1.0], [385, 62, 0.75], [440, 118, 0.6]]).forEach(([rad, H, sharp], layer) => {
      const low = false;
      const N = layer === 2 ? (low ? 240 : 480) : (low ? 120 : 240), ROWS = low ? 3 : 5, pos = [], uv = [], crest = [], idx = [];
      const ph = M() * 10, ph2 = M() * 10, ph3 = M() * 10;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        // 広い谷と片寄った峰を作り、同じ幅の山が並ぶ周期を崩す。端は閉じる。
        const bend = a + Math.sin(a * 2 + ph3) * 0.23 + Math.sin(a * 3 + ph3) * 0.11 + Math.sin(a * 7 + ph2) * 0.035;
        const massif = 0.78 + Math.sin(a * 2 + ph2) * 0.17 + Math.cos(a * 3 + ph) * 0.12;
        // 谷底を丸め、遠い層ほど細かな刻みを抑える。頂点数を増やさず鋸歯状の書き割りを避ける。
        const roll = (v) => Math.sqrt(Math.sin(v) ** 2 + 0.025) - 0.04;
        let ridge = roll(bend * 5 + ph) * 0.5 + roll(bend * 11 + ph2) * 0.3 * sharp + Math.sin(a * 23 + ph) * 0.07 * sharp + Math.sin(a * 47 + ph2) * 0.018 * sharp + Math.sin(a * 83 + ph3) * 0.009 * sharp * sharp;
        // 奥の峰：高い峰がところどころに立ち、稜線に小さな凸凹（岩と木の刻み）
        if (layer === 2) ridge = ridge * 0.7 + Math.pow(Math.abs(Math.sin(a * 3 + ph3)), 3) * 0.45;
        const hh = (this.def.mountainProfile?.(a, layer) ?? (H * (0.25 + ridge * massif) - layer * 4)) * (this.def.mountainScale ?? 1);
        const spur = Math.sin(bend * 19 + ph2) * 0.65 + Math.sin(bend * 31 + ph3) * 0.35;
        for (let r = 0; r <= ROWS; r++) {
          // 頂点数を増やさず、裾から峰へ奥行きを付ける。角度の周期を閉じ、継ぎ目も割らない。
          const base = this.def.mountainBase ?? -12;
          const f = r / ROWS, belly = Math.sin(Math.PI * f);
          // 同じ頂点を尾根では手前へ、沢では奥へ振る。裾と頂は固定し、中腹に厚みを持たせる。
          const y = base + (hh - base) * (Math.pow(f, 0.85) + spur * belly * 0.1);
          const rr = rad - (48 + H * 0.22) * (1 - f) + Math.sin(a * 9 + ph2) * 12 * f
            + (Math.sin(a * 17 + ph3) * 14 + Math.sin(a * 7 + ph) * 18) * f * (1 - f) - spur * belly * (18 + H * 0.12);
          pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr);
          uv.push(a * rad, y); crest.push(f);
          if (i < N && r < ROWS) { const k = i * (ROWS + 1) + r, k2 = k + ROWS + 1; idx.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
        }
      }
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      mg.setAttribute('crest', new THREE.Float32BufferAttribute(crest, 1));
      mg.setIndex(idx);
      mg.computeVertexNormals();
      // 円周の両端は同じ場所。法線も合わせ、山肌に一本の継ぎ目を残さない。
      const normals = mg.attributes.normal;
      for (let r = 0; r <= ROWS; r++) {
        const end = N * (ROWS + 1) + r;
        const nx = normals.getX(r) + normals.getX(end), ny = normals.getY(r) + normals.getY(end), nz = normals.getZ(r) + normals.getZ(end);
        const len = Math.hypot(nx, ny, nz) || 1;
        normals.setXYZ(r, nx / len, ny / len, nz / len); normals.setXYZ(end, nx / len, ny / len, nz / len);
      }
      const mat = new THREE.ShaderMaterial({
        fog: false, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        uniforms: { ...this.mountU, color: { value: new THREE.Color(0x33443e) }, streakStrength: { value: this.def.mountainStreak ?? 1 }, continuousTexture: { value: this.def.mountainContinuousTexture ? 1 : 0 }, haze: { value: this.def.mountainHaze ?? 0.5 }, layer: { value: layer } },
        vertexShader: 'attribute float crest; varying float vCrest; varying vec2 vUv; varying vec3 vP; varying vec3 vW; varying vec3 vN; void main(){ vCrest = crest; vUv = uv; vP = position; vN = normal; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);'
          // 描く距離（150m）の外にある山を、空と同じく一番奥の深さへ置いて見せる。形と角度は本当の距離のまま、手前の物には必ず隠れる
          + ' gl_Position.z = gl_Position.w * 0.999999; }',
        fragmentShader: `
          uniform vec3 color, hazeCol, skyCol, sunDir, sunCol, glow; uniform float haze, layer, mist, fogMist, vis, rain, glowK, night, highDetail, streakStrength, continuousTexture; varying float vCrest; varying vec2 vUv; varying vec3 vP; varying vec3 vW; varying vec3 vN;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          void main(){
            // 円周の両端でも同じ位置から模様を求め、縦の色の継ぎ目を消す。
            vec2 q = mix(vUv, vec2(vP.x + vP.z, vP.y), continuousTexture);
            // 杉林の筋：斜面を縦に走る濃い帯。雑木の斑は明るい
            float streak = n(vec2(q.x * 0.09, q.y * 0.012 + q.x * 0.004));
            float patchy = n(q * vec2(0.02, 0.05) + 3.1) * 0.6 + n(q * vec2(0.06, 0.12)) * 0.4;
            vec3 c = color * mix(0.72, 1.18, patchy);
            // 手前の層は木の緑を、奥の層は青みを帯びる（層ごとの一色の板にしない下地）
            c *= mix(vec3(0.93, 1.07, 0.84), vec3(0.97, 1.0, 1.07), layer * 0.5);
            c *= mix(1.0, 0.7, smoothstep(0.55, 0.75, streak) * (1.0 - layer * 0.35) * streakStrength);
            // 山肌の樹冠：杉と雑木の塊ごとの明暗と、斜面を下る沢筋の暗い溝（灰の平らな重ね絵に見えないように）
            float crowns = n(q * vec2(0.11, 0.16) + layer * 7.3) * 0.55 + n(q * vec2(0.3, 0.42) - layer * 3.1) * 0.45;
            c *= mix(1.0, mix(0.7, 1.22, crowns), (1.0 - layer * 0.3) * highDetail);
            float gully = smoothstep(0.6, 0.88, n(vec2(q.x * 0.045 + q.y * 0.012, q.y * 0.005 + layer * 5.0)));
            c *= 1.0 - gully * 0.32 * vCrest;
            // 日の当たる側の山は明るく、日を背にした山は影になる
            vec3 d = normalize(vP);
            float lit = clamp(dot(-d.xz, normalize(sunDir.xz + 0.0001)) * 0.5 + 0.5, 0.0, 1.0);
            c *= mix(mix(0.75, 0.48, night), mix(1.25, 0.78, night), lit) * mix(vec3(1.0), sunCol, 0.15);
            // 山を内側から見る面の法線。月夜も尾根の受光面と沢の陰を分ける。
            vec3 slopeN = -normalize(vN);
            float slopeLight = max(0.0, dot(slopeN, normalize(sunDir)));
            c *= mix(0.65, 1.3, slopeLight) * mix(0.85, 1.08, max(0.0, slopeN.y));
            // 近い山の裾の棚田：段ごとの細い明るい筋
            if (layer < 0.5) {
              float band = smoothstep(0.82, 0.95, fract(q.y * 0.28 + n(vec2(q.x * 0.01, 0.0)) * 2.0));
              float mask = smoothstep(0.6, 0.72, n(vec2(q.x * 0.012, 7.0))) * (1.0 - smoothstep(-2.0, 8.0, q.y));
              c = mix(c, c * 1.35 + vec3(0.02, 0.025, 0.0), band * mask);
              c = mix(c, c * 1.2, mask * 0.35);
            }
            // 霞：遠いほど、低いほど（谷の靄）。日の方角は明るむ
            // 霧の式と同じ量（カメラからの距離と高さの差）で霞ませる。手前の森や野より山が濃く見えることがないように
            vec3 dv = vW - cameraPosition;
            float mistY = clamp(dv.y, -30.0, 120.0) * 0.024;
            float hf = abs(mistY) < 0.01 ? 1.0 - mistY * 0.5 : (1.0 - exp(-mistY)) / mistY;
            // 張り出す尾根は薄い靄、奥まる沢は濃い靄。距離と高さの霧に重ねる。
            float hollow = smoothstep(0.25, 0.8, streak) * sin(vCrest * 3.141593);
            float fogK = 1.0 - exp(-length(dv) / max(20.0, vis) * (1.65 + hollow * 0.6) * hf);
            // 層ごとの霞：奥の峰ほど裾まで淡く、層と層の間の谷に靄の帯が溜まる（重なった山が影絵のように抜ける）
            float valley = (1.0 - smoothstep(-12.0, 18.0 + layer * 14.0, vP.y)) * (0.1 + mist * 0.3 + layer * 0.07);
            // 山の頂がカメラより高い谷の中でも、見通しの短い夜・雨には距離だけで霞ませる（手前の霞んだ尾根の上に、黒い山が逆さに浮いて見えないように）
            float fogFlat = 1.0 - exp(-length(dv) / max(20.0, vis) * 1.2);
            // 夜だけ霞の上限を下げると、霧の向こうに黒い板が残る。昼夜とも距離の霞を保ち、山肌はわずかに残す。
            float hz = clamp(max(max(fogK * 0.97, haze), fogFlat * 0.92) + valley + hollow * 0.035 + rain * 0.2, 0.0, 0.97);
            // 晴れて見通しの良い時は、近い層ほど山肌の斑を残し、奥の層ほど青灰へ溶かす（霧・雨・夜は今まで通り）
            hz = min(hz, mix(0.97, 0.8 + layer * 0.075, (1.0 - night) * (1.0 - rain) * (1.0 - mist) * smoothstep(250.0, 600.0, vis)));
            float sI = pow(max(dot(d, normalize(sunDir)), 0.0), 6.0);
            vec3 hc = (hazeCol + sunCol * sI * 0.12 * (1.0 - night)) * mix(vec3(0.9, 0.97, 1.08), vec3(0.96, 0.98, 1.0), night);   // 霧の式と同じく、遠くは青を帯びる
            // 朝夕は、日の方の霞が焼けの色に染まる
            float toS = clamp(dot(d.xz, normalize(sunDir.xz + 0.0001)) * 0.5 + 0.5, 0.0, 1.0);
            hc = mix(hc, hc * 0.75 + glow * 0.35, glowK * toS * toS * (0.2 + layer * 0.1) * (1.0 - rain));
            // 山の裾は野の霞につなぎ、峰へ向かうほど空の青と焼けの色を残す
            hc = mix(hazeCol, hc, smoothstep(-8.0, 45.0 + layer * 15.0, vP.y));
            // 裾の不透明な切り口を霞へ溶かす。夜の稜線も細くほどき、明るい縁取りを作らない。
            float edge = smoothstep(0.0, 0.18, vCrest) * (1.0 - night * smoothstep(0.985, 1.0, vCrest));
            // 稜線の木立：峰の縁を樹冠の凸凹で刻む（遠い層ほど細かく浅く）
            // 一本ずつの樹冠を丸い瘤で並べ、瘤の間に切れ込み、林の切れ目で稜線が下がる（滑らかな一本の線にしない）
            // 11/5 写真（伊吹山・湖北）と並べ：同じ幅の半円が並ぶと泡の縁取りに見えた。幅を揺らし、杉の尖りと雑木の丸を混ぜ、細かな梢のけばを足す
            float cw = 1.6 + layer * 1.0, cx = q.x / cw + n(vec2(q.x * 0.11, layer * 2.0)) * 2.5, ci = floor(cx), cl = fract(cx) * 2.0 - 1.0;
            float hi = h(vec2(ci, layer)), round1 = sqrt(max(0.0, 1.0 - cl * cl));
            float crown = mix(round1, pow(max(0.0, 1.0 - abs(cl)), 1.4), step(0.55, hi)) * mix(0.35, 1.0, h(vec2(ci, layer + 3.7)))
              * (0.8 + n(vec2(q.x * 1.7, layer + 9.0)) * 0.4);
            float grove = smoothstep(0.3, 0.75, n(vec2(q.x * 0.05, layer * 3.0 + 1.0)));
            float tops = (1.0 - crown) * 0.45 + (1.0 - grove) * 0.4 + n(vec2(q.x * 0.9, layer + 0.5)) * 0.15;
            edge *= 1.0 - smoothstep(-0.01, 0.01, vCrest - 1.0 + tops * (0.13 - layer * 0.03) * highDetail);
            // 稜線のすぐ下は樹冠の陰で一段濃く、瘤ごとに明暗（遠い層ほど浅く）
            c *= mix(1.0, mix(0.72, 1.08, crown), smoothstep(0.82, 1.0, vCrest) * (1.0 - layer * 0.3) * highDetail);
            // 同じ距離の峰でも、張り出す尾根と谷の靄を分ける。夜の霧を一枚の灰色にしない。
            float shoulder = dot(normalize(vN), normalize(vec3(-0.4, 0.7, 0.3)));
            // 晴れた遠い峰ほど空の青へ。夜・雨・夕焼けは既存の空の色を受け継ぐ。
            float aerial = smoothstep(240.0, 650.0, length(dv)) * highDetail;
            hc = mix(hc, mix(hazeCol, skyCol, 0.32 + layer * 0.09), aerial * 0.55 * (1.0 - glowK * toS * 0.7));
            hz = min(0.97, hz + aerial * (0.04 + layer * 0.025));
            vec3 mountain = mix(c, hc, hz);
            mountain *= 1.0 + (shoulder - 0.4) * (0.16 - layer * 0.035) * (1.0 - rain * 0.65)
              * smoothstep(0.05, 0.65, vCrest);
            // 帯の中の上下の濃淡：稜線ほど霞が薄く濃い色（距離がほぼ同じ一つの帯が一色の板に見えないように）。
            // 戦ごとの霞の上限の後に掛け、雨・霧でも手前の尾根は少し濃く残す
            float clearK = (1.0 - rain * 0.35) * (1.0 - mist * 0.35) * highDetail;
            mountain = mix(mountain, mix(c, hc, hz * 0.5), smoothstep(0.15, 0.97, vCrest) * (0.5 - layer * 0.13) * clearK);
            // 麓は野の霞へ溶かす：帯の下の切り口を見せず、手前の帯との境を霞の帯にする（奥の層ほど深く）
            float foot = 1.0 - smoothstep(0.0, 0.62 + layer * 0.08, vCrest);
            mountain = mix(mountain, mix(hazeCol, hc, 0.4), foot * foot * (0.45 + layer * 0.12) * highDetail);
            // 11/5 姉川の写真と並べ：晴れの遠山は空気の青を帯び、空より一段暗い（写真 120,144,173／空 207,226,255）。
            //   ゲームは緑がかった灰で空より明るく、描いた書き割りに見えた。晴れて見通しの良い昼だけ、明暗は残して色相を空へ寄せ少し沈める
            float blueK = (1.0 - night) * (1.0 - rain) * (1.0 - mist) * smoothstep(250.0, 600.0, vis) * (1.0 - glowK * 0.6) * highDetail;
            vec3 skyHue = mix(vec3(1.0), skyCol / max(dot(skyCol, vec3(0.3333)), 1e-3), 0.6);
            mountain = mix(mountain, mountain * skyHue * 0.86, blueK * (0.55 + layer * 0.15));
            // 11/8 critic60（八1・山崎 24・46）：雨と霧の中で遠山が空より明るい白い影になった。雨・霧の時は空より一段暗く沈める
            mountain = mix(mountain, min(mountain, skyCol * 0.88), clamp(rain + mist, 0.0, 1.0));
            // 11/19 K365 クラウド34：濃い霧（戦の mist：八王子城の丑の刻・朝霧の戦の始め）の中では遠い山の稜線は見えない。空より暗い山の影が霧の奥にくっきり残っていたので、霧の濃さだけ霞の色へ溶かす（晴れるにつれ戻る）
            mountain = mix(mountain, hc, fogMist * 0.92);
            gl_FragColor = vec4(mountain, edge);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      // 戦の側から m.color で色を変えられるように
      mat.color = mat.uniforms.color.value;
      this.mountMats.push(mat);
      const m = new THREE.Mesh(mg, mat);
      m.renderOrder = -1 - layer * 0.1;
      m.userData.rad = rad; arcCull(m);
      this.mountains.add(m);
    });
    this.scene.add(this.mountains);
  }


  // 描く直前に夜の背を持ち上げる（k＝夜の度合い 0〜1、gain＝携帯の夜の増感の倍率）。描いた後に必ず dropNightBackdrop を呼ぶ。
  liftNightBackdrop(k, gain = 1) {
    if (!(k > 0.01) || this.def.nightBackdrop === false) return false;
    const bg = this.scene.background, U = this.skyMat.uniforms, S = _nbSave;
    const d = Math.pow(Math.max(1, gain), -NIGHT_BACK.dim * k);
    if (bg && bg.isColor) liftDark(bg, S.bg, NIGHT_BACK.sky, k, d);
    if (this.scene.fog) liftDark(this.scene.fog.color, S.fog, NIGHT_BACK.fog, k, d);
    liftDark(U.top.value, S.top, NIGHT_BACK.top, k, d);
    liftDark(U.bottom.value, S.bottom, NIGHT_BACK.fog, k, d);
    if (this.mountU) liftDark(this.mountU.hazeCol.value, S.haze, NIGHT_BACK.fog, k, d);
    const mist = this.haze?.mesh.material.uniforms?.color?.value;
    if (mist) liftDark(mist, S.mist, NIGHT_BACK.fog, k, d);
    for (let i = 0; i < 3 && i < this.mountMats.length; i++) liftDark(this.mountMats[i].color, S.mount[i], NIGHT_BACK.mount, k, d);
    if (F41SKY && this.scene.fog && U.f41K) { U.f41K.value = k; U.f41Fog.value.copy(this.scene.fog.color); }   // 12/12 F41：持ち上げた後の霧の色へ寄せる
    return true;
  }

  dropNightBackdrop() {
    const bg = this.scene.background, U = this.skyMat.uniforms, S = _nbSave;
    if (bg && bg.isColor) bg.copy(S.bg);
    if (this.scene.fog) this.scene.fog.color.copy(S.fog);
    U.top.value.copy(S.top); U.bottom.value.copy(S.bottom);
    if (U.f41K) U.f41K.value = 0;
    if (this.mountU) this.mountU.hazeCol.value.copy(S.haze);
    const mist = this.haze?.mesh.material.uniforms?.color?.value;
    if (mist) mist.copy(S.mist);
    for (let i = 0; i < 3 && i < this.mountMats.length; i++) this.mountMats[i].color.copy(S.mount[i]);
  }

  // 空の写真を時間帯に合わせて差し替える（読み込みは戦ごとに一枚。届いたら映り込みも焼き直す）
  setSkyPhoto(timeKey, mood) {
    // 曇りの日（weather_plan.js の overcast）は昼でも曇天の雲と光（'after' の写真＝曇天）
    if (this.def?.overcast && (timeKey === 'day' || timeKey === 'morning' || timeKey === 'noon' || timeKey === 'afternoon')) timeKey = 'after';
    // 本物の空の光（HDR）も時間帯に合わせて一枚だけ読む。届いたら映り込みを焼き直す
    const mist = !!this.def?.mist, ek = skyEnvKey(timeKey, mood, mist);
    if (this.skyEnvKey !== ek) {
      this.skyEnvKey = ek;
      if (ENVQ) this._envPend = (this._envPend || 0) + 1;
      loadSkyEnv(ek).then((t) => {
        if (!t || this.skyEnvKey !== ek) { if (ENVQ) this._envDone(false); return; }
        this.skyEnvTex = t;
        this.tintHemiBySky();
        if (ENVQ) this._envDone(true);
        else if (this.envRT) this.updateEnv();
      });
    }
    // 写真の左右端の色差が縦筋になる戦は、連続した計算の空を使う。
    if (this.def.proceduralSky) {
      this.skyMat.uniforms.photoK.value = 0;
      this.skyMat.uniforms.photoB.value = 0;
      return;
    }
    const key = skyPhotoKey(timeKey, mood, mist);
    if (this.skyPhotoKey === key) return;
    this.skyPhotoKey = key;
    if (ENVQ) this._envPend = (this._envPend || 0) + 1;
    loadSkyPhoto(key).then((t) => {
      if (!t || this.skyPhotoKey !== key || !this.skyMat) { if (ENVQ) this._envDone(false); return; }
      const U = this.skyMat.uniforms;
      // 前の写真があれば残して溶かす（world_update で photoB を下げる）。雲の向きは今の日の方位で一度だけ決める
      if (U.tPhoto.value && U.tPhoto.value !== t && U.photoK.value > 0.5) { U.tPhotoB.value = U.tPhoto.value; U.photoSunB.value = U.photoSun.value; U.photoAzB.value = U.photoAz.value; U.photoB.value = 1; }
      U.tPhoto.value = t; U.photoSun.value = t.userData.sun; U.photoK.value = 1; U.photoLow.value = t.userData.low;
      U.photoAz.value = Math.atan2(U.sunDir.value.z, U.sunDir.value.x);
      if (ENVQ) this._envDone(true);
      else if (this.envRT) this.updateEnv();
    });
  }

  // 空を小さく焼いて、映り込みの光にする（時間帯が変わるたびに作り直す）
  // 半球光の空の色を、本物の空の光の色へ寄せる（明るさは戦の値のまま。夜は月の青を残す）
  tintHemiBySky() {
    const t = this.skyEnvTex;
    if (!t || !this.hemi || t.userData.file !== ('env_' + this.skyEnvKey + '.hdr')) return;
    const c = this.hemi.color, l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    if (l <= 0) return;
    const [r, g, b] = t.userData.col, pl = r * 0.2126 + g * 0.7152 + b * 0.0722;
    c.lerp(_envTmp.setRGB(r * l / pl, g * l / pl, b * l / pl), (1 - t.userData.keep) * 0.5);
  }

  // 本物の空（HDR）を映り込みの球に貼る材質。日の向きを今の日へ回し、明るさは今の空にそろえる
  skyEnvMaterial() {
    if (this.envSkyMat) return this.envSkyMat;
    this.envSkyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { tEnv: { value: null }, sunDir: this.skyMat.uniforms.sunDir, photoSun: { value: 0.6 }, uScale: { value: new THREE.Color(1, 1, 1) }, horizon: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform sampler2D tEnv; uniform vec3 sunDir, uScale, horizon; uniform float photoSun; varying vec3 vP;
        void main(){
          vec3 d = normalize(vP);
          float az = atan(d.z, d.x) - atan(sunDir.z, sunDir.x);
          // 行 0 が天頂、最後の行が地平。地平より下は地平の色を地面の照り返しへ溶かす
          vec2 uv = vec2(fract(az * 0.15915494 + photoSun), clamp(1.0 - asin(clamp(d.y, 0.0, 1.0)) * 0.63661977, 0.008, 0.992));
          vec3 c = texture2D(tEnv, uv).rgb * uScale;
          c = mix(c, horizon, smoothstep(0.0, -0.15, d.y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    return this.envSkyMat;
  }

  // 空の読み込みが一つ届いた（changed＝映り込みの元が替わった）。待ちが残れば焼かず、最後の一つで一度だけ焼く
  _envDone(changed) {
    this._envPend = Math.max(0, (this._envPend || 0) - 1);
    if (changed) this._envDirty = true;
    if (this._envDirty && this.envRT) this.updateEnv();
  }

  updateEnv() {
    if (!RENDERER) return;
    if (ENVQ && this.envRT && (this._envPend || 0) > 0) { this._envDirty = true; return; }
    this._envDirty = false;
    // K214：焼く道具（ぼかしの描き方）は戦をまたいで一つを使い回す。毎回捨てると描き方を組み直し、設楽原の支度で1.4秒（描かずの測り）かかっていた
    if (!SHARED_PMREM || SHARED_PMREM._renderer !== RENDERER) { SHARED_PMREM = new THREE.PMREMGenerator(RENDERER); if (TX_ENV) { const set = SHARED_PMREM._setSize; SHARED_PMREM._setSize = function (n) { return set.call(this, Math.min(n, 128)); }; } }   // 12/28 1.14：空の映り込みの元を一面 256→128 に（6→1.5MB）。粗さ 0.08 より粗い面が読む段は同じ大きさ
    // 焼くための小さな場面（空と地面）は一度だけ作って使い回す（毎回 new して捨てない）
    if (!this.envScene) {
      const es = new THREE.Scene();
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), this.skyMat);
      es.add(dome);
      const gnd = new THREE.Mesh(new THREE.CircleGeometry(9.9, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.5; es.add(gnd);
      this.envScene = { es, gnd, dome };
    }
    // 本物の空の光が届いていれば、それで映り込みと環境光を作る。明るさは今の空（天頂と地平の色）の平均にそろえ、
    // 色は写真の空の色を主に、戦ごとの空の色（夕焼け・夜の青・火の煙）を keep の割合だけ残す
    const t = this.skyEnvTex;
    if (t && t.userData.file === ('env_' + this.skyEnvKey + '.hdr')) {
      const M = this.skyEnvMaterial(), U = this.skyMat.uniforms, P = t.userData;
      M.uniforms.tEnv.value = t; M.uniforms.photoSun.value = P.sun;
      _envLook.copy(U.bottom.value).lerp(U.top.value, 0.55);
      const ll = _envLook.r * 0.2126 + _envLook.g * 0.7152 + _envLook.b * 0.0722;
      const [r, g, b] = P.col, pl = r * 0.2126 + g * 0.7152 + b * 0.0722;
      // 写真の色に対する戦の空の色の比（明るさをそろえた上で）。煙の帳の暗さもここで受ける
      // 夜は映り込みの空の光を四割落とす（篝火の輪の外まで灰に明るく照らしていた。11/6 共通の係・小牧・鳥取・大坂木津）
      const k = P.keep, pall = (1 - (U.pall.value || 0) * 0.35) * (1 - 0.4 * (this.nightAmount?.() || 0));
      const sc = M.uniforms.uScale.value;
      sc.setRGB(1 - k + k * (_envLook.r / ll) / (r / pl), 1 - k + k * (_envLook.g / ll) / (g / pl), 1 - k + k * (_envLook.b / ll) / (b / pl)).multiplyScalar(ll / P.irr * pall);
      M.uniforms.horizon.value.copy(U.bottom.value).multiplyScalar(pall);
      this.envScene.dome.material = M;
    } else this.envScene.dome.material = this.skyMat;
    // 地面の照り返し
    this.envScene.gnd.material.color.copy(this.hemi.groundColor).multiplyScalar(0.8 * (1 - 0.5 * (this.nightAmount?.() || 0)));
    // 12/18 F59（?f59cgt=1）：環境光を受けない Lambert の城の部品へ、ここで焼く空と地面の色を渡す（f59_env.js）
    if (F59_CGT) { const U = this.skyMat.uniforms; _envLook.copy(U.bottom.value).lerp(U.top.value, 0.55).multiplyScalar((1 - (U.pall.value || 0) * 0.35) * (1 - 0.4 * (this.nightAmount?.() || 0))); f59EnvSet(_envLook, this.envScene.gnd.material.color); }
    const old = this.envRT;
    // 描き方を手放させない形は焼く間だけ置き、焼いたら外す（11/23 K626 クラウドわ：置いたままだと前の戦の焼き場（空の材質・写真の空の絵）を
    //   次の戦まで掴んでいた。材質は捨てないので描き方は残る）
    this.envScene.es.add(envKeeper());
    this.envRT = SHARED_PMREM.fromScene(this.envScene.es, 0.02);
    ENV_KEEP.removeFromParent();
    this.scene.environment = this.envRT.texture;
    if (old) old.dispose();
    // 焼くための作業用の的（768×1024 の半精度 ×2）は毎回手放す（iPhone の WebContent の 2GB を少しでも空ける。次に焼く時に作り直す）
    //   的だけを返し、描き方は残す（返した的は次に焼く時に three が作り直す）
    SHARED_PMREM._pingPongRenderTarget?.dispose();
  }
}
