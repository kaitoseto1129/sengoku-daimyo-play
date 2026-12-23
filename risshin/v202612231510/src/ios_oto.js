// 12/23 K1235・K1338 kaito 12/20「携帯で音が出ないとか言われた」：iPhone の Safari とアプリ（WKWebView）で音を鳴らす。全戦共通。
// 読み込みの一番初めに普通の script で読む（どの AudioContext より先）。?k1220oto=0 で前に戻す。
// 1) 音の場を「再生」にする（iOS 16.4〜 navigator.audioSession）。消音スイッチが入っていても鳴る。古い iOS は指の触れで無音の <audio> を流して再生の場へ。
// 2) 作られた AudioContext を全部覚え、指を離した時（touchend・pointerup・click・keydown）に、その場で resume と無音の一音を鳴らす。
//    声（war_voice・war_speech）や対戦の声のように、指の触れの外で作られた音の場も、次の指の触れで鳴るようになる。
//    わざと休ませた音の場（裏へ回った・音を下げた）は触らない。
(function () {
  if (typeof window === 'undefined' || /[?&]k1220oto=0(&|$)/.test(location.search)) return;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const setPlayback = () => { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* 無ければ下の手 */ } };
  setPlayback();
  const ctxs = [];
  const want = new WeakMap();   // 'run' か 'suspend'（係がわざと休ませた）
  const wrap = (Orig) => {
    if (!Orig || Orig.__rsOto) return Orig;
    const W = class extends Orig {
      constructor(...a) {
        super(...a);
        ctxs.push(new WeakRef(this)); want.set(this, 'run');
        const sus = this.suspend.bind(this), res = this.resume.bind(this), clo = this.close.bind(this);
        this.suspend = () => { want.set(this, 'suspend'); return sus(); };
        this.resume = () => { want.set(this, 'run'); return res(); };
        this.close = () => { want.set(this, 'closed'); return clo(); };
      }
    };
    W.__rsOto = true;
    return W;
  };
  if (typeof WeakRef === 'function') {
    const A = window.AudioContext, WA = window.webkitAudioContext;
    if (A) window.AudioContext = wrap(A);
    if (WA) window.webkitAudioContext = WA === A ? window.AudioContext : wrap(WA);
  }
  let el = null;
  function silentEl() {
    if (navigator.audioSession || !isIOS || el === false) return;
    try {
      if (!el) {
        const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);   // 0.1秒の無音の WAV（8kHz・8bit）
        const w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
        w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
        let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
        el = document.createElement('audio'); el.src = 'data:audio/wav;base64,' + btoa(s); el.loop = true;
        el.setAttribute('playsinline', ''); el.setAttribute('x-webkit-airplay', 'deny'); el.preload = 'auto';
      }
      if (el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { el = false; }
  }
  function unlock(e) {
    if (document.hidden || (e && e.repeat)) return;
    setPlayback(); silentEl();
    for (let i = ctxs.length - 1; i >= 0; i--) {
      const c = ctxs[i].deref();
      if (!c || c.state === 'closed') { ctxs.splice(i, 1); continue; }
      if (c.state === 'running' || want.get(c) !== 'run') continue;
      try {
        c.resume().catch(() => {});
        const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, c.sampleRate); src.connect(c.destination); src.start(0);
      } catch (err) { /* 次の触れで */ }
    }
  }
  for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && el) try { el.pause(); } catch (e) { /* 無し */ } });
  window.__rsOto = { count: () => ctxs.filter(r => r.deref()).length, states: () => ctxs.map(r => r.deref()?.state).filter(Boolean) };
})();
