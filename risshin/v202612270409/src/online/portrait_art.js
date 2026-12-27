// K635①：武者絵の肖像（assets/portrait/<id>.webp・512×768）の置き場。ある人の一覧は index.json（一度だけ読む）。軽い読み物なので札・図鑑のどこからでも読める
import { BUSHOU_ONLINE } from './bushou_online.js';
let PORT = null;
// 12/26 K1555：頁からの道（assets/…）だと、版の置き場 v<印>/ の下に src と assets がある Web 版では 404 になり、武者絵の代わりに暗い 3D の顔が出ていた。この部品からの道で読む
const DIR = new URL('../../assets/portrait/', import.meta.url).href;
export const portraits = () => PORT || (PORT = fetch(`${DIR}index.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((a) => new Set(a)));
export const portraitSrc = (id) => `${DIR}${id}.webp`;
const BY_NAME = new Map(BUSHOU_ONLINE.map((b) => [b.name, b.id]));
export const portraitIdOf = (name) => BY_NAME.get(name) || null;
