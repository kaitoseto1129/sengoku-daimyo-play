// 12/23 クラウド 杭瀬川の持ち主（K582 act bot --mobile 0714 が 805秒に倒れた＝続きの段「蒲生備中の殿」の十秒後に来る「堤の陰の鉄砲」四挺が hunt で七〜十五m まで寄り、九秒で四発・85）：
//   木津川口の櫓と同じく、鉄砲は堤の陰の持ち場から撃ち（hunt 無し）、前の槍組（侍1・足軽3）だけが本人へ来る（数・強さは同じ）。台詞「間を詰めよ」のとおり、鉄砲へは本人が寄る。
//   07:40 の枝は共通の tokugawa_more2.js を直したため重さの帳が八戦を測る「共通」になり入らなかった→ sakon_follow.js と同じく杭瀬川の物としてここから MORE の杭瀬川の行を直す。?k1223gn=0 で前
import { MORE } from '../tokugawa_more.js';

const OFF = typeof location !== 'undefined' && /[?&]k1223gn=0\b/.test(location.search);
const spec = MORE.k04_kuisegawa;
if (spec && !OFF && !spec._k1223gn) {
  spec._k1223gn = true;
  for (const r of spec.rows) {
    for (const l of r.fight?.later || []) {
      const i = l.foes.findIndex((f) => f.name === '堤の陰の鉄砲' && f.hunt);
      if (i < 0) continue;
      const f = l.foes[i];
      const guns = f.list.filter((x) => x.type === 'gun'), foot = f.list.filter((x) => x.type !== 'gun');
      if (!guns.length || !foot.length) continue;
      const { hunt, ...rest } = f;
      l.foes.splice(i, 1, { ...rest, list: guns }, { ...rest, name: '鉄砲の前の槍組', list: foot, hunt: true });
      spec.en.push(['鉄砲の前の槍組', 'Spearmen screening the guns']);
    }
  }
}
