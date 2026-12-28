// 12/12 F15 ?f15spill（司令塔の手・上田 t32 の敵 14 人）：霧の手前の帯で、今の体で描く 24 人の枠から漏れた兵を隠したままにしない。
//   units.js が漏れた兵を list に積み、crowd_vat.js の vatDraw がその兵を束（焼いた動き・遠い形）で描く。束に載れない兵には vatNo を付け、
//   次のコマから units.js が今の体で描く。units.js と crowd_vat.js の輪の読み込みを避けるための置き場
// 12/12 司令塔の判断で既定入り（?f15spill=0 で前）
export const F15SPILL = typeof location === 'undefined' || !/[?&]f15spill=0(&|$)/.test(location.search);
export const SPILL = { list: [], drawn: 0, body: 0 };
