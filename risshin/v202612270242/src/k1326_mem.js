// 12/23 kaito2 落ちる戦②（K1326 佐和山 段8・K1327 手取川＝戦の十分過ぎに WebContent が落ちる）：戦が始まった後の「持ちっぱなし」の片付け。
//   調べ（prototype/tools/_k2_churn.mjs・_k2_live.mjs・_k2_who.mjs、iPhone 横の見なし・佐和山）：
//   - 戦の中で作っては捨てる大きな配列は 200 秒で約 40MB（10 秒ごと 0.2〜5MB・段3 の 130 秒台も 2.9MB）＝伸びの元は作り捨てでない。
//   - 天井の元は、戦の間ずっと生きている外の入れ物（ArrayBuffer）約 250MB。JSC は生きている量に比べて次の大きな GC までの余りを取るので、持ちっぱなしを減らした分の倍ほど山が下がる。
//   - 持ち主を作った所で分けると、一度も描かれない絵の束（bin_assets の fetch 26MB）・支度だけで使う使い回しの配列（props.js KS 3MB）が、誰も読まないのに残っていた。
//   ここでは戦が始まって 15 秒たった時と、その後 30 秒ごとに、①読んでから 20 秒送られていないファイルの絵の中身を手放す（要る時は読み直す口つき・bin_assets.js dropIdleFileTextures）
//   ②城の束を組む使い回しの配列を返す（props.js kitScratchFree）。描く物・GPU の中身は変えない。量り：window.__k1326mem。?k1326mem=0 で前
import { dropIdleFileTextures } from './bin_assets.js';
import { kitScratchFree } from './props.js';
import { F72LEAK } from './f72_rows.js';
const ON = typeof location === 'undefined' || !/[?&]k1326mem=0(&|$)/.test(location.search);
export const K1326MEM = { on: ON, runs: 0, texMB: 0, kitMB: 0, err: 0 };
if (typeof window !== 'undefined') {
  window.__k1326mem = K1326MEM;
  let lastB = null, nextT = 15;
  const tick = () => {
    const b = window.__game && window.__game.battle, R = window.__renderer;
    if (!b || b.ended || !b.army || !R || !R.properties) { lastB = null; return; }
    // 12/23 クラウド F72（K727・?f72leak=1 の時だけ）：控えを弱い参照にし、戦を出た後〜次の時計（3 秒）の間、前の戦を丸ごと掴まない（次の戦の読み込みの山と重なっていた）
    if (b !== (F72LEAK ? lastB?.deref() : lastB)) { lastB = F72LEAK ? new WeakRef(b) : b; nextT = 15; }
    if (!(b.t >= nextT)) return;
    nextT = b.t + 30;
    try {
      const P = R.properties;
      K1326MEM.texMB = +(K1326MEM.texMB + dropIdleFileTextures((t) => !!P.get(t).__webglTexture) / 1048576).toFixed(1);
      K1326MEM.kitMB = +(K1326MEM.kitMB + kitScratchFree() / 1048576).toFixed(1);
      K1326MEM.runs++;
    } catch (e) { K1326MEM.err++; }
  };
  if (ON) setInterval(tick, 3000);
}
