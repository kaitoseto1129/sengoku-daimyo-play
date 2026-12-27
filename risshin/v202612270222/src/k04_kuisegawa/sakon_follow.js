// 12/19 クラウド 杭瀬川の持ち主（act bot --mobile --render 0535「任務で名を挙げた島左近が一度も遊び手の前に出ない・一番近くて106m」）：
//   続きの段「押して来る島左近の旗本を押し返せ」の一戦の間だけ、伏兵の段から残る左近の旗本（討てない馬上の左近）を本人の四十m 先まで進め、旗と姿を見せる（hold のまま・斬りかからない）。
//   共通の tokugawa_more.js に書くと重さの帳が八戦を測る「共通」になるので、杭瀬川の物としてここから MORE の杭瀬川の行へ足す（oda_more2.js の MORE2.tano.followAt と同じ手）。?k1219sk=0 で前
import { MORE } from '../tokugawa_more.js';

const OFF = typeof location !== 'undefined' && /[?&]k1219sk=0\b/.test(location.search);
const OFF2 = typeof location !== 'undefined' && /[?&]k1223sk2=0\b/.test(location.search);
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
          // 12/23 15:20 UTC 同じ持ち主（act bot --mobile 1423 の524秒〔失〕：本人が討てない馬上の左近の前で命100のまま四十秒突き続け、段の組から外れて「場」に数えられず K780 の負け）：
          //   着いたら持ち場で構え直す（hold・aggro のまま寄った本人へは旗本の侍が斬り返す＝討てる相手が前に出る）。?k1223sk2=0 で前
          if (!OFF2) g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...gg.dest }; };
        }
      }
    }
    return P;
  };
}

// 12/23 15:20 UTC 同じ持ち主：「押して来る島左近の旗本を押し返せ」の段は、本人が左近の旗本の二十五m 内で動くか刃を振っている秒も段の「場」に数える
//   （段の組＝先手・鉄砲組だけを見る b_depth の K1212DPN では、段の名の相手＝左近の旗本と斬り合っても数えられなかった）。数と強さは同じ・?k1223sk2=0 で前
export function sakonNearTick(rt, dt) {
  if (OFF || OFF2) return;
  const C = rt.flags?.dp?.cur;
  if (!C || C.s?.kind !== 'fight' || !rt.player?.u?.alive) return;
  // 12/23 15:40 UTC 同じ持ち主：0721 の「大垣の城の外に残る福原の物見を払え」〔失〕も同じ形（本人が命100のまま四十秒同じ所で突き続け）＝続きの段のどれでも、
  //   段に残る討てない大将の旗本（明石全登・島左近）と斬り合う秒は場に数える（討てない大将が前に立つと、本人の刃が段の組に届かない）
  const titles = spec._k1223T || (spec._k1223T = new Set(spec.rows.map((r) => r.fight?.title).filter(Boolean)));
  if (!titles.has(C.s?.title)) return;
  if (!rt.player.u.swing && (rt.player.idleIn || 0) > 3) return;
  const pp = rt.player.u.pos;
  for (const g of rt.army.groups) if (g.team === 1 && g.count && (g.name === '島左近の旗本' || g.name === '明石全登の旗本') && g.units.some((u) => u.alive && !u.gone && Math.abs(u.pos.x - pp.x) < 25 && Math.abs(u.pos.z - pp.z) < 25 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 25)) { C.nearT = (C.nearT || 0) + dt; return; }
}

// 12/26 14:15 UTC 同じ持ち主（歴史好き bot --mobile 1357 の200秒★★「島左近の備[attack]11 が棒立ち」・POSLOG 1409：布陣の表から足した島左近の備は
//   ③の伏兵で attack になるが的（focus）が無く、本人の五十〜九十五m 先で十数秒ずつ構えたまま立つ（fujin_place の付き従いの move が来るまで動かない）。
//   杭瀬川の足した備（fujin_fill_data の杭瀬川の行）が attack・的無し・誰も斬り合わず、本人の十二〜百十m に居る時は、本人の所へ駆けさせる（着けば attack に戻る）。
//   数・刃・足は同じ・一秒ごと・?k1226fw=0 で前
import { FILL } from '../fujin_fill_data.js';
const FW_OFF = typeof location !== 'undefined' && /[?&]k1226fw=0\b/.test(location.search);
const FW_NAMES = new Set((FILL.k04_kuisegawa || []).filter((f) => f.team === 1).map((f) => f.name));
const FW3_OFF = /[?&]k1226fw3=0\b/.test(globalThis.location?.search || '');
export function fillWakeTick(rt, dt) {
  if (FW_OFF || !FW_NAMES.size || !rt.player?.u?.alive) return;
  const F = rt.flags;
  if ((F._k1226fwT = (F._k1226fwT || 0) + dt) < 1) return;
  F._k1226fwT = 0;
  const P = rt.player.u.pos, lim = Math.min(rt.def?.moveLim || 176, rt.world?.half || 250) - 16;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.order !== 'attack' || g.focus || !FW_NAMES.has(g.name)) continue;
    let near = 1e9, busy = false;
    for (const u of g.units) {
      if (!u.alive || u.gone) continue;
      if (u.target && u.target.alive) { busy = true; break; }
      near = Math.min(near, Math.hypot(u.pos.x - P.x, u.pos.z - P.z));
    }
    // 12/26 17:30 UTC クラウド 杭瀬川の持ち主（せっかち bot 1713 の③六十秒目★★「任務札が変わらず敵もいない」）：③の旗の防戦では二十四m より遠ければ呼ぶ（三十m 内を空けない）。?k1226fw3=0 で前
    if (busy || near < (F.step === 3 && !FW3_OFF ? 24 : 12) || near > 110) continue;
    g.order = 'move'; g.dest = { x: Math.max(-lim, Math.min(lim, P.x)), z: Math.max(-lim, Math.min(lim, P.z)) };
    g.onArrive = (gg) => { gg.order = 'attack'; gg.onArrive = null; };
  }
}
