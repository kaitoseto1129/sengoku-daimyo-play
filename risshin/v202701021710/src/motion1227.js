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
  sword: { kamae: 'chudan', rec: /^(cut|block|idleK)/, recK: 0.6, recKamae: 0.92, lim: { back: 20, grip: 5, aim: 60, knee: 25 } },
  spear: { rec: /^(thrust|slamS|sweepS|blkS|idleS)/, recK: 0.6, lim: { back: 20, grip: 5, aim: 35, knee: 25 } },
  gun: { rec: /^(gun|idleG)/, recK: 0.5, lim: { back: 20, grip: 5, aim: 15, knee: 25 } },
  bow: { rec: /^(bow|idleBow)/, recK: 0.5, lim: { back: 20, grip: 5, knee: 25 } },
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
export const M1227STAT = typeof location !== 'undefined' && /[?&]m1227stat=1(&|$)/.test(location.search);
// 三回目（12/28）束の一か所：?motion1227=1 一つで、同じ道具（motion_probe）の数で効きを確かめた旗を全部入れる。旗が係ごとに散って（m1227back・f92grip・f92hiza・f92nerai）、kaito が見る形と関所が量る形が揃わなかった。
//   四回目（12/28 T9・紙 docs/specs/t9_ugoki_1228.md）：歩き walk1227・刀の体の回し f92furi・倒れたら死ぬ f92shinu・隊と将 f93 も入れた（どれも main に旗の陰で入り、係ごとに数を取り終えた物）
//   入れない物：f92jiku（軸を返すと前へ屈みすぎ 0→44〜72・F92 の紙 f92_hone_1228.md）・f93row（前に自分の兵 0 人の秒が増える）・sit1227（座りの係）。一つだけ切る時は ?<旗>=0
export const BUNDLE = ['m1227back', 'f92grip', 'f92hiza', 'f92nerai', 'f92furi', 'f92shinu', 'walk1227', 'f93', 'gunkome'];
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
// 12/30 kamae：?kamae1230=1 は刀の録りを主に混ぜる（recKamae）ので、録りの振りの後ろ反り（桶狭間 斬る 11 人中 6 人が 20 度超）を関守で止める。?m1227back=0 で切
export const M1227BACK = (M1227 || (typeof location !== 'undefined' && /[?&]kamae1230=1(&|$)/.test(location.search))) && !(typeof location !== 'undefined' && /[?&]m1227back=0(&|$)/.test(location.search)) && (!M1227 || flag1227('m1227back'));   // 姿勢の関守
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

// 四回目（12/28）：両手で持つ間の表（得物×状態）。握りの一か所（humans_animate.js f92Grip）と物差し（tools/motion_probe.mjs・motion_count.mjs）が同じここを読む。
//   鉄砲は狙う・火蓋を切る・放つ・火皿を覆う間だけ両手（担いで歩く・立って待つ・弾込めは右手で持ち、左手は空いていてよい＝担え筒）。前は物差しだけが「歩く・走る・待つ鉄砲も両手」と数え、
//   上田の束で左手 34/34 が ✕ になっていた（右手は 0/50）。刀は片手持ちの者を除き、振る・溜め・受け・相手が 4.5m 内。槍は振る・溜め・相手が 4.5m 内
// 五回目（12/28）：添える手（左手）が柄へ届いたか・届かなかった訳を数える（?m1227stat=1 の時だけ。tools/motion_probe.mjs が grip2 として出す）
export function gripStat(k, u, fw, lt) { if (M1227STAT) { const S = globalThis.__m1227grip || (globalThis.__m1227grip = {}); if (u) k += (u.atk ? ' 溜め' : u.swing ? ' 振り' : '') + ((u.atk || u.swing) && u._spWhy ? u._spWhy : '') + ((u.atk || u.swing) && fw !== undefined ? ' 前' + Math.round(fw * 10) * 10 + ' 横' + Math.round(lt * 10) * 10 : '');   /* 十一回目：片手の槍を、溜め・振りの間かどうかで分けて数える（量る時だけ） */ S[k] = (S[k] || 0) + 1; } }
const K4TE = flag1227('f92grip') && !(typeof location !== 'undefined' && /[?&]kyou4te=0(&|$)/.test(location.search));   // humans_animate.js KYOU4_TE と同じ旗
export function twoHands(w, u, near) {
  const gp = u.gunPh, sw = u.swing;
  // 1/02 八回目：main の握りの一か所（f92Grip）に後から足された間（12/28 T9＝止まって持つ控え筒 ready・12/30 kyou4＝止まった下げ筒 lower）もこの表へ。担ぎ（carry）は片手のまま
  return w === 'gun' ? !!(gp === 'aim' || gp === 'fire' || gp === 'kiri' || gp === 'cover' || K4TE && (gp === 'lower' || GUN_KOME && !globalThis.__m1227off && (gp === 'powder' || gp === 'ball' || gp === 'ram')) && (u.moving || 0) < 0.5 || gp === 'ready' && (u.moving || 0) < 0.3 || gp === undefined && u.atk && u.atk.ranged)
    : w === 'sword' ? u.look?.swordHand !== 'right' && !!(sw || u.atk || u.guard || u.guardFlash > 0 || near)
    : !!(sw || u.atk || near);
}
// 五回目（12/28）：物差しが数える兵＝画面に映っていて骨が動いている兵だけ。画面の外の兵は動きを省く（humans_runtime.js の h.poseHidden）ので骨は前のコマのまま止まり、得物（手の組）だけが兵と一緒に進む。
//   それを「握りのずれ」と数えていた（天王寺の束 75 秒：握り ✕ 30 件のうち 24 件が映っていない兵）。物差し（tools/motion_probe.mjs・motion_count.mjs）は皆ここを読む
// 八回目（1/02）：焼いた兵の印（u.vatOn）が立つ兵も数えない。束と骨の入れ替えの途中は、得物は束の絵の側にあり手の組は隠れている（crowd_vat.js setOn）。物差しは描かずに進めてから止めて数えるので、
//   その途中を「素手」と数えていた（天王寺 50 秒 13 件・130 秒 6 件が全部 vatOn。本当の時間で 73 コマ流すと 0 件）。f58_sao.js humShown・mocap_data.js と同じ見方
export function seen(h, u) { return !!h && !h.poseHidden && !(u && u.vatOn); }
// 六回目（12/28）：握りの点の表（得物の形の中の値・m）。弓は握り革（弓束）＝形の原点のすぐ前（units_model.js bowGeometry・yumi.js とも「握りが原点」）。
//   前は弓も槍と同じ「形の箱の一番長い線」へ掌を寄せていたので、掌は弦と弓の間の線の上ならどこでも（弓の先でも）0cm と数え、駆ける弓足軽は弓束でない所を持っていた。
//   握りの一か所（humans_animate.js f92Grip）と物差し（tools/motion_probe.mjs・motion_count.mjs・weapon_pose_shot.js）が同じここを読む。点の無い得物は今まで通り柄の線
export const GRIP_POINT = { bow: [0, 0.01, 0.02] };
// 九回目（1/02）：添える手が届く長さの表（左の肩の付け根から掌まで・m）。握りの一か所（f92Grip）は、得物の線のうち左の肩からこの長さの内に入る所だけを目当てにする（kyou4 の槍の 0.54m と同じ数）。
//   鉄砲の下げ筒（弾込めの初め）で、届かない所を目当てにして腕が伸び切ったまま宙を掴んでいた（天王寺 630 コマ中 587・要る長さは腕の 1.3〜1.5 倍）
export const REACH = 0.54;
// 十回目（1/02）：弾込めの間（下げ筒・火薬・玉・込め矢）の筒の置き所の表 [x, y, z, 上下]（右手の握りの点・体の外の座標。units.js GUN_POSE と同じ並び）。
//   前の形（GUN_POSE.lower＝右の腰の前 24cm に立てる）は左の肩から REACH の内に筒が入らず、下げ筒 447 コマ中 185 が片手のまま（九回目）。史実の弾込めは筒を体の前〜左前に立て、左手で筒を支えて右手で込める。
//   筒を体の真ん中の前へ寄せ、左の肩から届く所に立てる。読むのは army_anim.js の鉄砲の形の一か所だけ。?motion1227=1（束）か ?gunkome=1 の時だけ・本人には当てない・時計と当たりは変えない。?gunkome=0 で前
const _gkx = typeof location !== 'undefined' && /[?&]gkx=(-?[\d.]+)/.exec(location.search);   // 量る時だけ：?gkx=0.10 で筒の横の置き所を替える
const _GK = [_gkx ? +_gkx[1] : 0.04, 0.78, 0.32, -1.45];
export const GUN_KOME = flag1227('gunkome') ? { lower: _GK, powder: _GK, ball: _GK, ram: _GK } : null;
// 十二回目（1/02）：溜め・振りの間に柄を立てる槍（叩きの振り上げ・石突き・近すぎて穂先を上げた突き）の握りの置き所 { rx: これより立つ時（rad）, z: 右手の握りを体の前へ（m） }。
//   前は握りが体のすぐ前（z 0.03〜0.18）で、立った柄が右の脇に在り、握りの一か所（f92Grip）が「左手は胸を通る＝片手」と決めて左の腕を垂らしていた
//   （天王寺 100 秒：溜め・振りの槍 280 コマが全部 片手＝叩き 162・石突き 77・突き 40。両手へ進んだ 0）。待つ兵の「立てた槍は片手」（kyou4）はそのまま。
//   読むのは army_anim.js poseSpear の一か所だけ。?yaritate=1 の時だけ（束 BUNDLE にはまだ入れない＝数が立っていない）・本人と馬上には当てない・時計と当たりは変えない。?yaritate=0 で前。量る時だけ ?stz=0.38 で前への出しを替える
const _stz = typeof location !== 'undefined' && /[?&]stz=(-?[\d.]+)/.exec(location.search);
export const SPEAR_TATE = flag1227('yaritate') ? { rx: -0.65, z: _stz ? +_stz[1] : 0.30 } : null;
// 七回目（12/28）：得物の向きを数える間の表（得物×状態 → 相手との角の物差し・度。0＝その間は向きを数えない）。物差しの数は上の MOTION.lim.aim。
//   前は細かい物差し（tools/motion_probe.mjs）が「溜め・相手が 4.5m 内の構えは得物を問わず 60 度・狙うは火蓋を切る間も」、関所の物差し（motion_count.mjs）が「刀の構えだけ 60 度・槍は突く間だけ」と
//   別々の表を持っていた（四回目・五回目と同じ型）。鉄砲は狙う・放つ（筒先が相手）、槍は突く・突っ込む振りの間（穂先が相手・35 度）、刀と槍は相手が 4.5m 内で立って振らず・溜めず・受けずの構え（切先・穂先が相手・60 度）。
//   相手が遠い間の立て槍・振りかぶる溜め・火蓋を切る・叩く払う・歩く走るの間は、得物が相手を向かないのが正しい姿なので数えない。
//   関所の物差しは今まで「相手が 4.5m 内なのに槍を立てたままの兵」を数えていなかった（細かい物差しだけが数えていた）＝ここで関所にも入る
export const KAMAE_AIM = 60;   // 相手が 4.5m 内で立って構える間（刀の切先・槍の穂先）の物差し
export function aimLim(w, u, near) {
  const gp = u.gunPh, sw = u.swing, L = MOTION[w] && MOTION[w].lim.aim;
  if (!L) return 0;
  if (w === 'gun') return gp === 'aim' || gp === 'fire' ? L : 0;
  const kamae = near && !sw && !u.atk && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0) && !(u.hit && u.hit.t < u.hit.dur) && !((u.moving || 0) > 0.125);
  if (w === 'spear') return sw ? ((sw.kind === 'thrust' || sw.kind === 'charge') && sw.t <= sw.dur ? L : 0) : kamae && !(u._spearLane && u._spearLane.blocked) ? KAMAE_AIM : 0;   // 柄の道を味方が塞ぐ間（army_anim.js の _spearLane・F94）は槍を立てるのが正しい姿
  return kamae ? L : 0;
}
if (typeof globalThis !== 'undefined') globalThis.__m1227 = { twoHands, seen, GRIP_POINT, aimLim };   // 頁の中の物差し（import 出来ない一行の式）が同じ表を読む口
// 12/30 兵の動きの表（雲W が持ち主・紙 docs/specs/ugoki_hyou_1230.md）：どの兵・どの得物・徒歩か馬上か → どの録り（mocap.bin の名）を、どの時計と重みで当てるか。
//   動きを足す係（馬上の雲V・掴みと投げ・構えの雲W）は humans_mocap.js を書き換えず、ここへ一行足すだけにする。皆が通る一か所＝humans_mocap.js mocapStep の「一回きりの動き」の選び。
//   一行＝{ id, wpn:'sword'|'spear'|'gun'|'bow'|'*', ride:'foot'|'horse'|'*', clip:'録りの名', flag:'?旗の名'（無ければ常に入）, prio:'first'|'last',
//          when(u, h, w) → null（当てない）か { t: 録りの上の時刻 0〜1, k: 重み 0〜1 } }
//   prio 'first'（既定）＝今の作り（組討ち・よろけ・受け・斬る・弓・鉄砲・馬上の騎射）より先に見る。'last'＝今の作りが何も当てない時だけ。
//   毎コマ new しない（when は数を書いた一つの物を返してよい）・録りが読めていない行は飛ばす・旗は ?<flag>=1 で入（既定に出す時は DEF1227 へ名を足す）。
// 12/30 kamae（docs/specs/kamae_1230.md）：?kamae1230=1 で、刀の斬りは買った録り（Rapa 302 Feudal: Katana。腰を 64〜75cm へ落とす振りが多い）を主に混ぜる（MOTION.sword.recKamae）。
//   前は 0.6 で、残りの土台と作りの手の形が勝って振りかぶりで腰が伸び上がり（96cm）上体が反った。globalThis.__kamaeOff で一時に切れる（撮る道具が同じ兵で比べる）
export const KAMAE1230 = typeof location !== 'undefined' && /[?&]kamae1230=1(&|$)/.test(location.search);
export const recK = (w) => { const M = MOTION[w]; return M && M.recK != null ? (KAMAE1230 && !globalThis.__kamaeOff && M.recKamae != null ? M.recKamae : M.recK) : 0.6; };
// 1/02 T3（JP106 上位3「斬る・突く・構え」・紙 docs/specs/t3_kiru_tsuku_kamae_0102.md）：刀の振りの体の回る向きを、くじ引き（swing.side）でなく型の手の通り道で決める。
//   mawari＝型ごとの向き（-1＝右の肩を前へ＝左へ回る・+1＝右へ回る）。袈裟・横・突きは右から左へ、逆袈裟は左の腰から右上へ。
//   読むのは humans_combat.js atkPhase（腰と胸）・swordGrip（刃の傾き）・humans_mocap.js oneShot（録りの選び）の三か所だけ。本人の刀も同じ表（一人称の間と馬上は前のまま）。?t3kata=1 で入（globalThis.__t3off＝撮る道具が同じ回で比べる）
MOTION.sword.mawari = { kesa: -1, yoko: -1, tsuki: -1, gyaku: 1, kara: -0.25 };   // kara（本人の真っ向）は真っ直ぐ下ろすので回りはごく小さく
//   roku＝型ごとの録り（買った Rapa の斬り 20 本を骨で測って分けた。tools/t3_kata.mjs CLIPS=1：振りかぶり→当たりで胸が左へ 17〜90 度回り拳が下りる組＝袈裟・横・突き、右へ 60〜90 度回り拳が上がる組＝逆袈裟）。
//     前は side のくじで二つの並び（cut・cut2）から選び、並びの中でも両方の組が混ざっていたので、袈裟の手に斬り上げの体が当たっていた。回りの無い録り（cut8・cut10・cut2d・cut2i）と蹴り（cutK・cut2K）は型の兵では使わない
MOTION.sword.roku = { kesa: ['cut', 'cut3', 'cut4', 'cut11', 'cut2e', 'cut2g'], yoko: ['cut2', 'cut6', 'cut2f'], tsuki: ['cut2c', 'cut2f', 'cut2g'], gyaku: ['cut5', 'cut7', 'cut9', 'cut2b', 'cut2h'], kara: ['cut3', 'cut4'] };
const T3KATA = typeof location !== 'undefined' && /[?&]t3kata=1(&|$)/.test(location.search);   // 既定は切。関所の重さと iPhone 実機の数が出てから既定へ
// 本人の三太刀目（u.kata3）は袈裟の時計のまま形だけ横（army_anim.js swordKind と同じ）
export const t3Kind = (u, kind) => kind === 'kesa' && u.kata3 ? 'yoko' : kind;
export function t3Side(u, kind) { return T3KATA && !globalThis.__t3off && !(u.isPlayer && (u.fpk || 0) > 0.5) && !u.mounted && (u.wpnKind || u.lookWeapon) === 'sword' ? MOTION.sword.mawari[t3Kind(u, kind)] || 0 : 0; }
export const t3On = (u) => T3KATA && !globalThis.__t3off && !u.isPlayer && !u.mounted;
export const UGOKI = [];
export function ugokiRow(row) {
  if (!row || !row.id || !row.clip || typeof row.when !== 'function') throw new Error('ugokiRow：id・clip・when が要る');
  const i = UGOKI.findIndex((r) => r.id === row.id);
  const r = { wpn: '*', ride: '*', prio: 'first', ...row, on: !row.flag || flag1227(row.flag) };
  if (i >= 0) UGOKI[i] = r; else UGOKI.push(r);
  return r;
}
// humans_mocap.js が呼ぶ：表から当てる行を一つ選ぶ（clips＝MOCAP.clips。読めた録りだけ）。戻り値は { n, t, k } か null（今の作りへ）
const _uOut = { n: '', t: 0, k: 0 };
export function ugokiShot(u, h, w, mounted, prio, clips) {
  for (let i = 0; i < UGOKI.length; i++) {
    const r = UGOKI[i];
    if (!r.on || r.prio !== prio || !clips[r.clip]) continue;
    if (r.wpn !== '*' && r.wpn !== w) continue;
    if (r.ride !== '*' && (r.ride === 'horse') !== !!mounted) continue;
    const o = r.when(u, h, w);
    if (!o) continue;
    _uOut.n = r.clip; _uOut.t = o.t < 0 ? 0 : o.t > 1 ? 1 : o.t; _uOut.k = o.k < 0 ? 0 : o.k > 1 ? 1 : o.k;
    return _uOut;
  }
  return null;
}
