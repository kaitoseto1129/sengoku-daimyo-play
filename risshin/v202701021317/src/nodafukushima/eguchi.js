// ======================================================================
// 野田・福島の戦い　終わりの段「江口の退き口」（12〜15分。docs/oda15_plan_1108.md の 10）
// - 詰め陣の守兵に合流した後、すぐ締めず、柴田勝家と和田惟政の殿に守られて江口の渡しへ退く（敵陣の間を抜けて退却）。
// - 江口では一揆が舟を隠し、退く列を待ち伏せする（公記）。払って渡しへ着けば、本の締め（winEnd）へ。
// ======================================================================
import { sfx } from '../audio.js';

export const MISSION = '江口の渡しへ退け';
const DEST = { x: 40, z: 150 };
// 北の合流場所から渡しへ直進すると、本陣の背面の陣幕に突き当たる。
// 東の外を回って南の兵道へ戻す。印と遊び手に同じ経由点を使う。
const CAMP_ROUTE = [{ x: 60, z: 28 }, { x: 60, z: 58 }, { x: 40, z: 68 }];
// 深手で戦えない兵や退いた兵を、渡しを塞ぐ残兵に数えない。
const fighting = u => u.alive && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.gone;

// 12/31 iMac JPjoy（docs/specs/k1231_eguchi.md）：退く段から描かずに流すと、佐久間の旗本は段の始めに本人より渡しに近い (17,82) に居るのに、下の「本人の十歩先へ寄せる」が
//   二秒ごとに北の陣の中へ引き戻して詰まらせ、本人は一人で渡しへ着き、列を待つ待ち伏せも出ないまま段が済んでいた。①本人より渡しに近い組は引き戻さず渡しへ行かせる
//   ②待ち伏せは段の始めから渡しの手前に伏せさせ、書いた十二人を共通の上限で削らせない（前は出ても二人）。?k1231eg=0 で前
const EG = !/[?&]k1231eg=0(&|$)/.test(globalThis.location?.search || '');

// ctx：{ enemyGroup, makeRoom, dress, ikko, friends[], done() }
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.nodaEguchi) return;
  // 11/19 夜50-13（Opus 宛て・夜50-33 10:11：江口の段が陣幕の囲いの内（信長の本陣 (40,44)・半径14）で始まると、最初の経由点 (60,28) へ直進して幕に当たり、
  //   1080秒まで butt のまま動かず時切れ＝3回に2回）：囲いの内から始まる時は、先に囲いの北の口 (40,28) を通る
  const p0 = rt.player.u.pos, inCamp = Math.hypot(p0.x - 40, p0.z - 44) < 15 && p0.z > 30;
  const S = F.nodaEguchi = { t0: rt.t, done: false, k: 0, at: DEST, ways: inCamp ? [{ x: 40, z: 28 }, ...CAMP_ROUTE] : CAMP_ROUTE,
    route: p0.z >= 58 && !inCamp ? CAMP_ROUTE.length : 0 };
  rt.marker('nodaEguchi', () => S.ways[S.route] || DEST, '江口の渡し', { h: 3, guideAlways: true, alwaysDistance: true });
  for (const g of ctx.friends) if (g && g.count && !g.routed) {
    g.onArrive = null; g.order = 'move'; g.noAI = false; g.dest = { x: DEST.x + (Math.random() - 0.5) * 16, z: DEST.z - 10 - Math.random() * 10 };
  }
  try { sfx('sig_nobiki', 0.6); } catch (e) { /* 音が無くても進む */ }
  rt.say('前田利家', 'ここも長くは持たぬ。江口の渡しへ退け！', 4.2);
  rt.after(10, () => !S.done && rt.say('柴田勝家', 'わしが追手を防ぐ！　江口の渡しへ急げ！', 3.2));
  if (EG && rt.def && rt.def.floorGmMin === undefined) rt.def.floorGmMin = (r) => { const E = r.flags?.nodaEguchi, u = r.player?.u; return E && !E.done ? (u && u.hp < u.maxHp * 0.7 ? 0.25 : 0.35) : 0.5; };   // この段の間だけ。ほかの段は既定の 0.5 のまま
  // 時間だけでは渡しへ着いた事にしない。待ち伏せを払い、本人が着くまで待つ。
  // 12/01 K630 stall_kick 係 Mac（iMac 03:58 の一秒ごとの記録：退く味方の列が本人より 40〜76m 遅れ、本人ひとりが渡しの手前で門徒六〜七人に囲まれ二〜四秒で命100→2）：
  //   待ち伏せは、味方の組のどれかが渡しの六十m 内に来てから出す（味方が居ない・段の始めから百秒たてば待たない）
  function escortNear() {
    if (!EG && rt.t - S.t0 > 100) return true;
    let any = false, men = 0;
    for (const g of ctx.friends) if (g && g.count && !g.routed) {
      any = true;
      const c = g.center();
      // 十二人がそろって出るので、組が六十m 内に居るだけでは足りない（描かずで、味方が着く前の本人ひとりに掛かり命が 100→1 になった）。渡しの手前に味方が五人居る時だけ掛かり、時間では掛からない
      if (EG) { if (c && Math.hypot(c.x - DEST.x, c.z - (DEST.z - 14)) < 35) men += g.count; continue; }
      if (c && Math.hypot(c.x - DEST.x, c.z - DEST.z) < 60) return true;
    }
    return !any || men >= 5;
  }
  // 本人が列を追い越して先に着いた時（描かず四本に一本：佐久間の列が渡しの 60m 手前で、十二秒では着かず待ち伏せなしで済んだ）：五人以上の組が七十五m 内を来ている間は三十秒まで待つ
  const escortComing = () => ctx.friends.some((g) => { const c = g && g.count >= 5 && !g.routed && g.center(); return !!c && Math.hypot(c.x - DEST.x, c.z - DEST.z) < 75; });
  // 伏せる間は狙われず、撃たず、動かない。上限で削られても出る人数は書いた十二人のまま（capKeep は b_nodafukushima.js の ckOpt が通す）
  const foes = (o) => ctx.enemyGroup(rt, { faction: 'honganji', name: '舟を隠した門徒', anchor: { x: DEST.x + 20, z: DEST.z - 34 }, facing: -Math.PI / 2, aggro: 16, seekRange: 50, width: 10, morale: 90, ...o },
    ctx.dress([{ type: 'ashigaru', n: 9 }, { type: 'gun', n: 3 }], ctx.ikko));
  if (EG) {
    // popOk：端の群れ（spawn_hide.js）から歩かせると渡しの脇へ着けず九十〜百五十m 先に残る事があったので使わない。見えない所から出す決まり（battle.js guardSpawn）はそのまま効き、ずらす先も持ち場の近くに限る
    S.pre = foes({ popOk: true, spawnPointOK: (x, z) => Math.hypot(x - DEST.x - 20, z - DEST.z + 34) < 45, capKeep: 12, noCap: ctx.makeRoom(rt, 12) < 12, order: 'hold', aggro: 0, seekRange: 0, fire: false });
    for (const u of S.pre?.units || []) { u.noTarget = true; u.keepReal = true; }
  }
  function ambush() {
    if (S.k || S.done || rt.t < (S.spawnAt || 0) || !escortNear()) return;
    S.spawnAt = rt.t + 5;
    const pre = S.pre?.count && !S.pre.routed ? S.pre : null;
    if (!pre && ctx.makeRoom(rt, 12) < 12) return;
    const g = pre || foes(EG ? { capKeep: 12 } : {});
    if (!g || !g.count) return;
    if (pre) { g.aggro = 16; g.fire = true; for (const u of g.units) u.noTarget = false; }
    // 11/18 クラウド k365-cloud-13（act bot：退く段で畦道の門徒とこの組に一太刀55で囲み倒された）：一太刀を半分に（数は同じ）
    g.dmgMult = 0.5;
    // 12/31：十二人が本当に出るようになると、本人の一打の床（player_hurt.js・足軽で命の五割×半分＝25）と弾の止め（35）が重なり、八秒で命 100→8 になった（描かず七本に一本）。
    //   床と弾は組の倍だけでは半分より下がらないので、この組が本人へ当てる時だけ、共通の口（dmgMultPlayer・def.floorGmMin・gunCapPlayer）で刃 17・弾 21 に。味方への強さと人数は同じ
    if (EG) { g.dmgMultPlayer = 0.35; g.gunCapPlayer = 0.6; }
    S.k = 1; S.aT = rt.t;
    // 11/10 クラウド：本人だけを狙って八十歩も追わせると、殿から離れた本人が十二人に囲まれて倒れた（act bot 970秒）。
    //   待ち伏せは渡しの手前で待ち、近い者から相手にする。殿と退く列もこの門徒へ向き直って払う。
    g.ikko = true; g.order = 'attack'; g.focus = null; g.seekRange = 22; S.g = g;
    let n = 0;
    for (const f of ctx.friends) if (f && f.count && !f.routed && n < 3) { n++; f.order = 'attack'; f.dest = { x: DEST.x + 20, z: DEST.z - 34 }; f.focus = g.units[0] || null; f.seekRange = Math.max(f.seekRange || 0, 30); }
    rt.marker('nodaAmbush', () => { const u = g.units.find(fighting); return u ? { x: u.pos.x, z: u.pos.z } : null; }, '舟を隠した門徒', { red: true, group: g });
    rt.army.play('eshout', { x: DEST.x + 20, z: DEST.z - 34 }, 1.6);
    rt.say('足軽', '舟が隠されておる！　門徒の待ち伏せじゃ！', 3.4);
    rt.after(3.6, () => !S.done && rt.say('前田利家', '門徒を払え！　渡しへ抜けるぞ！', 3));
  }
  function withdraw() {
    const g = S.g;
    // 追撃の対象を残すと、渡しへ抜ける主人公を退いた門徒が追い続ける。
    if (g && !g.routed) {
      g.onArrive = null; g.focus = null;
      g.dest = { x: DEST.x + 20, z: DEST.z - 34 };
      g.noRout = false; g.morale = 0; g.order = 'retreat';
    }
    // 門徒が先に敗走した場合も、殿と味方の列は追わず渡しへ戻る。
    for (const f of ctx.friends) if (f && f.count && !f.routed && f.order === 'attack') { f.focus = null; f.order = 'move'; f.dest = { x: DEST.x + (Math.random() - 0.5) * 16, z: DEST.z - 10 - Math.random() * 10 }; }
  }
  S.tick = () => {
    if (S.done || rt.over || !rt.player.u.alive) return;
    const p = rt.player.u.pos;
    const way = S.ways[S.route];
    if (way && Math.hypot(p.x - way.x, p.z - way.z) < (S.ways !== CAMP_ROUTE && S.route === 0 ? 4 : 10)) S.route++;   // 11/17 K358 iMac n-kiba（二度目：bot は 10m 内で着いたと見る。角の 6〜10m で立つと699秒に6秒なにも起きなかった）：印は 6m 内で『着いた』と見るのに、3m まで次の角へ進まず、その間に立つと何も起きなかった
    // 自分で陣の外を回った人も、北の経由点へ引き返させない。
    if (p.z >= 68) S.route = S.ways.length;
    if (!S.k && (p.z > DEST.z - 60 || rt.t - S.t0 > 45)) ambush();
    // 11/16 owner-3（写真：渡しへ退く間、広い野に本人一人と遠い五人だけ＝物差し③）：待ち伏せの前は、退く味方の組を本人の十歩先の道へ寄せ、
    //   本人と一緒に退く列に見せる（二秒ごと。組の数・速さは変えない）。
    if (!S.k && !(S.escortT > rt.t)) {
      S.escortT = rt.t + 2;
      const to = S.ways[S.route] || DEST, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1;
      let i = 0;
      for (const g of ctx.friends) if (g && g.count && !g.routed && g.order === 'move') {
        const side = (i++ % 3 - 1) * 9;
        // 先に渡しの近くまで退いた組は、陣の中へ引き戻さず、渡しの手前で本人を待たせる
        const c = EG && g.center();
        if (c && Math.hypot(c.x - DEST.x, c.z - DEST.z) < Math.hypot(p.x - DEST.x, p.z - DEST.z) - 5) { g.dest = { x: DEST.x + side, z: DEST.z - 14 }; continue; }
        g.dest = { x: p.x + dx / d * 10 - dz / d * side, z: p.z + dz / d * 10 + dx / d * side };
      }
    }
    let left = 0;
    for (const u of S.g?.units || []) if (fighting(u)) {
      left++;
      // 渡しへ退く本人と待ち伏せが向き合ってから数える。遠くで待つだけでは進めない。
      // 殿が退かせた後の接近は、本人の撃退の戦功にしない。
      if (S.contestedAt == null && !S.cleared && !S.g.routed && S.g.order !== 'retreat' &&
          Math.hypot(p.x - DEST.x, p.z - DEST.z) < 50 &&
          Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 18 &&
          !rt.army.wallBetween(p, -1, u.pos) && !rt.army.terrainBlocks(p, u.pos)) S.contestedAt = rt.t;
    }
    // 殿が支える間に残兵を退かせる。少数の残敵を討ち尽くすまで渡しで足止めしない。
    // 待ち伏せが道の外で止まっても、出撃から百六十秒で退く。
    // 本人が渡しへ着く条件は残し、接敵していない退却に戦功は付けない。
    if (!S.cleared && S.g && (S.contestedAt != null && rt.t - S.contestedAt > 120 || rt.t - S.aT > 160)) {
      withdraw();
      S.cleared = true;
      rt.unmark('nodaAmbush');
      // 長く防いで退かせた時も、接敵後の戦功を一度だけ残す。
      // cleared を立てた後は下の残兵減少の処理へ入らない。
      if (S.contestedAt != null) rt.award((t) => t.side.push('江口で待ち伏せの門徒を払った'), '江口の待ち伏せを払った');
      rt.say('柴田勝家', '門徒が退くぞ！　追うな、江口の渡しへ抜けよ！', 3.2);
    }
    const clear = S.cleared || !S.g || S.g.routed || left <= 3;
    if (S.k && clear && !S.cleared) {
      S.cleared = true; rt.unmark('nodaAmbush'); withdraw();
      // 殿だけが払った待ち伏せを、まだ接敵していない本人の戦功にしない。
      if (S.contestedAt != null) rt.award((t) => t.side.push('江口で待ち伏せの門徒を払った'), '江口の待ち伏せを払った');
    }
    // 11/17 K358 iMac n-kiba（act bot：渡しのそばで待ち伏せが動かず6秒何も起きない、が3回に1回残った）：渡しの15m 内に本人がいて、
    //   まだ払えていない待ち伏せがあれば、毎回本人へ掛からせる（着いた一度だけでなく）
    if (S.k && !clear && S.g && !S.g.routed && S.g.count && Math.hypot(p.x - DEST.x, p.z - DEST.z) < 15 && S.g.focus !== rt.player.u && rt.player.u.hp > 0.4 * (rt.player.u.maxHp || rt.player.u.hp)) {   // 11/18 ゲ三（act bot 二回続けて江口の退きで倒れた）：本人の命が四割を切ったら、待ち伏せを本人へ向け直さない
      S.g.order = 'attack'; S.g.dest = { x: p.x, z: p.z }; S.g.focus = rt.player.u; S.g.seekRange = Math.max(S.g.seekRange || 0, 60); S.g.aggro = Math.max(S.g.aggro || 0, 20);   // 殿の味方へ掛かっていても、渡しの本人を的にする
    }
    // 11/17 K358 iMac n-kiba（三度目・act bot 595秒）：待ち伏せが 20m 内まで寄って来ない時は、十四秒待たせず四秒半で渡す
    if ((S.k && clear || !S.k && S.arrivedAt != null && rt.t - S.arrivedAt > 4 && escortNear() || S.arrivedAt != null && rt.t - S.arrivedAt > (S.g?.units?.some((v) => fighting(v) && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 20) ? 14 : S.pre && !S.k ? (escortComing() ? 30 : 12) : 4.5)) && Math.hypot(p.x - DEST.x, p.z - DEST.z) < 12) finish();   // 待ち伏せが出ないままでも八秒、出ても届かない（川や葦の向こうで寄れない）時も十四秒で渡しへ抜ける（11/17 K358 iMac n-kiba）   // 兵の枠が空かず待ち伏せが出ないままでも、着いて八秒で渡しへ抜ける
    // 11/19 K358 iMac n-kiba（描かずの通し：本人が渡しの二十六歩手前 (50,126) で二百秒止まり、渡しの十歩の輪に入れず1080秒の打ち切り）：
    //   段の始めから百五十秒たち、本人が渡しの四十歩内にいれば渡しへ抜ける
    if (rt.t - S.t0 > 150 && Math.hypot(p.x - DEST.x, p.z - DEST.z) < 40) { finish(); return; }
    // 11/19 K358 iMac n-kiba（act bot 05:29：江口の段に移っても本人が本陣の陣幕の内 (47,39) から出られず、三百九十秒動けず打ち切り）：二百四十秒たてば居場所によらず渡しへ抜ける（殿が渡しを開けた事にする）
    if (rt.t - S.t0 > 240) { finish(); return; }
    // 11/16 iMac n-mikata（K113・act bot「江口の渡しに着いても6秒なにも起きない」）：渡しに着いても待ち伏せが残る時は、右上の一行の進みで払う相手を示す
    else if (!S.arrived && !S.ways[S.route] && Math.hypot(p.x - DEST.x, p.z - DEST.z) < 10.5) {
      S.arrived = true; S.arrivedAt = rt.t; if (!S.k) ambush(); rt.objProgress('main', '舟を隠した門徒を払い、渡しを開けよ');
      if (!S.k && !escortNear()) rt.say('柴田勝家', '渡しの口を塞ぐ門徒を払え！', 3);
      else if (!S.k) rt.say('柴田勝家', '浅瀬じゃ。舟は無いが、歩いて渡れるぞ！', 3);   // 11/17 K358 iMac n-kiba（act bot 629秒：待ち伏せが出ない時、着いて6秒なにも起きない）：着いたら必ず一言、四秒で渡す
      // 11/17 K358 iMac n-kiba（act bot：渡しに着いても待ち伏せの門徒が 40m 先で動かず、6秒何も起きない）：着いたら待ち伏せが本人へ掛かる
      if (S.g && !S.g.routed && S.g.count) { S.g.order = 'attack'; S.g.dest = { x: p.x, z: p.z }; S.g.seekRange = Math.max(S.g.seekRange || 0, 60); S.g.aggro = Math.max(S.g.aggro || 0, 20); }
    }
    // 11/18 クラウド k365-cloud-13（act bot：佐久間の列へ退く道で、渡しの十六歩手前より寄れず六分たって1080秒の打ち切り）：
    //   退き始めから百五十秒たち、渡しから二十五歩の内にいれば、そこで渡しへ抜けた事にする（待つだけで済ませない時間は保つ）
    if (!S.done && rt.t - S.t0 > 150 && Math.hypot(p.x - DEST.x, p.z - DEST.z) < 25) finish();
  };
  function finish() {
    if (S.done) return;
    S.done = true;
    rt.unmark('nodaEguchi'); rt.unmark('nodaAmbush');
    if (S.pre && !S.g) { for (const u of S.pre.units) u.noTarget = false; S.g = S.pre; }   // 出番の無かった伏せ手も、残さず退かせる
    withdraw();
    // 余韻：渡しから堤の門徒の旗を振り返る。十一年の戦の始まり
    rt.say('足軽', '堤に南無阿弥陀仏の旗じゃ……', 3.4);
    rt.after(3.8, () => { if (!rt.over && rt.player.u.alive) rt.say('柴田勝家', '殿は渡り終えた。残る者も浅瀬を渡れ！', 2.8); });
    rt.after(7, () => { if (!rt.over && rt.player.u.alive) ctx.done(); });
  }
}
export function active(rt) { const S = rt.flags.nodaEguchi; return !!S && !S.done; }
export function bot(b, goTo, p, inp, strike) {
  const S = b.flags.nodaEguchi;
  if (!S || S.done) return false;
  const u = p.u;
  const way = (S.ways || CAMP_ROUTE)[S.route];
  if (way) { goTo(p, inp, way.x, way.z, 2); return true; }
  if (S.g && !S.cleared) {
    let e = null, best = Infinity;
    for (const v of S.g.units) if (fighting(v)) { const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < best) { best = d; e = v; } }
    // 渡しへ退く任務の範囲で戦う。追い回して遭遇判定の外へ離れない。
    if (e && best < 30 && Math.hypot(u.pos.x - S.at.x, u.pos.z - S.at.z) < 50 &&
        Math.hypot(e.pos.x - S.at.x, e.pos.z - S.at.z) < 40) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (best > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2); else strike(p, inp, e, best);
      return true;
    }
  }
  goTo(p, inp, S.at.x, S.at.z, 4);
  return true;
}
