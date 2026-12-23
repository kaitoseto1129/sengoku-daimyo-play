// K1308：槍の鍛え（毎日の陣触れで上がる段）。戦の中から読むので、ここは何も読み込まない小さな部品。?k1308=0 で前
export const K1308 = typeof location === 'undefined' || !/[?&]k1308=0/.test(location.search);
export const FORGE_MAX = 10, FORGE_STEP = 0.04;
export const forgeOf = (G, id = G?.equip?.weapon) => (K1308 && G?.forge && id ? Math.min(FORGE_MAX, G.forge[id] | 0) : 0);
export const forgeMult = (G) => 1 + forgeOf(G) * FORGE_STEP;
