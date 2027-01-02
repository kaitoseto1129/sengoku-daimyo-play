// 吉田郡山城（安芸国 高田郡・いまの安芸高田市。天文九〜十年〔1540〜41〕尼子の三万を毛利元就が三千で受けた城）。12/15 kaito「全部の戦、砦とかもちゃんとなってるかな」
// 前は m01 の城が「麓の柵一本と櫓三つ」だけで、籠城の城に見えなかった。
// 手本と出所：国指定史跡「毛利氏城跡 郡山城跡」（郡山の全山に二百七十余の曲輪。元就の頃の城は南東の尾根の旧本城から全山へ広がった）
//   安芸高田市の解説 https://www.akitakata.jp/ja/shisei/section/kyouiku/bunka/ ・文化遺産オンライン「毛利氏城跡」・docs/books/master_shiro.md（土の城＝土塁と空堀に柵・冠木門・物見櫓）。
//   石垣と白壁は出さない（郡山の石垣は輝元の代の物）。曲輪の数・広さは戦の広さに合わせて三段に縮めた推定（docs/forts_1215.md）。
// 座標は m01 の広げた後の (0,-83.2) を原点にした局所の値。尼子の寄せは南（+z）の麓から。大手は南の麓（GATE＝広げた後の (0,-6.4) の奥）。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const KORIYAMA_PLAN = {
  mon: 'mori', name: '吉田郡山城', type: 'yama', year: 1540, lifeDense: 0.5, lifeNoFlags: true,
  kuruwa: [
    { id: 'hon', name: '本丸', level: 6, wall: 'saku', hp: 800, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: rect(-22, 22, -66, -32), gapAt: [[0, -32]], gapW: 9 },
    { id: 'ni', name: '二の丸', level: -2, wall: 'saku', hp: 600, kind: 'ni', capacity: 60, fallbackTo: 'hon', defenseValue: .8,
      poly: rect(-34, 34, -32, 13.2), gapAt: [[0, -32], [0, 13.2], [-34, -8], [34, -8]], gapW: 9 },
    { id: 'san', name: '三の丸（大手曲輪）', level: -12, wall: 'saku', hp: 500, kind: 'ni', capacity: 70, fallbackTo: 'ni', defenseValue: .6,
      poly: rect(-50, 50, 13.2, 70.4), gapAt: [[0, 13.2], [0, 70.4], [-32, 70.4], [32, 70.4], [-50, 40], [50, 40], [-50, 60], [50, 60]], gapW: 12 },   // 籠城の段の持ち場（本人の出る所・曲輪の端・櫓の下・夜の木戸）は皆この曲輪。打って出る道のため口を多く
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [0, 70.4], rot: 0, w: 12, role: 'ote', maxFlow: 10, fireResistance: .35 },
    { id: 'ni', name: '二の丸の木戸', from: 'san', to: 'ni', kind: 'hira', gate: 'kabuki', at: [0, 13.2], rot: 0, w: 9, maxFlow: 8 },
    { id: 'hon', name: '本丸の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: [0, -32], rot: 0, w: 9, maxFlow: 8 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, 90], [0, 70.4], [0, 13.2], [0, -32], [0, -50]] }],
  hori: [
    { kind: 'karabori', pts: [[-40, -68], [-24, -70]], w: 3.5, deep: 2.5 },   // 本丸の裏の堀切
    { kind: 'karabori', pts: [[24, -70], [40, -68]], w: 3.5, deep: 2.5 },
  ],
  yagura: [{ id: 'ote_w', kind: 'monomi', at: [-25.6, 60.8], rot: 0 }, { id: 'ote_e', kind: 'monomi', at: [25.6, 60.8], rot: 0 }, { id: 'hon', kind: 'monomi', at: [14, -56], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-4, -50], w: 12, d: 6, rot: 0, door: 1, name: '元就の館', where: '本丸の館の奥' },
};
