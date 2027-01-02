// 12/27 クラウド F73（?f73link=1・既定は切）：組み始めた描き方を、待ち切り（ms）や戦の始まり（current が偽）で確かめるのを止めると、繋ぎ（getUniforms）が
//   最初にその描き方で描くコマへ持ち越され、そこで組み上がりを待って一コマ 0.1〜1.2 秒止まっていた（CPU 4 倍遅く・刀禰坂・長島・根来・姉川・森部ほか）。
//   止めた時に残った描き方を、裏で出来上がった順に繋ぐ（一回 8ms まで・16ms ごと）。描く物・描き方は同じ＝画素は同じ
export const F73LINK = typeof location !== 'undefined' && /[?&]f73link=[12](&|$)/.test(location.search);
const F73LQ = new Set(); let f73lt = 0;
export function f73LinkLater(programs) { if (!F73LINK || !programs) return; for (const p of programs) if (p && p.program) F73LQ.add(p); if (!f73lt && F73LQ.size) f73lt = setTimeout(f73LinkPoll, 16); }
function f73LinkPoll() {
  f73lt = 0; const t = performance.now();
  for (const p of F73LQ) { if (!p.program) { F73LQ.delete(p); continue; } let ok = false; try { ok = p.isReady(); } catch (e) { F73LQ.delete(p); continue; } if (ok) { try { p.getUniforms(); } catch (e) { /* 描く時に繋ぐ */ } F73LQ.delete(p); if (performance.now() - t > 8) break; } }
  if (F73LQ.size) f73lt = setTimeout(f73LinkPoll, 16);
}
const F73BEAT = typeof location !== 'undefined' && /[?&]f73beat=1(&|$)/.test(location.search);   // 12/23 クラウド F73（既定は切）
// compileAsync は外の待ち切りだけでは内部の確認時計が止まらず、材質と戦場を持ち続ける。
// 同じ組み立てを開始し、完了の確認だけをこちらで持って必ず片付ける。
// 12/25 F88（?f88tkf の口・既定 0＝前のまま）：firstPollMs を渡すと、組む命令の直後の出来上がりの確かめ（並べて組めない端末ではここで列の全部の組み上がりを待って止まる）を、その ms 後へ回す
export async function compileBattleSlice(renderer, group, camera, scene, current, ms = 1500, cancellations = null, firstPollMs = 0) {
  if (!current()) return false;
  const end = performance.now() + ms, programs = new Set();
  let timer, cancel;
  try {
    const materials = renderer.compile(group, camera, scene);
    // 次の姿の支度で currentProgram が変わっても、この姿の完了を確かめる。
    for (const material of materials) {
      const program = renderer.properties.get(material).currentProgram;
      if (program) programs.add(program);
    }
    return await new Promise((resolve, reject) => {
      cancel = () => { clearTimeout(timer); programs.clear(); resolve(false); };
      cancellations?.add(cancel);
      const poll = () => {
        try {
          if (!current() || renderer.getContext?.().isContextLost() || performance.now() >= end) { resolve(false); return; }
          // 出来上がった描き方はここで繋いでおく（getUniforms）。繋ぎを最初に描くコマへ持ち越すと、並べて組めない端末ではそこで組み上がりを待って止まる（11/17 K365 本能寺：開戦0.1秒に目の描き方で 1.6 秒）
          for (const program of programs) if (program.isReady()) { program.getUniforms(); programs.delete(program); }
          if (!programs.size) { resolve(true); return; }
          if (F73BEAT) globalThis.__ldBeat = (globalThis.__ldBeat || 0) + 1;   // F73 ?f73beat=1：出来上がりを待つ間も進みを知らせる（battle_programs.js の yieldFrame と同じ）
          timer = setTimeout(poll, 16);
        } catch (error) { reject(error); }
      };
      if (firstPollMs > 0) timer = setTimeout(poll, firstPollMs); else poll();
    });
  } finally { clearTimeout(timer); f73LinkLater(programs); programs.clear(); cancellations?.delete(cancel); }
}


// K1360：いま描く画に要る描き方だけを、一度の空描きで拾って並べて組み、出来てから本当に描く。
//   前は「出るかもしれない」見本を四百本ほど全部、札の間に組んでいた（始まりの四秒で使うのは九十本ほど）。残りは battle_programs.js の later が戦の中で少しずつ組む。
//   ①描く命令のうち、まだ見ていない「材質×物の形の種類」は描かずに控える ②控えた物を八つずつ組み始め、出来上がりを待って繋ぐ ③もう一度描く（新しい物が無くなるまで・四度まで）
const kindBits = (o) => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isBatchedMesh ? 4 : 0) | (o.isSkinnedMesh ? 8 : 0) | (o.receiveShadow ? 16 : 0) | (o.geometry?.morphAttributes?.position ? 32 : 0);
export function standIn(o, material) {
  const s = Object.create(o, { material: { value: material, writable: true }, receiveShadow: { value: o.receiveShadow, writable: true }, castShadow: { value: o.castShadow, writable: true } });
  return s;
}
// K1360（12/25）：renderer.compile は呼ぶ度に戦の場の全部（六千余り）を辿って灯りを数える。compileHidden は一つずつ呼ぶので、
//   六百回×六千で 0.4〜0.6 秒あった。同じ一続きの仕事の間は、先に数えた灯り（同じ順）を渡す。コマを返した後は数え直す。?k1360b=0 で前
const K1360B = !/[?&]k1360b=0(&|$)/.test(globalThis.location?.search || '');
export function withSceneLights(scene, work) {
  if (!K1360B) return work();
  const lights = [], own = Object.prototype.hasOwnProperty.call(scene, 'traverseVisible'), prev = scene.traverseVisible;
  scene.traverseVisible((o) => { if (o.isLight) lights.push(o); });
  scene.traverseVisible = (cb) => { for (const l of lights) cb(l); };
  try { return work(); } finally { if (own) scene.traverseVisible = prev; else delete scene.traverseVisible; }
}
export function compileStandIns(renderer, list, camera, scene) {
  const out = new Set(), fake = { traverse(cb) { for (const s of list) cb(s); }, traverseVisible() {} };
  for (const m of renderer.compile(fake, camera, scene)) { const p = renderer.properties.get(m).currentProgram; if (p) out.add(p); }
  return out;
}
// 12/28 T3（?t3bar=1 の時だけ main.js が入れる）：描き方を頼んだ・組み上がったたびに呼ぶ。支度の円へ「本当に進んだ分」を返す一か所
export const PROG_TICK = { on: null };
export async function dryDraw(renderer, scene, camera, drawFn, current, frame, seen = new WeakMap(), ms = 8000) {
  const end = performance.now() + ms;
  let made = 0;
  const lastTarget = renderer.getRenderTarget();
  for (let round = 0; round < 4 && current(); round++) {
    const want = [], prev = renderer.renderBufferDirect;
    const collect = function (cam, sc, geometry, material, object, group) {
      if (sc === scene && material && object && (object.material === material || Array.isArray(object.material) && object.material.includes(material))) {
        dryDraw.target = renderer.getRenderTarget();   // 戦の場を描いた先（compileHidden も同じ先に向けて組む）
        const bit = kindBits(object); let k = seen.get(material);
        if (!k) seen.set(material, k = new Set());
        if (!k.has(bit)) { k.add(bit); const w = standIn(object, material); w.onTarget = renderer.getRenderTarget(); want.push(w); }
        if (want.length && want.some((s) => s.material === material)) return undefined;   // 控えた材質はこの一枚では描かない
      }
      return prev.call(this, cam, sc, geometry, material, object, group);
    };
    renderer.renderBufferDirect = collect;
    try { drawFn(); } finally { if (renderer.renderBufferDirect === collect) renderer.renderBufferDirect = prev; }
    if (!want.length) return made;
    const programs = new Set();
    for (let i = 0; i < want.length; i += 8) {
      // 描く先（画面か、仕上げ前の板か）で描き方が変わるので、描いた時と同じ先に向けて組む
      const part = want.slice(i, i + 8);
      for (const t of new Set(part.map((s) => s.onTarget))) try { renderer.setRenderTarget(t); for (const p of compileStandIns(renderer, part.filter((s) => s.onTarget === t), camera, scene)) programs.add(p); } catch (e) { /* 組めない物は描く時に組む */ } finally { renderer.setRenderTarget(lastTarget); }
      PROG_TICK.on?.();
      await frame(); if (!current()) { f73LinkLater(programs); return made; }
    }
    made += programs.size;
    while (programs.size && performance.now() < end) {
      const t = performance.now(), n0 = programs.size;
      for (const p of programs) if (p.isReady()) { p.getUniforms(); programs.delete(p); if (performance.now() - t > 30) break; }
      if (programs.size < n0) PROG_TICK.on?.();
      if (programs.size) { await new Promise((r) => setTimeout(r, 4)); if (!current()) { f73LinkLater(programs); return made; } }
    }
    f73LinkLater(programs);
  }
  if (current()) drawFn();
  return made;
}
// K1360：場に居るがまだ映っていない物（隠れた束・後で出る人の部品・幟）の描き方を、始める前に組む（描かない）。
//   残すと、初めて映ったコマで組んで止まる（墨俣 5.7秒・佐和山 4秒と6秒：この箱で 70〜110ms）。extra＝場に無い束の見本
// 12/25 K1225HID：onlyExtra の時は場面の隠れた物を拾わず、渡された見本（倒れの変種など）だけを組む（main.js の iPhone・iPad）
export async function compileHidden(renderer, scene, camera, current, frame, seen = new WeakMap(), ms = 4000, extra = [], onlyExtra = false) {
  const end = performance.now() + ms, want = [...extra], programs = new Set(), n0 = renderer.info.programs?.length || 0;
  if (!onlyExtra) scene.traverse((o) => {
    if (!o.geometry || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      const bit = kindBits(o); let k = seen.get(m);
      if (!k) seen.set(m, k = new Set());
      if (!k.has(bit)) { k.add(bit); want.push(standIn(o, m)); }
    }
  });
  let i = 0;
  while (i < want.length && performance.now() < end) {
    const t = performance.now(), back = renderer.getRenderTarget();
    try { renderer.setRenderTarget(dryDraw.target || null);
      withSceneLights(scene, () => { while (i < want.length && performance.now() - t < 24) { try { for (const p of compileStandIns(renderer, [want[i]], camera, scene)) programs.add(p); } catch (e) { /* 描く時に組む */ } i++; } });
    } finally { renderer.setRenderTarget(back); }
    await frame(); if (!current()) { f73LinkLater(programs); return [i, want.length, 0]; }
  }
  while (programs.size && performance.now() < end) {
    const t = performance.now();
    for (const p of programs) if (p.isReady()) { p.getUniforms(); programs.delete(p); if (performance.now() - t > 24) break; }
    await frame(); if (!current()) break;
  }
  f73LinkLater(programs);
  return [i, want.length, (renderer.info.programs?.length || 0) - n0];
}
