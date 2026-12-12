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
import { COATS, horseStyleFor, buildHorse, warmRiderArms } from './units_model.js';

const own = (t) => { const o = { ...t }; delete o.team; delete o.type; delete o.isPlayer; delete o.id; return o; };
const pushTo = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

// 12/11 F41：姿の鍵は項目の並びによらない字にする（同じ姿でも、出す時の指定の書き順〔armor・flag を先に書く等〕で字が変わり、作り置きが当たらなかった。e09 本庄繁長）
const sortKeys = (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => { o[kk] = x[kk]; return o; }, {}) : x;
export function reserveKey(u, look) { return u.team + '|' + u.type + '|' + JSON.stringify(look, sortKeys); }

// addUnit の軽い形を作る所：置き場に同じ姿があれば使う。作り置きの間は、もう一組作って置き場へ
export function reservedModel(A, u, look, build) {
  const R = A.reserve;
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
export function reservedHorse(A, u, make, style) {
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
export function reserveLater(rt) {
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
export function warmWaveLooks(rt) {
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town) return null;
  const t0 = performance.now(), id0 = idMark(), combos = new Map();
  for (const u of A.units) {
    if (!u.group || u.isPlayer || u.name || u.type === 'dummy' || u.type === 'porter' || u.type === 'busho') continue;
    const k = u.team + '|' + u.group.faction + '|' + u.type;
    if (!combos.has(k)) combos.set(k, { team: u.team, faction: u.group.faction, type: u.type });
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
          const u = A.addUnit(g, { type: c.type, x: 0, z: 0 });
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
  walk(def.namedLater, 0);   // 12/12 クラウド 杭瀬川の持ち主：段（def.steps）を持たず自分の手で途中に名のある将を出す戦は、def.namedLater に同じ形で並べる
  return out;
}
export function warmNamedLater(rt) {
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town || !(def.steps || def._lbS?.steps || def.namedLater)) return null;
  const specs = namedInSteps(def).filter((s) => !A.units.some((u) => u.name === (s.o?.name || s.name)));
  if (!specs.length) return { n: 0, ms: 0 };
  const t0 = performance.now(), id0 = idMark(), R = Math.random; let x = 0x5f42, n = 0;
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  let faction = def.sides?.b?.faction;
  if (!faction) { let best = null; for (const g of A.groups) if (g.team === 1 && (!best || g.count > best.count)) best = g; faction = best?.faction; }
  // 12/11 クラウド F41（e09 松川 107秒の本庄繁長＝一歩 127ms の山）：見本を作って捨てるだけだと、携帯の形の置き場（32MB）は読み込みの終わりに満ちていて
  //   出る前に追い出される（12/09 d11 の見立て）。段の名のある将が四人までの戦は、見本の軽い形を作り置き（reservedModel）に残し、骨の人の部品の形も
  //   支度の札の間に作ってつかむ（humans_prepare.js holdReserveShapes）。馬は取り置かない（毛色は出る時の番号で決まる）。五人以上の戦は前の通り（記憶を増やさない）。?apx nof41res で前
  const keep = specs.length <= (def.namedKeepMax || 4) && !(typeof window !== 'undefined' && window.__apx?.nof41res);
  // 軽い型の戦（light_battle.js）は段の敵に敵方の姿（S.foeLook の具足の色・旗）を足して出す（dress）。見本も同じ指定で作る（前は足さずに作り、出る時の姿の鍵と合わなかった）
  const lk = def._lbS?.foeLook || {};
  const reserving = A.reserving;
  if (keep) { A.reserve = A.reserve || { model: new Map(), horse: new Map(), hits: 0 }; A.reserveUnits = A.reserveUnits || []; }
  try {
    for (const s of specs) {
      if (!faction) break;
      const g = new Group({ team: s.team ?? 1, faction: s.faction || faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });   // 12/12 クラウド 佐和山の持ち主：s.team で味方の名のある将も（姿の鍵は team を含む）
      try {
        if (keep) A.reserving = horseToo() ? 'likely' : 'model';
        const u = A.addUnit(g, { type: 'busho', x: 0, z: 0, ...lk, ...(s.o || {}), name: s.o?.name || s.name, horse: def.noHorse ? false : (s.o?.horse ?? true) });
        A.scene.remove(u.mesh);
        const j = A.units.indexOf(u);
        if (j >= 0) A.units.splice(j, 1);
        Object.assign(u, { gone: true, alive: false }); n++;   // 見本の兵（戦に出ない・当たりも無い）
        if (keep) { u._resHold = true; A.reserveUnits.push(u); }
      } catch (e) { /* 作れない将は戦の中で作る */ }
      finally { A.reserving = reserving; }
    }
  } finally { idRestore(id0); Math.random = R; }
  return { n, keep, ms: Math.round(performance.now() - t0) };
}
