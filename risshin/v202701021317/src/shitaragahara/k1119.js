// ======================================================================
// 設楽原の決戦　kaito 11/19 の頼み（docs/kaito_ledger.md・docs/fujin/shitaragahara.md「11/19 柵の内と騎馬の波」）
//   「柵から織田の兵を出ないようにして、もっと武田の騎馬の突撃を増やしてほしい。もっと撃って、敵が騎馬から落っこちるところが見たい。
//    武将たちが前面に出ていないから、足軽だけと戦っている感じになる。後詰めの備ももっとちゃんと前に出した方が、戦いの感じが伝わる。」
//   前の頼み：「追撃するまで兵は一切柵の外に出ないように」。
//   ① fenceKeep：追い討ちの下知（F.pursuit）までは、織田・徳川の兵（本人の組も）を一の柵（x14）より東へ一歩も出さない。
//      出た者はその場で柵の内へ戻し、組の行き先も柵の内へ直す（本人だけは遊ぶ人が動かすので縛らない）。
//   ② kibaTick：武田の騎馬の波。信長公記の寄せの順（一番 山県・二番 逍遥軒・三番 小幡の赤武者・四番 典厩の黒武者）と土屋の手から、
//      名のある将が率いる騎馬衆が、本人の正面の柵（口を外した所）へ段丘から駆け下り、柵の前で撃たれて引き返し、また寄せる（一つの波で三度まで）。
//      柵の内の鉄砲が一斉に放ち、当たった騎馬武者は鞍から落ちて地に倒れ、空の馬が駆け去る（乗り手だけ撃たれた時は馬を死なせない。
//      四発に一発ほどは馬に当たり、馬が崩れて乗り手が投げ出される）。本人に近い騎馬から撃つ（落ちる所が見える）。
//      一度に寄せる波は二つまで。帰り着いた騎馬は段丘の奥で消える（兵の数の上限の内）。
//   兵の形・材質は共通の物を使い、毎コマ new しない。
// ======================================================================
import { isTouch } from '../touch.js';
import { SH, shPos } from './side.js';   // K661：両軍の側
import { shootersNear } from '../k745_shooter.js';
import { drainSteps } from '../setup_steps.js';
import { shVis } from './vis.js';   // 12/26 映っている騎馬を外さない（kaito 12/25 一番の禁止）
const K1226KV = !/[?&]k1226kv=0\b/.test(globalThis.location?.search || '');
// 12/19 19 UTC クラウド 設楽原の持ち主（act bot --mobile 1840-3 の 439秒★★三回「味方の亀吉が (13,-264) で 20秒動かない・態 外」）：
//   一の柵は区画ごとに曲げ（bobosakuBend・−1.8〜＋2.3m）て結うが、下の fenceKeep は柵を真っすぐ x13.2 と見ていた。曲げが西へ寄る区画（大宮前の南 z-266〜-260 は x12.2）では
//   x12.2〜13.2 の柵の外の細い帯に味方が留められ、柵の内へも戻れなかった。その区画の柵の本当の線（一列目の seg の x）から〇・八m 内を限りにする（柵の無い所・虎口は前のまま）。?k1219fb=0 で前
const K1219FB = typeof location === 'undefined' || !/[?&]k1219fb=0/.test(location.search);

// 一つの波の騎馬の数（将を除く）。携帯は軽く
export const KIBA_N = isTouch ? 20 : 34;   // 11/19 kaito「騎馬隊を増やして」（16・24）→ 11/20 kaito「全体的に大きく」（20・34）
export const KIBA_WAVES = isTouch ? 3 : 5;   // 11/20 kaito「広い正面から何波も」：同時に寄せる波（3・3→3・4）
export const KIBA_REAL = KIBA_WAVES * (KIBA_N + 1);
// 率いる将（同じ名の将が場にいれば飛ばす）。広瀬・三科は山県の赤備えの侍大将、土屋昌恒は土屋昌次の弟（いずれも長篠に出た）
export const LEADERS = [
  { name: '広瀬景房', fac: 'akazonae', flag: 'takeda_kiba', house: '山県' },
  { name: '武田信廉', fac: 'takeda', flag: 'takeda', house: '逍遥軒' },
  { name: '小幡信貞', fac: 'akazonae', flag: 'takeda_kiba', house: '小幡' },
  { name: '土屋昌恒', fac: 'takeda', flag: 'takeda', house: '土屋' },
  { name: '武田信豊', fac: 'takeda', flag: 'takeda', house: '典厩' },
  { name: '三科形幸', fac: 'akazonae', flag: 'takeda_kiba', house: '山県' },
  { name: '三枝守友', fac: 'akazonae', flag: 'takeda_kiba', house: '山県' },   // 11/20：同時の波が増えたので名のある率い手を足す（いずれも長篠で討死した騎馬の将）
  { name: '甘利信康', fac: 'takeda', flag: 'takeda', house: '甘利' },
  { name: '米倉重継', fac: 'takeda', flag: 'takeda', house: '米倉' },
];
const HOME_DX = 110;   // 11/20：150→110（来るのが速く、間が短い）
//   // 段丘の奥（一の柵から百五十）で生まれ、そこへ帰って消える

// ---- ① 柵の外へ出さない ----
export function fenceKeep(rt, SB) {
  const F = rt.flags;
  if (F.pursuit || rt.over || !rt.army) { rt.mikataX = null; return; }
  const lim = SB.x0 - 0.8; rt.mikataX = lim;   // 味方の出てよい東の限り。伏兵の出る所（k1842_kiku.js flankSpot）が見る（柵の外に出すと、ここで柵の内へ一瞬で押し戻されて消えた）
  // 12/01 K738 stall_kick 係 Mac（設楽原 alloc_prof の next ← fenceKeep 128KB）：毎コマの全兵と一秒ごとの組の for…of を番号読みに（同じ順・同じ答え）
  const us = rt.army.units;
  for (let i = 0, n = us.length; i < n; i++) {
    const u = us[i];
    if (u.team !== SH.oda || u.isPlayer || !u.alive || u.gone || u.isStruct || u.civ) continue;
    if (u.pos.x <= lim - 2.4) continue;
    let ul = lim;
    if (K1219FB) {
      // 12/25 F84（12/26 せ：既定に。前は ?f84ctx=1 の陰）：段の記録から続けると flags の _fbN（数）だけ戻り、_fbRow0（柵の並び）が無いまま読んで毎コマ投げ、五コマで一時停止の札に落ちた（文脈を失った後の読み直し）。並びが無ければ作り直す
      const FN = F.fence?.length || 0, R0 = F._fbN === FN && Array.isArray(F._fbRow0) ? F._fbRow0 : (F._fbN = FN, F._fbRow0 = (F.fence || []).filter((f) => f?.seg && f.row === 0 && !f.shBaffle && f.seg[0] < lim + 0.8).map((f) => f.seg));
      const z = u.pos.z;
      for (let k = 0; k < R0.length; k++) { const sg = R0[k]; if (z >= sg[1] && z <= sg[3]) { ul = Math.min(lim, sg[0] - 0.8); break; } }
    }
    if (u.pos.x <= ul) continue;
    u.pos.x = ul;
    if (u.vel && u.vel.x > 0) u.vel.x = 0;
    if (u.push && u.push.x > 0) u.push.x = 0;
    F.fenceBack = (F.fenceBack || 0) + 1;
    const g = u.group;
    if (!g || g._fkAt > rt.t) continue;
    g._fkAt = rt.t + 0.5;
    if (g.anchor && g.anchor.x > lim - 2) g.anchor.x = lim - 3;
    if (g.dest && g.dest.x > lim - 2) g.dest = { x: lim - 3, z: g.dest.z };
    if (g.path && g.path.some((p) => (p[0] ?? p.x) > lim)) { g.path = null; if (g.order === 'path') { g.order = 'hold'; } }
    // 柵の外の敵へ駆け出す下知は、柵の内の守りに戻す（本人の組は本人について来るので触らない）
    if (!g.isPlayerSquad && g.order === 'attack') { g.order = 'hold'; g.focus = null; }
  }
  // 11/21 クラウド 設楽原の持ち主：act bot（0426）で丹羽の先手 二が柵のすぐ内 (13,-138) で、柵の外 (43,-138) の敵へ attack のまま
  //   柵に塞がれて七十秒止まり、一点に重なった（兵は lim を越えないので上の戻しが効かない）。柵の外を指す下知の組は、柵の内で構えて待つ
  if ((F._fkGT || 0) > rt.t) return;
  F._fkGT = rt.t + 1;
  const gs = rt.army.groups;
  for (let i = 0, n = gs.length; i < n; i++) {
    const g = gs[i];
    if (g.team !== SH.oda || g.isPlayerSquad || g.civ || g.routed || !g.count || g.order !== 'attack' && g.order !== 'move') continue;
    const d = g.focus?.pos || g.dest;
    if (!d || d.x <= lim) continue;
    const c = g.center?.();
    if (!c || c.x < lim - 12) continue;
    g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.onArrive = null;
    g.anchor = { x: lim - 3, z: c.z };
  }
}

// ---- ② 騎馬の波 ----
function nearGate(SB, z) { return SB.gates.some((gz) => Math.abs(z - (gz + 4.5)) < 11); }
function liveOf(g) { let n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) n++; return n; }
function liveN(rt) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; return n; }
function riders(g) { return g.units.filter((u) => u.alive && !u.gone && u.mounted); }

function spawnWave(rt, K, ctx) {
  const { SB, enemyGroup, black } = ctx, P = shPos(rt);
  const room = isTouch ? 250 - 1 - liveN(rt) : 99, first = !K.waves.length;   // 帰る途中の波（gone・まだ生きている）も数に入るので、一騎も残っていない時だけ「一つ目」
  if (isTouch && !first && room < 8) return null;   // 下の nK の訳（携帯の上限の空き）
  let L = null;
  for (let i = 0; i < LEADERS.length; i++) {
    const c = LEADERS[(K.li + i) % LEADERS.length];
    if (K.waves.some((w) => w.lead === c.name && w.state !== 'gone') || rt.army.units.some((u) => u.alive && u.name === c.name)) continue;
    L = c; K.li = (K.li + i + 1) % LEADERS.length; break;
  }
  if (!L) return null;
  // 11/20 kaito「今は一箇所からしか来ない」：柵の全長（北〜南）に帯を切り、いま寄せている波と離れた帯から寄せる。本人の前の帯も必ず一つは使う
  let zc = P.z;
  const live = K.waves.filter((w) => w.state !== 'gone').map((w) => w.zc);
  const lo = SB.z0 + 50, hi = SB.z1 - 50;
  const near = (z) => live.some((q) => Math.abs(q - z) < 70);
  const needNear = !live.some((q) => Math.abs(q - P.z) < 45);   // 本人の前（四十五m 内）の帯は常に一つ使う：落馬を目の前で見られる
  // 11/21 16:40 クラウド 設楽原の持ち主（K582・act bot 1627-1 で 343〜353秒に倒れ）：破れ目の段で本人が柵の外 (13〜19,-284) に居る所へ、
  //   「本人の前の帯」の波が柵の線 (x0+3.5) を目がけて真正面から駆け込み、小幡の騎馬衆が十秒で三太刀（各25）を入れた。
  //   本人が柵の外に居る間は、帯を本人から二十八m 外す（落馬は横から見える）
  const out = P.x > SB.x0 - 1.5;
  const tooNear = (z) => out && Math.abs(z - P.z) < 28;
  for (let k = 0; k < 14; k++) {
    const z = needNear && k < 6 ? Math.max(lo, Math.min(hi, P.z + (Math.random() < 0.5 ? -1 : 1) * (out ? 30 + Math.random() * 15 : Math.random() * 35))) : lo + Math.random() * (hi - lo);
    if (!nearGate(SB, z) && !near(z) && !tooNear(z)) { zc = z; break; }
    if (k === 13) zc = z;
  }
  // 12/08 kaito「破れた所へ集まって集中して入る」：破れ目がある時は、二つに一つの波をその破れ目へ（本人のそばの破れ目は外す）
  if (K808K && K.breaches?.length && Math.random() < 0.5) {
    const bz = K.breaches.filter((q) => !tooNear(q));
    if (bz.length) zc = bz[(Math.random() * bz.length) | 0];
  }
  const home = { x: SB.x0 + HOME_DX, z: zc + (Math.random() - 0.5) * 30 };
  // 11/28 21:50 UTC クラウド設楽原（K564 携帯の本物の兵の山）：描かずの --mobile の数えで 40秒 339・100秒 359（上限 250）。柵の北・南の端（本人から二百m 余り）へ
  //   寄せる波も二十騎のままで、三〜四百m 先を駆ける逍遥軒・典厩・小幡の騎馬衆（各二十一）が数百秒いつも一波ぶん上乗せしていた。
  //   携帯で、本人から帯まで二百m を越える波だけ十騎に（本人の前・近くの帯の波は二十騎のまま。携帯は二十八m 先を遠景の束で描くので二百m 先の差は小さい）
  let nK = isTouch && Math.abs(zc - P.z) > 200 ? Math.ceil(KIBA_N / 2) : KIBA_N;
  // 11/30 クラウドし（K659 織田編 携帯の本物の兵の山）：一秒ごとの数え（_k659_d11_sec 200 --scn=oda --only=shitaragahara --mobile）で
  //   51秒の山県（+20）・109秒の土屋（+22）の騎馬衆が、生きた兵 230〜250 の所へ一波まるごと立ち、261〜275 が十〜二十秒続いた。
  //   携帯は、上限（250）の空きの分だけの騎数で立てる（場に騎馬の波が一つも無い時は空きが無くても八騎・ほかは空きが八より少なければ立てない）。
  //   寄せ・撃たれて落ちる所・将はそのまま。パソコンは変わらない
  if (isTouch) nK = Math.min(nK, Math.max(8, room));
  let wv = null;
  const make = () => enemyGroup(rt, { faction: L.fac, name: L.house + 'の騎馬衆', fixed: true, noGuard: true, anchor: { ...home }, facing: -Math.PI / 2,
    fleeDir: { x: 1, z: 0 }, aggro: 0, width: isTouch ? 40 : 64, spacing: 2.2, formation: 'line', morale: 100, speed: 8.5,
    // 11/29 07:10 UTC クラウド設楽原（K564 重さ）：二十一騎を一コマで作ると携帯の見なしで 39〜112ms（spawn_scan 31・85・114・246秒）。将だけその場で、騎馬は一コマ二人ずつ（段丘の奥で作るので見えない）
    queue: 'rest', onFull: (q) => { for (const u of q.units) u.keepReal = true; if (!wv) return; wv.n0 = riders(q).length; if (wv.state === 'charge') for (const u of q.units) if (u.alive && u.mounted) u.charging = true; } },
  [{ type: 'busho', n: 1, o: { name: L.name, horse: true, flag: L.flag, invuln: true } },
    { type: 'cavalry', n: nK, o: { horseBattle: 'mounted', flag: L.flag, keep: true } }]);
  const g = L.fac === 'akazonae' ? make() : black(make);
  g.noFrontline = true; g.holdFire = true; g.noRout = true; g.seekRange = 0; g._kiba = true;
  for (const u of g.units) u.keepReal = true;
  const w = wv = { g, lead: L.name, house: L.house, zc, home, state: 'charge', charges: 0, k: 0, n0: Math.max(riders(g).length, nK), at: rt.t, vt: 0 };
  charge(rt, K, w, SB);
  K.waves.push(w); K.n++;
  return w;
}

function charge(rt, K, w, SB) {
  const g = w.g;
  w.state = 'charge'; w.charges++; w.at = rt.t; w.k = 0; K.charges++;
  // 二度目からの寄せも、柵の外に居る本人の二十八m 内の帯なら、本人から外した帯へ寄せ直す（上の spawnWave と同じ訳）
  const P = shPos(rt);
  if (P.x > SB.x0 - 1.5 && Math.abs(w.zc - P.z) < 28) w.zc = Math.max(SB.z0 + 50, Math.min(SB.z1 - 50, P.z + (w.zc >= P.z ? 32 : -32)));
  g.order = 'move'; g.dest = { x: SB.x0 + 3.5, z: w.zc + (Math.random() - 0.5) * 6 }; g.path = null; g.onArrive = null;
  g.speed = 10; g.formation = 'line';
  for (const u of g.units) if (u.alive && u.mounted) u.charging = true;
  try { const c = g.center(); rt.army.play('hooves', { x: c.x, y: 0, z: c.z }, 1.5); rt.army.play('eshout', { x: c.x, y: 0, z: c.z }, 1.2); } catch (e) { /* 音が無くても進む */ }
  if (w.charges === 1 && Math.abs(rt.player.u.pos.z - w.zc) < 90) rt.say('組頭', `${w.house}の騎馬が来るぞ！　引き付けて放て！`, 2.6);
}

function wheel(rt, w) {
  const g = w.g;
  w.state = 'back'; w.at = rt.t;
  g.order = 'move'; g.dest = { ...w.home }; g.path = null; g.speed = 9.5;
  if (w.state === 'back' && g.stay && SH.flip) { g.stay = false; g.aggro = 0; g.seekRange = 0; }   // youken H4：柵の際に留まった後は元の寄せ引きへ
  for (const u of g.units) u.charging = false;
}

// 11/20 kaito「武田の騎馬を撃って落馬させ、R で乗ろうとしても乗れない」：討たれた騎馬の空馬は柵の外（東）を駆け去り、
//   本人は柵（壁）の内にいるので手綱が届かなかった。本人が柵のそば（百m 内）にいる時は、空馬が柵の口を抜けて本人の脇（三歩後ろ）へ
//   駆け込んで落ち着く（共通の空馬の仕組み＝army.looseHorses の tame・calm のまま。本人の手綱取り・R は共通のまま使う）。一頭ずつ
function bringHorse(rt, SB, u, n0) {
  const A = rt.army, LH = A.looseHorses, P = rt.player, pu = P?.u;
  if (!LH || LH.length <= n0 || !pu?.alive || P.mounted || P.mayRide === false || rt.flags.pursuit) return;
  const o = LH[LH.length - 1];
  if (!o || !o.h || Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z) > 3 || !o.from) return;
  if (Math.abs(pu.pos.z - u.pos.z) > 100) return;
  if (LH.some((q) => q !== o && q.tamedIn && q.h.parent && Math.hypot(q.h.position.x - pu.pos.x, q.h.position.z - pu.pos.z) < 12)) return;   // 本人の脇に空馬が居れば足さない
  const place = () => {
    if (!LH.includes(o) || o.kept || !pu.alive || P.mounted) return;
    // 本人と同じ高さで、壁を挟まず手綱の届く所（二〜五歩の輪）を探す。土手の斜面だと高さが合わず乗れない
    const W = rt.world, V = { x: 0, y: 0, z: 0 };
    let ok = false;
    for (let i = 0; i < 16 && !ok; i++) {
      const r = 2.2 + Math.floor(i / 8) * 1.4, an = pu.heading + Math.PI + ((i % 8) - 3.5) * 0.7;
      V.x = pu.pos.x + Math.sin(an) * r; V.z = pu.pos.z + Math.cos(an) * r; V.y = W.heightAt(V.x, V.z);
      if (W.walkable && W.walkable(V.x, V.z) === false) continue;
      if (Math.abs(V.y - pu.pos.y) > 0.5 || !P.horseReachable(V)) continue;
      ok = true;
    }
    if (!ok) { if ((o.tries = (o.tries || 0) + 1) < 4) rt.after(1.5, place); return; }
    o.h.position.set(V.x, V.y, V.z);
    o.h.rotation.y = o.heading = pu.heading;
    o.held = 45;   // 手綱を取られた馬のように、その場でこちらを向いて立つ（四十五秒）
    o.tame = o.calm = true; o.tamedIn = true; o.spd = 0; o.t = 2; o.shyT = -2; o.awayAt = Infinity;
    if (o.h.userData.horse) o.h.userData.horse.spook = 0;
    try { A.play('neigh', o.h.position, 0.6); } catch (e) { /* なし */ }
  };
  rt.after(2.2, place);
}

// 柵の内の鉄砲の一斉射。本人に近い騎馬から一〜三騎を落とす
function volley(rt, K, w, ctx) {
  const { SB } = ctx, F = rt.flags, P = rt.player.u.pos;
  const rs = riders(w.g).filter((u) => u.pos.x > SB.x0 + 2 && u.pos.x < SB.x0 + 55);
  if (!rs.length) return;
  // K745（kaito 12/05「鉄砲隊がいないのに鉄砲の音と煙だけ出て味方が死ぬ」）：寄せの前の柵の内（六十m 内）に生きた鉄砲兵がいなければ、
  //   一斉射の音・煙・落馬を一切出さない。落とすのも生きた鉄砲兵の数まで。?kteppo0=0 で前
  const live = shootersNear(rt, SB.x0 - 4, w.zc, SH.oda, 60, 9);
  if (!live) return;
  K.volleys++;
  const z = w.zc;
  try { rt.army.play('volley', { x: SB.x0 + 1, y: 0, z }, 1.3); } catch (e) { /* なし */ }
  rt.after(0.14, () => { try { rt.army.play('volley', { x: SB.x0 + 1, y: 0, z: z + 8 }, 1.1); } catch (e) { /* なし */ } });   // 11/20：二つに割れた一斉射（ずぁーん・ずだーん）
  for (let k = -4; k <= 4; k++) {   // 11/20 kaito「一斉射の煙」：煙の帯を三十mへ広げる（5→9）
    const zz = z + k * 4;
    try { rt.army.smoke(SB.x0 + 1.5, rt.world.heightAt(SB.x0 + 1.5, zz) + 1.5, zz, 1, 0); } catch (e) { /* なし */ }
  }
  try { rt.world.gunSmoke?.(SB.x0 + 4, z); } catch (e) { /* なし */ }
  // 当てた事にする射手：一番近い柵の鉄砲衆（向きと手柄の元）
  let src = null, sd = 1e9;
  for (const q of [...(F.denseGuns || []), ...(F.guns || [])]) {
    if (Math.abs(q.anchor.z - z) > 40) continue;
    // 11/20 cloud-31（kaito_now③ 設楽原を天王寺の出来へ）：合図の音と煙だけで、柵の筒は合図と別の刻に一挺ずつ撃っていた。
    //   込め終えた筒は合図と一緒に放つ（筒先の火・煙・弾が一斉射の音と揃う）。柵の筒は holdFire（番の斉射を待つ）なので、一組二挺までに抑える
    try { rt.army.scriptSalvo?.(q, [w.g], 2, 75); } catch (e) { /* なし */ }
    for (const u of q.units) if (u.alive && !u.gone) { const d = Math.abs(u.pos.z - z); if (d < sd) { sd = d; src = u; } }
  }
  rs.sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z));
  const cap = Math.ceil(w.n0 * (SH.flip ? 0.3 : 0.42));   // 一度の寄せで落ちるのは四割まで（残りは引き返してまた寄せる）。youken H4：武田編は三割（柵に着く騎馬を残す）
  const n = Math.min(rs.length, live, 1 + Math.floor(Math.random() * (SH.flip ? 2 : 3)));   // youken H4：武田編は一斉射で落ちるのを一〜二騎に（K708 で一人に五挺まで狙い澄ますので、落とすと決めた数がそのまま落ちる）
  for (let i = 0; i < n && w.k < cap; i++) {
    const u = rs[i];
    // 12/08 kaito 12/04「鉄砲は全部当たらない・遠い・動く騎馬には外れが多く」：落とす籤を距離で（柵の十m 内で七割・四十m で二割余り）。外れた騎馬は柵まで来る
    if (K808K && Math.random() > Math.max(0.18, 0.85 - Math.max(0, u.pos.x - SB.x0 - 6) * 0.018)) continue;
    if (u.invuln) {
      // 率いる将は二度目の寄せから撃たれて落ちる（名のある将は落馬では討たれない・徒歩で引く）
      if (w.charges < 2 || u.pos.x > SB.x0 + 30) continue;
      w.k++;
      rt.after(0.2 + i * 0.15, () => { if (u.alive && u.mounted) { const n0 = rt.army.looseHorses?.length || 0; try { rt.army.pullOff(u, src, true); K.falls++; } catch (e) { /* なし */ } bringHorse(rt, SB, u, n0); } });
      continue;
    }
    w.k++;
    rt.after(0.18 + i * 0.17, () => {
      if (!u.alive || !u.mounted) return;
      K.falls++;
      // 四発に一発は馬に当たる：馬が崩れて乗り手が投げ出される。ほかは乗り手だけが撃たれ、空の馬が駆け去る
      if (Math.random() < 0.25 && u.horse) { try { rt.army.horseDamage(u, 999, src, 'gun'); return; } catch (e) { /* 下へ */ } }
      const LH = rt.army.looseHorses, n0 = LH ? LH.length : 0;
      try { rt.army.kill(u, src); } catch (e) { /* なし */ }
      bringHorse(rt, SB, u, n0);
    });
  }
}

// ---- 12/08 柵を引き倒して攻め入る（kaito 12/04 ②④・全部 1.11）----
// 下の breakAt で柵の区画の命を消すのは柵（物）を倒すだけ（兵ではない・breach.js と同じ・k712_k708_guard の表に一つ）
const K808K = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);
const BREACH_MAX = 5;   // 一戦で破れる所の数（柵の全長 九百m 余りの内。残りの柵は撃ち続ける）
function breakAt(rt, SB, z) {
  const F = rt.flags;
  let n = 0;
  for (const s of F.fence || []) {
    if (!s.alive || !s.seg) continue;
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    if (Math.abs(mz - z) > 6 || mx < SB.x0 - 2 * SB.gap - 4) continue;
    s.hp = 0; s.alive = false; s.hitFrom = { x: mx + 4, z: mz };
    try { rt.army.structFall(s); } catch (e) { /* 倒す形が無くても進む */ }
    try { rt.army.hooks?.onStructDestroyed?.(s); } catch (e) { /* なし */ }
    n++;
  }
  return n;
}
function breachIn(rt, K, w, ctx) {
  const { SB } = ctx, g = w.g, c = g.center(), F = rt.flags;
  K.breaches ||= [];
  let bz = K.breaches.find((q) => Math.abs(q - c.z) < 14);
  if (bz == null && K.breaches.length < BREACH_MAX && riders(g).length >= 3) {
    if (breakAt(rt, SB, c.z)) {
      bz = c.z; K.breaches.push(bz);
      try { rt.army.play('gateBreakWood', { x: SB.x0, y: 0, z: bz }, 1.2); } catch (e) { /* なし */ }
      const P = rt.player.u.pos;
      if (Math.abs(P.z - bz) < 120) rt.say(w.house + 'の騎馬武者', '柵が倒れたぞ！　押し入れ、討ち取れえっ！', 2.6);
      if (!SH.flip && Math.abs(P.z - bz) < 120) rt.after(2.6, () => { if (!F.ending) rt.say('組頭', '柵が破られた！　槍衆、破れ目を塞げ！', 2.6); });
      spearsTo(rt, SB, bz, g);
    }
  }
  // 破れ目が無い（上限）時も引き返さない：柵の際で槍を入れ続け、撃たれて倒れるまで留まる
  w.state = 'in'; w.at = rt.t; w.bz = bz;
  g.stay = false; g.noEngage = false; g.holdFire = false; g.aggro = 40; g.seekRange = 60; g.speed = 9;
  if (bz != null) { g.order = 'move'; g.dest = { x: SB.x0 - SB.gap - 4, z: bz }; g.path = [[SB.x0 + 2, bz], [SB.x0 - SB.gap - 4, bz]]; g.order = 'path'; g.pathIdx = 0; g.onArrive = () => { g.order = 'attack'; }; }
  else { g.order = 'hold'; g.anchor = { x: SB.x0 + 3, z: c.z }; g.stay = true; g.aggro = 8; g.seekRange = 6; }
  for (const u of g.units) { u.charging = bz != null; u.settled = false; }
}
// 組の中で、点 c に一番近い生きた兵（組の focus は兵を指す）
function unitOf(g, c) {
  let b = null, bd = 1e9;
  for (const u of g.units) { if (!u.alive || u.gone || u.noTarget) continue; const d = c ? Math.hypot(u.pos.x - c.x, u.pos.z - c.z) : 0; if (d < bd) { bd = d; b = u; } }
  return b;
}
// 攻め入った後：柵の内の織田・徳川の一番近い組へ斬り込む（逃げない・背を向けない）
function inTick(rt, K, w, ctx) {
  const g = w.g;
  if (w.bz == null) { if ((w.vt -= 0.25) <= 0) { w.vt = 5 + Math.random(); volley(rt, K, w, ctx); } return; }
  if ((w._fT = (w._fT || 0) - 0.25) > 0) return;
  w._fT = 1;
  if (g.order === 'path' && rt.t - w.at < 8) return;
  const c = g.center();
  let best = null, bd = 70;
  for (const q of rt.army.groups) {
    if (q.team !== SH.oda || q.routed || !q.count || q.civ) continue;
    const qc = q.center?.(); if (!qc) continue;
    const d = Math.hypot(qc.x - c.x, qc.z - c.z);
    if (d < bd) { bd = d; best = q; }
  }
  if (best) { const f = unitOf(best, c); if (f) { g.order = 'attack'; g.focus = f; } }
  for (const u of g.units) if (u.alive && u.fleeing && !u.name) { u.fleeing = false; u.target = null; }
}
// 柵の後ろに控える槍の組を、破れた所へだけ出す（kaito 12/04 ④）。破れ目の敵が尽きれば持ち場へ戻る
function spearsTo(rt, SB, bz, foe) {
  const F = rt.flags, cand = [];
  for (const q of rt.army.groups) {
    if (q.team !== SH.oda || q.isPlayerSquad || q.routed || !q.count || q.civ || q._k808Resp) continue;
    if (!/槍|後備え|予備|旗本|手$/.test(q.name || '') && !(F.spears || []).includes(q)) continue;
    let sp = 0; for (const u of q.units) if (u.alive && (u.wpnKind || u.lookWeapon) === 'spear') sp++;
    if (sp < q.count * 0.5) continue;
    const c = q.center?.(); if (!c || c.x > SB.x0 - 1) continue;
    const d = Math.abs(c.z - bz) + Math.abs(c.x - (SB.x0 - SB.gap * 2));
    if (d < 140) cand.push([d, q]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, q] of cand.slice(0, 2)) {
    q._k808Resp = { anchor: q.anchor ? { ...q.anchor } : null, order: q.order, foe, until: rt.t + 90 };
    const f = unitOf(foe, q.center?.()); if (!f) continue;
    q.order = 'attack'; q.focus = f; q.aggro = Math.max(q.aggro || 0, 30); q.stay = false;
  }
}
function respTick(rt) {
  for (const q of rt.army.groups) {
    const R = q._k808Resp;
    if (!R) continue;
    const foeLive = R.foe && R.foe.units.some((u) => u.alive && !u.gone && !u.fleeing);
    if (foeLive && rt.t < R.until && !q.routed) { if (q.order !== 'attack' || !q.focus?.alive) { const f = unitOf(R.foe, q.center?.()); if (f) { q.order = 'attack'; q.focus = f; } } continue; }
    q._k808Resp = null; q.focus = null;
    if (R.anchor) { q.order = 'hold'; q.anchor = R.anchor; } else q.order = R.order || 'hold';
  }
}

export function kibaTick(rt, dt, ctx) {
  const F = rt.flags, { SB } = ctx;
  const K = F.kiba || (F.kiba = { waves: [], n: 0, charges: 0, volleys: 0, falls: 0, li: 0, nextAt: 0, tickAt: 0 });
  if ((K.tickAt -= dt) > 0) return;
  K.tickAt = 0.25;
  if (K808K && (K._rT = (K._rT || 0) - 0.25) <= 0) { K._rT = 1; respTick(rt); }
  const P = rt.player.u;
  const on = !F.pursuit && !F.ending && !rt.over && P.alive && F.shWall?.on && (F.nf?.step ?? 0) >= 1;
  // 波の動き
  for (let i = K.waves.length - 1; i >= 0; i--) {
    const w = K.waves[i], g = w.g;
    const alive = g.units.filter((u) => u.alive && !u.gone);
    if (!alive.length) { K.waves.splice(i, 1); continue; }
    if (!on && w.state !== 'gone') { wheel(rt, w); w.state = 'gone'; }
    if (w.state === 'charge') {
      const front = Math.min(...alive.map((u) => u.pos.x));
      // 柵へ四十m 内に入ったら、二秒半ごとに一斉射
      if (front < SB.x0 + 45 && (w.vt -= 0.25) <= 0) { w.vt = 2.2 + Math.random() * 0.8; volley(rt, K, w, ctx); }
      // youken H4（kaito 12/03 夜・武田編「騎馬隊でグワーッと一気に攻め、柵にたどり着く兵が少しはいて緊迫感を」）：武田編（SH.flip）では、
      //   柵に着いた騎馬は引き返さず九秒ほど柵の際（一の柵の四m 先）に留まり、柵越しの織田・徳川の兵へ槍を入れる（柵の内へは入らない）。
      //   柵の内の鉄砲はその間も五秒ほどごとに撃つ。九秒たてば今までどおり引き返してまた寄せる。織田編（本人が柵の内）は変えない
      if ((SH.flip || K808K) && on && front < SB.x0 + 6.5) {
        w.state = 'fence'; w.at = rt.t; w.vt = 2 + Math.random();
        const c = g.center();
        g.order = 'hold'; g.anchor = { x: SB.x0 + 4, z: c.z }; g.stay = true; g.aggro = 8; g.seekRange = 6; g.dest = null; g.path = null;
        for (const u of alive) { u.charging = false; u.settled = false; u._nearPin = null; }
        if (Math.abs(P.pos.z - c.z) < 80 && rt.t - (K.fenceSayT ?? -99) > 25) { K.fenceSayT = rt.t; rt.say(w.house + 'の騎馬武者', '柵に着いたぞ！　突き崩せえっ！', 2.4); }
      } else if (!K808K && (front < SB.x0 + 6.5 || rt.t - w.at > 30)) { wheel(rt, w); rt.after(0.5, () => { if (w.state === 'back') volley(rt, K, w, ctx); }); }
    } else if (w.state === 'fence') {
      if ((w.vt -= 0.25) <= 0) { w.vt = 4.5 + Math.random(); volley(rt, K, w, ctx); }
      // 12/08 kaito 12/04②「柵に着いたら止まらず引き倒して中へ雪崩れ込み、織田勢を殺しにかかる・破れた所へ集まって入る」：
      //   柵の際で三秒半、熊手・鉤・槍で柵を揺すって引き倒し（一〜三の柵の前の区画）、破れ目から柵の内へ攻め入る。引き返さない（?k808=0 で前の寄せ引き）
      if (K808K) { if (rt.t - w.at > 3.5) breachIn(rt, K, w, ctx); }
      else if (rt.t - w.at > 9 || riders(g).length < 3) { wheel(rt, w); rt.after(0.5, () => { if (w.state === 'back') volley(rt, K, w, ctx); }); }
    } else if (w.state === 'in') {
      inTick(rt, K, w, ctx);
    } else if (w.state === 'back') {
      const c = g.center();
      // 11/30 クラウドわ（K659 織田編 携帯の本物の兵の山 287〜292・150秒前後）：柵から引き返して段丘の奥へ帰る騎馬衆（各十九〜二十一騎・keep）が、
      //   本人から百〜百五十m を帰る間も一波まるごと数に入っていた。携帯で生きた兵が250を越える間だけ、本人とカメラから百m 外を帰る名の無い騎馬を六騎まで（遠い者から）。
      //   百m 先は遠景の束・柵の前で撃たれて落ちる寄せ（本人の前）は変えない。パソコンは変わらない
      if (isTouch && (w._thinT = (w._thinT || 0) - 0.25) <= 0) {
        w._thinT = 1;
        let over = liveN(rt) - 250;
        if (over > 0) {
          const me = P.pos, cam = rt.camera?.position;
          const far = (u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 100 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 100) && !(K1226KV && shVis(rt, u.pos));   // 12/26：百m の外でも霧の手前で映る騎馬は外さない
          const rs = riders(g), cut = rs.filter((u) => !u.name && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && u.type !== 'busho' && far(u))
            .sort((a, b) => Math.hypot(b.pos.x - me.x, b.pos.z - me.z) - Math.hypot(a.pos.x - me.x, a.pos.z - me.z));
          for (let k = 0; k < cut.length && over > 0 && rs.length - k > 6; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
      if (c.x > w.home.x - 12 || rt.t - w.at > 30) {
        if (w.charges < 3 && on && riders(g).length >= 4) { w.state = 'rest'; w.at = rt.t; }
        else w.state = 'gone';
      }
    } else if (w.state === 'rest') {
      if (rt.t - w.at > 1.5) charge(rt, K, w, SB);   // 11/20：寄せの合間 4→1.5秒
    }
    if (w.state === 'gone') {
      // 段丘の奥へ帰り着いた者（本人から百m 余り）から消す。歩いて退く将も同じ
      g.order = 'move'; g.dest = { ...w.home };
      // 11/21 クラウド（設楽原の持ち主・K582 の通し）：追い討ちの下知の後も、帰る途中の騎馬（柵の内に入り込んで東へ抜けられない者）が
      //   本人の脇で斬り続け、act bot が 465〜517秒に「土屋の騎馬衆」から119の傷を受けて倒れた（追い討ちで時切れ・負け）。
      //   帰る波は自分から斬り掛からない。追い討ちの段で本人の二十五m 内に残る者は背を見せて逃げる（討てる・数は同じ）
      if (!w.goneAt) w.goneAt = rt.t;
      g.noEngage = true; g.holdFire = true;
      for (const u of alive) {
        if ((u.pos.x > SB.x0 + HOME_DX - 15 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 130) && !(K1226KV && shVis(rt, u.pos))) { try { rt.army.despawn(u); } catch (e) { u.gone = true; } }
        else if (F.pursuit && !u.invuln && !u.fleeing && (u.pos.x < SB.x0 + 1 || rt.t - w.goneAt > 10) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25) { u.fleeing = true; u.target = null; u.charging = false; }
      }
    }
  }
  if (!on) return;
  // 一度に寄せる波は二つまで。前の波が寄せてから十四秒あけて次の波
  const active = K.waves.filter((w) => w.state !== 'gone').length;
  // 11/28 20:40 UTC クラウドせ（K564 携帯の本物の兵）：描かずの --mobile の数えで 60秒 297・120秒 292（上限 250）、うち騎馬の波三つで六十三。
  //   携帯は、生きた兵が上限から一波（二十一）を引いた数を越える間だけ、三つ目の波を出すのを待つ（二つの波はいつも寄せる・一波の騎数は変えない）
  //   11/29 クラウドす：それでも 90秒 289。生きた兵が上限（250）を越えている間は、二つ目の波も待つ（一つの波はいつも寄せる）
  if (active < KIBA_WAVES && rt.t >= K.nextAt && !(isTouch && active >= (liveN(rt) > 250 ? 1 : 2) && liveN(rt) > 250 - (KIBA_N + 1))) {   // 11/19 kaito「騎馬隊を増やして」：同時の波 2→3・間 14→9秒
    if (spawnWave(rt, K, ctx)) K.nextAt = rt.t + 3;   // 11/20 kaito「間隔が長い」：9→3秒
    else K.nextAt = rt.t + 2;
  }
}

// ---- ②-2 佇む部隊を無くす（11/20 kaito「連吾川の辺りで何もせず佇んでいる部隊がいる・川を越えて柵を出て攻撃しろと言われても敵がもういない」）----
//   ・柵を攻める間（段1〜3）：連吾川の東で持ち場に立ち尽くす「遠くの備」を、二組ずつ順に柵の前（一の柵から二十五）まで押し出し、
//     二十五秒したら東へ戻す。柵の内の鉄砲が実際に撃つ（兵は柵の内へ入らない・fenceKeep は味方だけ縛る）
//   ・追い討ちの段（下知のあと）：持ち場に立ったままの武田の備（土屋・原・甘利ほか）を戦う備に直す。川を越えた本人の前に必ず敵が居る
const FAR_NAMES = /遠くの備|新手|土屋昌次の備/;
export function idleTick(rt, dt, ctx) {
  const F = rt.flags, { SB } = ctx, K = F.kiba;
  if (!K || rt.over || F.ending) return;
  if ((K.idleAt = (K.idleAt || 0) - dt) > 0) return;
  K.idleAt = 2;
  const A = rt.army, P = rt.player.u;
  if (F.pursuit) {
    for (const g of A.groups) {
      if (g.team !== SH.tak || !g.count || g.routed || g._kiba || g.order !== 'hold') continue;
      const c = g.center?.() || g.anchor; if (!c) continue;
      if (c.x > 300 || c.x < SB.x0 + 6) continue;   // 勝頼の本陣と、柵の内には触らない
      if (g.units.some((u) => u.name === '馬場信春')) continue;   // 殿は自分の段で動く
      if (g._idleFix || /勝頼|旗本|甘利|馬場/.test(g.name || '')) continue;
      g._idleFix = true;
      if (g.units.filter((u) => u.alive && !u.gone).length < 5) continue;
      g.noAI = false; g.stay = false; g.retreatOnly = false; g.fleeing = false; g.holdFire = false;
      g.aggro = Math.max(g.aggro || 0, 30); g.seekRange = 60; g.speed = Math.max(g.speed || 0, 3.2);
      g.order = 'attack'; g.focus = null;
    }
    return;
  }
  const live = K.far || (K.far = []);
  // K653②③（kaito 11/25「敵が目の前にいるのに攻めて来ない」「攻めて来ないのに射程に入っているだけで撃てて減る」）：
  //   陣立てで連吾川の手前（柵から百m の内）に置かれ、持ち場に立つだけの遠くの備・新手は、柵の鉄砲の届く外（一の柵から百五m）へ下げて待たせる。
  //   寄せる時（下の押し出し・追い討ち）だけ届く内へ入り、そこで撃たれる
  if (!/[?&]k653old\b/.test(globalThis.location?.search || '')) for (const g of A.groups) {
    if (g.team !== SH.tak || !g.count || g.routed || g._kiba || g.order !== 'hold' || !FAR_NAMES.test(g.name || '') || live.some((e) => e.g === g)) continue;
    const c = g.center?.(); if (!c || c.x >= SB.x0 + 95 || c.x < SB.x0 + 8) continue;
    g.order = 'move'; g.dest = { x: SB.x0 + 105, z: c.z }; g.speed = 3; g.path = null; g.formation = 'line';
    g.onArrive = (q) => { q.order = 'hold'; if (q.anchor) { q.anchor.x = SB.x0 + 105; q.anchor.z = c.z; } q.facing = -Math.PI / 2; };
  }
  if (!((F.nf?.step ?? 0) >= 1) || !F.shWall?.on) return;
  for (let i = live.length - 1; i >= 0; i--) {
    const e = live[i];
    if (!e.g.count || rt.t - e.at > 25 || e.g.routed) {
      if (e.g.count && !e.g.routed) { e.g.order = 'move'; e.g.dest = { ...e.home }; e.g.speed = 3; e.g.path = null; e.g.onArrive = (q) => { q.order = 'hold'; }; }
      live.splice(i, 1);
    }
  }
  if (live.length >= 2 || rt.t < (K.farAt || 0)) return;
  K.farAt = rt.t + 14;
  const cand = A.groups.filter((g) => g.team === SH.tak && g.count > 8 && !g.routed && !g._kiba && FAR_NAMES.test(g.name || '') && g.order === 'hold' && !live.some((e) => e.g === g));
  if (!cand.length) return;
  // 本人に近い組を優先（本人の目の前で寄せる）
  cand.sort((a, b) => { const ca = a.center(), cb = b.center(); return Math.hypot(ca.x - P.pos.x, ca.z - P.pos.z) - Math.hypot(cb.x - P.pos.x, cb.z - P.pos.z); });
  const g = cand[Math.floor(Math.random() * Math.min(3, cand.length))], c = g.center();
  const home = { x: c.x, z: c.z };
  g.noAI = true; g.stay = false; g.holdFire = false; g.aggro = 4;
  g.order = 'move'; g.dest = { x: SB.x0 + 25, z: Math.max(SB.z0 + 30, Math.min(SB.z1 - 30, c.z)) }; g.speed = 3.4; g.path = null; g.formation = 'line';
  g.onArrive = (q) => { q.order = 'attack'; };
  live.push({ g, at: rt.t, home });
}

// ---- ③ 名のある味方の将を柵のすぐ後ろへ ----
//   布陣図の将（佐久間・滝川・羽柴・丹羽・柴田・榊原・家康・本多）を、三の柵（x0）のすぐ後ろ（x−10）に馬上で立たせる。
//   名入りの旗は陣立ての備（ALLIED_POSTS・REAR_POSTS を前へ寄せた所）が立てる。家康・羽柴・柴田は馬印も（金扇・瓢箪・金の御幣）。
//   開戦の支度の中で、共通の名のある武将の置き場（placeFamous）より先に作る（同じ将を二か所に置かない）
export const FRONT_LORDS = [
  { name: '佐久間信盛', z: -400, fac: 'oda', flag: 'sakuma' },
  { name: '滝川一益', z: -322, fac: 'oda', flag: 'takigawa' },
  { name: '羽柴秀吉', z: -246, fac: 'oda', flag: 'toyotomi', uma: 'fukube' },
  { name: '丹羽長秀', z: -168, fac: 'oda', flag: 'sujikai' },
  { name: '柴田勝家', z: -98, fac: 'oda', flag: 'oda', uma: 'shide' },
  { name: '榊原康政', z: 232, fac: 'tokugawa', flag: 'tokugawa' },
  { name: '徳川家康', z: 298, fac: 'tokugawa', flag: 'tokugawa', uma: 'ogi' },
  { name: '本多忠勝', z: 430, fac: 'tokugawa', flag: 'honda' },
];
export const FRONT_X = -10;
export const FRONT_REAL = FRONT_LORDS.length * 3;
export function frontLords(...a) { return drainSteps(frontLordsK(...a)); }
export function* frontLordsK(rt, ctx) {
  const F = rt.flags, { allyGroup, umajirushi } = ctx;
  F.frontLords = [];
  for (const L of FRONT_LORDS) {
    yield 1; if (rt.army.units.some((u) => u.alive && u.name === L.name)) continue;
    const g = allyGroup(rt, { faction: L.fac, name: L.name + 'の旗本', fixed: true, fullStrength: true, noGuard: true, noRetinue: true, anchor: { x: FRONT_X, z: L.z }, facing: Math.PI / 2, width: 6, aggro: 4, seekRange: 5, formation: 'line', order: 'hold' },
      [{ type: 'busho', n: 1, o: { name: L.name, invuln: true, horse: true, flag: L.flag } }, { type: 'samurai', n: 2, o: { flag: L.flag } }]);
    g.noRetinue = true; g.stay = true; g.noRout = true; g._idleOk = true; g.historicalOrders = true;
    for (const u of g.units.slice(3)) { if (u.name) continue; try { rt.army.despawn(u); } catch (e) { u.gone = true; } }
    if (L.uma && umajirushi) { yield 1; try { yield 1; const m = umajirushi(rt.world, FRONT_X - 3, L.z - 2.5, Math.PI / 2, L.uma); rt.scene.add(m); } catch (e) { /* 馬印が無くても進む */ } }
    F.frontLords.push(g);
  }
}
