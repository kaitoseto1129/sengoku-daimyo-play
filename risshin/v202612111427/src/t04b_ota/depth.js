// 太田城の陣立て（docs/generals_toyo_toku_1108.md の 7）：城を輪に囲む羽柴の備。主役は築堤の軍団。
// 必須（秀長・中村一氏・仙石秀久）と出したい（小西行長・蜂須賀正勝・浅野長政）を堤の輪の外の四方に散らす。囲みは寄せない（hold）。
import { OB } from './wide.js';
const F = (k) => (rt) => rt.flags[k];
// 12/09 クラウドわ K834：囲みの備の置き所は堤の輪の外なので倍の野へ（城の内の雑賀は箱の内で前のまま）
const W = (x, z) => OB.fw(x, z);
export const depth = {
  // 11/18 クラウド act bot：表の本陣を舞台の陣幕（-18,-104・16×12）と同じ所に置くと、本陣の入れ物から立った9人が幕に詰まり一点に重なった（-12,-110）。陣幕は舞台に任せ、表の本陣は旗本の所へ
  A: { name: '羽柴', facing: Math.PI / 2, honjin: W(-18, -126), mpu: 6, formation: '方円', terrain: 'plain', flag: 'toyotomi', armor: 0x282420, uma: 'fukube', openAt: 9999, attrition: 0,
    sonae: [
      { id: 'hidenaga', layer: 'sakite', wing: 'center', men: 6000, taisho: '羽柴秀長', bind: F('friends') },
      { id: 'nakamura', layer: 'ichi', wing: 'right', men: 5000, taisho: '中村一氏', at: W(128, -44), hold: true },
      { id: 'konishi', layer: 'ichi', wing: 'right', men: 4000, taisho: '小西行長', flag: 'konishi', at: W(118, 92), hold: true },
      { id: 'asano', layer: 'ichi', wing: 'center', men: 4000, taisho: '浅野長政', flag: 'asano', at: W(-8, 138), hold: true },
      { id: 'sengoku', layer: 'ichi', wing: 'left', men: 4000, taisho: '仙石秀久', at: W(-130, 62), hold: true },
      { id: 'hachisuka', layer: 'ichi', wing: 'left', men: 5000, taisho: '蜂須賀正勝', flag: 'hachisuka', at: W(-126, -72), hold: true },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 10000, taisho: '羽柴秀吉', at: W(-18, -126), hold: true },
      { id: 'konida', layer: 'konida', wing: 'center', men: 1500, at: W(-60, -132), hold: true },
    ] },
  // 太田城の城兵（docs/fujin/t04b_ota.md）：太田左近宗正のもと雑賀の地侍と百姓およそ五千。城の囲みの中に四つ。開城で fallB
  B: { name: '雑賀衆', facing: -Math.PI / 2, honjin: { x: -12, z: 16 }, mpu: 6, formation: '方円', terrain: 'castle', flag: 'maru', armor: 0x302a24, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'hon', layer: 'honjin', wing: 'center', men: 1500, taisho: '', at: W(-12, 17), hold: true },
      { id: 'kita', layer: 'sakite', wing: 'center', men: 1000, taisho: '', at: W(-5, -17), hold: true },   // 11/18 クラウド K281：(9,-15) だと築堤の場（-26,-62）から六十 m の際で、90秒に本人の六十 m 内の敵が32人。北の門の内の西寄り（築堤の場の正面）へ
      { id: 'higashi', layer: 'ichi', wing: 'right', men: 1200, taisho: '', at: W(14, 2), hold: true },
      { id: 'nishi', layer: 'ichi', wing: 'left', men: 1000, taisho: '', at: W(-14, 5), hold: true },
      { id: 'minami', layer: 'ni', wing: 'center', men: 800, taisho: '', at: W(10, 19), hold: true },
    ] },
  honjinView: { A: false, B: false },
};
