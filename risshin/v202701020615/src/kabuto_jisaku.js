// K1840（kaito 12/29「大名は自分で兜作れるように、」）：位が大名になった本人だけ、鉢の形・前立・漆・威の四つを選んで自分の兜を作る。
//   姿は player.js playerLook の一か所で添える（look.myKb）。humans_armor.js の kabutoStyle がそれを読み、形は置き場に在る兜（ワット館のスキャンの鉢と、今ある前立）だけ。戦のファイルは触らない
//   控えは見た目の品（cosmetics.js の risshin_wear）と同じく、保存とは別の鍵。state.js の save/load/migrate には触らない。?k1840=0 で前
//   売り物との分け方（docs/specs/k1838_kabuto_1229.md）：売っている前立三つと朱・金の漆は、買った人・もらった人の時だけ並ぶ。無料で選べるのは売り物に無い形と色だけ
import { worn, wear, unwear, owns, lookById } from './cosmetics.js';
import { gearStep } from './player.js';
import { K1861, EGAKU, GAZOU, fromSix, tadasu, tsumeru, maeOf, mijikai, newTachi } from './k1861_jiyu.js';   // 自由な色・重ねた飾り・描いた前立

export const K1840 = typeof location === 'undefined' || !/[?&]k1840=0(&|$)/.test(location.search);
export const KABUTO_KEY = 'risshin_kabuto';
// 鉢（humans_armor.js kbBowlGeo の型。'' は二十枚張の星兜＝スキャンのまま）。名のある武将だけの形（清正の長烏帽子・秀久の編笠・氏郷の鯰尾）は入れない
export const BOWLS = [
  { id: 'suji', name: '筋兜', en: 'Ridged bowl' }, { id: 'hoshi', name: '星兜', en: 'Riveted bowl' }, { id: 'zunari', name: '頭形', en: 'Plain round bowl' },
  { id: 'momo', name: '桃形', en: 'Peach-shaped bowl' }, { id: 'toppai', name: '突盔形', en: 'Pointed bowl' }, { id: 'eboshi', name: '烏帽子形', en: 'Court-cap bowl' },
  { id: 'zukin', name: '頭巾形', en: 'Hood-shaped bowl' }, { id: 'nagaebo', name: '長烏帽子', en: 'Tall court-cap bowl' },   // K1863 家康の角頭巾形・清正の長烏帽子形
];
// 前立：item は売り物の品（cosmetics.js の id）。買った人だけに並び、選ぶとその品を着ける
export const CRESTS = [   // 先頭の九つは K1844：kaito の兜の写真六枚を手本に Blender で作った形（k1844_maedate.js）
  { id: 'kuwa_wide', name: '大鍬形', en: 'Great horns' }, { id: 'kuwa_mon', name: '鍬形に紋の丸', en: 'Horns and family crest' }, { id: 'kuwa_ken', name: '三鍬形', en: 'Horns and blade' }, { id: 'tsuki_hi', name: '月と日', en: 'Moon and sun' }, { id: 'shikami', name: '獅噛に金の角', en: 'Gold beast and horns' }, { id: 'shika', name: '金の鹿角', en: 'Gold antlers' }, { id: 'mika_naga', name: '片長の三日月', en: 'Long-tipped moon' }, { id: 'shikami_ki', name: '木彫りの獅噛', en: 'Carved beast and horns' }, { id: 'kuwa_sun', name: '日の丸に鍬形', en: 'Horns and sun disc' },
  { id: 'chou', name: '黒い大蝶', en: 'Great black butterfly' }, { id: 'togari', name: '尖り兜', en: 'Tall pointed helmet' }, { id: 'shida', name: '金の歯朶', en: 'Gold fern' }, { id: 'ai', name: '愛の字', en: 'Character for love' }, { id: 'hane', name: '黒い長羽根', en: 'Long black plumes' }, { id: 'kurikara', name: '倶利伽羅の剣', en: 'Tall Kurikara sword' }, { id: 'sazae', name: '金の栄螺', en: 'Gold turban shell' }, { id: 'tako', name: '金の蛸', en: 'Gold octopus' }, { id: 'mukade', name: '金の百足', en: 'Gold centipede' },   // K1850：aimi の変わり兜の写真 11 枚を手本に（k1850_kawari.py）
  { id: 'ougyu', name: '大水牛', en: 'Great buffalo horns' }, { id: 'ichinotani', name: '一の谷', en: 'Cliff of Ichinotani' }, { id: 'baran', name: '馬藺', en: 'Iris-leaf fan' }, { id: 'hinomaru', name: '長烏帽子に日の丸', en: 'Tall cap with red suns' },   // K1863 二つ目の束（tools/k1863_kata.py）
  { id: 'feather', name: '鳥の羽', en: 'Feathers' }, { id: 'bull', name: '水牛の角', en: 'Buffalo horns' }, { id: 'sankoken', name: '三鈷剣', en: 'Vajra sword' }, { id: 'hishi', name: '菱', en: 'Diamond' }, { id: 'none', name: '前立なし', en: 'No crest' },
 
  { id: 'mika', name: '三日月', en: 'Crescent moon', item: 'mika' }, { id: 'tentsuki', name: '天衝', en: 'Twin spires', item: 'tentsuki' }, { id: 'nichiR', name: '日輪', en: 'Red sun', item: 'nichi' },
];
// 漆（humans_armor.js の KB_LAC の鍵）。朱と金は売り物の具足の色なので、持っている人だけ
export const LACS = [
  { id: 'kuro', name: '黒漆', en: 'Black lacquer', css: '#1b1613' }, { id: 'sabiS', name: '錆地', en: 'Rust iron', css: '#5a4838' }, { id: 'kon', name: '濃紺', en: 'Dark blue lacquer', css: '#26304a' },
  { id: 'sei', name: '青漆', en: 'Green lacquer', css: '#33483a' }, { id: 'tame', name: '溜塗', en: 'Red-brown lacquer', css: '#4a2418' },
  { id: 'shu', name: '朱漆', en: 'Vermilion lacquer', css: '#9c2b1a', item: 'aka' }, { id: 'kin', name: '金箔押', en: 'Gold leaf', css: '#c09a4a', item: 'kin' },
];
export const LACES = [
  { id: 'aka', name: '紅糸', en: 'Red cords', hex: 0xb02a1c }, { id: 'kuro', name: '黒糸', en: 'Black cords', hex: 0x1c1a1a }, { id: 'kon', name: '紺糸', en: 'Navy cords', hex: 0x2a3c66 },
  { id: 'shiro', name: '白糸', en: 'White cords', hex: 0xe4dfcc }, { id: 'moegi', name: '萌黄糸', en: 'Green cords', hex: 0x5c7a34 }, { id: 'murasaki', name: '紫糸', en: 'Purple cords', hex: 0x5a3568 }, { id: 'cha', name: '茶糸', en: 'Brown cords', hex: 0x6a4526 },
];
// K1844：吹返しの形と、金物（前立・覆輪・紋）の色。前の控えには無いので、無ければ先頭
export const FUKI = [{ id: 'maru', name: '丸い吹返し', en: 'Rounded side plates' }, { id: 'oo', name: '大きく開いた吹返し', en: 'Wide side plates' }];
export const KANE = [{ id: 'kin', name: '金の金具', en: 'Gold fittings', css: '#e2b34e' }, { id: 'gin', name: '銀の金具', en: 'Silver fittings', css: '#cfd5dc' }];
export const PARTS = { bowl: BOWLS, fuki: FUKI, kane: KANE, crest: CRESTS, lac: LACS, lace: LACES };
export const choices = (k) => PARTS[k].filter((x) => !x.item || owns(x.item));
const has = (k, id) => choices(k).some((x) => x.id === id);

// K1861：控えの j を今の持ち物で正す。後から武具屋で着けた前立・具足の漆は、前と同じくそちらが勝つ
const hasCrest = (id) => id !== 'none' && has('crest', id);
function jiyuNow(o) {
  const j = tadasu(o.j, hasCrest); if (!j) return null;
  const w = worn('crest'), a = worn('armor'), n = { bowl: has('bowl', o.bowl) ? o.bowl : 'suji', fuki: o.fuki === 'oo' ? 'oo' : 'maru', kane: 'kin', lac: 'kuro', lace: 'aka', j };
  if (w && maeOf(j) !== w.look.kbCrest) j.k = [newTachi('mae', w.look.kbCrest), ...j.k.filter((t) => t.p !== 'mae')];
  if (a?.look.kbLac && a.id !== o.armor) { const s = fromSix({ lac: a.look.kbLac }, 0); for (let i = 0; i < 3; i++) { j.c[i] = s.c[i]; j.q[i] = s.q[i]; } }
  n.crest = maeOf(j); return n;
}
// 今の兜（六つの値だけの前の控えも）を、自由に直せる形へ
export function jiyuKabuto(o) {
  const b = { bowl: o.bowl, fuki: o.fuki || 'maru', kane: 'kin', lac: o.lac || 'kuro', lace: o.lace || 'aka' };
  return { ...b, j: JSON.parse(JSON.stringify(o.j || tadasu(fromSix(o, (LACES.find((x) => x.id === o.lace) || LACES[0]).hex), (k) => k !== 'none'))) };
}
// 兜を三つまで取っておく棚（かぶっている兜とは別の鍵）
const TANA_KEY = 'risshin_kabuto_tana';
export function tana() { try { const t = JSON.parse(localStorage.getItem(TANA_KEY) || 'null'); return { i: [0, 1, 2].includes(t?.i) ? t.i : 0, v: [0, 1, 2].map((k) => { const o = t?.v?.[k], j = o && tadasu(o.j, hasCrest); return j ? { bowl: has('bowl', o.bowl) ? o.bowl : 'suji', fuki: o.fuki === 'oo' ? 'oo' : 'maru', kane: 'kin', lac: 'kuro', lace: 'aka', j } : null; }) }; } catch (e) { return { i: 0, v: [null, null, null] }; } }
export function saveTana(t) { try { localStorage.setItem(TANA_KEY, JSON.stringify({ i: t.i, v: t.v.map((o) => o && { bowl: o.bowl, fuki: o.fuki, j: tsumeru(o.j) }) })); return true; } catch (e) { return false; } }

export const isDaimyo = (G) => K1840 && !!G && !G.lord && gearStep(G).g >= 5;
let trying = null;   // 作る画面の間だけの組み合わせ（決めるまで控えに書かない）
export const setTrying = (o) => { trying = o; };
function stored() { try { const o = JSON.parse(localStorage.getItem(KABUTO_KEY) || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
// 今の兜（作っていなければ null）。着けている売り物の前立が先＝後から武具屋で着けても値打ちが消えない。持っていない物は黒漆・前立なしに
export function myKabuto() {
  if (trying) return trying;
  const o = stored(); if (!o) return null;
  if (K1861 && o.j) { const n = jiyuNow(o); if (n) return n; }
  const w = worn('crest'), a = worn('armor');   // 兜を決めた後に着け替えた具足の品は、兜の漆もその色に（買った具足の値打ちを消さない）
  return { bowl: has('bowl', o.bowl) ? o.bowl : 'suji', crest: w ? w.look.kbCrest : has('crest', o.crest) ? o.crest : 'none', lac: a?.look.kbLac && a.id !== o.armor ? a.look.kbLac : has('lac', o.lac) ? o.lac : 'kuro', lace: has('lace', o.lace) ? o.lace : 'aka', fuki: o.fuki === 'oo' ? 'oo' : 'maru', kane: o.kane === 'gin' ? 'gin' : 'kin' };
}
// まだ作っていない人の始まり：今の姿（着けている品の前立・具足の漆）から
export function firstKabuto() { return { bowl: 'suji', crest: worn('crest')?.look.kbCrest || 'kuwa_wide', lac: worn('armor')?.look.kbLac || 'kuro', lace: 'aka', fuki: 'maru', kane: 'kin' }; }
export const kabutoSig = (o) => (o?.j ? 'j' + mijikai({ ...o.j, h: o.bowl + '.' + o.fuki }) : o ? [o.bowl, o.crest, o.lac, o.lace, o.fuki || 'maru', o.kane || 'kin'].join('.') : '');
// 決める。売り物の前立はその品を着け、ほかの前立なら品を外す（持っている事は変わらない）
export function saveKabuto(o) {
  if (o.j) o = { ...o, crest: [EGAKU, GAZOU].includes(maeOf(o.j)) ? 'kuwa_wide' : maeOf(o.j), kane: (o.j.c[3] & 255) >= (o.j.c[3] >> 16) ? 'gin' : 'kin', j: tsumeru(o.j) };   // crest・kane＝前の画面（?k1861=0）で見える代わりの前立
  try { localStorage.setItem(KABUTO_KEY, JSON.stringify({ ...o, armor: worn('armor')?.id || '' })); } catch (e) { return false; }
  const c = CRESTS.find((x) => x.id === (o.j ? maeOf(o.j) : o.crest));
  return (c?.item ? wear(c.item) : worn('crest') ? unwear('crest') : true) !== false;
}
// ホームの待ちの絵（K1449）は既定の兜なので、作った兜のホームの姿を一枚控えておき、次に開いた時は 3D が出るまでそれを敷く
const HOME_KEY = 'risshin_kabuto_home';
export const homePic = (G) => { try { const o = isDaimyo(G) && JSON.parse(localStorage.getItem(HOME_KEY) || 'null'); return o && o.sig === kabutoSig(myKabuto()) ? o.img : null; } catch (e) { return null; } };
export function keepHomePic(G, canvas) { const o = isDaimyo(G) && myKabuto(); if (!o || homePic(G)) return; try { localStorage.setItem(HOME_KEY, JSON.stringify({ sig: kabutoSig(o), img: canvas.toDataURL('image/webp', 0.82) })); } catch (e) { /* 控えられなければ既定の絵 */ } }
export const lookKb = (o) => ({ bowl: o.bowl, crest: o.crest, lac: o.lac, lace: (LACES.find((x) => x.id === o.lace) || LACES[0]).hex, fuki: o.fuki || 'maru', kane: o.kane || 'kin', sig: o.j && o === trying ? 'try' : kabutoSig(o), ...(o.j ? { j: o.j } : {}) });
// playerLook の終わりに添える。大名の段だけ。問屋・支度で兜の品を自分で選んでいる時は、後から選んだそちらを残す
export function kabutoLook(look, g, G) {
  if (!K1840 || g < 5 || G?.lord || !trying && G?.wearPick?.hat) return look;
  const o = myKabuto(); if (!o) return look;
  look.myKb = lookKb(o); delete look.kbCrest;   // 前立は myKb が持つ（kbCrest は体の選び方まで変えるので残さない）
  if (!String(look.hat).startsWith('kabuto')) look.hat = 'kabuto';
  look.real = 1;
  return look;
}
export { lookById };
