// ======================================================================
// 軍勢の厚み・陣立ての「描く」側（army_depth_view.js。考えは army_depth.js・使い方は docs/army_depth_howto.md）
//   備ごとに軽い大軍（addDistantArmy。霧の手前は描かれず本物の兵だけ＝flat_rule.js）・大旗（幟）一本。
//   本陣は陣幕・馬印・総大将（座る／立つ／騎乗を危機の段で替える）。使番は騎馬一騎が実際に走る。援軍は土煙と旗。
//   隊列維持度：100＝槍の向きが揃う（uFieldRanks）／組み合うと槍を下ろす（uCharge）／退く・敗走は背を向ける（moveTo の back・rout）
//   大旗：整然＝真っ直ぐ／苦戦＝傾いてばらつく／後退＝隊と共に後ろへ／敗走・大将討死＝倒れる
// 本物の兵は作らない（勝ち負け・bot を変えない）。形と材質は支度の時に一度だけ作り、毎コマ new しない。
// 重さ：軽い兵の数は戦ごとに上限（携帯 900・ほか 1600）。考えは 0.5 秒に一度、描く側も考えた時だけ動かす。
// ======================================================================
import * as THREE from 'three';
import { makeDepthArmy, depthTick, lookOf, ST } from './army_depth.js';
import { nobori, jinmaku, umajirushi, solidSeg } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { tr as f75tr, isEn as f75isEn } from './i18n.js';
const F75MARK = typeof location !== 'undefined' && /[?&]f75mark=1/.test(location.search);   // 12/25 F75：英語の時だけ名札の字を英語にする（?f75mark=1・既定切）
import { memBudgetScale } from './device_tier.js';
import { sfx } from './audio.js';
import { fieldNamesShown, fieldNameRects } from './field_signs.js';
import { jinmakuTexture } from './textures.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { afterSetup } from './setup_steps.js';
import { FLAT } from './flat_rule.js';
import { EffectSprites } from './effect_sprites.js';
import { K2011FX, fxBook } from './fx_books.js';
import { onF84Exit } from './f84_leak.js';
import { drTag } from './depth_lead.js';   // 12/31 K1996：陣立ての備の大将を名の武将として立てる

// 12/06 kaito「兵数変わってない、くそ」：plan.budgetK（携帯の記憶が少ない時は半分）・menKMax・sonaeMax で、ひしめく大合戦の備を厚く描く
const bk = (plan) => (plan.budgetK || 1) * (MEM_TIGHT ? 0.5 : 1);
const BUDGET = MEM_TIGHT ? Math.round(900 * memBudgetScale()) : 1600;   // 一つの戦の軽い兵の数
const BIG_FLAGS = MEM_TIGHT ? 10 : 18;   // 大旗（幟）の数
let dustMat = null;
function dustMaterial() {
  if (dustMat) return dustMat;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(176,156,120,0.55)'); gr.addColorStop(0.6, 'rgba(160,142,110,0.22)'); gr.addColorStop(1, 'rgba(150,135,105,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  dustMat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true });
  return dustMat;
}

// 戦の setup の後に呼ぶ。plan = { A: 表, B: 表, honjinView: { A: true, B: false } }。返す V を rt.flags.depth に置く。
// 12/07 K798（kaito「関ヶ原は軍勢がひしめき合う大合戦。もちろん関ヶ原だけじゃなく」）：関ヶ原の K795「遠い備は描いた兵、60m に入れば本物へ」を
//   陣立て表のある戦すべての既定に。表に wake を書かない戦は wake:true・sayuFar 6（関ヶ原の今の値。足もと 6m の外は描いたまま、
//   本物の枠〔def.wakeRoom〕が空いていれば 60m で本物へ替わる。枠が埋まっていても描いた兵は消えない＝K799「近づいたら消えたら許さない」）。
//   籠城の戦（def.noWake）と表で wake:false と書いた戦は前のまま。本物の上限は def.wakeRoom（既定 250）。?k798=0 で前
const K798 = () => !/[?&]k798=0\b/.test(globalThis.location?.search || '');
function wakePlan(rt, plan) {
  if (!plan || plan.wake !== undefined || rt.def?.noWake || !K798()) return plan;
  return { ...plan, wake: true, sayuFar: plan.sayuFar === undefined || plan.sayuFar === true ? 6 : plan.sayuFar };
}
export function depthSetup(rt, plan) {
  const W = rt.world;
  plan = wakePlan(rt, plan);
  const V = { plan, A: makeDepthArmy({ ...plan.A, team: plan.A.team ?? 0 }), B: plan.B ? makeDepthArmy({ ...plan.B, team: plan.B.team ?? 1 }) : null,
    vis: new Map(), flags: [], honjin: [], couriers: [], dust: [], names: [], t: 0, left: BUDGET * bk(plan), bigLeft: plan.bigFlags ?? BIG_FLAGS };   // plan.bigFlags：大名の陣が多い戦（真田丸の包囲 27備）は全ての陣に幟を
  const lf = W.lastFocus; W.lastFocus = rt.def.spawn ? { x: rt.def.spawn.x, z: rt.def.spawn.z } : lf;
  // plan.byMen：布陣図どおりの兵数の比で軽い兵を配る（kaito 11/9「布陣図通りの兵数」docs/fujin_all_1109.md）。
  //   両軍の描く備の名目の兵数を足し、予算に収まる一人あたりの数で割る。三万の本陣と二千の備が 15:1 に見える。書かない戦は今のまま。
  if (plan.byMen) {
    let tot = 0;
    for (const D of [V.A, V.B]) if (D) for (const s of D.sonae) if (s.o.show !== false && (!s.o.bind || tailOn(V, s))) tot += Math.max(0, s.men) * (s.o.bind ? TAIL_SHARE : 1);
    V.menK = tot > 0 ? Math.min(V.plan.menKMax || 1 / 25, BUDGET * bk(V.plan) * 0.92 / tot) : 0;   // 上限 二十五人に一人（11/10 クラウド厚み係：四十人に一人では予算の三割しか使わない戦が多かった）
  }
  try {
    for (const D of [V.A, V.B]) if (D) buildSide(rt, V, D);
  } finally { W.lastFocus = lf; }
  for (const n of V.names) rt.scene.add(n.sp);
  if (V.maku) buildCampMaku(rt, V);
  rt.flags.depth = V;
  return V;
}

// 動かない陣の陣幕：横幅は幟の列＋左右に余り、奥行き 12m、前（向き）に 6m の口。地形に沿わせて 3m ごとに折る。
//   家紋ごとに形を一つにまとめ、描くのは家紋の数だけ（毎コマ動かさない）
function campMakuQuads(W, V, x, z, facing, mon, nFlags) {
  const half = Math.max(8, ((nFlags >> 1) * 3.6 + 3.6) + 3), hd = 6, gap = 3;
  const fx = Math.sin(facing), fz = Math.cos(facing), rx = Math.cos(facing), rz = -Math.sin(facing);
  const P = (u, v) => [x + rx * u + fx * v, z + rz * u + fz * v];
  const segs = [[P(-half, hd), P(-gap, hd)], [P(gap, hd), P(half, hd)], [P(half, hd), P(half, -hd)], [P(half, -hd), P(-half, -hd)], [P(-half, -hd), P(-half, hd)]];
  const list = (V.maku ??= new Map()).get(mon) ?? [];
  V.maku.set(mon, list);
  // 12/05 K168 クラウドか：幕に当たりが無く、本人が幕を素通りできた。張った幕の続きごとに細い当たり（口の6m は空けたまま）。
  //   兵にも当てると真田丸で味方が幕を400秒に50回横切るのは0になったが、act bot で浅野の備が幕の角（-98,124）に詰まった（★★）ので、
  //   今は本人だけを止める（playerOnly）。兵が幕を回り込む道は別の直し。plan.campMakuSolid === false の戦は前のまま当たり無し
  const solid = V.plan.campMakuSolid !== false;
  for (const [[ax, az], [bx, bz]] of segs) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3));
    let run = null;
    const close = () => { if (run && solid) Object.assign(solidSeg(run[0], run[1], run[2], run[3], 0.12), { playerOnly: true }); run = null; };
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      if (W.waterDepthAt?.(x0, z0) > 0.25 || W.waterDepthAt?.(x1, z1) > 0.25) { close(); continue; }
      list.push([x0, z0, W.heightAt(x0, z0), x1, z1, W.heightAt(x1, z1), len * t0 / 3, len * t1 / 3]);
      if (run) { run[2] = x1; run[3] = z1; } else run = [x0, z0, x1, z1];
    }
    close();
  }
}
function buildCampMaku(rt, V) {
  for (const [mon, list] of V.maku) {
    if (!list.length) continue;
    const pos = new Float32Array(list.length * 18), uv = new Float32Array(list.length * 12);
    let p = 0, q = 0;
    for (const [x0, z0, y0, x1, z1, y1, u0, u1] of list) {
      const lo0 = y0 + 0.35, hi0 = y0 + 2.0, lo1 = y1 + 0.35, hi1 = y1 + 2.0;
      pos.set([x0, lo0, z0, x1, lo1, z1, x1, hi1, z1, x0, lo0, z0, x1, hi1, z1, x0, hi0, z0], p); p += 18;
      uv.set([u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1], q); q += 12;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const tex = jinmakuTexture(mon).clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    m.material.userData.jinMon = mon || '';   // 11/19 K365（cloud-05）：陣幕の紋の照らしの道具が読む
    m.userData.campMaku = true;
    rt.scene.add(m);
  }
}

function buildSide(rt, V, D) {
  const W = rt.world, P = D.P;
  // 前の層から先に数を配る（予算が尽きたら後ろは旗だけ）
  const order = D.sonae.slice().sort((a, b) => layerRank(a) - layerRank(b));
  for (const s of order) {
    if (s.o.show === false) continue;
    if (s.o.bind) { if (tailOn(V, s)) buildTail(rt, V, D, s); continue; }
    const want = V.menK ? Math.max(12, Math.min(V.plan.sonaeMax || 480, Math.round(s.men * V.menK))) : Math.min(160, s.show.mid + s.show.far >> (s.layer === 'konida' ? 2 : 0));
    const n = Math.min(want, V.left);
    const kind = s.layer === 'honjin' ? 'honjin' : s.layer === 'hatamoto' || s.roles.騎馬 > s.men * 0.3 ? 'cavalry' : 'mixed';
    const wide = V.menK ? Math.max(10, Math.min(V.plan.sonaeMax ? 160 : 110, Math.sqrt(n) * (V.plan.sonaeMax ? 2.4 : 3.4))) : Math.max(10, Math.min(46, Math.sqrt(s.men) * 1.4 * 4 / D.mpu + 8)), deep = Math.max(6, wide * 0.35);
    let g = null;
    const wet = W.waterDepthAt?.(s.x, s.z) > 0.25;   // 川・池に備を立てない（考えだけ持つ）
    if (n >= 12 && !wet) {
      V.left -= n;
      g = W.addDistantArmy({ x: s.x, z: s.z, w: wide, d: deep, count: n, facing: D.facing, armor: s.armor ?? P.armor, flag: s.flag || P.flag, team: D.team,
        kind, seed: 7100 + D.team * 97 + s.i * 7, host: false, farFill: true, flagRate: P.flagRate ?? 0.18,
        // 12/06 K781（関ヶ原の大谷・小西・宇喜多の二の備…）：表の sayuFar の戦は noFake でも軽い備を描く。本人の 80m の内は描かない（K781 の左右の翼と同じく霧の手前で見える。近い備の前の列は本物＝depth_real.js）。?k781jin=0 で前
        ...(V.plan.sayuFar && !/[?&]k781jin=0\b/.test(globalThis.location?.search || '') ? { sayu: true, fakeNear: V.plan.sayuFar === true ? 80 : V.plan.sayuFar, ...(V.plan.wake ? { fakeStag: 4 } : {}) } : {}) });
      if (g?.army) { g.army.noWake = !V.plan.wake; if (V.plan.wake) g.army.wakeOn = true; drTag(g.army, s); }   // 12/31 K1996：大将の名を結ぶ（depth_lead.js）
      if (g?.army) g.army.menShow = s.men;   // 12/15 見せの兵（ghost_depth.js）が近い備の箱を人数に見合う数で埋める   // 12/06 plan.wake：近づいた備は本物の兵へ替わる
      if (g && s.state === ST.AWAY) g.visible = false;
    }
    let flag = null;
    // 11/20 K470（kaito「旗だけ立つ所を無くす」・cloud-20 の照らし①）：兵の束（g）を持たない備（予算が尽きた後ろ・川の上）は大旗も幟の列も立てない
    if (g && V.bigLeft > 0 && s.layer !== 'konida' && (s.taisho || s.layer === 'honjin')) {
      V.bigLeft--;
      flag = nobori(W, s.x, s.z, s.flag || P.flag || 'tokugawa', V.plan.flagHeight ?? (s.layer === 'honjin' ? 7 : 6));
      flag.userData.base = { rx: flag.rotation.x, rz: flag.rotation.z };
      flag.visible = s.state !== ST.AWAY;
      rt.scene.add(flag);
    }
    // plan.campFlags（11/14 クラウドか K286）：動かない陣（hold）は、大旗の横に幟を何本か一列に立てて陣所に見せる。
    //   兵の絵は出さない（noFake の戦も幟は兵ではない）。幟は束で描くので軽い。動かない陣だけなので毎コマ動かさない
    let extra = null;
    if (flag && V.plan.campFlags > 1 && s.o.hold && s.layer !== 'konida') {
      extra = [];
      const k = V.plan.campFlags - 1, cf = Math.cos(D.facing), sf = Math.sin(D.facing), h0 = V.plan.flagHeight ?? 6;
      for (let j = 0; j < k; j++) {
        const off = (j >> 1) * 3.6 + 3.6, sgn = j & 1 ? -1 : 1, back = ((j * 7 + s.i) % 3) * 0.9;
        const x = s.x + cf * off * sgn + sf * back, z = s.z - sf * off * sgn + cf * back;
        if (W.waterDepthAt?.(x, z) > 0.25) continue;
        // 11/22 K564（真田丸 iPhone 高 120秒 278〜292）：高さごとに幟の形が別になり、陣の幟の列が三つの高さ×布三形で束（noboriBatch）を割っていた。
        //   形は大旗と同じ高さ h0 で作り、低さは組の縦の縮みで写す（b_k11_sanadamaru.js の幟と同じ手）
        const e = nobori(W, x, z, s.flag || P.flag || 'tokugawa', h0);
        e.scale.y *= 0.82 + ((j + s.i) % 3) * 0.06;
        e.userData.base = { rx: e.rotation.x, rz: e.rotation.z };
        e.visible = flag.visible;
        rt.scene.add(e); extra.push(e);
      }
      // 陣幕（11/15 クラウドわ K286）：幟の列を囲む幕を一枚の形にまとめて張る（真上から陣所に見える）。兵ではない・当たりは幕の辺に細く・本人だけ（12/05 K168）
      // 12/06 kaito「陣の後ろにいた これっておかしいよね」：幕は備の真ん中に張っていたので、兵が幕の後ろに立って見えた。wakeSwap の戦（関ヶ原）は幕を兵の後ろへ下げる
      const mb = rt.def.wakeSwap && g ? deep + 10 : 0;
      // 12/11 クラウドか（kaito_play_1211 真田丸）：戦のファイルが同じ所に本陣（陣幕・馬繋ぎ）を張る備は o.noMaku で幕を重ねない（二重の幕が袋を作った）
      if (flag.visible && V.plan.campMaku !== false && !s.o?.noMaku) campMakuQuads(W, V, s.x - Math.sin(D.facing) * mb, s.z - Math.cos(D.facing) * mb, D.facing, s.flag || P.flag || 'tokugawa', V.plan.campFlags);
    }
    V.vis.set(s, { g, flag, extra, wide, last: '', lx: s.x, lz: s.z, dust: null });
    // 11/18 クラウド 真田丸の持ち主（renraku 1950）：城の内の陣（o.noName）は名を出さない。目の届く先の名は奥行きを見ずに手前へ寄せて描くので、丸の塀の上に浮いて丸の内に居るように見えた
    if (V.plan.sonaeNames && s.taisho && s.layer !== 'konida' && !s.o?.noName) V.names.push({ s, sp: nameSprite(s.taisho, D.team), w: 0 });
    if (s.from && s.arrive > 0) V.vis.get(s).dust = makeDust(rt, V, s);
  }
  // 本陣（5）：陣幕・馬印・総大将。戦がもう本陣を作っている時は honjinView を false に
  if (V.plan.honjinView?.[D === V.A ? 'A' : 'B'] !== false) {
    const hx = D.honjin.x, hz = D.honjin.z;
    rt.scene.add(jinmaku(W, hx, hz, 14, 10, 5, { mon: P.flag }));
    // 馬印は戦が P.uma で渡した物か、家の確かな物（織田の金の唐傘・徳川の金扇・明智の四手。props.js jinCamp と同じ決まり）だけ。
    //   前は指定が無いとみな家康の金扇で、本能寺の明智・有岡の荒木の本陣にも金扇が立った（K365 11/18）
    // 11/19 K365 クラウド38：家の既定の馬印は持ち主の物。戦の定義の総大将（def.taisho）が別の人なら立てない
    //   （越前の峠口は丹羽長秀の本陣で信長は敦賀にいたのに、信長の金の唐傘が立っていた）
    const UMA_OWNER = { kasa: '織田信長', ogi: '徳川家康', shide: '明智光秀' };
    const chief = rt.def?.taisho?.[D === V.A ? 'a' : 'b']?.name;
    let umaKind = P.uma ?? ({ oda: 'kasa', eiraku: 'kasa', tokugawa: 'ogi', akechi: 'shide' })[P.flag];
    if (P.uma == null && umaKind && chief && chief !== UMA_OWNER[umaKind]) umaKind = null;
    const uma = umaKind ? umajirushi(W, hx - 4, hz - 3, 0, umaKind) : null;
    if (uma) { uma.position.y = W.heightAt(hx - 4, hz - 3); rt.scene.add(uma); }
    const pose = {};
    for (const [k, list] of [['seated', [{ k: 'seated', general: 1 }]], ['standing', [{ k: 'samurai', general: 1 }]], ['mounted', [{ k: 'rider', general: 1 }]]]) {
      const people = list.map((p) => ({ ...p, x: hx, z: hz + 1, facing: D.facing }))
        .concat([[-1.6, 0.6], [1.6, 0.6], [-1, -1.4], [1, -1.4]].map(([dx, dz]) => ({ k: 'samurai', x: hx + dx, z: hz + 1 + dz, facing: D.facing })));
      const g = W.addDistantArmy({ x: hx, z: hz + 1, w: 6, d: 4, people, facing: D.facing, armor: P.armor, flag: P.flag, team: D.team, kind: 'honjin', seed: 7700 + D.team, host: false, farFill: true });
      if (g?.army) g.army.noWake = true;
      g.visible = k === 'seated';
      pose[k] = g;
    }
    V.honjin.push({ D, uma, pose, shown: 'seated' });
  }
  // 使番（29）：騎馬一騎ずつ。使い回す
  for (let i = 0; i < 3; i++) {
    const g = W.addDistantArmy({ x: D.honjin.x, z: D.honjin.z, w: 2, d: 2, people: [{ k: 'rider', x: D.honjin.x, z: D.honjin.z, facing: D.facing, flag: 1 }],
      facing: D.facing, armor: P.armor, flag: P.flag, team: D.team, kind: 'cavalry', seed: 7800 + D.team * 5 + i, host: false, farFill: true });
    if (g?.army) g.army.noWake = true;
    g.visible = false;
    V.couriers.push({ D, g, c: null });
  }
}
// 本物の隊に結んだ備の後ろの列（kaito 11/9「布陣図どおりの兵数」）：本物の兵は数十人でも、八千の備なら後ろに軽い兵の列を付ける。
//   plan.bindTail（か備の tail: true）の戦だけ。列は本物の隊の真ん中から軍の後ろへ下がった所に付いて歩き、
//   本人から 60m 内・隊が崩れた・居ない間は描かない（板の兵を近くに見せない決まり）。考え・勝ち負けには入らない。
const TAIL_SHARE = 0.7;   // 名目の兵のうち、後ろの列に回す割合（残りは本物の兵が受け持つ）
const tailOn = (V, s) => s.o.tail ?? !!V.plan.bindTail;
function buildTail(rt, V, D, s) {
  const W = rt.world;
  const want = V.menK ? Math.max(12, Math.min(V.plan.sonaeMax || 420, Math.round(s.men * TAIL_SHARE * V.menK))) : Math.min(120, s.show.mid + s.show.far >> 1);
  const n = Math.min(want, V.left);
  if (n < 12) return;
  V.left -= n;
  const wide = Math.max(10, Math.min(90, Math.sqrt(n) * 3.2)), deep = Math.max(6, wide * 0.35);
  const lim = (W.def?.moveLim || 176) - wide * 0.18 - 6, cl = (v) => Math.max(-lim, Math.min(lim, v));   // 11/18：作る所も端の内へ（一宮城の旗本の列が z -190 に出来た）
  const g = W.addDistantArmy({ x: cl(s.x), z: cl(s.z), w: wide, d: deep, count: n, facing: D.facing, armor: s.armor ?? D.P.armor, flag: s.flag || D.P.flag, team: D.team,
    kind: 'mixed', seed: 7300 + D.team * 97 + s.i * 7, host: false, farFill: true, flagRate: D.P.flagRate ?? 0.18,
    // 12/06：noFake の戦（関ヶ原）は sayu で無いと空の入れ物になり、本物の隊の後ろの厚い層が一人も出なかった
    ...(V.plan.sayuFar && !/[?&]k781jin=0\b/.test(globalThis.location?.search || '') ? { sayu: true, fakeNear: V.plan.sayuFar === true ? 80 : V.plan.sayuFar, ...(V.plan.wake ? { fakeStag: 4 } : {}) } : {}) });
  if (!g) return;
  if (g.army) { g.army.noWake = !V.plan.wake; if (V.plan.wake) g.army.wakeOn = true; drTag(g.army, s); }   // 12/31 K1996
  if (g.army) g.army.menShow = Math.round(s.men * TAIL_SHARE);   // 12/15 見せの兵（ghost_depth.js）
  g.visible = false;
  V.tails ||= [];
  V.tails.push({ s, g, face: D.facing, back: 10 + deep * 0.5 + (s.o.tailBack || 0), wide, deep, team: D.team, push: 0, lx: null, lz: null });
}
// 12/12 16:55 UTC クラウド 山崎の持ち主（act bot --mobile 536秒★『戦う兵が遠景の大軍の中に埋もれる』：斎藤利三の先手に結んだ後ろの列 #11 (-41,22) の中に
//   高山右近の隊の本物の兵 9人）：本物の隊が斬り合いで押し込むと、回り込んだ相手の本物の兵が隊の真後ろの列に入る。一秒ごとに列の箱の中の
//   相手の本物の兵を数え、三人を越えたら列を八m ずつ後ろへ下げる（三十二m まで。空けば一秒ごとに二m 戻す）。動きは今の moveTo のまま歩かせる。全戦共通・?k1212tb=0 で前
const K1212TB = !/[?&]k1212tb=0\b/.test(globalThis.location?.search || '');
function tailCountOne(u, T, nt) {
  const px = u.pos.x, pz = u.pos.z;
  for (let ti = 0; ti < nt; ti++) { const v = T[ti];
    if (!v.g.visible || v.lx == null) continue;
    const dx = px - v.lx, dz = pz - v.lz, r = v.wide * 0.5 + 2;
    if (dx * dx + dz * dz >= r * r) continue;
    if (u.team !== v.team) v._in++;
    else if (K1212TB3 && v._bg && u.group !== v._bg && !u.fleeing) { v._own++; v._ox += dx; v._oz += dz; }
  }
}
function tailPush(rt, V) {
  const T = V.tails, U = rt.army?.units; if (!U) return;
  for (const v of T) { v._in = 0; v._own = 0; v._ox = 0; v._oz = 0; if (K1212TB3) { const bg = v.s.o.bind?.(rt); v._bg = bg && bg.units ? bg : null; } }
  // 12/13 クラウドわ（重さ・GC）：兵ごとに列の for…of の入れ物を作り捨てていた。番号読みに（同じ順・同じ答え）
  //   一秒一度の輪は最適化されず小数を箱に入れていた（関ヶ原 60秒 40コマで 0.56MB）ので、兵一人分を小さな関数に出して早く最適化させる
  for (let ui = 0, nu = U.length, nt = T.length; ui < nu; ui++) { const u = U[ui];
    if (!u.alive || u.gone || u.type === 'dummy' || u.type === 'porter') continue;
    tailCountOne(u, T, nt);
  }
  // 12/12 18:45 UTC クラウド 関ヶ原（徳川編 k06）の持ち主（描かずの遠景の照らし 600秒：福島正則の隊に結んだ後ろの列 #7 (-516,96) の中に
  //   同じ東軍の『福島の後備』の本物の兵 7人＝act bot ★★「戦う兵が遠景の大軍の中に埋もれる」）：味方の別の隊が列の中に入っても数えていなかった。
  //   結んだ隊の外の味方の本物の兵が三人を越えたら、列をその兵の居ない側へ横に一つ分ずらす（後ろへ下げると後詰の上へ重なるため）。
  //   空いても八秒は戻さない（tb2 と同じ）。全戦共通・?k1212tb3=0 で前
  for (const v of T) {
    if (v._own > (K1212TB4 ? 2 : 3)) {
      const rx = Math.cos(v.face), rz = -Math.sin(v.face);   // 列の右手
      const sd = (v._ox * rx + v._oz * rz) / v._own;
      v.side = (sd > 0 ? -1 : 1) * (v.wide * 0.9 + 6); v.sideHold = 8;
    } else if (v.side && (v.sideHold = (v.sideHold || 0) - 1) <= 0 && v._own === 0) v.side = 0;
  }
  // 12/12 18:20 UTC クラウド 山崎の持ち主（act bot --mobile 541秒★★10回：#11 に高山の隊の味方 6人）：下げた列が空いた途端に一秒二m で戻り、
  //   押し合う本物の兵の上へまた歩いて重なった（下げる・戻るの揺れ）。下げたら八秒は戻さず、重なりが二人を越える間も戻さない。18:40 の bot で #11 に味方 4人★が残り、三人で下げる。?k1212tb2=0 で前
  for (const v of T) {
    if (v._in > (K1212TB4 ? 1 : K1212TB2 ? 2 : 3)) { v.push = Math.min(32, (v.push || 0) + 8); v.pushHold = 8; }
    else if (K1212TB2 && ((v.pushHold = (v.pushHold || 0) - 1) > 0 || v._in > 1)) continue;
    else v.push = Math.max(0, (v.push || 0) - 2);
  }
}
const K1212TB2 = !/[?&]k1212tb2=0\b/.test(globalThis.location?.search || '');
// 12/12 21:15 UTC クラウド 山崎の持ち主（tw の後の act bot 481秒★『味方・敵 4人が遠景の大軍 #11 の中』＝斎藤利三の先手の後ろの列に、高山の隊と斎藤勢が斬り合いで押し込む）：
//   列を下げる数えを一段早める（相手の本物の兵が二人で下げる・結んだ隊の外の味方が三人で横へずらす）。全戦共通・?k1212tb4=0 で前
const K1212TB4 = !/[?&]k1212tb4=0\b/.test(globalThis.location?.search || '');
// 12/12 18:55 UTC クラウド 関ヶ原（徳川編 k06）の持ち主（act bot --mobile 561秒★★34回「敵の兵 15人が遠景の大軍 #37 の中」＝描かずの照らしで #37 は
//   陣立て表の宇喜多の二陣〔ukita2・描いた備〕。前へ出る描いた備が、天満山の麓で斬り合う本物の宇喜多勢の上へ歩いて重なった）：描いた備（結ばない備）は、
//   行き先の箱の中に本物の兵（近づいて替わった『備の兵』は除く）が三人を越えて居れば、その時は歩かせない（考えの位置は今のまま・描く側だけ）。全戦共通・?k1212sb=0 で前
const K1212SB = !/[?&]k1212sb=0\b/.test(globalThis.location?.search || '');
const K1213SH = !/[?&]k1213sh=0\b/.test(globalThis.location?.search || '');
const K1219WK = !/[?&]k1219wk=0\b/.test(globalThis.location?.search || '');
const _wkV = new THREE.Vector3();
// 歩いている描いた備の今の真ん中（兵の束の真ん中に A.off を足して世界へ。world_army_scene.js の yieldArmyStep と同じ測り）。行き先から八m 内なら見ない（上の行き先の見張りに任せる）
function walkBox(rt, v) {
  const A = v.g.army, P = A?.parts, p = rt.player?.u?.pos, bs = P?.body?.boundingSphere; if (!bs || !p) return false;
  _wkV.copy(bs.center); if (A.off) { _wkV.x += A.off.x || 0; _wkV.z += A.off.z || 0; } _wkV.applyMatrix4(P.body.matrixWorld);
  if (Math.hypot(_wkV.x - v.lx, _wkV.z - v.lz) < 8) return false;
  if (Math.hypot(p.x - _wkV.x, p.z - _wkV.z) < 60 + v.wide * 0.5) return false;
  return realIn(rt, _wkV.x, _wkV.z, v.wide);
}
const _ri = { n: 0, x: 0, z: 0, r2: 0 };
const _riVisit = (u) => { if (u.alive && !u.gone && u.type !== 'dummy' && u.type !== 'porter' && u.group?.name !== '備の兵' && (u.pos.x - _ri.x) ** 2 + (u.pos.z - _ri.z) ** 2 < _ri.r2) _ri.n++; };
function realIn(rt, x, z, wide) {
  const A = rt.army; if (!A?.forNear) return false;
  const r = (wide || 20) * 0.5 + 2; _ri.n = 0; _ri.x = x; _ri.z = z; _ri.r2 = r * r; A.forNear(x, z, r, _riVisit);
  return _ri.n > 3;
}
const K1212TB3 = !/[?&]k1212tb3=0\b/.test(globalThis.location?.search || '');
const K1212TW = !/[?&]k1212tw=0\b/.test(globalThis.location?.search || '');
const _fi = { n: 0, x: 0, z: 0, r2: 0, team: 0 };
const _fiVisit = (u) => { if (u.alive && !u.gone && !u.fleeing && u.team !== _fi.team && u.type !== 'dummy' && u.type !== 'porter' && u.pos && (u.pos.x - _fi.x) ** 2 + (u.pos.z - _fi.z) ** 2 < _fi.r2) _fi.n++; };
function foeIn(rt, x, z, wide, team) {
  const A = rt.army; if (!A?.forNear) return false;
  const r = (wide || 20) * 0.5 + 2; _fi.n = 0; _fi.x = x; _fi.z = z; _fi.r2 = r * r; _fi.team = team; A.forNear(x, z, r, _fiVisit);
  return _fi.n > 2;
}
const K1756NOW = { now: typeof location === 'undefined' || !/[?&]k1756now=0(&|$)/.test(location.search) };
const K1212TJ = !/[?&]k1212tj=0\b/.test(globalThis.location?.search || '');
const K1212TX = !/[?&]k1212tx=0\b/.test(globalThis.location?.search || '');
// 12/19 05:20 UTC クラウド 山崎の持ち主（04:45 の [未]・act bot 481秒★★10回『味方 4〜5人が遠景の大軍 #9 の中』＝描かずの照らしで #9 は秀吉の旗本に結んだ後ろの列。
//   旗本は本陣から動かないので列も止まったまま、その上を陣立ての表の本物の備〔高山・池田・羽柴の後備え〕が南の端から北へ上って横切った。
//   tx は列が遅れて歩く間だけ、tb3 の横ずらしは六十m を一秒一・六m で歩くので間に合わない）：列の立つ箱に、結んだ隊の外の本物の兵
//   （味方も・近づいて替わった『備の兵』は除く）が三人を越えて入ったら、その間と空いてから四秒は列を隠す（考えの位置と数は今のまま・描く側だけ）。全戦共通・?k1219to=0 で前
const K1219TO = !/[?&]k1219to=0\b/.test(globalThis.location?.search || '');
// 12/23 05:50 UTC クラウド 山崎の持ち主（act bot 526秒★6回『味方の兵 4人が遠景の大軍 #1（中心 -48,149・17人）の中 (-48,147)』＝#1 は buildTail の後ろの列。
//   上の数えは結んだ隊の兵を外すので、結んだ隊の本物の兵が斬り合い・退きで隊の真後ろ（列の立つ所）へ下がると、列がその上に立ったまま埋もれた）：
//   結んだ隊の兵も、列の兵が立つ長四角（横 wide・奥 deep に一m 足した内）に入った者は数える（隊の前の列は長四角の外なので、いつもの隊では数えない）。全戦共通・?k1223tow=0 で前
const K1223TOW = !/[?&]k1223tow=0\b/.test(globalThis.location?.search || '');
// 12/23 F51（K564 戦の後に前の戦を掴む・?f51leak=1 の時だけ）：_to・_tw の bg（数える組）が使い終えた後もモジュールに残り、前の戦の組→_atFoT→前の戦（Battle）を
//   題の画面の間ずっと掴んでいた（小谷・iPad の道・六本の旗入り 90 秒のヒープの写しの根からの道）。数え終えたら外す（数える答えは同じ）
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);
const _to = { n: 0, x: 0, z: 0, r2: 0, bg: null, fx: 0, fz: 0, hw: 0, hd: 0 };
const _toVisit = (u) => { if (!u.alive || u.gone || u.type === 'dummy' || u.type === 'porter' || u.group?.name === '備の兵') return; const dx = u.pos.x - _to.x, dz = u.pos.z - _to.z; if (dx * dx + dz * dz >= _to.r2) return;
  if (u.group !== _to.bg) { _to.n++; return; }
  if (_to.hw && Math.abs(dx * _to.fx + dz * _to.fz) < _to.hd && Math.abs(dx * _to.fz - dz * _to.fx) < _to.hw) _to.n++; };
function tailOcc(rt, v, x, z) {
  const R = rt.army; if (!R?.forNear) return false;
  const r = v.wide * 0.5 + 2, bg = v.s.o.bind?.(rt);
  _to.n = 0; _to.x = x; _to.z = z; _to.r2 = r * r; _to.bg = bg && bg.units ? bg : null;
  _to.fx = Math.sin(v.face); _to.fz = Math.cos(v.face); _to.hw = K1223TOW && _to.bg ? v.wide * 0.5 + 1 : 0; _to.hd = v.deep * 0.5 + 1;
  R.forNear(x, z, r, _toVisit);
  if (F51LEAK) _to.bg = null;
  return _to.n > 3;
}
const _tw = { n: 0, x: 0, z: 0, r2: 0, bg: null }, _twV = new THREE.Vector3();
// 12/23 F84（?f84leak=1 の時だけ呼ばれる）：見回りの控えの _tw.bg・_to.bg（最後に見た組）→ 組の onArrive（b_odani.js の閉じ包み）→ 前の戦（Battle）が、題へ戻った後も残った
//   （iPhone の見なし・旗を全部と ?f84leak の柵の手を入れた小谷 90 秒のヒープの写しで、根からの道はこれ一本）。次の見回りで必ず書き直す控えなので空にする
onF84Exit(() => { _tw.bg = null; _to.bg = null; });
const _twVisit = (u) => { if (u.alive && !u.gone && u.type !== 'dummy' && u.type !== 'porter' && u.group !== _tw.bg && u.group?.name !== '備の兵' && (u.pos.x - _tw.x) ** 2 + (u.pos.z - _tw.z) ** 2 < _tw.r2) _tw.n++; };
function tailCross(rt, v, bx, bz) {
  const A = v.g.army, R = rt.army; if (!A.tw || !R?.forNear) return false;
  _twV.set(A.off.x + (A.cx || 0), 0, A.off.z + (A.cz || 0)); v.g.localToWorld(_twV);
  if (Math.hypot(bx - _twV.x, bz - _twV.z) < 12) return false;
  const r = v.wide * 0.5 + 2, bg = v.s.o.bind?.(rt);
  _tw.n = 0; _tw.x = _twV.x; _tw.z = _twV.z; _tw.r2 = r * r; _tw.bg = bg && bg.units ? bg : null;
  R.forNear(_twV.x, _twV.z, r, _twVisit);
  if (F51LEAK) _tw.bg = null;
  return _tw.n > 3;
}
// 12/25 K1225TV：列の真ん中か左右の端が今のカメラの画面の中で、霧の九割五分より手前なら「映っている」
const K1225TV = !/[?&]k1225tv=0\b/.test(globalThis.location?.search || '');
const _tvV = new THREE.Vector3();
function tailSeen(rt, x, z, wide) {
  const fr = rt.frustum, cam = rt.camera?.position, W = rt.world;
  if (!fr || !cam) return true;
  const far = Math.min(W.vis ?? Infinity, rt.scene?.fog?.far ?? 400) * 0.95 + wide * 0.5;
  if (Math.hypot(x - cam.x, z - cam.z) > far) return false;
  const h = wide * 0.5;
  for (const [ox, oz] of [[0, 0], [h, 0], [-h, 0], [0, h], [0, -h]]) {
    const px = x + ox, pz = z + oz;
    if (fr.containsPoint(_tvV.set(px, (W.heightAt ? W.heightAt(px, pz) : 0) + 1, pz))) return true;
  }
  return false;
}
function tailTick(rt, V) {
  const p = rt.player?.u?.pos, W = rt.world;
  if (K1212TB && (V._tbT = (V._tbT || 0) + 1) >= 2) { V._tbT = 0; tailPush(rt, V); }   // 列の動きの数え（depthTick が真の時＝0.5秒ごと）の二度に一度＝一秒ごと
  for (const v of V.tails) {
    const s = v.s, g = v.g, back = v.back + (v.push || 0);
    // K1225TV の続き（近づく試し TGT=味：加藤光泰の隊の後ろの列 十二人・二十人が本人の四十m の輪〔K820 uFakeNear〕で画面の中のまま消えた）：
    //   映っている列は輪とずらしを 0 にして一人も消さない（fujin_light.js K1225R0 と同じ手）。画面の外か霧の奥へ出れば輪を元へ戻す
    const seenTV = K1225TV && g.visible && v.lx != null && tailSeen(rt, v.lx, v.lz, v.wide);
    const TU = K1225TV && g.army && g.army.U;
    if (TU && TU.uFakeNear) {
      if (seenTV) { if (TU.uFakeNear.value > 0) { v.ring0 ??= TU.uFakeNear.value; TU.uFakeNear.value = 0; } if (TU.uFakeStag && TU.uFakeStag.value > 0) { v.stag0 ??= TU.uFakeStag.value; TU.uFakeStag.value = 0; } }
      else { if (v.ring0 != null) { TU.uFakeNear.value = v.ring0; v.ring0 = null; } if (TU.uFakeStag && v.stag0 != null) { TU.uFakeStag.value = v.stag0; v.stag0 = null; } }
    }
    // 11/18 クラウド（一宮城・千石堀の act bot）：後ろへ下げた列が戦場の端（moveLim 176）の外へ出て、近づくと立つ本物の兵が端で一点に重なった。端の内へ収める
    const lim = (W.def?.moveLim || 176) - v.wide * 0.18 - 6;
    const sd = v.side || 0;   // k1212tb3：味方の別の隊を避けた横のずれ
    const bx = Math.max(-lim, Math.min(lim, s.x - Math.sin(v.face) * back + Math.cos(v.face) * sd)), bz = Math.max(-lim, Math.min(lim, s.z - Math.cos(v.face) * back - Math.sin(v.face) * sd));
    const off = s.state === ST.AWAY || s.state === ST.ROUTING || s.gone || W.waterDepthAt?.(bx, bz) > 0.25;
    const near = p && Math.hypot(p.x - bx, p.z - bz) < 60 + v.wide * 0.5;
    // 12/12 20:40 UTC クラウド 山崎の持ち主（描かずの照らし 500〜570秒：中川清秀の隊に結んだ後ろの列 #1 が、歩く中川の隊の後を一秒一・六m で追い、
    //   松田政近の隊と斬り合う所を横切って act bot ★『敵の兵 6人が遠景の大軍 #1 の中』）：列の行き先の箱に相手の本物の兵が二人を越えて居れば歩かせない。
    //   隠れている列は出さず、見えている列が四十m を越えて置いて行かれた・今の所にも相手が入った時は隠す（空いた時に行き先で組み直す）。全戦共通・?k1212tw=0 で前
    const blk = K1212TW && !off && !near && foeIn(rt, bx, bz, v.wide, v.team);
    const show = !off && !near && !(blk && (!g.visible || v.lx == null || Math.hypot(bx - v.lx, bz - v.lz) > 40 || foeIn(rt, v.lx, v.lz, v.wide, v.team)));
    // 12/25 クラウド 山崎の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一度でも一切禁止」）：近づく試し
    //   （kieru_walk t01_yamazaki TGT=敵）で、伊勢貞興の隊に結んだ後ろの列（十二人）が、本人が六十五m に入った（near）所で画面の中のまま隠れた＝束 12。
    //   見えている列が画面の中・霧の手前にある間は、どの訳（近い・崩れ・相手が入った・跳び）でも隠さず、その場で止めて立たせておく
    //   （画面の外か霧の奥へ出た時に隠す・行き先で組み直す。近い列は wake の輪で本物へ替わる）。全戦共通・?k1225tv=0 で前
    if (seenTV) {
      const hide = !show || (K1219TO && (tailOcc(rt, v, bx, bz) || tailOcc(rt, v, v.lx, v.lz))) || v.occT > V.t || blk
        || (K1212TJ && Math.hypot(bx - v.lx, bz - v.lz) > 40) || (K1212TX && g.army && tailCross(rt, v, bx, bz));
      if (hide) continue;
    }
    if (K1219TO && show && (tailOcc(rt, v, bx, bz) || (g.visible && v.lx != null && tailOcc(rt, v, v.lx, v.lz)))) v.occT = V.t + 4;
    if (K1219TO && show && v.occT > V.t) { if (g.visible) g.visible = false; continue; }
    if (blk && show) continue;
    if (show !== g.visible) {
      g.visible = show;
      if (show) { g.reform?.(); g.moveTo?.(bx, bz, 0.1, K1756NOW); v.lx = bx; v.lz = bz; }   // ?k1756now=0 で前
      continue;
    }
    // 12/12 19:25 UTC クラウド 山崎の持ち主（act bot --mobile 536秒★「敵の兵 6人が遠景の大軍 #1 の中」＝描かずの照らしで #1 は中川清秀の隊に結んだ後ろの列。
    //   段2 の始め（501秒）に本物の中川の隊が百m 先へ置き直され、列が一秒一・六m で六十秒かけて戦場を横切り、松田政近の隊と斬り合う本物の兵の上を歩いた）：
    //   結んだ隊が四十m を越えて跳んだら、列も一度隠して行き先で組み直す（次の見張りで出す）。全戦共通・?k1212tj=0 で前
    if (show && K1212TJ && Math.hypot(bx - v.lx, bz - v.lz) > 40) { g.visible = false; continue; }
    // 12/12 21:05 UTC クラウド 山崎の持ち主（19:35 の [未] の続き：中川清秀の隊は跳ばずに百m を歩くので、四十m の跳びでは効かず、
    //   後ろの列が一秒一・六m で遅れて付いて歩き、松田政近の隊と斬り合う本物の兵の上を横切った＝#1 の★）：列が行き先から十二m を越えて遅れて歩く間、
    //   今いる所の箱に結んだ隊の外の本物の兵（味方も）が三人を越えて入ったら、列を一度隠して行き先で組み直す（次の見張りで出す。20:40 の tw は行き先と止まった所の相手だけ見る）。全戦共通・?k1212tx=0 で前
    if (show && K1212TX && g.army && tailCross(rt, v, bx, bz)) { g.visible = false; continue; }
    if (show && Math.hypot(bx - v.lx, bz - v.lz) > 3) {
      g.moveTo?.(bx, bz, Math.max(0.5, Math.hypot(bx - v.lx, bz - v.lz) / 1.6));
      v.lx = bx; v.lz = bz;
    }
  }
}
const layerRank = (s) => ({ sakite: 0, ichi: 1, ni: 2, yobi: 3, hatamoto: 4, honjin: 5, gozume: 6, konida: 7 })[s.layer] ?? 8;

// 12/17 MacBook Kaito（1.13 の重さ・iPhone の Safari で稲葉山 279 秒の跳ね＝描く回数 73→262 の内 80 回がこの土煙の絵札一枚ずつ。
//   援軍の備ごとに五枚で、来る備が十六あると一コマに八十回描いていた）：土煙を遠い煙・遠い火と同じ束（effect_sprites.js）に入れ、全部を一回で描く。
//   絵・大きさ・置き場・出す時は同じ（窓口の札を dustTick がそのまま動かす）。束の名は 'depth_dust'（やり直しの掃除の 'effect_sprites' の枝に掛けない）。全戦共通・?k1217dust=0 で前
const K1217DUST = !/[?&]k1217dust=0\b/.test(globalThis.location?.search || '');
function makeDust(rt, V, s) {
  const mat = dustMaterial(), list = [];
  let E = null;
  if (K1217DUST) {
    E = V.dustFx;
    if (!E || E.mesh.parent !== rt.scene) { E = V.dustFx = new EffectSprites(rt.scene, mat.map, 40, K2011FX ? { kind: 'dust', ...fxBook('dust') } : null); E.mesh.name = 'depth_dust'; }
  }
  for (let i = 0; i < 5; i++) {
    const sp = E ? E.add(rt.scene) : new THREE.Sprite(mat);
    sp.scale.set(10, 6, 1); sp.visible = false; sp.userData.ph = i / 5;
    if (!E) rt.scene.add(sp);
    list.push(sp);
  }
  return list;
}

// 毎コマ（戦の update の後）
export function depthViewTick(rt, dt) {
  const V = rt.flags.depth;
  if (!V) return;
  V.t += dt;
  V.real ||= { A: realSense(rt, V.A), B: V.B && realSense(rt, V.B) };
  const ta = depthTick(V.A, V.t, dt, V.B, V.sense?.A || V.real.A);
  const tb = V.B ? depthTick(V.B, V.t, dt, V.A, V.sense?.B || V.real.B) : false;
  if (ta) honjinSense(rt, V.A);
  if (tb) honjinSense(rt, V.B);
  dustTick(rt, V, dt);
  if (V.names.length) namesTick(rt, V);
  if (!ta && !tb) return;
  if (V.tails) tailTick(rt, V);
  const W = rt.world, L = {}, cam = rt.camera?.position;
  for (const [s, v] of V.vis) {
    const g = v.g, st = s.state;
    if (st === ST.AWAY) continue;
    // 12/13 01:20 UTC クラウド 関ヶ原（徳川編 k06）の持ち主（act bot 0013 ★★17回「敵の兵 5人が遠景の大軍 #41（蒲生郷舎の備・描いた備・(-730,-250)）の中」＝
    //   描いた備は動かずに立っていても、崩れて退く本物の石田勢が笹尾山の裏へ流れてその箱へ入る。K1212SB は歩く先しか見ない）：
    //   結ばない描いた備は、本人から六十m 外で、今立つ箱に本物の兵（近づいて替わった『備の兵』は除く）が三人を越えて入った間は隠す（考えの位置と数は今のまま・描く側だけ）。全戦共通・?k1213sh=0 で前
    // 12/19 14 UTC クラウド 小牧の持ち主（act bot 1353 656秒★★10回「味方の兵 6人が遠景の大軍 #2 の中」＝描かずの照らしで #2・#3 は中入りの列と共に
    //   moveSonae で歩く描いた備。上の見張りは行き先（v.lx）の箱しか見ず、歩く途中で本物の中入りの隊（羽柴の後備え 10・池田・森）と同じ道を重なって歩いた）：
    //   結ばない描いた備が行き先から八m を越えて離れて歩く間は、今いる所の箱も見て、本人から六十m 外で本物の兵が三人を越えて入ったら隠す（考えの位置と数は今のまま）。全戦共通・?k1219wk=0 で前
    const occ = K1213SH && g && !s.o.bind && st !== ST.ROUTING && rt.player?.u && Math.hypot(rt.player.u.pos.x - v.lx, rt.player.u.pos.z - v.lz) > 60 + v.wide * 0.5 && realIn(rt, v.lx, v.lz, v.wide)
      || K1219WK && g && !s.o.bind && st !== ST.ROUTING && walkBox(rt, v);
    if (occ) { if (g.visible) g.visible = false; if (v.flag && v.flag.visible) v.flag.visible = false; v.last = st; continue; }
    if (g && !g.visible && st !== ST.AWAY) g.visible = true;
    // 11/20 K470（cloud-20 の照らし③）：霧の手前（flat_rule の FLAT.far の内）は軽い兵の束が描かれないので、大旗と幟の列も隠す（兵の無い幟の列を見せない）
    if (v.flag) { const near = !!cam && Math.hypot(s.x - cam.x, s.z - cam.z) < FLAT.far; if (v.flag.visible === near) v.flag.visible = !near; }
    lookOf(s, L);
    if (g) {
      const U = g.army?.U;
      if (U) { if (U.uFieldRanks) U.uFieldRanks.value = L.align >= 1 ? 1 : 0; if (U.uCharge && !g.army.tw) U.uCharge.value = L.lowered ? 1 : 0; }
      if (st === ST.ROUTING && v.last !== ST.ROUTING) g.rout?.({ hideAfter: 30 });
      else if (v.last === ST.ROUTING && st !== ST.ROUTING) { g.reform?.(); v.lx = s.hx; v.lz = s.hz; }
      if (st !== ST.ROUTING && Math.hypot(s.tx - v.lx, s.tz - v.lz) > 3 && !(K1212SB && !s.o.bind && realIn(rt, s.tx, s.tz, v.wide))) {
        const d = Math.hypot(s.tx - s.x, s.tz - s.z), v0 = Math.max(0.3, s.speed || 0.4);
        g.moveTo?.(s.tx, s.tz, Math.max(0.5, d / v0), { charge: L.lowered, back: L.back });
        v.lx = s.tx; v.lz = s.tz;
      }
    }
    if (st !== v.last && (st === ST.APPROACH || st === ST.ADVANCING && s.layer === 'gozume')) sfx('horagai', 0.35);
    v.last = st;
    // 大旗（23）
    const f = v.flag;
    if (f) {
      f.position.set(s.x, W.heightAt(s.x, s.z), s.z);
      const b = f.userData.base;
      if (s.flagPose === 'down' || s.bigFlagDown) { f.rotation.z = 1.35; f.rotation.x = b.rx; }
      else if (s.flagPose === 'scatter') { f.rotation.z = b.rz + Math.sin(V.t * 1.7 + s.i) * 0.22; f.rotation.x = b.rx + Math.cos(V.t * 1.3 + s.i) * 0.12; }
      else if (s.flagPose === 'back') { f.rotation.z = b.rz + 0.15; f.rotation.x = b.rx - 0.1; }
      else { f.rotation.z = b.rz; f.rotation.x = b.rx; }
      if (v.extra) for (const e of v.extra) { e.visible = f.visible; e.rotation.z = e.userData.base.rz + (f.rotation.z - b.rz); e.rotation.x = e.userData.base.rx + (f.rotation.x - b.rx); }
    }
  }
  // 本陣の総大将（座る→立つ→騎乗）・馬印は段 5 で傾く
  for (const h of V.honjin) {
    const want = h.D.pose;
    if (want !== h.shown) { for (const k in h.pose) h.pose[k].visible = k === want; h.shown = want; }
    if (h.uma) h.uma.rotation.z = h.D.crisis >= 5 ? 0.35 : 0;
  }
  // 使番：考えの側の位置へ走らせる
  for (const q of V.couriers) {
    const c = q.c && q.c.on ? q.c : (q.c = q.D.couriers.find((o) => o.on && !V.couriers.some((p) => p !== q && p.c === o)) || null);
    if (!c || !c.on) { if (q.g.visible) q.g.visible = false; q.c = null; continue; }
    if (!q.g.visible) { q.g.visible = true; q.g.reform?.(); }
    const to = c.to, d = Math.hypot(to.x - c.x, to.z - c.z);
    q.g.moveTo?.(to.x, to.z, Math.max(0.5, d / (9 / q.D.mpu)), { charge: true });
  }
}

// 備の大将の名札（plan.sonaeNames の戦だけ。kaito 11/13 K286「名札の名が布陣図と合う」）：備の旗の上に大将の名だけを出す（字は武将の名前だけ＝決まり）。
//   名は画面で約 22 点の高さに保つ（遠くても読める）。本人のまわり 40m の内は出さない（近くは本物の将の名札が受け持つ）。
//   ふだんの目の高さでは前に見える近い四つまで、上から見下ろす時（目が地面から 35m より上）は全部。丘の陰は隠れる（depthTest）。
const B3NAME = typeof location === 'undefined' || !/[?&]b3name=0/.test(location.search);
function nameSprite(label, team) {
  if (F75MARK && f75isEn()) label = f75tr(label);
  const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 44;
  g.font = `bold ${fs}px sans-serif`;
  const w = Math.ceil(g.measureText(label).width) + 28;
  c.width = w; c.height = fs + 22;
  g.font = `bold ${fs}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(20,16,12,0.72)'; g.fillRect(0, 0, c.width, c.height);
  g.lineWidth = team === 0 ? 4 : 7; g.strokeStyle = team === 0 ? '#d6b05a' : '#d8402a'; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, c.width - g.lineWidth, c.height - g.lineWidth);
  g.fillStyle = team === 0 ? '#f6e6b4' : '#ffd2c4'; g.fillText(label, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  sp.userData.aspect = c.width / c.height; sp.visible = false; sp.renderOrder = 5;
  return sp;
}
const _nv = new THREE.Vector3();
const _ne = new THREE.Vector3(), _nd = new THREE.Vector3();
// 名の板が画面の左右の端（4 点の余白）に掛かるか。画面の端では目からの奥行きが距離より短く、板が距離で見積もるより大きく写るので、奥行きで測る
// rects（HUD の札の四角）を渡せば、それに掛かる名も外す（11/18 クラウドす：真田丸 844×390 で長宗我部盛親の名が置き直しの間に左上の「視点」の下へ流れた）
function nameOffEdge(cam, sp, rects) {
  _ne.copy(sp.position).project(cam);
  if (_ne.z >= 1) return true;
  cam.getWorldDirection(_nd);
  const depth = _nd.dot(_ne.copy(sp.position).sub(cam.position));
  if (depth <= 0.1) return true;
  _ne.copy(sp.position).project(cam);
  const px = VIEW.h * 0.5 / (2 * Math.tan(THREE.MathUtils.degToRad((cam.fov || 55) / 2)) * depth);
  const hw = sp.scale.x * px + 3, hh = sp.scale.y * px + 2;
  const sx = (_ne.x + 1) * 0.5 * VIEW.w, sy = (1 - _ne.y) * 0.5 * VIEW.h;
  if (sx - hw < 4 || sx + hw > VIEW.w - 4) return true;
  return !!rects && rects.some((r) => sx + hw > r.left && sx - hw < r.right && sy + hh > r.top && sy - hh < r.bottom);
}
function namesTick(rt, V) {
  const cam = rt.camera, W = rt.world, me = rt.player?.u;
  if (!cam || !me) return;
  // 11/18 クラウドす（真田丸 874×402 の150秒：明石全登の名が左の端で「登」の一字に切れた）：名の置き直しは 0.25 秒ごと。
  //   その間に目を回すと名が画面の端へ流れて切れる。出ている名だけ毎コマ端を見て、掛かれば隠す（四つまでなので軽い）
  if (V.namesAt > V.t - 0.25 && V.namesAt <= V.t) { let hr; for (const n of V.names) if (n.sp.visible && nameOffEdge(cam, n.sp, hr === undefined ? (hr = rt.hud?.hudRects?.() || null) : hr)) n.sp.visible = false; return; }
  V.namesAt = V.t;
  const P = cam.position, top = P.y - (W.heightAt(P.x, P.z) || 0) > 35;
  const k = 2 * Math.tan(THREE.MathUtils.degToRad((cam.fov || 55) / 2)) * 22 / Math.max(300, VIEW.h || 390);
  const pe = document.getElementById('mission-goal'), pin = pe && !pe.hidden && Number.isFinite(pe._sx) && Number.isFinite(pe._sy) ? pe : null;
  cam.getWorldDirection(_nv);
  const list = [], twin = fieldNamesShown(rt);   // 本物の兵の名札が同じ名を出していれば、こちらは出さない（K286：二枚並び）
  for (const n of V.names) {
    // 11/18 K358⑥ クラウド k365-cloud-50（雑賀 200秒：堀秀政の名が二枚）：本物の将の名札は 0.25 秒ごとの見張りの間にも出入りする。
    //   同じ名が出ていた時から 1.5 秒は、こちらを出さない（出入りの境で二枚が並ばない）
    if (twin?.has(n.s.taisho)) n.twinT = V.t;
    const s = n.s, off = s.state === ST.AWAY || s.state === ST.ROUTING || s.gone || !s.taishoAlive || V.t - (n.twinT ?? -99) < 1.5;
    const gy = W.heightAt(s.x, s.z) + (V.plan.flagHeight ?? 6) + 3;
    const dx = s.x - P.x, dy = gy - P.y, dz = s.z - P.z, d = Math.hypot(dx, dy, dz);
    const front = (dx * _nv.x + dy * _nv.y + dz * _nv.z) / (d || 1) > 0.5;
    const near = Math.hypot(s.x - me.pos.x, s.z - me.pos.z) < 40;
    n.d = d; n.gy = gy;
    // 12/05 武将3D の係：撮る目（写真・寄せの目）が備の名の板の 40m 内にあると、板が目の前で大きな黒い札になり、武将の頭と顔にかぶった（k705_shot の写真）。目の近くの板も出さない。?b3name=0 で前
    if (off || near || !front || (!top && d > 320) || (B3NAME && d < 40)) { n.sp.visible = false; continue; }
    list.push(n);
  }
  // 布陣図の大名（plan.namesFirst）を近い四つより先に入れる（11/14 司令塔 K286②：西を向くと小名の名ばかりで、前田・井伊・松平・藤堂・伊達が写らなかった）
  const first = V.plan.namesFirst;
  list.sort(first ? (a, b) => (first.includes(b.s.taisho) - first.includes(a.s.taisho)) || a.d - b.d : (a, b) => a.d - b.d);
  let frs;
  const placed = [];   // 画面に置いた名の四角（近い順）。重なる名は一段ずつ上へ積み、三段で収まらなければ出さない（11/14 クラウドす：西を向くと松倉・榊原・脇坂の名が重なって読めなかった）
  list.forEach((n, i) => {
    const on = top || i < 4;
    n.sp.visible = on;
    if (!on) return;
    // 目の届く所（cam.far。携帯は 150m）より先の名は、同じ見え方のまま視線の上を手前へ寄せて描く（丘の陰の見え隠れはしない）
    const lim = (cam.far || 1e4) * 0.85, f = n.d > lim ? lim / n.d : 1;
    if (n.sp.material.depthTest !== (f === 1)) n.sp.material.depthTest = f === 1;
    const h = n.d * f * k;
    n.sp.position.set(P.x + (n.s.x - P.x) * f, P.y + (n.gy - P.y) * f + h * 0.5, P.z + (n.s.z - P.z) * f);
    n.sp.scale.set(h * n.sp.userData.aspect, h, 1);
    {
      _nv.copy(n.sp.position).project(cam);
      if (_nv.z < 1) {
        const px = 22 * VIEW.h / Math.max(300, VIEW.h || 390), hw = px * n.sp.userData.aspect * 0.5 + 3, hh = px * 0.5 + 2;
        const sx = (_nv.x + 1) * 0.5 * VIEW.w;
        let sy = (1 - _nv.y) * 0.5 * VIEW.h, up = 0;
        const hit = () => placed.some((r) => Math.abs(r.x - sx) < r.hw + hw && Math.abs(r.y - sy) < r.hh + hh);
        while (up < 3 && hit()) { up++; sy -= hh * 2; }
        if (hit()) { n.sp.visible = false; return; }
        // 11/18 クラウド（真田丸 844×390 の110秒）：横に広い携帯の画面では、前に見える角（0.5）の内でも名が画面の左右の端に掛かり「平忠直」と切れて読めた。端に掛かる名は出さない
        if (sx - hw < 4 || sx + hw > VIEW.w - 4 || nameOffEdge(cam, n.sp)) { n.sp.visible = false; return; }
        // 11/17 クラウド kaito2（K365 真田丸 874×402）：遠い備の名（長宗我部盛親・木村）が左上の「止める」「視点」と右上の任務の札の下で切れていた。HUD の札に掛かる名は出さない
        const hr = rt.hud?.hudRects?.();
        if (hr && hr.some((r) => sx + hw > r.left && sx - hw < r.right && sy + hh > r.top && sy - hh < r.bottom)) { n.sp.visible = false; return; }
        // 本物の将の名札に掛かる名も出さない（二行の一枚に読め、違う家の人に見えた）
        const fr = frs === undefined ? (frs = fieldNameRects(rt)) : frs;
        if (fr && fr.some((r) => sx + hw > r.left && sx - hw < r.right && sy + hh > r.top && sy - hh < r.bottom)) { n.sp.visible = false; return; }
        if (up) n.sp.position.y += h * 1.1 * up;
        placed.push({ x: sx, y: sy, hw, hh });
      }
    }
    // 行き先のピンと札に重なる名は出さない（真田丸の写真で木村重成の名が「篠山の頂」の矢印に重なった）
    if (pin) {
      _nv.copy(n.sp.position).project(cam);
      const sx = (_nv.x + 1) * 0.5 * VIEW.w, sy = (1 - _nv.y) * 0.5 * VIEW.h, hw = h * n.sp.userData.aspect / (n.d * f * k) * 11 + 70;
      if (Math.abs(sx - pin._sx) < hw && Math.abs(sy - pin._sy) < 70) n.sp.visible = false;
    }
  });
}

// 本物の兵の様子（既定）：備のまわり 14m の敵の本物の兵。三人より多ければ組み合っている。戦の側は V.sense = { A: fn, B: fn } で替えられる
function realSense(rt, D) {
  const army = rt.army;
  if (!army?.forNear) return null;
  const C = { n: 0, best: Infinity, x: 0, z: 0, team: D.team };
  const visit = (u) => {
    if (!u.alive || u.team === C.team || u.isStruct || u.fleeing || u.civ || !u.pos) return;
    C.n++; const d = Math.hypot(u.pos.x - C.x, u.pos.z - C.z); if (d < C.best) C.best = d;
  };
  const R = { foeD: Infinity, contact: false, men: null, routed: false, x: null, z: null };
  return (s) => {
    R.men = null; R.routed = false; R.x = null; R.z = null;
    // 本物の隊に結んだ備（bind）：場所・人数・崩れは本物の隊から
    if (s.o.bind) {
      const g = s.o.bind(rt);
      if (!g || !g.units) return null;
      const n0 = (s._n0 ||= Math.max(1, g.count || g.units.length));
      let x = 0, z = 0, n = 0;
      for (const u of g.units) if (u.alive && !u.fleeing && u.pos) { x += u.pos.x; z += u.pos.z; n++; }
      if (n) { R.x = x / n; R.z = z / n; }
      R.men = s.nominal * Math.min(1, (g.count ?? n) / n0);
      R.routed = !!g.routed || n === 0;
    }
    const px = R.x ?? s.x, pz = R.z ?? s.z;
    C.n = 0; C.best = Infinity; C.x = px; C.z = pz;
    army.forNear(px, pz, 14, visit);
    R.foeD = C.best; R.contact = C.n > 3;
    return R;
  };
}
// 本陣に寄る敵の本物の兵（危機の段）。遠くまでは数えない（重さ）
function honjinSense(rt, D) {
  const army = rt.army;
  if (!army?.forNear) return;
  let best = Infinity;
  const r = Math.min(70, 300 / D.mpu), hx = D.honjin.x, hz = D.honjin.z;
  army.forNear(hx, hz, r, (u) => { if (u.alive && u.team !== D.team && !u.isStruct && !u.fleeing && !u.civ && u.pos) { const d = Math.hypot(u.pos.x - hx, u.pos.z - hz); if (d < best) best = d; } });
  D.senseHonjin = best < Infinity ? best : undefined;
}

// 援軍の土煙（8）：着く 30 秒前から、来る方の先頭に土煙が立つ
function dustTick(rt, V, dt) {
  let shown = false;
  for (const [s, v] of V.vis) {
    if (!v.dust) continue;
    const on = s.state === ST.APPROACH;
    for (const sp of v.dust) {
      if (!on) { if (sp.visible) sp.visible = false; continue; }
      sp.visible = shown = true;
      const ph = (V.t * 0.25 + sp.userData.ph) % 1;
      const a = Math.atan2(s.hx - s.from.x, s.hz - s.from.z), fx = Math.sin(a), fz = Math.cos(a);
      const x = s.x - fx * ph * 12 + Math.sin(sp.userData.ph * 9) * 4, z = s.z - fz * ph * 12 + Math.cos(sp.userData.ph * 7) * 4;
      sp.position.set(x, rt.world.heightAt(x, z) + 1.5 + ph * 4, z);
      // K360（11/17 検品：佐和山・根白坂・岩石城で画面の真ん中に茶色のぼやけた丸い塊）：遠くの援軍を知らせる土煙が、カメラの二十五歩の内に来ると目の前を覆った。近くでは出さない
      const cp = rt.camera?.position;
      if (cp && Math.hypot(x - cp.x, z - cp.z) < 25) { sp.visible = false; continue; }
      sp.scale.set(8 + ph * 10, 5 + ph * 6, 1);
      sp.material.opacity = 1;   // 共用の材質。薄さは絵の側で決めてある
    }
  }
  if (V.dustFx) V.dustFx.mesh.visible = shown;   // 土煙の無い間は束も描かない（中身が空の一回も出さない）
}

// battles.js から（army_jindate.js の installJindate が呼ぶ）：def.depth か DEPTH_PLANS の戦に入れる。戦のファイルの setup・update の後ろに足す。
//   ?depth=0 で入れない（見比べ用）
export function installDepth(defs, plans = {}) {
  if (globalThis.location?.search?.includes('depth=0')) return;
  for (const [id, d] of Object.entries(defs)) {
    if (!d || d.__depth) continue;
    const plan = d.depth || plans[id];
    if (!plan) continue;
    d.__depth = true;
    const setup = d.setup, update = d.update;
    d.setup = function (rt, ...a) {
      return afterSetup(setup?.call(this, rt, ...a), () => {
        try { depthSetup(rt, typeof plan === 'function' ? plan(rt) : plan); } catch (e) { console.warn('軍勢の厚み', e); }
      });
    };
    d.update = function (rt, dt, ...a) {
      const r = update?.call(this, rt, dt, ...a);
      try { depthViewTick(rt, dt); } catch (e) { if (!rt.flags.depthErr) { rt.flags.depthErr = 1; console.warn('軍勢の厚み', e); } }
      return r;
    };
  }
}
