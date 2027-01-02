// 長島の段の任務の字（八つ）。12/25 改修15：nagashima/advance.js から字を変えずに移した。stages.js が起動で読むので、
//   ここには import を足さない（advance.js を起動で読むと b_depth → b_nagashinojo → b_mid → b_sekigahara まで付いて来た）。
//   静的な import は旗で戻せない。戻すのはこの commit の打ち消し。
export const ADV_MISSIONS = [
  '岸の堤に上がり、輪中と砦を見よ',
  '前方の堤を確保せよ',
  '堤の先の砦を制圧せよ',
  /[?&]k0102ng=0(&|$)/.test(globalThis.location?.search || '') ? '舟着場を取り、水路を確保せよ' : '舟着場へ下り、門徒の舟の綱を切れ',   // 1/02 競4-2（nagashima/tsuna.js）
  '在所の入口で門徒を退けよ',   // 11/17 クラウド kaito2 K365：数（10/17）が付くと右上の札で二行に割れた。短く
  '南の舟入りを封鎖せよ',
  '南の舟入りで門徒の突破を止めよ',
  '南の堤で中江・屋長島の火を見届けよ',   // 12/11 kaito 実機 18「〜を歩け」は意味が分からない
];
