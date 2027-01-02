// K1304（kaito 12/22「戦いを押したら動画が流れる仕組みにしたい。映画『首』のプロモーションビデオみたいな感じで流したい」）
//   戦を押して出陣すると、支度（読み込み）の上に十三秒ほどの予告を流す。支度は裏で進むので、待ちは増えない。
//   作り：その戦を3Dで撮った一枚（assets/story/<id>.webp）を、色を抜いて硬くし、所を変えて寄る・流す・細かく切る。
//   間に黒地の白い明朝の札（年・両軍の総大将と人数・一行の煽り）、終わりに戦の名を大きく、血の飛沫と太鼓。
//   映画の絵や音は使わない（形の真似だけ。絵はこの遊びの3Dの戦の写真、音はその場で作る太鼓）。
//   右上の ▶▶ で飛ばせる。同じ戦を十五分の内にもう一度出る時（負けての出直し）は流さない。動きを減らす設定では寄り・揺れを止める。
//   ?k1304=0 で前（流さない）。
import { dressSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import { storyShot, illustKey } from './illust.js';
import { audioOut } from './audio.js';
import { S, reduceMotion } from './settings.js';
import { pvMoji } from './k1229_pv_moji.js';   // K1800：動画の右に筆の縦書き
import { hasShoukai, shoukaiPV } from './k1557_mov.js';   // K1557：予告の代わりに、その戦の紹介の動画を流す

// K1679（あいみ 12/27「戦いを始める、を押した後のこの動画の部分は削除して」）：出陣の後の予告は、影の絵も K1557 の紹介の動画も流さず、
//   そのまま戦の読み込みの画面へ。index.html の DEF に入れて皆の既定。?k1679=0 で前。戦の札の動画と読み込みの画面の動画はそのまま。
export const K1679 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1679');

export const K1304 = typeof location === 'undefined' || !/[?&]k1304=0\b/.test(location.search);

// K1494（kaito 12/25「戦いが始まる直前に画面がチカチカし始めるから」）：予告の白い閃光（九回・うち六回は 1.2 秒の内）と揺れを無くし、細かい切り替えを三枚のゆっくりした重ね替えにする。
//   支度が済んで締める時は、戦の絵が描けるまで予告の最後の絵を残す（dropPV）。?try=1 の裏・?k1494=0 で前
// 12/26 1.14 落ち（iPhone 実機で24戦のうち18戦が出陣から7〜10秒に WebContent が記憶の上限 2049MB で落ちる・JetsamEvent per-process-limit）：
//   落ちる時刻は予告の細かい切り（r1〜r3・7.7〜10.2秒の寄り）と重なり、予告を流さない「つづきから」の読み直しは同じ戦の同じ支度で落ちなかった。
//   予告は十余りの切りの層（全面の絵＋赤み＋縦横二倍の粒）を初めから全部 DOM に置き、will-change で合成の層に上げていたので、
//   dpr3 の端末では見えていない切りの分まで層の写しを持ち、支度の山（人の姿づくり）に重なっていた。
//   直し：見せる切りとその前の一つだけを DOM に置き（重ね替えが済んだら外す）、絵の will-change を外し、粒は画面の大きさに（揺れは K1494 で無い）。
//   見た目・時間・音は同じ。?k1226pv=0・実機の -autoplay x_pvold で前
//   （実機の -autoplay は読み込みの後に入ることがあるので、流す時に見る）
export const K1226PV = () => typeof location === 'undefined' || !(/[?&]k1226pv=0\b/.test(location.search) || !!globalThis.__apx?.pvold
  || /(^|,)x_pvold(,|$)/.test(String(globalThis.__autoplay || new URLSearchParams(location.search).get('autoplay') || '')));
// F24（?f24chira=1・既定は切）：出陣のちらつきの直し（K1494）を ?try=1 の他の旗を付けずに一つだけ入れる口（?k1494=0 が勝つ）
export const K1494 = typeof location !== 'undefined' && !/[?&]k1494=0\b/.test(location.search) && (/[?&]f24chira=1\b/.test(location.search) || !(globalThis.__k71off ? globalThis.__k71off('k1494') : !/[?&]try=1\b/.test(location.search) || /[?&]k1494=0\b/.test(location.search)));

const TAGS = ['首を、獲れ。', '狙うは、大将の首ただ一つ。', '生きて、帰れ。', 'この一戦に、すべてを賭けよ。', '名も無き者が、名を上げる。', '退けば、死ぬ。'];

let css = false;
function ensureCss() {
  if (css) return; css = true;
  const st = document.createElement('style');
  st.textContent = `
#k1304{position:fixed;inset:0;z-index:2147483000;background:#000;overflow:hidden;color:var(--iro-washi-0,#f2efe8);font-family:var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif;user-select:none;-webkit-user-select:none;touch-action:none}
#k1304 .pv-cut{position:absolute;inset:0;opacity:0}
#k1304 .pv-cut.on{opacity:1}
#k1304 .pv-por{position:absolute;top:9%;bottom:9%;left:4%;width:30%;background-size:cover;background-position:50% 18%;filter:grayscale(1) contrast(1.5) brightness(.7);-webkit-mask-image:linear-gradient(90deg,#000 55%,transparent);mask-image:linear-gradient(90deg,#000 55%,transparent)}
#k1304 .pv-por.foe{left:auto;right:4%;filter:grayscale(1) contrast(1.6) brightness(.6) sepia(1) hue-rotate(-30deg) saturate(3);-webkit-mask-image:linear-gradient(270deg,#000 55%,transparent);mask-image:linear-gradient(270deg,#000 55%,transparent)}
#k1304 .pv-img{position:absolute;inset:-6%;background-size:auto 175%;background-repeat:no-repeat;background-position:center;filter:grayscale(.9) contrast(1.85) brightness(.62);will-change:transform}
#k1304 .pv-red{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 38%,rgba(var(--iro-shu-6-c,70,0,0),.55) 78%,rgba(var(--iro-shu-6-c,20,0,0),.85) 100%);mix-blend-mode:multiply}
#k1304 .pv-grain{position:absolute;inset:-50%;opacity:.13;pointer-events:none;mix-blend-mode:screen}
#k1304 .pv-bar{position:absolute;left:0;right:0;height:9%;background:#000;z-index:5}
#k1304 .pv-bar.t{top:0}#k1304 .pv-bar.b{bottom:0}
#k1304 .pv-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;background:#000;text-align:center}
#k1304 .pv-sm{font-size:clamp(13px,2.6vh,18px);letter-spacing:.5em;color:var(--iro-washi-2,#cfc8b8);margin-top:1.2em;padding-left:.5em}
#k1304 .pv-yr{font-size:clamp(16px,4.4vh,26px);letter-spacing:.6em;padding-left:.6em;font-weight:600}
#k1304 .pv-name{font-size:clamp(32px,12vh,86px);font-weight:900;letter-spacing:.3em;padding-left:.3em;line-height:1.1;white-space:nowrap}
#k1304 .pv-name.foe{color:var(--iro-shu,#d8261c)}
#k1304 .pv-row{display:flex;flex-direction:column;align-items:center;gap:clamp(10px,3vh,22px)}
#k1304 .pv-side{font-size:clamp(13px,3vh,19px);letter-spacing:.4em;padding-left:.4em;color:var(--iro-washi-3,#bdb5a3)}
#k1304 .pv-tag{font-size:clamp(22px,7.2vh,52px);font-weight:900;letter-spacing:.22em;padding-left:.22em}
#k1304 .pv-cap{position:absolute;left:0;right:0;bottom:13%;text-align:center;font-size:clamp(14px,3vh,20px);letter-spacing:.45em;padding-left:.45em;text-shadow:0 0 8px #000,0 0 3px #000;z-index:4}
#k1304 .pv-ttl{position:relative;font-size:clamp(40px,17vh,140px);font-weight:900;letter-spacing:.12em;padding-left:.12em;line-height:1.05;text-shadow:0 0 24px rgba(0,0,0,.9)}
#k1304 .pv-ttl.long{font-size:clamp(30px,11vh,96px)}
#k1304 canvas.pv-blood{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:min(92vw,150vh);height:min(52vw,84vh);pointer-events:none;opacity:.8}
#k1304 .pv-go{position:relative;margin-top:1.4em;font-size:clamp(14px,3.2vh,22px);letter-spacing:1em;padding-left:1em;color:var(--iro-washi-0,#f2efe8);font-weight:700;text-shadow:0 0 6px #000,0 0 2px #000}
#k1304 .pv-flash{position:absolute;inset:0;background:var(--iro-washi-0,#fff);opacity:0;pointer-events:none;z-index:6}
#k1304 .pv-skip{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));z-index:9;min-width:56px;min-height:44px;border:1px solid rgba(var(--iro-washi-0-c,242,239,232),.55);border-radius:22px;background:rgba(0,0,0,.45);color:var(--iro-washi-0,#f2efe8);font-size:18px;letter-spacing:-.1em;cursor:pointer}
@keyframes k1304shake{0%,100%{transform:translate(0,0)}25%{transform:translate(-1.2%,.6%)}50%{transform:translate(1%,-.8%)}75%{transform:translate(-.6%,-.4%)}}
#k1304.shake .pv-cut.on .pv-img{animation:k1304shake .12s steps(2) 3}
`;
  // 出る絵を上に重ねて濃くし、下の絵は濃くなり終えてから消す（間に黒が挟まらない）
  //   12/27 kaito2 毎時（K1494 の続き）：下の絵を「0.36 秒待って消す」と時で決めると、支度で画面が詰まった後の一コマで下が先に消え、上はまだ透けていて黒が挟まった（桶狭間を描いて数えた 黒の落ち込み 3）。
  //   下の絵は .was で濃いまま残し、上の絵が濃くなり終えた知らせ（transitionend）で外す（show）
  if (K1494) st.textContent += '#k1304 .pv-cut.on{z-index:2;transition:opacity .34s ease}#k1304 .pv-cut.was{opacity:1;z-index:1}';
  if (K1226PV()) st.textContent += `#k1304 .pv-img{will-change:auto}${K1494 ? '#k1304 .pv-grain{inset:0}' : ''}`;
  document.head.appendChild(st);
}

// 太鼓：低い胴鳴りと、皮を打つ雑音を重ねる（その場で作る音・外の音は使わない）
function boom(ac, out, at, k = 1) {
  try {
    const v = Math.max(0, Math.min(1, (S.volSfx ?? 1) * (S.volume ?? 1))) * k;
    if (v <= 0) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(118, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.55);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.95 * v, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + 1.2);
    const n = ac.createBufferSource(), buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.08), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const f = ac.createBiquadFilter(), ng = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 900; ng.gain.value = 0.5 * v;
    n.buffer = buf; n.connect(f); f.connect(ng); ng.connect(out); n.start(at);
  } catch (e) { /* 音が出せなければ絵だけ */ }
}

// 血の飛沫（黒みの赤・その場で描く）
function blood(cv, seed) {
  const W = cv.width = 960, H = cv.height = 540, x = cv.getContext('2d');
  let s = seed || 7; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.fillStyle = '#7d0c08';
  const cx = W * 0.5, cy = H * 0.5;
  for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, d = R() * R() * 170, r = 18 + R() * 46; x.globalAlpha = 0.55 + R() * 0.4; x.beginPath(); x.ellipse(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d * 0.7, r * (1 + R()), r * (0.6 + R() * 0.5), a, 0, Math.PI * 2); x.fill(); }
  for (let i = 0; i < 160; i++) { const a = R() * Math.PI * 2, d = 60 + R() * 360, r = 1 + R() * R() * 9; x.globalAlpha = 0.4 + R() * 0.6; x.beginPath(); x.arc(cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * 0.62, r, 0, Math.PI * 2); x.fill(); }
  for (let i = 0; i < 9; i++) { const px = cx - 220 + R() * 440, py = cy + 10 + R() * 40, L = 30 + R() * 110; x.globalAlpha = 0.75; x.fillRect(px, py, 2 + R() * 4, L); x.beginPath(); x.arc(px + 2, py + L, 3 + R() * 3, 0, Math.PI * 2); x.fill(); }
  x.globalAlpha = 1;
}

function grainTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), im = x.createImageData(128, 128);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  return c.toDataURL();
}

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 十五分の内に同じ戦の予告を流したか（負けての出直しでは流さない）
function seenRecently(id) {
  try { const t = +sessionStorage.getItem('risshin-pv-' + id) || 0; return Date.now() - t < 15 * 60 * 1000; } catch (e) { return false; }
}
function markSeen(id) { try { sessionStorage.setItem('risshin-pv-' + id, String(Date.now())); } catch (e) { /* 覚えられなければ毎回流す */ } }

// bt：BATTLES の一つ（id・name・year・place）。流し終えるか飛ばすと解ける約束を返す。流さない時はすぐ解ける。
const K1305 = !/[?&]k1305=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // K1305：絵の無い戦も流す・絵を三種に
const PALIAS = { 真田幸村: 'nobushige', 羽柴秀次: 'toyotomi_hidetsugu', 豊臣秀次: 'toyotomi_hidetsugu' };   // K1305：名簿と違う呼び名の総大将
// K1360：支度が済んだら予告をそこで締めて出陣する（待つ間のための予告が、支度の済んだ後の待ちになっていた）。流していなければ何もしない
let endNow = null, endAsked = 0, held = null;
export function endPV() { endAsked = performance.now(); const f = endNow; endNow = null; f?.(K1494); }
// K1494：締めた予告の最後の絵が残っていれば渡す（main.js の幕が、戦の絵が描けてから薄くして片付ける）
export function dropPV() { const r = held; held = null; return r; }
export function playPV(bt, o = {}) {
  if (K1679 || !K1304 || !bt || typeof document === 'undefined' || o.skip || /[?&]bot\b/.test(location.search) || seenRecently(bt.id)) return Promise.resolve(false);
  const key = illustKey(bt.id, bt.name);
  // K1305（kaito 12/22「直していない所を全部」）：撮った絵の無い戦も流す（サムネ assets/thumbs/<id>.webp を使う・?k1305=0 で前）
  const sk = hasShoukai(bt.id) && !(reduceMotion && reduceMotion()) && !navigator.connection?.saveData;
  if (!key && !K1305 && !sk) return Promise.resolve(false);
  markSeen(bt.id);
  const askedAt = performance.now();
  ensureCss();
  // K1494：予告の絵を読む間（0.2〜1.5 秒）に下の読み込みの絵が一瞬だけ見えて黒へ落ちていた。初めから黒で覆う
  let cover = null;
  if (K1494) { cover = document.createElement('div'); cover.style.cssText = 'position:fixed;inset:0;z-index:2147482999;background:#000'; document.body.appendChild(cover); setTimeout(() => cover.remove(), 5000); }
  return new Promise(async (resolve) => {
    // K1557（kaito 12/26「何を見せたいかがわからない」）：暗い影の絵の予告をやめ、その戦の紹介の動画（地形・両軍の布陣・自分の行き先）を一度流す。読めない時だけ前の予告
    if (sk) {
      let fin = null; const v = await shoukaiPV(bt.id, { onEnd: () => fin?.() });
      if (endAsked > askedAt) { v?._drop(); cover?.remove(); resolve(true); return; }   // 読む間に支度が済んだ
      if (v) {
        const root = document.createElement('div'); root.id = 'k1304'; root.setAttribute('role', 'presentation'); root.appendChild(v);
        const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'pv-skip'; sb.setAttribute('aria-label', '予告を飛ばす'); sb.textContent = '▶▶'; dressSkip(sb); root.appendChild(sb);
        document.body.appendChild(root); cover?.remove(); const tm = [];
        let yomi = null; pvMoji(root, { id: bt.id, name: bt.name, story: o.story, sec: Number.isFinite(v.duration) ? v.duration : 12 }).then((f) => { yomi = f || null; }).catch(() => {});
        let done = false; const finish = (hold) => {
          if (done) return; done = true; endNow = null; tm.forEach(clearTimeout); v.pause(); yomi?.();
          const out = () => { v._drop(); root.remove(); };
          if (hold === true && root.animate) { sb.remove(); root.style.pointerEvents = 'none'; const rm = root.remove.bind(root); root.remove = () => { v._drop(); rm(); }; held = root; setTimeout(() => { if (held === root) { held = null; root.remove(); } }, 15000); resolve(true); return; }   // K1494：戦の絵が描けるまで最後の絵を残す
          root.animate ? root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }).finished.then(out, out) : out(); resolve(true);
        };
        endNow = fin = finish; sb.addEventListener('click', (e) => { e.stopPropagation(); finish(); }); v.addEventListener('error', () => finish(), { once: true });
        // 太鼓は、雲が開く・味方が立つ・敵が立つ・矢印・行き先、の五つに合わせる
        let ac = null, au = null; try { au = audioOut(); ac = au?.context || null; if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); } catch (e) { ac = null; }
        for (const [sec, k] of [[0.3, 0.8], [2.5, 0.8], [4.3, 1], [6.2, 0.6], [6.6, 0.7], [10.4, 0.9]]) tm.push(setTimeout(() => { if (!done && ac && au) boom(ac, au, ac.currentTime + 0.02, k); }, sec * 1000));
        tm.push(setTimeout(() => finish(), 14500)); v.play().catch(() => finish()); return;
      }
      if (endAsked > askedAt) { cover?.remove(); resolve(true); return; }
    }
    let detail = null;
    try { detail = (await import('./battle_detail_data.js')).BATTLE_DETAIL?.[bt.id] || null; } catch (e) { detail = null; }
    const calm = !!(reduceMotion && reduceMotion());
    const sides = detail?.s || [];
    const me = sides[0], foe = sides[1];
    const yr = String(bt.year || '').replace(/（\d+）/, '').replace(/[一二三四五六七八九十]+月.*$/, '');
    let h = 0; for (const ch of bt.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const tag = TAGS[h % TAGS.length];
    // K1305：一枚の絵を切り抜くだけにしない。物語の絵・サムネ（別の構図）・両総大将の武者絵（assets/portrait）の三種を切り替える
    const th = new URL(`../assets/thumbs/${bt.id}.webp`, import.meta.url).href;
    const ok = (u) => new Promise((r) => { const im = new Image(); im.onload = () => r(u); im.onerror = () => r(null); im.src = u; setTimeout(() => r(null), 1500); });
    const story = key ? storyShot(key) : null;
    const thumb = K1305 ? await ok(th) : null;
    let pMe = null, pFoe = null;
    if (K1305) try {
      const P = await import('./online/portrait_art.js'), have = await P.portraits();
      const pid = (s) => { const id = s && (PALIAS[s.k] || P.portraitIdOf(s.k) || P.portraitIdOf(String(s.k || '').replace(/^.*?(信長|家康|秀吉|勝頼|信玄|謙信|義元|光秀|三成|勝家|長政|義景|元親|久秀)$/, '$1'))); return id && have.has(id) ? P.portraitSrc(id) : null; };
      pMe = pid(me); pFoe = pid(foe);
      if (pMe) pMe = await ok(pMe); if (pFoe) pFoe = await ok(pFoe);
    } catch (e) { pMe = pFoe = null; }
    // 戦の絵もサムネも無い戦（太田城・千石堀など）は、両総大将の武者絵を場面の絵にする。それも無ければ字の札だけで流す
    const url = story || thumb || (K1305 && (pFoe || pMe)), url2 = (K1305 && (thumb || pMe || pFoe)) || url;
    const root = document.createElement('div');
    root.id = 'k1304'; root.setAttribute('role', 'presentation');
    const grain = grainTex();
    const shot = (pos, u = url) => !u ? '' : `<div class="pv-cut"><div class="pv-img" style="background-image:url('${u}');background-position:${pos}"></div><div class="pv-red"></div><div class="pv-grain" style="background-image:url(${grain})"></div></div>`;
    const name = (s, foeSide, pu) => s ? `<div class="pv-card pv-cut">${pu ? `<div class="pv-por${foeSide ? ' foe' : ''}" style="background-image:url('${pu}')"></div>` : ''}<div class="pv-row"><div class="pv-side">${esc(s.n || '')}${s.c ? '　' + esc(String(s.c).replace(/[（(].*$/, '').trim()) : ''}</div><div class="pv-name${foeSide ? ' foe' : ''}">${esc(s.k || s.n || '')}</div></div></div>` : '';
    const title = esc(bt.name || '');
    root.innerHTML =
      `<div class="pv-card pv-cut" data-c="yr"><div class="pv-yr">${esc(yr)}</div><div class="pv-sm">${esc(bt.place || '')}</div></div>` +
      shot('8% 55%').replace('pv-cut', 'pv-cut" data-c="a') +
      (me ? name(me, false, pMe).replace('pv-card pv-cut', 'pv-card pv-cut" data-c="me') : '') +
      shot('92% 45%', url2).replace('pv-cut', 'pv-cut" data-c="b') +
      (foe ? name(foe, true, pFoe).replace('pv-card pv-cut', 'pv-card pv-cut" data-c="foe') : '') +
      shot('50% 35%').replace('pv-cut', 'pv-cut" data-c="r1') + shot('25% 80%', url2).replace('pv-cut', 'pv-cut" data-c="r2') + shot('75% 20%').replace('pv-cut', 'pv-cut" data-c="r3') +
      `<div class="pv-card pv-cut" data-c="tag"><div class="pv-tag">${esc(tag)}</div></div>` +
      `<div class="pv-card pv-cut" data-c="ttl"><canvas class="pv-blood"></canvas><div class="pv-ttl${title.length > 7 ? ' long' : ''}">${title}</div><div class="pv-go">出陣</div></div>` +
      `<div class="pv-bar t"></div><div class="pv-bar b"></div><div class="pv-flash"></div>` +
      `<button type="button" class="pv-skip" aria-label="予告を飛ばす">▶▶</button>`;
    document.body.appendChild(root); cover?.remove();
    blood(root.querySelector('canvas.pv-blood'), h % 9973 + 11);
    const cuts = {}; for (const el of root.querySelectorAll('[data-c]')) cuts[el.dataset.c] = el;
    // K1226PV：切りは見せる時に DOM へ入れ、重ね替えが済んだら外す（見えない切りの合成の層を持たない）
    const barT = root.querySelector('.pv-bar.t');
    const P26 = K1226PV();
    if (P26) for (const el of Object.values(cuts)) el.remove();
    const flashEl = root.querySelector('.pv-flash');
    const timers = [];
    let done = false, cur = null;
    const finish = (hold) => {
      if (done) return; done = true; endNow = null;
      for (const t of timers) clearTimeout(t);
      if (hold === true && cur && root.animate) { root.querySelector('.pv-skip')?.remove(); root.style.pointerEvents = 'none'; held = root; setTimeout(() => { if (held === root) { held = null; root.remove(); } }, 15000); resolve(true); return; }   // K1494：戦の絵が描けるまで残す
      root.animate ? root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }).finished.then(() => root.remove(), () => root.remove()) : root.remove();
      resolve(true);
    };
    endNow = finish;
    if (endAsked > askedAt) { finish(); return; }   // 絵を読む間に支度が済んだ
    dressSkip(root.querySelector('.pv-skip'));
    root.querySelector('.pv-skip').addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    // 音
    let ac = null, out = null;
    try { out = audioOut(); ac = out?.context || null; if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); } catch (e) { ac = null; }
    const t0 = performance.now(), a0 = ac ? ac.currentTime : 0;
    const drum = (sec, k) => { if (ac && out) boom(ac, out, a0 + sec + 0.05, k); };
    // 切り替え（秒・見せる切り・寄せ方）
    const show = (c, move) => {
      const el = cuts[c]; if (!el) return;
      if (P26 && !el.isConnected) { root.insertBefore(el, barT); void el.offsetWidth; }
      if (K1494) el.classList.remove('was');
      if (cur && cur !== el) { const old = cur; old.classList.remove('on');
        if (K1494) { old.classList.add('was'); let did = false; const drop = () => { if (did) return; did = true; if (old === cur) return; old.classList.remove('was'); if (P26 && old.isConnected) old.remove(); };
          el.addEventListener('transitionend', (e) => { if (e.target === el) drop(); }, { once: true }); setTimeout(drop, 1500); }   // 知らせが来ない時の控え
        else if (P26) setTimeout(() => { if (old !== cur && old.isConnected) old.remove(); }, 420); }
      el.classList.add('on'); cur = el;
      const img = el.querySelector('.pv-img');
      if (img && img.animate && move && !calm) img.animate(move.k, { duration: move.d, easing: 'linear', fill: 'forwards' });
      const nm = el.querySelector('.pv-name,.pv-tag,.pv-ttl,.pv-yr');
      if (nm && nm.animate && !calm) nm.animate([{ opacity: 0, transform: 'scale(1.08)', filter: 'blur(6px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    };
    const flash = (ms = 90) => { if (K1494 || calm || !flashEl.animate) return; flashEl.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); };
    const shake = () => { if (K1494 || calm) return; root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); };
    const at = (sec, fn) => timers.push(setTimeout(() => { if (!done) fn(); }, Math.max(0, sec * 1000 - (performance.now() - t0))));
    const zin = (d) => ({ d, k: [{ transform: 'scale(1.05)' }, { transform: 'scale(1.22)' }] });
    const pan = (d, dir) => ({ d, k: [{ transform: `scale(1.18) translateX(${dir * 3}%)` }, { transform: `scale(1.18) translateX(${-dir * 3}%)` }] });
    let T = 0.15;
    at(T, () => show('yr')); drum(T + 0.1, 0.8);
    T += 1.5; at(T, () => { show('a', zin(1900)); flash(140); }); drum(T, 1);
    if (cuts.me) { T += 1.8; at(T, () => show('me')); drum(T, 0.9); }
    T += 1.3; at(T, () => { show('b', pan(1700, 1)); flash(120); }); drum(T, 1);
    if (cuts.foe) { T += 1.6; at(T, () => show('foe')); drum(T, 1); }
    T += 1.3;
    // 細かく切る（太鼓の連打）
    const rapid = K1494 ? ['r1', 'r2', 'r3'] : ['r1', 'a', 'r2', 'b', 'r3', 'r1'], step = K1494 ? 0.7 : 0.24;
    rapid.forEach((c, i) => { const s = T + i * step; at(s, () => { show(c, zin(K1494 ? 1100 : 240)); flash(60); if (i % 2) shake(); }); drum(s, 0.55 + i * 0.08); });
    T += rapid.length * step + 0.1;
    at(T, () => show('tag')); drum(T, 0.7);
    T += 1.6;
    at(T, () => { show('ttl'); flash(220); shake(); const cv = cuts.ttl.querySelector('canvas'); if (cv.animate && !calm) cv.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 260, easing: 'cubic-bezier(.1,.9,.2,1)', fill: 'forwards' }); });
    drum(T, 1.15); drum(T + 0.35, 0.6);
    T += 2.8;
    at(T, finish);
  });
}
