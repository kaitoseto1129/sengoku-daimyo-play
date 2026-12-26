// ======================================================================
// 設楽原の決戦　第一波「試しの寄せ」（3〜5分・docs/shitaragahara_spec_1109.md 19）
//   夜明けの知らせの後、真田の本隊より先に、武田の先手の小勢（騎馬四・徒歩十）が大宮前の柵へ寄せる。
//   「鉄砲で止められる」を見せる段：前進 → 柵の鉄砲の番の斉射で前の数人がよろめき倒れる（teppo_wall.js）
//   → 騎馬が崩れる → 残りが柵に取り付き、槍組が迎え撃つ。崩れたら真田の本隊（本体の step 1）へ。
// 兵は十五人だけ。字は台詞と任務の一行だけ。
// ======================================================================
import { enemyGroup, SH, shPos } from './side.js';
import { sfx } from '../audio.js';

// 12/12 10:30 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 31.6秒に十五人を一コマで組み 15ms）：
//   原昌胤隊・土屋隊と同じく、侍大将だけその場・残りは一コマ二人ずつ（段丘の奥 八十m 先で作るので見えない）。そろうまで崩れの数えをしない。数・並び・強さは同じ。?k1212tq=0 で前
const TQ = !(typeof location !== 'undefined' && /[?&]k1212tq=0/.test(location.search));
// 12/25 kaito2 毎時（K330）：兵の上限（150）で武田の先手十五人が二人に削られ、「かかれ！」で駆ける槍の列が見えなかった。原昌胤隊（hara.js K1224SHF）と同じく書いた人数まで出す（?k1225st=0 で前）
const K1225ST = !(typeof location !== 'undefined' && /[?&]k1225st=0(&|$)/.test(location.search));
export function active(rt) { const T = rt.flags.shTame; return !!T && !T.done; }
export function group(rt) { const T = rt.flags.shTame; return T && !T.done ? T.g : null; }

// ctx：{ SB, MOUTHS, black, ready }。true の間は本体の真田の寄せを待たせる
export function tick(rt, dt, ctx) {
  const F = rt.flags;
  let T = F.shTame;
  if (T?.done) return false;
  const gz = ctx.SB.gates[0] + 4.5;
  // 武田の接近（1:30〜3:00・仕様30）：川向こうの備が動き、土煙・蹄・太鼓・旗が近づく。「構え！」で第一波
  if (!T) { T = F.shTame = { at: rt.t, done: false, s: 0 }; }
  if (T.s === 0) {
    const t = rt.t - T.at;
    if (!T.e0) {
      T.e0 = true;
      try { sfx('taiko', 1); } catch (e) { /* 音が無くても進む */ }
      // 11/17 iMac n-nagashino K354（本：武田は太鼓と鉦で進めの合図を送る）：太鼓の後に鉦を三度
      for (let i = 0; i < 3; i++) rt.after(1.1 + i * 0.7, () => { try { sfx('kane', 0.55); } catch (e) { /* なし */ } });
      rt.say('組頭', '川向こうで武田の陣太鼓と鉦じゃ。旗が動いたぞ！', 3.2);
      for (const fc of F.far || []) if (!fc.v && Math.abs(fc.z - ctx.MOUTHS[0].z) < 60) { try { fc.m.advance(30, 10); } catch (e) { /* なし */ } }
    }
    if (!T.e1 && t > 2) {
      T.e1 = true;
      try { if (!rt.world.inWaterAt?.(110, gz)) rt.world.dustCloud?.(110, gz, true, true); sfx('hooves', 0.6); } catch (e) { /* なし */ }
      rt.say('前田利家', '土煙が上がった。騎馬が先に来るぞ', 3);
    }
    if (!T.e2 && t > 4) { T.e2 = true; rt.say('使番', '武田の先手、段丘を下りまする！', 3); try { sfx('hooves', 0.9); } catch (e) { /* なし */ } }
    if (t < 6) return true;   // K691（kaito 11/26「物見の後の待ちが長い」）：14→6   // 11/16 クラウドさ（K340・一戦が13〜15分）：34→14
    T.s = 1; T.at = rt.t;
  }
  if (!T.g) {
    // K330（kaito 11/15）：一番手の出は 陣太鼓 → 揃った足音（歩み）→ 侍大将の「かかれ！」→ 槍の列の駆け足 の順。
    T.g = ctx.black(() => enemyGroup(rt, { faction: 'takeda', name: '武田の先手', fixed: true, noGuard: true, anchor: { x: 80, z: gz + 10 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 10, width: 16, formation: 'line', morale: 90, noRout: true, speed: 1.3, noRun: true, ...(K1225ST ? { capKeep: 15, capKeepWait: true } : {}),
      ...(TQ ? { queue: 'rest', onFull: (q) => { T.n0 = ctx.ready(q); T.full = true; } } : {}) },
      [{ type: 'samurai', n: 1, o: { flag: 'takeda' } }, { type: 'cavalry', n: 4, o: { horseBattle: 'mounted', flag: 'takeda' } }, { type: 'ashigaru', n: 10, o: { flag: 'takeda' } }]));
    T.g.order = 'path'; T.g.pathIdx = 0; T.g.path = [[ctx.SB.x0 + 5, gz]]; T.g.dest = null;   // 構え！の後、柵へ駆けて来る
    T.g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 24; q.aggro = 20; T.arrive ??= rt.t; };
    T.n0 = ctx.ready(T.g); T.k = 0;
    if (TQ && !T.full) T.full = false;
    try { sfx('jindaiko', 1); } catch (e) { /* 音が無くても進む */ }
    return true;
  }
  // 太鼓（0秒）→ 足並みを揃えた歩みの足音（1.2秒）→「かかれ！」で駆け足（3秒）→ 組頭の「構え！」（4.4秒）
  if (T.k < 3) {
    const k = rt.t - T.at;
    if (T.k === 0 && k > 1.2) {
      T.k = 1;
      for (let i = 0; i < 4; i++) rt.after(i * 0.55, () => { try { sfx('stepScrape', 0.9); } catch (e) { /* なし */ } });
    }
    if (T.k === 1 && k > 3) {
      T.k = 2; T.g.noRun = false; T.g.speed = 3.6;
      try { sfx('tokiOrder', 0.8); sfx('hooves', 0.8); } catch (e) { /* なし */ }
      rt.say('武田の侍大将', 'かかれ！', 2.2);
    }
    if (T.k === 2 && k > 4.4) { T.k = 3; rt.say('組頭', '武田の先手が駆けて来る！　構え！　引き付けて放て！', 3.4); }
  }
  // 後列が川や柵で遅れても、先頭が虎口へ着いた刻から受け合いを数える。
  // 真田・内藤の寄せと同じく、離脱した兵や遠い兵は到着に含めない。
  if (T.arrive == null && T.g.units.some((u) =>
      u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - (ctx.SB.x0 + 5), u.pos.z - gz) < 14)) T.arrive = rt.t;
  const left = ctx.ready(T.g), atGate = T.arrive != null ? rt.t - T.arrive : -1;
  // 遠方で待っただけの退却を、本人が柵を守った手柄にしない。
  // 射撃で虎口への到着前に崩した時も、寄せを受けた持ち場でのみ記録する。
  const P = SH.flip ? { alive: true, pos: shPos(rt) } : rt.player.u, postX = ctx.SB.x0 - ctx.SB.gap - 3;
  if (P.alive && P.pos.x < ctx.SB.x0 && Math.hypot(P.pos.x - postX, P.pos.z - gz) < 30 &&
      (atGate >= 0 || T.g.units.some((u) => u.alive && !u.fleeing && !u.gone &&
        !u.woundOut && !u.rearWound && !u.noTarget && u.pos.x < ctx.SB.x0 + 40 && Math.abs(u.pos.z - gz) < 30))) T.defended = true;
  if (!T.half && left <= T.n0 * 0.6) { T.half = true; rt.say('前田利家', '見よ、鉄砲で崩れるぞ。柵に取り付いた者は槍で突け！', 3.2); }
  // K691：真田の本隊の竹束の列が柵の四十m 先に着いたら（ctx.mainNear）、先手の崩れを待たずに退かせて真田の突撃の段へ渡す（前は先手だけで最大四十秒待った）
  if (T.full === false) return true;   // 組み立ての間（一コマ二人ずつ）は崩れを数えない
  // 12/25 K330：先手は見えない所（柵の百十m 先）から出るようになり、駆けて来る途中（柵の七十m 手前）で真田の列が着いて退いていた。
  //   柵の口に着くまで（出て五十秒まで）は退かせず、着いて八秒は寄せさせてから、今までの条件（真田の列・二十秒・四十秒）で渡す（?k1225st=0 で前）
  const few = left <= Math.ceil(T.n0 * 0.3), k = rt.t - T.at;
  if (K1225ST) { if (!few && (atGate < 0 ? k < 50 : (atGate < 8 || (atGate < 20 && k < 40 && !ctx.mainNear?.())))) return true; }
  else if (!few && atGate < 20 && k < 40 && !ctx.mainNear?.()) return true;   // 11/16 クラウドさ：30→20・70→40
  T.done = true;
  const g = T.g;
  g.onArrive = null; g.path = null; g.focus = null;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'retreat'; g.dest = { x: 500, z: gz }; g.fleeDir = { x: 1, z: 0 };
  for (const u of g.units) if (u.alive) u.fleeing = true;
  rt.say('組頭', '先手が退いた！　だが後ろから真田の旗が来るぞ！', 3.4);
  if (T.defended && (atGate >= 0 || left < T.n0)) {
    rt.award((t) => { t.side.push('柵の前で武田の先手を止めた'); }, '先手を止めた', { x: postX, z: gz });
  }
  return false;
}
