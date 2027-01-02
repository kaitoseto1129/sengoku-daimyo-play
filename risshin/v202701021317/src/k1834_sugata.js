// K1834（kaito 12/29「これくらいごとの見た目全部変えないと不味くない？」「このゲームのテーマは足軽から成り上がる」）：位ごとの本人の姿の決めを一か所に。
//   根：戦の中（f95_hero.js f95Look）とホーム・出世の道・昇進の見本（preview.js bestLook）が別々に「位 2・3＝同じ侍の形／位 4・5＝同じ武将の具足」と決めていた
//   → 足軽大将と侍大将が同じ姿・武将と大名が同じ暗い紺の姿。ここの表を両方が読む（三つの場面が同じ姿）。
//   形は足さない：もう兵が読み込んでいる 3D の形（足軽＝K697/kacchu7・侍＝当世具足・武将＝Rodin の具足 kacchu4 と K705）を選び、漆・威・陣羽織の色と兜の種だけを段ごとに決める。
//   他人の名のある具足（busho3d.js B3_ARMOR の武将ごとの形）は使わない。紙：docs/specs/k1834_sugata_1229.md。?k1834=0 で前
// K1849 二（12/29「侍大将これ使って」の手直し）：侍大将だけの形（k1849h_busho.bin）・錦の陣羽織・黒が主の小札・小ぶりの幅広の鍬形。?k1849=0 で前
export const K1849 = typeof location === 'undefined' || !/[?&]k1849=0(&|$)/.test(location.search);
// K1863（12/30）大名の本人だけ：袖と草摺の糸と漆の境をなめらかに（k705_bushou.js）。?k1863sode=0 で前
export const K1863S = typeof location === 'undefined' || !/[?&]k1863sode=0(&|$)/.test(location.search);
export const K1834 = typeof location === 'undefined' || !/[?&]k1834=0(&|$)/.test(location.search);
// kind：0 足軽の形（雑兵は鉢巻の雑兵の形）／1 侍の当世具足（丸い兜まで形の中・三角は足軽大将と同じ）／2 武将の具足 K705（兜は段の兜を被せる）／3 9 月の甲冑（hero9・形を差し替えない）
// ashi・sam・sp：具足の色（k705_bushou.js の色の升へ。lac 漆・lace 威・cloth 小袖と袴・haori 陣羽織 0 は着ない）
// 采配・軍配は 3D の体に持たせない（kaito 12/11「武将は采配を持たず槍か刀で戦う」K1211_20）
const T = [
  // 雑兵（K1836 kaito 12/29「雑兵これ使って」・手本 docs/kaito_refs_all/k1836_zohyo_1〜3.png は人の作品＝着る物と色と汚れだけを手本に）：笠なし・白い鉢巻・泥の付いた生成りの小袖・紺の粗末な胴
  { kind: 0, L: { hat: 'hachimaki', hachi: 0xd8d0bc }, ashi: { lac: 0x1e2740, lace: 0x2a3350, cloth: 0x9a8e72, mode: 1, hada: [0.97, 0.86, 0.76] } },
  { kind: 0 },   // 足軽：黒い陣笠と桶側胴・徒歩
  { kind: 1, L: { hat: 'kabuto' }, sam: { lac: 0x16130f, lace: 0x241c16, cloth: 0x3a3026 } },   // 足軽大将：丸い兜（頭形）と黒い当世具足（黒糸）・馬
  // 侍大将（K1841 kaito 12/29「侍大将これ使って、武将より格下な感じで」・手本 k1839_samuraidaisho_1.webp・_2.png）：小豆色（暗い朱）の頭形の兜と桶側の胴・紺の威と紺の小袖。鍬形・陣羽織は付けない
  K1849 ? { kind: 2, L: { hat: 'kabuto', flagScale: 1.4, kbCrest: 'kuwa', kbCrestG: 'k1849', kbOdo: 0x191b28, kbLac: 'kuro', kbBowl: 'suji', kbTri: 11000 }, sp: { lac: 0x100e0c, lace: 0x86682e, cloth: 0x382519, haori: 0x382b18, mode: 1, form: 'k7b', k49: 1 } } :
  { kind: 2, L: { hat: 'kabuto', flagScale: 1.4, kbCrest: 'kuwa', kbCrestS: [0.95, 0.7, 0.85], kbOdo: 0x191b28, kbLac: 'kuro', kbBowl: 'suji', kbTri: 11000 }, sp: { lac: 0x12100e, lace: 0x6a5222, cloth: 0x5a4028, haori: 0x5c4c2a, mode: 1, form: 'k7b' } },   // 侍大将（K1849 kaito 12/29「侍大将これ使って」）：黒に金の小札・金茶の袖なし陣羽織・茶の袴・黒に金の鍬形。形は kacchu7 の武将の形（陣羽織つき・兜は別の部品）
  { kind: 3 },   // 武将（K1837 kaito 12/29「武将は9月の甲冑を使おう」）：9 月の甲冑（朱の威の胴丸・金の鍬形 kabuto_f）＝player.js playerLook の hero9 のまま
  // 大名：黒漆のつるりとした胴に金（草摺と袖の金糸）・猩々緋の陣羽織・一番立派な兜（kabuto_s。兜の作りは K1840 の係）。武将（胴丸）と輪郭が違う
  { kind: 2, L: { hat: 'kabuto_s', flagScale: 1.8, trim: 0xc9a24a }, sp: { lac: 0x141110, lace: 0xc9a24a, cloth: 0x2a2018, haori: 0xa62a1c, mode: 3, sode: 1 } },
];
const row = (g) => (globalThis.__k1834x && globalThis.__k1834x[g]) || T[Math.max(0, Math.min(T.length - 1, g | 0))];
export const k1834Kind = (g) => row(g).kind;
// 位の段の姿（L へ重ねる物）。k1834：dressK705・k705Spec が読む印（段と色）
export function k1834Look(g) { const r = row(g); return r.kind === 3 || r.kind === 0 && !r.ashi ? {} : { ...(r.L || {}), k1834: { g, kind: r.kind, sp: r.sp || null, sam: r.sam || null, ashi: r.ashi || null } }; }
