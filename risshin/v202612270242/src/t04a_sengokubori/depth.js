// 千石堀城の陣立て（docs/generals_toyo_toku_1108.md の 5・docs/army_depth_howto.md）
// 羽柴勢：本物の隊（秀次・筒井・堀・長谷川）に結び、必須の武将（秀長・中村一氏・仙石秀久）と出したい武将（小西行長・蜂須賀）は
// 周りの城の攻め手・別働隊として軽い備に散らす（門前に集めない）。囲みの備は自分から寄せない（hold）。
import { SW } from './wide.js';   // 12/09 K834 城の外の野だけ倍（箱の内の持ち場は同じ）
const F = (k) => (rt) => rt.flags[k];
export const depth = {
  // 11/18 クラウド：本陣を舞台の陣幕（-18,-118・16×12）と同じ所に置くと、本陣の入れ物から立った本物の9人が後ろの幕（z -124）に詰まって一点に重なった（act bot 3回）。陣幕は舞台の秀吉の本陣に任せ、表の本陣は幕の後ろへ
  A: { name: '羽柴', facing: 0, honjin: SW.fw(-18, -152), mpu: 4, formation: '長蛇', terrain: 'castle', flag: 'toyotomi', armor: 0x282420, uma: 'fukube', openAt: 9999, attrition: 0,
    sonae: [
      { id: 'hidetsugu', layer: 'sakite', wing: 'center', men: 3000, taisho: '羽柴秀次', bind: F('friends') },
      { id: 'tsutsui', layer: 'ichi', wing: 'left', men: 3000, taisho: '筒井定次', flag: 'umebachi', bind: F('follow') },
      { id: 'hori', layer: 'ichi', wing: 'right', men: 3000, taisho: '堀秀政', flag: 'hori', bind: F('hori') },
      { id: 'hasegawa', layer: 'ni', wing: 'center', men: 1500, taisho: '長谷川秀一', bind: F('hase') },
      { id: 'nakamura', layer: 'ichi', wing: 'right', men: 4000, taisho: '中村一氏', at: SW.fw(92, -44), hold: true },
      { id: 'sengoku', layer: 'ichi', wing: 'left', men: 3000, taisho: '仙石秀久', at: SW.fw(-88, -52), hold: true },
      { id: 'konishi', layer: 'ni', wing: 'left', men: 2000, taisho: '小西行長', flag: 'konishi', at: SW.fw(-96, -110), hold: true },
      { id: 'hachisuka', layer: 'ni', wing: 'right', men: 3000, taisho: '蜂須賀正勝', flag: 'hachisuka', at: SW.fw(96, -112), hold: true },
      { id: 'hidenaga', layer: 'yobi', wing: 'center', men: 10000, taisho: '羽柴秀長', at: SW.fw(34, -150), hold: true },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 8000, taisho: '羽柴秀吉', at: SW.fw(-18, -142), hold: true },   // 11/18 クラウド：-132 だと前の列が陣幕の後ろの幕（z -124）に当たり9人が一点に重なった。幕の後ろへ下げる
      { id: 'konida', layer: 'konida', wing: 'center', men: 800, at: SW.fw(-44, -160), hold: true },
    ] },
  // 根来衆（docs/fujin/t04a_sengokubori.md）：城兵およそ千五百。本物の隊に結ぶ備と、本丸・二の丸の奥に残る軽い備。
  // 南の積善寺城・畠中城の城兵は遠くの軽い備（寄せ手の中村・仙石の前）。落ちる時は fallB で崩れる
  B: { name: '根来衆', facing: Math.PI, honjin: SW.fw(0, 40), mpu: 4, formation: '方円', terrain: 'castle', flag: 'maru', armor: 0x302a24, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'front', layer: 'sakite', wing: 'center', men: 150, taisho: '', bind: F('front') },
      { id: 'niGuard', layer: 'ichi', wing: 'center', men: 300, taisho: '', bind: F('niGuard') },
      { id: 'down', layer: 'ni', wing: 'center', men: 150, taisho: '', bind: F('down') },
      { id: 'hon', layer: 'honjin', wing: 'center', men: 600, taisho: '', at: SW.fw(0, 41), hold: true },
      { id: 'ni', layer: 'yobi', wing: 'right', men: 300, taisho: '', at: SW.fw(4, -16), hold: true },   // 11/18 クラウド K281：(15,-12) だと竹束（0,-72）から六十 m の外で、90秒に本人の六十 m 内の敵が5人だけ。二の丸の虎口の内（小屋の間）へ寄せ、土橋の向こうに構えが見える
      { id: 'sekizenji', layer: 'ichi', wing: 'left', men: 2000, taisho: '', at: SW.fw(-92, -6), hold: true },
      { id: 'hatanaka', layer: 'ichi', wing: 'right', men: 1500, taisho: '', at: SW.fw(96, 2), hold: true },
    ] },
  honjinView: { A: false, B: false },   // 秀吉の本陣の陣幕は舞台（scene.js）が作る
};
