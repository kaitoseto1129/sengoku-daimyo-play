// 11/20 K391（kaito「遠くの地面に旗だけ刺さっている所がたくさんあり、近づくと消える。部隊のいない旗は出さない」）・K460（K285 本物の兵しか映さない）：
//   場に立つ幟（battle.js の noboriFlags）のうち、8m 内（11/30 K470。前は 30m）に生きた兵が一人もいない物は隠す。兵が来れば（備が寄れば）また出す。
//   毎コマ全部は見ず、幟を三十に分けて一コマに一組ずつ見る（一本は約半秒ごと）。?orphanflag=1 で前の見え方（全部出す）。
const OFF = typeof location !== 'undefined' && /[?&]orphanflag=1\b/.test(location.search);
import { Vector3 } from 'three';
import { onBattleExit } from './f63_leak.js';
import { noboriAll, poleAll } from './props.js';
import { funeTick, funeForget } from './house_gear.js';   // 12/26 F41 ?f41fune：乗り手のいない舟の船印
import { f58SaoOn, f58SaoAt, f58SaoFar } from './f58_sao.js';
// 11/30 K470（kaito「宙に浮く旗・旗だけ立つ所を無くす」）：30m では人のいない所に幟だけ立つ（描かずで 6 戦の見える幟の 4〜7 割が 8m 内に誰もいない）。
//   本能寺（持ち手 4.5m）にならい、8m 内に兵がいる時だけ立てる。境で点いたり消えたりしないよう、消すのは 10m 離れてから。
const R = 8, R_OFF = 10, SLICES = 30, P = new Vector3();
function nearIn(L, x, z, xl, xh, r2) {
  for (let i = 0, n = L.length; i < n; i++) {
    const u = L[i]; if (!u.alive || u.isStruct) continue;
    const p = u.pos, px = p.x; if (px <= xl || px >= xh) continue;
    const dx = px - x, dz = p.z - z; if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}
function oldTick(b) {
  const F = b.noboriFlags, A = b.army;
  if (OFF || !F || !F.length || !A) return;
  const per = Math.ceil(F.length / SLICES), i0 = (b._ofI || 0) % F.length;
  b._ofI = i0 + per;
  const U = A.units, PK = A.parked?.length ? A.parked : null;
  for (let k = 0; k < per; k++) {
    const f = F[(i0 + k) % F.length];
    if (!f || (!f.visible && !f.userData.orphanHid)) continue;   // ほかの所が隠した旗（倒れた・燃えた）には触らない
    f.getWorldPosition(P); const x = P.x, z = P.z;   // 描かない流しでも行列を新しくして測る（舟の旗は動く）
    const r = f.userData.orphanHid ? R : R_OFF, r2 = r * r;
    // 12/01 K738：毎コマの入れ物（lists の配列・for…of）をやめて番号で読み、x の帯（r より半m 広い）の外の兵は先に外す（同じ順・同じ答え）
    const xl = x - r - 0.5, xh = x + r + 0.5;
    const near = nearIn(U, x, z, xl, xh, r2) || (PK !== null && nearIn(PK, x, z, xl, xh, r2));
    if (near) { if (f.userData.orphanHid) { f.userData.orphanHid = false; f.visible = true; } }
    else if (f.visible) { f.visible = false; f.userData.orphanHid = true; }
  }
}

// 12/04 youken K2（kaito 12/03 三度目「旗を地面に刺さない。絶対に。旗は必ず人（旗持ち・指物）とセット。地面に立っている旗は全部消すか、人に持たせる」）：
//   上の 8m の決まり（K391・K470）では、兵のそばなら地に刺さった幟がそのまま立っていた。場の幟の全部（props.js の noboriAll＝置き幟・幟の林・備の幟・城の幟）を見て、
//   ①9m 内の同じ家（look.flag が幟の家と同じ）の兵一人に持たせる（その兵の右手の脇に竿を立て、歩けば付いて動く・一人一本）
//   ②持つ兵がいない幟は隠す。持ち手が討たれる・逃げる・本人になると下ろし、また次の兵を探す。
//   兵を足さない（本物の兵が持つ）・描くのは今の束のまま。?k2flag=0 で前の 8m の決まり、?orphanflag=1 で全部出す（比べる時だけ）。
const K2OLD = typeof location !== 'undefined' && /[?&]k2flag=0\b/.test(location.search);
const SEARCH = 9, SIDE = 0.32, LIFT = 0.25;
const sameHouse = (k, lf) => !!k && !!lf && (k === lf || lf.endsWith('_' + k) || k.endsWith('_' + lf));
// 12/04 F06：遠くて束で描かれている兵（u.imp＝本物の兵が映っているが mesh.visible は偽）も持ち手にする。前は遠い備の幟が全部隠れ、近づくと急に出た（K523「旗が消える」）
function canHold(u, kind) {
  return u.alive && !u.gone && !u.isStruct && !u.isPlayer && u.type !== 'player' && !u.mounted && !u.fleeing && !u._k2Flag
    && u.look && sameHouse(kind, u.look.flag) && (!u.mesh || u.mesh.visible !== false || (u.imp && !u.camHidden)) && !(u.group && (u.group.hidden || u.group.routed));
}
function inScene(o, sc) { for (let p = o; p; p = p.parent) { if (p === sc) return true; if (!p.visible) return false; } return false; }
function hide(f) { if (f.visible) { f.visible = false; f.userData.orphanHid = true; } }
function release(grp, f) { const u = grp.userData.k2Holder; if (u && u._k2Flag === grp) u._k2Flag = null; grp.userData.k2Holder = null; hide(f); }
let _best = null, _bd = 0, _kind = '', _fx = 0, _fz = 0;
(globalThis.__f56leakHooks ||= []).push(() => { _best = null; });   // 12/19 F56（?f56leak=1 の時だけ）：最後に選んだ兵を戦の後まで掴まない
onBattleExit(() => { _best = null; funeForget(); });   // 12/19 F63（?f63leak=1）：上の F56 の手と同じ（?f63leak だけ入れた時も放す）
function visit(u) {
  if (!canHold(u, _kind)) return;
  const dx = u.pos.x - _fx, dz = u.pos.z - _fz, d = dx * dx + dz * dz;
  if (d < _bd) { _bd = d; _best = u; }
}
function follow(grp, u, sc) {
  if (grp.parent !== sc) sc.attach(grp);
  const h = u.heading ?? u.mesh?.rotation.y ?? 0; let x = u.pos.x + Math.cos(h) * SIDE, z = u.pos.z - Math.sin(h) * SIDE; const y = u.pos.y + LIFT;
  if (f58SaoOn()) { const q = f58SaoAt(grp, u); if (q) { x = q.x; z = q.z; } }   // 12/19 F58：腕の所（f58_sao.js）で手へ寄せた差で置く（?f58sao=1）
  if (f58SaoOn() && !grp.matrixAutoUpdate) { grp.matrixAutoUpdate = true; grp.updateMatrix(); grp.updateMatrixWorld(true); }   // 12/24 F58：行列の自動更新を切られた幟も持ち手へ動かす（馬印と同じ）
  const p = grp.position;
  if (Math.abs(p.x - x) + Math.abs(p.z - z) + Math.abs(p.y - y) < 0.02) return;
  // 12/05 クラウドせ：据えた台の上の撃ち手（u.k2FlagFace＝真田丸の塀）は、布の面を兵の向き（寄せ手）へ向ける。歩く兵の幟は後ろへ流す今のまま
  p.set(x, y, z); grp.rotation.set(0, h + (u.k2FlagFace ?? Math.PI * 0.5), 0);
  grp.updateMatrixWorld(true);
}
// 12/04 F06（K391・K470・K523 の続き・kaito 12/04「旗と竿は必ず持つ兵の手か背に。兵のいない旗は出さない」）：
//   幟のほかに、本陣の馬印（props.js umajirushi＝陣幕の後ろ・戦が立てる物・オンライン対戦の両本陣）と旗竿立て（hatazao）が、兵のいない所に立っていた。
//   ①馬印は、その居場所（k2Home）の 12m 内の徒歩の兵一人に持たせる（同じ軍の兵だけ・一人一本・幟より先）。持ち手が討たれる・逃げる・居場所から 16m 離れると下ろして次の兵を探し、いなければ隠す。
//     戦が倒している間（傾き 0.6 より大）は触らない（天王寺・岡山の「馬印を起こす」・オンラインの陥落）。
//   ②旗竿立て（巻いた旗の竿の束）は持つ兵がいないので戦の場では出さない。
//   ?k2pole=0 で前の見え方（比べる時だけ）。
const POLE_OLD = typeof location !== 'undefined' && /[?&]k2pole=0\b/.test(location.search);
const POLE_FAR = 16, POLE_SEARCH = 12;
let _team = -1;
function visitPole(u) {
  if (!u.alive || u.gone || u.isStruct || u.isPlayer || u.type === 'player' || u.mounted || u.fleeing || (u._k2Flag && u._k2Flag.userData.uma) || (_team >= 0 && u.team !== _team)) return;
  if (u.camHidden || u.group && (u.group.hidden || u.group.routed)) return;   // 遠くて束で描かれている兵（u.imp＝mesh.visible が偽でも映っている）も持ち手にする：馬印は高く、遠くからも見える
  const dx = u.pos.x - _fx, dz = u.pos.z - _fz, d = dx * dx + dz * dz;
  if (d < _bd) { _bd = d; _best = u; }
}
function poleDrop(g) { const u = g.userData.k2Holder; if (u && u._k2Flag === g) u._k2Flag = null; g.userData.k2Holder = null; }
function poleHide(g) { if (g.visible) { g.visible = false; g.userData.orphanHid = true; } }
function poleTick(b) {
  const L = poleAll(); if (POLE_OLD || !L.length) return;
  if (b.def && (b.def.town || (b.def.dojo && !b.def.onlineMatch))) return;   // 陣中の町（着陣で馬印を揚げる話）・道場はそのまま。オンライン対戦（道場の決まりで動く）は戦として持たせる
  const A = b.army, sc = b.scene; if (!A || !sc) return;
  // 12/04 F05：探し直す番は馬印の側のコマの数で回す。前は幟の番（b._k2I）を借りていて、幟の数が十二の倍数（一コマ十二本ずつ）の戦や幟の無い戦では
  //   番が一度も回らない馬印があった（隠れたまま、兵が来ても持たれない。太田城の白旗で使者が来ても出なかった）
  const turn = b._k2P = ((b._k2P || 0) + 1) % 12;
  for (let i = 0, n = L.length; i < n; i++) {
    const g = L[i], ud = g.userData;
    if (!ud.k2Home) {
      if (!g.parent || !inScene(g, sc)) continue;   // まだ場に出ていない・隠してある
      g.getWorldPosition(P); ud.k2Home = { x: P.x, z: P.z }; ud.noFreeze = true;
      if (g.parent !== sc) sc.attach(g);   // 動かない物の束（static_freeze・static_batch）に入る前に場の直下へ
    }
    if (!g.visible && !ud.orphanHid) { poleDrop(g); continue; }   // 戦が隠した物には触らない
    if (ud.hatazao) { poleHide(g); continue; }
    if (Math.abs(g.rotation.x) > 0.6 || Math.abs(g.rotation.z) > 0.6) { poleDrop(g); continue; }   // 戦が倒している馬印
    const hm = ud.k2Home; let u = ud.k2Holder;
    if (u) {
      const dx = u.pos.x - hm.x, dz = u.pos.z - hm.z;
      if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.mounted || dx * dx + dz * dz > POLE_FAR * POLE_FAR) { poleDrop(g); u = null; }
    }
    if (!u) {
      if (ud.orphanHid && (turn + i) % 12) continue;   // 隠した馬印は十二コマに一度だけ探す
      _fx = hm.x; _fz = hm.z; _best = null; _bd = POLE_SEARCH * POLE_SEARCH; _team = ud.k2Team ?? -1;
      A.forNear(_fx, _fz, POLE_SEARCH, visitPole);
      u = _best;
      if (!u) { poleHide(g); continue; }
      // 馬印は幟より先：幟を持っている兵しかいなければ、その幟を下ろさせて馬印を持たせる（幟は次の兵を探す）
      const nb = u._k2Flag; if (nb) { nb.userData.k2Holder = null; const nf = nb.userData.flag; if (nf) hide(nf); }
      u._k2Flag = g; ud.k2Holder = u; ud.k2Team = u.team;
    }
    if (u.camHidden) { poleHide(g); continue; }   // 持ち手がカメラの前で隠れている間は、馬印も一緒に隠す（竿だけ宙に残さない）
    if (!g.visible) { g.visible = true; ud.orphanHid = false; }
    const h = u.heading ?? u.mesh?.rotation.y ?? 0, y = u.pos.y, p = g.position; let x = u.pos.x + Math.cos(h) * SIDE, z = u.pos.z - Math.sin(h) * SIDE;
    if (f58SaoOn()) { const q = f58SaoAt(g, u); if (q) { x = q.x; z = q.z; } }   // 12/19 F58：馬印も手へ寄せた差で（?f58sao=1）
    // 12/24 F58（?f58sao=1・高遠 d14 24 秒・足軽 209 の馬印）：動かない物として行列の自動更新を切られた馬印は、位置を持ち手へ移しても描く行列が元の置き場（4.5m 先）のままだった。持たれた馬印は行列を動かす
    if (f58SaoOn() && !g.matrixAutoUpdate) { g.matrixAutoUpdate = true; g.updateMatrix(); g.updateMatrixWorld(true); }
    if (Math.abs(p.x - x) + Math.abs(p.z - z) + Math.abs(p.y - y) < 0.02) continue;
    p.set(x, y, z); g.rotation.y = h; g.updateMatrixWorld(true);
  }
}
// 見張りと描かずの数えが読む：場に見えている馬印・旗竿のうち、持ち手のいない物の数
export function unheldPoleCount(sc) {
  let n = 0;
  for (const g of poleAll()) if (g.visible && inScene(g, sc) && !g.userData.k2Holder && !(Math.abs(g.rotation.x) > 0.6 || Math.abs(g.rotation.z) > 0.6)) n++;
  return n;
}
// 12/05 クラウド 杭瀬川の持ち主（act bot の写真「画面の左下と右下を茶色の大きな板が斜めに塞ぐ」・①の終わり 36〜124秒）：
//   光線で調べると、塞いでいたのは兵に持たせた幟（布 0.75×2.8m）。カメラが高い（地面から 2.8〜5m）と持ち手は「カメラのすぐ前の味方を消す」（高さの差 2m 内）に掛からず、
//   脇の持ち手の幟の布がカメラの 0.1〜5m に入って画面の隅を覆った。兵の指物・隊旗（units.js NEAR_FLAG_THIN）と同じ決まりを持たせた幟にも：
//   カメラから水平に六m 内では布の幅を細くし（六m で元の幅・三m で一割半）、二・七m より内は布を描かない。持ち手と竿はそのまま。?nearflag=0 で前
const NEAR_THIN = !(typeof location !== 'undefined' && /[?&]nearflag=0/.test(location.search));
function nearCam(grp, f, cam) {
  const sx0 = f.userData._k2Sx0 ?? (f.userData._k2Sx0 = f.scale.x);
  const d = Math.hypot(grp.position.x - cam.x, grp.position.z - cam.z);
  let sx = sx0;
  if (d < 6) { if (d < 2.7) return true; sx = sx0 * Math.max(0.15, (d - 3) / 3); }
  if (Math.abs(f.scale.x - sx) > 0.01) { f.scale.x = sx; f.updateMatrix(); f.updateMatrixWorld(true); }
  return false;
}
export function orphanFlagTick(b) {
  if (OFF) return;
  if (K2OLD) return oldTick(b);
  poleTick(b);
  funeTick(b);   // 12/26 F41 ?f41fune：乗り手のいない舟の船印（既定は切＝何もしない）
  const A = b.army, sc = b.scene, F = noboriAll(), cam = b.camera && b.camera.position;
  if (!A || !sc || !F.length) return;
  const per = Math.ceil(F.length / SLICES), i0 = (b._k2I || 0) % F.length;
  b._k2I = i0 + per;
  for (let i = 0, n = F.length; i < n; i++) {
    const f = F[i], grp = f && f.parent;
    if (!grp) continue;
    const u = grp.userData.k2Holder;
    if (u) {
      // 持ち手が倒れた・逃げた・本人になった・ほかの所が幟を下ろした（倒れた・燃えた・備の幟を下げた）→ 下ろす
      if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.mounted || !grp.visible || (!f.visible && !f.userData.orphanHid) || grp.parent && !inScene(grp.parent, sc)) { release(grp, f); continue; }
      if (u.camHidden) { hide(f); continue; }   // 12/04 F06：持ち手がカメラの前で隠れている間は幟も一緒に隠す（体の無い所に幟だけ残さない）。戻れば下でまた出す
      if (f58SaoFar(u)) { hide(f); continue; }   // 12/25 F74（?f58sao=1）：骨の旗持ちが倒れ・転がる姿の間（両手が体から 1m 超）は幟を隠す（f58_sao.js）
      if (!f.visible) { f.visible = true; f.userData.orphanHid = false; }
      follow(grp, u, sc);
      if (NEAR_THIN && cam && nearCam(grp, f, cam)) hide(f);
      continue;
    }
    if (!f.visible && !f.userData.orphanHid) continue;   // ほかの所が隠した旗（倒れた・燃えた）には触らない
    // 持ち手のいない幟は、探す番が来るまで隠しておく（地に刺さったまま一コマも見せない）
    const mine = ((i - i0 + n) % n) < per;
    if (!mine) { if (!f.userData.k2Seen) hide(f); continue; }
    f.userData.k2Seen = true;
    if (!inScene(grp, sc)) { hide(f); continue; }
    f.getWorldPosition(P); _fx = P.x; _fz = P.z; _kind = grp.userData.kind; _best = null; _bd = SEARCH * SEARCH;
    if (_kind) A.forNear(_fx, _fz, SEARCH, visit);
    if (_best) { _best._k2Flag = grp; grp.userData.k2Holder = _best; f.visible = true; f.userData.orphanHid = false; follow(grp, _best, sc); }
    else hide(f);
  }
}
// check.mjs の見張り（flag_guard.mjs）と描かずの数えが読む：場に見えている幟のうち、持ち手のいない物の数
export function unheldFlagCount(sc) {
  let n = 0;
  for (const f of noboriAll()) { const g = f && f.parent; if (g && f.visible && inScene(g, sc) && !g.userData.k2Holder) n++; }
  return n;
}
