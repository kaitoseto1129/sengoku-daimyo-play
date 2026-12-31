// 段2「出世と国づくり」の入口：城下の札「知行」と、戦の始め・終わりの効き目を三つの柱に配る。
// このファイルは係A（内政と知行）だけが直す。中身は domain.js（A）・retainers.js（B）・diplomacy.js（C）に持たせる。
import { scenarioKey, RANKS, BATTLES } from './state.js';
import { kumiNin, SAIDAI } from './kumi_nin.js';
import * as DM from './domain.js';
import * as RT from './retainers.js';
import * as DP from './gaiko.js';
import { hyojoBattle } from './hyojo.js';
import { nagayaBattle, nagayaAfter, nagayaHtml, nagayaBind, nagayaOn } from './nagaya.js';
import { chigyoEntry, chigyoBind, chigyoBattle, chigyoAfter, chigyoReady, chigyoPreview } from './chigyo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 画面を作り直すたびに <style> を出さず、一度だけ head へ入れる
function cssOnce(id, css) {
  if (typeof document !== 'undefined' && !document.getElementById(id)) { const st = document.createElement('style'); st.id = id; st.textContent = css; document.head.appendChild(st); }
  return '';
}


export const REALM_ICON = '<svg viewBox="0 0 24 24"><path d="M4 20 V10 L12 4 L20 10 V20 Z"/><path d="M9 20 V13 H15 V20"/><path d="M6 20 H18"/></svg>';

const on = (G) => G && !G.lord && !G.practice && scenarioKey() === 'oda';

const safe = (f) => { try { f(); } catch (e) { console.error('realm', e); } };

// battle.js が makeTomo の後に呼ぶ
export function realmBattle(rt) {
  if (!on(rt.G) || rt.def.dojo || rt.def.mapCastle) return;
  rt.realm = {};
  const nx = DP.dipOf(rt.G).next;
  rt.realm.dip = nx && nx.battle === rt.index ? nx : null;
  safe(() => DM.domainBattle(rt));
  safe(() => RT.keraiBattle(rt));
  safe(() => DP.diploBattle(rt));
  safe(() => nagayaBattle(rt));
  if (rt.game?.earlyHush) rt.earlyHyojo = () => safe(() => hyojoBattle(rt));   // K1360：前倒しで組む時は、選んだ支度を『出陣』の時に効かせる（main.js earlyOpen）
  else safe(() => hyojoBattle(rt));
  safe(() => chigyoBattle(rt));
  safe(() => realmShow(rt));
}

// 城下で選んだ事が、この戦のどこに出たかを札と台詞で見せる
function realmShow(rt) {
  const R = rt.realm, parts = [];
  if (R.heiN) parts.push(`内政の手勢${R.heiN}人（鉄砲${R.gunN || 0}挺・調練＋${R.train || 0}％）`);
  if (R.food) parts.push(`兵糧${R.food}石で${R.fedN}人を養った`);
  if (R.tsukuroi) parts.push('繕った具足');
  const ks = R.keraiUnits || [];
  for (const { k } of ks.slice(0, 2)) parts.push(`家臣 ${k.name}`);
  if (R.dip) parts.push(R.dip.kind === 'turn' ? '内通の使者' : R.dip.kind === 'aid' ? '援軍の約束' : R.dip.gaiko ? '使者の知らせで戦支度' : R.dip.gift ? '敵への贈り物' : '使者の供');
  if (!parts.length) return;
  rt.after(2.5, () => { if (!rt.over) rt.obj('realm', `城下の備え：${parts.join('・')}`, 'side'); });
  rt.after(50, () => rt.objRemove('realm'));
  const tomo = ks.find((x) => x.k.role === 'tomo');
  if (tomo) rt.after(5, () => { if (!rt.over && tomo.u.alive) rt.say(tomo.k.name, '殿のおそば、離れませぬ', 3); });
  const first = ks[0];
  if (first) {
    rt.after(40, () => {
      if (rt.over || !first.u.alive) return;
      const w = first.u.kills ? `${first.u.kills}人討ち取った。まだまだ` : '手前もここに。殿、ご無事で';
      rt.say(first.k.name, w, 3);
    });
  }
  if (R.dip && R.dip.kind === 'turn') rt.after(12, () => { if (!rt.over) rt.say('使者', '内通の返事は、戦の半ばで分かりまする', 3); });
}

// 知行の支度（城下で今なにをすればよいか）。k：内政 dom・家臣 kerai・外交 dip
export function realmTodo(G) {
  if (!on(G)) return [];
  const rank = G.rank || 0;
  const L = [];
  L.push({ k: 'dom', n: '内政', done: !DM.domainWork(G).left, can: DM.domainReady(G) || chigyoReady(G),
    hint: '出陣までに一つ選ぶ', lock: DM.domainWork(G).left && !DM.domainReady(G) && !chigyoReady(G) ? '内政の銭が足りない。選ばずに出陣できる' : '' });
  if (RT.KERAI_CAP[rank]) {
    const alive = RT.keraiOf(G).filter((k) => k.alive);
    const noRole = alive.find((k) => !k.role);
    const acts = RT.actionCards(G).length > 0;
    L.push({ k: 'kerai', n: '家臣', done: G.keraiAt === G.battle || (!acts && alive.length > 0), can: acts || !!noRole,
      hint: noRole ? `${noRole.name}の役目を決める` : alive.length ? '' : '召し抱える' });
    if (noRole && L[1].done) L[1].done = false;
  } else L.push({ k: 'kerai', n: '家臣', lock: `${RANKS[1].name}から` });
  const P = DP.dipOf(G);
  const dc = DP.diploCards(G);
  L.push({ k: 'dip', n: '外交', done: P.at === G.battle, can: dc.length > 0, lock: P.at !== G.battle && !dc.length ? (rank <= 1 ? '今は使者の用が無い' : '今できる事は無い') : '' });
  for (const t of L) if (!t.done && !t.lock && !t.can) t.lock = '今できる事は無い';
  return L;
}
export function realmLeft(G) { return realmTodo(G).filter((t) => !t.done && !t.lock); }

// 次の戦に出る物（城下の選びの効き目）
export function realmPreview(G) {
  if (!on(G)) return [];
  const L = [];
  const sq = kumiNin(G);
  if (sq) L.push(`預かる組 ${SAIDAI}${sq}人`);
  const D = DM.domOf(G);
  L.push(...DM.domainPreview(G).split('\n'));
  const village = chigyoPreview(G);
  if (village) L.push(village);
  if (D.hei) L.push('戦場が混む時は、入れる手勢だけ出る');
  for (const k of RT.keraiOf(G)) if (k.alive && k.role) L.push(`${k.name}：${(RT.ROLES[k.role] || {}).name || ''}（忠義${k.loy}${k.loy < 50 ? '・不満あり' : ''}）`);
  const nx = DP.dipOf(G).next;
  if (nx && nx.battle === G.battle) {
    const bi = BATTLES[G.battle];
    L.push(nx.gaiko ? `${DP.houseName(nx.house)}への使者：${nx.note} 気力の上限＋${nx.prep}％` : nx.kind === 'turn' ? `${(bi && DP.TURN_OF[bi.id]) || '敵の国衆'}へ内通の使者（通れば敵の一隊が退く。失敗すると仲が下がる）` : nx.kind === 'aid' ? `${DP.houseName(nx.house)}の援軍を約束した（兵が多い戦では後方に控える）` : nx.gift ? '贈り物で敵の一隊の士気が下がる' : `${DP.houseName(nx.house)}への使者の供`);
  }
  return L;
}

// 城下の入口（上官の札）に出す、知行の支度の一覧
export function realmBossHtml(G) {
  const T = realmTodo(G);
  if (!T.length) return '';
  const left = T.filter((t) => !t.done && !t.lock);
  const pv = realmPreview(G);
  const row = (t) => `<li class="${t.done ? 'ok' : t.lock ? 'lk' : 'td'}"><em>${t.done ? '済' : t.lock ? '－' : 'まだ'}</em><b>${esc(t.n)}</b>${t.lock ? `<span>${esc(t.lock)}</span>` : t.hint && !t.done ? `<span>${esc(t.hint)}</span>` : ''}</li>`;
  return `<div class="rb" role="group" aria-label="知行の支度">${cssOnce('realm-rb-css', `
.rb{margin:12px 0;padding:10px 12px;border:1px solid rgba(var(--iro-kin-c,194,162,90),.45);border-radius:8px;background:rgba(var(--iro-kin-c,194,162,90),.07)}
.rb small{display:block;font-size:12px;color:var(--kin);letter-spacing:.15em;margin-bottom:6px}
.rb ul{list-style:none;margin:0 0 8px;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px}
.rb li{font-size:14px;color:var(--washi-dim)}
.rb li em{font-style:normal;font-size:12px;border:1px solid currentColor;border-radius:4px;padding:0 4px;margin-right:4px}
.rb li.td{color:var(--washi)} .rb li.td em{color:var(--kin)} .rb li.ok em{color:var(--iro-moegi-2,#9cc28a)} .rb li.lk{color:var(--washi-faint)}
.rb li span{margin-left:4px;font-size:13px}
.rb .rb-one{font-size:16px;color:var(--washi);margin:0 0 6px}.rb .rb-one b{color:var(--kin)}
.rb p{font-size:13px;color:var(--washi-dim);margin:0 0 8px}
.rb .btn{min-height:44px;margin:4px 8px 4px 0}
`)}<small>知行の支度（次の戦に出る）</small><p class="rb-one">${left.length ? `<b>いまの一手：${esc(left[0].n)}</b>${left[0].hint ? `　${esc(left[0].hint)}` : ''}` : '<b>支度は済んだ。出陣できる</b>'}</p><ul>${T.map(row).join('')}</ul>${pv.length ? `<p>次の戦：${pv.map(esc).join('・')}</p>` : ''}${nagayaOn(G) ? '<button class="btn small" data-tab="nagaya">長屋で仲間に会う</button> ' : ''}${left.length ? `<button class="btn small" data-tab="realm">屋敷で${esc(left[0].n)}を選ぶ</button>` : ''}</div>`;
}

// main.js が settle の直後に呼ぶ
export function realmAfter(G, r, b, i) {
  if (!on(G)) return;
  r.realmLines = [];
  safe(() => nagayaAfter(G, r, b));
  const groups = {};
  for (const [key, after] of [['land', DM.domainAfter], ['kerai', RT.keraiAfter], ['dip', DP.diploAfter]]) {
    const start = r.realmLines.length;
    safe(() => after(G, r, b, i));
    if (key === 'land') safe(() => chigyoAfter(G, r, b, i));
    groups[key] = r.realmLines.slice(start);
  }
  // 全文は一戦分だけ保存し、生死と出奔を入口で先に読む。
  const important = r.realmLines.filter((line) => /討死|出奔/.test(line));
  G.realmLog = { at: G.battle, lines: [...important, ...r.realmLines.filter((line) => !/討死|出奔/.test(line))], groups };
  safe(() => recordDeeds(G, r, i));
}

// 武功帳：手柄になった一行だけを、戦ごとに残す（多くても二十戦分）。城下の知行の札で読み返せる
const DEED_RE = /討ち取った|寝返|調略が実り|加わらな|討死|出奔|加増|賜った|知行が|二つ名|援軍.*が加勢|仲が深まった|弱み|手柄で育った|が上がった/;
function recordDeeds(G, r, i) {
  const lines = (r.realmLines || []).filter((l) => DEED_RE.test(l));
  const growth = lines.find((l) => /手柄で育った|が上がった/.test(l));
  const L = (growth ? [growth, ...lines.filter((l) => l !== growth)] : lines).slice(0, 3);
  if (r.promoted && RANKS[r.rankAfter]) L.unshift(`${RANKS[r.rankAfter].name}に取り立てられた`);
  if (!L.length) return;
  const bi = BATTLES[i];
  const list = G.deeds || (G.deeds = []);
  list.push({ n: (bi && bi.name) || '戦', lines: L.slice(0, 3) });
  while (list.length > 20) list.shift();
}
// 出世で開く事（次の身分になると、何ができるか）
const UNLOCK = ['郎党を一人召し抱えられる', '知行30石を賜り、田を開く・兵を集める・使者を務める事ができる', '知行60石になり、市・鉄砲鍛冶・調練・贈り物を選べる', '知行100石になり、手勢は十人まで。同盟の話・婚姻の仲立ちができる'];
function upHint(G) {
  const nx = RANKS[(G.rank || 0) + 1];
  if (!nx || !UNLOCK[G.rank || 0]) return '';
  return `<p class="realm-up">次の身分「${nx.name}」になると：${UNLOCK[G.rank || 0]}</p>`;
}
function deedsHtml(G) {
  const d = (G.deeds || []).slice(-4).reverse();
  if (!d.length) return '';
  return `<details class="realm-deeds"><summary>武功帳（これまでの手柄）</summary><ul>${d.map((x) => `<li><b>${esc(x.n)}</b>　${x.lines.map(esc).join('・')}</li>`).join('')}</ul></details>`;
}

// screens.js の城下「知行」札
export function realmHtml(G) {
  const log = (G.realmLog && G.realmLog.lines) || [];
  const groups = G.realmLog?.groups;
  const summary = groups ? [['land', '土地'], ['kerai', '家臣'], ['dip', '外交']].map(([key, label]) => {
    const lines = groups[key] || [];
    return `${label}：${lines.find((l) => /討死|出奔|扶持が払えず/.test(l)) || lines.find((l) => /加増|賜った|知行が/.test(l)) || lines.find((l) => /年貢/.test(l)) || lines[0] || '目立った変化なし'}${lines.length > 1 ? `（ほか${lines.length - 1}件）` : ''}`;
  }) : log.slice(0, 3);
  const top = log.length ? `<div class="realm-log"><p class="note">前の戦の後</p><ul>${summary.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><details><summary class="btn small">引き上げの控えをすべて読む</summary><ul>${log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details></div>` : '';
  const T = realmTodo(G), left = T.filter((t) => !t.done && !t.lock), pv = realmPreview(G);
  const guide = `<div class="realm-go" role="note"><b>${left.length ? `いまの一手：${esc(left[0].n)}${left[0].hint ? '・' + esc(left[0].hint) : ''}` : '支度は済んだ。上官の所から出陣できる'}</b><span>選ばずに出陣してもよい。内政・家臣・外交を一つずつ。家臣の役目は何度でも変えられる。</span>${pv.length ? `<span>次の戦：${pv.map(esc).join('・')}</span>` : ''}</div>`;
  return `<div class="realm">${cssOnce('realm-css', `
.realm-go{margin-bottom:10px;padding:8px 10px;border-left:3px solid var(--kin);background:rgba(var(--iro-kin-c,194,162,90),.08)}
.realm-go b{display:block;font-size:15px;color:var(--washi)}
.realm-go span{display:block;font-size:13px;color:var(--washi-dim);margin-top:2px}
.realm-log{margin-bottom:10px}
.realm-log ul{margin:4px 0 8px;padding-left:18px;font-size:15px;line-height:1.7;color:var(--washi-dim)}
.realm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px}
@media(max-width:960px){.realm-grid{grid-template-columns:minmax(0,1fr)}}
.realm-h{font-size:20px;color:var(--kin);margin:0 0 6px}
.realm-up{margin:0 0 10px;font-size:13px;color:var(--washi-dim)}
.realm-deeds{margin:10px 0 0;font-size:13px;color:var(--washi-dim)}
.realm-deeds summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--kin)}
.realm-deeds ul{margin:0;padding-left:18px}.realm-deeds li{margin-bottom:4px}
`)}${chigyoEntry(G)}${nagayaHtml(G)}${top}${guide}${upHint(G)}<div class="realm-grid">${DM.domainHtml(G)}${RT.keraiHtml(G)}${DP.diploHtml(G)}</div>${deedsHtml(G)}</div>`;
}

export function realmBind(G, done, confirm) {
  chigyoBind(G, done, confirm);
  nagayaBind(G, done);
  DM.domainBind(G, done, confirm);
  RT.keraiBind(G, done, confirm);
  DP.diploBind(G, done, confirm);
}
