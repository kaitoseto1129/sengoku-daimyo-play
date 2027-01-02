// K1256（kaito 12/20「全部直して」・docs/review/zensen_ux_1220.md H11）：Web 版で端末の「戻る」（Safari の左端からなぞる・Android の戻る釦）を押すと、
//   ゲームの外（前の頁・白い頁）へ出てしまい、遊んでいた所が消えた。最初に画面に触れた時に履歴を一つ積み、「戻る」はゲームの中の戻るに替える：
//   画面の左上の戻る釦（topBack）があればそれを押し、戦の中なら「止める」を押す。どちらも無い所では何もしない（外へ出ない）。?k1256back=0 で前
const ON = typeof window !== 'undefined' && /^https?:$/.test(location.protocol) && !/[?&]k1256back=0\b/.test(location.search) && !/[?&](bot|norender)\b/.test(location.search);
const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';   // J-2：offsetParent は fixed の .topback で null。display:none の中は四角が無い
// offsetParent がある釦は今まで通り押す（送れる枠の外へ出た「戻る」も）。fixed の釦（offsetParent が null）だけは、前の札（読み込み・購入・確かめ）に
//   隠れて指が届かなければ押さない（釦の真ん中の一点で見る）
const covered = (e) => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && !e.contains(h) && !h.contains(e); };
const can = (e) => vis(e) && (e.offsetParent !== null || !covered(e));
function onBack() {
  try { history.pushState({ k1256: 1 }, ''); } catch (e) { /* 積めなくてもよい */ }
  // 重ねた札（問屋の「✕ 戻る」・図鑑の「戻る」など）を先に閉じる。無ければ画面の左上の戻る（topBack）
  const ov = [...document.querySelectorAll('button')].filter((b) => can(b) && /^[✕×‹<]?\s*戻る$/.test((b.textContent || '').trim()) && !b.classList.contains('topback')).pop();
  if (ov) { ov.click(); return; }
  const tb = [...document.querySelectorAll('.topback')].filter(can).pop();
  if (tb) { tb.click(); return; }
  const pause = [...document.querySelectorAll('#side-pause, button[aria-label="止める"], button[aria-label="一時停止"]')].find(vis);   // 12/25：止める釦の印は「一時停止」（#side-pause）で、前の探し方では見つからず戻るで戦が止まらなかった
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

// 12/24 F64（K583 の続き・?f64fit=1・既定切）：Android の戻る釦は殻が document へ Escape を送る（MainActivity）。画面ごとの onkeydown は焦点が札の中にある時しか受けず、
//   武具屋（城下へ戻る）・図鑑・実績の戻る釦が死んでいた（設定・戦を選ぶ札・日本地図は元から効く）。誰も反応しなかった時だけ（50ms 見て画面が変わらない時だけ）、
//   一番上に出ている『戻る・閉じる』の釦を押す。戦の中・勝った後の結果の札（戻る釦が無い）には触れない。
if (typeof window !== 'undefined' && typeof document !== 'undefined' && /[?&]f64fit=1(&|$)/.test(location.search || '') && !window.__f64escBack) {
  window.__f64escBack = 1;
  const visible = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.disabled;   // position:fixed の戻る釦（.topback）は offsetParent が null になるので使わない
  const sig = () => [...document.querySelectorAll('#screen, #pause, #paywall, dialog')].map((e) => e.id + (e.hidden ? 'h' : '') + (e.innerText || '').length).join('|') + '#' + document.querySelectorAll('button').length;
  let before = '';
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') before = sig(); }, true);
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || ev.defaultPrevented) return;
    setTimeout(() => {
      if (sig() !== before) return;   // 誰かが反応した
      const cnt = (k) => { try { const o = (window.__f64escCount ||= {}); o[k] = (o[k] || 0) + 1; } catch (e) { /* 数えられなくても */ } };   // 数える（関所用・どこで何回止めたか／押したか）
      if (window.__game && window.__game.battle) { cnt('skip戦の中'); return; }   // 戦の中は止める（ゲームの Esc）
      if (document.getElementById('paywall') || document.getElementById('loading')?.hidden === false) { cnt('skip札か読み込み'); return; }
      const re = /^[✕×‹<]?\s*(戻る|閉じる|.+へ戻る|Back|Close|Back to .+|Return to .+|Return home)$/i;
      const cands = [...document.querySelectorAll('button, a.btn')].filter((b) => visible(b) && re.test((b.textContent || '').trim()) && !b.closest('#hud, #pause'));
      const top = cands[cands.length - 1];
      if (top) { cnt('押した:' + (document.getElementById('screen')?.hidden === false ? '画面 ' + (document.getElementById('screen').innerText || '').replace(/\s+/g, ' ').slice(0, 14) : '他') + '｜' + (top.textContent || '').trim().slice(0, 14)); top.click(); } else cnt('押す釦なし');
    }, 50);
  });
}
