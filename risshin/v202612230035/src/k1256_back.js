// K1256（kaito 12/20「全部直して」・docs/review/zensen_ux_1220.md H11）：Web 版で端末の「戻る」（Safari の左端からなぞる・Android の戻る釦）を押すと、
//   ゲームの外（前の頁・白い頁）へ出てしまい、遊んでいた所が消えた。最初に画面に触れた時に履歴を一つ積み、「戻る」はゲームの中の戻るに替える：
//   画面の左上の戻る釦（topBack）があればそれを押し、戦の中なら「止める」を押す。どちらも無い所では何もしない（外へ出ない）。?k1256back=0 で前
const ON = typeof window !== 'undefined' && /^https?:$/.test(location.protocol) && !/[?&]k1256back=0\b/.test(location.search) && !/[?&](bot|norender)\b/.test(location.search);
const vis = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
function onBack() {
  try { history.pushState({ k1256: 1 }, ''); } catch (e) { /* 積めなくてもよい */ }
  // 重ねた札（問屋の「✕ 戻る」・図鑑の「戻る」など）を先に閉じる。無ければ画面の左上の戻る（topBack）
  const ov = [...document.querySelectorAll('button')].filter((b) => vis(b) && /^[✕×‹<]?\s*戻る$/.test((b.textContent || '').trim()) && !b.classList.contains('topback')).pop();
  if (ov) { ov.click(); return; }
  const tb = [...document.querySelectorAll('.topback')].filter(vis).pop();
  if (tb) { tb.click(); return; }
  const pause = [...document.querySelectorAll('button[aria-label="止める"]')].find(vis);
  if (pause) pause.click();
}
export function installBackGuard() {
  if (!ON || window.__k1256b) return;
  window.__k1256b = 1;
  // 人の手が触れる前に積んだ履歴は、ブラウザが「戻る」で飛ばす（Chrome の履歴の決まり）ので、最初に触れた時に積む
  const arm = () => {
    removeEventListener('pointerdown', arm, true); removeEventListener('keydown', arm, true);
    try { history.pushState({ k1256: 1 }, ''); } catch (e) { return; }
    addEventListener('popstate', onBack);
  };
  addEventListener('pointerdown', arm, true); addEventListener('keydown', arm, true);
}
