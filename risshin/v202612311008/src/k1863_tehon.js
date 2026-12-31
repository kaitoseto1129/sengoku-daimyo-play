// K1863：手本の棚。押すとその兜が丸ごと手元に入り、そこから変えられる。今ある型・飾り・色だけで、伝わる兜に近く組める物だけを並べる（出所と、形が無くて並べない物は docs/specs/k1863_gazou_1230.md）
//   a 鉢, k 飾り [所, 形, 大きさ, 高さ, 傾き, 色, 質感], c 色 [漆, 覆輪, 威, 緒], q 漆の質感
import { newTachi } from './k1861_jiyu.js';
const KURO = 0x16120f, KINPAKU = 0xe0ab48, AI = 0x1f2f55, AKA = 0xb02a1c;
export const TEHON = [
  { n: '伊達政宗', en: 'Masamune', a: 'suji', c: [KURO, KINPAKU, AI, AI], k: [['mae', 'mika_naga']] },
  { n: '直江兼続', en: 'Kanetsugu', a: 'suji', c: [0x4a3a2e, 0xb98a3a, 0x6da5b4, 0xe4dfcc], q: 1, k: [['mae', 'ai']] },
  { n: '本多忠勝', en: 'Tadakatsu', a: 'suji', c: [KURO, KURO, 0x1c1a1a, 0x1c1a1a], k: [['mae', 'shikami', 0.8, 0, 0, 0x1d1814, 0], ['ushiro', 'shika', 1.6, -0.03, 0, 0x17120f, 0]] },
  { n: '黒田長政', en: 'Nagamasa', a: 'momo', c: [KURO, KURO, 0x1c1a1a, 0x1c1a1a], k: [['mae', 'ougyu']] },
  { n: '一の谷', en: 'Ichinotani', a: 'zunari', c: [0xb9bcbe, KURO, 0x1c1a1a, 0x1c1a1a], q: 2, k: [['mae', 'ichinotani', 1, 0, 0, 0xc3c7ca, 2]] },
  { n: '徳川家康', en: 'Ieyasu', a: 'zukin', c: [KURO, KURO, 0x1c1a1a, 0x1c1a1a], k: [['mae', 'shida']] },
  { n: '豊臣秀吉', en: 'Hideyoshi', a: 'zunari', c: [KURO, KURO, 0x1c1a1a, AKA], k: [['ushiro', 'baran', 1, 0, 0, 0x8d8c80, 0]] },
  { n: '加藤清正', en: 'Kiyomasa', a: 'nagaebo', c: [0xb9bcbe, KURO, 0x1c1a1a, 0xe4dfcc], q: 2, k: [['mae', 'hinomaru', 1, 0, 0, 0xa31d10, 1]] },
  { n: '大鍬形', en: 'Great horns', a: 'suji', c: [KURO, KINPAKU, AKA, AKA], k: [['mae', 'kuwa_mon']] },
  { n: '伊達成実', en: 'Shigezane', a: 'suji', c: [KURO, KINPAKU, AI, 0xe4dfcc], k: [['mae', 'mukade']] },
  { n: '榊原康政', en: 'Yasumasa', a: 'suji', c: [KURO, KINPAKU, 0x1c1a1a, AKA], k: [['mae', 'sankoken', 1.25]] },
  { n: '井伊直政', en: 'Naomasa', a: 'zunari', c: [0x8e2416, 0x8e2416, 0x8e2416, 0xe4dfcc], k: [['mae', 'tentsuki', 1.5]] },   // 天衝は売り物の形：持っている人だけに並ぶ
  { n: '揚羽蝶', en: 'Butterfly', a: 'momo', c: [KURO, KINPAKU, AI, 0xe4dfcc], k: [['mae', 'chou']] },
  { n: '栄螺', en: 'Turban shell', a: 'suji', c: [KURO, KINPAKU, 0xe4dfcc, 0xe4dfcc], k: [['mae', 'sazae']] },
  { n: '尖り兜', en: 'Tall point', a: 'suji', c: [KURO, KINPAKU, AKA, AKA], k: [['mae', 'togari']] },
  { n: '蛸', en: 'Octopus', a: 'suji', c: [KURO, KINPAKU, AKA, 0xe4dfcc], k: [['mae', 'tako']] },
  { n: '倶利伽羅', en: 'Kurikara', a: 'hoshi', c: [KURO, KINPAKU, 0x5a3568, AKA], k: [['mae', 'kurikara']] },
];
export const tehonKabuto = (t) => ({ bowl: t.a, fuki: 'maru', kane: 'kin', lac: 'kuro', lace: 'aka', j: { c: [t.c[0], t.c[0], t.c[0], t.c[1], ...Array(5).fill(t.c[2]), t.c[3]], q: [t.q || 0, t.q || 0, t.q || 0], e: '', k: t.k.map(([p, k, s, y, r, c, q]) => { const v = newTachi(p, k); return { ...v, s: s ?? v.s, y: y ?? 0, r: r ?? v.r, c: c ?? -1, q: q ?? 2 }; }) } });
const E = () => new URL('../assets/home/k1863_tehon.webp', import.meta.url).href;
export const tehonPic = (i) => `<i aria-hidden="true" style="background:url('${E()}') ${(i / (TEHON.length - 1) * 100).toFixed(3)}% 50%/${TEHON.length * 100}% 100% no-repeat"></i>`;
