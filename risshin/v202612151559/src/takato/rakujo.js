// ======================================================================
// 高遠城　落城の余韻（14〜15分・docs/oda15_plan_1108.md 30「盛信最期・落城・武田領崩壊」）
// 元の勝ち（win）の台詞の後、すぐ結果へ行かず、落城・傷ある者の手当て・信忠の入城・
// 「次は甲府、新府」の伏線を、合わせて二十秒余り見せる。
// 入れ方：b_takato.js で wrap(takato, K) を一度。def.win を包む。
// ======================================================================
import { k15Off, k15Afterglow } from '../oda15_kit.js';
import { sfx } from '../audio.js';
import { canWinTakato } from '../b_takato_siege.js';

export function wrap(def, K) {
  const win = def.win;
  def.win = function (r) {
    const F = r.flags;
    if (!k15Off(r) && !F.k15glow && canWinTakato(r)) {
      F.k15glow = true;
      // 余韻の後に締めを呼ぶため、逆寄せが始まる時は win の処理を抜けた後になる。
      // 終わりの段のままだと操作と敵の追跡が止まるので、実際に新手が始まった時に戻す。
      const finish = r.finish.bind(r);
      r.finish = (info, sec) => {
        const result = finish(info, sec);
        const j = r._k780j;
        if (j && !j.done && (j.wave || j.gap != null)) r.setPhase('assault');
        return result;
      };
      k15Afterglow(r, [
        // 落城の札は本体の勝利処理で出る。一秒後に同じ札を重ねない。
        [1, () => {}],
        [4, () => r.say('足軽', '傷ある者を集めよ。手当てを急げ', 3.5)],
        [4, () => {
          // 隊の中心や先に入った旗本ではなく、信忠本人の入城を確かめる。
          const lord = F.nobutada?.taishoU;
          if (lord?.alive && !lord.gone && !lord.dying && !lord.downed &&
              !lord.fleeing && !lord.woundOut && !lord.rearWound &&
              F.C.kuruwa.hon.test(lord.pos.x, lord.pos.z))
            r.say('使番', '中将様、搦手より本丸へ入られた', 4.5);
        }],
        [5, () => { sfx('kachidoki', 0.3); r.say('森長可', '皆、よう戦った。組の者を確かめよ', 3); }],
        [4, () => r.say('森長可', '仁科五郎、敵ながら見事であった。次は甲府じゃ。武田四郎は新府を捨てて逃げよう', 5)],
        [5.5, () => {}],
      ]);
    }
    return win.call(this, r);
  };
}
