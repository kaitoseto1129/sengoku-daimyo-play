// 12/27 文句の束9（立身）：右上の任務の札の「締め」。札を書く一か所（hud_goals.js goalsTick の今の一行）の直前で、見せる一行だけを整える。
//   文句表（織田家編 18 戦・35 件）：同じ番号で字が数秒ごとに行き来する（高遠・鳥取「侍大将を討て⇔新手を退けよ」）・分母が替わる（姉川 0/9→0/3→0/8・金ヶ崎 0/2→0/1・小牧 1/2→0/1）・
//   番号が飛ぶ（箕作 9→13・刀根坂 ⑤→⑦）・前の段の字へ戻る（有岡 段5→段1）・番号の付け方が二通り（桶狭間「3 松井」と「⑤山の麓」）。
//   根：札の一行と数は、段の表（stages.js）・五つの目標（goals5.js）・続きの段と逆寄せ（k780_jikan.js）・戦ごとの obj() の幾つもの口が、それぞれの決まりで上書きする。
//   口ごとに直すと口の数だけ直しが要り、次の口でまた起きる。皆が最後に通る「見せる一行」で、次の三つだけを守る（判定・段の進み・▼は触らない＝見せ方だけ）：
//   ①番号は見せた行だけで数える（一つ先までしか進めず、戻さない。丸の番号の字も同じ数え方の「n　」に揃える）
//   ②一度見せて離れた字へは、20 秒続けてそこに居る時だけ戻る（数秒の行き来・前の段への一時の戻りは今の字のまま）
//   ③同じ字の間は分母を替えない（初めの 3 秒だけ大きい方へ決め直す）。分子は割合で揃え、下げない
//   ?try=1 の陰（?mk1227f=0 で前）。
const ON = () => typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227f');
const CIRC = /^\s*([\u2460-\u2473])\s*/;
const BACK_HOLD = 20, DEN_SETTLE = 3;

export function fudaShime(G, f, r, rt, words) {
  if (!ON() || !f?.rows || r < 0 || r >= f.rows.length) return f;
  const g = f.rows[r];
  const raw = String(g.text || '');
  const cm = CIRC.exec(raw);
  const text = cm ? raw.slice(cm[0].length) : raw;
  const rawNo = g.bare && !cm ? null : cm ? cm[1].charCodeAt(0) - 0x2460 : (g.no ?? r);
  const ident = (rawNo == null ? 'b' : 'n' + rawNo) + '|' + words(text);
  const t = rt.t || 0;
  const M = G.m9 || (G.m9 = { cur: null, left: new Set(), pend: null, last: 0, nos: new Map() });
  let row = { ...g, text, rawNo, ident };
  if (M.cur && ident !== M.cur.ident && M.left.has(ident) && !g.done) {
    // ② 一度離れた字へ戻る：20 秒続くまでは今の字のまま
    if (!M.pend || M.pend.ident !== ident) M.pend = { ident, t0: t };
    if (t - M.pend.t0 < BACK_HOLD) row = null;
  } else if (!M.cur || ident === M.cur.ident) M.pend = null;
  if (row) {
    if (!M.cur || ident !== M.cur.ident) {
      if (M.cur) M.left.add(M.cur.ident);
      M.left.delete(ident); M.pend = null;
      // ① 番号：同じ元の番号は同じ見せる番号。新しい番号は前の一つ先まで・前より下げない
      let no = null;
      if (rawNo != null) {
        const k = 'n' + rawNo;
        if (M.nos.has(k)) no = Math.max(M.nos.get(k), M.last);
        else { no = M.last ? Math.max(M.last, Math.min(rawNo + 1, M.last + 1)) : rawNo + 1; M.nos.set(k, no); }
        M.last = Math.max(M.last, no);
      }
      M.cur = { ident, text, no, bare: rawNo == null, t0: t, den: null, k: 0, count: null, done: false };
    }
    M.cur.done = !!g.done;
    // ③ 数：同じ字の間は分母を固める
    const c = g.count;
    if (Array.isArray(c) && c[1] > 0 && !g.done) {
      const C = M.cur;
      if (C.den == null || (t - C.t0 < DEN_SETTLE && c[1] > C.den)) C.den = c[1];
      const d = C.den, k = c[0] >= c[1] ? d : Math.min(d - 1, Math.floor(c[0] * d / c[1]));
      C.k = Math.max(C.k, k);
      C.count = [C.k, d];
    } else if (!c) M.cur.count = null;
  }
  const C = M.cur;
  const shown = { ...g, text: C.text, no: C.no == null ? undefined : C.no - 1, bare: C.bare, count: C.done ? null : C.count, done: row ? g.done : false, fail: row ? g.fail : false };
  const rows = f.rows.slice(); rows[r] = shown;
  return { ...f, rows };
}
