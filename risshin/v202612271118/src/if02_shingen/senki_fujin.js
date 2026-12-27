// 12/26 kaito（iPad で信玄上洛の紹介の布陣図を見て「これちゃんと布陣図通りに出して」）：紹介の地図（読み込みの布陣図 k1323_senki_data.js の u）の駒は六十六、
//   戦の表は二十ほどで場所も違った（馬場・内藤が南岸、図では東の山の手）。図の駒を、図の場所・向き（一番近い相手の駒へ）・厚み（★の本陣は三塊・名のある手は二塊・名の無い駒は一塊）で
//   表の行にする（prototype/tools/senki2fujin.py が絵の座標を、同じ将の合わせ点〔岐阜城の信長・渡しの木下・山の手の稲葉・諏訪法性の信玄〕から戦場へ写す。図との違いの訳は docs/fujin/if02_shingen.md）。
//   名のある駒は頭に将を立てる。この戦（b_if02_shingen.js）が読む時に表を差し替える（共通の fujin_layout.js は触らない）。?k1226sk=0 で前の表
import { FUJIN } from '../fujin_layout.js';
import { SENKI_ROWS } from './senki_rows.js';

const NUM = '一二三四五';
// fujin_layout.js の blk／blkF と同じ形の行
const blk = (key, name, side, x, z, nb, facing, flag, row, o = {}) => ({ key, name, side, x, z, w: 13 * nb, d: 12, count: 200 * nb, facing, flag, armor: side ? 0x2a2622 : 0x2e2a26, row, leaders: [],
  blocks: Array.from({ length: nb }, (_, i) => ({ name: `${name} ${NUM[i]}` })), ranks: 4, noEngage: true, ...o, _neHold: o.noEngage === true });
const blkF = (key, name, side, x, z, nb, facing, flag, row, o = {}) => blk(key, name, side, x, z, nb, facing, flag, row, { noEngage: false, ...o });

export function applySenkiFujin(id) {
  if (typeof location !== 'undefined' && /[?&]k1226sk=0(&|$)/.test(location.search)) return;
  const T = FUJIN[id], src = SENKI_ROWS[id]; if (!T || !src || T.__senki) return;
  const rows = src.map(([key, name, side, x, z, nb, f, flag, lead, eng]) => {
    // 立てる遠さの倍率：武田（川向こう）は 1.3 倍（携帯 百八十m・渡しの本人から南岸の武田が立つ）、織田は 0.5 倍（本人の周りの織田が上限を先に埋めない）。
    //   相手の駒が近い備（図で川を挟んで向き合う武田の先手）は寄せて戦う（前の表の s2T1 と同じ blkF）
    //   幟の林は名のある備だけ（名の無い一塊の駒まで立てると、重さの関所で三角 8万→28万・描く回数 42→75。パソコンは一つの備に十八本）
    const r = (eng ? blkF : blk)(key, name, side, x, z, nb, f, flag, '紹介の布陣図', { reachK: side === 1 ? 1.3 : 0.5, nobori: !!lead || nb >= 2 });
    if (lead) r.blocks = r.blocks.map((b) => ({ ...b, lead, leadOnce: true, onField: true }));
    return r;
  });
  // 上限（携帯 約百五十）を本人の周りの織田が先に埋め、川向こうの武田が一、二人しか立たなかった（12/26 描かずの数え 味156・敵0〜4）。敵の行を先に立てる（foeFirst・三方ヶ原と同じ）。兵の上限は変えない
  //   表の兵の総数は前の表と同じほどに（上限から四十を引く・tRoom −40）。重さの関所で一コマが前の 44ms→64ms（+47%）だったため。敵を先に立てるので、引いた分は織田の奥の備から減る
  FUJIN[id] = { ...T, rows, __wide: true, foeFirst: true, noboriAll: false, tRoom: -40, tRoomPC: -40, __senki: true };
}
applySenkiFujin('if02_shingen');
