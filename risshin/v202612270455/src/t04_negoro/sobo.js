// 根来寺 ③ 6〜9分「僧坊の路地」：大門の内は子院の坊舎と塀と石段が入り組む。根来の鉄砲衆は持ち場を次々に替えて撃ち、
// 路地から行人方が斬って出る。近い斬り合いへ。鉄砲衆を追って討つ（段の長さは出来事で決める。体力では伸ばさない）。
import { enemyGroup } from '../bhelp.js';
import { breath } from '../toyo15/kit.js';
import { SOLIDS } from '../props.js';
import { seenSpot } from '../spawn_sight.js';
const NG_R0 = /[?&]k1212ngr=0(&|$)/.test(globalThis.location?.search || '');

// 点が建物・塀の当たり（props.js の SOLIDS）の中か
function inSolid(x, z) {
  for (const o of SOLIDS) {
    if (x < o.x0 - 0.3 || x > o.x1 + 0.3 || z < o.z0 - 0.3 || z > o.z1 + 0.3) continue;
    if (o.k === 'c') { if (Math.hypot(x - o.x, z - o.z) < o.r) return true; continue; }
    if (o.k === 'r') { const fx = x - o.x, fz = z - o.z, a = fx * o.c - fz * o.s, b = fx * o.s + fz * o.c; if (Math.abs(a) < o.hw && Math.abs(b) < o.hd) return true; continue; }
    if (o.k === 's') { const vx = o.bx - o.ax, vz = o.bz - o.az, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - o.ax) * vx + (z - o.az) * vz) / L)); if (Math.hypot(x - o.ax - vx * t, z - o.az - vz * t) < o.r + 0.3) return true; }
  }
  return false;
}

// 備の生きている兵の真ん中
function mid(g) {
  let x = 0, z = 0, n = 0;
  for (const q of g.units || []) if (q.alive && !q.gone) { x += q.pos.x; z += q.pos.z; n++; }
  return n ? { x: x / n, z: z / n } : null;
}

// 12/12 19:20 UTC クラウド根来の持ち主（K780：act bot 1859 の二戦目で段4 が五十六秒・本人の討0 で済んだ＝路地の組を味方が先に討ち切った）。?k1212ngl=0 で前
const NG_L0 = /[?&]k1212ngl=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 14時 UTC クラウド根来の持ち主（K780：act bot 1335 の一戦目で段4 が百一秒・本人の討0 で済んだ＝路地の奥から斬って出た組が居る間も、
//   ピンは残りの撃ち手（塀の向こう＝合流場所へ置き換え）を指し、本人がその組に寄らないまま六十秒の待ちが切れた）：
//   本人へ斬って出た組が残る間は、その組の一番近い者をピンで指す（数と強さは同じ）。?k1219ngl4=0 で前
const NG_L40 = /[?&]k1219ngl4=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 16:50 UTC クラウド根来の持ち主（K780：act bot --mobile 1634 POSLOG の2戦とも段4 が百二十六〜二百十七秒・本人の討0 のまま、ピンが (210,-121) から
//   本人へ滑って来た＝路地の鉄砲衆・行人方が共通の spawn_hide に境内の外の端の群れ（本人から百五十〜二百m）へ移され、そこから歩いて来た。本人はピンを追って
//   路地を離れ (130,-66) まで出た）：段2 の戸口（k1219ngdoor2）・段3 の丸太と同じく、路地の組は路地に組み端へ移さない（popOk・k712here）。
//   行人方の出口がカメラに見えていれば、見えない別の路地の口に組む（数と強さは同じ）。?k1219ngl4b=0 で前
const NG_L4B = !/[?&]k1219ngl4b=0(&|$)/.test(globalThis.location?.search || '');
const POP = NG_L4B ? { popOk: true, k712here: true } : {};
const pop = (g) => { if (NG_L4B) g.popOk = true; return g; };
// 12/19 23時 UTC クラウド根来の持ち主（K780：act bot 描かず --mobile 2307 POSLOG の二戦目、段4 の守りが崩れた後（敵0・本人の討ち4）、本人は合流場所の三十一m
//   (38,13) で二十秒あまり速さ0 のまま、輪（十八歩）が三十六歩へ広がる六十秒を待った＝斬る相手の無い待ち）：守りが崩れて十二秒で輪を三十六歩に広げる。?k1219ngw=0 で前
const NG_W12 = !/[?&]k1219ngw=0(&|$)/.test(globalThis.location?.search || '');
export function soboStep(NG) {
  const { P, dirL, ROT, NEGORO, SOHEI, dress, flee, alive, heads, nearestFighter, nearestLeft } = NG;
  // 鉄砲衆の持ち場（子院の縁・塀の角・石段の上）。二十秒ほどで次の持ち場へ移る
  const SPOTS = [[-20, 12], [22, 16], [-30, 26], [28, 30], [-8, 30], [12, 26]].map(([x, z]) => P(x, z));
  const AT = P(0, 22);
  // 12/05 05時 クラウド根来の持ち主（act bot 3戦 475〜576秒で七分を越え、路地の段が55〜117秒）：二の波・三の波を十〜二十秒早める（数と強さは変えない）
  const WAVES = [[12, [-34, 22]], [45, [34, 24]], [80, [-14, 34]]];
  const guns = (rt, name, at) => pop(enemyGroup(rt, { faction: 'saika', fixed: true, name, anchor: at, facing: Math.PI + ROT, order: 'hold', seekRange: 26, aggro: 8, width: 4, morale: 90, fleeDir: dirL(0, 1), dmgMult: 0.25, ...POP },
    dress([{ type: 'gun', n: 3 }], NEGORO)));
  // 路地の口：見えていれば、見えない別の口（近い順）に組む
  const mouth = (rt, q) => {
    if (!NG_L4B || !seenSpot(rt, q.x, q.z, 3)) return q;
    const alt = WAVES.map(([, [x, z]]) => P(x, z)).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z)).find((c) => !seenSpot(rt, c.x, c.z, 3));
    return alt || q;
  };
  const blades = (rt, name, at) => pop(enemyGroup(rt, { faction: 'saika', fixed: true, name, anchor: mouth(rt, at), facing: Math.PI + ROT, order: 'attack', seekRange: 40, aggro: 14, width: 5, morale: 85, fleeDir: dirL(0, 1), dmgMult: 0.3, ...POP },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }, { type: 'ashigaru', n: 3, o: SOHEI }], NEGORO)));   // 行人方は裹頭の僧兵を混ぜる（関所1）
  return {
    kind: 'sobo', max: Infinity, idleAdvance: false,
    start(rt, C) {
      const F = rt.flags;
      C.at = P(0, 18); C.goal = P(0, 18); C.groups = []; C.gunG = []; C.hop = 22; C.wave = 0;
      C.k0 = rt.stats?.kills || 0;
      // 門の楼・塀・子院の石垣の撃ち手は退き、路地の鉄砲衆（持ち場を替える）に替わる（撃つ者が多すぎて路地で討たれた）
      for (const k of ['deck', 'wall', 'kei']) flee(F.posts[k]);
      for (const g of [F.innerG]) if (alive(g)) { g.stay = false; g.order = 'attack'; g.seekRange = 30; g.dmgMult = Math.min(g.dmgMult || 1, 0.3); C.groups.push(g); }
      // 鉄砲衆は初めは二組。三組目は奥から遅れて来る（一度に十挺が撃たない）
      for (let i = 0; i < 2; i++) { const g = guns(rt, '持ち場を替える鉄砲衆', SPOTS[i * 2 + 2]); g._spot = i * 2 + 2; C.gunG.push(g); C.groups.push(g); }
      F.friends().forEach((g, i) => { g.order = 'attack'; g.seekRange = 22; g.anchor = P(i % 2 ? 8 : -8, 14); });
      // 11/18 クラウド（cloud-41 の照らし 200秒 △「坊舎の路地で本人ひとり、幟の林は遠く」）：大門の後詰が門の外に残っていた。
      //   路地の段の始めに門をくぐらせ、合流場所の手前左（門の内の際）に厚い塊と幟の林のまま据える（狙われず討たれないまま）
      const gz = F.gozumeG;
      if (gz && gz.count) {
        gz.noAI = false; gz.stay = false; gz.order = 'move'; gz.anchor = P(-6, 8); gz.speed = 3;
        C.gzC = mid(gz);
      }
      rt.obj('dp', NG.GOALS[3], 'main');
      // 行き先のピンを段の間ずっと立てる（関所3：路地で印が無いまま二十秒途切れた）。斬る撃ち手か合流場所を追う
      rt.marker('dp', () => C.goal, '路地', { h: 3 });
      breath(rt, 0.35);   // 段の替わり目に息を整える
      rt.say('組頭', '坊舎の塀の陰から撃ってくる！　撃った所へすぐ寄れ、次の所へ移る前に斬れ！', 4);
      rt.after(6, () => rt.say('羽柴秀次', '路地は狭い。槍を短く持て。塀の角に気を付けい', 3.5));
    },
    tick(rt, C, m, ctx, el, dt) {
      const F = rt.flags;
      const u = rt.player.u, at = AT;
      // 後詰の幟を塊の歩いた分だけ付いて動かす（門の外に幟だけ残さない）
      if (C.gzC && F.gozumeG && F.gozumeG._nobs) {
        const c = mid(F.gozumeG);
        if (c) {
          const dx = c.x - C.gzC.x, dz = c.z - C.gzC.z;
          if (dx * dx + dz * dz > 0.25) {
            for (const nb of F.gozumeG._nobs) { nb.position.x += dx; nb.position.z += dz; nb.position.y = rt.world.heightAt(nb.position.x, nb.position.z); }
            C.gzC = c;
          }
        }
      }
      const present = u.alive && !u.downed && !u.dying && !u.fleeing && !rt.retryOpen
        && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 36;
      C.pressT = (C.pressT || 0) + (present ? dt : 0);
      // 斬って出た後も建物の裏に残る者は、路地を攻めた本人の前から退く。
      // 後方で待つだけでは進めず、増援三組と斬り合う時間を残す。
      // 三組を迎えた後も残兵が壁の裏で止まる場合は、攻めた時間を確保してから退かせる。
      if (!C.withdraw && el > 180 && C.wave === 3 && C.pressT >= 30 && present) {
        C.withdraw = true;
        const retreating = C.groups.some(alive);
        for (const g of C.groups) flee(g);
        if (retreating) rt.say('組頭', '路地の守りが退くぞ！　参道へ集まれ！', 3);
      }
      // 12/12 21:30 UTC クラウド根来の持ち主（act bot --mobile 2107-2 303秒 倒れ・任務失敗：段4 で本人が行人方二組と斬り合って命50 を切った後、
      //   (L-23,18) で持ち場の鉄砲衆に横と背から十三〜三十m で撃たれ続け、二十秒で命50→0）：本人の命が三割半を切ったら、
      //   鉄砲衆はその場で撃つのを止めて次の持ち場へ移る（撃っては移る＝この段の作りのまま）。命が半ばへ戻るか、移り終えて八秒で撃ち直す。
      //   数・弾の重さ・行人方の刃は同じ。?k1212ngr=0 で前
      if (!NG_R0 && !C.charge && !C.withdraw) {
        const low = u.alive && u.hp < u.maxHp * 0.35;
        if (low && !C.lowHF) {
          C.lowHF = true; C.lowHFT = el + 8;
          for (const g of C.gunG) if (alive(g) && !g.routed && !g._ngLured && g.order !== 'flee' && g.order !== 'retreat') {
            g.holdFire = true;
            g._spot = (g._spot + 1 + (Math.random() * 2 | 0)) % SPOTS.length;
            const q = SPOTS[g._spot];
            g.order = 'move'; g.dest = { x: q.x, z: q.z };
            g.onArrive = (gg) => { gg.order = 'hold'; gg.dest = null; };
          }
          C.hop = Math.max(C.hop, el + 20);
          rt.say('足軽', '鉄砲衆が次の持ち場へ移るぞ！　今のうちに息を継げ！', 2.5);
        } else if (C.lowHF && (u.hp >= u.maxHp * 0.5 || (el > C.lowHFT && !low))) {
          C.lowHF = false;
          for (const g of C.gunG) g.holdFire = false;
        }
      }
      // 鉄砲衆が持ち場を替える（撃っては移る）
      // 届かない縁に残る者は、退却より先に持ち場を捨てて斬りかかる。
      if (el > 120 && !C.withdraw) {
        const firstCharge = !C.charge;
        C.charge = true;
        let drewSidearm = false;
        for (const g of C.groups) if (alive(g) && !g.routed && g.order !== 'flee' && g.order !== 'retreat') {
          if (firstCharge) {
            g.fixed = false; g.stay = false; g.order = 'attack'; g.dest = null; g.onArrive = null; g.aggro = 40; g.seekRange = 60;
          }
          for (const q of g.units) {
            q.perch = null;
            // 攻撃の下知だけでは鉄砲の間合いで止まる。知らせどおり筒を置いて斬り合う。
            if (q.alive && !q.fleeing && !q.downed && !q.dying && !q.woundOut && !q.rearWound && q.type === 'gun' && !q.sidearm) {
              rt.army.drawSidearm(q);
              q.target = null;
              drewSidearm = !!q.sidearm || drewSidearm;
            }
          }
        }
        // 切替時に倒れていた撃ち手も、復帰したら刀で寄せる。退いた隊は呼び戻さない。
        if (drewSidearm && !C.chargeSaid) {
          C.chargeSaid = true;
          rt.say('組頭', '鉄砲衆が筒を捨てて斬って出たぞ！　ここで討ち取れ！', 3);
        }
      }
      if (el > C.hop && !C.charge) {
        C.hop = el + 20 + Math.random() * 6;
        let moving = false;
        for (const g of C.gunG) if (alive(g) && !g.routed && !g._ngLured && g.order !== 'flee' && g.order !== 'retreat') {
          // 12/05 16時 同（POSLOG：一人だけ残った撃ち手が塀の陰の持ち場を移り続け、印は塀越しで付かず、本人の二十m 内を九十秒うろついた）：
          //   一人になった組は持ち場を替えず、筒を置いて本人へ斬って出る（数・強さは同じ）
          if (heads([g]) <= 1) {
            g._ngLured = true; g.fixed = false; g.stay = false; g.order = 'attack'; g.dest = null; g.onArrive = null; g.aggro = 40; g.seekRange = 60;
            for (const q of g.units) if (q.alive && !q.fleeing && !q.downed && !q.dying && !q.woundOut && !q.rearWound) { q.perch = null; if (q.type === 'gun' && !q.sidearm) rt.army.drawSidearm(q); q.target = u; q.aiT = 0; }
            continue;
          }
          g._spot = (g._spot + 1 + (Math.random() * 2 | 0)) % SPOTS.length;
          const q = SPOTS[g._spot];
          // 持ち場へ歩いて移る。要を先に移すと、到着扱いになって隊が走って追うだけになる。
          g.order = 'move'; g.dest = { x: q.x, z: q.z };
          g.onArrive = (gg) => { gg.order = 'hold'; gg.dest = null; };
          moving = true;
        }
        if (moving && el < 120) rt.say('足軽', '鉄砲衆が次の持ち場へ移るぞ！', 2.5);
      }
      // 路地から行人方が斬って出る
      const W = WAVES;
      // 11/16 iMac act bot：路地の合流場所に着いて、斬る相手がいないまま六秒何も起きなかった（356秒）。着いて三秒、目の前に敵がいなければ次の行人方を早める
      const atRally = present && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 12 && !rt.army.nearestEnemy(u, 20, (o) => !o.fleeing);
      C.rallyT = atRally ? (C.rallyT ?? el) : null;
      // 11/19 08時 クラウド持ち主（描かずの数え _ng_guncount.mjs：段4 の二の波と三の波の間 四十五秒、路地の敵が十人ほど・本人の四十m 内の鉄砲0 が四十秒続いた）：
      //   路地の敵（行人方と鉄砲衆）が六人以下に減って四秒たてば、次の行人方を待たずに斬って出させる（数と強さは変えない・出る順を早めるだけ）
      const thin = C.wave > 0 && C.wave < W.length && heads(C.groups) <= 6;
      C.thinT = thin ? (C.thinT ?? el) : null;
      if (C.wave < W.length && (el > W[C.wave][0] || (C.rallyT != null && el - C.rallyT > 3) || (C.thinT != null && el - C.thinT > 4))) {
        C.rallyT = null; C.thinT = null;
        const [, [x, z]] = W[C.wave++];
        C.groups.push(blades(rt, '路地の行人方', P(x, z)));
        if (C.wave === 2) { rt.say('使番', '大伝法堂の裏にも根来の衆が集まっております！', 3.5); const g = guns(rt, '奥から来た鉄砲衆', SPOTS[5]); g._spot = 5; C.gunG.push(g); C.groups.push(g); }
      }
      // 11/18 夜50-38（act bot 312秒「印『路地』に着いても6秒なにも起きない」）：行人方の三組を出し切った後、残る撃ち手が子院の塀の向こうに居ると
      //   印は合流場所のまま、着いても敵が寄らなかった。着いて三秒、二十歩内に敵が居なければ、残る組を持ち場から路地へ斬って出させる
      // 12/05 16時 クラウド根来の持ち主（中学生 bot --mobile POSLOG 743秒の回：三組を出し切った後、本人が合流場所の二十m 手前 (4,1) で
      //   速さ0・二十歩内に起きた敵0 のまま九十秒、印は合流場所のまま段4 が二百秒に延びた＝合流場所の十二歩に入らず呼び出しが起きなかった）：
      //   合流場所の三十歩内で五秒、二十歩内に敵が居なければ、同じく残る組を本人へ斬って出させる（数・強さは同じ）
      // 合流場所の三十〜三十六歩でも、塀の陰の残兵を待つだけにならないよう呼び出す。
      // 塀越しの敵は近くにいても斬り合えない。陰の敵だけなら残る組を呼び出す。
      const idleNear = C.wave === W.length && !C.withdraw && present && !rt.army.nearestEnemy(u, 20,
        (o) => !o.fleeing && !o.noTarget && !rt.army.wallBetween(u.pos, u.team, o.pos, false));
      C.idleT = idleNear ? (C.idleT ?? el) : null;
      if (C.wave === W.length && !C.withdraw && (C.rallyT != null && el - C.rallyT > 3 || C.idleT != null && el - C.idleT > 5) && !(el < C.lureT)) {
        C.rallyT = null; C.idleT = null; C.lureT = el + 10;
        let n = 0;
        for (const g of C.groups) if (alive(g) && !g.routed && g.order !== 'flee' && g.order !== 'retreat') {
          // 斬って出た後は次の持ち場替えで呼び戻さない。
          g._ngLured = true; g.fixed = false; g.stay = false; g.order = 'attack'; g.dest = null; g.onArrive = null; g.aggro = 40; g.seekRange = 60;
          for (const q of g.units) {
            q.perch = null;
            if (q.alive && !q.fleeing && !q.downed && !q.dying && !q.woundOut && !q.rearWound) {
              // 鉄砲のままでは間合いの外で止まり、塀の陰から出てこない。
              if (q.type === 'gun' && !q.sidearm) rt.army.drawSidearm(q);
              q.target = u; q.aiT = 0; n++;
            }
          }
        }
        if (n) rt.say('組頭', n > 3 ? '塀の陰から根来の衆が回り込んでくるぞ！　構えよ！' : '残りが坊舎の陰から斬って出るぞ！', 3);
      }
      // 12/05 06時 クラウド根来の持ち主（act bot POSLOG 236〜263秒：行人方を出し切った後、路地の外れ（菩提川の向こう L z45〜51）へ
      //   さまよい出た一・二人の組にピンが付き、本人が路地を離れて追い、敵二人のまま二十五秒が過ぎた）：
      //   三組を出し切った後、組の真ん中が路地の合流場所から三十四m より遠ければ、その組は路地を捨てて退いた事にする（数・強さは同じ）
      if (C.wave === W.length && !C.withdraw && !(rt.t < C.strayAt)) {
        C.strayAt = rt.t + 1;
        for (const g of C.groups) if (g !== C.lastG && alive(g) && g.order !== 'flee' && g.order !== 'retreat') {
          const c = mid(g);
          if (c && Math.hypot(c.x - at.x, c.z - at.z) > 34) flee(g);
        }
      }
      // 路地の組は段の間、本人でない者からの傷を半分に（数と刃は変えない・段の終わりで外す）。
      //   守りが崩れても本人の討ちが三に届かなければ、近い路地の口から行人方一組（侍一・足軽四）が本人へ斬って出る（一度だけ・本人でない者からの傷は一割）
      const myK = (rt.stats?.kills || 0) - (C.k0 || 0);
      if (!NG_L0) for (const g of C.groups) if (!g._ngHalf) { g._ngHalf = true; for (const q of g.units) if (q.takeNonPlayer == null) q.takeNonPlayer = 0.5; }
      const gunsLeft = heads(C.gunG), foes = heads(C.groups);
      let cleared = C.wave === W.length && (C.withdraw || gunsLeft <= 2 && foes <= 6);
      // 深手で退いた者は討ちに数えない。組が尽きても討ちが三に届かなければ、もう一組だけ出す
      if (!NG_L0 && C.lastG && (C.lastN || 0) < 2 && myK < 3 && heads([C.lastG]) === 0) C.lastSent = false;
      if (!NG_L0 && cleared && myK < 3 && !C.lastSent && u.alive && !u.downed && !u.dying) {
        C.lastSent = true; C.lastT = el; C.lastN = (C.lastN || 0) + 1;
        let best = null, bd = Infinity;
        for (const [, [x, z]] of W) { const q = P(x, z), d = Math.hypot(q.x - u.pos.x, q.z - u.pos.z); if (d < bd) { bd = d; best = q; } }
        const g = pop(enemyGroup(rt, { faction: 'saika', fixed: false, name: '路地の行人方', anchor: mouth(rt, best), facing: Math.PI + ROT, order: 'attack', seekRange: 60, aggro: 20, width: 4, morale: 95, fleeDir: dirL(0, 1), dmgMult: 0.3, ...POP },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }, { type: 'ashigaru', n: 2, o: SOHEI }], NEGORO)));
        g.focus = u; g._ngHalf = true; for (const q of g.units) q.takeNonPlayer = 0.1;
        C.groups.push(g); C.lastG = g;
        rt.say('組頭', '路地の奥から、まだ行人方が斬って出るぞ！　殿、討ち取れ！', 3);
      }
      if (!NG_L0 && C.lastG && myK < 3 && heads([C.lastG]) > 0 && el - C.lastT < 60) cleared = false;
      const p = rt.player.u.pos;
      let target = null;
      if (!NG_L0 && !NG_L40 && C.lastG && myK < 3 && heads([C.lastG]) > 0 && el - C.lastT < 60) target = nearestFighter(C.lastG, p);
      if (!target) for (const g of C.gunG) {
        target = nearestFighter(g, p);
        if (target) break;
      }
      if (!target) for (const g of C.groups) {
        target = nearestFighter(g, p);
        if (target) break;
      }
      // 一時倒れた敵も残兵に数えるため、起きている敵がいない間はその位置を示す。
      if (!target && !cleared) target = nearestLeft(C.groups, p);
      // 守りが崩れたら、達成判定と同じ路地の合流場所を示す。残兵を追わせ続けない。
      // 隊の中心は後送中の者にも引かれる。斬れる撃ち手本人へ案内する。
      // 11/18 クラウド k365-cloud-07（司令塔：ピンを塀越しにしない）：撃ち手が子院の塀・坊舎の向こうにいる時は、ピンを撃ち手に付けず
      //   路地の合流場所に置く。人も bot も塀越しのピンへ真っ直ぐ向かい、境内の塀に張り付いて塀だけが写った（cloud-27 の200秒の照らし）。
      //   本人から撃ち手まで一歩半ごとに見て、塀・坊舎の当たり（SOLIDS）が挟まれば塀越しとみなす
      // 半秒ごとに見直す（毎コマ当たりを全部見ない）
      if (target !== C.seenTgt || !(rt.t < C.seenAt)) { C.seenTgt = target; C.seenAt = rt.t + 0.5; C.seen = target && (() => {
        const dx = target.pos.x - p.x, dz = target.pos.z - p.z, n = Math.ceil(Math.hypot(dx, dz) / 1.5);
        for (let k = 1; k < n; k++) if (inSolid(p.x + dx * k / n, p.z + dz * k / n)) return false;
        return true;
      })(); }
      const seen = C.seen;
      C.goal = C.at = cleared || !target || !seen ? at : target.pos;
      rt.objProgress('dp', '');
      // 本人が路地の合流場所へ戻ってから済ませる。
      // 三組の増援を出し切り、守りを崩して合流したら進む。済んだ後の四十秒待ちは置かない。
      // 11/18 クラウド k365-cloud-07（main と合わせた act bot）：路地の段で244秒から1080秒の時間切れまで進まなかった。
      //   守りが退いた後も合流場所の十八歩に入れない時があるので、退いてから六十秒で輪を三十六歩へ広げる。
      const wideT = cleared ? (C.wdT ??= el) : (C.wdT = null);
      const r = wideT != null && el - wideT > (NG_W12 ? 12 : 60) ? 36 : 18;
      return cleared && u.alive && !u.downed && !u.dying && !u.fleeing && !rt.retryOpen
        && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < r;
    },
    end(rt, C) { for (const g of C.groups) { flee(g); for (const q of g.units || []) q.takeNonPlayer = null; } rt.unmark('dp'); rt.objDone('dp'); rt.award((t) => t.side.push('僧坊の路地で鉄砲衆を追い詰めた'), '僧坊の鉄砲衆を討った'); },
  };
}
