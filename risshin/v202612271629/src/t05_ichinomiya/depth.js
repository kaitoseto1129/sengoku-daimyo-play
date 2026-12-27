// 一宮城の陣立て（docs/generals_toyo_toku_1108.md の 8）。総大将は秀長（秀吉と混同しない）。
// 一宮城を囲む手だけを置く。讃岐・伊予や岩倉・脇の別方面は使番の知らせで伝える。
// 本陣の近くに軽い旗本を重ねず、秀長の本物の隊に結ぶ。各手の人数は総勢五万に合わせた遊びの推定。
import { wideOf } from '../field_wide.js';
const WK = wideOf('t05_ichinomiya');   // 12/09 クラウドす K834：河原と大手の麓の手は戦場と同じ倍（城山の上は絵図のまま）
const wp = (x, z) => ({ x: x * WK, z: z * WK });
const F = (k) => (rt) => rt.flags[k];
export const depth = {
  A: { name: '羽柴', facing: 0, honjin: wp(52, -166), mpu: 5, formation: '鶴翼', terrain: 'mountain', flag: 'toyotomi', armor: 0x2b2723, uma: 'fukube', openAt: 9999, attrition: 0,
    sonae: [
      { id: 'masakatsu', layer: 'sakite', wing: 'left', men: 2000, taisho: '蜂須賀正勝', flag: 'hachisuka', bind: F('masakatsu') },
      { id: 'kanbei', layer: 'ichi', wing: 'left', men: 3000, taisho: '黒田官兵衛', flag: 'kuroda', bind: F('kanbei') },
      { id: 'iemasa', layer: 'ichi', wing: 'left', men: 3000, taisho: '蜂須賀家政', flag: 'hachisuka', bind: F('iemasa') },
      { id: 'ote', layer: 'ichi', wing: 'right', men: 15000, taisho: '', at: wp(150, -10), hold: true },
      { id: 'todo', layer: 'ni', wing: 'right', men: 10000, taisho: '藤堂高虎', at: wp(230, -120), hold: true },
      { id: 'masuda', layer: 'yobi', wing: 'right', men: 9000, taisho: '増田長盛', at: wp(250, -200), hold: true },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 8000, taisho: '羽柴秀長', bind: F('honjin') },
    ] },
  // 長宗我部方（docs/fujin/t05_ichinomiya.md）：城将 谷忠澄・江村親俊、城兵およそ九千。城山の尾根に沿って置く。開城で fallB
  B: { name: '長宗我部', facing: Math.PI, honjin: { x: 0, z: 124 }, mpu: 5, formation: '長蛇', terrain: 'mountain', flag: 'chosokabe', armor: 0x2b2420, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'emura', layer: 'ichi', wing: 'left', men: 1500, taisho: '江村親俊', bind: F('emura') },
      { id: 'tani', layer: 'honjin', wing: 'center', men: 3000, taisho: '谷忠澄', at: { x: 6, z: 124 }, hold: true },
      { id: 'higashi', layer: 'ichi', wing: 'right', men: 2500, taisho: '', at: { x: 52, z: 112 }, hold: true },
      { id: 'ote', layer: 'sakite', wing: 'right', men: 2000, taisho: '', at: wp(160, 92), hold: true },   // 東の大手の組み合い（addClash）の後ろ
    ] },
  honjinView: { A: false, B: false },   // 秀長の本陣は戦のファイルが作る
};
