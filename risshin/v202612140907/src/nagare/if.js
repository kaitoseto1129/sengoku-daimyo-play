// K793 流れ帳の出来事（もしも編・勝敗は決めつけない）。生まれ：docs/sen_nagare/<戦id>.md。読み手：prototype/src/nagare_houses.js
export const NAGARE_IF = {
  if01_nagashino: [
    {key: "ifS", on: -1, t: 50, say: ["物見", "南の徳川の陣が妙に静かじゃ。筒先がどちらを向いておるのか……", 3.4]},
    {key: "ifS", on: 2, t: 20, say: ["使番", "鳶ノ巣山へ回るはずの酒井忠次の手が、出ておらぬ由！", 3.4], fx: "hora"},
    {key: "ifS", on: 4, t: 10, say: ["物見", "武田の陣でも騒いでおる……徳川の寝返りを、武田も全ては知らなんだか", 3.4], fx: "toki"}],
  if13_sekigahara: [
    {key: "ifS", on: -1, t: 60, say: ["物見", "松尾山の小早川、まだ旗を動かさぬ。どちらに付く気か……", 3.4]},
    {key: "ifS", on: 3, t: 15, say: ["使番", "大谷吉継の陣から鬨の声！　小早川と並んで押して来る！", 3.4], fx: "toki"},
    {key: "ifS", on: 5, t: 10, say: ["使番", "福島正則殿の手、宇喜多の前でなお踏みとどまっておる！", 3.4], fx: "hora"}],
};
