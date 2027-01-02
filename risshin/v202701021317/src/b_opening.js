// 長い行軍を省いた開戦・場面替えでだけ使う。地形と兵の傷は変えない。
export function placeGroup(rt, g, x, z) {
  if (g.routed) return;
  g.anchor.x = x; g.anchor.z = z;
  g.order = 'hold'; g.dest = null; g.path = null; g.pathIdx = 0;
  g.onArrive = null; g.pending = null; g.focus = null;
  g.target = null;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.woundOut || u.rearWound) continue;
    const at = g.slotPos(u.slot, g.initial);
    u.pos.set(at.x, rt.world.heightAt(at.x, at.z), at.z);
    u.mesh.position.copy(u.pos);
    u.moveTo = null; u.target = null;
    if (u._rvP) u._rvP[0] = u._rvP[1] = NaN;   // 12/01 K738：川の覚えを忘れる（army_move.js の riverMem）
  }
}

export function placePlayer(rt, x, z, heading) {
  const u = rt.player.u, dx = x - u.pos.x, dz = z - u.pos.z;
  for (const t of rt.tomoUnits || []) if (t.alive && !t.gone && !t.woundOut) {
    t.pos.x += dx; t.pos.z += dz; t.pos.y = rt.world.heightAt(t.pos.x, t.pos.z);
    t.mesh.position.copy(t.pos); t.moveTo = null; t.target = null;
  }
  if (heading !== undefined) { u.heading = heading; rt.player.yaw = heading; }
  u.pos.set(x, rt.world.heightAt(x, z), z);
  u.mesh.position.copy(u.pos); u.moveTo = null; u.target = null;
  if (u._rvP) u._rvP[0] = u._rvP[1] = NaN;   // 12/01 K738：川の覚えを忘れる（army_move.js の riverMem）
  bringHorse(rt);
}

// 12/30 Kaito：K1719 の消しを既定で入に（関所は 0f40ae78bf2 で通って main に在り、旗の陰のままだった。?f12btn=0 で前）
const F12BTN = !(typeof location !== 'undefined' && /[?&]f12btn=0(&|$)/.test(location.search));   // 12/27 K1719：要らなくなった移しのボタンを消す
// K667（kaito 11/25「ワープは全部禁止。させたいならボタンを押させる」）：戦の途中で本人を別の所へ移す時はこれを使う。
//   開戦の二秒以内か 6m 以内なら今まで通り置く（飛んだと分からない）。それより遠ければ勝手には動かさず、
//   「何が起きるか」を書いたボタンを出し、押した時だけ placePlayer と同じに移す。押さずに自分の足で近づけば（8m 以内）ボタンは消える。
//   label は「本陣へ移る」のように何が起きるかを書く。戻り値：その場で置いたら true。
export function moveOrAsk(rt, x, z, heading, label, opts) {
  return askThen(rt, x, z, label, () => placePlayer(rt, x, z, heading), opts);
}
// K1903（aimi 12/31「次の場所へ移る が ずっと示されてるから、削除して」）：釦は既定で出さない。行き先のピンと地面の矢だけで、自分の足（馬）で行く（勝手にも移さない＝K667 のまま）。
//   出すのは呼び手が { must: true } を付けた所だけ：歩いては行けない所（一乗谷の城下・二条御所など）と、詰まった・落ちた時の助け。?k1903=0 で前
export const K1903 = !/[?&]k1903=0(&|$)/.test(globalThis.location?.search || '');
// 本人の移しの本体 fn を、近い時（6m 以内・開戦の二秒以内）はすぐ、遠い時は書いたボタンを押した時だけ呼ぶ。すぐ呼んだら true
export function askThen(rt, x, z, label, fn, opts) {
  const u = rt.player?.u; if (!u) return false;
  globalThis.__k1903log?.(rt, x, z, label, !!opts?.must);   // 道具 _k1903.mjs の数えだけ
  if ((rt.t || 0) < 2 || (Math.hypot(x - u.pos.x, z - u.pos.z) <= 6 && Math.abs(rt.world.heightAt(x, z) - u.pos.y) < 3)) { fn(); return true; }
  if (typeof document === 'undefined') return false;
  rt._warpBtn?.remove();
  if (K1903 && !opts?.must) { rt._warpBtn = null; if (rt.flags) rt.flags.warpTo = { x, z }; return false; }   // warpTo：歩いて行く先（伏見の道引きが見る）
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'k667-warp'; el.textContent = label || 'そこへ移る';
  el.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:41;min-height:44px;padding:10px 22px;border-radius:8px;'
    + 'background:#1b1410;color:#efe6d2;border:2px solid #c9a24b;font:600 16px/1.4 "Hiragino Mincho ProN","Yu Mincho",serif;cursor:pointer;touch-action:manipulation;';
  const gone = () => { el.remove(); if (rt._warpBtn === el) rt._warpBtn = null; };
  el.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation(); gone();
    if (rt.over || !rt.player?.u?.alive) return;
    rt.warpOk = true; fn();
  });
  document.body.appendChild(el); rt._warpBtn = el;
  // 12/25 kasanari：釦が右上の任務の札と上の丸い矢印に乗り、任務の字が読めなかった。掛かる物があれば、その下へ下げる。
  //   測るのは出した時と、下の一秒ごとの見張りだけ。?kasanari=0 で前
  const clear = () => {
    if (!document.documentElement.classList?.contains('tc-kasanari')) return;
    const b = el.getBoundingClientRect(); let top = 0;
    for (const id of ['h-prog', 'mk-goals', 'k1268-arrow']) {
      const q = document.getElementById(id)?.getBoundingClientRect();
      if (q && q.width > 0 && q.left < b.right && q.right > b.left && q.top < b.bottom + 8 && q.bottom + 8 > b.top) top = Math.max(top, q.bottom + 8);
    }
    if (top) el.style.top = `${Math.round(top)}px`;
  };
  clear();
  const dispose = rt.dispose.bind(rt);
  rt.dispose = (...a) => { gone(); return dispose(...a); };
  // 12/27 K1719（kaito「本丸の下へ進むみたいな消えないボタンが出る」八王子 任務7・?f12btn=1・既定切）：ボタンが消えるのは近づいた時と戦の終わりだけで、
  //   押さずに戦い続けると段が進んでも画面の真ん中に残った。呼び手が opts.ttl を渡した釦だけ、その秒数押されなければ消す（12/28 T11：全部に秒の期限を掛けると、押さないと進めない移し〔一乗谷の城下・二条御所〕が消えて詰むので八王子の尾根だけ）。段（b_depth の rt.flags.dp.i）が出した時の次の段より先へ進んでも消す
  //   （休みの段の内に出し、次の段で押させる戦が多いので、次の段の間は残す）。askThen を使う全戦（moveOrAsk も同じ口）に効く
  const born = rt.t || 0, dan0 = rt.flags?.dp?.i;
  const stale = () => F12BTN && (opts?.ttl && (rt.t || 0) - born >= opts.ttl || typeof dan0 === 'number' && typeof rt.flags?.dp?.i === 'number' && rt.flags.dp.i >= dan0 + 2);
  const watch = () => { if (rt._warpBtn !== el) return; if (stale()) { gone(); return; } if (rt.over || (Math.hypot(x - rt.player.u.pos.x, z - rt.player.u.pos.z) <= 8 && Math.abs(rt.world.heightAt(x, z) - rt.player.u.pos.y) < 3)) { gone(); return; } clear(); rt.after(1, watch, true); };
  rt.after(1, watch, true);
  return false;
}

// 11/11 関所の5（鳥取）：段の間に本人だけ遠くへ移すと、降りて待つ自分の馬が二百歩後ろに残り、呼んでも来ず乗れなかった。
//   口取りが曳いて来た心で、本人の後ろ五歩へ連れて来る（逃げた・下がった・死んだ馬はそのまま）。
export function bringHorse(rt) {
  const P = rt.player, u = P?.u, L = P?.loose, h = P?.horse;
  if (!u || !L || !h || L.mode === 'fled' || L.mode === 'back' || h.userData?.horse?.dead) return;
  if (Math.hypot(L.x - u.pos.x, L.z - u.pos.z) < 20) return;
  const lim = rt.world.def.moveLim || 176;
  L.x = Math.max(-lim, Math.min(lim, u.pos.x - Math.sin(u.heading) * 5));
  L.z = Math.max(-lim, Math.min(lim, u.pos.z - Math.cos(u.heading) * 5));
  L.heading = u.heading; L.spd = 0; L.mode = 'wait'; L.farT = 0;
  h.position.set(L.x, rt.world.heightAt(L.x, L.z), L.z);
}
