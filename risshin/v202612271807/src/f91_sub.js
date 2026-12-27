// 12/27 F91（?f91sub=1・既定切・K1613）：声の無い名場面の台詞にも字幕を出す。
// 戦の中は battleDialogueMuted で声の有る台詞だけ字幕になる。docs/events の表で名場面（済）と書いた台詞の話し手だけ、ここの表で字幕を通す。
// 表に無い台詞・話し手は今の通り黙る（Simple）。一か所：battle.say の黙る分かれ道（ここを呼ぶ）。
import { showSub } from './sound_k782.js';
const ON = /[?&]f91sub=1/.test(typeof location !== 'undefined' ? location.search : '');
// 戦の key（def.key）→ 名場面の話し手
export const F91_SUB = {
  d07_mikatagahara: ['夏目吉信'],
  d10_nagashinojo: ['鳥居強右衛門'],
};
export function f91SubShow(rt, sp, text) {
  if (!ON || !rt || !sp || !text) return false;
  const who = F91_SUB[rt.def?.key];
  if (!who || !who.includes(sp)) return false;
  return showSub(rt, sp, text, false, true);
}
