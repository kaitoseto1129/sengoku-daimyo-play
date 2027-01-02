// ======================================================================
// 岩村城・水晶山　昼の段（0〜6分）「包囲の陣の見回り・城方の出撃」（docs/oda15_plan_1108.md 20）
//   ① 昼の水晶山の陣。本陣で信忠の下知を受け、柵ぞいの物見の台の下から岩村城を望む（囲んで五月・兵糧の尽きかけた城）。
//   ② 麓の搦手道に兵糧入れの小荷駄。組と駆け下りて護りを崩す（長い囲みは兵糧を断つ戦）。
//      城方が打って出て、柵の口まで退き、口の前の野で槍を合わせる。三度目の寄せ（侍大将・大島杢之助）まで押し返すと、日が暮れる。
//   ③ 日が暮れたら本体の夜の段（篝火→夜討ち→追い討ち）へ渡す。
// 兵は兵糧入れの十一人、城方の三つの寄せ三十四人（順に一つずつ）と、口を守る味方の槍十人。字は台詞と任務の一行だけ。
// ======================================================================
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from '../cleared.js';
import { K1489, ownSince } from '../k1489_task.js';
import { botUnstick } from '../b_depth.js';
import { realCapOf } from '../device_tier.js';
import { enemyGroup, allyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { seenSpot } from '../spawn_sight.js';
import { tawara } from '../props.js';
import { eastWay } from './kaijo.js';
const K712_OFF = typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search);

// 12/23 10:30 UTC クラウド岩村の持ち主：遠くから出た昼の手が口まで来る間の『列の待ち』を緩める直しを前に戻す旗
// 12/24 09:15 UTC：IW3 は重さの帳と bot 三本続けが未のまま main に入ったので、既定は前（七十m）。?k1224iw3=1 で試す（枝 claude/iwamura-k1224iw4 で既定に戻す）
const K1224IW3_OFF = !(typeof location !== 'undefined' && /[?&]k1224iw3=1(&|$)/.test(location.search));
// 12/26 クラウド岩村の持ち主（act bot --mobile 0315：柵の内の鉄砲組 四人が麓へ下ろす二組に選ばれ、柵の八m 外 (−1,−14) で列のまま二分動かなかった）：
//   鉄砲組は柵の内に残し、麓へは槍の組を下ろす。?k1226iw3=0 で前
const K1226IW3_OFF = typeof location !== 'undefined' && /[?&]k1226iw3=0(&|$)/.test(location.search);
const K1223IW9_OFF = typeof location !== 'undefined' && /[?&]k1223iw9=0(&|$)/.test(location.search);
const K1223IW5_OFF = typeof location !== 'undefined' && /[?&]k1223iw5=0(&|$)/.test(location.search);
// 12/26 05:50 UTC クラウド岩村の持ち主（act bot --mobile 描かず 0537・0542：段2『麓の兵糧運びを止め、柵の口を守れ』で本人が柵の口 (1,−17) に着いてから
//   一の手が来るまで九十秒 敵0〔テスター「任務札が長く変わらないのに、何も起きない」64秒・46秒〕）：開戦から城の木戸の内に並べておいた手（preSally・12/15）は
//   木戸→麓→九十九折りの全部を並足 3.4 で歩いていた（遠くから出す手の駆け足 K712・K1223IW5 が掛かっていなかった）。木戸から出る手にも同じ駆け足を掛ける。
//   また POSLOG_X 0554：七十m 外で見えない所（城の木戸の際 (11,−136)）から出た手は g.speed 5.6 でも、共通の隊列の歩み（marchPace）が徒の混じる組の要を 3.0〜3.6 に頭打ちし、
//   城道と九十九折りを三十秒に十六m しか進まなかった。本人の三十五m 外の間だけ、徒にも駆け足（u._catchRun 6・g.footRunCap 5.2・稲葉山・関ヶ原と同じ口）を付ける
//   （三十五m 内・口に着いて列を開いたら外す。出る所・数・強さは同じ）。?k1226iw5=0 で前
// 12/26 10:35 UTC クラウド岩村の持ち主（act bot --mobile 描かず 1021・1029 の POSLOG_X：段2 で本人が柵の口 (1,−17) に着いた 65〜77秒から一の手が来る 118〜124秒まで約五十秒 敵0。
//   携帯では本物の兵の枠に余りが無く木戸の内の並び（preSally）が作られず、一の手は本人が麓に居る 47〜55秒に七十m の決まりで城の木戸の際 (−1〜9,−136) に出て、
//   城道の折れ（三十m ずつ左右へ振る坂）と九十九折りの約四百二十m を歩いていた）：一の手を出すのを、本人が九十九折りの上の段（z −45 より上）へ登った時にし、
//   出る所はその時の本人から五十五m 外（夜討ちの手と同じ）・画面の外の道の上（麓の折れのあたり）に。退く本人を下から追って登る形は同じ（数・強さ・出る所の決まりは同じ・本物の兵が居る間は短くなる）。?k1226iwpm=0 で前
const K1226IWPM_OFF = typeof location !== 'undefined' && /[?&]k1226iwpm=0(&|$)/.test(location.search);
const K1226IW5_OFF = typeof location !== 'undefined' && /[?&]k1226iw5=0(&|$)/.test(location.search);
const K1223IW1_OFF = typeof location !== 'undefined' && /[?&]k1223iw1=0(&|$)/.test(location.search);   // 昼の三つの手を本物の兵の上限で削らない直しを前に戻す旗
const K1224IW6_OFF = typeof location !== 'undefined' && /[?&]k1224iw6=0(&|$)/.test(location.search);
// 12/25 08:50 UTC クラウド岩村の持ち主：act bot --mobile 0836 で段2 が 10→771秒（K1452 の形を再び）＝本人が口の五十m 下 (8,−65) で五百秒止まり、寄せ手は二十五m 内に居ず。F41 の口へ登る道の案内を既定で入（?f41iwa=0 で前）
const F41IWA = !(typeof location !== 'undefined' && /[?&]f41iwa=0(&|$)/.test(location.search));
const K1225IWAW_OFF = typeof location !== 'undefined' && /[?&]k1225iwaw=0(&|$)/.test(location.search);   // 口を離れた本人へ止まった寄せ手を下ろす直しを前に戻す旗
// 前の旗（?f41iwa=1 か ?try=1 の端末だけ入）の訳：// 12/25 mi-d：?try=1 の端末では入（?f41iwa=0 で前）。act bot 844×390 描かず 2本＝段2 は 237・240秒で抜け任務達成   // 12/24 F41（K1452）：口の下の切岸で止まった本人へ、寄せの先頭でなく口へ登る九十九折りの道を指す
// 12/25 01:00 UTC：重さの帳 OK（12/24 23:56）・act bot 三本とも達成・倒れ0・段2 で本人の討1 を見て既定で入。?k1224iw8=0 で前
const K1224IW8_OFF = typeof location !== 'undefined' && /[?&]k1224iw8=0(&|$)/.test(location.search);   // 麓の残りの護りを本人のために残し、崩れた後は二十八m で渡す直し
const K1224IW7_OFF = typeof location !== 'undefined' && /[?&]k1224iw7=0(&|$)/.test(location.search);
const K1223IW2_OFF = typeof location !== 'undefined' && /[?&]k1223iw2=0(&|$)/.test(location.search);   // 登る間の手に退きを掛けない直しを前に戻す旗
const K1212IW17_OFF = typeof location !== 'undefined' && /[?&]k1212iw17=0(&|$)/.test(location.search);   // 昼の手の退きを口に着いた時から数える直しを前に戻す旗
const K1219IW7_OFF = typeof location !== 'undefined' && /[?&]k1219iw7=0(&|$)/.test(location.search);   // 麓の護りを本人でない兵に討たれにくくする直しを前に戻す旗
const K1220IW4_OFF = typeof location !== 'undefined' && /[?&]k1220iw4=0(&|$)/.test(location.search);   // 昼の口の守りの間も、下ろした組の後れを山道で口へ寄せる直しを前に戻す旗
// 12/25 JPjoy：本人が一度も刃を当てていないのに、昼の寄せの手が口の時間切れと味方の討ち取りで退いて日が終わる（kaito 12/06「任務は本人がやらないと進まない」）のを直す。?k1225iw=0 で前
const K1225IW_OFF = typeof location !== 'undefined' && /[?&]k1225iw=0(&|$)/.test(location.search);
// 12/31 K1886 丙2：柵の口の一の手が 0 人なのに段が進まず 1180秒で負けた（描かず 330秒までの八本中 前の形でも二本・組を札の人数まで入れると五本）。
//   一太刀当てた後は残す守りが外れて組が先に討ち尽くし、その後の関は来られない夜の組を相手に選び直して待ち続けていた。
//   本人が一人討つまでは残し、六十秒誰も本人へ届かない残りだけ味方に討たせ、もう誰も居なければ通す。?k1886iw=0 で前
const K1886IW = !/[?&]k1886iw=0/.test(globalThis.location?.search || '');
const K1225IWT_OFF = typeof location !== 'undefined' && /[?&]k1225iwt=0(&|$)/.test(location.search);   // 退かない決まりを手ごとに数える直しを前に戻す旗
const K1211IW_OFF = typeof location !== 'undefined' && /[?&]k1211iw=0(&|$)/.test(location.search);   // kaito_play_1211（岩村）の直しを前に戻す旗
const K1212IW12 = !(typeof location !== 'undefined' && /[?&]k1212iw12=0(&|$)/.test(location.search));
export const GOALS = ['水晶山の囲みを見回り、岩村城を望め', '麓の兵糧運びを止め、柵の口を守れ'];
const HONJIN = { x: 0, z: 30 };   // 信忠の本陣の前（下知を受ける）
const KOMODA = { x: -11, z: -74 }; // 城の麓の搦手道の登り口（兵糧入れの小荷駄）。11/18 持ち主 クラウド：(-4,-74) は九十九折りの道（(-20,-62)→(0,-90)）の外の急な斜面で、護りが本人より二〜三m 低く散り、突きが届かず段②の本人の討ち取りが0だった。道の上へ
const LOOK = { x: -14, z: 0 };       // 柵の内、物見の台の下（城を望む所）
const MOUTH = { x: 0, z: -16 };      // 柵の口の前の野
// 12/12 19:58 UTC クラウド岩村の持ち主（重さ）：前に戻す旗は読み込みの時に一度だけ読む（毎コマ・兵ごとの正規表現をやめる）
const IW_OFF = Object.fromEntries(['k1212iw19', 'k1212iw20', 'k1212iw21', 'k1212iw24', 'k1212iw25', 'k1212iw26']
  .map((k) => [k, new RegExp('[?&]' + k + '=0(&|$)').test(globalThis.location?.search || '')]));
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;

export function active(rt) { const H = rt.flags.iwHiru; return !!H && !H.night; }   // 日が暮れて夜の段へ渡すまで
export function stage(rt) { const H = rt.flags.iwHiru; return !H || H.s < 2 ? 0 : 1; }
export function label(rt) { const H = rt.flags.iwHiru; return !H ? '' : ['本陣へ', '物見の台へ', '麓の小荷駄へ', '麓の小荷駄へ', '柵の口へ'][H.s] ?? '柵の口へ'; }
// ⑫の十五：今の手に当てるまで退かないので、口の下の切岸の陰（act bot は一の手で (0,−42) に止まったまま）から口へ上がれないと戦が進まない。
//   その間だけ、行き先は口の真っすぐ下でなく九十九折り（H.up）に沿わせる。そばに寄せ手が居る間はそのまま。?k1225iwt=0 で前
function belowMouth(rt, H) {
  if (K1225IWT_OFF || H.s !== 5 || H.fought || !H.g || H.g.routed || !H.up) return false;
  const p = rt.player.u.pos;
  return p.z < -30 && !H.g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 8);
}
export function pin(rt) {
  const H = rt.flags.iwHiru;
  if (!H) return null;
  if (H.s === 0) return HONJIN;
  if (H.s === 1) return LOOK;
  // 出撃の知らせを待つ間と日暮れの間も、麓・柵の口の印を保つ。
  const goal = H.s === 2 || H.s === 3 ? KOMODA : MOUTH;
  // 11/18 持ち主 クラウド：出撃は最後の折れ（x 10〜15・z -34、口の二十歩下）で止まり、口で待つ本人と刃を交えないまま退いていた
  //   （act bot の位置の記録 docs/evidence_cloud_1118/iwamura/hiru_kuchi/）。止まった寄せの先頭を指し、本人を坂の口の前へ下ろす。
  // 12/24 F41（K1452・?f41iwa=1・既定は切）：act bot iPhone 844×390 描かず 11本に1〜2本、段2『麓の兵糧運びを止め、柵の口を守れ』が 1280秒まで進まず〔失〕。
  //   POSLOG（三の手＝大島杢之助の手 17人の残り 7〜9 が口の上で槍組と向き合う間）に、本人は寄せの先頭を真っすぐ指す印を追い、口の五十一m 下の切岸 (0〜10,−67) で
  //   千秒行き来した（近い寄せ手 47m・口を守らない＝退きの下知も次の段も出ない）。本人が口の下の折れ（z −52）より下に居て、十五m 内に寄せ手が居ない間は、
  //   先頭でなく口へ登る九十九折りの道（H.up）に沿わせる。口へ戻れば今までの決まり（口で守る退き）で次の手・夜の段へ進む（数・刃・刻限は同じ）
  if (F41IWA && H.s >= 5 && H.g && !H.g.routed) {
    const p = rt.player.u.pos;
    if (p.z < -52 && !near(p, MOUTH, 27) && !H.g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 15)) { guideRoad(H.up, p, H.guide); return H.guide; }
  }
  if (belowMouth(rt, H)) { guideRoad(H.up, rt.player.u.pos, H.guide); return H.guide; }
  if (H.s >= 5 && H.g && !H.g.routed) {
    const foe = leadFoe(H.g, rt.world, H.stall ? Infinity : 28);
    // 12/12 19:35 UTC クラウド岩村の持ち主（act bot --mobile 1923・1923-2：三の手＝大島杢之助の手二十人が登って来る間に、印がその先頭を指して
    //   本人一人を口から二十二m 下 (8,−38) へ駆け下ろし、味方の居ない所で七秒に 110→0）：三の手は先頭が口へ寄って来る間は口で待たせ、
    //   六秒寄らずに止まった時だけ先頭を指す（一の手・二の手は前のまま）。?k1212iw25=0 で前
    if (foe && H.wave === 3 && !IW_OFF.k1212iw25) {
      const d = Math.hypot(foe.pos.x - MOUTH.x, foe.pos.z - MOUTH.z);
      if (H.leadD == null || d < H.leadD - 1) { H.leadD = d; H.leadT = rt.t; }
      if (rt.t - H.leadT < 6) return MOUTH;
    }
    if (foe) { H.foePin ??= { x: 0, z: 0 }; H.foePin.x = foe.pos.x; H.foePin.z = foe.pos.z; return H.foePin; }
  }
  // 麓を直に指すと切岸を横切る。昼も追撃と同じ九十九折りを往復する。
  // 12/12 09:55 UTC クラウド岩村の持ち主（act bot --mobile 0910 の時切れ 1280秒：昼の段②に千二百三十秒留まり突き1）：
  //   陣の東の口の外（x≧57）や陣の内の脇に居る本人へ、九十九折りへの投影点（柵越しの真っすぐ先）を指すと柵に突き当たる（使者の段の 0639・0746-3 と同じ形）。
  //   麓へ下りる間は、東の口の外なら東の道を、陣の内なら柵の口の内 (0,−3) を先に示す。?k1212iw12=0 で前
  if (H.s === 2 && K1212IW12 && !near(rt.player.u.pos, goal, 5)) {
    const p = rt.player.u.pos, e = eastWay(p, H.eastQ || (H.eastQ = { x: 0, z: 0 }));
    if (e) return e;
    if (p.z > -5.5 && Math.abs(p.x) > 3 && Math.abs(p.x) < 57) { H.mouthIn ??= { x: 0, z: -3 }; return H.mouthIn; }
  }
  if ((H.s === 2 || H.s === 4) && !near(rt.player.u.pos, goal, 5)) {
    guideRoad(H.s === 2 ? H.down : H.up, rt.player.u.pos, H.guide);
    return H.guide;
  }
  return goal;
}

// 口から十二〜二十八歩の先にいる、口に一番近い寄せ手（口に届いた手や遠い麓の手は指さない）
// 11/18 17:35 持ち主 クラウド：act bot 1730「156秒 行き先（歩けない地面）」＝切岸の上に立つ寄せ手をピンに指していた。歩けない地面の者は指さない。
function leadFoe(g, W, far = 28) {
  let best = null, bd = Infinity;
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u.gone || u.noTarget) continue;
    if (W?.walkable && W.walkable(u.pos.x, u.pos.z) === false) continue;
    const d = Math.hypot(u.pos.x - MOUTH.x, u.pos.z - MOUTH.z);
    if (d < bd) { bd = d; best = u; }
  }
  return bd > 12 && bd < far ? best : null;
}

// 11/10 関所の3：案内の点（guideRoad）は本人の四歩先なので、見せる▼が「着いた」扱いで山道の間ずっと消えていた。
//   画面の印は夜の追撃と同じく、山道の次の折れ（六歩より先）を指す。bot の足取りは pin() の細かい案内のまま。
const signAt = { x: 0, z: 0 };
export function signPin(rt) {
  const H = rt.flags.iwHiru;
  if (!H || H.s !== 2 && H.s !== 4 && !belowMouth(rt, H)) return pin(rt);
  const goal = H.s === 2 ? KOMODA : MOUTH, path = H.s === 2 ? H.down : H.up, p = rt.player.u.pos;
  if (near(p, goal, 5)) return goal;
  let bi = 1, bd = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t);
    if (d < bd) { bd = d; bi = i; }
  }
  for (let i = bi; i < path.length; i++) {
    const c = path[i];
    if (i === path.length - 1 || Math.hypot(c[0] - p.x, c[1] - p.z) > 6) { signAt.x = c[0]; signAt.z = c[1]; return signAt; }
  }
  return goal;
}

// 11/10 関所の3：麓の小荷駄の護りに着くと、道の案内の点が足元になって行き先の印が消え、護りにも▼が付かなかった。
//   麓へ近づいたら、見える高さの護り（人足は除く）の一人を行き先にする。
export function signTarget(rt) {
  const H = rt.flags.iwHiru, me = rt.player.u;
  if (!H || H.s !== 2 || !H.esc || !near(me.pos, KOMODA, 24)) return null;
  let best = null, bd = Infinity;
  for (const u of H.esc.units) {
    if (!u.alive || u.dying || u.gone || u.fleeing || u.woundOut || u.rearWound || u.downed ||
        u.hp <= 0 || u.mesh?.visible === false || u.noTarget || u.type === 'porter' || Math.abs(u.pos.y - me.pos.y) > 4) continue;
    // 切岸や柵越しの護りへ誘わず、見失った時は通れる山道の案内を残す。
    if (rt.army.wallBetween?.(me.pos, -1, u.pos) || rt.army.terrainBlocks?.(me.pos, u.pos)) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}

// 味方の組を山道（九十九折り）に沿って歩かせ、着いたらそこで敵に掛からせる
// 12/11 JPjoy mission_match（kaito_play_1211 の15・19）：護りと俵は物見の台から見下ろす麓（七十m）に、物見の声の時に急に現れていた（湧く）。
//   戦の始めから麓に置き（hold・荷の脇で受けるだけ）、物見の声は見つけた事を知らせる。?k1211iw=0 で前
function makeEsc(rt, H) {
  if (H.esc) return;
    H.esc = enemyGroup(rt, { faction: 'takeda', flag: 'takeda', name: '兵糧入れの護り', fixed: true, noGuard: true, anchor: KOMODA, facing: 0, fleeDir: { x: 0, z: -1 }, aggro: 5, seekRange: 7, guard: true, guardLeash: 8, width: 4, spacing: 1.4, formation: 'yari', morale: 100, noRout: true, speed: 3.2 },
    [{ type: 'samurai', n: 1, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 7, o: { flag: 'takeda' } }, { type: 'porter', n: 3, o: { flag: null } }]);
    countForce(rt, H.esc);
    H.esc.order = 'hold';
    // おかしい所 574（12/08 携帯の通し 93〜203秒「麓の兵糧入れを止めの間、土の坂だけが映り敵も俵も見えない」）：麓に俵が一つも無く、
    //   坂の上から見下ろしても護りの十一人しか目印が無かった。登り口の道の両脇に小荷駄の俵の山を置き、崩した後も捨てた俵として残す（?k574=0 で前）
    if (!/[?&]k574=0/.test(globalThis.location?.search || '')) komodaBales(rt, H);
    // 11/13 クラウドH：act bot が二回とも、組より先に麓へ着いた本人が護り八人に一人で斬られ53秒で倒れた（一太刀25）。護りの刃は浅く（荷を守る兵で、討ち取りに来る兵ではない）
    H.esc.dmgMult = 0.45;
    for (const u of H.esc.units) if (u.type === 'porter') u.noTarget = true;
    H.escN = H.esc.units.filter((u) => u.type !== 'porter').length;
    // 11/13 MB係四：act bot が麓で八人の護りに一人で囲まれ、一度も突けずに 58 秒で倒れた（待つ備なしでも同じ）。
    //   「組を連れて麓へ」の下知どおり味方の二組を下ろす（下の H.help）。護りは荷駄の脇で受け、八人が一度に本人へ寄らない（aggro 10→5）
}
function walk(rt, g, path, at) {
  if (!g || g.routed || !(g.count > 0) || !path?.length) return;
  // 守りの組も出発の下知を優先する。横隊のままでは折れの後列が切岸を横切る。
  g.guard = false; g.guardOn = false; g.noGuard = true; g.stay = false;
  // 11/18 03:25 持ち主 クラウド：下知が共通の使番（script_orders）に回され、信忠の本陣から使番が着くまで組は柵の内で hold に戻されていた
  //   （act bot：本人が麓で戦う間、二組とも (10,-10)・(-7,-14) から動かず、本人の十五歩内の味方0）。この下知はそばの河尻が自ら出す。
  g.directOrders = true;
  g.noAI = true; g.noHunt = true; g.noFrontline = true; g.fixed = false;
  g.formation = 'column'; g.roadColumn = true; g.followColumnRoad = true; g.colW = 2; g._fitAt = 0;
  g.order = 'path'; g.pathIdx = 0; g.path = path.map((q) => [q[0], q[1]]); g.dest = null; g.focus = null;
  g.iwChaseCheck = { x: g.anchor.x, z: g.anchor.z, t: rt.t };
  g.iwChaseFrom = { x: 0, y: 0, z: 0 }; g.iwChaseTo = { x: 0, y: 0, z: 0 };
  g.iwMarchAt = rt.t;
  // 麓の護りは本人の手で崩す物：下ろした組は脇を固めて刃を浅く（組が先に八人を討ち、本人の討ち取りが2に減った act bot 11/18）。口へ戻る時は元の刃に
  if (at === KOMODA) { g.iwDmg ??= g.dmgMult ?? 1; g.dmgMult = 0.3; } else if (g.iwDmg != null) { g.dmgMult = g.iwDmg; g.iwDmg = null; }
  g.onArrive = (q) => { q.anchor = { x: at.x, z: at.z }; q.order = 'attack'; q.seekRange = 20; q.aggro = 12; };
}
function sendDown(rt, path) {
  const me = rt.player.u, out = [];
  // 名のある者の隊（信忠の旗本など）は本陣に残す。山道を下ろすと九十九折りで一点に重なった（act bot 11/13）。本人から 45m 内の名無しの組だけ
  const gs = rt.army.groups.filter((g) => { if (g.team !== me.team || g.isPlayerSquad || !K1226IW3_OFF && g === rt.flags.fgun || g.routed || g.count < 4 || g.units.some((u) => u.isPlayer || u.name)) return false; const c = g.center(); return Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 45; });
  gs.sort((a, b) => { const ca = a.center(), cb = b.center(); return Math.hypot(ca.x - me.pos.x, ca.z - me.pos.z) - Math.hypot(cb.x - me.pos.x, cb.z - me.pos.z); });
  for (const g of gs.slice(0, 2)) { walk(rt, g, path, KOMODA); out.push(g); }
  return out;
}

// おかしい所 574：麓の登り口（KOMODA）の道の両脇に小荷駄の俵の山。道は塞がない（当たり無し）。
//   道の向きは下りの道の最後の区間から取り、道から二・五〜三・五m 外へ。坂の急な所に置かない（高低差〇・六m 超は除く）
function komodaBales(rt, H) {
  if (H.bales || !rt.world?.heightAt || !rt.scene) return;
  // 登り口そのものは急な坂（一m で〇・八m 上がる）。登り口から三〜十m の内で平らな所（一・二m 四方の高低差〇・五m 以下）を選び、
  //   下りの道（H.down）から二m 内と、互いに二・五m 内には置かない
  const W = rt.world, road = H.down || [], cand = [];
  const nearRoad = (x, z) => road.some((q, k) => {
    if (!k) return false;
    const a = road[k - 1], dx = q[0] - a[0], dz = q[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 2;
  });
  for (let r = 3; r <= 10; r += 1.5) for (let k = 0; k < 16; k++) {
    const ang = k / 16 * Math.PI * 2, x = KOMODA.x + Math.sin(ang) * r, z = KOMODA.z + Math.cos(ang) * r;
    if (nearRoad(x, z)) continue;
    const h = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].map(([ox, oz]) => W.heightAt(x + ox, z + oz));
    const dh = Math.max(...h) - Math.min(...h);
    if (dh <= 0.5) cand.push({ x, z, c: dh + r * 0.04 });
  }
  cand.sort((p, q) => p.c - q.c);
  const out = [], sizes = [6, 5, 4, 3];
  for (const c of cand) {
    if (out.length >= sizes.length) break;
    if (out.some((m) => Math.hypot(m.position.x - c.x, m.position.z - c.z) < 2.5)) continue;
    const m = tawara(W, c.x, c.z, Math.atan2(KOMODA.x - c.x, KOMODA.z - c.z) + Math.PI / 2, sizes[out.length], { solid: false });
    rt.scene.add(m); out.push(m);
  }
  H.bales = out;
}

// 折れのすぐ外から遠い次の角を狙うと切岸を横切る。
// 昼の往復は最寄りの区間の四歩先を示し、曲がり角を細かくたどる。
function guideRoad(path, p, out) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (!len) continue;
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (len * len)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    if (d > best) continue;
    best = d;
    const ahead = d > 3 ? t : Math.min(1, t + 4 / len);
    out.x = a[0] + dx * ahead; out.z = a[1] + dz * ahead;
    if (d <= 3 && Math.hypot(p.x - b[0], p.z - b[1]) < 3 && i + 1 < path.length) {
      const c = path[i + 1], nextLen = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const step = Math.min(1, 4 / (nextLen || 1));
      out.x = b[0] + (c[0] - b[0]) * step; out.z = b[1] + (c[1] - b[1]) * step;
    }
  }
}

// ctx：{ road（九十九折り）, guideRoad（道に沿う案内）, done（夜の段へ） }
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.iwHiru) return;
  const H = F.iwHiru = { s: 0, at: rt.t, ctx, done: false };
  // 昼に外した夜討ち勢も、途中で戦を出る時は通常の片付けへ返す。
  const dispose = rt.dispose;
  rt.dispose = function () { restoreNight(rt, H, true); return dispose.call(this); };
  // 小荷駄より先へ下りず、戻る時も口の前で止まる。配列は始まりに一度だけ作る。
  if (!PRE_OFF) rt.after(1, () => preSally(rt, H), true);
  H.down = [];
  for (let i = 0; i < ctx.road.length; i++) {
    const q = ctx.road[i];
    if (q[1] <= KOMODA.z) {
      const a = ctx.road[i - 1], t = (KOMODA.z - a[1]) / (q[1] - a[1]);
      H.down.push([a[0] + (q[0] - a[0]) * t, KOMODA.z]);
      break;
    }
    H.down.push(q);
  }
  H.down.push([KOMODA.x, KOMODA.z]);
  H.up = H.down.slice().reverse();
  const end = H.up.findIndex((q) => q[1] > MOUTH.z);
  if (end > 0) {
    const a = H.up[end - 1], b = H.up[end], t = (MOUTH.z - a[1]) / (b[1] - a[1]);
    H.up.splice(end, H.up.length - end, [a[0] + (b[0] - a[0]) * t, MOUTH.z]);
  }
  H.up.push([MOUTH.x, MOUTH.z]);
  H.guide = { x: 0, z: 0 };
  rt.world.setTime('day');
  // 11/18 クラウド19 見回り：陣の土と霜の斑は月夜で読める明るさに決めてあり、昼の冬の日では白い砂浜の無地に飛んだ。
  //   昼の段の間だけ地面の材質の色を落とし、日が暮れたら b_iwamura.js の夜へ移る所で 1 に戻す。
  if (rt.world.terrain?.material?.color) rt.world.terrain.material.color.setRGB(0.56, 0.54, 0.52);
  //   地面の低い靄（夜の霧の分）も昼の日では明るい膜になって土を白くするので、昼の段の間は薄く（W.def はこの戦の写し）。
  rt.world.def.groundMistScale = 0.25;
  rt.obj('main', GOALS[0], 'main', true);   // 右上と行き先の札（無いと「組のそばで槍を構えよ」の待ちの札が出た）
  rt.marker('iwHiru', () => pin(rt) || rt.player.u.pos, '', { guideAlways: true });
  if (!K1211IW_OFF) makeEsc(rt, H);
  rt.after(1.5, () => rt.say('河尻秀隆', maeKatta(rt, 'echizen_ikko') ? '越前の山狩りを終えた組か。信忠様が本陣でお呼びじゃ。行くぞ' : '信忠様が本陣でお呼びじゃ。行くぞ', 3.2));
}

// 昼に加わる手も初期数と残数へ一緒に入れ、倒れた分を上の兵数へ反映する。
function countForce(rt, g, ally = false) {
  // 昼の兵糧入れと出撃も、夜の手と同じく決めた道と下知で動かす。
  // 共通の前線補充で護りを麓から抜いたり、次の寄せを陣の奥へ送らせない。
  g.noFrontline = true; g.noAI = true; g.noHunt = true;
  const F = rt.flags, groups = ally ? F.fieldAllies : F.rearGroups;
  if (!groups || groups.includes(g)) return;
  groups.push(g);
  const key = ally ? 'forceA0' : 'forceB0';
  F[key] += g.units.length + (g.iwQueued || 0);
}

// K712：道 full（遠い方→近い方の点列）の上で from の載る所から遠い方へ一 m 刻みで遡り、本人から min m より遠く画面に映らない
//   一番近い所を探す。from が既に遠ければ null。見つかれば [出る所, …from までの道の折れ] を返す（from は入れない）。
export function farOnRoad(rt, full, from, min = 70) {
  const P = rt.player?.u?.pos;
  if (!P || K712_OFF) return null;
  const far = (q) => Math.hypot(q[0] - P.x, q[1] - P.z) >= min && !seenSpot(rt, q[0], q[1]);
  if (far(from)) return null;
  let bi = 0, bd = 1e9;
  for (let i = 0; i + 1 < full.length; i++) {
    const [ax, az] = full[i], [bx, bz] = full[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((from[0] - ax) * dx + (from[1] - az) * dz) / L2));
    const d = Math.hypot(ax + dx * t - from[0], az + dz * t - from[1]);
    if (d < bd) { bd = d; bi = i; }
  }
  for (let i = bi; i >= 0; i--) {
    const [ax, az] = full[i], [bx, bz] = i === bi ? from : full[i + 1], L = Math.hypot(bx - ax, bz - az) || 1;
    for (let k = Math.floor(L); k >= 0; k--) {
      const q = [ax + (bx - ax) * k / L, az + (bz - az) * k / L];
      if (rt.world?.walkable?.(q[0], q[1]) !== false && far(q)) return [q, ...full.slice(i + 1, bi + 1)];
    }
  }
  return null;
}

// 12/15：城方の三つの手を開戦の時から城の木戸の内に並べる（動かず・狙わず）。本物の兵の枠に余りが無ければ前の通り出る時に作る。?k1214edge=0 で前
const PRE_OFF = /[?&]k1214edge=0/.test(globalThis.location?.search || '');
function preSally(rt, H) {
  if (H.pre || H.done) return;
  const road = (H.ctx.retreat || H.ctx.road).slice().reverse(), k = road[0], k1 = road[1] || road[0];
  let live = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) live++;
  if (live + 36 > realCapOf(rt.def) - 30) return;
  const L = Math.hypot(k1[0] - k[0], k1[1] - k[1]) || 1, bx = (k[0] - k1[0]) / L, bz = (k[1] - k1[1]) / L;   // 木戸の内（道と逆の向き）
  const T = { flag: 'takeda' };
  const lists = [[{ type: 'samurai', n: 2, o: T }, { type: 'ashigaru', n: 9, o: T }], [{ type: 'samurai', n: 2, o: T }, { type: 'ashigaru', n: 7, o: T }, { type: 'gun', n: 2, o: T }],
    [{ type: 'busho', n: 1, o: { name: '大島杢之助', flag: 'takeda' } }, { type: 'samurai', n: 3, o: T }, { type: 'ashigaru', n: 7, o: T }]];
  H.pre = lists.map((list, i) => {
    const d = 6 + i * 9, g = enemyGroup(rt, { queue: 'foot', faction: 'takeda', flag: 'takeda', name: i === 0 ? '城方の出撃' : i === 1 ? '城方の二の手' : '大島杢之助の手',
      anchor: { x: k[0] + bx * d, z: k[1] + bz * d }, facing: Math.atan2(-bx, -bz), aggro: 0, seekRange: 0, width: 4, formation: 'line', morale: 100, noRout: true }, list);
    if (g) { g.order = 'hold'; g.stay = true; g.fixed = true; }
    return g;
  });
}
function sally(rt, H, n) {
  // 夜の追撃と同じ九十九折りを逆に登る。麓から口への直線は切岸を横切る。
  const path = H.ctx.road.slice().reverse();
  // 柵の内まで登らず、口の前で列を開く。最後の折れの途中も道から外さない。
  const endZ = MOUTH.z - 4;
  const end = path.findIndex((q) => q[1] > endZ);
  if (end > 0) {
    const a = path[end - 1], b = path[end], t = (endZ - a[1]) / (b[1] - a[1]);
    path.splice(end, path.length - end, [a[0] + (b[0] - a[0]) * t, endZ]);
  }
  // 折れの東端で横隊へ広がると、後列が道脇へ斜めに進んで止まる。
  // 口の前の中央まで縦隊で運び、通れる寄せ場で列を開く。
  path.push([MOUTH.x, MOUTH.z]);
  // 11/18 持ち主 クラウド：麓（z -90）から出ると最後の折れまで三十秒かかった。一つ目の折れ（z -62 あたり）から登らせる。
  const first = path.findIndex((q) => q[1] > -66);
  if (first > 0) path.splice(0, first);
  // 11/18 夜50-29：一つ目の折れ（-20,-62）には夜の殿（麓の道を守る武田勢・昼は休ませて止めたまま）が立っている。
  //   そこから出た手は殿の体に塞がれて二十〜四十秒動けず、要だけが口へ先走り、口に一人も来ないまま退いていた（描かずの流し）。
  //   殿の輪の外（折れから道に沿って十歩先）から登らせる。
  const guard = (rt.flags.roadGuards || []).find((g) => Math.hypot(g.anchor.x - path[0][0], g.anchor.z - path[0][1]) < 8);
  if (guard && path.length > 1) {
    const [ax, az] = path[0], [bx, bz] = path[1], L = Math.hypot(bx - ax, bz - az) || 1, k = Math.min(10, L * 0.5) / L;
    path[0] = [ax + (bx - ax) * k, az + (bz - az) * k];
  }
  // 11/19 05:30 持ち主 クラウド：act bot 0519 の三回で、三の手は出てから二十〜二十五秒、口の本人の前に一人も来ず（口で立つだけ）、
  //   段2が145〜158秒。侍大将の手は一の手が退いた後に坂の中ほどまで詰めていた形にし、折れから口への道の半ばから登らせる。
  //   11/19 05:50：道の半ば (2,-47) からだと、口から下りた本人の立つ段の縁（切岸の上 (1,-41)）の二〜六m 下で列を開き、刃が届かず二十秒にらみ合った。
  //   最後の折れ（20,-34・口と同じ段）から登らせる。
  if (n === 3 && path.length > 2) {
    path.splice(0, 1);
    const [ax, az] = path[0], [bx, bz] = path[1];
    path[0] = [ax + (bx - ax) * 0.1, az + (bz - az) * 0.1];
  }
  // K712（kaito 11/26「兵が近くでループしてくるのはやめて」・12/05 kaito2 毎時二）：三つの手が毎回同じ折れ（本人の7〜16m 先）に急に湧き、
  //   同じ道から繰り返し寄せていた（描かずの数え 60m 内 97人）。出る所が本人の 70m 内か画面に見える時は、同じ登城道（城→麓→九十九折り）を
  //   城の方へ遡り、本人から 70m より遠く画面に映らない一番近い所から出して、道なりに歩いて寄せる。?k712off で前の出し方
  // 12/15 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：開戦の時から城の木戸の内に並べておいた手（preSally）があれば、それが木戸から道なりに出る
  const pg0 = H.pre?.[n - 1]; if (H.pre) H.pre[n - 1] = null;
  const pg = pg0 && pg0.count && !pg0.routed ? pg0 : null;
  // 12/24 07:15 UTC クラウド岩村の持ち主（K1224IW3・?k1224iw3=0 で前）：act bot --mobile 描かず 0704 の POSLOG_X＝本人が九十九折りの中ほど (−18,−63) に居る時に出た一の手は、
  //   七十m の決まりで城の木戸の際 (22,−138) から出て、城道の折れ（一つ六歩登るのに四十m 横へ振る）を九十秒かけて下り、本人は口の下 (0,−42) で百秒あまり 敵0。
  //   三の手も (30,−138) から出て、段の終わりまで本人へ届かなかった（段2 の討ち取り 1）。見えない所という決まりはそのまま、離れの下限を五十五m に（夜討ちの手・b_iwamura の 55 と同じ）
  const pre = pg ? null : farOnRoad(rt, (H.ctx.retreat || H.ctx.road).slice().reverse(), path[0], K1224IW3_OFF && (K1226IWPM_OFF || n !== 1) ? 70 : 55);   // 城の木戸→麓→口
  if (pre) path.splice(0, 0, ...pre);
  if (pg) path.splice(0, 0, [pg.anchor.x, pg.anchor.z], ...(H.ctx.retreat || H.ctx.road).slice().reverse());
  const [x, z] = path[0];
  // 12/12 15:50 UTC クラウド岩村の持ち主（重さ・spawn_scan 描かず iPhone 見なし：昼の段の手を出すコマが 44ms〔九人 31ms〕）：
  //   出る所は本人の七十m 外・画面の外なので、将と侍はその場で、足軽と鉄砲だけ一コマ二人ずつ作る（数・並び・強さは同じ。?k1212iw18=0 で前）。
  //   作りかけの間の人数は iwQueued で数え、残りの数え（standing・H.n・forceB0）が少なく見えて次の手が早く出ないようにする
  const qOn = !/[?&]k1212iw18=0(&|$)/.test(globalThis.location?.search || '') && !!rt.army.queueSpawn;
  const p0 = rt.army.pendingSpawn || 0;
  const g = pg ? Object.assign(pg, { aggro: 8, seekRange: 14, width: 2, spacing: 1.8, formation: 'column', morale: 100, noRout: true, speed: 3.4, stay: false, noAI: false }) : enemyGroup(rt, { ...(qOn ? { queue: 'foot', onFull: (q) => { q.iwQueued = 0; } } : {}), ...(K1223IW1_OFF ? {} : { capKeep: 12 }), faction: 'takeda', flag: 'takeda', name: n === 1 ? '城方の出撃' : n === 2 ? '城方の二の手' : '大島杢之助の手', fixed: true, noGuard: true,
    anchor: { x, z }, facing: 0, fleeDir: { x: 0, z: -1 }, aggro: 8, seekRange: 14, width: 2, spacing: 1.8, formation: 'column', morale: 100, noRout: true, speed: 3.4 },
  n === 1 ? [{ type: 'samurai', n: 2, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 9, o: { flag: 'takeda' } }]
    : n === 2 ? [{ type: 'samurai', n: 2, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 7, o: { flag: 'takeda' } }, { type: 'gun', n: 2, o: { flag: 'takeda' } }]
    // 三の手は城の侍大将・大島杢之助が率いる（後に開城の礼に出て磔にされる三将の一人。ここでは討たれずに退く）
      : [{ type: 'busho', n: 1, o: { name: '大島杢之助', flag: 'takeda' } }, { type: 'samurai', n: 3, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 7, o: { flag: 'takeda' } }]);
  g.iwQueued = qOn && !pg ? Math.max(0, (rt.army.pendingSpawn || 0) - p0) : 0;
  // 12/23 クラウド岩村の持ち主（act bot --mobile 描かず 0124・0129 の POSLOG：段2 の一の手が一〜二人・三の手が九人で出て、一の手は出た途端に『三割五分を切った』で退き、
  //   段2 の本人の討ち取り 0〜1）：12/21 の本物の兵の上限 150（K1303・units.js spawnSteps）で、名の無い侍・足軽が削られていた。
  //   その場で作る将・侍が capKeep を一度で使い切るので、一コマ二人ずつ組む足軽の分にもう一度 capKeep を渡す（一つの手は十一人のまま。?k1223iw1=0 で前）
  if (!K1223IW1_OFF && !pg && qOn) g.capKeep = 12;
  countForce(rt, g);
  g.roadColumn = true; g.followColumnRoad = true; g.colW = 2;
  // 夜討ちと同じく、先頭の死傷や後列待ちで山道に止まった列を歩き直す。
  g.fixed = false;
  g.iwChaseCheck = { x: g.anchor.x, z: g.anchor.z, t: rt.t };
  g.iwChaseFrom = { x: 0, y: 0, z: 0 }; g.iwChaseTo = { x: 0, y: 0, z: 0 };
  g.order = 'path'; g.pathIdx = 1; g.dest = null; g.path = path;
  // K712：遠くから出した手は、本人の 35m 内に来るまで駆け足で登る（遠い出所で口まで長く待たせない）
  // 12/12 13:20 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1304〜1305：段②の「押し返す」で、一の手が七十m 外から山道を登る間、
  //   本人が口の下 (0,−17) で六十秒ほど敵0のまま待ち、昼の段の討ち取りが三本とも0〜1）：遠い間の駆け足を四・四→五・六に（出る所・数・強さは同じ。?k1212iw16=0 で前）
  if (pre || pg && !K1226IW5_OFF) {
    g.speed = /[?&]k1212iw16=0(&|$)/.test(globalThis.location?.search || '') ? 4.4 : 5.6;
    // 12/23 10:30 UTC クラウド岩村の持ち主（act bot --mobile 描かず 0925〜0939 の POSLOG_X：遠くから出た一の手は列の待ち〔後列が持ち場から十m 遅れると要が止まる〕で
    //   秒1.6m、三十五m 内で 3.4 に落ちてから三十四秒に十七m＝本人が口で約六十秒 敵0）：遠い間は列の伸びを二十m まで許し（tailTol・木ノ芽峠の縦隊と同じ）、
    //   三十五m 内でも口に着くまでは 4.4 で登る（数・強さ・出る所は同じ。?k1223iw5=0 で前）
    //   10:40 の流し 1031 の POSLOG_X：出る所 (9,−119) から麓の折れ (−30,−113)→(30,−105) を進む間、持ち場の遅れ（平均六・五m 越え）で要が十二秒ずつ止まり、
    //   麓の百三十m に六十秒かかっていた（三十五m 内で tailTol を六に戻すと、折れ (9,−41) で十五秒止まった＝口に着くまで二十のまま）。共通の隊列の歩み（marchPace）の「駆けて寄せる隊」（paceFree・遅れた兵を待たず駆け足で追わせる）にする
    if (!K1223IW5_OFF) { g.tailTol = 20; g.paceFree = true; }
    const run = (on) => {
      if (K1226IW5_OFF) return;
      g.footRunCap = on ? 5.2 : 0;
      for (const u of g.units) {
        if (on && u.alive && !u.gone) { if (u._iwRun0 == null) u._iwRun0 = u.run; u._catchRun = 6; u.run = Math.max(u._iwRun0 || 0, 6); }
        else if (u._iwRun0 != null) { u.run = u._iwRun0; u._iwRun0 = null; u._catchRun = 0; }
      }
    };
    run(true);
    const slow = () => {
      if (!g.count || g.routed || rt.over) { run(false); return; }
      const Q = rt.player?.u?.pos, c = g.center ? g.center() : g.anchor;
      if (!Q || Math.hypot(c.x - Q.x, c.z - Q.z) < 35 || g.order !== 'path') { run(false); g.speed = K1223IW5_OFF || g.order !== 'path' ? 3.4 : 4.4; if (g.order === 'path' && !K1223IW5_OFF) rt.after(0.5, slow2, true); return; }
      if (!K1226IW5_OFF) for (const u of g.units) if (u.alive && u._catchRun !== 6 && u._iwRun0 == null) { u._iwRun0 = u.run; u._catchRun = 6; u.run = Math.max(u.run || 0, 6); }   // 後から組まれた足軽にも
      rt.after(0.5, slow, true);
    };
    // 口へ着いて列を開いたら（order が path でなくなったら）いつもの 3.4 に戻す
    const slow2 = () => {
      if (!g.count || g.routed || rt.over) return;
      if (g.order !== 'path') { g.speed = 3.4; g.tailTol = 0; g.paceFree = false; return; }
      rt.after(0.5, slow2, true);
    };
    rt.after(0.5, slow, true);
  }
  g.iwMarchAt = rt.t;
  g.onArrive = (q) => { q.order = 'attack'; q.formation = 'line'; q.width = 10; q.seekRange = 40; q.aggro = 40; };
  // 11/9 二巡（織田H）：杢之助を invuln にすると、斬りかかっても傷がつかず「不死身」に見えた。
  //   傷は付くが、深手（命の四割）になると討たれる前に城へ退く（開城の礼に出る三将の一人なので、ここでは死なせない）。
  if (n === 3) {
    const lead = g.units.find((u) => u.name === '大島杢之助');
    // 定期の見張りの間に致命傷を受けても、後日の捕縛と食い違う討死にしない。
    // 味方の攻撃も傷として通し、共通の手傷の入口から同じ山道へ退かせる。
    const withdraw = () => {
      if (!lead || !lead.alive || lead.noTarget || rt.over || rt.flags.ending) return;
      retreatRoad(g, H.ctx.retreat || H.ctx.road, lead);
      lead.noTarget = true; lead.fleeing = true; lead.target = null; lead.atk = null; lead.swing = null; lead.aiT = 0;
      rt.say('物見', '杢之助が深手を負うて、城へ退くぞ！', 3);
    };
    if (lead) { lead.invuln = true; lead.allyOk = true; lead.mustLive = true; lead.onWound = withdraw; }
    const watch = () => {
      if (!lead || !lead.alive || lead.noTarget || rt.over || rt.flags.ending) return;
      if (lead.hp <= lead.maxHp * 0.4) {
        withdraw();
        return;
      }
      rt.after(0.3, watch, true);
    };
    rt.after(0.3, watch, true);
  }
  return g;
}
// 深手で離脱した者は戦力に残さない。一時的に転んだ者は起きるので数える。
const fighting = (u) => u.alive && u.hp > 0 && !u.gone && !u.noTarget && !u.fleeing && !u.woundOut && !u.rearWound;
function standing(g, guardsOnly = false) {
  let n = 0;
  for (const u of g.units) if (fighting(u) && (!guardsOnly || u.type !== 'porter')) n++;
  return n + (g.iwQueued || 0);
}
// 進みが変わった時だけ既存の任務札を更新し、携帯で毎コマ札を作り直さない。
function progress(rt, H, text) {
  if (H.progress === text) return;
  H.progress = text;
  rt.objProgress('main', text);
}
// 昼の援護も寄せ手と同じ道を歩き直す。後列の遅れで麓に取り残さない。
function march(rt, H, g) {
  if (!g || g.routed || g.order !== 'path' || !g.path?.length || !g.onArrive ||
      rt.t < (g.iwMarchAt ?? 0) + 0.5) return;
  g.iwMarchAt = rt.t;
  // 11/18 夜50-29：山道を下りて迎えに出た本人のすぐ脇を、登る手（大島杢之助の手）が縦隊のまま六秒以上素通りした（act bot『すぐそばの敵がなにもしない』）。
  //   本人が道の上で列の誰かと七歩以内・同じ高さで向き合ったら、その場で列を開いて打ちかかる。
  const P = rt.player?.u;
  if (P?.alive && g.units.some((u) => fighting(u) && !u.gone && !u.noTarget && !u.downed &&
      Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 7 && Math.abs(u.pos.y - P.pos.y) < 2.5 &&
      !rt.army.wallBetween(u.pos, -1, P.pos) && !rt.army.terrainBlocks(u.pos, P.pos))) {
    const deploy = g.onArrive; g.onArrive = null; g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; deploy(g);
    return;
  }
  H.ctx.march?.(g, 0.5);
  const end = g.path[Math.min(g.pathIdx, g.path.length - 1)];
  if (Math.hypot(g.anchor.x - end[0], g.anchor.z - end[1]) >= 1.5 ||
      !g.units.some((u) => fighting(u) && !u.gone && !u.noTarget && !u.downed &&
        Math.hypot(u.pos.x - end[0], u.pos.z - end[1]) < 5)) return;
  if (g.pathIdx < g.path.length - 1) g.pathIdx++;
  else { const deploy = g.onArrive; g.onArrive = null; deploy(g); }
}
// 11/18 15:45 持ち主 クラウド（岩村）：口へ着いた組（要と先頭が口で onArrive）の後れが、口から五十歩下の山道で
//   的も行き先も無く六十秒立っていた（見回り k365-cloud-32・act bot 91秒 (-13,-10)・140秒 (21,-66)）。
//   着いた後も、口から十四歩より遠く的の無い者は九十九折りの次の折れへ歩かせる（直に寄せると切岸に詰まる）。
function catchUp(rt, H, g, at) {
  if (!g || g.routed || g.order === 'path' || !g.count || rt.t < (g.iwCatchAt ?? 0)) return;
  g.iwCatchAt = rt.t + 1;
  const road = H.up, ay = H.mouthY ??= rt.world.heightAt(at.x, at.z);
  for (const u of g.units) {
    // 11/18 22:55 持ち主 クラウド（岩村）：act bot 2226・2228 の 107〜111秒、柵の際 (-13,-10) の二人が三十五〜四十三歩先の城方の出撃を狙いに持ったまま
    //   行き先 (0,-16) で二十秒立った（狙いがあると下の「着いた事に」を飛ばしていた）。十二歩より遠い狙いは無い物として扱う
    const far = u.target && !u.atk && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 12;
    if (!fighting(u) || u.downed || (u.target && !far) || u.atk) continue;
    if (Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 14 && Math.abs(u.pos.y - ay) < 3) continue;
    // 11/18 20:35 持ち主 クラウド（岩村）：本人が山道を下りて後れの者の脇に立つと、ここで毎秒 moveTo と aiT を上書きするため
    //   その者は本人を狙う考えが回らず、三歩半の内で六秒以上立っていた（act bot 144秒・大島杢之助の手）。
    //   本人が八歩の内・同じ高さなら道へ送らず、考えをすぐ回して本人に打ちかからせる。
    const PU = rt.player?.u;
    if (PU?.alive && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 8 && Math.abs(u.pos.y - PU.pos.y) < 2.5) { u.moveTo = null; u.aiT = 0; continue; }
    let best = Infinity, next = road.length - 1;
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i], dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz;
      const t = len ? Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / len)) : 0;
      const d = Math.hypot(u.pos.x - a[0] - dx * t, u.pos.z - a[1] - dz * t);
      if (d < best) { best = d; next = i; }
    }
    let q = road[next];
    if (Math.hypot(u.pos.x - q[0], u.pos.z - q[1]) < 2 && next < road.length - 1) q = road[next + 1];
    // 道から外れた段の縁（z -66 の東）で歩けず四秒動かない者は、本人から四十歩より遠ければ道の上の一番近い所へ寄せる（act bot 15:48 の流しで 143〜472秒 立った）
    const moved = u.iwCatchP ? Math.hypot(u.pos.x - u.iwCatchP.x, u.pos.z - u.iwCatchP.z) : 9;
    if (moved > 1) { u.iwCatchP = { x: u.pos.x, z: u.pos.z }; u.iwCatchN = 0; } else u.iwCatchN = (u.iwCatchN || 0) + 1;
    const P = rt.player?.u?.pos;
    if (u.iwCatchN >= 4 && P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 40) {
      const a = road[next - 1], b = road[next], dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / len));
      // 一息で飛ばさない（act bot「兵が一息で飛んだ」）：一秒に一歩半ずつ道へ寄せる
      const ex = a[0] + dx * t - u.pos.x, ez = a[1] + dz * t - u.pos.z, ed = Math.hypot(ex, ez) || 1, st = Math.min(1.5, ed);
      u.pos.x += ex / ed * st; u.pos.z += ez / ed * st; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      u.iwCatchN = 3; u.iwCatchP = { x: u.pos.x, z: u.pos.z };
    }
    // 11/18 16:50 持ち主 クラウド（岩村）：口から十五歩の柵の際 (-13,-9) で、口へ歩けず行き先のまま二十秒立つ者がいた（act bot 85秒・前の回の残り①）。
    //   口と同じ高さで二十歩内なら、四秒動けなければ着いた事にしてその場で構えさせる。
    // 11/19 04:50 持ち主 クラウド（岩村）：act bot 0434 の 128秒、(-13,-10) の者が moveTo を外されても次の考えで持ち場 (0,-16) を取り直し二十秒立った。
    //   十二歩内に敵がいなければ考えを一秒半止め、その場で構えたままにする（敵が寄れば次の回で考えが回る）
    if (u.iwCatchN >= 4 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 20 && Math.abs(u.pos.y - ay) < 3) {
      u.moveTo = null; if (far) u.target = null;
      if (!u.target && !rt.army.nearestEnemy(u, 12, (o) => !o.fleeing)) u.aiT = 1.5;
      continue;
    }
    if (far) u.target = null;
    u.moveTo = { x: q[0], z: q[1] }; u.aiT = 1.2;
  }
}
// 昼の敗走も、登って来た九十九折りを城へ戻る。直進では切岸に詰まる。
// 各兵が今いる道の区間から先へ進め、麓や通過済みの折れへ飛ばさない。
function retreatRoad(g, road, only = null) {
  g.fleePath = road;
  for (const u of g.units) {
    if (!u.alive || only && u !== only) continue;
    let best = Infinity, next = 0;
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i], dx = b[0] - a[0], dz = b[1] - a[1];
      const len = dx * dx + dz * dz;
      const t = len ? Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / len)) : 0;
      const d = Math.hypot(u.pos.x - a[0] - dx * t, u.pos.z - a[1] - dz * t);
      if (d < best) { best = d; next = i; }
    }
    u.fleePathIdx = next;
  }
}
function rout(g, road) {
  retreatRoad(g, road);
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.focus = null; g.fleeDir = { x: 0, z: -1 };
  for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.aiT = 0; }
}

// K712（12/05 kaito2 毎時二）：日暮れに昼の間休ませた夜討ち勢が口の下（本人の4〜18m）へ急に現れていた。
//   ctx.stage(rt, g) が false を返す手は、出せる所（本人の六十m 外・画面の外）が空くまで闇に伏せたまま待ち、0.5秒ごとに見直す。
//   関数を返す手は戻した後にそれを呼ぶ（遠い所から待ち場まで歩かせる）。四十秒たっても出せない手と、戦を出る時（force）は元の所へ戻す
function restoreNight(rt, H, force = false) {
  if (H.nightAt == null) H.nightAt = rt.t;
  force = force || rt.t - H.nightAt > 40 || !rt.flags || rt.flags.ending;
  let wait = false;
  for (const g of H.hidden || []) {
    const saved = g?.iwDayPark;
    if (!saved) continue;
    let go = null;
    if (!force && H.ctx?.stage) { try { go = H.ctx.stage(rt, g); } catch (e) { console.error(e); go = null; } }
    if (go === false) { wait = true; continue; }
    g.order = saved.order; g.noAI = saved.noAI; g.noHunt = saved.noHunt;
    g.aggro = saved.aggro; g.seekRange = saved.seekRange;
    delete g.iwDayPark;
    for (const u of g.units) {
      rt.army.units.push(u);
      u.noTarget = u._iwDay; delete u._iwDay;
      if (u.mesh && u.alive) u.mesh.visible = true;
    }
    if (typeof go === 'function') go();
  }
  H.nightWait = wait;
  if (wait) rt.after(0.5, () => restoreNight(rt, H), true);
}

// 手を本人の所へ『行け』で下ろし、着いたら『かかれ』
function seek(g, p, H, rt) {
  g.fixed = false; g.order = 'move'; g.dest = { x: p.x, z: p.z }; g.path = null; g.focus = null; g.march = false; g.keepMoveOrder = false; g.noEngage = false;
  for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
  g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; };
  // K1489：本人が六m より上に居る時は、切岸へ真っ直ぐ向かわせず登城道を口まで登らせる（切岸の下で六百秒 行き来して、誰も来なかった。?k1489=0 で前）
  const c = g.center(), low = g.units.find((u) => fighting(u));
  if (K1489 && c && low && p.y - low.pos.y > 6) {
    let k = 0, bd = 1e9; H.up.forEach((q, i) => { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < bd) { bd = d; k = i; } });
    g.order = 'path'; g.path = [...H.up.slice(k), [MOUTH.x, MOUTH.z]]; g.pathIdx = 0; H.awSeekAt = rt.t + 40;
  }
}

// 夜討ち勢は元の場所で待機し、昼の戦闘・押し合いの計算には入れない。
export function tick(rt, hidden = []) {
  const F = rt.flags, H = F.iwHiru;
  // 昼が済んだ後も、口へ着いた組の後れは道沿いに口へ寄せる（夜の段の間 山道の段の縁に立ったまま残っていた）
  // 12/20 02:50 UTC クラウド岩村の持ち主（act bot --mobile 描かず 0236 の POSLOG：麓から口へ戻した組『柵の外へ出た河尻の足軽』は要が口で onArrive した後、
  //   後れの者が口の二十m 下の切岸 (5,−40) で行き先 (20,−34) のまま 188〜245秒立ち、192秒に八人が一点に重なる★★）：昼の口の守り（段④⑤）の間も後れを道沿いに口へ寄せる。?k1220iw4=0 で前
  if ((H?.done || !K1220IW4_OFF && H?.s >= 4) && !F.ending && H.up) for (const g of H.help || []) catchUp(rt, H, g, MOUTH);
  if (!H || H.done || F.ending) return;
  // 12/12 15:55 UTC クラウド岩村の持ち主（act bot --mobile 描かず 1546・1548・1549・1551 の四本とも昼の段 220〜318秒で倒れ・討ち取り0〜1）：
  //   口の前で城方の出撃・大島杢之助の手に前と脇から囲まれ、一太刀三十一で命 110→21。有岡・長久手と同じく、命が半分を切った間だけ
  //   城方の手の本人への刃を六割に（数・寄せ・味方への刃は同じ。命が七割へ戻れば元へ）。?k1212iw19=0 で前
  const P0 = rt.player?.u;
  if (P0?.alive && !IW_OFF.k1212iw19) {
    // 12/12 18:05 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1756 の二本：大島杢之助の手二十人に口の下 (10,−36) で掛かられ、侍37・足軽31 の二太刀で
    //   二秒に五十二、十二秒で 110→11。半分を切るのを待つと間に合わない）：七割半を切った間から六割に（九割へ戻れば元。?k1212iw21=0 で前の半分・七割）
    const k21 = !IW_OFF.k1212iw21;
    const low = P0.hp < P0.maxHp * (k21 ? 0.75 : 0.5), ok = P0.hp > P0.maxHp * (k21 ? 0.9 : 0.7);
    for (const g of rt.army.groups) {
      if (!g || g.team === P0.team || (g.name !== '城方の出撃' && g.name !== '城方の二の手' && g.name !== '大島杢之助の手')) continue;
      if (low && !g._iwLow) { g._iwLow = true; g._iwLow0 = g.dmgMultPlayer; g.dmgMultPlayer = (g.dmgMultPlayer ?? g.dmgMult ?? 1) * 0.6; }
      else if (ok && g._iwLow) { g.dmgMultPlayer = g._iwLow0; delete g._iwLow; delete g._iwLow0; }
    }
  }
  // 12/12 17:45 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1601 の 245秒：口の前の本人の六m 内に敵十五人・大島杢之助の手は攻め十九人が
  //   一人に群がり、本人は刃を振る間も無く倒れた）：城方の三つの手で本人を狙うのは四人まで。あぶれた者は本人の十m 内の味方
  //   （口を固める侍・組の者）へ向け、味方が居なければ本人の八m 外で順を待つ（数・寄せ・一太刀は同じ。口の前は乱戦のまま）。?k1212iw20=0 で前
  if (P0?.alive && rt.t >= (H?.mobAt ?? 0) && !IW_OFF.k1212iw20) {
    H.mobAt = rt.t + 0.5;
    const on = [];
    for (const g of rt.army.groups) {
      if (!g || g.team === P0.team || (g.name !== '城方の出撃' && g.name !== '城方の二の手' && g.name !== '大島杢之助の手')) continue;
      for (const u of g.units) if (u.alive && !u.downed && u.target === P0) on.push(u);
    }
    if (on.length > 4) {
      const d2 = (u) => (u.pos.x - P0.pos.x) ** 2 + (u.pos.z - P0.pos.z) ** 2;
      on.sort((a, b) => d2(a) - d2(b));
      for (let i = 4; i < on.length; i++) {
        const u = on[i];
        if (u.atk?.target === P0 || u.swing && !u.swing.done) continue;
        const foe = rt.army.nearestEnemy(u, 14, (o) => !o.isPlayer && !o.fleeing && !o.noTarget && !o.isStruct && !o.civ &&
          Math.abs(o.pos.y - u.pos.y) < 2 && Math.hypot(o.pos.x - P0.pos.x, o.pos.z - P0.pos.z) < 10);
        u.pullUntil = 0; u.mwOffUntil = rt.army.time + 4; u.watch = null; u.aiT = 1.5;
        if (foe) { u.target = foe; u.moveTo = null; continue; }
        // 向ける味方が居なければ、本人の八m 外で順を待つ（五m の内に群がらせない）
        const dx = u.pos.x - P0.pos.x, dz = u.pos.z - P0.pos.z, dl = Math.hypot(dx, dz) || 1;
        u.target = null; u.atk = null;
        if (dl < 8) u.moveTo = { x: P0.pos.x + dx / dl * 8, z: P0.pos.z + dz / dl * 8 };
      }
    }
  }
  // 11/18 18:40 持ち主 クラウド（岩村）：描かずの足跡で、号令「突撃」の組が麓の荷駄の護りの逃げる者を追って
  //   本人から七十m 先の城の登り口（z−100〜−110）まで下り、木戸の城兵に一人ずつ討たれ、夜討ちの前に組が尽きていた（act bot「突撃したが組が戦列を離れている」）。
  //   昼の間、本人から二十六m より離れた組の者は、逃げる敵や遠い敵を追わず本人の後ろへ戻る
  const P = rt.player.u;
  if (P?.alive && rt.t >= (H.sqLeashAt ?? 0)) {
    H.sqLeashAt = rt.t + 0.5;
    for (const g of rt.squadGroups || []) for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.isPlayer) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 26) continue;
      const t = u.target;
      if (t && !t.fleeing && Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z) < 20) continue;
      u.target = null; u.watch = null; u.atk = null; u.aiT = 1.2;
      u.moveTo = { x: P.pos.x - Math.sin(P.heading || 0) * 5, z: P.pos.z - Math.cos(P.heading || 0) * 5 };
    }
  }
  // 11/19 04:30 持ち主 クラウド（岩村）：act bot 0354 の 136秒、号令「突撃」の大島杢之助の手の足軽が本人の三歩半の内で狙いを持たず六秒立った（四回に一回ほど）。
  //   今の寄せ手の者が本人の四歩内・同じ高さで狙いも打ち込みも無ければ、本人を狙いに入れる（同時に打ち込む人数の決まりは共通の床が守る）
  if (P?.alive && !P.noTarget && H.g && !H.g.routed && rt.t >= (H.besideAt ?? 0)) {
    H.besideAt = rt.t + 0.5;
    for (const u of H.g.units) {
      if (!fighting(u) || u.downed || u.target || u.atk || u.type === 'busho' && u.mustLive && u.hp <= u.maxHp * 0.4) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 4 || Math.abs(u.pos.y - P.pos.y) > 2.5 ||
        rt.army.wallBetween(u.pos, -1, P.pos)) continue;
      u.target = P; u.watch = null; u.moveTo = null; u.aiT = 0.8;
    }
  }
  // 休ませる手が同じ間は、外した全兵の非表示を毎コマ設定し直さない。
  if (H.hidden !== hidden) for (const g of hidden) {
    if (!g) continue;
    // 遠方へ移して戻すと、夜の始まりに兵が数百歩飛ぶ。
    // 位置は変えず、昼だけ更新対象から外せば道も塞がず計算も増えない。
    if (!g.iwDayPark) {
      g.iwDayPark = { order: g.order,
        noAI: g.noAI, noHunt: g.noHunt, aggro: g.aggro, seekRange: g.seekRange };
      for (const u of g.units) {
        const i = rt.army.units.indexOf(u);
        if (i >= 0) rt.army.units.splice(i, 1);
        u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
      }
      g.order = 'hold'; g.noAI = true; g.noHunt = true; g.aggro = 0; g.seekRange = 0;
    }
    for (const u of g.units) {
      if (!u.alive) continue;
      if (u._iwDay === undefined) u._iwDay = !!u.noTarget;
      u.noTarget = true; if (u.mesh) u.mesh.visible = false;
    }
  }
  H.hidden = hidden;
  for (const g of H.help || []) march(rt, H, g);
  if (H.s >= 4) for (const g of H.help || []) catchUp(rt, H, g, MOUTH);
  const p = rt.player.u.pos, T = rt.t - H.at;
  // 新手は装束の手本から「守り」も写す。攻めの下知と食い違う守りを外し、山道は縦隊で通す。
  if (rt.t >= (H.reserveAt || 0)) {
    H.reserveAt = rt.t + 1;
    for (const g of rt.army.groups) {
      if (g.team !== rt.player.u.team || !(g._rsv || g.isReserve) || g.iwHiruReserve) continue;
      g.iwHiruReserve = true;
      g.guard = false; g.guardOn = false; g.noGuard = true; g.noAI = true;
      g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g._fitAt = 0;
    }
  }
  // 今の手への命中と、昼の戦いへの参加を分けて記録する。立って待つだけで任務を済ませない。
  const swing = rt.player.u.swing;
  const opponent = H.s === 2 ? H.esc : H.s === 5 ? H.g : null;
  if (opponent && swing?.target?.group === opponent && swing.res && swing.res !== 'miss') {
    H.fought = true;
    H.foughtDay = true;
  }
  // ① 本陣で信忠の下知
  if (H.s === 0) {
    if (near(p, HONJIN, 7)) {
      H.s = 1; H.at = rt.t;
      rt.say('織田信忠', '城へ兵糧を入れさせるな。夜も見張れ', 4.2);
      rt.after(4.6, () => rt.say('河尻秀隆', 'はっ。柵沿いに進み、物見の台の下へ集まれ', 3.4));
    }
    return;
  }
  // ② 物見の台の下から城を望む。麓に兵糧入れの小荷駄が見つかる
  if (H.s === 1) {
    if (T < 8) return;
    if (near(p, LOOK, 6)) {
      H.s = 2; H.at = rt.t; H.k89 = rt.stats?.kills || 0;
      rt.obj('main', GOALS[1], 'main', true);
      rt.say('河尻秀隆', '秋山虎繁と、信長様の叔母おつやの方が籠る城じゃ', 4);
      rt.after(4.4, () => rt.say('河尻秀隆', '囲み始めて五か月。城の兵糧も尽きかけておる', 3));
      rt.after(8, () => {
        if (F.ending || H.done) return;
        rt.say('物見', '麓の搦手道で、兵糧を城へ運んでおります！', 3.4);
        rt.after(3.6, () => rt.say('河尻秀隆', '組を連れて麓へ駆けよ。俵を城へ入れさせるな！', 3.2));
        H.help = sendDown(rt, H.down);   // 本人に近い味方の二組を九十九折りで麓へ下ろし、護りに掛からせる
        makeEsc(rt, H);
      });
    }
    return;
  }
  // ③ 麓の兵糧入れ。護りを崩すと人足は俵を捨てて城へ逃げる
  if (H.s === 2) {
    if (!H.esc) return;
    // 護りは荷駄のそばで受ける。坂の上の本人を追って折れの切岸へ集まらない。
    // 11/13 クラウドH：act bot で護りが本人を麓から十八m 上の坂まで追い、組から離れた本人を囲んで倒した。荷駄から十m を越えた護りは荷へ戻す
    // K1489：本人が麓の二十四m 内に合わせて四十秒居て一人も討てない時（段の縁で護りに届かず、護りも荷から離れない。前の作りでも六百〜八百秒止まった）は、護りの方から本人へ懸かる。?k1489=0 で前
    const mine89 = (rt.stats?.kills || 0) > (H.k89 || 0);
    if (K1489 && !mine89 && Math.hypot(p.x - KOMODA.x, p.z - KOMODA.z) < 24) H.k89T = (H.k89T || 0) + Math.min(0.1, rt.t - (H.k89At ?? rt.t));
    H.k89At = rt.t;
    const come = K1489 && !mine89 && H.k89T > 40;
    if (come && !(H.k89C > rt.t)) {
      H.k89C = rt.t + 3; const g = H.esc;
      g.noAI = false; g.fixed = false; g.stay = false; g.order = 'attack'; g.focus = rt.player.u; g.seekRange = Math.max(g.seekRange || 0, 45); g.aggro = Math.max(g.aggro || 0, 24);
      for (const u of g.units) if (u.alive && u.type !== 'porter') u.moveTo = null;
    } else if (!come && H.k89C) { H.k89C = 0; H.esc.focus = null; }
    if (!come) for (const u of H.esc.units) if (fighting(u) && u.type !== 'porter' && !u.downed && Math.hypot(u.pos.x - KOMODA.x, u.pos.z - KOMODA.z) > 10) {
      u.target = null;
      u.moveTo = u.iwKomodaReturn || (u.iwKomodaReturn = { x: KOMODA.x, z: KOMODA.z });
    }
    // 11/14 クラウドゆ act bot：味方の二組より先に麓へ着いた本人が護りに一太刀二割五分〜三割で続けて斬られ67秒で倒れた（組の dmgMult は共通の床で効かない）。
    //   命が六割を切った間は、本人へ同時に打ち込む護りを一人までにする（味方の組が着くまでの間）
    // 11/16 クラウドす：act bot が組より先に麓へ着くと、命が六割へ落ちる前の二人掛かりで55秒で倒れていた（11/16 02:20）。
    //   下ろした味方の組が荷駄から十五m へ着くまでは、命に関わらず一人までにする（出だしを緩める）
    // 一度来た味方が倒れたり退いた後も「援護あり」にしない。
    // 切岸の上や転倒中の兵では、麓で一人になった本人を守れない。
    H.komodaY ??= rt.world.heightAt(KOMODA.x, KOMODA.z);
    // 12/19 17:30 UTC クラウド岩村の持ち主（act bot --mobile 描かず 1231 の護りの一人ずつの記録：本人が麓の二十m 上を下りる間に、本人の組と
    //   「柵の外へ出た河尻の足軽」が先に麓へ着き、槍と鉄砲で護り七人のうち五人を討って、本人の討ち取り0のまま段が進んだ。12/06「任務は本人がやらないと進まない」）：
    //   護りは本人でない兵の刃を一割五分（本人が麓の十四m 内に来た後は三割五分）に、本人が来るまでは味方の鉄砲で一発で倒れず傷を四で割る（共通の npcTakeMult・gunGuard）。?k1219iw7=0 で前
    // K368（kaito 11/18・12/23「同時に打ってくる敵は3人まで、これなし」）：麓でだけ三人に絞っていたのを外した。共通の既定（四人）のまま。
    const left = standing(H.esc, true);
    // 12/24 20:10 UTC クラウド岩村の持ち主（K1452・テスター 12/25 b12：段2 のまま 21分「敵も兵糧運びも来ず」敗北。行き先の矢印は左右に入れ替わるだけ）：
    //   本人が麓の上の切岸に留まる間に、下ろした味方の組が一割五分の刃でも長い間に護りを残り二人以下まで討ち、本人は麓の十八m に届かず段が進まなかった。
    //   ①本人が麓の十四m に来るまでは、残り三人からの護りは本人でない兵の刃と弾を受けない（本人が崩す相手を残す）
    //   ②護りが崩れた（残り二割五分以下）後は、麓の二十八m 内・高さ六m 内に下りた本人で次へ渡す。?k1224iw8=0 で前
    const keep = !K1224IW8_OFF && left <= Math.ceil(H.escN * 0.25) + 1;
    if (!K1219IW7_OFF) {
      const by = near(p, KOMODA, 14);
      H.esc.npcTakeMult = by ? 0.35 : keep ? 0 : 0.15;
      H.esc.gunGuard = by ? 0 : keep ? 1e6 : 4;
    }
    progress(rt, H, `麓の小荷駄へ。護りを崩せ（${H.escN - left}／${H.escN}）`);
    // 待ち時間では兵糧入れを止めた事にしない。護りを実際に崩し、麓へ出た本人が確かめる。
    // 11/10 クラウドの流し（携帯の bot）：槍衾で構えた護りに突きが通らず、麓で千秒斬り合って日が暮れなかった。
    //   本人が護りに攻撃を当て、九十秒で一人でも崩したか、百五十秒戦えば残る護りも退く。
    // 麓を離れた時間を受け止めた時間へ足さない。戻っただけで護りを退かせない。
    if (near(p, KOMODA, 18)) H.komAt ??= rt.t;
    else H.komAt = null;
    const komT = H.komAt == null ? 0 : rt.t - H.komAt;
    // 11/13 MB係四：下ろした味方の二組と共に戦うので、麓で九十秒（一人崩せば四十五秒）で護りは退く（act bot：この段に 640 秒かかった）
    // 11/14 imac-own4 描かずの通し：麓の坂は急で、本人と護りの高さが三m 以上違い、bot も護りも刃を交えず五百秒が過ぎた。
    //   麓に二分居続けたら、下ろした味方の組と押した事にして護りは退く（K203 立つだけでも物語は進む）。
    const worn = H.fought && (komT > 90 || komT > 45 && left < H.escN) || komT > 90 || rt.t - H.at > 110;   // 11/18 長さ合わせ：150→110   // 11/16 p100：120・240→90・150（昼の段が四分を越えた）
    // 12/11 kaito_play_1211 の17「任務が自分は何もしていないのに勝手に終わる」：麓へ下りない本人では、時の切り（百十秒・二百秒）で兵糧入れを止めた事にしない。
    //   本人が麓の小荷駄の十八m 内に居て、護りへ打つか九十秒そこで味方と押した時だけ進む（?k1211iw=0 で前）。
    if (!K1211IW_OFF) {
      const mine = H.fought && (komT > 90 || komT > 45 && left < H.escN) || komT > 90;
      const broke = left <= Math.ceil(H.escN * 0.25);
      const foot = near(p, KOMODA, 18) || !K1224IW8_OFF && broke && near(p, KOMODA, 28) && Math.abs(p.y - H.komodaY) < 6;
      if (!foot || !broke && !mine) return;
      if (!ownSince(rt, 'iw-esc', H.k89, [H.esc])) return;   // K1489・K1497：麓に立っているだけでは済まない。本人が護りを一人討つまで（?try=1 の裏・?k1489=0 で前）
    } else
    if (left > Math.ceil(H.escN * 0.25) && !worn || !near(p, KOMODA, 18) && rt.t - H.at < 200) return;   // 11/18 ヤ三：麓へ寄らない本人でも200秒で進む（act bot が (1,-16) で止まり段②が260秒）
    rout(H.esc, H.ctx.retreat || H.ctx.road);
    H.esc.npcTakeMult = null; H.esc.gunGuard = 0;
    H.s = 3; H.at = rt.t; H.fought = false;
    rt.say('足軽', '人足が俵を捨てて逃げたぞ！', 2.6);
    // 11/18 14:45 持ち主 クラウド：act bot の記録で本人の組が麓の荷駄の斬り合い（99秒ごろ）で組ごと崩れ（routed）、夜討ちでも号令に付かなかった（組全体の敗走は共通の立て直しが戻さない）。
    //   荷駄を止めた勝ちの所で、傷の浅い逃げた者は得物を取り直して本人の組へ戻る（深手・得物を捨てた者は戻さない）。
    for (const g of rt.squadGroups || []) {
      if (!g.count) continue;
      let back = 0;
      for (const u of g.units) {
        if (!u.alive || u.gone || !u.fleeing || u.woundOut || u.rearWound || u.dropped || u.wpnKind === 'none' || u.downed || u.hp < u.maxHp * 0.35) continue;
        u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
        u.squadRallyTo = null; u.squadRallySince = null; u.moveTo = null; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.8;
        back++;
      }
      if (back || g.routed) { g.routed = false; g.wavered = false; g.morale = Math.max(g.morale, 60); if (g.order === 'flee') g.order = 'follow'; }
    }
    rt.after(3, () => {
      if (F.ending || H.done) return;
      try { sfx('taiko', 0.9); } catch (e) { /* なし */ }
      rt.say('物見', '城の木戸が開いた！　城兵が打って出ます！', 3);
      rt.after(3.2, () => rt.say('河尻秀隆', '麓で囲まれるな。柵の口まで退け！', 3));
      H.s = 4; H.at = rt.t;
      for (const g of H.help || []) walk(rt, g, H.up, MOUTH);   // 麓へ下ろした組も柵の口へ戻す
      // 11/18 持ち主 クラウド（岩村）：「退け」の下知の後も本人の組が「突撃」のまま坂の中ほど（z−56）で打って出た城方と斬り合い、
      //   本人が口へ戻った後に組が尽きた（描かずの足跡 153〜193秒）。退きの下知で本人の組も本人に付いて口へ戻る
      for (const g of rt.squadGroups || []) if (g.count && g.order === 'attack') {
        g.order = 'follow'; g.focus = null;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer) { u.target = null; u.watch = null; u.aiT = 0.3 + Math.random() * 0.5; }
      }
      rt.objProgress('main', '山道を戻り、柵の口で城方を迎えよ');
    });
    return;
  }
  if (H.s === 3) return;
  // ④ 柵の口まで退くと、城方の出撃が口の前の野へ寄せる
  if (H.s === 4) {
    // 11/18 16:30 持ち主 クラウド（岩村）：口に着いてから一の手を出すと、一つ目の折れ（z -60）から口まで七十歩を登る間（81〜113秒）本人が口で三十秒ひとりだった。
    //   本人が一つ目の折れより上へ登ったら、すぐ後ろ（下の折れ）から一の手を打って出させる（「城方が打って出ます」の通り、退く本人を追って登る）。
    // 12/24 05:00 UTC クラウド岩村の持ち主（K1223IW9 の作り直し・台帳 12/24 04:20 の行）：本人が口に着いてから一の手が来るまで約四十〜六十秒 敵0で待っていた。
    //   木戸の開き（段の始め）で出すと本物の兵が長く居て重さの帳の外（95% +13%）だったので、本人が中ほど（z−88）より上へ登ってから出し、
    //   本人がまだ口の下（z−52 より下）に居る間は列の誰かが本人の二十四m 内に来たらその場で待たせる。口へ着く頃に追い付く（?k1223iw9=0 で前）
    if (!K1223IW9_OFF && !H.g1e && rt.t - H.at > 1 && p.z > (K1226IWPM_OFF || H.pre?.[0] ? -88 : -45)) H.g1e = sally(rt, H, 1);
    if (H.g1e && H.g1e.count && !H.g1e.routed) {
      let dm = 1e9;
      for (const u of H.g1e.units) if (u.alive && !u.gone) dm = Math.min(dm, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
      if (!(p.z < -52 && dm < 24)) march(rt, H, H.g1e);
    }
    if (near(p, MOUTH, 10) || rt.t - H.at > 2 && p.z > -52 && p.z < MOUTH.z + 4) {
      H.s = 5; H.at = rt.t;
      try { sfx('toki', 0.8); } catch (e) { /* なし */ }
      H.g = H.g1e && H.g1e.count && !H.g1e.routed ? H.g1e : sally(rt, H, 1); H.g1e = null; H.n = H.g.units.length + (H.g.iwQueued || 0); H.wave = 1; H.wt = rt.t;
      // 口を守る味方の槍（足軽十人）
      H.ally = allyGroup(rt, { faction: 'oda', name: '柵の口の槍組', fixed: true, noGuard: true, anchor: { x: MOUTH.x, z: -2 }, facing: Math.PI, width: 10, formation: 'line', aggro: 8, seekRange: 12 },
        [{ type: 'ashigaru', n: 10, o: { flag: 'oda' } }]);
      countForce(rt, H.ally, true);
      H.ally.order = 'move'; H.ally.dest = { x: MOUTH.x, z: MOUTH.z + 2 }; // 11/18 クラウド岩村：口の槍組が三十歩先まで駆け出て寄せ手を先に討ち、act bot は昼の段（178秒）で一人しか斬れなかった。
      //   槍組は口の前で槍衾を組んで受ける（十二歩）。寄せ手は口まで来て、本人と槍組が並んで斬り合う。
      H.ally.onArrive = (q) => { q.order = 'attack'; q.seekRange = 12; q.aggro = 8; };
      rt.say('河尻秀隆', '槍をそろえよ。柵の口で受け止める！', 3);
    }
    return;
  }
  if (!H.g) return;
  if (H.k89w !== H.wave) { H.k89w = H.wave; H.k89 = rt.stats?.kills || 0; }
  // 後列が折れで遅れても、口に着いた先頭まで全員の到着を待たせない。
  // 途中の角では隊を開かず、最後の寄せ先に要と実兵が着いてから攻める。
  march(rt, H, H.g);
  // 12/05 クラウド岩村の持ち主：一の手が崩れてから三の手が遠い登城道（K712 の七十m 外）を登って口に着くまで、口に寄せが一人も無い間が約三十五秒あった
  //   （描かずの足取り 131〜165秒）。一の手が四割を討たれるか出て五十秒経ったら、三の手を先に遠くから歩かせ始め、一の手が退く頃に坂へ届かせる。?pre3off で前のまま
  if (H.wave === 1 && !H.pre3 && !/pre3off/.test(globalThis.location?.search || '') && (standing(H.g) <= Math.ceil(H.n * 0.6) || (K1212IW17_OFF ? rt.t - H.wt >= 50 : H.arrW === 1 ? rt.t - H.arrAt >= 20 : rt.t - H.wt >= 75))) H.pre3 = sally(rt, H, 3);
  // 12/24 11:40 UTC クラウド岩村の持ち主（K1224IW7・?k1224iw7=0 で前）：act bot --mobile 描かず 1058・1059・1106 の三本が段2 の 242〜267秒に倒れた
  //   ＝先に歩かせた三の手（大島杢之助の手）が、一の手がまだ三割五分を割らずに口で斬り合う間に口へ着き、本人が二つの手に同時に掛かられた。
  //   一の手が残る間は、三の手の誰かが本人か口の三十四m 内へ来たらその場で待たせ（共通の合図の待ち signalUntil）、一の手が退いてから登らせる（数・刃・出所は同じ）
  if (!K1224IW7_OFF && H.wave === 1 && H.pre3 && H.pre3.order === 'path' && H.pre3.count && !H.pre3.routed && standing(H.g) > Math.ceil(H.n * 0.35)) {
    let dm = 1e9;
    for (const u of H.pre3.units) if (u.alive && !u.gone) dm = Math.min(dm, Math.hypot(u.pos.x - p.x, u.pos.z - p.z), Math.hypot(u.pos.x - MOUTH.x, u.pos.z - MOUTH.z));
    if (dm < 34) H.pre3.signalUntil = (rt.army.time || 0) + 0.6;
  }
  // 12/12 14:05 UTC（同上 1358）：一の手も三の手も遠くから出るので、出て五十秒で三の手を出すと二つが同時に着き、本人が二十人に掛かられて倒れた。
  //   三の手は一の手が口（か本人）に着いて二十秒後から（着かない時は出て七十五秒）。?k1212iw17=0 で前
  // 11/19 05:40 持ち主 クラウド：act bot 0523 の記録で、三の手が着いて斬りかかる間、本人は口の二十五歩下 (3,-40) で味方の支え0の孤立と見て
  //   構えて立つだけ（討ち取り0〜2・二十秒）。口の槍組は口に残っていた。寄せが着いて本人が口から下りて受ける時は、槍組も本人の三歩後ろへ続いて並ぶ。
  // 11/19 08:30 持ち主 クラウド（岩村）：act bot 0751 で三の手（大島の手）がまだ登る間に本人が口の二十歩下へ下り、十五人に一人で掛かられた
  //   （槍組は寄せが着く＝attack まで口に残っていた）。本人の十六歩内へ寄せ手が来たら登る間でも槍組を下ろし、本人の一歩半後ろ＝横に並べる。
  const engaged = H.g.order !== 'attack' && H.g.units.some((u) => fighting(u) && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 16);
  if (H.ally && (H.g.order === 'attack' || engaged) && rt.t >= (H.allyFollowAt ?? 0)) {
    H.allyFollowAt = rt.t + 2;
    const dm = Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z);
    if (dm > 9 && dm < 28 && rt.player.u.alive) {
      const k = (engaged ? 1.5 : 3) / dm, dest = { x: p.x + (MOUTH.x - p.x) * k, z: p.z + (MOUTH.z - p.z) * k };
      if (!H.ally.dest || Math.hypot(H.ally.dest.x - dest.x, H.ally.dest.z - dest.z) > 4) {
        H.ally.order = 'move'; H.ally.dest = dest;
        H.ally.onArrive = (q) => { q.order = 'attack'; q.seekRange = 8; q.aggro = 8; };
      }
    }
  }
  const left = standing(H.g), holding = near(p, MOUTH, 27);   // 11/18：坂の口の前（二十歩下の折れ）で受けても口を守った事にする
  progress(rt, H, `柵の口で城方の${H.wave}の手を防げ（${H.n - left}／${H.n}）`);
  // 岩や折れで後列が止まっても、口を守った戦を永久に続けない。
  // 長引いた寄せは下知で退く。本人が口を離れたままでは次へ渡さない。
  if (!holding) H.holdAt = null;
  else if (H.holdAt == null) H.holdAt = rt.t;
  // 11/10 クラウドの流し（携帯の bot）：寄せ手が山道の岩や折れで止まり、口の前に一人も来ないまま本人が二百秒待った。
  //   昼の戦いに本人が加わった後、口を守っても寄せ手が来なければ、その寄せへ退く下知を出す。
  //   今の手への命中を必須にすると、全員が折れで止まった時には救済自体が働かない。
  // 切岸の下や柵の向こうの兵は、口へ届いた寄せに数えない。
  const mouth = H.mouth || (H.mouth = { ...MOUTH, y: rt.world.heightAt(MOUTH.x, MOUTH.z) });
  const close = H.g.units.some((u) => fighting(u) && !u.gone && !u.noTarget &&
    Math.hypot(u.pos.x - MOUTH.x, u.pos.z - MOUTH.z) < 25 && Math.abs(u.pos.y - mouth.y) < 4 &&
    !rt.army.wallBetween(mouth, -1, u.pos) && !rt.army.terrainBlocks(mouth, u.pos));
  // 11/18 夜50-29：描かずの流しで、一の手も三の手も一つ目の折れ（z -56）から登る途中で、出て三十秒の『口に寄せが来ない』退きに掛かり、
  //   本人と一度も刃を交えずに退いていた（口で六十秒待つだけ＝斬り合う相手が少ない）。列が道を登っている間は『来ない』に数えない。
  const climbing = H.g.order === 'path' && !!H.g.onArrive;
  // 12/12 14:05 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1358-2）：口から下りた本人へ寄せ手が口の二十六m 下 (8,−41) で斬りかかると、
  //   『口に来ない』に数えられ、刃を交えて十五秒で退いていた。本人の十二m 内で戦う寄せ手が居れば、口へ来た手と同じに扱う（?k1212iw17=0 で前）
  const atMe = !K1212IW17_OFF && H.g.units.some((u) => fighting(u) && !u.gone && !u.noTarget && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12);
  if (close || atMe || !holding || climbing) H.farAt = null; else H.farAt ??= rt.t;
  // 二十五歩以内で止まった手も、今の手への命中を待ち続けない。
  // 昼の戦いに加わり、口を守り続けた本人には百五十秒で退く下知をつなぐ。
  // 11/16 p100：act bot で昼が234秒・討ち取り5＝寄せ手を斬り込ませ（aggro 8）、手の間16→8秒、退く時150→100・90→60秒
  // 12/12 14:00 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1341・1352：K712 で七十m 外から出た一の手が口へ着くまで約五十秒かかり、
  //   「出てから六十秒・口で二十秒」の退きが着いた途端に効いて、本人と一度も刃を交えずに退いた＝昼の段の討ち取り0〜2）：
  //   口で守り続けた時の退き（百秒・六十秒の二つ）は、その手が口の二十五m 内へ着いた時から数える（着かない手は出て四十五秒後から）。
  //   『口に来ない』退き（farAt の二つ）は今まで通り出た時から。?k1212iw17=0 で前
  if ((close || atMe) && H.arrW !== H.wave) { H.arrW = H.wave; H.arrAt = rt.t; }
  const wt = K1212IW17_OFF ? H.wt : H.arrW === H.wave ? Math.max(H.wt, H.arrAt) : H.wt + 45;
  // 12/23 クラウド岩村の持ち主（act bot --mobile 描かず 0136 の POSLOG：一の手は七十m 外の登城道から出て九十秒かけて口の二十四m 下 (7,−41) まで登ったが、
  //   着く前に『出て四十五秒＋六十秒』の退きが掛かり、刃を交えずに 171秒で退いた）：列が道を登っている間は、出て百七十秒まで口で守る退き（下の一つ目と三つ目）を掛けない。?k1223iw2=0 で前
  const upHold = !K1223IW2_OFF && climbing && rt.t - H.wt < 170;
  const exhausted = !upHold && H.foughtDay && rt.t - wt >= 100 && H.holdAt != null && rt.t - H.holdAt >= 30 ||
    H.foughtDay && rt.t - H.wt >= 40 && H.farAt != null && rt.t - H.farAt >= 25 ||
    // 11/14 imac-own4：刃を交えないまま口で待つ本人にも、一つの手は九十秒で退く（三手で昼が六分を越えない）
    !upHold && rt.t - wt >= 60 && H.holdAt != null && rt.t - H.holdAt >= 20 ||
    // 11/18 クラウド kaito2（司令塔「岩村で bot が50秒立ち止まる」）：三の手が数人で崩れ、口の前に寄せ手がいないまま本人が手から六十秒待った（106〜186秒）。口に寄せが来ていなければ手から三十秒・空いて十五秒で退く
    rt.t - H.wt >= 30 && H.farAt != null && rt.t - H.farAt >= 15;
  // 12/24 11:00 UTC クラウド岩村の持ち主（act bot --mobile 描かず 1034-3・1047-2 の二本が段2『麓の兵糧運びを止め、柵の口を守れ』のまま 1280秒で〔失〕）：
  //   POSLOG（scratchpad pos7）で、本人は口の三十一m 下 (−5,−48) で大島杢之助の手の残り一〜二人と九百秒向き合い、手はもう三割五分を割って崩れていたが、
  //   本人が口の二十七m 内に居ない（holding でない）ため退きの下知も次の段も出ず、行き先のピンも出なかった（止まって戻る道が分からない）。
  //   手が三割五分を割った後、本人が口を三十秒離れたままなら、口を守った事にして退かせ次へ渡す（数・刃・刻限は同じ）。?k1224iw6=0 で前
  if (!holding) H.awayAt ??= rt.t; else H.awayAt = null;
  const brokeAway = !K1224IW6_OFF && !holding && left <= Math.ceil(H.n * 0.35) && rt.t - H.awayAt >= 30;
  // 12/25 08:50 UTC クラウド岩村の持ち主（act bot --mobile 0836：段2 で本人が口の五十m 下の切岸 (8,−65) に五百秒、今の手は三割五分を割らずに
  //   どこかで止まり、本人の二十五m 内に誰も来ず、口でもないので退きも次の手も出ず 1280秒〔失〕）：本人が口を四十五秒離れ、今の手の誰も本人の二十m 内に居ない間は、
  //   手を本人の所へ『行け』で下ろし、十四m 内で『かかれ』（段は本人が斬って進める＝K780。数・刃・刻限は同じ）。?k1225iwaw=0 で前
  if (!K1225IWAW_OFF && !holding && rt.t - H.awayAt >= 45 && left > 0 && !H.g.routed && rt.t - (H.awSeekAt ?? -9) >= 3) {
    H.awSeekAt = rt.t;
    if (!H.g.units.some((u) => fighting(u) && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20)) seek(H.g, p, H, rt);
  }
  // 今の手に本人が一度も刃を当てていない間は、手を退かせない。味方が先に討ち尽くさないように、残りが三割五分の近くになったら
  //   本人でない兵の刃と弾を通さず、本人が崩す相手を残す。寄せが口へ来ないまま止まった時は、遠くても印をその手の先頭へ向ける（pin の H.stall）。
  //   12/25 JPjoy ⑫の十五：「その日に一度でも当てたか」では麓の護りに一太刀当てた後は立つだけで退いた。今の手に当てたか（H.fought。手が替わる度に戻る）で見る。?k1225iwt=0 で前
  //   ただし詰まり（K1452：寄せ手が切岸・柵の向こうで止まり、どちらも届かない）は戻さない。麓で戦った本人へ、着いた手の誰も三m半の内へ
  //   三十秒届かなければ手を本人の所へ下ろし（立っていれば斬りに来る）、百二十秒届かなければ前の数え方（その日に当てていれば退ける）にする。
  if (H.g.units.some((u) => fighting(u) && !u.gone && !u.noTarget && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 3.5 &&
    Math.abs((u.pos.y || 0) - (p.y || 0)) < 2 && !rt.army.wallBetween(p, -1, u.pos))) H.reachAt = rt.t;
  const unreached = rt.t - (H.reachAt ?? (H.arrW === H.wave ? H.arrAt : H.wt + 90));
  if (!K1225IWT_OFF && H.foughtDay && !H.fought && unreached >= 30 && left > 0 && !H.g.routed && rt.t - (H.awSeekAt ?? -9) >= 10) {
    H.awSeekAt = rt.t; seek(H.g, p, H, rt);
  }
  const lost = K1886IW && unreached >= 60;   // 坂で味方と組み合ったままの残り（味方の刃は通さない）は口へ来られない。その時だけ味方に討たせてよい（退かせず、段も飛ばさない）
  const idle = !K1225IW_OFF && !(K1225IWT_OFF ? H.foughtDay : H.fought || H.foughtDay && unreached >= 120);
  // K1489：同じ手が二分半たっても片付かず、本人がこの手の間に一人でも討っていれば、口を離れていても守った事にして次へ渡す（口の下の切岸で五百秒。?k1489=0 で前）
  const long89 = K1489 && rt.t - H.wt > 150 && H.k89w === H.wave && (rt.stats?.kills || 0) > (H.k89 || 0);
  if (!K1225IW_OFF) {
    const keep = !lost && (idle || K1886IW && (rt.stats?.kills || 0) <= (H.k89 || 0)) && left <= Math.ceil(H.n * 0.35) + 1;
    H.g.npcTakeMult = keep ? 0 : null; H.g.gunGuard = keep ? 1e6 : 0;
    if (!idle) H.stall = false; else if (H.farAt != null && rt.t - H.farAt >= 15) H.stall = true;
    if (idle && left > 0 && !long89) return;
  }
  if (!long89 && ((!holding && !brokeAway) || left > Math.ceil(H.n * 0.35) && !exhausted)) return;
  if (!(K1886IW && !left) && !ownSince(rt, 'iw-w' + H.wave, H.k89w === H.wave ? H.k89 : rt.stats.kills, [H.g])) return;   // K1489：柵の口も、本人が寄せ手を一人討つまで次の手へ渡さない
  H.holdAt = null; H.farAt = null; H.reachAt = null; H.fought = false; H.stall = false;
  H.g.npcTakeMult = null; H.g.gunGuard = 0;
  rout(H.g, H.ctx.retreat || H.ctx.road);
  if (H.wave < 3) {
    // 11/18 長さ合わせ（クラウド kaito2・一戦4〜7分）：昼が三つの手で四分近く（act bot の岩村 約600秒）。二の手を飛ばし、一の手の次は侍大将の三の手へ
    const w = 3;
    rt.say('河尻秀隆', w === 2 ? '敵が退くぞ。次に備え、柵の口を守れ！' : '侍大将の旗じゃ。柵の口で迎え撃て！', 3.2);
    H.g = null;
    // K712：次の手は退きの下知と同時に、本人から遠い登城道から出して歩かせ始める（名乗りは今まで通り息が戻ってから）
    const next = H.pre3 && H.pre3.count && !H.pre3.routed ? H.pre3 : sally(rt, H, w);
    H.pre3 = null;
    // 11/19 07:30 持ち主 クラウド（岩村）：act bot 6回の昼の三の手で本人の討ち取り0。麓から口へ駆け登る間に気力が一桁まで落ち、
    //   大島の手が寄る間ずっと避けるだけだった（POSLOG docs/evidence_cloud_1119/iwamura_0700/）。手の間の六秒の後、
    //   本人の息が四割五分へ戻るまで（長くて八秒）侍大将の名乗りを待つ。人数・刃の重さは変えない。
    const breath = (k) => {
      if (F.ending || H.done) return;
      const pl = rt.player;
      if (k < 16 && pl?.u?.alive && pl.sta < (pl.maxSta || 100) * 0.45) { rt.after(0.5, () => breath(k + 1)); return; }
      release();
    };
    const release = () => {
      try { sfx('toki', 0.8); } catch (e) { /* なし */ }
      rt.say(w === 2 ? '物見' : '大島杢之助', w === 2 ? '二の手が坂を登ります。鉄砲衆もおります' : '岩村の意地を見せよ！　柵の口を破れ！', 3.2);
      H.g = next.count && !next.routed ? next : sally(rt, H, w); H.n = H.g.units.length + (H.g.iwQueued || 0); H.wave = w; H.wt = rt.t;
    };
    rt.after(6, () => breath(0));   // 11/19 手の間 8→6秒
    return;
  }
  // 三の手も崩れた。日が暮れて夜の段へ
  H.g = null; H.done = true;
  rt.unmark('iwHiru');
  rt.award((t) => { t.side.push('昼、麓の兵糧入れを止め、柵の口の前で城方の出撃を三度押し返した'); }, '城方の出撃を押し返した', MOUTH);
  rt.say('河尻秀隆', 'よう防いだ。日が暮れるぞ。篝火を絶やすな', 3.6);
  // 夜討ちでは口の槍組が今までどおり三十歩まで迎え撃つ（昼の口の受けだけ十二歩。夜まで狭いと本人が囲まれて倒れた）
  if (H.ally) { H.ally.order = 'move'; H.ally.dest = { x: MOUTH.x, z: -1 }; H.ally.seekRange = 30; H.ally.aggro = 30; H.ally.onArrive = (q) => { q.order = 'hold'; q.seekRange = 30; q.aggro = 30; }; }
  rt.after(6, () => {
    if (F.ending) { H.night = true; return; }
    restoreNight(rt, H);
    rt.world.setTime('night');
    // 本人と配下を陣内へ飛ばさない。夜の支度にある帰陣の道標で
    // 柵の口を歩いて通り、そのまま篝火へ向かう。
    H.night = true;
    try { H.ctx.done(); } catch (e) { /* なし */ }
  });
}

// 昼の段の bot：近い敵を突き、いなければ金の▼へ
function onRoad(path, p) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t) < 6) return true;
  }
  return false;
}
export function bot(b, inp, o) { bot0(b, inp, o); if (K1489) botUnstick(b, inp); }
function bot0(b, inp, { goTo, patientStrike }) {
  const p = b.player, u = p.u, H = b.flags.iwHiru;
  const road = H.s === 2 ? H.down : H.s === 4 ? H.up : null;
  // 今の任務の護り・寄せだけを持ち場で迎える。道外の別の備に隣接したまま
  // 突きを続け、麓へ戻る条件を満たせず刻限を迎えないようにする。
  const opponent = H.s === 2 && near(u.pos, KOMODA, 18) ? H.esc
    : H.s === 5 && near(u.pos, MOUTH, 18) ? H.g : null;
  const e = b.army.nearestEnemy?.(u, 18, (o) => !o.isStruct && !o.fleeing && !o.noTarget && o.alive &&
    !!opponent && o.group === opponent && !o.woundOut && !o.rearWound && !o.invuln &&
    (!road || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= 2.4 || onRoad(road, o.pos)) &&
    // 12/12 19:30 UTC クラウド岩村の持ち主（act bot --mobile 1904 の 290秒の倒れ：口の前の持ち場から寄せ手を追って二十一m 下の切岸 (11,−37) へ駆け下り、
    //   大島杢之助の手二十人に囲まれ八秒で 110→13）：口を守る段の追いは口から十二m まで（寄せ手は口へ来る。?k1212iw24=0 で前の二十五m）
    near(o.pos, H.s === 2 ? KOMODA : MOUTH, H.s === 2 ? 10 : IW_OFF.k1212iw24 ? 25 : 12) &&
    Math.abs(o.pos.y - u.pos.y) < (H.s === 2 ? 4.5 : 3) && !b.army.wallBetween(u.pos, -1, o.pos) &&   // 11/18 持ち主 クラウド：麓への道は急で、四〜五歩下の護りは三m 低い。寄れば届くので麓では四m半まで寄りに行く（折れで四十秒止まった）
    !b.army.terrainBlocks(u.pos, o.pos));
  // K1489：麓の護りも同じ。三m 余で二十秒向き合って一人も討てない時（段の上で刃が届かない）は、二十秒は印へ歩いて向きを変える（八百秒 立ったまま終わった）
  { const k = b.stats?.kills || 0, c = e && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3.2; if (!c || k !== H.botEk) { H.botEk = k; H.botEt = b.t; } else if (K1489 && b.t - H.botEt > 20) { H.botEt = b.t + 20; H.botEgo = b.t + 20; } }
  if (e && !(b.t < H.botEgo)) {
    H.botHold0 = null;
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    inp.runHeld = d > 6;
    if (d > 2.4) goTo(p, inp, e.pos.x, e.pos.z, 2);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d < 3.2) patientStrike(p, inp, e, d);
    return;
  }
  // 12/12 19:30 UTC クラウド岩村の持ち主（act bot --mobile POSLOG 1919・1919-2：印が寄せ手の先頭を指して口の二十三m 下 (8,−39) まで下りると、
  //   上の「口から十八m の内」を外れて敵を選ばず、大島杢之助の手二十人の中で構えたまま突き0・速0で四秒に 90→6 と倒れた）：
  //   口から離れていても、今の手の者が三m 余の内で同じ高さに居れば打ち返す（追い回しはしない）。?k1212iw26=0 で前
  if (H.s === 5 && H.g && !IW_OFF.k1212iw26) {
    const c = b.army.nearestEnemy?.(u, 3.2, (o) => o.alive && o.group === H.g && !o.isStruct && !o.fleeing && !o.noTarget &&
      !o.woundOut && !o.rearWound && !o.invuln && Math.abs(o.pos.y - u.pos.y) < 2 &&
      !b.army.wallBetween(u.pos, -1, o.pos) && !b.army.terrainBlocks(u.pos, o.pos));
    // K1489：三m 前の相手と二十秒向き合っても一人も討てない時（切岸の段の縁で刃が届かない）は、三十秒は口へ戻って迎える（七百秒 向き合ったまま終わった）
    const kc = b.stats?.kills || 0; if (!c || kc !== H.botCk) { H.botCk = kc; H.botCt = b.t; }
    if (K1489 && c && b.t - H.botCt > 20) { H.botCt = b.t + 30; H.botGo = b.t + 30; }
    if (c && !(b.t < H.botGo)) {
      const d = Math.hypot(c.pos.x - u.pos.x, c.pos.z - u.pos.z);
      p.yaw = Math.atan2(c.pos.x - u.pos.x, c.pos.z - u.pos.z);
      patientStrike(p, inp, c, d);
      return;
    }
  }
  if (p.lock) inp.e.add('KeyQ');
  inp.guardHold = (b.army.threats || []).some((o) => o.alive && !o.fleeing &&
    Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4 && Math.abs(o.pos.y - u.pos.y) < 2);   // 11/18 持ち主 クラウド：折れの切岸の下の護りに構えたまま道で四十秒止まった
  const q = pin(b);
  // 12/12 19:20 UTC クラウド岩村の持ち主（act bot --mobile 1904・1912：印＝寄せ手の先頭を追って口から二十m 下の切岸 (9,−37) へ駆け下り、
  //   大島杢之助の手二十人に囲まれ十五秒で倒れた）：印の敵が口から十二m より遠い間は、口の前 (0,−17) で三十秒まで迎える（寄せ手は口へ来る。
  //   来なければ印へ。?k1212iw24=0 で前）
  if (q && q === H.foePin && H.s >= 5 && !near(q, MOUTH, 12) && !IW_OFF.k1212iw24) {
    if (H.botHoldG !== H.g) { H.botHoldG = H.g; H.botHold0 = null; }   // 手が替われば数え直す（一の手で三十秒を使い切り、大島の手へ駆け下りていた・1915）
    H.botHold0 ??= b.t;
    if (b.t - H.botHold0 < 30) { inp.runHeld = Math.hypot(u.pos.x, u.pos.z + 17) > 6; goTo(p, inp, 0, -17, 1.2); return; }
  }
  // 11/19 07:30：口の前で寄せ手の先頭を追う間は、息が三割を切ったら歩いて戻す（駆け通して一桁の気力で三の手を迎えていた）
  if (p.sta < p.maxSta * 0.2) H.botWalk = true; else if (p.sta > p.maxSta * 0.6) H.botWalk = false;   // 息が尽きたら六割まで歩く（麓の切岸で息0のまま五百秒 登り下りできなかった）
  if (q) { inp.runHeld = !H.botWalk && !(H.s >= 4 && p.sta < p.maxSta * 0.3); goTo(p, inp, q.x, q.z, 1.2); }
}
