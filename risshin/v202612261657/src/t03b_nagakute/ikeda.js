// ======================================================================
// 小牧・長久手 二　仏ヶ根の段の後半「池田勝入様の旗本へ駆けつける」（9〜12分）
//   森長可が撃たれた後、池田元助の先手が崩れ、恒興の旗本が赤備えと金扇の旗本に囲まれる。
//   主人公は恒興の旗本へ駆けつけるが、救いは間に合わない（着いて二十秒ほどで恒興が討たれる。戻らない）。
//   その後「羽柴軍を退かせよ」へ（⑦細ヶ根）。
// ======================================================================
const K1226IK = !/[?&]k1226ik=0(&|$)/.test(globalThis.location?.search || '');
const K1226IA = !/[?&]k1226ia=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 12:45 UTC クラウド 長久手の持ち主（K1226IK の残り・_t03b_ikeprobe の二遊びとも段5.5 討0）：①着いた時に赤備え五人が四十九m 先に居て寄せ直しが出ず、
//   その五人が池田の兵に六秒で四人討たれた ②十人の赤備えが本人へ向いても池田の兵と斬り結んで五十〜七十m に留まり、二十四秒で勝入の最期。
//   寄せ直しの数えを本人の四十m 内に狭め、この段の間は赤備えが本人でない者から受ける傷を三分の一に（共通の takeNonPlayer・本人の刃は同じ）。?k1226iw=0 で前
const K1226IW = !/[?&]k1226iw=0(&|$)/.test(globalThis.location?.search || '');
export function at(F, HOTOKE) { return { x: HOTOKE.x - 8, z: HOTOKE.z + 12 }; }

// 深手で終戦した後や、退却へ移った後に救援の声を出さない。
function laterSay(rt, delay, who, line, sec, check = null) {
  rt.after(delay, () => { if (!rt.flags.ending && !rt.over && rt.player?.u?.alive !== false && rt.flags.stage === 5.5 && (!check || check())) rt.say(who, line, sec); });
}

// 着いた後、残る赤備えを旗本の前へ寄せ、本人の四十歩内で狙いの無い徒を三人まで本人へ（三秒ごと・命が四割を切れば向けない）
function akaPress(rt, F) {
  if (rt.flags.ending || rt.over || F.stage !== 5.5 || F.ikeFell) { if (F._ikeTNP) { for (const u of F._ikeTNP) if (u.takeNonPlayer === 0.33) u.takeNonPlayer = null; F._ikeTNP = null; } return; }
  const P = rt.player?.u;
  if (!P) return;
  let on = 0;
  const near = [];
  // K1226IK：本人がこの段でまだ二人討たぬ間は、七十m 内の赤備えの徒（隊どうしで斬り結ぶ者も）を三人まで本人へ向ける
  const want = K1226IK && (rt.stats?.kills || 0) - (F.ikeK0 ?? 0) < 2, R = want ? 70 : 40;
  for (const g of F.aka || []) {
    if (!g || g.routed || !g.units?.some((u) => u.alive && !u.gone)) continue;
    if (g.order !== 'retreat' && g.order !== 'flee') { g.order = 'attack'; g.stay = false; g.seekRange = Math.max(g.seekRange || 0, 45); g.aggro = Math.max(g.aggro || 0, 14); g.anchor = { x: P.pos.x + 6, z: P.pos.z }; }
    // 12/26 10時 K1226IK の続き：寄せた赤備えの組（F.ikeAka）は旗本の五十五m 先で池田の兵と斬り結び、騎馬と鉄砲ばかりで本人へ来なかった→この組だけは騎馬も九十m 内なら本人へ
    const mine = want && g === F.ikeAka;
    if (mine) g.dest = null;
    if (K1226IW && want) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) { u.takeNonPlayer = 0.33; (F._ikeTNP ||= []).push(u); }
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || (!mine && u.mounted) || !(u.type === 'samurai' || u.type === 'ashigaru' || (mine && u.type === 'cavalry'))) continue;
      if (u.target === P) { on++; continue; }
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d < (mine ? 90 : R) && (!u.atk || want)) near.push([d, u]);
    }
  }
  if (P.alive && P.hp > P.maxHp * 0.4) { near.sort((a, b) => a[0] - b[0]); for (const [, u] of near.slice(0, Math.max(0, 3 - on))) { u.target = P; u.moveTo = null; u.aiT = 2; if (want) { u.atk = null; u.swing = null; } } }
  rt.after(3, () => akaPress(rt, F));
}

export function start(rt, K) {
  const F = rt.flags;
  rt.say('池田恒興', '之助が……！　者ども、退くな、退くなぁ！', 3);
  // 榊原の手は檜ヶ根で退去済み。予約した声も、発言時に残る赤備えを確かめる。
  const redPresent = () => (F.aka || []).some((g) => g && !g.routed && g.order !== 'retreat' && g.order !== 'flee' && g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget));
  // 12/26 09時 クラウド 長久手の持ち主（K1226IK・_t03b_ikeprobe の跡）：この段に入る時、⑤の赤備えの二組はもう討ち尽くされ（生き 0）、旗本の四十五m 内に敵が一人も無く
  //   「赤備えに囲まれ」の声なのに救う相手がいなかった。旗本の九十m 内に残る赤備えが四人より少なければ、東の七十八m 先から赤備えの一組（⑤と同じ akazonae）を旗本へ寄せる。?k1226ik=0 で前
  if (K1226IK && K.aka) {
    const A = at(F, K.HOTOKE);
    let n = 0;
    for (const g of F.aka || []) if (g && !g.routed) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - A.x, u.pos.z - A.z) < 90) n++;
    if (n < 4) { const g = K.aka({ x: K.HOTOKE.x + 78, z: K.HOTOKE.z + 6 }, A); if (g) { (F.aka ||= []).push(g); F.ikeAka = g; } }
  }
  laterSay(rt, 3.4, '使番', '勝入様の旗本、赤備えに囲まれておりまする！　お救いを！', 3.2, redPresent);
  laterSay(rt, 10, '物見', '井伊直政の赤備えが、勝入様の旗本へ迫っておりまする！', 3, redPresent);
}
export function tick(rt, K) {
  const F = rt.flags, P = rt.player.u.pos, A = at(F, K.HOTOKE);
  if (F.ending || rt.over || rt.player?.u?.alive === false || F.stage !== 5.5) return;
  // 旗本に囲まれて十四歩まで届かなくても、二十歩以内なら救援に駆けつけたとする。
  const near = Math.hypot(P.x - A.x, P.z - A.z) < 20;
  if (!F.ikeArr && near) {
    F.ikeArr = rt.t; F.ikeK0 = rt.stats?.kills || 0;
    // 12/26 11時 クラウド 長久手の持ち主（K1226IK の残り・act bot 1012/1022 の四遊びで段5.5 は三つが討0）：入る時に赤備えが四人以上残ると寄せが出ず、
    //   着くまでに味方が討ち尽くして二十四秒で進んでいた。着いた時に本人の七十m 内の赤備えが五人より少なければ、東の五十m 先から一組を寄せ直す（一度だけ）。?k1226ia=0 で前
    if (K1226IK && K1226IA && K.aka && !F.ikeAka2) {
      let n = 0;
      for (const g of F.aka || []) if (g && !g.routed) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < (K1226IW ? 40 : 70)) n++;
      if (n < 5) { const g = K.aka({ x: P.x + 50, z: P.z + 4 }, { x: P.x + 4, z: P.z }); if (g) { (F.aka ||= []).push(g); F.ikeAka = g; F.ikeAka2 = true; } }
    }
    laterSay(rt, 1, '池田恒興', '来てくれたか……だが、もう遅い', 3);
    laterSay(rt, 12, '池田恒興', '退け！　お主らは生きて筑前に伝えよ。この首、くれてやるわ', 3.4);
    // 12/12 06:35 UTC クラウド 長久手の持ち主：描かずの数え（遊び手付き）で、着いてから十八秒、本人の十五歩内に敵0・近い敵35〜40m
    //   （「赤備えに囲まれ」の声なのに何も来ない）。着いた時に残る赤備えを旗本へ寄せ、徒の三人までを本人へ向ける（数・刃は同じ）。?k1212ike=0 で前
    if (!/[?&]k1212ike=0(&|$)/.test(globalThis.location?.search || '')) akaPress(rt, F);
  }
  // 一度着いてから先に細ヶ根へ走っても、見えない所で勝入の最期を済ませない。
  const lord = F.ikeG?.units.find((u) => u.name === '池田恒興' && u.alive);
  const watching = lord && Math.hypot(P.x - lord.pos.x, P.z - lord.pos.z) <= 35;
  // 11/19 03:20 中学生 bot 546秒：着いた後に命が赤くなって五十歩退くと、勝入の最期が来ず百五十秒この段に留まった（迷い★★）。
  //   一度着いた後に離れた場合は、四十五秒で使番の知らせを届ける。
  //   着く前に時だけで終えると、旗本へ駆けつける目標を果たせない。
  // 旗本の二十歩以内への到着を印の範囲とそろえ、本人が駆けつける前には進めない。
  // 12/26 09時 クラウド 長久手の持ち主（K1497「走っただけで ✓」・act bot --mobile 0853 の二遊びとも、この段は着いて二十四秒待つだけで本人の討0 のまま〔済〕）：
  //   着いた後、本人が二人討つまで勝入の最期を待つ（赤備えは akaPress で三人まで本人へ来る）。本人の七十m 内に残る赤備えが足りなければ前のとおり・着いて七十秒で必ず進む・離れた時の四十五秒も前のとおり。?k1226ik=0 で前
  const mine = (rt.stats?.kills || 0) - (F.ikeK0 ?? (rt.stats?.kills || 0));
  let redN = 0;
  if (K1226IK && mine < 2) for (const g of F.aka || []) if (g && !g.routed) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 70) redN++;
  const noRed = !K1226IK || mine >= 2 || redN < 2 - mine;   // 残りの赤備えが足りない分を討てない時は待たない
  F.ikeFight = !!(K1226IK && F.ikeArr && !F.ikeFell && !noRed);   // 遊び手（bot）がこの間は走らず斬り合う印
  const late = F.ikeArr && rt.t - F.ikeArr > (K1226IK && watching ? 70 : 45);
  if (!F.ikeFell && ((F.ikeArr && watching && rt.t - F.ikeArr > 24 && noRed) || late)) {   // 11/19 クラウド 長久手の持ち主：30→24秒（一戦を7分へ）
    F.ikeFell = true;
    K.fall(F.ikeG, '池田恒興', '勝入様、永井直勝に討たれましてござる！');
    rt.after(4.5, () => { if (!F.ending && !rt.over && rt.player?.u?.alive !== false && F.stage === 5.5) K.next(); });
  }
}
