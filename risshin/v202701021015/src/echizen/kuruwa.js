// ======================================================================
// 越前一向一揆・木ノ芽峠　郭の守兵が退く（docs/oda15_plan_1108.md 18：主防御線 → 一揆勢撤退）
//   木戸を破った後の郭（木ノ芽峠城の木戸内・奥の曲輪・本陣）で、塀の上や届かない所の守兵が十数人残ると、
//   郭が誰の物にもならず七分余り止まっていた（11/9 の流し：木戸内で 440 秒）。
//   味方が郭に入って七十五秒たっても守兵が残っていたら、残る守兵は「峠を捨てよ」の声とともに北の府中の方へ退く。
// 兵は増やさない。字は台詞だけ。
// ======================================================================
import { sfx } from '../audio.js';
import { RANKS } from '../state.js';
import { toCourt } from './goryu.js';
import { k15Fade } from '../oda15_kit.js';
import { askThen } from '../b_opening.js';
import { fighter, pursuer } from './fuchu.js';
import { KINOME_PLAN } from '../castles/kinome.js';

const ORDER = ['kinome_sou', 'kinome_fuku', 'kinome_hon'];

const SIDE = ['saikoji_mae', 'saikoji_hon', 'hachibuse_mae', 'hachibuse_hon'];

// その郭の守兵（実兵の隊と控えの軽い兵）を府中の方へ退かせる
function rout(rt, z) {
  const F = rt.flags;
  for (let _k0 = 0, _a0 = rt.army.groups, g; _k0 < _a0.length && ((g = _a0[_k0]), true); _k0++) {
    // 11/19 06:40 クラウド echizen 持ち主（act bot 0625 の位置の記録 150〜223秒：木戸内の守兵が退いた後も、口の外へ打って出ていた「観音丸から逃げ込んだ一揆勢」
    //   十一人だけは郭の外にいて崩れず、討ち尽くすまで五十秒余り段が進まなかった）→ 木戸内が崩れる時は、郭の外へ出たその一揆勢も共に退く
    const fled = g._ecFled && z.id === 'kinome_sou';
    if (g.team !== 1 || g.routed || !fled && !g.units.some((u) => u.alive && !u.fleeing && z.test(u.pos.x, u.pos.z))) continue;
    g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false;
    g.fleeDir = { x: 0, z: 1 };
    for (let _k1 = 0, _a1 = g.units, u; _k1 < _a1.length && ((u = _a1[_k1]), true); _k1++) { u.fleeing = true; u.target = null; u.aiT = 0; }
  }
  for (const b of F.defenders || []) {
    if (!z.test(b.pos.x, b.pos.z)) continue;
    if (b.real) { b.real.routed = true; b.real.order = 'flee'; b.real.morale = 0; }
    try { b.light?.rout?.({ hideAfter: 40 }); } catch (e) { /* なし */ }
  }
}

// 本道の主郭が落ちて四十五秒：杉津口の堀江景忠が寝返り（信長公記・8月15日）、別手の西光寺丸・鉢伏の一揆勢も峠を捨てる。
//   別手の城を味方の手が押さえきれず、本人が峠の主郭で待ち続けて終わらなかった（11/9 の流し：五百八秒から先へ進まず）。
function side(rt) {
  const F = rt.flags, hon = F.SZ.byId.kinome_hon;
  // 退却後も空城の時計だけで制圧にしない。通常の郭判定が実兵の入城・保持を
  // 確かめ、前郭の落城から本郭への下知を渡した後に、使番が知らせる。
  if (F.echSideGone && !F.echSideTaken) {
    const left = SIDE.map((id) => F.SZ.byId[id]);
    if (left.every((z) => z?.owner === 'friend' && !z.enemies)) {
      F.echSideTaken = true;
      if (F.echSideRetreatNames?.length)
        rt.say('使番', `別手が${F.echSideRetreatNames.join('と')}を押さえました！`, 3.6);
    } else {
      if (rt.t - F.echSideGone >= 60) for (const z of left) if (z.enemies) rout(rt, z);
      // 無人の砦も、別手が入って保持するまでは制圧にしない。
      // 持ち主を直接変えると、前郭の落城から本郭へ進む下知も失われる。
    }
  }
  if (hon.owner !== 'friend' || hon.enemies > 0 || F.echSideGone) return;
  if (F.echHonT == null) F.echHonT = rt.t;
  // 11/10 関所：主郭を取ってから別手が退くまで四十五秒＋押さえるまで三十秒、本人は主郭で何もせず待っていた（流しで七十五秒）。二十秒に縮める
  if (rt.t - F.echHonT < 20) return;
  F.echSideGone = rt.t || 0.001;
  // 既に味方が押さえた城を、守兵が焼き捨てた事にしない。
  const pending = SIDE.filter(id => {
    const z = F.SZ.byId[id];
    return z && (z.owner !== 'friend' || z.enemies > 0);
  });
  if (!pending.length) return;
  F.echRetreatT ??= rt.t;
  // 四城制圧前の別手の退きも、府中に火が掛かった夜の出来事にそろえる。
  rt.world.setTime?.('night');
  for (const id of ['saikoji_hon', 'hachibuse_hon']) {
    const z = F.SZ.byId[id];
    if (pending.includes(id)) {
      rt.world.addFire(z.pos.x - 6, z.pos.z, { size: 3.2, blackSmoke: true });
      (F.echBurningCourts ||= new Set()).add(id);
    }
  }
  try { sfx('farHorn', 0.7); } catch (e) { /* なし */ }
  const names = [];
  if (pending.some(id => id.startsWith('saikoji_'))) names.push('西光寺丸');
  if (pending.some(id => id.startsWith('hachibuse_'))) names.push('鉢伏');
  F.echSideRetreatNames = names;
  F.echSideReported = true;
  rt.say('使番', `堀江景忠が寝返りました！　${names.join('と')}の一揆勢が退きます！`, 4);
  for (const id of pending) {
    const z = F.SZ.byId[id];
    if (!z) continue;
    rout(rt, z);
    // 撤退は制圧ではない。別手か本人が入り、通常の人数・保持時間を
    // 満たしてから siege_zones が持ち主と落城の知らせを更新する。
  }
}

// 前田・佐々・不破の手（echizen/goryu.js）は木戸を破った後、木戸の前で斬り合ったまま郭の奥へ来ず、
//   本人が一人で主郭の四十人に入って討たれた。六秒ごとに進む郭を確かめ、口を通る道を渡す。
function follow(rt, z, dt) {
  const F = rt.flags, G = F.echGoryu;
  if (!G?.done || (F.echFollowT = (F.echFollowT || 0) - dt) > 0) return;
  F.echFollowT = 6;
  // 逆襲の間は副郭で支える。主郭へ先走って本人を孤立させない。
  if (F.echElite && !F.echElite.done) z = F.SZ.byId.kinome_fuku;
  for (let _k2 = 0, _a2 = G.groups, g; _k2 < _a2.length && ((g = _a2[_k2]), true); _k2++) {
    if (!g.count || g.routed) continue;
    const c = g.center();
    if (z.test(c.x, c.z) && Math.hypot(c.x - z.pos.x, c.z - z.pos.z) < 30) continue;
    toCourt(rt, g, z);
  }
}

export function tick(rt, dt) {
  const F = rt.flags;
  if (!F.kannonFell || F.ending || F.echAdv || !F.SZ?.byId) return;
  side(rt);
  // 勝ち・目標と同じ条件で選ぶ。制圧後に残敵が戻った郭も支援し直す。
  const id = ORDER.find((k) => F.SZ.byId[k] &&
    (F.SZ.byId[k].owner !== 'friend' || F.SZ.byId[k].enemies > 0));
  if (!id) return;
  const z = F.SZ.byId[id];
  const K = F.echKuruwa || (F.echKuruwa = {});
  const S = K[id] || (K[id] = { t: null });
  S.n0 ??= z.enemies;
  follow(rt, z, dt);
  // 守兵が消えた郭に本人が立っても、味方の手が遅れて「三人そろわない」と郭が落ちなかった（11/9 の流し：副郭で八百秒）。
  //   本人が空の郭に十五秒立てば、本人の手で押さえた事にする
  if (!z.enemies && z.friends && z.test(rt.player.u.pos.x, rt.player.u.pos.z)) {
    S.empty = (S.empty || 0) + dt;
    // 制圧の判定と任務・行き先の案内で、必要な人数をそろえる。
    // 判定だけ一人にすると、保持中も「あと二人集めよ」と出続ける。
    if (S.empty > 15 && z.initialNeed > 1) z.need = z.initialNeed = 1;
  } else S.empty = 0;
  // 守兵の無い郭の口の外で、本人が六十秒入れずにいた（11/9 の流し：主郭の口の外で七百秒）。郭の真ん中へ移す
  const P = rt.player.u.pos;
  if (!z.enemies && !z.test(P.x, P.z) && Math.hypot(P.x - z.pos.x, P.z - z.pos.z) < 160 && (!z.enabled || z.enabled())) {
    S.out = (S.out || 0) + dt;
    if (S.out > 60) {
      S.out = 0;
      askThen(rt, z.pos.x, z.pos.z, '郭の中へ進む', () => {   // 11/25 K667：勝手に飛ばさず、ボタンを押した時だけ
      const u = rt.player.u, ox = u.pos.x, oz = u.pos.z;
      u.pos.x = z.pos.x; u.pos.z = z.pos.z; u.pos.y = rt.world.heightAt(z.pos.x, z.pos.z); u.warpedOnce = true;
      // 11/9 二巡：逃げた・手負いで下がった・遠くに残った組の者まで郭へ移すと、八百歩先から一息に飛んだ（流しの指摘 455 回）。本人のそばの者だけ連れて行く
      for (const q of rt.squadGroups || []) for (const v of q.units) if (!q.routed && v.alive && !v.fleeing && !v.woundOut && !v.rearWound && Math.hypot(v.pos.x - ox, v.pos.z - oz) < 40) { v.pos.x = z.pos.x + (Math.random() - 0.5) * 6; v.pos.z = z.pos.z + (Math.random() - 0.5) * 6; v.warpedOnce = true; v.pos.y = rt.world.heightAt(v.pos.x, v.pos.z); }
      }, { must: true });
    }
  } else S.out = 0;
  // 11/10 クラウドの正式の流し：副郭から主郭の口へ向かう途中、副郭の西の塀際（-25,34）で塀越しに突き続け、刻限まで四百秒動かなかった。
  //   郭の外で四十五秒、六歩の内から動けず、同じ高さの敵も近くにいなければ、暗転してその郭の口の手前へ送る（人が引っ掛かった時も同じ）
  if (!z.test(P.x, P.z) && rt.player.u.alive) {
    if (!S.stuck || Math.hypot(P.x - S.stuck.x, P.z - S.stuck.z) > 6) S.stuck = { x: P.x, z: P.z, t: rt.t };
    let foe = false;
    for (let _k3 = 0, _a3 = rt.army.units, u; _k3 < _a3.length && ((u = _a3[_k3]), true); _k3++) if (fighter(u) && u.team !== rt.player.u.team && Math.abs(u.pos.y - P.y) < 2 && Math.abs(u.pos.x - P.x) < 4 && Math.abs(u.pos.z - P.z) < 4 && !rt.army.wallBetween(P, -1, u.pos, false)) { foe = true; break; }
    if (foe) S.stuck.t = rt.t;
    const gaps = KINOME_PLAN.kuruwa.find((k) => k.id === id)?.gapAt;
    if (rt.t - S.stuck.t > 45 && gaps?.length) {
      let best = Infinity, g = gaps[0];
      for (const q of gaps) { const d = Math.hypot(P.x - q[0], P.z - q[1]); if (d < best) { best = d; g = q; } }
      const dz = g[1] < z.pos.z ? -4 : 4;
      S.stuck = null;
      const me = rt.player.u, ox = P.x, oz = P.z;
      askThen(rt, g[0], g[1] + dz, '郭の口へ進む', () => k15Fade(rt, () => {
        const put = (u, x, zz) => { u.pos.x = x; u.pos.z = zz; u.pos.y = rt.world.heightAt(x, zz); u.vel && (u.vel.x = u.vel.z = 0); u.warpedOnce = true; };
        put(me, g[0], g[1] + dz);
        for (const q of rt.squadGroups || []) for (const v of q.units) if (pursuer(v) && Math.hypot(v.pos.x - ox, v.pos.z - oz) < 30) put(v, g[0] - 2 + Math.random() * 4, g[1] + dz * 2);
      }), { must: true });
    }
  } else S.stuck = null;
  // 11/10 クラウドの流し：木戸が破れた後、守兵が口の外へ打って出て本人と木戸の前で斬り合い続け、三百秒余り郭へ入れなかった。
  //   木戸が破れて百秒、本人が木戸の四十五歩の内で戦っていれば、残る守兵は奥へ退く（味方の手も口へ押し入っている）
  const gs = id === 'kinome_sou' ? F.gateKinome?.struct : null;
  // 遠くで待って戻っただけでは退かせない。実際の交戦後、味方と木戸を
  // 押し続けた時間だけ数え、離れたら数え直す。
  const gatePressed = rt.player.u.alive && z.friends > 0 &&
    (!!F['breachHit_' + id] || z.enemies < S.n0);
  if (gs && !gs.alive && z.enemies && gatePressed &&
      Math.hypot(P.x - gs.seg[0] / 2 - gs.seg[2] / 2, P.z - gs.seg[1] / 2 - gs.seg[3] / 2) < 45) {
    S.open ??= rt.t;
    // 11/19 05:35 クラウド echizen 持ち主（act bot 0518・0522 の位置の記録：木戸が破れた後、本人は木戸の口 (-1,-149) で味方八人に挟まれ七十〜八十秒、
    //   斬れる敵に届かず討ち取り0のまま、内の守兵二十八は hold で動かなかった）→ 押し続けて百→五十五秒で奥へ退く
    if (rt.t - S.open > 55) {
      S.open = rt.t;
      rout(rt, z);
      rt.say('一揆の衆徒', '木戸を破られた！　奥へ退け！', 3);
      return;
    }
  } else S.open = null;
  // 11/10 クラウドの流し：副郭の中に本人が立っても、残り十五人が控えの軽い兵や遠い塀の上で、三十歩の内に斬れる敵が一人もおらず
  //   刻限まで五百秒止まった（breachHit が立たないので下の七十五秒の退きも来ない）。郭の中で斬れる敵（同じ高さ・二十五歩の内。
  //   塀の上や切岸の上で動かない守兵は数えない）が三十秒いなければ、残りは退く
  if (z.enemies && z.test(P.x, P.z)) {
    let near = false;
    for (let _k4 = 0, _a4 = rt.army.units, u; _k4 < _a4.length && ((u = _a4[_k4]), true); _k4++) if (fighter(u) && u.team !== rt.player.u.team &&
        Math.abs(u.pos.y - P.y) < 3 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25 &&
        !rt.army.wallBetween(P, -1, u.pos, false)) { near = true; break; }
    S.idle = near ? 0 : (S.idle || 0) + dt;
    // 斬り合っていても残りの数が六十秒減らない（塀の上の弓・届かない所の守兵が混ざる）時も退く（正式の流し：残り十五人のまま百五秒）
    // 届く守兵が無傷のままなら、立っているだけの六十秒で退かせない。
    // 本人の命中か実際の損耗があってから、押し合いの停滞を数える。
    const engaged = !!F['breachHit_' + id] || z.enemies < S.n0;
    if (!engaged) S.cntT = null;
    else if (S.cntV !== z.enemies || S.cntT == null) S.cntT = rt.t;
    S.cntV = z.enemies;
    if (S.idle > 25 || S.cntT != null && rt.t - S.cntT > 60) {
      S.cntT = rt.t;
      S.idle = 0;
      rout(rt, z);
      rt.say('一揆の衆徒', '押し切られるぞ！　奥の守りへ戻れ！', 3);
      return;
    }
  } else {
    // 郭を離れて休んだ時間を、守兵と戦い続けた六十秒に足さない。
    S.idle = 0; S.cntV = null; S.cntT = null;
  }
  // どの郭も本人が守兵へ当てて戦う。副郭・主郭も味方と時計だけでは退かせない。
  if (!F['breachHit_' + id] || !z.test(P.x, P.z)) { S.t = null; return; }
  if (!z.friends || !z.enemies) { S.t = null; return; }
  if (S.t == null) S.t = rt.t;          // 味方が初めて郭に入った時から数える（数が少しずつ揺れても止まらない）
  if (rt.t - S.t < 75) return;
  S.t = rt.t; S.done = true;   // 後から郭へ入った守兵が残れば、また七十五秒で退く
  rout(rt, z);
  rt.say('一揆の衆徒', '郭を捨てよ！　奥で立て直すぞ！', 3);
}

// 四城を押さえた後：峠の主郭から観音丸の北口の先の殿まで、本道を五百メートル余り歩いて戻っていた（11/9 の流し：二百八十秒）。
//   砦の火と知らせを見せた後（十二秒）、場面替えで殿の手前の峠道へ。味方の手も一緒に並べる。ctx：{ front }（殿の前の点）
// 11/22 12:30 クラウド 越前の持ち主（K582・信長で出陣の act bot 2本に1本、殿の段 425〜442秒に倒れた）：場面替えで運ぶのは本人の四十m 内の組だけで、
//   信長の旗本（rt.squad・徒の百人）はつづら折りで百五十m 余り遅れるため主郭に残り、信長一人が殿の十四m 前に置かれ、殿の一揆勢に囲まれて討たれた
//   （POSLOG_X で本人の z の飛びの呼び元を捕まえた＝この cut と roadCut）。信長で遊ぶ時は、動ける旗本を遠くても本人の後ろへ一緒に運ぶ（数は変えない）
function lordHataCarry(rt, put, cx, cz, ok) {
  if (!rt.G?.lord) return;
  const us = (rt.squad || []).filter((u) => u && !u.isPlayer && ok(u));
  us.forEach((u, k) => {
    const a = k * 2.39996, r = 1.6 * Math.sqrt(k + 0.5);
    put(u, cx + Math.cos(a) * r, cz + Math.sin(a) * r);
  });
  if (us.length) try { rt.army.rebuildGrid?.(); } catch (e) { /* 次のコマ */ }
}
export function chaseCut(rt, ctx) {
  const F = rt.flags;
  if (F.echChaseCut) return;
  F.echChaseCut = true;
  rt.after(12, () => {
    if (F.ending || rt.over || F.echGateReached || !rt.player.u.alive) return;
    // 暗転して移す（11/10：見えたまま五百歩飛んでいた）
    askThen(rt, ctx.front.x, ctx.front.z + 14, '峠道の先へ進む', () => k15Fade(rt, () => cut(rt, ctx), '峠道を追う', ''), { must: true });   // 11/25 K667
  });
}
function cut(rt, ctx) {
  const F = rt.flags;
  {
    const f = ctx.front, P = rt.player.u, W = rt.world;
    const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.aiT = 0; u.warpedOnce = true; };
    const ox = P.pos.x, oz = P.pos.z;
    put(P, f.x, f.z + 14);
    // 場面替えの間に息を整えた（追う間の時が過ぎている）。命を八割五分まで戻す
    if (P.maxHp) P.hp = Math.max(P.hp, P.maxHp * 0.85);
    // 12/05 17:40 クラウド 越前の一時間の持ち主（act bot 1713 の位置の記録 316〜354秒：殿の段の場面替えの後、本人の気力が16→7のまま殿の前で斬り合えず二十五秒立つ）：息も整える
    if (rt.player.maxSta) rt.player.sta = Math.max(rt.player.sta, rt.player.maxSta * 0.85);
    for (const q of rt.squadGroups || []) for (const u of q.units) if (pursuer(u) && Math.hypot(u.pos.x - ox, u.pos.z - oz) < 40) put(u, f.x - 3 + Math.random() * 6, f.z + 17 + Math.random() * 5);
    lordHataCarry(rt, put, f.x, f.z + 34, pursuer);
    // 11/18 kinome-owner-1118c（act bot 0215・0218：殿の段 573〜576秒に「続け」を出すと組の三〜五人が皆 逃亡・負傷）：
    //   場面替えで運ぶのは動ける者だけで、傷ついた者は主郭に残る。殿へ懸かる前に、後から登る柴田の手から足りない分を組に入れる（本人の後ろ）
    const want = Math.min(RANKS[rt.G?.rank]?.squad || 0, 12);
    let able = 0;
    for (const u of rt.squad || []) if (pursuer(u) && Math.hypot(u.pos.x - f.x, u.pos.z - f.z - 19) < 30) able++;
    if (rt.makeSquad && want >= 2 && want - able >= 2) {
      try { rt.makeSquad({ x: f.x, z: f.z + 22 }, Math.PI, [{ kind: 'spear', n: want - able, members: [] }]); } catch (e) { /* 呼べなければ今の組のまま */ }
    }
    for (const g of F.echUp || []) {
      if (g.routed || g.order === 'flee') continue;
      // 遠くの将の手は本道を歩かせる。倒れた者も場面替えで運ばない。
      // 組の途中だけを飛ばすと隊の中心が遠くへ戻るため、追手全員の近さを調べる。
      const followers = g.units.filter(pursuer);
      if (!followers.length || followers.some(u => Math.hypot(u.pos.x - ox, u.pos.z - oz) >= 40)) continue;
      for (const u of followers) put(u, f.x - 6 + Math.random() * 12, f.z + 18 + Math.random() * 6);
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0;
      g.pathIdx = Math.max(0, (g.path?.length || 1) - 1);
    }
    // 12/05 19:40 クラウド 越前の一時間の持ち主（act bot 1916-2 の位置の記録 326〜413秒：殿の段の場面替えの後、起こした表の塊・将の手五組（『佐々成政の手 一・二』『織田の後備え 一 二』など）が
    //   本人の百五十〜二百m 後ろの峠道 (0〜20,-222〜-298) を歩いたまま着かず、本人は殿・峠の一揆勢・府中の一揆勢の鉄砲（傷93）を独りで受けて413秒に倒れた）：
    //   場面替えの暗転の間に、本人から百m より遠く峠道を追う味方の手を三つまで、本人の左右（殿の手前）へ一緒に運ぶ（兵は足さず減らさず。?ecchase=old で前）
    if (!(typeof location !== 'undefined' && /[?&]ecchase=old\b/.test(location.search))) {
      const P = rt.player.u, ok = (u) => u.alive && !u.fleeing && !u.woundOut && !u.rearWound;
      const far = rt.army.groups.filter((g) => g.team === P.team && g.count >= 2 && !g.routed && g.order !== 'flee' && !g.isPlayerSquad && !g.isTomo && !g.fixed && !(g.noAI && !g._fjWoke) && !(rt.squadGroups || []).includes(g) && g.anchor &&
        (g.order === 'attack' || g.order === 'path') && (g._fjWoke || g.isReserve || g._rsv || (F.echUp || []).includes(g)))
        .map((g) => ({ g, d: Math.hypot(g.center().x - f.x, g.center().z - f.z) })).filter((o) => o.d > 100).sort((a, b) => a.d - b.d).slice(0, 3);
      far.forEach(({ g }, i) => {
        const sz = f.z + 23 + i * 6;   // 峠道は狭いので、組の後ろへ縦に並べる（道の幅の内）
        for (const u of g.units) if (ok(u)) put(u, f.x - 4 + Math.random() * 8, sz + Math.random() * 5);
        const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g.path = null; g.dest = null; g.echCourt = null;
        g.order = 'attack'; g.stay = false; g._ecRsvSt = null;
        for (const u of g.units) if (u.alive) { u.target = null; u.path = null; u.aiT = Math.random(); }
      });
      if (far.length) try { rt.army.rebuildGrid?.(); } catch (e) { /* 次のコマ */ }
    }
    rt.after(1, () => { if (!F.ending && !rt.over) rt.say('組頭', '追いついたぞ。坂の上に殿が踏みとどまっておる！', 3); });
  }
}

// 観音丸が落ちた後：九十九折りの尾根道を千メートル近く歩き、道の脇の一揆勢と斬り合って
//   木ノ芽峠城の木戸の前まで五百秒余り掛かり、刻限の十八分を越えていた（11/10 クラウドの流し：木戸に着いたのが830秒）。
//   落ちて二十秒（火と台詞を見せた後）、本人がまだ折れ道の下にいれば、暗転して木戸の七十歩手前の峠道へ。
//   前田・佐々・不破の手と、本人のそばの組の者も一緒に並べる。ctx：{ below（この南北より南なら送る）, at（本人を置く点）, ahead（手を置く南北）}
// 12/25 11:30 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描く 1109 の★「兵が一息で飛んだ」80秒：井楼・走り櫓の鉄砲衆 (3,-253)→(29,-599)）：
//   場面替えで観音丸のそばの手を木戸の前へ運ぶ時、櫓の上に据えた撃ち手（wallShooters の g.p7・u.perch）も運ばれ、次のコマに櫓の上へ戻されて
//   本人のそばから一息で消えていた（映っていた兵が消える）。据えた撃ち手は運ばない（兵の数は同じ・?k1225etw=0 で前）
const ETW_OFF = typeof location !== 'undefined' && /[?&]k1225etw=0\b/.test(location.search);
const perched = (g) => !ETW_OFF && (g.p7 || g.yoseTower || g.units?.some((u) => u.perch));
export function roadCut(rt, ctx) {
  const F = rt.flags;
  if (!F.kannonFell || F.echAdv || F.ending || rt.over) return;
  const P = rt.player.u;
  if (F.echRoadCut) {
    // 11/10 正式の流し：主郭の段なのに、本人が九十九折りを下って殿の一揆勢と斬り合い、刻限が切れた（三度）。
    //   峠の城の段の間に折れ道の下へ三十秒いれば、また暗転して木戸の前へ戻す
    if (!P.alive || P.pos.z > ctx.below) { F.echBelowT = null; return; }
    F.echBelowT ??= rt.t;
    if (rt.t - F.echBelowT < 30) return;
    F.echBelowT = null;
  } else {
    if (F.souFell) return;
    if (F.echKannonFellT == null) F.echKannonFellT = rt.t;
    // 11/18 K358 クラウド kaito2（iMac の検品「段2の登りが本人一人」）：落ちて二十秒の間に組頭の本人だけが馬で本道を駆け上がり、組を置き去りにした。
    //   三秒で場面替えし、観音丸のそばの組を一緒に木戸の前へ運ぶ
    if (rt.t - F.echKannonFellT < 3) return;
    if (!P.alive || P.pos.z > ctx.below) { F.echRoadCut = true; return; }
    F.echRoadCut = true;
  }
  const W = rt.world, first = !F.echRoadCutDone;
  F.echRoadCutDone = true;
  // 12/25 14:35 クラウド 越前の一時間の持ち主（K582 act bot 1244 の★ 104秒：蜂屋頼隆の手の足軽が木戸の手前 (5,-182) で行き先 (17,-578)＝四百m 後ろの観音丸のまま二十秒立つ・画面の外）：
  //   運んだ兵の古い歩き先（u.moveTo）を残すと、遠くで考えを間引かれた兵（farSim）は考え直すまで観音丸へ歩いて戻ろうとして塀に塞がれる。運ぶ時に歩き先を捨て、すぐ考え直させる（cut・fukuCut も同じ）
  const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.vel && (u.vel.x = u.vel.z = 0); u.target = null; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; };
  if (F._roadAskT != null && rt.t - F._roadAskT < 20) return;
  F._roadAskT = rt.t;
  askThen(rt, ctx.at.x, ctx.at.z, '木戸の前の坂へ進む', () => {   // 11/25 K667：勝手に飛ばさず、ボタンを押した時だけ
  k15Fade(rt, () => {
    const ox = P.pos.x, oz = P.pos.z, f = ctx.at;
    put(P, f.x, f.z);
    if (P.maxHp) P.hp = Math.max(P.hp, P.maxHp * 0.85);
    // 12/05 17:40 クラウド 越前の一時間の持ち主（act bot 1713 の位置の記録 316〜354秒：殿の段の場面替えの後、本人の気力が16→7のまま殿の前で斬り合えず二十五秒立つ）：息も整える
    if (rt.player.maxSta) rt.player.sta = Math.max(rt.player.sta, rt.player.maxSta * 0.85);
    // 12/05 クラウド 越前の持ち主（act bot 1317 の位置の記録：場面替えの時に本人の組十三人のうち五人が二十九〜五十二m 先で守兵を追い、
    //   四十m の枠から漏れて観音丸に残り、副郭・主郭の段（190〜300秒）まで本人の三百〜四百m 後ろを歩き続けた＝本人の十五m 内の味方0〜5）→ 本人の組は九十m まで一緒に運ぶ
    for (const q of rt.squadGroups || []) for (const u of q.units) if (!q.routed && u.alive && !u.fleeing && !u.woundOut && !u.rearWound && Math.hypot(u.pos.x - ox, u.pos.z - oz) < 90) put(u, f.x - 4 + Math.random() * 8, f.z + 1 + Math.random() * 5);   // 12/05 ⑥：組は本人の前（坂の上）へ。後ろに置くと後ろから見る画面に一人も写らなかった
    lordHataCarry(rt, put, f.x, f.z - 24, (u) => u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.group?.routed);
    // K365 クラウド（11/18 cloud-27 の写真③✕）：三百六十五m の一気の移りの直後、本人の組しか付いて来ず、画面に兵が一人しか写らなかった。
    //   観音丸のそばにいた味方の手（前田らの手が無い時も）を二つまで、本人の後ろ（木戸の前の坂）へ一緒に運ぶ
    {
      const near = rt.army.groups.filter((g) => g.team === P.team && g.count && !g.routed && !perched(g) && !g.isPlayerSquad && !g.isTomo && !(rt.squadGroups || []).includes(g) && g.anchor)
        .map((g) => ({ g, d: Math.hypot(g.center().x - ox, g.center().z - oz) })).filter((o) => o.d < 70).sort((a, b) => a.d - b.d).slice(0, 2);
      near.forEach(({ g }, i) => {
        const sx = f.x + (i ? 6 : -6);
        for (let _k5 = 0, _a5 = g.units, u; _k5 < _a5.length && ((u = _a5[_k5]), true); _k5++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) put(u, sx - 3 + Math.random() * 6, f.z + 2 + Math.random() * 8);
        const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g.path = null; g.dest = null;
        if (g.order === 'path' || g.order === 'move') g.order = 'hold';
      });
      // 12/12 04:40 クラウド 越前の一時間の持ち主（天王寺の関所 T=180 で点61・段1（木戸の前 55〜169秒）の本人の百m 内の味方が四十〜六十人＝
      //   描かずの探りで、場面替えの後 前田・柴田・佐々・不破・明智らの手 三百五十人が観音丸 (0〜25,-557〜-578) に残り、百十秒かけて尾根道を歩き、
      //   段1 の終わりでも本人の百五十m 後ろ）：初めの場面替えでは、観音丸のそばの手（百五十m 内・五つまで）も木戸の前の坂（本人の十二〜七十五m 後ろの本道）へ一緒に運ぶ。
      //   兵は足さず減らさず。?k1212ec2=0 で前
      if (first && !(typeof location !== 'undefined' && /[?&]k1212ec2=0\b/.test(location.search))) {
        const moved = new Set(near.map((o) => o.g));
        const more = rt.army.groups.filter((g) => g.team === P.team && g.count && !g.routed && !perched(g) && !g.isPlayerSquad && !g.isTomo && !g.honjin && !g.hatamoto && !g.noAI && !moved.has(g) &&
          !(F.echGoryu?.groups || []).includes(g) && !(rt.squadGroups || []).includes(g) && g.anchor)
          .map((g) => ({ g, d: Math.hypot(g.center().x - ox, g.center().z - oz) })).filter((o) => o.d < 150).sort((a, b) => a.d - b.d).slice(0, 5);
        more.forEach(({ g }, i) => {
          const z0 = f.z - 10 - i * 9;
          for (let _k = 0, _a = g.units, u; _k < _a.length && ((u = _a[_k]), true); _k++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) put(u, f.x - 3.5 + Math.random() * 7, z0 - Math.random() * 10);
          const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g.path = null; g.dest = null; g.focus = null; g.assault = null; g.echCourt = null; g.stay = false;
          // 本人の後ろへ呼ばれていた手（ally_follow.js）の残りの道順を捨てる（観音丸の後ろの古い所へ歩いて戻っていた）
          g.onArrive = null; g.keepMoveOrder = false; g._fjMoving = false; if (g._fjR) g._fjR = { ...g._fjR, x: c.x, z: c.z, _gu: null };
          g.order = 'attack'; g.seekRange = 45; g.aggro = 35; g.formation = 'column';
          // 置いた所で敵を待たず、本人の後から木戸内の郭へ道で上がる（着けば攻め・goryu.js toCourt）
          const sou = F.SZ?.byId?.kinome_sou; if (sou?.pos && sou.owner !== 'friend') try { toCourt(rt, g, sou); } catch (e) { /* 道が引けなければ構えのまま */ }
        });
      }
    }
    const G = first ? F.echGoryu : null;   // 二度目からは本人と組だけ戻す（前田らの手は郭の中に残す）
    for (let _k6 = 0, _a6 = G?.groups || [], g; _k6 < _a6.length && ((g = _a6[_k6]), true); _k6++) {
      if (!g.count || g.routed) continue;
      const dx = g.units[0] ? (g.units[0].pos.x > 0 ? 3 : -3) : 0;
      for (let _k7 = 0, _a7 = g.units, u; _k7 < _a7.length && ((u = _a7[_k7]), true); _k7++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) put(u, f.x + dx - 2 + Math.random() * 4, ctx.ahead + Math.random() * 8);
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0;
      if (g.order === 'path' && G.route?.length) { g.path = [[c.x, c.z], ...G.route.filter(([, z]) => z > c.z + 2)]; g.pathIdx = 0; }
    }
    // 送った先より下（折れ道）に残る本道の小勢は、追い越された事にして谷へ散らす。
    //   残すと bot も人も折れ道を引き返して二百秒斬り合っていた（11/10 クラウドの流し）
    for (const b of first ? F.roadGuards || [] : []) {
      const g = b?.real;
      if (!g?.count || g.routed || g === F.echTail) continue;
      const c = g.center();
      if (c.z > f.z - 6) continue;
      g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: c.x < 0 ? -1 : 1, z: 0 };
      for (let _k8 = 0, _a8 = g.units, u; _k8 < _a8.length && ((u = _a8[_k8]), true); _k8++) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; }
    }
    F.statusAt = 0;
  }, first ? '尾根道を上り詰めた' : '', first ? '木ノ芽峠城の木戸の前' : '');
  if (first) rt.after(1.5, () => { if (!F.ending && !rt.over) rt.say('前田利家', '木戸はすぐそこじゃ。打ち破って中へ押し入れ！', 3.4); });
  }, { must: true });
}

// 11/19 05:25 クラウド echizen 持ち主（act bot 0515 の位置の記録：木戸内が落ちた 217秒から副郭の口まで、本人は敵0の尾根道を百二十m 余り
//   ひとりで駆け、副郭に着くまで三十五〜四十秒なにも起きなかった・全体 443〜468秒で4〜7分を越える）。
//   木戸内が落ちて四秒、本人が副郭の南の口から四十m より南にいれば、暗転して口の二十m 手前へ。そばの組と味方の手（二つまで）も一緒に運ぶ。字は出さない
export function fukuCut(rt) {
  const F = rt.flags;
  if (!F.souFell || F.echFukuCut || F.echAdv || F.ending || rt.over || !F.SZ?.byId) return;
  const fuku = F.SZ.byId.kinome_fuku, P = rt.player.u;
  if (!fuku || fuku.owner === 'friend') { F.echFukuCut = true; return; }
  F.echSouFellT ??= rt.t;
  if (rt.t - F.echSouFellT < 4) return;
  F.echFukuCut = true;
  const g0 = KINOME_PLAN.kuruwa.find((k) => k.id === 'kinome_fuku')?.gapAt?.[0];
  if (!g0 || !P.alive || P.pos.z > g0[1] - 40) return;
  const W = rt.world, f = { x: g0[0], z: g0[1] - 20 };
  const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.vel && (u.vel.x = u.vel.z = 0); u.target = null; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; };
  askThen(rt, f.x, f.z, '副郭の口へ進む', () => {   // 11/25 K667
  k15Fade(rt, () => {
    const ox = P.pos.x, oz = P.pos.z;
    put(P, f.x, f.z);
    for (const q of rt.squadGroups || []) for (const u of q.units) if (pursuer(u) && Math.hypot(u.pos.x - ox, u.pos.z - oz) < 90) put(u, f.x - 4 + Math.random() * 8, f.z + 1 + Math.random() * 5);   // 12/05 ⑥：組は本人の前へ・九十m まで一緒に（roadCut と同じ。act bot 1417-2 の 185秒＝本人が組を四十m より先に置いて駆け、副郭の口で十五m 内の味方0）
    const near = rt.army.groups.filter((g) => g.team === P.team && g.count && !g.routed && !perched(g) && !g.isPlayerSquad && !g.isTomo && !(rt.squadGroups || []).includes(g) && g.anchor)
      .map((g) => ({ g, d: Math.hypot(g.center().x - ox, g.center().z - oz) })).filter((o) => o.d < 70).sort((a, b) => a.d - b.d).slice(0, 2);
    near.forEach(({ g }, i) => {
      const sx = f.x + (i ? 6 : -6);
      for (let _k9 = 0, _a9 = g.units, u; _k9 < _a9.length && ((u = _a9[_k9]), true); _k9++) if (pursuer(u)) put(u, sx - 3 + Math.random() * 6, f.z + 2 + Math.random() * 8);
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0;
      if (g.echCourt) { g.echCourt = null; try { toCourt(rt, g, F.SZ.byId.kinome_fuku); } catch (e) { /* 郭へ寄せられなければ持ち場のまま */ } }
      else if (g.order === 'path' || g.order === 'move') { g.path = null; g.dest = null; g.order = 'hold'; }
    });
    // 12/12 04:50 クラウド 越前の一時間の持ち主（天王寺の関所の探り：この場面替えの後の段2 で本人の百m 内の味方が二十四人・明智・佐々らの手 百人余りが
    //   木戸内 (1〜21,-135〜-164) に残り、本人の百二十m 後ろ）：木戸内のそばの手（百五十m 内・五つまで）も口の手前の坂（本人の八〜五十m 後ろ）へ運び、副郭へ道で上げる。
    //   兵は足さず減らさず。?k1212ec2=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212ec2=0\b/.test(location.search))) {
      const moved = new Set(near.map((o) => o.g));
      rt.army.groups.filter((g) => g.team === P.team && g.count && !g.routed && !perched(g) && !g.isPlayerSquad && !g.isTomo && !g.honjin && !g.hatamoto && !g.noAI && !moved.has(g) &&
        !(rt.squadGroups || []).includes(g) && g.anchor)
        .map((g) => ({ g, d: Math.hypot(g.center().x - ox, g.center().z - oz) })).filter((o) => o.d < 150).sort((a, b) => a.d - b.d).slice(0, 5)
        .forEach(({ g }, i) => {
          const z0 = f.z - 8 - i * 8;
          for (let _k = 0, _a = g.units, u; _k < _a.length && ((u = _a[_k]), true); _k++) if (pursuer(u)) put(u, f.x - 3.5 + Math.random() * 7, z0 - Math.random() * 7);
          const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g.path = null; g.dest = null; g.focus = null; g.assault = null; g.echCourt = null; g.stay = false;
          // 本人の後ろへ呼ばれていた手（ally_follow.js）の残りの道順を捨てる（観音丸の後ろの古い所へ歩いて戻っていた）
          g.onArrive = null; g.keepMoveOrder = false; g._fjMoving = false; if (g._fjR) g._fjR = { ...g._fjR, x: c.x, z: c.z, _gu: null };
          g.order = 'attack'; g.seekRange = 45; g.aggro = 35;
          try { toCourt(rt, g, fuku); } catch (e) { /* 道が引けなければ構えのまま */ }
        });
    }
    F.statusAt = 0;
  }, '', '');
  rt.after(1.2, () => { if (!F.ending && !rt.over) rt.say('組頭', '副郭はすぐ上じゃ。押し入れ！', 2.8); });
  }, { must: true });
}
