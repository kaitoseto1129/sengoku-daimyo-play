// iPhone・iPad の Safari は canvas の ctx.filter を持たず、書いても黙って捨てる（docs/status/test_1225/gokan.md ③の1）。
//   有る端末では今までどおり ctx.filter を使い（画は一画素も変えない）、無い端末だけ同じ式を画素で掛ける。
//   使うのは絵を一度だけ作る所（地図・木目・石肌）。毎コマの所では使わない。
//   ?k1225cf=0 で前（無い端末では掛からないまま）・?k1225cf=2 で有る端末でも代わりの塗り（見比べ用）
const FLAG = typeof location === 'undefined' ? '' : (/[?&]k1225cf=(\d)/.exec(location.search || '') || [])[1] || '';
// 無い端末でも ctx.filter = '…' は値を覚えるだけの字になるので、型の側に有るかで見る
const HAS = FLAG !== '2' && !!globalThis.CanvasRenderingContext2D && 'filter' in globalThis.CanvasRenderingContext2D.prototype;
const NATIVE = HAS || FLAG === '0';

const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const drop = (c) => { c.width = c.height = 0; };   // iOS は使い終えた canvas の記憶をすぐ返さないので、大きさ 0 で返す

// ---- 色（grayscale・brightness・contrast・saturate。CSS の filter と同じ係数・順に掛け、一段ごとに 0〜255 に収める）
const LR = 0.2126, LG = 0.7152, LB = 0.0722;
export function colorPixels(d, steps) {
  // 一段＝混ぜる度（1 なら灰との混ぜ・0 なら掛けて足す）・掛ける数・足す数
  const n = steps.length, mix = steps.map(([s]) => s === 'grayscale' || s === 'saturate'), add = steps.map(([s, v]) => (s === 'contrast' ? 127.5 * (1 - v) : 0));
  const mul = steps.map(([s, v]) => (s === 'grayscale' ? 1 - v : v));   // grayscale(v) は saturate(1 - v) と同じ
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let r = d[i], g = d[i + 1], b = d[i + 2];
    for (let j = 0; j < n; j++) {
      const k = mul[j], p = mix[j] ? (LR * r + LG * g + LB * b) * (1 - k) : add[j];
      r = r * k + p; g = g * k + p; b = b * k + p;
      r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  return d;
}
const cssOf = (steps) => steps.map(([n, v]) => `${n}(${v})`).join(' ');

// draw() で canvas いっぱいに描いた物へ色を掛ける（g の canvas はその絵だけの物であること）
export function drawColored(g, steps, draw) {
  if (NATIVE) { g.filter = cssOf(steps); draw(g); return; }
  draw(g);
  try {
    const { width: w, height: h } = g.canvas, im = g.getImageData(0, 0, w, h);
    colorPixels(im.data, steps); g.putImageData(im, 0, 0);
  } catch (e) { /* 読み出せない時は元の色のまま */ }
}

// 絵を色を掛けて g に貼る（g の変形は拡大とずらしだけ）。代わりの塗りは、見える所だけを貼る大きさで写して色を掛ける（元の絵の全部を写すと記憶を食う）
export function drawImageColored(g, steps, img, x, y, w, h) {
  if (NATIVE) { g.filter = cssOf(steps); g.drawImage(img, x, y, w, h); g.filter = 'none'; return; }
  const m = g.getTransform(), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const X = m.a * x + m.e, Y = m.d * y + m.f, kx = m.a * w / iw, ky = m.d * h / ih;   // 絵の一画素が canvas の何画素か
  const x0 = Math.max(0, Math.floor(-X / kx)), y0 = Math.max(0, Math.floor(-Y / ky));
  const x1 = Math.min(iw, Math.ceil((g.canvas.width - X) / kx)), y1 = Math.min(ih, Math.ceil((g.canvas.height - Y) / ky));
  if (x1 <= x0 || y1 <= y0) return;
  const cw = x1 - x0, ch = y1 - y0, c = newCanvas(Math.max(1, Math.round(cw * Math.min(1, kx))), Math.max(1, Math.round(ch * Math.min(1, ky))));
  const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high';
  drawColored(q, steps, () => q.drawImage(img, x0, y0, cw, ch, 0, 0, c.width, c.height));
  g.drawImage(c, x + w * x0 / iw, y + h * y0 / ih, w * cw / iw, h * ch / ih);
  drop(c);
}

// ---- ぼかし（ガウス。透けは掛け合わせてから混ぜ、縁の外は透明）
export function blurPixels(d, w, h, sigma) {
  const R = Math.max(1, Math.ceil(sigma * 3)), K = new Float32Array(R + 1);
  let sum = 0; for (let i = 0; i <= R; i++) { K[i] = Math.exp(-i * i / (2 * sigma * sigma)); sum += i ? 2 * K[i] : K[i]; }
  for (let i = 0; i <= R; i++) K[i] /= sum;
  const n = w * h * 4, src = new Float32Array(n), tmp = new Float32Array(n);
  for (let i = 0; i < n; i += 4) { const a = d[i + 3] / 255; if (a) { src[i] = d[i] * a; src[i + 1] = d[i + 1] * a; src[i + 2] = d[i + 2] * a; src[i + 3] = d[i + 3]; } }
  const pass = (from, to, len, lines, step, line) => {
    for (let l = 0; l < lines; l++) for (let p = 0; p < len; p++) {
      const at = l * line + p * step, lo = Math.max(-R, -p), hi = Math.min(R, len - 1 - p);
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = lo; k <= hi; k++) { const q = at + k * step, m = K[k < 0 ? -k : k]; r += from[q] * m; g += from[q + 1] * m; b += from[q + 2] * m; a += from[q + 3] * m; }
      to[at] = r; to[at + 1] = g; to[at + 2] = b; to[at + 3] = a;
    }
  };
  pass(src, tmp, w, h, 4, w * 4); pass(tmp, src, h, w, w * 4, 4);
  for (let i = 0; i < n; i += 4) { const a = src[i + 3]; if (a > 0) { const m = 255 / a; d[i] = src[i] * m; d[i + 1] = src[i + 1] * m; d[i + 2] = src[i + 2] * m; } d[i + 3] = a; }
  return d;
}

// draw(c) で描く物を sigma px ぼかして g に重ねる。draw の中では色と形だけを決める（透け・重ね方・拡大は g の物が効く）
//   広いぼかしは縮めた絵で掛けて広げる（縮める・広げるの分のにじみは sigma から引く）
export function drawBlurred(g, sigma, draw) {
  if (NATIVE) { g.filter = `blur(${sigma}px)`; draw(g); g.filter = 'none'; return; }
  if (sigma < 1) { draw(g); return; }   // 一画素に満たないぼかしは目に見えないので、大きな絵を読み出さない
  let big = null, small = null;
  try {
    const W = g.canvas.width, H = g.canvas.height, f = Math.max(1, sigma / 1.2), pad = Math.ceil(sigma * 3 + f);
    const w = Math.ceil((W + pad * 2) / f), h = Math.ceil((H + pad * 2) / f), m = g.getTransform();
    small = newCanvas(w, h);
    const sg = small.getContext('2d', { willReadFrequently: true });
    big = f > 1 ? newCanvas(Math.round(w * f), Math.round(h * f)) : small;
    const bg = f > 1 ? big.getContext('2d') : sg;
    bg.imageSmoothingEnabled = g.imageSmoothingEnabled; bg.imageSmoothingQuality = g.imageSmoothingQuality;
    bg.setTransform(m.a, m.b, m.c, m.d, m.e + pad, m.f + pad); draw(bg);
    if (f > 1) { sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; sg.drawImage(big, 0, 0, w, h); }
    const im = sg.getImageData(0, 0, w, h);
    blurPixels(im.data, w, h, f > 1 ? Math.sqrt(Math.max(0.3, (sigma / f) ** 2 - 0.25)) : sigma);
    sg.putImageData(im, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(small, -pad, -pad, w * f, h * f); g.restore();
  } catch (e) { draw(g); /* 読み出せない時はぼかさずに描く */ }
  if (big) drop(big); if (small) drop(small);
}
