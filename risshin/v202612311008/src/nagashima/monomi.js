// ======================================================================
// 長島一向一揆　始まりの段「堤から見る輪中と砦」（0〜3分の導入。kaito 11/8 夜・docs/oda15_plan_1108.md 16）
// 木曽三川の中洲に、堤で囲んだ輪中と門徒の砦が並ぶ。主人公は岸の堤の上へ上がって見る。
// 着くと九鬼の安宅船が川を塞ぎに来る法螺、砦の寺の鐘が鳴り、勝家が囲みの策を言う（物見に着いたら必ず何か起きる）。そのまま横木の仕事（本体の build）へ。
// 本人が堤へ着くまで次の務めへ進めない。
// ======================================================================
import { sfx } from '../audio.js';

// ctx：{ at（堤の上）, bell（砦の寺の所）, ready（本人が行動できるか）, next }
export function install(rt, ctx) {
  const F = rt.flags, MI = ctx.at;
  F.ngMonomi = MI;
  rt.obj('main', '岸の堤に上がり、輪中と砦を見よ', 'main');
  rt.marker('ngMonomi', MI, '岸の堤の上', { h: 1.6, guideAlways: true });
  rt.say('柴田勝家', '堤から見よ。あれが門徒の籠る長島じゃ', 3.6);
  const live = () => !F.ending && !F.adv && !rt.over && F.ngMonomi === MI;
  rt.after(8, () => { if (live()) rt.say('使番', '七月から三方を囲んでおる。川は九鬼の船が塞ぐ', 4); });
  rt.after(19, () => { if (live()) { sfx('far', 0.5); rt.say('足軽', '川向こうの砦から、念仏が聞こえる……', 2.8); } });
  rt.after(28, () => { if (live()) rt.say('柴田勝家', '顕如に応じ、願証寺と下間の衆が門徒を率いておる', 3.6); });
  // K364⑤（長島前の物見・歴史ドラマ要件書 32）：地元の案内・舟・集落から、門徒の土地の広さと暮らしを知る（自分の言葉）
  rt.after(13, () => { if (live()) rt.say('地元の案内', '川も島も多い。堤を外れると泥に沈みますぞ', 4); });
  rt.after(23, () => { if (live()) rt.say('物見', '岸の小舟は、みな島へ移してある', 3.2); });
  rt.after(33, () => { if (live()) rt.say('足軽', '村にも門徒の旗か……まだ人が暮らしておる', 3.6); });
  let done = false;
  const go = () => {
    if (done || !live() || !rt.player?.u?.alive) return;
    // 報告の後に倒れた時も、起き上がるまで進めず、回復後は再開する。
    if (!ctx.ready(rt)) { rt.after(0.4, go); return; }
    done = true;
    F.ngMonomi = null; rt.unmark('ngMonomi');
    ctx.next();
  };
  const report = () => {
    if (F.ngMonomiDone) return;
    F.ngMonomiDone = true;
    sfx('horagai', 0.7);
    rt.after(1.5, () => { if (!live()) return; try { rt.army.play('bell', ctx.bell, 0.7); } catch (e) { /* 音が無くても進む */ } });
    rt.banner('長島の輪中', '中洲の砦には、門徒も家族も籠っている');
    rt.award((t) => { t.side.push('堤から輪中と砦を見届けた'); }, '輪中と砦を見届けた', MI);
    rt.say('柴田勝家', '大鳥居・篠橋は落ちた。長島・屋長島・中江が残る', 4);
    rt.after(4.4, () => { if (live()) rt.say('柴田勝家', '堤の先の砦と舟着場を取れ。水路を塞げ', 4); });
    rt.after(/[?&]k1756i=0(&|$)/.test(globalThis.location?.search || '') ? 9 : 5, go);   // 12/29 K1756-46：勝家の下知（4.4秒）が出たらすぐ堤へ。九秒立って待っていた
  };
  const tick = () => {
    if (done || !live()) return;
    const u = rt.player?.u;
    if (ctx.ready(rt) && Math.hypot(u.pos.x - MI.x, u.pos.z - MI.z) < 6) { report(); return; }   // 馬の上からでも見える（11/9 二巡：騎乗の bot が堤で十八分止まった）
    rt.after(0.4, tick);
  };
  tick();
}
