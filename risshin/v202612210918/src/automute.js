// 確かめの道具（Playwright の WebKit・裏の Chrome）で開いた時は、音を出さない（12/20 kaito「後ろでbgm流れてる　根本的原因を止めて」）。
// Chrome は --mute-audio で消えるが、WebKit にはその設定が無い。navigator.webdriver（道具で動かしている印）の時だけ、
// 音の出口（AudioContext の destination）を音量 0 の器に差し替え、<audio>・<video> も消音にする。遊ぶ人の端末では何もしない。
if (typeof navigator !== 'undefined' && navigator.webdriver) {
  try {
    const AC = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
    const d = AC && Object.getOwnPropertyDescriptor(AC.prototype, 'destination');
    if (d && d.get) {
      Object.defineProperty(AC.prototype, 'destination', {
        configurable: true,
        get() {
          if (!this.__muteNode) { const real = d.get.call(this); const g = this.createGain(); g.gain.value = 0; g.connect(real); this.__muteNode = g; }
          return this.__muteNode;
        },
      });
    }
    const ME = window.HTMLMediaElement; const play = ME.prototype.play;
    ME.prototype.play = function (...a) { this.muted = true; return play.apply(this, a); };
  } catch (e) { /* 消せなくても遊びは止めない */ }
}
