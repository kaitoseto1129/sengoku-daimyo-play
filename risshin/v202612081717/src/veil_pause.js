// 12/04 kaito 宇佐山⑬（全戦共通・1.11）「画面が見えなくなる（暗転・幕）のに裏で戦が進んで、その間に死ぬ」
//   → 画面が見えない間は戦を止める。暗転・幕・会話の黒い場面を一つの見張りで見つける。
//   見えない間：敵味方の兵（army）・AI は動かさず、本人は操作を受けず、傷も受けない（受けた分は戻す）。
//   筋書きの時計（rt.after）は進める＝暗転を明ける時計が rt.after にある戦（oda15_kit.js k15Fade・k15Dark ほか）が止まらない。
//   ?veil=0 で前（見張り無し）。
const OFF = typeof location !== 'undefined' && /[?&]veil=0\b/.test(location.search);
const EVERY = 200;   // ms：DOM を見るのは一秒に五回まで

function alphaOf(c) {
  if (!c || c === 'transparent') return 0;
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return 1;
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  if (p.length < 4) return 1;
  const a = p[3].endsWith('%') ? parseFloat(p[3]) / 100 : parseFloat(p[3]);
  return Number.isFinite(a) ? a : 1;
}

// 画面の八割五分以上を、ほぼ不透明（七割五分以上）な面が覆っているか
function coverIn(el, W, H, depth, parentOp) {
  for (const c of el.children) {
    const tag = c.tagName;
    if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'svg') continue;
    if (c.hidden) continue;
    const cs = getComputedStyle(c);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const op = parentOp * (parseFloat(cs.opacity) || 0);
    if (op < 0.75) continue;
    const r = c.getBoundingClientRect();
    if (r.width * r.height >= W * H * 0.85 && r.left <= W * 0.08 && r.top <= H * 0.08) {
      if (op * alphaOf(cs.backgroundColor) >= 0.75) return true;
      if (depth < 2 && coverIn(c, W, H, depth + 1, op)) return true;
    }
  }
  return false;
}

export function screenVeiled(rt) {
  if (OFF || !rt || rt.over || rt.ended) return false;
  if (rt.scene && rt.scene.visible === false) return true;
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return false;
  const now = performance.now();
  if (rt._veilAt != null && now - rt._veilAt < EVERY) return rt._veil;
  rt._veilAt = now;
  const W = innerWidth || 1, H = innerHeight || 1;
  let v = false;
  try {
    const view = document.getElementById('view');
    if (view && (view.hidden || getComputedStyle(view).visibility === 'hidden' || parseFloat(getComputedStyle(view).opacity) < 0.25)) v = true;
    else v = coverIn(document.body, W, H, 0, 1);
  } catch (e) { v = false; }
  rt._veil = v;
  return v;
}

// 一コマの始めと終わり。見えない間に減った本人の命を戻す（討たれた事にもしない）
export function veilBegin(rt) {
  const v = screenVeiled(rt);
  rt.veiled = v;
  const u = rt.player?.u;
  rt._veilHp = v && u?.alive ? u.hp : null;
  return v;
}

export function veilEnd(rt) {
  const u = rt.player?.u, hp0 = rt._veilHp;
  rt._veilHp = null;
  if (hp0 == null || !u) return;
  if (u.alive && u.hp < hp0) u.hp = hp0;
}
