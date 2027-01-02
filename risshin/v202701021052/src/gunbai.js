// 軍配の図：信長（大将）が戦場の味方の全部の隊を動かす地図（M で開く。開いている間は時がゆっくり流れる）
// ・味方の全部の隊（本物の兵の隊と、遠くの軽い大軍）を札で並べる：家紋・大将名・兵数・士気・いまの下知
// ・一つでも幾つでも選んで（ドラッグで囲む・Shift で足す・A で全部）、進め・攻めよ・待て・退け・槍衾・撃ち方
//   右押しでも：敵の上なら「攻めよ」、何も無い所なら「進め」（Total War のように）
// ・命じた隊へは使番が走り、遠いほど遅れて動く。本物の兵の隊は g.order・g.dest、軽い大軍は world.js の follow・halt で動かし、
//   敵の軽い大軍に取り付いたら world.addClash（軽い大軍どうしの合戦）に替える
// ・見えている敵（自分や味方の隊の近く）だけを描く。全軍の兵力・士気の合計も出す
// 戦の定義の流れ（台詞・任務）は変えない。行軍中（g.order === 'path'）の隊は、着くまで下知を受けない
import { K1843 } from './k1843_daimyo.js';
import * as THREE from 'three';
import { mapPeers, drawPeerArrow, drawPeerEdge } from './coop_map_marks.js';   // 12/18 二人プレイの相手の印
import { GENERALS } from './units.js';
import { ORDER_NAME } from './player.js';
import { drawMon } from './textures.js';
import { sfx } from './audio.js';
import { BATTLES } from './state.js';
import { sightRef, numberHint } from './battle_sight.js';
import { groupMen, armyMen, menHint, sideMen, fitMen } from './sonae_men.js';
import { sendOrder } from './denrei.js';
import { canonical, S } from './settings.js';
import { missionTarget } from './mission_pin.js';
import { cmdTier } from './command_rank.js';
import { k1834OwnOnly } from './k1834_dekiru.js';   // K1834：全軍を動かす地図は大名から
import { rosterOf } from './bushou_roster.js';
import { ZUKAN_ROWS } from './zukan_people.js';
const NO_MAP_NOTES = Object.freeze([]);
const K1214DEST = typeof location === 'undefined' || !/[?&]k1214dest=0/.test(location.search);

const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 家紋の鍵 → 家の名
const CLAN = { oda: '織田', eiraku: '織田', tokugawa: '徳川', onri: '徳川', okubo: '徳川', okudaira: '奥平', katabami: '徳川', takeda: '武田', furin: '武田', akazonae: '武田', imagawa: '今川', saito: '斎藤', azai: '浅井', asakura: '朝倉', inaba: '稲葉', hikyaku: '延暦寺' };
// 敵の家紋（b_nagashinojo.js の見分け方に合わせる）
const ENEMY_MON = new Set(['takeda', 'akazonae', 'furin', 'imagawa', 'saito', 'azai', 'asakura', 'otani', 'ishida', 'shimazu', 'toyotomi', 'ukita', 'sanada', 'konishi', 'chosokabe', 'hikyaku', 'maru', 'namu', 'yatagarasu', 'sagarifuji', 'miyoshi', 'rokkaku', 'uesugi', 'mori']);
const FAC_MON = { oda: 'oda', tokugawa: 'tokugawa', takeda: 'takeda', akazonae: 'akazonae', imagawa: 'imagawa', saito: 'saito' };
const KIND_NAME = { spear: '槍の備', gun: '鉄砲の備', bow: '弓の備', cavalry: '騎馬の備', honjin: '本陣', mixed: '備' };
const SQUAD_NAME = { spear: '長柄', gun: '鉄砲', bow: '弓', cavalry: '馬廻・母衣衆' };
// 遠くの味方の大軍に名を付ける（その戦に居た将。本物の兵の隊の名と重ならない者から順に）
const FAR_NAMES = {
  okehazama: { oda: ['佐久間信盛', '柴田勝家', '丹羽長秀', '池田恒興', '森可成', '佐々成政'] },
  kanegasaki: { oda: ['柴田勝家', '丹羽長秀', '佐久間信盛', '森可成', '坂井政尚', '蜂屋頼隆'], tokugawa: ['徳川家康'] },
  anegawa: { oda: ['柴田勝家', '佐久間信盛', '丹羽長秀', '蜂屋頼隆', '市橋長利', '氏家直元', '安藤守就', '中川重政'], tokugawa: ['徳川家康', '榊原康政', '本多忠勝', '酒井忠次'] },
  hieizan: { oda: ['柴田勝家', '丹羽長秀', '木下秀吉', '中川重政', '蜂屋頼隆', '稲葉一鉄'] },
  shitaragahara: { oda: ['佐久間信盛', '滝川一益', '羽柴秀吉', '丹羽長秀', '柴田勝家', '織田信忠', '前田利家'], tokugawa: ['徳川家康', '石川数正', '本多忠勝', '榊原康政', '鳥居元忠', '平岩親吉'] },
  _: { oda: ['柴田勝家', '丹羽長秀', '佐久間信盛', '滝川一益', '羽柴秀吉', '池田恒興'], tokugawa: ['酒井忠次', '石川数正', '本多忠勝', '榊原康政'] },
};

// 下知の釦（字は二字まで。絵でも分かるように）
export const ORDERS = [
  { id: 'move', label: '進め', key: '1', note: '地図で行き先を押す', ic: '<path d="M4 12h13M12 6l6 6-6 6"/>' },
  { id: 'attack', label: '攻めよ', key: '2', note: '地図で敵の隊を押す', ic: '<path d="M5 19 18 6M15 5l4-1-1 4M19 19 6 6M9 5 5 4l1 4"/>' },
  { id: 'hold', label: '待て', key: '3', note: 'その場で踏みとどまる', ic: '<path d="M7 21V4M7 5h10l-3 4 3 4H7"/>' },
  { id: 'retreat', label: '退け', key: '4', note: '敵から離れて立て直す', ic: '<path d="M20 12H7M12 6l-6 6 6 6"/>' },
  { id: 'form', label: '構え', key: '5', note: '陣形を選ぶ', ic: '<rect x="4" y="5" width="4" height="4"/><rect x="10" y="5" width="4" height="4"/><rect x="16" y="5" width="4" height="4"/><rect x="4" y="13" width="4" height="4"/><rect x="10" y="13" width="4" height="4"/><rect x="16" y="13" width="4" height="4"/>' },
  { id: 'fire', label: '撃て', key: '6', note: '鉄砲・弓の射撃／やめ', ic: '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>' },
  // 束6（61 章：備単位命令）。備（sonae.js）を持つ隊だけに効く：どれも sendOrder（使番）→ sonae.order（侍大将の有無でさらに遅れる）
  { id: 'charge', label: '突撃', key: '7', note: '構わず敵へ攻め込む', ic: '<path d="M4 20 18 6M13 5l6-1-1 6"/>' },
  { id: 'defend', label: '防御', key: '8', note: '槍を揃えてその場を固める', ic: '<path d="M4 16h16M6 16l2.5-9M11 16l1-9M16 16l2.5-9"/>' },
  { id: 'rally', label: '集結', key: '9', note: '大将の元へ集まれ', ic: '<circle cx="12" cy="12" r="3"/><path d="M4 4l4 4M20 4l-4 4M4 20l4-4M20 20l-4-4"/>' },
  { id: 'flank', label: '側面を突け', key: '0', note: '敵の脇を突く', ic: '<path d="M4 6h16M4 18h16M15 10l5 2-5 2"/>' },
  { id: 'support', label: '援護', key: '', note: '隣の備を助けに寄る', ic: '<path d="M12 21s-7-4.35-9-9A5 5 0 0 1 12 6a5 5 0 0 1 9 6c-2 4.65-9 9-9 9z"/>' },
  { id: 'reserve', label: '予備に控え', key: '', note: '下がって後に備える', ic: '<rect x="5" y="10" width="14" height="9"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>' },
];
const SONAE_ORDERS = new Set(['charge', 'defend', 'rally', 'flank', 'support', 'reserve']);
// 構え（陣形）。本物の兵の隊だけが組み替えられる
export const FORMS = [
  { f: 'line', label: '横隊', note: '横に広く並ぶ。ふだんの形', ic: '<path d="M3 10h18M3 14h18"/>' },
  { f: 'dense', label: '密集', note: '固まって進む。門を破る勢いが強いが、矢玉に弱い', ic: '<rect x="5" y="5" width="6" height="6"/><rect x="13" y="5" width="6" height="6"/><rect x="5" y="13" width="6" height="6"/><rect x="13" y="13" width="6" height="6"/>' },
  { f: 'yari', label: '槍衾', note: '槍を揃えて正面を固める。騎馬に強い', ic: '<path d="M3 16h18M5 16l3-10M10 16l3-10M15 16l3-10"/>' },
  { f: 'column', label: '縦隊', note: '細長く並ぶ。速く動ける', ic: '<path d="M10 3v18M14 3v18"/>' },
  { f: 'loose', label: '散開', note: 'ばらけて立つ。矢玉が当たりにくい', ic: '<circle cx="6" cy="7" r="1.6"/><circle cx="14" cy="5" r="1.6"/><circle cx="19" cy="12" r="1.6"/><circle cx="9" cy="14" r="1.6"/><circle cx="16" cy="19" r="1.6"/><circle cx="5" cy="19" r="1.6"/>' },
  { f: 'ring', label: '円陣', note: '輪になって四方を守る。囲まれた時に', ic: '<circle cx="12" cy="12" r="7"/>' },
];
export const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// いまの下知を一字で（隊の札の角に出す）
const ORD_CHAR = { move: '進', attack: '攻', hold: '待', retreat: '退', follow: '従', path: '行', yari: '衾', charge: '攻' };

const M = { own: false, ptrs: new Map(), open: false, b: null, el: null, cv: null, sel: new Set(), list: [], pick: null, view: null, drag: null, bg: null, bgKey: '', t: 0, hooks: {}, multi: false, focusBack: null, hover: null, formOpen: false, sideKey: '', cardKey: '', dirty: true, mapKey: '', selectionKey: '' };

export function isGunbaiOpen() { return M.open; }
export function setGunbaiHooks(h) { M.hooks = h || {}; }

// ---------------- 隊を集める ----------------
function monOfGroup(g) {
  for (const u of g.units) {
    if (!u.alive) continue;
    const gen = u.name && GENERALS[u.name.replace(/^.* /, '')];
    if (gen && gen.mon && gen.mon !== 'none') return gen.mon;
  }
  // 武将一人の旗印（sashi:）は家の紋ではないので、隊の家を決めるのに使わない
  const u = g.units.find((x) => x.alive && x.look && x.look.flag && !String(x.look.flag).startsWith('sashi:'));
  return (u && u.look.flag) || FAC_MON[g.faction] || 'oda';
}
function leadOf(g) {
  const u = g.units.find((x) => x.alive && x.name && !x.isSub && (x.type === 'busho' || x.type === 'samurai' || GENERALS[x.name.replace(/^.* /, '')]));
  return u ? u.name : '';
}
function sideOfArmy(b, A) {
  if (A.team !== undefined) return A.team;
  const S = b.def.sides || {};
  A.team = S.b && A.mon === S.b.mon ? 1 : S.a && A.mon === S.a.mon ? 0 : ENEMY_MON.has(A.mon) ? 1 : 0;
  return A.team;
}
const _v = new THREE.Vector3();
function armyCenter(A) {
  A.mesh.updateMatrixWorld();
  _v.set(A.cx + A.off.x, 0, A.cz + A.off.z).applyMatrix4(A.mesh.matrixWorld);
  return { x: _v.x, z: _v.z };
}
// 軽い大軍のうち、動かしてよいもの（陣の人・控え（本物の隊の後ろに付く物）・崩れた物・見えない物は除く）
function armyOk(A) {
  if (!A || !A.mesh || A.people || A.rout || A.clashed || !A.mesh.visible) return false;
  if (!A.lordCmd && (A.followFn || A.gap || A.scripted)) return false;
  return (A.n - (A.took || 0)) > 0;
}

const FJMAP1206 = typeof location === 'undefined' || !/[?&]fjmap1206=0(&|$)/.test(location.search);
export function collect(b) {
  const out = [];
  const P = b.player.u.pos;
  const bid = (BATTLES[b.index] && !b.def.mapCastle && BATTLES[b.index].id) || '_';
  const used = new Set();
  for (const g of b.army.groups) {
    if (!g.count || g === b.player.group || g.isRunner) continue;
    // 足軽大将の小さな軍配：味方は自分の組と預かった隊（g.entrusted）だけ
    // 12/15 kaito（「全体」の地図が「姿なし」で何も出ない・隅の小さな地図には備が出る）：足軽大将の軍配でも、預かっていない味方の備は見るだけ（view＝下知できない）で出す
    const view = M.own && g.team === 0 && !g.isPlayerSquad && !g.entrusted;
    if (!g.units.some((u) => u.alive && u.type !== 'dummy' && !u.noTarget)) continue;
    const c = g.center();
    const lead = leadOf(g);
    if (lead) used.add(lead);
    const name = g.isPlayerSquad ? `旗本・${SQUAD_NAME[g.kind] || '組'}` : g.name || (lead ? `${lead}の隊` : g.team === 0 ? '味方の隊' : '敵の隊');
    // 12/14 kaito 関ヶ原「この『わずか』が良くない」：本物の兵は上限で数人に削られても、その備が表す人数（g.showMen・戦のファイルが付ける）を札に出す。付けない戦は今のまま
    out.push({ o: g, real: true, team: g.team, x: c.x, z: c.z, n: Math.max(g.count, g.showMen || 0), m: Math.max(0, Math.min(100, g.morale ?? 100)), name, lead, mon: monOfGroup(g), routed: !!g.routed, view, order: g.order, sq: !!g.isPlayerSquad, r: Math.max(3, Math.sqrt(g.count) * 1.1) });
  }
  const names = FAR_NAMES[bid] || FAR_NAMES._;
  const idx = { oda: 0, tokugawa: 0 };
  for (const A of b.world.armies || []) {
    if (!armyOk(A)) continue;
    const team = sideOfArmy(b, A);
    const c = armyCenter(A);
    const n = A.n - (A.took || 0);
    let name = A.lordName;
    if (!name && team === 0) {
      const cl = CLAN[A.mon] === '徳川' || A.mon === 'okudaira' ? 'tokugawa' : 'oda';
      const L = names[cl] || [];
      while (idx[cl] < L.length && used.has(L[idx[cl]])) idx[cl]++;
      const nm = L[idx[cl]++];
      if (nm) used.add(nm);
      name = A.lordName = nm ? `${nm}の${A.kind === 'honjin' ? '本陣' : '備'}` : `${CLAN[A.mon] || '味方'}の${KIND_NAME[A.kind] || '備'}`;
    }
    if (!name) name = A.lord ? `${A.lord}の本陣` : `${CLAN[A.mon] || '敵'}の${KIND_NAME[A.kind] || '備'}`;
    out.push({ o: A, real: false, team, x: c.x, z: c.z, n, m: A.lordMorale ?? 100, name, lead: '', mon: A.mon || 'oda', routed: false, view: M.own && team === 0, order: A.lordOrder || (A.tw ? 'move' : 'hold'), sq: false, r: Math.max(6, Math.sqrt(n) * 1.2), face: A.facing });
  }
  // 12/14 kaito「わずかな人数の組が多い」：大将の名の無い組は、同じ側の一番近い名のある将の手として出す（全戦共通）
  for (const e of out) {
    if (!e.real || e.lead || e.sq) continue;
    let best = null, bd = Infinity;
    for (const q of out) {
      if (q === e || q.team !== e.team || !q.real || !q.lead) continue;
      const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2;
      if (d < bd) { bd = d; best = q; }
    }
    if (best) e.name = `${best.lead.replace(/^.* /, '')}の手・${SQUAD_NAME[e.o.kind] || '足軽'}`;
  }
  // 同じ名の隊（鉄砲組が七つなど）は、一・二…と番号を足す
  const KAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const cnt = {};
  for (const e of out) cnt[e.team + e.name] = (cnt[e.team + e.name] || 0) + 1;
  const seenN = {};
  for (const e of out) { const k = e.team + e.name; if (cnt[k] > 1) { seenN[k] = (seenN[k] || 0) + 1; e.name = `${e.name}・${KAN[seenN[k] - 1] || seenN[k]}`; } }
  // 旗本 → 本物の兵の隊 → 遠くの備 の順
  out.sort((a, z) => (z.sq - a.sq) || (z.real - a.real));
  // 使番が届けていない遠くの隊の目を、主君の目と直結しない。
  // 12/06 kaito「布陣図は見えないけど」：名のある備（布陣図の将の隊・本陣）は、見えていなくても陣取りの場と名を出す（?fjmap1206=0 で前）。
  //   見えていない備の数と士気は伏せたまま
  const res = out.map((e) => { e.known = !!sightRef(b, e.o, e); e.named = FJMAP1206 && !e.sq && !!(e.real ? e.o.name : e.o.lord); return e; })
    .filter((e) => e.known || e.named).map((e) => {
      if (e.team !== 0 && !e.named) { e.name = `${CLAN[e.mon] || '敵'}の備`; e.m = 50; }
      else if (e.team !== 0) e.m = 50;
      return e;
    });
  if (GBFJ) for (const e of pendRows(b, res)) res.push(e);
  if (DEPMAP) for (const e of depthRows(b, res)) res.push(e);
  // 札の人数は、その組が背負う備の名目の人数（本物の兵の数ではない。sonae_men.js）
  for (const e of res) e.men = e.sq ? e.n : e.real ? groupMen(b, e.o) : e.ghost ? e.n : armyMen(b, e.o, e.n);
  fitMen(b, res);   // K1843 全戦：札の合計を戦の画面の総勢に収める
  return MERGE1215.has(b.def?.id) ? mergeHouse(res) : BLOCK1215 ? blocks(res) : res;
}
// 12/15 kaito（天王寺の続き・全戦）「地図の札は家ごとの大きな塊で」：敵の本物の隊は、同じ将の手（〇〇の手・足軽・一/二…）・同じ家の名の無い備（本願寺の備…）を
//   160m 内で一つの塊の札にまとめる（数は足し、場所は人数で重み、印の丸は人数に合わせて大きく）。味方は下知の宛て先なので触らない。?blk1215=0 で前
const BLOCK1215 = typeof location === 'undefined' || !/[?&]blk1215=0(&|$)/.test(location.search);
function blocks(res) {
  const out = [], key = (e) => e.team + '|' + baseName(String(e.name).replace(/・(?:足軽|槍|鉄砲|弓|騎馬|侍|組)(?:衆)?$/u, ''));
  for (const e of res) {
    if (e.team === 0 || !e.real || e.sq || e.o?.isLord || e.o?.taisho) { out.push(e); continue; }
    const k = key(e);
    const B = out.find((q) => q._bk === k && Math.hypot(q.x - e.x, q.z - e.z) < 160);
    if (!B) { e._bk = k; e.name = baseName(e.name) || e.name; e._blkG = [e.o]; out.push(e); continue; }
    const n0 = B.n, n1 = e.n, t = n0 + n1 || 1;
    B.x = (B.x * n0 + e.x * n1) / t; B.z = (B.z * n0 + e.z * n1) / t;
    B.n = n0 + n1; B.men = (B.men || 0) + (e.men || 0); B.m = Math.round((B.m * n0 + e.m * n1) / t);
    B.r = Math.max(B.r, e.r, Math.sqrt(B.n) * 1.1); B.known = B.known || e.known; B.routed = B.routed && e.routed;
    B._blkG.push(e.o); if (n1 > n0) { B.o = e.o; B.mon = e.mon; }
  }
  // 同じ将の二重の札（真田信綱・昌輝隊 と 真田信綱の手・足軽）：「〇〇の手」は、〇〇の名を持つ同じ側の札へ 200m 内なら入れる
  for (let i = out.length - 1; i >= 0; i--) {
    const e = out[i], m = e.team !== 0 && e.real && e._blkG && /^(.+?)の手(?:・|$)/u.exec(e.name);
    if (!m) continue;
    const B = out.find((q) => q !== e && q.team === e.team && !q.sq && String(q.name).includes(m[1]) && !/の手(?:・|$)/u.test(q.name) && Math.hypot(q.x - e.x, q.z - e.z) < 200);
    if (!B) continue;
    B.men = (B.men || 0) + (e.men || 0); B.n += e.n; B.r = Math.max(B.r, Math.sqrt(B.n) * 1.1); B.known = B.known || e.known;
    (B._blkG || (B._blkG = [B.o])).push(...e._blkG);
    out.splice(i, 1);
  }
  return out;
}
// 12/15 kaito 関ヶ原の全体の地図「この兵感がしない」（福島の足軽 一〜九・藤堂の足軽 一〜十二が約二百の細かい札に割れる・本多忠勝の隊と備・金森長近の隊と金森・生駒の備が二重）：
//   同じ将の札を一つの塊（人数は足す・場所は人数の重みの中ほど）にまとめる。下知はまとめた札の全部の組へ届く（issue が members を開く）。?gbm=0 で前
const MERGE1215 = typeof location !== 'undefined' && /[?&]gbm=0(&|$)/.test(location.search) ? new Set() : new Set(['k06_sekigahara']);
const famOf = (e) => String(e.lead || e.name || '').replace(/^.* /, '').split('の')[0].split('・')[0].trim();
function mergeHouse(list) {
  const out = [];
  for (const e of list) {
    const f = famOf(e);
    if (e.sq || f.length < 2 || /^(味方|敵)/.test(f)) { out.push(e); continue; }
    const q = out.find((o) => !o.sq && o.team === e.team && o._fam && (o._fam.startsWith(f) || f.startsWith(o._fam)) && (o.real === e.real || !o.real || !e.real));
    if (!q) { e._fam = f; out.push(e); continue; }
    if (!q.members) q.members = [{ ...q }];
    q.members.push(e);
    const m0 = q.men || q.n || 1, m1 = e.men || e.n || 1;
    q.x = (q.x * m0 + e.x * m1) / (m0 + m1); q.z = (q.z * m0 + e.z * m1) / (m0 + m1);
    q.men = m0 + m1; q.n = (q.n || 0) + (e.n || 0); q.r = Math.max(q.r || 6, e.r || 6, Math.min(60, Math.sqrt(q.men) * 0.5));
    if (!q.real && e.real) { q.o = e.o; q.real = true; q.ghost = false; }
    if (f.length > q._fam.length && !q.lead) q._fam = f;
    q.name = `${q.lead || q._fam}の隊`.replace(/^.* /, '');
  }
  return out;
}
// 12/10 クラウドか（renraku 12/09 kaito 関ヶ原「中央にしかない」の続き）：陣立ての表（army_depth・def.depth）の備は軽い兵の束で描くが、大将の名を持たないので
//   軍配の地図に一つも出ず、関ヶ原では南宮山の毛利秀元・吉川・安国寺・長束・長宗我部（家康の東の奥）が地図に無かった。
//   大将の名のある備（立っている物・寝返りや後詰でまだ来ていない物は除く）を持ち場に名で出す（下知はできない・数と士気は伏せる）。全戦共通・?depmap=0 で前
const DEPMAP = typeof location === 'undefined' || !/[?&]depmap=0(&|$)/.test(location.search);
function depthRows(b, have) {
  const V = b.flags?.depth;
  if (!V || !V.vis) return [];
  const seen = new Set(have.map((e) => e.team + '|' + baseName(e.name)));
  const res = [];
  for (const D of [V.A, V.B]) {
    if (!D || !D.sonae) continue;
    const team = D.team === 1 ? 1 : 0;
    for (const s of D.sonae) {
      if (!s.taisho || s.o?.bind || s.o?.show === false || s.gone || !(s.men > 0) || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
      const v = V.vis.get(s);
      if (!v || !v.g || v.g.visible === false) continue;
      const nm = `${s.taisho}の備`, k = team + '|' + baseName(nm);
      if (seen.has(k) || have.some((e) => e.team === team && String(e.name).includes(s.taisho)) || res.some((e) => e.team === team && e.name === nm)) continue;
      seen.add(k);
      const n = Math.max(1, Math.round(s.men));
      res.push({ o: s, real: false, ghost: true, team, x: s.x, z: s.z, n, m: team === 0 ? 100 : 50, name: nm, lead: '', mon: s.flag || D.P?.flag || (team === 0 ? 'tokugawa' : 'oda'), routed: false, order: 'hold', sq: false, r: Math.max(6, Math.min(40, Math.sqrt(n) * 0.35)), known: false, named: true, big: n >= 5000 });
    }
  }
  return res;
}
// 12/10 クラウドさ（renraku 12/09 kaito 関ヶ原「中央にしかない」の続き）：布陣の表の備のうち、まだ本物で立っていない行（本人から遠く、軽い描きで見せている
//   黒田・細川の二の備・島左近の後備え・池田・浅野・古田・金森生駒・松尾山の麓など関ヶ原で三十余り）が軍配の地図に一つも出ず、「全体」に引いても
//   本人の周りの塊だけが並んだ。持ち場に名と塊を出す（下知はできない・数と士気は伏せる・札は本物の隊の後）。全戦共通・?gbfj=0 で前
const GBONE = typeof location === 'undefined' || !/[?&]gbone=0(&|$)/.test(location.search);
const GBFJ = typeof location === 'undefined' || !/[?&]gbfj=0(&|$)/.test(location.search);
const baseName = (s) => String(s || '').replace(/[\s・]+(?:[一二三四五六七八九十]|\d+|[左右中]の手)$/u, '').replace(/[\s・]+(?:[一二三四五六七八九十]|\d+)$/u, '').trim();
function pendRows(b, have) {
  const rows = [...(b.flags?._fjPend || []), ...(b.flags?._fjNext || [])];
  if (!rows.length) return [];
  const seen = new Set(have.map((e) => e.team + '|' + baseName(e.name)));
  const grp = new Map();
  for (const r of rows) {
    if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.z) || !r.name || (r.side !== 0 && r.side !== 1)) continue;
    const nm = baseName(r.name), k = r.side + '|' + nm;
    if (!nm || seen.has(k)) continue;
    let G = grp.get(k);
    if (!G) grp.set(k, G = { rows: new Set(), side: r.side, name: nm, flag: r.flag, sx: 0, sz: 0, n: 0, m: 0 });
    if (G.rows.has(r.key + '|' + r.name)) continue;
    G.rows.add(r.key + '|' + r.name);
    G.sx += r.x; G.sz += r.z; G.m++; G.n += r.count || 0;
  }
  const res = [];
  for (const G of grp.values()) {
    const n = Math.max(1, G.n);
    res.push({ o: G, real: false, ghost: true, team: G.side, x: G.sx / G.m, z: G.sz / G.m, n, m: G.side === 0 ? 100 : 50, name: G.name, lead: '', mon: G.flag || (G.side === 0 ? 'tokugawa' : 'oda'), routed: false, order: 'hold', sq: false, r: Math.max(6, Math.sqrt(n) * 1.2), known: false, named: true });
  }
  return res;
}

// ---------------- 開く・閉じる ----------------
export function toggleGunbai(b, on = !M.open) {
  if (on && (!b || b.over)) return false;
  if (!on) { close(); return false; }
  M.b = b; M.open = true; M.pick = null; M.drag = null; M.multi = false; M.ptrs.clear();
  document.getElementById('hud')?.classList.add('gb-open');
  // 信長で遊ぶ時は全軍、足軽大将などは自分の組と預かった隊だけの小さな軍配
  M.own = !b.lord && (cmdTier(b) < 4 || k1834OwnOnly(b));   // 大将（command_rank.js）は 自分の備・左翼・右翼・予備 を選んで命令
  M.sel = new Set([...M.sel].filter((o) => o && (o.count || armyOk(o))));
  M.focusBack = document.activeElement;
  build();
  M.list = collect(b);
  fitView();
  render(true);
  renderSide();
  sfx('ui');
  return true;
}
function close() {
  if (!M.open) return;
  M.open = false; M.pick = null;
  document.getElementById('hud')?.classList.remove('gb-open');
  if (M.el) M.el.hidden = true;
  if (M.focusBack && M.focusBack.focus) try { M.focusBack.focus({ preventScroll: true }); } catch (e) { /* 無視 */ }
  if (M.hooks.onClose) M.hooks.onClose();
}

// 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の全体の地図「これだけみても中央にしかない」「mapをちゃんとみてみたら」）：
//   「全体」は本人の 320m 内の備だけを囲み、引きも半径 260〜320m で止まっていた。広げた戦（K824・関ヶ原の地面は ±1040m）では
//   笹尾山・松尾山・南宮山の備が一度も入らず、真ん中の斬り合いの塊だけが「全体」に見えた。
//   引きの限りを戦場の広さ（moveLim／groundHalf）まで、「全体」の釦は名のある備と見えている備の全部を囲む（開いた時は前と同じ近くの囲み・?k1210map=0 で前）
const GBZEN = typeof location === 'undefined' || !/[?&]gbzen=0(&|$)/.test(location.search);   // 12/10 クラウドさ：全体の縦横と引いた時の札
const MAP1210 = typeof location === 'undefined' || !/[?&]k1210map=0(&|$)/.test(location.search);
function maxHalf() {
  if (!MAP1210) return 320;
  const d = M.b && (M.b.world?.def || M.b.def) || {};
  const f = Math.max(d.moveLim || 0, d.groundHalf || 0);
  return Math.max(320, Math.min(1400, f || 320));
}
function fitView(all = false) {
  const b = M.b, P = b.player.u.pos;
  all = all && MAP1210;
  let x0 = P.x, x1 = P.x, z0 = P.z, z1 = P.z;
  const far = all ? maxHalf() * 2 : 320;
  for (const e of M.list) { if (Math.hypot(e.x - P.x, e.z - P.z) > far) continue; x0 = Math.min(x0, e.x - e.r); x1 = Math.max(x1, e.x + e.r); z0 = Math.min(z0, e.z - e.r); z1 = Math.max(z1, e.z + e.r); }
  M.view = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, half: Math.max(50, Math.min(all ? maxHalf() : 260, Math.max(x1 - x0, z1 - z0) / 2 * 1.12 + 10)) };
  // 12/10 クラウドさ：縮尺は画面の短い辺で決まる（scale）。横長の地図（携帯は縦が二百px ほど）では、東西の広がりを短い辺の割合へ直し、上の集計の帯（62px）の下へ寄せる（?gbzen=0 で前）
  if (all && GBZEN) {
    const { w, h } = size(), m = Math.min(w, h) || 1, top = 62 / Math.max(1, h);
    const half = Math.max(50, Math.min(maxHalf(), Math.max((x1 - x0) / 2 * m / Math.max(1, w), (z1 - z0) / 2 * m / Math.max(1, h) / (1 - top)) * 1.1 + 15));
    M.view = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 - top * half * Math.max(1, h) / m, half };
  }
}

// ---------------- 形 ----------------
function build() {
  if (!M.el) {
    injectStyle();
    const el = document.createElement('section');
    el.id = 'gunbai';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '軍配の図：味方の隊を動かす');
    // 上：戦場の絵地図（全部）。下：隊の札の帯と、下知の釦（Total War のように）
    el.innerHTML = `<div class="gb-map"><canvas id="gb-cv" aria-label="戦場の地図。味方の隊を押して選び、地図を押して進ませる"></canvas>
        <button type="button" class="topback" id="gb-close" aria-label="戻る（M）"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>戻る</button>
        <div class="gb-top" id="gb-top" role="status"></div>
        <div class="gb-pick" id="gb-pick" role="status" aria-live="polite"></div>
        <div class="gb-zoom" role="group" aria-label="地図の縮尺"><button type="button" data-z="-1" aria-label="寄る">寄る</button><button type="button" data-z="1" aria-label="引く">引く</button><button type="button" data-z="0" aria-label="全体を見る">全体</button></div></div>
      <div class="gb-dock">
        <div class="gb-forms" id="gb-forms" role="group" aria-label="構え（陣形）" hidden></div>
        <div class="gb-ord" id="gb-ord" role="group" aria-label="下知"></div>
        <div class="gb-row"><div class="gb-sel"><button type="button" id="gb-all" aria-label="味方を全部選ぶ（えー）">全軍</button><button type="button" id="gb-multi" aria-pressed="false" aria-label="押した隊を足していく">複数</button></div>
        <div class="gb-cards" id="gb-list" role="listbox" aria-label="味方の隊" aria-multiselectable="true"></div></div>
      </div>`;
    document.body.appendChild(el);
    M.el = el; M.cv = $('gb-cv');
    // 戦の画面へ操作が抜けないように（突き・見回し）
    for (const ev of ['mousedown', 'mousemove', 'mouseup', 'wheel', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'pointerup', 'contextmenu']) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    $('gb-close').onclick = () => close();
    $('gb-all').onclick = () => selectAll();
    $('gb-multi').onclick = () => { M.multi = !M.multi; renderSide(); };
    el.querySelector('.gb-zoom').addEventListener('click', (e) => { const t = e.target.closest('[data-z]'); if (!t) return; const z = +t.dataset.z; if (!z) fitView(true); else M.view.half = Math.max(30, Math.min(maxHalf(), M.view.half * (z > 0 ? 1.3 : 1 / 1.3))); M.bgKey = ''; render(); });
    $('gb-ord').addEventListener('click', (e) => { const t = e.target.closest('[data-ord]'); if (t && !t.disabled) orderBtn(t.dataset.ord); });
    $('gb-forms').addEventListener('click', (e) => { const t = e.target.closest('[data-form]'); if (t && !t.disabled) { M.formOpen = false; issue('form', { f: t.dataset.form }); } });
    $('gb-list').addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (!r) return; const it = M.list[+r.dataset.i]; if (it) pickRow(it, e.shiftKey || e.ctrlKey || e.metaKey || M.multi); });
    // 札を二度押すと、その隊へ地図を寄せる
    $('gb-list').addEventListener('dblclick', (e) => { const r = e.target.closest('[data-i]'); const it = r && M.list[+r.dataset.i]; if (it) { M.view.x = it.x; M.view.z = it.z; M.bgKey = ''; } });
    const cv = M.cv;
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', () => { if (M.hover) M.dirty = true; M.hover = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); M.view.half = Math.max(30, Math.min(maxHalf(), M.view.half * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); M.bgKey = ''; render(); }, { passive: false });
  }
  M.el.hidden = false;
  M.bgKey = ''; M.sideKey = ''; M.cardKey = ''; M.mapKey = ''; M.selectionKey = ''; M.dirty = true; M.formOpen = false; M.sz = null;
  $('gb-close').focus({ preventScroll: true });
}
// ---------------- 地図の座標 ----------------
// 地図の大きさ（描く度に一度だけ測る）
function measure() { const r = M.cv.getBoundingClientRect(); M.sz = { w: r.width, h: r.height, r }; return M.sz; }
function size() { return M.sz || measure(); }
function scale() { const { w, h } = size(); return Math.min(w, h) / 2 / M.view.half; }
function toScr(x, z) { const { w, h } = size(), s = scale(); return [w / 2 + (x - M.view.x) * s, h / 2 + (z - M.view.z) * s]; }
function toWorld(px, py) { const { w, h } = size(), s = scale(); return { x: M.view.x + (px - w / 2) / s, z: M.view.z + (py - h / 2) / s }; }
function hit(px, py, team) {
  let best = null, bd = Infinity;
  const s = scale();
  // 先に札（描いた四角）の上か見る。札は点の上にずらして描くので、札を押せば選べるように
  for (const e of M.list) {
    if (team != null && (e.team !== team || e.view || (GBFJ && e.ghost))) continue;   // 12/10 さ：立っていない布陣の備は選べない・攻められない
    const q = e.bx;
    if (q && px >= q[0] && px <= q[0] + q[2] && py >= q[1] && py <= q[1] + q[3]) return e;
  }
  for (const e of M.list) {
    if (team != null && (e.team !== team || e.view || (GBFJ && e.ghost))) continue;
    const [a, c] = toScr(e.x, e.z);
    const d = Math.hypot(a - px, c - py), R = Math.max(22, e.r * s);
    if (d < R && d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---------------- 指の操作 ----------------
function local(e) { const r = measure().r; return [e.clientX - r.left, e.clientY - r.top]; }
function onDown(e) {
  if (!M.open) return;
  const [x, y] = local(e);
  M.dirty = true;
  if (e.button === 2) { quickOrder(x, y); return; }
  M.cv.setPointerCapture(e.pointerId);
  M.ptrs.set(e.pointerId, { x, y });
  // 二本指：地図を動かす・縮尺（並べ・囲みはやめる）
  if (M.ptrs.size === 2) { M.drag = null; M.pinch = pinchState(); return; }
  if (M.ptrs.size > 2) return;
  const add = e.shiftKey || e.ctrlKey || e.metaKey || M.multi;
  // 何も選んでいない指の一本は地図を動かす。隊を選んでいて何も無い所から引くと、そこへ並べる（引いた線が正面の幅と向き）
  const onAlly = hit(x, y, 0);
  let mode = 'box';
  if (!M.pick && M.sel.size && !add && !onAlly && !hit(x, y, 1)) mode = 'line';
  else if (!M.pick && !onAlly && e.pointerType === 'touch' && !add) mode = 'pan';
  M.drag = { x0: x, y0: y, x, y, add, mode, vx: M.view.x, vz: M.view.z };
}
function pinchState() {
  const [a, c] = [...M.ptrs.values()];
  return { d: Math.hypot(a.x - c.x, a.y - c.y) || 1, mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2, half: M.view.half, vx: M.view.x, vz: M.view.z };
}
function onMove(e) {
  if (!M.open) return;
  const [x, y] = local(e);
  if (M.ptrs.has(e.pointerId)) M.ptrs.set(e.pointerId, { x, y });
  if (M.pinch && M.ptrs.size >= 2) {
    const P = M.pinch, [a, c] = [...M.ptrs.values()];
    const d = Math.hypot(a.x - c.x, a.y - c.y) || 1;
    M.view.half = Math.max(30, Math.min(maxHalf(), P.half * P.d / d));
    const s = scale();
    M.view.x = P.vx - ((a.x + c.x) / 2 - P.mx) / s; M.view.z = P.vz - ((a.y + c.y) / 2 - P.my) / s;
    M.bgKey = '';
    return;
  }
  const hovered = hit(x, y);
  if (M.hover?.o !== hovered?.o) M.dirty = true;
  M.hover = hovered;
  if (M.drag) {
    if (M.drag.x !== x || M.drag.y !== y) M.dirty = true;
    M.drag.x = x; M.drag.y = y;
    if (M.drag.mode === 'pan') { const s = scale(); M.view.x = M.drag.vx - (x - M.drag.x0) / s; M.view.z = M.drag.vz - (y - M.drag.y0) / s; M.bgKey = ''; }
  }
}
function onUp(e) {
  if (!M.open) return;
  M.dirty = true;
  M.ptrs.delete(e.pointerId);
  if (M.pinch) { if (M.ptrs.size < 2) M.pinch = null; M.drag = null; return; }
  if (!M.drag) return;
  const d = M.drag; M.drag = null;
  const [x, y] = local(e);
  const far = Math.hypot(x - d.x0, y - d.y0) > 10;
  if (d.mode === 'pan' && far) return;
  // 12/14 kaito「（下知の釦は）一切いらない」「map の中でクリックしたらそこに辿り着けるように目的地的な」：押した所を本人の行き先にして戦へ戻る（?k1214dest=0 で前の下知）
  if (K1214DEST) { if (!far) setUserDest(x, y); return; }
  // 行き先・敵を指すところ
  if (M.pick) {
    if (M.pick === 'move') { issue('move', { pt: toWorld(x, y) }); return; }
    const t = hit(x, y, 1);
    if (t) issue('attack', { tgt: t });
    return;
  }
  // 引いて並べる：引いた線の真ん中へ進み、線の幅に広がり、線に直角の向き（敵のいる側）を正面にする
  if (d.mode === 'line' && Math.hypot(x - d.x0, y - d.y0) > 18) {
    const a = toWorld(d.x0, d.y0), c = toWorld(x, y);
    issue('move', lineArg(a, c));
    return;
  }
  // 囲んで選ぶ
  if (d.mode === 'box' && far) {
    const x0 = Math.min(x, d.x0), x1 = Math.max(x, d.x0), y0 = Math.min(y, d.y0), y1 = Math.max(y, d.y0);
    if (!d.add) M.sel.clear();
    for (const it of M.list) { if (it.team !== 0 || it.ghost || it.view) continue; const [a, c] = toScr(it.x, it.z); if (a >= x0 && a <= x1 && c >= y0 && c <= y1) M.sel.add(it.o); }
    renderSide();
    return;
  }
  // 押しただけ：味方の隊なら選ぶ（選んでいる一つを押し直すと外す）。隊を選んでいれば、敵を押すと「攻めよ」、何も無い所なら「進め」（二手で下知）
  const t = hit(x, y, 0);
  if (t) { if (!d.add && M.sel.size === 1 && M.sel.has(t.o)) { M.sel.clear(); sfx('ui', 0.4); renderSide(); } else pickRow(t, d.add); return; }
  if (M.sel.size && !d.add) { quickOrder(x, y); return; }
}
function setUserDest(x, y) {
  const b = M.b; if (!b?.player?.u) return;
  const w = toWorld(x, y);
  b.userDest = { x: w.x, z: w.z, r: 6, always: true, flagDestination: true };
  sfx('ui', 0.5);
  close();
}
// 引いた線から、行き先（真ん中）・正面の向き・幅を出す
function lineArg(a, c) {
  const mid = { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 };
  const dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz) || 1;
  // 線に直角の二つの向きのうち、近い敵のいる側（敵がいなければ、選んだ隊から見て先の側）
  let nx = dz / L, nz = -dx / L;
  const f = nearestFoe(M.b, mid);
  const s = selected();
  const ref = f ? { x: f.x - mid.x, z: f.z - mid.z } : s.length ? { x: mid.x - s.reduce((q, e) => q + e.x, 0) / s.length, z: mid.z - s.reduce((q, e) => q + e.z, 0) / s.length } : { x: nx, z: nz };
  if (nx * ref.x + nz * ref.z < 0) { nx = -nx; nz = -nz; }
  return { pt: mid, face: Math.atan2(nx, nz), w: Math.max(6, L), ax: dx / L, az: dz / L };
}
function pickRow(it, add) {
  if (it.team !== 0) return;
  if (add) { if (M.sel.has(it.o)) M.sel.delete(it.o); else M.sel.add(it.o); }
  else { M.sel.clear(); M.sel.add(it.o); }
  sfx('ui', 0.5);
  renderSide();
  // 地図で選んだ隊の札が、下の帯の外にあれば見える所まで寄せる
  const c = document.querySelector(`#gb-list [data-i="${M.list.indexOf(it)}"]`);
  if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
export function selectAll() { M.sel = new Set(M.list.filter((e) => e.team === 0 && canOrder(e)).map((e) => e.o)); renderSide(); }
function quickOrder(x, y) {
  if (!M.sel.size) return;
  const t = hit(x, y, 1);
  if (t) issue('attack', { tgt: t }); else issue('move', { pt: toWorld(x, y) });
}
// 携帯の横向き（低い画面）では、案内を短い一言にする
function flashPick(msg) { M.pickMsg = msg; guide(); }
// 画面の下の一言：いま何をすればよいか（一度に一つ）
function guide() {
  const p = $('gb-pick'); if (!p) return;
  // 桶狭間より後は、操作の教えを出さない。
  if (BATTLES[M.b.index]?.id !== 'okehazama') { p.hidden = true; M.pickMsg = null; return; }
  p.hidden = false;
  const touch = matchMedia('(pointer: coarse)').matches;
  const n = selected().length;
  const t = M.pickMsg || (M.pick === 'move' ? '行き先を押す' : M.pick === 'attack' ? '敵の隊を押す' : M.formOpen ? '構えを選ぶ'
    : n ? '地図を押して進む・敵を押して攻める' : (touch ? '隊を押して選ぶ' : '隊を押すか、囲んで選ぶ'));
  M.pickMsg = null;
  if (p.textContent !== t) p.textContent = t;
  p.classList.toggle('act', !!M.pick);
}
// ---------------- 下知 ----------------
const canOrder = (e) => e.team === 0 && !e.ghost && !e.view && !(e.real && e.o.order === 'path');
function selected() { return M.list.filter((e) => M.sel.has(e.o) && canOrder(e)); }
function orderBtn(id) {
  const s = selected();
  if (!s.length) return;
  if (id === 'form') { M.formOpen = !M.formOpen; M.pick = null; sfx('ui', 0.4); renderSide(); return; }
  M.formOpen = false;
  if (id === 'move' || id === 'attack') {
    M.pick = M.pick === id ? null : id;
    sfx('ui', 0.4);
    renderSide();
    return;
  }
  issue(id, {});
}

export function issue(id, arg) {
  const b = M.b;
  const selectionKey = `${M.pick}|${M.list.map((e, i) => M.sel.has(e.o) ? i : '').join(',')}`;
  if (selectionKey !== M.selectionKey) { M.selectionKey = selectionKey; M.dirty = true; }
  const s = selected().flatMap((e) => e.members || [e]);
  M.pick = null; M.formOpen = false;
  if (!s.length || !b) return;
  const P = b.player.u.pos;
  const O = id === 'form' ? FORMS.find((f) => f.f === arg.f) || FORMS[0] : ORDERS.find((o) => o.id === id);
  // まとめて進める時は、隊ごとに少しずらした行き先に（一つ所に重ならないように）
  const cx = s.reduce((a, e) => a + e.x, 0) / s.length, cz = s.reduce((a, e) => a + e.z, 0) / s.length;
  // 引いて並べた時は、線の上に隊を左から順に割り振る（今の並びの順を崩さない）
  const lined = id === 'move' && arg.face != null;
  const order = lined ? [...s].sort((p, q) => (p.x * arg.ax + p.z * arg.az) - (q.x * arg.ax + q.z * arg.az)) : s;
  const seg = lined ? arg.w / s.length : 0;
  for (const e of s) {
    const d = Math.hypot(e.x - P.x, e.z - P.z);
    const secs = e.sq ? 0.4 : Math.max(0.8, Math.min(10, d / 14));
    const a2 = { ...arg };
    if (lined) {
      const k = order.indexOf(e) - (s.length - 1) / 2;
      a2.pt = { x: arg.pt.x + arg.ax * seg * k, z: arg.pt.z + arg.az * seg * k };
      a2.w = seg * 0.92;
    } else if (id === 'move' && arg.pt && s.length > 1) a2.pt = { x: arg.pt.x + (e.x - cx) * 0.5, z: arg.pt.z + (e.z - cz) * 0.5 };
    // 行き先の線は、使番が走っている間も、着くまで残す
    e.o.lordDest = id === 'move' ? { x: a2.pt.x, z: a2.pt.z, face: a2.face } : null;
    const pend = e.o.lordPend = { t0: b.t, until: b.t + secs, ord: id, from: { x: P.x, z: P.z } };
    const o = e.o;
    const run = () => {
      if (o.lordPend === pend) o.lordPend = null;
      if (b.over) return;
      // 備（sonae.js）を持つ隊への新しい下知（束6）は、sonae.order へ渡す（侍大将の有無でさらに遅れる）
      const S = e.real && o.butai && o.butai.sonae;
      if (S && SONAE_ORDERS.has(id)) { S.order(sonaeCmdFor(b, S, id)); return; }
      if (e.real ? o.count : armyOk(o)) (e.real ? orderReal : orderArmy)(b, o, id, a2);
    };
    // 自分の組は声で届く。ほかの隊へは使番が走る（着く秒・討たれるかは denrei.js が決める）
    if (e.sq) { b.after(secs, run); continue; }
    sendOrder(b, P, o, { id, apply: run }, { team: 0, faction: (b.player.group && b.player.group.faction) || 'oda', name: e.name, lord: true, pend })
      .onLost(() => { if (o.lordPend === pend) { o.lordPend = null; o.lordDest = null; } });
  }
  b.say(b.G.name, s.length > 1 ? `皆に伝えよ。「${O.label}」じゃ` : `${s[0].name}へ伝えよ。「${O.label}」じゃ`, 2);
  if (s.some((e) => !e.sq)) b.bark(`使番が${s.length > 1 ? `${s.length}の隊` : s[0].name}へ走る`);
  sfx('taiko', 0.35);
  renderSide();
}

function nearestFoe(b, c, pred) {
  let best = null, bd = Infinity;
  for (const e of M.list.length ? M.list : collect(b)) {
    if (e.team !== 1 || (pred && !pred(e))) continue;
    const d = Math.hypot(e.x - c.x, e.z - c.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function curPos(t) { if (!t) return null; if (t.real) { if (!t.o.count || t.o.routed) return null; return t.o.center(); } return armyOk(t.o) ? armyCenter(t.o) : null; }

// 備（sonae.js）への新しい下知（束6・61 章）：butai.js の order() が分かる cmd に変える（charge・attack・hold・retreat・move だけ）
function sonaeCmdFor(b, S, id) {
  const pos = S.b.pos, f = S.b.facing;
  if (id === 'charge') {
    const foe = nearestFoe(b, pos);
    return { id: 'charge', to: foe ? { x: foe.x, z: foe.z } : { x: pos.x - Math.sin(f) * 30, z: pos.z - Math.cos(f) * 30 } };
  }
  if (id === 'defend') return { id: 'hold', form: 'yari' };
  if (id === 'rally') { const P = b.player.u.pos; return { id: 'move', to: { x: P.x, z: P.z } }; }
  if (id === 'flank') {
    const foe = nearestFoe(b, pos);
    if (!foe) return { id: 'attack' };
    const dx = foe.x - pos.x, dz = foe.z - pos.z, L = Math.hypot(dx, dz) || 1;
    const sx = -dz / L, sz = dx / L;
    const side = (pos.x * sx + pos.z * sz) >= 0 ? 1 : -1;
    return { id: 'charge', to: { x: foe.x + sx * side * 22, z: foe.z + sz * side * 22 } };
  }
  if (id === 'support') {
    const nb = S.left() || S.right();
    const p = nb ? nb.b.pos : pos;
    return { id: 'move', to: { x: p.x + (pos.x - p.x) * 0.3, z: p.z + (pos.z - p.z) * 0.3 } };
  }
  // reserve（予備に控え）：自分の向きの後ろへ下がって備える
  return { id: 'retreat', to: { x: pos.x - Math.sin(f) * 30, z: pos.z - Math.cos(f) * 30 } };
}

// 本物の兵の隊
export function orderReal(b, g, id, arg) {
  const c = g.center();
  g.calm = false; g.focus = null;
  const face = (x, z) => Math.atan2(x - c.x, z - c.z);
  if (id === 'move') {
    const p = arg.pt;
    g.order = 'move'; g.dest = { x: p.x, z: p.z }; g.speed = g.speed || 3; g.facing = face(p.x, p.z);
    // 引いて並べた時は、線の幅に合わせた横の人数にし、着いたら線に直角の向きを正面にする
    if (arg.w && g.layout && g.formation !== 'column') { const sp = g.layout(Math.max(1, g.count)).sp || 1.2; g.width = Math.max(2, Math.min(g.count, Math.round(arg.w / sp))); }
    const fa = arg.face;
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: p.x, z: p.z }; gg.aggro = Math.max(gg.aggro || 0, 8); if (fa != null) gg.facing = fa; };
  } else if (id === 'attack') {
    const t = arg.tgt, tp = curPos(t);
    if (!tp) { g.order = 'attack'; return; }
    if (t.real) { g.order = 'attack'; g.anchor = { x: tp.x, z: tp.z }; g.seekRange = Math.max(g.seekRange || 0, Math.min(140, Math.hypot(tp.x - c.x, tp.z - c.z) + 25)); g.facing = face(tp.x, tp.z); }
    else {
      // 軽い大軍へは、寄っていって取り付く（近づけば本物の兵に替わる）
      g.order = 'move'; g.dest = { x: tp.x, z: tp.z }; g.speed = g.speed || 3; g.facing = face(tp.x, tp.z);
      g.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 45; };
    }
    g.holdFire = false;
  } else if (id === 'hold') {
    g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z };
  } else if (id === 'retreat') {
    const f = nearestFoe(b, c);
    let dx = f ? c.x - f.x : 0, dz = f ? c.z - f.z : 1;
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const dest = { x: c.x + dx * 26, z: c.z + dz * 26 };
    g.order = 'move'; g.dest = dest; g.speed = Math.max(g.speed || 3, 3.2);
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...dest }; gg.facing = Math.atan2(-dx, -dz); };
  } else if (id === 'yari') {
    const f = nearestFoe(b, c);
    g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.formation = 'yari';
    if (f) g.facing = face(f.x, f.z);
  } else if (id === 'form') {
    // 構えを組み替える。槍衾と円陣は、その場で踏みとどまって組む
    const f = arg.f || 'line';
    g.formation = f;
    if (f === 'yari' || f === 'ring') { g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; }
    if (f === 'yari') { const fo = nearestFoe(b, c); if (fo) g.facing = face(fo.x, fo.z); }
  } else if (id === 'fire') {
    g.holdFire = !g.holdFire;
    b.bark(`${g.name || '隊'}：${g.holdFire ? '撃ち方やめ' : '放て'}`);
  }
  for (const u of g.units) u.aiT = 0;
}

// 遠くの軽い大軍（world.js の follow・halt で歩かせる）
export function orderArmy(b, A, id, arg) {
  const g = A.mesh;
  const c = armyCenter(A);
  A.lordCmd = true; A.lordTgt = null;
  const walkTo = (x, z, f) => { g.halt(); g.follow(() => ({ x, z, facing: f }), { gap: 0 }); };
  if (id === 'move') { const p = arg.pt; A.lordOrder = 'move'; walkTo(p.x, p.z, arg.face != null ? arg.face : Math.atan2(p.x - c.x, p.z - c.z)); }
  else if (id === 'attack') {
    A.lordOrder = 'attack'; A.lordTgt = arg.tgt;
    g.halt();
    g.follow(() => {
      const tp = curPos(A.lordTgt), me = armyCenter(A);
      if (!tp) return null;
      const f = Math.atan2(tp.x - me.x, tp.z - me.z);
      return { x: tp.x - Math.sin(f) * 7, z: tp.z - Math.cos(f) * 7, facing: f };
    }, { gap: 0 });
  } else if (id === 'hold' || id === 'yari' || (id === 'form' && (arg.f === 'yari' || arg.f === 'ring'))) { A.lordOrder = 'hold'; g.halt(); g.follow(null); }
  else if (id === 'retreat') {
    const f = nearestFoe(b, c);
    let dx = f ? c.x - f.x : -Math.sin(A.facing), dz = f ? c.z - f.z : -Math.cos(A.facing);
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    A.lordOrder = 'retreat';
    walkTo(c.x + dx * 30, c.z + dz * 30, Math.atan2(-dx, -dz));
  }
}

// 味方の軽い大軍が敵の軽い大軍に取り付いたら、軽い大軍どうしの合戦にする（world.addClash）
function clashTick(b) {
  // 戦の定義が自分で歩かせている軽い大軍（道を行く本隊など）は、下知の相手にしない（史実の流れと取り合わないように）
  for (const A of b.world.armies || []) {
    const q = A.mesh && A.mesh.position;
    if (!q || A.lordCmd || A.scripted) continue;
    if (A._lp && !A.followFn && (Math.abs(A._lp.x - q.x) > 0.01 || Math.abs(A._lp.z - q.z) > 0.01)) A.scripted = true;
    A._lp = { x: q.x, z: q.z };
  }
  if (typeof b.world.addClash !== 'function') return;
  for (const A of b.world.armies || []) {
    if (!A.lordCmd || A.lordOrder !== 'attack' || !A.lordTgt || A.lordTgt.real || A.clashed || !armyOk(A)) continue;
    const E = A.lordTgt.o;
    if (!armyOk(E)) { A.lordTgt = null; continue; }
    const a = armyCenter(A), e = armyCenter(E);
    const d = Math.hypot(a.x - e.x, a.z - e.z);
    if (d > Math.max(14, Math.sqrt(E.n) * 0.9 + 8)) continue;
    const f = Math.atan2(e.x - a.x, e.z - a.z);
    try {
      const C = b.world.addClash({
        x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, facing: f, w: Math.max(24, Math.min(70, Math.sqrt(A.n + E.n) * 2.2)), gap0: 6, seed: 400 + (b.world.clashes || []).length,
        A: { flag: A.mon, armor: A.armor, count: Math.min(260, A.n - (A.took || 0)) }, B: { flag: E.mon, armor: E.armor, count: Math.min(260, E.n - (E.took || 0)) },
        play: (k, p, v) => b.army.play(k, p, v), smoke: (x, y, z, fx, fz) => b.army.smoke(x, y, z, fx, fz),
      });
      A.clashed = E.clashed = true;
      A.mesh.visible = false; E.mesh.visible = false;
      if (C && C.go) C.go();
      b.bark(`${A.lordName || '味方の備'}、${CLAN[E.mon] || '敵'}の備と組み合った！`);
    } catch (err) { A.lordTgt = null; console.warn('軽い大軍の合戦を作れなかった', err); }
  }
}

// ---------------- 毎コマ ----------------
export function gunbaiFrame(b, real) {
  if (!M.open || M.b !== b) { if (b && b.lord) clashTick(b); return; }
  clashTick(b);
  if (b.over || b.game.battle !== b) { close(); return; }
  M.t -= real;
  if (M.t <= 0) {
    M.t = 0.25;
    const previous = M.list, hovered = M.hover?.o;
    M.list = collect(b);
    // 描き直さない時も、見えている札と押せる位置を引き継ぐ。
    for (const e of M.list) { const old = previous.find((p) => p.o === e.o); if (old) { e.bx = old.bx; e.more = old.more; e.moreMen = old.moreMen; } }
    M.hover = M.list.find((e) => e.o === hovered) || null;
    M.sel = new Set([...M.sel].filter((o) => M.list.some((e) => e.o === o)));
    renderSide(); refreshMap();
  }
  render();
}

// 位置・人数・下知などを四分の一秒ごとに比べる。変化のないコマでは配列も絵も作らない。
function refreshMap() {
  const b = M.b;
  let key = `${b.player.u.pos.x}|${b.player.u.pos.z}|`;
  for (const e of M.list) {
    const o = e.o, pd = o.lordPend, dst = o.lordDest || o.dest;
    key += `${e.team},${e.real},${e.r},${e.x},${e.z},${e.n},${e.m},${e.name},${e.mon},${e.face},${e.order},${dst?.x},${dst?.z},${dst?.face},${pd && pd.until > b.t ? `${pd.x},${pd.z},${Math.floor(b.t * 4)}` : ''};`;
  }
  for (const u of b.army.units) key += `${u.alive},${u.noTarget},${u.team},${u.pos.x},${u.pos.z},${u.fleeing};`;
  for (const st of b.army.structs) key += `${st.alive};`;
  for (const note of b.def.mapNotes?.(b) || NO_MAP_NOTES) key += `${note.text},${note.pos.x},${note.pos.z};`;
  if (key !== M.mapKey) { M.mapKey = key; M.dirty = true; }
}

// ---------------- 描く ----------------
function terrain(w, h) {
  const key = `${w}|${h}|${M.view.x.toFixed(1)}|${M.view.z.toFixed(1)}|${M.view.half.toFixed(1)}`;
  if (M.bgKey === key && M.bg) return M.bg;
  const b = M.b, W = b.world;
  const N = 110, cw = Math.ceil(w / N * 1.0) || 1;
  const cv = M.bg || document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#6f6a4c'; g.fillRect(0, 0, w, h);
  const s = scale();
  const nx = Math.ceil(w / cw), ny = Math.ceil(h / cw);
  const hs = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = toWorld(i * cw, j * cw); hs[j * (nx + 1) + i] = W.heightAt(p.x, p.z); }
  const wat = W.def && W.def.water;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const hv = hs[j * (nx + 1) + i], dx = hs[j * (nx + 1) + i + 1] - hv, dz = hs[(j + 1) * (nx + 1) + i] - hv;
    const p = toWorld(i * cw, j * cw);
    // 布陣図として読めるよう明るく：低い所は草の緑、高い所は土の茶、山の影は強く
    const shade = Math.max(-1, Math.min(1, (-dx - dz) * 0.9 / (cw / s)));
    const hh = Math.max(0, Math.min(1, hv / 40));
    let r = 128 + hh * 40 + shade * 62, gg = 150 - hh * 14 + shade * 58, bb = 92 + hh * 4 + shade * 40;
    // 田（水の張った所）は青みの緑に
    const ph = cw / s / 2, paddy = W.def.paddy && (W.def.paddy(p.x, p.z) > 0.5 || W.def.paddy(p.x + ph, p.z + ph) > 0.5);
    if (paddy) { r = r * 0.7 + 8; gg = gg * 0.7 + 46; bb = bb * 0.7 + 48; }
    // 川・池は青（田は川の青にしない）
    if ((wat && p.x > wat.x) || (!paddy && W.inWaterAt && W.inWaterAt(p.x + cw / s / 2, p.z + cw / s / 2))) { r = 70 + shade * 20; gg = 140 + shade * 20; bb = 200 + shade * 20; }
    g.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`;
    g.fillRect(i * cw, j * cw, cw + 1, cw + 1);
  }
  // 等高線（高さ 3m ごと）：隣の升と段が違う所を薄い墨で。5 本目ごとに少し濃く
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const hv = hs[j * (nx + 1) + i], k0 = Math.floor(hv / 3);
    const k1 = Math.floor(hs[j * (nx + 1) + i + 1] / 3), k2 = Math.floor(hs[(j + 1) * (nx + 1) + i] / 3);
    if (k0 === k1 && k0 === k2) continue;
    const mk = Math.max(k0, k1, k2);
    g.fillStyle = mk % 5 === 0 ? 'rgba(60,40,18,.55)' : 'rgba(60,40,18,.3)';
    g.fillRect(i * cw + cw / 2 - 1.2, j * cw + cw / 2 - 1.2, 2.4, 2.4);
  }
  // 林：暗い緑の塊と木の点
  for (const gr of W.def.groves || []) {
    const [a, c] = toScr(gr.x, gr.z), R = gr.r * s;
    if (a < -R || c < -R || a > w + R || c > h + R) continue;
    g.fillStyle = 'rgba(34,52,30,.62)'; g.beginPath(); g.arc(a, c, R, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(20,34,18,.8)';
    for (let k = 0; k < Math.min(24, gr.n || 12); k++) { const an = k * 2.399, rr = R * Math.sqrt((k + 0.5) / 24); g.beginPath(); g.arc(a + Math.cos(an) * rr, c + Math.sin(an) * rr, Math.max(1.5, 2.2 * s), 0, Math.PI * 2); g.fill(); }
  }
  // 川と道
  for (const st of W.def.streams || []) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); st.pts.forEach(([x, z], i) => { const [a, c] = toScr(x, z); i ? g.lineTo(a, c) : g.moveTo(a, c); });
    g.strokeStyle = 'rgba(20,50,90,.8)'; g.lineWidth = Math.max(5, st.w * 2 * s + 3); g.stroke();
    g.strokeStyle = '#4a98d8'; g.lineWidth = Math.max(3, st.w * 2 * s); g.stroke();
  }
  // 道は墨の縁取りに明るい土の色（地形の上でも読める）
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const path of W.def.paths || []) {
    const pts = Array.isArray(path) ? path : path?.pts; if (!pts) continue;
    g.beginPath(); pts.forEach(([x, z], i) => { const [a, c] = toScr(x, z); i ? g.lineTo(a, c) : g.moveTo(a, c); });
    g.strokeStyle = 'rgba(30,22,12,.75)'; g.lineWidth = Math.max(5.5, 5 * s + 3); g.stroke();
    g.strokeStyle = '#ecd9a0'; g.lineWidth = Math.max(3.2, 5 * s); g.stroke();
  }
  g.lineCap = 'butt';
  M.bg = cv; M.bgKey = key;
  return cv;
}

const MON_IMG = {};
function monImg(k) {
  if (MON_IMG[k]) return MON_IMG[k];
  const src = document.createElement('canvas'); src.width = 48; src.height = 96;
  try { drawMon(src.getContext('2d'), k, 48, 96); } catch (e) { /* 絵の無い家紋 */ }
  const c = document.createElement('canvas'); c.width = 48; c.height = 48;
  c.getContext('2d').drawImage(src, 0, 96 * 0.32 - 24, 48, 48, 0, 0, 48, 48);
  return (MON_IMG[k] = c);
}

// 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマットで統一」：山は ▲ と名前・街道は白い太線に名前）：
//   戦が mapLand（{ roads: [{ name, pts: [[x, z], …] }], peaks: [{ name, x, z }] }）を持てば、全体の地図の地形の上・備の下に描く。?k1210land=0 で前
const LAND1210 = typeof location === 'undefined' || !/[?&]k1210land=0(&|$)/.test(location.search);
// 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマット」の続き：右上の色の見本・寝返りは紫）：
//   戦が mapSides（[味方の名, 敵の名]・例 ['東軍', '西軍']）を持てばその名で、無ければ「味方・敵」で色の見本を縮尺の釦の左に置く。
//   戦が mapTurn（寝返った家の大将の名の列）を持てば、その備の塊・印・札の縁を紫にし、見本にも「寝返り」を足す。全戦共通・?k1210leg=0 で前
const LEG1210 = typeof location === 'undefined' || !/[?&]k1210leg=0(&|$)/.test(location.search);
const TURN_COL = { fill: 'rgba(150,70,190,.42)', line: 'rgba(96,30,130,.95)', mark: '#b06ad8', card: 'rgba(190,130,230,.95)' };
function isTurn(b, e) {
  const L = LEG1210 && b.def.mapTurn;
  if (!L || !L.length) return false;
  if (e._turnKey === e.name) return e._turn;
  e._turnKey = e.name; e._turn = L.some((n) => String(e.name).includes(n) || (e.lead && String(e.lead).includes(n)));
  return e._turn;
}
// 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマットで統一。兵力は書かなくていい」・二枚目の見本 sekigahara_fujin_kamon_1209.jpg
//   「名前の横に家紋の丸・名前の下に小さく読み」）：全体に引いた時（320m より引いた時）は、備の印を旗の形（凸）にし、札は家紋の丸・名を軍の色で・
//   下に読み、兵の数は書かない。全戦共通・?k1210fu=0 で前
const K1214FACE = typeof location === 'undefined' || !/[?&]k1214face=0/.test(location.search);
const FU1210 = typeof location === 'undefined' || !/[?&]k1210fu=0(&|$)/.test(location.search);
const YOMI_FIX = { 竹中重門: 'たけなかしげかど', 蒲生備中: 'がもうびっちゅう', 蒲生郷舎: 'がもうさといえ', 島清興: 'しまきよおき', 織田有楽: 'おだうらく', 織田長益: 'おだながます', 古田重勝: 'ふるたしげかつ', 生駒一正: 'いこまかずまさ', 寺沢広高: 'てらさわひろたか', 筒井定次: 'つついさだつぐ', 有馬豊氏: 'ありまとようじ', 戸田重政: 'とだしげまさ', 戸田勝成: 'とだかつしげ', 平塚為広: 'ひらつかためひろ', 木下頼継: 'きのしたよりつぐ', 大谷吉治: 'おおたによしはる', 大谷吉勝: 'おおたによしかつ', 赤座直保: 'あかざなおやす', 小川祐忠: 'おがわすけただ', 朽木元綱: 'くつきもとつな', 脇坂安治: 'わきざかやすはる', 京極高知: 'きょうごくたかとも', 金森長近: 'かなもりながちか', 加藤嘉明: 'かとうよしあき', 田中吉政: 'たなかよしまさ', 松平忠吉: 'まつだいらただよし', 長束正家: 'なつかまさいえ', 安国寺恵瓊: 'あんこくじえけい', 吉川広家: 'きっかわひろいえ', 毛利秀元: 'もうりひでもと', 長宗我部盛親: 'ちょうそかべもりちか', 池田輝政: 'いけだてるまさ', 浅野幸長: 'あさのよしなが', 山内一豊: 'やまうちかずとよ' };
let ZYOMI = null;
const YOMI_C = new Map();
function yomiOf(name) {
  if (YOMI_C.has(name)) return YOMI_C.get(name);
  const who = String(name || '').replace(/の(?:本陣|備|旗本|先手|後備え|手|隊|勢|鉄砲|弓|槍).*$/u, '').replace(/[・\s].*$/u, '').trim();
  if (!ZYOMI) { ZYOMI = {}; for (const r of ZUKAN_ROWS) { ZYOMI[r[0]] = r[1]; for (const a of String(r[8] || '').split('・')) if (a) ZYOMI[a] = r[1]; } }
  let y = YOMI_FIX[who] || ZYOMI[who] || '';
  if (!y) { try { y = rosterOf(who)?.yomi || ''; } catch (e) { y = ''; } }
  YOMI_C.set(name, y);
  return y;
}
// 旗の形（凸）の備の印
function fuMark(g, a, c, k, ang) {
  // 12/14 kaito（関ヶ原⑥「上を向いているのはおかしい」）：印の凸を備の向き（前）へ回す。地図は +x が右・+z が下
  if (ang != null) { g.save(); g.translate(a, c); g.rotate(Math.PI - ang); g.translate(-a, -c); }
  g.fillStyle = k === 2 ? TURN_COL.mark : k === 1 ? '#d4553b' : '#3d6fd8';
  g.strokeStyle = 'rgba(14,12,10,.85)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(a - 7, c + 5); g.lineTo(a + 7, c + 5); g.lineTo(a + 7, c - 1); g.lineTo(a + 3, c - 1); g.lineTo(a + 3, c - 6); g.lineTo(a - 3, c - 6); g.lineTo(a - 3, c - 1); g.lineTo(a - 7, c - 1); g.closePath();
  g.fill(); g.stroke();
  if (ang != null) g.restore();
}
// 備の向き：本物の隊は隊の向き、軽い大軍・陣立ての備はその向き。向きの分からない物は一番近い敵の備の方
export function entryFace(e, list) {
  const o = e.o || {};
  const f = e.real ? (o._face ?? o.facing) : (e.face ?? o.facing ?? o.face);
  if (Number.isFinite(f)) return f;
  let best = null, bd = Infinity;
  for (const q of list) { if (q.team === e.team) continue; const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2; if (d < bd) { bd = d; best = q; } }
  return best ? Math.atan2(best.x - e.x, best.z - e.z) : null;
}
function drawLegend(g, b, w, fu) {
  if (!LEG1210) return;
  const sides = b.def.mapSides || ['味方', '敵'];
  const rows = [[0, sides[0]], [1, sides[1]]];
  if (b.def.mapTurn && b.def.mapTurn.length) rows.push([2, '寝返り']);
  g.save();
  g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  let tw = 0; for (const [, t] of rows) tw = Math.max(tw, g.measureText(t).width);
  const rh = 17, bw0 = tw + 34, bh0 = rows.length * rh + 8, x0 = w - 74 - bw0, y0 = 8;
  if (x0 < w * 0.62) { g.restore(); return; }   // 狭い画面で上の集計の帯にかかるなら出さない
  g.fillStyle = 'rgba(10,9,7,.78)'; g.fillRect(x0, y0, bw0, bh0);
  g.strokeStyle = 'rgba(194,162,90,.35)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, bw0 - 1, bh0 - 1);
  rows.forEach(([k, t], i) => {
    const cy = y0 + 4 + rh * i + rh / 2, cx = x0 + 14;
    // 色だけに頼らず形も：味方は四角・敵は三角・寝返りは菱
    g.lineWidth = 1.5;
    if (fu) fuMark(g, cx, cy, k);
    else if (k === 0) { g.fillStyle = 'rgba(52,96,200,.85)'; g.strokeStyle = 'rgba(20,50,140,.95)'; g.fillRect(cx - 5, cy - 5, 10, 10); g.strokeRect(cx - 5, cy - 5, 10, 10); }
    else if (k === 1) { g.fillStyle = '#d4553b'; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 6, cy + 5); g.lineTo(cx - 6, cy + 5); g.closePath(); g.fill(); }
    else { g.fillStyle = TURN_COL.mark; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 6, cy); g.lineTo(cx, cy + 6); g.lineTo(cx - 6, cy); g.closePath(); g.fill(); }
    g.fillStyle = '#ece4d2'; g.fillText(t, cx + 12, cy + 0.5);
  });
  g.restore();
}
function drawLand(g, land, w, h, part) {
  if (!land) return;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of part === 'roads' ? land.roads || [] : []) {
    if (!r.pts || r.pts.length < 2) continue;
    const P = r.pts.map(([x, z]) => toScr(x, z));
    for (const [col, lw] of [['rgba(40,34,26,.55)', 6], ['rgba(246,242,232,.92)', 3.5]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]);
      g.stroke();
    }
    if (!r.name) continue;
    // 名前は画面に入っている一番長い区間の真ん中に、線に沿わせて置く
    let best = -1, bi = 0;
    for (let i = 0; i + 1 < P.length; i++) {
      const [a1, c1] = P[i], [a2, c2] = P[i + 1], ma = (a1 + a2) / 2, mc = (c1 + c2) / 2;
      if (ma < 20 || mc < 20 || ma > w - 20 || mc > h - 20) continue;
      const L = Math.hypot(a2 - a1, c2 - c1); if (L > best) { best = L; bi = i; }
    }
    if (best < 40) continue;
    const [a1, c1] = P[bi], [a2, c2] = P[bi + 1];
    let ang = Math.atan2(c2 - c1, a2 - a1); if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;
    g.save(); g.translate((a1 + a2) / 2, (c1 + c2) / 2); g.rotate(ang);
    g.font = '600 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.lineWidth = 3; g.strokeStyle = 'rgba(20,17,13,.85)'; g.strokeText(r.name, 0, -4);
    g.fillStyle = '#f6f2e8'; g.fillText(r.name, 0, -4);
    g.restore();
  }
  g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const pk of part === 'peaks' ? land.peaks || [] : []) {   // 山は備の札の上に（札に隠れて天満山が読めなかった）
    const [a, c] = toScr(pk.x, pk.z);
    if (a < -10 || c < -10 || a > w + 10 || c > h + 10) continue;
    g.fillStyle = '#3a2e1e'; g.strokeStyle = '#f3ead2'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(a, c - 8); g.lineTo(a + 7, c + 5); g.lineTo(a - 7, c + 5); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(243,234,210,.9)'; g.strokeText(pk.name, a + 10, c);
    g.fillStyle = '#2a2116'; g.fillText(pk.name, a + 10, c);
  }
  g.restore();
}

function render(force) {
  if (!M.open || !M.cv) return;
  // 大きさ・縮尺・操作・見聞きした内容が変わった時だけ描く。
  if (!force && !M.dirty && M.bgKey && M.sz && M.cv.clientWidth === Math.round(M.sz.w) && M.cv.clientHeight === Math.round(M.sz.h)) return;
  M.dirty = false;
  const { w, h } = measure();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = M.cv;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); M.bgKey = ''; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.drawImage(terrain(w, h), 0, 0, w, h);
  const b = M.b, s = scale();
  if (LAND1210 && b.def.mapLand) drawLand(g, b.def.mapLand(b), w, h, 'roads');
  // 柵・塀
  g.lineWidth = 2;
  for (const st of b.army.structs) { if (!st.seg) continue; const [a1, c1] = toScr(st.seg[0], st.seg[1]), [a2, c2] = toScr(st.seg[2], st.seg[3]); g.strokeStyle = st.alive ? 'rgba(210,190,140,.85)' : 'rgba(192,69,46,.8)'; g.beginPath(); g.moveTo(a1, c1); g.lineTo(a2, c2); g.stroke(); }
  // 戦が持つ、見聞きした持ち場と後備えの下知。注記は戦の準備時に作って使い回す。
  g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const note of b.def.mapNotes?.(b) || NO_MAP_NOTES) {
    if (!note.text) continue;
    const [a, c] = toScr(note.pos.x, note.pos.z), width = g.measureText(note.text).width + 12;
    if (a < 0 || c < 0 || a > w || c > h) continue;
    g.fillStyle = 'rgba(10,9,7,.92)'; g.fillRect(a - width / 2, c - 24, width, 18);
    g.fillStyle = '#ece4d2'; g.fillText(note.text, a, c - 15);
  }
  // 隊は塊で（味方は青・敵は赤。点だけだと何も読めない）
  for (const e of M.list) {
    if (!e.real) continue;
    const [a, c] = toScr(e.x, e.z), R = Math.max(14, e.r * s * 1.25), tc = isTurn(b, e);
    g.fillStyle = tc ? TURN_COL.fill : e.team === 0 ? 'rgba(52,96,200,.36)' : 'rgba(210,50,34,.38)';
    g.strokeStyle = tc ? TURN_COL.line : e.team === 0 ? 'rgba(20,50,140,.95)' : 'rgba(150,20,10,.95)'; g.lineWidth = 2;
    g.beginPath(); g.arc(a, c, R, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // 札に出ない味方の兵（自分の組・陣の者）も、近い者を一つの青い塊にする
  const cells = new Map();
  for (const u of b.army.units) {
    if (!u.alive || u.type === 'dummy' || u.noTarget || u.team !== 0 || u.isPlayer) continue;
    const key = `${Math.floor(u.pos.x / 20)},${Math.floor(u.pos.z / 20)}`;
    const q = cells.get(key) || { x: 0, z: 0, n: 0, us: [] };
    q.x += u.pos.x; q.z += u.pos.z; q.n++; q.us.push(u); cells.set(key, q);
  }
  for (const q of cells.values()) {
    if (q.n < 3) continue;
    const cx = q.x / q.n, cz = q.z / q.n; let rr = 4;
    for (const u of q.us) rr = Math.max(rr, Math.hypot(u.pos.x - cx, u.pos.z - cz));
    const [a, c] = toScr(cx, cz), R = Math.max(12, (rr + 2) * s);
    g.fillStyle = 'rgba(52,96,200,.34)'; g.strokeStyle = 'rgba(20,50,140,.9)'; g.lineWidth = 2;
    g.beginPath(); g.arc(a, c, R, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // 兵（本物の兵は一人ずつ点で）
  for (const u of b.army.units) {
    if (!u.alive || u.type === 'dummy' || u.noTarget) continue;
    if (u.team !== 0 && !M.list.some((e) => e.real && e.o === u.group)) continue;
    const [a, c] = toScr(u.pos.x, u.pos.z);
    if (a < -4 || c < -4 || a > w + 4 || c > h + 4) continue;
    g.fillStyle = u.isPlayer ? '#f3d98a' : u.team !== 0 ? (u.fleeing ? 'rgba(230,140,120,.6)' : '#ff5a40') : u.isSub ? '#fff3d0' : '#4f86ff';
    g.strokeStyle = 'rgba(10,8,6,.7)'; g.lineWidth = 1;
    g.fillRect(a - 2, c - 2, 4, 4); g.strokeRect(a - 2, c - 2, 4, 4);
  }
  // 軽い大軍は広がりを塗る
  for (const e of M.list) {
    if (e.real) continue;
    const [a, c] = toScr(e.x, e.z), R = e.r * s, tc = isTurn(b, e);
    g.fillStyle = tc ? TURN_COL.fill : e.team === 0 ? 'rgba(52,96,200,.4)' : 'rgba(210,50,34,.42)';
    g.strokeStyle = tc ? TURN_COL.line : e.team === 0 ? 'rgba(20,50,140,.95)' : 'rgba(150,20,10,.95)'; g.lineWidth = 2;
    g.save(); g.translate(a, c); g.rotate(-(e.face || 0));
    g.beginPath(); g.rect(-R, -R * 0.55, R * 2, R * 1.1); g.fill(); g.stroke(); g.restore();
  }
  // 使番：下知は馬の使番が運ぶ。走っている間は、信長から隊へ点線と、母衣を背負った使番の印
  g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const e of M.list) {
    const pd = e.o.lordPend;
    if (!pd || pd.until <= b.t) continue;
    const [a1, c1] = toScr(pd.from.x, pd.from.z), [a2, c2] = toScr(e.x, e.z);
    const k = Math.min(1, (b.t - pd.t0) / Math.max(0.1, pd.until - pd.t0));
    g.setLineDash([4, 4]); g.strokeStyle = 'rgba(243,217,138,.7)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(a1, c1); g.lineTo(a2, c2); g.stroke(); g.setLineDash([]);
    // 使番の今の場所（denrei.js が 0.25 秒ごとに書く）。まだ無ければ道のりの割合で
    const [rx, ry] = pd.x != null ? toScr(pd.x, pd.z) : [a1 + (a2 - a1) * k, c1 + (c2 - c1) * k];
    // 母衣（丸くふくらんだ布）と使番
    g.fillStyle = '#c0452e'; g.beginPath(); g.arc(rx - 3, ry - 4, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f3d98a'; g.strokeStyle = '#14120f'; g.lineWidth = 1.5; g.beginPath(); g.arc(rx, ry, 4, 0, Math.PI * 2); g.fill(); g.stroke();
    const tx = '使番を出した', tw = g.measureText(tx).width + 8;
    g.fillStyle = 'rgba(10,9,7,.85)'; g.fillRect(a1 - tw / 2, c1 + 7, tw, 15); g.fillStyle = '#f3d98a'; g.fillText(tx, a1, c1 + 14.5);
  }
  // 攻める相手を指す時は、敵の隊を朱の輪で示す
  if (M.pick === 'attack') {
    g.strokeStyle = 'rgba(240,120,90,.8)'; g.lineWidth = 2;
    for (const e of M.list) { if (e.team !== 1) continue; const [a, c] = toScr(e.x, e.z); g.beginPath(); g.arc(a, c, Math.max(14, e.r * s) + 3, 0, Math.PI * 2); g.stroke(); }
  }
  // 行き先：使番が走っている間も、着くまで点線と自分が命じた道筋を残す
  g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const e of M.list) {
    if (e.team !== 0) continue;
    const o = e.o;
    let dst = o.lordDest || (e.real && o.order === 'move' ? o.dest : null);
    if (o.lordDest) {
      // 着いた・別の動きに替わった時は消す
      const moving = e.real ? (o.order === 'move' || (o.lordPend && o.lordPend.until > b.t)) : (o.lordOrder === 'move' || (o.lordPend && o.lordPend.until > b.t));
      if (!moving || Math.hypot(e.x - o.lordDest.x, e.z - o.lordDest.z) < 5) { o.lordDest = null; dst = e.real && o.order === 'move' ? o.dest : null; }
    }
    if (!dst) continue;
    const [a1, c1] = toScr(e.x, e.z), [a2, c2] = toScr(dst.x, dst.z);
    g.strokeStyle = 'rgba(236,228,210,.6)'; g.setLineDash([6, 5]); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(a1, c1); g.lineTo(a2, c2); g.stroke(); g.setLineDash([]);
    // 行き先の小旗の印と、向き（引いて並べた時）
    g.fillStyle = '#ece4d2'; g.beginPath(); g.arc(a2, c2, 3.5, 0, Math.PI * 2); g.fill();
    if (dst.face != null) { g.strokeStyle = '#ece4d2'; g.lineWidth = 2; g.beginPath(); g.moveTo(a2, c2); g.lineTo(a2 + Math.sin(dst.face) * 14, c2 + Math.cos(dst.face) * 14); g.stroke(); }

  }
  // 札の押せる範囲は44px以上、札の間は8px。空きがなければ同じ側の札に束ねる。
  const wide = GBZEN && M.view.half > 320, fu = wide && FU1210;
  const bw = fu ? 92 : 76, bh = 44, gap = 8;
  const boxes = [];
  // K1843：自分の矢じりと行き先の旗は札より上に描くので、そこへは札を置かない（旗本の札の字が隠れた）
  const keep = [];
  if (K1843) { const ms = Math.min(1, h / 520), p = b.player.u.pos, d = !S.reduceGuidance && missionTarget(b); const [x, y] = toScr(p.x, p.z); keep.push([x - 20 * ms, y - 20 * ms, 40 * ms, 60 * ms]); if (d && Number.isFinite(d.x) && Number.isFinite(d.z)) { const [x, y] = toScr(d.x, d.z); keep.push([x - 22 * ms, y - 30 * ms, 44 * ms, 52 * ms]); } }
  const over = (q) => keep.some((r) => q[0] < r[0] + r[2] && q[0] + bw > r[0] && q[1] < r[1] + r[3] && q[1] + bh > r[1]) || boxes.some((r) => q[0] < r.q[0] + bw + gap && q[0] + bw + gap > r.q[0] && q[1] < r.q[1] + bh + gap && q[1] + bh + gap > r.q[1]);
  const pri = (e) => (M.sel.has(e.o) ? 0 : 2) + (e.team === 0 ? 0 : 1) + (e.ghost ? (e.big ? 0 : 4) : 0);   // 立っていない布陣の備の札は後（12/10 か：陣立ての五千人を越える大将の備＝南宮山の毛利などは先に札を取る）
  const vis = M.list.filter((e) => { e.bx = null; e.more = 0; e.moreMen = 0; const [a, c] = toScr(e.x, e.z); return !(a < -40 || c < -40 || a > w + 40 || c > h + 40); });
  vis.sort((p, q) => pri(p) - pri(q));
  // 12/15 kaito「地図の札は家ごとの大きな塊で。同じ武将の備を二重にしない」：同じ側・同じ将（〇〇の備・〇〇の手・一／二…）の札が
  //   画面で近い（160px 内）時は、一枚の札に束ねて右下に＋数を出す（下知の選び方は変えない。全戦共通・?gbone=0 で前）
  const gk = (e) => e.team + '|' + (K1843 && e.sq ? '旗本' : e.lead ? String(e.lead).replace(/^.* /, '') : baseName(String(e.name).replace(/の(?:手|備|本陣|隊|後備え?|先手)(?:[・\s].*)?$/u, '')));
  for (const e of vis) {
    const [a, c] = toScr(e.x, e.z);
    if (GBONE && (K1843 || !M.sel.has(e.o))) { const k = gk(e), on = M.sel.has(e.o), host = boxes.find((r) => gk(r.e) === k && (!on || M.sel.has(r.e.o)) && (K1843 ? Math.hypot(r.a - a, r.c - c) : Math.hypot(r.q[0] + bw / 2 - a, r.q[1] + bh + 8 - c)) < 160); if (host) { host.e.more++; if (K1843) host.e.moreMen = (host.e.moreMen || 0) + (e.men ?? e.n); continue; } }   // K1843：全軍を選ぶと同じ手の札がばらけて重なった → 選んだ札どうしも束ね、人数を足す
    // 上の戻る・縮尺・集計と重ならない帯の中で、一番近い空きを選ぶ。
    const left = gap, right = w - bw - 60, top = 62, bottom = h - bh - gap;
    let q = null, best = Infinity;
    const place = (x, y) => {
      const t = [x, y, bw, bh], d = (x + bw / 2 - a) ** 2 + (y + bh + 8 - c) ** 2;
      if (d < best && !over(t)) { q = t; best = d; }
    };
    if (right >= left && bottom >= top) {
      place(Math.max(left, Math.min(right, a - bw / 2)), Math.max(top, Math.min(bottom, c - bh - 8)));
      // 12/10 クラウドさ：戦場の全部を映す時（320m より引いた時）は、札を点のそばの四方だけに置き、空きが無ければ同じ側の札に束ねる（画面いっぱいに札が並んで地図が隠れた）
      if (!q && wide) for (const [ox, oy] of [[0, bh + 16], [bw / 2 + 10, -bh / 2], [-bw / 2 - 10, -bh / 2], [bw + gap, 0], [-bw - gap, 0]]) place(Math.max(left, Math.min(right, a - bw / 2 + ox)), Math.max(top, Math.min(bottom, c - bh - 8 + oy)));
      if (!q && (!wide || K1843 && e.sq)) for (let y = top; y <= bottom; y += bh + gap) for (let x = left; x <= right; x += bw + gap) place(x, y);
    }
    if (q) { e.bx = q; boxes.push({ q, e, a, c }); }
    else {
      let host = null, distance = Infinity;
      for (const r of boxes) { if (r.e.team !== e.team) continue; const d = (r.q[0] - a) ** 2 + (r.q[1] - c) ** 2; if (d < distance) { host = r.e; distance = d; } }
      if (host) host.more++;
    }
  }
  for (const e of vis) {
    const [a, c] = toScr(e.x, e.z);
    const on = M.sel.has(e.o), hv = M.hover === e;
    // 敵は三角の印も（色だけに頼らない）
    const tc = isTurn(b, e);
    if (fu) fuMark(g, a, c, tc ? 2 : e.team !== 0 ? 1 : 0, K1214FACE ? entryFace(e, vis) : null);
    else if (tc && !on) { g.fillStyle = TURN_COL.mark; g.beginPath(); g.moveTo(a, c - 6); g.lineTo(a + 6, c); g.lineTo(a, c + 6); g.lineTo(a - 6, c); g.closePath(); g.fill(); }
    else if (e.team !== 0) { g.fillStyle = '#d4553b'; g.beginPath(); g.moveTo(a, c - 6); g.lineTo(a + 5, c + 3); g.lineTo(a - 5, c + 3); g.closePath(); g.fill(); }
    else { g.fillStyle = on ? '#f3d98a' : '#8fa6c8'; g.fillRect(a - 3.5, c - 3.5, 7, 7); }
    if (!e.bx) continue;
    const [x0, y0] = e.bx;
    // ずらした札は、点までの細い線でつなぐ
    if (Math.abs(x0 + bw / 2 - a) > 2 || Math.abs(y0 + bh + 8 - c) > 2) { g.strokeStyle = 'rgba(236,228,210,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a, c); g.lineTo(Math.max(x0, Math.min(x0 + bw, a)), y0 + bh); g.stroke(); }
    g.fillStyle = e.team === 0 ? 'rgba(20,24,34,.88)' : 'rgba(40,14,10,.88)';
    g.fillRect(x0, y0, bw, bh);
    g.lineWidth = on ? 2.5 : 1;
    g.strokeStyle = on ? '#f3d98a' : hv ? '#ece4d2' : tc ? TURN_COL.card : e.team === 0 ? 'rgba(143,166,200,.9)' : 'rgba(212,85,59,.9)';
    g.strokeRect(x0, y0, bw, bh);
    if (fu) {
      // 布陣図の札：家紋の丸・名は軍の色・下に小さく読み・兵の数は書かない
      g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(x0 + 13, y0 + 15, 10, 0, Math.PI * 2); g.fill();
      g.strokeStyle = tc ? TURN_COL.mark : e.team === 0 ? '#5a86e0' : '#e0664b'; g.lineWidth = 1.5; g.stroke();
      g.drawImage(monImg(e.mon), x0 + 5, y0 + 7, 16, 16);
      const nm = String(e.name).replace(/の(?:備|本陣|隊)$/u, '');
      g.fillStyle = tc ? TURN_COL.card : e.team === 0 ? '#9fbcff' : '#ff9a82';
      g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'left';
      g.fillText(nm, x0 + 27, y0 + 15, bw - 31);
      const yo = yomiOf(e.name);
      if (yo) { g.font = '500 12px system-ui, sans-serif'; g.fillStyle = 'rgba(236,228,210,.82)'; g.textAlign = 'left'; g.fillText(yo, x0 + 5, y0 + 34, bw - (e.more ? 34 : 10)); }   // 束ねた数の札（右下）に読みを隠さない
      g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center';
    } else {
    g.drawImage(monImg(e.mon), x0 + 2, y0 + 3, 18, 18);
    g.fillStyle = '#ece4d2'; g.fillText(e.sq ? numberHint(e.n + (e.moreMen || 0)) : menHint((e.men ?? e.n) + (e.moreMen || 0)), x0 + 48, y0 + 12);
    // 名は札の中に一つだけ（字を重ねない・二重に書かない）
    g.fillStyle = '#ece4d2'; g.fillText(e.moreMen ? String(e.name).replace(/^(旗本|.*の手)・.*$|・[一二三四五六七八九十\d]+$/u, '$1') : e.name, x0 + bw / 2 - (e.moreMen ? 12 : 0), y0 + 33, bw - (e.moreMen ? 30 : 6));
    }
    // 束ねた隊の数
    if (e.more) { const tx = `＋${e.more}`; g.fillStyle = '#f3d98a'; g.fillRect(x0 + bw - 24, y0 + bh - 16, 24, 16); g.fillStyle = '#14120f'; g.fillText(tx, x0 + bw - 12, y0 + bh - 8); }
    // 名は、指している隊と、選んだのが少ない時だけ（重なって読めなくならないように）
  }
  // 今の目標の場所：金の輪と大きな旗
  const dest = !S.reduceGuidance && missionTarget(b);
  if (dest && Number.isFinite(dest.x) && Number.isFinite(dest.z)) {
    const [ga0, gc0] = toScr(dest.x, dest.z), ms = Math.min(1, h / 520);
    g.save(); g.translate(ga0, gc0); g.scale(ms, ms); const ga = 0, gc = 0;
    g.beginPath(); g.arc(ga, gc, 22, 0, Math.PI * 2); g.strokeStyle = '#14120f'; g.lineWidth = 7; g.stroke();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3.5; g.stroke();
    g.lineJoin = 'round'; g.strokeStyle = '#14120f'; g.lineWidth = 3; g.beginPath(); g.moveTo(ga, gc); g.lineTo(ga, gc - 30); g.stroke();
    g.beginPath(); g.moveTo(ga, gc - 30); g.lineTo(ga + 20, gc - 24); g.lineTo(ga, gc - 16); g.closePath(); g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff3ba'; g.fill();
    g.restore();
  }
  // 12/18 二人プレイ：味方の遊び手は橙の矢印と短い名前。図の外なら縁に向きの三角（coop_map_marks.js・?k1218peer=0 で前）。自分の印より先に描き、重なる時は自分を上に
  { const pe = mapPeers(b), ps = Math.min(1, h / 520); if (pe) for (const q of pe) {
    const [qa, qc] = toScr(q.x, q.z), m = 22 * ps;
    if (qa < m || qa > w - m || qc < m || qc > h - m) {
      const cx = w / 2, cy = h / 2, dx = qa - cx, dy = qc - cy, t = Math.min((w / 2 - m) / Math.max(1e-3, Math.abs(dx)), (h / 2 - m) / Math.max(1e-3, Math.abs(dy)));
      drawPeerEdge(g, cx + dx * t, cy + dy * t, Math.atan2(dx, -dy), 13 * ps, 1.6 * ps);
    } else drawPeerArrow(g, qa, qc, Math.PI - (q.heading || 0), 16 * ps, 1.6 * ps, q.name);
  } }
  // 自分：大きな矢じり（向き）と白い輪
  const P = b.player.u.pos, [pa, pc] = toScr(P.x, P.z);
  const pms = Math.min(1, h / 520);
  g.save(); g.translate(pa, pc); g.scale(pms, pms); g.rotate(Math.PI - (b.player.u.heading || 0));
  g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.strokeStyle = '#14120f'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 12); g.lineTo(0, 6); g.lineTo(-12, 12); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = '#14120f'; g.lineWidth = 3.5; g.stroke(); g.fillStyle = '#fff'; g.fill();
  g.restore();
  if (LAND1210 && b.def.mapLand) drawLand(g, b.def.mapLand(b), w, h, 'peaks');
  drawLegend(g, b, w, fu);
  g.fillStyle = '#f3d98a'; g.strokeStyle = 'rgba(10,8,6,.9)'; g.lineWidth = 3; g.font = '700 13px system-ui, sans-serif';
  const me = b.lord ? '信長' : '自分'; g.strokeText(me, pa, pc + 32 * pms); g.fillText(me, pa, pc + 32 * pms);
  // 囲み
  // 引いて並べている線：正面の幅と、向く側の矢印
  if (M.drag && M.drag.mode === 'line' && Math.hypot(M.drag.x - M.drag.x0, M.drag.y - M.drag.y0) > 18) {
    const la = lineArg(toWorld(M.drag.x0, M.drag.y0), toWorld(M.drag.x, M.drag.y));
    const [ma, mc] = toScr(la.pt.x, la.pt.z);
    g.strokeStyle = '#f3d98a'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(M.drag.x0, M.drag.y0); g.lineTo(M.drag.x, M.drag.y); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(ma, mc); g.lineTo(ma + Math.sin(la.face) * 22, mc + Math.cos(la.face) * 22); g.stroke();
    g.lineCap = 'butt';
  } else if (M.drag && M.drag.mode === 'box' && !M.pick && Math.hypot(M.drag.x - M.drag.x0, M.drag.y - M.drag.y0) > 10) {
    g.strokeStyle = '#f3d98a'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    g.strokeRect(Math.min(M.drag.x, M.drag.x0), Math.min(M.drag.y, M.drag.y0), Math.abs(M.drag.x - M.drag.x0), Math.abs(M.drag.y - M.drag.y0));
    g.setLineDash([]);
  }
  M.cv.style.cursor = M.pick ? 'crosshair' : M.hover ? 'pointer' : 'default';
  // 全軍の合計
  let an = 0, am = 0, en = 0, em = 0;
  for (const e of M.list) { if (e.known === false && !e.named && !e.ghost) continue; const n = e.men ?? e.n; if (e.team === 0) { an += n; am += e.m * n; } else { en += n; em += e.m * n; } }   // 12/15：名のある備・布陣の備も数える（見えない備を「—」にしない）
  const sm = sideMen(M.b); if (sm) [an, en] = sm;   // K1843：戦の画面の上と同じ数
  const top = $('gb-top');
  // 味方と敵（見えている分）の兵の多さを一本の帯で。士気は帯の下の細い線
  // 12/15 kaito 関ヶ原「『見える備 姿なし』の字は出さない」：見えない側は空ける。名のある備・布陣の備も両軍の数に入れる
  const mh = (n) => (n > 0 ? menHint(n) : '');
  const html = `<b class="a">${mh(an)}</b><span role="img" aria-label="味方 ${mh(an) || '無し'}、敵 ${mh(en) || '無し'}">両軍</span><b class="e">${mh(en)}</b>`;
  if (top.innerHTML !== html) top.innerHTML = html;
}

function renderSide() {
  if (!M.open) return;
  const b = M.b;
  const s = selected();
  const anyReal = s.some((e) => e.real);
  // 下知の釦（選んでいない時は押せない）。変わった時だけ描き直す（押している間に消えないように）
  const ordHtml = ORDERS.map((o) => {
    const ok = s.length && (o.id !== 'form' || anyReal) && (o.id !== 'fire' || s.some((e) => e.real && e.o.units.some((u) => u.alive && (u.type === 'gun' || u.type === 'bow'))));
    const on = M.pick === o.id || (o.id === 'form' && M.formOpen);
    return `<button type="button" data-ord="${o.id}" ${ok ? '' : 'disabled'} class="${on ? 'on' : ''}" aria-pressed="${on}" title="${BATTLES[b.index]?.id === 'okehazama' ? o.note : o.label}">${icon(o.ic)}<span>${o.label}</span></button>`;
  }).join('');
  const cur = s.length === 1 && s[0].real ? s[0].o.formation : null;
  const formHtml = FORMS.map((f) => `<button type="button" data-form="${f.f}" class="${cur === f.f ? 'on' : ''}" aria-pressed="${cur === f.f}" title="${f.note}">${icon(f.ic)}<span>${f.label}</span></button>`).join('');
  const key = ordHtml + formHtml + M.formOpen + M.multi;
  if (key !== M.sideKey) {
    M.sideKey = key;
    $('gb-ord').innerHTML = ordHtml;
    $('gb-forms').innerHTML = formHtml;
    $('gb-forms').hidden = !M.formOpen;
    const mb = $('gb-multi'); mb.setAttribute('aria-pressed', String(M.multi)); mb.classList.toggle('on', M.multi);
  }
  // 隊の札：家紋・兵の数・士気の帯・いまの下知の一字。使番が走っている間は、使番を出したことだけを示す
  const allies = M.list.map((e, i) => ({ e, i })).filter(({ e }) => e.team === 0 && !e.ghost && !e.view);
  const cards = allies.map(({ e, i }) => {
    const on = M.sel.has(e.o);
    const left = e.o.lordPend && e.o.lordPend.until > b.t ? Math.ceil(e.o.lordPend.until - b.t) : 0;
    const march = e.real && e.o.order === 'path';
    const ordK = e.real ? (e.o.formation === 'yari' && e.o.order === 'hold' ? 'yari' : e.o.order) : e.order;
    const st = march ? '行軍中（着くまで下知できない）' : e.real ? (e.o.order === 'follow' ? 'ついて来る' : ORDER_NAME[e.o.order] || '待つ') : { move: '前進', attack: '攻める', retreat: '退く', hold: '待て' }[e.order] || '控え';
    return `<button type="button" role="option" data-i="${i}" class="gb-card ${on ? 'on' : ''} ${march ? 'off' : ''} ${e.real ? '' : 'far'}" aria-selected="${on}" aria-label="${esc(e.name)}。${e.sq ? numberHint(e.n) : menHint(e.men ?? e.n)}・${esc(st)}${left ? '・使番を出した' : ''}" title="${esc(e.name)}">
      <canvas width="30" height="30" data-mon="${esc(e.mon)}" aria-hidden="true"></canvas><b>${e.sq ? numberHint(e.n) : menHint(e.men ?? e.n)}</b>
      <em aria-hidden="true">${ORD_CHAR[ordK] || '待'}</em>
      ${left ? '<span>使番を出した</span>' : ''}</button>`;
  }).join('');
  if (cards !== M.cardKey) {
    M.cardKey = cards;
    const box = $('gb-list');
    const sl = box.scrollLeft;
    box.innerHTML = cards || '<p class="gb-none">動かせる隊がいない</p>';
    box.scrollLeft = sl;
    for (const c of box.querySelectorAll('canvas[data-mon]')) c.getContext('2d').drawImage(monImg(c.dataset.mon), 0, 0, 30, 30);
  }
  guide();
}
window.addEventListener('keydown', (e) => {
  if (!M.open) return;
  // 割り当てを変えた時も効くよう、押されたキーを既定のキー名に読み替えて見る（画面の字は K() で割り当て後の字を出している）
  const kc = canonical(e.code);
  if (kc === 'KeyM' || e.code === 'F1' || kc === 'KeyH') return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  e.stopPropagation();
  const k = kc;
  if (k === 'Escape') { e.preventDefault(); if (M.pick || M.formOpen) { M.pick = null; M.formOpen = false; renderSide(); } else close(); return; }
  if (e.repeat) return;
  const o = ORDERS.find((x) => `Digit${x.key}` === k);
  if (o) { e.preventDefault(); const bt = document.querySelector(`#gb-ord [data-ord="${o.id}"]`); if (bt && !bt.disabled) orderBtn(o.id); return; }
  if (k === 'KeyA') { e.preventDefault(); selectAll(); return; }
  const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyW: [0, -1], KeyS: [0, 1] }[k];
  if (pan) { e.preventDefault(); M.view.x += pan[0] * M.view.half * 0.2; M.view.z += pan[1] * M.view.half * 0.2; M.bgKey = ''; return; }
  if (k === 'Equal' || k === 'NumpadAdd') { M.view.half = Math.max(30, M.view.half / 1.2); M.bgKey = ''; }
  if (k === 'Minus' || k === 'NumpadSubtract') { M.view.half = Math.min(maxHalf(), M.view.half * 1.2); M.bgKey = ''; }
}, true);

function injectStyle() {
  if ($('gunbai-style')) return;
  const st = document.createElement('style');
  st.id = 'gunbai-style';
  st.textContent = `
#gunbai { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; background: var(--iro-sumi-0,#0e0c09); color: var(--washi); font-family: var(--ui);
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
#gunbai[hidden] { display: none; }
#gunbai .gb-map { position: relative; flex: 1 1 auto; min-height: 0; }
#gunbai canvas#gb-cv { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; }
#gunbai .topback { position: absolute; left: 10px; top: 10px; z-index: 2; }
#gunbai .gb-top { position: absolute; left: 50%; top: 12px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px; padding: 6px 12px; background: rgba(var(--iro-sumi-0-c,10,9,7),.82); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.35); }
#gunbai .gb-top b { font-family: var(--display); font-size: 17px; font-variant-numeric: tabular-nums; min-width: 3ch; }
#gunbai .gb-top b.a { color: var(--iro-ai-1,#b8cbe6); text-align: right; } #gunbai .gb-top b.e { color: var(--iro-shu-1,#f0a08c); }
#gunbai .gb-top b.a::before { content: '味方 '; font: 500 12px var(--ui); color: var(--washi-dim); }
#gunbai .gb-top b.e::after { content: ' 敵'; font: 500 12px var(--ui); color: var(--washi-dim); }
#gunbai .gb-top .bal { position: relative; display: block; width: min(240px, 26vw); height: 10px; background: var(--iro-shu-4,#8a3424); }
#gunbai .gb-top .bal i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--iro-ai,#6f86a8); border-right: 2px solid var(--iro-kin-2,#f3d98a); }
#gunbai .gb-top .bal s { position: absolute; bottom: -5px; height: 2px; }
#gunbai .gb-top .bal .ma { left: 0; background: var(--iro-ai-1,#b8cbe6); } #gunbai .gb-top .bal .me { right: 0; background: var(--iro-shu-1,#f0a08c); }
#gunbai .gb-pick { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); padding: 6px 14px; background: rgba(var(--iro-sumi-0-c,10,9,7),.85); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.4); font-size: 14px; white-space: nowrap; max-width: calc(100% - 140px); overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
#gunbai .gb-pick.act { border-color: var(--iro-kin-2,#f3d98a); color: var(--iro-kin-2,#f3d98a); }
#gunbai .gb-zoom { position: absolute; right: 10px; top: 10px; display: flex; flex-direction: column; gap: 8px; }
#gunbai button { min-height: 44px; min-width: 44px; font: 600 14px/1.1 var(--ui); color: var(--washi); background: rgba(var(--iro-sumi-3-c,44,40,33),.92); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.45); cursor: pointer; padding: 4px 10px; }
#gunbai button:hover:not([disabled]) { border-color: var(--kin); }
#gunbai button.on, #gunbai button[aria-pressed="true"] { background: rgba(var(--iro-shu-c,192,69,46),.6); border-color: var(--iro-kin-2,#f0c070); }
#gunbai button[disabled] { opacity: .38; cursor: not-allowed; }
#gunbai button:focus-visible { outline: 2px solid var(--kin); outline-offset: 2px; }
#gunbai svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
/* 下の帯：下知の釦・構え・隊の札 */
#gunbai .gb-dock { flex: 0 0 auto; display: flex; flex-direction: column; gap: 8px; padding: 8px 10px; background: linear-gradient(180deg, var(--iro-sumi,#1a1611), var(--iro-sumi-0,#0e0c09)); border-top: 2px solid rgba(var(--iro-kin-c,194,162,90),.45); }
#gunbai .gb-ord, #gunbai .gb-forms { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
#gunbai .gb-ord button, #gunbai .gb-forms button { display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px; min-width: 76px; }
#gunbai .gb-forms { padding-bottom: 6px; border-bottom: 1px dashed rgba(var(--iro-kin-c,194,162,90),.35); }
#gunbai .gb-row { display: flex; gap: 8px; align-items: stretch; min-width: 0; }
#gunbai .gb-sel { display: flex; flex-direction: column; gap: 8px; flex: 0 0 auto; }
#gunbai .gb-sel button { min-height: 44px; font-size: 13px; padding: 2px 8px; }
#gunbai .gb-cards { display: flex; gap: 8px; overflow-x: auto; overflow-y: hidden; flex: 1 1 auto; min-width: 0; padding: 2px 2px 4px; scrollbar-width: thin; }
#gunbai .gb-card { position: relative; flex: 0 0 auto; width: 64px; min-height: 44px; height: 76px; font-size: 12px; padding: 4px 3px; display: flex; flex-direction: column; align-items: center; gap: 2px; background: linear-gradient(180deg, var(--iro-ai-5,#2c3446), var(--iro-sumi-2,#1a1f2b)); border: 1px solid rgba(var(--iro-ai-2-c,143,166,200),.55); }
#gunbai .gb-card.far { background: linear-gradient(180deg, var(--iro-sumi-3,#262b36), var(--iro-sumi-2,#171a21)); border-style: dashed; }
#gunbai .gb-card.on { border: 2px solid var(--iro-kin-2,#f3d98a); transform: translateY(-3px); box-shadow: 0 4px 10px rgba(0,0,0,.6); background: linear-gradient(180deg, var(--iro-sumi-4,#4a3a22), var(--iro-sumi-2,#2a2014)); }
#gunbai .gb-card.off { opacity: .5; }
#gunbai .gb-card canvas { width: 30px; height: 30px; }
#gunbai .gb-card b { font: 700 14px/1 var(--ui); font-variant-numeric: tabular-nums; }
#gunbai .gb-card .mb { display: block; width: 52px; height: 5px; background: rgba(0,0,0,.6); }
#gunbai .gb-card .mb i { display: block; height: 100%; background: var(--iro-moegi-2,#9fc28a); }
#gunbai .gb-card .mb.md i { background: var(--iro-kin-2,#e0b44a); } #gunbai .gb-card .mb.lo i { background: var(--iro-shu,#d4553b); }
#gunbai .gb-card em { position: absolute; top: 2px; right: 2px; font: 700 12px/1 var(--display); font-style: normal; color: var(--iro-sumi,#14120f); background: var(--iro-washi-2,#d8cfb8); padding: 2px 3px; }
#gunbai .gb-card .pd { position: absolute; top: 0; left: 0; width: 44px; height: 44px; pointer-events: none; display: grid; place-items: center; background: transparent; }
#gunbai .gb-card .pd span { width: 16px; height: 16px; border-radius: 50%; background: var(--iro-sumi,#14120f); color: var(--iro-kin-2,#f3d98a); font: 700 12px/16px var(--ui); text-align: center; }
#gunbai .gb-none { margin: 0; align-self: center; font-size: 13px; color: var(--washi-dim); }
html:not(.touch) #gunbai #gb-multi { display: none; }
${K1214DEST ? '#gunbai .gb-dock { display: none !important; }' : ''}
/* iPhone 横：帯を低く、字を削る（釦は絵と二字） */
@media (max-height: 460px) {
  #gunbai .gb-dock { padding: 4px 8px; gap: 8px; flex-direction: row; align-items: stretch; }
  #gunbai .gb-ord { flex-wrap: nowrap; display: grid; grid-template-columns: repeat(3, 44px); grid-auto-rows: 44px; gap: 8px; }
  #gunbai .gb-ord button { min-width: 44px; min-height: 44px; padding: 0; justify-content: center; flex-direction: column; gap: 0; font-size: 12px; }
  #gunbai .gb-ord button svg { width: 18px; height: 18px; }
  #gunbai .gb-forms { position: absolute; left: 8px; right: 8px; bottom: 100%; background: rgba(var(--iro-sumi-0-c,14,12,9),.95); padding: 6px; border: 1px solid rgba(var(--iro-kin-c,194,162,90),.45); flex-wrap: nowrap; }
  #gunbai .gb-forms button { min-width: 0; flex: 1; padding: 2px 4px; font-size: 13px; }
  #gunbai .gb-dock { position: relative; }
  #gunbai .gb-sel button { min-height: 44px; }
  #gunbai .gb-card { height: 92px; }
  #gunbai .gb-top { top: 8px; padding: 4px 10px; } #gunbai .gb-top b { font-size: 15px; }
  #gunbai .gb-pick { font-size: 13px; bottom: 6px; }
  #gunbai .gb-zoom { top: 8px; right: 8px; } #gunbai .gb-zoom button { min-height: 44px; min-width: 44px; }
}
@media (prefers-reduced-motion: reduce) { #gunbai .gb-card.on { transform: none; } }
`;
  document.head.appendChild(st);
}
