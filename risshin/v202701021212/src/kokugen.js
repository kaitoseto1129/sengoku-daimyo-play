// 刻限の赤い線（12/29 b6 の声：根来の段3「大門を打ち破れ」は 360 秒で負けるのに、残りがどこにも見えない）
//   刻限で負ける決めを自分で持つ戦が、その決めの前で kokugen(rt, 残りの秒) を呼ぶ。残り 60 秒から、任務の札の下の縁に細い赤い線を出し、残りに合わせて縮める。
//   字・札・釦は足さない。点滅も滑る動きも無い（「動きを減らす」でも同じ）。書き換えは一秒に一度まで。刻限の無い段には出ない。?koku=0 で前
const ON = !(typeof location !== 'undefined' && /[?&]koku=0(&|$)/.test(location.search)), SEC = 60;
let el = null, bar = null;
export function kokugen(rt, left) { const K = rt._koku || (rt._koku = { left: 0, at: 0, no: 0 }); K.left = left; K.at = rt.t; }
export function kokugenTick(host, rt) {
  const K = rt._koku, fresh = ON && K && !rt.over && !rt.flags?.ending && Math.abs(rt.t - K.at) < 1.2;   // 呼ばれなくなったら（段が済んだ・旗に着いた）消す
  const n = fresh && K.left > 0 && K.left <= SEC ? Math.ceil(K.left) : 0;
  if (!n && (!bar || bar._n === 0)) return;
  if (!bar) { bar = document.createElement('i'); bar.className = 'koku'; bar.setAttribute('aria-hidden', 'true'); bar.style.cssText = 'position:absolute;left:0;bottom:0;height:3px;background:#ff3b2f;pointer-events:none;display:none'; }
  if (el !== host || bar.parentNode !== host) { el = host; host.appendChild(bar); }
  if (bar._n === n) return;
  bar._n = n; bar.style.setProperty('display', n ? 'block' : 'none', 'important'); if (n) /* 札の子は任務の一行だけを見せる決まり（!important）より強く */ bar.style.width = (n / SEC * 100).toFixed(1) + '%';
}
