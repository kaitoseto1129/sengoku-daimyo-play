// ======================================================================
// 岩村城・水晶山　後半（9〜15分）「降伏の使者・開城・戦後」（docs/oda15_plan_1108.md 20）
//   ① 麓の登り口を固めた夜、城の太鼓が止み、逃げ出した者が下りて来て降る（城方の気の落ち）。続いて白旗の使者が下りて来る。本人は使者を柵の内の信忠の本陣まで送る（移動を出来事に）。
//   ② 本体の勝ち（水晶山の囲みを守った）の後、「十一日の後」。昼の麓へ場面替え：開かれた城から武田の城兵が列で下り、
//      先頭に秋山虎繁とおつやの方。織田の兵が道の両側で見送る。最後に信長公記の結末（長良川）と余韻。
// 兵は逃げ出した者四人・使者二人と、開城の列十人（どれも狙わせない）。字は台詞と任務の一行・時の見出しだけ。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { k15Fade } from '../oda15_kit.js';
import { ROAD as IW_CASTLE_ROAD } from '../castles/iwamura.js';
import { seenSpot } from '../spawn_sight.js';
const K1211IW_YORU = !(typeof location !== 'undefined' && /[?&]k1211iw=0(&|$)/.test(location.search));

export const GOAL = '白旗の使者を、柵の内の信忠様の本陣へ送れ';
export const LEN = 46;
const HONJIN = { x: 0, z: 34 };
// 12/11 kaito 紙7・18「ついて行って待つ・後を歩けは何をすればいいか分からない」：使者は本人の駆け足に近い速さで下りる（2.8 では付き添いの歩きだけで五十秒）。?k1211iw=0 で前
// 12/19 10:45 UTC クラウド岩村の持ち主（使者の段の時切れ 1280秒の元・act bot --mobile 1036 の POSLOG と pos の見張り）：使者は九十九折りの中ほど (0,−48) に
//   作った同じコマに、共通の spawn_hide.js（12/14「見える所に新しく出た敵は画面の外へ移す」）で九十m 上の城の際 (30,−136) へ移されていた。そこから中ほどへ
//   真っすぐ歩き、城の東へ回ると切岸に阻まれて本人と離れ、使者は待ったまま時切れ。使者と開城の列は筋書きがその場に置く者（暗転の間に下りて来た・城の木戸から出る）
//   なので popOk で外す。?k1219iw4=0 で前
const K1219IW6 = !(typeof location !== 'undefined' && /[?&]k1219iw6=0(&|$)/.test(location.search));
// 12/19 22:50 UTC クラウド岩村の持ち主（K1219IW9・?k1219iw9=0 で前）：使者の段の時切れの三度目の元（act bot --mobile 描かず 2227-3 の POSLOG・二秒ごと）＝
//   追い討ちが東の口（CHASE_EAST_PATH）だった回は、使者の道（REST_EAST_PATH）が柵の口 (0,14) から東の脇口 (66,12) まで行って (4,14) へ戻る百三十m の回り道になり、
//   使者が東へ走って本人と離れ（待ち）、戻った後は本陣の前 (5,19) で号令 move・行き先無しのまま三百五十秒動かなかった。
//   ①陣の内（z>−10）で一度通った所の六m 内へ戻る回り道は道から抜く ②付き添いがそばにいて号令が move の時も、使者の行き先を本陣の前に置き、三秒詰まれば本陣へ寄せる
const K1219IW9 = !(typeof location !== 'undefined' && /[?&]k1219iw9=0(&|$)/.test(location.search));
const K1224IW2 = !(typeof location !== 'undefined' && /[?&]k1224iw2=0(&|$)/.test(location.search));
const K1219IW4 = !(typeof location !== 'undefined' && /[?&]k1219iw4=0(&|$)/.test(location.search));
// 1/2 06:10 UTC クラウド岩村の持ち主（checklist 2368・act bot --mobile 描かず 0601：独り最長101秒＝611秒から＝登り口の城兵が退いた後の「城の太鼓が止む」と
//   使者の付き添いの間、本人の四十五m 内に刃を向ける敵が一人もいない。K1497「易しい段を続けない」）：使者が九十九折りの中ほどまで来たら、降るのを拒む城の者六人が
//   麓の側（本人の三十五m 外・見えない所）から白旗を追って来て、本人と使者へ掛かる。追う者が本人の四十m 内にいる間、使者は道で待つ（使者は討たれない）。
//   払えば付き添いに戻る。一度だけ。六十秒で払えなければ城へ退く（段が止まらない）。?k0102iwam=0 で前
const K0102IWAM = !(typeof location !== 'undefined' && /[?&]k0102iwam=0(&|$)/.test(location.search));
const K0102IWSO = !(typeof location !== 'undefined' && /[?&]k0102iwso=0(&|$)/.test(location.search));   // 白旗を拒む者を曲輪へ移さず道の上に組む（1/2 07:05）
const AMB_NAME = '白旗を拒む城の者';
function ambushNear(rt, K, p) {
  const A = K.amb;
  if (!A || A.done) return false;
  return A.g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 40);
}
function ambushTick(rt, K, e, p) {
  const A = K.amb;
  if (!A) {
    // 使者が九十九折りの中ほど（z −55〜−15）を本人と歩いている時に一度だけ
    // 本人が使者のそばで付き添って歩いている時だけ（麓で使者を迎えに行く前に湧かせると、本人を道の外へ引き出した・1/2 06:10 の act bot 0610）
    if (K.arrived || K.waiting || rt.t - K.at < 4 || e.pos.z > -15 || e.pos.z < -55 || p.z < e.pos.z - 6) return;
    // 出る所は使者の道を本人から下（麓の側）へたどり、三十m より先の見えない折れ（1/2 06:18 の二本：麓 (0,−100) から出すと七十m 後ろで追い付けず、付き添いの間ずっと四十五m の外だった）
    const path = K.g.path || [[0, -90]], cand = [];
    const pi = Math.min(path.length - 1, Math.floor(roadPosition(path, p)));
    for (let i = pi; i >= 0; i--) {
      const a = path[i], b = path[Math.min(path.length - 1, i + 1)];
      for (let k = 1; k >= 0; k -= 0.25) cand.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
    cand.push([0, -100]);
    let at = cand.find(([x, z]) => Math.hypot(x - p.x, z - p.z) >= 30 && !seenSpot(rt, x, z, 3));
    if (!at) at = cand.find(([x, z]) => Math.hypot(x - p.x, z - p.z) >= 30) || cand[cand.length - 1];
    // 1/2 07:05 UTC クラウド岩村の持ち主（act bot 0654 の POSLOG：六人が選んだ道の上〔本人の三十m 後ろ〕でなく、九十二m 下の城の曲輪 (−9,−119) に立ち、一度も本人に届かず退いた）：
    //   根：共通の組み立て（bhelp.js の K1228＝本人の八十m 内か画面の内の出所は隠れた所へ移して歩かせる・目の前に湧かせない決まり）が、本人の三十m 後ろの道 (−15,−58) を
    //   九十m 下 (−15,−118) へ移した。付き添いの本人は毎秒四m 余りで離れるので、そこからは六十秒で届かない（行軍を残す手も三本流して三本とも届かず・07:30）。
    //   共通の部品は全戦の寄せの守りなので変えない。この組は出す所を kaijo.js で見えない所（seenSpot）に選んでいるので、組んだ後にその道の上へ並べ直す。?k0102iwso=0 で前
    const g = enemyGroup(rt, { faction: 'takeda', name: AMB_NAME, fixed: true, noGuard: true, popOk: true, anchor: { x: at[0], z: at[1] }, facing: 0, width: 4, formation: 'loose', morale: 90, speed: 4.4 },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }]);
    g.iwCalm = true;   // K1224IW2 の静めから外す
    g.fixed = false; g.order = 'attack'; g.aggro = 10; g.seekRange = 60; g.focus = rt.player.u; g.noRout = true;
    g.dmgMult = Math.min(g.dmgMult ?? 1, 0.6);   // 殿の手と同じ六割（付き添いの間に倒れきらない）
    const a0 = { x: Math.round(g.anchor?.x ?? 0), z: Math.round(g.anchor?.z ?? 0) };
    // 共通の置き場の直し（曲輪へ移す・隠す）が道の外へ送っても、選んだ道の上（本人の三十m 後ろ・見えない所）に並べ直す（使者の組と同じ手）
    if (K0102IWSO) {
      const W = rt.world;
      g.units.forEach((u, i) => {
        const x = at[0] + ((i % 3) - 1) * 1.3, z = at[1] - Math.floor(i / 3) * 1.4;
        if (W.walkable?.(x, z) === false) return;
        u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.moveTo = null;
      });
      if (g.anchor) { g.anchor.x = at[0]; g.anchor.z = at[1]; }
    }
    K.amb = { g, t: rt.t, n0: g.units.length, chk: 0, at: [Math.round(at[0]), Math.round(at[1])], a0 };
    rt.say('物見', '麓から刀を抜いた者が追って来ます！　白旗を拒む者じゃ', 3.6);
    rt.after(2.5, () => { if (!rt.over && !rt.flags.ending) rt.say('河尻秀隆', '使者を斬らせるな。払え', 3.2); });
    return;
  }
  if (A.done || rt.t < A.chk) return;
  A.chk = rt.t + 0.5;
  const live = A.g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length;
  // 半ばより多く討たれるか、六十秒たつか、使者が着いたら城へ退く
  if (live <= A.n0 / 2 - 1 || rt.t - A.t > 60 || K.arrived) {
    A.done = true;
    const g = A.g;
    g.noRout = false; g.aggro = 0; g.seekRange = 0; g.focus = null; g.noHunt = true;
    for (const u of g.units) { u.target = null; u.atk = null; }
    g.order = 'move'; g.dest = { x: 0, z: -104 }; g.path = null; g.onArrive = (q) => { q.order = 'hold'; };
    if (live < A.n0 && !K.arrived) rt.say('白旗を拒む城の者', '……退け、城へ戻れ', 2.6);
  }
}
const ENVOY_SPEED = typeof location !== 'undefined' && /[?&]k1211iw=0(&|$)/.test(location.search) ? 2.8 : 4.2;   // 早足。2.2 では九十九折りを戻るだけで二分半かかった

export function active(rt) { const K = rt.flags.iwKaijo; return !!K && !K.ok; }
export function pin(rt) {
  const K = rt.flags.iwKaijo, e = envoy(rt);
  if (!K || !e) return null;
  const path = K.g.path, p = rt.player.u.pos;
  if (!path || path.length < 2 || K.ok) return e.pos;
  // 12/12 クラウド岩村の持ち主（act bot --mobile 0639 の時切れ 1280秒・使者の段の五百四十秒を東の口 (64,11) に立つ）：
  //   本人が陣の東（x≧30）に居ると、山道への投影点が柵越しの真っすぐ先になり、陣の脇の柵 (57,−2) に突き当たって戻れなかった。
  //   東では夜討ちの北の手と同じ道（東の口の坂 → 柵の外 → 九十九折りの下）を先に示す。?k1212iw5=0 で前
  K.east = K1212IW_EAST ? eastWay(p, K.eastQ || (K.eastQ = { x: 0, z: 0 })) : null;
  if (K.east) return K.east;
  // 既に使者のそばで遮る物もない時は、道への投影点へ戻さず使者を示す。
  // 折れの内側で投影点と使者を往復すると、付き添いが進めなくなる。
  if (Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < 10 && Math.abs(p.y - e.pos.y) < 4 &&
      !rt.army.wallBetween(p, -1, e.pos) && !rt.army.terrainBlocks(p, e.pos)) return e.pos;
  // 使者から離れた時も、切岸を横切らず同じ山道の折れを通って戻る。
  const q = K.guide || (K.guide = { x: 0, z: 0 });
  const from = roadPosition(path, p, q), to = roadPosition(path, e.pos);
  if (Math.hypot(p.x - q.x, p.z - q.z) > 3) return q;
  const direction = to > from ? 1 : -1;
  for (let i = direction > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1;
    i >= 0 && i < path.length && (direction > 0 ? i < to : i > to); i += direction) {
    q.x = path[i][0]; q.z = path[i][1];
    if (Math.hypot(p.x - q.x, p.z - q.z) > 2) return q;
  }
  return e.pos;
}
const K1212IW_EAST = !(typeof location !== 'undefined' && /[?&]k1212iw5=0(&|$)/.test(location.search));
const K1212IW13 = !(typeof location !== 'undefined' && /[?&]k1212iw13=0(&|$)/.test(location.search));
const K1212IW7 = !(typeof location !== 'undefined' && /[?&]k1212iw7=0(&|$)/.test(location.search));
const EAST_WAY = [[66, 12], [66, 4], [66, -26], [40, -22], [14, -14]];
export function eastWay(p, out) {
  // 12/12 08:10 UTC クラウド岩村の持ち主（act bot --mobile 0746-3 の時切れ 1280秒：本人が陣の内 (30,16) で八百秒止まった）：x≧30 では陣の内でも東の道が効き、
  //   一番近い折れ (14,−14) を柵越しに指して柵に突き当たっていた。東の道は陣の東の柵（x 60・口は z 6〜20）の外か口の際（x≧57）に居る時だけにする。?k1212iw7=0 で前
  if (p.x < (K1212IW7 ? 57 : 30) || p.z < -27) return null;
  let i = Math.floor(roadPosition(EAST_WAY, p)) + 1;
  while (i < EAST_WAY.length - 1 && Math.hypot(p.x - EAST_WAY[i][0], p.z - EAST_WAY[i][1]) < 2.5) i++;
  out.x = EAST_WAY[i][0]; out.z = EAST_WAY[i][1];
  return out;
}
function roadPosition(path, p, out) {
  let best = Infinity, at = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    if (d >= best) continue;
    best = d; at = i - 1 + t;
    if (out) { out.x = x; out.z = z; }
  }
  return at;
}
// 使者と供の道標を使い回し、付き添いの間に毎コマ作り直さない。
function aheadOnRoad(path, pos, distance, out) {
  const at = roadPosition(path, pos); let i = Math.floor(at), t = at - i, left = distance;
  while (i < path.length - 1) {
    const a = path[i], b = path[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rest = length * (1 - t);
    if (rest >= left) {
      const k = t + left / length;
      out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k;
      return out;
    }
    left -= rest; i++; t = 0;
  }
  const end = path[path.length - 1]; out.x = end[0]; out.z = end[1];
  return out;
}
export function envoy(rt) { const K = rt.flags.iwKaijo; return K?.g?.units.find((u) => u.alive) || null; }
// 11/22 クラウド 岩村の持ち主：麓を固めた後の二十七秒（太鼓が止み逃げ出した者が下りる）、本人は麓に立つだけで止まりに数えられた（関所 455・531秒）。
//   下りて来た者を行き先のピンで示し、本人が歩いて迎えに行く（縄をかける場面）。字は足さない
export function deserter(rt) { const Y = rt.flags.iwYoru; return !Y?.g || rt.flags.iwKaijo || rt.flags.ending ? null : Y.g.units.find((u) => u.alive) || null; }

function quiet(g) {
  g.aggro = 0; g.seekRange = 0; g.noAI = true; g.noHunt = true; g.peaceful = true;
  // 戦わない者も、実際に歩いて持ち場へ着いたかを数える。
  g.arriveNoncombat = true;
  for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.invuln = true; }
}

// 本体の win の頭で呼ぶ。true の間は勝ちにしない
export function hold(rt) {
  const F = rt.flags;
  if (F.iwKaijo?.ok) return false;
  if (!F.iwYoru) yoru(rt);
  return true;
}

// 麓の登り口を固めた夜：城の太鼓が止み、城から逃げ出した者が下りて来て降る（城方の気の落ち）。その後で白旗の使者
function yoru(rt) {
  const F = rt.flags;
  F.iwYoru = { at: rt.t };
  for (const g of rt.army.groups) if (g.team === 1) { quiet(g); if (!g.routed) g.order = 'hold'; }   // 11/18 k365-cloud-18：崩れた城兵も静める（立て直した者が終わりの場面で本人を背から討った・act bot 663秒）
  rt.say('河尻秀隆', '登り口は固めた。……城の太鼓が止んだな', 3.2);
  // 11/19 05:55 持ち主 クラウド：一戦が470〜530秒（4〜7分を越える）。台詞が重ならない幅で間を詰める（34→27秒）
  rt.after(5, () => { if (!rt.over) rt.say('足軽', '城の中から、泣く声が聞こえる……', 3); });
  // 勝頼の後詰は来ない：城の武田の幟を、麓に近い物から一本ずつ下ろす（字は足さず絵で。十一日の後には全部無い）。
  const flags = (F.iwCastleFlags || []).slice().sort((p, q) => q.position.z - p.position.z);
  flags.forEach((o, i) => rt.after(8 + i * 4, () => { if (!rt.over) o.visible = false; }));
  rt.after(14, () => { if (!rt.over && !F.ending) rt.say('物見', '東の峠に甲斐の狼煙なし。城の幟が下りております', 3.6); });
  rt.after(9.5, () => {
    if (rt.over || F.ending) return;
    // 11/18 夜50-29：九十九折りの道の上に縦に並んで座ると、後から下りる白旗の使者が門前で百三十秒つかえ、道を外れて切岸へ迷った（描かずの流し）。
    //   城の木戸の下まで来た所から、麓の道の脇の平場（終わりの場面で本人の組が立つ側）へ寄って座る。道は空けておく。
    const f = F.restPath[0];
    // 12/11 JPjoy 8795（kaito_play_1211 の15「目の前に湧く」）：描かずの通し 359秒に登り口を固めた本人の十四〜十八m へ四人が湧いた→
    //   登城道を上へたどり、本人の三十五m 外で見えない所（道が全部見えれば六十m 先の折れ）から下ろす（道を下りて来る姿が見える）。?k1211iw=0 で前
    let si = -1;
    if (K1211IW_YORU) {
      const P = rt.player.u.pos;
      si = IW_CASTLE_ROAD.findIndex(([x, z]) => z < -100 && Math.hypot(x - P.x, z - P.z) >= 35 && !seenSpot(rt, x, z, 3));
      if (si < 0) si = IW_CASTLE_ROAD.findIndex(([x, z]) => z < -100 && Math.hypot(x - P.x, z - P.z) >= 60);
    }
    const home = { x: 0, z: -104 }, from = si > 0 ? { x: IW_CASTLE_ROAD[si][0], z: IW_CASTLE_ROAD[si][1] } : home;
    const g = enemyGroup(rt, { faction: 'takeda', flag: null, name: '城から逃げ出した者', fixed: true, noGuard: true, anchor: { ...from }, facing: 0, width: 2, formation: 'loose', morale: 100, noRout: true, speed: 1.8 },
      [{ type: 'ashigaru', n: 4, o: { flag: null } }]);
    g.anchor = { ...home };
    quiet(g);
    g.order = 'path'; g.pathIdx = 0; g.dest = null;
    g.path = [...(si > 0 ? IW_CASTLE_ROAD.slice(0, si).reverse().filter(([, z]) => z < -100) : []), [0, -100], [f[0] + 9, f[1] - 2]];
    g.onArrive = (q) => { q.order = 'hold'; };
    F.iwYoru.g = g;
    rt.say('物見', '搦手から人が下りて来ます！　刀は捨てております', 3.4);
  });
  rt.after(18, () => { if (!rt.over && !F.ending) rt.say('城から逃げ出した者', '食う物は尽きた。馬も食うた……命ばかりは', 4); });
  rt.after(22.5, () => { if (!rt.over && !F.ending) rt.say('河尻秀隆', '縄をかけ、後ろへ送れ。じきに使者も来よう', 3.6); });
  // 11/18 夜50-29：act bot で使者の段（待ち44秒＋付き添い約150秒）が斬り合いの無いまま三分続いた。台詞の間を詰め、使者は城の門前から下ろす。
  rt.after(27, () => { if (!rt.over && !F.ending && !F.iwKaijo) start(rt); });
}

function start(rt) {
  const F = rt.flags;
  const K = F.iwKaijo = { at: rt.t, s: 0 };
  // 夜討ちの直後に降伏したように見せず、使者が出る前に日付を区切る。
  // 11/18 夜50-29：戦が十分半（決まりは四〜七分）。使者の付き添いが門前から本陣まで約百五十秒で一番長かった。
  //   十一日の後への暗転の間に、使者はもう麓へ下り、本人が九十九折りの中ほどで迎えた所から始める（門前と下の二つの折れを省く）。
  const rp = F.restPath || [[0, -90], [-20, -62], [20, -34], [0, -6], [0, 10]];
  const a = rp[1], c = rp[2], mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const ux = c[0] - a[0], uz = c[1] - a[1], ul = Math.hypot(ux, uz) || 1;
  k15Fade(rt, () => {
    rt.world.setTime('day');
    for (const o of F.iwCastleFlags || []) o.visible = false;
    const W = rt.world, put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); };
    // 11/27 クラウドせ（K667）：暗転の間に本人と組を使者の脇へ移していた（act bot 654秒 48m の飛び）。移さず、使者は本人が歩いて来るまで道で待つ（tick の waiting）。
    if (K.g) for (const [i, u] of K.g.units.entries()) if (u.alive) put(u, mid[0] + ux / ul * (0.5 - i * 1.4), mid[1] + uz / ul * (0.5 - i * 1.4));
    // 11/18 17:00 持ち主 クラウド（岩村）：act bot の位置の記録で、十一日の後の使者の段にも夜討ちの残り（柵に取り付いた武田勢 hold 4〜5人）が柵の前に立ったままだった。
    //   十一日の間に城の外の武田勢は討たれるか城へ逃げ込んでいる。暗転の間に、城の外（麓より手前）に残る武田の兵を下げる（使者は残す）。
    for (const g of rt.army.groups) {
      if (g.team !== 1 || g === K.g) continue;
      for (const u of g.units) if (u.alive && !u.gone && u.pos.z > -88) { try { rt.army.despawn(u); } catch (e) { /* なし */ } }
    }
    // 12/05 14:00 クラウド岩村の持ち主（act bot 1347-2 の 708秒★★）：暗転で相手の武田勢を下げても、味方の組（毛利長秀の手）は攻めの号令と
    //   六十m 先の行き先を持ったまま、九十九折りの下の切岸 (35,−67) で十二人が一点に重なった。十一日の間に陣へ戻って構えている形にし、
    //   本人の組を除く味方の組は今いる所（兵の真ん中）を持ち場に構え直す。寄って来る敵には今まで通り掛かる（aggro は変えない）
    for (const g of rt.army.groups) {
      if (g.team !== 0 || g.routed || (rt.squadGroups || []).includes(g)) continue;
      let sx = 0, sz = 0, n = 0;
      for (const u of g.units) if (u.alive && !u.isPlayer) { sx += u.pos.x; sz += u.pos.z; n++; }
      if (!n || !g.anchor) continue;
      g.anchor.x = sx / n; g.anchor.z = sz / n;
      g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.focus = null;
      for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.moveTo = null; }
    }
  }, '十一日の後', '十一月二十一日、岩村城から白旗の使者');
  // 城方の残る兵は打ちかからない（使者が下りる間）
  for (const g of rt.army.groups) if (g.team === 1) { quiet(g); if (!g.routed) g.order = 'hold'; }   // 11/18 k365-cloud-18：崩れた城兵も静める（立て直した者が終わりの場面で本人を背から討った・act bot 663秒）
  try { sfx('kane', 0.5); } catch (e) { /* なし */ }
  rt.say('物見', '木戸に白旗！　使者が山道を下りて参ります', 3.6);
  K.g = enemyGroup(rt, { faction: 'takeda', flag: null, name: '城方の使者', fixed: true, noGuard: true, popOk: K1219IW4, anchor: { x: mid[0], z: mid[1] }, facing: Math.atan2(ux, uz), width: 2, formation: 'column', morale: 100, noRout: true, speed: ENVOY_SPEED },
    [{ type: 'samurai', n: 1, o: { name: '城方の使者', flag: null } }, { type: 'ashigaru', n: 1, o: { flag: null } }]);
  for (const [i, u] of K.g.units.entries()) { u.pos.x = mid[0] + ux / ul * (0.5 - i * 1.4); u.pos.z = mid[1] + uz / ul * (0.5 - i * 1.4); u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); }
  quiet(K.g);
  K.g.roadColumn = true; K.g.followColumnRoad = true; K.g.colW = 1; K.g.noRun = true;
  K.g.order = 'path'; K.g.pathIdx = 3; K.g.dest = null; K.g.formation = 'column';
  // 麓に残った本人が使者を迎えに行く道も含める。使者は中ほどから本陣へ進む。
  K.g.path = [rp[0], rp[1], mid, ...rp.slice(2), [HONJIN.x, HONJIN.z - 4]];
  if (K1219IW9) {
    const P = K.g.path;
    for (let i = 0; i < P.length - 2; i++) {
      if (P[i][1] <= -10) continue;
      for (let j = P.length - 1; j >= i + 2; j--) {
        if (Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) < 6) { P.splice(i + 1, j - i - 1); break; }
      }
    }
  }
  // 隊の要だけが先に着いても、使者本人が本陣に着くまでは歩き続ける。
  // 12/19 13:10 UTC クラウド岩村の持ち主（K1219IW6・?k1219iw6=0 で前）：隊の要が先に本陣へ着くと onArrive で号令 move（本陣へ真っすぐ）になり、
  //   九十九折りの切岸の下 (6,−44) に居た使者が切岸へ向いたまま七百秒動かず時切れ（act bot --mobile 描かず 12/19 1245 の二本とも 1280秒）。
  //   使者本人が本陣の十m 内に居なければ、要を使者の所へ戻し、道の次の折れから path を歩き直す
  const arrive = (q) => {
    const e = envoy(rt);
    if (K1219IW6 && e && q.path?.length > 1 && Math.hypot(e.pos.x - HONJIN.x, e.pos.z - (HONJIN.z - 4)) > 10) {
      q.anchor.x = e.pos.x; q.anchor.z = e.pos.z;
      q.pathIdx = Math.min(q.path.length - 1, Math.floor(roadPosition(q.path, e.pos)) + 1);
      q.order = 'path'; q.dest = null; q.onArrive = arrive;
      return;
    }
    q.order = 'move'; q.dest = { x: HONJIN.x, z: HONJIN.z - 4 }; q.onArrive = null;
  };
  K.g.onArrive = arrive;
  rt.obj('main', GOAL, 'main', true);
  rt.after(5, () => rt.say('河尻秀隆', '使者を討つな。柵の内の信忠様の本陣へ送れ', 4));
}

export function tick(rt) {
  const F = rt.flags, K = F.iwKaijo;
  if (!K || K.ok || rt.over || F.ending || !rt.player.u.alive) return;
  const e = envoy(rt), p = rt.player.u.pos;
  if (!e) return;
  // 12/24 06:50 UTC クラウド岩村の持ち主（K1224IW2・?k1224iw2=0 で前）：act bot --mobile 0528 の時切れ 1280秒＝使者の段の六百四十秒から、本人が九十九折りの口の下
  //   (−1,−44) で寄せ手と突き合い、使者の印へ上がれなかった。暗転で麓より手前の武田勢は下げ、残りは start で静めるが、その後に湧いた組・
  //   麓の上から下りて来た組は静まらず本人へ掛かっていた。使者が下りる間（着くまで）は、本人と使者の三十m 内の武田の兵（使者の組を除く）の組を
  //   静め、城の木戸の下 (0,−104) へ退かせる（白旗の間は城方は打ちかからない）。一秒に一度だけ見る
  if (K1224IW2 && !K.arrived && !(rt.t < (K.calmT ?? 0))) {
    K.calmT = rt.t + 1;
    for (const g of rt.army.groups) {
      if (g.team !== 1 || g === K.g || g.iwCalm) continue;
      if (!g.units.some((u) => u.alive && !u.gone && !u.isStruct && (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30 || Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z) < 30))) continue;
      g.iwCalm = true; quiet(g);
      g.order = 'move'; g.dest = { x: 0, z: -104 }; g.path = null; g.onArrive = (q) => { q.order = 'hold'; };
    }
  }
  // 付き添いが離れたら道の途中で待つ。本人を置いて本陣へ着き、勝手に任務を済ませない。
  // 近くても折れの切岸や壁を挟んでいれば、使者は付き添いを待つ。
  const beside = Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 14 && Math.abs(e.pos.y - p.y) < 4 &&
    !rt.army.wallBetween(p, -1, e.pos) && !rt.army.terrainBlocks(p, e.pos);
  if (!K.arrived) {
    // 待つ間も道に沿う列を保つ。構えへ替えると折れの後列が切岸へ出る。
    K.waiting = !beside;
    if (K0102IWAM) ambushTick(rt, K, e, p);
    const fight = K0102IWAM && beside && ambushNear(rt, K, p);
    K.fight = fight;
    K.g.speed = beside && !fight ? ENVOY_SPEED : 0;
    // 11/18 夜50-29：本人が使者の前の狭い山道に立つと、使者は本人を避けられずに門前で百秒以上立ち止まった（描かずの流し）。
    //   麓の登り口でも、固めた味方の間で使者が百秒以上つかえた。三秒動けない時は、使者が道に沿って人の脇をすり抜ける。
    // 11/18 20:50 持ち主 クラウド（岩村）：柵の口（z 0 あたり）で、口を守る鉄砲組と信忠の旗本が道の上に立ち、使者が十秒あまり行き来して詰まった（描かずの流し 532〜542秒）。
    //   使者の前二歩半の味方は、横へ一秒に一歩半ずつよけて道を開ける（白旗の使者を通す人垣）。
    const dtK = Math.min(0.1, Math.max(0, rt.t - (K.openT ?? rt.t))); K.openT = rt.t;
    if (beside && !K.fight && dtK > 0 && K.g.path?.length > 1) {
      const path = K.g.path, i = Math.min(path.length - 1, Math.floor(roadPosition(path, e.pos)) + 1);
      let fx = path[i][0] - e.pos.x, fz = path[i][1] - e.pos.z; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
      for (const o of rt.army.units) {
        if (!o.alive || o.team === e.team || o.isPlayer || o.mounted || o.perch || o.climb || Math.abs(o.pos.y - e.pos.y) > 2) continue;
        const rx = o.pos.x - e.pos.x, rz = o.pos.z - e.pos.z, ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx;
        if (ahead < -0.3 || ahead > 2.5 || Math.abs(side) > 1.4) continue;
        const sg = side >= 0 ? 1 : -1, st = 1.5 * dtK;
        const nx = o.pos.x - fz * sg * st, nz = o.pos.z + fx * sg * st;
        const to = K.clearTo || (K.clearTo = { x: 0, y: 0, z: 0 });
        to.x = nx; to.y = o.pos.y; to.z = nz;
        if (rt.army.wallBetween(o.pos, -1, to)) continue;
        o.pos.x = nx; o.pos.z = nz; o.pos.y = rt.world.heightAt(nx, nz);
      }
    }
    // 11/18 20:55 持ち主 クラウド（岩村）：使者の行き先（moveTo）が一つ目の折れの手前 (13,-39) に残り、すり抜けで先へ出ては戻る行き来を三十秒続けた（描かずの流し 494〜523秒）。
    //   付き添いがそばにいる間は、使者の行き先を道の三歩先に置き、考えを一秒止めて上書きさせない（従者は使者の後ろの道へ）。
    if (beside && !K.fight && K.g.path?.length > 1) {
      const path = K.g.path;
      e.moveTo = aheadOnRoad(path, e.pos, 3, K.envoyAhead || (K.envoyAhead = { x: 0, z: 0 })); e.aiT = 1;
      const f = K.g.units.find((u) => u.alive && u !== e);
      if (f && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) > 1.6) {
        f.moveTo = aheadOnRoad(path, f.pos, 2, K.guardAhead || (K.guardAhead = { x: 0, z: 0 })); f.aiT = 1;
      }
    }
    const toHonjin = K1219IW9 && beside && !K.fight && K.g.order === 'move';
    if (toHonjin) { e.moveTo = K.honjinTo || (K.honjinTo = { x: HONJIN.x, z: HONJIN.z - 4 }); e.aiT = 1; }
    const S = K.stall || (K.stall = { x: e.pos.x, z: e.pos.z, t: rt.t });
    // 付き添いを待つ時間は詰まりに数えず、合流直後に使者を動かさない。
    if (!beside || K.fight || Math.hypot(e.pos.x - S.x, e.pos.z - S.z) > 1) { S.x = e.pos.x; S.z = e.pos.z; S.t = rt.t; }
    else if (beside && rt.t - S.t > 3 && (toHonjin || K.g.path?.length > 1)) {
      const path = K.g.path, at = toHonjin ? 0 : roadPosition(path, e.pos), i = toHonjin ? 0 : Math.min(path.length - 1, Math.floor(at) + 1);
      const tx = toHonjin ? HONJIN.x : path[i][0], tz = toHonjin ? HONJIN.z - 4 : path[i][1];
      const nx = tx - e.pos.x, nz = tz - e.pos.z, d = Math.hypot(nx, nz);
      if (d > 0.5) {
        const st = Math.min(d, 2.2);
        const to = K.stallTo || (K.stallTo = { x: 0, y: 0, z: 0 });
        to.x = e.pos.x + nx / d * st; to.z = e.pos.z + nz / d * st; to.y = rt.world.heightAt(to.x, to.z);
        // 詰まりを解く時も木戸や切岸を越えない。
        if (!rt.army.wallBetween(e.pos, -1, to) && !rt.army.terrainBlocks(e.pos, to)) {
          e.pos.x = to.x; e.pos.z = to.z; e.pos.y = to.y;
          S.x = e.pos.x; S.z = e.pos.z; S.t = rt.t - 2;
        }
      }
    }
  }
  const progress = K.arrived ? '使者と信忠様の本陣へ進め' : K.fight ? '白旗の使者を追う者を払え' : K.waiting ?
    '山道で待つ白旗の使者のそばへ戻れ' : '白旗の使者に付き添い、山道から柵の口を通れ';
  if (K.progress !== progress) { K.progress = progress; rt.objProgress('main', progress); }
  const T = rt.t - K.at;
  if (!K.l1 && T > 24) { K.l1 = true; rt.say('城方の使者', '城は開きます。城の者の命をお助けくだされ', 4); }
  if (!K.l2 && T > 40) { K.l2 = true; rt.say('足軽', '……城の兵は、ずいぶん痩せておる', 3.4); }
  // 時間切れを達成扱いにせず、本陣に使者と本人がそろった事を確かめる。
  // 随行兵の整列待ちより、使者本人の到着を優先する。崖や陣幕越しは到着にしない。
  const h = K.honjin || (K.honjin = { ...HONJIN, y: rt.world.heightAt(HONJIN.x, HONJIN.z) });
  if (!beside || Math.hypot(e.pos.x - HONJIN.x, e.pos.z - HONJIN.z) >= 8 ||
      Math.abs(e.pos.y - h.y) >= 4 || rt.army.wallBetween(e.pos, -1, h) || rt.army.terrainBlocks(e.pos, h) ||
      Math.hypot(p.x - HONJIN.x, p.z - HONJIN.z) >= 10) return;
  K.arrived = true; K.waiting = false; K.ok = true;
  K.g.order = 'hold'; K.g.onArrive = null;
  rt.objDone('main');
  rt.say('織田信忠', '城を開くなら、命は助けると伝えよ', 3.6);
  rt.award((t) => { t.side.push('白旗の使者を信忠の本陣へ送り届けた'); }, '降伏の使者を送り届けた', HONJIN);
  rt.after(4, () => { if (!rt.over && !F.ending) { F.joinHold = Math.max(F.joinHold || 0, 3); rt.def.win(rt); } });
}

// 本体の勝ちの後の場面：使者を送った同じ日、昼の麓で開城の列を見送る
export function epilogue(rt) {
  const F = rt.flags;
  rt.after(3.5, () => {
    if (rt.over) return;
    // 本陣から麓への場面替えは、開城の列と見送りの配置を暗転の間にそろえる。
    k15Fade(rt, () => {
      rt.world.setTime('day');
      const P = rt.player.u, W = rt.world;
      const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); };
      // 九十九折りの途中の道脇へ置くと、組の兵が切岸に貼り付く。
      // 追撃で確保した麓の平場から、道を空けて開城の列を見送る。
      // 11/27 クラウドせ（K667）：本陣から麓へ本人と組を移していた（act bot 103m の飛び）。移さず本陣で待ち、開城の列が九十九折りを下りて本陣の前（restPath の終わり）まで来るのを見送る。
      for (const q of rt.squadGroups || []) {
        quiet(q);
        q.order = 'hold'; q.path = null; q.dest = null; q.onArrive = null; q.pending = null;
      }
      for (const g of rt.army.groups) if (g.team === 1 && g !== F.keep?.lord?.group) for (const u of g.units) if (u.alive) { u.noTarget = true; if (u.mesh) u.mesh.visible = false; }
      const col = enemyGroup(rt, { faction: 'takeda', flag: 'takeda', name: '城を出る武田の城兵', fixed: true, noGuard: true, popOk: K1219IW4, anchor: { x: 0, z: -118 }, facing: 0, width: 2, formation: 'column', morale: 100, noRout: true, speed: 1.6 },
        [{ type: 'samurai', n: 3, o: { flag: null } }, { type: 'ashigaru', n: 7, o: { flag: null } }]);
      quiet(col);
      // 開城の列も使者と同じ九十九折りを通す。切岸へ真っすぐ登らせない。
      const path = [[0, -96], ...F.restPath];
      col.roadColumn = true; col.followColumnRoad = true; col.colW = 1;
      col.order = 'path'; col.pathIdx = 0; col.dest = null; col.path = path;
      col.onArrive = (q) => { q.order = 'hold'; };
      const L = F.keep?.lord;
      if (L?.alive) {
        put(L, 0, -108); L.noTarget = true;
        if (L.group) {
          const g = L.group;
          // おつやの方も同じ隊。城内に置き去りにすると新しい隊の要へ切岸を直進する。
          let row = 0;
          for (const u of g.units) if (u.alive) {
            put(u, 0, -108 - row * 1.4); u.slot = row++;
          }
          quiet(g); g.anchor.x = L.pos.x; g.anchor.z = L.pos.z;
          g.formation = 'column'; g.roadColumn = true; g.followColumnRoad = true; g.colW = 1;
          g.order = 'path'; g.pathIdx = 0; g.dest = null; g.path = path; g.speed = 1.4;
          g.onArrive = (q) => { q.order = 'hold'; };
        }
      }
    }, '開城', '十一月二十一日、兵糧の尽きた岩村城は開かれた');
    rt.say('語り', '使者が戻り、岩村城は開かれた', 4.4);
  });
  rt.after(9, () => { if (!rt.over) rt.say('河尻秀隆', '先頭が秋山虎繁。後ろの輿が、おつやの方じゃ', 3.6); });
  rt.after(14, () => { if (!rt.over) rt.say('足軽', '……槍を置けば、武田の兵も我らと変わらぬな', 3.6); });
  rt.after(19, () => { if (!rt.over) rt.say('語り', '助命の約束は破られた。後に秋山・大島・座光寺は長良川で磔となった', 5); });
  // 信長公記巻八：岩村開城の七日後（十一月二十八日）、信長は家督を信忠に譲った。この囲みの総大将として認められた締め。
  rt.after(27, () => { if (!rt.over) rt.say('語り', '開城の七日後、信長は信忠に織田の家督を譲った', 4.4); });
  rt.after(35, () => { if (!rt.over) rt.banner('岩村城、開城', '東美濃は織田の手に戻った'); });
  rt.after(39, () => { if (!rt.over) rt.say('組頭', '帰るぞ。長い囲みじゃった', 3); });
  rt.after(42, () => { if (!rt.over) try { sfx('farHorn', 0.5); } catch (e) { /* なし */ } });
}

// 使者を送る間の bot：道の上の使者に付く（固定の横ずれで切岸へ出ない）
export function bot(b, inp, { goTo }) {
  const e = envoy(b), p = b.player;
  if (!e) return;
  if (p.lock) inp.e.add('KeyQ');
  inp.runHeld = Math.hypot(e.pos.x - p.u.pos.x, e.pos.z - p.u.pos.z) > 10;
  // 11/18 夜50-29：act bot が九十九折りの角 (18,-35) で道標の点へ寄り切れず百秒以上立ち、使者は本人を待って時間切れ（1080秒）が二度あった。
  //   四秒ほとんど動けない時は、道標を捨てて使者へ直に寄る。
  const K = b.flags.iwKaijo, me = p.u.pos, bs = K.botStall || (K.botStall = { x: me.x, z: me.z, t: b.t, direct: 0 });
  if (Math.hypot(me.x - bs.x, me.z - bs.z) > 1) { bs.x = me.x; bs.z = me.z; bs.t = b.t; }
  else if (b.t - bs.t > 4) { bs.direct = b.t + 6; bs.t = b.t; }
  const q = pin(b) || e.pos;
  // 東の口から回る間は、使者へ直に寄らない（柵へ戻る）。
  if (b.t < bs.direct && !K.east) { goTo(p, inp, e.pos.x, e.pos.z, 2); return; }
  // 12/12 10:20 UTC クラウド岩村の持ち主（act bot --mobile 0949-2 の時切れ 1280秒：使者の段の八百秒、本人が東の道の折れの際 (65,−24) で止まり使者は待ったまま）：
  //   東の道で四秒動けない時は、その折れを飛ばして次の折れへ六秒向ける（終わりの折れなら使者へ直に寄る）。?k1212iw13=0 で前
  if (b.t < bs.direct && K.east && K1212IW13) {
    const i = EAST_WAY.findIndex((w) => w[0] === K.east.x && w[1] === K.east.z);
    const w = i >= 0 && i + 1 < EAST_WAY.length ? EAST_WAY[i + 1] : null;
    if (w) goTo(p, inp, w[0], w[1], 1); else goTo(p, inp, e.pos.x, e.pos.z, 2);
    return;
  }
  // 使者の前の狭い道に立って塞がないよう、使者の三歩後ろ（城の側）に付く。
  const path = b.flags.iwKaijo?.g?.path;
  if (q === e.pos && path?.length > 1) {
    const at = roadPosition(path, e.pos), i = Math.max(0, Math.floor(at)), a = path[i];
    const bx = a[0] - e.pos.x, bz = a[1] - e.pos.z, d = Math.hypot(bx, bz);
    if (d > 0.5) { goTo(p, inp, e.pos.x + bx / d * Math.min(3, d), e.pos.z + bz / d * Math.min(3, d), 1.5); return; }
  }
  goTo(p, inp, q.x, q.z, q === e.pos ? 2 : 1);
}
