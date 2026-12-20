// K675 Sanae：nearestEnemy の篩（filter）で、よく使う形を作り置きにする。
//   前は呼ぶたびに (o) => !this.wallBetween(u.pos, -1, o.pos) の閉包を作り、兵ごと・毎コマ JSC（iPhone の WebKit）の山に閉包が生まれていた。
//   nearestEnemy は filter(o, u, army) で呼ぶので、ここの札は呼び手の u と army を引数で受ける（答えは前の閉包と同じ）
export const NE_OPEN = (o, u, army) => !army.wallBetween(u.pos, -1, o.pos);
export const NE_OPEN_TEAM = (o, u, army) => !army.wallBetween(u.pos, u.team, o.pos);
export const NE_STAND_OPEN = (o, u, army) => !o.fleeing && !army.wallBetween(u.pos, -1, o.pos);
export const NE_STAND_OPEN_TEAM = (o, u, army) => !o.fleeing && !army.wallBetween(u.pos, u.team, o.pos);
// 川に浅瀬（fords）があるか：前は walkable・steer などで呼ぶたびに (st) => st.fords?.length の閉包を作っていた（毎歩・兵ごと）
export const HAS_FORDS = (st) => st.fords?.length;
// 12/16 Kaito（『Game Programming Patterns』Object Pool の手・docs/books/game_prog_patterns_ireta.md）：
//   army_think.js に残っていた、u と army だけを見る篩の閉包を作り置きへ（答えは前の閉包と同じ。兵ごとに呼ぶたび閉包を作らない）
export const NE_FOE = (o) => !o.isStruct;
export const NE_FOE_UP = (o) => !o.isStruct && !o.fleeing;
export const NE_FOE_STAND = (o) => !o.isStruct && !o.fleeing && !o.civ;
export const NE_FOE_LIVE = (o) => !o.isStruct && !o.civ && !o.fleeing && !o.noTarget;
export const NE_FOE_LEVEL2 = (o, u) => !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 2;
export const NE_FOE_NOPL_LEVEL2 = (o, u) => !o.isPlayer && !o.fleeing && !o.civ && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 2;
export const NE_FOE_CLOSE = (o, u) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.8;
export const NE_FOE_CLOSE_OPEN = (o, u, army) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.8 && !army.wallBetween(u.pos, -1, o.pos);
export const NE_FOE_STAND_OPEN = (o, u, army) => !o.isStruct && !o.fleeing && !army.wallBetween(u.pos, -1, o.pos);
export const NE_FOE_RANK2 = (o, u) => !o.isPlayer && !o.fleeing && !o.civ && !o.isStruct && !o.noTarget && !o.isLord && Math.abs(o.pos.y - u.pos.y) < 2;
