// 12/27 kaito2 文句の束11（札の刻と光）：左上の日付の札の字から、刻の帯（night 夜・dawn 明け方・morning 朝・day 昼・dusk 夕）を読む一か所。
//   読むのは世界を作る時に一度だけ（battle.js）。字に刻が無ければ null（光は今のまま）。ほかの部品を import しない（読み込みの輪を作らない）。
//   紙 docs/specs/monku_taba11_koku_1227.md・物差し prototype/tools/koku_hikari_1227.mjs（同じ読み方）
const Q = typeof location === 'undefined' ? '' : location.search;
// ?try=1 か ?mk1227k=1 の陰（?mk1227k=0 で前）
export const MK11 = /[?&](try|mk1227k)=1(&|$)/.test(Q) && !/[?&]mk1227k=0(&|$)/.test(Q);
// 12/30 クラウド v1：史料に「明け方・払暁・卯の刻」に始まったと在る戦だけの表（ここに在る戦は既定で明け方の光から始まる）。
//   河田＝八月二十二日の明け方に渡る・川中島＝卯の刻、霧の晴れ間に両軍が向き合う・佐和山＝十七日の払暁から攻める。
//   関ヶ原（霧が上がった辰の刻に始まる）・桶狭間（昼の雨の後）は入れない。紙 docs/specs/v1_akegata_1230.md・?v1ake=0 で前・?v1ake=1 で朝の戦の全部（撮り比べ用）。八幡原（u05）は自分で夜から明けるので入れない
export const V1AKE = !/[?&]v1ake=0(&|$)/.test(Q);
const V1AKE_ALL = /[?&]v1ake=1(&|$)/.test(Q);
const AKE = new Set(['k02_kawada', 'd01_kawanakajima', 'k07_sawayama']);
export function kokuOfCard(s) {
  s = String(s || '');
  if (/夜明け前|未明|寅の刻|丑の刻|子の刻|亥の刻|戌の刻|夜更け|夜半|深夜|宵|[・　]夜/.test(s)) return 'night';
  if (/明け方|夜明け|払暁|暁|卯の刻|黎明/.test(s)) return 'dawn';
  if (/[・　]夕|申の刻|酉の刻|日暮れ|暮れ方/.test(s)) return 'dusk';
  if (/[・　]朝|辰の刻/.test(s)) return 'morning';
  if (/[・　]昼|巳の刻|午の刻|未の刻|正午/.test(s)) return 'day';
  return null;
}
// 戦の定義から札の字を引く（札は rt を読む戦があるので、まだ空の rt でも落ちないように包む）
export function kokuOfDef(def, rt, id) {
  if (V1AKE && def && (V1AKE_ALL || AKE.has(id || def.id))) return 'dawn';
  if (!MK11 || !def || typeof def.date !== 'function') return null;
  let s = '';
  try { s = def.date(rt); } catch (e) { try { s = def.date({ flags: {}, t: 0, def }); } catch (e2) { s = ''; } }
  return kokuOfCard(s);
}
// 明け方の見え方：朝の見え方（world_weather.js TIME.morning）を元に、日を地平の近くへ下げ、直射を弱め、陰へ空の青い光を回す。
//   光の数・影の枚数・雲は増やさない（値だけ）。日が低く弱いので影は長く淡くなる（影のぼかしは prepareNight が日の高さから決める）。
export function dawnLook(t) {
  const p = t.sunPos || [70, 27, 85];
  return { ...t, sky: V1AKE ? 0xa5a6b4 : 0xb9b4b6, fog: V1AKE ? 0x8f97a8 : 0xa9aab0, sun: 0xffc79a, sunI: t.sunI * 0.42, hemiSky: V1AKE ? 0x90a6cc : 0x9fb2cc, hemiGround: 0x5a5448, hemiI: t.hemiI * 0.92,
    sunPos: [p[0], Math.min(p[1], 13), p[2]], top: 0x5d7494, glowK: Math.max(t.glowK || 0, 0.7), glow: 0xffb38a, cloud: (t.cloud || 0) * 0.5 };
}
