// 出来事の字幕だけを運ぶ。勝敗・任務・戦の時計は待たせない。
import { sightPoint } from './battle_sight.js';
import { sendOrder } from './denrei.js';
import { weatherSees } from './weather_gameplay.js';
import { smokeDepth } from './wind_smoke.js';
function witnessed(rt, u, at) {
  const a = u.pos, ay = a.y + 1.6, by = (at.y ?? rt.world.heightAt(at.x, at.z)) + 1.6;
  if (rt.army.wallBetween(a, 0, at) || !weatherSees(rt.world, a, at) || smokeDepth(rt.world, a, at, ay, by) > 0.45) return false;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    if (rt.world.heightAt(a.x + (at.x - a.x) * t, a.z + (at.z - a.z) * t) > ay + (by - ay) * t - 0.3) return false;
  }
  return true;
}
const FACT = /討死(?=！|!|。|、|$|した)|討たれた|討ち取った|倒れた|崩れた|全滅(?=した|！|!|。|$)|退いた|逃げ戻|人を倒した/;
export function roughPeople(text) {
  return String(text ?? '').replace(/戦功\s*[+＋-]?\d+/g, '働き').replace(/[（(](残り|あと)\d+人[）)]/g, '').replace(/(残り|あと)\d+人/g, '残る者').replace(/\d+人を倒した/g, '敵を倒したようだ');
}
// 同じ文の出所と見届け役は四分の一秒だけ覚える。伝令の発送・届いた時の処理は毎回通す。
const sourceCache = new WeakMap();
function noticeSource(rt, text) {
  let table = sourceCache.get(rt);
  if (!table) {
    table = { rows: Array.from({ length: 64 }, () => ({ t: -Infinity })), next: 0 };
    sourceCache.set(rt, table);
  }
  for (const c of table.rows) if (c.text === text && rt.t >= c.t && rt.t - c.t < 0.25 &&
      (!c.witness || c.witness.alive && !c.witness.gone && !c.witness.fleeing)) return c;
  const c = table.rows[table.next]; table.next = (table.next + 1) % 64;
  c.text = text; c.t = rt.t; c.found = false; c.seen = false; c.witness = null;
  let at = rt._noticeAt;
  if (!at) for (const u of rt.army.units) if (u.name && text.includes(u.name)) { at = u.pos; break; }
  if (!at) for (const g of rt.army.groups) if (g.name && text.includes(g.name)) { at = g.center(); break; }
  // 場所が特定できない声を、足元にいる架空の兵の証言にしない。
  if (!at) return c;
  c.found = true;
  c.seen = sightPoint(rt, at);
  if (c.seen) return c;
  let witness = null, best = 24;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== rt.player.u.team || u.isPlayer || u.civ || u.fleeing || u.isRunner) continue;
    const d = Math.hypot(u.pos.x - at.x, u.pos.z - at.z);
    if (d < best && witnessed(rt, u, at)) { witness = u; best = d; }
  }
  c.witness = witness;
  return c;
}
export function relayNotice(rt, speaker, text, deliver) {
  if (!rt.ready || rt.over || rt.def.dojo || rt.def.town || rt._deliveredNotice || !FACT.test(text)) return false;
  if (heardRecently(rt, text)) return true;
  // 使番・物見・語りの声は、それ自体が運ばれてきた知らせ。見届け役を探さずにそのまま出す（筋書きの討死の知らせが消えていた。cloud_ev3 の残り）
  if (speaker && /^(使番|物見|語り|伝令|早馬)/.test(speaker)) return false;
  const source = noticeSource(rt, text);
  // 場所の分からない知らせ（筋書きの語り）は、架空の兵の証言にせず、そのまま出す
  if (!source.found) return false;
  if (source.seen) return false;
  const witness = source.witness;
  const pending = rt._pendingNews || (rt._pendingNews = new Map()), key = norm(text);
  if (rt.t - (pending.get(key) ?? -Infinity) < 40) return true;
  const t0 = rt.t;
  // 見届けた味方がそばにいない時も捨てない：使番が少し遅れて運ぶ（討死・崩れの知らせが出ない時があった）
  if (!witness) {
    pending.set(key, t0);
    rt.after(4, () => {
      pending.delete(key);
      if (rt.over || heardRecently(rt, text, 30)) return;
      (rt.heardNotices || (rt.heardNotices = new Set())).add(text);
      rt._deliveredNotice = true;
      try { deliver(); } finally { rt._deliveredNotice = false; }
    });
    return true;
  }
  if (witness) { pending.set(key, t0); sendOrder(rt, witness, rt.player.u, { id: 'news', apply: () => {
    pending.delete(key);
    if (rt.over) return;
    if (heardRecently(rt, text, 30) || rt.t - t0 > 40) return;
    (rt.heardNotices || (rt.heardNotices = new Set())).add(text);
    rt._deliveredNotice = true;
    try { deliver(); } finally { rt._deliveredNotice = false; }
  } }, { team: rt.player.u.team, faction: witness.group?.faction, name: '出来事の知らせ', onLost: () => pending.delete(key) }); }
  return true;
}

// 任務の条件はそのまま動かし、遠い出来事の説明だけを札から外す。
const NOTICE_C = { x: 0, z: 0 };
export function noticeText(rt, text) {
  text = roughPeople(text);
  if (!FACT.test(text) || rt.over || rt.def.dojo || rt.def.town || text.startsWith('使番「') || rt.heardNotices?.has(text)) return text;
  return text.replace(/[^。！!\n]+[。！!]?/g, (line) => {
    if (!FACT.test(line)) return line;
    // 12/01 K738 stall_kick 係 Mac（三方ヶ原 alloc_prof の上位 notice_source.js:88）：番号読み・隊の中心は置き場へ書く（同じ順・同じ答え）
    for (let i = 0, U = rt.army.units; i < U.length; i++) { const u = U[i]; if (u.name && line.includes(u.name) && sightPoint(rt, u.pos)) return line; }
    for (let i = 0, G = rt.army.groups; i < G.length; i++) { const g = G[i]; if (g.name && line.includes(g.name) && sightPoint(rt, g.center(NOTICE_C))) return line; }
    // 一文に下知もある時は、その行動を落とさない。
    const command = line.match(/[^。！!]*(?:退け|戻れ|守れ|集めよ|進め|押せ|待て|下がれ)[。！!]?/);
    if (command) return command[0].replace(/^.*(?:、|。)/, '');
    return '遠くの様子は分からぬ。';
  }).replace(/(遠くの様子は分からぬ。)+/g, '$1').replace(/。。+/g, '。');   // 句点を重ねない（11/8 根白坂 五4）
}

// 目の前で聞いた台詞・知らせを、使番が後から運び直さない。
// 「〇〇討ち取ったり」「〇〇が討たれた」「〇〇、討死」は同じ知らせとみなす（見出しの後に使番が遅れて運ばない。11/6 鴫野の頼み）
const norm = (t) => String(t).replace(/^[^「\n]{1,30}殿より。[「『]([\s\S]+)[」』]$/, '$1').replace(/^[^「\n]{1,30}「([\s\S]+)」$/, '$1').replace(/[\s、。！!？?]+/g, '')
  .replace(/(?:を?討ち取ったり|が討たれた|討死(?:した|いたした)?)$/, '討死');
export function noteHeard(rt, text) {
  { const N = rt._saidN || (rt._saidN = new Map()), k = norm(text), o = N.get(k); if (o) { o.n++; o.t = rt.t; } else if (N.size < 400) N.set(k, { n: 1, t: rt.t }); }
  const m = rt._heardAt || (rt._heardAt = new Map());
  if (m.size > 60) for (const [k, t] of m) if (rt.t - t > 90) m.delete(k);
  m.set(norm(text), rt.t);
}
export function heardRecently(rt, text, sec = 60) {
  const t = rt._heardAt?.get(norm(text));
  return t !== undefined && rt.t - t < sec;
}

// 12/29 K1756-49（文句表 1-5-9「同じ台詞の繰り返し」・紙 docs/specs/k1756_m1_1229.md）：同じ文の門は「前から二十秒」だけで何度目かを見ず、「今だ、進め！」が一戦に何度も通った。
//   台詞が必ず通る battle.js の say の一か所で、同じ文は二度目まで九十秒あけ、一戦に二度まで（四分・十分あける版では十三分の戦で三度目が残った）。案内は任務の札が持つ。?k1756s=0 で前（二十秒）
const K1756S = !/[?&]k1756s=0(&|$)/.test(globalThis.location?.search || '');
export function saidEnough(rt, text) {
  if (!K1756S) return heardRecently(rt, text, 20);
  const o = rt._saidN?.get(norm(text));
  return !!o && (o.n >= 2 || rt.t - o.t < 90);
}

// 首の証を持っている時だけ案内する。任務の最中に首取りを催促しない。
export function headNoticeAllowed(rt) {
  return !!rt && (rt.meritBagCount || 0) > 0 && !rt.def.uchisute && !rt.def.noHead && !rt.def.dojo && !rt.def.town && !rt.def.headBlocked?.(rt) && rt.t >= 60;
}

// 時間ではなく、用向きが解けるまで一度だけ。台詞・短い知らせで同じ覚え書きを使う。
export function noticeReason(text) {
  if (/証がない|袋はいっぱい|証人がいなければ/.test(text)) return 'proof';
  if (/敵は遠い。前へ出るぞ/.test(text)) return 'far';
  if (/逃げろ|ここから逃げろ|槍を捨てて逃げ/.test(text)) return text.startsWith('味方') ? 'allyFlee' : 'enemyFlee';
  return '';
}
export function refreshNoticeReasons(rt) {
  if (!rt?.player?.u || !rt.army) return;
  const seen = rt._reasonSeen;
  if (!seen?.size) return;
  const team = rt.player.u.team;
  for (const reason of seen) {
    let active = false;
    if (reason === 'proof') active = headNoticeAllowed(rt) && (rt.meritKills || []).some((r) => !r.head && !r.foe.gone && !r.witnesses.some((u) => u.alive && !u.fled && !u.fleeing));
    else if (reason === 'far') active = (rt.squadGroups || []).some((g) => g.count > 0 && g.order === 'move' && g.onArrive);
    else active = rt.army.units.some((u) => u.alive && (u.fleeing || u.group?.routed) && (reason === 'allyFlee' ? u.team === team : u.team !== team) && rt.distTo(u.pos) < 40);
    if (!active) seen.delete(reason);
  }
}
