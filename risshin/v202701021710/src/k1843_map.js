// K1843：大名の［出陣］の地図に出す「城攻め」の編（隣の攻められる敵の城）。別の地図は作らず k1274_map.js の編の一つとして渡す
import { seigeCastles, seigeInfo } from './japan.js';
import { castleLatLon } from './k1306_anchor.js';
import { PROVINCES } from './japan_data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND = { yama: '山城', hira: '平城', toride: '砦', mizu: '水城' };

// K1886 丙7（試し遊び 12/30・長）：札の絵が紫の丸に「本」の一字だった→ゲームの中の城の絵（assets/shiro・K1485）。その城の絵があればそれ、無ければ同じ種の城の絵。
//   地図の印は種で形を変える（山城＝山の上の櫓・平城＝石垣の上の櫓・水城＝波に浮かぶ櫓・砦＝柵。形は k1274_map.js の SHIRO6）。?k1886=0 で前
const K1886 = typeof location === 'undefined' || !/[?&]k1886=0(&|$)/.test(location.search);
// 川・沼・海を守りにした城（地図のデータには山・平・砦しか無い。見た目だけで、戦の作りは変えない）
const MIZU = new Set(['長島願証寺', '柳川城', '能島城', '鳥羽城', '平戸城']);
const kindOf = (c) => (MIZU.has(c.name) ? 'mizu' : KIND[c.type] ? c.type : 'hira');
const E_NA = { 岐阜城: 'inabayama', 高遠城: 'takato', 箕輪城: 'd02_minowa', 高天神城: 'd09_takatenjin1', 七尾城: 'u11_nanao', 月山富田城: 'm12_gassan1', 大河内城: 'okawachi', 岩村城: 'iwamura', 掛川城: 'i15_kakegawa', 浜松城: 'i13_hikuma', 小田原城: 'h04_odawara_t', 長篠城: 'd10_nagashinojo', 田原城: 'i03_tahara', 上田城: 'k05_ueda', 十河城: 'c05_sogo', 長島願証寺: 'nagashima', 下田城: 'c08_shimoda' };
const E_KIND = { yama: ['d05_hanazawa', 's12_takahara', 'd06_futamata', 'mitsukuri'], hira: ['e09_matsukawa', 'u08_usui', 'd08_noda'], mizu: ['t10_oshi', 'nagashima'], toride: ['sunomata', 'tobinosu', 'tano'] };
export const shiroE = (c) => { const k = E_KIND[kindOf(c)]; return E_NA[c.name] || k[(+c.id || 0) % k.length]; };

export function shiroRows(G, game, k0) {
  const S = seigeCastles(G), ll = {}, pos = new Map();
  for (const c of S.all) pos.set(c.id, castleLatLon(c.raw, S.castles));
  const mine = S.all.filter((c) => c.mine), list = S.all.filter((c) => c.foe);
  const got = game.k1843Won != null ? S.all.find((c) => c.id === game.k1843Won && c.mine) : null;   // 今落とした城は、地図に戻った時に自分の城の旗で見せる
  if (!list.length && !got) return null;
  const rows = (got ? [got, ...list] : list).map((c, i) => {
    const id = 'k1843_' + c.id; ll[id] = pos.get(c.id);
    return { k: k0 + i, j: -1, siege: c.id, c, kind: K1886 ? kindOf(c) : null, state: 'next', won: c === got, b: { id, name: c.name, place: PROVINCES.find((p) => p.id === c.raw.prov)?.name || '' } };
  });
  // 見込みの良い城から勧める
  const rank = { good: 0, even: 1, bad: 2 }, focus = got ? rows[0] : rows.slice().sort((a, b) => rank[a.c.odds[1]] - rank[b.c.odds[1]])[0];
  // 初めの眺め：今落とした城と、その周り。無ければ攻められる城の全部
  const near = (r) => { const [a, b] = pos.get(r.siege), [x, y] = pos.get(focus.siege); return Math.hypot((a - x) * 0.82, b - y); };
  const view = rows.filter((r) => near(r) < 1.3).map((r) => pos.get(r.siege));
  // 家ごとの色：城から近い地を、その城を持つ家の色で薄く塗る。自分の家は朱に金の縁
  const paint = (bm) => {
    const [W, H] = bm.dims, s = 12, w = Math.round(W * s), h = Math.round(H * s), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data, R = 1.15 * s;
    const P = S.all.map((c) => { const [x, z] = bm.at(...pos.get(c.id)); return { x: x * s, y: z * s, own: c.own, rgb: c.mine ? [214, 58, 34] : S.rgb(c.color) }; });
    const own = new Int16Array(w * h).fill(-1), best = new Float32Array(w * h).fill(R * R);
    P.forEach((p, i) => { for (let y = Math.max(0, Math.floor(p.y - R)); y <= Math.min(h - 1, p.y + R); y++) for (let x = Math.max(0, Math.floor(p.x - R)); x <= Math.min(w - 1, p.x + R); x++) { const q = (x - p.x) ** 2 + (y - p.y) ** 2, k = y * w + x; if (q < best[k]) { best[k] = q; own[k] = i; } } });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, i = own[k]; if (i < 0) continue;
      const o = P[i].own, me = o === S.player, dif = (n) => own[n] >= 0 && P[own[n]].own !== o;
      const edge = (x && dif(k - 1)) || (x < w - 1 && dif(k + 1)) || (y && dif(k - w)) || (y < h - 1 && dif(k + w));
      const c = me && edge ? [255, 214, 110] : P[i].rgb, fade = Math.min(1, (R - Math.sqrt(best[k])) / (0.3 * s));
      d[k * 4] = c[0]; d[k * 4 + 1] = c[1]; d[k * 4 + 2] = c[2]; d[k * 4 + 3] = 255 * fade * (me ? (edge ? 0.9 : 0.62) : edge ? 0.55 : 0.36);
    }
    g.putImageData(im, 0, 0); return cv;
  };
  const card = (r) => {
    const c = r.c, me = c.mine;
    const art = K1886 ? `<div class="k74-art"><img src="${new URL(`../assets/shiro/${shiroE(c)}.webp`, import.meta.url).href}" alt=""></div>` : `<div class="k74-art" style="display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,${me ? '#b3201a' : esc(c.color)},#0d0b08 78%)"><img src="${S.mark(c.own)}" alt="" style="position:static;inset:auto;width:auto;height:min(62%,150px);aspect-ratio:1;object-fit:contain;animation:none"></div>`;
    return `${art}
      <div class="k74-nm">${esc(c.name)}</div><div class="k74-meta"><span>${esc(c.clan)}</span><span>${K1886 ? KIND[kindOf(c)] : KIND[c.type] || '城'}</span>${me ? '' : `<span>${esc(c.odds[0])}</span>`}</div>
      ${me ? '<div class="k74-sub">殿の城になった</div>' : '<button type="button" class="k74-go">この城を攻める</button>'}`;
  };
  return { rows, ll, focus, view, paint, card, attack: (r) => { const info = seigeInfo(G, r.siege); if (info) { game.k1843Won = null; game.startMapBattle(info); } } };
}
