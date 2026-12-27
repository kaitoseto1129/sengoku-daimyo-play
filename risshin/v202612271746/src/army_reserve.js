// ======================================================================
// 後から出る名のある武将の作り置き（army_reserve.js。kaito 10/27「全部やろう」①）
// 戦の途中で出る名のある武将（援軍・def.famous）は、一人作るのに軽い形と馬で
// 携帯 0.1〜0.3 秒止まっていた（姉川の稲葉一鉄など）。支度の間に同じ姿で一度作り、
// 軽い形の部品と馬を置き場に取っておく。出る時は置き場から取って置くだけ。
// 見た目・人数・強さは変わらない（姿が一致した時だけ使い、違えば今までどおり作る）。
// 顔の絵も支度で作る（humans_prepare.js の faceJobs が army.reserveUnits を見る）。
//   戦の定義：def.reserve = [{ team, faction, type, o }] か (rt) => [...]（隊の家と兵の指定は出す時と同じに）
//   def.famous は自動で入れる（家は e.faction か、その側でいちばん大きな隊の家）
// ======================================================================
import { Group, idMark, idRestore } from './units_group.js';
import { FACTION } from './units_data.js';
import { F41_RSV } from './f41_rsv_table.js';
import { headMats } from './humans_face_materials.js';   // 12/25 F41（?f41rsv）：全戦の流しで実際に途中に出た名のある者の指定の表
const FOOTT = new Set(['samurai', 'ashigaru', 'gun', 'bow']);
import { COATS, horseStyleFor, buildHorse, warmRiderArms } from './units_model.js';

const own = (t) => { const o = { ...t }; delete o.team; delete o.type; delete o.isPlayer; delete o.id; return o; };
const pushTo = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

// 12/11 F41：姿の鍵は項目の並びによらない字にする（同じ姿でも、出す時の指定の書き順〔armor・flag を先に書く等〕で字が変わり、作り置きが当たらなかった。e09 本庄繁長）
const sortKeys = (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => { o[kk] = x[kk]; return o; }, {}) : x;
// 12/19 クラウド 長篠城の持ち主（重さ・全アカウント最優先）：顔の無い名の武将（長篠城の「寄せの侍大将」など）は、近くの顔の番号（look.nearFace）だけが
//   兵の番号で決まり、作り置きと出る時で鍵が合わず、出る一歩で軽い形を作り直していた（一人 20ms）。nearFace は軽い形に使わない（近くの骨の人の顔だけ）ので
//   鍵から外し、渡す時に出る者の nearFace を入れ直す（近くの顔・遠くの形とも作り置きの無い時と同じ）。?apx k1219nf0 で前
const NF_OFF = () => typeof window !== 'undefined' && window.__apx?.k1219nf0;
const keyRep = (k, x) => (k === 'nearFace' && !NF_OFF() ? undefined : sortKeys(k, x));
export function reserveKey(u, look) { return u.team + '|' + u.type + '|' + JSON.stringify(look, keyRep); }

// addUnit の軽い形を作る所：置き場に同じ姿があれば使う。作り置きの間は、もう一組作って置き場へ
export function reservedModel(A, u, look, build) {
  const R = A.reserve;
  if (!u.name && A._hRecycleTake) return A._hRecycleTake(u, reserveKey(u, look));   // 兵の帳の三段目（?heichou=1 の時だけ・heichou_army.js）：外した名の無い体の使い回し
  if (!R || !u.name) return false;
  const k = reserveKey(u, look);
  if (A.reserving) {
    const t = { team: u.team, type: u.type, isPlayer: false, id: u.id };
    build(t, look);
    if (!(typeof window !== 'undefined' && window.__apx?.k1212arm0)) try { warmRiderArms(t); } catch (e) { /* 出る時に分ける */ }   // ?apx k1212arm0 で前
    pushTo(R.model, k, own(t));
    return false;
  }
  const p = R.model.get(k)?.pop();
  if (!p) return false;
  Object.assign(u, p);
  if (u.look && u.look !== look && look && u.look.nearFace !== look.nearFace) u.look.nearFace = look.nearFace;   // 12/19：近くの顔は出る者の番号のまま
  u.mesh._unit = u;
  R.hits++;
  return true;
}
// 馬：名で取る（毛色は一頭ずつ違うので、同じ名の者に作った馬をそのまま使う）
// 12/12 F41 四（司令塔の判断「毛色が名で決まるのは騎馬の見た目の決まりに触る」）：毛色は今まで通り出る時の兵の番号で決める（horseStyleFor）。
//   馬の毛色は形の頂点の色に焼き込んであり（材質の付け替えでは塗り替えられない）、兵の馬の毛色は三つ（鹿毛 6・栗毛 2・黒鹿毛 1 の重み）。
//   作り置き（same・段の将）の馬は、一番出やすい毛色（鹿毛）になる番号で作って取り置き、出る時に番号で決まった拵え（毛色・たてがみ・脚先・馬具・房の全部）が
//   取り置きと全く同じ時だけ渡す。違えば取り置きを捨てて今まで通り作る＝出る馬は作り置きの無い時と必ず同じ。武将表で毛色の決まった将（稲葉良通の芦毛など）は必ず当たる。
//   ?apx nof41rh で馬を取り置かない
let LIKELY = 0;
function likelySeed() {
  if (LIKELY) return LIKELY;
  const top = COATS.reduce((a, c) => (c.w > a.w ? c : a), COATS[0]);
  for (let n = 1; n < 400; n++) if (horseStyleFor(n, 0, '').coat === top.coat) return (LIKELY = n);
  return (LIKELY = 1);
}
export function horseSeed(A, u) { return A.reserving === 'likely' ? likelySeed() : u.id; }
const horseToo = () => !(typeof window !== 'undefined' && window.__apx?.nof41rh);
const styleKey = (st) => JSON.stringify(st || {}, sortKeys);
export function reservedHorse(A, u, make, style, alts) {
  const R = A.reserve;
  if (!R || !u.name) return make();
  const k = u.team + '|' + u.name;
  if (A.reserving) {
    if (A.reserving === 'likely') {
      const h = make(); h.userData.resKey = styleKey(style); pushTo(R.horse, k, h);
      // 12/12 クラウド k13_domyoji：出る時の番号で毛色が鹿毛以外（栗毛・黒鹿毛＝四割）になると取り置きが外れ、出る一歩で馬を作り直していた（道明寺の後藤 33ms）。
      //   毛色だけ違う拵えも一頭ずつ取り置く（毛色は番号で決まる三つだけ。毛色の決まった将・戦の毛色の差し替えは上の一頭のまま）。渡すのは拵えが全く同じ時だけ＝出る馬は前と同じ
      if (coatsToo() && style && style.coat === likelyCoat()) for (const c of COATS) {
        if (!c.w || c.coat === style.coat) continue;
        try { const st2 = { ...style, coat: c.coat, mane: c.mane, points: c.points }; const h2 = buildHorse(st2); h2.userData.resKey = styleKey(st2); pushTo(R.horse, k, h2); } catch (e) { /* 出る時に作る */ }
      }
      // 12/25 F41（?f41d07=1）：出る時と同じ式で番号を変えて求めた拵え（alts）のうち、まだ取り置きの無い物を一頭ずつ（上限 4）。渡すのは拵えが全く同じ時だけ
      if (alts) { try { const have = new Set((R.horse.get(k) || []).map((x) => x.userData.resKey)); let n = 0; for (const st2 of alts()) { const kk = styleKey(st2); if (have.has(kk) || n >= 4) continue; have.add(kk); n++; const h2 = buildHorse(st2); h2.userData.resKey = kk; pushTo(R.horse, k, h2); } } catch (e) { /* 出る時に作る */ } }
    }
    else if (A.reserving !== 'model') pushTo(R.horse, k, make());
    return make();
  }
  const arr = R.horse.get(k);
  if (!arr?.length) return make();
  const want = styleKey(style);
  let i = arr.length - 1;
  if (arr[i].userData.resKey) { i = arr.findIndex((x) => !x.userData.resKey || x.userData.resKey === want); }
  if (i < 0) { R.horseMiss = (R.horseMiss || 0) + 1; return make(); }   // 拵えが違う＝取り置きは使わない
  const h = arr.splice(i, 1)[0];
  if (h.userData.resKey) R.horseHits = (R.horseHits || 0) + 1;
  return h;
}
const coatsToo = () => !(typeof window !== 'undefined' && window.__apx?.k1212coat0);   // ?apx k1212coat0 で前（鹿毛の一頭だけ取り置く）
function likelyCoat() { return horseStyleFor(likelySeed(), 0, '').coat; }

function famousSpecs(rt) {
  const out = [];
  for (const e of rt.def.famous || []) {
    const team = e.team ?? 1;
    if ((e.lord === false && rt.G.lord) || (e.lord === true && !rt.G.lord)) continue;
    let faction = e.faction;
    if (!faction) {
      let best = null;
      for (const g of rt.army.groups) if (g.team === team && !g.isPlayerSquad && (!best || g.count > best.count)) best = g;
      faction = best?.faction;
    }
    if (!faction) continue;
    out.push({ team, faction, type: 'busho', o: { name: e.name, flag: e.flag, horse: rt.def.noHorse ? false : e.horse, invuln: team === 0 && !e.mortal } });
  }
  return out;
}

// 戦の支度（def.setup の後）に一度だけ呼ぶ
export function reserveLater(rt) { const it = reserveLaterSteps(rt); let s = it.next(); while (!s.done) s = it.next(); return s.value; }
export function* reserveLaterSteps(rt) {   // K1360：一人ずつの軽い区切り（battle.js finishBuild の run）
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town) return 0;
  const extra = typeof def.reserve === 'function' ? def.reserve(rt) : def.reserve;
  const specs = [...(Array.isArray(extra) ? extra : []), ...famousSpecs(rt)];
  if (!specs.length) return 0;
  A.reserve = A.reserve || { model: new Map(), horse: new Map(), hits: 0 };   // 12/09 F41：支度の先作り（bhelp.js prewarmSteps）が入れた分を残す
  A.reserveUnits = [];
  A.reserving = true;
  try {
    for (const s of specs) {
      if (!s?.o?.name || A.units.some((u) => u.name === s.o.name)) continue;
      A.reserving = false; yield 1; A.reserving = true;
      // 12/11 クラウド F41（稲葉山 120秒の西美濃三人衆の参着＝一歩 297ms の山・全戦共通の部品）：s.same の将は、兵の番号と乱数の列を作る前へ戻す
      //   ＝後から出る兵の番号・姿・馬の毛色・戦の流れは作り置きの無い時と同じ。軽い形だけを取り置き、骨の人の部品の形は支度の札の間に作ってつかむ
      //   （humans_prepare.js holdReserveShapes）。?apx nof41res で前の通り（作り置かない）
      const same = !!s.same;
      if (same && typeof window !== 'undefined' && window.__apx?.nof41res) continue;
      const id0 = idMark(), R0 = Math.random; let x = 0x5f43;   // 12/12 F41：隊を作る前に番号を覚える（前は隊の番号の分だけ後の兵の番号が三つずれていた）
      const g = new Group({ team: s.team ?? 1, faction: s.faction, name: s.group || '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      // 12/11 F41 二：馬も取り置く（馬 buildHorse 16ms＋遠い形 proxyGeos 30ms が出る一歩に乗っていた）。毛色は兵の番号から決まり、出る時の番号は遊びの流れで毎回違う
      //   （同じ種でも 406・652 など）。毛色は出る時の番号で決め、拵えが取り置きと同じ時だけ渡す（上の reservedHorse）。?apx nof41rh で馬を取り置かない
      if (same) { Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296); A.reserving = horseToo() ? 'likely' : 'model'; }
      try {
        const u = A.addUnit(g, { type: s.type || 'busho', x: 0, z: 0, ...s.o });
        A.scene.remove(u.mesh);
        const i = A.units.indexOf(u);
        if (i >= 0) A.units.splice(i, 1);
        u.gone = true; u.alive = false;
        if (same) u._resHold = true;
        A.reserveUnits.push(u);
      } catch (e) { /* 作れない者は、出る時に今までどおり作る */ }
      finally { if (same) { idRestore(id0); Math.random = R0; A.reserving = true; } }
    }
  } finally { A.reserving = false; }
  return A.reserveUnits.length;
}

// 12/05 F41（1.11 重さ・e09 松川の更新の山）：戦の途中に湧く名の無い兵（段の新手・厚みの波）は、その姿の初めての一人を作る時に
//   姿の形（buildModel・一人 10〜20ms）と馬の形（buildHorse・30ms）を組み、一歩が 100〜300ms に跳ねていた。
//   支度の内に、いる隊の「家×兵の型」ごとに見えない兵を六人ずつ作って形の置き場を温め、すぐ捨てる（場・兵の一覧・顔の支度には残さない）。
//   兵の番号は作る前の値へ戻す＝後から出る兵の番号と姿の割り当ては前と同じ。?apx の f41waveres の時だけ
const K1214WO_OFF = typeof location !== 'undefined' && /[?&]k1214wo=0(&|$)/.test(location.search);
const K1214WE_OFF = typeof location !== 'undefined' && /[?&]k1214we=0(&|$)/.test(location.search);
export function warmWaveLooks(rt) {
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town) return null;
  const t0 = performance.now(), id0 = idMark(), combos = new Map();
  // 12/12 クラウド k15持ち主（引っかかりゼロ）：見本を型だけで作ると、旗・具足の色・陣笠と兜の色・旗の高さを戦が指す組（天王寺・岡山の真田の赤備えの騎馬など）は
  //   形の鍵が違い温まらず、戦の中の初めての一人が 31〜47ms かかった→見本の兵の見た目の指定も写して作る（家×型×見た目ごと）。?apx k1212wk0 で前
  const LK = (typeof window !== 'undefined' && window.__apx?.k1212wk0) ? [] : ['flag', 'armor', 'lace', 'hatColor', 'helm', 'flagScale', 'mon'];
  for (const u of A.units) {
    if (!u.group || u.isPlayer || u.name || u.type === 'dummy' || u.type === 'porter' || u.type === 'busho') continue;
    const o = {}; for (const f of LK) if (u[f] !== undefined && (u[f] === null || typeof u[f] !== 'object' || K1214WO_OFF)) o[f] = u[f];   // 12/14 17 UTC クラウドか：u.flag は旗の形（Object3D）の時がある→見本の指定に写すと drawMon が落ち、見本の九割が作れていなかった（もしも編 if07 32組で18人）。字・数だけ写す。?k1214wo=0 で前
    const k = u.team + '|' + u.group.faction + '|' + u.type + (LK.length ? '|' + JSON.stringify(o) : '');
    if (!combos.has(k) && combos.size < 32) combos.set(k, { team: u.team, faction: u.group.faction, type: u.type, o });   // 支度の長さの上限（32組＝約190人）
  }
  // 12/14 18 UTC クラウドか（重さ・もしも編 if07 高松 15.1秒 道の横槍の初めての侍 26ms・騎馬 10ms・足軽 11ms）：軽い型の戦は支度の時に敵の組が一つも居ず、
  //   見本は味方の家だけで敵の姿が一つも温まらなかった→その側の組が居ない時は、装束の手本（rt._tpl の E・A＝表の備と横槍の兵の装束）の型ごとに見本を足す（侍は騎馬も）。?k1214we=0 で前
  if (!K1214WE_OFF && rt._tpl) for (const [tm, T] of [[1, rt._tpl.E], [0, rt._tpl.A]]) {
    if (!T || [...combos.values()].some((c) => c.team === tm)) continue;
    for (const e of T.list || []) {
      const o = { ...(e.o || {}) }; delete o.horse;
      const types = e.type === 'samurai' && !def.noHorse ? ['samurai', 'cavalry'] : [e.type];
      for (const type of types) { const k = 'tplS|' + tm + '|' + type + '|' + JSON.stringify(o); if (!combos.has(k) && combos.size < 40) combos.set(k, { team: tm, faction: T.o?.faction, type, o }); }
    }
  }
  // 12/15 01 UTC クラウドか（重さ・島津編 s08 関ヶ原 18.1秒『東軍の先手』の井伊の赤備えの侍 14ms・騎馬 7ms・足軽 9〜13ms が一コマに重なる）：
  //   軽い型の戦は段の敵・味方を S.foeLook・S.allyLook の装束で出すが、支度の時にその側の組（別の旗の広い軍勢）が居ると上の手本の見本が足されず、
  //   段の装束の姿が温まらなかった→段（def._lbS.steps）に出る型ごとに、その装束の見本を足す（侍は足軽大将の姿も）。?k1215lb=0 で前
  const S = def._lbS;
  if (S && !(typeof location !== 'undefined' && /[?&]k1215lb=0(&|$)/.test(location.search))) {
    const types = new Set(), walk = (v, d) => {
      if (!v || d > 8 || typeof v !== 'object') return;
      if (Array.isArray(v)) { for (const x of v) walk(x, d + 1); return; }
      if (typeof v.type === 'string' && v.n >= 1 && !v.o?.name && (FOOTT.has(v.type) || v.type === 'cavalry')) { types.add(v.type); return; }
      for (const k in v) { const x = v[k]; if (x && typeof x === 'object') walk(x, d + 1); }
    };
    walk(S.steps, 0);
    for (const [tm, Lk, side] of [[1, S.foeLook, S.sides?.b], [0, S.allyLook, S.sides?.a]]) {
      if (!Lk || (!Lk.flag && Lk.armor == null)) continue;
      const o0 = { ...Lk };
      for (const type of types) {
        if (type === 'cavalry' && def.noHorse) continue;
        const vs = type === 'samurai' ? [o0, { ...o0, ashiTaisho: 1 }] : [o0];
        for (const o of vs) { const k = 'lbS|' + tm + '|' + type + '|' + JSON.stringify(o); if (!combos.has(k) && combos.size < 44) combos.set(k, { team: tm, faction: side?.faction, type, o }); }
      }
    }
  }
  // 12/12 22:50 UTC クラウド k15持ち主（_f19 ADDLOG：天王寺・岡山 90.9秒『藤堂高虎（岡山口・脇）』の初めての侍 20ms＝支度の時にいない家の旗の備）：
  //   戦の定義 def.waveWarmTpl（[{ team, flag, armor }]）の旗・具足の色で、布陣の表の備（depth_reserve.js realFromLight）と同じ装束の手本（rt._tpl）から見本を足す。無い戦は前の通り
  if (Array.isArray(def.waveWarmTpl) && rt._tpl) for (const L of def.waveWarmTpl) {
    const T = rt._tpl[L.team === 1 ? 'E' : 'A']; if (!T) continue;
    for (const e0 of T.list || []) {
      const cav = e0.type === 'cavalry', e = { type: cav ? 'ashigaru' : e0.type, o: { ...(e0.o || {}), ...(cav || e0.o?.horse ? { horse: false } : {}) } };   // fromTpl と同じく徒に
      const k = 'tpl|' + L.team + '|' + L.flag + '|' + L.armor + '|' + e.type + (L.cav ? '|cav' : '');
      const o = { ...e.o, mon: undefined, flag: L.flag, armor: L.armor };
      // L.cav：表の行の cav と同じく騎馬に替えた見本（realFromLight の騎馬の替え・天王寺・岡山の『真田の騎馬』43秒 12ms）
      if (L.cav) { if (FOOTT.has(e.type) && !def.noHorse && !combos.has(k) && combos.size < 40) combos.set(k, { team: L.team, faction: T.o?.faction, type: 'cavalry', o: { ...o, horse: undefined } }); }
      else if (!combos.has(k) && combos.size < 36) combos.set(k, { team: L.team, faction: T.o?.faction, type: e.type, o });
    }
  }
  // 12/12 23:00 UTC クラウド k15持ち主（_f19 SPAWNSTK：天王寺・岡山 99.8秒『木村宗明の備』に lord_retinue.js が馬廻を馬で足す一人 21〜24ms＝その家の馬つきの侍の初めての一人）：
  //   def.waveWarmRet の戦は、将のいる家ごとに lord_retinue と同じ指定（家の具足の色・馬つき／徒）の侍を見本に足す。無い戦は前の通り
  if (def.waveWarmRet) {
    const facs = new Set(); for (const u of A.units) if (u.group?.faction && !u.isPlayer) facs.add(u.team + '|' + u.group.faction);   // 将が後から出る家（真田信繁の旗本 74秒）も
    for (const L of def.namedLater || []) if (L.faction) facs.add(L.team + '|' + L.faction);
    for (const tf of facs) {
      const [tm, faction] = tf.split('|'), fac = FACTION[faction] || {}, armor = fac.busho ?? fac.armor, o0 = armor != null ? { armor } : {};
      for (const h of [true, false]) { const k = 'ret|' + tf + '|' + h; if (!combos.has(k) && combos.size < 40) combos.set(k, { team: +tm, faction, type: 'samurai', o: { ...o0, ...(h && !def.noHorse ? { horse: true } : {}) } }); }
    }
  }
  let n = 0;
  const reserving = A.reserving;
  // 見本を作る間は乱数を別の列にする（Math.random の列を進めない＝後の戦の流れ・兵の姿は前と同じ）
  const R = Math.random; let x = 0x5f41;
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  try {
    for (const c of combos.values()) {
      const g = new Group({ team: c.team, faction: c.faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      for (let i = 0; i < 6; i++) {
        try {
          const u = A.addUnit(g, { ...c.o, type: c.type, x: 0, z: 0 });
          A.scene.remove(u.mesh);
          const j = A.units.indexOf(u);
          if (j >= 0) A.units.splice(j, 1);
          Object.assign(u, { gone: true, alive: false }); n++;   // 見本の兵（戦に出ない・当たりも無い）。reserveLater と同じ片付け
        } catch (e) { /* 作れない型は戦の中で作る */ }
      }
    }
  } finally { A.reserving = reserving; idRestore(id0); Math.random = R; }
  return { n, combos: combos.size, ms: Math.round(performance.now() - t0) };
}

// 12/05 F41（1.11 重さ・e09 松川 107秒 本庄繁長・402秒 須田長義）：段の途中で出る名のある将（馬つき）は、一人作るのに姿と馬の形で約 50ms。
//   戦の定義の段（def.steps）にいる名のある将を、支度の内に一度見えない所で作って形の置き場（具足・体・馬の形）を温め、すぐ捨てる（作り置きの兵は残さない）。
//   兵の番号と乱数の列は作る前へ戻す＝後の兵の番号・姿・戦の流れは前と同じ。形の置き場は姿の鍵が全く同じ時だけ使われる＝見た目は前と同じ。?apx の nof41busho で前の通り
function namedInSteps(def) {
  const out = [], seen = new Set();
  const walk = (v, d) => {
    if (!v || d > 9 || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) walk(x, d + 1); return; }
    if (v.type === 'busho' && (v.o?.name || v.name)) { const nm = v.o?.name || v.name; if (!seen.has(nm)) { seen.add(nm); out.push(v); } return; }
    for (const k in v) { const x = v[k]; if (x && typeof x === 'object') walk(x, d + 1); }
  };
  walk(def.steps, 0); walk(def._lbS?.steps, 0);   // 軽い型の戦（light_battle.js）は段を def._lbS に持つ
  // 12/12 クラウド domyoji の持ち主：def.namedLater に書いた名のある侍（type 'samurai'・馬つき。道明寺の片倉重長 32ms）も温める（姿の鍵は type ごと）
  for (const v of def.namedLater || []) if (v && v.type === 'samurai' && v.o?.name && !seen.has(v.o.name)) { seen.add(v.o.name); out.push(v); }
  // 12/25 F41（?f41rsv=1・既定は切）：名のある将を戦ごとのコードの中で直に出す戦（d07 の山県昌景・伏見の小早川秀秋 先手など）は def.steps・def.namedLater に
  //   書いておらず作り置きに当たらなかった（全戦の描かずの流しで、途中の名のある者の初めての組み 9〜96ms）。全戦の流しで addUnit に渡った指定をそのまま写した表
  //   （f41_rsv_table.js・戦の id ごと・位置と関数は除く）を、同じ道（姿の鍵が全部同じ時だけ渡す）で温める。表に無い戦・姿の違う者は今までどおり出る時に組む
  if (F41RSV && F41_RSV[def.key || def.id]) for (const v of F41_RSV[def.key || def.id]) { const nm = v.o?.name; if (nm && !seen.has(nm)) { seen.add(nm); out.push({ ...v, _f41rsv: true, _warmOnly: true, _keepAsk: true }); } }   // 枠（namedKeepMax・既定四人）に空きがある時だけ置き、ほかは温めるだけ（記憶を増やさない）
  walk(def.namedLater, 0);   // 12/12 クラウド 杭瀬川の持ち主：段（def.steps）を持たず自分の手で途中に名のある将を出す戦は、def.namedLater に同じ形で並べる
  return out;
}
// 12/14 クラウドわ（重さ・七尾 u11）：表の味方の大将の見本に敵方の姿（foeLook）を足さず、家を味方の家にする。?k1214wf=0 で前
const F41RSV = typeof location !== 'undefined' && /[?&]f41rsv=1(&|$)/.test(location.search);
const K1214HC_OFF = typeof location !== 'undefined' && /[?&]k1214hc=0(&|$)/.test(location.search);
const K1214WF = !(typeof location !== 'undefined' && /[?&]k1214wf=0(&|$)/.test(location.search));
export function warmNamedLater(rt, extra = null) { const it = warmNamedLaterSteps(rt, extra); let s = it.next(); while (!s.done) s = it.next(); return s.value; }
export function* warmNamedLaterSteps(rt, extra = null) {   // K1360：一人ずつの軽い区切り（返す間は乱数を元へ戻す）
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town || !(def.steps || def._lbS?.steps || def.namedLater || extra?.length || (F41RSV && F41_RSV[def.key || def.id]))) return null;   // ?f41rsv：表のある戦も温める
  // 12/12 F21（?f21late=1）：extra＝布陣の表の大将（fujin_place.js fujinLeaders）。段の将と同じ道で温める。家は表の側の手本の組（rt._tpl）の家。温めるだけ（作り置きの数の上限 namedKeepMax には数えない）
  const ext = (extra || []).filter((s) => !namedInSteps(def).some((v) => (v.o?.name || v.name) === s.o.name)).map((s) => ({ ...s, faction: rt._tpl?.[s.team === 1 ? 'E' : 'A']?.o?.faction || (K1214WF ? def.sides?.[s.team === 1 ? 'b' : 'a']?.faction : undefined), _warmOnly: true, _keepAsk: !!s._keep }));   // 12/14 クラウドわ：支度の時は手本の組がまだ無い→味方の将は def.sides.a の家（前は敵の家で温めて出る時と合わなかった）
  // 12/25 F41（?f41rsv）：表の者（_f41rsv）は、支度の時に同じ名の者が居ても温める（伏見の『小早川秀秋 先手』は遠くの備に同じ名の者が居て外れていた）。
  //   渡すのは姿の鍵（team|type|look の全部）が出る時と全く同じ時だけなので、居る者と姿が違えば使われない
  const specs = namedInSteps(def).concat(ext).filter((s) => (s._f41rsv && F41RSV) || !A.units.some((u) => u.name === (s.o?.name || s.name)));
  if (!specs.length) return { n: 0, ms: 0 };
  const t0 = performance.now(), id0 = idMark(), R = Math.random; let x = 0x5f42, n = 0;
  const own = Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  let faction = def.sides?.b?.faction;
  if (!faction) { let best = null; for (const g of A.groups) if (g.team === 1 && (!best || g.count > best.count)) best = g; faction = best?.faction; }
  // 12/11 クラウド F41（e09 松川 107秒の本庄繁長＝一歩 127ms の山）：見本を作って捨てるだけだと、携帯の形の置き場（32MB）は読み込みの終わりに満ちていて
  //   出る前に追い出される（12/09 d11 の見立て）。段の名のある将が四人までの戦は、見本の軽い形を作り置き（reservedModel）に残し、骨の人の部品の形も
  //   支度の札の間に作ってつかむ（humans_prepare.js holdReserveShapes）。馬は取り置かない（毛色は出る時の番号で決まる）。五人以上の戦は前の通り（記憶を増やさない）。?apx nof41res で前
  // 12/19 F41（?f41fjl=1）：広い戦場の行の大将（wide_field.js wideLeaders の _keep）は、作り置きの枠（namedKeepMax）に空きがある時だけ作り置きに回す（温めるだけだと出る時にまた組んでいた＝稲葉山 1.6秒 佐久間信盛 19〜21ms）。空きが無ければ今まで通り温めるだけ
  const KMAX = def.namedKeepMax || 4;   // ?f41rsv も枠は広げない（十戦の流しで八人に広げると十戦目の JS +19MB だった）
  { let room = KMAX - specs.filter((s) => !s._warmOnly).length; for (const s of specs) if (s._keepAsk && room > 0) { s._warmOnly = false; room--; } }
  const keep = specs.filter((s) => !s._warmOnly).length <= KMAX && !(typeof window !== 'undefined' && window.__apx?.nof41res);
  // 軽い型の戦（light_battle.js）は段の敵に敵方の姿（S.foeLook の具足の色・旗）を足して出す（dress）。見本も同じ指定で作る（前は足さずに作り、出る時の姿の鍵と合わなかった）
  const lk = def._lbS?.foeLook || {};
  const reserving = A.reserving;
  if (keep) { A.reserve = A.reserve || { model: new Map(), horse: new Map(), hits: 0 }; A.reserveUnits = A.reserveUnits || []; }
  try {
    for (const s of specs) {
      if (!faction && !(F41RSV && s._f41rsv && s.faction)) break;   // ?f41rsv：表の者は自分の家（s.faction）で温める（伏見は支度の時に敵方の家が取れず輪を抜けていた）
      Math.random = R; yield 1; Math.random = own;
      const g = new Group({ team: s.team ?? 1, faction: s.faction || faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });   // 12/12 クラウド 佐和山の持ち主：s.team で味方の名のある将も（姿の鍵は team を含む）
      try {
        const kp = keep && !s._warmOnly;
        if (kp) A.reserving = horseToo() ? 'likely' : 'model';
        // 12/12 クラウド 設楽原の持ち主：出る時に具足の家を差し替えて作る戦（設楽原の黒い武田）は、見本も同じ差し替えの中で作る（def.namedWrap(spec, make)）＝姿の鍵が合う
        const mk = () => A.addUnit(g, { type: s.type === 'samurai' ? 'samurai' : 'busho', x: 0, z: 0, ...(K1214WF && s._warmOnly && s.team === 0 ? {} : lk), ...(s.o || {}), name: s.o?.name || s.name, horse: s.o?.horse ?? !def.noHorse });   // 12/12 クラウド 本能寺の持ち主：馬に乗れない戦（def.noHorse）でも、出る時に馬を指した将（o.horse: true＝addUnit は def.noHorse を見ず馬に乗せる）は馬ごと温める
        const u = def.namedWrap ? def.namedWrap(s, mk) : mk();
        A.scene.remove(u.mesh);
        const j = A.units.indexOf(u);
        if (j >= 0) A.units.splice(j, 1);
        Object.assign(u, { gone: true, alive: false }); n++;   // 見本の兵（戦に出ない・当たりも無い）
        if (kp) { u._resHold = true; A.reserveUnits.push(u); }
        // 12/25 F41（?f41rsv）：表の将の顔の絵がこの戦の前の控え（headMats）に無ければ、戦の終わりに手放す印（f41RsvRelease）。前の戦から持つ顔は手放さない
        if (F41RSV && s._f41rsv && u.look && typeof u.look.face === 'string' && !headMats.has(u.look.face)) (A._f41rsvFaces || (A._f41rsvFaces = new Set())).add(u.look.face);
        // 12/12 F21（?f21late=1 の表の大将）：形の置き場は弱い参照なので、見本を捨てると形も消えて出る時に作り直していた。見本の形（軽い形の部品）を戦の間つかむ
        else if (s._warmOnly && u.mesh) {
          const H = A._f21late || (A._f21late = []), grab = (root, into = H) => root.traverse((o) => { if (o.geometry) into.push(o.geometry); const L = o.userData?.lod; if (Array.isArray(L)) for (const q of L) if (q?.isBufferGeometry) into.push(q); });
          const narrow = (typeof location !== 'undefined' && /[?&]f21late=2(&|$)/.test(location.search)) || (def.fujinWarm === 2 && !(typeof location !== 'undefined' && /[?&]f21late=1(&|$)/.test(location.search)));   // 12/14 def.fujinWarm＝2：その戦だけ狭い版を既定で
          if (!narrow) grab(u.mesh);   // ?f21late=2（狭い版）：体はつかまない（体の形は出る時の数 ms。記憶の大半＝将 11 人で 12MB）
          // 馬：毛色は出る時の兵の番号で決まる（読めない）ので、同じ拵えで兵の馬に出る毛色（COATS の w>0）を全部一頭ずつ作ってつかむ（拵え一つに 3 頭）
          const st = u.horse?.userData?.style, seen = A._f21lateH || (A._f21lateH = new Set());
          // ?f21late=2（狭い版）：毛色は兵の馬に一番多く出る一つ（鹿毛 w6/9）だけ・拵えごとに一頭
          const top = COATS.reduce((a, c) => (c.w > (a?.w || 0) ? c : a), null);
          // 12/14 10 UTC クラウドわ（重さ・七尾 u11：狭い版で鹿毛だけ温め、出る時の番号で栗毛・黒鹿毛になった直江景綱の馬を出るコマで作っていた 20ms×二回）：
          //   狭い版も馬は毛色三つを温める（体は狭いまま。馬は拵え一つに二頭増えるだけ）。?k1214hc=0 で前
          if (st) for (const c of narrow && K1214HC_OFF ? [top] : COATS) { if (!c.w) continue; const s2 = { ...st, coat: c.coat, mane: c.mane, points: c.points }, hk = JSON.stringify(s2); if (seen.has(hk)) continue; seen.add(hk); try { grab(buildHorse(s2), A._f21lateHg || (A._f21lateHg = [])); } catch (e) { /* 出る時に作る */ } }
        }
      } catch (e) { /* 作れない将は戦の中で作る */ }
      finally { A.reserving = reserving; }
    }
  } finally { idRestore(id0); Math.random = R; }
  return { n, keep, ms: Math.round(performance.now() - t0), names: specs.map((s) => (s.o?.name || s.name) + (s._warmOnly ? "（温め）" : "（置き）")) };   // 12/19 F41：名簿（確かめ用・b.namedWarm）
}

// 12/25 F41（?f41rsv）：iPad 縦の十戦の流しで、表の将の顔の絵（作り置きの将の顔を支度で作る）が戦をまたいで顔の控え（humans_face_materials.js headMats）に残り、
//   金ヶ崎の後に JS +21MB・絵 +20MB が十戦目まで残った。戦の片付け（battle.js dispose）で、この戦で表の将のために新しく作った顔の材質と絵だけを手放す
//   （次に要る時は支度でまた作る＝絵は同じ）
export function f41RsvRelease(A) {
  if (!F41RSV || !A?._f41rsvFaces) return 0;
  let n = 0;
  for (const k of A._f41rsvFaces) { const m = headMats.get(k); if (!m) continue; try { m.map?.dispose(); m.roughnessMap?.dispose(); m.dispose?.(); } catch (e) { /* 手放せなくても進む */ } headMats.delete(k); n++; }
  A._f41rsvFaces = null;
  return n;
}
