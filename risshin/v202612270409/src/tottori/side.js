// ======================================================================
// 鳥取城の両軍の側（K661・11/29 stall_kick 係。手本は t08_nejirozaka/side.js）
//   元の戦（b_tottori.js・本人は舟を焼く羽柴の足軽）と、毛利家編 m14（本人は舟を守る毛利の兵）が、
//   同じ布陣（TOTTORI_ARMY：羽柴の川岸と柵の組・柵の内の鉄砲・太閤ヶ平と付城の本陣・浅野の手・
//   経家の本陣と城将・丸山の奈佐・舟の番・木戸の城兵・陣立ての表）を使う。
//   SH.oda：羽柴方の team（元の戦 0・m14 では 1）。SH.mori：毛利方の team（元の戦 1・m14 では 0）。
// ======================================================================
import { allyGroupK, enemyGroupK } from '../bhelp.js';
import { kStep } from '../setup_steps.js';

export const SH = { flip: false, oda: 0, mori: 1 };
export function shSide(flip) {
  SH.flip = !!flip; SH.oda = flip ? 1 : 0; SH.mori = flip ? 0 : 1;
  return SH.flip;
}
export const allyGroup = kStep(function* (rt, o, list) { return yield* allyGroupK(rt, SH.flip ? { faction: 'oda', ...o, team: SH.oda } : o, list); });   // 家を書かない組は既定で本人の側の家になるので、羽柴（織田）を渡す
// 12/23 02:00 UTC クラウド 鳥取の持ち主（act bot --mobile 0145 の一秒の跡：舟の番・川上の舟の番は二人ずつ、俵の列の護衛は一人で生まれ、
//   舟の段 29秒・俵の列の段 2秒で済んで段1〜4 の本人の討ち取り0＝K781「流れで段が終わる」）：K1270 の本物の兵の上限 150 で、
//   台本の組（舟の番・荷の護衛・崖の助け・夜討ち・囲みの穴…）まで空の隊の二人に削られていた。上限の物差しどおり台本の組は外す
//   （共通の capKeep・小谷・設楽原・刀根坂と同じ）。厚みの埋めの組は削られたまま。?k1223keep=0 で前
const K1223KEEP = !/[?&]k1223keep=0(&|$)/.test(globalThis.location?.search || '');
export function ttKeep(o, list) {
  if (!K1223KEEP || o.capKeep != null || !Array.isArray(list)) return o;
  const n = list.reduce((a, sp) => a + (sp?.o?.name || sp?.name ? 0 : sp?.n ?? 1), 0);
  return n > 0 ? { ...o, capKeep: Math.min(n, 16) } : o;
}
export const enemyGroup = kStep(function* (rt, o, list) { return yield* enemyGroupK(rt, ttKeep(SH.flip ? { ...o, team: SH.mori } : o, list), list); });
