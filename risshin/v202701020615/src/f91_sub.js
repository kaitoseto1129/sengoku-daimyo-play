// 12/27 F91（?f91sub=1・既定切・K1613）：声の無い名場面の台詞にも字幕を出す。
// 戦の中は battleDialogueMuted で声の有る台詞だけ字幕になる。docs/events の表で名場面（済）と書いた台詞の話し手だけ、ここの表で字幕を通す。
// 表に無い台詞・話し手は今の通り黙る（Simple）。一か所：battle.say の黙る分かれ道（ここを呼ぶ）。
import { showSub } from './sound_k782.js';
import { isEn, addEn } from './i18n.js';
import { shimeLine } from './shime_1231.js';
import { F91_SUB_DATA } from './f91_sub_data.js';   // 名場面の印の台詞（tools/f91_sub_make.mjs が自動で書く）
const ON = /[?&]f91sub=1/.test(typeof location !== 'undefined' ? location.search : '');
// 英語（?lang=en）：表の台詞で辞書に無い物の訳（12/27 F91）
if (ON && isEn()) addEn([['川に潜って下れば、武田の目もごまかせましょう。崖の下までお頼み申す', "If I dive down the river, even Takeda's eyes will be fooled. Please take me as far as the foot of the cliff."]]);   // 辞書に無かった唯一の行（ほかの表の台詞の英訳は戦の辞書にある）
// 戦の key（def.key）→ 名場面の話し手
export const F91_SUB = {
  d07_mikatagahara: ['夏目吉信'],
  d10_nagashinojo: ['鳥居強右衛門'],
};
export function f91SubShow(rt, sp, text, raw) {
  if (shimeLine(rt, sp, text)) return showSub(rt, sp, text, false, true);   // 勝った後の締めの台詞（?k1231shime=1・shime_1231.js）
  if (!ON || !rt || !sp || !text) return false;
  const who = F91_SUB[rt.def?.key];
  const t8 = String(text).replace(/[「」]/g, '').slice(0, 8), r8 = String(raw || text).replace(/[「」]/g, '').slice(0, 8);   // 字幕の文は掃除後、表の鍵は元の文＝どちらでも合えば
  const D = F91_SUB_DATA[rt.def?.key] || [];
  if (!(who && who.includes(sp)) && !D.includes(sp + '|' + t8) && !D.includes(sp + '|' + r8) && !D.includes(sp + '|*')) return false;
  return showSub(rt, sp, text, false, true);
}
