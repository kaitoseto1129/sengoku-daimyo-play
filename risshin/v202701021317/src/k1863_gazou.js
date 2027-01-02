// K1863（aimi 12/30「兜作りは描く以外に画像添付して、好きなようにデザインできるのがいい」）：添付した画像の読み・背景抜き・控え（three は読まない）。
//   画像は端末の中だけ：読む時に 128px へ縮め、控えは risshin_kabuto_gazou（state.js とは別の置き場所）。どこへも送らない（友へ渡す姿に myKb は入らない・net_coop.js）。?k1863=0 で前
export const K1863 = typeof location === 'undefined' || !/[?&]k1863=0(&|$)/.test(location.search);
export const GAZOU = 'gazou', GN = 128, GAZOU_KEY = 'risshin_kabuto_gazou', MAI_MAX = 20000;   // 一枚の控えの字の上限（20KB）
const recs = new Map();   // 名 → { id, d 画像, m 残す所（0/1）, cv 絵, ok 読めた時 }
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', idOk = (id) => typeof id === 'string' && /^[a-z0-9]{4,16}$/.test(id);
const bits = (m) => { let s = ''; for (let i = 0; i < m.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v = v * 2 + (m[i + k] ? 1 : 0); s += A64[v]; } return s; };
const unbits = (s) => { const m = new Uint8Array(GN * GN); for (let i = 0; i < s.length; i++) { const v = A64.indexOf(s[i]); for (let k = 0; k < 6; k++) if (i * 6 + k < m.length) m[i * 6 + k] = (v >> (5 - k)) & 1; } return m; };
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
function ireru(id, d, m, cv, x) {   // cv が無ければ（控えから）絵は後から読める。形は m だけで先に作れる
  const r = { id, d, m, x, cv: cv || canvas(GN), ok: null };   // x＝絵の四角と背景の色
  recs.set(id, r);
  r.ok = cv ? Promise.resolve(r) : new Promise((go) => { const im = new Image(); im.onload = () => { try { r.cv.getContext('2d').drawImage(im, 0, 0, GN, GN); } catch (e) { /* 絵が無ければ地の色 */ } go(r); }; im.onerror = () => go(r); im.src = d; }); return r;
}
const nk = (v, m) => Number.isInteger(v) && v >= 0 && v <= m, xOk = (x) => ({ r: Array.isArray(x?.r) && x.r.length === 4 && x.r.every((v) => nk(v, GN)) && x.r[0] < x.r[2] && x.r[1] < x.r[3] ? x.r : [0, 0, GN, GN], iro: Array.isArray(x?.iro) ? x.iro.slice(0, 6).filter((c) => Array.isArray(c) && c.length === 10 && c.every((v) => typeof v === 'number' && isFinite(v)) && c[9] > 1) : [], al: !!x?.al });
let yonda = false;
function yomu() { if (yonda) return; yonda = true; try { const L = JSON.parse(localStorage.getItem(GAZOU_KEY) || '[]'); for (const r of Array.isArray(L) ? L.slice(0, 4) : []) if (idOk(r?.id) && !recs.has(r.id) && typeof r.d === 'string' && r.d.length < MAI_MAX && /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.d) && typeof r.m === 'string' && r.m.length === Math.ceil(GN * GN / 6) && /^[\w+/]+$/.test(r.m)) ireru(r.id, r.d, unbits(r.m), null, xOk(r.x)); } catch (e) { /* 読めなければ画像なし */ } }
export const gazouOf = (id) => { if (!K1863 || !idOk(id)) return null; yomu(); return recs.get(id) || null; };
// 使っている名だけを書く（かぶっている兜と置き場三つ＝四枚まで）。書けなければ false
export function hozonGazou(ids) {
  yomu(); const L = [...new Set(ids)].map((i) => recs.get(i)).filter(Boolean).map((r) => ({ id: r.id, d: r.d, m: bits(r.m), x: r.x }));
  try { if (L.length) localStorage.setItem(GAZOU_KEY, JSON.stringify(L)); else localStorage.removeItem(GAZOU_KEY); return true; } catch (e) { return false; }
}
// 絵と残す所から一枚を作る（同じ中身は同じ名）
export function tsukuruGazou(ga) {
  if (!ga.d) for (let q = 0.86; q > 0.2; q -= 0.12) { ga.d = ga.cv.toDataURL('image/jpeg', q); if (ga.d.length < MAI_MAX - 2900) break; }
  let a = 0x811c9dc5, b = 5381; const h = (c) => { a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }; for (let i = 0; i < ga.d.length; i += 3) h(ga.d.charCodeAt(i)); for (let i = 0; i < ga.m.length; i++) h(ga.m[i] + i % 7);
  const id = ('g' + (a >>> 0).toString(36) + (b >>> 0).toString(36)).slice(0, 16); if (!recs.has(id)) ireru(id, ga.d, ga.m.slice(), ga.cv, { r: ga.r, iro: (ga.iro || []).map((c) => c.map((v) => Math.round(v * 1000) / 1000)), al: !!ga.al });
  if (recs.size > 60) for (const k of recs.keys()) { if (k !== id && !(ga.keep || []).includes(k)) { recs.delete(k); break; } } return id;
}
// 絵の四角 (sx,sy,w,h) を 128 の目へ収め、背景を抜いた一枚にする
function kiru(im, sx, sy, w, h, iro = null) {
  const c = canvas(GN), x = c.getContext('2d', { willReadFrequently: true }), k = GN / Math.max(w, h), dw = Math.max(1, Math.round(w * k)), dh = Math.max(1, Math.round(h * k)), x0 = (GN - dw) >> 1, y0 = (GN - dh) >> 1; x.imageSmoothingQuality = 'high'; x.drawImage(im, sx, sy, w, h, x0, y0, dw, dh);
  const p = x.getImageData(0, 0, GN, GN), r = [x0, y0, x0 + dw, y0 + dh]; let suki = 0; const al = new Uint8Array(GN * GN); for (let j = r[1]; j < r[3]; j++) for (let i = r[0]; i < r[2]; i++) { const q = j * GN + i; al[q] = p.data[q * 4 + 3] > 127 ? 1 : 0; if (!al[q]) suki++; }
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, GN, GN); x.globalCompositeOperation = 'source-over';
  const ga = { cv: c, px: x.getImageData(0, 0, GN, GN).data, r, al: suki > dw * dh * 0.01 ? al : null, iro, lv: 0, m: null, d: '' }; ga.m = nuku(ga, 0); return ga;
}
// 選んだ写真を縮めて読む。大きい写真も長い辺 768px へ直に描いてから 128px にするので、元の大きさの写しは持たない。読めない物は null
export async function yomuFile(f) {
  if (!f || f.size > 80 * 1048576 || f.type && !/^image\//.test(f.type)) return null; const url = URL.createObjectURL(f), im = new Image();
  try {
    await new Promise((go, no) => { im.onload = go; im.onerror = no; im.src = url; }); const w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) return null;
    const mid = document.createElement('canvas'), s = Math.min(1, 768 / Math.max(w, h)); mid.width = Math.max(1, Math.round(w * s)); mid.height = Math.max(1, Math.round(h * s)); const g = mid.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, mid.width, mid.height);
    let ga = kiru(mid, 0, 0, mid.width, mid.height);
    // 写したい物が小さい時は、その周りで切り出し直す（板が大きく入り、細かい所も残る）
    let a = GN, b = GN, u = 0, v = 0, n = 0; for (let q = 0; q < GN * GN; q++) if (ga.m[q]) { const x = q % GN, y = (q / GN) | 0; a = Math.min(a, x); b = Math.min(b, y); u = Math.max(u, x + 1); v = Math.max(v, y + 1); n++; }
    const ka = !ga.al && kami(ga.px, ga.m); if (ka) { [a, b, u, v] = ka.s; ga.iro = [...ka.h, ...(ga.iro || [])].slice(0, 6); }   // 紙の絵：紙も抜いて、描いた所だけを大きく
    const e = Math.max(mid.width, mid.height) / GN, ox = (GN - mid.width / e) / 2, oy = (GN - mid.height / e) / 2; if (n && (ka || Math.max(u - a, v - b) < GN * 0.84)) { const p = Math.max(u - a, v - b) * 0.05 + 1, X = Math.max(0, (a - p - ox) * e), Y = Math.max(0, (b - p - oy) * e); const w2 = Math.min(mid.width - X, (u - a + 2 * p) * e), h2 = Math.min(mid.height - Y, (v - b + 2 * p) * e), t = Math.max(w2, h2) / GN / e, tx = X / e + ox - (GN - w2 / Math.max(w2, h2) * GN) / 2 * t, ty = Y / e + oy - (GN - h2 / Math.max(w2, h2) * GN) / 2 * t;
      ga = kiru(mid, X, Y, w2, h2, ga.iro && ga.iro.map((h) => [...[0, 1, 2].map((k) => h[k] + h[3 + k] * tx + h[6 + k] * ty), ...[3, 4, 5, 6, 7, 8].map((k) => h[k] * t), h[9]]));
      if (ka) { const mi = new Uint8Array(GN * GN); for (let q0 = 0; q0 < GN * GN; q0++) if (ga.m[q0] && !mi[q0]) { const K = [q0]; mi[q0] = 1; let f = 0; for (let i = 0; i < K.length; i++) { const x = K[i] % GN, y = (K[i] / GN) | 0; if (x < ga.r[0] + 3 || y < ga.r[1] + 3 || x > ga.r[2] - 4 || y > ga.r[3] - 4) f = 1; for (const [c, d] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { const k = d * GN + c; if (c >= 0 && d >= 0 && c < GN && d < GN && ga.m[k] && !mi[k]) { mi[k] = 1; K.push(k); } } } if (f && K.length < GN * GN * 0.02 || K.length < 12) for (const k of K) ga.m[k] = 0; } }   // 端に掛かった紙の外の切れ端を除く
    }   // 背景の型も、切り出した目の数え方へ移す
    mid.width = mid.height = 1; return ga;
  } catch (e) { return null; } finally { im.src = ''; URL.revokeObjectURL(url); }
}
// 控えの一枚を、また直せる形へ
export async function modosuGazou(id) { const r = gazouOf(id); if (!r) return null; await r.ok; return { cv: r.cv, px: r.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, GN, GN).data, r: r.x.r, al: r.x.al ? r.m.slice() : null, iro: r.x.iro, lv: 0, m: r.m.slice(), d: r.d, id }; }
// 背景を抜く：端の色から背景の型を作り（光の当たり方の傾きも一次で合わせる。合わなければ端に多い色を三つまで）、端からつながる所だけ消す。薄い影も背景のうち
//   lv 0 ふつう・1 強く（囲まれた所も）・2 抜かない・3 弱く。型 [r,g,b, 右へ 1 目の傾き rgb, 下へ 1 目の傾き rgb, 許す隔たり]
const hanare = (r, g, b) => Math.sqrt(0.3 * r * r + 0.59 * g * g + 0.11 * b * b) * 1.35;
function haikei(px, L) {
  const at = (q) => [px[q * 4], px[q * 4 + 1], px[q * 4 + 2]]; let I = L, M = null, sd = 0;
  for (let n = 0; n < 6 && I.length > 24; n++) {
    let mx = 0, my = 0; const mc = [0, 0, 0]; for (const q of I) { mx += q % GN; my += (q / GN) | 0; const c = at(q); for (let k = 0; k < 3; k++) mc[k] += c[k]; } mx /= I.length; my /= I.length; for (let k = 0; k < 3; k++) mc[k] /= I.length;
    let xx = 0, yy = 0, xy = 0; const xc = [0, 0, 0], yc = [0, 0, 0]; for (const q of I) { const x = q % GN - mx, y = ((q / GN) | 0) - my, c = at(q); xx += x * x; yy += y * y; xy += x * y; for (let k = 0; k < 3; k++) { xc[k] += x * (c[k] - mc[k]); yc[k] += y * (c[k] - mc[k]); } }
    const D = xx * yy - xy * xy, bx = [0, 1, 2].map((k) => (D > 1 ? (xc[k] * yy - yc[k] * xy) / D : 0)), by = [0, 1, 2].map((k) => (D > 1 ? (yc[k] * xx - xc[k] * xy) / D : 0)); M = [...mc.map((v, k) => v - bx[k] * mx - by[k] * my), ...bx, ...by];
    const e = (q) => { const x = q % GN, y = (q / GN) | 0, c = at(q); return hanare(...[0, 1, 2].map((k) => c[k] - M[k] - M[3 + k] * x - M[6 + k] * y)); }, z = I.map(e).sort((a, b) => a - b); sd = z[(z.length * 0.68) | 0]; const lim = Math.max(9, sd * 2.2); I = L.filter((q) => e(q) < lim);
  }
  if (M && I.length > L.length * 0.55 && sd < 16) return [[...M, Math.max(12, Math.min(30, sd * 3))]];
  const out = []; let R = L; while (out.length < 3 && R.length > L.length * 0.08) { let best = null, n = 0; for (let i = 0; i < R.length; i += 5) { const a = at(R[i]); let k = 0; for (let j = 0; j < R.length; j += 3) { const c = at(R[j]); if (hanare(a[0] - c[0], a[1] - c[1], a[2] - c[2]) < 26) k++; } if (k > n) { n = k; best = a; } } if (!best || n * 3 < L.length * 0.08) break; const W = [], N = []; for (const q of R) { const c = at(q); (hanare(best[0] - c[0], best[1] - c[1], best[2] - c[2]) < 26 ? W : N).push(q); } out.push([...[0, 1, 2].map((k) => W.reduce((v, q) => v + px[q * 4 + k], 0) / W.length), 0, 0, 0, 0, 0, 0, 30]); R = N; }
  return out;
}
// 紙に描いた絵を写した時：机を抜いた残りが「明るい一色で縁取られた四角」なら、それは紙。紙の色の型と、紙の上の絵の四角 [左,上,右,下] を返す（紙でなければ null）
//   四角＝向きを 5 度ずつ変えた一番小さい囲みを 86% より埋める（狐の面・日の丸・人の形は埋めない）
function kami(px, m) {
  let n = 0; const L = []; for (let q = 0; q < GN * GN; q++) if (m[q]) { n++; L.push(q); } if (n < GN * GN * 0.1) return null;
  let S = 1e9; for (let d = 0; d < 90; d += 5) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); let a = 1e9, b = 1e9, u = -1e9, v = -1e9; for (const q of L) { const x = q % GN, y = (q / GN) | 0, X = x * c + y * s, Y = y * c - x * s; a = Math.min(a, X); u = Math.max(u, X); b = Math.min(b, Y); v = Math.max(v, Y); } S = Math.min(S, (u - a + 1) * (v - b + 1)); }
  if (n < S * 0.86) return null;
  let e = m; const heri = (k) => { const x = k % GN, y = (k / GN) | 0; return x < 1 || y < 1 || x > GN - 2 || y > GN - 2 || !e[k - 1] || !e[k + 1] || !e[k - GN] || !e[k + GN]; };
  for (let t = 0; t < 4; t++) { const w = e.slice(); for (const q of L) if (e[q] && heri(q)) w[q] = 0; e = w; }   // ぼけた縁を除く
  const B = L.filter((q) => e[q] && heri(q)); if (B.length < 60) return null; const H = haikei(px, B); if (!H.length) return null;   // 影で明るさが変わる紙は、三つまでの段で受ける
  const d = (q) => { const x = q % GN, y = (q / GN) | 0; let v = 9; for (const h of H) { const [r, g, b] = [0, 1, 2].map((k) => px[q * 4 + k] - h[k] - h[3 + k] * x - h[6 + k] * y), w = hanare(r, g, b) / h[9]; v = Math.min(v, r + g + b < 0 && Math.abs(r - g) + Math.abs(g - b) < 16 ? w * 0.42 : w); } return v; };
  const c = [0, 0, 0]; for (const q of B) for (let k = 0; k < 3; k++) c[k] += px[q * 4 + k] / B.length; if (Math.min(...c) < 80 || Math.max(...c) - Math.min(...c) > 75 || B.filter((q) => d(q) < 1).length < B.length * 0.85) return null;   // 明るく、色の薄い一色
  const ke = new Uint8Array(GN * GN), st = B.filter((q) => d(q) < 1); for (const q of st) ke[q] = 1; while (st.length) { const q = st.pop(); for (const k of [q - 1, q + 1, q - GN, q + GN]) if (e[k] && !ke[k] && d(k) < 1) { ke[k] = 1; st.push(k); } }
  const mi = new Uint8Array(GN * GN); let a = GN, b = GN, u = 0, v = 0, t = 0;   // 残った塊のうち、小さい点は数えない
  for (const q0 of L) if (e[q0] && !ke[q0] && !mi[q0]) { const K = [q0]; mi[q0] = 1; for (let i = 0; i < K.length; i++) for (const k of [K[i] - 1, K[i] + 1, K[i] - GN, K[i] + GN]) if (e[k] && !ke[k] && !mi[k]) { mi[k] = 1; K.push(k); } if (K.length < 12) continue; t += K.length; for (const q of K) { const x = q % GN, y = (q / GN) | 0; a = Math.min(a, x); b = Math.min(b, y); u = Math.max(u, x + 1); v = Math.max(v, y + 1); } }
  return t > n * 0.015 && t < n * 0.8 ? { h: H, s: [a, b, u, v] } : null;
}
export function nuku(ga, lv) {
  const { px, r: [x0, y0, x1, y1], al } = ga, m = new Uint8Array(GN * GN), zen = () => { for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) m[j * GN + i] = al ? al[j * GN + i] : 1; return m; };
  if (al || lv === 2) return zen(); const F = [1, 1.7, 0, 0.55][lv], fuchi = []; for (let i = x0; i < x1; i++) fuchi.push(y0 * GN + i, (y1 - 1) * GN + i); for (let j = y0 + 1; j < y1 - 1; j++) fuchi.push(j * GN + x0, j * GN + x1 - 1);
  const H = ga.iro ||= haikei(px, fuchi); if (!H.length) return zen();   // 切り出した後は写したい物が端に触れるので、初めの絵で決めた型を引き継ぐ
  const near = (q) => { const x = q % GN, y = (q / GN) | 0; let v = 9; for (const h of H) { const [a, b, c] = [0, 1, 2].map((k) => px[q * 4 + k] - h[k] - h[3 + k] * x - h[6 + k] * y); let e = hanare(a, b, c) / h[9]; if (a + b + c < 0 && Math.abs(a - b) + Math.abs(b - c) < 16) e *= 0.42; v = Math.min(v, e); } return v; };
  const ke = new Uint8Array(GN * GN), st = fuchi.filter((q) => near(q) < F); for (const q of st) ke[q] = 1;
  while (st.length) { const q = st.pop(), i = q % GN, j = (q / GN) | 0; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < x0 || a >= x1 || b < y0 || b >= y1) continue; const n = b * GN + a; if (!ke[n] && near(n) < F) { ke[n] = 1; st.push(n); } } }
  let nk = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = j * GN + i; if (!ke[q] && !(lv === 1 && near(q) < 0.8)) { m[q] = 1; nk++; } }
  return nk < (x1 - x0) * (y1 - y0) * 0.02 ? zen() : m;   // ほとんど消えたら抜かない
}
export function iroAt(ga, x, y) { let a = 0, b = 0, c = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = Math.max(ga.r[0], Math.min(ga.r[2] - 1, x + i)), q = Math.max(ga.r[1], Math.min(ga.r[3] - 1, y + j)), k = (q * GN + p) * 4; a += ga.px[k]; b += ga.px[k + 1]; c += ga.px[k + 2]; n++; } return (Math.round(a / n) << 16) | (Math.round(b / n) << 8) | Math.round(c / n); }
