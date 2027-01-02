// 11/18 kaito「見えない所は描かない・遠くは描かない」：霧で見えなくなる遠さより先の、動かない建物・置き物（舞台の直の子）は描かない。
//   兵と同じ遠さ（world.vis と霧の far の小さい方）に、物の大きさと 10m の余裕を足した所で切る。近づけば戻す。
//   兵・動く物・大きな物（地面・空・遠景）・初めから隠れている物には触らない。約四分の一秒の巡回を八回に分ける。
import * as THREE from 'three';
import { MEM_TIGHT } from './settings.js';
import { K0102YK, yamaHid } from './yama_kage.js';

const _s = new THREE.Sphere();
const _box = new THREE.Box3();
// 囲みの箱を読み戻さずに作れるか（作れない物が一つでもあれば false）。手放した形には囲みの球を包む箱を置く
function boxNoReadback(o) {
  if (typeof window !== 'undefined' && window.__apx?.scbox) return true;   // 前の通り
  let ok = true;
  o.traverse((m) => {
    const g = m.geometry, p = g && g.attributes && g.attributes.position;
    if (!ok || !p || !(p._gpuRef || p._poolRef || p._sbLean)) return;
    if (m.isSkinnedMesh) { if (!m.boundingBox) ok = false; return; }   // 骨入りは物ごとの箱を頂点から作る（手放してあると読み戻す）
    if (g.boundingBox) return;
    if (!g.boundingSphere || !(g.boundingSphere.radius >= 0)) { ok = false; return; }
    const c = g.boundingSphere.center, r = g.boundingSphere.radius;
    g.boundingBox = new THREE.Box3(new THREE.Vector3(c.x - r, c.y - r, c.z - r), new THREE.Vector3(c.x + r, c.y + r, c.z + r));
  });
  return ok;
}
export function sceneryCull(battle, camera) {
  const W = battle?.world, sc = battle?.scene;
  // iPhone だけ・戦が始まった後だけ（支度の間は切らない。11/18 実機で支度が終わらなかった）
  if (!MEM_TIGHT || !W || !sc || !camera || W.ohView || !((battle.t || 0) > 2)) return restore(battle);
  const t = performance.now();
  if (battle._scT && t - battle._scT < 30) return;
  battle._scT = t;
  const vis = Math.min(W.vis ?? Infinity, sc.fog?.far ?? 150);
  if (!(vis < 400)) return restore(battle);
  let units = battle._scUnits;
  const A = battle.army;
  if (!units || battle._scUnitN !== (A?.units?.length || 0)) {
    // 12/01 K564：弱い表（兵の数が変わるまで作り直さないので、前は去った兵の体の木を 268秒で約千個掴んでいた）
    units = battle._scUnits = new WeakSet();
    for (const u of A?.units || []) if (u.mesh) units.add(u.mesh);
    battle._scUnitN = A?.units?.length || 0;
  }
  const list = battle._scList || (battle._scList = []);
  // 全景物の見直しと最大三十個の囲み作りを同じコマへ集めない。
  // 囲みは一回四個（八回で三十二個）。準備の速さを保ち、同じ箱を使い回す。
  // 残りは見えるまま次の巡回へ送る。
  let budget = 4;
  const cx = camera.position.x, cz = camera.position.z;
  // 1/02 O1（?k0102yk=1）：カメラが一度に 3m より飛んだら、山の陰で隠した物をその場で全部戻し、半秒は隠さない（巡回は四分の一秒かかるので、切り替えた画に穴を作らない）
  let cut = false; if (K0102YK) { const P = battle._ykCam || (battle._ykCam = { x: cx, y: camera.position.y, z: cz, t: 0 }); if (Math.abs(cx - P.x) + Math.abs(cz - P.z) + Math.abs(camera.position.y - P.y) > 3) { P.t = t + 500; restore(battle); } P.x = cx; P.y = camera.position.y; P.z = cz; cut = t < P.t; }
  const children = sc.children, n = children.length;
  let cursor = (battle._scCursor || 0) % (n || 1);
  const count = Math.ceil(n / 8);
  for (let i = 0; i < count; i++) {
    const o = children[cursor];
    cursor = (cursor + 1) % n;
    battle._scCursor = cursor;
    if (units.has(o) || o.isLight || o.isCamera || o.isPoints || o.isSprite || (o.isInstancedMesh && !o.userData.scCell)) continue;   // 12/04 K736：升目に分けた景色の束（im_cells.js）だけは切る。木は霧の中でも輪郭が見えるので遠さは倍（scMul・量りは docs/status/k736_d15_1204.md）
    if (!o._scOff && o.visible === false) continue;
    let r = o._scR;
    if (r === undefined) {
      if (budget-- <= 0) continue;
      r = null;
      // 11/22 K615①：軽い大軍（addDistantArmy の群れ）は子の場所（A.off）で歩くので、組の置き場は動かず、覚えた真ん中が古いまま切っていた（近づいても隊が出ない・寄った隊が消える）。
      //   軍勢の群れは切らない（遠い大軍は world_lod.js が隊ごとに描かない）
      if ((o.isMesh || o.isGroup) && o.frustumCulled !== false && !o.userData.unit && !o.userData.noFreeze && typeof o.take !== 'function') {
        // 12/04 F20（d07 が重い）：囲みの箱を作る時、頂点を GPU だけに手放した形（_gpuRef）・束へ預けた形は、箱の計算で頂点を丸ごと読み戻して待ち、CPU に残していた
        //   （三方ヶ原 113秒で2〜3回・1.2〜1.4MB）。描く時に three が作った囲みの球があればそれを包む箱を先に置き（少し大きめ＝切るのが遅くなるだけ）、球も無ければこの物は切らない
        if (!boxNoReadback(o)) { o._scR = null; continue; }
        const b = _box.setFromObject(o);
        if (!b.isEmpty()) { b.getBoundingSphere(_s); if (_s.radius < 60) r = { x: _s.center.x, z: _s.center.z, top: K0102YK ? b.max.y : 0, r: _s.radius, mw: o.matrixWorld.elements[12] + o.matrixWorld.elements[14] }; }
      }
      o._scR = r;
    }
    if (!r) continue;
    if (o.matrixWorld.elements[12] + o.matrixWorld.elements[14] !== r.mw) { o._scR = null; if (o._scOff) { o._scOff = false; o.visible = true; } continue; }   // 動いた物は外す
    const lim = vis * (o.userData.scMul || 1) + r.r + 10, farD = (r.x - cx) ** 2 + (r.z - cz) ** 2 > lim * lim, far = farD || K0102YK && !cut && yamaAll(W, camera.position, r);
    if (K0102YK) o._scY = far && !farD;   // 山の陰で隠した印（確かめの道具 o1_yama_ana.mjs が読む）
    // 12/01 K564 設楽原の実機の落ち：前は隠すたびに list へ足し、戻しても外さなかった。カメラが行き来するたびに同じ物が足され、
    //   舞台から外した物（倒れた馬・骸・煙）まで掴み続けて、263秒で場面の外の木 882 個が残っていた。表に入れるのは一度だけ（_scIn）
    if (far && !o._scOff) { o._scOff = true; o.visible = false; if (!o._scIn) { o._scIn = true; list.push(o); } }
    else if (!far && o._scOff) { o._scOff = false; o.visible = true; }
  }
  // 隠した物の後片付けも八分の一ずつ。外す時は末尾と交換し、全件を詰め直さない。
  if (list.length) {
    let at = (battle._scCleanAt || 0) % list.length;
    const cleanCount = Math.ceil(list.length / 8);
    for (let i = 0; i < cleanCount && list.length; i++) {
      at %= list.length;
      const o = list[at];
      if (o._scOff && o.parent === sc) { at++; continue; }
      if (o._scOff) { o._scOff = false; o.visible = true; }
      o._scIn = false;
      list[at] = list[list.length - 1];
      list.pop();
    }
    battle._scCleanAt = at;
  }
}
// 物の囲みの真ん中と左右の端の三本とも山の陰か（頂は箱の上の端）
function yamaAll(W, cam, r) {
  if (!W.heightAt) return false;
  const dx = r.x - cam.x, dz = r.z - cam.z, d = Math.hypot(dx, dz); if (d < 25 + r.r) return false;
  const sx = -dz / d * r.r, sz = dx / d * r.r;
  return yamaHid(W, cam, r.x, r.top, r.z, 4) && yamaHid(W, cam, r.x + sx, r.top, r.z + sz, 4) && yamaHid(W, cam, r.x - sx, r.top, r.z - sz, 4);
}
function restore(battle) {
  const list = battle?._scList;
  if (!list) return;
  for (const o of list) { if (o._scOff) { o._scOff = false; o.visible = true; } o._scIn = false; }
  list.length = 0;
}
