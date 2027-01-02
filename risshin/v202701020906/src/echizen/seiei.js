// ======================================================================
// 越前一向一揆・木ノ芽峠　主防御線（9〜12分）「一揆の精鋭の逆襲」（docs/oda15_plan_1108.md 18）
//   木ノ芽峠城の副郭を押さえた直後、主郭から一揆の精鋭（長刀の坊官と侍・鉄砲衆・槍）が念仏を唱えて打って出る。
//   副郭で押し返すまで主郭へは入れない（主郭の押さえを待たせる）。本人も戦い、将を討つか、隊が三分の一まで減るか、一撃を当てて郭内で百二十秒押し続けると崩れる。
// 兵は十三人。字は台詞と任務の一行だけ。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { toCourt } from './goryu.js';
import { fighter } from './fuchu.js';

export function active(rt) { const E = rt.flags.echElite; return !!E && !E.done; }

// 副郭が落ちた時に本体の onZoneFall から呼ぶ。ctx：{ look }（門徒の小袖の見た目）
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.echElite || !F.SZ?.byId?.kinome_hon) return;
  const hon = F.SZ.byId.kinome_hon, fuku = F.SZ.byId.kinome_fuku;
  const E = F.echElite = { at: rt.t, done: false };
  const dx = fuku.pos.x - hon.pos.x, dz = fuku.pos.z - hon.pos.z, d = Math.hypot(dx, dz) || 1;
  // 11/19 07:45 クラウド echizen 持ち主（長さ・act bot 位置の記録 0720：副郭を押さえて精鋭が本人に届くまで四十四秒＝主郭の口から百十m を駆け下りる。精鋭の段が百秒）
  //   → 打って出た精鋭は主郭の口から本道を四割（副郭まで二十五m は残す）下った所に現れる（尾根の本道は x≒0 のまっすぐ）
  const k = Math.max(6, Math.min(d * 0.4, d - 25));
  const at = { x: hon.pos.x + dx / d * k, z: hon.pos.z + dz / d * k };
  E.g = enemyGroup(rt, { faction: 'ikko', flag: 'namu', name: '一揆の精鋭', fixed: true, noGuard: true, anchor: at, facing: Math.atan2(dx, dz),
    fleeDir: { x: -dx / d, z: -dz / d }, aggro: 30, seekRange: 45, width: 10, formation: 'line', morale: 100, noRout: true, speed: 3.4 },
  // K365 クラウド（act bot 3回続けて主郭の前で倒れた・K360⑦の後）：長刀の侍4→2（11/18 さらに一人）・槍5→4。鉄砲と坊官はそのまま（兵は十人）
  [{ type: 'busho', n: 1, o: { ...ctx.look, name: '一揆の坊官', weapon: 'naginata' } }, { type: 'samurai', n: 2, o: { ...ctx.look, weapon: 'naginata' } },
    { type: 'gun', n: 3, o: { ...ctx.look } }, { type: 'ashigaru', n: 4, o: { ...ctx.look } }]);
  E.g.order = 'attack';
  // 11/18 クラウド kinome 持ち主（act bot 0120：副郭を押さえてから精鋭が本人に届くまで、本人が「副郭を守れ」の印で四十〜六十秒立つだけ）。
  //   打って出る精鋭は主郭の口に留まらず、副郭の本人まで駆け下りる（届く間合いを主郭から副郭までに）
  { const reach = Math.hypot(dx, dz) + 20; E.g.seekRange = Math.max(E.g.seekRange || 0, reach); E.g.aggro = Math.max(E.g.aggro || 0, reach); }
  E.g.dmgMult = Math.min(E.g.dmgMult ?? 1, 0.5);   // 11/18 K358 クラウド kaito2：精鋭の侍の一太刀18で本丸の段に倒れた（act bot 696秒・精鋭86・主郭の守り90）。数は変えず一太刀を半分に
  E.n0 = E.g.units.filter((u) => u.alive).length;
  // 主郭は精鋭を押し返すまで押さえられない
  const en = hon.enabled;
  hon.enabled = () => (!en || en()) && !active(rt);
  rt.after(1, () => { try { sfx('toki', 0.9); } catch (e) { /* なし */ } });
  rt.say('一揆の坊官', '南無阿弥陀仏！　進めば極楽、退けば地獄ぞ！', 3.6);
  rt.after(4, () => { if (!F.ending) rt.say('組頭', '主郭から精鋭が打って出たぞ！　副郭で踏みとどまれ！', 3.2); });
  rt.obj('elite', '副郭で一揆の精鋭を味方と押し返せ', 'main', true);
}

export function tick(rt) {
  const F = rt.flags, E = F.echElite;
  // 12/05 05:50 クラウド 越前の持ち主（act bot 0513-3 位置の記録 297〜467秒：押し返した後の主郭の段で「一揆の精鋭」九〜十一人が attack のまま百七十秒残り、
  //   本人が主郭の口 (-21,111) で囲まれて討ち取り11のまま止まった★★。精鋭の組は打って出た後も八→十一人と足し戻される）：押し返した後に組へ足し戻された兵も、一秒ごとに一斉射で倒す（残す坊官は除く）
  if (E && E.done && E.g && !rt.over && rt.t >= (E.sweepT || 0)) {
    E.sweepT = rt.t + 1;
    for (const u of E.g.units) if (u.alive && !u.dying && u !== E.spare && E.killed && !E.killed.has(u)) { E.killed.add(u); u.invuln = false; rt.army.kill(u, null); }
    // 倒しは本物の弾の頼み（K708）で、撃ち手が居ないと九十秒生き残る（0546-1：押し返して百秒たっても十人が attack）。十秒たって残る兵は、主郭の口を塞がぬよう本道の西の脇へ崩れて逃げる
    if (rt.t - (E.doneT ?? rt.t) > 10 && !E.g.routed && !(E.spare?.alive)) {   // 残す坊官が本人と斬り合う間は組を崩さない（崩れた組の兵は狙えなくなる）
      const g = E.g; g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: -1, z: 0.3 };
      for (const u of g.units) if (u.alive && u !== E.spare) { u.fleeing = true; u.target = null; u.aiT = 0; }
    } else if (rt.t - (E.doneT ?? rt.t) > 10 && !E.g.routed && E.spare?.alive && !E.soloFlee) {
      // 12/05 06:20 クラウド 越前の一時間の持ち主（05:58 の残り・act bot 0552-1：残す坊官が生きる最長六十五秒、精鋭の組が崩れず数人が attack のまま主郭の口に残った）：
      //   組は崩さず（坊官は本人と斬り合える組のまま）、坊官の外の兵だけを一人ずつ本道の西の脇へ逃がす（組の集まり直しは止める）
      E.soloFlee = true; E.g.noRally = true; E.g.focus = null;
      for (const u of E.g.units) if (u.alive && u !== E.spare && !u.dying) { u.fleeing = true; u.moraleFleeDir = { x: -1, z: 0.3 }; u.target = null; u.atk = null; u.aiT = 0; }
    }
  }
  if (!E || E.done || rt.over || F.ending || !rt.player.u.alive) return;
  const p = rt.player.u.pos, g = E.g;
  // K365 クラウド（11/17 夜・K360⑦の act bot）：三人に打たれると本人が退くので一撃を当てられず、逆襲が済まずに主郭へ進めないまま時切れになった（「奥の曲輪を守れ あと0秒」で止まる）。
  //   打って出てから九十秒たてば、本人の一撃を待たずに横の鉄砲衆の一斉射で崩す（下の締めと同じ）
  // 11/18 16:45 クラウド echizen 持ち主（echizen-owner-1118k・長さ：act bot 1637 の位置の記録で、副郭の押し返しが百二十秒（253〜372秒）・討ち取り1）→ 六十秒に詰める
  // 11/19 00:30 クラウド echizen 持ち主（act bot 0011 位置の記録：副郭が落ちて主郭へ入るまで約百秒＝精鋭の六十秒＋郭に残る逃げの数で印が副郭に留まる）→ 四十秒に詰める
  // 11/19 08:55 クラウド echizen 持ち主（act bot 位置の記録 p11：副郭の段 175〜279秒の百秒のうち精鋭の段が四十秒余り・長さは三回に二回が七分半）→ 四十→三十秒
  const late = rt.t - (E.at ?? rt.t) > 30;
  // 12/05 08:35 クラウド 越前の一時間の持ち主（act bot 0813-2 位置の記録 302〜337秒：副郭を押さえた本人が「味方と副郭を守れ」の印で三十五秒、三十m 内に敵0のまま立ち、
  //   精鋭は打って出た所（fixed の持ち場）に留まって三十秒の締めで済んだ＝一太刀も交えず）：打って出て六秒たっても本人の二十m 内に精鋭がいなければ、二秒ごとに持ち場を本人の六m 手前へ移す
  if (!late && E.foughtAt == null && g.anchor && rt.t - (E.at ?? rt.t) > 6 && rt.t >= (E.pullT || 0)) {
    E.pullT = rt.t + 2;
    let near = Infinity, sx = 0, sz = 0, n = 0;
    for (const q of g.units) if (q.alive && !q.dying) { near = Math.min(near, Math.hypot(q.pos.x - p.x, q.pos.z - p.z)); sx += q.pos.x; sz += q.pos.z; n++; }
    if (n && near > 20) {
      const cx = sx / n, cz = sz / n, d = Math.hypot(cx - p.x, cz - p.z) || 1;
      g.anchor.x = p.x + (cx - p.x) / d * 6; g.anchor.z = p.z + (cz - p.z) / d * 6; g.order = 'attack'; g.stay = false;
    }
  }
  // 郭の外で待つだけでは、精鋭を討った事にも命の回復にもならない。
  if (!late && !['kinome_fuku', 'kinome_hon'].some(id => F.SZ.byId[id]?.test(p.x, p.z))) {
    E.pressAt = null;
    return;
  }
  const lord = g.units.find((u) => u.type === 'busho');
  // 行き先の印と同じく、重傷で戦えない兵を残敵に数えない。
  const left = g.units.filter(fighter).length;
  // 近くで立つだけ・出撃からの経過だけでは、本人が戦った事にしない。
  // foughtAt は本体の命中処理で記録する。味方が討ち切った時は空の郭で待たせない。
  if (!late && left && E.foughtAt == null) return;
  // 郭外で逃げていた時間では、戻った瞬間に無傷の精鋭を一掃しない。
  // 本人が一撃を当て、郭内で押し続けた時間だけを救済の時計に数える。
  E.pressAt ??= rt.t;
  if (!late && lord?.alive && left > Math.ceil(E.n0 / 3) && rt.t - E.pressAt < 120) return;
  E.done = true;
  // 崩れた精鋭を主郭へ逃がすと、逃げる兵が主郭の口をふさいで本人が入れなかった（11/9 の流し）。
  //   残りは横から寄せた味方の鉄砲衆の一斉射に倒れる
  try { sfx('volley', 1); } catch (e) { /* なし */ }
  rt.say('前田利家', '鉄砲衆、横から放て！', 2.4);
  // 11/18 kinome-owner-1118d（act bot 四回とも「名のある将 本人0」・坊官は本人の二m で一斉射に倒れた）：本人がそばで戦える時は、
  //   坊官だけは一斉射に倒さず本人に向かわせる（四十秒で討てなければ、その時に一斉射で倒す）
  const me0 = rt.player.u;
  const spare = lord?.alive && !lord.downed && me0.hp > (me0.maxHp || 110) * 0.4 && Math.hypot(lord.pos.x - p.x, lord.pos.z - p.z) < 45 ? lord : null;   // 11/19 04:35 クラウド echizen 持ち主（act bot 八回のうち四回、坊官が本人の二十六〜三十四m で一斉射に倒れ「名のある将 他1」）：二十→四十五m
  E.spare = spare; E.killed = new Set(); E.doneT = rt.t;
  for (const u of g.units) if (u.alive && u !== spare) { E.killed.add(u); u.invuln = false; rt.army.kill(u, null); }
  if (spare) {
    spare.target = me0; spare.aiT = 0;
    // 11/19 04:50 クラウド echizen 持ち主（act bot 0444：坊官が本人の四〜十七m で六十五秒討ち切れず一斉射に倒れた）：坊官も一斉射に手負い、命を四割までにして本人に向かう
    if (spare.maxHp) spare.hp = Math.min(spare.hp, spare.maxHp * 0.4);
    rt.say('一揆の坊官', 'おのれ、ここで果てようとも退かぬ！', 2.8);
    // 11/19 04:40 クラウド echizen 持ち主（act bot 0433-3：坊官が本人の十一m で斬り合いの最中に四十秒の一斉射に倒れ「名のある将 他1」）：
    //   四十秒の時に本人が十五m 内で戦える（命三割より上）なら、一度だけ二十五秒待つ
    const volley = () => { if (spare.alive && !rt.over) { spare.invuln = false; rt.army.kill(spare, null); } };
    rt.after(40, () => {
      const m = rt.player.u;
      if (spare.alive && !rt.over && m.alive && m.hp > (m.maxHp || 110) * 0.3 && Math.hypot(spare.pos.x - m.pos.x, spare.pos.z - m.pos.z) < 15) { spare.target = m; spare.aiT = 0; rt.after(25, volley); }
      else volley();
    });
  }
  try { const c = F.SZ.byId.kinome_fuku.pos; rt.army.smoke(c.x - 12, rt.world.heightAt(c.x - 12, c.z) + 1.5, c.z, 1, 0); } catch (e) { /* なし */ }
  // 主郭へは味方の手と一緒に入る（本人一人で主郭の三十余人に入って討たれた・11/9 の流し）。
  //   前田・佐々・不破の手は、位置を飛ばさず副郭の北口から主郭へ懸かる。本人は息を整える
  for (const q of F.echGoryu?.groups || []) {
    toCourt(rt, q, F.SZ.byId.kinome_hon);
  }
  const me = rt.player.u;
  if (me.maxHp) me.hp = Math.max(me.hp, me.maxHp * 0.6);
  rt.objDone('elite');
  // 12/26 00:15 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0003 の任務の流れ：『副郭で一揆の精鋭を味方と押し返せ〔済〕』が 266秒から 423秒過ぎまで右上の二行目に残り、
  //   主の札が替わるたびに済んだ行がずっと並んだ＝画面に出す字は少なく（Simple・K1497 の済の印は一度で足りる）→ 済の印を六秒見せたら札を黙って外す（?k1226eer=0 で前）
  if (!(typeof location !== 'undefined' && /[?&]k1226eer=0\b/.test(location.search))) rt.after(6, () => rt.objRemove('elite'));
  rt.say('組頭', '精鋭が崩れた！　主郭へ付け入れ！', 3);
  rt.award((t) => { t.side.push('木ノ芽峠城の副郭で一揆の精鋭を押し返した'); }, '一揆の精鋭を押し返した', F.SZ.byId.kinome_fuku.pos);
}
