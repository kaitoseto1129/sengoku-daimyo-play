// K1557 読み込みの画面の「場の紹介」の動画がある戦（tools/k1557_load_mov.mjs が assets/load_mov3 から書く。手で直さない）
// 01/02 K1676 ②（あいみ 12/27「二つとも進めてよい」）：「戦の紹介」（assets/shoukai・k1557_mov.js）のある 209 戦は load_mov3 を読む道が無いので外した（141MB→2.8MB）。
//   残すのは紹介の無い試しの四戦だけ。?k1560=0・?k1228mov=1 の時は一つ前の load_mov2 が流れる。撮り直すなら tools/k1557_load_mov.mjs（流すとこの表も書かれる）
export const LMOV3 = new Set('mvp_rojo mvp_shiro mvp_toride mvp_yasen'.split(' '));
