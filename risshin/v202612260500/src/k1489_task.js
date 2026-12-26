// K1489（kaito 12/25「自分が関与してクリアしてないのに、急にクリアしたみたいになるから達成感がない」）
// K1491（kaito 12/25「戦いに行こうとしたところで急に負けが決まったから、今の進捗を常に画面上に」）
//   段（b_depth.js）の進みを本人の働きだけで決める共通の部品。
//   ・激突の段：本人が討った（刃を入れた敵が味方に討たれた時も含む）数が決めに届いた時だけ済む。味方だけで討ち切らないよう、残りの数人は本人に残す。
//     場に立っていただけ・味方が討ち切った後に着いただけ・四十秒の上限が来ただけ、では済まない
//   ・守る段：本人が持ち場の輪に居た秒だけ進む　・移る段：着いた時だけ済む
//   ・段の上限の秒は達成にしない。寄せが本人へ向かう合図にし、その後も務めが足りなければ負け（負けの刻は下の lose 一つ。右上の帯も同じ数を見せる）
//   ?try=1 の裏。?k1489=0 で前のまま・?k1491=0 で帯を出さない
import { sfx } from './audio.js';
import { reduceMotion } from './settings.js';
import { K1501, OWARI_MIN, WARN_SEC } from './k1501_make.js';

export const K1489 = globalThis.__k71off?.('k1489') === false;
export const K1491 = K1489 && globalThis.__k71off?.('k1491') === false;

const live = (g) => !!g && g.count > 2 && !g.routed && g.units.some((u) => u.alive && !u.fleeing);
const heads = (C) => { let n = 0; for (const g of C.groups || []) if (live(g)) n += g.count; return n; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function taskOf(rt, C, s) {
  if (C.k89) return C.k89;
  const lim = s.limit != null && Number.isFinite(s.limit) ? s.limit : null;
  let lose = lim != null ? Math.max(90, lim * 1.5) : s.noHardCap ? Infinity : s.kind === 'move' ? Math.max(240, (Number.isFinite(s.max) ? s.max : 100) * 1.5) : 420;
  if (K1501 && Number.isFinite(lose)) lose = Math.max(OWARI_MIN, lose);   // K1501：段が始まって四分より前には負けにしない（k1501_make.js）
  const dur = s.dur89 || (Number.isFinite(s.max) ? s.max - 35 : 60);
  return (C.k89 = { lim, lose: s.kind === 'hold' ? Math.max(lose, dur + 60) : lose, dur, t: 0, wait: 0, assist: 0, extra: 0, need: 0, near: 1e9, foeT: 0, foeNear: false });
}
// 本人へ向かわせるのは一度に一組だけ（二組に追われ続けると、下がって息を整える事もできない）
const call = (C, g, P) => { if (g.focus || C.groups.some((q) => q?._k89f && q.focus && live(q))) return; g._k89f = true; g.focus = P; g.order = 'attack'; g.stay = false; g.seekRange = Math.max(g.seekRange || 0, 150); };
// 本人の手柄の数（討った＋刃を入れて味方が討った）
const got = (rt, C) => (rt.stats?.kills || 0) - (C.k0 || 0) + (C.k89?.assist || 0);
// 決めの数：寄せの一割半（二〜四人）。一度見せた数は変えない（kaito 11/9「分母が増えない」）
const needOf = (T, C) => T.need || (C.nTot ? (T.need = Math.max(2, Math.min(4, Math.round(C.nTot * 0.15)))) : 2);

// 段が済んだか。返り：'go'＝次の段へ ／ 'lose'＝負け ／ ''＝続ける。fin＝段そのものの済み（敵が尽きた・着いた）
export function taskStep(rt, C, s, el, dt, fin, more) {
  const T = taskOf(rt, C, s), P = rt.player.u, p = P.pos;
  // 務めが足りたか
  const special = !!s.didMission?.(rt, C);
  let ok = special, have = 0, want = 1;
  if (s.kind === 'fight') {
    want = needOf(T, C); have = got(rt, C);
    // まだ来る寄せがある間は、最後の一人を残す（数が満ちたのに段が進まない、をしない）
    if (more && have >= want) have = want - 1;
    ok = ok || have >= want;
  } else if (s.kind === 'hold') {
    // 持ち場の輪（r＋20m）に居た秒。満ちても、本人が一人も討っていない間は最後の一割を残す（守りの最後は自分の手で）
    if (C.at && dist(p, C.at) < (s.r89 || 14) + 20) T.ring = (T.ring || 0) + dt;
    // 本人が段の敵を一人討つごとに、守った秒が八秒進む（道の途中で斬り合っても無駄にしない）
    const kn = got(rt, C); if (kn > (T.kn || 0)) T.ring = (T.ring || 0) + 8 * (kn - (T.kn || 0)); T.kn = kn;
    want = Math.max(10, Math.round(T.dur * 0.5)); have = Math.min(want, T.ring || 0);
    if (have >= want && got(rt, C) < 1) have = want * 0.9;
    ok = ok || have >= want;
  }
  else { const d = C.at ? dist(p, C.at) : 0; if (!(T.d0 > d)) T.d0 = d || 1; have = C.arr ? 1 : Math.max(0, 1 - d / T.d0); ok = ok || !!C.arr; }
  T.have = have; T.want = want; T.ok = ok; T.kind = s.kind;

  // 味方に討ち切らせない：最後に残った組の数人は、本人が務めを果たすまで本人に残す（army_combat.js の kill が見る）
  const keepN = ok ? 0 : s.kind === 'fight' ? want - Math.min(want, got(rt, C)) + 2 : s.kind === 'hold' && got(rt, C) < 1 ? 3 : 0;
  // 深手の手当てや息切れで下がる間（合わせて九十秒まで）は、ここで本人へ向かわせた組を控えさせる（残した敵が追い続け、手当てが永久にできなかった。桶狭間）
  const PL = rt.player, hurt = (T.hurt || 0) < 90 && (P.hp < P.maxHp * 0.5 && PL.treatmentLeft > 0 && !PL.bandaged || PL.sta < PL.maxSta * (T.back ? 0.6 : 0.25));
  if (hurt) T.hurt = (T.hurt || 0) + dt;
  if (hurt !== !!T.back) {
    T.back = hurt;
    for (const g of C.groups || []) if (g?._k89f) { if (hurt) { g.focus = null; g.order = 'hold'; } else if (live(g)) { g.focus = P; g.order = 'attack'; } }
  }
  if (keepN || T.kept) {
    // 組ごとに見る（塀の内の組が残っている間に、外で本人の前へ来た組が味方に討ち切られない）。一組だけ
    T.kept = false; let n = 0;
    for (const g of C.groups || []) {
      const k = keepN > 0 && n < 1 && live(g) && g.count <= keepN + 1 && dist(g.center(), p) < 150;
      g._k89 = C; g._k89keep = k;
      if (k) { n++; T.kept = true; g.noRout = true; g.morale = Math.max(g.morale || 0, 40); if (!hurt) call(C, g, P); }
    }
  } else for (const g of C.groups || []) if (g && !g._k89) g._k89 = C;

  // 行き先の印：段の敵が味方を追って場から九十m より遠くへ行ったら、印は敵を追わず段の場を指す（印を追って千m 走らされた。関ヶ原の退き口の柏木の段）
  if (s.kind === 'fight' && C.at && C.goal) {
    const far = dist(C.goal, C.at) > 90;
    if (far) C.goal = C.at;
    if (far !== !!T.far) { T.far = far; if (far) rt.marker('dp', C.at, s.title || '持ち場', { h: 3 }); else C.marked = null; }
  }

  // 負けの刻：本人が場へ向かって寄っている間・寄せがまだ着かない間は進めない（合わせて百五十秒まで）
  if ((T.foeT -= dt) <= 0) {
    T.foeT = 0.5;
    const goal = C.goal || C.at, d = goal ? dist(p, goal) : 0;
    T.closing = d > 25 && d < T.near - 0.8; T.near = d;
    let f = false;
    if (s.kind !== 'move') for (const g of C.groups || []) { if (!live(g)) continue; for (const u of g.units) if (u.alive && Math.abs(u.pos.x - p.x) < 40 && Math.abs(u.pos.z - p.z) < 40 && !rt.army.wallBetween(u.pos, u.team, p)) { f = true; break; } if (f) break; }
    T.foeNear = f;
    // 塀や崖の向こうに居て、本人の前へ誰も来られない時（高原城の木戸破り：城の内の十八人と本人の間に道が無く、時だけが過ぎた）を数える
    T.dry = f || s.kind === 'move' || !C.at || dist(p, C.at) > 70 ? 0 : (T.dry || 0) + 0.5;
    // 持ち場に居るのに相手が四十m 内に一人も来ない間は、一番近い寄せを本人へ向かわせる（待つだけの任務にしない）
    if (s.kind !== 'move' && !f && el > 12 && C.at && dist(p, C.at) < 44) {
      let b = null, bd = 150;
      for (const q of C.groups || []) { if (!live(q) || q.noAI || q._k712Walk) continue; const c = q.center(), e = c ? dist(c, p) : 1e9; if (e < bd) { bd = e; b = q; } }
      if (b && !hurt) call(C, b, P);
    }
  }
  const waiting = T.closing || (s.kind !== 'move' && !T.foeNear && C.at && dist(p, C.at) < 44);
  // K1501（kaito 12/25「すぐに敗北するのはよくわからない」）：遊び始め（途中から続けた時も）の三分は負けの刻を進めない
  //   本人が手を動かす分だけ戦が延びるので、十八分の打ち切りも四分延ばす（最後の段の途中で刻限に掛かった。日向の追撃）
  if (rt.flags.k89T0 == null) { rt.flags.k89T0 = rt.t; rt.pacingBonus = (rt.pacingBonus || 0) + 240; }
  const early = rt.t - rt.flags.k89T0 < 180;
  if (early) { /* 進めない */ } else if (hurt) { /* 手当ての間は進めない */ } else if (waiting && T.wait < 150) T.wait += dt; else if (!ok) T.t += T.foeNear ? dt * 0.5 : dt;   // 段の敵と向き合っている間は半分の速さ
  T.left = Number.isFinite(T.lose) ? Math.max(0, 1 - T.t / T.lose) : null;

  // K1501：持ち場に居た秒が満ちたのに、相手が前へ来ず一人も討てなかっただけの本人は負けにしない（高原城の本丸の前の守り。bot 1015秒）
  const held = K1501 && s.kind === 'hold' && (T.ring || 0) >= want;
  if (T.t >= T.lose && !ok) return held || (s.kind === 'move' && (C.closeT || 0) >= 30) ? 'go' : 'lose';
  if (s.kind === 'fight') {
    if (ok && !more && (fin || (T.dry || 0) >= 6 || heads(C) <= (C.nTot || 0) * 0.7)) return 'go';   // 本人の手で決めの数に届き、寄せが半ば崩れた：残りは背を向ける（段の end が崩す）
    if (!ok && !more && (fin || (T.dry || 0) >= 18)) return 'more';   // 味方が崩し切った：本人の前へ残りの組を寄せる（b_depth.js が出す）
  } else if (s.kind === 'hold') {
    if (ok && !more && (fin || el >= T.dur && ((T.dry || 0) >= 6 || heads(C) <= (C.nTot || 0) * 0.4))) return 'go';
    if (!ok && !more && (T.ring || 0) >= want && (fin || (T.dry || 0) >= 18)) return 'more';
  } else if (fin && ok) return 'go';
  if (T.lim != null && el > T.lim) {
    if (ok && !more) return 'go';
    if (!T.push) { T.push = true; let b = null, bd = 1e9; for (const g of C.groups || []) if (live(g) && !g.focus && dist(g.center(), p) < bd) { bd = dist(g.center(), p); b = g; } if (b && !hurt) call(C, b, P); }   // 上限は達成でなく、寄せを強める合図
  }
  return T.t >= T.lose ? 'go' : '';
}

// 味方の一撃で倒れる所：残しておく敵なら倒さず返す（true）。本人が先に刃を入れた敵は本人の手柄に数える
export function allyKill(t, src) {
  const g = t.group, C = g?._k89;
  if (!C || !src || src.isPlayer || src.team === t.team) return false;
  if (g._k89keep && !t.name) { t.hp = Math.max(1, (t.maxHp || 10) * 0.15); return true; }
  if ((t.heroDmg || 0) > 0 && C.k89) C.k89.assist++;
  return false;
}

// ---------------- 右上の札の進み（K1491） ----------------
// 上の段＝本人の働き（数と満ちる帯）・下の段＝負けまでの残り（減る帯。三割を切ると朱で脈打つ）。負けの決めと同じ数（taskStep の T）だけを見せる
let el = null;
function make(root) {
  const st = document.createElement('style'); st.id = 'k1491-css';
  st.textContent = `
#k1491{display:block;margin-top:5px;pointer-events:none}
#k1491[hidden]{display:none}
#k1491 .r{display:flex;align-items:center;gap:7px;height:16px}
#k1491 .r[hidden]{display:none}
#k1491 b{min-width:26px;font:800 14px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#ffd976;text-align:right}
#k1491 svg{width:13px;height:14px;margin:0 6px 0 7px;flex:none;fill:none;stroke:#e9e0cb;stroke-width:1.6;stroke-linejoin:round}
#k1491 u{position:relative;flex:1;min-width:84px;height:7px;border-radius:2px;background:#3a3429;overflow:hidden;text-decoration:none}
#k1491 u i{position:absolute;inset:0;background:#e6bd55;transform-origin:left center;transform:scaleX(0);transition:transform .25s linear}
#k1491 .t u{height:5px}#k1491 .t u i{background:#e9e0cb}
#k1491.danger .t u i{background:#e8432a}#k1491.danger svg{stroke:#ff6a4d}
#k1491.danger .t u,#k1491.danger .t svg{animation:k1491p 1s ease-in-out infinite}
@keyframes k1491p{50%{opacity:.5}}
#k1491 .s{min-width:0;color:#ff8a70}#k1491 .s:empty{display:none}
#k1491 .g.hit b{animation:k1491h .4s ease-out}#k1491 .g.hit u{animation:k1491f .4s ease-out}
@keyframes k1491h{25%{transform:scale(1.6);color:#fff}}
@keyframes k1491f{20%{box-shadow:0 0 0 2px #fff3c4,0 0 12px #ffd976}}
#k1491.still *,#k1491.still .t *{animation:none!important;transition:none!important}
@media (max-height:500px){#k1491{margin-top:2px}#k1491 .r{height:13px}#k1491 b{font-size:13px}}
#k1491.danger .t{height:22px}#k1491 .t .s{font-size:22px;color:#ff8a70}`;
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'k1491'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="r g"><b></b><u><i></i></u></div><div class="r t"><svg viewBox="0 0 13 14"><path d="M2 1h9M2 13h9M3 1c0 4 7 8 7 12M10 1c0 4-7 8-7 12"/></svg><u><i></i></u><b class="s"></b></div>';
  root.appendChild(el);
}
const fill = (i, v) => { const w = v.toFixed(3); if (i._w !== w) { i._w = w; i.style.transform = `scaleX(${w})`; } };
const capOf = (rt) => (rt.def.pacingCap || 1080) + (rt.pacingBonus || 0);
// 今の進み：{ have, want, num（数で見せる）, left（負けまでの残り 0〜1・無ければ null） }
export function taskNow(rt) {
  const w = rt._k780?.warn;   // K1501：何もしないまま段が替わった時の前触れ（k780_guard.js）。帯は朱・秒の数
  if (w) return { ...taskNow0(rt), left: 0.3 * Math.max(0, w.left) / WARN_SEC, sec: w.left };
  return taskNow0(rt);
}
function taskNow0(rt) {
  // K1501：負けの札が出ている間は、負けた時の数のまま（帯が満ちに戻り、時が尽きた訳と食い違った）
  const E = K1501 && rt.retryOpen && rt.tracker?.main === false ? rt.flags?.k1501End : null;
  if (E) return { have: E.have, want: E.want, num: E.kind === 'fight', left: 0, sec: 0 };
  const D = rt.flags?.dp, C = D?.on ? D.cur : null, T = C?.k89;
  const cap = rt.def.pacingWait?.(rt) ? null : Math.max(0, 1 - (rt.t || 0) / capOf(rt));   // 段の無い所は戦の打ち切り（battle_pacing.js の十八分）
  if (!T || T.want == null) return { have: 0, want: 0, num: false, left: cap, sec: cap == null ? null : capOf(rt) - rt.t };
  const left = T.left == null ? cap : cap == null ? T.left : Math.min(T.left, cap);
  const sec = Math.min(T.left == null ? Infinity : T.lose - T.t, cap == null ? Infinity : capOf(rt) - rt.t);
  return { have: T.have, want: T.want, num: T.kind === 'fight', left: T.ok ? null : left, sec };
}
export function taskHud(rt, root) {
  if (!K1491 || !root) return;
  if (!el || !el.isConnected) { if (el) el.remove(); document.getElementById('k1491-css')?.remove(); make(root); }
  // 札が目標の一行（goal-mode）の間は .pg-goals の外の物が全部隠れるので、その中へ入れる
  const box = root.classList.contains('goal-mode') ? root.querySelector(':scope > .pg-goals') || root : root;
  if (el.parentNode !== box || box.lastElementChild !== el) box.appendChild(el);
  const show = !rt.over && !rt.def.town && !rt.def.dojo && !rt.flags?.ending && !rt.flags?.beforeWar && rt.player?.u?.alive;
  if (el.hidden !== !show) el.hidden = !show;
  if (!show) return;
  const N = taskNow(rt), g = el.firstChild, t = el.lastChild, C = rt.flags?.dp?.cur;
  const has = N.want > 0;
  if (g.hidden !== !has) g.hidden = !has;
  if (has) {
    const v = Math.max(0, Math.min(1, N.have / N.want)), txt = N.num ? `${Math.min(N.have, N.want)}/${N.want}` : '';
    if (g.firstChild.textContent !== txt) g.firstChild.textContent = txt;
    fill(g.lastChild.firstChild, v);
    // 本人の手で数が進んだ：数が跳ね、短い音
    if (el._C === C && N.num && N.have > el._have) { g.classList.remove('hit'); void g.offsetWidth; g.classList.add('hit'); sfx(N.have >= N.want ? 'merit' : 'obj', N.have >= N.want ? 0.9 : 0.5); }
    el._C = C; el._have = N.have;
  } else el._C = null;
  const no = N.left == null;
  if (t.hidden !== no) t.hidden = no;
  if (!no) fill(t.children[1].firstChild, N.left);
  const danger = !no && N.left <= 0.3;
  // 残り三割からは、あと何秒かの数も出す（K1501「負けの前に知らせる」）
  const sTxt = danger && Number.isFinite(N.sec) ? String(Math.max(0, Math.ceil(N.sec))) : '';
  if (t.lastChild.textContent !== sTxt) t.lastChild.textContent = sTxt;
  if (danger && !el._d) sfx('taiko', 0.5);
  if (el._d !== danger) { el._d = danger; el.classList.toggle('danger', danger); }
  const still = !!reduceMotion(); if (el._s !== still) { el._s = still; el.classList.toggle('still', still); }
}
