import { OY } from './yashi.js';
import { clearedIds } from '../cleared.js';
// 桶狭間の十五分の構成で足した目標の字（右上の一行・目標の札・stages.js・goals5.js で同じ字を使う）
// 11/17 クラウド kaito2 K365：右上の札（携帯 874×402）で二行に割れ、末が「破…」と切れた。場所と行いだけの短い一行に
// 12/30 K1832 ③④（自分がやったから戦が動く・前の戦から話がつながる）：台詞の数は増やさず、本人が討った時・稲生に勝った後だけ中身を替える。?k1832m=0 で前
const K1832 = !/[?&]k1832m=0(&|$)/.test(globalThis.location?.search || '');
export const mine = (rt, key) => K1832 && !rt.G?.lord && rt._own89?.key === key && rt._own89.have > 0;
export const afterInou = (rt) => { try { return K1832 && !rt.G?.lord && [...(clearedIds() || [])].includes('inou'); } catch (e) { return false; } };
export const GOALS15 = {
  zenei: '雨宿りの今川の鉄砲衆を討て',   // kaito_play_1211 三十八：「林の」と書くのに近くに林が無かった。場所でなく雨宿りの姿で言う
  nida: '山の麓の陣を破れ',
  ii: '井伊直盛の備えを破れ',
  saka: OY ? '矢の坂で倒れた弥七を救え' : '幕の下の坂で旗本の弓組を討て',
};
