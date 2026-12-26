import * as THREE from 'three';
import { isNoRender } from './world_common.js';
import { armyPart } from './world_army_geometry.js';
import { jinmakuTexture } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { _caM4, _caQ, _caP, _caD, _caS, _caZ } from './world_army_shader.js';
// 12/25 ③の廿六（kaito の一番の禁止「映っている兵が一人ずつ消える」・桶狭間の井伊の備へ寄る）：道を譲る時、本物の 3.4m 内の軽い兵を画の中でもまとめて消していた
//   （本物が居ない所まで零にし、本物一人の周りで何人も消える）。画に映っている軽い兵は消さない（本物の 1.5m 内は描く式が隠し、見せの兵が引き継ぐ＝ghost_depth.js）。画の外は前のまま。?k1225ym=0 で前
const K1225YM = !(typeof location !== 'undefined' && /[?&]k1225ym=0\b/.test(location.search));


// 11/13 K285 noFake の空の入れ物：戦の台本が呼ぶ口（.saki.go・.U.uRealNear・.U.uRoutT.value …）は戦ごとにまちまちなので、
//   無い口は「呼べて・読めて・書ける」空の物を返す（呼ぶと元の入れ物を返し、鎖の呼び出しも続く）。U は { value: 0 } を返す（係三：桶狭間・三方ヶ原・稲葉山・志賀が始まらなかった）
// noFake の前後の比べ専用：?fake=1 で見せかけの兵を戻す（bot の --q=fake=1。遊ぶ人の画面では使わない）
// 11/21 K590②（司令塔の決め・cloud-37）：オンライン PvP（def.flatOnlineOk）は遠い隊を軽い大軍で描き 80m で本物へ替える（online/army4k.js）。その戦だけ K285 の「軽い兵を作らない」を外す
// 12/12 クラウド 山崎の持ち主：yieldArmyStep の先の絞り込みに A.off を足す（?k1212off=0 で前）
const OFF_OLD = /[?&]k1212off=0\b/.test(globalThis.location?.search || '');
// 12/12 クラウド 山崎の持ち主：歩いている大軍（付いて歩く followFn・進む tw・退く shyV）は 0.7 秒の調べの間にも動くので、道譲りの幅を 3.4→5.6m に広げる。?k1212fol=0 で前
const FOL_OLD = /[?&]k1212fol=0\b/.test(globalThis.location?.search || '');
// 12/23 K285・K1233：noFakeAuto＝noFake を書かない戦に battle.js が付ける既定（作り物の軽い兵を作らない）。noFakeOwn は戦が自分で書いた noFake だけ（depth_real.js の本物の立て替えは、書いた戦だけ＝重さを変えない）
export const noFakeOn = (def) => !!(def?.noFake || def?.noFakeAuto) && !def?.flatOnlineOk && !(typeof location !== 'undefined' && /[?&]fake=1\b/.test(location.search));
export const noFakeOwn = (def) => !!def?.noFake && !def?.flatOnlineOk && !(typeof location !== 'undefined' && /[?&]fake=1\b/.test(location.search));
// 空の入れ物の兵の置き場：陣の四角（中心・幅・奥行き・向き）に 1.6m おきに並べ、近い順に貸す。数は元の人数まで
export function slotBank(cx, cz, w, d, facing, count) {
  const cf = Math.cos(facing), sf = Math.sin(facing), cols = Math.max(2, Math.round(w / 1.6)), rows = Math.max(1, Math.round(d / 1.6));
  const all = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lx = -w / 2 + (c + 0.5) * w / cols, lz = -d / 2 + (r + 0.5) * d / rows;
    all.push({ x: cx + lx * cf + lz * sf, z: cz - lx * sf + lz * cf, yaw: facing, k: 0, sx: 1, sy: 1, sz: 1, used: false });
  }
  // 12/26 クラウド 山崎の持ち主（act bot --mobile 0040 の909秒★『兵が戦場の外に出た』『一息で飛んだ』備の兵 (167,-378)→(167,-335)）：
  //   空の入れ物の置き場は奥へ厚く、戦場の端（moveLim）の外の置き場も返して、起こした兵が次のコマに端へ引き戻されていた。
  //   起こす側が渡す立てる所の決まり（canStand・world_army.js の take と同じ六つ目）を守る。置き場は絵の無い空なので、消える兵は出ない
  const B = { left: Math.min(count, 4000), take(x, z, n, r = 1e9, pick = null, canStand = null) {
    n = Math.max(0, Math.min(n | 0, B.left)); if (!n) return [];
    const c = all.filter((s) => !s.used && Math.hypot(s.x - x, s.z - z) < r && (!canStand || canStand(s.x, s.z))).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n);
    for (const s of c) s.used = true;
    // 置き場を使い切った後も人数が残っていれば同じ場所を使い直す（元の陣は奥へ厚い）
    if (c.every((s) => s.used) && all.every((s) => s.used)) for (const s of all) s.used = false;
    B.left -= c.length;
    return c.map(({ x: px, z: pz, yaw, k, sx, sy, sz }) => ({ x: px, z: pz, yaw, k, sx, sy, sz }));
  } };
  return B;
}
export function inert(base) {
  let root;
  const h = { get(t, k, r) {
    if (k in t) return Reflect.get(t, k, r);
    // isInstancedMesh などを問われて関数の身代わりを返すと、戦の片付けが空の入れ物を素材と見て dispose を呼び落ちた（11/18 クラウド・二つの枝を合わせた）
    if (typeof k === 'symbol' || k === 'then' || k === 'toJSON' || /^is[A-Z]|^dispose$|^constructor$/.test(k)) return undefined;
    const s = k === 'U' ? uniformsStub() : new Proxy(function () { return root; }, h);
    t[k] = s; return s;
  } };
  root = new Proxy(base, h);
  return root;
}
// 11/18 クラウド：isTexture・dispose まで { value: 0 } を返すと、戦の片付け（battle_resources.js）が素材と見て dispose を呼び「戦の片付けで失敗しました」が全戦で出ていた
const uniformsStub = () => new Proxy({}, { get(t, k) { if (typeof k === 'symbol' || k === 'then' || k === 'toJSON' || /^is[A-Z]|^dispose$|^constructor$/.test(k)) return undefined; return t[k] || (t[k] = { value: 0 }); } });
export class WorldArmyScene {

  // 遠景の軍勢（軽い作りの兵を一度に描く。兵力の数には入れない）
  // o：{ x, z, w, d, count, facing, armor, flagTex か flag（家紋の鍵）, seed, kind, mon, tack, people }
  //   kind は並び（'mixed'・'spear'・'gun'・'bow'・'cavalry'・'honjin'）。people を渡すと、その場所に一人ずつ置く
  //   people：[{ x, z, facing, k: 'spear'|'gun'|'bow'|'samurai'|'banner'|'rider'|'seated', flag, helm }]（世界の座標）
  // 返す物（THREE.Group）で、戦の側から隊を動かせる：
  //   army.advance(dist, secs, { charge })  前へ dist m を secs 秒で（charge で槍を下ろす）
  //   army.retreat(dist, secs)              背を向けて退き、着いたら向き直る
  //   army.rout({ hideAfter })              崩れて散る（ばらばらに逃げ、何人かは倒れる。hideAfter 秒で消す。既定 40）
  //   army.halt()・army.reform()            止まる・元の並びに戻す
  //   army.follow(fn, { gap, speed })       fn() が返す { x, z, facing } の後ろへ付く（速さの既定は2.6、nullで止まる）
  // 遠景専用の飾りは設営時に省く。実兵へ戻す一人ごとの控えは省かない。
  outsideNearView(x, z, radius = 0) {
    const p = this.lastFocus || this.def.spawn || { x: 0, z: 0 };
    return Math.hypot(x - p.x, z - p.z) > 140 + radius;
  }


  emptyDistantArmy(o) {
    // 台本の前進・敗走の呼び口だけ残し、形・材質・更新の登録を作らない。
    const g = new THREE.Group();
    const A = g.army = { mesh: g, cx: o.x || 0, cz: o.z || 0, x0: o.x || 0,
      off: new THREE.Vector3(), facing: o.facing || 0, face0: o.facing || 0,
      mon: o.mon || o.flag, team: o.team, list: [], n: 0, noWake: true, empty: true,
      // 台本が読み書きする形の値（uMarch・uRealNear など）は、空の入れ物でも読めるように都度作る（K285 の noFake で金ヶ崎・三方ヶ原が落ちた）
      // 11/18 クラウド（t07 岩石城）：片付けの集め（battle_resources.js）が isTexture などを問うと値の箱を返し、素材と取り違えて dispose で落ちた。is〜・dispose には答えない
      U: new Proxy({}, { get: (t, k) => typeof k === 'string' && k !== 'then' && k !== 'toJSON' && !/^is[A-Z]|^dispose$|^constructor$/.test(k) ? (t[k] ||= { value: new THREE.Vector4() }) : undefined }) };
    const stay = () => g;
    g.advance = g.retreat = g.moveTo = g.halt = g.follow = stay;
    g.rout = () => { A.rout = 1; return g; };
    g.reform = () => { A.rout = 0; return g; };
    g.take = () => [];
    g.left = () => 0;
    g.give = () => false;
    // addClash の呼び口（台本が C.go() 等を呼んでも落ちない：11/13 bot で天王寺 echizen.js が C.go is not a function で落ちた）
    g.go = g.push = g.shake = g.cavalry = g.volley = g.arrows = g.rout2 = stay;
    g.stat = () => ({ phase: 0, A: 0, B: 0, mA: 1, mB: 1, lostA: 0, lostB: 0 });
    g.x = o.x || 0; g.z = o.z || 0;
    if (!noFakeOn(this.def)) return g;
    // 11/16 立身（K340 戸次川で見つかった共通の根）：noFake の空の入れ物は advance・retreat・moveTo・follow が何もせず、
    //   備（fieldButai・makeButai）の置き場（lightPos＝cx+off）が出発の所から動かなかった。本物の兵と旗本は備の置き場に付いて歩くので、
    //   戦の台本が「進め・退け」と言っても全員が止まった（戸次川は戦の側で tickEmpty を足して直した）。軽い大軍と同じ動き（world_army.js）を、形を持たずに置き場だけで行う
    const M = { tw: null, fn: null, gap: 0, speed: 2.6 };
    const lim = (this.def.moveLim || 176) - Math.max(o.w || 20, o.d || 10) / 2 - 2;
    const clampL = (v) => Math.max(-lim, Math.min(lim, v));
    const tween = (tx, tz, secs, charge) => {
      const d = Math.hypot(tx - A.off.x, tz - A.off.z);
      M.tw = { fx: A.off.x, fz: A.off.z, tx, tz, t: 0, secs: secs || Math.max(0.1, d / (charge ? 3 : 1.3)) };
      return g;
    };
    g.advance = (dist, secs, opt = {}) => {
      if (A.rout) return g;
      const fx = Math.sin(A.face0), fz = Math.cos(A.face0);
      return tween(A.off.x + fx * dist, A.off.z + fz * dist, secs || Math.abs(dist) / (opt.charge ? 3 : 1.3), opt.charge);
    };
    g.retreat = (dist, secs) => g.advance(-Math.abs(dist), secs || Math.abs(dist) / 1.3);
    g.moveTo = (x, z, secs, opt = {}) => (A.rout ? g : tween(clampL(x) - A.cx, clampL(z) - A.cz, secs, opt.charge));
    g.halt = () => { M.tw = null; return g; };
    g.follow = (fn, opt = {}) => { M.fn = fn; M.gap = opt.gap ?? M.gap; M.speed = opt.speed ?? 2.6; return g; };
    g.rout = () => { A.rout = 1; M.tw = null; return g; };
    g.reform = () => { A.rout = 0; M.tw = null; A.off.set(0, 0, 0); return g; };
    const tick = (dt) => {
      if (A.rout) return;
      if (M.tw) {
        const T = M.tw; T.t += dt;
        const k = Math.min(1, T.t / T.secs), e = k * k * (3 - 2 * k);
        A.off.x = T.fx + (T.tx - T.fx) * e; A.off.z = T.fz + (T.tz - T.fz) * e;
        if (k >= 1) M.tw = null;
      } else if (M.fn) {
        const t = M.fn();
        if (!t) return;
        const f = t.facing ?? A.facing;
        const tx = t.x - Math.sin(f) * M.gap - A.cx, tz = t.z - Math.cos(f) * M.gap - A.cz;
        const dx = tx - A.off.x, dz = tz - A.off.z, dl = Math.hypot(dx, dz);
        if (dl > 0.6) { const s = Math.min(dl, dt * M.speed); A.off.x += dx / dl * s; A.off.z += dz / dl * s; }
        A.facing = f;
      }
    };
    (this.emptyMovers ||= []).push(tick);
    // 台本が「軽い兵を本物に替える」take は、元の陣の場所から同じ数の置き場を返す（空だと本物の殿・新手が一人も出ず、姉川の追い討ちが進まなかった。11/13 係三）
    const T = slotBank(o.x || 0, o.z || 0, o.w || 20, o.d || 10, o.facing || 0, o.count || 300);
    g.take = (x, z, n, r = 1e9, pick = null, canStand = null) => T.take(x, z, n, r, pick, canStand);
    g.left = () => T.left;
    // 11/16 iMac n-atsumi（K341⑤ 厚み）：空の入れ物を覚えておく。depth_real.js が本人の近くに来た物から本物の備を立てる（形の無い元の値で読む）
    (this.emptyArmies ||= []).push({ g, A, o, n0: T.left });
    g.army = inert(A);
    return inert(g);
  }


  // 近い隊は本物へ替える。替えられない時も残った列・旗・槍を保つ。
  shyTick(dt, p) {
    this._shyT = (this._shyT || 0) - dt;
    if (this._shyT > 0 || !p) return;
    this._shyT = 0.25;
    const D = this.def || {}, T = this.time || 0;
    if (D.town || D.dojo) return;
    const wakeOn = !D.noWake && T - (this.wakeLive ?? -99) < 1.5;
    for (const A of this.armies || []) {
      A.shyV = null;
      A.unavailable = !wakeOn || !!A.noWake;
      A.nearR = 0;
    }
  }


  // 遠景の大軍が本物の兵の戦う所に重ならないように：本物の兵（pts：{x,z} の並び）の 3.4m 内にいる軽い兵を隠す（大きさ 0）。
  // 次の更新までの歩みと槍を振る余白を取り、足もとだけ抜いて周りの影の兵に埋もれるのを防ぐ。
  //   本物の兵が離れて 1.5 秒たてば元に戻す。置き換え（take）で隠した兵には触らない。units.js が 0.7 秒ごとに始め、数コマで調べる
  yieldArmies(pts, dt) {
    // 重なりを隠す行列は見た目専用。兵の置き換え・戦闘の人数は変えない。
    // 12/07 K794 続き（act bot 携帯「戦う兵が遠景の大軍の中に埋もれる」★★40回・1秒目）：描かずの bot では隠さず、見張り（audit.js farBury）が描いた兵の束に本物が埋もれて見えた。
    //   描かずでも同じく抜く（行列を書くだけ・一コマ 1ms まで）。?k1207mae=0 で前（描かずは隠さない）
    if (isNoRender() && /[?&]k1207mae=0\b/.test(globalThis.location?.search || '')) return true;
    const AR = this.armies;
    if (!AR || !AR.length) return true;
    const W = this.yieldWork || (this.yieldWork = { cell: new Map(), spare: [], points: [], count: 0, m4: new THREE.Matrix4(), tp: new THREE.Vector3(), pending: false });
    if (W.pending) return false;
    const C = 3.4, cell = W.cell, spare = W.spare;
    // 数コマに分けている間も、升目と位置は同じ時点のものを使う。
    for (const list of cell.values()) { list.length = 0; spare.push(list); }
    cell.clear();
    W.count = pts.length;
    for (let i = 0; i < pts.length; i++) {
      const p = W.points[i] || (W.points[i] = { x: 0, z: 0 });
      p.x = pts[i].x; p.z = pts[i].z;
      const k = Math.floor(p.x / C) * 100003 + Math.floor(p.z / C);
      let list = cell.get(k);
      if (!list) { list = spare.pop() || []; cell.set(k, list); }
      list.push(p);
    }
    W.army = 0; W.index = -1; W.end = AR.length; W.dt = dt; W.pending = true;
    return true;
  }


  // 0.7秒ごとの全軍の調べを、一コマ256人・約1msずつ進める。
  yieldArmyStep() {
    const W = this.yieldWork;
    if (!W?.pending || isNoRender() && /[?&]k1207mae=0\b/.test(globalThis.location?.search || '')) return;
    const start = performance.now(), tp = W.tp;
    // 12/07：始めの一回（戦の始まり・大軍を置いた直後）は一コマで全部調べる（数コマ分けると、その間の 1〜2 秒は本物が描いた兵の束の中に立って見えた）
    const lim = W.done ? 256 : 1e9, ms = W.done ? 1 : 1e9;
    let steps = 0;
    while (W.army < W.end) {
      if (++steps > lim || steps % 16 === 0 && performance.now() - start >= ms) return;
      const A = this.armies[W.army], P = A?.parts;
      // 崩れた大軍も、本物の兵のそばは隠す。
      if (!P || !P.grp.visible) { W.army++; W.index = -1; continue; }
      P.grp.updateWorldMatrix(true, true);
      if (W.index < 0) {
        // 開戦時に測った列全体で、遠い軍勢の個別の調べを省く。
        const bounds = P.body.boundingSphere;
        // 12/12 クラウド 山崎の持ち主：動いた大軍（moveTo の A.off）は兵の行列に動いた分が入っていない。真ん中にも足して測る
        //   （足さないと、前へ出た備が本物の兵の斬り合う所に重なっても調べを飛ばし、本物が影の兵に埋もれた。山崎 act bot 336秒の★）。?k1212off=0 で前
        tp.copy(bounds.center);
        if (A.off && !OFF_OLD) { tp.x += A.off.x || 0; tp.z += A.off.z || 0; }
        tp.applyMatrix4(P.body.matrixWorld);
        W.r = !FOL_OLD && (A.followFn || A.tw || A.shyV) ? 5.6 : 3.4;
        const extent = bounds.radius * P.body.matrixWorld.getMaxScaleOnAxis() + W.r;
        let any = false;
        for (let j = 0; j < W.count; j++) {
          const p = W.points[j];
          if (Math.abs(p.x - tp.x) < extent && Math.abs(p.z - tp.z) < extent) { any = true; break; }
        }
        if (!any && !A.hidN) { W.army++; continue; }
        if (!A.base) A.base = P.body.instanceMatrix.array.slice();
        W.index = 0;
      }
      for (; W.index < A.n; ) {
        // 隠した兵や置き換え済みの兵も、調べる手間に数える。
        if (++steps > lim || steps % 16 === 0 && performance.now() - start >= ms) return;
        const i = W.index++;
        if (A.taken[i]) continue;
        const k = i * 16;
        tp.set(A.base[k + 12] + A.off.x, A.base[k + 13] + A.off.y, A.base[k + 14] + A.off.z).applyMatrix4(P.grp.matrixWorld);
        const hit = this.yieldNear(tp.x, tp.z, W.r || 3.4);
        const h = A.hid[i];
        if (hit) {
          if (h <= 0 && K1225YM && this.yieldSeen(tp)) continue;   // 画に映っている兵は消さない
          if (h <= 0) {
            A.hid[i] = 1; A.hidN = (A.hidN || 0) + 1;
            this.yieldMesh(A, P.body, i, i, false); this.yieldMesh(A, P.flags, i, i, false);
            if (P.banners) { const j = P.bearers.indexOf(i); if (j >= 0) this.yieldMesh(A, P.banners, j, i, false); }
            if (P.horses) { const j = P.riders.indexOf(i); if (j >= 0) this.yieldMesh(A, P.horses, j, i, false); }
            if (P.plumes) { const j = P.chiefs.indexOf(i); if (j >= 0) this.yieldMesh(A, P.plumes, j, i, false); }
          } else A.hid[i] = 1;
        } else if (h > 0) {
          // 離れてから 1.5 秒で元へ
          A.hid[i] = h + W.dt;
          if (A.hid[i] > 2.5) {
            A.hid[i] = 0; A.hidN--;
            this.yieldMesh(A, P.body, i, i, true); this.yieldMesh(A, P.flags, i, i, true);
            if (P.banners) { const j = P.bearers.indexOf(i); if (j >= 0) this.yieldMesh(A, P.banners, j, i, true); }
            if (P.horses) { const j = P.riders.indexOf(i); if (j >= 0) this.yieldMesh(A, P.horses, j, i, true); }
            if (P.plumes) { const j = P.chiefs.indexOf(i); if (j >= 0) this.yieldMesh(A, P.plumes, j, i, true); }
          }
        }
      }
      W.army++; W.index = -1;
    }
    W.pending = false; W.done = true;
  }


  // 軽い兵（所 tp）が今の画に映っているか（カメラの向きの内・霧の手前）
  yieldSeen(tp) {
    const cam = this.detailCam, W = this.yieldWork;
    if (!cam?.isPerspectiveCamera) return false;
    const F = W.fr || (W.fr = new THREE.Frustum()), M = W.pm || (W.pm = new THREE.Matrix4()), v = W.v || (W.v = new THREE.Vector3());
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    v.set(tp.x, this.heightAt(tp.x, tp.z) + 1, tp.z);
    const e = cam.matrixWorld.elements;
    return Math.hypot(v.x - e[12], v.z - e[14]) < (this.scene.fog?.far ?? 170) && F.containsPoint(v);
  }


  yieldNear(x, z, r = 3.4) {
    const cell = this.yieldWork.cell, cx = Math.floor(x / 3.4), cz = Math.floor(z / 3.4), sp = r > 3.4 ? 2 : 1;
    for (let i = -sp; i <= sp; i++) for (let j = -sp; j <= sp; j++) {
      const list = cell.get((cx + i) * 100003 + cz + j);
      if (list) for (const p of list) {
        const dx = p.x - x, dz = p.z - z;
        if (dx * dx + dz * dz < r * r) return true;
      }
    }
    return false;
  }

  yieldMesh(A, mesh, j, i, show) {
    if (!mesh) return;
    const { m4, tp } = this.yieldWork;
    if (show) m4.fromArray(A.base, i * 16);   // 旗・影・幟・馬も、体と同じ置き場の行列
    else { mesh.getMatrixAt(j, m4); tp.setFromMatrixPosition(m4); m4.makeScale(0, 0, 0).setPosition(tp); }
    mesh.setMatrixAt(j, m4); mesh.instanceMatrix.needsUpdate = true;
  }


  // 本陣の飾り：陣幕（家紋入り）と、大将の後ろに立つ馬印（金の扇）
  honjinDressing(grp, o, facing) {
    const M = o._maku, cf = Math.cos(facing), sf = Math.sin(facing);
    const W = (lx, lz) => [o.x + lx * cf + lz * sf, o.z - lx * sf + lz * cf];
    const cloths = [], coarseCloths = [], wood = [];
    // 幕と縄は初めに焼き込む。遠くの幕は粗い形へ替え、毎コマ布を計算しない。
    const rope = (a, b) => {
      const delta = new THREE.Vector3().subVectors(b, a);
      const g = new THREE.CylinderGeometry(0.018, 0.018, delta.length(), 3);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      armyPart(wood, g, 0x8c7958, 0);
    };
    const hw = M.w / 2, hd = M.d / 2, gap = 3;
    const sides = [[-hw, -hd, hw, -hd], [-hw, -hd, -hw, hd], [hw, -hd, hw, hd], [-hw, hd, -gap, hd], [gap, hd, hw, hd]];
    for (const [ax, az, bx, bz] of sides) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const [x0, z0] = W(ax + (bx - ax) * t0, az + M.z + (bz - az) * t0), [x1, z1] = W(ax + (bx - ax) * t1, az + M.z + (bz - az) * t1);
        const y0 = this.heightAt(x0, z0), y1 = this.heightAt(x1, z1);
        const span = len / n, nx = -(z1 - z0) / span, nz = (x1 - x0) / span;
        // 上端は柱へ張り、中央と裾に重い布のふくらみを残す。折り目の法線が日の光を拾う。
        for (const fine of [true, false]) {
          const g = new THREE.PlaneGeometry(1, 1.5, fine ? 8 : 4, fine ? 3 : 1);
          const P = g.attributes.position, UV = g.attributes.uv, colors = new Float32Array(P.count * 3);
          for (let k = 0; k < P.count; k++) {
            const u = P.getX(k) + 0.5, v = UV.getY(k), sag = Math.sin(u * Math.PI);
            // 近くでは吊り元から流れる斜めのひだ。遠くは従来の大きなたるみだけを使う。
            const fold = Math.cos(u * Math.PI * 4 + (1 - v) * 1.8) * sag;
            const belly = sag * (0.07 + (1 - v) * 0.17)
              + (fine ? fold * 0.14 * Math.sin(v * Math.PI) : 0);
            P.setXYZ(k, x0 + (x1 - x0) * u + nx * belly,
              y0 + (y1 - y0) * u + 0.3 + v * 1.72 - sag * (0.08 + v * 0.1),
              z0 + (z1 - z0) * u + nz * belly);
            UV.setX(k, (i + u) * span / 4);
            // 裾の泥と縫い際の陰は頂点色で残し、専用の絵や材質を増やさない。
            const shade = (0.72 + Math.min(1, v * 3) * 0.28) * (0.88 + sag * 0.12)
              * (fine ? 0.94 + fold * 0.08 : 1);
            colors[k * 3] = shade; colors[k * 3 + 1] = shade * 0.98; colors[k * 3 + 2] = shade * 0.94;
          }
          g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          g.computeVertexNormals(); (fine ? cloths : coarseCloths).push(g);
        }
        // 柱間の吊り縄も幕と同じたるみにする。既存の木部の一描画へまとめる。
        for (let j = 0; j < 4; j++) {
          const point = (u) => new THREE.Vector3(x0 + (x1 - x0) * u,
            y0 + (y1 - y0) * u + 2.05 - Math.sin(u * Math.PI) * 0.18, z0 + (z1 - z0) * u);
          rope(point(j / 4), point((j + 1) / 4));
        }
        const p = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 4); p.translate(x0, y0 + 1.1, z0); armyPart(wood, p, 0x3a2c1c, 0);
        if (i === n - 1) {
          const end = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 4);
          end.translate(x1, y1 + 1.1, z1); armyPart(wood, end, 0x3a2c1c, 0);
        }
      }
    }
    const tex = jinmakuTexture(o.mon).clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping;
    const clothMat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide });
    clothMat.userData.jinMon = o.mon || '';   // 11/19 K365（cloud-05）：陣幕の紋の照らしの道具が読む
    const maku = new THREE.LOD();
    // 形は世界座標で焼いてあるため、切替の基準だけ本陣の中心へ置く。
    const [mx, mz] = W(0, M.z), my = this.heightAt(mx, mz);
    maku.position.set(mx, my, mz);
    for (const [parts, distance] of [[cloths, 0], [coarseCloths, 65]]) {
      const geo = mergeGeometries(parts); geo.translate(-mx, -my, -mz);
      for (const part of parts) part.dispose();
      const mesh = new THREE.Mesh(geo, clothMat); mesh.receiveShadow = true;
      maku.addLevel(mesh, distance);
    }
    // 馬印：大将の後ろに高く立てる金の扇
    const [ux, uz] = W(0, M.z - hd - 0.8), uy = this.heightAt(ux, uz);
    const pole = new THREE.CylinderGeometry(0.05, 0.06, 7, 5); pole.translate(ux, uy + 3.5, uz); armyPart(wood, pole, 0x2a2018, 0);
    const fan = new THREE.CircleGeometry(0.9, 10, 0, Math.PI); fan.rotateY(facing); fan.translate(ux, uy + 6.6, uz); armyPart(wood, fan, 0xc9a040, 0);
    armyPart(wood, new THREE.CircleGeometry(0.9, 10, 0, Math.PI).rotateY(facing + Math.PI).translate(ux, uy + 6.6, uz), 0xb89030, 0);
    const wm = new THREE.Mesh(mergeGeometries(wood), new THREE.MeshLambertMaterial({ vertexColors: true }));
    grp.add(maku, wm);
  }

  // 合戦の矢（細い棒を弧に沿って飛ばす。落ちたら少しの間地面に刺さったまま）
  buildClashArrows() {
    const CAP = 280;
    const g = new THREE.BoxGeometry(0.025, 0.025, 0.9);
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x2e241a }), CAP);
    mesh.count = 0; mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.clashArrows = { mesh, list: [], CAP };
    return this.clashArrows;
  }

  updateClashArrows(dt) {
    const A = this.clashArrows;
    if (!A) return;
    const m4 = _caM4, q = _caQ, p = _caP, d = _caD, s = _caS, zf = _caZ;
    let n = 0;
    for (let i = A.list.length - 1; i >= 0; i--) {
      const a = A.list[i];
      a.t += dt;
      // K708：落ちた時に、その下の塊の兵が倒れるかを決める（落ちる前に倒さない）
      if (a.onLand && a.t >= a.dur) { const f = a.onLand; a.onLand = null; f(); }
      // 外れ矢を残さない戦では、軽い乱戦の矢も着地で返す。
      if (a.t > a.dur + (this.def.noGroundArrows ? 0 : 6)) { A.list.splice(i, 1); continue; }
    }
    for (const a of A.list) {
      if (a.t < 0) continue;
      const k = Math.min(1, a.t / a.dur);
      const x = a.x0 + (a.x1 - a.x0) * k, z = a.z0 + (a.z1 - a.z0) * k;
      const y0 = this.heightAt(a.x0, a.z0) + 2, y1 = this.heightAt(a.x1, a.z1) + 0.25;
      const y = y0 + (y1 - y0) * k + a.h * 4 * k * (1 - k);
      d.set(a.x1 - a.x0, (y1 - y0) + a.h * 4 * (1 - 2 * Math.min(k, 0.98)), a.z1 - a.z0).normalize();
      // 飛んだ距離を傾きにすると、長射程ほど矢が地面に寝て黒い横線になる。
      if (k >= 1) d.y = -Math.max(0.8, Math.abs(d.y));
      d.normalize();
      q.setFromUnitVectors(zf, d);
      p.set(x, y, z);
      m4.compose(p, q, s);
      A.mesh.setMatrixAt(n++, m4);
      if (n >= A.CAP) break;
    }
    A.mesh.count = n;
    if (n) A.mesh.instanceMatrix.needsUpdate = true;
  }
}
