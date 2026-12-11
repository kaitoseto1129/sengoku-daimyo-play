// ======================================================================
// 三木城・大村の合戦 出撃を退けた後：止めた兵糧と飢える城（約11分半〜13分半）
// 構成：docs/oda15_plan_1108.md の 26（12〜15 補給失敗・城内飢餓・別所長治の最期への伏線）。
// 移る事も出来事にする：大村道に残った俵の所へ行く（着くと、柵の向こうの痩せた城兵・城の鐘・手柄）
//   → 俵を平田の蔵へ運ばせる（蔵に着くと秀吉の使番が「干し殺し」の下知を伝える）→ 余韻へ。
// 兵は増やさない。俵と蔵の確認は本人の到着を待つ（待っているだけでは勝ちにしない）。
// ======================================================================
import { sfx } from '../audio.js';

export function start(rt, ctx) {
  const F = rt.flags;
  if (F.mkKiga) return;
  // 回収済みの俵の跡を指さず、今も地面にある俵を確かめる。
  let sack = F.sacks?.find(s => !s.stored && s.mesh.visible && s.mesh.parent === rt.scene);
  // 12/05 10:50 UTC クラウド 三木の持ち主（K582 一戦の長さ）：act bot の位置の記録で、道の俵が本人から四十m 余り西 (-120,-35) に残った回は
  //   俵へ歩いて蔵へ戻るだけで八十秒・討0（俵が無い回は三十秒）。二十二m より遠い俵は担ぎ手が先に蔵へ運んだ事にし、蔵へ直に向かわせる（兵は同じ）。
  const pp = rt.player.u.pos, G = ctx.store;
  if (sack && G && Math.hypot(sack.mesh.position.x - pp.x, sack.mesh.position.z - pp.z) > 22) {
    sack.stored = true; sack.worker = null;
    for (const h of F.haulers || []) if (h.sack === sack) { h.sack = null; h.carrying = false; h.g.order = 'hold'; h.g.onArrive = null; }
    const x = G.x - 2, z = G.z + 3;
    sack.mesh.position.set(x, rt.world.heightAt(x, z), z); F.storedLoads = Math.max(1, F.storedLoads || 0);
    sack = null;
  }
  // 札が「蔵」の時は、ピンも確かめも蔵にする（道にまだ残る俵へ歩かせない。担ぎ手は運び続ける）
  const S = (F.mkKiga = { t0: rt.t, k: 0, kT: rt.t, atStore: !sack, forceStore: !sack, done: false });
  F.step = 4; F.stepT = rt.t;
  rt.setPhase('kiga'); rt.objProgress('main', '');
  rt.objDone('main');
  rt.obj('main', sack ? '大村道に残った俵を見て参れ' : F.storedLoads > 0 ? '平田の蔵で、運び入れた俵を確かめよ' : '平田の蔵へ行き、運び入れる俵を確かめよ', 'main');
  rt.say('組頭', sack ? 'よう守った。道に捨てた荷駄の俵、陣へ運ぶぞ。数を見て参れ' : F.storedLoads > 0 ? 'よう守った。平田の蔵へ行き、運び入れた俵を確かめよ' : '俵は運んでおる。平田の蔵へ行き、俵を確かめよ', 4);
}

function next(rt, S) { S.k++; S.kT = rt.t; }

function roadAt(rt, ctx) {
  if (rt.flags.mkKiga?.forceStore) return ctx.store;
  const sack = rt.flags.sacks?.find(s => !s.stored && s.mesh.visible && s.mesh.parent === rt.scene);
  return sack ? sack.mesh.position : ctx.store;
}

// 地面の俵を確かめる前に全て運び出された時も、蔵での待ちに同じ救済を使う。
function waitForLoad(rt, ctx, S, at) {
  const F = rt.flags, G = ctx.store;
  // 11/13 MB係四：担ぎ手が倒れたり道で詰まったりすると俵が届かず、蔵で待ったまま十八分で終わっていた（Mac act bot 1080秒）。
  //   蔵で四十秒待っても届かない時は、陣の小者が残る俵を一つ運び入れた事にする（本物の俵を蔵の前に置く）。
  if (at && !(F.storedLoads > 0)) {
    // 蔵に着いて俵がまだ無い時も、着いたその時に組頭が声を掛ける（着いて六秒なにも起きない所を無くす・K175）
    if (S.waitAt == null && !S.saidWait) { S.saidWait = true; rt.say('組頭', '担ぎ手は道の上じゃ。蔵の前で俵を確かめよ', 3.5); }
    S.waitAt ??= rt.t;
    // 11/19 クラウド29（K175・字幕の無い戦では上の組頭の声は無音で、蔵に着いて六秒なにも起きなかった＝三木の中学生 bot 394秒）：
    //   蔵に着いて四秒で、陣の小者が残る俵を一つ蔵の前へ運び入れる（俵が目の前に置かれ、確かめの段が進む＝絵で起きる事）。前は四十秒待った
    if (rt.t - S.waitAt > 4) {
      const sk = F.sacks?.find((q) => !q.stored);
      if (sk) {
        if (sk.mesh.parent && sk.mesh.parent !== rt.scene) sk.mesh.parent.remove(sk.mesh);
        if (sk.mesh.parent !== rt.scene) rt.scene.add(sk.mesh);
        sk.mesh.scale.set(1, 1, 1);
        const x = G.x - 2, z = G.z + 3;
        sk.mesh.position.set(x, rt.world.heightAt(x, z), z); sk.mesh.visible = true;
        sk.stored = true; sk.worker = null;
        for (const h of F.haulers || []) if (h.sack === sk) { h.sack = null; h.carrying = false; h.g.order = 'hold'; h.g.onArrive = null; }
      }
      F.storedLoads = Math.max(1, F.storedLoads || 0);
      rt.say('小者', '俵を一つ、蔵へ運び入れました！', 3);
    }
  } else S.waitAt = null;
}

// 毎コマ（半秒ごと）。余韻へ移る時に true。
export function tick(rt, ctx) {
  const F = rt.flags, S = F.mkKiga;
  if (!S || S.done) return false;
  // 予約した声も、この持ち場を確かめている間だけ出す。決着や重傷の後に古い下知を残さない。
  const on = () => !rt.over && !F.ending && F.step === 4 && F.mkKiga === S && !S.done && rt.player.u.alive;
  const p = rt.player.u.pos, t = rt.t - S.kT;
  if (S.k === 0) {
    // 回収役が先に運んだ時も、消えた俵の跡へ行かせない。
    const road = roadAt(rt, ctx);
    if (road === ctx.store && !S.atStore) {
      S.atStore = true;
      rt.say('組頭', F.storedLoads > 0 ? '俵は平田の蔵へ運んだ。蔵へ行き、運び入れた俵を確かめよ' : '俵は運んでおる。平田の蔵へ行き、俵を確かめよ', 4);
      rt.obj('main', F.storedLoads > 0 ? '平田の蔵で、運び入れた俵を確かめよ' : '平田の蔵へ行き、運び入れる俵を確かめよ', 'main');
    }
    // 11/18 クラウド kaito2（act bot 1080秒の時切れ・段7/8）：道の俵が柵や荷の陰で六歩まで寄れないと、ここで十分以上止まっていた。
    //   四十五秒を過ぎたら十四歩で見た事にし、七十秒（11/19 九十→七十）を過ぎたら担ぎ手がその俵を蔵へ運んだ事にして蔵の確かめへ移す（兵は足さない）。
    // 11/28 23:30 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot 672秒の回は兵糧の段が長かった）：七十→四十五秒
    if (road !== ctx.store && t > 45) {
      const sk = rt.flags.sacks?.find(s => !s.stored && s.mesh.visible && s.mesh.parent === rt.scene);
      if (sk) {
        sk.stored = true; sk.worker = null;
        for (const h of F.haulers || []) if (h.sack === sk) { h.sack = null; h.carrying = false; h.g.order = 'hold'; h.g.onArrive = null; }
        const G = ctx.store, x = G.x - 2, z = G.z + 3;
        sk.mesh.position.set(x, rt.world.heightAt(x, z), z); F.storedLoads = Math.max(1, F.storedLoads || 0);
        // 一俵を運び入れたら蔵へ案内し、残る俵を続けて移さない。
        S.forceStore = true;
      }
      return false;
    }
    // 11/18 19:50 クラウド kaito2（中学生 bot：俵の印の十m内に着いても六歩まで寄らず、六〜九秒なにも起きない ★★）：俵は十歩で見えた事に、蔵は八歩（k1 と同じ）
    // 11/18 20:40 クラウド kaito2（中学生 bot 19:48：蔵の印のそばで 408〜650秒 進まず、担ぎ手の運び入れでやっと抜けた）：
    //   描かずの通しで肩の俵だけの時の四十秒の救いは効いた（k0→k1）。蔵の建物や柵の陰で八歩まで寄れない時のため、六十秒の後は十四歩で着いた事に。
    // 11/18 21:50 クラウド kaito2（中学生 bot 418秒：印の十m内に着いても、俵は十歩・蔵は八歩の手前で六秒なにも起きない ★★）：
    //   印の十m内（遊ぶ人が「着いた」と見る所）で見た事・着いた事にする（俵 十二歩・蔵 十一歩）
    // 11/19 クラウド 三木（act bot 579秒：道の俵の九十秒の救いの後、蔵の確かめで更に九十五秒止まり、段7 が二百九秒・討0）：
    //   蔵へ向く札に変わって四十五秒たっても蔵へ来ない時は、蔵番が数を確かめて本人へ伝えた事にする（k1 の二分の救いと同じ型）
    if (road === ctx.store) S.storeT ??= rt.t; else S.storeT = null;
    // 12/05 19:00 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile 1846 の位置の記録で、本人が蔵の十四m 手前で命を戻しながら三十九秒・討0）：四十五→二十五秒
    // 12/05 19:40 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot 1928 は蔵の二十四m 手前で四十五秒待った）：四十五→二十秒で蔵番が数を伝える
    const late = road === ctx.store && rt.t - S.storeT > 20;
    const at = late || Math.hypot(p.x - road.x, p.z - road.z) < (road !== ctx.store ? (t > 45 ? 14 : 12) : (t > 60 ? 14 : 11));
    waitForLoad(rt, ctx, S, at && road === ctx.store);
    // 担ぎ手の肩にある俵は蔵の荷ではない。実際に一俵届くまで確認を果たさない。
    if (at && (road !== ctx.store || F.storedLoads > 0)) {
      if (late) S.lateStore = true;
      next(rt, S);
      rt.army.playFar('kane', ctx.castle, 0.6);
      rt.say('足軽', S.atStore ? '蔵に米と塩を運び入れたぞ。城へは通さずに済んだ' : '米じゃ、塩もある……。この荷を城へ通すために、別所の手が打って出たのか', 4.5);
      rt.after(5, () => { if (on()) rt.say('組頭', '城の兵糧が尽きかけておると聞く。この俵が入らねば、冬は越せまい', 4.5); });
      if (at) rt.award((t2) => { if (!t2.side.includes('止めた兵糧の俵を確かめた')) t2.side.push('止めた兵糧の俵を確かめた'); }, '止めた兵糧を確かめた');
      rt.obj('main', S.atStore ? '平田の蔵で、秀吉の使番の下知を聞け' : '俵を担ぐ者と、平田の蔵へ進め', 'main');
    }
  } else if (S.k === 1) {
    const G = ctx.store;
    // 11/18 クラウド kaito2（中学生 bot：蔵から百m 離れたまま五百秒迷い、933秒かかった）：二分たっても蔵へ来ない時は、
    //   使番が本人の所まで来て下知を伝えた事にする（蔵の俵の運び入れも同じ救済で済ませる）
    const late = t > 60 || S.lateStore;   // 11/28 23:30 UTC クラウド 三木の持ち主（K582 一戦の長さ）：二分→六十秒
    const at = Math.hypot(p.x - G.x, p.z - G.z) < 11 || late;
    if (at && !(F.storedLoads > 0) && !S.waitingLoads) {
      S.waitingLoads = true;
      rt.obj('main', '平田の蔵へ行き、運び入れる俵を確かめよ', 'main');
      rt.say('組頭', '担ぎ手が俵を運び入れる。蔵の前で数を確かめよ', 3.5);
    }
    waitForLoad(rt, ctx, S, at);
    // 蔵で俵を確かめた時も、足軽の声と五秒後の組頭の声を聞いてから下知へ進む。
    // 本人だけ先に着いても、担ぎ手の運び入れが済むまで次の下知へ進めない。
    if (at && t >= 10 && F.storedLoads > 0) {
      next(rt, S);
      rt.obj('main', '平田の蔵で、秀吉の使番の下知を聞け', 'main');
      sfx('horagai', 0.5);
      rt.say('使番', '平井山より！　「城を力で攻めるな。囲みを締め、兵糧の道を一つ残らず断て」との仰せ', 5);
      rt.after(6, () => { if (on()) rt.say('組頭', '干し殺しか……。長治殿は城兵の命をどうなさるおつもりか', 4); });
    }
  } else if (t >= 8) {   // 12/05 19:00 UTC 三木の持ち主（一戦の長さ）：使番の下知（五秒）の後、十二→八秒で続きの段へ
    S.done = true; return true;
  }
  return false;
}

export function pin(rt, ctx) {
  const S = rt.flags.mkKiga;
  // 使番の下知を聞く間も、待つ場所である平田の蔵の印を残す。
  if (!S || S.done) return null;
  return S.k === 0 ? roadAt(rt, ctx) : ctx.store;
}
