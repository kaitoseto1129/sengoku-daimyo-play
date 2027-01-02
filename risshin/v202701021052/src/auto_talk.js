// P8 自動の会話の部品（K419・K400・K388）：名のある味方の武将のそばへ行くと台詞が自動で進む。
//   使い方：registerAutoTalk(rt, { key, who:'長宗我部元親'（味方の名 or {x,z}）, radius:3.5, timeout:null（戦の秒・来なくても始める）,
//            minT:0, lines:[[話し手, 台詞, 前の台詞からの間(秒), 見せる秒, 'taiko'（鳴らす合図・省略可）], ...], face:true, onDone })
//   say：話す関数を替える時（本能寺は聞こえる所だけ話す honnoSay）。一度だけ。同時に流れるのは一つ。話は rt.say（頭上の吹き出し・字幕）。太鼓の合図（K400）は行ごとに一回だけ。
import { sfx } from './audio.js';
import { BATTLES } from './state.js';
import { LANG, addEn, tr } from './i18n.js';
import { UMA_MUKI } from './uma_muki.js';

const pos2 = (rt, who) => {
  if (who && typeof who.x === 'number') return who;
  const list = rt.army?.units || [];
  for (const u of list) if (u.alive && u.team === 0 && u.name && (u.name === who || u.name.endsWith(who))) return u;
  return null;
};

// K400 戦ごとの登録表（戦の前の話のある戦）：key は戦の id。名のある味方のそばへ行くと吹き出し（＋太鼓）が一度だけ
//   本能寺（b_honnoji.js）は自前の段で honnoK419 から playAutoTalk を呼ぶので、ここには入れない
export const AUTO_TALKS = {
  t06_hetsugi: [{ key: 'k400_motochika', who: '長宗我部元親', radius: 12, minT: 25, lines: [['長宗我部元親', '信親を守れ！　先手を支えよ！', 0, 2.8, 'taiko']] }],
  t03_komaki: [{ key: 'k400_ikeda', who: '池田恒興', radius: 12, minT: 25, lines: [['池田恒興', '中入りぞ！　遅れるな、続け！', 0, 2.6, 'taiko']] }],
};

export function playAutoTalk(rt, spec, guard = () => true) {
  const F = rt.flags, A = F.autoTalk || (F.autoTalk = { list: [], running: false });
  if (A.running) return false;
  A.running = true;
  const nb = typeof spec.who === 'string' ? pos2(rt, spec.who) : null;
  if (spec.face !== false && nb && nb.pos && rt.player?.u) { const q = rt.player.u.pos, th = Math.atan2(q.x - nb.pos.x, q.z - nb.pos.z);
    // 01/01 雲JP88：馬上の将は向きを一コマで飛ばさず、話しかける将の向き直り（army_think.js turn の _talkFace・busho_hanashi と同じ仕組み）で回す（uma_muki.js・?jp88uma=0 で前）
    if (UMA_MUKI && nb.mounted && rt.army) { nb.facing = th; nb._talkFace = th; nb._talkUntil = (rt.army.time || 0) + 2.5; } else nb.heading = nb.facing = th; }
  let at = 0.2;
  const last = spec.lines.length - 1;
  spec.lines.forEach(([sp, text, gap, dur, cue], i) => {
    if (i) at += gap ?? 2.8;
    rt.after(at, () => {
      if (rt.over || !guard()) { A.running = false; return; }
      if (cue) { try { sfx(cue, 0.9); } catch (e) { /* 音が無くても進む */ } }
      (spec.say || ((a, b, c) => rt.say(a, b, c)))(sp, text, dur ?? 2.5);
      if (!spec.say) { const su = pos2(rt, sp); if (su && su.pos) showBubble(rt, su, text, dur ?? 2.5); }
      if (i === last) rt.after((dur ?? 2.5) + 0.3, () => { A.running = false; if (spec.onDone) spec.onDone(); });
    });
  });
  return true;
}

export function registerAutoTalk(rt, spec) {
  const A = rt.flags.autoTalk || (rt.flags.autoTalk = { list: [], running: false });
  if (!A.list.some((s) => s.key === spec.key)) A.list.push({ ...spec, done: false });
}

// 毎コマ（battle.js の場面の所から）：着いたか、時が来たら始める
export function autoTalkTick(rt) {
  // 12/05 クラウド K400：戦の定義（rt.def）には id が無く、登録表（戸次川の元親・小牧の池田）が一度も読まれていなかった。戦の表（BATTLES）の id を引く
  const id = rt._autoTalkId ?? (rt._autoTalkId = rt.def?.id || BATTLES[rt.index]?.id || null);
  if (id && AUTO_TALKS[id] && !rt.flags.autoTalkReg) { rt.flags.autoTalkReg = 1; for (const sp of AUTO_TALKS[id]) registerAutoTalk(rt, sp); }
  if (id && !AUTO_TALKS[id]) genericTalk(rt, id);
  bubbleTick(rt);
  const A = rt.flags.autoTalk;
  if (!A || !A.list.length || A.running || rt.over || !rt.player?.u?.alive) return;
  const p = rt.player.u.pos;
  for (const s of A.list) {
    if (s.done || rt.t < (s.minT || 0)) continue;
    const u = pos2(rt, s.who);
    const near = u && Math.hypot(p.x - (u.pos?.x ?? u.x), p.z - (u.pos?.z ?? u.z)) <= (s.radius ?? 3.5);
    if (near || (s.timeout != null && rt.t >= s.timeout)) { s.done = true; playAutoTalk(rt, s); return; }
  }
}

// 12/05 クラウド K400（kaito 11/20「武将から吹き出しが出てよい。合図に太鼓を使ってよい」・全戦）：登録表に無い戦でも、
//   斬り合いの始まった後（二十五秒より後・静かな段と本能寺の前夜を除く・本人の四十 m 内に敵）に名のある味方の武将（徒・馬の将）のそばへ寄ると、
//   その将が一度だけ短い下知を吹き出しで言い（十二 m 内の一番近い将）、太鼓を一つ打つ（同時に一つまで＝playAutoTalk の running）。一秒に一度だけ調べる。
const GEN_LINES = { push: '押し出せ！　遅れるな！', hold: '退くな！　ここで支えよ！', back: '退け！　殿を崩すな！' };
function genericTalk(rt, id) {
  const F = rt.flags;
  if (F.k400gen || id === 'honnoji' || rt.def?.noAutoTalk || rt.over || rt.t < 25) return;
  if ((F.k400genT || 0) > rt.t) return;
  F.k400genT = rt.t + 1;
  if (F.beforeWar || F.calm || F.k15stage === 'zenya' || F.k15stage === 'shizuka' || rt.def?.calmStage?.(rt)) return;
  if (F.autoTalk?.running) return;
  const me = rt.player?.u; if (!me?.alive) return;
  const us = rt.army?.units || [];
  let lord = null, ld = 12 * 12, foe = false, close = false;   // 下知の声の届く十二 m
  for (const u of us) {
    if (!u.alive || u.gone || u.isStruct) continue;
    const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d2 = dx * dx + dz * dz;
    if (u.team !== me.team) { if (!u.fleeing) { if (d2 < 40 * 40) foe = true; if (d2 < 18 * 18) close = true; } continue; }
    if (u !== me && (u.isLord || u.type === 'busho') && u.name && !u.isPlayer && !u.isSub && !u.isTomo && d2 < ld) { ld = d2; lord = u; }
  }
  if (!lord || !foe) return;
  const o = lord.group?.order || '';
  // 12/25 K1325 #8：言葉は段の種類に合わせる。攻める段（fight）で将の組が待ちの下知でも「ここで支えよ」と言わない・守る段（hold）では支えよと言う。
  //   退きの下知はそのまま。段の無い戦・行き先の段は前の通り。?k1325talk=0 で前
  const kind = K1325T ? F.dp?.cur?.s?.kind : null;
  const text = o === 'retreat' || lord.group?.retreating ? GEN_LINES.back : kind === 'fight' ? GEN_LINES.push : kind === 'hold' || o === 'hold' || o === 'yari' ? GEN_LINES.hold : GEN_LINES.push;
  // おかしい所 179・229・299・319（12/16 Kaito）：誰も寄せて来ないうちに「退くな！ここで支えよ！」と言った→支え・退きの下知は敵が十八 m 内に来てから（?k_genhold=0 で前）
  if (text !== GEN_LINES.push && !close && !/[?&]k_genhold=0/.test(typeof location !== 'undefined' ? location.search : '')) return;
  F.k400gen = 1;
  playAutoTalk(rt, { who: lord.name, lines: [[lord.name, text, 0, 2.6, 'taiko']] });
}

// 12/05 クラウド K400（kaito 11/20「武将から吹き出しが出てよい。※字は出さないより先。短く、同時に一つまで」）：
//   戦は台詞の字を出さない決まり（battle.js の say は声だけ）なので、上の自動の下知は声だけで画に出ていなかった。
//   下知の一行だけ、言った将の頭の上に小さな吹き出しを出す（同時に一つ・言い終わる秒で消す・将が画面の外や後ろなら隠す）。英語で訳の無い字は出さない。
addEn([
  ['押し出せ！　遅れるな！', 'Push forward! Keep up!'], ['退くな！　ここで支えよ！', 'Hold! Stand your ground!'], ['退け！　殿を崩すな！', 'Fall back! Keep the rearguard together!'],
  ['信親を守れ！　先手を支えよ！', 'Protect Nobuchika! Hold the vanguard!'], ['中入りぞ！　遅れるな、続け！', 'Into their lands! Follow me, keep up!'],
]);
const K1325T = typeof location === 'undefined' || !/[?&]k1325talk=0/.test(location.search);
const K1325B = typeof location === 'undefined' || !/[?&]k1325bub=0/.test(location.search);
// 12/25 K1325 #8：吹き出しが「降りる」などの指の釦の下に潜り、字の半分が隠れた。一声の出始めに一度だけ釦の場所を測り（毎コマは測らない）、
//   重なる時は釦の上へ、上に置けない時は横へ寄せる。btns は [左,上,右,下] の並び
export function bubbleClear(cx, cy, bw, bh, btns, minTop, W) {
  let x = cx, y = cy, moved = false;
  for (let n = 0; n <= btns.length; n++) {
    let hit = null;
    for (const r of btns) if (x + bw / 2 > r[0] - 4 && x - bw / 2 < r[2] + 4 && y > r[1] - 4 && y - bh < r[3] + 4) { hit = r; break; }
    if (!hit) break;
    moved = true;
    if (hit[1] - 6 >= minTop) y = hit[1] - 6;                       // 釦の上へ
    else if (hit[0] - 6 - bw >= 4) x = hit[0] - 6 - bw / 2;         // 上は任務の札・画面の端：左へ
    else x = Math.min(W - 4 - bw / 2, hit[2] + 6 + bw / 2);        // 右へ
  }
  return [x, y, moved];
}
function buttonRects() {
  const out = [];
  if (!K1325B) return out;
  for (const e of document.querySelectorAll?.('#tc .tb') || []) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push([r.left, r.top, r.right, r.bottom]); }
  return out;
}
// 12/29 K1756-14（文句表 14 戦「台詞の吹き出しが左上の釦に重なる」・今福 84 秒）：上の帯（左上の五つの釦・両軍の棒と「戦況」の字）の下の端を出始めに一度だけ測り、
//   吹き出しの上の縁をその下に置く。前は画面の上から 10px まで上がり、釦と棒の裏に入って読めなかった。?k1756bub=0 で前
const K1756BUB = typeof location === 'undefined' || !/[?&]k1756bub=0(&|$)/.test(location.search);
function topBar() {
  let b = 0;
  if (!K1756BUB) return b;
  for (const e of document.querySelectorAll?.('#tc .side-btn,#tc .sq,#k1514,#k1514 .d') || []) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.top < 60) b = Math.max(b, r.bottom); }
  return b;
}
// 左上の台詞の帯（#k782sub）が出ている間は、その下へ（帯が替わった時だけ測る）
let subEl = null, subTx = '', subB = 0;
function subBar() {
  if (!K1756BUB) return 0;
  if (!subEl || !subEl.isConnected) { subEl = document.getElementById('k782sub'); subTx = ''; if (!subEl) return 0; }
  if (subEl.style.opacity !== '1') return 0;
  const t = subEl.textContent;
  if (t !== subTx) { const r = subEl.getBoundingClientRect(); subTx = t; subB = r.top < 120 ? r.bottom : 0; }
  return subB;
}
const K1212_9 = typeof location === 'undefined' || !/[?&]k1212_9=0/.test(location.search);
// 12/23 片付けの係6（K405・K400 kaito「待て、罠かもしれんで陣を立て直す」）：筋の要の一声は声だけで画に出ていなかった。
//   戦の側から呼ぶと、言った将の頭上に吹き出しを出す。将が画面の外にいる時は、その側の画面の端に出す（同時に一つ・太鼓は cue の時だけ）。?k405bub=0 で前（声だけ）
const K405 = typeof location === 'undefined' || !/[?&]k405bub=0/.test(location.search);
export function shoutBubble(rt, who, text, dur = 2.6, cue = '') {
  rt.say(who, text, dur);
  if (!K405) return;
  if (cue) { try { sfx(cue, 0.9); } catch (e) { /* 音が無くても進む */ } }
  const u = pos2(rt, who);
  if (u && u.pos) showBubble(rt, u, text, dur);
}
const JA_RE = /[\u3040-\u30ff\u4e00-\u9fff]/;
let bub = null, bubV = null;
function showBubble(rt, u, text, dur) {
  const shown = tr(text);
  if (LANG === 'en' && JA_RE.test(shown)) return;
  if (typeof document === 'undefined') return;
  if (!bub || !bub.isConnected) {
    bub = document.createElement('div'); bub.id = 'k400-bubble'; bub.setAttribute('aria-live', 'polite');
    bub.style.cssText = 'position:fixed;left:0;top:0;z-index:58;pointer-events:none;transform:translate(-50%,-100%);max-width:46vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
      + 'padding:6px 12px;border-radius:10px;background:rgba(var(--iro-washi-0-c,250,244,230),.95);color:var(--iro-sumi,#1c150e);font:700 15px/1.35 var(--iro-ji,) serif;box-shadow:0 2px 6px rgba(0,0,0,.35);display:none';
    const tail = document.createElement('i');
    tail.style.cssText = 'position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(var(--iro-washi-0-c,250,244,230),.95)';
    bub.appendChild(document.createElement('span')); bub.appendChild(tail);
    (document.getElementById('hud') || document.body).appendChild(bub);
  }
  bub.firstChild.textContent = shown;
  // 12/12 全戦の物差し 9：見切れる吹き出しは出さない。字を替えた時だけ一度大きさを測る（毎コマは測らない）。収まらない字は出さない（?k1212_9=0 で前）
  if (K1212_9) {
    const d0 = bub.style.display; bub.style.visibility = 'hidden'; bub.style.display = 'block';
    bub._w = bub.offsetWidth; bub._h = bub.offsetHeight; bub._cut = bub.scrollWidth > bub.clientWidth + 1;
    bub.style.display = d0; bub.style.visibility = '';
    if (bub._cut) { bub.style.display = 'none'; return; }
  }
  rt.flags._k400bub = { u, until: rt.t + Math.max(2.2, dur), btns: buttonRects(), bar: topBar() };
  bubbleTick(rt);
}
function bubbleTick(rt) {
  const B = rt.flags._k400bub;
  if (!B || !bub) return;
  const u = B.u, cam = rt.camera;
  if (rt.over || rt.t > B.until || !u.alive || u.gone || !cam) { bub.style.display = 'none'; rt.flags._k400bub = null; return; }
  const v = bubV || (bubV = new cam.position.constructor());
  v.set(u.pos.x, (u.pos.y || 0) + (u.mounted ? 3.2 : 2.3), u.pos.z).project(cam);
  const w = window.innerWidth, h = window.innerHeight, tail = bub.lastChild;
  if (K405) {   // 12/23 K400：馬の将のそばに立つと頭が画面の上へ出て、吹き出しが隠れていた。どの一声も画面の内へ寄せる（寄せた時はしっぽを消す）
    const back = v.z > 1, hw = (bub._w || 200) / 2 + 12;
    let x = back ? (v.x > 0 ? 0 : w) : (v.x + 1) / 2 * w, y = back ? h * 0.42 : (1 - v.y) / 2 * h - 8;
    let cx = Math.max(hw, Math.min(w - hw, x)), top = cx + hw < w * 0.57 ? (bub._h || 34) + (B.bar ? Math.max(B.bar, subBar()) + 4 : 10) : h * 0.36, cy = Math.max(top, Math.min(h * 0.62, y));   // 右上の任務の札には重ねない
    if (B.btns?.length) { const c = bubbleClear(cx, cy, bub._w || 200, bub._h || 34, B.btns, top, w); cx = c[0]; cy = c[1]; }
    tail.style.display = Math.abs(cx - x) > 1 || Math.abs(cy - y) > 1 ? 'none' : '';
    bub.style.left = cx.toFixed(0) + 'px'; bub.style.top = cy.toFixed(0) + 'px'; bub.style.display = 'block';
    return;
  }
  if (tail.style.display) tail.style.display = '';
  if (v.z > 1 || v.x < -0.95 || v.x > 0.95 || v.y < -0.9 || v.y > 0.95) { bub.style.display = 'none'; return; }
  const bx = (v.x + 1) / 2 * w, by = (1 - v.y) / 2 * h - 8;
  if (K1212_9 && (bx - (bub._w || 0) / 2 < 8 || bx + (bub._w || 0) / 2 > w - 8 || by - (bub._h || 0) < 8)) { bub.style.display = 'none'; return; }
  bub.style.left = bx.toFixed(0) + 'px'; bub.style.top = by.toFixed(0) + 'px';
  bub.style.display = 'block';
}
