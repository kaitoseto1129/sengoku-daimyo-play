// 手取川の重さ（11/18 クラウド tedorigawa-owner・台帳 K365 の重さの表で全戦一番重い：iPhone の真似 中央122.6ms）。
//   描かずの数えで開幕の四十秒は生きた兵 315〜319 人（上限 250）・一コマの計算 20ms 前後。重いのは兵の数に比例する共通の計算（act・animate）。
//   共通の idle_park.js は携帯の味方の組だけを休ませる。手取川は北岸の奥（九十〜百五十m）で待つ上杉の後備え・旗本・脇備えと、
//   南岸で受け取りを待つ滝川の手が、遊ぶ間ずっと持ち場に立つだけ。これを敵味方とも休ませる。携帯（MEM_TIGHT）だけ：携帯は二十八m より先の兵を
//   遠景の束で描く（army_quality.js の段2）ので、形を外しても同じ姿で見える。パソコンは束にしないので休ませない（消えて見えるため）
//   （units.js の idleSkip。体の形は場から外し、遠景の束（updateImpostors）が同じ場所に描く）。兵の並び army.units はそのまま（数え・勝ち負けは変わらない）。
//   休ませる組：本人の組でない・崩れていない・持ち場で待つ（hold・yari）・動いていない・持ち場が本人から六十m より遠い・四十五m 内に相手の兵がいない。
//   兵：名の無い・馬に乗らない・旗持ちでない・狙いも打ち込みも無い兵だけ。敵が寄る・本人が近づく・組が動けば〇・五秒で起こす。
//   ?tdpark=0 で切る（前後の比べ用）
import { MEM_TIGHT } from '../settings.js';
const PARK22 = typeof location === 'undefined' || !/[?&]k1222park=0(&|$)/.test(location.search);

export function tedoIdleFar(rt) {
  if (!MEM_TIGHT) return;
  const F = rt.flags;
  if ((F._tdkT || 0) > rt.t) return;
  F._tdkT = rt.t + 0.5;
  if (typeof location !== 'undefined' && /[?&]tdpark=0\b/.test(location.search)) return;
  const me = rt.player?.u; if (!me || !rt.army) return;
  const P = me.pos, A = rt.army;
  const off = rt.over || F.ending || !me.alive;
  // 12/22 kaito「消えてく兵まだいる」：体を外した兵は遠景の束（updateImpostors）が描くが、束は霧の手前（FLAT.far）では描かない決まり（flat_rule.js）で、
  //   55〜92m の兵が目の前で消えていた。共通の idle_park.js と同じく霧の先（FLAT.far＋十m・七十m 以上）の兵だけ休ませる。?k1222park=0 で前
  const PD = PARK22 ? Math.max(70, (FLAT.on ? FLAT.far : 0) + 10) : 55, GD = PARK22 ? PD + 5 : 60;
  let n = 0;
  for (const g of A.groups) {
    if (!g.units || !g.units.length) continue;
    let idle = !off && !g.isPlayerSquad && !g.routed && (g.order === 'hold' || g.order === 'yari') && !g.marching &&
      (g.anchorSpeed || 0) < 0.1 && !!g.anchor && Math.hypot(g.anchor.x - P.x, g.anchor.z - P.z) > GD;
    if (idle && A.foeNear(g, 45)) idle = false;
    for (const u of g.units) {
      // 12/26 柵・門（pos の無い狙い）を打つ兵は戦っている最中：下の距離の行へ進ませない。ここで休ませていた兵は起こす
      if (u.target?.isStruct && u.target.alive && (!u.idleSkip || u._tdk)) {
        if (u._tdk) { u._tdk = false; u.idleSkip = false; if (u.mesh && !u.mesh.parent && u._tdParent) { if (!u.gone) u._tdParent.add(u.mesh); u._tdParent = null; } }
        continue;
      }
      if (u.idleSkip && !u._tdk) continue;   // 共通の idle_park が休ませた兵はそちらに任せる
      const on = idle && u.alive && !u.gone && !u.isPlayer && !u.name && u.type !== 'busho' && !u.mounted && !u.stdHeld && !u.isStandard && !u.atk && !(u.target && u.target.alive && Math.hypot((u.target.pos || u.target).x - u.pos.x, (u.target.pos || u.target).z - u.pos.z) < 45) &&
        Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > PD;
      if (on) n++;
      if (!!u._tdk === on) continue;
      u._tdk = on; u.idleSkip = on;
      if (on && u.mesh?.parent) { u._tdParent = u.mesh.parent; u.mesh.parent.remove(u.mesh); }
      else if (!on && u.mesh && !u.mesh.parent && u._tdParent) { if (!u.gone) u._tdParent.add(u.mesh); u._tdParent = null; }   // K399：休む間に去った兵（despawn）は場へ戻さない（行列が止まったまま原点で描かれ、山崎で毎コマ千三百回の描きになっていた）
    }
  }
  F.tdParked = n;
}

// 11/22 クラウド 手取川の持ち主（K564）：記憶4GB 以下の携帯（MEM_BUDGET.real＝205）で本物の兵が予算を越えた（mem=4 の描かずの数えで 30秒 329・150秒 259・300秒 224）。
//   天王寺砦・天王寺岡山・関ヶ原 k06 と同じ手：三秒ごとに、本人とカメラから百m 外・持ち場で待つ・斬り合っていない組の名の無い徒の兵を、遠い組から外す（一組六人・三百m 外は四人まで残す）。
//   まだ越える時は百五十m 外へ逃げ去った組の名の無い兵を外す。名のある将・旗持ち・馬・本人の組・前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り
import { FLAT } from '../flat_rule.js';
import * as THREE from 'three';
// 12/20 kaito「兵の数減らすやつとか」（色と同じく決まりの例外・K1304）・12/15「見えている範囲で出す」：
//   ①画面の中で霧の手前（FLAT.far＋十m の内）に見える組は、待ちの組を三人・二人まで削る段（四十五m・六十m の段）でも削らない（画面の外・霧の先の組から削る）。
//   ②削った組は、何人をどの兵で削ったかを覚え（g._tdCut）、組が持ち場を離れて動き出した時か本人とカメラの百三十m 内へ来た時に、
//     霧の先か画面の外にいる間だけ、削った兵を組へ戻す（一秒に十二人まで）。待つ間に削られて段の波が空になる（設楽原の内藤隊）のを全戦で無くす。?k1220td=0 で前
const TD20 = typeof location === 'undefined' || !/[?&]k1220td=0(&|$)/.test(location.search);
const _tdFr = new THREE.Frustum(), _tdPm = new THREE.Matrix4(), _tdV = new THREE.Vector3();
function tdView(rt) {
  const cam = rt.camera; if (!cam || !cam.projectionMatrix) return null;
  cam.updateMatrixWorld(); _tdPm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _tdFr.setFromProjectionMatrix(_tdPm);
  const R = Math.max(60, FLAT.far || 92) + 10, c = cam.position;
  return (p) => Math.hypot(p.x - c.x, p.z - c.z) < R && _tdFr.containsPoint(_tdV.set(p.x, (p.y || 0) + 1, p.z));
}
// 12/25 10時50分 UTC クラウド 小牧の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：
//   近づく試し（_komaki_vd_trap・小牧一）で、ここの間引きが画面の中・カメラから七十〜百二十五 m（霧の果て 140m の手前）の味方の後詰・後備えを二百人ほど外していた
//   （共通の despawn は画面の中の敵だけを走らせて外し、味方はその場で消す）。画面の中で霧の果てより手前の兵は外さない（画面の外か霧の奥へ出てから次の見回りで外す）。?k1225td=0 で前
const K1225TD = !(typeof location !== 'undefined' && /[?&]k1225td=0(&|$)/.test(location.search));
// 12/25 11時 UTC クラウド 手取川の持ち主：tdCut を通らずに直に despawn していた三か所（道の始めの行軍の列・カメラの後ろ／本人の四十五m 外の列・崩れて逃げる兵）にも同じ物差しを当てる
function tdSeen(rt, u) {
  return K1225TD && !!u.mesh && !u.offscreen && !u.isPlayer && (u.camD ?? 999) < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5);
}
function tdCut(rt, u) {
  if (tdSeen(rt, u)) return;
  const g = u.group;
  if (TD20 && g && !g.isPlayerSquad && u.alive && u.hp > 0) {
    const L = g._tdCut || (g._tdCut = []), o = u.mounted && u.type !== 'cavalry' ? { horse: true } : null, key = u.type + (o ? 'h' : '');
    const e = L.find((x) => x.key === key); if (e) e.n++; else L.push({ key, type: u.type, n: 1, o });
    rt.flags.tdCutN = (rt.flags.tdCutN || 0) + 1;
  }
  rt.army.despawn(u);
}
const IDLE_ORD = { hold: 1, yari: 1, path: 1, flee: 1 };
function tdRefill(rt, inView) {
  const me = rt.player.u.pos, cam = rt.camera?.position;
  let room = 12;
  for (const g of rt.army.groups) {
    if (room <= 0) break;
    if (!g._tdCut || !g._tdCut.length || !g.units) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (!us.length || g.routed) { g._tdCut = null; continue; }
    const near = us.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 130 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 130));
    if (!near && IDLE_ORD[g.order]) continue;
    if (inView && us.some((u) => inView(u.pos))) continue;   // 目の前で湧かせない（霧の先・画面の外の間に戻す）
    const list = [];
    for (const e of g._tdCut) { if (room <= 0) break; const n = Math.min(e.n, room); e.n -= n; room -= n; list.push({ type: e.type, n, o: e.o || undefined }); }
    g._tdCut = g._tdCut.filter((e) => e.n > 0);
    rt.flags.tdBackN = (rt.flags.tdBackN || 0) + list.reduce((a, x) => a + x.n, 0);
    try { rt.army.queueSpawn ? rt.army.queueSpawn(g, list) : rt.army.spawn(g, list); } catch (e) { g._tdCut = null; }
  }
}
import { MEM_BUDGET } from '../device_tier.js';
import { isTouch } from '../touch.js';
// 11/28 クラウドせ（K659 上杉編 u12）：上杉編は織田の追手の列が味方（本人の側）に回り、記憶の多い携帯（予算なし）で4分に453・山576 人だった。
//   capIn を渡せば、その数を携帯の上限にする（u12 は realCapOf＝250 を渡す）。渡さない織田編は今まで通り（記憶4GB 以下の予算だけ）
export function tedoMemCap(rt, dt, capIn, o) {   // o.pc：パソコンでも同じ間引きを使う（12/12 クラウド岐阜城・既定は携帯だけ）
  const F = rt.flags, cap = Math.min(capIn ?? Infinity, MEM_BUDGET.real ?? Infinity);
  if ((!isTouch && !o?.pc) || !Number.isFinite(cap) || !rt.player?.u || !rt.army) return;
  if ((F._tdCapT = (F._tdCapT || 0) - dt) > 0) return;
  //   11/30 クラウドわ（K659 織田編）：始めの十二秒は陣と備が次々に立つ（mem_budget --mobile の山 271 は一秒目）。その間は毎コマ、後も一秒ごとに見る（三秒の間に寄せの組が立ち 265 を越えた）
  F._tdCapT = rt.t < 12 ? 0 : 1;
  const inView = TD20 ? tdView(rt) : null;
  if (TD20) tdRefill(rt, inView);
  let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position;
  //   道の始めの行軍の列（march_open.js の飾りの味方十八人）は、着いた後に列の誰もが本人の七十m の外なら先に外す（天王寺砦・雑賀・関ヶ原と同じ）
  const mg = F.marchG;
  if (mg && rt.t > 45) {
    const us = (mg.units || []).filter((u) => u.alive && !u.gone);
    if (us.length && !us.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70)) for (const u of us) { if (tdSeen(rt, u)) continue; try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
  }
  //   11/22 クラウド 手取川の持ち主：列は本人の二十五m ほどで立ち続け（mem=4 の数え 30〜270秒ずっと十八人）、七十m の外へ出ないので外れなかった。
  //   まだ越える時は、列のうちカメラの後ろにいる兵か本人から四十五m 外の兵から外す（見えている前の兵は残す・名のある将と旗は残す）
  if (over > 0 && mg && rt.t > 45 && cam) {
    const fx = me.x - cam.x, fz = me.z - cam.z;
    for (const u of (mg.units || [])) {
      if (over <= 0) break;
      if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.type === 'busho' || u.atk || (u.target && u.target.alive) || tdSeen(rt, u)) continue;
      if ((u.pos.x - cam.x) * fx + (u.pos.z - cam.z) * fz < 0 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 45) { try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
    }
  }
  if (over <= 0) return;
  const farR = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
  //   12/02 実機 clear32 の志賀（町口の段で 800秒立ち尽くし・刻限）：筋書きの控え（u.keepReal。後の段で寄せて来る組）まで遠い順に外し、
  //   朝倉の先手 17人が開戦七秒で 3人になり、町口へ寄せる敵が来ず段が進まなかった。keepReal はどの間引き（depth_reserve.js など）も外さない決まりなので、ここでも外さない
  //   12/02 kaito2 毎時二（K349 姉川の山 252〜255）：一人きりの将へ供回りが上限を越えて足した者（u._retExtra・lord_retinue.js の EXTRA 十二まで）を、ここが外し、
  //   また足す…が五秒ごとに回り（百二十秒で信長の本陣へ二百二十九人）、いつも上限を二〜五越えていた。足した者は残し、ほかの遠い組から外す
  const keep = (u) => u._retExtra || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.keepReal || u.type === 'busho';
  //   11/28 クラウドか（K659/K564 上杉編 u12）：mem=4 の数えで 60〜420秒 271〜354（予算 205）。残りの多くは百m 外で待つ上杉の騎馬の組（馬廻・後続・二番手・退き道へ回る騎馬 各7〜11）で、
  //   乗り手を keep で外さなかった。誰もが百m 外の組だけは、名の無い乗り手も切ってよい（名のある将・旗・組頭は残す。組は lo 人まで残る）
  const keepFar = (u) => u._retExtra || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.keep || u.keepReal || u.type === 'busho' || u.leader || u.isLeader;
  // 12/25 JPjoy ⑧：狙う相手が柵・門（isStruct）の時は pos が無く x・z だけ。pos を読んで戦ごと落ちた（小谷 段1 207秒）→ (target.pos || target) で読む
  const gs = [];
  for (const g of rt.army.groups) {
    //   11/22 クラウド 手取川の持ち主：南岸の奥（百六十m）を行く滝川の旗本（道を歩く組・十五人）が切られず 30秒 242 に残った。
    //   道を歩く組も、誰もが本人とカメラから百二十m 外で、四十五m 内に相手がいない時は同じく六人まで残して外す
    const walk = g.order === 'path' && !g.retreatOnly;
    //   11/30 クラウドわ（K659 織田編）：陣幕の奥（三百m）へ退く上杉謙信の旗本（move・十五人）が切られず山 271 に残った。
    //   move の組も、誰もが本人とカメラから二百m 外で、四十五m 内に相手がいない時は同じく外す
    const mv = g.order === 'move' && !g.retreatOnly && g.units && g.units.every((u) => !u.alive || u.gone || farR(u.pos, 200));
    // 12/26 13:55 UTC クラウド 設楽原の一時間の持ち主（一番の禁止「映る兵が消える」）：筋書きが名指しで寄せる小勢（noMemCut＝設楽原の物見の十人）は待ちの組として削らない（POSLOG 1342：物見五人が本人の四十二m で一度に外れた）
    if (g.isPlayerSquad || g.routed || g.shFill || g.noMemCut || !(g.order === 'hold' || g.order === 'yari' || walk || mv) || !g.units) continue;   // 12/08 設楽原の柵の切れ目ない列（shFill）は削らない（kaito「柵の内にびっしり整列」）
    if (g.units.some((u) => u.alive && !u.gone && u.target?.isStruct && u.target.alive)) continue;   // 柵・門を打つ兵のいる組は戦い中
    const us = g.units.filter((u) => u.alive && !u.gone);
    const lo = us.every((u) => farR(u.pos, 300)) ? 4 : 6;
    if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && Math.hypot((u.target.pos || u.target).x - u.pos.x, (u.target.pos || u.target).z - u.pos.z) < 30) || !farR(u.pos, walk ? 120 : 100))) continue;
    // 遠くて間引ける候補だけ、重い敵の近さの走査を行う。
    if ((walk || mv) && rt.army.foeNear && rt.army.foeNear(g, 45)) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us, lo } of gs) {
    if (over <= 0) break;
    const cut = us.filter((u) => !keepFar(u)).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { tdCut(rt, cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  //   11/28 クラウドか：それでも越える時（u12 は 6 人残りの遠い組が三十余りで 250 前後）は、誰もが百五十m 外の組を三人まで（組頭と旗は残る）
  if (over > 0) for (const { us } of gs) {
    if (over <= 0) break;
    const live = us.filter((u) => u.alive && !u.gone);
    //   11/30 クラウドわ（K659 織田編）：百二十〜百五十m で待つ上杉の五人の組（将と四人）が残り 255〜268 だった。百二十m 外から三人まで
    if (live.length <= 3 || !live.every((u) => farR(u.pos, 120))) continue;
    const cut = live.filter((u) => !keepFar(u)).reverse();
    for (let k = 0; k < cut.length && over > 0 && live.length - k > 3; k++) { try { tdCut(rt, cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  //   11/28 18時 クラウド手取川の持ち主（K564）：mem=4（予算 205）の数えで 60秒 284・120秒 265・360秒 250。残りは本人の四十五〜百m で
  //   出番を待つ上杉の波の組（hold・相手無し・各六人が三十組余り）。まだ越える時は、誰もが本人とカメラから四十五m 外で、
  //   斬り合っていない待ちの組を三人まで（組頭・旗・名のある将は残す）。遠い組から
  if (over > 0) {
    const idle = [];
    for (const g of rt.army.groups) {
      if (g.isPlayerSquad || g.routed || g.shFill || g.noMemCut || !(g.order === 'hold' || g.order === 'yari' || g.order === 'path') || !g.units) continue;
      if (g.units.some((u) => u.alive && !u.gone && u.target?.isStruct && u.target.alive)) continue;   // 柵・門を打つ兵のいる組は戦い中
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 3 || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && Math.hypot((u.target.pos || u.target).x - u.pos.x, (u.target.pos || u.target).z - u.pos.z) < 30) || !farR(u.pos, 45))) continue;
      if (inView && us.some((u) => inView(u.pos))) continue;   // 12/20 見えている組は削らない
      const c = g.center ? g.center() : us[0].pos;
      idle.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
    }
    idle.sort((a, b) => b.d - a.d);
    for (const { us } of idle) {
      if (over <= 0) break;
      const cut = us.filter((u) => !keepFar(u)).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 3; k++) { try { tdCut(rt, cut[k]); over--; } catch (e) { /* そのまま */ } }
    }
  }
  //   11/30 クラウドわ（K659 織田編）：二十〜四十五秒（殿の段）は、本人の四十五〜七十m で出番を待つ上杉の三人の組が四十組余りで山 264〜270 だった。
  //   まだ越える時は、誰もが本人とカメラから六十m 外で斬り合っていない待ちの組を二人まで（組頭・旗・名のある将は残す）。遠い組から
  if (over > 0) {
    const idle2 = [];
    for (const g of rt.army.groups) {
      if (g.isPlayerSquad || g.routed || g.shFill || g.noMemCut || g.order !== 'hold' || !g.units) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 2 || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive) || !farR(u.pos, 60))) continue;
      if (inView && us.some((u) => inView(u.pos))) continue;   // 12/20 見えている組は削らない
      const c = g.center ? g.center() : us[0].pos;
      idle2.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
    }
    idle2.sort((a, b) => b.d - a.d);
    for (const { us } of idle2) {
      if (over <= 0) break;
      const cut = us.filter((u) => !keepFar(u)).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 2; k++) { try { tdCut(rt, cut[k]); over--; } catch (e) { /* そのまま */ } }
    }
  }
  if (over > 0) for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
    for (const u of g.units) {
      if (over <= 0) break;
      if (!u.alive || u.gone || keep(u) || !farR(u.pos, 150) || tdSeen(rt, u)) continue;
      try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
    }
  }
  //   12/12 21 UTC クラウドさ（全アカウントの最優先＝重さ）：織田編を描かず iPhone 見なしで数えた生きた兵の山＝志賀 351・大河内 303・野田福島 281・比叡山 272・刀根坂 262（上限 250）。
  //   残りは布陣の表の keep の味方の待ちの備（志賀は 織田の守りの後詰 二十四人・十七人ほか 七十m 外）で、上の手では外せない。共通の keepAllyTrim をここから呼ぶ（tedoMemCap を使う全戦・?k1212kat=0 で前）
  if (over > 0 && !K1212KAT0) keepAllyTrim(rt, capIn);
}

// 12/12 20 UTC クラウドさ（全アカウントの最優先＝重さ・大河内で見つけた）：携帯の真似（描かず）で大河内の生きた兵が 60秒 329〜341（上限 250 ほど）。
//   残る訳＝布陣の表の keep（fujin_place の keepReal）の味方の待ちの備（南の陣・後ろ 二十四人×2・十人×6 ほか）を tedoMemCap が外せない。
//   岐阜城の係の手（b_k03_gifu.js ?k03al）を共通の部品にした：携帯だけ、上限を越える時、味方の布陣の備のうち持ち場で待つだけ（斬り合わず・傷無し）で
//   本人の三十m 外かつ（四十五m 外かカメラの後ろ）の組を遠い順に四人まで減らす（将・旗・名のある者は残す・敵と段の的の組 noSleepFar は触らない）。
//   一秒に十二人まで（一コマで何十人も外さない）。o.off が真なら何もしない（戦ごとの ?旗 で前に戻す）
const K1212KAT0 = typeof location !== 'undefined' && /[?&]k1212kat=0\b/.test(location.search);
export function keepAllyTrim(rt, capIn, o) {
  const F = rt.flags;
  if (!isTouch || o?.off || !rt.player?.u || !rt.army || (F._kaTrimT || 0) > rt.t) return;
  F._kaTrimT = rt.t + 1;
  const cap = Math.min(capIn ?? Infinity, MEM_BUDGET.real ?? Infinity);
  if (!Number.isFinite(cap)) return;
  const me = rt.player.u, P = me.pos, cam = rt.camera?.position;
  let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const gs = [];
  for (const g of rt.army.groups) {
    if (!g._fjR || g.team !== me.team || g.order !== 'hold' || g.noSleepFar || g.isPlayerSquad || g.routed || !g.units) continue;
    const us = g.units.filter((u) => u.alive && !u.gone); if (us.length <= 4) continue;
    if (us.some((u) => u.target || u.atk || u.hp < (u.maxHp || u.hp))) continue;
    let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
    const d = Math.hypot(cx - P.x, cz - P.z);
    const behind = cam && ((cx - cam.x) * (P.x - cam.x) + (cz - cam.z) * (P.z - cam.z)) < 0;
    if (d < 30 || !(d > 45 || behind)) continue;
    gs.push({ us, d });
  }
  gs.sort((a, b) => b.d - a.d);
  if (over > 12) over = 12;
  for (const { us } of gs) {
    if (over <= 0) break;
    const cut = us.filter((u) => !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.banner || u.type === 'busho' || u.leader || u.isLeader)).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > 4; k++) { try { tdCut(rt, cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
}
