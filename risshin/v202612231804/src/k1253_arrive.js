// K1253（kaito 12/20「全部直して」・全65戦の遊び：7戦で「行き先の印に着いても、6秒なにも起きない」）：
//   行き先の印（戦の決めた印・自前のピン）の10m内に着いて、3秒たっても任務の札が変わらない時は、右上の任務の札の縁を二度光らせて「次は札の通りにする」と目で示す。
//   字・台詞は足さない（戦の字幕は出さない決まり）。印ごとに一度だけ。毎コマは数を比べるだけで DOM は光らせる時だけ触る。?k1253arr=0 で前
const ON = typeof location === 'undefined' || !/[?&]k1253arr=0\b/.test(location.search);

const ST = new WeakMap();
function pinOf(rt) {
  try {
    const gid = rt.def.guideMarker?.(rt);
    const m = gid && rt.markers?.find((q) => q.id === gid);
    if (m) { const p = typeof m.pos === 'function' ? m.pos() : m.pos; if (p) return { key: `${gid}:${Math.round(p.x / 5)},${Math.round(p.z / 5)}`, x: p.x, z: p.z, wait: !!(m.waitAction || m.waitGuide) }; }
    const mp = (!gid || !rt.def.guideMarker) ? rt.def.missionPin?.(rt) : null;
    if (mp && Number.isFinite(mp.x)) return { key: `pin:${Math.round(mp.x / 5)},${Math.round(mp.z / 5)}`, x: mp.x, z: mp.z, wait: false };
  } catch { /* 印が読めなければ何もしない */ }
  return null;
}
// K1253 ②（全65戦の遊び：大河内で90〜357秒の四分半、任務の札が空だった）：段の任務は使番が本人へ運ぶ（script_orders.js の relayObjective）。
//   使番が着けない（道の塞がった坂・遠い本陣）と、札がいつまでも出なかった。運び始めて20秒たっても届かない札は、その場で札にする（使番の台詞は出さない）。?k1253relay=0 で前
const RELAY = typeof location === 'undefined' || !/[?&]k1253relay=0\b/.test(location.search);
function relayLate(rt) {
  const L = rt.orderObjectives; if (!L || !L.size) return;
  for (const [id, o] of L) {
    if (o.state || rt.t - (o.t ?? rt.t) < 20) continue;
    if ((rt.objectives || []).some((x) => x.id === id && x.text === o.text)) { L.delete(id); continue; }
    L.delete(id);   // 遅れて着いた使番は、札が自分の物でないので何もしない（script_orders.js の apply の初めの確かめ）
    try { const n = rt.obj(id, o.text, o.kind, true); if (n) n.progress = o.progress || n.progress; } catch (e) { console.error(e); }
  }
}
export function arriveTick(rt, dt) {
  if (RELAY && rt && !rt.over && rt.t >= (rt._k1253rT || 0)) { rt._k1253rT = rt.t + 1; relayLate(rt); }
  if (!ON || !rt || rt.over || rt.phase === 'brief' || rt.def?.town || rt.def?.dojo) return;
  let s = ST.get(rt); if (!s) { s = { t: 0, seen: new Set(), pend: null }; ST.set(rt, s); }
  s.t += dt; if (s.t < (s.next || 0)) return; s.next = s.t + 0.5;   // 半秒に一度
  const u = rt.player?.u; if (!u?.alive) return;
  const objKey = (rt.objectives || []).map((o) => o.text + (o.state || '')).join('|');   // 進みの字（残り秒など）は毎秒変わるので見ない
  if (s.pend) {
    if (objKey !== s.pend.obj || rt.phase !== s.pend.ph) { s.pend = null; return; }
    if (s.t - s.pend.t >= 3) {
      s.pend = null;
      if (rt.army?.nearestEnemy?.(u, 20)) return;   // 敵が近ければ斬り合いが起きている
      const el = document.getElementById('h-prog'); if (!el || el.hidden) return;
      // 縁を二度光らせる（戦の札の CSS は !important が多いので、その時だけ要素の style に !important で書く。動きを減らす設定では一度だけ点ける）
      const rm = document.documentElement.classList.contains('reduce-motion') || document.body.classList.contains('rm');
      const on = () => { el.style.setProperty('outline', '3px solid rgba(240,200,110,.95)', 'important'); el.style.setProperty('outline-offset', '2px', 'important'); };
      const off = () => { el.style.removeProperty('outline'); el.style.removeProperty('outline-offset'); };
      on(); if (rm) setTimeout(off, 1600); else { setTimeout(off, 450); setTimeout(on, 750); setTimeout(off, 1300); }
    }
    return;
  }
  const p = pinOf(rt); if (!p || p.wait || s.seen.has(p.key)) return;
  if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) > 10) return;
  s.seen.add(p.key); s.pend = { t: s.t, obj: objKey, ph: rt.phase };
}
