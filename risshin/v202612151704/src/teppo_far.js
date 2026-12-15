// ======================================================================
// 12/15 kaito「鉄砲の射撃が少ない」「実際の鉄砲隊から離れている」（全戦共通・出所は docs/teppo_real_1215.md）
//   遠くの軽い描きの備（fujin_light.js の K794・布陣の表の行）も、敵の備が約百m の内に居れば、前の列の鉄砲組が物頭の「放て」で揃えて撃つ。
//   段の列を替えて撃つので、一つの備は九〜十三秒に一度の一斉射（一人の込め直しは二十〜三十秒）。雨では間が延び、強い雨ではほとんど撃てない。
//   見せるのは筒先の火・白煙・一斉射の音（音の遅れとこもりは audio の経路が距離で付ける）。当たり・討死は動かさない（軽い描きの数は変えない）。
//   重さ：半秒に一度だけ見る。火と煙は army_ranged.js の使い回しの粒（flash・smoke）をそのまま使い、新しい形・材質は作らない。
//     一度の見回りで火は二十四まで・煙は粒の六割を越えたら足さない（近くの本物の煙を押し出さない）・カメラから三百二十m の外は撃たない。
//   止める：?teppofar=0
// ======================================================================
import { rowKey } from './fujin_place.js';

const OFF = typeof location !== 'undefined' && /[?&]teppofar=0\b/.test(location.search);
const REACH = 150, SEE = 360, PER_TICK = 24;
const hyp = Math.hypot;
// 史実で鉄砲の多い戦（長篠・設楽原・関ヶ原・雑賀・根来・石山（本願寺）・小牧・天王寺・木津川・長島）：一斉射の列を厚く（十二挺まで）・間を三割縮める
const HEAVY = /shitaragahara|nagashino|sekigahara|saika|negoro|komaki|ishiyama|honganji|tennoji|kizu|nagashima/;

export function teppoFarTick(rt, dt) {
  if (OFF) return;
  const F = rt.flags, S = F && F._fjLight, A = rt.army;
  if (!S || !S.m || !S.m.size || !A || !A.flash || !A.smoke || !rt.world) return;
  const V = F._tpFar || (F._tpFar = { t: 0, next: new Map(), L: [] });
  V.t -= dt; if (V.t > 0) return; V.t = 0.5;
  const now = rt.t || 0;
  const me = rt.player?.u?.pos;
  const cam = rt.camera?.position || me;
  const L = V.L; L.length = 0;
  // 軽い描きは取っておきの行（_fjPend・_fjNext・表の行を写した物）の名札で引く（fujin_light.js と同じ）。同じ名札は一度だけ
  const seen = V.seen || (V.seen = new Set()); seen.clear();
  for (const r of [...(F._fjPend || []), ...(F._fjNext || [])]) {
    const k = rowKey(r); if (seen.has(k)) continue;
    const m = S.m.get(k);
    if (m && m.visible !== false && m._fjAt) { seen.add(k); L.push({ r, k, x: m._fjAt.x, z: m._fjAt.z, near: m.army?.U?.uFakeNear?.value || 0 }); }
  }
  if (!L.length) return;
  const pt = rt.player?.u?.team ?? 0;
  const rain = A.rain || 0, heavy = HEAVY.test(String(rt.def?.id || rt.def?.key || ''));
  let budget = PER_TICK;
  for (const a of L) {
    const nx = V.next.get(a.k);
    if (nx === undefined) { V.next.set(a.k, now + 2 + Math.random() * 10); continue; }
    if (now < nx || budget <= 0) continue;
    if (cam && hyp(a.x - cam.x, a.z - cam.z) > SEE) { V.next.set(a.k, now + 3); continue; }
    // 強い雨では火縄が湿り、ほとんど撃てない（雨覆いの下で持ちこたえた数挺だけ）
    if (rain > 0.6 && Math.random() < 0.8) { V.next.set(a.k, now + 12 + Math.random() * 8); continue; }
    // 前の約百m の内で一番近い敵（軽い描きの行・本物の組）
    let bx = 0, bz = 0, bd = REACH;
    for (const b of L) if (b.r.side !== a.r.side) { const d = hyp(b.x - a.x, b.z - a.z); if (d < bd) { bd = d; bx = b.x; bz = b.z; } }
    for (const g of A.groups) {
      if (g.routed || !g.units || !g.units.length || (g.team === pt ? 0 : 1) === (a.r.side ? 1 : 0)) continue;
      const c = g.anchor || g.units[0].pos; if (!c) continue;
      const d = hyp(c.x - a.x, c.z - a.z); if (d < bd) { bd = d; bx = c.x; bz = c.z; }
    }
    if (bd >= REACH) { V.next.set(a.k, now + 3); continue; }
    // 撃つ：備の前の端に横一列（幅の八割）。段の一つの列なので、幅に応じて五〜九挺
    const dl = Math.max(0.1, bd), fx = (bx - a.x) / dl, fz = (bz - a.z) / dl;
    const w = Math.max(10, a.r.w || 20) * 0.8, n = Math.min(budget, Math.max(5, Math.min(heavy ? 12 : 9, Math.round(w / (heavy ? 3 : 4)))));
    const fr = (a.r.d || 10) / 2 + 1.5;
    const fill = A.smokes ? A.smokes.length / 140 : 0;
    for (let i = 0; i < n; i++) {
      const s = (i / Math.max(1, n - 1) - 0.5) * w + (Math.random() - 0.5) * 1.5;
      const x = a.x + fx * fr + fz * s, z = a.z + fz * fr - fx * s;
      // 軽い兵は本人かカメラの輪の内では描かれない（world_army_shader.js）。
      // 根の visible だけでは分からず、姿のない鉄砲から近景の火・長く残る煙を足していた。
      // 列の端が輪の外ならそこは撃つ。号令・音・次の斉射の時刻はそのまま。
      if (a.near > 0 && (cam && hyp(x - cam.x, z - cam.z) < a.near || me && hyp(x - me.x, z - me.z) < a.near)) continue;
      const y = (rt.world.heightAt ? rt.world.heightAt(x, z) : 0) + 1.4;
      A.flash(x, y, z, 1.4);
      if (i % 2 === 0 && fill < 0.6) A.smoke(x, y, z, fx, fz, 1);
    }
    budget -= n;
    A.play('volley', { x: a.x + fx * fr, y: (rt.world.heightAt ? rt.world.heightAt(a.x, a.z) : 0) + 1.4, z: a.z + fz * fr }, 1);
    if (typeof window !== 'undefined') window.__farShots = (window.__farShots || 0) + n;
    // 次の一斉射：段の次の列が出て放つまで九〜十三秒（雨は込めに手間取り長く）
    V.next.set(a.k, now + (9 + Math.random() * 4) * (heavy ? 0.7 : 1) * (1 + rain));
  }
}
