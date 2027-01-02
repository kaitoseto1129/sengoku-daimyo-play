// 12/31 04 UTC クラウドさ K1756-94 田野：長柄の四割が歩く間に肩へ担ぐ斜めの運び（焼いた兵 crowd_vat.js・骨の兵 army_anim.js carrySway で同じ者）。?k1231sh=0 で前
export const K1231SH = !(typeof location !== 'undefined' && /[?&]k1231sh=0(&|$)/.test(location.search));
export const shPick = (id) => K1231SH && id >= 0 && ((id * 0.7717) % 1) < 0.4;
