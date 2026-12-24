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

// 12/23 12:10 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1153-2：最後の続きの段「堤の上で退く蒲生備中の手を崩せ」が百秒の刻で〔失〕・一戦が任務失敗）：
//   上の直しで堤の陰の鉄砲四挺は持ち場から動かず、刻が来た時の「残り四割以下」に必ず四人が残る。上田・樫井・道明寺と同じく、
//   刻を区切った続きの段は刻が来たら残りが退いて済みとする（本人の落ち度でない〔失〕を出さない・数と強さは同じ）。?k1223tw=0 で前
if (spec && !OFF && !(typeof location !== 'undefined' && /[?&]k1223tw=0\b/.test(location.search))) spec.timeoutWin = true;

// 12/23 23:25 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 2316 が609秒に倒れた＝続きの段「頼母の旗を持ち帰る宇喜多の組を討て」の「旗の脇の鉄砲」三挺が
//   hunt で本人を追い、十七〜二十四m から十七秒で三発・計85）：堤の陰の鉄砲と同じく、鉄砲は旗の脇の持ち場から撃ち（hunt 無し）、侍だけが本人へ来る（数・強さは同じ）。?k1223hg=0 で前
if (spec && !OFF && !spec._k1223hg && !(typeof location !== 'undefined' && /[?&]k1223hg=0\b/.test(location.search))) {
  spec._k1223hg = true;
  for (const r of spec.rows) {
    const foes = r.fight?.foes;
    const i = foes ? foes.findIndex((f) => f.name === '旗の脇の鉄砲' && f.hunt) : -1;
    if (i < 0) continue;
    const f = foes[i];
    const guns = f.list.filter((x) => x.type === 'gun'), foot = f.list.filter((x) => x.type !== 'gun');
    if (!guns.length || !foot.length) continue;
    const { hunt, ...rest } = f;
    foes.splice(i, 1, { ...rest, list: guns }, { ...rest, name: '鉄砲の脇の侍', list: foot, hunt: true });
    spec.en.push(['鉄砲の脇の侍', 'Samurai guarding the guns']);
  }
}
