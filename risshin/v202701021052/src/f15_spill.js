// 12/12 F15 ?f15spill（司令塔の手・上田 t32 の敵 14 人）：霧の手前の帯で、今の体で描く 24 人の枠から漏れた兵を隠したままにしない。
//   units.js が漏れた兵を list に積み、crowd_vat.js の vatDraw がその兵を束（焼いた動き・遠い形）で描く。束に載れない兵には vatNo を付け、
//   次のコマから units.js が今の体で描く。units.js と crowd_vat.js の輪の読み込みを避けるための置き場
// 12/12 司令塔の判断で既定入り（?f15spill=0 で前）
export const F15SPILL = typeof location === 'undefined' || !/[?&]f15spill=0(&|$)/.test(location.search);
// 12/29 T14（?t14sp=0 で前）：列を描く時でなく、次の兵の一回り（units.js の frameNo++）の始めに空ける。
//   描く回数は兵の一回りより多い事がある（札・間で時が止まっている時、近づく試しの見張りの撮り直し）。描くたびに空けていて、二回目から枠漏れの兵が束から抜けて消えた
export const T14SP = typeof location === 'undefined' || !/[?&]t14sp=0(&|$)/.test(location.search);
export const SPILL = { list: [], drawn: 0, body: 0 };
