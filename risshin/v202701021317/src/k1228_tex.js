// 12/28 1.14 桶狭間の攻めの段の絵の記憶（docs/specs/teishutsu_114_1228.md・実機 glTex 126MB で WebContent が落ちた）：絵の置き場を減らす直しの旗を一か所に。
//   束 ?f84open=1 の中だけで効く（?f84open=0 で前）。?k1228tx=0 でこの直しだけ全部切る・?k1228txx=<名,名> で一つずつ切る（割る照らし用）
const q = typeof location !== 'undefined' ? location.search : '';
const ON = /[?&]f84open=1(&|$)/.test(q) && !/[?&]k1228tx=0(&|$)/.test(q);
const X = new Set((/[?&]k1228txx=([\w,]+)/.exec(q)?.[1] || '').split(','));
export const K1228TX = (name) => ON && !X.has(name);
