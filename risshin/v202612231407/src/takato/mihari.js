// 高遠の兵の見張り（止まった兵を行き先へ・戦場の端・塀越しの的を放す・台地の外へ落ちた城兵を持ち場へ・切岸の重なりをほどく）。
// 12/12 クラウド 高遠の一時間の持ち主：b_takato.js の takato.update にあったが、織田編の高遠（battles.js の takato＝b_takato_siege.js）では
//   b_takato.js が読み込まれず効いていなかった（flags.tkEdgeAt が0のまま）。中身は変えずにここへ移し、両方から呼ぶ（同じコマに二度は回さない）。
import { localClear } from '../army_local_way.js';
import { TAKATO_PLAN } from '../castles/takato.js';
// 12/23 クラウド 高遠の一時間の持ち主：曲輪の塀の口（門の札を持たない口。二の丸の西の口 (-17,−8) など）
const TK_GAPS = (TAKATO_PLAN.kuruwa || []).flatMap((k) => (k.gapAt || []).map(([x, z]) => ({ x, z })));
const GP = !/[?&]k1223gp=0(&|$)/.test(globalThis.location?.search || '');
const NT = !/[?&]k1212nt=0(&|$)/.test(globalThis.location?.search || '');
const FW = !/[?&]k1212fw=0(&|$)/.test(globalThis.location?.search || '');
const NI = !/[?&]k1212ni=0(&|$)/.test(globalThis.location?.search || '');
const PF = !/[?&]k1212pf=0(&|$)/.test(globalThis.location?.search || '');
const FE = !/[?&]k1219fe=0(&|$)/.test(globalThis.location?.search || '');
const EF = !/[?&]k1219ef=0(&|$)/.test(globalThis.location?.search || '');   // 12/19：端の外の兵を毎コマ戻す
const EG = !/[?&]k1219eg=0(&|$)/.test(globalThis.location?.search || '');   // 12/19：城方の兵も塀越しの行き先を開いた門の口へ

export function tkMihari(rt) {
  const F = rt.flags;
  if (!rt.player?.u || F._tkMhT === rt.t) return;
  F._tkMhT = rt.t;
  // 12/05 07:50 クラウド 高遠の一時間の持ち主（act bot --mobile 0728 の 468秒★『大手の第二陣（団忠正の手）』・0728-3 の 413秒★★『大手の寄せ手の後ろ b2 二』が
  //   空堀の内の縁 (80,−23) で行き先 (81,−3) を前に二十秒。縁の見張りが半歩ずらすたびに止まりの数えが零へ戻り、八秒の置き直しへ届かなかった）：
  //   名の無い兵の、行き先（間引きの持ち場・moveTo）への近さを一秒ごとに見て、十秒で一m も近づかず、兵も行き先も画面の外（本人から六十m・五十m 外）なら、
  //   行き先の輪の歩ける所へ置く（組の名を問わない・人は足さない・減らさない）
  if (!(F.tkProgAt > rt.t) && rt.player?.u) {
    F.tkProgAt = rt.t + 1;
    const mp = rt.player.u.pos;
    let kq = F.tkProgK || 0;
    for (const u of rt.army.units) {
      // 12/05 14:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1447・1447-3 の★「兵が一息で飛んだ」：手負いを運ぶ兵（dragging）をここで行き先の輪へ置くと、
      //   運びの手（army_anim.js moveAid）が次のコマで手負いの横へ戻し、十〜五十m を行き来した）：運ぶ兵は置き直さない
      if (!u.alive || u.gone || u.isPlayer || u.isGeneral || u.isOfficer || u.name || u.mounted || u.isStruct || u.civ || u.perch || u.climb || u.fleeing || u.swing || u.downed || u.dragging || !u.group) { if (u) u._tkPg = null; continue; }
      const goal = u._farWant || u.moveTo;   // 要（g.anchor）は隊の真ん中なので使わない（持ち場に立つ兵を一点へ寄せない）
      if (!goal || !Number.isFinite(goal.x)) { u._tkPg = null; u._tkGate = null; continue; }
      const d = Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z);
      if (d < 3 || (u.target?.pos && !u.target.fleeing && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < (u.reach || 2.8) + 6)) { u._tkPg = null; u._tkGate = null; continue; }
      // 門の手前に着いた兵は、そのまま門の向こうへ通す
      const ge = u._tkGate;
      //   12/05 08:40 追い：軽い動き（qualityAbstract）の兵は moveTo でなく持ち場（_farWant）へ歩くので、b_takato_siege.js の moveWay が _tkGate.a を返す。
      //   口に着いたら門の向こう（b）を次の a にして、b に着いたら外す
      if (ge && Math.hypot(ge.a.x - u.pos.x, ge.a.z - u.pos.z) < 2.5) {
        if (ge.pass) { u._tkGate = null; u._tkPg = null; continue; }
        u.moveTo = { x: ge.b.x, z: ge.b.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null;
        u._tkGate = u.qualityAbstract || u.farSim ? { a: ge.b, b: ge.b, t: rt.t + 15, pass: true } : null; continue;
      }
      if (ge && rt.t > ge.t) u._tkGate = null;
      const pg = u._tkPg;
      if (!pg || Math.abs(pg.gx - goal.x) + Math.abs(pg.gz - goal.z) > 4 || d < pg.d - 1) { u._tkPg = { d, n: 0, gx: goal.x, gz: goal.z }; continue; }
      ++pg.n;
      // 12/05 08:05 追い（act bot 0740 の 406秒★★ 4回：味方の侍二人が二の丸の南 (-22,34) で、塀の向こうの行き先 (-41,−4)・(-52,17) へ塀に押し当たったまま二十秒。
      //   本人のそばでも起きる）：六秒近づけず、行き先との間に塀があれば、開いた門のうち歩いて行ける口へ向かわせ、口に着いたら門の向こうへ通す（置き直さない）
      // 12/19 21:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2134-2 の 177秒★★ 3回：城方の『武田の曲輪の備え b2 二』の足軽が (34,29) で塀越しの行き先 (81,−2) へ move のまま二十秒・
      //   2128 の 329秒★ 小山田昌行が (-37,0) で塀越しの行き先 (4,−6)）：塀越しの行き先を開いた門の口へ回す手を、城方の兵にも（口と道は同じ・?k1219eg=0 で前）
      if (pg.n === 6 && !u._tkGate && (EG || u.team === rt.player.u.team) && rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z })) {
        let best = null, bs = 1e9;
        for (const gt of Object.values(F.gates || {})) {
          if (!gt?.opened || !gt.inner || !gt.outer) continue;
          for (const [a, b] of [[gt.outer, gt.inner], [gt.inner, gt.outer]]) {
            const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(b.x - goal.x, b.z - goal.z);
            if (da > 70 || db >= d || rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
            if (da + db < bs) { bs = da + db; best = { a, b }; }
          }
        }
        if (best) { u._tkGate = { a: best.a, b: best.b, t: rt.t + 40 }; u.moveTo = { x: best.a.x, z: best.a.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null; continue; }
        // 12/23 01:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0127 の 647秒★★ 3回：逆寄せの間『大手の後続（織田の後備え）』の侍が二の丸の西の塀の内 (-16,32) で、
        //   塀の向こうの本丸の行き先 (-49,5) を前に二十秒。本丸の門の外の口へも二の丸の西の塀が挟まり、門の札の無い二の丸の西の口 (-17,−8) は探す口に入っていなかった）：
        //   開いた門の口が見つからない時は、曲輪の塀の口のうち塀を挟まず行けて行き先へ近づく口へ向かわせ、口に着いたら行き先の側へ四m 通す（置き直さない・?k1223gp=0 で前）
        //   （軽い動きの兵は持ち場へ歩くので口を追えない・城方は前の通り＝0136 の 395秒★ 仁科の旗本の侍が口 (-17,−8) の十五m 手前で止まった。味方の重い動きの兵だけ）
        if (GP && u.team === rt.player.u.team && !u.qualityAbstract && !u.farSim) {
          let gb = null, gs = 1e9;
          for (const a of TK_GAPS) {
            const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(a.x - goal.x, a.z - goal.z);
            if (da < 2 || da > 70 || db >= d || da + db >= gs) continue;
            if (rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
            gs = da + db; gb = a;
          }
          if (gb) {
            const gx = goal.x - gb.x, gz = goal.z - gb.z, gl = Math.hypot(gx, gz) || 1;
            const b = { x: gb.x + gx / gl * 4, z: gb.z + gz / gl * 4 };
            u._tkGate = { a: { x: gb.x, z: gb.z }, b, t: rt.t + 40 }; u.moveTo = { x: gb.x, z: gb.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null; continue;
          }
        }
      }
      if (pg.n < 10) continue;
      if (Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 60 || Math.hypot(goal.x - mp.x, goal.z - mp.z) < 50) continue;
      for (let t = 0; t < 16; t++, kq++) {
        const r = 1.1 * Math.sqrt(kq % 8 + .5), a = kq * 2.4;
        let x = goal.x + Math.cos(a) * r, z = goal.z + Math.sin(a) * r;
        const dx = x - u.pos.x, dz = z - u.pos.z, step = Math.hypot(dx, dz);
        if (step > 2) { x = u.pos.x + dx * 2 / step; z = u.pos.z + dz * 2 / step; }
        if (rt.world.walkable?.(x, z) === false || !localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) continue;
        const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
        if (Math.abs(y - u.pos.y) > 1.5) continue;
        if (u.target && rt.army.wallBetween?.({ x, y, z }, -1, u.target.pos)) u.target = null;
        u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u.jamT = 0; u.jammed = false; u._tkPg = null; u._tkKs = null; kq++; break;
      }
    }
    F.tkProgK = kq % 1000;
  }
  // 11/18 09:40 持ち主（act bot 540秒『兵が戦場の外に出た』味方の足軽・鉄砲 (178,80)＝民の逃げ道の東の端 (174,76) の先へ押された）：
  //   一秒に一度、戦場の端（moveLim）の五歩内へ戻す（小田原と同じ手。人は足さない・減らさない）
  // 12/19 12 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1129 の 485秒★★ 22回『兵が戦場の外に出た』敵の足軽 (-218,30)→(-217,30)：
  //   一コマに一m 近く動く兵が端の十五m 外へ出て、一秒に一度の端の戻しまで二十コマほど外に居た。出所は描かずの探り二本で出ず）：
  //   端の外の兵だけ、毎コマ端の五歩内へ戻す（比べるだけなので軽い・人は足さない・減らさない・?k1219ef=0 で前）
  //   逃げる者は同じ持ち主の 11:51 の直し（FE：戻さず戦場から外す）に合わせ、毎コマでも外す方へ回す
  if (EF && F.tkEdgeAt > rt.t) {
    const L = (rt.world?.def?.moveLim || 176) - 5, L0 = L + 5.4;
    let fe = null;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || !u.pos || u.isPlayer || (Math.abs(u.pos.x) <= L0 && Math.abs(u.pos.z) <= L0)) continue;
      if (FE && u.fleeing && !u.isStruct && !u.civ && u.type !== 'busho') { (fe || (fe = [])).push(u); continue; }
      u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z)); u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z;
    }
    if (fe) for (const u of fe) if (u.alive && !u.gone) rt.army.despawn(u);
  }
  if (!(F.tkEdgeAt > rt.t)) {
    F.tkEdgeAt = rt.t + 1;
    const L = (rt.world?.def?.moveLim || 176) - 5;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || !u.pos || u.isPlayer) continue;
      const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z));
      // 12/19 11:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1134 の 385秒★★ 22回『兵が戦場の外に出た』(-205,31)・端の見張り 441〜494秒：
      //   逃げる『武田の曲輪の備え a』『搦手の備え 3』が行き先 (212,−5)・(−212,18) へ走り、この戻しで 198 に据え直され、units.js の leaveField（端 202.5 で外す）に
      //   届かないまま一秒ごとに端の外へ出ては戻された）：逃げる者が端の外へ出たら、戻さず戦場から外す（名のある武将は外さない・画面の内の者は units.js の despawn が画面の外へ走らせてから外す・?k1219fe=0 で前）
      if (FE && (x !== u.pos.x || z !== u.pos.z) && u.fleeing && !u.isStruct && !u.civ && u.type !== 'busho') { (F._tkFeOut || (F._tkFeOut = [])).push(u); continue; }
      if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; }
      // 12/12 08:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0706 の 543秒★：味方の足軽が続きの段『裏門の落人』の逃げる武田方を
      //   塀越しに的にしたまま (-33,−25) で二十秒動かない・2回）：味方の兵が逃げる的を持ったまま四秒動かず、的との間に塀があれば的を放す
      //   （一秒に一度・止まった兵だけ塀を測るので軽い。人は足さない・減らさない・置き直さない）
      //   0804 の 98秒★（味方の足軽が (97,−4) で塀越し二十一m の諏訪の備えを的に、塀の無い五m 先の行き先を前に二十秒）：逃げない的でも、
      //   刃の届く所より六m 遠い的なら同じく放す（鉄砲・弓は塀越しに撃つので外す）
      // 12/12 13:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1344 の 326秒★『味方の新手』の侍が (38,−52) で塀越しの逃げる b1 二を的に、
      //   塀の無い行き先 (41,−22) を前に二十秒）：放した的をすぐ拾い直して四秒ごとに同じ止まりを繰り返していた → 放した的は十秒拾い直させない（?k1212nt=0 で前）
      if (NT && u._tkNoTg && rt.t < u._tkNoTgT && u.target === u._tkNoTg) { u.target = null; u._tkFw = null; continue; }
      const tg = u.target;
      // 12/19 14:30 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1422 の 717秒★『取って返す新手』の足軽が (-17,−44) で塀越し三十九m の味方の新手を的に、
      //   行き先 (-65,2) を前に二十秒・態[軽外]）：逆寄せの新手（敵）も、味方と同じく塀越しの遠い的を四秒持ったまま動かなければ放す（?k1219wt=0 で前）
      // 12/19 23:55 UTC クラウド 高遠の一時間の持ち主（21:58 の【未】③『大手の寄せ手の脇 北 二』の足軽が (42,−47) で塀越しの b1 を的に二十秒★：
      //   的が六m 内だと放さなかった）：塀越しの的は近くても、四秒動かず間に塀があれば放す（塀は止まった兵だけ測るので軽い・?k1219nw=0 で前）
      const NW = !/[?&]k1219nw=0(&|$)/.test(globalThis.location?.search || '');
      const WT = u.team !== rt.player.u.team && u.group?.name === '取って返す新手' && !/[?&]k1219wt=0(&|$)/.test(globalThis.location?.search || '');
      if ((u.team !== rt.player.u.team && !WT) || !tg?.pos || u.swing || u.atk || u.fleeing || u.type === 'gun' || u.type === 'bow' ||
          !(tg.fleeing || NW || Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) > (u.reach || 2.8) + 6)) { u._tkFw = null; continue; }
      const w0 = u._tkFw;
      u._tkFw = { x: u.pos.x, z: u.pos.z, n: w0 && Math.hypot(u.pos.x - w0.x, u.pos.z - w0.z) < 0.3 ? w0.n + 1 : 0 };
      if (u._tkFw.n >= 4 && rt.army.wallBetween?.(u.pos, -1, tg.pos)) {
        if (NT) { u._tkNoTg = tg; u._tkNoTgT = rt.t + 10; }
        u.target = null; u.aiT = 0; u.jamT = 0; u.jammed = false; u._tkFw = null;
      }
    }
    if (F._tkFeOut?.length) { for (const u of F._tkFeOut) if (u.alive && !u.gone) rt.army.despawn(u); F._tkFeOut.length = 0; }
    // 11/28 22:50 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 186秒★★『武田の曲輪の備え c2 一』5人が hold・行き先無で (101,116)＝南の切岸の下の
    //   川原に重なる。持ち場は台地の内 (80,55)）：台地（z −60〜82）に持ち場のある曲輪の備えの兵が、狙い無しで台地の外へ落ちていたら、
    //   兵も持ち場も本人から六十m より遠い時だけ（画面の外）持ち場の輪へ戻す（人は足さない・減らさない。切岸は歩けないので歩いては戻れない）
    const mp = rt.player.u.pos;
    for (const g of rt.army.groups) {
      // 23:10 追い（act bot 231秒★★『大手の寄せ手の脇 北 一』6人が北の切岸の下 (137,-91) に重なる・持ち場は (130,-45)）：大手の寄せ手の脇も同じく戻す
      // 11/29 10:00 クラウド 高遠の一時間の持ち主（act bot --mobile 0947 の★★『大手の寄せ手の後ろ b5』の足軽が台地の南の外 (5,120) で行き先 (79,23) を前に二十秒）：寄せ手の後ろも同じく戻す
      if (!g.count || g.routed || !/^(武田の曲輪の備え ([abc][12]|南の奥)|大手の寄せ手の(脇 [北南]|後ろ))/.test(g.name || '')) continue;
      const hx = g._tkHome?.x ?? g.anchor?.x, hz = g._tkHome?.z ?? g.anchor?.z;
      // 12/05 09:05 クラウド 高遠の一時間の持ち主（act bot 0852-2 の 794秒★★『武田の曲輪の備え 南の奥 一』11人が hold・行き先無のまま
      //   置き場 (-70,145) から南へずれ、戦場の端 (-83,171) で端の戻しに押さえられて二十一組重なる）：台地の外に持ち場のある備え（南の奥）は、
      //   戦場の端の八m 内まで出た兵だけ、同じく画面の外の時に持ち場の輪へ戻す
      if (!Number.isFinite(hx) || !Number.isFinite(hz)) continue;
      const offPlat = hz < -58 || hz > 78;
      if (offPlat && !/南の奥/.test(g.name || '')) continue;
      g._tkHome ||= { x: hx, z: hz };
      const hy = PF ? rt.world.heightAt?.(hx, hz) : null;
      if (Math.hypot(hx - mp.x, hz - mp.z) < 60) continue;   // 本人の近くへ急に兵を出さない（持ち場も画面の外の時だけ）
      let k = 0;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.target || u.atk || u.fleeing || u.dragging) continue;
        if (offPlat ? Math.max(Math.abs(u.pos.x), Math.abs(u.pos.z)) < L - 8 : (u.pos.z >= -60 && u.pos.z <= 82)) continue;
        // 12/12 20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1959 の 60秒★★ 8回・2007 の跡：『大手の寄せ手の脇 北 一／二』の足軽が北の縁 (81,−62〜−66) を
        //   まだ台地の上の高さで歩いているのに「台地の外へ落ちた」と見られ、六十m 東の持ち場 (144,−42) へ置き直され、歩いて戻ってまた置かれる輪）：
        //   台地の上の持ち場の組は、持ち場より四m 以上低い（切岸の下へ本当に落ちた）兵だけ戻す（?k1212pf=0 で前）
        if (!offPlat && PF && hy != null && u.pos.y > hy - 4) continue;
        if (Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 60) continue;
        for (let t = 0; t < 12; t++, k++) {
          const r = 1.4 * Math.sqrt(k + .5), a2 = k * 2.4, x = hx + Math.cos(a2) * r, z = hz + Math.sin(a2) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; k++; break;
        }
      }
    }
    // 11/28 23:40 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 2326 の 436秒★★『武田の搦手の備え 2 二』5人が move・行き先9m のまま (-119,-13) に3組重なる。
    //   足跡で地面を測ると、搦手の西 (x −135〜−95) は z −10〜−5 と z 5 が歩けない切岸の帯で、考えを間引いた兵（qualityAbstract）はまっすぐ行き先へ歩いて帯の縁に詰まる）：
    //   搦手の備えの間引かれた兵が、行き先から三m より遠いまま四秒動かなければ、兵も行き先も本人から六十m より遠い時だけ（画面の外）行き先の輪へ置く（人は足さない・減らさない）
    // 11/29 07:50 クラウド 高遠の一時間の持ち主（06:02 の【未】★★：『大手の寄せ手の後ろ b0/b2』の足軽が大手の空堀の内の縁 (80,−23) で行き先 (81,−2) を前に
    //   遠くの軽い動き（qualityAbstract）のまま二十秒止まる。0528-3・0553-2 の二回とも同じ所）：大手の寄せ手の後ろの組も、搦手と同じ見張り（画面の外だけ）に入れる
    let kk = 0;
    for (const g of rt.army.groups) {
      // 11/29 09:45 クラウド 高遠の一時間の持ち主（act bot --mobile 0929-2 の283秒★★：本人の組『東の大手先手（森長可）』の名の無い侍・足軽も、
      //   同じ空堀の内の縁 (80,−23) で逃げる城兵を的に隊速0のまま二十秒）：大手先手も同じ見張り（画面の外・本人から六十m 外だけ）に入れる。武将・名のある者・馬の者は動かさない
      const oteV = /^東の大手先手/.test(g.name || '');
      // 信忠の搦手の後ろも西の切岸で重なるため、同じ画面外の見張りに入れる。
      const nobutadaRear = /^信忠の搦手の後ろ/.test(g.name || '');
      // 12/05 04:45 クラウド 高遠の一時間の持ち主（act bot --mobile 0432 の 449秒★★ 3回：『大手の寄せ手の脇 南 一』の足軽が (-28,25) で
      //   塀の向こう三十五〜四十六m の仁科盛信の旗本を的に、行き先 (-44,1) を前に隊速0のまま二十秒）：大手の寄せ手の脇も同じ見張りに入れる
      //   0458 の 481秒★★（『武田の曲輪の備え 南の奥 二』10人が hold・行き先3m のまま (-67,115) で7組重なる）：南の奥の備えも重なりをほどく見張りに入れる
      //   12/05 06:50 追い（act bot 0635 の 592秒★★『武田の曲輪の備え a3 二』10人が hold のまま (-44,117) で15組重なる）：曲輪の備えは全部同じ見張りに
      // 12/05 05:50 追い（act bot 0542 の 454秒★：『小笠原信嶺』の侍二人も同じ空堀の内の縁 (80,−23) に重なり二十秒）：小笠原の組も大手先手と同じ見張りに
      const ogasa = /^小笠原信嶺/.test(g.name || '');
      // 12/05 07:05 追い（act bot 0644 の★：『織田信忠』本人が態[外]・詰1 のまま (-124,0) で五十四m 先の行き先 (-70,-1) を前に二十秒）：信忠の旗本も同じ見張りに（本人から六十m 外だけ置き直す）
      // 12/12 17:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1720 の 226秒★★・1739 の 96秒★★『二の丸の備え（小山田昌行）』14〜15人が
      //   attack・間引きのまま (-31,0)・(-3,3) で一点に重なる。行き先 11〜25m・散らしの〇〜四秒後に重なり直す）：二の丸の備えも同じ見張りに入れる
      //   （画面の外の兵だけ。塀越しの遠い的は放して持ち場へ歩かせ、重なりは渦にほどく・人は足さない・減らさない・?k1212ni=0 で前）
      const niG = NI && /^二の丸の備え（小山田/.test(g.name || '');
      if (!g.count || g.routed || !(oteV || nobutadaRear || ogasa || niG || /^((武田の|西の)搦手の備え|武田の曲輪の備え|大手の寄せ手の(後ろ|脇 [北南])|西の織田信忠の旗本)/.test(g.name || ''))) continue;
      // 12/05 04:50 クラウド 高遠の一時間の持ち主（act bot --mobile 0441 の 597秒★★『武田の搦手の備え 2 一』が待ちの二十秒の後に attack へ戻され、
      //   要が切岸の縁 (-100,8) へ引き戻されて重なり直した）：一度見つけた同じ段の要を覚え、的の無い攻めに戻されたら、本人から六十m 外の時だけ要と待ちへ戻す
      if (g._tkSafeA && g.order === 'attack' && !g.focus && /^武田の搦手の備え/.test(g.name || '') && g.anchor &&
          Math.hypot(g.anchor.x - g._tkSafeA.x, g.anchor.z - g._tkSafeA.z) > 4 && Math.hypot(g._tkSafeA.x - mp.x, g._tkSafeA.z - mp.z) >= 60 &&
          !g.units.some((v) => v.alive && (v.swing || (v.target?.pos && !v.target.fleeing && Math.hypot(v.target.pos.x - v.pos.x, v.target.pos.z - v.pos.z) < 12)))) {
        g.anchor.x = g._tkSafeA.x; g.anchor.z = g._tkSafeA.z; g._slotFit = null; g.order = 'hold'; g.dest = null; g.path = null;
        g.aggro = Math.max(g.aggro || 0, 20); for (const v of g.units) v._farWant = null;
      }
      for (const u of g.units) {
        if ((oteV || nobutadaRear || ogasa) && (u.isOfficer || u.isGeneral || u.name || u.mounted || u.isPlayer)) continue;
        // 11/29 08:32 クラウド 高遠の一時間の持ち主（08:05 の【未】★★『大手の寄せ手の後ろ b5』が大手の内 (72,9) で塀の向こう四十m の的を持ったまま重なって二十秒）：
        //   的が刃の届く所より六m 遠く、斬りかかってもいない兵は、重なりをほどく見張りに入れる（的は持ったまま。行き先への置き直しは的の無い兵だけ）
        const tgFar = !!u.target && !u.swing && Math.hypot((u.target.pos?.x ?? u.pos.x) - u.pos.x, (u.target.pos?.z ?? u.pos.z) - u.pos.z) > (u.reach || 2.8) + 6;
        // 12/05 05:35 クラウド 高遠の一時間の持ち主（act bot 0527 の 436秒★：『大手の寄せ手の後ろ a2』の足軽が態[外]＝画面の外の本物の動き（間引きでない）のまま
        //   大手門の北 (87,−11) で塀越しの行き先 (54,5) を前に二十秒）：画面の外の兵（offscreen）も同じ見張りに入れる
        if (!u.alive || u.gone || (u.target && !tgFar && !u.target.fleeing) || u.atk || u.fleeing || u.dragging || u.climb || u.perch || !(u.qualityAbstract || u.farSim || u.offscreen)) { if (u) u._tkKs = null; continue; }
        const mt = u.moveTo, s0 = u._tkKs;
        u._tkKs = { x: u.pos.x, z: u.pos.z, n: s0 && Math.hypot(u.pos.x - s0.x, u.pos.z - s0.z) < 0.3 ? s0.n + 1 : 0 };
        //   同じ回の『信忠の搦手の後ろ 1』（態[軽]・詰1）が (-78,−13) で塀越し三十m の櫓の城兵を的に、塀の無い十二m 先の行き先を前に二十秒）：
        //   塀越しの遠い的を持ったまま四秒止まり、行き先へは塀が無い時は、的を放して行き先へ歩かせる（置き直さないので本人の近くでも使える）
        // 12/12 17:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1733 の 154秒★『大手の寄せ手の脇 北 二』の足軽が態[外]のまま (89,21) で
        //   塀の上の鉄砲を的に、塀の無い行き先 (87,55) を前に二十秒）：行き先が moveTo でなく持ち場（_farWant）の兵もこの見張りに入れる（?k1212fw=0 で前）
        const mtW = mt || (FW && u._farWant && Number.isFinite(u._farWant.x) ? u._farWant : null);
        if (u._tkKs.n >= 4 && tgFar && mtW && Math.hypot(mtW.x - u.pos.x, mtW.z - u.pos.z) >= 3 &&
            rt.army.wallBetween?.(u.pos, -1, u.target.pos) && !rt.army.wallBetween?.(u.pos, -1, { x: mtW.x, y: u.pos.y, z: mtW.z })) {
          u.target = null; u.aiT = 2; u.jamT = 0; u.jammed = false; u._tkKs.n = 2;
          continue;
        }
        //   0532 の 558秒★（『東の大手先手』の侍が態[軽外]・詰1 のまま (-20,−3) で塀の無い三m 先の行き先を前に二十秒）：
        //   行き先が五m 内・塀無しで六秒止まったら、着いたと見なす（置き直さない）
        //   12/05 06:40 追い（act bot 0628 の 376秒★：『東の大手先手』の侍が態[軽外]・塀の無い六m 先の行き先 (33,10) を前に (33,4) で二十秒）：画面の外の兵は八m 内まで着いたと見なす
        if (u._tkKs.n >= 6 && mt && (!u.target?.alive || u.target.fleeing) && Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < (u.offscreen || u.farSim ? 8 : 5) &&
            !rt.army.wallBetween?.(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          u.moveTo = null; u.target = null; u.jamT = 0; u.jammed = false; u._tkKs = null;
          continue;
        }
        // 大手門の内でも塀越しの敵を追って止まった後続は、道へ戻してから進む。
        if (u._tkKs.n >= 4 && /^大手の寄せ手の後ろ/.test(g.name || '') &&
            u.pos.x >= 68 && u.pos.x <= 76 && u.pos.z >= 5 && u.pos.z <= 14 &&
            tgFar && mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          const way = { x: 70, y: u.pos.y, z: -4 };
          if (localClear(rt.army, u.pos, way, true)) {
            u.target = null; u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 大手門の北で塀越しの行き先を追う後続は、門前の道へ戻してから進ませる。
        // 12/05 12:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1228・1236 の★『大手の寄せ手の脇 北 一』(85,−10)・『脇 南 二』(86,9)・『後ろ a2 二』(82,9) が
        //   三の丸の内の行き先 (55〜74,3〜16) を塀越しに追って二十秒歩0）：脇の組と、門の南の塀際（z 5〜14）も同じ門前の道へ戻す
        if (u._tkKs.n >= 4 && /^大手の寄せ手の(後ろ|脇)/.test(g.name || '') &&
            u.pos.x >= 82 && u.pos.x <= 90 && (u.pos.z >= -16 && u.pos.z < -5 || u.pos.z > 5 && u.pos.z <= 14) &&
            mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          const way = { x: 85, y: u.pos.y, z: 0 };
          if (localClear(rt.army, u.pos, way, true)) {
            if (u.target?.fleeing || tgFar && rt.army.wallBetween(u.pos, -1, u.target.pos)) u.target = null;
            u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 二の丸の南の切岸では、塀越しの敵を追わず歩ける岸に沿って道へ戻る。
        // 12/05 06:40 クラウド 高遠の一時間の持ち主（06:00 の残り★『大手の寄せ手の脇 南 二』が同じ切岸 (17,38) で詰まる）：脇の組も同じ戻しに入れる
        if (u._tkKs.n >= 4 && (oteV || /^大手の寄せ手の(後ろ|脇 南)/.test(g.name || '')) &&
            u.pos.x >= 12 && u.pos.x <= 22 && u.pos.z >= 30 && u.pos.z <= 45 && (tgFar || !u.target || u.target.fleeing)) {
          const way = { x: u.pos.x, y: u.pos.y, z: u.pos.z - 3 };
          if (localClear(rt.army, u.pos, way, true)) {
            u.target = null; u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 大手の空堀の内縁では、遠い敵を追う兵が切岸を横切ろうとして止まる。
        // 近くで見える兵も、同じ高さの歩ける岸に沿って少しずつ門の方へ戻す。
        // 大手先手も空堀の北側で門への道を前に止まることがある。
        const bankGoal = mt || g.anchor;
        // 12/05 12:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1156・1156-2 の★『大手の寄せ手の脇 北 一／二』の足軽が同じ縁 (80,−23) で
        //   塀越しの諏訪の備え・逃げる小山田の控えを的に四十八〜八十五秒歩0）：脇 北の組と、逃げる的を持つ兵も同じ戻しに入れる
        if (u._tkKs.n >= 4 && (oteV || ogasa || /^大手の寄せ手の(後ろ|脇 北)/.test(g.name || '')) &&
            u.pos.x >= 76 && u.pos.x <= 82 && u.pos.z >= -58 && u.pos.z <= -19 &&
            (tgFar || u.target?.fleeing || (!u.target && bankGoal && Math.hypot(bankGoal.x - u.pos.x, bankGoal.z - u.pos.z) >= 3))) {
          // 切岸の西縁でも止まるので、行き先のある東側への一歩も試す。
          for (let k = 0; k < 3; k++) {
            const x = u.pos.x + (k === 0 ? 0.6 : k === 2 ? -0.6 : 0), z = u.pos.z + (k === 0 ? 0 : -0.6);
            const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
            if (rt.world.walkable?.(x, z) === false || Math.abs(y - u.pos.y) >= 0.5 ||
                rt.army.wallBetween?.(u.pos, -1, { x, y, z })) continue;
            u.pos.x = x; u.pos.z = z; u.pos.y = y; u._tkKs = null; break;
          }
          //   0535 の 529秒★・0542 の 454秒★（同じ縁で一歩も出せず二十秒）：八秒止まり、兵が本人から六十m より遠ければ、行き先の輪の歩ける所へ置く
          if (u._tkKs && u._tkKs.n >= 8 && bankGoal && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= 60 && Math.hypot(bankGoal.x - mp.x, bankGoal.z - mp.z) >= 45) {
            for (let t = 0; t < 16; t++, kk++) {
              const r = 1.3 * Math.sqrt(kk % 12 + .5), a2 = kk * 2.4, x = bankGoal.x + Math.cos(a2) * r, z = bankGoal.z + Math.sin(a2) * r;
              if (rt.world.walkable?.(x, z) === false) continue;
              if (u.target && !u.target.fleeing && rt.army.wallBetween?.(u.pos, -1, u.target.pos)) u.target = null;
              u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u._tkKs = null; kk++; break;
            }
          }
        }
        if (!u._tkKs) continue;
        // 12/05 09:00 クラウド 高遠の一時間の持ち主（act bot 0838 の 642秒★★『信忠の搦手の後ろ 1 二』7人が落城の後に西の切岸の帯 (-110,−11) で
        //   散らしの五秒後に重なり直す・本人から五十二m で下の見張りに入らない）：本人から三十〜六十m の画面の外では、置き直さず要を移す手だけ使う。
        //   信忠の搦手の後ろは落城の後（攻めの筋書きの済んだ後）だけ要を移す
        const pd = Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z), midOff = pd >= 30 && pd < 60 && u.offscreen;
        if (u._tkKs.n < 4 || (pd < 60 && !midOff)) continue;
        const anchorG = /^武田の搦手の備え/.test(g.name || '') || nobutadaRear && (rt.over || F.ending);
        //   23:50 追い（直した後の 2338-2 の 441秒★★：同じ組が行き先0m のまま (-119,-14) に重なる＝持ち場の並びが切岸の帯にかかり、縁の一点へ寄る）：
        //   同じ組の者と半歩内に重なって四秒動かない時も、今いる段（高さ差一m半内）の歩ける所へ渦の形に離して置き、その場で待たせる
        //   12/05 04:45 追い：塀の向こうの遠い的を持ったまま四秒止まった者も（的は持ったまま）、行き先が画面の外で歩ける所なら行き先の輪へ置く
        //   0444 の 706秒★★（『大手の寄せ手の後ろ a3』が (-20,-3) で塀の向こう三十八m の櫓の鉄砲組を的に、塀の無い行き先 (-39,22) を前に二十秒）：的との間の塀でも同じ
        const wallTg = tgFar && mt && (!!rt.army.wallBetween?.(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z }) || !!rt.army.wallBetween?.(u.pos, -1, u.target.pos));
        const far = (!u.target || wallTg) && mt && Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) >= 3 && Math.hypot(mt.x - mp.x, mt.z - mp.z) >= 60 && rt.world.walkable?.(mt.x, mt.z) !== false;
        const stk = (!far || midOff) && g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.8 && Math.abs(v.pos.y - u.pos.y) < 1.5);
        if (!far && !stk || midOff && !(stk && anchorG)) continue;
        // 搦手の攻めの備えは、散らしても切岸上の持ち場へ戻って重なり直す。
        // 交戦相手のいない遠い組だけ、全員の持ち場が同じ段に収まる近くの場所へ要を移す。
        //   12/05 06:40 追い（act bot 0628 の 551秒★★『武田の搦手の備え 1 二』が hold・行き先無のまま (-119,-13) で散らしの七秒後に重なり直す）：待ちの組も同じく要を移す
        if (stk && anchorG && (g.order === 'attack' || g.order === 'hold') && (!g.focus || nobutadaRear) && !(g._tkAnchorT > rt.t)) {
          g._tkAnchorT = rt.t + 5;
          const ax = g.anchor.x, az = g.anchor.z, y = u.pos.y;
          const slot = g._tkSafeSlot || (g._tkSafeSlot = { x: 0, z: 0 });
          g._fittingSlots = true;
          for (let j = 0; j < 80; j++) {
            const a = j * Math.PI / 4, r = (Math.floor(j / 8) + 1) * 4;
            const x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
            if (Math.hypot(x - mp.x, z - mp.z) < (midOff ? 30 : 60) || rt.world.walkable?.(x, z) === false ||
                Math.abs((rt.world.heightAt?.(x, z) ?? y) - y) > 1 || rt.army.wallBetween?.(u.pos, -1, { x, y, z })) continue;
            g.anchor.x = x; g.anchor.z = z;
            const safe = g.units.every((v) => {
              if (!v.alive || v.fleeing || v.woundOut) return true;
              g.slotPos(v.slot, g.initial, slot);
              if (rt.world.walkable?.(slot.x, slot.z) === false ||
                Math.abs((rt.world.heightAt?.(slot.x, slot.z) ?? y) - y) >= 1 ||
                rt.army.wallBetween?.({ x, y, z }, -1, { x: slot.x, y, z: slot.z })) return false;
              // 12/05 05:45 クラウド 高遠の一時間の持ち主（act bot 0535 の 617秒★★ 3回：要を移して hold にした『武田の搦手の備え 2 一』5人が
              //   (-99,8) に4組重なり直す＝間引いた兵はまっすぐ持ち場へ歩くので、兵と持ち場の間に歩けない切岸の帯があると縁に詰まる）：
              //   兵の今いる所から持ち場までの一m ごとが歩けて段の差も無い要だけ選ぶ
              const L = Math.hypot(slot.x - v.pos.x, slot.z - v.pos.z);
              for (let q = 1; q < L; q++) {
                const sx = v.pos.x + (slot.x - v.pos.x) * q / L, sz = v.pos.z + (slot.z - v.pos.z) * q / L;
                if (rt.world.walkable?.(sx, sz) === false || Math.abs((rt.world.heightAt?.(sx, sz) ?? y) - y) >= 1.2) return false;
              }
              return true;
            });
            // 12/05 クラウド 高遠の持ち主（act bot 0332 の 426・451秒★★：要を移しても attack の的なしのまま要が切岸の縁へ引き戻され、九〜十一秒で重なり直した）：
            //   同じ段に収まる要が見つかったら、その場の待ち（hold）にして要を留める（近づく寄せ手とは aggro で斬り合う・人は足さない）
            if (safe) { g._tkSafeA = { x, z }; g._tkAnchorT = rt.t + 20; g._slotFit = null; g.order = 'hold'; g.dest = null; g.path = null; g.aggro = Math.max(g.aggro || 0, 20); for (const v of g.units) v._farWant = null; break; }
            g.anchor.x = ax; g.anchor.z = az;
          }
          g._fittingSlots = false;
        }
        if (midOff) continue;   // 本人の六十m 内では置き直さない
        const cx = far ? mt.x : u.pos.x, cz = far ? mt.z : u.pos.z, y0 = u.pos.y;
        for (let t = 0; t < 16; t++, kk++) {
          const r = 1.3 * Math.sqrt(kk % 12 + .5), a2 = kk * 2.4;
          let x = cx + Math.cos(a2) * r, z = cz + Math.sin(a2) * r;
          // 遠い行き先へ一息に飛ばさず、通れる範囲を少しずつ進む。
          if (far) {
            const dx = x - u.pos.x, dz = z - u.pos.z, d = Math.hypot(dx, dz);
            if (d > 2) { x = u.pos.x + dx * 2 / d; z = u.pos.z + dz * 2 / d; }
          }
          if (rt.world.walkable?.(x, z) === false || Math.abs((rt.world.heightAt?.(x, z) ?? y0) - y0) > 1.5 ||
              rt.army.wallBetween?.(u.pos, -1, { x, y: y0, z }) || (!far && g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8))) continue;
          if (!far) { u.moveTo = null; if (g.order === 'move' && !u.target) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; } }
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u._tkKs = null; kk++; break;
        }
      }
    }
  }
}
