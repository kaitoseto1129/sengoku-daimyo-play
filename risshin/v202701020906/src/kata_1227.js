// 戦の型（kaito 12/27「織田・豊臣・徳川以外の戦も、共通の部品でポンと織田レベルにできないの？」・紙 docs/specs/ikusa_kata_1227.md）
//   根：布陣図（prototype/tools/fujin_sat_<編>.py＝全 198 戦・名のある将 3,610）は絵を描く道具だけが読み、戦は読まなかった。
//       戦の側は、名のある備を戦ごとの別の表（dense_<家>.js・house_deep_<家>.js）に手で写していた。
//   皆が通る一か所：軽い型の戦は全部 house_dense.js の houseDense(S) を通る。ここで布陣図の表（kata_sat_1227.js＝道具が書き出す）を読み、
//       その戦の表・味方・段の敵にまだ居ない名のある将を、役（本陣・二陣・翼・後詰・打ち合い）へ自動で割り振って DENSE の書き方の行にして足す。
//       置き場・人数の上限・近づけば本物は今の house_dense.js／fujin_place.js のまま（新しい置き方・兵の出し入れは足さない）。
//   12/30 K1717：①（備の頭の将）だけを皆の既定へ（備の数・兵の数・置き場は前と同じ。将が頭に立つだけ）。?kata1227=0 で前。②③④は今までどおり旗を足した時だけ。
export const KATA_ON = typeof location !== 'undefined' && !/[?&]kata1227=0(&|$)/.test(location.search);
// 小分け：?kata1227p=1＝①備の頭の将だけ・=2＝②足す備だけ・=3＝両方。
//   12/28 近づく試し（布施・kieru_gate）：旗なし 消え 1・4／①だけ 3・2／両方 9 ＝ 備を足す（②）と映っている兵の消えが増える（一番の禁止）。
//   旗 ?kata1227=1 だけの時は①だけにする。②は消えの穴（表の備の軽い描きが本物へ替わる所）が塞がるまで、=2 か =3 を付けた時だけ
const PART = KATA_ON ? +((/[?&]kata1227p=(\d)/.exec(location.search) || [])[1] || 1) : 0;
// ③ 開戦から段の敵を持ち場に立たせる（?kata1227pre=1 を足した時だけ・照らし十）：家の編の薄さの正体は「段の敵が段ごとに湧き、開戦の敵が 0〜12 人」。
//   新しい仕組みは作らず、12/15 の共通の部品（b_depth.js の ctx.preAll＝後の段の敵を開戦から持ち場に置いて待たせ、段が来たら同じ組を起こす・本物の枠の内だけ）を
//   軽い型の全戦（light_battle.js の ctxOf 一か所）へ渡すだけ
export const KATA_PRE = KATA_ON && /[?&]kata1227pre=1(&|$)/.test(location.search);
// ①′ 名の無い備に将を割り振る（?kata1227na=1 を足した時だけ・照らし十二）：表の備のうち名が将の名で始まらない行（「蘆名の手 北」「伊達の外の手 南」など）の頭に、
//   布陣図に居て戦に居ない同じ側の将を、前から奥への順に一人ずつ立てる（備は足さない＝兵の出し入れは前と同じ・馬上の将が一人）。総大将（★）は本陣・旗本の行にだけ。
//   舟・荷駄・物見・一揆・僧の行と、表に blocks の無い行は外す。備を足す②が近づく試しで消えを増やした（照らし七）ので、将だけを今ある備へ立てる道
//   12/28 照らし十三：絵で名の札と馬上の将が見えた（摺上原 松本宗輔・木崎原）ので、旗 ?kata1227=1 の既定に入れた。外すのは &kata1227na=0
export const KATA_NA = KATA_ON && !/[?&]kata1227na=0(&|$)/.test(location.search);
// ①″ 将の余る戦（将は居るが名の無い備が足りない）：備の二つ目・三つ目の塊の頭にも将を立てる（?kata1227nb=1 を足した時だけ・照らし十四）
export const KATA_NB = KATA_NA && /[?&]kata1227nb=1(&|$)/.test(location.search);
const NA_NOT = /[ぁ-んァ-ヶ・、（(]|(砦|柵|釜|堤|堰|門)$/;   // 布陣図の表には人でない行（「柵の内」「伊賀の忍び」「丸山の砦」・二人連名）も有る。人の名だけを立てる
const NA_SKIP = /舟|船|水軍|荷駄|小荷駄|物見|斥候|一揆|門徒|僧|農|町|人夫|使番|馬印/;
function nameless(S, sat, rows, taken) {
  const out = [];
  const L = rows.filter((r) => !r._hd && typeof r.x === 'number');
  const cen = (Q, x, z) => (Q.length ? { x: Q.reduce((t, p) => t + p[x], 0) / Q.length, z: Q.reduce((t, p) => t + p[z], 0) / Q.length } : null);
  const ca = cen(L.filter((r) => !r.side), 'x', 'z') || S.spawn, cb = cen(L.filter((r) => r.side === 1), 'x', 'z');
  const sr = cen(sat.r || [], 2, 3), sb = cen(sat.b || [], 2, 3);
  if (!ca || !cb || !sr || !sb) return out;
  let ux = cb.x - ca.x, uz = cb.z - ca.z; const d = Math.hypot(ux, uz) || 1; ux /= d; uz /= d;
  let vx = sb.x - sr.x, vz = sb.z - sr.z; const e = Math.hypot(vx, vz) || 1; vx /= e; vz /= e;
  for (const sd of [0, 1]) {
    const sg = sd ? -1 : 1, c = sd ? cb : ca, sc = sd ? sb : sr;
    const free = L.filter((r) => (r.side ? 1 : 0) === sd && (r.blocks || []).length && !(r.leaders || []).length && !(r.tLeaders || []).length && !r.blocks.some((k) => k.lead) && !NA_SKIP.test(r.name || ''));
    const gens = (sd ? sat.b : sat.r || []).filter((p) => !taken.has(p[0]) && !NA_NOT.test(p[0]));
    const star = gens.find((p) => p[1]);
    const rest = gens.filter((p) => p !== star).map((p) => [p[0], ((p[2] - sc.x) * vx + (p[3] - sc.z) * vz) * sg]).sort((p, q) => q[1] - p[1]);
    const fr = free.filter((r) => !/本陣|旗本/.test(r.name || '')).map((r) => [r, ((r.x - c.x) * ux + (r.z - c.z) * uz) * sg]).sort((p, q) => q[1] - p[1]);
    const hon = free.find((r) => /本陣|旗本/.test(r.name || ''));
    const put = (r, n) => { r.blocks[0].lead = n; r.blocks[0].leadOnce = true; r.blocks[0].onField = true; taken.add(n); out.push(n); };
    if (hon && star) put(hon, star[0]);
    // 将の方が多い時は、前から奥へ等しい間で拾う（前の将だけに寄せない）
    const n = Math.min(fr.length, rest.length);
    for (let i = 0; i < n; i++) put(fr[i][0], rest[n === rest.length ? i : Math.round(i * (rest.length - 1) / Math.max(1, n - 1))][0]);
    // ①″（?kata1227nb=1 の時だけ・照らし十四）：将がまだ余る時は、同じ側の備の二つ目の塊（携帯も立つ）・三つ目の塊の頭に、前から奥への順で立てる（備も兵も足さない・一つの備に副将が一人）
    if (KATA_NB) {
      const left = rest.filter((p) => !taken.has(p[0]));
      const rowsF = L.filter((r) => (r.side ? 1 : 0) === sd && (r.blocks || []).length > 1 && !NA_SKIP.test(r.name || '')).map((r) => [r, ((r.x - c.x) * ux + (r.z - c.z) * uz) * sg]).sort((p, q) => q[1] - p[1]);
      const slots = []; for (const k of [1, 2]) for (const [r] of rowsF) if (r.blocks[k] && !r.blocks[k].lead) slots.push(r.blocks[k]);
      const m = Math.min(slots.length, left.length);
      for (let i = 0; i < m; i++) { const nm = left[m === left.length ? i : Math.round(i * (left.length - 1) / Math.max(1, m - 1))][0]; if (taken.has(nm)) continue; Object.assign(slots[i], { lead: nm, leadOnce: true, onField: true }); taken.add(nm); out.push(nm); }
    }
  }
  return out;
}
let SAT = null;
if (KATA_ON) import('./kata_sat_1227.js').then((m) => { SAT = m.KATA_SAT; }).catch((e) => console.warn('kata_sat', e));
// 頁を開いてすぐ出陣すると、上の読み込みが戦の支度（setup）に間に合わない事がある（12/27 数える道具で上杉・今川・北条の戦に効かなかった）。
//   その時だけ同じファイルを待って読む（旗の陰の間の手。既定にする時は、頁の始めの読み込みの段で先に読む形へ替える＝紙の⑦）
function satNow() {
  if (SAT || !KATA_ON) return SAT;
  try {
    const x = new window.XMLHttpRequest(); x.open('GET', new URL('./kata_sat_1227.js', import.meta.url).href, false); x.send();
    const t = x.responseText; SAT = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  } catch (e) { console.warn('kata_sat（待って読めず）', e); }
  return SAT;
}
// 一つの側に足す数の上限（重さを増やさない：足す備は一塊。本物の兵の上限は fujin_place.js が今のまま絞る）
const CAP = { clash: 3, wing: 2, ni: 2, ato: 2 };

// 布陣図の一戦 → DENSE の u の行。taken＝もう戦に居る将の名
export function kataRows(sat, taken, flagA, flagB, hasHon, far) {
  if (!sat) return [];
  const all = { r: sat.r || [], b: sat.b || [] };
  if (!all.r.length || !all.b.length) return [];
  const cen = (L) => ({ x: L.reduce((t, p) => t + p[2], 0) / L.length, z: L.reduce((t, p) => t + p[3], 0) / L.length });
  const cr = cen(all.r), cb = cen(all.b);
  let ux = cb.x - cr.x, uz = cb.z - cr.z; const d = Math.hypot(ux, uz) || 1; ux /= d; uz /= d;
  // 前へ（敵の側へ）どれだけ出ているか f・横 s
  const fs = (p, c, sg) => ({ n: p[0], star: p[1], f: ((p[2] - c.x) * ux + (p[3] - c.z) * uz) * sg, s: (p[2] - c.x) * -uz + (p[3] - c.z) * ux });
  const side = (L, c, sg) => L.map((p) => fs(p, c, sg)).filter((q) => !taken.has(q.n));
  const R = side(all.r, cr, 1), B = side(all.b, cb, -1);
  const out = [];
  const split = (Q, sd, flag) => {
    const hon = Q.find((q) => q.star), rest = Q.filter((q) => q !== hon).sort((a, b) => b.f - a.f);
    if (hon && !hasHon[sd]) out.push(['hon', sd, `${hon.n}の本陣`, hon.n, flag, 2]);
    const nF = Math.ceil(rest.length / 3);
    return { front: rest.slice(0, nF), mid: rest.slice(nF, nF * 2), back: rest.slice(nF * 2) };
  };
  const a = split(R, 0, flagA), b = split(B, 1, flagB);
  // 前の線：横の並びの順に両軍を組にして打ち合わせる（何か所もぶつかる・K781）
  const fa = a.front.slice().sort((p, q) => p.s - q.s), fb = b.front.slice().sort((p, q) => p.s - q.s);
  const nc = far ? 0 : Math.min(fa.length, fb.length, CAP.clash);
  for (let i = 0; i < nc; i++) out.push(['clash', 0, `${fa[i].n}の備`, fa[i].n, flagA, 1, `${fb[i].n}の備`, fb[i].n, flagB]);
  const put = (role, L, sd, flag) => { for (const q of L.slice(0, CAP[role])) out.push([role, sd, `${q.n}の備`, q.n, flag, 1]); };
  put('wing', fa.slice(nc).concat(a.mid.slice(CAP.ni)), 0, flagA); put('wing', fb.slice(nc).concat(b.mid.slice(CAP.ni)), 1, flagB);
  put('ni', a.mid, 0, flagA); put('ni', b.mid, 1, flagB);
  put('ato', a.back, 0, flagA); put('ato', b.back, 1, flagB);
  // far：表がもう八つ以上の備を持つ戦（12/15 高天神：重ねると本物の上限を埋め、段の味方が立てず任務が終わらなかった）は、打ち合いの組を足さず、
  //   足す備は小さく（一塊 4〜6 人）・奥で待つ（far/tLazy＝近づくまでは軽い描き）だけにする
  for (const q of out) { q.kata = true; if (far && q[0] !== 'hon') q.far = true; }
  return out;
}

// house_dense.js の houseDense から：その戦の濃さの表（D0＝手で書いた表・無ければ空）に、布陣図から割り振った行を足した表を返す。
//   u は戦の始め（setup）に初めて読まれる時に作る（布陣図の表はその前に読み終わっている。読めていなければ手の表のまま）
export function kataDense(S, D0, FUJIN, foesOf) {
  let memo = null;
  const mk = () => {
    const base = D0?.u || [];
    const sat = (satNow() || {})[S.id];
    if (!sat) return base;
    const taken = new Set(), add = (n) => { if (n) taken.add(String(n)); };
    for (const q of base) { add(q[3]); add(q[7]); }
    const hasHon = [base.some((q) => q[0] === 'hon' && !q[1]), base.some((q) => q[0] === 'hon' && q[1] === 1)];
    const addL = (L) => { for (const q of L || []) if (q?.o?.name) add(q.o.name); };
    for (const al of S.allies || []) { addL(al.list); if (/本陣|旗本/.test(al.name || '')) hasHon[0] = true; }
    for (const s of S.steps || []) { try { for (const f of foesOf(s)) addL(f.list); } catch (e) { /* 段の敵が関数の時は名を読めない */ } }
    // ① 表の備の名が布陣図の将の名で始まるのに将が立っていない備（「高梨政頼の手」など）は、その将を備の頭に立てる（兵は増えない・馬上の将が一人）
    const satN = [new Set((sat.r || []).map((p) => p[0])), new Set((sat.b || []).map((p) => p[0]))];
    let nBase = 0; const led = [];
    // 12/29 K1717（鳥居峠 武田信豊）：手の表（dense の u）の将は「居る」と数えるが、同じ名の備が布陣の表に有ると house_dense はその行を足さない＝将が誰も立たない。その将は表の同じ名の備の頭に立てる（&kata1227bs=0 で前）
    const bs = new Set(); if (!/[?&]kata1227bs=0(&|$)/.test(location.search)) { const fn = new Set((FUJIN[S.id]?.rows || []).map((r) => r.name)); for (const q of base) if (q[0] !== 'clash' && q[3] && fn.has(q[2])) bs.add(String(q[3])); }
    for (const r of FUJIN[S.id]?.rows || []) {
      if (r._hd) continue; nBase++;
      if (PART === 2) continue;
      if ((r.leaders || []).length || (r.blocks || []).some((k) => k.lead) || !(r.blocks || []).length) continue;
      const m = /^(.+?)(の|・|（)/.exec(r.name || ''), n = m && m[1];
      if (n && satN[r.side ? 1 : 0].has(n) && (!taken.has(n) || bs.has(n))) { r.blocks[0].lead = n; r.blocks[0].leadOnce = true; r.blocks[0].onField = true; led.push(n); }   // onField：同じ名の将がもう場に居れば立てない（同じ将を二人立てない）
    }
    let na = [];
    if (KATA_NA && PART !== 2) { for (const n of led) add(n);
      // 備の名の頭の将（「伊東又次郎の手」）は、その備にもう別の名の頭（伊東祐次＝同じ人の別の呼び名）が居ても、よその名の無い備へ立てない（木崎原で同じ人が二人立った）
      for (const r of FUJIN[S.id]?.rows || []) { const m = /^(.+?)(の|・|（)/.exec(r.name || ''); if (m && satN[r.side ? 1 : 0].has(m[1])) add(m[1]); } for (const r of FUJIN[S.id]?.rows || []) { if (r._hd) continue; for (const n of (r.leaders || []).concat(r.tLeaders || [])) add(n); for (const k of r.blocks || []) for (const n of [].concat(k.lead || [])) add(n); } try { na = nameless(S, sat, FUJIN[S.id]?.rows || [], taken); } catch (e) { console.warn('kata na', S.id, e); } }
    for (const r of FUJIN[S.id]?.rows || []) { if (r._hd) continue; for (const n of (r.leaders || []).concat(r.tLeaders || [])) add(n); for (const k of r.blocks || []) for (const n of [].concat(k.lead || [])) add(n); if (/本陣|旗本/.test(r.name || '')) hasHon[r.side ? 1 : 0] = true; }
    const rows = PART === 1 ? [] : kataRows(sat, taken, S.allyLook?.flag || S.sides?.a?.mon, S.foeLook?.flag || S.sides?.b?.mon, hasHon, nBase >= 8);
    if (typeof window !== 'undefined') window.__kata = { id: S.id, led: led.concat(na), na, add: rows.map((q) => q.filter((x) => typeof x !== 'object')) };   // 数える道具（koi_count.mjs）と確かめ用
    return base.concat(rows);
  };
  return { ...(D0 || { kataOnly: true, noSpawnMove: true }), get u() { if (memo) return memo; const r = mk(); if (SAT) memo = r; return r; } };
}

// ④ 左右奥（?kata1227so=1 を足した時だけ・照らし十五）：布陣図に居て戦に立っていない備（名の無い「〇〇の兵」も、備の足りなかった将も）を、
//   両軍の横と奥に「遠くの軍勢の束」（world の addDistantArmy＝豊臣・徳川の戦が 50〜60 置いている軽い描き）として開戦から立てる。
//   本物へ替える入れ替えは通さない（消えを増やした②と違う道）。本人の出る所から 110m より遠く・水の上と表の備の 28m 内には置かない。
//   足すのは物差しの線（左右奥 15）に足りない分だけ・一つの側に 8 つまで・一束 12〜16 人。
// 1/2 照らし二十一（?kata1227air=1 の時だけ・既定は切）：軽い型の戦の霧の端を手本の戦（blockForm＝晴れた空気・140m）と同じ遠さへ。
//   家の編は霧の端 92m（battleViewDistance 80×1.15）で、束は本人の 40m 内で描かれない＝写る幅が 52m しか無い。手本は 40〜140m の 100m。
//   兵を描く遠さ・敵の見通し（world.vis）は変えない（world_update.js の clearAir の道＝霧の色の端だけ）。夜の戦は world_update が元のまま
export const KATA_AIR = KATA_ON && typeof location !== 'undefined' && /[?&]kata1227air=1(&|$)/.test(location.search);
export const KATA_SO = KATA_ON && /[?&]kata1227so=[12](&|$)/.test(location.search);
// 12/29 照らし二十（?kata1227so=2 の時だけ）：束を「本人の出る所の横と奥」でなく「任務の行き先（段の at）を結ぶ道の両脇」に置く。
//   手本の戦は道を進む間 左右奥が写る時 88%・家の編は④を足しても道に沿っては写らなかった（docs/status/kata_me_1229.md）。
//   道からは 60m より遠く（束は本人の 40m 内で描かれない＝K820。道を歩く本人の目の前で消えないように）・目の届く遠さ（霧の奥）の 0.7 倍まで
const SO_MICHI = KATA_SO && /[?&]kata1227so=2(&|$)/.test(location.search);
function michiSpots(S, W, P, ml) {
  const fg = W.scene && W.scene.fog, fogFar = fg ? (fg.far || (fg.density ? Math.sqrt(3) / fg.density : 0)) : 0, see = Math.min(fogFar || 150, 150);
  const R = [{ x: P.x, z: P.z }];
  for (const st of S.lightSteps || []) { const a = st && st.kind !== 'rest' && st.at; if (a && typeof a.x === 'number' && typeof a.z === 'number' && Math.hypot(a.x - R[R.length - 1].x, a.z - R[R.length - 1].z) > 12) R.push({ x: a.x, z: a.z }); }
  if (R.length < 2) return null;
  const dSeg = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
  const lat = Math.max(62, Math.min(105, see * 0.7)), out = [];
  for (let i = 1; i < R.length; i++) {
    const a = R[i - 1], b = R[i], L = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / L, tz = (b.z - a.z) / L;
    for (const f of L > 90 ? [1, 0.5] : [1]) for (const sg of [1, -1]) {
      const x = Math.max(-ml, Math.min(ml, a.x + (b.x - a.x) * f - tz * sg * lat)), z = Math.max(-ml, Math.min(ml, a.z + (b.z - a.z) * f + tx * sg * lat));
      let dm = 1e9; for (let j = 1; j < R.length; j++) dm = Math.min(dm, dSeg(x, z, R[j - 1], R[j]));
      if (dm >= 60 && dm <= see * 0.9) out.push({ x, z });
    }
  }
  const e = R[R.length - 1], q = R[R.length - 2], L = Math.hypot(e.x - q.x, e.z - q.z);   // 道の終わりの奥にも一つ
  out.push({ x: Math.max(-ml, Math.min(ml, e.x + (e.x - q.x) / L * lat)), z: Math.max(-ml, Math.min(ml, e.z + (e.z - q.z) / L * lat)) });
  return out;
}
const SO_NOT = /(砦|柵|釜|堤|堰|門|櫓|井戸|水の手|城|丸|橋|舟|船)$|を|忍び/;
export function kataSayu(rt, S, FUJIN) {
  if (!KATA_SO) return 0;
  const sat = (satNow() || {})[S.id], W = rt.world;
  if (!sat || !W?.addDistantArmy) return 0;
  const rows = (FUJIN[S.id]?.rows || []).filter((r) => typeof r.x === 'number');
  const P = rt.player?.u?.pos || S.spawn || { x: 0, z: 0 };
  const cen = (Q, x, z) => (Q.length ? { x: Q.reduce((t, p) => t + p[x], 0) / Q.length, z: Q.reduce((t, p) => t + p[z], 0) / Q.length } : null);
  const ca = cen(rows.filter((r) => !r.side), 'x', 'z') || { x: P.x, z: P.z }, cb = cen(rows.filter((r) => r.side === 1), 'x', 'z');
  const sr = cen(sat.r || [], 2, 3), sb = cen(sat.b || [], 2, 3);
  if (!cb || !sr || !sb) return 0;
  let ux = cb.x - ca.x, uz = cb.z - ca.z; const d = Math.hypot(ux, uz) || 1; ux /= d; uz /= d;
  let vx = sb.x - sr.x, vz = sb.z - sr.z; const e = Math.hypot(vx, vz) || 1; vx /= e; vz /= e;
  const have = rows.filter((r) => Math.hypot(r.x - P.x, r.z - P.z) > 90).length + (W.armies || []).filter((a) => a && !a.empty && (a.count || a.n || 0) > 0).length + (W.clashes || []).length;
  let need = Math.max(0, 16 - have);
  if (SO_MICHI) need = Math.max(need, 6);   // 照らし二十：「在る数」が 16 に足りていても道から写る物は 0 の戦が有る（③の置いた敵の束を在る数に数えて④が 0 束）→ 道の脇は在る数に関わらず 6 つまで
  if (!need) return 0;
  const taken = new Set();
  for (const r of rows) { for (const n of (r.leaders || []).concat(r.tLeaders || [])) taken.add(n); for (const k of r.blocks || []) for (const n of [].concat(k.lead || [])) taken.add(n); const m = /^(.+?)(の|・|（)/.exec(r.name || ''); if (m) taken.add(m[1]); }
  // 12/28 22時台：戦のファイルが自分で立てる将（摺上原の伊達政宗・蘆名義広＝表の行に名が無い）が「立っていない備」と読まれ、総大将の名の束が奥に立った → 場に立っている名と総大将（sat の印）は束にしない
  for (const u of rt.army?.units || []) if (u.name) taken.add(String(u.name));
  for (const g of rt.army?.groups || []) if (g.general) taken.add(String(g.general));
  const ml = (W.def?.moveLim || S.world?.moveLim || 176) - 10, touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const put = [], LAT = [105, 140, 175], made = [];
  const spots = SO_MICHI ? michiSpots(S, W, P, ml) : null;
  if (spots) {   // 道の両脇：行き先の順に。味方の陣の重心に近い所は味方の束・敵の陣に近い所は敵の束（一つの側 8 つまで）
    const cnt = [0, 0];
    for (const q of spots) {
      if (need <= 0) break;
      const sd = Math.hypot(q.x - cb.x, q.z - cb.z) < Math.hypot(q.x - ca.x, q.z - ca.z) ? 1 : 0, sg = sd ? -1 : 1;
      if (cnt[sd] >= 8 || Math.hypot(q.x - P.x, q.z - P.z) < 110 || W.waterDepthAt?.(q.x, q.z) > 0.25) continue;
      if (rows.some((r) => Math.hypot(r.x - q.x, r.z - q.z) < 28) || put.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 30)) continue;
      const L = ((sd ? sat.b : sat.r) || []).filter((p) => !p[1] && !taken.has(p[0]) && !SO_NOT.test(p[0]));
      if (!L.length) continue;
      const row = rows.find((r) => (r.side ? 1 : 0) === sd) || {};
      let g = null;
      try {
        g = W.addDistantArmy({ x: q.x, z: q.z, w: 18, d: 9, count: touch ? 12 : 16, facing: Math.atan2(ux * sg, uz * sg), armor: row.armor, flag: row.flag, mon: row.flag, team: sd,
          kind: 'mixed', seed: 9900 + put.length * 17, host: false, farFill: true, near: false, flagRate: 0.25, sayu: true, fakeNear: 6, fakeStag: 4 });
      } catch (err) { g = null; }
      if (g) { taken.add(L[0][0]); if (g.army) { g.army.noWake = true; g.army.kataSo = L[0][0]; } put.push({ x: q.x, z: q.z }); made.push(L[0][0]); need--; cnt[sd]++; }
    }
  }
  for (let k = 0; k < 8 && need > 0 && !spots; k++) for (const sd of [0, 1]) {
    if (need <= 0) break;
    const sg = sd ? -1 : 1, c = sd ? cb : ca, sc = sd ? sb : sr;
    const L = (sd ? sat.b : sat.r || []).filter((p) => !p[1] && !taken.has(p[0]) && !SO_NOT.test(p[0]));
    if (!L.length) continue;
    const p = L[0]; taken.add(p[0]);
    const s0 = (p[2] - sc.x) * -vz + (p[3] - sc.z) * vx, lr = (s0 >= 0 ? 1 : -1) * (k % 4 >= 2 ? -1 : 1);   // 布陣図の横の向きから。同じ向きに偏らないよう二つごとに裏返す
    const row = rows.find((r) => (r.side ? 1 : 0) === sd) || {};
    find: for (const l2 of [lr, -lr]) for (const lat of LAT) for (const back of [20 + 40 * (k >> 1), 70 + 40 * (k >> 1), -10, 130, 170]) {   // 布陣図の向きの側から。置けなければ逆の横・もっと奥へ
      const x = Math.max(-ml, Math.min(ml, c.x + -uz * l2 * lat - ux * sg * back)), z = Math.max(-ml, Math.min(ml, c.z + ux * l2 * lat - uz * sg * back));
      if (Math.hypot(x - P.x, z - P.z) < 110 || W.waterDepthAt?.(x, z) > 0.25) continue;
      if (rows.some((r) => Math.hypot(r.x - x, r.z - z) < 28) || put.some((q) => Math.hypot(q.x - x, q.z - z) < 30)) continue;
      let g = null;
      try {
        g = W.addDistantArmy({ x, z, w: 18, d: 9, count: touch ? 12 : 16, facing: Math.atan2(ux * sg, uz * sg), armor: row.armor, flag: row.flag, mon: row.flag, team: sd,
          kind: 'mixed', seed: 9900 + put.length * 17, host: false, farFill: true, near: false, flagRate: 0.25, sayu: true, fakeNear: 6, fakeStag: 4 });
      } catch (err) { g = null; }
      if (g) { if (g.army) { g.army.noWake = true; g.army.kataSo = p[0]; } put.push({ x, z }); made.push(p[0]); need--; }
      break find;
    }
  }
  if (typeof window !== 'undefined' && window.__kata) window.__kata.so = made;
  return made.length;
}
