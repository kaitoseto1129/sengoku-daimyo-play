// ======================================================================
// 山崎の逸話（renraku 12/09 kaito「本の濃さは特別ミッションにしなくていい。その場に居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/yamazaki_yano.md（矢野隆『戦百景 山崎の戦い』）・一覧は docs/books/yamazaki_neta.md。
//   任務にしない。字の説明も出さない。本人がその場に居合わせた時だけ一度起きる。?ymitsu=0 で前（起きない）。
//   ① 右近の祈り（p.148〜176 高山右近の章）：段②（右近の右で斎藤勢を押し返す）で、斎藤の手が寄せて来た時に本人が右近の 30m 内に居れば、
//      右近が馬を止めて敵の方へ向き、胸の十字に手を当てて祈る間、そばの高山の足軽が膝をつく。祈りの後「皆で死ぬぞ」と叫び、足軽が立って前へ戻る。
//   ② 利三と二人の子（p.179〜211 斎藤利三の章）：段③（斎藤利三の隊を崩す）で本人が利三の 35m 内に居れば、
//      利三が笑いながら討った数を数えるのをやめ、近くの斎藤の兵二人（利康・利宗）が利三の左右の脇へ寄って付き従う。
// 入れ方：b_t01_yamazaki.js の update で tick(rt, dt, { stage, taka, saiGs })。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]ymitsu=0(&|$)/.test(location.search);
const UKON_NEAR = 30;   // 右近から本人がこの内
const UKON_FOE = 45;    // 斎藤の手がこの内まで寄せて来た時
const OLD1219 = typeof location !== 'undefined' && /[?&]ymitsu1219=0(&|$)/.test(location.search);
const TOSHI_NEAR = 35;  // 利三から本人がこの内
const SIDE = 1.9;       // 子が付く脇の広さ（m）
const alive = (u) => u && u.alive && !u.gone && !u.fled;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function wallFree(rt, a, b) {
  try { return !rt.army.wallBetween(a, -1, b); } catch (e) { return true; }
}
function foeWithin(rt, u, r) {
  let f = false;
  rt.army.forNear(u.pos.x, u.pos.z, r, (o) => { if (!f && o.alive && !o.gone && o.team !== u.team && !o.civ && !o.fleeing) f = true; });
  return f;
}
const plainFoot = (u, team) => alive(u) && u.team === team && !u.isPlayer && !u.name && !u.mounted && !u.fleeing
  && !u.woundOut && u.type !== 'busho' && !u.noTarget && !u.invuln;

// ---------------- ① 右近の祈り ----------------
function startUkon(rt, F, taka) {
  const uk = rt.army.units.find((u) => u.name === '高山右近' && alive(u));
  if (!uk || !rt.player?.u) return;
  if (d2(rt.player.u.pos, uk.pos) > UKON_NEAR) return;
  // 斎藤の手が寄せて来ている（ただし右近のすぐ前で斬り合う最中は止めない）
  let foe = null;
  rt.army.forNear(uk.pos.x, uk.pos.z, UKON_FOE, (o) => { if (!foe && o.alive && !o.gone && o.team !== uk.team && !o.civ && !o.fleeing) foe = o; });
  if (!foe || foeWithin(rt, uk, 6)) return;
  const men = [];
  const pool = (taka?.units || []).filter((u) => plainFoot(u, uk.team) && d2(u.pos, uk.pos) < 12 && !foeWithin(rt, u, 5));
  pool.sort((a, b) => d2(a.pos, uk.pos) - d2(b.pos, uk.pos));
  for (const u of pool) { if (men.length >= 5) break; men.push(u); }
  F.ymItsuUkon = { t: 0, ph: 1, uk, at: { x: uk.pos.x, z: uk.pos.z }, face: Math.atan2(foe.pos.x - uk.pos.x, foe.pos.z - uk.pos.z), men };
}
function tickUkon(rt, dt, F) {
  const S = F.ymItsuUkon;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const uk = S.uk;
  const end = () => { for (const u of S.men) if (u) u._crouch = false; S.ph = 9; };
  if (!alive(uk) || foeWithin(rt, uk, 4)) { end(); return; }
  if (S.ph <= 2) {
    // 祈る間、右近は馬を止めて敵の方を向く
    uk.pos.x = S.at.x; uk.pos.z = S.at.z; uk.moveTo = null; uk.target = null; uk.atk = null; uk.moving = 0;
    uk.heading = S.face;
    for (let i = 0; i < S.men.length; i++) {
      const u = S.men[i];
      if (!alive(u) || u.fleeing || foeWithin(rt, u, 4)) { if (u) u._crouch = false; S.men[i] = null; continue; }
      u.moveTo = null; u.target = null; u.atk = null; u.moving = 0; u._crouch = true;
      u.heading = Math.atan2(uk.pos.x - u.pos.x, uk.pos.z - u.pos.z) * 0.3 + S.face * 0.7;
    }
  }
  if (S.ph === 1 && S.t >= 0.6) {
    S.ph = 2;
    rt.say('高山右近', '……デウスよ。この身も、この者どもも、御手に委ねまする', 3.2);
  } else if (S.ph === 2 && S.t >= 4.2) {
    S.ph = 3;
    for (const u of S.men) if (u) { u._crouch = false; u.aiT = 0; }
    rt.say('高山右近', '立て！　皆で死ぬぞ！　前へ！', 2.6);
    S.ph = 9;
  }
}

// ---------------- ② 利三と二人の子 ----------------
function startToshi(rt, F, saiGs) {
  const ts = rt.army.units.find((u) => u.name === '斎藤利三' && alive(u));
  if (!ts || !rt.player?.u || ts.fleeing) return;
  if (d2(rt.player.u.pos, ts.pos) > TOSHI_NEAR) return;
  const pool = [];
  for (const g of saiGs || []) for (const u of g?.units || []) if (plainFoot(u, ts.team) && d2(u.pos, ts.pos) < 20) pool.push(u);
  pool.sort((a, b) => d2(a.pos, ts.pos) - d2(b.pos, ts.pos));
  const sons = pool.slice(0, 2);
  F.ymItsuToshi = { t: 0, ph: 1, ts, sons };
}
function tickToshi(rt, dt, F) {
  const S = F.ymItsuToshi;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const ts = S.ts;
  // 12/19 クラウド 山崎の持ち主（台帳 13:25 の [未]『すぐそばの敵が6秒なにもしない』斎藤利三）：段3 が終わって斎藤勢を崩した後も十六秒まで子を脇へ引き、
  //   狙いを毎コマ外していた。段3 を出たら（崩した後）すぐ止める。?ymitsu1219=0 で前
  if (!alive(ts) || ts.fleeing || S.t > 16 || (!OLD1219 && F.stage !== 3)) { S.ph = 9; return; }
  // 子は父の左右の脇へ寄って付き従う。すぐそばに敵が来た時はその子は斬り合いへ任せる
  const h = ts.heading || 0, rx = Math.cos(h), rz = -Math.sin(h);
  for (let i = 0; i < S.sons.length; i++) {
    const u = S.sons[i];
    if (!alive(u) || u.fleeing) { S.sons[i] = null; continue; }
    // 本人が子の四m 内に居れば斬り合いへ任せる（二・二m では三・五m の所で本人を前に狙いを外したまま六秒立っていた）
    if (foeWithin(rt, u, OLD1219 ? 2.2 : 4)) continue;
    const s = i === 0 ? SIDE : -SIDE;
    const to = { x: ts.pos.x + rx * s - Math.sin(h) * 0.4, z: ts.pos.z + rz * s - Math.cos(h) * 0.4 };
    const dx = to.x - u.pos.x, dz = to.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d > 25) { S.sons[i] = null; continue; }
    const step = Math.min(d, 4.2 * dt);
    const nx = u.pos.x + (d ? dx / d * step : 0), nz = u.pos.z + (d ? dz / d * step : 0);
    if (!wallFree(rt, u.pos, { x: nx, z: nz })) continue;
    u.target = null; u.atk = null; u.moveTo = null;
    u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz);
    u.moving = d > 0.3 ? 1 : 0;
    u.heading = d > 0.6 ? Math.atan2(dx, dz) : h;
  }
  if (S.ph === 1 && S.t >= 0.8) {
    S.ph = 2;
    rt.say('斎藤利三', 'はっはっは！　これで幾人目じゃ……ええい、もう数えぬわ！', 3);
  } else if (S.ph === 2 && S.t >= 4.4 && S.sons.some(Boolean)) {
    S.ph = 3;
    rt.say('斎藤利康', '父上の脇は、我ら兄弟が固めまする！', 2.6);
  }
}

export function tick(rt, dt, ctx) {
  if (OFF || !rt.player?.u || rt.ended || rt.aftermath) return;
  const F = rt.flags;
  if (ctx.stage === 2 && !F.ymItsuUkon && (F._ymItsuUkT || 0) <= rt.t) { F._ymItsuUkT = rt.t + 0.5; startUkon(rt, F, ctx.taka); }
  if (ctx.stage === 3 && !F.ymItsuToshi && (F._ymItsuTsT || 0) <= rt.t) { F._ymItsuTsT = rt.t + 0.5; startToshi(rt, F, ctx.saiGs); }
  tickUkon(rt, dt, F);
  tickToshi(rt, dt, F);
}
