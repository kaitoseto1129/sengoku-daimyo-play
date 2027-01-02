// 12/16 Kaito（全217戦の報告 2章「兵が一息で飛んだ（6m 超）」26戦・8章「6m 超の瞬間移動を0件」）：
//   戦の筋書き・新手の置き直し・押し合いの端の留め・散らしなど、どこかで兵の位置（u.pos）を直に書き換えると、見える所で兵が一コマに十〜三十m 跳んだ。
//   これまでは跳ばせた所を一つずつ直していた（depth_reserve・depth_real・army_move の端の留め…）。ここは一コマの終わり（battle.update の後・描く前）に全員を一度見て、
//   前のコマから 5.5m より動いた兵は元の所へ戻し、書かれた行き先へ速足（11m/秒）で寄せる。行き先は消さないので、筋書きの意図（そこに立たせる）は数秒遅れて叶う。
//   跳ばしてよい物：本人・建物・去った兵・櫓や梯子の上・使番・高さが 2.5m 以上変わる（塀の上・中へ）・間に塀や柵がある・本人から 150m より遠い所どうし・
//   筋書きが warpedOnce を新しく立てた一度・暗転や場面替えの間（scene を隠す・cutT）。?wg=0 で前の通り
import { groundAt } from './floors.js';
import { k1228View } from './bhelp.js';

const OFF = typeof location !== 'undefined' && /[?&]wg=0\b/.test(location.search);
// 12/16 二つ目（kaito「急激な移動はやめてほしい」・四つの見張り pop_watch.js で if02 に一コマ 1.1〜2m の押し出し 28回）：上限を 5.5m から
//   「一コマ 1m か、15m/秒で動ける長さの大きい方」へ下げる（走り・馬の駆けは 15m/秒より遅いので触らない）。寄せる速さも 14m/秒に
const CAP0 = 1.0, VMAX = 15, SPEED = 14, FAR = 150;
// 12/23 クラウドせ（もしも編 if15・if06 で味方が一息で 70〜170m 飛んだ）：「間に塀がある」の跳ばしてよいは、塀を越える・中へ入る短い跳び（20m まで）だけにする。
//   町や城の戦は塀が多く、遠い置き直しが塀の抜け道で全部通っていた。?wg23=0 で前の通り
const WALL_OK = typeof location !== 'undefined' && /[?&]wg23=0\b/.test(location.search) ? Infinity : 20 * 20;

// 12/29 zenbu-v1（K1756-39・文句 9 戦「兵が一息で飛ぶ」）：上の「跳ばしてよい物」（筋書きの warpedOnce・塀越し 20m まで・高さの違い）も、画に映っていれば飛んで見える
//   （稲葉山の七曲りの寄せ手 10m 先・本能寺の小姓衆 18m 先）。本人の画に前の所か行き先が映っている間は元の所へ留めて行き先を覚え、どちらも映らなくなった所で移す。
//   映る＝画面の枠の中・霧の手前で、建物と地形の陰でない（bhelp.js k1228View）。留めている間の兵は今まで通り戦う。45 秒たっても映ったままなら筋書きのために移す（詰みを作らない）。
//   幕・暗転・本人が一緒に移った時・始まりの 2 秒・相手の分身・梯子や櫓の上・使番は前のまま。?v1tobu=0 で前
const HOLD = typeof location === 'undefined' || !/[?&]v1tobu=0\b/.test(location.search);
const HOLD_MIN = 2.5 * 2.5, HOLD_T = 45;
// 12/30 zenbu-v1（鳥取 752 秒「取って返す新手」が 53m 跳ぶ）：上の 45 秒の時切れが、映ったままの兵を 45 秒前の古い行き先へ跳ばしていた（鳥取・姉川で 12 人中 11 人）。
//   時切れでも映っている間は跳ばさない：攻め寄せている組の兵は古い行き先を捨て、ほかは自分の足で走らせる（6m/秒・着くまで 15 秒ごとに走り直す）。?v1late=0 で前
const LATE = typeof location === 'undefined' || !/[?&]v1late=0\b/.test(location.search);
const RUN = 6, RUN_T = 15;
// 12/31 K1842（賤ヶ岳・近づく試し 札なし 6 本中 3 本で消え 1）：頭（1.9m）だけを見ると、丘の陰から旗だけ出ている兵を「映っていない」と放し、供回りの足し（lord_retinue.js swapFar）の移しで高山右近の備の兵が
//   本人の 80m 先から 220m 先へ一コマで消えた。旗の先（3.6m。近づく試しと同じ高さ）まで見る。?k1842hata=0 で前
const HATA = typeof location === 'undefined' || !/[?&]k1842hata=0\b/.test(location.search);
const seenAt = (rt, x, z) => { try { return k1228View(rt, x, z, 1.2, HATA ? 3.9 : 1.9); } catch (e) { return false; } };

// 12/29 zenbu-v1（K1756-39・稲葉山 551 秒 1.7m・575 秒 4.8m）：兵の姿勢の更新（army_anim.js warpGlide）の後に置き直した分は、次のコマの滑りが「今 飛んだ」と読み、
//   体を一コマだけ先へ出してから元の所へ引き戻し、滑らせ直していた（行って戻る）。見えない所で済ませた移しは滑りに覚え直させ、短い置き直しはこのコマから滑らせる。?v1ato=0 で前
const TAKASA = typeof location === 'undefined' || !/[?&]k1756ta=0\b/.test(location.search);
const ATO = typeof location === 'undefined' || !/[?&]v1ato=0\b/.test(location.search);
const glideForget = (u) => { if (ATO && u._gX !== undefined) { u._gX = u.pos.x; u._gZ = u.pos.z; u._gox = u._goz = 0; } };
function glideNow(A, u, dx, dz, dt) {
  if (!ATO || u._gX === undefined || !u.mesh || u.offscreen || !(u.camD < 50) || u.dying || u.climb || u.perch || u.downed || A.time - u._gT > Math.max(0.1, dt * 2)) return;
  const d2 = dx * dx + dz * dz;
  if (d2 < 1.44 || d2 >= 36 || Math.hypot(u.pos.x - u._gX, u.pos.z - u._gZ) < 1.2) return;   // 更新の前の置き直しは warpGlide が済ませている
  u._gox = (u._gox || 0) - dx; u._goz = (u._goz || 0) - dz; u._gX = u.pos.x; u._gZ = u.pos.z;
  u.mesh.position.x = u.pos.x + u._gox; u.mesh.position.z = u.pos.z + u._goz;
}

export function warpGuard(rt) {
  if (OFF) return;
  const A = rt && rt.army, P = rt && rt.player && rt.player.u;
  if (!A || !P || !A.units || rt.disposed) return;
  const t = rt.t || 0, dt = Math.min(0.25, Math.max(0, t - (rt._wgT ?? t))); rt._wgT = t;
  const CAP = Math.max(CAP0, VMAX * dt), CAP2 = CAP * CAP;
  const free = rt.scene?.visible === false || (rt.cutT != null && t - rt.cutT < 1.5);
  const px = P.pos.x, pz = P.pos.z;
  const Pl = rt._wgPl || (rt._wgPl = { x: px, z: pz }), pj = Math.hypot(px - Pl.x, pz - Pl.z) > 6; Pl.x = px; Pl.z = pz;   // 本人が一緒に移った（幕替え・舟で渡す）
  const hold = HOLD && !free && !pj && !rt.veiled && t > 2, st = rt._wgS || (rt._wgS = { hold: 0, hid: 0, late: 0 });
  for (let i = 0, U = A.units; i < U.length; i++) {
    const u = U[i];
    if (!u.alive || u.gone || u.isPlayer || u.isStruct) { if (u._wg) u._wg = null; continue; }
    const L = u._wg;
    if (!L) { if (!Number.isFinite(u.pos.x) || !Number.isFinite(u.pos.z)) continue; u._wg = { x: u.pos.x, y: u.pos.y, z: u.pos.z, ap: u.appearance, w: !!u.warpedOnce, gx: 0, gz: 0, g: false, gT: 0 }; continue; }
    if (L.h) {   // 映っていたので留めている移し
      const H = L.h;
      if (L.ap !== u.appearance || !hold) L.h = null;
      else if (t >= H.at) {
        H.at = t + 0.2;
        const late = t > H.T, far = Math.hypot(u.pos.x - H.x, u.pos.z - H.z) < 2.5;
        if (far) L.h = null;   // 自分の足で着いた
        else if (late && HATA && u.officerGuard && (seenAt(rt, u.pos.x, u.pos.z) || seenAt(rt, H.x, H.z))) L.h = null;   // 供回りの足しは筋書きではない：時が切れても映っていれば移さず、将の所へ歩かせる
        else if (LATE && late && u.group?.order === 'attack') { L.h = null; st.drop = (st.drop || 0) + 1; }
        else if (late && !LATE || !seenAt(rt, u.pos.x, u.pos.z) && !seenAt(rt, H.x, H.z)) {
          L.h = null; if (late) st.late++; else st.hid++;
          const mx = H.x - u.pos.x, mz = H.z - u.pos.z;
          u.pos.x = H.x; u.pos.z = H.z; u.pos.y = H.y; u.mesh?.position.copy(u.pos);
          if (late && !LATE) glideNow(A, u, mx, mz, dt); else { glideForget(u); if (LATE) u.warpedOnce = true; }   // 映らない所の意図した移し＝試しの目（audit.js）は飛びに数えない
          L.x = H.x; L.y = H.y; L.z = H.z; L.g = false; L.w = u.warpedOnce === true; continue;
        } else if (late) {
          st.run = (st.run || 0) + 1; H.T = t + RUN_T;
          L.gx = H.x; L.gz = H.z; L.g = true; L.gs = RUN; L.gT = t + 12;
          if (!u.moveTo || Math.hypot(u.moveTo.x - H.x, u.moveTo.z - H.z) > 3) { u.moveTo = { x: H.x, z: H.z }; u.aiT = Math.max(u.aiT || 0, 1.5); }
        }
      }
    }
    const pp = u.pos, dx = pp.x - L.x, dz = pp.z - L.z;
    if (!L.g && dx * dx + dz * dz <= CAP2) { L.x = pp.x; L.y = pp.y; L.z = pp.z; L.w = u.warpedOnce === true; continue; }   // ふつうの一コマ（ほとんどの兵）はここで終わる
    if (!free && dx * dx + dz * dz > CAP2 && L.ap === u.appearance) {
      const far = Math.hypot(u.pos.x - px, u.pos.z - pz) > FAR && Math.hypot(L.x - px, L.z - pz) > FAR;
      // 12/19：二人遊びの相手の分身（net_coop の netRemote）は相手の画面の本人の位置そのもの。寄せ方は net_coop の glide が持つので止めない（倒れて戻る・段の替わりの大きな移りが届かなかった）
      const skip = far || (u.warpedOnce && !L.w) || (u.group && u.group.netRemote) || u._netWarp || u.perch || u.climb || u.isCourier || u.onLadder || Math.abs(u.pos.y - L.y) > 2.5
        || (dx * dx + dz * dz <= WALL_OK && A.wallBetween && A.wallBetween(L, -1, u.pos));
      if (skip && hold && dx * dx + dz * dz > HOLD_MIN && !(u.group && u.group.netRemote) && !u._netWarp && !u.perch && !u.climb && !u.isCourier && !u.onLadder && (seenAt(rt, L.x, L.z) || seenAt(rt, pp.x, pp.z))) {
        const H = L.h; if (!H) st.hold++;
        L.h = { x: pp.x, y: pp.y, z: pp.z, at: t + 0.2, T: H ? H.T : t + HOLD_T };
        pp.x = L.x; pp.y = L.y; pp.z = L.z; u.mesh?.position.copy(pp); L.g = false; L.w = u.warpedOnce === true; continue;
      }
      if (skip) { if (far || u.offscreen) glideForget(u); else glideNow(A, u, dx, dz, dt); }
      if (!skip) {
        L.gx = u.pos.x; L.gz = u.pos.z; L.g = true; L.gs = SPEED; L.gT = t + 12;
        u.pos.x = L.x; u.pos.z = L.z; u.pos.y = L.y;
        // 歩かせる向きも同じ所へ（足が動く。筋書きが hold の持ち場を書いていれば、そのまま持ち場へ歩く）
        if (!u.moveTo || Math.hypot(u.moveTo.x - L.gx, u.moveTo.z - L.gz) > 3) { u.moveTo = { x: L.gx, z: L.gz }; u.aiT = Math.max(u.aiT || 0, 1.5); }
      }
    }
    if (L.g) {
      const ex = L.gx - u.pos.x, ez = L.gz - u.pos.z, d = Math.hypot(ex, ez);
      if (d < 0.4 || t > L.gT) L.g = false;
      else {
        const s = Math.min(d, (L.gs || SPEED) * dt, CAP * 0.9), nx = u.pos.x + ex / d * s, nz = u.pos.z + ez / d * s;
        if (A.wallBetween && A.wallBetween(u.pos, -1, { x: nx, z: nz })) L.g = false;
        else { u.pos.x = nx; u.pos.z = nz; u.pos.y = groundAt(rt.world, nx, nz, u.pos.y); }
      }
    }
    // 12/30 K1756-58（志賀の近づく試し「地に沈んだ」の残り）：姿勢の更新の後にここで置き直した分は、次のコマまで体の高さが元の足場のまま残った。?k1756ta=0 で前
    if (TAKASA && u.mesh && u.mesh.position.y < u.pos.y - 0.5) { const m = u.mesh; m.position.y = u.pos.y; if (!m.matrixAutoUpdate) { m.updateMatrix(); m.matrixWorldNeedsUpdate = true; } }
    L.x = u.pos.x; L.y = u.pos.y; L.z = u.pos.z; L.ap = u.appearance; L.w = !!u.warpedOnce;
    if (u._netWarp) u._netWarp = false;
  }
}
