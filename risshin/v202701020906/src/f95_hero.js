// K1226d（kaito 12/26「プレイヤーの体が割れた欠片の寄せ集めのよう。足軽の K697 の 3D の形に揃える」）・クラウド F95
//   根：戦の中の本人だけは位によらず 9 月の胴丸のスキャン（look.hero9・humans_armor.js dressDomaru）で、兵の 3D の形（K697・kacchu7・K705）を選ぶ所
//   （k697Want・k697SWant・k705Want）が三つとも u.isPlayer を外していた。皆が通る一か所＝humans_runtime.js buildHuman の「形を選ぶ」所で、
//   本人も位に合う兵と同じ 3D の形を通す（雑兵・足軽＝足軽の形、足軽大将・侍大将＝侍の当世具足、武将・大名＝武将の具足）。ホームの姿（preview.js bestLook・12/15）と同じ決め。
//   形・絵は足さない（兵がもう読み込んでいる物を使う）。?f95hero=1 で入・既定は切（切の時は u・L をそのまま返すので main と同じ）
//   ?f95hero=2（12/27 司令塔）：9 月の甲冑（hero9）の本人はそのまま残し、支度で品を選んだ時の古い部品の人形だけを兵の形へ
//   （kaito 10/31・11/6「主人公は 9 月の甲冑」と 12/26 K1226d「欠片の寄せ集め」の両方を立てる版。どれにするかは kaito が絵で決める＝docs/status/f95_hito/kaito_erabi.jpg）
import { K1834, k1834Kind, k1834Look } from './k1834_sugata.js';
const F95LV = typeof location !== 'undefined' ? +((/[?&]f95hero=([12])(&|$)/.exec(location.search) || [])[1] || 0) : 0;
export const F95HERO = F95LV > 0;
// K1828（kaito 12/29「桶狭間の時点では弥五郎は足軽であるべき。足軽から成り上がるのがテーマ」）：雑兵・足軽の段の本人だけ、足軽の 3D の形（陣笠）で立つ。
//   足軽大将から上は今まで通り 9 月の甲冑（K155）＝出世して初めて着る。段は player.js mibunStep（その戦の年の身分の上限と今の位の低い方）。?k1828=0 で前
export const K1828 = typeof location === 'undefined' || !/[?&]k1828=0(&|$)/.test(location.search);
//   12/27：問屋・支度で胴や兜を選んだ本人（G.wearPick＝hero9 が外れる）は、古い部品の人形（陣笠・肩・腕が角ばった欠片＝kaito の写真の姿）に落ちていた。
//   これも同じ所で兵の形へ（選んだ笠・兜の種はそのまま：陣笠・鉢巻＝足軽の形、兜＝侍の形）。名のある武将の姿で遊ぶ戦（face が g:〜）・小袖・南蛮・前立の品は今のまま
// K1618（?f95hito=1・既定は切）：兵の 3D の形を通らず古い部品の人形に落ちる兵の漏れを同じ所でふさぐ。
//   数え（tools/_f95_census.mjs）：名の無い徒歩の侍で鉢巻の者（天王寺の 16 人）＝k697SWant が鉢巻を外し、足軽の問いは型（samurai）で外す → 鉢巻の雑兵の形（kacchu7 の zohyo）へ
export const F95HITO = typeof location !== 'undefined' && /[?&]f95hito=1(&|$)/.test(location.search);
const hitoLeak = (u, L) => F95HITO && !!u && !u.isPlayer && !u.name && !u.mounted && !u.bakeRig && u.type === 'samurai' && !!L && L.hat === 'hachimaki' && !L.sohei && !L.kosode && !L.nanban && !L.officer && !L.hero && typeof L.face !== 'string';
// ?f95haori=1（12/27 司令塔・既定は切）：武将印で手に入る陣羽織（cosmetics.js の jin_hi・jin_kon）が戦の本人に映らない不具合。
//   根：units.js の姿の表が「陣羽織は誰にも着せない」（kaito 10/24）で haori を 0 にし、本人の品の色も一緒に消していた。その上、本人の 9 月の胴丸・古い人形には陣羽織の 3D の形が無い。
//   手：本人が陣羽織の品を着けた時だけ、姿に品の色を残し（units.js の一行）、陣羽織の形を持つ武将の具足の 3D の形（K705・Blender で作った陣羽織の面）へ通す。?f95hero の有り無し・=1・=2 のどれでも同じ
export const F95HAORI = typeof location !== 'undefined' && /[?&]f95haori=1(&|$)/.test(location.search);
//   12/27 夜：9 月の胴丸（hero9）の本人は位の形のまま、胴丸に合う陣羽織の形を重ねる（f95_haori.js）。武将の具足の形へ通すのは、支度で品を選んだ姿（hero9 無し＝陣羽織を重ねる胴丸が無い）だけ
const coatWant = (u, L) => F95HAORI && !!u && !!u.isPlayer && !!L && !!L.haori && !L.hero9 && !!u.look?.f95coat && (L.face == null || L.face === 'player') && !L.kosode && !L.nanban && !L.sohei && !L.honnoCloth;
const heroWant = (u, L) => !(K1834 && L && L.hero9 && k1834Kind(u?.look?.f95g ?? 0) === 3) &&   /* K1837：武将の段は 9 月の甲冑のまま（兵の形へ差し替えない） */ (F95HERO && !(F95LV === 2 && L && L.hero9) || K1828 && !!L && !L.hero9 && u?.look?.f95g <= 1 && (L.hat === 'jingasa' || L.hat === 'hachimaki')) && !!u && !!u.isPlayer && !!L && u.look?.f95g != null && (L.face == null || L.face === 'player') && !L.kosode && !L.nanban && !L.sohei && !L.kbCrest && !L.kbLac && !L.haori && !L.honnoCloth;   // 売り物の着せ替え（具足の色＝kbLac・前立＝kbCrest・陣羽織＝haori）を着けた本人は今の姿のまま（品が今まで通り映る）。旗指物と馬の毛色は体と別の物なので新しい形でも映る
export const f95Want = (u, L) => coatWant(u, L) || heroWant(u, L) || hitoLeak(u, L);
// 位の段（0 雑兵・1 足軽＝足軽の形／2・3＝侍の形／4・5＝武将の具足）。選んだ品の姿（hero9 無し）は笠・兜で決める
const kindOf = (u, L) => { if (coatWant(u, L)) return 2; const g = u.look.f95g; return L.hero9 ? (K1834 ? Math.min(2, k1834Kind(g)) : g <= 1 ? 0 : g <= 3 ? 1 : 2) : (/^kabuto/.test(L.hat || '') || (L.tier ?? 0) >= 1 ? 1 : 0); };
// 形を選ぶ間だけの写し：本人の印（isPlayer・type player）を、位に合う兵の型に読み替える。元の u は触らない
export function f95Unit(u, L) {
  if (!u.isPlayer) { const o = Object.create(u); Object.defineProperty(o, 'type', { value: 'ashigaru' }); return o; }
  const k = kindOf(u, L), o = Object.create(u);
  Object.defineProperty(o, 'isPlayer', { value: false });
  Object.defineProperty(o, 'type', { value: k === 0 ? 'ashigaru' : k === 1 ? (u.mounted ? 'cavalry' : 'samurai') : 'busho' });
  Object.defineProperty(o, 'name', { value: '' });
  if (k === 0) Object.defineProperty(o, 'mounted', { value: false });   // 馬に乗った足軽の段の本人も足軽の形のまま（乗り方は骨の曲げで、形によらない＝藤吉郎の道と同じ）
  return o;
}
export function f95Look(u, L) {
  if (!u.isPlayer) return { ...L, tier: 0, kacchu: undefined };
  const g = u.look.f95g, k = kindOf(u, L), own = !L.hero9;
  const o = { ...L, hero: false, hero9: 0, real: 0, officer: 0, kacchu: undefined, shu: 0, keb: 0, menpo: 0, menpoScan: 0, kbLac: undefined, kbBowl: undefined };
  delete o.face;
  if (k === 0) Object.assign(o, { tier: 0, sode: false, haori: 0 }, own ? { hat: /^(jingasa|hachimaki)/.test(L.hat || '') ? L.hat : 'jingasa' } : { hat: g === 0 ? 'hachimaki' : 'jingasa', armor: 0x1c1916, lacquer: 0x1c1916, hatColor: 0x1c1916, lace: 0x4a3a2a });
  else if (k === 1) Object.assign(o, { tier: 1, hat: u.mounted ? 'kabuto_m' : 'kabuto', lacquer: undefined }, own ? {} : { armor: 0x1d1d1f, lace: 0x1c1a19 });
  else Object.assign(o, { tier: 3, lacquer: undefined }, L.kbLac ? {} : { armor: 0x1c1a1a, lace: (g ?? 0) >= 5 ? 0x2e3a52 : 0x8e2f1f });   // 売り物の具足の色（kbLac）を着けていれば、その色のまま
  if (K1834 && (!own || g <= 1) && !coatWant(u, L)) Object.assign(o, k1834Look(g));   // K1834：位ごとの兜・色・持ち物（見本＝preview.js bestLook と同じ表）
  return o;
}
// ?f95eri=1：小袖の名のある男（本能寺の信長ほか）の首と手の肌を顔の日焼けに揃える（k1204_kao.js kaoZa）
export const F95ERI = typeof location !== 'undefined' && /[?&]f95eri=1(&|$)/.test(location.search);
// ?f95mukuro=1：束で描かれる亡骸の体の傾きを、束が焼いた録りに揃える（army_anim.js）
// K1228b（kaito 12/28「どの武将も頭と兜がかみ合っていない」・?f95kabuto=1・既定は切）：K705 の体の将の兜を、Blender が測った置き方（f95_kabuto_fit.js）で頭へ合わせる
export const F95KABUTO = typeof location !== 'undefined' && /[?&]f95kabuto=1(&|$)/.test(location.search);
export const F95MUKURO = typeof location !== 'undefined' && /[?&]f95mukuro=1(&|$)/.test(location.search);
