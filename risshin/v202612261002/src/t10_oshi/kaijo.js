// ======================================================================
// 忍城攻め　終幕「開城」（14〜16分）　docs/toyo15_plan_1108.md の 13
// 史実：水攻めでも城は沈まず、七月五日に小田原が開城。城主の成田氏長の言葉で、忍城は七月十六日ごろに明け渡された。
//   寄せ手は自力で落とせなかった（docs/oshi_spec_1109.md：「陥落」でなく「開城」。城は最後まで水の上に残る）。
// 遊び：切れ口を塞いだ後、時が飛ぶ。使番「小田原城、開城。」一瞬静か。任務は「城方の使者を迎えよ」へ。
//   佐間口の門が開き、城の者が槍を伏せて出てくる。成田の旗が下がり、成田長親が三成の名代に城を渡す。主人公は門前で見届ける。
// 入れ方：b_t10_oshi.js の update（切れ口が塞がった所）で start(rt, C)、tick(rt, dt, C)。見届けると def.win(rt)。
// ======================================================================
import { enemyGroup, allyGroup, nm } from '../bhelp.js';
import { nobori, kobune } from '../props.js';
import { sfx } from '../audio.js';

const WATCH = 42;   // 門が開いてから、見届けて締めるまで（秒）

export function start(rt, C) {
  const F = rt.flags;
  if (F.step >= 8) return;
  F.step = 8; F.stepT = rt.t;
  // 門前へ移る前に一斉射撃を止める。半秒ごとの本体の確認まで待つと、開城の知らせの最中にも矢が降る。
  F.noVolley = true;
  rt.setPhase('kaijo');
  rt.obj('main', C.MISSIONS[7], 'main');
  const K = F.kai = { t0: rt.t, jump: rt.t };
  // 時が飛ぶ（七月半ば）。誰も刃を交えない
  for (const g of rt.army.groups) if (g.team === 1) for (const u of g.units) if (u.alive && !u.gone && !u.invuln && !C.near(u.pos, C.CASTLE, 30)) (C.hideOffKF ? C.hideOffKF(rt, u) : rt.army.despawn(u));   // K1226KF：画面の中の者は退かせて画面の外で外す
  for (const g of rt.army.groups) if (g.team === 0 || g.team === 1) {
    g.peaceful = true; g.fire = false; g.aggro = 0;
    // 11/17 ム三 見回り：味方の侍が戦場の外 (-177,174) へ行き先を持ったまま残った。開城の段は寄せ手をその場で待たせる
    if (g.team === 0 && !g.player) { g.order = 'hold'; g.dest = null; }
    // 11/18 見回り（act bot 851秒：味方の侍が (-177,170) に五回）：待たせる要（anchor）が枠の外のままだと、戦が終わって枠の引き戻しが止まった後に外へ歩いた。要と兵を枠の十歩内へ
    if (g.team === 0 && !g.player) {
      const L = (rt.world?.def?.moveLim || 176) - 10, cl = (v) => Math.max(-L, Math.min(L, v));
      if (g.anchor) { g.anchor.x = cl(g.anchor.x); g.anchor.z = cl(g.anchor.z); }
      // それでも戦の終わりの十秒に (-175,-177) へ歩いた（act bot 879秒）。枠の端の十五歩内の組は、開城の間その場に立たせる
      if (!g.isPlayerSquad && !g.isTomo && g.anchor && (Math.abs(g.anchor.x) > L - 15 || Math.abs(g.anchor.z) > L - 15)) { g.fixed = true; g.stay = true; g.directOrders = true; for (const u of g.units) u.moveTo = null; }
      for (const u of g.units) if (u.alive && !u.gone && (Math.abs(u.pos.x) > L || Math.abs(u.pos.z) > L)) { u.moveTo = null; u.pos.x = cl(u.pos.x); u.pos.z = cl(u.pos.z); u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos); }
    }
    // 11/17 クラウド04 見回り：城の脇に残った討てない正木丹波守へ act bot が斬りかかり「傷がつかない」と出た。開城の段は城方を的にしない
    for (const u of g.units) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; if (g.team === 1) u.noTarget = true; }
  }
  rt.world.setTime('day'); rt.world.setRainTarget?.(0);
  // 浅瀬の土手は狭い。組は土手に沿って二列の縦に並べる（横へ広げると沼の水に腰まで立った）
  // 11/28 クラウド忍城の持ち主（act bot 879秒 ★3回「組の侍が (15,-5)→(-51,-62) と一息で飛ぶ」）：本人の移しはボタン待ち（K667）なのに組だけ先に置き直していた。
  //   本人が移る時（暗転の中）だけ一緒に並べる。歩いて行く時は組はいつも通り本人に付いて歩く
  const lineUp = () => { const ux = Math.SQRT1_2, uz = Math.SQRT1_2;   // 門から浅瀬の手前への向き
    (rt.squad || []).forEach((o, i) => { if (!o.alive || o.gone) return; const k = 8 + (i >> 1) * 1.3, sd = (i % 2 ? 0.8 : -0.8), x = C.FRONT.x + ux * k + uz * sd, z = C.FRONT.z + uz * k - ux * sd;
      o.pos.set(x, rt.world.heightAt(x, z), z); if (o.vel) o.vel.x = o.vel.y = o.vel.z = 0; if (o.mesh) o.mesh.position.copy(o.pos); o.warpedOnce = true; }); };
  C.warp(rt, C.FRONT.x + 6, C.FRONT.z + 6, Math.atan2(C.GATE.x - C.FRONT.x, C.GATE.z - C.FRONT.z), undefined, lineUp);
  rt.banner('七月　小田原開城', '佐間口で、城方の使者を迎えよ');
  sfx('taiko', 0.4);
  // 城の門の脇に、城の舟が繋がれている（城の者が水の上を行き来した舟）
  K.boats = C.KAIJO_BOATS.map(([dx, dz]) => { const b = kobune(C.FRONT.x + dx - 4, (F.lakeY ?? -0.6) + 0.05, C.FRONT.z + dz - 4, Math.PI / 4, 6); if (b) rt.scene.add(b); return b; });
  rt.after(2, () => rt.say('使番', '小田原城、開城。', 2.6));
  rt.after(7, () => rt.say('使番', '北条氏直殿、城を出て殿下の陣へ下られました', 3.2));
  rt.after(11, () => rt.say(nm(rt), '……忍の城は、まだ落ちておらぬのに', 3));
  rt.after(15, () => rt.say('石田三成', '城主の氏長は小田原で降った。その言葉で、この城も開く', 3.4));
  rt.after(19, () => open(rt, C));
}

// 門が開き、城の者が槍を伏せて出てくる。成田の旗が下がる
function open(rt, C) {
  const F = rt.flags, K = F.kai;
  if (K.open) return;
  K.open = rt.t;
  C.openDoor(rt);
  // 本丸に座る長親を退場させてから門前へ移す。同じ本人を二人残さない。
  if (F.naritaU?.alive && !F.naritaU.gone) rt.army.despawn(F.naritaU);
  // 11/18 チ四（act bot 813秒：長親の手の侍が (-93,-106)⇄(-92,-112) と一息で飛ぶ三回）：頭の長親が抜けた後、本丸の侍が囲みの押し戻しで行き来した。長親と一緒に城を出る者として本丸の手の侍も下げる
  if (F.narita) for (const u of F.narita.units) if (u.alive && !u.gone && u !== F.naritaU) rt.army.despawn(u);
  const at = { ...C.INSIDE }, sit = { x: C.FRONT.x - 1, z: C.FRONT.z - 1 };
  // 12/12 07時 UTC クラウド 忍城の持ち主（重さ・全アカウントの最優先）：門が開くコマで成田の者十三人・名代七人を一度に作っていた（一コマ二十人）。
  //   長親だけその場で作り、残りは一コマ二人ずつ組む（queue・数と並びは同じ。城の内から歩いて出るので組む 0.3 秒は見えない）。?k1212kaiq=0 で前
  const kq = !(typeof location !== 'undefined' && /[?&]k1212kaiq=0/.test(location.search));
  const calm = (g) => { for (const u of g.units) { u.invuln = true; u.noTarget = true; } };
  K.out = enemyGroup(rt, { faction: 'narita', name: '城を出る成田の者', anchor: at, facing: Math.PI * 0.25, width: 5, noAI: true, noRout: true, order: 'move', dest: sit, speed: 1.6, aggro: 0, ...(kq ? { queue: 'rest', onFull: calm } : {}) },
    C.dress([{ type: 'busho', n: 1, o: { name: '成田長親', invuln: true, horse: false, hat: 'kabuto_m' } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 8 }], C.HOJO));
  K.out.peaceful = true; K.out.fire = false; K.out.arriveNoncombat = true;   // 狙えない兵（noTarget）も着いた数に入れる。入れないと着かず、膝をつかなかった
  calm(K.out);
  K.out.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q._kneel = true; };   // 膝をつくのは門を出た者から（tick）。枡形の内で膝をつくと後ろが詰まった
  // 11/18 17:30 UTC 持ち主（oshi_spec 印象5「門が開き城方兵が出てくる」：出てくるのが長親の組十三人だけで、三千の籠城が明け渡す重みが無かった）：
  //   長親の後ろから、槍を伏せた城兵が二つの列で土橋へ出て膝をつく（本物の兵・手を出さない・狙えない）
  K.files = [];
  [[3, 3.6], [7, 1.2]].forEach(([dt, k]) => rt.after(dt, () => {
    if (F.step !== 8) return;
    const g = enemyGroup(rt, { faction: 'narita', name: '槍を伏せた城兵', anchor: { ...C.INSIDE }, facing: Math.PI * 0.25, width: 3, noAI: true, noRout: true, order: 'move', dest: { x: C.GATE.x + k, z: C.GATE.z + k }, speed: 1.4, aggro: 0, ...(kq ? { queue: calm } : {}) },
      C.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }], C.HOJO));
    if (!g) return;
    g.peaceful = true; g.fire = false; g.arriveNoncombat = true;
    calm(g);
    g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q._kneel = true; };
    K.files.push(g);
  }));
  // 寄せ手の兵は手を出さない
  for (const g of rt.army.groups) if (g.team === 0) { for (const u of g.units) u.target = null; }
  // 三成の名代（浅野の手の侍）が門前で受け取る
  K.recv = allyGroup(rt, { faction: 'ishida', name: '三成の名代', fullStrength: true, anchor: { x: C.FRONT.x + 3, z: C.FRONT.z + 3 }, facing: Math.atan2(-1, -1), width: 2, aggro: 0, order: 'hold', noAI: true, fixed: true, ...(kq ? { queue: true } : {}) },
    C.dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 4 }], C.ISHI));
  K.recv.peaceful = true;
  sfx('wood', 1);
  rt.say('三成の名代', '門が開くぞ！　手を出すな。槍を下げよ', 3.2);
  rt.after(7, () => rt.say('成田長親', '城は明け渡す。城の者の命、お頼み申す', 3.6));
  rt.after(11.4, () => rt.say('三成の名代', '殿下の仰せじゃ。城の者の命は助ける。女子供も城を出よ', 3.6));
  rt.after(15, () => rt.say('成田の侍', '城はまだ落ちておらぬ。主家が降ったゆえ、槍を置くまで', 3.4));
  rt.after(16, () => {
    // 成田の旗が下がり、門の前に石田の旗が立つ
    K.lower = rt.t;
    K.flag = nobori(rt.world, C.FRONT.x + 1.5, C.FRONT.z - 1.5, 'ishida', 5);
    if (K.flag) { K.flag.position.y -= 5; rt.scene.add(K.flag); }
  });
  rt.after(21, () => rt.say('石田三成', '……', 1.6));
  rt.after(24, () => rt.say(nm(rt), '結局、落とせなかった。', 3));
  // 11/19 k365-cloud-41（K306 史実・伝え）：城主氏長の娘の甲斐姫は、籠城の間に自ら打って出て寄せ手を追い返したと伝わる。開城の列の中にその姿を見る
  // 12/05 09:35 UTC クラウド 忍城の持ち主（指示書 oshi_spec_1109.md の「甲斐姫の伝承を確かな史実扱い」は禁止）：見た事として言い切らず、兵の噂と分かる言い方に
  rt.after(28, () => { if (F.step === 8) rt.say('石田勢の古参', '出て来る中に緋縅の女武者がおる……城主の娘御、甲斐姫じゃと皆が噂しておる。打って出て我らを追い返したという話、まことかどうかは知らぬがな', 5); });
}

export function tick(rt, dt, C) {
  const F = rt.flags, K = F.kai;
  if (!K || F.step !== 8) return;
  // 開城の後は誰も刃を交えない
  // 11/28 15:40 クラウド 忍城の一時間の持ち主（K582 流れの崩れ）：勝った後の続きの段（toyotomi_more の「開城を肯ぜぬ城兵」「舟の鉄砲組」）の間も
  //   毎コマ城方の狙いを消し noTarget を付けていたので、寄せた組が本人の五m 先で六十秒立ち尽くし、本人も斬れず二段とも〔失〕（act bot 2本とも・段8 討0）。
  //   続きの段の間は止めない（膝をついた成田の者は開城の時に付けた noTarget のまま的にならない）
  if (K.jump && F.k652m !== 'on') for (const u of rt.army.units) if (u.alive && (u.team === 0 || u.team === 1)) {
    u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
    if (u.team === 1) u.noTarget = true;
  }
  // 11/28 16:20 クラウド 忍城の一時間の持ち主（K582・act bot --mobile 900秒 ★★「遠くの備 5人が (-104,-105) で重なって止まる・号令 flee・行き先無」）：
  //   開城の時に城の三十歩内にいて消さなかった城方の崩れた組が、浮き城の島の際で逃げ場を失い押し合った。本人から三十五歩より遠い者は城へ戻ったものとして外す
  // 11/28 19:15 クラウド 忍城の一時間の持ち主（act bot --mobile 976秒 ★★「遠くの備 5人が (-104,-105) で重なって止まる・号令 move・行き先無」）：崩れていない城の備も、門が開いた後は狙えず行き先も無く島の際で押し合った。門が開いた後は、明け渡しの列でない城の内の者も同じく城へ戻ったものとして外す
  if (!(K.fledT > rt.t)) { K.fledT = rt.t + 1;
    for (const g of rt.army.groups) if (g.team === 1 && g !== K.out && !(K.files || []).includes(g)) for (const u of g.units)
      if (u.alive && !u.gone && !u.name && !u.invuln && (u.fleeing || g.order === 'flee' || g.routed || (K.open && F.k652m !== 'on')) && C.near(u.pos, C.CASTLE, 30) && !C.near(u.pos, rt.player.u.pos, 35) && (!C.unseenKF || C.unseenKF(rt, u))) rt.army.despawn(u); }
  // 11/21 クラウド持ち主（act bot 817秒：味方の侍が (-169,177) に六回）：始めに枠へ寄せても、後で組の並びが枠を越えた。開城の間は毎コマ枠の一歩内へ留める
  { const L = (rt.world?.def?.moveLim || 176) - 1;
    for (const u of rt.army.units) if (u.alive && !u.gone && (Math.abs(u.pos.x) > L || Math.abs(u.pos.z) > L)) {
      u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z));
      if (u.moveTo && (Math.abs(u.moveTo.x) > L || Math.abs(u.moveTo.z) > L)) u.moveTo = null;
      if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
    } }
  // 11/18 17:40 UTC 持ち主（描かずの数え：門が開いて二十秒たっても長親の組十五人のうち十一人が枡形の内で押し合い、門から出たのは四人）：
  //   門を出る城の者は、門の口の手前九歩から門の筋（真ん中）へ寄せ、一列で抜けさせる
  for (const g of [K.out, ...(K.files || [])]) if (g) for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    const dx = u.pos.x - C.GATE.x, dz = u.pos.z - C.GATE.z;
    const fw = (dx + dz) * Math.SQRT1_2, sd = (dx - dz) * Math.SQRT1_2;
    if (g._kneel && fw > 1.5 && u.name !== '成田長親') { const sl = g.slotPos(u.slot, g.initial); if ((u.pos.x - sl.x) ** 2 + (u.pos.z - sl.z) ** 2 < 2.5) u._crouch = true; }
    if (fw < -9 || fw > 1.5 || Math.abs(sd) < 0.5) continue;
    const m = Math.min(Math.abs(sd) - 0.4, dt * 1.6) * Math.sign(sd), f = dt * 0.9;
    u.pos.x += -m * Math.SQRT1_2 + f * Math.SQRT1_2; u.pos.z += m * Math.SQRT1_2 + f * Math.SQRT1_2;
    u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  }
  if (K.lower) {
    const k = Math.min(1, (rt.t - K.lower) / 6);
    for (const f of F.naritaFlags || []) { if (f.userData.y0 == null) f.userData.y0 = f.position.y; f.position.y = f.userData.y0 - k * 5; if (k >= 1) f.visible = false; }
    if (K.flag && K.flag.userData.y1 == null) K.flag.userData.y1 = K.flag.position.y;
    if (K.flag) K.flag.position.y = K.flag.userData.y1 + k * 5;
  }
  const P = rt.player.u;
  // 門前で見届けるまで締めない。離れた本人や討たれた本人を時刻だけで勝ちにしない。
  const watching = P.alive && K.open && C.near(P.pos, C.FRONT, 18);
  // 門前を少し離れても、既に見届けた時間は失わない。遠くにいる間は進めない。
  K.watch = (K.watch || 0) + (watching ? dt : 0);
  // 11/21：勝った後の十秒は戦の update が止まり、組が枠の外の行き先へ歩いた（act bot 883秒 (-177,172)）。勝つ時に寄せ手をその場で止める
  // 開城を見届けた後の続きの任務では、この処理を繰り返して味方を固定しない。
  if (!K.finished && watching && K.watch >= WATCH) {
    K.finished = true;
    C.def.win(rt);
    // 続きの任務が始まった時は味方を固定せず、締めの見張りも走らせない。
    if (!rt.over) return;
    for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.isTomo) { g.order = 'hold'; g.dest = null; g.fixed = true; g.stay = true; g.directOrders = true;
      for (const u of g.units) { u.moveTo = null; if (u.vel) u.vel.x = u.vel.z = 0; }
      if (g.anchor && g.units[0]) { g.anchor.x = g.units[0].pos.x; g.anchor.z = g.units[0].pos.z; } }
    // 止めても (-177,172) に出た（act bot 956秒）。勝った後は戦の update が呼ばれないので、締めの間は時の仕掛けで枠の一歩内へ留める
    const L = (rt.world?.def?.moveLim || 176) - 1;
    const keep = () => { for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && (Math.abs(u.pos.x) > L || Math.abs(u.pos.z) > L)) {
      u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z)); u.moveTo = null; u.warpedOnce = true;
      if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; } }
      if (!rt.ended) rt.after(0.1, keep, true); };
    keep();
  }
}

export function pin(rt, C) {
  const F = rt.flags, K = F.kai;
  if (!K || F.step !== 8) return undefined;
  // 小田原開城の知らせを待つ間も、見届ける場所を消さない。
  return { x: C.FRONT.x + 2, z: C.FRONT.z + 2, r: 8, label: '佐間口の門前' };
}

export function bot(b, inp, T, C) {
  const F = b.flags;
  if (F.step !== 8) return false;
  T.goTo(b.player, inp, C.FRONT.x + 3, C.FRONT.z + 3, 3);
  return true;
}
