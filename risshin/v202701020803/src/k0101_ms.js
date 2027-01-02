// 1/1 K0101MS（雲JP40・1.16 の落ちの手がかり・既定は切＝?k0101ms=1 か自動の遊びの x_ms0101 の時だけ）：段の境が来ない長い段の中の読み直し。
//   根：iPhone の WebContent は頁の長さで伸びる（WebKit 側）。段の境の読み直し（main.js __cpStepHook）は境が来た時しか働かない。
//   1.16 の実機の通しの小谷は、最後の境が戦の 95 秒（段 2）で、次の境が来ないまま頁 571 秒で落ちた（docs/specs/k1231_winleave.md の追い）。
//   → 境で読み直すはずの秒（戦の def.stepReloadSec・無ければ 720・途中から続けた頁は 300）を MARGIN 秒 過ぎても同じ頁のままなら、
//     止まりの見張りと同じ道（今の所を書き残して頁を作り直し、同じ所から続ける）で一度だけ読み直す。同じ戦は 10 分に一度まで（止まりの見張りの鍵と同じ）。
//   ここは決めだけ（毎コマは通らない。main.js が五秒に一度 呼ぶ）。紙 docs/specs/k0101ms_odani_0101.md
export const K0101MS_MARGIN = 120;
export function k0101msOn(search, autoplay) {
  return /[?&]k0101ms=1(&|$)/.test(String(search || '')) || /(^|,)x_ms0101(,|$)/.test(String(autoplay || ''));
}
export function k0101msLimit({ stepReloadSec = 0, resumed = false, hr = true } = {}) {
  return (resumed ? 300 : (hr && stepReloadSec > 0 ? stepReloadSec : 720)) + K0101MS_MARGIN;
}
export function k0101msDue(o) { return (o?.pageSec || 0) >= k0101msLimit(o); }
