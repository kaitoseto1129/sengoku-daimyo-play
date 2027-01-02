// K1557（kaito 12/26「この戦のステージの紹介動画的なのを流してほしい」）・K1560（「画質良くして」）：戦の紹介の動画（assets/shoukai/<id>.mp4）。
//   戦の前の札（K1478）・出陣の予告（K1304）・読み込みの画面（K1536）の三か所で同じ一本を流す。読むのは一度だけ（今の戦の一本を手元に残す）。
//   動画の無い戦・読めない時・「動きを減らす」・通信の節約では、それぞれ前の物に戻る。?try=1 の裏・?k1560=0 で main の「場の紹介」（読み込みの画面だけ・load_mov3）・?k1557=0 で前
import { SMOV } from './k1557_shoukai_list.js';
import { scenarioKey } from './state.js';
import { LANG } from './i18n.js';
export const K1557 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1557') && !globalThis.__k71off('k1560');
export const hasShoukai = (id) => K1557 && SMOV.has(id);
// K1900 の地図の映像を読み込みの画面と同じ条件で出せるか（動画の字は日本語の焼き込みなので英語は除く。k1314_load.js の v4mvOk と同じ）。
//   戦の前の札（K1812）と縦書きの画面（K1800 ?tategaki=1）が使う
export const chizuOk = (id) => SMOV.has(id) && LANG !== 'en' && ['oda', 'toyotomi', 'tokugawa'].includes(scenarioKey()) && !globalThis.navigator?.connection?.saveData;
export const E0 = 2;   // 札で先に出す一枚絵（assets/shoukai/<id>.webp）は、動画のこの秒の絵。動画もここから始めて、つなぎ目を見せない
export const shoukaiE = (id) => new URL(`../assets/shoukai/${id}.webp`, import.meta.url).href;
let last = null;   // { id, p }：今の戦の一本
export function shoukaiBlob(id) {
  if (last?.id !== id) {
    const me = last = { id, p: null };
    me.p = fetch(new URL(`../assets/shoukai/${id}.mp4`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => new Blob([b], { type: 'video/mp4' }));
    me.p.catch(() => { if (last === me) last = null; });
  }
  return last.p;
}
// 出陣の予告（K1304）の代わり：全画面で一度だけ流す。流せたら要素を返し、流せない時（読めない・三秒待っても始まらない）は null
export async function shoukaiPV(id, { onEnd } = {}) {
  let u = '';
  try {
    const wait = (ms) => new Promise((_, ng) => setTimeout(() => ng(new Error('待ち切れ')), ms));
    u = URL.createObjectURL(await Promise.race([shoukaiBlob(id), wait(3000)]));
    const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:${innerWidth > innerHeight ? 'cover' : 'contain'};background:#0d0b09`;
    v.src = u; await Promise.race([new Promise((ok, ng) => { v.addEventListener('canplay', ok, { once: true }); v.addEventListener('error', () => ng(new Error('映らない')), { once: true }); v.load(); }), wait(3000)]);
    v.addEventListener('ended', () => onEnd?.(), { once: true });
    v._drop = () => { v.pause(); v.removeAttribute('src'); v.load(); if (u) URL.revokeObjectURL(u); u = ''; };
    return v;
  } catch (e) { if (u) URL.revokeObjectURL(u); return null; }
}
