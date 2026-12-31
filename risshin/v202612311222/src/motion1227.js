// 兵の挙動の根（立身 12/27・紙 docs/specs/motion_root_1227.md）：kaito「兵の見た目はいいんだけど、挙動が変じゃない？刀の構え方から攻撃の仕方・振り方・鉄砲の準備・兵の体の姿勢クネクネ。根本的ステップだとどう治るかな」
//   皆が通る一か所：兵の動きの表（得物×状態 → 土台の動き・録った動き・握り・姿勢の物差し）。?motion1227=1 の時だけ効く。数は prototype/tools/motion_probe.mjs が測る。
//   一回目（12/27）の根：土台の立ち・歩き・駆け（three.js の見本 Soldier.glb＝今の兵隊の Idle/Walk/Run）が、膝を曲げ腰を落とした構え（待つだけの兵で膝 37〜46 度・腰 80cm）。
//     斬る・突く・撃つの録りも後付けの直しも、全部この曲がった土台へ混ぜていた。土台の録りそのものを一度だけ立ち姿へ寄せる（k705_bushou.js tachiIdle＝12/16 に具足の武将だけ・既定切で作ってあった物を全員へ）。
export const M1227 = typeof location !== 'undefined' && /[?&]motion1227=1(&|$)/.test(location.search);
// 土台の姿勢（録りを休みの形へ寄せる割合。0＝録りのまま・1＝休みの形＝膝を伸ばした直立）。毎コマの直しではなく、録り（AnimationClip）を初めに一度だけ直す（重さは増えない）
//   idle＝待つ：膝 八割五分・腿と足首と背 七割・腰の高さ 八割五分（12/16 の具足の武将と同じ数）。walk＝歩く・駆ける：脚の振りは残し、背の前傾と腰の落ちだけ戻す
export const POSTURE = { backMax: 12, backTurn: 0.9, idle: { Leg: 0.85, UpLeg: 0.7, Foot: 0.7, Spine: 0.7, Hips: 0.85 }, walk: { Spine: 0.5, Hips: 0.35 } };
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
// 土台へ混ぜる録り（歩きの係 walk_mocap_1227.md・座りの係 sit_mocap_1227.md と一つの表。数の本物は各係の旗の陰＝humans_mocap.js WALK_LEGS・sit1227.js。旗を既定にする時にここから読む形へ寄せる）
export const BASE = { walk: { flag: 'walk1227', rec: 'walkHold', legs: 0.75 }, sit: { flag: 'sit1227', rec: 'mocap_sit' } };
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


// 二回目（12/28）の根＝後付けの直しの重なり（背を _right で回す所が humans_motion.js 43・humans_animate.js 17・humans_combat.js ほか）：土台の前かがみが消えた分、溜め・踏み込み・構えの「上体を引く」が足し合わさって後ろ反り 20 度超が槍の構え 18%・突く 23% に出た。
//   一つずつ数を合わせ直さず、皆が通る一か所（体の直しが全部済んだ後・首と腕の IK の前）で、腰→首の線の後ろ反りを表の数（POSTURE.backMax 度）で止める「姿勢の関守」。
//   立って戦う徒歩の兵だけ（倒れ・よろけ・膝つき・座り・馬上・身をかわす間は当てない＝のけぞりは残す）。超えた分だけ背（Spine）を前へ戻す。超えない兵は何も書かない
const _mA = { x: 0, y: 0, z: 0 }, D2R = Math.PI / 180;
const M1227STAT = typeof location !== 'undefined' && /[?&]m1227stat=1(&|$)/.test(location.search);
// 三回目（12/28）束の一か所：?motion1227=1 一つで、同じ道具（motion_probe）の数で効きを確かめた旗を全部入れる。旗が係ごとに散って（m1227back・f92grip・f92hiza・f92nerai）、kaito が見る形と関所が量る形が揃わなかった。
//   四回目（12/28 T9・紙 docs/specs/t9_ugoki_1228.md）：歩き walk1227・刀の体の回し f92furi・倒れたら死ぬ f92shinu・隊と将 f93 も入れた（どれも main に旗の陰で入り、係ごとに数を取り終えた物）
//   入れない物：f92jiku（軸を返すと前へ屈みすぎ 0→44〜72・F92 の紙 f92_hone_1228.md）・f93row（前に自分の兵 0 人の秒が増える）・sit1227（座りの係）。一つだけ切る時は ?<旗>=0
export const BUNDLE = ['m1227back', 'f92grip', 'f92hiza', 'f92nerai', 'f92furi', 'f92shinu', 'walk1227', 'f93'];
// 皆の既定に出した旗（?<旗>=0 で前）。12/29 K1716：歩き walk1227（kaito 12/27「兵とか武将の歩き方どう思う」・紙 docs/specs/walk_mocap_1227.md の「既定へ」）
export const DEF1227 = ['walk1227'];
export function flag1227(name) {
  if (typeof location === 'undefined') return false;
  const q = location.search;
  if (new RegExp('[?&]' + name + '=1(&|$)').test(q)) return true;
  const off = new RegExp('[?&]' + name + '=0(&|$)').test(q);
  if (DEF1227.includes(name)) return !off;
  return M1227 && BUNDLE.includes(name) && !off;
}
// 12/30 Kaito 係：動きの束を軽く（差し替えた元の動きを外す・使わない元の待ちを止める）。?m1227kei=0 で前
export const M1227KEI = typeof location === 'undefined' || !/[?&]m1227kei=0(&|$)/.test(location.search);
export const M1227BACK = M1227 && flag1227('m1227back');   // 姿勢の関守
export function postureLimit(h, B, u, right, fwd, rot, vA, vB) {
  if (!B.Hips || !B.Neck || !B.Spine || globalThis.__m1227off) return;   // __m1227off＝撮る道具が同じ兵・同じコマで関守だけ切る（weapon_pose_run.mjs PAIR=1）
  B.Hips.getWorldPosition(vA); _mA.x = vA.x; _mA.y = vA.y; _mA.z = vA.z; B.Neck.getWorldPosition(vB);
  const dx = vB.x - _mA.x, dy = vB.y - _mA.y, dz = vB.z - _mA.z;
  const fw = dx * fwd.x + dz * fwd.z, back = Math.atan2(-fw, dy) - POSTURE.backMax * D2R;   // 後ろ反り（腰→首の線が真上から後ろへ倒れた角）
  if (back > 0.005) rot(B.Spine, vB.set(fwd.z, 0, -fwd.x), Math.min(POSTURE.backTurn, back));   // 軸は向きから作る本当の右（＋で前へ起こす）。K697 の体は根元が鏡で _right が左を指す（12/28 F92 ?f92jiku=1 がその軸を返す）ので、_right に頼らない
  // 数（?m1227stat=1 の時だけ）：同じ兵・同じコマの、関守の前の後ろ反りと後の後ろ反り（度）を動きごとに貯める。tools/motion_probe.mjs が m1227 として出す
  if (M1227STAT) {
    const S = globalThis.__m1227stat || (globalThis.__m1227stat = {}), k = (u.swing ? (u.swing.t < u.swing.dur ? '振る・突く' : '振った後') : u.atk ? '溜め' : '他') + '|' + (u.wpnKind || u.lookWeapon || '');
    const r = S[k] || (S[k] = { n: 0, hit: 0, mae20: 0, ato20: 0, maeMax: 0, atoMax: 0 }), b0 = (back + POSTURE.backMax * D2R) / D2R;
    B.Hips.getWorldPosition(vA); const ax = vA.x, ay = vA.y, az = vA.z; B.Neck.getWorldPosition(vB);
    const b1 = Math.atan2(-((vB.x - ax) * fwd.x + (vB.z - az) * fwd.z), vB.y - ay) / D2R;
    r.n++; if (back > 0.005) r.hit++; if (b0 > 20) r.mae20++; if (b1 > 20) r.ato20++; if (b0 > r.maeMax) r.maeMax = Math.round(b0 * 10) / 10; if (b1 > r.atoMax) r.atoMax = Math.round(b1 * 10) / 10;
  }   // _right の正＝前へ起こす向き（attackBody の踏み込みと同じ）
}
