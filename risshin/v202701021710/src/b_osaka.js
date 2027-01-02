// ======================================================================
// 大坂の陣　真田丸の戦い（慶長十九年十二月四日）
// 大坂城の南に突き出た出丸・真田丸。外に柵、その内に空堀、土塁の上に塀と櫓。塀の内から鉄砲が並ぶ。
// 足軽は前田利光の手（先手・山崎長徳の組）。徳川編の真田丸（b_k11_sanadamaru.js）と同じ縄張り・七段の流れ・台詞で遊ぶ：
//   ①篠山（もぬけ）②正面＝引きつけての一斉射 ③西から回り込み＝横の鉄砲衆と予備の槍 ④先走りの渋滞を整理
//   ⑤最大の攻め＝柵を破ると二の構えの一斉射と大助・伊木の打って出 ⑥攻撃中止 ⑦竹束の陣へ撤収（docs/sanadamaru_spec_1109.md）
// この筋書きだけの違いは下で上に重ねる（docs/check60/sanadamaru.md）
// 向き：北が -z（大坂城）。寄せ手は南（+z）から北へ攻める
// ======================================================================
import { k11_sanadamaru, siegeRow } from './b_k11_sanadamaru.js';
import { addMissileCover } from './projectile_cover.js';
import { STAGES } from './stages.js';
import { enemyGroup, allyGroup, prewarmLooks } from './bhelp.js';
import { pruneFar } from './depth_reserve.js';
import { seenSpot, inViewSpot } from './spawn_sight.js';
import { isTouch } from './touch.js';
import { REALCAP_Q } from './device_tier.js';
import { isEn, addEn } from './i18n.js';
// K516：英語の時だけ、この戦の画面の字の英訳を読む（日本語の時は読まない）
if (isEn()) import('./i18n_sanadamaru.js').then((m) => addEn(m.default)).catch(() => {});

// 写しは getter ごと写す（battles.js の copyDef と同じ）。同じ object を二つの id に出すと .key の取り合いになる
const sanadamaru = Object.defineProperties({}, Object.getOwnPropertyDescriptors(k11_sanadamaru));
// 12/25 kaito「映っている兵が近づくと消えるのは一度でも一切禁止」（全アカウントの一番の禁止）・クラウド b_osaka 持ち主 OSK1225V：
//   前田編の外し（上限の削り・重なりの片付け・丸へ引いた物として外す打って出の組の入れ替え・持ち場へ戻る槍の片付け）は、
//   画面の中（カメラの視錐台・霧の果ての手前・建物の陰でない）の兵を外さない。外さなかった兵はそのまま残り、映らなくなってから次の見直しで外す。
//   oskGo は見えている兵では投げる（呼ぶ側の try の後の数え over-- などを飛ばす）。?osk1225v=0 で前
const OSKV = { osk1225v: 1 };
const OSK1225V = !(typeof location !== 'undefined' && /[?&]osk1225v=0\b/.test(location.search));
function oskGo(rt, u) {
  if (OSK1225V && u && u.pos && rt.camera) {
    let vis = false;
    try { vis = inViewSpot(rt, u.pos.x, u.pos.z, 1.5); } catch (e) { vis = false; }
    if (vis) throw OSKV;
  }
  rt.army.despawn(u);
}
const oskGoQ = (rt, u) => { try { oskGo(rt, u); return true; } catch (e) { return false; } };
// 段の字は徳川編と同じ（右上の目標・終わりの札は STAGES[key] を引く）
STAGES.sanadamaru = STAGES.k11_sanadamaru;
// 12/05 18:30 UTC クラウド b_osaka 持ち主 ⑥写真（act bot --mobile --render 1829 の二枚目・874×402）：槍の届く相手の赤い輪が透けて描かれ、
//   真ん前の相手の輪が本人の腰に巻いた輪に見えた（根白坂・木津川口と同じ）。体と塀の後ろの輪は隠す
// 12/25 クラウド b_osaka 持ち主（K1497 kaito 12/25「達成のチェックが頻繁に出ると簡単すぎる」「１０こミッションがあるなら１０チェック」）：
//   描かずの数え（_k11_checkcount.mjs ONLY=sanadamaru）で七つの任務の間に真ん中の済の印が九（篠山の頂・北の麓に着く・西の柵で二秒に二つ・大助の隊で二秒に二つなど）。
//   徳川編の K11NC と同じく、印は七つの任務が一つ果てた時だけ・着いただけの所では黙って次の札へ（段の進み方・兵の数と強さは同じ・?osk1497=0 で前）
sanadamaru.k11ncAlso = !/[?&]osk1497=0(&|$)/.test(globalThis.location?.search || '');
// osk1227nh（12/27 22:40 UTC クラウド b_osaka 持ち主・act bot --mobile 描かず 2222・2226×2：⑤「打って出た大助の隊を押し返せ」の本人の討 0・2・1）：
//   徳川編の段に付けた印 needHand（本人が討つ・当てる・振るまで済にしない・b_depth.js）は、写した needHandDef が徳川編の定義を指したままで前田編に効かず、
//   ③の柵の内の槍・④・⑤の三つの戦う段が本人の手なしで進めた（kaito 12/06「本人がやらないと進まない」）。印を前田編の定義に向ける
//   （段の中身・敵の数と強さ・刻は同じ・深手の退きは戦で一度でも何かしていれば通る・?osk1227nh=0 で前・紙 docs/specs/osk1227nh_1227.md）
if (!/[?&]osk1227nh=0(&|$)/.test(globalThis.location?.search || '')) sanadamaru.needHandDef = sanadamaru;
//   続き（10:55）：段6『篠山の北の麓へ味方を退かせろ』は走って十四秒で済み（454→468秒）、すぐ段7『竹束の陣へ退かせろ』が来る＝易しい段に印を出さない。
//   段6 と段7 を一つの退きとして、印は段7 の果て（戦の締め）だけ（k11ncSkip・?osk1497=0 で前）
if (sanadamaru.k11ncAlso) sanadamaru.k11ncSkip = [6];
sanadamaru.spearRingDepth = true;
// 12/26 06:40 UTC クラウド b_osaka 持ち主（act bot 0303 の 297秒・0555-2 の 845秒：遠くの備〔明石全登の備七人ほか〕が qualityAbstract＝押し合いを通らないまま一点に重なった）：
//   関ヶ原・岩石城と同じく、攻める組の遠い兵の重なりを 0.25m ずつ解く（城の守りの立ち位置〔hold〕は動かさない・兵の数・出し入れ・強さは同じ・?osksep=0 で前）
if (!(typeof location !== 'undefined' && /[?&]osksep=0\b/.test(location.search))) sanadamaru.farSeparateIdleAttack = true;
// 12/25 15:50 UTC クラウド b_osaka 持ち主（K1497 kaito「達成しやすくチェックが頻繁だと簡単すぎて離脱される」・act bot 1535 の段の流れ＝①篠山の頂は四十六秒で着いただけで済み討0）：
//   徳川編の K1497X（頂に着いた後、取り返しに来た真田の槍を本人が払うまで済まない・?try=1 の端末）を前田編にも開く。?osk1497x=0 で前
//   12/26 03:10 UTC 同じ持ち主：K1497X は __k71off('k1497x')＝?try=1 の端末だけで、前田編の既定の回では①の槍が出ていなかった（act bot 0257＝頂に五十二秒で着いただけ・段1 の討0）。
//   前田編は 'def' で ?try=1 無しでも開く（徳川編の既定はそのまま・?osk1497x=0 で前）
if (!(typeof location !== 'undefined' && /[?&]osk1497x=0\b/.test(location.search))) sanadamaru.k1497xAlso = 'def';
// 12/19 07:15 UTC クラウド b_osaka 持ち主（act bot --mobile 0654・0702 の六本とも★★★『兵が戦場の外に出た』『一息で飛んだ』：
//   柵を破る組・本多と前田の後の手が端の群れへ移る時に (-55,255)(-91,305) へ出て、兵の動きの端 240 へ引き戻された）：
//   共通の spawn_hide.js が組の要から測って兵ごとの間を持ったまま移していた。伏見・道明寺と同じく、このコマに出た兵の真ん中から測る（?f11edge=0 で前）
sanadamaru.f11Edge = true;
// 12/26 ⑦の五十六：終の「侍大将を討て」の済の印は、前田編でも本人の戦いが要る（k780_jikan.js・徳川編と同じ・?matsu=0 で前）
sanadamaru.k780NeedLead = sanadamaru;
// 段の名（柵の前・打って出）を phase にも出す（広告の撮り方 tools/pv1104_page.js が phase で待つ）
// K582 11/21 11:23 クラウド osaka act bot --mobile（3回のうち1回）：③で塀の内の鉄砲に一つ三秒で十三〜十九ずつ撃たれ、命二十五で退く下知が出た時は
//   もう窪地（二十m 余り先）まで走る間に残りを撃ち抜かれた（236秒 倒れ・鉄砲115）。前田編は命四十五で退く（敵の数・撃つ所は変えない）
// K582 11/29 09:45 UTC クラウド b_osaka 持ち主 act bot --mobile 三本（484・404・287秒 達成）：三本とも③で命四十五を割った所で退きが掛かり、
//   「西の柵を打ち倒せ」「押し返してくる真田の槍を受けよ」が同じ秒に飛んだ（③の山場が消える）。11/22 から③の槍が出るまでは命の下限が三割
//   （b_k11_sanadamaru.js の hpFloor 0.3）で、撃ち抜かれて倒れる事は無い → 槍が出るまでは徳川編の退き（命二十五・離れた刻はその小段だけ送る）に任せ、
//   命四十五で退くのは槍が出た後（下限一割二分）だけ（敵は弱めない）
sanadamaru.bail3 = function (st) {
  k11_sanadamaru.bail3.call(this, st);
  const tick = st.tick;
  st.tick = (rt, C, m, ctx, el, dt) => {
    const F = rt.flags, u = rt.player.u;
    // 12/05 03:20 UTC クラウド b_osaka 持ち主 act bot --mobile 二本：二本とも「押し返してくる真田の槍を受けよ」と退きが同じ秒（251・259秒）。
    //   槍が出るまでの下限三割で命は三十前後のまま槍の段に入るので、命四十五の線は入った刻に必ず掛かっていた（11/29 の直しの残り）。
    //   槍の段に入った時の命を覚え、そこから十二減って四十五を割った時だけ前田編の退き。浅い時は徳川編の退き（命二十五・下限一割二分）に任せる（敵は弱めない）
    if (F.s3Push && F.s3PushHp == null && u.alive) F.s3PushHp = u.hp;
    if (F.step === 3 && (F.s3Bail || (F.s3Push && u.alive && u.hp < 45 && u.hp < F.s3PushHp - 12 && rt.t - (F.s3PushT ?? rt.t) >= 8))) {
      if (!F.s3Bail) { F.s3Bail = true; rt.say('足軽', '傷が深い……このままでは撃ち殺される！', 3); }
      // 12/23 03:45 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず POSLOG 0333 の三本に一本〔失〕）：この退きは段の型を hold のまま「済」を返し、
      //   共通の K780 の物差し（depthDid）が「持ち場の務めを果たさず」と打ち消し続け、③「柵の内から出た真田の槍を討て」が二百四十秒の上限（297→539秒）まで止まって負けた。
      //   徳川編の bail3 と同じく退きの型（sanadaRetreat）に替えて退きの段へ渡す（?osk3kind=0 で前）
      if (!/[?&]osk3kind=0/.test(globalThis.location?.search || '')) { C.sanadaRetreat = true; st.kind = 'sanadaRetreat'; }
      return true;
    }
    return tick.call(st, rt, C, m, ctx, el, dt);
  };
  return st;
};
// K582 12/05 12:40 UTC クラウド b_osaka 持ち主 act bot --mobile（389秒 達成・討ち取り1・★「斬り合う相手が少ない」）：⑤の柵が破れた刻の
//   二の構えの一斉射で命八十が二十五へ落ち、「持ちこたえろ」の十八秒目に退き（命五十の線）が掛かった。真田大助の隊が本人の五m 内へ来たのは
//   退きの四秒前で、⑤の山場（打って出の槍と組む）が消えていた → 柵が破れてから、大助・伊木の手と初めて組み合って十二秒（長くて破れから四十秒）は
//   命の下限三割を残し、「持ちこたえろ」の退きも待つ（③の槍の段と同じ手。敵の数・強さ・撃つ所は変えない）
const S5_RE = /^(真田大助の隊|伊木遠雄の隊|真田の槍の二番手)$/;
const S5DUEL_RE = /^(真田大助の隊|伊木遠雄の隊|真田の槍の二番手|東の口の真田の兵|丸の内から出た真田の槍)$/;
const s5Window = (rt) => {
  const F = rt.flags;
  if (F.step !== 5 || F.s5Bail || F.ending || F.fenceT == null) return false;
  // 柵を破る小段（柵の際で塀の鉄砲に命七十四が七秒で二十三・12:35 の一本）も、柵に掛かって四十秒は同じ下限で山場まで運ぶ
  // 12:50 の三本のうち二本は柵を破る小段が四十秒を越え、破れる前に窓が閉じて命二十三〜三十で大助と組めなかった → 柵に掛かって七十秒まで
  if (!F.trapped || F.trapT == null) return rt.t < F.fenceT + 70;
  const end = F._s5MeetT != null ? Math.min(F._s5MeetT + 12, F.trapT + 40) : F.trapT + 40;
  return rt.t < end;
};
function s5Meet(rt) {
  const F = rt.flags, P = rt.player && rt.player.u;
  if (F._s5MeetT != null || F.step !== 5 || !F.trapped || !P || !P.alive) return;
  for (const g of rt.army.groups) {
    if (!g || g.team !== 1 || !S5_RE.test(g.name || '')) continue;
    for (const x of g.units) if (x.alive && !x.fleeing && Math.hypot(x.pos.x - P.pos.x, x.pos.z - P.pos.z) < 5) { F._s5MeetT = rt.t; return; }
  }
}
sanadamaru.bail5 = function (st, min, th) {
  const tick0 = st.tick;
  k11_sanadamaru.bail5.call(this, st, min, th);
  if (th !== 50) return st;   // 「持ちこたえろ」の小段だけ（柵を破る小段の退きは今のまま）
  const tick = st.tick;
  st.tick = (rt, C, m, ctx, el, dt) => (s5Window(rt) && rt.player.u.alive ? tick0.call(st, rt, C, m, ctx, el, dt) : tick.call(st, rt, C, m, ctx, el, dt));
  return st;
};
// K582 11/21 19:20 クラウド osaka act bot --mobile（2本のうち1本）：③「押し返してくる真田の槍を受けよ」で西の口の予備（hunt）に組み付かれたまま、
//   命が五割余りに減ると丸の外へ背を向けて走り、背と囲みの槍を二つ三つ受けて命六十七から三秒で倒れた（405秒・鉄砲128・足軽40）。
//   （段の間は戦の botBrain を通らず、共通の survive が背を向けて退かせていた）。遊び手の側の直し（敵は弱めない）：
//   ③で五m 内に槍・侍が居て命が四割より多い間は、背を見せて走らず構えて受ける（playbot.js survive の botDuel・鳶ヶ巣山・高遠と同じ口）
// K582・K362 12/05 13:25 UTC クラウド b_osaka 持ち主 act bot --mobile 六本のうち四本で⑤の討ち取り0：命三十前後（s5Window の下限三割）で
//   共通の survive の「避」に入り、本人へ向けた大助・伊木の手から走って離れていた → 下限の窓の間は、打って出の組の兵が八m 内に居れば受けて立つ
//   （'hard'＝命三割五分を割っても退かない。下限は戦が残すので倒れない。敵の数・強さは変えない）
// 12/23 20:00 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 1945：④の終わりに気力十五で⑤「真田丸を突破せよ」に入り、息継ぎ（dpBack）のまま柵の前を百秒走れず・⑤の討1）：
//   ④と⑤の間の立て直し（任務なしの数秒）で命は八割半まで戻す（restHp）が、気力は戻していなかった。最大の攻めの入りで息を整え、気力を七割まで戻す
//   （命・敵の数・強さ・刻は同じ。人の遊び手も同じ・?osk5sta=0 で前）
{
  const as0 = sanadamaru.assault;
  sanadamaru.assault = function (rt) {
    const p = rt.player;
    if (p && p.u?.alive && p.maxSta > 0 && !/[?&]osk5sta=0/.test(globalThis.location?.search || '')) { p.sta = Math.max(p.sta || 0, p.maxSta * 0.7); if (p.winded && p.sta > p.maxSta * 0.15) p.winded = false; }
    return as0.call(this, rt);
  };
}
// osk1227wd（12/27 08:00 UTC クラウド b_osaka 持ち主・05:52 の行の【未】『0542 の三波が本人の五m 内に十三人いて六十秒 討0〔了着〕』）：
//   act bot --mobile 描かず 0746・0746-2：二波・三波が本人の〇〜八m に十二人いて四十五〜六十秒 討0〔了着〕。逆寄せの間は共通の頭（playbot の k1489 の口）が波の兵へ寄るが、
//   囲む兵がみな本人へ打ち込み中なので patientStrike の「打ち込まれていない時だけ突く」が一度も通らなかった（長篠城 0502 と同じ型・k1227ps は botDuel が 'hard' の時だけ）。
//   逆寄せの波が着いて、波の兵が本人の四m 内に居て命が三割より多い間は 'hard'（受けて立ち、届く敵へ突く）。命の下限二割は k780 が残し、二割二分を切れば『退』で締める＝負けにならない。
//   遊び手の頭だけ（敵の数・強さ・命は同じ）。?osk1227wd=0 で前
const OSK1227WD = !/[?&]osk1227wd=0(&|$)/.test(globalThis.location?.search || '');
sanadamaru.botDuel = (b) => {
  const F = b.flags, u = b.player && b.player.u;
  if (OSK1227WD && u?.alive && u.hp > u.maxHp * 0.3) {
    const W = b._k780j && !b._k780j.done ? b._k780j.wave : null;
    if (W?.g && W.arr != null && W.g.units.some((e) => e.alive && !e.fleeing && !e.dying && !e.noTarget && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4)) return 'hard';
  }
  if (u && u.alive && s5Window(b) && b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' &&
    S5_RE.test(e.group?.name || '') && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8)) return 'hard';
  // 12/23 19:50 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 1932・1937＝⑤の討0・刃の寄り 段5 内28〜56/狙124〜212）：POSLOG で⑤の間、本人は命百のまま
  //   東の口の真田の兵六・真田大助の隊九に八m 内で寄られても、共通の survive の「避」（outnumbered・mobbed）で (44,37)→(26,53)→(61,51) と走り回り、一太刀も当たらなかった
  //   （命の下限の窓 s5Window は命三割からなので、元気な間は受けて立つ口が無かった）。⑤で命が半ばより多い間は、打って出の組と東の口の兵が八m 内なら受けて立つ
  //   （'hard' でなく true＝三割五分を割れば今まで通り退く。遊び手の側の直し・敵の数・強さは変えない・?osk5duel=0 で前）
  if (u && u.alive && F.step === 5 && !F.ending && u.hp > u.maxHp * 0.5 && !/[?&]osk5duel=0/.test(globalThis.location?.search || '') &&
    b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && !e.isStruct && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' &&
      S5DUEL_RE.test(e.group?.name || '') && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8)) return true;
  // osk4duel（12/26 17:00 UTC クラウド b_osaka 持ち主・act bot 1652＝④ 討0・95秒・頭0/突0）：osk4need で締めを待つ九十五秒の間、遊び手の頭（botBrain）が
  //   一度も呼ばれなかった。柵前の詰まりで共通の survive の「避」（囲まれ）が先に通り、打って出た槍へ向かえずにいた → ⑤の osk5duel と同じく、
  //   ④で締めを待つ間（_osk4need）は命が半ばより多ければ受けて立つ（true＝三割五分を割れば今まで通り退く。遊び手の側の直し・敵の数・強さは同じ・?osk4duel=0 で前）
  if (u && u.alive && F.step === 4 && !F.ending && F._osk4need && u.hp > u.maxHp * 0.5 && !/[?&]osk4duel=0/.test(globalThis.location?.search || '')) return true;
  if (!u || !u.alive || F.ending || F.step !== 3 || u.hp <= u.maxHp * 0.4) return false;
  const P = u.pos;
  return b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && !e.isStruct && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 5);
};
// K582 11/21 21:20 UTC クラウド b_osaka 持ち主 act bot --mobile（3本のうち1本 393秒で倒れた・19:55 の行と同じ型）：⑤の終わりに命二十四で
//   「篠山の北の麓へ」（⑥）の下知が出ても、共通の survive が近い味方の方へ下がらせ、麓 (12,32) と逆の丸の正面 (-20,11) へ戻って
//   打って出の槍に背を突かれた。⑥の間は麓に着くまで落ちのびる者として退き口（麓のピン）をたどる（天王寺・長久手と同じ口。敵は弱めない）
// K582 11/22 01:20 UTC クラウド b_osaka 持ち主 act bot --mobile（3本のうち1本 451秒で倒れた）：⑥の麓に着いて⑦「味方を竹束の陣へ」に移ると
//   退き口をたどるのが切れ、命二十六の本人が共通の survive で麓の北 (16,27) に留まり、追い討ちの真田の槍の騎馬に横から一撃（28）で倒れた。
//   ⑦の間も竹束の陣の印 (6,92) の八歩内に着くまで退き口をたどる（敵は弱めない）
const CAMP = { x: 6, z: 92 };
sanadamaru.botEvacuating = (b) => {
  const F = b.flags, u = b.player && b.player.u;
  if (F.ending || !u || !u.alive) return false;
  if (F.step === 6) return Math.hypot(u.pos.x - RALLY.x, u.pos.z - RALLY.z) > 8;
  return F.step === 7 && Math.hypot(u.pos.x - CAMP.x, u.pos.z - CAMP.z) > 8;
};
// K564/K582 11/22 04:30 UTC クラウド b_osaka 持ち主 act bot --mobile（3本のうち1本 295秒・討3「斬り合う相手が少なくて退屈」）：
//   ②正面の柵で塀の一斉射に命二十七まで削られ、立て直し（rest）は傷の手当てだけで命が戻らず、③の始めに bail3（命四十五）が掛かって
//   ③の小段五つが一秒で全部飛び、西から回り込む第二の攻めが丸ごと無くなった。立て直しの段で命を八割半まで戻す（関ヶ原の大谷と同じ restHp 0.85・七割では③の四秒で撃たれて退いた一本があった・敵は弱めない）
sanadamaru.ctx = function (rt) {
  const c = k11_sanadamaru.ctx.call(this, rt);
  if (c.restHp == null) c.restHp = 0.85;
  // 12/23 02:40 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 0223 三本・段5〔⑤最大の攻め〕75〜94秒で 内0〜3 が二本）：描かずの探り prototype/tools/_osk_s5probe.mjs で、
  //   ⑤の柵を打つ間に出るはずの「東の口の真田の兵」が本人の百二十m 内に一度も来ず、続く「打って出た大助の隊を押し返せ」でも大助の隊は丸の裏 (45,-80) から北へ離れて行き、
  //   本人は柵前 (13,22) で四十五秒ひとりで立った（共通の湧きの関所 spawn_hide の lastGate が、口から出た打って出を戦場の端の陣へ移していた）。
  //   ⑤の打って出の四組は口から出る物（本の通り・④の西の口の打って出と同じ popOk）なので、出所の口にそのまま組む（数・強さ・刻は同じ・?osk5gate=0 で前）
  if (!c.foeBorn && !/[?&]osk5gate=0/.test(globalThis.location?.search || '')) {
    const F5 = rt.flags;
    c.foeBorn = (r, from, spec) => (F5.step === 5 && /^(真田大助の隊|伊木遠雄の隊|真田の槍の二番手|東の口の真田の兵)$/.test(spec?.name || '') ? { x: from.x, z: from.z } : null);
  }
  // K582 11/22 06:30 UTC：⑥⑦で柵の外の横・裏に居る時は、丸を抜ける直線でなく柵の外を回る道（ringWay）を歩く（素直な遊び手も bot も）
  if (!c._ringWrap) {
    c._ringWrap = true;
    const F = rt.flags, ww = c.withdrawWay, bs = c.botSteer;
    c.withdrawWay = (army, u, goal) => {
      const q = ringWay(F, u.pos);
      if (q && rOfM(goal.x, goal.z) > FENCE_M + 1) return q;
      return ww ? ww(army, u, goal) : goal;
    };
    c.botSteer = (b, inp) => {
      const u = b.player.u, q = ringWay(F, u.pos);
      const foe = q && b.army.nearestEnemy(u, 4, (o) => !o.isStruct && !o.noTarget && !o.woundOut && !o.fleeing && !o.invuln && Math.abs(o.pos.y - u.pos.y) < 3);
      if (q && !foe) {
        if (b.player.lock) inp.e.add('KeyQ');
        inp.leftPressed = false; inp.guardHold = false;
        inp.k.delete('KeyA'); inp.k.delete('KeyS'); inp.k.delete('KeyD');
        b.player.yaw = Math.atan2(q.x - u.pos.x, q.z - u.pos.z); inp.k.add('KeyW');
        return;
      }
      return bs ? bs(b, inp) : undefined;
    };
    // 12/12 22:40 UTC クラウド b_osaka 持ち主（21:15 の［未］・act bot 2106 の三本に一本 459秒）：⑤「真田丸を突破せよ」で気力が切れて息継ぎ（dpBack）に入ると、
    //   共通の退き先（b_depth.js depthBot0）が丸の東 (62,7) から一番近い安全な味方の後ろ＝丸の東の裏 (48,-60) を選び、柵の外を回って戻る間に刻限が切れた。
    //   ④⑤でも③と同じく、本人から二十歩より遠い退き先は丸から六歩より遠ざかる所（南の寄せ手の側）だけ・四十五歩まで（丸の裏へ回り込まない・敵の数・強さは同じ・?oskback5=0 で前）
    const ba = c.botBackAllowed;
    if (!/[?&]oskback5=0/.test(globalThis.location?.search || '')) c.botBackAllowed = (b, x, z) => {
      const u = b.player && b.player.u;
      if (u && (F.step === 4 || F.step === 5)) {
        const d = Math.hypot(x - u.pos.x, z - u.pos.z);
        return d < 20 || (d < 45 && rOfM(x, z) > rOfM(u.pos.x, u.pos.z) + 6);
      }
      return ba ? ba(b, x, z) : true;
    };
  }
  return c;
};
// K582 11/22 06:30 UTC クラウド b_osaka 持ち主 act bot --mobile（3本のうち1本 803秒で倒れた）：⑦「味方を竹束の陣へ」で本人が丸の西の裏の隅
//   (-34,-75) に入り、竹束の陣 (6,92) へ丸を抜ける直線で歩いては柵に当たり、三百六十秒そこで真田の槍の二番手に突かれ続けた。
//   柵の外の横・裏（角 0.9 より外・柵の十四歩外まで）に居る間は、柵の外を前（南）へ回る一歩を道にし、ピンもそこへ置く（敵は弱めない）。
//   形は徳川編（b_k11_sanadamaru.js）の丸の中心・角の丸み・外の柵の半径と同じ
const CM = { x: 0, z: -40 }, PWM = 2.5, FENCE_M = 46, SPAN_M = 2.45;
const rOfM = (x, z) => Math.pow(Math.abs(x - CM.x) ** PWM + Math.abs(z - CM.z) ** PWM, 1 / PWM);
const angM = (x, z) => Math.atan2(x - CM.x, z - CM.z);
const sqM = (a) => 1 / Math.pow(Math.abs(Math.sin(a)) ** PWM + Math.abs(Math.cos(a)) ** PWM, 1 / PWM);
const polarM = (a, r) => ({ x: CM.x + Math.sin(a) * r * sqM(a), z: CM.z + Math.cos(a) * r * sqM(a) });
function ringWay(F, p) {
  if (F.ending || !(F.step >= 6)) return null;
  const r = rOfM(p.x, p.z), a = angM(p.x, p.z);
  if (r < FENCE_M + 0.3 || r > FENCE_M + 14 || Math.abs(a) < 0.9) return null;
  const q = polarM(a - Math.sign(a) * Math.min(0.3, Math.abs(a) - 0.8), Math.max(r, FENCE_M + 5));
  q.botRadius = 2;
  return q;
}
function ringPin(rt, dt) {
  const F = rt.flags, P = rt.player && rt.player.u, cur = F.dp && F.dp.cur;
  if ((F._rpT = (F._rpT || 0) - dt) > 0) return;
  F._rpT = 0.5;
  const q = P && P.alive && cur && !cur.arr && cur.s && cur.s.kind === 'move' && !F.outWay ? ringWay(F, P.pos) : null;
  if (q) { rt.marker('dp', q, F.step === 6 ? '篠山の北の麓' : '竹束の陣', { h: 3 }); F._ringPin = true; }
  else if (F._ringPin) {
    F._ringPin = false;
    if (!F.outWay && cur && !cur.arr && cur.at) rt.marker('dp', cur.at, F.step === 6 ? '篠山の北の麓' : '竹束の陣', { h: 3 });
  }
}
// K582 11/22 04:50 UTC クラウド b_osaka 持ち主 act bot --mobile（5本のうち1本 369秒で倒れた）：⑥麓の輪に着いた（着）後、bot の共通の段の頭が
//   「着いた後は近い敵を払う」で大助の隊を追い、麓 (12,32) から丸の東 (57,-29) まで六十m 出て騎馬の槍に二突きで倒れた。
//   退き口をたどる間（botEvacuating）は、着いた後も麓の印へ戻る（b_depth.js depthBot0 の botEvacStick・敵は弱めない）
sanadamaru.botEvacStick = true;
sanadamaru.fenceStart = function (rt) { k11_sanadamaru.fenceStart.call(this, rt); rt.setPhase('fence'); jamBehind(rt); };
// 最大の攻めの間、④で整理して竹束の陣へ下げた後の手（三組・二十余り）は退き口で立ち尽くしていた（11/17 クラウド持ち主 act bot：
//   361〜376秒に「前田の後の手・富田の組・本多の後の手」が (±34,89) で move のまま止まり＝遠くの本物）。
//   本人の十数歩後ろの二の線へ寄せ、塊の厚みに入れる（新しく兵は足さない。⑥の攻撃中止では徳川編の withdraw が竹束の陣へ戻す）
function jamBehind(rt) {
  const P = rt.player && rt.player.u && rt.player.u.pos;
  if (!P) return;
  (rt.flags.jam || []).filter((g) => g && g.count > 0).forEach((g, i) => {
    const d = { x: Math.max(-60, Math.min(60, P.x + [-12, 12, 0][i % 3])), z: P.z + 14 + (i % 3) * 3 };
    g.order = 'move'; g.dest = d; g.anchor = d; g.keepMoveOrder = true; g.aggro = 8; g.fire = true; g.stay = false;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  });
}
// 打って出は大助と伊木の手に、丸の内の槍の一組（六文銭の赤）を重ねる（11/17 クラウド持ち主 act bot：8分で討ち取り7＝斬り合う相手が少ない。
//   前田の先手は柵の前で打って出の槍に揉まれて大きな損を出した。出るのは大助の隊と同じ東の口から、大助の後に続いて）
sanadamaru.sortie = function (rt) {
  k11_sanadamaru.sortie.call(this, rt);
  rt.setPhase('sortie');
  // 11/19 02:40 クラウド持ち主 POSLOG：十秒後に大助の脇から出ると、本人の八歩内に来るのは351秒（退く下知の二十秒前）だった。
  //   四秒で出し、本人へまっすぐ向ける（手前の前田の塊と先に斬り結ばない。兵は足さない・強さは0.4のまま）
  rt.after(4, () => {
    const F = rt.flags;
    if (F.step !== 5 || F.ending || F.osakaSpear) return;
    const lead = (rt.army.groups || []).find((g) => g.team === 1 && g.count && g.name === '真田大助の隊');
    const u = lead && lead.units.find((x) => x.alive);
    const at = u ? { x: u.pos.x + 6, z: u.pos.z - 4 } : { x: 40, z: 4 };
    const lk = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
    // K564 11/28 22:50 UTC クラウド b_osaka 持ち主：mem_budget --mobile で携帯の本物の兵の山 280（上限250）。前田編だけが足すこの十四人の分は、
    //   先に本人から百三十m（足りなければ九十m）より遠く斬り合っていない名の無い味方（後ろの備）を外して空ける（徳川編の roomFar と同じ手・前線は減らさない）
    const me = rt.player && rt.player.u;
    if (me) {
      let tot = 0; for (const x of rt.army.units) if (x.alive && !x.gone) tot++;
      let over = tot + 14 - (rt.def?.realCap ?? 250);
      const idle = (x) => x.team === me.team && !x.group?.isPlayerSquad && !x.atk && !x.target;
      if (over > 0) over -= pruneFar(rt, me, over, idle, 130);
      if (over > 0) pruneFar(rt, me, over, idle, 90);
    }
    const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '丸の内から出た真田の槍', anchor: at, facing: 0, width: 8, aggro: 14, order: 'attack', seekRange: 130, noRout: true },
      [{ type: 'samurai', n: 2, o: lk }, { type: 'ashigaru', n: 12, o: lk }]);
    g.dmgMult = 0.4; g.sortie = true; F.osakaSpear = g;
    const P = rt.player && rt.player.u;
    if (P && P.alive) { g.focus = P; g.focusMeFirst = true; g.focusMeRange = 14; }
    rt.after(40, () => { g.noRout = false; });
  });
};
// 携帯の横（高さ 500px まで）では目標の札を細く小さく（844×390 で札が画面の右半分を覆い、柵と塀が見えなかった。戦場の三分の二は空ける）
sanadamaru.goalsHud = function (rt) {
  k11_sanadamaru.goalsHud.call(this, rt);
  if (!rt.hud || !rt.hud.root || typeof document === 'undefined') return;
  const st = document.createElement('style');
  st.textContent = `@media (max-height: 500px) {
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode { max-width:min(300px, 36vw) !important; padding:5px 8px 6px 7px !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3, li) { font-size:12px !important; line-height:1.35 !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li.now { font-size:13px !important; padding:2px 4px !important; } }` +
    // 12/25 06:00 UTC クラウド b_osaka 持ち主（描く act bot 0539 の締めの写真：「務めを果たした」の札の上に、行き先の矢印の丸が前田利光の名札に重なって残った・台帳 15125 の②）：
    //   終わりの札が出たら、戦場の行き先の印と名札は下げる（終わった戦に行き先は無い・字を減らす・?osk1225vc=0 で前）
    (/[?&]osk1225vc=0(&|$)/.test(globalThis.location?.search || '') ? '' : `
html:root body:has(#victory-card) #hud.sanada-goals #markers { visibility:hidden !important; }`);
  document.head.appendChild(st);
  const dispose = rt.dispose;
  rt.dispose = function () { st.remove(); return dispose.call(this); };
};
// 結果の札の一行は最後の段（殿）を果たした事を書く（大きな任務の札は①のままなので「篠山の頂まで登れを果たした」と出ていた）
sanadamaru.onFinish = (rt) => { if (rt.tracker.main === true) rt.lastMainDone = STAGES.sanadamaru[STAGES.sanadamaru.length - 1][0]; oskEndCard(); };
// 12/25 08:50 UTC クラウド b_osaka 持ち主（osk1225vc の後の描く act bot --mobile 0637・0648 の締めの写真：矢印と前田利光・榊原康勝・酒井家次の名札が札の上に残った）：
//   goalsHud の style は rt.dispose で外れ、終わりの札はその後に出るので効いていなかった。名札は #markers でなく goal_sign.js の #goal-sign。
//   戦の終わりに体へ印を付け、外れない style で札の間だけ行き先の印（#markers）と名札（#goal-sign）を下げる。札が消えたら印も外す（?osk1225vc3=0 で前）
function oskEndCard() {
  if (typeof document === 'undefined' || /[?&]osk1225vc3=0(&|$)/.test(globalThis.location?.search || '')) return;
  if (!document.getElementById('osk-endcard-css')) {
    const st = document.createElement('style'); st.id = 'osk-endcard-css';
    st.textContent = 'html:root body.osk-endcard:has(#victory-card) :is(#markers, #goal-sign, #k1268-arrow) { opacity:0 !important; }';   // 子の印が visibility:visible を持つので、親の visibility では消えない。opacity で下げる
    document.head.appendChild(st);
  }
  const b = document.body; if (!b) return;
  b.classList.add('osk-endcard');
  let seen = false, n = 0;
  const iv = setInterval(() => {
    const has = !!document.getElementById('victory-card'); if (has) seen = true;
    if ((seen && !has) || ++n > 600) { b.classList.remove('osk-endcard'); clearInterval(iv); }
  }, 500);
}
// 言葉：前田利常が家臣の前で家康を呼ぶ時は「大御所様」（敬いを落とさない。専門家の目・11/6）
sanadamaru.setup = function (rt) {
  osk6Rt = null;
  const say = rt.say;
  rt.say = function (who, text, ...a) { return say.call(this, who, who === '前田利常' && typeof text === 'string' ? text.replace(/^大御所は/, '大御所様は') : text, ...a); };
  const r = k11_sanadamaru.setup.call(this, rt);
  // osk1228ob（12/28 09:45 UTC クラウド b_osaka 持ち主・act bot --mobile 七本とも：④の整理の後の息継ぎ六秒のうち二〜三秒、右上の任務が空〔任務なし〕）：
  //   息継ぎ（rest）が段の並びの最後なので、共通の rest は三秒半で済の行を消し、次の『真田丸を突破せよ』が出るまで空いていた。
  //   ④の息継ぎの間だけ済の行を消さず、次の段の一行で上書きさせる（右上の一行を切らさない・b_depth の有岡の直しと同じ形・?osk1228ob=0 で前）
  if (!/[?&]osk1228ob=0(&|$)/.test(globalThis.location?.search || '')) {
    const rm0 = rt.objRemove;
    rt.objRemove = function (id, ...a) { const F = this.flags; if (id === 'dp' && F?.step === 4 && !F.ending && F.dp?.on && F.dp.cur?.s?.kind === 'rest') return; return rm0.call(this, id, ...a); };
  }
  westTake(rt);
  osk5Full(rt);
  // 12/12 21時 クラウド b_osaka 持ち主（全アカウント最優先・重さ）：⑤で打って出る真田大助（馬上・真田の兜・赤の羽織）の一人目の作りが
  //   戦の中で一コマ 21ms・18ms（描かずの記録 347.1秒 44ms・350.2秒）。伊木遠雄（馬上）も同じ。読み込みの間に同じ姿を一度作って消す（共通の prewarmLooks・数・強さ・出る時は同じ）。?oskpw=0 で前
  if (!/[?&]oskpw=0/.test(globalThis.location?.search || '')) {
    try { prewarmLooks(rt, [{ team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '真田大助', horse: true, hat: 'kabuto_sanada', haori: 0x7a1a12 } }, { type: 'cavalry', n: 1 }] },
      { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '伊木遠雄', horse: true, hat: 'kabuto_m' } }] },
      // 井伊直孝の赤備えの馬上の侍（12/12 21時 二本目の記録 335秒 20ms）
      { team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'samurai', n: 1, o: { armor: 0x8e1f16, lace: 0xb8342a, flag: 'ii', horse: true } }] }]); } catch (e) { /* 出る時に作る */ }
  }
  return r;
};
// K582・K358 12/05 20:50 UTC クラウド b_osaka 持ち主（描かずの段の記録 二本・act bot の一本）：③「西へ回り込め」の始め二十〜三十秒、
//   柵の五〜十m 外の西の通り道 (-39,5)〜(-49,-7) で塀と櫓の鉄砲に命 93→36 と削られ、③の終わりまで九十秒近く下限三割のまま討てなかった。
//   前田勢は竹束を押し立てて寄せた（史実）。通り道の内側（丸の側・柵の五m 外）に竹束の組を四か所立て、陰を伝って回れるようにする
//   （敵の数・強さ・撃つ所は同じ。玉を止める所を足すだけ・形は一つに束ねる・当たりは無い。?oskwtake=0 で前）
function westTake(rt) {
  if (/[?&]oskwtake=0/.test(globalThis.location?.search || '') || !rt.world || !rt.army) return;
  const pts = [];
  for (const a of [-0.55, -0.8, -1.05, -1.3]) {
    const ux = Math.sin(a), uz = Math.cos(a), k = 51 / Math.pow(Math.abs(ux) ** PWM + Math.abs(uz) ** PWM, 1 / PWM);
    const cx = CM.x + ux * k, cz = CM.z + uz * k, tx = Math.cos(a), tz = -Math.sin(a);
    for (const o of [-2, 0, 2]) pts.push([cx + tx * o, cz + tz * o, Math.PI + a]);
  }
  const m = siegeRow(rt.world, pts, 'take');
  m.name = '③の西の通り道の竹束'; rt.scene.add(m);
  for (const c of m.userData.covers) addMissileCover(rt.army, c);
}
// 真田は砦を守る：寄せ手が崩れても塀の鉄砲や信繁の旗本が「追撃」に出ない（史実も信繁は丸を出ず、打って出たのは大助・伊木の手だけ。
//   11/10 遊んだ：⑥で「塀の内の鉄砲、追撃／真田信繁の旗本、追撃／塀の内の西の鉄砲衆、追撃」が中央に三枚重なった）
sanadamaru.noPursuit = true;
// ⑦ 竹束の陣で退く者を受け止める前田の備（徳川編の withdraw が印の六歩北 (6,86) に横一列で立てる）は、印 (6,92) と南の竹束の列（z98）の間を
//   北から塞いだ（11/18 15:19 act bot：575秒から百八十秒、印へ十一歩より近づけず任務の札が残った）。備は印の東脇へずらし、北からの退き道を空ける
sanadamaru.withdraw = function (rt) {
  const had = rt.flags.campGuard;
  k11_sanadamaru.withdraw.call(this, rt);
  const g = rt.flags.campGuard;
  if (!g || g === had || !g.anchor) return;
  const dx = 16, dz = -2;
  g.anchor = { x: g.anchor.x + dx, z: g.anchor.z + dz };
  for (const u of g.units) { u.pos.x += dx; u.pos.z += dz; u.moveTo = null; u.aiT = 0; }
};
// 両軍の備は、本物の名の将が実際に討たれた時だけ「敵の大将を討った」「味方の大将が討たれた」と出す。
//   名目の損のくじや、名の無い組頭の死では出さない（11/10 遊んだ：④と⑤で「敵の大将を討った」、③で「味方の大将が討たれた」。
//   この日、真田の将も前田の山崎・本多も討たれていない）
function quietSanada(rt) {
  for (const S of rt.sonae || []) {
    if (S._sanaQuiet) continue;
    S._sanaQuiet = true;
    const w = S.watch;
    S.watch = function () { const u = this.b && this.b.taishoU; if (u && this.taisho && u.name === this.taisho) return w.call(this); };
  }
  // 段と段の合間（篠山の北の麓で組を立て直す間）の札は、その場の行い（共通の「組のそばで槍を構えよ」は構えの案内で、ここに合わない）
  const g = rt.missionGuide;
  if (g && g.waitObjective && !g.waitObjective._sana) {
    g.waitObjective._sana = true;
    // 撤収の後（和議の場面）は竹束の陣から丸を見る
    Object.defineProperty(g.waitObjective, 'text', { get: () => (rt.flags.ending ? '竹束の陣から真田丸を見よ' : '篠山の北の麓で組を立て直せ'), set() {}, configurable: true });
  }
}
// ⑦ 竹束の陣に着いた後、何も起きずに一分余り立って待った（11/10 遊んだ：着いて 65 秒）。着いて取り残された組が戻る間だけ待つ
// ⑥ 篠山の北の麓へ退く段は、本人が麓の印に届かないと徳川編の百五十秒の締めまで札が残った（11/18 17:27 act bot：372→537秒の百六十五秒、
//   戦が六百八十九秒で七分を大きく越えた）。退く下知から六十秒たてば（17:41 POSLOG：bot は麓の印でなく打って出の敵と斬り合い続ける）、麓に着かなくても次（竹束の陣への撤収）へ進める
sanadamaru.minEl = function (st, sec, label, radius) {
  const r = k11_sanadamaru.minEl.call(this, st, label === '竹束の陣' ? Math.min(sec, 40) : sec, label, radius);
  if (label !== '篠山の北の麓') return r;
  const tick = r.tick;
  if (!OSK6) { r.tick = (rt, C, m, ctx, el, dt) => tick(rt, C, m, ctx, el, dt) || el >= 60; return r; }
  r.tick = (rt, C, m, ctx, el, dt) => {
    const ok = tick(rt, C, m, ctx, el, dt) || el >= 60;
    if (rt.flags.step !== 6 || rt.flags.ending) return ok;
    const u = rt.player && rt.player.u;
    if (!C.osk6 && u && u.alive && (C.arr || el >= 10 || Math.hypot(u.pos.x - RALLY.x, u.pos.z - RALLY.z) < 16)) C.osk6 = osk6Pursuit(rt, u) || 'none';
    const g = C.osk6;
    if (!g || g === 'none') return ok;
    if (C.osk6T == null) C.osk6T = el;
    // 兵の上限で後から足される者・遠くへ回された者がいるので、出た数の六割を討つか、一人は討って四十m 内に残りがいなくなれば払った事に
    C.osk6N = Math.max(C.osk6N || 0, g.units.length);
    const fell = g.units.filter((x) => !x.alive || x.fleeing).length + (C.osk6N - g.units.length);
    const near = g.units.some((x) => x.alive && !x.fleeing && Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 40);
    // osk6plan：兵の上限で八人のうち二人しか立たず、その二人が味方に討たれただけで払った事になり段6 が十三秒で済んだ（12/25 15:20 UTC act bot）。
    //   数えの母は出すつもりの八人とし、「残りが四十m 内にいない」の抜けも八人が出揃ってからに（?osk6plan=0 で前）
    const plan = OSK6PLAN ? Math.max(C.osk6N, g.osk6Plan || 0) : C.osk6N, all = !OSK6PLAN || C.osk6N >= plan;
    let beaten = (!g.count && all) || g.routed || fell >= Math.min(5, Math.ceil(plan * 0.6)) || fell >= 1 && !near && all;
    // osk6me（12/25 17:20 UTC クラウド b_osaka 持ち主・台帳 15964 の【未】）：act bot 1524 で味方の組が先に追い討ちを討ち、段6 が十七秒・本人の討0で済んだ。
    //   本人が一人は討つまで払った事にしない（追い討ちが四十m 内に一人もおらず二十秒たてば待たせない。味方の刃は npcTakeMult で弱め、本人の相手として残す。六十秒の打ち切りは今のまま・?osk6me=0 で前）
    if (OSK6ME) { if (C.osk6K0 == null) C.osk6K0 = rt.stats?.kills || 0; if ((rt.stats?.kills || 0) - C.osk6K0 < 1 && (near || el - C.osk6T < (OSK6GO ? 30 : 20))) beaten = false; }
    if (OSK6FORT) {
      if (beaten || !u.alive || el - C.osk6T >= 60) g._k1497 = false;
      else if (g.count && el - (C.osk6Ch ?? -9) >= 1) { C.osk6Ch = el; g.anchor = { x: u.pos.x, z: u.pos.z }; g.order = 'attack'; }
    }
    if (beaten && !C.osk6Said) { C.osk6Said = true; rt.say('山崎長徳', '追い討ちを払うたぞ！　今のうちに退け！', 3); }
    // 払うまでは段を終えない（本人が倒れた時・六十秒たっても払えぬ時は今まで通り次へ）
    return ok && (beaten || !u.alive || el - C.osk6T >= 60);
  };
  return r;
};
// 12/25 11:40 UTC クラウド b_osaka 持ち主（K1497・台帳 15690 の【未】）：段6『篠山の北の麓へ味方を退かせろ』は走って十四秒で済み、本人が骨を折らない段だった
//   （徳川編 15592 と同じ根＝打って出の真田は本人を素通りして丸へ戻る）。麓へ退く本人に食らいつく真田の追い討ち（侍二・足軽六・強さは打って出の槍と同じ0.4）を
//   画面の外（丸の側 三十〜四十五m）から本人へ向けて出し、半ばより多く討つか崩すまで段を終えない（数は兵の上限の内・遠くの名の無い味方を外して空ける・?osk6=0 で前）
const OSK6 = !/[?&]osk6=0(&|$)/.test(globalThis.location?.search || '');
const OSK6PLAN = OSK6 && !/[?&]osk6plan=0(&|$)/.test(globalThis.location?.search || '');
const OSK6ME = OSK6 && !/[?&]osk6me=0(&|$)/.test(globalThis.location?.search || '');
const OSK6POP = OSK6 && !/[?&]osk6pop=0(&|$)/.test(globalThis.location?.search || '');
const OSK6GO = OSK6 && !/[?&]osk6go=0(&|$)/.test(globalThis.location?.search || '');
const OSK6FORT = OSK6 && !/[?&]osk6fort=0(&|$)/.test(globalThis.location?.search || '');
const OSK6FAR = OSK6 && !/[?&]osk6far=0(&|$)/.test(globalThis.location?.search || '');
function osk6Pursuit(rt, me) {
  let tot = 0; for (const x of rt.army.units) if (x.alive && !x.gone) tot++;
  let over = tot + 8 - (rt.def?.realCap ?? 250);
  const idle = (x) => x.team === me.team && !x.group?.isPlayerSquad && !x.atk && !x.target;
  if (over > 0) over -= pruneFar(rt, me, over, idle, 130);
  if (over > 0) pruneFar(rt, me, over, idle, 90);
  // 丸（北・-z）の側から（柵の内は外し、左右へ回して探す）。画面に見えている所には立てない
  const base = Math.atan2(0 - me.pos.x, -40 - me.pos.z);
  let at = null;
  for (const d of [34, 40, 46]) {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      const a = base + k * 0.35, q = { x: me.pos.x + Math.sin(a) * d, z: me.pos.z + Math.cos(a) * d };
      if (rt.world?.walkable?.(q.x, q.z) === false || arcR(q.x, q.z) < ARC_FR + 2) continue;
      if (rt.camera && seenSpot(rt, q.x, q.z, 6)) continue;
      at = q; break;
    }
    if (at) break;
  }
  if (!at) return null;
  const lk = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
  const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '退き口に食らいつく真田の追い討ち', anchor: at, facing: Math.atan2(me.pos.x - at.x, me.pos.z - at.z), width: 6, aggro: 14, order: 'attack', seekRange: 120, noRout: true },
    [{ type: 'samurai', n: 2, o: lk }, { type: 'ashigaru', n: 6, o: lk }]);
  g.osk6Plan = 8;
  g.dmgMult = 0.4; g.sortie = true; g.focus = me; g.focusMeFirst = true; g.focusMeRange = 14;
  if (OSK6ME) g.npcTakeMult = 0.3;
  // osk6go（12/25 22:50 UTC クラウド b_osaka 持ち主・台帳 16285 の【未】『段6 の本人の討は三本とも0』）：探り _osk6probe で追い討ちは五十三m に出た後、
  //   手前の味方に当たって本人から離れ（53→80m）、味方に討たれて段が済んでいた（focusMeRange 14 の外では手前の味方を先に狙う）。
  //   本人へ六十m 内なら味方に構わず本人へ斬り込ませる（道明寺の薄田・姉川の寄せと同じ手。?osk6go=0 で前）
  if (OSK6GO) g.focusMeRange = 60;
  //   osk6far（12/26 01:35 UTC クラウド b_osaka 持ち主・台帳 16450 の【未】『段6 の本人の討は三本とも0』）：探り act bot 0129 の POSLOG で、追い討ちは本人の五十九m に出たが、
  //   本人が麓（z42）へ退くと六十m の外になり、手前の味方を狙って丸の方（八十二〜八十五m）へ戻り、三十秒そこで味方と斬り合っていた。本人の間合いに来たのは
  //   六十秒の打ち切りの十五秒前で、本人の討0のまま段が切れた。本人を狙う間を寄せの間（百二十m）と同じにし、出た時から本人へ駆けさせる（?osk6far=0 で前）
  if (OSK6FAR) g.focusMeRange = 120;
  //   osk6go の二（12/25 23:55 UTC 同じ持ち主・act bot 2302 で段6 二十秒・本人の討0）：味方が追い討ちを先に五人討ち、四十m 内に誰も居ず二十秒の抜けで済んだ。
  //   味方の刃をさらに弱め（0.3→0.12）、本人の相手として残す。抜けの秒は下の OSK6GO で二十→三十に
  if (OSK6GO && OSK6ME) g.npcTakeMult = 0.12;
  // osk6fort（12/26 00:10 UTC クラウド b_osaka 持ち主・探り act bot 0007）：追い討ちは五十四m に出た後、本人へ寄らず 54→70m と丸へ離れ、十五秒で七人のうち六人が丸へ消えた
  //   （本人の討0・段6 三十秒）。根＝b_k11_sanadamaru.js の「砦を守る AI」が⑥の後二十秒で seekRange 四十以上の attack の組を丸へ引かせていた（徳川編の追い縋る槍は g._k1497 で外してある）。
  //   この組も払い終えるまで外し、一秒ごとに寄せの的を本人へ移す（徳川編 k11s6w と同じ手。払った後は常の砦の AI で丸へ引く・?osk6fort=0 で前）
  if (OSK6FORT) g._k1497 = true;
  // osk6pop（12/25 20:40 UTC クラウド b_osaka 持ち主・台帳 16108 の【未】『追い討ちが遠くに立つ訳』）：追い討ちは本人から三十四〜四十六m の画面の外に立てるのに、
  //   出た兵は spawn_hide.js（戦の途中の新しい組を端の群れ・陣から歩かせる）に組ごと百二十m 先へ回され、着く前に段6 の六十秒が切れていた。
  //   立てる所は画面の外を選んであるので、この組だけはその場に出す（g.popOk・他の戦と同じ口。?osk6pop=0 で前）
  if (OSK6POP) g.popOk = true;
  //   続き（20:55）：その場に出しても追い討ちは四十五〜七十m に立ったまま本人に寄らなかった（探り _osk6probe：段6 の十五秒で 53→70m）。
  //   根＝wave_gather.js（小さい寄せを出所で待たせて波にまとめる）が二十人より少なく五十五m 内でない組を出所に留めていた。
  //   この組は本人一人に食らいつく筋なので待たせず（g.k781solo）、駆けて追わせる（g.paceFree・兵に駆け足5.2 を付ける）
  if (OSK6POP) {
    g.k781solo = true; g.paceFree = true;
    const run = () => { for (const x of g.units) if (x.alive && !x.mounted) x._catchRun = 5.2; };
    run(); rt.after(0.5, run); rt.after(2, run);
  }
  // osk6go の三（12/25 23:58 UTC act bot 2349）：崩れぬ間の三十秒の切れ目で追い討ちが一度に崩れ、四十m 内に誰も居なくなって三十秒・本人の討0で済んだ。
  //   崩れぬ間を五十秒へ（六十秒の打ち切りは今のまま）
  rt.after(OSK6GO ? 50 : 30, () => { g.noRout = false; });
  rt.say('足軽', '後ろから真田の槍が追うてくるぞ！', 3);
  rt.flags._osk6g = g; osk6Rt = rt;
  return g;
}
// osk6bot（12/26 00:50 UTC クラウド b_osaka 持ち主・探り _osk6kprobe）：段6 の六十秒、追い討ちが本人の二〜六m に居ても本人の刃は一度も当たらず（army.damage の本人の当たり0）、
//   当たったのは皆味方の刃（命1 で残された二人は本人に残す k1489 のまま立っていた）。根＝遊び手の頭（k11_sanadamaru.botBrain）は段6 を麓の決まった所 (16,44) へ歩いて立つだけで、
//   刃を振らなかった（人は食らいついた追い討ちへ振り向いて突く）。遊び手の側の直し（追い討ちの数・強さは同じ）：段6 に追い討ちが四十m 内に居れば、一番近い者へ寄って突く（?osk6bot=0 で前）
const OSK6BOT = OSK6 && !/[?&]osk6bot=0(&|$)/.test(globalThis.location?.search || '');
//   段6 は段の頭（b_depth の dp.on）の間なので、playbot は botBrainDepth が無いと戦の頭を通さず共通の depthBot だけを回す（探り：段6 の間 botBrain の呼ばれ0）。
//   追い討ちが立っている段6 の間だけ戦の頭を通す（払った後・他の段は今まで通り depthBot。k11 の頭も dp.on なら depthBot を回す）
let osk6Rt = null;
const OSK2TG = !/[?&]osk2tg=0(&|$)/.test(globalThis.location?.search || '');
const osk6Live = () => { const F = osk6Rt?.flags; return !!(OSK6BOT && F && F.step === 6 && !F.ending && F._osk6g && F._osk6g.units.some((x) => x.alive && !x.fleeing && !x.gone)); };
// osk4g3（12/26 14:45 UTC クラウド b_osaka 持ち主・act bot 1433-2／1434＝④ 討0・頭0/突0〜1）：③の西の口の槍（F._osk3g）は③を出ても丸の内へ戻る間
//   flags に残り、遊び手の頭は④でもその戻る槍を先に選んで、④で打って出た槍（s4Sally）へ一度も向かなかった。③の槍を頭に選ぶのは③の間だけにする（遊び手の動きだけ）。?osk4g3=0 で前
const OSK4G3 = !/[?&]osk4g3=0(&|$)/.test(globalThis.location?.search || '');
const osk3Live = () => { const F = osk6Rt?.flags; return !!(OSK3BOT && F && !F.ending && (!OSK4G3 || F.step === 3) && F._osk3g && F._osk3g.units.some((x) => x.alive && !x.fleeing && !x.gone)); };
// osk4bot（12/26 09:50 同じ持ち主）：④も段の頭の間。osk4need で締めを待つ間だけ戦の頭を通し、打って出た槍の一番近い者を突く（遊び手の動きだけ）
const osk4Live = () => { const F = osk6Rt?.flags; return !!(F && F.step === 4 && !F.ending && F._osk4need && F.s4Sally && F.s4Sally.units.some((x) => x.alive && !x.fleeing && !x.gone)); };
const osk2Live = () => { const F = osk6Rt?.flags; return !!(F && F.step === 2 && !F.ending && F._osk2need && F.s2G && F.s2G.units.some((x) => x.alive && !x.fleeing && !x.gone)); };
Object.defineProperty(sanadamaru, 'botBrainDepth', { get: () => osk6Live() || osk3Live() || osk4Live() || osk2Live(), configurable: true, enumerable: true });
sanadamaru.botBrain = function (b, inp, tools) {
  const F = b.flags, p = b.player, u = p?.u, g = (OSK3BOT && (!OSK4G3 || F.step === 3) && F._osk3g) || (F._osk4need && F.step === 4 && F.s4Sally) || (F._osk2need && F.step === 2 && F.s2G) || F._osk6g;
  if (g && ((OSK6BOT && g === F._osk6g && F.step === 6) || (OSK3BOT && (!OSK4G3 || F.step === 3) && g === F._osk3g) || (g === F.s4Sally && F._osk4need) || (g === F.s2G && F._osk2need)) && !F.ending && u?.alive && u.hp >= u.maxHp * 0.35 && tools?.patientStrike) {
    let e = null, bd = 40;
    for (const x of g.units) if (x.alive && !x.fleeing && !x.gone && !(OSK2TG && (x.dying || x.woundOut || x.downed || x.noTarget))) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; e = x; } }
    if (g === F.s4Sally) OSK4B.n++;
    if (g === F.s2G) OSK4B.n2++;
    if (e) {
      if (g === F.s4Sally) OSK4B.s++;
      if (g === F.s2G) OSK4B.s2++;
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.7 : 2.8;
      inp.quickCmd = null; inp.guardHold = false;
      if (bd > reach * 0.85) { inp.runHeld = bd > 8; tools.goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85); return; }
      inp.k.delete('KeyW');
      tools.patientStrike(p, inp, e, bd, true);
      return;
    }
  }
  return k11_sanadamaru.botBrain.call(this, b, inp, tools);
};
// 締め：「振り返ると……六文銭の旗が、まだ立っている」の台詞で、本人が丸の方へ振り返る（11/10 遊んだ：竹束の陣で南を向いたまま、
//   和議・堀の埋め立て・丸の破却の場面（k11/wagi.js）が背中の側で起きて一つも見えなかった）。下知の台詞に合わせた一度だけの振り向き
sanadamaru.win = function (rt) {
  const was = rt.flags.ending;
  k11_sanadamaru.win.call(this, rt);
  if (!was && rt.flags.ending) rt.after(4.4, () => { rt.flags.sanaTurnT = rt.t; });
};
function turnBack(rt, dt) {
  const F = rt.flags, p = rt.player;
  if (F.sanaTurnT == null || !p || !p.u || rt.t - F.sanaTurnT > 2.4) return;
  const want = Math.atan2(0 - p.u.pos.x, -40 - p.u.pos.z);   // 真田丸の中心（b_k11_sanadamaru.js の C）
  let d = (want - p.yaw) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  p.yaw += d * Math.min(1, dt * 2.6);
}
// 11/19 08:36〜08:45 クラウド持ち主 chu bot 三回：③「真田丸の西へ回り込め」が百三十一〜二百三十五秒（戦が六百五十八〜七百四十七秒）。
//   初めての人は撃たれると退いて立ち止まり、この段（push）の上限が無い（limit Infinity）ので西の脇へ着くまで段が進まなかった。
//   act bot は四十〜五十秒で着く。前田編は百二十秒で西の脇へ着いた物として次（横の鉄砲衆）へ進める（撃つ所・数は変えない）
// 丸の形（b_k11_sanadamaru.js の C・PW・FENCE_R・polar・angOf・rOf と同じ式）：本人から行き先へのまっすぐの道が柵の内を通る時、柵の外の弧の上の一歩先を返す
const ARC_C = { x: 0, z: -40 }, ARC_PW = 2.5, ARC_FR = 46;
const arcSq = (a) => 1 / Math.pow(Math.abs(Math.sin(a)) ** ARC_PW + Math.abs(Math.cos(a)) ** ARC_PW, 1 / ARC_PW);
const arcR = (x, z) => Math.pow(Math.abs(x - ARC_C.x) ** ARC_PW + Math.abs(z - ARC_C.z) ** ARC_PW, 1 / ARC_PW);
function arcPin(p, at) {
  let cut = false;
  for (let t = 0.15; t < 0.9 && !cut; t += 0.15) cut = arcR(p.x + (at.x - p.x) * t, p.z + (at.z - p.z) * t) < ARC_FR + 1.5;
  if (!cut) return null;
  const ac = Math.atan2(p.x - ARC_C.x, p.z - ARC_C.z), a1 = Math.atan2(at.x - ARC_C.x, at.z - ARC_C.z);
  const da = /[?&]oskwall=0/.test(globalThis.location?.search || '') ? a1 - ac : Math.atan2(Math.sin(a1 - ac), Math.cos(a1 - ac));
  const a = ac + Math.sign(da) * Math.min(0.35, Math.abs(da)), rr = (ARC_FR + 6) * arcSq(a);
  return { x: ARC_C.x + Math.sin(a) * rr, z: ARC_C.z + Math.cos(a) * rr };
}
// 12/12 19:50 UTC クラウド b_osaka 持ち主 act bot --mobile（1928 の二本に一本・POSLOG 一秒）：③で本人が丸の東の裏の柵の際 (46,-45)（柵の線の上）に入ると、
//   弧の上の印 (51,-26) は柵の向こうで、本人は百五十秒動けず（速0〜2）「横の鉄砲衆」も一度も斬り合わず〔失〕・410秒で負け。
//   弧の角の差も一周を回さず（-π〜π に畳まず）測っていた。→ 角の差を畳み、印が柵越しなら、柵越しでない弧の点（内と外の二つの輪・左右へ0.15 ずつ）のうち
//   行き先の角に一番近い所へ印を替える（数・強さ・刻限は同じ。?oskwall=0 で前）
const OSKWALL = !/[?&]oskwall=0/.test(globalThis.location?.search || '');
const wrapA = (d) => Math.atan2(Math.sin(d), Math.cos(d));
function arcFree(rt, p, at, pin, C) {
  if (!OSKWALL || !pin || !rt.army?.wallBetween) return pin;
  // 柵越しの見極めは半秒に一度（毎コマ二十六本の線を引かない・重さ）
  if (C && C._owT > rt.t - 0.5) return C._owQ || pin;
  const q0 = arcFree0(rt, p, at, pin);
  if (C) { C._owT = rt.t; C._owQ = q0 === pin ? null : q0; }
  return q0;
}
function arcFree0(rt, p, at, pin) {
  const wb = (q) => { try { return rt.army.wallBetween(p, -1, q, false); } catch (e) { return false; } };
  if (!wb(pin)) return pin;
  const ac = Math.atan2(p.x - ARC_C.x, p.z - ARC_C.z), a1 = Math.atan2(at.x - ARC_C.x, at.z - ARC_C.z);
  let best = null, bs = 1e9;
  for (let k = -6; k <= 6; k++) for (const rr0 of [ARC_FR + 6, ARC_FR - 4]) {
    const a = ac + k * 0.15, rr = rr0 * arcSq(a);
    const q = { x: ARC_C.x + Math.sin(a) * rr, z: ARC_C.z + Math.cos(a) * rr };
    if (Math.hypot(q.x - p.x, q.z - p.z) < 4 || rt.world?.walkable?.(q.x, q.z) === false || wb(q)) continue;
    const s = Math.abs(wrapA(a1 - a));
    if (s < bs) { bs = s; best = q; }
  }
  return best || pin;
}
sanadamaru.push = function (o) {
  const st = k11_sanadamaru.push.call(this, o);
  if (o.label === '西の脇') {
    st.limit = 120;
    // K582 11/21 14:18 下を見よ。段の始めから深手の人は段ごと飛ばさない（この段で十撃たれて四十五を割った時だけ退く）
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      const F = rt.flags, u = rt.player.u;
      if (C.hpIn == null) C.hpIn = u.hp;
      // 12/05 03:45 UTC クラウド b_osaka 持ち主 act bot --mobile 七本のうち三本：「西へ回り込め」の二十五秒目に③の小段六つが同じ秒に飛んだ（181・177・165秒）。
      //   11/22 から③は槍が出るまで命の下限三割（b_k11_sanadamaru.js）で撃ち抜かれて倒れる事は無いのに、この命四十五の退きが櫓の数発で必ず掛かっていた
      //   → 西の脇へ寄せる間の退きは徳川編と同じ（深手で印から三十m 外に二十秒・命二十五）に任せる。?osk45=1 で前の退き
      const old45 = /[?&]osk45=1/.test(globalThis.location?.search || '');
      if (F.step === 3 && (F.s3Bail || (old45 && u.alive && u.hp < 45 && u.hp < C.hpIn - 10))) {
        if (!F.s3Bail) { F.s3Bail = true; rt.say('足軽', '傷が深い……このままでは撃ち殺される！', 3); }
        return true;
      }
      // 12/05 14:45 UTC クラウド b_osaka 持ち主 act bot --mobile（1425 の一本・POSLOG）：通り道の印（via・柵の外の正面の西寄り）が本人の居所に関わらず二十秒で
      //   遠い西の脇 (-67,-21) へ替わり、まだ丸の正面の東 (24,20)〜(32,16) に居た本人は丸の東を回って (50,-28) へ行き、続く「横の鉄砲衆」も東から回った（③ 172秒）。
      //   本人が通り道より二十m 以上東に居る間は、三十五秒の刻限まで通り道の印のまま（刻限・数・強さは同じ。?oskvia=0 で前）
      const pq = u.pos;
      const el2 = C.viaOn && o.via && el >= 20 && el < 35 && pq.x > o.via.x + 20 && !/[?&]oskvia=0/.test(globalThis.location?.search || '') ? 19.9 : el;
      const r = tick.call(st, rt, C, m, ctx, el2, dt);
      // 12/12 19:00 UTC クラウド b_osaka 持ち主 act bot --mobile 四本（1855・POSLOG）の二本：本人が丸の東の裏 (46,-46) へ回ったまま、
      //   西の脇の印 (-67,-21) へまっすぐの道が丸を割り、五十五秒動けず（速0）。続く「横の鉄砲衆を抑えよ」も (46,-42) から一度も斬り合わず百二十秒で〔失〕・309秒で負け。
      //   まっすぐの道が柵の内を通る間は、印を柵の外の弧の上（0.35 ずつ正面寄り）に出して回り道を見せる（徳川編の「横の鉄砲衆」の印と同じ。数・強さ・刻限は同じ。?oskarc=0 で前）
      if (!r && !/[?&]oskarc=0/.test(globalThis.location?.search || '') && C.at) {
        if (C._oskAt !== C.at) { C._oskAt = C.at; rt.marker('dp', () => C._oskPin || C.at, o.label, { h: 3 }); }
        C._oskPin = u.alive ? arcFree(rt, u.pos, C.at, arcPin(u.pos, C.at), C) : null;
      }
      return r;
    };
  }
  return st;
};
// 12/05 16:00 UTC クラウド b_osaka 持ち主 act bot --mobile 三本（段の移りを〇・一秒ごとに記録・1552）：戦 496〜537秒で三本とも七分を越え、
//   一番長い小段は③の「横の鉄砲衆を抑えよ」60〜68秒（本人が鉄砲衆の四十m 内へ寄せた後、六十秒の刻限まで撃ち合うだけ）。
//   前田編は本人が寄せた後は四十秒で鉄砲衆を塀の内へ引かせる（数・強さ・寄せた刻三十五秒・半ばを討つ決まりは同じ。?osksub=0 で前）
sanadamaru.subdue = function (o) {
  const st = k11_sanadamaru.subdue.call(this, o);
  if (/[?&]osksub=0/.test(globalThis.location?.search || '')) return st;
  const tick = st.tick;
  st.tick = function (rt, C, m, ctx, el, dt) {
    if (C.playerPressed && !C._osk40 && (C.elT || 0) + dt >= 40) { C._osk40 = true; C.elT = 60; }
    const r = tick.call(this, rt, C, m, ctx, el, dt);
    // 横の鉄砲衆の弧の印（k11 の C.pin）も、柵越しなら柵越しでない弧の点へ（上の arcFree・?oskwall=0 で前）
    const pu = rt.player?.u;
    if (!r && C.pin && C.at && pu?.alive) C.pin = arcFree(rt, pu.pos, C.at, C.pin, C);
    return r;
  };
  return st;
};
// K582 11/21 14:18 クラウド osaka 定時（?lang=en の act bot --mobile）：③の始め「西へ回り込め」の途中、正面の前 (-1,15) で
//   櫓と塀の内の鉄砲に命二十四まで削られても、この段（push）は bail3 が掛かっておらず退く下知が出ないまま254秒で倒れた。
//   前田編は西の脇へ寄せる間も命四十五で退く。退く先は、本人が丸の正面寄りにいれば六十m 余り西の窪地でなく、
//   近くの篠山の北の麓（櫓の狙いの外）にする（撃つ所・敵の数は変えない）
const RALLY = { x: 12, z: 32 };   // b_k11_sanadamaru.js の RALLY と同じ
sanadamaru.back = function (rt, who, text, o = {}) {
  const st = k11_sanadamaru.back.call(this, rt, who, text, o);
  if (o.label !== '西の脇の窪地' || !o.to) return st;
  const far = o.to, near = k11_sanadamaru.back.call(this, rt, who, text, { ...o, to: RALLY, label: '篠山の北の麓' });
  const fs = st.start, ft = st.tick;
  st.start = (rt2, C, m, ctx) => {
    const u = rt2.player && rt2.player.u;
    C.osakaNear = !!(rt2.flags.s3Bail && u && Math.hypot(u.pos.x - RALLY.x, u.pos.z - RALLY.z) < Math.hypot(u.pos.x - far.x, u.pos.z - far.z));
    return (C.osakaNear ? near.start : fs)(rt2, C, m, ctx);
  };
  // K582 12/05 04:30 UTC クラウド b_osaka 持ち主 act bot --mobile（449秒）：③の深手の退きで西の柵から麓 (12,32) まで八十m を三十五秒
  //   歩くだけになり（287→322秒）、戦が七分を越えた。深手の退きは、十八秒を過ぎて麓から五十m 内（丸から離れ篠山の陰に入った所）なら着いた事に（敵は弱めない）
  st.tick = (rt2, C, m, ctx, el, dt) => {
    if ((C.osakaNear ? near.tick : ft)(rt2, C, m, ctx, el, dt)) return true;
    const p = rt2.player && rt2.player.u;
    if (rt2.flags.s3Bail && el >= 18 && p && p.alive && C.at && Math.hypot(C.at.x - RALLY.x, C.at.z - RALLY.z) < 1
      && Math.hypot(p.pos.x - RALLY.x, p.pos.z - RALLY.z) < 50) { C.arr = true; return true; }
    // 12/05 20:00 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：描かずの速回し（_osk_steps.mjs）で③の退き（西の脇の窪地へ）が 24・35秒。
    //   本人は既に柵の十六m 外（丸の真ん中から六十八m・(-23,24)）に居るのに、窪地 (-60,-7) まで五十m を歩き直していた（戦 439秒）
    //   → 十二秒を過ぎて丸の真ん中から六十二m より外（柵の十六m 外・櫓の狙いの外れ）なら退いた事に（敵は弱めない。?osk3back=0 で前）
    if (el >= 12 && p && p.alive && Math.hypot(p.pos.x, p.pos.z + 40) >= 62 && !/[?&]osk3back=0/.test(globalThis.location?.search || '')) { C.arr = true; return true; }
    return false;
  };
  return st;
};
// ③ 横の鉄砲衆を抑える段が三分半続いた（11/10 遊んだ：210→430 秒。手本は第二の攻め全体で二分半）。
//   百十秒寄せ続ければ、半ばを討てなくても鉄砲衆は塀の内へ引く（引かせ方は徳川編の段のまま）
// 12/05 16:45 UTC クラウド b_osaka 持ち主：下の定めが上の 16:10 の定め（寄せた後四十秒で引かせる）を k11 から作り直して消していた
//   （③のこの小段が 57〜61秒のまま）→ 上の定めの上に重ねる
const subdue1610 = sanadamaru.subdue;
sanadamaru.subdue = function (o) {
  const st = subdue1610.call(this, o), tick = st.tick;
  // 12/05 03:55 UTC クラウド b_osaka 持ち主：③の始めの飛びを直した後、act bot --mobile 六本のうち四本が 530〜541秒（七分を越す）。この段が 38〜76秒 → 七十五秒で引かせる
  // 12/05 19:45 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：描かずの速回し三本（_osk_steps.mjs）で戦 427〜445秒・この段 36・40・76秒（本人が寄せきれない回は七十五秒の刻限まで）
  //   → 五十秒で引かせる（寄せた後の四十秒・数・強さは同じ。?osksub50=0 で七十五秒）
  const capS = /[?&]osksub50=0/.test(globalThis.location?.search || '') ? 75 : 50;
  st.tick = (rt, C, m, ctx, el, dt) => { if (el > capS) C.pressT = Math.max(C.pressT || 0, 100); return tick.call(st, rt, C, m, ctx, el, dt); };
  // 12/20 05:20 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 0513：本人が鉄砲衆の持ち場の二十三m 内 (-48,-25) で四十秒撃たれながら寄せ、
  //   この段で三人討ったのに、共通の物差し（場に段の半分）に届かず 417秒に「持ち場の務めを果たせず」で負け）。
  //   徳川編（k11 の K11S3ME）と同じく、本人が二十八m 内へ二十五秒寄せたら（一人討てば十二秒）務めを果たした事に（数・強さ・刻限は同じ・?osk3me=0 で前）
  if (!st.didMission && !/[?&]osk3me=0/.test(globalThis.location?.search || '')) {
    // 12/23 21:30 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 2113 の一本が 360秒に「持ち場の務めを果たせず」で負け：本人は印 (-45,-7) の二十m 内で
    //   西の口から出た槍七人と二十秒余り突き合い、この段で七人討ったが、寄せた秒（印の内で振った秒は半分・K1305）が十一秒で十二秒に届かなかった）
    //   → 寄せた秒が六秒あり、この小段で三人討っていれば務めを果たした事に（守りの兵を討ち払いながら寄せた＝務めの途中。数・強さ・刻限は同じ・?osk3k3=0 で前）
    const k3 = !/[?&]osk3k3=0/.test(globalThis.location?.search || '');
    st.didMission = (rt, C) => (C.meT || 0) >= 25 || (C.meT || 0) >= 12 && (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || k3 && (C.meT || 0) >= 6 && (rt.stats?.kills || 0) - (C.k0 || 0) >= 3;
  }
  return st;
};
// osk3w（12/26 04:00 UTC クラウド b_osaka 持ち主・K1497「達成しやすく、チェックマークが頻繁に現れると簡単すぎる」）：
//   act bot --mobile 描かず 0333 で③の段（136〜270秒）の本人の討0。「横の鉄砲衆を抑えよ」は寄せた後の四十秒・五十秒の刻限で、一人も討たずに済んでいた（着いて待つだけの段）。
//   前田編は、鉄砲衆が塀の内へ引く時、引き口を守る真田の槍（侍一・足軽四）が丸の側の画面の外から本人へ懸かり、この小段で本人が二人討つ
//   （一人討って四十m 内に残りがいなくても可）まで済まない。六十秒で打ち切って次へ（負けにはしない）。味方の刃は弱めて本人の相手に残す。
//   鉄砲衆の数・強さ・刻限は同じ。上限は pruneFar で遠い暇な兵を空けてから出す（映る兵は外さない）。?osk3w=0 で前
const OSK3W = !/[?&]osk3w=0(&|$)/.test(globalThis.location?.search || '');
const OSK3L = [];
// osk3bot（12/26 04:40 UTC クラウド b_osaka 持ち主）：0404 の一本で槍が出たのに六十秒の打ち切りまで本人の討0。段6 の osk6far・osk6bot と同じ根＝
//   ①本人が六十m（focusMeRange）の外へ動くと槍は手前の味方を狙って本人へ来ない → 本人を狙う間を百二十m に
//   ②③の段は段の頭（dp.on）の間なので遊び手は共通の depthBot だけを回し、懸かって来た槍へ振り向いて突かない → 槍が立つ間だけ戦の頭を通し一番近い槍を突く（遊び手の動きだけ）
//   数・強さ・刻限は同じ。?osk3bot=0 で前
const OSK3BOT = OSK3W && !/[?&]osk3bot=0(&|$)/.test(globalThis.location?.search || '');   // bot の記録（botStat の『引き口』）：出たか・出なかった訳・討った数・秒
const OSK0102CH = !/[?&]osk0102ch=0(&|$)/.test(globalThis.location?.search || '');
function osk3Guard(rt, me) {
  let tot = 0; for (const x of rt.army.units) if (x.alive && !x.gone) tot++;
  let over = tot + 5 - (rt.def?.realCap ?? 250);
  const idle = (x) => x.team === me.team && !x.group?.isPlayerSquad && !x.atk && !x.target;
  if (over > 0) over -= pruneFar(rt, me, over, idle, 130);
  if (over > 0) pruneFar(rt, me, over, idle, 90);
  const base = Math.atan2(0 - me.pos.x, -40 - me.pos.z);
  let at = null;
  for (const d of [30, 36, 42]) {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9]) {
      const a = base + k * 0.35, q = { x: me.pos.x + Math.sin(a) * d, z: me.pos.z + Math.cos(a) * d };
      if (rt.world?.walkable?.(q.x, q.z) === false || arcR(q.x, q.z) < ARC_FR + 2) continue;
      if (rt.camera && seenSpot(rt, q.x, q.z, 6)) continue;
      at = q; break;
    }
    if (at) break;
  }
  if (!at) { rt.flags.osk3why = 'spot'; return null; }
  const lk = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
  const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '引き口を守る真田の槍', popOk: true, k712here: true, capKeep: 5, anchor: at, facing: Math.atan2(me.pos.x - at.x, me.pos.z - at.z), width: 5, aggro: 14, order: 'attack', seekRange: 120, noRout: true },
    [{ type: 'samurai', n: 1, o: lk }, { type: 'ashigaru', n: 4, o: lk }]);
  if (!g) return null;
  g.dmgMult = 0.4; g.sortie = true; g.focus = me; g.focusMeFirst = true; g.focusMeRange = OSK3BOT ? 120 : 60; g.npcTakeMult = 0.12; g._k1497 = true; g.noSleepFar = true;
  return g;
}
if (OSK3W) {
  const subdueW = sanadamaru.subdue;
  sanadamaru.subdue = function (o) {
    const st = subdueW.call(this, o), tick = st.tick;
    st.tick = function (rt, C, m, ctx, el, dt) {
      let H = C.osk3w;
      if (!H) {
        if (!tick.call(this, rt, C, m, ctx, el, dt)) return false;
        const P = rt.player?.u;
        if (!C.subdued || C.timeout || !P?.alive || rt.flags.ending) { OSK3L.push(`無:${C.subdued ? '' : '未抑'}${C.timeout ? '切' : ''}${Math.round(el)}秒`); return true; }
        const got0 = (rt.stats?.kills || 0) - (C.k0 || 0);
        if (got0 >= 2 && !/[?&]osk3wall=1/.test(globalThis.location?.search || '')) { OSK3L.push(`無:討${got0}`); return true; }   // ?osk3wall=1：試しに必ず出す
        const k0w = got0 >= 2 ? (rt.stats?.kills || 0) : (rt.stats?.kills || 0) - got0;
        rt.flags.osk3why = '';
        const g = osk3Guard(rt, P);
        if (!g) { OSK3L.push('無:' + (rt.flags.osk3why || '組')); return true; }
        H = C.osk3w = { g, t: el, k0: k0w, say: el };
        rt.flags._osk3g = g; osk6Rt = rt;
        rt.obj('dp', '引き口を守る真田の槍を討て', 'main');
        rt.say('足軽', '鉄砲衆の引き口を真田の槍が守っている！　討ち払え！', 3.2);
      }
      // osk1228ov（12/28 13:50 UTC クラウド b_osaka 持ち主・act bot 1336＝『引き口 出:討1・切』が百三回並んだ）：済んだ後もこの tick が呼ばれ、
      //   毎回『切』を足して本人の組の旗（_k1497・npcTakeMult）を戻し直していた。済んだら何もせず済を返す（?osk1228ov=0 で前）
      if (H.over && !/[?&]osk1228ov=0(&|$)/.test(globalThis.location?.search || '')) return true;
      const g = H.g, P = rt.player.u, got = (rt.stats?.kills || 0) - H.k0;
      const near = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40).length;
      // 12/26 06:55 UTC クラウド b_osaka 持ち主（act bot ?osk3wall=1 0646-3：『出:討1・0秒』＝槍は画面の外〔四十m より先〕から出るので、出た一コマ目に near 0 で
      //   『一人討って四十m 内に残り無し』が通り、槍が本人に届く前に済んでいた）：四十m 内に一度でも槍が来てからだけ、この抜けを効かせる（?osk3near=0 で前）
      if (near) H.met = true;
      const metOk = H.met || /[?&]osk3near=0(&|$)/.test(globalThis.location?.search || '');
      if (got >= 2 || (got >= 1 && !near && metOk) || !g.count) { OSK3L.push(`出:討${got}・${Math.round(el - H.t)}秒${g.count ? '' : '・尽'}`); H.over = true; g._k1497 = false; g.npcTakeMult = 1; rt.flags._osk3g = null; return true; }
      if (el - H.t > 60 || !P.alive) { OSK3L.push(`出:討${got}・切`); H.over = true; g._k1497 = false; g.npcTakeMult = 1; rt.flags._osk3g = null; return true; }
      // osk0102ch（01/02 05:25 UTC クラウド b_osaka 持ち主・せっかち bot --mobile 0503＝★★『64秒、任務札が変わらず敵もいない』・引き口 出:討0・切）：
      //   引き口の槍は本人から三十〜四十二m の見えない所に据え（fixed・aggro 14）、本人が寄らないと六十秒だれも来ず、切で済んでいた。
      //   十二秒たっても槍が本人の四十m 内に一度も来ていなければ、槍の方から本人の八m 手前まで駆け寄り（k11 の chargeToPlayer と同じ形）、十四m 内で掛かる
      //   （数・強さ・出所・六十秒の刻限は同じ・出し入れ無し・?osk0102ch=0 で前）
      if (OSK0102CH && P.alive && !H.met && el - H.t > 12 && !H.chArr && (H.chT ?? -9) + 1.5 <= el) {
        H.chT = el;
        const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
        if (d < 14) { H.chArr = true; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.noFrontline = false; for (const x of g.units) { x.moveTo = null; x.aiT = 0; } }
        else { const w = { x: P.pos.x + dx / d * 8, z: P.pos.z + dz / d * 8 }; g.fixed = false; g.noFrontline = true; g.order = 'move'; g.dest = w; g.anchor = { x: w.x, z: w.z }; g.keepMoveOrder = true; for (const x of g.units) { x.target = null; x.moveTo = null; x.aiT = 0; } }
      }
      if (H.chArr === undefined && H.met && g.order === 'move') { H.chArr = true; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.noFrontline = false; }
      if (P.alive) { g.focus = P; rt.marker('dp', g.center(), '真田の槍', { h: 3 }); }
      rt.objProgress('dp', `あと${Math.max(1, 2 - got)}人`);
      if (el - H.say > 20) { H.say = el; rt.say('山崎長徳', '槍を合わせよ！　引き口を破れ！', 2.6); }
      return false;
    };
    return st;
  };
  const bs0 = sanadamaru.botStat;
  if (bs0) sanadamaru.botStat = function (...a) { return bs0.apply(this, a) + (OSK3L.length ? '・引き口 ' + OSK3L.join(' ') : ''); };
}
// 12/05 16:40 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：act bot --mobile 1552 三本で戦が 481〜524秒。
//   ②『柵へ寄れ』26〜45秒・『柵を引き倒せ』31〜40秒・③『西の柵を打ち倒せ』27〜42秒が長い →
//   前田編は、本人が柵の三十歩内に居て、柵の組が取り付いた（ramWorkT）か二十二秒たてば柵が倒れる・傾ぐ（数・強さ・撃つ所は同じ）。
//   ②の寄せは輪を広げるのを十八秒から・三十二秒で次へ。?osklen=0 で前
const OSK_LEN = !(typeof location !== 'undefined' && /[?&]osklen=0/.test(location.search || ''));
if (OSK_LEN) {
  const push0 = sanadamaru.push;
  sanadamaru.push = function (o) {
    if (o.label === '真田丸の正面') o = { ...o, wideT: Math.min(o.wideT || 60, 18), limit: Math.min(o.limit ?? Infinity, 32) };
    return push0.call(this, o);
  };
}
// 12/19 08:45 UTC クラウド b_osaka 持ち主（天王寺の関所 ✕ 点46：②の段の斬り合う兵の中央値0。正面へ寄せる三十秒余り、百m 内に敵187人が居ても刃の届く相手が0・
//   東の口の槍は「柵を引き倒せ」の二秒目まで出ない）：寄せ手が柵の際へ来れば、丸の兵は口から出て突き払った（打って出・docs/sanadamaru_spec_1109.md）。
//   前田編は、本人が正面の柵の四十m 内へ寄せたら、東の口の内の槍衆（今いる十人・新しく足さない）を柵の外の際へ出して寄せ手と斬り合わせ、
//   ③の西へ回る段に入ったら口の内へ戻す（数・強さ・撃つ所は同じ）。?osk2out=0 で前
const OSK2OUT = !/[?&]osk2out=0/.test(globalThis.location?.search || '');
const OSK2FOE = !/[?&]osk2foe=0/.test(globalThis.location?.search || '');
// 12/19 23:35 UTC 持ち主（描かずの探り _osk_s2probe：②で本人が篠山から柵へ下る 91〜116秒、東の口から出た槍二組は本人の四十六〜五十m 先で
//   的が本人の三十m・組の三十五m の外に誰も居ず本人だけを追い、後ろの前田の組（六十m 余り）と斬り合わず斬0 が二十五秒続いた）：
//   本人の九十五m 内に居る前田の兵なら組の六十m 内まで的に取る（数・強さは同じ）。?osk2wide=0 で前
const OSK2WIDE = !/[?&]osk2wide=0/.test(globalThis.location?.search || '');
const F2AT = polarM(0.2, FENCE_M + 5);
const OSK2LK = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
// 12/23 10:20 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 1000＝達成・討7・段2「柵」討0 刃の寄り 内17/狙51。描かずの探り _osk_s2probe で訳＝
//   共通の本物の上限 150（units.js K1270・12/21）が開戦の陣で埋まり、後で作る口の内の槍衆（十人）と丸の内の予備（二十人×四組）は二人ずつで立っていた。
//   ②で東の口から打って出るのは槍二人と予備二人の四人だけ・③の西の口も四人＝柵の前で斬り合う相手がいない）：
//   打って出る時だけ、口の槍は十人・予備は十二人で外に立てる（足りない分は本人から百m より遠く斬り合っていない名無しの味方を遠い順に外して空ける・一組四人は残す。
//   空かなければ capKeep で出す）。口の内へ戻る時は元の人数まで。強さ 0.4 倍は同じ。?osk2full=0 で前
const OSK2FULL = !/[?&]osk2full=0/.test(globalThis.location?.search || '');
function oskRoom(rt, add) {
  const me = rt.player && rt.player.u;
  if (!REALCAP_Q || !me || add <= 0) return;
  let n = 0; for (const x of rt.army.units) if (x.alive && !x.gone && !x.isPlayer) n++;
  let over = n + add - REALCAP_Q;
  if (over <= 0) return;
  const L = [], left = new Map();
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team !== me.team || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.atk || u.target || u.group?.isPlayerSquad || u.type === 'gun' || u.type === 'bow') continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d > 100) L.push([d, u]);
  }
  L.sort((a, c) => c[0] - a[0]);
  for (const [, u] of L) {
    if (over <= 0) break;
    const g = u.group;
    if (g && !left.has(g)) left.set(g, (g.units || []).filter((v) => v.alive && !v.gone).length);
    if (g && left.get(g) <= 4) continue;
    try { oskGo(rt, u); over--; if (g) left.set(g, left.get(g) - 1); } catch (e) { /* そのまま */ }
  }
}
// 打って出る人数（侍・足軽）を want まで足す。戻り値 [侍, 足軽, capKeep]
function oskFull(rt, nS, nA, want) {
  if (!OSK2FULL || nS + nA >= want) return [nS, nA, 0];
  const s = Math.max(nS, 1), a = want - s;
  oskRoom(rt, s + a - nS - nA);
  return [s, a, s + a];
}
// 12/23 12:45 UTC クラウド b_osaka 持ち主（10:45 の未・⑤「真田丸を突破せよ」の討0〜1）：描かずの探り _osk_s2probe T=440 で、⑤の打って出の四組
//   （真田大助の隊・伊木遠雄の隊・真田の槍の二番手・東の口の真田の兵）が共通の上限 150 で二人ずつしか立たず、本人の七十m 内の斬り合いは 3〜10 だけだった。
//   ②③の口の打って出（oskFull）と同じく、⑤で口から出る組だけは名の無い兵を一組十二人まで上限で削らずに出す（筋書きの数がそれより少なければその数）。
//   先に本人から百m より遠く斬り合っていない名無しの味方を遠い順に外して空ける（一組四人は残す）。強さ・刻・出所は同じ。?osk5full=0 で前
const OSK5FULL = !/[?&]osk5full=0/.test(globalThis.location?.search || '');
const S5OUT_RE = /^(丸の内から出た真田の槍|真田大助の隊|伊木遠雄の隊|真田の槍の二番手|東の口の真田の兵)$/;
function osk5Full(rt) {
  const A = rt.army;
  if (!OSK2FULL || !OSK5FULL || !REALCAP_Q || !A || A._osk5Full || typeof A.spawnSteps !== 'function') return;
  A._osk5Full = true;
  const ss = A.spawnSteps;
  A.spawnSteps = function* (g, list) {
    if (g && g.team === 1 && rt.flags.step === 5 && S5OUT_RE.test(g.name || '')) {
      const w = (list || []).reduce((a, sp) => a + (sp.o?.name || sp.name ? 0 : sp.n ?? 1), 0);
      if (g._osk5Left == null) { g._osk5Left = 12; oskRoom(rt, 12); }   // 一コマ二人ずつの残り（queueSpawn）も同じ組の十二人の内で数える
      const k = Math.min(w, g._osk5Left);
      if (k > 0) { g.capKeep = k; g._osk5Left -= k; }
    }
    return yield* ss.call(this, g, list);
  };
}
function osk2Out(rt) {
  const F = rt.flags;
  if (F._osk2g !== undefined) return;
  F._osk2g = null;
  const gi = (rt.army.groups || []).find((q) => q.name === '東の口の内の槍衆' && q.count > 0 && !q.routed);
  if (!gi) return;
  // 丸の内は塀と閉じた口で塞がれ、内の組は外へ歩けない（要を柵の外に置くと塀の内 (26,-23) で止まった）→ 内の十人を丸へ引いた物として外し、
  //   同じ数を東の口の外に立てて柵の際へ出す（徳川編の打って出 sallyFromReserve と同じ手・本物の兵の数は増えない）
  // 12/19 10:30 UTC 持ち主：fixed を付けないと共通の K712（戦の途中の寄せの組は本人の百二十m 先に立てる・bhelp.js enemyGroup）で (63,-84) へ移され、四十秒歩いた。口の外に立てる（fixed・k712here）
  const home = { x: gi.anchor.x, z: gi.anchor.z }, fac = gi.facing;
  const us = gi.units.filter((u) => u.alive && !u.gone);
  const nS = us.filter((u) => u.type === 'samurai').length, nA = us.length - nS;
  for (const u of us) { try { oskGo(rt, u); } catch (e) { /* そのまま */ } }
  const [fS, fA, ck] = oskFull(rt, nS, nA, 10);
  const g = enemyGroup(rt, { faction: 'toyotomi', name: '東の口から出た真田の槍', popOk: true, fixed: true, k712here: true, anchor: PORT_M(1), facing: -0.6, width: 6, aggro: 16, order: 'attack', seekRange: 40, noRout: true, ...(ck ? { capKeep: ck } : {}) },
    [{ type: 'samurai', n: fS, o: OSK2LK }, { type: 'ashigaru', n: fA, o: OSK2LK }]);
  g.popOk = true; g.fixed = false; g.anchor = { x: F2AT.x, z: F2AT.z }; g.dest = { x: F2AT.x, z: F2AT.z }; g.dmgMult = 0.4; g.sortie = true;   // popOk：口から出る兵（共通の新手の出所 spawn_hide.js で遠くの群れへ移さない）
  g._osk2home = home; g._osk2fac = fac; g._osk2n = [nS, nA];
  F._osk2g = g;
  if (OSK2RES) osk2Res(rt);
  rt.say('足軽', '東の口から槍が出た！　柵の前で迎え撃て！', 3);
}
// 12/19 14:45 UTC クラウド b_osaka 持ち主（関所 ✕ 点44：②の柵の前六十八秒 敵189 斬0。打って出た槍は十人だけで段の半分も斬り合いが続かない）：
//   丸の内の真田の予備（二十人×四組・hold のまま本人の四十〜六十m 奥）のうち東の口に一番近い一組を、口の槍と一緒に柵の外へ出す
//   （内の兵を外して同じ数を口の外に立てる＝本物の兵の数は増えない・強さは口の槍と同じ。③で口へ戻し丸の内の持ち場に立て直す）。?osk2res=0 で前
// 12/19 14:55 UTC 同（描かずの探り・prototype/tools/_osk_probe1219.mjs git 外）：口の槍と予備は本人が柵の六十m 内に来た 90秒に出て、110〜135秒は斬り合う（斬 5〜14）が、
//   ②の始め 67〜90秒は本人が柵へ歩く間で斬り合い0（段の半分）。真田は寄せが空堀の前へ来る所で打って出た → 本人が柵の百m 内に入ったら出し、
//   本人の八十五m 内なら前田の兵へ寄せて当てる（前は六十m・五十m。数・強さは同じ）。?osk2far=0 で前
const OSK2FAR = !/[?&]osk2far=0/.test(globalThis.location?.search || '');
const OSK2RES = !/[?&]osk2res=0/.test(globalThis.location?.search || '');
function osk2Res(rt) {
  const F = rt.flags, P1 = PORT_M(1);
  const R = (F.maruRes || []).filter((q) => q.count > 0 && !q.routed && q.anchor);
  if (!R.length) return;
  const gi = R.reduce((a, q) => (Math.hypot(q.anchor.x - P1.x, q.anchor.z - P1.z) < Math.hypot(a.anchor.x - P1.x, a.anchor.z - P1.z) ? q : a));
  const us = gi.units.filter((u) => u.alive && !u.gone);
  if (!us.length) return;
  const nS = us.filter((u) => u.type === 'samurai').length, nA = us.length - nS;
  const home = { x: gi.anchor.x, z: gi.anchor.z };
  for (const u of us) { try { oskGo(rt, u); } catch (e) { /* そのまま */ } }
  const at = polarM(0.45, FENCE_M + 5);
  const [fS, fA, ck] = oskFull(rt, nS, nA, 12);
  const g = enemyGroup(rt, { faction: 'toyotomi', name: '東の口から出た真田の予備', popOk: true, fixed: true, k712here: true, anchor: PORT_M(1), facing: -0.6, width: 8, aggro: 16, order: 'attack', seekRange: 40, noRout: true, ...(ck ? { capKeep: ck } : {}) },
    [{ type: 'samurai', n: fS, o: OSK2LK }, { type: 'ashigaru', n: fA, o: OSK2LK }]);
  g.popOk = true; g.fixed = false; g.anchor = { x: at.x, z: at.z }; g.dest = { x: at.x, z: at.z }; g.dmgMult = 0.4; g.sortie = true;
  for (const u of g.units) u.keepReal = true;
  g._osk2home = home; g._osk2fac = gi.facing || 0; g._osk2n = [nS, nA]; g._osk2res = true;
  F._osk2g2 = g;
}
// ③に入ったら東の口へ引かせ、口に着いたら丸の内へ戻った物として外し、元の口の内の槍衆を同じ数で立て直す
function osk2Tick(rt) {
  osk2TickG(rt, rt.flags._osk2g);
  osk2TickG(rt, rt.flags._osk2g2);
  const g3 = rt.flags._osk3g;
  if (g3) { if (rt.flags.step !== 3 && !g3._osk2back) osk2HomeG(rt, g3); osk2TickG(rt, g3); }
  const g4 = rt.flags._osk3g2;
  if (g4) { if (rt.flags.step !== 3 && !g4._osk2back) osk2HomeG(rt, g4); osk2TickG(rt, g4); }
}
// 12/19 23:45 UTC 持ち主（関所 ✕・③の西へ回る段の斬の中央値0。探り _osk_s2probe で本人が丸の西 (-56,-10)〜(-53,-48) を回る間、
//   西の口の内の槍衆十人は口の内 (四十m 余り) に hold のまま・塀越しで刃が届かず、本人の百m 内の斬り合いは0〜8）：
//   東の口と同じく、③で本人が西の口の百m 内に来たら内の十人を外し同じ数を西の口の外に立てて前田の兵へ当て、③を出たら口の内へ戻す
//   （本物の兵の数は増えない・強さは東の口の槍と同じ 0.4 倍）。?osk3out=0 で前
const OSK3OUT = !/[?&]osk3out=0/.test(globalThis.location?.search || '');
function osk3Out(rt) {
  const F = rt.flags;
  if (F._osk3g !== undefined) return;
  F._osk3g = null;
  const gi = (rt.army.groups || []).find((q) => q.name === '西の口の内の槍衆' && q.count > 0 && !q.routed);
  if (!gi) return;
  const home = { x: gi.anchor.x, z: gi.anchor.z }, fac = gi.facing, at = polarM(-0.97, FENCE_M + 9);
  const us = gi.units.filter((u) => u.alive && !u.gone);
  const nS = us.filter((u) => u.type === 'samurai').length, nA = us.length - nS;
  for (const u of us) { try { oskGo(rt, u); } catch (e) { /* そのまま */ } }
  const [fS, fA, ck] = oskFull(rt, nS, nA, 10);
  const g = enemyGroup(rt, { faction: 'toyotomi', name: '西の口から出た真田の槍', popOk: true, fixed: true, k712here: true, anchor: PORT_M(-1), facing: 0.6, width: 6, aggro: 16, order: 'attack', seekRange: 40, noRout: true, ...(ck ? { capKeep: ck } : {}) },
    [{ type: 'samurai', n: fS, o: OSK2LK }, { type: 'ashigaru', n: fA, o: OSK2LK }]);
  g.popOk = true; g.fixed = false; g.anchor = { x: at.x, z: at.z }; g.dest = { x: at.x, z: at.z }; g.dmgMult = 0.4; g.sortie = true;
  g._osk2home = home; g._osk2fac = fac; g._osk2n = [nS, nA]; g._osk2side = -1;
  F._osk3g = g;
  if (OSK3RES) osk3Res(rt);
  rt.say('足軽', '西の口からも槍が出た！', 3);
}
// 12/20 01:45 UTC クラウド b_osaka 持ち主（関所 ✕・③西へ回る段 斬0。探り _osk_s2probe：③に入ると東の口の槍は討たれて一〜二人、
//   西の口の槍九人だけが本人の二十〜五十m に居て、丸の内の予備二十人×三組は四十五〜五十m 奥の塀の内で hold のまま）：
//   東の口と同じく、西の口の槍が出る時に西の口に一番近い丸の内の予備の一組も西の口の外へ出し、③を出たら丸の内の持ち場へ戻す
//   （内の兵を外して同じ数を外に立てる＝本物の兵の数は増えない・強さは口の槍と同じ 0.4 倍）。?osk3res=0 で前
const OSK3RES = !/[?&]osk3res=0/.test(globalThis.location?.search || '');
function osk3Res(rt) {
  const F = rt.flags, P = PORT_M(-1);
  const R = (F.maruRes || []).filter((q) => q.count > 0 && !q.routed && q.anchor);
  if (!R.length) return;
  const gi = R.reduce((a, q) => (Math.hypot(q.anchor.x - P.x, q.anchor.z - P.z) < Math.hypot(a.anchor.x - P.x, a.anchor.z - P.z) ? q : a));
  const us = gi.units.filter((u) => u.alive && !u.gone);
  if (!us.length) return;
  const nS = us.filter((u) => u.type === 'samurai').length, nA = us.length - nS;
  const home = { x: gi.anchor.x, z: gi.anchor.z };
  for (const u of us) { try { oskGo(rt, u); } catch (e) { /* そのまま */ } }
  const at = polarM(-0.85, FENCE_M + 6);
  const [fS, fA, ck] = oskFull(rt, nS, nA, 12);
  const g = enemyGroup(rt, { faction: 'toyotomi', name: '西の口から出た真田の予備', popOk: true, fixed: true, k712here: true, anchor: P, facing: 0.6, width: 8, aggro: 16, order: 'attack', seekRange: 40, noRout: true, ...(ck ? { capKeep: ck } : {}) },
    [{ type: 'samurai', n: fS, o: OSK2LK }, { type: 'ashigaru', n: fA, o: OSK2LK }]);
  g.popOk = true; g.fixed = false; g.anchor = { x: at.x, z: at.z }; g.dest = { x: at.x, z: at.z }; g.dmgMult = 0.4; g.sortie = true;
  for (const u of g.units) u.keepReal = true;
  g._osk2home = home; g._osk2fac = gi.facing || 0; g._osk2n = [nS, nA]; g._osk2res = true; g._osk2side = -1;
  F._osk3g2 = g;
}
const OSK3FAR = !/[?&]osk3far=0/.test(globalThis.location?.search || '');
function osk2TickG(rt, g) {
  // 12/26 13:05 UTC クラウド b_osaka 持ち主（act bot 1253 の一本が 353秒で TypeError『_osk2n の 0』で落ち任務失敗）：osk3w の引き口の槍（F._osk3g を上書き）は
  //   _osk2n・_osk2home を持たないのに、ここで丸の内へ戻す道を通っていた。持たない組はここで扱わない（?osk2tg=0 で前）
  if (!g || g._osk2in || (OSK2TG && (!g._osk2n || !g._osk2home))) return;
  // 12/19 10:35 UTC 持ち主（描かずの探り p1）：口の外の柵の際 (33,7) に立っても、本人は二十五m 西 (11,8)〜(11,19) で柵を引き、三十秒余り組まなかった。
  //   柵の前にいる間は本人を狙わせ、持ち場を本人の所へ寄せる（打って出た槍が縄を引く者を突きに来る・数・強さは同じ）
  if (!g._osk2back) {
    const pu = rt.player.u;
    if (g.count > 0 && pu.alive && rt.t - (g._osk2seek || 0) > 1.5) {
      g._osk2seek = rt.t;
      const c = g.center();
      // 12/19 12:30 UTC 持ち主（関所 ✕・②の斬の中央値0）：本人だけを狙わせると、関所の不死身の本人の十五m 先に二十秒立ったまま刃を振らなかった。
      //   本人の三十m 内か槍の組の三十五m 内に前田の兵（先手・二の手・柵を破る組）が居れば、本人の組の外で一番近い前田の兵を的にし、寄せ手と斬り合わせる
      //   （本人が三・五m 内に来れば先に本人へ応戦するのは共通の決まり・数・強さは同じ。?osk2foe=0 で前）
      // 12/20 01:35 UTC 持ち主（関所 ✕・③の斬0：③で外に残した槍が本人の八十五m の外に置かれ、的を替えず立ったまま）：
      //   ③〜④（OSK3KEEP の間）は百七十m 内なら的を替え、本人の三十m 内の前田の兵へ寄せる（数・強さは同じ。?osk3far=0 で前）
      if (Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) < (OSK3KEEP && OSK3FAR && rt.flags.step >= 3 ? 170 : OSK2FAR ? 85 : 50)) {
        let fo = pu;
        if (OSK2FOE) {
          let bd = 99;
          for (const q of rt.army.groups) {
            if (q.team !== 0 || q.isPlayerSquad || !q.count || q.routed) continue;
            for (const v of q.units) {
              if (!v.alive || v.gone || v === pu) continue;
              const dp = Math.hypot(v.pos.x - pu.pos.x, v.pos.z - pu.pos.z);
              const dc = Math.hypot(v.pos.x - c.x, v.pos.z - c.z);
              if (dp > 30 && dc > (OSK2WIDE && dp < 95 ? 60 : 35)) continue;
              if (dc < bd) { bd = dc; fo = v; }
            }
          }
        }
        g.focus = fo; g.order = 'attack'; g.anchor = { x: fo.pos.x, z: fo.pos.z }; g.dest = g.anchor;
      }
    }
    return;
  }
  const us = g.units.filter((u) => u.alive && !u.gone);
  const c = us.length ? g.center() : g.dest;
  if (us.length && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 6 && rt.t - g._osk2back < 40) return;
  // OSK1225V：口で丸へ入る組は、一人でも画面に映っている間は入れ替えず待つ（映らなくなったコマで組ごと内へ）
  if (OSK1225V && rt.camera && us.some((u) => { try { return inViewSpot(rt, u.pos.x, u.pos.z, 1.5); } catch (e) { return false; } })) return;
  g._osk2in = true;
  for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
  const nS = Math.min(g._osk2n[0], us.filter((u) => u.type === 'samurai').length), nA = Math.max(0, Math.min(us.length - nS, OSK2FULL ? g._osk2n[0] + g._osk2n[1] - nS : Infinity));
  if (!us.length) return;
  const res = g._osk2res;
  const gi = enemyGroup(rt, { faction: 'toyotomi', name: res ? '丸の内の真田の予備' : g._osk2side === -1 ? '西の口の内の槍衆' : '東の口の内の槍衆', anchor: g._osk2home, fixed: true, order: 'hold', facing: g._osk2fac, width: res ? 9 : 7, spacing: res ? 1.4 : 1.3, aggro: res ? 4 : 6, noRout: true, formation: 'yari' },
    [{ type: 'samurai', n: nS, o: OSK2LK }, { type: 'ashigaru', n: nA, o: OSK2LK }]);
  gi.stay = true; gi.popOk = true;
  if (res) { for (const u of gi.units) u.keepReal = true; (rt.flags.maruRes || (rt.flags.maruRes = [])).push(gi); }
}
function osk2Home(rt) {
  osk2HomeG(rt, rt.flags._osk2g);
  osk2HomeG(rt, rt.flags._osk2g2);
}
function osk2HomeG(rt, g) {
  if (!g || g._osk2back) return;
  g._osk2back = rt.t || 1;
  const c = g.count ? g.center() : PORT_M(g._osk2side || 1);
  g.focus = null; g.aggro = 3; g.keepMoveOrder = true; g.order = 'move'; g.dest = PORT_M(g._osk2side || 1); g.anchor = { x: c.x, z: c.z }; g.noRout = true;
  for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
}
// 12/19 11:00 UTC 持ち主（描かずの探り p3・関所 味100m 内が天王寺の三割）：②で本人が柵の際 (8,15) に着いても、先手（山崎長徳の組）と二の手は
//   hold の持ち場の滑り（army_groups.js の glide・遅れ待ち）で一秒一m半ほどしか寄らず、四十〜六十m 後ろの (9,77)(20,52) に居た。
//   本人が柵の二十五m 内に居る間は、二組を本人の左右九m（柵の四m 外）へ move で寄せ、着いたらそこで構える（数・強さは同じ）
// 12/19 15:50 UTC 持ち主（描かずの探り：②の七十五秒のうち本人が柵の二十五m 内に居たのは終わりの十五秒だけ。本人が篠山から柵へ下る (17,99)→(-2,37) の
//   六十秒、二組は hold の持ち場 (9,120)→(7,82) に残り本人の三十〜五十五m 後ろ・打って出た真田の槍とは柵を破る組しか当たらなかった）：
//   柵の九十m 内では二組を本人の左右九m・五m 後ろへ付いて歩かせ、寄る道で打って出た槍が三十m 内に来ればその組へ槍を合わせる（数・強さは同じ）。?osk2walk=0 で前
const OSK2WALK = !/[?&]osk2walk=0/.test(globalThis.location?.search || '');
function osk2Close(rt) {
  const F = rt.flags, pu = rt.player.u;
  if (!pu.alive || rt.t - (F._osk2cT || 0) < 2) return;
  F._osk2cT = rt.t;
  const P = pu.pos, rx = P.x - CM.x, rz = P.z - CM.z, r = Math.hypot(rx, rz) || 1;
  const near = r <= FENCE_M + 25;
  if (!near && !(OSK2WALK && r < FENCE_M + 90)) return;
  const ux = rx / r, uz = rz / r, R = near ? Math.max(r, FENCE_M + 4) : r + 5;
  const gs = (rt.army.groups || []).filter((g) => g.team === 0 && g.count > 0 && (g.name === '山崎長徳の組' || g.name === '本多政重の二の手'));
  const outs = OSK2WALK ? (rt.army.groups || []).filter((q) => q.team === 1 && q.count > 0 && !q.routed && /^東の口から出た真田の/.test(q.name || '')) : [];
  gs.forEach((g, i) => {
    const sd = i ? 1 : -1, spot = { x: CM.x + ux * R - uz * 9 * sd, z: CM.z + uz * R + ux * 9 * sd };
    const c = g.center();
    // 寄る道で打って出た真田の槍が三十m 内に来たら、その組へ槍を合わせる（持ち場へ戻すのは次の二秒の見回り）
    const foe = outs.find((q) => { const qc = q.center(); return Math.hypot(qc.x - c.x, qc.z - c.z) < 30; });
    if (foe) { const qc = foe.center(); g.order = 'attack'; g.aggro = 24; g.dest = { x: qc.x, z: qc.z }; g.anchor = { x: qc.x, z: qc.z }; g.onArrive = null; return; }
    if (Math.hypot(c.x - spot.x, c.z - spot.z) < (near ? 12 : 8)) return;
    g.order = 'move'; g.dest = spot; g.facing = Math.atan2(-ux, -uz);
    g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: spot.x, z: spot.z }; };
  });
}
// 12/20 00:45 UTC クラウド b_osaka 持ち主（天王寺の関所 ✕ 点44 斬0・③西へ回る段 敵155 斬0）：②で東の口から打って出た槍と予備を③の入りで口へ引かせていたので、
//   ③の四十五秒は百m 内に敵が百五十人居ても刃の届く相手が0だった。打って出た兵は西へ回る寄せ手を追って槍を合わせたまま（的は②と同じ本人の組の外の前田の兵）、
//   ④（柵前の整理）に入ってから口へ引かせる（数・強さ 0.4 倍は同じ）。?osk3keep=0 で前
const OSK3KEEP = !/[?&]osk3keep=0/.test(globalThis.location?.search || '');
if (OSK2OUT) {
  const push1 = sanadamaru.push;
  sanadamaru.push = function (o) {
    const st = push1.call(this, o);
    if (o.label !== '真田丸の正面' && o.label !== '西の脇') return st;
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      const u = rt.player.u;
      if (o.label === '西の脇') { if (!OSK3KEEP) osk2Home(rt); if (OSK3OUT && u.alive && rt.flags.step === 3) { const w = PORT_M(-1); if (Math.hypot(u.pos.x - w.x, u.pos.z - w.z) < 100) osk3Out(rt); } }
      else osk2Close(rt);
      if (o.label === '西の脇' && OSK3KEEP) osk2Close(rt);   // ③も先手と二の手を本人の左右に付いて歩かせる（味方の百m 内が②の三割・天王寺の四割）
      if (o.label !== '西の脇' && u.alive && Math.hypot(u.pos.x - F2AT.x, u.pos.z - F2AT.z) < (OSK2FAR ? 100 : 60)) osk2Out(rt);
      return tick.call(st, rt, C, m, ctx, el, dt);
    };
    return st;
  };
}
// 11/18 クラウド持ち主 act bot：⑤の始めに一度だけ寄せた後の手三組は、本人が柵へ進んだ後も始めの場所 (-16,35)(8,39)(-3,38) で
//   321〜371秒 move のまま立ち尽くした（着いた後に本人が離れた）。⑤の間は八秒ごとに本人の後ろへ寄せ直し、塊を本人に付いて来させる
function followJam(rt) {
  const F = rt.flags;
  if (F.step !== 5 || F.ending) return;
  if (F.jamFollowT != null && rt.t - F.jamFollowT < 8) return;
  F.jamFollowT = rt.t;
  const P = rt.player && rt.player.u && rt.player.u.alive && rt.player.u.pos;
  if (!P) return;
  for (const g of F.jam || []) {
    if (!g || !g.count || !g.dest || (g.order !== 'move' && !g._osakaLine)) continue;
    const c = g.center();
    if (Math.hypot(c.x - P.x, c.z - P.z) > 22) { for (const q of F.jam) if (q) { q._osakaLine = false; q.formation = 'column'; } jamBehind(rt); return; }
  }
  // 11/18 クラウド持ち主 act bot：寄せ先に着いた後の手が縦の列（column）のまま move で四十秒立ち尽くした（281〜301秒 (-14,23)）。
  //   着いた組は槍を揃えて丸の方（北）へ向く二の線の構えに替える（本人が二十二歩より離れれば、上の寄せ直しでまた付いて来る）
  for (const g of F.jam || []) {
    if (!g || !g.count || g.order !== 'move' || !g.dest || g._osakaLine) continue;
    const c = g.center();
    if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 4) continue;
    g._osakaLine = true; g.order = 'hold'; g.formation = 'yari'; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z };
  }
  // 寄せ先に着いて、打って出の敵が十五歩の内にいる組は、立ったままにせず斬り合いに入る（11/18 act bot：416秒 富田の組が (11,25) で move のまま止まった）
  const foes = (rt.army.groups || []).filter((q) => q.team === 1 && q.count > 0 && q.sortie);
  for (const g of F.jam || []) {
    if (!g || !g.count || (g.order !== 'move' && !g._osakaLine) || !g.dest) continue;
    const c = g.center();
    if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 5) continue;
    if (!foes.some((q) => { const e = q.center(); return Math.hypot(e.x - c.x, e.z - c.z) < 15; })) continue;
    g._osakaLine = false; g.order = 'attack'; g.keepMoveOrder = false; g.aggro = 15;
  }
  // 丸の内から出た槍は東の口の外 (40,-11) で相手を探せず、遠くの軽い動かしの間に十一人が一点に重なって止まった（11/18 act bot 351秒）。
  //   本人から二十五歩より遠い間は、前田の寄せ手の塊（本人の前）へ駆け寄らせ、着けば斬り合いに戻す
  const sp = F.osakaSpear;
  if (sp && sp.count > 0 && !sp.routed) {
    const c = sp.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d > 25) {
      const to = { x: P.x + (c.x - P.x) * 8 / d, z: P.z + (c.z - P.z) * 8 / d };
      sp.order = 'move'; sp.dest = to; sp.anchor = to; sp.keepMoveOrder = true;
      for (const u of sp.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
    } else if (sp.order === 'move') { sp.order = 'attack'; sp.keepMoveOrder = false; }
  }
  // 討たれ残った組（四人まで）が本人のそばで hold のまま敵の前に立ち尽くした（11/18 クラウド持ち主 act bot：321〜346秒
  //   本多政重の二の手が一人で (4,26) に、301秒 山崎長徳の組が一人で (-2,24) に）。攻めの下知に替えても塀越しで相手が無く立ったまま
  //   だった。前田の先手は大きな損を出して退いた（手負いの生き残りは竹束の陣へ下がる）。⑤の間、三人までの残りは竹束の陣へ退かせる
}
// K564 11/29 00:45 UTC クラウド b_osaka 持ち主：携帯の本物の兵の山（描かずの探り 340秒・⑦で 269、mem_budget で 278〜280・上限250）は、
//   ⑥⑦で竹束の陣へ退く前田の新手（四十四人）・本多と前田の後の手（三十二人）がそのまま立つ分。携帯だけ、上限を越えた分を
//   ⑥⑦は本人から六十m（足りなければ四十五m）より遠い、斬り合っていない名の無い味方から外す（竹束の陰へ下がった物。前線・本人の組・将と名のある者は残す）
function campTrim(rt) {
  const F = rt.flags, me = rt.player && rt.player.u;
  if (!isTouch || !me || !me.alive || F.ending || !(F.step >= 2 && F.step <= 7) || (F._ctT || 0) > rt.t) return;
  F._ctT = rt.t + 3;
  let tot = 0; for (const x of rt.army.units) if (x.alive && !x.gone) tot++;
  // ⑤の山（描かずの探り 273・285）は、徳川編の前を埋める前田の新手（一組二十一人）が上限の手前十四人の空きで立つ分（depth_reserve.js frontFill の room 14）。
  //   携帯だけ、二十一人が入る空きが無い間は frontFill の次の見直しを三秒先へ送る（立つ組の形と強さは同じ・前の四十人の数えはそのまま）
  if (F.step <= 5 && tot + 21 > (rt.def?.realCap ?? 250)) { const S = F._ff || (F._ff = { t: 0, n: 0, groups: [] }); if (S.t < rt.t + 3) S.t = rt.t + 3; }
  let over = tot - (rt.def?.realCap ?? 250);
  if (over <= 0) return;
  const idle = (x) => x.team === me.team && !x.group?.isPlayerSquad && !x.atk && !x.target;
  // ②〜⑤（寄せの最中・④の山 277）は徳川編の roomFar（上限＋十五で効く）より先に、上限で百三十m（足りなければ九十m）より遠い者だけ外す
  const [a, b] = F.step >= 6 ? [60, 45] : [130, 90];
  over -= pruneFar(rt, me, over, idle, a);
  if (over > 0) over -= pruneFar(rt, me, over, idle, b);
  // K564 11/29 03:50 UTC クラウド b_osaka 持ち主：半秒ごとの描かずの探り（--mobile）で山 285・286 は⑤の 320〜336秒＝打って出（大助の隊二十一・
  //   丸の内から出た真田の槍十二・伊木遠雄の隊十五・槍の二番手十一）が続けて立つ所。その時は皆が本人から九十m の内で上の二つでは外れず、
  //   前を埋めた前田の新手・後の手（筋書きの組なので pruneFar は触らない）が本人の後ろで待っていた。⑤までは越えた分を、
  //   本人より丸から二十五m 以上後ろ（カメラの背）で四十m より遠い、斬り合っていない名の無い味方から外す（前と脇の兵・将・据えた鉄砲は残す）
  if (over > 0 && F.step <= 5) {
    const C = { x: 0, z: -40 }, rMe = Math.hypot(me.pos.x - C.x, me.pos.z - C.z), back = [];
    for (const x of rt.army.units) {
      if (!x.alive || x.gone || x.isPlayer || x.name || x.isSub || x.type === 'busho' || x.isStruct || x.civ || x.keepReal || !idle(x)) continue;
      if (x.perch || x.tower || (x.officerGuard && x.officerGuard.alive) || /本陣|旗本/.test(x.group?.name || '')) continue;
      const d = Math.hypot(x.pos.x - me.pos.x, x.pos.z - me.pos.z);
      if (d > 40 && Math.hypot(x.pos.x - C.x, x.pos.z - C.z) - rMe > 25) back.push([d, x]);
    }
    back.sort((p, q) => q[0] - p[0]);
    for (const [, x] of back) { if (over <= 0) break; try { oskGo(rt, x); over--; } catch (e) { /* そのまま */ } }
  }
}
// 11/18 クラウド持ち主 act bot：③でも本多政重の二の手が一人だけ西の柵の際 (-50,-9) に hold のまま二十秒余り立ち尽くした（226秒）。
//   三人までの残りを竹束の陣へ退かせるのは③④⑤の間（⑥⑦は徳川編の withdraw が皆を戻す）
function survivorsBack(rt, P) {
  const F = rt.flags;
  // 11/18 09:21 act bot：⑦でも前田の後の手の一人が (-1,11) で attack のまま二十秒立った。⑥⑦の残りも竹束の陣へ退かせる
  if (F.ending || !(F.step >= 3 && F.step <= 7) || !P) return;
  if (F.survBackT != null && rt.t - F.survBackT < 4) return;
  F.survBackT = rt.t;
  const squads = rt.squadGroups || [];
  // 11/18 03:23 act bot：退かせた残り（山崎長徳の組の一人・本多政重の二の手の三人）が、徳川編の段の下知（hold・柵の外の持ち場）に
  //   上書きされ、(-21,14)(-15,13) で三十秒余り立ち尽くした。退かせた組は四秒ごとに竹束の陣への move を言い直す
  for (const g of rt.army.groups || []) {
    if (!g._osakaBack || !g.count || g.routed || g.team !== 0) continue;
    // 手負いが戻るなどで四人より多くなった組は、徳川編の下知に返す（引き合いにしない）
    if (g.count > 6 || !g.name) { g._osakaBack = false; continue; }   // 11/18 09:18：四人に戻った組を放すと要だけ先に着き (-46,56) で立った。六人までは退かせ続ける
    // 休ませた後に徳川編の段の下知（柵の外の持ち場）に上書きされたら、また竹束の陣へ退かせる
    if (g._osakaRest) { if (g.order === 'hold' && g.anchor && g.anchor.z > 80) continue; g._osakaRest = false; }
    // 11/19 06:25 クラウド持ち主 act bot：退かせた前田の新手の二人が西の (-77,-12) で兵の歩き先の無い move のまま二十秒（371秒・型=行き先無し）。
    //   anchorWalk が動けない組をその場の控えにしても、ここが四秒ごとに竹束の陣への move に言い直して止まりに戻した。控えにした組は言い直さない
    // 11/19 08:19 クラウド持ち主 act bot：⑥⑦（396〜496秒）本多政重の二の手の一人が篠山の西 (-44,15) で hold のまま百秒（型=持ち場で待つ）。
    //   控えにした三人までの残りが、⑥⑦で竹束の陣から遠い（z<60）まま十二秒立てば、二度まで竹束の陣への move を言い直す。
    //   それでも残る兵は、本人が四十歩より遠ければ竹束の陰へ下がった物として片付ける（名のある将は残す）
    if (g._osakaStay) {
      const cs = g.center();
      if (g.order === 'hold' && F.step >= 6 && g.count <= 3 && cs.z < 60) {
        g._osakaStayT = (g._osakaStayT || 0) + 4;
        if (g._osakaStayT < 12) continue;
        g._osakaStayT = 0;
        if ((g._osakaStayN = (g._osakaStayN || 0) + 1) > 2) {
          if (Math.hypot(cs.x - P.x, cs.z - P.z) > 40) for (const u of [...g.units]) if (u.alive && !u.gone && u.type !== 'busho' && !u.name) oskGoQ(rt, u);
          continue;
        }
        g._osakaStay = false;
      } else { g._osakaStayT = 0; if (g.order === 'hold') continue; g._osakaStay = false; }
    }
    // 11/18 04:35 描かずの流し：竹束の陣に着いた残り（山崎長徳の組の三人）が、元の人数の縦の列の持ち場 (-38,107) に立ったまま
    //   move の下知で四十秒余り（行き先 (-38,92)）。着いた残りは竹束の陰で丸の方（北）へ向いて休ませる（hold）
    if (g.order === 'move' && g.dest && g.dest.z === 92) {
      const c = g.center();
      // 11/18 15:19 act bot：前田の新手の二人が竹束の陣の手前 (-22,83) で 376〜481秒 move のまま止まった（z>85 に届かず休みに入れない）。九歩手前から休ませる
      // osk1227ar（12/27 22:00 UTC クラウド b_osaka 持ち主・act bot --mobile POSLOG 2144・2154：退かせた残り（山崎長徳の組六人 (2,70)・本多政重の二の手一人 (17,54)・
      //   前田の手の新手一人 (-42,58)）は要（anchor）だけが先に行き先 (x,92) へ着き（要の速さ0）、兵は杭と竹束の手前で〔行き先無し〕のまま三十秒立った。
      //   下の休みの口は組の真ん中が z>78 でないと入らず、move のまま止まりに数えられていた）：要が行き先に着いて組の真ん中が十秒一・五m も進まなければ、
      //   その場で休ませる（下の休みと同じ・兵は動かさない・数・強さは同じ・?osk1227ar=0 で前・紙 docs/specs/osk1227ar_1227.md）
      let arRest = false;
      if (OSK1227AR && Math.hypot(g.anchor.x - g.dest.x, g.anchor.z - g.dest.z) < 1) {
        const q = g._oskArQ;
        if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1.5) g._oskArQ = { x: c.x, z: c.z, t: rt.t };
        else if (rt.t - q.t >= 10) { arRest = true; g._oskArQ = null; }
      } else g._oskArQ = null;
      if (arRest || (c.z > 78 && Math.hypot(c.x - g.dest.x, c.z - 92) < 18)) {
        g._osakaRest = true; g.order = 'hold'; g.formation = 'line'; g.width = 4; g.facing = Math.PI;
        g.anchor = { x: c.x, z: c.z }; g.dest = null; g.keepMoveOrder = false;
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      }
      continue;
    }
    const c0 = g.center(), d = { x: Math.max(-40, Math.min(40, c0.x)), z: 92 };
    // 11/18 07:31 act bot：退かせた残り（前田の新手の一〜三人）が (-42,49)(-46,55)(-50,61) で move のまま要（anchor）の速さ0で立ち尽くした。
    //   要を行き先そのものに置くと要が歩かず（army_groups の move は要を行き先へ運ぶ）、遠くの兵は持ち場を引かれない。要は今いる所から歩かせる
    g.order = 'move'; g.dest = d; g.anchor = { x: c0.x, z: c0.z }; g.keepMoveOrder = true; g.aggro = 3; g.fire = false; g.focus = null; g.assault = null; g.fixed = false; g.stay = false;
    g.formation = 'column'; g.noRing = true;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
  for (const g of rt.army.groups || []) {
    // 名の無い組は備の大将の守り（ai.js が持ち場・退き先を指図する）。退かせると指図と引き合いになり、行き先を替えながら立ち尽くした
    //   （11/18 03:46・03:48 act bot：(-18,33) で行き先 (-35,11)・(-54,25) で行き先 (-63,53)）。名のある組だけを退かせる
    if (!g.name) continue;
    if (g.team !== 0 || !g.count || g.count > 3 || g._osakaBack || g.routed || g.isPlayerSquad || g.sortie) continue;
    // 11/18 15:35 act bot：⑥で前田の後の手（寄せた後の手＝jam）の一人が (18,31) で attack のまま八十秒立った。後の手を外すのは⑤まで
    if (squads.includes(g) || (F.step <= 5 && (F.jam || []).includes(g)) || (F.rams || []).includes(g) || /本陣|旗本/.test(g.name || '')) continue;
    if (g.order !== 'hold' && g.order !== 'attack') continue;
    const c = g.center();
    // 11/18 14:24 act bot：⑥で前田の新手の一人が (15,66) に hold のまま二十秒（丸から遠い z>60 は拾わなかった）。⑥⑦は遠くの残りも退かせる
    // 11/19 08:19：⑦で本人が竹束の陣へ下がると、篠山の西の残り (-44,15) は本人から六十歩より遠くなり拾われなかった。⑥⑦は広さを問わない
    if ((Math.hypot(c.x - P.x, c.z - P.z) > 60 && F.step < 6) || (c.z > 60 && F.step < 6)) continue;
    const d = { x: Math.max(-40, Math.min(40, c.x)), z: 92 };
    // 円陣（ring）の形のままでは行軍しない（army_groups.js：ring は marching に入らない）。11/18 03:17 act bot：大将を囲んだ円陣の
    //   残り一人二人が (-33,14)(-47,7) で move のまま四十秒立ち尽くした。退く時は縦の列に替える。
    //   山崎長徳の組の一人は本人から三十歩より遠く (-52,-2) に残ったので、拾う広さを六十歩に
    g.formation = 'column'; g.noRing = true;
    g._osakaBack = true; g.order = 'move'; g.dest = d; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = true; g.aggro = 3; g.fire = false;
    g.focus = null; g.assault = null; g.fixed = false; g.stay = false;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
}
// 11/18 クラウド持ち主 act bot 三回：討ち取り11・11・6、受けた傷は鉄砲だけで槍・刀は0（「7分で6人。斬り合う相手が少なくて退屈」）。
//   ③の押し返してくる槍と⑤の打って出の間だけ、本人から二十歩内で塀を挟まない敵の槍の組を一つ本人へ向ける（木津川口の huntPlayer の形）。
//   敵の数・強さは変えない。本人の命が五割を切ったら（徳川編の hunt と同じ。11/18 04:00 act bot：鉄砲の傷で七割を早く切り、刃の傷0・討ち取り5〜7の回）、塀を挟んだら、組が崩れたら放す
//   11/18 02:35 クラウド持ち主：act bot 討ち取り 6〜16 で二回に一回『退屈』。⑤の打って出は前田の塊に先に揉まれるので、⑤だけ二十八歩まで拾う
//   11/18 15:55 クラウド持ち主：act bot 六回のうち二回 討ち取り5・9で『退屈』。⑤は三十四歩まで拾う
// K582 12/05 13:45 UTC クラウド b_osaka 持ち主 act bot --mobile（1320 の一本 481秒 ★★「行き先があるのに20秒動かない兵」）：④で西の口へ引かせた
//   「西の口の真田の予備」の遠い兵が丸の内 (2,-18) で態[軽外・遠止箱]のまま、塀の向こうの行き先 (-40,-11) へ二十秒＝遠い兵の一歩が塀に塞がれて止まる。
//   三木・越前一向と同じく、遠い兵が四秒塞がれたら柵の口（army.fenceGap）か置き物の端（army.solidGap）への歩き道を探す（数・強さ・行き先は変えない。
//   戦の全体の回り道 def.farDetour は立てない）
function osFarBoxWay(rt) {
  const F = rt.flags, P = rt.player?.u, A = rt.army;
  if (!P || F._osFarWayT > rt.t || !A.solidGap) return;
  F._osFarWayT = rt.t + 2;
  const gs = A.groups;
  for (let gi = 0; gi < gs.length; gi++) {
    const g = gs[gi];
    if (g.civ || g.routed || !/^(attack|move|path)$/.test(g.order)) continue;
    for (let i = 0; i < g.units.length; i++) {
      const u = g.units[i];
      if (!u.alive || u.gone || !u.qualityAbstract || u._farWhy !== '箱' || !u._farWant) { if (u._osBoxAt) u._osBoxAt = 0; continue; }
      if (!u._osBoxAt) { u._osBoxAt = rt.t; continue; }
      if (rt.t - u._osBoxAt < 4) continue;
      const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
      if (!way.wp && !(A.fenceGap && A.fenceGap(u, u._farWant, way))) A.solidGap(u, u._farWant, way);
      u._osBoxAt = rt.t;
    }
  }
}
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player && rt.player.u;
  // 12/05 12:45 UTC クラウド b_osaka 持ち主 act bot（1238・⑤の討ち取り0）：二の構えの一斉射で命が三十前後になると打って出の組が本人へ向かず、
  //   本人は大助の隊と離れたまま⑤が終わった → ⑤の下限三割の窓（s5Window）の間は、命が半ばを割っていても打って出の組を本人へ向ける
  const on = P && P.alive && !F.ending && (F.step === 3 || F.step === 5) && (P.hp >= P.maxHp * 0.5 || s5Window(rt));
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g.stay) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    // 堀と段の内（丸の中心 (0,-40) から四十四歩の内）の組は向けない（11/18 02:47 act bot：⑤で本人が上の段 (-13,-8) へ誘われ、
    //   降りられずに撃たれ続けて千八十秒で任務失敗）。野へ打って出た組だけを本人へ
    if (Math.hypot(c.x, c.z + 40) < 44) return false;
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < (F.step === 5 ? 34 : 20) && !rt.army.wallBetween(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur.focusMeFirst = false; cur.focusMeRange = undefined;
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  // 11/18 19:30 クラウド持ち主 act bot 二回：受けた傷は鉄砲だけで刃0（⑤で向けた真田大助の隊は本人の十七〜二十四歩で前田の塊と斬り結び、
  //   三十秒余り本人に一太刀も来ない）。向けた組のうち本人の十歩内の兵は、手前の味方より本人へ打ち込む（田野・道明寺の focusMeFirst の形）
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; g.focusMeFirst = true; g.focusMeRange = 10; F._hunter = g; return; }
}
// 11/18 03:23 act bot：柵を打つ段で遠くに残った柵を破る組は、篠山の北の麓 (18,42) へ退かせる（徳川編の withdraw）が、
//   篠山の斜面 (18,47) で縦の列のまま move で六十秒立ち尽くした（146〜206秒）。着いた控えは槍を揃えて丸の方（北）へ向く横の列で待つ
//   （次の柵を打つ段では徳川編の ramOrder が assault に替える）
function ramsRest(rt) {
  const F = rt.flags;
  if (F.ending || (F._ramRestT != null && rt.t - F._ramRestT < 2)) return;
  F._ramRestT = rt.t;
  // 11/18 05:40 描かずの流し：③で打ち減らされた柵を破る組の残り一二人が、西の柵の外へ退く下知（行き先 (-64,1)）のまま
  //   (-52,0) で柵に当たり 235〜262秒 立ち尽くした。八秒動けない二人までの残りは、篠山の北の麓の控え (18,42) へ退かせる（着けば下で休ませる）
  for (const g of F.rams || []) {
    if (!g || !g.count || g.routed || g.count > 2 || g.order !== 'move' || !g.dest || (g.dest.x === 18 && g.dest.z === 42)) { if (g) g._osakaStuck = null; continue; }
    const c = g.center(), s = g._osakaStuck;
    if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._osakaStuck = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - s.t < 8) continue;
    g._osakaStuck = null; g.formation = 'column'; g.noRing = true;
    const d = { x: 18, z: 42 };
    g.order = 'move'; g.dest = d; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = true; g.aggro = 3; g.fire = false; g.focus = null; g.assault = null; g.fixed = false;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
  // 11/18 07:48 act bot：柵を打つ段の後、退いた柵を破る組（五人）が退き先 (-64,1) に着いたまま move の横の列で五十秒余り立った（271〜296秒）。
  //   徳川編の withdraw は要（anchor）を行き先そのものに置くので、着いても「行く」のまま。どの退き先でも着いた組は北へ向いて待たせる
  //   （次の柵を打つ段では徳川編の ramOrder が assault に替える）
  for (const g of F.rams || []) {
    // 11/18 22:46 act bot：⑤の後（321秒）に柵を破る組の一人が行き先の無い move のまま (12,46) で二十秒立った（型=行き先無し）→ その場の控えにする
    if (g && g.count && !g.routed && g.order === 'move' && !g.dest) {
      const c = g.center();
      g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.aggro = Math.max(g.aggro || 0, 12);
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      continue;
    }
    if (!g || !g.count || g.routed || g.order !== 'move' || !g.dest) continue;
    const c = g.center(), far = Math.hypot(c.x - g.dest.x, c.z - g.dest.z);
    // 11/18 09:25 act bot：篠山の北の斜面 (19,47) で十一人の横の列が麓の控えの八歩の外に掛かり、要は動くのに兵は二十秒立った。麓の控えは十二歩で着いた内に
    // 11/18 09:43・09:46 act bot：五人・三人の組が西の退き先の手前 (-64,1)(-58,1) で move のまま二十秒立った（柵を打つ段の後）。
    //   八秒動けない組は、そこを控えの場として北へ向いて待たせる（丸の外の柵より遠い所だけ）
    if (far > (g.dest.x === 18 && g.dest.z === 42 ? 12 : 3)) {
      const s = g._osakaRamWait;
      if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._osakaRamWait = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - s.t < 8) continue;
      // 11/19 01:27 クラウド持ち主 act bot：柵を打つ段の後、柵を破る組の四人が西の柵の際 (-42,-4) で横の列のまま塀に塞がれて二十秒立った
      //   （丸の外の柵より内は控えにしない決まりで、八秒動けなくても退き先へ歩けなかった）。柵の際で動けない組は、丸の中心から外向きに
      //   六十四歩の所へ縦の列で一歩出す（着けば上の決まりで控えになる）
      const r0 = Math.hypot(c.x, c.z + 40);
      if (r0 < 56) {
        if (r0 > 40 && !g._osakaOut) {
          const d = { x: c.x * 64 / r0, z: -40 + (c.z + 40) * 64 / r0 };
          g._osakaOut = true; g._osakaRamWait = null; g.formation = 'column'; g.noRing = true;
          g.dest = d; g.anchor = { x: c.x, z: c.z };
          for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
        }
        continue;
      }
    }
    g._osakaRamWait = null;
    // 11/18 16:20 act bot：⑥（391秒）で控えに替えた柵を破る組の四人が (-17,47) で真田の打って出を前に hold のまま二十秒（退く時の aggro 3 のまま）。
    //   控えは寄って来た敵には槍を合わせる（持ち場は離れない）
    g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.aggro = Math.max(g.aggro || 0, 12);
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// 11/18 03:17〜03:33 act bot 五回：控えに置いた前田の新手（槍二十人）が、二十歩の内に真田の兵を見ながら槍を揃えて hold のまま立った
//   （176秒 (-73,-24)・206秒 (-32,21)・346秒 (-31,24)・376秒 (-35,24)）。③④⑤の間、塀を挟まず丸の外（中心から四十四歩より外）の敵が
//   十八歩の内に来た控えは、控えの放ち（depth_reserve.js の release と同じ形）で打ちかからせる。兵は足さない
function reserveEngage(rt) {
  const F = rt.flags;
  if (F.ending) return;
  if (F._resEngT != null && rt.t - F._resEngT < 2) return;
  F._resEngT = rt.t;
  // 11/18 19:45 クラウド持ち主 act bot：⑤の間に二の線へ戻し始めた前田の新手（十一人・三人）が、⑥⑦に入ってから行き先 (2,24) に着いても
  //   着いた判定（下のループ）が③〜⑤しか回らず、move のまま 451〜486秒 立った。戻しの着きだけは段を問わず見る
  if (!(F.step >= 3 && F.step <= 5)) {
    for (const g of rt.army.groups || []) if (g._osakaRelBack && g.team === 0 && g.count && !g.routed && g.order === 'move') relArrive(g);
    return;
  }
  const ok = (o) => !o.fleeing && !o.downed && Math.hypot(o.pos.x, o.pos.z + 40) > 44;
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || !g.count || g.routed || g.name !== '前田の新手' || g.order !== 'hold' || !g.stay) continue;
    const c = g.center();
    const e = rt.army.nearestEnemy({ pos: c, team: 0 }, 24, ok);   // 11/18 14:34 act bot：311秒 (-32,21) で二十歩余りの敵を前に二十秒 hold。十八歩→二十四歩
    if (!e || rt.army.wallBetween(c, 0, e.pos)) {
      // 11/19 05:22 クラウド持ち主 act bot：306〜326秒 前田の新手（十七人）が (-37,18) で柵・塀越しの二十五歩内の敵を前に二十秒 hold のまま。
      //   越えて斬り掛かれない相手の前で控えが突っ立つのでなく、八秒で十四歩下がって竹束の陣の側で控え直す（新しく兵は足さない）
      const w = e || rt.army.nearestEnemy({ pos: c, team: 0 }, 25, (o) => !o.fleeing && !o.downed && !o.noTarget);
      if (!w) { g._osakaWallT = 0; continue; }
      g._osakaWallT = (g._osakaWallT || 0) + 2;
      if (g._osakaWallT < 8) continue;
      g._osakaWallT = 0;
      const dx = c.x - w.pos.x, dz = c.z - w.pos.z, L = Math.hypot(dx, dz) || 1;
      const d = { x: Math.max(-70, Math.min(70, c.x + dx / L * 14)), z: Math.max(c.z + 6, Math.min(95, c.z + dz / L * 14)) };
      g.order = 'move'; g.dest = d; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = true; g.formation = 'column'; g.noRing = true; g.focus = null; g.stay = false;
      g._osakaRel = true; g._osakaRelBack = true;
      for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
      continue;
    }
    g.stay = false; g.fire = true; g.aggro = 14; g.seekRange = 30; g.order = 'attack'; g.dest = null; g.focus = null; g._osakaRel = true;
  }
  // 11/18 17:19 act bot：放った前田の新手（二十一人）が、相手の真田の兵が塀の内へ引いた後 (-33,19) で狙いの無いまま attack で二十秒立った
  //   （丸の中心から六十七歩＝徳川編の柵の際の詰まり直しの外）。六秒だれも打ち合わなければ、本人の十二歩後ろの二の線へ戻して控えに返す
  const P = rt.player && rt.player.u && rt.player.u.alive && rt.player.u.pos;
  // 11/18 18:21 act bot：共通の控えの放ち（depth_reserve.js の release）で放たれた前田の新手は _osakaRel が無く、この戻しに掛からずに
  //   181秒 (-74,-25)・306秒 (-32,20) で狙い無しの attack のまま二十秒立った。名で拾って同じに戻す
  for (const g of rt.army.groups || []) {
    // 11/19 01:41 クラウド持ち主 act bot：211秒 前田の新手（二十一人）が (-33,19) で attack のまま狙い無しで二十秒立った（着いて待つ）。
    //   控えの放ちの後も持ち場の印（stay）が残った組はこの拾いから漏れていた。attack の前田の新手は stay に係わらず拾う
    if (g.team === 0 && g.name === '前田の新手' && g.order === 'attack' && !g._osakaRel) g._osakaRel = true;
    if (!g._osakaRel || g.team !== 0 || !g.count || g.routed) continue;
    if (g.order === 'move' && g._osakaRelBack) { relArrive(g); continue; }
    if (g.order !== 'attack') { g._osakaRelIdle = 0; continue; }
    // 11/18 18:25 act bot：狙いは持つが塀の内の相手で届かず、組の真ん中が動かないまま二十秒（201秒 (-66,-20)・(-74,-25)）。
    //   狙いが無ければ六秒、狙いがあっても斬り合わず二秒に一歩も動かなければ十秒で戻す
    const gc = g.center(), lc = g._osakaRelC, still = lc && Math.hypot(gc.x - lc.x, gc.z - lc.z) < 1;
    g._osakaRelC = { x: gc.x, z: gc.z };
    // 11/19 06:44 クラウド持ち主 act bot：201秒 前田の新手（二十一人）が (-33,17) で歩き先を持つのに二十秒動かず（型=敵が遠く歩けず）。
    //   二秒ごとに一歩ほど揺れるので「動かない」に数えられず戻しから漏れた。最初の居所から三歩と離れずに十二秒、だれも打ち合わなければ戻す
    const rf = g._osakaRelRef;
    if (!rf || Math.hypot(gc.x - rf.x, gc.z - rf.z) > 3 || g.units.some((u) => u.alive && u.atk)) g._osakaRelRef = { x: gc.x, z: gc.z, t: rt.t };
    const stuck12 = rf && rt.t - rf.t >= 12 && g._osakaRelRef === rf;
    if (!stuck12 && (g.units.some((u) => u.alive && u.atk) || (g.units.some((u) => u.alive && (u.target || u.swing)) && !still))) { g._osakaRelIdle = 0; continue; }
    if (stuck12) { g._osakaRelIdle = 6; g._osakaRelRef = null; }
    g._osakaRelIdle = (g._osakaRelIdle || 0) + (g.units.some((u) => u.alive && u.target) ? 1.2 : 2);
    if (g._osakaRelIdle < 6 || !P) continue;
    g._osakaRelIdle = 0; g._osakaRelBack = true;
    const c = g.center(), d = { x: Math.max(-70, Math.min(70, P.x)), z: Math.max(P.z + 12, 10) };
    g.order = 'move'; g.dest = d; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = true; g.formation = 'column'; g.noRing = true; g.focus = null; g.stay = false;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
}
// 二の線へ戻す前田の新手が行き先に着いたら控え（hold）に返す
function relArrive(g) {
  if (!g.dest) return;
  const c = g.center();
  // 11/18 17:28 act bot：要が行き先に着いた後、縦の列の二十一人が (-53,12) で move のまま立った（中心は六歩の外）。要が着いて十二歩内なら着いたとする
  const ah = g.anchor && Math.hypot(g.anchor.x - g.dest.x, g.anchor.z - g.dest.z) < 1;
  if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < (ah ? 12 : 6)) { g._osakaRelBack = false; g._osakaRel = false; g.order = 'hold'; g.stay = true; g.formation = 'yari'; g.facing = Math.PI; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.keepMoveOrder = false; g.aggro = 3; }
}
// 11/18 05:44 act bot：撤収の後（471秒）、口の内の持ち場へ入れた伊木遠雄の隊の七人が (-27,-23) の一点に重なって立った。
//   徳川編は口に着いた名の無い兵を「丸の内へ入った」として片付けるが、将が先に着いて持ち場（hold）に替わると行き先が消え、
//   後から着いた名の無い兵は片付けられずに将の足元へ寄り集まる。持ち場へ入った組の名の無い兵は、持ち場の八歩内に着けば片付ける
function gateTidy(rt) {
  const F = rt.flags;
  if (!(F.step >= 6) || (F._gateTidyT != null && rt.t - F._gateTidyT < 1)) return;
  F._gateTidyT = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g._inGate || !g.count || !g.anchor) continue;
    for (const u of [...g.units]) if (u.alive && !u.gone && !u.name && Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 8) oskGoQ(rt, u);
  }
  // 11/18 09:40 act bot：撤収の後（421秒）、丸へ戻る真田大助の隊の十三人が東の口の外 (32,-7) で一点に重なり、持ち場（三十歩先の内）へ入れずに立った。
  //   ⑥⑦の間、丸の内の持ち場へ戻る真田の組（打って出の組）で、持ち場から十歩より遠く、一歩半の内に味方が二人いて六秒動けない兵は、口から丸へ入った物として片付ける（大将は残す）
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g.count || !(g.sortie || /大助|伊木/.test(g.name || '')) || g.order !== 'hold' || !g.anchor) continue;
    // 11/19 07:21 クラウド持ち主 act bot（501秒）：伊木遠雄の隊の九人が持ち場の七歩先 (-25,-19) で一点に重なり hold のまま立った（十歩の内なので数えなかった）。
    //   打ち合っていない兵は持ち場の三歩より外で重なって六秒動かなければ片付ける（本人が十歩内に居る間は斬り合いの塊なので残す）
    const pp = rt.player && rt.player.u && rt.player.u.pos;
    for (const u of [...g.units]) {
      if (!u.alive || u.gone || u.type === 'busho' || u === g.leader || u.target || u.atk || (pp && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 10) || Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 3) { u._osakaPile = null; continue; }
      const s = u._osakaPile;
      if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { u._osakaPile = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
      if (rt.t - s.t < 6) continue;
      let n = 0;
      for (const o of g.units) if (o !== u && o.alive && !o.gone && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 1.5) n++;
      if (n >= 2) oskGoQ(rt, u);
    }
  }
}
// 11/18 07:51 act bot：撤収（⑥）の後、前田の新手・後の手の一人が (-47,47)(-7,54) で move の縦の列のまま要（anchor）の速さ0で四十秒余り立った。
//   徳川編の withdraw は要を行き先そのものに置く。army_groups の move は要を行き先へ運び兵は要の持ち場へ歩くので、要が初めから着いていると
//   遠くの兵は持ち場を引かれず立ち尽くす。要が行き先と同じ物で、組が四歩より離れていれば、要を今いる所へ戻して歩かせる（行き先は変えない）
function anchorWalk(rt) {
  const F = rt.flags;
  if (F._anchorWalkT != null && rt.t - F._anchorWalkT < 2) return;
  F._anchorWalkT = rt.t;
  // 11/19 01:16 クラウド持ち主 chu bot：⑥⑦の間、寄せた後の手の残り二人ずつ（本多の後の手 (3,20)・前田の後の手 (-11,34)・富田の組 (1,39)）が
  //   行き先の無い move のまま 431〜476秒 立った（型=行き先無し）。行き先の無い move の組は、その場で北へ向く控え（寄る敵には槍を合わせる）にする
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order !== 'move' || g.dest) continue;
    const c = g.center();
    g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.aggro = Math.max(g.aggro || 0, 12);
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
  // 11/19 06:32・06:34 クラウド持ち主 act bot：柵を破る組の一人が (7,36)(8,35) で、要は歩く（0.27〜0.38）のに兵は歩き先も狙いも持たない move のまま
  //   二十秒（356秒・321秒・型=行き先無し）。下の「要を戻す」は兵が少し揺れると数え直して届かなかった。兵のだれも歩き先と狙いを持たない move の組が
  //   十秒で二歩と動かなければ、その場で北へ向く控えにする（退く組は survivorsBack が言い直さない印 _osakaStay を付ける）
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order !== 'move' || g._arcWalk || g.units.some((u) => u.alive && (u.moveTo || u.target || u.atk))) { if (g) g._osakaNoMt = null; continue; }
    const c = g.center(), m = g._osakaNoMt;
    if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 2) { g._osakaNoMt = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - m.t < 10) continue;
    g._osakaNoMt = null; g._osakaStay = true; g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.aggro = Math.max(g.aggro || 0, 12);
    for (const u of g.units) u.aiT = 0;
  }
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order !== 'move' || !g.dest || g.anchor !== g.dest) continue;
    const c = g.center();
    if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 4) g.anchor = { x: c.x, z: c.z };
  }
  // 11/18 09:18 act bot：要（anchor）は写しでも、先に行き先へ着くと兵が置き去りのまま立つ（346秒 本多政重の二の手の四人 (-46,56)・
  //   421秒 同じ六人 (-6,72)、要の速さ0）。要が行き先に着き、組が十歩より手前で六秒動かなければ、要を組の所へ戻してもう一度歩かせる
  for (const g of rt.army.groups || []) {
    // 11/18 09:21 act bot：⑦で山崎長徳の組の九人が (-2,46) で要の速さ0のまま二十秒（要は行き先の手前）。要の居所に係わらず、動けない組は要を戻す
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order !== 'move' || !g.dest || !g.anchor) { if (g) g._osakaLag = null; continue; }
    const c = g.center(), s = g._osakaLag;
    // 11/19 01:55 クラウド持ち主 chu bot：④（526〜552秒）本多の後の手の二人が行き先の十歩内 (1,17) で、兵の歩き先が無いまま move で立った。
    //   十歩内で八秒動かず、だれも歩き先を持たない組は、着いた物としてその場で北へ向く控えにする
    if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 10) {
      if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._osakaLag = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - s.t < 8 || g.units.some((u) => u.alive && u.moveTo)) continue;
      g._osakaLag = null; g._osakaStay = true; g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.aggro = Math.max(g.aggro || 0, 12);
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      continue;
    }
    if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._osakaLag = { x: c.x, z: c.z, t: rt.t, n: s && Math.hypot(c.x - s.x, c.z - s.z) < 4 ? s.n || 0 : 0 }; continue; }
    if (rt.t - s.t < 6) continue;
    // 11/19 06:20 クラウド持ち主 act bot：⑥（446秒）山崎長徳の組の八人が篠山の北の麓 (-2,33) で、兵は歩き先を持つのに歩けず
    //   要を戻しても二十秒動かなかった（型=敵が遠く歩けず）。要を二度戻しても四歩と動けない組は、その場で北へ向く控えにする
    if ((s.n || 0) >= 1) {
      g._osakaLag = null; g._osakaStay = true; g.order = 'hold'; g.formation = 'line'; g.width = 6; g.facing = Math.PI; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.aggro = Math.max(g.aggro || 0, 12);
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      continue;
    }
    g._osakaLag = { x: c.x, z: c.z, t: rt.t, n: (s.n || 0) + 1 }; g.anchor = { x: c.x, z: c.z }; g.formation = 'column'; g.noRing = true;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// 11/18 08:42 act bot：撤収（⑥⑦）の後、竹束の陣の際まで戻った組が move のまま立った（436秒 柵を破る組の九人 (18,104)・
//   451秒 前田の手の新手の一人 (6,89)、要は動くのに兵は二十秒動かない）。竹束の陣の内（z が 85 より南）で八秒動けない組は、
//   着いた物として丸の方（北）へ向いて休ませる（行き先の十数歩手前でも、そこはもう陣の内）
function campRest(rt) {
  const F = rt.flags;
  if (!(F.step >= 6) || (F._campRestT != null && rt.t - F._campRestT < 2)) return;
  F._campRestT = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order !== 'move' || !g.dest) { if (g) g._osakaCamp = null; continue; }
    const c = g.center(), s = g._osakaCamp;
    // 11/18 17:19 act bot：⑥（356秒）で退く前田の新手の残り二人が竹束の陣の手前 (26,64) で move のまま二十秒（要の速さ0）。
    //   三人までの残りは、陣の手前（z50 より南）でも八秒動けなければ、そこで丸の方へ向いて休ませる
    const few = g.count <= 3 && c.z > 50;
    if (!few && (c.z < 85 || g.dest.z < 85)) { g._osakaCamp = null; continue; }
    // 11/19 08:25〜08:28 クラウド持ち主 act bot 三回とも：⑥⑦（376〜411秒）退く前田の新手の三人が竹束の陣の手前 (22〜29,62〜64) で
    //   move のまま二十秒（兵が二歩ほど揺れて八秒の数えが毎回やり直しになった）。三人までの残りは三歩の内の揺れなら動けない物と数える
    if (!s || Math.hypot(c.x - s.x, c.z - s.z) > (few ? 3 : 1.5)) { g._osakaCamp = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - s.t < 8) continue;
    g._osakaCamp = null;
    g.order = 'hold'; g.formation = 'line'; g.width = Math.max(3, Math.min(8, g.count)); g.facing = Math.PI; g.keepMoveOrder = false;
    g.anchor = { x: c.x, z: c.z }; g.dest = null; g.stay = true;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// 12/19 07:25 UTC クラウド b_osaka 持ち主（act bot --mobile 0709・0710 の二本：723秒 明石全登の備 八人が行き先の一m 内 (95,-101) で
//   move のまま重なり十三組・★★）：本人から八十m より遠い敵の組が行き先の三m 内で八秒動かなければ、着いた物としてその場に横の列で構えさせる
//   （惣構の奥の備・逆寄せは本人の遠くでだけ。数・強さは同じ。?osfararr=0 で前）
const FARARR_OFF = typeof location !== 'undefined' && /[?&]osfararr=0\b/.test(location.search);
function farArrive(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (FARARR_OFF || !me || (F._farArrT != null && rt.t - F._farArrT < 2)) return;
  F._farArrT = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g.count || g.routed || g.order !== 'move' || !g.dest || g.popOk) { if (g) g._osFarArr = null; continue; }
    const c = g.center();
    if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 80 || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 3) { g._osFarArr = null; continue; }
    const s = g._osFarArr;
    if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._osFarArr = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - s.t < 8) continue;
    g._osFarArr = null;
    const fc = Math.atan2(me.pos.x - c.x, me.pos.z - c.z);
    g.order = 'hold'; g.formation = 'line'; g.width = Math.max(3, Math.min(8, g.count)); g.facing = fc; g.keepMoveOrder = false;
    g.anchor = { x: c.x, z: c.z }; g.dest = null;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// 11/18 09:58・14:24 act bot：西の (-70,46) で名の無い守り（備の大将を囲む円陣）が四人に減っても円陣のまま attack で二十秒立った。
//   四人では大将を囲めない。円陣の組が四人以下になれば円陣をやめさせ（ai.js の noRing）、持ち場から打って出る形に返す
function smallRing(rt) {
  const F = rt.flags;
  if (F._smallRingT != null && rt.t - F._smallRingT < 2) return;
  F._smallRingT = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || g.formation !== 'ring' || !g.count || g.count > 4 || g.isPlayerSquad) continue;
    // noRing だけでは円陣が解けなかった（11/18 14:37・14:40 act bot：(-70,46) の四人が円陣のまま）。形も槍の横の列へ替える
    g.noRing = true; g.formation = 'yari';
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// 11/18 20:30 クラウド持ち主 act bot 3回：討ち取り7・16・19でも本人へ振られた刃は0〜2（刃の行方 {}）。本人の四歩内に来た真田の槍が、
//   六〜十二歩先の前田の兵を狙ったまま本人の脇を素通りしていた（寄った訳「的味6〜12 attack」）。三歩半内で本人より遠い味方を狙う兵は、
//   二人まで本人へ向き直る（本人の命が五割半を割ったら向けない・塀越しは向けない。四割では 20:44 の一回で⑤に西の口の予備に囲まれて倒れた）
function closeSwing(rt, dt) {
  const F = rt.flags;
  if ((F._csT = (F._csT || 0) - dt) > 0) return;
  F._csT = 0.5;
  const P = rt.player && rt.player.u, A = rt.army;
  if (!P || !P.alive || F.ending || F.step < 2 || F.step > 5 || P.hp < P.maxHp * 0.55) return;
  let n = 0;
  const cand = [];
  for (const u of A.units) {
    if (!u.alive || u.team !== 1 || u.isStruct || u.fleeing || u.woundOut || u.downed) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z;
    if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
    if (u.target === P) { n++; continue; }
    if (!u.sidearm && (u.type === 'gun' || u.type === 'bow')) continue;
    const g = u.group;
    if (!g || g.routed || g.stay || (g.order !== 'attack' && g.order !== 'hold')) continue;
    const d = Math.hypot(dx, dz), t = u.target;
    if (d > 3.5 || !t || t.isStruct || t.isPlayer || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < d + 1.5) continue;
    if (A.wallBetween(u.pos, u.team, P.pos)) continue;
    cand.push(u);
  }
  for (const u of cand) { if (n >= 2) break; u.target = P; u.watch = null; u.aiT = 1.2; n++; }
}
// ⑤の後半（打って出を受ける・持ちこたえろ）の持ち場を東の口の方へ八歩・南へ二歩寄せる（11/18 21:40 クラウド持ち主 POSLOG：
//   (8,20) では打って出の敵が前田の先手に先に当たり、本人の十二歩内に来るのは退く下知の十〜二十秒前だけ。⑤の本人の討ち取り0〜3）
// ⑤の始めに東の口から出た真田の兵（十五人）が、二十秒ほどで一斉に逃げ散っていた（11/18 20:53 持ち主の残り・出所未特定）
//   → 出所は柵を破る段の終わり（b_depth の hold の end の routAll）。柵が倒れると、まだ斬り合う最中の打って出の兵の士気を0にしていた。
//   ⑤の正面の柵だけは、生きた組を罠の段（持ちこたえろ）へ引き継ぐ（逃げさせず、段の終わりに左右の口へ引く。兵は足さない）
sanadamaru.breakStep = function (h, T, clamp) {
  const r = k11_sanadamaru.breakStep.call(this, h, T, clamp);
  const end = r.end;
  r.end = function (rt, C, m) {
    const F = rt.flags;
    if (T === F.target && C.groups) {
      F.carryFoes = C.groups.filter((g) => g && g.count > 0 && !g.routed && !g.spent);
      C.groups = C.groups.filter((g) => !F.carryFoes.includes(g));
    }
    return end.call(this, rt, C, m);
  };
  return r;
};
// osk2stand（12/26 13:05 UTC クラウド b_osaka 持ち主・act bot 1253 の一本が 257秒で任務失敗）：②の「倒した柵の前で踏みとどまれ」（十秒）は寄せ手が出ず
//   斬る相手が居ないので、共通の物差し（二十秒より長く動かず刃も振らない間は守った秒に数えない）で守り0のまま負けになる。徳川編はこれを K11S2ME
//   （印の輪に十秒居れば踏みとどまった事に）で直したが、その条件が rt.def === k11_sanadamaru だけで前田編に効かず、この小段が三十八〜六十六秒・負けもあった。
//   前田編にも同じ条件を開く（一斉射・刻・敵は同じ）。?osk2stand=0 で前
const OSK2STAND = !/[?&]osk2stand=0(&|$)/.test(globalThis.location?.search || '');
if (OSK2STAND) {
  const hs0 = sanadamaru.holdStep;
  sanadamaru.holdStep = function (h, ...a) {
    const st = hs0.call(this, h, ...a);
    if (st && h && h.obj === '倒した柵の前で踏みとどまれ') {
      let dm;
      Object.defineProperty(st, 'didMission', { configurable: true, enumerable: true, get: () => (rt2, C) => (C.sanadaHoldT || 0) >= 10 || (dm ? !!dm(rt2, C) : false), set: (v) => { dm = v; } });
    }
    return st;
  };
}
// 上の OSK_LEN（12/05 16:50）の②③の柵の段の短縮。⑤の柵の引き継ぎ（breakStep の end）の上に重ねる
const OSK2NEED = !/[?&]osk2need=0(&|$)/.test(globalThis.location?.search || '');
const OSK2L = [];
const OSK2HOLD = !/[?&]osk2hold=0(&|$)/.test(globalThis.location?.search || '');
if (OSK2NEED) { const bs2 = sanadamaru.botStat; if (bs2) sanadamaru.botStat = function (...a) { return bs2.apply(this, a) + (OSK2L.length ? '・② ' + OSK2L.join(' ') : ''); }; }
// osk2ext（12/26 14:15 UTC クラウド b_osaka 持ち主・台帳 17173 の【未】『②の討が一の回』・act bot 1341 の一本＝② 討1・70秒の打ち切り）：
//   本人が一人討ち、番の槍がまだ本人の二十五歩内に残っている時は、七十秒の打ち切りを九十五秒まで延ばす（二人目を本人の手で討たせる。易しくはしない）。
//   数・強さ・湧き・出し入れは同じ。?osk2ext=0 で前
const OSK2EXT = !/[?&]osk2ext=0/.test(globalThis.location?.search || '');
function osk2Lim(rt, g2, got2) {
  if (!OSK2EXT || got2 !== 1 || !g2) return 70;
  const p = rt.player?.u; if (!p?.alive) return 70;
  for (const x of g2.units) if (x.alive && !x.gone && !x.fleeing && !x.dying && !x.woundOut && Math.hypot(x.pos.x - p.pos.x, x.pos.z - p.pos.z) < 25) return 95;
  return 70;
}
if (OSK_LEN) {
  const brk0 = sanadamaru.breakStep;
  sanadamaru.breakStep = function (h, T, clamp) {
    const st = brk0.call(this, h, T, clamp), tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      // osk2hold（12/26 12:50 UTC クラウド b_osaka 持ち主・K1497・act bot 1226-2 の POSLOG）：osk2need で締めを待つ間も、元の breakStep の
      //   『槍が出た後は本人が柵の三十歩内で三十二秒（T.quick）で倒れる』（fell3）が先に通り、②は三十一秒で締まった（本人の討0・番の槍八人のうち七人は味方の刃で十秒に減った）。
      //   osk2need の縛りが立つ間は、その倒れの道を通さず（s2Sally を伏せ・組の取り付きの秒を T.quick の手前で止める）、番の槍は本人を六十歩まで先に狙い本人でない刃は一割二分だけ受ける
      //   （osk4me・osk6me と同じ。数・強さ・七十秒の打ち切り・本人が自分で倒せば済むのは同じ）。?osk2hold=0 で前
      let h2 = null;
      if (OSK2NEED && OSK2HOLD && rt.flags.step === 2 && T !== rt.flags.target && T.alive && !T.invuln) {
        const p0 = rt.player.u, g2 = rt.flags.s2G;
        if (C._osk2k0 == null) C._osk2k0 = rt.stats?.kills || 0;
        const got2 = (rt.stats?.kills || 0) - C._osk2k0, live2 = g2 ? g2.units.filter((x) => x.alive && !x.gone && !x.fleeing && !(OSK2TG && (x.dying || x.woundOut || x.downed))).length : 0;
        if (live2 > 0 && got2 < 2 && el < osk2Lim(rt, g2, got2) && p0?.alive && p0.hp >= p0.maxHp * 0.35) {
          h2 = rt.flags.s2Sally; rt.flags.s2Sally = false;
          if (T.quick && (C.ramWorkT || 0) > T.quick - 1) C.ramWorkT = T.quick - 1;
          if (!g2._osk2me) { g2._osk2me = true; g2._osk2mePrev = { r: g2.focusMeRange, f: g2.focusMeFirst, n: g2.npcTakeMult }; }
          g2.focus = p0; g2.focusMeFirst = true; g2.focusMeRange = 60; g2.npcTakeMult = 0.12;
        } else if (g2?._osk2me) { g2._osk2me = false; const q = g2._osk2mePrev || {}; g2.focusMeRange = q.r; g2.focusMeFirst = q.f; g2.npcTakeMult = q.n; }
      }
      const done0 = tick.call(st, rt, C, m, ctx, el, dt);
      if (h2 !== null) rt.flags.s2Sally = h2;
      if (done0) {
        if (OSK2NEED && rt.flags.step === 2 && T !== rt.flags.target && !C._osk2end) {   // botStat：osk2need を通らずに倒れた柵の訳（本人の刃か・十四秒の前か）
          C._osk2end = true;
          if (rt.flags._osk2need == null) OSK2L.push(`無:${Math.round(el)}秒${T.invuln ? '・固' : ''}・討${(rt.stats?.kills || 0) - (C._osk2k0 ?? rt.stats?.kills ?? 0)}`);
        }
        // 12/12 23:50 UTC クラウド b_osaka 持ち主（act bot 携帯 2325 の三本に一本・338秒で K780 の負け）：②「柵を引き倒せ」で本人が東の口の槍を追って
        //   丸の東の裏 (38,-73) へ回る間に、下の四十五秒の決まりで竹束の味方が柵を倒し、柵の印が消えた。本人はこの段で何もしていないので K780 が段を止めたまま、
        //   行き先の印が一つも無いまま百九十秒迷って負けた → 柵が倒れても段が止まっている間は、柵の前（持ち場）の印を出し直す（敵の数・強さ・済む決まりは同じ。?osk2pin=0 で前）
        if (!T.alive && T !== rt.flags.target && !C._osk2pin && C.at && !/[?&]osk2pin=0/.test(globalThis.location?.search || '')) {
          C._osk2pin = true; rt.marker('dp', { x: C.at.x, z: C.at.z }, T.name || '柵の前', { h: 3 });
        }
        return true;
      }
      const p = rt.player.u;
      // ⑤の柵（F.target）は打って出と組む山場を七十秒まで見せる窓があるので触らない（②③の柵だけ）
      // 12/05 19:45 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：描かずの速回し三本で⑤『真田丸を突破せよ』の柵を破る小段が 39・55・42秒（戦 427〜445秒）。
      //   ⑤の柵も、本人が三十歩内なら三十四秒で破れる（東の口の兵と三十秒斬り合い・二十秒目の横の櫓の一斉射は見せたまま。山場の窓は柵に掛かって七十秒のまま。?osk5brk=0 で前）
      if (T === rt.flags.target && rt.flags.step === 5 && T.alive && !T.invuln && p.alive && el >= 34 && !/[?&]osk5brk=0/.test(globalThis.location?.search || '')
        && Math.hypot(p.pos.x - (T.seg[0] + T.seg[2]) / 2, p.pos.z - (T.seg[1] + T.seg[3]) / 2) < 30) { rt.army.damage(T, T.hp + 1, null, { kind: 'melee' }); return false; }
      if (T === rt.flags.target || !T.alive || T.invuln || !p.alive || el < 14) return false;
      // osk2need（12/26 10:00 UTC クラウド b_osaka 持ち主・K1497・act bot 0941 三本の②の本人の討 0・0・4）：柵は本人が近くに居れば二十二秒で竹束の味方が倒し、
      //   東の口の番の槍（縄を引く者を突きに来る）と一度も刃を合わせずに済んでいた。②の間は、その槍が崩れず残る間は本人が二人討つまで味方の手で倒さない
      //   （本人が自分で柵を倒せば今まで通り済む・七十秒で打ち切り・負けにしない・敵の数と強さは同じ）。遊び手はその間その槍を突く（osk4bot と同じ頭）。?osk2need=0 で前
      if (OSK2NEED && rt.flags.step === 2) {
        if (C._osk2k0 == null) C._osk2k0 = rt.stats?.kills || 0;
        const g2 = rt.flags.s2G, got2 = (rt.stats?.kills || 0) - C._osk2k0;
        const live2 = g2 ? g2.units.filter((x) => x.alive && !x.gone && !x.fleeing && !(OSK2TG && (x.dying || x.woundOut || x.downed))).length : 0;
        if (live2 > 0 && got2 < 2 && el < osk2Lim(rt, g2, got2) && p.hp >= p.maxHp * 0.35) {
          rt.flags._osk2need = true; osk6Rt = rt; g2.noRout = true;
          if (el >= 22 && !C._osk2say) { C._osk2say = true; rt.say('山崎長徳', '縄を引く者を槍から守れ！　東の口の槍を討て！', 3); }
          return false;
        }
        if (rt.flags._osk2need !== false) { rt.flags._osk2need = false; OSK2L.push(`討${got2}・${Math.round(el)}秒・頭${OSK4B.n2}/突${OSK4B.s2}${live2 ? '' : '・尽'}`); }
      }
      const tx = (T.seg[0] + T.seg[2]) / 2, tz = (T.seg[1] + T.seg[3]) / 2;
      // 12/05 18:55 UTC クラウド b_osaka 持ち主 act bot --mobile POSLOG（1850 の一本）：②「正面の柵を引き倒せ」で本人が東の口の兵を追って
      //   丸の東から北 (42,-88) まで離れ、柵の三十m 内へ戻るまで百三秒（91→194秒）。本人が離れていても四十五秒たてば、竹束の味方が引き倒した事に
      //   （柵の数・敵の数と強さは同じ。?osk2far=0 で前）
      if (Math.hypot(p.pos.x - tx, p.pos.z - tz) > 30 && (el < 45 || /[?&]osk2far=0/.test(globalThis.location?.search || ''))) return false;
      if (el < 22 && (C.ramWorkT || 0) < 12) return false;
      if (clamp) { T.hp = T.maxHp * 0.3; T.invuln = true; return true; }
      rt.army.damage(T, T.hp + 1, null, { kind: 'melee' });
      return false;   // 倒れた柵は次のコマで元の段の決まり（trap など）が見る
    };
    return st;
  };
}
// osk1228hs（12/28 14:00 UTC クラウド b_osaka 持ち主）：この holdStep は k11_sanadamaru.holdStep を直に呼び、上の osk2stand の包み（12/26 13:05）を
//   上書きして消していた（osk2stand は効いていなかった）。前の包みを呼ぶ（osk2stand が切れている時は k11 のと同じ。?osk1228hs=0 で前）
const OSK_HS_PREV = !/[?&]osk1228hs=0(&|$)/.test(globalThis.location?.search || '') ? sanadamaru.holdStep : k11_sanadamaru.holdStep;
sanadamaru.holdStep = function (h, dur) {
  { const st0 = h.start;
    h.start = function (rt, C, m, ctx) {
      const r = st0.call(this, rt, C, m, ctx);
      const F = rt.flags, keep = (F.carryFoes || []).filter((g) => g.count > 0 && !g.routed);
      F.carryFoes = null;
      if (keep.length) {
        C.groups = (C.groups || []).concat(keep);
        for (const g of keep) { g.noRout = true; g.morale = Math.max(g.morale || 0, 60); rt.after(14, () => { g.noRout = false; }); }
      }
      return r;
    };
  }
  if (dur === 50 && h.kind === 'hold') {
    const st = h.start;
    h.start = function (rt, C, m, ctx) {
      const r = st.call(this, rt, C, m, ctx);
      const at = { x: 16, z: 22 };
      C.at = at; C.goal = at;
      rt.marker('dp', at, '持ち場', { h: 3 });
      rt.zone('dp', at.x, at.z, C.botRadius || 14);
      return r;
    };
  }
  const r = OSK_HS_PREV.call(this, h, dur);
  // 12/25 21:05 UTC クラウド b_osaka 持ち主（K1497「達成しやすいと離脱される」）：act bot --mobile 描かず 2054 で③「柵の内から出た真田の槍を討て」が
  //   十五秒の刻だけで済み（225→244秒）、本人の討ち取りは段3 を通して0（西の口の予備は本人を狙って来るのに、組む前に刻が切れていた）。
  //   「討て」なのに討たずに済む段にしない → この小段は本人が一人討つまで済ませない（四十五秒で打ち切り・敵の数と強さは同じ。?osk3kf=0 で前）
  if (dur === 15 && h.kind === 'hold' && !/[?&]osk3kf=0/.test(globalThis.location?.search || '')) {
    const s3 = r.start, t3 = r.tick;
    r.start = function (rt, C, m, ctx) { const o = s3.call(this, rt, C, m, ctx); C._kf3 = (rt.stats && rt.stats.kills) || 0; return o; };
    r.tick = function (rt, C, m, ctx, el, dt) {
      const d = t3.call(this, rt, C, m, ctx, el, dt);
      if (!d || rt.flags.step !== 3) return d;
      const P = rt.player && rt.player.u;
      return !P || !P.alive || el >= 45 || ((rt.stats && rt.stats.kills) || 0) - (C._kf3 || 0) >= 1;
    };
  }
  // 12/05 17:00 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：act bot --mobile 1641 の一本で⑤『持ちこたえろ』が五十八秒
  //   （本人が息切れで持ち場の輪の外を逃げ回り、段の刻限 dur+10＝六十秒まで）。他の二本は二十三・二十七秒。
  //   前田編は⑤のこの小段を四十六秒で打ち切る（打って出の数・強さ・山場の窓は同じ。?osk5cap=0 で前）
  if (dur === 50 && h.kind === 'hold' && !/[?&]osk5cap=0/.test(globalThis.location?.search || '')) {
    const t5 = r.tick;
    r.tick = (rt, C, m, ctx, el, dt) => t5(rt, C, m, ctx, el, dt) || (rt.flags.step === 5 && el >= 46);
  }
  // 12/05 17:50 UTC クラウド b_osaka 持ち主（K582・一戦 4〜7分）：act bot --mobile 描かず POSLOG 二秒（8775）で②「倒した柵の前で踏みとどまれ」（十秒）が
  //   三十四秒（112→146秒）。本人は命二十余りで持ち場 (10,12) の輪（十四m）の十六m 外 (26,13) に立ち、輪の内で数える十秒が進まなかった
  //   （戦は 452秒）。柵の前の一斉射を受けた後は退きの下知へ進む所なので、前田編は十四秒で打ち切る（一斉射・数・強さは同じ。?osk2cap=0 で前）
  if (dur === 10 && h.kind === 'hold' && !/[?&]osk2cap=0/.test(globalThis.location?.search || '')) {
    const t2 = r.tick;
    r.tick = (rt, C, m, ctx, el, dt) => t2(rt, C, m, ctx, el, dt) || (rt.flags.step === 2 && el >= 14);
  }
  return r;
};
// 11/19 05:30 クラウド持ち主 act bot（十回に一回の1080秒の失敗）：⑦で本人が柵と塀の間の堀の帯に残り、破れ口へ向くピン「破れた柵」(0,3) の
//   十三歩東 (13,4) で駆け足のまま二百秒動けなかった（834〜1028秒）。破れ口へ寄れずに十五秒その場なら、本人の脇の柵の一間を
//   味方が引き倒して出口にする（退く兵が柵を倒して逃げ道を開ける。ピンはその一間へ向く＝徳川編の outStep が F.extraGaps を拾う）
function outUnstick(rt, dt) {
  const F = rt.flags, P = rt.player && rt.player.u;
  if (!(F.step >= 6) || F.ending || !F.outWay || !P || !P.alive) { F._osStk = 0; F._osStkP = null; return; }
  if ((F._osStkT = (F._osStkT || 0) + dt) < 3) return;
  F._osStkT = 0;
  const p = P.pos, lp = F._osStkP;
  F._osStkP = { x: p.x, z: p.z };
  F._osStk = lp && Math.hypot(p.x - lp.x, p.z - lp.z) < 2 ? (F._osStk || 0) + 3 : 0;
  if (F._osStk < 15) return;
  F._osStk = 0;
  let T = null, bd = 8;
  for (const s of F.fence || []) {
    if (!s.alive || !s.seg) continue;
    // 倒すのは外の柵の弧の一間だけ。端から惣構の堀へ延ばした柵・帯を横切る柵を倒すと、丸の裏の隅へ抜けて出られなくなった（06:25 の803秒の倒れ）
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    if (Math.abs(angM(mx, mz)) > SPAN_M - 0.15 || Math.abs(rOfM(mx, mz) - FENCE_M) > 1.5) continue;
    const d = Math.hypot((s.seg[0] + s.seg[2]) / 2 - p.x, (s.seg[1] + s.seg[3]) / 2 - p.z);
    if (d < bd) { bd = d; T = s; }
  }
  if (!T) return;
  T.hp = 0; T.alive = false; rt.army.structFall(T);
  (F.extraGaps || (F.extraGaps = [])).push(Math.atan2((T.seg[0] + T.seg[2]) / 2, (T.seg[1] + T.seg[3]) / 2 + 40));
  rt.say('山崎長徳', '柵を引き倒したぞ！　ここから出よ！', 2.6);
}
// 11/19 07:31 クラウド持ち主 act bot：③（西から回り込む）百五十秒で本人の討ち取り0（「9分で6人」）。横の鉄砲衆（39秒）も押し返す予備の槍（24秒）も
//   本人が寄る前に前田の手が討ち尽くした。③の二組は出てから四十五秒、本人が二十歩より遠いか本人が三人討つまで味方の刃に固い（b_k03_gifu の旗本と同じ型・本人の刃と鉄砲は掛からない）
// 12/23 21:30 UTC クラウド b_osaka 持ち主（台帳 20:10 の未「2002 の⑤で狙164なのに内15」）：描かずの探り _osk_s5probe T=700 二本で訳＝
//   ⑤の柵打ち（brk）の間、④の西の口の打って出が本人の前で討たれ尽くすと、東の口の真田の兵（seek 40）は口の前 (45,-12) に据わったまま、
//   本人（柵前 (-8,45)〜(4,23)・五十〜八十m）が四十m に入るまで動かず、一本は 321〜349秒・もう一本は 377〜399秒の二十秒余り本人の回り斬0。
//   → ⑤で本人の二十m 内に敵の兵が居ない間は、東の口の兵の寄せの届き（seekRange・aggro）を百十m に広げて本人の方へ掛からせる（数・強さ・出所は同じ・?osk5east=0 で前）
const OSK5EAST = !/[?&]osk5east=0/.test(globalThis.location?.search || '');
function osk5East(rt) {
  const F = rt.flags, P = rt.player && rt.player.u;
  if (!OSK5EAST || F.step !== 5 || F.ending || !P || !P.alive || (F._o5eT || 0) > rt.t) return;
  F._o5eT = rt.t + 1;
  const near = rt.army.nearestEnemy && rt.army.nearestEnemy(P, 20, (o) => !o.isStruct && !o.noTarget && !o.fleeing);
  if (near) return;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || g.name !== '東の口の真田の兵' || !g.count || g.routed || g.home || g._o5e) continue;
    const c = g.center();
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 110) continue;
    g._o5e = true; g.fixed = false; g.guard = false; g.stay = false;
    g.seekRange = Math.max(g.seekRange || 0, 110); g.aggro = Math.max(g.aggro || 0, 110);
    if (g.order === 'hold') g.order = 'attack';
    g.focus = P;
    for (const u of g.units) { u.aiT = 0; }
  }
}
function flankHold(rt) {
  const F = rt.flags, P = rt.player && rt.player.u;
  if (!P) return;
  if ((F.step === 3 || F.step === 5) && F._fhS !== F.step) { F._fhS = F.step; F._fhK = (rt.stats && rt.stats.kills) || 0; }
  const pk = ((rt.stats && rt.stats.kills) || 0) - (F._fhK || 0);
  for (const g of rt.army.groups || []) {
    // 07:47 同じ回の続き：⑤最大の攻めも約百秒で本人の討ち取り0〜2の回がある（本人へ向かう東の口の兵・槍の二番手を前田の大勢が先に討つ）→ ⑤の二組も同じ型（本人が⑤で三人討つまで）
    const st = /西の土塁の鉄砲衆|西の口の真田の予備/.test(g.name || '') ? 3 : /東の口の真田の兵|真田の槍の二番手/.test(g.name || '') ? 5 : 0;
    if (g.team !== 1 || !g.count || !st) continue;
    if (g._fhT == null) { g._fhT = rt.t; g._fhDef = g.defMult || 1; }
    const c = g.center();
    const hold = F.step === st && rt.t - g._fhT < 45 && pk < 3;
    g.defMult = hold && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 20 ? g._fhDef * 3 : hold ? g._fhDef * 2 : g._fhDef;
  }
}
// K582 11/28 10:25 UTC クラウド b_osaka 持ち主 act bot --mobile（3本のうち1本 771秒で倒れた）：⑦「味方を竹束の陣へ」に入って三百三十秒、
//   本人が丸の正面の柵の外 (0,6〜19) で名の無い真田の侍の組（三人）に組み付かれ、構えて下がっては押し戻されるうちに塀と櫓の鉄砲に削られた。
//   徳川編の引き綱は柵の六十歩外より先だけ。史実も真田は柵の外へ深追いせず、打って出た兵は丸へ引き揚げた
//   → ⑦に入って二十秒たてば、柵の外に出たままの真田の組（筋書きで据えた組・持ち場へ戻る組は外す）を近い口へ引かせる（数・強さは変えない）
const PORT_M = (s) => polarM(s * 0.97, FENCE_M + 1);   // b_k11_sanadamaru.js の PORT と同じ
function recall7(rt) {
  const F = rt.flags;
  if (F.step !== 7 || F.ending) { F._s7T = null; return; }
  if (F._s7T == null) F._s7T = rt.t;
  if (rt.t - F._s7T < 20 || rt.t - (F._r7T || 0) < 1) return;
  F._r7T = rt.t;
  for (const g of rt.army.groups || []) {
    // 11/28 13:40 UTC act bot --mobile（384秒で倒れた）：西の土塁の槍の守り（fixed）は外れていたので、⑦に柵の外 (0,7〜16) まで本人を追って命の一割二分を尽くした。この組も口へ引かせる
    const fg = g === F.flankGuard;
    if (g.team !== 1 || g.home || (g.fixed && !fg) || g.stay || !g.count || g.routed) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (!us.length || us.some((u) => u.isStruct || u.type === 'gun' || u.type === 'bow')) continue;
    const c = g.center();
    if (rOfM(c.x, c.z) <= FENCE_M + 2) continue;
    if (fg) g.fixed = false;
    g.home = true; g.noRout = false; g.aggro = 0; g.focus = null; g.assault = null; g.fire = false; g.keepMoveOrder = true;
    g.order = 'move'; g.dest = PORT_M(c.x < CM.x ? -1 : 1); g.anchor = { x: c.x, z: c.z };
    for (const u of g.units) { u.takeNonPlayer = null; u.target = null; u.moveTo = null; u.aiT = 0; }
  }
  // 12/23 21:40 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 2119-3・521秒 ★★7回「行き先があるのに20秒動かない兵」）：⑦で口へ引かせた真田大助の隊が
  //   東の口の外 (51,-27) で行き先 (44,-19) の十m 手前に立ったまま二十秒（画面の外・考えの間引き）。口の十四m 内まで戻って八秒動かない名無しの兵は、
  //   口から丸へ入った物として片付ける（本人の三十m 内・大将・斬り合い中は残す。数は増えない・?osk7in=0 で前）
  osk7In(rt);
}
function osk7In(rt) {
  if (/[?&]osk7in=0/.test(globalThis.location?.search || '')) return;
  const pp = rt.player && rt.player.u && rt.player.u.pos;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g.home || g.order !== 'move' || !g.dest || !g.count) continue;
    for (const u of [...g.units]) {
      if (!u.alive || u.gone || u.name || u.type === 'busho' || u === g.leader || u.target || u.atk || (pp && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 30) || Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) > 14) { u._osk7in = null; continue; }
      const s = u._osk7in;
      if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { u._osk7in = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
      if (rt.t - s.t >= 8) oskGoQ(rt, u);
    }
  }
}
// K582 12/05 14:40 UTC クラウド b_osaka 持ち主 act bot --mobile 三本（POSLOG 二秒ごと・1419）：③は三本とも百七十七〜百八十一秒・討ち取り0〜3。
//   一本は「真田丸の西へ回り込め」の三十五秒を、②で東の口から出た「東の口の真田の兵」（本人を狙う hunt）に追われて東 (27,29)→(57,-4) へ引き、
//   西の脇の印へ一歩も寄れずに刻限が過ぎた。続く「横の鉄砲衆」の印は柵の外の弧を東の端から西の土塁まで百m 余り回り、七十秒が歩くだけになった。
//   史実も打って出た兵は丸へ引き揚げた → ③に入って六秒たてば、柵の外に残る②の東の口の兵を東の口へ引かせる（本人の十二m 内で組み合う間は
//   十五秒まで待つ。数・強さは変えない。?osk3home=0 で前）
function recall3(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (F.step !== 3 || F.ending || !P) { F._s3hT = null; return; }
  if (/[?&]osk3home=0/.test(globalThis.location?.search || '')) return;
  if (F._s3hT == null) F._s3hT = rt.t;
  const el = rt.t - F._s3hT;
  if (el < 6 || rt.t - (F._r3T || 0) < 1) return;
  F._r3T = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || g.name !== '東の口の真田の兵' || g.home || !g.count || g.routed) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (!us.length) continue;
    const c = g.center();
    if (rOfM(c.x, c.z) <= FENCE_M + 2) continue;
    if (el < 15 && us.some((u) => Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12)) continue;
    g.home = true; g.hunt = false; g.noRout = false; g.aggro = 0; g.focus = null; g.assault = null; g.keepMoveOrder = true;
    g.order = 'move'; g.dest = PORT_M(1); g.anchor = { x: c.x, z: c.z };
    for (const u of g.units) { u.takeNonPlayer = null; u.target = null; u.moveTo = null; u.aiT = 0; }
  }
}
// 12/05 15:00 UTC クラウド b_osaka 持ち主 act bot --mobile（POSLOG に段の旗 F.step を足した三本・1454）：③の「西の柵の前まで寄せよ」の印に着いた刻、
//   右上の目標が F.step 3 のまま「4 真田丸の柵前で前線を整理せよ」へ替わり、柵を打ち倒す・槍を受ける・退く間の三十〜七十秒、違う段の字が出ていた
//   （共通の K473「行き先に着いたら見せる行を進める」：③の字の呼び名「真田丸」が印の名「真田丸の西の柵」に入るため）。この戦の右上は段の旗（F.step）で
//   済を決めるので、着いた印で見せる行を進めない（negoro と同じ手・?oskarr=0 で前）
function goalArrOff(rt) {
  const G = rt._g5;
  if (G && G.arr && G.arr.some(Boolean) && !/[?&]oskarr=0/.test(globalThis.location?.search || '')) G.arr.length = 0;
}
// K564 11/29 09:40 UTC クラウド b_osaka 持ち主：携帯の本物の兵を五秒ごとに数えると、開戦〜①（篠山へ登る間・0〜56秒）が 268〜262（上限250）。
//   本人と道を行く行軍の列（十八人・飾りの列・筋書きに関わらない）が、①で本人が篠山へ登った後も六十m 後ろに立ったままの分（徳川編は段2から外す）。
//   携帯だけ、①からも本人が四十m 離れたら外す（徳川編の refillMaru と同じ決まり・F._mgOff を立てるので二度は外さない）
function marchOff(rt) {
  const F = rt.flags, mg = F.marchG, P = rt.player?.u;
  if (!isTouch || !mg || F._mgOff || (F.step || 0) < 1 || !P?.alive) return;
  const us = (mg.units || []).filter((u) => u.alive && !u.gone);
  if (!us.length) { F._mgOff = true; return; }
  if (us.some((u) => Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40)) return;
  for (const u of us) { try { oskGo(rt, u); } catch (e) { /* そのまま */ } }
  F._mgOff = true;
}
// K582 12/05 04:40 UTC クラウド b_osaka 持ち主 act bot --mobile（498秒・POSLOG 二秒ごと）：⑤「真田丸を突破せよ」の柵打ちが六十秒（319→379秒）。
//   柵に取り付いた組を狙って東の口から出た真田の兵を本人が追い、柵から三十八〜四十五m の東 (38,1)(43,-9) で斬り合う間、徳川編の
//   「本人が柵の三十m 内に居る時だけ柵が傷む」で柵打ちが止まっていた。前田編の⑤だけ、柵を破る組が取り付いていれば、本人が五十m 内
//   （柵を狙う東の口の兵を払っている所）でも同じ割合で傷ませる（三十m 内は徳川編のまま・敵は弱めない）
function fenceAway(rt, dt) {
  const F = rt.flags, T = F.target, p = rt.player && rt.player.u;
  if (F.step !== 5 || F.ending || !F.breaking || F.breakT !== T || !T || !T.alive || T.invuln || !p || !p.alive || !T.seg) return;
  const tx = (T.seg[0] + T.seg[2]) / 2, tz = (T.seg[1] + T.seg[3]) / 2, d = Math.hypot(p.pos.x - tx, p.pos.z - tz);
  if (d < 30 || d > 50) return;
  const ok = (F.rams || []).some((g) => g && g.count && !g.far && g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - tx, u.pos.z - tz) < 12));
  if (!ok) return;
  F._fenceAwayT = (F._fenceAwayT || 0) + dt;
  if (F._fenceAwayT < 1) return;
  try { rt.army.damage(T, T.maxHp / 150 * F._fenceAwayT, null, { kind: 'melee' }); } catch (e) { /* そのまま */ }
  F._fenceAwayT = 0;
}
// 12/05 04:55 UTC クラウド b_osaka 持ち主 act bot --mobile（414秒 達成）：⑦の後（431秒）「丸の内から出た真田の槍」十人が (16,5) で
//   遠くの軽い動かしのまま一点に重なって立った（⑤の間だけ本人へ駆け寄らせる followJam の外）。⑥⑦（寄せ手が退いた後）は、本人から
//   四十五m より遠く斬り合っていない打って出の槍を丸の内へ引き上げた事にして外す（史実も打って出の兵は丸へ戻った。本人の近くは残す）
function spearHome(rt) {
  const F = rt.flags, sp = F.osakaSpear, P = rt.player && rt.player.u;
  if (!sp || !sp.count || !P || (F.step || 0) < 6) return;
  for (const u of sp.units.slice()) {
    if (!u.alive || u.gone || u.atk || u.target) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 45) continue;
    try { oskGo(rt, u); } catch (e) { /* そのまま */ }
  }
}
// 12/05 05:45 UTC クラウド b_osaka 持ち主 act bot --mobile 五本（POSLOG 二秒・打って出の組の居所）：⑤「持ちこたえろ」五十〜六十秒のうち、
//   真田大助の隊は東の口の奥 (55,-37) から歩きで四十秒かけて寄り、本人の二十五m 内に来たのは段の残り十〜十五秒だけ（それまで本人の回りの敵0〜1・⑤の討ち取り1〜3）。
//   打って出は駆けて寄せる物（史実も大助・伊木の手は丸から突いて出た）→ ⑤の間、打って出の組は本人から十六m より遠い間だけ駆け足（数と強さは同じ）
function sallyRun(rt) {
  const F = rt.flags, P = rt.player && rt.player.u;
  if ((F._sallyRunT = (F._sallyRunT || 0) + 1) % 15) return;
  const on = P && P.alive && F.step === 5 && !F.ending;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g.count || !(g.sortie || /大助|伊木|二番手/.test(g.name || ''))) continue;
    const far = on && !g.routed && !g.home && Math.hypot(g.center().x - P.pos.x, g.center().z - P.pos.z) > 16;
    if (far) {
      if (g._osRun == null) g._osRun = { sp: g.speed, all: g.allOutRun };
      g.speed = Math.max(g._osRun.sp || 0, 3.6); g.allOutRun = true;
    } else if (g._osRun) { g.speed = g._osRun.sp; g.allOutRun = g._osRun.all; g._osRun = null; }
  }
}
// K564 12/12 03:30 UTC クラウド b_osaka 持ち主：携帯の半秒ごとの数え（_osk_peak.mjs・描かず）で、生まれた時 286・開戦 0.15秒と 1.15秒に 259・21秒に 252（上限250）。
//   徳川編の roomFar は斬り合いの狙いを持つ者を外さないので、開戦の数コマは丸の内の真田の予備（本人から二百m 余り奥・塀の内で見えない）が残っていた。
//   開戦〜①（篠山へ登る間）は、徳川編の update の前と後の両方で、越えた分を本人から百m より遠い丸の内の真田の予備の名無しから外す（八人は残す・狙いの有無は問わない）。
//   足りなければ本人から百三十m より遠い名の無い味方の後備え（筋書きの組・本人の組・将・撃ち手は残す）。前線と斬り合いは減らさない。?osopen=0 で前
const OPEN_TRIM = !/[?&]osopen=0/.test(globalThis.location?.search || '');
function openTrim(rt) {
  const F = rt.flags, me = rt.player && rt.player.u;
  if (!OPEN_TRIM || !isTouch || !me || F.ending || (F.step || 0) > 1) return;
  const cap = rt.def?.realCap ?? 250;
  let n = 0; for (const x of rt.army.units) if (x.alive && !x.gone) n++;
  let over = n - cap;
  if (over <= 0) return;
  const d = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
  const R = (rt.army.groups || []).filter((q) => q.name === '丸の内の真田の予備');
  const all = R.flatMap((q) => q.units || []);
  let live = all.filter((u) => u.alive && !u.gone).length;
  for (const u of all.filter((v) => v.alive && !v.gone && !v.name && v.type !== 'busho' && d(v) > 100).sort((a, c) => d(c) - d(a))) {
    if (over <= 0 || live <= 8) break;
    try { oskGo(rt, u); over--; live--; } catch (e) { /* そのまま */ }
  }
  for (const q of R) q._cap = Math.min(q._cap ?? 8, (q.units || []).filter((u) => u.alive && !u.gone).length);
  if (over > 0) {
    const L = [], left = new Map();
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team !== me.team || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.group?.isPlayerSquad || u.type === 'gun' || u.type === 'bow') continue;
      const dd = d(u);
      if (dd > 130) L.push([dd, u]);
    }
    L.sort((a, c) => c[0] - a[0]);
    for (const [, u] of L) {
      if (over <= 0) break;
      const g = u.group;
      if (g && !left.has(g)) left.set(g, (g.units || []).filter((v) => v.alive && !v.gone).length);
      if (g && left.get(g) <= 4) continue;
      try { oskGo(rt, u); over--; if (g) left.set(g, left.get(g) - 1); } catch (e) { /* そのまま */ }
    }
  }
}
// K582 12/12 03:50 UTC クラウド b_osaka 持ち主 act bot 携帯（四本に一本 338秒で失敗）：②「柵を引き倒せ」の間、本人が東の口から出た真田の槍（hunt）を追って
//   丸の西の裏の空堀 (-22,-64)（柵の印から七十m 余り）へ回り込み、塀の鉄砲に撃たれ続けて柵へ戻らず、上限 240秒で負け（K780）。
//   真田の兵は柵から遠くへは追わない（徳川編 rescueTick の leash と同じ考え）→ ②の柵の小段で本人が破る柵から四十五m より離れて丸の際（中心から五十m 内）に入ったら、
//   その槍の組を東の口へ引かせ、本人の狙いも解く（敵の数と強さは同じ・柵の前へ戻れば次の段の敵はそのまま）。?osleash2=0 で前
const LEASH2 = !/[?&]osleash2=0/.test(globalThis.location?.search || '');
function leash2(rt) {
  const F = rt.flags, me = rt.player && rt.player.u, T = F.breakT;
  // 12/12 16:45 UTC クラウド b_osaka 持ち主（act bot 携帯 1620 の三本に一本・233秒で K780 の負け）：柵を倒した後の「倒した柵の前で踏みとどまれ」（守る段・十秒）でも
  //   本人が東の口の槍を追って丸の西の裏 (-34,-74)（印 (10,12) から九十m）へ回り、百六十八秒戻らず負け → 倒した後の守る段も、印から同じく引かせる。?osleash2h=0 で前
  const cur = F.dp && F.dp.cur;
  const holdAt = !F.breaking && cur && cur.s && cur.s.kind === 'hold' && cur.at && !/[?&]osleash2h=0/.test(globalThis.location?.search || '') ? cur.at : null;
  if (!LEASH2 || F.step !== 2 || F.ending || !me || !me.alive || !holdAt && (!F.breaking || !T || !T.seg)) return;
  if ((F._lsh2T || 0) > rt.t) return;
  F._lsh2T = rt.t + 1;
  const tx = holdAt ? holdAt.x : (T.seg[0] + T.seg[2]) / 2, tz = holdAt ? holdAt.z : (T.seg[1] + T.seg[3]) / 2;
  // 12/12 23:50 UTC 同じ持ち主（act bot 携帯 2325）：本人は柵の外の裏 (40,-71)（中心から五十一m）で槍と斬り合い、五十m の輪の外で引かせが掛からなかった → 六十m（柵の十四m 外まで）。?osleash2r=0 で前
  const lr = /[?&]osleash2r=0/.test(globalThis.location?.search || '') ? 50 : 60;
  if (Math.hypot(me.pos.x - tx, me.pos.z - tz) < 45 || Math.hypot(me.pos.x, me.pos.z + 40) > lr) return;
  for (const g of rt.army.groups || []) {
    if (g.team === me.team || g._lsh2 || !g.count || g.name !== '東の口の真田の兵') continue;
    g._lsh2 = true; g.home = true; g.hunt = false; g.focus = null; g.assault = null; g.fixed = false; g.aggro = 0; g.noRout = false; g.keepMoveOrder = true;
    const c = g.center();
    g.order = 'move'; g.dest = { x: 36, z: -15 }; g.anchor = { x: c.x, z: c.z };
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; u.noTarget = true; if (me.target === u) me.target = null; }
  }
}
// 12/24 05:55 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 0539 の一本が 443秒に「持ち場の務めを果たせず」で負け）：④の終わりに命の減った本人が
//   丸の北西の裏 (-71,-97)〜(-86,-99)（柵の四十〜五十m 外）へ退くと、④で西の口から打って出た槍（s4Sally・本人へ focus）がそこまで追い、命百→三十。
//   ⑤の入りの chargeToPlayer もその槍を百m 先の本人へ駆けさせ、本人は⑤の持ち場（柵の前 (0,6)）へ戻れず刻限で負けた。
//   丸から打って出た槍は柵の際の詰まりを突く物で、丸から遠くへは追わない（leash2 と同じ考え）→ ④⑤で本人が柵の三十m より外かつ段の印の五十m より遠い間は、
//   その槍を柵の外の際（組の今の向きの弧の九m 外）へ引かせて狙いを解き、本人が柵の二十二m 内か印の四十五m 内へ戻れば本人へ掛からせ直す（数・強さは同じ・?osleash45=0 で前）
const LEASH45 = !/[?&]osleash45=0/.test(globalThis.location?.search || '');
function leash45(rt) {
  const F = rt.flags, me = rt.player && rt.player.u, g = F.s4Sally;
  if (!LEASH45 || !g || !g.count || g.routed || (F._lsh45T || 0) > rt.t) return;
  F._lsh45T = rt.t + 1;
  const on = me && me.alive && (F.step === 4 || F.step === 5) && !F.ending;
  const at = F.dp && F.dp.cur && F.dp.cur.at;
  const pr = me ? arcR(me.pos.x, me.pos.z) : 0, pd = me && at ? Math.hypot(me.pos.x - at.x, me.pos.z - at.z) : 1e9;
  const far = on && pr > ARC_FR + 30 && pd > 50;
  if (far) {
    const c = g.center();
    if (!g._lsh45) {
      g._lsh45 = true; g._chArr = true; g.focus = null; g.hunt = false; g.fixed = false; g.noFrontline = false; g.noNudge = false; g.keepMoveOrder = true;
      const a = Math.atan2(c.x - ARC_C.x, c.z - ARC_C.z), rr = (ARC_FR + 9) * arcSq(a);
      g.order = 'move'; g.dest = { x: ARC_C.x + Math.sin(a) * rr, z: ARC_C.z + Math.cos(a) * rr }; g.anchor = { x: g.dest.x, z: g.dest.z };
      for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; u.noTarget = true; if (me && me.target === u) me.target = null; }
    } else if (g.order === 'move' && g.dest && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 6) {
      g.order = 'hold'; g.anchor = { x: g.dest.x, z: g.dest.z }; g.dest = null; g.keepMoveOrder = false;
    }
    return;
  }
  if (!g._lsh45 || on && pr > ARC_FR + 22 && pd > 45) return;
  g._lsh45 = false; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.seekRange = Math.max(g.seekRange || 0, 40);
  if (on) g.focus = me;
  for (const u of g.units) { u.noTarget = false; u.aiT = 0; }
}
// K582 12/12 16:30 UTC クラウド b_osaka 持ち主（15:08 の［未］act bot 1459：⑥「篠山の北の麓へ味方を退かせろ」で本人が丸の東の口の外 (44,-12)〜(50,-38) を
//   二十秒ごとに回り、491→656秒の百六十五秒で刻限切れ・負け）：柵の際へ帰る真田の槍（東の口の帰り先の辺り）に本人の狙いが引かれ、麓へ向かっては柵へ戻った。
//   b_osaka の六十秒の締め（minEl）も、本人が麓に着いていない（K780 depthDid）ので共通の判定に取り消されていた。
//   → ⑥の退く段（行き先に未着）で本人が柵の外に居る間、柵の際（柵から八m 内）にいて本人の三十m 内の真田の槍・刀の組は丸の内へ引かせ、本人の狙いから外す
//   （leash2 と同じ形。敵の数・強さは同じ。退く段が済めば狙いを戻す）。?osleash6=0 で前
const LEASH6 = !/[?&]osleash6=0/.test(globalThis.location?.search || '');
function leash6(rt) {
  const F = rt.flags, me = rt.player && rt.player.u, cur = F.dp && F.dp.cur;
  if (!LEASH6 || (F._lsh6T || 0) > rt.t) return;
  F._lsh6T = rt.t + 0.5;
  const on = !F.ending && F.step === 6 && me && me.alive && cur && !cur.arr && cur.s && cur.s.kind === 'move' &&
    rOfM(me.pos.x, me.pos.z) > FENCE_M - 1;
  if (!on) {
    if (F._lsh6U) { for (const u of F._lsh6U) u.noTarget = false; F._lsh6U = null; }
    return;
  }
  for (const g of rt.army.groups || []) {
    if (g.team === me.team || g._lsh6 || !g.count || g.routed || g.name === '取って返す新手') continue;
    const us = (g.units || []).filter((u) => u.alive && !u.gone && !u.isStruct);
    if (!us.length || us.filter((u) => u.type === 'gun' || u.type === 'bow').length * 2 >= us.length) continue;
    const c = g.center();
    if (rOfM(c.x, c.z) > FENCE_M + 8 || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 30) continue;
    g._lsh6 = true; g.home = true; g.hunt = false; g.focus = null; g.assault = null; g.fixed = false; g.aggro = 0; g.noRout = false; g.keepMoveOrder = true;
    g.order = 'move'; g.dest = polarM(angM(c.x, c.z), FENCE_M - 12); g.anchor = { x: c.x, z: c.z };
    F._lsh6U = F._lsh6U || [];
    for (const u of us) { u.takeNonPlayer = null; u.target = null; u.moveTo = null; u.aiT = 0; u.noTarget = true; F._lsh6U.push(u); if (me.target === u) me.target = null; }
  }
}
// K780 12/12 04:40 UTC クラウド b_osaka 持ち主 act bot 携帯 POSLOG（0425・605秒）：共通の逆寄せ（533秒に始め）の新手は九十五m 先の見えない所に立ち、
//   本人の二十二m 内へ着くまで四十五秒、行き先のピンが一つも無く、本人は竹束の陣の裏 (19,166) で立ったまま（速0）。⑦の退きの息継ぎの旗（dpBack）が
//   逆寄せの間も残り（戦の update が止まるので消えない）、bot は構えず二十人に囲まれて命百→二十で退いた（討0）。
//   → 逆寄せの始めに、取って返す新手の塊へ行き先のピンを付け（塊が尽きれば消える・字は足さない）、⑦の退きの旗を下ろす（敵の数・強さは同じ。?osk780pin=0 で前）
const OSK780PIN = !/[?&]osk780pin=0/.test(globalThis.location?.search || '');
const OSK780EDGE = !/[?&]osk780edge=0/.test(globalThis.location?.search || '');
const k780Start0 = sanadamaru.k780Start;
sanadamaru.k780Start = function (rt) {
  k780Start0?.call(this, rt);
  if (!OSK780PIN) return;
  rt.flags.dpBack = false;
  const waveC = () => {
    let best = null, bd = 1e9;
    const me = rt.player?.u;
    for (const g of rt.army?.groups || []) {
      if (g.name !== '取って返す新手' || !g.count || g.routed) continue;
      const c = g.center(), d = me ? Math.hypot(c.x - me.pos.x, c.z - me.pos.z) : 0;
      if (d < bd) { bd = d; best = c; }
    }
    if (!best || bd <= 8) return null;
    // 12/12 21:00 UTC 同じ持ち主（19:55 の［未］・act bot 1928/1942/2009：印が波の真ん中に付き、本人は二十五人の塊の芯へ歩いて五歩内に四人を越え、退くだけで討0）：
    //   印は波の端＝本人に一番近い波の兵（味方と斬り合う兵を先に）へ付ける（敵の数・強さは同じ・?osk780edge=0 で前）
    if (OSK780EDGE && me) {
      let e = null, ed = 1e9;
      for (const g of rt.army?.groups || []) {
        if (g.name !== '取って返す新手' || !g.count || g.routed) continue;
        for (const u of g.units) {
          if (!u.alive || u.fleeing || u.gone) continue;
          const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) - (u.target && u.target !== me && u.target.team === me.team ? 6 : 0);
          if (d < ed) { ed = d; e = u; }
        }
      }
      if (e) return { x: e.pos.x, z: e.pos.z };
    }
    return { x: best.x, z: best.z };
  };
  rt.marker('osk780', waveC, '取って返す新手', { h: 3 });
};
// 12/12 07:58 UTC クラウド b_osaka 持ち主（act bot --mobile 0747 495秒 ★「富田の組の足軽が竹束の陣 (-14,152) で行き先の十六m 手前で二十秒・態[軽外・遠止箱]」）：
//   逆寄せの間は戦の update が止まり（k780_jikan の frozen）、遠い兵を箱から出す osFarBoxWay も回らない。波の間に回る k780WaveTick から同じ物を回す（二秒おき・数・強さ・行き先は同じ）。?osk780box=0 で前
const OSK780BOX = !/[?&]osk780box=0/.test(globalThis.location?.search || '');
const k780WaveTick0 = sanadamaru.k780WaveTick;
// K780 12/12 14:40 UTC クラウド b_osaka 持ち主（04:55 の残り［未］「逆寄せの一波二十五人が本人一人へ一度に寄り、命百→二十を十秒で削る」・bot の感想「斬り合う相手が少ない」）：
//   竹束の陣へ退いた前田の組は戦の update が止まって move・hold のまま立ち、波は本人一人に当たっていた（史実も竹束の陣の前田勢は追い討ちを受け止めた）。
//   波が本人の四十m 内へ来たら、本人の四十五m 内の前田の組（三人より多い・崩れていない・二組まで）を波の塊へ寄せて斬り合わせ、波を割る。
//   敵の数・強さ・出所は同じ。逆寄せが済めば元の下知へ戻す。?osk780ally=0 で前
const OSK780ALLY = !/[?&]osk780ally=0/.test(globalThis.location?.search || '');
// 12/12 20:10 UTC 同じ持ち主（act bot 1928・1942 の五本：本人は竹束の陣の三十m 前で波に当たり、四十五m 内の前田の組が足りず一人で囲まれて命二割で「退」・波からの討0）：
//   波へ寄せる味方の組を本人の七十五m 内・三組までに広げる（敵の数・強さは同じ・?osk780wide=0 で前）
const OSK780WIDE = !/[?&]osk780wide=0/.test(globalThis.location?.search || '');
const OSK780A30 = /[?&]osk780a30=1/.test(globalThis.location?.search || '');
const OSK780BACK = !/[?&]osk780back=0/.test(globalThis.location?.search || '');
const OSK780REM = !/[?&]osk780rem=0(&|$)/.test(globalThis.location?.search || '');
const OSK1227RW = !/[?&]osk1227rw=0(&|$)/.test(globalThis.location?.search || '');
const OSK1227RS = !/[?&]osk1227rs=0(&|$)/.test(globalThis.location?.search || '');
const oskWall = (rt, u, e) => { try { return !!rt.army?.wallBetween?.(u.pos, -1, e.pos); } catch (er) { return false; } };
function osk780Ally(rt, W) {
  const me = rt.player?.u; if (!me || !W?.g?.count || W.g.routed) return;
  const now = rt.t; if ((W._allyT ?? -9) > now - 2) return; W._allyT = now;
  const c = W.g.center();
  // 12/19 22:55 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 2226 の一本：一波目の十一人のうち十人が、寄せる先を移された前田の組の前 (21,20) の柵の際に
  //   七十五秒留まり、本人 (6,99) は七十〜百m 離れて一人とだけ斬り合った。波の真ん中が本人の四十m より遠いと、寄せる先は移した組の所のまま戻らない）
  //   → 波の真ん中が本人の四十m より遠く、寄せる先も本人の四十m より遠い時は、寄せる先を本人の所へ戻す（数・強さは同じ・?osk780back=0 で前）
  if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 40) {
    const a = W.g.anchor;
    if (OSK780BACK && !W.g.focus && a && Math.hypot(a.x - me.pos.x, a.z - me.pos.z) > 40) W.g.anchor = { x: me.pos.x, z: me.pos.z };
    return;
  }
  const tm = me.team, L = (W._ally || (W._ally = []));
  const cand = [];
  for (const g of rt.army?.groups || []) {
    if (g.team !== tm || g.isPlayerSquad || g.routed || g.civ || (g.count || 0) <= 3 || L.some((e) => e.g === g)) continue;
    const q = g.center(), d = Math.hypot(q.x - me.pos.x, q.z - me.pos.z);
    if (d < (OSK780WIDE ? 75 : 45)) cand.push({ g, d });
  }
  cand.sort((a, b) => a.d - b.d);
  // 12/26 20:15 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 1959-3：逆寄せの間「山崎長徳の組」の残り一〜二人が (12,41) で move・keep のまま
  //   百二十秒立ち、波の目の前で槍を合わせない〔敵を前に20秒止まった★の六回〕）：三人以下に減った残りの組も、本人の七十五m 内なら波へ寄せる
  //   （三組の枠の外・数・強さ・描く物は同じ。逆寄せが済めば元の下知へ戻すのも同じ）。?osk780rem=0 で前
  if (OSK780REM) for (const g of rt.army?.groups || []) {
    if (g.team !== tm || g.isPlayerSquad || g.routed || g.civ || !(g.count > 0) || g.count > 3 || L.some((e) => e.g === g)) continue;
    const q = g.center();
    if (Math.hypot(q.x - me.pos.x, q.z - me.pos.z) < 75) L.push({ g, rem: 1, o: { order: g.order, dest: g.dest, anchor: g.anchor, keepMoveOrder: g.keepMoveOrder, aggro: g.aggro, seekRange: g.seekRange, stay: g.stay, fixed: g.fixed, formation: g.formation } });
  }
  for (const { g } of cand) {
    if (L.filter((e) => !e.rem).length >= (OSK780WIDE ? 3 : 2)) break;
    L.push({ g, o: { order: g.order, dest: g.dest, anchor: g.anchor, keepMoveOrder: g.keepMoveOrder, aggro: g.aggro, seekRange: g.seekRange, stay: g.stay, fixed: g.fixed, formation: g.formation } });
  }
  // 12/12 21:00 UTC 同じ持ち主（19:55 の［未］）：波の寄せる先（anchor・本人の辺り）を、寄せた前田の組の中で波に一番近い組の真ん中へ移し、
  //   波の塊は前田の組の正面へ当たり、本人は横から当たれる形にする（本人が五秒止まれば共通の focus で本人へ寄るのは同じ・?osk780edge=0 で前）
  if (OSK780EDGE && !W.g.focus) {
    let a = null, ad = 1e9;
    for (const { g, rem } of L) {
      if (rem || !g.count || g.routed) continue;
      const q = g.center(), d = Math.hypot(q.x - c.x, q.z - c.z);
      // 12/12 23:05 UTC 同じ持ち主：寄せる先を本人の三十m 内の組だけにする試し（?osk780a30=1）は、波が本人に張り付いて命二割の「退」が早まり、
      //   戦が 553〜582秒に縮んだ（前の三本は 607〜826秒）ので既定では切る
      if (OSK780A30 && Math.hypot(q.x - me.pos.x, q.z - me.pos.z) > 30) continue;
      if (d < ad) { ad = d; a = q; }
    }
    if (a) W.g.anchor = { x: a.x, z: a.z };
    else if (OSK780A30) W.g.anchor = { x: me.pos.x, z: me.pos.z };
  }
  for (const { g, rem } of L) {
    if (!g.count || g.routed) continue;
    // 12/27 00:30 UTC クラウド b_osaka 持ち主（00:14 の回・act bot --mobile 描かず 0025 の 683・703秒『敵を前に20秒止まった』＝本多政重の二の手の残り三人が (19,17) で
    //   attack〔型=敵が遠く歩けず〕・709・739秒 山崎長徳の組の残り一人が (1,40) で attack〔型=着いて待つ〕）：根＝残りの組（rem）は二秒ごとに attack へ戻され、
    //   名指しの波の者は丸の柵・塀の向こうで刃が届かず、oskStuckFew が竹束の陣へ退かせても次の二秒で attack に戻されて取り合っていた。
    //   → 残りの組は、柵・塀を隔てない波の者だけを名指しし、そういう者が四十五m 内に十秒居なければ波へ寄せるのを止めて竹束の陣へ歩いて退かせる
    //   （逆寄せが済めば元の下知へ戻すのは同じ・外さない・数・強さ・描く物は同じ）。?osk1227rw=0 で前
    if (rem && OSK1227RW) {
      if (g._oskRemOff) continue;
      let reach = false;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.dying) continue;
        if (u.target && u.target.alive && !oskWall(rt, u, u.target)) { reach = true; continue; }
        let b = null, bd = 45;
        for (const e of W.g.units) {
          if (!e.alive || e.fleeing || e.dying) continue;
          const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
          if (d < bd && !oskWall(rt, u, e)) { bd = d; b = e; }
        }
        if (b) { reach = true; if (!u.atk) { u.target = b; u.aiT = 0; } }
      }
      // 12/27 00:55 UTC 同じ持ち主（act bot 0044-2 の 744秒：山崎長徳の組の残り一人が (34,48) で attack〔型=敵が遠く歩けず〕。名指しの者との間に塀は無いが
      //   柵の杭・堀で道が無く、本人の三十m 内なので oskStuckFew も見ない）：刃を振らずに十四秒一・五m と動かない残りの組も届かない物と見る（?osk1227rs=0 で前）
      if (reach && OSK1227RS) {
        const gc = g.center(), q = g._oskRemQ;
        if (g.units.some((u) => u.alive && (u.atk || u.swing)) || !q || Math.hypot(gc.x - q.x, gc.z - q.z) > 1.5) g._oskRemQ = { x: gc.x, z: gc.z, t: now };
        else if (now - q.t >= 14) { reach = false; g._oskRemNo = now - 10; g._oskRemQ = null; }
      }
      if (reach) g._oskRemNo = 0;
      else if (!g._oskRemNo) g._oskRemNo = now;
      else if (now - g._oskRemNo >= 10) {
        g._oskRemOff = true; g._oskRemNo = 0;
        const k = oskCamp(rt), a = Math.PI * (0.2 + Math.random() * 0.6), r = 24 + Math.random() * 12, d = { x: k.x + Math.cos(a) * r, z: k.z + Math.sin(a) * r };
        g.order = 'move'; g.dest = d; g.anchor = { x: d.x, z: d.z }; g.focus = null; g.stay = false; g.keepMoveOrder = true; g._oskSt = true;
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; u.target = null; }
        continue;
      }
    } else
    // 残りの組（rem）は寄せる先に着いても波の者が二十五m の外だと立ち止まる（2009-3 の一本）：狙いの無い者へ四十五m 内で一番近い波の者を名指しする
    if (rem) for (const u of g.units) {
      if (!u.alive || u.target || u.atk || u.fleeing || u.dying) continue;
      let b = null, bd = 45;
      for (const e of W.g.units) { if (!e.alive || e.fleeing || e.dying) continue; const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (d < bd) { bd = d; b = e; } }
      if (b) { u.target = b; u.aiT = 0; }
    }
    g.order = 'attack'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g.stay = false; g.fixed = false; g.aggro = 25; g.seekRange = 40;
    if (!g._osk780a) { g._osk780a = true; for (const u of g.units) { u.moveTo = null; u.aiT = 0; } }
  }
}
function osk780AllyBack(rt) {
  for (const g of rt.army?.groups || []) {
    if (!g._osk780a) continue;
    g._osk780a = false; g._oskRemOff = false; g._oskRemNo = 0; g._oskRemQ = null;
    const o = g._osk780o; g._osk780o = null; if (o) Object.assign(g, o);
    // 12/27 01:00 UTC クラウド b_osaka 持ち主（act bot 0052 の 744・774秒：山崎長徳の組の残り一人が (-2,83) で move・keep・行き先無し）：
    //   元へ戻した下知が行き先の無い move なら、その場の控え（hold）にする（数・強さは同じ・?osk1227nd=0 で前）
    if (OSK1227ND && g.order === 'move' && !g.dest && g.count) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; }
  }
}
// 12/12 15:00 UTC クラウド b_osaka 持ち主（act bot 1442・1452 の★「行き先があるのに20秒動かない兵」）：逆寄せの間、竹束の陣の裏で
//   「前田の後の手」「井伊直孝の赤備え」が行き先の十一〜十八m 手前で move・遠止箱のまま二十秒。道（solidGap）が見つからない回。
//   逆寄せの間、行き先の二十二m 内で遠止箱の兵が半ばを越えて八秒続いた組は、着いた事にしてその場で構えさせる（数・強さは同じ・?osk780arr=0 で前）
const OSK780ARR = !/[?&]osk780arr=0/.test(globalThis.location?.search || '');
function osk780Arrive(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me || (F._osk780ArrT || 0) > rt.t) return;
  F._osk780ArrT = rt.t + 2;
  for (const g of rt.army?.groups || []) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || g.civ || g.order !== 'move' || !g.dest || !g.count) continue;
    const c = g.center();
    // 12/12 16:52 UTC 同じ持ち主（act bot 1642 の★「富田の組の足軽二人が (-14,152) で行き先 (-17,168) の十六m 手前・遠止箱で二十秒」）：組の残りは着いていて
    //   箱の兵が半ばに届かず、この見極めを抜けていた → 行き先の二十二m 内で箱に止まる兵が二人以上（組の真ん中が行き先の四十m 内）か、一人でも組の真ん中が二十二m 内なら同じく着いた事に（1648 の★「井伊直孝の赤備えの侍一人が十一m 手前」）。?osk780arr2=0 で前
    const loose = !/[?&]osk780arr2=0/.test(globalThis.location?.search || '');
    if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > (loose ? 40 : 22)) { g._osk780Box = 0; continue; }
    let n = 0, b = 0, bn = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone) continue;
      n++;
      if (u._farWhy === '箱') { b++; if (Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 22) bn++; }
    }
    const near = Math.hypot(c.x - g.dest.x, c.z - g.dest.z) <= 22;
    if (!n || !(near && b * 2 >= n || loose && (bn >= 2 || near && bn >= 1))) { g._osk780Box = 0; continue; }
    if (!g._osk780Box) { g._osk780Box = rt.t; continue; }
    if (rt.t - g._osk780Box < 8) continue;
    g._osk780Box = 0;
    g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
// K780 12/12 19:20 UTC クラウド b_osaka 持ち主（act bot --mobile 四本 1903＝四本とも達成でも★「斬り合う相手が少なくて退屈」三本・十二分で2〜7人）：
//   逆寄せ（取って返す新手）の間、本人の七m 内で本人を狙う波の兵が三〜五人いて命百→二十六を二十秒で削られ、bot も人も退き続けて波からの討ち取り0（1903-4 の 652〜748秒）。
//   命六割半を切ったら、本人を狙う波の兵は近い二人（三割半を切れば一人）だけ残し、ほかは八m 内の味方へ向け直す（味方が居なければ一息・一人四秒に一度まで）。
//   木津川口（b_k08_osaka_kizu.js の thinMob）と同じ割り方。敵の数・強さ・出所は同じ。?osk780thin=0 で前
const OSK780THIN = !/[?&]osk780thin=0/.test(globalThis.location?.search || '');
const OSK780FC = !/[?&]osk780fc=0/.test(globalThis.location?.search || '');
const OSK780THIN2 = !/[?&]osk780thin2=0/.test(globalThis.location?.search || '');
const OSK780MATE = !/[?&]osk780mate=0/.test(globalThis.location?.search || '');
const OSK780WR = !/[?&]osk780wr=0(&|$)/.test(globalThis.location?.search || '');
function osk780Thin(rt, W) {
  const me = rt.player?.u, t = rt.t || 0;
  // 19:30 同じ持ち主（POSLOG_MS=1000 の二本 1924）：命九十七の時から波の八人が本人の七m 内で本人を狙い（on8）、十七秒で命四十四。割った兵も〇・三秒で本人へ狙い直していた
  //   → 波の間はいつも三人まで（六割半を切れば二人・三割半で一人）。割った兵は一秒半その相手を保つ（味方が居なければ二秒の間）。?osk780thin=0 で前
  if (!me || !me.alive || (W._thinT ?? -9) > t - 0.5) return;
  W._thinT = t;
  const on = [];
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut || o.perch || o.name) continue;
    const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
    if (d < 7) on.push([d, o]);
  }
  // 12/12 21:15 UTC 同じ持ち主（POSLOG_MS=1000 2101 の三本：本人が構えて止まると共通の K511（五秒止まれば波の focus を本人へ）が波の二十五人を本人一人へ向け、
  //   七m 内で本人を狙う兵が十二人・割りを毎コマ上書きした）→ 本人がもう波の兵と斬り合っている間（七m 内に本人を狙う兵が居る）は、その focus を本人へ付けない。
  //   本人が離れて立ち尽くす時の寄せ（K511 の元の訳）はそのまま。?osk780fc=0 で前
  if (OSK780FC && on.length) {
    W._eng = t;
    const g = W.g;
    if (!g._oskFc) {
      g._oskFc = true; let fc = g.focus;
      Object.defineProperty(g, 'focus', { configurable: true, get() { return fc === me && rt.t - (W._eng ?? -9) < 2 ? null : fc; }, set(v) { fc = v; } });
    }
  }
  const keep = me.hp < me.maxHp * 0.35 ? 1 : me.hp < me.maxHp * 0.65 ? 2 : 3;
  if (on.length <= keep) return;
  on.sort((a, b) => a[0] - b[0]);
  for (const [, o] of on.slice(keep)) {
    // 12/12 21:10 UTC 同じ持ち主（POSLOG_MS=1000 2056：波の間 本人を狙う七m 内の兵が八人・五歩内に十人。割った兵は一秒半で本人へ戻り、三秒はもう割らないので
    //   割りが効かず、bot は打ち込みの切れ目が無く構えたまま一太刀も振れなかった）→ 割った兵が三秒の内に戻って来たら、また割る（味方の相手は付け直さない）。?osk780thin2=0 で前
    const re = t - (o._oskThinT ?? -99) < 3;
    if (re && !OSK780THIN2) continue;
    // 12/19 19:25 UTC 同じ持ち主（act bot 1801：本人のそばの取って返す新手二人が六秒何もしない★★・行無・aiT1）：
    //   八m 内に味方が居ないと target=null で立たせ、三秒の内に戻るとまた null にしていた＝割られた兵が本人の傍で突っ立つ。
    //   → 割る兵は二十五m 内の一番近い味方へ向ける（戻って来た兵も同じ）。二十五m 内にも居ない時だけ一息。?osk780mate=0 で前
    if (re && !OSK780MATE) { o.atk = null; o.target = null; o.aiT = Math.max(o.aiT || 0, 1); continue; }
    if (!re) o._oskThinT = t;
    let mate = null, md = OSK780MATE ? 25 : 8;
    for (const a of rt.army.units) {
      if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
      const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
      if (d < md) { md = d; mate = a; }
    }
    o.atk = null;
    // 12/24 18:10 UTC クラウド b_osaka 持ち主（act bot 1747・1802 の 557・659秒 ★★『すぐそばの敵が六秒なにもしない』取って返す新手・行無・aiT1）：
    //   二十五m 内に味方が居ないと target=null で本人の傍に立たせ、半秒後に osk780nb が本人へ向け直し、また割る、を繰り返していた。
    //   → 割った兵は本人から五m半の外へ一歩退いて順を待たせる（player_pressure の『前の後ろで順を待つ』と同じ・数と強さは同じ・?osk780wr=0 で前）
    if (!mate) {
      o.target = null; o.aiT = Math.max(o.aiT || 0, re ? 1 : 2);
      if (OSK780WR) { const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, dd = Math.hypot(dx, dz) || 1; o.moveTo = { x: me.pos.x + dx / dd * 5.5, y: o.pos.y, z: me.pos.z + dz / dd * 5.5 }; o._oskWrT = t; }
      continue;
    }
    o.target = mate; o.aiT = 1.5;
    if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
  }
}
// 12/12 23:10 UTC クラウド b_osaka 持ち主 act bot --mobile（2301 の三本に一本・637秒）：逆寄せの間（戦の update が止まる）、本人の百七十m 先の丸の柵の前 (0,-5) で
//   前田の新手（十二人・attack・行き先無・思考の間引き十一人）が一点に重なって止まり、共通の散らしの十二秒後にまた重なった（敵が近くに居ないのに attack のまま anchor の一点へ寄る）。
//   → 波の間、本人の九十m より遠く、二十五m 内に敵の居ない attack の味方の組は、その場の hold（並びで立つ）にする（数・強さは同じ・?osk780far=0 で前）
const OSK780FAR = !/[?&]osk780far=0/.test(globalThis.location?.search || '');
function osk780FarHold(rt, W) {
  const me = rt.player?.u; if (!me) return;
  const F = rt.flags; if ((F._oskFarT ?? -9) > rt.t - 3) return; F._oskFarT = rt.t;
  for (const g of rt.army?.groups || []) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || g.civ || g.order !== 'attack' || (g.count || 0) <= 3) continue;
    if ((W._ally || []).some((e) => e.g === g)) continue;
    const c = g.center();
    if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 90) continue;
    if (rt.army.units.some((o) => o.alive && o.team !== me.team && !o.isStruct && !o.fleeing && Math.abs(o.pos.x - c.x) < 25 && Math.abs(o.pos.z - c.z) < 25)) continue;
    g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.focus = null;
  }
}
// 12/19 20:50 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 2038 の三本に一本：逆寄せの一波が二十五→六人に減り、残りは本人の八十m 先、
//   本人は二十三秒立ったまま次の波を待った（525:63m/8 → 540:80m/6/止23）。共通の次の波は「二人以下」か「本人が四分の一を討つ」までは来ない）：
//   → 波が三割より少なく減り、残りの真ん中が本人の四十五m より遠く、本人が四秒より長く止まっている時は、その残りを崩れさせて次の波を早く呼ぶ
//   （減った組は崩れる・数と強さは同じ。?osk780sp=0 で前）
const OSK780SP = !/[?&]osk780sp=0/.test(globalThis.location?.search || '');
function osk780Spent(rt, W) {
  const g = W.g, me = rt.player?.u;
  if (!g || g.routed || !me || !(g.count > 0) || g.count > Math.ceil((W.n || 25) * 0.3) || (rt.player.idleIn || 0) <= 4) return;
  const c = g.center();
  if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 45) return;
  g.routed = true; g.focus = null; g.noRout = false; g.order = 'flee';
  rt.army.routStep?.(g, 0);
}
// 12/25 05:40 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 0521：逆寄せの間 628〜729秒、山崎長徳の組の残り一人が丸の西の外 (-19,22) で
//   attack・狙い有りのまま百秒動かず（型=敵が遠く歩けず・狙う敵は丸の柵の内で届かない）。osk780FarHold は四人以上の組だけを見ていた）：
//   → 波の間、本人の六十m より遠い三人までの attack の味方の組が十秒一・五m と動かなければ、狙いを外して竹束の陣の輪へ退かせ、
//   着けばその場で丸の方へ向いて控える（撤収の形・数・強さは同じ・?osk1225st=0 で前）
const OSKST = !/[?&]osk1225st=0(&|$)/.test(globalThis.location?.search || '');
const OSKST30 = !/[?&]osk1226st30=0(&|$)/.test(globalThis.location?.search || '');
const OSKST20 = !/[?&]osk1226st20=0(&|$)/.test(globalThis.location?.search || '');
const OSKST5 = !/[?&]osk1226st5=0(&|$)/.test(globalThis.location?.search || '');
const OSK1227ND = !/[?&]osk1227nd=0(&|$)/.test(globalThis.location?.search || '');
const OSK1227SW = !/[?&]osk1227sw=0(&|$)/.test(globalThis.location?.search || '');
const OSK1227SA = !/[?&]osk1227sa=0(&|$)/.test(globalThis.location?.search || '');
function oskStuckFew(rt) {
  const me = rt.player?.u, F = rt.flags; if (!me) return;
  if ((F._oskStT ?? -9) > rt.t - 2) return; F._oskStT = rt.t;
  for (const g of rt.army?.groups || []) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || g.civ || !(g.count > 0)) continue;
    const c = g.center();
    if (g._oskSt) {
      if (g.order !== 'move' || !g.dest) { g._oskSt = null; continue; }
      // osk1227sa（12/27 02:50 UTC クラウド b_osaka 持ち主・act bot --mobile 描かず 0225 の 688〜769秒『敵を前に20秒止まった』五回＝退かせた山崎長徳の組の残り一人が
      //   竹束の陣 (22,143) で move・keep のまま〔型=着いて待つ／行き先無し〕。竹束の列で行き先の十二m 内へ入れず、着いた事にならなかった）：
      //   退く途中で八秒一・五m と動かなければ、その場で着いた事にして控えさせる（数・強さ・描く物は同じ・?osk1227sa=0 で前）
      let saStop = false;
      // osk1227sw（02:40 の回・0228 の二本の同じ型）は sa と一つにした：止まりの見張りは sa の八秒、控えに替わる時に寄った敵へ槍を合わせる（?osk1227sw=0 で前）
      if (OSK1227SA || OSK1227SW) { const q = g._oskSaQ; if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1.5) g._oskSaQ = { x: c.x, z: c.z, t: rt.t }; else if (rt.t - q.t >= 8) saStop = true; }
      if (saStop || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 12) {
        g._oskSaQ = null; if (OSK1227SW) g.aggro = Math.max(g.aggro || 0, 12);
        g._oskSt = null; g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.facing = Math.PI; g.keepMoveOrder = false; g.stay = true;
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      }
      continue;
    }
    // 12/26 22:00 UTC クラウド b_osaka 持ち主（21:14 の回・act bot --mobile 描かず 2148 の 799秒『敵を前に20秒止まった』＝山崎長徳の組の残り一人が (-20,30) で
    //   attack のまま二十秒〔型=敵が遠く歩けず〕。本人が六十m の内に居たのでここが見なかった）：十秒一・五m と動かず十m 内に敵の無い組は、本人の三十m より遠ければ退かせる
    //   （歩いて退くだけ・外さない・数・強さは同じ・?osk1226st30=0 で前）
    // 12/27 00:50 UTC クラウド b_osaka 持ち主（00:14 の回・act bot --mobile 描かず 0036 の 597〜668秒『敵を前に20秒止まった』三回＝山崎長徳の組の残り一人が
    //   (-57,82) で move・keep・行き先無し〔型=着いて待つ→行き先無し〕。行き先を消された move の組はここの attack の見張りに掛からなかった）：
    //   三人までの行き先の無い move の組も同じく十秒動かなければ竹束の陣へ歩いて退かせる（行き先を持たせ直すだけ・外さない・数・強さは同じ・?osk1227nd=0 で前）
    const ndMv = OSK1227ND && g.order === 'move' && !g.dest;
    if ((g.order !== 'attack' && !ndMv) || g.count > 3 || (!ndMv && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < (OSKST30 ? 30 : 60))) { g._oskStQ = null; continue; }
    const q = g._oskStQ;
    if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1.5) { g._oskStQ = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - q.t < 10) continue;
    // 斬り合っている組（刃を振る・十m 内に敵）はその場で戦わせる
    // 12/26 22:35 UTC クラウド b_osaka 持ち主（22:14 の回・act bot --mobile 描かず 2227 の 638秒・668秒『敵を前に20秒止まった』＝本多政重の二の手 (19,11)・
    //   山崎長徳の組 (6,2) の残り一人が attack のまま〔型=敵が遠く歩けず〕。十m 内の敵は丸の柵の内で刃が届かず、ここで「斬り合い中」と見て毎回見送っていた）：
    //   刃を振らずに十四秒一・五m と動かない組は、十m 内に敵が居ても退かせる（歩いて退くだけ・外さない・数・強さは同じ・?osk1226st20=0 で前）
    if (g.units.some((u) => u.alive && (u.atk || u.swing))) { g._oskStQ = null; continue; }
    if (rt.army.nearestEnemy?.({ pos: c, team: me.team }, 10, (o) => !o.fleeing && !o.isStruct) && (!OSKST20 || rt.t - q.t < 14)) continue;
    g._oskStQ = null; g._oskSt = true; g._oskSaQ = null;
    const k = oskCamp(rt), a = Math.PI * (0.2 + Math.random() * 0.6), r = 24 + Math.random() * 12, d = { x: k.x + Math.cos(a) * r, z: k.z + Math.sin(a) * r };
    g.order = 'move'; g.dest = d; g.anchor = { x: d.x, z: d.z }; g.focus = null; g.stay = false; g.keepMoveOrder = true;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; u.target = null; }
  }
}
// osk780hop（12/26 15:45 UTC クラウド b_osaka 持ち主・act bot --mobile 1522 の 589秒 ★「行き先があるのに20秒動かない兵」＝波へ寄せた前田の組の侍一人が
//   竹束の陣 (-14,152) で attack・行き先 (21,118)・態[軽外・遠止箱] のまま二十秒。osFarBoxWay の道探しでも竹束の列の裏から出られない回）：
//   逆寄せの間、考えを間引いた味方の兵が箱に塞がれて十二秒一m も進まず、画面の外で本人から三十五m より遠い時は、行き先の向きへ三〜九m 先の
//   歩ける所（箱の外・高さの差二m 内・画面に映らない所）へ一度置き直す（本能寺の k1225bx と同じ。数・強さ・行き先は同じ・映る兵は動かさない）。?osk780hop=0 で前
const OSK780HOP = !/[?&]osk780hop=0/.test(globalThis.location?.search || '');
// osk1227hs（12/27 14:40 UTC クラウド b_osaka 持ち主・act bot --mobile 描かず 1425 の 643秒『敵を前に20秒止まった』＝退かせた山崎長徳の組の残り一人が
//   丸の柵の際 (-18,35) で move・keep・行き先 (-2,157) のまま〔型=敵が遠く歩けず〕。行き先は有るが杭と竹束に塞がれ、本物の兵なので箱の置き直し（上）にも掛からなかった）：
//   三人までの move の組の兵も、画面の外・本人から三十五m より遠い所で十二秒一m も進まなければ、行き先の向きへ三〜九m 先の歩ける所（画面に映らない所）へ一度置き直す。
//   映る兵は動かさない・数・強さ・行き先は同じ。?osk1227hs=0 で前（紙 docs/specs/osk1227hs_1227.md）
const OSK1227HS = !/[?&]osk1227hs=0/.test(globalThis.location?.search || '');
const _oskHop = new WeakMap();
const oskInSolid = (rt, x, z, m) => (rt.army?.solids || []).some((w) => {
  if (x < w.x0 - m || x > w.x1 + m || z < w.z0 - m || z > w.z1 + m) return false;
  if (w.struct && (!w.struct.alive || w.struct.opened)) return false;
  if (w.k === 'r') { const dx = x - w.x, dz = z - w.z; return Math.abs(dx * w.c - dz * w.s) < w.hw + m && Math.abs(dx * w.s + dz * w.c) < w.hd + m; }
  if (w.k === 'c') return Math.hypot(x - w.x, z - w.z) < w.r + m;
  return false;
});
function osk780BoxHop(rt) {
  const F = rt.flags, me = rt.player?.u?.pos, W = rt.world;
  if (!OSK780HOP || !me || rt.t < (F._oskHopAt || 0)) return;
  F._oskHopAt = rt.t + 1;
  const tm = rt.player.u.team;
  for (const u of rt.army.units || []) {
    const g = u.group;
    if (!u.alive || u.gone || u.team !== tm || !g || g.isPlayerSquad || g.routed || g.civ || !/^(attack|move|path)$/.test(g.order) ||
      !((u.qualityAbstract && u._farWhy === '箱') || (OSK1227HS && g.order === 'move' && g.dest && g.count <= 3)) || u.offscreen !== true || u.atk) { _oskHop.delete(u); continue; }
    const hs = !(u.qualityAbstract && u._farWhy === '箱');
    const fw = hs ? g.dest : (u._farWant || g.anchor || g.dest);
    if (!fw || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 35) { _oskHop.delete(u); continue; }
    const K = _oskHop.get(u);
    if (!K || Math.hypot(u.pos.x - K.x, u.pos.z - K.z) > 1) { _oskHop.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
    if (rt.t - K.t < 12) continue;
    _oskHop.delete(u);
    const dx = fw.x - u.pos.x, dz = fw.z - u.pos.z, dd = Math.hypot(dx, dz) || 1, ux = dx / dd, uz = dz / dd;
    const h0 = W.heightAt?.(u.pos.x, u.pos.z) ?? 0;
    for (let k = 0; k < 21; k++) {
      const r = 3 + (k % 7), s = ((k / 7) | 0) === 1 ? 2.5 : ((k / 7) | 0) === 2 ? -2.5 : 0;
      if (r > dd) continue;
      const x = u.pos.x + ux * r - uz * s, z = u.pos.z + uz * r + ux * s;
      if (W.walkable?.(x, z) === false || oskInSolid(rt, x, z, 0.4) || Math.abs((W.heightAt?.(x, z) ?? h0) - h0) > 2 ||
        Math.hypot(x - me.x, z - me.z) < 30 || inViewSpot(rt, x, z, 4)) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; u._cpx = undefined; u._farWhy = null; u._osBoxAt = 0;
      break;
    }
  }
}
const OSK1227AR = !/[?&]osk1227ar=0/.test(globalThis.location?.search || '');
const OSK780TIDY = !/[?&]osk780tidy=0/.test(globalThis.location?.search || '');
sanadamaru.k780WaveTick = function (rt, W, dt) {
  if (OSK780HOP) osk780BoxHop(rt);
  if (OSKST) oskStuckFew(rt);
  if (OSK780SP) osk780Spent(rt, W);
  if (OSK780FAR) osk780FarHold(rt, W);
  if (OSK780THIN) osk780Thin(rt, W);
  if (OSK780BOX) osFarBoxWay(rt);
  if (OSK780ARR) osk780Arrive(rt);
  farArrive(rt);   // 12/19 07:25：逆寄せの間は update が止まるので、ここからも回す
  // 12/26 18:40 UTC クラウド b_osaka 持ち主（act bot 1742 の 739秒 ★★『真田大助の隊が一点に重なって止まる』）：丸の口へ戻る打って出の組の
  //   重なりの片付け（gateTidy・osk7In）は戦の update の中だけで回り、逆寄せの間（update が止まる）は効かなかった。波の間もここから二秒おきに回す
  //   （片付けの決まり・数・強さは同じ。?osk780tidy=0 で前）
  if (OSK780TIDY && rt.t - (rt.flags._osk780TidyT || -9) >= 2) { rt.flags._osk780TidyT = rt.t; gateTidy(rt); osk7In(rt); }
  if (OSK780ALLY) { osk780Ally(rt, W); for (const e of W._ally || []) if (!e.g._osk780o) e.g._osk780o = e.o; }
  return k780WaveTick0?.call(this, rt, W, dt);
};
// 12/12 22:55 UTC クラウド b_osaka 持ち主 act bot --mobile 三本（2232）：逆寄せの新手は共通の出所（spawn_sight.js k830WaveSpot）でカメラの裏の九十五m 先に出て、
//   本人の十五m 内へ着くまで五十〜六十秒歩き（五十m 内は歩き）、その間 本人は竹束の陣で立ったまま（★「斬り合う相手が少ない」三本に二本・12分で7人）。
//   → 新手の出所を本人の三十四〜四十八m・丸の側（北）を先に、画面に映らない・柵や塀に隔てられない所へ寄せる（兵の数・強さ・波の数は同じ・?osk780near=0 で前・見つからなければ共通の出所）
const OSK780NEAR = !/[?&]osk780near=0/.test(globalThis.location?.search || '');
// 12/19 22:45 UTC クラウド b_osaka 持ち主（21:20 の［未］・act bot --mobile 描かず 2217 の三本に一本：逆寄せの二波目が本人の三十m 先で三十秒動かず数も減らない）：
//   一秒ごとの跡で、上で選んだ出所（本人の三十四〜四十八m・柵の外・塀に隔てられない所）は共通の隠し（spawn_hide.js）に掛かり、新手二十五人は丸の南の真田の陣
//   (49,-167)＝本人の二百九十m 先へ移されて出所へ歩いた。道は丸の内を抜け、本人（bot は波の印を追って丸の東から裏 (36,-75) へ回る）とは柵を隔てて
//   丸の内 (36,-46) に留まり、塀越しで刃が届かなかった（二十五人のうち二十三人が本人との間に塀）。
//   → 信貴山と同じく、この戦が選んだ見えない出所にそのまま組ませる（k780_jikan.js の k780PlacePop・兵の数・強さ・波の数は同じ・?osk780pop=0 で前）
// 12/19 23:00 UTC 同じ持ち主（act bot --mobile 描かず 2240 の一本：一波目が本人 (9,131) の竹束の陣から九十八m 先に出て、共通の寄せ（近い敵へ）で
//   丸の前の前田の組へ南へ歩き、二十四人が遠止箱のまま本人から離れた）→ 波の真ん中が本人の六十m より遠い間は、波を本人へ寄せる
//   （k780_jikan.js の k780FocusMe・六十m 内へ来れば共通の寄せへ戻す・数・強さは同じ・?osk780fm=0 で前）
const OSK780FM = !/[?&]osk780fm=0/.test(globalThis.location?.search || '');
sanadamaru.k780FocusMe = function (rt, W) {
  if (!OSK780FM) return false;
  const me = rt.player?.u, c = W?.g?.count && W.g.center ? W.g.center() : null;
  return !!(me && c && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 60);
};
sanadamaru.k780PlacePop = OSK780NEAR && !/[?&]osk780pop=0/.test(globalThis.location?.search || '');
sanadamaru.k780WavePlace = function (rt, P) {
  if (!OSK780NEAR || !P) return null;
  const lim = 234;
  let best = null, bz = 1e9;
  for (const k of [48, 41, 34]) {
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false) continue;
      if (rOfM(q.x, q.z) < FENCE_M + 4) continue;   // 丸の柵の内からは湧かせない
      try { if (rt.army?.wallBetween?.(q, -1, P)) continue; } catch (e) { continue; }
      if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
      if (q.z < bz) { bz = q.z; best = q; }
    }
    if (best) return best;
  }
  return null;
};
// 12/12 23:00 UTC クラウド b_osaka 持ち主（21:15 の［未］の訳・act bot --mobile POSLOG 2232・2239 の三本に二本）：⑤⑥で塀の内の鉄砲に狙われると、
//   共通の遊び手の避け足（playbot.js の botCovering）が射手と直角の横へ三歩ずつ逃げ、丸を囲む鉄砲に対して毎回 丸の周りを回る向きになり、
//   柵の外を回って丸の東の裏 (52,-49)・西の裏 (-31,-75) へ入り、裏の塀の鉄砲に撃たれ続けて刻限切れ・負け。
//   → ③〜⑥で丸の柵の六十m 内に居る間は、北（丸の裏の側）へ一歩より寄る避け足を取らない（両側とも塞がれば避けずに斬り合い・任務へ。敵の数・撃つ所は同じ・?oskcover=0 で前）
const OSKCOVER = !/[?&]oskcover=0/.test(globalThis.location?.search || '');
const coverBlocked0 = sanadamaru.botCoverBlocked;
sanadamaru.botCoverBlocked = function (b, from, to) {
  const st = b.flags?.step;
  // 12/12 23:58 UTC 同じ持ち主（act bot 携帯 2325・2347 の六本の内三本）：②の正面の攻めでも同じ避け足で丸の東を回り、柵の印 (9,6) から七十m の東の裏 (38〜62,-44〜-73) へ入った（2325 の一本は負け）。
  //   下の北へ寄らない決まりを②に当てると柵へも寄れず四十m 手前で止まった（2353 の三本）→ ②は、今の段の行き先から一歩より遠ざかる避け足だけを取らない（?oskcover2=0 で前）
  if (OSKCOVER && st === 2 && !/[?&]oskcover2=0/.test(globalThis.location?.search || '')) {
    const cur = b.flags.dp && b.flags.dp.cur, g = cur && (cur.goal || cur.at);
    if (g && Math.hypot(to.x - g.x, to.z - g.z) > Math.hypot(from.x - g.x, from.z - g.z) + 1) return true;
  }
  // 12/23 03:50 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず POSLOG 二秒 0324 の二本）：③「西へ回り込め」の通り道の印 (-38,16) へ向かう間、
  //   同じ避け足が射手と直角の横＝東へ三歩ずつ逃げ、(14,32)→(32,32) と五秒で十八m 戻った（二本とも三十五秒の刻限まで通り道に着かず、印が弧の上 (3,12) へ移って正面へ戻ったように見えた）
  //   → ③の西へ回る小段（push）の間も、②と同じく今の行き先から一歩より遠ざかる避け足だけを取らない（?oskcover3=0 で前）
  if (OSKCOVER && st === 3 && !/[?&]oskcover3=0/.test(globalThis.location?.search || '')) {
    const cur = b.flags.dp && b.flags.dp.cur, g = cur && cur.s?.kind === 'push' && (cur._oskPin || cur.at);
    if (g && Math.hypot(to.x - g.x, to.z - g.z) > Math.hypot(from.x - g.x, from.z - g.z) + 1) return true;
  }
  if (OSKCOVER && st >= 3 && st <= 6 && to.z < from.z - 1 && rOfM(from.x, from.z) < FENCE_M + 60) return true;
  // 12/19 22:50 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 2240 の一本：⑦の逆寄せの間に同じ避け足で丸の東 (41,54)→(86,8)→(100,-50) へ回り、
  //   波も本人を追って東の裏へ散り、逆寄せの討は0・戦の討は4）→ ⑦の逆寄せの間も、丸の柵の六十m 内では北（丸の裏の側）へ寄る避け足を取らない（?oskcover7=0 で前）
  if (OSKCOVER && st === 7 && b._k780j?.wave && to.z < from.z - 1 && rOfM(from.x, from.z) < FENCE_M + 60 && !/[?&]oskcover7=0/.test(globalThis.location?.search || '')) return true;
  return coverBlocked0 ? coverBlocked0.call(this, b, from, to) : false;
};
// 逆寄せが済んで締め（和議）へ戻る時はピンを外し、波へ寄せた前田の組を元の下知へ戻す
const k780Resume0 = sanadamaru.k780Resume;
// 12/24 16:45 UTC クラウド b_osaka 持ち主（act bot 1313-2 の 737秒＝逆寄せの締めの後に★★『すぐそばの敵が六秒なにもしない』三回）：
//   締めの札（「新手も崩れた」）の後も、崩れていない新手の組が本人のそばに立ったまま残っていた。天王寺砦（k1224ew）と同じ型で、
//   締めの時にまだ崩れていない新手の組を皆崩して退かせる（台詞の通り・締めは前の通り rt.finish へ・数・強さは同じ・?osk780ew=0 で前）
const OSK780EW = !/[?&]osk780ew=0(&|$)/.test(globalThis.location?.search || '');
sanadamaru.k780Resume = function (rt) {
  rt.unmark('osk780'); if (OSK780ALLY) osk780AllyBack(rt);
  if (OSK780EW && rt.army?.groups) {
    const team = rt.player?.u?.team;
    for (const g of rt.army.groups) {
      if (!g || g.routed || g.name !== '取って返す新手' || g.team === team || !(g.count > 0)) continue;
      g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; g.stay = false; rt.army.routStep?.(g, 0);
    }
  }
  // 12/24 23:25 UTC クラウド b_osaka 持ち主（act bot 2317 の POSLOG：締めの札の時、本人は逆寄せの波を追って竹束の陣 (6,141) から百四十m 東の (131,70) に居て、
  //   残る味方二十一人は皆八十m より遠く、目の前の扇に一人も居なかった＝『終わりの札の時、見渡す野に味方が一人も見えない』）：
  //   逆寄せが済んだ時に本人が竹束の陣から四十五m より遠ければ、締め（和議）の前に竹束の陣のピンを立てて戻らせ、陣の二十m 内に着くか七十秒で締める
  //   （敵は足さない・数と強さは同じ・?osk1224home=0 で前）
  const F = rt.flags, P = rt.player?.u;
  if (OSKHOME && F.k11AwaitWave && P?.alive && !F.ending && F._oskHomeT == null) {
    const c = oskCamp(rt);
    if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) > 45) {
      if (OSK780ALLY) osk780AllyBack(rt);
      if (OSKRALLY) oskRally(rt, c, P);
      F._oskHomeT = rt.t;
      rt.marker('osk780', c, '竹束の陣', { h: 3 });
      rt.say('山崎長徳', '新手は崩れた。竹束の陣へ戻れ！　皆も退いておる', 3.4);
      return true;
    }
  }
  return k780Resume0 ? k780Resume0.call(this, rt) : false;
};
const OSKHOME = !/[?&]osk1224home=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 02:05 UTC クラウド b_osaka 持ち主（描く act bot 0154 の締めの写真：陣の奥百m に味方の組が四つ五つ、霞の中の小さな塊＝三万の撤収の厚みに遠い）：
//   本人を竹束の陣へ戻らせる時、陣から四十〜二百m に居る味方の組（本人の組・崩れた組・町人は除く）を六つまで陣の二十二〜四十m の輪へ退かせ、
//   締めの札の時に本人の周りへ撤収の兵が集まって見えるようにする（兵の数・強さ・敵は同じ・?osk1225rally=0 で前）
const OSKRALLY = !/[?&]osk1225rally=0(&|$)/.test(globalThis.location?.search || '');
function oskRally(rt, c, P) {
  const gs = [];
  for (const g of rt.army?.groups || []) {
    if (g.team !== P.team || g.isPlayerSquad || g.routed || g.civ || !g.count) continue;
    const q = g.center?.(); if (!q) continue;
    const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < 40 || d > 200) continue;
    gs.push([d, g]);
  }
  gs.sort((a, b) => a[0] - b[0]);
  gs.slice(0, 6).forEach(([, g], i) => {
    const a = Math.PI * (0.15 + 0.14 * i), r = 22 + (i % 3) * 9, d = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
    g.order = 'move'; g.dest = d; g.anchor = { x: d.x, z: d.z }; g.stay = false; g.focus = null;
  });
}
function oskCamp(rt) {
  for (const m of rt.markers || []) { const L = typeof m.label === 'function' ? m.label() : m.label; if (L === '竹束の陣' && m.id !== 'osk780') { const q = m.pos?.(); if (q) return { x: q.x, z: q.z }; } }
  return { x: 6, z: 141 };
}
function oskHomeTick(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (F._oskHomeT == null || F._oskHomeDone || F.ending) return;
  const c = F._oskHomeC || (F._oskHomeC = oskCamp(rt));
  if (P?.alive && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) > 20 && rt.t - F._oskHomeT < 70) return;
  F._oskHomeDone = true; rt.unmark('osk780');
  if (!F.k11AwaitWave) return;
  F.k11AwaitWave = false; rt.def.winEnd.call(rt.def, rt);
}
// 12/19 13:40 UTC クラウド b_osaka 持ち主（天王寺の関所 ✕ 点45：①篠山の段 六十五秒の斬り合う兵の中央値0）：描かずの跡（五秒ごとの組の写し）で、
//   篠山の殿（十七人）は出てから五十秒 move のまま本人の二十五〜五十m 先を行き来し、先手の山崎・本多の組（寄る間合い八歩）も hold のまま十〜四十m 後ろで、
//   斬り合いは五秒に一度 0〜4。史実も前田の先手が篠山へ攻め上り、殿が退きを守って槍を合わせた（docs/sanadamaru_spec_1109.md）→
//   ①で殿が出ている間、二秒ごとに殿を一番近い山崎・本多の兵へ向け、二組の持ち場も殿の真ん中へ寄せて槍を合わせる（本人を狙う殿の兵は三・五m 内なら先に本人へ応戦する共通の決まりのまま・数・強さは同じ）。?osk1r=0 で前
const OSK1R = !/[?&]osk1r=0/.test(globalThis.location?.search || '');
function osk1Rear(rt) {
  const F = rt.flags;
  if (F.step !== 1 || F.ending || rt.t - (F._osk1T || 0) < 2) return;
  F._osk1T = rt.t;
  const pu = rt.player && rt.player.u;
  const tg = (rt.army.groups || []).find((g) => g.team === 1 && g.name === '篠山の真田の殿' && g.count > 0 && !g.routed);
  if (!tg || !pu || !pu.alive) return;
  const tc = tg.center();
  if (Math.hypot(tc.x - pu.pos.x, tc.z - pu.pos.z) > 70) return;
  const mine = [F.yam, F.second].filter((g) => g && g.count > 0 && !g.routed);
  let fo = null, bd = 60;
  for (const g of mine) for (const v of g.units) {
    if (!v.alive || v.gone) continue;
    const d = Math.hypot(v.pos.x - tc.x, v.pos.z - tc.z);
    if (d < bd) { bd = d; fo = v; }
  }
  if (!fo) return;
  tg.order = 'attack'; tg.focus = fo; tg.anchor = { x: fo.pos.x, z: fo.pos.z }; tg.dest = tg.anchor; tg.keepMoveOrder = false;
  for (const g of mine) { g.aggro = 24; g.order = 'attack'; g.dest = { x: tc.x, z: tc.z }; g.anchor = { x: tc.x, z: tc.z }; g.focus = null; }
}
// 12/27 23:50 UTC クラウド b_osaka 持ち主（台帳 22:47 の行の【未】：せっかちの遊び手で①『篠山を取り返しに来た真田の槍を討て』が九十秒余り「任務札が変わらず敵もいない」）：
//   POSLOG（せっかち 2330）で、槍の組は湧いて端からの歩き（spawn_hide）を終えると要（anchor）が (50,43) に残り、狙い（focus）は本人なのに
//   組の真ん中が本人の四十六m→五十八m と離れて十五秒余り歩いた（本人の三十m 内に敵0＝せっかちの「待たされた」の口）。
//   ①の槍が生きている間、端からの歩きが済んだら一秒ごとに要と行き先を本人の所へ寄せる（osk1Rear と同じ口・数・強さ・湧く所・描く物は同じ）。?osk1227sp=0 で前
const OSK1227SP = !/[?&]osk1227sp=0/.test(globalThis.location?.search || '');
function osk1Spear(rt) {
  const F = rt.flags, H = F.k1497s1;
  if (!OSK1227SP || F.step !== 1 || F.ending || !H || H.over || !H.g || rt.t - (F._osk1spT || 0) < 1) return;
  F._osk1spT = rt.t;
  const g = H.g, P = rt.player && rt.player.u;
  if (!P || !P.alive || !g.count || g.routed || g._hideWalk) return;
  const c = g.center();
  if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 8) return;
  g.order = 'attack'; g.focus = P; g.anchor = { x: P.pos.x, z: P.pos.z }; g.dest = g.anchor; g.keepMoveOrder = false;
}
// osk1228tn（12/28 08:45 UTC クラウド b_osaka 持ち主・台帳 23:52 の行の【未】『①の打ち切りの後に残る真田の槍の印』）：
//   せっかち 描かず speed4 で①の取り返しの槍を打ち切らせて見た（POSLOG）＝槍の段（k1497s1）は済を返し続けるのに、共通の K1489 の歩きの段の決め
//   （途中の伏兵＝篠山の真田の殿を本人が二人討つまで・着いて百五十秒まで）が四十秒余り段を閉じず、印は倒れた槍の最後の所に残った（本人の行く先が無い）。
//   ①の槍が済んだ（本人が二人討った）時はその場で段を閉じる。打ち切りの時は印を生きている殿の組へ移し（本人が討ちに行く所を示す）、殿が尽きていれば閉じる。
//   数・強さ・湧く所・討ちの決めは同じ。?osk1228tn=0 で前
const OSK1228TN = !/[?&]osk1228tn=0/.test(globalThis.location?.search || '');
function osk1After(rt) {
  const F = rt.flags, H = F.k1497s1, C = F.dp?.cur;
  if (!OSK1228TN || F.step !== 1 || F.ending || !H || !H.over || !C || !C.arr || C.s?.kind !== 'move' || rt.t - (F._osk1aT || 0) < 1) return;
  F._osk1aT = rt.t;
  const live = (C.groups || []).filter((g) => g && g.count > 0 && !g.routed && g.units.some((u) => u.alive && !u.gone && !u.fleeing));
  if (H.done || !live.length) { if (!C.s._osk1tn) { C.s._osk1tn = true; const d0 = C.s.didMission; C.s.didMission = (r2, c2) => (c2 === C) || !!d0?.(r2, c2); } return; }
  const P = rt.player && rt.player.u;
  let best = null, bd = 1e9;
  for (const g of live) { const c = g.center(); const d = P ? Math.hypot(c.x - P.pos.x, c.z - P.pos.z) : 0; if (d < bd) { bd = d; best = c; } }
  if (best) rt.marker('dp', { x: best.x, z: best.z }, '真田の殿', { h: 3 });
}
// 12/23 14:40 UTC クラウド b_osaka 持ち主（台帳 12523・12532 の未：④「柵前で前線を整理せよ」の四十〜五十秒が斬0）：④の入りに立つ後の手三組（十四人×三）は
//   共通の決まり（途中の備は戦場の端の群れから歩く・spawn_hide.js・kaito 12/14）で丸の南百m 余りから出て、本人は印を追って百m 南へ歩き敵の七十m 外で四十秒。
//   端から歩く決まりは守り、後の手を③の入りの八秒後に先に立てて竹束の陣の後ろ（柵の三十m 余り南）まで歩かせて控えさせ、④で柵前へ突っ込ませる
//   （数・並び・強さは同じ・立つ刻だけ早める・携帯は立てる分だけ遠い名無しの味方を外す）。?osk4pre=0 で前
const OSK4PRE = !/[?&]osk4pre=0/.test(globalThis.location?.search || '');
const JAM_NAMES = ['前田の後の手', '本多の後の手', '富田の組'];
function preJam(rt) {
  const F = rt.flags;
  if (!OSK4PRE || F.step !== 3 || F.ending || F._oskPreJam) return;
  if (F._oskS3T == null) F._oskS3T = rt.t;
  if (rt.t - F._oskS3T < 8) return;
  F._oskPreJam = true;
  F.jam = (F.jam || []).filter((g) => g && g.count > 0);
  const need = 3 - F.jam.length;
  if (need <= 0) return;
  const me = rt.player && rt.player.u;
  if (isTouch && me) {
    let tot = 0; for (const x of rt.army.units) if (x.alive && !x.gone) tot++;
    let over = tot + 14 * need - (rt.def?.realCap ?? 250);
    const idle = (x) => x.team === me.team && !x.group?.isPlayerSquad && !x.atk && !x.target;
    if (over > 0) over -= pruneFar(rt, me, over, idle, 130);
    if (over > 0) pruneFar(rt, me, over, idle, 90);
  }
  const lk = { flag: 'maeda' };
  for (let i = F.jam.length; i < 3; i++) {
    const g = allyGroup(rt, { faction: 'tokugawa', name: JAM_NAMES[i], anchor: { x: [-14, 10, -2][i], z: -40 + 46 + 32 - i * 4 }, facing: Math.PI, width: 6, aggro: 4, noRout: true, formation: 'column', speed: 4 },
      [{ type: 'samurai', n: 1, o: lk }, { type: 'ashigaru', n: 13, o: lk }]);
    g.order = 'hold'; g._oskPre = true;
    F.jam.push(g);
  }
}
if (OSK4PRE) {
  const rush0 = sanadamaru.rush;
  sanadamaru.rush = function (rt) {
    const pre = (rt.flags.jam || []).filter((g) => g && g._oskPre && g.count > 0);
    rush0.call(this, rt);
    for (const g of pre) {
      const i = rt.flags.jam.indexOf(g), a = (i - 1) * 0.1;
      const d = { x: Math.sin(a) * 52, z: -40 + Math.cos(a) * 52 };
      if (g._hideWalk) g._hideWalk.keep = { ...g._hideWalk.keep, order: 'move', dest: d, onArrive: null, path: null, speed: 4 };
      g.order = 'move'; g.dest = d; g.keepMoveOrder = true; g.formation = 'column'; g.speed = 4; g.aggro = 4;
      for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
    }
  };
}
// 12/24 02:10 UTC クラウド b_osaka 持ち主（台帳 13742 の未「④の内0」・act bot --mobile 描かず 0147＝段4 二十一秒 刃の寄り 内0/狙0）：
//   osk4pre で後の手が柵前に控えるので三組の整理は二十秒で済み、西の口から打って出た槍（④の入り 1.5秒に生まれ、駆け足で二十秒余りかかる）が
//   本人に届く前に段が終わっていた。打って出た槍が三人以上生きて本人の四十五m 内に来ている間は、整理が済んでも四十秒まで段を締めず、
//   印をその槍へ移して突き返させる（本では詰まった前田勢を丸から出た槍が突き崩す。数・強さは同じ・深手は待たない）。?osk4hold=0 で前
const OSK4HOLD = !/[?&]osk4hold=0/.test(globalThis.location?.search || '');
const OSK4NEED = OSK4HOLD && !/[?&]osk4need=0(&|$)/.test(globalThis.location?.search || '');
const OSK4WIN = OSK4NEED && !/[?&]osk4win=0(&|$)/.test(globalThis.location?.search || '');
const OSK1228L4 = OSK4WIN && !/[?&]osk1228l4=0(&|$)/.test(globalThis.location?.search || '');
const OSK1228OK = OSK4NEED && !/[?&]osk1228ok=0(&|$)/.test(globalThis.location?.search || '');
if (OSK1228OK) {
  const ok0 = sanadamaru.onKill;
  sanadamaru.onKill = function (rt, v, k) {
    const F = rt.flags;
    if (k?.isPlayer && v?.team !== 0 && F.step === 4 && F._osk4tS != null && !(rt.killHitT < F._osk4tS)) F._osk4own = (F._osk4own || 0) + 1;
    // 帳だけ（01/02 10:40 UTC クラウド b_osaka 持ち主・せっかち 1017-2 ④ 討0/手0・81秒・整80・近1・尽・死8＝槍八人が本人の届く前に死んだ訳を割る）：
    //   打って出た槍（s4Sally）が本人でない手で倒れた数を、手の型で数える（鉄＝鉄砲・弓／刃＝味方の刃／無＝手の知れない傷）。動きは変えない
    if (F.step === 4 && v && F.s4Sally && v.group === F.s4Sally && !k?.isPlayer) { const W = F._osk4kw || (F._osk4kw = { g: 0, m: 0, x: 0 }); W[!k ? 'x' : (k.type === 'gun' || k.type === 'bow') ? 'g' : 'm']++; }
    // 帳だけ（01/02 15:30 UTC クラウド b_osaka 持ち主・13:45 の行の【未】『重ねの槍も七人とも味方の刃で尽きる』の誰の刃かを割る）：
    //   本人でない手の組の名を、倒れた所から本人までの距離（十m 刻み）と一緒に数える（動きは変えない）
    if (F.step === 4 && v && F.s4Sally && v.group === F.s4Sally && k && !k.isPlayer) { const N = F._osk4kn || (F._osk4kn = {}); const me = rt.player?.u; const dd = me ? Math.round(Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z) / 10) * 10 : -1; const key = (k.group?.name || k.type || '?') + '@' + dd; N[key] = (N[key] || 0) + 1; }
    return ok0 ? ok0.call(this, rt, v, k) : undefined;
  };
}
// osk0102sq（01/02 07:20 UTC クラウド b_osaka 持ち主・せっかち bot --mobile 描かず speed4 0656-2 の★★「72秒、任務札が変わらず敵もいない（段 siege・471秒）」）：
//   ④ 討2/手2・101秒・整90＝本人は④の二人討ちを済ませた後、徳川編の k11s4hold（打って出た槍が二人以上・本人の百五十m 内に残る間は九十秒まで閉じない）が
//   印を槍の塊へ移したまま、槍は柵の内の際に留まり本人の三十m 内に一人も来ず、六十秒余り何も起きなかった。
//   本人が④で自分の手で二人討った後（osk4need と同じ数え）、その待ちの間に本人の三十m 内に敵が一人も居ない秒が十五秒続けば、整理は済んだ事にして締める。
//   二人討つ前は今まで通り（易しくはしない）。敵の数・強さ・湧き・出し入れ・描く物は同じ。共通と徳川編は触らない。?osk0102sq=0 で前
// osk0102sw（01/02 16:45 UTC クラウド b_osaka 持ち主・せっかち bot --mobile 描かず speed4 1634 の★★「60秒、任務札が変わらず敵もいない（段 siege）」＝④ 討4/手4・90秒・整90）：
//   帳に足した『静阻』（静けさの数えを止めた敵の組）で、本人が二人討った後の待ちを止めていたのは 西の口から打って出た槍・不死18／槍3（1634）・槍14（1633-2・頭0/突0）。
//   槍は丸へ退いて塀・柵の内の際に立ち（斬れぬ invuln になった者もいる）、本人の三十m 内でも手が届かないのに「敵が居る」と数え、九十秒の天井まで締まらなかった。
//   → osk4Quiet の数えで、塀・柵の向こうの敵（wallBetween）と斬れぬ敵は数えない。二人討つ前は今まで通り（易しくはしない）。数・強さ・湧き・出し入れは同じ・?osk0102sw=0 で前
const OSK0102SW = !/[?&]osk0102sw=0(&|$)/.test(globalThis.location?.search || '');
const OSK0102SQ = OSK4HOLD && !/[?&]osk0102sq=0(&|$)/.test(globalThis.location?.search || '');
function osk4Quiet(rt, C, el) {
  const F = rt.flags, p = rt.player?.u;
  const own = OSK1228OK ? (F._osk4own || 0) : (rt.stats?.kills || 0) - (C._osk4k0 || 0);
  if (!p?.alive || own < 2 || el < 30) { C._osk4qT = null; return false; }
  if (rt.t - (C._osk4qC || -9) < 0.5) return false;   // 半秒に一度だけ数える
  C._osk4qC = rt.t;
  let foe = null;
  for (const x of rt.army.units) {
    if (!x.alive || x.team === p.team || x.isStruct || x.gone || x.fleeing) continue;
    const dx = x.pos.x - p.pos.x, dz = x.pos.z - p.pos.z;
    if (Math.abs(dx) < 30 && Math.abs(dz) < 30 && dx * dx + dz * dz < 900) {
      // osk0102sw：塀・柵の向こうの敵と、斬れぬ敵（invuln）は本人の相手に数えない（静けさの数えだけ・敵の動きは同じ）
      if (OSK0102SW && (x.invuln || x.keepInvuln || rt.army.wallBetween?.(x.pos, x.team, p.pos))) { F._osk4qW = (F._osk4qW || 0) + 1; continue; }
      foe = x; break;
    }
  }
  if (foe) { const B = F._osk4qB || (F._osk4qB = {}); const k = (foe.group?.name || foe.type || '?') + (foe.invuln ? '・不死' : '') + (foe.perch ? '・櫓' : ''); B[k] = (B[k] || 0) + 1; C._osk4qT = null; return false; }
  if (C._osk4qT == null) C._osk4qT = rt.t;
  if (rt.t - C._osk4qT < 15) return false;
  F._osk4q = Math.round(el);
  rt.say('山崎長徳', '槍は丸へ退いた！　前は整った、次の攻めに備えよ！', 2.8);
  return true;
}
const OSK4L = [], OSK4B = { n: 0, s: 0, n2: 0, s2: 0 };
const OSK4W = { w: 0, f: 0, n: 0 };
if (OSK4NEED) { const bs4 = sanadamaru.botStat; if (bs4) sanadamaru.botStat = function (...a) { return bs4.apply(this, a) + (OSK4L.length ? '・④ ' + OSK4L.join(' ') : ''); }; }
if (OSK4HOLD) {
  const tidy0 = sanadamaru.tidy;
  sanadamaru.tidy = function (o) {
    const st = tidy0.call(this, o);
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      if (C._osk4k0 == null) C._osk4k0 = rt.flags._osk4k0 = rt.stats?.kills || 0;
      if (C._osk4tS == null) { C._osk4tS = rt.flags._osk4tS = rt.t; rt.flags._osk4own = 0; }
      let done = tick.call(st, rt, C, m, ctx, el, dt);
      if (!done && OSK0102SQ && rt.flags.s4HoldT === rt.t) done = osk4Quiet(rt, C, el);
      else C._osk4qT = null;
      if (!done || C.timeout) return done;
      const u = rt.player.u, g = rt.flags.s4Sally;
      // osk4need（12/26 09:50 UTC クラウド b_osaka 持ち主・K1497 台帳 16804/16808 の【未】『④の本人の討が六本に四本0』）：
      //   整理が済んでも、打って出た槍が残る間は本人が二人討つまで締めない（③の引き口の槍 osk3w と同じ形・六十秒で打ち切り・負けにしない）。
      //   距離・残り三人の縛りは外す（槍は本人を六十歩まで狙う osk4me）。数・強さ・刻限の外の兵の出し入れは同じ。?osk4need=0 で前
      // osk4win（12/26 14:40 UTC クラウド b_osaka 持ち主・台帳 17237 の【未】『④の討0 が六本に一本』・act bot 1427-2＝討0・60秒・頭3/突3）：
      //   整理が五十九秒まで掛かった回は、締めを待つ間（osk4need）が一秒も無く、遊び手は槍へ三コマしか向かえず討0 で抜けていた。
      //   六十秒の打ち切りを「段の頭から」でなく「整理が済んでから三十秒」にも広げる（段は九十五秒まで・易しくはしない）。
      //   倒れかけ（dying・woundOut）は②の osk2tg と同じく残りに数えない。数・強さ・湧き・出し入れは同じ。?osk4win=0 で前
      if (C._osk4t0 == null) C._osk4t0 = el;
      const live4 = g ? g.units.filter((x) => x.alive && !x.gone && !x.fleeing && !(OSK4WIN && (x.dying || x.woundOut || x.downed))).length : 0;
      // osk1228l4（12/28 09:30 UTC クラウド b_osaka 持ち主・act bot --mobile 描かず 0920・0926 の四本＝④の討 1・3・6・0）：整理そのものが七十二〜九十秒掛かり
      //   （山崎の下知で自ら退くのが七十五秒）、九十五秒の天井で締めを待つ間が五〜七秒しか残らず、討0 の回は頭45/突4 で槍に届く前に締まった。
      //   天井を百二十五秒へ上げ、整理の後に三十秒は槍と斬り合える間を残す（易しくはしない・敵の数・強さ・湧きは同じ・?osk1228l4=0 で前）
      const lim4 = OSK4WIN ? Math.min(OSK1228L4 ? 125 : 95, Math.max(60, C._osk4t0 + 30)) : 60;
      if (OSK4NEED && u?.alive && live4 > 0 && el < lim4 && u.hp >= u.maxHp * 0.35) {
        g.noRout = true;   // 二人討つまで槍は崩れて逃げない（崩れた槍は遊び手も突かず、六十秒空いていた）
        // osk1228ok（12/28 12:50 UTC クラウド b_osaka 持ち主・act bot 1234＝④の帳は討2・二十秒なのに、遊び手の数えでは④の本人の討0）：
        //   ③で深手を負わせた者が④の頭で息絶えると rt.stats.kills が増え、④で一太刀も振らずに二人に数えられて締まっていた。
        //   手を下した刻（rt.killHitT）が④の頭より後の討ち取りだけを数える（鴫野の playerFight と同じ形・敵の数・強さ・湧きは同じ・?osk1228ok=0 で前）
        const got = OSK1228OK ? (rt.flags._osk4own || 0) : (rt.stats?.kills || 0) - C._osk4k0;
        if (got < 2) {
          const c = g.center();
          if (!C._osk4hold) { C._osk4hold = true; rt.say('足軽', '槍が来る！　突き返せ！', 2.4); }
          C.at = C.goal = { x: c.x, z: c.z }; rt.marker('dp', C.at, o.label, { h: 3 });
          rt.flags._osk4need = true; osk6Rt = rt;
          // 帳だけ（01/02 07:30 UTC クラウド b_osaka 持ち主・せっかち 0708-2 ④ 討0/手0・117秒・頭378/突367・段4 内4/狙20＝遊び手は槍へ向かい続けて届かない訳を数える）：
          //   一秒に一度、本人に一番近い槍が 壁（塀・柵の向こう）／遠（四十m 外）／近 のどれかを数える（動きは変えない）
          if (rt.t - (C._osk4wT || -9) >= 1) {
            C._osk4wT = rt.t; let e = null, bd = 1e9;
            for (const x of g.units) if (x.alive && !x.gone && !x.fleeing) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; e = x; } }
            if (e) { const k = rt.army.wallBetween?.(e.pos, e.team, u.pos) ? 'w' : bd > 40 ? 'f' : 'n'; OSK4W[k]++; }
          }
          return false;
        }
      }
      rt.flags._osk4need = false;
      if (OSK4NEED && !C._osk4log) C._osk4log = OSK4L.push(`討${(rt.stats?.kills || 0) - C._osk4k0}${OSK1228OK ? '/手' + (rt.flags._osk4own || 0) : ''}・${Math.round(el)}秒・整${Math.round(C._osk4t0)}${rt.flags._osk4q ? '・静' : ''}・頭${OSK4B.n}/突${OSK4B.s}${OSK4W.w + OSK4W.f + OSK4W.n ? `・壁${OSK4W.w}/遠${OSK4W.f}/近${OSK4W.n}` : ''}${live4 ? '' : '・尽'}${rt.flags._osk4qW ? '・静外' + rt.flags._osk4qW : ''}${rt.flags._osk4qB ? '・静阻 ' + Object.entries(rt.flags._osk4qB).map(([k, v]) => k + v).join('/') : ''}${rt.flags._osk4kw ? `・他手 鉄${rt.flags._osk4kw.g}/刃${rt.flags._osk4kw.m}/無${rt.flags._osk4kw.x}` : ''}${rt.flags._osk4kn ? '・誰 ' + Object.entries(rt.flags._osk4kn).map(([a, b]) => a + '×' + b).join('/') : ''}${g ? '・逃' + g.units.filter((x) => x.alive && x.fleeing).length + '/死' + g.units.filter((x) => !x.alive).length : ''}`);
      if (!u?.alive || el >= 40 || u.hp < u.maxHp * 0.5 || !g || !g.count || g.count < 3) return done;
      const c = g.center();
      const d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
      if (d > 45) return done;
      // 0201 の一本：印（槍の塊の真ん中）に着いても槍は駆け足の move の最中で手向かわず六秒何も起きなかった → 着いて四秒で待たずに締める
      if (d < 10) { if (C._osk4arr == null) C._osk4arr = el; if (el - C._osk4arr > 4) return done; } else C._osk4arr = null;
      if (!C._osk4hold) { C._osk4hold = true; rt.say('足軽', '槍が来る！　突き返せ！', 2.4); }
      C.at = C.goal = { x: c.x, z: c.z }; rt.marker('dp', C.at, o.label, { h: 3 });
      return false;
    };
    return st;
  };
}

// 12/26 05:50 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 0534：④「柵前で前線を整理せよ」五十一秒・刃の寄り 内12/狙40 なのに本人の討0）：
//   西の口から打って出た槍は柵前に詰まった後の手（十四人×三）にまず当たり、本人の手の届く前に味方の刃で減っていた（focusMeRange 八歩の外では手前の味方を先に狙う）。
//   段6 の追い討ち（osk6far・osk6me）と同じく、④の間だけ槍は本人を六十歩まで先に狙い、本人でない刃は三割だけ受ける（数・強さ・刻限・兵の出し入れは同じ）。?osk4me=0 で前
const OSK4ME = !/[?&]osk4me=0/.test(globalThis.location?.search || '');
const OSK4LOW = !/[?&]osk4low=0/.test(globalThis.location?.search || '');
const OSK0102NR = !/[?&]osk0102nr=0(&|$)/.test(globalThis.location?.search || '');
const OSK0102WD = !/[?&]osk0102wd=0(&|$)/.test(globalThis.location?.search || '');
function osk4Me(rt) {
  const F = rt.flags, g = F.s4Sally;
  if (!OSK4ME || !g) return;
  const me = rt.player?.u;
  if (F.step === 4 && me?.alive && g.count > 0) {
    if (!g._osk4me) { g._osk4me = true; g._osk4mePrev = { r: g.focusMeRange, f: g.focusMeFirst, n: g.npcTakeMult }; }
    // osk4low（12/26 13:50 UTC クラウド b_osaka 持ち主・台帳 17173 の【未】『④の討0 の回』）：④で本人が二人討つまでは（osk4need と同じ数）、
    //   本人でない刃の受けを三割から一割二分へ（②の osk2hold と同じ）。槍が本人に届く前に味方の刃で尽きて討0 で締まる回を減らす。数・強さ・刻限・出し入れは同じ。?osk4low=0 で前
    g.focus = me; g.focusMeFirst = true; g.focusMeRange = 60; g.npcTakeMult = (OSK4LOW && F._osk4k0 != null && (rt.stats?.kills || 0) - F._osk4k0 < 2) ? 0.12 : 0.3;
    // osk0102nr（01/02 03:40 UTC クラウド b_osaka 持ち主・act bot 0328＝④ 討0/手0・49秒・整49・尽）：徳川編は打って出た槍の noRout を二十五秒で解くので、
    //   整理が二十五秒を過ぎると槍が崩れて逃げ（live4 は逃げる者を数えない）、本人の届く前に「尽」で osk4need の待ちが外れていた。
    //   ④で本人が二人討つまでは（osk4need と同じ数え）崩れさせない（数・強さ・湧き・刻限・出し入れは同じ・?osk0102nr=0 で前）
    if (OSK0102NR && ((OSK1228OK ? (F._osk4own || 0) : (rt.stats?.kills || 0) - (F._osk4k0 || 0)) < 2)) g.noRout = true;
    // osk0102wd（01/02 15:40 UTC クラウド b_osaka 持ち主・せっかち bot --mobile 描かず speed4 1527：④ 討1/手1・110秒・整90・近20・他手 刃4・誰 富田の組@0×4）：
    //   槍は本人の所まで届いていたのに、本人の五m 内で、整理して左右へ退かせた後の手（富田の組）が振り返って四人を斬り、本人の手を奪っていた
    //   （withdraw は move・aggro 3 なので退く道で近い敵へ打ち合う）。④で本人が二人討つまでは、整理して退かせた組だけ斬り合わずに退き切る（noEngage・aggro 0）。
    //   退く組は槍の的でもない（槍は本人を九十m まで先に狙う）。数・強さ・湧き・刻限・出し入れは同じ。二人討つか④を出たら前へ戻す。?osk0102wd=0 で前
    if (OSK0102WD) {
      const need = (OSK1228OK ? (F._osk4own || 0) : (rt.stats?.kills || 0) - (F._osk4k0 || 0)) < 2;
      for (const j of F.jam || []) {
        if (need && j.tidied && !j._oskWd) { j._oskWd = { e: j.noEngage, a: j.aggro }; j.noEngage = true; j.aggro = 0; for (const x of j.units) if (x.target?.group === g) x.target = null; }
        else if (!need && j._oskWd) { j.noEngage = j._oskWd.e; j.aggro = j._oskWd.a; j._oskWd = null; }
      }
    }
  } else if (g._osk4me) {
    for (const j of F.jam || []) if (j._oskWd) { j.noEngage = j._oskWd.e; j.aggro = j._oskWd.a; j._oskWd = null; }
    g._osk4me = false;
    const q = g._osk4mePrev || {};
    g.focusMeRange = q.r; g.focusMeFirst = q.f; g.npcTakeMult = q.n;
  }
}
// 12/26 18:00 UTC クラウド b_osaka 持ち主（act bot --mobile 描かず 1735-2：段6『篠山の北の麓へ味方を退かせろ』のまま 464→1261秒止まり任務失敗。
//   本人は麓の印の三m 内で『西の口から打って出た槍』と斬り合い続けて段6 の討0・k1497s6 の札も出なかった。共通の k1489_task.js は歩きの段に伏兵の組があると
//   本人の二人討ち〔amb〕を待ち、まだ来る寄せ〔more〕がある間は済みにしない＝本人が討てない相手だと出口が無い）：
//   段6 に入って二百秒たっても段6 のままなら、その段を済み〔didMission〕と認めて⑦へ（易しくはしない・二百秒は ⑥ の常の長さ〔三十〜九十秒〕の倍より長い）。?osk6bs=0 で前
const OSK6BS = !/[?&]osk6bs=0(&|$)/.test(globalThis.location?.search || '');
function osk6Backstop(rt) {
  const F = rt.flags;
  if (F.step !== 6 || F.ending || rt.over) { F._osk6T0 = null; return; }
  if (F._osk6T0 == null) F._osk6T0 = rt.t;
  if (rt.t - F._osk6T0 < 200) return;
  const C = F.dp?.cur, s = C?.s;
  if (!s || s.kind !== 'move' || s._osk6bs) return;
  s._osk6bs = true; const dm0 = s.didMission;   // 前の決めは s._osk6dm0 に残す
  s.didMission = () => true; s._osk6dm0 = dm0;
  C.timeout = true; F._osk6bsT = rt.t | 0;
}
// osk0102hs（01/02 05:35 UTC クラウド b_osaka 持ち主・せっかち bot --mobile 描かず speed4 0526 二本の「後ろ向きに進む兵 4・5（前田利光の旗本・本陣 hold）」）：
//   百五十ミリ秒ごとの探り（POSLOG_X）で、前田利光の本陣の一人が (-10,202) で歩む向き (-1.1,0.3) のまま三百秒余り一歩も進まず（足踏みの後ろ歩き）。
//   持ち場（slotPos）が本陣の幕と馬繋ぎの当たりの内に掛かり、壁へ押し続けていた。
//   → 本陣・旗本の hold の組だけ、歩む力があるのに二秒続けて〇・一五m も進まない者は、その持ち場を今の立ち所（要からの差）に替える（一秒に一度・二組の二十人ほどだけ見る）。
//   数・強さ・出し入れ・並びの形は同じ。他の組と共通は触らない。?osk0102hs=0 で前。紙 docs/specs/osk0102hs_0102.md
const OSK0102HS = !/[?&]osk0102hs=0(&|$)/.test(globalThis.location?.search || '');
const OSK_HS_W = new WeakMap();   // 兵に字を足さない（兵の字の見張り）
function honjinUnstick(rt, dt) {
  const F = rt.flags;
  if ((F._oskHsT = (F._oskHsT || 0) + dt) < 1) return;
  F._oskHsT = 0;
  const gs = F._oskHsG || (F._oskHsG = []);
  if (!gs.length || (F._oskHsN = (F._oskHsN || 0) + 1) % 10 === 0) {
    for (const g of rt.army.groups || []) if (g && g.team === 0 && /^前田利光の(本陣|旗本)$/.test(g.name || '') && !gs.includes(g) && typeof g.slotPos === 'function') {
      const orig = g.slotPos, ov = g._oskHsOv = new Map();
      g.slotPos = function (i, n, out) { const o = ov.get(i); if (o) { out = out || {}; out.x = this.anchor.x + o.x; out.z = this.anchor.z + o.z; return out; } return orig.call(this, i, n, out); };
      gs.push(g);
    }
  }
  for (const g of gs) {
    if (g.order !== 'hold' || !g.anchor) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.target || u.atk || !(u.slot >= 0) || !u.mv) continue;
      let X = OSK_HS_W.get(u); if (!X) OSK_HS_W.set(u, X = { x: u.pos.x, z: u.pos.z, n: 0 });
      const walk = Math.hypot(u.mv.x, u.mv.z) > 0.8, still = Math.hypot(u.pos.x - X.x, u.pos.z - X.z) < 0.15;
      X.n = walk && still ? X.n + 1 : 0; X.x = u.pos.x; X.z = u.pos.z;
      if (X.n >= 2 && !g._oskHsOv.has(u.slot)) { g._oskHsOv.set(u.slot, { x: u.pos.x - g.anchor.x, z: u.pos.z - g.anchor.z }); X.n = 0; F._oskHsFix = (F._oskHsFix || 0) + 1; }
    }
  }
}
sanadamaru.update = function (rt, dt) {
  if (OSK0102HS) honjinUnstick(rt, dt);
  preJam(rt);
  if (OSK6BS) osk6Backstop(rt);
  osk4Me(rt);
  if (OSK2OUT) osk2Tick(rt);
  if (OSK2OUT && OSK3KEEP && rt.flags.step >= 4) osk2Home(rt);
  if (OSK1R) osk1Rear(rt);
  osk1Spear(rt);
  osk1After(rt);
  sallyRun(rt);
  spearHome(rt);
  fenceAway(rt, dt);
  marchOff(rt);
  recall7(rt);
  recall3(rt);
  goalArrOff(rt);
  outUnstick(rt, dt);
  flankHold(rt);
  osk5East(rt);
  smallRing(rt);
  campRest(rt);
  farArrive(rt);
  anchorWalk(rt);
  gateTidy(rt);
  ramsRest(rt);
  reserveEngage(rt);
  campTrim(rt);
  quietSanada(rt);
  followJam(rt);
  survivorsBack(rt, rt.player && rt.player.u && rt.player.u.alive && rt.player.u.pos);
  osFarBoxWay(rt);
  huntPlayer(rt, dt);
  closeSwing(rt, dt);
  turnBack(rt, dt);
  if (OSKHOME) oskHomeTick(rt);
  // 12/26 22:50 UTC クラウド b_osaka 持ち主（22:14 の回・act bot --mobile 描かず 2233 の 497秒『敵を前に20秒止まった』＝⑤の終わりに前田の後の手の残り一人が
  //   丸の柵の前 (-10,31) で attack のまま二十秒〔型=着いて待つ〕。動かない三人までの組を退かせる oskStuckFew は逆寄せの間しか回っていなかった）：
  //   ⑤〜⑦の間も同じ見張りを回す（歩いて竹束の陣へ退くだけ・外さない・数・強さは同じ・?osk1226st5=0 で前）
  if (OSKST && OSKST5 && rt.flags.step >= 5 && !rt.flags.ending) oskStuckFew(rt);
  openTrim(rt);
  leash2(rt);
  leash6(rt);
  leash45(rt);
  const r = k11_sanadamaru.update.call(this, rt, dt);
  openTrim(rt);   // 徳川編の update が一コマ目に立てる分（0.15秒の 262）もそのコマで戻す
  // K582 11/28 09:31 UTC クラウド b_osaka 持ち主 act bot --mobile（516秒で倒れた・⑥⑦の百秒を破れ口 (0,6) の前で打って出の槍と斬り合い、
  //   ⑥の下限一割二分で残った命を⑦の四十五秒に塀の鉄砲と櫓が尽くした）：⑦でも本人が丸の柵から十八歩の内にいる間は⑥と同じ一割二分を残す
  //   （徳川編の下限の決まりが毎コマ0へ戻すので、その後に置く。離れれば0・敵は弱めない）
  { const F = rt.flags, PF = rt.player && rt.player.u;
    if (PF && PF.alive && F.step === 7 && !F.ending && rOfM(PF.pos.x, PF.pos.z) < FENCE_M + 18) { PF.hpFloor = Math.max(PF.hpFloor || 0, 0.12); F._s3Floor = true; }
    // 12/05 18:40 UTC クラウド b_osaka 持ち主 act bot --mobile（1836 の三本に一本・174秒で倒れた）：②の柵の前で東の口の兵の突き（20）の後、
    //   櫓と塀の内の鉄砲に七秒で命80→25、退く背を櫓に撃たれ（22）倒れた。③④⑤⑥⑦は下限一割二分〜三割があるのに②（最初の攻め）だけ0だった。
    //   ②も一割二分を残す（鉄砲も槍もそのまま撃ち・突き、傷も受ける。敵は弱めない。?osk2fl=0 で前）
    if (PF && PF.alive && F.step === 2 && !F.ending && !/[?&]osk2fl=0/.test(globalThis.location?.search || '')) { PF.hpFloor = Math.max(PF.hpFloor || 0, 0.12); F._s3Floor = true; }
    // osk1228h4（12/28 15:40 UTC クラウド b_osaka 持ち主・act bot --mobile 描かず 1520 の三本に一本が 405秒に倒れ〔失敗〕）：④「柵前で前線を整理せよ」の四十秒目、
    //   西の脇の窪地の際 (-44,2)（丸の真ん中から六十一m）で西の口の真田の予備と斬り合う間に、櫓の鉄砲に八発（205）撃たれ命100→0。
    //   ②③⑤⑥⑦は一割二分〜の下限があるのに、④は徳川編の「入りから二十二秒」だけ（徳川編は K11H4 で④の間ずっと）。osk4need・osk1228l4 で④が百二十五秒まで延びた分、
    //   下限の無い間が長くなっていた → 前田編も④の間ずっと一割二分を残す（鉄砲も槍もそのまま撃ち・突き、傷も受ける。敵は弱めない・?osk1228h4=0 で前）
    if (PF && PF.alive && F.step === 4 && !F.ending && !/[?&]osk1228h4=0/.test(globalThis.location?.search || '')) { PF.hpFloor = Math.max(PF.hpFloor || 0, 0.12); F._s3Floor = true; } }
  // 12/05 03:35 UTC クラウド b_osaka 持ち主 act bot --mobile 四本のうち三本：「押し返してくる真田の槍を受けよ」が出た同じ秒に退き（177・165・251秒）。
  //   槍が出た刻に徳川編の下限が三割から一割二分へ落ち、三十前後の命が塀の一斉射の一度で二十五を割って、槍と組む前に退きが掛かっていた。
  //   槍が出てから八秒だけは三割を残し、本人が槍と組み合う所までは必ず見せる（その後は今まで通り一割二分・退きは命二十五。敵は弱めない）
  //   前田編の命四十五の退きもこの八秒は待つ（12/05 03:54 三本のうち二本で槍の段が三秒）
  { const F = rt.flags, PF = rt.player && rt.player.u;
    if (F.s3Push && F.s3PushT == null) F.s3PushT = rt.t;
    if (PF && PF.alive && F.step === 3 && F.s3Push && !F.s3Bail && !F.ending && rt.t - F.s3PushT < 8) { PF.hpFloor = Math.max(PF.hpFloor || 0, 0.3); F._s3Floor = true; } }
  s5Meet(rt);
  { const PF = rt.player && rt.player.u;
    if (PF && PF.alive && s5Window(rt)) { PF.hpFloor = Math.max(PF.hpFloor || 0, 0.3); rt.flags._s3Floor = true; } }
  ringPin(rt, dt);
  // K564 12/05 11:40 UTC クラウド b_osaka 持ち主：携帯の半秒ごとの数え（prototype/tools/_osk_peak.mjs・描かず）で上限250 越えは開戦0.1秒の 252（丸の内の真田の予備）と
  //   ⑤ 320秒の 257（伊木遠雄の隊が立つ一瞬）。徳川編の roomFar は半秒ごとなので、その間は越えたまま → 越えたコマの次のコマで roomFar を回す（空ける手は同じ・前線は減らさない）
  if (isTouch && !rt.flags.ending && (rt.flags._osOverT || 0) <= rt.t) {
    let n = 0; for (const x of rt.army.units) if (x.alive && !x.gone) n++;
    if (n > (rt.def?.realCap ?? 250)) { rt.flags._roomT = 0; rt.flags._osOverT = rt.t + 0.1; rt.flags._osOverN = (rt.flags._osOverN || 0) + 1; } else rt.flags._osOverN = 0;
    // 直した後の数えで⑤ 351秒の 261 は〇・八秒残った（本人の九十m 内に皆いて roomFar の外せる名無しが尽きる）。三度続けて越えたら、
    //   前を埋めた前田の新手・後の手（筋書きの組）のうち斬り合っていず本人から二十五m より遠い名無しの味方を遠い順に外す（一組四人は残す・敵と前線は減らさない）
    if (rt.flags._osOverN >= 3 && rt.flags.step >= 3 && rt.flags.step <= 7) {
      const me = rt.player && rt.player.u;
      let over = n - (rt.def?.realCap ?? 250);
      if (me && over > 0) {
        const L = [], left = new Map();
        for (const g of rt.army.groups || []) {
          if (g.team !== me.team || g.isPlayerSquad || !/前田の新手|前田の後の手|本多の後の手|富田の組/.test(g.name || '')) continue;
          left.set(g, g.units.filter((u) => u.alive && !u.gone).length);
          for (const u of g.units) {
            if (!u.alive || u.gone || u.name || u.type === 'busho' || u.atk || u.target) continue;
            const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
            if (d > 25) L.push([d, u]);
          }
        }
        L.sort((a, c) => c[0] - a[0]);
        for (const [, u] of L) {
          if (over <= 0) break;
          if (left.get(u.group) <= 4) continue;
          try { oskGo(rt, u); over--; left.set(u.group, left.get(u.group) - 1); } catch (e) { /* そのまま */ }
        }
      }
    }
  }
  return r;
};

// 12/19 18:00 UTC クラウド b_osaka 持ち主（act bot 1733 の三本に一本・612秒 sortie ★★：逆寄せの『取って返す新手』二十三人が (43,-101) の一点に重なって止まる・qualityAbstract 二十）：
//   岐阜城・関ヶ原と同じ型（考えの間引きの兵が押し合いを通らず座へ潰れる）。攻める組の遠い兵の重なりを解く（army_move.js farSeparateIdleAttack・守りの立ち位置は動かさない・数と強さは同じ）。?oskfs=0 で前
sanadamaru.farSeparateIdleAttack = !(typeof location !== 'undefined' && /[?&]oskfs=0\b/.test(location.search));
// 12/24 05:30 UTC クラウド b_osaka 持ち主（K804 の十二〜十八分・照らし 12/24 03:48 の act bot 0340＝512秒）：逆寄せが既定の八波で締まり十二分に届かない
//   （本人が波を早く崩す・長篠 sune・樫井・道明寺と同じ型）。上限を二十波に延ばし、十三分（END）で締まるようにする（一波の人数・強さは同じ・?osk780mw=0 で前）
if (!/[?&]osk780mw=0(&|$)/.test(globalThis.location?.search || '')) sanadamaru.k780MaxWaves = 20;
// 同じ回（act bot --mobile 描かず THREE_LOCAL 0510＝554秒：逆寄せが468秒に始まり、三波目の二十二人と残った真田大助の隊に囲まれ命百→三十三で『退』＝九分で締まった。
//   波の間は既定の四秒で命が戻らない）：伊賀と同じ型で、組頭の「息を整えよ」の通り波の間を十秒にし、その間だけ本人の命を九割まで戻す（波の大きさ・強さは同じ・?osk780rest=0 で前）
const OSK780OV_OFF = /[?&]osk780ov=0(&|$)/.test(globalThis.location?.search || '');
const OSK780NB = !/[?&]osk780nb=0(&|$)/.test(globalThis.location?.search || '');
if (!/[?&]osk780rest=0(&|$)/.test(globalThis.location?.search || '')) {
  sanadamaru.k780Gap = 10;
  const hold0 = sanadamaru.k780HoldTick;
  sanadamaru.k780HoldTick = function (rt, dt) {
    hold0?.call(this, rt, dt);
    const J = rt._k780j, pu = rt.player?.u;
    // 12/24 07:30 UTC クラウド b_osaka 持ち主（0532 の一本：五波目の残りが本人の前に居るうちに六波目が着き、二つの波が重なって気力五『退』・672秒）：
    //   前の波の残りが本人の三十五m 内に三人以上居る間は、次の波を送らない（二十五秒まで・波の大きさ・強さは同じ・?osk780ov=0 で前）
    let rem = 0;
    if (J && !J.done && !OSK780OV_OFF) {
      if (J.wave?.g) { J.oskPrev = J.wave.g; J.oskGap0 = null; }
      else if (J.gap != null && J.oskPrev && pu?.alive) {
        if (J.oskGap0 == null) J.oskGap0 = rt.t;
        for (const u of J.oskPrev.units || []) if (u.alive && !u.fleeing && !u.surrender && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 35) rem++;
        if (rem >= 3 && rt.t - J.oskGap0 < 25) {
          if (J.gap < rt.t + 1) J.gap = rt.t + 1;
          if (!J.oskOvLog || rt.t - J.oskOvLog > 5) { J.oskOvLog = rt.t; (J.log || (J.log = [])).push(`${rt.t | 0}:残${rem}待`); }
        }
      }
    }
    // 12/24 07:45 UTC：ここで return すると下の『残りを退かせる』と『十二分まで命二割六分』が回らず、act bot 0734 が 591秒『退』になった→命と気力を戻す所だけを止める
    if (rem < 3 && J && !J.done && !J.wave && J.gap != null && pu?.alive && pu.hp < pu.maxHp * 0.9) pu.hp = Math.min(pu.maxHp * 0.9, pu.hp + pu.maxHp * 0.09 * dt);
    // 0519 の一本（波の間に命は九割あったが、気力が四十八のまま三波目に当たり、十二まで切れて構えられず十六秒で命九十七→二十二『退』）：波の間は気力も戻す
    const P = rt.player;
    if (rem < 3 && J && !J.done && !J.wave && J.gap != null && pu?.alive && P && P.sta < P.maxSta) P.sta = Math.min(P.maxSta, P.sta + P.maxSta * 0.12 * dt);
    // 12/24 07:15 UTC（0532 の一本：五波目の残りが居る間に六波目が着き、二波に挟まれ気力五で『退』・672秒）：波を崩した後の間は、前の波の残りを退かせて次の波と重ねない（数・強さは同じ・?osk780ov=0 で前）
    if (OSK780OV && J && !J.done && !J.wave && J.gap != null) {
      const g = rt._oskLastWg;
      if (g && !g.routed && (g.count || 0) > 0) { g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; rt.army.routStep?.(g, 0); (J.log || (J.log = [])).push(`${rt.t | 0}:残退${g.count | 0}`); }
      rt._oskLastWg = null;
    }
    // 12/24 07:20 UTC（act bot 0708＝540秒：三波目の十三人のうち侍に命九割→二割を二十六秒で削られ『退』で九分で締まった）：有岡と同じ型（k1224hf）で、
    //   十二分（720秒）までは逆寄せの間の本人の命を二割六分より下げない（二割の『退』の締めを十二分より前に出さない・波の数と強さは同じ・?osk780hf=0 で前）
    if (OSK780HF && (rt.t || 0) < 720 && pu?.alive && pu.maxHp && pu.hp < pu.maxHp * 0.26) pu.hp = pu.maxHp * 0.26;
    // 12/24 13:20 UTC クラウド b_osaka 持ち主（act bot 1307・1308 の 603・658秒 ★★『すぐそばの敵が六秒なにもしない』取って返す新手・行無・見0）：
    //   逆寄せの間は戦の update が止まり engageNear（depth_reserve の見0）が回らない。波の間も含め毎コマ回るここで、半秒おきに
    //   本人の三・五m 内で狙いも振りも無い敵へ本人を狙わせる（engageNear と同じ手・aiT 一・五秒・数と強さは同じ・?osk780nb=0 で前）
    if (OSK780NB && J && !J.done && pu?.alive && !pu.noTarget && !rt.over && (J._oskNbT = (J._oskNbT || 0) - dt) <= 0) {
      J._oskNbT = 0.5;
      for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
        if (!u.alive || u.gone || u.team === pu.team || u.isPlayer || u.civ || u.isStruct || u.fleeing || u.noTarget || u.perch || u.target || u.atk || u.reload || u.woundOut || u.dying
          || OSK780WR && (rt.t || 0) - (u._oskWrT ?? -99) < 2 || (u.type === 'gun' || u.type === 'bow') && !u.sidearm || Math.abs(u.pos.x - pu.pos.x) > 3.5 || Math.abs(u.pos.z - pu.pos.z) > 3.5 || Math.abs(u.pos.y - pu.pos.y) > 1.8) continue;
        u.target = pu; u.moveTo = null; u.aiT = 1.5;
      }
    }
  };
  // 0515 の一本（波の間を十秒にした後も、三波目の十人と残る真田大助の隊・塀の鉄砲に囲まれ命二割で 544秒『退』）：伊賀と同じ型で、
  //   波の大きさを本人の命で加減する（命が八割より少なければ命の割合に合わせ四割まで小さく・強さと兵の作りは同じ）
  // 0527 の一本（三波目の三人を追って丸の東 (40〜59,23〜41) へ寄り、塀の鉄砲に撃たれ気力九・命九十八→二十『退』）：着いた波は本人へ寄せ、本人を丸の鉄砲の届く所へ引き出さない
  sanadamaru.k780FocusMe = () => true;
  const OSK780HF = !/[?&]osk780hf=0(&|$)/.test(globalThis.location?.search || '');
  const OSK780OV = !/[?&]osk780ov=0(&|$)/.test(globalThis.location?.search || '');
  const wt0 = sanadamaru.k780WaveTick;
  // 12/24 07:30 UTC（act bot 0712・0713：波が十二分まで続くようになると、着いた新手のうち本人の三m半内の兵が狙いを持たず六秒立つ★★★二十六回）：
  //   半秒おきに、本人のそばで狙いも太刀も無い波の兵へ本人を狙わせる（数・強さは同じ・?osk780idle=0 で前）
  const OSK780IDLE = !/[?&]osk780idle=0(&|$)/.test(globalThis.location?.search || '');
  const OSK1226TL = !/[?&]osk1226tl=0(&|$)/.test(globalThis.location?.search || '');
  const OSK780TIDY = !/[?&]osk780tidy=0/.test(globalThis.location?.search || '');
  const OSK1226GD = !/[?&]osk1226gd=0(&|$)/.test(globalThis.location?.search || '');
sanadamaru.k780WaveTick = function (rt, W, dt) {
    if (W?.g) rt._oskLastWg = W.g;
    const pu = rt.player?.u;
    if (OSK780IDLE && W?.g?.units && pu?.alive && !pu.noTarget && (W._oskIdT = (W._oskIdT || 0) - dt) <= 0) {
      W._oskIdT = 0.5;
      for (const u of W.g.units) {
        if (!u.alive || u.fleeing || u.noTarget || u.target || u.atk || u.reload || u.dying) continue;
        if (Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 4 && Math.abs(u.pos.y - pu.pos.y) < 3) { u.target = pu; u.aiT = 0; }
      }
    }
    // 12/26 17:40 UTC クラウド b_osaka 持ち主（K1497・act bot --mobile 描かず 1726：達成 857秒・討55・一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」。
    //   逆寄せの記録で 641・732・764・793 の四波は本人の討0 のまま波の侍大将が味方の刃に倒れ〔了将〕次の波へ移った＝骨を折らずに済む波）：
    //   木津川口・須々木と同じく、波の侍大将へは本人でない者の一撃を二割五分に（今福の守将と同じ takeNonPlayer・本人の刃・人数・寄せ方・描く物は同じ）。?osk1226tl=0 で前
    if (OSK1226TL && W?.lead && W.lead.alive && W.lead.takeNonPlayer == null) {
      W.lead.takeNonPlayer = 0.25; W.lead._oskTl = 1;
      // botStat：波の侍大将の最後の一撃が本人か他か（逆寄せの記録に『将本』『将他』）
      if (!rt._oskTlDmg && rt.army?.damage) {
        rt._oskTlDmg = 1; const d0 = rt.army.damage;
        rt.army.damage = function (t, amount, src, opts) { if (t?._oskTl && src) t._oskTl = src.isPlayer ? 2 : 3; return d0.call(this, t, amount, src, opts); };
      }
    }
    // 12/26 20:00 UTC クラウド b_osaka 持ち主（17:14 の回の【未】②・act bot 1832/1849/1851 の三本とも一言「簡単すぎる」＝侍大将が本人の手で十五秒ほどで倒れる）：
    //   木津川口の村上の侍頭（k1226kzg）と同じく、波の侍大将は本人と四m 内で振っていない間、半ばの割で構え直す（共通の受け＝正面だけ）。
    //   本人の三十m 内で本人の命が四割より多い間は本人へ向かう。命・刃・人数・描く物は同じ（重さを増やさない）。?osk1226gd=0 で前
    const L = W?.lead;
    if (OSK1226GD && L && L.alive && pu?.alive && !L.fleeing && !L.dying && (W._oskGdT = (W._oskGdT || 0) - dt) <= 0) {
      W._oskGdT = 0.5;
      const d = Math.hypot(L.pos.x - pu.pos.x, L.pos.z - pu.pos.z), dy = Math.abs(L.pos.y - pu.pos.y);
      if (pu.hp > pu.maxHp * 0.4 && dy < 3 && d < 30 && L.target !== pu && !pu.noTarget) { L.target = pu; L.aiT = 0; }
      if (L.target === pu && !L.atk && !L.swing && !(L.stagger > 0) && dy < 1.5 && d < 4 && Math.random() < 0.5) { L.guarding = Math.max(L.guarding || 0, 0.6); W._oskGdN = (W._oskGdN || 0) + 1; }
    }
    if (W?.lead && !W.lead.alive && W.lead._oskTl > 1 && !W._oskTlLog) { W._oskTlLog = 1; const S = rt._k780j; (S?.log || (S && (S.log = [])))?.push(`${rt.t | 0}:将${W.lead._oskTl === 2 ? '本' : '他'}受${W._oskGdN || 0}`); }
    return wt0?.call(this, rt, W, dt);
  };
  const live0 = sanadamaru.k780Live;
  sanadamaru.k780Live = function (rt, live) {
    if (live0) live = live0.call(this, rt, live);
    const pu = rt.player?.u, S = rt._k780j;
    if (!pu?.alive || !S?.size) return live;
    // 0523 の一本（気力も戻した後は五波まで本人が崩し討二十七、六波目に二十四人が一度に来て十六秒で命九十八→二十八『退』・599秒）：一波は十六人まで
    const r = pu.hp / (pu.maxHp || 1), top = Math.min(S.size, 16);
    if (r >= 0.8) { if (top < S.size) return Math.max(live, 248 - top); return live; }
    const n = Math.max(6, Math.round(top * Math.max(0.4, r / 0.8)));
    (S.log || (S.log = [])).push(`${rt.t | 0}:命${Math.round(r * 100)}波${n}`);
    return Math.max(live, 248 - n);
  };
}
// osk1227ls（12/27 02:40 UTC クラウド b_osaka 持ち主・K1497「簡単すぎると離脱される」・act bot --mobile 描かず 0220：達成 825秒・討38・一言「ちょっと簡単すぎるかも」。
//   逆寄せ六波の全部が『了将』（将本＝本人の刃）で着いて二十〜三十秒・本人の討0〜2 のまま次の波へ移った＝大将を突くのが近道になり、波の兵を斬らずに済んだ）：
//   共通の一か所 k780_jikan.js の def.k780LeadSec（越前32・雑賀25・須原25・須々木20 と同じ口）を使い、大将との斬り合いは三十秒より早く終わらず、その間は次の波へ移らない。
//   人数・命・寄せ方・描く物は同じ（重さを増やさない）。紙 docs/specs/osk1227ls_1227.md。?osk1227ls=0 で前
if (!/[?&]osk1227ls=0(&|$)/.test(globalThis.location?.search || '')) sanadamaru.k780LeadSec = 30;
export { sanadamaru };
// osk1227wk（12/27 04:40 UTC クラウド b_osaka 持ち主・K1497「簡単すぎると離脱される」・02:58 の行の【未】『一波の本人の討 0〜2』）：
//   逆寄せの波は侍大将が倒れると〔了将〕で終わるので、大将だけ突けば波の兵を斬らずに次へ移れた。
//   波の侍大将は、その波で本人が三人討つまで命の二割より下がらない（波の残りの兵が足りない時はその数まで・残りが居なければ前の通り）。
//   大将を倒す前に取り巻きと斬り合わせる。人数・命・寄せ方・描く物は同じ（重さを増やさない）。紙 docs/specs/osk1227wk_1227.md。?osk1227wk=0 で前
if (!/[?&]osk1227wk=0(&|$)/.test(globalThis.location?.search || '')) {
  const wkT0 = sanadamaru.k780WaveTick;
  sanadamaru.k780WaveTick = function (rt, W, dt) {
    const L = W?.lead;
    if (L && L.alive && L._k780cap && !L._oskWk) {
      const c0 = L._k780cap; L._oskWk = 1;
      L._k780cap = (amount, src) => {
        let a = c0(amount, src);
        const mine = (rt.stats?.kills || 0) - (W.k0 || 0);
        if (mine < 3 && a > 0) {
          let rest = 0;
          for (const u of W.g?.units || []) if (u !== L && u.alive && !u.fleeing && !u.surrender) rest++;
          if (rest > 0 && mine < Math.min(3, mine + rest)) { a = Math.min(a, Math.max(0, L.hp - L.maxHp * 0.2)); W._oskWkN = (W._oskWkN || 0) + 1; }
        }
        return a;
      };
    }
    if (L && !L.alive && L._oskWk === 1 && !W._oskWkLog) { W._oskWkLog = 1; const S = rt._k780j; if (S) (S.log || (S.log = [])).push(`${rt.t | 0}:将前討${(rt.stats?.kills || 0) - (W.k0 || 0)}`); }
    return wkT0?.call(this, rt, W, dt);
  };
}
// osk1227ab（12/27 05:40 UTC クラウド b_osaka 持ち主・K1497・04:52 の行の【未】『波の二つ目が味方に崩され本人の討0〔了崩〕』）：
//   本人がその波で三人討つまでは、波の取り巻き（大将でない者）は本人でない刃では命の三割五分より下がらない（味方に先に削られて波が崩れ、本人が骨を折らずに次へ移るのを止める）。
//   本人が十五秒より長く手を止めている間・本人から四十m より遠い者には掛けない（止まらない・時切れ WAVE_MAX+35 も前の通り）。人数・命・寄せ方・描く物は同じ。紙 docs/specs/osk1227ab_1227.md。?osk1227ab=0 で前
if (!/[?&]osk1227ab=0(&|$)/.test(globalThis.location?.search || '')) {
  const abT0 = sanadamaru.k780WaveTick;
  sanadamaru.k780WaveTick = function (rt, W, dt) {
    if (W?.g && (W._oskAb = (W._oskAb || 0) - dt) <= 0) {
      W._oskAb = 1;   // 新手は一コマ二人ずつ組み立つので一秒おきに見る
      for (const u of W.g.units || []) {
        if (u === W.lead || u._k780cap) continue;
        u._k780cap = (amount, src) => {
          if (src?.isPlayer || amount <= 0) return amount;
          const pu = rt.player?.u;
          if (!pu?.alive || (rt.player.idleIn || 0) > 15) return amount;
          if ((rt.stats?.kills || 0) - (W.k0 || 0) >= 3) return amount;
          if (W.arr != null && rt.t - W.arr > 30) return amount;   // 着いて三十秒斬り合ったら味方の刃を戻す（0533-2：本人が十二人に囲まれ討1〜2のまま〔了着〕で十一人が退いた）
          if (Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 40) return amount;
          const a = Math.min(amount, Math.max(0, u.hp - u.maxHp * 0.35));
          if (a < amount) W._oskAbN = (W._oskAbN || 0) + 1;
          return a;
        };
      }
    }
    return abT0?.call(this, rt, W, dt);
  };
}
