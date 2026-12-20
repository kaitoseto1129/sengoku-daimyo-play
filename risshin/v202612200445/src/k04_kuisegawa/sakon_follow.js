// 12/19 クラウド 杭瀬川の持ち主（act bot --mobile --render 0535「任務で名を挙げた島左近が一度も遊び手の前に出ない・一番近くて106m」）：
//   続きの段「押して来る島左近の旗本を押し返せ」の一戦の間だけ、伏兵の段から残る左近の旗本（討てない馬上の左近）を本人の四十m 先まで進め、旗と姿を見せる（hold のまま・斬りかからない）。
//   共通の tokugawa_more.js に書くと重さの帳が八戦を測る「共通」になるので、杭瀬川の物としてここから MORE の杭瀬川の行へ足す（oda_more2.js の MORE2.tano.followAt と同じ手）。?k1219sk=0 で前
import { MORE } from '../tokugawa_more.js';

const OFF = typeof location !== 'undefined' && /[?&]k1219sk=0\b/.test(location.search);
const spec = MORE.k04_kuisegawa;
if (spec && !OFF && !spec.followAt) {
  spec.followAt = (rt, f) => {
    const P = rt.player.u.pos;
    if (f.title === '島左近の押し') {
      const g = rt.army.groups.find((x) => x.team === 1 && x.name === '島左近の旗本' && x.units.some((u) => u.alive && u.name === '島左近'));
      if (g) {
        const c = g.center(), dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz) || 1;
        if (d > 45) {
          const lim = Math.min(rt.def?.moveLim || 176, rt.world?.half || 250) - 16;
          g.order = 'move'; g.dest = { x: Math.max(-lim, Math.min(lim, P.x + dx / d * 40)), z: Math.max(-lim, Math.min(lim, P.z + dz / d * 40)) }; g.speed = 3.2; g.focus = null;
        }
      }
    }
    return P;
  };
}
