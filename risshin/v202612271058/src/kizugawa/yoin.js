// ======================================================================
// 第二次木津川口 終幕の余韻（約30秒）：戦いが止んだ後、すぐ結果へ行かない。
// 構成：docs/oda15_plan_1108.md 共通5（旗が落ちる・敵が逃げる・勝鬨・武将の会話）。
// 退く毛利の船団・燃えて傾く大将船・九鬼の勝鬨・次の戦（三木）への伏線。本人は甲板を歩ける。
// ======================================================================
import { sfx } from '../audio.js';

export const YOIN_LEN = 30;
const K1219KZY = !/[?&]k1219kzy=0(&|$)/.test(globalThis.location?.search || '');
// 余韻の間、本人を狙う毛利方を退かせる（崩れて舟へ戻る）。半秒に一度だけ見る。
function calmDeck(rt, S) {
  if (rt.t < (S.calmAt || 0)) return;
  S.calmAt = rt.t + 0.5;
  const me = rt.player.u;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.isStruct || o.fleeing) continue;
    if (o.target !== me && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 6) continue;
    o.fleeing = true; o.fleeT = rt.army.time ?? rt.t; o.target = null; o.atk = null; o.swing = null; o.bind = null; o.charging = false;
  }
}

export function start(rt, ctx) {
  const F = rt.flags;
  if (F.kzYoin) return;
  const S = (F.kzYoin = { t0: rt.t, done: false });
  rt.setPhase('yoin'); rt.objProgress('main', '');
  rt.objDone('main');
  rt.obj('main', '甲板で、退く毛利の船団を見張れ', 'main');
  for (const groups of [F.boarders, F.small]) for (const q of groups || []) if (q && !q.routed) { q.noRout = false; q.morale = 0; }
  for (let i = 0; i < 3; i++) { rt.uninteract('g' + i); rt.unmark('g' + i); }
  rt.say('物見', '毛利の船が木津浦へ退いていく！', 3.5);
  // 12/19 12:20 UTC クラウド 木津川口の持ち主（act bot --mobile 1214 の一本：余韻の 748〜760秒、甲板に残った舟の毛利勢の足軽に囲まれ命 29→0 で倒れ〔失〕＝勝った後の余韻で負けた）：
  //   余韻の間は本人の命の下限を三割に（戦は済んでいる）。甲板で本人を狙い続ける敵は tick で退かせる。?k1219kzy=0 で前
  if (K1219KZY) { S.floor0 = rt.player.u.hpFloor || 0; rt.player.u.hpFloor = Math.max(S.floor0, 0.3); calmDeck(rt, S); }
  // 敗北の締めに入ってから結果が出るまでの間も、勝鬨と勝利の声を止める。
  const on = () => rt.flags === F && rt.player.u.alive && !rt.over && !F.ending && F.kzYoin === S && !S.done;
  rt.after(5, () => { if (on()) rt.army.playFar('sig_nobiki', { x: -120, z: 160 }, 0.8); });
  rt.after(9, () => {
    if (!on()) return;
    rt.say('九鬼嘉隆', '勝鬨じゃ！　えい、えい！', 2.5);
    sfx('toki', 0.8);
    rt.after(2.6, () => { if (on()) rt.army.play('eiei', rt.player.u.pos, 1); });
  });
  rt.after(16, () => { if (on()) rt.say('水夫', '敵も離れたな。やっと一息つけるわ', 3); });
  rt.after(22, () => { if (on()) rt.say('九鬼嘉隆', '使いを出せ。敵を退けたと上様へ知らせよ', 4); });
  // 11/17 K355（漫画の手がかり：戦国 天正記10巻 読み1・信長の忍び17巻）：岸で見物していた者たちが、九鬼の大船の働きを口々に褒めた（公記）。
  rt.after(27, () => { if (on()) rt.say('水夫', '堺の見物衆も、驚いたろうな', 3); });
}

// 11/17 クラウド：余韻で舟ごと沖へ出た兵が場の端（500）を越えていた（act bot (36,501)）。端の内へ留める。
// 11/21 クラウド持ち主：大将船の段（587秒）にも、崩れて海へ逃げた毛利の侍と足軽が北の端 (11〜18,501) を越えた（act bot 二本とも）。
//   余韻の間だけでなく、戦の間ずっと端の内へ留める（b_kizugawa.js の毎コマから呼ぶ）。
export function clampField(rt) {
  const lim = (rt.world?.def?.moveLim || 500) - 1;
  for (const u of rt.army.units) {
    if (!u.alive) continue;
    if (Math.abs(u.pos.x) > lim) u.pos.x = Math.sign(u.pos.x) * lim;
    if (Math.abs(u.pos.z) > lim) u.pos.z = Math.sign(u.pos.z) * lim;
  }
}

export function tick(rt) {
  const S = rt.flags.kzYoin;
  if (!S || S.done) return false;
  if (K1219KZY && rt.player.u.alive) calmDeck(rt, S);
  if (rt.t - S.t0 >= YOIN_LEN) { S.done = true; return true; }
  return false;
}
