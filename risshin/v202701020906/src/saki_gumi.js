// 12/28 T3（?t3saki=1 の時だけ。紙 docs/specs/saki_gumi_1228.md）：描き方の先組み。
//   根：iPhone で初めての出陣は、描き方（GPU の小さな部品・桶狭間で約 170 本）を組む待ちだけで 16 秒かかる。同じ端末の二度目は 3 秒＝端末が同じ文の物を覚えている。
//   手：題とホームで手が空いている間に、よく使う描き方の文（帳 bin/saki_prog.bin・tools/saki_bank.mjs が作る）を少しずつ組ませて捨てる。画には何も描かない・戦の中では動かない。
//   帳の文が今の版と違っていれば当たらないだけで、画も動きも変わらない。
// 12/29：?try=1 の端末で入るのをやめた。読み込みの素材の段と重なり、iPhone の実機で三戦とも 2 秒で落ちた（signal 9・docs/specs/s9_bisect_1229.md）
export const SAKI = (() => { try { const q = new URLSearchParams(location.search).get('t3saki'); return q === '1' || q === '2'; } catch (e) { return false; } })();
export const SAKI_STAT = { n: 0, done: 0, bad: 0, ms: 0, js: 0, max: 0, state: '' };
const KEY = 'risshin-saki', DAYS = 3;   // 組み終えた帳の印。三日は同じ帳を組み直さない（端末が忘れた時のために、間をあけてまた組む）
const FLY = 2;                          // GPU へ同時に頼む本数（題・ホームの絵を止めない）

// busy()：戦・支度の後半・裏に居る間は真。真の間は新しく頼まない（頼み済みの物は待つ）
export async function sakiStart(renderer, busy) {
  if (!SAKI || SAKI_STAT.state) return;
  const Z = window.__saki = SAKI_STAT; Z.state = '帳を読む';
  let B, mark = '';
  try {
    const r = await fetch(new URL('./bin/saki_prog.bin', import.meta.url)); if (!r.ok) throw new Error(String(r.status));
    B = await r.json(); mark = `${B.id}`;
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old && old.id === mark && Date.now() - old.at < DAYS * 86400e3) { Z.state = '済（覚え）'; return; }
  } catch (e) { Z.state = '帳なし'; return; }
  const g = renderer.getContext(), X = g.getExtension('KHR_parallel_shader_compile') || (/[?&]t3saki=2(&|$)/.test(location.search) ? { COMPLETION_STATUS_KHR: g.LINK_STATUS } : null);   // =2 は箱の確かめ用（待って組む。題が止まるので人には使わない）
  if (!X) { Z.state = '待たずに組めない端末'; return; }   // 出来たかを待たずに聞けない端末では、題の画面が止まるので何もしない
  // 文は行を使い回した形（L＝行・T＝[始めの行, 続く数, …]・P＝[頂点の文, 色の文]）。使う時に一本ずつ戻す（全部を一度に文字列にしない）
  const text = (i) => { const a = B.T[i], o = []; for (let k = 0; k < a.length; k += 2) for (let j = 0; j < a[k + 1]; j++) o.push(B.L[a[k] + j]); return o.join('\n'); };
  const q = B.P, t0 = performance.now(); let at = 0, fly = []; Z.n = q.length; Z.state = '組む';
  const tick = () => {
    const a = performance.now();
    if (g.isContextLost()) { Z.state = '描く力を失った'; return; }
    fly = fly.filter((p) => { if (!g.getProgramParameter(p, X.COMPLETION_STATUS_KHR)) return true; if (!g.getProgramParameter(p, g.LINK_STATUS)) Z.bad++; g.deleteProgram(p); Z.done++; return false; });
    if (at < q.length && fly.length < FLY && !document.hidden && !busy()) {   // 一度に一本だけ頼む
      const [v, f] = q[at++], p = g.createProgram(), sh = [];
      for (const [k, i] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(k); g.shaderSource(h, text(i)); g.compileShader(h); g.attachShader(p, h); sh.push(h); }
      g.linkProgram(p); for (const h of sh) g.deleteShader(h); fly.push(p);
    }
    const d = performance.now() - a; Z.js += d; if (d > Z.max) Z.max = Math.round(d);
    if (at < q.length || fly.length) setTimeout(tick, busy() ? 500 : 24);
    else { Z.ms = Math.round(performance.now() - t0); Z.js = Math.round(Z.js); Z.state = '済'; B = null; try { localStorage.setItem(KEY, JSON.stringify({ id: mark, at: Date.now() })); } catch (e) { /* 覚えなくても害は無い */ } }
  };
  setTimeout(tick, 600);   // 題の絵が出てから
}
