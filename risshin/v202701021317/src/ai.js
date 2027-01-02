import { weatherSight } from './weather_gameplay.js';
// 隊を動かす「大将の頭」：隊ごとに数秒に一度、敵と味方の強さ・向き・士気・間合いを見て動き方を決める
// （Total War の隊の AI にならう：正面で押し合い、手の空いた隊は横や後ろへ回り、崩れかけた隊は下がって控えと替わる）
//
// 戦の定義（battles.js・b_*.js）の下知は壊さない：
//   ・g.order が 'attack'（好きに戦え）の隊と、g.ai = true の隊だけを大きく動かす（寄せる・回り込む・下がる・助けに行く）
//     order は 'attack' のまま。動かす間は seekRange・fire を少しの間だけ変え、終われば元へ戻す
//   ・'hold'・'yari'（持ち場を守れ）の隊は、向き・槍衾だけを整える（柵や塀の内の隊は向きも変えない）
//   ・'move'・'path'・'assault'・'follow'・'retreat'・自分の組・g.focus のある隊には触らない
//   ・戦の定義が seekRange・fire・anchor・order を変えたら、そちらを正として大将の頭は手を引く
// 戦の定義から使える印：
//   g.ai = true（order を問わず大将の頭に任せる。order は 'attack' にする）・g.reserve = true（控え：自分からは出ず、味方が崩れかけたら出る）
//   g.noPursue = true（崩れた敵を追わない）・g.noAI = true（この隊は動かさない）・def.noAI = true（この戦では使わない）・def.aiSkill = 'easy'|'normal'|'hard'（敵の上手さを戦ごとに決める）
//   def.enemyTactics = false（今回の敵の判断をまとめて止める）。個別には { advance: false, withdraw: false, flank: false, ambush: false, reinforce: false }。
//   g.ambush = true（伏兵は近くに敵が来るまで待つ。g.ambushRange は既定 10m）。明示した移動・攻撃の下知が変われば待つのをやめる。
//   g.siegeAI = true（攻城・砦・山岳戦の持ち場の隊。ここには触らず siege_ai.js の makeDefenseAI・makeAttackAI に任せる）
//   g.guard = true（守る隊。本陣の旗本など。order が 'hold'・'yari' の間だけ：寄る敵に気づくと向き直って構え、
//     槍は槍衾、射手は撃ち、侍と槍は打って出て迎え撃つ。敵が離れれば持ち場へ戻る。大将は旗本の後ろへ下がる。
//     g.guardSight（気づく距離。既定 55m）・g.guardLeash（打って出る遠さ。既定 26m）で変えられる）
import { angleDiff } from './units.js';
import { pickLine } from './lines_data.js';
import { scriptedAlly } from './ally_orders.js';
import { F93 } from './f93_hisshi.js';   // ?f93=1：後ろの隊も休まない（百六十m 内の味方が斬り合えば出る）
const K645_OLD = typeof location !== 'undefined' && /[?&]k645old\b/.test(location.search);   // 測り比べ用（前の隊の起こし）
const HJ0102 = !(typeof location !== 'undefined' && /[?&]k0102hj=0(&|$)/.test(location.search));   // 1/02 クラウドさ：名が『本陣』で終わる組は隣の加勢に引かない
import { pacingOrderActive } from './battle_pacing.js';
import { localClear, localPoint } from './army_local_way.js';
import { F72LEAK } from './f72_rows.js';
const K1212PI = !(typeof location !== 'undefined' && /[?&]k1212pi=0(&|$)/.test(location.search));   // 手の空いた隊の寄せの道探しを近い順に一つずつ（?k1212pi=0 で前）
const PI_C = []; let PI_N = 0;
// 12/25 クラウド F73（?f73d11=1・window.__f73d11 も・既定は切）：d11 設楽原の開戦の二歩目（全部の隊の起こし init → walls）が
//   柵の区切り（structs 数千）× 隊（百余）を全部比べて 17ms。区切りの真ん中を 32m の升に一歩に一度入れ、隊の近くの升だけを同じ式で比べる
//   （数える条件・距離の式は同じ＝隊の守りの印 walled・garrison・fort は前と同じ。乱数は引かない）
const F73D11 = (typeof location !== 'undefined' && /[?&]f73d11=1(&|$)/.test(location.search)) || (typeof window !== 'undefined' && window.__f73d11 === 1);
const F73W_C = 32;
// 12/23 クラウド F72（K727・?f72leak=1 の時だけ）：下の「同時に一小隊だけ」の早い return で抜けると、詰めかけた隊と兵（PI_C）が消されずに模塊の控えに残り、
//   兵→frontlineStep→rt で前の戦を丸ごと掴んでいた（稲葉山を 300 秒遊んで出た後に Battle 1）。抜ける前に空にする（次の呼びは必ず上書きしてから読むので答えは同じ）。
const piClear = () => { for (let i = 0; i < PI_N; i++) { PI_C[i][1] = null; PI_C[i][2] = null; } PI_N = 0; };
const TOFF = typeof location !== 'undefined' && /[?&]toff\b/.test(location.search);   // 試し：緊迫の仕組みを切る

// 上手さ：think＝判断の間（秒）、flank＝歩兵が横へ回る割合、cavFlank＝騎馬が回る割合、smart＝弱った敵・孤立した敵を選ぶ、
// withdraw＝崩れかけたら下がる回数、relieve＝控えを出す、cycle＝騎馬が斬り合いから離れて立て直すまでの秒、terrain＝高い所を好む強さ
const SKILL = {
  easy: { think: 4.5, flank: 0.2, cavFlank: 0.5, smart: 0, withdraw: 0, relieve: false, cycle: 0, terrain: 0.4, lane: false },
  normal: { think: 2.6, flank: 0.6, cavFlank: 0.9, smart: 1, withdraw: 1, relieve: true, cycle: 8, terrain: 1, lane: true },
  hard: { think: 1.5, flank: 0.9, cavFlank: 1, smart: 1.5, withdraw: 2, relieve: true, cycle: 6, terrain: 1.3, lane: true },
};
// 兵一人の重み（強さの見積もり）
const WEIGHT = { ashigaru: 1, bow: 0.8, gun: 1.1, samurai: 2.2, cavalry: 3, busho: 4, player: 3, porter: 0.3 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const fwd = (h) => ({ x: Math.sin(h), z: Math.cos(h) });

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}

export class Commander {
  constructor(rt) {
    this.rt = rt;
    this.army = rt.army;
    this.world = rt.world;
    this.S = new Map();
    this.SL = [];   // 12/01 K738：S の値を入れた順に並べた写し（scan だけが組む）。毎コマの巡りを for…of の入れ物無しで番号で読む
    this.tally = new Array(this.army.groups.length);
    this.tallySerial = 0;
    this.siege = new Map();
    this.scanStates = new WeakMap();
    // 判断は一隊ずつ終えるので、敵候補の表は全隊で共用できる。
    this.foes = [];
    this.foePool = [];
    this.stepTime = 0;
    this.stepDt = 0;
    this.stepSpan = 0.1;
    this.stepIndex = 0;
    this.stepCount = 0;
    this.stepKnown = this.army.groups.length;
    // 半秒ごとの集計で隊数分の入れ物を捨てない。初期の隊は支度中に用意する。
    for (const g of this.army.groups) this.scanState(g);
    if (this.army.playerUnit) this.scanState(this.army.playerUnit);
    this.scanT = 0;
    // 一戦の間は同じ傾向。史実の配置・下知を変えず、踏み出す機だけ少し変える。
    this.style = { push: 1.2 + Math.random() * 0.25, withdraw: 1.45 + Math.random() * 0.3, flank: 0.85 + Math.random() * 0.3, ambush: 0.9 + Math.random() * 0.2 };
    this.stats = { flank: 0, withdraw: 0, relieve: 0, support: 0, brace: 0, lane: 0, breach: 0, sally: 0, cycle: 0, unstick: 0, pursue: 0, fallback: 0, envelop: 0 };
    this.off = !!(rt.def.noAI || rt.def.dojo || (typeof window !== 'undefined' && window.__noAI));
  }

  skillOf(team) {
    const D = this.rt.def.aiSkill || this.rt.G.difficulty || 'normal';
    return SKILL[team === 0 ? 'normal' : D] || SKILL.normal;
  }

  tactics(g, key) {
    const d = this.rt.def.enemyTactics;
    return !this.off && !this.rt.def.noAI && !this.rt.firstFights && g.team !== (this.rt.player ? this.rt.player.u.team : 0) && !g.noAI && !g.siegeAI && !g.focus && !g.isPlayerSquad && d !== false && (!d || d[key] !== false);
  }

  // 味方の従来の動きは保ち、敵には戦の定義の禁止を全ての分岐で守らせる。
  allowed(g, key) {
    return g.team === (this.rt.player ? this.rt.player.u.team : 0) || this.tactics(g, key);
  }

  log(g, text) {
    const L = typeof window !== 'undefined' && window.__aiLog;
    if (L) { L.push(`${Math.round(this.rt.t)}s ${g.team === 0 ? '味' : '敵'}:${g.name || '隊'} ${text}`); if (L.length > 400) L.shift(); }
  }

  // ---------------- 毎コマ ----------------
  update(dt) {
    if (this.off) return;
    const groups = this.army.groups;
    // 援軍の時計は参加時に用意し、毎コマ全隊の時計を引かない。
    for (let i = this.stepKnown; i < groups.length; i++) this.scanState(groups[i]);
    this.stepKnown = groups.length;
    this.stepCount = Math.min(this.stepCount, groups.length);
    this.stepTime += dt;
    this.stepDt += dt;
    // 元の間隔を上限にする。遅い端末で端数を取り戻すと、判断の総量が増える。
    if (this.stepDt >= 0.1 - 1e-9 && (this.stepIndex >= this.stepCount || dt >= 0.1)) {
      this.stepSpan = this.stepDt;
      this.stepDt = 0;
      this.stepIndex = 0;
      this.stepCount = groups.length;
      this.scanT -= this.stepSpan;
      if (this.scanT <= 0) { this.scanT = 0.5; this.scan(); }
    }
    // 一巡を次の数コマへ分ける。入れ物を作らず、長い停止の後も一隊一回まで。
    const end = Math.min(this.stepCount, groups.length,
      this.stepIndex + Math.ceil(this.stepCount * dt / this.stepSpan - 1e-9));
    while (this.stepIndex < end) {
      const g = groups[this.stepIndex++];
      const s = this.scanState(g);
      const elapsed = this.stepTime - s.stepLast;
      s.stepLast = this.stepTime;
      this.step(g, elapsed);
    }
  }

  // 筋書きの移動には触らず、手の空いた徒の八人までに一時の寄せを下知する。
  // noAI は通常の回り込みを止める印なので、この小勢だけは元の下知を保って歩かせる。
  pressIdleEnemy(empty) {
    const rt = this.rt, P = rt.player.u, t = rt.t, d = rt.def.enemyTactics;
    if (this.off || rt.firstFights || d === false || d && d.advance === false) return;
    let best = null, score = Infinity;
    PI_N = 0;
    for (let _a = this.SL, _k = 0, s; _k < _a.length && (s = _a[_k], true); _k++) {
      const g = s.g;
      if (!g || g.team === P.team) continue;
      if (pacingOrderActive(g, this.army)) { if (F72LEAK) piClear(); return; } // 同時に一小隊だけ。
      if (s.eng || g.units.some(u => u.alive && !u.fleeing && u.moving > 0.35)) {
        g._pacingIdleAt = t; continue;
      }
      if (g._pacingIdleAt == null) g._pacingIdleAt = t;
      const range = dist(s.c, P.pos);
      if ((!empty && (range > 45 || t - g._pacingIdleAt < 30)) || range > 120 ||
          g.routed || s.missile || s.lord || g.stay || g.guard || g.reserve || g.focus ||
          g.siegeAI || g.historicalOrders || g.retreatOnly || g.civ || g.holdFire ||
          g.ambush && !g._ai?.ambushDone || g.onArrive ||
          g.path?.length && !(g.pathIdx >= g.path.length) ||
          g.order !== 'hold' && g.order !== 'yari' && g.order !== 'attack' ||
          !(g.aggro > 0) || t < (g._pacingRestUntil ?? 0)) continue;
      const u = g.units.find(u => u.alive && !u.noTarget && !u.invuln && !u.fleeing &&
        !u.woundOut && !u.dropped && !u.mounted && (u.type === 'ashigaru' || u.type === 'samurai'));
      if (!u) continue;
      const rank = range + s.n * 0.5;
      // 12/12 クラウド本能寺の持ち主（重さ）：前は手の空いた隊ごとに道探し（localPoint→mountainWay の道の網の探し）をして一コマ 11ms（本能寺 650秒の 65ms の一コマ）。
      //   先に近い順に並べ、道の確かめは順に通った最初の隊で止める（選ぶ隊は前と同じ＝通る隊の中で一番近い・同じ近さは前の順）。?k1212pi=0 で前
      if (K1212PI) { (PI_C[PI_N] ||= [0, null, null])[0] = rank; PI_C[PI_N][1] = g; PI_C[PI_N++][2] = u; continue; }
      // 既存の城道と柵の口を使う。閉じた門・切岸を越えられない隊は選ばない。
      const q = g._pacingProbe || (g._pacingProbe = { x: 0, y: 0, z: 0 });
      const way = localPoint(this.army, u, q, P.pos.x, P.pos.z, true);
      if (Math.hypot(way.x - u.pos.x, way.z - u.pos.z) < 0.5) continue;
      if (rank < score) { score = rank; best = g; }
    }
    if (K1212PI && PI_N) {
      const L = PI_C.slice(0, PI_N).map((c, i) => [c[0], i, c[1], c[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (const c of PI_C) { c[1] = null; c[2] = null; }
      PI_N = 0;
      for (const [, , g, u] of L) {
        const q = g._pacingProbe || (g._pacingProbe = { x: 0, y: 0, z: 0 });
        const way = localPoint(this.army, u, q, P.pos.x, P.pos.z, true);
        if (Math.hypot(way.x - u.pos.x, way.z - u.pos.z) < 0.5) continue;
        best = g; break;
      }
    }
    if (!best) return;
    const g = best;
    if (g._ai?.mode) this.release(g, g._ai);
    const p = g._pacing = { order: g.order, ax: g.anchor.x, az: g.anchor.z,
      seek: g.seekRange, fire: g.fire, noAI: g.noAI, formation: g.formation,
      path: g.path, pathIdx: g.pathIdx, target: P, until: this.army.time + 45 };
    let n = 0;
    for (const u of g.units) {
      if (!u.alive || u.noTarget || u.invuln || u.fleeing || u.woundOut || u.dropped ||
          u.mounted || u.type !== 'ashigaru' && u.type !== 'samurai') continue;
      u._pacing = p; u.aiT = 0; u.settled = false;
      if (++n >= 8) break;
    }
    g._pacingIdleAt = t; g._pacingRestUntil = t + 50;
    this.log(g, '敵が途切れた、口から小勢を寄せる');
  }

  scanState(key) {
    let s = this.scanStates.get(key);
    if (!s) {
      s = { c: { x: 0, z: 0 }, f: { x: 0, z: 0 }, fightPoint: { x: 0, z: 0 }, by: [], tallySerial: 0, tallyCount: 0 };
      s.stepLast = this.stepTime;
      this.scanStates.set(key, s);
      // 初期の隊は出陣前、援軍は参加時に一つだけ足す。
      this.foePool.push({ o: null, d: 0 });
    }
    return s;
  }

  // 隊の様子をまとめる（半秒ごと。兵を一度なめるだけ）
  scan() {
    const S = this.S;
    S.clear(); this.SL.length = 0;
    const tally = this.tally;
    this.siege.clear();   // 柵・門ごとに、取り付いている敵の数。入れ物は一戦の間使い回す。
    for (let _a = this.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
      let n = 0, x = 0, z = 0, str = 0, eng = 0, fx = 0, fz = 0, fn = 0, fleeT = 0, cav = 0, gun = 0, bow = 0, spear = 0, lord = 0;
      // 半秒ごとに隊数分の表を消して作り直さず、支度済みの隊の入れ物へ票を置く。
      // 最初に接触した順も残し、同票の時の狙い先を変えない。
      let tallyCount = 0;
      const serial = ++this.tallySerial;
      for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
        if (!u.alive || u.type === 'dummy' || u.noTarget) continue;
        n++; x += u.pos.x; z += u.pos.z;
        str += (WEIGHT[u.type] || 1) * Math.max(0.25, u.hp / u.maxHp);
        if (u.type === 'cavalry' || u.type === 'busho' && u.mounted) cav++;
        else if (u.type === 'gun') gun++;
        else if (u.type === 'bow') bow++;
        else if (u.type === 'ashigaru') spear++;
        if (u.type === 'busho') lord++;
        const t = u.target;
        if (t && t.alive) {
          if (t.isStruct) { this.siege.set(t, (this.siege.get(t) || 0) + 1); continue; }
          // 狙っただけの遠い兵を交戦中に数えると、組の前進が早く止まる。
          const contact = u.sidearm || u.type !== 'gun' && u.type !== 'bow'
            ? (t.isPlayer && !u.mounted ? Math.min(u.reach, 2.6) : u.reach) + 1.2 : 14;
          if (Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < contact) {
            eng++;
            if (t.fleeing) fleeT++;
            else { fx += u.pos.x; fz += u.pos.z; fn++; }
            if (t.group) {
              const vote = this.scanState(t.group);
              if (vote.tallySerial !== serial) {
                vote.tallySerial = serial; vote.tallyCount = 0;
                tally[tallyCount++] = t.group;
              }
              vote.tallyCount++;
            }
          }
        }
      }
      if (!n) continue;
      let foe = null, fc = 0;
      for (let i = 0; i < tallyCount; i++) {
        const k = tally[i], v = this.scanStates.get(k).tallyCount;
        if (v > fc) { fc = v; foe = k; }
      }
      const kind = cav >= n * 0.5 ? 'cav' : gun >= n * 0.5 ? 'gun' : bow >= n * 0.5 ? 'bow' : 'melee';
      const h = g._face ?? g.facing;
      const s = this.scanState(g);
      s.g = s.key = g; s.team = g.team; s.n = n;
      s.c.x = x / n; s.c.z = z / n;
      s.str = str * (0.45 + Math.max(0, g.morale) / 180); s.kind = kind; s.spear = spear >= n * 0.5;
      s.missile = kind === 'gun' || kind === 'bow'; s.eng = eng; s.fleeT = fleeT;
      s.fight = fn ? s.fightPoint : null;
      if (fn) { s.fightPoint.x = fx / fn; s.fightPoint.z = fz / fn; }
      s.foe = foe; s.by.length = 0;
      s.h = h; s.f.x = Math.sin(h); s.f.z = Math.cos(h); s.hw = g.halfWidth();
      s.morale = g.morale; s.routed = g.routed || g.order === 'flee';
      s.yari = g.formation === 'yari' && (g.order === 'hold' || g.order === 'yari'); s.lord = lord > 0;
      S.set(g, s); this.SL.push(s);
    }
    // 自分の組を持たない本人も、敵から見れば一つの的
    const P = this.army.playerUnit;
    if (P && P.alive && !this.rt.squadGroups.length) {
      const s = this.scanState(P);
      s.g = null; s.key = P; s.team = P.team; s.n = 1;
      s.c.x = P.pos.x; s.c.z = P.pos.z;
      s.str = 3; s.kind = 'melee'; s.missile = false; s.eng = s.fleeT = 0;
      s.fight = s.foe = null; s.by.length = 0;
      s.h = P.heading; s.f.x = Math.sin(P.heading); s.f.z = Math.cos(P.heading);
      s.hw = 0.5; s.morale = 100; s.routed = s.yari = false; s.player = true;
      S.set(P, s); this.SL.push(s);
    }
    // どの隊がどの隊に斬りかかっているか
    for (const s of S.values()) if (s.foe && S.has(s.foe)) S.get(s.foe).by.push(s);
  }

  // 見通し（1 がふつう）：雨と霧の中では敵に気づくのが遅れる（桶狭間の雨・森部の霧）
  vis() {
    return Math.min(1 - 0.35 * Math.min(1, this.army.rain || 0), weatherSight(this.world) / 100);
  }
  // その辺りの、ある側の強さ
  strNear(team, p, r, skip) {
    let k = 0;
    for (let _a = this.SL, _k = 0, s; _k < _a.length && (s = _a[_k], true); _k++) if (s.team === team && !s.routed && s.g !== skip && !(s.g && s.g.ambush && (!s.g._ai || !s.g._ai.ambushDone)) && dist(s.c, p) < r) k += s.str;
    return k;
  }

  // ---------------- 地形 ----------------
  wet(x, z) {
    const d = this.world.def;
    if (d.paddy && d.paddy(x, z) > 0.3) return 1;
    for (const st of d.streams || []) if (distToPolyline(x, z, st.pts) < st.w * 1.4) return 1;
    const W = d.water;
    if (W && x > W.x - 1 && x < (W.x2 ?? 1e9) + 1 && this.world.heightAt(x, z) < W.level + 0.3) return 1;
    return 0;
  }
  inGrove(x, z) {
    for (const gv of this.world.def.groves || []) if (Math.hypot(x - gv.x, z - gv.z) < gv.r) return 1;
    return 0;
  }
  // 行き先の近くで、高くて乾いた所を選ぶ（射手は林の縁も好む）
  spot(p, s, sk, r = 7) {
    let best = p, bs = -Infinity;
    const h0 = this.world.heightAt(p.x, p.z);
    for (let i = -1; i < 8; i++) {
      const q = i < 0 ? p : { x: p.x + Math.sin(i * 0.785) * r, z: p.z + Math.cos(i * 0.785) * r };
      const sc = -dist(p, q) * 0.35 + (this.world.heightAt(q.x, q.z) - h0) * 1.2 * sk.terrain - this.wet(q.x, q.z) * 12 + (s.missile ? this.inGrove(q.x, q.z) * 2 : 0);
      if (sc > bs) { bs = sc; best = q; }
    }
    return best;
  }

  // ---------------- 隊ごと ----------------
  init(g) {
    const A = g._ai = { order: null, mode: null, t: Math.random() * 1.5, home: { x: g.anchor.x, z: g.anchor.z }, seekBase: g.seekRange, seekSet: null, fireSet: null, fire0: g.fire, ax: null, az: null, fset: null, f0: g.facing, formSet: null, wdCd: 0, engT: 0 };
    A.pushGoal = { x: g.anchor.x, z: g.anchor.z };
    this.walls(g, A);
    return A;
  }
  // 自分の側の柵・塀がすぐそばにあれば、城や陣の内を守る隊（遠くまで追えと言われた隊＝seekRange が大きい隊は除く）
  walls(g, A) {
    let k = 0;
    A.fort = 0;
    const hw = g.halfWidth() + 8;
    for (const st of (F73D11 ? this.f73WallsNear(g, Math.max(30, hw)) : this.army.structs)) {
      if (!st.alive || !st.seg || st.team !== g.team) continue;
      const d = Math.hypot((st.seg[0] + st.seg[2]) / 2 - g.anchor.x, (st.seg[1] + st.seg[3]) / 2 - g.anchor.z);
      if (d < 30) k++;
      if (d < hw) A.fort++;
    }
    if (F73D11 && typeof window !== 'undefined' && window.__f73d11chk) {   // 確かめ用：全部と比べた数の違い
      const c0 = performance.now(); let k2 = 0, f2 = 0; for (const st of this.army.structs) { if (!st.alive || !st.seg || st.team !== g.team) continue; const d = Math.hypot((st.seg[0] + st.seg[2]) / 2 - g.anchor.x, (st.seg[1] + st.seg[3]) / 2 - g.anchor.z); if (d < 30) k2++; if (d < hw) f2++; }
      const C = window.__f73d11chk; C.n = (C.n || 0) + 1; if (k2 !== k || f2 !== A.fort) C.bad = (C.bad || 0) + 1; C.ms = (C.ms || 0) + performance.now() - c0;
    }
    A.walled = k >= 2;   // 城や陣の塀・柵の内（持ち場の隊は向きも陣形も変えない）
    A.garrison = A.walled && (g.seekRange ?? 45) < 40;
  }

  // F73 ?f73d11：区切り（seg のある物）の真ん中の升。units.js segGrid と同じく区切りは動かない物として、表が替わった時（別の表・数・末尾）だけ入れ直す
  //   （初めは一歩ごとに入れ直していて、起こしが一歩に一隊ずつの戦＝岩村・雑賀で切より遅かった）。返すのは近くの升の区切り（条件は呼ぶ側が前と同じに見る）
  f73WallsNear(g, R) {
    const S = this.army.structs;
    let I = this._f73w;
    if (!I || I.S !== S || I.n !== S.length || I.last !== S[S.length - 1]) {
      I = this._f73w = { S, n: S.length, last: S[S.length - 1], m: new Map(), out: [] };
      for (const st of S) {
        if (!st.seg) continue;
        const cx = Math.floor((st.seg[0] + st.seg[2]) / 2 / F73W_C), cz = Math.floor((st.seg[1] + st.seg[3]) / 2 / F73W_C), k = cx * 65536 + cz;
        let a = I.m.get(k); if (!a) I.m.set(k, a = []); a.push(st);
      }
    }
    const out = I.out; out.length = 0;
    const x = g.anchor.x, z = g.anchor.z, R1 = R + 1;
    const x0 = Math.floor((x - R1) / F73W_C), x1 = Math.floor((x + R1) / F73W_C), z0 = Math.floor((z - R1) / F73W_C), z1 = Math.floor((z + R1) / F73W_C);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const a = I.m.get(cx * 65536 + cz); if (a) for (let i = 0; i < a.length; i++) out.push(a[i]); }
    return out;
  }

  controls(g) {
    if (g.noAI || g.focus || g.isPlayerSquad || g === this.rt.hostGroup) return null;
    if (g.guard && (g.order === 'hold' || g.order === 'yari')) return 'guard';
    if (scriptedAlly(g)) return null;
    if (g.ai === true) return 'full';
    if (g.order === 'attack') return 'full';
    if (g.order === 'hold' || g.order === 'yari') return 'fine';
    return null;
  }

  step(g, dt) {
    if (g._pacing) {
      if (pacingOrderActive(g, this.army) && !this.rt.over && !this.rt.flags.ending) return;
      g._pacing = null;
      for (const u of g.units) if (u._pacing) { u._pacing = null; u.moveTo = null; u.aiT = 0; }
    }
    if (g.siegeAI) return;   // 持ち場の隊は siege_ai.js（makeDefenseAI・makeAttackAI）が動かす（F4）
    const s = this.S.get(g);
    let A = g._ai;
    if (!s || g.routed || !g.count) { if (A && A.mode) this.release(g, A); return; }
    if (!A) A = this.init(g);
    // 大軍の寄せ（mass_assault.js）が要を動かす間は、この頭は手を出さない。
    if (g._massOwn) { if (A.mode) this.release(g, A); if (A.gd) this.unguard(g, A); return; }
    // 味方の持ち場の隊（塀・柵の内でも控えでも守りの隊でもない）は、戦が始まって 8 秒たち、70m 内に敵の隊が来たら自分から出て戦う
    //   （味方が何もせず突っ立って待っているように見えないように。戦の定義が g.stay = true にした隊は動かさない）
    //   11/15 K340：櫓・建物の中の守り（shironaka の interiorHold）も起こさない。三方ヶ原の家康の本陣の物見櫓（高さ15m）の二人が「攻めかかれ」に替わり、
    //   櫓から降りられずに行き先を前に立ち尽くした（act bot の「敵を前に20秒止まった」78回の半ば）
    if (g.team === (this.rt.player ? this.rt.player.u.team : 0) && g.order === 'hold' && !scriptedAlly(g) && !g.stay && !g.interiorHold && !g.guard && !g.reserve && !g.noAI && !g.isPlayerSquad && !g.holdFire && !g.focus && !g.fixed && !s.lord && g !== this.rt.hostGroup && !A.walled && !A.fort && this.rt.t > 8 && !(A.wakeT > this.rt.t)) {
      A.wakeT = this.rt.t + 1.5;
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        if (!o.g || o.team === g.team || o.routed || o.n < 2) continue;
        if (dist(o.c, s.c) < 70) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 45); this.log(g, 'wake 敵が来た、持ち場から出て戦う'); break; }
      }
    }
    // 11/6 共通（一3「見える敵は何かしている」）：敵の持ち場の隊（塀・柵の内・控え・守り・伏兵・本陣でない）は、
    //   本人が三十五m、味方の隊が四十m の内に来て六秒（開戦の守りの間と始めの二十秒は待つ）たてば、一列に突っ立たず自分から打って出る
    const PU = this.rt.player && this.rt.player.u;
    if (PU && g.team !== PU.team && g.order === 'hold' && !g.stay && !g.guard && !g.reserve && !g.noAI && !g.holdFire && !g.focus && !g.fixed && !g.ambush && !g.civ && !s.lord && g !== this.rt.hostGroup && !A.walled && !A.fort && !A.garrison &&
      this.rt.t > Math.max(20, this.rt.def?.openingSafe || 0) && !this.rt.over && !this.rt.flags?.ending && !(A.wakeT > this.rt.t)) {
      A.wakeT = this.rt.t + 1.5;
      let near = PU.alive && dist(PU.pos, s.c) < 35;
      if (!near) for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        if (!o.g || o.team !== PU.team || o.routed || o.n < (g.count <= 2 ? 1 : 2)) continue;   // K074 11/13 り：生き残り一人二人の持ち場は、味方が一人の隊でも近ければ出る
        if (dist(o.c, s.c) < 40) { near = true; break; }
      }
      A.foeNearT = near ? (A.foeNearT || 0) + 1.5 : 0;
      if (A.foeNearT >= (g.count <= 2 ? 1.5 : 6)) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 40); this.log(g, 'wake 敵が間近、持ち場から打って出る'); }
    }
    // 1/02 クラウドさ（姉川 act bot：大将の座と別に立つ『織田信長の本陣』〔将が侍で s.lord が立たない〕が、この隣の加勢で『かかれ』になり、atari の的〔百四十m 先の物見〕へ
    //   本陣の兵が川まで歩いて将が討たれた＝隊列の崩れ一位）：名が『本陣』で終わる組・g.honjin は大将の隊として加勢に引かない（?k0102hj=0 で前）
    // K645②（kaito 11/23「本陣の周りの部隊が動かず戦わない→本陣の守り以外の隊は、近くの敵や押されている味方へ自分から動いて戦う」）：
    //   持ち場の隊（筋書きが据えた stay・fixed・noAI・守り・控え・伏兵・塀や柵の内・大将の隊は除く）は、敵味方とも、八十m 内の味方の隊が
    //   斬り合いに入って三秒たてば、持ち場を出てそこへ加わる（前は敵の隊か本人が四十〜七十m に来るまで突っ立って、隣が討たれるのを見ていた）
    if (!K645_OLD && g.order === 'hold' && !scriptedAlly(g) && !(HJ0102 && (g.honjin || /本陣$/.test(g.name || ''))) && !g.stay && !g.interiorHold && !g.guard && !g.reserve && !g.noAI && !g.isPlayerSquad && !g.holdFire && !g.focus && !g.fixed && !g.ambush && !g.hidden && !g.civ && !s.lord &&
      g !== this.rt.hostGroup && !A.walled && !A.fort && !A.garrison && this.rt.t > Math.max(20, this.rt.def?.openingSafe || 0) && !this.rt.over && !this.rt.flags?.ending && !(A.helpChkT > this.rt.t)) {
      A.helpChkT = this.rt.t + 1.5;
      let pal = null;
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) if (o.g && o.g !== g && o.team === g.team && !o.routed && o.eng >= Math.max(2, o.n * 0.2) && dist(o.c, s.c) < (F93 ? 160 : 80)) { pal = o; break; }
      A.helpT = pal ? (A.helpT || 0) + 1.5 : 0;
      if (A.helpT >= 3) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 45); A.helpT = 0; this.stats.support++; this.log(g, 'help 隣の味方が斬り合っている、持ち場から出て加わる'); }
    }
    // g.ai の隊は order を 'attack' にしておく（大将の頭が中で動かす）
    //   総大将の本陣・旗本（大将のいる隊・fixed の隊）は持ち場のまま（開戦すぐに前線へ出て本人を追い回した。一2・11/6 淀の野の頼み）
    if (g.ai === true && !g.noAI && !g.fixed && !s.lord && g.order !== 'attack' && g.order !== 'flee' && !g.focus) { g.order = 'attack'; A.order = 'attack'; }
    const ctl = this.controls(g);
    // 戦の定義が下知を変えた：大将の頭は手を引き、新しい下知の中身を覚え直す
    if (A.order !== g.order) {
      if (A.order !== null && g.ambush) A.ambushDone = true;
      if (A.mode) this.release(g, A);
      if (A.gd) this.unguard(g, A);
      A.order = g.order; A.ctl = ctl;
      A.home = { x: g.anchor.x, z: g.anchor.z };
      A.seekBase = g.seekRange; A.fire0 = g.fire; A.f0 = g.facing; A.fset = null; A.spot = null; A.sallied = false; A.waitT = 0;
      this.walls(g, A);
      A.t = Math.min(A.t, 0.6 + Math.random());
    }
    A.ctl = ctl;
    if (!ctl) { if (A.mode) this.release(g, A); if (A.gd) this.unguard(g, A); A.ambushWait = false; return; }
    // 戦の定義が中身を変えたか（seekRange・fire・anchor）
    if (A.seekSet !== null && g.seekRange !== A.seekSet) { if (A.ambushWait) A.ambushDone = true; A.seekBase = g.seekRange; A.seekSet = null; this.drop(g, A); }
    if (A.seekSet === null) A.seekBase = g.seekRange;
    if (A.fireSet !== null && g.fire !== A.fireSet) { if (A.ambushWait) { A.ambushDone = true; this.drop(g, A); } A.fire0 = g.fire; A.fireSet = null; }
    if (A.fireSet === null) A.fire0 = g.fire;
    if (ctl === 'full' && A.ax !== null && (Math.abs(g.anchor.x - A.ax) > 1e-4 || Math.abs(g.anchor.z - A.az) > 1e-4)) {
      A.home = { x: g.anchor.x, z: g.anchor.z }; A.spot = null; if (A.ambushWait) A.ambushDone = true; this.drop(g, A);
    }
    if (A.ambushWait && A.ax !== null && (Math.abs(g.anchor.x - A.ax) > 1e-4 || Math.abs(g.anchor.z - A.az) > 1e-4)) {
      A.ambushDone = true; this.drop(g, A);
    }
    const sk = this.skillOf(g.team);
    A.t -= dt;
    if (this.waitAmbush(g, A, s, dt)) return;
    if (ctl === 'guard') { this.guard(g, A, s, sk, dt); return; }
    if (ctl === 'fine') {
      if (A.t <= 0) { A.t = sk.think * 0.6 * (0.8 + Math.random() * 0.4); this.fine(g, A, s, sk); }
      return;
    }
    // 斬り合っている間（騎馬の入れ替わりに使う）
    A.engT = s.eng >= Math.max(2, s.n * 0.3) ? A.engT + dt : Math.max(0, A.engT - dt * 2);
    if (A.t <= 0 || (A.arrived && A.mode && this.rt.t > (A.arrCd || 0))) {
      // 士気が落ちた隊ほど判断が遅れる（崩れかけの「ためらい」）
      A.t = sk.think * (0.8 + Math.random() * 0.4) * (g.morale < 40 ? 1.7 : g.morale < 60 ? 1.25 : 1);
      A.arrived = false; A.arrCd = this.rt.t + 0.6;
      this.decide(g, A, s, sk);
    }
    this.move(g, A, s, dt);
  }

  // 伏兵の見張りは半秒に一度。人数・士気・火力は変えず、近くで見つかった時だけ解く。
  waitAmbush(g, A, s, dt) {
    if (!g.ambush || A.ambushDone || !this.tactics(g, 'ambush') || g.guard || (g.order !== 'hold' && g.order !== 'attack' && g.order !== 'yari')) {
      if (A.ambushWait) this.release(g, A);
      A.ambushWait = false; return false;
    }
    A.ambushT = (A.ambushT || 0) - dt;
    if (A.ambushT <= 0) {
      A.ambushT = 0.5;
      let seen = s.eng > 0 || A.ambushN !== undefined && s.n < A.ambushN;
      A.ambushN = s.n;
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        const range = g.ambushRange ?? 10 * this.style.ambush;
        if (o.team !== g.team && !o.routed && dist(o.c, s.c) < Math.max(3, range) * this.vis() + o.hw) { seen = true; break; }
      }
      if (seen) {
        A.ambushDone = true; A.ambushWait = false; this.release(g, A);
        for (const u of g.units) u._crouch = false;
        A.t = 0; this.log(g, '伏兵が敵を迎える'); return false;
      }
    }
    if (!A.ambushWait) {
      this.release(g, A); this.seek(g, A, 2); this.hold(g, A, true);
      A.mode = 'ambush'; A.ambushWait = true;
    }
    A.ax = g.anchor.x; A.az = g.anchor.z;
    return true;
  }

  // 手を引く：借りていた seekRange・fire を戻す
  release(g, A) {
    if (A.seekSet !== null && g.seekRange === A.seekSet) g.seekRange = A.seekBase;
    if (A.fireSet !== null && g.fire === A.fireSet) g.fire = A.fire0;
    A.seekSet = null; A.fireSet = null;
    A.mode = null; A.goal = null; A.ax = null; A.tg = null; A.ambushWait = false; A.discipline = false;
  }
  drop(g, A) { this.release(g, A); }
  seek(g, A, v) {
    if (v === null) { if (A.seekSet !== null && g.seekRange === A.seekSet) g.seekRange = A.seekBase; A.seekSet = null; return; }
    if (A.seekSet === null) A.seekBase = g.seekRange;
    g.seekRange = v; A.seekSet = v;
  }
  hold(g, A, on) {
    // 射手が動く間は撃つのをやめる（撃ち始めると足が止まるので）
    if (on) { if (A.fireSet === null) A.fire0 = g.fire; if (A.fire0 === false) return; g.fire = false; A.fireSet = false; }
    else if (A.fireSet !== null) { if (g.fire === A.fireSet) g.fire = A.fire0; A.fireSet = null; }
  }
  setMode(g, A, mode, goal, spd, o = {}) {
    A.discipline = false;
    A.mode = mode; A.goal = goal; A.spd = spd; A.modeT = this.rt.t; A.tg = o.tg || null; A.stuckT = 0; A.last = null;
    A.until = o.until ?? this.rt.t + 30;
    this.seek(g, A, o.seek ?? null);
    this.hold(g, A, !!o.noFire);
  }

  // ---------------- 持ち場を守る隊：向きと槍衾だけ ----------------
  fine(g, A, s, sk) {
    const t = this.rt.t;
    // 戦の定義が向きを変えたら、それを元の向きとして覚える
    if (A.fset === null || Math.abs(g.facing - A.fset) > 1e-5) { A.f0 = g.facing; A.fset = null; }
    let near = null, nd = Infinity, cav = null, cd = Infinity;
    for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o.team === g.team || o.routed) continue;
      const d = dist(o.c, s.c);
      if (d < nd) { nd = d; near = o; }
      if (o.kind === 'cav' && d < cd) { cd = d; cav = o; }
    }
    // 向き：斬り合っていなければ、近づく敵へ向き直る（元の向きから大きくは外さない。柵や塀の内の隊はそのまま）
    if (!A.fort && !A.walled && s.eng < s.n * 0.25 && s.n >= 3) {
      if (near && nd < (s.missile ? 70 : 60)) {
        const lim = nd < 22 ? 1.5 : 0.6;
        const want = A.f0 + Math.max(-lim, Math.min(lim, angleDiff(A.f0, ang(s.c, near.c))));
        if (Math.abs(angleDiff(g.facing, want)) > 0.12) { g.facing = want; A.fset = want; }
      } else if (A.fset !== null && Math.abs(angleDiff(g.facing, A.f0)) > 0.01) { g.facing = A.f0; A.fset = A.f0; }
    }
    // 槍衾：騎馬が寄せてくれば、槍の隊は穂先を揃えて構える
    if (s.spear && !A.fort && !A.walled && g.formation === 'line' && cav && cd < 48 && (A.cavD === undefined || cd < A.cavD - 1)) {
      A.form0 = g.formation; g.formation = 'yari'; A.formSet = 'yari'; A.braceT = t; g.yariKneel = true;
      this.stats.brace++; this.log(g, 'brace 騎馬に槍衾');
    }
    if (A.formSet && g.formation !== A.formSet) A.formSet = null;   // 戦の定義が陣形を変えた
    if (A.formSet && (!cav || cd > 70) && t - A.braceT > 15) { g.formation = A.form0; A.formSet = null; g.yariKneel = false; }
    else if (A.formSet && cav && cd < 70) A.braceT = t;
    A.cavD = cav ? cd : undefined;
  }

  // ---------------- 守る隊（本陣の旗本など）：寄る敵を迎え撃ち、離れたら持ち場へ ----------------
  guard(g, A, s, sk, dt) {
    const rt = this.rt, t = rt.t;
    let G = A.gd;
    if (!G) G = A.gd = { home: { x: g.anchor.x, z: g.anchor.z }, f0: g.facing, aggro0: g.aggro, form0: g.formation, on: false, seen: -99, goal: null, ax: null, az: null, aggroSet: null, fSet: null, formSet: null, t: 0 };
    // 戦の定義が持ち場・向き・間合い・陣形を変えたら、それを元として覚え直す
    if (G.ax !== null && (Math.abs(g.anchor.x - G.ax) > 1e-3 || Math.abs(g.anchor.z - G.az) > 1e-3)) { G.home = { x: g.anchor.x, z: g.anchor.z }; G.goal = null; }
    if (G.aggroSet !== null && g.aggro !== G.aggroSet) { G.aggro0 = g.aggro; G.aggroSet = null; }
    if (G.fSet !== null && Math.abs(g.facing - G.fSet) > 1e-5) { G.f0 = g.facing; G.fSet = null; }
    if (G.formSet && g.formation !== G.formSet) { G.form0 = g.formation; G.formSet = null; }
    if (G.fSet === null) G.f0 = g.facing;
    if (G.aggroSet === null) G.aggro0 = g.aggro;
    G.t -= dt;
    if (G.t <= 0) {
      G.t = 0.35 + Math.random() * 0.3;
      const sight = (g.guardSight || 55) * this.vis(), leash = g.guardLeash || 26;
      // 見える所（気づいた後は、声と足音で少し遠くまで）にいる敵。逃げる者は追わない
      const foe = this.army.nearestEnemy({ pos: { x: s.c.x, z: s.c.z }, team: g.team }, G.on ? sight * 1.25 : G.alertT > t ? sight * 1.5 : sight, (o) => !o.fleeing && o.type !== 'dummy');
      // 打たれた（兵が減った）のも気づくきっかけ
      const hurt = G.n0 !== undefined && s.n < G.n0;
      G.n0 = s.n;
      if (foe || (hurt && G.on)) G.seen = t;
      if (foe && !G.on) {
        G.on = true; g.guardOn = true;
        this.stats.alarm = (this.stats.alarm || 0) + 1;
        this.log(g, `guard 敵に気づく（${Math.round(dist(s.c, foe.pos))}m）、構えて向き直る`);
        this.army.play('eshout', s.c, 1.2);
        this.alarm(g, foe);
      }
      if (G.on && foe) {
        // 本陣の危険には既存の手の空いた一隊だけを呼ぶ。兵は増やさず、連続では呼ばない。
        if (s.lord && sk.relieve && this.tactics(g, 'reinforce') && dist(G.home, foe.pos) < 30 && t >= (A.helpCd || 0)) {
          const threat = this.S.get(foe.group) || this.S.get(foe);
          const relief = threat && this.findRelief(g, threat);
          if (relief) { this.callRelief(g, threat, relief); A.helpCd = t + 30; this.log(g, '本陣へ援兵を呼ぶ'); }
        }
        const fd = dist(G.home, foe.pos), a = ang(G.home, foe.pos);
        // 向き直る
        const want = ang(s.c, foe.pos);
        // 11/18 長篠城の持ち主（act bot 156秒：塀に付いて守る槍の組5人が塀ぎわ (19,-24) で重なる★★）：塀に付く組（g.wallGuard）が
        //   塀の内へ入った敵へ向き直ると、後ろの段の持ち場が塀の向こう（外）へ回り、皆が塀に押し付けられて重なった→並びの向きは塀の外のまま（兵は一人ずつ敵へ向く）
        if (!g.wallGuard && Math.abs(angleDiff(g.facing, want)) > 0.12) { g.facing = want; G.fSet = want; }
        // 大将のいる旗本（射手でない隊）は、敵が 35m まで来れば大将を囲む円陣を組み、打って出ずに守り抜く（g.noRing で止める）
        const ring = s.lord && !s.missile && !g.noRing && s.n >= 6 && (fd < 35 || G.formSet === 'ring' && fd < 60);
        if (ring && g.formation !== 'ring') { if (!G.formSet) G.form0 = g.formation; g.formation = 'ring'; G.formSet = 'ring'; G.goal = { ...G.home }; this.log(g, 'guard 大将を囲んで円陣'); }
        else if (!ring && G.formSet === 'ring' && g.formation === 'ring') { g.formation = G.form0; G.formSet = null; }
        // 槍の隊は穂先を揃える
        if (!ring && s.spear && fd < 45 && g.formation !== 'yari') { if (!G.formSet) G.form0 = g.formation; g.formation = 'yari'; G.formSet = 'yari'; }
        // 侍・槍は打って出る（持ち場から leash m まで）。射手はその場で撃つ
        if (ring) { /* 円陣の間は持ち場を動かない */ }
        else if (!s.missile && fd < leash + 22) {
          const k = Math.max(0, Math.min(leash, fd - 3));
          G.goal = { x: G.home.x + Math.sin(a) * k, z: G.home.z + Math.cos(a) * k };
          const ag = Math.max(G.aggro0, 14);
          if (g.aggro !== ag) { g.aggro = ag; G.aggroSet = ag; }
        } else if (s.missile) {
          G.goal = null;
          if (g.fire === false && A.fire0 !== false) g.fire = true;
        }
      } else if (G.on && t - G.seen > 4) {
        // 敵が去った：持ち場へ戻り、元の構えに
        G.on = false; g.guardOn = false; G.goal = { ...G.home }; G.back = true; G.alertT = 0;
        if (G.aggroSet !== null && g.aggro === G.aggroSet) g.aggro = G.aggro0;
        G.aggroSet = null;
        this.log(g, 'guard 敵が去った、持ち場へ戻る');
      }
      if (!G.on && G.formSet && t - G.seen > 12) { if (g.formation === G.formSet) g.formation = G.form0; G.formSet = null; }
      if (!G.on && G.fSet !== null && !G.goal && t - G.seen > 6) { g.facing = G.f0; G.fSet = null; }
    }
    // 要を行き先へ動かす（兵が遅れていれば待つ）
    if (G.goal) {
      const dx = G.goal.x - g.anchor.x, dz = G.goal.z - g.anchor.z, d = Math.hypot(dx, dz);
      if (d > 0.3) {
        let sp = Math.max(2.4, g.speed * 1.2);
        if (dist(s.c, g.anchor) > s.hw + 6) sp *= 0.3;
        const k = Math.min(d, sp * dt);
        g.anchor = { x: g.anchor.x + dx / d * k, z: g.anchor.z + dz / d * k };
      } else if (G.back) { G.goal = null; G.back = false; }
      G.ax = g.anchor.x; G.az = g.anchor.z;
    } else { G.ax = g.anchor.x; G.az = g.anchor.z; }
  }
  // 使番：まわりの同じ側の守る隊・持ち場の隊へ知らせる（向き直らせ、守る隊は構えさせる）
  alarm(g, foe) {
    for (const h of this.army.groups) {
      if (h === g || h.team !== g.team || !h.count || h.routed || h.isPlayerSquad) continue;
      const c = h.anchor;
      if (dist(c, g.anchor) > 90) continue;
      const B = h._ai;
      if (h.guard && B && B.gd && !B.gd.on) { B.gd.t = Math.min(B.gd.t, 0.5 + Math.random()); B.gd.alertT = this.rt.t + 20; }
    }
    this.log(g, '使番が走る');
  }
  unguard(g, A) {
    const G = A.gd;
    if (G.aggroSet !== null && g.aggro === G.aggroSet) g.aggro = G.aggro0;
    if (G.formSet && g.formation === G.formSet) g.formation = G.form0;
    g.guardOn = false;
    A.gd = null;
  }

  // ---------------- 任された隊：数秒ごとの判断 ----------------
  decide(g, A, s, sk) {
    const rt = this.rt, t = rt.t;
    // 上役の下知：味方の隊が判断する折に、たまに短い指図を挟む（数十秒おき。語り・台詞の最中は出さない）
    // 11/21 K365 クラウド34：本能寺の前夜・目覚めの章（戦の前）は上役の下知を挟まない（157秒『怪我人を後ろへ』が明智の来る前に出ていた）
    if (g.team === 0 && !rt.over && rt.bark && !rt.flags?.beforeWar && rt.flags?.k15stage !== 'zenya' && rt.flags?.k15stage !== 'shizuka' && Math.random() < 0.15 && (rt.orderLineT ?? -99) + 30 + Math.random() * 20 < t && (!rt.hud || rt.hud.subQ.length === 0)) {
      rt.orderLineT = t;
      rt.bark(pickLine(rt, 'order', 'ally'));
    }
    const base = A.seekBase || 30;
    let aware = (A.garrison ? 42 : Math.max(55, base * 1.5)) * this.vis();
    let leash = A.garrison ? 16 : Math.max(45, base * 1.3);
    // 遊び手の側の「かかれ」（order が attack）の隊は、持ち場に縛らない：持ち場を今いる所へ寄せ続け、遠くの敵まで寄って戦う
    //   （かかれの号令や乱戦の段で、持ち場の近くに縛られて 20 秒も動かないように。塀の内の城兵・守りの隊・控えは除く。合戦の前線で替えた「備の兵」は含める）
    const loose = g.order === 'attack' && g.team === (rt.player ? rt.player.u.team : 0) && !A.garrison && (!g.guard || g.clashSide) && !g.reserve && !g.isPlayerSquad;
    if (loose) { leash = Math.max(leash, 120); aware = Math.max(aware, 100 * this.vis()); A.home = { x: s.c.x, z: s.c.z }; if (A.spot && !(A.pressT > t - 12) && dist(A.spot, s.c) > 12) A.spot = null; }
    const foes = this.foes;
    let foeCount = 0;
    for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o.team === g.team || o.routed) continue;
      const d = dist(o.c, s.c);
      if (d >= aware + o.hw || dist(o.c, A.home) >= leash + base) continue;
      // 閉じた木戸や塀の内へ、槍・刀の隊を寄せない。射手は塀越しに射られる。
      if (!s.missile && this.army.wallBetween(s.c, g.team, o.c)) continue;
      const q = this.foePool[foeCount];
      q.o = o; q.d = d;
      foes[foeCount++] = q;
    }
    // 毎回空にして伸ばさず、候補数が同じ時は配列の格納場所も保つ。
    foes.length = foeCount;
    // 城兵：寄せ手が崩れかけていれば打って出る
    if (A.garrison) {
      let near = 0, weak = true;
      for (const q of foes) if (q.d < 60) { near++; if (!(q.o.morale < 35)) weak = false; }
      const sally = near > 0 && (weak || this.strNear(1 - g.team, s.c, 45) < s.str * 0.45);
      if (sally) { leash = 60; if (!A.sallied) { A.sallied = true; this.stats.sally++; this.log(g, 'sally 寄せ手が崩れた、打って出る'); } }
    }

    // --- 続けている動き ---
    if (A.mode === 'rally') {
      if ((g.morale >= 52 && t - A.modeT >= 4 && lagOf(s, g) < s.hw + 3) || t - A.modeT > 25 || s.eng >= s.n * 0.3) { this.release(g, A); }
      else return;
    }
    if (A.mode === 'handoff') { if (!this.handoff(g, A, s, sk)) return; }
    if (A.mode === 'withdraw' && !A.arrivedW) return;
    // 立て直し：騎馬は隊の形に並び直すまで（3〜9 秒）次の突撃に入らない。並ぶ間は敵へ向き直る
    if (A.mode === 'reform') {
      if (s.fight === null && s.eng < 2 && (t - A.modeT < 3 || (t - A.modeT < 9 && lagOf(s, g) > s.hw * 0.35 + 2))) {
        const o = A.tg && this.S.get(A.tg);
        if (o) g.facing = ang(s.c, o.c);
        return;
      }
      this.release(g, A);
    }
    if (A.mode === 'disengage' && t - A.modeT < 5) return;

    // 数で大きく負けた隊は、士気が崩れる前に一度だけ近くの味方へ退く。
    // 最初の戦・やさしい難しさ・城兵は従来どおり。退く回数は既存の上限を使う。
    if (this.tactics(g, 'withdraw') && sk.withdraw && !A.garrison && !g.reserve && s.n >= 4 && g.morale < 65 && t > A.wdCd && (A.wdN || 0) < sk.withdraw) {
      let enemyN = 0, friendN = 0, enemyStr = 0, friendStr = 0, nearest = null, nd = 28;
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        if (o.routed || (o.g && o.g.ambush && (!o.g._ai || !o.g._ai.ambushDone)) || dist(o.c, s.c) > 28) continue;
        if (o.team === g.team) { friendN += o.n; friendStr += o.str; }
        else { enemyN += o.n; enemyStr += o.str; const d = dist(o.c, s.c); if (d < nd) { nd = d; nearest = o; } }
      }
      if (nearest && (enemyN > friendN * this.style.withdraw || enemyStr > friendStr * this.style.withdraw)) {
        const fc = this.friendCentroid(g, s.c, 60);
        if (fc && dist(fc, nearest.c) > nd + 4) {
          const away = this.away(s.c, nearest.c);
          const q = this.spot({ x: s.c.x + away.x * 14, z: s.c.z + away.z * 14 }, s, sk, 4);
          if (this.wet(q.x, q.z) || this.army.wallBetween(s.c, g.team, q) || dist(q, A.home) > leash + base) return this.engage(g, A, s, nearest);
          A.wdCd = t + 45; A.arrivedW = false; A.wdN = (A.wdN || 0) + 1;
          this.setMode(g, A, 'withdraw', q, g.speed * 1.2, { seek: 2, noFire: s.missile, until: t + 16 });
          A.discipline = true;
          this.stats.withdraw++; this.log(g, '数で押された、味方の前へ退く'); return;
        }
      }
    }

    // --- 崩れかけ：下がって立て直し、控えを呼ぶ ---
    if (this.allowed(g, 'withdraw') && sk.withdraw && !A.garrison && g.morale < 38 && s.eng >= s.n * 0.25 && t > A.wdCd && s.n >= 3 && (A.wdN || 0) < sk.withdraw) {
      const foeS = s.by[0] || (s.foe && this.S.get(s.foe));
      const press = this.strNear(1 - g.team, s.c, 20);
      // 代わりに出る控えがいる時だけ下がる（いなければ踏みとどまって戦う）
      const relief = foeS && press > s.str * 0.8 && sk.relieve && this.allowed(g, 'reinforce') ? this.findRelief(g, foeS) : null;
      if (relief) {
        // 戦線の交代：まず控えを呼び、控えが後ろに来るまでは踏みとどまる（handoff）。来たら控えの後ろへ抜ける
        A.wdCd = t + 45; A.arrivedW = false; A.wdN = (A.wdN || 0) + 1;
        A.relief = relief; A.wdFoe = foeS.key;
        this.setMode(g, A, 'handoff', null, 0, { until: t + 14 });
        this.log(g, `handoff 士気${Math.round(g.morale)}、控えを呼んで交代を待つ`);
        this.callRelief(g, foeS, relief);
        return;
      }
      // 控えがいない：押し負けがはっきりしていて、後ろに味方の隊がいれば、味方の方へ下がって並び直す（ひとりで溶けずに立て直す）
      if (foeS && press > s.str * 1.3 && g.morale < 32 && !g.reserve) {
        const fc = this.friendCentroid(g, s.c, 70);
        if (fc && dist(fc, foeS.c) > dist(s.c, foeS.c) - 4) {
          const away = this.away(s.c, foeS.c);
          const q = this.spot({ x: (s.c.x + away.x * 18) * 0.6 + fc.x * 0.4, z: (s.c.z + away.z * 18) * 0.6 + fc.z * 0.4 }, s, sk, 6);
          A.wdCd = t + 45; A.arrivedW = false; A.wdN = (A.wdN || 0) + 1;
          this.setMode(g, A, 'withdraw', q, Math.max(3.2, g.speed * 1.35), { seek: 2, noFire: s.missile, until: t + 18 });
          A.discipline = this.tactics(g, 'withdraw');
          this.stats.fallback++; this.log(g, `fallback 士気${Math.round(g.morale)}、味方の方へ下がって立て直す`);
          return;
        }
      }
    }

    // --- 城兵：破れ目と取り付かれた門へ ---
    if (A.garrison && leash < 60) {
      const br = this.breach(g, A, s);
      if (br) {
        this.setMode(g, A, 'breach', br, Math.max(2.8, g.speed * 1.3), { until: t + 20 });
        // 破れ目には槍の隊が槍衾を組んで塞ぐ
        if (br.broken && s.spear && g.formation === 'line' && !A.brSet) { A.brForm = g.formation; g.formation = 'yari'; A.brSet = 'yari'; }
        return;
      }
    }
    // 破れ目の守りを終えたら、元の陣形へ（戦の定義が陣形を変えていたら、そちらを正とする）
    if (A.brSet) { if (g.formation === A.brSet) g.formation = A.brForm; A.brSet = null; }

    // --- 深追いしない：逃げる敵を追って持ち場から離れすぎたら戻る ---
    const far = dist(s.c, A.home);
    if (far > leash + base * 0.5 && (!foes.length || (s.eng > 0 && s.fleeT >= s.eng * 0.6))) {
      if (A.mode === 'return') return;
      this.setMode(g, A, 'return', this.spot(A.home, s, sk), g.speed * 1.2, { seek: 4, noFire: s.missile, until: t + 30 });
      this.log(g, 'return 深追いせず戻る');
      return;
    }

    // --- 控えを呼ばれて出ている ---
    if (A.mode === 'relieve' && A.tg && this.S.has(A.tg) && t < A.until) {
      const foe = this.S.get(A.tg);
      if (s.missile || !this.army.wallBetween(s.c, g.team, foe.c)) { this.approach(g, A, s, sk, foe, 'relieve'); return; }
      this.release(g, A); // 助太刀の相手が木戸の内へ退いたら、外の敵を選び直す。
    }

    // --- 崩れた隊を追う：騎馬と、元気な槍・侍の隊は、逃げる敵の隊を少しの間だけ追い討つ（持ち場から離れすぎれば上の「戻る」が効く） ---
    if (A.mode === 'pursue') {
      const o = A.tg && this.S.get(A.tg);
      if (!g.noPursue && o && o.routed && t < A.until && s.eng < s.n * 0.5 &&
          !this.army.wallBetween(s.c, g.team, o.c) && !foes.some((q) => q.d < 14 && !q.o.routed)) return;
      this.release(g, A); A.pursueCd = t + 20;
    }
    if (this.pursue(g, A, s, sk, foes, leash)) return;
    if (s.missile) return this.missile(g, A, s, sk, foes);
    if (s.kind === 'cav') return this.cavalry(g, A, s, sk, foes);
    return this.melee(g, A, s, sk, foes);
  }

  // 戦線の交代：呼んだ控えが自分の後ろ（隊の幅＋12m）まで来るか、12 秒たてば、控えの後ろへ抜けて下がる。
  //   false＝この判断はここまで（待つ・下がり始めた）、true＝控えが来られなくなった（ふつうの判断へ）
  handoff(g, A, s, sk) {
    const t = this.rt.t;
    const R = A.relief && this.S.get(A.relief), foeS = A.wdFoe && this.S.get(A.wdFoe);
    if (!R || R.routed || !foeS || foeS.routed) { this.release(g, A); A.relief = null; return true; }
    const close = dist(R.c, s.c) < s.hw + 12;
    if (!close && t - A.modeT < 11) return false;
    const away = this.away(s.c, foeS.c);
    // 控えの隊の後ろ 14m（控えがまだ遠ければ、自分の後ろ 22m と控えの所の間）
    const base = close ? R.c : { x: (s.c.x + R.c.x) / 2, z: (s.c.z + R.c.z) / 2 };
    let q = { x: base.x + away.x * 14, z: base.z + away.z * 14 };
    if (dist(q, s.c) < 16) q = { x: s.c.x + away.x * 22, z: s.c.z + away.z * 22 };
    q = this.spot(q, s, sk, 6);
    A.relief = null;
    this.setMode(g, A, 'withdraw', q, Math.max(3.4, g.speed * 1.4), { seek: 2, noFire: s.missile, until: t + 20 });
    A.discipline = this.tactics(g, 'withdraw');
    this.stats.withdraw++; this.log(g, `withdraw ${close ? '控えと入れ替わって' : '控えを待たずに'}下がる`);
    return false;
  }

  // 鉄砲・弓：間合いを保ち、寄られたら味方の後ろへ、射界に味方がいれば横へずれる
  missile(g, A, s, sk, foes) {
    const t = this.rt.t;
    const range = s.kind === 'gun' ? 50 : 32 * (1 - 0.35 * (this.army.rain || 0));   // 鉄砲隊が構える間合い＝よく当たる距離（史実の目安50m）。届くだけの遠間は各自が機を見て撃つ（army_think.js）
    let tgt = null, td = Infinity, melee = null, md = Infinity;
    for (const { o, d } of foes) {
      if (d < td) { td = d; tgt = o; }
      if (!o.missile && d < md) { md = d; melee = o; }
    }
    if (!tgt) return this.idle(g, A, s, sk);
    // 寄られた：味方の槍の後ろへ下がる（斬り合いの最中は下がれない）
    if (this.allowed(g, 'withdraw') && melee && md < (s.kind === 'gun' ? 16 : 12) + melee.hw && s.eng < s.n * 0.4 && t > (A.skCd || 0)) {
      // 弓は下がる前に、そろえて最後の一矢を放つ（2.4 秒待ってから下がる）
      if (s.kind === 'bow' && g.fire !== false && !(A.lastShot > t - 6)) { A.lastShot = t + 2.4; g.bowT = this.army.time; g.lastVolley = this.army.time; return; }
      if (A.lastShot > t) return;
      const fr = this.shield(g, s, melee);
      const away = this.away(s.c, melee.c);
      const q = fr ? { x: fr.c.x - fr.f.x * (fr.hw * 0.3 + 9), z: fr.c.z - fr.f.z * (fr.hw * 0.3 + 9) } : { x: s.c.x + away.x * 18, z: s.c.z + away.z * 18 };
      A.skCd = t + 14;
      this.setMode(g, A, 'skirmish', this.spot(q, s, sk, 5), 3.8, { seek: 3, noFire: true, until: t + 12 });
      this.log(g, `skirmish 寄られた、${fr ? '味方の後ろへ' : '下がる'}`);
      return;
    }
    // 射界に味方：横へずれて撃てる所へ
    if (sk.lane && td < range * 1.15 && t > (A.laneCd || 0) && this.blocked(s, tgt)) {
      const r = { x: Math.cos(ang(s.c, tgt.c)), z: -Math.sin(ang(s.c, tgt.c)) };
      let best = null;
      for (const k of [10, -10, 16, -16]) {
        const q = { x: s.c.x + r.x * k, z: s.c.z + r.z * k };
        if (!this.blocked({ ...s, c: q }, tgt) && !this.wet(q.x, q.z)) { best = q; break; }
      }
      A.laneCd = t + 9;
      if (best) {
        this.setMode(g, A, 'lane', best, 3.2, { seek: 3, noFire: true, until: t + 10 });
        this.stats.lane++; this.log(g, 'lane 射界の味方を避けて横へ');
        return;
      }
    }
    // 撃てる所にいるつもりでも、兵のだれも的を持たない（隊の端の兵には遠い・塀や柵の陰）が 2 度続けば、もっと寄る
    //   （「放て」を待つ一斉射の組＝holdFire は、その場で待つ）
    if (g.holdFire) { this.release(g, A); g.facing = ang(s.c, tgt.c); return; }
    // 柵・塀の内を守る鉄砲・弓は、持ち場を出て射程の外まで詰め寄らない（出ると柵に阻まれて 20 秒も動けなくなる）。
    //   射程に入るまで、その場で敵を待つ（ただし「かかれ」で攻めに回った組は、柵の内でも詰め寄ってよい＝停まりきりにならない）
    if ((A.walled || A.fort) && g.order !== 'attack') { this.release(g, A); g.facing = ang(s.c, tgt.c); return; }
    const aimless = td <= range * 0.95 && !g.units.some((u) => u.alive && (u.target || u.atk));
    A.aimless = aimless ? (A.aimless || 0) + 1 : 0;
    // 間合いの外：撃てる所まで寄る（高い所を選ぶ）
    if (td > range * 0.8 || A.aimless >= 2) {
      const r = A.aimless >= 2 ? Math.max(12, range * 0.45) : range * 0.7;
      if (A.aimless >= 2) A.aimless = 0;
      const a = ang(tgt.c, s.c);
      const q = this.spot({ x: tgt.c.x + Math.sin(a) * r, z: tgt.c.z + Math.cos(a) * r }, s, sk, 6);
      this.setMode(g, A, 'approach', q, g.speed, { tg: tgt.key, until: t + 25 });
      return;
    }
    // 撃てる所にいる：その場で撃つ（向きを敵へ）
    this.release(g, A);
    g.facing = ang(s.c, tgt.c);
  }

  // 騎馬：槍衾の正面を避け、横か後ろへ回ってから突く。長く斬り合えば離れて立て直す
  cavalry(g, A, s, sk, foes) {
    const t = this.rt.t;
    if (this.allowed(g, 'withdraw') && sk.cycle && A.engT > sk.cycle && s.eng > 0) {
      const foeS = s.foe && this.S.get(s.foe);
      if (foeS) {
        const away = this.away(s.c, foeS.c);
        const side = A.side || 1;
        const q = { x: s.c.x + away.x * 26 - away.z * side * 8, z: s.c.z + away.z * 26 + away.x * side * 8 };
        A.engT = 0;
        this.setMode(g, A, 'disengage', q, 7, { seek: 2, until: t + 8 });
        this.stats.cycle++; this.log(g, 'cycle 駆け抜けて離れ、立て直す');
        return;
      }
    }
    if (A.mode === 'disengage') { const tg0 = A.tg || s.foe; this.setMode(g, A, 'reform', null, 0, { seek: 5, until: t + 9.5, tg: tg0 }); return; }
    if (s.eng >= s.n * 0.3) return this.engage(g, A, s);
    // 回り込みの途中なら、的を替えずに回り切る
    const cur = this.allowed(g, 'flank') && A.mode === 'flank' && A.tg && this.S.get(A.tg);
    if (cur && !cur.routed) return this.flank(g, A, s, sk, cur, 'cav');
    const tgt = this.pick(g, s, sk, foes, true);
    if (!tgt) return this.idle(g, A, s, sk);
    if (this.allowed(g, 'flank') && Math.random() < sk.cavFlank * (this.tactics(g, 'flank') ? this.style.flank : 1)) return this.flank(g, A, s, sk, tgt, 'cav');
    this.approach(g, A, s, sk, tgt, 'approach');
  }

  // 槍・侍：横隊で押し合い、崩れた所へ詰める。手が空けば、味方と斬り合う敵の横へ回る
  melee(g, A, s, sk, foes) {
    if (s.eng >= s.n * 0.3) { if (A.yAdv) { A.yAdv = false; if (g.formation === 'yari') g.formation = 'line'; } return this.engage(g, A, s); }
    // 徒も回り始めた翼を途中で捨てない。敵の下知が変われば step で手を引く。
    const cur = this.allowed(g, 'flank') && A.mode === 'flank' && A.tg && this.S.get(A.tg);
    if (cur && !cur.routed && this.rt.t < A.until) return this.flank(g, A, s, sk, cur, 'foot');
    if (g.reserve && !foes.some((q) => q.d < (A.seekBase || 20) * 0.6)) return this.idle(g, A, s, sk);
    // 鉄砲・弓の前に出て盾になる：敵の徒が味方の射手へ寄ってくる間は、射手の 10m 前に並んで待ち、撃ち終えた敵が 18m まで来たら槍で出る
    if (sk.smart && !g.reserve && s.n >= 5) {
      const sc = this.screen(g, s, foes);
      if (sc) {
        A.scr = sc.key;
        if (dist(s.c, sc.at) < 5 && foes.length) { let o = foes[0]; for (const q of foes) if (q.d < o.d) o = q; g.facing = ang(s.c, o.o.c); }
        if (A.mode !== 'screen' || dist(A.goal, sc.at) > 3) { this.setMode(g, A, 'screen', sc.at, Math.max(2.6, g.speed * 1.2), { until: this.rt.t + 15 }); this.log(g, 'screen 射手の前に出て盾になる'); }
        return;
      }
      A.scr = null;
    }
    const tgt = this.pick(g, s, sk, foes, false);
    if (!tgt) return this.idle(g, A, s, sk);
    // 味方と斬り合っている敵なら、横へ回る（こちらが正面にいない時だけ回り道になる）
    // この辺りで数が大きく勝っていれば、手の空いた隊はみな横へ回って包み込む
    const envelop = this.allowed(g, 'flank') && sk.smart && tgt.by.length && !tgt.player && !(tgt.g && tgt.g.isPlayerSquad) && this.strNear(g.team, tgt.c, 40) > this.strNear(1 - g.team, tgt.c, 40) * 1.7;
    if (envelop && s.n >= 4 && (this.rt.t > (A.envCd || 0) || (A.mode === 'flank' && A.tg === tgt.key))) {
      if (A.mode !== 'flank') { A.envCd = this.rt.t + 15; this.stats.envelop++; }
      return this.flank(g, A, s, sk, tgt, 'foot');
    }
    if (this.allowed(g, 'flank') && tgt.by.length && s.n >= 5 && !tgt.player && Math.random() < sk.flank * (this.tactics(g, 'flank') ? this.style.flank : 1)) return this.flank(g, A, s, sk, tgt, 'foot');
    // 大きな隊（8 人より多い）は、本人の組へも時々横から回り込む（囲まれていく怖さ。挟み撃ちまではしない）
    if (this.allowed(g, 'flank') && tgt.by.length && s.n >= 8 && (tgt.player || (tgt.g && tgt.g.isPlayerSquad)) && !TOFF && !this.rt.firstFights && Math.random() < sk.flank * 0.1) return this.flank(g, A, s, sk, tgt, 'foot');
    // 自分より強く、ほかの味方と斬り合ってもいない敵へは、ひとりで出ない（高い所で待つ）。
    // ただし戦の定義が「攻めよ」と命じた隊は、長くは待たない（しばらく待って味方が来なければ出る）
    // 遊び手の側の隊は長く様子を見ない（遊び手だけが戦っているように見えないように）
    const waitMax = g.team === (this.rt.player ? this.rt.player.u.team : 0) && !g.isPlayerSquad ? 4 : g.ai === true ? 60 : 12;
    if (sk.smart && tgt.str > s.str * 2 && !tgt.by.length && !tgt.player && (A.waitT || 0) < waitMax) {
      A.waitT = (A.waitT || 0) + sk.think;
      const home = this.spot(A.home, s, sk, 10);
      if (dist(home, s.c) > 3) this.setMode(g, A, 'wait', home, g.speed, { until: this.rt.t + 20 });
      else { this.release(g, A); g.facing = ang(s.c, tgt.c); }
      return;
    }
    // 槍の隊は、敵の徒へ寄る間（8〜35m）は穂先を揃えた槍衾のまま押し出し、ぶつかる間際（6m）に横陣へ開いて打ちかかる
    const dT = dist(s.c, tgt.c);
    if (s.spear && s.n >= 6 && !tgt.cav && !g.isPlayerSquad) {
      if (dT > 8 && dT < 35 && g.formation === 'line' && !A.yAdv) { A.yAdv = true; g.formation = 'yari'; this.log(g, 'yari 槍衾で押し出す'); }
      else if (A.yAdv && (dT < 6 || dT > 45)) { A.yAdv = false; if (g.formation === 'yari') g.formation = 'line'; }
    }
    this.approach(g, A, s, sk, tgt, 'approach');
  }

  // 的を選ぶ：近さ・弱り・味方と斬り合っているか・射手か（騎馬は射手を好む）・槍衾の正面は嫌う
  pick(g, s, sk, foes, cav) {
    let best = null, bs = -Infinity;
    for (const { o, d } of foes) {
      let sc = -d / 30;
      if (sk.smart) {
        if (o.morale < 40) sc += 0.8 * sk.smart;
        if (o.by.length) sc += 1.0;
        if (s.str > o.str * 1.3) sc += 0.4;
        if (o.str > s.str * 1.6 && !o.by.length) sc -= 1.2;
        // 味方を押している敵は叩く
        for (const b of o.by) if (b.morale < 50) sc += 0.8;
        if (cav && o.missile) sc += 1.2;
        if (cav && o.yari) sc -= 0.6;
        if (o.player) sc += 0.3;
        // 味方から離れて孤立した隊は弱い所：助けが来ないうちに叩く
        if (!o.player && o.g && this.strNear(o.team, o.c, 35, o.g) < o.str * 0.5) sc += 0.6 * sk.smart;
        // 横か後ろを見せている敵（こちらが正面にいない）は突きやすい
        if (!o.player && ((s.c.x - o.c.x) * o.f.x + (s.c.z - o.c.z) * o.f.z) < 0) sc += 0.5;
        // 大将のいる隊（本陣）が手薄なら、首を狙って突く
        if (o.lord && o.n < s.n * 0.9 && !o.by.length) sc += 0.7 * sk.smart;
      }
      if (sc > bs) { bs = sc; best = o; }
    }
    return best;
  }

  // 寄せる：敵の手前の、高くて乾いた所へ。着けば兵が自分で的を選んで斬りかかる
  approach(g, A, s, sk, tgt, mode) {
    const t = this.rt.t;
    const base = A.seekBase || 20;
    const d = dist(s.c, tgt.c);
    if (d < Math.min(base, 30) * 0.8 + tgt.hw) { this.engage(g, A, s, tgt); return; }
    const key = tgt.key;
    // 下知を出した時の重心は値で残す。次の集計で行き先の基準を変えない。
    const sx = s.c.x, sz = s.c.z;
    const goal = () => {
      const o = this.S.get(key);
      if (!o) return null;
      const a = Math.atan2(sx - o.c.x, sz - o.c.z);
      const r = Math.min(base, 26) * 0.5 + o.hw * 0.5;
      return { x: o.c.x + Math.sin(a) * r, z: o.c.z + Math.cos(a) * r };
    };
    // 鉄砲・弓へは、撃たれる間を短くするため駆け足で詰める
    const sp = mode === 'relieve' ? Math.max(3.2, g.speed * 1.3) : tgt.missile && d < 70 ? Math.max(3, g.speed * 1.35) : g.speed;
    if (A.mode !== mode || A.tg !== key) this.setMode(g, A, mode, goal, sp, { tg: key, until: t + (mode === 'relieve' ? 40 : 30) });
  }

  // 回り込む二つの行き先。毎コマ呼ぶ時は同じ入れ物を使う。
  flankPoint(o, side, stage, off, q) {
    const width = o.hw + off + (stage === 0 ? 10 : 0);
    const front = stage === 0 ? 4 : -off * 0.7;
    q.x = o.c.x + o.f.z * side * width + o.f.x * front;
    q.z = o.c.z - o.f.x * side * width + o.f.z * front;
    return q;
  }

  // 横の外までと、そこから後ろへ回る道の両方を調べる（判断の時だけ）。
  flankClear(s, o, side, stage, off) {
    const q = this.flankPoint(o, side, stage, off, { x: 0, z: 0 });
    if (this.wet(q.x, q.z) || this.army.wallBetween(s.c, -1, q)) return false;
    const mountain = this.army.world.def.mountainFormation;
    if (mountain && !localClear(this.army, s.c, q, true)) return false;
    if (stage === 0) {
      const end = this.flankPoint(o, side, 1, off, { x: 0, z: 0 });
      if (this.wet(end.x, end.z) || this.army.wallBetween(q, -1, end)) return false;
      if (mountain && !localClear(this.army, q, end, true)) return false;
    }
    return true;
  }

  // 横・後ろへ回る：正面の前を横切らないよう、正面にいれば大きく外を回る
  flank(g, A, s, sk, tgt, kind) {
    const t = this.rt.t;
    const key = tgt.key;
    const off = kind === 'cav' ? 12 : 7;
    if (A.mode === 'flank' && A.tg === key) {
      // 敵が動いて回り道が柵や水へずれたら、列への拘束を解いて寄せ直す。
      if (!this.flankClear(s, tgt, A.side, A.stage, off)) {
        g.anchor.x = s.c.x; g.anchor.z = s.c.z;
        this.approach(g, A, s, sk, tgt, 'approach');
        return;
      }
      // 横へ回り終えた：そこから突く
      const q = A.stage === 1 && typeof A.goal === 'function' ? A.goal() : null;
      // 死傷で列の重心がずれても、要が着き兵が追いついたら突く。
      if (q && (dist(q, s.c) < 8 || dist(q, g.anchor) < 0.5 && lagOf(s, g) < s.hw + 3)) this.engage(g, A, s, tgt);
      return;
    }
    const rel = { x: s.c.x - tgt.c.x, z: s.c.z - tgt.c.z };
    const front = rel.x * tgt.f.x + rel.z * tgt.f.z;
    const right = { x: tgt.f.z, z: -tgt.f.x };
    const side = rel.x * right.x + rel.z * right.z >= 0 ? 1 : -1;
    // もう横か後ろにいる：そのまま突く
    if (front < -2 || Math.abs(rel.x * right.x + rel.z * right.z) > tgt.hw + 6 && front < 6) { this.approach(g, A, s, sk, tgt, 'approach'); return; }
    A.side = side; A.stage = front > 0 ? 0 : 1;
    // 大軍で包む時は、味方の少ない側へ回る（両の翼が同じ側に固まらないように）
    if (!tgt.player) {
      let l = 0, r = 0;
      for (let _a = this.SL, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
        if (h.team !== g.team || h.g === g || h.routed || dist(h.c, tgt.c) > tgt.hw + 30) continue;
        const k = (h.c.x - tgt.c.x) * right.x + (h.c.z - tgt.c.z) * right.z;
        if (k > 0) r += h.n; else l += h.n;
      }
      if (Math.abs(r - l) > 6) A.side = r > l ? -1 : 1;
    }
    // 同じ敵へもう一つの味方の隊が回っていれば、逆の側から回って挟む
    // （自分の組・本人を挟むのはやめる：小さな組が左右から一度に崩されて、遊びにならない）
    if (!tgt.player && !(tgt.g && tgt.g.isPlayerSquad)) for (const h of this.army.groups) {
      const B = h._ai;
      if (h !== g && h.team === g.team && B && B.mode === 'flank' && B.tg === key && B.side) { A.side = -B.side; break; }
    }
    // 敵が少なく、塀と水のない翼を選ぶ。両翼が塞がれていたら正面の判断へ戻す。
    {
      const tactical = this.tactics(g, 'flank') && !tgt.player && !(tgt.g && tgt.g.isPlayerSquad);
      let bestSide = 0, bestCost = Infinity;
      for (let side = -1; side <= 1; side += 2) {
        if (!this.flankClear(s, tgt, side, A.stage, off)) continue;
        const q = this.flankPoint(tgt, side, 1, off, { x: 0, z: 0 });
        let cost = 0;
        if (tactical) for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
          if (o.g === g || o.key === key || o.routed || Math.hypot(o.c.x - q.x, o.c.z - q.z) > 22 + o.hw) continue;
          cost += o.team === g.team ? o.n * 0.25 : o.n;
        }
        if (cost < bestCost || cost === bestCost && side === A.side) { bestCost = cost; bestSide = side; }
      }
      if (!bestSide || bestCost > s.n * 1.5) { this.approach(g, A, s, sk, tgt, 'approach'); return; }
      A.side = bestSide;
    }
    const point = A.flankGoal || (A.flankGoal = { x: 0, z: 0 });
    const goal = () => {
      const o = this.S.get(key);
      if (!o) return null;
      // 一つ目：横の外（正面より少し前）。二つ目：横の後ろ寄り
      if (A.stage === 0) {
        const q = this.flankPoint(o, A.side, 0, off, point);
        const me = this.S.get(g);
        if (me && (dist(me.c, q) < 7 || dist(g.anchor, q) < 0.5 && lagOf(me, g) < me.hw + 3)) A.stage = 1;
        return q;
      }
      return this.flankPoint(o, A.side, 1, off, point);
    };
    this.setMode(g, A, 'flank', goal, kind === 'cav' ? 6.5 : Math.max(2.6, g.speed * 1.2), { tg: key, seek: kind === 'cav' ? 5 : 6, until: t + (kind === 'cav' ? 20 : 30) });
    A.discipline = this.tactics(g, 'flank') && !tgt.player && !(tgt.g && tgt.g.isPlayerSquad);
    this.stats.flank++; this.log(g, `flank ${tgt.g ? tgt.g.name || '敵' : '本人'}の${A.side > 0 ? '右' : '左'}へ回る（${kind === 'cav' ? '騎馬' : '徒'}）`);
  }

  // 追い討ち：近くで崩れて逃げる敵の隊へ、騎馬（と元気な徒）が短く追う。true＝追い始めた
  pursue(g, A, s, sk, foes, leash) {
    const t = this.rt.t;
    if (!sk.smart || g.noPursue || g.reserve || A.garrison || A.fort || s.missile || t < (A.pursueCd || 0)) return false;
    const cav = s.kind === 'cav';
    if (!cav && (g.morale < 65 || s.n < 4)) return false;
    // まだ戦っている敵が近ければ追わない（逃げる者より、向かって来る者が先）
    if (foes.some((q) => q.d < (cav ? 20 : 30))) return false;
    let best = null, bd = cav ? 60 : 35;
    for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o.team === g.team || !o.routed || o.player || !o.g || o.n < 2) continue;
      const d = dist(o.c, s.c);
      // 逃げた先が柵や木戸の内なら追わない。通常の寄せと同じ通り道の確認をする。
      if (d < bd && dist(o.c, A.home) < leash + 20 && !this.army.wallBetween(s.c, g.team, o.c)) { bd = d; best = o; }
    }
    if (!best) return false;
    const key = best.key;
    const goal = () => { const o = this.S.get(key); return o ? { x: o.c.x, z: o.c.z } : null; };
    this.setMode(g, A, 'pursue', goal, cav ? 7 : Math.max(3, g.speed * 1.3), { tg: key, seek: cav ? 10 : 7, until: t + (cav ? 14 : 9) });
    this.stats.pursue++; this.log(g, `pursue 崩れた${best.g.name || '敵'}を追い討つ`);
    return true;
  }

  // 斬り合い：隊の要を斬り合う兵の所へ寄せ、残りの兵も加わらせる。崩れかけの敵へは押し込む
  engage(g, A, s, tgt) {
    const t = this.rt.t;
    const key = s.foe || (tgt && (tgt.key)) || null;
    const foe = key && this.S.get(key);
    // 判断の時だけ周囲の強さを比べる。押している徒は前へ、互角なら戦線を保つ。
    A.push = this.tactics(g, 'advance') && !A.garrison && !A.fort && !g.reserve && !s.missile && foe && !foe.routed &&
      g.morale >= 55 && dist(foe.c, A.home) < Math.max(45, (A.seekBase || 30) * 1.3) &&
      this.strNear(g.team, s.c, 28) > this.strNear(foe.team, s.c, 28) * this.style.push;
    const goal = () => {
      const me = this.S.get(g);
      if (!me) return null;
      const o = key && this.S.get(key);
      if (A.push && o && !o.routed) { A.pushGoal.x = o.c.x; A.pushGoal.z = o.c.z; return A.pushGoal; }
      if (o && !o.routed && o.morale < 35) return { x: o.c.x, z: o.c.z };   // 崩れかけた所へ詰める
      if (me.fight) return me.fight;
      if (o && !o.routed) return { x: o.c.x, z: o.c.z };
      return { x: g.anchor.x, z: g.anchor.z };   // 逃げる敵は追わず、その場で
    };
    if (A.mode !== 'engage' || A.tg !== key) this.setMode(g, A, 'engage', goal, Math.max(2, g.speed * 0.9), { tg: key, until: t + 60 });
  }

  // することのない隊：持ち場の近くの高い所で、敵へ向き直り、ときどき少し前後する
  idle(g, A, s, sk) {
    const t = this.rt.t;
    if (!A.spot) A.spot = A.garrison || A.fort ? { ...A.home } : this.spot(A.home, s, sk, 9);
    let near = null, nd = Infinity;
    for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o.team === g.team || o.routed) continue;
      // 追撃をやめた後も、同じ柵の向こうへ「前へ詰める」で戻らない。
      if (!s.missile && this.army.wallBetween(s.c, g.team, o.c)) continue;
      const d = dist(o.c, s.c);
      if (d < nd) { nd = d; near = o; }
    }
    // 「かかれ」の隊が、討つ相手の見えないまま 15 秒たったら、近い相手の隊（敵の隊は 120m・味方の隊は 90m 以内）の方へ持ち場を 20m ずつ詰める
    //   （行き先に着いたまま立ち尽くさない。控え・城兵・持ち場の隊・遊び手ひとりの所へは詰めない）
    if (g.order === 'attack' && g.ai !== true && !g.reserve && !g.isPlayerSquad && !A.garrison && near && !near.player && nd < (g.team !== (this.rt.player ? this.rt.player.u.team : 0) ? 120 : 150)) {
      const mine = g.team === (this.rt.player ? this.rt.player.u.team : 0);
      if (A.mode === 'press' && A.tg === near.key) {
        // すでに詰めている最中：下知を出し直さず、move() の歩み（と詰まった時の立て直し）に任せる
        A.pressT = t;
      } else {
        if (A.idleAt == null || t - (A.idleLast || 0) > 8) A.idleAt = t;
        A.idleLast = t;
        // 遊び手の側の隊は 4 秒、敵の隊は 15 秒で詰め始める（かかれの号令の後に立ち尽くさない）。
        // 一度きりの小刻みな詰めだと、間の待ちで「行き先があるのに動かない」に引っかかるので、
        // 見える相手の隊そのものへ、着くまで（最大30秒）歩み続ける
        if (t - A.idleAt > (mine ? 4 : 15)) {
          const key = near.key;
          const goal = () => { const o = this.S.get(key); return o ? { x: o.c.x, z: o.c.z } : null; };
          this.setMode(g, A, 'press', goal, Math.max(2.6, g.speed), { tg: key, seek: Math.max(g.seekRange || 0, Math.min(70, nd * 0.7)), until: t + 30 });
          A.pressT = t;
          this.log(g, 'press 相手が見えない、前へ詰める');
        }
      }
      return;
    }
    // 遊び手の側の「かかれ」の隊で、150m 内に本物の敵がいない（軽い大軍の前で立ち尽くす）：遊び手の戦う所へ寄る（25m 手前まで）
    const P = this.rt.player && this.rt.player.u;
    if (P && P.alive && g.order === 'attack' && g.team === P.team && g.ai !== true && !g.reserve && (!g.guard || g.clashSide) && !A.garrison && (!near || nd >= 150) && t - (A.pressT || -99) > 6 && !(g._fjWoke && g._fjFr)) {   // 12/16 表の備は自分の正面の相手へ向かう（fujin_wake.js frontOf）。本人の所へ全部が寄って団子にならない（?k1216fr=0 で前）
      const dp = dist(s.c, P.pos);
      if (dp > 30) {
        const a = ang(s.c, P.pos), k = Math.min(40, dp - 25);
        A.home = { x: s.c.x + Math.sin(a) * k, z: s.c.z + Math.cos(a) * k };
        A.spot = { ...A.home }; A.pressT = t;
        this.log(g, 'join 近くに敵がいない、遊び手の方へ寄る');
      }
    }
    const face = near && nd < 250 ? ang(s.c, near.c) : g.facing;
    // 少し前後する（敵が見える所にいる時だけ。柵や塀の内ではしない）。槍と侍の隊は揺れずにじっと待つ（前後するのは射手の隊だけ）
    let q = A.spot;
    if (near && nd < 110 && !A.garrison && !A.fort && s.missile) {
      if (t > (A.swayAt || 0)) { A.swayAt = t + 12 + Math.random() * 8; A.sway = A.sway ? 0 : (Math.random() < 0.5 ? 1.4 : -1.2); }
      const f = fwd(face);
      q = { x: A.spot.x + f.x * (A.sway || 0), z: A.spot.z + f.z * (A.sway || 0) };
    }
    if (dist(q, g.anchor) > 0.6) this.setMode(g, A, 'idle', q, Math.min(g.speed, 2), { until: t + 20 });
    else this.release(g, A);
    A.faceTo = face;
    if (Math.abs(angleDiff(g.facing, face)) > 0.15) g.facing = face;
  }

  // 控えを出す：崩れかけた味方の相手へ、手の空いた隊を向かわせる
  findRelief(g, foeS) {
    let best = null, bd = 110;
    for (let _a = this.SL, _k = 0, s; _k < _a.length && (s = _a[_k], true); _k++) {
      const h = s.g;
      if (!h || h === g || s.team !== g.team || s.routed || h.guard || h.siegeAI || this.controls(h) !== 'full' || s.n < 4 || h.morale < 55 || dist(s.c, foeS.c) > 110) continue;
      if (!s.missile && this.army.wallBetween(s.c, h.team, foeS.c)) continue;
      if (h.ambush && (!h._ai || !h._ai.ambushDone)) continue;
      if (!h._ai) this.init(h);
      if (s.eng > s.n * 0.2 || h._ai.mode === 'withdraw' || h._ai.mode === 'handoff' || h._ai.mode === 'rally' || h._ai.mode === 'relieve') continue;
      // 控え（g.reserve）の隊を先に出す（控えは崩れかけの所へ出すために温存してある）
      const d = dist(s.c, foeS.c) - (h.reserve ? 40 : 0);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }
  callRelief(g, foeS, best) {
    const B = best._ai, sB = this.S.get(best);
    const key = foeS.key;
    this.release(best, B);
    this.approach(best, B, sB, this.skillOf(best.team), foeS, 'relieve');
    B.tg = key;
    this.stats.relieve++; this.log(best, `relieve ${g.name || '味方'}に代わって出る`);
  }

  // 寄られた射手が隠れる味方の槍の隊
  shield(g, s, foe) {
    let best = null, bd = 45;
    for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (o.team !== g.team || o.g === g || o.routed || o.missile || o.n < 5 || o.player) continue;
      const d = dist(o.c, s.c);
      // 敵と自分の間にいる、か、敵から見て自分より遠くない所
      if (d < bd && dist(o.c, foe.c) < dist(s.c, foe.c) + 8) { bd = d; best = o; }
    }
    return best;
  }

  // 盾になる射手の隊と、並ぶ所（射手の隊から寄る敵の方へ 10m）。敵が自分の 18m 内に来ていれば null（斬り合いへ）
  screen(g, s, foes) {
    let near = Infinity;
    for (const { o, d } of foes) if (!o.missile && d < near) near = d;
    if (near < 18) return null;
    let best = null, bd = 45;
    for (let _a = this.SL, _k = 0, m; _k < _a.length && (m = _a[_k], true); _k++) {
      if (m.team !== g.team || !m.missile || m.routed || m.player || m.n < 4 || !m.g || m.g.isPlayerSquad) continue;
      const d = dist(m.c, s.c);
      if (d > bd) continue;
      // ほかの隊がもう盾になっていれば譲る
      let taken = false;
      for (const h of this.army.groups) if (h !== g && h._ai && h._ai.mode === 'screen' && h._ai.scr === m.key) { taken = true; break; }
      if (taken) continue;
      // 射手へ寄る敵の徒（射手から 20〜70m）
      let foe = null, fd = 70;
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        if (o.team === g.team || o.routed || o.missile || o.player) continue;
        const q = dist(o.c, m.c);
        if (q > 20 && q < fd) { fd = q; foe = o; }
      }
      if (!foe) continue;
      // 射界を塞がないよう、射手の横（自分のいる側）の少し前に並ぶ。敵が 18m に来れば前へ出て受ける
      const a = ang(m.c, foe.c), fx = Math.sin(a), fz = Math.cos(a), rx = fz, rz = -fx;
      const sd = (s.c.x - m.c.x) * rx + (s.c.z - m.c.z) * rz >= 0 ? 1 : -1, off = m.hw + s.hw + 3;
      bd = d; best = { key: m.key, at: { x: m.c.x + fx * 6 + rx * sd * off, z: m.c.z + fz * 6 + rz * sd * off } };
    }
    return best;
  }

  // 射界に味方がいるか（隊の真ん中から敵の真ん中へ、線の上に味方の兵が三人より多く立っていれば塞がれている）
  blocked(s, o) {
    const a = s.c, b = o.c, L = dist(a, b);
    let k = 0;
    for (let i = 1; i <= 5; i++) {
      const f = i / 6;
      if (L * f < 4 || L * (1 - f) < 5) continue;
      const px = a.x + (b.x - a.x) * f, pz = a.z + (b.z - a.z) * f;
      this.army.forNear(px, pz, 2.5, (u) => { if (u.alive && u.team === s.team && u.group !== s.g && !u.fleeing && Math.abs(u.pos.x - px) < 2.5 && Math.abs(u.pos.z - pz) < 2.5) k++; });
      if (k > 3) return true;
    }
    return false;
  }

  // 城兵：破れた塀・柵、取り付かれた門の内側へ
  breach(g, A, s) {
    let best = null, bs = Infinity;
    for (const st of this.army.structs) {
      if (!st.seg || st.team !== g.team) continue;
      const m = { x: (st.seg[0] + st.seg[2]) / 2, z: (st.seg[1] + st.seg[3]) / 2 };
      const dh = dist(m, A.home);
      if (dh > 55) continue;
      const hit = st.alive ? (this.siege.get(st) || 0) : 0;
      if (st.alive && hit < 3) continue;
      const enemy = this.strNear(1 - g.team, m, 30);
      if (!enemy) continue;
      const sc = dh - (st.alive ? 0 : 15) - hit;
      if (sc < bs) {
        bs = sc;
        // 内側：持ち場のある側
        const nx = st.nx ?? -(st.seg[3] - st.seg[1]), nz = st.nz ?? (st.seg[2] - st.seg[0]);
        const nl = Math.hypot(nx, nz) || 1;
        const sg = ((A.home.x - m.x) * nx + (A.home.z - m.z) * nz) >= 0 ? 1 : -1;
        best = { x: m.x + nx / nl * sg * (st.alive ? 5 : 3.5), z: m.z + nz / nl * sg * (st.alive ? 5 : 3.5), broken: !st.alive };
      }
    }
    if (best && (!A.lastBreach || dist(A.lastBreach, best) > 4)) { A.lastBreach = best; this.stats.breach++; this.log(g, best.broken ? 'breach 破れ目を塞ぐ' : 'breach 取り付かれた所の内へ'); }
    return best;
  }

  // 敵へ向く向き：敵がこちらへ正面を向けていれば、その正面に平行に向き合う（斜めにぶつからず、横陣と横陣が正面から当たる）
  faceFoe(s, o) {
    const direct = ang(s.c, o.c), par = o.h + Math.PI;
    return !o.player && Math.abs(angleDiff(par, direct)) < 0.7 ? par : direct;
  }
  away(from, foe) {
    const dx = from.x - foe.x, dz = from.z - foe.z, d = Math.hypot(dx, dz) || 1;
    return { x: dx / d, z: dz / d };
  }
  friendCentroid(g, p, r) {
    let x = 0, z = 0, w = 0;
    for (let _a = this.SL, _k = 0, s; _k < _a.length && (s = _a[_k], true); _k++) if (s.team === g.team && s.g !== g && !s.routed && !s.player && !(s.g && s.g.ambush && (!s.g._ai || !s.g._ai.ambushDone)) && dist(s.c, p) < r) { x += s.c.x * s.n; z += s.c.z * s.n; w += s.n; }
    return w ? { x: x / w, z: z / w } : null;
  }

  // ---------------- 毎コマの足：要（anchor）を行き先へ動かす ----------------
  move(g, A, s, dt) {
    if (!A.mode) { A.ax = null; return; }
    const t = this.rt.t;
    // 行き先へ届かず時間切れでも、退いた隊をすぐ突撃へ戻さない。
    if (A.mode === 'withdraw' && t > A.until) this.rally(g, A);
    if (t > A.until) { this.release(g, A); A.t = 0.4; return; }
    const goal = typeof A.goal === 'function' ? A.goal() : A.goal;
    if (!goal) {
      if (A.mode !== 'reform' && A.mode !== 'rally' && A.mode !== 'handoff') { this.release(g, A); A.t = 0.4; return; }
      if (A.mode === 'handoff') { A.t = Math.min(A.t, 0.8); A.ax = g.anchor.x; A.az = g.anchor.z; return; }
      if (A.mode === 'rally' && g.morale < 55 && !this.army.foeNear(g, 12)) g.morale += 0.9 * dt;
      A.ax = g.anchor.x; A.az = g.anchor.z;
      return;
    }
    const dx = goal.x - g.anchor.x, dz = goal.z - g.anchor.z, d = Math.hypot(dx, dz);
    // 夜・霧・雨で見通しが悪い時、動いている隊が味方の隊と鉢合わせたら、一度止まって合言葉（合印）を確かめる（2〜3 秒）
    if (d > 2 && t > (A.sigCd || 0) && (A.mode === 'approach' || A.mode === 'flank' || A.mode === 'relieve' || A.mode === 'return') && (this.vis() < 0.85 || this.world.def.night)) {
      for (let _a = this.SL, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
        if (o.team !== g.team || o.g === g || o.player || o.routed || dist(o.c, s.c) > s.hw + o.hw + 6) continue;
        A.sigCd = t + 25; A.sigT = t + 2 + Math.random();
        this.army.play('eshout', s.c, 0.7);
        this.log(g, 'signal 味方と鉢合わせ、合言葉を確かめる');
        break;
      }
    }
    if (A.sigT > t) { A.ax = g.anchor.x; A.az = g.anchor.z; return; }
    if (d > 0.4) {
      let sp = A.spd || g.speed;
      // 11/9 全力（all_out.js）：寄せる・追う・救う備は歩かず駆ける
      if (g.allOutRun && A.mode !== 'withdraw' && A.mode !== 'rally' && A.mode !== 'idle' && A.mode !== 'reform') sp = Math.max(sp, 3.4);
      // 隊が遅れていれば要を待たせる（兵を置き去りにしない）
      const lag = dist(s.c, g.anchor);
      if (lag > s.hw + 8) sp *= 0.3;
      // 12/14 kaito「進む時はみんな隊列を」：持ち場から遅れた兵を待ち、隊列のまま寄せる（打ち合い・退き・全力の駆けは除く）
      else if (A.mode !== 'engage' && A.mode !== 'withdraw' && !g.allOutRun && !g.isPlayerSquad && this.army.marchPace) sp = this.army.marchPace(g, sp, dt);
      const k = Math.min(d, sp * dt);
      g.anchor.x += dx / d * k; g.anchor.z += dz / d * k;
      if (A.mode === 'engage') { const o = A.tg && this.S.get(A.tg); if (o) g.facing = this.faceFoe(s, o); }
      else if ((A.mode === 'approach' || A.mode === 'relieve') && A.tg && this.S.get(A.tg) && dist(s.c, this.S.get(A.tg).c) < 45) g.facing = this.faceFoe(s, this.S.get(A.tg));
      else if (A.mode === 'withdraw' || A.mode === 'skirmish') { /* 下がる間も敵へ向いたまま、兵は背を見せて走る */ }
      else if (d > 2) g.facing = Math.atan2(dx, dz);
    } else if (A.mode !== 'engage' && A.mode !== 'idle') A.arrived = true;
    if (A.mode === 'withdraw' && (d < 2 || t - A.modeT > 18)) {
      A.arrivedW = true;
      const foeS = s.foe && this.S.get(s.foe);
      if (foeS) g.facing = ang(s.c, foeS.c);
      this.rally(g, A);
      A.arrived = false;
    }
    // 下がって立て直している間は、少しずつ落ち着く（敵が寄っていなければ）
    if (A.mode === 'rally' && g.morale < 55 && !this.army.foeNear(g, 12)) g.morale += 0.9 * dt;
    // 行き先へ進めない（柵・塀・人に詰まった）：しばらく動かなければ、別の手を考える
    if (A.mode === 'approach' || A.mode === 'flank' || A.mode === 'relieve' || A.mode === 'breach' || A.mode === 'pursue' || A.mode === 'press') {
      A.stuckT = (A.stuckT || 0) + dt;
      if (A.stuckT > 4) {
        if (A.last && dist(A.last, s.c) < 1.2 && s.eng < 2 &&
            (lagOf(s, g) > 5 || A.mode === 'flank' && d > 0.4)) {
          // 要だけ先に行って兵が付いて来ない：要を兵の所へ戻して、考え直す
          g.anchor.x = s.c.x; g.anchor.z = s.c.z;
          const foe = A.mode === 'flank' && A.tg && this.S.get(A.tg);
          this.release(g, A); A.t = 0.5;
          // 近い列でも回り道だけ塞がる。拘束を解き、届く敵へ寄せ直す。
          if (foe && !foe.routed) this.approach(g, A, s, this.skillOf(g.team), foe, 'approach');
          this.stats.unstick++; this.log(g, 'unstick 進めない、考え直す');
          return;
        }
        A.last = { ...s.c }; A.stuckT = 0;
      }
    }
    A.ax = g.anchor.x; A.az = g.anchor.z;
  }

  rally(g, A) {
    this.setMode(g, A, 'rally', null, 0, { seek: 2, until: this.rt.t + 32 });
    A.discipline = this.tactics(g, 'withdraw');
    A.arrived = false;
  }
}
const lagOf = (s, g) => Math.hypot(s.c.x - g.anchor.x, s.c.z - g.anchor.z);
