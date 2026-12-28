// 兵の挙動の根（立身 12/27・紙 docs/specs/motion_root_1227.md）：kaito「兵の見た目はいいんだけど、挙動が変じゃない？刀の構え方から攻撃の仕方・振り方・鉄砲の準備・兵の体の姿勢クネクネ。根本的ステップだとどう治るかな」
//   皆が通る一か所：兵の動きの表（得物×状態 → 土台の動き・録った動き・握り・姿勢の物差し）。?motion1227=1 の時だけ効く。数は prototype/tools/motion_probe.mjs が測る。
//   一回目（12/27）の根：土台の立ち・歩き・駆け（three.js の見本 Soldier.glb＝今の兵隊の Idle/Walk/Run）が、膝を曲げ腰を落とした構え（待つだけの兵で膝 37〜46 度・腰 80cm）。
//     斬る・突く・撃つの録りも後付けの直しも、全部この曲がった土台へ混ぜていた。土台の録りそのものを一度だけ立ち姿へ寄せる（k705_bushou.js tachiIdle＝12/16 に具足の武将だけ・既定切で作ってあった物を全員へ）。
export const M1227 = typeof location !== 'undefined' && /[?&]motion1227=1(&|$)/.test(location.search);
// 土台の姿勢（録りを休みの形へ寄せる割合。0＝録りのまま・1＝休みの形＝膝を伸ばした直立）。毎コマの直しではなく、録り（AnimationClip）を初めに一度だけ直す（重さは増えない）
//   idle＝待つ：膝 八割五分・腿と足首と背 七割・腰の高さ 八割五分（12/16 の具足の武将と同じ数）。walk＝歩く・駆ける：脚の振りは残し、背の前傾と腰の落ちだけ戻す
export const POSTURE = { idle: { Leg: 0.85, UpLeg: 0.7, Foot: 0.7, Spine: 0.7, Hips: 0.85 }, walk: { Spine: 0.5, Hips: 0.35 } };
// 動きの表：得物 → 構え・両手が得物を握っている録りの名（humans_mocap.js の名の頭）・物差し
//   kamae＝相手と向き合う構え（刀は全員 中段＝切先を相手の喉へ。前は四人に一人が八相・一人が上段で、柄を顔の横・頭の上に立てたまま待っていた）
//   rec＝その得物の録り（刀＝Rapa Motion 302 Feudal: Katana・槍＝JTW ARPG Spear・鉄砲＝Black Powder。どれも kaito が買った物）
//   lim＝物差し（prototype/tools/motion_count.mjs・motion_probe.mjs が数える）：後ろ反り 20 度・握りのずれ 5cm・得物と相手の角（度）・待つ兵の膝（度）
export const MOTION = {
  sword: { kamae: 'chudan', rec: /^(cut|block|idleK)/, lim: { back: 20, grip: 5, aim: 60, knee: 25 } },
  spear: { rec: /^(thrust|slamS|sweepS|blkS|idleS)/, lim: { back: 20, grip: 5, aim: 35, knee: 25 } },
  gun: { rec: /^(gun|idleG)/, lim: { back: 20, grip: 5, aim: 15, knee: 25 } },
  bow: { rec: /^(bow|idleBow)/, lim: { back: 20, grip: 5, knee: 25 } },
};
// 膝つき・座り・身をかがめる形（鉄砲の膝台・陣の片膝・正座と胡坐・崩れて膝をつく・身をかわす）は、曲がった土台の上で数を合わせてある（K393・K1381）。
//   その間は元の土台へ戻す割合（0〜1）。humans_animate.js が土台の重みを置く一か所で、立ち姿の録りと元の録りへ分ける
export function lowPosture(h, u) {
  const I = u.idl, j = u.jinchu;
  // 鉄砲の録り（Black Powder の構えて撃つ）は膝を落とした撃ち方が混ざる。半分の重みで立ち姿と混ぜると膝が地に着かず宙で屈む（12/27 上田で撮った）ので、録りが効く間は元の土台と混ぜる
  const M = h.mc, gunRec = M && M.one && MOTION.gun.rec.test(M.one) && (u.wpnKind || u.lookWeapon) === 'gun' ? Math.min(1, (M.ka || 0) * 2.5) : 0;
  const k = Math.max(I ? I.sit || 0 : 0, h.kneelK || 0, h.dodgeK || 0, j && !j.standing && (j.seiza || j.agura) ? 1 : 0, u._crouch && u.perch ? 1 : 0, gunRec);
  return k < 0 ? 0 : k > 1 ? 1 : k;
}
// 土台を立ち姿へ寄せる人：K697 の体の徒歩の兵（本人は 9/29 の動きのまま）
export function tachiAll(h) { return M1227 && !!h.k697 && !(h.u && h.u.isPlayer); }

