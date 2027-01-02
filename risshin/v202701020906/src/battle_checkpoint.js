// 戦の途中の保存（kaito 11/8「少し前からやり直すが最初からになる。20〜30分の戦で途中が全部消えるのは最悪」）
// - 段（任務の①②③…）が進むたびに、その段の始まりを IndexedDB へ軽く書く（state.js の保存には触れない）。
//   書くのは段の番号・主人公の体力・両軍の残りの数・名のある将の生き死に・時刻だけ。兵や形は写さない。
// - 一時停止の「ここで保存」と、アプリを閉じた・裏へ回した時も、今の段の番号と体力・生き死にを書く。
// - 同じ戦をまた始めると、定義の resumeSteps（段の始まりを作り直す関数の並び）で、その段の始まりから続ける。
//   resumeSteps：[[段, (rt) => { その段へ入る }], …] を順に。目当ての段より前の段は声・見出し・知らせ・時の約束を出さずに流す。
//   resumeAt(rt, step)：続ける時に主人公を置く所（無ければ前の段の行き先の印の所）。
// - 戦が終わって結果へ進んだ時・一時停止の「やり直す」で最初から始める時に消す。
import { scenarioKey, BATTLES } from './state.js';
import { stageNow } from './stages.js';
import { F84CTX } from './f84_leak.js';   // 12/25 F84 ?f84ctx=1（続けた時に本人を保存の時の所へ）
import { seisekiOf, seisekiResume } from './cp_seiseki.js';   // 12/25 討ち取り・手柄も記録へ持たせて戻す（?k1225seiseki=0 で前）

const KEY = 'risshin-battle-cp';
let mem = null;   // 今の頁の写し（IndexedDB が無い所でも同じ頁の間は覚えておく）

const idOf = (rt) => rt.def?.key || rt.def?.id || String(rt.index);
const who = (G) => [scenarioKey(), G?.name || '', G?.rank ?? '', (G?.history || []).length].join('|');
// resumeSteps が数（N）なら、toStep(rt, n)（無ければ stage1〜stageN）を持つ戦の ①〜N を順に流す並びを作る
const GEN = new WeakMap();
// 12/19 F44（K564 落ちない・?f44ckpt=1 で入・既定は前のまま）：段の記録（resumeSteps）を持たない戦のうち五分を超える八戦（全218戦の数え・docs/status/f44_k564_retry_mem.md）は、
//   落ちた・描く力を失った後の読み直しで戦の始めからだった。空の段の並びを渡し、全戦と同じ「段0」の続け方（CP_START：二十秒ごとと失った時に書き、続ける時は
//   setup の時の約束を保存の時刻まで声も無く起こし、flags・両軍の数・名のある将の生き死に・本人の体力を戻す）で続けられるようにする
const F44CKPT = typeof location !== 'undefined' && /[?&]f44ckpt=1(&|$)/.test(location.search);
const F44CKPT_IDS = new Set(['nagashinojo', 'kinome', 'd07_mikatagahara', 'd10_nagashinojo', 'd11_shitaragahara', 'd14_takato', 'i10_okehazama', 'c15_yao',
  'tobinosu']);   // 12/25 F84（F44 の旗を引き継ぐ）：鳶ヶ巣山砦の夜襲（上限 3 分）も段の記録が無く、途中から続けられなかった（docs/status/f84_k564/zensen_cont.md）
const NO_STEPS = [];
function stepsOf(def) {
  if (!def) return null;
  if (F44CKPT && def.resumeSteps == null && F44CKPT_IDS.has(def.key || def.id)) return NO_STEPS;
  if (Array.isArray(def.resumeSteps)) {
    // [段, '関数の名'] は this[名](rt) を呼ぶ
    if (!def.resumeSteps.some((e) => typeof e[1] === 'string')) return def.resumeSteps;
    let list = GEN.get(def);
    if (!list) { list = def.resumeSteps.map(([k, f]) => [k, typeof f === 'string' ? function (rt) { this[f](rt); } : f]); GEN.set(def, list); }
    return list;
  }
  if (!Number.isInteger(def.resumeSteps) || (typeof def.toStep !== 'function' && typeof def.stage1 !== 'function')) return null;
  let list = GEN.get(def);
  if (!list) {
    list = [];
    for (let n = 1; n <= def.resumeSteps; n++) list.push([n, function (rt) { if (rt.flags) rt.flags.holdPlayer = false; if (this.toStep) this.toStep(rt, n); else this['stage' + n]?.(rt); }]);
    GEN.set(def, list);
  }
  return list;
}
export const resumable = (rt) => !!(rt && stepsOf(rt.def) && !rt.def.town && !rt.def.dojo && !rt.def.mapCastle);

// 今の段（定義の checkpointStep → F.step → stages.js の段）
export function cpStep(rt) {
  const d = rt.def?.checkpointStep?.(rt);
  if (d !== undefined && d !== null) return d;
  const s = rt.flags?.step;
  if (typeof s === 'number' || typeof s === 'string') return s;
  try { const st = stageNow(rt); return st ? st.i : null; } catch (e) { return null; }
}
const stepIndex = (rt, step) => stepsOf(rt.def).findIndex((e) => e[0] === step);
// 11/19 K365（cloud-14 の照らし）：最初の段（段0）は resumeSteps に無いので記録が書かれず、本能寺（〜400秒）・岩村（〜200秒）などは
//   段0で倒れると最初からになった。段0の間は START の印で二十秒ごとに書き、続ける時は setup の時の約束を消さずに、保存の時刻まで音もなく早送りする
export const CP_START = '@start';
const atStart = (rt, step) => step === CP_START || (!rt._cpReached && stepIndex(rt, step) < 0);
const known = (rt, step) => step === CP_START || stepIndex(rt, step) >= 0;

// 12/2 落ちの安全網：写しは localStorage でなく IndexedDB に、段の区切り（段に入った時・保存の札・閉じる時）でだけ書く。
//   二十秒ごとの書き足しは頁の覚え（mem）だけ。起きた時に IndexedDB から mem へ読み、cpReady で待てる（落ちた後の自動の続き）
const IDB = 'risshin-cp', ST = 'cp';
let dbP = null;
let touched = false;   // この頁で記録を書いた・消した（読み込み中でも、前の記録で戻したり上書きしたりしない）
const dropOld = () => { try { localStorage.removeItem(KEY); } catch (e) { /* 消せなければ次に */ } };   // 前の版の localStorage の写し
function db() {
  if (dbP) return dbP;
  dbP = new Promise((ok) => {
    try {
      if (typeof indexedDB === 'undefined') return ok(null);
      const q = indexedDB.open(IDB, 1);
      q.onupgradeneeded = () => { try { q.result.createObjectStore(ST); } catch (e) { /* ある */ } };
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null);
    } catch (e) { ok(null); }
  });
  return dbP;
}
function idbPut(v) {
  touched = true;
  if (!v) dropOld();   // 12/25 I-5：消す時は写しも消す（残すと終わった戦の記録が次の起動でよみがえる）
  db().then((d) => { if (!d) return; try { const tx = d.transaction(ST, 'readwrite'); tx.oncomplete = dropOld; if (v) tx.objectStore(ST).put(v, KEY); else tx.objectStore(ST).delete(KEY); } catch (e) { /* 書けなければ覚えだけ */ } });
}
export const cpReady = (async () => {
  let s = null, old = null;
  try { s = localStorage.getItem(KEY); } catch (e) { s = null; }
  // 前の版の localStorage の写しは IndexedDB へ移す。12/25 I-5：移し先に書けるまで消さない（壊れた写しはすぐ消す）
  if (s) { try { old = JSON.parse(s); } catch (e) { old = null; } if (!old) dropOld(); }
  const d = await db();
  let v;   // 読めなかった時は undefined のまま（記録が無いと言えないので、写しを書かない）
  if (d) v = await new Promise((ok) => { try { const q = d.transaction(ST, 'readonly').objectStore(ST).get(KEY); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(undefined); } catch (e) { ok(undefined); } });
  if (touched) return mem;
  if (v) dropOld();
  else if (v === null && old) idbPut(old);   // 写しは書けた後（oncomplete）に消える
  if (!mem) mem = v || old;
  return mem;
})().catch(() => mem);
export function readCheckpoint() { return mem; }
// 12/05 クラウドさ（kaito 12/04 web「急に画面が読み込みになって最初からやり直しにさせられた」）：段の境・描く力を失った時の読み直しは、
//   段の始まりを IndexedDB へ書いた直後に八十ミリ秒で頁を捨てるので、書き込みが済まずに消え、読み直した後に途中の記録が無く最初から始まる事があった。
//   続きの印（resumeReload の rec・sessionStorage/localStorage に同期で置く）に写しも持たせ、読み直した後にここで覚えへ戻す（新しい方を使う）
export function adoptCheckpoint(cp) {
  if (!cp || cp.v !== 1 || !cp.id) return;
  if (mem && mem.id === cp.id && (mem.at || 0) >= (cp.at || 0)) return;
  mem = cp; idbPut(cp);
}
export function clearCheckpoint(rt) {
  const cp = readCheckpoint();
  if (rt && cp && cp.id !== idOf(rt)) return;
  mem = null;
  idbPut(null);
}
// 同じ人・同じ戦の保存だけを返す
export function checkpointFor(G, id) {
  const cp = readCheckpoint();
  return cp && cp.v === 1 && cp.id === id && cp.who === who(G) ? cp : null;
}

// stageStart：段に入った時の書き込み（段の始まりの時刻を持つ）。でなければ今の体力と生き死にだけを足す
// persist：IndexedDB にも書くか（段に入った時・段が変わった時はいつも書く。二十秒ごとの書き足しは false）
export function writeCheckpoint(rt, stageStart = false, persist = true) {
  if (!resumable(rt) || rt.over || !rt.player?.u?.alive) return false;
  if (rt.flags?.k652m === 'on' && !rt.def?.cpMore) return false;   // 11/29 cpMore：続きの段を自分の段の番号（checkpointStep・resumeSteps）で記録する戦（第二次木津川口）だけは書く   // 勝った後の続きの段の間は書かない（段の番号が元の戦の物とずれ、続けると別の段に落ちる）
  let step = cpStep(rt);
  if (stepIndex(rt, step) >= 0) rt._cpReached = true;
  else if (atStart(rt, step)) step = CP_START;
  else return false;
  const prev = readCheckpoint();
  const same = prev && prev.id === idOf(rt) && prev.step === step && prev.who === who(rt.G);
  const u = rt.player.u, dead = [], alive = { a: 0, b: 0 };
  for (const q of rt.army.units) {
    if (q.isPlayer) continue;
    if (q.alive && !q.gone && !q.fleeing) alive[q.team === 0 ? 'a' : 'b']++;
    if (q.name && !q.alive && !q.civ && !q.isCourier) dead.push(q.name);
  }
  const cp = {
    v: 1, id: idOf(rt), who: who(rt.G), step,
    t0: step === CP_START ? 0 : stageStart || !same ? Math.round(rt.flags?.tS ?? rt.t) : prev.t0,
    t: Math.round(rt.t), hp: Math.round(u.hp / (u.maxHp || 100) * 100) / 100,
    dead: [...new Set(dead)].slice(0, 60), alive, at: Date.now(),
    flags: flagsOf(rt), groups: groupsOf(rt), gx: groupLooks(rt),
    zones: zonesOf(rt), ...(typeof seisekiOf === 'function' && seisekiOf(rt)),
    bid: BATTLES[rt.index]?.id || null, goal: goalOf(rt),
    // K363：戦を始める時に「途中から続ける」を選ばせる札に、どこから続くかを字で見せる（今の右上の任務の一行）
    label: String((rt.objectives || []).find((o) => o.id === 'main')?.text || '').slice(0, 40),
  };
  // 12/25 F84 ?f84ctx=1（K564・K727）：本人の居た所と向き。続けた時に段の始まりの置き所（resumeAt・前の段の行き先）でなく、ここへ戻す（docs/status/f84_k564/cont.md）
  // 12/25 F84 ?f84ctx=1：右上の任務の札（字・種・済み・進み）。段0 の記録から続けると任務が戦の始めの段から流し直しになり、保存の時の札へ戻らなかった（設楽原 ②→①）
  if (F84CTX) { try { cp.objs = (rt.objectives || []).slice(0, 12).map((o) => ({ id: String(o.id), text: String(o.text || '').slice(0, 80), kind: o.kind || 'main', state: o.state || '', progress: typeof o.progress === 'string' ? o.progress.slice(0, 20) : '', count: typeof o.count === 'string' ? o.count.slice(0, 20) : '' })); cp.mono = rt._monoCur || null; cp.lastMainDone = typeof rt.lastMainDone === 'string' ? rt.lastMainDone.slice(0, 80) : null; } catch (e) { /* 札が無ければ書かない */ } }
  if (F84CTX) cp.pp = [Math.round(u.pos.x * 10) / 10, Math.round(u.pos.z * 10) / 10, Math.round((u.heading || 0) * 100) / 100];
  mem = cp;
  if (persist || stageStart || !same) idbPut(cp);
  rt._cpStep = step;
  return true;
}

// 12/25 F84 ?f84ctx=1：保存の時の本人の所（cp.pp）。歩ける所でなければ（walkable が段差・柵の際で落とす所。遊び手は立てていた）、近い順に十m の内の歩ける所を探す。無ければ null（前の置き方）
function ppSpot(rt, cp) {
  if (!F84CTX || !Array.isArray(cp.pp) || !Number.isFinite(cp.pp[0]) || !Number.isFinite(cp.pp[1])) return null;
  const W = rt.world, x = cp.pp[0], z = cp.pp[1], ok = (a, b) => { try { return W.walkable?.(a, b) !== false; } catch (e) { return false; } };
  if (ok(x, z)) return { x, z, heading: cp.pp[2] };
  for (let r = 1; r <= 10; r += 1) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (ok(px, pz)) return { x: px, z: pz, heading: cp.pp[2] }; }
  return null;
}
// 12/25 F84 ?f84ctx=1：保存の時の任務の札へ戻す（段を流し直した後・本人を置いた後）。保存に無い札（戦の始めの段の札）は外し、有る札は字と済みを保存の時へ
function restoreObjs(rt, cp) {
  if (!F84CTX || !Array.isArray(cp.objs) || !cp.objs.length || !Array.isArray(rt.objectives)) return;
  try {
    const keep = new Set(cp.objs.map((o) => o.id)), now = new Map(rt.objectives.map((o) => [String(o.id), o]));
    const list = [];
    for (const s of cp.objs) {
      const o = now.get(s.id) || { id: s.id, t: rt.t, cue: '', cueT: 0 };
      o.text = s.text; o.kind = s.kind; o.state = s.state; o.progress = s.progress; o.count = s.count;
      list.push(o);
    }
    for (const o of rt.objectives) if (!keep.has(String(o.id)) && o.kind !== 'main') list.push(o);   // 脇の札（kind が main でない一時の札）は残す
    rt.objectives.length = 0; rt.objectives.push(...list);
    if (cp.mono) rt._monoCur = cp.mono;
    if (cp.lastMainDone) rt.lastMainDone = cp.lastMainDone;
    if (rt.missionGuide) rt.missionGuide.scan = 0;
    rt.flags.f84objs = 1;
  } catch (e) { /* 戻せなければ流し直した札のまま */ }
}
// 選ぶ札に出す今の任務の一行（K363：何の途中かが分かるように）
function goalOf(rt) {
  try { const o = (rt.objectives || []).find((q) => q.kind === 'main' && q.state !== 'done' && q.text); return o ? String(o.text).slice(0, 40) : ''; } catch (e) { return ''; }
}
// 11/9 kaito 天王寺「途中から始めると兵力の数が戻り、倒した備・馬印が元に戻る」（全戦）：
//   段を流し直すだけでは、その段の中で倒した数（flags の ek・ak など）と、減らした備が戻ってしまう。
//   保存の時の flags の素の値（数・真偽・字）と、備ごとの生きている数を書いておき、流し直した後に戻す
function flagsOf(rt) {
  const o = {}, F = rt.flags || {};
  for (const k of Object.keys(F)) {
    const v = F[k];
    if (typeof v === 'boolean' || typeof v === 'string' && v.length < 40 || typeof v === 'number' && Number.isFinite(v)) o[k] = v;
  }
  return o;
}
// 12/05 owner-2：城攻めの郭の持ち主（siege_zones.js）も保存して戻す。flags の「郭を取った」だけが戻り、郭の持ち主が敵のままだと、
//   奥の郭を取っても勝ちの条件がそろわず時間切れになる（箕作 12/05 の実機：落ちて写しから続け、本丸で12分待って負け）
const siegeOf = (rt) => Object.values(rt.flags || {}).find((v) => v && Array.isArray(v.zones) && v.byId && typeof v.tick === 'function');
const zonesOf = (rt) => siegeOf(rt)?.zones.filter((z) => z.owner === 'friend').map((z) => z.id);
function restoreZones(rt, ids) {
  const SZ = ids?.length && siegeOf(rt);
  if (SZ) for (const id of ids) { const z = SZ.byId[id]; if (z) { z.owner = z.state = 'friend'; z.fallen = z.retreated = true; z.holdT = 0; } }
}
const groupKey = (g) => `${g.team}|${g.name || g.label || ''}`;
const liveIn = (g) => (g.units || []).filter((u) => u.alive && !u.gone && !u.isPlayer && !u.civ && !u.isStruct);
function groupsOf(rt) {
  const o = {};
  for (const g of rt.army.groups || []) { const k = groupKey(g); o[k] = (o[k] || 0) + liveIn(g).length; }
  // 続けた後の見張りで映っていて片付けを待っている余りは、次の保存へ持ち越さない（持ち越すと続けるたびに兵が増える）
  const w = CPMIHARI && rt._cpWatch;
  if (w) for (const [k, n] of Object.entries(w.saved)) {
    if (!(o[k] > n)) continue;
    o[k] = !w.pool ? n : o[k] - Math.max(0, [...w.pool].filter((u) => stays(u) && groupKey(u.group) === k).length - n);
  }
  return o;
}
// 備の姿（真ん中・家・下知・兵の種類ごとの数）。段の中の出来事で出た備は、段を流し直しても出てこないので、これで作り直す
function groupLooks(rt) {
  const o = {};
  for (const g of rt.army.groups || []) {
    if (g.isPlayerSquad) continue;
    const live = liveIn(g);
    if (!live.length) continue;
    const k = groupKey(g), e = o[k] || (o[k] = { x: 0, z: 0, n: 0, f: g.faction || '', o: g.order || 'hold', ty: {} });
    for (const u of live) { e.x += u.pos.x; e.z += u.pos.z; e.n++; const t = u.type === 'busho' ? 'samurai' : u.type; if (['samurai', 'ashigaru', 'gun', 'bow', 'cavalry'].includes(t)) e.ty[t] = (e.ty[t] || 0) + 1; }
  }
  for (const e of Object.values(o)) { e.x = Math.round(e.x / e.n); e.z = Math.round(e.z / e.n); delete e.n; }
  return o;
}
// 足りない備を作り直す（名のある将は作らない。種類ごとの数だけ。保存の時の数を超えない）
function refillGroups(rt, saved, looks) {
  const have = {};
  for (const g of rt.army.groups || []) { const k = groupKey(g); have[k] = (have[k] || 0) + liveIn(g).length; }
  for (const [k, e] of Object.entries(looks)) {
    let need = (saved[k] || 0) - (have[k] || 0);
    if (need <= 0) continue;
    const team = Number(k.split('|')[0]), name = k.slice(k.indexOf('|') + 1);
    const list = [];
    for (const [type, n] of Object.entries(e.ty)) { const m = Math.min(n, need); if (m > 0) { list.push({ type, n: m }); need -= m; } }
    if (!list.length) continue;
    try {
      const g = rt.army.addGroup({ team, faction: e.f || undefined, name: name || undefined, order: e.o === 'flee' ? 'hold' : e.o, aggro: 16, anchor: { x: e.x, z: e.z }, fixed: true });
      g.cpRefill = true;
      rt.army.spawn(g, list);
      g.leader = g.units.find((u) => u.type === 'samurai') || g.units[0] || null;
    } catch (err) { console.error('備の作り直し', k, err); }
  }
}

// 備の数を保存の時まで減らす（増やしはしない）。要の将（invuln）と名のある将は残し、後ろの兵から片付ける
function trimGroups(rt, saved, only = null) {
  const byKey = new Map();
  // 保存の時に無かった備（その後に出る隊・もう消えた隊）は 0 人として片付ける。本人の組は触らない
  //   only（続けた後の見張り）：その備の名の物だけを見る。保存に無い名の備（後で出る新手）は触らない
  for (const g of rt.army.groups || []) { if (g.isPlayerSquad) continue; const k = groupKey(g); if (only && !only.has(k)) continue; if (!(k in saved)) saved = { ...saved, [k]: 0 }; (byKey.get(k) || byKey.set(k, []).get(k)).push(...liveIn(g)); }
  const out = [];
  for (const [k, list] of byKey) {
    let extra = list.length - saved[k];
    if (extra <= 0) continue;
    // 作り直した備（cpRefill）の兵から先に片付ける（本物の備の方が段の筋書きと持ち場を持つ）
    const order = [...list].sort((a, b) => (b.group?.cpRefill ? 1 : 0) - (a.group?.cpRefill ? 1 : 0) || (a.name ? 1 : 0) - (b.name ? 1 : 0) || (a === a.group?.leader ? 1 : 0) - (b === b.group?.leader ? 1 : 0));
    for (const u of order) { if (extra <= 0) break; if (u.invuln) continue; out.push(u); extra--; }
  }
  return out;
}

// 12/26（kaito の一番の禁止「映っている兵が近づくと消えるは一度でも一切禁止」）：続けた後の見張りは、映っている兵をその場で片付けない。
//   前は、画面の中・霧の手前の味方が目の前でその場から消えた（森部の二段目で 20 秒に 133 人）。敵は背を向けて大勢が歩き去る。
//   映っていない兵（画面の外・霧の奥）だけをすぐ外し、映っている兵は残して戦わせ、外へ出た次の見回り（一秒ごと）で外す。
//   二分を過ぎても待っている兵が居る間は、その時に居た兵（w.pool。後から出る新手は入れない）だけを見続ける。?cpmihari=0 で前
const CPMIHARI = typeof location === 'undefined' || !/[?&]cpmihari=0(&|$)/.test(location.search);
const SEEN_R = 3;   // 兵の丈・旗・画面の縁の余り（m）
let seenV = null;   // 使い回す（毎回作らない）
export function cpSeen(rt, u) {
  const cam = rt.camera;
  if (!cam?.position || !u.pos) return false;   // カメラの無い所（node の試し）は映らない
  // 霧の奥：霧の端（山の霞む戦は world.vis・遠くの兵まで描く戦は bodySight）より遠い
  const far = Math.max(Math.min(rt.world?.vis ?? Infinity, rt.scene?.fog?.far ?? Infinity), rt.world?.def?.bodySight || 0), p = cam.position;
  if (Math.hypot(u.pos.x - p.x, u.pos.y - p.y, u.pos.z - p.z) - SEEN_R > far) return false;
  const v = (seenV ||= p.clone()).set(u.pos.x, u.pos.y + 1.5, u.pos.z).applyMatrix4(cam.matrixWorldInverse), e = cam.projectionMatrix.elements, z = Math.max(0, -v.z);
  return -v.z > -SEEN_R && Math.abs(v.x) - SEEN_R <= z / e[0] && Math.abs(v.y) - SEEN_R <= z / e[5];
}
// 待つ間に討たれた・手負い・逃げた兵は数えない（数えると、その分だけ余計に外して保存の数を割る）
const stays = (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut;
// 余りのうち、今外す兵と待つ数を出す。外す順の組（作り直した備→並の兵→名のある兵→組の頭）の数は前と同じで、同じ組の中では映っていない兵から外す
function trimUnseen(rt, w, only) {
  const byKey = new Map();
  for (const g of rt.army.groups || []) {
    if (g.isPlayerSquad) continue;
    const k = groupKey(g); if (!only.has(k)) continue;
    (byKey.get(k) || byKey.set(k, []).get(k)).push(...liveIn(g).filter((u) => stays(u) && (!w.pool || w.pool.has(u))));
  }
  const rank = (u) => (u.group?.cpRefill ? 0 : 4) + (u.name ? 2 : 0) + (u === u.group?.leader ? 1 : 0);
  const out = []; let wait = 0;
  for (const [k, list] of byKey) {
    let extra = list.length - w.saved[k];
    if (extra <= 0) continue;
    const order = list.filter((u) => !u.invuln).sort((a, b) => rank(a) - rank(b));
    for (let i = 0, j; i < order.length && extra > 0; i = j) {
      for (j = i; j < order.length && rank(order[j]) === rank(order[i]); j++);
      let n = Math.min(extra, j - i); extra -= n;
      for (let q = i; q < j && n > 0; q++) if (!cpSeen(rt, order[q])) { out.push(order[q]); n--; }
      wait += n;
    }
  }
  return { out, wait };
}
// 見張りの片付け。歩いて去らせず（背を向けた群れに見える）、映っていない兵だけをその場で外す。待つ数を返す
function watchTrim(rt, w, only, dup) {
  if (!CPMIHARI) { vanish(rt, trimGroups(rt, w.saved, only)); if (dup) vanish(rt, dedupeNamed(rt)); return 0; }
  rt.camera?.updateMatrixWorld?.();
  const A = rt.army, was = A._despawnNow, now = (list) => { A._despawnNow = true; try { vanish(rt, list); } finally { A._despawnNow = was; } };
  const t = trimUnseen(rt, w, only);
  now(t.out);
  let wait = t.wait;
  if (dup || w.dup) {   // 同じ名の将の二人目も、映っている間は待つ
    const two = dedupeNamed(rt).filter((u) => !w.pool || w.pool.has(u)), off = two.filter((u) => !cpSeen(rt, u));
    now(off);
    w.dup = two.length > off.length;
    wait += two.length - off.length;
  }
  return wait;
}

// 保存の時の数がもう居る備（討ち尽くした備は 0 人）の布陣の行は、見張りの間は立てない（fujin_place.js が同じコマで立てる前に印を付ける）。
//   立てる→次のコマで外す→行が取っておきへ戻ってまた立てる、の繰り返しで、映る所の兵を残すと本人の目の前に備が急に現れた（桶狭間 雨待ち）。
//   行は取っておきの列に置いたまま、立てる遠さの倍率（reachK）を極小にして「まだ遠い行」にする。列から抜くと、戦の筋書きが敵の取っておきを捨てる所
//   （本能寺の二条・伊賀の空城の朝・山崎の総崩れ）から漏れ、後で返した時に敵が戻る。元の行は _cpR。軽い描き（fujin_light.js）は _cpR の行を描かない
const HOLD_K = 1e-6;
const holdRow = (r) => ({ ...r, reachK: HOLD_K, _cpR: r });
function holdRows(rt, w) {
  const F = rt.flags;
  if (!F._fj || (rt.t + 0.25 < (F._fjPendT || 0) && !F._fjNext?.length)) return;   // 戦の秒はこの後・fujinTick の前に一コマぶん進む（battle.js）ので、少し手前から見る
  const live = {};
  for (const g of rt.army.groups) { const k = groupKey(g); if (k in w.saved) live[k] = (live[k] || 0) + liveIn(g).filter(stays).length; }
  const full = (k) => k in w.saved && (live[k] || 0) >= w.saved[k];
  for (const P of [F._fjPend, F._fjNext]) {
    for (let i = 0; i < (P?.length || 0); i++) if (P[i] && !P[i]._cpR && full(`${P[i].side === 1 ? 1 : 0}|${P[i].name}`)) P[i] = holdRow(P[i]);
  }
  // 外し切った組の行も同じ（残すと fujin_place.js の片付けが行を戻して同じコマで立てる）。討たれて空いた組は触らない
  for (let i = F._fj.length - 1; i >= 0; i--) {
    const g = F._fj[i];
    if (g?._fjR && g.units?.length && g.units.every((u) => u.gone && u._shrunk) && full(groupKey(g))) { F._fj.splice(i, 1); (F._fjPend ||= []).push(holdRow(g._fjR)); }
  }
}
const heldRows = (rt) => [rt.flags._fjPend, rt.flags._fjNext].some((P) => P?.some((r) => r?._cpR));
// 見張りの時が過ぎたら、行の所が映っていない行から印を外す
function giveRows(rt) {
  const F = rt.flags, seen = (x, z) => cpSeen(rt, { pos: { x, y: rt.world?.heightAt?.(x, z) ?? 0, z } });
  for (const P of [F._fjPend, F._fjNext]) for (let i = 0; i < (P?.length || 0); i++) {
    const r = P[i]; if (!r?._cpR) continue;
    const h = Math.max(r.w || 20, r.d || 10) / 2;
    if (!(seen(r.x, r.z) || seen(r.x - h, r.z) || seen(r.x + h, r.z) || seen(r.x, r.z - h) || seen(r.x, r.z + h))) P[i] = r._cpR;
  }
}
// 隊を音もなく片付ける（段を流した時に逃げた敵・保存の時に討たれていた名のある将）
function vanish(rt, units) {
  const A = rt.army;
  const bark = rt.hud.bark, say = rt.say;
  rt.hud.bark = () => {}; rt.say = () => {};   // 「落ち延びた」の知らせを出さない
  try { for (const u of units) if (u && !u.isPlayer && !u.gone) A.despawn ? A.despawn(u) : drop(A, u); }
  finally { rt.hud.bark = bark; rt.say = say; }
  try { A.rebuildGrid?.(); } catch (e) { /* 次のコマで作り直される */ }
}
function drop(A, u) {
  {
    if (u.mesh) A.scene?.remove(u.mesh);
    const i = A.units.indexOf(u); if (i >= 0) A.units.splice(i, 1);
    if (u.group) { const j = u.group.units.indexOf(u); if (j >= 0) u.group.units.splice(j, 1); }
    u.alive = false; u.gone = true;
  }
}

// 済んだ段の時の約束（援軍が着く・備が出る等）は、捨てずに音もなく今起こす（11/9 kaito 天王寺「再開すると味方の兵だけ消えている」）。
//   約束が新しい約束を作れば、それも三巡まで。五分より先の約束は、その段の間に来なかった物として捨てる
function fireQuiet(rt, n0) {
  for (let round = 0; round < 3 && rt.timers.length > n0; round++) {
    const due = rt.timers.splice(n0).filter((tm) => tm.t <= 300 && !tm.duringPrelude);
    for (const tm of due) { try { tm.fn(rt); } catch (e) { console.error('段の約束の作り直し', e); } }
  }
}
// 戻さない flags（K363 kaito 11/17 天王寺「直前から再開の時、自分を操作できない・攻撃ができない」）：
//   台詞の間の操作の止め（holdPlayer）などを保存の時のまま戻すと、動こうとした時だけ解け、立ち止まって攻撃が効かなかった。
//   操作・見せ場・終わりの印は、流し直した段の値のままにする
const NO_RESTORE = /^(holdPlayer|playerHold|freeze|cine|lockCam|lockPlayer)|^(ending|over|ended|talking|busy|k652m)$/; const waitMark = (k) => k === 'next' && !(typeof location !== 'undefined' && /[?&]tsu3=0(&|$)/.test(location.search));   // k652m＝勝った後の続きの段の印（tokugawa_more.js）。戻すと元の段の dp に続きの毎コマが走って落ちた（田野）
// 12/26 途中から続ける（?tsu3=0 で前）。waitMark＝flags.next「段の隊が崩れた。次の段へ移る待ち」の印（k03・k14・k16。上の行に置くのは試しが行ごと取り出すため）。
//   次の段へ送る時の約束は戻らないので、印だけ戻すと段が二度と進まない。戻さなければ、崩れた条件がもう一度満たされて一度だけ次へ進む
const TSU3_OFF = typeof location !== 'undefined' && /[?&]tsu3=0(&|$)/.test(location.search);
// 同じ名の将が二人いれば一人にする（K363「毛利勝永が2体出る」）：段を順に流すと、前の段と今の段の両方で同じ将を出す戦がある。
//   flags が指している方を残し、無ければ一番新しく出た方を残す
function dedupeNamed(rt) {
  const ref = new Set();
  for (const v of Object.values(rt.flags || {})) {
    if (v && typeof v === 'object') { if (v.pos && v.name) ref.add(v); else if (v.leader?.name) ref.add(v.leader); }
  }
  const by = new Map();
  for (const u of rt.army.units) {
    if (!u.name || u.type !== 'busho' || !u.alive || u.gone || u.isPlayer || u.civ || u.isStruct || u.isCourier) continue;
    const k = u.team + '|' + u.name; (by.get(k) || by.set(k, []).get(k)).push(u);
  }
  const out = [];
  for (const list of by.values()) {
    if (list.length < 2) continue;
    // 一番新しく出た方（後の段の持ち場）を残す。flags が指していれば、その中の一番新しい方。不死身の要の将も二人目は下げる
    const keep = list.filter((u) => ref.has(u)).pop() || list[list.length - 1];
    for (const u of list) if (u !== keep && !u.group?.allowDupName) out.push(u);
  }
  return out;
}
// 進軍の列の始めの札（march_open.js の id 'march'）を外す。札を消す時の約束（dropMarch）は rt.timers.length = 0 で消えるので、
//   同じ決まり（戦の任務の札が出たか九十秒で消す）をここで掛け直す。まだ戦の札が無い時は札を残して待つ。?tsu3=0 で前
function dropMarchCard(rt) {
  const i = (rt.objectives || []).findIndex((o) => o.id === 'march');
  if (i < 0 || rt.over) return;
  if (rt.t > 90 || rt.objectives.some((o) => o.id !== 'march' && o.kind === 'main')) { rt.objectives.splice(i, 1); if (rt.missionGuide) rt.missionGuide.scan = 0; return; }
  rt.after(0.5, () => dropMarchCard(rt));
}
// 段の始まりへ作り直す。戦の始め（setup の後・最初のコマ）に一度だけ呼ぶ
export function applyCheckpoint(rt, cp) {
  if (cp.step === CP_START) return applyStart(rt, cp);
  const steps = stepsOf(rt.def), k = stepIndex(rt, cp.step);
  if (k < 0) return false;
  const hud = rt.hud, keep = { say: rt.say, banner: rt.banner, bark: hud.bark, hbanner: hud.banner };
  const quiet = () => { rt.say = () => {}; rt.banner = () => {}; hud.bark = () => {}; hud.banner = () => {}; };
  const loud = () => { rt.say = keep.say; rt.banner = keep.banner; hud.bark = keep.bark; hud.banner = keep.hbanner; };
  // 戦の前の話・開戦の約束（setup の after）は流さない
  rt.timers.length = 0;
  // 開戦の溜め（prelude.js の陣中の間・太鼓）は戦の始めだけ。続ける時は次のコマで解く（解かないと途中の段で兵と筋書きの時計が最大35秒止まる。K211 11/14）
  if (rt.prelude && rt.prelude !== 'done') rt.prelude.danger = true;
  rt.t = Math.max(rt.t, cp.t ?? cp.t0 ?? 0);   // 保存した時の時刻（flags の時刻と合わせる）
  rt.setPhase?.('battle');
  const pinOf = () => { try { const g = rt.def.goalSignTarget?.(rt) || rt.def.missionPin?.(rt); return g && Number.isFinite(g.x) ? { x: g.x, z: g.z } : null; } catch (e) { return null; } };
  let from = null;   // 段の始まりの所＝前の段の行き先（行き先の手前に置くと、着けば済む段がすぐ済んでしまう）
  // K365 クラウド：段を流し直している間の印（戦の側が「前の小さな段を待つ」所を飛ばせるように。信貴山の麓の段）
  rt.resumingCp = true;
  for (let i = 0; i <= k; i++) {
    const last = i === k, n0 = rt.timers.length;
    if (last && i > 0) from = pinOf();
    if (!last) quiet();
    try { steps[i][1].call(rt.def, rt); } catch (e) { console.error('段の作り直し', steps[i][0], e); }
    finally { if (!last) { fireQuiet(rt, n0); loud(); rt.timers.length = n0; } }
    // 保存した段の中で、保存の時までに来ていた約束（段の始まりから cp.t - cp.t0 秒のうち）も音もなく起こす
    if (last && Number.isFinite(cp.t) && Number.isFinite(cp.t0) && cp.t > cp.t0) {
      const span = cp.t - cp.t0, due = [];
      for (let j = rt.timers.length - 1; j >= n0; j--) if (rt.timers[j].t <= span && !rt.timers[j].duringPrelude) due.push(...rt.timers.splice(j, 1));
      if (due.length) { quiet(); try { for (const tm of due.reverse()) { try { tm.fn(rt); } catch (e) { console.error('段の約束の作り直し', e); } } } finally { loud(); } }
    }
  }
  rt.resumingCp = false;
  // 前の段で逃げた敵は、もう戦場にいない
  vanish(rt, rt.army.units.filter((u) => u.team !== 0 && (u.fleeing || u.group?.routed || u.group?.order === 'flee')));
  // 保存の時に討たれていた名のある将（不死身の要の将は除く）
  const dead = new Set(cp.dead || []);
  if (dead.size) vanish(rt, rt.army.units.filter((u) => u.name && u.alive && dead.has(u.name) && !u.invuln));
  // 倒した数・旗・馬印などの flags の素の値と、減らした備の数を保存の時に戻す（段の番号は流した段のまま）
  if (cp.flags) for (const [k, v] of Object.entries(cp.flags)) { const cur = rt.flags[k]; if (k !== 'step' && !NO_RESTORE.test(k) && !waitMark(k) && (cur === undefined || cur === null || typeof cur !== 'object' && typeof cur !== 'function')) rt.flags[k] = v; }
  restoreZones(rt, cp.zones);
  // 段を始めから作り直す戦は、その段の寄せ手の名を cpFreeGroups で挙げる：保存の残りの数へ詰めない（詰めると段の寄せが数人に削られる）。?tsu3=0 で前
  const free = TSU3_OFF ? null : rt.def.cpFreeGroups?.(cp.step);
  if (free?.length && cp.groups) cp = { ...cp, groups: Object.fromEntries(Object.entries(cp.groups).filter(([k]) => !free.includes(k))) };
  if (cp.groups) vanish(rt, trimGroups(rt, cp.groups));
  if (cp.groups && cp.gx) refillGroups(rt, cp.groups, cp.gx);
  vanish(rt, dedupeNamed(rt));
  rt.def.afterResume?.(rt);   // 12/05 owner-2：数と flags を戻した後に、戦の側が約束・下知を掛け直す（金ヶ崎の退き）
  // 備の置き場（fujin_place・depth_reserve）は次のコマで本物の備を出すので、作り直した備と二重になり兵が倍になった
  //   （K363 天王寺：秋田・浅野などの備が45→90、全部で 2400→3900 人で重い）。続けた後しばらくは、出た備を保存の時の数まで詰める
  if (cp.groups) rt._cpWatch = { saved: cp.groups, known: new Set(rt.army.groups), n: rt.army.groups.length, until: rt.t + 120 };
  rt.flags.holdPlayer = false;
  // 主人公：体力は保存の時（少なくとも四割）。置き場は定義の resumeAt、無ければ前の段の行き先
  const u = rt.player.u;
  u.hp = Math.max((u.maxHp || 100) * 0.4, (u.maxHp || 100) * (cp.hp || 1));
  let at = rt.def.resumeAt ? rt.def.resumeAt(rt, cp.step, from) : from;   // 三つ目に既定の置き場（前の段の行き先）を渡す
  // 12/25 F84 ?f84ctx=1：保存の時の所が歩ける所なら、そこへ置く（段の始まりの置き所へ戻すと、続けた直後に十数m ずれた所から始まった）
  { const sp = ppSpot(rt, cp); if (sp) at = sp; }
  if (at && Number.isFinite(at.x) && Number.isFinite(at.z)) {
    const dx = at.x - u.pos.x, dz = at.z - u.pos.z;
    for (const q of rt.army.units) if (q.alive && !q.isPlayer && (q.group?.isPlayerSquad || (rt.tomoUnits || []).includes(q))) {
      q.pos.x += dx; q.pos.z += dz; q.pos.y = rt.world.heightAt(q.pos.x, q.pos.z); q.mesh?.position.copy(q.pos); q.moveTo = null; q.target = null;
    }
    u.pos.set(at.x, rt.world.heightAt(at.x, at.z), at.z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
    rt._cpPlaced = true;   // 12/26 K1541：段の所へ置いた（進軍の序は本人を動かさない。march_prologue.js）
    if (at.heading !== undefined) { u.heading = at.heading; rt.player.yaw = at.heading; }
    // 11/18 K363 cloud-14：向きの決まりが無ければ、今の段の行き先へ向ける（設楽原：柵の方を向いて立ち、続けた直後の3秒で2.5m しか進めなかった）
    else { const p = pinOf(); if (p && Math.hypot(p.x - at.x, p.z - at.z) > 2) { const h = Math.atan2(p.x - at.x, p.z - at.z); u.heading = h; rt.player.yaw = h; } }
  }
  try { rt.army.rebuildGrid?.(); } catch (e) { /* 次のコマ */ }
  restoreObjs(rt, cp);   // 12/25 F84 ?f84ctx=1
  if (!TSU3_OFF) dropMarchCard(rt);   // 12/26 進軍の列の始めの札（?f84ctx=1 が戻した後に見る）
  rt._cpStep = cp.step; rt.resumedFrom = cp.step;
  return true;
}

// 段0から続ける：setup の約束（あと何秒の数え下げ）を消さず、保存の時刻まで早い順に音もなく起こす（起こした約束が足した約束も、
//   その時の今から数える）。段の時計（rt.t・flags の時刻）を保存の時に合わせ、数と生き死にを戻す。主人公は戦の始めの所のまま（倒れた所の敵の中へ置かない）
function applyStart(rt, cp) {
  const span = Math.max(0, cp.t || 0);
  const hud = rt.hud, keep = { say: rt.say, banner: rt.banner, bark: hud.bark, hbanner: hud.banner };
  if (rt.prelude && rt.prelude !== 'done') rt.prelude.danger = true;
  rt.setPhase?.('battle');
  rt.resumingCp = true;
  rt.say = () => {}; rt.banner = () => {}; hud.bark = () => {}; hud.banner = () => {};
  try {
    let now = 0;
    for (let n = 0; n < 2000 && rt.timers.length; n++) {
      let mi = 0;
      for (let i = 1; i < rt.timers.length; i++) if (rt.timers[i].t < rt.timers[mi].t) mi = i;
      const tm = rt.timers[mi], d = Math.max(0, tm.t);
      if (now + d > span) break;
      for (const q of rt.timers) q.t -= d;
      now += d;
      rt.timers.splice(mi, 1);
      rt.t = now;
      try { tm.fn(rt); } catch (e) { console.error('段0の約束の作り直し', e); }
      if (rt.over || rt.ended) break;
    }
    for (const q of rt.timers) q.t -= span - now;
  } finally { rt.say = keep.say; rt.banner = keep.banner; hud.bark = keep.bark; hud.banner = keep.hbanner; rt.resumingCp = false; }
  rt.t = Math.max(rt.t, span);
  vanish(rt, rt.army.units.filter((u) => u.team !== 0 && (u.fleeing || u.group?.routed || u.group?.order === 'flee')));
  const dead = new Set(cp.dead || []);
  if (dead.size) vanish(rt, rt.army.units.filter((u) => u.name && u.alive && dead.has(u.name) && !u.invuln));
  if (cp.flags) for (const [k, v] of Object.entries(cp.flags)) { const cur = rt.flags[k]; if (k !== 'step' && !NO_RESTORE.test(k) && !waitMark(k) && (cur === undefined || cur === null || typeof cur !== 'object' && typeof cur !== 'function')) rt.flags[k] = v; }
  restoreZones(rt, cp.zones);
  // 段の記録を持たない戦（稲生の任務①〜⑤）：戻るのは flags だけで任務へ入る手が走らないので、戦の側が備と下知を作り直す（備を数える前に）。
  //   返すのは、続けた後の二分の詰めから外す備の印（任務の途中で新手が出る備。詰めると出た兵が消える）
  let free = null;
  try { free = rt.def.afterStartResume?.(rt, cp); } catch (e) { console.error('段0から続けた後の任務の作り直し', e); }
  if (F44CKPT && F44CKPT_IDS.has(idOf(rt))) {
    // 段の印（flags.step）は戻さない決まり（段の記録を書いた戦は段を流して決まる）だが、段0の形で続けるこの戦々は流す段が無いので、保存の時の値に揃える（三方ヶ原 d07 で 2→1 に戻った）
    if (cp.flags && cp.flags.step !== undefined && (typeof rt.flags.step === 'number' || typeof rt.flags.step === 'string' || rt.flags.step == null)) rt.flags.step = cp.flags.step;
    try { rt.def.afterResume?.(rt); } catch (e) { console.error('段0から続けた後の直し', e); }
  }   // 12/19 F44：段の記録を持たない戦の続け方（上の F44CKPT）。flags の印だけ戻って物が無い所を戦の側が直す
  if (cp.groups) vanish(rt, trimGroups(rt, cp.groups));
  if (cp.groups && cp.gx) refillGroups(rt, cp.groups, cp.gx);
  vanish(rt, dedupeNamed(rt));
  if (cp.groups) rt._cpWatch = { saved: free?.length ? Object.fromEntries(Object.entries(cp.groups).filter(([k]) => !free.includes(k))) : cp.groups, known: new Set(rt.army.groups), n: rt.army.groups.length, until: rt.t + 120 };
  rt.flags.holdPlayer = false;
  const u = rt.player.u;
  u.hp = Math.max((u.maxHp || 100) * 0.4, (u.maxHp || 100) * (cp.hp || 1));
  // 12/25 F84 ?f84ctx=1：段0 から続ける時も本人（と組）を保存の時の所と向きへ（前は戦の始めの立ち所・進軍の序の着き所のまま、保存の所から中ほど 13m ずれた）
  { const sp = ppSpot(rt, cp);
    try {
      if (sp) { const x = sp.x, z = sp.z;
        const dx = x - u.pos.x, dz = z - u.pos.z;
        for (const q of rt.army.units) if (q.alive && !q.isPlayer && (q.group?.isPlayerSquad || (rt.tomoUnits || []).includes(q))) { q.pos.x += dx; q.pos.z += dz; q.pos.y = rt.world.heightAt(q.pos.x, q.pos.z); q.mesh?.position.copy(q.pos); q.moveTo = null; q.target = null; }
        u.pos.set(x, rt.world.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
        if (Number.isFinite(cp.pp[2])) { u.heading = cp.pp[2]; rt.player.yaw = cp.pp[2]; }
      }
    } catch (e) { /* 置けなければ前の通り */ }
  }
  try { rt.army.rebuildGrid?.(); } catch (e) { /* 次のコマ */ }
  restoreObjs(rt, cp);   // 12/25 F84 ?f84ctx=1
  rt._cpStep = cpStep(rt); rt.resumedFrom = CP_START; rt._cpStartNext = rt.t + 20;
  return true;
}

// 毎コマ：初めのコマで保存から続け、段が変わったら書く（軽い：段の番号を一つ見るだけ）
export function checkpointTick(rt) {
  if (!resumable(rt)) return;
  if (rt.resumeCp) { const cp = rt.resumeCp; rt.resumeCp = null; rt.resumedPage = true;   // 1/1 K0101RS：途中から続けた頁の印（main.js __cpStepHook）
    try { const se = typeof seisekiResume === 'function'; if (se) seisekiResume(rt, cp); if (applyCheckpoint(rt, cp) && se) seisekiResume(rt, cp, true); } catch (e) { console.error('途中から続けられない', e); } return; }
  if (rt.over) return;
  const w = rt._cpWatch;
  if (w) {
    if (rt.t > w.until && !w.wait && !(CPMIHARI && heldRows(rt))) rt._cpWatch = null;
    // 一つずつ兵を足す備（queueSpawn）は、備ができた後にも兵が増えて保存の倍になった（K363 全戦の通し：上田の後詰 32→64）。
    //   続けた後の二分は、一秒ごとに保存の時の名の備を保存の数まで詰める（増やしはしない）。映っている兵は外へ出るまで待つ（上の watchTrim）
    else if (rt.t >= (w.next || 0)) {
      w.next = rt.t + 1;
      for (const g of rt.army.groups) w.known.add(g);
      w.n = rt.army.groups.length;
      if (rt.t > w.until) w.pool ||= new Set(rt.army.groups.flatMap((g) => (!g.isPlayerSquad && groupKey(g) in w.saved ? liveIn(g) : [])));
      try { w.wait = watchTrim(rt, w, new Set(Object.keys(w.saved))); } catch (e) { w.wait = 0; console.error('続けた後の備の詰め', e); }
      if (CPMIHARI && rt.t > w.until) giveRows(rt);
    } else if (!w.pool && rt.army.groups.length !== w.n) {
      const fresh = rt.army.groups.filter((g) => !w.known.has(g) && !g.isPlayerSquad && groupKey(g) in w.saved);
      for (const g of rt.army.groups) w.known.add(g);
      w.n = rt.army.groups.length;
      if (fresh.length) { try { w.wait = (w.wait || 0) + watchTrim(rt, w, new Set(fresh.map(groupKey)), true); } catch (e) { console.error('続けた後の備の詰め', e); } }
    }
    if (CPMIHARI && rt._cpWatch && rt.t <= w.until) { try { holdRows(rt, w); } catch (e) { console.error('続けた後の行の預かり', e); } }
  }
  const step = cpStep(rt);
  // 段0の間は二十秒ごとに書く（開戦の溜めの後・三十秒より先だけ。続けても始めと同じなら書かない）
  if (!rt._cpReached && stepIndex(rt, step) < 0 && rt.t >= (rt.def?.cpStartAt ?? 30) && rt.t >= (rt._cpStartNext || 0) && (!rt.prelude || rt.prelude === 'done' || rt.prelude.danger)) {
    rt._cpStartNext = rt.t + 20;
    // 12/04 youken E1：段0（姉川の寄せの前など数分ある）の間も、一分ごとに IndexedDB へ書く（頁が落ちた時に最初からにならないように。二十秒ごとの残りは覚えだけ）
    const n = rt._cpStartN = (rt._cpStartN || 0) + 1;
    writeCheckpoint(rt, false, F44CKPT || n % 3 === 1);   // 12/19 F44 ?f44ckpt=1：二十秒ごとに IndexedDB へも書く（記憶切れで頁が消される時は pagehide も来ず、一分ごとだと最長一分余り戻った）
  }
  // 11/20 App Store ★3：記憶切れで落ちると pagehide が来ない。段の途中も二十秒ごとに体力・生き死にを書き足す（段の始まりの時刻は変えない）
  // 12/04 クラウドか（kaito 宇佐山⑪「続きから始めると0から始まる」）：段の途中の書き足しが頁の覚え（mem）だけで、頁が落ちる・閉じて
  //   pagehide が来ないと IndexedDB には段の始まりしか残らず、町口のような長い一つ目の段では「つづきから」が開戦と同じ所に戻った。
  //   段0と同じく、段の途中も一分ごとに IndexedDB へ書く（戻す時は applyCheckpoint が段の始まりから保存の時までの約束を音もなく起こす）
  if (step === rt._cpStep) { if (rt.t >= (rt._cpNext || 0)) { rt._cpNext = rt.t + 20; if (stepIndex(rt, step) >= 0) { const n = rt._cpMidN = (rt._cpMidN || 0) + 1; if (writeCheckpoint(rt, false, F44CKPT || n % 3 === 1) && n % 3 === 1) { try { globalThis.__cpMidHook?.(rt); } catch (e) { /* 読み直せなくても戦は続ける */ } } } } return; }   // 1/1 K0101MID：一分ごとの書き足しの後、長い段の途中の読み直し（main.js）
  rt._cpStep = step; rt._cpNext = rt.t + 20;
  // 12/03 書けた段の境で main.js が長い戦の頁を読み直す（__cpStepHook・iPhone の記憶の山を下げる）
  if (stepIndex(rt, step) >= 0 && writeCheckpoint(rt, true)) { try { globalThis.__cpStepHook?.(rt); } catch (e) { /* 読み直せなくても戦は続ける */ } }
}

// アプリを閉じた・裏へ回した時も、今の段と体力を書いておく
if (typeof addEventListener === 'function') {
  const flush = () => { const b = window.__game?.battle; if (b && !b.over) { try { writeCheckpoint(b); } catch (e) { /* 書けなくても閉じる */ } } };
  addEventListener('pagehide', flush);
  document.addEventListener?.('visibilitychange', () => { if (document.hidden) flush(); });
}
// 落ちた後の自動の続き：同じ戦の写しなら人の照らしを問わず使う（自動の試し遊びは保存の人と違う）
export function crashCheckpoint(rt) {
  if (!resumable(rt)) return null;
  const cp = readCheckpoint();
  return cp && cp.v === 1 && cp.id === idOf(rt) && known(rt, cp.step) ? cp : null;
}
// 戦を始めた時：同じ人・同じ戦の保存があれば、最初のコマでその段から続ける
export function takeCheckpoint(rt) {
  if (!resumable(rt)) return null;
  const cp = checkpointFor(rt.G, idOf(rt));
  if (cp && known(rt, cp.step)) rt.resumeCp = cp;
  return rt.resumeCp || null;
}

