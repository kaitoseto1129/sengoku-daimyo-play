// K1489（kaito 12/25「自分が関与してクリアしてないのに、急にクリアしたみたいになるから達成感がない」）
// K1491（kaito 12/25「戦いに行こうとしたところで急に負けが決まったから、今の進捗を常に画面上に」）
//   段（b_depth.js）の進みを本人の働きだけで決める共通の部品。
//   ・激突の段：本人が討った（刃を入れた敵が味方に討たれた時も含む）数が決めに届いた時だけ済む。味方だけで討ち切らないよう、残りの数人は本人に残す。
//     場に立っていただけ・味方が討ち切った後に着いただけ・四十秒の上限が来ただけ、では済まない
//   ・守る段：本人が持ち場の輪に居た秒だけ進む　・移る段：着いた時だけ済む
//   ・段の上限の秒は達成にしない。寄せが本人へ向かう合図にし、その後も務めが足りなければ負け（負けの刻は下の lose 一つ。右上の帯も同じ数を見せる）
//   ?try=1 の裏。?k1489=0 で前のまま・?k1491=0 で帯を出さない
import { sfx } from './audio.js';
import { reduceMotion } from './settings.js';
import { jikanWant, okureK } from './k780_jikan.js';
import { MAWARI } from './pin_mawari.js';
import { K1501, OWARI_MIN, WARN_SEC } from './k1501_make.js';
import { onWay } from './k0101_mawari.js';   // 01/01：回り道を歩かせている組は、着くまで本人へ向け直さない

export const K1489 = globalThis.__k71off?.('k1489') === false;
export const K1491 = K1489 && globalThis.__k71off?.('k1491') === false;

const live = (g) => !!g && g.count > 2 && !g.routed && g.units.some((u) => u.alive && !u.fleeing);
const heads = (C) => { let n = 0; for (const g of C.groups || []) if (live(g)) n += g.count; return n; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function taskOf(rt, C, s) {
  if (C.k89) return C.k89;
  const lim = s.limit != null && Number.isFinite(s.limit) ? s.limit : null;
  let lose = lim != null ? Math.max(90, lim * 1.5) : s.noHardCap ? Infinity : s.kind === 'move' ? Math.max(240, (Number.isFinite(s.max) ? s.max : 100) * 1.5) : 420;
  if (K1501 && Number.isFinite(lose)) lose = Math.max(OWARI_MIN, lose);   // K1501：段が始まって四分より前には負けにしない（k1501_make.js）
  const dur = s.dur89 || (Number.isFinite(s.max) ? s.max - 35 : 60);
  return (C.k89 = { lim, lose: s.kind === 'hold' ? Math.max(lose, dur + 60) : lose, dur, t: 0, wait: 0, assist: 0, extra: 0, need: 0, near: 1e9, foeT: 0, foeNear: false });
}
// 本人へ向かわせるのは一度に一組だけ（二組に追われ続けると、下がって息を整える事もできない）
const call = (C, g, P) => { if (onWay(g) || g.focus || C.groups.some((q) => q?._k89f && q.focus && live(q))) return; g._k89f = true; g.focus = P; g.order = 'attack'; g.stay = false; g.seekRange = Math.max(g.seekRange || 0, 150); };
// 本人の手柄の数（討った＋刃を入れて味方が討った）
const got = (rt, C) => (rt.stats?.kills || 0) - (C.k0 || 0) + (C.k89?.assist || 0);
// 決めの数：寄せの一割半（二〜四人）。一度見せた数は変えない（kaito 11/9「分母が増えない」）
// 12/26 20:30 UTC クラウド今福の持ち主（K1497）：段に need89（人）を書いた戦だけ、決めの数をその人数にする（④の殿が三十六人でも四人討てば済み、五秒〜二十秒で〔済〕が出た）。書かない戦は前のまま
const needOf = (T, C) => T.need || (C.s?.need89 ? (T.need = C.s.need89) : 0) || (C.nTot ? (T.need = Math.max(2, Math.min(4, Math.round(C.nTot * 0.15)))) : 2);

// 段が済んだか。返り：'go'＝次の段へ ／ 'lose'＝負け ／ ''＝続ける。fin＝段そのものの済み（敵が尽きた・着いた）
// 12/29 K1756（金ヶ崎の最初の段：本人が峠道の下の斜面（高さ 2〜4m）に居て、札の相手が峠道の上（高さ 16〜17m）に二十 m 余りで立ち続けた。
//   塀が無いので四十 m 内の相手を「近い」と数え、下の「相手が前へ来ない時は一番近い寄せを本人へ向ける」救いと T.lone が出ず、何もしないまま 677 秒で負けた）：
//   高さの差が四 m を越える相手は「近い」に数えない（崖・急な斜面の上下は塀の向こうと同じ扱い）。何もしない本人が負けるのは前のまま（K1497）。?k1756h=0 で前
const K1756H = !/[?&]k1756h=0(&|$)/.test(globalThis.location?.search || '');
// 12/29 K1802 K1756-48（行き先の印に着いても何も起きない・12戦）：伏兵の出る歩きの段は、着いた後も本人が二人討つまで済まない（K1497）のに、
//   一番近い寄せを本人へ向ける手が歩きの段を外していて、着いた本人が百五十秒まで印の上で待った（箕作の物見の場 40秒）。着いた後の歩きの段も寄せを向ける。?k1756ar=0 で前
const K1756AR = !/[?&]k1756ar=0(&|$)/.test(globalThis.location?.search || '');
// 12/30 K1756（信貴山 天守下の曲輪・松永屋敷：17 本中 3 本が時切れ）：寄せが歩いて来る間は dt が 0 で渡る（行軍の猶予）。来ない相手の代わりの寄せがまた遠くから歩くので、
//   「誰も前へ来ない秒」（T.lone）まで二百五十秒 止まり続けた。負けの刻と上限の猶予はそのまま、T.lone だけは本当の秒 dtR で数える。?k1756ln=0 で前
const K1756LN = !/[?&]k1756ln=0(&|$)/.test(globalThis.location?.search || '');
export function taskStep(rt, C, s, el, dt, fin, more, dtR = dt) {
  if (!K1756LN) dtR = dt;
  const T = taskOf(rt, C, s), P = rt.player.u, p = P.pos;
  // 負けの刻は段ごとの一つだけ。段が動いている間に、戦全体の打ち切り（十八分）が先に来て急に負けないようにする（K1491。退き口：三十八人討って進めていた所で打ち切られた）
  if (Number.isFinite(T.lose)) rt.pacingBonus = Math.max(rt.pacingBonus || 0, rt.t + (T.lose - T.t) + 30 - (rt.def.pacingCap || 1080));
  // 段が二分半を超えて務めが足りない時は、段の敵を弱らせ（一突きで倒れる）、本人が刃を振っているそばで味方が討った分も数える（息切れのまま二〜八分討てず負けた。設楽原・高遠）
  if (P.swing) T.swT = rt.t;
  T.now = rt.t; C.me89 = P;
  T.soft = el > (rt.t > 800 ? 60 : 150) && s.kind !== 'move' && !T.ok;
  if (T.soft && !(T.softT > rt.t)) { T.softT = rt.t + 1; for (const g of C.groups || []) if (g) for (const u of g.units) if (u.alive && !u.name && u.hp > u.maxHp * 0.35) u.hp = u.maxHp * 0.35; }
  // 務めが足りたか
  // 戦ごとの済みの決め（敵のそばに居た秒など）も、相手が八秒より長く前に居た段では本人が一人は討ってから（有岡：討0で持ち場が次々済んだ）
  if (T.foeNear) T.met = (T.met || 0) + dt;
  const special = !!s.didMission?.(rt, C) && (s.kind === 'move' || (T.met || 0) < 8 || got(rt, C) >= 1);
  let ok = special, have = 0, want = 1, amb = false;
  // 呼んだ組が四十m 内に見えていても、塀や崖で十二m 内へ誰も来られない間は「来ない」と数える（稲葉山の中枢曲輪：三十m 上の十人と向き合ったまま九分）
  const stuckFoe = !T.foeNear || !T.foe12 && (C.groups || []).some((g) => { if (!g?._k89f || !live(g)) return false; if (g.focus === P) return true; const c = g.center(); return !!c && !!rt.army.wallBetween(c, g.team, p); });   // 息切れで控えさせている間も、塀の向こうの組は「来られない」と数える
  if (s.kind === 'fight') {
    want = el > 210 || rt.t > 800 ? Math.min(1, needOf(T, C)) : needOf(T, C);   // 十三分を過ぎた戦の終わりの段は一人で済む（稲葉山 23分）
     have = got(rt, C);   // 三分半を超えたら一人で済む（稲葉山：段々の上の敵へ一人しか届かず五分で負けた）
    // まだ来る寄せがある間は、最後の一人を残す（数が満ちたのに段が進まない、をしない）
    if (more && have >= want) have = want - 1;
    ok = ok || have >= want;
    // K1756-65：負けの刻の無い段（noHardCap）で、場に居るのに三分 誰も前へ来られない本人は、まだ一人も討っていなくても進める（負けも進みもせず永久に止まる。長島の堤）。?k1756mw=0 で前
    if (MAWARI && T.lose === Infinity && (T.lone || 0) > 180) { ok = T.noFoe = true; }
    if ((T.lone || 0) > 100 && (rt.stats?.kills || 0) > 0) { ok = T.noFoe = true; }   // それでも合わせて百秒 誰も前へ来なければ、この戦で討っている本人は済み
  } else if (s.kind === 'hold') {
    // 持ち場の輪（r＋20m）に居た秒。満ちても、本人が一人も討っていない間は最後の一割を残す（守りの最後は自分の手で）
    //   槍列が押し出して斬り合いの場が持ち場から外れた時（三方ヶ原：四十〜五十m 先で七百秒 戦い、守った秒が 0）は、段の敵と向き合っている間も守った秒に数える
    if (C.at && (dist(p, C.at) < (s.r89 || 14) + 20 || T.foeNear && dist(p, C.at) < 65)) T.ring = (T.ring || 0) + dt;
    // 本人が段の敵を一人討つごとに、守った秒が八秒進む（道の途中で斬り合っても無駄にしない）
    const kn = got(rt, C); if (kn > (T.kn || 0)) T.ring = (T.ring || 0) + 8 * (kn - (T.kn || 0)); T.kn = kn;
    want = Math.max(10, Math.round(T.dur * 0.5)); have = Math.min(want, T.ring || 0);
    if (have >= want && got(rt, C) < 1) have = want * 0.9;
    // 守る刻を満たし、寄せ直しても四十五秒 敵が前へ来ない時（崖の向こうで止まった組）は、この戦で一人でも討っている本人なら済み（稲葉山の町の出口：六分待った）
    if ((T.ring || 0) >= want && stuckFoe) T.lone = (T.lone || 0) + dtR;
    if ((T.lone || 0) > 45 && (T.extra > 0 || (T.dry || 0) > 30) && (rt.stats?.kills || 0) > 0) { T.noFoe = true; have = want; }
    ok = ok || have >= want;
  }
  else { const d = C.at ? dist(p, C.at) : 0;
    if (el > 180 && d < 35 && got(rt, C) >= 1) ok = T.reach = true;   // 三分たっても、行き先の手前で敵を討ちながら登れない本人（稲葉山の入口曲輪 六分半）
    if (!(T.d0 > d)) T.d0 = d || 1; have = C.arr ? 1 : Math.max(0, 1 - d / T.d0); ok = ok || !!C.arr || !!fin && (C.closeT || 0) >= 3;   // 段が自分で済みを出し、本人が場に居る（旗を立てる段は C.arr を付けない。長島の舟着場で千秒止まった）
    // K1497（kaito 12/25「走っただけでミッションクリア」）：途中で伏兵の出る歩きの段は、着いた後も本人が伏兵を二人（七十五秒たてば一人）討つまで済まない（真田丸の篠山の殿）
    if (C.groups?.length && !special) {
      if (C.arr) T.arrT = (T.arrT || 0) + dt;
      const k = got(rt, C); amb = !(k >= 2 || k >= 1 && T.arrT > 75);
      if (C.arr) { want = 2; have = Math.min(2, k); ok = !amb || T.arrT > 150;
        // 残りが崖の上の弓など、三十秒 前へ来ない時は、この戦で一人でも討っている本人なら待たせない
        if (stuckFoe) T.lone = (T.lone || 0) + dtR;
        if (amb && (T.lone || 0) > 30 && (rt.stats?.kills || 0) > 0) ok = true;
      }
    }
  }
  T.have = have; T.want = want; T.ok = ok; T.kind = amb && C.arr ? 'fight' : s.kind;

  // 味方に討ち切らせない：最後に残った組の数人は、本人が務めを果たすまで本人に残す（army_combat.js の kill が見る）
  const keepN = ok ? 0 : s.kind === 'fight' ? want - Math.min(want, got(rt, C)) + 2 : amb || s.kind === 'hold' && got(rt, C) < 1 ? 3 : 0;
  // 深手の手当てや息切れで下がる間（合わせて九十秒まで）は、ここで本人へ向かわせた組を控えさせる（残した敵が追い続け、手当てが永久にできなかった。桶狭間）
  const PL = rt.player, hurt = (T.hurt || 0) < 90 && (P.hp < P.maxHp * 0.5 && PL.treatmentLeft > 0 && !PL.bandaged || PL.sta < PL.maxSta * (T.back ? 0.6 : 0.25));
  if (hurt) T.hurt = (T.hurt || 0) + dt;
  if (hurt !== !!T.back) {
    T.back = hurt;
    for (const g of C.groups || []) if (g?._k89f) { if (hurt) { g.focus = null; g.order = 'hold'; } else if (live(g) && !onWay(g)) { g.focus = P; g.order = 'attack'; } }
  }
  if (keepN || T.kept) {
    // 組ごとに見る（塀の内の組が残っている間に、外で本人の前へ来た組が味方に討ち切られない）。一組だけ
    T.kept = false; let n = 0, pick = null;
    // K1756-65（12/29）：先に出た組を選ぶので、遠くで撃つ弓・鉄砲の二三人が「本人に残す組」になり、本人へ寄せた槍の組は着く前に味方が討ち切った（長島の堤：二十秒ごとに一組・本人の斬り 0）→ 歩いて来る組を先に選ぶ。?k1756mw=0 で前
    const can = (g) => live(g) && g.count <= keepN + 1 && dist(g.center(), p) < 150;
    if (MAWARI && keepN > 0) for (const g of C.groups || []) if (g && can(g) && g.units.some((u) => u.alive && u.type !== 'gun' && u.type !== 'bow')) { pick = g; break; }
    for (const g of C.groups || []) {
      const k = keepN > 0 && n < 1 && (!pick || g === pick) && can(g);
      g._k89 = C; g._k89keep = k;
      if (k) { n++; T.kept = true; g.noRout = true; g.morale = Math.max(g.morale || 0, 40); if (!hurt) call(C, g, P); }
    }
  } else for (const g of C.groups || []) if (g && !g._k89) g._k89 = C;

  // 守る段の印は、去って行く敵の組を追わず持ち場を指す（四人の組を追って二百五十m 離れ、守れずに終わった。三方ヶ原）
  if (s.kind === 'hold' && C.at && C.goal && dist(C.goal, C.at) > 60) C.goal = C.at;
  // 行き先の印：段の敵が味方を追って場から九十m より遠くへ行ったら、印は敵を追わず段の場を指す（印を追って千m 走らされた。関ヶ原の退き口の柏木の段）
  if (s.kind === 'fight' && C.at && C.goal) {
    // 場に居るのに敵が前へ来ない秒（合わせて百秒で、この戦で討っている本人は待たせない。金ヶ崎の峠道：十一分 敵が来なかった）
    if (stuckFoe && dist(p, C.at) < (K1756LN ? 70 : 60)) T.lone = (T.lone || 0) + dtR;
    const far = dist(C.goal, C.at) > 90;
    if (far && !C.viaOn) C.goal = C.at;   // viaOn：城の塀をよける道しるべ（二俣）を指している間は触らない
    if (!C.viaOn && far !== !!T.far) { T.far = far; if (far) rt.marker('dp', C.at, s.title || '持ち場', { h: 3 }); else C.marked = null; }
  }

  // 負けの刻：本人が場へ向かって寄っている間・寄せがまだ着かない間は進めない（合わせて百五十秒まで）
  if ((T.foeT -= dt) <= 0) {
    T.foeT = 0.5;
    const goal = C.goal || C.at, d = goal ? dist(p, goal) : 0;
    T.closing = d > 25 && d < T.near - 0.8; T.near = d;
    let f = false, fHigh = false;
    if (s.kind !== 'move' || amb) for (const g of C.groups || []) { if (!live(g)) continue; for (const u of g.units) if (u.alive && Math.abs(u.pos.x - p.x) < 40 && Math.abs(u.pos.z - p.z) < 40 && !rt.army.wallBetween(u.pos, u.team, p)) { if (!K1756H || Math.abs(u.pos.y - p.y) <= 4) { f = true; break; } fHigh = true; } if (f) break; }
    T.foeNear = f; T.foe12 = f && !!rt.army.nearestEnemy(P, 12, (o) => !o.fleeing && !o.noTarget && !o.isStruct && Math.abs(o.pos.y - p.y) < 3);
    // 塀や崖の向こうに居て、本人の前へ誰も来られない時（高原城の木戸破り：城の内の十八人と本人の間に道が無く、時だけが過ぎた）を数える
    T.dry = f || s.kind === 'move' || !C.at || dist(p, C.at) > 70 ? 0 : (T.dry || 0) + 0.5;
    // 持ち場に居るのに相手が四十m 内に一人も来ない間は、一番近い寄せを本人へ向かわせる（待つだけの任務にしない）
    // K1756H：高さの差で数えなかった相手（崖・急な斜面の上）が四十 m 内に居る時は、段の場からの距離によらず一番近い寄せを本人へ向ける
    if ((s.kind !== 'move' || K1756AR && amb && C.arr) && !f && el > 12 && (C.at && dist(p, C.at) < 44 || K1756H && fHigh || K1756AR && amb && C.arr)) {
      let b = null, bd = 150;
      for (const q of C.groups || []) { if (!live(q) || q.noAI || q._k712Walk) continue; const c = q.center(), e = c ? dist(c, p) : 1e9; if (e < bd) { bd = e; b = q; } }
      if (b && !hurt) call(C, b, P);
    }
  }
  const waiting = T.closing || (s.kind !== 'move' && !T.foeNear && C.at && dist(p, C.at) < 44);
  // K1501（kaito 12/25「すぐに敗北するのはよくわからない」）：遊び始め（途中から続けた時も）の三分は負けの刻を進めない
  //   本人が手を動かす分だけ戦が延びるので、十八分の打ち切りも四分延ばす（最後の段の途中で刻限に掛かった。日向の追撃）
  if (rt.flags.k89T0 == null) { rt.flags.k89T0 = rt.t; rt.pacingBonus = (rt.pacingBonus || 0) + 240; }
  const early = rt.t - rt.flags.k89T0 < 180;
  if (early) { /* 進めない */ } else if (hurt) { /* 手当ての間は進めない */ } else if (waiting && T.wait < 150) T.wait += dt; else if (!ok) T.t += T.foeNear ? dt * 0.5 : dt;   // 段の敵と向き合っている間は半分の速さ
  T.left = Number.isFinite(T.lose) ? Math.max(0, 1 - T.t / T.lose) : null;

  // K1501：持ち場に居た秒が満ちたのに、相手が前へ来ず一人も討てなかっただけの本人は負けにしない（高原城の本丸の前の守り。bot 1015秒）
  const held = K1501 && s.kind === 'hold' && (T.ring || 0) >= want;
  // 本人の六m 内に敵が来ない（石垣の上・人垣の奥）か、敵の前で何度も振っている本人は、討てなくても負けにしない。敵の前で何もしない本人だけが負ける（箕作・稲葉山）
  tried(rt, T, C.groups);
  // 務めが済んだのに段が閉じない時の抜け道：移る段は三分で認めた時すぐ、ほかも済みが合わせて九十秒続けば次へ（済みになると負けもせず進みもせず、六百秒止まった。稲葉山の入口曲輪）
  if (ok) T.okT = (T.okT || 0) + dt;
  if (T.reach && ok || ok && !more && !s.fin89 && (T.okT || 0) > 90) return 'go';
  if (T.t >= T.lose && !ok && s.kind !== 'move' && !idle(rt, T)) return 'go';
  if (T.t >= T.lose && !ok) return held || (s.kind === 'move' && (C.closeT || 0) >= 30) ? 'go' : 'lose';
  if (s.kind === 'fight') {
    // 12/26 段に fin89 が付いた fight（佐和山の宇多の段）は、段そのものの済み（fin）でだけ締める。付けない戦は前のまま
    if (T.noFoe && !s.fin89) return 'go';
    if (ok && !more && (fin || !s.fin89 && ((T.dry || 0) >= 6 || heads(C) <= (C.nTot || 0) * 0.7))) return 'go';   // 本人の手で決めの数に届き、寄せが半ば崩れた：残りは背を向ける（段の end が崩す）
    if (!ok && !more && (fin || (T.dry || 0) >= 18)) return 'more';   // 味方が崩し切った：本人の前へ残りの組を寄せる（b_depth.js が出す）
  } else if (s.kind === 'hold') {
    if (T.noFoe && el >= T.dur && !s.fin89) return 'go';
    if (ok && !more && (fin || !s.fin89 && el >= T.dur && ((T.dry || 0) >= 6 || heads(C) <= (C.nTot || 0) * 0.4))) return 'go';
    if (!ok && !more && (T.ring || 0) >= want && (fin || (T.dry || 0) >= 18)) return 'more';
  } else if (fin && ok) return 'go';
  else if (amb && C.arr && !heads(C)) return 'more';
  // 12/29 T7：物差し（15分÷段の数）より遅れている戦の討つ段は、本人の務めが済んでいれば縮めた上限（四割半まで）で次へ（k780_jikan.js okureK・七尾 1060〜1203 秒）
  if (s.kind === 'fight' && T.lim != null && ok && !more && !s.fin89 && el > T.lim * (T.okK ??= okureK(rt, C.t0))) return 'go';
  if (T.lim != null && el > T.lim) {
    if (ok && !more) return 'go';
    if (!T.push) { T.push = true; let b = null, bd = 1e9; for (const g of C.groups || []) if (live(g) && !g.focus && dist(g.center(), p) < bd) { bd = dist(g.center(), p); b = g; } if (b && !hurt) call(C, b, P); }   // 上限は達成でなく、寄せを強める合図
  }
  return T.t >= T.lose ? 'go' : '';
}

// 段の部品を使わない戦（筋書きの時計や味方の働きで段が進む戦）の関：key の段で本人が want 人討つまで false（次へ進ませない）。
//   gs＝その段の敵の組。残りが足りなくなったら味方には討たせず本人に残し、二十五秒進まなければ近い一組を本人へ向かわせる。
//   相手がもう居ない時は、一人でも討っていれば済み。誰も討っていなければ二十秒待って通す（進めなくなるのを防ぐ。段替わりの関 k1489_gate.js が次で受ける）。前の道（?k1489=0）はいつも true
// 段の始めの討ち取り k0 から本人が一人でも討っていれば済み。まだなら、ここで一人討つまで待つ
export const ownSince = (rt, key, k0, gs) => !K1489 || (rt.stats?.kills || 0) > (k0 || 0) || ownTask(rt, key, 1, gs);
// 12/29 K1848（姉川「渡って来る浅井勢を迎え撃て」の札が 0/9 → 0/3 → 1/6）：本人の務めの途中へ本人待ちの関（k1489_gate.js の g89）が割り込むと、務めを忘れて初めから数え直し、
//   決めの数まで変わった。割り込まれた務めは取っておき、戻った時は続きから（決めの数・残りの秒は同じ。関の間に討った分も数える）。?k1848=0 で前
const K1848T = !/[?&]k1848=0(&|$)/.test(globalThis.location?.search || '');
// K1756（12/29・田野の二つ目の段が 1500 秒まで進まない）：味方が討ち尽くして借りた代わりの組が、本人の所へ来られない（下知が hold に戻る・遠くで詰まる）と、
//   残りの数に入り続けて「誰も居ない」にならず、討ち 0 のまま永遠に待っていた。来ない組は下知を呼び直し、三十秒寄らなければ諦めて次の組を呼ぶ（三組まで・居なければ前からの道の通り）。
//   敵を足さない・消さない・本人の側に居る組（二十m 内）は諦めない。?k1756w=0 で前
const K1756W = !/[?&]k1756w=0(&|$)/.test(globalThis.location?.search || '');
const ownFar = (O, g, d, t) => {   // 借りた組が三十秒、三m も寄らず二十m より遠ければ true
  const w = O.far || (O.far = new Map()), q = w.get(g);
  if (!q || d <= 20 || d < q.d - 3) { if (q) { q.d = d; q.t = t; } else w.set(g, { d, t }); return false; }
  return t - q.t > 30;
};
export function ownTask(rt, key, want, gs) {
  if (!K1489) return true;
  const k = rt.stats?.kills || 0;
  let O = rt._own89;
  if (!O || O.key !== key) {
    const S = rt._own89S;
    if (K1848T && O && !String(O.key).startsWith('g89') && String(key).startsWith('g89')) rt._own89S = { O, at: rt.t, fin: O.ok };
    else if (S && !(String(key).startsWith('g89') && String(O?.key).startsWith('g89')) && S.O.key !== key) rt._own89S = null;   // 筋書きが次の務めへ移った：前の務めは忘れる
    if (O) ownEnd(O);
    if (K1848T && S && S.O.key === key) {
      const q = S.O, fin = S.fin, w = rt.t - S.at; rt._own89S = null;
      O = rt._own89 = { key, want: q.want, k0: q.k0, assist: q.assist, have: q.have, t0: q.t0 + w, at: rt.t, gone: null, scan: 0, ok: fin, was: new Map() };   // 済んだ務めは済んだまま（田野：満ちた後の関の割り込みで 0/6 から出直した）
    } else O = rt._own89 = { key, want: want > 1 ? jikanWant(rt, want) : 1, k0: k, assist: 0, have: 0, t0: rt.t, at: rt.t, gone: null, scan: 0, ok: false, was: new Map() };
  }
  if (O.ok) return true;
  want = O.want;   // 速すぎる戦だけ二倍まで増える（k780_jikan.js）
  const have = Math.min(want, k - O.k0 + O.assist);
  if (have > O.have) { O.have = have; O.at = rt.t; }
  // 七十五秒たっても足りない時は、一人でも討っていれば済み（討0のままでは進まない）
  if (O.have >= want || O.have > 0 && rt.t - O.t0 > 75) return ownEnd(O);
  if (rt.t < O.scan) return false;
  O.scan = rt.t + 0.5;
  const pl = rt.player, P = pl.u.pos;
  let n = 0, near = null, bd = 1e9;
  for (const g of O.more ? [...(gs || []), ...O.more] : gs || []) {
    if (!g || g.routed || O.no?.has(g)) continue;
    let m = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.invuln) m++;
    if (!m) continue;
    if (K1756W && O.more?.includes(g) && ownFar(O, g, dist(g.center(), P), rt.t)) { (O.no ||= new Set()).add(g); ownBack(O, g, O.was.get(g)); O.was.delete(g); if (O.called === g) O.called = null; O.gone = rt.t - 21; continue; }
    n += m; g._own89 = O;
    if (!O.was.has(g)) O.was.set(g, { noRout: g.noRout, aggro: g.aggro, seekRange: g.seekRange });
    const d = dist(g.center(), P); if (d < bd) { bd = d; near = g; }
  }
  O.keep = n <= want - O.have + 1;
  // 残した敵は、士気でも崩れさせない（味方が崩し切ると、誰も討たずに段が済んだ）
  if (O.keep) for (const g of O.was.keys()) if (!g.routed && !g.fleeSet) { g.noRout = true; g.morale = Math.max(g.morale || 0, 40); if (g.order === 'retreat') g.order = 'attack'; }
  if (!n) {
    O.gone ??= rt.t;
    if (O.have > 0) return ownEnd(O);
    if (rt.t - O.gone > 20) {
      // 味方が討ち尽くした：近くに別の敵が居れば、その組を相手にする（三度まで）。居なければ済み（有岡を歩くだけで二段抜けた）
      // ?death1227=1：残した敵も味方の刃で倒れるので、本人が一人も討っていない間は次の組を三十度まで・二百四十m 先からも本人へ寄せる（倒れない敵を置かずに「本人がやらないと進まない」を保つ）
      let b = null, d1 = D1227 ? 240 : 120;
      if ((O.more ||= []).length < (D1227 ? 30 : 3)) for (const g of rt.army.groups) {
        if (!g || g.team === pl.u.team || g.team > 1 || g.civ || g.people || g.routed || g.hidden || g.fleeSet || !g.count || O.more.includes(g)) continue;
        const c = g.center(), e = c ? dist(c, P) : 1e9;
        if (e < d1 && !rt.army.wallBetween(c, g.team, P) && g.units.some((u) => u.alive && !u.fleeing && !u.noTarget && !u.invuln)) { d1 = e; b = g; }
      }
      if (!b) return ownEnd(O);
      O.more.push(b); O.gone = null; O.at = rt.t - 30;
    }
  } else O.gone = null;
  // 息が切れた・深手の間は、本人へ向かわせた組を控えさせる（七人に追われ続けて息を整えられず、段が済まなかった）。控えるのは向かわせた組だけ
  const weak = O.weak ? pl.sta < 65 && rt.t - O.weak < 25 : pl.winded || pl.u.hp < pl.u.maxHp * 0.35;
  if (weak !== !!O.weak) {
    O.weak = weak ? rt.t : 0;
    const g = O.called;
    if (g && !g.routed) { if (weak) { g.focus = null; g.order = 'hold'; g.aggro = 2; } else { g.aggro = O.was.get(g)?.aggro ?? g.aggro; g.order = 'attack'; g.focus = pl.u; } }
    if (!weak) O.at = rt.t;
  }
  if (!weak && near && rt.t - O.at > 25 && bd > 12 && (!near.focus || K1756W && near === O.called && near.order !== 'attack')) {
    O.at = rt.t; O.called = near; O.pl = pl.u; near.focus = pl.u; near.order = 'attack'; near.stay = false; near.seekRange = Math.max(near.seekRange || 0, 150);
  }
  return false;
}
// 関が討たずに開いた時も、残した敵の印（崩れない・本人へ向かう）を外す（印が残ると敵が崩れず、段が八百秒終わらなかった。小牧の堀の前の田）
export function ownStop(rt, key) { const O = rt._own89; if (O && O.key === key && !O.ok) ownEnd(O); }
// 済んだら、向かわせた組と崩れない印を元へ戻す（戻さないと次の段まで本人を追い続けた）
function ownBack(O, g, w) {
  if (w) { g.noRout = w.noRout; g.aggro = w.aggro; g.seekRange = w.seekRange; }
  if (O.pl && g.focus === O.pl) { g.focus = null; if (g.order === 'hold') g.order = 'attack'; }
  if (g._own89 === O) g._own89 = null;
}
function ownEnd(O) {
  if (O.was) for (const [g, w] of O.was) ownBack(O, g, w);
  O.was = null; O.called = null;
  return (O.ok = true);
}

// 残す時は体力 1（前は一割半へ戻し、本人が削った分まで回復していた）。
// 味方の一撃で倒れる所：残しておく敵なら倒さず返す（true）。本人が先に刃を入れた敵は本人の手柄に数える
// 本人の働きの跡：敵が六m 内に居た秒 T.near6・その間に振った回数 T.tries（一秒に一度まで）
export function tried(rt, T, gs) {
  const P = rt.player.u;
  if (P.swing || P.thrust) T.swNow = true;
  if (rt.t < (T.trT || 0)) return;
  T.trT = rt.t + 1;
  let n = false;
  for (const g of gs || []) { if (!g || n) continue; for (const u of g.units) if (u.alive && !u.fleeing && Math.abs(u.pos.y - P.pos.y) < 3 && dist(u.pos, P.pos) < 6) { n = true; break; } }
  if (n) { T.near6 = (T.near6 || 0) + 1; if (T.swNow) T.tries = (T.tries || 0) + 1; }
  T.swNow = false;
}
// 何もしていないか：八回振っていれば働いた。敵が届く所へ来なかった時も、この戦で一人も討っていない本人（歩くだけ）は通さない
export const idle = (rt, T) => (T.tries || 0) < 8 && ((T.near6 || 0) >= 20 || !(rt.stats?.kills > 0));
const rt9 = (T, M, t) => T.now - (T.swT ?? -99) < 8 && dist(M.pos, t.pos) < 10;
// 12/26 21:30 UTC クラウド（持ち主 k02・紙 docs/specs/k1489_zombie_1226.md）：残した敵を味方が打ち続け、命1のまま立ち続けた（河田 act bot 2053-2『止められた倒しの呼び589』）。
//   止めた時は打った味方の的を外し、その敵を四秒その味方の的にしない（天王寺と同じ crowdSkip の印・本人の的選びは見ない）。?k1226zb=0 で前
const K1226ZB_OFF = /[?&]k1226zb=0\b/.test(globalThis.location?.search || '');
// 12/27 kaito 21時（docs/specs/death_root_1227.md・?death1227=1）：本人に残した敵を味方が囲んで打ち続ける絵（一人の敵に味方六人・倒れない）を出さない。
//   段の残り（_k89keep）は下の allyKill で倒れるようにした。こちらは持ち場の務め（_own89 の keep）で残す敵だけ：
//   残した敵の十m 内の味方は皆その敵から十五秒 手を引き（ほかの敵へ向かう）、残した敵は本人へ向かう。倒れない敵が味方の輪の中に立ち続けない
const D1227 = /[?&]death1227=1(&|$)/.test(globalThis.location?.search || '');
function keepFor(t, src, army) {
  t.hp = Math.max(1, D1227 ? Math.min(t.hp || 0, (t.maxHp || 1) * 0.35) : 1);
  if (D1227 && army?.forNear && t.pos && !(t._d27T > army.time)) {
    t._d27T = army.time + 2;
    army.forNear(t.pos.x, t.pos.z, 10, (o) => { if (o.alive && !o.isPlayer && o.team === src.team && !o.mounted) { o.crowdSkip = t; o.crowdSkipT = army.time + 15; if (o.target === t) { o.target = null; o.watch = null; o.atk = null; o.aiT = 0; } } });
    const me = army.playerUnit; if (me?.alive && !t.fleeing) { t.target = me; t.aiT = 0; }
  }
  if (!K1226ZB_OFF && army && !src.mounted) { src.crowdSkip = t; src.crowdSkipT = (army.time || 0) + 4; if (src.target === t) src.target = null; src.watch = null; src.aiT = 0; }
  return true;
}
export function allyKill(t, src, army) {
  const g = t.group, C = g?._k89;
  if (!src || src.isPlayer || src.team === t.team) return false;
  const O = g?._own89;
  if (O && !O.ok) {
    if ((t.heroDmg || 0) > 0) O.assist++;
    else if (D1227 && !t.name) { /* 持ち場の務めで残す名の無い敵も倒れる。次の組は ownTask が寄せる */ }
    else if (O.keep || t.type === 'busho' && t.name && O.want === 1) return keepFor(t, src, army);
  }
  if (!C) return false;
  const T = C.k89, M = T?.soft && C.me89;
  if (M && rt9(T, M, t)) { T.assist++; return false; }
  // ?death1227=1：段の残りの名の無い敵は命1で残さず、味方の刃でも倒れる。本人の務めが足りない間は、段の「残りの寄せ」（taskStep の 'more'→b_depth.js task89More）が本人の前へ次の組を寄せる
  //   （本人が一人も討っていない間は負けの刻まで三十度・討っていれば三度）。倒れない敵を置かずに「本人がやらないと進まない」を保つ
  if (g._k89keep && !t.name && D1227) { if ((t.heroDmg || 0) > 0 && C.k89) C.k89.assist++; return false; }
  if (g._k89keep && !t.name) return keepFor(t, src, army);
  if ((t.heroDmg || 0) > 0 && C.k89) C.k89.assist++;
  return false;
}

// ---------------- 右上の札の進み（K1491） ----------------
// 上の段＝本人の働き（数と満ちる帯）・下の段＝負けまでの残り（減る帯。三割を切ると朱で脈打つ）。負けの決めと同じ数（taskStep の T）だけを見せる
let el = null;
function make(root) {
  const st = document.createElement('style'); st.id = 'k1491-css';
  st.textContent = `
#k1491{display:block;margin-top:5px;pointer-events:none}
#k1491[hidden]{display:none}
#k1491 .r{display:flex;align-items:center;gap:7px;height:16px}
#k1491 .r[hidden]{display:none}
#k1491 b{min-width:26px;font:800 14px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#ffd976;text-align:right}
#k1491 svg{width:13px;height:14px;margin:0 6px 0 7px;flex:none;fill:none;stroke:#e9e0cb;stroke-width:1.6;stroke-linejoin:round}
#k1491 u{position:relative;flex:1;min-width:84px;height:7px;border-radius:2px;background:#3a3429;overflow:hidden;text-decoration:none}
#k1491 u i{position:absolute;inset:0;background:#e6bd55;transform-origin:left center;transform:scaleX(0);transition:transform .25s linear}
#k1491 .t u{height:5px}#k1491 .t u i{background:#e9e0cb}
#k1491.danger .t u i{background:#e8432a}#k1491.danger svg{stroke:#ff6a4d}
#k1491.danger .t u,#k1491.danger .t svg{animation:k1491p 1s ease-in-out infinite}
@keyframes k1491p{50%{opacity:.5}}
#k1491 .s{min-width:0;color:#ff8a70}#k1491 .s:empty{display:none}
#k1491 .g.hit b{animation:k1491h .4s ease-out}#k1491 .g.hit u{animation:k1491f .4s ease-out}
@keyframes k1491h{25%{transform:scale(1.6);color:#fff}}
@keyframes k1491f{20%{box-shadow:0 0 0 2px #fff3c4,0 0 12px #ffd976}}
#k1491.still *,#k1491.still .t *{animation:none!important;transition:none!important}
@media (max-height:500px){#k1491{margin-top:2px}#k1491 .r{height:13px}#k1491 b{font-size:13px}}
#k1491.danger .t{height:22px}#k1491 .t .s{font-size:22px;color:#ff8a70}`;
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'k1491'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="r g"><b></b><u><i></i></u></div><div class="r t"><svg viewBox="0 0 13 14"><path d="M2 1h9M2 13h9M3 1c0 4 7 8 7 12M10 1c0 4-7 8-7 12"/></svg><u><i></i></u><b class="s"></b></div>';
  root.appendChild(el);
}
const fill = (i, v) => { const w = v.toFixed(3); if (i._w !== w) { i._w = w; i.style.transform = `scaleX(${w})`; } };
const capOf = (rt) => (rt.def.pacingCap || 1080) + (rt.pacingBonus || 0);
// 今の進み：{ have, want, num（数で見せる）, left（負けまでの残り 0〜1・無ければ null） }
export function taskNow(rt) {
  const w = rt._k780?.warn;   // K1501：何もしないまま段が替わった時の前触れ（k780_guard.js）。帯は朱・秒の数
  if (w) return { ...taskNow0(rt), left: 0.3 * Math.max(0, w.left) / WARN_SEC, sec: w.left };
  return taskNow0(rt);
}
function taskNow0(rt) {
  // K1501：負けの札が出ている間は、負けた時の数のまま（帯が満ちに戻り、時が尽きた訳と食い違った）
  const E = K1501 && rt.retryOpen && rt.tracker?.main === false ? rt.flags?.k1501End : null;
  if (E) return { have: E.have, want: E.want, num: E.kind === 'fight', left: 0, sec: 0 };
  const D = rt.flags?.dp, C = D?.on ? D.cur : null, T = C?.k89;
  const cap = rt.def.pacingWait?.(rt) ? null : Math.max(0, 1 - (rt.t || 0) / capOf(rt));   // 段の無い所は戦の打ち切り（battle_pacing.js の十八分）
  const O = rt._own89;
  const G = rt._g89;   // 本人が討つまで筋書きを止めている間（k1489_gate.js の四分）
  if (G?.on && O) return { have: O.have, want: O.want, num: true, left: G.left / (G.sec || 240), sec: G.left };
  if (!T && O && !O.ok) return { have: O.have, want: O.want, num: true, left: cap, sec: cap == null ? null : capOf(rt) - rt.t };
  if (!T || T.want == null) return { have: 0, want: 0, num: false, left: cap, sec: cap == null ? null : capOf(rt) - rt.t };
  const left = T.left == null ? cap : cap == null ? T.left : Math.min(T.left, cap);
  const sec = Math.min(T.left == null ? Infinity : T.lose - T.t, cap == null ? Infinity : capOf(rt) - rt.t);
  return { have: T.have, want: T.want, num: T.kind === 'fight', left: T.ok ? null : left, sec };
}
// 12/27 F84 ?f84dom=1：題へ戻った時、帯が覚えている前の段（_C→me89→本人の隊→戦）を外す。帯の節は次の戦でも使い回すので、残すと前の戦が丸ごと残った（ヒープの写しの保持の道）
export function taskHudDrop() { if (el) { el._C = null; el._have = 0; } }
export function taskHud(rt, root) {
  if (!K1491 || !root) return;
  if (!el || !el.isConnected) { if (el) el.remove(); document.getElementById('k1491-css')?.remove(); make(root); }
  // 札が目標の一行（goal-mode）の間は .pg-goals の外の物が全部隠れるので、その中へ入れる
  const box = root.classList.contains('goal-mode') ? root.querySelector(':scope > .pg-goals') || root : root;
  if (el.parentNode !== box || box.lastElementChild !== el) box.appendChild(el);
  const show = !rt.over && !rt.def.town && !rt.def.dojo && !rt.flags?.ending && !rt.flags?.beforeWar && rt.player?.u?.alive;
  if (el.hidden !== !show) el.hidden = !show;
  if (!show) return;
  const N = taskNow(rt), g = el.firstChild, t = el.lastChild, C = rt.flags?.dp?.cur;
  const has = N.want > 0;
  if (g.hidden !== !has) g.hidden = !has;
  if (has) {
    const v = Math.max(0, Math.min(1, N.have / N.want)), txt = N.num ? `${Math.min(N.have, N.want)}/${N.want}` : '';
    if (g.firstChild.textContent !== txt) g.firstChild.textContent = txt;
    fill(g.lastChild.firstChild, v);
    // 本人の手で数が進んだ：数が跳ね、短い音
    if (el._C === C && N.num && N.have > el._have) { g.classList.remove('hit'); void g.offsetWidth; g.classList.add('hit'); sfx(N.have >= N.want ? 'merit' : 'obj', N.have >= N.want ? 0.9 : 0.5); }
    el._C = C; el._have = N.have;
  } else el._C = null;
  const no = N.left == null;
  if (t.hidden !== no) t.hidden = no;
  if (!no) fill(t.children[1].firstChild, N.left);
  const danger = !no && N.left <= 0.3;
  // 残り三割からは、あと何秒かの数も出す（K1501「負けの前に知らせる」）
  const sTxt = danger && Number.isFinite(N.sec) ? String(Math.max(0, Math.ceil(N.sec))) : '';
  if (t.lastChild.textContent !== sTxt) t.lastChild.textContent = sTxt;
  if (danger && !el._d) sfx('taiko', 0.5);
  if (el._d !== danger) { el._d = danger; el.classList.toggle('danger', danger); }
  const still = !!reduceMotion(); if (el._s !== still) { el._s = still; el.classList.toggle('still', still); }
}
