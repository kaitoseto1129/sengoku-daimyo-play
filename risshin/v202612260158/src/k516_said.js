// K516 12/24：討死の台詞は、その将が本当に倒れた後にだけ出す（?try=1 の時だけ）。
//   K708 で筋書きの倒しは本物の一撃を待つので、kill の直後の「お討死」が先に出て、本人が立ったままになった（長久手の森長可で二十秒〜四分）。
//   全戦共通の rt.say・rt.banner の入口で、倒しを待っている名のある将がいれば台詞を預かり、本物の一撃を打ち直し、倒れてから出す。
//   倒れずに戦場を出た・三百秒倒れなかった時は出さない（うその知らせを流さない）。数は rt.k516said（確かめの道具が読む）。
import { k708Shoot } from './k708_real_death.js';

const ON = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search);
const DEATH = /討死|討ち死|討たれ|撃たれ|最期/;
const pure = (n) => String(n || '').replace(/（.*?）|\(.*?\)/g, '').replace(/^足軽 /, '').trim();

function waiting(rt, text) {
  const A = rt.army, out = [];
  for (const u of A?.units || []) {
    if (!u.alive || u.gone || !u.name || u.isPlayer || !u._k708Doom) continue;
    const n = pure(u.name);
    if (A.time - (u._k708DoomAt ?? -1e9) < 0.5 || (n.length >= 2 && text.includes(n))) out.push(u);
  }
  return out;
}

// true を返したら呼び元は出さない（後でこの部品が again() で出し直す）
export function holdDeathLine(rt, text, again) {
  if (!ON || rt._k516pass || typeof text !== 'string' || rt.over || !DEATH.test(text)) return false;
  const pass = () => { rt._k516pass = true; try { again(); } finally { rt._k516pass = false; } };
  const S = rt.k516said || (rt.k516said = { held: 0, said: 0, dropped: 0, wait: 0, who: [] });
  const hold = (us) => {
    S.held++; S.who.push(us.map((u) => u.name).join('・'));
    const t0 = rt.t;
    const step = () => {
      if (rt.over) return;
      const left = us.filter((u) => u.alive && !u.gone);
      if (!left.length) {
        S.wait = Math.max(S.wait, Math.round(rt.t - t0));
        if (us.every((u) => !u.alive)) { S.said++; pass(); } else S.dropped++;
        return;
      }
      if (rt.t - t0 > 300) { S.dropped++; return; }
      for (const u of left) k708Shoot(rt.army, u, null, true, true);
      rt.after(1.5, step);
    };
    rt.after(0.5, step);
  };
  const now = waiting(rt, text);
  if (now.length) { hold(now); return true; }
  // 台詞を先に言ってから倒す作りのために、一こま後にもう一度だけ見る
  rt.after(0.05, () => { const us = waiting(rt, text); if (us.length) hold(us); else pass(); });
  return true;
}
