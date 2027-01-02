// K635①：武者絵の肖像（assets/portrait/<id>.webp・512×768）の置き場。ある人の一覧は index.json（一度だけ読む）。軽い読み物なので札・図鑑のどこからでも読める
import { BUSHOU_ONLINE } from './bushou_online.js';
import { bushoSrc } from './k1562_kata.js';
// 12/27 K1672（kaito「ai画像使ってる箇所あるから全部消して」）：assets/portrait は AI で描いた絵なので読まない。ゲームの 3D の武将を撮った絵（K1562）を返す。形の無い人は一覧に入れない（3D の撮り・家紋に落ちる）。?k1672=0 で前
export const K1672 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1672') : /[?&]k1672=0/.test(location.search));
let PORT = null;
// 12/26 K1555：頁からの道（assets/…）だと、版の置き場 v<印>/ の下に src と assets がある Web 版では 404 になり、武者絵の代わりに暗い 3D の顔が出ていた。この部品からの道で読む
const DIR = new URL('../../assets/portrait/', import.meta.url).href;
export const portraits = () => PORT || (PORT = K1672 ? Promise.resolve(new Set(BUSHOU_ONLINE.filter((b) => bushoSrc(b.id)).map((b) => b.id))) : fetch(`${DIR}index.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((a) => new Set(a)));
export const portraitSrc = (id) => (K1672 ? bushoSrc(id) : `${DIR}${id}.webp`);
const BY_NAME = new Map(BUSHOU_ONLINE.map((b) => [b.name, b.id]));
export const portraitIdOf = (name) => BY_NAME.get(name) || null;
// 01/02 kaito2 T5（K1316・docs/specs/k1316_0102.md）：絵の在る 617 人は 64 枚の絵を分け合う（k1562_kata.js）ので、一度の紹介の中で、違う名の下に同じ絵が続けて出ていた（桶狭間の今川義元と朝比奈泰朝）。
//   一枚の絵は一度だけ。その絵の本人（id に絵の名が入る人）が居れば本人に使い、居なければ先に並ぶ人に使う。?k0102e=0 で前
export const ONEPIC = typeof location === 'undefined' || !/[?&]k0102e=0(&|$)/.test(location.search);
export function onePic(L, srcOf) {
  if (!ONEPIC) return L;
  const own = (x) => { const k = (/([^/]+)\.webp/.exec(srcOf(x.pid)) || [])[1]; return !!k && x.pid.split('_').includes(k.split('_')[0]); }, M = new Map();
  for (const x of L) { const s = srcOf(x.pid), y = M.get(s); if (!y || !own(y) && own(x)) M.set(s, x); }
  return L.filter((x) => M.get(srcOf(x.pid)) === x);
}
