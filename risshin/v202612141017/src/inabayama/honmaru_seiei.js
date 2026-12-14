// ======================================================================
// 稲葉山城 15分の構成（docs/oda15_plan_1108.md 5）　④「本丸周辺・斎藤方精鋭・複数方向から織田軍が登る」（10〜13分）
// 本丸の段（signal）に入った後に重ねる：
//   ・東の百曲りと西の二の丸の斜面で、柴田・丹羽の手が別の道から登って来る（軽い作り addClash。本物の兵は増やさない）
//   ・龍興の近習の精鋭が本丸の奥から打って出る（本物の兵。本丸の守りに数え、退けるまで合図の火は付けられない）
//   ・本丸の旗が揺らぎ、守兵が主殿の奥へ退く知らせ。龍興の退去は開城後の幕。
// 呼び方：b_inabayama.js の signal() の終わりで install(rt, ctx)。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { clash } from '../b_sekigahara.js';
import { TIER } from '../device_tier.js';
import { isTouch } from '../touch.js';

const gone = (g) => !g || g.count === 0 || g.routed;
const K245 = typeof location === 'undefined' || !/[?&]k245=0(&|$)/.test(location.search);

// ctx：{ HON, dress, officer }
export function install(rt, ctx) {
  const F = rt.flags;
  if (F.k15Hon) return;
  const { HON, dress, officer, retreat } = ctx;
  const H = (F.k15Hon = { t0: rt.t });
  const n = (k) => Math.round(k * (TIER.weak ? 0.6 : 1));

  // 別の道から登る織田勢（東の百曲り・西の二の丸）。本人の近くは本物の兵に任せ、軽い兵は遠くだけ描く
  rt.after(10, () => {
    if (rt.over || F.ending) return;
    // 11/30 K662 stall_kick 係 iMac（今日の提出）：iPhone 実機は開戦668秒（この段）で WebContent 落ち。
    //   描く Chrome（874×402・指・画質 高）で段4 の間に形 893→1,285・絵 306→353 と跳ね、増えは場面の組（543→923）。
    //   携帯ではこの軽い乱戦二つ（380人）を立てない。知らせと台詞はそのまま。本人の戦う本物の兵は変えない。
    if (isTouch) { H.C = []; rt.banner('三方から登る', '東の尾根道と二の丸からも織田の旗'); rt.say('使番', '織田の後続が東の尾根道を、丹羽殿の手が二の丸を登っております！', 3.6); return; }
    try {
      H.C = [
        clash(rt, { x: HON.x + 34, z: HON.z + 18, facing: -Math.PI / 2, w: 22, gap0: 8, seed: 156801, noRout: true, noWake: true, nearHide: 14, killRate: 0.02,
          A: { flag: 'oda', armor: 0x302d29, count: n(110), team: 0, faction: 'oda', flagRate: 0.4 },
          B: { flag: 'saito', armor: 0x38352f, count: n(90), team: 1, faction: 'saito', flagRate: 0.4 } }),
        clash(rt, { x: HON.x - 46, z: HON.z + 20, facing: Math.PI / 2, w: 20, gap0: 8, seed: 156802, noRout: true, noWake: true, nearHide: 14, killRate: 0.02,
          A: { flag: 'oda', armor: 0x302d29, count: n(100), team: 0, faction: 'oda', flagRate: 0.4 },
          B: { flag: 'saito', armor: 0x38352f, count: n(80), team: 1, faction: 'saito', flagRate: 0.4 } }),
      ].filter(Boolean);
      for (const C of H.C) C.go?.();
    } catch (e) { H.C = []; }
    rt.banner('三方から登る', '東の尾根道と二の丸からも織田の旗');
    rt.say('使番', '織田の後続が東の尾根道を、丹羽殿の手が二の丸を登っております！', 3.6);
  });

  // 龍興の近習の精鋭：本丸の奥から打って出る。退けるまで合図は上げられない（本丸の守りに数える）
  rt.after(32, () => {
    if (rt.over || F.ending || F.step !== 4) return;
    const at = { x: HON.x + 6, z: HON.z - 6 };
    const g = enemyGroup(rt, { fixed: true, faction: 'saito', name: '龍興の近習衆', anchor: at, facing: Math.PI / 2, order: 'attack', aggro: 16, seekRange: 34, width: 4, morale: 100, formation: 'yari', fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'samurai', n: 4, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 4 }], { flag: 'saito' }));
    g.noRout = true;
    rt.after(40, () => { if (!gone(g)) g.noRout = false; });
    H.elite = g;
    F.hata.push(g); F.honGuards.unshift(g);
    rt.banner('斎藤の精鋭', '龍興の近習が本丸から打って出る');
    rt.say('斎藤の侍', '織田の雑兵ども、ここから先は通さぬ！', 3.2);
    rt.after(3.6, () => { if (!rt.over && !F.ending) rt.say(officer(rt), '近習衆じゃ、手強いぞ。囲んで突け！', 3); });
    // 本丸共通の案内が生きた守兵を指す。隊の中心へ別の印を重ねない。
  });

  // 本丸の守りが崩れる。城主の退去と開城は、合図後の幕まで先取りしない。
  const fall = () => {
    if (H.fell || rt.over || F.ending) return;
    H.fell = true;
    // 近習だけでなく旗本と本丸の守りも、知らせと同時に退く。
    // 士気を下げるだけでは持ち場に残り、火付けの下知と食い違う。
    for (const g of F.honGuards || []) if (!gone(g)) { retreat(g); g.holdFire = true; g.fire = false; }   // 11/17 K365：退く弓が背から射続け、合図の小屋で act が倒れた（弓 81）
    // 龍興の舟による退去は、合図後の八月十五日の開城で知らせる。
    rt.banner('本丸の守りが揺らぐ', '主殿の奥へ退く斎藤勢');
    rt.say('使番', '本丸の守りが主殿の奥へ退いてゆきます！', 3.4);
    rt.after(3.8, () => { if (!rt.over && !F.ending) rt.say(officer(rt), '守りが崩れた。城主は追うな。合図の火を上げよ！', 3.6); });
    for (const C of H.C || []) C.push?.('A', 0.7);
  };
  H.tick = () => {
    // 12/10 クラウドか おかしい所 245（稲葉山「任務6 本丸で合図の火を放つのまま12分を過ぎても終わらない」）：
    //   近習衆は三十二秒後に一度だけ出す。その時に戦が止まっていた（倒れて札を開いていた・写しから戻した）と出ないまま、
    //   lightSig が「近習衆を待つ」で止まり続け、合図の火の印が永く出なかった。四十五秒たって出ていなければ待たない。?k245=0 で前
    if (!H.elite && !H.noElite && K245 && rt.t - H.t0 > 45) H.noElite = true;
    if (H.fell || !H.elite) return;
    if (gone(H.elite) || H.elite.count <= 3 || rt.t - H.t0 > 80) fall();   // 11/17 クラウド kaito2 K365：120→80（一戦を四〜七分へ）
  };
}

export function tick(rt) { rt.flags.k15Hon?.tick?.(); }
