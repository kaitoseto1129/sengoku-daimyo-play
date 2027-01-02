// ついていく相手（kaito 11/2 夜 U・全戦）：戦は誰かについていく物。
//   足軽・組頭 → 組頭・足軽大将（近い味方の組の頭）／徒士・侍 → 侍大将（名のある味方の将）／侍大将から上 → 殿（味方の総大将）。
//   今ついていく相手の頭上に青い印（味方の目印。具足は塗らない）をいつも出し、画面の外なら端に青い矢印。
//   離れすぎたら「前に出すぎ」「遅れている」を短く知らせる（同じ知らせは 20 秒に一度まで）。
//   戦の定義の口：def.missionAlly(rt) があれば足軽の間はそれを先に使う。def.noLeaderFollow で切れる（関数なら rt を渡し、真の間だけ切る）。
import { VIEW, safeInsets } from './viewport.js';
import { gearStep } from './player.js';
import { cameraWallBlocked } from './battle_sight.js';

const ok = (u, me) => u && u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.fleeing && !u.isStruct && !u.civ &&
  u !== me && u.team === me.team && !u.isPlayer && !u.isSub && !u.isTomo;
const named = (u) => !!(u.name || u.isOfficer || u.isTaisho || u.type === 'busho');

// 身分の段（0：雑兵・足軽、1：足軽大将、2：侍大将から上）
export function followTier(rt) {
  const g = gearStep(rt.G || {}).g;
  return g >= 3 ? 2 : g >= 2 ? 1 : 0;
}

function pick(rt, me, tier) {
  const A = rt.army.units;
  let best = null, bs = Infinity;
  const near = (u, limit, bias = 0) => {
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) + bias;
    if (d < limit && d < bs) { bs = d; best = u; }
  };
  if (tier === 2) {
    // 殿：味方の総大将。いなければ一番格の高い味方の将
    for (const u of A) if (ok(u, me) && u.isTaisho) near(u, 1e4);
    if (best) return best;
    for (const u of A) if (ok(u, me) && u.type === 'busho') near(u, 1e4);
    return best;
  }
  if (tier === 1) {
    // 侍大将：総大将ではない名のある味方の将（いなければ総大将）
    for (const u of A) if (ok(u, me) && named(u) && !u.isTaisho && (u.type === 'busho' || u.isOfficer || u.mounted)) near(u, 220);
    if (best) return best;
    for (const u of A) if (ok(u, me) && u.isTaisho) near(u, 1e4);
    return best;
  }
  // 足軽：戦が決めた頭（組頭の旗持ちなど）を先に。無ければ近い味方の組の頭（組頭・足軽大将）
  const own = rt.def.missionAlly?.(rt);
  if (ok(own, me)) return own;
  for (const g of rt.army.groups || []) {
    const L = g.leader;
    if (g.team !== me.team || g.isPlayerSquad || g.isTomo || !ok(L, me)) continue;
    // 総大将の旗本は足軽の頭にしない（殿のそばへ足軽を寄せない）。名のある頭は少し先に選ぶ
    near(L, 120, L.isTaisho ? 60 : named(L) ? -6 : 0);
  }
  if (best) return best;
  for (const u of A) if (ok(u, me) && named(u)) near(u, 160);
  return best;
}

// 敵の真ん中の向き（前と後ろを決める）。一秒に一度だけ数える
function foeCenter(rt, me, out) {
  let sx = 0, sz = 0, n = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.team === me.team || u.isStruct || u.civ || u.gone) continue;
    if (Math.abs(u.pos.x - me.pos.x) + Math.abs(u.pos.z - me.pos.z) > 400) continue;
    sx += u.pos.x; sz += u.pos.z; n++;
  }
  if (!n) return false;
  out.x = sx / n; out.z = sz / n;
  return true;
}

export function leaderFollowTick(rt, dt) {
  const F = rt.leaderFollow || (rt.leaderFollow = { scan: 0, far: 0, sayAt: -99, foe: { x: 0, z: 0 }, hasFoe: false, unit: null });
  const me = rt.player?.u, def = rt.def;
  // noLeaderFollow は関数でもよい（その時だけ青を消す。黄色の行き先と青を同時に出さない・AL）
  const off = typeof def.noLeaderFollow === 'function' ? def.noLeaderFollow(rt) : def.noLeaderFollow;
  if (!me || def.town || def.dojo || off || rt.G?.lord) { F.unit = null; draw(rt, F, null); return; }
  F.scan -= dt;
  if (F.scan <= 0) {
    F.scan = 1;
    const tier = followTier(rt);
    const cur = F.unit;
    // 今の相手は倒れるか遠く離れるまで保つ（足軽は戦の決めた頭が替われば替える）
    const own = tier === 0 ? def.missionAlly?.(rt) : null;
    if (!ok(cur, me) || F.tier !== tier || ok(own, me) && own !== cur ||
        Math.hypot(cur.pos.x - me.pos.x, cur.pos.z - me.pos.z) > (tier === 0 ? 150 : 260)) { F.unit = pick(rt, me, tier); F.base = null; }
    F.tier = tier;
    F.hasFoe = foeCenter(rt, me, F.foe);
    // 離れすぎ：足軽 28m・侍 40m・侍大将 60m。三秒続いたら知らせる
    const L = F.unit;
    const d = L ? Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) : 0;
    // 戦が初めから離して置いた時（侍大将と本陣の殿など）は、その間合いを基にする
    if (L && F.base == null) F.base = d;
    const limit = Math.max([28, 40, 60][tier], (F.base || 0) * 1.3 + 12);
    const busy = rt.over || rt.choice || !me.alive || rt.phase === 'wait' || rt.prelude && rt.prelude !== 'done' || rt.hud.introWaiting || rt.player.mounted && tier === 0;
    F.far = L && d > limit && !busy ? F.far + 1 : 0;
    // 叱るのは組の頭（組頭・物頭）だけ。名のある侍（よその家の家来など）に足軽を叱らせない（11/6 川田の大塚権太夫）
    if (F.far >= 3 && rt.t - F.sayAt >= (F.saidOnce ? 60 : 20) && F.hasFoe && !(L.name && !/組頭|物頭|足軽大将|お頭|源八/.test(L.name))) {
      F.saidOnce = true;   // 同じ叱りを二十秒ごとに続けない（11/5 佐和山）
      const fx = F.foe.x - L.pos.x, fz = F.foe.z - L.pos.z, fl = Math.hypot(fx, fz) || 1;
      const ahead = ((me.pos.x - L.pos.x) * fx + (me.pos.z - L.pos.z) * fz) / fl;
      F.sayAt = rt.t;
      // 字の札でなく、組頭の声で呼び戻す（kaito 五の1：説明の字は出さない。11/5 三方ヶ原から全戦へ）
      rt.say('組頭', ahead > limit * 0.5 ? '前に出すぎじゃ！　組へ戻れ！' : '遅れるな！　組に続け！', 2.5);
    }
  }
  draw(rt, F, me.alive && !rt.over ? F.unit : null);
}

// 頭上の青い印（見えている時）と、画面の端の青い矢印（外にいる時）。SVG は一つを使い回す
function draw(rt, F, L) {
  const hud = rt.hud;
  let el = F.el;
  // 行き先の▼（#goal-sign）が出ている間は青い旗を重ねない（印はいつも一つ・五2。11/6 三方ヶ原・岩村の写真で▼と青い旗が並んだ）
  const gs = F.gsEl?.isConnected ? F.gsEl : (F.gsEl = document.getElementById('goal-sign'));
  const hide = !!hud.actionGuideUnit || !L || gs && !gs.hidden || rt.choice || hud.introWaiting || hud.bigmap || rt.player.camShot || rt.game?.photo ||
    hud.root.classList.contains('photo') || hud.root.classList.contains('ending');
  if (hide) { F.badgeRect = null; if (el) el.style.display = 'none'; return; }
  if (!el || !el.isConnected) {
    el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('aria-hidden', 'true'); el.id = 'leader-guide';   // 画面全体の透明な入れ物（札の重なりの確かめ audit.js から外す）
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
    el.innerHTML = '<path fill="var(--iro-ai,#3b7dff)" stroke="var(--iro-ai-6,#0b1a33)" stroke-width="3" stroke-linejoin="round"/><path fill="var(--iro-ai,#3b7dff)" stroke="var(--iro-ai-6,#0b1a33)" stroke-width="3" stroke-linejoin="round"/>';
    hud.root.appendChild(el); F.el = el;
  }
  const W = VIEW.w, H = VIEW.h, sa = safeInsets();
  const cam = rt.camera;
  const seen = L.mesh?.visible !== false && !L.camHidden &&
    !cameraWallBlocked(rt, cam.position, L.pos, cam.position.y, L.pos.y + 1.8);
  const frame = seen && hud.measurePersonFrame(L, rt, true);
  let badge = '', arrow = '', tf = ''; F.badgeRect = null;
  const inside = frame && frame.cx > sa.left + 16 && frame.cx < W - sa.right - 16 && frame.top > sa.top + 30 && frame.top < H - sa.bottom - 20;
  // 11/18 クラウド持ち主 杭瀬川（3秒の写真 874×402）：遠くの組頭の青い旗が右上の札（両軍の人数）の数字の上に重なって「味方 ▶.000人」と読めなかった。
  //   右上の札（任務・地図）と人数の棒に掛かる時は旗を出さない。札の四角は半秒ごとに測り直す（毎コマ測らない）
  if (inside && (F.hudRectT == null || Math.abs(rt.t - F.hudRectT) > 0.5)) {
    F.hudRectT = rt.t; F.hudRects = [];
    // 11/19 クラウド持ち主 杭瀬川（150秒 874×402）：任務の札が #h-prog（.tr は高さ0）にある配置で、旗が「頼母」の字に重なった。#h-prog と隅の地図も測る
    for (const q of ['.tr', '#armybar', '#h-prog', '#fieldmap']) { const e = hud.root.querySelector(q); if (e && !e.hidden) { const r = e.getBoundingClientRect(); if (r.width > 0) F.hudRects.push(r); } }
  }
  const bx = frame && frame.cx, by = frame && Math.max(sa.top + 30, frame.top - 10);
  const overHud = inside && F.hudRects?.some((r) => bx + 11 > r.left - 4 && bx - 11 < r.right + 4 && by - 16 > r.top - 4 && by - 38 < r.bottom + 4);
  if (inside && !overHud) {
    // 味方は青い旗、敵は赤い三角。色が見分けにくくても形で分かる。
    const x = bx, y = by;
    badge = `M${(x - 11).toFixed(1)} ${(y - 18).toFixed(1)}v-2h4v-16h18l-5 6 5 6h-18v6Z`;
    // 名札（field_signs.js）がこの旗に重ならないように、▼の四角を控える
    const br = F.badgeBox || (F.badgeBox = { left: 0, right: 0, top: 0, bottom: 0 });
    br.left = x - 11; br.right = x + 11; br.top = y - 18; br.bottom = y - 2; F.badgeRect = br;
  }
  // 画面の外では青い端の矢印は出さない（矢印は常に一つ・行き先の印だけ。kaito 11/3 AV15）
  el.children[0].setAttribute('d', badge);
  el.children[1].setAttribute('d', arrow);
  if (tf) el.children[1].setAttribute('transform', tf); else el.children[1].removeAttribute('transform');
  el.style.display = '';
}

export function leaderFollowDispose(rt) {
  const F = rt.leaderFollow;
  if (F?.el) F.el.remove();
  rt.leaderFollow = null;
}
