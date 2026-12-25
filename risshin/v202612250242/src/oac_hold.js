// 12/25 Kaito：実機（iPhone）の落ちの根。WebKit は OfflineAudioContext の焼きが終わる時（finishedRendering → uninitialize → handleDeferredDerefs）に、
//   焼いている間に GC で捨てられた節（Gain・Filter・Source…）の後始末で落ちる（EXC_BREAKPOINT・WebContent ごと消える＝「web content process terminated」）。
//   実機の落ちの記録六本が全部この積み重ね。mini のシミュレータで同じ落ちを再現（節を持たない版は五百〜九百回目で落ち、持ち続ける版は三千回で落ち0）。
//   焼く間に作った節を全部、焼き終わりの少し後まで持ち続けて GC に捨てさせない。音は同じ。?k1225oac=0 で前
const OFF = /[?&]k1225oac=0(&|$)/.test(globalThis.location?.search || '');
const live = new Set();
export function holdOAC(oc) {
  if (OFF || !oc || oc.__held) return oc;
  const held = oc.__held = [];
  const seen = new Set();
  for (let p = Object.getPrototypeOf(oc); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    for (const k of Object.getOwnPropertyNames(p)) {
      if (!k.startsWith('create') || seen.has(k)) continue;
      seen.add(k);
      const f = p[k];
      if (typeof f !== 'function') continue;
      oc[k] = function (...a) { const n = f.apply(oc, a); if (n && typeof n === 'object') held.push(n); return n; };
    }
  }
  const start = oc.startRendering;
  oc.startRendering = function (...a) {
    live.add(oc);
    const free = () => setTimeout(() => { held.length = 0; live.delete(oc); }, 1000);
    oc.addEventListener('complete', free, { once: true });
    const r = start.apply(oc, a);
    if (r && r.then) r.then(free, free);
    return r;
  };
  return oc;
}
