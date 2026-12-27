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
