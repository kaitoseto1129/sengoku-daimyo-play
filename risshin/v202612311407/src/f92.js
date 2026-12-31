// 12/28 クラウド F92：倒れたら死ぬ（kaito 12/27「怪我人を運ぶやつやめよう。怪我人じゃなくて普通に死ぬことにする」・連絡帳 12/27 23:50）。
//   ?f92shinu=1（既定は切）の時、名の無い兵の深手（這う・肩を貸される・担がれて去る＝army_combat.js の woundAid の入口）と、戦の後に負傷者を運ぶ組（battle_aftermath.js aftermathCarry）を立てない。
//   名のある将の手傷で退く筋書き（generalWounded・mustLive）は触らない。seekAid／moveAid／finishAid の中身は残す（旗で通ってから消す）
import { flag1227 } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む
export const F92SHINU = flag1227('f92shinu');
