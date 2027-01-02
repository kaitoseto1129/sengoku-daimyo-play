// k1228_owari.js … 戦の終わりの共通の決まり「決着の関所」（kaito 12/27「突然ゲームが終わったらおかしい。城を攻めに行ったら城の中に敵がいないで、
//   攻めてる途中で終わった。終わりも考えないといけない」・docs/specs/owari_1228.md）。?k1228end=0 で前。
// 勝ちは全部 battle.js の finish を通る。その一か所で、結果の札へ進む前に次の二つを確かめる（戦ごとには書かない）：
//   ① 最後の一手：筋書きの締めでない勝ち（大将が討たれた・止めておいた勝ちが最後の段に入って放たれた・目標が全部済んだ）が立った時、
//      本人が四十秒より長く敵に一太刀も当てておらず、四十m の内に立つ敵も三人に満たなければ（＝敵の居ない所で急に勝つ）、まだ決着にしない。最後まで残る敵（城攻めは本丸の守り手）が出て、本人がそれを退けてから締める
//      （k780_jikan.js の逆寄せを一波だけ・十二分を過ぎていても・信長で出陣でも）。開城・包囲で降る城（castle_fall_data の fate が surrender・siege）と退き口の戦は除く。
//   ② 決着の場面：筋書きの締め（scriptedEnd）の勝ちで、本人の四十m の内に敵がまだ立って斬り合っていれば、その組を総崩れにして背を向けさせ、
//      逃げる所を七秒（逃げ散れば四秒）見せてから結果の札へ（筋書きでない勝ちは battle.js の closingScene が同じ事をする）。
import { DUTY } from './victory_card.js';
import { fallSpec } from './castle_state.js';
import { jikanHold } from './k780_jikan.js';

const OFF = typeof location !== 'undefined' && /[?&]k1228end=0(&|$)/.test(location.search);
const IDLE = 40, NEAR = 40, SHOW = 7;
const QUIET = new Set(['surrender', 'siege']);   // 開城・包囲で降る城：最後は斬り合いでなく見届け（城主が落ちる城 escape は力攻めで取るので除かない。箕作：敵 0・止 117 秒で落城へ進んでいた）

function st(rt) { return rt._k1228 || (rt._k1228 = { t0: rt.t || 0, hitN: rt.playerHitN || 0, hitT: rt.t || 0, log: [] }); }
function skip(rt) { const d = rt?.def; return OFF || !d || d.dojo || d.town || d.tutorial || d.k1228Off || DUTY.has(d.key) || !rt.player?.u; }

// 本人の近くで、まだ立って斬り合う敵（逃げる・崩れた・降った・座る・討てない者は数えない）
function fighting(rt) {
  const P = rt.player.u, me = P.team, gs = new Set(); let n = 0, m = 0;
  rt.army.forNear(P.pos.x, P.pos.z, NEAR, (o) => {
    if (!o.alive || o.gone || o.team === me || o.civ || o.isStruct || o.type === 'dummy' || o.fleeing || o.dying || o.woundOut || o.noTarget || o.yielded || o._crouch) return;
    const g = o.group;
    if (!g || g.routed || g.winRout || g.peaceful || g.civ) return;
    if (Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) > NEAR) return;
    m++; gs.add(g);   // 近くに立つ組（斬り合っていなくても、総崩れの時は一緒に背を向ける）
    if ((o.target && o.target.alive) || g.order === 'attack') n++;
  });
  return { n, m, gs };
}

// 戦が自分の締めの前に逆寄せ（k780_jikan.js jikanBefore）を本人に退けさせた時に呼ぶ：①の「最後の一手」はもう済んだ物として重ねて出さない（②の決着の場面は前の通り）。
//   01/01 iMac JPjoy 五十九本目（有岡 ?k0101oj：逆寄せ→官兵衛の迎えと余韻 120 秒→締め で、余韻の間 本人が刃を当てないので「本丸の守り手」の一波 52 秒がもう一度出た）
export function owariLastDone(rt) { if (!skip(rt)) st(rt).last = true; }

// battle.js の update から毎コマ。本人が最後に敵へ当てた時を覚え、決着の場面を回す
export function owariTick(rt) {
  if (skip(rt) || rt.over) return;
  const S = st(rt);
  if ((rt.playerHitN || 0) !== S.hitN) { S.hitN = rt.playerHitN || 0; S.hitT = rt.t; }
  const H = S.hold;
  if (!H) return;
  if (rt.t >= H.until || (rt.t >= H.from + 4 && fighting(rt).n === 0)) {
    S.hold = null; S.done = true; S.end = rt.t;
    S.log.push(`${rt.t | 0}:場面了`);
    rt.tracker.main = true;   // 場面の間に来た負けの知らせ（打ち切りなど）で勝ちの印を落とさない
    rt.finish(H.info, H.delay);
  }
}

// battle.js の finish から。true＝まだ結果へ進めない
export function owariHold(rt, info, delay) {
  if (skip(rt) || rt.over || info.down || rt.tracker.main !== true || !rt.player.u.alive) return false;
  const S = st(rt);
  if (S.hold) return true;            // 決着の場面の間に来た勝ち負けの知らせは受けない
  if (S.done || rt._closing || rt._fall) return false;
  const fate = fallSpec(rt)?.fate, idle = rt.t - S.hitT, F = fighting(rt);
  // ① 最後の一手（近くに敵が三人以上立っている時は出さない。その敵は battle.js の締めの場面が総崩れにする）
  if (!S.last && !info.scriptedEnd && !info.timeUp && !info.capture && !QUIET.has(fate) && idle > IDLE && F.m < 3) {
    S.last = true;
    if (jikanHold(rt, info, delay, { last: true, name: fate ? '本丸の守り手' : '最後まで残る敵', say: fate ? '待て、まだ城は落ちておらぬ。本丸の守り手が打って出るぞ' : '待て、まだ決着は付いておらぬ。残る敵が取って返して来るぞ' })) {
      S.why = '最後の一手'; S.log.push(`${rt.t | 0}:最後の一手（止${idle | 0}秒・近くの敵${F.m}）`);
      return true;
    }
  }
  if (!S.last && !info.scriptedEnd && idle > IDLE && F.m >= 3) S.log.push(`${rt.t | 0}:止${idle | 0}秒・近くの敵${F.m}（斬り合う${F.n}）→締めの場面へ`);
  // ② 決着の場面
  if (info.scriptedEnd && !info.timeUp) {
    if (F.n >= 3) {
      for (const g of F.gs) { g.noRout = false; g.morale = 0; g.winRout = true; g.focus = null; }
      S.hold = { from: rt.t, until: rt.t + SHOW, info, delay };
      S.why = S.why ? S.why + '・決着の場面' : '決着の場面'; S.log.push(`${rt.t | 0}:総崩れ${F.n}人`);
      rt.player.u.invuln = true;
      return true;
    }
  }
  S.done = true; S.end = S.end ?? rt.t;
  return false;
}
