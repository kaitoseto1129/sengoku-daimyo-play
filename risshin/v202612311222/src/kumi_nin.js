// K1886 丙2：預かる組の人数の表（札・城下・戦の中で同じ物を読む。戦の中で足りない分を付け替えるのは k1886_kumi.js）。?k1886k=0 で前
//   侍大将・武将・大名は身分の番号（G.rank）が同じ 4 なので、位の名（六つの段）で分ける。名簿（直属兵）は身分の表のまま
import { RANKS, LADDER, ladderStep } from './state.js';
const Q = typeof location === 'undefined' ? '' : location.search || '';
export const K1886K = !/[?&]k18(34d|86k)=0(&|$)/.test(Q);
const NIN = { 4: 45, 5: 60 };
export const kumiNinOf = (rank, step) => (K1886K && NIN[step]) || (RANKS[rank] || RANKS[0]).squad || 0;
export const kumiNin = (G) => (G ? kumiNinOf(G.rank || 0, ladderStep(G)) : 0);
// 札の人数は「最大」と書く：戦の中で実際に付く人数は、戦と近くの味方の数で変わる（桶狭間 5・関ヶ原 11）。戦の中と結果の札は実の数（tracker.subsInit）
export const SAIDAI = K1886K ? '最大' : '';
// 戦の結果・出世の札（位の名で持っている所）
export const kumiNinName = (rank, name) => kumiNinOf(rank, LADDER.findIndex((l) => l.name === name));
