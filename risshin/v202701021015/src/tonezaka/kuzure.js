// ======================================================================
// 刀根坂の戦い　「崩れる朝倉の列」の段（6〜9分。坂の中ほどの後、峠口の前）
// 狭い坂道に退く朝倉の列が詰まり、荷駄と兵が押し合って崩れる。返してくる後備えを押し破りながら進むと、
// 名のある将が次々に討たれていく（朝倉道景・山崎吉延ら）。敵の命は増やさず、来る組の数と道の狭さで混乱を見せる。
// ======================================================================
import { sfx } from '../audio.js';
import { KM, OIKAKE, kanematsu, ashinaka } from './kanematsu.js';   // 1/02：裸足の兼松に追いつく（?k0102km3=0 で前の狭い坂道の守り）

// K：{ at, rest, hold, A, S }
export function steps(K) {
  // 曲がる街道の上に置く。横の値を固定すると目標も後備えも山腹へ外れる。
  const roadAt = (z) => K.at(K.roadX(z), z);
  const POST = roadAt(-116);   // 坂の上の狭い所（中ほどと峠口の間）
  return [
    K.rest({ dur: 5, heal: 0, fn: (rt) => {
      rt.flags.toneHead = KM ? OIKAKE : '坂の上の細道で朝倉勢を押し破れ';
      rt.banner('朝倉の列、詰まる', '荷駄が坂道を塞ぎ、兵が動けぬ');
    }, say: [['柴田勝家', '今じゃ！　味方と坂道を押し通れ！']] }),
    // 11/18 クラウド kaito2（司令塔「刀根坂12分超」）：hold の猶予は守り＋35＝80秒、toneDeep の +25 と合わせ毎回百十七秒。寄せ（28秒まで）は残して猶予を28秒に
    KM ? kanematsu(K, roadAt, POST) : Object.assign(K.hold({ at: POST, dur: 45, r: 16, title: '狭い坂道', sub: '退く列が詰まり、後ろの兵が引き返す', label: '坂の上の狭い道', obj: '坂の上の細道で朝倉勢を押し破れ',
      waves: [
        { t: 0, foes: () => [{ name: '返してくる朝倉の後備え', from: roadAt(-130), list: [K.S(2), K.A(10)], formation: 'yari', mass: 0 }] },
        { t: 14, say: ['組頭', '荷駄の陰から敵が出るぞ！'], foes: () => [{ name: '荷駄を守る朝倉の兵', from: roadAt(-134), list: [K.S(1), K.A(8)], formation: 'column', mass: 0 }] },
        { t: 28, say: ['組頭', '朝倉道景の供が引き返すぞ！'], foes: () => [{ name: '朝倉道景の供', from: roadAt(-136), list: [K.S(3), K.A(6)], formation: 'column', mass: 0 }] },   // 11/17 owner-4：狭い坂道で槍の横列に開くと道の外の席が道へ寄せられ、九人が二十一組重なって止まった（見回り）。縦列で来る
      ],
      reward: '狭い坂道で朝倉の列を押し破った' }), { max: 28 }),
    K.rest({ dur: 6, heal: 0, fn: (rt) => {
      sfx('kane', 0.3);
      // 深手で戦えなくなった将もいる。実際に討死した本人だけを知らせる。
      const report = K.rearReport(rt);
      rt._bannerT = rt.t; rt.hud.banner(report.title, report.detail);
      rt.flags.fallTold = true;
      if (KM) rt.after(1.5, () => ashinaka(rt));
    }, say: [['柴田勝家', '次は峠口じゃ。味方と進め！']] }),
  ];
}
