// K780 遊び時間（kaito 12/06「全ての戦が15分程度を想定しているのに…簡単に少しの戦い・流れでステージが終わってしまうのはよくない」）
//   全戦で共通の物差し：一戦は 12〜18 分。台本ごとの手直しはせず、戦の規模（見た敵の兵の山）と段の数から決める。
//   ① 段の寄せの厚み：戦の途中で立つ敵の寄せ（enemyGroup）は、今の段までの歩みが物差し（15分÷段の数）より速い時だけ人を足す
//      （倍は 1〜1.6・本物の兵の上限 250 の内）。討つ数で進む段は、そのぶん本人が長く斬り合う。
//      物差しより遅い戦（22 分に向かう）は、新しく立つ寄せを細くする（0.65 倍まで）。
//   ② 終の逆寄せ：任務を果たした時が 12 分より前なら、勝ちに締める前に敵の新手（逆寄せ）を幾波か本人へ寄せる。
//      波は十三分に届くまで重ねる（多くて八波）、一波の人数は戦の規模から（見た敵の山の三割・十四〜三十人）。
//      本人がその波で討った（波の四分の一）か、波が崩れるまで場に居て一人でも討った時だけ次の波へ（K780：本人の手で進む）。
//      何もしなければ進まず、戦の打ち切り（十八分）で負けになる。
//   ?k780jikan=0・def.k780jikanOff で前の通り。
import { enemyGroup, k712March } from './bhelp.js';
import { k830WaveSpot } from './spawn_sight.js';
import { timeLimitOf } from './time_limit.js';
import { stageNow } from './stages.js';
import { cpStep } from './battle_checkpoint.js';
import { stagesLeft } from './goals5.js';
import { F84DOM } from './f84_leak.js';

const OFF = typeof location !== 'undefined' && /[?&]k780jikan=0\b/.test(location.search);
// 12/26 14:20 UTC クラウド伊賀の持ち主（act bot --mobile 1357 の 700〜732秒：侍大将を討って崩れた新手二十五〜二十九人が、本人の二十五m 内で背を向けたまま居続けた）：
//   侍大将の討死・『退』の締めで崩す口（下の二か所）は、共通の崩れ（army_groups の morale）と違い逃げる向きを決めず、隊の既定の北（0,-1）へ走らせていた。
//   本人の向こうから来た波は本人の脇を抜けて走る。戦の定義が向きを決めていない隊（fleeSet 無し）だけ、本人から離れる向きへ逃がす（全戦共通・?k1226kfd=0 で前）
const K1226KFD = !(typeof location !== 'undefined' && /[?&]k1226kfd=0\b/.test(location.search));
const fleeAway = (rt, g) => {
  if (!K1226KFD || !g || g.fleeSet || !g.count || !g.center) return;
  const c = g.center(), P = rt.player?.u?.pos; if (!c || !P) return;
  let dx = c.x - P.x, dz = c.z - P.z; const l = Math.hypot(dx, dz);
  if (l < 0.5) { const f = g.forward?.(); if (!f) return; dx = -f.x; dz = -f.z; } else { dx /= l; dz /= l; }
  g.fleeDir = { x: dx, z: dz };
};
// おかしい所 412・433・474・495・557・688・723（12/09 クラウドわ）：締めの見出し（【小谷城、落ちる】等）と締めの台詞の刻（勝鬨・余韻）が出た後に
//   逆寄せが始まり「終わったと言った後に新手が湧く」・見出しが付ける 'ending' で逆寄せの間ピンも消えていた。
//   逆寄せを始める時に、その直前の締めの見出しを出さずに預かり、締めの刻（rt.after）も止めて預かる。逆寄せが済んだら見出しと刻を戻して締める。?k780ep=0 で前
const EP_OFF = typeof location !== 'undefined' && /[?&]k780ep=0\b/.test(location.search);
// おかしい所 511（12/10 クラウドわ・設楽原「任務の後 2分半 同じ骸の前で画面が一つも動かない」）：開けた野では逆寄せの波が毎回 160m 先（K712 の遠い所）に立ち、
//   かかれまでの歩みで本人の所まで六十〜七十五秒かかり、波の間ずっと何も来なかった（act bot --mobile 433→855秒で五波・止まり最大八十三秒）。
//   波は先に 40〜95m の見えない所（K830）から出し、本人の五十m 内に着くまでは駆けて寄せる（u._catchRun・着いたら外す）。?k511=0 で前
const K1212FF = !(typeof location !== 'undefined' && /[?&]k1212ff=0\b/.test(location.search));   // 12/12 信貴山の持ち主：「退け」の締めの二秒も命の下限を保つ
const K1227RF_OFF = /[?&]k1227rf=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 崩れた波へ本人狙いを付け直さない（waveTick）
const K511 = !(typeof location !== 'undefined' && /[?&]k511=0\b/.test(location.search));
// K804（kaito 12/07「15分くらいでいい」・12/24 mi-f）：腕の立つ本人は波を一つ十〜二十秒で崩し、八波で打ち切ると九〜十一分で終わっていた（12/20 の全戦の遊び：森部 544秒・岐阜 559・木ノ芽峠 563 ほか八戦）。
//   波の上限（既定 8）に届いても十二分（MIN）より前なら波を重ねる（多くて二十波）。戦ごとの k780MaxWaves はそのまま。?k804=0 で前
const K804 = !(typeof location !== 'undefined' && /[?&]k804=0\b/.test(location.search));
// 12/12 クラウド 真田丸の持ち主（全アカウント最優先の重さ）：_f19（描かず・iPhone 横の真似）で逆寄せの新手 三十人を一コマで作り 81ms の引っかかり
//   → 新手は一コマ二人ずつ組み立てる（bhelp.js enemyGroup の queue 'rest'。数・並び・強さは同じ）。揃うまでは波の数え（崩れ・消え）を待つ。?k780q=0 で前
const K780Q = !(typeof location !== 'undefined' && /[?&]k780q=0\b/.test(location.search));
const K1489J = globalThis.__k71off?.('k1489') === false;   // ?try=1 の裏・?k1489=0 で前
export const JIKAN = { AIM: 900, MIN: 720, END: 780, WAVE_SEC: 100, CAP: 250, WAVE_MAX: 75, HARD: 900 };
// K1251（kaito 12/20「全部直して」・docs/review/zensen_ux_1220.md 根3）：全65戦の遊びで、23戦の最後が同じ一文「取って返す敵の新手を退けよ」の波になり、
//   どの戦も同じ終わり方に見えた（飽きの一番の元）。波ごとに、その戦の敵の名の「侍大将」を一人立て（名札・ピンはその将・命は並の侍の倍）、
//   本人がその将を討てば波は崩れて次へ。任務の一行も戦の敵の名で出す（例「信勝方の侍大将を討て」）。数・時刻の物差し（12〜18分）は前と同じ。?k1251=0 で前
const K1251 = !(typeof location !== 'undefined' && /[?&]k1251=0\b/.test(location.search));
const MATSU_OFF = typeof location !== 'undefined' && /[?&]matsu=0(&|$)/.test(location.search);
function foeName(rt) {
  // 12/24 19:45 UTC クラウド kinome 持ち主（act bot --mobile 1928-kinome：任務の一行が「越前一向一揆・木の芽峠の城塞群の侍大将を討て」と携帯の札に収まらない長さ）
  //   → 戦が短い敵の名（def.k780Foe）を持つ時はそれで言う。持たない戦は前の通り軍の名
  if (rt?.def?.k780Foe && (rt.player?.u?.team ?? 0) === 0) return rt.def.k780Foe;
  const S = rt?.def?.sides; const tm = rt?.player?.u?.team ?? 0;
  const s = S && (tm === 1 ? S.a : S.b);
  return String(s?.name || '敵').replace(/^\s+|\s+$/g, '');
}
// K1325 試し遊び #1（12/25 if03：侍大将を討った後も 4〜5 分「侍大将を討て」のまま）：討った名の将は次の波では名の無い侍になる（units.js の _slain）ので、
//   生きた侍大将が居ない間は一行を「新手を退けよ」に替える（字だけ・波と勝ち負けは同じ）。?fudaif03=0 で前
const FUDA = !(typeof location !== 'undefined' && /[?&]fudaif03=0\b/.test(location.search));
const K1228FG = !/[?&](k1228fg|k1225ld)=0\b/.test(globalThis.location?.search || '');
function leadGone(rt, S, T) {
  const W = S.wave;
  if (W && W.lead !== undefined) return !W.lead?.alive;   // 今の波の侍大将（居ない波は null）
  // 12/28 11時 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 五本：終の逆寄せで右上が『侍大将を討て』五十秒⇔『新手を退けよ』三〜五秒を四〜五度行き来）：
  //   将が討たれると波はその場で了り（did＝leadDown）、波の間（gap 四秒）だけ _slain の名で「退けよ」が出ていた。波の侍大将は毎波の新しい一人（k1225ld）なので、
  //   波の間と新手の組み立て中（将が決まる前の一秒足らず）は、次の将を待つ「討て」のままにする（字だけ・波・勝ち負け・ピンは同じ。全戦共通・?k1228fg=0 で前）
  if (K1228FG && !S.done && (W ? W.lead === undefined : S.gap != null)) return false;
  const d = rt.army?._slain;   // 波の合間・組み立て中：その名が討たれていれば、次の波にも立たない
  return !!d && (d.has(T.dead0) || d.has(T.dead1));
}
// 右上の一行の二つの字と、_slain の鍵（units.js と同じく名の空白より前を外す）。戦ごとに一度だけ作る
function fudaTexts(rt) {
  const foe = foeName(rt), who = `${foe}の侍大将`, key = who.replace(/^.* /, '');
  return { kill: `${who}を討て`, rest: `${foe}の新手を退けよ`, dead0: `0|${key}`, dead1: `1|${key}` };
}
export function jikanText(rt) {
  if (!K1251) return '取って返す敵の新手を退けよ';
  const S = rt?._k780j;
  if (!FUDA || !S) return `${foeName(rt)}の侍大将を討て`;
  const T = S.fuda || (S.fuda = fudaTexts(rt));
  return leadGone(rt, S, T) ? T.rest : T.kill;
}
// 同じ逆寄せの中で「討て」が「退けよ」に替わっただけか（hud_goals.js：右上の行の番号を進めない）
export const jikanSwap = (rt, text, seen) => { const T = rt?._k780j?.fuda; return !!T && text === T.rest && seen.has(T.kill); };

function off(rt) { return OFF || !rt || !rt.def || rt.def.dojo || rt.def.town || rt.def.k780jikanOff || rt.def.tutorial; }
function st(rt) { return rt._k780j || (rt._k780j = { peak: 0, fac: {}, keys: new Set(), key: null, scan: 0 }); }

// 戦の update から毎コマ（battle.js）：敵の山の大きさと家、段の替わりを数える
export function jikanTick(rt, dt) {
  if (off(rt) || rt.over) return;
  const S = st(rt);
  if (S.wave) waveTick(rt, S, dt);
  const on = !S.done && (S.wave || S.gap != null);
  // 12/19 17 UTC クラウド 高遠の持ち主（act bot 1442 の 602秒★★『兵が戦場の外に出た』：k780WaveTick は新手が揃う間（_k780q）と波の間（gap）に回らず、
  //   戦の update も止まる（jikanFrozen）ので、戦の見張りが一コマも回らない隙があった）：逆寄せの間は毎コマ回る口（def.k780HoldTick）。持たない戦は前の通り
  if (on && rt.def.k780HoldTick) { try { rt.def.k780HoldTick(rt, dt); } catch (e) { /* そのまま */ } }
  // 主の任務は果たしてある。逆寄せの出来は手柄の上乗せで、戦の勝ちは消さない（長 12/07「逆寄せで倒れても負けにしない」）：
  //   本人の命が二割を切ったら組頭が退かせて締める（逆寄せの間は命の下限 hpFloor 0.2 で、一撃で倒れない）。十七分を過ぎても締める
  if (on && ((rt.player.u.hp <= rt.player.u.maxHp * 0.22 && !(rt.def.k780Stay && rt.t < JIKAN.MIN)) || rt.t >= JIKAN.HARD + 120)) {   // k780Stay：十二分までは退で締めない（命は下限の二割で倒れない・稲生）
    // 12/12 16:15 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1604：命が二割を切って『退』で締めた同じ秒に、命の下限が外れ、
    //   その波の新手の囲みに討たれて負けに数えた＝『逆寄せで倒れても負けにしない』に合わない）：退で締める時は、その波の新手も背を向けさせる（?k1212jt=0 で前）
    const wg = S.wave?.g;
    if (wg && !/[?&]k1212jt=0/.test(globalThis.location?.search || '')) {
      fleeAway(rt, wg);
      wg.routed = true; wg.order = 'flee'; wg.focus = null; wg.noRout = false; wg.morale = 0;
      for (const v of wg.units) if (v.alive) { v.fleeing = true; v.target = null; v.atk = null; v.swing = null; v.aiT = 0; }
    }
    S.wave = null; (S.log || (S.log = [])).push(`${rt.t | 0}:${rt.t >= JIKAN.HARD + 120 ? '刻' : '退'}`);
    rt.say('組頭', '深追いは無用。退け、もう十分じゃ', 4);
    finishHold(rt, S, true);
    return;
  }
  S.scan -= dt;
  if (S.scan > 0) return;
  S.scan = 2;
  const tm = rt.player?.u?.team ?? 0;
  let n = 0;
  for (const g of rt.army?.groups || []) {
    if (g.team === tm || g.civ || g.routed || !g.count) continue;
    n += g.count;
    const f = g.faction || g.flag; if (f && !S.wave) S.fac[f] = (S.fac[f] || 0) + g.count;
  }
  if (n > S.peak) S.peak = n;
  let k = null;
  try { k = cpStep(rt) + '|' + (stageNow(rt)?.i ?? ''); } catch (e) { k = null; }
  if (k !== S.key) { S.key = k; S.keys.add(k); }
}

// 段の数（右上の段の表・無ければ見た段の替わり）
function stagesOf(rt) {
  let n = 0;
  try { n = stageNow(rt)?.n || 0; } catch (e) { n = 0; }
  return Math.max(n, rt._k780j?.keys.size || 0, 3);
}
function stageIdx(rt) {
  let i = null;
  try { i = stageNow(rt)?.i; } catch (e) { i = null; }
  return i ?? Math.max(0, (rt._k780j?.keys.size || 1) - 1);
}

// ① enemyGroup が寄せの人数を決める前に呼ぶ（bhelp.js）。list の兵の数を倍にして返す（倍が 1 なら同じ list）
export function jikanScale(rt, o, list) {
  if (off(rt) || !rt.player?.u || !Array.isArray(list) || o.ambush || o.noAI || o.stay || o.reserve || o.fixed) return list;
  if (!(o.order === 'attack' || o.order === 'yari') || (rt.t || 0) < 40 || rt.over || rt.flags?.ending || timeLimitOf(rt)) return list;
  if ((o.team ?? 1) === rt.player.u.team) return list;
  const n = stagesOf(rt), i = stageIdx(rt), per = JIKAN.AIM / n;
  const want = (i + 0.5) * per;                 // 物差し：今の段の半ばに居てよい時刻
  const pace = (rt.t || 0) / Math.max(60, want);  // 1 より小さい＝速すぎる
  // 速すぎる（物差しの 0.85 より前）なら人を足し、遅すぎる（1.2 より後・22 分に向かう）なら寄せを細くする（0.65 倍まで・一組三人は残す）
  if (pace >= 0.85 && pace <= 1.2) return list;
  // 12/08：始めの段は歩みが必ず「速い」と出るので、足す倍は五分かけて上げる（河田：二段目 41秒で 1.6倍の寄せに囲まれ、bot が 87〜172秒で倒れた）
  const ramp = 1 + 0.6 * Math.min(1, (rt.t || 0) / 300);
  const f = pace < 0.85 ? Math.min(ramp, 0.85 / Math.max(0.3, pace)) : Math.max(0.65, 1.2 / pace);
  if (f < 1) {
    const S0 = st(rt); S0.thin = (S0.thin || 0) + 1; S0.f = Math.round(f * 100) / 100;
    return list.map((e) => (!e || typeof e !== 'object' || e.name || !(e.n > 3) ? e : { ...e, n: Math.max(3, Math.round(e.n * f)) }));
  }
  let live = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
  let room = JIKAN.CAP - live;
  if (room <= 4) return list;
  const out = list.map((e) => {
    if (!e || typeof e !== 'object' || e.name || !(e.n > 1) || !(e.type === 'ashigaru' || e.type === 'samurai' || e.type === 'spear' || e.type === 'bow' || e.type === 'gun')) return e;
    const add = Math.min(room, Math.round(e.n * (f - 1)));
    if (add <= 0) return e;
    room -= add;
    return { ...e, n: e.n + add };
  });
  const S = st(rt); S.scaled = (S.scaled || 0) + 1; S.f = Math.round(f * 100) / 100;
  return out;
}

// K1489：本人が討つ段の数を、物差し（15分÷段の数）より速い戦だけ増す（二倍まで）。終わりの逆寄せだけで長さを埋めず、途中の段にも骨を折らせる
export function jikanWant(rt, want) {
  if (off(rt) || !(rt.t >= 0) || timeLimitOf(rt)) return want;
  const n = stagesOf(rt), pace = rt.t / Math.max(60, (stageIdx(rt) + 0.5) * JIKAN.AIM / n);
  if (pace > 1.2) return 1;   // 遅れている戦（桶狭間 22分）は一人でよい
  return pace >= 0.85 ? want : Math.ceil(want * Math.min(2, 0.85 / Math.max(0.3, pace)));
}

// 逆寄せの間の負けの締めを止める（battle.js の finish の頭・やり直しの札 offerRetry より前に呼ぶ）
export function jikanRescue(rt, info) {
  // 逆寄せの間に戦の筋書きが負けで締めかけた（味方の将が討たれた・刻限など。三木・高遠・道明寺で始まってすぐ負けになった）：
  //   主の任務は果たしてあるので、逆寄せをそこで締めて勝ちのまま終える
  const A = rt?._k780j;
  if (A && !A.done && (A.wave || A.gap != null) && !rt.over && (info?.down || rt.tracker?.main === false || info?.failureReason)) {
    A.wave = null; (A.log || (A.log = [])).push(`${rt.t | 0}:負を止`);
    if (rt.objectives) for (const o of rt.objectives) if (o.kind === 'main' && o.state === 'fail') o.state = 'done';
    finishHold(rt, A, true);
    A.frozenEnd = true;   // 締めまでの二秒、負けを言い出した筋書きを止める
    return true;
  }
  // 逆寄せの間のほかの締め（勝ちの時に戦が仕掛けた後の締めの刻＝rt.after が、update を止めても鳴る。三木・高遠で main 無しのまま締まり負けに数えた）は、
  //   逆寄せが済むまで待たせる（締めの中身は勝ちの締めとして預かる）
  if (A && !A.done && (A.wave || A.gap != null) && !rt.over) {
    if (info && Object.keys(info).length) A.info = { ...(A.info || {}), ...info };
    (A.log || (A.log = [])).push(`${rt.t | 0}:締を待`);
    return true;
  }
  return false;
}

// ② 勝ちに締める前（battle.js の finish）。逆寄せを始めたか続いている間は true（締めを待たせる）
//   K1228（決着の関所・k1228_owari.js）：opt.last＝本人が最後の一手をしていない勝ちの時の「最後の一波」。十二分を過ぎていても・信長で出陣でも・逆寄せが済んでいても一波だけ出す
export function jikanHold(rt, info, delay, opt) {
  if (off(rt) || rt.over || info?.down || info?.k01Ending || rt.tracker?.main !== true || !rt.player?.u?.alive) return false;
  if (rt.def.k780NoEndWave?.(rt, info)) return false;
  const S = st(rt);
  const last = !!opt?.last;
  if (S.done && !last) return false;
  if (S.wave || S.gap != null) { S.info = info; S.delay = delay; return true; }
  // 12/24 クラウド 長篠城の持ち主（台帳 12/19 15:45［未］・12/24 台帳4「信長で出陣が 8分で討3・斬り合う相手が少なくて退屈」）：信長で出陣は逆寄せを出さず
  //   七分半で締まっていた（同じ戦の籠城は逆寄せで 722秒・討29）。戦の定義が k780Lord(rt) で true を返す戦だけ、信長で出陣でも逆寄せを出す（他の戦は前のまま）
  if (last ? !!timeLimitOf(rt) : (rt.t || 0) >= JIKAN.MIN || timeLimitOf(rt) || (rt.G?.lord && !rt.def.k780Lord?.(rt))) return false;
  // 敵の居ない戦（静かな城下などの締めの場）には新手を出さない
  if ((st(rt).peak || 0) < 12) return false;
  // 段が残る間の勝ち（大将を討った等）は battle.js の heldWin が最後の段まで待たせる。逆寄せはその後、本当に締める時だけ（小牧で段の途中に始まり、段と重なった）
  // K1489（稲生 135秒で勝ち）：筋書きが自分で締める戦（scriptedEnd）は段の残りを見ずにそのまま終わるので、段の表が筋書きと合わないと逆寄せも出ずに終わっていた
  if (stagesLeft(rt) > 0 && !rt.def.k780IgnoreStages && !(K1489J && info?.scriptedEnd)) return false;
  // 戦固有の締め（scriptedEnd）の時は、逆寄せの間その戦の update を止め（jikanFrozen・battle.js）、締めが付けた本人の守り（invuln）を外す。
  //   止めないと ending を戻した所で筋書きが win を毎コマ呼び直す（樫井）
  S.frozen = true;   // どの締めでも、逆寄せの間は戦の update を止める（道明寺：勝ちの後も筋書きが win を呼び直して ending を立て、bot が止まり負けに数えられた）
  S.invuln = !!rt.player.u.invuln; if (S.frozen) rt.player.u.invuln = false;
  // K804：主の任務を果たした時に命が少ないと、逆寄せの一波目で二割を切り「退け」で一分足らずに締まっていた（12/24 岐阜 act bot：531秒に始まり 587秒に退）。始めに息を整える（命を六割まで戻す）。?k804=0 で前
  if (K804 && rt.player.u.hp < rt.player.u.maxHp * 0.6) rt.player.u.hp = rt.player.u.maxHp * 0.6;
  S.floor0 = rt.player.u.hpFloor || 0; rt.player.u.hpFloor = Math.max(S.floor0, 0.2);   // 逆寄せの間は本人が倒れない（命の二割で締める）
  const need = JIKAN.END - rt.t;
  S.waves = last ? 1 : Math.max(1, Math.min(6, Math.ceil(need / JIKAN.WAVE_SEC)));
  // K1228 最後の一波：済んだ逆寄せの印を戻し、打ち切り（battle_pacing の十八分）に二分半の間を足す
  if (last) { S.last = { name: opt.name, t0: rt.t }; S.done = false; S.then = null; rt.pacingBonus = (rt.pacingBonus || 0) + 150; }
  S.size = Math.max(14, Math.min(30, Math.round(S.peak * 0.3)));
  S.i = 0; S.info = info; S.delay = delay; S.t0 = rt.t; S.k0 = rt.stats?.kills || 0; S.h0 = rt.playerHitN || 0; S.act = 0;
  S.ending = rt.flags.ending; rt.flags.ending = false;
  rt.tracker.main = null;
  rt.heldWin = null;
  if (!EP_OFF) epStash(rt, S);
  rt.say('組頭', last && opt.say || '待て、まだ終わらぬ。敵の新手が取って返して来るぞ。槍を揃えよ', 5);
  rt.obj('k780j', jikanText(rt), 'main');
  S.gap = rt.t + 6;
  rt.def.k780Start?.(rt);
  (S.log || (S.log = [])).push(`${rt.t | 0}:始`);
  return true;
}

// テスターA の A3（12/25）：締めの語り・勝鬨が済んだ後に finish が来て逆寄せが始まり、「戦の終わる」の後に「侍大将を討て」が 2〜3分続いた
//   （桶狭間・箕作・姉川）。戦の締めの頭でこれを呼び、逆寄せを先に出して、退けた後に then()（元の締め）を流す。数・長さの物差しは同じ。
//   12/27 K1469：皆の既定へ（12/25 に関所を通って main に在るのに ?try=1 の陰で本番に効いていなかった）。?k1444a3=0 で前。頁の無い所（node の試し）は前と同じ道
export function jikanBefore(rt, then) {
  if (typeof globalThis.__k71off !== 'function' || (typeof location !== 'undefined' && /[?&]k1444a3=0(&|$)/.test(location.search || ''))) return false;
  const main = rt.tracker?.main;
  if (rt.tracker) rt.tracker.main = true;
  const S0 = rt._k780j, running = S0 && !S0.done && (S0.wave || S0.gap != null);
  if (!jikanHold(rt, {}, 6)) { if (rt.tracker) rt.tracker.main = main; return false; }
  const S = st(rt); S.then = then;
  if (running) rt.tracker.main = main;
  return true;
}

// 締めの見出しと刻を預かる（逆寄せの前）
const KEP_OFF = /[?&]k1227kep=0\b/.test(globalThis.location?.search || '');
function epStash(rt, S) {
  const B = rt._lastBanner, H = rt.hud;
  // 戦の筋書きが締めに入っていた（ending を立てた・締めの見出しを出した）時だけ。ただの勝ち（大将を討った等）は前の通り
  if (!S.ending && !(H && H.bannerEndingRt === rt)) return;
  const E = S.ep = { banner: null, timers: [] };
  if (B && rt.t - (B.at ?? -99) <= 8) {
    E.banner = { t: B.t, s: B.s };
    rt._lastBanner = null;
    if (H) {
      // 待ちの列から外す。もう出ていれば引っ込める
      if (Array.isArray(H.bannerQ)) for (let i = H.bannerQ.length - 1; i >= 0; i--) if (String(H.bannerQ[i].text || '').includes(String(B.t).slice(0, 4))) H.bannerQ.splice(i, 1);
      if (rt.t - B.at <= 6) { try { document.getElementById('banner')?.classList.remove('show'); } catch {} H.bannerT = 0; }
    }
  }
  // 締めの見出しが付けた 'ending'（ピン・目標の札を隠す）を外す。締めで戻す
  if (H && H.bannerEndingRt === rt) { H.bannerEndingRt = null; H.root?.classList?.remove('ending'); }
  // 締めの台詞・勝鬨・余韻の刻（戦の筋書きが締めで置いた rt.after）は、逆寄せの間止める（update と同じく）
  //   12/27 クラウド 持ち主：kinome（越前 2117・2122：続きの段の最後の〔済〕を三〜六秒で外す刻まで預けられ、521→792秒 右上に残った）：
  //   右上の済の行を外すだけの刻（keepEp）は預けずに流す（?k1227kep=0 で前）
  if (Array.isArray(rt.timers) && rt.timers.length) { E.timers = KEP_OFF ? rt.timers.splice(0) : rt.timers.filter((tm) => !tm.keepEp); if (!KEP_OFF) rt.timers = rt.timers.filter((tm) => tm.keepEp); }
  (S.log || (S.log = [])).push(`${rt.t | 0}:預${E.banner ? '見' : ''}${E.timers.length}`);
}
// 預けた見出しと刻を戻す（逆寄せの後・締める前）
function epRestore(rt, S) {
  const E = S.ep; if (!E) return;
  S.ep = null;
  if (E.timers.length && Array.isArray(rt.timers)) rt.timers.push(...E.timers);
  if (E.banner) { rt._lastBanner = null; rt.banner(E.banner.t, E.banner.s); }
}

function faction(rt, S) {
  let best = null, n = 0;
  for (const [f, c] of Object.entries(S.fac)) if (c > n) { n = c; best = f; }
  return best || rt.def?.sides?.b?.faction || undefined;
}

function sendWave(rt, S) {
  const P = rt.player.u.pos;
  let live = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
  // 12/12 17時 クラウド 樫井の持ち主：戦が自分の数え方を持つ時（rt.def.k780Live・本人の近くだけ数える等）はそれで空きを決める。持たない戦は前の通り
  if (rt.def.k780Live) live = rt.def.k780Live(rt, live);
  // 兵の上限（250）で新手が六人ほどしか立たない時（設楽原 K743）は、本人から 70m より遠く、画面の外で退いている敵（崩れた隊・逃げる兵）を
  //   先に退かせて（despawn＝無傷で遠景へ。討ち取りに数えない）枠を空ける。名のある将・作り物・筋書きが守る兵は外さない
  const want = S.size - (JIKAN.CAP - live - 2);
  if (want > 0 && rt.army.despawn) {
    let freed = 0; const tm = rt.player.u.team;
    for (const u of [...rt.army.units]) {
      if (freed >= want) break;
      if (!u.alive || u.gone || u.team === tm || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard) continue;
      if (!(u.fleeing || u.group?.routed) || !u.offscreen && (u.camD ?? 0) < 60) continue;
      if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 70) continue;
      rt.army.despawn(u); freed++;
    }
    live -= freed;
    if (freed) (S.log || (S.log = [])).push(`${rt.t | 0}:空${freed}`);
  }
  const n = Math.max(6, Math.min(S.size, JIKAN.CAP - live - 2));
  // 12/26 クラウド t04（K1497 太田）：戦が def.k780SamRate を持つ時だけ波の侍の割を変える（持たない戦は二割のまま）
  const sam = Math.max(1, Math.round(n * (rt.def.k780SamRate || 0.2))), bow = n >= 18 ? 2 : 0;
  const fac = faction(rt, S);
  const place = rt.def.k780WavePlace?.(rt, P);
  // K830 12/09：出所の無い戦で 120m 先に置けない時、本人の上に湧かせず 40〜95m の見えない所から歩かせる（spawn_sight.js k830WaveSpot）
  const near = place ? null : k830WaveSpot(rt, K511);
  // 12/26 11 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0844 籠城 377秒：戦が選んだ映らない出所 (-6,-74)＝本人から五十三m に侍大将だけ立ち、
  //   一コマ二人ずつ後から立つ二十一人は共通の「見える所に湧かせない」（battle.js guardSpawn）が北へ五十m 余りずらして本人から百六m に出し、六十秒余り討0）：
  //   戦が def.k780PlaceNoGuard を持ち、映らない出所を自分で選んだ時（k780PlacePop）だけ、その組をずらさない（noGuard）。持たない戦は前のまま・?k1226ng=0 で前
  const noG = !!(place && rt.def.k780PlaceNoGuard && rt.def.k780PlacePop && !/[?&]k1226ng=0(&|$)/.test(globalThis.location?.search || ''));
  const g = enemyGroup(rt, { name: S.last?.name || '取って返す新手', faction: fac, order: 'attack', anchor: place || near || { x: P.x, z: P.z }, ...(place || near ? { fixed: true } : {}), ...(noG ? { noGuard: true } : {}), aggro: 30, seekRange: 80, width: 12, morale: 80, ...(K780Q && rt.army.queueSpawn ? { queue: 'rest', onFull: (q) => { q._k780full = true; } } : {}) },
    [...(K1251 ? [{ type: 'samurai', n: 1, o: { name: `${foeName(rt)}の侍大将` } }] : []), ...(sam - (K1251 ? 1 : 0) > 0 ? [{ type: 'samurai', n: sam - (K1251 ? 1 : 0) }] : []), { type: 'ashigaru', n: n - sam - bow }, ...(bow ? [{ type: 'bow', n: bow }] : [])]);
  if (K780Q && rt.army.queueSpawn && !g._k780full) g._k780q = true;
  // 12/23 クラウド suwahara の持ち主：戦が def.k780CapKeep（人数）を持つ時だけ、波をその人数までは本物の兵の上限（K1270・既定 150）で削らない（units.js spawnSteps の capKeep）。持たない戦は前のまま
  if (rt.def.k780CapKeep > 0) g.capKeep = Math.min(n, rt.def.k780CapKeep);
  // K1489（稲生 12/25：二波目から侍大将一人だけが立ち、四秒ごとに波が済んだ事になった）：兵の上限でも一波は十二人まで立てる
  else if (K1489J) g.capKeep = Math.min(n, 12);
  if (place) g.fixed = false;   // 出所だけ固定し、寄せる兵は動けるようにする。
  // 12/19 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0751-2：新手の一波・二波が百十m 先で百秒止まり、締めの段に「四十五秒なにも起きない」）：
  //   戦が見えない出所を自分で選んだ時（def.k780PlacePop）は、共通の隠し（spawn_hide.js の端の陣から歩かせる）に掛けず、選んだ所に組む
  if (place && rt.def.k780PlacePop && !/[?&]k1219wp=0(&|$)/.test(globalThis.location?.search || '')) g.popOk = true;
  // 12/26 03:20 UTC クラウド kaito2 山中城の持ち主（act bot 描かず POSLOG：戦が選んだ出所は本人の十四〜三十四m・画面の外だが、共通の目の前の見張り（battle.js guardSpawn）が
  //   カメラの三十七m 内を「見える」と数え、百〜百五十m 先へずらしていた＝波が端の陣から歩いて来た）：戦が def.k780PlaceNoGuard を持つ時だけ、選んだ出所をずらさない。持たない戦は前のまま
  if (place && rt.def.k780PlacePop && rt.def.k780PlaceNoGuard) g.noGuard = true;
  if (near) { g.fixed = false; k712March(rt, g, { x: P.x, z: P.z }); (S.log || (S.log = [])).push(`${rt.t | 0}:出${Math.round(Math.hypot(near.x - P.x, near.z - P.z))}m`); }
  g.k781solo = true;   // 本人一人に寄せない（focus を付けず、近い味方とも斬り合う。寄せる先は本人の辺り＝anchor）
  S.wave = { g, n: g.count || n, k0: rt.stats?.kills || 0, t0: rt.t, near: 0, act: 0 };
  S.gap = null;
  (S.log || (S.log = [])).push(`${rt.t | 0}:送${S.i}:${g.count || 0}`);
}

// 12/19 クラウド 杭瀬川の持ち主（act bot 0912：逆寄せの終わりに降参した兵＝片膝・討てない印 noTarget の一人を印が指し続け、本人が二十秒その横で立ち宇喜多の備に寄せられた）：
//   降参した兵（surrender）は逃げた兵と同じく数えない・印も指さない（十〜三十秒で消える者）。全戦共通。?k1219sr=0 で前
const SR_OFF = typeof location !== 'undefined' && /[?&]k1219sr=0\b/.test(location.search);
const outU = (u) => !u.alive || u.fleeing || (!SR_OFF && !!u.surrender);
function spent(g) { return !g || g.routed || (g.count || 0) <= 2 || g.units.every(outU); }

// K1497（kaito 12/25「簡単すぎると離脱される」・12/26 越前）：波の侍大将が本人の二m に来て数太刀で倒れ、波が細かく刻まれた。
//   def.k780LeadSec（秒）を持つ戦だけ：本人が最初に当てた刻から、大将の命は秒に沿ってしか減らない（k780LeadSec 秒より早くは倒れない）。
//   本人が当てる前は味方の刃では六割より減らない。大将との斬り合いの間は、本人の討ちの数・着いた時切れで次の波へ移らない（波をひとまとまりにする）。
//   人数・出所・寄せ方・描く物は同じ。傷の上限は army_combat の heroFinishCap が u._k780cap を呼ぶ。
function leadHoldStart(L, sec, army) {
  const D = L._k780D = { t0: null, hits: 0 };
  L._k780cap = (amount, src) => {
    if (D.t0 == null) {
      if (!src?.isPlayer) return Math.min(amount, Math.max(0, L.hp - L.maxHp * 0.6));
      D.t0 = army.time;
    }
    if (src?.isPlayer) D.hits++;
    return Math.min(amount, Math.max(0, L.hp - L.maxHp * leadFloor(D, sec, army.time)));
  };
}
const leadFloor = (D, sec, now) => D.t0 == null ? 0 : Math.max(0, 1 - (now - D.t0 + 3) / (sec + 3));
// 斬り合いの刻：tick ごとに命の下限（失血・投げ落としの道）を合わせる。返り値 1＝大将を待つ（本人がまだ当てていない）・2＝斬り合いの間・0＝前の決まり
function leadHoldTick(rt, W, sec) {
  const L = W.lead, D = L?._k780D;
  if (!D || !L.alive || L.gone || L.fleeing) return 0;
  const now = rt.army.time, f = leadFloor(D, sec, now);
  L.hpFloor = f;
  if (f > 0 && L.hp < L.maxHp * f) { L.hp = L.maxHp * f; if (L.wounds) L.wounds.bleed = 0; }
  if (D.t0 != null) return now - D.t0 < sec + 20 ? 2 : 0;
  return W.arr == null || rt.t - W.arr < 30 ? 1 : 0;
}

function waveTick(rt, S, dt) {
  const W = S.wave;
  if (!W) return;
  if (W.g._k780q && !W.g._k780full) { W.t0 = rt.t; return; }   // 新手が揃うまで（一コマ二人ずつ・一秒足らず）は数えない
  if (W.g._k780q) { W.g._k780q = false; W.n = W.g.count || W.n; }
  if (K1251 && W.lead === undefined) {
    W.lead = W.g.units.find((u) => u.name && /侍大将$/.test(u.name)) || null;
    // 12/25 07:40 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 0718 足軽 POSLOG_X：逆寄せ八波のうち侍大将が立ったのは一波目だけ＝本人の討2・★「退屈」）：
    //   一波目の侍大将が討たれると、共通の「討たれた将の名で出る兵は将として扱わない」（units.js K1214 slain）が二波目からの同じ名の侍大将の名を消し、
    //   任務「〜の侍大将を討て」の的もピンも無いまま、波は時切れでしか終わらなかった。波の侍大将は毎波の新しい一人なので名を戻す（全戦共通）。?k1225ld=0 で前
    if (!W.lead && !/[?&]k1225ld=0\b/.test(globalThis.location?.search || '')) {
      const e = W.g.units.find((u) => u.alive && !u.name && u.slainEcho && /侍大将$/.test(u.slainEcho));
      if (e) { e.name = e.slainEcho; e.dupOf = null; e.slainEcho = null; W.lead = e; }
    }
    if (W.lead && !W.lead._k1251) { W.lead._k1251 = true; W.lead.maxHp = (W.lead.maxHp || 100) * 2; W.lead.hp = W.lead.maxHp; }
    if (W.lead && rt.def.k780LeadSec > 0) { leadHoldStart(W.lead, rt.def.k780LeadSec, rt.army); W.g.noRout = true; }
  }
  if (K1251 && W.lead && !W.lead.alive && !W.leadDown) {
    W.leadDown = true; S.leadFell = true;
    const D = W.lead._k780D;
    if (D) (S.log || (S.log = [])).push(`${rt.t | 0}:将闘${D.t0 == null ? '-' : Math.round(rt.army.time - D.t0)}秒${D.hits}打`);
    rt.say('組頭', `${foeName(rt)}の侍大将を討ち取ったぞ。新手が崩れる`, 4);
    if (!W.g.routed) { W.g.order = 'flee'; }
  }
  rt.def.k780WaveTick?.(rt, W, dt);
  // 退却の号令だけが付いた組も崩れとして扱い、兵の攻撃を解いて逃がす。
  if (W.g.order === 'flee' && !W.g.routed) {
    fleeAway(rt, W.g);
    W.g.routed = true; W.g.focus = null; W.g.noRout = false;
    rt.army.routStep?.(W.g, 0);
  }
  const P = rt.player.u.pos, c = W.g.count && W.g.center ? W.g.center() : null;
  if (c && Math.hypot(c.x - P.x, c.z - P.z) < 40) W.near += dt;
  if (W.arr == null && c && Math.hypot(c.x - P.x, c.z - P.z) < 50) W.arr = rt.t;   // 寄せが本人の 50m 内に着いた時刻（新手は 120m 先から歩いて来る）
  if (K511) for (const u of W.g.units) {   // 着くまでは五十m より遠い兵だけ駆ける（511）
    if (!u.alive || u.fleeing) continue;
    const dd = Math.hypot(u.pos.x - P.x, u.pos.z - P.z), run = (W.arr == null && dd > 50) || (rt.def.k780RunFar > 0 && dd > rt.def.k780RunFar) ? 6 : 0;   // 12/23 クラウド 上田：戦が def.k780RunFar（m）を持つ時は、着いた後もその距離より遠い兵は駆ける（持たない戦は前のまま）
    if ((u._catchRun || 0) !== run) u._catchRun = run;
  }
  // 本人が五秒より長く止まっている間は、波は手前の味方に吸われず本人へ寄せる（act bot 二本目：五人の波が本人の四十五m 先で味方に討たれ続け、本人は二百六十秒止まった）
  // 12/19 19:40 UTC クラウド 天王寺砦の持ち主：戦が「着いた波は本人へ寄せる」と決めた時（def.k780FocusMe が真）も本人へ寄せる（戦が決めない時は前の通り）
  // 12/27 12時 UTC クラウド 有岡の持ち主（sen bot 1020 の566秒★『崩れた部隊が、また戦っている』名無しの組＝逆寄せの波の崩れ）：上で波が崩れて focus を外した同じコマに、
  //   ここが本人の寄せ（idleIn・def.k780FocusMe）で focus を本人へ付け直し、波はそのまま了＝崩れた組が本人狙いを持ち続けた。崩れた波は本人へ付け直さない（全戦共通・?k1227rf=0 で前）
  if (K511 && W.g.routed && !K1227RF_OFF) { if (W.g.focus) W.g.focus = null; }
  else if (K511) { const pu = rt.player.u, want = ((rt.player.idleIn || 0) > 5 || !!rt.def.k780FocusMe?.(rt, W)) && pu.alive ? pu : null; if (W.g.focus !== want && (want || W.g.focus === pu)) W.g.focus = want; }
  // 本人が手を動かしている（止まって 3 秒内）間を数える。波が塀や堀で寄れない・散って来ない時も、動く本人を待たせ続けない
  if ((rt.player.idleIn || 0) < 3) { W.act += dt; S.act = (S.act || 0) + dt; }
  const mine = (rt.stats?.kills || 0) - W.k0;
  if ((W.lt = (W.lt || 0) - dt) <= 0) { W.lt = 15; (S.log || (S.log = [])).push(`${rt.t | 0}:${c ? Math.round(Math.hypot(c.x - P.x, c.z - P.z)) : '-'}m/${W.g.count || 0}/討${mine}/動${W.act | 0}/止${(rt.player.idleIn || 0) | 0}`); }
  // 波の兵が本人の手でなく消えた（開城・降参など、戦の締めが敵を退かせる場）時は、逆寄せをやめて戦の締めに任せる（太田城で新手が出る度に消え、十七分まで待った）
  if (!W.leadDown && !(W.g.count > 0) && mine === 0 && W.near < 1 && rt.t - W.t0 > 2) { (S.log || (S.log = [])).push(`${rt.t | 0}:消`); S.wave = null; finishHold(rt, S, true); return; }
  // 波は崩れたら（味方が討っても）次へ・着いて四十五秒か出て百十秒で次へ。本人が手を動かしたかは締めで見る（finishHold）
  const hold = rt.def.k780LeadSec > 0 ? leadHoldTick(rt, W, rt.def.k780LeadSec) : 0;
  const did = !!W.leadDown || (!hold && (mine >= Math.max(3, Math.ceil(W.n * (rt.def.k780DoneRate || 0.25))) || spent(W.g) || rt.t - (W.arr ?? 1e9) > JIKAN.WAVE_MAX - 30)) || (hold !== 2 && rt.t - W.t0 > JIKAN.WAVE_MAX + 35);
  // 十五分（HARD）を過ぎたら締める（battle_pacing の十八分の打ち切りより前に必ず終える）
  if (!did && rt.t >= JIKAN.HARD && !(S.last && rt.t < S.last.t0 + 130)) { S.wave = null; finishHold(rt, S); return; }
  if (!did) return;
  // 12/26 クラウド 紀州：波の替わりの訳を記録に残す（記録だけ・挙動は同じ）＝将 討たれ／本 本人の討／崩 崩れ／着 着いて時切れ／時 出て時切れ
  (S.log || (S.log = [])).push(`${rt.t | 0}:了${W.leadDown ? '将' : mine >= Math.max(3, Math.ceil(W.n * (rt.def.k780DoneRate || 0.25))) ? '本' : spent(W.g) ? '崩' : rt.t - (W.arr ?? 1e9) > JIKAN.WAVE_MAX - 30 ? '着' : '時'}`);
  if (!W.leadDown && W.lead?._k780D) W.g.noRout = false;
  S.wave = null; S.i++;
  // 波は十三分（END）に届くまで重ねる（一波の速さは本人の腕で違うので、数で決めず時刻で決める）。多くて八波
  // 12/12 16:50 UTC クラウド sune 持ち主：本人が波を早く崩す戦（長篠の sune・強さを本人に合わせた波）は八波で九〜十分に終わり十二分に届かなかった→戦ごとに上限を延ばせる口（def.k780MaxWaves・既定 8）
  if (S.last || rt.t >= JIKAN.END || (S.i >= (rt.def.k780MaxWaves || 8) && (!K804 || rt.t >= JIKAN.MIN || S.i >= 20))) { finishHold(rt, S); return; }
  S.waves = Math.max(S.waves, S.i + 1);
  rt.say('組頭', '次の新手が来るぞ。息を整えよ', 4);
  // K830 12/08（鴫野 act bot 740秒「行き先の印に着いても6秒なにも起きない」）：波の間はピンが前の段の古い行き先へ戻るので、間は四秒に詰める
  S.gap = rt.t + (rt.def.k780Gap || 4);   // 戦ごとに波の間を延ばせる口（def.k780Gap・既定 4 秒）
}

function finishHold(rt, S, quiet) {
  S.done = true; S.gap = null;
  // 12/12 クラウド 信貴山の持ち主（act bot 携帯 描かず 1614-2 の650秒〔失〕）：命が二割で「退け」の締めになった時、ここで下限を外すと、
  //   締めまでの二秒の間に囲む新手の二太刀（22→3→0）で倒れ、勝ちが「倒れた」負けに変わっていた。下限は締めの後（続ける戦は続ける時）に外す。?k1212ff=0 で前
  if (rt.player?.u && !K1212FF) rt.player.u.hpFloor = S.floor0 || 0;
  // 逆寄せの出来は手柄に足す（討った数三人ごとに一つ・多くて三つ）。主の任務の勝ちはそのまま（逆寄せで負けにしない）
  const got = (rt.stats?.kills || 0) - (S.k0 || 0), pts = Math.min(3, Math.floor(got / 3));
  if (pts > 0) rt.award((t) => { t.c.point = (t.c.point || 0) + pts; }, '取って返した新手を退けた');
  (S.log || (S.log = [])).push(`${rt.t | 0}:締 討${got}`);
  S.frozen = false; if (S.invuln) rt.player.u.invuln = true;
  // 12/26 ⑧の四十三：印（def.k780NeedLead＝その戦の定義）の戦は、侍大将が一度も討たれていないか、逆寄せの間に本人が一人も討たず当てもしない時は、
  //   「侍大将を討て」に済の印を付けず札を下げる（✕ にもしない。勝ち負け・手柄は同じ）。味方が討った将でも本人が戦っていれば済。?matsu=0 で前
  if (K1251 && !MATSU_OFF && rt.def.k780NeedLead === rt.def && !(S.leadFell && (got > 0 || (rt.playerHitN || 0) > (S.h0 || 0)))) rt.objRemove('k780j');
  else rt.objDone('k780j');
  rt.flags.ending = S.ending || rt.flags.ending;
  rt.tracker.main = true;
  if (!quiet) rt.say('組頭', '新手も崩れた。これで役目は果たしたぞ', 4);
  epRestore(rt, S);
  const info = S.info || {}, delay = S.delay ?? 6;
  const unfloor = () => { if (K1212FF && rt.player?.u) rt.player.u.hpFloor = S.floor0 || 0; };
  if (rt.def.k780Resume && rt.def.k780Resume(rt)) { unfloor(); return; }
  if (S.then) { const then = S.then; S.then = null; rt.after(2, () => { if (!rt.over) then(); if (!rt.over) unfloor(); }); return; }
  rt.after(2, () => { if (!rt.over) rt.finish(info, delay); if (!rt.over) unfloor(); });
}

// 波の間（gap）を回す。戦の update の後（battle.js）
export function jikanAfter(rt) {
  const S = rt._k780j;
  if (!S || S.done || S.wave || S.gap == null || rt.over) return;
  if (rt.t >= S.gap) { try { sendWave(rt, S); } catch (e) { (S.log || (S.log = [])).push(`${rt.t | 0}:誤 ${String(e?.message || e).slice(0, 80)}`); S.gap = rt.t + 5; } }
}
export const jikanStat = (rt) => { const S = rt?._k780j; return S ? { peak: S.peak, stages: stagesOf(rt), scaled: S.scaled || 0, f: S.f || 1, waves: S.waves || 0, waveI: S.i || 0, done: !!S.done } : null; };
// 逆寄せの間の行き先のピン（mission_pin_target.js の target が先に見る）：今の波の中で本人に一番近い兵。波の間（gap）と逆寄せの外は null
const PIN = { x: 0, z: 0, r: 8, unit: null, follow: false, fire: false, gate: false, defend: false, footRing: false, treatment: false, waiting: false, arrived: false, area: false, y: undefined, doorFrame: null, turn: false, passage: false, route: false };
(globalThis.__f18leakHooks ||= []).push(() => { if (F84DOM) { PIN.unit = null; PIN.doorFrame = null; } });   // 12/27 F84 ?f84dom=1：戦を出る時に外す（PIN.unit→group._atFoT が終わりの札まで遊んだ戦を題でも次の戦でも掴んでいた。逆寄せの外の戦では jikanPin が null を返すだけで、PIN.unit を書き替えなかった）
export function jikanPin(rt) {
  const W = rt?._k780j?.wave;
  if (!W || rt._k780j.done || !W.g?.units) return null;
  const P = rt.player?.u?.pos; if (!P) return null;
  let best = null, bd = 1e9;
  if (K1251 && W.lead && W.lead.alive && !W.lead.gone && !outU(W.lead)) { PIN.unit = W.lead; PIN.x = W.lead.pos.x; PIN.z = W.lead.pos.z; return PIN; }
  for (const u of W.g.units) { if (u.gone || outU(u)) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; best = u; } }
  if (!best) return null;
  PIN.unit = best; PIN.x = best.pos.x; PIN.z = best.pos.z;
  return PIN;
}
// kaito 12/11（kaito_play_1211.md 19・okashii_1000_tokugawa の T154・T219・T251 根5）：逆寄せの間か（右上の札が前の任務のまま残らないよう hud_goals.js が読む）
export const jikanOn = (rt) => { const S = rt?._k780j; return !!S && !S.done && !rt.over && (!!S.wave || S.gap != null); };
export const jikanFrozen = (rt) => !!rt?._k780j && (!!rt._k780j.frozen && !rt._k780j.done || !!rt._k780j.frozenEnd);
