// 兵の帳（docs/specs/heichou_1226.md の 1〜24・部品の紙 docs/specs/heichou_bu_1227.md）
//   全員を数の並び（Float32Array など）で常に動かし、カメラの視界＋本人の周り15m の所だけ「体」（使い回しの溜め）を被せる。
//   帳が唯一の正しさ：地図の点・人数・音・任務の行き先はここから出す。Three.js にも units.js にも寄らない数だけの部品。
//   ?heichou=1 の時だけ戦がつなぐ（HEICHOU_ON）。tick の中では物・配列を作らない（決まり 13）。
//   映っている体は外さない（kaito 12/25 一番の禁止）：外すのは「外す枠」（視界＋40°・本人の周り20m・body の距離＋20m）の外だけ。

export const HEICHOU_ON = typeof location !== 'undefined' && /[?&](heichou|root1227|hshiya)=1(&|$)/.test(location.search);   // 12/27 根の直し②：?root1227=1 でも入る（root_soldiers.js）

// 01/02 案 B（kaito 1/2「いいよ」・紙 docs/specs/hshiya_0102.md・?hshiya=1 の時だけ・既定は切）：視界の所だけ本物 150。
//   帳の行の兵（kind=1・体の無い兵）のうち印（pick）の付いた者へ、出す枠（視界＋25°・80m・本人の周り 15m）の内で近い順に体を被せる。数（帳の人数）は変えない。
//   番号は変わらないので、振り向けば同じ兵が同じ所に居る。外すのは外す枠の外（視界＋40° の外か cfg.farOut の先）だけ＝映っている体には触らない。
export const HSHIYA = typeof location !== 'undefined' && /[?&]hshiya=1(&|$)/.test(location.search);
const ST_EMPTY = 0, ST_ALIVE = 1, ST_DEAD = 2, ST_PARK = 3;   // PARK＝筋が外した（despawn）が、体が映っている間は残す
// 1/01 公開の試し ✕（tick 平均 1.946ms）：格子の作り直しは式をその場で書き、隊の総当たりは生きた隊だけを詰めて二乗の距離で比べる（結果は同じ）。?hfast=0 で前
const HFAST = typeof location === 'undefined' || !/[?&]hfast=0(&|$)/.test(location.search);
export const HEICHOU_ST = { EMPTY: ST_EMPTY, ALIVE: ST_ALIVE, DEAD: ST_DEAD, PARK: ST_PARK };

function mulberry(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createHeichou(opt = {}) {
  const CAP = opt.cap || 20000, SQ = opt.squads || 1024;
  const CELL = opt.cell || 16, HALF = opt.half || 1024, GW = Math.ceil(HALF * 2 / CELL), GN = GW * GW, CELL_R = CELL * 0.7072;
  const cfg = {
    bodies: opt.bodies || 150,        // 視界の所の本物の数（決まり 11）
    hardCap: opt.hardCap || 250,      // 名のある者・周り15m で越えてよい上限（携帯 約250）
    perFrame: opt.perFrame || 8,      // 一コマに被せる数（決まり 12）
    ring: opt.ring ?? 15,             // 本人の周りはいつも本物（決まり 16）
    ringOut: opt.ringOut ?? 20,
    holdOut: opt.holdOut ?? (typeof location !== 'undefined' && /[?&]hhold=0(&|$)/.test(location.search) ? 0 : 0.6),      // 外す枠の外へ出てから体を返すまでの秒（12/29：カメラが一コマごとに振れると毎コマ外して被せ直し、枠の中が体なしのまま続く・紙 hwhy_1228.md 三度目。0 で前）
    bodyFar: opt.bodyFar ?? 80,       // ここより先は群れの絵（決まり 2・20）
    farOut: opt.farOut ?? 100,        // 外す距離（霧の奥。出す枠との差＝決まり 17）
    angIn: (opt.angInDeg ?? 25) * Math.PI / 180,   // 出す枠：視界の左右に足す角（決まり 1）
    angOut: (opt.angOutDeg ?? 40) * Math.PI / 180, // 外す枠
    nearHz: 0, midHz: 4, farHz: 1,    // 隊の拍（0＝毎コマ）。近い 120m・中 300m（決まり 14）
    nearD: 120, midD: 300,
    killRate: opt.killRate ?? 0.6,    // 見えない斬り合い：一秒に、相手百人あたり討たれる数（決まり 14。noteRealKill で合わせる）
    contactD: opt.contactD ?? 14,
    viewPick: !!opt.viewPick,         // 案 B：印（pick）の付いた行の兵へ体を被せる
    pickMax: opt.pickMax ?? 0,        // 案 B：印の兵に被せてよい体の数（つなぎが拍ごとに「150 − 台本の兵の体」で書く）
    pickPerTick: opt.pickPerTick ?? 2, // 案 B：一拍（0.1 秒）に被せる印の兵（一秒 20 人まで・携帯の「一コマ二人ずつ」の内）
    bindPainted: !!opt.bindPainted,   // 二段目：絵の兵（kind=1・体の無い隊）は溜め（_hPool）が出来るまで体を被せない（体の番号を食わない・heichou_bu_1227.md 二段目の留意）
  };
  // ---- 一人ずつ（数の並び） ----
  const px = new Float32Array(CAP), pz = new Float32Array(CAP), yaw = new Float32Array(CAP), hp = new Float32Array(CAP);
  const ox = new Float32Array(CAP), oz = new Float32Array(CAP);         // 隊の中の持ち場（隊の真ん中からの差）
  const tDead = new Float32Array(CAP);
  const team = new Uint8Array(CAP), st = new Uint8Array(CAP), named = new Uint8Array(CAP), kind = new Uint8Array(CAP);
  const pick = new Uint8Array(CAP), holdT = new Float32Array(CAP);      // 案 B：体を被せてよい印・被せられなかった時の待ち（秒）
  const look = new Uint32Array(CAP);                                     // 姿の種（決まり 3）
  const squadOf = new Int32Array(CAP).fill(-1), sqNext = new Int32Array(CAP).fill(-1), sqPrev = new Int32Array(CAP).fill(-1);
  const body = new Int32Array(CAP).fill(-1), cellOf = new Int32Array(CAP).fill(-1), cellNext = new Int32Array(CAP).fill(-1);
  let n = 0;                                   // 使った番号の数（番号は詰め直さない＝決まり 19）
  const freeIds = new Int32Array(CAP); let freeN = 0;
  // ---- 隊 ----
  const sx = new Float32Array(SQ), sz = new Float32Array(SQ), gx = new Float32Array(SQ), gz = new Float32Array(SQ), sp = new Float32Array(SQ);
  const sAcc = new Float32Array(SQ), sHead = new Int32Array(SQ).fill(-1), sN = new Int32Array(SQ), sTeam = new Uint8Array(SQ), sFoe = new Int32Array(SQ).fill(-1);
  const sUsed = new Uint8Array(SQ); let sqn = 0;
  // ---- 格子 ----
  const cellHead = new Int32Array(GN).fill(-1), cellCnt = new Uint16Array(GN), cellVis = new Uint8Array(GN);   // vis: 0 外・1 外す枠の中・2 出す枠の中
  const occ = new Int32Array(GN); let occN = 0;
  const ICELL = 1 / CELL;   // CELL は 2 の累乗（16）なので割り算と同じ値
  const live = new Int32Array(SQ), lx = new Float64Array(SQ), lz = new Float64Array(SQ), lt = new Uint8Array(SQ);   // 生きた隊を詰めた並び（stepClash）
  // ---- 体の溜め（番号だけ。中身は onBind／onFree で戦が被せる） ----
  const POOL = cfg.hardCap, bodyId = new Int32Array(POOL).fill(-1), freeBodies = new Int32Array(POOL), outT = new Float32Array(POOL); let freeBodyN = 0;
  for (let i = POOL - 1; i >= 0; i--) freeBodies[freeBodyN++] = i;
  let bound = 0;
  const cand = new Int32Array(CAP), candD = new Float32Array(CAP);
  let rnd = mulberry(opt.seed ?? 1), seed = opt.seed ?? 1, rndCalls = 0;
  const R = () => { rndCalls++; return rnd(); };
  let bindFn = null, freeFn = null, canFn = null, time = 0, pickLive = 0;
  const stat = { pickLive: 0, pickSwap: 0, pickCore: 0, pickBinds: 0, pickFrees: 0, pickWait: 0, pickFail: 0, tickMs: 0, bound: 0, boundView: 0, bindsThisFrame: 0, freedVisible: 0, starved: 0, hiddenKills: 0, cells: 0 };
  const cam = { x: 0, z: 0, dx: 0, dz: 1, fov: 1.2, px: 0, pz: 0, ok: false };

  const cellIdx = (x, z) => { let cx = ((x + HALF) / CELL) | 0, cz = ((z + HALF) / CELL) | 0; if (cx < 0) cx = 0; else if (cx >= GW) cx = GW - 1; if (cz < 0) cz = 0; else if (cz >= GW) cz = GW - 1; return cz * GW + cx; };

  function linkSquad(id, s) { squadOf[id] = s; sqPrev[id] = -1; sqNext[id] = sHead[s]; if (sHead[s] >= 0) sqPrev[sHead[s]] = id; sHead[s] = id; }
  function unlinkSquad(id) { const s = squadOf[id]; if (s < 0) return; const p = sqPrev[id], q = sqNext[id]; if (p >= 0) sqNext[p] = q; else sHead[s] = q; if (q >= 0) sqPrev[q] = p; squadOf[id] = sqNext[id] = sqPrev[id] = -1; }

  function squad(o = {}) {
    let s = -1; for (let i = 0; i < sqn; i++) if (!sUsed[i]) { s = i; break; }
    if (s < 0) { if (sqn >= SQ) return -1; s = sqn++; }
    sUsed[s] = 1; sx[s] = o.x || 0; sz[s] = o.z || 0; gx[s] = o.goalX ?? sx[s]; gz[s] = o.goalZ ?? sz[s]; sp[s] = o.speed ?? 1.4; sTeam[s] = o.team || 0; sN[s] = 0; sHead[s] = -1; sAcc[s] = 0; sFoe[s] = -1;
    return s;
  }
  function add(o = {}) {
    const id = freeN ? freeIds[--freeN] : (n < CAP ? n++ : -1); if (id < 0) return -1;
    px[id] = o.x || 0; pz[id] = o.z || 0; yaw[id] = o.yaw || 0; hp[id] = o.hp ?? 1; team[id] = o.team || 0; st[id] = ST_ALIVE;
    named[id] = o.named ? 1 : 0; kind[id] = o.kind || 0; pick[id] = o.pick ? 1 : 0; holdT[id] = 0; look[id] = o.look ?? ((R() * 4294967296) >>> 0); body[id] = -1; tDead[id] = 0;
    const s = o.squad ?? -1;
    if (s >= 0 && sUsed[s]) { linkSquad(id, s); sN[s]++; ox[id] = px[id] - sx[s]; oz[id] = pz[id] - sz[s]; }
    return id;
  }
  // 体を外す（溜めへ返す）。映っているかは呼ぶ側（release の枠）が決める
  function unbind(id) {
    const b = body[id]; if (b < 0) return;
    if (freeFn) freeFn(id, b);
    if (pick[id]) stat.pickFrees++;
    body[id] = -1; bodyId[b] = -1; freeBodies[freeBodyN++] = b; bound--;
    const s = squadOf[id]; if (s >= 0 && st[id] === ST_ALIVE) { ox[id] = px[id] - sx[s]; oz[id] = pz[id] - sz[s]; }   // 受け渡し：体の今いる所を持ち場に（決まり 18）
    if (st[id] === ST_PARK) drop(id);
  }
  function bind(id) {
    if (!freeBodyN) return false;
    const b = freeBodies[--freeBodyN]; body[id] = b; bodyId[b] = id; outT[b] = 0; bound++;
    if (bindFn) bindFn(id, b);
    return true;
  }
  function drop(id) { unlinkSquad(id); st[id] = ST_EMPTY; freeIds[freeN++] = id; }
  // despawn の代わり：帳からは抜くが、映っている体はその場で外さない（画面の外へ出てから外れる）
  function park(id) {
    if (id < 0 || st[id] === ST_EMPTY || st[id] === ST_PARK) return;
    const s = squadOf[id]; if (s >= 0 && st[id] === ST_ALIVE) sN[s]--;
    if (body[id] >= 0 && cellVis[cellOf[id]] > 0) { st[id] = ST_PARK; return; }
    if (body[id] >= 0) unbind(id);
    if (st[id] !== ST_EMPTY && st[id] !== ST_PARK) { st[id] = ST_PARK; drop(id); }
  }
  // 隊を空けて番号を返す（中の者が全部抜けた時だけ。取っておきの行が出入りしても隊の番号を使い尽くさない）
  function freeSquad(s) { if (s < 0 || s >= sqn || !sUsed[s] || sN[s] > 0 || sHead[s] >= 0) return false; sUsed[s] = 0; sFoe[s] = -1; return true; }
  // 帳だけで倒れた者（体の無い討ち取り）の順の輪：戦の側（heichou_army.js）が群れの亡骸の升へ渡す（決まり 4・22）
  const DQ = 512, dq = new Int32Array(DQ); let dqH = 0, dqN = 0;
  function kill(id) {
    if (id < 0 || st[id] !== ST_ALIVE) return;
    const s = squadOf[id]; if (s >= 0) sN[s]--;
    st[id] = ST_DEAD; hp[id] = 0; tDead[id] = time;   // 死体は帳に残る（決まり 4）。体は戦が倒れの形で持つか、外す枠で返す
  }
  // 体（本物）が今の所・向き・命を帳へ書き戻す。体がある間は体が正しさ
  function sync(id, x, z, y, h) { px[id] = x; pz[id] = z; if (y !== undefined) yaw[id] = y; if (h !== undefined) hp[id] = h; }

  // ---- 隊の拍（決まり 14）：遠い隊ほど間引いて動かす ----
  function stepSquads(dt) {
    for (let s = 0; s < sqn; s++) {
      if (!sUsed[s] || sN[s] <= 0) continue;
      const d = Math.hypot(sx[s] - cam.px, sz[s] - cam.pz), hz = d < cfg.nearD ? cfg.nearHz : d < cfg.midD ? cfg.midHz : cfg.farHz;
      sAcc[s] += dt; if (hz && sAcc[s] < 1 / hz) continue;
      const h = sAcc[s]; sAcc[s] = 0;
      const vx = gx[s] - sx[s], vz = gz[s] - sz[s], L = Math.hypot(vx, vz);
      if (L > 0.05) { const k = Math.min(1, sp[s] * h / L); sx[s] += vx * k; sz[s] += vz * k; }
      const fy = L > 0.05 ? Math.atan2(vx, vz) : -1e9;
      for (let id = sHead[s]; id >= 0; id = sqNext[id]) {
        if (st[id] !== ST_ALIVE || (body[id] >= 0 && pick[id])) continue;   // 案 B：体のある印の兵は体が正しさ（sync の所のまま・格子もそこで数える）   // 体のある者も帳は持ち場へ進める（体は毎コマ sync で今の所を書き戻す＝帳がカメラに寄らない）
        px[id] = sx[s] + ox[id]; pz[id] = sz[s] + oz[id]; if (fy > -1e8) yaw[id] = fy;
      }
    }
  }
  // ---- 見えない斬り合い（決まり 5・14）：隊同士の数で押し引きと人数の増減だけ ----
  let clashAcc = 0;
  function stepClash(dt) {
    clashAcc += dt; if (clashAcc < 0.25) return; dt = clashAcc; clashAcc = 0;   // 4 拍／秒（隊同士の数えは重いので間引く）
    if (HFAST) {
      let L = 0;
      for (let s = 0; s < sqn; s++) { sFoe[s] = -1; if (!sUsed[s] || sN[s] <= 0) continue; live[L] = s; lx[L] = sx[s]; lz[L] = sz[s]; lt[L] = sTeam[s]; L++; }
      const R2 = (cfg.contactD + 6) * (cfg.contactD + 6);
      for (let i = 0; i < L; i++) {
        const x = lx[i], z = lz[i], tm = lt[i]; let best = -1, bd = R2;
        for (let j = 0; j < L; j++) { if (lt[j] === tm) continue; const a = lx[j] - x, b = lz[j] - z, d = a * a + b * b; if (d < bd) { bd = d; best = j; } }
        if (best >= 0) sFoe[live[i]] = live[best];
      }
    } else for (let s = 0; s < sqn; s++) {
      sFoe[s] = -1; if (!sUsed[s] || sN[s] <= 0) continue;
      let best = -1, bd = cfg.contactD + 6;
      for (let t = 0; t < sqn; t++) { if (t === s || !sUsed[t] || sN[t] <= 0 || sTeam[t] === sTeam[s]) continue; const d = Math.hypot(sx[t] - sx[s], sz[t] - sz[s]); if (d < bd) { bd = d; best = t; } }
      sFoe[s] = best;
    }
    for (let s = 0; s < sqn; s++) {
      const t = sFoe[s]; if (t < 0) continue;
      const lose = cfg.killRate * sN[t] / 100 * dt;   // 期待の数。乱数で一人ずつ
      if (R() < lose - Math.floor(lose)) killHidden(s, 1 + Math.floor(lose)); else if (lose >= 1) killHidden(s, Math.floor(lose));
    }
  }
  function killHidden(s, k) {
    // 体の無い（見えていない）者だけを帳で倒す。見えている者は本物の斬り合いが決める
    for (let id = sHead[s]; id >= 0 && k > 0; id = sqNext[id]) if (st[id] === ST_ALIVE && body[id] < 0 && !named[id]) { kill(id); k--; stat.hiddenKills++; if (dqN < DQ) dq[(dqH + dqN++) % DQ] = id; else stat.deadQLost = (stat.deadQLost || 0) + 1; }
  }
  // 見えている斬り合いの速さに合わせる（決まり 14）：戦が本物の討ち取りを知らせると、見えない減り方を寄せる
  //   12/27 16時：組んでいる数の時の積み engT（Σ 組む数/100・秒）で割る。二組なら 両方の討ち取りの和/秒 ＝ 速さ×(組A＋組B)/100 なので 速さ＝realK/engT。
  //   前の「討たれた瞬間の相手の数で割る平らし」は、組む数の少ない時に討たれた者ほど重く数え、天王寺で 8.5〜12.6 へ上がり続けた（目当て 5 前後）
  let realK = 0, realT = 0, engT = 0, engagedNow = -1;   // engagedNow：戦が毎コマ知らせる組んでいる本物の数（-1＝知らせ無し＝前の平らし）
  function setEngaged(k) { engagedNow = k; }
  function noteRealKill(engagedFoes) {
    realK++;
    if (engagedNow >= 0) { if (engT > 0.5 && realT > 5) cfg.killRate = Math.min(20, realK / engT); return; }
    if (engagedFoes > 0 && realT > 5) cfg.killRate = cfg.killRate * 0.9 + 0.1 * (realK / realT) / (engagedFoes / 100);
  }

  // ---- 格子（決まり 15）と視界の判じ ----
  function rebuildGrid() {
    for (let i = 0; i < occN; i++) { const c = occ[i]; cellHead[c] = -1; cellCnt[c] = 0; cellVis[c] = 0; }
    occN = 0;
    for (let id = 0, m = n; id < m; id++) {
      const S = st[id]; if (S !== ST_ALIVE && S !== ST_PARK && !(S === ST_DEAD && body[id] >= 0)) { cellOf[id] = -1; continue; }
      let c;
      if (HFAST) { let cx = ((px[id] + HALF) * ICELL) | 0, cz = ((pz[id] + HALF) * ICELL) | 0; if (cx < 0) cx = 0; else if (cx >= GW) cx = GW - 1; if (cz < 0) cz = 0; else if (cz >= GW) cz = GW - 1; c = cz * GW + cx; }
      else c = cellIdx(px[id], pz[id]);
      cellOf[id] = c;
      if (cellHead[c] < 0 && !cellCnt[c]) occ[occN++] = c;
      cellNext[id] = cellHead[c]; cellHead[c] = id; cellCnt[c]++;
    }
    const half = cam.fov / 2, cIn = Math.cos(Math.min(Math.PI, half + cfg.angIn)), cOut = Math.cos(Math.min(Math.PI, half + cfg.angOut));
    for (let i = 0; i < occN; i++) {
      const c = occ[i], cx = (c % GW + 0.5) * CELL - HALF, cz = ((c / GW | 0) + 0.5) * CELL - HALF;
      const dp = Math.hypot(cx - cam.px, cz - cam.pz);
      let v = 0;
      if (dp < cfg.ring + CELL_R) v = 2; else if (dp < cfg.ringOut + CELL_R) v = 1;
      if (v < 2) {
        const vx = cx - cam.x, vz = cz - cam.z, d = Math.hypot(vx, vz);
        if (d < CELL_R) v = 2;
        else {
          const co = (vx * cam.dx + vz * cam.dz) / d, pad = Math.asin(Math.min(1, CELL_R / d)), cp = Math.cos(pad), spd = Math.sin(pad);
          // cos(a+pad) の判じ：co ≥ cos(枠+pad)
          const inIn = d < cfg.bodyFar + CELL_R && co >= cIn * cp - Math.sqrt(1 - cIn * cIn) * spd;
          const inOut = d < cfg.farOut + CELL_R && co >= cOut * cp - Math.sqrt(1 - cOut * cOut) * spd;
          if (inIn) v = 2; else if (inOut && v < 1) v = 1;
        }
      }
      cellVis[c] = v;
    }
    stat.cells = occN;
  }
  const d2cam = (id) => { const a = px[id] - cam.px, b = pz[id] - cam.pz; return a * a + b * b; };
  function assignBodies(dt = 0) {
    stat.bindsThisFrame = 0;
    // ① 外す：外す枠の外（vis 0）の体だけ。映っている体には触らない
    //   枠の外へ出て holdOut 秒たった体だけ返す（振れたカメラが戻る間は持つ）。出す枠・外す枠の中へ戻れば数え直し
    for (let b = 0; b < POOL; b++) { const id = bodyId[b]; if (id < 0) continue; const c = cellOf[id]; if (c < 0 || cellVis[c] === 0) { outT[b] += dt; if (c < 0 || outT[b] >= cfg.holdOut) { outT[b] = 0; unbind(id); } } else outT[b] = 0; }
    // ② 被せる候補：出す枠の中で体の無い生きた者（近い順に一コマ perFrame まで）
    let k = 0;
    for (let i = 0; i < occN; i++) { const c = occ[i]; if (cellVis[c] !== 2) continue; for (let id = cellHead[c]; id >= 0; id = cellNext[id]) if (body[id] < 0 && st[id] === ST_ALIVE && (kind[id] === 0 || cfg.bindPainted) && !pick[id]) { cand[k] = id; candD[k] = named[id] ? -1 : d2cam(id); k++; } }
    const ringD2 = cfg.ring * cfg.ring;
    for (let m = 0; m < cfg.perFrame && k > 0; m++) {
      let bi = 0; for (let j = 1; j < k; j++) if (candD[j] < candD[bi]) bi = j;
      const id = cand[bi], d = candD[bi]; cand[bi] = cand[k - 1]; candD[bi] = candD[k - 1]; k--;
      const must = d < ringD2;   // 名のある者（-1）と周り15m は上限 hardCap まで
      if (bound >= cfg.bodies && !must) {
        // 溜めが尽きた：外す枠の外れ（vis 1＝出す枠の外）の一番遠い体を返して入れ替える。映っている（vis 2）体は返さない
        let far = -1, fd = -1; for (let b = 0; b < POOL; b++) { const o = bodyId[b]; if (o < 0 || named[o]) continue; const c = cellOf[o]; const v = c >= 0 ? cellVis[c] : 0; if (v === 2) continue; const od = d2cam(o) + (v === 0 ? 1e9 : 0); if (od > fd) { fd = od; far = o; } }   // 持っている枠の外（vis 0）の体を先に返す
        if (far < 0) { stat.starved++; break; }
        unbind(far);
      }
      if (!bind(id)) { stat.starved++; break; }
      stat.bindsThisFrame++;
    }
    if (cfg.viewPick) assignPicks();
  }
  // 案 B の一か所：出す枠（vis 2）の内の印の兵へ、近い順に一拍 pickPerTick 人まで体を被せる。生きた印の体が pickMax に届けば止める（入れ替えはしない＝映っている体を返さない）。
  //   つなぎの問い canFn(id) が偽（置けない所・近くで映る所＝目の前に湧かせない）の者は一秒待たせる。外すのは assignBodies ①（外す枠の外）だけ
  function assignPicks() {
    // 視野の芯（カメラの向きの ±fov/2）に居る者を先に・近い順。余りの枠（左右 25°・本人の周り）は芯が済んでから（振り向きの先回り）
    const cHalf = Math.cos(Math.min(Math.PI, cam.fov / 2)), cEdge = Math.cos(Math.min(Math.PI, cam.fov / 2 + cfg.angIn)), ring2 = cfg.ringOut * cfg.ringOut;
    const core = (id) => { const vx = px[id] - cam.x, vz = pz[id] - cam.z, d = Math.hypot(vx, vz); return d < 1 || (vx * cam.dx + vz * cam.dz) / d >= cHalf; };
    let k = 0, coreN = 0;
    for (let i = 0; i < occN; i++) { const c = occ[i]; if (cellVis[c] !== 2) continue; for (let id = cellHead[c]; id >= 0; id = cellNext[id]) if (pick[id] && body[id] < 0 && st[id] === ST_ALIVE && holdT[id] <= time) { const co = core(id); if (co) coreN++; cand[k] = id; candD[k] = d2cam(id) + (co ? 0 : 1e9); k++; } }
    for (let m = 0, tries = 0; m < cfg.pickPerTick && k > 0 && tries < 16; tries++) {
      let bi = 0; for (let j = 1; j < k; j++) if (candD[j] < candD[bi]) bi = j;
      const id = cand[bi], isCore = candD[bi] < 1e9; cand[bi] = cand[k - 1]; candD[bi] = candD[k - 1]; k--;
      if (pickLive >= cfg.pickMax) {
        // 数が尽きた：視野の芯の兵の為にだけ、出す枠の左右の余り（25°）より外・本人の周りの外の体（＝映っていない側）を向きの遠い順に一つ返して回す。芯と余りの内の体は返さない（小さな首振りで出し入れしない）
        if (!isCore) break;
        let far = -1, fc = 2; for (let b = 0; b < POOL; b++) { const o = bodyId[b]; if (o < 0 || !pick[o] || st[o] !== ST_ALIVE || holdT[o] > time) continue; const ax = px[o] - cam.px, az = pz[o] - cam.pz; if (ax * ax + az * az < ring2) continue; const vx = px[o] - cam.x, vz = pz[o] - cam.z, d = Math.hypot(vx, vz) || 1, co = (vx * cam.dx + vz * cam.dz) / d; if (co < cEdge && co < fc) { fc = co; far = o; } }
        if (far < 0) break;
        if (canFn && !canFn(id)) { holdT[id] = time + 1; stat.pickWait++; continue; }
        unbind(far); pickLive--; stat.pickSwap++;
      } else if (canFn && !canFn(id)) { holdT[id] = time + 1; stat.pickWait++; continue; }
      if (!freeBodyN) { stat.starved++; break; }
      const b = freeBodies[--freeBodyN]; body[id] = b; bodyId[b] = id; bound++;
      if (bindFn && bindFn(id, b) === false) { body[id] = -1; bodyId[b] = -1; freeBodies[freeBodyN++] = b; bound--; holdT[id] = time + 3; stat.pickFail++; continue; }
      holdT[id] = time + 8;   // 被せたばかりの体は八秒 回さない（画面の端から歩いて入る兵を、入る前に返さない）
      pickLive++; stat.pickBinds++; m++;
    }
    stat.pickCore = coreN;
  }
  // 案 B：体（本物）が台本や上限の刈り込みで外された時に、つなぎが体の番号だけ帳へ返す口（onFree は呼ばない）。生きていれば帳の兵として残る＝数は同じ
  function release(id) {
    const b = body[id]; if (b < 0) return;
    body[id] = -1; bodyId[b] = -1; freeBodies[freeBodyN++] = b; bound--;
    const s = squadOf[id]; if (s >= 0 && st[id] === ST_ALIVE) { ox[id] = px[id] - sx[s]; oz[id] = pz[id] - sz[s]; }
    if (st[id] === ST_PARK) drop(id);
  }

  function tick(dt, c) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    time += dt; if (engagedNow !== 0) realT += dt; if (engagedNow > 0) engT += engagedNow * dt / 100;   // 斬り合いの無い間（前夜・静か）は速さの分母に入れない
    if (c) { cam.x = c.x; cam.z = c.z; const L = Math.hypot(c.dx, c.dz) || 1; cam.dx = c.dx / L; cam.dz = c.dz / L; if (c.fov) cam.fov = c.fov; cam.px = c.px ?? c.x; cam.pz = c.pz ?? c.z; cam.ok = true; }
    stepSquads(dt);
    stepClash(dt);
    { let pl = 0; for (let b = 0; b < POOL; b++) { const id = bodyId[b]; if (id >= 0 && pick[id] && st[id] === ST_ALIVE) pl++; } pickLive = pl; }   // 案 B：倒れた印の体は数えない（亡骸が映っている間も、空いた分は次の兵へ）
    rebuildGrid();
    assignBodies(dt);
    let bv = 0, pl = 0; for (let b = 0; b < POOL; b++) { const id = bodyId[b]; if (id < 0) continue; if (cellVis[cellOf[id]] === 2) bv++; if (pick[id] && st[id] === ST_ALIVE) pl++; }
    stat.bound = bound; stat.boundView = bv; pickLive = stat.pickLive = pl;
    if (t0) stat.tickMs = stat.tickMs * 0.9 + 0.1 * (performance.now() - t0);
  }

  // ---- 帳から出す口（地図・人数・音・行き先） ----
  function count(tm) { let c = 0; for (let s = 0; s < sqn; s++) if (sUsed[s] && sTeam[s] === tm && sN[s] > 0) c += sN[s]; for (let id = 0; id < n; id++) if (squadOf[id] < 0 && st[id] === ST_ALIVE && team[id] === tm) c++; return c; }
  function mapPoints(out) { let k = 0; for (let s = 0; s < sqn; s++) if (sUsed[s] && sN[s] > 0 && (k + 1) * 4 <= out.length) { out[k * 4] = sx[s]; out[k * 4 + 1] = sz[s]; out[k * 4 + 2] = sTeam[s]; out[k * 4 + 3] = sN[s]; k++; } return k; }
  // 隊の全部（音の戦線・決まり 6）：out：[x, z, 組, 人数, 斬り合い中なら1]×n。入れ物は呼ぶ側が使い回す
  function squadsOut(out) { let k = 0; for (let s = 0; s < sqn; s++) if (sUsed[s] && sN[s] > 0 && (k + 1) * 5 <= out.length) { const o = k * 5; out[o] = sx[s]; out[o + 1] = sz[s]; out[o + 2] = sTeam[s]; out[o + 3] = sN[s]; out[o + 4] = sFoe[s] >= 0 ? 1 : 0; k++; } return k; }
  // 近い隊から n 個（音の口の割り当て。決まり 6・21）。out：[x, z, 隊, 斬り合い中なら1]×n
  function nearSounds(x, z, m, out) {
    let k = 0; const used = cand; let un = 0;
    for (; k < m; k++) {
      let best = -1, bd = Infinity;
      for (let s = 0; s < sqn; s++) { if (!sUsed[s] || sN[s] <= 0) continue; let skip = false; for (let j = 0; j < un; j++) if (used[j] === s) { skip = true; break; } if (skip) continue; const d = (sx[s] - x) ** 2 + (sz[s] - z) ** 2; if (d < bd) { bd = d; best = s; } }
      if (best < 0) break; used[un++] = best;
      out[k * 4] = sx[best]; out[k * 4 + 1] = sz[best]; out[k * 4 + 2] = best; out[k * 4 + 3] = sFoe[best] >= 0 ? 1 : 0;
    }
    return k;
  }
  // 今いちばん戦っている所（任務の行き先。kaizen 2）：tm の隊が斬り合う所で両方の数の和が一番大きい所
  const hot = { x: 0, z: 0, n: 0, ok: false };
  function hottest(tm) { hot.ok = false; hot.n = 0; for (let s = 0; s < sqn; s++) { const t = sFoe[s]; if (t < 0 || sTeam[s] !== tm) continue; const m = sN[s] + sN[t]; if (m > hot.n) { hot.n = m; hot.x = (sx[s] + sx[t]) / 2; hot.z = (sz[s] + sz[t]) / 2; hot.ok = true; } } return hot; }

  // ---- 書き出し・読み込み（決まり 8）：数だけ ----
  function dump() {
    const sl = (a, m) => Array.from(a.subarray(0, m));
    return { v: 1, seed, rndCalls, time, n, sqn, clashAcc, realT, realK, engT, cfg: { killRate: cfg.killRate },
      px: sl(px, n), pz: sl(pz, n), yaw: sl(yaw, n), hp: sl(hp, n), ox: sl(ox, n), oz: sl(oz, n), tDead: sl(tDead, n), team: sl(team, n), st: sl(st, n).map((v) => v === ST_PARK ? ST_EMPTY : v), named: sl(named, n), kind: sl(kind, n), pick: sl(pick, n), look: sl(look, n), squadOf: sl(squadOf, n),
      sx: sl(sx, sqn), sz: sl(sz, sqn), gx: sl(gx, sqn), gz: sl(gz, sqn), sp: sl(sp, sqn), sTeam: sl(sTeam, sqn), sUsed: sl(sUsed, sqn), sAcc: sl(sAcc, sqn) };
  }
  function load(o) { dqH = 0; dqN = 0;
    for (let b = 0; b < POOL; b++) if (bodyId[b] >= 0) unbind(bodyId[b]);
    n = o.n; sqn = o.sqn; time = o.time; seed = o.seed; rnd = mulberry(seed); rndCalls = 0; for (let i = 0; i < o.rndCalls; i++) R();
    cfg.killRate = o.cfg.killRate; clashAcc = o.clashAcc || 0; realT = o.realT || 0; realK = o.realK || 0; engT = o.engT || 0;
    px.set(o.px); pz.set(o.pz); yaw.set(o.yaw); hp.set(o.hp); ox.set(o.ox); oz.set(o.oz); tDead.set(o.tDead); team.set(o.team); st.set(o.st); named.set(o.named); kind.set(o.kind); if (o.pick) pick.set(o.pick); else pick.fill(0); holdT.fill(0); look.set(o.look);
    sx.set(o.sx); sz.set(o.sz); gx.set(o.gx); gz.set(o.gz); sp.set(o.sp); sTeam.set(o.sTeam); sUsed.set(o.sUsed); sAcc.set(o.sAcc);
    sHead.fill(-1); sN.fill(0); squadOf.fill(-1); sqNext.fill(-1); sqPrev.fill(-1); body.fill(-1); freeN = 0;
    for (let id = n - 1; id >= 0; id--) { if (st[id] === ST_EMPTY) { freeIds[freeN++] = id; continue; } const s = o.squadOf[id]; if (s >= 0) { linkSquad(id, s); if (st[id] === ST_ALIVE) sN[s]++; } }
  }

  return {
    cfg, stat, cam, add, squad, freeSquad, park, kill, sync, tick, release, count, mapPoints, squadsOut, nearSounds, hottest, dump, load, noteRealKill, setEngaged,
    goal(s, x, z) { gx[s] = x; gz[s] = z; },
    squadXZ(s, o) { if (s < 0 || s >= sqn || !sUsed[s] || sN[s] <= 0) return 0; o.x = sx[s]; o.z = sz[s]; return sN[s]; },   // 地図の駒（隊の今の真ん中と人数）
    bodyOf: (id) => body[id], idOf: (b) => bodyId[b],
    onBind(fn) { bindFn = fn; }, onFree(fn) { freeFn = fn; }, onCan(fn) { canFn = fn; },
    isPick: (id) => pick[id] === 1, squadOfId: (id) => squadOf[id],
    get n() { return n; }, get bound() { return bound; }, get time() { return time; },
    pos(id, out) { out.x = px[id]; out.z = pz[id]; out.yaw = yaw[id]; out.hp = hp[id]; out.team = team[id]; out.look = look[id]; out.st = st[id]; out.squad = squadOf[id]; return out; },
    state: (id) => st[id], kindOf: (id) => kind[id], isViewCell: (id) => cellOf[id] >= 0 ? cellVis[cellOf[id]] : 0,
    // 死体（決まり 4・22）：倒れた所を古い順に。out：[x, z, yaw, 倒れた時刻]
    // 帳だけで倒れた者を古い順に取り出す。out：[x, z, yaw] の並び。返りは取れた数
    takeDead(out) { let k = 0; while (dqN > 0 && (k + 1) * 3 <= out.length) { const id = dq[dqH]; dqH = (dqH + 1) % DQ; dqN--; if (st[id] !== ST_DEAD || body[id] >= 0) continue; out[k * 3] = px[id]; out[k * 3 + 1] = pz[id]; out[k * 3 + 2] = yaw[id]; k++; } return k; },
    corpses(out) { let k = 0; for (let id = 0; id < n && (k + 1) * 4 <= out.length; id++) if (st[id] === ST_DEAD && body[id] < 0) { out[k * 4] = px[id]; out[k * 4 + 1] = pz[id]; out[k * 4 + 2] = yaw[id]; out[k * 4 + 3] = tDead[id]; k++; } return k; },
  };
}

// 戦が一つずつ持つ帳（?heichou=1 の時だけ戦が使う）。戦の始めに heichouReset() で空にする
export let heichou = createHeichou();
export function heichouReset(opt) { heichou = createHeichou(opt); return heichou; }
