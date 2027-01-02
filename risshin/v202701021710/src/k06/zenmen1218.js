// ======================================================================
// 12/18 kaito（関ヶ原を遊んで）：
//   「宇喜多と福島は戦っているのに、地図を開くとほかの隊はどこも戦っていない。黒田・細川・加藤・田中・藤堂・京極・井伊・松平も、石田・島津・小西・大谷・平塚・戸田も、
//    布陣図の通りにそれぞれの相手とぶつかって」「近づくと消える兵（頭の上に赤い印が出ない＝描いただけの兵）をやめ、本物の兵に」
//   「兵の密度は半分にしてよいので、その分を左右にも奥にも配って。どこを見ても本物の敵と味方が戦っている状態に」
//   「開戦は井伊の抜け駆け→全ての隊がぶつかる→小早川の寝返り→脇坂ら四隊の寝返り→大谷が崩れる→小西・宇喜多・石田の順に崩れる→島津が敵中を突破」
// 中身：
//   1. 描いただけの兵を出さない：陣立て表の軽い備（depth_plan の sayuFar）・jindate の軽い大軍と激突・zensen1214 の前線と後詰めを、この旗の時は作らない（各所が OFF を見る）
//   2. 前線：布陣図の当たり（docs/fujin/k06_sekigahara.md の「当たり」の表）ごとに、両軍の本物の組を一つずつ（名のある侍大将＋侍・足軽・鉄砲）。
//      口火（数騎の一発目 F.fireT）の後、両方が当たりの所へ寄せて斬り合う。一組の数は本人の周りの半分ほど（携帯 9・PC 14）。崩れたら同じ家の新手を見えない奥から出す。
//      本人の 90m 内の前線は出さない（本人の周りは今までの組と realFocus がやる）。本物の兵の上限は今と同じ（空きの内だけで出す）
//   3. 流れ：大谷の崩れの後、小西→宇喜多→石田の順に崩れ（使番の声と見出し）、島津の退き口で「島津勢、敵中突破」
// 入れ方：b_k06_sekigahara.js の setup で install(rt, P) を一度、update で tick(rt, dt) を毎コマ。?k1218zen=0 で前
// ======================================================================
import { MEM_BUDGET } from '../device_tier.js';
import { drop } from './utsuri.js';
export const ZEN1218 = !/[?&]k1218zen=0(&|$)/.test(globalThis.location?.search || '');
const F21ZENQ = /[?&]f21zenq=1(&|$)/.test(globalThis.location?.search || '');   // 12/18 F21：前線の組を一コマ二人ずつ組む（既定は切）
// 12/19 クラウド k06 持ち主（act bot 携帯 0412 ★★10回「蒲生郷舎の手 (-1008,191)＝戦場の外」→(-992) へ「一息で飛んだ」）：組んだその場で持ち場（anchor）を当たりの所 M へ
//   替えていたので、spawn_hide が「端の群れ − 持ち場」のずれで兵を移し、兵は出た所 at と M の差（七十m）だけ端の群れより外へ出た。持ち場は出た所 at のまま組み、
//   当たりへは歩きで寄せる（着いたら M を持ち場に）。?k1219zh=0 で前
const ZH1219 = !/[?&]k1219zh=0(&|$)/.test(globalThis.location?.search || '');
// K492（台帳・kaito「関ヶ原は目の前に敵がほぼ見えない」）：口火まで前線の取り分（reserve）は空いたまま。その間だけ、本人の行く手の二つの前線（宇喜多の先手の列）に
//   流れの印（抜け駆け・全隊の激突）は口火の直後に満たされ、手前の任務（撃ち倒す・福島勢と打ちかかる）まで済みにしていた（goals5 の「後の印が付けば手前も済」）。その段まで付けない
//   宇喜多の組を三つ、正面に横一列で立たせる（口火まで動かず斬り掛からない）。口火の後はそのまま構えて斬り合う（合計の上限は reserve の内で変わらない）。?try=1 の裏・?k492=0 で前
const Q = globalThis.location?.search || '';
const K492 = (/[?&]try=1(&|$)/.test(Q) || /[?&]k492=1(&|$)/.test(Q)) && !/[?&]k492=0(&|$)/.test(Q);
const PRE492 = [30, -14, 8].map((dz, i) => ({ id: 'pre' + i, name: '宇喜多の先手の前', dz, w: { name: ['宇喜多の手', '宇喜多の二の手', '宇喜多の三の手'][i], lk: 'UKITA', taisho: '浮田の侍大将' } }));   // ①の印（NK）の三十m 先（出だしから六十m）に横一列。前に旗と騎馬

let PCW = false;
// 12/19 一人ひとりの兵の数：遠い五つの前線は小さめ（厚みは数で保つ）、本人の左右の前線は大きく、敵の側（W）を厚く（本人の百m 内に敵が絶えない）
const N_OF = (f, side) => f && f.flank ? (side === 'w' ? (PCW ? 18 : 12) : (PCW ? 11 : 7)) : (PCW ? 7 : 4);
const N_SIDE = () => (PCW ? 7 : 4);
// 前線に取り分ける本物の兵の枠（五つの前線×両軍×一組）。b_k06 の REAL_CAP はこの分を引いた残り
//   記憶の少ない携帯（MEM_BUDGET.real）は合計の上限に合わせて縮める
export const reserve = (pc) => Math.round((5 * 2 * ((pc ? 7 : 4) + 1) + 2 * ((pc ? 19 : 13) + (pc ? 12 : 8))) * (MEM_BUDGET.real ? MEM_BUDGET.real / 250 : 1));

let P = null;
// 前線の表（座標はゲームの広げた後。docs/fujin/k06_sekigahara.md の当たりと、戦場の各隊の持ち場）
//   e・w：東軍・西軍の組の出る所（相手から見えない奥）と、寄せる所（当たり＝両陣の間）。
const FRONTS = [
  { id: 'sasao', name: '笹尾山の前', e: { at: [-300, -330], name: '細川忠興の手', lk: 'HOSO', taisho: '細川の侍大将' }, w: { at: [-640, -300], name: '蒲生郷舎の手', lk: 'ISHIDA', taisho: '蒲生の侍大将' }, meet: [-480, -300] },
  { id: 'kuroda', name: '笹尾山の北', e: { at: [-290, -420], name: '黒田長政の手', lk: 'KUR', taisho: '黒田の侍大将' }, w: { at: [-640, -380], name: '石田の後備え', lk: 'ISHIDA', taisho: '舞兵庫' }, meet: [-470, -390] },
  { id: 'konishi', name: '北天満山の前', e: { at: [-330, -60], name: '田中吉政の手', lk: 'TANAKA', taisho: '田中の侍大将' }, w: { at: [-640, -40], name: '小西の手', lk: 'KONI', taisho: '内藤如安' }, meet: [-490, -45] },
  { id: 'tenma', name: '天満山の前', e: { at: [-330, 165], name: '松平忠吉の手', lk: 'MATSU', taisho: '松平の侍大将' }, w: { at: [-640, 150], name: '宇喜多の手', lk: 'UKITA', taisho: '浮田太郎左衛門' }, meet: [-480, 160] },
  { id: 'fujikawa', name: '藤川台の前', e: { at: [-300, 290], name: '京極高知の手', lk: 'KYO', taisho: '京極の侍大将' }, w: { at: [-660, 290], name: '平塚為広の手', lk: 'OTANI', taisho: '戸田重政' }, meet: [-470, 285] },
];
// 布陣図の持ち場で待つ名のある隊も、開戦の後に自分の前線へ寄せる（大きな地図で全部の隊が相手とぶつかって見える）。
//   本陣（家康・三成・宇喜多・大谷）・松尾山・南宮山・島津は寄せない（史実で動かない／筋書きが動かす）
const JOIN = [
  { re: /^加藤嘉明/, f: 'sasao' }, { re: /^豊臣家の兵/, f: 'sasao' },
  { re: /^竹中重門/, f: 'kuroda' },
  { re: /^金森長近/, f: 'konishi' }, { re: /^小西行長の隊/, f: 'konishi' },
  { re: /^松平忠吉の後備え/, f: 'tenma' },
  { re: /^藤堂高虎/, f: 'fujikawa' }, { re: /^平塚為広・戸田/, f: 'fujikawa' }, { re: /^木下頼継/, f: 'fujikawa' },
];
// 崩れの順（使番の声・見出し）。名で組を探す
const FALL = [
  { id: 'konishi', banner: '小西勢、崩れる', say: '小西勢、崩れ申した！', re: /小西/ },
  { id: 'ukita', banner: '宇喜多勢、総崩れ', say: '宇喜多勢、総崩れにござる！', re: /宇喜多|明石|延原|本多政重|長船|岡越前|宍甘|浮田/ },
  { id: 'ishida', banner: '石田勢、崩れる', say: '石田の陣、崩れたり！', re: /石田|蒲生|舞兵庫|豊臣家の兵/ },
];

export function install(rt, o) {
  P = o; PCW = !!o.pc;
  const groups = [];
  rt.flags._zm = { on: ZEN1218, fronts: FRONTS.map((f) => ({ ...f, E: null, W: null, nE: 0, nW: 0, cool: 0 })), groups, fall: 0, fallT: 0, shimaT: 0 };
  rt.flags._zmG = groups;   // flags の並びに置く（depth_reserve の pruneFar・leashFar が筋書きの組として外す）
}

const alive = (g) => !!g && !g.routed && g.count > 0;
const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);

function list(n, taisho) {
  const gun = Math.max(1, Math.round(n * 0.2)), sam = Math.max(1, Math.round(n * 0.2));
  // 侍大将は名を付けない（遠くの前線で討たれた時に本人の画面へ『〇〇討ち取ったり』が出ない）
  return [{ type: 'samurai', n: 1 }, { type: 'samurai', n: sam }, { type: 'gun', n: gun }, { type: 'ashigaru', n: Math.max(2, n - sam - gun - 1) }];
}

// K492：本人が当たりの二百四十m 内に来たら（百三十m より遠い内に）立てる。一秒に一組まで
function pre492(rt, Z) {
  if (rt.t < (Z.preT || 0)) return;
  Z.preT = rt.t + 1;
  const me = rt.player.u.pos; Z.pre = Z.pre || [];
  for (const [i, f] of PRE492.entries()) {
    if (!f.meet) { f.meet = [P.nk.x - 30, P.nk.z + f.dz]; f.w.at = f.meet; }
    if (Z.pre[i] || dist(me, f.meet[0], f.meet[1]) > 240) continue;
    Z.pre[i] = make(rt, f, 'w', PCW ? 15 : 11);
    Z.preT = rt.t + 0.3;   // 一度に一組（一コマに何組も組まない）
    return;
  }
}

function make(rt, f, side, pre = 0) {
  const s = f[side], team = side === 'e' ? 0 : 1, n = pre || N_OF(f, side);
  // 当たりの七十m 手前（自分の陣の側）から出る（左右の前線は本人から遠い外側へずらす）。本人から百三十m より近ければ spawn_hide が見えない所へ移す
  const at = pre ? { x: f.meet[0] - 4, z: f.meet[1] } : f.flank ? { x: f.meet[0] + (team ? -60 : 60), z: f.meet[1] + f.flank * 55 } : { x: f.meet[0] + (team ? -70 : 70), z: f.meet[1] + (s.at[1] - f.meet[1]) * 0.2 };   const lk = P.looks[s.lk] || P.looks.TOKU;
  const o = { name: s.name, team, faction: team ? 'toyotomi' : 'tokugawa', anchor: { ...at }, fixed: true, facing: team ? Math.PI / 2 : -Math.PI / 2, order: 'move', aggro: 30, seekRange: 40, morale: 100, noRout: true, width: 8 };   // 前線は崩れの段まで退かない（逃げた残りが戦場を横切らない）
  const L = P.dress(pre ? [{ type: 'cavalry', n: 3 }, ...list(n - 3, s.taisho)] : list(n, s.taisho), lk);   // K492：出だしから見える列は騎馬を前に
  // 12/18 F21（?f21zenq=1・既定は切）：前線の一組（十人）を一コマで組むと、その一歩が 18〜31ms 跳ねた（描かず iPhone 見なし 254〜256 秒の細川・黒田・田中の手）。
  //   一コマ二人ずつ（army.queueSpawn）組み、揃った所で当たりへの下知を付ける（組む間の持ち場は出る所 at のまま＝並ぶ所は前と同じ。数・装い・強さは同じ）
  const qo = F21ZENQ ? { queue: (h) => { h._zmQ = false; if (!h.routed) go(h); } } : {};
  const g = team === 0 ? P.allyGroup(rt, { ...o, fullStrength: true, ...qo }, L) : P.enemyGroup(rt, { ...o, ...qo }, L);
  if (!g) return null;
  if (F21ZENQ && !g.count) g._zmQ = true;
  g.dmgMult = 0.25;   // 前線どうしの斬り合いは長く続く（一太刀を四分の一に。数は同じ。討たれて組み直す間の空きを減らす）
  { const me = rt.player.u.pos; if (pre || Math.hypot(me.x - at.x, me.z - at.z) > 130) g.popOk = true; }   // pre：出だしから正面に立っている列は見える所に組む   // 本人から百三十m より遠い自陣の奥で組む（spawn_hide が後詰の群れの所＝戦場の端へ移すと、当たりまで数百m 歩いて着かない）
  g._zm = f.id; g._capOut = true; g._noShed = true; g._rfNoSleep = true; g.noSleepFar = true; g.noFrontline = true;   // 眠らせ（sleepFarFor）・間引き（pruneFar は flags の並びの組を外さない）に掛けない
  const M = { x: f.meet[0] + (team ? -4 : 4), z: f.meet[1] };
  const go = (q) => {
    q.order = 'move'; q.dest = { ...M }; q.arriveRadius = 8; if (!ZH1219) q.anchor = { ...M };
    q.onArrive = (r) => { if (!alive(r)) return; r.order = 'attack'; r.aggro = 26; r.seekRange = 30; r.anchor = { ...M }; r.onArrive = null; };
  };
  if (pre) { g.order = 'hold'; g.noEngage = true; g.facing = Math.PI / 2; }   // K492：口火まで持ち場で構える（tick の「つなぎ」が口火の後に斬り掛からせる）
  else if (!g._zmQ) go(g);
  g._zmBorn = rt.t;
  rt.flags._zm.groups.push(g);
  return g;
}

const K1227RB = typeof location === 'undefined' || !/[?&]k1227rb=0(&|$)/.test(location.search);
// 01/02 クラウド k06 持ち主 K0102ZJ（act bot 携帯 描かず 三本の止まりの足跡：金森長近の隊が (-475,-59) で 257〜417秒、相手の小西行長の隊の侍は 56〜60m 先＝
//   二つとも当たりの所 meet から ±14m の持ち場に「着いた」（四十m 内）と見て attack のまま立ち、探す幅 34m の外で向き合った。加藤嘉明の隊と豊臣家の兵も 36〜54m で同じ）
//   →寄せた名のある隊が誰も斬り合っていない時は、持ち場を当たりの所の ±4m へ詰める（前線の組と同じ幅。数・刃・探す幅は同じ・?k0102zj=0 で前）
const K0102ZJ = typeof location === 'undefined' || !/[?&]k0102zj=0(&|$)/.test(location.search);
// 01/02 08:47 クラウド k06 持ち主 K0102TK（act bot 携帯 描かず 0847：竹中重門の隊の足軽四人が 494秒までに討たれ、将一人（invuln）が
//   石田の後備えの所 (-488,-398) に attack のまま 1027秒まで独りで立った＝『着いて待つ』『行き先無し』三回。名の将は不死なので寄せの輪から外れない）
//   →寄せた隊の手勢（名の無い兵）が尽きたら、将は布陣の持ち場へ下がって構え、寄せの輪から外す（数・刃・出し入れは同じ・?k0102tk=0 で前）
// 01/02 09:40 クラウド k06 持ち主 K0102KM（act bot 携帯 描かず 0939：金森長近の隊が (-486,-60) で『着いて待つ』三回・『行き先無し』一回（272〜337秒）。
//   K0102ZJ で持ち場を当たりの ±4m へ詰めても、相手の組は六十m 内にいるのに探す幅 34m の外で、寄せた隊は構えたまま立った）
//   →寄せた名のある隊が誰も斬り合っていない時は、当たりの六十m 内の一番近い敵（討てる名の無い兵）の所へ歩かせ、着いたら斬り掛からせる（寄せている間と斬り合う間は持ち場へ戻さない。数・刃・探す幅は同じ・?k0102km=0 で前）
const K0102KM = typeof location === 'undefined' || !/[?&]k0102km=0(&|$)/.test(location.search);
const K0102TK = typeof location === 'undefined' || !/[?&]k0102tk=0(&|$)/.test(location.search);
// 01/02 15:30 UTC クラウド k06 持ち主 K0102WB（checklist「K0102KM の寄せが柵の向こうの敵を選ぶ」・act bot 1108 で加藤嘉明の隊が柵の際 (-566,-329) で move のまま五回）：
//   寄せる先の敵に柵・塀の見通し（wallBetween）を足し、柵の向こうの敵は選ばない。着いたかは十六m 内で見て斬り掛かる（六m まで詰めると柵の際で着けずに立つ）。
//   数・刃・探す幅・出し入れは同じ・一秒に一度の輪の中の篩が一つ増えるだけ・?k0102wb=0 で前
const K0102WB = typeof location === 'undefined' || !/[?&]k0102wb=0(&|$)/.test(location.search);
export function tick(rt, dt) {
  const F = rt.flags, Z = F._zm;
  if (!Z || !Z.on || F.ending || !rt.army || !rt.player?.u) return;
  if (K492 && F.fireT == null) pre492(rt, Z);
  if (F.fireT == null || rt.t < F.fireT + 4) return;   // 口火まで静か（freeze1208）
  for (const g of Z.pre || []) if (alive(g) && g.order === 'hold') { g.order = 'attack'; g.noEngage = false; g.fixed = false; g.aggro = 30; g.seekRange = 40; }
  Z.t = (Z.t || 0) - dt; if (Z.t > 0) return; Z.t = 1;
  const me = rt.player.u.pos, cap = reserve(PCW);
  let real = 0; for (const g of Z.groups) if (g && !g.routed) for (const u of g.units) if (u.alive && !u.gone) real++;
  let made = 0;   // 一秒に一組まで（一コマに何組も組まない）
  // 本人の左右の前線（flank）：本人の七十五m 左右・少し前で、隣の前線の名の組がぶつかる。本人が動けば当たりも付いて動く
  //   （どこを見ても本物の兵が斬り合う。kaito 12/18「左右が空っぽ」「密度は半分でよいので左右・奥に配って」）
  if (!Z.flanks) Z.flanks = [-1, 1].map((sg) => ({ id: sg < 0 ? 'L' : 'R', flank: sg, E: null, W: null, cool: 0, meet: [me.x - 30, me.z + sg * 60] }));
  const byZ = [...Z.fronts].sort((a, b) => a.meet[1] - b.meet[1]);
  for (const fl of Z.flanks) {
    const nb = fl.flank < 0 ? [...byZ].reverse().find((f) => f.meet[1] < me.z - 20) || byZ[0] : byZ.find((f) => f.meet[1] > me.z + 20) || byZ[byZ.length - 1];
    fl.e = { ...nb.e, name: nb.e.name.replace(/の手$/, 'の二の手') }; fl.w = { ...nb.w, name: nb.w.name.replace(/の手$/, 'の二の手') }; fl.nb = nb.id;
    const tx = me.x - 30, tz = me.z + fl.flank * 60;   // 本人の六十m 左右（百m の内で見える）
    if (Math.hypot(tx - fl.meet[0], tz - fl.meet[1]) > 30) fl.meet = [tx, tz];
  }
  const flankOff = !!F.otaniDown;   // 西軍の崩れが始まったら左右の前線は新手を出さない（残りは斬り合ったまま）
  for (const f of [...Z.fronts, ...Z.flanks]) {
    f.cool -= 1;
    const near = !f.flank && dist(me, f.meet[0], f.meet[1]) < 90;
    if (f.flank && flankOff) { f.cool = 99; }
    // 崩れた側の前線は、崩れた側を出し直さない（勝った側は寄せたまま）
    const wDown = (f.id === 'fujikawa' && F.otaniDown) || (f.id === 'konishi' && Z.fall >= 1) || (f.id === 'tenma' && Z.fall >= 2) || ((f.id === 'sasao' || f.id === 'kuroda') && Z.fall >= 3);
    for (const side of ['e', 'w']) {
      const k = side === 'e' ? 'E' : 'W';
      if (f[k]?._zmQ || alive(f[k]) && f[k].count >= 3) continue;   // 12/18 F21：一コマ二人ずつ組んでいる間（_zmQ）は崩れた組と見ない
      // 討たれ残りの一、二人は外して新手と入れ替え。映っている残りは外さず、下のつなぎで斬り合わせたまま次の秒に見直す（外し切るまで新手は組まない）
      if (f[k] && !f[k]._zmGone) { let left = 0; for (const u of [...f[k].units]) if (u.alive && !u.gone && !u.name && !drop(rt, u)) left++; if (left) continue; f[k]._zmGone = true; }
      if (side === 'w' && wDown) continue;
      if (near || f.cool > 0 || made || Z.pauseT > rt.t) continue;
      if (real + N_OF(f, side) + 1 > cap) continue;
      f[k] = make(rt, f, side); f.cool = 6; made++;
      if (f[k]) real += N_OF(f, side) + 1;
    }
    // つなぎ：前線の組は当たりの所（meet）の五十m 内で斬り合う。離れた組・ほかの下知で止まった組は当たりの所へ戻して構えさせる（相手を追って戦場を流れない）
    for (const g of [f.E, f.W]) {
      if (!alive(g) || g.order === 'flee') continue;
      if (K1227RB && g._rbHold) continue;   // 12/27 台本の退く道の縛り（b_k06 retreatBind）で縛った組は attack に戻さない（毎秒戻して縛りが前線の組に効かず、本人を追った）
      if (ZH1219 && g._zmBorn === rt.t) continue;   // 12/19：組んだこのコマは持ち場を替えない（spawn_hide が出た所から測る）
      const M = { x: f.meet[0] + (g === f.W ? -4 : 4), z: f.meet[1] }, c = g.center();
      const oc = alive(g === f.W ? f.E : f.W) ? (g === f.W ? f.E : f.W).center() : null, dc = Math.hypot(c.x - M.x, c.z - M.z);
      if (g.order === 'move' && g.dest && Math.hypot(g.dest.x - M.x, g.dest.z - M.z) < 2 && dc > 18 && !(oc && Math.hypot(oc.x - c.x, oc.z - c.z) < 25)) continue;   // 当たりの近く・相手が二十五m 内なら斬り掛かる
      if (dc > 50) { g.order = 'move'; g.dest = { ...M }; g.arriveRadius = 8; g.anchor = { ...M }; g.onArrive = (q) => { if (!alive(q)) return; q.order = 'attack'; q.anchor = { ...M }; q.aggro = 26; q.seekRange = 30; q.onArrive = null; }; continue; }
      if (g.order !== 'attack') { g.order = 'attack'; g.anchor = { ...M }; g.aggro = 26; g.seekRange = 30; g.stay = false; g.fixed = false; g.noEngage = false; g.onArrive = null; }
    }
  }
  // 名のある隊を前線へ（開戦から二十秒の後に一度・それからは一秒ごとに寄せ直す）
  if (rt.t >= F.fireT + 20) {
    if (!Z.joined) {
      Z.joined = [];
      for (const g of rt.army.groups) {
        if (!alive(g) || g.isPlayerSquad || g._zm) continue;
        const j = JOIN.find((x) => x.re.test(g.name || '')); if (!j) continue;
        const f = Z.fronts.find((q) => q.id === j.f); if (!f) continue;
        { const c0 = g.center(); g._zmHome = { x: c0.x, z: c0.z }; }
        g._zmJoin = f; g.noRout = true; g.stay = false; g.fixed = false; g.noEngage = false;
        for (const u of g.units) if (u.name || u.type === 'busho') u.invuln = true;   // 名のある将は前線で討たれない（史実で討たれていない）
        Z.joined.push(g);
      }
    }
    for (const g of Z.joined) {
      if (!alive(g) || g.order === 'flee') continue;
      if (g.team === 1 && g._zmJoin.id === 'fujikawa' && F.otaniDown) { g.noRout = false; P.rout(g); continue; }   // 大谷隊の崩れで藤川の西軍も崩れる
      if (K0102TK && g._zmHome && !g.units.some((u) => u.alive && !u.gone && !u.name && u.type !== 'busho')) {   // 手勢の討ち尽くされた名の将は持ち場へ下がる
        g._zmBack = true; g.order = 'move'; g.dest = { ...g._zmHome }; g.anchor = { ...g._zmHome }; g.arriveRadius = 6; g.noEngage = true;
        g.onArrive = (q) => { if (!alive(q)) return; q.order = 'hold'; q.anchor = { ...q._zmHome }; q.onArrive = null; };
        Z.joined = Z.joined.filter((q) => q !== g); continue;
      }
      if (K0102KM && g._kmT > rt.t) { if (g.units.some((u) => u.alive && (u.target || u.atk))) g._kmT = Math.max(g._kmT, rt.t + 5); continue; }   // 近い敵へ寄せている間（斬り合う間は延ばす）は持ち場へ戻さない
      const f = g._zmJoin, east = g.team === 0, M = { x: f.meet[0] + (east ? 14 : -14), z: f.meet[1] + ((g.units[0]?.id || 0) % 3 - 1) * 12 }, c = g.center();
      const dc = Math.hypot(c.x - M.x, c.z - M.z);
      if (dc > 40) { if (!(g.order === 'move' && g.dest && Math.hypot(g.dest.x - M.x, g.dest.z - M.z) < 2)) { g.order = 'move'; g.dest = { ...M }; g.arriveRadius = 10; g.anchor = { ...M }; g.onArrive = null; } }
      else if (g.order !== 'attack') { g.order = 'attack'; g.anchor = { ...M }; g.aggro = 30; g.seekRange = 34; g.onArrive = null; }
      else if (K0102ZJ && !g.units.some((u) => u.alive && (u.target || u.atk))) {
        const Mc = { x: f.meet[0] + (east ? 4 : -4), z: M.z };
        if (K0102KM) {   // 詰めても相手が探す幅の外なら、当たりの六十m 内の一番近い敵（討てる名の無い兵）の所へ歩かせ、着いたら斬り掛かる（持ち場を替えるだけでは attack の兵は旗の所に立ったまま動かない）
          const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 60, (o) => !o.fleeing && !o.noTarget && !o.invuln && !o.isStruct && !o.isPlayer && !(K0102WB && rt.army.wallBetween?.(c, -1, o.pos)));
          if (e && Math.hypot(e.pos.x - M.x, e.pos.z - M.z) < 60 && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) > 10) {
            const D = { x: e.pos.x, z: e.pos.z };
            g.order = 'move'; g.dest = D; g.arriveRadius = K0102WB ? 16 : 6; g.anchor = { ...D }; g._kmT = rt.t + 25;
            g.onArrive = (q) => { if (!alive(q)) return; q.order = 'attack'; q.anchor = { ...D }; q.aggro = 30; q.seekRange = 34; q.onArrive = null; };
            continue;
          }
        }
        if (!g.anchor || Math.hypot(g.anchor.x - Mc.x, g.anchor.z - Mc.z) > 1) g.anchor = Mc;
      }
    }
  }
  // 崩れた家の前線の組も退く（大谷の崩れで平塚・戸田の手、三家が崩れ終われば西軍の前線は全て）
  if (F.otaniDown) for (const g of Z.groups) if (alive(g) && g.team === 1 && g.order !== 'flee' && (Z.fall >= 3 || /平塚|戸田|大谷/.test(g.name || ''))) { g.noRout = false; P.rout(g); }
  // 流れ：大谷の崩れの後、小西→宇喜多→石田の順に崩れる（間は二十五秒。石田が先に崩れた時は残りを続けて）
  if (F.otaniDown && Z.fall < FALL.length) {
    const gap = F.sakonDown ? 3 : 25;
    if (rt.t > (Z.fallT || F.otaniDown) + gap) { fall(rt, FALL[Z.fall]); Z.fall++; Z.fallT = rt.t; }
  }
  if (F.step >= 12 && !Z.shimaT) { Z.shimaT = rt.t; rt.banner('島津勢、敵中突破'); rt.say('使番', '島津勢、敵の真ん中を割って退きまするぞ！', 3.5); }
}

// 12/23 17:20 UTC クラウド k06 持ち主（台帳 14:35 の [未]：④⑤の「明石の槍の手」十三〜十八人が毎度二人で生まれた）：共通の上限 K1270（units.js spawnSteps・REALCAP_Q）は
//   前線の組（_capOut）も数えるので、本人へ打って出る新手の時に空きが無い。新手を出す直前（b_k06 の room）に、本人の九十m より遠い前線の名の無い兵を出す数だけ外し、
//   二十秒は前線の新手を組まない（外した所をすぐ埋め直さない）。名のある将・本人の近くの前線は残す。?k1223zy=0 で前
export const ZY1223 = !/[?&]k1223zy=0(&|$)/.test(globalThis.location?.search || '');
export function yieldRoom(rt, n) {
  const Z = rt.flags?._zm;
  if (!ZY1223 || !Z || !Z.on || n <= 0) return 0;
  const me = rt.player?.u?.pos; if (!me) return 0;
  const cand = [];
  for (const g of Z.groups) if (g && !g.routed) for (const u of g.units) if (u.alive && !u.gone && !u.name && u.type !== 'busho' && !u.isBanner && !u.mounted) { const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z); if (d > 90) cand.push([d, u]); }
  cand.sort((a, b) => b[0] - a[0]);
  let k = 0;
  for (const [, u] of cand) { if (k >= n) break; if (drop(rt, u)) k++; }
  Z.pauseT = rt.t + 20;
  return k;
}

function fall(rt, x) {
  rt.banner(x.banner);
  rt.say('使番', x.say, 3);
  for (const g of rt.army.groups) {
    if (!alive(g) || g.team !== 1 || g.isPlayerSquad || !x.re.test(g.name || '')) continue;
    if (g.units.some((u) => u.alive && u.mustLive && u.name === '石田三成') && !rt.flags.sakonDown) { g.morale = Math.min(g.morale ?? 50, 30); continue; }   // 三成の旗本は任務（笹尾山）が崩す
    g.noRout = false; g.stay = false; g.fixed = false; P.rout(g);
  }
}

// 任務の札に挟む歴史の流れ（b_k06 の goals5。after＝G15 の何番の後に置くか）
export const FLOW = [
  { after: 2, text: '〔流れ〕井伊直政・松平忠吉の抜け駆けで戦が始まる', noun: '井伊の抜け駆け', check: (F) => F.fireT != null && (!K492 || F.step >= 3) },
  { after: 3, text: '〔流れ〕両軍の全ての隊が布陣図の相手とぶつかる', noun: '全隊の激突', check: (F) => (!K492 || F.step >= 4) && !!F._zm && F._zm.fronts.filter((f) => f.E || f.W).length >= 4 },
  { after: 7, text: '〔流れ〕松尾山の小早川勢が寝返り、大谷隊へ攻め下る', noun: '小早川の寝返り', check: (F) => !!F.flipT },
  { after: 8, text: '〔流れ〕脇坂・朽木・小川・赤座の四隊も寝返る', noun: '四隊の寝返り', check: (F) => !!F.wakiT },
  { after: 9, text: '〔流れ〕大谷隊が崩れる', noun: '大谷隊の崩れ', check: (F) => !!F.otaniDown },
  { after: 10, text: '〔流れ〕小西・宇喜多・石田の順に西軍が崩れる', noun: '西軍の崩れ', check: (F) => !!F._zm && F._zm.fall >= 3 },
  { after: 11, text: '〔流れ〕島津勢が敵中を突破して退く', noun: '島津の退き口', check: (F) => !!F._zm?.shimaT },
];

// 描いただけの兵を作らない（各所がこれを見る）
export const noPainted = () => ZEN1218;
