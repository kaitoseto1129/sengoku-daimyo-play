// ======================================================================
// 天王寺の戦い　勝った後の余韻（最後の三十秒。b_tennoji.js の win から入れる）
// 史実：城戸口まで追い、二千七百余を討った。信長は足の傷のまま砦の周りに十の付城を築かせ、石山を囲み直す（公記巻九）。
// 遊び：勝鬨・閉まる木戸・遠い石山の鐘・信長と光秀の短い言葉で締め、三十秒で戦後の札へ進む。
// ======================================================================
import { sfx } from '../audio.js';

export const YOIN_SEC = 30;
const K1212YO_OFF = typeof location !== 'undefined' && /[?&]k1212yo=0(&|$)/.test(location.search);

export function install(rt) {
  const F = rt.flags, lord = !!rt.G.lord;
  const at = () => rt.player.u.pos;
  // 鬨は音で残し、短い締めの台詞を待ち列へ重ねない。
  rt.after(2.5, () => { rt.army.play?.('toki', { x: at().x, z: at().z }, 1.3); sfx('toki', 0.9); });
  rt.after(7, () => {
    F.kidoGate?.userData.closeGate();
    rt.say('本願寺の番兵', '木戸を閉めよ！', 1);
  });
  rt.after(.1, () => rt.say(lord ? '佐久間信盛' : '織田信長', lord ? '殿、御足の傷を。砦は救われました。' : '足の傷など、これしき。付城を十、築かせよ。', 3));
  rt.after(5, () => sfx('kane', 0.35));
  rt.after(3.5, () => rt.say('明智光秀', '砦は救われた。原田殿も浮かばれよう。', 3));
  rt.after(7.5, () => sfx('horagai', 0.5));
  // 11/17 K355（漫画の手がかり：信長の忍び14巻・戦国一統記3巻）：囲まれてから休まず守った光秀は、勝った後に疲れで倒れる。
  if (!lord) rt.after(11, () => rt.say('砦の足軽', '明智様が膝を突かれた！　囲まれてから一睡もしておられぬのじゃ', 3));
  // 12/12 18:30 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1806-3・541秒 段 end「行き先の印に着いても6秒なにも起きない」★★）：
  //   余韻の十一〜三十秒が台詞も音も無い間だった。遠い石山の鐘・手負いを運ぶ下知・二度目の鬨・付城の下知で間を埋める（台詞は八秒に一度より詰めない）。?k1212yo=0 で前
  if (!K1212YO_OFF) {
    const live = () => rt.player.u.alive;
    rt.after(15, () => { if (!live()) return; sfx('kane', 0.25); rt.say('組頭', '手負いを砦へ運べ！　討ち取った首は後で改める', 3); });
    rt.after(20, () => { if (!live()) return; rt.army.play?.('toki', { x: at().x, z: at().z + 6 }, 1.0); sfx('toki', 0.6); });
    rt.after(23.5, () => { if (!live()) return; rt.say(lord ? '佐久間信盛' : '組頭', lord ? '付城の縄張りは明日より始めまする。石山は逃しませぬ' : '殿は付城を十築けと仰せじゃ。石山を囲み直すぞ', 3); });
  }
  F.yoin = true;
  return null;
}
