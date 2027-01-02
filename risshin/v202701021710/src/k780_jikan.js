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
import { k830WaveSpot, k712FarSpot } from './spawn_sight.js';
import { reduceMotion } from './settings.js';
import { timeLimitOf } from './time_limit.js';
import { stageNow } from './stages.js';
import { cpStep } from './battle_checkpoint.js';
import { stagesLeft } from './goals5.js';
import { F84EXIT } from './f84_leak.js';
import { YAMABA, yamabaStart, yamabaTick } from './k1804_yamaba.js';
import { nkPick, nkStart, nkTick, nkEnd, nkFoe } from './nukegake.js';
import { hfField, hfSpot, hfStart, hfTick } from './hitsuke.js';
import { yyPick, yyStart, yyTick, yyEnd, yyPin, yyBack } from './yokoyari.js';
import { trPick, trStart, trTick, trEnd, trPin } from './tsurekaeri.js';   // 客10
import { allOutMovable, allOutCharge } from './all_out.js';
// K835 の19番（任務と中身の不一致・12/27）：戦が rt.obj・rt.objDone を包んで自分の任務の字しか通さない時（番外真田ほか側を入れ替えた戦）、
//   逆寄せの「侍大将を討て」が弾かれ、右上が済んだ前の任務のまま新手だけが寄せた（番外真田で約440秒）。弾かれた時は素の口で出す（?k835t=0 で前）
const K835J = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
const k780Card = (rt) => rt.objectives?.find((o) => o.id === (rt._monoAlias?.get('k780j') || 'k780j'));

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
// 文句の束8 の残り（12/27 kaito2・締めの語り／開城／落城の後に逆寄せが始まる 15 件＋忍城・八王子城）：逆寄せは finish（締めを頼んだ時）で始まるが、
//   戦の筋書きはその前に ending の旗を立てて締めを語り終えている。皆が通る一か所＝毎コマのここ（jikanTick）で、ending の旗が立った最初のコマに
//   「勝ちがもう決まっている（tracker.main が真）」時だけ、逆寄せを先に始める（締めの刻と見出しは今ある epStash が預かり、退けた後に戻して筋書きが自分で締める）。
//   勝ち負けの決まっていない締め（main が空）・負けの締めは前のまま（負けの締めの前に新手を出さないため）。波・人数・時刻の物差しは同じ。?try=1 か ?mk1227h2=1 の陰・?mk1227h2=0 で前
const MK8B = (() => { const q = globalThis.location?.search || ''; if (/[?&]mk1227h2=0(&|$)/.test(q)) return false; return /[?&]mk1227h2=1(&|$)/.test(q) || globalThis.__k71off?.('mk1227h2') === false; })();
// 二つ目の根（忍城・八王子城で読んだ）：開城・落城は「戦の段」として語り終えてから win() が同じコマで finish を呼ぶ＝旗の立つコマでは先回り出来ない。
//   → 締めの語り（開城・落城・自害・明け渡し・和睦・勝鬨）が台詞か見出しに出てから 120 秒の内で、九分（540 秒）を過ぎた勝ちには逆寄せを出さない（そのまま締める）。
//   九分より前の勝ちは前のまま逆寄せを出す（kaito 12/06「少しの戦いで終わるのはよくない」を守る。短い分は束6＝段の長さで）。
const SHIME8 = /開城|落城|城が落ち|城は落ち|落ちたぞ|自害|腹を切|明け渡|和睦|降伏|勝鬨|勝ち鬨|えい、えい/;
const SHIME8_SEC = 120, SHIME8_MIN = 540;
function shimeHook(rt, S) {
  S.sh8 = true;
  const see = (x) => { try { if (SHIME8.test(String(x || ''))) { S.shimeT = rt.t; S.shimeX = String(x).slice(0, 24); } } catch {} };
  const os = rt.say, ob = rt.banner;
  if (typeof os === 'function') rt.say = function (sp, text, ...a) { see(text); return os.call(this, sp, text, ...a); };
  if (typeof ob === 'function') rt.banner = function (t, s2, ...a) { see(t); see(s2); return ob.call(this, t, s2, ...a); };
}
// 12/31 kyou6（K658・K804）：十二分までは逆寄せの『退』で締めないのは、測った六戦だけ（全戦の既定にはしない）。戦が false と書けば前の形。?k780st=0 で前
const STAY_IDS = new Set(typeof location !== 'undefined' && /[?&]k780st=0(&|$)/.test(location.search) ? [] : ['k03_gifu', 'c15_yao', 'tano', 'tennoji', 't04a_sengokubori', 'takato']);
// K1756-62（12/30 b9・?k1756ni=0 で前）：逆寄せの一波目で命が二割になると「退」で丸ごと締まり、12 分に届かない戦があった。12 分より前は三波まで「退」を出さない（波は本人の討ちで進む・命の下限は今の 0.2）。
const K1756NI = !/[?&]k1756ni=0(&|$)/.test(globalThis.location?.search || '');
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
  const n = String(s?.name || '敵').replace(/^\s+|\s+$/g, '');
  return MK8N ? mk8Clean(n) : n;
}
// 束8（文句表 01/02 kaito2・12/28 の枝 gqin2r の名の分だけを今の main へ）：軍の名に人数や括弧の添え書きが付く戦（全戦の軍の名 406 のうち 31＝
//   「三好勢 約八千・本願寺の門徒の侍大将を討て」「北条軍（松田康長）の侍大将」「上杉景勝の軍 五千の侍大将」）で、名札・右上の一行・声にそのまま出ていた。
//   皆が通る一か所＝ここ（名札・一行・声は皆 foeName を通る）。括弧の中と人数の語だけ外す（字だけ・波・数・勝ち負けは同じ・戦のファイルは触らない）。
//   戦が短い名（def.k780Foe）を持つ時は前のまま。?try=1 か ?mk0102f=1 の陰（?mk0102f=0 で前）。一度だけ作る正規表現＝毎コマ new なし
const MK8N = /[?&](try|mk0102f)=1\b/.test(globalThis.location?.search || '') && !/[?&]mk0102f=0\b/.test(globalThis.location?.search || '');
const MK8N_RE = /[ 　]+(?:およそ|約)?[0-9０-９一二三四五六七八九十百千万]+(?:人|騎|余り|余|ほど)*(?=$|[・、 　])/g;
export function mk8Clean(n) { return String(n).replace(/[（(][^）)]*[）)]/g, '').replace(MK8N_RE, '').replace(/^[\s　]+|[\s　]+$/g, '') || n; }
// K1325 試し遊び #1（12/25 if03：侍大将を討った後も 4〜5 分「侍大将を討て」のまま）：討った名の将は次の波では名の無い侍になる（units.js の _slain）ので、
//   生きた侍大将が居ない間は一行を「新手を退けよ」に替える（字だけ・波と勝ち負けは同じ）。?fudaif03=0 で前
const FUDA = !(typeof location !== 'undefined' && /[?&]fudaif03=0\b/.test(location.search));
// 甲2（12/30 初めて遊ぶ人：稲生で右上が「信勝方の侍大将を討て」のまま九分・何人目か分からない・同じ名の侍大将が四人）：
//   一行に「済んだ数 / 全部の数」（分母は波を始めた時の数で固定・増やさない kaito 11/9）。分母を越えた足し波は数を出さない。
//   前の波で生き残った侍大将は名を外す（名と頭上の印は今の相手一人だけ）。?k1886w=0 で前
const K1886W = !/[?&]k1886w=0\b/.test(globalThis.location?.search || '');
// 右上の一行に出す数 [済んだ波, 全部の波]（hud_goals.js が読む）
export function jikanCount(rt) {
  const S = rt?._k780j, w = S?.wave;
  if (w && (w.nk && !w.nk.done || w.hf && !w.hf.done || w.yy && !w.yy.done || w.tr && !w.tr.done)) return null;   // 波の番号（2/6）は「討て」の数。別の任務の間は出さない（火を放つ数に見えた）
  return K1886W && K1251 && S && !S.done && S.total > 1 && S.i < S.total ? [S.i, S.total] : null;
}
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
  if (S.wave?.kt) return KT_TXT;
  if (S.wave?.tr && !S.wave.tr.done) return TR_TXT;
  if (S.wave?.nk && !S.wave.nk.done) return NK_TXT;
  if (S.wave?.hf && !S.wave.hf.done) return HF_TXT;
  if (S.wave?.yy && !S.wave.yy.done) return YY_TXT;
  return leadGone(rt, S, T) ? T.rest : T.kill;
}
// 同じ逆寄せの中で「討て」が「退けよ」に替わっただけか（hud_goals.js：右上の行の番号を進めない）
export const jikanSwap = (rt, text, seen) => { const T = rt?._k780j?.fuda; return !!T && (text === T.rest || text === KT_TXT || text === TR_TXT || text === NK_TXT || text === HF_TXT || text === YY_TXT) && seen.has(T.kill); };

// 競4（1/02 立身の係・docs/specs/ninmu_kata_0102.md・docs/specs/k0102_kt.md）：65 戦の任務を型で照らすと、戦える 64 戦のうち 48 戦に「救う」任務が一つも無く、
//   どの戦も最後の逆寄せは「侍大将を討て」の繰り返しだった。皆が通る一か所＝逆寄せの二波目を、その 48 戦（兵の居ない船戦を除く 47）だけ「囲まれた味方の組を救え」に替える：
//   波は本人でなく近くの味方の組へ寄せ、行き先の印もその組を指す。済みの決めは波の決め（崩れ・時）のまま、本人の討だけ四分の一→四割。侍大将は立てない。
//   兵の数・波の数・出所・命の下限は同じ（足さない・消さない）。近くに味方の組が無い・組が尽きた時は前の波に戻る。?k0102kt=1 の時だけ（既定は切）
const K0102KT = typeof location !== 'undefined' && /[?&]k0102kt=1(&|$)/.test(location.search);
// 客10（1/02 立身の係・docs/specs/k0102_tsure.md）：斬る以外の事を全戦へ。同じ 47 戦の三波目を「深手の味方を陣まで連れ帰れ」に（?k0102tr=1 の時だけ・tsurekaeri.js）
const TR_TXT = '深手の味方を陣まで連れ帰れ';
const K0102TR = typeof location !== 'undefined' && /[?&]k0102tr=1(&|$)/.test(location.search);
// 客12（1/02 立身の係・docs/specs/k0102_nukegake.md）：真田型の危機。同じ 47 戦の一波目が本人の前に着くと、三〜五人が脇を抜けて後ろの味方の将へ走る（天王寺・岡山は既定・ほかは ?k0102nk=1 の時だけ・?k0102nk=0 で前・nukegake.js）
const NK_TXT = '味方の大将へ走る敵を斬り止めよ';
const nkNear = (rt, g, far = 70) => { const c = g.center(), P = rt.player.u.pos; return !!c && Math.hypot(c.x - P.x, c.z - P.z) < far; };
const K0102NK = typeof location !== 'undefined' && /[?&]k0102nk=1(&|$)/.test(location.search), K0102NK_OFF = typeof location !== 'undefined' && /[?&]k0102nk=0(&|$)/.test(location.search);
const nkOn = (id) => !K0102NK_OFF && (id === 'k15_tennoji_okayama' || K0102NK && KT_IDS.has(id));   // 真田の出る天王寺・岡山は既定（kaito の声の元の場面）
// 客10 の二つ目（1/02 立身の係・docs/specs/k0102_hitsuke.md）：同じ任務が全戦に並ばないよう、野の戦の三波目は「敵の荷駄に火を放て」、ほかは「連れ帰れ」（?k0102hf=1 の時だけ・hitsuke.js）
const HF_TXT = '敵の荷駄に火を放て';
// 客10 の三つ目（1/02 立身の係・docs/specs/k0102_yokoyari.md）：野の戦の四波目は、近くの味方の組を新手の脇へ連れて行く（?k0102yy=1 の時だけ）
const YY_TXT = '味方を連れて敵の横を突け';
const K0102YY = typeof location !== 'undefined' && /[?&]k0102yy=1(&|$)/.test(location.search), yyOn = (rt) => K0102YY && hfField(rt.world?.def?.battleId || rt.def.id);
const K0102HF = typeof location !== 'undefined' && /[?&]k0102hf=1(&|$)/.test(location.search), hfOn = (rt) => K0102HF && hfField(rt.world?.def?.battleId || rt.def.id);
const KT_IDS = new Set('inou okehazama moribe inabayama mitsukuri kanegasaki anegawa shiga hieizan mikatagahara tonezaka odani nagashima shitaragahara echizen echizen_ikko tennoji tedorigawa shigisan miki takato tano honnoji t01_yamazaki t02_shizugatake t03_komaki t03b_nagakute t04_negoro t06_hetsugi t07_ganjaku t08_nejirozaka t09_yamanaka t11_hachioji k02_kawada k03_gifu k04_kuisegawa k06_sekigahara k07_sawayama k08_osaka_kizu k09_imafuku k11_sanadamaru k12_kashii k13_domyoji k14_yao_wakae k15_tennoji_okayama k16_secret x15_sanada'.split(' '));
const KT_TXT = '囲まれた味方の組を救え', KT_MIN = 20, KT_NEAR = 8, KT_MAX = 80;
const ktLive = (g) => !!g && !g.routed && (g.count || 0) >= 3;
// 救う組：本人の組でない・崩れていない・五人以上の味方で、本人から 20〜80m の一番近い組。無ければ（姉川のように味方が本人の周りに固まる戦）8〜20m の一番遠い組
function ktPick(rt) {
  const pu = rt.player.u, P = pu.pos; let best = null, bd = KT_MAX, near = null, nd = KT_NEAR;
  for (const g of rt.army.groups || []) {
    if (g.team !== pu.team || g.isPlayerSquad || g.civ || g.people || g.hidden || g.noAI || g === pu.group || !ktLive(g) || g.count < 5 || !g.center) continue;
    const c = g.center(); if (!c) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d >= KT_MIN) { if (d < bd) { bd = d; best = g; } } else if (d >= nd) { nd = d; near = g; }
  }
  return best || near;
}
// 着くまでは崩れない（侍大将の居る波は noRout なのに、居ない波は九十m 先で玉に崩れ、組へ着く前に終わった＝比叡山 13 秒）。組の 15m に一人でも着くか、出て六十秒で外す。外れるまでは本人の討の数でも済まない（迎え撃つなら討ち尽くす）
function ktArrive(rt, W, done) {
  if (!W.ktNR || (!done && (W.ktNT = (W.ktNT || 0) + 1) % 10)) return;
  const q = W.kt && ktLive(W.kt) ? W.kt.center() : null;
  if (!done && q && !W.g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 15) && rt.t - W.t0 < 60) return;
  W.ktNR = false; W.g.noRout = false; W.g.morale = Math.max(W.g.morale || 0, 60);
}
// 波の的：その組の生きている兵の一人（倒れたら次の一人）。組が尽きたら救う形をやめて前の波に戻す
function ktFoe(W) {
  if (!ktLive(W.kt)) { W.kt = null; W.ktU = null; return null; }
  const u = W.ktU;
  if (!u || !u.alive || u.gone || u.fleeing || u.group !== W.kt) W.ktU = W.kt.units.find((v) => v.alive && !v.gone && !v.fleeing && !v.noTarget) || null;
  return W.ktU;
}

function off(rt) { return OFF || !rt || !rt.def || rt.def.dojo || rt.def.town || rt.def.k780jikanOff || rt.def.tutorial; }
function st(rt) { return rt._k780j || (rt._k780j = { peak: 0, fac: {}, keys: new Set(), key: null, scan: 0 }); }

// 戦の update から毎コマ（battle.js）：敵の山の大きさと家、段の替わりを数える
// K1756 C3（kaito 12/28「文句表のまとめに優先度をつけて全部直して」・docs/specs/k1756_monku_naoshi_1228.md の C3）：
//   文句表 1-5-1「敵も味方もいない野を一人で歩く・待つ」46戦・1-5-6「始めの数分 敵と当たらない」16戦・K1755「5分ごとに出来事」。
//   本人の 45m 内に戦える敵がいない時が四十秒続いた時と、五分ごとに一度、本人の 45〜260m にすでに居る名の無い敵の備を一つ「かかれ・的は本人」にする。
//   兵は足さない・消さない（重さ不変）。寄せてよい備は all_out.js の movable と同じ物差し。名のある将の居る備は寄せない（討つ相手が来ると易しい・K1497）。
//   段は進めない（本人が討たないと進まない）。?k1756c3=1 で入る（既定は切・1.14 の切り出しの後に既定）
// 12/29 K1794 の時、司令塔の決めで既定にしない（12/28 夜の全戦の並べ・同じ 31 戦で旗切/旗入 倒れ 3/8・60 秒超の独り 11/13 回＝数で悪い物は入れない・docs/specs/k1756_monku_naoshi_1228.md）。?k1756c3=1 の時だけ
const K1756C3 = /[?&]k1756c3=1\b/.test(globalThis.location?.search || '');
// 12/28 司令塔「旗を易しすぎの直しと新手の出所の直しに分け、独りを長くしている方を外す」：e＝すでに居る名の無い組を本人へ寄せる（新手は出さない）・s＝新手を出す＋終の逆寄せの出所を進む先に。?k1756c3=1 は両方
const C3E = /[?&]k1756c3e=1\b/.test(globalThis.location?.search || '');
// 12/28 夜：s に上限で削らない印（capKeep）を付けた後の五本ずつ（姉川 act）で、60 秒を超えた独りが旗切 7 回→2 回。?k1756c3=1 は s だけ（e は空回り・w は外した）
const C3S = K1756C3 || /[?&]k1756c3s=1\b/.test(globalThis.location?.search || '');
// 12/28 夕 五本ずつ（姉川 act）：独りの最長の真ん中 旗切 45 秒・w 80 秒・s 66 秒＝どちらも独りを長くする → ?k1756c3=1 から外した（試しの旗としてだけ残す・既定にしない）。
// w＝終の逆寄せの波の出所だけを進む先 60m・端へ移さない（12/28 夕：e は姉川で寄せる組が見つからず空回り・易しさを変えたのは s の中のどちらかを分けて見る）
const C3W = /[?&]k1756c3w=1\b/.test(globalThis.location?.search || '');
// 12/29 確かめ：一波は本人が侍大将を討った所で崩れる（K1251）ので、兵を増やしても波は減らなかった（伊賀・天王寺・刀根坂の前/後で波 23→28）＝既定にしない。?k1756w=1 の時だけ
const K1756W = typeof location !== 'undefined' && /[?&]k1756w=1\b/.test(location.search);
const C3 = { NEAR: 45, FAR: 260, ALONE: 25, EVERY: 300, GAP: 45 };
function c3Foe(o) { return !o.fleeing && !o.isStruct && !o.noTarget && !o.civ; }
function c3Pull(rt, S, why) {
  // 敵は小さな組（六人未満）に分かれている戦が多い（12/28 姉川：組 200・皆六人未満）。近い組から合わせて十二人に届くまで、四組まで寄せる（まとまった数で押し寄せる）
  const pu = rt.player.u, tm = pu.team, cand = []; const why0 = { n: 0, nm: 0, d: 0, mv: 0 };
  for (const g of C3E ? rt.army?.groups || [] : []) {
    if (g.team === tm || g.civ || g.routed || !g.count || g === S.wave?.g) continue;
    let x = 0, z = 0, n = 0, named = false;
    for (const u of g.units) { if (!u.alive || u.fleeing) continue; n++; x += u.pos.x; z += u.pos.z; if (u.name) named = true; }
    if (n < 2) { why0.n++; continue; }
    if (named) { why0.nm++; continue; }
    const d = Math.hypot(x / n - pu.pos.x, z / n - pu.pos.z);
    if (d < C3.NEAR || d >= C3.FAR) { why0.d++; continue; }
    let ok = false; try { ok = allOutMovable(rt, g, { lord: null }); } catch (e) { ok = false; }
    if (!ok) { why0.mv++; continue; }
    cand.push({ g, d, n });
  }
  cand.sort((p, q) => p.d - q.d);
  let sum = 0; const took = [];
  for (const c of cand) { if (sum >= 12 || took.length >= 4) break; if (took.length && c.d - took[0].d > 80) break; took.push(c); sum += c.n; }
  if (sum < 6) { const sp = C3S ? c3Spawn(rt, S) : 0; (S.c3log || (S.c3log = [])).push(`${rt.t | 0}:${why}${sp ? '出' + sp : '無'}[少${why0.n}名${why0.nm}遠${why0.d}筋${why0.mv}候${cand.length}]`); return !!sp; }
  for (const c of took) { allOutCharge(c.g, c.d + 20, 'k1756c3', rt); c.g.focus = pu; c.g.allOutRun = true; }
  (S.c3log || (S.c3log = [])).push(`${rt.t | 0}:${why}${took.length}組${sum}人${Math.round(took[0].d)}m`);
  S.c3n = (S.c3n || 0) + 1;
  return true;
}
// 寄せてよい備が近くに無い時（近い備は皆筋書き・城の籠り）：本人から 40〜95m の見えない所（spawn_sight.js k830WaveSpot・終の逆寄せと同じ口）から名の無い新手を一組歩かせる。
//   兵の上限（JIKAN.CAP）の空きの内だけ・ほかの兵を退かせない（見える兵を消さない）・一戦に六組まで。見えない所が無ければ出さない（本人の上に湧かせない）
function c3Dir(rt, S) {
  const P = rt.player.u.pos, h = S.c3hist || [];
  const o = h[0];
  if (o && Math.hypot(P.x - o.x, P.z - o.z) > 4) return Math.atan2(P.z - o.z, P.x - o.x);
  let best = null, bd = 1e9;
  for (const m of rt.markers || []) { let q = null; try { q = typeof m.pos === 'function' ? m.pos() : m.pos; } catch (e) { q = null; } if (!q) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > 6 && d < bd) { bd = d; best = q; } }
  return best ? Math.atan2(best.z - P.z, best.x - P.x) : undefined;
}
function c3Spawn(rt, S) {
  if ((S.c3sp || 0) >= 10 || !rt.army?.units) return 0;   // 12/28 四の回：六組では長い戦（姉川 1000 秒）で 486 秒に尽き、その後 121 秒独りになった
  const P = rt.player.u.pos;
  let live = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
  if (rt.def.k780Live) live = rt.def.k780Live(rt, live);
  const n = Math.min(12, JIKAN.CAP - live - 2);
  if (n < 6) return 0;
  // 12/28 二の回（司令塔「新手の出所を行き先の側に」）：一の回は k830WaveSpot の既定＝カメラの側（本人の後ろ）95m に出て、印へ歩き続ける歴史好きに届かなかった（姉川 reki 独りの最長 49→78秒）。
  //   本人の進む向き（十秒の歩み・歩みが無ければ一番近い印）の先から、55〜95m の見えない所を探す。見つからなければ前の口のまま
  const near = k830WaveSpot(rt, K511, { dir: c3Dir(rt, S), ks: [60, 50, 70, 80, 95, 40], strict: true }) || k830WaveSpot(rt, K511);
  if (!near) return 0;
  // 12/28 六の回（山崎の始め 169 秒独り）：出所を K712（kaito 11/26「新しい波は120mより遠くから」・bhelp.js enemyGroupK）に任せると、本人→出所の一本の向きの先
  //   125〜185m（左右に 45m まで）しか見ず、山崎の始めは 214〜218m 先に立った。K712 と同じ物差し（k712FarSpot：120m より遠い・見えない・道が通る）を八つの向きで引き、一番近い所に立てる
  let far = null, fd = 1e9; const d0 = c3Dir(rt, S) ?? 0;
  for (let k = 0; k < 8; k++) {
    const a = d0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4;
    let q = null; try { q = k712FarSpot(rt, { x: P.x + Math.cos(a) * 60, z: P.z + Math.sin(a) * 60 }); } catch (e) { q = null; }
    if (!q) continue;
    const d = Math.hypot(q.x - P.x, q.z - P.z);
    if (d < fd) { fd = d; far = q; }
  }
  const sam = Math.max(1, Math.round(n * (rt.def.k780SamRate || 0.2)));
  // popOk：出所は見えない所を確かめてあるので、共通の隠し（spawn_hide.js の端の陣から歩かせる）に掛けない（一の回・二の回の初めは端から歩いて着くまで五十秒）
  const g = enemyGroup(rt, { name: '新手', faction: faction(rt, S), order: 'attack', anchor: far || near, ...(far ? { fixed: true } : {}), popOk: true, aggro: 30, seekRange: 80, width: 10, morale: 70, ...(K780Q && rt.army.queueSpawn ? { queue: 'rest' } : {}) },
    [{ type: 'samurai', n: sam }, { type: 'ashigaru', n: n - sam }]);
  if (!g) return 0;
  // 12/28 夜（独りの根・POSLOG「新手が二人だけ立ち構えて動かない」）：本物の兵の上限 150（units.js spawnSteps・K1270）が埋まると、名の無い兵は削られ「空の隊に 2 人」だけが立った。
  //   終の逆寄せの波と同じく capKeep（その人数までは上限で削らない・K1489）を付ける。全体の上限（JIKAN.CAP 250）の空きの内だけ（上で n を決めてある）
  g.capKeep = n;
  g.fixed = false; k712March(rt, g, { x: P.x, z: P.z }); g._k1756c3 = true; g.allOutRun = true; if (V1KR) g.noRelief = true;
  // 12/28 四の回：k781solo（本人に寄せず出た時の本人の辺りへ）では、本人が歩くと着いた所に立ち止まった（小田原 十組出して討 10・独りの最長 430 秒）。独りの新手は的を本人に（寄せる組と同じ）
  g.focus = rt.player.u;
  S.c3sp = (S.c3sp || 0) + 1;
  S.c3chk = { g, t: rt.t };   // 三秒後に、出た組の真ん中が本人から何 m かを記録に残す（出す時の見張りにずらされていないか）
  return `${g.count || n}人${Math.round(Math.hypot((far || near).x - P.x, (far || near).z - P.z))}m${far ? '遠' : ''}`;
}
function c3Tick(rt, S, dt) {
  const pu = rt.player?.u;
  if (!pu?.alive || rt.flags?.ending || rt.aftermath || (rt.t || 0) < 10) return;
  // 12/28 五の回（小田原 POSLOG：独りの長い所は「評定の成り行きを聞く」「城を出る兵を見届ける」の斬り合いの無い段で、出した新手は戦の筋に構え（hold）へ替えられて立っていた）：
  //   段が休み（b_depth の kind 'rest'）の間は、独りを数えず新手も出さない（筋が敵を寄せない段に湧かせない）。
  //   「出した新手を戦が構えに替えたら止める」も試したが、新手の兵は出る時に別の組へ移る事があり、組の下知では見分けられなかった（出した次の秒に誤って止まった）ので入れない
  if (rt.flags?.dp?.cur?.s?.kind === 'rest') { S.c3alone = 0; return; }
  S.c3t = (S.c3t || 0) - dt;
  if (S.c3t > 0) return;
  S.c3t = 1;
  if (S.c3chk && rt.t - S.c3chk.t >= 3) { const g = S.c3chk.g; let x = 0, z = 0, n = 0; for (const u of g.units) if (u.alive) { n++; x += u.pos.x; z += u.pos.z; } (S.c3log || (S.c3log = [])).push(n ? `→${Math.round(Math.hypot(x / n - pu.pos.x, z / n - pu.pos.z))}m/${n}` : '→0'); S.c3chk = null; }
  { const h = S.c3hist || (S.c3hist = []); h.push({ x: pu.pos.x, z: pu.pos.z }); if (h.length > 10) h.shift(); }   // 十秒の歩み（新手の出所の向き）
  const near = rt.army?.nearestEnemy?.(pu, C3.NEAR, c3Foe);
  S.c3alone = near ? 0 : (S.c3alone || 0) + 1;
  if (S.c3last != null && rt.t - S.c3last < C3.GAP) return;
  const mark = Math.floor(rt.t / C3.EVERY);
  if (S.c3alone >= C3.ALONE) { if (c3Pull(rt, S, '独')) { S.c3last = rt.t; S.c3alone = 0; } else S.c3alone = C3.ALONE - 15; }
  else if (mark > (S.c3mark || 0)) { S.c3mark = mark; if (!near || S.c3alone > 10) { if (c3Pull(rt, S, '刻')) S.c3last = rt.t; } }
}

const K0101OW = !/[?&]k0101ow=0(&|$)/.test(globalThis.location?.search || '');
// 効くのは戦が「十二分までは退で締めない」と決めた時（def.k780Stay）だけ。全戦の既定にはしない＝「命が二割を切ったら勝ちで締める」が全戦の決まりで、
//   試し k1325_fuda_taisho・t1225_shirizoki・t1225_tani_jikan がそれを見ている（12/31 docs/specs/k658_k780st_1231.md で一度 取り下げた道）
const owStay = (rt) => !!rt.def.k780Stay;
// 仕切り直し（上の jikanTick の注）：逆寄せの波の組（_k780w の印＝sendWave が立てた組）で、まだ崩れていない物を本人から離れる向きへ退かせる（『退』の締めと同じ作り）
function shikiri(rt, S) {
  const tm = rt.player.u.team;
  for (const g of rt.army?.groups || []) {
    if (!g._k780w || g.team === tm || g.routed || !g.count) continue;
    fleeAway(rt, g);
    g.routed = true; g.order = 'flee'; g.focus = null; g.noRout = false; g.morale = 0;
    for (const v of g.units) if (v.alive) { v.fleeing = true; v.target = null; v.atk = null; v.swing = null; v.aiT = 0; }
  }
  const u = rt.player.u; u.hp = Math.max(u.hp, u.maxHp * 0.6);
  trDrop(rt, S);
  S.wave = null; S.i++; S.ow = (S.ow || 0) + 1;
  (S.log || (S.log = [])).push(`${rt.t | 0}:仕切${S.ow}`);
  if (S.i >= 20) { finishHold(rt, S); return; }
  S.waves = Math.max(S.waves || 0, S.i + 1);
  rt.say('組頭', '次の新手が来るぞ。息を整えよ', 4);   // 波の替わりと同じ台詞（新しい字は足さない）
  S.gap = rt.t + 10;
}
export function jikanTick(rt, dt) {
  if (off(rt) || rt.over) return;
  const S = st(rt);
  if (MK8B && !S.sh8) shimeHook(rt, S);
  if (rt.flags?.ending && S.endEdge == null) {
    S.endEdge = rt.t; S.endMain = rt.tracker?.main ?? null;
    if (MK8B && !S.done && !S.wave && S.gap == null && S.endMain === true && rt.player?.u?.alive && jikanHold(rt, {}, 6)) {
      S.then = () => {}; S.pre = true; (S.log || (S.log = [])).push(`${rt.t | 0}:先`);
    } else if (MK8B && S.endMain === true) (S.log || (S.log = [])).push(`${rt.t | 0}:先✕${stagesLeft(rt)}段${(S.peak || 0) < 12 ? '・敵少' : ''}`);
  }
  if ((C3E || C3S) && !S.wave && !(S.gap != null)) c3Tick(rt, S, dt);
  if (S.wave) waveTick(rt, S, dt);
  const on = !S.done && (S.wave || S.gap != null);
  // 01/01 iMac JPjoy 三十七本目（稲生＝無料の一戦目・描かず一本：終の逆寄せ 560 秒のうち、命が下限の二割に張り付いたまま 15〜30 人に囲まれて立つ間が約 200 秒・その間の討ち 0〜3）：
  //   十二分までは退で締めない戦（k780Stay）は、命が二割を切っても波が替わらず、時切れで了った波の残りに次の波が重なって、倒れない本人が囲まれ続けていた。
  //   皆が通る一か所＝ここ。十二分より前に命が二割を切ったら、締めずに「仕切り直し」：寄せている新手（前の波の残りも）を退かせ、命を六割へ戻し、十秒おいて次の波へ。
  //   仕切り直すのは新手が本人の 50m 内に着いた後だけ（四十五本目の描かず一本：波の間に残りの敵で命が二割へ落ち、出たばかり 95m 先の新手が同じ秒に退いた＝202 秒）。
  //   波の数・人数・強さ・十二分の物差しは同じ（敵は足さない）。def.k780Stay の無い戦は前のまま退で締める。最後の一波（S.last）も前のまま。?k0101ow=0 で前（四十五本目が引き継ぎ）
  if (K0101OW && on && S.wave && S.wave.arr != null && !S.last && rt.t < JIKAN.MIN && rt.player.u.alive && rt.player.u.hp <= rt.player.u.maxHp * 0.22 && owStay(rt)) { shikiri(rt, S); return; }
  // 12/19 17 UTC クラウド 高遠の持ち主（act bot 1442 の 602秒★★『兵が戦場の外に出た』：k780WaveTick は新手が揃う間（_k780q）と波の間（gap）に回らず、
  //   戦の update も止まる（jikanFrozen）ので、戦の見張りが一コマも回らない隙があった）：逆寄せの間は毎コマ回る口（def.k780HoldTick）。持たない戦は前の通り
  if (on && rt.def.k780HoldTick) { try { rt.def.k780HoldTick(rt, dt); } catch (e) { /* そのまま */ } }
  // 主の任務は果たしてある。逆寄せの出来は手柄の上乗せで、戦の勝ちは消さない（長 12/07「逆寄せで倒れても負けにしない」）：
  //   本人の命が二割を切ったら組頭が退かせて締める（逆寄せの間は命の下限 hpFloor 0.2 で、一撃で倒れない）。十七分を過ぎても締める
  if (on && ((rt.player.u.hp <= rt.player.u.maxHp * 0.22 && !((rt.def.k780Stay ?? (STAY_IDS.has(rt.world?.def?.battleId || rt.def.id) || (K1756NI && S.i < 3))) && rt.t < JIKAN.MIN)) || rt.t >= JIKAN.HARD + 120)) {   // k780Stay：十二分までは退で締めない（命は下限の二割で倒れない・稲生）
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

// 12/29 T7（kaito 11/25「15分ほど」・12〜18分）：物差し（15分÷段の数）より遅れている戦で、段の上限（limit）に掛ける倍（1〜0.45）。
//   呼び手（k1489_task.js）は、本人がその段の働きを済ませている時だけこの縮めた上限で次へ進める＝縮めて負けになる事は無い。?t7okure=0 で前
const T7OKURE = !(typeof location !== 'undefined' && /[?&]t7okure=0(&|$)/.test(location.search));
export function okureK(rt, t0) {
  if (!T7OKURE || off(rt) || timeLimitOf(rt)) return 1;
  const i = stageIdx(rt); if (i < 2) return 1;
  const pace = (t0 || 0) / (i * JIKAN.AIM / stagesOf(rt));
  return pace > 1 ? Math.max(0.45, 1 / (pace * pace)) : 1;   // 二乗：残りの段で遅れを取り戻す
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
  if (MK8B && !last && S.shimeT != null && rt.t - S.shimeT <= SHIME8_SEC && rt.t >= SHIME8_MIN) {
    if (!S.sh8log) { S.sh8log = true; (S.log || (S.log = [])).push(`${rt.t | 0}:語（${S.shimeX}）寄せず`); }
    return false;
  }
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
  S.total = S.waves;
  S.i = 0; S.info = info; S.delay = delay; S.t0 = rt.t; S.k0 = rt.stats?.kills || 0; S.h0 = rt.playerHitN || 0; S.act = 0;
  S.ending = rt.flags.ending; rt.flags.ending = false;
  rt.tracker.main = null;
  rt.heldWin = null;
  if (!EP_OFF) epStash(rt, S);
  rt.say('組頭', last && opt.say || '待て、まだ終わらぬ。敵の新手が取って返して来るぞ。槍を揃えよ', 5);
  rt.obj('k780j', jikanText(rt), 'main');
  if (K835J && !k780Card(rt)) Object.getPrototypeOf(rt)?.obj?.call(rt, 'k780j', jikanText(rt), 'main');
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
  const kt = K0102KT && !S.last && S.i === 1 && KT_IDS.has(rt.world?.def?.battleId || rt.def.id) ? ktPick(rt) : null, tr = K0102TR && !S.last && S.i === 2 && !hfOn(rt) && KT_IDS.has(rt.world?.def?.battleId || rt.def.id) ? trPick(rt) : null, ld = K1251 && !kt && !tr;
  // K830 12/09：出所の無い戦で 120m 先に置けない時、本人の上に湧かせず 40〜95m の見えない所から歩かせる（spawn_sight.js k830WaveSpot）
  // 12/28 K1756 C3 三の回（旗 ?k1756c3=1 の時だけ）：終の逆寄せの波も本人の後ろ 95m に出て端の陣から歩き、act の独りの最長 100 秒は皆この間だった（姉川 438〜538・616〜722 秒）。独りの新手と同じく進む先 60m から探す
  const near = place ? null : (C3W && k830WaveSpot(rt, K511, { dir: c3Dir(rt, S), ks: [60, 50, 70, 80, 95, 40], strict: true })) || k830WaveSpot(rt, K511);
  // 12/26 11 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0844 籠城 377秒：戦が選んだ映らない出所 (-6,-74)＝本人から五十三m に侍大将だけ立ち、
  //   一コマ二人ずつ後から立つ二十一人は共通の「見える所に湧かせない」（battle.js guardSpawn）が北へ五十m 余りずらして本人から百六m に出し、六十秒余り討0）：
  //   戦が def.k780PlaceNoGuard を持ち、映らない出所を自分で選んだ時（k780PlacePop）だけ、その組をずらさない（noGuard）。持たない戦は前のまま・?k1226ng=0 で前
  const noG = !!(place && rt.def.k780PlaceNoGuard && rt.def.k780PlacePop && !/[?&]k1226ng=0(&|$)/.test(globalThis.location?.search || ''));
  const g = enemyGroup(rt, { name: S.last?.name || '取って返す新手', faction: fac, order: 'attack', anchor: place || near || { x: P.x, z: P.z }, ...(C3W && near ? { popOk: true } : {}), ...(place || near ? { fixed: true } : {}), ...(noG ? { noGuard: true } : {}), aggro: 30, seekRange: 80, width: 12, morale: 80, ...(K780Q && rt.army.queueSpawn ? { queue: 'rest', onFull: (q) => { q._k780full = true; } } : {}) },
    [...(ld ? [{ type: 'samurai', n: 1, o: { name: `${foeName(rt)}の侍大将` } }] : []), ...(sam - (ld ? 1 : 0) > 0 ? [{ type: 'samurai', n: sam - (ld ? 1 : 0) }] : []), { type: 'ashigaru', n: n - sam - bow }, ...(bow ? [{ type: 'bow', n: bow }] : [])]);
  if (K780Q && rt.army.queueSpawn && !g._k780full) g._k780q = true;
  // 12/23 クラウド suwahara の持ち主：戦が def.k780CapKeep（人数）を持つ時だけ、波をその人数までは本物の兵の上限（K1270・既定 150）で削らない（units.js spawnSteps の capKeep）。持たない戦は前のまま
  if (rt.def.k780CapKeep > 0) g.capKeep = Math.min(n, rt.def.k780CapKeep);
  // K1489（稲生 12/25：二波目から侍大将一人だけが立ち、四秒ごとに波が済んだ事になった）：兵の上限でも一波は十二人まで立てる
  // 12/29 K1756 C3（文句表 1-5-5「最後の侍大将を討てが長い・新手を退けよと入れ替わり続ける」20戦）：capKeep が十二人までなので、波の大きさ（S.size 14〜30）を決めても十二人しか立たず二十五秒ほどで崩れ、
  //   十三分まで埋めるのに十波（伊賀 10・刀根坂 11・天王寺 6 波）も要った。上限 150 で削らない人数を波の人数まで広げる（n は全体 250 の空きの内で決めてある）＝波が大きく少なくなる。?k1756w=1 の時だけ（既定にしない・上の K1756W の注）
  else if (K1756W) g.capKeep = n;
  else if (K1489J) g.capKeep = Math.min(n, 12);
  if (place) g.fixed = false;   // 出所だけ固定し、寄せる兵は動けるようにする。
  // 12/19 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0751-2：新手の一波・二波が百十m 先で百秒止まり、締めの段に「四十五秒なにも起きない」）：
  //   戦が見えない出所を自分で選んだ時（def.k780PlacePop）は、共通の隠し（spawn_hide.js の端の陣から歩かせる）に掛けず、選んだ所に組む
  if (place && rt.def.k780PlacePop && !/[?&]k1219wp=0(&|$)/.test(globalThis.location?.search || '')) g.popOk = true;
  // 12/26 03:20 UTC クラウド kaito2 山中城の持ち主（act bot 描かず POSLOG：戦が選んだ出所は本人の十四〜三十四m・画面の外だが、共通の目の前の見張り（battle.js guardSpawn）が
  //   カメラの三十七m 内を「見える」と数え、百〜百五十m 先へずらしていた＝波が端の陣から歩いて来た）：戦が def.k780PlaceNoGuard を持つ時だけ、選んだ出所をずらさない。持たない戦は前のまま
  if (place && rt.def.k780PlacePop && rt.def.k780PlaceNoGuard) g.noGuard = true;
  if (near) { g.fixed = false; k712March(rt, g, { x: P.x, z: P.z }); (S.log || (S.log = [])).push(`${rt.t | 0}:出${Math.round(Math.hypot(near.x - P.x, near.z - P.z))}m`); }
  g._k780w = true;   // 逆寄せの波の組の印（仕切り直し shikiri が退かせる相手）
  g.k781solo = true;   // 本人一人に寄せない（focus を付けず、近い味方とも斬り合う。寄せる先は本人の辺り＝anchor）
  // 12/31 クラウド v1（小谷の描かずの跡）：出したばかりの波（兵を数コマに分けて立てる途中）を、共通の加勢（army_relief.js）が「手の空いた控え」と見て崩れた味方の所へ送り、
  //   要が本人のそば（八十m 先から五m 先）へ一気に移って、残りの兵がそこに立っていた（本人の二十六m 先に弓が湧いた）。波は本人へ寄せる組なので加勢に出さない。?v1kr=0 で前
  if (V1KR) g.noRelief = true;
  S.wave = { g, n: g.count || n, k0: rt.stats?.kills || 0, t0: rt.t, near: 0, act: 0 };
  if (kt) {
    S.wave.kt = kt; S.wave.ktNR = true; g.noRout = true; S.wave.lead = null;   // 侍大将の居ない波（waveTick は undefined の時だけ探す）
    rt.say('組頭', '味方の組が囲まれるぞ。救いに走れ', 5);
    (S.log || (S.log = [])).push(`${rt.t | 0}:救${Math.round(Math.hypot(kt.center().x - P.x, kt.center().z - P.z))}m/${kt.count}`);
  }
  if (tr) {
    S.tr = S.wave.tr = trStart(rt, tr); S.wave.lead = null; g.noRout = true;
    rt.say('組頭', '深手の者がおる！　肩を貸して、陣まで連れ帰れ', 5);
    (S.log || (S.log = [])).push(`${rt.t | 0}:連${Math.round(Math.hypot(tr.u.pos.x - P.x, tr.u.pos.z - P.z))}m`);
  }
  S.gap = null;
  (S.log || (S.log = [])).push(`${rt.t | 0}:送${S.i}:${g.count || 0}`);
}

// 12/19 クラウド 杭瀬川の持ち主（act bot 0912：逆寄せの終わりに降参した兵＝片膝・討てない印 noTarget の一人を印が指し続け、本人が二十秒その横で立ち宇喜多の備に寄せられた）：
//   降参した兵（surrender）は逃げた兵と同じく数えない・印も指さない（十〜三十秒で消える者）。全戦共通。?k1219sr=0 で前
const V1KR = !(typeof location !== 'undefined' && /[?&]v1kr=0\b/.test(location.search));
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

const K1229WK = !(typeof location !== 'undefined' && /[?&]k1229wk=0\b/.test(location.search));
// K1756-58（12/29）：着いた波を本人へ寄せる口（def.k780FocusMe）は二十ほどの戦が一戦ずつ同じ形で足していて、持たない戦（岩村・志賀・三方ヶ原ほか）では
//   波が手前の味方と斬り合って本人まで来ず、命がほぼ減らないまま時切れで済んだ（岩村 105 秒で最も近くて 45m・討0、志賀 60 秒で 39m・討0）。
//   一戦ずつ書き写さずに使える共通の形（def.k780FocusMe = focusMeDef）：波が五十m 内に着いた後（着けないまま四十五秒でも）、本人が波の四分の一を討つまで本人へ寄せる。
//   本人を狙う兵が四人・五m 内に六人以上・本人の命が三割五分を切った間は外す（天王寺砦・上田と同じ）。数・強さ・出所は同じ。?k1756y=0 で前
//   口を持たない全戦の既定にはしない：八戦・前後三本ずつで得がはっきりしたのは志賀だけ（討 11・8 → 31・13・25）、ほかは討が増えない（docs/evidence/k1756_ninmu_1229/58_yasashii.md）。?k1756y=1 の時だけ全戦
const K1756Y = typeof location !== 'undefined' && /[?&]k1756y=1(&|$)/.test(location.search);
const K1756Y_OFF = typeof location !== 'undefined' && /[?&]k1756y=0(&|$)/.test(location.search);
export function focusMeDef(rt, W) {
  if (K1756Y_OFF) return false;
  const me = rt.player.u, P = me.pos;
  if (W.arr == null && rt.t - W.t0 < 45 || me.hp < me.maxHp * 0.35) return false;
  if ((K1229WK ? W.pk || 0 : (rt.stats?.kills || 0) - W.k0) >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  let n = 0, m = 0;
  for (const v of W.g.units) {
    if (!v.alive || v.fleeing) continue;
    if (Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
    if (v.target === me && ++m >= 4) return false;
  }
  return true;
}

// 息継ぎ（12/31 kyou6・長の頼み・docs/specs/kyou6_ikitsugi_1231.md）：逆寄せで本人の命が下限（二割）に貼り付くと、倒れもせず打ち返せもしない間が続いた（八尾で逆寄せの 29〜79%。囲まれて息も 0・速さ 0）。
//   命は当たらない四秒で戻る（player_hurt.js・全戦）が、波が張り付いて四秒が来ない。六秒貼り付いたら、波は振りを止めて十m まで歩いて間合いを外す（八秒）。その間に本人が自分で四m 退いた時だけ、
//   波は深追いせず十六m で待つ（十四秒）。立ったままなら八秒で寄せ直すので命はほとんど戻らない。こちらから当てたら、すぐ寄せる。一戦に二度まで（間は三十秒）。
//   時切れで済んだ前の波が本人のそばに残って積もり（八尾で 7m 内に五十人）囲みが解けなかったので、前の波は三十m まで退いてそこで構え、本人へは寄せ直さない。
//   兵の出し入れ・数・強さ・字・刻の上限は触らない。鳶ヶ巣は自分の形（W._fbStuck）を持つので外す。?k6iki=0 で前
const IKI = !(typeof location !== 'undefined' && /[?&]k6iki=0(&|$)/.test(location.search));
const IKI_STUCK = 6, IKI_A = 8, IKI_B = 14, IKI_STEP = 4, IKI_N = 2, IKI_GAP = 30;
function ikiBack(rt, W, I, far) {   // 今の波は本人から far m まで、残っている前の波は三十m まで、ほかに本人の 8m 内に兵の居る敵の組も far m まで、歩いて退かせる
  const P = rt.player.u.pos, team = rt.player.u.team, lim = (rt.world?.def?.moveLim || 176) - 3;
  for (const q of rt.army.groups) {
    if (!q || q.routed || !(q.count > 0) || !q.center || q.team === team || q.civ || q.guardOn) continue;
    const old = q !== W.g && q.name === '取って返す新手';
    const first = !I.gs.includes(q);
    if (q !== W.g && first) { let near = false; for (const v of q.units) if (v.alive && Math.abs(v.pos.x - P.x) < 8 && Math.abs(v.pos.z - P.z) < 8) { near = true; break; } if (!near) continue; }
    // 組の真ん中は、本人の三十 m 内の兵だけで取る（波は後から来る兵が百 m 先まで伸びていて、皆の真ん中だと下がる先が六十 m になった）。そばに一人も居ない組＝まだ遠くを歩いて来る波は触らない
    let n = 0, x = 0, z = 0; for (const v of q.units) if (v.alive && Math.abs(v.pos.x - P.x) < 30 && Math.abs(v.pos.z - P.z) < 30) { n++; x += v.pos.x; z += v.pos.z; }
    if (!n) continue;
    const e = { x: x / n, z: z / n }, dx = e.x - P.x, dz = e.z - P.z, l = Math.hypot(dx, dz) || 1, m = Math.max(old ? 30 : far, l + 4);
    if (first) { I.gs.push(q); q._iki = { noRun: q.noRun, noEngage: q.noEngage, order: q === W.g ? 'attack' : old ? 'hold' : q.order, dest: old || q === W.g ? null : q.dest }; }
    if (first) q.anchor = { x: e.x, z: e.z };   // 斬り合う間は兵が要（anchor）から離れている。要を今の真ん中へ移さないと、兵が遠い要の所（八尾で五十m）まで下がる
    q.noRun = true; q.noEngage = true; q.focus = null; q.order = 'retreat';
    q.dest = { x: Math.max(-lim, Math.min(lim, P.x + dx / l * m)), z: Math.max(-lim, Math.min(lim, P.z + dz / l * m)) };
    for (const v of q.units) if (v.alive) { if (!v.swing) { v.atk = null; v.target = null; } v.cd = Math.max(v.cd || 0, I.t); }
  }
}
function ikiEnd(rt, I) {
  for (const q of I.gs) {
    const o = q._iki; q.noRun = o.noRun; q.noEngage = o.noEngage; q._iki = null;
    if (q.order === 'retreat') { q.order = o.order; q.dest = o.dest; }
    for (const v of q.units) if (v.cd > 0.6) v.cd = 0.6;
  }
  I.gs.length = 0; I.t = 0; I.st = 0; I.next = rt.t + IKI_GAP;
}
function ikiTick(rt, S, W, dt) {
  const u = rt.player.u, P = u.pos, I = S.iki || (S.iki = { n: 0, st: 0, t: 0, x: 0, z: 0, hit: 0, far: false, gs: [] });
  if (I.t > 0) {
    I.t -= dt; W.t0 += dt; if (W.arr != null) W.arr += dt;
    const D = W.lead?._k780D; if (D) { if (D.t0 != null) D.t0 += dt; D.lastT += dt; if (D.open) D.open += dt; }   // 退く間は一騎打ちの刻も止める
    if (!I.far && Math.hypot(P.x - I.x, P.z - I.z) >= IKI_STEP) { I.far = true; I.t = IKI_B; ikiBack(rt, W, I, 16); }
    if (I.t <= 0 || !u.alive || W.g.routed || (rt.playerHitN || 0) > I.hit || u.hp >= u.maxHp * 0.6) {
      (S.log || (S.log = [])).push(`${rt.t | 0}:継止${I.far ? '退' : '立'}${Math.round(100 * u.hp / u.maxHp)}%`);
      ikiEnd(rt, I);
    }
    return;
  }
  if (I.n >= IKI_N || W._fbStuck !== undefined || !u.alive || !(u.hpFloor > 0) || W.g.routed || !(W.g.count > 0) || rt.t < (I.next || 0)) return;
  I.st = u.hp <= u.maxHp * 0.3 ? I.st + dt : Math.max(0, I.st - dt * 2);
  if (I.st < IKI_STUCK) return;
  I.t = IKI_A; I.far = false; I.x = P.x; I.z = P.z; I.hit = rt.playerHitN || 0;
  ikiBack(rt, W, I, 10);
  if (!I.gs.length) { I.t = 0; I.st = 0; return; }   // そばに下がる組が無い時は、二度のうちに数えない
  I.n++;
  (S.log || (S.log = [])).push(`${rt.t | 0}:継${I.n}/${I.gs.length}組`);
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
    if (W.lead && YAMABA) { yamabaStart(W.lead, rt.def.k780LeadSec || 0, rt.army, S.i); W.g.noRout = true; }   // K1804：崩して決めの一太刀（?k1804y=0 で前）
    else if (W.lead && rt.def.k780LeadSec > 0) { leadHoldStart(W.lead, rt.def.k780LeadSec, rt.army); W.g.noRout = true; }
  }
  if (K1251 && W.lead && !W.lead.alive && !W.leadDown) {
    W.leadDown = true; S.leadFell = true;
    const D = W.lead._k780D;
    if (D) (S.log || (S.log = [])).push(`${rt.t | 0}:将闘${D.t0 == null ? '-' : Math.round(rt.army.time - D.t0)}秒${D.hits}打${D.brk != null ? `崩${D.brk}${D.fin ? '決' : ''}` : ''}`);
    rt.say('組頭', `${foeName(rt)}の侍大将を討ち取ったぞ。新手が崩れる`, 4);
    if (D?.fin && rt.game && !reduceMotion()) rt.game.hitstop = Math.max(rt.game.hitstop || 0, 0.14);   // K1804 決めの一太刀の重み
    if (!W.g.routed) { W.g.order = 'flee'; }
  }
  if (W.tr && !W.tr.done && trTick(rt, W.tr, dt)) { S.tr = null; W.g.noRout = false; W.t0 = Math.max(W.t0, rt.t - 40); if (W.arr != null) W.arr = Math.max(W.arr, rt.t - 15); }   // 連れ帰った後は、追って来た新手を退けるまで前の波と同じ（札は「新手を退けよ」・長くて七十秒）
  // 客12：一波目が本人の 70m 内に来ると、三〜五人が脇を抜けて味方の将へ走る（一度だけ）。止めた後は前の波（侍大将を討て）へ戻る
  if (!S.last && S.i === 0 && !W.nk && !(W.nkAt > rt.t) && !(W.nkTry > 14) && !W.leadDown && !W.g.routed && W.g.count && nkOn(rt.world?.def?.battleId || rt.def.id) && nkNear(rt, W.g)) {
    W.nkTry = (W.nkTry || 0) + 1; W.nkAt = rt.t + 1;   // 将が歩いている・塀の向こうなら一秒ごとに見直す（十五度まで）
    const lord = nkPick(rt, W.g.center()), T = lord && nkStart(rt, W.g, lord, W.lead);
    if (T) { S.nk = W.nk = T; W.n = Math.max(4, W.n - T.us.length); W.nkNR = !!W.g.noRout; W.g.noRout = true; rt.say('組頭', `抜かれたぞ！　${lord.name}様の方へ走る者がおる、追え！`, 5); (S.log || (S.log = [])).push(`${rt.t | 0}:抜${T.d0}m`); }
  }
  if (W.nk && !W.nk.done) {
    if (W.arr != null) W.arr += dt; W.t0 += dt;   // 追う間は前の波の刻を止める
    if (nkTick(rt, W.nk, dt)) {
      const T = W.nk; S.nk = null; W.g.noRout = W.nkNR; W.nkEndT = rt.t;
      (S.log || (S.log = [])).push(`${rt.t | 0}:抜了${T.ok ? '斬' : T.hurtOut ? '傷' : T.stuck ? '塞' : '時'}${T.t | 0}秒`);
      if (T.ok) rt.say(T.lord.name, '見事じゃ、よう止めた！', 3); else if (T.hurtOut) rt.say('組頭', `${T.lord.name}様が手傷を負われた……！`, 3.4);
    }
  }
  // 客10：野の戦の三波目が本人の 70m 内に来て、画面の外に敵の荷駄の置ける所が見つかった刻から（一秒ごとに二十度まで見る）
  if (!S.last && S.i === 2 && !W.hf && !W.kt && !(W.hfAt > rt.t) && !(W.hfTry > 19) && !W.leadDown && !W.g.routed && W.g.count > 3 && hfOn(rt) && nkNear(rt, W.g)) {
    W.hfTry = (W.hfTry || 0) + 1; W.hfAt = rt.t + 1;
    const at = hfSpot(rt, W.g.center());
    if (at) { W.hf = hfStart(rt, at, W.g, W.lead); W.n = Math.max(4, W.n - W.hf.us.length); W.hfNR = !!W.g.noRout; W.g.noRout = true; rt.say('組頭', '敵の荷駄が着いたぞ！　回り込んで、兵糧に火を放て！', 5); (S.log || (S.log = [])).push(`${rt.t | 0}:荷${Math.round(Math.hypot(at.x - rt.player.u.pos.x, at.z - rt.player.u.pos.z))}m`); }
  }
  if (W.hf && !W.hf.done) {
    if (W.arr != null) W.arr += dt; W.t0 += dt;
    if (hfTick(rt, W.hf, dt)) {
      W.g.noRout = W.hfNR; (S.log || (S.log = [])).push(`${rt.t | 0}:荷了${W.hf.ok ? '火' : '時'}${W.hf.t | 0}秒`);
      if (W.hf.ok) { W.g.morale = Math.max(20, W.g.morale - 30); rt.say('組頭', '兵糧が燃えるぞ！　敵が浮き足立った、押せ！', 4); }
    }
  }
  // 客10：野の戦の四波目が本人の 70m 内に来て、連れて行ける味方の組が近くに居る刻から（一秒ごとに二十度まで見る）
  if (!S.last && S.i === 3 && !W.yy && !W.kt && !(W.yyAt > rt.t) && !(W.yyTry > 19) && !W.leadDown && !W.g.routed && W.g.count > 3 && yyOn(rt) && nkNear(rt, W.g, 100)) {
    W.yyTry = (W.yyTry || 0) + 1; W.yyAt = rt.t + 1;
    const q = yyPick(rt, W.g.center());
    if (q) { S.yy = W.yy = yyStart(rt, q); W.yyNR = !!W.g.noRout; W.g.noRout = true; rt.say('組頭', '正面は支える！　あの組を案内して、敵の横を突け！', 5); (S.log || (S.log = [])).push(`${rt.t | 0}:横${Math.round(Math.hypot(W.yy.x - rt.player.u.pos.x, W.yy.z - rt.player.u.pos.z))}m`); }
  }
  if (W.yy && !W.yy.done) {
    if (W.arr != null) W.arr += dt; W.t0 += dt;
    if (yyTick(rt, W.yy, W.g.count ? W.g.center() : null, dt)) {
      const T = W.yy; S.yy = null; W.g.noRout = W.yyNR; (S.log || (S.log = [])).push(`${rt.t | 0}:横了${T.ok ? '突' : '止'}${T.t | 0}秒/${T.n}人`);
      if (T.ok) { T.g.focus = W.lead?.alive ? W.lead : null; W.g.morale = Math.max(20, W.g.morale - 25); rt.say('組頭', '横槍じゃ！　かかれ、かかれ！', 4); }
    }
  }
  rt.def.k780WaveTick?.(rt, W, dt);
  if (IKI) ikiTick(rt, S, W, dt);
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
  else if (K511 && !(S.iki?.t > 0)) { const pu = rt.player.u, want = ((rt.player.idleIn || 0) > 5 || !!(rt.def.k780FocusMe ? rt.def.k780FocusMe(rt, W) : K1756Y && focusMeDef(rt, W))) && pu.alive && !W.kt && (!W.tr || W.tr.done) && (!W.yy || W.yy.done) ? pu : W.kt ? ktFoe(W) : W.tr && !W.tr.done ? W.tr.u : null; if (W.g.focus !== want && (want || W.g.focus === pu || W.ktU === null)) W.g.focus = want; }
  // 本人が手を動かしている（止まって 3 秒内）間を数える。波が塀や堀で寄れない・散って来ない時も、動く本人を待たせ続けない
  if ((rt.player.idleIn || 0) < 3) { W.act += dt; S.act = (S.act || 0) + dt; }
  // 12/29（全戦共通）：本人の討は今の波の兵の分だけ（battle.js onKill の W.pk）。六つの戦が W.k0 を寄せて別々に直していた数え違いをここで一つにする。?k1229wk=0 で前
  const all = (rt.stats?.kills || 0) - W.k0, mine = K1229WK ? (W.pk || 0) : all;
  if ((W.lt = (W.lt || 0) - dt) <= 0) { W.lt = 15; (S.log || (S.log = [])).push(`${rt.t | 0}:${c ? Math.round(Math.hypot(c.x - P.x, c.z - P.z)) : '-'}m/${W.g.count || 0}/討${mine}/動${W.act | 0}/止${(rt.player.idleIn || 0) | 0}`); }
  // 波の兵が本人の手でなく消えた（開城・降参など、戦の締めが敵を退かせる場）時は、逆寄せをやめて戦の締めに任せる（太田城で新手が出る度に消え、十七分まで待った）
  if (!W.leadDown && !(W.tr && !W.tr.done) && !(W.nk && !W.nk.done) && !(W.hf && !W.hf.done) && !(W.yy && !W.yy.done) && !(W.g.count > 0) && all === 0 && W.near < 1 && rt.t - W.t0 > 2) { (S.log || (S.log = [])).push(`${rt.t | 0}:消`); S.wave = null; finishHold(rt, S, true); return; }
  // 波は崩れたら（味方が討っても）次へ・着いて四十五秒か出て百十秒で次へ。本人が手を動かしたかは締めで見る（finishHold）
  const hold = YAMABA ? yamabaTick(rt, W, dt) : rt.def.k780LeadSec > 0 ? leadHoldTick(rt, W, rt.def.k780LeadSec) : 0;
  if (W.ktNR) ktArrive(rt, W);
  const need = Math.max(3, Math.ceil(W.n * (W.kt ? 0.4 : rt.def.k780DoneRate || 0.25)));   // 競4：救う波は侍大将が居ないので四割（四分の一では組へ着く前に二十秒で済んだ＝本能寺・小牧・川田）
  const did = W.nk && !W.nk.done || W.hf && !W.hf.done || W.yy && !W.yy.done ? false : W.tr && !W.tr.done ? rt.t - W.t0 > JIKAN.WAVE_MAX + 45 : !!W.leadDown || (!hold && (mine >= need && !W.ktNR || spent(W.g) || rt.t - (W.arr ?? 1e9) > JIKAN.WAVE_MAX - 30)) || (hold !== 2 && rt.t - W.t0 > JIKAN.WAVE_MAX + 35);
  // 十五分（HARD）を過ぎたら締める（battle_pacing の十八分の打ち切りより前に必ず終える）
  if (!did && rt.t >= JIKAN.HARD && !(S.last && rt.t < S.last.t0 + 130)) { S.wave = null; finishHold(rt, S); return; }
  if (!did) return;
  // 12/26 クラウド 紀州：波の替わりの訳を記録に残す（記録だけ・挙動は同じ）＝将 討たれ／本 本人の討／崩 崩れ／着 着いて時切れ／時 出て時切れ
  (S.log || (S.log = [])).push(`${rt.t | 0}:了${W.leadDown ? '将' : mine >= need ? '本' : spent(W.g) ? '崩' : rt.t - (W.arr ?? 1e9) > JIKAN.WAVE_MAX - 30 ? '着' : '時'}`);
  if (!W.leadDown && W.lead?._k780D) W.g.noRout = false;
  if (W.yy) yyBack(W.yy);
  if (W.ktNR) ktArrive(rt, W, true);
  if (W.tr) { W.g.noRout = false; trDrop(rt, S); }
  S.wave = null; S.i++;
  if (K1886W && W.lead?.alive) W.lead.name = null;
  // 波は十三分（END）に届くまで重ねる（一波の速さは本人の腕で違うので、数で決めず時刻で決める）。多くて八波
  // 12/12 16:50 UTC クラウド sune 持ち主：本人が波を早く崩す戦（長篠の sune・強さを本人に合わせた波）は八波で九〜十分に終わり十二分に届かなかった→戦ごとに上限を延ばせる口（def.k780MaxWaves・既定 8）
  if (S.last || rt.t >= JIKAN.END || (S.i >= (rt.def.k780MaxWaves || 8) && (!K804 || rt.t >= JIKAN.MIN || S.i >= 20))) { finishHold(rt, S); return; }
  S.waves = Math.max(S.waves, S.i + 1);
  rt.say('組頭', W.tr?.ok ? '見事な働きじゃ。あの者も命を拾うたぞ' : W.kt && mine > 0 ? 'よう間に合うた。味方の組が息を吹き返したぞ' : '次の新手が来るぞ。息を整えよ', 4);
  // K830 12/08（鴫野 act bot 740秒「行き先の印に着いても6秒なにも起きない」）：波の間はピンが前の段の古い行き先へ戻るので、間は四秒に詰める
  S.gap = rt.t + (rt.def.k780Gap || 4);   // 戦ごとに波の間を延ばせる口（def.k780Gap・既定 4 秒）
}

const trDrop = (rt, S) => { if (S.nk) { nkEnd(rt, S.nk); S.nk = null; } if (S.yy) { yyEnd(rt, S.yy, false); S.yy = null; } if (S.wave?.yy) { yyBack(S.wave.yy); } if (S.tr) { trEnd(rt, S.tr); S.tr = null; } };   // 客10：連れている兵を元に戻す
function finishHold(rt, S, quiet) {
  S.done = true; S.gap = null;
  trDrop(rt, S);
  if (S.iki?.t > 0) ikiEnd(rt, S.iki);   // 退く途中で締まる時は、組の下知を戻す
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
  S.k835drop = false;
  if (K1251 && !MATSU_OFF && rt.def.k780NeedLead === rt.def && !(S.leadFell && (got > 0 || (rt.playerHitN || 0) > (S.h0 || 0)))) rt.objRemove('k780j'), S.k835drop = true;
  else rt.objDone('k780j');
  rt.flags.ending = S.ending || rt.flags.ending;
  // K835：戦が rt.objDone を包んで逆寄せの札を通さない時は素の口で済にする（試し t1226_matsudake が上の二行だけを抜き出して流すので、定数を使う足しはこの下に置く）
  if (K835J && !S.k835drop) {
    const c = k780Card(rt);
    if (c && c.state !== 'done') Object.getPrototypeOf(rt)?.objDone?.call(rt, 'k780j');
  }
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
export const jikanStat = (rt) => { const S = rt?._k780j; return S ? { peak: S.peak, stages: stagesOf(rt), scaled: S.scaled || 0, f: S.f || 1, waves: S.waves || 0, waveI: S.i || 0, done: !!S.done, c3: S.c3log || null } : null; };
// 逆寄せの間の行き先のピン（mission_pin_target.js の target が先に見る）：今の波の中で本人に一番近い兵。波の間（gap）と逆寄せの外は null
const PIN = { x: 0, z: 0, r: 8, unit: null, follow: false, fire: false, gate: false, defend: false, footRing: false, treatment: false, waiting: false, arrived: false, area: false, y: undefined, doorFrame: null, turn: false, passage: false, route: false };
(globalThis.__f18leakHooks ||= []).push(() => { if (F84EXIT) { PIN.unit = null; PIN.doorFrame = null; } });   // 12/27 F84 ?f84dom=1：戦を出る時に外す（PIN.unit→group._atFoT が終わりの札まで遊んだ戦を題でも次の戦でも掴んでいた。逆寄せの外の戦では jikanPin が null を返すだけで、PIN.unit を書き替えなかった）
export function jikanPin(rt) {
  const W = rt?._k780j?.wave;
  if (!W || rt._k780j.done || !W.g?.units) return null;
  const P = rt.player?.u?.pos; if (!P) return null;
  let best = null, bd = 1e9;
  if (W.nk && !W.nk.done) { const e = nkFoe(W.nk, P); if (e) { PIN.unit = e; PIN.x = e.pos.x; PIN.z = e.pos.z; return PIN; } }
  if (W.hf && !W.hf.done) { PIN.unit = null; PIN.x = W.hf.x; PIN.z = W.hf.z; return PIN; }
  if (W.yy && !W.yy.done) { const q = yyPin(W.yy); PIN.unit = null; PIN.x = q.x; PIN.z = q.z; return PIN; }
  if (W.tr && !W.tr.done) { const q = trPin(W.tr, P); PIN.unit = null; PIN.x = q.x; PIN.z = q.z; return PIN; }
  if (W.kt && ktLive(W.kt)) {   // 救う波：寄せが組に届くまでは組の居る所、届いたら組に一番近い敵
    const c = W.kt.center(); let e = null, ed = 18;
    for (const u of W.g.units) { if (u.gone || outU(u)) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < ed) { ed = d; e = u; } }
    PIN.unit = e; PIN.x = e ? e.pos.x : c.x; PIN.z = e ? e.pos.z : c.z;
    return PIN;
  }
  if (K1251 && W.lead && W.lead.alive && !W.lead.gone && !outU(W.lead)) { PIN.unit = W.lead; PIN.x = W.lead.pos.x; PIN.z = W.lead.pos.z; return PIN; }
  for (const u of W.g.units) { if (u.gone || outU(u)) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; best = u; } }
  if (!best) return null;
  PIN.unit = best; PIN.x = best.pos.x; PIN.z = best.pos.z;
  return PIN;
}
// 波の中の別の任務（将を守れ・連れ帰れ・火を放て）が生きている間の行き先。頭上の▼（missionTarget）は前からこの印を読むが、
//   床の矢印・残りの m・小さな地図（goals5.js goalTarget・goal_sign.js）は前の任務の相手を指したままだった（1/02 稲生の絵：俵は 11m 先なのに右上は 100m）
const TASK = { x: 0, z: 0, unit: null, action: '', label: '', boss: false };
export function jikanTask(rt) {
  const w = rt?._k780j?.wave; if (!w || rt.over || !(w.nk && !w.nk.done || w.tr && !w.tr.done || w.hf && !w.hf.done || w.yy && !w.yy.done)) return null;
  const p = jikanPin(rt); if (!p) return null;
  TASK.x = p.x; TASK.z = p.z; TASK.unit = p.unit || null; return TASK;
}
// kaito 12/11（kaito_play_1211.md 19・okashii_1000_tokugawa の T154・T219・T251 根5）：逆寄せの間か（右上の札が前の任務のまま残らないよう hud_goals.js が読む）
export const jikanOn = (rt) => { const S = rt?._k780j; return !!S && !S.done && !rt.over && (!!S.wave || S.gap != null); };
export const jikanFrozen = (rt) => !!rt?._k780j && (!!rt._k780j.frozen && !rt._k780j.done || !!rt._k780j.frozenEnd);
