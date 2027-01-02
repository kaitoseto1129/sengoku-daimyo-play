// 全戦の「目標5つ」（kaito 11/2 Q「目標がどんどん変わりすぎ。5つ全部を最初から出し、済んだ物にチェック。達成した数で星1〜5。
//   大将を自分で討たずに終わったら星が下がる」・O「倒す数を出す」）。
//   目標は戦の始めに一度だけ決め、戦の間は並びを変えない。済んだ物は戻さない。果たせなくなった物（大将を味方が討った・時が過ぎた）は fail。
//   並べ方（どの戦も同じ）：戦の段（stages.js）の一行 → 敵の大将を自分で討つ → 時のうちに勝つ → 敵を何人討つ → 深手を負わずに勝つ、で5つまで埋める。
//   段が多い戦は後ろの段（勝ちにつながる段）を残す。稲生だけは段の中の目標から5つを選ぶ（B 節の作り）。
//   目当て（target）：今の目標の相手と場所。右上の地図のひし形・地面の矢印・頭上の名前（goal_sign.js）が同じ物を指す。
import { K1501 } from './k1501_make.js';
import { ninmuRows } from './k1228_ninmu.js';
import { STAGES, stageNow, KILLS } from './stages.js';
import { missionTarget } from './mission_pin_target.js';
import { goalCountText } from './goal_count.js';
import { taskNow } from './k1489_task.js';
import { K1848, ninmuMap } from './ninmu10.js';
import { HIST_OUTCOME } from './battle_outcome.js';
import * as IG from './b_inou_goals.js';
import { GOALS15 as OG15 } from './okehazama/goals.js';
import { GOALS15 as MG15 } from './moribe/goals.js';
import { GOALS15 as SG15 } from './sunomata/goals.js';
import { K1348 } from './mission_icons.js';
import { jikanOn, jikanPin, jikanTask, JIKAN } from './k780_jikan.js';
// 12/28 13時 UTC クラウド sune 持ち主（650秒の GS：逆寄せの間、名で探す goalTarget が波の頭でない同じ名の将＝本人から二百四十m 北を当てた）：
//   逆寄せの間は、頭上の▼と同じ波の頭（jikanPin）を先に取る（地図・行き先の印・▼が同じ兵を指す。全戦共通・?k1228gj=0 で前）
const K1228GJ = !/[?&]k1228gj=0\b/.test(globalThis.location?.search || '');
import { sunomataNorthStopped, sunomataPincerDone, sunomataBossStopped } from './sunomata_goals.js';

const KILL_N = 8;          // 「敵を何人討つ」の数
const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十'];
const won = (rt) => rt.tracker?.main === true;
const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);
const K185_ON = typeof location === 'undefined' || !/[?&]k185=0(&|$)/.test(location.search);
// 12/09 クラウドわ（おかしい所 532）：越前の殿が崩れた後の目標の字（済んでいない一番新しい主の任務）
const ECH_TXT = typeof location === 'undefined' || !/[?&]echtxt=0(&|$)/.test(location.search);
const K1268SEQ = typeof location === 'undefined' || !/[?&]k1268seq=0(&|$)/.test(location.search);
// 12/27 クラウド 手取川の一時間の持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎて離脱される」・全戦の一か所・docs/specs/k1497_quiet_1227.md）：
//   手取川・天王寺・伏見・真田丸・今福が戦ごとに「歩くだけの行」を畳んでいた根は、右上の行が段を一つずつ写し、本人が一人も討たずに済んだ行にも緑の ✓ と大きな印が出る事。
//   本人の討ちが 0 のまま済んだ段の行（最後の行・大将の行は除く）は「静かな済」：緑の ✓・弾み・大きな済みの印を出さず、薄い字で残す（行の数・字・段の進み・勝ちの決めは同じ）。?k1227q=0 で前
const K1227Q = typeof location === 'undefined' || !/[?&]k1227q=0(&|$)/.test(location.search);
// 12/29 K1756 C3（文句表 1-5-2「段が多く、短い段と達成の✓が続く」33戦・K1497）：K1227Q の静かな済を、本人が討っていても四十五秒より短く済んだ段にも広げる（大きな「功」の印は骨を折った段だけ）。
//   12/28 夜の全戦の旗切の通し 31 戦：段の替わり 118 回・四十五秒未満 24 回（うち討0 で静か 16・討ありで大きな印 8）。既定で入（K1794）・?k1756q=0 で前
const K1756Q = typeof location === 'undefined' || !/[?&]k1756q=0(&|$)/.test(location.search);
// K1886 甲3（12/30 長の決め）：結果の札の「戦わずに済んだ」は本当に何もしていない段だけ（討たず・敵の12m内にも居ず・15m も動かず）。戦の中の小さい済（quiet）は前のまま。?k1886q=0 で前
const K1886Q = !/[?&]k1886q=0(&|$)/.test(globalThis.location?.search || '');
const K1756T = typeof location === 'undefined' || !/[?&]k1756t=0(&|$)/.test(location.search);
// 12/25 ⑤の九：小田原の「官兵衛を本丸の門まで送る」が使い（段14）の前に済んでいた（11/18 に kuzure の段が入って番号が一つずれ、at(12) は評定の次）。?g1225od=0 で前
const G1225OD = typeof location === 'undefined' || !/[?&]g1225od=0(&|$)/.test(location.search);
const K1254CNT = typeof location === 'undefined' || !/[?&]k1254cnt=0(&|$)/.test(location.search);   // K1254：字の「〇人」を札の分母に
// 12/31 K1891（山崎：五の段と六の段「御坊塚の殿を破る」が同じ時に済み、殿の段は始まった所で済の印が付いた・4 本中 4 本）：
//   戦がまとめ名（def.missionGroups）で任務を出す時、まとめ名が最後の段の字と同じだと、まとめの最初の段に入っただけで最後の段まで来たと数えていた。
//   まとめ名で合った時は、同じまとめの一番手前の段まで来たとだけ数える。?k1891dj=0 で前
const K1891DJ = typeof location === 'undefined' || !/[?&]k1891dj=0(&|$)/.test(location.search);
// 字が合っても、自分の見分けを持つ段（own）がまだ済んでいなければ、そこより先へは飛ばさない（山中城：主の任務の字が段の頭から「本丸の…」で、二の丸の守りが 13 人立ったまま済になった）
function ownFirst(G, j) {
  for (let i = 0; i < j; i++) if (G.goals[i].own && !G.done[i]) return i;
  return j;
}
function groupHead(rt, G, j, tx) {
  const gs = rt.def?.missionGroups;
  const g = gs && gs.find(([, name]) => name === tx);
  if (!g) return j;
  const i = G.goals.findIndex((q) => q.kind === 'stage' && g[0].test(q.text || ''));
  return i >= 0 && i < j ? i : j;
}
const K1891EC = typeof location === 'undefined' || !/[?&]k1891ec=0(&|$)/.test(location.search);
const K0102EKM = typeof location === 'undefined' || !/[?&]k0102ekm=0(&|$)/.test(location.search);   // 越前：観音丸の郭で守る間の右上の札を『守れ』に
const ECH_LAST = K1891EC ? '峠道を進み、残る一揆勢を討て' : '西光寺真敬を討ち、残る一揆を崩す';
function echAfterText(rt) {
  if (!ECH_TXT || !rt?.flags?.echFuchu) return null;
  const o = (rt.objectives || []).filter((x) => x && x.kind === 'main' && x.id !== 'main' && x.text && !x.state).pop();
  return o ? o.text : '峠道を追い、踏みとどまる一揆勢を打ち破る';
}
const aliveIn = (gs) => (gs || []).reduce((n, g) => n + (g?.units || []).reduce((m, u) => m + (u.alive && !u.gone && !u.fleeing ? 1 : 0), 0), 0);
const allIn = (gs) => (gs || []).reduce((n, g) => n + (g?.units?.length || 0), 0);

// 目標の字から、相手の呼び名を取る（「後ろの弓組を討つ」→「後ろの弓組」・「雨に紛れ、今川の本陣へ迫る」→「今川の本陣」）
const K1211OKE = typeof location === 'undefined' || !/[?&]k1211oke=0(&|$)/.test(location.search);   // 桶狭間の待つ段を外す（下の okehazama）
const K1211_6 = typeof location === 'undefined' || !/[?&]k1211_6=0(&|$)/.test(location.search);
export function goalNoun(text) {
  const last = String(text || '').split('、').pop();
  const m = /^(.+?)(?:を|へ|まで|に)/.exec(last);
  let n = m ? m[1] : '';
  // 12/11 kaito 実機 6（全戦共通）「名前の札は『隊長』だけでよい（『街道で隊長』等の余計な字を出さない）」：
  //   「街道で隊長についていけ」「砦の前で柴田勢を押し返せ」の「〜で」は場所の字なので、頭上の札には相手の名だけを残す（?k1211_6=0 で前）
  if (K1211_6 && n.includes('で')) { const t = n.slice(n.lastIndexOf('で') + 1); if (t.length >= 2) n = t; }
  // 12/05 クラウド 道明寺の持ち主（⑥写真 320秒：東岸の旗の上に「豊臣勢が退く」の字の札が浮いた）：「豊臣勢が退くまで敵を討て」の「〜が退く」は
  //   相手の名でなく時の決め（動きの句）。「〇〇が＋動き」で終わる字は相手の名にしない（全戦共通・同じ根）
  return n.length >= 2 && n.length <= 9 && !/^(敵|雨|時|組)$/.test(n) && !/が.*[くぐすつぬぶむるう]$/.test(n) ? n : '';
}

// 段の目標は段の進みで済ませる。勝ちの印（tracker.main）は戦が締まってから見る（途中で立った勝ちの印で全部に ✓ を付けない。11/5 小谷）
//   数は段の進みと同じ数え方（stages.js の KILLS・寄せ）を先に使う。目標の字に合う組の数で数えると、前の段で減った同じ名の組の「28／29」が出て、
//   百五十秒動かずに止まって見えた（11/8 夜 天王寺・岡山の通し）。段の数が無い時だけ、字に合う組で数える（下の foeCount）
// 01/01 iMac JPjoy 六十九本目（五十五本目 21:22 の残り・姉川 5:ooooo-／信貴山 4:oooo-）：勝って逆寄せも退け終え、勝ちの締め（flags.ending と勝ちの印）に入っても、
//   最後の段の行は結果の札（rt.over）まで済にならず、表が済まないので退け終えた逆寄せの字が締めの 16〜30 秒 残った（hud_goals.js の K0101KF は表が全部済んだ時だけ外す）。
//   逆寄せを退け終えた後の勝ちの締めは「締まった」に数える。その段まで来ている行だけ（飛ばした段は前の通り結果の札で）・逆寄せの前と間・続きの段の間・逆寄せの無い戦は前の通り。?k0101hz=0 で前
const K0101HZ = typeof location === 'undefined' || !/[?&]k0101hz=0(&|$)/.test(location.search);
const shimeta = (rt, k) => rt.over || (K0101HZ && !!rt.flags?.ending && (rt._k780j?.done === true || (rt.t || 0) >= JIKAN.MIN) && rt.flags.k652m !== 'on' && !jikanOn(rt) && (stageNow(rt)?.i ?? 0) >= k);
function stageGoal(k, text) {
  return { kind: 'stage', k, text, stageCount: true, kuzure: true, count: (rt) => { const s = stageNow(rt); return s && s.i === k ? s.count || null : null; }, check: (rt) => (won(rt) && shimeta(rt, k)) || (stageNow(rt)?.i ?? 0) > k };
}
// まだ済んでいない段の数（最後の段を除く）。0 なら勝ちに締めてよい（kaito 十1「全部果たすまで勝ちにしない」・どの戦も）。
//   段の定義（stages.js）のある戦は、最後の段に入っている事。無い戦は def.goals5 の段の目標（最後を除く）が済んでいる事。
//   勝ちの印（tracker.main）は見ず、段の進みだけで決める。
export function stagesLeft(rt) {
  if (!rt || rt.def?.town || rt.def?.dojo) return 0;
  const list = STAGES[rt.def?.key];
  if (list) { const s = stageNow(rt); return s ? Math.max(0, list.length - 1 - s.i) : 0; }
  const G = rt.def?.goals5 && ensure(rt);
  if (!G) return 0;
  const idx = G.goals.map((g, i) => (g.kind === 'stage' ? i : -1)).filter((i) => i >= 0);
  idx.pop();
  let n = 0;
  for (const i of idx) {
    if (G.done[i] || G.pass[i]) continue;
    let ok = false;
    try { ok = !!G.goals[i].check(rt); } catch (e) { ok = false; }
    if (!ok) n++;
  }
  return n;
}
function bossGoal(name) {
  return {
    // ほかの者が討っても済になるので「自分で討つ」とは書かない（kaito 11/3 K188：自分で討たずに勝つのはおかしい）
    kind: 'boss', name, text: `${name}を討ち取る`,
    check: (rt) => !!rt._g5?.own.has(name) || !!rt._g5?.dead.has(name),   // ほかの者が討っても進む（kaito 11/3 AV14）
    fail: (rt) => { const u = bossUnit(rt, name); return !rt._g5?.own.has(name) && !rt._g5?.dead.has(name) && rt.over && !!u; },
  };
}
function killGoal(n) {
  return { kind: 'kills', n, text: `敵を${NUM[n] || n}人討つ`, count: (rt) => [Math.min(n, rt.stats?.kills || 0), n], check: (rt) => (rt.stats?.kills || 0) >= n };
}
function hurtGoal() {
  return { kind: 'hurt', text: '深手を負わずに勝つ', check: (rt) => won(rt) && !rt._g5?.deep, fail: (rt) => !!rt._g5?.deep };
}
// 時の制限は目標一つ一つにかける（kaito 11/3 AP8）。今の目標になった時から数え、過ぎたら ✕（星は戻らない）。目当てと進みは続く
//   11/6 共通の係：kaito の物差し（五1 画面の字は名前・人数・目標・命と疲れだけ／十一1 分からない目標を勝手に失敗にしない／十二3 何もしないうちに負けにしない）で、
//   全戦に掛けていた既定の時（段200秒・主420秒・大将300秒）はやめた。戦が自分で sec を書いた目標だけ時を持つ（右上に時計は出さない）
const SEC = {};
const withSec = (g) => (SEC[g.kind] && !g.sec ? { ...g, sec: SEC[g.kind] } : g);
const flag = (k) => (rt) => !!rt.flags?.[k];

// 稲生（B 節）：先手 → 弓組 → 二の備 → 美作守 → 時のうち。崩す備は倒した数を出す
const OWN = {
  // 姉川の全段（stages.js と同じ字）。物見や押し合いを続けても、
  // 見えない時間制限だけで目標に失敗の印を付けない。
  anegawa: () => (STAGES.anegawa || []).map((s, k) => stageGoal(k, s[0])),
  inou: () => [
    // 11/10 docs/ino_spec_1109.md：右上は今の段の一行だけ。済みは段が進んだ時
    ...IG.INO_STEPS.map((k, i) => ({ kind: 'stage', k: i, text: IG.INO_GOALS[k], textOf: k === 'scout' ? (rt) => rt.flags.ph === 'scout' ? rt.def.missionHeading(rt) : IG.INO_GOALS.scout : undefined, check: (rt) => !!rt.flags.result || IG.inouStep(rt) > i })),
  ].map((g) => ({ ...g, sec: 1e6 })),
  // 森部（11/3 p100_moribe・docs/battle_refs/moribe.md）：楡俣川を渡る → 北岸で先手 → 森部の野で両将の槍列 → 両将の一人を自分で討つ → 墨俣への道で殿。
  //   どれも場所と行い。敵を何人討つ・「崩す」は使わない（標準 三-1・11/4 moribe）
  moribe: () => {
    const F = (rt) => rt.flags;
    return [
      { kind: 'stage', k: 0, text: MG15.kishi, noun: '南岸の柳の陰', check: (rt) => !!F(rt).m15?.kishiDone || !!F(rt).signal },   // 11/8 十五分の構成（prototype/src/moribe/）
      { kind: 'stage', k: 0, text: '楡俣川を渡り、北岸の畦へ上がる', noun: '北岸の畦', check: (rt) => !!F(rt).pointReached || !!F(rt).signal },
      { kind: 'stage', k: 1, text: '楡俣川の北岸の畦で斎藤の先手を押し返す', noun: '川岸の敵', check: (rt) => !!F(rt).vBroken || F(rt).stage === 'hold' || F(rt).stage === 'press', groups: (rt) => [F(rt).V] },
      { kind: 'stage', k: 1, text: MG15.aze, noun: '斎藤の物頭', check: (rt) => !!F(rt).m15?.azeDone || F(rt).stage === 'hold' || F(rt).stage === 'press' },
      { kind: 'stage', k: 1, text: MG15.yumi, noun: '弓・鉄砲衆', check: (rt) => !!F(rt).m15?.yumiDone || F(rt).stage === 'press' },
      { kind: 'stage', k: 1, text: '森部の野で敵の槍の列を止める', noun: '敵の槍の列', check: (rt) => F(rt).stage === 'press',
        groups: (rt) => [F(rt).M, F(rt).N, ...(F(rt).reserves || [])] },
      // 11/6 fixc：公記の討ち手は長井＝服部平左衛門・日比野＝恒河久蔵。名の無い足軽の自分が両将を討つのは史料に合わない。
      //   自分の手柄は両将の旗本の侍を討つ事にし、果たすまで勝ちにしない（b_moribe.js）。
      { kind: 'stage', k: 2, text: '長井・日比野の旗本の侍を討つ', noun: '旗を守る侍', check: (rt) => !!F(rt).ownHatamoto,
        groups: (rt) => [F(rt).HM, F(rt).HN] },
      { kind: 'stage', k: 2, text: '墨俣への道で敵の殿を破る', noun: '退く敵', check: (rt) => won(rt) || K185_ON && !!F(rt).k652m,   // おかしい所 185：殿を破って続きの段へ移ったら済（?k185=0 で前）
      groups: (rt) => F(rt).shingari || [] },
    // 数や時計は添えず、告げていない期限で目標を失敗にしない。退却は戦側の下知で決める。
    ].map((g) => ({ ...g, count: () => null }));
  },
  // 八王子城（11/4 p100）：大手 → 曳橋で打って出た敵を迎え撃つ → 付け入り → 尾根の三つの曲輪 → 本丸の中山勘解由。人数を討つ目標は置かない
  t11_hachioji: (rt) => {
    // 11/8 15分の構成：段の番は戦の側の名の表（b_t11_hachioji.js の dpIx）から引く
    const X = rt.def.dpIx || {};
    const dpi = (r) => (r.flags.dp ? (r.flags.dp.on ? r.flags.dp.i : 99) : -1);
    const cur = (k) => (r) => (dpi(r) === k ? r.flags.dp.cur?.groups || [] : []);
    return [
      { kind: 'stage', k: 0, text: '霧の谷を進み、大手の木戸へ', noun: '大手の木戸', check: (r) => won(r) || dpi(r) >= X.ote, groups: cur(X.sanroku) },
      { kind: 'stage', k: 1, text: '山下曲輪で、近藤の組を討つ', check: (r) => won(r) || dpi(r) >= X.bridge, count: (r) => STAGES.t11_hachioji[1][3](r) },
      { kind: 'stage', k: 2, text: '曳橋で打って出た北条勢を迎え撃つ', noun: '打って出た敵', check: (r) => won(r) || !!r.flags.sallyBack, groups: (r) => (r.flags.sallyG && !r.flags.sallyBack ? [r.flags.sallyG] : []) },
      { kind: 'stage', k: 3, text: '退く敵に続き、冠木門へ攻め入る', noun: '冠木門', check: (r) => won(r) || dpi(r) >= X.sakamichi },
      { kind: 'stage', k: 4, text: '尾根の急な坂を、金子丸の下まで登る', noun: '尾根の坂', check: (r) => won(r) || dpi(r) >= X.kaneko, groups: cur(X.sakamichi) },
      { kind: 'stage', k: 5, text: '金子丸を落とす', check: (r) => won(r) || dpi(r) >= X.hon, count: () => null },
      // この戦は本人の止めが条件。共通の「他の者が討っても達成」を引き継がない。
      { ...bossGoal('中山勘解由'), k: 6, text: '本丸で中山勘解由を自分で討つ', check: (r) => !!r._g5?.own.has('中山勘解由'), fail: (r) => !!r.over && !r._g5?.own.has('中山勘解由') },
      { kind: 'stage', k: 7, text: '本丸の奥で、最後まで残る城兵を討つ', noun: '本丸の奥', check: won, groups: cur(X.rakujo) },
    // K1756-112（文句表「37/52 の数が何か分からない」）：人数を討つ目標は置かない（上の決まり）。隊を持つ段に自動で出る「討った数/全部」を消す。?k1756b8=0 で前
    ].map((g) => (/[?&]k1756b8=0\b/.test(typeof location === 'undefined' ? '' : location.search) ? g : { ...g, count: () => null }));
  },
  // 桶狭間（11/4 jin）：史実の順（中島砦を出て谷の出口へ → 雨の後に坂道の守り → 幕の前の旗本 → 幕の入口 → 退く義元を毛利が討つ）。
  //   首を取ったのは毛利新介なので「自分で討つ」は置かない。敵を何人討つは使わない（AW3）
  // 墨俣（11/4 jin・docs/battle_refs/sunomata.md）：伝承の順（北の口の先手 → 西の柵の二の手 → 三の手の北の旗印 →
  //   伏兵が西の外へ出て最後の寄せを挟み、退ける）。運搬の護衛を含め五つ。敵を何人討つは置かない
  // 12/29 K1756-92（文句「任務 2 の 7/13 が 252〜443 秒動かない」）：この三段は寄せの組が崩れて退いた時に済む。字に合う組の頭数の数えは、後ろで待つ者まで入れて
  //   途中の数で止まって見えるので出さない（行き先はピンで分かる）。?k1756b=0 で前
  sunomata: () => {
    const F = (rt) => rt.flags, SUNO_NC = K1756B ? { count: () => null } : null;
    return [
      { kind: 'stage', k: 0, text: SG15.hakobi, noun: '川岸', check: (rt) => !!F(rt).s15?.hakobiDone },   // 材木護衛の実際の完了で判定する。
      { kind: 'stage', k: 0, text: '北の門で敵を止める', noun: '北の柵の口', ...SUNO_NC, check: (rt) => won(rt) || (F(rt).wave || 0) >= 2 },
      { kind: 'stage', k: 1, text: '西の柵で次の敵を止める', noun: '西の柵', ...SUNO_NC, check: (rt) => won(rt) || (F(rt).wave || 0) >= 3 },
      { kind: 'stage', k: 2, text: '北の柵で最後の敵を止める', noun: '三の手の旗印', ...SUNO_NC, check: (rt) => sunomataNorthStopped(F(rt)) },
      { kind: 'stage', k: 3, text: '西の柵の外で敵を退ける', noun: '西の柵の外', check: (rt) => sunomataPincerDone(F(rt)) && sunomataBossStopped(F(rt)) },
    ];   // 目標に期限はない。寄せ手を実際に止めるまで進行を待つ。
  },
  // 11/6 kaito 十1：右上の①〜⑤（b_okehazama.js の missions）と同じ言葉・同じ順にそろえた。
  okehazama: () => [
    { kind: 'stage', k: 0, text: K1211OKE ? '雨の谷を下り、義元の本陣へ' : '組に合流し、雨の谷を下る', noun: '組の旗', check: (rt) => won(rt) || rt.phase === 'wait' || rt.phase === 'assault' },
    { kind: 'stage', k: 0, text: OG15.zenei, noun: '今川の鉄砲衆', check: (rt) => !!rt.flags.o15?.zeneiDone },   // 11/8 十五分の構成
    // kaito_play_1211 七（12/11 クラウドせ）：鉄砲衆を討った後の六秒の雨待ちだけの段『谷の出口で下知を待つ』が右上に出ていた（待つ任務はやめる）。
    //   段ごと外し、鉄砲衆の次は『松井の備えを破る』へ（b_okehazama.js の missionOf と同じ）。?k1211oke=0 で前
    ...(K1211OKE ? [] : [{ kind: 'stage', k: 0, text: '谷の出口で下知を待つ', noun: '組の旗', check: (rt) => won(rt) || rt.phase === 'assault' }]),
    { kind: 'stage', k: 1, text: '松井の備えを破る', noun: '松井宗信の備え', check: (rt) => won(rt) || !!rt.flags.entered || (rt.flags.roadStep ?? -1) >= (rt.flags.road?.length ?? 3), groups: (rt) => rt.flags.road,
      // 12/29 K1756-87（文句「任務3 は出た時からもう 4/5」）：雨の中で先に崩れた者まで数えに入っていた。この段になった時に残る者から数え始める（一人だけなら数は出さない）。?k1756b=0 で前
      ...(K1756B ? { count: (rt) => {
        const F = rt.flags, gs = F.road; if (!gs || !F.o15?.zeneiDone) return null;
        const al = aliveIn(gs); if (!(F._mB756 >= al)) F._mB756 = al;
        return F._mB756 > 1 ? [F._mB756 - al, F._mB756] : null;
      } } : null) },
    { kind: 'stage', k: 1, text: OG15.nida, noun: '今川の前の備え', check: (rt) => !!rt.flags.o15?.nidaDone },
    { kind: 'stage', k: 1, text: OG15.ii, noun: '井伊直盛の備え', check: (rt) => !!rt.flags.o15?.iiDone },
    { kind: 'stage', k: 1, text: OG15.saka, noun: '旗本の弓組', check: (rt) => !!rt.flags.o15?.sakaDone },
    { kind: 'stage', k: 2, text: '義元の旗本を破る', noun: '義元の旗本', check: (rt) => won(rt) || !!rt.flags.guardOpened, count: (rt) => (!rt.flags.guardOpened && rt.flags.guardCount) || null },
    { kind: 'stage', k: 2, text: '幕の口から今川義元を討つ', noun: '今川義元', check: (rt) => won(rt) || !!rt.flags.victory },
    // 11/6 critic60：討った後に来た道を帰る流れが無かった（公記「来た道を帰った」・二4）
    { kind: 'stage', k: 2, text: '首を持ち、組の旗へ退く', noun: '組の旗', check: (rt) => !!rt.flags.returnDone },
  ],
  // 志賀の陣・宇佐山城（11/4 jin_shiga_r・docs/battle_refs/shiga.md）：『信長公記』の順（十六日 町口の足軽合戦で小勝ち → 十九日 浅井・朝倉が両手から寄せ、
  //   可成・信治・青地が討死 → 坂道を宇佐山城へ退く → 端城を焼かれ、木戸を一つずつ守る → 二十四日 信長の後詰）。敵を何人討つ・自分で討つは置かない（AW3）
  shiga: () => {
    const F = (rt) => rt.flags, st = (rt) => F(rt).step || 0;
    return [
      // 11/8 夜：15分の構成の始まりの段（shiga/monomi.js）
      { kind: 'stage', k: 0, text: '北の湖の道の辻で、浅井・朝倉の旗を見る', noun: '湖の道の辻', action: '辻で敵の旗を見よ', check: (rt) => won(rt) || st(rt) >= 1 || (F(rt).shigaMonomi?.k || 0) >= 1 },
      { kind: 'stage', k: 0, text: '坂本の町口で浅井・朝倉の先手を押し返す', noun: '町口', action: '町口で先手を防げ', check: (rt) => won(rt) || st(rt) >= 1.25 },
      { kind: 'stage', k: 0, text: '町口で森可成と、正面と山側の敵を防ぐ', noun: '町口', action: '森隊の列で支えよ', check: (rt) => won(rt) || st(rt) >= 2 },
      { kind: 'stage', k: 1, text: '坂道を上り、宇佐山城の大手木戸へ退く', noun: '大手木戸', action: '木戸へ退け', check: (rt) => won(rt) || st(rt) >= 3 },
      { kind: 'stage', k: 2, text: '二の丸・本丸の木戸で寄せ手を防ぐ', noun: '本丸の木戸', action: '木戸で防げ', check: (rt) => (F(rt).innerHeld || 0) >= 10 && (won(rt) || st(rt) >= 3.5) }, // 11/8：木戸で守らずに印を付けない
      { kind: 'stage', k: 2, text: '本丸を守り抜き、信長の後詰を迎える', noun: '本丸', action: '本丸を守れ', check: won },
    ];
  },
  // 三方ヶ原（11/4 jin・docs/battle_refs/mikatagahara.md）：史実の順（平手の持ち場で北へ構える → 小山田の先手の投石と寄せ → 山県の赤備えが右から →
  //   鶴翼が崩れ南の坂で殿 → 犀ヶ崖の東を下って浜松城へ）。勝てぬ戦で、生きて城へ退くのが勝ち。敵を何人討つ・自分で討つは置かない（AW3）
  mikatagahara: () => {
    const F = (rt) => rt.flags;
    return [
      { kind: 'stage', k: 0, text: '平手の槍の持ち場で北へ構える', noun: '平手の持ち場', action: '持ち場で構えよ',
        check: (rt) => won(rt) || (F(rt).step || 0) >= 2 || !!F(rt).dpA || ((F(rt).step || 0) >= 1 && Math.hypot(rt.player.u.pos.x - 19.25, rt.player.u.pos.z + 12.25) < 8) },
      { kind: 'stage', k: 0, text: '持ち場の前で小山田の先手を押し返す', noun: '小山田の先手', action: '先手を押し返せ', check: (rt) => won(rt) || !!F(rt).dpA || (F(rt).step || 0) >= 2 },
      { kind: 'stage', k: 1, text: '右の森の際で山県の赤備えを槍で受ける', noun: '山県の赤備え', action: '槍で馬を受けよ', check: (rt) => won(rt) || !!F(rt).dpB || (F(rt).step || 0) >= 3 },
      { kind: 'stage', k: 2, text: '南の坂で追手を支え、味方を先に下らせる', noun: '南の坂', action: '坂で追手を防げ', check: (rt) => won(rt) || (F(rt).step || 0) >= 3 },
      { kind: 'stage', k: 2, text: '崖の東を下り、浜松城の口へ退く', noun: '浜松城の口', action: '城の口へ走れ', check: won },
    ];
  },
  // 高遠（11/4 p100）：山中城の付け入りの型。大手で打って出た城兵を受け、退く城兵に続いて門を抜け、曲輪を一つずつ奥へ。
  //   盛信は主殿で果てる（自分で討つ目標にしない）
  takato: () => [
    // 11/6 fix61（九1・十1）：右上に①〜⑥を最初から全部並べる。字は b_takato.js の TK_STAGE_TEXT と同じ（途中で言い替えない）。
    //   段は takatoStageText が戻さずに進める F.tkStage で数える。「敵を何人討つ」は使わない（三1）
    { kind: 'stage', k: 0, text: '東の大手道を進み、大手門へ寄せよ', noun: '大手門', check: (rt) => won(rt) || (rt.flags.tkStage || 0) >= 1 },
    { kind: 'stage', k: 0, text: '大手門の前で、打って出た城兵を受けよ', noun: '大手門', check: (rt) => won(rt) || (rt.flags.tkStage || 0) >= 2 || !!rt.flags.sanFell },
    { kind: 'stage', k: 0, text: '退く城兵に続き、大手門から三の丸へ入れ', noun: '大手門', check: (rt) => won(rt) || !!rt.flags.sanFell },
    { kind: 'stage', k: 1, text: '二の丸の土橋を渡り、二の丸の門から入れ', noun: '二の丸の土橋', check: (rt) => won(rt) || !!rt.flags.niFell },
    { kind: 'stage', k: 2, text: '本丸門を破り、主殿の奥の間へ進め', noun: '本丸門', check: (rt) => won(rt) || (rt.flags.tkStage || 0) >= 5 },
    { kind: 'stage', k: 2, text: '本丸の旗の下に集まり、味方と旗を守れ', noun: '本丸の旗', check: won },
  ],
  // 三木・大村（11/3 p100_miki・11/4 jin）：夜の荷駄 → 平田の木戸で打って出た城兵 → 大村坂（史実の順）。
  //   どれも場所と行い（「崩す」「何人討つ」は使わない）。長治は城の本丸で囲まれたまま（翌年に自害）なので目標にしない。
  //   行き先は固定（rt.def.mikiAt：大村道の西・平田の木戸・大村坂）
  miki: () => {
    // 11/6 fixc1901_miki：①荷駄の護衛 → ②木戸の城兵（谷大膳の討死）→ ③大村坂の下で秀吉の手と並ぶ → ④三太夫の勢 → ⑤甚太夫（大村で討たれた）。
    //   右上の一行（b_miki の GOAL_LINES）と同じ字。全部果たすまで勝ちにしない
    const F = (rt) => rt.flags, at = (k) => (rt) => rt.def.mikiAt?.[k] || null, L = rt0 => rt0.def.missions;
    const foeOf = (rt) => (F(rt).reserve?.units || []).filter((u) => u.name !== '別所甚太夫' && (!rt.def.omuraFoe || rt.def.omuraFoe(u)));
    const defeated = (rt, u) => rt.def.omuraDefeated(u);
    const opening = (rt) => !F(rt).step && !!F(rt).mkOpen && !F(rt).mkOpen.done;
    return [
      // 11/18 クラウド kaito2（初めての目・開幕15秒）：開幕の段（井楼へ上がる・槍組に加わる・miki/kaimaku.js）の間も右上が「荷駄の護衛を討つ 0/29」で、
      //   ピンと台詞（井楼へ）と食い違った。開幕の間だけ、その段の下知を一行に出し、討つ数は出さない（稲生の物見と同じ形）
      { kind: 'stage', k: 0, text: '大村道で、毛利の荷駄の護衛を討つ', textOf: (rt) => (opening(rt) && rt.def.missionHeading?.(rt)) || L(rt)[0], noun: '荷駄の護衛', place: at('escort'), check: (rt) => won(rt) || !!F(rt).dropped || (F(rt).step || 0) >= 2,
        groups: (rt) => opening(rt) ? [] : [F(rt).escort].filter(Boolean) },
      { kind: 'stage', k: 1, text: '平田の木戸で、城から出た別所勢を止める', textOf: (rt) => L(rt)[1], noun: '平田の木戸', place: at('gate'), check: (rt) => won(rt) || (F(rt).step || 0) >= 2,
        groups: (rt) => F(rt).sallies || [] },
      { kind: 'stage', k: 2, text: '大村坂の下で、別所の物見を討つ', textOf: (rt) => L(rt)[2], noun: '別所の物見', place: at('foot'), check: (rt) => won(rt) || !!F(rt).omuraGo },
      { kind: 'stage', k: 2, text: '大村坂で、別所三太夫の勢を討つ', textOf: (rt) => L(rt)[3], noun: '別所三太夫の勢', place: at('omura'), check: (rt) => won(rt) || (!!F(rt).omuraGo && foeOf(rt).every((u) => defeated(rt, u))),
        count: (rt) => { const us = foeOf(rt); return us.length ? [us.filter((u) => defeated(rt, u)).length, us.length] : null; } },
      { ...bossGoal('別所甚太夫'), k: 2, textOf: (rt) => L(rt)[4], place: at('omura'), check: (rt) => !!F(rt).jintTaken },
      // 11/18 クラウド kaito2（初めての目・出城の段の写真）：五つの後の出城・飢え・余韻（約3分）の間、右上が「☑5 甚太夫を討つ」の済のまま今の行が無かった。
      //   五つの後は、その段の下知（miki/deshiro.js・kiga.js・yoin.js の一行）を今の行に出す。数は出さない。勝ちで済
      { kind: 'stage', k: 2, text: '平田の付城へ戻り、木戸を守る', textOf: (rt) => ((F(rt).step || 0) >= 3 && rt.def.missionHeading?.(rt)) || '平田の付城へ戻り、木戸を守る', noun: '平田の木戸', check: won, groups: () => [] },
    ];
  },
  // 設楽原（11/6 fixc1721）：右上の四つ（b_shitaragahara.js の NF_TEXT と同じ字）。史実の順（夜明けの真田 → 内藤 → 未の刻の崩れ → 馬場の殿）。
  //   勝頼は後方の才ノ神から退き、史実どおり討てない（総大将を目標にしない）。敵を何人討つは使わない。時が切れても果たした事にしない
  shitaragahara: () => {
    const N = (rt) => rt.flags.nf || { step: 0, done: [] };
    const broken = (k) => (rt) => { const g = rt.flags.waveGroups?.[k]; if (!g) return null; const all = g.units.length + g.cavalry.units.length; return [all - aliveIn([g, g.cavalry]), all]; };
    return [
      // 11/8 15分の構成（shitaragahara/*.js）：導入の誘い出し・土屋の柵破り・原の寄せを足す
      { kind: 'stage', k: 0, text: '柵の内で武田の物見を撃ち退ける', noun: '武田の物見', check: (rt) => !!rt.flags.nf?.t0 },
      { kind: 'stage', k: 0, text: '大宮前の柵で真田隊を止める', noun: '大宮前の柵', check: (rt) => !!N(rt).done[0], kuzure: true, count: broken(0) },
      { kind: 'stage', k: 0, text: '破れ目で山県昌景の赤備えを討つ', noun: '柵の破れ目', check: (rt) => !!N(rt).breachDone },
      { kind: 'stage', k: 0, text: '柳田前の柵で寄せ手を止める', noun: '柳田前の柵', check: (rt) => !!N(rt).done[1], kuzure: true, count: broken(1) },
      // 12/25 19:20 UTC クラウド 設楽原の一時間の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：『柵を出て、連吾川を渡る』は浅瀬を歩いて渡るだけで ✓ が付いた
      //   （b_shitaragahara.js 段4 は渡った所の点だけで済む）。歩くだけの行を右上の印から外し、五つに畳む（渡る間の一行は missionHeading で今まで通り出す・?k1225rg=0 で前の六つ）
      ...(/[?&]k1225rg=0\b/.test(globalThis.location?.search || '') ? [{ kind: 'stage', k: 1, text: '柵を出て、連吾川を渡る', noun: '連吾川', check: (rt) => !!N(rt).done[2] }] : []),
      { kind: 'stage', k: 1, text: '退き口で馬場信春の殿を討ち破る', noun: '馬場信春の殿', check: (rt) => !!N(rt).done[3], groups: (rt) => [rt.flags.rear] },
    ].map((g) => ({ ...g, sec: 0 }));   // 目標ごとの時切れの ✕ は付けない。11/17 iMac：99999 秒にすると携帯の横で「残り 1666:08」と出ていた（K358 写真）→ 0 で時計そのものを持たない
  },
  // 山中城（11/3 p100_t09_yamanaka）：出丸→障子堀→馬出しの迎え撃ち→付け入り→本丸。人数を数えるのは出丸の一つだけ
  t09_yamanaka: () => [
    { kind: 'stage', k: 0, text: '出丸の手勢を崩し間宮を討つ', noun: '間宮康俊の隊', check: (rt) => won(rt) || (rt.flags.step || 0) >= 2,
      // 本物の兵を二百体増やさず、出丸の手勢二百を代表する隊の損耗を示す。
      // 12/23 09:30 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0921 の二本とも 67秒 dai ★★「61秒、任務札が変わらず敵もいない」
      //   ＝KILLS.t09_yamanaka は stages.js のどこにも無く、出丸の段の札は百秒余り字が一つも動かなかった）：本丸の旗本の段と同じく、間宮の隊の崩した数を札に出す（?k1223dc=0 で前）
      count: (rt) => {
        const k = KILLS.t09_yamanaka?.(rt); if (k) return k;
        const F = rt.flags, g = F.dai;
        if (!g || (F.step || 0) >= 2 || F.ending || (typeof location !== 'undefined' && /[?&]k1223dc=0\b/.test(location.search || ''))) return null;
        let up = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) up++;
        const n = g._k1223N = Math.max(g._k1223N || 0, F.daiN || 0, g.units.length);
        return n ? [Math.max(0, n - up), n] : null; },
      groups: (rt) => (rt.flags.dai ? [rt.flags.dai] : []) },
    { kind: 'stage', k: 1, text: '障子堀を畝の上で渡る', noun: '障子堀', check: (rt) => won(rt) || (rt.flags.step || 0) >= 3 },
    { kind: 'stage', k: 2, text: '馬出しから出た北条の隊を迎え撃つ', noun: '馬出しの北条の隊', count: () => null, groups: (rt) => (rt.flags.uma && rt.flags.sub === 'sally' ? [rt.flags.uma] : []), check: (rt) => won(rt) || rt.flags.sub === 'back' || (rt.flags.step || 0) >= 4 },
    { kind: 'stage', k: 3, text: '退く兵に続いて大手門から入る', noun: '大手門', check: (rt) => won(rt) || (rt.flags.step || 0) >= 4 },
    // 11/29 01:10 UTC クラウド 山中の持ち主（K582 流れ・せっかち bot 340秒「六十五秒、任務札が変わらず敵もいない」★★）：本丸の段は三の丸から本丸まで百三十m を登り、
    //   二の丸の守りを退けてから旗本と斬り合うまで札が一つのまま二分余り変わらなかった。史実の順（二の丸→本丸）で札を二つに分け、二の丸の守りが本丸へ退いたら次の札へ
    { kind: 'stage', k: 4, own: true, text: '二の丸の守りを退ける', noun: '二の丸の守り', count: () => null, groups: (rt) => (rt.flags.ni && !rt.flags.niGive ? [rt.flags.ni] : []),
      check: (rt) => won(rt) || rt.flags.k652T != null || (rt.flags.step || 0) >= 4 && (!!rt.flags.niGive || (K1891DJ ? !!rt.flags.ni && (rt.flags.ni._k1891on ||= rt.flags.ni.count > 0) && rt.flags.ni.count === 0 : !rt.flags.ni || rt.flags.ni.count === 0)) },   // 12/31 K1891：段の頭で守りがまだ 0 人（足軽を数コマに分けて作る）なのを「討ち果たした」と数え、大手門と同じ時に済んだ
    // 12/20 03:55 UTC クラウド kaito2 山中城の一時間の持ち主（せっかち bot --mobile 描かず 0327・0333・0339 の三本とも honmaru ★★「89〜99秒、任務札が変わらず敵もいない」
    //   ＝本丸の口で旗本と斬り合っても札の字が九十秒余り一つも動かず、どれだけ崩したか分からなかった）：旗本の段も出丸の段と同じく、崩した数を札に出す（?k1220hc=0 で前）
    { kind: 'stage', k: 4, text: '本丸の松田康長の旗本を討つ', noun: '松田康長の旗本', count: (rt) => {
        const F = rt.flags, g = F.hon;
        if (!g || F.k652T != null || F.ending || (F.step || 0) < 4 || !(F.niGive || !F.ni) || (typeof location !== 'undefined' && /[?&]k1220hc=0\b/.test(location.search || ''))) return null;
        let up = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) up++;
        const n = g._k1220N = Math.max(g._k1220N || 0, g.units.length);
        return n ? [Math.max(0, n - up), n] : null; }, groups: (rt) => (rt.flags.hon && rt.flags.k652T == null ? [rt.flags.hon] : []), check: (rt) => won(rt) || rt.flags.k652T != null },
    // K652②（11/25 Sanae）：康郷の落ち延びを守る殿（b_t09_yamanaka.js rearGuard）
    { kind: 'stage', k: 5, text: '本丸の奥で、康郷の落ち延びを守る松田の殿を討つ', noun: '松田の殿', count: () => null, groups: (rt) => (rt.flags.k652T != null ? [rt.flags.hon, rt.flags.hon2].filter(Boolean) : []), check: won },
  ],
  // 峠口を一城で終わらせず、本道と東西の別手が四城を押さえる。
  echizen: () => {
    // 勝ちの条件と同じく、前郭・副郭に残敵がいれば城全体の達成にしない。
    const held = (...ids) => (rt) => ids.every(id => {
      const zone = rt.flags.SZ?.byId[id];
      return !!zone && zone.owner === 'friend' && zone.enemies === 0;
    });
    // 奥の本郭へ飛ばさず、手前から未制圧の郭と残る守兵を案内する。
    const court = (...ids) => (rt) => {
      const zones = rt.flags.SZ?.byId;
      const id = ids.find(id => zones?.[id]?.owner !== 'friend' || zones[id].enemies > 0) || ids[ids.length - 1];
      return zones?.[id]?.pos;
    };
    return [
      // 01/02 15:10 UTC クラウド 越前の一時間の持ち主（kaito2 フル五 描かず六本：観音丸の郭で七秒守る間〔郭の内の敵0・持ち主はまだ敵〕、右上の札が『観音丸の郭の守兵を討て』のまま、
      //   中の任務の字は『観音丸を守れ。あと5秒』＝札と中身が逆・一本に二〜三回・三〜七秒）：本人が郭の内で敵0の間は、札を中の字と同じ『守れ』に（字は足さず b_echizen の段の字を借りる。?k0102ekm=0 で前）
      { kind: 'stage', k: 0, text: '観音丸の木戸を抜け、郭の守兵を討つ', textOf: (rt) => {
          const z = K0102EKM && rt.flags.SZ?.byId?.kannon, p = rt.player?.u?.pos;
          return z && p && z.owner !== 'friend' && z.enemies === 0 && z.test(p.x, p.z) ? '観音丸の郭を味方と守れ' : '観音丸の木戸を抜け、郭の守兵を討つ';
        }, noun: '観音丸', check: held('kannon'), place: court('kannon') },
      { kind: 'stage', k: 1, text: '本道を登り、木ノ芽峠城の主郭を押さえる', noun: '木ノ芽峠城', check: held('kinome_sou', 'kinome_fuku', 'kinome_hon'), place: court('kinome_sou', 'kinome_fuku', 'kinome_hon') },
      // 12/31 K1891：東西の別手の城は主郭を押さえた五秒後に崩れる作りで、本人が一人も討たないまま達成の印が二つ同時に付いた（5 本中 5 本）。
      //   札は本人の仕事だけにし、二行の代わりに本人が討つ「西光寺の坊官の殿」を一行にする。戦の流れ・勝ちの条件・兵は前のまま。?k1891ec=0 で前
      ...(K1891EC ? [
        { kind: 'stage', k: 2, text: '峠道の登り口で、西光寺の坊官の殿を討つ', noun: '峠道の一揆勢', check: (rt) => won(rt) || !!rt.flags.echFuchu, place: (rt) => rt.flags.echTail?.center() },
      ] : [
        { kind: 'stage', k: 2, text: '東の別手と西光寺丸城を押さえる', noun: '西光寺丸城', check: held('saikoji_mae', 'saikoji_hon'), place: court('saikoji_mae', 'saikoji_hon') },
        { kind: 'stage', k: 3, text: '西の別手と鉢伏城を押さえる', noun: '鉢伏城', check: held('hachibuse_mae', 'hachibuse_hon'), place: court('hachibuse_mae', 'hachibuse_hon') },
      ]),
      // 12/09 クラウドわ（おかしい所 532：【西光寺の坊官、討ち取ったり】の後も六分「西光寺真敬を討ち」のまま＝討った人を討てと言い続けた）：
      //   殿が崩れた後（echFuchu）は、今の主の任務（峠道の追い・続きの段）の字に。?echtxt=0 で前
      { kind: 'stage', k: 4, text: ECH_LAST, textOf: (rt) => echAfterText(rt) || ECH_LAST, noun: '峠道の一揆勢', check: won, place: (rt) => rt.flags.echFuchu?.pos || rt.flags.echTail?.center() },
    ];
  },
};

// 小田原征伐：現在の段構成に合わせ、実行しない夜討ちの目標を並べない。
OWN.t12_odawara = () => {
  const ix = (k, rt) => typeof k === 'number' ? k : rt.flags.dpIx?.[k] ?? Infinity;
  const at = (k) => (rt) => won(rt) || (rt.flags.dp?.i ?? -1) > ix(k, rt);
  const foes = (k) => (rt) => rt.flags.dp?.i === ix(k, rt) ? rt.flags.dp.cur?.groups || [] : [];
  return [
    { kind: 'stage', k: 0, text: '井伊の陣から、家康の本陣へ下知を受けに行く', noun: '家康の本陣', check: at('jinmawari') },
    { kind: 'stage', k: 1, text: '総構えの堀の前で守りを確かめる', noun: '総構えの堀', check: at(1) },
    { kind: 'stage', k: 2, text: '出た敵を、堀の前で押し返す', noun: '篠曲輪の木戸', check: at(2), groups: foes(2) },
    { kind: 'stage', k: 3, text: '前衛を退かせ、山王川の東の岸まで退く', noun: '山王川の岸', check: at(3) },
    { kind: 'stage', k: 4, text: '支城陥落の報を、絵図で確かめる', check: at('shijo') },
    { kind: 'stage', k: 5, text: '前田・氏規・上杉・浜の船陣を訪ねる', noun: '前田の陣', check: at('junkai') },
    { kind: 'stage', k: 6, text: '石垣山の普請場を物見から守る', noun: '石垣山の普請場', check: at('ishigaki'), groups: foes('ishigaki') },
    { kind: 'stage', k: 7, text: '石垣山に現れた城を見る', noun: '石垣山', check: at('ichiya') },
    { kind: 'stage', k: 8, text: '山王川の岸で、城の追っ手を討つ', noun: '山王川の岸', check: at('kuzure'), groups: foes('kuzure') },   // 11/18 クラウド小田原の持ち主：kuzure の段を並びに入れた
    { kind: 'stage', k: 9, text: '北条の評定の成り行きを聞く', check: at('hyojo') },
    { kind: 'stage', k: 10, text: '官兵衛を本丸の門まで送る', noun: '本丸の門', check: at(G1225OD ? 14 : 12) },
    { kind: 'stage', k: 11, text: '槍を置いて城を出る北条の兵を見届ける', noun: '本丸の門の前', check: won },
  ];
};

// 忍城攻め（11/10 docs/oshi_spec_1109.md）：力攻め → 退く → 堤の普請 → 堰 → 舟から堤を守る → 決壊して丸墓山へ → 切れ口の普請 → 開城。敵を何人討つは使わない
OWN.t10_oshi = (rt) => {
  // 11/8 15分の構成：段の字は b_t10_oshi.js の MISSIONS（step − 1 が並びの番）。最後の段は勝ちで済む
  const M = rt.def.missions || [];
  const N = ['城の外の柵', '丸墓山', '浅瀬の口', '堰', '堤の岸', '丸墓山', '堤の切れ口', '佐間口'];
  return M.map((text, k) => ({ kind: 'stage', k, text, noun: N[k] || '',
    // 避難は、段を進める時と同じ人数を出す。
    count: k === 5 ? (r) => r.flags.step === k + 1 ? KILLS.t10_oshi(r) : null : undefined,
    check: k === M.length - 1 ? won : (r) => won(r) || (r.flags.step ?? 0) > k + 1 }));
};

// 小谷城（11/5 fix1_odani）：長政は本丸から赤尾屋敷へ退いて自害した（信長公記）。討てない大将を「自分で討つ」に、
//   数を討つ目標にもしない。清水谷 → 大野木屋敷 → 京極丸 → 小丸 → 本丸の順に、史実の流れだけで5つ。
OWN.odani = () => {
  // 11/6 fix61（kaito 十1）：地図で分かる場所の名と行い。字は b_odani.js の ODANI_GOALS と同じ。目標ごとの時切れの ✕ は付けない
  //   （夜の谷登りは三分を越える事があり、果たしたのに ✕ が付いた）。
  const T = ['清水谷の番兵を退ける', '大野木屋敷の庭を奪う', '京極丸を奪って守る', '小丸の守りを退ける', '本丸の旗本を破る'];
  const at = [(rt) => (rt.flags.step || 0) >= 2, (rt) => !!rt.flags.onoDone, (rt) => !!rt.flags.komaAttack, (rt) => !!rt.flags.komaDown, (rt) => !!rt.flags.fallen];
  const N = ['登り口', '大野木屋敷', '京極丸', '小丸', '本丸'];
  return T.map((text, k) => ({ kind: 'stage', k, text, noun: N[k], check: (rt) => won(rt) || at[k](rt), sec: 1e6 }));
};

// 野田・福島（11/6 作り直し・kaito BS）：城の中へ突撃せず、井楼から撃ち込む大鉄砲の戦。三好長逸は砦に籠もったまま討たれない（信長公記）。
//   右上の六つは b_nodafukushima.js の NODA_STAGE_TEXT・stages.js と同じ字。始めから全部並べる。
OWN.nodafukushima = (rt0) => {
  // 11/8 夜：15分の構成（葦の水路・竹束の鉄砲戦・江口の渡しを挟んだ十）。字と番号は b_nodafukushima.js の missions
  const list = rt0.def.missions || [];
  const nouns = ['葦の水路', '三好の鉄砲', '前田利家', '西の井楼', '福島砦の塀の内', '浅瀬の岸', '竹束の列', '春日井堤', '信長の本陣', '江口の渡し'];
  const at = (rt) => rt.def.missionOf?.(rt) ?? 0;
  // 梯子や三発の射撃は本人の操作を待つ。四百秒で未達の目標を失敗扱いにしない。
  return list.map((text, k) => ({ kind: 'stage', k, text, textOf: (rt) => rt.def.missionText?.(rt, k) || text, noun: nouns[k] || '', check: k === list.length - 1 ? won : (rt) => won(rt) || at(rt) > k, sec: 1e6 }));
};

function build(rt) {
  const key = rt.def.key;
  // 12/12 稲生の友達の声（inou/k1212.js）：def.goals5First の戦は、この表より戦の定義の目標（def.goals5）を先に使う
  if (OWN[key] && !(rt.def.goals5First && typeof rt.def.goals5 === 'function')) return OWN[key](rt).map(withSec);
  // 戦の定義が自分の5つを持つ時（def.goals5。山崎など）
  // 目標はいくつでもよい。画面には今の5つだけ出す（hud_goals.js。kaito 十三1）
  if (typeof rt.def.goals5 === 'function') return rt.def.goals5(rt).map(withSec);
  const list = STAGES[key];
  // def.stageGoalsOnly：段だけを目標にする（「敵を何人討つ」「深手を負わずに勝つ」で埋めない。kaito AW の3）
  // 12/05 クラウド 杭瀬川の持ち主：def.stageGoalText(rt, k) があれば段の行の字をその時の物に差し替える（続きの段で右上が古い⑤のまま残った）
  if (rt.def.stageGoalsOnly && list) return list.map((s, k) => ({ ...stageGoal(k, s[0]), ...(rt.def.stageGoalText ? { textOf: (q) => q.def.stageGoalText(q, k) || s[0] } : {}) })).map(withSec);
  const T = rt.taisho?.b;
  // 敵の大将：総大将の表（taisho.js）。無い戦は、討つ段の一行の頭の名（「長井甲斐守・日比野下野守を討つ」→ 長井甲斐守）
  let boss = T && T.name && !T.survives ? T.name : null;
  if (!boss && !(T && T.survives) && list) {
    const last = [...list].reverse().find((s) => /^[^、]{2,}を討/.test(s[0]) && !/^(敵|兵)/.test(s[0]));
    const nm = last && last[0].split('を討')[0].split('・')[0];
    if (nm && nm.length >= 3 && nm.length <= 6 && !/[のと]/.test(nm)) boss = nm;
  }
  let stages = list ? list.map((s, k) => ({ k, text: s[0] })).filter((s) => s.text !== '練習') : [];
  let bossIn = false;
  stages = stages.map((s) => (boss && s.text.includes(boss.slice(0, 2)) && /討/.test(s.text) ? (bossIn = true, { ...s, boss: true }) : s));
  // 段は全部並べる（史実の順。kaito 十三1「目標はいくつでもよい」）。足りない時だけ討つ数などで5つまで埋める
  const goals = [];
  // 12/05 クラウド 小牧の持ち主（写真 430・530秒：⑧の後の続きの段の約二百秒、右上が「8 岩崎城から打って出た丹羽の手を、道で払う」のまま数が 1/2→0/2 と減った）：
  //   stageGoalsOnly でない戦も def.stageGoalText(rt, k) があれば段の行の字をその時の物に（杭瀬川と同じ口）
  const sgt = rt.def.stageGoalText ? (k, t) => ({ textOf: (q) => q.def.stageGoalText(q, k) || t }) : () => ({});
  for (const s of stages) goals.push(s.boss ? { ...bossGoal(boss), k: s.k, text: s.text, ...sgt(s.k, s.text) } : { ...stageGoal(s.k, s.text), ...sgt(s.k, s.text) });
  // 12/05 クラウド 関ヶ原の持ち主（iPhone 横の写真 611〜786秒）：崩れの段で勝ちの印（tracker.main）を先に立てる戦は、残りの段（島津の退き口）の間も
  //   右上の今の目標が無くなり、目標の札（goal-mode）が外れて人数の棒と任務の字がばらけた。def.mainGoalOpen の戦は、済んでいない主の任務が残る間は済にしない（終われば済）
  //   12/05 20:10 クラウド domyoji 持ち主：道明寺も同じ（瀬の任務の済で右上が終わりまで「1 石川の瀬を…」のまま）。歴史で負ける戦の口にも同じ決めを使う
  const mainCheck = rt.def.mainGoalOpen ? (r) => won(r) && (r.over || !(r.objectives || []).some((o) => o && o.kind === 'main' && o.text && o.state !== 'done' && o.state !== 'fail')) : won;
  if (!list) goals.push({ kind: 'main', text: '', check: mainCheck, textOf: (rt) => mainText(rt) });
  // 歴史で負ける戦は、星を討ち取りの数でなく任務（守る・救う・退く）だけで数える（battle_outcome.js・kaito 11/8）
  if (HIST_OUTCOME[key]) return (goals.length ? goals : [{ kind: 'main', text: '', check: mainCheck, textOf: (rt) => mainText(rt) }]).map(withSec);
  if (boss && !bossIn) goals.push(bossGoal(boss));
  if (goals.length < 5) goals.push(killGoal(KILL_N));
  if (goals.length < 5) goals.push(hurtGoal());
  if (goals.length < 5) goals.push(killGoal(KILL_N * 2));
  return goals.map(withSec);
}

// 段の無い戦（豊臣編・徳川編など）の一つ目：その戦の主の任務の一行
function mainText(rt) {
  // 11/18 クラウド kaito2（道明寺 act bot：瀬の段の後の六十秒、右上が済んだ「薄田の隊を止めよ」のまま。次の『東岸の旗を守れ』が出ない）：
  //   済んでいない主の目標を先に。全部済んでいれば今まで通り最初の物
  const ms = (rt.objectives || []).filter((x) => x && x.kind === 'main' && x.text);
  const o = ms.find((x) => x.state !== 'done' && x.state !== 'fail') || ms[0];
  // 全戦で、長さだけを理由に場所や行いを消さない。
  // 11/28 クラウド 長篠城の持ち主（武田 d10 の ?lang=en の通し 280秒）：「鳴子が鳴った。川を渡って…捕らえよ」の様に、一文目が様子だけで
  //   行いが二文目にある任務（kaito の紙 ninmu10 に十ある）は、一文目で切ると「鳴子が鳴った」だけになり、何をするかが消え、英語の表も引けず日本語で残った。
  //   括弧の前までが三十字以内なら二文とも残す（長い文は今まで通り一文目）
  const t0 = String(o?.text || rt.def.goal || '').split(/[（(]/)[0].trim();
  const t = (t0.length <= 30 ? t0.replace(/。$/, '') : t0.split('。')[0]).trim();
  // 「戦に勝つ」の言い方はしない（kaito 11/3 K173）。字が無い戦は、戦の場所の名と行いで
  const pl = rt.def.place || String(rt.def.name || '').replace(/の戦い?$|合戦$|の陣$/, '');
  return t || (pl ? `${pl}で敵の本陣へ攻め寄せる` : '敵の本陣へ攻め寄せる');
}

function bossUnit(rt, name) {
  const G = rt._g5;
  if (G && G.bossU && G.bossU.name === name && G.bossU.alive && !G.bossU.gone) return G.bossU;
  const me = rt.player?.u?.team ?? 0;
  const u = (rt.army?.units || []).find((o) => o.alive && !o.gone && o.team !== me && o.name === name) || null;
  if (G) G.bossU = u;
  return u;
}

function ensure(rt) {
  if (!rt || rt.def?.town || rt.def?.dojo || !rt.player?.u) return null;
  if (rt._g5) return rt._g5;
  rt._g5 = { goals: [], done: [], fail: [], late: [], pass: [], nowI: -1, nowT0: 0, own: new Set(), dead: new Set(), deep: false, t0: rt.t || 0, endT: null, bossU: null, tgAt: -1, tg: null };
  rt._g5.goals = ninmuRows(rt.def?.key, build(rt));   // 12/28 任務の見直し：行の字の直しは皆が通るここ一か所（k1228_ninmu.js・?k1228ninmu=1 で入）
  return rt._g5;
}

// 毎コマ（hud から）。済んだ・果たせなくなったを確かめ、5つの今の様子を返す
// 出陣の札の「この戦の目的」に、右上の①と同じ言い方を出す（critic60 小田原 10「札の目的と右上の①〜⑥が全く違う」）。表の無い戦は空
export function firstGoalText(id) {
  try { const L = OWN[id]?.(null); const g = L && L.find((x) => x && typeof x.text === 'string'); return g ? g.text : ''; } catch (e) { return ''; }
}

// K473（kaito 11/20「行き先の地面に白い丸。着いたら丸が消えて、その任務は済み」・11/20 クラウド k365-cloud-03）：
//   行き先に着いた時、右上の段の表の今の行も済の印へ進める。段の表（stages.js）のある戦だけ（勝ちの決め stagesLeft は段の進みで見るので変わらない）。
//   違う行を済にしないよう、着いた印・任務の一行に今の行の呼び名（goalNoun）が入っている時だけ
export function goalsArrived(rt, words) {
  const G = ensure(rt);
  if (!G || !STAGES[rt.def?.key]) return false;
  // 12/05 クラウド 真田丸の一時間の持ち主：右上の済を段の旗で決める戦（goalArrOff）は、着いた印で見せる行を進めない
  //   （真田丸 act bot：③の小段の印「真田丸の西の柵」に着いた刻から三十〜七十秒、右上が④の字のまま柵を倒し槍を受けていた）
  if (rt.def?.goalArrOff && !/[?&]goalarr=1/.test(globalThis.location?.search || '')) return false;
  const i = G.goals.findIndex((g, j) => (g.kind === 'stage' || g.kind === 'main' || g.kind === 'boss') && !G.pass[j] && !G.done[j] && !(G.fail[j] && !G.late[j]));
  if (i < 0 || G.goals[i].kind !== 'stage') return false;
  const n = goalNoun(G.goals[i].text);
  if (!n || !(words || []).some((w) => String(w || '').includes(n))) return false;
  // 見せる行だけを進める（G.arr）。済の決め（G.done）・行き先の印（goalTarget）・勝ちの決めは段の進みのまま
  //   （G.done を立てると行き先の印が次の段の場所へ移り、河田の最後の段で本人が千秒立った・act bot 11/20）
  (G.arr || (G.arr = []))[i] = true;
  return true;
}

// 今の段で本人が働いた印：敵の 12m 内に居たか、段の始めから 15m 動いた。半秒に一度だけ見る（物は作らない）
function markActed(rt, G, i) {
  const A = G.acted || (G.acted = []);
  if (A[i] || rt.over || rt.t - (G.actT ?? -1) < 0.5) return;
  G.actT = rt.t;
  const me = rt.player?.u; if (!me?.alive || !me.pos) return;
  if (G.actI !== i) { G.actI = i; G.actX = me.pos.x; G.actZ = me.pos.z; return; }
  if (Math.hypot(me.pos.x - G.actX, me.pos.z - G.actZ) >= 15) { A[i] = true; return; }
  const U = rt.army?.units || [];
  for (let n = 0; n < U.length; n++) { const u = U[n]; if (u.alive && u.team !== me.team && !u.noTarget && !u.fleeing && Math.abs(u.pos.x - me.pos.x) < 12 && Math.abs(u.pos.z - me.pos.z) < 12) { A[i] = true; return; } }
}

// K1227Q：済んだ段の行が「本人の討ち 0 のまま」なら静かな済にする。最後の段の行（勝ち）は数えず、戦が締まった後は付けない
function quietMark(rt, G, i) {
  const g = G.goals[i];
  if (!g || g.kind !== 'stage' || rt.over || won(rt)) return;
  let lastStage = -1; for (let j = 0; j < G.goals.length; j++) if (G.goals[j].kind === 'stage') lastStage = j;
  if (i === lastStage) return;
  const k = rt.stats?.kills || 0, k0 = G.k0?.[i] ?? k;   // 今の行になる前に済んだ行は、その行で討っていない
  if (K1886Q && k - k0 <= 0 && !G.acted?.[i]) (G.idle || (G.idle = []))[i] = true;
  if (k - k0 <= 0) { (G.quiet || (G.quiet = []))[i] = true; (G.noKill || (G.noKill = []))[i] = true; }
  else if (K1756Q && G.t0s?.[i] != null && rt.t - G.t0s[i] < 45) (G.quiet || (G.quiet = []))[i] = true;
  // 12/29 K1756-42（K1497「達成の印は一戦に数回まで」）：直す前の全戦の通し 54 本で大きな ✓ が一戦に五回以上出た戦が六つ（桶狭間 7 ほか）。中の段の大きな ✓ は三回まで、後は静かな済（最後の段は別に出る）。?k1756t=0 で前
  else if (K1756T) { let n = 0; for (let j = 0; j < G.goals.length; j++) if (j !== i && j !== lastStage && G.goals[j].kind === 'stage' && G.done?.[j] && !G.quiet?.[j]) n++; if (n >= 3) (G.quiet || (G.quiet = []))[i] = true; }
}

export function fiveGoals(rt) {
  const G = ensure(rt);
  if (!G) return null;
  const u = rt.player.u;
  if (!rt.over && u.alive && u.maxHp && u.hp / u.maxHp < 0.3) G.deep = true;
  if ((rt.over || won(rt)) && G.endT == null) G.endT = rt.t;
  const nowOf = () => G.goals.findIndex((g, i) => (g.kind === 'stage' || g.kind === 'main' || g.kind === 'boss') && !G.pass[i] && !G.done[i] && !(G.fail[i] && !G.late[i]));
  const rows = G.goals.map((g, i) => {
    if (!G.done[i] && !G.fail[i]) {
      let ok = false;
      try { ok = !!g.check(rt); } catch (e) { ok = false; }
      if (ok) { G.done[i] = true; if (K1227Q) quietMark(rt, G, i); }
      else { let ng = false; try { ng = !!g.fail?.(rt); } catch (e) { ng = false; } if (ng) G.fail[i] = true; }
    } else if (G.late[i] && !G.pass[i]) {
      try { if (g.check(rt)) G.pass[i] = true; } catch (e) { /* 続ける */ }
    }
    let count = null;
    try {
      if (g.count) count = g.count(rt);
      else if (g.groups && !G.done[i]) { const gs = g.groups(rt); const all = g.total?.(rt) || allIn(gs); if (all > 0) count = [all - aliveIn(gs), all]; }
    } catch (e) { count = null; }
    return { srcDef: !!(g.count && count), text: g.textOf ? g.textOf(rt) : g.text, kind: g.kind, done: !!G.done[i], fail: !!G.fail[i], quiet: !!G.quiet?.[i], idle: !!G.idle?.[i], count, countUnit: g.countUnit, left: null };
  });
  // K1268（kaito 12/20「ミッション達成してもミッションが変わらない時がある」）：戦の筋書きが先の段へ進んだのに、前の段の済の見分け（check）が立たず、
  //   右上の札が前の段のまま残る事があった。①後の段が済んだら、それより前の済んでいない段も済にする ②戦の今の主の任務（rt.objectives の済んでいない main）の字が
  //   後の段の字と同じなら、それより前の段を済にする（札を戦の今に合わせる）。字と数・時計の決まりは変えない。?k1268seq=0 で前
  if (K1268SEQ) {
    const st = (i) => G.goals[i].kind === 'stage';   // 戦全体の大将の目標（main・boss）は触らない
    let last = -1;
    for (let i = 0; i < G.goals.length; i++) if (st(i) && G.done[i]) last = i;
    try {
      const cur = (rt.objectives || []).filter((o) => o.kind === 'main' && !o.state).map((o) => String(o.text || '').trim());
      if (cur.length) for (let j = G.goals.length - 1; j > last; j--) { if (!st(j) || G.done[j]) continue; const tx = String(rows[j].text || '').trim(); if (tx && cur.includes(tx)) { last = Math.max(last, K1891DJ ? ownFirst(G, groupHead(rt, G, j, tx)) : j); break; } }
    } catch { /* 読めなければ①だけ */ }
    for (let i = 0; i < last; i++) if (st(i) && !G.done[i] && !G.fail[i]) { G.done[i] = true; rows[i].done = true; if (K1227Q) { quietMark(rt, G, i); rows[i].quiet = !!G.quiet?.[i]; rows[i].idle = !!G.idle?.[i]; } }
  }
  // 今の目標：済んでいない最初の段の目標（無ければ大将）。残りの時は、今の目標になった時から数える
  const now = nowOf();
  // 「〇〇を破れ」「〇〇を止めよ」のように敵を相手にする今の目標は、何人中何人を倒したかを出す（十八の2・BZ。全戦）。
  //   戦が数を決めていない（count も groups も無い）時だけ：段の流れ（b_depth.js）の寄せた敵、無ければ目標の字に合う敵の組の数
  if (now >= 0 && rows[now].count == null && !rows[now].done) {
    const g = G.goals[now];
    if ((!g.count || g.stageCount) && !g.groups && g.kind === 'stage' && FOE_VERB.test(rows[now].text) && !(SAKU_NG && SAKU_VERB.test(rows[now].text))) rows[now].count = foeCount(rt, rows[now].text);
  }
  // 11/9 kaito（遊んだ声 7）：「何人中」の分母は決めたら増やさない。最初に出た数を覚え、増えても分子を分母までに収める
  {
    const L = G.lockDen || (G.lockDen = {});
    // 12/05 クラウド 小牧の持ち主：同じ行でも字が替われば（続きの段の次の任務）別の相手なので分母を決め直す（前の段の 1 に縛られ 0/1 のまま止まった）
    const LT = G.lockTxt || (G.lockTxt = {});
    for (let i = 0; i < rows.length; i++) {
      const c = rows[i].count;
      if (!Array.isArray(c) || !(c[1] > 0)) continue;
      //   段の始めは兵が一組ずつ出るので（初めの一コマは 1）、字が替わって三秒は大きい方へ決め直す
      const T0 = G.lockT0 || (G.lockT0 = {});
      if (L[i] != null && LT[i] !== rows[i].text) { L[i] = null; T0[i] = rt.t; }
      LT[i] = rows[i].text;
      if (L[i] == null || (T0[i] != null && rt.t - T0[i] < 3 && c[1] > L[i])) L[i] = c[1];
      // 分子は分母の割合で縮める（そのまま収めると、新手で分母が増えた段が「あと0人」のまま止まって見えた・11/9 天王寺岡山の①）
      else if (c[1] > L[i]) rows[i].count = [Math.min(L[i] - 1, Math.floor(c[0] * L[i] / c[1])), L[i]];
      // 12/12 クラウド 河田の持ち主（okashii_1000_tokugawa T56「0/2・1/2 が行ったり来たり」）：新手が段の組に足されると
      //   残りが増えて分子が下がり、数が戻って壊れて見えた。同じ字の間は分子を下げない（満ちていない間は分母−1まで）
      const N = G.lockNum || (G.lockNum = {}), rc = rows[i].count;
      if (LT[i] !== N['t' + i]) { N['t' + i] = LT[i]; N[i] = 0; }
      if (globalThis.__apx?.k1212n !== 0 && rc[0] < N[i]) rows[i].count = [Math.min(N[i], c[0] >= c[1] ? rc[1] : rc[1] - 1), rc[1]];
      N[i] = Math.max(N[i], rows[i].count[0]);
    }
  }
  if (now >= 0 && K1848 && !rows[now].done && !rows[now].fail) {   // K1848：段を閉じる決めと同じ数だけを出す
    const g = rows[now], q = G.goals[now], nT = +((/(\d+)人/.exec(g.text || '') || [])[1] || 0), own = ownCount(rt), jibun = q.count && !q.groups && !q.kuzure && !KUZURE.has(rt.def?.key) && g.srcDef;   // kuzure＝組の討死の数。組が崩れて閉じる段なので、閉じるまで動かない事がある（刀根坂：本人が 18 人討っても 1/18 のまま・設楽原 2/4 のまま）
    g.mae = g.count;
    if (nT > 1 && g.count && g.count[1] === nT) { /* 字が「〇人」と言い、同じ人数を数えている段はそのまま（稲生「林勢を7人討て」） */ }
    else if (rt._g89?.on && (jibun || !FOE_VERB.test(g.text || ''))) { if (!jibun) g.count = null; }   // 本人待ちの関（二人討つまで筋書きが止まる）は段の決めではない：戦が数を持つ段はその数のまま（鴫野 0/10 が流しによって 0/2 になった）、討つ字でない段（荷を焼け・旗を追え）には出さない
    else if (own) { g.count = own.count; g.ato = own.ato; g.own = own.own; }
    else if (!jibun) g.count = null;   // 組の名や組の残りから推した数は、動かないまま段が閉じた（天王寺 20/25・桶狭間 4/5）：戦が自分で決めた数だけ残す
    { const M = K1860 && MONO[rt.def?.key], c = M && rt.flags && M[0].test(g.text || '') ? M[1](rt.flags) : null; if (c && c[1] > 1) { g.count = [Math.min(c[0] || 0, c[1]), c[1]]; g.ato = null; } }   // K1860 Y6：焼く・外す・消す・灯す物の数
    { const n = futatsume(rt, G, now, g); if (n) g.ni = n; }
  }
  // K1501：途中の段から始めた時、始めに出た行より前は前に果たした分（結果の札で果たした事にする）
  if (K1501 && rt.resumedFrom != null && G.from !== rt.resumedFrom && now >= 0 && !rt.over) { G.from = rt.resumedFrom; G.fromI = Math.max(G.fromI || 0, now); }
  if (now !== G.nowI) { G.nowI = now; G.nowT0 = G.endT ?? rt.t; if (now >= 0) { (G.k0 || (G.k0 = []))[now] = rt.stats?.kills || 0; (G.t0s || (G.t0s = []))[now] = rt.t; } }
  if (K1886Q && now >= 0) markActed(rt, G, now);
  // K360②（11/17 長篠の写真で右上に「残り 1666:22」）：時切れを付けない目標の印（sec: 99999・1e6・Infinity）は時計を出さない。一時間より長い制限は「時計無し」
  if (now >= 0 && G.goals[now].sec && G.goals[now].sec < 3600 && !G.done[now] && !G.fail[now]) {
    const left = G.goals[now].sec - ((G.endT ?? rt.t) - G.nowT0);
    if (left <= 0 && !rt.over) { G.fail[now] = true; G.late[now] = true; rows[now].fail = true; }
    else rows[now].left = Math.max(0, left);
  }
  // 右上に見せる今の行（K473：行き先に着いた行は見せる上で次へ進める）。now は今まで通り（行き先の印・数え）
  const shown = G.arr ? G.goals.findIndex((g, i) => (g.kind === 'stage' || g.kind === 'main' || g.kind === 'boss') && !G.pass[i] && !G.done[i] && !G.arr[i] && !(G.fail[i] && !G.late[i])) : now;
  return { rows, now, shown: shown >= 0 ? shown : now, stars: starsOf(rt, rows) };
}

// K1756-124（文句表 24「柵に触っていないのに『柵を引き倒せ 5/9』の数が増える」）：柵・塀・門を倒す段で「倒せ」に当たり、討たれた敵の数を出していた。倒す物が人でない札には数を出さない。?k1756saku=0 で前
const SAKU_NG = !/[?&]k1756saku=0(&|$)/.test(globalThis.location?.search || ''), SAKU_VERB = /(柵|塀|門|木戸)を?[^、。]{0,4}倒せ/;
// K1848（12/29 aimi「何をすればいいかすぐわかるか」）：札の数は、段を閉じる決め（k1489_task.js の本人の働き have/want）と同じ数にする。
//   前は「数は帯（#k1491）が出す」と null を返していたが、帯は K1756-01 で隠したので、本当の数がどこにも出ていなかった。
//   討つ段＝[討った, 要る]（末は札が「2/3」と書く）・守る段＝あと何秒（五秒きざみ）・移る段と決めの無い段＝null（前の決めのまま）。?k1848=0 で前
// 一つの字の中で筋書きが次の相手へ進む段（田野：谷道の殿→二の手→下手の三つが同じ字で、数が 3/4→0/4→5/6 と戻って見えた）：
//   二つ目の務めからは、戦が今の相手の字（rt.objectives の主の一行）を持っていればそれを、無ければ「前に残る敵を討て」「まだ残る敵を討て」を替わる替わる札に出す。本人待ちの関の割り込みは元の務めの続き。
// 一人の将を討つ字に「0/3」と出ると、将が三人いるように読めた（b11・桶狭間の義元・姉川の遠藤・八王子の中山など十ほどの戦）。数は手前の敵の務めなので、数が出ている間だけ「義元の周りの兵を討て」に。数が消えたら元の字
//   段の表の行も続きの行も最後に通る hud_goals.js の一か所から呼ぶ
export function mawari(rt, G, now, g) {
  if (!(g.own && !g.done && g.count && g.count[1] > 1 && g.count[0] < g.count[1])) return null;
  const M = G.mw || (G.mw = {}), K = now + ':' + g.text;
  if (M.K === K && (M.t || rt.t < M.at)) return M.t;
  const s = ninmuMap(String(g.text || '')); M.K = K; M.at = rt.t + 1; M.t = null;
  const utsu = (n) => [n + 'を', n + 'を自ら', n + 'を自分で'].some((w) => { const i = s.indexOf(w); return i >= 0 && /^(討|止め|退け|破|倒|斬)/.test(s.slice(i + w.length)); });   // 討つ相手の時だけ（「使者を送れ」は拾わない）
  const b5 = rt._g5?.goals?.[now];   // まだ戦場に出ていない将（八王子の中山勘解由）は、段の表の名で引く
  if (b5?.kind === 'boss' && b5.name && utsu(b5.name)) M.t = b5.name + 'の周りの兵を討て';
  else for (const u of rt.army?.units || []) {
    const n = u.name; if (!n || n.length < 3 || u.team === rt.player.u.team || /[将頭侍兵衆]$/.test(n)) continue;
    const nm = [n, n.slice(-2), n.slice(0, 2)].find(utsu);
    if (nm) { M.t = nm + 'の周りの兵を討て'; break; }
  }
  // 同じ将の二つ目の字は、同じ字のまま数が 0 へ戻って見えるので「まだ残る敵を討て」に
  if (M.t) { const U = M.used || (M.used = {}); if (U[M.t] && U[M.t] !== K) M.t = NOKORU[1]; else U[M.t] = K; }
  return M.t;
}
const NOKORU = ['前に残る敵を討て', 'まだ残る敵を討て'];
function futatsume(rt, G, now, g) {
  const id = g.count && g.own && g.count[1] > 1 && g.count[0] < g.count[1] /* 札に数が見えた務めだけ（前の行の済んだ務めが数秒残る：桶狭間④・稲生②） */ ? g.own.replace(/:\d*$/, '') : null, K = now + ':' + g.text, M = (G.ni || (G.ni = {}))[K] || (G.ni[K] = { ids: new Map(), last: null });   // 行と字ごと（同じ行でも字が替われば、その字の一つ目）
  if (!id) return M.last;
  if (!M.ids.has(id)) {
    let t = null;
    if (M.ids.size) {
      const base = ninmuMap(String(g.text || ''));
      try { t = (rt.objectives || []).filter((o) => o.kind === 'main' && !o.state).map((o) => ninmuMap(String(o.text || '').trim())).find((q) => q && q.length <= 18 && FOE_VERB.test(q) && q !== base && q !== g.text && ![...M.ids.values()].includes(q)) || null; } catch { /* 読めなければ共通の字 */ }
      t ||= NOKORU[[...M.ids.values()].at(-1) === NOKORU[0] ? 1 : 0];
    }
    M.ids.set(id, t);
  }
  const r = M.ids.get(id); M.last = id.startsWith('og89') ? null : r; return r;   // 関が明けたら元の字へ
}

export function ownCount(rt) {
  const S = rt._own89S;   // 関（g89）が務めの途中に割り込んでいる間も、元の務めの数を出し続ける（姉川「磯野勢を迎え撃て」が 2/9 → 0/4 → 2/9。関の間の討ちも務めに数える）
  if (S && !S.fin && !rt.flags?.dp?.cur?.k89 && rt._g89?.on && String(rt._own89?.key).startsWith('g89') && S.O.want > 1 && S.at - S.O.t0 <= 75 && !(rt._g5?.nowT0 > S.at + 1)) return { count: [Math.min(S.O.want, (rt.stats?.kills || 0) - S.O.k0 + S.O.assist), S.O.want], ato: null, own: 'o' + S.O.key + ':' + S.O.want };
  const N = taskNow(rt), C = rt.flags?.dp?.on ? rt.flags.dp.cur : null, T = C?.k89, O = rt._own89?.scan > rt.t - .1 ? rt._own89 : null;   // 務めの関は毎コマ呼ばれている間だけ（前の段の関の数を次の段に残さない）
  if (!T && !O && !rt.retryOpen) return null;
  // 務めの関（ownTask）は 75 秒たつと一人で済む：残りの決めに合わせて分母を 1 に（1 の時は札が数を出さない）
  const want = !T && O && rt.t - O.t0 > 75 ? Math.min(1, N.want) : N.want;
  const own = (T ? 'd' + C.t0 : '') + 'o' + (O?.key ?? '') + ':' + (T?.kind === 'hold' ? '' : want);   // own＝どの務めの数か（替わったら札は分母を決め直す）
  if (!(want > 0)) return T ? { count: null, ato: null, own } : null;
  if (N.num) return { count: [Math.min(N.have, want), want], ato: null, own };
  if (T && T.kind === 'hold') {   // 守った秒が満ちても、段の長さ（dur）までは閉じない。最後の一割は本人が一人討つまで進まないので、その間は秒を出さない（止まった秒は嘘になる）
    const left = Math.max(N.want - N.have, T.dur - (rt.t - (C.t0 ?? rt.t)));
    return { count: null, ato: left > 0 && !((T.ring || 0) >= N.want && !(N.have >= N.want)) ? Math.ceil(left / 5) * 5 : null, own };
  }
  return { count: null, ato: null, own };
}

// K1860 Y6（12/30）：人でなく物を数える段。戦がもう持っている数をそのまま札の n/N に出す（字は足さない）。段の決めと同じ数だけを書く。?k1860=0 で前
const K1860 = !/[?&]k1860=0(&|$)/.test(globalThis.location?.search || '');
const MONO = {
  tottori: [/舟二艘/, (F) => [F.burnt, 2]],
  saika: [/杭を外す/, (F) => F.stakes && [F.stakes.reduce((n, a) => n + (a.pulled ? 1 : 0), 0), F.stakes.length]],
  kizugawa: [/甲板の火を消/, (F) => [F.doused, 3]],
  mitsukuri: [/松明を灯/, (F) => [F.lit, 3]],
};
// 田野 31/42 は三つの相手の討死の合わせ。 段の数が組の討死だけの戦（上田 0/9・0/6、忍 0/8 が動かないまま段が閉じた）。本人の務めの数だけを出す
const KUZURE = new Set(['k05_ueda', 't10_oshi', 'tano']);
const FOE_VERB = /破れ|破る|討て|討つ|倒せ|崩せ|止めよ|止める|退けよ|押し返|迎え撃|受け止め|蹴散ら|防げ/;
function foeCount(rt, text) {
  // 11/18 クラウド根来の持ち主（写真 130秒「坊舎の縁から堀秀政を狙う鉄砲衆を討て 16/59」）：段の流れの寄せ手を全部数えると、
  //   字の相手（縁の鉄砲衆 数挺）と数が合わず、段が明ける時も 59 に遠く進まないように見えた。戦が字の相手の数を持つ時はそれを使う（null で数を出さない）
  if (typeof rt.def?.stageFoeCount === 'function') { const c = rt.def.stageFoeCount(rt); if (c !== undefined) return c; }
  // K1254（12/20 クラウド・全戦の遊び：稲生の段4「自分で林勢を7人討て」に札は「0/18〜0/21」＝林勢の組の人数）：字が「〇人」と言う段は、その人数を分母にする。
  //   戦が自分の数え（missionProgress の「a／〇」）を持つ時はそれを分子に。無ければ寄せ手の討たれた数を〇人までで数える。?k1254cnt=0 で前
  const nWant = K1254CNT ? +((/(\d+)人/.exec(text || '') || [])[1] || 0) : 0;
  if (nWant > 0) {
    const mp = /(\d+)\s*[／/]\s*(\d+)/.exec(String(rt.def?.missionProgress?.(rt) ?? ''));
    if (mp && +mp[2] === nWant) return [Math.min(nWant, +mp[1]), nWant];
  }
  const C = rt.flags?.dp?.on && rt.flags.dp.cur;
  if (C && C.k89 || rt._own89 || K1501 && rt.retryOpen && rt.flags.k1501End) return null;   // K1489：段の数は本人の働きだけ（右上の帯・k1489_task.js が出す）
  if (C && C.nTot > 0) { const left = aliveIn(C.groups); if (nWant > 0 && nWant < C.nTot) return [Math.min(nWant, C.nTot - left), nWant]; return [Math.max(0, C.nTot - left), C.nTot]; }
  const m = /(\d+)／(\d+)$/.exec(goalCountText(rt, text, true) || '');
  if (m && nWant > 0 && nWant < +m[2]) return [Math.min(nWant, +m[1]), nWant];
  return m ? [+m[1], +m[2]] : null;
}

// 星は5つまで。目標が5つより多い戦は、果たした割合で5つに割る
const starsOf = (rt, rows) => Math.max(won(rt) ? 1 : 0, Math.min(5, Math.round(rows.filter((r) => r.done).length * 5 / Math.max(5, rows.length))));

// 今の目標の相手と場所 { x, z, unit, label }（四分の一秒ごとに選び直す）
export function goalTarget(rt) {
  const jt = jikanTask(rt); if (jt) return jt;   // 逆寄せの中の別の任務：▼・床の矢印・地図・残りの m を一つの点に
  // 戦固有の道案内を地図と頭上の印で共有する。
  if (rt && !rt.over && rt.def.goalTargetOverride) return rt.def.goalTargetOverride(rt);
  const G = rt?._g5;
  if (!G || rt.over) return null;
  if (rt.t < G.tgAt && rt.t > G.tgAt - 0.3) return G.tg;
  const oldTg = G.tg;
  G.tgAt = rt.t + 0.25; G.tg = null;
  const f = fiveGoals(rt);
  if (!f || f.now < 0) return null;
  const g = G.goals[f.now], text = f.rows[f.now].text;
  const me = rt.player.u.team;
  let unit = null, x = NaN, z = NaN;
  if (g.kind === 'boss') unit = bossUnit(rt, g.name);
  if (!unit && K1228GJ && /討/.test(text) && jikanOn(rt)) { const p = jikanPin(rt), u = p?.unit; if (u && u.alive && !u.gone && u.team !== me && u.name && text.includes(u.name)) unit = u; }
  if (!unit && /討/.test(text)) unit = (rt.army?.units || []).find((o) => o.alive && !o.gone && o.team !== me && o.name && o.name.length >= 2 && text.includes(o.name)) || null;
  if (unit) { x = unit.pos.x; z = unit.pos.z; }
  // 目標の場所が決まっている時（門・口など）：その場所（g.place）
  if (!unit && g.place) { const p = g.place(rt); if (p) { x = p.x; z = p.z; }
    // K1348：その場所に着いても終わらない討つ任務は、残る敵の備へ移した任務の印（mission_pin_target.js）と同じ所を指す
    if (K1348 && p && Math.hypot(p.x - rt.player.u.pos.x, p.z - rt.player.u.pos.z) < 14) { let m = null; try { m = missionTarget(rt); } catch (e) { m = null; } if (m?.k1214) { x = m.x; z = m.z; } } }
  if (!unit && !Number.isFinite(x) && g.groups) {
    let sx = 0, sz = 0, n = 0;
    for (const gr of g.groups(rt) || []) for (const o of gr?.units || []) if (o.alive && !o.gone) { sx += o.pos.x; sz += o.pos.z; n++; }
    if (n) { x = sx / n; z = sz / n; }
  }
  if (!Number.isFinite(x)) {
    let p = null;
    try { p = missionTarget(rt); } catch (e) { p = null; }
    // 金の▼一つで示す戦（def.goalSignOnly）は、持ち場に着いたら自分の頭上に▼を残さない（守る間の敵は赤い▼）
    if (p?.arrived && rt.def.goalSignOnly) return null;
    if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) { x = p.x; z = p.z; if (p.unit?.alive && p.unit.team !== me) unit = p.unit; }
  }
  let around = false, crowd = '';
  if (!Number.isFinite(x) && /本陣|旗本|馬廻|大将/.test(text)) {
    // 行き先の定めの無い時：本陣・旗本は敵の大将の周り
    const bg = G.goals.find((q) => q.kind === 'boss');
    const bu = bg ? bossUnit(rt, bg.name) : (rt.taisho?.b?.u?.alive ? rt.taisho.b.u : null);
    if (bu) { x = bu.pos.x; z = bu.pos.z; around = true; }
  }
  if (!Number.isFinite(x) && /先手|備|勢|組|兵|敵|勝/.test(text)) {
    // 敵の隊：自分にいちばん近い敵の固まり（近い八人の真ん中）
    const P = rt.player.u.pos, near = [];
    for (const o of rt.army?.units || []) {
      if (!o.alive || o.gone || o.team === me || o.civ || o.isStruct || o.noTarget || o.fleeing || o.team > 1) continue;
      const d = (o.pos.x - P.x) ** 2 + (o.pos.z - P.z) ** 2;
      if (near.length < 8) { near.push([d, o]); near.sort((a, c) => a[0] - c[0]); } else if (d < near[7][0]) { near[7] = [d, o]; near.sort((a, c) => a[0] - c[0]); }
    }
    // K1348：一番近い八人が替わるたびに▼が別の固まりへ跳ねた。前に指した固まり（14m の内に三人）がまだいて遠くなければ、その固まりを指し続ける
    if (K1348 && near.length >= 3 && oldTg?.crowd === text) {
      let n = 0, sx = 0, sz = 0;
      for (const o of rt.army.units) if (o.alive && !o.gone && o.team !== me && !o.civ && !o.isStruct && !o.noTarget && !o.fleeing && o.team <= 1 && Math.hypot(o.pos.x - oldTg.x, o.pos.z - oldTg.z) < 14) { n++; sx += o.pos.x; sz += o.pos.z; }
      if (n >= 3 && Math.hypot(sx / n - P.x, sz / n - P.z) < Math.sqrt(near[0][0]) * 1.5 + 14) { x = sx / n; z = sz / n; }
    }
    if (near.length >= 3) crowd = text;
    if (near.length >= 3 && !Number.isFinite(x)) { x = near.reduce((n, q) => n + q[1].pos.x, 0) / near.length; z = near.reduce((n, q) => n + q[1].pos.z, 0) / near.length; }
  }
  if (!Number.isFinite(x)) return null;
  // 「印へ進め」とは言わず、目標の場所の名で（kaito 11/3 K173）
  const placeGo = `${goalNoun(text) || String(text).split(/[、。でを]/)[0]}へ進め`;
  const action = g.action || (/火|焼/.test(text) ? placeGo : /門|木戸/.test(text) ? '門へ進め' :
    /討|退け|崩|押し返|たお|倒/.test(text) ? '敵をたおせ' : /守/.test(text) ? 'ここを守れ' :
    /集ま|待/.test(text) ? '味方の旗へ進め' : placeGo);
  G.tg = { x, z, action, unit: around ? null : unit, label: unit?.name && !around ? '' : g.noun ?? goalNoun(text), boss: g.kind === 'boss', crowd };
  return G.tg;
}

// battle.js の onKill から：自分で討った名のある者・討たれた大将を覚える
export function goalsKill(rt, v, k) {
  const G = rt?._g5;
  if (!G || !v?.name) return;
  if (k?.isPlayer) G.own.add(v.name);
  G.dead.add(v.name);
}

// 戦の後の結果の札（screens.js）へ：5つの目標と星の数
// 12/30 K1756：終わりの札の「（戦わずに済んだ）」が、大きな ✓ を抑える印（四十五秒より短い・四つ目からの ✓）まで拾い、本人が討った段にも付いて星が消えていた。
//   札に書くのは本人の討ちが 0 の段だけ（戦の中の静かな済は前と同じ）。?k1756z=0 で前
const K1756Z = typeof location === 'undefined' || !/[?&]k1756z=0(&|$)/.test(location.search);
export function goalsResult(rt) {
  const f = fiveGoals(rt);
  if (!f) return null;
  const from = K1501 ? rt._g5?.fromI || 0 : 0;
  // K1886 甲3：討ちが 0 でも、組が討った・持ち場に居た・敵の前に出た段は「戦わずに済んだ」にしない（?k1886q=0 で K1756 のまま）
  return { rows: f.rows.map((r, i) => ({ t: r.text, on: r.done || i < from, quiet: r.done && (K1756Z ? !!rt._g5?.noKill?.[i] : r.quiet) && (!K1886Q || !!r.idle) })), stars: f.stars };
}
