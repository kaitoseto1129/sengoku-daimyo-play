// 12/27 F72（?perfmark=1・既定は切・道具だけ・遊ぶ人には出さない）：実機（iPhone・iPad）で Web Inspector を繋がずに、
//   支度の段ごとの秒・支度の中の一番長い止まり・開戦後のコマの止まりを、画面の左上の小さな表に出す（写真一枚で数が読める）。
//   数は main.js が既に覚えている window.__loadTimes（段ごとの時刻 stages・組み立て build・人の支度 warm・絵の支度 compile・最初の描き first・
//   空描きと隠れた物の組み soloMs・組んだ描き方の数 dryN・支度の計 total）を読むだけ。止まりは 50ms ごとの見張り（setTimeout）の遅れで測る。
//   段が替わる時（main.js の stage が出す risshin-preparation-progress）に performance.mark を打つ（Safari の Timelines でも同じ印が見える）。
//   ゲームの中身・画・乱数には触らない（表は DOM の一枚の div・描く面の外）。
const ON = typeof location !== 'undefined' && (/[?&]perfmark=1(&|$)/.test(location.search)
  || /(^|,)x_perfmark(,|$)/.test(String(globalThis.__autoplay || new URLSearchParams(location.search).get('autoplay') || '')));   // アプリの起動の引数 -autoplay …,x_perfmark でも（k1226_ps と同じ口）
const PM = { gaps: [], lastPhase: '', battle: '', t0: 0, inBattle: false, frames: [], last: 0 };
if (ON && typeof window !== 'undefined') window.__perfmark = PM;   // 旗切では何も置かない
const s = (ms) => (ms == null ? '-' : (ms / 1000).toFixed(1));
function phaseNow() { const LT = window.__loadTimes; const b = window.__game?.battle; if (b && b.t > 0 && !window.__game.paused) return '戦' + Math.floor(b.t) + '秒'; return (LT && LT.phase) || '支度'; }
function watch() {
  // 50ms ごとに起き、遅れた分を止まりとして覚える（上位 5 つ・その時の段）
  let prev = performance.now();
  const tick = () => {
    const now = performance.now(), gap = now - prev - 50; prev = now;
    if (gap > 150) { PM.gaps.push([Math.round(gap), phaseNow(), Math.round((now - (window.__loadTimes?.beganMs || 0)) / 100) / 10]); PM.gaps.sort((a, b) => b[0] - a[0]); PM.gaps.length = Math.min(PM.gaps.length, 5); }
    setTimeout(tick, 50);
  };
  setTimeout(tick, 50);
  // 戦の中のコマの間（requestAnimationFrame の間）：開戦から 30 秒の最長・50ms 越え・100ms 越え
  const raf = (t) => { const b = window.__game?.battle; if (b && b.t > 0 && b.t < 30) { if (PM.last) { const d = t - PM.last; PM.frames.push(d); } PM.last = t; } else PM.last = 0; requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
function table() {
  const LT = window.__loadTimes || {}, st = LT.stages || {}, f = PM.frames;
  if (LT.battle && LT.battle !== PM.battle) { PM.battle = LT.battle; PM.gaps = []; PM.frames = []; }
  const fr = f.length ? { max: Math.round(Math.max(...f)), o50: f.filter((x) => x > 50).length, o100: f.filter((x) => x > 100).length, fps: Math.round(1000 * f.length / f.reduce((a, b) => a + b, 0)) } : null;
  const rows = [
    `戦 ${LT.battle || '-'}　画質 ${LT.quality || '-'}`,
    `支度の計 ${s(LT.total)}秒（読み ${s(LT.defs)}・素材 ${s(LT.assets)}・組立て ${s(LT.buildOnly)}）`,
    `人 ${s(LT.humansWarm)}・絵 ${s(LT.compile)}・最初の描き ${s(LT.first)}`,
    `空描きと隠れ組み ${s(LT.soloMs)}秒・組んだ描き方 ${LT.dryN ?? '-'}`,
    '段の時刻：' + Object.entries(st).map(([k, v]) => `${k} ${s(v.ms)}`).join('・'),
    '止まり：' + (PM.gaps.length ? PM.gaps.map(([g, p, at]) => `${s(g)}秒（${p}・${at}秒目）`).join('・') : '無し'),
    fr ? `開戦30秒：最長 ${fr.max}ms・50ms越え ${fr.o50}・100ms越え ${fr.o100}・${fr.fps}fps` : '開戦30秒：まだ',
  ];
  let el = document.getElementById('f72pm');
  if (!el) { el = document.createElement('div'); el.id = 'f72pm'; el.style.cssText = 'position:fixed;left:4px;top:4px;z-index:2147483647;max-width:62vw;padding:4px 6px;background:rgba(0,0,0,.78);color:#fff;font:12px/1.35 monospace;white-space:pre-wrap;pointer-events:none'; document.body.appendChild(el); }
  el.textContent = rows.join('\n');
}
if (ON && typeof window !== 'undefined') {
  window.addEventListener('risshin-preparation-progress', () => { const LT = window.__loadTimes; if (LT && LT.phase && LT.phase !== PM.lastPhase) { PM.lastPhase = LT.phase; try { performance.mark('rs:' + LT.battle + ':' + LT.phase); } catch (e) { /* 印が打てなくても続ける */ } } });
  watch();
  setInterval(() => { try { table(); } catch (e) { /* 表が出せなくても続ける */ } }, 500);
}
export const PERFMARK = ON;
