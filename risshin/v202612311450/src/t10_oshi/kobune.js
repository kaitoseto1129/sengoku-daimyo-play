// ======================================================================
// 忍城攻め　「城は水に浮かぶ」の段（6〜9分）　docs/toyo15_plan_1108.md の 13
// 史実：堰を切って水を入れると、城のまわりは一面の水になり、城は島のように浮いた（浮き城）。城兵は舟で出て寄せ手を悩ませた。
//   同じ六月、関東の北条の城は次々に開いた（鉢形城は六月十四日に開城。韮山はなお抵抗し、八王子へは前田・上杉の勢が向かった）。
// 遊び：時が飛び、水の満ちた沼に城が浮かぶ（水位はこの段の始めにもう一段上がり、田の小屋や木が沈んでいく）。
//   夕暮れ、城から小舟が三度、堤の内の岸へ寄せて兵を揚げる。城兵の狙いは主人公でなく堤（土を掘り、杭を抜く）。
//   堤の傷みは命の棒でなく、傾く杭・崩れる土・染みる水・亀裂で見せ、城兵を払うと人足が直す（docs/oshi_spec_1109.md 9〜11分）。
//   別の戦場の知らせが本陣から届く。三度目を退けると、六月十八日の大雨の夜（堤が切れる段）へ。
// 入れ方：b_t10_oshi.js の openWeir の後に start(rt, C)、update で tick(rt, dt, C)。
// ======================================================================
import { allyGroup, enemyGroup, nm } from '../bhelp.js';
import { kobune } from '../props.js';
import { sfx } from '../audio.js';

const DIKE_PTS = [[-22, 14], [0, 0], [20, -13]];  // 舟が寄せる堤の三か所（区の西・真ん中・東）
const WAVES = [[0, 1], [1], [0, 1, 2]];           // 寄せの度ごとに使う岸（三度目は三か所から）。11/19 クラウド持ち主：侍大将の二度目は区の真ん中の岸へ（東の岸は本人の居る西・中の岸から五十歩離れ、act bot 3戦とも会えずに舟へ退かれた）
const WAVE_AT = [6, 32, 58];   // 12/03 クラウドせ（K582 Web 版 945秒＝長すぎ）：寄せの間を詰めた（前は 6・40・74。舟と兵の数は同じ）
// 12/19 23時 UTC クラウド 忍城の持ち主（act bot --mobile 2306 560秒★★「行き先の印に着いても任務札も台詞も変わらず、敵も寄って来ない」）：印は漕ぎ寄せる舟の岸を指すが、
//   本人が先に着くと舟が岸へ着くまで何も起きなかった→本人が印の岸の十歩内に来たら、その舟を急がせ（四・二→八）、城の方の鬨と一声で知らせる（舟の数・兵の数は同じ）。?k1220kb=0 で前
const K1220KB_OFF = typeof location !== 'undefined' && /[?&]k1220kb=0\b/.test(location.search);
// 12/20 02 UTC クラウド 忍城の持ち主（act bot --mobile 0212 の479秒★★「行き先の印に着いても六秒なにも起きない」）：舟を急がせる一声が一戦に一度だけで、
//   二艘目からは本人が岸へ着いても鬨の音だけで台詞が出なかった→舟ごとに一声（同じ所で八秒に一度まで・言葉は替える）。?k1220ks=0 で前
const K1220KS_OFF = typeof location !== 'undefined' && /[?&]k1220ks=0\b/.test(location.search);
const K1223WD_OFF = typeof location !== 'undefined' && /[?&]k1223wd=0\b/.test(location.search);
const HURRY_LINES = ['舟が岸へ漕ぎ寄せるぞ！　揚がる所を討て', 'また舟じゃ！　岸に並んで待ち受けよ', '次の舟が来る！　上がらせるな'];
   // 11/10 忍城の作り直し：段を足したので詰めた   // 三巡 11/9：十八分に収めるため詰めた（前は 6・62・118）                     // 段の始めからの秒

// 堤の内の岸：堤の上から城の方へ、水際まで下りた所。舟の出る所はさらに沼の内
function landing(rt, C, px, pz) {
  const W = rt.world, F = rt.flags;
  const dx = C.BASIN.x - px, dz = C.BASIN.z - pz, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  let k = 2;
  for (; k < 40; k += 0.5) {   // 満ちた後の水際（水位はこの段の始めに上がりきる）
    const x = px + ux * k, z = pz + uz * k, h = W.heightAt(x, z);
    // 12/25 K1325：畦道（t10_oshi/michi.js）は水面より上へ上げたので、堤を下りて畦道の天端に着いた所も舟を着ける岸にする
    //   （そうしないと真ん中の舟の岸が畦道の上を通り越して浅瀬の手前まで遠のき、本人が沼を横切って歩いた）
    if (h < C.LAKE_HI + 0.1 || (C.onMichi?.(x, z) && h < C.MICHI_TOP + 0.01)) break;
  }
  const land = { x: px + ux * (k - 1.5), z: pz + uz * (k - 1.5) };
  let from = { x: px + ux * (k + 38), z: pz + uz * (k + 38) };
  // 畦道に沿って来る舟は道の上を滑るので、漕ぎ寄せる向きを道の外の水へ振る（着く岸は同じ）
  if (C.onMichi?.((land.x + from.x) / 2, (land.z + from.z) / 2)) {
    const turned = [0.6, -0.6].map((a) => {
      const c = Math.cos(a), sn = Math.sin(a);
      return { x: land.x + (ux * c - uz * sn) * 39.5, z: land.z + (ux * sn + uz * c) * 39.5 };
    });
    from = W.heightAt(turned[0].x, turned[0].z) < W.heightAt(turned[1].x, turned[1].z) ? turned[0] : turned[1];
  }
  return { land, from, ux, uz };
}

export function start(rt, C) {
  const F = rt.flags, W = rt.world;
  if (F.step >= 5) return;
  F.step = 5; F.stepT = rt.t;
  rt.setPhase('kobune');
  rt.obj('main', C.MISSIONS[4], 'main');
  // 時が飛ぶ（水を入れて数日）。沼はもう一段満ち、田の小屋や木が沈み、城は島のように浮く
  // 前日の堰の寄せは城へ戻っている。新しい岸の任務へ古い敵や標的を持ち越さない。
  if (F.weirRaid) for (const u of F.weirRaid.units) if (u.alive && !u.gone) (C.hideOffKF ? C.hideOffKF(rt, u) : rt.army.despawn(u));
  F.lakeY = Math.max(F.lakeY ?? C.LAKE_MID, C.LAKE_MID); F.lakeTo = C.LAKE_HI; if (F.lake) F.lake.position.y = F.lakeY;
  W.setTime('dusk', true); W.setRainTarget?.(0.25);   // 11/18 クラウド持ち主：数日飛ぶので移ろいの九十秒（段の半ば）を待たずすぐ夕に
  rt.banner('六月　城は水に浮かぶ', '舟で寄せる城兵から、堤を守れ');
  sfx('taiko', 0.7);
  const K = F.kob = { t0: rt.t, wave: 0, boats: [], groups: [], spots: DIKE_PTS.map(([x, z]) => landing(rt, C, x, z)) };
  // 堤の傷み（城兵が掘る所）。岸の少し陸の側、堤の内の法
  K.wounds = C.dikeWounds(rt, K.spots.map((S) => [S.land.x - S.ux * 2.5, S.land.z - S.uz * 2.5]));
  K.spots.forEach((S, i) => { S.wound = K.wounds[i]; });
  // 区の足軽は堤の上に戻り、岸を固める。堤の上に石田の鉄砲を並べ、舟を撃つ
  if (C.live(F.guard)) {
    const g = F.guard;
    g.order = 'hold'; g.anchor = { x: C.KU.x - 2, z: C.KU.z - 2 }; g.aggro = 12; g.seekRange = 14; g.ai = false; g.onArrive = null;
    // 堰への縦隊を終え、堤に沿う二列で岸を守る。西を向いた長い列を沼へ伸ばさない。
    g.formation = 'line'; g.width = 8; g.facing = Math.atan2(-0.555, -0.832);
    g.path = null; g.pathIdx = 0; g.roadColumn = false; g.followColumnRoad = false;
    // 要だけ移すと足軽は西の堰に残り、最初の舟を本人一人で受ける。日が替わる時に兵も堤の筋へ戻す。
    // 11/28 クラウド忍城の持ち主（act bot 402秒 ★★12回「味方の足軽が一息で (-64,24)→(-5,-1)」）：本人の移しはボタン待ち（K667）なのに、
    //   区の足軽だけ段の入口ですぐ置き直して目の前で飛んで見えた。本人が移る時（暗転の中）だけ一緒に置き直し、歩く時は堤へ歩かせる
    g.order = 'path'; g.speed = 4; g.path = [[-30, 20], [C.START.x, C.START.z], [g.anchor.x, g.anchor.z]]; g.pathIdx = 0;   // 堤（DIKE[2]）を伝って戻る
    g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.path = null; };
  }
  const putGuard = () => { if (C.live(F.guard)) {
    const g = F.guard;
    g.order = 'hold'; g.path = null; g.onArrive = null;
    let i = 0;
    for (const u of g.units) if (u.alive && !u.gone) {
      const along = ((i >> 1) - 2) * 1.4, side = i++ % 2 ? 0.7 : -0.7;
      const x = g.anchor.x + along * 0.832 + side * 0.555, z = g.anchor.z - along * 0.555 + side * 0.832;
      // 前日の堰での打ち込み・組み合い・退路も、堤へ持ち越さない。
      u.fleeing = false; u.target = null; u.watch = null; u.atk = null;
      u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; u.aiT = 0;
      u.pos.set(x, W.heightAt(x, z), z);
      if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0;
      if (u.push) u.push.x = u.push.z = 0;
      if (u.mesh) u.mesh.position.copy(u.pos);
      u.warpedOnce = true;   // 暗転の中で一度だけ移した
    }
  } };
  C.warp(rt, C.KU.x + 2, C.KU.z + 4, Math.atan2(C.BASIN.x - C.KU.x, C.BASIN.z - C.KU.z), undefined, putGuard);
  K.guns = allyGroup(rt, { faction: 'ishida', name: '堤の鉄砲', fullStrength: true, anchor: { x: C.KU.x + 6, z: C.KU.z - 3 }, facing: Math.atan2(C.BASIN.x, C.BASIN.z), width: 6, aggro: 30, order: 'hold', fixed: true, noRout: true, dmgMult: 0.5 },
    C.dress([{ type: 'gun', n: 5 }, { type: 'samurai', n: 1 }], C.ISHI));
  const me = nm(rt);
  // 寄り道から戻る前に決壊へ進んでも、前日の舟戦の声を避難中へ持ち越さない。
  const sayLater = (delay, who, line, seconds) => rt.after(delay, () => {
    if (F.step === 5 && F.kob === K && !K.end && !F.ending && !rt.over) rt.say(who, line, seconds);
  });
  sayLater(2.5, me, '昨日まで道だった所が水じゃ。小屋も木も沈んでゆく……', 3.2);
  sayLater(7, '石田勢の足軽', '……まだおるぞ。城の塀に旗が立っておる', 3);
  sayLater(11, me, '沈まぬな。城は水の上に浮いておる', 3);
  sayLater(20, '使番', '本陣へ知らせ！　鉢形城、開城！　北条氏邦殿、城を出られた', 3.6);
  sayLater(24.5, '石田三成', '関東の城は次々に開く。忍だけが残るわけにはゆかぬ', 3.4);
  sayLater(84, '使番', '韮山はなお抵抗。八王子へは前田・上杉の勢が向かったとの事', 3.6);
  sayLater(150, me, '水を入れたら、城の者は舟で自在に出てくる。わしらの水が、あちらの道になった', 3.4);
}

function launch(rt, C, i) {
  const F = rt.flags, K = F.kob;
  for (const s of WAVES[i]) {
    const S = K.spots[s];
    const b = kobune(S.from.x, F.lakeY + 0.05, S.from.z, Math.atan2(S.land.x - S.from.x, S.land.z - S.from.z), 7);
    if (!b) continue;
    rt.scene.add(b);
    const B = { mesh: b, S, landed: false, back: false, wave: i, launchT: rt.t, moveT: rt.t };
    // 舟に乗った城兵（舟の上では討てない。岸に揚がってから戦う）
    B.g = enemyGroup(rt, { faction: 'narita', name: '舟で寄せた城兵', anchor: { ...S.from }, facing: Math.atan2(S.land.x - S.from.x, S.land.z - S.from.z), width: 2, noRout: true, noAI: true, order: 'hold', aggro: 0, morale: 80, dmgMult: 0.42, queue: true },
      // 11/18 クラウド持ち主（act bot 3回とも「もっと強い奴と斬り合いたい」・名のある将 本人0）：二度目の一艘の舳先に城方の侍大将（徒歩・名は伏せる）。
      //   忍城の籠城衆は舟で沼を渡って寄せ手の堤へ打って出た（成田記）。守将の正木・柴崎・酒巻は生き残ったので名を当てず、討てる名無しの頭にする
      C.dress([...(i === 1 ? [{ type: 'busho', n: 1, o: { name: '城方の侍大将', horse: false, hat: 'kabuto_m' } }] : []), { type: 'samurai', n: 1 }, { type: 'ashigaru', n: i === 2 ? 4 : 5 }, { type: 'bow', n: 1 }], C.HOJO));
    B.g.peaceful = true;
    // 11/18 クラウド21（act bot 467秒「すぐそばの敵が6秒なにもしない」号令 attack）：全戦共通の前線の寄せ・崩れた隊の助けが揚がった組を
    //   遠くへ攻めさせると、岸の縄（20m）で毎コマ狙いを外され立ち尽くす。舟の組は筋書きだけで動かす
    B.g.noFrontline = true;
    // 共通の所属印にも乗船中と伝える。舟べりに隠れた乗員の▼だけを水上に並べない。
    // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：三度目は三艘・二十人余りを一コマで作り一歩 21ms の山→一コマ二人ずつ組み（queue・数と並びは同じ）、
    //   乗船の印（討てない・狙われない）は aboard が湧いた兵へ毎コマ付ける（舟は岸まで十秒余り漕ぐので、揚がる前に全員そろう）
    aboard(rt, B);
    K.boats.push(B);
  }
  rt.army.play('eshout', K.spots[WAVES[i][0]].from, 1.1);
  rt.say('石田勢の足軽', i === 2 ? '舟が三方から来るぞ！　堤を切られる！' : i === 1 ? '舟じゃ！　鍬と鋤を積んでおる。堤を掘る気じゃ！' : '城から小舟が出た！　岸へ寄せてくるぞ！', 3);
  if (i === 1) rt.after(5, () => {
    if (F.step === 5 && F.kob === K && !K.end && !F.ending && !rt.over) rt.say('石田勢の足軽', '舳先に兜の侍大将じゃ！　城の手練れぞ', 3);
  });
}

// 舟の上の城兵：舟の床の高さに据え、舟と一緒に動かす（units.js の perch：y を持つと床の高さを保つ）
function aboard(rt, B) {
  const m = B.mesh.position, h = B.mesh.rotation.y, c = Math.cos(h), s = Math.sin(h), y = rt.flags.lakeY + 0.28;
  B.g.units.forEach((u, i) => {
    if (!u.alive || u.gone) return;
    if (!u.boatSeat) { u.invuln = true; u.noTarget = true; u.boatSeat = { aboard: true }; if (u.name === '城方の侍大将') u._kobTaisho = true; }
    const lz = 2.2 - i * 0.75, lx = (i % 2 ? 0.28 : -0.28);
    const x = m.x + s * lz + c * lx, z = m.z + c * lz - s * lx;
    const perch = u.perch || (u.perch = { x: 0, y: 0, z: 0 });
    perch.x = x; perch.y = y; perch.z = z;
    u.pos.set(x, y, z); if (u.mesh) { u.mesh.position.copy(u.pos); u.mesh.rotation.y = h; } u.heading = h;
  });
}
function land(rt, C, B) {
  const K = rt.flags.kob, S = B.S;
  B.landed = true;
  const g = B.g;
  // 岸に跳び下りる：舟から下ろし、討てるようにして斬り込ませる
  g.units.forEach((u, i) => {
    if (!u.alive || u.gone) return;
    u.perch = null; u.boatSeat = null; u.invuln = false; u.noTarget = false;
    if (u._kobTaisho) { u.maxHp = Math.min(u.maxHp, 340); u.hp = Math.min(u.hp, u.maxHp); }   // 描かずの通し：450 の体では本人が五十秒斬っても三分の一残った（舟の上で付けても体が付け直された）
    const k = (i % 3 - 1) * 1.2, r = Math.floor(i / 3) * 1.1;   // 岸に沿って三人ずつ、二列目は陸の側へ
    const x = S.land.x - S.uz * k - S.ux * r, z = S.land.z + S.ux * k - S.uz * r;
    // 舟の床から岸へ跳び下りる一度は筋書きの移し（act bot 428秒『一息で6m 飛んだ』に数えない。11/18 k365-cloud-39）
    u.pos.set(x, rt.world.heightAt(x, z), z); u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos);
  });
  g.peaceful = false; g.noAI = false; g.anchor = { ...S.land }; g.fleeDir = { x: S.ux, z: S.uz }; g.formation = 'line';
  // 狙いは堤：掘る所へ行き、寄って来た者とだけ斬り合う
  g.order = 'move'; g.dest = { x: S.wound.x, z: S.wound.z }; g.seekRange = 6; g.aggro = 4; g.speed = 2.6;
  g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.aggro = 9; q.seekRange = 9; q.anchor = { x: S.wound.x, z: S.wound.z }; };
  g.S = S; g.landT = rt.t;
  K.groups.push(g);
  sfx('wade', 0.8);
  rt.army.play('eshout', S.land, 1);
}

export function tick(rt, dt, C) {
  const F = rt.flags, K = F.kob;
  if (!K || F.step !== 5) return;
  const t = rt.t - K.t0;
  // 11/18 16:35 UTC 持ち主（act bot：区の足軽の残り一人が (-5,-4) で「持ち場へ歩けず」六十秒・敵を前に立ち尽くした）：
  //   減った区の足軽は八人幅の列の端の持ち場（沼の際）を探し続けた。残りの数に合わせて列を縮め、要の堤の上に寄せる
  if (C.live(F.guard)) { let n = 0; for (const u of F.guard.units) if (u.alive && !u.gone) n++; F.guard.width = Math.max(1, Math.min(8, n));
    // 12/05 クラウド 忍城の持ち主（act bot 511〜552秒「区の足軽の残り一人が (0,-2) で、二十五m 内に揚がった城兵を前に四十秒立つ」）：
    //   列が二人までに減ったら、堤を守る列は崩れているので、岸に揚がった城兵へ二十四m まで掛かる（前は十二〜十四m＝揚がり場の手前で止まった）
    const few = n <= 2; F.guard.aggro = few ? 24 : 12; F.guard.seekRange = few ? 24 : 14; }
  while (K.wave < WAVES.length && t >= WAVE_AT[K.wave]) launch(rt, C, K.wave++);
  // 12/05 12:30 UTC クラウド 忍城の持ち主（act bot 549秒★★「行き先の印に着いても六秒なにも起きない」）：岸の城兵を退け、まだ舟が出ない間に本人が次の岸の印へ着くと、
  //   次の寄せの刻限まで何も来なかった→岸に戦う組も漕ぐ舟も無く、本人が印の八歩内なら次の寄せをすぐ出し、城の方の鬨と侍の一声で知らせる
  { const P = rt.player?.u;
    if (K.wave < WAVES.length && P?.alive && K.boats.every((B) => B.landed) && !K.groups.some(C.fighting)) {
      const S = K.spots[WAVES[K.wave][0]];   // 印は舟の無い間 K.spots[1] を指す（pin）。次の寄せの岸か印の岸のどちらかに着いたら
      if (S && (C.near(P.pos, S.land, 8) || C.near(P.pos, K.spots[1].land, 8))) {
        launch(rt, C, K.wave++);
        rt.army.play('eshout', S.from, 1);
        rt.say('石田勢の侍', '沼の上に次の舟！　岸で待ち受けよ', 2.6);
      }
    } }
  // 舟：岸へ漕ぎ寄せる。兵を揚げたら沼の内へ戻り、消える
  for (const B of K.boats) {
    if (!B.mesh.visible) continue;
    const to = B.back ? B.S.from : B.S.land, m = B.mesh.position;
    const dx = to.x - m.x, dz = to.z - m.z, L = Math.hypot(dx, dz);
    // 到着の刻限と同じ戦の時間で漕ぐ。コマ落ちで移動だけ遅れ、岸の手前で刻限になるのを防ぐ。
    const boatDt = Math.max(0, rt.t - B.moveT); B.moveT = rt.t;
    m.y = F.lakeY + 0.05;
    if (!K1220KB_OFF && !B.back && !B.landed && !B.hurry) { const P = rt.player?.u; if (P?.alive && C.near(P.pos, B.S.land, 10)) { B.hurry = true; rt.army.play('eshout', m, 1); if (K1220KS_OFF ? !K.hurrySaid : !(rt.t - (K.hurryT ?? -99) < 8)) { K.hurrySaid = true; K.hurryT = rt.t; rt.say('石田勢の侍', HURRY_LINES[(K.hurryN = (K.hurryN || 0) + 1) % HURRY_LINES.length], 2.6); } } }
    if (L > 2.2) { const v = Math.min(L, boatDt * (B.hurry ? 8 : 4.2)); m.x += dx / L * v; m.z += dz / L * v; B.mesh.rotation.y = Math.atan2(dx, dz); if (!B.landed) aboard(rt, B); }
    else if (!B.back) { land(rt, C, B); B.back = true; }
    else if (!C.unseenKF || C.unseenKF(rt, { pos: m })) B.mesh.visible = false;   // K1226KF：戻った舟も映っている間は沼に浮かべておき、画面の外で隠す
  }
  // 揚がった城兵は岸から離れて堤の奥へは行かない（堤を越えて陣へ流れ込まない）。一人になるか五十秒で舟へ退く
  // 待ち時間は一コマに一度だけ減らす。兵ごとに減らすと人数で間隔が変わり、一人だけが索敵していた。
  K.seekT = (K.seekT || 0) - dt;
  const seek = K.seekT <= 0;
  if (seek) K.seekT = 0.4;
  // 残った区の足軽が列の持ち場を探し続けても、岸の敵を迎え撃てるようにする。
  if (seek && C.live(F.guard) && F.guard.width <= 2 && F.guard.order === 'hold') for (const u of F.guard.units) {
    if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.swing || u.bind) continue;
    let best = null, bd = 24 * 24;
    for (const g of K.groups) if (C.fighting(g)) for (const o of g.units) {
      if (!o.alive || o.gone || o.fleeing || o.noTarget || rt.world.heightAt(o.pos.x, o.pos.z) < F.lakeY - 0.5) continue;
      const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
      if (d < bd && C.near(o.pos, F.guard.anchor, 24)) { best = o; bd = d; }
    }
    if (best) { u.target = best; u.moveTo = null; u.aiT = 0; }
  }
  for (const g of K.groups) {
    if (!C.fighting(g)) continue;
    // 生き残りを毎コマ配列に作り直さず、同じ順で数える。
    let left = 0, tai = false, nearPlayer = false;
    const P0 = rt.player?.u;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
      left++; if (u._kobTaisho) tai = true;
      if (P0?.alive && C.near(u.pos, P0.pos, 6)) nearPlayer = true;
    }
    // 侍大将は一人になっても退かず、本人と斬り合う（討たれるか八十五秒まで）
    // 11/18 16:20 UTC 持ち主（act bot 3回とも舟の段が180〜220秒・侍大将の組が揚がって百三十秒居座るのが長引きの元）：百三十→八十五秒
    if (left <= 1 && !tai || rt.t - g.landT > (tai ? 65 : 45)) {
      g.noRout = false; g.morale = 0;
      for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
        u.fleeing = true; u.target = null; u.watch = null; u.atk = null;
        // 打ち込みと組み合いも標的を持つ。退く下知の後に岸へ引き戻されないよう解く。
        u.swing = null; u.bind = null; u.charging = false;
      }
      // 退く下知の直後に索敵し直し、舟へ戻る兵が再び斬り合うのを防ぐ。
      continue;
    }
    // 11/18 クラウド持ち主（act bot 541秒「舟で寄せた城兵 号令 move がそばで6秒なにもしない」）：掘る所へ歩く間に本人が六歩内へ来たら、着いた時と同じ持ち場の構えへ替えて斬り合わせる
    // 岸に揚がった後、隊列の到着待ちで止まっても持ち場から戦えるようにする。
    if (g.order === 'move' && g.onArrive && (nearPlayer || rt.t - g.landT > 8)) g.onArrive(g);
    // 共通の下知に攻めへ替えられていたら、掘る所の持ち場へ戻す（岸を離れない）
    if (g.order === 'attack' && g.S?.wound) { g.order = 'hold'; g.anchor = { x: g.S.wound.x, z: g.S.wound.z }; g.aggro = 9; g.seekRange = 9; }
    // 12/05 12時 UTC クラウド 忍城の持ち主（act bot「歯ごたえがない」：7本中5本が無傷で15〜34人。本人へ同時に寄る城兵が二人を越えず、正面の二人の打ち込みを全部受け流せた）：
    //   揚がった組は、岸の上で本人が六歩内に来たら近い三人までを本人へ向ける（共通の player_pressure が三人を四方へ散らす。舟一艘の七人が独りの侍を囲む形）。
    //   命が五割を切ったらこの寄せは止める（三割半の「近い一人まで」の決まり・b_t10_oshi.js は後で効く）
    if (seek && nearPlayer && P0?.alive && !P0.noTarget && P0.hp >= P0.maxHp * 0.5 && rt.world.heightAt(P0.pos.x, P0.pos.z) >= F.lakeY - 0.5) {
      let on = 0;
      for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && (u.target === P0 || u.atk?.target === P0 || u.swing?.target === P0)) on++;
      for (let pass = 0; pass < 3 && on < 3; pass++) {
        let best = null, bd = 64;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.target === P0 || u.atk || u.swing || u.bind || u.woundOut || u._oshiSpare > rt.t) continue;
          const d = (u.pos.x - P0.pos.x) ** 2 + (u.pos.z - P0.pos.z) ** 2; if (d < bd) { bd = d; best = u; }
        }
        if (!best) break;
        best.target = P0; best.aiT = 0; on++;
      }
    }
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
      // 標的だけ外すと打ち込みや組み合いが続き、岸を離れたり深みに引かれたりする。
      const target = u.target || u.atk?.target || u.swing?.target || u.bind?.o;
      const closeFight = target?.alive && !target.gone && target.pos && C.near(target.pos, u.pos, 3.5);
      if (!closeFight && (!C.near(u.pos, g.S.land, 20) || target?.pos &&
          (!C.near(target.pos, g.S.land, 22) || rt.world.heightAt(target.pos.x, target.pos.z) < F.lakeY - 0.5))) {
        u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
        // 岸の外に押し出された兵は、狙いを消すだけでは戻れず同じ場所で止まる。
        if (!C.near(u.pos, g.S.land, 20)) { u.moveTo = g.S.wound; u.aiT = 0; }
        continue;
      }
      // 揚がった城兵は堤を掘る。そばへ寄った寄せ手（主人公も）とだけ斬り合う
      if ((!u.target || !u.target.alive || u.target.gone) && seek) u.target = rt.army.nearestEnemy(u, 5,
        (o) => C.near(o.pos, u.pos, 3.5) || C.near(o.pos, g.S.land, 22) && rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5);   // 11/18 k365-cloud-39：水際でも三歩半の内の相手には斬りかかる（act bot：そばの城兵が6秒なにもしない）
      // 11/18 クラウド21：本人が水際の浅みや岸から離れた所で 3.5m 内に来ても斬りかからず、行き先へ歩き続けた（act bot 540秒「すぐそばの敵が6秒なにもしない」）。
      //   目の前の本人とは、腰までの浅みでも斬り合う
      const P = rt.player?.u;
      if (!u.target && seek && !(u._oshiSpare > rt.t) && P?.alive && !P.noTarget && C.near(u.pos, P.pos, 4) && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 1) u.target = P;
      // 侍大将は岸の十歩の内に来た本人を、ほかの相手より先に狙う（名のある相手と一騎で斬り合う場）
      if (u._kobTaisho && seek && !(u._oshiSpare > rt.t) && P?.alive && !P.noTarget && u.target !== P && C.near(u.pos, P.pos, 10) && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) u.target = P;
    }
  }
  // 堤の傷み：掘る城兵がいる間は進み、いなくなると人足が直す（見た目だけ。段の進みはこれに頼らない）
  for (const Wd of K.wounds || []) {
    let dig = 0;
    for (const g of K.groups) if (g.S.wound === Wd) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !(u.target?.alive) && C.near(u.pos, Wd, 4)) dig++;
    const was = Wd.dmg;
    Wd.dmg = Math.max(0, Math.min(1, Wd.dmg + (dig ? dig * 0.012 : -0.03) * dt));
    if (was < 0.35 && Wd.dmg >= 0.35 && !K.warned) { K.warned = rt.t; rt.say('石田勢の足軽', '杭が傾いた！　水が染み出しておる。堤を掘らせるな！', 3); }
    if (Wd.shown < 0 || Math.abs(Wd.dmg - was) > 0) C.showWound(Wd);
  }
  // 退いた城兵は水際で消える（舟に戻った）
  for (const g of K.groups) for (const u of g.units) if (u.alive && !u.gone && u.fleeing && !u._wnQ && rt.world.heightAt(u.pos.x, u.pos.z) < F.lakeY + 0.3) (C.hideOffKF ? C.hideOffKF(rt, u) : rt.army.despawn(u));
  // 舟一隻の到着を段の完了条件にしない。最後の寄せから十分に時が過ぎても
  // 岸に着けない舟は城へ引き返したものとし、乗員を戦場から外す。
  for (const B of K.boats) if (!B.landed && rt.t - B.launchT > 50 && !(C.unseenKF && !C.unseenKF(rt, { pos: B.mesh.position }))) {   // K1226KF：映っている舟は漕がせ続け（着けば揚がる）、画面の外で引き返させる
    B.landed = true; B.mesh.visible = false;
    for (const u of B.g.units) if (u.alive && !u.gone) rt.army.despawn(u);
  }
  const done = K.wave >= WAVES.length && K.boats.every((B) => B.landed) && !K.groups.some(C.fighting);
  // 最後の舟が着き、城兵が退くまで迎え撃つ。時刻だけで残る城兵を消して済ませない。
  const P = rt.player.u;
  const atShore = K.spots.some((S) => C.near(P.pos, S.land, 24));
  // 11/18 まとめの枝の act bot：舟の城兵が退いた後、本人が岸から二十四歩より離れていて、この段が459秒続き時切れになった。
  //   舟が全て着き城兵が退いてから四十秒たてば、本人の居所を問わず次へ（大雨の段は本人の所から始まる）
  if (done && K.doneT == null) K.doneT = rt.t;
  if (!done) K.doneT = null;
  if (!K.end && done && P.alive && (atShore || rt.t - K.doneT > 15)) {   // 11/18 16:20 UTC 持ち主：四十→二十五秒（舟の段の長引き）
    K.end = rt.t;
    for (const g of K.groups) if (C.live(g)) { g.noRout = false; g.morale = 0; for (const u of g.units) if (u.alive && !u.gone) u.fleeing = true; }
    rt.award((tr) => { tr.side.push('舟で寄せた城兵を岸で退けた'); }, '舟で寄せた城兵を退けた');
    rt.say('石田勢の侍', '舟は城へ戻った。人足、堤を直せ。……だが、空が暗い。大雨が来るぞ', 3.6);
    rt.after(5, () => { const off = C.hideOffKF || ((r, u) => r.army.despawn(u)); for (const g of K.groups) for (const u of g.units) if (u.alive && !u.gone) off(rt, u); if (K.guns) for (const u of K.guns.units) if (u.alive && !u.gone) off(rt, u); C.def.storm(rt); });
  }
}

// 行き先：揚がって戦う城兵の岸。いなければ、次の舟の来る岸
export function pin(rt) {
  const F = rt.flags, K = F.kob;
  if (!K || F.step !== 5) return undefined;
  // 引き揚げの知らせから大雨の段へ替わる間も、岸の印を消さない。
  // 侍大将の揚がった岸を先に指す（ほかの岸で斬り合ううちに舟へ退き、一度も会えなかった）
  // 12/23 K1223WD（b_t10_oshi.js）：深手で這う者（dying）の岸は指さない。?k1223wd=0 で前
  const up = (u) => u.alive && !u.gone && !u.fleeing && (K1223WD_OFF || !u.dying);
  const g = K.groups.find((q) => q.units.some((u) => u._kobTaisho && up(u))) || K.groups.find((q) => q.units.some(up));
  if (g) return { x: g.S.wound.x, z: g.S.wound.z, r: 6, label: '堤の内の岸' };
  const B = K.boats.find((q) => !q.landed);
  const S = B ? B.S : K.spots[1];
  return { x: S.land.x, z: S.land.z, r: 6, label: '堤の内の岸' };
}

export function bot(b, inp, T, C) {
  const p = b.player, u = p.u, F = b.flags, K = F.kob;
  if (!K || F.step !== 5) return false;
  // 11/18 クラウド持ち主（act bot 8戦とも 名のある将 本人0）：兜の侍大将が岸に揚がったら、遊ぶ人と同じく名の見える頭へ先に向かう（近くの足軽に掛かり続け、百三十秒で舟へ退かれていた）
  // 舟上や手負いなど、狙えない兵を追い続けず、岸で戦える相手だけを選ぶ。
  const attackable = (o) => o.alive && !o.gone && !o.fleeing && !o.invuln && !o.noTarget && !o.perch && !o.woundOut && b.world.heightAt(o.pos.x, o.pos.z) > F.lakeY - 0.3;
  let tai = null;
  for (const g of K.groups) {
    for (const o of g.units) if (o._kobTaisho && attackable(o) && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 70) { tai = o; break; }
    if (tai) break;
  }
  const near3 = b.army.nearestEnemy(u, 2.6, attackable);
  const e = (tai && (!near3 || near3 === tai)) ? tai : b.army.nearestEnemy(u, 26, attackable);
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.2) T.goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
    T.patientStrike(p, inp, e, d, true);
    return true;
  }
  const q = pin(b);
  if (q) T.goTo(p, inp, q.x, q.z, 3); else inp.k.delete('KeyW');
  return true;
}
