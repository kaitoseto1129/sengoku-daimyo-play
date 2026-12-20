// 12/09 クラウドわ（おかしい所 1000「史実」の根：150 朝比奈泰朝・243 日根野弘就・351/352 磯野員昌・629 上杉景勝・844 酒井忠次）：
//   戦で死んでいない名のある将が、布陣の表・陣立て・備の大将の名で立った本物の将として斬られ「〇〇 討ち死に」と出ていた。
//   戦の定義の survives（その戦を生き延びる将）は一部の戦にしか無く、初めて打たれた時にしか効かず、筋書きの倒し（kill）では効かなかった。
//   ここは「どの戦でも討ち死にしていない将」の表（没年は病・自害・刑死・戦の外）。名の一部（「酒井忠次・本多忠勝」の片方）でも当たる。
//   総大将（isTaisho）・もしも編（if〜）・オンラインには効かせない。任務で討つ将（house_steps の boss の井伊直政など）は入れない。
//   戦ごとに外す時は def.histDieOk = ['名']。?histsv=0 で前（戦の survives だけ・初めて打たれた時だけ）
export const HIST_SV = typeof location === 'undefined' || !/[?&]histsv=0(&|$)/.test(location.search);
const NO_BATTLE_DEATH = new Set([
  '磯野員昌', '朝比奈泰朝', '日根野弘就', '上杉景勝', '酒井忠次', '本多忠勝', '榊原康政', '石川数正', '丹羽長秀', '前田利家', '直江兼続',
  '滝川一益', '佐久間信盛', '稲葉良通', '蜂須賀正勝', '黒田孝高', '福島正則', '加藤清正', '細川忠興', '黒田長政', '藤堂高虎', '伊達政宗',
  '毛利輝元', '小早川隆景', '吉川元春', '島津義弘', '島津義久', '長宗我部元親', '宇喜多秀家', '真田昌幸', '真田信之',
]);
const pure = (n) => String(n || '').replace(/（.*?）|\(.*?\)/g, '').replace(/^足軽 /, '').trim();
function inList(def, name) {
  const parts = pure(name).split(/[・、]/);
  for (const p of parts) {
    const s = p.trim();
    if (!s) continue;
    if (def?.survives?.includes(s)) return true;
    if (HIST_SV && NO_BATTLE_DEATH.has(s) && !def?.histDieOk?.includes(s) && def?.battleId && !/^if\d/.test(def.battleId)) return true;
  }
  return false;
}
// その将は刃で倒れず手傷で退くか（名ごとに一度だけ調べて覚える）。def は Army の world.def
export function histSurvives(def, u) {
  if (!u || !u.name || u.isPlayer || u.civ || u.isStruct || u.type === 'dummy') return false;
  if (u._hsvN === u.name) return u._hsv;
  u._hsvN = u.name;
  const exact = def?.survives?.includes(u.name);
  u._hsv = exact || (HIST_SV && !u.isTaisho && !u.oTaisho && !u.isLord && inList(def, u.name));
  return u._hsv;
}
