// ======================================================================
// 織田家編の中ほどの戦（箕作・長島・野田福島・志賀・伊賀・三木・鳥取・高遠・手取川・雑賀）を濃くする共通の道具
//   b_depth.js の段（rest・pick・fight・hold・move）に、次の三つを足す：
//   ・包囲：round(at, a, r) で、敵の正面（a の向き）・左・右・後ろの寄せ口を出す。敵は左右と後ろへ回り込んで来る
//   ・鉄砲の列：gunLine(...) は鉄砲だけの組（6 挺より多いので units.js で「構え」から揃えて一斉に放つ）を、少し離れた所に並べる
//   ・大軍の激突：lines(rt, [...]) で、本物の兵が受け持つ真ん中の左右に、軽い大軍どうしの押し合い（world.addClash）を並べる
// ======================================================================
import * as THREE from 'three';
import { clash } from './b_sekigahara.js';
import { honjin, farHost, ARMOR } from './b_nagashinojo.js';
import { buildModel, poseArms } from './units.js';
import { NAMED_GEAR } from './named_gear.js';
import { flagTexture } from './textures.js';
import { nobori } from './props.js';
import { umaGeometry } from './units_flags.js';
import { drainSteps } from './setup_steps.js';
import { inFrameSpot } from './spawn_sight.js';
import { sleepFarFor } from './real_focus.js';
import { REALCAP_Q } from './device_tier.js';
import { kariShow, kariHide } from './t8_karibito.js';
// 本陣の奥に据える馬印（named_gear の honjinUma）。結合済みの形は umaGeometry が使い回し、材質は一つだけ
let honjinUmaMat = null;

export const uS = (n, o) => ({ type: 'samurai', n, ...(o ? { o } : {}) });
export const uA = (n) => ({ type: 'ashigaru', n });
export const uG = (n) => ({ type: 'gun', n });
export const uB = (n) => ({ type: 'bow', n });
export const uC = (n) => ({ type: 'cavalry', n });
export const uBu = (name, o = {}) => ({ type: 'busho', n: 1, o: { name, ...o } });

// 寄せ口：at から a の向き（0 = +z、PI/2 = +x）に r 離れた所が正面。左右と後ろも返す
export function round(at, a, r = 50) {
  const p = (d, k = 1) => ({ x: Math.round(at.x + Math.sin(a + d) * r * k), z: Math.round(at.z + Math.cos(a + d) * r * k) });
  return { front: p(0), left: p(Math.PI / 2), right: p(-Math.PI / 2), back: p(Math.PI, 0.9), fl: p(Math.PI / 4), fr: p(-Math.PI / 4), bl: p(Math.PI * 0.75, 0.9), br: p(-Math.PI * 0.75, 0.9) };
}

// 鉄砲の列：鉄砲だけの組。段の場所 at と寄せ口 from の間（at から 45% の所）に横一列で並び、揃えて撃つ
export function gunLine(name, from, at, n = 8, x = {}) {
  const off = { x: Math.round((from.x - at.x) * 0.45), z: Math.round((from.z - at.z) * 0.45) };
  return { name, from, off, list: [uS(1), uG(n)], formation: 'line', width: 20, seek: 75, mass: 110, kind: 'gun', dmg: 0.45, ...x };   // 数が多いので一発は軽め（恐さは音と数で）
}

// 大軍どうしの押し合い（軽い作り）。o：{ x, z, facing, w, seed, A:[flag, armor, count, faction], B:[…], surge, guns, bows }
//   facing は A（味方）の向き。返すのは clash の並び。go() で寄せ合う
export function lines(rt, list) {
  return list.map((o) => {
    const [fa, aa, na, fca] = o.A, [fb, ab, nb, fcb] = o.B;
    return clash(rt, {
      x: o.x, z: o.z, facing: o.facing, w: o.w || 60, gap0: o.gap0 ?? 34, closeSpeed: 3.6, seed: o.seed, noRout: true, killRate: 0.12,
      // 見た目の指定だけ渡す。人数・損耗・新手の条件は従来どおり。
      measuredMelee: o.measuredMelee,
      surge: o.surge === false ? undefined : { k: 'B', every: 50, count: 150, flank: 0.3, ...(o.surge || {}) },
      A: { flag: fa, armor: aa, count: na, team: 0, faction: fca, ...(o.gunsA ? { guns: true } : {}) },
      B: { flag: fb, armor: ab, count: nb, team: 1, faction: fcb, flagRate: o.flagRateB ?? 0.5, ...(o.gunsB ? { guns: true } : {}), ...(o.bowsB ? { bows: true } : {}) },
    });
  });
}
// 押し合いの流れを変える：side の側へ押す（k 0〜1）
export const leanAll = (L, side, k) => { for (const c of L || []) c.push(side, k); };
// 鉄砲の一斉射撃（煙と音）を押し合いの上で
export const volleyAll = (L, side) => { for (const c of L || []) c.volley(side); };

// ======================================================================
// 本陣へ近づくほど敵が濃くなる（kaito 10/2）：campDepth(rt, { x, z, facing, mon, armor, label })
//   本陣の前（facing の向き）に軽い大軍を三重に置く（奥ほど多い。寄れば本物の兵に替わる）と、左右に幟。
//   近づくと「この奥に本陣がある」と知らせ、見えたら本陣の印を出す。camp(rt, { depth: true }) からも呼ばれる
// ======================================================================
export function campDepth(...a) { return drainSteps(campDepthK(...a)); }
export function* campDepthK(rt, o) {
  const W = rt.world, f = o.facing ?? 0, sx = Math.sin(f), sz = Math.cos(f), px = sz, pz = -sx;
  const at = (a, l) => ({ x: o.x + sx * a + px * l, z: o.z + sz * a + pz * l });
  const host = [];
  [[54, 220, 48, 10], [32, 300, 52, 12], [16, 380, 56, 14]].forEach(([a, cnt, w, d], i) => {
    const q = at(a, (i - 1) * 4);
    host.push(W.addDistantArmy({ x: q.x, z: q.z, w, d, count: cnt, facing: f, armor: o.armor ?? 0x2c2a2a, flagTex: flagTexture(o.mon), mon: o.mon, seed: 15900 + Math.round(o.x + o.z) + i, team: 1, host: false, near: false }));
  });
  yield 1; if (o.controlled) for (const g of host) { g.noWake = true; g.army.noWake = true; g.army.keepNear = true; }
  if (!o.controlled) for (const a of [30, 46]) for (const l of [-14, 14]) { const q = at(a, l); rt.scene.add(nobori(W, q.x, q.z, o.mon, 7)); }
  const name = o.label || '敵の本陣', st = { near: false, mark: false };
  const poll = () => {
    if (rt.ended) return;
    const p = rt.player && rt.player.u && rt.player.u.pos;
    if (p) {
      const d = Math.hypot(p.x - o.x, p.z - o.z);
      if (!st.near && d < 130) { st.near = true; rt.say('足軽', '奥へ行くほど、敵の旗が濃くなる……この奥に本陣があるぞ', 3.5); }
      if (!st.mark && d < 75) { st.mark = true; rt.marker('hq_' + Math.round(o.x) + '_' + Math.round(o.z), { x: o.x, z: o.z }, name, { red: true, h: 4 }); rt.bark(name + 'が見えた', true); }
    }
    if (!st.mark) rt.after(1, poll);
  };
  yield 1; rt.after(2, poll);
  return host;
}

// ======================================================================
// 本陣：camp(rt, o)
//   陣幕の囲い（props.js の jinCamp。幕・床几・馬印・幟・陣太鼓）の内に大将（本物の busho・invuln・hold）、
//   周りに旗本（本物の兵。侍・槍・鉄砲）、陣の外に軽い兵の控え（farHost）、使番が一人、時々出入りする
//   o：{ x, z, facing, team: 0|1, faction, mon, general: { name, hat, haori }, guard: 18, guardFlag, reserve: 300, armor, uma: 'ogi'|'fukube', runTo: {x,z}, generalFlags: false で本人の旗印の幟を立てない }
//   陣幕の口は +z に開く（jinCamp の決まり）。大将と旗本は facing を向く
//   team 0 で信長で遊ぶ時（rt.G.lord）は大将を置かない（大将は自分）
//   返す物：{ general, guard, pos }
// ======================================================================

// 1/02 立身 RS0102-40（紙 docs/specs/rs0102_40_honjin.md）：台本の本陣の旗本は、支度の時に本物が上限 150 を越えていると 15→2（稲葉山）・25→2（大河内）に削られ、寄っても戻らなかった
//   （削った兵は覚え g._ntBank に在るが、起こす側 nearTopTick は上限の内の空きが要り、携帯では回らない）。
//   ①本人の始まりから 180m 内の本陣は、支度（読み込みの幕の内）で旗本を十二人まで持ち場に立てる ②遠い本陣は、本人が 180m 内に来て持ち場が画面に入っていない間に、覚えから十二人まで戻す
//   （席は段に要る組の口＝units.js g.capSeat：画面の外の名の無い味方を先に外し、越えは一戦八人まで）③近くに居る間だけ、刈り込みと眠りに外されない印。離れたら外す。?k0102hj=0 で前
const K0102HJ = !/[?&]k0102hj=0(&|$)/.test(globalThis.location?.search || ''), HJ_MEN = 12;
const hjNear = (rt, x, z) => { const P = rt.player?.u?.pos; return !!P && Math.hypot(x - P.x, z - P.z) < 180; };
const hjKeep = (g, on) => { g.noSleepFar = on; for (const u of g.units) u.keepReal = on; };
function honjinFill(rt, g) {
  const B = g._ntBank, P = rt.player?.u;
  if (rt.ended || rt.over || g.routed || !B?.n && !g.noSleepFar) return;   // 覚えが無い（削られなかった）なら止める
  rt.after(1.5, () => honjinFill(rt, g));
  if (!P?.alive || g.order !== 'hold' || g.noAI) return;
  const c = g.anchor, near = hjNear(rt, c.x, c.z);
  if (near || g.noSleepFar) hjKeep(g, near);
  // 前は覚えに残った旗本を起こそうとする度に（起こせないまま）遠い組が眠り、大河内の本物が 226→186 に減っていた。旗本が揃うとその空けが止まるので、本陣のそば（55m）では同じ空けを続ける（画面の外・90m より遠い組だけ）
  if (REALCAP_Q && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 55) { let real = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) real++; if (real > REALCAP_Q) sleepFarFor(rt, real - REALCAP_Q, 90); }
  if (!near || !B?.n || inFrameSpot(rt, c.x, c.z, 12)) return;
  let al = 0; for (const u of g.units) if (u.alive && !u.gone) al++;
  let k = Math.min(HJ_MEN - al, B.n); if (k <= 0) return;
  const list = [];
  for (const [key, v] of B.m) { const n = Math.min(v.n, k); if (n <= 0) break; list.push({ type: v.type, n, o: { ...v.o } }); v.n -= n; B.n -= n; k -= n; if (!v.n) B.m.delete(key); }
  if (!B.n) g._ntBank = null;
  g.capSeat = list.reduce((a, e) => a + e.n, 0); rt.army.spawn(g, list); hjKeep(g, true);   // 席が足りず削られた分は、また覚えに入る
}
export function camp(...a) { return drainSteps(campK(...a)); }
export function* campK(rt, o = {}) {
  const x = o.x, z = o.z, facing = o.facing ?? 0, team = o.team ?? 1;
  const faction = o.faction || (team === 0 ? 'oda' : 'saito'), mon = o.mon || faction;
  const armor = o.armor ?? ARMOR[faction] ?? 0x2c2a2a;
  const w = o.w || 16, d = o.d || 12, pos = { x, z };
  // 馬印は名のある大将の物（named_gear.js：家康の金扇・秀吉の瓢箪）。未確認の物を借りない戦は noUma で省く。
  const gu = NAMED_GEAR[(o.general?.name || '').replace(/^.* /, '')]?.uma;
  const hideyoshiUma = gu === 'gourd' && rt.army.hooks.year >= 1582 && /^(羽柴|豊臣)秀吉$/.test(o.general?.name || '');
  yield 1; honjin(rt, x, z, { w, d, mon, armor, uma: o.uma ?? (hideyoshiUma ? 'sennari' : gu === 'gourd' ? 'fukube' : gu === 'fan' ? 'ogi' : undefined), noUma: o.noUma, compact: o.compact, tate: o.tate, contour: o.contour, beaconLeft: o.beaconLeft, gapNorth: o.gapNorth, gapEast: o.gapEast, gapWest: o.gapWest, fire: o.fire, people: false });
  // 大将本人の旗印（named_gear.js：信長の永楽通宝・家康の厭離穢土・勝頼の「大」など）が家紋と違う時は、幕の後ろの両隅に二本立てる。
  //   遠くからでも誰の本陣か分かる（11/8 織田編の武将の見た目。docs/oda_generals_look.md）。形と布は幟の共用
  yield 1; const gFlag = NAMED_GEAR[(o.general?.name || '').replace(/^.* /, '')]?.flag;
  if (gFlag && gFlag !== mon && !o.compact && o.generalFlags !== false && !(team === 0 && rt.G.lord))
    for (const sx of [-1, 1]) rt.scene.add(nobori(rt.world, x + sx * (w / 2 - 1.2), z - d / 2 - 1.6, gFlag, 6.2));
  // 担ぐ徒の居ない本陣は、本人の馬印（named_gear の honjinUma：筒井順慶の金の分銅など）を幕の奥の真ん中に据える。竿ごと倍の大きさ
  const hUma = NAMED_GEAR[(o.general?.name || '').replace(/^.* /, '')]?.honjinUma;
  yield 1; if (hUma && !o.noUma && !o.compact && !(team === 0 && rt.G.lord)) {
    const m = new THREE.Mesh(umaGeometry(hUma), honjinUmaMat || (honjinUmaMat = new THREE.MeshLambertMaterial({ vertexColors: true })));
    m.scale.setScalar(2); m.position.set(x, rt.world.heightAt(x, z - d / 2 - 2.2) - 1.6, z - d / 2 - 2.2); m.castShadow = true; rt.scene.add(m);
  }
  const add = (go, list) => { const g = rt.army.addGroup({ team, faction, order: 'hold', ...go }); rt.army.spawn(g, list); return g; };
  // 大将：床几の前に立ち、采配を持つ（名のある busho は落ち着いている間は采配を持つ）
  let general = null;
  yield 1; if (!(team === 0 && rt.G.lord) && o.general) {
    // K324（kaito 11/15「名のある武将は全員馬に」）：本陣の幕の内でも大将は馬上（幕の内の自動の下馬を外す。gn.horse: false の戦だけ徒歩）
    const gn = o.general;
    const gg = add({ name: gn.name + 'の本陣', anchor: { x, z: z - d / 2 + 3 }, facing, aggro: 4, width: 1, morale: 100, noRout: true },
      [{ type: 'busho', n: 1, o: { name: gn.name, invuln: true, horse: gn.horse ?? true, ...(gn.hat ? { hat: gn.hat } : {}), ...(gn.haori != null ? { haori: gn.haori } : {}) } }]);
    general = gg.units[0] || null;
    if (general) gg.leader = general;
    // 11/18 クラウド k365-cloud-28：大将一人の座（width 1）へ av_host.js が本物の兵を足すと二十八人になり、共通の「かかれ」で陣幕の内から一点に詰まって重なった
    //   （道明寺 81秒・松平忠輝の本陣 17人・重なり77組）。旗本と同じく本陣も空けない（兵の数はそのまま）
    gg.campGuard = true;
  }
  // 旗本：侍（馬廻）・槍・鉄砲を混ぜ、陣幕の口の前に並ぶ
  yield 1; const n = Math.max(15, Math.min(25, o.guard ?? 18));
  const nS = Math.round(n * 0.4), nG = Math.round(n * 0.25), nA = n - nS - nG;
  // o.guardAt：旗本の持ち場を幕の口の前以外に置く戦（岩村：幕の南で生んで北の持ち場へ回すと幕の脇で重なった。11/17 クラウド04）
  const hj0 = K0102HJ && o.general && hjNear(rt, x, z);
  const guard = add({ name: (o.general ? o.general.name : '大将') + 'の旗本', anchor: o.guardAt ? { x: o.guardAt.x, z: o.guardAt.z } : { x, z: z + d / 2 + 5 }, facing, aggro: 14, width: o.guardWidth || 8, morale: 100, formation: o.guardAt?.formation || 'line', ...(hj0 ? { capKeep: HJ_MEN } : {}) },
    // 指定がある戦は旗本の兵種も合わせる。指定のない戦は従来の侍・槍・鉄砲のまま。
    o.guardTroops || [{ type: 'samurai', n: nS, o: { flag: o.guardFlag } }, { type: 'ashigaru', n: nA, o: { flag: o.guardFlag } }, { type: 'gun', n: nG, o: { flag: o.guardFlag } }]);
  guard.campGuard = true;   // 大将の旗本：共通の全力（all_out.js）の「かかれ」で本陣を空けない（11/16 iMac n-mikata：三方ヶ原の信玄・箕作の信長の旗本が開戦すぐ出て一点に固まった）
  yield 1; const lead = guard.units.find((u) => u.type === 'samurai');
  if (lead) guard.leader = lead;
  if (K0102HJ && o.general) { if (hj0) hjKeep(guard, true); rt.after(3, () => honjinFill(rt, guard)); }
  // 陣の外の控え（軽い兵）：陣の後ろ（facing の逆）に
  const nR = o.reserve ?? 300;
  if (nR > 0) {
    const bx = x - Math.sin(facing) * (d + 14), bz = z - Math.cos(facing) * (d + 14);
    farHost(rt, bx, bz, 34, 14, nR, facing, armor, mon, 31 + Math.round(x + z), 'mixed');
  }
  // 使番：一人の形（使い回し）が、本陣と前（runTo か facing の 70m 先）の間を時々走る
  const to = o.runTo || { x: x + Math.sin(facing) * 70, z: z + Math.cos(facing) * 70 };
  const U = {};
  yield 1; const m = buildModel(U, { armor: 0x1d1d1f, lace: 0x3c5a8a, hat: 'kabuto', sode: true, flag: null, weapon: 'none', skin: 0xb08a66, horo: 0xe6dfcf });
  U.lookWeapon = 'none'; poseArms(U);
  m.visible = false; rt.scene.add(m);
  const R = { p: { x, z: z + d / 2 }, leg: 0, wait: 6, anim: 0, last: rt.t };
  const kari = (sp) => kariShow(rt, R, team, 'samurai', R.p, { x: R.p.x, y: rt.world.heightAt(R.p.x, R.p.z), z: R.p.z, yaw: m.rotation.y, sp, run: 1 }, mon);
  const tick = () => {
    if (rt.ended) { m.visible = false; kariHide(R); return; }
    const dt = Math.min(0.2, rt.t - R.last); R.last = rt.t;
    if (R.wait > 0) { R.wait -= dt; m.visible = false; if (R.kari && R.shown) R.shown = kari(0); rt.after(R.shown ? 0 : 0.25, tick); return; }
    const home = { x, z: z + d / 2 - 1 }, goal = R.leg === 0 ? to : home;
    const dx = goal.x - R.p.x, dz = goal.z - R.p.z, dd = Math.hypot(dx, dz);
    if (dd < 0.8) { R.leg ^= 1; R.wait = R.leg === 0 ? 18 + Math.random() * 14 : 2; rt.after(0.25, tick); return; }
    const st = Math.min(dd, 7 * dt);
    R.p.x += dx / dd * st; R.p.z += dz / dd * st;
    m.position.set(R.p.x, rt.world.heightAt(R.p.x, R.p.z), R.p.z);
    m.rotation.y = Math.atan2(dx, dz);
    const cam = rt.camera && rt.camera.position;
    const cd = cam ? Math.hypot(R.p.x - cam.x, R.p.z - cam.z) : 99;
    m.visible = cd > 6 && cd < 160;
    // 12/28 T8（?t8jin=1）：古い部品の体の代わりに、同じ陣営の侍の 3D の体を借りて走らせる（t8_karibito.js）。着いた先で待つ間も立ったまま残す（前は画面の中でも消えた）
    if (kari(7)) { R.shown = true; m.visible = false; } else if (m.visible) {
      R.anim += dt * 11;
      const sw = Math.sin(R.anim) * 0.85;
      U.legL.rotation.x = sw; U.legR.rotation.x = -sw;
      if (U.shinL) { U.shinL.rotation.x = Math.max(0, -Math.cos(R.anim)) * 1.1; U.shinR.rotation.x = Math.max(0, Math.cos(R.anim)) * 1.1; }
      U.body.rotation.x = 0.22; U.body.position.y = Math.abs(Math.sin(R.anim)) * 0.07;
      poseArms(U, R.anim);
    }
    rt.after(0, tick);
  };
  yield 1; rt.after(R.wait, tick);
  if (o.depth && team === 1) yield* campDepthK(rt, { x, z, facing, mon, armor, label: o.general ? o.general.name + 'の本陣' : '敵の本陣' });
  return { general, guard, pos };
}
