// 12/31 iMac JPjoy（K1832 ④「前の戦から話がつながる」・?k1231shime=1・既定切）：勝った後の締めの台詞だけ字幕に通す（紙 docs/specs/k1689_shime_1231.md）。
// 戦っている間は今の決まり（K782・K1613：大事な台詞だけ）のまま。ほかの戦は、下の表に締めの話し手を足す。
import { jikanBefore } from './k780_jikan.js';
export const SHIME = /[?&]k1231shime=1(&|$)/.test(globalThis.location?.search || '');
const WHO = {
  okehazama: ['使番', '織田信長', '自分', '毛利新介'],
  moribe: ['仲間', '組頭 源八（げんぱち）', '足軽', '使番', '服部平左衛門', '恒河久蔵', '河村久五郎', '前田又左衛門'],
  sunomata: ['木下藤吉郎', '前野長康', '人足'],
};
const CHEER = /^(えい、|お[うお]+！)/, NARR = /^(語り|史実)$/;
// ほかの戦（表に名の無い全部）：勝ちを決めた後に rt.after で置いた台詞を「締めの台詞」と見る。win の中で finish を先に呼ぶ戦では、
// 台詞の番が来る時にはもう over で、声も字幕も捨てられていた（杭瀬川・長久手・樫井ほか）。戦の流れ・飛ばす釦・逆寄せの順は前のまま。
// 刻を置く時（battle.js after）に印を付け、その刻が動く間だけ通す。勝ちの前に置いた下知の台詞は印が無いので、終わった後に出ない。
export function shimeTag(rt, fn) {
  if (!SHIME || WHO[rt.def?.key] || !(rt.over || rt.flags?.ending || rt.flags?.won)) return fn;
  return function (...a) { const old = rt._shimeSay; rt._shimeSay = true; try { return fn.apply(this, a); } finally { rt._shimeSay = old; } };
}
// 今の台詞が、勝った戦の締めの台詞か
export function shimeOver(rt, sp, text) {
  return !!(SHIME && rt?._shimeSay && rt.tracker?.main === true && sp && text && !NARR.test(sp) && !CHEER.test(text));
}
// 締めの間（勝ちの印が立った後）の、表に名のある話し手の台詞か。掛け声（えい、えい！・おう！）は出さない
export function shimeLine(rt, sp, text) {
  return !!(SHIME && (rt?.flags?.ending || rt?.flags?.won) && rt.tracker?.main && text && !CHEER.test(text) && WHO[rt.def?.key]?.includes(sp)) || shimeOver(rt, sp, text);
}
// 締めの台詞 [何秒後, する事] を、勝ちを確定（finish）する前に流し、end 秒後に締める。共通の終の逆寄せが要る時は、それを先に済ませてから始める。
export function shimeAto(rt, end, lines) {
  const go = () => {
    if (rt.over || rt._closing) return;
    rt.player.u.invuln = true;   // 勝った後の台詞の間に、流れ矢で負けに変えない（桶狭間の締めと同じ）
    rt._closing = { at: rt.t + end, info: { scriptedEnd: true }, delay: 4 };
    rt.army.play('eiei', { x: 0, z: 0 }, 1.1);
    for (const [t, f] of lines) rt.after(t, () => { if (!rt.over) f(); });
  };
  if (!jikanBefore(rt, go)) go();
}
