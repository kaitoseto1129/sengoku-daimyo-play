// ======================================================================
// 森部 14〜15分：余韻（勝ち戦の後すぐ結果へ行かない）
//   両将が討たれ、斎藤勢は墨俣へ退いた。雨が細る中で勝鬨を三度。首実検は薬師堂の前（本体）。
//   組頭が「墨俣に砦を築けば美濃は取れる」と次の戦（墨俣）を匂わせる。二十秒余りは本人が動ける。その後に本体の finish。
// ======================================================================
import { sfx } from '../audio.js';
import { SHIME } from '../shime_1231.js';
// 12/10 クラウドせ（renraku 12/09 kaito「森部も詳細に」docs/direction/moribe.md 8章「締め（首実検）」）：
//   勝鬨の後、薬師堂の前の首実検を声で。津島の三人が討った首の名を言って差し出し【史：公記】、前田又左衛門が足立六兵衛の首を
//   差し出し、信長が「赦す」の一言・源八「又左衛門殿、御赦免じゃ」【史：此度前田又左衛門御赦免也】。討たれていない首は名乗らない。
//   ?k_kubijikken=0 で前の十五秒の余韻。
const KJ = !/[?&]k_kubijikken=0/.test(globalThis.location?.search || '');
// 12/31 iMac JPjoy（K1832 ④「前の戦から話がつながる」）：締めの台詞は字幕の決まり（K782）で十五本中三本しか出ず、次の墨俣へつなぐ一言も首の名乗りも画面に出ない。
//   ?k1231shime=1（既定切）で締めの台詞だけ字幕に通し（f91_sub.js）、前の台詞を途中で消さない間に並べ直す。戦の長さ（END 38 秒）は同じ
const dead = (rt, name) => { let seen = false; for (const u of rt.army.units || []) if (u.name === name) { seen = true; if (u.alive && !u.dying) return false; } return seen; };

export function start(rt, def, C, then) {
  const F = rt.flags, v = F.m15 || (F.m15 = {});
  if (v.yoinT) return;
  v.yoinT = rt.t;
  // 共通の目標完了処理を待たせ、首実検と勝鬨の余韻が済んでから締める。
  const END = KJ ? 38 : 15;
  if (!rt.over) rt._closing = { at: rt.t + END + 1, info: { scriptedEnd: true }, delay: 1 };
  // 決着後も予約の時計は進む。退場・再開した戦へ古い声や締めを持ち越さない。
  const after = (t, fn) => rt.after(t, () => {
    if (!rt.over && !rt.ended && rt.flags === F && F.m15 === v && F.ending) fn();
  });
  // 本体の仲間の話と首実検の下知（九・五秒から五秒間）を最後まで見せ、掛け声と応答も重ねない。
  const toki = (t, s) => after(t, () => { rt.army.playFar?.('toki', rt.player.u.pos, 1.4); sfx('taiko', 1); rt.say('組頭 源八（げんぱち）', s, 1.3); });
  // 11/13 K090（kaito「全部果たしたらその場で締め場面→数秒で勝利」）：三十一秒の余韻を十五秒へ縮めた。勝鬨は二度。
  toki(1.2, 'えい、えい！');
  after(2.6, () => rt.say('織田の兵', 'おう！', 1.3));
  toki(6, 'えい、えい！');
  after(7.4, () => rt.say('織田の兵', 'おおう！', 1.6));
  after(SHIME ? 10.8 : 10, () => rt.say('足軽', '墨俣の砦を取れば、美濃への道が開くぞ', 4));
  if (KJ) kubiJikken(rt, F, after);
  after(END, () => { if (!rt.over) { rt._closing = null; then(); } });
}

function kubiJikken(rt, F, after) {
  // 名乗る首は、その時に討たれていた将だけ（並びは公記の通り）。
  const heads = [['服部平左衛門', '長井甲斐守'], ['恒河久蔵', '日比野下野守'], ['河村久五郎', '神戸将監']].filter(([, h]) => dead(rt, h));
  const adachi = dead(rt, '足立六兵衛') && (F.toshiieAdachiConfirmed || F.toshiieAdachi);
  let t = 14.6;
  after(t, () => { rt.world.setRainTarget?.(0.12); rt.say('使番', '首実検じゃ。名乗り、首を見せよ', 3.4); });
  t += 3.6;
  for (const [who, head] of heads) {
    after(t, () => rt.say(who, `津島の${who}。${head}の首でござる`, 2.8));
    t += SHIME ? 3.4 : 3;
  }
  if (adachi) {
    after(t, () => rt.say('前田又左衛門', '足立六兵衛の首でござる', 3.2));
    t += 3.4;
    after(t, () => rt.say('使番', '殿の仰せじゃ。「又左衛門、赦す」', 2.8));
    t += 3;
    after(t, () => rt.say('組頭 源八（げんぱち）', '又左衛門殿、また共に戦えますな', 3));
  } else {
    after(t, () => rt.say('組頭 源八（げんぱち）', '殿の仰せじゃ。墨俣へ物見を出せ', 3));
  }
}
