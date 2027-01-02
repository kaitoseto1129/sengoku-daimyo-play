import { REALCAP_Q } from './device_tier.js';
// ======================================================================
// 豊臣編　小牧の対陣（天正十二年三月十七日〜四月）。調べは docs/battle_refs/t03_komaki.md。
// 長久手（四月九日）は別の戦（b_t03b_nagakute.js）。AR の 2（kaito 11/3）：小牧と長久手を分ける。
// 11/4 jin（布陣の作り直し）：羽黒の戦いは、南（小牧山の方）から奥平信昌・榊原康政の先手が正面に、
//   酒井忠次の手が西から回り込んで退き道を断とうとし、森勢は北の犬山へ退いた（森 三千・徳川 五千＝およそ 3:5）。
// ①羽黒：森長可の陣の前で、南から寄せる奥平・榊原の先手を押し返す（二十秒後、西から酒井の手が横を突く）
// ②森長可の鶴丸の旗と共に、八幡林の北の犬山への道の口まで退く（追われる。森勢は主人公を待たずに退く）
//   退く時、母衣衆の野呂助左衛門・助三郎の父子が引き返して殿をし、討死する（家忠日記・長久手合戦記の言い伝え）
// ③四月の初めの夜・二重堀の砦（羽柴方の最前線。楽田の秀吉の本陣はその北の後ろ）：小牧山から夜討ちに来る徳川の手を、
//   二重の空堀の土橋と柵の切れ目で通さない。守将は日根野弘就、乱れを稲葉一鉄が鎮めた（武徳編年集成）。篝火の夜
// ④砦の兵と木戸を出て、堀の前の徳川の鉄砲組を追い払う。最後に楽田で池田恒興が三河への中入りを言い出す
// 羽黒の朝、家康はまだ清洲・秀吉はまだ大坂にいた（家康の小牧山入りは三月下旬、秀吉の楽田着陣は三月二十八日ごろ）。
//   二人の本陣は③の夜から置く（11/5 時代考証の見直し）
// 負け：本人が討たれる・夜討ちで木戸を破られる。連れた兵の損耗だけでは任務を失敗にしない。
// ③④では家康・信雄は南の小牧山の本陣、秀吉は北の楽田の本陣で、陣幕の中の床几に座り、旗本に守られ前に出ない（AR の 3・AV の 7）。
// 名のある将（森長可・奥平信昌・酒井忠次）は馬上で、旗本の組に囲まれる。行き先は金の▼一つで、段ごとに場所は固定。
// 旗は戦った家だけ：羽柴（秀吉の砦）・森（鶴丸）・徳川（奥平・榊原・酒井を含む）・信雄（本陣だけ）。
// 向き：北は −z。西（−x）が二重堀の砦、その北北東の後ろが楽田、南南西の奥が小牧山（実の地図どおり。11/5）。東（+x）が羽黒の八幡林、北（−z）が犬山。
//   羽黒は実は楽田の北だが、時の飛ぶ二つの場を一枚に並べるため東に置いた。間隔は縮めた復元。
// ======================================================================
import { askThen } from './b_opening.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('t03_komaki');   // K834 共通の倍（field_wide.js）
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { gauss, enemyGroup, allyGroup, wallLine, prewarmSteps } from './bhelp.js';
import { distToPolyline } from './world.js';
import { horiboriHeight, dobeiLine, yaguraGate, monomi, jingoya } from './castle_parts.js';
import { kagaribiBatch } from './props.js';
import { komakiyama, komakiyamaTick } from './t03_komaki/komakiyama.js';
import { KIT } from './b_nagashinojo.js';
import { sfx } from './audio.js';
import { withGuard } from './toyo_bot.js';
import { STAGES } from './stages.js';
import { flagTexture } from './textures.js';
import { reduceMotion } from './settings.js';
import { battleEventsStart } from './battle_events.js';
import { buildFieldworks } from './yasen_obstacles.js';
// 15分の段（kaito 11/8 夜）：段の中身は t03_komaki/ に
import * as Camp from './t03_komaki/camp.js';
import * as Council from './t03_komaki/council.js';
import * as Night from './t03_komaki/night.js';
import { mkPin } from './t03_komaki/monomi.js';
import { T03_DEPTH } from './t03_komaki/depth.js';

// 11/21 K516：英語の時だけ字の表を読む（i18n_komaki.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { headGroupTick } from './head_group.js';   // 11/21：本人の前に討てる組頭の小組
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { isTouch as TOUCH } from './touch.js';
import { FACTION, buildHorse, horseStyleFor } from './units.js';   // 11/28 K564：馬廻の先の作りの具足・馬の毛色の先の作り
if (isEn()) import('./i18n_komaki.js').then((m) => addEn(m.default)).catch(() => {});

// 時の飛ぶ所の短い暗転（11/8 二6・十二1：羽黒の松林から一瞬で夜の砦の中へ飛んだ）。動きを減らす設定ではすぐ替える
function blackCut(rt, mid, text) {
  if (typeof document === 'undefined') { mid(); return; }
  const still = reduceMotion();
  const d = document.createElement('div');
  // 任務や兵数の札も覆い、日が替わる前後の画面を重ねない。一時停止の幕（35）は操作できる位置に残す。
  d.style.cssText = `position:fixed;inset:0;background:#000;color:#ece4d2;display:grid;place-items:center;padding:24px;box-sizing:border-box;text-align:center;font-size:24px;line-height:1.6;opacity:0;pointer-events:none;z-index:34;transition:opacity ${still ? 0 : 0.6}s`;
  d.textContent = text; d.setAttribute('role', 'status');
  document.body.appendChild(d);
  requestAnimationFrame(() => { d.style.opacity = '1'; });
  const drop = () => { d.remove(); rt.cleanupTasks?.delete(drop); };
  rt.cleanupTasks?.add(drop);
  // 一時停止中は戦の時刻も止まる。実時間だけで幕を消すと、再開時の日替わりが丸見えになる。
  rt.after(still ? 0.1 : 0.9, () => {
    try { mid(); } catch (e) { console.error(e); }
    d.style.opacity = '0'; rt.after(1.4, drop);
  });
}

const XW = 158 * WD, ZN = -120 * WD, ZS = 120 * WD;                   // 見えない壁
const HEAD_GROUP = { names: ['榊原の組頭', '井伊の組頭', '酒井の組頭'], faction: 'tokugawa', look: { flag: 'tokugawa' }, active: (r) => r.flags.stage >= 2 && r.flags.stage <= 3 };
const ROAD = [[156 * WD, -8 * WD], [110 * WD, -10 * WD], [60 * WD, -22 * WD], [10 * WD, -26 * WD], [-40 * WD, -22 * WD], [-70 * WD, -18 * WD], [-156 * WD, -24 * WD]];
const HAGURO = { x: 110 * WD, z: -10 * WD };                     // 羽黒・八幡林の森長可の陣
const NROAD = [[110 * WD, -10 * WD], [106 * WD, -48 * WD], [98 * WD, -92 * WD], [94 * WD, -150 * WD]];   // 八幡林から北の犬山への道
// 11/19 クラウド持ち主（425秒の 874×402 の写真：「夜明けの道を南東へ進む」のに道が無く、列が平らな野原に散って歩いていた）：
//   羽黒の道から五条川の渡しを越え、岩崎城へ南東に下る道（中入りの列が通った岩崎・岡崎への道。形は略）
const SROAD = [[128 * WD, -9 * WD], [131 * WD, 12 * WD], [132 * WD, 30 * WD], [136 * WD, 54 * WD], [141 * WD, 76 * WD], [146 * WD, 96 * WD], [151 * WD, 124 * WD], [156 * WD, 158 * WD]];
const INU = { x: 98 * WD, z: -96 * WD };                         // 犬山への道の口（森勢の退く先）
const MORIJIN = { x: 124 * WD, z: -24 * WD };                    // 森長可の陣幕（夜半に張った陣。犬山への道の東の脇）
const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);   // 12/29 文句表の直し（小牧だけ）
const RAKUDA = { x: -40 * WD, z: -104 * WD };                    // 楽田の秀吉の本陣（砦の北北東のずっと後ろ。史実は二重堀からおよそ二 km）
const FORT = { x: -70 * WD, z: -18 * WD };                       // 二重堀の砦（羽柴方の砦でいちばん小牧山に近い最前線）
const GATE = { x: -70 * WD, z: -4 * WD };                        // 砦の南の木戸
const FIELD = { x: -70 * WD, z: 40 * WD };                       // 堀の前の野（徳川の鉄砲組が出る所）
const KOMAKI = { x: -104 * WD, z: 125 * WD };                    // 小牧山（砦の南南西・壁の外。遠景が切れる百五十以内へ縮尺を合わせる）
const HONJIN = { x: -100 * WD, z: 95 * WD };                     // 家康・信雄の本陣（小牧山の麓・壁の外）
const REAL_CAP = Math.min(236, REALCAP_Q || Infinity);   // ?realcap（device_tier.js）
// 11/29 08時 クラウド 小牧の持ち主（K564）：記憶の分からない・多い携帯（iPhone 16 Pro・iPad など MEM_BUDGET.real 無し）は予算が無く、
//   描かずの数え（--mobile・本人は動かず）で 60〜165秒に本物の兵が 300〜329。携帯は 250 を上限に、遠くで待つ組だけを同じ手で減らす（パソコンは今まで通り）
const TRIM_CAP = MEM_BUDGET.real || (TOUCH ? 250 : 0);
const K1212NL5 = typeof location === 'undefined' || !/[?&]k1212nl5=0(&|$)/.test(location.search);   // 予備の二将も読み込みで温める（?k1212nl5=0 で前）
const K1212KQ = typeof location === 'undefined' || !/[?&]k1212kq=0(&|$)/.test(location.search);   // 寄せ手の波を一コマ二人ずつ組む（wave）
const K1212WZ = typeof location === 'undefined' || !/[?&]k1212wz=0(&|$)/.test(location.search);   // 段2 の寄せ手の出所を堀の前の田へ寄せる（send）
const K1212FO = typeof location === 'undefined' || !/[?&]k1212fo=0(&|$)/.test(location.search);   // 段2 で本人が木戸の前の田に居る間は連れを柵の内に並べる
const K1212FL = typeof location === 'undefined' || !/[?&]k1212fl=0(&|$)/.test(location.search);   // 回り道の後の縦の列を攻めの間は横へ戻す
const K1212FW = typeof location === 'undefined' || !/[?&]k1212fw=0(&|$)/.test(location.search);   // 柵の内で並ぶ連れの兵を柵に沿って開く
const K1212FS = typeof location === 'undefined' || !/[?&]k1212fs=0(&|$)/.test(location.search);   // 深手の間の本人への刃を、組の元の倍より軽く（重くしない）
const K1212GP = typeof location === 'undefined' || !/[?&]k1212gp=0(&|$)/.test(location.search);   // 木戸の回り道で詰まった連れの兵を、二十秒は回り道へ戻さず木戸の口へ直に向かわせる
const K1212W2 = typeof location === 'undefined' || !/[?&]k1212w2=0(&|$)/.test(location.search);   // 段2 の二の手を一の手と一緒に出す
const K1212RW = typeof location === 'undefined' || !/[?&]k1212rw=0(&|$)/.test(location.search);   // 織田の将の具足の騎馬も読み込みで温める
const K1213SO = typeof location === 'undefined' || !/[?&]k1213so=0(&|$)/.test(location.search);   // 段3 の打出の組を堀を越えて敵が近ければ縦隊を解いて掛からせる
const K1219SO = typeof location === 'undefined' || !/[?&]k1219so=0(&|$)/.test(location.search);   // 段3 の打出の組の列の伸びを多めに許して駆けさせる
const K1219SP = typeof location === 'undefined' || !/[?&]k1219sp=0(&|$)/.test(location.search);   // 段3 の打出の組は遅れた兵を待たずに駆けて寄せる（共通の paceFree）
const K1219GQ = typeof location === 'undefined' || !/[?&]k1219gq=0(&|$)/.test(location.search);   // 段2 の木戸の印に着いて二十五 m 内に敵が三秒いなければ、七十五秒を待たずに引かせる
const K1225GW = typeof location === 'undefined' || !/[?&]k1225gw=0(&|$)/.test(location.search);   // 段2 の木戸の印に着いて二十五 m 内に敵が三秒いなければ、八秒の刻を待たずに次の新手を寄せ一言
const K1219SN = typeof location === 'undefined' || !/[?&]k1219sn=0(&|$)/.test(location.search);   // 段3 の打出の組は縦隊を解いた後、共通の隊の頭（ai.js）に持ち場を引き戻させない
const K1225H2 = !(typeof location !== 'undefined' && /[?&]k1225h2=0(&|$)/.test(location.search));
const K1219SW = typeof location === 'undefined' || !/[?&]k1219sw=0(&|$)/.test(location.search);   // 段3 の二の列は打出の組が田へ着くまで退かない（段も終わらない）
const K1219SF = typeof location === 'undefined' || !/[?&]k1219sf=0(&|$)/.test(location.search);   // 段3 の打出の組は縦隊を解いた後、一番近い鉄砲の者を的に指して駆け込む
const K1219SR = typeof location === 'undefined' || !/[?&]k1219sr=0(&|$)/.test(location.search);   // 段3 の後詰の槍は田から堀の際へ出て、打出の組へ逆に掛かる
const K1219SU = typeof location === 'undefined' || !/[?&]k1219su=0(&|$)/.test(location.search);   // 段3 の打出の組は土橋を渡り切って二秒で縦隊を解く（六秒待たない）
const K1219SB = typeof location === 'undefined' || !/[?&]k1219sb=0(&|$)/.test(location.search);   // 段3 の打出の組は木戸を出て四秒進まなければ縦隊を解く（土橋の上の止まり）
const K1219S6 = typeof location === 'undefined' || !/[?&]k1219s6=0(&|$)/.test(location.search);   // 段6 も命半分を切ったら近い敵の刃を軽くする（段3・8 と同じ）
const K1219FP = typeof location === 'undefined' || !/[?&]k1219fp=0(&|$)/.test(location.search);   // 足した羽柴の備（持ち場で待つ）を砦の柵の向こうへ歩かせない
const K1219MG = typeof location === 'undefined' || !/[?&]k1219mg=0(&|$)/.test(location.search);   // 段8 も徒と組み合う間は近い敵の鉄砲の一発を抑える
// 12/19 12時半 UTC 同（act bot --mobile 1200・1221 の453・439秒 倒れ：段7→8 の替わり目に徳川の備 6・丹羽氏重の手に囲まれ、命半分を切っても段7 は深手の軽めが無かった）→段7 も入れる
const K1219KH = typeof location === 'undefined' || !/[?&]k1219kh=0(&|$)/.test(location.search);   // 段5〜7 は小牧山の東の徳川の塊を持ち場で待たせる
const K1220FS = typeof location === 'undefined' || !/[?&]k1220fs=0(&|$)/.test(location.search);   // 深手の軽めを、真ん中が遠い組でも本人の六 m 内に兵が居れば入れる
const K1220G8 = typeof location === 'undefined' || !/[?&]k1220g8=0(&|$)/.test(location.search);   // 段8 は命八割から鉄砲の一発の止めを五割五分に
// 12/23 02時半 UTC クラウド 小牧の持ち主（act bot --mobile 0214 の三遊び＝842・852秒 達成・648秒 倒れ：⑧の後の続きの段『大手の口』で、本人が (197,118) に四十秒立ち、
//   八〜十一 m の城兵の鉄砲 13〜15・侍の打ち込みで命 100→0。続きの段は段8 のまま深手の軽めが入るが、命半分まで待つので間に合わなかった）→続きの段の間だけ、
//   深手の軽めを命六割から入れ、近い敵の鉄砲の一発の止めを四割に（数・寄せ・味方への刃は同じ）。?k1223mo=0 で前
const K1223S1 = typeof location === 'undefined' || !/[?&]k1223s1=0(&|$)/.test(location.search);   // 段1 も深手の軽め
const K1223CN = typeof location === 'undefined' || !/[?&]k1223cn=0(&|$)/.test(location.search);   // 段8 の壁の角の深手の間は刃をさらに軽く
const K1223MO = typeof location === 'undefined' || !/[?&]k1223mo=0(&|$)/.test(location.search);
const K1219S7 = typeof location === 'undefined' || !/[?&]k1219s7=0(&|$)/.test(location.search);
const K1224S45 = typeof location === 'undefined' || !/[?&]k1224s45=0(&|$)/.test(location.search);   // 段4・5 の夜道も深手の軽め
const K1219FA = typeof location === 'undefined' || !/[?&]k1219fa=0(&|$)/.test(location.search);   // 足した羽柴の備を遠景の大軍の中へ歩かせない
const K1219IP = typeof location === 'undefined' || !/[?&]k1219ip=0(&|$)/.test(location.search);   // ⑧の打って出た後、一度三十 m 内へ来たら道の印を出し直さない
const K1219FD = typeof location === 'undefined' || !/[?&]k1219fd=0(&|$)/.test(location.search);   // 段3 の田の印に着いた時、敵が二十 m 内に居なければ近い鉄砲の列を本人へ掛からせ一言
const K1212MC_OFF = typeof location !== 'undefined' && /[?&]k1212mc=0(&|$)/.test(location.search);   // 段3 の乱戦の間は鉄砲の本人への一発を抑える
// 11/29 09時 クラウド 小牧の持ち主（K564）：描かずの半秒ごとの数え（--mobile・act bot）で 25〜45秒に 250→257→250 を二秒半ごとに行き来。
//   上の外し（memTrim）が遠い布陣の備を頭一人まで減らすと、布陣の置き手（fujin_place.js placeRows）が空いたと見て取っておきの「羽柴の後備え」を七人ずつ
//   立て直し、次の外しでまた消す（作っては捨てるの回り）。置き手の空き（tRoom）を携帯だけ越前と同じ −12 にし、八十 m 内の備も上限の内に立てる（パソコンは今まで通り）
if (TOUCH && FUJIN.t03_komaki) FUJIN.t03_komaki.tRoom = -12;
// 五条川：羽黒の陣の南を東西に流れる。奥平の先手はこれを渡って突いた
const GOJO = [[162 * WD, 46 * WD], [132 * WD, 36 * WD], [104 * WD, 33 * WD], [74 * WD, 37 * WD], [50 * WD, 54 * WD], [34 * WD, 90 * WD], [26 * WD, 126 * WD]];
// 11/19 クラウド19（川の間近の見回り：五条川の水面が七点の折れ線のまま曲がり目で角の立った板に見えた・cloud-06）：
//   川の筋だけ角を二度削って丸める（チャイキン。点の数 7→26）。渡しや道の点（GOJO）はそのまま。
const GOJO_RIVER = [0, 1].reduce((pts) => [pts[0], ...pts.slice(0, -1).flatMap((p, i) => { const q = pts[i + 1];
  return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }), pts[pts.length - 1]], GOJO);
// 二重堀：柵の南に空堀を二筋。真ん中は土橋（木戸の前だけ渡れる）
const HORI = [[[FORT.x - 38, GATE.z + 7], [GATE.x - 5, GATE.z + 7]], [[GATE.x + 5, GATE.z + 7], [FORT.x + 38, GATE.z + 7]],
  [[FORT.x - 40, GATE.z + 14], [GATE.x - 5, GATE.z + 14]], [[GATE.x + 5, GATE.z + 14], [FORT.x + 40, GATE.z + 14]]].map((pts) => horiboriHeight(pts, { depth: 1.5, width: 4.2 }));
// 柵の内の篝火（夜討ちの夜に火を入れる）
// 楽田城（秀吉の本陣）：四方に堀と土塁の平城（楽田城跡・『尾張志』）。南の大手に櫓門、北西の隅に櫓。堀は大手の前だけ土橋
const RK = { x0: RAKUDA.x - 24, x1: RAKUDA.x + 24, z0: RAKUDA.z - 14, z1: RAKUDA.z + 24 };
const RHORI = [[[RK.x0 - 5, RK.z1 + 5], [RAKUDA.x - 4, RK.z1 + 5]], [[RAKUDA.x + 4, RK.z1 + 5], [RK.x1 + 5, RK.z1 + 5]],
  [[RK.x0 - 5, RK.z1 + 5], [RK.x0 - 5, RK.z0 - 6]], [[RK.x1 + 5, RK.z1 + 5], [RK.x1 + 5, RK.z0 - 6]],
  [[RK.x0 - 5, RK.z0 - 6], [RK.x1 + 5, RK.z0 - 6]]].map((pts) => horiboriHeight(pts, { depth: 1.6, width: 4.6 }));
// 遠くの軍勢（軽い作り・本物に替えない）：描く兵は百に足りなくても、三千対五千・楽田と小牧山の対陣の規模に見せる（十二の1）
function farArmy(rt, x, z, w, d, count, facing, flag, team, seed) {
  const A = rt.world.addDistantArmy({ x, z, w, d, count, facing, armor: team ? TOKU.armor : 0x2b2723, flagTex: flagTexture(flag), mon: flag, flag, seed, team, farFill: true, host: false, kind: 'mixed', flagRate: 0.15 });   // 11/8 八1：白い大きな幟が厚い板に見え、夜空に黒い板の切れ端のように浮いた。遠くの幟は少なく
  if (A && A.army) { A.army.team = team; A.army.noWake = true; }
  return A;
}
// 徳川方の将の旗（奥平は奥平の紋、榊原は「無」の字、酒井は片喰。物見が旗で見分ける）
const HOUSE = { '奥平信昌': 'okudaira', '榊原康政': 'sakakibara', '酒井忠次': 'katabami' };
const kitOf = (name) => { const k = Object.keys(HOUSE).find((n) => name && name.startsWith(n)); return k ? { ...TOKU, flag: HOUSE[k] } : TOKU; };
const KAGARI = [[FORT.x - 26, GATE.z - 3], [FORT.x - 12, GATE.z - 3], [GATE.x - 6, GATE.z - 3], [GATE.x + 6, GATE.z - 3], [FORT.x + 12, GATE.z - 3], [FORT.x + 26, GATE.z - 3], [FORT.x, GATE.z - 26]];
export const ARMOR = KIT.ARMOR;
export const TOKU = { armor: ARMOR.tokugawa, cloth: 0x5a4632, lace: 0x7a5a3a, flag: 'tokugawa' };
// 一つの家の旗を、組の全員に付ける（allyGroup の既定は織田の旗。羽柴方は家の旗を明かす）
export const fl = (list, flag) => list.map((s) => ({ ...s, o: { flag, ...(s.o || {}) } }));
export const dressT = (list, kit = TOKU) => list.map((s) => ({ ...s, o: { ...kit, ...(s.o || {}) } }));
export const foeKnot = (n = 9, kit = TOKU) => dressT([{ type: 'ashigaru', n: Math.ceil(n * 0.5), o: { flagScale: 1 } }, { type: 'ashigaru', n: Math.floor(n * 0.2) },
  { type: 'gun', n: Math.max(1, Math.floor(n * 0.15)) }, { type: 'samurai', n: Math.max(1, n - Math.ceil(n * 0.5) - Math.floor(n * 0.2) - Math.max(1, Math.floor(n * 0.15))) }], kit);
// 12/01 K738 iMac：毎コマ呼ばれるので、呼ぶ度に関数を作らず番号で数える（同じ答え）
export const live = (g) => { if (!g) return g; const us = g.units; for (let k = 0; k < us.length; k++) { const u = us[k]; if (u.alive && !u.gone) return true; } return false; };
export const aliveN = (g) => { if (!g) return 0; let n = 0; const us = g.units; for (let k = 0; k < us.length; k++) { const u = us[k]; if (u.alive && !u.gone) n++; } return n; };
// 生存者と抵抗する兵を分ける。逃げた兵や深手で戦を離れた兵を追って、田や渡しで詰まらない。
export const resistingN = (g) => {
  if (!g || g.routed || g.order === 'retreat' || g.order === 'flee') return 0;
  let n = 0;
  for (let i = 0; i < g.units.length; i++) {
    const u = g.units[i];
    if (u.alive && !u.gone && !u.fleeing && !u.woundOut) n++;
  }
  return n;
};
const drivenOffGroup = (g, total) => !g || g.routed || g.order === 'retreat' || g.order === 'flee' || resistingN(g) <= total * 0.35;
function retreatGunLine(g, total) {
  if (!live(g) || g.order === 'retreat' || !drivenOffGroup(g, total)) return;
  g.order = 'retreat'; g.dest = { x: g.center().x, z: ZS + 20 };
}
// 砦内からは木戸を通って退く。横陣のまま南へ直進して柵に掛からせない。
function withdrawGateWave(g) {
  if (!live(g) || g.order === 'retreat' || g.order === 'flee') return;
  const c = g.center();
  g.order = 'retreat'; g.noAI = true; g.stay = false;
  g.focus = null; g.commanderPush = null; g.path = null;
  g.aggro = 0; g.seekRange = 0; g.onArrive = null;
  for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
  if (c.z < GATE.z && c.z > GATE.z - 34 && Math.abs(c.x - GATE.x) < 34) {
    g.formation = 'column'; g.colW = 2; g.facing = 0;
    g.dest = { x: GATE.x, z: GATE.z - 8 };
    g.onArrive = (q) => {
      q.dest = { x: GATE.x, z: 22 * WD };
      q.onArrive = (r) => { r.dest = { x: GATE.x, z: ZS + 20 }; };
    };
  } else g.dest = { x: c.x, z: ZS + 20 };
}
// 本物の兵の数（壁の外の本陣は、描く数がほぼ要らないので数えない）
export const aliveReal = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && !u.isStruct && u.type !== 'porter' && !u.group?.honjin && !u.group?._fjR ? 1 : 0), 0);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// 本陣（床几の大将は陣幕の中に座る）の前を囲む旗本。動かず、討てない
function campGuard(rt, team, at, facing, name, flag, n, faction) {
  const mk = team ? enemyGroup : allyGroup;
  const list = [{ type: 'samurai', n: Math.round(n * 0.45), o: { keep: true } }, { type: 'ashigaru', n: Math.round(n * 0.35), o: { flagScale: 1, keep: true } }, { type: 'gun', n: Math.round(n * 0.2), o: { keep: true } }];
  const g = mk(rt, { name, anchor: { ...at }, facing, width: 10, formation: 'line', aggro: 3, seekRange: 6, order: 'hold', fixed: true, noRout: true, morale: 99, ...(faction ? { faction } : { fullStrength: true }) },
    team ? dressT(fl(list, flag)) : fl(list, flag));
  // 11/18 21:10 クラウド 小牧の持ち主：全力（all_out.js）が開戦十六秒で家康・信雄の旗本（討てない本陣）と秀吉の旗本を「かかれ」で寄せ、
  //   九十秒に討てない旗本四十二人が二重堀の木戸の前に来ていた（描かずの通し）。campGuard の印で全力・前線寄せの下知から外す
  //   stay：本人が斬り合う時の「迎えに出る」（ally_charge.js）からも外す（段3 の二百秒に家康の旗本三十一人が「かかれ」になっていた）
  g.honjin = true; g.campGuard = true; g.stay = true;
  for (const u of g.units) { u.invuln = true; u.noTarget = true; }
  return g;
}
// 名のある敵の将：馬上で、旗本（侍・足軽・鉄砲）の組に囲まれて、先手の後ろを進む。討てない
function foeGeneral(rt, name, at, n = 14) {
  const g = enemyGroup(rt, { faction: 'tokugawa', name: name + 'の旗本', anchor: { ...at }, facing: Math.PI, width: 5, formation: 'line', morale: 95, dmgMult: 0.4,
    order: 'hold', seekRange: 10, aggro: 6, speed: 3.4, noRout: true },
  dressT([{ type: 'busho', n: 1, o: { name, invuln: true, horse: true } }, { type: 'samurai', n: Math.round(n * 0.45), o: { keep: true } },
    { type: 'ashigaru', n: Math.round(n * 0.4), o: { flagScale: 1 } }, { type: 'gun', n: Math.max(1, n - Math.round(n * 0.45) - Math.round(n * 0.4)) }], kitOf(name)));
  g.leader = g.units.find((u) => u.name === name);
  rt.flags.waves.push(g);
  return g;
}
// 時が飛ぶ所：本人と連れた兵を次の持ち場のそばへ移す（無駄に歩かせない・AT の 10）
function warpTo(rt, x, z, heading, label) {
  // K667：遠い移しは勝手にせず、書いたボタンを押した時だけ（近ければ今まで通り）
  askThen(rt, x, z, label || '次の場所へ移る', () => warpToNow(rt, x, z, heading));
}
function warpToNow(rt, x, z, heading) {
  const P = rt.player.u, W = rt.world;
  const put = (u, dx, dz) => { u.pos.x = x + dx; u.pos.z = z + dz; u.pos.y = W.heightAt(u.pos.x, u.pos.z); u.target = null; u.moveTo = null; u.warpedOnce = true; if (u.vel) { u.vel.x = 0; u.vel.z = 0; } };
  put(P, 0, 0);
  if (rt.player.vel) { rt.player.vel.x = 0; rt.player.vel.z = 0; }
  rt.player.lock = null;
  // heading は向く先の点 {x,z}（カメラと体をその点へ向ける）
  if (heading != null) { const h = Math.atan2(heading.x - x, heading.z - z); rt.player.yaw = P.heading = h; rt.player.camYawOff = 0; }
  // 11/19 07:20 クラウド 小牧の持ち主：組は世界の南（z-）へ並べていたので、北へ向く軍議の移しでは組が本人と床几の間に立ち、行き先を塞いだ。
  //   向く先の後ろ（本人の背）へ六人ずつの列で並べる
  const h = heading != null ? Math.atan2(heading.x - x, heading.z - z) : 0, fx = Math.sin(h), fz = Math.cos(h);
  const at = (side, back) => [side * fz - back * fx, -side * fx - back * fz];
  let i = 0;
  for (const g of [...(rt.squadGroups || []), rt.flags.men]) if (g && g.units) {
    for (const u of g.units) if (u.alive && !u.isPlayer) { const [dx, dz] = at(-4 + (i % 6) * 1.6, 3 + Math.floor(i / 6) * 1.5); put(u, dx, dz); i++; }
    const [ax, az] = at(0, 4); g.anchor = { x: x + ax, z: z + az };
  }
}

// 家康・信雄の本陣（AR の 3）：金扇の馬印のまわりに旗本・馬廻の侍と足軽・鉄砲。動かず、前に出ない。討てない
export function ieyasuHonjin(rt, at, facing) {
  const o = { faction: 'tokugawa', facing, width: 9, formation: 'line', aggro: 3, seekRange: 6, order: 'hold', fixed: true, noRout: true, morale: 99 };
  const ie = enemyGroup(rt, { ...o, name: '徳川家康の旗本', anchor: { x: at.x, z: at.z } },
    dressT([{ type: 'busho', n: 1, o: { name: '徳川家康', invuln: true, horse: true } }, { type: 'samurai', n: 18, o: { keep: true } },
      { type: 'ashigaru', n: 14, o: { flagScale: 1 } }, { type: 'gun', n: 6 }]));
  const nb = enemyGroup(rt, { ...o, faction: 'nobukatsu', name: '織田信雄の旗本', anchor: { x: at.x + 16, z: at.z + 4 }, width: 6 },
    [{ type: 'busho', n: 1, o: { name: '織田信雄', invuln: true, horse: true, flag: 'nobukatsu' } }, { type: 'samurai', n: 8, o: { flag: 'nobukatsu', keep: true } }, { type: 'ashigaru', n: 6, o: { flag: 'nobukatsu', flagScale: 1 } }]);
  for (const g of [ie, nb]) { g.honjin = true; g.campGuard = true; g.stay = true; for (const u of g.units) { u.invuln = true; u.noTarget = true; } }
  return [ie, nb];
}
const K1224MW = typeof location === 'undefined' || !/[?&]k1224mw=0(&|$)/.test(location.search);   // 壁の外の本人の連れも一コマ 0.2 m ずつ寄せる
// 壁の十五 m 内へ収める（待つ備・見えない所へずらす新手の出所。def と world の両方で使う）
const inWalls15 = (p) => (p && (Math.abs(p.x) > XW - 15 || p.z > ZS - 15 || p.z < ZN + 15) ? { ...p, x: Math.max(-XW + 15, Math.min(XW - 15, p.x)), z: Math.max(ZN + 15, Math.min(ZS - 15, p.z)) } : p);
// 見えない壁：本陣（壁の外）の兵だけは外に置いたまま
const K1224G1 = !(typeof location !== 'undefined' && /[?&]k1224g1=0(&|$)/.test(location.search));   // 12/24 クラウド：段1 の深手の間も鉄砲の一発の止め
const K1224NF = !(typeof location !== 'undefined' && /[?&]k1224nf=0(&|$)/.test(location.search));   // 12/24 クラウド：夜の間 待たせた徳川の組は撃たない
const K1224L7 = !(typeof location !== 'undefined' && /[?&]k1224l7=0(&|$)/.test(location.search));   // 12/24 クラウド：段3・8 は命七割で深手の軽めに入る
const K1224II = !(typeof location !== 'undefined' && /[?&]k1224ii=0(&|$)/.test(location.search));   // 12/24 クラウド：夜の間 井伊の後備えは渡しから離して待たせる
const K1224IL = !(typeof location !== 'undefined' && /[?&]k1224il=0(&|$)/.test(location.search));
const K1226G2 = !(typeof location !== 'undefined' && /[?&]k1226g2=0(&|$)/.test(location.search));   // 12/26 クラウド：段2 の木戸の寄せ手を引かせるのは本人の二人討ちの後（百四十秒で前のとおり）
const K1226GK = !(typeof location !== 'undefined' && /[?&]k1226gk=0(&|$)/.test(location.search));   // 12/26 クラウド：段2 の木戸の寄せ手を上限で二人に削らない（capKeep）
const K1226S2 = !(typeof location !== 'undefined' && /[?&]k1226s2=0(&|$)/.test(location.search));   // 12/26 クラウド：段2 は本人が二人討つまで寄せ手への本人でない刃を三割五分に
// 12/30 クラウド aimi（K1756-101）：田の鉄砲組・二の列・打出の組が、一コマ二人ずつの呼びの度に本物の兵の上限（150）で削られ、書いた 18・10・16 人のうち
//   二人だけで出る回がほとんどだった（描かずの記録）→寄せ手の波と同じ共通の capKeep・capKeepWait で書いた人数まで出す。夜へは黒い幕を下ろさず、六秒で暮れさせる。?k1756km=0 で前
const K1756KM = !(typeof location !== 'undefined' && /[?&]k1756km=0(&|$)/.test(location.search));
const kmKeep = (n) => (K1756KM ? { capKeep: n, capKeepWait: true } : {});
//   出た後も、待つ組の間引き（tedoMemCap・memTrim）と遠い組の眠らせが 80〜110m 先の控えの列を二人まで外していた→段の相手の組は外さない（代わりに外れるのは任務の外の遠い備）
const kmHold = (g) => { if (g && K1756KM) { g.noMemCut = true; g.noSleepFar = true; g._rfNoSleep = true; } return g; };
const K1226S3 = !(typeof location !== 'undefined' && /[?&]k1226s3=0(&|$)/.test(location.search));   // 12/26 クラウド：段3 は本人が二人討つまで田の鉄砲組への味方の刃を三割五分に
const K1226S8 = !(typeof location !== 'undefined' && /[?&]k1226s8=0(&|$)/.test(location.search));   // 12/26 クラウド：段8 は待たせた徳川の組を岩崎の道から離し、兵は持ち場から二十二 m より先へ追わない   // 12/24 クラウド：夜の間 待たせた組の兵は持ち場から二十二 m より先へ追わない
const K1225IR = !(typeof location !== 'undefined' && /[?&]k1225ir=0(&|$)/.test(location.search));   // 12/25 クラウド：夜の間 二十二 m より外の待たせた兵は要の所へ歩いて帰る
// 12/25 10時半 UTC クラウド 小牧の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：
//   共通の despawn は画面の中の敵だけを「退く者」に回して走らせ、味方（徳川方の本人の連れ・新手・置き場の備）は画面の中でもその場で外していた。
//   この戦の掃除（壁の外・遅れ・立ち尽くし・遠い味方の間引き）が外す味方は、画面の外か、霧の果て（九十 m より手前なら九十 m）より先の時だけにする（画面の中なら次の見回りまで残す）。?k1225vd=0 で前
const K1225VD = !(typeof location !== 'undefined' && /[?&]k1225vd=0(&|$)/.test(location.search));
let _vdFar = 90;   // 霧の果て（毎コマ update で写す）。近づく試しで霧 140m の手前・カメラ百 m 前後の味方が間引かれていた
export const seenAlly = (u) => K1225VD && u.team !== 1 && !!u.mesh && !u.offscreen && (u.camD ?? 999) < _vdFar;
export function walls(rt, xw, zn, zs, cull = false) {
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.group?.honjin) continue;
    // 11/18 クラウド act bot（256秒）：段の切り替わりの間に壁の外 z=127 へ流れた味方の新手が、ここで一息に 7m 戻された。
    //   三 m より外へ出た味方（本人と連れた兵は除く）は戻さずに去らせる
    if (cull && u.team === 0 && !u.isPlayer && u.group !== rt.flags.men && !seenAlly(u) && (u.pos.z > zs + 3 || u.pos.z < zn - 3 || Math.abs(u.pos.x) > xw + 3)) { try { rt.army.despawn(u); continue; } catch (e) { /* 消せなければ戻す */ } }
    // 11/28 08:30 UTC クラウド 小牧の持ち主（act bot 571・588秒：織田信雄の備 1・2 の兵が壁の外 z=159 から 120 へ一息に三十九 m 飛んだ 6〜24回）：
    //   三 m より外へ出た敵は一息に戻さず、一コマ 0.2 m（歩く速さ）ずつ壁へ寄せる（壁の外は見えない所。飛ぶ絵を出さない）
    // 12/24 02時半 UTC クラウド 小牧の持ち主（act bot --mobile 0204 の256秒★「加勢の足軽（本人の連れ）が (34,-247) から (34,-192) へ一息に五十五 m 飛んだ」2回）：
    //   本人の連れは上の去らせから外してあるので、北の壁の外から下の行で壁へ一息に戻されていた→連れも敵と同じく一コマ 0.2 m ずつ壁へ寄せる。?k1224mw=0 で前
    if ((u.team === 1 || (K1224MW && u.group === rt.flags.men && !u.isPlayer)) && (u.pos.z > zs + 3 || u.pos.z < zn - 3 || Math.abs(u.pos.x) > xw + 3)) {
      // 12/05 16時 UTC クラウド 小牧の持ち主（⑥悪い所2 act bot 448・472・504秒 ★「兵が戦場の外に出た」(148〜157,177)）：
      //   ⑧で崩れた岩崎の兵は一人ずつ逃げ（u.fleeing）、駆ける足が一コマ0.2m の寄せより速く、壁の外の岩崎城の裏から戦場の端を越えた。
      //   追手が二十五 m 内にいると共通の「逃げ切り」も外さない。壁の外へ逃げた名の無い兵は、見えない所なのでここで去らせる
      if (u.team === 1 && u.fleeing && !u.name && !u.isPlayer) { try { rt.army.despawn(u); continue; } catch (e) { /* 消せなければ寄せる */ } }
      const st = 0.2;
      if (u.pos.x > xw) u.pos.x = Math.max(xw, u.pos.x - st); else if (u.pos.x < -xw) u.pos.x = Math.min(-xw, u.pos.x + st);
      if (u.pos.z > zs) u.pos.z = Math.max(zs, u.pos.z - st); else if (u.pos.z < zn) u.pos.z = Math.min(zn, u.pos.z + st);
      continue;
    }
    if (u.pos.x > xw) u.pos.x = xw; else if (u.pos.x < -xw) u.pos.x = -xw;
    if (u.pos.z > zs) u.pos.z = zs; else if (u.pos.z < zn) u.pos.z = zn;
  }
}

// 二重堀の砦の土塁（芝手）：柵の下に芝付きの土手（秀吉の書状「芝手を築き柵を付けよ」）。木戸の土橋の口だけ切る
const DL = FORT.x - 34, DR = FORT.x + 34;
function dorui(x, z) {
  if (x < DL - 4.6 || x > DR + 4.6 || z < GATE.z - 34 || z > GATE.z + 3.6) return 0;
  // 11/8 八3：土塁の肩が板の縁のように切れて見えた。裾をなだらかに（芝手の土手）
  const bank = (d) => { const k = Math.max(0, 1 - Math.abs(d) / 3.6); return k * k * (3 - 2 * k); };
  const gap = Math.min(1, Math.max(0, (Math.abs(x - GATE.x) - 4) / 2));
  const front = bank(z - (GATE.z - 1)) * gap * Math.min(1, Math.max(0, (x - DL + 3.6) / 3.6), Math.max(0, (DR + 3.6 - x) / 3.6));
  const side = Math.max(bank(x - (DL - 1)), bank(x - (DR + 1))) * Math.min(1, Math.max(0, (GATE.z + 3.6 - z) / 3.6), Math.max(0, (z - GATE.z + 34) / 3.6));
  return 1.1 * Math.max(front, side);
}
function height(x, z) {
  // 尾張北部の平らな田と低い丘。羽黒は東の林の高み、小牧山は南の壁の外に独りで立つ山
  const ux = x / WD, uz = z / WD;   // K834 広い戦場：自然の起伏は前の座標で測って引き伸ばす
  let h = 1.2 * Math.sin(ux * 0.02 + 0.4) * Math.cos(uz * 0.017 - 0.3) + 0.6 * Math.sin(ux * 0.06 - uz * 0.05);
  h += 4 * gauss(ux, uz, 130, -40, 2200);                    // 八幡林の高み
  h += 2 * gauss(ux, uz, RAKUDA.x / WD, RAKUDA.z / WD, 700);           // 楽田城の小高い所
  h += 3 * gauss(ux, uz, FORT.x / WD - 8, FORT.z / WD - 14, 900);      // 砦の小高い所
  h += 30 * gauss(ux, uz, KOMAKI.x / WD, KOMAKI.z / WD, 1500);         // 小牧山（高さ八十六 m の独立した山を縮めて）
  const r = Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, NROAD), distToPolyline(x, z, SROAD));
  if (r < 6) h *= 0.7 + r * 0.05;
  if (Math.abs(x - FORT.x) < 44 && z > GATE.z + 2 && z < GATE.z + 19) for (const d of HORI) h += d(x, z);
  h += dorui(x, z);
  if (x > RK.x0 - 12 && x < RK.x1 + 12 && z < RK.z1 + 12) for (const d of RHORI) h += d(x, z);
  return h;
}

// 15分の七段（kaito 11/8 夜 docs/toyo15_plan_1108.md）：①陣の厚み ②柵越しの小競り合い ③堀の前の鉄砲組 ④軍議 ⑤中入りの支度 ⑥夜の出陣と斥候戦 ⑦夜明けの知らせ
const K1211KM = !(typeof location !== 'undefined' && /[?&]k1211km=0(&|$)/.test(location.search));   // 12/11 クラウドわ：木戸の守りは本人が戦ってから引かせる
const STAGE_TEXT = ['',
  '楽田の本陣から二重堀の砦の物見櫓へ下る',
  '二重堀の砦の柵の切れ目を守る',
  '堀の前の田へ出て、徳川の鉄砲組を追い払う',
  '楽田の本陣の軍議へ戻る',
  '森長可の陣へ中入りの下知を届ける',
  '森勢の列と五条川の渡しへ出る',
  '五条川を越え、夜明けの道を南東へ進む',
  '岩崎城から打って出た丹羽の手を、道で払う'];   // K652②（11/25 Sanae）
const COUNCIL = { x: RAKUDA.x + 6, z: RK.z1 + 9 };   // 楽田城の大手門の前の床几（軍議。城の中へ入らずに済む）
const PIN_NAMES = ['', '二重堀の物見櫓', '二重堀の木戸', '堀の前の田', '楽田の本陣', '森長可の陣', '五条川の渡し', '五条川の南東の道', '岩崎城の前の道'];
// 到着後も報告や守備が続く。共通の頭上印の六 m 以内で消す判定にも、常時表示を伝える。
const PIN = { x: 0, z: 0, r: 8, hide: 6, hideDistance: 0, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

function followMen(rt) {
  const g = rt.flags.men, P = rt.player.u.pos;
  if (!live(g)) return;
  // 11/19 07:55 クラウド 小牧の持ち主：軍議の間は床几の手前で待つ（council.js holdAtCouncil が持ち場を決める）
  if (rt.flags.cnHold) return;
  // 12/12 17時 UTC クラウド 小牧の持ち主（act bot --mobile 1704 の2遊びとも151秒★★「加勢の足軽 17人が木戸の内 (-84,-10) で一点に重なる・号令 path・行き先30m」）：
  //   段2 で本人が木戸から打って出て堀の前の田（木戸の南 四十 m 内）で寄せ手と斬り合うと、十七人が二列で木戸の口を抜ける回り道を引き、狭い口で詰まった。
  //   段2 の間は本人が木戸の前の田に居る限り、組は柵の内に柵に沿って並び柵越しに助ける（下の脇の柵の並びと同じ）。?k1212fo=0 で前
  const c1 = g.center(), inF1 = c1.z < GATE.z && c1.z > GATE.z - 34 && Math.abs(c1.x - GATE.x) < 34;
  const frontHold = K1212FO && rt.flags.stage === 2 && inF1 && P.z >= GATE.z - 1 && P.z <= GATE.z + 40 && Math.abs(P.x - GATE.x) < 36 && Math.hypot(P.x - GATE.x, P.z - GATE.z) >= 10;
  if (frontHold) {
    if (g.komakiGatePath) { g.komakiGatePath = false; g.path = null; g._gpMark = null; g.onArrive = null; }
    g.formation = 'line'; g.roadColumn = false; g.followColumnRoad = false;
    g.anchor.x = Math.max(GATE.x - 28, Math.min(GATE.x + 28, P.x)); g.anchor.z = GATE.z - 7;
    g.order = 'attack'; g.dest = null; g._mvMark = null;
    g._kmFenceW = g._kmFenceW ?? g.width; g.width = 14; g.seekRange = 5;
    return;
  }
  if (g.komakiGatePath) {
    // 11/17 クラウドえ act bot：北の回り道の途中 (-40,-4) で十五人が一点に重なり止まった（431秒）→十秒ほぼ動かなければ追従へ戻す
    const q = g.center(), m = g._gpMark;
    if (!m || Math.hypot(q.x - m.x, q.z - m.z) > 2) g._gpMark = { x: q.x, z: q.z, t: 0 };
    else if ((m.t += 0.5) >= 10) { g.komakiGatePath = false; g.path = null; g._gpMark = null; g.formation = 'line'; g.order = 'move'; g.dest = { x: rt.player.u.pos.x + 2, z: rt.player.u.pos.z + 2 }; g.speed = 4.2; if (K1212GP) g._gpCool = rt.t + 20; }
    if (g.komakiGatePath) return;
  }
  // 12/12 13時 UTC クラウド 小牧の持ち主（K582・act bot 1203 の196秒★★『加勢の足軽』17人が砦の柵の内 (-88,-9) で一点に重なり止まる・号令 path）：
  //   上の十秒の詰まりで回り道を解いても、次の0.5秒に下の「砦の内と外」の判定がまた同じ回り道を引き、詰まり→解く→引くを繰り返していた。
  //   解いた後の二十秒は回り道へ戻さず、組が砦の内で本人が外なら木戸の口（土橋の外）へ直に向かわせる（柵へ真っ直ぐ寄らない）。?k1212gp=0 で前
  if (K1212GP && g._gpCool > rt.t) {
    const c0 = g.center(), inF = c0.z < GATE.z && c0.z > GATE.z - 34 && Math.abs(c0.x - GATE.x) < 34;
    if (inF && !(P.z < GATE.z && P.z > GATE.z - 34 && Math.abs(P.x - GATE.x) < 34)) {
      g.formation = 'column'; g.colW = 2; g.order = 'move'; g.dest = Math.abs(c0.x - GATE.x) > 6 && c0.z > GATE.z - 10 ? { x: GATE.x, z: GATE.z - 12 } : { x: GATE.x, z: GATE.z + 14 }; g.speed = 4.2;
      return;
    }
  }
  // 11/18 クラウド持ち主 act bot（402秒）：森長可の陣へ下知を届ける道で、加勢の足軽の一人が (-23,-25) に引っかかり二十秒動かなかった（組の真ん中は動くので組の見張りに掛からない）。
  //   追う号令（move）の間に本人から三十五 m より遠く、八秒ほぼ動かない一人は去らせる（遅れた者は道で抜けたとみなす）
  for (const u of [...g.units]) {
    if (!u.alive || u.gone || u.isPlayer) continue;
    const m = u._kmStill;
    if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { u._kmStill = { x: u.pos.x, z: u.pos.z, t: 0 }; continue; }
    if ((m.t += 0.5) >= 8 && g.order === 'move' && !rt.flags.holdPlayer && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 35 && !seenAlly(u)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
  }
  if (!live(g)) return;
  const c = g.center();
  const inFort = (p) => p.z < GATE.z && p.z > GATE.z - 34 && Math.abs(p.x - GATE.x) < 34;
  const out = P.z > GATE.z + 4 && inFort(c);
  const back = inFort(P) && c.z > GATE.z + 4;
  // 東西の柵の外へ寄り道した主人公も追う。横へ直進すると柵際で全員が止まる。
  const beside = (p) => p.z <= GATE.z + 4 && Math.abs(p.x - GATE.x) >= 34;
  const rear = inFort(c) && beside(P) || inFort(P) && beside(c);
  if ((out || back || rear) && !(K1212GP && g._gpCool > rt.t)) {
    // 主人公の右脇への直線追従では柵に突き当たる。木戸と二重堀の土橋を二列で渡り切ってから追従へ戻す。
    const north = [GATE.x, GATE.z - 24], south = [GATE.x, GATE.z + 30];
    g.komakiGatePath = true;
    g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
    g.order = 'path'; g.dest = null;
    // 横からの出入りは北の開いた背面へ回り、柵の端より北で横へ曲がる。
    const rearZ = GATE.z - 40;
    g.path = rear ? [[c.x, rearZ], [P.x, rearZ], [P.x, P.z]] : out ? [north, south] : [south, north]; g.pathIdx = 0;
    // 12/12 22時 UTC クラウド 小牧の持ち主（天王寺の関所の描かずの跡：段3 の頭、本人と組は木戸の口 (-111,-1) に居たのに、組は木戸の北二十四 m へ一度戻ってから
    //   出る回り道を引き、後ろから来る打出の組と同じ口の筋で詰まって三十秒ほど本人の三十 m 後ろに止まった。本人は田で一人で斬り合った）→
    //   組の真ん中が既に木戸の口（木戸の十二 m 内・左右八 m 内）なら北へ戻らず真っ直ぐ南へ出る。?k1212gm=0 で前
    if (K1212GM && !rear && Math.abs(c.x - GATE.x) < 8 && Math.abs(c.z - GATE.z) < 12) g.path = out ? [south] : [north];
    g.onArrive = (q) => {
      q.komakiGatePath = false; q.path = null; q.formation = 'line'; q.order = 'attack'; q.seekRange = 14;
    };
    g.speed = 4.2;
    return;
  }
  // 12/12 13時 UTC クラウド 小牧の持ち主（act bot 1253・1258 の146秒★★「加勢の足軽 16〜17人が柵の内 (-85,-9) で一点に重なり止まる」）：
  //   本人が木戸の脇の柵の外（柵から八 m 内・木戸から十 m より離れた所）で寄せ手と斬り合うと、上の回り道（柵から四 m より外）にも下の木戸の守りにも掛からず、
  //   連れの兵は本人へ真っ直ぐ向かって柵の内に詰まった→その間は柵の内の本人の真向かいに並べる（柵越しに鉄砲で助ける）。?k1212gp=0 で前
  const sideFence = K1212GP && P.z >= GATE.z - 1 && P.z <= GATE.z + 8 && Math.abs(P.x - GATE.x) < 36;
  if (rt.flags.stage === 2 && inFort(c) && sideFence && Math.hypot(P.x - GATE.x, P.z - GATE.z) >= 10) {
    g.anchor.x = Math.max(GATE.x - 28, Math.min(GATE.x + 28, P.x)); g.anchor.z = GATE.z - 7;
    g.order = 'attack'; g.dest = null; g.seekRange = 14; g._mvMark = null;
    // 12/12 14:35 UTC クラウド 小牧の持ち主（act bot 1415 の151秒★「加勢の足軽 17人が (-86,-11) で一点に重なる」・号令 attack・持ち場 17）：
    //   幅五 m の組が柵越しの寄せ手（十四 m 内）へ押し寄せ、柵の内で重なった→この間は柵に沿って幅十四 m に開き、柵越しの敵へ寄らない（鉄砲は柵越しに撃つ）。?k1212fw=0 で前
    if (K1212FW) { g._kmFenceW = g._kmFenceW ?? g.width; g.width = 14; g.formation = 'line'; g.seekRange = 5; }
    return;
  }
  if (g._kmFenceW != null) { g.width = g._kmFenceW; g._kmFenceW = null; }
  // 12/12 17時 UTC クラウド 小牧の持ち主（act bot --mobile 1653 の151秒★「加勢の足軽 17人が (-83,-11) で一点に重なる・号令 attack・行き先2m・持ち場 17」）：
  //   上の回り道（K1212GP の木戸の口へ）で組を二列の縦（column・colW 2）にしたまま、下の木戸の守り・本人の脇の攻めの号令へ移り、十七人が二 m 幅の持ち場に詰まった。
  //   攻めの号令に替える所では横の列（line）へ戻す（数・強さ・持ち場の元は同じ）。?k1212fl=0 で前
  if (K1212FL && !g.komakiGatePath && !(g._gpCool > rt.t) && g.formation === 'column') { g.formation = 'line'; g.roadColumn = false; g.followColumnRoad = false; }
  if (rt.flags.stage === 2 && inFort(c) && Math.hypot(P.x - GATE.x, P.z - GATE.z) < 10) {
    // 木戸を守る間は柵の内側に並ぶ。右脇の追従先を柵の外に置いたまま移動命令を続けない。
    g.anchor.x = GATE.x; g.anchor.z = GATE.z - 8;
    g.order = 'attack'; g.dest = null; g.seekRange = 14;
    // 12/12 23時 UTC クラウド 小牧の持ち主（act bot 1923 の186秒★「加勢の足軽 17人が砦の柵の内 (-85,-12) で重なり止まる・号令 attack・行き先11m」＝この木戸の守りの持ち場 (GATE.x, GATE.z-8) そのもの）：
    //   上の柵の脇の並び（K1212FW）で開いた幅を戻した後、幅五 m のまま十七人が木戸の真後ろの一点に寄っていた→木戸を守る間も柵に沿って幅十四 m の横の列に開く。?k1212gw=0 で前
    if (K1212GW) { g._kmFenceW = g._kmFenceW ?? g.width; g.width = 14; g.formation = 'line'; g.roadColumn = false; g.followColumnRoad = false; }
    return;
  }
  if (Math.hypot(c.x - P.x, c.z - P.z) > 8) {
    // 11/18 クラウドつ act bot：五条川の南 (83,73) の手前十 m で加勢の足軽が二十秒動かなかった（573秒）→
    // 八秒ほぼ動かなければ主人公の反対の脇へ回し、さらに八秒動かなければその場で構えて追従の動きを止める
    const m = g._mvMark;
    if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 1.5) g._mvMark = { x: c.x, z: c.z, t: 0 };
    else m.t += 0.5;
    const st = g._mvMark.t;
    if (st >= 16) { g.order = 'attack'; g.dest = null; g.seekRange = 14; if (K1212GP) { g.anchor.x = c.x; g.anchor.z = c.z; } if (st >= 24) g._mvMark = null; return; }
    const s = st >= 8 ? -2 : 2;
    const wasMove = g.order === 'move' && !!g.dest;
    g.order = 'move'; g.dest = { x: P.x + s, z: P.z + s }; g.speed = 4.2;
    // 12/12 22時 UTC クラウド 小牧の持ち主（描かずの跡：段1 で本人が走る間、組は四十秒で十 m しか進まなかった）：行き先を半秒ごとに本人へ付け直すと、
    //   共通の合図（army_signals.js groupSignal）が三 m 越えの行き先の替わりを新しい下知とみなし、毎回〇・九五秒の「合図待ち」を掛け直して組が足踏みし続けた。
    //   追う号令の続きの付け直しは合図を掛け直さない（初めの一度だけ合図を待つ）。?k1212sg=0 で前
    if (K1212SG && wasMove) { g.signalDest = true; g.signalDestX = g.dest.x; g.signalDestZ = g.dest.z; }
  } else {
    g.order = 'attack'; g.seekRange = 14; g._mvMark = null;
    // 12/12 13時 UTC クラウド 小牧の持ち主（act bot 1253 の146秒★★「加勢の足軽 17人が砦の柵の内 (-85,-9) で一点に重なり止まる・号令 attack・行き先9m・持ち場 17」）：
    //   本人の脇（八 m 内）に着いて攻めの号令に替えても、持ち場の元（anchor）は前に付けた所（柵の向こう）のままで、十七人が柵越しの持ち場へ寄り一点に詰まった。
    //   本人の脇に着いたら持ち場の元を今の組の真ん中に置き直す（数・強さ・号令は同じ）。?k1212gp=0 で前
    if (K1212GP && g.anchor && Math.hypot(g.anchor.x - c.x, g.anchor.z - c.z) > 6) { g.anchor.x = c.x; g.anchor.z = c.z; }
  }
}

const K1212GM = !(typeof location !== 'undefined' && /[?&]k1212gm=0\b/.test(location.search));
const K1212SG = !(typeof location !== 'undefined' && /[?&]k1212sg=0\b/.test(location.search));
const K1212GQ = !(typeof location !== 'undefined' && /[?&]k1212gq=0\b/.test(location.search));   // ③で柵の内から出る時は木戸の口を指す
const K1225KG = !(typeof location !== 'undefined' && /[?&]k1225kg=0\b/.test(location.search));   // 段2 本人が二人討つまで砦の兵の刃を三割に（K1497）
const K1213FS = !(typeof location !== 'undefined' && /[?&]k1213fs=0\b/.test(location.search));   // 夜討ちの間は砦の兵の刃を軽く（木戸の槍合わせを保つ）
const K1212GW = !(typeof location !== 'undefined' && /[?&]k1212gw=0\b/.test(location.search));   // 木戸を守る間の連れの兵を柵に沿って開く
const t03_komaki = {
  // 11/28 クラウド 小牧の持ち主（K564 iPhone 高の描く回数）：200秒の乱戦で 287〜292 回（線 280 越え）→動かない柵・陣小屋・篝の台を広い升で束ねる（諏訪原・高遠と同じ手）
  staticBatchCell: 64, staticBatchMinN: 3,
  // 12/12 13時 UTC クラウド 小牧の持ち主（act bot --mobile 1253〜1319 の5遊びで倒れ4：段3 の田・⑧の城の道で、命が半分を切っても足軽20・侍24〜28 の一太刀が続き十秒余りで倒れた）：
  //   深手の間の軽い倍（fieldSoft）を組に掛けても、共通の一太刀の床（player_hurt：倍は半分まで）が打ち消していた→段3 と⑧で命が半分を切った間だけ、軽くした組の床を三割まで下げる（長久手の③と同じ口・floorGmMin）。?k1212fs=0 で前
  floorGmMin: (rt) => { const P = rt.player?.u, st = rt.flags?.stage; return K1212FS && P && (st === 3 || st === 8) && P.hp < P.maxHp * 0.5 ? 0.3 : 0.5; },
  stackAllAttack: true,   // 11/18 レ三：長久手と同じ。狙い無しで重なる attack 組を渦に散らす（11/17 榊原康政の手10人が一点に重なった）
  quietArmyCalls: true,   // 11/17 K358 iMac n-k15：中央の「味方が総崩れ」「敵が横から回り込む」「味方が追撃に移った」を出さない（場面が変わって味方の数が落ちた時に崩れと出た・字の札は出さない決まり）
  flagEra: { sakakibara: '榊原の日輪無' }, // 東博の康政像の日輪と無（当日の使用は復元）
  spawn: { x: RAKUDA.x - 4, z: RK.z1 + 8, heading: 0 },   // 楽田城の大手門の前（秀吉の本陣の下知を受けて出る）
  // K474（11/30 kaito2 毎時二）：自動の進軍の道が楽田城の後ろの見えない壁（ZN=-120）の外 z=-133 へ引かれ、walls(cull) が列の十八人を二秒で消し、本人だけ壁へ戻されていた。
  //   壁の内で、楽田城の東の脇から大手門の前へ進む道を書く（城の囲い RK は x-64〜-16）
  marchIn: { road: [[14 * WD, -112 * WD], [0, -94 * WD], [-14 * WD, -76 * WD], [-36 * WD, -66 * WD]], name: '楽田の列', facing: 0, behind: 10 },
  // 岩崎の道の逆寄せは、壁の外へ押し出される遠い出所を避け、道の西から寄せる。
  k780WavePlace: (rt, p) => ({ x: Math.max(-110 * WD, Math.min(105 * WD, p.x - 45)), z: Math.max(-90 * WD, Math.min(100 * WD, p.z)) }),
  minutes: 15,
  expectMin: 15,
  depth: T03_DEPTH,   // 軍勢の厚み・陣立て（t03_komaki/depth.js）
  lethal: { max: 3, firstAt: 150, gap: 70 },   // 命懸けの戦場（docs/lethal_howto.md）
  fearKind: { kind: 'standoff', note: '十万の陣でも、動かぬ家康を崩せない', w: { flank: 1.2, iso: 1.4 }, line: '柵の向こうから撃たれておる！' },
  compactIntro: true,
  introText: () => '楽田の秀吉の本陣と、小牧山の家康の陣。両軍は砦を並べて睨み合う。',
  // 12/05 クラウド 小牧の持ち主（⑥写真 430・530秒）：⑧の後の続きの段（toyotomi_more.js 搦手〜竹藪・約二百秒）の間、右上が⑧の字のまま数が 1/2→0/2 と減り、
  //   何と戦っているか札から分からなかった→続きの段の間は⑧の行に今の段の任務（b_depth の dp）を出す（杭瀬川と同じ）。段の間の休みは前の任務を残す
  stageGoalText(rt, k) {
    if (k !== STAGE_TEXT.length - 2 || rt.flags.k652m !== 'on') return '';
    const o = (rt.objectives || []).find((x) => x.id === 'dp' && !x.state);
    if (o?.text) rt.flags.sgText = o.text;
    return rt.flags.sgText || '';
  },
  stageGoalsOnly: true,
  goalsVisibleRows: 5,   // 七段の順を保ち、今の目標から五件を並べる（九1）。共通の既定は一件だけ。
  hideGuideSteps: true,
  hideMissionDots: true,
  // 12/07 クラウドろ K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/t03_komaki.md）どおりに。
  //   斬り合ったのは二重堀の砦の日根野・稲葉と中入りの池田・森・三好・堀 × 小牧山から出た酒井・榊原・本多・井伊。
  //   羽柴秀吉の本陣・秀長・蒲生・加藤・細川・丹羽と、徳川家康・織田信雄の本陣は動かず睨み合っただけ＝二線に立たせる
  sayu: {
    first: /日根野|稲葉|池田|森長可|三好|堀秀政|酒井忠次|榊原|本多忠勝|井伊/,
    still: (name) => /羽柴秀吉|羽柴秀長|蒲生|加藤光泰|細川|丹羽|織田信雄|徳川家康|家康/.test(name),
  },
  goalSignNoLabel: true,   // ▼の上に「印へ進め」などの字を出さない（三の1・五の1）
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  noFrontFill: true,   // 作り物の乱戦を足さない（AR の 7）
  // 共通の待つ備は noReserve とは別に動く。夜討ちと田の戦だけに出し、
  // 軍議・下知の道・中入りへ新手を追わせない。横陣の端も境界の内へ収める。
  // 11/22 クラウド 小牧の持ち主（K564）：236 の決め打ちが記憶の予算（device_tier の realCapOf）を越えて、記憶3GB（?mem=3・予算180）の携帯で厚みの新手が 36〜42人寄り、本物が 224 まで。記憶の少ない端末だけ予算で止める
  reserveCap: Math.min(REAL_CAP, MEM_BUDGET.real ?? REAL_CAP),
  // 11/28 クラウド 小牧の持ち主（K564）：?mem=3 の毎コマの数えで 81秒 218（予算180）。広い戦場（wide_field.js）の『榊原康政の備』十五人が百三十 m 先に立った
  //   （共通の上限は 236 で記憶の予算を見ない）→長久手と同じく、記憶の少ない携帯は予算の十人下に空きがある時だけ立てる
  wideRowOk: (rt) => { if (!MEM_BUDGET.real) return true; let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; return n + 15 <= MEM_BUDGET.real - 10; },
  reserveBox: { xw: XW - 20, zn: ZN + 20, zs: ZS - 20 },
  // 11/18 クラウドシ五（act bot 136・241秒）：味方の新手が壁の外 z=127 に湧き、一息で壁（120）へ 7m 飛んだ→置き場を壁の六 m 内へ寄せる
  // 11/18 レ三（戦略家 act bot 211秒：隊の後ろの並びが壁の外 z=127・128 に出て壁へ七 m 飛んだ）：置き場の真ん中は壁の十五 m 内へ（組の奥行きの分）
  reserveBound: inWalls15,
  reserveFold: (rt) => rt.flags.stage !== 2 && rt.flags.stage !== 3,
  reserveOk: (rt, p, foe) => (rt.flags.stage === 2 || rt.flags.stage === 3) &&
    Math.abs(p.x) <= XW - 20 && p.z >= ZN + 20 && p.z <= ZS - 20 &&
    (!foe || (p.z >= 24 * WD && p.z <= 70 * WD)),
  // 11/18 17:55 クラウド 小牧の持ち主：受けた傷が鉄砲だけ（侍・足軽の刃0・act bot「簡単すぎ」）の元は、上田と同じ共通の家臣の受け
  //   （ally_cover・命に関わらず七歩内で本人を狙う敵を毎秒味方へ向け直す）。命が六割を切るまでは本人が自分で斬り結ぶ（数と強さは変えない）
  allyCover: { below: 0.6 },
  goalSignOnly: true,  // 行き先は頭上の金の▼一つだけ（地面の矢印・持ち場の輪を出さない。BH の 6）
  goalSignNoFootArrow: true, // 11/19 持ち主：330秒の写真で足元の白い上向きの矢が森長可の陣の▼の下向きの矢と一本に重なった（goal_sign.js の足元の矢印）→ 描かない
  kumiLead: false,     // 組頭の青い印も出さない（印は一つ。AV の 15）
  nearbyAllySignLimit: 0,   // 11/8 五2・八1：近くの味方の頭上の白い丸が、宙に浮く白い玉に見えた
  noLeaderFollow: true,
  noHatamotoMass: true,
  frontlineDensity: false,
  alwaysMelee: false,
  noPursuit: true,   // 対陣の砦・床几・旗本は追撃に出さない。終盤の徳川の出陣は夜明けの段で動かす。
  // 11/21 クラウド 小牧の持ち主（act bot 0752 351秒：羽柴の後備え 1 の十二人が楽田城の大手の堀の前 (-43,-75) で一点に重なり止まる）：
  //   布陣の表の塊は付けた武将（床几の秀吉）に付いて行く。秀吉が軍議へ大手門を出入りする歩きに付いて、塊が塀と堀に突き当たった→床几の大将に付けた塊は持ち場で待つ
  // 12/05 13時 クラウド 小牧の持ち主（act bot 1223 431秒・1301 301秒★★）：楽田の前の「羽柴の後備え 6 一」「7 二」が付けた武将（砦の守将など）の斬り合いに付いて
  //   百四十 m 西の二重堀の砦の南の柵 (-85,-4)・(-103,-5) まで寄り、柵に阻まれて一点に重なり止まった→楽田の前の羽柴の塊（表の side 0）は武将が斬り合っても持ち場で待つ（史実も楽田の大軍は動かず）
  fujinFollowHold: (rt, g) => !!g?._fjR?._gu?.group?.honjin || g?._fjR?.side === 0,
  //   同（0800・0805 の 101・226秒：同じ塊が砦の夜討ちへ寄せに出て、二重堀の砦の北の柵の外 (-63,-62) で重なり止まる）→楽田の前の羽柴の塊は対陣の持ち場で待つ（史実も楽田の大軍は動かず）
  fujinWakeHold: (rt, g) => g?._fjR?.side === 0,
  // 12/12 クラウド 小牧の持ち主（act bot 0610 371秒★★『池田恒興の岩崎山』二十人が二重堀の砦の柵 (-78,-14) で一点に重なり止まる）：
  //   布陣図の照らしで足した羽柴の備（fujin_fill.js）も、楽田の前の持ち場で待つ（本人を追って砦の柵へ寄らない。中入りの列は筋の隊と備 moveSonae が歩く）
  fillStayPut: (f) => f.team === 0,
  // 12/12 クラウド 小牧の持ち主（act bot 0628 1秒★『戦う兵が遠景の大軍の中に埋もれる』）：布陣の表の『羽柴の後備え』が楽田城の内に座る秀吉に付けられ、
  //   城の内 (-52〜-76,-152) の秀吉の旗本（本物二十人）の真上に軽い描き三十六人と持ち場が重なった→秀吉には付けない（表の持ち場か他の将の脇へ）
  fujinAttachSkip: (u) => u.name === '羽柴秀吉',
  foeMarks: true,
  enemyTriangleSigns: true,
  enemyTriangleAll: true,   // 遠い敵も密集だけを理由に▼を消さない（九3：敵は一人残らず）。
  foeMarkVisible: (rt, u) => !!u.group?.honjin,   // 討てない小牧山の旗本も、敵の所属印は残す。
  keepBattleSigns: true,   // 行き先の案内中も、武将名・両軍の人数と敵の赤い▼を残す。
  noAutoFoeCam: () => true,
  playerAtkMax: 3,
  playerTaken: 0.5,
  playerRegen: 0.025,
  closeCombatAssist: true,
  noWinCrane: true,
  // 12/05 09時 クラウド小牧の持ち主 ⑥写真 200・420秒：狙う敵の足元の太い輪が本人のすぐ前の兵に重なり、本人の輪が二つあるように見えた→敵は頭上の▼だけ（木津川口・道明寺・有岡と同じ）
  noEnemyFootRing: true,
  // 12/05 10時 クラウド小牧の持ち主 ⑥写真 100秒（874×402）：突ける相手の赤い輪が透けて描かれ、本人の腰に巻いた輪に見えた→体と柵の後ろの輪は隠す（根白坂・有岡と同じ）
  spearRingDepth: true,
  // 11/15 K338（天王寺・岡山の出来へ）：右上の地図を戻し、遠くの楽田・小牧山の陣も点で見せる。遠目でも陣の頭の名札を出す
  mapBack: true, mapRange: 170,
  nameRange: 280, nameRangeSamurai: true,
  victoryTitle: '小牧の対陣、膠着',
  victoryCaption: '二重堀を守り、三河への中入りへ',
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    // 12/05 14時 UTC クラウド 小牧の持ち主（K582・act bot 2戦とも「404秒 行き先：百八十秒で最も近づけたのは16m」）：⑧の後の続きの段（toyotomi_more.js・搦手〜竹藪）の間も
    //   ⑧の岩崎の道の印が立ち、本人が道から三十 m 離れると古い道の印が戻って、段の敵の赤い印（b_depth.js の dp）と二つの行き先が並んだ→続きの段の間は戦の印を下げる（高天神・桶狭間と同じ）
    if (F.k652m === 'on') return null;
    // 出陣直後の下知を待つ間も、最初の物見櫓を指す。
    const stage = F.stage || 1;
    // 行き先は段ごとに固定（人や組の動きで動かさない。AW の 3・BK の 4）
    let p = [null, Camp.towerAt(rt, this.ctx(rt)), GATE, FIELD, COUNCIL, MORIJIN, Night.FORD, Night.DAWN, Night.IWA_ROAD][stage];
    if (!p) return null;
    // 11/28 16時 クラウド 小牧の持ち主（K582・act bot 361秒：夜明けの道に着いても六秒なにも起きない＝戦では字幕を出さず、着いた後も印が立ったまま）：
    //   着いたら印を消す（着いた事を絵で示す。列が脇を抜けて岩崎城の方へ進む）
    if (stage === 7 && F.dawnAt) return null;
    if (stage === 6 && F.mk?.ph === 1) { const q = mkPin(rt, PIN); if (q) return q; }
    // 12/12 クラウド 小牧の持ち主（act bot 266・281・306秒「軍議の印に着いても六秒なにも起きない」＝戦の中の台詞は字幕を出さず、着いた後も印が床几に立ったまま）：
    //   着いたら印を消す（⑦と同じ。将が順に口を開き、二十六秒で次の段）
    if (stage === 4 && F.cnAt) return null;
    // 12/05 クラウド 小牧の持ち主（⑥写真 260秒）：⑤の印が森長可の陣幕の真ん中に立ち、西から来た本人には幕の壁の裏に見えた（口は南）→陣幕の口の前を指す（着いたと見るのは今のまま陣の十四 m 内）
    if (stage === 5) p = { x: MORIJIN.x, z: MORIJIN.z + 9 };
    // 11/28 18:15 UTC クラウド小牧（act bot 393秒：⑧の岩崎の道の印に着いても六秒なにも起きない＝丹羽の手が打って出た後も印が道に立ったまま）：
    //   打って出た後は印を消し、敵の頭上の印で斬り合いへ導く（⑦と同じ）
    // 12/19 15時半 UTC 同（act bot 1451 の二遊び「534・582秒 行き先：百八十秒で最も近づけたのは30・32m」）：三十 m を出入りするたびに印が消えては道に立ち直り、
    //   本人（bot）は印へ戻っては三十 m で見失う、を三分くり返した→打って出た後に一度三十 m 内へ来たら、六十 m より離れるまで印を出し直さない（敵の頭上の印で導く）。?k1219ip=0 で前
    //   ただし⑧の済み（night.js の nearRoad）は道の六十 m 内でしか通らないので、六十 m より離れたら印を戻して道へ導く（三十 m で消し六十 m で戻す、の間を空ける）
    if (stage === 8 && F.iwaSally) {
      const dR = Math.hypot(rt.player.u.pos.x - Night.IWA_ROAD.x, rt.player.u.pos.z - Night.IWA_ROAD.z);
      if (K1219IP && F.iwaPinOff && dR >= 60) F.iwaPinOff = 0;
      if (dR < 30 || (K1219IP && F.iwaPinOff)) { if (K1219IP) F.iwaPinOff = 1; return null; }
    }
    // 11/18 K358：田から楽田へ戻る時、行き先が砦の柵の向こうを指し、本人が柵に突き当たった（874×402 の写真）。柵の外にいる間は木戸の外を指す
    const pu = rt.player?.u?.pos;
    if (stage === 4 && pu && !F.km4Gate) {
      if (pu.z > GATE.z + 1 && Math.abs(pu.x - FORT.x) < 44) {
        if (Math.hypot(pu.x - GATE.x, pu.z - (GATE.z + 5)) < 5) F.km4Gate = true;
        else { PIN.x = GATE.x; PIN.z = GATE.z + 5; PIN.r = 5; PIN.label = PIN_NAMES[2]; return PIN; }
      }
    }
    // 11/18 クラウド持ち主（描かずの通し）：木戸の外に着くとすぐ楽田を指し、北東へ斜めに歩いて柵に当たり、柵の外を東の端まで五十秒滑った（264〜315秒）。
    //   木戸の外に着いた後は、木戸をくぐって柵の内へ入るまで木戸の内を指す
    if (stage === 4 && pu && F.km4Gate && !F.km4In) {
      if (pu.z < GATE.z - 3) F.km4In = true;
      else if (Math.abs(pu.x - FORT.x) < 40 && pu.z < GATE.z + 12) { PIN.x = GATE.x; PIN.z = GATE.z - 6; PIN.r = 4; PIN.label = PIN_NAMES[2]; return PIN; }
    }
    // 12/12 23:45 UTC クラウド 小牧の持ち主（act bot 2312 の203秒★★「(-118,-7) で前へ進めない・行き先 (-112,59)」）：③で柵の内から堀の前の田へ出る時、
    //   行き先は木戸の真南を指すので、木戸の口（左右四 m）から外れて柵の内に居ると、真っ直ぐ南へ歩いて口の脇の柵に押し当たった。
    //   柵の内で木戸の筋から三 m より外れている間は、木戸の内の口を指す（④の戻りと同じ形）。?k1212gq=0 で前
    if (K1212GQ && stage === 3 && pu && pu.z < GATE.z - 0.5 && pu.z > GATE.z - 34 && Math.abs(pu.x - FORT.x) < 34 && Math.abs(pu.x - GATE.x) > 3) {
      PIN.x = GATE.x; PIN.z = GATE.z - 3; PIN.r = 4; PIN.label = PIN_NAMES[2]; return PIN;
    }
    // 目標の文から名を抜くと、長い文は空欄になり、鉄砲組の段では敵の名が場所の代わりに出る。
    PIN.x = p.x; PIN.z = p.z; PIN.r = 8; PIN.label = PIN_NAMES[stage];
    return PIN;
  },
  world: {
    // 12/05 クラウド 小牧の持ち主（act bot 3本に2本 454・536秒「兵が戦場の外に出た」(147〜158,177〜179)）：⑧で打って出る「丹羽氏重の手」が
    //   目の前に立つので、共通の guardSpawn（battle.js）が見えない所へずらす。その時に見る境は world.def.reserveBound で、ここに無かったため
    //   壁 z=120 の外 z=172 まで下がって立ち、一コマ0.2m で壁へ寄せられていた→戦の def と同じ境を world にも渡す（数・強さは同じ）
    reserveBound: inWalls15,
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    seed: 15843,
    // 11/15 K338（天王寺・岡山の厚み K292 と同じ）：徒の侍も幟を負い、二人に一人を幟に、備を厚い四角の塊に。携帯は描く解像度を下げて軽く
    noboriSam: true, noboriBand: 2, blockForm: true, drawLow: true,
    overheadViewFar: 900,   // 真上の布陣で地面の端が欠けない（天王寺 K287①と同じ）
    time: 'morning',
    mist: 0.35,
    // 濃尾平野の南は開ける。小牧山は地面の独立峰で表し、背景の高山で隠さない。
    mountainScale: 0.08,
    // 12/05 クラウド 小牧の持ち主（⑥写真 30秒 楽田の本陣の前）：明るい野に共通の露頭の大岩（約2m）が真っ黒な塊に見えた（下地の色の暗い岩肌＋斜めの割れ）。
    //   濃尾平野の田と畑に露岩は出ない→野の礫は小さく丸め泥へ埋める（杭瀬川・森部・今福と同じ）
    alluvialRocks: true,
    proceduralSky: true,
    pineOnly: true,
    noBamboo: true,
    raggedPineCrowns: true,
    treeTrunkScale: 1.35,
    groundHalf: Math.round(220 * WD),
    moveLim: Math.round(176 * WD),   // K834 12/09 クラウドし：既定の176のままだと広げた森の陣（x198）へ届かず段5で止まった
    terrainTriangles: true,   // 土塁・空堀の描画面と杭の接地を同じ三角形で求め、柵を宙に浮かせない。
    height,
    paths: [{ pts: ROAD, w: 3.5 }, { pts: NROAD, w: 3 }, { pts: SROAD, w: 3 }],
    longHoro: 'round',   // 野呂助左衛門の母衣は竹籠に布の丸い母衣（背の薄い板やマントにしない）
    streams: [{ pts: GOJO_RIVER, w: 4.5, depth: 0.9 }],
    patchyGround: true,
    // 12/05 20時 UTC クラウド 小牧の持ち主（⑥写真 175秒「堀の前の田」が乾いた土と石の野に見えた・共通の土の絵）：
    //   砦の木戸の南の田（段3 の鉄砲組の野）を畦で区切った湿田にする（world.js def.paddy＝畦より一段低い泥の面・足は泥で遅い）。
    //   濃尾の田は四月の田起こしの前で水は張らない。畦は東西二十 m・南北十六 m ごと、幅一・四 m。小牧山の裾（z>82 * WD）と道は外す
    paddy: (x, z) => (x > -118 * WD && x < -24 * WD && z > 14 * WD && z < 82 * WD && ((x + 200) % 20) > 1.4 && ((z + 200) % 16) > 1.4 ? 1 : 0),
    // 11/8 四6・八1：二重堀の夜の地面が真昼のように明るく、木の影がくっきり、具足が銀白・桃色に照った。月明かりは弱く、影は淡く
    nightLift: 1.5,
    nightMoonMin: 0.16,
    nightMoonFloor: 0.16,   // 共通の下限 0.5 で月明かりを戻さず、下の夜の指定を保つ。
    // 月と別に足される補助光も抑える。共通の下限 0.4 のままでは、月を弱めても夜の陰が灰白に浮く。
    nightFill: 0.36,
    nightFillMin: 0.2,
    // 11/10 関所1：半分の指定でも共通の下限で兵だけの白い補光が残る。補光を止め、月光と篝火で具足を照らす。
    unitNightScale: 0, lowNightExposure: 1.1,
    noShafts: true,      // 11/8 八1：空に縦の白い筋（光の筋）が走った
    hatDropRate: 0.25,   // 11/8 八1：転がる陣笠が倒れた兵より目立った。落とすのは四人に一人
    nightLight: { sunI: 0.16, hemiI: 0.2, sky: 0x182033, fog: 0x1c2333, top: 0x060a14 },
    tint(x, z, h, c) {
      const k = 0.5 + 0.5 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.04);
      c.setRGB(c.r * (0.86 + k * 0.28), c.g * (0.88 + k * 0.24), c.b * (0.8 + k * 0.24));
    },
    // 八幡林・小牧山の木々・楽田の方の林
    groves: [
      { x: 132 * WD, z: -42 * WD, r: 28, n: 110, kind: 'matsu' },
      { x: 150 * WD, z: 20 * WD, r: 14, n: 30 },
      { x: KOMAKI.x, z: KOMAKI.z, r: 22, n: 90 },
      { x: -120 * WD, z: -70 * WD, r: 24, n: 50, kind: 'sugi' },
      { x: 30 * WD, z: -70 * WD, r: 16, n: 30 },
    ],
    clearGroves: true,
    clear: (x, z) => dist({ x, z }, HAGURO) < 16 || dist({ x, z }, MORIJIN) < 16 || dist({ x, z }, FORT) < 26 || dist({ x, z }, RAKUDA) < 34 || dist({ x, z }, Night.FORD) < 10 || dist({ x, z }, Night.DAWN) < 12 || distToPolyline(x, z, ROAD) < 6 || distToPolyline(x, z, NROAD) < 6 || distToPolyline(x, z, SROAD) < 5,
    trees: 200,
    tufts: 2200,
    treeDensity: (x, z) => (Math.abs(z) < 60 * WD && Math.abs(x) < 150 * WD ? 0.25 : 1),
    fleeOut: (x, z, team) => (team === 1 ? z > 170 * WD || x > 170 * WD : x < -170 * WD),
  },

  // 段の中身（t03_komaki/*.js）へ渡す道具
  ctx(rt) {
    // 12/01 K738 iMac：道具の入れ物は戦ごとに一度だけ作って使い回す（中身は同じ・段の中身は書き換えない）
    if (rt._kmCtx && rt._kmCtxOf === this) return rt._kmCtx;
    rt._kmCtxOf = this;
    return rt._kmCtx = { RAKUDA, RK, HONJIN, FORT, GATE, FIELD, MORIJIN, COUNCIL, farArmy, campGuard, fl, dressT, live, aliveN, resistingN,
      pushWave: (g) => rt.flags.waves.push(g), warpTo: (x, z, look) => warpTo(rt, x, z, look), next: () => this.stage(rt, rt.flags.stage + 1), win: () => this.win(rt),
      // 12/23 クラウド 小牧の持ち主：組を出す前に遠い待ちの兵を外して上限（REALCAP 150）の空きを作る（camp.js の焼き働きの組）
      trim: (n) => { if (TRIM_CAP && rt.player?.u) this.memTrim(rt, n); } };
  },

  // 戦の途中の保存（K363）：stages.js の段の番号（k）で記録し、続ける時は段の始まりを順に流し直す（stage(rt, n, true) は黒幕の場面替えを飛ばす）
  // 12/12 クラウド 小牧の持ち主（重さ・跳ね）：楽田の陣で本人が寄る櫓 (-90,-20) の中を 61.3秒に組み、一コマ 76〜135ms 止まっていた（描かず・iPhone 見なし・遊び手付き。
  //   一戦で組む中はこの一棟だけ）→読み込みの間に組む（naka.js nakaPrepare・本能寺と同じ手・?nonakapre で前）
  nakaPre: [[-90, -20]],
  // 12/12 11:30 UTC クラウド 小牧の持ち主（重さ）：戦の途中に湧く名の無い兵（23.5秒 備の兵＝羽柴の紋の侍）の初めての一人が 34ms（三回に二回）。
  //   支度で家×兵の型ごとに形を温める（army_reserve.js warmWaveLooks・天王寺岡山と同じ手）。?apx k1212ww0 で前
  waveWarm: true,
  // 12/12 10時 UTC クラウド 小牧の持ち主（重さ）：布陣の表の列の将（馬上）が戦の途中で一人ずつ組まれ、一コマ 24〜80ms（酒井忠次 136〜175秒・池田元助 26・166秒・三好信吉 98秒）。
  //   読み込みの間に見本を一度作って形の置き場を温める（army_reserve.js warmNamedLater・道明寺・杭瀬川と同じ手。?apx の nof41busho で前）
  namedLater: [{ type: 'busho', team: 1, faction: 'tokugawa', o: { name: '酒井忠次', horse: true } },
    { type: 'busho', team: 0, faction: 'oda', o: { name: '池田元助', horse: true } }, { type: 'busho', team: 0, faction: 'oda', o: { name: '三好信吉', horse: true } },
    // 12/12 16時 UTC クラウド 小牧の持ち主（重さ）：布陣の表の予備（fujin_fill）の蒲生氏郷・細川忠興（馬上）が 249秒に一人ずつ組まれ 24・18ms。同じく温める（作り置きは五人まで）
    ...(K1212NL5 ? [{ type: 'busho', team: 0, faction: 'oda', o: { name: '蒲生氏郷', horse: true } }, { type: 'busho', team: 0, faction: 'oda', o: { name: '細川忠興', horse: true } },
      // 同じ流しで 235.5秒 榊原康政の備（布陣の表・馬上）の大将の組み 27ms＝一コマ 42ms。同じく温める
      { type: 'busho', team: 1, faction: 'tokugawa', o: { name: '榊原康政', horse: true } },
      // 次の流しで 246.1秒 井伊直政の備 29ms・268.2秒 丹羽長重の後詰 18ms（どちらも布陣の表の馬上の大将）
      { type: 'busho', team: 1, faction: 'tokugawa', o: { name: '井伊直政', horse: true } }, { type: 'busho', team: 0, faction: 'oda', o: { name: '丹羽長重', horse: true } },
      // その次の流しで 208.1秒 本多忠勝の一の備 31ms
      { type: 'busho', team: 1, faction: 'tokugawa', o: { name: '本多忠勝', horse: true } }] : [])],
  namedKeepMax: K1212NL5 ? 9 : 4,
  resumeSteps: [1, 2, 3, 4, 5, 6, 7].map((k) => [k, function (rt) { rt.flags.holdPlayer = false; this.stage(rt, k + 1, true); }]),
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const F = rt.flags;
    // 同じ組の連撃は一度受け流した後、六秒間は構えで受ける。
    // 鉄砲と矢、別の組の攻撃には影響させない。
    { const P = rt.player, takeDamage = P.takeDamage; P.takeDamage = function (amount, source) {
      const melee = source && !source.isStruct && this.u.hitKind !== 'gun' && this.u.hitKind !== 'arrow';
      const before = rt.stats?.parries || 0, guardT = this.guardT, group = melee && source.group;
      const repeat = melee && this.guard && Math.max(source._kmParT || 0, group?._kmParT || 0) > rt.t;
      if (repeat) this.guardT = Math.max(guardT || 0, 9);
      const result = takeDamage.call(this, amount, source);
      if (repeat && this.guardT === 9) this.guardT = guardT;
      if (melee && (rt.stats?.parries || 0) > before) { source._kmParT = rt.t + 6; if (group) group._kmParT = rt.t + 6; }
      return result;
    }; }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    { const T = rt._tpl || (rt._tpl = {});   // 11/19 army-07：布陣の表の備（fujin_place）が使う装束の手本。組が小さく覚えられない戦なので先に置く
      T.E = T.E || { o: { team: 1, faction: 'tokugawa' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
      T.A = T.A || { o: { team: 0, faction: 'oda' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] }; }
    F.stage = 0; F.holdPlayer = true; F.waves = [];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield* Camp.campSetup(rt, this.ctx(rt));
    // 二重堀の砦：南向きの柵と木戸（羽柴の砦の兵が中に）
    yield 1; const L = FORT.x - 34, R = FORT.x + 34, Z = GATE.z;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.saku = [...(yield* wallLineK(rt, [[L, Z], [GATE.x - 4, Z]], { team: 0, hp: 1e9, name: '二重堀の砦の柵' })),
      ...(yield* wallLineK(rt, [[GATE.x + 4, Z], [R, Z]], { team: 0, hp: 1e9, name: '二重堀の砦の柵' })),
      ...(yield* wallLineK(rt, [[L, Z - 30], [L, Z]], { team: 0, hp: 1e9, name: '二重堀の砦の柵' })),
      ...(yield* wallLineK(rt, [[R, Z], [R, Z - 30]], { team: 0, hp: 1e9, name: '二重堀の砦の柵' }))];
    // 11/18 クラウド 小牧の持ち主（K297 本の見開き「山の砦に赤い柵と鹿垣」）：外の空堀の向こうに倒木の逆茂木を二筋。
    //   木戸の前の土橋（左右七 m）は空ける。歩兵を遅くする帯だけで兵は足さない（砦の作りは小牧山の土塁・逆茂木の復元を手本に推した）
    yield 1; try {
      yield 1; F.sakamogi = yield* buildFieldworksK(rt, { team: 0, abatis: [
        { pts: [[FORT.x - 38, 13.5], [GATE.x - 7, 13.5]], facing: 0, solid: true },   // 12/06 クラウドか K168：枝の束に当たり（兵も本人も素通りした）。土橋の前の口は空ける
        { pts: [[GATE.x + 7, 13.5], [FORT.x + 38, 13.5]], facing: 0, solid: true }] });
    } catch (e) { /* 逆茂木が置けなくても戦は続ける */ }
    // 守将は日根野弘就。稲葉一鉄も砦に詰める（どちらも馬上の名のある将・討てない）
    yield 1; F.fort = yield* allyGroupK(rt, { faction: 'oda', name: '二重堀の兵', anchor: { x: FORT.x, z: GATE.z - 6 }, facing: 0, width: 16, aggro: 6, order: 'hold', fixed: true, noRout: true, dmgMult: 0.45 },
      fl([{ type: 'busho', n: 1, o: { name: '日根野弘就', horse: true } }, { type: 'busho', n: 1, o: { name: '稲葉一鉄', horse: true } },
        { type: 'gun', n: 10 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'samurai', n: 3 }], 'toyotomi'));
    yield 1; for (const u of F.fort.units) if (u.type === 'busho') u.invuln = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(kagaribiBatch(rt.world, KAGARI));
    // 12/29 K1756-101：段3 の田の篝の火が台も無く宙に浮いていた→読み込みの間に台を作り、火を入れる時（gunLine）に見せる
    if (K1756B) { F.fieldStand = kagaribiBatch(rt.world, [-9, 0, 9].map((dx) => [FIELD.x + dx, FIELD.z + 7])); F.fieldStand.visible = false; rt.scene.add(F.fieldStand); }
    if (K1756B) { yield 1; try { F.koyama = komakiyama(rt, KOMAKI, HONJIN, WD); } catch (e) { /* 遠景が置けなくても戦は続ける */ } }
    // 11/19 クラウド 小牧の持ち主（K297 本の見開き「山の砦に赤い柵と鹿垣、物見櫓、小屋が並ぶ」）：砦の中が柵と篝と櫓だけで、
    //   詰める兵の寝起きの場が無かった→砦の奥（羽柴の後詰の備〈-94,-30〉・篝・物見櫓・普請の人夫の道から外れた所）に陣小屋を三つ。兵は足さない
    try {
      for (const [x, z, r] of [[FORT.x - 13, -34, 0], [FORT.x - 7, -35, 0.08], [FORT.x + 12, -32, -0.06]]) jingoya(rt, x, z, 5, 3.6, r, { team: 0 });
    } catch (e) { /* 小屋が置けなくても戦は続ける */ }
    // 連れた兵（主人公の組）
    // 12/12 22時 UTC クラウド 小牧の持ち主（天王寺の関所の描かずの跡）：共通の進軍の入り（K474 marchOpen）は本人と rt.squadGroups だけを道の始め (22,-176) へ移し、
    //   この組は楽田城の大手門の内 (-60,-130) に残った。本人から九十 m 離れ城の塀に阻まれて動けず、下の「八秒動かない遅れた者は去らせる」で
    //   二十五〜四十秒に十七人が一人まで消えていた（段2・段3 は加勢一人で戦う）→道の始めの本人の脇（道に直角に六 m）に置く。?k1212mn=0 で前
    yield 1; const MR = this.marchIn?.road, MN = !!MR && !(typeof window !== 'undefined' && window.__noMarch) && !(typeof location !== 'undefined' && /[?&]k1212mn=0\b/.test(location.search));
    let menAt = { x: RAKUDA.x + 2, z: RK.z1 + 12 };
    if (MN) { const [x0, z0] = MR[0], [x1, z1] = MR[1], L = Math.hypot(x1 - x0, z1 - z0) || 1; menAt = { x: x0 + (z1 - z0) / L * 6, z: z0 - (x1 - x0) / L * 6 }; }
    F.men = this.squad(rt, menAt, 'toyotomi', '加勢の足軽');
    yield 1; F.menN0 = aliveN(F.men);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.obj('main', STAGE_TEXT[1], 'main');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (rt.events) battleEventsStart(rt);
    // 11/27 K582 cloud-06：軍議の四将と森長可の陣（276・312秒に初めて作り 187ms・49ms 止まった）の作りを読み込みの間に済ませる
    yield* prewarmSteps(rt, [
      { team: 0, list: fl([{ type: 'busho', n: 1, o: { name: '三好信吉' } }, { type: 'busho', n: 1, o: { name: '池田恒興', flag: 'ageha' } }, { type: 'busho', n: 1, o: { name: '森長可', flag: 'tsuru' } }, { type: 'busho', n: 1, o: { name: '堀秀政', flag: 'hori' } }], 'toyotomi') },
      { team: 0, list: fl([{ type: 'busho', n: 1, o: { name: '森長可', horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'gun', n: 1 }], 'tsuru') },
      // 11/28 07時 クラウド 小牧の持ち主（K564）：夜の池田恒興の隊（揚羽の旗の侍・足軽 15人）が 329秒に初めて作られ 39ms（spawn_scan・同じコマの森勢と合わせ 100ms）→先に作る
      { team: 0, list: fl([{ type: 'busho', n: 1, o: { name: '池田恒興', horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }], 'ageha') },
      // 11/28 K564 クラウド小牧：軍議の衆に付く馬廻（lord_retinue の騎馬の侍二騎・羽柴の将の具足）が 261秒に初めて作られ 125ms 止まった（spawn_scan）→先に作る
      { team: 0, o: { faction: 'toyotomi' }, list: [{ type: 'samurai', n: 2, o: { armor: FACTION.toyotomi?.busho ?? FACTION.toyotomi?.armor, horse: true } }] },
      // 12/12 19時 UTC クラウド 小牧の持ち主（重さ・全アカウントの最優先）：二重堀の兵（織田の家）の将に付く馬廻（lord_retinue の騎馬の侍・織田の将の具足）が
      //   軍議の段（269.5秒）に初めて作られ addUnit 55ms（setMounted 28ms）・一コマ 81ms（_f19_hikkakari 描かず・iPhone 見なし）→織田の将の具足の騎馬も読み込みで温める。?k1212rw=0 で前
      ...(K1212RW ? [{ team: 0, o: { faction: 'oda' }, list: [{ type: 'samurai', n: 1, o: { armor: FACTION.oda?.busho ?? FACTION.oda?.armor, horse: true } }] }] : []),
      // 11/28 K564 クラウド小牧：徳川方の初めての見た目（29秒 騎馬の物見 4人 48ms・64秒 鉄砲組 15人 38ms・323秒 布陣の後詰 6人 67ms）を先に作る
      { team: 1, o: { faction: 'tokugawa' }, list: dressT([{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }, { type: 'gun', n: 1 }]) },
      { team: 1, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { ...TOKU, name: '先の作りの将' } }, ...['okudaira', 'sakakibara', 'katabami'].map((flag) => ({ type: 'samurai', n: 1, o: { ...TOKU, flag } }))] },
    ]);
    // 11/28 08時 クラウド 小牧の持ち主（K564）：馬の形は毛色×家の馬具×格ごとに初めて組む（一頭 20〜40ms）。先の作りの騎馬は兵の番号で毛色が決まり、
    //   三つの毛色の一つ二つしか組まれず、267秒の馬廻の二騎（羽柴の将の具足）がまだ 57ms 止まった（spawn_scan）→読み込みの間に、この戦の家の馬を毛色ごとに一頭ずつ組む
    yield 1; try {
      const facs = new Set(['toyotomi', 'tokugawa']);
      for (const q of rt.army.groups || []) if (q.faction) facs.add(q.faction);
      const seen = new Set();
      for (const fac of facs) for (const rank of [0, 1]) for (let sd = 0; sd < 60; sd++) {
        const st = horseStyleFor(sd, rank, fac), k = [st.coat, st.mane, st.tack, st.saddle, st.aori, st.tassels].join('|');
        if (seen.has(k)) continue;
        seen.add(k); buildHorse(st); yield;
      }
    } catch (e) { /* 先に組めなくても、出る時に組む */ }
    yield 1; rt.after(1.2, () => { F.holdPlayer = false; this.stage(rt, 1); });
  },

  stage(rt, n, cutDone = false) {
    const F = rt.flags;
    // 軍議や下知の予約が残っていても、討死後に次の段を始めない。
    if (F.ending || rt.over || !rt.player.u.alive) return;
    const cuts = { 2: K1756KM ? null : '四月初め　夜　二重堀の砦', 4: K1756KM ? '楽田の本陣' : '四月四日　夕　楽田の本陣', 5: '四月六日　夕　中入りの支度', 7: '四月九日　夜明け　五条川の南東' };
    if (!cutDone && cuts[n]) {
      if (F.transitioning) return;
      F.transitioning = true; F.holdPlayer = true;
      blackCut(rt, () => {
        F.transitioning = false; F.holdPlayer = false;
        if (!F.ending && !rt.over) this.stage(rt, n, true);
      }, cuts[n]);
      return;
    }
    F.stage = n; F.st0 = rt.t; F.stK0 = rt.stats?.kills || 0;
    rt.obj('main', STAGE_TEXT[n], 'main');
    const K = this.ctx(rt);
    if (n === 1) Camp.startCamp(rt, K);
    else if (n === 2) {
      // 夜討ちは朝の光のまま始めない。時の変わり目で夜の照明を確定し、砦にも火を入れる。
      rt.world.dayClock = null;
      rt.world.setTime('night', !K1756KM);   // 同じ砦の中で日が暮れるだけなので、黒い幕でなく空が六秒で暮れる
      if (K1756KM && rt.world.fade) rt.world.fade.dur = 6;
      for (const [x, z] of KAGARI) rt.world.addFire(x, z, { h: 1.3, size: 0.6, lightRadius: 10, smoke: false });
      for (const [x, z] of F.campFires || []) rt.world.addFire(x, z, { h: 1.3, size: 0.6, lightRadius: 10, smoke: false });
      F.campFiresLit = true;
      countFallen(rt);
      F.nightDead0 = F.fallen[1]; F.nightAllyDead0 = F.fallen[0];
      // 討死・敗北や次の段への移行後に、予約した夜討ちと知らせを続けない。
      const afterGate = (sec, run) => rt.after(sec, () => {
        if (F.stage === 2 && !F.ending && !F.transitioning && !rt.over && rt.player.u.alive) run();
      });
      afterGate(1, () => rt.say('日根野弘就', '徳川の先手が田を渡って寄せる。土橋の口を固めよ', 3.2));
      // 11/18 K306（戦の作法・一統記14巻）：寄せる前の言葉戦い。悪口で砦から誘い出そうとする
      for (const s of rt.kmSmoke || []) rt.world.removeSmokeColumn?.(s);
      rt.kmSmoke = null;
      //   11/18 k41：2.2・5.4秒では着陣の知らせ七つの後ろに並び字幕が25秒遅れた（描かずの通し）→待ち列が掃けた14・19秒へ
      afterGate(14, () => rt.say('徳川の足軽', '猿の砦に籠る腰抜けども！　悔しければ田へ出て参れ！', 2.8));
      afterGate(19, () => rt.say('稲葉一鉄', '悪口に乗るな。柵の内で待て。来る者だけを突け', 2.8));
      F.gateWaves = [];
      // 小牧山の麓から田を渡って寄せる組（柵越しの打ち合い。大軍は動かない）
      const send = (i) => { if (F.stage !== 2) return; const g = this.wave(rt, { x: GATE.x - 22 + (i % 3) * 22, z: (K1212WZ ? 52 : 78) * WD + (i % 2) * 8 }, 12, { x: GATE.x, z: GATE.z + 2 }, i === 3 ? '榊原康政の手' : '徳川勢', undefined, true); if (g) { g.anchor = { x: GATE.x - 8 + (i % 3) * 8, z: GATE.z + 12 }; F.gateWaves.push(g); } };
      // 11/18 クラウド持ち主 act bot（161秒・3回に1回）：榊原の手が生まれた所の南 (-93,96)（家康の本陣の前）で十人重なり止まった。止まった寄せ手は行き先を消すと持ち場（生まれた所）へ戻って固まる→持ち場を木戸の前の田に置く
      // 12/12 15:35 UTC クラウド 小牧の持ち主（天王寺の関所 ✕：段2 の五十七秒、本人の百 m 内の敵 46 人でも斬り合い 0）：寄せ手は小牧山の麓 z=125 から木戸まで百三十 m を歩き、
      //   着く前に段が替わっていた→出所を堀の前の田の南 z=83（夜討ちの鉄砲組の後ろ・木戸から八十五 m）へ寄せる。数・刻・強さは同じ。?k1212wz=0 で前
      afterGate(4, () => { send(1); rt.army.play('toki', { x: GATE.x, z: 70 * WD }, 1.2); rt.say('物見', '小牧山から徳川の手！　田を渡って来る！', 2.6); });
      // 12/12 19時 UTC クラウド 小牧の持ち主（天王寺の関所 ✕：段2 の六十五秒 本人の百 m の敵 41 でも斬り合い 0）：一の手（四秒・十二人）は共通の K781 で出所に待たされ、
      //   二の手（十八秒）と合わせて二十人になるまで動かず、K712 で百二十 m 先から歩いて着く前に段が替わっていた→二の手も四秒に一の手と一緒に出す（二十四人の一つの波。数・強さは同じ）。?k1212w2=0 で前
      afterGate(K1212W2 ? 4.3 : 18, () => send(0));
      afterGate(34, () => { send(2); rt.army.play('volley', { x: GATE.x - 30, z: 60 * WD }, 1.0); });
      afterGate(52, () => { send(3); rt.say('物見', '榊原の旗！　「無」の字の旗が寄せて来る！', 2.8); });
      F.inside = 0;
      // 11/18 21:20 クラウド 小牧の持ち主（K281・描かずの通し）：九十秒に本人から30〜60m の本物の敵が1人（寄せ手は木戸の二十m 内に寄り、帯は空）。
      //   二の手の鉄砲組を夜討ちの初めから堀の前の田（木戸の南四十四 m）に篝と並べて控えさせる（段3 で放つ）。控える間は寄せず撃たず、全力の下知からも外す
      if (TRIM_CAP && rt.player?.u) this.memTrim(rt, 40);   // 11/28 控えの三組の出る前に空ける（K564）
      if (!live(F.guns)) F.guns = gunLine(rt, F, K1212KQ);   // 段2 の控えは一コマ二人ずつ（段3 で作る時は人数をすぐ数えるので一度に）
      //   鉄砲組の脇に夜討ちの後詰の槍（先鋒＝寄せ手・二線＝鉄砲・後詰＝槍の層）。控える間は寄せない。段3 の初めに小牧山へ退く
      if (!live(F.gateRear)) {
        F.gateRear = enemyGroup(rt, { faction: 'tokugawa', name: '夜討ちの後詰', anchor: { x: FIELD.x - 14, z: FIELD.z + 4 }, facing: Math.PI, fleeDir: { x: 0, z: 1 }, width: 10, formation: 'yari', morale: 85, dmgMult: 0.35,
          order: 'hold', seekRange: 0, aggro: 0, queue: 'rest' }, dressT([{ type: 'ashigaru', n: MEM_BUDGET.real ? 6 : 19, o: { flagScale: 1 } }, { type: 'samurai', n: 5 }]));
        //   11/22 14時 同（K564）：夜討ちの初めに控えの三組（鉄砲組・後詰・二の列 四十六人）が一度に出て ?mem=3 の六十〜九十秒に 210〜229 →記憶の少ない携帯だけ後詰の槍を十一→六・鉄砲組と二の列の槍を減らす（鉄砲の数は同じ）
        //   11/22 クラウド 小牧の持ち主（K564）：記憶の少ない携帯（?mem=3・予算180）は九十秒の夜討ちで本物 226 →控えるだけの後詰の槍を前の十五…十六人に戻す（パソコンと記憶の多い端末は二十四人のまま）
        //   11/18 22:25 クラウド 小牧の持ち主（K281）：九十秒の30〜60m の本物の敵が31人で四十に届かない→後詰の槍を十五→二十四人に（控えたまま寄せない）
        F.gateRear.campGuard = true; F.gateRear.stay = true;
      }
      //   11/18 23:05 クラウド 小牧の持ち主（K281・描かずの通し）：九十秒の30〜60m の本物の敵が32人（鉄砲組13・後詰19）で四十に届かない→
      //   段3 で出る鉄砲の二の列を夜討ちの初めから田の奥（木戸の南五十二 m）に控えさせる（数は増やさず、出る時を早めるだけ。段3 の二十秒で放つ）
      //   23:30 同：本人が木戸の内（木戸の北二 m）に立つと後詰（六十 m）と二の列（七十 m）が帯の外で26人の回→段2 の控えは木戸から五十〜五十五 m に寄せる（段3 で元の場へ）
      if (!live(F.guns2) && !live(F.guns2pre)) { F.guns2pre = guns2Line(rt, true); F.guns2pre.anchor = { x: FIELD.x + 10, z: FIELD.z + 8 }; F.guns2pre.campGuard = true; F.guns2pre.stay = true; F.guns2pre.seekRange = 0; F.guns2pre.aggro = 0; }
    } else if (n === 3) {
      if (F._kmFortSoft != null && F.fort) F.fort.dmgMult = F._kmFortSoft;
      countFallen(rt);
      F.gunDead0 = F.fallen[1];
      rt.say('日根野弘就', '堀の前に鉄砲を並べおった。打って出て追い払え', 2.8);
      // 段2から田に控えていた鉄砲組（gunLine）をここで放つ。続きから始めた時など、まだ無ければ作る
      if (!live(F.guns)) F.guns = gunLine(rt, F);
      F.guns.campGuard = false; F.guns.stay = false; F.guns.seekRange = 30; F.guns.aggro = 10; F.guns.order = 'hold'; F.guns.anchor = { ...FIELD };
      F.gunsN = aliveN(F.guns);
      if (!F.waves.includes(F.guns)) F.waves.push(F.guns);
      //   11/18 22:30 クラウド 小牧の持ち主（K281）：段3 の初めに後詰が退くと、二百秒の30〜60m の本物の敵が4〜22人に落ちた→後詰は田の奥に控えたまま、両列が退く時に一緒に退く
      if (live(F.gateRear)) { const g = F.gateRear; if (!F.waves.includes(g)) F.waves.push(g);
        //   11/18 23:05 同（K281）：田の奥と言っても田の真ん中から二十 m で、本人が田へ出ると三十 m の内に入り二百秒の帯が36人だった→後詰を田の南三十八 m へ下げて控える（二の列の後ろの層）
        g.anchor = { x: FIELD.x - 14, z: FIELD.z + 36 }; g.dest = { ...g.anchor }; }
      // 木戸をまたぐ横隊で出すと、後列が柵へ回り込んで重なる。砦の内から二列で土橋を渡り、田で横隊に開く。
      //   12/12 11時 UTC クラウド 小牧の持ち主（_f19_hikkakari・描かず・iPhone 横の真似）：段3 に入るコマで打出の組十六人を一度に組み 47ms（107.4秒）
      //   →一コマ二人ずつ（bhelp の queue 'rest'・0.4秒ほどで揃う。数・並び・強さ・道は同じ）。?k1212kq=0 で前
      F.sortie = allyGroup(rt, { faction: 'oda', name: '打出の組', fullStrength: true, anchor: { x: GATE.x, z: GATE.z - 10 }, facing: 0, width: 6, formation: 'column', colW: 2, roadColumn: true, aggro: 12, seekRange: 45, speed: 4.2, order: 'path', ...kmKeep(16), noRout: true, dmgMult: 0.5, ...(K1219SO ? { noGuard: true } : {}), ...(K1212KQ ? { queue: 'rest' } : {}) },
        fl([{ type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'samurai', n: 3 }, { type: 'gun', n: 3 }], 'toyotomi'));
      kmHold(F.sortie);
      F.sortie.path = [[GATE.x, GATE.z - 10], [GATE.x, 20], [FIELD.x, FIELD.z - 4]];
      // 土橋を抜けるまでは隊列を保つ。柵越しの敵へ散って後列を塞がせない。
      F.sortie.march = true; F.sortie.keepMoveOrder = true;
      F.sortie.onArrive = (q) => { q.path = null; q.march = false; q.keepMoveOrder = false; q.formation = 'line'; q.order = 'attack'; if (q._soSeek) { q.seekRange = q._soSeek[0]; q.aggro = q._soSeek[1]; q._soSeek = null; } };
      //   12/13 01時 UTC 同（K1213SO）：柵の内から四十五 m 先の鉄砲を的に取った兵が列を離れ、共通の列の伸びの待ちで組が四十秒かけて三十七 m しか進まなかった→土橋を渡り切るまでは的を取らない
      if (K1213SO) { F.sortie._soSeek = [F.sortie.seekRange, F.sortie.aggro]; F.sortie.seekRange = 0; F.sortie.aggro = 3; }
      //   12/19 05時 UTC クラウド 小牧の持ち主（天王寺の関所の描かずの跡：段3 の四十八秒、打出の組は砦の奥 z≈-31 から一秒一 m ほどしか進まず、
      //   本人が一人で田 (-110,66) へ出て鉄砲組を崩し終えた後に田の手前 z≈24 へ着いた＝斬り合い 中央 0〜1）。縦隊は少し伸びると歩みを三割に落とし（共通の列の伸びの待ち）、
      //   一コマ二人ずつ組む兵を共通の「見える所に湧かせない」（battle.js guardSpawn）が九十 m 余り遠くへ移し（列の伸び 98 m）、先頭がその者を待ち続けていた→
      //   この組は砦の内の木戸の北（本人の後ろ・柵の陰）でそのまま組み（noGuard）、列の伸びを十四 m 多めに許して駆けて出る（数・道・強さは同じ）。?k1219so=0 で前
      if (K1219SO) { F.sortie.tailTol = 14; F.sortie.speed = 5; }
      //   12/19 07時半 UTC 同（関所の描かずの跡：段3 に入って三十三秒、打出の組は木戸の奥 z≈-24 から田の手前 z≈17 まで一秒一 m 余りでしか進まず、
      //   縦隊を解く前に本人が二の列の際まで出て、組が鉄砲へ寄る前に段が終わった。共通の歩みの待ち（marchPace：持ち場から遅れた兵を待って止まる・歩みを六割五分に落とす）の輪）→
      //   この組は「駆けて寄せる」隊（共通の paceFree・遅れた兵は駆けて追い付く）にする（数・道・強さは同じ）。?k1219sp=0 で前
      if (K1219SP) F.sortie.paceFree = true;
      //   同（跡）：縦隊を解いて持ち場を田（FIELD の手前）へ置いても、共通の隊の頭の「かかれの隊は持ち場を今いる所へ寄せる」（ai.js loose）が
      //   堀と柵の向こうの鉄砲を的に取れず（塀越し）、持ち場を組の真ん中 z≈34 へ引き戻し、組が田の際 z≈21〜26 に十五秒留まった→この組は隊の頭を切る（noAI・兵は各々の間合い四十五 m で掛かる）。?k1219sn=0 で前
      if (K1219SN) { const oa = F.sortie.onArrive; F.sortie.onArrive = (q) => { oa(q); q.noAI = true; }; }
      //   12/19 08時半 UTC 同（関所の描かずの跡：本人が一人で二の列を崩し、段3 が四十九秒で終わる＝打出の組が二の列へ着く前・斬り合い 中央 3〜4）→
      //   打出の組が田へ着いて二の列の十六 m 内へ寄るまでは、二の列は崩れても退かず踏み止まり、段も終わらない（段に入って七十五秒で頭打ち）。?k1219sw=0 で前
      if (K1219SW) { const ob = F.sortie.onArrive; F.sortie.onArrive = (q) => { ob(q); q._soArr = true; }; }
      rt.army.play('toki', { x: GATE.x, z: GATE.z + 4 }, 1.2);
    } else if (n === 4) {
      for (const g of [F.guns, F.guns2]) if (live(g)) { g.order = 'retreat'; g.dest = { x: FIELD.x, z: ZS + 20 }; }
      // 待機を解いた新手は共通の reserveFold では帰らない。小競り合いの
      // 終了でこの組も下げる。軍議へ向かう味方を柵越しに追って固まらせない。
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.honjin || !(g.isReserve || g._rsv) || !live(g)) continue;
        g.noAI = true; g.stay = false; g.focus = null; g.commanderPush = null;
        g.aggro = 0; g.seekRange = 0;
        const c = g.center();
        if (c.z < GATE.z && c.z > GATE.z - 34 && Math.abs(c.x - GATE.x) < 34) {
          g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true;
          g.dest = null; g.path = [[GATE.x, GATE.z - 18], [GATE.x, 22]]; g.pathIdx = 0;
          g.onArrive = (q) => { q.path = null; q.order = 'retreat'; q.dest = { x: GATE.x, z: ZS + 20 }; };
        } else {
          g.order = 'retreat'; g.path = null; g.dest = { x: c.x, z: ZS + 20 };
        }
        for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
        if (!F.waves.includes(g)) F.waves.push(g);
      }
      // 退路を出した組を共通側で再び敗走に替えない。木戸を通る下知を保つ。
      if (F._dr) F._dr.E.length = 0;
      // 11/16 iMac act bot：味方の新手は共通の畳みに入らず、攻めの号令のまま退く敵を追って (-86,100) で九人が一点に重なり止まった（321秒）・
      //   11/17 クラウド act bot：見えない壁の外 (-38,128) で持ち場についた組が壁へ八 m 押し戻された（253秒・23回）→壁の際の組も消す
//   11/17 クラウド：北の壁の際 (151,-126) の蒲生の備も壁へ押し戻され一点に重なった（408秒）→北と東西の際も消す
//   持ち場へ六 m 飛んだ（289秒）。小競り合いの終わりで、本人から遠い組は消し、近い組はその場で横に並んで柵を守る
      const me = rt.player?.u;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || !(g.isReserve || g._rsv) || !live(g)) continue;
        const c = g.center();
        if (!me || c.z > ZS - 14 || c.z < ZN + 14 || Math.abs(c.x) > XW - 14 || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 35 || Math.hypot(c.x - HONJIN.x, c.z - HONJIN.z) < 24) { for (const u of [...g.units]) if (u.alive && !u.gone && !seenAlly(u)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } continue; }
        g.order = 'hold'; g.stay = true; g.noAI = true; g.focus = null; g.formation = 'line'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null;
        g.aggro = 4; g.seekRange = 6;
        for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
      }
      if (live(F.sortie)) {
        // 田から横陣のまま斜めに戻すと、端の兵が堀と柵に掛かる。二列で土橋の正面から木戸へ戻す。
        F.sortie.order = 'path'; F.sortie.formation = 'column'; F.sortie.colW = 2;
        F.sortie.march = true; F.sortie.keepMoveOrder = true; F.sortie.commanderPush = null;
        for (const u of F.sortie.units) { u.target = null; u.watch = null; u.moveTo = null; }
        F.sortie.dest = null; F.sortie.path = [[GATE.x, 20], [GATE.x, GATE.z - 8]]; F.sortie.pathIdx = 0;
        F.sortie.onArrive = (q) => { q.path = null; q.march = false; q.keepMoveOrder = false; q.order = 'hold'; q.stay = true; q.facing = 0; };
      }
      rt.award((t) => t.side.push('堀の前の鉄砲組を追い払った'), '堀の前の鉄砲組を追い払った');
      for (const g of [F.guns, F.guns2, F.sortie]) if (g) { g.noMemCut = false; g.noSleepFar = false; g._rfNoSleep = false; }   // 段を終えた組は、今まで通り間引いてよい
      Council.startCouncil(rt, K);
    } else if (n === 5) Council.startOrders(rt, K);
    else if (n === 6) {
      countFallen(rt);
      F.departAllyDead0 = F.fallen[0];
      F.departFoeDead0 = F.fallen[1];
      Night.startNight(rt, K);
    }
    else if (n === 7) Night.startDawn(rt, K);
    else if (n === 8) Night.startIwasaki(rt, K);
    // 11/29 09時 クラウド 小牧の持ち主（K564）：段の替わり目（192秒 中入りの支度：森長可の陣の旗本・支度の足軽・荷駄 三十一人）で、三秒ごとの外しを待つ間に
    //   本物の兵が 274（予算の無い携帯の上限 250）。段を立てたその場で、本人の新しい所から遠い組を外す（新しい組は本人の間近なので外れない）
    if (n >= 4 && TRIM_CAP && rt.player?.u) { this.memTrim(rt); F._kmCapT = 3; }
  },

  // 主人公の連れた組（砦では羽柴の旗の下に付く）
  squad(rt, at, flag, name = '加勢の足軽') {
    const g = allyGroup(rt, { name, fullStrength: true, anchor: { ...at }, facing: 0, width: 5, aggro: 10, speed: 3.9, order: 'hold', noRout: true, dmgMult: 0.5 },
      fl([{ type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'ashigaru', n: 3 }, { type: 'samurai', n: 2 }, { type: 'gun', n: 2 }], flag));
    // 追従の下知はこの戦が出す。自動判断が「移動」を「攻撃」に戻すと、敵のいない陣の間で足が止まる。
    g.noAI = true;
    g.defMult = 2;
    return g;
  },
  // 徳川勢の一組。to へ寄せ、focus があればその者を狙う
  wave(rt, at, n, to, name = '徳川勢', focus, keep) {
    const F = rt.flags;
    // 11/22 クラウド 小牧の持ち主（K564）：記憶の少ない携帯は寄せ手の波も予算＋二十で止める（?mem=3 の九十秒 230）。寄せ手は前線なので少し越えを許す
    // 11/30 stall_kick 係 Mac（K659）：予算の無い携帯（iPhone）は上限 250 が固い。二十の越えを許すと夜討ちの初め（150秒）に 258 →出す人数の分を丸ごと先に空ける
    if (TRIM_CAP && rt.player?.u) this.memTrim(rt, MEM_BUDGET.real ? n - 20 : n);   // 11/29 予算の無い携帯も（TRIM_CAP）
    if (aliveReal(rt) + n > (MEM_BUDGET.real ? Math.min(REAL_CAP, MEM_BUDGET.real + 20) : REAL_CAP)) return null;
    const g = enemyGroup(rt, { faction: 'tokugawa', name, anchor: at, facing: Math.PI, fleeDir: { x: 0, z: 1 }, width: 6, formation: 'line', morale: 85, dmgMult: 0.36,
      order: 'attack', seekRange: 50, aggro: 14, speed: 3.6, noRout: true, ...(focus ? { focus } : {}),
      // 12/12 10時 UTC クラウド 小牧の持ち主（重さ・全アカウントの最優先）：段2 の木戸の寄せ手（十二人）を一コマで組み army.addUnit 17〜32ms（153・165秒）。
      //   一コマ二人ずつ組む（bhelp の o.queue・0.1秒ほどで揃う。数・並び・強さは同じ）。?k1212kq=0 で前
      ...(K1212KQ ? { queue: 'rest' } : {}),
      // 12/26 07時 UTC クラウド 小牧の持ち主（K1497・act bot --mobile 0649 の描かずの跡）：段2 の木戸の寄せ手が十二人の組でも二人ずつしか立たず（共通の本物の兵の上限 150・K1270 が
      //   一コマ二人ずつの呼びの度に削る）、木戸へ寄るのは一組二人＝本人は七十秒 斬る相手が無く段2 討0→木戸の寄せ手（keep）だけ書いた人数まで上限を越えて出す
      //   （共通の capKeep・capKeepWait。河田・有岡と同じ口。携帯の上限 250 の内・四組まで）。?k1226gk=0 で前
      ...(keep && K1226GK ? { capKeep: n, capKeepWait: true } : {}) }, foeKnot(n, kitOf(name)));
    if (to) g.dest = { x: to.x, z: to.z };
    F.waves.push(g);
    return g;
  },

  // 11/28 クラウド 小牧の持ち主（K564 落ちない）：毎コマの数えで ?mem=3 の夜討ち（56秒 210・89〜96秒 221〜222／予算180）。三秒ごとの外しの間に寄せ手の波・控えの組が
  //   一度に出て跳ねていた（数えの aliveReal は布陣の表と本陣を数えず、外しは全部を数える）→外しを関数に分け、組を出す前にも出す人数の分を先に外す
  memTrim(rt, extra = 0) {
    let over = extra; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
    over -= TRIM_CAP;
    if (over > 0) {
      const me = rt.player.u.pos, cam = rt.camera?.position, pt = rt.player.u.team;
      // 11/28 14時 クラウド 小牧の持ち主（K564）：?mem=4 の始めの二分 205→216 を三秒ごとに行き来（外し七人・足し七人）。将の供回り（lord_retinue.js・officerGuard）を
      //   外すと、将が一人きりと見て上限を越えても二人ずつ足し直していた（作っては捨てるの回り）。供回りは外さない
      const plain = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && !u.officerGuard && u.type !== 'busho';
      const campPlain = (u) => !u.name && !u.isPlayer && !u.isSub && !u.mounted && !u.stdHeld && !u.isStandard && !u.horse && !u.officerGuard && u.type !== 'busho';
      for (const [ally, R] of [[true, 60], [false, 80]]) {
        if (over <= 0) break;
        const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
        const farCamp = (p) => Math.hypot(p.x - me.x, p.z - me.z) > 90 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 90);
        const gs = [];
        for (const g of rt.army.groups) {
          // 11/22 14時 クラウド 小牧の持ち主（K564）：?mem=3 の九十秒の山 211〜230 のうち、布陣の表の厚みの小さな備（羽柴の後備え 二十組・三〜六人・約95人）が
          //   遠くで三人ずつ残っていた。長久手と同じく、表の備（_fujinRow）は持ち場を問わず遠ければ頭一人まで減らす
          const fill = !!g._fujinRow;
          // 11/22 16時 クラウド 小牧の持ち主（K564）：?mem=3 の九十秒の山 198〜209 のうち四十五人は、九十m 先の討てない本陣の旗本三組
          //   （家康 20・信雄 11・秀吉 14。全員 invuln・keep で外す数に入らなかった）。本陣の旗本（campGuard）は九十m 外なら大将・旗・馬を残して六人まで減らす
          const camp = !!g.campGuard;
          if (g._gunKeep) continue;
          if (g.isPlayerSquad || g.routed || (g.order !== 'hold' && !fill) || !g.units || (g.team === pt) !== ally) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          const keep = camp ? 6 : fill ? 1 : ally ? 3 : 5;
          if (us.length <= keep || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !(camp ? farCamp(u.pos) : far(u.pos)))) continue;
          let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; }
          gs.push({ us, keep, camp, d: Math.hypot(cx / us.length - me.x, cz / us.length - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us, keep, camp } of gs) {
          if (over <= 0) break;
          const cut = us.filter(camp ? campPlain : plain).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > keep; k++) { if (seenAlly(cut[k])) continue; try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
      for (const g of rt.army.groups) {
        if (over <= 0) break;
        if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
        for (const u of g.units) {
          if (over <= 0) break;
          if (!u.alive || u.gone || !plain(u) || seenAlly(u) || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 100 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) <= 100)) continue;
          try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
        }
      }
    }
  },

  update(rt, dt) {
    komakiyamaTick(rt, rt.flags.koyama);
    _vdFar = Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5);   // K1225VD
    // 12/01 K738 iMac：毎コマの巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
    const F = rt.flags;
    countFallen(rt);
    // 11/22 クラウド 小牧の持ち主（K564 落ちない）：記憶4GB の携帯（?mem=4・MEM_BUDGET.real 205）の描かずの数えで本物の兵が 30〜330秒ずっと予算越え
    //   （最多280・90秒）。長久手（b_t03b_nagakute.js）・伊賀と同じ手で、三秒ごとに本人とカメラから離れて持ち場で待つ・斬り合っていない組の名の無い徒を
    //   味方（六十m 外）→敵（八十m 外）→百m 外へ逃げ去った組の順に外す。名のある将・旗・馬・本人の組・前線は残す。記憶の多い端末とパソコンは今まで通り
    // 11/30 stall_kick 係 Mac（K659）：予算の無い携帯は三秒待つ間に控えの組の出で 258 まで越えた→半秒ごとに数えて外す（記憶の予算のある端末とパソコンは今まで通り三秒）
    if (TRIM_CAP && rt.player?.u && (F._kmCapT = (F._kmCapT || 0) - dt) <= 0) {
      F._kmCapT = MEM_BUDGET.real ? 3 : 0.5;
      this.memTrim(rt);
    }
    // 11/30 19:20 UTC stall_kick 係 iiMac（K659）：半秒の memTrim の後も mem_budget 300 --mobile 描かずで山 260・300秒 253。長島・御館と同じ共通の間引き（見えない所で待つ名の無い兵だけ・携帯だけ・パソコンは今まで通り）を重ねる
    //   越えは運び手（porter）十人の分だった（運び手を除くと 250 の内）。携帯だけ、生きた運び手の数を上限から引いて渡す（運び手は減らさず、待つ名の無い徒を外す）
    //   一秒の間に夜討ちの後詰・加勢が湧くと 254 まで越えたので、運び手を入れて越えた時はそのコマで外す（越えない間は今まで通り一秒ごと）
    if (TOUCH && rt.army) {
      let nP = 0, nA = 0; for (let _a1 = rt.army.units, _k1 = 0, u; _k1 < _a1.length && (u = _a1[_k1], true); _k1++) if (u.alive && !u.gone) { nA++; if (u.type === 'porter') nP++; }
      const capK = realCapOf(rt.def);
      if (nA > capK) F._tdCapT = 0;
      tedoMemCap(rt, dt, capK - nP);
    }
    headGroupTick(rt, dt, HEAD_GROUP);   // 本人の前に討てる組頭の小組
    // 12/12 クラウド 小牧の持ち主（描かずの台詞の記録 235秒）：④の軍議で池田恒興が「睨み合うたままでは…」と言った0.6秒後に、そばへ寄った自動の会話（auto_talk.js k400_ikeda）
    //   「中入りぞ！　遅れるな、続け！」が重なって出た（まだ中入りを決める前・同じ将の二つの台詞が一度に）→中入りの出陣（⑥）までは出さない
    if ((F.stage || 0) < 6 && F.autoTalk?.list) for (let _a0 = F.autoTalk.list, _k0 = 0; _k0 < _a0.length; _k0++) if (_a0[_k0].key === 'k400_ikeda' && !_a0[_k0].done) _a0[_k0].minT = (rt.t || 0) + 1;
    // 11/19 01:10 クラウド 小牧の持ち主 ⑥③（九十秒の写真：木戸の内で日根野・稲葉の馬二騎が木戸の口と土橋の上 (-70.6,-0.7) に立ち、
    //   寄せ手が馬の尻に隠れて一人も見えない）：守将は木戸の十一 m 後ろの左右で下知する。口の五 m 内へ出れば引き戻す（間近の敵は払える）
    if ((F.stage === 2 || F.stage === 3) && F.fort) for (let _a2 = F.fort.units, _k2 = 0, u; _k2 < _a2.length && (u = _a2[_k2], true); _k2++) {
      if (!u.alive || u.type !== 'busho' || u.pos.z < GATE.z - 5 || Math.abs(u.pos.x - GATE.x) > 14) continue;
      if (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 2.4)) continue;
      u.target = null; u.atk = null;
      u.moveTo = { x: GATE.x + (u.name === '稲葉一鉄' ? 9 : -9), z: GATE.z - 11 };
    }
    // 小牧山へ退く組は南の境で去る。壁へ押し戻すと、退却先へ届かず田に残り続ける
    for (let _a3 = F.waves, _k3 = 0, g; _k3 < _a3.length && (g = _a3[_k3], true); _k3++) {
      // 11/17 クラウド act bot：本陣 (-100,94) へ退いた新手が着いて十二人で重なり止まった（306秒）→本陣に着いた退く兵も去る
      // 組頭を失って崩れた組は、共通処理が退却の下知を「敗走」に替える。敗走も南の境で去らせる。
      // 11/18 08時 クラウド持ち主 act bot（201秒）：退く榊原の手が本陣の手前 (-84,98) で七人重なり止まった（本陣の陣幕と旗本の前で詰まる）→本陣の十八 m 内で去らせる
      if (g.order !== 'retreat' && g.order !== 'flee') continue;
      for (let _a4 = g.units, _k4 = 0, u; _k4 < _a4.length && (u = _a4[_k4], true); _k4++) if (u.alive && !u.gone && (u.pos.z >= ZS - 2 || (u.pos.x < -XW + 4 && g.dest?.x < -60 * WD) || Math.hypot(u.pos.x - HONJIN.x, u.pos.z - HONJIN.z) < 18)) rt.army.despawn(u);
    }
    // 11/17 クラウド レ三 act bot：敵の鉄砲の新手が西の壁の外 (-165,45) に出て壁へ七 m 押し戻された（214秒）→壁の外の敵の兵は去らせる
    // 11/29 07:05 UTC クラウド 小牧の持ち主（K582・K658）：続きの段の「列の後ろに付く徳川の鉄砲組」が出た刻に〔済〕（0秒）の訳。描かずの act bot の記録で、
    //   組の真ん中が出所から奥へ三十 m 余り伸びて南の壁の外 (11,125) に立ち、次のコマにここ（下の南の掃除）で八人とも去らされ、段が零秒で済んでいた。
    //   今の続きの段の組（rt.flags.dp.cur.groups）は去らせず、walls() の一コマ0.2m の寄せで壁の内へ戻す（攻めの号令なので本人の方へ歩いて来る）
    const dpNow = rt.flags.k652m === 'on' ? (rt.flags.dp?.cur?.groups || null) : null;
    for (let _a5 = rt.army.groups, _k5 = 0, g; _k5 < _a5.length && (g = _a5[_k5], true); _k5++) {
      if (g.team !== 1 || g.honjin || !live(g) || (dpNow && dpNow.includes(g))) continue;
      for (let _a6 = g.units, _k6 = 0, u; _k6 < _a6.length && (u = _a6[_k6], true); _k6++) if (u.alive && !u.gone && Math.abs(u.pos.x) > XW + 1) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    }
    // 11/17 クラウド レ三 act bot：敵の退く足軽が (6,59) で味方に挟まれ二十秒動かなかった（304秒）→退く敵が十五秒一歩も動かなければ去らせる
    F._rtStk = F._rtStk || new Map();
    // 12/12 クラウド 小牧の持ち主（重さ・記憶）：退くのを止めた兵・去った兵・討たれた兵の印が Map に残り続け、消えた兵の体を掴んだままだった→二秒ごとに外す
    if ((F._rtStkT = (F._rtStkT || 0) - dt) <= 0) {
      F._rtStkT = 2;
      for (const u of F._rtStk.keys()) if (!u.alive || u.gone || !u.group || (u.group.order !== 'retreat' && u.group.order !== 'flee')) F._rtStk.delete(u);
    }
    for (let _a7 = rt.army.groups, _k7 = 0, g; _k7 < _a7.length && (g = _a7[_k7], true); _k7++) {
      if (g.team !== 1 || g.honjin || (g.order !== 'retreat' && g.order !== 'flee')) continue;
      for (let _a8 = g.units, _k8 = 0, u; _k8 < _a8.length && (u = _a8[_k8], true); _k8++) {
        if (!u.alive || u.gone) continue;
        const m = F._rtStk.get(u);
        if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { F._rtStk.set(u, { x: u.pos.x, z: u.pos.z, t: 0 }); continue; }
        m.t += dt;
        if (m.t > 15) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } F._rtStk.delete(u); }
      }
    }
    // 11/17 クラウド act bot：後から来る味方の備（蒲生の備）が北の壁の外 (151,-127) に置かれ、壁へ押し戻され一点に重なった（430秒）。壁の外の味方の新手は去らせる
    // 11/18 クラウド（act bot 232・375秒）：味方の新手が退く敵を追って持ち場（anchor）を壁の際 (-35,128) に取り、壁へ八 m 押し戻された。
    //   味方の持ち場と行き先は壁の六 m 内へ収める（兵が壁の外の持ち場へ並びに行かない）
    const cl = (p) => (!p || (p.z <= ZS - 6 && p.z >= ZN + 6 && Math.abs(p.x) <= XW - 6)) ? p : { ...p, x: Math.max(-XW + 6, Math.min(XW - 6, p.x)), z: Math.max(ZN + 6, Math.min(ZS - 6, p.z)) };
    for (let _a9 = rt.army.groups, _k9 = 0, g; _k9 < _a9.length && (g = _a9[_k9], true); _k9++) {
      if (g.team !== 0 || g.honjin || g.order === 'retreat' || g.order === 'flee' || g.units?.some((u) => u.isPlayer)) continue;
      g.anchor = cl(g.anchor); g.dest = cl(g.dest);
    }
    for (let _a10 = rt.army.groups, _k10 = 0, g; _k10 < _a10.length && (g = _a10[_k10], true); _k10++) {
      if (g.team !== 0 || g.honjin || g.units?.some((u) => u.isPlayer) || !live(g)) continue;   // 置き場の備（_far）も
      const c = g.center();
      if (c.z < ZN + 2 || Math.abs(c.x) > XW - 2) for (let _a11 = [...g.units], _k11 = 0, u; _k11 < _a11.length && (u = _a11[_k11], true); _k11++) if (u.alive && !u.gone && !seenAlly(u)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
      // 11/18 クラウド act bot（268秒）：退く敵を追った味方の新手が南の壁の外 (-90,127) に出て、壁へ八 m 押し戻された（9回）。南の壁を越えた味方は一人ずつ去らせる
      // 11/21 クラウド小牧（K564 掃除の跳ね）：despawn は g.units を縮めない（印を付けるだけ）ので、毎コマ全部の隊の写し [...g.units] を作らずそのまま回す
      else for (let _a12 = g.units, _k12 = 0, u; _k12 < _a12.length && (u = _a12[_k12], true); _k12++) if (u.alive && !u.gone && u.pos.z > ZS + 1 && !seenAlly(u)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    }
    // 同じく 361秒：攻めの号令の徳川の備（榊原康政の備）の兵が南の壁の外 (-95,135) から壁へ十五 m 押し戻された。壁の外で攻めに出た敵の兵も去らせる（本陣と持ち場の備は残す）
    for (let _a13 = rt.army.groups, _k13 = 0, g; _k13 < _a13.length && (g = _a13[_k13], true); _k13++) {
      if (g.team !== 1 || g.honjin || g.order !== 'attack' || !live(g) || (dpNow && dpNow.includes(g))) continue;
      // 12/05 クラウド 小牧の持ち主：名のある将（岩崎城の丹羽氏重）は消さない（壁が押し戻す）
      for (let _a14 = g.units, _k14 = 0, u; _k14 < _a14.length && (u = _a14[_k14], true); _k14++) if (u.alive && !u.gone && !u.name && u.pos.z > ZS + 1) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    }
    // 11/18 クラウド act bot：軍議の段（341〜501秒）に、田の端 (-93,50) で味方の新手の残り一、二人が攻めの号令のまま百六十秒立ち尽くした。
    //   田の戦の後は、本人から四十 m より遠く十二秒動かない三人以下の味方の組を去らせる
    const me0 = rt.player?.u;
    if (F.stage >= 4 && me0) for (let _a15 = rt.army.groups, _k15 = 0, g; _k15 < _a15.length && (g = _a15[_k15], true); _k15++) {
      if (g.team !== 0 || g.honjin || g.order !== 'attack' || g === F.sortie || g.units?.some((u) => u.isPlayer) || !live(g) || aliveN(g) > 3) continue;
      const c = g.center(), L = g._still0;
      if (!L || Math.hypot(c.x - L.x, c.z - L.z) > 2) { g._still0 = { x: c.x, z: c.z, t: rt.t || 0 }; continue; }
      if ((rt.t || 0) - L.t < 12 || Math.hypot(c.x - me0.pos.x, c.z - me0.pos.z) < 40) continue;
      for (let _a16 = [...g.units], _k16 = 0, u; _k16 < _a16.length && (u = _a16[_k16], true); _k16++) if (u.alive && !u.gone && !seenAlly(u)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    }
    // 11/17 クラウド act bot：榊原の手が寄せ場 (-93,96) で攻めの号令のまま二十秒重なって立った（161秒）→十秒動かない寄せ手は主人公へ向ける
    for (let _pass17 = 0; _pass17 < 2; _pass17++) {
      const _a17 = _pass17 === 0 ? F.waves : F.gateWaves;
      if (!_a17) continue;
      for (let _k17 = 0, g; _k17 < _a17.length && (g = _a17[_k17], true); _k17++) {
      if (g.team !== 1 || g.order !== 'attack' || !live(g) || !rt.player?.u?.alive) continue;
      const c = g.center(), L = g._still;
      if (!L || Math.hypot(c.x - L.x, c.z - L.z) > 2) { g._still = { x: c.x, z: c.z, t: rt.t || 0 }; continue; }
      // 11/18 クラウド持ち主 act bot（161秒・6回に2回）：榊原の手が家康の本陣の前 (-94,96) で十人重なり止まった（行き先は本陣の脇2m）。本陣の十四 m 内で止まった寄せ手は陣へ帰ったとみなし去らせる
      if ((rt.t || 0) - L.t > 6 && Math.hypot(c.x - HONJIN.x, c.z - HONJIN.z) < 14) { for (let _a18 = [...g.units], _k18 = 0, u; _k18 < _a18.length && (u = _a18[_k18], true); _k18++) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } g._still = null; continue; }
      if ((rt.t || 0) - L.t > 6) { g.focus = rt.player.u; g.dest = null; g.seekRange = 80; g._still = null; }
      }
    }
    // 11/29 04時 UTC クラウド 小牧の持ち主（act bot --mobile 4本中3本・466〜481秒★★）：布陣の「徳川の二の備 2」の残り五人が攻めの号令・行き先無しのまま
    //   家康の本陣の前 (-87,100) で三組重なって止まった（寄せ手の波でないので上の「本陣の前で止まった寄せ手は去らせる」に入らない）。
    //   波でない敵の組も、六人以下で本陣の十八 m 内に六秒動かなければ陣へ帰ったとみなし去らせる（数・強さは同じ）
    for (let _a19 = rt.army.groups, _k19 = 0, g; _k19 < _a19.length && (g = _a19[_k19], true); _k19++) {
      // 11/29 08:40 UTC クラウド 小牧の持ち主（act bot --mobile 501秒★★）：「織田信雄の備 2」の十人が本陣の十七 m 前 (-88,82) で六組重なり止まり。六人より多いので外れていた→十二人まで
      if (g.team !== 1 || g.honjin || g.order !== 'attack' || !live(g) || aliveN(g) > 12 || (F.waves || []).includes(g) || (F.gateWaves || []).includes(g) || (dpNow && dpNow.includes(g))) continue;
      const c = g.center();
      // 11/29 07:15 UTC クラウド 小牧の持ち主（K582・act bot --mobile 6戦に1戦 557秒★★）：続きの段（岩崎の道・本人 (40,70) あたり）の間に、
      //   布陣の「織田信雄の備 2」の残り五人が本陣から三十七 m の (-63,88) で攻めの号令のまま三組重なって止まった（本人から百 m 余り・遠くの粗い動き）。
      //   続きの段の間は、本人から八十 m より遠い所でも同じく六秒動かなければ陣へ帰ったとみなす（数・強さは同じ・今の段の組は外す）
      // 12/05 09:20 UTC クラウド 小牧の持ち主（act bot 0914 396秒★★）：⑥〜⑧（本人は東の中入りの道）の間にも「織田信雄の備 2 二」六人が本陣の二十八 m 前 (-72,101) で四組重なり止まった→⑥からも同じく本人から八十 m より遠ければ六秒で陣へ帰ったとみなす
      const P = rt.player?.u?.pos, farDp = (F.k652m === 'on' || (F.stage || 0) >= 6) && P && Math.hypot(c.x - P.x, c.z - P.z) > 80 && !(F.dp?.cur?.groups || []).includes(g);
      if (Math.hypot(c.x - HONJIN.x, c.z - HONJIN.z) >= 18 && !farDp) { g._stillH = null; continue; }
      const L = g._stillH;
      if (!L || Math.hypot(c.x - L.x, c.z - L.z) > 2) { g._stillH = { x: c.x, z: c.z, t: rt.t || 0 }; continue; }
      if ((rt.t || 0) - L.t > 6) { for (let _a20 = g.units, _k20 = 0, u; _k20 < _a20.length && (u = _a20[_k20], true); _k20++) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } g._stillH = null; }
    }
    // 11/18 クラウドシ五（act bot 241秒）：段の切り替わり中は壁が効かず、味方の新手が壁の外 z=127 へ流れ、戻った時に 7m 飛んだ→壁は早戻りの前に毎コマ効かせる
    walls(rt, XW, ZN, ZS, true);
    // 討死直後も戦場は動くが、本人の任務・知らせ・増援は先へ進めない。
    if (F.ending || rt.over || !rt.player.u.alive || !F.stage || F.transitioning) return;
    const P = rt.player.u;
    // 11/21 クラウド 小牧の持ち主（K564 重さ）：壁は上で毎コマ一度効かせてあるので、同じコマの二度目（全兵を二度なめる）は外した
    // 連れた兵は主人公の脇に付く
    if ((F.menT = (F.menT || 0) - dt) <= 0) {
      F.menT = 0.5;
      followMen(rt);
    }
    // 目標は木戸の守りと鉄砲組の排除。配下の討死は損害として残し、
    // 目標に無い「組の生存人数」で、戦える本人まで敗北にしない（十一1）。
    const el = rt.t - F.st0, K = this.ctx(rt);
    if (F.stage === 1) Camp.tickCamp(rt, K);
    else if (F.stage === 2) {
      // 12/13 クラウド 小牧の持ち主（天王寺の関所の描かずの跡：段2 の寄せ手十二人が砦の兵に十秒ほどで三人まで討たれ、木戸の斬り合いが途切れ途切れ・中央 1）：
      //   夜討ちの間は砦の兵の刃を五割五分にし、土橋の口の槍合わせを長く保つ（寄せ手の数・強さ・刻は同じ。段3 で戻す）。?k1213fs=0 で前
      if (K1213FS && F.fort && F._kmFortSoft == null) { F._kmFortSoft = F.fort.dmgMult ?? 1; F.fort.dmgMult = F._kmFortSoft * 0.55; }
      // 12/25 15時半 UTC クラウド 小牧の持ち主（K1497 kaito 12/25「易しすぎ」・kaito 12/06「何もしなくても段が進む」：act bot 1501・1509 の六本とも段1・段2 が本人の討0 で進み、
      //   『二重堀の砦の柵を守る』が〔済〕＝寄せ手が木戸に着く前に砦の兵が討ち、本人は柵の内で斬る相手が無かった）→本人がこの段で二人討つまでは砦の兵の刃をさらに三割に
      //   （寄せ手が土橋を渡って木戸で本人と槍を合わせる。寄せ手の数・強さ・刻は同じ。二人討てば五割五分へ戻す）。?k1225kg=0 で前
      if (K1225KG && F.fort && F._kmFortSoft != null) F.fort.dmgMult = F._kmFortSoft * ((rt.stats?.kills || 0) - (F.k1211km0 ?? (rt.stats?.kills || 0)) >= 2 ? 0.55 : 0.3);
      // 12/26 06時半 UTC クラウド 小牧の持ち主（K1497 の続き・05:05 の回の残り：段2 討0 が六遊びに五つ＝砦の刃を三割にしても、連れと柵の内の味方が土橋の寄せ手を先に討ち、
      //   本人は木戸で斬る相手が無いまま四組が崩れて引く）→本人がこの段で二人討つまで、寄せ手の組が受ける本人でない兵の刃を三割五分に（共通の口 npcTakeMult・段1・段3 と同じ）。
      //   数・強さ・寄せ方・刻は同じ。二人討てば前のとおり。段の後へ持ち越さない。?k1226s2=0 で前
      if (K1226S2) {
        const m = (rt.stats?.kills || 0) - (F.k1211km0 ?? (rt.stats?.kills || 0)) < 2 ? 0.35 : null;
        for (const g of F.gateWaves || []) if (g && g.npcTakeMult !== m) g.npcTakeMult = m;
        if (K1756KM) for (const g of [F.guns, F.guns2pre, F.gateRear]) if (g && g.npcTakeMult !== 0.35) g.npcTakeMult = 0.35;   // 控えの列は段3 の相手＝味方に先に討ち減らさせない
        //   描かずの跡（act bot 0636）：本人は木戸の印 (-110,-9) に七十秒立ち、二十五 m 内の敵が一度も無かった（寄せ手は田の奥で味方と組み、木戸へ来ない）
        //   →二人討つまでは寄せ手の組に本人を的に持たせる（共通の focus・focusMeFirst・田野・道明寺と同じ口）。引く時は withdrawGateWave が外す
        if (m && P.alive && !F.gateWithdrawn) for (const g of F.gateWaves || []) {
          if (!g || !live(g) || g.order === 'retreat' || g.routed) continue;
          g.focus = P; g.focusMeFirst = true; g.focusMeRange = 30; g.seekRange = Math.max(g.seekRange || 0, 70);
        }
      }
      // 12/05 クラウド小牧の持ち主（act bot 0407 92秒：木戸の内の印に着いて六秒、台詞も敵も無かった＝寄せ手は田の奥 z=78 から歩く間）：
      //   着いたら田の向こうの鉄砲が柵へ一斉に撃ちかけ、稲葉一鉄が柵の陰に寄れと言う（敵の数と時刻は変えない）
      if (!F.km2Arr && el < 14 && P.alive && dist(P.pos, { x: GATE.x, z: GATE.z - 2 }) < 7) {
        F.km2Arr = true;
        rt.army.play('volley', { x: GATE.x - 10, z: 64 }, 0.9);
        rt.say('稲葉一鉄', '柵の陰に寄れ。田の向こうから撃ちかけて来るぞ', 2.6);
      }
      // 田に控える鉄砲組へ本人か味方が十六 m 内に寄れば、控えを解いて応じさせる（棒立ちで討たれない）
      if (F.guns?.campGuard && live(F.guns)) {
        const c = F.guns.center();
        //   （砦の兵が寄せ手を追って田へ出ても、それでは解かない：解くと砦の兵と撃ち合って四十七秒で崩れ、九十秒の帯が空いた）
        //   組の兵が寄せ手を追って田へ出ただけでも解かない（九十秒に組が十六 m 内へ寄り、控えが解けて帯が空いた）。解くのは本人だけ
        if (P.alive && !P.gone && P.team === 0 && !P.fleeing && P.isPlayer && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 16) {
          for (const g of [F.guns, F.gateRear]) if (g) { g.campGuard = false; g.stay = false; g.seekRange = 30; g.aggro = 10; }
          F.guns.anchor = { ...FIELD };
        }
      }
      // 抵抗を続ける敵八人が砦の中（木戸より北）に居座れば木戸を破られる。
      // 押し返して退く兵や、戦を離れた負傷兵では敗北にしない。
      let inside = 0;
      for (const g of F.gateWaves) {
        if (!resistingN(g)) continue;
        // 北の背面を抜けて追う兵は砦を占めていない。楽田への道まで侵入扱いにしない。
        for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && u.pos.z < GATE.z - 3 && u.pos.z > GATE.z - 30 && Math.abs(u.pos.x - GATE.x) < 34) inside++;
      }
      F.inT = inside >= 8 ? (F.inT || 0) + dt : 0;   // 八人が十秒、砦の中に居座れば破られた（主人公を追って一瞬入るだけでは負けにしない）
      if (F.inT > 10) return this.lose(rt, '木戸を破られた');
      if (!F.inabaSaid) for (const g of F.gateWaves) {
        if (!resistingN(g)) continue;
        for (const u of g.units) if (!F.inabaSaid && u.alive && !u.gone && !u.fleeing && !u.woundOut && dist(u.pos, GATE) < 12) {
          F.inabaSaid = true; rt.say('稲葉一鉄', 'うろたえるな！　土橋は狭い。渡る者から一人ずつ突け', 3);
        }
      }
      // 11/15 K338（天王寺・岡山の押し寄せ方）：本人の六十 m の内の敵が薄い間は、小牧山の麓から新手を土橋へ続けて寄せる（四組まで・百十秒まで）
      // 12/25 06時 UTC クラウド 小牧の持ち主（act bot --mobile 0629 の185秒★★「行き先の印に着いても六秒なにも起きない」＝段2 の四十二秒、本人が木戸の印に着いたが
      //   寄せ手は田の奥で、新手は八秒ごとの刻と六十 m の数でしか出ず、五十五秒の引きまで台詞も敵も無かった）→木戸の印に着いて二十五 m 内に敵が三秒いなければ、
      //   その場で次の新手を出し物見が告げる（組の数・強さ・出所は同じ。四組を出し切った後は何もしない）。?k1225gw=0 で前
      const gwNow = K1225GW && el > 12 && el < 55 && !F.gateWithdrawn && (F.gfN || 0) < 4 && dist(P.pos, GATE) < 18 && (F.kmQuiet || 0) > 3 && !(F._gwT > 0);
      if (K1225GW && F._gwT > 0) F._gwT -= dt;
      if (gwNow) { F.gfT = 0; F._gwT = 12; rt.say('物見', '小牧山の麓から新手！　土橋へ寄せて来るぞ', 2.4); }
      if (el > 12 && el < 55 && (F.gfT = (F.gfT || 0) - dt) <= 0) {
        F.gfT = 8;
        let eN = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.fleeing && !u.group?.honjin && dist(u.pos, P.pos) < 60) eN++;
        if ((eN < 18 || gwNow) && (F.gfN || 0) < 4) {
          const i = F.gfN = (F.gfN || 0) + 1;
          const g = this.wave(rt, { x: GATE.x - 30 + (i % 3) * 30, z: 84 }, 12, { x: GATE.x, z: GATE.z + 2 }, i === 2 ? '奥平信昌の手' : '徳川勢の新手', undefined, true);
          if (g) { g.anchor = { x: GATE.x - 8 + (i % 3) * 8, z: GATE.z + 12 }; F.gateWaves.push(g); rt.army.play('toki', { x: GATE.x, z: 70 }, 0.9); }
        }
      }
      const atGate = dist(P.pos, GATE) < 18;
      if (atGate) F.gateHeldT = (F.gateHeldT || 0) + dt;
      // 12/11 クラウドわ（kaito_play_1211 の16・17「何もしないのに任務が済む」）：木戸に立つだけで七十五・九十五秒の時の切りで引いていた
      //   （描かずの mission_match 117→192秒・本人の討ちを見ず）→時の切りで引かせるのは、本人がこの段で二人討った後か、
      //   木戸の二十五 m 内に寄る敵が八秒いない時だけ（寄せの四組を守り切った時の締めは前のまま・?k1211km=0 で前）
      if (F.k1211km0 == null) F.k1211km0 = rt.stats?.kills || 0;
      F.kmQuiet = !rt.army.nearestEnemy(rt.player.u, 25, (o) => !o.isStruct && !o.fleeing && !o.woundOut) ? (F.kmQuiet || 0) + dt : 0;
      // 12/26 07時 UTC クラウド 小牧の持ち主（K1497・前の回の残り「段2 討0 が六つに五つ」）：描かずの跡（prototype/tools/_komaki_s2trace.mjs）で寄せ手は木戸まで百三十 m を
      //   六十秒かけて歩き、その間『木戸の二十五 m 内に敵が八秒いない』で守った事になり、着いた寄せ手は砦の兵と連れが先に討っていた→
      //   刃と的は上の K1226S2・寄せ手の数は K1226GK（同じ時刻の別の回）。ここは引かせるのを本人の二人討ちの後にする（百四十秒を過ぎれば前のとおり＝止まらない）。数・強さ・刻・出所は同じ。?k1226g2=0 で前
      const mine2 = (rt.stats?.kills || 0) - F.k1211km0 >= 2;
      const g2ok = !K1226G2 || mine2 || el > 140;
      const gateMine = !K1211KM || mine2 || (F.kmQuiet > 8 && g2ok);
      const left = F.gateWaves.reduce((s, g) => s + resistingN(g), 0);
      // 木戸を守った後に追手へ押し出されても、夜討ちの刻限は延びない。
      // 本人が守りに来なかった場合は、時刻だけで敵を退かせない。
      // 11/18 クラウド持ち主：一戦が615秒（7分を越える）→木戸の守りを百二十五→百秒・百六十→百三十秒で引かせる
      // 11/28 09時 クラウド 小牧の持ち主（K582 一戦4〜7分）：act bot 547秒で段2 が129秒（寄せの四組が4・30・60・95秒）→四組を4・22・44・68秒に詰め、
      //   引かせる刻限を百→七十五・百三十→百五・百六十→百三十五秒に（寄せの組の数と強さは同じ）
      //   09:30 同：まだ段2 が105秒・一戦486〜503秒→四組を4・18・34・52秒・引かせる刻限を六十・九十・百十五秒に
      //   10:15 同（act bot 451〜533秒で段2 が90秒＝毎回 九十秒の刻限で引く）：引かせる刻限を六十・九十・百十五→五十五・七十五・九十五秒に（四組は同じ）
      if (!F.gateWithdrawn && el > 55 &&
          ((atGate && F.gateWaves.length >= 4 && left <= 4 && g2ok) ||
           (el > 75 && gateMine && (atGate || F.gateHeldT >= 32)) ||
           // 12/19 23時半 UTC クラウド 小牧の持ち主（act bot 2341 の210秒★★「行き先の印に着いても六秒なにも起きない」）：本人が寄せ手を追い散らして木戸の印へ戻った六十七秒、
           //   寄せ手の残りは木戸の二十五 m の外で、七十五秒の刻限まで台詞も敵も無かった→木戸に着いて二十五 m 内に敵が三秒いなければその場で引かせる（本人の討ち二人の条件は同じ）。?k1219gq=0 で前
           (K1219GQ && atGate && F.kmQuiet > 3 && (rt.stats?.kills || 0) - F.k1211km0 >= 2) ||
           // 11/18 20:20 クラウド 小牧の持ち主：act bot が木戸の外（十八 m より先）で斬り合い続け、守った秒が四十に届かず段2が232秒・討ち取り45に延びた（3回に1回）。
           //   百六十秒を過ぎて本人が木戸の四十五 m 内で戦っていれば引かせる（守りに来なかった時は今までどおり引かせない）
           (el > 95 && gateMine && dist(P.pos, GATE) < 45))) {
        F.gateWithdrawn = true; F.gateWdT = el;
        for (const g of F.gateWaves) withdrawGateWave(g);
        rt.say('物見', '徳川勢、小牧山へ引いていく', 2.4);
      }
      // 退く敵を追い切る必要はない。木戸へ戻って守備を終えてから出撃する。
      // 11/18 20:25 クラウド 小牧の持ち主：引いた徳川勢を本人が田の方まで追い討ち続け、木戸へ戻らず段2が222秒・討ち取り59に延びた（act bot 4回に1回）。
      //   引かせて十五秒たてば、木戸の六十 m 内にいる本人はそのまま田の段へ（田は木戸の南四十 m で、追った先がそのまま次の行き先）
      if (F.gateWithdrawn && (atGate || (el - (F.gateWdT || el) > 15 && dist(P.pos, GATE) < 60))) {
        rt.award((t) => t.side.push('二重堀の木戸を守った'), '二重堀の木戸を守った');
        this.stage(rt, 3);
      }
    } else if (F.stage === 3) {
      // 12/26 05時 UTC クラウド 小牧の持ち主（K1497・act bot --mobile 0417・0427・0430 の七遊びに五つ 段3 の討0：田の鉄砲の一・二の列と後詰の槍を、
      //   打出の組（K1219SF で列の者を的に駆け込む）と後詰への逆掛かりが先に崩し、本人は一人も討たずに『堀の前の田で徳川の鉄砲組を追い払う』が〔済〕）
      //   →段3 は本人がこの段で二人討つまで、鉄砲の一・二の列と後詰の槍が受ける本人でない兵の刃を三割五分に（共通の口 npcTakeMult・段1 の K1226NT と同じ）。
      //   数・強さ・寄せ方・撃ちは同じ。二人討てば前のとおり。?k1226s3=0 で前
      if (K1226S3) {
        const k = rt.stats?.kills || 0;
        if (F.km3k0 == null) F.km3k0 = k;
        const m = k - F.km3k0 < 2 ? 0.35 : null;
        for (const g of [F.guns, F.guns2, F.gateRear]) if (g && g.npcTakeMult !== m) g.npcTakeMult = m;
      }
      // 12/13 01時 UTC クラウド 小牧の持ち主（天王寺の関所 ✕：段3 の七十秒、本人の百 m の敵 46 でも斬り合い 0〜1）：打出の組（縦隊・march）は堀を越えた田 z≈35 で
      //   鉄砲に撃たれて足を止める者を待ち（共通の列の伸びの待ち）、六十秒 田の行き先（FIELD）へ届かず鉄砲組と組み合わなかった→堀を越えて敵が四十 m の内に入ったら縦隊を解いて掛かる（onArrive と同じ）。?k1213so=0 で前
      const so = F.sortie;
      if (K1213SO && live(so) && so.march && so.order === 'path' && !F.km3Back) {
        const c = so.center();
        //   12/19 11時 UTC 同（10:20 の残り：縦隊が土橋 z≈4〜8 で二十秒止まる遊びがある＝要が堀を越える z の手前で列の伸びの待ちに掛かり、上の「堀を越えたら解く」に届かない）→
        //   木戸を出て四秒、組の真ん中が二 m も進まなければ、その場で縦隊を解いて田へ掛かる（道・数・強さは同じ）。?k1219sb=0 で前
        let stall = false;
        if (K1219SB && c.z > GATE.z + 3) {
          const L = F._soStall;
          if (!L) F._soStall = { x: c.x, z: c.z, t: 0 };
          else if ((L.t += dt) >= 4) { stall = Math.hypot(c.x - L.x, c.z - L.z) < 2; F._soStall = { x: c.x, z: c.z, t: 0 }; }
        }
        if ((c.z > GATE.z + 16 || stall) && (stall || (F._soNearT = (F._soNearT ?? 0) - dt) <= 0)) {
          F._soNearT = 0.5;
          let near = stall;
          for (const g of [F.guns, F.guns2, F.gateRear]) if (live(g)) { const q = g.center(); if (Math.hypot(q.x - c.x, q.z - c.z) < 55) { near = true; break; } }
          //   12/19 10時 UTC 同（描かずの跡：土橋を渡った後、田の泥で遅れた兵三〜四人が列の伸び 二十 m を超え、共通の列の伸びの待ちで要が一秒一・五 m に落ちたまま六秒歩いた）→二秒で解く。?k1219su=0 で前
          if (near || (F._soOutT = (F._soOutT ?? 0) + 0.5) > (K1219SU ? 2 : 6)) {
            so.onArrive?.(so);
            so.anchor = { x: FIELD.x, z: FIELD.z - 4 }; so.dest = { ...so.anchor };   // 持ち場は道の途中のままだと掛からずに留まる→田の行き先へ
            //   後詰の槍（二十余人・田の南に控え）も鉄砲の前へ出て打出の組を受け止める（先鋒の鉄砲を槍が庇う。斬り合いの山）
            const r = F.gateRear;
            if (live(r)) { r.campGuard = false; r.stay = false; r.order = 'hold'; r.anchor = { x: FIELD.x - 6, z: FIELD.z + 10 }; r.dest = { ...r.anchor }; r.seekRange = 30; r.aggro = 10; }
            //   12/19 10時 UTC 同（描かずの跡：打出の組は解いた後も田の泥で一秒一 m 余りしか進まず、後詰の槍は田の奥 z≈74 で本人だけを追い、
            //   段3 の三十五秒の間に打出の組と十 m 内で組んだ者は一〜二人）→後詰の槍は「かかれ」で堀の際（田の手前十二 m）へ出て、組の兵を的に逆に掛かる。?k1219sr=0 で前
            if (K1219SR && live(r)) { r.order = 'attack'; r.anchor = { x: FIELD.x - 2, z: FIELD.z - 12 }; r.dest = { ...r.anchor }; r.seekRange = 45; r.aggro = 24; r.noAI = true; r._kmCounter = true; }
          }
        }
      }
      //   12/19 10時 UTC クラウド 小牧の持ち主（08:58 の跡：縦隊を解いた打出の組は四十 m 先の鉄砲を的に取ったまま立つ＝共通の兵の頭（army_think.js）は
      //   「かかれ」の隊でも隊の三十八 m 内に敵が来るまで十四 m 内の敵にしか寄らず、後ろの段は六 m・三 m に絞る）→縦隊を解いた後は一秒ごとに
      //   組の真ん中から一番近い鉄砲の列（一・二の列・後詰）の者を隊の的（focus）に指し、後ろの段も列を離れて駆け込ませる（_apCharge。数・強さは同じ）。?k1219sf=0 で前
      if (K1219SF && live(so) && so._soArr && !so.march && (F._soFT = (F._soFT ?? 0) - dt) <= 0) {
        F._soFT = 1;
        if (!(so.focus && so.focus.alive && !so.focus.fleeing && !so.focus.woundOut)) {
          const c = so.center(); let best = null, bd = 70;
          for (const g of [F.guns2, F.guns, F.gateRear]) if (live(g)) for (const u of g.units) {
            if (!u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget) continue;
            const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; }
          }
          so.focus = best; so._apCharge = !!best;
        }
        const r = F.gateRear;
        if (K1219SR && live(r) && r._kmCounter && r.order === 'attack' && !(r.focus && r.focus.alive && !r.focus.fleeing)) {
          const q = r.center(); let best = null, bd = 60;
          for (const u of so.units) { if (!u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget) continue; const d = Math.hypot(u.pos.x - q.x, u.pos.z - q.z); if (d < bd) { bd = d; best = u; } }
          r.focus = best; r._apCharge = !!best;
        }
      }
      // 六秒ごとに射撃の機会をそろえる。発射・射線の確認・弾込めは共通の構えの処理へ渡す。
      if ((F.volT = (F.volT ?? 2) - dt) <= 0) {
        F.volT = 6;
        const tg = [P, ...(F.sortie?.units || [])].filter((u) => u.alive && !u.gone && !u.woundOut && !u.noTarget);
        let shot = 0, atMe = 0;
        // 12/05 09時 クラウド小牧の持ち主（act bot 0906 段3 335秒で倒れた：鉄砲の傷117・一斉射ごとに命 56→32→10→0）：
        //   一斉射の筒が全部本人へ向き、一度に三〜四発が当たっていた→本人へ向ける筒は一度に三つまで・命が六割を切ったら一つまで（ほかの筒は打って出た味方を狙う）
        const meCap = P.hp < (P.maxHp || 100) * 0.6 ? 1 : 3;
        for (const g of [F.guns, F.guns2]) {
          if (!resistingN(g)) continue;
          for (const u of g.units) {
            if (u.type !== 'gun' || !u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget || u.sidearm || u.atk || u.swing || u.reload || u.cd > 0 || u.stagger > 0) continue;
            // 戦列を離れた者や槍の間合いの者に射撃を塞がれず、筒で狙える相手を選ぶ。
            let t = null, nearest = 55;
            for (const q of tg) {
              if (q === P && atMe >= meCap) continue;
              const d = dist(q.pos, u.pos);
              if (d >= 4 && d <= nearest) { t = q; nearest = d; }
            }
            if (!t) continue;
            u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
            u.atk = { t: 1.2, dur: 1.2, target: t, ranged: true };
            if (t === P) atMe++;
            if (t.isPlayer) u.shotWarnUntil = Math.max(u.shotWarnUntil || 0, rt.army.time + 1.2);
            shot++;
          }
        }
        if (shot && !F.volSaid) { F.volSaid = true; rt.say('物見', '鉄砲が来るぞ！　田の畦に身を低く', 2.4); }
      }
      //   二十五秒で田の奥から鉄砲の二の列が出て、前の列の退きを助ける（撃ち合いの山）
      // 11/28 10:20 クラウド 小牧の持ち主（K582・act bot で段3 が63〜71秒＝段の最短六十秒の床）：二の列 二十五→二十秒・段の最短 六十→四十八秒・二の列の退き 七十五→六十秒
      if (!F.guns2 && el > 20) {
        //   段2 から控えていた二の列があれば、それを放つ（無ければ今作る）
        const pre = live(F.guns2pre) ? F.guns2pre : null; F.guns2pre = null;
        F.guns2 = pre || guns2Line(rt);
        F.guns2.campGuard = false; F.guns2.stay = false; F.guns2.order = 'hold'; F.guns2.anchor = { x: FIELD.x + 14, z: FIELD.z + 22 }; F.guns2.seekRange = 28; F.guns2.aggro = 10;
        F.waves.push(F.guns2);
        F.guns2N = aliveN(F.guns2);
        rt.say('物見', '奥にもう一列！　鉄砲が並び直したぞ', 2.6);
      }
      // 11/19 k365-cloud-41（描かずの通し：二の列が出てから段の終わりまで三十六秒無言）：小牧山の構えを一言（睨み合いの戦）
      if (F.guns2 && !F.yamaSaid && el > 36) { F.yamaSaid = true; rt.say('足軽', '小牧山の上は土塁と堀が幾重にも……徳川は山から下りて来ぬ気じゃ', 3.4); }
      // 討ち減らされた列は実際に小牧山へ退く。達成まで残兵を田で戦わせ続けない。
      retreatGunLine(F.guns, F.gunsN);
      const soWait = K1219SW && live(F.sortie) && live(F.guns2) && (!F.sortie._soArr || dist(F.sortie.center(), F.guns2.center()) > 16) && el < 75;
      if (!soWait) retreatGunLine(F.guns2, F.guns2N);
      // 田へ出て両列と交戦した後は、小競り合いを際限なく続けない。
      // 各列を四分の一崩せば三分で退く。損耗が片方に偏った場合も、両列全体の
      // 四分の一を崩して田で一分押せば三分半で退く。健在な両列を時間だけで退かせない。
      // 12/19 16時半 UTC クラウド 小牧の持ち主（act bot --mobile 1625 の213秒★★「行き先の印に着いても6秒なにも起きない」：段3 の二十五秒で田の印に着いた時、
      //   鉄砲組は二十 m の外で構えたまま寄らず、台詞も無かった）→田の印の十 m 内へ初めて着いた時、二十 m 内に敵が居なければ、近い方の鉄砲の列を本人へ掛からせ一言（数・強さは同じ）。?k1219fd=0 で前
      if (K1219FD && !F.fieldArr && dist(P.pos, FIELD) < 10) {
        F.fieldArr = true;
        if (!rt.army.nearestEnemy?.(P, 20)) {
          const g = [F.guns, F.guns2].filter((q) => live(q) && q.order !== 'retreat' && q.order !== 'flee').sort((a, b) => dist(a.center(), P.pos) - dist(b.center(), P.pos))[0];
          if (g) { g.stay = false; g.campGuard = false; g.order = 'attack'; g.focus = P; g.seekRange = Math.max(g.seekRange || 0, 45); g.aggro = Math.max(g.aggro || 0, 20); }
          rt.say('足軽', g ? '畦の陰の鉄砲が筒を向けたぞ！　撃たれる前に斬り込め！' : '田の鉄砲組は退いたか……奥の列を探せ！', 2.6);
        }
      }
      if (dist(P.pos, FIELD) < 36) F.fieldPress = (F.fieldPress || 0) + dt;
      // 追従や回り込みで田から離れた鉄砲兵を、地図の端まで探させない。
      // 二列が出揃い、本人が田にいる間は離れた兵を半秒ごとに戻す。
      if (F.guns2 && el > 120 && dist(P.pos, FIELD) < 36 && rt.t >= (F.fieldRecallAt || 0)) {
        F.fieldRecallAt = rt.t + 0.5;
        // 田から離れた列も持ち場へ戻す。遠くの残兵を追い続けて田を確保できなくなるのを防ぐ。
        for (const g of [F.guns, F.guns2]) if (live(g) && g.order !== 'retreat' && g.order !== 'flee' && dist(g.center(), FIELD) > 36) {
          g.stay = false; g.campGuard = false; g.order = 'attack'; g.anchor = FIELD; g.focus = P; g.seekRange = 60;
        }
      }
      // 11/18 22:10 クラウド 小牧の持ち主：前の列が退いた後、二の列（退きを助ける列）が田の南で八人中六〜七人のまま七十秒粘り、段3 が127秒に延びた（act bot）。
      //   前の列が退き、二の列も四分の一を討たれ、田で四十五秒押していれば、段の七十五秒から二の列も退く（前の列の退きを助け終えた）
      // ⑰の十（12/25・?k1225h2=0 で前）：下の「田に九十秒・百八十秒」の刻の締めは、本人がこの段で当てて・討っていなければ効かせない（列を崩した分で退く道はそのまま）
      const mine3 = !K1225H2 || (F.meHitT ?? -1) >= F.st0 || (rt.ownHitT ?? -1) > F.st0;
      if (F.guns2 && !soWait && F.fieldPress >= 45 && ((el > 180 &&
          ((resistingN(F.guns) <= F.gunsN * 0.75 && resistingN(F.guns2) <= F.guns2N * 0.75))) ||
           (el > 60 && drivenOffGroup(F.guns, F.gunsN) && resistingN(F.guns2) <= F.guns2N * 0.75) ||
           (el > 210 && F.fieldPress >= 60 &&
            resistingN(F.guns) + resistingN(F.guns2) <= (F.gunsN + F.guns2N) * 0.75) ||
           // 田で長く押しても柵際の残兵が交戦できない時は、守り切った後に両列を退かせる。
           (el > 180 && F.fieldPress >= 90 && mine3))) {
        for (const g of [F.guns, F.guns2]) if (live(g) && g.order !== 'retreat' && g.order !== 'flee') {
          g.order = 'retreat'; g.dest = { x: g.center().x, z: ZS + 20 };
          g.aggro = 0; g.seekRange = 0;
        }
      }
      // 前の列だけ崩しても、健在な二の列を残して達成にはしない。
      const drivenOff = F.guns2 && !soWait && drivenOffGroup(F.guns, F.gunsN) && drivenOffGroup(F.guns2, F.guns2N);
      // 木戸の内で待つだけでは「田へ出る」を果たさない。主人公も鉄砲組のいた田まで進む。
      // 11/18 22:00 クラウド 小牧の持ち主：両列が退いた後も、本人が田の南三十〜四十 m で新手と斬り合い続け、段3 が三十秒余り延びた（272→303秒）。
      //   両列が退いて八秒たてば、田の四十五 m 内にいる本人はそのまま軍議の段へ（追った先も田の続き）
      if (drivenOff) F.offT ??= el;
      if (drivenOff && live(F.gateRear) && F.gateRear.order !== 'retreat' && F.gateRear.order !== 'flee') {
        const g = F.gateRear; g.stay = false; g.campGuard = false; g.order = 'retreat'; g.dest = { x: g.center().x, z: ZS + 20 }; g.aggro = 0; g.seekRange = 0;
      }
      if (el > 48 && drivenOff && (dist(P.pos, FIELD) < 18 || (el - F.offT > 8 && dist(P.pos, FIELD) < 45))) this.stage(rt, 4);
    } else if (F.stage === 4) Council.tickCouncil(rt, K);
    else if (F.stage === 5) Council.tickOrders(rt, K);
    else if (F.stage === 6) Night.tickNight(rt, K, dt);
    else if (F.stage === 7) Night.tickDawn(rt, K);
    else if (F.stage === 8) Night.tickIwasaki(rt, K, dt);
    if (K1226S2 && F.stage > 2 && !F.km2Clr) { F.km2Clr = 1; for (const g of F.gateWaves || []) if (g) g.npcTakeMult = null; }   // 段の後へ倍を持ち越さない
    if (K1226S3 && F.stage > 3 && F.km3k0 != null && !F.km3Clr) { F.km3Clr = 1; for (const g of [F.guns, F.guns2, F.gateRear]) if (g) g.npcTakeMult = null; }   // 段の後へ倍を持ち越さない
    huntPlayer(rt, F, dt);
    fieldSoft(rt, F, dt);
    if (K1219KH) holdKomakiyama(rt, F, dt);
    if (K1219FP) fillPin(rt, F, dt);
    farCards(rt, F, P);
  },

  onPlayerHit(rt, t) { if (t.team !== rt.player.u.team) rt.flags.meHitT = rt.t; },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; F.failWhy = why;
    rt.tracker.main = false;
    rt.objFail('main');
    rt.finish({ scriptedEnd: true, failureReason: why }, 6);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) return;
    F.ending = true; F.won = true;
    rt.objDone('main');
    rt.tracker.main = true;
    rt.player.u.invuln = true;
    rt.award((t) => { t.main = true; }, '中入りの列と五条川を越えた');
    rt.finish({ scriptedEnd: true }, 6);
  },

  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.stage || F.ending) return;
    const ok = (o) => !o.fleeing && !o.woundOut && !o.group?.routed && o.group?.order !== 'retreat' && o.group?.order !== 'flee' && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3;
    // 12/26 11時半 UTC クラウド 小牧の持ち主（K1497 の残り＝段1 討0 が毎遊び：act bot --mobile 1114・1119 の五遊びとも段1 討0、47秒で倒れが一つ。
    //   POSLOG で振りの数を数えると段1 の間は一振りも無く、焼き働きの組に〇・三〜一・六 m で囲まれても櫓へ歩くだけだった）＝この頭が段1 を「歩くだけの段」に数えていた
    //   （焼き働きの組を足す前の作りのまま）→段1 は焼き働きの一〜三の組と物見の兵だけ、十 m 内なら相手にする（人は斬り掛かられれば斬り返す）。?k1226bs=0 で前
    const BS1 = F.stage === 1 && !/[?&]k1226bs=0\b/.test(globalThis.location?.search || '');
    const s1g = BS1 ? [F.cScout, F.cScout2G, F.cScout3G] : null;
    let e = BS1 ? b.army.nearestEnemy(u, 10, (o) => ok(o) && s1g.includes(o.group)) : [1, 4, 5, 7].includes(F.stage) ? null : b.army.nearestEnemy(u, 10, ok);
    // 12/23 13時半 UTC クラウド 小牧の持ち主（act bot --mobile 1317 の1080秒 任務失敗：段8 で十 m 内の敵を追い続け、岩崎城の道から
    //   二百五十 m 西 (0,70) まで引き出され、ピンへ百八十秒近づけず刻が尽きた）→段8 は任務の印から七十 m より外では、四 m 内の敵だけ相手にしてピンへ戻る
    if (e && F.stage === 8) {
      const pin = b.def.missionPin(b) || Night.IWA_ROAD;
      if (Math.hypot(pin.x - u.pos.x, pin.z - u.pos.z) > 70 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 4) e = null;
    }
    if (F.stage === 6 && F.mk?.ph === 1 && F.mk.u.alive) e = F.mk.u;   // 1/02 競4-2：逃げる物見の頭を追う（試しの遊び手）
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    let t = b.def.missionPin(b) || (F.stage === 8 ? Night.IWA_ROAD : FIELD);
    if (F.stage === 2) t = { x: GATE.x, z: GATE.z - 2 };   // 木戸の内（柵の陰）に立つ
    else if (F.stage === 3) {
      // 前列が崩れたら二の列へ。退く前列を追い続けて田の中央で止まらない。
      const g = !drivenOffGroup(F.guns, F.gunsN) ? F.guns : !drivenOffGroup(F.guns2, F.guns2N) ? F.guns2 : null;
      if (g && (b.t - F.st0 <= 210 || (F.fieldPress || 0) >= 120)) t = g.center();
    } else if (F.stage === 6) {
      // 渡しで待ち続けず、健在な物見と伏せ鉄砲を実際に払いに行く。
      const g = [!F.scoutDone && F.tScout, !F.ambOffT && F.tAmb].find((q) => q && resistingN(q) > 1);
      if (g) t = g.center();
    }
    // 楽田城の中から外へは大手門を通る
    if (u.pos.z < RK.z1 + 2 && u.pos.x > RK.x0 - 2 && u.pos.x < RK.x1 + 2 && t.z > RK.z1 + 4) t = { x: RAKUDA.x, z: RK.z1 + 6 };
    if (t.z < RK.z1 - 2 && t.x > RK.x0 && t.x < RK.x1 && !(u.pos.z < RK.z1 && u.pos.x > RK.x0 && u.pos.x < RK.x1) && Math.abs(u.pos.x - RAKUDA.x) > 3) t = { x: RAKUDA.x, z: RK.z1 + 6 };
    goTo(p, inp, t.x, t.z, 2);
  },
};
t03_komaki.sides = { a: { name: '羽柴勢', mon: 'toyotomi' }, b: { name: '徳川・織田信雄勢', mon: 'tokugawa' } };
// 両軍の人数：羽黒は森 三千 対 徳川 五千（退く間に三百ほどを失う）。二重堀は守る日根野の二千ほど対 夜討ちの手
//   （夜討ちの数は伝わらない。千五百は小競り合いの規模からの見積もり。引いた後は千ほど）
function countFallen(rt) {
  const F = rt.flags;
  if (!F.countedFallen) { F.countedFallen = new WeakSet(); F.fallen = [0, 0]; }
  for (const u of rt.army.units) {
    if (u.alive || !(u.hp <= 0) || u.isStruct || u.isPlayer || (u.team !== 0 && u.team !== 1) || F.countedFallen.has(u)) continue;
    F.countedFallen.add(u); F.fallen[u.team]++;
  }
}
// 両軍の人数：布陣図に合わせ、楽田の羽柴方およそ七万・小牧山の徳川・信雄方およそ三万。本物の一人を二十人に見立てて討死を引く。
//   ⑥からは中入りの二万（池田・森・堀・秀次）とそれを追う徳川の数
//   12/05 クラウド小牧の持ち主（写真 300・440秒「味方 20,000 対 敵 27,860」＝中入りの二万より徳川が多く見えた）：
//   追う徳川は先手 約四千五百＋家康・信雄の本隊 約九千三百＝約一万四千（battle_refs/t03b_nagakute.md・次の戦の長久手と同じ数）。
//   ⑥からは敵も一万四千から、⑥の後に討った分だけを引く
t03_komaki.force = (rt) => {
  if (!rt?.flags || !rt.army) return { a: 70000, a0: 70000, b: 30000, b0: 30000, casualtiesCounted: true };
  const F = rt.flags;
  countFallen(rt);
  const [allyDead, dead] = F.fallen;
  // 砦を守った手の討死を、新たに出る中入りの二万から重ねて引かない。
  if ((F.stage || 0) >= 6) return { a: Math.max(0, 20000 - (allyDead - (F.departAllyDead0 || 0)) * 20), a0: 20000, b: Math.max(0, 14000 - (dead - (F.departFoeDead0 || 0)) * 20), b0: 14000, casualtiesCounted: true };
  return { a: Math.max(0, 70000 - allyDead * 20), a0: 70000, b: Math.max(0, 30000 - dead * 20), b0: 30000, casualtiesCounted: true };
};
t03_komaki.date = (rt) => {
  const s = rt?.flags?.stage || 0;
  return s >= 7 ? '天正十二年四月九日　夜明け' : s >= 6 ? '天正十二年四月六日　夜' : s >= 5 ? '天正十二年四月六日　夕' : s >= 4 ? '天正十二年四月四日　夕' : s >= 2 ? '天正十二年四月初め　夜' : '天正十二年四月初め';
};
// 11/18 クラウド持ち主（act bot 590・546秒 達成・討ち取り69と70・受けた傷 0・「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」）：
//   田（段3）・五条川の渡し（段6）・夜明けの道（段7）で、本人から二十歩内に来た敵の組を一つだけ本人へ向ける（根白坂・木津川口の huntPlayer と同じ形）。
//   木戸の段（2）は向けない（柵の内へ寄せると「木戸を破られる」の数に入る）。敵の数・強さは変えない。本人の命が六割半を切ったら・組が崩れたら放す。
// 堀の前の田の徳川の鉄砲組（段2は控え・段3で放つ）。夜に溶けないよう列の後ろに篝を三つ
function gunLine(rt, F, q = false) {   // q：段2 の控え（一コマ二人ずつ組む。12/12 10時 クラウド 小牧の持ち主・段2 の始めの一コマ 19〜30ms）
  //   控えの間は田の奥（木戸の南五十四 m）。砦の兵が寄せ手を追って出る所（木戸の南二十五 m まで）から離す
  const g = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の鉄砲組', anchor: { x: FIELD.x, z: FIELD.z + 10 }, facing: Math.PI, fleeDir: { x: 0, z: 1 }, width: 10, formation: 'line', morale: 90, dmgMult: 0.35,
    order: 'hold', seekRange: 0, aggro: 0, noRout: false, ...(q ? { queue: 'rest' } : {}),
    // K1756-101（b2）：列の鉄砲が兵の上限で二〜五人に削られ、追い払う段で列も煙も写らなかった。書いた十人は立てる（共通の capKeep・河田や段2の木戸と同じ口）。?k1756b2=0 で前
    ...(/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '') ? {} : { capKeep: 10, capKeepWait: true }) },
  dressT([{ type: 'gun', n: 10 }, { type: 'ashigaru', n: MEM_BUDGET.real ? 3 : 6, o: { flagScale: 1 } }, { type: 'samurai', n: 2 }]));
  if (!/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '')) g._gunKeep = g.noSleepFar = g.noMemCut = true;   // K1756-101：上限の削り三つ（memTrim・sleepFarFor・tedoMemCap）で列を削らない
  g.campGuard = true; g.stay = true;   // stay：本人が寄せ手と斬り合う時の「迎えに出る」（ally_charge.js）からも外す
  // 11/18 クラウド見回り：200秒の写真で田の鉄砲組が夜に溶けて見えない。火縄の火を移す篝を列の後ろに三つ置き、横隊の影を浮かせる
  if (!F.fieldFires) { F.fieldFires = true; if (F.fieldStand) F.fieldStand.visible = true; for (const dx of [-9, 0, 9]) rt.world.addFire(FIELD.x + dx, FIELD.z + 7, { h: 1.3, size: 1.0, lightRadius: 18, smoke: false }); }
  //   11/18 23:15 クラウド 小牧の持ち主（⑥ 九十秒の写真）：木戸から南の田を見ても、五十 m 先の鉄砲組と篝が闇に溶けて一つも見えない→篝の火を大きく・照り返しを広く（数は同じ）
  return g;
}
// 鉄砲の二の列（段3 の二十五秒で前の列の退きを助ける。段2 からは田の奥に控える）
function guns2Line(rt, q = false) {   // q：段2 の控え（一コマ二人ずつ作る。11/28 K564）
  return kmHold(enemyGroup(rt, { faction: 'tokugawa', name: '徳川の鉄砲の二の列', anchor: { x: FIELD.x + 14, z: FIELD.z + 22 }, facing: Math.PI, fleeDir: { x: 0, z: 1 }, width: 8, formation: 'line', morale: 85, dmgMult: 0.32, order: 'hold', seekRange: 28, aggro: 10, ...kmKeep(MEM_BUDGET.real ? 8 : 10), ...(q ? { queue: 'rest' } : {}) },
    dressT([{ type: 'gun', n: 7 }, { type: 'ashigaru', n: MEM_BUDGET.real ? 1 : 3, o: { flagScale: 1 } }])));
}
// 12/05 12:25 UTC クラウド 小牧の持ち主（act bot 1215 247秒で倒れ★★）：段3 の堀の前の田の西 (-87,30) で、小牧山の東から寄った布陣の
//   「徳川の二の備 1 一」「徳川の備 2 一」と鉄砲に囲まれ、命 66→0 を三十秒（一太刀 20〜24 が続いた）。この段の相手は鉄砲組と夜討ちの手で、
//   小牧山の布陣の備は砦の前の小競り合いの主でない（史実もどちらも砦を出ない）→段3 で本人の命が半分を切ったら、二十五 m 内の布陣の備の本人への刃を 0.45 に
//   （鉄砲組・二の列・夜討ちの後詰・寄せ手の波はそのまま。数・強さは同じ。命が七割へ戻るか段が替われば元に）
// 12/05 19時 クラウド 小牧の持ち主（⑥写真 380・520秒 874×402）：⑥より後の中入り（岩崎・長久手の道）でも、下の組の札に
//   二百 m 余り西の楽田に残る「羽柴の旗本」「二重堀の兵」が本人の組のように並んだ。⑥から、本人から百六十 m より遠い味方の隊は札に出さない
//   （近い隊が二つ無ければ今まで通り・数と動きは変えない。二秒に一度）
function farCards(rt, F, P) {
  if (!P || (F._fcT || 0) > rt.t) return; F._fcT = rt.t + 2;
  //   写真 380秒（直した後の一枚目）：空いた枠に、まだ一人も出ていない「堀秀政の備 0」「池田の備 0」が灰色で並んだ→⑥からは生きた兵の無い隊も札に出さない
  const gs = (rt.army?.groups || []).filter((g) => g.team === 0 && g.name && g.name !== 'player' && !g.isPlayerSquad);
  const empty = (g) => !g.units?.some((u) => u.alive) && !(g._rfBank?.n > 0);
  const far = (g) => { if (F.stage < 6) return false; if (empty(g)) return true; const c = g.center?.(); return !!c && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 160; };
  const nearN = gs.filter((g) => !far(g)).length;
  for (const g of gs) { if (far(g) && nearN >= 2) { if (!g.noCard) { g.noCard = true; g._fcOff = true; } } else if (g._fcOff) { g.noCard = false; g._fcOff = false; } }
}

// 12/19 11時半 UTC クラウド 小牧の持ち主（act bot --mobile 1115 の880秒★★「森長可の森の陣 二十四人が二重堀の砦の柵の内 (-81,-8) で一点に重なり止まる・号令 move・行き先25m」）：
//   描かずの跡（_komaki_mori_probe.mjs）＝布陣図の照らしで足した羽柴の備（持ち場で待つ fillStayPut・楽田の前 (-110,-111)）が、段4 に入ると隊の頭を戻され
//   号令 move で田の南 (-87,56) へ歩かされ、楽田の前から二重堀の砦の柵を真っ直ぐ抜けようとして柵の内で詰まった→持ち場で待つ足した備が
//   砦の北に居て行き先が砦の南（柵の向こう）の間は、行き先を消して元の持ち場で待たせる（数・強さは同じ。中入りの列は筋の隊と moveSonae が歩く）。?k1219fp=0 で前
function fillPin(rt, F, dt) {
  if ((F._fpT = (F._fpT || 0) - dt) > 0) return;
  F._fpT = 1;
  for (const g of rt.army.groups) {
    const r = g._fjR;
    if (!r || !r._fjFill || !r.stayPut || g.team !== 0 || !g.count || g.routed || !g.dest) continue;
    if (g.order !== 'move' && g.order !== 'path') continue;
    const c = g.center();
    if (!(c.z < GATE.z - 2 && g.dest.z > GATE.z + 4) && !(K1219FA && inFarArmy(rt, g.dest.x, g.dest.z))) continue;
    g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.keepMoveOrder = false; g._fjMoving = false; g.noAI = true; g.stay = true;
    g.anchor = { x: r.x, z: r.z };
  }
}
// 12/19 12時 UTC クラウド 小牧の持ち主（11:40 の行の残り：段8 に同じ足した備が森の陣 (127,-28) へ歩き、遠景の大軍 #5（127,-40）の影の兵の中に埋もれた★ 761秒）：
//   行き先が遠景の大軍の四角（広さ＋六 m）の内なら、そこへは歩かせず持ち場で待たせる。?k1219fa=0 で前
function inFarArmy(rt, x, z) {
  for (const a of rt.world?.armies || []) {
    if (!a || a._near || !a.mesh?.visible || a.cx == null) continue;
    const ax = a.cx + (a.off?.x || 0), az = a.cz + (a.off?.z || 0);
    if (Math.abs(x - ax) < (a.hw0 || 10) + 6 && Math.abs(z - az) < (a.hd0 || 5) + 6) return true;
  }
  return false;
}
// 12/19 17時 UTC クラウド 小牧の持ち主（act bot --mobile 1707・1713 の341・346秒 倒れ：段6 五条川の渡しの手前 (165〜185,40〜60) で
//   「井伊の赤備えの後備え 一・二」の十人に囲まれた。描かずの跡（POSLOG）では、小牧山の東の徳川の塊（fujin_layout の kmT・持ち場で待つ noEngage）が
//   全力の決まり（all_out.js の front／corps）で待ちを解かれ、段6・7 に渡しと夜明けの道の本人へ寄せていた（段7 にも 徳川の備 5 が渡しの東へ）。
//   中入りは密かに抜ける筋書き（night.js の頭・史実も家康は小牧山から動かず、追ったのは夜明けの後）→段5〜7 の間は小牧山の東の徳川・信雄の塊を
//   持ち場で待たせ（histStay・stayFirm・noEngage）、寄せに出ていた塊は持ち場へ戻す。段8（徳川勢が動いた後）で前のとおり放す。?k1219kh=0 で前
const KM_T_BLK = /^(徳川の備|徳川の二の備|徳川の旗本の後備え|井伊の赤備えの後備え|織田信雄の備) /;
function holdKomakiyama(rt, F, dt) {
  if ((F._khT = (F._khT || 0) - dt) > 0) return;
  F._khT = 0.5;
  //   1721・1727 の四遊び：段5〜7 だけ待たせると、段8 で放した塊と段2・3 の残りの寄せ手（徳川勢・酒井忠次の先手）が岩崎の道の本人へ一度に寄せ、
  //   丹羽氏重の手と重なって段8 の頭で倒れた（487〜556秒）。段8 も岩崎城の丹羽の手だけが相手（徳川の本隊が動くのは次の戦）→段5 より前から居た徳川方の組は
  //   段5 から終わりまで持ち場へ帰して待たせる。段5 より後に筋書きが出す組（物見・伏せ鉄砲・丹羽氏重の手・木立の鉄砲など）は触らない
  const on = F.stage >= 5 && !F.ending;
  // 12/24 05時半 UTC クラウド 小牧の持ち主（act bot --mobile 0505・0519 の460・539秒 倒れ：段6 の渡しの西 (169,74) で、持ち場で待つ『井伊の赤備えの後備え』の
  //   鉄砲が十二〜十八 m から 13〜19 を四十秒撃ち続けた＝待つ組でも共通の近撃ち（army_think closeShot：本人が四十五歩の内なら撃つ）が効いていた）
  //   →中入りを知らない夜の間（段5〜7）は、待たせた組は撃たない（撃つなの下知＋def.strictFireOrders・八 m の目の前の本人にだけは撃つ）。段8 で前のとおり。?k1224nf=0 で前
  const night = K1224NF && on && F.stage <= 7, D = rt.world?.def, s8 = K1226S8 && on && F.stage >= 8;
  if (D && !!F._kmNF !== night) {
    if (night) { F._kmNF = { so: D.strictFireOrders, sy: D.strictFireYieldM }; D.strictFireOrders = true; D.strictFireYieldM = 8; }
    else { D.strictFireOrders = F._kmNF.so; D.strictFireYieldM = F._kmNF.sy; F._kmNF = null; }
  }
  const old = F._kmOld || (F._kmOld = new WeakSet());
  for (const g of rt.army.groups) {
    if (g.team !== 1) continue;
    if (!g._kmHome && g.anchor) g._kmHome = { x: g.anchor.x, z: g.anchor.z };
    if (F.stage < 5) { old.add(g); continue; }
    if (!old.has(g) && !(g._fjR && typeof g.name === 'string' && KM_T_BLK.test(g.name))) continue;
    if (on && g.count && !g.routed) {
      //   敵の考え（ai.js の寄せ・回り込み）も持ち場の要を本人の方へ動かした（1721 の二遊び目 380〜395秒）→待つ間は noAI も立て、要が持ち場から六 m 外れたら戻す
      if (!g._kmHeld) { g._kmHeld = true; g._kmNoAI = g.noAI; }
      g.histStay = true; g.stayFirm = true; g.noEngage = true; g.stay = true; g.noAI = true;
      if (night && !g._kmNF) { g._kmNF = { f: g.fire, h: g.holdFire }; g.fire = false; g.holdFire = true; }
      else if (!night && g._kmNF) { g.fire = g._kmNF.f; g.holdFire = g._kmNF.h; g._kmNF = null; }
      g._allOut = null; g._aoTgt = null; g.allOutRun = false; g.pursuing = false; g.focus = null;
      // 12/24 19時 UTC クラウド 小牧の持ち主（描かずの跡 _komaki_s6ford.mjs：K1224SR で段6 は八十四秒に縮んだが、本人は渡しの向こうから来た物見を追って
      //   渡しの西 (189,72) へ戻り、持ち場で待つ『井伊の赤備えの後備え』（家 (171,96)・横に三十九 m 広がる）の前で斬り合い命 100→68）
      //   →夜の間（段5〜7）だけ、井伊の後備えの持ち場を西へ二十八 m 下げる（密かに抜ける渡しの脇に徳川の陣を置かない）。段8 で前の持ち場へ。?k1224ii=0 で前
      let hh = g._kmHome, h = hh && K1224II && night && typeof g.name === 'string' && g.name.startsWith('井伊の赤備えの後備え') ? { x: hh.x - 28, z: hh.z } : hh;
      // 12/26 04時半 UTC クラウド 小牧の持ち主（act bot --mobile 0417 の554秒 倒れ：段8 の岩崎の道 (225,168) で、持ち場で待つ『徳川の備 6 一・二』の兵に囲まれ命 100→0 を三十秒。
      //   描かずの跡 _komaki_s8trace.mjs：待たせた『徳川の備 3 二』の持ち場 (221,164) が段8 の行き先（岩崎の道 227,173）の十一 m 内＝本人は待つ徳川の陣の中で丹羽の手を迎えていた。
      //   段8 の徳川の本隊は小牧山から動かない筋（相手は岩崎城の丹羽の手だけ）なのに、夜の間だけの紐（K1224IL・K1225IR）が段8 で外れ、徳川の備 6 の兵も持ち場を離れて本人を追った）
      //   →段8 は、待たせた組の持ち場が夜明けの道〜岩崎の道（DAWN→IWA_ROAD）の三十六 m 内なら道から横へ三十六 m 離し（壁の内に収める）、兵の紐（持ち場から二十二 m）も段8 まで延ばす。
      //   数・強さ・撃ちは同じ。?k1226s8=0 で前
      if (s8 && hh) {
        if (!g._kmS8) {
          const A = Night.DAWN, B = Night.IWA_ROAD, ux = B.x - A.x, uz = B.z - A.z, L2 = ux * ux + uz * uz || 1;
          const t = Math.max(-0.4, Math.min(1.4, ((hh.x - A.x) * ux + (hh.z - A.z) * uz) / L2)), qx = A.x + ux * t, qz = A.z + uz * t;
          let dx = hh.x - qx, dz = hh.z - qz, d = Math.hypot(dx, dz);
          if (d >= 36) g._kmS8 = hh;
          else {
            if (d < 0.5) { dx = -uz; dz = ux; d = Math.hypot(dx, dz); }
            g._kmS8 = { x: Math.max(-XW + 8, Math.min(XW - 8, qx + dx / d * 36)), z: Math.max(ZN + 8, Math.min(ZS - 8, qz + dz / d * 36)) };
          }
        }
        h = g._kmS8;
      }
      if (h && (g.order !== 'hold' || Math.hypot(g.anchor.x - h.x, g.anchor.z - h.z) > 6)) {
        g.order = 'hold'; g.dest = null; g.onArrive = null; g.path = null; g.anchor.x = h.x; g.anchor.z = h.z;
        for (const u of g.units) { u.target = null; u.moveTo = null; }
      }
      // 12/24 21時半 UTC クラウド 小牧の持ち主（描かずの跡 _komaki_ii6.mjs：段6 の327〜349秒、持ち場で待つ『井伊の赤備えの後備え 一・二・三』の兵が
      //   要は持ち場 (171,96) のまま、兵だけ本人を的にして渡しの脇 (188,72)＝持ち場から二十九 m まで出て本人の二 m 内に居続けた＝要を戻しても兵の的が残る）
      //   →夜の間（段5〜7）は、待たせた組の兵が持ち場から二十二 m より先で的を持てば的を外して持ち場へ帰す。段8 で前のとおり。?k1224il=0 で前
      if (K1224IL && (night || s8) && g.anchor) for (const u of g.units) {
        if (!u.alive || !u.target || u.isLord) continue;
        if (Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) <= 22) continue;
        u.target = null; u.moveTo = null;
      }
      // 12/25 03時 UTC クラウド 小牧の持ち主（_komaki_ii6 の照らし：的を外すだけでは held・noAI の組は兵を寄せ戻さず、兵は四十〜四十八 m 先に立ち続け、また的を持った）
      //   →夜の間 二十二 m より外の兵は要の所へ歩かせて帰す（八 m 内で止める）。?k1225ir=0 で前
      if (K1225IR && (night || s8) && g.anchor) for (const u of g.units) {
        if (!u.alive || u.isLord) continue;
        const d = Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z);
        if (d > 22) { const ret = u._kmRet || (u._kmRet = { x: 0, z: 0 }); ret.x = g.anchor.x; ret.z = g.anchor.z;   // 兵ごとに一つを使い回す（毎コマ new しない）
          u.target = null; u.moveTo = ret; u.aiT = Math.max(u.aiT || 0, 1.5); }
        else if (d < 8 && u.moveTo && u.moveTo === u._kmRet) u.moveTo = null;
      }
    } else if (!on && g._kmHeld) {
      if (g._kmNF) { g.fire = g._kmNF.f; g.holdFire = g._kmNF.h; g._kmNF = null; }
      g._kmHeld = false; g.histStay = false; g.stayFirm = false; g.noEngage = false; g.noAI = g._kmNoAI;
    }
  }
}
function fieldSoft(rt, F, dt) {
  if ((F._fsT = (F._fsT || 0) - dt) > 0) return;
  F._fsT = 0.5;
  const P = rt.player?.u, soft = F._fsG || (F._fsG = new Set());
  // 田と中入りの渡しでは複数の備の鉄砲が続けて当たる。深手の間だけ一発の上限を抑える。
  const gunSoft = F._kmNightGuns || (F._kmNightGuns = new Set());
  // 12/20 01時 UTC クラウド 小牧の持ち主（act bot --mobile 0112 の658秒 倒れ：段8 の岩崎城の道で丹羽氏重の手と斬り合う本人へ、命73 の時に城の鉄砲の一発33（止めの三割五分そのまま）が入り、
  //   その後の徒の打ち込みと鉄砲11 で倒れた）→段8 は命八割を切ったら四十五 m 内の敵の鉄砲の一発の止めを五割五分に。?k1220g8=0 で前
  // 12/24 05時 UTC クラウド 小牧の持ち主（act bot --mobile 0507 の82秒 倒れ：段1 の陣の間で焼き働きの二・三の組の鉄砲 13・18・9・20・20 を三十秒に受け命 72→0。
  //   段1 の深手の軽め（K1223S1）は刃だけで、鉄砲の一発の止めが段1 に無かった）→段1 も深手の間は四十五 m 内の敵の鉄砲の一発の止めを五割五分に。?k1224g1=0 で前
  const nightLow = !!P?.alive && (F.stage === 3 || F.stage === 6 || F.stage === 8 || (K1224G1 && F.stage === 1)) && !F.ending && P.hp < P.maxHp * (K1220G8 && F.stage === 8 ? 0.8 : gunSoft.size ? 0.7 : 0.5);
  const more = K1223MO && F.k652m === 'on';   // ⑧の後の続きの段の間
  for (const g of gunSoft) if (!nightLow || !g.count) { g.gunCapPlayer = g._kmGunCapPrev; delete g._kmGunCapPrev; gunSoft.delete(g); }
  if (nightLow) for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || gunSoft.has(g)) continue;
    const c = g.center();
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 45) continue;
    g._kmGunCapPrev = g.gunCapPlayer; g.gunCapPlayer = Math.min(g.gunCapPlayer ?? 1, more ? 0.4 : 0.55); gunSoft.add(g);
  }
  //   12/19 11時 UTC クラウド 小牧の持ち主（act bot --mobile 1107 の419秒 倒れ：段6 五条川の渡しで「井伊の赤備えの後備え 二」の足軽に囲まれ、命半分を切った後も
  //   一太刀33〜34 を一秒ごとに五つ受けた＝深手の軽めが段3・8 だけで段6 に無かった）→段6 も深手の間は近い敵の組の本人への刃を七割（多くて0.45）に。?k1219s6=0 で前
  const low = !!P?.alive && (F.stage === 3 || F.stage === 8 || (K1223S1 && F.stage === 1) || (K1219S6 && F.stage === 6) || (K1219S7 && F.stage === 7) || (K1224S45 && (F.stage === 4 || F.stage === 5))) && !F.ending && P.hp < P.maxHp * (soft.size || (K1224L7 && (F.stage === 3 || F.stage === 8)) ? 0.7 : more ? 0.6 : 0.5);
  // 12/23 12時半 UTC クラウド 小牧の持ち主（act bot --mobile 1125 の601秒 倒れ：段8 の岩崎城の道で本人が退きながら東の壁 x=252.8・南の壁 z=192 の角へ追い込まれ、
  //   丹羽氏重の手・徳川の備 3・井伊の後備えの刃で命 35→0 を十八秒＝角を背にすると退く先が無い）→段8（続きの段も）で本人が壁の角の十二 m 内に居る深手の間は、
  //   囲む組の本人への刃をさらに六割に（多くて0.3。数・寄せ・味方への刃は同じ）。角を離れれば元の軽めへ戻す。?k1223cn=0 で前
  // 12/23 13時 UTC クラウド 小牧の持ち主（act bot --mobile 1249 の79秒 倒れ：段1 の陣の間で焼き働きの二・三の組の徒と鉄砲に囲まれ、命 100→0＝段1 に深手の軽めが無かった）
  //   →段1 も命半分を切った間は近い敵の組の本人への刃を七割に（初めの段・数と寄せは同じ）。?k1223s1=0 で前
  // 12/24 13時 UTC クラウド 小牧の持ち主（act bot --mobile 1234 の400秒 倒れ：段4〜5 の夜道で織田信雄の備 1・2 二に囲まれ命 34→0 を四秒＝段4・5 に深手の軽めが無い）
  //   →段4・5 も命半分を切った間は近い敵の組の本人への刃を七割に。?k1224s45=0 で前
  // 12/24 20時半 UTC クラウド 小牧の持ち主（act bot --mobile 2018 の二つの倒れ：279秒 段3 の田で織田信雄の備 1 の足軽の一太刀40 を命51（半ば手前で軽めの外）に受け、
  //   549秒 段8 岩崎の道で丹羽氏重の手に命 92→45 を三秒で失い、半ばを切るまで軽めが入らなかった）→段3・8 は命七割を切ったら軽めに入る（数・寄せ・味方への刃は同じ）。?k1224l7=0 で前
  const corner = K1223CN && low && F.stage === 8 && (XW - Math.abs(P.pos.x) < 12) && (ZS - P.pos.z < 12 || P.pos.z - ZN < 12);
  if (!!F._kmCorner !== corner) { F._kmCorner = corner; for (const g of soft) { if (g._kmSoft) { g.dmgMultPlayer = g._kmSoftPrev ?? null; delete g._kmSoftPrev; g._kmSoft = false; } soft.delete(g); } }
  for (const g of soft) if (!low || !g.count) { if (g._kmSoft) { g.dmgMultPlayer = g._kmSoftPrev ?? null; delete g._kmSoftPrev; g._kmSoft = false; } soft.delete(g); }
  // 12/05 15時 クラウド 小牧の持ち主（act bot 1453 268秒で倒れた：段3 の田で鉄砲組の弾 17・14・13・28 を十秒で受け命 100→0。
  //   六秒ごとの一斉射の間にも、共通の撃ちで筒が本人を狙い続けた）→命が半分を切った間は、鉄砲組と二の列の弾の本人への重さを半分に（味方へは同じ・数も同じ）
  for (const g of [F.guns, F.guns2]) if (g) {
    if (low && F.stage === 3) { if (!g._kmGunSoft) { g._kmGunSoft = true; g._kmGunPrev = g.dmgMultPlayer; } g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.5; }   // 本人へ向ける組（huntPlayer）の外しで消えても半秒ごとに戻す
    else if (g._kmGunSoft) { g._kmGunSoft = false; g.dmgMultPlayer = g._kmGunPrev ?? null; }
  }
  // 12/12 12時 UTC クラウド 小牧の持ち主（act bot --mobile 1203 の277秒で倒れ：段3 の田の西 (-115,55) で榊原の組頭の手と斬り合う本人へ、
  //   十七 m 先の二の列の鉄砲が一発28・13 を撃ち込み、命 89→47 を十秒で失った）。味方の足軽が本人と組み合う所へ筒を向けると味方を撃つ→
  //   段3 で敵の徒が本人の四 m 内に居る間だけ、鉄砲組と二の列の本人への一発の止めを四割に（player_hurt の gunCapPlayer・数・寄せは同じ）。?k1212mc=0 で前
  if (!K1212MC_OFF) {
    let melee = false;
    // 12/19 12時 UTC 同（act bot --mobile 1150 の786秒で倒れ：⑧の続きの段『木立から撃つ岩崎の鉄砲』で、槍と斬り合う本人へ木立の鉄砲が
    //   一・二〜二十二 m から 18・28・12・15 を二十四秒に撃ち込み、命 99→0）→段8 も同じく、徒と組み合う間は本人の四十五 m 内の敵の鉄砲の組の一発の止めを四割に。?k1219mg=0 で前
    const st8 = K1219MG && F.stage === 8;
    if ((F.stage === 3 || st8) && P?.alive && !F.ending) for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.type === 'gun' || u.type === 'bow') continue;
      if (Math.abs(u.pos.x - P.pos.x) < 4 && Math.abs(u.pos.z - P.pos.z) < 4) { melee = true; break; }
    }
    const mg = F._kmMgS || (F._kmMgS = new Set());
    if (st8 && melee) for (const g of rt.army.groups) {
      if (g.team !== 1 || !g.count || mg.has(g) || !g.units.some((u) => u.alive && u.type === 'gun')) continue;
      const c = g.center();
      if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 45) mg.add(g);
    }
    if (!melee) for (const g of mg) if (!g._kmMelee) mg.delete(g);
    for (const g of [F.guns, F.guns2, ...mg]) if (g) {
      if (melee) { g._kmMelee = true; g.gunCapPlayer = Math.min(gunSoft.has(g) ? 0.55 : 1, 0.4); }
      else if (g._kmMelee || (!gunSoft.has(g) && g.gunCapPlayer === 0.4)) { g._kmMelee = false; if (gunSoft.has(g)) g.gunCapPlayer = more ? 0.4 : 0.55; else delete g.gunCapPlayer; mg.delete(g); }
    }
  }
  if (!low) return;
  const own = [F.guns, F.guns2, F.gateRear, F.guns2pre, ...(F.waves || []), ...(F.gateWaves || [])];
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.honjin || !g.count || soft.has(g) || (F.stage === 3 && own.includes(g)) || g === F._hunter) continue;
    const c = g.center();
    // 12/20 01時 UTC クラウド 小牧の持ち主（act bot --mobile 0004 の487秒 倒れ：段8 の頭、岩崎城の道で丹羽氏重の手に囲まれ一太刀 16〜20 で命 54→0 を四秒＝組の元の 0.32 のまま）：
    //   列に伸びた組の真ん中が二十五 m より外だと、本人を囲む兵が居ても軽めに入らなかった→真ん中が遠くても、組の兵が本人の六 m 内に居れば入れる。?k1220fs=0 で前
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 25 && !(K1220FS && g.units.some((u) => u.alive && !u.gone && Math.abs(u.pos.x - P.pos.x) < 6 && Math.abs(u.pos.z - P.pos.z) < 6))) continue;
    // 12/12 13時 UTC クラウド 小牧の持ち主（act bot --mobile 1258・1304・1313 の460〜482秒 倒れ：⑧の城の道で丹羽氏重の手・徳川の備の刃 20〜28 が命半分を切っても軽くならない）：
    //   本人への刃は dmgMultPlayer が有れば dmgMult に替わる（army_combat）。元は「dmgMultPlayer ?? 1」と 0.45 の小さい方で、dmgMult 0.32〜0.36 の組（寄せ手の波・丹羽氏重の手）は
    //   深手の間かえって 0.45 に重くなっていた→今の本人への倍（無ければ dmgMult）の七割（多くて 0.45）に。?k1212fs=0 で前
    const base = K1212FS ? (g.dmgMultPlayer ?? g.dmgMult ?? 1) : (g.dmgMultPlayer ?? 1);
    g._kmSoftPrev = g.dmgMultPlayer; g.dmgMultPlayer = K1212FS ? Math.min(base * 0.7, 0.45) : Math.min(base, 0.45); if (corner) g.dmgMultPlayer = Math.min(g.dmgMultPlayer * 0.6, 0.3); g._kmSoft = true; soft.add(g);
  }
}
function huntPlayer(rt, F, dt) {
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player?.u, di = F.stage;
  const on = !!P?.alive && !F.ending && !F.transitioning && (di === 3 || di === 6 || di === 7 || di === 8) && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g.honjin || (F.k652m === 'on' && !F.dp?.cur?.groups?.includes(g))) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20 && !rt.army.wallBetween?.(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; cur.dmgMultPlayer = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  // 11/18 06時 クラウド持ち主：向けても act bot 2戦（453・478秒・討ち取り47・58）で受けた傷0。向けた組の刃は本人へだけ素の強さ（1倍）にする（味方の兵へは0.35〜0.4のまま）
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; g.dmgMultPlayer = 1; F._hunter = g; return; }
}

t03_komaki.history = '天正十二年（1584）、織田信雄は徳川家康と組んで羽柴秀吉と手を切った。秀吉方に付いた池田恒興が犬山城を落とすと、家康は小牧山を押さえて堀と土塁で固めさせた。三月十七日の夜明け、小牧山を狙って羽黒に陣を張った森長可は、奥平信昌・榊原康政の先手に前から、回り込んだ酒井忠次の手に横から襲われ、三百ほどを失って犬山へ退いた（羽黒の戦い・徳川方およそ五千）。退く時、母衣衆の野呂助左衛門父子が引き返して討死した。三月の末、秀吉は楽田に本陣を置き、二重堀などの砦を並べて小牧山の家康・信雄とにらみ合った。どちらも砦から出ず、最前線の二重堀の砦（守将 日根野弘就）への夜討ちのような小競り合いが続いた。膠着を破ろうと、池田恒興は家康の留守の三河を突く中入りを言い出す。羽黒と二重堀の間隔は縮めた復元で、主人公の組の動きは遊びのための筋書き。';
t03_komaki.famous = [];
// bot：森長可と退く段は、打ち込みを受けても歩みを止めない
t03_komaki.botGuardFlee = (b) => false;
// 11/21 22:00 クラウド 小牧の持ち主（K582・K564）：章の通し（位3 足軽大将・--mobile）で段2 二重堀の木戸の守りに馬上で出て、徳川勢に囲まれ103・120秒で倒れた（2回とも）。
//   一戦だけの見なしでは達成＝持ち越しの身分の馬が元。木戸の守りは砦の中の戦なので、軍勢の馬はそのまま本人だけ徒歩で出る（長久手二・山中城と同じ。敵の数と強さは変えない）
t03_komaki.playerOnFoot = true;
// 目標の並び（goals5.js）。段の一行は行いと場所で書く。「敵を何人討つ」は共通の一つだけ（AR の 1）
const st = (n) => (rt) => (rt.flags.stage ?? 0) >= n;
STAGES.t03_komaki = STAGE_TEXT.slice(1).map((t, i) => (i ? [t, st(i + 1)] : [t]));
withGuard(t03_komaki);

// K1489：③堀の前の田は、本人が田の印の四十五m 内に居ないと終わらない段。ここで関を閉じて敵を本人へ向けると田の外へ引き離され、八百秒終わらなかった（直しあり 十回で負け五のうち三）。討つ務めは次の段へ持ち越す
t03_komaki.k89Skip = (rt) => rt.flags.stage === 3;
export { t03_komaki };
export default t03_komaki;

import { toyotomiMore, MORE as TMORE } from './toyotomi_more.js';
import { wallLineK, allyGroupK } from './bhelp.js';
import { buildFieldworksK } from './yasen_obstacles.js';
// 12/23 02:30 UTC クラウド 小牧の持ち主（12/20 04:40 の枝 cloud/t03-komaki-1220 の直しを main へ：act bot 0233 の★★ 633秒「二の丸の城兵」の印で六秒なにも起きない）：
//   続きの段の寄せ（whenClear）が共通の K153「画面から外れるまで待つ」の上限二十秒に掛かり、岩崎城の狭い曲輪では本人の近くがどこも画面の内で待ち切りになる
//   →八王子・鳥取と同じく四秒で立てる（段の数・敵の数・強さは同じ）。12/23 11時：共通の toyotomi_more.js を変えず、この戦の中で付ける。?k1220kw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1220kw=0\b/.test(location.search || ''))) TMORE.t03_komaki.waitMax = 4;
// 12/25 09:40 UTC クラウド 小牧の持ち主（act bot --mobile 0928 の772秒〔失〕『持ち場の務めを果たせず』段7 fight 60秒 討0 場0：続きの段『木立の鉄砲』が
//   共通の K153 の遠い出所（本人から95〜185m）に湧き、本人 (196,165) から百五十 m 西の (48,136) に出た。組が歩いて来る間に六十秒が切れる・本人は (207,149) で四十秒待った）
//   →鳥取・沢山・一宮と同じ hideLevel（高さの差四m 内・三十六m 内の見えない所。無ければ fromAt の四十m 内の所で四秒待って立てる）。段の数・敵の数・強さは同じ。?k1225kmhl=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225kmhl=0\b/.test(location.search || ''))) TMORE.t03_komaki.hideLevel = true;
// 12/25 15時 UTC クラウド 小牧の持ち主（K1497 kaito 12/25「達成の印が頻繁に出ると簡単すぎる」）：⑧の後の続きの段が六つ（搦手・大手の口・首実検の脇・木立の鉄砲・列の後ろ・草むら）で、
//   一つ六十秒ずつ〔済〕が続き一戦の印が十五。岩石城（K1225GAN65）と同じく三段に束ねる：①搦手の段の二の寄せ・三の寄せが大手の口とその後の二の丸の城兵、
//   ②首実検の脇の段の三の寄せが木立の鉄砲、③列の後ろの段の二・三の寄せが草むらの伏せ二手（先の組を崩せば次が来る）。敵の数・強さ・寄せ方は同じ。
//   三つ寄せる段は刻限を百十秒に。刻切れで済んだ段のうち本人が討0 の段は〔済〕を出さない（timeoutNoMark）。?k1225km97=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225km97=0\b/.test(location.search || ''))) {
  const M = TMORE.t03_komaki, R = M.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  if (fi.length === 6) {
    // 後の段（b）の初めの組を先の段（a）の二の寄せ（先の組を崩せば来る）、b の元の寄せをその後（刻で来る・崩せば来る）に
    const join = (a, b, who, line) => {
      const f = R[fi[a]].fight, g = R[fi[b]].fight, t0 = Math.max(30, ...(f.later || []).map((w) => w.t || 0)) + 8;
      f.later = [...(f.later || []), { t: t0, whenClear: true, say: [who, line], foes: g.foes }, ...(g.later || []).map((w) => ({ ...w, t: t0 + (w.t || 18), whenClear: false }))];
    };
    join(0, 1, '池田恒興', '大手の口に、城兵がまだ踏みとどまっておる！　崩せ！');
    join(2, 3, '池田恒興の郎党', '道の脇の木立から、城の鉄砲が撃って来るぞ！　追い出せ！');
    join(4, 5, '堀秀政', '道の脇の草が揺れた。伏せておるぞ！　払え！');
    M.en.push(['大手の口に、城兵がまだ踏みとどまっておる！　崩せ！', 'Defenders are still holding the main gate! Break them!'],
      ['道の脇の木立から、城の鉄砲が撃って来るぞ！　追い出せ！', 'Castle gunners are firing from the trees beside the road! Drive them out!'],
      ['道の脇の草が揺れた。伏せておるぞ！　払え！', 'The grass beside the road moved. They are lying in wait! Clear them!']);
    for (const i of [fi[5], fi[3], fi[1]]) if (R[i - 1] && !R[i - 1].fight) R.splice(i - 1, 2); else R.splice(i, 1);   // 束ねた段とその前の休みを外す（後ろから）
    M.limit = 110;
    M.timeoutNoMark = true;
  }
}
toyotomiMore(t03_komaki, 't03_komaki');   // K674：勝った後の続きの段（一戦10任務）

// 12/12 物差し 問い1（JPjoy t71）：八段の札を五つの任務にまとめる（段の判定・ピン・敵は変えない。k1212_mono.js・?k1212mono=0 で前）
t03_komaki.missionGroups = [
  [/物見櫓へ下る|柵の切れ目を守る/, '二重堀の砦の柵を守る'],
  // 12/23 13時半 UTC クラウド 小牧の持ち主（act bot --mobile 1328 の1039秒 任務失敗：⑧の後の続きの段『列の後ろに付く徳川の鉄砲組を追い払え』が
  //   この /徳川の鉄砲組/ に掛かり、右上の任務が岩崎の道で『堀の前の田で徳川の鉄砲組を追い払う』（③・二十 km 北西）に戻って見えた）→続きの段の『列の後ろ』は外す。?k1223mg=0 で前
  [typeof location !== 'undefined' && /[?&]k1223mg=0\b/.test(location.search) ? /徳川の鉄砲組/ : /^(?!.*列の後ろ).*徳川の鉄砲組/, '堀の前の田で徳川の鉄砲組を追い払う'],
  [/軍議へ戻る|中入りの下知/, '軍議に出て、中入りの下知を森長可へ届ける'],
  [/五条川/, '中入りの列と五条川を越え、夜道を進む'],
  [/岩崎城/, '岩崎城から出た丹羽の手を払う'],
];
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t03_komaki, [['小牧山', KOMAKI], ['楽田城', RAKUDA], ['二重堀の砦', FORT], ['羽黒', HAGURO]]);
