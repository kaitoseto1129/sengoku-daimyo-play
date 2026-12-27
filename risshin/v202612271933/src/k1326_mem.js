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
// 12/27 立身 4・5番（1.14 有岡・本能寺 signal 9・?r45idle=1 の時だけ・既定は前のまま）：一度目の片付けを開戦 15 秒から 1 秒へ早め、読んでから 8 秒送られていない絵も手放す。
//   量り（描く道・本能寺・開戦 15 秒・GC 後）：外の入れ物 308MB のうち、場に出ない具足の絵（kacchu2 の雑兵・武将・大将・足軽の col・nrm・orm・msk、K2.tex）が約 25MB、
//   一度も送られずに残っていた。実機は開戦 10 秒前後で落ちるので、15 秒目の一度目の片付けに間に合っていなかった。後で出番が来た絵は今と同じ「平均の色の段で一度描き、裏で読み直す」
//   12/27 19時 立身 4・5番：既定を入へ（関所の列で有岡・本能寺を流して決める・?r45idle=0 で前の 15 秒・20 秒）
const R45IDLE = typeof location !== 'undefined' && !/[?&]r45idle=0(&|$)/.test(location.search);
const FIRST_T = R45IDLE ? 1 : 15, MIN_AGE = R45IDLE ? 8000 : 20000;
export const K1326MEM = { on: ON, runs: 0, texMB: 0, kitMB: 0, err: 0, r45: R45IDLE };
if (typeof window !== 'undefined') {
  window.__k1326mem = K1326MEM;
  let lastB = null, nextT = FIRST_T, lastAt = 0;
  const tick = () => {
    const b = window.__game && window.__game.battle, R = window.__renderer;
    if (!b || b.ended || !b.army || !R || !R.properties) { lastB = null; return; }
    // 12/23 クラウド F72（K727・?f72leak=1 の時だけ）：控えを弱い参照にし、戦を出た後〜次の時計（3 秒）の間、前の戦を丸ごと掴まない（次の戦の読み込みの山と重なっていた）
    if (b !== (F72LEAK ? lastB?.deref() : lastB)) { lastB = F72LEAK ? new WeakRef(b) : b; nextT = FIRST_T; lastAt = 0; }
    // r45idle：一度目は読み込みの札が消えて（人の支度 primeHumans・絵の送りの後）1 秒（壁の時計。始めの札や間で b.t が進まない間も）
    if (R45IDLE && nextT === FIRST_T) { if (document.getElementById('loading')?.hidden === false) return; if (!lastAt) lastAt = performance.now(); if (performance.now() - lastAt < 1000) return; lastAt = 0; nextT = Math.max(b.t || 0, FIRST_T) + 30; }
    else { if (!(b.t >= nextT)) return; nextT = b.t + 30; }
    try {
      const P = R.properties;
      K1326MEM.texMB = +(K1326MEM.texMB + dropIdleFileTextures((t) => !!P.get(t).__webglTexture, MIN_AGE) / 1048576).toFixed(1);
      K1326MEM.kitMB = +(K1326MEM.kitMB + kitScratchFree() / 1048576).toFixed(1);
      K1326MEM.runs++;
    } catch (e) { K1326MEM.err++; }
  };
  if (ON) setInterval(tick, R45IDLE ? 1000 : 3000);
}
