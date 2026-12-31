// 12/28（「出陣前の背景が全部この画像だから戦いによって変えて。城とか武将の顔とか」）：出陣の下知の後ろの絵を戦ごとに変える
//   根：城の無い野戦（下の MAKU・約80戦）は assets/shiro が全部「敵の本陣の陣幕」で、どの戦も同じ絵に見えた。
//   ①合戦図のある戦はその絵（BYOBU）②城の戦はその城（assets/shiro）③野戦はその戦の場面（assets/story、無ければ assets/thumbs）。
//   左に味方・右に敵の将（ゲームの 3D の武将の写し・K1562。AI の絵は使わない＝K1672）。合戦図の戦は絵の中に両将がいるので将は足さない。?k1228bg=0 で前
export const SBG = !(typeof location !== 'undefined' && /[?&]k1228bg=0(&|$)/.test(location.search));
const u = (p) => new URL(`../assets/${p}`, import.meta.url).href;
const KAWA = 'byobu/kawanakajima.jpg';
export const BYOBU = { d01_kawanakajima: KAWA, u05_hachimanbara: KAWA, if08_kawanakajima: KAWA };
const MAKU = new Set('anegawa c01_nagahama c03_shimanto c04_nakatomi c07_hetsugi c09_koseki c11_yanagare c13_hiketa c15_yao d03_mimasetoge d07_mikatagahara d13_toriitoge domyoji e01_soma e03_hitotoribashi e04_koriyama e05_suriagehara e06_odawara e10_domyoji h03_kokufudai h05_mimase h06_kanna h07_wakamiko h10_odawara_h h11_kokufudai1 h14_numajiri i02_azukizaka1 i04_azukizaka2 i14_satta if07_takamatsu if10_shizugatake if13_sekigahara if14_sekigahara if15_osaka k02_kawada k04_kuisegawa k06_sekigahara k12_kashii k13_domyoji k14_yao_wakae k16_secret m02_oshikibata m03_itsukushima m04_susuma m06_tachibana m10_takamatsu m11_arita m13_fube m14_tottori mikatagahara moribe s01_kizakibaru s02_mimikawa s03_okitanawate s04_iwaya s05_hetsugi s07_sacheon s08_sekigahara s09_iwatsurugi s11_hishikari s15_satsuma sekigahara t01_yamazaki t06_hetsugi t12_odawara tedorigawa u01_fuse u02_saigawa u03_uenohara u06_ikunoyama u07_shiozaki u10_shiritarezaka u12_tedorigawa'.split(' '));
const SAME = { sekigahara: 'k06_sekigahara', domyoji: 'k13_domyoji' };   // 同じ戦場の別の章の場面を借りる
// 敷く絵の候補（前から順に、読めた物を使う）
export function sbgPics(id, before) {
  if (BYOBU[id]) return [u(BYOBU[id]), before];
  if (!MAKU.has(id)) return [before];
  const k = SAME[id] || id;
  return [u(`story/${k}.webp`), u(`thumbs/${k}.webp`), before];
}
export const loadFirst = async (list) => { for (const s of list) if (s && await new Promise((r) => { const m = new Image(); m.onload = () => r(true); m.onerror = () => r(false); m.src = s; })) return s; return null; };
// 両軍の将。大将の写しが無い・左右が同じ形になる時は、その備の次の将
export async function sbgFaces(id) {
  if (BYOBU[id]) return [];
  const [{ BATTLE_DETAIL }, P] = await Promise.all([import('./battle_detail_data.js'), import('./online/portrait_art.js')]);
  const s = BATTLE_DETAIL[id]?.s || [], have = await P.portraits(), used = new Set(), out = [];
  for (const side of s.slice(0, 2)) {
    let hit = null;
    for (const n of [side.k, ...(side.g || [])]) {
      const pid = n && P.portraitIdOf(n), src = pid && have.has(pid) && P.portraitSrc(pid);
      if (src && !used.has(src)) { used.add(src); hit = { name: n, src }; break; }
    }
    out.push(hit);
  }
  return out;
}
const CSS = `.k1228f{position:absolute;bottom:0;width:min(29vw,calc(50vw - 250px));min-width:130px;height:min(78vh,48vw);background:center bottom/contain no-repeat;filter:brightness(.82) drop-shadow(0 0 14px rgba(0,0,0,.6));-webkit-mask-image:linear-gradient(#000 62%,transparent 96%);mask-image:linear-gradient(#000 62%,transparent 96%)}
.k1228f.l{left:max(0px,env(safe-area-inset-left,0px))}.k1228f.r{right:max(0px,env(safe-area-inset-right,0px));transform:scaleX(-1)}
@media (max-width:700px){.k1228f{display:none}}`;
export function sbgFaceEls(faces) {
  if (!document.getElementById('k1228f-css')) { const c = document.createElement('style'); c.id = 'k1228f-css'; c.textContent = CSS; document.head.appendChild(c); }
  return faces.map((f, i) => { if (!f) return null; const e = document.createElement('div'); e.className = `k1228f ${i ? 'r' : 'l'}`; e.dataset.name = f.name; e.style.backgroundImage = `url("${f.src}")`; return e; }).filter(Boolean);
}
