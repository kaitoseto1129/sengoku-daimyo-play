// 12/27 文句の束9（立身）：右上の任務の札の「締め」。札を書く一か所（hud_goals.js goalsTick の今の一行）の直前で、見せる一行だけを整える。
//   文句表（織田家編 18 戦・35 件）：同じ番号で字が数秒ごとに行き来する（高遠・鳥取「侍大将を討て⇔新手を退けよ」）・分母が替わる（姉川 0/9→0/3→0/8・金ヶ崎 0/2→0/1・小牧 1/2→0/1）・
//   番号が飛ぶ（箕作 9→13・刀根坂 ⑤→⑦）・前の段の字へ戻る（有岡 段5→段1）・番号の付け方が二通り（桶狭間「3 松井」と「⑤山の麓」）。
//   根：札の一行と数は、段の表（stages.js）・五つの目標（goals5.js）・続きの段と逆寄せ（k780_jikan.js）・戦ごとの obj() の幾つもの口が、それぞれの決まりで上書きする。
//   口ごとに直すと口の数だけ直しが要り、次の口でまた起きる。皆が最後に通る「見せる一行」で、次の三つだけを守る（判定・段の進み・▼は触らない＝見せ方だけ）：
//   ①番号は見せた行だけで数える（一つ先までしか進めず、戻さない。丸の番号の字も同じ数え方の「n　」に揃える）
//   ②一度見せて離れた字へは、20 秒続けてそこに居る時だけ戻る（数秒の行き来・前の段への一時の戻りは今の字のまま）
//   ③同じ字の間は分母を替えない（初めの 3 秒だけ大きい方へ決め直す）。分子は割合で揃え、下げない
//   ?try=1 の陰（?mk1227f=0 で前）。
// 12/29 K1756 C3（文句表 1-5-7「任務の番号が飛ぶ」14戦）：既定へ上げた（K1794「普段にも」）。act bot 描かず 三本ずつ：関ヶ原 番号飛び 1/3/3→0/0/0・野田福島 1/1/1→0/0/0（?try=1 と ?try=1&mk1227f=0）。?mk1227f=0 で前
const ON = () => !/[?&]mk1227f=0(&|$)/.test(globalThis.location?.search || '');
// 12/29 C3 K1756-47（司令塔「同じ番号のまま字が替わる、を kaito の決め（字は最小・Simple）に沿って一か所で」）：三木 6 の中の五段・田野 5 の中の六段のように、一つの元の行の中で戦の段が替わると番号が止まったまま字だけ替わった。
//   字は足さず、見せる番号だけを一つ進める（戻さない・数の替わりでは進めない）。?mk1227f2=0 で前
const SAME2 = () => !/[?&]mk1227f2=0(&|$)/.test(globalThis.location?.search || '');
// 12/29 K1756-47 m1（紙 docs/specs/k1756_m1_1229.md）：上の F2 は三木で一秒の内に字が二度替わる所も一つずつ数え、16→18 と飛んだので既定から外されていた。
//   読めないまま替わった字（出て SEEN 秒未満）は番号を使わない＝次の字が同じ番号を引き継ぐ。これで既定に戻す
const SEEN = 4;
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
  const body = words(text).replace(/[0-9０-９]+/g, '#');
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
      const flick = SAME2() && M.cur && M.cur.no != null && t - M.cur.t0 < SEEN;   // 前の字は読めないまま替わった
      if (rawNo != null) {
        const k = 'n' + rawNo;
        const same = SAME2() && M.cur && M.cur.rawNo === rawNo && M.cur.body !== body; if (same && BAN && !flick) M.moto = (M.moto || 0) + 1;   // moto＝前の形なら進んでいた分（道具 k1756_kazu.js が前後を並べるため）
        if (same && !BAN) { no = flick ? M.last : M.last + 1; M.nos.set(k, no); }   // 12/29 C3 K1756-47：同じ元の番号のまま任務の字が替わったら、見せる番号を一つ進める（数だけの替わりは進めない）
        else if (M.nos.has(k)) no = Math.max(M.nos.get(k), M.last);
        else { no = M.last ? (SAME2() ? (flick ? M.last : M.last + 1) : Math.max(M.last, Math.min(rawNo + 1, M.last + 1))) : rawNo + 1; M.nos.set(k, no); }   // 新しい行は必ず一つ先（元の番号が前の見せた番号より小さくても同じ番号を二度使わない）
        M.last = Math.max(M.last, no);
      }
      M.cur = { ident, text, no, rawNo, body, bare: rawNo == null, t0: t, den: null, k: 0, count: null, done: false };
    }
    M.cur.done = !!g.done;
    // ③ 数：同じ字の間は分母を固める
    const c = g.count;
    if (Array.isArray(c) && c[1] > 0 && !g.done) {
      const C = M.cur;
      if (g.own && C.own !== g.own) { C.own = g.own; C.den = null; C.k = 0; }   // K1848：段を閉じる決めの数に替わった時は、前の数の分母に縛らない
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

// 12/30 K1756-47（文句「同じ番号のまま中身が替わる」）：番号を決めた後にも、一つの番号の中の途中の務めの字（goals5.js の futatsume・mawari）が入り、同じ番号のまま字だけ替わった。
//   上の F2（同じ元の行で字が替わるたびに番号を進める・12/30 に既定へ）は三木 7→17・田野 7→12 と任務が倍に見えたので、この旗が入の間は進めない。
//   一つの番号は大きな目当て一つ（K1497「任務を細かく刻まない」・番号は決して増やさない）：
//   その番号で初めて読ませた字だけに番号を付け、途中の務めの字は番号なしで出す。結びの言い方だけの替わり（迎え撃て→押し返せ）は初めの字のまま。?mk1227f3=0 で前
const BAN = !/[?&]mk1227f3=0(&|$)/.test(globalThis.location?.search || '');
const stem = (s) => s.replace(/(を|で|に)[^をでに、]*$/, '$1');
export function fudaBan(G, g, rt, words, mae = false) {   // mae＝将を討つ前の「周りの兵」の字（番号は将の字に取っておく）
  if (!BAN || !ON() || !g || g.bare || g.no == null || g.done) return g;
  const t = rt.t || 0, body = words(String(g.text || '')).replace(/[0-9０-９]+/g, '#'), raw = g.no + 1;
  const B = G.b9 || (G.b9 = { raw: 0, body: null, text: '', no: 0, t0: 0 });
  if (B.raw !== raw) { B.raw = raw; B.body = null; }
  if (!mae && B.body !== body) {
    if (B.body == null) { B.no = Math.min(raw, B.no + 1); B.body = body; B.text = g.text; B.t0 = t; }
    else if (t - B.t0 < SEEN) { B.body = body; B.text = g.text; }   // 前の字は読めないまま替わった：番号は後の字が持つ
  }
  if (!mae && B.body === body) return B.no === raw ? g : { ...g, no: B.no - 1 };
  if (!mae && B.body && stem(body) === stem(B.body) && stem(body) !== body) return { ...g, text: B.text, no: B.no - 1 };
  return { ...g, no: undefined, bare: true };
}
