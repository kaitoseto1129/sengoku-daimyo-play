// ======================================================================
// 姉川の戦い　終わりの段「野村への追い討ち」（12〜15分。docs/oda15_plan_1108.md の 9）
// - 北岸の殿を崩した後、すぐに勝ちにせず、野村の浅井本陣へ追い討つ（大規模追撃）。長政の本陣は小谷の方へ退いていく。
// - 追う途中、浅井の遠藤直経（喜右衛門）が首を提げて味方に紛れ、信長の本陣を狙う（姉川の名高い話）。主人公が止める。
//   味方が討った時も、主人公がその場まで進んで止めた事を確かめる。
// - 済んだら本の締め（anegawa.ending：法螺貝・横山城の戦後）へ渡す。余韻は削らない。
// ======================================================================
import { sfx } from '../audio.js';
// 12/28 K1756-67（文句表 姉川：任務6「遠藤直経を止めよ」は、本人が何もしなくても 768 秒の台詞「遠藤は旗本に阻まれて退いた」で済む＝K1497・K780 の禁止）：
//   六十秒の抜けは、本人が遠藤の段に入ってから一人でも討つか遠藤に刃を入れた時だけ。何もしない本人は百八十秒で初めて抜ける（詰ませない）。?k1756o1=1 の時だけ
const K1756O1 = !/[?&]k1756o1=0(&|$)/.test(globalThis.location?.search || '');

export const MISSIONS = ['野村の浅井本陣へ追い討て', '信長の首を狙う遠藤直経を止めよ'];

// ctx：{ enemyGroup, allyGroup, dress, AZAI, AZAI_FLEE, ending(), HQ, nomura }
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.aneTsui) return;
  // 二の手の跡を本陣と呼ばず、布陣と同じ野村の本陣まで追う。
  const DEST = ctx.nomura;
  const S = F.aneTsui = { k: 0, t0: rt.t, done: false, at: DEST };
  const live = () => !F.ending && !rt.over && rt.player?.u?.alive;
  rt.marker('aneNomura', DEST, '野村');
  // 段が破られた時に備えた追い手も野村まで同行し、本人だけを先へ行かせない。
  for (const g of [F.mori, F.shibata, F.inaba, F.kino, F.vanguard, F.chase]) if (g && g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
    g.order = 'move'; g.dest = { x: DEST.x + (Math.random() - 0.5) * 20, z: DEST.z + 8 };
    g.onArrive = (q) => {
      if (!live() || S.done || q.order !== 'move' || q.routed || !q.count) return;
      q.order = 'attack'; q.seekRange = 40;
    };
  }
  // 浅井の後ろの手は崩れて北西（小谷）へ。長政の本陣も旗を巻いて退く
  try {
    F.azDA?.[0]?.m.rout?.({ hideAfter: 30 });
    F.azDA?.[2]?.m.rout?.({ hideAfter: 30 });
    F.azDA?.[1]?.m.moveTo(-60, -205, 70);
  } catch (e) { /* 遠景が無くても進む */ }
  // 長政の旗本と馬廻りも本陣を捨てて小谷へ退く（「本陣はもぬけの殻」と合わせる。陣幕の前で本人を止めない）。
  for (const g of rt.army.groups) if (g.team !== rt.player.u.team && g.count && !g.routed && (g === F.aneHata || g.units.some((u) => u.alive && u.isTaisho === 'b'))) {   // F.aneHata：野村の陣幕の奥の長政の旗本（b_anegawa.js aneHatamoto・youken D1）
    g.stay = false; g.guard = false;
    g.noRout = false; g.order = 'retreat';
  }
  try { sfx('horagai', 0.8); } catch (e) { /* 音が無くても進む */ }
  rt.say('森可成', '浅井は総崩れじゃ！　野村の長政の本陣まで追い討て！', 4);
  rt.after(9, () => live() && !S.done && rt.say('足軽', '長政の馬印が退いていくぞ！　小谷の方じゃ！', 3));

  function endo() {
    if (S.k !== 0.5 || S.done || !live()) return;
    // 空の隊で「遠藤を止めた」と果たさない。七人の枠が空いてから出す。
    // 11/16 owner-3（bot：野村の12歩前まで来て1260秒の打ち切り）：枠が三十秒空かなければ遠藤を出さず、追い討ちを締める。
    S.endoWaitFrom ??= rt.t;
    if (!ctx.canDeploy(4)) { if (rt.t - S.endoWaitFrom > 30) { S.k = 1; S.noEndo = true; return close(); } rt.after(1, endo); return; }
    S.k = 1; S.endoT = rt.t; S.endoK0 = rt.stats?.kills || 0;
    rt.unmark('aneNomura');
    const p = rt.player.u.pos;
    const from = { x: p.x - 26, z: p.z - 18 };
    const g = ctx.enemyGroup(rt, { faction: 'azai', name: '遠藤直経の手', anchor: from, facing: Math.PI, fleeDir: ctx.AZAI_FLEE, aggro: 24, width: 8, morale: 100, noRout: true, speed: 3.6 },
      // 11/18 夜50-16（act bot 0930：追い討ちの末に遠藤の手七人に囲まれ、四割の一太刀でも674秒で倒れた）：首を提げて紛れ込む小勢なので、供は侍一・足軽二に
      ctx.dress([{ type: 'busho', n: 1, o: { name: '遠藤直経', hat: 'kabuto', haori: 0 } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }], ctx.AZAI));
    S.g = g; S.u = g.units.find((u) => u.name === '遠藤直経') || g.units[0];
    // 11/18 クラウド k365-cloud-13（act bot：遠藤の手七人に囲まれ、遠くの備と二方から削られて706秒で倒れた）：首を提げて紛れる小勢なので一太刀を六割に
    if (g) g.dmgMult = 0.6;
    // 11/18 夜50-16（act bot 0605：遠藤の手七人に囲まれ、本人が二十一秒で八度斬られ712秒で倒れた）：本人へ当たる時だけ四割に
    if (g) g.dmgMultPlayer = 0.4;
    // 側近が止めた場合も討死させる。共通の手傷退場に入ると、生存したまま
    // 攻撃対象から外れ、討死を待つ最後の任務が終わらなくなる。
    if (S.u) {
      const u = S.u;
      u.allyOk = true;
      u.onWound = (src) => {
        if (!u.alive) return;
        u.invuln = false; u.hp = 0;
        rt.army.kill(u, src);
      };
    }
    // 首を提げて南の本陣へ紛れ込む
    // 11/16 owner-3（bot：遠藤が南の本陣へ遠ざかり、北岸で斬り合う本人が追いつけず1260秒の打ち切り）：
    //   本陣へ向かう道の上で、まず本人のすぐ南（六歩）へ寄せてから斬り合う。本陣を狙う向きと台詞は変えない。
    g.order = 'move'; g.dest = { x: p.x + 2, z: p.z + 6 };
    g.onArrive = (q) => {
      if (!live() || S.done || S.k !== 1 || q.order !== 'move' || q.routed || !q.count) return;
      q.order = 'attack'; q.seekRange = 30;
    };
    // 11/18 K358 クラウド（act bot：遠藤の手が号令 move のまま本人の脇で立ち、1260秒の打ち切り）：八秒で着いた事にして斬り合う。
    rt.after(8, () => { if (live() && !S.done && S.k === 1 && g.order === 'move' && g.onArrive) g.onArrive(g); });
    // 行き先と同じ判定で、戦闘不能や退却後に攻撃の印を残さない。
    rt.marker('aneEndo', () => (endoTarget(S) ? { x: S.u.pos.x, z: S.u.pos.z } : null), '遠藤直経', { red: true, group: g });
    rt.say('竹中久作', 'あれは遠藤喜右衛門！　首を提げて味方に紛れ、殿の本陣を狙う気じゃ！', 4);
    rt.after(4.5, () => {
      // 討死の現場へ向かっている間も段は続くため、段の未達成だけで古い下知を出さない。
      if (!live() || S.done || !endoTarget(S)) return;
      rt.say('森可成', '討て！　本陣へ行かすな！', 2.6);
    });
    try { sfx('taiko', 1); } catch (e) { /* 音が無くても進む */ }
  }

  S.tick = () => {
    if (S.done || !live()) return;
    const p = rt.player.u.pos;
    const dd = Math.hypot(p.x - DEST.x, p.z - DEST.z);
    // 本陣の陣幕（30×24）の内に入れば着いた（真ん中は陣幕と旗本で塞がり、bot が囲みの中で止まった 11/10）。
    // 退く旗本に阻まれ陣幕の前で止まる時（11/10 関所：二十六歩手前で八分）は、九十秒で四十歩の内も着いた扱い。
    // 遠くで待つだけでは野村への追撃を飛ばさない。
    const late = rt.t - S.t0, near = dd < 20 || late > 90 && dd < 40 ||
      // 11/18 夜50-16（act bot 1086秒：退く浅井の残兵と斬り結び続け、野村の八十三歩手前で三百五十秒止まった）：
      //   追い討ちを始めて二分半、本陣から百歩の内まで追えば、長政が退いた跡に着いた扱い。四分で残りの道も締める（十五分の構成に収める）
      late > 150 && dd < 100;   // 12/11 kaito 17：本人が野村へ向かわないまま四分で着いた事にはしない（late > 240 を外した）
    if (S.k === 0 && near) {
      rt.award((t) => t.side.push('野村の浅井本陣まで追い討った'), '野村まで追い討った', DEST);
      rt.say('組頭', '本陣はもぬけの殻じゃ。長政は小谷へ逃げたか……', 3.5);
      rt.after(5, () => endo());
      S.k = 0.5;
    }
    if (S.k === 1) {
      // 時計で遠藤を討たず、実際の戦闘を待つ。遠い味方の討ち取りだけで勝ちにしない。
      // 11/16 owner-3：遠藤が本人の十二歩の外で討たれると締まらなかった。四十歩の内なら締める（遠い味方だけの討ち取りでは締めない）。
      if (S.u && !S.u.alive && Math.hypot(p.x - S.u.pos.x, p.z - S.u.pos.z) < 40) return close();
      // 11/18 K358 クラウド：遠藤に届かないまま（川・旗本の陰）六分立った。六十秒で討てなければ、遠藤は旗本に阻まれて退き、追い討ちを締める。
      // 12/11 kaito 17：遠くで立っているだけでは締めない（遠藤の三十m 内にいる時だけ）
      //   （遠藤の手を本人へ向け直すと、深手で下がる本人が手当てと寄せを繰り返し三百三十秒閉じなかった＝向け直さない。百八十秒の抜けは六十 m 内）
      const fought = !K1756O1 || (rt.stats?.kills || 0) > (S.endoK0 || 0) || S.u && S.u.hp < S.u.maxHp, late = K1756O1 && rt.t - S.endoT > 180;
      const dE = S.u ? Math.hypot(p.x - S.u.pos.x, p.z - S.u.pos.z) : 1e9;
      if (rt.t - S.endoT > 60 && S.u && (fought && dE < 30 || late && dE < 60)) { S.noEndo = true; rt.say('森可成', '遠藤は旗本に阻まれて退いた。本陣は無事じゃ！', 3.4); return close(); }
    }
  };

  function close() {
    if (S.done) return;
    S.done = true; S.k = 2;
    rt.unmark('aneEndo');
    if (S.g && !S.g.routed) { S.g.noRout = false; S.g.morale = 0; S.g.order = 'retreat'; }
    if (!S.noEndo) {
      rt.award((t) => { t.side.push('遠藤直経を止めた'); t.special = { label: '遠藤直経を止めた', pts: 15 }; }, '遠藤直経を止めた');
      rt.say('竹中久作', '遠藤喜右衛門、ここに果てたり！', 3.6);
    }
    rt.after(4, () => live() && rt.say('森可成', '浅井は小谷へ退いた。追い討ちはここまでじゃ', 3.4));
    rt.after(8, () => live() && ctx.ending());
  }
}

export function stageOf(rt) {
  const S = rt.flags.aneTsui;
  if (!S) return null;
  return S.k >= 1 ? 1 : 0;
}

// 命が尽きて倒れる途中や深手の者へ、攻撃の印と打ち込みを残さない。
function endoTarget(S) {
  const u = S.u, g = S.g;
  return !!u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed &&
    !u.woundOut && !u.rearWound && !u.noTarget && !u.fleeing &&
    !g?.routed && g?.order !== 'retreat' && g?.order !== 'flee';
}

export function pin(rt, q) {
  const S = rt.flags.aneTsui;
  if (!S) return undefined;
  // 遠藤を止めてから締めの下知までの八秒も、集合する現場を残す。
  // 攻撃の印へ戻さず、前の渡河地点へも案内を戻さない。
  if (S.done) {
    const at = S.u?.pos || S.at;
    q.unit = null; q.enemy = false; q.x = at.x; q.z = at.z;
    q.r = q.hide = 8; q.always = true;
    return q;
  }
  if (S.k >= 1 && endoTarget(S)) { q.unit = S.u; q.enemy = true; q.x = S.u.pos.x; q.z = S.u.pos.z; q.r = q.hide = 2; return q; }
  if (S.k >= 1 && S.u) { q.unit = null; q.enemy = false; q.x = S.u.pos.x; q.z = S.u.pos.z; q.r = q.hide = 8; return q; }
  if (S.k < 1) { q.x = S.at.x; q.z = S.at.z; q.r = 8; q.hide = 8; return q; }
  return undefined;
}

// bot：野村へ進み、遠藤直経へ向かう。返り値 true で動きを決めた
export function bot(b, goTo, p, inp, strike) {
  const S = b.flags.aneTsui;
  if (!S || S.done) return !!S;
  const u = p.u;
  if (S.k >= 1 && S.u && !endoTarget(S)) { goTo(p, inp, S.u.pos.x, S.u.pos.z, 8); return true; }
  if (S.k >= 1 && endoTarget(S)) {
    const e = S.u, d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 刀へ持ち替えても、届かない二メートルで止まらない。
    const approach = (p.weapon === 'sword' ? 1.9 : 2.8) * 0.85;
    if (d > approach) goTo(p, inp, e.pos.x, e.pos.z, approach);
    else strike(p, inp, e, d);
    return true;
  }
  if (S.k === 0) { goTo(p, inp, S.at.x, S.at.z, 4); return true; }
  return true;
}
