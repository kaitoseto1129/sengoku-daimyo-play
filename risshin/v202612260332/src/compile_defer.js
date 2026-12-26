import { compileBattleSlice } from './compile_wait.js';

// 戦の途中で初めて出る描き方（味方を透かす・旗を薄くする・倒れた兵の写しなど）を、その場で組み立てて一コマ止めない。
//   three は新しい材質を初めて描く時に描き方（シェーダー）を組み、組み上がるまで待つ（Android の板で 100〜300ms 止まる。
//   走って味方の間を抜ける時に続けて起き「走るとカクつく」と言われた。Lancers 10/26）。
//   まだ一度も組んでいない材質で、同じ形の描き方も前に無い物だけ、そのコマは描かずに裏で組み（KHR_parallel_shader_compile）、
//   出来たら描く。影の描き（材質が本体と違う）と支度の描き（戦の画面でない）は今までどおり。
let renderer = null, active = false, camera = null, scene = null, installed = false;
const known = new Set();        // 前に描いた材質と物の組み合わせの形（同じ形なら描き方は既にある）
const pending = new Map();      // 材質 → 組み立て中の形
const pendingSig = new Set();   // 組み立て中の形（同じ形の別の材質も、出来るまで待たせる）
const queue = [];               // 組み立てを待つ [物, 材質, 形]。処理済みの参照はすぐ外す
let head = 0, flushing = false, generation = 0, frame = 0;
const checks = new Set();       // 戦が終わったら完了確認の時計も止める
const sig = (m, o) => [m.type, m.customProgramCacheKey ? m.customProgramCacheKey() : '', m.transparent, m.side, m.forceSinglePass,
  m.alphaTest > 0, m.vertexColors, !!m.map, !!m.normalMap, !!m.alphaMap, !!m.emissiveMap, !!m.envMap, !!m.roughnessMap, !!m.aoMap, !!m.bumpMap,
  m.fog, m.flatShading, m.alphaHash, m.dithering, m.vertexShader || '', m.defines ? JSON.stringify(m.defines) : '',
  !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, !!o.isBatchedMesh, !!o.receiveShadow,
  o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position ? o.geometry.morphAttributes.position.length : 0].join('|');

// 12/04 1.11「透ける兵」（K159 kaito「どんな時も透けさせない」・K387 の続き）：戦の途中で初めて出る材質（敵将の具足・替えた姿・近くへ来た兵の体など）は、
//   描き方が組み上がるまで描かれず（一つずつ順に組むので、遅い端末では数秒〜数十秒）、その間は兵の体・兜・胴に穴が開いて向こうが透け、槍と旗だけが残って見えた。
//   兵（骨の人・元の形の兵・人の束）の透けない体の部品は、組み上がるまで「代わりの材質」（同じ色・同じ絵・同じ頂点の色の軽い Lambert・両面）で描く。
//   代わりの描き方は形の種類（骨・束・頂点の色）ごとに一つで、一度組めば全戦で使い回す。半透明の物・切り抜きの物（旗・指物）・独自の描き方は前の通り待つ。?deferstand=0 で前
const STAND_ON = typeof location === 'undefined' || !/[?&]deferstand=0/.test(location.search);
const standMats = new WeakMap();   // 元の材質 → 代わりの材質
const standReady = new Set();      // 組み上がった代わりの描き方の形
const standPending = new Set();    // 組み立て中の代わりの描き方の形
const bodyObj = new WeakMap();     // 物 → 兵の体の部品か（親をたどるのは一度だけ）
let standWhite = null, standTHREE = null;
export const DEFER_STAT = { skip: 0, stand: 0, standWait: 0, names: {}, all: false, slow: [], slowN: 0, slowMs: 0, asyncN: 0, asyncMs: 0, asyncMax: 0 };
if (typeof window !== 'undefined') window.__deferStat = DEFER_STAT;
function isBody(o) {
  let b = bodyObj.get(o);
  if (b !== undefined) return b;
  b = false;
  if (o.name === 'humanBatch' || o.name === 'unitBatch') b = true;
  else for (let p = o, via = null; p; via = p, p = p.parent) {
    const ud = p.userData;
    if (!ud) continue;
    // 骨の入った馬は、組み上がるまで元の形の馬が残る（K387・deferBlocks）。代わりの材質で二重に描かない
    if (ud.horse) { const R = ud.horse.real; b = !(R && via && (via === R.holder || via === R.extra)); break; }
    if (ud.hum || ud.style !== undefined) { b = true; break; }
  }
  bodyObj.set(o, b);
  return b;
}
// 重ねの絵（DataArrayTexture など）は代わりの材質では読めない：絵なしの色で描く。切り抜きの物（旗・指物）は代わりの材質だと絵の色が出ず黒い旗に見えたので、前の通り待つ
const mapOk = (t) => !!t && !t.isDataArrayTexture && !t.isCompressedArrayTexture && !t.isData3DTexture && !t.isCubeTexture;
const standOk = (m) => !m.transparent && !(m.alphaTest > 0) && !m.alphaHash && m.opacity >= 1 && m.colorWrite !== false && m.depthWrite !== false
  && !m.isShaderMaterial && !m.isRawShaderMaterial && !m.isMeshBasicMaterial && !m.userData.faded && m.userData.dither == null && !!m.color;
const standSig = (m, o) => 'stand|' + [m.vertexColors, m.fog, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, !!o.isBatchedMesh, !!o.receiveShadow,
  o.geometry && o.geometry.attributes.color ? o.geometry.attributes.color.itemSize : 0,
  o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position ? o.geometry.morphAttributes.position.length : 0].join('|');
function standOf(m) {
  let s = standMats.get(m);
  if (!s) {
    const T = standTHREE;
    if (!standWhite) { standWhite = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); standWhite.colorSpace = T.SRGBColorSpace; standWhite.needsUpdate = true; }
    s = new T.MeshLambertMaterial({ side: T.DoubleSide });
    s.userData.deferStand = true;
    standMats.set(m, s);
  }
  // 色・絵は描くたびに元から写す（傷・濡れ・討たれた後の色替えも付いて来る）
  s.color.copy(m.color); s.map = mapOk(m.map) ? m.map : standWhite; s.vertexColors = !!m.vertexColors; s.fog = m.fog !== false;
  return s;
}
// 待つ間の兵の体：代わりの材質で描けるなら描く（true）。代わりの描き方がまだ無ければ先頭に並べて組み、そのコマだけ待つ
function drawStand(self, rbd, cam, sc, geometry, material, object, group) {
  if (!STAND_ON || !standTHREE || !standOk(material) || !isBody(object)) {
    DEFER_STAT.skip++;
    if (typeof window !== 'undefined' && window.__deferNames) { const m = material, n = (isBody(object) ? '体|' : '他|') + (object.name || object.type) + '|' + m.type + '|' + (m.name || '') + '|' + (m.transparent ? 't' : '') + (m.alphaTest > 0 ? 'a' : '') + (m.opacity < 1 ? 'o' : '') + (m.depthWrite === false ? 'd' : '') + (m.colorWrite === false ? 'c' : '') + (m.userData.faded ? 'f' : '') + (m.userData.dither != null ? 'D' : '') + (m.color ? '' : 'n'); DEFER_STAT.names[n] = (DEFER_STAT.names[n] || 0) + 1; }
    return false;
  }
  const k = standSig(material, object);
  if (standReady.has(k)) { DEFER_STAT.stand++; if (typeof window !== 'undefined' && window.__deferNames) { const n = '代|' + (object.name || object.type) + '|' + k; DEFER_STAT.names[n] = (DEFER_STAT.names[n] || 0) + 1; } rbd.call(self, cam, sc, geometry, standOf(material), object, group); return true; }
  DEFER_STAT.standWait++;
  if (!standPending.has(k)) {
    standPending.add(k);
    queue.splice(head, 0, [object, standOf(material), k]);
    if (!flushing) { flushing = true; const gen = generation; queueMicrotask(() => flush(gen)); }
  }
  return false;
}

function flush(gen) {
  if (gen !== generation) return;
  frame = 0;
  // 確かめの道具だけ：window.__deferHold の間は組み立てを始めない（待つ間の見え方を止めて撮る）
  if (typeof window !== 'undefined' && window.__deferHold && !(queue[head] && standPending.has(queue[head][2]))) { frame = requestAnimationFrame(() => flush(gen)); return; }
  if (head >= queue.length || !renderer || scene?.userData?.battleDisposed) {
    queue.length = head = 0; flushing = false; return;
  }
  // 非同期の完了待ちでも、compile の呼び出し自体は同期で重い。一度に全件を渡さず、一コマに一つだけ始める。
  const [o, m, k] = queue[head]; queue[head++] = null;
  if (head === queue.length) queue.length = head = 0;
  const sc = scene, cam = camera;
  // 描いた後は材質が元へ戻っている事がある（味方を透かすのは描く間だけ）。頼んだ材質を持たせた写しで組む
  const stand = Object.create(o, { material: { value: m, writable: true } });
  const fake = { traverse(cb) { cb(stand); }, traverseVisible() {} };
  const done = () => {
    if (gen !== generation) return;
    if (standPending.has(k)) { standPending.delete(k); standReady.add(k); }
    else { pending.delete(m); pendingSig.delete(k); known.add(k); }
    // 完了が早くても次の描画を一度挟む。新しい依頼もこの予約へ合流させる。
    frame = requestAnimationFrame(() => flush(gen));
  };
  // 戦が終わったら、古い材質の完了確認も止める。
  // 12/25 fps-c：裏の組みの「呼び」そのものが主の糸を止めた長さを数える（組み始めの呼びは同期。裏で組めない端末ではここで止まる＝実機の記録で見分ける）
  const tc = performance.now();
  const job = compileBattleSlice(renderer, fake, cam, sc,
    () => gen === generation && !sc.userData?.battleDisposed, 1500, checks);
  const dc = performance.now() - tc;
  DEFER_STAT.asyncN++; DEFER_STAT.asyncMs += dc; if (dc > DEFER_STAT.asyncMax) DEFER_STAT.asyncMax = Math.round(dc);
  job.then(done, done);
}

// 12/09 おかしい所 572・589・772・824・842 ほか（始まりの数十秒、地面も空も真っ白で兵だけが宙に浮く）：地面・空・水・大きな建物の様な
//   大きな物（形の差し渡し 50m 以上）は、まだ組んでいない描き方でも飛ばさずにその場で組んで描く（一度だけ止まるが、地面が抜けて霧の色一面になるよりよい）。
//   自動の遊び手（?bot）は開戦前の下ごしらえを飛ばし、Mac の Chrome では一コマに一つずつ組む間、地面が数十秒描かれなかった。?k572=0 で前
const BIG_ON = typeof location === 'undefined' || !/[?&]k572=0/.test(location.search);
const bigObj = new WeakMap();
function bigWorld(o) {
  let b = bigObj.get(o);
  if (b !== undefined) return b;
  b = false;
  const g = o.geometry;
  if (g && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isBatchedMesh && !isBody(o)) {
    if (!g.boundingSphere && g.attributes && g.attributes.position) g.computeBoundingSphere();
    const r = g.boundingSphere ? g.boundingSphere.radius : 0;
    const sc = o.scale ? Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z)) : 1;
    b = r * sc >= 25;
  }
  bigObj.set(o, b);
  return b;
}
// 12/12 mini JPjoy t72（ぬるぬる）：もう描いた材質でも、兵の束（unitBatch・Instanced）など形の種類が違う物で初めて描くと、そのコマで描き方を組んで止まっていた
//   （桶狭間 57 秒 98ms）。兵の体の部品だけ、材質と形の種類の組を覚え、初めての組は代わりの材質で描きながら裏で組む。?defervar=0 で前
const VAR_ON = typeof location === 'undefined' || !/[?&]defervar=0/.test(location.search);
const varSeen = new WeakMap();   // 材質 → 描いた形の種類の印の組
function newBodyVariant(pr, m, o) {
  const bits = (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isBatchedMesh ? 4 : 0) | (o.isSkinnedMesh ? 8 : 0) | (o.receiveShadow ? 16 : 0);
  let seen = varSeen.get(m);
  if (seen && seen.has(bits)) return false;
  if (!isBody(o)) return false;
  if (!seen) { seen = new Set(); varSeen.set(m, seen); }
  // 今の描き方がこの組の物なら覚えて通す。前に組んだ形なら通す
  if (pr.currentProgram && pr.__version === m.version && !!pr.instancing === !!o.isInstancedMesh && !!pr.instancingColor === !!o.instanceColor && !!pr.batching === !!o.isBatchedMesh && !!pr.skinning === !!o.isSkinnedMesh && pr.receiveShadow === o.receiveShadow) { seen.add(bits); return false; }
  if (known.has(sig(m, o))) { seen.add(bits); return false; }
  return true;
}
// 12/25 fps-c（?k1225slow=0 で前）：実機（iPhone・12/23 の 65 戦）の一番大きい止まりは、描きの中の 0.3〜1.0 秒（手取川・信貴山・高遠・道明寺・大河内・天王寺岡山）と、
//   update と描きの外の 0.1〜0.3 秒（重い上位の七割）。mini の Chrome では、戦の途中に描きの中で組まれる描き方（幟の束の泥・全軍の旗の火の照り・見通しの抜きの写し）が
//   40〜1000ms、裏で組む描き方が一戦に 1〜3 本有る。iPhone の WebKit は裏で組む口（KHR_parallel_shader_compile）を出すが、Metal の裏では組み上がりを主の糸で待つという
//   報せが有り（WebKit bug 251514）、その通りなら「裏で組む」も同じ長さだけ止まる。どれが実機の止まりの元かを、夜の実機の流しの記録だけで見分けられるようにする：
//   ・一つの描きの命令が SLOW_MS より長く主の糸を止めたら、物・材質・その間に増えた描き方／絵／形の数を控える（長い順に SLOW_KEEP 件。autoplay.js が記録の defer に残す）。
//     増えた描き方が 1＝その場の組み、絵が増えた＝絵の送り、形が増えた＝形の送り、どれも 0＝描く段取り（パイプライン）の初回か GPU の待ち。影の描き（sc が無い）も数える。
//   ・裏で組む呼び（renderer.compile）が主の糸を止めた合計と一番長い回（asyncMs・asyncMax）。裏で組める端末なら数 ms、組めない端末なら組み上がりの長さになる。
//   重さ：描きの命令一つに performance.now 二回と数の読み三つ（mini の関所の同時の測りで前後を比べる）。
const SLOW_ON = typeof location === 'undefined' || !/[?&]k1225slow=0/.test(location.search);
const SLOW_MS = 24, SLOW_KEEP = 24;
let t0Battle = 0;
function noteSlow(ms, sc, m, o, dp, dx, dg) {
  const D = DEFER_STAT, L = D.slow;
  D.slowN++; D.slowMs += ms;
  if (L.length >= SLOW_KEEP && ms <= L[L.length - 1][1]) return;
  const kind = o.isBatchedMesh ? 'B' : o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'S' : 'M';
  let key = ''; try { key = m.customProgramCacheKey ? String(m.customProgramCacheKey()).slice(-40) : ''; } catch (e) { key = ''; }
  // [戦の画面が出てからの秒, ms, 本＝画面／影＝影の描き, 物, 材質, 増えた描き方, 増えた絵, 増えた形]
  L.push([+((performance.now() - t0Battle) / 1000).toFixed(1), Math.round(ms), sc ? '本' : '影', (kind + ':' + (o.name || o.type || '')).slice(0, 40),
    (String(m.type || '').replace('Mesh', '').replace('Material', '') + ':' + (m.name || '') + (key ? '|' + key : '')).slice(0, 80), dp, dx, dg]);
  L.sort((a, b) => b[1] - a[1]);
  if (L.length > SLOW_KEEP) L.length = SLOW_KEEP;
}
// 新しい戦の画面の一コマ目：止まりの控えを始めからにする（前の戦の控えは、その戦の記録が書かれた後なので消してよい）
function armBattle() {
  const D = DEFER_STAT;
  t0Battle = performance.now();
  D.slow = []; D.slowN = 0; D.slowMs = 0; D.asyncN = 0; D.asyncMs = 0; D.asyncMax = 0;
}
export function installCompileDefer(r, isBattleScene, T = null) {
  renderer = r; standTHREE = T;
  // ?defer=1：裏で組めない機械（確かめの箱の Chrome）でも同じ道を通す（確かめの道具だけ）
  const ok = (!!(r.extensions && r.extensions.has && r.extensions.has('KHR_parallel_shader_compile')) || /[?&]defer=1/.test(location.search)) && !/[?&]defer=0/.test(location.search);
  if (!ok) return;
  installed = true;
  const props = r.properties;
  const rbd = r.renderBufferDirect;
  const drawOne = function (cam, sc, geometry, material, object, group) {
    if (active && material && object && !object.userData.noDefer && !(BIG_ON && bigWorld(object))) {
      // 確かめの道具だけ：window.__deferStat.all の間は、兵の体を全部「待ち」の扱いにする（代わりの材質の見え方を群れで撮る）
      if (DEFER_STAT.all && !material.userData.deferStand && isBody(object) && standOk(material)) { drawStand(this, rbd, cam, sc, geometry, material, object, group); return; }
      if (pending.has(material)) { drawStand(this, rbd, cam, sc, geometry, material, object, group); return; }
      const own = object.material === material || (Array.isArray(object.material) && object.material.includes(material));
      if (own && (props.get(material).programs === undefined || (VAR_ON && newBodyVariant(props.get(material), material, object)))) {
        const k = sig(material, object);
        if (pendingSig.has(k)) { drawStand(this, rbd, cam, sc, geometry, material, object, group); return; }
        if (!known.has(k)) {
          pendingSig.add(k);
          pending.set(material, k);
          queue.push([object, material, k]);
          if (!flushing) { flushing = true; const gen = generation; queueMicrotask(() => flush(gen)); }
          drawStand(this, rbd, cam, sc, geometry, material, object, group);
          return;
        }
      }
    }
    return rbd.call(this, cam, sc, geometry, material, object, group);
  };
  r.renderBufferDirect = !SLOW_ON ? drawOne : function (cam, sc, geometry, material, object, group) {
    if (!(active && material && object)) return rbd.call(this, cam, sc, geometry, material, object, group);
    const info = r.info, p0 = info.programs ? info.programs.length : 0, x0 = info.memory.textures, g0 = info.memory.geometries, t0 = performance.now();
    const out = drawOne.call(this, cam, sc, geometry, material, object, group);
    const dt = performance.now() - t0;
    if (dt >= SLOW_MS) noteSlow(dt, sc, material, object, (info.programs ? info.programs.length : 0) - p0, info.memory.textures - x0, info.memory.geometries - g0);
    return out;
  };
  const render = r.render;
  r.render = function (sc, cam) {
    const prev = active;
    const t = r.getRenderTarget();
    active = !!isBattleScene(sc) && (!t || t.width > 16);
    if (active) { if (sc !== scene) { resetCompileDefer(); armBattle(); } scene = sc; camera = cam; }
    try { return render.call(this, sc, cam); } finally { active = prev; }
  };
}
// 戦が替わったら忘れる（前の戦の形の印で、次の戦の初めての描き方を待たずに組んでしまわないよう）
export function resetCompileDefer() {
  generation++;
  for (const cancel of checks) cancel();
  checks.clear();
  if (frame) cancelAnimationFrame(frame);
  frame = head = 0; flushing = false;
  scene = camera = null; known.clear(); pending.clear(); pendingSig.clear(); queue.length = 0; standPending.clear();
}
// 11/18 クラウド k365-cloud-37：裏で組んでいる描き方の数（撮る道具 k365_shot.mjs が、組み終わるまで待ってから撮る。長く止めた後の一枚目が霧の色一面になった）
export function compileDeferBusy() { return pending.size + (queue.length - head); }

// 11/20 K387（kaito「馬がたまに透明になる。自分の馬だけでなく、ほかの騎馬も」）：近づいて骨の入った馬へ入れ替えたコマに、その馬の
//   材質の描き方がまだ無いと、上の仕組みが組み上がるまで描かない（一頭ずつ順に組むので数秒続く事がある）。その間は元の形の馬を隠していたので
//   乗り手だけが宙に浮いて馬が透けた。入れ替える側が、この物の中にまだ描けない材質があるかを聞いて、描けるまで元の形を残す
export function deferBlocks(root) {
  if (!installed || !renderer || !root) return false;
  const props = renderer.properties;
  let wait = false;
  root.traverse((o) => {
    if (wait || !o.isMesh || !o.material || o.userData.noDefer || o.visible === false) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      if (pending.has(m) || (props.get(m).programs === undefined && !known.has(sig(m, o)))) { wait = true; return; }
    }
  });
  return wait;
}
