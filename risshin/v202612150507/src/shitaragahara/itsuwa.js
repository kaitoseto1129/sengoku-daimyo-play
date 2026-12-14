// ======================================================================
// 設楽原の逸話（renraku 12/09 kaito「本の濃さは特別ミッションにしなくていい。その場に居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/nagashino_yano.md（矢野隆『戦百景 長篠の戦い』）・一覧は docs/books/shitaragahara_neta.md。
//   任務にしない。字の説明も出さない。本人がその場に居合わせた時だけ一度起きる。?shitsu=0 で前（起きない）。
//   ① 山県の最期（p.258〜270）：赤備えの山県昌景が倒れた時、本人が 60m 内に居れば、近くの織田・徳川の足軽が
//      泥の中を骸へ駆け寄って囲み、名を呼んで笑い、膝をついて首を取りにかかる。柵の向こうの者は柵を越えず、柵の内から身を乗り出して叫ぶ。
//   ② 家康の胸の内（p.271〜278）：戦の後の余韻で、本人が家康の 40m 内に居れば、家康が柵の外の骸の野へ向き直り
//      「間合いの外から撃ち殺す戦」に勝っても嬉しくないと一言。周りの旗本は黙って膝をつく。
// 入れ方：b_shitaragahara.js の onKill で onKill(rt, v)、update で tick(rt, dt)、余韻の install の後で yoin(rt)。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]shitsu=0(&|$)/.test(location.search);
const NEAR = 60;       // 山県の骸から本人がこの内に居合わせた時
const PICK_R = 42;     // 駆け寄る足軽を探す広さ
const FOE_R = 6;       // 駆け寄る者のこの内に敵が来たら止めて戦へ戻す
const IEYASU_NEAR = 40;

const alive = (u) => u && u.alive && !u.gone;

function release(S) {
  for (const r of S.men || []) {
    const u = r.u;
    if (!u) continue;
    u._crouch = false; u._itsuHold = false; u.moving = 0;
  }
  S.ph = 9;
}

// 足軽が柵を越えずに骸へ行けるか（柵・塀の当たりを本物の兵と同じ式で見る）
function clearPath(rt, a, b) {
  try { return !rt.army.wallBetween(a, -1, b); } catch (e) { return true; }
}

// ① 山県の最期：本体の onKill から（v は倒れた兵）
export function onKill(rt, v, oda) {
  if (OFF || !v || v.name !== '山県昌景' || !rt.player?.u) return;
  const F = rt.flags;
  if (F.shItsuYama) return;
  const P = rt.player.u.pos, b = v.pos;
  if (Math.hypot(P.x - b.x, P.z - b.z) > NEAR) return;
  F.shItsuYama = true;
  // 近くの織田・徳川の名の無い足軽（馬上・本人・逃げる者・鉄砲を撃っている者は除く）から近い順に四人まで
  const cand = [];
  rt.army.forNear(b.x, b.z, PICK_R, (u) => {
    if (!alive(u) || u.team !== oda || u.isPlayer || u.mounted || u.name || u.fleeing || u.type === 'busho' || u.noTarget || u.invuln) return;
    if (u.type === 'gun' && u.atk) return;
    cand.push({ u, d: Math.hypot(u.pos.x - b.x, u.pos.z - b.z) });
  });
  cand.sort((p, q) => p.d - q.d);
  const men = [];
  for (const c of cand) {
    if (men.length >= 4) break;
    const u = c.u;
    const over = !clearPath(rt, u.pos, b);
    // 柵の内の者は柵の前で止まって身を乗り出す（骸までの道の途中、柵の手前 1.2m）
    let to;
    if (!over) {
      const k = men.length, a = Math.atan2(u.pos.x - b.x, u.pos.z - b.z) + (k - 1.5) * 0.5;
      to = { x: b.x + Math.sin(a) * 1.25, z: b.z + Math.cos(a) * 1.25 };
    } else {
      // 柵の手前を探す：骸へ向かう線を本人の側から 0.6m 刻みで進め、柵に当たる手前で止める
      const dx = b.x - u.pos.x, dz = b.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
      let s = 0;
      while (s + 0.6 < d && clearPath(rt, u.pos, { x: u.pos.x + dx / d * (s + 0.6), z: u.pos.z + dz / d * (s + 0.6) })) s += 0.6;
      s = Math.max(0, s - 1.2);
      if (s < 1.5 && c.d > 12) continue;   // 柵の際に居ない遠い者は動かさない
      to = { x: u.pos.x + dx / d * s, z: u.pos.z + dz / d * s };
    }
    men.push({ u, from: { x: u.pos.x, z: u.pos.z }, to, over, walk: Math.min(4.5, Math.max(0.8, Math.hypot(to.x - u.pos.x, to.z - u.pos.z) / 4.2)) });
  }
  if (!men.length) return;
  F.shItsuYamaS = { ph: 1, t: 0, men, b: { x: b.x, z: b.z } };
  for (const r of men) { r.u.target = null; r.u.atk = null; r.u.moveTo = null; r.u._itsuHold = true; }
}

function tickYama(rt, dt) {
  const S = rt.flags.shItsuYamaS;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const b = S.b;
  let live = 0;
  for (const r of S.men) {
    const u = r.u;
    if (!alive(u) || u.fleeing) { r.u = null; continue; }
    // 敵が寄ってきたら、その者は演出をやめて戦へ戻る
    let foe = false;
    rt.army.forNear(u.pos.x, u.pos.z, FOE_R, (o) => { if (!foe && o.alive && o.team !== u.team && !o.civ && !o.fleeing) foe = true; });
    if (foe) { u._crouch = false; u._itsuHold = false; r.u = null; continue; }
    live++;
    u.target = null; u.atk = null; u.moveTo = null; u.swing = null;
    const k = Math.min(1, S.t / r.walk);
    u.pos.x = r.from.x + (r.to.x - r.from.x) * k;
    u.pos.z = r.from.z + (r.to.z - r.from.z) * k;
    u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
    u.heading = Math.atan2(b.x - u.pos.x, b.z - u.pos.z);
    u.moving = k < 1 ? 1 : 0;
    // 骸に着いた者は膝をつく（首を取りにかかる）。柵の内の者は立ったまま身を乗り出す
    if (k >= 1 && !r.over && S.t > r.walk + 0.8) u._crouch = true;
  }
  if (!live) { release(S); return; }
  if (S.ph === 1 && S.t >= 1.2) {
    S.ph = 2;
    rt.say('足軽', '赤備えの山県じゃ！　山県が落ちたぞ！', 2.6);
  } else if (S.ph === 2 && S.t >= 4.2) {
    S.ph = 3;
    rt.say('足軽', 'はははっ、首じゃ、首を取れ！', 2.4);
  } else if (S.ph === 3 && S.t >= 10) {
    release(S);
  }
}

export function tick(rt, dt) {
  if (OFF) return;
  tickYama(rt, dt);
}

// ② 家康の胸の内：余韻（shitaragahara/yoin.js）の install の後で一度だけ呼ぶ。本体の update は終わりの後は回らないので、ここで刻みも片付ける
export function yoin(rt, flip) {
  if (OFF || flip) return;
  const F = rt.flags;
  if (F.shItsuYamaS && F.shItsuYamaS.ph !== 9) release(F.shItsuYamaS);
  if (F.shItsuIe) return;
  F.shItsuIe = true;
  const active = () => !rt.ended && !rt.aftermath;
  rt.after(2.2, () => {
    if (!active() || !rt.player?.u) return;
    const ie = rt.army.units.find((u) => u.name === '徳川家康' && alive(u));
    if (!ie) return;
    const P = rt.player.u.pos;
    if (Math.hypot(P.x - ie.pos.x, P.z - ie.pos.z) > IEYASU_NEAR) return;
    // 柵の外（東）の骸の野へ向き直る
    ie.heading = Math.PI / 2; ie.target = null; ie.atk = null;
    const near = [];
    for (const u of ie.group?.units || []) if (u !== ie && alive(u) && !u.mounted && Math.hypot(u.pos.x - ie.pos.x, u.pos.z - ie.pos.z) < 12) { u._crouch = true; near.push(u); }
    F.shYoinVoice = true;
    try { rt.say('徳川家康', '……間合いの外から撃ち殺す戦か。勝っても、嬉しゅうはないのう', 3.6); } finally { F.shYoinVoice = false; }
    rt.after(7, () => { for (const u of near) u._crouch = false; });
  });
}
