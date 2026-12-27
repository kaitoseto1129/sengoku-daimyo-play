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

// 12/25 F88（?f88veil=1・既定は前のまま・d14 高遠の重さの名指し「暗転の見張り」）：一回の見張りで body と画面いっぱいの層（#view・#hud ほか）の子 47 ほどに
//   getComputedStyle を呼び（一つごとに字の形の表を作る）、大きさは後で見ていた。下の五つの条件は全部が揃った時だけ覆いとみなす「かつ」なので、順を替えても答えは同じ。
//   ?f88veil では先に大きさと場所（getBoundingClientRect）で画面の八割五分に届かない子を外し、届いた子（6 ほど）だけ字の形を読む（隠れ・display:none の子は大きさ 0 で外れる）
const F88VEIL = typeof location !== 'undefined' && /[?&]f88veil=1(&|$)/.test(location.search);
// 画面の八割五分以上を、ほぼ不透明（七割五分以上）な面が覆っているか
function coverIn(el, W, H, depth, parentOp) {
  if (F88VEIL) return coverInF88(el, W, H, depth, parentOp);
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
function coverInF88(el, W, H, depth, parentOp) {
  for (const c of el.children) {
    const tag = c.tagName;
    if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'svg') continue;
    if (c.hidden) continue;
    const r = c.getBoundingClientRect();
    if (!(r.width * r.height >= W * H * 0.85 && r.left <= W * 0.08 && r.top <= H * 0.08)) continue;
    const cs = getComputedStyle(c);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const op = parentOp * (parseFloat(cs.opacity) || 0);
    if (op < 0.75) continue;
    if (op * alphaOf(cs.backgroundColor) >= 0.75) return true;
    if (depth < 2 && coverInF88(c, W, H, depth + 1, op)) return true;
  }
  return false;
}

// 12/12 F44（?f44hud=1・既定は前のまま。k06 400秒の長いコマの HUD 4.8ms の一つ＝ここの見張りが DOM を変えた直後に読み、字の形の計算を一度に走らせた）：
//   画面を覆う物が出るのは「body の直下の子が増える・減る」「その子や #view の class・style・hidden が変わる」時だけ。それを MutationObserver で見張り、
//   変わった後の二秒（暗転の CSS の移り変わりを追う間）だけ今までどおり 200ms ごとに読み、それ以外は前の答えを使う（二秒に一度は念のため読む）
const F44HUD = typeof location !== 'undefined' && /[?&]f44hud=1(&|$)/.test(location.search);
const HOLD = 2000;
let mo = null, moRoots = null, dirtyAt = -1e9;
function watch() {
  if (mo || typeof MutationObserver === 'undefined' || !document.body) return;
  mo = new MutationObserver(() => { dirtyAt = performance.now(); rewatch(); });
  moRoots = new WeakSet(); rewatch();   // 12/19 F44（F22 の五戦続けで ?f44hud が三戦目を 694MB に）：見張った body の子を Set で覚えると、戦の後に外された子（戦の札・覆い）と、その子の聞き手が掴む前の戦が残った。WeakSet にして外された子は放す
}
function rewatch() {
  // body の直下の子を一つずつ（下の段までは見ない＝HUD の印が毎コマ style を書いても起きない）
  mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  for (const c of document.body.children) if (!moRoots.has(c)) { moRoots.add(c); mo.observe(c, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
}
export const VEIL_STAT = { scans: 0, kept: 0, ms: 0, n: 0, max: 0, maxAt: 0 };   // 確かめ用：読んだ回数・覚えを使った回数・読んだ時間の計
// 確かめ用：覚えを使わずに今の画面を読んだ答え（?f44hud の入切の照らし）
export function __veilOracle() { const W = innerWidth || 1, H = innerHeight || 1; const view = document.getElementById('view'); try { return !!(view && (view.hidden || getComputedStyle(view).visibility === 'hidden' || parseFloat(getComputedStyle(view).opacity) < 0.25)) || coverIn(document.body, W, H, 0, 1); } catch (e) { return false; } }
export function screenVeiled(rt) {
  if (OFF || !rt || rt.over || rt.ended) return false;
  if (rt.scene && rt.scene.visible === false) return true;
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return false;
  const now = performance.now();
  if (rt._veilAt != null && now - rt._veilAt < EVERY) return rt._veil;
  if (F44HUD) { watch(); if (rt._veilAt != null && rt._veilScanAt != null && now - dirtyAt > HOLD && now - rt._veilScanAt < HOLD && dirtyAt < rt._veilScanAt) { rt._veilAt = now; VEIL_STAT.kept++; return rt._veil; } rt._veilScanAt = now; VEIL_STAT.scans++; }
  rt._veilAt = now;
  const W = innerWidth || 1, H = innerHeight || 1;
  let v = false; const ts = performance.now();
  try {
    const view = document.getElementById('view');
    if (view && (view.hidden || getComputedStyle(view).visibility === 'hidden' || parseFloat(getComputedStyle(view).opacity) < 0.25)) v = true;
    else v = coverIn(document.body, W, H, 0, 1);
  } catch (e) { v = false; }
  rt._veil = v; { const d = performance.now() - ts; VEIL_STAT.ms += d; VEIL_STAT.n++; if (d > VEIL_STAT.max) { VEIL_STAT.max = d; VEIL_STAT.maxAt = rt.t || 0; } }
  return v;
}

// 一コマの始めと終わり。見えない間に減った本人の命を戻す（討たれた事にもしない）
export function veilBegin(rt) {
  const v = screenVeiled(rt);
  rt.veiled = v;
  const u = rt.player?.u;
  rt._veilHp = v && u?.alive ? u.hp : null;
  if (F44CPHP) rt._veilResume = rt.resumedFrom;
  return v;
}
// 12/19 F44（K564 落ちない・?f44cphp=1 で入・既定は前のまま）：落ちた・描く力を失った後に段の記録から続けると、記録の体力（applyCheckpoint・少なくとも四割）を入れたその同じコマの終わりに、
//   下の「見えない間に減った命を戻す」が記録で下げた分を被弾と見て、読み直す前の満タンへ戻していた（松川 e09：記録 0.7 → 続けた直後 1.0）。そのコマに記録から続けた（resumedFrom が替わった）時は戻さない
const F44CPHP = typeof location !== 'undefined' && /[?&]f44cphp=1(&|$)/.test(location.search);

export function veilEnd(rt) {
  const u = rt.player?.u, hp0 = rt._veilHp;
  rt._veilHp = null;
  if (hp0 == null || !u) return;
  if (F44CPHP && rt.resumedFrom !== rt._veilResume) return;
  if (u.alive && u.hp < hp0) u.hp = hp0;
}
