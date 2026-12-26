// 戦の段取りで出した下知だけを運ぶ。隊自身の判断・敗走・道の歩みには触らない。
import { sendOrder, posOf } from './denrei.js';
import { battleSpeechAllowed } from './speech_clean.js';
import { heardRecently, noteHeard } from './notice_source.js';

const KEYS = ['order', 'formation', 'facing', 'focus', 'seekRange', 'aggro', 'speed', 'onArrive', 'holdFire', 'reserve', 'calm', 'path', 'pathIdx'];
const INTENT = ['order', 'dx', 'dz', 'path', 'ax', 'az', 'formation', 'focus', 'holdFire', 'reserve', 'calm'];
// 11/28 K564（cloud-12）：一コマに隊の数だけ二度呼ぶ（設楽原の CPU の写しで 4倍遅く 2.2ms）。字の鍵の輪をやめ、同じ欄を名で写す（答えは同じ。KEYS と同じ並び）
function read(g, s) {
  s.order = g.order; s.formation = g.formation; s.facing = g.facing; s.focus = g.focus; s.seekRange = g.seekRange; s.aggro = g.aggro; s.speed = g.speed;
  s.onArrive = g.onArrive; s.holdFire = g.holdFire; s.reserve = g.reserve; s.calm = g.calm; s.path = g.path; s.pathIdx = g.pathIdx;
  s.ax = g.anchor?.x; s.az = g.anchor?.z;
  s.dx = g.dest?.x; s.dz = g.dest?.z;
  return s;
}
function write(g, s) {
  for (const k of KEYS) g[k] = s[k];
  if (s.ax != null) { g.anchor.x = s.ax; g.anchor.z = s.az; }
  if (s.dx == null) g.dest = null;
  else { g.dest = g.dest || {}; g.dest.x = s.dx; g.dest.z = s.dz; }
}
function changed(a, b) {
  return a.order !== b.order || a.dx !== b.dx || a.dz !== b.dz || a.path !== b.path
    || a.ax !== b.ax || a.az !== b.az || a.formation !== b.formation || a.focus !== b.focus
    || a.holdFire !== b.holdFire || a.reserve !== b.reserve || a.calm !== b.calm;
}
function repeated(next, before, old) {
  if (!old) return false;
  // 使番を待つ隊が自ら動かした位置は、新しい下知の行き先とは数えない。
  for (const k of INTENT) if (next[k] !== before[k] && next[k] !== old[k]) return false;
  return true;
}
function source(rt) {
  if (rt.G.lord) return rt.player.u;
  const u = rt.taisho?.a?.u;
  return u?.alive ? u : null;
}

// JPjoy 12/25：使番が切られると下知はそこで消え、_lastDispatch が残るので毎コマ同じ下知を書く戦でも repeated() で出し直されなかった（段が止まる）。
//   kaito 11/11「使番が討たれると命令が遅れる」＝消えるのでなく遅れる。切られた隊は下知待ち（g.dispatch）のまま、少し置いて同じ下知の使番をもう一度だけ立てる。
//   三度出し直しても切られたら、次は届いたことにする（いつまでも切られ続けない）。新しい下知が出たら古い下知は捨てる。?ninH=0 で前
const RESEND = !/[?&]ninH=0(&|$)/.test(globalThis.location?.search || '');
const RESEND_WAIT = 8, RESEND_MAX = 3;
function carry(rt, from, g, tag) {
  tag.due = null;
  tag.runner = sendOrder(rt, from, g, { id: tag.st.order, apply: () => deliver(g, tag) }, { team: 0, faction: g.faction, name: g.name, onLost: () => {
    if (g.dispatch !== tag) return;
    if (!RESEND) { g.dispatch = null; return; }
    tag.lost = (tag.lost || 0) + 1;
    tag.due = rt.t + RESEND_WAIT;
  } });
}
function deliver(g, tag) {
  if (tag.seq < (g._receivedDispatch || 0) || g.routed) return;
  g._receivedDispatch = tag.seq;
  if (g.dispatch === tag) g.dispatch = null;
  write(g, tag.st);
  for (const u of g.units) if (u.alive) u.aiT = 0;
}
// 切られた下知の出し直し。出す将がいない・将のすぐ脇・出し直しの上限は、その場で届く
function resend(rt, g, from) {
  const tag = g.dispatch;
  if (!tag || tag.due == null || rt.t < tag.due || g.routed || !g.hasLive()) return;
  if (g.directOrders) { g.dispatch = null; return; }
  const p = posOf(from), c = p && g.center();
  if (!p || tag.lost > RESEND_MAX || Math.hypot(c.x - p.x, c.z - p.z) <= 12) deliver(g, tag);
  else carry(rt, from, g, tag);
}

export function runScriptOrders(rt, fn, dt) {
  // K713（11/26 クラウドせ）：側を入れ替えた戦（武田編 d11 長篠）は、元の戦が team 1（使番を待たない側）のつもりで書いた段取りを team 0 で動かす。
  //   使番を待たせると騎馬の波の「引き返せ」が戻され、柵の前に四十騎が突っ立った。def.scriptRunners === false の戦は下知をその場で通す
  if (rt._issuingOrders || !rt.ready || rt.over || rt.def.dojo || rt.def.town || rt.def.scriptRunners === false) return fn.call(rt.def, rt, dt);
  const rows = rt.scriptOrderRows || (rt.scriptOrderRows = []);
  rows.length = 0;
  for (let ig = 0, GS = rt.army.groups; ig < GS.length; ig++) { const g = GS[ig];   // K738：番号で読む（毎コマ・同じ順）
    // directOrders：その場の将が自ら下知する隊（総大将から使番が届かない別の口）。
    if (g.team !== 0 || g.isPlayerSquad || g.isRunner || g.siegeAI || g.directOrders || !g.hasLive() || g.routed) {
      if (g.directOrders && g.dispatch?.due != null) g.dispatch = null;   // 将が自ら下知する隊になったら、出し直し待ちは捨てる
      continue;
    }
    const s = g._scriptBefore || (g._scriptBefore = {});
    read(g, s); rows.push(g);
  }
  rt._issuingOrders = true;
  try { fn.call(rt.def, rt, dt); } finally { rt._issuingOrders = false; }
  if (rt.over) return;
  const from = source(rt), p = posOf(from);
  if (p) for (let ir = 0; ir < rows.length; ir++) { const g = rows[ir];   // K738：番号で読む
    // 段取りの中で directOrders になった隊（その場の将が自ら下知した隊）も、使番を待たせて下知を戻さない（岩村の昼 11/18）。
    if (!g.hasLive() || g.routed || g.directOrders) continue;
    const before = g._scriptBefore, next = read(g, g._scriptNext || (g._scriptNext = {}));
    if (!changed(next, before)) continue;
    const c = g.center();
    if (Math.hypot(c.x - p.x, c.z - p.z) <= 12) {
      g._receivedDispatch = g._dispatchSeq = (g._dispatchSeq || 0) + 1;
      g.dispatch = null; g._lastDispatch = null; continue;
    }
    // 毎コマ同じ下知を書く戦でも、使番を増やしたり着く時を延ばしたりしない。
    const old = g._lastDispatch;
    if (repeated(next, before, old)) { write(g, before); continue; }
    const st = { ...next };
    if (st.path) st.path = st.path.map((pt) => Array.isArray(pt) ? pt.slice() : { ...pt });
    g._lastDispatch = { ...next };
    write(g, before);
    // K643（11/25 Sanae）：まだ走っている使番がいれば、その使番に新しい下知を持たせる（使番を増やさない）。
    //   稲葉山の付き従う足軽（本人を追う行き先が毎回変わる）へ十分で六百を超える使番が溜まり、記憶と一コマの手間が伸び続けていた。
    const run = g.dispatch;
    if (run && run.runner && run.runner.state === 'run') { run.st = st; continue; }
    const tag = { seq: g._dispatchSeq = (g._dispatchSeq || 0) + 1, st };
    g.dispatch = tag;
    carry(rt, from, g, tag);
  }
  // 段取りを読んだ後で出し直す（先に届けると、届いた下知を段取りの書き込みと取り違える）
  for (let ir = 0; ir < rows.length; ir++) resend(rt, rows[ir], from);
}

// 使番は下知を間接話法で伝える。武将の叫びや感想をそのまま復唱しない。
const ORDERS_ONLY = typeof location === 'undefined' || !/[?&]k71=0(&|$)/.test(location.search);
const RELAY_COMMANDS = { '戻れ': '戻る', '退け': '退く', '下がれ': '下がる', '守れ': '守る', '進めよ': '進む', '進め': '進む', '並べ': '並ぶ', '集まれ': '集まる', '集めよ': '集める', '整えよ': '整える', '空けよ': '空ける', '支えよ': '支える', '保て': '保つ', '続け': '続く', '離れるな': '離れぬ', '出るな': '出ぬ', '追うな': '追わぬ', '深追いはするな': '深追いせぬ', '深追いするな': '深追いせぬ', '止まるな': '止まらぬ', '登れ': '登る', '急げ': '急ぐ', '離れるなよ': '離れぬ', '遅れるな': '遅れぬ', '従え': '従う', '来い': '来る' };
function relayWords(sp, text) {
  // 「〜との下知じゃ」は一つの台詞に一度だけ（二つ目からは「〜よう、」で繋ぐ。11/6 小谷の頼み・共通の係）
  const orders = [], notes = [];
  for (const sentence of text.split(/[。！!]/)) {
    // 使番の口では武将の一人称「わし」を「殿」に言い換え、頭の「よし、」は伝えない（小谷 11/5）
    const line = sentence.trim().replace(/^よし、/, '').replace(/わし(?=[のにとがを])/g, '殿');
    if (!line || /^(?:よしよし|よし|無念じゃ|無念)(?:……)?$/.test(line)) continue;
    let order = '';
    for (const command in RELAY_COMMANDS) if (line.endsWith(command)) {
      order = line.slice(0, -command.length) + RELAY_COMMANDS[command];
      break;
    }
    if (order) orders.push(order); else notes.push(line);
  }
  // 12/09 クラウドか（おかしい所 71 関ヶ原・472）：遠い武将の問答・独り言・感想まで「〇〇殿の使いじゃ。…との知らせじゃ」と復唱していた
  //   （可児才蔵と井伊の咎めの問答を三つとも言い直す）。使番が運ぶのは下知だけにし、下知の無い声は届かないままにする。?k71=0 で前
  if (ORDERS_ONLY) notes.length = 0;
  const report = (notes.length ? notes.join('、') + 'との知らせじゃ。' : '') + (orders.length ? orders.join('よう、') + 'ようにとの下知じゃ。' : '');
  return report ? `${sp}殿の使いじゃ。${report}` : '';
}

// 遠い武将の声は直接聞こえない。使番が自分の所まで追って来てから口で伝える。
export function relaySpeech(rt, sp, text, dur) {
  if (!rt.ready || rt.over || rt.G.lord || rt.def.dojo || rt.def.town || sp === '使番') return false;
  let from = null;
  for (const u of rt.army.units) if (u.alive && u.team === 0 && u.name && (u.name === sp || u.name.endsWith(' ' + sp))) { from = u; break; }
  if (!from) return false;
  const p = rt.player.u.pos;
  // 11/29 クラウド山崎の持ち主（K175）：十二〜二十五 m の声は使番に回り、届く時に「目の前にいる」（二十五 m 内）で捨てられ、誰にも届かなかった。
  //   戦ごとに直に聞こえる遠さを広げられる（speechNear・既定は十二 m のまま）
  if (Math.hypot(from.pos.x - p.x, from.pos.z - p.z) <= (rt.def.speechNear || 12)) return false;
  // 足軽へ遠い武将の独り言を使番で届けない戦（桶狭間など）。聞こえない声は捨てる。
  if (rt.def.noAllyReports) return true;
  const report = relayWords(sp, text);
  if (!report || heardRecently(rt, text)) return true;
  const pending = rt._pendingWords || (rt._pendingWords = new Map()), key = sp + ':' + text;
  if (rt.t - (pending.get(key) ?? -Infinity) < 25) return true;
  const t0 = rt.t;
  pending.set(key, t0);
  sendOrder(rt, from, rt.player.u, { id: 'word', apply: () => {
    pending.delete(key);
    // 話した人が今は目の前にいる・古くなった・もう聞いた、のどれかなら運ばない。
    if (rt.over || !from.alive || !battleSpeechAllowed(rt, sp, text, from) || rt.t - t0 > 25 || heardRecently(rt, text) || (from.alive && Math.hypot(from.pos.x - rt.player.u.pos.x, from.pos.z - rt.player.u.pos.z) <= 25)) return;
    noteHeard(rt, text);
    rt.say('使番', report, dur);
  } }, { team: 0, faction: from.group?.faction, name: '自分の隊', onLost: () => pending.delete(key) });
  return true;
}

// 下知の札も届くまでは見せない。済んだ任務や新しい下知を古い使番で戻さない。
export function relayObjective(rt, id, text, kind) {
  if (!rt._issuingOrders || !rt.ready || rt.over || rt.G.lord || rt.def.dojo || rt.def.town || !['main', 'order'].includes(kind)) return null;
  const from = source(rt);
  if (!from || Math.hypot(from.pos.x - rt.player.u.pos.x, from.pos.z - rt.player.u.pos.z) <= 12) return null;
  const list = rt.orderObjectives || (rt.orderObjectives = new Map());
  const old = list.get(id);
  if (old?.text === text) return old;
  const o = { id, text, kind, state: '', progress: '', t: rt.t };
  list.set(id, o);
  sendOrder(rt, from, rt.player.u, { id: 'task', apply: () => {
    if (list.get(id) !== o || o.state) return;
    const n = rt.obj(id, text, kind, true);
    n.progress = o.progress;
    rt.say('使番', `殿の下知にござる。「${text}」`);
  } }, { team: 0, faction: from.group?.faction, name: '自分の隊' });
  return o;
}

// 12/11 改修07 t45：戦ごとの段取り（def.update＋使番の判定）の一コマの ms。直近 256 コマの中央・p95・最大（battle.js が入れる）
export function scriptStats(rt) {
  const SM = rt?._scriptMs, n = Math.min(256, rt?._scriptMsN | 0);
  if (!SM || !n) return null;
  const a = Array.from(SM.subarray(0, n)).sort((x, y) => x - y);
  return { n, med: a[n >> 1], p95: a[Math.min(n - 1, Math.floor(n * 0.95))], max: a[n - 1] };
}
