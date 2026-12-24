// ======================================================================
// 設楽原の決戦　有名な場面（9〜12分）「武田の宿将、相次いで討死」（docs/oda15_plan_1108.md 17）
//   柳田前へ移る道の途中：手負いの足軽が後ろへ下がり、使番が南の竹広の様子を知らせる（移動も出来事に）。
//   柳田前の柵：まず原昌胤の隊が寄せ、崩れると内藤昌豊の隊が続く（本体の step 3）。
//   真田兄弟・山県・原・内藤……と、名のある将の討死が三分ほどの間に続き、武田の旗が一つずつ倒れていく。
// 兵は原の隊十七人と手負い三人。字は台詞・任務の一行・討死の見出しだけ。
// ======================================================================
import { enemyGroup, allyGroup, SH, shPos } from './side.js';
import { K1224SHF } from './breach.js';
import { sfx } from '../audio.js';
import { lordGrace } from './saigo.js';
import { seenSpot } from '../spawn_sight.js';

// 12/24 03 UTC クラウド 設楽原の持ち主（act bot --mobile 0259：原送141→原着378＝二百三十七秒・本人は柳田前 (4,20) で敵無しのまま七十五秒）：
//   原の隊は後から組む備なので共通の spawn_hide が武田の端の群れ (285,-297) へ移し、そこから三百m 歩いていた。布陣図（docs/fujin/shitaragahara.md）の
//   原昌胤の控え (140,70) が本人から百二十m 外で画面に見えない時は、その陣から出て柳田前へ歩く（陣から抜け出る＝急な湧きでない）。
//   先に着いても本人が柳田前へ来てから三十秒は寄せを続ける（着いた刻からの三十秒で本人の来る前に終わらせない）。?k1224hara=0 で前
const K1224HARA = !(typeof location !== 'undefined' && /[?&]k1224hara=0\b/.test(location.search));
const HARA_CAMP = [{ x: 140, z: 70 }, { x: 128, z: 56 }, { x: 116, z: 44 }];
function campOf(rt) {
  const P = rt.player?.u?.pos;
  if (!P) return null;
  for (const c of HARA_CAMP) {
    if (Math.hypot(c.x - P.x, c.z - P.z) < 120) continue;
    if (rt.world?.walkable?.(c.x, c.z) === false || rt.world?.waterDepthAt?.(c.x, c.z) > 0.25) continue;
    let seen = true; try { seen = seenSpot(rt, c.x, c.z, 10); } catch (e) { seen = true; }
    if (!seen) return c;
  }
  return null;
}

// 12/20 クラウド 設楽原の持ち主（act bot --mobile 0029 の221秒★「兵が一息で飛んだ」手負いの足軽 (31,-258)→(12,-258)）：本人が柵の外（破れ目の東）に居ると、
//   手負いの三人を本人の六m 西＝柵の外に立て、柵の押し戻しで柵の内へ一息に飛んだ。立てる所は柵の内の道（二の柵の三m 西）まで。?k1220wd=0 で前
const K1220WD = !(typeof location !== 'undefined' && /[?&]k1220wd=0\b/.test(location.search));
// 12/20 05:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0520・0529-3 の256〜268秒★「兵が一息で飛んだ」手負いの足軽 (46,-255)→(12,-255)）：上の直しの後も、
//   共通の spawn_hide（新しい組は見えない所から歩かせる）が三人を柵の外（東）へ移し、柵の押し戻しで柵の内へ飛んだ。popOk でその場（柵の内の道）に出す。?k1220wd2=0 で前
const K1220WD2 = !(typeof location !== 'undefined' && /[?&]k1220wd2=0\b/.test(location.search));
// 柳田前へ移る道の出来事（本体の step 2 の毎コマ）
export function march(rt, dt, ctx) {
  const F = rt.flags, M = F.shMarch || (F.shMarch = { at: rt.t });
  const p = shPos(rt), T = rt.t - M.at;
  if (!M.wounded && T > 3) {
    M.wounded = true;
    // 手負いの足軽三人が柵の内の道を後ろへ下がる（すれ違う）
    const g = allyGroup(rt, { faction: 'oda', name: '手負いの足軽', fixed: true, noGuard: true, anchor: { x: K1220WD ? Math.min(p.x - 6, ctx.SB.x0 - ctx.SB.gap - 3) : p.x - 6, z: p.z + 40 }, facing: Math.PI, width: 4, aggro: 0, formation: 'column', order: 'hold' },
      [{ type: 'ashigaru', n: 3 }]);
    if (K1220WD2) g.popOk = true;
    for (const u of g.units) { u.hp = Math.min(u.hp, u.maxHp * 0.3); u.noTarget = true; }
    g.order = 'move'; g.speed = 1.3; g.dest = { x: p.x - 70, z: p.z - 30 };
    g.onArrive = (q) => { q.order = 'hold'; };
    M.g = g;
    rt.say('手負いの足軽', '真田の槍は重かった……後ろへ下がる', 2.8);
  }
  if (!M.runner && T > 12) {
    M.runner = true;
    rt.say('使番', F.nf?.southDone
      ? '竹広の柵も守り切った！　赤備えの別手は退いた'
      : '竹広の柵に赤備えの別手が寄せておる！　徳川殿の鉄砲が押し返しておる', 3.8);
    try { sfx('volleyFar', 0.8); } catch (e) { /* なし */ }
  }
  if (!M.drum && T > 24) {
    M.drum = true;
    try { sfx('taiko', 0.9); } catch (e) { /* なし */ }
    rt.say('組頭', '武田の押し太鼓じゃ。次は柳田前へ来るぞ。急げ！', 3);
  }
}

// 確かめの数（rt.flags は戦の後に空になるので、ここに残す）：退いた時の本人との間合い・最期の間合い
const HQ = typeof location === 'undefined' || !/[?&]k1212hq=0/.test(location.search);
export const HARA_STAT = { late: 0, end: 0 };
export function active(rt) { const H = rt.flags.shHara; return !!H && !H.done; }
export function group(rt) { const H = rt.flags.shHara; return H && !H.done ? H.g : null; }

// 柳田前の口へ原昌胤の隊を寄せる（本体の step 2 で内藤の代わりに呼ぶ）。ctx：{ SB, MOUTHS, black, ready, nfGuns }
export function send(rt, ctx) {
  const F = rt.flags, gz = ctx.SB.gates[1] + 4.5;
  const H = F.shHara = { at: rt.t, ctx, done: false };
  const camp = K1224HARA ? campOf(rt) : null;
  H.g = ctx.black(() => enemyGroup(rt, { faction: 'takeda', name: '原昌胤隊', fixed: true, noGuard: true, anchor: camp ? { x: camp.x, z: camp.z } : { x: 92, z: gz - 18 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 12, width: 18, formation: 'line', morale: 100, noRout: true, speed: 3.8, ...(K1224SHF && !SH.flip ? { capKeep: 16, capKeepWait: true, noSleepFar: true } : {}),   // K838：任務の相手は書いた人数まで（breach.js K1224SHF）
      // 12/12 クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 106秒に十七人を一コマで作り 20ms）：原だけその場で、残りは一コマ二人ずつ（段丘の奥で作るので見えない）。
      //   後のコマの兵も黒い具足の差し替えの中で作る（b_shitaragahara.js shBlackArmy）。そろうまで崩れの数えをしない。数・並び・強さは同じ。?k1212hq=0 で前
      ...(HQ ? { queue: 'rest', onFull: (q) => { H.n0 = ctx.ready(q); H.full = true; } } : {}) },
    [{ type: 'busho', n: 1, o: { name: '原昌胤', flag: 'takeda' } }, { type: 'samurai', n: 2, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 14, o: { flag: 'takeda' } }]));
  if (camp) H.g.popOk = true;
  H.g.order = 'path'; H.g.pathIdx = 0; H.g.path = [[ctx.SB.x0 + 5, gz]]; H.g.dest = null;
  H.g.onArrive = (q) => { q.order = 'hold'; q.anchor.x = ctx.SB.x0 + 4; q.anchor.z = gz; q.facing = -Math.PI / 2; q.aggro = 18; H.arrive ??= rt.t; };
  H.n0 = ctx.ready(H.g);
  if (HQ && !H.full) H.full = false;
  ctx.nfGuns(rt, ctx.MOUTHS[1].z);
  try { sfx('taiko', 1); } catch (e) { /* なし */ }
  return H;
}

// true の間は本体の step 3（内藤の寄せ）を止める。崩れたら本体が内藤を寄せる
export function tick(rt, dt) {
  const F = rt.flags, H = F.shHara;
  if (!H || H.done) return false;
  const p = shPos(rt), c = H.ctx, g = H.g, gz = c.SB.gates[1] + 4.5;
  if (!H.said && g.center().x < c.SB.x0 + 40) { H.said = true; rt.say('原昌胤', '柵の口を押し開け！　続け！', 2.8); try { sfx('hooves', 0.6); } catch (e) { /* なし */ } }
  // 柳田前への到着は本体が移動中から記録している。別の持ち場へ移った後も守った事を消さない。
  if (F.nf?.defendedCenter || p.x < c.SB.x0 &&
      Math.hypot(p.x - (c.SB.x0 - c.SB.gap - 3), p.z - gz) < 30) H.there = true;
  const lord = g.units.find((u) => u.name === '原昌胤');
  // 全列の到着待ちで先頭の斬り合いを数え落とさない。
  if (H.arrive == null && g.units.some((u) =>
      u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - (c.SB.x0 + 5), u.pos.z - gz) < 14)) H.arrive = rt.t;
  // 11/16 クラウドす（K340 長篠・自分が斬らずに勝つ）：原の徒歩も柵の外（SB.x0+4）で止まり柵越しに撃ち崩れていた。
  //   真田（pushIn1）・内藤（pushIn）と同じく、着いたら一の柵の口の内へ押し入り、二の柵の口を守る本人と槍を合わせる
  if (H.arrive != null && !H.pushIn && g.order === 'hold') {
    H.pushIn = true;
    g.anchor.x = c.SB.x0 - 3; g.anchor.z = gz; g.aggro = 12;
  }
  const left = c.ready(g), atGate = H.arrive != null ? rt.t - H.arrive : -1;
  // 行軍の長さを柵前の戦いに数えない。先頭が着いた後の上限で波を終える。
  // 行軍中の時間切れで、まだ柵へ来ていない将を討死にしない。
  // 全員の到着は待たず、先頭の到着から四十五秒で寄せを終える。
  if (H.there && H.thereT == null) H.thereT = rt.t;
  const end = H.there && H.full !== false && (!lord?.alive || left <= Math.ceil(H.n0 * 0.4) || atGate > 30 && (!K1224HARA || rt.t - H.thereT > 30));   // 11/15 クラウドさ：45→30（戦を4〜7分へ）
  if (!end) return true;
  if (lordGrace(rt, H, lord)) return true;
  H.done = true;
  // 11/16 クラウドせ（K340 長篠・名将を本人が討つ道）：本人が30m より遠い時、原は遠くで即死していた（act bot 原48m）。
  //   内藤（naitoLate）と同じく討死させず退かせ、退き口で馬場の殿の隊に加わって、馬場・内藤の後に本人へ名乗って来る
  const late = lord?.alive && Math.hypot(lord.pos.x - p.x, lord.pos.z - p.z) > 30;
  HARA_STAT.late = HARA_STAT.end = 0;
  if (late) { lord.invuln = true; lord.noTarget = true; F.haraLate = lord; HARA_STAT.late = Math.round(Math.hypot(lord.pos.x - p.x, lord.pos.z - p.z)); }
  else if (lord) HARA_STAT.end = Math.round(Math.hypot(lord.pos.x - p.x, lord.pos.z - p.z));
  if (!late && lord?.alive) { lord.invuln = false; rt.army.kill(lord, null); }
  g.onArrive = null; g.path = null; g.focus = null;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'retreat'; g.dest = { x: 500, z: gz }; g.fleeDir = { x: 1, z: 0 };
  for (const u of g.units) if (u.alive) u.fleeing = true;
  if (late) rt.say('使番', '原昌胤の隊が退いていく！　原は退き口へ逃れたぞ！', 3.8);
  else if (!lord?.shPlayerKill) rt.banner('原昌胤、討死', '柳田前へ寄せた原隊が退く');
  if (!late) rt.say('使番', F.shBreach?.done
    ? '真田兄弟、山県、原……武田の名のある将が次々に倒れておる！'
    : '原昌胤、討死！　柳田前の武田勢が退いております！', 3.8);
  rt.after(4.2, () => {
    if (!F.ending && !rt.over && F.nf?.step === 3 && !F.nf.done[1]) rt.say('組頭', '内藤隊が続くぞ！　柵の口を槍で守れ。鉄砲の前へ出るな！', 3.4);
  });
  if (H.there) rt.award((t) => { t.side.push('柳田前の柵で原昌胤の隊を退けた'); }, '原昌胤の隊を退けた', { x: c.SB.x0 - c.SB.gap - 3, z: gz });

  return false;
}
