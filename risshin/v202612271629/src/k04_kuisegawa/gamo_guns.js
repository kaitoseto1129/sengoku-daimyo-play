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

// 12/25 16:10 UTC クラウド 杭瀬川の持ち主（K1497 kaito 12/25「達成の印が頻繁に出ると簡単すぎる・易しい段を続けない」）：歴史好き bot --mobile 1553 で
//   ⑤の後の続きの段が〔済〕を九度（浅瀬の殿 十七秒・頼母の旗 二十四秒・福原の物見 二十八秒で済）。山中・佐和山と同じく、続く二段ずつを一つに束ねる：
//   浅瀬の殿＋頼母の旗（どちらも杭瀬川の浅瀬の宇喜多の手）・大垣の物見＋蒲生備中の殿（どちらも大垣の堤の手）。後の段の組は先の組を崩した時か
//   四十秒目に来る（whenClear・二組に同時に囲ませない）。敵の数と強さは同じ・刻限は二つ分の百四十秒。印は九→七。?k1225kq=0 で前
const KQ_OFF = typeof location !== 'undefined' && /[?&]k1225kq=0\b/.test(location.search);
if (spec && !KQ_OFF && !spec._k1225kq) {
  spec._k1225kq = true;
  const merge = (ta, tb, obj, objEn, sayB, sayBEn) => {
    const ia = spec.rows.findIndex((r) => r.fight?.title === ta), ib = spec.rows.findIndex((r) => r.fight?.title === tb);
    if (ia < 0 || ib !== ia + 2 || !spec.rows[ia + 1]?.rest) return;
    const a = spec.rows[ia].fight, b = spec.rows[ib].fight, T0 = 40;
    a.obj = obj; a.limit = a.max = 140;
    a.later = [...(a.later || []), { t: T0, say: [sayB[0], sayB[1]], whenClear: true, foes: b.foes },
      ...(b.later || []).map((w) => ({ ...w, t: T0 + w.t }))];
    spec.rows.splice(ia + 1, 2);
    spec.en.push([obj, objEn], [sayB[1], sayBEn]);
  };
  merge('浅瀬の殿', '頼母の旗', '浅瀬の殿を討ち、頼母の旗を取り返せ', "Cut down the rearguard in the shallows and take back Tanomo's banner",
    ['中村の侍', '頼母殿の旗を持った宇喜多の組が、浅瀬を渡って来るぞ！'], "The Ukita squad with Lord Tanomo's banner is crossing the shallows!");
  merge('大垣の物見', '蒲生備中の殿', '大垣の物見を払い、堤の蒲生備中の殿を崩せ', "Drive off the Ogaki scouts and break Gamo Bitchu's rearguard on the embankment",
    ['有馬豊氏', '堤の上の蒲生備中が、物見を拾いに降りて来たぞ！'], 'Gamo Bitchu is coming down off the embankment to pick up the scouts!');
  // 12/26 13:20 UTC 同じ持ち主（K1497・歴史好き bot --mobile 1249 で⑤の後の〔済〕がまだ六つ）：陣の前の追手＋島左近の押し（どちらも陣の柵の前へ追って来た西軍の手・史実でも左近と明石は一緒に赤坂まで追った）を一つに。
  //   左近の旗本を本人の四十m 先へ出す見張り（sakon_follow.js）は題 '島左近の押し' で見るので、一つにした段の題をその名にする。数と強さは同じ・印は六→五。?k1226kq=0 で前
  if (!/[?&]k1226kq=0\b/.test(globalThis.location?.search || '')) {
    const n0 = spec.rows.length;
    merge('陣の前の追手', '島左近の押し', '陣の前の明石の手を払い、押して来る島左近の旗本を押し返せ', "Drive off Akashi's men at the camp and push back Shima Sakon's guards",
      ['有馬の侍', '島左近の旗が川を越えて来たぞ！　押し返せ！'], "Shima Sakon's banners have crossed the river! Push them back!");
    if (spec.rows.length < n0) { const r = spec.rows.find((x) => x.fight?.title === '陣の前の追手'); if (r) r.fight.title = '島左近の押し'; }
  }
  // 12/26 14:00 UTC 同じ持ち主（K1497・歴史好き bot --mobile 1346 で⑤の後の〔済〕がまだ五つ＝陣の前＋左近 362秒・大垣へ引く殿 402秒・浅瀬＋頼母 465秒・侍大将と赤坂 622秒）：
  //   大垣へ引く殿＋浅瀬の殿（どちらも杭瀬川の岸で踏みとどまる明石・宇喜多の殿）も一つに。浅瀬の組は明石の殿を崩した時か四十秒目、頼母の旗の組はその後に来る。
  //   三組分なので刻限は百八十秒（刻が来たら残りは退いて済み＝timeoutWin）。数と強さは同じ・印は五→四。?k1226tk=0 で前
  if (!/[?&]k1226tk=0\b/.test(globalThis.location?.search || '')) {
    const n0 = spec.rows.length;
    merge('大垣へ引く殿', '浅瀬の殿', '明石の殿を追い散らし、浅瀬の殿を討って頼母の旗を取り返せ', "Scatter Akashi's rearguard, cut down the shallows rearguard, and take back Tanomo's banner",
      ['井伊直政', '川の向こうから宇喜多の殿がまた出て来た。浅瀬で受けよ'], 'The Ukita rearguard is out across the river again. Meet them in the shallows.');
    if (spec.rows.length < n0) { const r = spec.rows.find((x) => x.fight?.title === '大垣へ引く殿'); if (r) r.fight.limit = r.fight.max = 180; }
  }
}
