// 豊臣編 5　紀州征伐／千石堀城（約15分。docs/toyo15_plan_1108.md の 5）
// 強烈な短い城攻め：十万の寄せ手の遠景 → 外の木柵で担ぎ手を守る → 虎口の門前の大損害 → 二の丸の火と煙 → 本丸と煙硝蔵の炎上。
// 爽快さより「一つの小城を落とすだけでこれだけ死ぬ」。段の中身は s1〜s5、舞台は scene.js、段の運びは toyo15/kit.js。
import { kishuFoeBorn } from '../t04b_ota/foeborn.js';   // 12/23 続きの段の寄せを出所に組む（?k1223kf=0 で前）
import { stageRun, fallB } from '../toyo15/kit.js';
import { P, build, senHeight, route, NEGORO } from './scene.js';
import { prewarmLooks } from '../bhelp.js';
import { prewarmRunner } from '../denrei.js';
import s1 from './s1_shingun.js';
import s2 from './s2_kisaku.js';
import s3 from './s3_koguchi.js';
import s4 from './s4_kaji.js';
import s5 from './s5_honmaru.js';
import s6 from './s6_kura.js';   // K652②：焼けた蔵の裏の段
import s7 from './s7_gozume.js';   // K652②：積善寺から駆け付けた後詰の段
import { depth } from './depth.js';
import { isTouch as TOUCH } from '../touch.js';
import { fujinRealN } from '../fujin_layout.js';
import { kishuMemTrim } from '../t04b_ota/memtrim.js';
import { MEM_BUDGET } from '../device_tier.js';
import { RANKS } from '../state.js';
import { SW, SW_HALF } from './wide.js';   // 12/09 K834 城の外の野だけ倍

const def = {
  // 11/19 係 army-08（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す＝筋書きの新手の空きは前と同じ。携帯は今まで
  realCap: TOUCH ? Math.min(250, MEM_BUDGET.real ?? 250) : 250 + fujinRealN('t04a_sengokubori'),   // 11/22 K564：記憶4GB 以下の携帯は予算（205・180）まで
  spawn: { x: P.spawn.x, z: P.spawn.z, heading: 0 },
  marchIn: { road: [[-70, -150], [-35, -159], [-5.8, -166.5]].map(SW.fp), facing: 0 },   // 11/20 K474：南の端の始めを西へ七十歩ずらし、縁に沿って歩いて入る（敵の陣は北）
  noWake: true, noTaishoRaid: true, noDespair: true, noFrontFill: true,
  // 11/18 17:35 クラウド 紀州の持ち主：太田城と同じく本陣の備も大将も持たず、使番の帰る所が本人の足元になり、
  //   使番の騎馬が置き直しで二十〜五十m 一息に飛んでいた（描かずの通し 168・238・411秒）。知らせは台詞で届くので騎馬の使番は出さない
  noCouriers: true,
  // 12/25 09:00 UTC クラウド 紀州の一時間の持ち主（04:06 の【未】「16分で13人・斬り合う相手が少ない」）：描かずの当て（prototype/tools/_sen_s67trace.mjs）で、
  //   続きの段の後の逆寄せ（K780）の「取って返す新手」が本人（本丸の門の内 (1,8)）の九十〜百十m 先の野（K830 の見えない所）に立ち、堀と塀の外で歩みのまま止まって
  //   百五十秒だれも本人へ届かず（討74→75）、十三分の END で締まっていた。太田と同じ共通の口で、波は本人と同じ高さ・塀を挟まない十八〜三十m の所
  //   （無ければ二の丸の内 (0,-24)＝後詰が駆け込んだ口）に組み（k780WavePlace・k780PlacePop）、二十四人までは上限で削らず（k780CapKeep）、
  //   本人の二十m より遠い波の兵は駆けて寄せる（k780RunFar）。波の数・刃・侍大将は同じ。?k1225sgwv=0 で前
  ...((typeof location !== 'undefined' && /[?&]k1225sgwv=0\b/.test(location.search || '')) ? {} : {
    k780CapKeep: 24, k780RunFar: 20, k780PlacePop: true,
    k780WavePlace(rt, p) {
      const height = (x, z) => rt.world.heightAt(x, z), y = p.y ?? height(p.x, p.z);
      const wall = rt.army.wallBetween?.bind(rt.army);
      const i0 = (rt.flags._sgWvI = ((rt.flags._sgWvI || 0) + 5) % 12);   // 波ごとに出る向きを変える
      // 城の内（本丸と二の丸の幅）に居る時は、波も城の内に組む（塀の外の野に立つと味方の寄せ手と斬り合い本人へ来ない・描かずの当ての二度目）
      const inCastle = (x, z) => Math.abs(x) < 22 && z > -32 && z < 46, me = inCastle(p.x, p.z);
      // 12/25 11:30 UTC クラウド紀州（act bot 1123：三波目は十八〜二十六m に空きが無く決め打ちの (0,-24) に組まれ、本人の五十五〜六十九m で寄らず）→ 三十二・三十八m の輪も見る。?k1225sgwv3=0 で前
      const RS = /[?&]k1225sgwv3=0\b/.test(globalThis.location?.search || '') ? [18, 22, 26] : [18, 22, 26, 32, 38];
      // 12/26 06:30 UTC クラウド 紀州の一時間の持ち主（03:45・04:35 の［未］終いの逆寄せで本人の討1〜2）：描かずの当て（_sen_s67trace の写し）で、
      //   ここが選ぶ城の内の点 (-16,17)・(-15,-1)・(9,24) はカメラから三十六m 内で映るため、湧く時の共通のずらし（battle.js guardSpawn・popOk を見ない）が
      //   カメラから外へ二十〜百三十m の点を高さも塀も見ずに選び、波を城の塀の外 (-44,44)・(-76,-3)・(64,54) に組んでいた（本人の五十m 外で寄せ手と斬り合う）。
      //   → 高遠と同じく、千石堀の『取って返す新手』だけ、ずらし先は本人が城の内なら城の内・本人との高さの差三m 内・塀を挟まない所に限る
      //   （無ければ選んだ出所のまま。数・強さは同じ・?k1226sgwv6=0 で前）
      const A = rt.army;
      if (!/[?&]k1226sgwv6=0\b/.test(globalThis.location?.search || '') && A?.spawnGuard && !A._sgGs) {
        const sg = A.spawnGuard; A._sgGs = true;
        A.spawnGuard = (g, list) => {
          if (g && g.name === '取って返す新手' && g.team !== rt.player?.u?.team && !g.spawnPointOK) g.spawnPointOK = (x, z) => {
            const P = rt.player?.u?.pos; if (!P) return true;
            if (inCastle(P.x, P.z) && !inCastle(x, z)) return false;
            const y0 = height(P.x, P.z), y1 = height(x, z);
            if (Math.abs(y1 - y0) >= 3) return false;
            return !A.wallBetween?.({ x: P.x, y: y0, z: P.z }, -1, { x, y: y1, z });
          };
          return sg(g, list);
        };
      }
      //   さらに、選ぶ点はカメラに映らない所（カメラの後ろ十二m より奥でカメラから三十八m 外・または七十m 外）を先に見る＝ずらされず、目の前に湧かない
      const cam = !/[?&]k1226sgwv6=0\b/.test(globalThis.location?.search || '') && rt.camera, e = cam?.matrixWorld?.elements;
      const unseen = (x, z) => { if (!e) return false; const c = cam.position, dx = x - c.x, dy = height(x, z) + 1 - c.y, dz = z - c.z, d = Math.hypot(dx, dz);
        return d >= 70 || (d >= 38 && -(dx * e[8] + dy * e[9] + dz * e[10]) < -12); };
      const tm = rt.player?.u?.team, allyNear = (x, z) => (rt.army.units || []).some((u) => u.alive && !u.fleeing && u.team === tm && !u.isPlayer && Math.abs(u.pos.x - x) < 10 && Math.abs(u.pos.z - z) < 10);
      let first = null;
      for (const r of RS) for (let k = 0; k < 12; k++) {
        const a = ((i0 + k) % 12) * Math.PI / 6, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if ((me && !inCastle(x, z)) || Math.abs(height(x, z) - y) >= 3) continue;
        if (wall && wall(p, 0, { x, z })) continue;
        //   映らない点でも、味方の兵の十m 内（二の丸の寄せ手の中）は選ばない（act bot 0624・描かずの当て：二の丸の味方の中に組まれ、本人の四十m 先で寄せ手と斬り合った）
        if (!e || (unseen(x, z) && !allyNear(x, z))) return { x, z };
        if (!first) first = { x, z };
      }
      return first || { x: 0, z: -24 };
    },
    // 太田の逆寄せと同じ手：波の兵は本人でない者の刃を三割だけ受け、本人の命が半分より多い間は本人の三十m 内で味方と斬り合う波の兵を、本人へ向かう者が四人になるまで本人へ向ける
    k780WaveTick(rt, W, dt) {
      if ((W.sgDt = (W.sgDt || 0) - dt) > 0) return;
      W.sgDt = 1;
      const me = rt.player?.u;
      // 12/25 11:20 UTC クラウド紀州（act bot --mobile 1107・1110：波十二人が本人の四十m 手前で味方の寄せ手に三〜四人まで削られ、逆寄せの本人の討0 が三戦中二戦）
      //   → 波の兵は本人でない者の刃を一割五分だけ受け（虎口の根来衆と同じ）、本人の四十五m 内で味方と斬り合う者も本人へ向ける（数と強さは同じ）。?k1225sgwv2=0 で前
      const v2 = !/[?&]k1225sgwv2=0\b/.test(globalThis.location?.search || '');
      for (const u of W.g.units || []) if (u.takeNonPlayer == null) u.takeNonPlayer = v2 ? 0.15 : 0.3;
      if (!me?.alive || me.hp <= me.maxHp * 0.5 || W.g.routed) return;
      let on = 0; const cand = [];
      for (const u of W.g.units || []) {
        if (!u.alive || u.gone || u.fleeing) continue;
        const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        if (u.target === me) { if (d < (v2 ? 45 : 30)) on++; continue; }
        if (d < (v2 ? 45 : 30) && u.target && !u.target.isPlayer && !u.target.isStruct) cand.push([d, u]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      for (const [, u] of cand) { if (on >= 4) break; u.target = me; u.aiT = 0.8; on++; }
    },
  }),
  stackMove: true,   // 11/21 クラウド 紀州の持ち主（act bot 携帯 136秒 根来の東の外の備 二 5人が move・行き先無のまま (24,14) に10組重なる★★・二回）：狙い無しで重なる move の組も渦に散らす（三ツ作と同じ共通の印）
  stackAllAttack: true,   // 11/18 クラウド 紀州の持ち主：act bot 171秒 秀吉の陣幕の後ろ (-18,-125) で遠くの備5人が attack のまま重なる★★。狙い無しで重なる attack 組を渦に散らす
  keepMix: true, noCavalryMix: true, stageGoalsOnly: true, nearbyAllySignLimit: 0,
  noPursuit: true,   // 11/10 関所4：木柵の段で「羽柴秀次の先手、追撃」「秀吉の本陣、追撃」と出たが、城攻めで誰も追っていない
  depth, lethal: true,   // 武将の備（depth.js）と命懸けの戦場（lethal.js）
  // ④二の丸は段の敵（本丸から下りた根来衆・根来の頭の組）が出る。待つ備の新手は足さず、一太刀を軽く（11/14 クラウドゆ act bot：④で新手に囲まれ受けた傷150が全部新手・447秒で倒れた）
  // 譲る設定だけでは、既に前へ出た新手が残り、⑤では再び補充される。
  // 城内は段ごとの守備隊と筒井・堀・長谷川の寄せ手で戦わせる。
  reserveFold: (rt) => rt.flags.step >= 4, reserveDmgMult: 0.45,
  // 開門前の新手は北の野に置く。隊列の端まで閉じた木戸や側塀から離す。
  reserveOk: (rt, p) => rt.flags.step >= 4 || p.z < -52,
  reserveWallOk: false,
  playerTaken: 0.5,   // 塀・楼・路地の鉄砲が絶えず撃つ。本人が数分で倒れないよう受ける傷を軽く（一宮城と同じ）
  // 12/29 K1756-104：足軽の一太刀は共通の床（命の半分×組の倍・下限0.5）で決まり、組の本人への倍だけでは軽くならなかった → 虎口（③）で命が
  //   半分を切っている間だけ、床の倍と下限を0.25に（数・強さ・味方への刃は同じ）。?k1756b6=0 で前
  ...(/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '') ? {} : {
    floorGm: (rt) => (rt.flags.step === 3 && rt.flags.kHurt ? 0.25 : 1),
    floorGmMin: (rt) => (rt.flags.step === 3 && rt.flags.kHurt ? 0.25 : undefined),
  }),
  meleeGrace: { rate: 1, burst: 1, interval: 3 }, flagEra: { toyotomi: 'kiri53' },
  meleeGuide: () => false, guardGuideAllowed: () => false,
  date: () => '天正十三年三月二十一日　春・夕',
  introPlace: '和泉国 千石堀城　三月二十一日',
  introText: '根来寺へ向かう二日前。十万の羽柴勢が紀州へ入った。根来衆の主力が千石堀城で待つ。北の土橋から寄せ、本丸まで攻め入れ。',
  history: '天正十三年（1585）三月、羽柴秀吉はおよそ十万で紀州へ向かい、和泉の根来・雑賀方の城を同じ日に攻めた。三月二十一日、千石堀城では羽柴秀次・筒井定次らが寄せ、城の鉄砲で寄せ手にも大きな損害が出た。火矢の火が煙硝蔵に入って城は焼け落ち、城の者はほとんど討たれたと伝わる。積善寺城・畠中城もこの前後に開け渡しや自焼で落ちた。担ぎ手を守る手順や段の分け方は遊びの補い。',
  sides: { a: { name: '羽柴勢', mon: 'toyotomi' }, b: { name: '根来衆', mon: 'maru' } },
  // 11/18 クラウド K358：討った数×12 だと木柵の段（200秒）で根来が 468 人まで減り、本丸の前に 0 になっていた。段の進みで減らし、段の中は討った数で少しずつ
  force: (rt) => { const F = rt.flags, s = Math.max(0, Math.min(7, (F.step || 1) - 1)), k = Math.min(1, ((F.ek || 0) - (F.ekBase || 0)) / 60);
    return { a0: 30000, b0: 1500, a: Math.max(0, 30000 - (F.ak || 0) * 40), b: F.ending ? 0 : Math.max(40, Math.round(1500 * (1 - (s + k * 0.9) / 7))) }; },
  world: {
    // 12/29 K1756-104（「門の前が真っ黒な壁」）：夕の日は低く、日陰の塀と壁が黒くつぶれた。半球光（空と地面の照り返し）だけ持ち上げる（光は足さない）。?k1756b6=0 で前
    ...(/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '') ? {} : { duskLight: { hemiI: 1.75, hemiGround: 0x7a6854 } }),
    noFake: true,   // 11/14 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    moveWay: (army, u, want) => route(u, want),
    seed: 15850321, time: 'dusk', height: senHeight, softPathSoil: true, muddy: 0, tabaSolid: true,
    trees: Math.round(260 * SW.k), tufts: Math.round(900 * SW.k), fogFar: Math.round(330 * SW.k),
    // 12/09 クラウドす K834：城の外の野を倍（wide.js の SW）。地面と動ける端も倍の野の外まで
    ...(SW.k !== 1 ? { groundHalf: SW_HALF, moveLim: SW_HALF - 4 } : {}),
    clear: (x, z) => { const u = SW.fu(x, z); return Math.abs(u.x) < 58 && u.z > -185 && u.z < 95; },
    paths: [[[0, -185], [0, -18]].map(SW.fp), [[0, -44], [47, -44], [47, 20]]],
  },
  *setup(rt) {
    const F = rt.flags;
    kishuFoeBorn(rt);
    F.ek = 0; F.ak = 0;
    // 11/11 クラウドか：act bot が毎回段2〜4（250〜340秒）で倒れた。構えずに受けた刃は共通の床で一太刀に命の二割五分（playerTaken .5 の後）、
    //   堀端の根来衆に囲まれて四太刀で討たれていた。弾は共通の takeBullet が組の dmgMult も playerTaken も通さず、塀の鉄砲（.05）でも一発一割六分。
    //   この戦だけ、刃の一太刀を六割に・十歩より遠い弾と矢を半分に（近くの鉄砲と刃の重さは残す）。
    { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const far = s?.pos && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) > 10; const d = td.call(this, a, s); if (!(d > 0) || !s || s.isStruct) return d; return m ? (far ? d * 0.5 : d) : d * 0.6; }; }
    // 11/28 14:10 UTC クラウド 紀州の持ち主（act bot 1353「51人を無傷で討った」★）：太田と同じ型。同じ根来の侍の刃を受け流した後の六秒は、
    //   その者の次の刃は受け流せず構えで受ける（敵の数・強さ・一太刀の重さは変えない。上の六割はそのまま）
    { const P = rt.player, td = P && P.takeDamage;
      if (td && !P._sgCut) { P._sgCut = true; P.takeDamage = function (a, s) {
        if (!s || s.isStruct || s.team !== 1 || this.u?.hitKind === 'gun' || this.u?.hitKind === 'arrow') return td.call(this, a, s);   // 14:30：侍だけでは act bot 1403 で受け流し46・傷0 が残った＝根来は足軽の槍が多い。刃の者は全部
        const p0 = rt.stats?.parries || 0, g0 = this.guardT, np = (s._sgParT || 0) > rt.t && this.guard;
        if (np) this.guardT = Math.max(g0 || 0, 9);
        const d = td.call(this, a, s);
        if (np && this.guardT === 9) this.guardT = g0;
        if ((rt.stats?.parries || 0) > p0) s._sgParT = rt.t + 6;
        return d; }; } }
    yield 1; yield* buildK(rt);
    // 12/12 11:20 UTC クラウド紀州（重さ・引っかかり）：_f19_hikkakari 描かず iPhone 見なしで 114秒（丸太・梯子の組＝担ぎ手の一人目）61ms・
    //   251秒（使番の騎馬の一人目）61ms・337秒（根来の頭の組・杉坊の頭の一人目）62ms。読み込みの間に同じ見た目を一度作って消す（長久手・鳶ヶ巣と同じ prewarmLooks）。
    //   数・強さ・出る時は同じ。?apx k1212sgpw=0 で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k1212sgpw === 0)) yield* prewarmLooksK(rt, [
      { team: 0, o: { faction: 'oda' }, list: [{ type: 'porter', n: 1, o: { armor: 0x4a4034, flag: null } }, { type: 'cavalry', n: 1, o: { flag: null, horo: 0x9a2418 } }] },
      { team: 1, o: { faction: 'saika', flag: NEGORO.flag }, list: [{ type: 'busho', n: 1, o: { ...NEGORO, name: '杉坊の頭' } }, { type: 'samurai', n: 1, o: { ...NEGORO } }, { type: 'ashigaru', n: 1, o: { ...NEGORO } }] },
    ]);
    // 12/12 14:40 UTC クラウド紀州：上の後も 420秒に使番の騎馬を四度作り 10〜17ms（使い回しの置き場が空）→太田と同じく作り置きを二騎（prewarmRunner）。?apx k1212sgpw=0 で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k1212sgpw === 0)) try { prewarmRunner(rt, 0, 'oda', 2); } catch (e) { /* 出る時に作る */ }
    yield 1; rt.setPhase('fight');
    // 12/05 17:20 UTC クラウド 紀州の持ち主（戦略家 bot ★「この戦では号令できる組が無い」）：紀州の二戦だけ本人の組が無かった。
    //   岩石城・小田原と同じく、身分の組（槍・十人まで）を出だしの後ろに付ける（侍大将の試しは共通の所で足す）
    yield 1; if (!rt.squad?.length && rt.makeSquad) { const n = Math.min(10, RANKS[rt.G.rank || 0]?.squad || 0), h = 0;
      if (n) try { rt.makeSquad({ x: P.spawn.x - Math.sin(h) * 5, z: P.spawn.z - Math.cos(h) * 5 }, h, [{ kind: 'spear', n }]); } catch (e) { console.warn(e); } }
    yield 1; yield* K.start.k(rt);
  },
  onKill(rt, u) { const F = rt.flags; if (F.ekStep !== F.step) { F.ekStep = F.step; F.ekBase = F.ek; } if (u.team === 1) F.ek++; else F.ak++; },
  update(rt, dt) {
    if (!rt.player.u.alive) return;
    // 後詰を終えて続きの任務に入ったら、元の最終段を毎コマ終わらせ直さない。
    if (rt.flags.k652m !== 'on') K.tick(rt, dt);
    // 終幕では戦闘の探索や退却兵の更新を続けない。
    if (rt.flags.ending) return;
    kishuMemTrim(rt, dt);   // 11/22 K564：記憶4GB 以下の携帯で本物の兵を予算の内へ（t04b_ota/memtrim.js）
    senHunt(rt);
    senPull(rt, dt);
    fieldClash(rt);
    honStay(rt);
    // 退却の下知が出た敵は、続きの任務中も狙い直さず退く。
    for (const g of rt.army.groups) if (g.team === 1 && g.order === 'flee') {
      g.focus = null;
      for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
    }
    // 11/18 クラウド kaito2（K365 見回り）：③④の虎口と堀端で東の堀端の根来衆に三人以上囲まれ、一太刀ずつ受けて倒れた（act bot 3回中2回・277・286秒）。
    //   敵は強いまま（K360⑦）、山崎・木津川口と同じく四十五歩の内の味方の組（二つまで）が本人の所へ寄って囲みを割る（命三割五分の下なら二人で呼ぶ）
    const F = rt.flags, P = rt.player.u.pos, me = rt.player.u;
    // 11/19 クラウド 紀州の持ち主：act bot 二回とも④⑤で筒井の寄せ手・秀次の先手が二の丸 (1,-10)・本丸の前 (1,12) に着いたまま、
    //   六十歩の内の根来衆を前に二十秒立つ（「行き先無し」「着いて待つ」計七回）。着いて攻めの下知の組で、誰も相手を持たず中心が動かない時は、
    //   六十歩の内の一番近い根来衆の所へ寄せ直す（bot の物差しと同じ幅・四秒に一度。敵の数・強さは変えない）
    if (F.step >= 4 && (F.pushT = (F.pushT || 0) - dt) <= 0) {
      F.pushT = 4;
      for (const g of [F.friends, F.follow, F.hori, F.hase]) {
        if (!g || g.routed || g.order !== 'attack' || !(g.count > 0) || g.units.some((u) => u.alive && (u.target || u.atk))) continue;
        const c = g.center(); if (!c) continue;
        const was = g._pushAt; g._pushAt = { x: c.x, z: c.z };
        if (!was || Math.hypot(was.x - c.x, was.z - c.z) > 1) continue;
        const e = rt.army.nearestEnemy({ pos: c, team: 0 }, 60, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.perch);
        if (!e) continue;
        // 同じ敵へ複数の組を一点に集めず、それぞれの方向から手前まで寄せる。
        const dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz);
        if (d < 8) { g.seekRange = Math.max(g.seekRange || 0, 40); continue; }
        const dest = { x: c.x + dx * (d - 6) / d, z: c.z + dz * (d - 6) / d };
        g.order = 'move'; g.dest = dest; g.anchor = { ...dest };
        const back = g.onArrive; g.onArrive = (q) => { q.onArrive = back; q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 40); };
      }
    }
    // 二の丸でも、虎口や小屋で寄せ手が足止めされたらその場から戦う。
    if (F.step === 4 && (F.niStuckT = (F.niStuckT || 0) - dt) <= 0) {
      F.niStuckT = 5;
      for (const g of [F.friends, F.follow, F.hori]) {
        if (!g || g.order !== 'move' || !(g.count > 0)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._niAt;
        g._niAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._niAt.n >= 2) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 30); g._niAt = null; }
      }
    }
    // 11/28 09:30 クラウド 紀州の持ち主：act bot（0923）で長谷川の手が④の間 (-6,-91)、梯子の組が②から終いまで (-14,-40) に歩みの下知のまま止まり続けた（★「行き先があるのに20秒動かない」）。
    //   ⑤⑦は段の中で攻めに替える。それ以外の段では、歩みの下知のまま十秒中心が一歩も動かない控えと人夫の組を、その場の構えに替える（数・強さは変えない）
    if (F.step !== 5 && F.step !== 6 && F.step !== 7 && (F.idleMvT = (F.idleMvT || 0) - dt) <= 0) {
      F.idleMvT = 5;
      for (const g of [F.hase, F.hori, F.ladder]) {
        if (!g || g.order !== 'move' || !(g.count > 0)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._idleMv; g._idleMv = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._idleMv.n >= 2) { g.onArrive = null; g.stay = true; g.order = 'hold'; g.dest = null; g._idleMv = null; }
      }
    }
    // 11/29 03:25 UTC クラウド 紀州の持ち主（K582 流れの崩れ・前線の兵を減らさない）：act bot（描かず --mobile 0254 POSLOG 二秒刻み）で長谷川の手19人のうち
    //   4〜5人が③の竹束の裏 (-4,-72)(-4,-50)(-4,-46) と本陣の脇 (-11,-113) に終いまで取り残された（絵の兵 qualityAbstract・画面の外）。
    //   組の遠い押し合い（qualityCombat）の間、画面の外の絵の兵は立ったまま待つ決まりで、組の端が百m 余りに伸びて戻れなかった。
    //   寄せ手の四組だけ、将から三十m より遠く・八秒動かない画面の外の絵の兵を、城の道（route）に沿って二秒に四m ずつ将の方へ寄せる（本人の四十m 内では動かさない・数と強さは同じ）
    if ((F.lagT = (F.lagT || 0) - dt) <= 0) {
      F.lagT = 2;
      const me = rt.player.u.pos, A = rt.army, W = rt.world;
      for (const g of [F.friends, F.follow, F.hori, F.hase]) {
        if (!g || g.routed || !(g.count > 0)) continue;
        const lead = g.units.find((u) => u.alive && u.type === 'busho') || null, c = lead ? lead.pos : g.center();
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.downed || u.mounted || u.perch || u.climb || u.atk || !u.qualityAbstract || !u.offscreen
            || Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 30 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 40) { u._kLag = null; continue; }
          const k = u._kLag;
          if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 0.5) { u._kLag = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
          if (rt.t - k.t < 8) continue;
          const w = route(u, { x: c.x, z: c.z }), dx = w.x - u.pos.x, dz = w.z - u.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.5) continue;
          // 竹束・柵の角で真っすぐが塞がる時は、斜め（±45°・±90°）へ一歩ずらして回る
          let nx = 0, nz = 0, ok = false;
          for (const a of [0, 0.785, -0.785, 1.571, -1.571]) {
            const L = Math.min(4, d) / d, ca = Math.cos(a), sa = Math.sin(a);
            nx = u.pos.x + (dx * ca - dz * sa) * L; nz = u.pos.z + (dx * sa + dz * ca) * L;
            if (!(W.walkable?.(nx, nz) === false || A.wallBetween?.(u.pos, -1, { x: nx, z: nz }) || (A.solids?.length && (A.solidBlocked?.(u, nx, nz) || A.solidCrossed?.(u, u.pos.x, u.pos.z, nx, nz)))
              || Math.hypot(nx - me.x, nz - me.z) < 40)) { ok = true; break; }
          }
          if (!ok) continue;
          u.pos.x = nx; u.pos.z = nz; u.pos.y = W.heightAt?.(nx, nz) ?? u.pos.y; u._farWant = null; u._cpx = nx; u._cpz = nz;
          k.x = nx; k.z = nz;   // 次の二秒でまた寄せる（八秒の待ちは初めだけ）
        }
      }
    }
    if ((F.surT = (F.surT || 0) - dt) > 0) return;
    F.surT = 0.5;
    // 11/18 22:15 クラウド 紀州の持ち主：act bot 21:57「簡単すぎる・受けた傷 侍0・武将0」。根来の侍・武将は本人の軽い突きでは振りを止めない
    //   （根白坂・八王子・太田城と同じ共通の u.poiseVsP。数と強さは変えない）
    for (const u of rt.army.units) if (u.team === 1 && !u.poiseVsP && (u.type === 'samurai' || u.type === 'busho')) u.poiseVsP = true;
    // 11/18 クラウド 紀州の持ち主：act bot 242秒★「西の堀端の根来衆」の鉄砲が move の下知のまま本人の1.8m で六秒何もしない。
    //   本人の二歩半の内に寄った鉄砲足軽（塀・楼の上は除く）は筒を置いて脇差で本人へ斬り掛かる
    //   11/18 クラウド act bot：二の丸の虎口の根来衆（attack）の鉄砲が本人の2.6m で六秒立つ（186秒）→ 三歩半の内・attack の組も
    for (const u of rt.army.units) if (u.alive && u.team === 1 && u.type === 'gun' && !u.sidearm && !u.perch && !u.fleeing && !u.downed && !u.isStruct && Math.abs(u.pos.x - P.x) < 3.5 && Math.abs(u.pos.z - P.z) < 3.5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 3.5 && (u.group?.order === 'move' || u.group?.order === 'attack')) { rt.army.drawSidearm(u); u.target = me; }
    let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 5 && Math.abs(u.pos.z - P.z) < 5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 4.5) n++;
    // 11/18 21:40 クラウド 紀州の持ち主：act bot ④⑤で本人の四歩半の内に根来衆が五人を超え、囲まれて構えたまま二百四十秒 討ち取り27のまま（156〜400秒）。
    //   本人へ打ちかかる者は近い四人まで。五人目からは近くの味方の兵へ向け直す（敵の数・強さは変えない。太田城と同じ）
    // 11/19 07:10：⑤本丸の門の前で本人へ打ちかかる者が十九人（POSLOG_X・本丸の根来衆 七人が本人の三歩半の内）。味方の寄せ手は本人の後ろ十〜二十歩に居て、
    //   十二歩の内に味方が無く向け直せなかった。⑤は三十歩の内の味方の兵へ向け直す
    if (n > 4) {
      const on = rt.army.units.filter((u) => u.alive && u.team === 1 && u.target === me && !u.fleeing && u.type !== 'busho').sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z));
      for (const u of on.slice(4)) { const a = rt.army.nearestEnemy(u, F.step >= 5 ? 30 : 12, (o) => o !== me && !o.isPlayer && !o.isStruct && !o.fleeing); if (a) { u.target = a; u.atk = null; } }
    }
    // 11/28 10:10 クラウド 紀州の持ち主：act bot（0954）703秒★★ 飾りの行軍の列（狙われない印・考え無し）を助けに呼んで攻めに替え、北 (-20,-122) で十八人が重なり止まった→飾りの列は呼ばない
    if (n >= 3 || (n >= 2 && me.hp < me.maxHp * 0.35)) {
      // 丸太・梯子の担ぎ手や火矢の組は持ち場を離すと門攻めや火攻めが止まる。
      const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && !g.marchDeco && !g.stay && g !== F.ramG && g !== F.ladder && g !== F.archers && g.count >= 4).map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((x) => x.d < 45 && x.d > 3).sort((a, b) => a.d - b.d).slice(0, 2);
      for (const { g } of ns) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; }
    }
  },
  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; rt.setPhase('end'); rt.objDone('main'); rt.player.u.invuln = true; fallB(rt);
    rt.award((t) => { t.main = true; }, '千石堀城の本丸まで攻め入った');
    // 余韻：勝鬨ではなく、焼け落ちる城と死人の多さ。次の根来寺への伏線
    rt.say('羽柴秀次', '……落ちた。一つの小城に、これほどの死人か', 4.5);
    rt.after(5, () => rt.say('組頭', '根来の者は、最後の一人まで撃ってきました', 4));
    rt.after(10, () => rt.say('使番', '殿下より御下知。明後日、根来寺へ攻め入る', 4));
    rt.after(15, () => rt.say('羽柴秀吉', '根来寺へ進め。大塔は焼かせるな', 4));
    rt.finish({ scriptedEnd: true }, 22);
  },
};
// 12/26 12:20 UTC クラウド 紀州の一時間の持ち主（11:40 の【未】逆寄せの波が本人の四十三〜五十七m で止まる）：act bot --mobile 描かず POSLOG_X 1157 で、
//   一波目の十五人のうち十人が本人の五十一〜六十九m 先の北の野で味方の寄せ手を的にして駆け（本人へ向く者は一〜四人）、波の真ん中が本人から離れて行った
//   （k780WaveTick の向けは本人の四十五m 内の者だけ）。太田（ota1226fm）と同じ共通の口 def.k780FocusMe で、波が本人の五十m 内に着いた後か、
//   出て二十秒たっても着かない時は、寄せる的を本人に（本人の五m 内に波の兵が五人より多い間は外す・波が四人以下も外す）。数・強さ・出所は同じ。?k1226sgfm=0 で前
if (!/[?&]k1226sgfm=0\b/.test(globalThis.location?.search || '')) def.k780FocusMe = (rt, W) => {
  if ((W.arr == null && rt.t - W.t0 < 20) || (W.g.count || 0) <= 4) return false;
  const P = rt.player.u.pos; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  return true;
};
const K = stageRun(def, 't04a_sengokubori', [s1, s2, s3, s4, s5, s6, s7], { way: route });
export const t04a_sengokubori = def;

import { toyotomiMore } from '../toyotomi_more.js';
import { buildK } from './scene.js';
import { prewarmLooksK } from '../bhelp.js';
toyotomiMore(t04a_sengokubori, 't04a_sengokubori');   // K674：勝った後の続きの段（一戦10任務）

// 11/28 16:30 クラウド 紀州の持ち主（act bot 1554〜1613 の4回とも★「30〜42人を無傷で討った」・受けた傷0〜1・受け流し4〜26）：
//   刃が本人へ来る数そのものが少ない（味方の大勢が先に根来衆と打ち合う）。太田城の huntTick と同じ形で、②〜⑥の間、本人の十二m 内に
//   根来衆が居ない時は、六十m 内の一番近い根来の組を一つ、十五秒まで本人へ向ける（一度に一組・命が半分を切ったら向けない・塀や楼の上の組と待つ備は選ばない。数と強さは変えない）
// 12/12 08:50 UTC クラウド 紀州の持ち主（天王寺の関所 点61〜67・斬り合う兵 0／天王寺 21・K781「見渡した左右にも布陣図どおりの軍勢が見え、戦っている事」）：
//   根来の東西の外の備（sgN1・sgN2）は布陣図の城の東西の野に立つ（fujin_layout の noAttach）。段2・3（木柵・虎口）の間、羽柴の先手の東西の備（sgH1・sgH2）を
//   それぞれ向かいの根来の外の備へ寄せ、根来の外の備も寄った者と打ち合う（史実：千石堀・積善寺・畠中は同じ日に攻められた）。段4 で根来の外の備は自分の城へ退く（s4_kaji.js）。
//   兵の数と強さは同じ（描く本物は前から立っている備）。?k1212fc=0 で前
const K1212FC = !(typeof location !== 'undefined' && /[?&]k1212fc=0\b/.test(location.search || ''));
const FC_PAIR = { sgH1: 'sgN1', sgH2: 'sgN2' };
// 12/19 14:10 UTC クラウド紀州（12:40 の【未】★★「遠くの備 5人が (1,-7) で move・行き先無のまま重なる」の根）：act bot --mobile 1350 の
//   POSLOG（二秒ごと）で、本丸の奥（depth.js B の hon・(0,41)）の『遠くの備』4〜7人が共通の全力の前出し（all_out.js frontSpread・sendFront）で
//   二の丸の前 (−10〜20,−41〜−46) へ出され、閉じた本丸の門（z 7.8・⑤で焼け落ちる）の内 (0,8〜10) に百秒あまり押し付いていた（計五十回余り）。
//   千石堀城の城兵は最後まで城に籠もって焼け落ちた（docs/fujin/t04a_sengokubori.md）＝本丸の門が立つ間は、本丸の囲みの内の城方の備を
//   全力の前出しから外し（g.histStay）、もう出された備は持ち場の構えに戻す（数と強さは同じ・門が落ちたら外す）。?apx k1219sghs=0 で前
const HON_IN = (x, z) => Math.abs(x) < 23 && z > 8 && z < 48;
function honStay(rt) {
  const F = rt.flags;
  if (rt.t < (F._hsAt || 0) || (typeof window !== 'undefined' && window.__apx?.k1219sghs === 0)) return;
  F._hsAt = rt.t + 1;
  const up = !!(F.honGate && F.honGate.alive);
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || !g.count || g.isPlayerSquad) continue;
    if (!up) { if (g._sgHs) { g._sgHs = false; g.histStay = false; } continue; }
    let n = 0, inn = 0;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { n++; if (HON_IN(u.pos.x, u.pos.z)) inn++; }
    if (!n || inn * 2 < n) continue;
    if (!g.histStay) { g.histStay = true; g._sgHs = true; }
    const d = g.dest;
    if (g._sgHs && g.order === 'move' && g._allOut != null && !(d && HON_IN(d.x, d.z))) {
      const a = g.anchor && HON_IN(g.anchor.x, g.anchor.z) ? g.anchor : { x: 0, z: 30 };
      g.onArrive = null; g.order = 'hold'; g.dest = null; g.anchor = { x: a.x, z: a.z }; g._allOut = null; g._aoDest = null;
    }
  }
}
function fieldClash(rt) {
  const F = rt.flags;
  if (!K1212FC || rt.t < (F._fcAt || 0)) return;
  F._fcAt = rt.t + 2;
  const st = F.step || 1;
  if (st < 2 || st > 3) return;
  const rows = {};
  for (const g of rt.army.groups) { const k = g._fjR?.key; if (!k || g.routed || !(g.count > 0)) continue; (rows[k] || (rows[k] = [])).push(g); }
  for (const hk in FC_PAIR) {
    const foes = rows[FC_PAIR[hk]] || [];
    // 野の斬り合いは長く続く押し合い（照らし：羽柴の東の先手 77人が根来の東の外の備 88人に六十秒で討ち尽くされ、右の野が空いた）。互いの刃は浅手（本人の刃は今のまま）
    for (const g of (rows[hk] || []).concat(foes)) if (!g._fcTake) { g._fcTake = true; for (const u of g.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.25; }
    for (const n of foes) if (n.noEngage) { n.noEngage = false; n.seekRange = Math.max(n.seekRange || 0, 26); n.aggro = Math.max(n.aggro || 0, 26); }
    for (const g of rows[hk] || []) {
      let best = null, bd = 1e9, gx = 0, gz = 0, m = 0;
      for (const u of g.units) if (u.alive && !u.gone) { gx += u.pos.x; gz += u.pos.z; m++; }
      if (!m) continue; gx /= m; gz /= m;
      for (const n of foes) for (const u of n.units) if (u.alive && !u.gone && !u.fleeing) { const d = Math.hypot(u.pos.x - gx, u.pos.z - gz); if (d < bd) { bd = d; best = u; } }
      if (!best) continue;
      g.noEngage = false; g.stay = false; g.fixed = false; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 40);
      // 持ち場（布陣の行・fujin_leash の homeOf）も向かいの備の手前へ移す（遠い翼の留め＝持ち場から三十五m を越えさせない共通の口が、元の持ち場へ引き戻していた）
      const r = g._fjR, dd = bd || 1, px = best.pos.x + (gx - best.pos.x) / dd * 6, pz = best.pos.z + (gz - best.pos.z) / dd * 6;
      if (r && Number.isFinite(r.x)) { r.x = px; r.z = pz; r._gu = null; r.moves = null; }
      g._lsh = null; g._home = { x: px, z: pz };
      g.dest = { x: best.pos.x, z: best.pos.z }; g.anchor = { x: best.pos.x, z: best.pos.z };
    }
  }
}
// 12/24 08:10 UTC クラウド 紀州の一時間の持ち主（07:01 の【未】①「十七分で十四人」）：act bot --mobile 0754 の2戦で段の討ち取りが 段3 0・段4 0〜1・段5 0〜1、
//   味方の討ち取り 113〜135 に対し本人 15〜17。虎口・二の丸・本丸の根来衆は本人の三十m 内でも味方の寄せ手と斬り合って討たれ、本人へ来ない。
//   太田の逆寄せ（def.k780WaveTick）と同じ形で、段2〜5 の間・本人の命が半分より多い間、本人の三十m 内で味方の兵と斬り合う根来衆を、本人へ向かう者が四人になるまで本人へ向け、
//   向けた者は味方の刃を三割五分だけ受ける（数・強さ・本人の刃は同じ。塀や楼の上の者は除く）。?k1224sgpl=0 で前
const K1224SGPL = !(typeof location !== 'undefined' && /[?&]k1224sgpl=0\b/.test(location.search || ''));
// 12/24 10:05 UTC クラウド 紀州の一時間の持ち主（08:40 の【未】段3・4 の本人の討0）：描かずの通し（playbot の脳）で段4 の二の丸 (-1,-17) に本人が百六十秒立ち、
//   本丸から下りた根来衆と頭の組は本人を狙って十四m→五m まで寄るが、本人の回り十五m の味方四十人に先に討たれ（段4 の本人の討 1）。
//   上の senPull は「既に本人を狙う者」を数えるだけで味方の刃を三割五分にしていなかった→本人の三十m 内で本人を狙う根来衆も同じく三割五分だけ受ける（数・強さ・本人の刃は同じ）。?k1224sgdn=0 で前
const K1224SGDN = !(typeof location !== 'undefined' && /[?&]k1224sgdn=0\b/.test(location.search || ''));
function senPull(rt, dt) {
  const F = rt.flags, me = rt.player?.u, st = F.step || 1;
  if (!K1224SGPL || st < 2 || st > 5 || F.ending) return;
  if ((F._spDt = (F._spDt || 0) - dt) > 0) return;
  F._spDt = 1;
  if (!me?.alive || me.hp <= (me.maxHp || 110) * 0.5) return;
  let on = 0; const cand = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== 1 || u.gone || u.fleeing || u.downed || u.civ || u.isStruct || u.perch) continue;
    const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z;
    if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
    const d = Math.hypot(dx, dz);
    if (d >= 30) continue;
    if (u.target === me) { on++; if (K1224SGDN && u.takeNonPlayer == null && u.type !== 'busho') u.takeNonPlayer = 0.35; continue; }
    if (u.target && u.target.alive && !u.target.isPlayer && !u.target.isStruct && u.type !== 'busho') cand.push([d, u]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, u] of cand) {
    if (on >= 4) break;
    if (Math.abs(u.pos.y - me.pos.y) > 3 || rt.army.wallBetween?.(u.pos, u.team, me.pos)) continue;
    u.target = me; u.aiT = 0.8; u.atk = null; if (u.takeNonPlayer == null) u.takeNonPlayer = 0.35; on++;
  }
}
function senHunt(rt) {
  const F = rt.flags, me = rt.player.u;
  const st = F.step || 1;
  // 段が替わった時や深手を負った時は、前の組の追撃を残さない。
  if (F.senHuntG && (F.senHuntStep !== st || st < 2 || st > 6 || me.hp < (me.maxHp || 110) * 0.5)) {
    if (F.senHuntG.focus === me) F.senHuntG.focus = null;
    F.senHuntG = null;
  }
  if (st < 2 || st > 6 || rt.t < (F.senHuntAt || 0)) return;
  F.senHuntAt = rt.t + 2;
  const cur = F.senHuntG;
  if (cur && cur.focus === me && !cur.routed && cur.count && rt.t < F.senHuntEnd) return;
  if (cur && cur.focus === me) cur.focus = null;
  F.senHuntG = null;
  if (me.hp < (me.maxHp || 110) * 0.5) return;
  for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.downed && !u.civ && !u.isStruct && Math.abs(u.pos.x - me.pos.x) < 12 && Math.abs(u.pos.z - me.pos.z) < 12) return;
  let best = null, bd = 60;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g.peaceful || g.civ || g.fixed || g.stay || g.focus || !g.count || g.order === 'flee' || g.order === 'retreat') continue;
    if (g.units.some((u) => u.alive && u.perch)) continue;
    const c = g.center(); if (!c) continue;
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
    if (d < bd) { bd = d; best = g; }
  }
  if (!best) return;
  best.focus = me; best.order = 'attack'; best.dest = null; F.senHuntG = best; F.senHuntStep = st; F.senHuntEnd = rt.t + 15;
}
