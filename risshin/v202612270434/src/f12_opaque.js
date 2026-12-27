// 12/19〜20 F12（1.11 透ける兵・kaito K159「どんな時も透けさせない」）：近い味方・旗・得物・地の得物を半透明にしない旗 ?f12opaque=1（既定は切）。
//   player.js・player_view.js・units.js・army_ground.js が F12O.on を見る。道具（prototype/tools/_f12_yari_same.mjs）は同じ頁の中で F12O.on を替えて、同じコマの切と入を並べる
export const F12O = { on: typeof location !== 'undefined' && /[?&]f12opaque=1(&|$)/.test(location.search) };
