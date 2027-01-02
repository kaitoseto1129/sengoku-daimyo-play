// 端末で毎晩自動で遊ばせて、手触りとカクつきを測る入口（iOS アプリの起動引数 -autoplay id,id か、?autoplay=id,id）。
// 遊ぶ時だけ動く。bot（playbot.js の brain）が本番の絵の輪のまま遊び、コマの時間と、触ってから動くまでを記録する。
// 結果は window.webkit.messageHandlers.autoplay（アプリが書類の autoplay.json に書く）か、無ければ window.__autoplayResult へ。
import { testQueryOk } from './platform.js';
import { newGame, fillRoster, RANKS, BATTLES, setScenario, usePre, SCENARIOS, SCENARIO_PICK, SCENARIO_ORDER } from './state.js';
import { brain } from './playbot.js';
import { tokuStep } from './tokugawa_line.js';
import { henSetup } from './hen_step.js';   // K1833
import { S } from './settings.js';
import { HSTAT } from './humans.js';
import { LAZY_STAT } from './units_model.js';
import { botInput } from './bot_input.js';
import { ASTC_RT } from './astc_rt.js';
import * as THREE from 'three';
import { audioStats } from './audio.js';
import { voiceStats } from './war_speech.js';
import { DEATH_END } from './units.js';
import { disposeProbe } from './autoplay_probe.js';
import { TIER } from './device_tier.js';
import { uploadedGeometries } from './gpu_gc.js';
// 11/23 K626（実機の桶狭間で GPU に置いた形が 820→1720 に増え続けて落ちる。Mac では増えない）：形を種類ごとに数と KB で数える。
//   鍵は 名前|userData の鍵|属性の数|頂点の数の桁。上位十二と合わせた数・KB
// 11/30 K630（実機の比叡山・稲葉山で WebContent 落ち。4属性・1万頂点超えの形が 32→63 に増えたが、持ち主が記録に無かった）：
//   鍵の頭に持ち主（場面の中の物の名＜親の名。場面に無い形は ORPHAN）を足す。Chrome の早回しでは伸びず、実機の記録でしか見分けられない
function geoOwners() {
  const own = new Map(), sc = window.__game?.battle?.scene;
  if (sc) sc.traverse((o) => { if (o.geometry && !own.has(o.geometry)) own.set(o.geometry, (o.name || o.type) + '<' + (o.parent ? o.parent.name || o.parent.type : '')); });
  return own;
}
function geoKinds() {
  // 12/02 kaito2 毎時（K741 山崎の孤 10→44MB）：形どうしで共有する GL の buffer（馬・兵の骨組み shareTopo・col2）を形ごとに足して二重に数えていた。
  //   iPhone 見なしの山崎 721秒で、孤の見かけ 25MB のうち 16MB は場面の形と共有の buffer・孤だけの物は 7.5MB で平ら。場面の形を先に回し、一つの buffer は一度だけ数える
  const by = new Map(), own = geoOwners(), seen = new Set(); let n = 0, kb = 0;
  const one = (d) => { if (!d || seen.has(d)) return 0; seen.add(d); return d._gpuRef ? d._gpuRef.len * d._gpuRef.ctor.BYTES_PER_ELEMENT : d._poolRef ? d._poolRef.len * d._poolRef.ctor.BYTES_PER_ELEMENT : (d.array ? d.array.byteLength : 0); };   // 束へ移した配列（_poolRef）は array に触ると写し戻すので、長さだけ読む
  for (const g of uploadedGeometries().sort((x, y) => (own.has(x) ? 0 : 1) - (own.has(y) ? 0 : 1))) {
    let b = 0; const at = g.attributes;
    for (const k in at) { const a = at[k]; b += one(a.isInterleavedBufferAttribute ? a.data : a); }
    if (g.index) b += one(g.index);
    const vc = at.position ? at.position.count : 0, key = (own.get(g) || 'ORPHAN') + '|' + (g.name || '') + '|' + Object.keys(g.userData || {}).slice(0, 3).join('+') + '|' + Object.keys(at).length + 'a|' + (vc < 100 ? 'v<100' : vc < 1000 ? 'v<1k' : vc < 10000 ? 'v<10k' : 'v10k+');
    const e = by.get(key) || [0, 0]; e[0]++; e[1] += b / 1024; by.set(key, e); n++; kb += b / 1024;
  }
  return { n, kb: Math.round(kb), top: [...by].sort((a, b) => b[1][1] - a[1][1]).slice(0, 12).map(([k, v]) => [k, v[0], Math.round(v[1])]) };
}

const _upV = new THREE.Vector3();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 12/12 t47 改修03：bot のコマごとの記録は型付きの伸びる配列へ（長い戦で JS の配列が山を約11MB 足し、遊びの記憶の伸びの測りを狂わせていた）。集める時だけ並びに戻す
class F32Rec { constructor() { this.a = new Float32Array(2048); this.length = 0; } push(v) { if (this.length === this.a.length) { const b = new Float32Array(this.length * 2); b.set(this.a); this.a = b; } this.a[this.length++] = v; } arr() { return Array.from(this.a.subarray(0, this.length)); } }
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1); };
// 12/26 Kaito perf22（数えるだけ・流しの時だけ。絵・戦の進みは同じ）：pipe＝一コマに使った「描きの組」（描き方 program × 頂点の並び × 混ぜ方 × 描き先）の数。
//   iOS の WebKit（ANGLE の Metal・mtl_pipeline_cache）は、組（render pipeline）を 96 個までしか覚えず、97 個目を作る時に古い方から 64 個まで捨てる。一コマに 97 以上の
//   組を同じ順で使うと、毎コマ全部の組を作り直す事になり、描きを受け持つ別プロセスが詰まって JS が待つ（上の gpuWait）。mini の iOS シミュレータ：空の頁で 96 組は待ち
//   0.5ms・97 組で 6ms／墨俣で組を 73 に減らした 50 コマは待ち 0.16ms・そのまま（106 組）は 8.2ms（docs/status/perf_1211.md 12/26）。
//   十五コマに一度だけ数える（数える重さを関所の数に乗せない）。数が 0 の描き（人数 0 の束など）は GPU へ出ないので数えない。hist＝組の数の度数（八刻み）・
//   top＝「物の名:材質の型〔材質の鍵の頭〕」ごとの一コマ平均の組の数（どの部品が組を使っているか。鍵の頭は材質ごとに一度だけ読む）・
//   overTop＝96 を超えたコマで、全部のコマの平均より多く使っていた物（＝何が崖を越えさせたか。差が 0.3 組以上の物）
const F73RB_AP = typeof location !== 'undefined' && /[?&]f73rb=1(&|$)/.test(location.search);
const PK = { on: 0, set: new Set(), names: new Map(), lay: new WeakMap(), ids: new Map(), head: new WeakMap() };
function pkHead(material) {
  let h = PK.head.get(material); if (h !== undefined) return h;
  h = '';
  // 鍵のうち「名前らしい欄」（空白・括弧・等号の無い短い欄。関数の字・数・真偽は除く）の頭の二つ
  try { const k = String(material.customProgramCacheKey ? material.customProgramCacheKey() : ''), t = k.split('|').filter((x) => /^[^\s(){}=;]{2,48}$/.test(x) && x !== 'fire-fill' && !/^(true|false|undefined|null|[\d.\-]+)$/.test(x)); h = t.length ? '〔' + t.slice(0, 2).join('|').slice(0, 40) + '〕' : ''; } catch (e) { h = ''; }
  PK.head.set(material, h); return h;
}
function pkLayout(prog, geometry, object) {
  let m = PK.lay.get(prog); if (!m) { m = new WeakMap(); PK.lay.set(prog, m); }
  let id = m.get(geometry); if (id !== undefined) return id;
  const at = prog.getAttributes(), ga = geometry.attributes; let s = '';
  for (const name in at) {
    const pa = at[name]; if (pa.location < 0) continue;
    let a = ga[name];
    if (!a) { if (name === 'instanceMatrix') a = object.instanceMatrix; else if (name === 'instanceColor') a = object.instanceColor; }
    if (!a) { s += pa.location + '-;'; continue; }
    // 12/27 F73（?f73rb=1）：GPU だけに置いた形（main.js gpuOnly・_gpuRef）の配列に触ると、型の名を見るだけで GPU から読み戻していた（測りが起こす止まり 70〜120ms）。型は _gpuRef から読む
    const il = a.isInterleavedBufferAttribute, arr = il ? a.data.array : (F73RB_AP && a._gpuRef ? { constructor: a._gpuRef.ctor } : a.array);
    const inst = a.isInstancedBufferAttribute || (il && a.data.isInstancedInterleavedBuffer) || name === 'instanceMatrix' || name === 'instanceColor';
    s += pa.location + ':' + a.itemSize + (arr && arr.constructor ? arr.constructor.name : '?') + (a.normalized ? 'n' : '') + (il ? 's' + a.data.stride : '') + (inst ? 'i' + (a.meshPerAttribute || (il && a.data.meshPerAttribute) || 1) : '') + ';';
  }
  id = PK.ids.get(s); if (id === undefined) { id = PK.ids.size + 1; PK.ids.set(s, id); }
  m.set(geometry, id); return id;
}
function pkNote(rd, geometry, material, object, group) {
  try {
    if (object.isInstancedMesh && !(object.count > 0)) return;
    if (object.isBatchedMesh && !(object._multiDrawCount > 0)) return;
    if (geometry.isInstancedBufferGeometry && !(Math.min(geometry.instanceCount, geometry._maxInstanceCount ?? Infinity) > 0)) return;
    const idx = geometry.index, pos = geometry.attributes.position, dr = geometry.drawRange;
    let s0 = dr.start, e0 = dr.start + dr.count;
    if (group) { s0 = Math.max(s0, group.start); e0 = Math.min(e0, group.start + group.count); }
    if (!(Math.min(idx ? idx.count : pos ? pos.count : 0, e0) - Math.max(0, s0) > 0)) return;
    const mp = rd.properties.get(material), prog = mp && mp.currentProgram; if (!prog) return;
    const bl = material.blending === 0 ? 0 : (material.transparent || material.blending !== 1 ? material.blending + (material.premultipliedAlpha ? 8 : 0) : 0);
    const key = ((prog.id * 4096 + pkLayout(prog, geometry, object)) * 16 + bl) * 16 + (rd.getRenderTarget() ? 8 : 0) + (material.colorWrite === false ? 4 : 0) + (object.isPoints ? 1 : object.isLine ? 2 : 0);
    if (PK.set.has(key)) return;
    PK.set.add(key);
    const nm = (object.name || object.type) + ':' + material.type.replace('Mesh', '').replace('Material', '') + pkHead(material); PK.names.set(nm, (PK.names.get(nm) || 0) + 1);
  } catch (e) { /* 数えられなくても流しは続ける */ }
}
const MAX_SEC = 150;   // 一つの戦で遊ぶ実時間の上限（測りの道具は window.__autoplaySec で短くできる）

function post(o) {
  if (window.__memReloading) return;   // 読み直しの片付けの途中の記録は送らない（読み直した後の頁が続きを送る）
  window.__autoplayResult = o;
  try { window.webkit.messageHandlers.autoplay.postMessage(JSON.stringify(o)); } catch (e) { /* ブラウザでは postMessage 先が無い */ }
}

// iPhone は戦の間でページを読み込み直す（main.js memReloadGate）。進みを sessionStorage に置き、読み込み後に続きから遊ぶ。
const AP_KEY = 'risshin-autoplay-run';

// 一コマに見えている三角の内訳（上位）。熱で重くなる戦の軽くする所探し（実機の記録に入れる）
function trisBreak(scene, camera) {
  const out = {}; let total = 0, shadow = 0;
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  if (camera) { camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); }
  const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSkinnedMesh) || !o.geometry || !vis(o)) return;
    if (camera && !o.isInstancedMesh && !o.isSkinnedMesh && o.frustumCulled !== false && !fr.intersectsObject(o)) return;
    const g = o.geometry; if (o.material && o.material.visible === false) return; const full = g.index ? g.index.count : (g.attributes.position?.count || 0), dr = g.drawRange; let n = Math.max(0, Math.min(full - dr.start, dr.count)) / 3;
    if (o.isInstancedMesh) { if (!o.count) return; n *= o.count; }
    const key = (o.isSkinnedMesh ? 'SK:' : o.isInstancedMesh ? 'IM:' : 'M:') + (o.name || g.name || o.material?.name || o.parent?.name || o.material?.type || '?');
    const key2 = key + (o.isInstancedMesh ? ` x${o.count} ${Math.round(n / o.count)}/i` : '') + ' <' + (o.parent?.name || o.parent?.type || '') + (o.castShadow ? ' sh' : '') + (o.userData?.tag ? ' ' + o.userData.tag : '');
    out[key2] = (out[key2] || 0) + n; total += n; if (o.castShadow) shadow += n;
  });
  return { total: Math.round(total), shadow: Math.round(shadow), info: window.__game?.renderer?.info?.render?.triangles ?? null, top: Object.entries(out).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => k + ' ' + Math.round(v)) };
}
export async function run(game, ids) {
  // 12/17 Kaito（1.13 の実機の関所で本人が一歩も動かなかった根）：読み込みの話の札（screens.js loadingStory）は［出陣する］を押すまで #loading を閉じず、
  //   その間は画面を覆う物の見張り（veil_pause.js）が「見えない」と見て、本人の入力を空にし兵も止めていた（関ヶ原は 692 秒・森部は 1080 秒、陣のまま）。
  //   ?bot・?norender の道具と同じく、この遊び手も札を押さずに進める
  window.__autoDepart = true;
  // 12/27 立身（device_gap_1227 (iii)）：お客さんは題の釦で initAudio を通る（音の文脈と解いた音の山）が、一戦ずつの -autoplay は一度も通らず、
  //   箱の桶狭間で描く手の RSS が 74MB・JS の裏の持ち物が 22MB 軽いまま測っていた。x_audio の時だけ同じ所を通す（既定の -autoplay は変えない）
  if (window.__apx?.audio) { try { (await import('./audio.js')).initAudio(); } catch (e) { /* 音が作れなくても流しは止めない */ } }
  const key = ids.join(',');
  // app（iOS）は戦の間に WKWebView を作り直す（sessionStorage が消える）ので localStorage に。同じ起動（__bootId）の物だけ続きにする
  const store = window.__iosRecreate ? localStorage : sessionStorage;
  let st = null;
  try { st = JSON.parse(store.getItem(AP_KEY) || 'null'); } catch (e) { st = null; }
  if (!st || st.key !== key || !st.res || (window.__bootId && st.boot !== window.__bootId)) st = null;
  const res = st ? st.res : { start: new Date().toISOString(), ua: navigator.userAgent, dpr: devicePixelRatio, screen: [innerWidth, innerHeight], requested: [...ids], battles: [], done: false };
  const from = st ? st.idx : 0;
  let active = from, savedIndex = from;
  // 本来の熱対策を先に実行し、通知の段階と実際の描き込みの段階を別々に記録する。
  const power = { latest: window.__iosPowerState || null, sink: null }, iosPower = window.__iosPower;
  const observePower = function (o) {
    if (typeof iosPower === 'function') iosPower.apply(this, arguments);
    const thermal = o?.thermal;
    power.latest = { thermal: Number.isInteger(thermal) && thermal >= 0 && thermal <= 3 ? thermal : null, lowPower: !!o?.lowPower };
    if (power.sink) power.sink();
  };
  window.__iosPower = observePower;
  const snapshot = () => {
    const r = res.battles[active];
    if (!r) return;
    const LT = window.__loadTimes;
    if (LT?.battle === r.id) r.load = { ...LT, stages: { ...LT.stages } };
    r.astc = { ...ASTC_RT };
    r.errors ||= [];
    for (const e of window.__preparationErrors || []) {
      if (e.battle && e.battle !== r.id) continue;
      if (!r.errors.some((old) => old.at === e.at && old.type === e.type && old.message === e.message)) r.errors.push(e);
    }
    if (r.errors.length > 32) r.errors.splice(0, r.errors.length - 32);
    r.lastPostAt = new Date().toISOString();
  };
  // 12/03 戦の途中の読み直し（main.js __cpStepHook）の間は書かない：古い頁の戦が片付けられて出た誤り（traverseVisible）で「済み」を書くと、読み直した後に続かなかった
  const keep = (idx) => { if (window.__memReloading) return; savedIndex = idx; snapshot(); assessRun(res); try { store.setItem(AP_KEY, JSON.stringify({ key, res, idx, boot: window.__bootId || null })); } catch (e) { /* 置けなければ続きは無い */ } };
  const publish = () => { keep(savedIndex); post(res); };
  window.addEventListener('risshin-preparation-progress', publish);
  try {
    res.reloads = (res.reloads || 0) + (st ? 1 : 0);
    // 読み込み直しの種類と理由（落ち＝app が load し直す→navigate・gate や支度の失敗→reload）を記録に残す（落ちの切り分け）
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      const why = sessionStorage.getItem('risshin-reload-why'); sessionStorage.removeItem('risshin-reload-why');
      (res.loads ||= []).push({ at: new Date().toISOString(), type: nav ? nav.type : '?', titleMs: window.__bootTitleMs ?? null, origin: Math.round(performance.timeOrigin), resumed: window.__memResumed ? window.__memResumed.fn : null, why: why || undefined, crashes: localStorage.getItem('risshin-crashes') || undefined, crumb: localStorage.getItem('risshin-crumb') || undefined, crumbs: localStorage.getItem('risshin-crumbs') || undefined });
      localStorage.removeItem('risshin-crumbs');
    } catch (e) { /* 記せなくてもよい */ }
    // 最初の戦が終わる前に止まっても、前回の記録を今回の未開始と取り違えない。
    publish();
    // x_titlewait5：題の画面で 5 秒待ってから始める（遊ぶ人と同じく、題で先に読む物の効きを測る）
    if (!st && window.__apx?.titlewait) await wait(window.__apx.titlewait * 1000);
    // 豊臣編の戦は battles.js が裏でファイルを読んでから並びに出る。読み終わるまで待ってから探す（11/1 実機第5回）
    try { const m = await import('./battles.js'); await m.whenToyoReady(); }
    catch (e) {
      res.battles = ids.map(id => ({ id, ok: false, error: `戦の読み込みに失敗：${String(e && e.message || e).slice(0, 120)}` }));
      res.done = true; res.end = new Date().toISOString(); publish();
      return;
    }
    game.noLock = true; if (window.__autoplay || testQueryOk()) window.__autoplayUnlock = true;
    const resumed = window.__memResumed; window.__memResumed = null;
    // x_town：遊ぶ人と同じ道（城下を歩く→出陣）で次の戦へ入る。城下の前と出陣の前の二度、iPhone は読み込み直す（memReloadGate）
    const viaTown = !!(window.__apx && window.__apx.town);
    for (let k = from; k < ids.length; k++) {
      active = k;
      const id = ids[k];
      // 読み込み直しの前に支度を始めた戦は、読み込み後に main.js が続きから始めている
      const cont = res.battles.length > k;
      const viaGate = cont && resumed && resumed.fn === 'startBattle';
      const atTown = cont && resumed && resumed.fn === 'startTown';
      if (cont && resumed && resumed.fn === 'apLeft') { keep(k + 1); publish(); continue; }   // 12/31 K1231LV：戦を出る作り直しの後（済んだ戦）
      if (cont && !viaGate && !atTown) { res.battles[k].error = (res.battles[k].error || '') + '（途中でページが読み込み直された）'; keep(k + 1); publish(); continue; }
      if (atTown) {
        // 城下（歩く町）の支度が済むのを待ち、出陣（startBattle）。memReloadGate で読み込み直され、続きは viaGate で来る
        const i = BATTLES.findIndex((b) => b.id === id);
        for (let n = 0; n < 240 && !(game.battle && game.battle.def.town) && !game.lastError; n++) await wait(250);
        res.battles[k].townSec = Math.round(performance.now() / 100) / 10;
        res.battles[k].error = '城下から出陣の途中で記録が途切れた'; keep(k); publish();
        game.lastError = ''; game.startBattle(i);
        if (window.__memReloading) return;   // 読み込み直しが始まった
        try { await playOne(game, i, res.battles[k], publish, true, false, power); } catch (e) { res.battles[k].error = String(e && e.message || e).slice(0, 120); }
        keep(k + 1); publish();
        continue;
      }
      const firstInou = viaTown && k === 0 && id === 'inou';
      // 戦を探す前に新しい保存の並びに合わせる。端末の古い保存では稲生が外れている。
      // 豊臣編などの戦も、その筋書きの保存と並びにして探す（織田家編だけを見ていて豊臣編12戦が見つからなかった。11/1 実機第5回）
      const scn = scnOf(id);
      if (!viaGate) botG(game, firstInou, scn, id);
      if (BATTLES.findIndex((b) => b.id === id) < 0) { setScenario(scn); usePre(game.G); }
      const i = BATTLES.findIndex((b) => b.id === id);
      const r = viaGate ? res.battles[k] : { id, ok: false };
      // 12/2 落ちの安全網：落ちて同じ戦の段の頭から続けた時は、同じ行のまま続けて勝ち負けを数え、落ちの回数は別に残す
      if (viaGate && resumed.crash === id) { r.crashes = (r.crashes || 0) + 1; let at = null; try { at = JSON.parse(localStorage.getItem('risshin-crumb') || 'null')?.[0] ?? null; } catch (e) { /* 無ければ空 */ } (r.crashAt ||= []).push(at); r.resumed = true; }
      if (!viaGate) res.battles.push(r);
      // 指定違いはその場で確定して送る。次の重い支度で記録が途切れ、
      // 存在しない戦の失敗と支度の失敗が混ざるのを防ぐ。
      if (i < 0) {
        r.error = '戦が見つからない。自動の試し遊びの指定を確かめてください';
        res.done = true; res.end = new Date().toISOString(); keep(ids.length); publish();
        return;
      }
      r.error = '戦の支度中に記録が途切れた'; keep(k); publish();
      if (viaTown && !viaGate && !firstInou) {
        // 二戦目以降は城下へ（base→startTown）。城下の前に読み込み直される（続きは atTown）
        game.base();
        if (window.__memReloading) return;
        for (let n = 0; n < 240 && !(game.battle && game.battle.def.town) && !game.lastError; n++) await wait(250);
        r.error = '城下から出陣の途中で記録が途切れた'; keep(k); publish();
        game.lastError = ''; game.startBattle(i);
        if (window.__memReloading) return;
        try { await playOne(game, i, r, publish, true, false, power); } catch (e) { r.error = String(e && e.message || e).slice(0, 120); }
        keep(k + 1); publish();
        continue;
      }
      try { await playOne(game, i, r, publish, viaGate, firstInou, power); } catch (e) { r.error = String(e && e.message || e).slice(0, 120); }
      keep(k + 1); publish();
    }
    res.done = true; res.end = res.end || new Date().toISOString();
    keep(ids.length); publish();
    // 12/10 JPjoy（12/08 iMac の目視「台詞の境目で戦が完全に固まる」の根）：自動遊びは上限の秒（既定150）で戦を片付けた後、何も出さず
    //   最後の絵と台詞の字（DOM）を残したまま止まり、見る人には固まりに見えた（稲生の討ち死に後の25分も同じ）。終えたら題へ戻し、終わったと分かる画面にする
    if (!/x_stay/.test(String(window.__autoplay || new URLSearchParams(location.search).get('autoplay') || ''))) { try { if (!game.battle || game.battle.ended || game.battle.disposed) game.title(); } catch (e) { /* 戻せなくても記録は済んでいる */ } }
  } finally {
    window.removeEventListener('risshin-preparation-progress', publish);
    if (window.__iosPower === observePower) window.__iosPower = iosPower;
  }
}

// 部ごとの時間（1コマに足し合わせ、コマごとに配列へ）。入れ子の render は一番外側だけ数える。
// 三角・描く回数は、仕上げの段（画質「高」は最後が一枚の板）も含めて一コマ分を足す（一つずつだと最後の段の 1 になる）。
const AM = ['think', 'act', 'bodies', 'collide', 'animate', 'updateImpostors', 'updateBullets', 'updateArrows', 'updateSmoke', 'updateParticles', 'updateStains', 'updateFalling', 'updateLooseHorses', 'updateGroups', 'duelTick', 'groundTick', 'rebuildGrid', 'rideCheck', 'leaveField', 'prepareDrawMaterials', 'pruneGone', 'selectShadows', 'updateSpawnJobs', 'advanceFar'];
const BM = ['updateArmyAids', 'updateSquadAids', 'updateCouriers', 'updateFences', 'updateReserves', 'updateHold', 'soldierVoiceTick', 'missionFightTick', 'goalsDoneTick', 'dangerTick', 'placeFamous', 'coachTick', 'tutTick', 'checkNanori', 'regroupSquad', 'updateDestMarks'];
// 12/05 owner-2：x_fine で軍勢の中の細かい札（一人ずつ呼ばれる所）も測る（箕作・大河内の名の無い残りを探す。札そのものが少し重いので普段は付けない）
const FM = ['nearestEnemy', 'forNear', 'steer', 'thinkBody', 'thinkNow', 'animateBody', 'desperateThink', 'moveUnit', 'separate', 'findTarget'];
const PN = [...FM.map((k) => 'f.' + k), 'update', 'army', 'world', 'ai', 'hud', 'humans', 'render', ...AM.map((k) => 'a.' + k), ...BM.map((k) => 'b.' + k), 'b.defUpdate', 'p.update', 'p.cam', 'shadow', 'n.skin', 'n.skinSh', 'n.callSh', 'r.batchDraw', 'r.scenery', 'n.calls', 'n.tris', 'm.drop'];   // 12/13 F18：兵の束ね・景色の切り・描く回数と三角・JS の山の減り（MB＝ごみ集め）
function profInstall(game, b) {
  const cur = {}; PN.forEach((k) => { cur[k] = 0; });
  cur.calls = cur.tris = 0;
  const undo = [];
  // 自動計測の札だけで戦術判断と、主人公から直接呼ばれる攻撃の当たりも止める。
  for (const [obj, name] of [[b.ai, 'update'], [b.army, 'damage']]) {
    const f = obj?.[name];
    if (typeof f !== 'function') continue;
    const w = function () { if (!window.__apx?.noai) return f.apply(this, arguments); };
    obj[name] = w; undo.push(() => { if (obj[name] === w) obj[name] = f; });
  }
  const wrap = (obj, name, key) => {
    const f = obj && obj[name]; if (typeof f !== 'function') return;
    const w = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { cur[key] += performance.now() - t; } };
    obj[name] = w;
    undo.push(() => { if (obj[name] === w) obj[name] = f; });
  };
  wrap(b.army, 'update', 'army'); wrap(b.world, 'update', 'world'); wrap(b.ai, 'update', 'ai'); wrap(b.hud, 'update', 'hud');
  if (window.__apx?.fine) FM.forEach((k) => wrap(b.army, k, 'f.' + k));
  AM.forEach((k) => wrap(b.army, k, 'a.' + k)); BM.forEach((k) => wrap(b, k, 'b.' + k));
  if (b.def && typeof b.def.update === 'function') { const f0 = b.def.update, w0 = function () { const t = performance.now(); try { return f0.apply(this, arguments); } finally { cur['b.defUpdate'] += performance.now() - t; } }; b.def.update = w0; undo.push(() => { if (b.def.update === w0) b.def.update = f0; }); }
  wrap(b.player, 'update', 'p.update'); wrap(b.player, 'updateCamera', 'p.cam');
  wrap(b.army, 'batchDraw', 'r.batchDraw'); window.__apSc = cur; undo.push(() => { if (window.__apSc === cur) window.__apSc = null; });
  const rd = game.renderer;
  if (rd) {
    const f = rd.render; let depth = 0;
    const w = function () {
      if (depth++) { try { return f.apply(this, arguments); } finally { depth--; } }
      const t = performance.now();
      try { return f.apply(this, arguments); }
      finally { depth--; cur.render += performance.now() - t; const i = rd.info.render; cur.calls += i.calls; cur.tris += i.triangles; cur['n.calls'] += i.calls; cur['n.tris'] += i.triangles; }
    };
    rd.render = w;
    undo.push(() => { if (rd.render === w) rd.render = f; });
    // 影の描き込みの時間と、骨のある形を描いた数（画面・影）を分けて数える。
    const sm = rd.shadowMap, fs = sm.render; let inSh = false;
    const ws = function () { const t = performance.now(); inSh = true; try { return fs.apply(this, arguments); } finally { inSh = false; cur.shadow += performance.now() - t; } };
    sm.render = ws; undo.push(() => { if (sm.render === ws) sm.render = fs; });
    const fb = rd.renderBufferDirect;
    const wb = function (c, s, g, m, o, gr) { if (inSh) cur['n.callSh']++; if (o && o.isSkinnedMesh) cur[inSh ? 'n.skinSh' : 'n.skin']++; if (!PK.on) return fb.apply(this, arguments); fb.apply(this, arguments); pkNote(rd, g, m, o, gr); };   // 12/26 perf22：十五コマに一度、描きの組を数える（上の PK）
    rd.renderBufferDirect = wb; undo.push(() => { if (rd.renderBufferDirect === wb) rd.renderBufferDirect = fb; });
  }
  // 描画器は次の戦でも使うので、前の戦の記録先を残さない。
  return { cur, dispose() { for (let i = undo.length - 1; i >= 0; i--) undo[i](); } };
}

// 戦の id がどの筋書きの並びにあるか（織田家編を先に。無ければ豊臣編ほか）
function scnOf(id) {
  // 11/21 クラウド kaito2：題の画面にまだ出さない筋書き（上杉編・武田編 K563）の戦も、自動の試し遊び（iphone-perf・端末の毎晩）で探せるように、残りの筋書きも見る
  for (const k of ['oda', ...SCENARIO_PICK, ...SCENARIO_ORDER, 'tokugawa', 'system_mvp', ...Object.keys(SCENARIOS)]) if (SCENARIOS[k]?.battles.some((b) => b.id === id)) return k;
  return 'oda';
}

export function botG(game, firstInou = false, scn = 'oda', id = '') {
  const G = newGame('bot', 'normal', scn);
  if (scn === 'oda') G.owari = 1;
  usePre(G);
  G.practice = true;
  if (!firstInou) { G.rank = 2; G.aijirushi = 'maru'; G.owned.push('katana'); }
  // 徳川編は本陣から出陣した時と同じ位（main.js の startAsSamurai・tokugawa_line.js の tokuStep）
  if (scn === 'tokugawa') {
    G.rank = 4; G.merit = 400; G.trialStep = tokuStep(id); G.stats = { spear: 3, vit: 3, lead: 3 };
    G.owned = [...new Set([...G.owned, 'spear2', 'spear4', 'teppo', 'yumi', 'hat3', 'body2', 'kote', 'haidate', 'suneate', 'haori', 'katana'])];
    Object.assign(G.equip, { weapon: 'spear4', hat: 'hat3', body: 'body2', arm: 'kote', thigh: 'haidate', shin: 'suneate', coat: 'haori' });
  }
  henSetup(G, scn, id);   // K1833：足軽から始める編は、本陣から出陣した時と同じ段で（旗が切なら前のまま＝位 2）
  const n = RANKS[G.rank].squad;
  if (n) fillRoster(G, n - Math.round(n / 3), Math.round(n / 3));
  game.G = G; game.lastError = '';
  return G;
}

// 数だけを写す。描画器の入れ物を残すと、後のコマで過去の記録まで変わってしまう。
function rendererSnapshot(game, calls, triangles) {
  const info = game.renderer?.info;
  if (!info) return null;
  return {
    memory: { geometries: info.memory.geometries, textures: info.memory.textures },
    render: { calls: calls ?? info.render.calls, triangles: triangles ?? info.render.triangles },
    programs: info.programs?.length || 0,
  };
}

async function playOne(game, i, r, progress, started = false, firstInou = false, power) {
  const tLoad = performance.now();
  const requestedFlags = { ...window.__apx };
  // 比較の前半は全試行で通常の乱戦へ進む。比較専用の札は共通区間に入ってから切り替える。
  if (requestedFlags.compare && requestedFlags.ab) {
    for (const key of Object.keys(requestedFlags)) if (!['ab', 'sec', 'compare'].includes(key)) window.__apx[key] = 0;
    if (requestedFlags.pr) window.dispatchEvent(new Event('resize'));
  }
  r.at = new Date().toISOString();
  // 初陣の稲生は、新しく始めた人と同じ story(0) から入る（城下を挟まない）。
  if (!started) { if (firstInou) game.story(0); else game.startBattle(i); }
  // 実機は大きな戦の読み込みが長い。3分まで待ち、かかった秒を記録する（10/17 に60秒で「支度が終わらない」になっていた）
  let nextPost = performance.now() + 10000;
  for (let k = 0; k < 720 && !game.battle && !game.lastError && !(started && window.__crashBackFail); k++) {
    await wait(250);
    if (performance.now() >= nextPost) {
      r.loadSec = Math.round((performance.now() - tLoad) / 100) / 10;
      progress(); nextPost = performance.now() + 10000;
    }
  }
  const b = game.battle; r.loadSec = Math.round((performance.now() - tLoad) / 100) / 10;
  if (!b) { r.error = (game.lastError || '戦の支度が終わらない') + `（${r.loadSec}秒）`; return; }
  r.error = '開戦の札で記録が途切れた'; progress();
  // 見渡しを飛ばし、開戦の札から出陣
  for (let k = 0; k < 60; k++) {
    if (game.deployment) { try { game.deployment.jump(); game.deployment.update(3); } catch (e) { /* 続ける */ } }
    if (game.pendingIntro && !game.deployment) { const f = game.pendingIntro; game.pendingIntro = null; f(); }
    const go = document.getElementById('intro-go'), intro = document.getElementById('intro');
    if (game.hud.introWaiting && go && !go.disabled && go.getClientRects().length) go.click();
    // 読み込みの札がまだ画面を覆っていれば、話の札を閉じて開戦へ進める（覆ったままだと戦が止まる）
    const ld = document.getElementById('loading');
    if (ld && !ld.hidden) { try { game.loadingReader?.dispose(); } catch (e) { /* 次の回で */ } await wait(300); continue; }
    if (!game.deployment && !game.pendingIntro && !game.hud.introWaiting && intro && intro.hidden) break;
    await wait(300);
  }
  // 01/02 クラウド 越前の一時間の持ち主（checklist『重さの帳 gate は開戦の四十秒しか測らず、後の段の直しを測れない』）：
  //   測りの道具が window.__autoplayAt（秒）を置いた時だけ、測る前に遊び手に描かずに戦の時計のその秒まで進めさせる（kieru_gate の KIERU_AT と同じ形・命は満たし続ける）。
  //   端末の毎晩の遊び・既定の測りでは置かないので、前と同じ道を通る
  if (+window.__autoplayAt > 0 && b && !b.over) {
    const inp0 = botInput();
    game.paused = true;
    for (let k = 0; k < 40000 && b.t < +window.__autoplayAt && !b.over && !b.ended && game.battle === b; k++) {
      if (k % 50 === 0) await wait(0);
      if (b.player?.u) b.player.u.hp = b.player.u.maxHp;
      inp0.endFrame();
      try { brain(b, inp0); } catch (e) { /* bot の迷いで落とさない */ }
      b.update(0.05, inp0);
    }
    r.skipTo = +(b.t || 0).toFixed(1);
  }
  game.paused = false;
  r.error = '戦いの途中で記録が途切れた'; progress();
  const pz = document.getElementById('pause'); if (pz) pz.hidden = true;
  // 本番の update の入力だけを bot に差し替える（絵の輪・描画・音は本番のまま）
  const inp = botInput();
  const orig = b.update;
  const prof = profInstall(game, b), cur = prof.cur;
  HSTAT.sub = {}; HSTAT.subF = 0;   // 12/17 MacBook Kaito：骨の人の更新の区ごとの累計（humans_runtime.js hm）を戦の始めから数える
  const __vs = { n: 0, pt: 0, iv: new F32Rec(), tk: new F32Rec(), m: 0, mu: new F32Rec(), lp: new F32Rec() }; let __mo = null;
  try { __mo = new MutationObserver((l) => { __vs.m += l.length; }); __mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); } catch (e) { __mo = null; }
  b.update = (dt) => {
    try { brain(b, inp); } catch (e) { /* bot の迷いで落とさない */ }
    HSTAT.ms = 0;
    const t = performance.now();
    try { orig.call(b, dt, inp); }
    finally { cur.update += performance.now() - t; cur.humans += HSTAT.ms || 0; inp.endFrame(); }
  };
  const parts = {}; PN.forEach((k) => { parts[k] = new F32Rec(); });
  let dts = new F32Rec(), frameEnds = new F32Rec(); const lat = [];
  const t0 = performance.now(), bt0 = b.t;
  let last = t0, run = true, slow = 0, lastCalls = 0, lastTris = 0, lastDrawn = game.drawn | 0;
  r.power = [];
  const samplePower = () => {
    const previous = r.power[r.power.length - 1];
    const thermal = power.latest?.thermal ?? null, lowPower = power.latest?.lowPower ?? false;
    const level = window.__heat?.().level ?? null;
    if (!previous || previous.thermal !== thermal || previous.lowPower !== lowPower || previous.level !== level) {
      r.power.push({ sec: previous ? (performance.now() - t0) / 1000 : 0, thermal, lowPower, level });
    }
  };
  power.sink = samplePower;
  samplePower();
  // 背景から戻った直後は背景にいた時間を数えず、遊んでいる最中の長い停止は捨てない。
  const visibility = () => { last = performance.now(); };
  document.addEventListener('visibilitychange', visibility);
  const ri = r.rendererInfo = { start: rendererSnapshot(game), middle: null, end: null, afterCleanup: null };
  // 半秒ごとに、見えている骨入りの形と、実際に骨が変わった形を数える。共有の骨は一度だけ調べる。
  const boneHistory = new WeakMap();
  r.sceneSamples = [];
  const sceneSnapshot = () => {
    let skinned = 0, activeSkinned = 0, shadowCasters = 0, ib12 = 0, ibAll = 0, bm = 0;   // ib12：一人・二人だけの束（描く回数の山を追う・11/21 K590②）
    const checked = new Map();
    // 12/24 Kaito perf22：実機の 12/23 の流しで、勝った戦（箕作・長島・雑賀）が「失敗 null is not an object (b.scene.traverseVisible)」と残った。
    //   勝ちの場面が戦をすぐ片付け（battle.js dispose が scene を null に）、下の半秒の待ちの間に片付くと、この数えが投げて記録の全部（勝ち・fps）が消えていた。
    //   片付いた戦は数えずに通し、輪の頭の見張り（over・ended・game.battle）で普通に終わらせる
    b.scene?.traverseVisible(o => {
      if (o.castShadow && (o.isMesh || o.isPoints || o.isLine)) shadowCasters++;
      if (o.isInstancedMesh) { ibAll++; if (o.count > 0 && o.count <= 2) ib12++; } else if (o.isBatchedMesh) bm++;
      if (!o.isSkinnedMesh) return;
      skinned++;
      let moving = checked.get(o.skeleton);
      if (moving === undefined) {
        let hash = 0;
        for (const bone of o.skeleton.bones) {
          const p = bone.position, q = bone.quaternion, s = bone.scale;
          hash = (hash * 31 + p.x + p.y * 3 + p.z * 7 + q.x * 11 + q.y * 13 + q.z * 17 + q.w * 19 + s.x * 23 + s.y * 29 + s.z * 37) % 1000003;
        }
        moving = boneHistory.has(o.skeleton) && boneHistory.get(o.skeleton) !== hash;
        boneHistory.set(o.skeleton, hash); checked.set(o.skeleton, moving);
      }
      if (moving) activeSkinned++;
    });
    const SS = window.__solo;
    return { skinned, activeSkinned, shadowCasters, ib12, ibAll, bm, soloWait: SS?.waitBudget ?? null, soloFull: SS?.full ?? null, soloDrop: SS?.drop ?? null, shadowEnabled: !!game.renderer?.shadowMap.enabled };
  };
  const rendererSamples = [];
  let firstDraw = true;
  const win30 = []; let w30 = [], w30t = performance.now();   // 30 秒ごとの窓（熱で遅くなる様子を見る）
  // 実機の試し（main.js の x_ab）：x_… の印を 6 コマごとに入れたり切ったりして、同じ遊びの中で前後を比べる（各組の初め 2 コマは捨てる）。
  //   描く倍率（pr）は作り直しが重いので 3 秒ごと（初めの 1 秒は捨てる）。6 秒ごとの窓の中央も残す（戦の場面の移りを見る）
  const apx = window.__apx || {}, abKeys = apx.ab ? Object.keys(apx).filter((k) => !['ab', 'sec', 'compare'].includes(k)) : [];
  r.probeFlags = requestedFlags;
  r.tier = TIER.why || 'normal'; r.gpuOnly = window.__gpuOnly ? { droppedMB: Math.round(window.__gpuOnly.droppedMB), readbackMB: Math.round(window.__gpuOnly.readbackMB) } : null;
  // 全試行で同じ開戦後60〜120秒。最重区間を各回で選び直して比べない。
  const comparison = { startSec: 60, endSec: 120, complete: false, on: null, off: null };
  const paired = { on: { frame: [], calls: [], triangles: [], update: [], render: [] }, off: { frame: [], calls: [], triangles: [], update: [], render: [] } };
  const addPair = (on, d) => {
    const dest = paired[on ? 'on' : 'off'];
    dest.frame.push(d); dest.calls.push(cur.calls); dest.triangles.push(cur.tris); dest.update.push(cur.update); dest.render.push(cur.render);
  };
  const abVals = {}; for (const k of abKeys) abVals[k] = requestedFlags[k];
  let abOn = !apx.compare, abN = 0, abT0 = performance.now(), abCur = [], abCurJ = [], abCurL = [], abCurO = [], abPrevEnd = 0; const abA = [], abB = [], abU = [], abV = [], abWin = [];
  const abSet = (on) => { if (on === abOn) return; abOn = on; for (const k of abKeys) apx[k] = on ? abVals[k] : 0; if (abVals.pr) window.dispatchEvent(new Event('resize')); };
  let __hp0 = 0;
  // 12/25 Kaito perf22（数えるだけ・流しの時だけ。絵・戦の進みは同じ）：
  //  (1) gc＝JS の掃除（GC）。any＝どの掃除でも（そのコマに作って捨てた印が片付いた回数）・full＝古い世代まで回る掃除（掃除を二度生き残らせてから
  //      手放した印が片付いた回数。若い世代だけの掃除では片付かない）。n・ms・stall＝掃除に気づいたコマとその前後一コマのうち一番長い間隔の、数・平均・100ms 以上の数
  //      （掃除が引っかかりの元かを見る）。iOS の WebKit は、WebGL の絵を画面へ出すたびに「絵の枠の広さ×8 バイト」を JS の置き場へ足した事にして数えるので、
  //      作り捨てが無くても掃除が回る（mini の iOS のシミュレータの Safari：空の頁で 714×402 を clear するだけで千コマに 100〜190 回。docs/status/perf_1211.md 12/25 夕）。
  //  (2) gpuWait＝描いた後の印（main.js の __gpuOnly.drawn の fenceSync）で JS が止まっていた ms。iOS の WebKit ではこの問い合わせは、描きを受け持つ別プロセスが
  //      そのコマの命令をさばき終えるまで返らない＝「描きの命令を出し終えた時に相手に残っていた仕事」の長さ。stall＝100ms 以上のコマのうち待ちが 50ms 以上だった数
  const gcS = { any: 0, full: 0, tA: 0, tF: 0, turn: 0, keep: [], regA: null, regF: null, hit: 0, pend: 0, pmax: 0, prev: 0, n: 0, ms: 0, stall: 0 };
  try {
    gcS.regA = new FinalizationRegistry(() => { const t = performance.now(); if (t - gcS.tA > 25) { gcS.any++; gcS.turn = 1; gcS.hit = 1; } gcS.tA = t; });
    gcS.regF = new FinalizationRegistry(() => { const t = performance.now(); if (t - gcS.tF > 25) gcS.full++; gcS.tF = t; });
  } catch (e) { gcS.regA = gcS.regF = null; }
  const gwS = { list: [], stall: 0 };
  const pkS = { list: [], by: new Map(), byO: new Map(), nO: 0, n: 0, wait: 0 }; PK.on = 0; PK.set.clear(); PK.names.clear();   // 12/26 perf22：描きの組の数（上の PK）
  try {
    const GO = window.__gpuOnly;
    if (GO && typeof GO.drawn === 'function') {
      if (!GO.__gwWrapped) { const od = GO.drawn; GO.drawn = function () { const a = performance.now(); od.call(GO); GO.__gwAcc += performance.now() - a; }; GO.__gwWrapped = true; }
      GO.__gwAcc = 0;
    }
  } catch (e) { /* 数えられなくても流しは続ける */ }
  const frame = (t) => {
    if (!run) return;
    if (game.paused || document.hidden) { last = t; requestAnimationFrame(frame); return; }
    // 描く上限（fpsCap）で飛ばしたコマは数えない（描いたコマの間隔だけを測る）
    __vs.n++; if (__vs.pt) __vs.iv.push(t - __vs.pt); __vs.pt = t;   // 12/05 owner-2：画面の拍（rAF）ごとの間と、描いたコマまでの拍の数
    if ((game.drawn | 0) === lastDrawn) { requestAnimationFrame(frame); return; }
    if (gcS.regA) { gcS.regA.register({}, 0); if (gcS.turn) { gcS.turn = 0; if (gcS.keep.length >= 2) gcS.keep.shift(); const o = {}; gcS.regF.register(o, 0); gcS.keep.push(o); } }   // 12/25 perf22：掃除の回数の印（上の gcS）
    lastDrawn = game.drawn | 0; __vs.lp.push(performance.now() - t);   // 拍の始まりからここまで＝本編の輪の JS の全部
    __vs.tk.push(__vs.n); __vs.n = 0; __vs.mu.push(__vs.m); __vs.m = 0;
    if (!game.paused && !document.hidden) {
      const d = t - last;
      if (d > 0) {
        { const hp = performance.memory ? performance.memory.usedJSHeapSize : 0; cur['m.drop'] = __hp0 && hp < __hp0 ? (__hp0 - hp) / 1048576 : 0; __hp0 = hp; }
        dts.push(d); frameEnds.push((t - t0) / 1000); if (d > 50) slow++; for (const k of PN) parts[k].push(cur[k]);
        { // 12/25 perf22：掃除に気づいたコマとその前後のうち一番長い間隔・描いた後の待ち（上の gcS・gwS）
          if (gcS.pend) { const m = Math.max(gcS.pmax, d); gcS.n++; gcS.ms += m; if (m >= 100) gcS.stall++; gcS.pend = 0; }
          if (gcS.hit) { gcS.hit = 0; gcS.pend = 1; gcS.pmax = Math.max(gcS.prev, d); }
          gcS.prev = d;
          const GO = window.__gpuOnly, fw = GO && GO.__gwWrapped ? GO.__gwAcc || 0 : -1;
          if (fw >= 0) { GO.__gwAcc = 0; gwS.list.push(fw); if (d >= 100 && fw >= 50) gwS.stall++; }
          if (pkS.wait) { pkS.wait = 0; PK.on = 0; pkS.list.push(PK.set.size); const pkOv = PK.set.size > 96; if (pkOv) pkS.nO++; for (const [k, v] of PK.names) { pkS.by.set(k, (pkS.by.get(k) || 0) + v); if (pkOv) pkS.byO.set(k, (pkS.byO.get(k) || 0) + v); } }
          if (++pkS.n % 15 === 0) { PK.set.clear(); PK.names.clear(); PK.on = 1; pkS.wait = 1; }
        }
        w30.push(d); if (t - w30t > 30000) { win30.push({ n: w30.length, med: pct(w30, 0.5), p95: pct(w30, 0.95), slow: w30.filter((x) => x > 50).length }); w30 = []; w30t = t; }
        if (abKeys.length && (!apx.compare || t - t0 > 60000)) {
          const js = cur.update + cur.render;
          abN++;
          let use;
          // このコマを描いた時の札で数え、次のコマの札は数え終えてから変える。
          if (abVals.pr) { const el = (t - abT0) % 6000; use = el % 3000 > 1000 && abOn === (el < 3000); }
          else use = (abN - 1) % 6 >= 2;
          if (use) { (abOn ? abA : abB).push(d); (abOn ? abU : abV).push(js); }
          if (apx.compare && use && t - t0 > 60000 && t - t0 <= 120000) addPair(abOn, d);
          if (abVals.pr) abSet((t - abT0) % 6000 < 3000);
          else if (abN % 6 === 0) abSet(!abOn);
          // 一コマの JS の全体（rAF の始まりからこの記録まで＝本編の輪の全部）と、前のコマの JS の終わりからこのコマの始まりまでの外（GPU 待ち・DOM の配置・描画器の表示）
          const nowS = performance.now(); abCur.push(d); abCurJ.push(js); abCurL.push(nowS - t); abCurO.push(abPrevEnd ? t - abPrevEnd : 0); abPrevEnd = nowS;
          if (t - abT0 > abWin.length * 6000 + 6000) { abWin.push({ n: abCur.length, med: pct(abCur, 0.5), js: pct(abCurJ, 0.5), loop: pct(abCurL, 0.5), out: pct(abCurO, 0.5) }); abCur = []; abCurJ = []; abCurL = []; abCurO = []; }
        } else if (apx.compare && t - t0 > 60000 && t - t0 <= 120000) addPair(true, d);
      }
    }
    for (const k of PN) cur[k] = 0;
    if (cur.calls) {
      lastCalls = cur.calls; lastTris = cur.tris;
      if (firstDraw) { ri.start = rendererSnapshot(game, lastCalls, lastTris); rendererSamples[0].info = ri.start; firstDraw = false; }
    }
    cur.calls = cur.tris = 0;
    last = t; requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // 触ってから絵が出るまで：画面に触れた印を出し、次の絵が描き終わる（次の rAF の後）までの時間。8秒に一度
  const canvas = document.querySelector('canvas');
  const tapTimer = setInterval(() => {
    if (game.paused || document.hidden || !canvas) return;
    const t0 = performance.now();
    try { canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true })); canvas.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true })); } catch (e) { /* 無ければ飛ばす */ }
    requestAnimationFrame(() => { if (!run) return; const mc = new MessageChannel(); mc.port1.onmessage = () => { if (run) lat.push(performance.now() - t0); mc.port1.close(); mc.port2.close(); }; mc.port2.postMessage(0); });
  }, 8000);
  // 5 秒ごとの数（落ちの切り分け：骨入りの人・絵札・作り直し・束の形・GPU へ送った形）。落ちても直前までが残る
  r.tl = [];
  // 従来の九列は保ち、三十秒ごとの増分を末尾へ付ける。時計は実時間。
  let memoryAt = performance.now(), memoryHeap = performance.memory?.usedJSHeapSize ?? null;
  let memoryCounts = null;
  const memorySample = () => {
    const s = window.__solo || {};
    return { 人作成: HSTAT.makeN, 人再利用: HSTAT.borrowN, 共有形再利用: HSTAT.crowdHit,
      共有形作成: HSTAT.crowdMade, 共通形作成: HSTAT.shapeMade,
      配列破棄: LAZY_STAT.arraysDropped, 配列復元: LAZY_STAT.arraysMade,
      形復元: LAZY_STAT.restored, 仮の形返却: LAZY_STAT.temporaryDisposed,
      束作成: s.batchesMade || 0, 束返却: s.batchesDisposed || 0,
      入れ物作成: s.poolsMade || 0, 入れ物返却: s.poolsDisposed || 0,
      場所再利用: s.reused || 0, 満杯待ち: s.full || 0,
      束配列破棄: s.drop || 0, 束配列復元: s.restore || 0 };
  };
  memoryCounts = memorySample();
  // 落ちる直前の様子を毎秒残す（実機で戦の終わり際に落ちる件の切り分け。次の読み込みで loads[].crumb に入る）
  let crumbN = 0;
  const crumbTimer = setInterval(() => {
    try {
      const us = b.army ? b.army.units : [];
      let al = 0; for (const u of us) if (u.alive) al++;
      localStorage.setItem('risshin-crumb', JSON.stringify([Math.round(b.t * 10) / 10, b.phase || '', al, us.length, b.over ? 1 : 0, b.ended ? 1 : 0, b.rt?.flags?.step ?? null, game.paused ? 1 : 0, Math.round(performance.now() / 1000), (document.getElementById('result') && !document.getElementById('result').hidden) ? 1 : 0, document.querySelectorAll('canvas').length, (() => { try { const q = audioStats(); return [q.live, q.peak, q.sourceLive, q.sourcePeak, q.dropped]; } catch (e) { return null; } })(), voiceStats()]));
      // 12/03 落ちる前の流れ（五秒ごと・百八十まで）も落ちを越えて残す（関ヶ原の落ちの前に何が増えたかを、実機の時刻と合わせて数える。次の読み込みで loads[].crumbs）
      if ((crumbN = (crumbN + 1) % 5) === 0) {
        const M = window.__memGuard?.last, A = (() => { try { return audioStats(); } catch (e) { return null; } })();
        let fx = 0; try { for (const c of b.scene.children) if (c.visible && (c.isPoints || c.isSprite || /smoke|flash|effect|fire|spark|火/i.test(c.name || ''))) fx++; } catch (e) { /* 数えられなくてもよい */ }
        let hum = 0; for (const u of us) if (u.human && u.human.root.visible) hum++;
        const ri = game.renderer && game.renderer.info;
        const row = [Date.now(), Math.round(b.t), b.rt?.flags?.step ?? b.flags?.step ?? null, al, us.length, hum, M ? M.cpu : null, M ? M.gpu : null, M ? M.glTex : null, M ? M.glBuf : null, M ? M.geoN : null, M ? M.obj : null,
          ri ? ri.memory.geometries : null, ri ? ri.memory.textures : null, ri ? ri.programs?.length : null, ri ? ri.render.triangles : null, A ? A.live : null, A ? A.sourceLive : null, fx, document.getElementsByTagName('*').length, M ? M.p : null];
        let ring = []; try { ring = JSON.parse(localStorage.getItem('risshin-crumbs') || '[]'); } catch (e) { ring = []; }
        ring.push(row); if (ring.length > 180) ring.splice(0, ring.length - 180);
        localStorage.setItem('risshin-crumbs', JSON.stringify(ring));
      }
    } catch (e) { /* 残せなくてもよい */ }
  }, 1000);
  const tlTimer = setInterval(() => {
    try {
      const us = b.army ? b.army.units : [], d = window.__crowdDbg ? window.__crowdDbg() : null, ri = game.renderer && game.renderer.info;
      let hum = 0, vis = 0, ef = 0; for (const u of us) { if (u.human) { hum++; if (u.human.root.visible) vis++; } if (u.efuda) ef++; }
      // 討たれて倒れ終えたのに、骨の人が立ったまま見えている兵（iPhone Safari で見えた「直立の亡骸」の切り分け。10/28）
      let upright = 0, deadDone = 0;
      for (const u of us) {
        if (u.alive || !u.death || u.mounted || u.death.t < DEATH_END || u.death.throe > u.death.th || u.death.aid || u.sinkT) continue;
        deadDone++;
        const h = u.human, head = h && h.root.visible && h.bones && h.bones.Head;
        if (head) { head.getWorldPosition(_upV); if (_upV.y - u.pos.y > 1.05) upright++; }
      }
      r.upright = Math.max(r.upright || 0, upright); r.deadDone = Math.max(r.deadDone || 0, deadDone);
      if (upright) (r.uprightAt ||= []).length < 20 && r.uprightAt.push([Math.round(b.t), upright]);
      // 戦の時が進まない時の切り分け（11/1 iPad の天王寺・鳥取）：待ちの札・止め・町・見渡し・写真・隠れ・開戦の釦の様子
      // 12/14 測りだけの札（実機の WebContent の内訳）：x_texfree＝送り終えた圧縮の絵の中身を JS から外す・x_geofree＝送り終えた形の並び（位置と番号の外）を外す。
      //   戦の 20 秒目に一度だけ。遊びの作りには入れない（札の無い時は何もしない）
      if (b.t > 20 && !r.freed && (window.__apx?.texfree || window.__apx?.geofree)) {
        r.freed = { tex: 0, geo: 0 }; const R = game.renderer, seenT = new Set(), seenG = new Set();
        try { b.scene.traverse((o) => {
          if (window.__apx.geofree && o.geometry && !seenG.has(o.geometry)) { const g = o.geometry; seenG.add(g); for (const k in g.attributes) { const a = g.attributes[k]; if (k === 'position' || !a || !a.array || a.isInterleavedBufferAttribute || a.usage !== 35044 || !R.properties) continue; r.freed.geo += a.array.byteLength; a.onUploadCallback = function () {}; a.array = new a.array.constructor(0); } }
          if (window.__apx.texfree) for (const m of [].concat(o.material || [])) if (m) for (const k in m) { const t = m[k]; if (!t || !t.isCompressedTexture || seenT.has(t) || !t.mipmaps) continue; seenT.add(t); if (!R.properties.get(t).__webglTexture) continue; for (const mm of t.mipmaps) if (mm && mm.data) { r.freed.tex += mm.data.byteLength; mm.data = null; } }
        }); } catch (e) { r.freed.err = String(e).slice(0, 80); }
        r.freed.tex = Math.round(r.freed.tex / 1048576); r.freed.geo = Math.round(r.freed.geo / 1048576);
      }
      // 12/14 実機の稲生（初陣は story(0) から入る）：開戦の札の釦が、上の 18 秒の待ちを過ぎてから押せるようになり、誰も押さず戦の時が 0 のまま
      //   150〜1200秒が過ぎていた（12/13 clear32 の稲生 戦の秒 0・5fps）。戦の時が止まっている間は、押せる釦をここでも押す
      if (b.t < 1 && game.hud.introWaiting) { const g2 = document.getElementById('intro-go'); if (g2 && !g2.disabled && g2.getClientRects().length) { game.paused = false; g2.click(); r.lateGo = (r.lateGo | 0) + 1; } }
      if ((r.waitWhy ||= []).length < 14) { const go = document.getElementById('intro-go'), it = document.getElementById('intro');
        r.waitWhy.push([Math.round(b.t * 10) / 10, +!!game.hud.introWaiting, +!!game.paused, +!!game.townShop, +!!game.deployment, +!!game.photo, +document.hidden, +!!game.pendingIntro, +!!game.gungiOn, it ? +it.hidden : -1, go ? `${+go.disabled}/${go.getClientRects().length}` : '-', game.battle === b ? 1 : 0, +!!b.over, game.drawn | 0].join(' ')); }
      r.tl.push([Math.round(b.t), hum, vis, ef, HSTAT.makeN, d ? d.geos.size : -1, d ? d.shapes.size : -1, ri ? ri.memory.geometries : -1, ri ? ri.memory.textures : -1]);
      const now = performance.now();
      if (now - memoryAt >= 30000) {
        const counts = memorySample(), diff = {}, heap = performance.memory?.usedJSHeapSize ?? null;
        for (const key in counts) diff[key] = counts[key] - memoryCounts[key];
        r.tl[r.tl.length - 1].push({ 実秒: (now - t0) / 1000, 間隔秒: (now - memoryAt) / 1000,
          三角: (b.t > 100 && b.scene) ? trisBreak(b.scene, b.camera) : null, 声: voiceStats(), 音: (() => { try { const q = audioStats(); return [q.live, q.peak, q.sourceLive, q.sourcePeak, q.dropped]; } catch (e) { return null; } })(), 使用量: heap, 毎秒増加量: heap !== null && memoryHeap !== null ? (heap - memoryHeap) / ((now - memoryAt) / 1000) : null,
          増分: diff, 形: (() => { try { return geoKinds(); } catch (e) { return null; } })(),
          // 12/01 K564：全戦共通の記憶の見張り（mem_guard.js）の今の値・段・返した量。実機の落ちる前に何が伸びたかを読む
          見張り: (() => { const M = window.__memGuard; return M ? { last: M.last, lv: M.level, peak: +M.peak.toFixed(2), acts: M.acts, 絵: M.texTop } : null; })() });
        memoryCounts = counts; memoryHeap = heap; memoryAt = now;
      }
      if (r.tl.length > 200) r.tl.shift();
      progress();
    } catch (e) { /* 数えられなくてもよい */ }
  }, 5000);
  const sampleRenderer = () => {
    const sample = { ms: performance.now() - t0, info: rendererSnapshot(game, cur.calls || lastCalls, cur.calls ? cur.tris : lastTris) };
    rendererSamples.push(sample);
    r.sceneSamples.push({ sec: sample.ms / 1000, ...sceneSnapshot(), thermal: power.latest?.thermal ?? null,
      heatLevel: window.__heat?.().level ?? null, ...sample.info?.memory, calls: sample.info?.render?.calls ?? null });
    // 12/17 MacBook Kaito（1.13 の関所）：実機の稲葉山・雑賀で描く回数が三秒ごとに跳ねた（雑賀 90→1500）。Mac では出ないので、
    //   跳ねたコマ（前の中央の倍かつ 250 超）の次の一コマだけ描く物を親の名・材質・種類で数え、上位を callSpikes に残す（一戦に十二まで）
    try {
      const c = sample.info?.render?.calls || 0, cs = r.sceneSamples, base = cs.length > 20 ? cs.slice(-40).map((e) => e.calls || 0).sort((x, y) => x - y)[10] : 0;
      // 跳ねの無い時も、戦の 60・150・250・400 秒で一度ずつ同じ数え（ふだんの描く物の中身・Mac と比べる）
      const sec = sample.ms / 1000, due = [60, 150, 250, 400].find((x) => sec >= x && !(r._callAt ||= {})[x]);
      const spike = base && c > 250 && c > base * 2 && (r.callSpikes ||= []).length < 12;
      if (due) r._callAt[due] = 1;
      if ((spike || due) && !window.__apSpikeHook && game.renderer) {
        const R = game.renderer, orig = R.renderBufferDirect, by = new Map();
        const nm = (o) => { const ch = []; for (let q = o, i = 0; q && !q.isScene && i < 4; q = q.parent, i++) ch.push(q.name || (q.userData?.unit ? 'unit' : q.type)); return ch.reverse().join('>') + ' ' + (o.material?.name || o.material?.type || '') + (o.isSkinnedMesh ? ' SK' : o.isInstancedMesh ? ' IM' + o.count : o.isBatchedMesh ? ' BM' : ''); };
        window.__apSpikeHook = 1;
        R.renderBufferDirect = function (cam, sc, geo, mat, obj) { const k = (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial ? 'SH ' : '') + nm(obj); by.set(k, (by.get(k) || 0) + 1); return orig.apply(this, arguments); };
        requestAnimationFrame(() => requestAnimationFrame(() => {
          R.renderBufferDirect = orig; window.__apSpikeHook = 0;
          const P = b.player?.u?.pos, cam = b.camera;
          (r.callSpikes ||= []).push({ sec: +(sample.ms / 1000).toFixed(1), kind: spike ? 'spike' : 'at' + due, calls: c, base, me: P ? [Math.round(P.x), Math.round(P.z)] : null,
            cam: cam ? [Math.round(cam.position.x), Math.round(cam.position.y), Math.round(cam.position.z), +(b.player?.yaw ?? 0).toFixed(2)] : null,
            top: [...by].sort((x, y) => y[1] - x[1]).slice(0, 15).map(([k, v]) => v + ' ' + k) });
        }));
      }
    } catch (e) { window.__apSpikeHook = 0; }
    // 短く終わった戦も、実際に遊んだ時間の中央に最も近い記録を選ぶ。
    const half = sample.ms / 2;
    let middle = rendererSamples[0];
    for (const s of rendererSamples) if (Math.abs(s.ms - half) < Math.abs(middle.ms - half)) middle = s;
    ri.middle = middle.info;
    return sample.info;
  };
  rendererSamples.push({ ms: 0, info: ri.start });
  nextPost = t0 + 10000;
  let lastHp = b.player?.u?.hp ?? 0;   // 12/24：戦が片付いた後（b.player が null）に使う、最後に見た本人の体力
  const hpNow = () => (b.player?.u ? b.player.u.hp : lastHp);
  try {
    while (!b.over && !b.ended && game.battle === b && performance.now() - t0 < (+window.__autoplaySec || MAX_SEC) * 1000) {
      if (b.player?.u) lastHp = b.player.u.hp;
      if (game.paused) game.paused = false;
      // K630 11/30：倒れた後の札（コンティニュー／結果を見る）は ?bot の無い実機の自動遊びでは閉じず、上限の1200秒まで札の前で止まっていた
      //   （clear32 の森部・長島・野田福島・桶狭間）。倒れた時刻と訳を残し、「結果を見る」を押して次の戦へ進める
      const retryRes = document.querySelector('dialog.battle-retry [data-result]');
      if (retryRes) {
        r.downAt ??= Math.round((b._downT ?? b.t) - bt0); r.downBy ??= String(b.downReason || '').slice(0, 60);
        retryRes.click();
      }
      // 12/01 桶狭間の実機（267秒「敵の足軽に横から突かれた」）：討たれる直前の本人の周り20mを半秒ごとに覚え、倒れたら最後の生きていた時の物を残す
      //   （敵の数・前／横／後ろの数・刃を向けている数・味方の数・一番近い味方の距離）。理不尽（味方が離れている・横と後ろから囲まれる）を記録で見る
      { const P = b.player?.u;
        if (P && P.hp > 0 && P.alive !== false) {
          const fx = Math.sin(P.heading || 0), fz = Math.cos(P.heading || 0), s = { t: Math.round(b.t - bt0), hp: Math.round(P.hp), foe: 0, front: 0, side: 0, back: 0, onMe: 0, ally: 0, allyNear: null };
          for (const u of b.army?.units || []) {
            if (u === P || !u.alive || u.gone || !u.pos) continue;
            const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz);
            if (u.team === P.team) { if (d < 20) s.ally++; if (s.allyNear == null || d < s.allyNear) s.allyNear = Math.round(d * 10) / 10; continue; }
            if (d >= 20) continue;
            s.foe++; if (u.target === P) s.onMe++;
            const c = (dx * fx + dz * fz) / (d || 1);
            if (c > 0.5) s.front++; else if (c < -0.5) s.back++; else s.side++;
          }
          r.lastAround = s;
          // 12/01 実機の佐和山（刻限負け・最後の七百秒 人の数が一つも動かない）：止まった場所が記録に無かった。十五秒ごとに本人の居場所と段を残す（百二十まで）
          if (!(r._pathT > s.t - 15)) { r._pathT = s.t; (r.path ||= []).push([s.t, Math.round(P.pos.x), Math.round(P.pos.z), Math.round(P.hp), b.flags?.dp?.i ?? b.phase ?? '']); if (r.path.length > 120) r.path.shift(); }
        } else if (r.lastAround && !r.downAround) r.downAround = r.lastAround;
      }
      await wait(500);
      samplePower();
      { const t = Math.round((performance.now() - t0) / 1000); if (!(t - (r._mem?.at(-1)?.at ?? -10) < 10)) (r._mem ||= []).push({ ...chMem(game), at: t }); }   // K1820：十秒に一度の記憶（uchiwake の 記憶）
      ri.end = sampleRenderer();
      if (rendererSamples.length === 2 || performance.now() >= nextPost) { progress(); nextPost = performance.now() + 10000; }
    }
    run = false; clearInterval(tapTimer); clearInterval(tlTimer); clearInterval(crumbTimer);
    r.stopBy = b.over ? 'over' : b.ended ? 'ended' : game.battle !== b ? 'swap' : 'cap';   // 12/10：戦を閉じた訳（cap＝上限の秒で打ち切り。固まりではない）
    if (!(hpNow() > 0) && r.lastAround) r.downAround ??= r.lastAround;
    const sec = (performance.now() - t0) / 1000;
    if (apx.compare) {
      comparison.complete = sec >= 120;
      for (const key of ['on', 'off']) {
        const p = paired[key];
        comparison[key] = { n: p.frame.length, frameMs: p.frame.length ? { median: pct(p.frame, 0.5), p95: pct(p.frame, 0.95), p99: pct(p.frame, 0.99) } : null,
          calls: pct(p.calls, 0.5), triangles: pct(p.triangles, 0.5), updateMs: pct(p.update, 0.5), renderMs: pct(p.render, 0.5) };
      }
      r.comparison = comparison;
    }
    dts = dts.arr(); frameEnds = frameEnds.arr(); for (const k of PN) parts[k] = parts[k].arr(); for (const k of ['iv', 'tk', 'mu', 'lp']) __vs[k] = __vs[k].arr();
    Object.assign(r, frameSummary(dts, frameEnds, sec));
    r.thermal = thermalSummary(r.power, sec);
    Object.assign(r, {
      ok: true, error: '', realSec: +sec.toFixed(1), battleSec: +(b.t - bt0).toFixed(1), ended: !!(b.ended || b.over), frames: dts.length,
      // 11/29 K630③：実機の流しをクリアまで（x_sec1200）遊ぶ時に、勝ったか・倒れたか・落とした訳を残す
      won: b.tracker?.main === true && !(b.result && b.result.down), down: !!(b.result && b.result.down) || !(hpNow() > 0),
      why: String(b.result?.failureReason || b.result?.outcomeReason || r.downBy || '').slice(0, 80),
      slowFrames: slow,
      fps: +(dts.length / Math.max(1, sec)).toFixed(1), tapMs: { n: lat.length, median: pct(lat, 0.5), max: pct(lat, 1) },
      // コマ間隔ではなく更新と描画命令の実働。各コマを足してから分位点を取る。
      workMs: (() => {
        const a = parts.update.map((ms, i) => ms + parts.render[i]).sort((x, y) => x - y);
        const at = (p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
        return { metric: 'js-render-v1', n: a.length, median: at(0.5), p95: at(0.95), p99: at(0.99), over30: a.length ? +(a.filter((x) => x > 30).length / a.length).toFixed(3) : null };
      })(),
      prof: profSum(dts, parts),
      uchiwake: uchiwake(dts, parts, r._mem),
      gc: gcS.regA ? { any: gcS.any, full: gcS.full, n: gcS.n, ms: gcS.n ? Math.round(gcS.ms / gcS.n) : 0, stall: gcS.stall } : null,   // 12/25 perf22：掃除（GC）の回数・うち古い世代まで・気づいたコマの前後で一番長い間隔の平均 ms と 100ms 以上の数
      gpuWait: gwS.list.length ? { n: gwS.list.length, mean: +(gwS.list.reduce((x, y) => x + y, 0) / gwS.list.length).toFixed(2), p95: pct(gwS.list, 0.95), max: pct(gwS.list, 1), stall: gwS.stall } : null,   // 12/25 perf22：描いた後の印（fenceSync）で JS が止まった ms
      pipe: pkS.list.length ? { n: pkS.list.length, med: pct(pkS.list, 0.5), p95: pct(pkS.list, 0.95), max: pct(pkS.list, 1), over96: +(pkS.list.filter((x) => x > 96).length / pkS.list.length).toFixed(3), hist: (() => { const h = {}; for (const x of pkS.list) { const k = Math.floor(x / 8) * 8; h[k] = (h[k] || 0) + 1; } return h; })(), top: [...pkS.by].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, v]) => [k, +(v / pkS.list.length).toFixed(1)]), overTop: pkS.nO ? [...pkS.byO].map(([k, v]) => [k, +(v / pkS.nO - (pkS.by.get(k) || 0) / pkS.list.length).toFixed(1)]).filter((x) => x[1] >= 0.3).sort((x, y) => y[1] - x[1]).slice(0, 20) : [] } : null,   // 12/26 perf22：一コマの描きの組の数（上の PK。96 を超えると iOS で毎コマ組を作り直す）
      humSub: HSTAT.subF ? Object.fromEntries(Object.entries(HSTAT.sub || {}).map(([k, v]) => [k, +(v / HSTAT.subF).toFixed(2)])) : null,
      // 12/25 fps-c：主の糸を長く止めた描きの命令（compile_defer.js の控え。slow＝[戦の秒, ms, 本／影, 物, 材質, 増えた描き方, 増えた絵, 増えた形] を長い順に 24 まで）と、
      //   裏で組む呼びが主の糸を止めた長さ（asyncMs・asyncMax）。実機の大きい止まりが「その場の組み・絵や形の送り・裏の組み」のどれかを、この記録だけで見分ける
      defer: (() => { const D = window.__deferStat; return D && D.slow ? { slowN: D.slowN, slowMs: Math.round(D.slowMs), slow: D.slow, asyncN: D.asyncN, asyncMs: Math.round(D.asyncMs), asyncMax: D.asyncMax, skip: D.skip, stand: D.stand, standWait: D.standWait } : null; })(),
      vsync: { ivMed: pct(__vs.iv, 0.5), ticksMed: pct(__vs.tk, 0.5), ticks95: pct(__vs.tk, 0.95), domMutMed: pct(__vs.mu, 0.5), domMut95: pct(__vs.mu, 0.95), loopMed: pct(__vs.lp, 0.5), loop95: pct(__vs.lp, 0.95) },
      ab: abKeys.length ? { keys: abKeys, on: { n: abA.length, median: pct(abA, 0.5), p95: pct(abA, 0.95), p99: pct(abA, 0.99), js: pct(abU, 0.5), js95: pct(abU, 0.95) }, off: { n: abB.length, median: pct(abB, 0.5), p95: pct(abB, 0.95), p99: pct(abB, 0.99), js: pct(abV, 0.5), js95: pct(abV, 0.95) }, win: abWin } : undefined,
      // 12/13 F18：実働が中央に近い 30 コマの部ごとの平均（ふだんのコマの内訳）と、終わりの兵・場面の物の数
      midWork: (() => { const w = parts.update.map((ms, i) => [ms + (parts.render[i] || 0), i]).sort((x, y) => x[0] - y[0]); if (!w.length) return null; const m = w.length >> 1, pick = w.slice(Math.max(0, m - 15), m + 15).map((x) => x[1]); const o = { n: pick.length, work: Math.round(pick.reduce((a, i) => a + parts.update[i] + parts.render[i], 0) / pick.length * 10) / 10 }; for (const k of PN) { const v = pick.reduce((a, i) => a + (parts[k][i] || 0), 0) / pick.length; if (v >= 0.5) o[k] = Math.round(v * 10) / 10; } const A = b.army; let objs = 0, meshes = 0; b.scene?.traverse((x) => { objs++; if (x.isMesh) meshes++; }); o.units = A?.units?.length; o.alive = A?.units?.filter((u) => u.alive).length; o.objs = objs; o.meshes = meshes; o.gcFrames = parts['m.drop'].filter((x) => x > 5).length;
        // K1834 の切り分け（12/29）：関ヶ原は一つの戦の中で描く回数が場面ごとに 43〜47 回と 71〜74 回を行き来し、上の 30 コマがどちらに寄ったかで帳の数が変わっていた。
        //   測った全部のコマの描く回数と三角の幅（一番少ない・一割目・真ん中・九割目・一番多い）も並べて出す（帳の比べに使う数は前のまま。終わりに一度だけ数える）
        { const q = (k) => { const v = (parts[k] || []).filter((x) => x > 0).sort((x, y) => x - y), at = (f) => Math.round(v[Math.min(v.length - 1, Math.floor(v.length * f))]); return v.length ? [at(0), at(0.1), at(0.5), at(0.9), at(1)] : null; }; o.callsAll = q('n.calls'); o.trisAll = q('n.tris'); }
        return o; })(),
      // 12/13 F18：実働（更新＋描画命令）の重い上位6つと、そのコマの部ごとの ms（2ms 以上）
      topWork: parts.update.map((ms, i) => [ms + (parts.render[i] || 0), i]).sort((x, y) => y[0] - x[0]).slice(0, 6).map(([w, i]) => { const o = { ms: Math.round(w), at: Math.round((frameEnds[i] || 0) * 10) / 10 }; for (const k in parts) { const v = parts[k][i] || 0; if (v >= 2) o[k] = Math.round(v * 10) / 10; } return o; }),
      // 重いコマ上位6つの内訳（update・render・人・軍。外＝その他：絵の組み立て・掃除・他の輪）
      top: dts.map((d, i) => [d, i]).sort((x, y) => y[0] - x[0]).slice(0, 6).map(([d, i]) => { const g = (k) => Math.round(parts[k][i] || 0); return { ms: Math.round(d), at: Math.round((frameEnds[i] || 0) * 10) / 10, up: g('update'), rd: g('render'), hum: g('humans'), army: g('army'), hud: g('hud'), out: Math.round(d - (parts.update[i] || 0) - (parts.render[i] || 0)) }; }),
      hp: Math.round(hpNow()), resScale: game.perf ? game.perf().res : null, quality: S.quality, calls: lastCalls, tris: lastTris,
      win30, fpsCap: S.fpsCap, capX: window.__apx ? window.__apx.cap : undefined, endAt: new Date().toISOString(),
    });
  } finally {
    run = false; clearInterval(tapTimer); clearInterval(tlTimer); clearInterval(crumbTimer);
    power.sink = null;
    document.removeEventListener('visibilitychange', visibility);
    ri.end = sampleRenderer();
    abSet(true);
    b.update = orig; prof.dispose(); try { __mo?.disconnect(); } catch (e) { /* 無ければよい */ }
    disposeProbe();
    // 12/31 K1231LV：iOS のアプリは、遊ぶ人の結果の道（main.js endBattle）と同じく、重い戦を JS で片付けず頁ごと作り直して出る。記録は先に書く
    if (game.battle === b && window.__iosRecreate && game.k1231Leave) { progress(); if (game.k1231Leave('apLeft')) return; }
    if (game.battle === b) game.stopBattle && game.stopBattle();
    // 片付けでは描き直さず、その直後の生の情報を残す（描画欄は最後に描いた段の値）。
    ri.afterCleanup = rendererSnapshot(game);
    r.cleanupMemory = ri.afterCleanup ? { ...ri.afterCleanup.memory, programs: ri.afterCleanup.programs, heapBytes: performance.memory?.usedJSHeapSize ?? null } : null;
    progress();
  }
}

// 判定には丸める前の値を使う。並べ替えは集計時だけで、コマの輪には足さない。
function frameSummary(dts, ends, sec) {
  const stats = (values, duration) => {
    const sorted = [...values].sort((a, b) => a - b);
    const quantile = (p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : null;
    let sumMs = 0, excessMs = 0, stalls = 0, longestMs = 0;
    for (const ms of values) {
      sumMs += ms; excessMs += Math.max(0, ms - 16.7);
      if (ms >= 100) { stalls++; longestMs = Math.max(longestMs, ms); }
    }
    return { n: values.length, median: quantile(0.5), p95: quantile(0.95), p99: quantile(0.99), max: quantile(1), sumMs,
      hitch: duration > 0 ? excessMs / duration : null, stalls: { count: stalls, longestMs } };
  };
  // 窓はコマの終了時刻で (開始, 終了]。コマごとにずらし、合計時間で選ぶ。
  // 初めと終わりの窓も含め、同じ合計なら先に現れた区間を残す。
  const width = Math.min(60, sec);
  let left = 0, sum = 0, bestSum = -1, bestLeft = 0, bestRight = 0, bestEnd = width;
  for (let right = 0; right < dts.length; right++) {
    const end = Math.max(width, ends[right]);
    sum += dts[right];
    while (left <= right && ends[left] <= end - width) sum -= dts[left++];
    if (sum > bestSum) { bestSum = sum; bestLeft = left; bestRight = right + 1; bestEnd = end; }
  }
  const measuredSec = dts.reduce((sum, ms) => sum + ms, 0) / 1000;
  const all = stats(dts, measuredSec);
  return {
    frameMs: { median: all.median, p95: all.p95, p99: all.p99, max: all.max, over30: dts.length ? +(dts.filter((x) => x > 30).length / dts.length).toFixed(3) : null, over50: dts.length ? +(dts.filter((x) => x > 50).length / dts.length).toFixed(4) : null, over100: dts.length ? +(dts.filter((x) => x > 100).length / dts.length).toFixed(4) : null },
    measuredSec, hitch: all.hitch, stalls: all.stalls,
    worst60: { startSec: Math.max(0, bestEnd - width), sec: width, complete: sec >= 60,
      ...stats(dts.slice(bestLeft, bestRight), width) },
  };
}

function thermalSummary(power, sec) {
  let seriousEntries = 0, seriousStart = null, maxSeriousSec = 0, critical = false, previous = null;
  const recovery = [];
  let knownSec = 0, pending = null;
  for (let i = 0; i < power.length; i++) {
    const p = power[i], at = Math.min(sec, Math.max(0, p.sec));
    const end = Math.min(sec, power[i + 1]?.sec ?? sec);
    if (p.thermal !== null) knownSec += Math.max(0, end - at);
    // 「かなり熱い」以上の連続を測る。「とても熱い」に上がっても途切れ扱いにしない。
    if (p.thermal >= 2 && seriousStart === null) { seriousEntries++; seriousStart = at; }
    if ((p.thermal === null || p.thermal < 2) && seriousStart !== null) {
      maxSeriousSec = Math.max(maxSeriousSec, at - seriousStart); seriousStart = null;
    }
    if (p.thermal === 3) critical = true;
    // 段階をさらに下げても、最初に描き込みを下げた時からの回復時間を測る。
    if (previous && p.level !== null && previous.level !== null && p.level > previous.level && pending === null) {
      pending = { startSec: at, seconds: null }; recovery.push(pending);
    }
    if (pending && p.thermal !== null && p.thermal <= 1) { pending.seconds = at - pending.startSec; pending = null; }
    previous = p;
  }
  if (seriousStart !== null) maxSeriousSec = Math.max(maxSeriousSec, sec - seriousStart);
  return { seriousEntries, maxSeriousSec, seriousOngoing: seriousStart !== null, critical,
    knownSec, complete: power.length > 0 && power.every(p => p.thermal !== null),
    loweredBeforeStart: (power[0]?.level ?? 0) > 0, recovery };
}

function assessRun(res) {
  // 戦の間の読み込み直しも越えて、片付け直後の同じ資源数を三戦分比べる。
  // 使用量の API がある端末では、描画資源に加えて実際のヒープのバイト数も比べる。
  const cleaned = res.battles.filter(b => b.cleanupMemory);
  const recent = cleaned.slice(-3).map(b => b.cleanupMemory);
  const keys = ['geometries', 'textures', 'programs'];
  const bytesMeasured = recent.length === 3 && recent.every(m => Number.isFinite(m.heapBytes));
  if (bytesMeasured) keys.push('heapBytes');
  const growing = recent.length === 3 ? keys.filter(k => recent[0][k] < recent[1][k] && recent[1][k] < recent[2][k]) : [];
  for (const r of res.battles) {
    const failures = [], w = r.worst60, th = r.thermal;
    r.memoryTrend = { samples: cleaned.length, checked: keys, growing, bytesMeasured,
      status: growing.length ? '増加' : recent.length < 3 ? '未計測' : bytesMeasured ? '安定' : '資源安定・使用量未計測' };
    if (!r.ok || r.error || r.errors?.length) failures.push('実行失敗');
    if (r.quality !== 'high') failures.push('画質');
    if (!r.frames || !w || !w.complete) failures.push('重区間未計測');
    if (w?.p95 > 33.3) failures.push('重区間九五％');
    if (w?.p99 > 50) failures.push('重区間九九％');
    if (r.stalls?.count > 0) failures.push('百ミリ秒停止');
    if (r.hitch == null || w?.hitch == null) failures.push('引っ掛かり未計測');
    else if (r.hitch > 25 || w.hitch > 25) failures.push('引っ掛かり再調整');
    else if (r.hitch > 15 || w.hitch > 15) failures.push('引っ掛かり');
    if (r.frameMs?.p95 == null) failures.push('全体未計測');
    else if (r.frameMs.p95 > 33.3) failures.push('全体九五％');
    if (!th?.complete) failures.push('熱未計測');
    if (th?.maxSeriousSec > 90) failures.push('高熱継続');
    if (th?.critical) failures.push('最高熱');
    if (!r.cleanupMemory || !bytesMeasured) failures.push('メモリ未計測');
    if (growing.length) failures.push('メモリ増加');
    r.failures = failures;
    r.verdict = failures.length ? failures.join('・') : '合格';
  }
}

// K1820（12/29）：一コマを重ならない区に分けた表（ms・平均）。全部を足すと 間隔 になる。流し方と読み方は docs/specs/k1820_1229.md。
//   ふだん＝全部のコマ、重い＝間隔の長い方から 5% のコマ。GPU の分は JS から見えず「外」に入る（描く／影の旗の x_ab の差で推す）
function uchiwake(dts, parts, mem) {
  const n = Math.min(dts.length, parts.update.length); if (!n) return null;
  const tail = [...dts].sort((a, b) => a - b)[Math.min(dts.length - 1, Math.floor(dts.length * 0.95))];
  const row = (ok) => {
    const s = {}; let m = 0, iv = 0;
    const v = (k) => s[k] / m;
    for (const k of ['update', 'army', 'ai', 'hud', 'humans', 'render', 'shadow', 'a.think', 'a.act', 'a.animate']) s[k] = 0;
    for (let i = 0; i < n; i++) { if (!ok(dts[i])) continue; m++; iv += dts[i]; for (const k in s) s[k] += parts[k][i] || 0; }
    if (!m) return null;
    const think = v('a.think') + v('a.act'), o = { 描く: v('render') - v('shadow'), 影: v('shadow'), 兵の考え: v('ai') + think, 骨: v('humans') + v('a.animate'), 画面の字: v('hud'),
      兵の他: v('army') - think - v('a.animate'), 更新の他: v('update') - v('army') - v('ai') - v('humans') - v('hud'), 外: iv / m - v('update') - v('render') };
    for (const k in o) o[k] = +o[k].toFixed(2);
    return { コマ: m, 間隔: +(iv / m).toFixed(2), ...o };
  };
  const M = mem || [], hi = M.reduce((a, b) => (chScore(b) > chScore(a) ? b : a), M[0]);
  return { ふだん: row(() => true), 重い: row((d) => d >= tail), 記憶: M.length ? { 始め: M[0], 山: hi, 終わり: M[M.length - 1] } : null };
}

// 部ごとの中央・95%・平均と、50ms超および全体の95%以上のコマの内訳。
// 部ごとの95%は別々のコマなので足せない。全体で選んだ同じ重いコマの平均も残す。
function profSum(dts, parts) {
  const out = {}, avg = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : 0;
  const sorted = [...dts].sort((x, y) => x - y);
  const tailAt = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : Infinity;
  for (const k of PN) {
    const a = parts[k], n = Math.min(a.length, dts.length);
    const slowA = [], tailA = [];
    for (let i = 0; i < n; i++) { if (dts[i] > 50) slowA.push(a[i]); if (dts[i] >= tailAt) tailA.push(a[i]); }
    out[k] = { med: pct(a, 0.5), p95: pct(a, 0.95), avg: avg(a), slowAvg: avg(slowA), tailAvg: avg(tailA) };
  }
  return out;
}

// ---- 12/27 立身（docs/specs/device_gap_1227.md 三の (a)(b)(f)）：お客さんの道の通し「題から続けて遊ぶ」 ----
// 起こし方：iOS アプリの起動の引数 -autoplay x_chain4（今の包みのまま入る。x_chainsec120 で一戦の上限・0＝上限なし）か、
//   アプリに -chainplay を足した時の window.__chainplay、ブラウザは ?chainplay=4（試しの道具の許す所だけ）。今の -autoplay の戦の名の並びの動きは変えない。
// 何をするか：-autoplay のように戦へ直に入らず、題の画面から人と同じに釦を押して 始める（続きがあれば つづきから）→出陣→この戦を選ぶ→戦いを始める→
//   支度（頁の読み直しも本物のまま）→出陣する→戦（中身は自動の遊び手 brain）→結果の札→次の戦、をアプリを殺さずに何戦も続ける。
//   各戦の途中で一度ずつ、裏へ回して戻す（visibilitychange と iOS の __iosActive と同じ所を通す）・描く力を失わせて戻す（WEBGL_lose_context）。
// 書く物：autoplay.json と同じ口（post）に { kind:'chain', battles:[{ id, goToRunSec, reloads, shitaku, memStart, memEnd, memPeak, … }], loads:[…] }。
//   頁を読み直しても続くよう localStorage に置く。遊ぶ人の道では読まない（この型の時だけ import される）ので遊び手の重さは 0。
const CH_KEY = 'risshin-chain-run';
const CH_FWD = [/出陣|戦いを始める|この戦を選ぶ|再開/, /次|進む|続け|閉じ|わかった|受け取|飛ば|^OK$|はじめる/, /ホームへ戻る|ホームへ|本陣へ/];
const CH_AVOID = /もう一度|やり直|題へ|タイトル|買|購入|問屋|登用|ガチャ|オンライン|友達|手ほどき|設定|消す|削除|書き出|読み込む|記録|図鑑|刀にする|甲冑|鎧|一覧|^←$|退く|退却|やめ|中断|まで あと|知らせ|レビュー|評価/;
function chMem(game) {
  const M = window.__memGuard?.last, pm = performance.memory, ri = game.renderer?.info;
  return { at: Math.round(performance.now() / 1000), heapMB: pm ? Math.round(pm.usedJSHeapSize / 1048576) : null,
    guard: M ? { cpu: M.cpu, gpu: M.gpu, heap: M.heap ?? null, obj: M.obj, geoN: M.geoN } : null,
    geo: ri?.memory?.geometries ?? null, tex: ri?.memory?.textures ?? null, prog: ri?.programs?.length ?? null };
}
const chScore = (m) => m ? (m.heapMB ?? 0) + (m.guard ? (m.guard.cpu || 0) + (m.guard.gpu || 0) : 0) : 0;
// 人の指が届く釦だけ（見えていて、真ん中を叩いた時に一番上にある物。後ろに隠れた釦は押さない）
function chVisible(el) {
  if (!el || el.disabled || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') return false;
  const r = el.getBoundingClientRect(), x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
  const top = document.elementFromPoint(x, y);
  return !!top && (top === el || el.contains(top));
}
function chButtons() { return [...document.querySelectorAll('button,[role=button]')].filter(chVisible); }
function chShitaku() { for (const d of document.body.children) if (d.tagName === 'DIV' && d.style.zIndex === '99999' && d.textContent === '支度をしています') return true; return false; }
// 人が押す一つを選ぶ（id の決まった釦→字の段→無ければ何もしない）。戦の中は戦の札（出陣する・再開する・見渡しを飛ばす）だけ
function chPick(inBattle, afterBattle = false) {
  for (const id of ['intro-go', 'deployment-skip']) { const e = document.getElementById(id); if (chVisible(e)) return e; }
  const ld = document.getElementById('loading');
  if (ld && !ld.hidden) { const e = [...ld.querySelectorAll('button')].find((x) => chVisible(x) && /出陣|始める|進む/.test(x.textContent)); if (e) return e; }
  const pz = document.getElementById('pause');
  if (pz && !pz.hidden) { const e = [...pz.querySelectorAll('button')].find((x) => chVisible(x) && /再開|続ける|戻る/.test(x.textContent)); if (e) return e; }
  if (inBattle) return null;
  for (const id of ['pc-go', 'b-next', 'hub-go', 'b-cont', 'b-new']) { const e = document.getElementById(id); if (chVisible(e)) return e; }
  // 1/02 立身 K1701：地図の［〇〇へ出陣する］（.k74n）は字が無く aria-label だけ＝字だけ読むと題→始める→地図で止まった（箱の続けて遊ぶ型・止まり 4）。字が無ければ aria-label を読む
  const bs = chButtons().map((e) => { const t = e.textContent.trim(); return [e, t || (e.getAttribute('aria-label') || '').trim(), !t]; }).filter(([, t, ar]) => t && t.length <= (ar ? 24 : 14) && !CH_AVOID.test(t));
  // 「ホームへ戻る」は戦の後の札だけ（支度の間の［ホームへ戻る］は取りやめの釦。押すと出陣の前へ戻る輪になる）
  for (const re of afterBattle ? CH_FWD : CH_FWD.slice(0, 2)) { const f = bs.find(([, t]) => re.test(t)); if (f) return f[0]; }
  return null;
}
export async function chain(game, opts = {}) {
  window.__chainActive = true;
  const N = Math.max(1, Math.min(64, +opts.n || 4)), CAP = +opts.sec || 0;
  let st = null;
  try { st = JSON.parse(localStorage.getItem(CH_KEY) || 'null'); } catch (e) { st = null; }
  if (!st || st.done || (window.__bootId && st.boot && st.boot !== window.__bootId) || Date.now() - (st.lastAt || 0) > 20 * 60 * 1000) {
    st = { boot: window.__bootId || null, res: { kind: 'chain', start: new Date().toISOString(), ua: navigator.userAgent, dpr: devicePixelRatio, screen: [innerWidth, innerHeight], n: N, cap: CAP, battles: [], loads: [], stuck: [], done: false }, cur: null, goAt: Date.now(), pendReloads: 0, pendShitaku: 0 };
  }
  const res = st.res;
  const nav = performance.getEntriesByType('navigation')[0];
  let why = null; try { why = sessionStorage.getItem('risshin-reload-why'); } catch (e) { /* なし */ }
  res.loads.push({ at: new Date().toISOString(), type: nav ? nav.type : '?', resumed: window.__memResumed ? window.__memResumed.fn : null, why: why || undefined, inBattle: st.cur ? st.cur.id || '(支度)' : null, crashes: localStorage.getItem('risshin-crashes') || undefined });
  // 読み直しの数：戦の中（遊んでいる途中）と、戦の前（出陣を押してから動くまで）を分けて数える
  if (res.loads.length > 1) { if (st.cur?.runAt) st.cur.reloadsMid = (st.cur.reloadsMid || 0) + 1; else st.pendReloads = (st.pendReloads || 0) + 1; }
  const save = () => { st.lastAt = Date.now(); try { localStorage.setItem(CH_KEY, JSON.stringify(st)); } catch (e) { /* 置けなければ続きは無い */ } post(res); };
  save();
  let lastAct = Date.now(), wasShitaku = false, bound = null, disturbed = null, lastStuckLog = 0;
  const playing = () => { const b = game.battle; return !!(b && b.player && !b.def?.town && !b.ended && !b.over); };
  while (res.battles.length < N || st.cur) {
    await wait(500);
    if (window.__memReloading) { save(); return; }   // 読み直しの片付けに入った。次の頁が続きを受け持つ
    const sh = chShitaku();
    if (sh && !wasShitaku) { if (st.cur?.runAt) st.cur.shitakuMid = (st.cur.shitakuMid || 0) + 1; else st.pendShitaku = (st.pendShitaku || 0) + 1; }
    wasShitaku = sh;
    const b = game.battle;
    if (playing()) {
      // 戦が始まった：行を開く（読み直しの続きなら同じ行）。動き出した（b.t が進み札が閉じた）時を「始まり」とする
      const id = b.def?.id || b.def?.key || '?';
      if (!st.cur || (st.cur.id && st.cur.id !== id)) {
        if (st.cur) { res.battles.push(st.cur); st.cur = null; if (res.battles.length >= N) break; }   // 陣中・城下を通って結果の後にホームを通らず次の戦へ入った
        st.cur = { id, k: res.battles.length + 1, goAt: st.goAt || Date.now(), reloads: st.pendReloads || 0, shitaku: st.pendShitaku || 0 };
        st.pendReloads = 0; st.pendShitaku = 0; st.goAt = null;
      }
      const r = st.cur; r.id = id;
      const ld = document.getElementById('loading');
      const running = b.t > 0.5 && !(ld && !ld.hidden) && !game.hud?.introWaiting && !game.deployment;
      if (running && r.goToRunSec == null) { r.goToRunSec = Math.round((Date.now() - r.goAt) / 100) / 10; r.memStart = chMem(game); r.runAt = Date.now(); save(); }
      if (bound !== b) {
        // 中身は自動の遊び手（brain）。本番の update の入力だけを差し替える（playOne と同じ）
        bound = b; const inp = botInput(), orig = b.update;
        b.update = (dt) => { try { brain(b, inp); } catch (e) { /* 遊び手の迷いで落とさない */ } try { orig.call(b, dt, inp); } finally { inp.endFrame(); } };
        // 邪魔は一戦に一度ずつ（行に残すので、描く力を失って頁を読み直した後の頁では繰り返さない）
        disturbed = { vis: !!r.vis, lost: !!r.ctxLost };
      }
      if (r.runAt) {
        const m = chMem(game); if (chScore(m) > chScore(r.memPeak)) r.memPeak = m;
        const sec = (Date.now() - r.runAt) / 1000, span = CAP || 240;
        // (b) 邪魔：三分の一で裏へ回して戻す・三分の二で描く力を失わせて戻す
        if (!disturbed.vis && sec > span / 3) { disturbed.vis = true; r.vis = { at: Math.round(b.t), pending: true }; save(); r.vis = await chBackground(game, opts.bgSec ?? 30); save(); }
        if (!disturbed.lost && sec > span * 2 / 3 && game.battle === b) { disturbed.lost = true; r.ctxLost = { at: Math.round(b.t) }; save(); r.ctxLost = await chLoseContext(game); save(); if (window.__memReloading) return; }
        if (CAP && sec > CAP && game.battle === b && !b.ended) { try { b.tracker.main = true; b.finish({ scriptedEnd: true, noClosing: true }, 0.3); r.capped = true; } catch (e) { r.capErr = String(e && e.message || e).slice(0, 80); } }
      }
      const e = chPick(true); if (e) { e.click(); lastAct = Date.now(); }
      continue;
    }
    if (bound && st.cur && !st.cur.endAt && st.cur.runAt && (bound.ended || bound.over || bound.result)) {
      // 戦が終わった（結果の流れへ）。勝ち負けが付かずに戦が消えた（描く力を失って読み直す・支度の取りやめ）時は行を閉じない＝読み直しの後も同じ行で数える
      const r = st.cur; r.endAt = Date.now(); r.realSec = r.runAt ? Math.round((r.endAt - r.runAt) / 1000) : null; r.battleSec = Math.round(bound.t);
      r.won = bound.tracker?.main === true && !(bound.result && bound.result.down); r.memEnd = chMem(game); save();
    }
    if (st.cur && st.cur.endAt && !game.battle && ['hub-go', 'pc-go', 'b-new', 'b-cont'].some((x) => chVisible(document.getElementById(x)))) {
      // 結果の札を抜けてホーム（か題）へ戻った：行を閉じ、次の戦の「押した時」を測り始める
      st.cur.memAfter = chMem(game); res.battles.push(st.cur); st.cur = null; bound = null; st.goAt = null; save();
      if (res.battles.length >= N) break;
    }
    if (sh) { lastAct = Date.now(); continue; }
    const ldOn = !!document.getElementById('loading') && !document.getElementById('loading').hidden;
    const e = chPick(false, !!st.cur?.endAt && !ldOn);   // 支度の間の［ホームへ戻る］は取りやめの釦なので押さない
    if (e) {
      const t = (e.id ? e.id + ':' : '') + e.textContent.trim().slice(0, 10);
      if (!st.cur && !st.goAt && (/^(pc-go|hub-go|b-cont|b-new)$/.test(e.id || '') || /この戦を選ぶ/.test(t))) st.goAt = Date.now();   // 次の戦へ向けて押した時から測る
      (st.path ||= []).push(t); if (st.path.length > 40) st.path.splice(0, st.path.length - 40);
      e.click(); lastAct = Date.now(); save(); continue;
    }
    // 押せる釦が無い：話の札などは画面を叩いて進める。一分動かなければ見えている釦を残す（止まった所の手がかり）
    try { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); } catch (er) { /* なし */ }
    if (Date.now() - lastAct > 60000 && Date.now() - lastStuckLog > 60000) {
      lastStuckLog = Date.now();
      res.stuck.push({ at: new Date().toISOString(), cur: st.cur?.id || null, dep: !!window.__game?.departing, shop: !!window.__game?.townShop, btn: chButtons().slice(0, 10).map((x) => (x.id ? x.id + ':' : '') + x.textContent.trim().slice(0, 12)), path: (st.path || []).slice(-8) }); save();
      if (res.stuck.length > 12) break;   // 12/27 16:20 dep・shop：城下の止まりが出陣の場面（town_depart・箱は一割の速さで五秒→約五十秒）の待ちか、本当の止まりかを分ける
    }
  }
  if (st.cur) { res.battles.push(st.cur); st.cur = null; }
  res.done = true; res.end = new Date().toISOString();
  res.sum = chSummary(res);
  save();
}
// (b) 裏へ回して戻す：iOS の __iosActive と visibilitychange の両方の道を、本当に裏へ回った時と同じ順で通す。戻ったら止めの札の「再開する」は chPick が押す
async function chBackground(game, sec) {
  const o = { at: Math.round(game.battle?.t || 0), sec };
  try {
    try { window.__iosActive?.(false); } catch (e) { /* 無ければよい */ }
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(sec * 1000);
  } finally {
    delete document.hidden; delete document.visibilityState;   // 自分の持ち物を消せば Document.prototype の本物に戻る
    document.dispatchEvent(new Event('visibilitychange'));
    try { window.__iosActive?.(true); } catch (e) { /* 無ければよい */ }
  }
  o.paused = !!game.paused; o.reloading = !!window.__memReloading;
  return o;
}
// (b) 描く力を失わせて戻す（webglcontextlost→restored）。頁が読み直しに入れば、続きは次の頁の chain が数える
async function chLoseContext(game) {
  const o = { at: Math.round(game.battle?.t || 0) };
  try {
    const gl = game.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) { o.err = 'no-ext'; return o; }
    ext.loseContext(); await wait(2000);
    if (window.__memReloading) { o.reloaded = true; return o; }
    ext.restoreContext();
    for (let k = 0; k < 30 && gl.isContextLost() && !window.__memReloading; k++) await wait(500);
    o.restored = !gl.isContextLost(); o.reloaded = !!window.__memReloading;
  } catch (e) { o.err = String(e && e.message || e).slice(0, 80); }
  return o;
}
function chSummary(res) {
  const B = res.battles, num = (a) => a.filter((x) => x != null);
  const go = num(B.map((r) => r.goToRunSec)), ms = num(B.map((r) => chScore(r.memStart) || null)), me = num(B.map((r) => chScore(r.memEnd) || null));
  return { battles: B.length, won: B.filter((r) => r.won).length, reloads: res.loads.length - 1, reloadsBefore: B.reduce((a, r) => a + (r.reloads || 0), 0), reloadsMid: B.reduce((a, r) => a + (r.reloadsMid || 0), 0),
    shitaku: B.reduce((a, r) => a + (r.shitaku || 0) + (r.shitakuMid || 0), 0),
    goToRunMax: go.length ? Math.max(...go) : null, memStart: ms, memEnd: me, memGrowPerBattle: ms.length > 1 ? Math.round((ms[ms.length - 1] - ms[0]) / (ms.length - 1)) : null, stuck: res.stuck.length };
}
