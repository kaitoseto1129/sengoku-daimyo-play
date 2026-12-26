// K1554（kaito 12/26「戻るのボタンの大きさが小さすぎるから目立つように」）：武将登用ガチャと、その中の画面の戻る釦。
//   前は右上の「✕」「‹」だけの小さな四角。左上の大きい［＜ 戻る］（高さ 48px・字 18px・金の縁）にする。?try=1 の裏・?k1554=0 で前
export const K1554 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1554');
const CSS = `button.k1554-back,.koukan button.k1554-back,.toyo button.k1554-back,.olh button.k1554-back,.k7 .hd button.k1554-back{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:48px;min-width:112px;margin:0;padding:0 18px 0 10px;box-sizing:border-box;background:#14120fee;color:#f6e7bc;border:2px solid #e8c77a;border-radius:6px;box-shadow:0 0 10px #e8c77a55;font-family:inherit;font-size:18px;font-weight:700;line-height:1;letter-spacing:.08em;white-space:nowrap;cursor:pointer}
button.k1554-back svg{width:22px;height:22px;flex:none}
.toyo.k1554 .ty-foot button[data-a="back"],.toyo.k1554 .ty-foot button[data-a="no"],.toyo.k1554 .tyd-foot button[data-a="back"],.koukan.k1554 .kk-foot button[data-a="back"],.koukan.k1554 .kk-foot button[data-a="no"]{min-height:48px;font-size:18px;border:2px solid #e8c77a}`;
export function k1554Css() {
  if (document.getElementById('k1554-css')) return;
  const s = document.createElement('style'); s.id = 'k1554-css'; s.textContent = CSS; document.head.appendChild(s);
}
// attrs＝呼ぶ側の押し分けの印（data-a="close" や class="ol-back"）。字は「戻る」だけ（端末の戻る＝k1256_back が同じ字で探す）
export const k1554Back = (attrs = '', cls = '') => `<button type="button" class="k1554-back${cls ? ` ${cls}` : ''}" ${attrs} aria-label="戻る"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>戻る</button>`;
