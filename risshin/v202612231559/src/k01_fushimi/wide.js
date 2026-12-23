// 12/09 クラウドわ K834（kaito 12/08「全ての合戦場を広く」）：伏見城の広げ方。
//   城（大手の曲輪・三の丸・二の丸・松の丸・本丸・西の丸・太鼓の丸・空堀・虎口・隅櫓・天守・本丸の裏の抜け道 z−86）と、大手門の前の土橋・竹束（z≦98）は
//   絵図のまま（箱 −62≦x≦54・−92≦z≦98 の内）。段の寄せ口（S・SW＝z116）・城の外を回る道の戻し（z97）・家康の列もそのまま。
//   箱の外（南の城下と築山・宇喜多の本陣・鍋島・長宗我部・長束・西の小早川と小西・東の毛利と吉川・南東の島津）だけを伸ばす（field_wide.js の wideBox）。
//   倍は 1.6 でなく 1.3：地面の格子の数は同じ（144）で伏見は既に地面 290（格子 4.0m）。曲輪の石垣の段と空堀を粗くし過ぎない（地面 290→320・格子 4.4m）。
//   地面の高さ・色・木の濃さは前の座標で引く（fu）。?k824=0 か ?k824=k01_fushimi で前
import { wideOf, wideBox } from '../field_wide.js';
export const FB = wideBox(wideOf('k01_fushimi') === 1 ? 1 : 1.3, { x0: -62, x1: 54, z0: -92, z1: 98 });
export const FB_HALF = FB.k > 1 ? 320 : 290;
export const FB_LIM = FB.k > 1 ? 290 : 250;
// 布陣の表の行（moves の行き先も）を写す
export const fbRow = (r) => ({ ...FB.fw(r.x, r.z), ...(r.moves ? { moves: r.moves.map((v) => (typeof v.x === 'number' && typeof v.z === 'number' ? { ...v, ...FB.fw(v.x, v.z) } : v)) } : {}) });
