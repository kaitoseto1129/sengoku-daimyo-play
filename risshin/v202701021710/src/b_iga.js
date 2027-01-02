import { instLod } from './inst_lod.js';
import { useTerrain } from './asset_manifest.js';
// ======================================================================
// 織田家編　天正伊賀の乱・比自山城（天正九年九月）
// 信長公記巻十四は九月三日の諸口侵攻を記す。比自山の夜討ち・攻めあぐね・退去は伊乱記の伝承で補う。
// 丹羽の先手の一組（本隊より先に着き、蒲生忠三郎の下知で動く）で、着陣の夜の夜討ち（佐那具の蒲生陣の夜襲の型）を退ける→
// 翌朝に南の土橋を攻める（第一戦・押し返される）→退いて囲む→夜討ち（第二戦・長岡山の筒井陣）を防ぐ→丹羽・滝川の着いた朝に空城の曲輪を調べる（第三戦）。
// 比自山の退去日を佐奈具の九月十一日と混同しない。数・各隊の位置・時間配分は遊びの復元。
// 北（-z）に尾根の曲輪、南（+z）に大手と織田の陣。城域南北約415m・東西約185m・比高約150mを実寸で使う。
// ======================================================================
import * as THREE from 'three';
import { evPerson } from './b_ev6.js';
// 15分の段（kaito 11/8 夜・docs/oda15_plan_1108.md の 28）：段の中身は iga/ に一段一ファイル
import * as IG_OPEN from './iga/shinnyu.js';
import * as IG_YOIN from './iga/yoin.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { yamaLift } from './yamalift.js';
import { SOLIDS, solidRect, solidCircle, nobori, hut, yagura, campfire, kabukimon, tawara, tobira, palisade, jinmaku, takataba, kagaribiBatch, dorui, solidSeg, packSoloGeo } from './props.js';
import { distToPolyline } from './world.js';
import { drawGroundAt, avoidCameraBodies } from './render_camera.js';
import { localClear } from './army_local_way.js';
import { flagTexture } from './textures.js';
import { UNIT_MAT } from './units.js';
import { RANKS } from './state.js';
import { sfx, enemyRush } from './audio.js';
import { gauss, enemyGroup, allyGroup, nm, unitPos, ringWall, k712March, prewarmSteps } from './bhelp.js';
import { applyLook, NIGHT, DAWN, dress, gone as groupGone } from './b_inabayama.js';
import { isEn, addEn, tr } from './i18n.js';
// K516 英語版：英語の時だけ伊賀の字の表を読む（日本語は読まず重さ0）
if (isEn()) import('./i18n_iga.js').then((m) => addEn(m.default)).catch(() => {});
const K1211IGA = !/[?&]k1211iga=0(&|$)/.test(globalThis.location?.search || '');
const K1212IGAROOM_OFF = /[?&]k1212igaroom=0(&|$)/.test(globalThis.location?.search || '');
const K1212IGAATK_OFF = /[?&]k1212igaatk=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 クラウド伊賀の持ち主（act bot --mobile 0659 の216秒★：崩れて退く山道の伊賀衆の侍が本人のすぐそばで六秒なにもしない）。?k1223igarb=0 で前
// 12/24 13:00 UTC クラウド伊賀の持ち主（act bot --mobile 1240・1250：包囲の夜の段の本人の討ち 1・0＝寄せが陣の口の印へ向かう間に味方に止められる）：段2 と同じ斬り込み（seekPlayer）を包囲の夜にも。?k1224igas2=0 で前
const K1224IGAS2 = !/[?&]k1224igas2=0(&|$)/.test(globalThis.location?.search || '');
// K289（12/26・12/28 に今の main へ当て直し）：南の曲輪は地面が急（二十m で三十m 上がる）。自動の番所が坂に掛かり、軒まで十七m の高床の家が麓の空に浮いて見えた。
//   軒までの九点の高さの差が 1.2m を超える所には建てない（castle_plan.js の lifeHeightRange）。?k1226igs=0 で前
const K1226IGS = typeof location === 'undefined' || !/[?&]k1226igs=0(&|$)/.test(location.search);
const K1225IGASM = !/[?&]k1225igasm=0(&|$)/.test(globalThis.location?.search || '');
const K1225IGABACK = !/[?&]k1225igaback=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 15:00 UTC クラウド伊賀の持ち主（act bot 1439・1440：段2 は三十五秒・本人の討ち 2＝易しすぎ・K1497「達成しやすいと離脱される」）：
//   本人へ斬り込ませる段（seekPlayer）だけ、本人が三人討つまでは寄せ直し（o.more）を段の始めから七十五秒の内・五度まで許す（兵は足さず向け直す・?k1225igak3=0 で前）
const K1225IGAK3 = !/[?&]k1225igak3=0(&|$)/.test(globalThis.location?.search || '');
const K1226IGASA = !/[?&]k1226igasa=0(&|$)/.test(globalThis.location?.search || '');   // 斬り込んだ組を押し返しに数えない（5570 行あたり）
// 12/26 19:40 UTC クラウド伊賀の持ち主（19:10 の残り・act bot 1842 POSLOG 123〜144秒：段2 の寄せ直しが逃げ残りの一〜二人の組ばかりで、陣の口の味方に一息で崩れ本人まで来ない）：
//   寄せ直しの組が四人に満たない時は、ほかの退いた組・林の二人組も同じ時に向け直して、合わせて六人ほどの寄せにする（兵は足さない・出し入れは触らない・?k1226igath=0 で前）
const K1226IGATH = !/[?&]k1226igath=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 21:30 UTC クラウド伊賀の持ち主（21:10 の行の【次】・act bot 2056/2059/2102：段2 の本人の討ち 0〜2＝本人へ斬り込んだ組が陣の口の味方に先に崩される）：
//   本人へ斬り込んだ組（_igaSeek）は二十秒の間、本人でない者の刃を三割五分だけ受ける（共通の takeNonPlayer・天王寺の組と同じ手。兵は足さない・出し入れは触らない・?k1226iganp=0 で前）
const K1226IGANP = !/[?&]k1226iganp=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 23:40 UTC クラウド伊賀の持ち主（22:36 の行の【次】・act bot 2237/2238/2254/2255：段4 包囲の夜の本人の討ち 8・2・7・3＝二以下の回あり・K1497 易しすぎ）：
//   包囲の夜で本人へ斬り込んだ組は、本人がこの段で三人討つまでの間だけ、十二秒、本人でない者の刃を六割受ける（段2 の三割五分・二十秒は夜には強すぎて陣の口が押し負けた 2130。
//   軽く短く・本人が三人討てば戻す。兵は足さない・出し入れは触らない・?k1227igann=0 で前・紙 docs/specs/iga_nn_1227.md）
const K1227IGANN = !/[?&]k1227igann=0(&|$)/.test(globalThis.location?.search || '');
const K1228IGADL = !/[?&]k1228igadl=0(&|$)/.test(globalThis.location?.search || '');   // 包囲の夜の期限を斬り合いの間だけ待つ（12/28 00:00 UTC・下の deadline の所）
// 12/26 22:45 UTC クラウド伊賀の持ち主（act bot PC 2235 の POSLOG：段2 の寄せ直しで合わせた三組〔一・二・一人〕が本人から 24・29・34m から別々に歩き、
//   五〜十五秒ずれて一人ずつ着いた）：合わせた組は、陣の口に近い組ほど遠い組との差の分だけ歩き出しを遅らせ、一つの塊で着かせる（最大十秒・兵は足さない・
//   出し入れは触らない・紙 docs/specs/iga_sy_1226.md・?k1226igasy=0 で前）
const K1226IGASY = !/[?&]k1226igasy=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 23:55 UTC クラウド伊賀の持ち主（23:10 の【次】①・act bot 携帯 2331 の POSLOG：段2 の寄せ直しで林の二人組〔九十九折りの道の脇 (24,3)・(-20,-6) に潜む〕が
//   igaAdvance で陣の口へ直に一本の道を引かれ、切岸に突き当たって (19,6)・(-17,-2) で足踏みのまま段2 が終わった〔138〜170秒〕。(-20,-6) は |x|<20 の決まりから外れ、
//   (24,3) は z>-5 で山道の折れ目をたどらなかった）：九十九折りの上（|x|≦30・z<12）から陣へ下りる組は、元の所より下の折れ目を順にたどる（兵の数・湧き・出し入れは同じ・?k1226igapw=0 で前）
const K1226IGAPW = !/[?&]k1226igapw=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 16:15 UTC クラウド伊賀の持ち主（act bot 1600：包囲の夜の段は六十七秒・本人の討ち 1＝夜の寄せ三組が陣の口の味方に崩されると、寄せ直し（o.more）が無いまま段が終わる）：
//   包囲の夜にも寄せ直しを付ける。昼の兵を消した後の空き（igaRoom）の内で、画面の外の林の口から夜の小勢（侍一・足軽五まで）を二組まで出す（?k1225igan=0 で前）
const K1225IGAN = !/[?&]k1225igan=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 16:25 UTC クラウド伊賀の持ち主（act bot 1606 PC：段2 の 148〜232秒、本人は陣の口の印に立ったまま二十五m 内に敵 0 で八十余秒＝寄せの組が林の道で
//   着かず、退きもせず、段が閉じなかった）：寄せが出そろった後、本人の三十m 内に敵が十秒いなければ、まだ尽きていない寄せの組を林へ退かせる（消さず歩いて退く・
//   兵は足さない）。そうすれば寄せ直し（o.more）か「退いた」の決まりで段が進む（?k1225igaq=0 で前）
const K1225IGAQ = !/[?&]k1225igaq=0(&|$)/.test(globalThis.location?.search || '');
// K1566（K1497 の続き・?try=1 の裏・?k1566=0 で前）：着かない寄せを退かせると、本人が戦わずに段が済む（前の段で討っていれば立つだけ）か、敵のいないまま止まった。
//   本人がこの段で一人も討っていない間は、退かせる代わりに寄せを本人へ向かわせる（三度まで）。それでも着かなければ退かせて次の組（o.more）を足す
const K1566 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1566');
// 12/25 17:10 UTC クラウド伊賀の持ち主：段2 の西の谷の伏せの寄せを PC でも八秒に出す（?k1225igapb=0 で前）
const K1225IGAPB = !/[?&]k1225igapb=0(&|$)/.test(globalThis.location?.search || '');
const K1225IGAWK = !/[?&]k1225igawk=0(&|$)/.test(globalThis.location?.search || '');
const K1225IGABK = !/[?&]k1225igabk=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 20:30 段2 の西の谷の組の眠りの覚えは寄せに回す時に立てて足す
const K1225IGALB = !/[?&]k1225igalb=0(&|$)/.test(globalThis.location?.search || '');
const K1225IGATOP = !/[?&]k1225igatop=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 00:00 UTC クラウド伊賀の持ち主（act bot --mobile 2349：段2 夜討ち 0・段4 包囲の夜 0＝寄せの組が本人の二十m に入る前に味方の列に止められる）：本人へ斬り込む口を二十m→三十五m（同じ高さ三m 内のまま・兵は足さない）。?k1225igas35=0 で前
const K1225IGASEEK = /[?&]k1225igas35=0(&|$)/.test(globalThis.location?.search || '') ? 20 : 35;
const K1224IGARING_OFF = /[?&]k1224igaring=0(&|$)/.test(globalThis.location?.search || '');
const K1223IGARB_OFF = /[?&]k1223igarb=0(&|$)/.test(globalThis.location?.search || '');
const K1224IGARB_OFF = /[?&]k1224igarb=0(&|$)/.test(globalThis.location?.search || '');
const K1212IGARG_OFF = /[?&]k1212igarg=0(&|$)/.test(globalThis.location?.search || '');
const K1212IGA_OFF = /[?&]k1212iga=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAMV_OFF = /[?&]k1219igamv=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAMD_OFF = /[?&]k1219igamd=0(&|$)/.test(globalThis.location?.search || '');
const K1224IGAAT_OFF = /[?&]k1224igaat=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 17:40 UTC クラウド伊賀の持ち主（act bot 1719-2 の709秒 (8,-172) で★★『前へ進もうとしても進めない』3回）：門の口を通す寄せを、波が三十六m 内でも効かせる
const K1219IGAAR_OFF = /[?&]k1219igaar=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAGT_OFF = /[?&]k1219igagt=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGARD_OFF = /[?&]k1219igard=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAEN_OFF = /[?&]k1219igaen=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGADW_OFF = /[?&]k1219igadw=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGADM_OFF = /[?&]k1219igadm=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 クラウド伊賀の持ち主（docs/specs/iga_wl_1227.md）：逆寄せの新手は本人でない者の刃を三割五分・侍大将は二割に（本人に着く前に味方に崩されない）。?k1227igaws=0 で前
const K1227IGAWS_OFF = /[?&]k1227igaws=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 07:20 UTC クラウド伊賀の持ち主（docs/specs/iga_ld_1227.md）：逆寄せの侍大将は本人でない者の刃を二割→五分に、波が済んだ後も生きている間は外さない（味方の侍の群れに先に討たれない）。?k1227igald=0 で前
const K1227IGALD_OFF = /[?&]k1227igald=0(&|$)/.test(globalThis.location?.search || '');
const K1227IGAHW_OFF = /[?&]k1227igahw=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 21時 クラウド伊賀の持ち主（act bot 2055：比自山の伊賀衆の侍大将を本人の百二十六m 先で味方が討った＝K1227IGAHW の八十m の外）：底の掛かる間合いを百六十m に（?k1227igahf=0 で前・docs/specs/iga_hw_1227.md の九）
const K1227IGAHF_OFF = /[?&]k1227igahf=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 14:50 UTC クラウド伊賀の持ち主（docs/specs/iga_hd_1227.md・K1497 易しすぎ）：終の逆寄せの波の本人への刃を四割→七割に（命が半ばを切れば今の二割半の受け止めのまま）。?k1227igahd=0 で前
const K1227IGAHD_OFF = /[?&]k1227igahd=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAHP_OFF = /[?&]k1219igahp=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAREST_OFF = /[?&]k1219igarest=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAFAR_OFF = /[?&]k1219igafar=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 22時 クラウド伊賀の持ち主（act bot --mobile 2155-2 の526秒：逆寄せの新手 二十三人が (33,−143) の切岸の上で本人へ降りられず一点に重なって二十秒止まった）：
//   本人が曲輪から遠い時の新手の出所は、共通の見えない所（k830WaveSpot）のうち、本人まで切岸・柵を越えずに歩ける線（localClear の山の決まり）のある所に限る。?k1212igaw=0 で前
const K1212IGAW_OFF = /[?&]k1212igaw=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGANW_OFF = /[?&]k1219iganw=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAST_OFF = /[?&]k1219igast=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGALO_OFF = /[?&]k1219igalo=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGABW_OFF = /[?&]k1219igabw=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGABW2_OFF = /[?&]k1219igabw2=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 14:15 UTC クラウド伊賀の持ち主（act bot --mobile 1352 の730秒★：前の波の取って返す新手の弓二人が本人の一m八・二m三で射ずに六秒立つ。脇差を抜かせる口が今の波〔W.g〕の兵しか見ていなかった）：
//   三m半の内の脇差は、今の波に限らず城方の全部の組の弓に効かせる（兵の数・刃・強さは同じ・?k1223igabw3=0 で前）
const K1223IGABW3_OFF = /[?&]k1223igabw3=0(&|$)/.test(globalThis.location?.search || '');
const K1219IGAAR2_OFF = /[?&]k1219igaar2=0(&|$)/.test(globalThis.location?.search || '');
const K1228IGADR_OFF = /[?&]k1228igadr=0(&|$)/.test(globalThis.location?.search || '');
const K1228IGAGP_OFF = /[?&]k1228igagp=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 段3 の登りで敵が本人へ寄って来ない間に山道の一組を向ける
// 12/28 14:30 UTC クラウド伊賀の持ち主（K1689c 自動の目：札「陣の口で、伊賀衆の夜討ちを防げ」の 145 秒に映る寄せ手 0 人＝夜討ちの組が尽きた後も、
//   火が残る間・本人が陣の口へ戻るまでの間、札が「防げ」のまま）：寄せが尽きたら札を「陣の口の列に戻り、次の寄せに備えよ」へ替える（兵・段・時計は変えない）。?k1228igaz=0 で前
const K1228IGAZ_OFF = /[?&]k1228igaz=0(&|$)/.test(globalThis.location?.search || '');
const K1220IGAWB_OFF = /[?&]k1220igawb=0(&|$)/.test(globalThis.location?.search || '');
const K1220IGABW4_OFF = /[?&]k1220igabw4=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 クラウド伊賀の持ち主（物差し⑥ 03:22 の写真の③：土橋の右の切岸の面が灰の一色の板に見えた）：伊賀の土の絵（ほぼ一色の淡い斑）を切岸の土肌（tBank）にも貼っていたので、
//   共通の切岸の土塊・割れ・根の読み（bankGrain）が平らに潰れていた。切岸の土肌は共通の絵（earth）に戻す（絵の読む回数・描く回数は同じ）。?k1223igabank=0 で前
const K1756IG = !/[?&]k1756ig=0(&|$)/.test(globalThis.location?.search || '');
const K1223IGABANK_OFF = /[?&]k1223igabank=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 クラウド伊賀の持ち主（描かずの数え SEED=3/5：土橋へ登る段で本人の十五m 内の敵の多くが一つ上の折り返しに八m 以上高く構え、届かず斬り合えない）。?k1223igard2=0 で前
const K1223IGARD2_OFF = /[?&]k1223igard2=0(&|$)/.test(globalThis.location?.search || '');
const K1220IGABW3_OFF = /[?&]k1220igabw3=0(&|$)/.test(globalThis.location?.search || '');
import { k830WaveSpot, seenSpot } from './spawn_sight.js';
// 波の外でも本人の三m半の内の伊賀衆の弓は脇差を抜く（12/20 02:25・?k1220igabw3=0 で前）。
// 12/20 05:40 UTC クラウド伊賀の持ち主（act bot --mobile 0528 の695秒★：前の波の取って返す新手の弓が本人の0.9m で脇差0 のまま六秒立つ。
//   逆寄せの間は戦の update が止まり（jikanFrozen）、波の見張りは今の波の組だけを見るので、前の波の残りの弓が漏れていた）→ 波の見張りからも呼ぶ
function igaBowNear(rt, dt) {
  const F = rt.flags;
  if (K1220IGABW3_OFF || !rt.player?.u || !rt.army.drawSidearm || (F._igaBw3T = (F._igaBw3T || 0) - dt) > 0) return;
  F._igaBw3T = 1;
  const P = rt.player.u.pos, pt = rt.player.u.team;
  for (const g of rt.army.groups) {
    if (g.team === pt) continue;
    for (const u of g.units) if (u.alive && !u.gone && u.type === 'bow' && !u.sidearm && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 3.5) { rt.army.drawSidearm(u); u.target = null; u.aiT = 0; }
  }
}
function igaWaveSpot(rt, P) {
  const W = rt.world, lim = (rt.def?.moveLim || 176) - 6, cam = rt.camera?.position;
  const to = { x: P.x, y: P.y ?? W.heightAt(P.x, P.z), z: P.z }, q = { x: 0, y: 0, z: 0 };
  let a0 = cam ? Math.atan2(P.z - cam.z, P.x - cam.x) + Math.PI : 0;
  for (const k of [90, 75, 60, 48, 40]) for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    q.x = P.x + Math.cos(a) * k; q.z = P.z + Math.sin(a) * k;
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W.walkable?.(q.x, q.z) === false || (W.slopeTan?.(q.x, q.z) ?? 0) > 0.7) continue;
    if (cam && seenSpot(rt, q.x, q.z)) continue;
    q.y = W.heightAt(q.x, q.z);
    if (!localClear(rt.army, q, to, true)) continue;
    return { x: q.x, z: q.z };
  }
  return null;
}
// 深手で戦えない兵だけが残っても、敵の寄せが続くとは数えない。
const igaReady = (u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && !u.rearWound && (!u.noTarget || u.igaLurk) && !u.dropped && u.wpnKind !== 'none';
const gone = (g) => groupGone(g) || !g.units.some(igaReady);
// 12/24 19:40 UTC クラウド伊賀の持ち主：土橋へ登る段の藪の小勢が上限で出せない時、近くの伊賀衆の槍の組を本人へ寄せる（兵は足さない）。
const K1224IGAYB_OFF = /[?&]k1224igayb=0(&|$)/.test(globalThis.location?.search || '');
const K1225IGAWB60_OFF = /[?&]k1225igawb60=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 クラウド伊賀の持ち主（K1227IGALD の【次】・act bot 0705・0710-3 の548・675秒：取って返す新手の侍大将が本人の二〜三m で塀に遮られ六秒）：塀越しの斬り先（K1220IGAWB）は aiT 二秒で組の的（本人）へ戻り、また塀へ歩いて止まるの繰り返しだった。
//   act bot 1029 の507〜563秒は塀の向こう六〜八m を一〜三m うろついて五十六秒＝六m・一m の見張りに掛からなかった→見張りを十m に広げ、うろついても十m 内で塀越しが三秒続けば渡す（act bot 1036 の796〜822秒も同じ所 (10,-168) でうろついた）。
//   斬り先を八秒持たせる（毎秒 aiT を足し直す・相手が死ぬ／逃げる／本人の塀が無くなれば放す。兵の数・刃・強さ・出し入れは同じ・紙 docs/specs/iga_wh_1227.md・?k1227igawh=0 で前）
const K1227IGAWH_OFF = /[?&]k1227igawh=0(&|$)/.test(globalThis.location?.search || '');
const K1224IGAKW_OFF = /[?&]k1224igakw=0(&|$)/.test(globalThis.location?.search || '');
function igaPullNear(rt, k) {
  const F = rt.flags, me = rt.player.u, P = me.pos, used = F._igaPulled || (F._igaPulled = new Set());
  let best = null, bd = 80;
  for (const g of rt.army.groups || []) {
    if (!g || g.team !== 1 || used.has(g) || g.civ || g.routed || g.retreatOnly || g.order === 'flee' || g === F.sally ||
        (F.lines || []).includes(g) || g === F.momochi?.group || g.units.some((u) => u.noAI || u.type === 'busho')) continue;
    const us = g.units.filter((u) => igaReady(u) && !u.noTarget && u.type !== 'gun' && u.type !== 'bow' && Math.abs(u.pos.y - P.y) < 6);
    if (us.length < 3) continue;
    let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
    const d = Math.hypot(cx - P.x, cz - P.z);
    if (d >= 18 && d < bd) { bd = d; best = g; }
  }
  if (!best) return null;
  used.add(best);
  best.order = 'attack'; best.focus = me; best.aggro = Math.max(best.aggro || 0, 20); best.seekRange = Math.max(best.seekRange || 0, 30);
  best.hold = false; best.noRout = false; best.morale = Math.max(best.morale || 0, 60);
  for (const u of best.units) if (igaReady(u) && u.type !== 'gun' && u.type !== 'bow' && Math.abs(u.pos.y - P.y) < 6) {
    if (!u.target || !u.target.isPlayer) { u.target = null; u.atk = null; u.aiT = 0; }
    u.moveTo = null;
  }
  rt.say('足軽', k === 2 ? '上の伊賀衆が下りて来たぞ！' : k ? 'また斬り込んで来る！　槍を向けよ！' : '坂の上から伊賀衆じゃ！　脇を固めよ！', 3);
  return best;
}
// 押し負けまでの猶予と、任務に出す残り秒数をそろえる。
const IGA_BREACH_LIMIT = 30;
import { depthStart, depthTick, rest, move, depthBot } from './b_depth.js';
import { jikanPin } from './k780_jikan.js';
import { uS, uA, camp } from './b_mid.js';
import { sleepFarFor } from './real_focus.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, inPoly } from './castle_plan.js';
import { HIJIYAMA_PLAN, SHU, KITA, KITASOTO, HIGASHI, KITAEND, SHU_SOUTH, SHU_NORTH, APPROACH, RIDGE, RIDGE_LEVELS, EAST } from './castles/hijiyama.js';
import { demRelief } from './dem.js';
import { monomi, horiboriHeight } from './castle_parts.js';
import { k15Fade } from './oda15_kit.js';
import { chargeFujinBlocks, chargeWithRoom } from './mass_charge.js';   // K467
import { sideGuard } from './guard_refill.js';
import { isTouch } from './touch.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { pruneFar } from './depth_reserve.js';   // 12/25 段2 の西の谷の組を起こす枠
import { FUJIN } from './fujin_layout.js';
// 11/28 20:35 UTC クラウド 伊賀の持ち主（K564）：携帯の始めの陣の六十秒が 262〜266 人（上限250越え）。本人の六〜五十m に布陣の表の「織田の備」が
//   上限＋12 まで立ち、近いので外せなかった→越前・長久手と同じく携帯だけ表の空きを十六引く（近い備は上限の内で立つ・パソコンは tRoomPC 0＝今まで通り）
// 11/28 22:40 UTC クラウド 伊賀の持ち主（K564：一コマずつの数え _k06_capsrc 300 --mobile で 5998コマ中 352コマ越え・山 271（140秒 筒井定次の手と
//   伊賀衆の備の二線が同じ一瞬に出る）・続けての越え最長52コマ）：携帯だけ表の空きを二十四引き、筒井定次の手の足軽は残りの枠（出る途中の兵も数える）に合わせる
if (FUJIN.iga) Object.assign(FUJIN.iga, { tRoom: -24, tRoomPC: 0 });
// 12/25 12:50 UTC クラウド伊賀の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：この戦の間引き（逆寄せの枠空け・携帯の上限の外し・
//   退く組の片付け・城の遅れ兵の片付け）は本人／カメラの六十〜百m だけで見て、画面の中・霧の手前の味方も外していた（共通の despawn は画面の中・九十m の内の敵だけを走らせて外し、味方はその場で消す）。
//   手取川・小牧の tdCut（K1225TD）と同じ物差しで、画面の中で霧の果て＋五m（九十m より手前なら九十m）より手前の兵は外さない（画面の外か霧の奥へ出てから次の見回りで外す）。
//   敵で画面の中・九十m の内の者は共通の despawn が退く者に回して走らせるので今まで通り外す。?k1225igavd=0 で前
const K1225IGAVD = !(typeof location !== 'undefined' && /[?&]k1225igavd=0(&|$)/.test(location.search));
// 12/26 12:25 UTC クラウド伊賀の持ち主（06:00 の【未】②「東の林の組が夜の始めから flee で寄せにならない」）：act bot PC 描かず 1206 の POSLOG＝
//   夜討ちの伏せ waveB は立てた時の三人にだけ狙われぬ印（noTarget）を付け、後から覚え（_rfBank）から起きた兵（157〜177秒に 3→8）には付いていなかった。
//   陣の東の柵のすぐ内 (34,50) で昼の味方に見つかって 183〜203秒に 8→3・士気 15 まで削られ、夜の始めに二人のまま崩れて逃げていた。
//   寄せに出す（igaAdvance・igaSent）までは、後から起きた兵にも同じ印を付け、伏せの間は自分から斬りかからない（兵の数・出し入れは触らない）。?k1226igahb=0 で前
const K1226IGAHB = !(typeof location !== 'undefined' && /[?&]k1226igahb=0(&|$)/.test(location.search));
const igaHideB = (rt) => {
  const W = rt.flags.waveB; if (!K1226IGAHB || !W) return;
  for (const g of W) {
    if (!g || g.igaSent || g.routed) continue;
    if (!g._igaHid) { g._igaHid = true; g.aggro = 0; g.seekRange = 0; }
    for (const u of g.units) if (u.alive && !u.gone && !u.noTarget && !u.fleeing) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; }
  }
};
const igaSeen = (rt, u) => K1225IGAVD && !!u.mesh && !u.offscreen && !u.isPlayer &&
  (u.camD ?? 999) < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5) &&
  !(u.team !== rt.player?.u?.team && (u.camD ?? 999) < 90 && !u._k153Leave);
// 逆寄せの新手の枠を空ける：本人から七十m より遠く画面の外の伊賀衆と、九十m より遠く斬り合っていない味方を遠景へ退かせる（討ちに数えない）。多くて max 人
const igaWaveRoom = (rt, keepG, max, tag) => {
  const S = rt._k780j, P = rt.player.u.pos, tm = rt.player.u.team;
  let live = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
  const want = Math.min(max, (S?.size || 20) + 2 - (250 - live));
  if (want <= 0) return;
  let freed = 0;
  for (const u of [...rt.army.units]) {
    if (freed >= want) break;
    if (!u.alive || u.gone || (keepG && u.group === keepG) || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard) continue;
    if (!u.offscreen && (u.camD ?? 0) < 60 || igaSeen(rt, u)) continue;
    // 味方は九十m より遠く、斬り合っていない者だけ（見える所の軍勢は減らさない）
    if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < (u.team === tm ? 90 : 70) || u.team === tm && (u.target || u.group?.order === 'attack')) continue;
    rt.army.despawn(u); freed++;
  }
  if (freed && S) (S.log || (S.log = [])).push(`${rt.t | 0}:${tag}${freed}`);
};
// 12/25 13:40 UTC クラウド伊賀の持ち主（全アカウントの一番の禁止）：場面替えの三か所（夜明けの空城の城兵・夜明けの伏せ二人組・包囲の夜へ替わる時の昼の兵）は
//   暗転が無く、画面の中で九十m より先・霧の手前の敵がその場で消えていた。そういう者は外さず「後で外す」の列に入れ（狙われず・撃たず）、
//   毎コマの見回り（igaLaterSweep）で画面の外か霧の奥へ出た時、または九十m の内へ入った時（共通の despawn が走らせて外す）に外す。段の数えは組から抜くので変わらない。?k1225igavd=0 で前
// 12/26 14:40 UTC クラウド伊賀の持ち主（06:00 の行の残り①：包囲の夜の寄せが二〜五人と薄い）：後で外す列の者（狙われず・討たれず・画面を出たら外れる）を
//   igaEnemy の枠（二百四十）に数えていたため、夜へ替わった時に西の谷の組・山道の組が二人ほどしか立たなかった。列の者は数えない（兵の上限は realCapOf の見回りがそのまま守る・
//   画面の中の兵は消さない）。立てる数を触るので、関所の近づく試し（kieru_walk）を通すまでは ?k1226igalr=1 の時だけ（全アカウントの一番の禁止の決まり）
const K1226IGALR = typeof location !== 'undefined' && /[?&]k1226igalr=1(&|$)/.test(location.search);
const igaOut = (rt, u) => {
  if (!igaSeen(rt, u)) { u.fleeing = false; rt.army.despawn(u); return; }
  const F = rt.flags, g = u.group;
  if (g) {
    const i = g.units.indexOf(u); if (i >= 0) g.units.splice(i, 1); g._cntF = -1; if (g.leader === u) g.leader = null;
    // 共通の despawn と同じく、無傷で退いた者は陣形の持ち場を詰め、討死に数えない（後で外す時は組を外して二度詰めない）
    if (u.hp > 0 && !u.woundOut && u.slot >= 0) {
      for (const o of g.units) if (o.slot > u.slot) o.slot--;
      if (g._slotTypes) g._slotTypes.splice(u.slot, 1);
      u.slot = -1; g._mix = null; u._shrunk = true; g.initial = Math.max(0, g.initial - 1);
      const A = rt.army; (A._shedN ||= {})[u.team] = (A._shedN[u.team] || 0) + 1;
    }
  }
  u.noTarget = true; u.invuln = true; u.target = null; u.atk = null; u.swing = null; u.bind = null;
  (F._igaLater || (F._igaLater = [])).push(u);
};
const igaLaterSweep = (rt) => {
  const L = rt.flags._igaLater; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const u = L[i];
    if (!u.alive || u.gone) { L.splice(i, 1); continue; }
    if (!igaSeen(rt, u)) { L.splice(i, 1); u.fleeing = false; if (u._shrunk) u.group = null; rt.army.despawn(u); }
  }
};
const igaRoom = (rt) => { let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; return realCapOf(rt.def) - 5 - n; };
import { placePlayer, moveOrAsk, askThen } from './b_opening.js';
import { battleEvent, EVENT_FIRE_START, EVENT_RETREAT, EVENT_UNIT_BREAK, EVENT_MESSENGER } from './battle_events.js';
let igDem = null;
useTerrain('dem_hijiyama', (data) => { igDem = data; });
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
// 布を巻いた印は装いに残る。二度目の出血でも、残る布へ案内する。
const igaNeedsTreatment = (rt) => (rt.player.u.hp < rt.player.u.maxHp * 0.5 || rt.player.u.wounds?.bleed > 0.0001) &&
  rt.player.treatmentLeft > 0;
// 火は味方の消火の組が消す（長押しの札と案内は出さない。Simple is the best）。
// 動けない組は本陣の控えが引き継ぎ、実際に軒へ着いて水を掛ける。
const igaNeedsDousing = () => false;

const CAMP = { x: 0, z: 40 };                     // 丹羽の陣
// 陣の輪郭の杭柵（solid）。大手・東西・裏の寄せ口は空ける。
const IGA_CAMP_FENCE = [[-38, 26, -38, 42], [-38, 56, -38, 80],
  [38, 12, 38, 18], [38, 32, 38, 42], [38, 56, 38, 80], [-22, 80, -10, 80], [10, 80, 38, 80]];
// 12/05 クラウド 伊賀の持ち主（K582：act bot --mobile 夜討ち 89〜92秒 (-37,71)『織田の備 6 二』の侍が、武将に付けた持ち場 (-38,69)＝西の杭柵の線の上へ
//   寄れず二十秒止まる★・六本に二本）：武将に付いた布陣の塊（fujin_place の _gu）の持ち場が杭柵の線から四m 内に落ちたら、塊の今いる側へ五m 離す。
//   持ち場の横（_sl）か前後（_sf）の軸のうち柵に直角に近い方だけずらす（兵は足さない・並びはそのまま）。
function igaFenceSlots(rt) {
  const F = rt.flags, list = F._fj; if (!list || !list.length) return;
  if ((F._igaFsT || 0) > rt.t) return; F._igaFsT = rt.t + 1;
  for (const g of list) {
    const r = g && g._fjR, gu = r && r._gu; if (!gu || !gu.alive || gu.gone || g.routed || g._fjGo) continue;
    const f = r.facing || 0, L = (r._sl || 0) + (r._off || 0), sf = r._sf || 0;
    const px = gu.pos.x + Math.sin(f) * sf + Math.cos(f) * L, pz = gu.pos.z + Math.cos(f) * sf - Math.sin(f) * L;
    for (const [x0, z0, x1, z1] of IGA_CAMP_FENCE) {
      const vert = x0 === x1, a = vert ? px - x0 : pz - z0, along = vert ? pz : px, lo = Math.min(vert ? z0 : x0, vert ? z1 : x1), hi = Math.max(vert ? z0 : x0, vert ? z1 : x1);
      if (Math.abs(a) >= 4 || along < lo - 2 || along > hi + 2) continue;
      let c = 0, n = 0; for (const u of g.units) if (u.alive && !u.gone) { c += vert ? u.pos.x - x0 : u.pos.z - z0; n++; }
      const side = (n ? c / n : a) >= 0 ? 1 : -1, d = side * 5 - a;   // 柵に直角な向きへ d だけ動かす
      // 横の軸 (cos f, −sin f)・前後の軸 (sin f, cos f) のうち、柵に直角な成分の大きい方で動かす
      const lat = vert ? Math.cos(f) : -Math.sin(f), fwd = vert ? Math.sin(f) : Math.cos(f);
      if (Math.abs(lat) >= Math.abs(fwd)) r._sl = (r._sl || 0) + d / lat; else r._sf = sf + d / fwd;
      const nx = px + (vert ? d : 0), nz = pz + (vert ? 0 : d);
      r.x = nx; r.z = nz;
      if (g.order === 'hold' && g.anchor && Math.hypot(g.anchor.x - px, g.anchor.z - pz) < 3) { g.anchor = { x: nx, z: nz }; g._fitAt = 0; for (const u of g.units) u.moveTo = null; }
      break;
    }
  }
}
const BRIDGE_ROAD_INDEX = APPROACH.findIndex(point => point[0] === 0 && point[1] === -48);
// 陣の北の山すそ、伊賀衆の群れを置く所（木を間引いて見通す）。
// 燃える家（FOOT_HOMES）の前、陣から見て家の手前に寄せる（家の陰に隠れていた。10/29 16:10 採点）。
// 群れの迫力（10/30 採点）：家の前の二つを厚くし、山すその正面にも下りて来る列を一つ。
const IGA_CROWDS = [[-30, 25, 24, 9, 84, 15830], [34, 24, 22, 9, 74, 15831], [-4, -8, 34, 8, 90, 15834]];
const igaCrowdClear = (x, z) => IGA_CROWDS.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 3 && Math.abs(z - cz) < d / 2 + 3);
const campClearing = (x, z) => Math.abs(x) < 58 && z > -10 && z < 108;
// 伊賀市の城跡資料：観音寺跡は山上の城域。現在の寺を天正九年の堂として置かない。
// https://adeac.jp/iga-city/texthtml/d500010/mp000010-100050/ht300070
// 麓の在所・人数・細道は推定復元。城下町にせず、寺から下りた僧も村の者と退く。
// 東の包囲陣・小城館から離れた南東の裾を使い、大手・土橋・陣の柵を横切らない。
const PEOPLE_HOMES = [[96, 70], [112, 104]];
const PEOPLE_PATHS = [
  [[86, 80], [106, 82], [132, 122], [164, 170], [192, 230]],
  [[96, 75], [106, 82], [132, 122], [164, 170], [192, 230]],
  [[98, 98], [104, 116], [132, 142], [164, 182], [192, 230]],
  [[112, 109], [122, 118], [142, 146], [164, 182], [192, 230]],
];
const PEOPLE_BANDS = PEOPLE_PATHS.map((path, i) => ({
  x: path[0][0], z: path[0][1], mode: i % 2 ? 'inside' : 'watch',
  kinds: i === 0 ? ['farmer', 'farmer', 'woman', 'child', 'elder']
    : i === 2 ? ['townsman', 'merchant', 'monk', 'woman'] : ['farmer', 'woman', 'child', 'elder'],
  route: path.slice(1).map(([x, z]) => ({ x, z })), routeEnd: 'wait',
}));
// 持ち場から見える山すその茅葺きの家（曲輪の外）。民は置かず、中は麓の民家と同じ推定復元。杉の木立が背と脇を囲む。
// 1/02 持ち主：東の一戸 (33,14) は裾の切岸に掛かり、低い隅が 4.5m 宙に浮いて束の上の箱に見えた（ie_uki の数え・連絡帳 1/02 フル六）。
//   6m 北東の平場 (39,18.5) へ寄せる（浮き 0.33m＝共通の石積みで埋まる幅。篝火 (44,16)・竹束の列 x≤34 に掛けない）。?sj0102iu=0 で前
// 1/02 13:00 UTC クラウド伊賀の持ち主：重さの帳 gate（同じ箱で旧と交互・BUDGET_PAIR）が 95% 244.4／旧 220.2（+11%）で ✕ → 既定を外し ?sj0102iu=1 でだけ入る（中央は +1%・三角は少ない。測り直して通れば既定へ戻す）
const SJ0102IU = /[?&]sj0102iu=1(&|$)/.test(globalThis.location?.search || '');
const FOOT_HOMES = [[-31, 15, 0.12, 6, 4], SJ0102IU ? [39, 18.5, -0.15, 5.5, 4] : [33, 14, -0.15, 5.5, 4], [-47, 21, 0.35, 5, 3.6]];
function peopleClearing(x, z) {
  if (igaFieldClearing(x, z)) return true;
  for (const [hx, hz] of FOOT_HOMES) if (Math.abs(x - hx) < 6 && Math.abs(z - hz) < 6) return true;
  for (const [hx, hz] of PEOPLE_HOMES) if (Math.abs(x - hx) < 10 && Math.abs(z - hz) < 10) return true;
  for (const path of PEOPLE_PATHS) if (distToPolyline(x, z, path) < 4) return true;
  return false;
}
// 村道の西に小さな刈田を二枚。避難する道と山城の曲輪には掛けない。
const IGA_FIELDS = [[78, 120], [98, 146]];
const igaFieldClearing = (x, z) => IGA_FIELDS.some(([cx, cz]) => Math.abs(x - cx) < 9 && Math.abs(z - cz) < 7);

// 写真の井楼の丸太・貫・縄掛けを、包囲陣の小道具へ使う。
// 攻城櫓や石垣を足す復元ではない。中央の迎撃場と四方の寄せ口は従来のまま。
function igaCampDetails(rt) {
  const W = rt.world;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const pole = new THREE.CylinderGeometry(1, 1, 1, 6);
  const hoop = new THREE.TorusGeometry(1, 0.055, 3, 10);
  const pot = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI * 0.27, Math.PI * 0.73);
  const matrix = new THREE.Matrix4(), pos = new THREE.Vector3(), scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion(), euler = new THREE.Euler();
  const color = new THREE.Color();
  const wood = 0x65503a, bamboo = 0x777047, rope = 0x8c7955, iron = 0x302c28;
  // 一か所を一束へ焼き込み、遠くでは細い節・縄・刈株を省く。毎コマの処理は増やさない。
  function site(cx, cz, build) {
    const near = [], far = [], y = W.heightAt(cx, cz);
    function part(base, x, h, z, sx, sy, sz, tint, rx = 0, ry = 0, rz = 0, fine = false) {
      const g = base.clone();
      pos.set(x, h, z); scale.set(sx, sy, sz); euler.set(rx, ry, rz); rotation.setFromEuler(euler);
      matrix.compose(pos, rotation, scale); g.applyMatrix4(matrix);
      color.setHex(tint);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) { colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b; }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      near.push(g); if (!fine) far.push(g);
    }
    const ground = (x, z) => W.heightAt(cx + x, cz + z) - y;
    build(part, ground);
    const lod = new THREE.LOD(); lod.position.set(cx, y, cz);
    for (const [pieces, distance] of [[near, 0], [far, 55]]) {
      if (!pieces.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(pieces), mat);
      mesh.receiveShadow = true; mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
      lod.addLevel(mesh, distance);
    }
    lod.addLevel(new THREE.Group(), 145);
    for (const g of near) g.dispose();
    rt.scene.add(lod);
  }
  // 小屋の外壁側の備え。竹の切り口・節・二か所の縄を近くで見せる。
  for (const [cx, cz] of [[-28, 30], [32, 60]]) site(cx, cz, (part, ground) => {
    for (let bundle = 0; bundle < 3; bundle++) {
      const x = (bundle - 1) * 0.85, z = bundle % 2 * 0.2, h = ground(x, z);
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4, dx = x + Math.cos(a) * 0.22, dz = z + Math.sin(a) * 0.22;
        const height = 1.9 + (j % 3) * 0.13;
        part(pole, dx, h + height / 2, dz, 0.085, height, 0.085, j % 2 ? bamboo : 0x8c8055);
        for (const level of [0.3, 1, 1.65]) part(pole, dx, h + level, dz, 0.095, 0.045, 0.095, 0x9b9063, 0, 0, 0, true);
      }
      for (const level of [0.55, 1.45]) part(hoop, x, h + level, z, 0.34, 0.34, 0.34, rope, Math.PI / 2, 0, 0, true);
    }
    // 薪棚は丸太二本と横木。細い割薪を地面へ散らさず積む。
    for (const x of [-1.25, 1.25]) part(pole, x, ground(x, 1.8) + 0.7, 1.8, 0.09, 1.4, 0.09, wood);
    part(pole, 0, ground(0, 1.8) + 1.25, 1.8, 0.075, 2.8, 0.075, wood, 0, 0, Math.PI / 2);
    for (let j = 0; j < 14; j++) {
      const x = (j % 7 - 3) * 0.3, h = ground(x, 2.1) + 0.18 + Math.floor(j / 7) * 0.2;
      part(pole, x, h, 2.1, 0.11, 1.1, 0.1, j % 2 ? wood : 0x847052, Math.PI / 2, j * 0.025);
    }
  });
  // 既存の焚き火を炊事場にする。火・光・煙の発生数は増やさない。
  for (const [cx, cz] of [[-4, 44], [14, 40]]) site(cx, cz, (part, ground) => {
    for (const side of [-1, 1]) {
      part(pole, side * 0.72, 0.83, 0, 0.055, 1.75, 0.055, wood, 0, 0, side * 0.12);
    }
    part(pole, 0, 1.6, 0, 0.05, 1.8, 0.05, wood, 0, 0, Math.PI / 2);
    part(pot, 0, 0.76, 0, 0.43, 0.42, 0.43, iron);
    part(hoop, 0, 1.1, 0, 0.27, 0.35, 0.27, iron, 0, 0, 0, true);
    part(pole, 0, 1.44, 0, 0.018, 0.32, 0.018, iron, 0, 0, 0, true);
    // 水桶の板と二段の箍。火の周囲の通り道へ張り出さない。
    const h = ground(0.95, 0.7);
    part(pole, 0.95, h + 0.25, 0.7, 0.27, 0.5, 0.27, wood);
    for (const level of [0.1, 0.4]) part(hoop, 0.95, h + level, 0.7, 0.28, 0.28, 0.28, rope, Math.PI / 2, 0, 0, true);
  });
  for (const [cx, cz] of IGA_FIELDS) site(cx, cz, (part, ground) => {
    // 一枚の平板を斜面へ浮かせず、小区画の四隅を地表へ沿わせる。
    for (let row = 0; row < 7; row++) for (let col = 0; col < 10; col++) {
      const x = (col - 4.5) * 1.5, z = (row - 3) * 1.5;
      const g = new THREE.PlaneGeometry(1.48, 1.42); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, ground(x + p.getX(i), z + p.getZ(i)) + 0.025);
      g.computeVertexNormals();
      part(g, x, 0, z, 1, 1, 1, (row + col) % 3 ? 0x66543c : 0x746044); g.dispose();
      for (let stalk = 0; stalk < 3; stalk++) {
        const dx = x + (stalk - 1) * 0.35, dz = z + Math.sin(col * 3 + row + stalk) * 0.3;
        part(pole, dx, ground(dx, dz) + 0.12, dz, 0.035, 0.24, 0.035, 0x998251, 0, 0, 0.12, true);
      }
    }
  });
  pole.dispose(); hoop.dispose(); pot.dispose();
}
function igaVillage(rt) {
  const W = rt.world;
  // 二軒で屋根の形と板壁の材質を共用。民は共通の見物・避難の仕組みだけで描き、兵の名簿へ入れない。
  let house = null;
  for (const [x, z] of PEOPLE_HOMES) {
    const next = igaHut(W, x, z, 6, 4, 0, { wall: 0x86705a,
      interior: { name: '麓の民家', kind: 'minka', profile: 'iga' } });
    // 室内と斜面の床高は一軒ずつ登録する。
    if (house) {
      // 壁の束には、その家の地面まで伸ばした床下柱と礎石も入っている。
      // ここまで一軒目の形に替えると、二軒目の柱が浮いたり地面へ埋まったりする。
      // 板壁の材質は igaHut で共有済み。地面によらない屋根の形だけ使い回す。
      // 高画質の茅屋根は近景・遠景を束ねている。束そのものに形はないので、
      // 中の描く形どうしを対応させ、細かな茅も遠景の屋根も共有する。
      const meshes = [];
      house.children[1].traverse(o => { if (o.isMesh) meshes.push(o); });
      let i = 0;
      next.children[1].traverse(o => {
        if (!o.isMesh) return;
        const source = meshes[i++];
        if (o.geometry !== source.geometry) o.geometry.dispose();
        o.geometry = source.geometry;
        o.material = source.material;
      });
    }
    else house = next;
    rt.scene.add(next);
  }
}
// 山すその小屋（村の者の家）。
function igaFootDress(rt) {
  const W = rt.world;
  for (const [x, z, rot, w, d] of FOOT_HOMES) {
    // 外観だけの箱で入口を塞がず、既存の民家の梁・板間・土間と開閉する板戸を使う。
    // 室内は近づいた時に作る共通の仕組みに任せ、毎コマの処理は足さない。
    const h = igaHut(W, x, z, w, d, rot, { wall: 0x7b6a55,
      interior: { name: '山すその民家', kind: 'minka', profile: 'iga' } });
    rt.scene.add(h);
  }
  // 11/6 fix61（八1）：麓の杉を緑の円錐の重ねで描いていた（一目で作り物）。林は共通の枝葉の木（world.trees）に任せる。
}
// 陣の大手の木戸（板と乳金物の扉を半ば開く）。
function igaSandoDress(rt) {
  const W = rt.world;
  // 屋根の無い黒い柱と冠木だけで箱の枠に見えた（10/31 採点 近道1）。切妻の屋根と控柱を持つ薬医門の形にする（城の薬医門と同じ部品）。
  rt.scene.add(kabukimon(W, 0, 12.5, 4.6, 0, { doors: false, yakui: true, roof: true }));
  const leaves = tobira(W, 0, 12.5, 4.4, 0, { h: 2.9 });
  leaves.userData.open();
  leaves.userData.leaves.forEach((pv, i) => { pv.rotation.y = (i ? -1 : 1) * 0.55; });
  // 門の両脇の松明が扉の板と乳金物を照らす。
  for (const sx of [-1, 1]) W.addFire(sx * 3.3, 13.8, { torch: true, h: 1.7, lightRadius: 9, lightColor: 0xffb070 });
  rt.scene.add(leaves);
  // 11/6 fix61（八1）：坂道の「自然石の段」は平たい十二面体を並べた灰色の六角の板に見えた。土の山城の大手道は踏み固めた土の道にする（土と踏み跡は共通の地面）。
}
// 伊賀の土だけ、端をまたぐ粒を描いてつなぐ。鏡写しにせず、小石の大きさもそろえる。
function igaGroundDetail(rt) {
  const W = rt.world, mat = W.terrain.material;
  // 坂の足場まで網目で抜くと、土の下の空が見える。視点は坂の外へ寄せる。
  mat.userData.camNearSolid = true;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  let seed = 15819;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  g.fillStyle = '#79634c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = i < 80 ? 12 + rnd() * 12 : 0.7 + rnd() * 0.6;
    const a = rnd() * Math.PI, ry = r * (0.45 + rnd() * 0.55);
    const shade = i % 2 ? '36,29,22' : '184,160,119';
    const blur = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    blur.addColorStop(0, `rgba(${shade},0.12)`); blur.addColorStop(1, `rgba(${shade},0)`);
    for (let ox = -256; ox <= 256; ox += 256) for (let oy = -256; oy <= 256; oy += 256) {
      if (x + ox + r < 0 || x + ox - r > 256 || y + oy + r < 0 || y + oy - r > 256) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(r, ry);
      g.fillStyle = blur; g.fillRect(-1, -1, 2, 2); g.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  W.groundU.tDirt.value = tex;
  if (K1223IGABANK_OFF) W.groundU.tBank.value = tex;
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + '|iga-soil';
  mat.onBeforeCompile = (sh) => {
    compile.call(mat, sh);
    // 野を横切る踏み跡（共通の重ね塗りが最後に足す）が、縁のくっきりした明るい帯に見えた（10/30 採点）。
    // 重ね塗りは後から文を差し替えるので、受け取る時に伊賀だけ縁をにじませ、土を暗く薄くする。
    let overlaid = sh.fragmentShader;
    Object.defineProperty(sh, 'fragmentShader', { configurable: true, enumerable: true, get: () => overlaid,
      set: (text) => { overlaid = text
        .replace('lsFoot = max(lsFoot, (1.0 - smoothstep(lsPw * 0.5, lsPw, pd)) * pon * (1.0 - cart));',
          'lsFoot = max(lsFoot, (1.0 - smoothstep(lsPw * 0.15, lsPw * 1.7, pd + (texture2D(tLsMacro, lsP.xz * 0.83 + 0.4).r - 0.5) * 2.2)) * pon * (1.0 - cart));')
        .replace('lsC = mix(lsC, lsSoil, lsFoot * 0.85);',
          'lsC = mix(lsC, lsSoil * vec3(0.6, 0.58, 0.55), lsFoot * smoothstep(0.2, 0.75, texture2D(tLsMacro, lsP.xz * 0.37 + 0.1).r + lsM1 * 0.3) * 0.7);'); } });
    // 三方向とも同じ縮尺で回して貼る。急な坂でも黒い粒を縦に引き伸ばさない。
    sh.fragmentShader = `vec3 igaSoil(sampler2D tex, vec3 p, vec3 n, float scale) {
      vec3 w = pow(abs(n), vec3(8.0)); w /= max(0.001, w.x + w.y + w.z);
      mat2 turn = mat2(0.8, -0.6, 0.6, 0.8);
      return texture2D(tex, turn * p.zy * scale + 0.17).rgb * w.x
        + texture2D(tex, turn * p.xy * scale + 0.53).rgb * w.z
        + texture2D(tex, turn * p.xz * scale).rgb * w.y;
    }\n` + sh.fragmentShader;
    // K1756-73 12/30 クラウド aimi（文句「368秒から先は地面が一面のこげ茶。山城の形が分からない」）：曲輪の土が共通の土の肌で赤茶の一色になる。その後ろで、赤茶の所だけを乾いた土と苔の斑へ寄せる（絵の読み出し一回）。?k1756ig=0 で前
    if (K1756IG) sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', (m) => `{
      vec3 igC = diffuseColor.rgb; float igL = dot(igC, vec3(0.3, 0.59, 0.11));
      float igR = smoothstep(1.1, 1.45, igC.r / max(igC.g, 0.001)), igM = smoothstep(0.42, 0.6, texture2D(tMacro, vWP.xz * 0.11 + 0.2).r);
      diffuseColor.rgb = mix(igC, mix(vec3(1.12, 1.02, 0.72), vec3(0.86, 1.08, 0.5), igM) * igL * 1.5, igR * 0.85);
    }
    ` + m);
    sh.fragmentShader = sh.fragmentShader
      .replace(/vec3 dirt = mix\(texture2D\(tDirt, wuv \* (?:0\.23|0\.46)\)\.rgb, texture2D\(tDirt, ruv \* (?:0\.11|0\.22) \+ 0\.57\)\.rgb, mixK \* 0\.6\) \* mix\(0\.85, 1\.12, macro2\);/,
        'vec3 dirt = igaSoil(tDirt, vWP, gN, 0.23) * mix(0.85, 1.12, macro2);')
      .replace('float df = dot(texture2D(tDirt, ruv * 0.85).rgb, vec3(1.0)) / max(dot(texture2D(tDirt, ruv * 0.85, 9.0).rgb, vec3(1.0)), 1e-3);', 'float df = 1.0;')
      .replace(/vec3 dS = .*;\n/, '')
      .replace('dirt = mix(dirt, dS + dirt * tw.y, slopeK);', '')
      .replace('vec3 mud = texture2D(tMud, wuv * 0.26).rgb;', 'vec3 mud = igaSoil(tMud, vWP, gN, 0.26);')
      // 等間隔の丸を土へ並べると、山道まで滑り止めの板に見える。
      // 土の細かな斑は上の絵で残し、切岸の地層・雨筋・苔は共通の描き方を保つ。
      .replace('pebble * (w.y + bareSoil) * (1.0 - slopeK) * 0.65', '0.0')
      // 色だけ消しても高画質の凹凸に丸い縁が残る。陰も同じ粒から外す。
      .replace('+ crustHeight + pebble * mix(0.018, 0.045, clodSeed) * crustK', '+ crustHeight')
      .replace('grass = mix(grass, gS + grass * tw.y, slopeK);', 'grass = mix(grass, igaSoil(tGrass, vWP, gN, 0.21), slopeK);')
      .replace('vec2 uX = vWP.zy, uZ = vWP.xy;', 'vec2 uX = mat2(0.8, -0.6, 0.6, 0.8) * vWP.zy, uZ = mat2(0.6, 0.8, -0.8, 0.6) * vWP.xy;')
      // 道の土が縁のくっきりした明るい帯に見えた（10/30 採点）。縁へ草を食い込ませ、草地へ踏み跡の土をにじませる。
      .replace('vec3 w = vSplat;', `vec3 w = vSplat;
          float igaFray = texture2D(tMacro, vWP.xz * 0.21 + 0.31).r * 0.55 + texture2D(tMacro, vWP.xz * 0.93 + 0.11).r * 0.45;
          // 縁の位置を斑で前後させ、道の中にも草の島を残す。
          float igaT = mix(0.32, 0.75, igaFray);
          float igaY = smoothstep(igaT - 0.3, igaT + 0.3, w.y) * (1.0 - smoothstep(0.6, 0.78, texture2D(tMacro, vWP.xz * 0.55 + 0.4).r) * 0.6);
          float igaDY = clamp(igaY - w.y, -w.y, w.x);
          w.y += igaDY; w.x -= igaDY;`)
      // 陣の野が刈った芝の一枚に見えた。草地へ落ち葉・枯れ草・羊歯の斑と株間の陰、道の土は暗く湿らせる。
      .replace('vec3 col = grass * w.x + dirt * w.y + mud * w.z;', `vec3 col = grass * w.x + dirt * w.y + mud * w.z;
          float igaL1 = texture2D(tMacro, vWP.xz * 0.072 + 0.13).r, igaL2 = texture2D(tMacro, vWP.xz * 0.41 + 0.77).r, igaL3 = texture2D(tMacro, vWP.xz * 2.3 + 0.5).r;
          float igaLeafK = smoothstep(0.5, 0.68, igaL1 * 0.6 + igaL2 * 0.4) * w.x;
          float igaFernK = smoothstep(0.56, 0.72, (1.0 - igaL1) * 0.5 + igaL2 * 0.5) * w.x * (1.0 - igaLeafK);
          col = mix(col, mix(vec3(0.085, 0.045, 0.018), vec3(0.2, 0.1, 0.035), igaL3) * (0.75 + igaL2 * 0.5), igaLeafK * 0.7);
          col = mix(col, mix(vec3(0.025, 0.04, 0.012), vec3(0.075, 0.085, 0.028), igaL3), igaFernK * 0.65);
          col *= mix(1.0, 0.66 + igaL3 * 0.42, w.x * 0.65);
          col = mix(col, col * vec3(0.6, 0.58, 0.55), w.y * (0.55 + 0.45 * smoothstep(0.3, 0.7, igaFray)));`)
      // 陣の道の明るい帯は城の地面の絵（縄張りの道）だった。縁を斑で前後させて草を食い込ませ、土を湿った暗い色に沈める。
      .replace('col = mix(col, grav * castleUntint, floorK);', `float igaRim = texture2D(tMacro, vWP.xz * 0.19 + 0.63).r * 0.6 + texture2D(tMacro, vWP.xz * 0.87 + 0.29).r * 0.4;
              float igaFloorK = floorK * smoothstep(mix(0.25, 0.8, igaRim) - 0.2, mix(0.25, 0.8, igaRim) + 0.2, cm.r)
                * (1.0 - smoothstep(0.6, 0.78, texture2D(tMacro, vWP.xz * 0.55 + 0.4).r) * 0.55);
              col = mix(col, grav * castleUntint * vec3(0.62, 0.6, 0.57) * mix(0.8, 1.1, igaRim), igaFloorK);`);
  };
  mat.needsUpdate = true;
  const dispose = rt.dispose;
  rt.dispose = function () { const result = dispose.call(this); tex.dispose(); return result; };
}

// 陣の野の下草（10/30 採点：刈った芝のように平ら）。秋の蕨（赤茶に枯れかけ）の株を、葉を一枚ずつの反った帯で作る。
// 葉の縁は小葉の刻みで波打たせる。InstancedMesh で一回の描画。設営時だけ置き、毎コマの処理は無い。
function igaUnderbrush(W) {
  let seed = 15832;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tuft = (blades, fern, segs = 0) => {
    const parts = [];
    for (let i = 0; i < blades; i++) {
      const L = (fern ? .6 : .4) + rnd() * .35, w = fern ? .13 + rnd() * .05 : .035 + rnd() * .02, tilt = fern ? .95 + rnd() * .4 : .5 + rnd() * .6;
      const p = new THREE.PlaneGeometry(1, 1, 1, segs || (fern ? 10 : 4)), pos = p.attributes.position, col = [];
      const dry = fern ? .35 + rnd() * .65 : rnd() * .35, tone = .75 + rnd() * .5;
      for (let v = 0; v < pos.count; v++) {
        const t = pos.getY(v) + .5, side = pos.getX(v);
        const lobe = fern ? .45 + .55 * Math.abs(Math.sin(t * Math.PI * 7)) : 1;
        const width = w * Math.sin(Math.PI * Math.min(1, .12 + t * .92)) * (1 - t * .3) * lobe;
        const out = Math.sin(tilt) * L * t, up = Math.cos(tilt) * L * t - (fern ? .12 : .3 + tilt * .35) * L * t * t;
        pos.setXYZ(v, side * width * 2, up + Math.abs(side) * width * .5, out);
        // 11/18 K358（写真 874×402）：夜の陣の野に黒い星形の塊が散って見えた。根元を地面の色より暗く沈めない
        const base = .68 + .32 * t, d = Math.min(1, dry * (.4 + t));
        // 緑（夏の名残）から赤茶の枯れ色へ。根元は暗い。
        col.push((.22 + .2 * d) * base * tone, (.3 - .06 * d) * base * tone, (.1 + .01 * d) * base * tone);
      }
      p.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      // 等間隔の星形にせず、片寄って広がる株にする。
      p.rotateY(rnd() * Math.PI * 2);
      parts.push(p);
    }
    // 葉の裏から照らされて黒い棘に見えた。法線は上へそろえ、地面と同じ明るさで受ける。
    const geo = mergeGeometries(parts), nrm = geo.attributes.normal;
    for (let k = 0; k < nrm.count; k++) nrm.setXYZ(k, 0, 1, 0);
    for (const p of parts) p.dispose();
    return geo;
  };
  // 12/05 クラウド伊賀（写真 874×402・段3 の陣の野）：今の夜の明かりでは株が地面より暗く沈み、黒い星形の切り紙に見えた
  // （株を消すと無くなる・影を切っても残る）。材質の色を 2.2 倍にして、地面と同じ明るさの赤茶の枯れ蕨に戻す。
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(2.2, 2.2, 2.2) });
  const pose = new THREE.Object3D(), color = new THREE.Color();
  const solid = (x, z) => SOLIDS.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1);
  // 立った笹は夜に黒い棘に見えた。地を這う蕨だけにする。
  // 11/19 K374 クラウド12（三角の数・伊賀 2200株×180三角）：十八 m より遠い株は、同じ葉の並び（同じ乱数）で葉の刻みを四段にした形（72三角）
  const s0 = seed, hiGeo = tuft(9, true), s1 = seed; seed = s0; const farGeo = tuft(9, true, 4); seed = s1;
  for (const [geo, cap, scale] of [[hiGeo, 2200, 1]]) {
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    let n = 0;
    for (let i = 0; i < cap * 20 && n < cap; i++) {
      // 群れて生える：半分は前に置いた株の近くへ。
      let x, z;
      if (n && rnd() < .55) { const m = new THREE.Matrix4(); mesh.getMatrixAt(Math.floor(rnd() * n), m); x = m.elements[12] + (rnd() - .5) * 3; z = m.elements[14] + (rnd() - .5) * 3; }
      else { x = -62 + rnd() * 124; z = -12 + rnd() * 96; }
      if ([[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [0, 0]].some(([a, b]) => W.onRoad(x + a, z + b))) continue;
      if (solid(x, z) || Math.hypot(x - 4, z - 47) < 4) continue;
      const s = scale * (.36 + rnd() * .34);
      pose.position.set(x, drawGroundAt(W, x, z) - .03, z); pose.rotation.set((rnd() - .5) * .25, rnd() * Math.PI * 2, (rnd() - .5) * .25);
      pose.scale.set(s * (1 + rnd() * .4), s * (.75 + rnd() * .4), s * (1 + rnd() * .4)); pose.updateMatrix();
      mesh.setMatrixAt(n, pose.matrix);
      // 篝火に照らされて橙の星形に浮かないよう、株ごとに沈める。
      const v = .82 + rnd() * .22; mesh.setColorAt(n++, color.setRGB(v * .9, v * (.95 + rnd() * .1), v * .85));
    }
    mesh.count = n; mesh.receiveShadow = true; mesh.computeBoundingSphere();
    W.scene.add(mesh);
    instLod(W.scene, mesh, farGeo);
  }
}

// 背の山と空が暗い一枚に見えた（10/30 採点）。視点の遠さ（150m）の手前に、視点と一緒に動く尾根の重なりを三枚と、
// 月明かりの地平の薄明かりを置く。色は霧の色から作り、夜明けの霧の色にも付いて行く。字も絵も読まず、毎コマ new しない。
function igaFarRidges(W) {
  const fog = W.scene.fog; if (!fog) return;
  let seed = 15833;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const deg = Math.PI / 180, N = 1440;
  const pos = [], tone = [], gain = [], idx = [];
  const band = (R, k, top, bottom) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R;
      pos.push(x, Math.tan(top(a, i)) * R, z, x, Math.tan(bottom) * R, z);
      tone.push(1, 0); gain.push(k, k);
      if (i < N) { const j = base + i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    }
  };
  // 尾根の線：大きな山の起伏に小さな肩を重ねる。手前の一枚は杉と松の梢をぎざぎざに立てる。
  const ridge = (a, p, lo, amp) => lo + amp * (.5 + .3 * Math.sin(a * 3 + p) + .2 * Math.sin(a * 7.3 + p * 2.1) + .12 * Math.sin(a * 17 + p * 3.7));
  const crowns = new Float32Array(N + 1);
  for (let i = 0; i <= N;) { const w = 3 + Math.floor(rnd() * 6), h = (.5 + rnd() * .9) * deg, pine = rnd() < .3;
    for (let k = 0; k < w && i + k <= N; k++) { const t = Math.abs(k / (w - 1 || 1) * 2 - 1); crowns[i + k] = h * (pine ? 1 - t * t * t : 1 - t); }
    i += w; }
  // 地平の薄明かり（霧より明るい帯）。上は空へ溶かす。
  band(146, 1.55, () => 16 * deg, 0);
  band(144, 1.22, (a) => ridge(a, 1.3, 4 * deg, 9 * deg), -12 * deg);
  band(141, .9, (a) => ridge(a, 4.1, 2 * deg, 6 * deg), -12 * deg);
  band(138, .58, (a, i) => ridge(a, 2.2, 1 * deg, 3.5 * deg) + crowns[i], -14 * deg);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));
  geo.setAttribute('gain', new THREE.Float32BufferAttribute(gain, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFog: { value: fog.color } }, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute float tone, gain; varying float vTone, vGain; varying vec3 vP;
      void main() { vTone = tone; vGain = gain; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uFog; varying float vTone, vGain; varying vec3 vP;
      void main() {
        // 薄明かりの帯だけは上へ空の色へ溶かし、山は麓ほど霧へ沈める。
        float k = vGain > 1.4 ? mix(1.0, vGain, pow(1.0 - vTone, 2.2)) : mix(1.0, vGain, smoothstep(0.0, 0.85, vTone));
        float grain = fract(sin(dot(floor(vP.xz * 0.7) + floor(vP.y * 1.3), vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(uFog * k * (0.97 + 0.06 * grain), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // 薄明かりの帯は山の後ろ、山は手前ほど後に描く（同じ深さの重なりで食い合わない）。
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  mesh.onBeforeRender = (_r, _s, cam) => { mesh.position.copy(cam.position); mesh.updateMatrixWorld(); };
  W.scene.add(mesh);
}

// 全域の格子は増やさず、大手坂と最後に渡る北の土橋だけ細かくする。
// 元の三角形を抜いて同じ材質で埋め、境の一升だけ元の地面へつなぐ。
function igaRoadGround(W) {
  // 折り返しは左右二十四メートル、法面はさらに約二十一メートル続く。
  // 道端で粗い格子へ戻さず、法面の外で元の地面へつなぐ。
  igaRoadGroundPatch(W, -48, 48, -80, 20, 8);
  igaRoadGroundPatch(W, -18, 18, KITA.z - 24, SHU_NORTH[1] + 12, 4);
}
function igaRoadGroundPatch(W, left, right, north, south, divisions) {
  const source = W.terrain.geometry, step = W.step;
  const cols = Math.round(W.half * 2 / step), stride = cols + 1;
  const i0 = Math.floor((W.half + left) / step), i1 = Math.ceil((W.half + right) / step);
  const j0 = Math.floor((W.half + north) / step), j1 = Math.ceil((W.half + south) / step);
  const x0 = -W.half + i0 * step, z0 = -W.half + j0 * step;
  const nx = (i1 - i0) * divisions, nz = (j1 - j0) * divisions, cell = step / divisions;
  const width = nx * cell, depth = nz * cell, coarseHeight = W.heightAt.bind(W);
  const geo = new THREE.PlaneGeometry(width, depth, nx, nz);
  geo.rotateX(-Math.PI / 2); geo.translate(x0 + width / 2, 0, z0 + depth / 2);
  const pos = geo.attributes.position, heights = new Float32Array(pos.count);
  const attrs = Object.entries(source.attributes).filter(([name]) => name !== 'position' && name !== 'normal');
  for (const [name, attr] of attrs) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(pos.count * attr.itemSize), attr.itemSize));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = x0 + i * cell, z = z0 + j * cell;
    const rim = Math.max(0, Math.min(1, i / divisions, (nx - i) / divisions, j / divisions, (nz - j) / divisions));
    const base = coarseHeight(x, z), y = base + (height(x, z) - base) * rim * rim * (3 - 2 * rim);
    heights[k] = y; pos.setXYZ(k, x, y, z);
    const ci = Math.min(cols - 1, i0 + Math.floor(i / divisions)), cj = Math.min(cols - 1, j0 + Math.floor(j / divisions));
    const tx = i0 + i / divisions - ci, tz = j0 + j / divisions - cj, a = cj * stride + ci;
    for (const [name, attr] of attrs) {
      const target = geo.attributes[name].array, n = attr.itemSize, values = attr.array;
      for (let c = 0; c < n; c++) {
        const A = values[a * n + c], B = values[(a + 1) * n + c], C = values[(a + stride) * n + c], D = values[(a + stride + 1) * n + c];
        target[k * n + c] = tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
      }
    }
  }
  const indices = [], old = source.index.array, original = source.attributes.position;
  for (let k = 0; k < old.length; k += 3) {
    const a = old[k], b = old[k + 1], c = old[k + 2];
    // 二枚目では、一枚目の細かい面も含む。頂点番号を元の格子と取り違えない。
    const x = (original.getX(a) + original.getX(b) + original.getX(c)) / 3;
    const z = (original.getZ(a) + original.getZ(b) + original.getZ(c)) / 3;
    if (x <= x0 || x >= x0 + width || z <= z0 || z >= z0 + depth) indices.push(a, b, c);
  }
  source.setIndex(indices);
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  // 細かい坂も本体の地面へつなぐ。別の面のままだと、描く直前の足場検査に
  // 坂だけが載らず、視点が切岸へ入る。地面を一つにまとめ、描く回数は一回に保つ。
  W.terrain.geometry = mergeGeometries([source, geo]);
  W.terrain.geometry.computeBoundingSphere();
  source.dispose(); geo.dispose();
  W.heightAt = function (x, z) {
    if (x <= x0 || x >= x0 + width || z <= z0 || z >= z0 + depth) return coarseHeight(x, z);
    const fx = (x - x0) / cell, fz = (z - z0) / cell, i = Math.min(nx - 1, Math.floor(fx)), j = Math.min(nz - 1, Math.floor(fz));
    const tx = fx - i, tz = fz - j, a = j * (nx + 1) + i;
    const A = heights[a], B = heights[a + 1], C = heights[a + nx + 1], D = heights[a + nx + 2];
    return tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
  };
}

// 陣の小屋を横切る視点は、本人側の壁の手前へ戻す。回転と軒の厚みも含める。
function igaHutCameraFraction(from, to, h) {
  const ax = from.x - h.x, az = from.z - h.z, bx = to.x - h.x, bz = to.z - h.z;
  const x = ax * h.cos - az * h.sin, z = ax * h.sin + az * h.cos;
  const dx = bx * h.cos - bz * h.sin - x, dz = bx * h.sin + bz * h.cos - z;
  const y = from.y - h.m.position.y, dy = to.y - from.y;
  // 壁と茅の軒を別に調べる。壁幅だけでは張り出した屋根へ視点が入り、
  // 軒全体を地面まで塞ぐと、軒下の肩を始点にしただけで視点が潰れる。
  let fraction = 1;
  for (let volume = 0; volume < 2; volume++) {
    let enter = 0, leave = 1;
    for (let axis = 0; axis < 3; axis++) {
      const p = axis === 0 ? x : axis === 1 ? z : y;
      const d = axis === 0 ? dx : axis === 1 ? dz : dy;
      const extent = axis === 0 ? (volume ? 4.75 : 3.7) : (volume ? 3.75 : 2.7);
      const lo = axis === 2 ? (volume ? 2.2 : 0) : -extent;
      const hi = axis === 2 ? (volume ? 7.4 : 2.8) : extent;
      if (Math.abs(d) < 1e-8) { if (p < lo || p > hi) { leave = -1; break; } }
      else {
        const a = (lo - p) / d, b = (hi - p) / d;
        enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
        if (enter > leave) break;
      }
    }
    if (enter <= leave) fraction = Math.min(fraction, enter);
  }
  const length = Math.hypot(to.x - from.x, dy, to.z - from.z);
  return fraction < 1 ? Math.max(0, fraction - 0.25 / Math.max(0.25, length)) : 1;
}

// 柵の隙間を一本の光線が通っても、横長の画面は杭と横木で埋まる。
// 伊賀の柵だけ細い体積で視点を止める。坂に沿って一メートルずつ準備し、毎コマ形を作らない。
// 11/28 クラウド 伊賀の一時間の持ち主（K564：frame_prof 携帯の見なし 200秒から40コマで igaFenceCameraFraction が一コマ1.4ms＝
//   一mごとの柵の箱を視点の光線ごとに全部なめていた）：八m の格子に箱を分け、光線の通る升だけを調べる。当たりの形は同じ。
const FENCE_CELL = 8;
function igaFenceCells(fences) {
  if (fences._n === fences.length) return fences._grid;
  const grid = new Map();
  for (const f of fences) {
    for (let ix = Math.floor(f.x0 / FENCE_CELL); ix <= Math.floor(f.x1 / FENCE_CELL); ix++)
      for (let iz = Math.floor(f.z0 / FENCE_CELL); iz <= Math.floor(f.z1 / FENCE_CELL); iz++) {
        const k = ix * 4096 + iz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(f);
      }
  }
  fences._grid = grid; fences._n = fences.length;
  return grid;
}
function igaFenceCameraFraction(from, to, fences) {
  const grid = igaFenceCells(fences);
  let nearest = null;
  const cx0 = Math.floor(Math.min(from.x, to.x) / FENCE_CELL), cx1 = Math.floor(Math.max(from.x, to.x) / FENCE_CELL);
  const cz0 = Math.floor(Math.min(from.z, to.z) / FENCE_CELL), cz1 = Math.floor(Math.max(from.z, to.z) / FENCE_CELL);
  if ((cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 64) return igaFenceScan(from, to, fences, nearest);
  for (let ix = cx0; ix <= cx1; ix++) for (let iz = cz0; iz <= cz1; iz++) {
    const cell = grid.get(ix * 4096 + iz);
    if (cell) nearest = igaFenceScan(from, to, cell, nearest);
  }
  return nearest;
}
function igaFenceScan(from, to, fences, nearest) {
  for (const f of fences) {
    if (Math.max(from.x, to.x) < f.x0 || Math.min(from.x, to.x) > f.x1 ||
        Math.max(from.z, to.z) < f.z0 || Math.min(from.z, to.z) > f.z1 ||
        Math.max(from.y, to.y) < f.y0 || Math.min(from.y, to.y) > f.y1) continue;
    const ax = from.x - f.x, az = from.z - f.z, dx = to.x - from.x, dz = to.z - from.z;
    let enter = 0, leave = 1;
    for (let axis = 0; axis < 3; axis++) {
      const p = axis === 0 ? ax * f.c + az * f.s : axis === 1 ? -ax * f.s + az * f.c : from.y;
      const d = axis === 0 ? dx * f.c + dz * f.s : axis === 1 ? -dx * f.s + dz * f.c : to.y - from.y;
      const lo = axis === 0 ? -f.hw : axis === 1 ? -0.28 : f.y0;
      const hi = axis === 0 ? f.hw : axis === 1 ? 0.28 : f.y1;
      if (Math.abs(d) < 1e-8) { if (p < lo || p > hi) { leave = -1; break; } }
      else {
        const a = (lo - p) / d, b = (hi - p) / d;
        enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
        if (enter > leave) break;
      }
    }
    if (enter <= leave && (nearest === null || enter < nearest)) nearest = enter;
  }
  return nearest;
}
function igaCameraFence(W) {
  const fences = [], previous = W.cameraBlockFraction;
  W.cameraBlockFraction = (from, to) => {
    const old = previous?.call(W, from, to) ?? null, hit = igaFenceCameraFraction(from, to, fences);
    return old === null ? hit : hit === null ? old : Math.min(old, hit);
  };
  return (world, seg, opt = {}) => {
    const [ax, az, bx, bz] = seg, dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    const n = Math.ceil(length), c = dx / length, s = dz / length;
    for (let i = 0; i < n; i++) {
      const x0 = ax + dx * i / n, z0 = az + dz * i / n;
      const x1 = ax + dx * (i + 1) / n, z1 = az + dz * (i + 1) / n;
      const a = world.heightAt(x0, z0), b = world.heightAt(x1, z1);
      fences.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, c, s, hw: length / n / 2 + 0.08,
        x0: Math.min(x0, x1) - 0.36, x1: Math.max(x0, x1) + 0.36,
        z0: Math.min(z0, z1) - 0.36, z1: Math.max(z0, z1) + 0.36,
        y0: Math.min(a, b) - 0.35, y1: Math.max(a, b) + (opt.h || 2.1) + 0.35 });
    }
    return palisade(world, seg, opt);
  };
}

// 同じ座標の描く地面を繰り返し読む時だけ再利用する。座標は丸めず、穴もそのまま保つ。
// 固定長の入れ物を戦ごとに一度だけ作り、地面の差し替え・頂点の更新では捨てる。
function igaCameraGround(W) {
  const xs = new Float64Array(2048), zs = new Float64Array(2048), ys = new Float64Array(2048);
  const valid = new Uint8Array(2048);
  let geometry, positionVersion, index, indexVersion, viewIndex;
  return (x, z) => {
    const g = W.terrain?.geometry, p = g?.attributes.position, ix = g?.index;
    const vi = g?.userData.terrainViewIndex;
    if (!p || !(vi || ix) || Math.abs(x) >= W.half || Math.abs(z) >= W.half) return drawGroundAt(W, x, z);
    if (geometry !== g || positionVersion !== p.version || index !== ix || indexVersion !== ix?.version || viewIndex !== vi) {
      valid.fill(0); geometry = g; positionVersion = p.version; index = ix; indexVersion = ix?.version; viewIndex = vi;
    }
    const k = (Math.imul(Math.floor(x * 8192), 73856093) ^ Math.imul(Math.floor(z * 8192), 19349663)) & 2047;
    if (valid[k] && xs[k] === x && zs[k] === z) return ys[k];
    const y = drawGroundAt(W, x, z);
    xs[k] = x; zs[k] = z; ys[k] = y; valid[k] = 1;
    return y;
  };
}

function igaSlopeCamera(rt) {
  const player = rt.player, updateCamera = player.updateCamera;
  const groundAt = igaCameraGround(rt.world);
  const look = new THREE.Vector3(), shoulder = new THREE.Vector3(), view = new THREE.Vector3(), road = { x: 0, z: 0, d: 0 };
  const rear = { x: 0, z: 0 }, ahead = { x: 0, z: 0 };
  // 北の曲輪の手前でも、視点を土橋と同じ高さへ戻す。広い主郭の中は自由に見渡せる。
  const onNarrowRoad = () => road.d < 16 && road.z < 35 && road.z > SHU.z - 18 ||
    rt.flags.step >= 3.5 && road.d < 6 && road.z < SHU_NORTH[1] + 8 && road.z > KITA.z - 18;
  // 壁よけで肩の真上まで縮んだ時も、笠を真下へ見続けない。
  // 道に沿った目線へ切り替え、上下の角度を抑える。入れ物は使い回す。
  const levelLook = (camera, direction) => {
    const P = camera.position;
    // 壁よけや兵よけで位置を動かすたび、本人の肩へ目線を戻す。
    // 折れ目の先だけを見続けると、三人称でも本人が画面の端へ消える。
    look.copy(shoulder);
    let flat = Math.hypot(look.x - P.x, look.z - P.z);
    if (flat < 0.6) {
      // 肩へ縮んだ時に人物の向きへ戻すと、谷や切岸を再び向いてしまう。
      // 接線を三歩延ばすと折り返しの外の土壁を見る。先の道の上へ目線を置く。
      // 肩まで縮んだ時も、上り・下りと同じ高さの道をたどる。
      // 角度を抑えた後の視線も調べる。上りで注視点だけ下げると、
      // 視点が土の上にあっても、その先の切岸で画面が埋まる。
      // 正面は四分の一歩ずつたどり、見通せない時だけ反対側も調べる。
      let clear = false;
      for (let side = 0; side < 2 && !clear; side++) for (let i = 0; i < (side ? 3 : 12); i++) {
        igaRoadSight(road.s, side ? -direction : direction, side ? 3 / (1 << i) : 3 - i * 0.25, ahead, true);
        const eyeY = groundAt(ahead.x, ahead.z) + 1.6;
        look.set(ahead.x, eyeY, ahead.z);
        flat = Math.hypot(look.x - P.x, look.z - P.z);
        look.y = Math.max(P.y - flat * 0.55, Math.min(P.y + flat * 0.45, look.y));
        if (sightClear(P, look) && player.camBlockHit(P, look) === null) { clear = true; break; }
        // 急な上りでは道に沿って見上げる。水平へ戻し続けると土壁を向く。
        look.y = eyeY;
        if (sightClear(P, look) && player.camBlockHit(P, look) === null) { clear = true; break; }
      }
    }
    // 肩を見る時も、角度を抑えた先に土や建物があるなら元の目線を残す。
    const clearY = look.y;
    look.y = Math.max(P.y - flat * 0.55, Math.min(P.y + flat * 0.45, clearY));
    if (!sightClear(P, look) || player.camBlockHit(P, look) !== null) look.y = clearY;
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
  };
  const cameraRoad = { x: 0, z: 0, d: 0 }, cameraProbe = { x: 0, y: 0, z: 0 };
  const lookProbe = { x: 0, y: 0, z: 0 }, lookRoad = { x: 0, z: 0, d: 0 };
  // 目の前の土壁も調べる。手前の面だけ安全でも、折れ目を横切る視線は壁で埋まる。
  const sightClear = (from, to) => {
    if (rt.world.cameraBlockFraction?.(from, to) != null) return false;
    // 細分した坂の一升より細かく調べる。長い視線を五点だけで測ると、
    // 折り返しの薄い切岸を飛び越え、肩から道まで土壁越しに見てしまう。
    const steps = Math.max(6, Math.min(32, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.25)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (groundAt(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t) + 0.2 >
          from.y + (to.y - from.y) * t) return false;
    }
    return true;
  };
  // 中心が道に載っていても、横長の画面の端は切岸へ入る。
  // 共通の最後の検査で上段まで持ち上げられる前に、同じ足場へ寄せる。
  const frameBlocked = (camera) => {
    camera.updateMatrixWorld();
    const P = camera.position, e = camera.matrixWorld.elements;
    const h = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
    for (let i = 0; i < 9; i++) {
      const dx = (i % 3 - 1) * h * camera.aspect, dy = (Math.floor(i / 3) - 1) * h;
      const x = P.x + e[0] * dx + e[4] * dy - e[8] * camera.near;
      const y = P.y + e[1] * dx + e[5] * dy - e[9] * camera.near;
      const z = P.z + e[2] * dx + e[6] * dy - e[10] * camera.near;
      if (y < groundAt(x, z) + 0.12) return true;
    }
    return false;
  };
  const offBench = (P, p) => {
    cameraProbe.x = P.x; cameraProbe.y = p.y; cameraProbe.z = P.z;
    roadPoint(cameraProbe, cameraRoad);
    // 道の肩へ避けた時も検査する。本人より谷側へ視点を離さない。
    const i = Math.min(ROAD.length - 2, Math.floor(cameraRoad.s)), grade = GRADED?.[i];
    const roadY = grade ? igaRoadHeight(grade, cameraRoad.s - i) : p.y;
    return cameraRoad.d > Math.max(2.8, road.d + 0.4) || Math.abs(rt.world.heightAt(P.x, P.z) - roadY) > 2.4;
  };
  const chestNdc = new THREE.Vector3();
  const clampCamera = function (camera) {
    // 番所も大手坂の補正範囲に入る。室内では共通の壁・天井よけに任せ、
    // 山道へ視点や向きを引き戻して梁・建具を見回せなくしない。
    if (this.u.naka) return;
    const p = this.u.pos;
    if (p.z > 10 && rt.flags.huts) {
      shoulder.copy(p); shoulder.y += 1.6;
      let fraction = 1;
      for (const h of rt.flags.huts) fraction = Math.min(fraction, igaHutCameraFraction(shoulder, camera.position, h));
      if (fraction < 1) {
        camera.position.lerpVectors(shoulder, camera.position, fraction);
        // 小屋を避けて寄った後も本人の肩を見る。元の遠い注視点では足もとへ向きすぎる。
        look.copy(shoulder);
        if (camera.position.distanceToSquared(shoulder) < 0.36) {
          camera.getWorldDirection(view); look.addScaledVector(view, 3);
        }
        camera.lookAt(look); this.camPos.copy(camera.position);
      }
    }
    roadPoint(p, road);
    // 木戸の攻防で数歩押し出されても、補正を切って谷へ視点を放さない。
    const approach = onNarrowRoad();
    if (!this.u.alive && rt.result?.down) return;
    if (!approach) return;
    if (this.fpK >= 0.5) return;
    const W = rt.world, P = camera.position;
    let floor = Math.max(p.y + 0.6, W.heightAt(P.x, P.z) + 0.65);
    camera.getWorldDirection(view);
    // 共通の演出後も山道の水平を保つ。視線はそのまま、傾きだけ戻す。
    camera.up.set(0, 1, 0);
    look.copy(P).add(view); camera.lookAt(look);
    // 道の外を眺めても、視点と視線が土や柵に埋まらなければ向きを保つ。
    // 道から外れるという理由だけで戻すと、北の曲輪で四方を見回せない。
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    // 道の傾きだけで視線を決めると、上りでは本人が画面の下へ消える。
    // 肩が画角の中央寄りに残るかも調べる。一人称は上で除いてある。
    const segment = GRADED?.[Math.min(ROAD.length - 2, Math.floor(road.s))];
    shoulder.copy(p); shoulder.y += 1.6;
    const sx = shoulder.x - P.x, sy = shoulder.y - P.y, sz = shoulder.z - P.z;
    const selfDistance = Math.hypot(sx, sy, sz);
    const lostSelf = selfDistance < 1 || (sx * view.x + sy * view.y + sz * view.z) /
      Math.max(0.001, selfDistance) < Math.cos(camera.fov * Math.PI / (360 * camera.zoom));
    const along = segment ? segment.dx * sn + segment.dz * cs : 1;
    const direction = along >= 0 ? 1 : -1;
    // 角まで半歩で止めると肩へ縮み、本人が消えたまま切岸を見る。
    // 後ろの道を角の先までたどり、切岸を横切る時だけ下の通り道検査で寄せる。
    igaRoadSight(road.s, -direction, 3.2, rear);
    // 下りでは後ろの道が高い。同じ道の目の高さを土壁と間違えて肩へ戻さない。
    const rearY = W.heightAt(rear.x, rear.z) + 1.65;
    const ceiling = Math.max(p.y + 3.2, rearY + 0.15);
    lookProbe.x = P.x + view.x * 4.5; lookProbe.y = P.y + view.y * 4.5; lookProbe.z = P.z + view.z * 4.5;
    const lostSight = !sightClear(P, lookProbe);
    const levelView = view.y >= -0.48 && view.y <= 0.42 && camera.matrixWorld.elements[5] > 0;
    // 地面より上でも、共通の壁よけが足元へ向けた視線は戻す。
    // 帰りの下り坂で、頭上から自分の笠だけを見る状態を残さない。
    // 足場より上でも、谷側や上段の道へはみ出した視点は戻す。
    // 横向きの携帯で、崖と白い空だけが画面を分ける状態を避ける。
    if (levelView && P.y >= floor && P.y <= ceiling && Math.hypot(P.x - p.x, P.z - p.z) <= 4.5 && !offBench(P, p) && !lostSelf && !lostSight && !frameBlocked(camera)) return;
    // 道幅から視点だけが外れた時は、見回す方向を保って肩へ寄せる。
    // 直ちに道の前後へ戻すと、北の曲輪で左右を向いても同じ絵になる。
    // 土や柵が実際に遮る時だけ、下の道に沿った壁よけへ渡す。
    const savedX = P.x, savedY = P.y, savedZ = P.z;
    for (let distance = 3.2; distance >= 1.2; distance -= 0.4) {
      P.set(shoulder.x - view.x * distance, shoulder.y - view.y * distance, shoulder.z - view.z * distance);
      P.y = Math.max(P.y, p.y + 0.6, groundAt(P.x, P.z) + 0.65);
      if (P.y > p.y + 3.2 || !sightClear(shoulder, P) || this.camBlockHit(shoulder, P) !== null) continue;
      look.copy(shoulder);
      lookProbe.x = look.x + view.x * 2; lookProbe.y = look.y + view.y * 2; lookProbe.z = look.z + view.z * 2;
      if (!sightClear(P, lookProbe)) continue;
      camera.lookAt(look);
      if (frameBlocked(camera)) continue;
      this.camPos.copy(P);
      return;
    }
    P.set(savedX, savedY, savedZ);
    // 切岸の頂へ視点を持ち上げず、同じ側の肩へ寄せる。山の外の白い空へ向けない。
    shoulder.copy(p); shoulder.y += 1.6;
    // 頭の真上へ縮める前に、同じ道を二歩戻った肩越しの位置を使う。
    // 折れ目では道に沿って戻し、接線を延ばして谷や隣の切岸へ置かない。
    // 視点を前の折り返しまで戻すと、道の内側の切岸越しに本人を見る形になる。
    // 上りでも本人の肩より上から見る。低い視点で六歩先を見上げない。
    P.set(rear.x, Math.max(p.y + 2.2, rearY), rear.z);
    floor = Math.max(p.y + 0.6, W.heightAt(P.x, P.z) + 0.65);
    for (let i = 1; i <= 12 && (P.y < floor || P.y > ceiling || offBench(P, p) || !sightClear(shoulder, P)); i++) {
      // 直線で肩へ寄せると、角の内側の土を横切ってさらに視点が潰れる。
      // 戻る距離を短くして道をたどり直し、同じ踏み面から肩を見せる。
      igaRoadSight(road.s, -direction, 3.2 - i * 0.25, rear);
      P.set(rear.x, Math.max(p.y + 2.2, W.heightAt(rear.x, rear.z) + 1.65), rear.z);
      floor = Math.max(p.y + 0.6, W.heightAt(P.x, P.z) + 0.65);
    }
    if (floor > ceiling || P.y > ceiling || offBench(P, p) || !sightClear(shoulder, P)) {
      P.copy(shoulder); floor = W.heightAt(P.x, P.z) + 0.65;
    }
    P.y = Math.max(P.y, floor);
    // まず肩までの通り道を調べる。最後の目線は、その先の同じ道へ向ける。
    look.copy(shoulder);
    // 肩へ寄せた後にも軒・壁・坂を避ける。共通の検査後に視点を壁へ戻さない。
    // 共通の前方検査は切岸の上へ視点を持ち上げる。ここでは同じ道の
    // 肩から壁までの距離だけを使い、選んだ低い視点を上段へ押し出さない。
    const block = this.camBlockHit(shoulder, P);
    if (block !== null) P.lerpVectors(shoulder, P, Math.max(0, block - 0.05));
    // 共通の壁よけは上へ持ち上げる。補正後も切岸の頂へ飛ばず、肩から見渡す。
    if (P.y > ceiling || offBench(P, p) || !sightClear(shoulder, P)) P.copy(shoulder);
    P.y = Math.max(P.y, p.y + 0.6, W.heightAt(P.x, P.z) + 0.65);
    if (!sightClear(P, look)) P.copy(shoulder);
    // 坂の補正後にも兵の胴を避ける。共通側だけでは、ここで戻した視点へ
    // 味方の笠が重なり、道を隠す。既存の計算と入れ物を使う。
    avoidCameraBodies(rt.army.units, this.u, shoulder, P);
    // 近すぎる時は笠の上へ跳ね上げず、道を見る目の高さを保つ。
    levelLook(camera, direction);
    for (let i = 0; i < 8 && (frameBlocked(camera) || offBench(P, p) || !sightClear(shoulder, P) || !sightClear(P, look)); i++) {
      P.lerp(shoulder, 0.5);
      P.y = Math.max(P.y, W.heightAt(P.x, P.z) + 0.65);
      levelLook(camera, direction);
    }
    // K365 クラウド36（cam_audit 379〜384秒・(1,-25)）：最後の手が肩そのものへ寄せ、
    //   視点が頭の中に入って本人が写らなかった。肩から一m 内まで縮んだ時は、
    //   頭の後ろ一・三m で、間の坂を上から越える高さ（頭の上三m まで）が取れればそこに置く。
    if (P.distanceToSquared(shoulder) < 1) {
      let bx = -view.x, bz = -view.z, len = Math.hypot(bx, bz);
      if (len < 0.2) { bx = -sn; bz = -cs; len = 1; }
      bx = p.x + bx / len * 1.3; bz = p.z + bz / len * 1.3;
      let need = shoulder.y + 0.3;
      for (let i = 1; i <= 6; i++) {
        const t = i / 6, h = groundAt(p.x + (bx - p.x) * t, p.z + (bz - p.z) * t) + 0.45;
        need = Math.max(need, shoulder.y + (h - shoulder.y) / t);
      }
      if (need <= shoulder.y + 3) {
        lookProbe.x = bx; lookProbe.y = need; lookProbe.z = bz;
        if (sightClear(shoulder, lookProbe) && this.camBlockHit(shoulder, lookProbe) === null) {
          P.set(bx, need, bz);
          levelLook(camera, direction);
        }
      }
    }
    // 11/18 伊賀の持ち主（cam_sweep SWEEP_GROUND=1・山道 1664通り）：上の手の後も胸が画面の外が48通り
    //   （頭の後ろの高い所から水平に見て胸が下へ抜ける・肩そのものに残って頭の中）。
    //   最後に胸を映しているか確かめ、外なら肩の上へ逃がしてから、本人の一歩先の腰を見る。
    camera.updateMatrixWorld(); chestNdc.set(p.x, p.y + 1.2, p.z).project(camera);
    if (chestNdc.z > 1 || Math.abs(chestNdc.x) > 0.95 || Math.abs(chestNdc.y) > 0.95) {
      let fx = p.x - P.x, fz = p.z - P.z, fl = Math.hypot(fx, fz);
      if (fl < 0.3) { fx = sn; fz = cs; fl = 1; }
      fx /= fl; fz /= fl;
      if (P.distanceToSquared(shoulder) < 0.36) {
        for (let up = 1.6; up >= 0.8; up -= 0.4) {
          lookProbe.x = p.x - fx * 0.5; lookProbe.y = shoulder.y + up; lookProbe.z = p.z - fz * 0.5;
          if (sightClear(shoulder, lookProbe) && this.camBlockHit(shoulder, lookProbe) === null) { P.set(lookProbe.x, lookProbe.y, lookProbe.z); break; }
        }
      }
      look.set(p.x + fx * 1.2, p.y + 0.9, p.z + fz * 1.2);
      camera.up.set(0, 1, 0); camera.lookAt(look);
    }
    this.camPos.copy(P);
  };
  player.updateCamera = function (dt, camera) {
    // 室内では梁を見上げたり、畳・敷居を見下ろしたりできる角度を保つ。
    if (!this.u.naka) {
      roadPoint(this.u.pos, road);
      if (onNarrowRoad()) this.pitch = Math.max(-0.45, Math.min(0.25, this.pitch));
    }
    updateCamera.call(this, dt, camera);
    clampCamera.call(this, camera);
  };
  // 近い敵へ視点を切り替えた後も、同じ道・目線で最後に確かめる。
  // 地図・写真モードは描く側が除き、麓と一人称は上の条件でそのまま通す。
  rt.world.clampDrawCamera = (camera) => clampCamera.call(player, camera);
}
// 消火後の陣口と包囲の夜も、同じ夜討ちの迎撃として扱う。山道の攻めには適用しない。
function igaHoldingRaid(rt) {
  const F = rt.flags;
  return F.step === 1 || (F.step === 1.5 || F.step === 2.5 || F.step === 3) &&
    !!F.dp?.on && F.dp.cur?.s.kind === 'hold';
}
// 夜討ちだけ、敵ごとの横・後ろの最初の一撃を受け流し、向き直る間を残す。
function igaRaidGrace(rt) {
  const player = rt.player, takeDamage = player.takeDamage;
  player.takeDamage = function (amount, src) {
    const u = this.u, F = rt.flags;
    if (amount > 0 && src?.pos && !src.isStruct && src.team !== u.team) F.igaLastAttacker = src;
    if (igaHoldingRaid(rt) && Number.isFinite(amount) && amount > 0 && src?.pos && !src.isStruct &&
        src.team !== u.team && u.hitKind !== 'gun' && u.hitKind !== 'arrow' && !u.hitArmor) {
      const dx = src.pos.x - u.pos.x, dz = src.pos.z - u.pos.z;
      const dot = (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / (Math.hypot(dx, dz) || 1);
      // 12/05 16:00 UTC クラウド 伊賀の持ち主（act bot --mobile 1529〜1542 の六本中五本で斬り合いの傷0・★歯ごたえ「無傷で二十人」）：
      //   段の始めの十六秒は横・後ろの刃を全部消していた。消すのは一太刀の受け流しの後の一・二秒と、寄せの合図の前の敵だけにする（前の刃・矢・鉄砲は今のまま）
      if (F.rearGraceUntil > rt.t || dot < 0.5 && src.igaRearReadyAt > rt.t) {
        u.hitKind = null; u.hitHorse = false; return 0;
      }
      if (dot < 0.5 && !src.igaRearParried) {
        src.igaRearParried = true; F.rearGraceUntil = rt.t + 1.2;
        igaRaidNotice(rt, src);
        rt.stats.parries++; sfx('parry', 1);
        u.hitKind = null; u.hitHorse = false; return 0;
      }
    }
    // 11/21 18:40 UTC 伊賀の持ち主（act bot 1834 携帯：退く坂で追い討つ伊賀衆十人に構えたまま囲まれ、命五十から一息に倒れた・3回に1回）：
    //   退く段で命が半ばを切ったら、追い討ちの組の傷を半分に。退きの道で戦が終わらないように（斬り合いの数は減らさない）。
    // 11/28 15:40 UTC 伊賀の一時間の持ち主（act bot --mobile 1533：退きの坂で『伊賀衆の備 5』の侍と足軽に背と横から斬られ、434秒・命15で倒れた。追い討ちの組でない備は半分にならなかった）：
    //   退く段の刃は、どの伊賀衆の備でも命が半ばを切ったら半分に（鉄砲・矢・石は今のまま・斬り合いの数は減らさない）。
    if (F.step === 2.5 && src?.pos && !src.isStruct && src.team !== u.team && u.hitKind !== 'gun' && u.hitKind !== 'arrow' && Number.isFinite(amount) && amount > 0 && u.hp < u.maxHp * 0.5) amount *= 0.5;
    // 土橋の攻めで手傷を負った後、土塁からの矢が重なって退く間もなく倒れるのを和らげる。
    if (F.step === 2 && u.hitKind === 'arrow' && src?.team !== u.team && u.hp < u.maxHp * 0.5 && Number.isFinite(amount) && amount > 0) amount *= 0.7;
    // 11/21 伊賀の持ち主（中学生 bot --mobile 1859：415秒 門の段で『伊賀衆の備 3 二』の侍の一撃40が八秒に四度・命73→10で倒れた）：
    //   門の段の刃の一太刀は命の五分の一まで・命が半ばを切ったら八分の一まで（侍の強さ・斬り合いの数は変えない。鉄砲・矢・石は別）
    // 11/21 19:45 伊賀の持ち主（歴史好き bot 1938：入れる前で抑えても、囲み・背の倍が後から掛かり422秒に侍の一撃40で倒れた）：受けた後の量で抑える
    // 11/21 19:50 同（中学生 bot 1944：退く段に入った一秒後、追い討つ伊賀衆の囲みの一撃55で命70から倒れた）：退く段の刃も同じ抑え
    const gateCap = (F.step === 2 || F.step === 2.5) && Number.isFinite(amount) && amount > 0 && src?.pos && !src.isStruct &&
        src.team !== u.team && u.hitKind !== 'gun' && u.hitKind !== 'arrow' ? u.maxHp * (u.hp < u.maxHp * 0.5 ? 0.125 : 0.2) : 0;
    const taken = takeDamage.call(this, gateCap ? Math.min(amount, gateCap) : amount, src);
    if (gateCap && taken > gateCap) { u.hp = Math.min(u.maxHp, u.hp + taken - gateCap); return gateCap; }
    return taken;
  };
}
function igaRaidNotice(rt, u) {
  const F = rt.flags;
  // 遠い足音のために消火の案内を隠さない。すぐそばの敵への警告は残す。
  if (rt.holdId?.startsWith('f') && u?.pos && rt.distTo(u.pos) > 6) return;
  if (u?.pos) rt.hud.damageFrom(Math.atan2(u.pos.x - rt.player.pos.x, u.pos.z - rt.player.pos.z) - rt.player.yaw);
  if (F.igaRearNoticeAt > rt.t) return;
  F.igaRearNoticeAt = rt.t + 8;
  rt.bark('足音じゃ！　音のする方へ槍を向けよ', true);
}
// 竿・乳・布は全戦共通の幟を使う。
function igaNobori(W, x, z, kind, h) {
  return nobori(W, x, z, kind, h);
}
// 守備専用の輪は smallTaskAreas を通らない。伊賀の間だけ既存の小印へ渡す。
// 半透明の幟も空に四角く残さず、視線を塞ぐ間だけ竿ごと避ける。
function igaSightGuides(rt) {
  const hud = rt.hud, player = rt.player;
  const boundary = hud.drawDefenseBoundary, wait = hud.drawWaitFrame, fade = player.fadeNearFlag;
  const smallBoundary = function (g, battle, pos, radius) {
    return battle === rt ? this.drawTargetFootRing(g, battle, pos, .65)
      : boundary.call(this, g, battle, pos, radius);
  };
  const smallWait = function (g, battle, pos, radius) {
    return battle === rt ? this.drawTargetFootRing(g, battle, pos, .65)
      : wait.call(this, g, battle, pos, radius);
  };
  const hideFlag = function (flag) { this.hideNearFlag(flag); };
  hud.drawDefenseBoundary = smallBoundary; hud.drawWaitFrame = smallWait;
  player.fadeNearFlag = hideFlag;
  const dispose = rt.dispose;
  rt.dispose = function () {
    if (hud.drawDefenseBoundary === smallBoundary) hud.drawDefenseBoundary = boundary;
    if (hud.drawWaitFrame === smallWait) hud.drawWaitFrame = wait;
    if (player.fadeNearFlag === hideFlag) player.fadeNearFlag = fade;
    return dispose.call(this);
  };
}
// この戦の馬廻だけ、派手な青と白を落とす。作る時に指定し、顔の既存の陰影と髭を使う。
function igaAllyDress(rt) {
  const addUnit = rt.army.addUnit;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g2 = c.getContext('2d'), grad = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.24)'); grad.addColorStop(0.4, 'rgba(0,0,0,0.16)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(c);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const dispose = rt.dispose;
  rt.dispose = function () { const result = dispose.call(this); shadowMat.dispose(); shadowTex.dispose(); return result; };
  rt.army.addUnit = function (g, o) {
    if (g.team === 0 && (o.type === 'samurai' || o.type === 'cavalry' || o.type === 'busho')) {
      o = { ...o, skin: o.skin ?? 0x966b4c, dirt: o.dirt ?? 0.4,
        // 味方の具足は黒漆と茶の威。夜の青い光で紺に見えないよう、藍・紺・青灰を使わない（10/29）。
        ...(!o.name ? { armor: 0x2a221c, lace: 0x6a4630, cloth: 0x3d2f24, face: [2, 4, 5, 10][g.units.length % 4] } : {}) };
    } else if (g.team === 0 && !o.name && o.cloth == null) o = { ...o, cloth: 0x3d2f24 };
    const u = addUnit.call(this, g, o);
    u.igaGrounded = true;
    if (u.blob) { u.blob.material = shadowMat; u.blob.scale.set(0.85 + (u.id % 5) * 0.09, 1, 0.7 + (u.id % 7) * 0.07); }
    return u;
  };

}
// 夜の陣の兵は、調練の格子に並ばない（点付け 10/31「列が揃いすぎ」）。兵ごとに決まった間合いのずれと、
// 二〜四人の寄り合いの塊を、隊の横と奥の向きで足す。形は共有のまま、位置だけ。毎コマ new しない。
function igaLooseRanks(rt) {
  const army = rt.army;
  const loosen = (g) => {
    if (!g || g._igaLoose || typeof g.slotPos !== 'function' || g.formation === 'ring') return;
    g._igaLoose = true;
    const slotPos = g.slotPos;
    g.slotPos = function (i, n, out) {
      const o = slotPos.call(this, i, n, out);
      if (!o || this.cav || this.formation === 'ring' || this.formation === 'march') return o;
      // 塊：隣り合う三人ほどが同じ向きへ寄る。塊の間はあく。
      const clump = Math.floor(i / 3) * 7 + 3;
      const r = this.slotJit(i, 20) * 0.42 + this.slotJit(clump, 30) * 0.55;
      const b = this.slotJit(i, 21) * 0.6 + this.slotJit(clump, 31) * 0.85 + (i % 2 ? 0.18 : -0.12);
      const h = this._face ?? this.facing, fx = Math.sin(h), fz = Math.cos(h);
      o.x += fz * r - fx * b; o.z += -fx * r - fz * b;
      return o;
    };
  };
  for (const g of army.groups || []) loosen(g);
  const addGroup = army.addGroup;
  army.addGroup = function (...a) { const g = addGroup.apply(this, a); loosen(g); return g; };
}
// 炎二つと屋根の赤みを一緒に消す。焼けた茅は残し、任務の数え方は変えない。
function igaDouseFire(rt, i) {
  const F = rt.flags, h = F.huts[i];
  rt.world.removeFire(F.fires[i]); F.fires[i] = null;
  rt.world.removeFire(h.roofFire); h.roofFire = null;
  if (h.burnMat) h.burnMat.emissive.setHex(0x000000);
}
// 伊賀だけの母衣。共有の形を複製し、布と竹の輪に同じ厚みを持たせる。
function igaHoroDetail(rt) {
  const shapes = new Map(), meshes = new WeakSet();
  function shape(original) {
    if (!original?.attributes.uv || !original.attributes.normal) return original;
    if (shapes.has(original)) return shapes.get(original);
    const uv = original.attributes.uv, pos = original.attributes.position;
    const cloth = (i) => uv.getX(i) > 0.75 && uv.getX(i) < 0.875 && uv.getY(i) > 0 && uv.getY(i) < 0.25;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pos.count; i++) if (cloth(i)) {
      x0 = Math.min(x0, pos.getX(i)); x1 = Math.max(x1, pos.getX(i));
      y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i));
      z0 = Math.min(z0, pos.getZ(i)); z1 = Math.max(z1, pos.getZ(i));
    }
    if (x0 === Infinity) { shapes.set(original, original); return original; }
    const copy = original.clone(), p = copy.attributes.position, n = copy.attributes.normal;
    const cx = (x0 + x1) / 2, cy = y1 - (y1 - y0) * 0.12, cz = z1;
    for (let i = 0; i < p.count; i++) {
      const isCloth = cloth(i), u = uv.getX(i), v = uv.getY(i);
      // 竹と緒だけを拾う。鎧・陣羽織・刀・旗の竿は縮めない。
      const frame = ((u > 0.125 && u < 0.25 && v < 0.125) || (u > 0.875 && v < 0.25)) &&
        p.getX(i) >= x0 - 0.01 && p.getX(i) <= x1 + 0.01 &&
        p.getY(i) >= y0 && p.getY(i) <= y1 && p.getZ(i) >= z0 && p.getZ(i) <= z1 + (y1 - y0) * 0.22;
      if (!isCloth && !frame) continue;
      let relief = 0;
      if (isCloth) {
        const s = (u - 0.75) * 8, t = v * 4;
        // 二本の輪を布の張りとして浮かせ、はぎ目の谷と裾のひだを残す。
        const rings = Math.exp(-Math.pow((t - 0.34) / 0.055, 2)) + Math.exp(-Math.pow((t - 0.72) / 0.055, 2));
        relief = (y1 - y0) * (0.035 * rings - 0.025 * Math.pow(Math.abs(Math.cos(s * Math.PI * 12)), 8));
        for (const key of ['color', 'col2']) {
          const c = copy.attributes[key];
          if (!c) continue;
          // 赤・黒の染めは保ち、白い布だけ薄い黄の染めへ。裏地の暗さも保つ。
          const r = c.getX(i), g = c.getY(i), b = c.getZ(i);
          if (r > 0.18 && g > r * 0.75 && b > r * 0.65) c.setXYZ(i, r * 0.92, g * 0.80, b * 0.52);
        }
      }
      // 戦の指定で丸い籠を使う。横幅を倍にせず、竹と布を同じ断面に保つ。
      p.setXYZ(i, p.getX(i) + n.getX(i) * relief,
        cy + (p.getY(i) - cy + n.getY(i) * relief) * 0.85,
        cz + (p.getZ(i) - cz + n.getZ(i) * relief) * 0.85);
    }
    // 布目の絵と既存の背の骨による風のなびきは、そのまま使う。
    copy.computeVertexNormals(); copy.computeBoundingBox(); copy.computeBoundingSphere();
    shapes.set(original, copy); shapes.set(copy, copy);
    return copy;
  }
  const dressMesh = (m) => {
    if (m.material?.map !== UNIT_MAT.map || !m.geometry) return;
    m.geometry = shape(m.geometry);
    if (meshes.has(m)) return;
    meshes.add(m);
    const lod = m.userData.lod;
    if (lod) { lod[0] = shape(lod[0]); lod[1] = shape(lod[1]); }
    const before = m.onBeforeRender;
    // 形を入れ替える仕掛けの無い部品には足さない（足すと兵の束へまとめられず一つずつ描く）
    if (!lod && before === THREE.Object3D.prototype.onBeforeRender && !m.isSkinnedMesh) return;
    m.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      before.call(this, renderer, scene, camera, geometry, material, group);
      this.geometry = shapes.get(this.geometry) || this.geometry;
    };
  };
  rt.flags.igaHoroDress = () => {
    for (const u of rt.army.units) if (u.look?.horo && !u.gone) {
      u.mesh?.traverse(dressMesh); u.human?.root?.traverse(dressMesh);
    }
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    const result = dispose.call(this);
    for (const [original, copy] of shapes) if (original !== copy) copy.dispose();
    shapes.clear(); return result;
  };
}
// 伊賀の小屋だけの板肌。絵と材質は使い回し、共通の木肌には手を加えない。
let igaWoodMat = null;
let igaPlasterMat = null;
let igaRoofMats = new WeakMap();
(globalThis.__f18leakHooks ||= []).push(() => { igaRoofMats = new WeakMap(); });   // 12/19 F18（?f18leak=1 の時だけ）：使い回す屋根の写しに戦ごとの継ぎ足し（grade・world_common の before）が重なり、前の戦の World・兵を掴んでいた。戦の後は写しを作り直す（初めての戦と同じ）
// 板肌・土壁の共有材質は外の関数で作る。小屋を作る手の中で作ると、材質の手（onBeforeCompile）が小屋と世界（＝戦）を抱え、
//   閉じた戦が丸ごと記憶に残った（11/17 記憶の測り）
function makeIgaPlaster(sourceMat) {
  const source = sourceMat;
  const igaPlasterMat = source.clone();
  igaPlasterMat.userData.camNearSolid = true;
  igaPlasterMat.transparent = false; igaPlasterMat.depthWrite = true;
  igaPlasterMat.onBeforeCompile = function (sh, renderer) {
    source.onBeforeCompile.call(this, sh, renderer);
    if (sh.uniforms.camNearFade) sh.uniforms.camNearFade = { value: 0 };
  };
  igaPlasterMat.customProgramCacheKey = () => source.customProgramCacheKey() + '|iga-plaster-solid';
  return igaPlasterMat;
}
function makeIgaWood(bodyMat) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), bw = 256 / 6;
  g.fillStyle = '#e2d3b8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#d9c9af' : '#e2d3b8'; g.fillRect(i * bw, 0, bw, 256);
    g.fillStyle = '#b7a68c'; g.fillRect(i * bw, 0, 3, 256);
    g.fillStyle = '#70614e'; g.fillRect(i * bw, 0, 1, 256);
    g.fillStyle = '#eee0c7'; g.fillRect(i * bw + 3, 0, 1, 256);
    for (let k = 1; k < 8; k++) {
      g.strokeStyle = 'rgba(105,82,55,0.16)'; g.lineWidth = 0.6; g.beginPath();
      for (let y = 0; y <= 256; y += 8) {
        const px = i * bw + k * bw / 8 + Math.sin(y * 0.026 + i + k) * 0.7;
        if (y === 0) g.moveTo(px, y); else g.lineTo(px, y);
      }
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const igaWoodMat = bodyMat.clone(); igaWoodMat.map = tex; igaWoodMat.bumpMap = tex; igaWoodMat.bumpScale = 0.018;
  igaWoodMat.userData.camNearSolid = true;
  igaWoodMat.transparent = false; igaWoodMat.depthWrite = true;
  const compile = bodyMat.onBeforeCompile;
  igaWoodMat.onBeforeCompile = (sh, renderer) => {
    compile.call(igaWoodMat, sh, renderer);
    // 前の戦で共有の木材に付いた透かしも止める。消火中に地面が板壁を透けない。
    if (sh.uniforms.camNearFade) sh.uniforms.camNearFade = { value: 0 };
    // 汚れの帯は絵の繰り返しや壁の大きな三角形で上まで伸ばさない。
    sh.vertexShader = 'attribute float igaWood;\nvarying float vIgaWood;\nvarying float vIgaWoodY;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vIgaWoodY = position.y; vIgaWood = min(igaWood, 1.0);');
    // 礎石は元の石色と面の陰影を残す。板の継ぎ目・凹凸は木部だけへ掛ける。
    sh.fragmentShader = 'varying float vIgaWood;\nvarying float vIgaWoodY;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'if (vIgaWood > 0.5) {\n#include <map_fragment>\n}')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps
        .replace('dHdxy_fwd()', '(dHdxy_fwd() * vIgaWood)'))
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 - clamp((0.6 - vIgaWoodY) / 0.6, 0.0, 1.0) * 0.15;');
  };
  igaWoodMat.customProgramCacheKey = () => 'iga-board-wall-stone';
  return igaWoodMat;
}
// 12/19 14 UTC クラウドせ（重さ・伊賀 45.2秒 夜討ちで小屋の軒に火が付く時、焦げの材質 iga-eave-burn が戦の中で初めて組まれ一コマ 47〜71ms）：
//   焦げの材質を作る所を一つにし、開戦の後（三秒）に先の三軒の分を作って裏で組んでおく（__inScenePrep・場の形の写しで・?k1219igaburn=0 で前）
const K1219IGABURN_OFF = /[?&]k1219igaburn=0(&|$)/.test(globalThis.location?.search || '');
function igaBurnMat(roofMat, side) {
  const m = roofMat.clone();
  const compileRoof = roofMat.onBeforeCompile, roofKey = roofMat.customProgramCacheKey();
  m.onBeforeCompile = function (sh, renderer) {
    compileRoof.call(this, sh, renderer);
    // 軒の二か所だけを焦がす。棟まで赤い板にせず、茅の肌と夜の陰影を残す。
    sh.vertexShader = 'varying vec2 vIgaEave;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vIgaEave = position.xz;');
    sh.fragmentShader = 'varying vec2 vIgaEave;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float igaBurn = (1.0 - smoothstep(0.35, 1.35, abs(vIgaEave.x - ${side * 3.9})))
          * (1.0 - smoothstep(0.35, 1.05, abs(abs(vIgaEave.y) - 1.3)));
        diffuseColor.rgb *= 1.0 - igaBurn * 0.55;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= igaBurn;');
  };
  m.customProgramCacheKey = () => roofKey + '|iga-eave-burn|' + side;
  return m;
}
function igaBurnPrep(rt) {
  const F = rt.flags;
  if (K1219IGABURN_OFF || F.burnPrepDone || !F.huts || F.fires || !globalThis.__inScenePrep || !(rt.t > 3)) return;
  F.burnPrepDone = true;
  const objs = [];
  for (const h of F.huts.slice(0, 3)) {
    const roofMeshes = [];
    h.m.children[1].traverse(part => { if (part.isMesh) roofMeshes.push(part); });
    if (!roofMeshes.length) continue;
    const roofMat = roofMeshes[0].material, side = h.x < CAMP.x ? 1 : -1;
    const m = igaBurnMat(roofMat, side);
    h.burnPre = { key: roofMat.customProgramCacheKey(), m };
    for (const part of roofMeshes) objs.push(Object.create(part, { material: { value: m, writable: true }, children: { value: [] } }));
  }
  try { if (objs.length) globalThis.__inScenePrep(objs); } catch (e) { /* 描く時に組む */ }
}
// 1/02 クラウド伊賀の持ち主・K1984 の違いの表「尾根の陣小屋と堂」（docs/specs/shijitsu/iga.md・『伊水温故』伝承）：
//   籠城の伊賀衆は観音寺の跡を本丸にし、不動寺の後ろの山から西光寺まで陣小屋が並んだと伝わる。主郭の西の縁に低い茅の陣小屋を四棟、
//   頂の東寄りに観音寺の本堂の跡（基壇・礎石・折れた柱・落ちた屋根の板）を置く。堂を今の寺に建て直さない（合っている所の決まり）。
//   全部を一つの形・一つの材質（頂点色）に焼き、描く回数は一つ。遠くでは消す。当たりは小屋の四角と柱だけ。?sj0102jin=0 で前
const SJ0102JIN = typeof location === 'undefined' || !/[?&]sj0102jin=0(&|$)/.test(location.search);
const IGA_JIN_HUTS = [[-25, -112], [-26, -125], [-26, -138], [-24, -151]];   // 主郭の西の縁（道 x=0 から二十m 余り離す）
const IGA_DO = { x: 13, z: -130, w: 12, d: 10 };                                   // 本堂の跡（南向き）
const IGA_DO_POSTS = [[-IGA_DO.w / 2 + 1, -IGA_DO.d / 2 + 1, 1.1], [IGA_DO.w / 2 - 1, -IGA_DO.d / 2 + 1, 0.6], [-IGA_DO.w / 2 + 1, IGA_DO.d / 2 - 1, 0.8]];
function igaJinSolids() {
  if (!SJ0102JIN) return;
  for (const [x, z] of IGA_JIN_HUTS) solidRect(x, z, 3.8, 6.4, 0);
  for (const [lx, lz] of IGA_DO_POSTS) solidCircle(IGA_DO.x + lx, IGA_DO.z + lz, 0.3);
}
function igaJinKoya(rt) {
  if (!SJ0102JIN) return;
  const W = rt.world, parts = [], box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 7);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const put = (base, x, y, z, sx, sy, sz, hex, rx = 0, ry = 0, rz = 0) => {
    const g = base.clone(); e.set(rx, ry, rz); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)); g.applyMatrix4(m4);
    col.setHex(hex); const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g);
  };
  const low = (x, z, hw, hd) => Math.min(W.heightAt(x - hw, z - hd), W.heightAt(x + hw, z - hd), W.heightAt(x - hw, z + hd), W.heightAt(x + hw, z + hd), W.heightAt(x, z));
  // 陣小屋：丸太の柱と板・樹皮の壁（高さ一m六十）、切妻の茅屋根は棟を南北に。戸口は道のある東へ暗い板一枚。
  IGA_JIN_HUTS.forEach(([x, z], i) => {
    const y = low(x, z, 1.8, 3.1) - 0.3, wall = i % 2 ? 0x5e4d3a : 0x6a5640, thatch = i % 2 ? 0x8d7b55 : 0x80704d, h = 1.9;
    put(box, x, y + h / 2, z, 3.4, h, 6, wall);
    for (const sx of [-1, 1]) put(box, x + sx * 1.05, y + h + 0.62, z, 2.5, 0.16, 6.8, thatch, 0, 0, -sx * 0.62);
    put(box, x, y + h + 1.33, z, 0.22, 0.2, 6.9, 0x5a4a33);
    put(box, x + 1.72, y + 0.75, z + (i % 2 ? 1.2 : -1.2), 0.05, 1.5, 1.0, 0x2c241b);
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) put(cyl, x + sx * 1.72, y + h / 2, z + sz * 3, 0.09, h + 0.1, 0.09, 0x4e3e2c);
  });
  // 本堂の跡：低い基壇・五列四行の礎石・折れた柱三本・南の縁へ落ちた屋根の板。建て直した堂は置かない。
  const D = IGA_DO, yd = low(D.x, D.z, D.w / 2, D.d / 2);
  put(box, D.x, yd + 0.05, D.z, D.w + 1.6, 0.5, D.d + 1.6, 0x77705f);
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) {
    const lx = -D.w / 2 + 1 + a * (D.w - 2) / 4, lz = -D.d / 2 + 1 + b * (D.d - 2) / 3;
    put(cyl, D.x + lx, yd + 0.34, D.z + lz, 0.42, 0.18, 0.38, (a + b) % 2 ? 0x8a8575 : 0x7c7869, 0, a * 0.7 + b, 0);
  }
  for (const [lx, lz, h] of IGA_DO_POSTS) put(cyl, D.x + lx, yd + 0.42 + h / 2, D.z + lz, 0.16, h, 0.16, 0x3e3226, 0.05, 0, 0.07);
  put(box, D.x - 1.5, yd + 0.9, D.z + D.d / 2 - 1.2, 5.5, 0.12, 3.2, 0x4a4033, 0.42, 0.18, 0.1);
  put(box, D.x + 3.2, yd + 0.5, D.z - 1, 0.2, 0.2, 5.2, 0x44382a, 0, 0.5, 0.12);
  const geo = mergeGeometries(parts); for (const g of parts) g.dispose(); box.dispose(); cyl.dispose();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  mesh.castShadow = true; mesh.receiveShadow = false; mesh.matrixAutoUpdate = false; mesh.updateMatrix();   // 夜の月の影で小屋の面が真っ黒に潰れたので、受ける影は切る
  const lod = new THREE.LOD(); lod.addLevel(mesh, 0); lod.addLevel(new THREE.Group(), 170);
  lod.name = 'iga_jingoya'; rt.scene.add(lod);
}
function igaHut(W, x, z, w, d, rot = 0, o = {}) {
  const m = hut(W, x, z, w, d, rot, { ...o, thatchTies: true });
  const plaster = o.interior?.kind === 'yashiki' && o.interior.profile === 'iga';
  // 12/01 K564 伊賀 実機545秒の落ち：壁の遠景（32m〜）は土壁を箱にするだけで近景の九割の頂点があり、
  // 35軒で近景・遠景の両方が GPU に載っていた（約31MB）。遠景が近景の八割を超える時は近景だけを残す（見た目は近景のまま）。
  const wl = m.children[0];
  if (wl?.isLOD && wl.levels.length === 2) {
    const nearW = wl.levels[0].object, farW = wl.levels[1].object;
    const nv = nearW.geometry?.attributes.position.count || 0, fv = farW.geometry?.attributes.position.count || 0;
    if (nv && fv > nv * 0.8) {
      farW.geometry.dispose();
      // 壁の LOD は置き場所を持たない（hut の中で new LOD のまま）。並び（children[0]＝壁・[1]＝屋根）を保って差し替える。
      nearW.parent = m; m.children[0] = nearW; wl.parent = null;
    }
  }
  const walls = m.children[0], bodies = [];
  // 壁も近景・遠景を持つ。屋根を板壁と取り違えず、両方の壁へ同じ仕上げを渡す。
  walls?.traverse((part) => {
    if (part.isMesh && part.material) { bodies.push(part); part.userData.camSurfaceFade = true; }
  });
  const body = bodies[0];
  // 消火で参照する屋根と壁を、静止物の束へ移さない。
  m.userData.noMerge = true;
  const roof = m.children[1];
  let roofMesh;
  roof?.traverse((part) => { if (!roofMesh && part.isMesh && part.material) roofMesh = part; });
  // 小屋ごと隠すと軒の炎だけ空中に残る。壁よけで視点を寄せ、板壁は残す。
  if (roof) roof.userData.camSurfaceFade = true;
  // まとめて描く小屋（材質を持たない入れ物）には板肌を貼らない（10/19：伊賀が始まらなかった）
  if (!body?.material || !roofMesh) return m;
  if (plaster && !igaPlasterMat) {
    // 土壁・柱・礎石の頂点色を保つ共有材質。館へ板目の絵を上貼りしない。
    igaPlasterMat = makeIgaPlaster(body.material);
  }
  if (!plaster && !igaWoodMat) {
    igaWoodMat = makeIgaWood(body.material);
  }
  // 高画質の屋根の束は材質を持たない。近景・遠景の各形へ同じ処理をし、
  // 元の材質ごとに一つだけ作って、陣小屋・館・民家で使い回す。
  m.children[1].traverse(part => {
    if (!part.isMesh) return;
    const source = part.material;
    let material = igaRoofMats.get(source);
    if (!material) {
      material = source.clone();
      material.onBeforeCompile = function (sh, renderer) {
        source.onBeforeCompile.call(this, sh, renderer);
        // 共有の茅材に前の戦の透かしが付いていても、この屋根だけは残す。
        if (sh.uniforms.camNearFade) sh.uniforms.camNearFade = { value: 0 };
      };
      material.customProgramCacheKey = () => source.customProgramCacheKey() + '|iga-roof-solid';
      // 軒の火へ寄った時も、燃えている茅の面を残す。
      material.userData.camNearSolid = true; material.transparent = false; material.depthWrite = true;
      igaRoofMats.set(source, material);
    }
    part.userData.camSurfaceFade = true;
    part.material = material;
  });
  for (const part of bodies) {
    if (plaster) { part.material = igaPlasterMat; continue; }
    part.material = igaWoodMat;
    const geo = part.geometry, p = geo.attributes.position, n = geo.attributes.normal;
    const uv = geo.attributes.uv, wood = geo.attributes.igaWood;
    for (let i = 0; i < p.count; i++) {
      // 土台・桁・窓枠は、組み立て前に長手へ通した木目を保つ。
      if (wood?.getX(i) > 1.5) continue;
      // 壁の向きが変わっても継ぎ目は縦。幅約四十センチの板として大きさをそろえる。
      uv.setXY(i, (Math.abs(n.getZ(i)) >= Math.abs(n.getX(i)) ? p.getX(i) : p.getZ(i)) / 2.6, p.getY(i) / 2.6);
    }
  }
  // 12/28 kaito2（1.14 伊賀の段5・12/30 クラウドし claude/iga-dan5-k2-1228 を今の main へ当て直し）：小屋の壁は消火で参照するので束へ入らず（noMerge）、一棟ごとの形が 32 ビットのまま 46 棟で 22MB あった。
  //   板目の uv を書き終えたここで、城の束と同じ決まりで詰める（props.js packSoloGeo。携帯だけ・見た目は同じ）
  for (const part of bodies) packSoloGeo(part.geometry);
  return m;
}
const FORT = { x: SHU.x, z: SHU.z, r: 18 };       // 比自山城・主郭（観音寺跡。口は南）
// 12/31 調べ物の帳 O12（K1984）：伊賀の館（長田丸・朝屋丸）の土塁は人の背より高い 2.5m（幅も坂の急さを保つ 4.4m へ）。?sj1984b=0 で前
const SJ1984B = (typeof location === 'undefined' || !/[?&]sj1984b=0(&|$)/.test(location.search));
const NAGATA = { x: -150, z: -60 };               // 長田丸（伊賀衆を支える小城館・丘の上）
const ASAYA = { x: 160, z: -40 };                 // 朝屋丸（同上。山から下りた伊賀衆の連絡先）
// 11/6 fix1841：筒井の野営した長岡山（八幡宮の辺り）は比自山の山腹ではなく、西の谷を隔てた別の丘（docs/battle_refs/iga.md）。
const NAGAOKA = { x: -215, z: 55 };
import { jinkeiBuild } from './jinkei.js';
import { timeslipField } from './timeslip_field.js';
import { rainVolley } from './arrow_rain.js';
import { projectileCover, addMissileCover } from './projectile_cover.js';
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { campK } from './b_mid.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';

// K1749：名の無い侍一人の代わりに立てる名のある将（人数・持ち場は同じ）。?k1749ig=0 で名の無い侍のまま
const K1749IG_OFF = typeof location !== 'undefined' && /[?&]k1749ig=0(&|$)/.test(location.search);
// 12/30 クラウドし（K1756-73 木戸の組【難】）：夜明けの登りで木戸を破る組が本人の後ろに並び、九十九折り三つ分（約百五十m）を後から歩いて
//   土橋の段（二十五〜四十秒）に間に合わず二十四〜三十二m 後ろに残った（act bot の POSLOG）。暗転の中で組を本人の前（同じ折れの上手）へ並べ、
//   本人が先に出た時は十歩待たずに足を速める。兵は足さず・消さず、動かすのは画面が黒い間だけ。?k1230shi=0 で前。
const K1230SHI = !(typeof location !== 'undefined' && /[?&]k1230shi=0(&|$)/.test(location.search));
// 12/30 22 UTC クラウドし：前へ並べた組が登りで林や山道の伊賀衆へ十六m 追いかけ道を外れて減った（act bot 二本 7→6）。登りの間は六m（寄る敵だけ）に。
//   描かず act bot 三本で登りの減り 0（7→7）。土橋の段の減り（7→1〜4）は残る。?k1230shi3=0 で前。
const K1230SHI3 = K1230SHI && !(typeof location !== 'undefined' && /[?&]k1230shi3=0(&|$)/.test(location.search));
const IGA_MEI = (name) => (K1749IG_OFF ? { type: 'samurai', n: 1 } : { type: 'samurai', n: 1, o: { name, horse: false } });
// 大手の道は南の土橋を必ず通り、曲輪の口と同じ中心線を使う。
const ROAD = [...APPROACH, ...RIDGE.slice(1)];
const ROAD_DISTANCE = [0];
for (let i = 1; i < ROAD.length; i++) ROAD_DISTANCE[i] = ROAD_DISTANCE[i - 1] +
  Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]);

// 視点の前後も折れ目をたどる。入れ物は準備時の物を使い回す。
function igaRoadSight(s, direction, distance, out, stopAtCorner = false) {
  let i = Math.max(0, Math.min(ROAD.length - 2, Math.floor(s)));
  let t = Math.max(0, Math.min(1, s - i));
  for (let n = 0; n < ROAD.length; n++) {
    const a = ROAD[i], b = ROAD[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz), left = length * (direction > 0 ? 1 - t : t);
    if (distance <= left && length > 0) {
      t += direction * distance / length;
      out.x = a[0] + dx * t; out.z = a[1] + dz * t; return out;
    }
    out.x = direction > 0 ? b[0] : a[0]; out.z = direction > 0 ? b[1] : a[1];
    // 視線は折れ目の手前へ向ける。六歩先への直線で切岸を横切らない。
    // すぐ足もとの角は通し、角に着いた時は次の道を見せる。
    // 角の真上で後ろの距離をゼロにしない。半歩以内なら前の道へ戻し、
    // 視点と本人の間の切岸は igaSlopeCamera 側で調べる。
    if (stopAtCorner && (stopAtCorner === 'rear' ? left > 0.6 : left > 1)) return out;
    distance -= left; i += direction; t = direction > 0 ? 0 : 1;
    if (i < 0 || i >= ROAD.length - 1) return out;
  }
  return out;
}

// 坂を直線で横切らず、作った道の折れ目と曲輪の口を通る。
// 道の位置と次の一歩は兵ごとに使い回し、調べ直すのは短い間隔を置く。
function roadPoint(p, out) {
  out.d = Infinity;
  let best = Infinity;
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1], b = ROAD[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    // 折り返しは上下に重なる。平面の近さだけでは上の道を選び、切岸へ案内してしまう。
    const segment = GRADED?.[i - 1];
    const dy = Number.isFinite(p.y) && segment ? p.y - igaRoadHeight(segment, t) : 0;
    const score = d * d + dy * dy;
    if (score < best) {
      best = score; out.x = x; out.z = z; out.d = d; out.s = i - 1 + t;
      out.along = ROAD_DISTANCE[i - 1] + (ROAD_DISTANCE[i] - ROAD_DISTANCE[i - 1]) * t;
    }
  }
}
// 退く旗も山道の踏み面へ置く。道の指定だけでは、隣の切岸まで歩ける扱いになる。
// 共通の候補探しが半秒ごとに呼ぶ。調べる点と道の位置は戦ごとに使い回す。
function igaRetreatPointAllowed(rt, point) {
  const W = rt.world;
  if (W.slopeTan(point.x, point.z) > 0.7) return false;
  if (point.z >= APPROACH[0][1] || point.z <= SHU.z - 18) return true;
  const q = rt.flags.retreatRoad || (rt.flags.retreatRoad = { x: 0, z: 0, d: 0 });
  const probe = rt.flags.retreatProbe || (rt.flags.retreatProbe = { x: 0, y: 0, z: 0 });
  probe.x = point.x; probe.z = point.z; probe.y = W.heightAt(point.x, point.z);
  roadPoint(probe, q);
  return q.d <= 2.5;
}
function igaRetreatPathAllowed(rt, point) {
  if (!igaRetreatPointAllowed(rt, point)) return false;
  const p = rt.player.u.pos, W = rt.world;
  const probe = rt.flags.retreatProbe;
  // 陣の候補では、山道用の点がまだ作られていないことがある。
  const end = probe || (rt.flags.retreatProbe = { x: 0, y: 0, z: 0 });
  end.x = point.x; end.z = point.z; end.y = W.heightAt(point.x, point.z);
  if (!localClear(rt.army, p, end, true)) return false;
  // 行き先だけが平らでも、途中で柵や隣の折り返しを横切る線は案内しない。
  const dx = point.x - p.x, dz = point.z - p.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.75));
  for (let i = 1; i < steps; i++) {
    end.x = p.x + dx * i / steps; end.z = p.z + dz * i / steps;
    if (!igaRetreatPointAllowed(rt, end)) return false;
  }
  return true;
}
// 陣の小屋や焚き火の当たりは、塀の検査だけでは分からない。
// 準備時に作った角を使い、壁へ進んで押し戻される前に外側へ回る。
function campCross(a, b, box) {
  // 線の両端が同じ外側なら、割り算をせず通れると分かる。
  if ((a.x <= box.x0 + 0.4 && b.x <= box.x0 + 0.4) ||
      (a.x >= box.x1 - 0.4 && b.x >= box.x1 - 0.4) ||
      (a.z <= box.z0 + 0.4 && b.z <= box.z0 + 0.4) ||
      (a.z >= box.z1 - 0.4 && b.z >= box.z1 - 0.4)) return false;
  // 12/01 K738 stall_kick 係 Mac：key + '0' の字を呼ぶ度に作らないよう、x・z の順に同じ計算を書き下す（同じ答え）
  let lo = 0, hi = 1;
  for (let k = 0; k < 2; k++) {
    const ak = k ? a.z : a.x, d = (k ? b.z : b.x) - ak;
    const min = (k ? box.z0 : box.x0) + 0.4, max = (k ? box.z1 : box.x1) - 0.4;
    if (Math.abs(d) < 1e-8) { if (ak <= min || ak >= max) return false; }
    else {
      const t0 = (min - ak) / d, t1 = (max - ak) / d;
      lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      if (lo >= hi) return false;
    }
  }
  return hi > 0 && lo < 1;
}
// 11/22 03:55 UTC 伊賀の持ち主（K564 重さ・frame_prof 95秒の夜討ち：igaCampWay＋campCross が一コマ約1.5ms＝SOLIDS の z>10 の箱が 1416 あり、
//   兵が持ち場を選び直すたび全部と線を比べていた）→ 六m の升目に箱を入れ、線の囲みに掛かる升の箱だけを、元の番号の順で比べる（選ぶ角は前と同じ）
const CAMP_CELL = 6;
function campGrid(boxes) {
  if (boxes.grid) return boxes.grid;
  const map = new Map();
  boxes.forEach((b, i) => {
    b._i = i;
    for (let ix = Math.floor(b.x0 / CAMP_CELL); ix <= Math.floor(b.x1 / CAMP_CELL); ix++)
      for (let iz = Math.floor(b.z0 / CAMP_CELL); iz <= Math.floor(b.z1 / CAMP_CELL); iz++) {
        const k = (ix + 2048) * 4096 + iz + 2048;
        let l = map.get(k); if (!l) map.set(k, l = []); l.push(b);
      }
  });
  return (boxes.grid = { map, stamp: 0 });
}
const CAMP_EMPTY = [];
// 線 a→b の囲みに掛かる箱（番号の順）。out は呼ぶ所ごとに別の入れ物を渡す。
function campNear(boxes, a, b, out) {
  const G = campGrid(boxes), st = ++G.stamp;
  out.length = 0;
  const x0 = Math.floor(Math.min(a.x, b.x) / CAMP_CELL), x1 = Math.floor(Math.max(a.x, b.x) / CAMP_CELL);
  const z0 = Math.floor(Math.min(a.z, b.z) / CAMP_CELL), z1 = Math.floor(Math.max(a.z, b.z) / CAMP_CELL);
  // 11/28 クラウド 伊賀の一時間の持ち主（K564：frame_prof 携帯の見なし 100秒の夜討ちから40コマで campNear が110ms＝一コマ2.7ms。
  //   遠い持ち場への斜めの線は囲みの升が数十になり、線の通らない升の箱まで集めて並べ替えていた）：
  //   升の列ごとに線の通る z の幅（前後半m の余裕）だけを見る。線と交わる箱は必ずその升に入るので、選ぶ箱と順は前と同じ。
  const dx = b.x - a.x, dz = b.z - a.z;
  for (let ix = x0; ix <= x1; ix++) {
    let lz0 = z0, lz1 = z1;
    if (x1 > x0 && Math.abs(dx) > 1e-6) {
      const ta = Math.max(0, Math.min(1, (ix * CAMP_CELL - a.x) / dx)), tb = Math.max(0, Math.min(1, ((ix + 1) * CAMP_CELL - a.x) / dx));
      const za = a.z + dz * ta, zb = a.z + dz * tb;
      lz0 = Math.max(z0, Math.floor((Math.min(za, zb) - 0.5) / CAMP_CELL)); lz1 = Math.min(z1, Math.floor((Math.max(za, zb) + 0.5) / CAMP_CELL));
    }
    for (let iz = lz0; iz <= lz1; iz++) {
      const l = G.map.get((ix + 2048) * 4096 + iz + 2048);
      if (l) for (const box of l) if (box._st !== st) { box._st = st; out.push(box); }
    }
  }
  if (out.length > 1) out.sort((p, q) => p._i - q._i);
  return out;
}
function campAt(boxes, x, z) { return campGrid(boxes).map.get((Math.floor(x / CAMP_CELL) + 2048) * 4096 + Math.floor(z / CAMP_CELL) + 2048) || CAMP_EMPTY; }
// 通れるかだけを見る時は、箱を集めて並べ替えず、線の通る升で交わる箱が一つ見つかった所で返す（答えは前と同じ）。
function campBlocked(boxes, a, b) {
  const G = campGrid(boxes);
  const x0 = Math.floor(Math.min(a.x, b.x) / CAMP_CELL), x1 = Math.floor(Math.max(a.x, b.x) / CAMP_CELL);
  const z0 = Math.floor(Math.min(a.z, b.z) / CAMP_CELL), z1 = Math.floor(Math.max(a.z, b.z) / CAMP_CELL);
  const dx = b.x - a.x, dz = b.z - a.z;
  for (let ix = x0; ix <= x1; ix++) {
    let lz0 = z0, lz1 = z1;
    if (x1 > x0 && Math.abs(dx) > 1e-6) {
      const ta = Math.max(0, Math.min(1, (ix * CAMP_CELL - a.x) / dx)), tb = Math.max(0, Math.min(1, ((ix + 1) * CAMP_CELL - a.x) / dx));
      const za = a.z + dz * ta, zb = a.z + dz * tb;
      lz0 = Math.max(z0, Math.floor((Math.min(za, zb) - 0.5) / CAMP_CELL)); lz1 = Math.min(z1, Math.floor((Math.max(za, zb) + 0.5) / CAMP_CELL));
    }
    for (let iz = lz0; iz <= lz1; iz++) {
      const l = G.map.get((ix + 2048) * 4096 + iz + 2048);
      if (l) for (const box of l) if (campCross(a, b, box)) return true;
    }
  }
  return false;
}
const CAMP_N0 = [], CAMP_N1 = [];
const SJ0102KD2 = !/[?&]sj0102kd2=0(&|$)/.test(globalThis.location?.search || '');
const SJ0102KADO = !/[?&]sj0102kado=0(&|$)/.test(globalThis.location?.search || '');
function igaCampWay(army, u, goal) {
  const boxes = army.igaCampBoxes;
  if (!boxes || u.pos.z < 10) return goal;
  // 11/21 クラウド 伊賀の持ち主（K564 重さ・frame_prof 40秒：igaCampWay と campCross が一コマの一割強）：
  //   陣の小屋の全部を囲む外枠を一度だけ作り、今の所と行き先を結ぶ線の箱が外枠に掛からない兵は、小屋を一つずつ調べずにそのまま返す。
  const bb = boxes.bb || (boxes.bb = boxes.reduce((o, s) => { o.x0 = Math.min(o.x0, s.x0); o.x1 = Math.max(o.x1, s.x1); o.z0 = Math.min(o.z0, s.z0); o.z1 = Math.max(o.z1, s.z1); return o; }, { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }));
  if (!u._igaCampWay?.active && (Math.max(u.pos.x, goal.x) <= bb.x0 || Math.min(u.pos.x, goal.x) >= bb.x1 || Math.max(u.pos.z, goal.z) <= bb.z0 || Math.min(u.pos.z, goal.z) >= bb.z1)) return goal;
  const q = u._igaCampWay || (u._igaCampWay = { x: 0, z: 0, gx: 0, gz: 0, active: false, t: -1, next: null, end: { x: 0, z: 0 }, botRadius: 0.35 });
  // 兵の持ち場が小屋の中なら、今いる側の外縁へ寄せる。消火の中心印はそのまま使う。
  // 11/21 クラウド 伊賀の持ち主（K564 重さ・frame_prof 400秒：この輪と下の選び直しが一コマ約1.2ms）：持ち場が外枠の外なら小屋を一つずつ見ない。
  const goalInBB = goal.x > bb.x0 && goal.x < bb.x1 && goal.z > bb.z0 && goal.z < bb.z1;
  // 升の箱は番号の順。寄せた先が別の升に入っても、前の番号より後の箱を同じ順で見る。
  if (!u.isPlayer && goalInBB) for (let last = -1; ;) {
    let box = null;
    for (const b of campAt(boxes, goal.x, goal.z)) if (b._i > last && !(goal.x <= b.x0 || goal.x >= b.x1 || goal.z <= b.z0 || goal.z >= b.z1)) { box = b; break; }
    if (!box) break;
    last = box._i;
    const end = q.end; end.x = goal.x; end.z = goal.z;
    const left = Math.hypot(u.pos.x - box.x0, u.pos.z - goal.z), right = Math.hypot(u.pos.x - box.x1, u.pos.z - goal.z);
    const south = Math.hypot(u.pos.x - goal.x, u.pos.z - box.z0), north = Math.hypot(u.pos.x - goal.x, u.pos.z - box.z1);
    const nearest = Math.min(left, right, south, north);
    if (nearest === left) end.x = box.x0; else if (nearest === right) end.x = box.x1;
    else if (nearest === south) end.z = box.z0; else end.z = box.z1;
    goal = end;
  }
  const sameGoal = Math.hypot(goal.x - q.gx, goal.z - q.gz) < 0.75;
  // 古い角へ戻り続けたり、別の小屋に阻まれたまま待ったりしない。
  if (q.active && !(q.checkAt > army.time)) {
    if (Math.hypot(u.pos.x - (q.px ?? u.pos.x), u.pos.z - (q.pz ?? u.pos.z)) < 0.3) {
      q.active = false;
      // 1/02 07:40 UTC クラウド伊賀の持ち主（act bot 0643・0612-3：退きの段で陣の口 (3,12) の小屋を回る角に本人と蒲生の手が止まり、
      //   一秒半で角を捨てても、選び直しで同じ角をまた選んで九百秒止まった）：止まった角は八秒の間選ばない。他の角が無ければ行き先へ直に歩く
      //   （当たりは solidAt が壁沿いに滑らせる）。止まった時だけ効く・?sj0102kado=0 で前
      if (SJ0102KADO) { const bad = q.bad || (q.bad = { x: 0, z: 0 }); bad.x = q.x; bad.z = q.z; q.badUntil = army.time + 8; }
    }
    q.px = u.pos.x; q.pz = u.pos.z; q.checkAt = army.time + 1.5;
  }
  // 一つ目の角に着いたら、覚えておいた二つ目へ進む。同じ角を選び直さない。
  if (q.active && sameGoal && q.next && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) <= 0.8) {
    q.x = q.next.x; q.z = q.next.z; q.next = null;
  }
  if (q.active && sameGoal && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8) return q;
  // 11/22 クラウド 伊賀の持ち主（K564 重さ・frame_prof 420秒：角を回っている兵の動く持ち場で、下の小屋の輪を一コマごとに選び直していた）：
  //   回っている最中も、0.35 秒のうち持ち場が二歩半までのずれなら今の角のまま進む。
  if (q.active && q.t > army.time && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 2.5 && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8) return q;
  // 動く持ち場（隊の並び・追う敵）は一コマごとに一歩ずれる。小屋に掛からなかった線は 0.35 秒のうち二歩半までは選び直さない（当たりは solidAt が受ける）。
  if (!q.active && q.t > army.time && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 2.5) return goal;
  q.active = false; q.next = null; q.t = army.time + 0.35; q.gx = goal.x; q.gz = goal.z;
  for (const box of campNear(boxes, u.pos, goal, CAMP_N0)) {
    // 消火の印は小屋の中心。外から水が届くので、中心を囲む角へは誘導しない。
    if (goal.x > box.x0 && goal.x < box.x1 && goal.z > box.z0 && goal.z < box.z1) continue;
    if (!campCross(u.pos, goal, box)) continue;
    // 壁の外でも、体の余裕を含む帯の中から歩き始めることがある。
    if (u.pos.x > box.x0 && u.pos.x < box.x1 && u.pos.z > box.z0 && u.pos.z < box.z1) {
      const left = u.pos.x - box.x0, right = box.x1 - u.pos.x, south = u.pos.z - box.z0, north = box.z1 - u.pos.z;
      const nearest = Math.min(left, right, south, north);
      q.x = u.pos.x; q.z = u.pos.z;
      // 1/02 13:55 UTC クラウド伊賀の持ち主（act bot 1348 携帯：本人が陣の口の小屋の帯の中 (3.3,11.9) に立ち、抜け出す点が帯の縁 (4,11.9)＝〇・七m 先で、
      //   bot は一m 内で足を止めるので 796秒まで止まった）：抜け出す点を縁の外へ一・二m 出す（?sj0102kd2=0 で前）
      const out = SJ0102KD2 ? 1.2 : 0;
      if (nearest === left) q.x = box.x0 - out; else if (nearest === right) q.x = box.x1 + out;
      else if (nearest === south) q.z = box.z0 - out; else q.z = box.z1 + out;
      q.active = true; return q;
    }
    // 角同士の通行と距離は準備時に済ませる。動く両端だけ四本ずつ調べる。
    let exits = 0;
    for (let j = 0; j < 4; j++) {
      if (!campBlocked(boxes, box.corners[j], goal, CAMP_N1)) exits |= 1 << j;
    }
    let best = Infinity, first = null, second = null;
    for (let i = 0; i < 4; i++) {
      const a = box.corners[i];
      if (q.badUntil > army.time && Math.hypot(a.x - q.bad.x, a.z - q.bad.z) < 0.5) continue;
      if (campBlocked(boxes, u.pos, a, CAMP_N1)) continue;
      const start = Math.hypot(a.x - u.pos.x, a.z - u.pos.z);
      for (let j = 0; j < 4; j++) {
        const b = box.corners[j];
        if (!(exits & (1 << j)) || !box.links[i * 4 + j]) continue;
        if (j !== i && q.badUntil > army.time && Math.hypot(b.x - q.bad.x, b.z - q.bad.z) < 0.5) continue;
        const length = start + box.lengths[i * 4 + j] + Math.hypot(goal.x - b.x, goal.z - b.z);
        if (length < best) { best = length; first = a; second = b; }
      }
    }
    if (first) {
      // 既に着いた角を経由点にせず、出口側の角へ歩く。
      const atFirst = Math.hypot(first.x - u.pos.x, first.z - u.pos.z) <= 0.8;
      // 1/02 13:45 UTC クラウド伊賀の持ち主（act bot PC 1329-2：退きの段で本人が陣の口の小屋の角 (4,12) から〇・七m に立ち、印も同じ角のまま 900秒止まった）：
      //   着いた角からそのまま行き先へ抜けられる時（出口の角＝同じ角）は、同じ角をまた指さず行き先を返す（?sj0102kd2=0 で前）
      if (SJ0102KD2 && atFirst && second === first) { q.active = false; return goal; }
      const point = atFirst ? second : first;
      q.x = point.x; q.z = point.z; q.next = !atFirst && second !== first ? second : null;
      q.active = true; return q;
    }
  }
  return goal;
}
function igaCombatSpace(army, u) {
  const p = u.pos;
  // 押し合いで切岸へ出た近接兵は、追撃をやめて同じ段の道へ戻る。
  // 麓の迎撃・土橋の平場・曲輪の射手の持ち場は変えない。
  if (p.z < 12 && p.z > -42 && Math.abs(p.x) < 30 && u.type !== 'bow' && u.type !== 'gun' && !u.group?.ambush) {
    const bank = u._igaBank || (u._igaBank = { x: 0, z: 0, d: 0, t: 0 });
    if (bank.t <= army.time) {
      roadPoint(p, bank); bank.t = army.time + 0.35;
      // 道の縁を往復して攻撃を再開せず、踏み面まで戻ってから構える。
      // 同じ高さの縁でも戻す。高低差を待つと、先に後続が重なって切岸へ押し出す。
      bank.returning = bank.d < 16 && (bank.returning ? bank.d > 1 : bank.d > 2.2);
    }
    if (bank.returning && Math.hypot(bank.x - p.x, bank.z - p.z) > 0.6) {
      // 踏み面の縁で既に届く相手への攻撃まで毎コマ取り消すと、
      // 道へ戻る押し合いだけが続く。切岸へ出た者は従来どおり戻す。
      // 11/18 iga-owner-1118g（act bot 0733：212秒 山道の伊賀衆の侍が本人のすぐそばで狙い無しのまま六秒立つ）：
      //   縁へ押された兵に狙いが無くても、同じ段の三歩半内の本人は相手に取る（道へ戻る歩みだけで立ち尽くさない）。
      const me = army.playerUnit;
      if (!u.target && me && igaReady(me) && me.team !== u.team && Math.abs(me.pos.y - p.y) < 1.5 &&
          Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < 3.5 && !army.wallBetween(p, -1, me.pos)) { u.target = me; u.aiT = 0; }
      const foe = u.target;
      const inReach = bank.d <= 2.8 && foe && foe.pos && igaReady(foe) && foe.team !== u.team &&
        Math.abs(foe.pos.y - p.y) < 1.5 && Math.hypot(foe.pos.x - p.x, foe.pos.z - p.z) < 3.5 &&
        !army.wallBetween(p, -1, foe.pos);
      if (!inReach) return bank;
    }
  }
  // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0741 の74秒 raid：陣の口から寄せる伊賀衆の足軽が道順（path）のまま本人のすぐそばで六秒立つ★）：
  //   寄せ口へ歩く途中でも、同じ高さの三歩半内の本人は相手に取る（道順・隊形・数は変えない）。
  if (!u.target && u.group?.igaSent && u.group.order === 'path' && !u.fleeing && u.type !== 'bow' && u.type !== 'gun') {
    const me = army.playerUnit;
    if (me && igaReady(me) && me.team !== u.team && Math.abs(me.pos.y - p.y) < 1.5 &&
        Math.abs(me.pos.x - p.x) < 3.5 && Math.abs(me.pos.z - p.z) < 3.5 &&
        Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < 3.5 && !army.wallBetween(p, -1, me.pos)) { u.target = me; u.aiT = 0; }
  }
  // 12/23 クラウド伊賀の持ち主（act bot 0659 の216秒★）：崩れて退く登りの道の伊賀衆も、同じ高さの三歩半内で追いすがる本人には振り返って斬りかかる（退く道・数は変えない）
  // 12/24 12:40 UTC 同（act bot --mobile 1207 の240秒★：退く組の侍が本人の四m で六秒なにもしない＝三歩半の輪の外）：輪を五m・高さの差二m に広げる。?k1224igarb=0 で前
  if (!K1223IGARB_OFF && !u.target && u.group?.igaRoadBroke && u.group.order === 'retreat' && !u.fleeing && u.type !== 'bow' && u.type !== 'gun') {
    const me = army.playerUnit, wide = !K1224IGARB_OFF;
    if (me && igaReady(me) && me.team !== u.team && Math.abs(me.pos.y - p.y) < (wide ? 2 : 1.5) &&
        Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < (wide ? 5 : 3.5) && !army.wallBetween(p, -1, me.pos)) { u.target = me; u.aiT = 0; }
  }
  const post = u.group?.igaRaidPost;
  // 守る輪は十六メートル。輪の内の本人から敵を引き戻さず、外へ退いた本人は追わせない。
  if (post && !u.fleeing && !u.group.routed && !u.woundOut) {
    if (army.playerUnit && Math.hypot(army.playerUnit.pos.x - post.x, army.playerUnit.pos.z - post.z) > 16) {
      // 戻り先だけ返すと、次の索敵で指定目標を取り直し、陣と本人の間を往復する。
      // 陣外への追撃命令も解き、陣口に残る味方の兵とは引き続き戦わせる。
      if (u.group.focus === army.playerUnit) {
        u.group.focus = null;
        if (u.group.order === 'attack') u.group.order = 'hold';
      }
      if (u.target?.isPlayer) { u.target = null; u.moveTo = null; }
      if (u.atk?.target?.isPlayer) u.atk = null;
      if (u.swing?.target?.isPlayer) u.swing = null;
      if (u.bind?.o?.isPlayer) u.bind = null;
    }
    if (u.group.order === 'hold' && Math.hypot(p.x - post.x, p.z - post.z) > 18) return post;
  }
  // 夜討ちは二人まで本人へ寄せ、後続は味方の兵と戦う。山道の人数は変えない。
  const player = army.playerUnit, front = army.igaFront;
  const limit = army.igaRaidFrontUntil > army.time ? army.igaRaidRecovering ? 1 : 2 : 5;
  if (front && player?.alive && u.team !== player.team && !u.noTarget && !u.group?.retreatOnly &&
      !((u.type === 'gun' || u.type === 'bow') && !u.sidearm) && !u.fleeing && !u.group?.routed && !u.group?.ambush) {
    if (army.igaFrontAt !== army.time) {
      army.igaFrontAt = army.time; front.length = 0;
      for (const o of army.units) {
        if (!igaReady(o) || o.downed || o.team === player.team || o.isStruct || o.group?.ambush || o.group?.routed) continue;
        // 味方と組み合う兵や、壁・段差の向こうの兵で本人への二人枠を埋めない。
        if (o.target?.alive && o.target !== player && !o.target.fleeing && !o.target.woundOut && !o.target.noTarget &&
            o.atk?.target !== player && o.swing?.target !== player && o.bind?.o !== player) continue;
        o._igaPlayerD = Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z);
        if (o._igaPlayerD > 14 || o.group?.retreatOnly || ((o.type === 'gun' || o.type === 'bow') && !o.sidearm)) continue;
        if (Math.abs(o.pos.y - player.pos.y) > 3 || army.wallBetween(o.pos, -1, player.pos)) continue;
        let i = 0;
        while (i < front.length && front[i]._igaPlayerD <= o._igaPlayerD) i++;
        if (i < limit) {
          const end = Math.min(limit - 1, front.length);
          for (let j = end; j > i; j--) front[j] = front[j - 1];
          front[i] = o;
        }
      }
    }
    const dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d < 12 && !front.includes(u) && (d < 8 || u.target === player || u.atk?.target === player)) {
      // 味方を狙う後続も本人の肩を囲まない。まず一歩離れ、その後で別の味方と組み合う。
      if (d < 3.5) {
        const q = u._igaWait || (u._igaWait = { x: 0, z: 0 });
        const a = d > 0.1 ? Math.atan2(dx, dz) : u.heading;
        q.x = player.pos.x + Math.sin(a) * 4.5; q.z = player.pos.z + Math.cos(a) * 4.5;
        return q;
      }
      // 本人へ届かぬ後続は、近くの足軽と槍を合わせる。味方を狙う斬撃は取り消さない。
      if (u.target?.alive && u.target.team === player.team && u.target !== player &&
          !u.target.fleeing && !u.target.woundOut && !u.target.noTarget) {
        // 狙いを変えた直後にも、本人へ向けた古い横槍を残さない。
        if (u.atk?.target === player) u.atk = null;
        if (u.swing?.target === player) u.swing = null;
        if (u.bind?.o === player) u.bind = null;
        return null;
      }
      let foe = null, near = 8;
      for (const o of army.units) {
        if (!o.alive || o.team !== player.team || o === player || o.fleeing || o.woundOut || o.noTarget || o.isStruct || o.group?.civ) continue;
        const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z);
        if (d < near && Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z) >= 4 &&
            Math.abs(o.pos.y - p.y) < 3 && !army.wallBetween(p, -1, o.pos)) { foe = o; near = d; }
      }
      if (foe) {
        u.target = foe; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null;
        return null;
      }
      const q = u._igaWait || (u._igaWait = { x: 0, z: 0 });
      const a = d > 0.1 ? Math.atan2(dx, dz) : u.heading;
      q.x = player.pos.x + Math.sin(a) * 9; q.z = player.pos.z + Math.cos(a) * 9;
      return q;
    }
  }
  return null;
}
function igaWay(army, u, goal) {
  const p = u.pos;
  // 本人を囲まないための待ち位置も、坂では同じ段の道に置く。
  // 陣だけの迂回で返すと、山道の兵が九歩先の切岸へ直進してしまう。
  if (goal === u._igaWait && p.z < 12 && p.z > -42 && Math.abs(p.x) < 30) {
    const wait = u._igaWaitRoad || (u._igaWaitRoad = { x: 0, z: 0, y: 0 });
    goal.y = p.y;
    roadPoint(goal, wait); wait.y = army.world.heightAt(wait.x, wait.z);
    goal = wait;
  }
  // 陣内では縦隊の途中の点が小屋の中へ投影されることがある。
  // その点の壁際へ寄せ続けず、本来の持ち場まで小屋の外を回る。
  // 持ち場が坂へ進んでも、陣内の兵を手前の投影点へ戻さない。
  // 陣を出るまでは坂の入口へ進み、山道に入ってから共通の折れ目をたどる。
  if (goal === u._columnWay && p.z > 12) {
    const slot = u.group.slotPos(u.slot, u.group.initial,
      u._igaCampSlot || (u._igaCampSlot = { x: 0, z: 0 }));
    if (slot.z > 12) goal = slot;
    // 入口の手前で歩みが止まっても、同じ点へ戻し続けない。
    // 共通の縦隊が角を通過したとみなす距離に入ったら、次の折れ目へ進む。
    else if (Math.hypot(p.x - ROAD[0][0], p.z - ROAD[0][1]) > 1.5) {
      slot.x = ROAD[0][0]; slot.z = ROAD[0][1]; goal = slot;
    }
  }
  const campGoal = igaCampWay(army, u, goal);
  if (campGoal !== goal) return campGoal;
  // 道沿いに求めた二列の歩き先を、全員同じ折れ目へ集め直さない。
  if (goal === u._columnWay) return goal;
  // 陣の中の迎撃や、東西の林の兵には山道の行軍を強いない。
  if (Math.min(p.z, goal.z) > 12 || Math.max(Math.abs(p.x), Math.abs(goal.x)) > 32) return goal;
  // 折り返しでは真上の敵も平面で三メートル以内になる。近さだけで道の迂回を外さない。
  const d = Math.hypot(goal.x - p.x, goal.z - p.z);
  if (!(p.z < 12 && p.z > -42) && d < 3 && Math.abs(army.world.heightAt(goal.x, goal.z) - p.y) < 1.2 &&
      localClear(army, p, goal, true)) return goal;
  return igaRoadWay(army, u, goal);
}
function igaRoadWay(army, u, goal) {
  const p = u.pos;
  const q = u._igaWay || (u._igaWay = { x: 0, z: 0, t: -1, gx: 0, gz: 0, active: false, from: {}, to: {}, botRadius: 0.35 });
  if (q.t > army.time && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 2 &&
      (!q.active || Math.hypot(q.x - p.x, q.z - p.z) > 1)) return q.active ? q : goal;
  q.t = army.time + 0.35; q.gx = goal.x; q.gz = goal.z; q.active = false;
  roadPoint(p, q.from); roadPoint(goal, q.to);
  // 麓の陣は道の南端から二十八歩離れている。行き先の遠さだけで迂回を外すと、
  // 帰陣の印も味方も九十九折りを横切り、切岸で止まる。南端までは道を戻る。
  const toCamp = q.to.s === 0 && goal.z >= ROAD[0][1];
  if (q.from.d > 20 || q.to.d > 20 && !toCamp) return goal;
  // 同じ段の踏み面では各自の持ち場へ進む。角へ集中して互いを切岸へ押さない。
  if (Math.floor(q.from.s) === Math.floor(q.to.s) && q.from.d <= 2.2 && q.to.d <= 2.2 &&
      localClear(army, p, goal, true)) return goal;
  q.active = true;
  if (q.from.d > 2.8) { q.x = q.from.x; q.z = q.from.z; return q; }
  const forward = q.to.s > q.from.s;
  let i = forward ? Math.floor(q.from.s) + 1 : Math.ceil(q.from.s) - 1;
  if (i >= 0 && i < ROAD.length && Math.hypot(ROAD[i][0] - p.x, ROAD[i][1] - p.z) < 0.85) i += forward ? 1 : -1;
  if (i < 0 || i >= ROAD.length || (forward ? i > q.to.s : i < q.to.s)) {
    q.active = false; return goal;
  }
  q.x = ROAD[i][0]; q.z = ROAD[i][1];
  return q;
}

function igaFleeWay(army, u, goal) {
  const path = u.group?.igaRetreat;
  if (!path?.length) return goal;
  const q = u._igaFlee || (u._igaFlee = { x: 0, z: 0, i: 0 });
  // 下知で退き道が替わったら、前の道の通過位置を持ち越さない。
  if (q.path !== path) { q.path = path; q.i = 0; }
  if (q.i >= path.length) return goal;
  while (q.i < path.length && Math.hypot(u.pos.x - path[q.i][0], u.pos.z - path[q.i][1]) < 2) q.i++;
  if (q.i >= path.length) return goal;
  q.x = path[q.i][0]; q.z = path[q.i][1];
  return q;
}

// 土橋の直線距離へ向かわせず、兵と同じ九十九折りの次の口を案内する。
function igaBridgeWay(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  // 土橋の持ち場へ届いたら折れ目の案内を終える。横へ避けても坂へ引き戻さない。
  const atBridge = Math.hypot(p.x - F.bridge.x, p.z - F.bridge.z) <= 12 &&
    Math.abs(p.y - rt.world.heightAt(F.bridge.x, F.bridge.z)) < 3;
  // 通った角を覚える。折れ目で上下の道が同じ近さになっても、前の角へ戻さない。
  roadPoint(p, F.bridgeRoad);
  const last = BRIDGE_ROAD_INDEX;
  let i = F.bridgeWayIndex;
  // 押し合いで下の踏み面へ落ちた時は、通過済みの角の記憶を戻す。
  // 上段の角を指し続けると切岸を登れず、土橋へ着かないまま刻限になる。
  // 同じ高さの角では戻さず、今いる道から次の折れ目を登り直す。
  // 11/18 K358（act bot が角 (24,3) の上に九百秒立った：角を通った直後は道の上の位置が角の少し手前（s＝0.98 など）になり、
  //   「下段へ落ちた」と取り違えて角を一つ戻し、次の角と行き来した）。一つ前の区間の半ばより下に居る時だけ戻す
  if (!atBridge && F.bridgeRoad.d < 2.8 && F.bridgeRoad.s < i - 1.5 &&
      rt.world.heightAt(APPROACH[i][0], APPROACH[i][1]) - p.y > 4) {
    i = Math.min(last, Math.floor(F.bridgeRoad.s) + 1);
  }
  if (F.bridgeRoad.d < 2.8 && F.bridgeRoad.s > i) i = Math.min(last, Math.floor(F.bridgeRoad.s) + 1);
  // 帰陣と同じ余裕で角を通す。柵や味方に押されて角の手前に残っても進める。
  while (i < last && Math.hypot(p.x - APPROACH[i][0], p.z - APPROACH[i][1]) < 6 &&
      Math.abs(p.y - rt.world.heightAt(APPROACH[i][0], APPROACH[i][1])) < 2) i++;
  // 11/18 クラウド kaito2（K365・全戦の一枚表）：折れ目 (24,3) の横三歩で高さが二歩以上違う所（23,5・高さ10）に立ったまま角を通った事にならず、
  //   九百秒動かず時切れ（act bot 4回とも）。角の横三歩に六秒いたら、高さが違っても次の角へ進める
  // 朝の登りと同じく、近い折れ目で足止めされた時は高さを確かめて先へ案内する。
  if (i < last && Math.hypot(p.x - APPROACH[i][0], p.z - APPROACH[i][1]) < 10 &&
      Math.abs(p.y - rt.world.heightAt(APPROACH[i][0], APPROACH[i][1])) < 4) {
    if (F.wayNearI !== i) { F.wayNearI = i; F.wayNearT = rt.t; }
    else if (rt.t - F.wayNearT > 2) { i++; F.wayNearI = null; }
  } else F.wayNearI = null;
  // 11/22 11:40 クラウド 伊賀の持ち主（K582：中学生 bot --mobile 1130-2 の342秒 gate、坂の角 (-20,-6) の九m 横を西へ通り過ぎ、
  //   角は四秒の居残りに足りず次の角へ移らず、印に着いても六秒何も起きない★★）：同じ高さ（差四歩内）で十一歩内まで来て、
  //   一つ前の角から見て角の九割より先まで歩いていれば通ったと数える（居残りの待ちも四秒→二秒）。
  if (i > 0 && i < last) {
    const a = APPROACH[i - 1], c = APPROACH[i], vx = c[0] - a[0], vz = c[1] - a[1];
    const along = ((p.x - a[0]) * vx + (p.z - a[1]) * vz) / (vx * vx + vz * vz || 1);
    if (along >= 0.9 && Math.hypot(p.x - c[0], p.z - c[1]) < 11 && Math.abs(p.y - rt.world.heightAt(c[0], c[1])) < 4) { i++; F.wayNearI = null; }
  }
  F.bridgeWayIndex = i;
  F.bridgeWayActive = !atBridge;
  F.bridgeNext.x = atBridge ? F.bridge.x : APPROACH[i][0];
  F.bridgeNext.z = atBridge ? F.bridge.z : APPROACH[i][1];
  return F.bridgeNext;
}

// 備えごとの人数・細かな持ち場は復元値。総勢とは別に本物の兵を増やさない。
// 名の伝わらない持ち場に架空の将を置かず、旗と紋は既存の家の物で示す。
function sonaePlan(name, team, honjin, facing, rows) {
  const sn = Math.sin(facing), cs = Math.cos(facing);
  return { name, team, honjin, facing, sonae: rows.map(([id, role, general, soldiers, x, z, face, flag, mon, count = 0, w = 14, d = 8]) => ({
    id, role, general, soldiers, at: { right: (x - honjin.x) * cs - (z - honjin.z) * sn, front: (x - honjin.x) * sn + (z - honjin.z) * cs },
    facing: face, flag, mon, count, w, d, bindOnly: count === 0,
  })) };
}

// 作るのは準備時の軽い備えだけ。台本の近い兵・前進・退去を優先する。
function buildSonae(...a) { return drainSteps(buildSonaeK(...a)); }
function* buildSonaeK(rt, plans) {
  const hosts = [];
  for (const plan of plans) jinkeiBuild(rt, plan, (s, at) => {
    const h = rt.world.addDistantArmy({ ...at, w: s.w, d: s.d, count: s.count, facing: s.facing,
      team: plan.team, armor: plan.team ? 0x34302a : 0x2a2622, flagTex: flagTexture(s.flag, true, plan.team === 1), mon: s.mon,
      // 陣を守る控えと山腹の守備は徒歩。混成の既定で騎馬を陣内へ出さない。
      flagRate: plan.team ? 0 : 0.15, banners: 0, kind: 'spear', general: s.general === '名は伝わらない' ? undefined : s.general, seed: 15810 + hosts.length });
    // 遠景の兵が近くで省かれても、布だけ残さない。持ち場の幟は竿ごと地面へ立てる。
    for (const side of [-1, 1]) {
      const offset = side * (s.w / 2 + 1);
      rt.scene.add(igaNobori(rt.world, at.x + Math.cos(s.facing) * offset, at.z - Math.sin(s.facing) * offset, s.flag, 5.2));
    }
    h.army.noWake = false;
    h.army.jinkeiGuard = true;
    hosts.push(h);
    return h;
  });
  return hosts;
}

// 信長公記は侵攻の口、伊乱記・伊賀市の城跡資料は蒲生・堀・筒井の囲みを根拠とする。
// 北伊賀の土豪の曲輪別の将名・旗紋は確定せず、丸は見分けるための代用。
// 11/1：南・東・西の遠い囲みの軽い兵は百六十から百十へ（陣口の乱戦と山すその群れを足した分。描く人数を増やさない）。
const IGA_ATTACK = sonaePlan('比自山の囲み', 0, { x: CAMP.x + 24, z: CAMP.z + 56 }, Math.PI, [
  // 11/6 fix1841：四つの備えの和を iga.force の一万二千に合わせる（前は一万五千）。
  ['honjin', '本陣', '堀秀政', 3000, CAMP.x + 24, CAMP.z + 56, Math.PI, 'hori', 'hori'],
  ['niwa', '南の仕寄り', '丹羽の先手', 1000, -70, 70, Math.PI, 'sujikai', 'sujikai', 110, 28, 10],
  ['gamo', '東の包囲陣', '蒲生の手', 4000, 70, -40, -Math.PI / 2, 'oda', 'none', 110, 24, 10],
  ['tsutsui', '長岡山の陣', '筒井順慶', 4000, NAGAOKA.x, NAGAOKA.z, Math.PI * 0.75, 'umebachi', 'umebachi', 110, 24, 10],
]);
const IGA_DEFEND = sonaePlan('曲輪と尾根の守り', 1, SHU, 0, [
  ['shu', '主郭の南辺', '名は伝わらない', 1500, SHU.x - 8, SHU.z, 0, 'maru', 'none', 48, 8, 8],
  ['kita', '北の尾根曲輪', '名は伝わらない', 800, KITA.x, KITA.z, Math.PI, 'maru', 'none', 32, 8, 6],
  ['kitasoto', '北外郭の退き口', '名は伝わらない', 500, KITASOTO.x, KITASOTO.z, Math.PI, 'maru', 'none', 24, 7, 6],
  ['higashi', '東の脇曲輪', '名は伝わらない', 700, HIGASHI.x, HIGASHI.z, Math.PI / 2, 'maru', 'none', 32, 7, 6],
]);

const ODA = { flag: 'oda' };
// 丹羽の実兵・陣・遠景で直違の印をそろえる。旗の細かな仕様は復元。
// 家紋の根拠：二本松市「広報にほんまつ」平成三十年六月号（二頁）。
// https://www.city.nihonmatsu.lg.jp/file/webook/151/pageindices/index2.html
const NIWA = { flag: 'sujikai' };
// 伊賀の地侍と足軽。装いと指物の省略は、両軍を見分けるための復元。
// 夜の霧を白く照らしすぎず、兵の輪郭を読むための月明かりは残す。
// 10/31 月が草地を昼のように照らし、兵だけ黒かった。月と空の返りを少し下げ、兵の面の補光（unitNightScale）で読ませる。
// 11/8 四6：まだ曇りの昼の明るさに見えた。月と空の返りをもう一段下げ、篝火と燃える小屋の明かりで読ませる
const IGA_NIGHT = { ...NIGHT, sky: 0x1c283c, fog: 0x1f2b3c, top: 0x0e1828, sun: 0xa4bbdf, sunI: 0.28, hs: 0x91a5c7, hg: 0x24242a, hI: 0.19, dir: [-0.55, 0.42, 0.72], mount: 0x2a3a52 };
// 12/05 13:40 UTC クラウド 伊賀の持ち主（⑥写真 0829_3：空城の朝、本人の具足が逆光で真っ黒の影）：
//   共通の朝は日が地平の四度で、比自山の尾根と曲輪の土塁の影に本人がまるごと入っていた。伊賀の朝だけ日を十七度ほどへ上げ、空の返りを一割足す（光源の数は同じ）。
const IGA_DAWN = { ...DAWN, dir: [1, 0.34, 0.42], hI: 1.1 };
function igaNight(rt) {
  // 共通の夜の時計を保ち、伊賀だけの色へ替える。光源の数は増やさない。
  applyLook(rt, NIGHT, false);
  const W = rt.world, L = IGA_NIGHT, U = W.skyMat.uniforms;
  W.scene.background.set(L.sky); W.scene.fog.color.set(L.fog);
  W.sun.color.set(L.sun); W.sun.intensity = L.sunI;
  W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hg);
  W.hemi.intensity = W.baseHemi = L.hI;
  W.sunOffset.set(...L.dir).normalize().multiplyScalar(120);
  U.top.value.set(L.top); U.bottom.value.set(L.fog);
  U.sunDir.value.set(...L.dir).normalize(); U.sunCol.value.set(L.sun);
  W.mountMats.forEach((m, k) => m.color.set(L.mount).lerp(W.scene.fog.color, [0.2, 0.4, 0.6][k]));
  W.moon?.position.copy(W.sunOffset).multiplyScalar(3.5);
  W.updateEnv(); W.lookDark = true;
}
// 本の足軽の写真：赤茶の漆胴、紺の小袖、低い円錐の陣笠と首布。形・材質は既存の物を共用する。
// 11/6 fix61：伊賀の国人の足軽は大名の御貸具足の陣笠ではなく鉢巻（織田の足軽と同じ灰の陣笠で見分けがつかなかった。一6・九3）。
// 11/18 クラウド：伊賀衆は藍の野良着に晒しの白い鉢巻（地侍・百姓の籠城。味方の織田の土色・黒い陣笠と形と色で分かれる）
const IGA = { armor: 0x51362d, lace: 0xb5aa8c, cloth: 0x2c4a6e, hat: 'hachimaki', hatColor: 0x57372c, hachi: 0xe4ddcb, doStyle: 'okegawa', flag: null };

// 守備の範囲へ来た敵だけを案内し、林の待機兵や退く兵を追わせない。
function igaMissionEnemy(rt, leader = false) {
  const F = rt.flags, C = F.dp?.on ? F.dp.cur : null, p = rt.player.u.pos;
  const post = F.step === 2 ? F.bridge : C?.s.kind === 'hold' ? C.at : CAMP;
  if (!post) return null;
  const postY = rt.world.heightAt(post.x, post.z), radius = F.step === 2 ? 24 : 34;
  let best = null, distance = Infinity;
  // 12/01 K738 stall_kick 係 Mac：毎コマ呼ぶので巡りを番号読みに（同じ順・同じ答え）
  const us = rt.army.units;
  for (let i = 0; i < us.length; i++) {
    const u = us[i], g = u.group;
    if (u.team !== 1 || !igaReady(u) || u.gone || u.dying || u.isStruct || !g ||
        g.ambush || g.retreatOnly || g.civ || leader && u !== F.igaBoss) continue;
    if (Math.hypot(u.pos.x - post.x, u.pos.z - post.z) > radius ||
        Math.abs(u.pos.y - postY) >= 3) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < distance) { best = u; distance = d; }
  }
  return best;
}

// 地山（曲輪の段・堀切は heightOf が castles/hijiyama.js の縄張りから被せる）。長田丸・朝屋丸は丘の上
function baseTerrain(x, z) {
  let h = 0.5 * Math.sin(x * 0.04 + 0.3) * Math.cos(z * 0.03) + 0.35 * Math.sin(z * 0.07 + x * 0.03);
  h += 22 * gauss(x, z, FORT.x, FORT.z, 5200) + 16 * gauss(x, z, NAGATA.x, NAGATA.z, 8000) + 16 * gauss(x, z, ASAYA.x, ASAYA.z, 8000)
    + 18 * gauss(x, z, NAGAOKA.x, NAGAOKA.z, 6000);
  // 国土地理院の標高：戦場の外の遠い山並みにだけ、実際の起伏を足す（1 が実の 5m）
  // 城域と退去路の外だけに足す。読込時刻で曲輪の床や道の高さが変わらない。
  // 10/28：内側を 450 から 240 へ。450 は標高の格子（実 ±1600m＝ゲーム ±320）の外で、実測が一度も足されていなかった。
  // 長田丸・朝屋丸と人の道（中心から 200 内）は手書きのまま、盆地を囲む実際の山並みだけを陣から見える所へ。
  if (igDem) h += demRelief(igDem, x, z, { xy: 5, cx: 0, cz: 0, inner: 240, fade: 50, scale: 0.18 });
  return h;
}
function castleTerrain(x, z) {
  let h = baseTerrain(x, z) + yamaLift(x, z, LIFT);
  // 道だけを深く削ると、折り返しの中間に数十メートルの壁が残る。
  // 大手の山腹も道と同じ登りにそろえ、外側は広い裾へ戻す。主郭の高さは保つ。
  const edgeX = Math.max(0, Math.abs(x) - 50) / 40;
  const edgeZ = Math.max(0, z - 12, -72 - z) / 18;
  const apron = Math.max(0, 1 - Math.max(edgeX, edgeZ));
  if (apron > 0) {
    const ys = approachLevels();
    let grade = ys[z >= APPROACH[0][1] ? 0 : ys.length - 1];
    for (let i = 1; i < APPROACH.length; i++) {
      const az = APPROACH[i - 1][1], bz = APPROACH[i][1];
      if (z <= az && z >= bz) { grade = ys[i - 1] + (ys[i] - ys[i - 1]) * (az - z) / (az - bz); break; }
    }
    h += (grade - h) * apron * apron * (3 - 2 * apron);
  }
  // 陣の平場から山道を始める。小屋・迎撃線・手当ての場所へ道の切岸を作らない。
  const edge = Math.max(Math.abs(x) - 42, 12 - z, z - 108, 0);
  if (edge >= 22) return h;
  const t = 1 - edge / 22, blend = t * t * (3 - 2 * t);
  const level = baseTerrain(CAMP.x, CAMP.z) + 0.12 * Math.sin(x * 0.09) * Math.sin(z * 0.08);
  return h + (level - h) * blend;
}
const HORI_HEIGHTS = HIJIYAMA_PLAN.hori.map(h => horiboriHeight(h.pts, { depth: h.deep, width: h.w }));
function castleGround(x, z) {
  let h = castleTerrain(x, z);
  for (const dip of HORI_HEIGHTS) h += dip(x, z);
  return h;
}
let CASTLE_HEIGHT = null;
function heightRaw(x, z) {
  if (!CASTLE_HEIGHT) {
    // 南群の標高は不明。長い区画を中央一点の高さへ盛ると、麓に巨大な土壁が立つ。
    // 山腹からの切盛りを三メートル以内にし、区画の輪郭と道の踏み面は保つ。
    const south = k => ['minami', 'minaminishi', 'minamihigashi', 'minamishikaku'].includes(k.id);
    const apron = heightOf({ ...HIJIYAMA_PLAN, continuousEdges: true, kuruwa: HIJIYAMA_PLAN.kuruwa.filter(south) }, castleGround, 24);
    const castle = heightOf({ ...HIJIYAMA_PLAN, kuruwa: HIJIYAMA_PLAN.kuruwa.filter(k => !south(k)) }, castleGround, 3);
    CASTLE_HEIGHT = (px, pz) => {
      const base = castleGround(px, pz), terrace = apron(px, pz, base);
      return castle(px, pz, base + Math.max(-3, Math.min(3, terrace - base)));
    };
  }
  let h = CASTLE_HEIGHT(x, z);
  // 広げた法面を陣の小屋まで押し出さない。麓は迎撃と消火に使う同じ平場へ戻す。
  if (z > -12 && z < 108 && Math.abs(x) < 80) {
    const t = Math.max(0, Math.min(1, (z + 12) / 24));
    const side = Math.max(0, Math.min(1, (80 - Math.abs(x)) / 22));
    const level = baseTerrain(CAMP.x, CAMP.z) + 0.12 * Math.sin(x * 0.09) * Math.sin(z * 0.08);
    h += (level - h) * t * t * (3 - 2 * t) * side * side * (3 - 2 * side);
  }
  return h;
}

// 10/31：時計だけで段を進めない。本人が歩いたか敵を討った後に限る（立っているだけで段が進まないように）
// 史実の順の目標（stages.js の iga の行と同じ字。場所と行い・行き先は固定）。
const IGA_GOALS = ['麓の陣で火消しの組を守り、夜討ちを防げ', '陣の口で、林から出る伊賀衆を防げ',
  '南の土橋へ登り、木戸を破る組を守れ', '麓の陣へ退き、夜討ちを防げ', '空の主郭と北の曲輪を調べよ'];
const IGA_GOAL_STEPS = [1.5, 2, 2.5, 3.5, Infinity];
function igaGoalText(rt, k) {
  // 物見の間は、右上も実際に案内している林・帰陣先を示す。夜討ち前の消火を命じない。
  if (k === 0 && !rt.flags.step) return rt.flags.igOpen?.atWood
    ? '陣の口へ戻り、味方の列に付け'
    : '陣の西の林際で、伊賀衆の気配を探れ';
  return IGA_GOALS[k];
}
// 11/21 クラウド kaito2（K582：act bot 381・396秒 土橋の段で走り込ませた伊賀衆の備が一点に重なって止まる＝寄せた時の本人の居所（坂の途中）に
//   持ち場が残り、本人が土橋へ登った後も狭い坂で押し合って立つ）：土橋の段の間、五秒ごとに、本人から十六m より離れた走り込みの塊の持ち場を本人の手前八m へ移す。兵は足さない。
// 見える近さの重なりを、三歩の内で一歩ずつ広げる（飛ばさない・兵は足さない）
// 11/21 17:35 クラウド kaito2（K582：act --mobile 1730 の261秒 gate (9,-58)『伊賀衆の備 2 二』10人が坂で重なり止まる★★＝一人に一つの席しか試さず、
//   坂の段差で席が外れると動かなかった）：一人ずつ空いた席を順に探し（三歩の内・段差1.2m 内）、足の高さも席の地面に合わせる。
// 11/21 17:50 クラウド kaito2（K582：act --mobile 1743 の341秒 gate (17,-66)『伊賀衆の備 4 二』6人が二十七m 先の相手を持ったまま重なり止まり、
//   「相手を持つ者」に数えられて広げが回らなかった）：斬り合っているのは四m 内に生きた相手がいる者だけと数える。
const igaInMelee = (u) => !!(u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4);
// 11/21 17:55 クラウド kaito2（K582：act --mobile 1748 の326秒 gate (-48,-36)『伊賀衆の備 14 二』6人が広げた三秒後にまた重なる＝二十六m 先の届かない相手へ押し合う）：
//   同じ塊を続けて二度広げたら、今の真ん中を持ち場に構えさせる（届かない相手へ押し続けない・兵は足さない）。
const igaSpreadNear = (rt, us, cx, cz, g) => {
  if (g) {
    g._igaSpreadN = g._igaSpreadT > rt.t - 12 ? (g._igaSpreadN | 0) + 1 : 1; g._igaSpreadT = rt.t;
    // 11/29 01:50 UTC クラウド伊賀の持ち主（K582：act --mobile 0128 の356秒 夜の段『伊賀衆の備 12 一』10人が (19,-21) の切岸の際で hold のまま
    //   広げても九秒で一点に戻り★★＝持ち場の並びが歩ける山道の外へ出て、皆が道の一点へ寄る）：三度続けて広げても戻る敵の組は、
    //   本人の二十五m より遠く斬り合っていなければ、一番近い山道の折れ目から城の北の口へ列で退かせる（兵は消さない・城を明け渡す段と同じ道）。
    const me = rt.player.u.pos;
    // 11/29 02:00 UTC 同（act bot パソコン 0155 の281秒 土橋の段『伊賀衆の備 1 二』10人が (-5,-60) 本人の近くで hold・行き先6m のまま散らしても戻る★★）：
    //   二十五m 内でも、本人との間に塀が無ければ本人へ斬りかからせる（塀があれば上と同じく城へ退く）。
    const near = Math.hypot(cx - me.x, cz - me.z) <= 25;
    if (g._igaSpreadN >= 3 && near && rt.flags.step >= 2 && g.team !== rt.player.u.team && !g.retreatOnly && !us.some(igaInMelee) &&
      rt.player.u.alive && !rt.army.wallBetween?.({ x: cx, y: rt.world.heightAt(cx, cz), z: cz }, -1, me)) {
      g.order = 'attack'; g.focus = rt.player.u; g.anchor = { x: me.x, z: me.z }; g.dest = null; g._igaSpreadN = 0;
      for (const u of us) { u.target = rt.player.u; u.moveTo = null; u.aiT = 0; }
      return;
    }
    if (g._igaSpreadN >= 3 && rt.flags.step >= 2 && g.team !== rt.player.u.team && !g.retreatOnly && !us.some(igaInMelee)) {
      const road = [...APPROACH.slice(0, -1), ...RIDGE];
      let bi = 0, bd = Infinity;
      road.forEach((p, i) => { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d < bd) { bd = d; bi = i; } });
      g.anchor = { x: cx, z: cz };
      igaCastleRetreat(g, road.slice(bi));
      g._igaSpreadN = 0;
      return;
    }
    if (g._igaSpreadN >= 2 && g.order === 'attack') { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.focus = null; for (const u of us) u.target = null; }
    // 11/22 07:40 クラウド 伊賀の持ち主（K582：act --mobile 0730 の276秒 gate (-14,-61)『伊賀衆の備 3 二』10人が hold のまま九m 先の持ち場へ
    //   寄れず重なり止まる★★＝広げても遠い持ち場へ寄り直す）：hold の塊も二度続けて広げたら、今の真ん中を持ち場に組み直す（兵は足さない）。
    // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0746 の341秒 withdraw (-14,-64)『伊賀衆の備 3 二』6人が hold・行き先15m のまま重なり止まる★★
    //   ＝二度目の広げまでに十秒かかり、その間に一点へ戻る）：持ち場が八m より遠い hold の塊は、一度目の広げで今の真ん中を持ち場に組み直す。
    else if (g.order === 'hold' && g.anchor && (g._igaSpreadN >= 2 && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) > 4 ||
      Math.hypot(g.anchor.x - cx, g.anchor.z - cz) > 8)) {
      g.anchor = { x: cx, z: cz }; g._fitAt = 0; if (g._fjR) g._fjR = { ...g._fjR, x: cx, z: cz }; for (const u of us) u.moveTo = null;
    }
    // 11/29 09:00 UTC クラウド 伊賀の持ち主（K582：中学生 bot --mobile 0851 の351秒 gate (-14,-61)『伊賀衆の備 3 二』7人が城へ退く道（path）の途中で
    //   行き先4m のまま重なり止まる★★＝列の頭が坂の上で後列を待ち、後列は切岸の下で頭の持ち場へ押し合う）：退く道の塊も二度続けて広げたら、
    //   列の頭を今の真ん中へ戻して道を歩き直させる（兵は足さない・道順はそのまま）。
    else if (g._igaSpreadN >= 2 && g.order === 'path' && g.path && g.anchor && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) > 2) {
      g.anchor = { x: cx, z: cz }; g._fitAt = 0; g._waitT = 0; for (const u of us) { u.moveTo = null; u.aiT = 0; }
    }
  }
  const W = rt.world, used = new Set();
  us.forEach((u) => {
    if (!us.some((o) => o !== u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6)) return;
    for (let n = 0; n < us.length * 3; n++) {
      if (used.has(n)) continue;
      const a = n * 2.4, r = 0.8 * Math.sqrt(n + 1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = W.heightAt(x, z);
      if (Math.hypot(x - u.pos.x, z - u.pos.z) > 3 || W.walkable?.(x, z) === false || Math.abs(h - u.pos.y) > 1.2) continue;
      if (us.some((o) => o !== u && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.6)) continue;
      used.add(n); u.pos.x = x; u.pos.z = z; u.pos.y = h; u.moveTo = null; break;
    }
  });
};
// 11/22 07:30 クラウド 伊賀の持ち主（K582：歴史好き --mobile 0719 の487秒 gate (48,-65)『伊賀衆の備 12 一』の足軽が号令 attack のまま
//   三十八m 先・塀の向こうの『織田の備 2 一』へ行き先を持って二十秒動かない★）：重ならなくても、十秒（見回り二度）真ん中が一m も動かず、
//   誰も四m 内で斬り合わない attack の塊は、今の真ん中を持ち場に構えさせる（塀へ押し続けない・兵は足さない）。
const igaWallStall = (rt, g, us, cx, cz, k) => {
  const still = k && Math.hypot(cx - k.x, cz - k.z) < 1 && g.order === 'attack' && !us.some(igaInMelee);
  g._igaStillN = still ? (g._igaStillN | 0) + 1 : 0;
  if (g._igaStillN < 2) return;
  g._igaStillN = 0; g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.focus = null; g.dest = null; g._fitAt = 0;
  for (const u of us) { u.target = null; u.moveTo = null; }
};
// 12/13 00:45 UTC クラウド 伊賀の持ち主（act bot --mobile 0033 の366秒 end (50,-28)『織田の備 9 一』14人が move・行き先無のまま十八組重なり止まる★★
//   ＝上の並べ直しは土橋〜空城の段（2〜3.5）の敵の遠い塊だけで、締めの段の味方には回らない）：段に関わらず、行き先も道も無い move の組（本人の組・歩かせ中は除く）が
//   三秒ごとの見回り二度で真ん中が一m も動かず、四m 内で誰も斬り合っていなければ、今の真ん中を持ち場に構えさせる（兵は足さない・?k1213igamv=0 で前）
const K1226IGAWB = !/[?&]k1226igawb=0(&|$)/.test(globalThis.location?.search || '');
const K1213IGAMV_OFF = /[?&]k1213igamv=0(&|$)/.test(globalThis.location?.search || '');
const igaMoveNoDest = (rt) => {
  const F = rt.flags;
  if (rt.over || (F._igaMvAt || 0) > rt.t) return;
  F._igaMvAt = rt.t + 3;
  for (const g of rt.army.groups || []) {
    // 12/19 14:40 UTC クラウド伊賀の持ち主（act bot --mobile 1426 の647秒 inside (48,-32)『織田の備 5 一』9人が move・行き先42m のまま十三組重なり止まる★★
    //   ＝九人中八人が考えを省いた遠くの兵で、行き先を持つ move は上の見回りから外れていた）：八割が遠くの兵の move は、行き先があっても同じく
    //   六秒で四m 内なら今の真ん中を持ち場に構えさせる（兵は足さない・?k1219igamd=0 で前）
    const farMd = !K1219IGAMD_OFF && g.order === 'move' && g.dest && !g.path && g.units?.length &&
      g.units.filter((u) => u.alive && (u.qualityAbstract || u.farSim)).length >= g.units.filter((u) => u.alive).length * 0.8;
    // 12/24 21:00 UTC クラウド伊賀の持ち主（act bot --mobile 2049 の471秒 inside (31,-80)『織田の備 2 二』20人が attack・行き先45m のまま九十一組重なり止まる★★
    //   ＝二十人中十七人が考えを省いた遠くの兵で、attack は上の見回りから外れていた）：味方の attack も、八割が遠くの兵で道を持たなければ
    //   move と同じく六秒で四m 内・斬り合い無しなら今の真ん中を持ち場に構えさせる（兵は足さない・?k1224igaat=0 で前）
    const farAt = !K1224IGAAT_OFF && g.order === 'attack' && g.team === 0 && !g.path && g.units?.length &&
      g.units.filter((u) => u.alive && (u.qualityAbstract || u.farSim)).length >= g.units.filter((u) => u.alive).length * 0.8;
    // 12/26 14:55 UTC クラウド伊賀の持ち主（act bot --mobile 1434 の637秒 inside (24,-124)『織田の備 9 一』二人が move・行き先を持ったまま塀に塞がれ八十秒止まる★
    //   ＝近くの兵で行き先を持つ move は上の見回りから外れ、二人の組は数にも入らなかった）：味方の move で先の兵の行き先との間に塀があれば、二人の組も同じく
    //   六秒で四m 内・斬り合い無しなら今の真ん中を持ち場に構えさせる（塀へ押し続けない・兵は足さない・?k1226igawb=0 で前）
    const u0 = K1226IGAWB && g.order === 'move' && g.dest && !g.onArrive && !farMd && g.team === 0 && g.units?.find((u) => u.alive && !u.gone && u.moveTo);
    const wallMd = !!(u0 && rt.army.wallBetween?.(u0.pos, -1, { x: u0.moveTo.x, y: u0.pos.y, z: u0.moveTo.z }));
    if ((g.order !== 'move' || g.dest && !farMd && !wallMd) && !farAt || g.path || g._k712Walk || g.isPlayerSquad || g === rt.player.group || g.routed || !g.units?.length) { if (g._igaMvC) g._igaMvC = null; continue; }
    const us = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.perch && !u.climb);
    if (us.length < (wallMd ? 2 : 3)) continue;
    let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
    // 12/19 クラウド伊賀の持ち主（act bot --mobile 0349-2 の561秒 inside (-25,5)『丹羽の先手』10人が move・行き先無のまま重なり止まる★★）：
    //   共通の散らしで塊の芯が三秒に一m 余り揺れ、止まったと見なせなかった→芯は初めに見た所に留め、六秒たって四m 内なら止まったと見る（?k1219igamv=0 で前）
    const k = g._igaMvC;
    if (!K1219IGAMV_OFF) {
      if (!k || Math.hypot(cx - k.x, cz - k.z) >= 4) { g._igaMvC = { x: cx, z: cz, t: rt.t }; continue; }
      if (rt.t - k.t < 6 || us.some(igaInMelee)) continue;
    } else {
      g._igaMvC = { x: cx, z: cz };
      if (!k || Math.hypot(cx - k.x, cz - k.z) >= 1 || us.some(igaInMelee)) continue;
    }
    g._igaMvC = null; g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.focus = null; g._fitAt = 0;
    if (farMd || farAt || wallMd) { g.dest = null; g.onArrive = null; }
    for (const u of us) { u.target = null; u.moveTo = null; }
  }
};
// 12/23 クラウド伊賀の持ち主：土橋へ登る段、本人が山道にいて同じ高さの十m 内に斬り合える敵が無い時だけ、一つ上の折り返し（道沿い二十〜八十m 先・
//   本人より六m 以上高い・平らな近さ二十四m 内）で構える山道の伊賀衆を一組、道の折れ目を伝って本人の所まで下ろす（切岸は下りない・兵の数・強さは同じ・五秒に一組まで）
function igaRoadDescend(rt) {
  const F = rt.flags, me = rt.player.u;
  if (!me.alive) return;
  for (const u of rt.army.units) if (u.team !== me.team && !u.isStruct && igaReady(u) && Math.abs(u.pos.y - me.pos.y) < 2.5 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 10) return;
  const pr = F._igaRdP || (F._igaRdP = {}); roadPoint(me.pos, pr);
  if (!(pr.d <= 6)) return;
  let best = null, bd = Infinity;
  for (const g of F.roadGuards || []) {
    if (g.igaStep !== 2 || g.routed || g.retreatOnly || g._igaDown || g.order !== 'hold' && !g.ambush) continue;
    const hr = g.igaHomeRoad; if (hr?.along == null) continue;
    const ahead = hr.along - pr.along;
    if (ahead < 20 || ahead > 80) continue;
    let n = 0, cx = 0, cz = 0, cy = 0;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut) { n++; cx += u.pos.x; cz += u.pos.z; cy += u.pos.y; }
    if (n < 2) continue;
    cx /= n; cz /= n; cy /= n;
    if (Math.hypot(cx - me.pos.x, cz - me.pos.z) > 24 || cy - me.pos.y < 6) continue;
    if (ahead < bd) { bd = ahead; best = g; }
  }
  if (!best) return;
  best._igaDown = true;
  if (!igaAdvance(best, { x: pr.x, z: pr.z })) return;
  best.onArrive = (q) => {
    q.path = null; q.order = 'attack'; q.focus = me;
    q.guard = true; q.guardLeash = 16; q.guardSight = 25; q.aggro = 22;
    q.igaHome = { x: q.anchor.x, z: q.anchor.z }; q.igaHomeRoad = null;
  };
  rt.say('足軽', '上の道から伊賀衆が下りて来るぞ！', 3);
}
const igaChargeFollow = (rt) => {
  const F = rt.flags, me = rt.player.u;
  // 11/21 14:40 クラウド kaito2（K582：せっかち --mobile 1430 の456秒、土橋の段を終えた退きの段（step 3）で城の内の『伊賀衆の備 6 一』6人が
  //   (25,-118) の遠くで attack のまま重なり止まる★★）：遠い塊の並べ直しは退きの段（夜まで）も続ける。走り込みの持ち場は土橋の段だけ動かす。
  // 11/21 17:30 クラウド kaito2（K582：act --mobile 1724 の476秒、退く段（step 2.5＝麓へ退く間）に同じ『伊賀衆の備 6 一』6人が (26,-118) で重なり止まる★★
  //   ＝並べ直しが 2 と 3 だけで、間の 2.5 に回っていなかった）：土橋の段から夜の段まで（2〜3）を切れ目なく回す。
  // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0431 の466秒 inside (33,-11)『伊賀衆の備 12 二』5人が path のまま重なり止まる★★
  //   ＝並べ直しが段3（退き）で止まり、空城の段（3.5）に回っていなかった）：空城の段まで続ける。走り込みの持ち場は今まで通り土橋の段だけ。
  if (F.step < 2 || F.step > 3.5 || F.ending || rt.over) { F._igaFollowOn = false; return; }
  if (F._igaFollowAt > rt.t + 0.1) return;
  F._igaFollowOn = true; F._igaFollowAt = rt.t + 5;
  if (F.step === 2 && !K1223IGARD2_OFF) igaRoadDescend(rt);
  for (const g of rt.army.groups || []) {
    // 11/21 12:55 クラウド kaito2（K582：act/せっかち bot 386・406秒 gate (25,-117)・(56,-99) で、本人から遠い『伊賀衆の備』6人が attack・farSim のまま
    //   一人ずつ別の行き先へ押し合って重なり止まる★★）：本人から四十m より遠く、皆が考えを間引いた遠くの兵で、五秒前から真ん中が一m も動かず半分より重なる塊は、
    //   今の所のまわりの歩ける所（段差1.2m 内）へ一歩あけて並べ直す（見えない遠さ・兵は足さない）。
    if (g._fjR && !g._charge && g.team !== me.team && !g.routed && g.units?.length) {
      const us0 = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.atk && !u.perch && !u.climb);
      // 12/12 クラウド 伊賀の持ち主（act bot --mobile 1335-2 の296秒 withdraw (-52,-76)『伊賀衆の備 14 二』20人が hold のまま十六組重なる★★
      //   ＝ qualityAbstract19・一人だけ描く兵が残り、「皆が遠くの兵」に掛からず並べ直しが回らなかった）：八割が遠くの兵なら、その者だけを並べ直す。
      const us = us0.filter((u) => u.farSim || u.qualityAbstract);
      if (us.length >= 4 && us.length >= us0.length * 0.8) {
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        const far = Math.hypot(cx - me.pos.x, cz - me.pos.z) > 40, k = g._igaFarC;
        // 12/05 05:40 UTC クラウド 伊賀の持ち主（act bot --mobile 0520 の411秒 inside (31,-20)『伊賀衆の備 12 二』8人が北の口へ退く path・行き先57m のまま
        //   重なり止まる★★＝並べ直しても退く道へ寄り直し、段3 の「三十秒進まねば歩き直す」は空城の段（3.5）に回っていない）：空城の朝に
        //   十秒（見回り二度）真ん中が一m も動かない退く塊は、本人から六十m より遠ければ尾根の向こうへ抜けた事にし（段3 と同じ）、近ければ今の所から尾根道を歩き直す。
        // 12/05 09:40 UTC クラウド 伊賀の持ち主（せっかち --mobile 0919 の401秒 withdraw (23,-18)『伊賀衆の備 12 一』9人が hold・行き先78m のまま
        //   並べ直しの五秒後にまた重なり止まる★★＝同じ退く塊が段3（陣を守り城兵の退きを待つ間）で止まっていた）：段3 から同じ手を回す。
        if (F.step >= 3 && g.igaCastleExitZ != null && k && Math.hypot(cx - k.x, cz - k.z) < 1) {
          g._igaExitStillN = (g._igaExitStillN | 0) + 1;
          if (g._igaExitStillN >= 2) {
            g._igaExitStillN = 0;
            if (Math.hypot(cx - me.pos.x, cz - me.pos.z) > 60 && !us.some((u) => igaSeen(rt, u))) { for (const u of us) { u.fleeing = false; rt.army.despawn(u); } g._igaFarC = null; continue; }
            const road = [...APPROACH.slice(0, -1), ...RIDGE];
            let ni = 0, nd = Infinity;
            for (let i = 0; i < road.length; i++) { const d = Math.hypot(road[i][0] - cx, road[i][1] - cz); if (d < nd) { nd = d; ni = i; } }
            g.anchor = { x: cx, z: cz }; g._waitT = 0; igaCastleRetreat(g, road.slice(Math.min(ni + 1, road.length - 1)));
          }
        } else g._igaExitStillN = 0;
        // 12/05 17:55 UTC クラウド 伊賀の持ち主（act bot 1749 の191秒 gate (-24,-70)『伊賀衆の備 1 二』10人が move・行き先無のまま重なり止まる★★
        //   ＝16:40 の直しは二度目の並べ直しを待つので、その前に bot に見つかる）：遠い塊で行き先を失った move は、待たずに今の真ん中を持ち場に構えさせる。
        if (far && g.order === 'move' && !g.dest && !us.some(igaInMelee)) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.focus = null; for (const u of us) { u.target = null; u.moveTo = null; } }
        let close = 0; for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.6) close++;
        // 12/05 20:50 UTC クラウド 伊賀の持ち主（act bot --mobile 2034 の376秒 withdraw (39,-22)『伊賀衆の備 12 二』10人が hold・行き先10種のまま重なり止まる★★・散らし 1秒前
        //   ＝共通の散らし（holdUnstack）が真ん中を動かすので、ここの「五秒前から真ん中が一m 動かない」に掛からず、持ち場へ歩き戻って重なり直した）：
        //   遠い hold の塊は、真ん中が動いていても半分より重なっていれば並べ直す（持ち場の組み直し・六m 先への移しも同じ流れ。兵は足さない）。
        if (far && (k && Math.hypot(cx - k.x, cz - k.z) < 1 || g.order === 'hold' && !us.some(igaInMelee)) && close >= us.length * 0.5) {
          const W = rt.world, ch = W.heightAt(cx, cz); let n = 0;
          for (const u of us) for (; n < us.length * 4; n++) {
            const r = 1.3 * Math.sqrt(n + 0.5), a = n * 2.4, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = W.heightAt(x, z);
            // 11/21 18:05 クラウド kaito2（K582：act --mobile 1757 の353秒、並べ直しで足軽が渦の向こう側の席へ十一m 飛んだ★）：四m より遠い席へは移さない。
            if (W.walkable?.(x, z) === false || Math.abs(h - ch) > 1.2 || Math.hypot(x - u.pos.x, z - u.pos.z) > 4) continue;
            u.pos.x = x; u.pos.z = z; u.pos.y = h; u.moveTo = null; u._farWant = null; n++; break;
          }
          // 12/05 19:50 UTC クラウド 伊賀の持ち主（act bot --mobile 1935 の371秒 withdraw (-28,-56)『伊賀衆の備 3 一』6人が hold・行き先無のまま
          //   並べ直した直後にも四組重なる★★＝急な山腹で段差1.2m 内の席が尽き、残りの兵は動かなかった）：まだ重なる者は、自分の足もとから
          //   一〜二歩半の内で、歩けて段差二m 内・ほかの兵と六十cm 離れた所へ一人ずつずらす（飛ばさない・兵は足さない）。
          for (const u of us) {
            if (!us.some((o) => o !== u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6)) continue;
            for (let q = 0; q < 24; q++) {
              const r = 0.9 + (q >> 3) * 0.75, a = q * 0.785 + (q >> 3) * 0.39, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r, h = W.heightAt(x, z);
              if (W.walkable?.(x, z) === false || Math.abs(h - u.pos.y) > 2 || us.some((o) => o !== u && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.6)) continue;
              u.pos.x = x; u.pos.z = z; u.pos.y = h; u.moveTo = null; u._farWant = null; break;
            }
          }
          // 11/29 08:55 UTC クラウド 伊賀の持ち主（K582：中学生 bot --mobile 0832-2 の451秒 withdraw (-32,-77)『伊賀衆の備 3 一』5人が hold・行き先無のまま
          //   並べ直しの四秒後にまた一点へ重なる★★＝持ち場が山の段差の上にあり、皆が同じ一点へ寄り直す）：十二秒の内に二度並べ直した hold の塊は、
          //   今の真ん中を持ち場に組み直す（近い塊の igaSpreadNear と同じ手・兵は足さない）。
          g._igaFarN = g._igaFarT > rt.t - 12 ? (g._igaFarN | 0) + 1 : 1; g._igaFarT = rt.t;
          // 12/05 16:05 UTC クラウド 伊賀の持ち主（戦略家 bot --mobile 1548 の231秒 gate (10,-66)『伊賀衆の備 4 一』10人が attack・行き先7m のまま
          //   並べ直しの一秒後にまた重なる★★＝遠い attack の塊は hold の組み直しに入らない）：近い塊（igaSpreadNear）と同じく、二度続けて並べ直した
          //   attack の塊は、誰も斬り合っていなければ今の真ん中を持ち場に構えさせる（兵は足さない）。
          // 12/05 16:40 UTC クラウド 伊賀の持ち主（中学生 bot --mobile 1630 の211秒 gate (-48,-62)『伊賀衆の備 1 一』10人が move・行き先無のまま
          //   重なり止まる★★＝行き先を失った move の塊も上の組み直しに入らない）：行き先の無い move の塊も attack と同じく今の真ん中に構えさせる。
          if (g._igaFarN >= 2 && (g.order === 'attack' || g.order === 'move' && !g.dest) && !us.some(igaInMelee)) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.focus = null; g.dest = null; for (const u of us) u.target = null; }
          // 12/05 15:50 UTC クラウド 伊賀の持ち主（act bot --mobile 1529 の216秒 gate (-27,-37)・1538 の296秒 withdraw (-48,-44)『伊賀衆の備 1 一』9人が
          //   hold・行き先6m・並べ直しの三秒後にまた重なる★★＝一度目の並べ直しでは持ち場を動かさず、二度目まで五秒あいて一点へ戻る）：
          //   一度目の並べ直しで今の真ん中を持ち場に組み直す（この見回りは段2〜3.5 だけ・兵は足さない）。
          if (g.order === 'hold' && g.anchor && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) > 2) {
            g.anchor = { x: cx, z: cz }; g._fitAt = 0; if (g._fjR) g._fjR = { ...g._fjR, x: cx, z: cz };
          }
          // 12/05 09:45 UTC クラウド 伊賀の持ち主（act bot --mobile 0931 の351秒 withdraw (59,-68)『伊賀衆の備 12 二』10人が hold・行き先2m のまま
          //   並べ直しの六秒後にまた重なる★★＝持ち場がもう真ん中にあり、上の組み直しが効かない）：二度目は、真ん中から六m 先の歩けて段差の無い所
          //   （城の側を先に）へ持ち場を移す。並びは共通の組み直しに任せる。兵は足さない。
          else if (g._igaFarN >= 2 && g.order === 'hold' && g.anchor) {
            for (let q = 0; q < 8; q++) {
              const a = -Math.PI / 2 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * Math.PI / 4, x = cx + Math.cos(a) * 6, z = cz + Math.sin(a) * 6, h = W.heightAt(x, z);
              if (W.walkable?.(x, z, h) === false || Math.abs(h - ch) > 1.2) continue;
              g.anchor = { x, z }; g._fitAt = 0; if (g._fjR) g._fjR = { ...g._fjR, x, z }; g._igaFarN = 0; break;
            }
          }
        }
        // 11/21 14:40 クラウド kaito2（K582：せっかち --mobile 1430-2 の271秒 gate (12,-45)『伊賀衆の備 2 二』9人が本人の二十三m 先で
        //   attack・行き先8m のまま重なり止まる★★＝見える近さで、遠くの兵でない者が混じり上の並べ直しに入らない）：見える塊は、五秒前から
        //   真ん中が一m も動かず半分より重なり、相手を持つ者が三人に一人より少ない時だけ、重なった者を三歩の内で一歩ずつ広げる（飛ばさない）。
        else if (!far && k && Math.hypot(cx - k.x, cz - k.z) < 1 && close >= us.length * 0.5 &&
          us.filter(igaInMelee).length * 3 < us.length) {
          igaSpreadNear(rt, us, cx, cz, g);
        }
        igaWallStall(rt, g, us, cx, cz, k);
        g._igaFarC = { x: cx, z: cz };
      } else if (us.length >= 4) {
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        const k = g._igaFarC;
        let close = 0; for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.6) close++;
        // 遠くの兵と通常の兵が混じる守りの組も、共通の散らしで中心が動くと止まりの判定を逃す。
        // 斬り合っていない重なりは、中心の移動を待たず持ち場ごと立て直す。
        const farHold = g.order === 'hold' && Math.hypot(cx - me.pos.x, cz - me.pos.z) > 40 && !us.some(igaInMelee);
        if ((farHold || k && Math.hypot(cx - k.x, cz - k.z) < 1) && close >= us.length * 0.5 && us.filter(igaInMelee).length * 3 < us.length) {
          igaSpreadNear(rt, us, cx, cz, g);
        }
        igaWallStall(rt, g, us, cx, cz, k);
        g._igaFarC = { x: cx, z: cz };
      }
      continue;
    }
    if (F.step !== 2) continue;
    if (!g._charge || !g._fjGo || g.team === me.team || g.routed || !g.units?.some((u) => u.alive && !u.gone)) continue;
    const c = g.center(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
    // 11/21 12:30 クラウド kaito2（K582：歴史好き 301秒 門の段 (-48,-35)『伊賀衆の備 14 一』が二十m 先の行き先へ切岸に阻まれ寄れず重なり止まる）：
    //   十六m より遠くても、五秒前から真ん中が一m も動かず相手を持つ者が三人に一人より少なければ、本人へ向かう向きを左右へ振って
    //   歩けて段差の無い六m 先を次の持ち場にし、重なった者を一歩ずつ広げる（その場に止めない）。
    if (d > 16 && d < 140 && g._igaFollowC && Math.hypot(c.x - g._igaFollowC.x, c.z - g._igaFollowC.z) < 1 &&
      g.units.filter((u) => u.alive && u.target && u.target.alive).length * 3 < g.units.filter((u) => u.alive && !u.gone).length) {
      const W = rt.world, ch = W.heightAt(c.x, c.z), a0 = Math.atan2(me.pos.z - c.z, me.pos.x - c.x);
      g._igaSwing = ((g._igaSwing | 0) + 1) % 4;
      const sw = [0, 0.8, -0.8, 1.5, -1.5, 0.8 * (g._igaSwing & 1 ? 1 : -1)];
      for (let k = g._igaSwing % 2 ? 5 : 0; k < sw.length; k++) {
        const a = a0 + sw[k], x = c.x + Math.cos(a) * 6, z = c.z + Math.sin(a) * 6, h = W.heightAt(x, z);
        if (W.walkable?.(x, z, h) === false || Math.abs(h - ch) > 2.5 || rt.army.wallBetween?.({ x: c.x, y: ch, z: c.z }, 0, { x, y: h, z }, false)) continue;
        g.anchor = { x, z }; break;
      }
      const us = g.units.filter((u) => u.alive && !u.gone && !u.dying);
      us.forEach((u, i) => {
        if (!us.some((o) => o !== u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6)) return;
        const a = i * 2.4, r = 0.8 * Math.sqrt(i + 1), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        if (Math.hypot(x - u.pos.x, z - u.pos.z) > 3 || W.walkable?.(x, z) === false || Math.abs(W.heightAt(x, z) - u.pos.y) > 1.2) return;
        u.pos.x = x; u.pos.z = z;
      });
    } else if (d > 16 && d < 140) g.anchor = { x: me.pos.x + (c.x - me.pos.x) / d * 8, z: me.pos.z + (c.z - me.pos.z) / d * 8 };
    // 11/21 07:50 クラウド kaito2（K582：act bot --mobile 286秒 門の段で『伊賀衆の備 3 二』10人が本人の十六m 内の坂で一点に重なり、行き先5m のまま止まった）：
    //   十六m 内でも、五秒前から塊の真ん中が一m も動かず、誰も相手を持たない時は、持ち場を本人の足もとへ移して坂の押し合いを解く。
    else if (d <= 16 && g._igaFollowC && Math.hypot(c.x - g._igaFollowC.x, c.z - g._igaFollowC.z) < 1 &&
      // 11/21 08:45 クラウド kaito2（act bot --mobile 0839 311秒 門の段 (-3,-46)『伊賀衆の備 3 二』8人が十三m 先で重なり止まる・一人だけ相手を持つ）：
      //   相手を持つ者が三人に一人より少なければ、残りは押し合いで立っているだけなので同じく足もとへ寄せる
      g.units.filter((u) => u.alive && u.target && u.target.alive).length * 3 < g.units.filter((u) => u.alive && !u.gone).length) g.anchor = { x: me.pos.x, z: me.pos.z };
    g._igaFollowC = { x: c.x, z: c.z };
  }
  rt.after(5, () => igaChargeFollow(rt));
};
const igaPlayed = (rt) => rt.stats.kills > 0 || rt.stats.dist >= 20;
function igaRaidPostHeld(rt) {
  const p = rt.player.u.pos;
  // 歩いた記録だけで、陣を離れた本人の守備を済ませない。
  // 後の夜討ちと同じく、陣口とその外縁六歩までを帰陣の範囲とする。
  return igaPlayed(rt) && Math.hypot(p.x - CAMP.x, p.z - CAMP.z) <= 22 &&
    Math.abs(p.y - rt.world.heightAt(CAMP.x, CAMP.z)) < 3;
}
const iga = {
  // 11/19 cloud-05（歴史好きの見回り）：味方の筒井定次（1615年まで生きる）に討たれない印が無かった。刃で倒れず手傷で退く（army_combat の def.survives）
  survives: ['筒井定次', '進藤賢盛', '阿閉貞征', '多賀常則', '山崎片家', '京極高次'],   // K1749：公記に伊賀攻めの諸口の将として名のある者（天正九年の後も生きる）
  quietArmyCalls: true, // 11/18 K358（写真）：備ひとつの崩れで「味方が追撃に移った」「敵が総崩れ」を出さない（戦の途中の任務と食い違う）
  resumeSteps: [[1, 'raid'], [2, 'assault'], [3, 'withdraw']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 登れる物見の張り出した床を、井桁から腕木と方杖で受ける推定復元。
  // 共通の形を使い回し、中央の梯子口と床の足場はそのまま通す。
  lookoutDeckBraces: true,
  // 11/4 jin（標準 三-3・AV16）：右上に番号つきの目標五つを戦の間ずっと出す。段だけで埋め、「敵を何人討つ」は入れない。
  stageGoalsOnly: true,
  goalsAllRows: true, // 五つを最初から並べ、済んだ目標にも印を残す。
  goalVisibleRows: 5, // 共通の札は表示行数も指定しないと一件だけになる。
  // 五段の達成条件を保ち、守備を城中の敵全員の撃破数に置き換えない。
  goals5: () => IGA_GOALS.map((text, k) => ({
    kind: 'stage', k, text, textOf: (rt) => igaGoalText(rt, k),
    check: (rt) => !!(rt.over && rt.tracker.main) || rt.flags.step >= IGA_GOAL_STEPS[k],
    count: () => null,
  })),
  hideMissionDots: true, hideGuideSteps: true,
  enemyTriangleSigns: true, enemyTriangleAll: true, nearbyAllySignLimit: 0,
  // 坂や小屋越しに視点から見える敵を、本人の肩からの死角だけで無印にしない。
  // 壁・尾根・煙の遮りは、共通の見通し判定で視点から確かめる。
  sightFromCamera: true,
  keepBattleSigns: true, // 行き先の印を出す間も、武将名・両軍の人数・敵の赤い▼を保つ。
  forceBarAlways: true, // 共通の人数の棒は、この指定がない戦では表示されない。
  // 行き先は黄色の印一つだけ。ついていく相手の青い印と矢印は出さない（kaito AL の改め・AT2の「印は一つ」）。
  noLeaderFollow: true,
  // 行き先の金の▼は一つ。距離を消す古い指定を残さない。
  goalSignOnly: true, meleeGuide: () => false,
  // 敵に印が付いても、右上の目標の一行は戦の間ずっと出す（標準 三-3）。
  missionAlways: true,
  stackAllAttack: true, // 11/18 そ：act bot 516秒 gate で遠くの備5人が attack のまま重なる★★。狙い無しで重なる attack 組を渦に散らす
  // 共通の「味方の小勢・敵の小勢」を湧かせない（AQ6・AW6）。
  frontlineDensity: false,
  noDodgeCard: true, noPlayerFoot: true, quietMiss: true,
  quietCenterCalls: true, // 任務は右上へ。守備中の「追撃」三枚と、同じ任務の中央の大札を出さない。
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  // 雑談は抑え、目標が替わる理由と消火・退却の下知は消さない。
  speechAllowed: (rt, who, text) => rt.over || !!rt.flags.ending ||
    // 開幕の物見・帰陣の下知も通す。追加した開幕の段が、従来の台詞制限で無言になっていた。
    !rt.flags.step && (
      who === '蒲生忠三郎' && /^(伊賀の者は山道に詳しい。|篝火を消せ。|深追いするな。陣の口へ戻り、)/.test(text || '') ||
      who === '足軽' && /^(峰に狼煙じゃ|鳥が飛び立った！|西の林で鳥が飛び立った！)/.test(text || '') ||
      who === '物見' && text === '山で法螺が鳴った！　敵はどこじゃ' ||
      who === '使番' && /^各口から伊賀へ入った。/.test(text || '')) ||
    who === '蒲生忠三郎' && (/^(本隊を待たずに攻める。|土橋はよく守った。|土塁を越えられぬ。|包囲は続く。)/.test(text || '') || /、山へ追うな。味方のそばで夜討ちに備えよ$/.test(text || '')) ||
    who === '丹羽の組頭' && /^(小屋の火は別の組に任せよ。|火消しの組は残る火を消せ。|火消しの組が動けぬ。|本陣の控えは小屋の火を消せ|燃える小屋へ走れ。桶の水を掛けよ$|陣の口の列に戻れ。|木戸を破る組が崩れた！|松明が消えた。合言葉で味方を確かめよ|火は消え、陣は持ちこたえた。|火は消えた。陣の口で次の敵に備えよ|丹羽様と滝川様の本隊が着いた。|南の土橋はまだ先じゃ。|北の番所も調べよ。)/.test(text || '') ||
    // 戦の側で出した警報・帰路の案内・空城の発見を、雑談の制限で消さない。
    who === '丹羽の組頭' && /^(道を外れたか。来た道を下り、|後ろの道にも槍を向けよ。|新手の敵じゃ。陣の口を空けるな$)/.test(text || '') ||
    who === '足軽' && (/^(夜討ちじゃ！|東から敵じゃ！|裏道にも敵じゃ！|東の林から敵じゃ！|右の林に敵じゃ！|左にもおる！|長岡山の筒井陣に敵じゃ！)/.test(text || '') ||
      text === '主郭に人影はない' || text === '北の尾根に足跡がある。ここから退いたか') ||
    who === '筒井定次' && text === '大手の門へ掛かれ！　筒井の者、続け！' ||
    who === '使番' && (text === '城兵が尾根伝いに退いておる' ||
      text === '城に敵はおらぬ。柏原へ退いたとの報せだ') ||
    who === '滝川一益' && text === '罠に用心せよ。山道を確かめて登れ',
  // 時が飛ぶ所（朝・夜への場面替え）だけは、画面の真ん中に次の目標を短く出す（kaito AT7）。
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /^(着陣の夜が明けた|包囲を続けた夜|城が静まった朝)$/.test(t),
  missions: ['麓の陣の口で伊賀衆を防げ', '麓の陣の口で火消しの組を守れ', '南の土橋へ進め', '南の土橋で木戸を破る組を守れ', '麓の陣へ戻れ', '主郭と北の曲輪を調べよ', '陣の口で伊賀衆を防げ', '陣の口で伊賀の組頭を迎え撃て'],
  missionOf(rt) {
    const F = rt.flags;
    if (F.step === 3.5) return 5;
    if (F.step === 2.5 && F.dp?.cur?.s.kind === 'move') return 4;
    if (F.step === 2) return F.bridgeStarted == null ? 2 : 3;
    if (F.step === 1 && igaNeedsDousing(rt) && F.doused < 3) return 1;
    const C = F.dp?.on ? F.dp.cur : null;
    if (C?.s.kind === 'hold' && !C.waves.length && igaMissionEnemy(rt))
      return iga.commanderTarget(rt) ? 7 : 6;   // 札の側から this なしで呼ばれる
    return 0;
  },
  // 11/4 jin（kaito AW3・AR1）：目標は史実の段ごとに一行で固定。「▼の敵を倒せ」「ここを守れ」へ書き換えない。
  //   夜討ち（第二戦）→ 南の土橋（第一戦の大手攻め）→ 退いて包囲 → 包囲の夜の夜討ち → 空城の主郭と北の曲輪（docs/battle_refs/iga.md）。
  missionHeading(rt) {
    const F = rt.flags;
    if (F.ending) return rt.tracker.main ? '比自山城を押さえた' : '戦を終える';
    // 右上の番号つきの五つ（stages.js の iga の行・goals5 の stageGoalsOnly）と同じ字。
    return igaGoalText(rt, F.step < 1.5 ? 0 : F.step < 2 ? 1 : F.step < 2.5 ? 2 : F.step < 3.5 ? 3 : 4);
  },
  commanderTarget(rt) {
    if (rt.over || rt.flags.ending) return null;
    return igaMissionEnemy(rt, true);
  },
  commanderSignTarget(rt) { return this.commanderTarget(rt); },
  namedGuideTarget(rt) { return this.commanderTarget(rt); },
  missionSignTarget(rt) {
    if (rt.over || rt.flags.ending || rt.flags.step >= 3) return null;
    return this.commanderTarget(rt) || igaMissionEnemy(rt);
  },
  // bot の跡に、段の道順の進み・ピン・一番近い敵を添える（act bot の帰陣の止まりを読む）。
  botDbg(rt) {
    const C = rt.flags.dp?.cur, q = rt.flags.igaPin, p = rt.player.u.pos;
    let near = Infinity;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct) near = Math.min(near, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
    return `${C?.s?.kind || ''}${C?.roadIndex ?? ''}/${C?.roadPath?.length ?? ''}|P${q ? Math.round(q.x) + ',' + Math.round(q.z) : ''}|E${Math.round(near)}`;
  },
  missionPin(rt) {
    const F = rt.flags, p = rt.player.u.pos, stage = this.missionOf(rt);
    if (F.ending || rt.over || !rt.player.u.alive) return null;
    const q = F.igaPin || (F.igaPin = { always: true, silent: true, arrow: false });
    q.unit = null; q.marker = null; q.enemy = q.fire = q.treatment = q.route = false;
    q.follow = q.defend = q.waiting = q.arrived = q.footRing = false;
    q.r = 3; q.hide = 1;
    let id = '', at = CAMP;
    const ip = !F.step && IG_OPEN.pin(rt, igaOpenCtx());   // 開幕の段：西の林の外れ→陣の口
    if (ip) { q.key = 'open'; q.x = ip.x; q.z = ip.z; q.r = q.hide = 3; q.arrived = Math.hypot(p.x - ip.x, p.z - ip.z) < 3 && Math.abs(p.y - rt.world.heightAt(ip.x, ip.z)) < 3; return q; }
    // 山道では手当ての印を外す。負傷が残っても、存在しない印で土橋や曲輪の案内を消さない。
    if (igaNeedsTreatment(rt) && rt.markers.some((m) => m.id === 'raidRecovery')) id = 'raidRecovery';
    else if (stage === 1) {
      // 夜討ちは陣口を守る役目。火の印が無い時も、判定と同じ持ち場を示す。
      q.defend = q.waiting = true;
      q.arrived = Math.hypot(p.x - CAMP.x, p.z - CAMP.z) <= 22 &&
        Math.abs(p.y - rt.world.heightAt(CAMP.x, CAMP.z)) < 3;
      let distance = Infinity;
      for (const m of rt.markers) if (/^f[0-2]$/.test(m.id) && F.fires[+m.id[1]]) {
        const v = typeof m.pos === 'function' ? m.pos() : m.pos;
        const d = v ? Math.hypot(p.x - v.x, p.z - v.z) : Infinity;
        if (d < distance) { distance = d; id = m.id; }
      }
    } else if (stage === 2) id = F.bridgeWayActive ? 'bridgeWay' : 'bridge';
    else if (stage === 4 || stage === 5) id = 'dp';
    else if (stage === 6 || stage === 7) {
      const u = stage === 7 ? this.commanderTarget(rt) : igaMissionEnemy(rt);
      if (u) {
        if (rt.player.inRange && rt.player.rangeCueTarget === u) return null;
        q.unit = u; q.enemy = q.follow = true; at = u.pos; q.r = q.hide = .2;
      }
    } else {
      at = stage === 3 ? F.bridge : F.dp?.on && F.dp.cur?.s.kind === 'hold' ? F.dp.cur.at : CAMP;
      q.defend = q.waiting = true; q.r = 8;
      const far = Math.hypot(p.x - at.x, p.z - at.z);
      // 下段の道から真上の持ち場へ近づいても、実際の守備と同じ高さに着くまで到着にしない。
      q.arrived = far < q.r && Math.abs(p.y - rt.world.heightAt(at.x, at.z)) < 3;
      // 守る所の輪は小さく描く（戦場を大きく横切る破線に見えた。10/28）。着いたかは八歩のまま。
      // 輪の近く（十四歩の内）では肩越しの視点の前を破線が横切るので、輪は描かず旗だけ残す（10/29）。
      q.r = far < 14 ? 0 : 4.5;
    }
    if (id) {
      const m = rt.markers.find((m) => m.id === id);
      // 北の曲輪の調査後は移動の印を外して報せを待つ。同じ持ち場の案内を残す。
      if (!m && stage === 5 && F.dp?.cur?.s.kind === 'rest') {
        at = KITA; id = 'kitaWait';
        q.defend = q.waiting = true;
        q.arrived = Math.hypot(p.x - at.x, p.z - at.z) < 9 && Math.abs(p.y - rt.world.heightAt(at.x, at.z)) < 3;
      } else {
        if (!m) return null;
        at = m.guideDestination?.() || (typeof m.pos === 'function' ? m.pos() : m.pos);
        if (!at) return null;
        q.marker = m; q.fire = /^f[0-2]$/.test(id); q.treatment = id === 'raidRecovery';
      }
    }
    q.key = id || (q.enemy ? 'foe' : 'post'); q.x = at.x; q.z = at.z;
    return q;
  },
  meleeGrace: { rate: 0.008, burst: 0.35, interval: 1.6 },
  teamSignsOnly: true,
  noUnitContrast: true, // 本人の具足にも白い人型を重ねず、足元の印と敵味方の印を残す。
  taskLabelMinFont: 16, // 横向きの携帯でも、伊賀の札に合わせた文字を二十画素へ戻さない。
  compactPlayerSign: true, playerSignMinScale: 0.4,
  openingFootSignOnly: true, playerFootSignOnly: true, playerSignBodyScale: 0,
  // 始めの案内でも人を白い枠で包まず、足元と「自分」の印で本人を知らせる。
  playerSignScale: 0.6, // 小さい輪の指定も有効にし、草鞋や坂の足場を覆わない。
  nearAllyFadeRadius: 4, // 11/18 クラウド04（伊賀③ 200秒）：視点の右手前の味方の笠と胴が画の右を塞いだ→2.2→4（有岡と同じ形）
  nearFlagFadeRadius: 5, // 横長の画面へ大写しになる近い布も、既存の視線よけで避ける。
  nearLongWeaponRadius: 7, // 12/05 伊賀の持ち主（70・230秒）：五〜六m 先の兵の長柄と倒れた兵の落ち槍が視点の一〜四m 内を斜めに横切った→4.5→7。 11/17 照らし直し（cloud-07）：土橋への細道で近い味方の黒い幟と竿が画面の三分の二を塞いだ。視点から四m 半の内の幟・竿・長柄は描く間だけ避ける
  nearAllySolidBody: true, // 既存の視点よけを使い、顔や具足を部分ごとに透かさない。
  nearAllyHorseFade: true, // 騎手だけでなく、低い視点を塞ぐ馬の胴も拾う。
  nearAllyWholeOcclusion: true, // 視点へ重なる騎手と馬を一緒に避け、巨大な胴や浮く具足を残さない。
  battleVoices: { lines: { ally: { praise: ['よう働いた！', '天晴れじゃ！', 'その槍、見事なり！'] } } },
  noHorse: true, // 夜討ちの陣の中を回る。徒歩で出る
  noCavalryMix: true, // 11/19 伊賀の持ち主（本物らしさ）：伊賀衆は地侍と百姓の徒の一揆、寄せ手も比自山の細い山道と土橋を徒で登った。共通の「侍の組の四割を騎馬に・敵の5%を馬に」を入れない（名のある将の馬上は残す）
  gateGuide: false, // 木戸は味方の組が打つ。近づくだけで土橋の護衛を別の下知へ替えない。
  jinkei: [IGA_ATTACK, IGA_DEFEND],
  civilianCrowd: { bands: PEOPLE_BANDS },
  noWake: false, wakeRoom: 250, moveLim: 470, // 共通の枠を使い、近い備えを同じ場所で本物へ替える。
  noReserve: true, noDistantBattle: true,
  groundStandards: true,
  botOrders: true, // 山へ追わず、消火・土橋・陣の口の下知を守る。
  immediateTaskChanges: true, // 土橋へ進む・戻る下知が変わったら、札の古い文もすぐ替える。
  keepTaskLabel: true, // 近い敵を見ても、土橋や陣口を守る下知を追撃の札へ替えない。
  keepDestinationTask: true,
  keepFlagTravelTask: true, keepFlagArrivalTask: true, // 坂の行き先を「旗まで」の操作案内へ置き換えない。
  compactDestinationArea: true, // 切岸をまたいで縦に伸びる到着の輪は描かず、道の印を残す。
  // 11/19 伊賀の持ち主（360秒の写真：行き先の旗の上に「麓の陣」の字の札＝任務の文の切り出し）→ 字は出さず、旗と矢の形だけで示す。
  goalPinNoLabel: true,
  compactFloorGuides: true, // 肩へ寄った視点でも足元の輪を画面いっぱいに広げない。
  compactRetreatArea: true, compactRetreatSign: true, treatmentCrossSign: true,
  compactFlagGuide: true, groundFlagGuides: true, // 実旗を大きく囲まず、小さな旗で行き先を示す。
  compactDestinationSign: true, singleDestinationArrow: true, // 到着の旗と道の矢印を小さくし、兵を隠さない。
  avoidAllDestinationNotices: true, // 画面外の坂道・守備先も、命や任務の札を避けて案内する。
  smallTaskAreas: true, taskAreaFootRing: true, // 守備・退避の輪も、切岸をまたぐ白い輪郭にしない。
  namedGuideMarkers: true, // 小屋の火と守る陣を、同じ「旗へすすめ」にしない。
  travelGuideLabel: (rt) => igaNeedsTreatment(rt) ? '味方の後ろで手当て' :
    rt.flags.step === 1 && igaNeedsDousing(rt) ? '小屋の火へ進め' :
    igaHoldingRaid(rt) ? '味方の列へ戻れ' : rt.flags.step === 2 ? '土橋へ進め' : '任務の印へ進め',
  // この札は旗ではなく、届く距離の外にいる敵を指す。夜討ちでは追撃を促さない。
  meleeApproachText: (rt) => igaHoldingRaid(rt) ? '陣の口で伊賀衆を防げ' : '敵に近づき、槍を向けよ',
  missionDangerText: (rt) => igaNeedsTreatment(rt) ? '味方の後ろへ下がり、傷の手当てをせよ' :
    rt.flags.step === 1 && igaNeedsDousing(rt) ? '火が残っている。小屋のそばで水を掛けよ' :
    igaHoldingRaid(rt) ? '陣の口で伊賀衆を防げ。林へ追うな' :
    '味方が少ない。下知に従い、組から離れるな',
  keepOpeningTaskLabel: true, // 携帯でも最初の下知を指の絵へ置き換えない。
  introTaskFirst: true,
  introPeopleFolded: true,
  introText: '陣の西の林際を探れ。麓の陣へ戻り、夜討ちを防げ。夜明けに南の土橋へ攻め上れ。',
  // 12/12 11時 クラウド伊賀の持ち主（全アカウント最優先の重さ）：描かず・iPhone 横の真似・SEED=1 の通しで、本人が寄った 15・25・317 秒などに
  //   陣の小屋・主郭の番所の中（naka.js buildInside・伊賀の天井板）を一棟ずつ組み、一コマ 105〜119ms 止まっていた
  //   → 決まった所に建つ陣の小屋・主郭の番所と物見は読み込みの間に組む（本能寺・上田・沢山と同じ nakaPre・遠い中は携帯で GPU の形を手放す元のまま・?nonakapre で前）
  //   曲輪の番所（buildCastlePlanSteps の lifeBuildings で置き場が毎回変わる・124〜363秒に 115〜320ms）は、組んだ後の F.castleHuts の点で拾う（naka.js が関数の nakaPre を読む）
  nakaPre: (rt) => {
    const pts = [[-20, 30], [18, 26], [10, -84], [-9, -94], [-9, -102]];
    const huts = rt.flags.castleHuts;
    if (huts) for (let i = 0; i < huts.length; i++) pts.push([huts[i].x, huts[i].z]);
    return pts;
  },
  introSides: { a: '織田勢　一万二千', b: '伊賀衆　三千五百' },
  // 終幕の逆寄せ中は戦闘の段に戻す。終わりの段のままでは遊び手が戦いを終えたと判断して動けない。
  k780WavePlace: (rt, p) => {
    rt.setPhase('inside');
    const a = Math.hypot(p.x - SHU.x, p.z - SHU.z) > Math.hypot(p.x - KITA.x, p.z - KITA.z) ? SHU : KITA;
    rt.def.k780PlacePop = false;
    // 12/19 18:50 UTC クラウド伊賀の持ち主（act bot --mobile 1830：本人が北の曲輪にいる間、新手は遠い主郭（百m 先）か共通の隠しで北の端（百m 先）に出て、
    //   一波・三波・五波・十波が本人の討0 のまま四十五〜六十八秒歩き、五波は味方に討たれ二十五→五人で済んだ）：
    //   遠い曲輪が七十五m より遠ければ、本人から四十五〜六十五m の尾根の上で、画面に見えず真っ直ぐ歩ける所に組ませ、共通の隠しで端へ移さない
    //   （波の大きさ・強さ・数は同じ・?k1219iganw=0 で前）
    if (!K1219IGANW_OFF && Math.hypot(p.x - a.x, p.z - a.z) > 75) {
      const py = p.y ?? rt.world.heightAt(p.x, p.z), a0 = Math.atan2(a.z - p.z, a.x - p.x);
      //   見えない所が前後の尾根に無ければ、四十〜七十五m を十二の向きで探す（act bot 1839：前後だけでは一・二・三・五波が見つからず九十五〜百六十七m 先に出た）
      for (const k of [55, 65, 45, 75, 40]) for (const da of [0, Math.PI, 0.35, -0.35, Math.PI + 0.35, Math.PI - 0.35, 0.8, -0.8, Math.PI + 0.8, Math.PI - 0.8, 1.57, -1.57]) {
        const q = { x: p.x + Math.cos(a0 + da) * k, z: p.z + Math.sin(a0 + da) * k };
        if (rt.world.walkable?.(q.x, q.z) === false) continue;
        const qy = rt.world.heightAt(q.x, q.z);
        if (Math.abs(qy - py) > 14 || seenSpot(rt, q.x, q.z)) continue;
        if (!localClear(rt.army, { x: q.x, y: qy, z: q.z }, { x: p.x, y: py, z: p.z }, true)) continue;
        rt.def.k780PlacePop = true;
        if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:伊近${k}`);
        return q;
      }
    }
    // 12/12 クラウド 伊賀の持ち主（act bot 1727・1732-3：二波目からの新手が本人の百三十五〜二百m 先の曲輪に湧き、寄せ切れず討0 のまま締め）：
    //   本人が曲輪から七十m より離れていたら、共通の見えない所（四十〜九十五m・k830WaveSpot）から歩かせる。
    if (Math.hypot(p.x - a.x, p.z - a.z) > 70) {
      if (K1212IGAW_OFF) return null;
      const c = k830WaveSpot(rt, true);
      if (c && localClear(rt.army, { x: c.x, y: rt.world.heightAt(c.x, c.z), z: c.z }, { x: p.x, y: p.y ?? rt.world.heightAt(p.x, p.z), z: p.z }, true)) return c;
      const sp = igaWaveSpot(rt, p);
      if (sp) return sp;
      // 九十九折の山道の上（act bot 2202 の 592〜707秒：(13,−54) の本人へ、真っ直ぐ歩ける所が無く、新手が切岸の上下 二十七〜四十m で止まり討0 のまま三波過ぎた）：
      //   本人が山道の上なら、道を七十m 上った所に出し、道の折れ目をたどって下らせる（波の始めの一回）
      const rq = { x: 0, z: 0, d: 0, s: 0, along: 0 };
      roadPoint({ x: p.x, y: p.y ?? rt.world.heightAt(p.x, p.z), z: p.z }, rq);
      if (rq.d <= 8 && rq.along + 40 < ROAD_DISTANCE[ROAD.length - 1]) {
        const want = Math.min(rq.along + 70, ROAD_DISTANCE[ROAD.length - 1]);
        let j = 1; while (j < ROAD.length - 1 && ROAD_DISTANCE[j] < want) j++;
        const a = ROAD[j - 1], b = ROAD[j], t = (want - ROAD_DISTANCE[j - 1]) / (ROAD_DISTANCE[j] - ROAD_DISTANCE[j - 1] || 1);
        const at = { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t };
        const path = [];
        for (let k = j - 1; k >= 1 && ROAD_DISTANCE[k] > rq.along; k--) path.push([ROAD[k][0], ROAD[k][1]]);
        path.push([rq.x, rq.z]);
        rt.flags.igaWavePath = path;
        return at;
      }
    }
    return { x: a.x, z: a.z };
  },
  // 12/12 クラウド伊賀の持ち主（act bot 0349・0350 の三本：新手は曲輪の遠い方の八十四m 先に出て、寄せの見る範囲の外で待ち、次の波ほど本人から遠く〔132→178m〕討0 のまま済んでいた）：
  //   新手は出た時と、本人から五十m より遠いまま十秒たつ度に、本人の今いる所へ駆けて寄せる（?k1212iga=0 で前）
  k780WaveTick: (rt, W) => {
    if (K1212IGA_OFF || !W.g?.count) return;
    // 12/19 06:30 UTC クラウド伊賀の持ち主（K804 十五分：0420-2 の六波目〔命八割超で二十五人〕に囲まれ二十八秒で命が二割を切り 685秒『退』）：
    //   波の刃は本人へ四割（有岡・樫井・長篠と同じ口・0620 の五割では三本中一本が595秒『退』・波の数・寄せ・味方への刃は同じ・?k1219igadm=0 で前）
    if (!K1219IGADM_OFF && !W._igaDm) { W._igaDm = true; if (W.g.dmgMultPlayer == null) W.g.dmgMultPlayer = (W.g.dmgMult ?? 1) * (K1227IGAHD_OFF ? 0.4 : 0.7); }
    // 12/27 04:10 UTC クラウド伊賀の持ち主（act bot 0357・0401・0403：段5 の四百秒余りで本人の討ち十四〜十六・波の大半が討0。
    //   一波目は本人の六十〜三十m の間で味方二十余人に十六人中六人討たれ士気 38 で崩れ、六波目は行軍のまま七十七m 先で七秒に十一人死んだ）：
    //   波の兵は本人でない者の刃を三割五分・侍大将は二割に（共通の takeNonPlayer・本人への刃・数・湧く所・出し入れは同じ・崩れたら外す・docs/specs/iga_wl_1227.md）
    if (!K1227IGAWS_OFF && rt.t >= (W.igaWsAt || 0)) {
      W.igaWsAt = rt.t + 2;
      const F = rt.flags, soft = !W.g.routed;
      const lt = K1227IGALD_OFF ? 0.2 : 0.05;
      if (F.igaWsG && (F.igaWsG !== W.g || !soft)) { for (const u of F.igaWsG.units) if (u.takeNonPlayer === 0.35 || (u.takeNonPlayer === lt && (K1227IGALD_OFF || !/侍大将$/.test(u.name || '')))) u.takeNonPlayer = undefined; F.igaWsG = null; }
      if (soft) { F.igaWsG = W.g; for (const u of W.g.units) if (u.alive) u.takeNonPlayer = u === W.lead ? lt : 0.35; }
      // 12/27 16:50 UTC クラウド伊賀の持ち主（act bot 1630：比自山の伊賀衆の侍大将を本人の三十三・三十四m で味方が討った＝波が了本で済んだ後も命一割五分の底で生き、
      //   波の侍大将は名があっても将の型〔busho・isOfficer〕でないので共通の heroFinishCap の命の底〔一割五分〕が掛からず、崩れて退く間に味方の小刃〔五分〕で尽きた）：
      //   波の侍大将は本人の八十m 内に居る間、本人でない者の刃では命一割五分より下がらない（heroFinishCap が先に読む u._k780cap の口・本人が討つ・離れれば前の通り・数・刃・出し入れは同じ・?k1227igahw=0 で前・docs/specs/iga_hw_1227.md）
      const L0 = W.lead;
      if (!K1227IGAHW_OFF && L0 && !L0._k780cap) L0._k780cap = (amt, src) => { const P1 = rt.player.u; if (!src || src.isPlayer || !P1?.alive || Math.hypot(P1.pos.x - L0.pos.x, P1.pos.z - L0.pos.z) > (K1227IGAHF_OFF ? 80 : 160)) return amt; return Math.min(amt, Math.max(0, L0.hp - L0.maxHp * 0.15)); };
    }
    // 12/19 20:50 UTC クラウド伊賀の持ち主（K804 十五分：act bot --mobile 2026＝四波目〔二十五人・命八割超で出た〕の四十五秒で命が二割を切り 502秒〔八分〕『退』。
    //   受けた傷 足軽102・弓63・侍33）：本人の命が半ばを切ったら、波の組と三十m 内の伊賀衆の本人への刃を四割→二割半に（矢も同じ倍・兵の数・寄せ・味方への刃は同じ・?k1219igalo=0 で前）
    const lowHp = !K1219IGALO_OFF && rt.player.u.hp < rt.player.u.maxHp * 0.5, pm = lowHp ? 0.25 : (K1227IGAHD_OFF ? 0.4 : 0.7);
    if (lowHp && !K1219IGADM_OFF && W.g.dmgMultPlayer > (W.g.dmgMult ?? 1) * pm) W.g.dmgMultPlayer = (W.g.dmgMult ?? 1) * pm;
    // 12/19 10:10 UTC クラウド伊賀の持ち主（K804 十五分：act bot --mobile 0950 の431〜451秒、一波目の新手十三人に北の尾根で退く城の『遠くの備』五人が加わり、
    //   十一秒で命が百十→三十五、452秒〔七分半〕に『退』で締まった）：波の間、本人の三十m 内の波の外の伊賀衆にも波と同じ本人への四割を掛ける
    //   （兵の数・寄せ・味方への刃は同じ・既に軽い組はそのまま・?k1219igafar=0 で前）
    if (!K1219IGAFAR_OFF && rt.t >= (W.igaFarAt || 0)) {
      W.igaFarAt = rt.t + 2;
      const P0 = rt.player.u.pos;
      for (const q of rt.army.groups) {
        if (q === W.g || q.team !== 1 || q.dmgMultPlayer != null && q.dmgMultPlayer <= (q.dmgMult ?? 1) * pm) continue;
        const c0 = q.center?.();
        if (c0 && Math.hypot(c0.x - P0.x, c0.z - P0.z) < 30) q.dmgMultPlayer = (q.dmgMult ?? 1) * pm;
      }
    }
    const P = rt.player.u.pos, c = W.g.center?.();
    // 12/12 07:05 クラウド伊賀の持ち主（act bot 0645・0653 の六本中三本：兵の上限〔250〕で新手が五〜八人しか立たず、味方にすぐ討たれ、逆寄せの討0〜2 で済んでいた）：
    //   波の間、本人から七十m より遠く画面の外の伊賀衆（城を落とした後の残り・波の外・名の無い者）と九十m より遠く斬り合っていない味方を二秒ごとに遠景へ退かせ、次の波の枠を空ける（討ちに数えない）
    // 12/12 23:05 UTC クラウド伊賀の持ち主（act bot --mobile 2244：逆寄せの初めの三波が上限 250 の手前で五人ずつしか立たず、味方に九秒で討たれ討0 のまま次へ進み、八波が 635秒で尽きて十二分に届かなかった）：
    //   波の間の空けを一秒ごと・十二人までに（逆寄せの始めにも一度空ける＝k780Start。見える所の兵は減らさない・?k1212igaroom=0 で前）
    if (rt.t >= (W.igaFreeAt || 0) && rt.army.despawn) { W.igaFreeAt = rt.t + (K1212IGAROOM_OFF ? 2 : 1); igaWaveRoom(rt, W.g, K1212IGAROOM_OFF ? 6 : 12, '伊空'); }
    // 山道の上に出た新手は、道の折れ目をたどって本人の辺りまで下り、着いたら寄せの下知へ戻る（切岸を真っ直ぐ降りようとして止まらない）
    if (rt.flags.igaWavePath && !W.igaPath) {
      W.igaPath = rt.flags.igaWavePath; rt.flags.igaWavePath = null;
      const g = W.g, f0 = g.formation, cw0 = g.colW;
      g.order = 'path'; g.path = W.igaPath; g.pathIdx = 0; g.dest = null; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
      g.onArrive = (q) => { q.order = 'attack'; q.path = null; q.formation = f0; q.colW = cw0; q.roadColumn = false; q.followColumnRoad = false; q.anchor = { x: P.x, z: P.z }; };
      W.igaMarchAt = rt.t + 60;
    }
    if (W.g.order === 'path' && rt.t > (W.igaMarchAt || 0) && W.g.onArrive) W.g.onArrive(W.g);   // 六十秒で着かなければ寄せへ戻す
    // 12/19 クラウド伊賀の持ち主（act bot --mobile 0356-2 の734秒：道を下る新手の足軽が本人のすぐそばで path のまま六秒なにもしない★）：
    //   道の途中でも、組の誰かが本人の十二m 内・同じ高さに来たら寄せへ戻す（?k1219igamv=0 で前）
    if (!K1219IGAMV_OFF && W.g.order === 'path' && W.g.onArrive && W.g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12 && Math.abs(u.pos.y - (P.y ?? u.pos.y)) < 3)) W.g.onArrive(W.g);
    // 12/24 20:20 UTC クラウド伊賀の持ち主（act bot --mobile 2009 の517秒★：取って返す新手が百二十m 先からの行軍（K712 move・_k712Walk）のまま、
    //   組の真ん中は本人の八十m 先なのに先の者が本人の一〜三m に着き、塀の際で七十秒（469〜539秒の『伊塀』十八回）六秒ずつなにもしない）：
    //   行軍の途中でも、組の誰かが本人の十二m 内・同じ高さに来たら寄せへ戻す（path の K1219IGAMV と同じ手・兵の数・刃・強さは同じ・?k1224igakw=0 で前）
    if (!K1224IGAKW_OFF && W.g.order === 'move' && W.g._k712Walk && W.g.onArrive && W.g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12 && Math.abs(u.pos.y - (P.y ?? u.pos.y)) < 3)) W.g.onArrive(W.g);
    if (rt.t >= (W.igaDiagAt || 0) && rt._k780j) {
      W.igaDiagAt = rt.t + 15;
      let nd = 1e9, ny = 0; for (const u of W.g.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < nd) { nd = d; ny = u.pos.y - (P.y ?? 0); } }
      (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:診P${P.x | 0},${P.z | 0}c${c ? (c.x | 0) + ',' + (c.z | 0) : '-'}近${nd | 0}高${ny | 0}${W.g.order}${W.g._k712Walk ? '歩' : ''}`);
    }
    // 12/19 21:00 UTC クラウド伊賀の持ち主（act bot --mobile 2031-2 の526秒★：新手の弓が本人の二m半で塀の陰に立ち、射られず六秒なにもしない）：
    //   新手の弓が本人の六m 内で塀に遮られたら、脇差を抜いて斬り合わせる（共通の drawSidearm・兵の数は同じ・?k1219igabw=0 で前）
    // 12/19 23:50 UTC 同じ持ち主（act bot 2339 の803秒★★：塀の無い所でも新手の弓二人が本人の二〜三m で射ずに六秒立つ）：三m半の内は塀が無くても脇差を抜く（?k1219igabw2=0 で前）
    if (!K1220IGABW4_OFF) { igaBowNear(rt, rt.t - (W.igaBn4T ?? rt.t)); W.igaBn4T = rt.t; }
    if (!K1219IGABW_OFF && rt.t >= (W.igaBwAt || 0) && rt.army.drawSidearm) {
      W.igaBwAt = rt.t + 1;
      for (const u of W.g.units) if (u.alive && !u.gone && u.type === 'bow' && !u.sidearm && !u.fleeing &&
        Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 6 && ((!K1219IGABW2_OFF && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 3.5) || rt.army.wallBetween?.(P, -1, u.pos))) { rt.army.drawSidearm(u); u.target = null; u.aiT = 0; }
      if (!K1223IGABW3_OFF && !K1219IGABW2_OFF) for (const q of rt.army.groups) if (q !== W.g && q.team === 1) for (const u of q.units) if (u.alive && !u.gone && u.type === 'bow' && !u.sidearm && !u.fleeing &&
        Math.abs(u.pos.x - P.x) < 3.5 && Math.abs(u.pos.z - P.z) < 3.5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 3.5) { rt.army.drawSidearm(u); u.target = null; u.aiT = 0; }
    }
    // 12/20 01:40 UTC クラウド伊賀の持ち主（act bot --mobile 0111 の780秒★：取って返す新手の足軽が本人の四m で塀に遮られ、号令 move のまま六秒なにもしない）：
    //   新手の刃の者が本人の六m 内で塀に遮られ三秒動かなければ、塀の無い二十五m 内の一番近い織田の兵へ斬りかからせる（兵の数・刃・強さは同じ・?k1220igawb=0 で前）
    if (!K1220IGAWB_OFF && rt.t >= (W.igaWbAt || 0) && rt.army.wallBetween) {
      W.igaWbAt = rt.t + 1;
      for (const u of W.g.units) {
        if (!u.alive || u.gone || u.fleeing || (u.type === 'bow' && !u.sidearm) || u.type === 'gun' && !u.sidearm) { u._igaWh = null; continue; }
        const h = u._igaWh;
        if (h && !K1227IGAWH_OFF) {
          if (rt.t < h.until && h.o.alive && !h.o.gone && !h.o.fleeing && rt.army.wallBetween(P, -1, u.pos)) { u.target = h.o; u.aiT = Math.max(u.aiT || 0, 1.3); continue; }
          u._igaWh = null;
        }
        if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) >= (K1227IGAWH_OFF ? 6 : 10) || !rt.army.wallBetween(P, -1, u.pos)) { u._igaWb = null; continue; }
        const s = u._igaWb;
        if (!s || (K1227IGAWH_OFF && Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1)) { u._igaWb = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - s.t < 3) continue;
        let best = null, bd = 25;
        for (const q of rt.army.groups) {
          if (q.team !== 0) continue;
          for (const o of q.units) {
            if (!o.alive || o.gone || o.isPlayer) continue;
            const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
            if (d < bd && Math.abs(o.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, o.pos)) { bd = d; best = o; }
          }
        }
        // 12/25 00:15 UTC クラウド伊賀の持ち主（act bot --mobile 2357-2 の782秒★：取って返す新手の侍が本人のそばで塀に遮られ六秒〔attack・塀1〕＝塀の無い織田の兵が二十五m に居なかった）：
        //   二十五m に居なければ六十m まで探す（兵の数・刃・強さは同じ・?k1225igawb60=0 で前）
        if (!best && !K1225IGAWB60_OFF) {
          bd = 60;
          for (const q of rt.army.groups) {
            if (q.team !== 0) continue;
            for (const o of q.units) {
              if (!o.alive || o.gone || o.isPlayer) continue;
              const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
              if (d < bd && Math.abs(o.pos.y - u.pos.y) < 6 && !rt.army.wallBetween(u.pos, -1, o.pos)) { bd = d; best = o; }
            }
          }
        }
        u._igaWb = { x: u.pos.x, z: u.pos.z, t: rt.t };
        if (best) { u.target = best; u.aiT = 2; if (!K1227IGAWH_OFF) u._igaWh = { o: best, until: rt.t + 8 }; if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:伊塀${bd | 0}`); }
      }
    }
    if (W.g.order === 'path') return;
    // 12/19 20:40 UTC クラウド伊賀の持ち主（act bot --mobile 1845 の584〜673秒：七波の新手の芯が五十m 内に入って寄せの行軍が解けたまま、
    //   一番前の者が本人の四十七m で止まり、本人が三十三秒なにも起きずに立つ）：一番前の者が二十m より遠く、十二秒で四m も寄らなければ、
    //   組の持ち場を本人の今いる所へ据え直す（本人一人に的を絞らない k781solo のまま・兵の数・刃・強さは同じ・?k1219igast=0 で前）
    if (!K1219IGAST_OFF) {
      let nd = 1e9; for (const u of W.g.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < nd) nd = d; }
      if (nd > 20 && nd < 1e9) {
        if (W.igaStD == null || nd < W.igaStD - 4) { W.igaStD = nd; W.igaStAt = rt.t; }
        else if (rt.t - W.igaStAt > 12 && !W.g._k712Walk) {
          W.igaStD = nd; W.igaStAt = rt.t;
          W.g.order = 'attack'; W.g.anchor = { x: P.x, z: P.z }; W.g.dest = null;
          for (const u of W.g.units) if (u.alive && !u.gone && !u.target) u.aiT = 0;
          if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:伊据${nd | 0}`);
        }
      } else { W.igaStD = null; }
    }
    if (!c || Math.hypot(c.x - P.x, c.z - P.z) <= 50 || W.g._k712Walk || rt.t < (W.igaMarchAt || 0)) return;
    W.igaMarchAt = rt.t + 10;
    k712March(rt, W.g, { x: P.x, z: P.z });
  },
  k780Resume: (rt) => { rt.setPhase('end'); return false; },
  // 12/13 01:00 UTC クラウド伊賀の持ち主（K804「15分くらい」）：act bot --mobile 0020・0033・0038・0038-2 で本人が波を二十秒ほどで崩し、八波が尽きて 549〜603秒（九〜十分）で締まり十二分に届かなかった
  //   →波の上限を二十に（樫井と同じ・共通の十三分 END で締まる・波の大きさと強さは同じ・?k1213igawv=0 で前）
  ...(/[?&]k1213igawv=0(&|$)/.test(globalThis.location?.search || '') ? {} : { k780MaxWaves: 20 }),
  // 12/19 クラウド伊賀の持ち主（K804「15分くらい」：act bot --mobile 0318＝逆寄せが371秒に始まり、波を重ねて本人の命が二割を切り 553秒〔九分〕に『退』で締まった）：
  //   組頭の「息を整えよ」の通り、波の間を十秒に延ばし、その間は本人の命を九割まで戻す（update の igaRest・波の大きさと強さは同じ・?k1219igarest=0 で前）
  ...(K1219IGAREST_OFF ? {} : { k780Gap: 10 }),
  // 12/24 11:50 UTC クラウド伊賀の持ち主（act bot --mobile 1143：逆寄せの一〜九波〔388〜511秒〕が本物の兵の上限〔K1270 の百五十〕で一人ずつしか立たず、
  //   百m 先から一人歩いて来るだけで本人の討0 が百六十秒続いた＝ちょびちょび湧き）：波を十六人までは上限で削らない（共通の capKeep・諏訪原と同じ手。
  //   携帯の二百五十越えは update の遠い組を外す手がそのまま効く・?k1224igack=0 で前）
  ...(/[?&]k1224igack=0(&|$)/.test(globalThis.location?.search || '') ? {} : { k780CapKeep: 16 }),
  // 12/19 04:20 UTC クラウド伊賀の持ち主（K804「15分くらい」：0318〜0403 の十一本中五本が波の中で命二割を切り十分前後で『退』）：
  //   波の大きさを本人の命で加減する（命が八割より少なければ、命の割合に合わせ波を四割まで小さく・強さと兵の作りは同じ・?k1219igahp=0 で前）
  ...(K1219IGAHP_OFF ? {} : { k780Live: (rt, live) => {
    const pu = rt.player?.u, S = rt._k780j;
    if (!pu?.alive || !S?.size) return live;
    const r = pu.hp / (pu.maxHp || 1);
    if (r >= 0.8) return live;
    const n = Math.max(6, Math.round(S.size * Math.max(0.4, r / 0.8)));
    (S.log || (S.log = [])).push(`${rt.t | 0}:命${Math.round(r * 100)}波${n}`);
    return Math.max(live, 248 - n);
  } }),
  k780Start: (rt) => {
    if (!K1212IGAROOM_OFF && rt.player?.u && rt.army.despawn) igaWaveRoom(rt, null, 40, '伊前');
    // 12/19 17:50 UTC クラウド伊賀の持ち主（K804 十五分：act bot --mobile 1731 は受けた傷の弓118 が一番多く、波の間に命78→41 で 544秒〔九分〕『退』）：
    //   波の組・三十m 内の組の本人への四割は刃と鉄砲にしか効かず、矢は素のままだった→ 逆寄せの間だけ矢にも群の本人への倍を掛ける
    //   （共通の arrowGroupMult・諏訪原と同じ・軽くする向きだけ・弓の数と味方への矢は同じ・?k1219igaar=0 で前）
    if (!K1219IGAAR_OFF) { if (rt.def) rt.def.arrowGroupMult = true; if (rt.world?.def) rt.world.def.arrowGroupMult = true; }
  },
  // 夜討ちを終えて山を往復する段は、戦全体の八分で途切れさせない。
  // 移動は実際の前進で猶予を更新する。立ち止まりと各段の上限は残す。
  pacingWait: (rt) => {
    const F = rt.flags;
    const C = F.dp?.on ? F.dp.cur : null;
    if (!F.ending && (F.step === 2 && F.bridgeStarted == null || C?.s.kind === 'move')) {
      const q = F.marchPacing || (F.marchPacing = { road: {}, step: -1, part: null, best: -Infinity, at: 0 });
      roadPoint(rt.player.u.pos, q.road);
      const progress = F.step === 2.5 ? -q.road.s : q.road.s;
      if (q.step !== F.step || q.part !== C) {
        q.step = F.step; q.part = C; q.best = progress; q.at = rt.t;
      } else if (progress > q.best + 0.1) { q.best = progress; q.at = rt.t; }
      // 移動先を選ぶ札が出ている間は、足が止まったことを放置と数えない。
      return (rt._warpBtn || rt.t - q.at < 90) && rt.t - (C?.t0 ?? F.stepT) < 420;
    }
    // 到着後の護衛・迎撃は、その段の開始から数える。
    if (!F.ending && C) return rt.t - C.t0 < 240;
    if (!F.ending && F.step === 2 && F.bridgeStarted != null) return rt.t - F.bridgeStarted < 90;
    const allowance = F.step === 2 || F.step === 2.5 ? 240 : F.step === 3 ? 300 : F.step === 3.5 ? 150 : 0;
    return !F.ending && allowance > 0 && rt.t - F.stepT < allowance;
  },
  // 守る陣から離脱する意味にせず、危ない一撃を避ける印だと伝える。
  retreatGuideLabel: (rt, reached) => reached
    ? rt.player.u.pos.z < APPROACH[0][1] ? '山道で敵を防げ' : '麓の陣で敵を防げ' :
    rt.player.u.pos.z < APPROACH[0][1] ? rt.flags.step === 2.5 ? '来た道を戻り、麓へ退け' : '槍を避け、印へ下がれ' : '味方の後ろへ下がれ',
  retreatPointAllowed: igaRetreatPointAllowed,
  retreatPathAllowed: igaRetreatPathAllowed,
  // 回避でも同じ踏み面を調べ、平らに見える隣の切岸へ近道させない。
  dodgePointAllowed: igaRetreatPointAllowed,
  dodgeAvoidNotices: true, avoidCenteredDodgeNotice: true,
  // 坂では視点が道に沿って補正される。本人基準の左右を画面へ書かず、実際の印へ導く。
  escapePlaceLabel: (_rt, rain) => rain ? '矢を避け、印の所へ' : '印の所へよけよ',
  keepRetreatReason: true, // 歩数を添える時も、退く理由を旗だけの指示へ置き換えない。
  keepWoundRetreatReason: true, // 足の傷でも「旗まで」に戻さず、同じ退避先を言葉で伝える。
  retreatForLimbWounds: false, // 止血後の手足の傷だけで、陣を守る下知を退避へ替え続けない。
  dodgeLabel: (_rt, direction, rain) => direction ? direction.replace(/にげる/g, '下がる') : rain ? '◇ 矢の外の印へ' : '◇ 印の所へ下がれ',
  botBrainDepth: true, // 守る段も、比自山の持ち場に沿った迎撃を使う。
  // 城内の確認は実際の到着を必要とする。放置しても城を押さえた扱いにしない。
  taisho: { a: null, b: null }, // この城で百地丹波を討つ筋にはしない。
  spawn: { x: 6, z: 50, heading: Math.PI },
  noFieldMap: true,   // 稲生の標準：小さな地図は出さず、行き先のピンと敵の印に絞る
  playerRegen: 0.02,   // 稲生の標準：戦っていない間は命が戻り、血も止まる（player_hurt.js）
  playerTaken: 1,   // 11/19 伊賀の持ち主：0.75 は player_hurt.js で八割に切り上がる（K360⑦）。足軽大将候補の戦で、act bot 三本の受けた傷が七分で 26・21・1（命110）・「簡単すぎる」三本続き→並の傷に戻す（初陣の稲生は六割のまま）
  // 身の回りの当時の場（timeslip_field.js）。天正九年九月は今の十月末・秋の夜。
  // 乾いた山の土に、夜討ちで踏み荒らした陣の口・土橋への道。伊賀衆の矢と、倒れた槍・脱げた陣笠。枯れかけた薄（すすき）。
  timeslip: {
    wet: 0, dust: 0.35, trample: 0.25, debris: 1, arrows: 0.9,
    grass: 0x968c5c, grassTints: [0xffffff, 0xe2d4a0, 0xb8b088], grassH: 1.1, tallGrass: 0.3,
    grassShape: 'blade', grassLift: 0.18, // 10/31 足元の草を板の絵でなく細い葉の株に。夜でも黒い針の影にしない。
    flagColors: [0xe6dfcc, 0x24211e, 0x4a3a2c], hazeColor: 0x3a4250,
    fights: [[CAMP.x, CAMP.z - 30, 34], [0, -48, 26], [SHU.x, SHU.z, 24]],
  },
  world: {
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    compactScenery: true,
    strictFireOrders: true, // 帰陣の撃ち止め中は、近い本人にも矢を射直さない。
    seed: 15819, moveLim: 470, groundHalf: 480,
    // 切岸でも兵・木・視点の足場を描く面にそろえる。伊賀だけ標準の格子を保つ。
    keepTerrainGrid: true, terrainTriangles: true,
    // 建物よけ・近景の視点切替の後にも、同じ山道から見直す。
    terrainContactView: true,
    // 木と草も細かい坂の表面へ置く。配置後に地面だけ削ると宙に残る。
    prepareTerrain: igaRoadGround,
    time: 'night',
    // 11/18 ⑥悪い所2：夜明けの霧の土橋の坂で、兵の具足が黒い影になり顔と色が読めない（写真 owner1118_200s）。
    // 昼の面の補光の下限を〇・三五から〇・六へ（夜は月の補光〇・六と同じ上限なので、夜の暗さは変えない）。
    unitCloudFill: 0.6,
    enemyOwnLook: true,
    unitNightScale: 0.6, // 10/31 草地だけ明るく兵が黒かった。縁の照りが出ない強さで、漆と布の面へ月の返りを残す。
    nightFill: 0.2, // 11/6 fix61（四6）：夜が曇りの昼の明るさに見えた。月と空の返りを下げ、篝火と燃える小屋で読ませる。
    nightFillMin: 0.2, // 天候の更新でも共通の下限〇・四へ戻さず、伊賀の夜の補助光を保つ。
    // 月の向いた面は保ち、軒下と火から離れた土を一様に照らさない。
    nightMoonMin: IGA_NIGHT.sunI, // 共通の最低値で月光を昼のように強めず、伊賀の夜色を保つ。
    nightMoonFloor: IGA_NIGHT.sunI, // 天気の更新でも月を最低〇・五まで明るく戻さない。
    contactShadows: true, // 味方・本人の足元にも、共通の柔らかい陰を使う。
    infantryWeight: true, // 前後の列へ膝と腰の踏ん張りを渡す。攻撃の間と兵数は保つ。
    longHoro: 'round', // 使番の母衣は背に負う籠。既存の丸い形を近景・遠景とも使う。
    roundedFire: true, // 軒の火も既存の丸い舌を使い、板の輪郭を和らげる。
    naturalArrowRain: true, noGroundArrows: true, // 外れ矢を坂へ積まず、飛ぶ矢・兵や木に刺さる矢は残す。
    keepPinnedArrowSize: true, // 胴や馬の拡大率を受け継がず、刺さる前の矢の長さを保つ。
    pinnedArrowAxisScale: true, // 斜めに刺さる矢も、胴の縦横を含めた各軸で実寸を保つ。
    pinnedArrowRenderScale: true, // 親子の行列更新で、描く直前の体格にも矢の実寸を合わせる。
    arrowRainGroundCue: false, // 切岸に沿って伸びる白黒の帯を外す。矢の影・声・退き先の印で知らせる。
    wind: [0.5, 1],
    clothFolds: true,
    autumn: true,
    groundPhoto: { dirt: 'kanegasaki', mudFromSoil: true },   // 10/30 c_ground_photo2：茶の一枚の土を戦ごとの写真（CC0）に。泥も同じ写真で絵は増やさない（林の下の落ち葉の土。金ヶ崎と同じ写真）
    slopeForest: 0.7, // 木を増やさず、山腹に既存の林床・樹冠の斑を使う。大手の踏み跡は残る。
    muddy: 0.25,
    muddyCastleFloor: 0.9, // 曲輪の平場は白っぽい砂利にせず湿った土に。
    softEarthCrust: true, stableSlopeGrain: true, // 土塊の升目と、斜面の法線で伸びる縞を残さない。
    subtleMudRelief: true, sparseEarthCrust: true, // 円い窪みを一面に並べず、踏まれた泥と土塊の斑に限る。
    variedMarch: true, strideLimit: 1.1, // 山道の歩調をばらし、逃げ足でも腿と膝を振り上げすぎない。移動速度は保つ。
    livingSpearHedge: true, // 槍の列は保ち、呼吸と押し合いによる手元の揺れだけを一人ずつずらす。
    fallPaceSpread: 0.35, groundedFalls: true, settleSideFalls: true, // 膝が折れる間をずらし、横斬りでは肩から坂の土へ寝かせる。
    contactFalls: true, wetEarthBursts: true, // 体が地へ着いた時に具足の音。湿った土は低く短い泥粒にする。
    bareFallenHats: true, slopeLitter: true, longitudinalSpearFalls: true, // 笠に首布を残さず、長柄は穂先と石突の高さで坂へ寝かせる。
    // 10/31 点付け「地面が一様で暗い土」：乾いた黄土と踏まれた黒土の大きな斑を重ねる（値だけ）。
    tint(x, z, h, c) {
      const dry = .5 + .5 * Math.sin(x * .061 + Math.sin(z * .087) * 2.3) * Math.cos(z * .071 - x * .033);
      const wet = .5 + .5 * Math.sin(x * .107 - Math.cos(z * .083) * 1.8) * Math.sin(z * .121 + x * .047);
      const dryK = Math.min(1, Math.max(0, (dry - .42) / .25)) * .5;
      c.setRGB(c.r + (.42 - c.r) * dryK, c.g + (.34 - c.g) * dryK, c.b + (.2 - c.b) * dryK);
      const wetK = Math.min(1, Math.max(0, (wet - .55) / .25)) * .4 * (1 - dryK);
      c.setRGB(c.r * (1 - wetK) + .1 * wetK, c.g * (1 - wetK) + .082 * wetK, c.b * (1 - wetK) + .06 * wetK);
    },
    terrainTags: true,   // 急斜面・細道・森で速さ・向き変え・疲れが変わる（terrain_tags.js）
    noticeRepeatGap: 32, quietMarch: true,
    // 大手道（南）＋北の搦手・裏の尾根（KITA→KITASOTO）に加え、犬走り（斜面沿いの細道。主郭の周り→北・東の曲輪へ）
    paths: [[[0, 150], ...APPROACH], RIDGE, EAST, ...PEOPLE_PATHS],
    // 11/22 クラウド 伊賀の持ち主（K582：描かずの見張りで、坂を寄せる遠い『伊賀衆の備 2 一』10人が道の折れ目の同じ一点を行き先に返され、
    //   161秒 (14,-63) で四十五組のうち三十五組が重なって歩いた＝十人が一人に見える）：寄せる（attack・move）遠い兵も、道の折れ目へ回された時は持ち場の番号で一歩ずつずらす（'all'）
    farSpread: 'all', moveWay: igaWay, fleeWay: igaFleeWay, combatSpace: igaCombatSpace,
    height,
    clear: (x, z) => campClearing(x, z) || peopleClearing(x, z) || HIJIYAMA_PLAN.kuruwa.some(k => inPoly(k.poly, x, z)) || Math.hypot(x - FORT.x, z - FORT.z) < FORT.r + 8
      || Math.hypot(x - KITA.x, z - KITA.z) < 14 || Math.hypot(x - KITASOTO.x, z - KITASOTO.z) < 13 || Math.hypot(x - HIGASHI.x, z - HIGASHI.z) < 13
      || (Math.abs(x) < 18 && z < 0 && z > KITAEND.z - 40) || Math.hypot(x - NAGATA.x, z - NAGATA.z) < 16 || Math.hypot(x - ASAYA.x, z - ASAYA.z) < 16,
    // 大きな円錐の葉を、既存の枝葉の房へ替える。形と材質は林で共用する。
    trees: 680, thickTrees: true, branchFoliage: true, unevenCrowns: true, nearCedarBranches: true,
    // 朝の遠い林にも近景と同じ緑を残す。木の本数・形・描画回数は増やさない。
    farTreeTint: new THREE.Color(0.8, 0.95, 0.7),
    // 全戦確認の朝の白い膜：山頂にも残る地霧を薄め、曲輪と林の奥行きを残す。
    // 共通の距離の霞・夜の暗さは保ち、霧の枚数だけを既存の設定で減らす。
    groundMistScale: 0.35,
    // 手本（docs/layout-ref/iga）の盆地は草が厚い。陣の野が刈った芝の一枚に見えないよう、下草を増やし道肩へ寄せる（10/29）。
    tufts: 3200, tuftTint: 0x928779, roadsideGrass: true, curvedNearGrass: true,
    treeDensity: (x, z) => (campClearing(x, z) || peopleClearing(x, z) || igaCrowdClear(x, z) || HIJIYAMA_PLAN.kuruwa.some(k => inPoly(k.poly, x, z))) ? 0 : ((Math.abs(x) < 20 && z < -80 && z > KITAEND.z - 40) || Math.hypot(x - HIGASHI.x, z - HIGASHI.z) < 16) ? 0.1 : 1,
    // 盆地・丘陵・森の伊賀。山城だけでなく、山麓の集落（小屋二つ）と、長田丸・朝屋丸の小城館の森
    groves: [{ x: -76, z: 30, r: 14, n: 22 }, { x: 76, z: 10, r: 14, n: 22 }, { x: NAGATA.x, z: NAGATA.z, r: 16, n: 18 }, { x: ASAYA.x, z: ASAYA.z, r: 16, n: 18 }],
    fleeOut: (x, z, team) => team === 1 && (z < KITAEND.z - 24 || x < -90 || x > 150),
  },

  *setup(rt) {
    yield 1; const W = rt.world;
    const F = rt.flags;
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と矢・秋の薄（def.timeslip）
    yield 1; if (rt.def) rt.def.arrowGroupMult = false;   // 12/19：逆寄せの間だけ立てる（k780Start）。前の回の残りを消す
    if (W?.def) W.def.arrowGroupMult = false;
    // 伊賀専用の折り返し・小地図との間隔・消火札の配置を有効にする。
    rt.hud.root.classList.add('iga');
    igaSightGuides(rt);
    // 秋の夜空の星を雪粒ほど大きくしない。空の形と月明かりは共通のまま。
    if (W.stars) { W.stars.material.size = 0.18; W.stars.material.opacity = 0.12; }
    yield 1; igaGroundDetail(rt);
    yield 1; igaUnderbrush(W); yield 1; igaFarRidges(W);
    // 足もとの草だけが月明かりを強く返していた。伊賀で作った草の材質を一度だけ落ち着かせる。
    const grassMap = W.nearGrass?.material.map, grassMats = new Set();
    if (grassMap) W.scene.traverse((m) => {
      const mat = m.material;
      if (!mat || mat.map !== grassMap || grassMats.has(mat)) return;
      grassMats.add(mat); mat.color.multiplyScalar(0.55); mat.envMapIntensity = 0.3;
    });
    igaSlopeCamera(rt);
    igaHoroDetail(rt);
    // 12/12 クラウド 伊賀の持ち主（全アカウント最優先・重さ）：_f19_hikkakari（描かず・iPhone 横の真似）の 323.1秒 199ms＝空城の朝に
    //   丹羽長秀（48ms）・滝川一益（73ms）の馬上の姿を一人目で作っていた。読み込みの間に同じ姿を一度作り（形・布・馬の覚えを満たす）、一行ごとに一コマ返す。
    yield* prewarmSteps(rt, [
      { team: 0, list: [{ type: 'busho', n: 1, o: { name: '丹羽長秀', horse: true, flag: NIWA.flag } }, { type: 'samurai', n: 3, o: { keep: true } }] },
      { team: 0, list: [{ type: 'busho', n: 1, o: { name: '滝川一益', horse: true, flag: 'takigawa' } }, { type: 'samurai', n: 3, o: { keep: true } }] },
    ]);
    // 刺さった矢の実寸は共通の行列更新で保つ。描画前に全矢を調べ直す必要はない。
    yield 1; igaRaidGrace(rt);
    // 矢を避ける印にも山道の足場検査を渡す。候補と途中の点は既存の入れ物を使う。
    rt.army.hooks.rainEscapePointAllowed = (point) => igaRetreatPointAllowed(rt, point);
    // 共通の背後・刃・側面の知らせも、この夜討ちでは一つに束ねる。
    const bark = rt.bark;
    rt.bark = function (text, warn) {
      text = text.replace(/影から出よ/g, '矢が落ちる所を離れよ');
      // 陣を守る下知と、共通の追撃の掛け声を食い違わせない。
      if (igaHoldingRaid(rt) && /突け、突け|槍を揃えよ.*かかれ|腰を落とせ.*ひるむな|ここが死に場所/.test(text)) {
        return bark.call(this, igaNeedsTreatment(rt) ? '味方の後ろへ下がれ。旗本のそばで血を止めよ' :
          '丹羽の列で迎えよ。林へ追うな', false);
      }
      if ((igaHoldingRaid(rt) || F.step === 2 || F.step === 2.5) && /休ませるな|今のうちに寄せよ|背を見せた.*追え|備えが戻る前に押せ/.test(text)) {
        return bark.call(this, F.step === 2 ? '土橋の味方を守れ。敵を追って列を離れるな' :
          F.step === 2.5 ? '来た道を戻り、麓の陣へ退け' : '敵を追うな。丹羽の兵のそばで迎えよ', false);
      }
      if (igaHoldingRaid(rt) && /後ろ(?:だ|に敵|で足音|から敵)|[左右]手から敵|刃が光った|大きく振りかぶった/.test(text)) {
        igaRaidNotice(rt); return;
      }
      return bark.call(this, text, warn);
    };
    const onRearApproach = rt.army.hooks.onRearApproach;
    rt.army.hooks.onRearApproach = (u, target) => {
      if (igaHoldingRaid(rt)) igaRaidNotice(rt, u);
      else onRearApproach?.(u, target);
    };
    const onWindup = rt.army.hooks.onWindup;
    rt.army.hooks.onWindup = (u, target) => {
      if (!igaHoldingRaid(rt) || !target.isPlayer || u.atk?.ranged || u.atk?.bow) return onWindup?.(u, target);
      rt.army.rearWindup(u, target);
      const dx = u.pos.x - target.pos.x, dz = u.pos.z - target.pos.z;
      if ((dx * Math.sin(target.heading) + dz * Math.cos(target.heading)) / (Math.hypot(dx, dz) || 1) >= 0.5) return;
      if (!u.igaFlankWarned) {
        u.igaFlankWarned = true;
        if (u.atk && !u.atk.ranged && !u.atk.bow) { u.atk.t = Math.max(u.atk.t, 0.6); u.atk.dur = Math.max(u.atk.dur, 0.6); }
      }
      igaRaidNotice(rt, u);
      rt.army.play('step', u.pos, 0.9);
      rt.hud.damageFrom(Math.atan2(u.pos.x - target.pos.x, u.pos.z - target.pos.z) - rt.player.yaw);
    };
    yield 1; igaAllyDress(rt);
    igaLooseRanks(rt);
    // 伊賀衆は手で下知を伝える。味方の合図は既存のまま、敵の音と反復だけを止める。
    const onSignal = rt.army.hooks.onSignal;
    rt.army.hooks.onSignal = (g, kind, at) => {
      if (g.team !== 1) return onSignal?.(g, kind, at);
      if (!rt.over && !g.ambush && rt.distTo(at) < 24 &&
          !(F.igaSignalAt > rt.t) && (F.igaSignalN || 0) < 2) {
        F.igaSignalAt = rt.t + 45; F.igaSignalN = (F.igaSignalN || 0) + 1;
        rt.bark(kind === 'hike' ? '伊賀の者が手で合図し、退いてゆく' : kind === 'tomare' ? '伊賀の者が手で合図し、足を止めた' : '伊賀の者が手で合図し、寄せてくる');
      }
      return false;
    };
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    F.hist = { castleSite: 'HIST_A', nightRaid: 'HIST_B', emptyCastle: 'HIST_B', nagata: 'HIST_B', asaya: 'HIST_B', approach: 'GAME_C', distantFires: 'GAME_C', ridgeHq: 'GAME_C' };
    F.step = 0; F.ek = 0; F.ak = 0; F.doused = 0;
    F.raidRest = { x: 4, z: 66 }; // 陣口から離れた小屋の外。旗本を前へ置いて手当てを守る。
    rt.army.igaFront = [];
    rt._rfN = 3; // 共通の段処理による、出所のない新手をこの戦では出さない。
    yield 1; const cameraFence = igaCameraFence(W);
    // ---- 丹羽の陣：陣幕と小屋 ----
    // 比自山を囲む堀秀政の陣。信雄の総本陣とは分ける。
    // 幕を中央の消火・迎撃の道から外し、東奥の本陣へ寄せる。
    // 11/4 jin（kaito AR3・AV7）：囲みの大将は後方の陣幕の内で床几に座り（徒・動かない）、旗本に守られて前に出ない。
    // 11/18 17:45 UTC 伊賀の持ち主：旗本を二十五人にすると igaEnemy の実兵の枠（味方込み二百四十）から敵が十人減るので十五のまま。
    yield 1; F.honjin = yield* campK(rt, { x: CAMP.x + 24, z: CAMP.z + 56, facing: Math.PI, team: 0, faction: 'oda', mon: 'hori', guardFlag: 'hori' /* 堀の旗本は堀の旗（K365 11/19） */, general: null, guard: 15, reserve: 260, runTo: { x: 24, z: 76 } });
    yield 1; {
      F.honjin.guard.name = '堀秀政の旗本';
      const g = rt.army.addGroup({ team: 0, faction: 'oda', order: 'hold', name: '堀秀政の本陣', anchor: { x: CAMP.x + 24, z: CAMP.z + 50 },
        facing: Math.PI, aggro: 0, width: 1, morale: 100, noRout: true, fixed: true, noAI: true });
      yield* rt.army.spawnK(g, [{ type: 'busho', n: 1, o: { name: '堀秀政', invuln: true, horse: false, hat: 'kabuto_m', haori: 0x6a1d2a } }]);
      F.honjin.general = g.units[0] || null;
      if (F.honjin.general) { g.leader = F.honjin.general; F.honjin.general._crouch = true; F.honjin.general._nest = true; }
    }
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 本陣の大将は陣で下知する。自動の出撃で閉じた木戸へ追わせず、近づいた敵は迎え撃つ。
    if (F.honjin.general) {
      const g = F.honjin.general.group; g.stay = true; g.noAI = true;
      g.anchor = { x: CAMP.x + 24, z: CAMP.z + 56 };
      g.order = 'hold'; g.guard = true; g.guardSight = 12; g.guardLeash = 8; g.seekRange = 8;
    }
    // 夜の番も最初から本陣の奥に置く。包囲の夜になって兵を新しく作らない。
    yield 1; F.nightWatch = yield* allyGroupK(rt, { fixed: true, noAI: true, formation: 'yari', guard: true, guardLeash: 4, name: '堀の控えの組', anchor: { x: 6, z: 66 }, facing: Math.PI, width: 6, spacing: 0.9, aggro: 7, seekRange: 7, noRout: true },
      // K1749（kaito 12/28「10こえるように」）：信長公記 巻十四が天正九年九月三日の伊賀攻めの諸口に挙げる将を、名の無い侍と一人ずつ替える（人数は同じ・?k1749ig=0 で前）
      dress([IGA_MEI('進藤賢盛'), { type: 'ashigaru', n: 11 }], ODA));
    yield 1; F.huts = [[-20, 30, 0.1], [18, 26, -0.2], [-8, 60, 0.2], [26, 56, 0]].map(([x, z, r]) => {
      const m = igaHut(W, x, z, 7, 5, r, { wall: 0x6e5a40,
        interior: { name: '陣の兵の小屋', kind: 'nagaya', profile: 'iga', team: 0 } });
      rt.scene.add(m); return { x, z, m, cos: Math.cos(r), sin: Math.sin(r) };
    });
    yield 1; igaVillage(rt);
    yield 1; igaFootDress(rt);
    yield 1; igaSandoDress(rt);
    // 陣の輪郭は準備時に作る。大手・東西・裏の寄せ口を空け、夜討ちの筋を塞がない。
    // 11/6 fix61（八1・二1）：北の辺（z12）の杭柵は山裾の高まりに沿って上下し、写真で「崖に掛けた木の回廊の橋」に見えた。北の辺は竹束の列（z15.5）で守る。
    for (const seg of IGA_CAMP_FENCE) {
      // 低く透ける杭柵を地面に沿わせる。厚い柵が陣の北の高まりを越えて、太い線の太鼓橋に見えていた（10/28）。
      yield 1; rt.scene.add(cameraFence(W, seg, { h: 1.3, solid: true, openFence: true, lightFence: true, terrainRails: true, noBrace: true }));
    }
    // 丹羽の直違は交差する二本の筋。模様を消さず、幕は南の開口からだけ通す。
    // 準備の末尾で拾う陣の迂回路にも、この幕の当たりを含める。
    for (const x of [-35, 35]) rt.scene.add(jinmaku(W, x, 66, 4, 10, 4, { mon: 'sujikai' }));
    // 比自山の裾の篝火（城方の見張り）。
    // 11/6 fix61（四5・二1）：裾に横一直線に置いた土塁と柵は、坂に沿って上下して「崖に掛けた木の回廊の橋」に見えた。城の守りは山上の曲輪の柵と土塁に限る。
    {
      const footFires = [[-15, 10.5], [15, 10.5], [-31, 10.5], [30, 10.5]];
      yield 1; rt.scene.add(kagaribiBatch(W, footFires));
      // 土塁の肩と柵の杭が持ち場から読めるよう、裾の火は広く照らす。
      for (const [x, z] of footFires) W.addFire(x, z, { torch: true, h: 1.5, lightRadius: 16, lightStrength: 9 });
    }
    // 陣の前（南の柵の内）に竹束を並べ、俵と幟を置く（持ち場から最初に見える所。取りまとめ 10/28）。
    // 歩く当たりは外し、竹束が矢弾を止める当たりだけ残す。
    {
      const s0 = SOLIDS.length;
      for (const x of [-34, -31.6, -29.2, -26.8, -24.4, -18, -15.6, 15.6, 18, 24.4, 26.8, 29.2, 31.6, 34]) {
        yield 1; rt.scene.add(takataba(W, x, 15.5, Math.PI));
        addMissileCover(rt.army, { x, z: 15.5, rot: Math.PI, hw: 0.95, hd: 0.3, h: 1.7 });
      }
      for (const [x, z, r] of [[-22, 22, .3], [22, 21, -.2], [-30, 46, .1], [30, 47, 1.4]]) rt.scene.add(tawara(W, x, z, r, 6));
      for (const [x, z] of [[-21, 17], [-12, 17], [12, 17], [21, 17], [-28, 38], [28, 38]]) rt.scene.add(igaNobori(W, x, z, 'sujikai', 5.5));
      SOLIDS.splice(s0);
    }
    // 携帯でも光の枠は共通の二つのまま。寄せ口を横切る実兵の姿と空き地を照らす。
    // 東西の寄せ口の中心線へ薪を置かない。後列まで柵の切れ目を歩ける幅を残す。
    yield 1; for (const [x, z] of [[-44, 16], [44, 16], [-44, 64], [44, 64], [-28, 76], [8, 76], [-8, 14], [8, 14], [-48, 34], [48, 42], [-12, -12], [12, -12]]) {
      yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z, { size: 0.9 });
    }
    // 荷は小屋の脇へ寄せる。陣口の中央や裏から寄せる兵の道を塞がない。
    rt.scene.add(tawara(W, -26, 34, 0.3, 6), tawara(W, 26, 66, -0.2, 5));
    for (const [x, z] of [[-10, 20], [10, 20], [-34, 30], [34, 34]]) rt.scene.add(igaNobori(W, x, z, NIWA.flag, 6));
    for (const [x, z] of [[-4, 44], [14, 40]]) { yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z); }
    igaCampDetails(rt);
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 比自山城：主郭→北の尾根曲輪→堀切→北外郭、主郭→堀切→東の脇曲輪（一本道でない）。南の大手だけ手組みの木戸 ----
    // 山腹の囲いは低い透ける木柵。斜面を登る板塀が黒い太鼓橋のように見えないようにする。
    // 曲輪の輪郭・虎口・当たりは保ち、既存の杭と横木を静止物の束へまとめる。
    const southCourts = new Set(['minami', 'minaminishi', 'minamihigashi', 'minamishikaku']);
    // 坂の逆茂木は枝先まで同じ足場に収まる所だけ。谷へ長い幹を架けず、道も空ける。
    const castlePlan = { ...HIJIYAMA_PLAN, terrainBanks: true, sakamogiMaxRise: 2, kuruwa: HIJIYAMA_PLAN.kuruwa.map(k =>
      southCourts.has(k.id) ? { ...k, wallMesh: cameraFence, wallOpt: { ...k.wallOpt, h: 1.4, openFence: true, lightFence: true, terrainRails: true, mound: false, noBrace: true } } : k) };
    igaJinSolids();   // 自動の番所が陣小屋と堂の跡に重ならないよう、先に当たりを置く
    // 1/02 クラウド伊賀の持ち主：全戦共通の本丸の天守（hon_tenshu.js・F85・既定入）が、観音寺跡の主郭（0,-120）に三重の望楼型の天守を建てていた。
    //   比自山城は伊賀衆が寺の平場を土居と柵で固めた山城で、石垣・天守は無い（docs/specs/shijitsu/iga.md の「合っている所」）。この戦だけ足さない
    //   （placeHonTenshu は rt._f85honDone を見て一度きりで戻る＝共通の部品は触らない）。本丸が空にならないよう、本堂の跡と陣小屋を置く。?sj0102ten=0 で前
    //   1/02 kaito2 フル三：この印は共通の表（hon_tenshu.js NO_TEN の iga）へ移した（?sj0102ten=0 は表の側で前に戻す）
    yield 1; F.castleC = yield* buildCastlePlanSteps(rt, { ...castlePlan, lifeDense: 1.6, lifeFires: 8, ...(K1226IGS ? { lifeHeightRange: 1.2 } : {}) }, {
      baseHeight: castleTerrain, edgeW: 3, buildSeat: false, life: true,
      // 自動配置の番所も外観だけの箱にせず、主郭と同じ推定復元を使う。
      // 文机・槍掛けと板戸の引きしろが収まる外寸で配置判定し、道・口・兵を避ける。
      // 梁・板間・土間と開閉する板戸は共通の室内へ任せ、内装は近づいた時だけ描く。
      lifeBuildings: { bansho: { size: [8, 6], build: (x, z, w, d, rot) => {
        (F.castleHuts || (F.castleHuts = [])).push({ x, z, w, d, rot });   // 余韻で空き城に火を掛ける（iga/yoin.js）
        rt.scene.add(igaHut(W, x, z, w, d, rot, { wall: 0x6e5a40,
          interior: { name: '曲輪の番所', kind: 'bansho', profile: 'iga', team: 1 } }));
      } } },
    });
    // 土塁は歩く地形に一度だけ盛る。柵の下へ別の土手を重ねない。
    yield 1; for (const s of F.castleC.walls) { s.noTarget = true; s.wall = true; }
    // 北・東の木戸は退去路を開けた冠木門。南だけが台本で閉じる木戸。
    for (const g of HIJIYAMA_PLAN.koguchi) if (g.id !== 'kido_shu') {
      rt.scene.add(kabukimon(W, g.at[0], g.at[1], 5.4, g.id === 'kido_higashi' ? Math.PI / 2 : 0, { doors: false }));
    }
    // 柵と土塁は縄張りの口を共用し、北と東の道を二重の囲いで塞がない。
    F.shikisho = monomi(rt, FORT.x - 9, FORT.z - 12, { team: 1, name: '主郭の物見' });
    // 主郭の南の土塁の上と、大手の小曲輪の口の脇に篝火。夜の土橋の持ち場から、土塁の肩と切岸の面・柵の杭が火に浮かぶ。
    // 篝火の数と場所は遊びの補い。口と坂道の踏み面には置かない。
    const doruiFires = [[-15, -78.4], [-9, -76.2], [9, -76.6], [19, -81], [-6, -56], [6, -56]];
    yield 1; rt.scene.add(kagaribiBatch(W, doruiFires));
    for (const [x, z] of doruiFires) W.addFire(x, z, { torch: true, h: 1.5 });
    // 北へ続く尾根道の幅を空け、退く守備兵と城内を調べる組を通す。
    // 寺跡の番所として推定する。現存の堂と決めつけて本尊を置かない。
    (F.castleHuts || (F.castleHuts = [])).push({ x: SHU.x - 9, z: SHU.z - 4, w: 8, d: 6, rot: 0 });
    rt.scene.add(igaHut(W, SHU.x - 9, SHU.z - 4, 8, 6, 0, { wall: 0x6e5a40,
      interior: { name: '主郭の番所', kind: 'bansho', profile: 'iga', team: 1 } }));
    igaJinKoya(rt);   // 尾根の陣小屋と本堂の跡（K1984・?sj0102jin=0 で前）
    // 遠くの別方向の戦い・火・狼煙：長田丸・朝屋丸のあたり、山の向こう
    yield 1; for (const [x, z, s2] of [[NAGATA.x, NAGATA.z - 30, 2.4], [ASAYA.x, ASAYA.z - 24, 3.2], [-120, -170, 2.0], [140, -150, 2.2]]) { yield 1; W.addSmokeColumn(x, W.heightAt(x, z) + 4, z, { size: s2 }); }
    // 軽い遠景では煙をここで初めて作る。準備の冒頭では材質が無く、補正が飛んでいた。
    // 伊賀の焚き火の煙だけ、白い玉の列を薄い灰の煙へ。共有の煙は変えない。
    const smokeMat = W.smokeCol.pts.material;
    // 色の uniform は共通の時刻更新で毎回替わる。空色への追従を残し、描く時に灰色を掛ける。
    smokeMat.fragmentShader = smokeMat.fragmentShader
      .replace('mix(color, vec3(0.065, 0.058, 0.052), vSoot)', 'mix(color * vec3(0.52, 0.56, 0.62), vec3(0.065, 0.058, 0.052), vSoot)')
      .replace('mix(0.42, 0.62, vSoot)', 'mix(0.18, 0.36, vSoot)');
    smokeMat.needsUpdate = true;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; for (const [x, z] of [[-150, -100], [165, -80]]) { yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z, { h: 0.15 }); }
    const seg = [-2.5, SHU_SOUTH[1], 2.5, SHU_SOUTH[1]];
    F.gate = rt.army.addStruct({ seg, nx: 0, nz: 1, hp: 260, maxHp: 260, armor: 0.2, team: 1, name: '木戸', noTarget: true });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.gz = seg[1];
    const dm = tobira(W, FORT.x, F.gz, seg[2] - seg[0] - 0.2, 0, { h: 2.8 });
    F.gate.mesh = dm;
    // 観音寺跡の主郭。名のある城主・最後の一騎打ちは置かない。
    yield 1; rt.scene.add(dm, kabukimon(W, FORT.x, F.gz, seg[2] - seg[0] + 0.8, 0, { doors: false }), yagura(W, FORT.x + 10, FORT.z + 6));
    // ---- 周りの小城館：長田丸・朝屋丸（連絡の拠点。館の中は取次と座敷の推定復元） ----
    // K1984-2（1/01 雲JP32・docs/specs/shijitsu/iga.md の違いの表）：長田丸・朝屋丸は比自山の城の中の櫓・郭か麓の城の名（説が割れる）で、
    //   「城から 150m 離れた別の二つの館」とする史料は無い。二つの館の名札を名の無い土豪の館にし、土塁は研究の低い方の 2.5m へ（頂点の数・当たり・広さは同じ）。?k1984b=0 で前
    const igaK1984b = !/[?&]k1984b=0(&|$)/.test(globalThis.location?.search || '');
    for (const [S, nm2] of igaK1984b ? [[NAGATA, '西の土豪'], [ASAYA, '東の土豪']] : [[NAGATA, '長田丸'], [ASAYA, '朝屋丸']]) {
      // 館の南向きの戸口へ柵の口を合わせる。零度は柵の頂点にも一致し、必ず開口ができる。
      yield 1; const rr = ringWall(rt, S.x, S.z, 9, { gapAt: 0, gapW: 0.5, team: 1, hp: 1e9, name: nm2 + 'の柵', segLen: 5 });
      for (const s of rr) s.noTarget = true;
      rt.scene.add(igaHut(W, S.x, S.z, 7, 5, 0, { wall: 0x5a4a38,
        interior: { name: nm2 + 'の館', kind: 'yashiki', profile: 'iga', team: 1 } }),
        yagura(W, S.x + 6, S.z - 6), igaNobori(W, S.x - 6, S.z + 6, 'maru', 6));
      // 12/05 クラウド 伊賀の持ち主（本：城の攻め方・つくり方「伊賀・甲賀は村の土豪が築いた方形の小さな城が密集（一辺30〜50m・横堀を巡らす）」）：
      //   柵だけの丸い囲いでは館に見えなかった。一辺三十四m の方形の土塁を外に巡らし、南の戸口だけ六m 空ける。四辺を一つの形へ束ね、描く回数は一つ。
      const bank = [], hw = 17;
      let bankMat = null;
      for (const [ax, az, bx, bz, nx, nz] of [[-hw, -hw, hw, -hw, 0, 1], [hw, -hw, hw, hw, -1, 0], [-hw, hw, -hw, -hw, 1, 0],
        [-hw, hw, -3, hw, 0, -1], [3, hw, hw, hw, 0, -1]]) {
        // 内と外の両の法を背中合わせに置く（片側だけだと外が一m半の立った壁＝箱に見えた）。
        for (const k of [1, -1]) {
          const m = dorui(W, [S.x + ax, S.z + az, S.x + bx, S.z + bz], nx * k, nz * k, { w: SJ1984B ? 4.4 : 3.2, h: SJ1984B ? 2.5 : 1.5, capEnds: true });
          bank.push(m.geometry); bankMat = m.material;
        }
        // 盛り土を素通りしない（K168）。馬踏の線に当たりを置く。
        solidSeg(S.x + ax, S.z + az, S.x + bx, S.z + bz, 1.6);
      }
      const bankMesh = new THREE.Mesh(mergeGeometries(bank), bankMat);
      for (const g of bank) g.dispose();
      bankMesh.receiveShadow = true; bankMesh.matrixAutoUpdate = false;
      rt.scene.add(bankMesh);
    }
    // 1/02 クラウド伊賀の持ち主（docs/specs/shijitsu/iga.md の違いの表「南の端の土塁」・紙 docs/specs/iga_mei_0102.md）：南端の大きな堀切は土塁を伴う（踏査）。
    //   土橋の道（x±8）と大手の小曲輪（x±14）に掛からない、堀切の城側の肩（z=-53.5・堀の縁 -50.75 に掛けない。左右の曲輪の口 x±32 にも掛けない）の左右にだけ低い土塁を盛る。二本を一つの形に束ね描く回数は一つ。?sj0102dorui=0 で前
    if (typeof location === 'undefined' || !/[?&]sj0102dorui=0(&|$)/.test(location.search)) {
      const bank = [];
      let bankMat = null;
      for (const [ax, bx] of [[-30, -16], [16, 30]]) {
        for (const k of [1, -1]) {
          const m = dorui(W, [ax, -53.5, bx, -53.5], 0, k, { w: 2.8, h: 1.4, capEnds: true });
          bank.push(m.geometry); bankMat = m.material;
        }
        solidSeg(ax, -53.5, bx, -53.5, 1.2);
      }
      const bankMesh = new THREE.Mesh(mergeGeometries(bank), bankMat);
      for (const g of bank) g.dispose();
      bankMesh.receiveShadow = true; bankMesh.matrixAutoUpdate = false;
      rt.scene.add(bankMesh);
    }
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 丹羽長秀の手（自分の持ち場）、筒井の手、木戸を破る組 ----
    yield 1; F.niwa = yield* allyGroupK(rt, { fixed: true, formation: 'ring', guard: true, guardLeash: 8, name: '蒲生忠三郎の手', anchor: { x: 0, z: 36 }, facing: Math.PI, width: 14, aggro: 10, noRout: false },
      dress([{ type: 'busho', n: 1, o: { name: '蒲生忠三郎', invuln: true, horse: true, haori: 0x2a2622 } }, IGA_MEI('阿閉貞征'), IGA_MEI('多賀常則'), { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 20 }, { type: 'gun', n: 6 }], ODA));
    // 11/6 fix4：蒲生の手に丹羽の直違を持たせない（他家の旗）。蒲生の対い鶴の紋が共通の紋の表に無いので、東の包囲陣と同じ織田の木瓜にする（real_common へ）。
    F.niwaU = F.niwa.units[0];
    yield 1; F.tsutsui = yield* allyGroupK(rt, { fixed: true, formation: 'line', guard: true, guardLeash: 12, name: '西の押さえの組', anchor: { x: -26, z: 40 }, facing: Math.PI, width: 12, aggro: 10, noRout: false },
      dress([IGA_MEI('山崎片家'), { type: 'ashigaru', n: 14 }], ODA));
    F.ram = yield* allyGroupK(rt, { fixed: true, noAI: true, order: 'hold', guard: true, guardLeash: 6, seekRange: 6, name: '木戸を破る組', anchor: { x: 20, z: 44 }, facing: Math.PI, width: 5, aggro: 3, noRout: false, formation: 'column' },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12, o: { hat: 'jingasa_n' } }], ODA));
    F.oda = [F.niwa, F.tsutsui, F.ram];
    F.niwa.leader = F.niwaU;
    yield 1; for (const g of F.oda) { g.defMult = 1; g.dmgMult = 1; }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: 10, z: 48 }, Math.PI, [{ kind: 'spear', n }]);
    // 旗本は幕の南側から西の外へ回って持ち場へ。要だけ陣口へ移すと、
    // 十五人が幕を斜めに横切ろうとして西の幕際へ重なってしまう。
    const campGuard = F.honjin.guard;
    campGuard.noAI = true; campGuard.guard = campGuard.guardOn = false;
    campGuard.order = 'path'; campGuard.pathIdx = 1;
    campGuard.path = [[campGuard.anchor.x, campGuard.anchor.z], [8, 110], [8, 80], [CAMP.x + 6, CAMP.z + 7]];
    campGuard.formation = 'column'; campGuard.colW = 2;
    campGuard.roadColumn = campGuard.followColumnRoad = true;
    campGuard.fire = false;
    campGuard.onArrive = (g) => {
      g.order = 'hold'; g.path = null; g.roadColumn = false;
      g.formation = 'line'; g.width = 8; g.facing = Math.PI;
      g.guard = g.guardOn = true; g.guardLeash = 10; g.fire = true; g._fitAt = 0;
    };
    yield 1; F.jinHosts = yield* buildSonaeK(rt, this.jinkei);
    // 夜討ちの全組を準備時に林へ置く。時刻で新しく湧かせず、同じ兵へ進撃を命じる。
    F.raiders = [igaEnemy(rt, 6, 28, 12, '陣の口から寄せる伊賀衆'), igaEnemy(rt, 48, 50, 10, '東から忍び寄る伊賀衆'), igaEnemy(rt, -30, 95, 10, '裏へ回る伊賀衆')];  // 11/18 ム三：夜討ちの段（45〜158秒）本人の前の敵が1〜4人で百秒立つ（POSLOG）。後の二組を五→十人に
    // 11/18 夜50-08（描かずの通し：東の組が出る前の56秒に林で味方に討たれた）。二番手・三番手は寄せるまで林に潜ませ、
    //   味方に狙わせない。igaLurk の印で gone() には残る兵として数え、夜討ちの段が十秒で終わらないようにする。
    for (const g of F.raiders.slice(1)) for (const u of g.units) { u.noTarget = true; u.igaLurk = true; }
    // 12/19 12:00 UTC クラウド伊賀の持ち主（段1 夜討ちの本人の討ち0〜2）：一番手は陣の中 (6,28) で潜まずに立ち、本人が陣へ着いた
    //   物見の間（段0・寄せの前）に蒲生の手・陣口の先手・鉄砲組に一〜六秒で七人討たれていた（描かずの数え：死んだ所と周りの組）。
    //   一番手も寄せるまで同じ所に潜ませ、狙わせず狙わない（陣口の外 (6,6) へ出すと、寄せの途中で陣口の備に討たれ本人へ来なかった）。igaAdvance が寄せる時に戻す（人数・刃・寄せ先は同じ・?k1219igard=0 で前）
    yield 1; if (!K1219IGARD_OFF) {
      const g = F.raiders[0];
      g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.noTarget = true; u.igaLurk = true; }
    }
    F.waveA = [igaEnemy(rt, 48, 25, 8, '東の林の伊賀衆'), igaEnemy(rt, -48, 50, 8, '西の林の伊賀衆'), igaEnemy(rt, -16, 100, 6, '陣の裏の伊賀衆')];   // 10/30 陣口の斬り合いへ人数を回す（9・9・8→6）。11/18 iga-owner-1118c：act bot「12分で11人・斬り合う相手が少ない」→左右の林を8人へ
    // 12/05 クラウド 伊賀の持ち主（描かずの通し：K474 の自動の進軍で本人は陣の裏の道 (0,122) から歩き出す。その道の脇 (0,96) に潜む
    //   「陣の裏の伊賀衆」六人が一秒で本人を狙い、立って札を読むだけの人は七秒で命が百→三十五、十秒で討たれた＝物見の段の前に終わる）。
    //   潜む所を道から十六m 西の林 (-16,100) へずらし（列と本人がそばを歩かない）、陣口の段で igaAdvance が寄せるまで本人も味方も狙わない（寄せる時に aggro と狙える身は戻る）
    yield 1; { const r = F.waveA[2]; r.aggro = 0; r.seekRange = 0; for (const u of r.units) { u.noTarget = true; u.igaLurk = true; } }
    F.waveB = [igaEnemy(rt, -34, 24, 11, '西の谷から寄せる伊賀衆'), igaEnemy(rt, 34, 50, 11, '東の林から寄せる伊賀衆')];   // 夜討ちの伏兵は最初から林の手前に置き、場面替えで飛ばさない。
    // 11/18 夜50-08（描かずの通し：包囲の夜の二組22人が、昼の間に林で東西の味方に見つかって討たれ、
    //   夜の段は山道の十人だけ・本人のそば十二歩は0人で三十秒）。夜まで林に潜ませ、寄せる時に igaAdvance で狙える身に戻す。
    for (const g of F.waveB) for (const u of g.units) u.noTarget = true;
    // 最後の夜討ちの組を率いる既存の一人。史料に無い将名は作らない。
    yield 1; F.igaBoss = F.waveB[1].units.find((u) => u.type === 'samurai') || null;
    // 東の折れ目で待ち、土橋へは踏み面をたどる。林から横切ると切岸で七人が重なった。
    const sallyRoadIndex = BRIDGE_ROAD_INDEX - 2;
    // 11/18 伊賀の持ち主 08:40 UTC（act bot 0818：土橋の段 248秒で討ち取り5・「10分で9人」）：土橋へ打って出る組を七→十一人に。
    //   史実でも第一戦の正面攻めは押し返された。土橋で迎える斬り合いを厚くする（兵の上限は igaEnemy の二百四十で守る）
    // 12/30 23 UTC クラウドし（act bot --mobile 描かず・組の命を一秒ごと）：木戸を破る組の減りは土橋の手前の折れ目で、道の上に潜む林の伊賀衆
    //   （noTarget で組から打ち返せない）に斬られていた（二本で九人のうち五人）。潜む置き場を折れ目 (24,-33) の道から外へ六m に（四本で林の討ちは一人）。?k1230shi5=0 で前
    F.sally = igaEnemy(rt, ...(typeof location !== 'undefined' && /[?&]k1230shi5=0(&|$)/.test(location.search) ? APPROACH[sallyRoadIndex] : [APPROACH[sallyRoadIndex][0] + 6, APPROACH[sallyRoadIndex][1] - 1]), 11, '林の伊賀衆');
    F.sally.igaBridgeApproach = APPROACH.slice(sallyRoadIndex + 1, BRIDGE_ROAD_INDEX);
    // 11/19 伊賀の持ち主（描かずの記録：林の伊賀衆は本人が土橋に着く前、折れ目を登る味方の列に見つかって九人とも討たれ、
    //   土橋で打って出る兵が0人＝土橋の四十秒に斬り合いが無かった）。打って出るまで潜ませ、味方に狙わせない（igaAdvance で戻す）。
    F.sally.aggro = 0;
    yield 1; for (const u of F.sally.units) { u.noTarget = true; u.igaLurk = true; }
    // 主郭の奥からではなく、投石と同じ南の土塁から寄せ手を迎え撃つ。
    F.wallBow = igaEnemy(rt, 0, -58, 8, '土塁の伊賀衆', [{ type: 'bow', n: 6 }, { type: 'gun', n: 2 }]);
    F.wallBow.ambush = false; F.wallBow.aggro = 34; F.wallBow.facing = 0;
    F.wallBow.noAI = false; F.wallBow.guard = true; F.wallBow.guardLeash = 2;
    // 着陣の夜は城を守り、朝の正面攻めが始まるまで矢弾を放たない。
    F.wallBow.holdFire = true; F.wallBow.fire = false;
    // 土橋の手前にも竹束を据える。中央の道は空け、実際に矢弾を止める当たりを残す。
    yield 1; for (const x of [-5, -7.4, 5, 7.4]) rt.scene.add(takataba(W, x, -44, 0));
    // 登りと退きの道を三人ずつが守る。城の放棄後に新手を出さない。
    // 長い折れ目の中ほどへ準備時に置き、実兵の上限は igaEnemy で守る。
    F.roadGuards = [];
    // 12/12 23:30 UTC クラウド伊賀の持ち主（全アカウント最優先の重さ・K564：携帯で開戦から177秒、本物の兵が上限250を越え続け山391。
    //   _k06_capsrc 300 --mobile で山道の伊賀衆十二組三十六人が本人の五十〜九十三m 先で夜の間ずっと伏せて立っていた）：
    //   登りの組は使うのが土橋の段（step 2）から。夜討ちを退けた後（midA・step 1.5）に一コマ一組ずつ立てる。?k1212igarg=0 で前
    if (K1212IGARG_OFF) igaSpawnRoadGuards(rt);
    // 12/15 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：山道の伊賀衆は開戦の時から山道に伏せておく（一コマ一組・本物の兵の枠に三十六人の余りがある時だけ。
    //   余りの無い端末は前の通り土橋の段の前に立てる＝K564 の重さを守る）。?k1214edge=0 で前
    else if (!/[?&]k1214edge=0/.test(location.search)) rt.after(1, () => {
      let real = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.isStruct) real++;
      const lite = real + 36 > realCapOf(rt.def) - 20;   // 枠に余りの無い時は頭の地侍だけ本物で伏せ、残りは段で同じ所に（遠くは軽く・近くで本物）
      for (let q = 0; q < 12; q++) rt.after(q * 0.25, () => { if (!F.ending && !rt.over && F.roadGuards.length < 12) igaSpawnRoadGuards(rt, q, lite); });
    });
    yield 1; F.igun = yield* allyGroupK(rt, { fixed: true, name: '丹羽の鉄砲組', anchor: { x: 14, z: 28 }, facing: Math.PI, formation: 'line', width: 4, aggro: 4 }, dress([{ type: 'gun', n: 6 }], NIWA));
    // 夜討ちの切れ目を埋める二人組。道と陣の外縁へ先に置き、既存の隊の人数を削らない。
    F.raidPatrols = [];
    for (const [x, z] of [[-12, 14], [12, 14], [-12, 72], [12, 72], [-34, 38], [34, 38], APPROACH[1], APPROACH[2]]) {
      yield 1; const g = igaEnemy(rt, x, z, 2, '道に潜む伊賀衆');
      g.aggro = 0;
      for (const u of g.units) u.noTarget = true;
      F.raidPatrols.push(g);
    }
    // 10/30 採点：開戦25秒の画面は味方が並ぶだけで敵が見えなかった。陣の口を向く遊び手の前十〜二十歩で、
    //   陣口へ斬り込んだ伊賀衆と、丹羽の先手が開戦すぐから押し合い斬り合う。夜なので両脇に篝火。人数・位置は推定。
    //   遠い林の組を減らした分だけ置き、本物の兵は二百五十人以内。勝ち負けの数えには入れない。
    F.mouthSally = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 3, name: '陣口の丹羽の先手', anchor: { x: 2, z: 20 }, facing: Math.PI, width: 8, spacing: 0.9, aggro: 7, seekRange: 7, noRout: true },
      dress([IGA_MEI('京極高次'), { type: 'ashigaru', n: 14 }], NIWA));
    yield 1; F.mouthRaid = yield* enemyGroupK(rt, { fixed: true, faction: 'iga', name: '陣口へ斬り込んだ伊賀衆', anchor: { x: 2, z: 14 }, facing: 0, formation: 'yari', width: 8, spacing: 0.9, guard: true, guardLeash: 3,
      order: 'hold', aggro: 7, seekRange: 7, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 0.6 }, dress([{ type: 'samurai', n: 1, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 14 }], IGA));
    F.mouthRaid.noRout = true;   // 最初の四十秒は崩れず陣口で組み合う（update で解く）
    // 開戦25秒の乱戦（10/30 夜）：組み合いを本人の着く陣口（二十五秒で z30 前後）の十〜二十歩先へ出す。本人の肩に近いと夜討ちの二人枠の外の者が離れて行くため。
    //   陣口の伊賀衆は二十八秒まで討たれにくく、先手と押し合い斬り合いを続ける。後からは常の通り（兵の数は同じ）
    F.mouthRaid.defMult = 2.6; yield 1; rt.after(28, () => { if (F.mouthRaid) F.mouthRaid.defMult = 1; });
    F.mouthRaid.igaHome = { x: 0, z: -20 };   // 夜討ちが退く時は、陣口から北の山道へ戻る
    {
      const fires = [[-6, 25.5], [10, 25.5]];
      rt.scene.add(kagaribiBatch(W, fires));
      for (const [x, z] of fires) W.addFire(x, z, { torch: true, h: 1.3 });
    }
    // 陣の中の焚き火。11/4 jin（AV4）：火を囲む軽い遠景の番兵（近づくと消える・動かない）は置かない。
    {
      for (const [x, z] of [[-8, 24], [12, 18]]) { yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z); }
    }
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 11/4 jin（kaito AP9・AV4・AF）：陣口の軽い乱戦・山すその遠景の群れは置かない（近づくと消える見せかけ）。夜討ちは本物の伊賀衆の波だけ。
    F.mouthClashes = []; F.slopeHost = null;

    // 陣幕の線と、見張りの焚き火も置き終えてから、迂回の当たりをそろえる。
    rt.army.igaCampBoxes = SOLIDS.filter((s) => s.z0 > 10).map((s) => {
      const x0 = s.x0 - 0.9, x1 = s.x1 + 0.9, z0 = s.z0 - 0.9, z1 = s.z1 + 0.9;
      return { x0, x1, z0, z1, corners: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }] };
    });
    yield 1; for (const box of rt.army.igaCampBoxes) {
      yield 1; box.links = new Uint8Array(16); box.lengths = new Float64Array(16);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const a = box.corners[i], b = box.corners[j], k = i * 4 + j;
        box.links[k] = campBlocked(rt.army.igaCampBoxes, a, b, CAMP_N1) ? 0 : 1;
        box.lengths[k] = Math.hypot(b.x - a.x, b.z - a.z);
      }
    }
    // 敵の札は任務の下へ八画素離す。この戦を離れたら指定も外す。
    const layout = document.createElement('style');
    layout.id = 'iga-layout';
    layout.textContent = '#hud #target { left: 50%; right: auto; top: 128px !important; bottom: auto; transform: translateX(-50%); width: max(160px, min(240px, calc(100vw - 600px))); max-width: 240px; box-sizing: border-box; white-space: normal; overflow-wrap: anywhere; background: #14120f; font-size: max(12px, calc(13px * var(--text-scale, 1))); } #hud #target span { display: block; white-space: normal; } #hud:has(#objectives.expand) #target { display: none; }';
    // 被弾と背後の知らせで画面の縁を赤くにじませない（10/29 採点「赤いにじみ」）。縁は暗くするだけ。
    layout.textContent += 'body:has(#iga-layout) #vignette.side { animation:none !important; background:none !important; } body:has(#iga-layout) #vignette.hurt, body:has(#iga-layout) #vignette.dying { animation:none !important; background-color:transparent !important; box-shadow:inset 0 0 200px rgba(0,0,0,.55) !important; }';
    // 守る所の破線の輪は細く淡く（画面を横切る太い白線に見えた。10/28 採点）。輪の大きさと着いた判定は変えない。
    layout.textContent += 'html body #hud.iga #mission-goal > svg > path[stroke-dasharray] { stroke-width:1.1px !important; stroke-opacity:.5 !important; } html body #hud.iga #mission-goal > svg > path[stroke-dasharray][stroke="#14120f"] { stroke-width:2px !important; stroke-opacity:.25 !important; }';
    // 横向きの携帯でも二行の知らせを札ごと読める高さにする。伊賀を離れたら外す。
    // 長い題を一文字だけ次の行へ送らず、携帯では既存の小さい字を使う。
    layout.textContent += '@media (min-height:501px) { #hud #intro .card .ttl { font-size:max(24px, calc(clamp(24px, 3.2vw, 44px) * var(--text-scale, 1))); text-wrap:balance; } }';
    // パソコンでも小地図の幅と八画素の間を必ず空ける。選択中の配置は共通のまま。
    layout.textContent += '@media (min-height:501px) { html body #hud.iga #battle-notices:not(.choosing):not(:has(#objectives.expand)), html body #hud.iga.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) { left:auto !important; right:calc(208px + env(safe-area-inset-right, 0px)) !important; top:calc(96px + env(safe-area-inset-top, 0px)) !important; width:min(320px, calc(100vw - 256px)) !important; } }';
    layout.textContent += '@media (max-height:500px) { html.touch body #hud.iga #battle-notices:not(.choosing):not(:has(#objectives.expand)) { max-height:min(32vh, calc(100% - var(--notice-top, 60px) - var(--notice-floor, 96px) - 8px)) !important; } html.touch body #hud.iga #intro:has(#intro-go) > .card.card { max-height:calc(100dvh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important; } }';
    // 消火中は進み具合と下知を残し、短い雑報で台詞の末尾を押し出さない。
    layout.textContent += `@media (max-height:500px) {
      html.touch body #hud.iga #battle-notices #battle-message #subtitle {
        font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.5;
      }
      html.touch body #hud.iga #battle-notices #subtitle .sp { display:inline; margin-right:8px; }
      html.touch body #hud.iga:has(#boss:not([hidden])) #battle-message > .battle-notice:not(.warn) { display:none !important; }
      /* 消火の札の下は一枚にする。被弾時は台詞より身を守る知らせを優先する。 */
      html.touch body #hud.iga:has(#boss:not([hidden])) #battle-message:has(> .battle-notice.warn:not([hidden]):not(.notice-muted)) #subtitle { display:none !important; }
    }`;
    // 携帯の横画面では札を横に広げ、下知と勝つ条件の折り返しを減らす。
    // 説明は必要なら中だけを送れ、出陣のボタンは縮めない。
    layout.textContent += '@media (max-height:500px) { html body #hud.iga #intro:has(#intro-go) > .card.card { width:min(520px, calc(100vw - 32px)) !important; max-width:calc(100vw - 32px) !important; max-height:calc(100dvh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important; box-sizing:border-box; } #hud.iga #intro .intro-reading p { margin:6px 0; } }';
    layout.textContent += '#hud.iga #intro:has(#intro-go) > .card { display:flex; flex-direction:column; gap:8px; } #hud.iga #intro .intro-reading { min-height:0; flex:1 1 auto; overflow-y:auto; touch-action:pan-y; pointer-events:auto; overscroll-behavior:contain; padding-bottom:12px; scroll-padding-bottom:12px; } #hud.iga #intro-go { flex-shrink:0; }';
    // けがの長い説明で格子が下地を押し広げない。伊賀の札の中で折り返す。
    layout.textContent += `
      html body #hud.iga .bl #h-hp.hp {
        grid-template-columns:minmax(0,1fr) minmax(0,1fr) !important;
        width:min(280px,calc(100vw - 40px)); min-width:0;
      }
      html body #hud.iga .bl #h-hp.hp > * { min-width:0; max-width:100%; box-sizing:border-box; }
      html body #hud.iga .bl #h-hp.hp em {
        font-size:max(16px,calc(16px * var(--text-scale,1))) !important;
        white-space:normal; word-break:normal; overflow-wrap:anywhere;
      }
      html body #hud.iga .bl #h-hp.hp em small { font-size:inherit; white-space:normal; word-break:normal; overflow-wrap:anywhere; }
      html body #hud.iga .bl #h-hp.hp em svg { width:18px; height:22px; }
    `;
    // 小地図の六十二画素と余白を空け、被弾の二行札も地図へ重ねない。
    layout.textContent += '@media (max-height:500px) { html.touch body #hud #battle-notices:not(.choosing):not(:has(#objectives.expand)) { right:calc(88px + env(safe-area-inset-right, 0px)) !important; max-width:min(320px, calc(100vw - 184px)) !important; } }';
    // 矢の知らせを任務と台詞の間に重ねない。戦を離れたらこの指定も消える。
    layout.textContent += 'body:has(#iga-layout) #rain-mark { top:auto !important; bottom:calc(env(safe-area-inset-bottom, 0px) + 100px); max-width:calc(100vw - 48px); box-sizing:border-box; font-size:max(12px, calc(15px * var(--text-scale, 1))) !important; }';
    // 移動中も本文と距離を縦に積む。距離だけが一文字幅へ押し込まれないようにする。
    layout.textContent += `
      html body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand),
      html body #hud.iga #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
        position:relative !important; inset:auto !important; transform:none !important;
        width:100% !important; min-width:0 !important; max-width:100% !important;
        height:auto !important; max-height:none !important; box-sizing:border-box;
      }
      html body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur,
      html body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand) li.cur :is(.obj-text,.obj-now,.goal-place) {
        display:block !important; position:static !important; float:none !important;
        width:auto !important; min-width:0 !important; max-width:100% !important;
        height:auto !important; max-height:none !important;
        white-space:normal !important; overflow:visible !important;
        overflow-wrap:anywhere !important; word-break:normal !important;
        writing-mode:horizontal-tb !important; transform:none !important;
        text-wrap:pretty; -webkit-line-clamp:unset; line-clamp:unset;
      }
      html body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand) li.cur .goal-place {
        margin:4px 0 0 !important; font-size:max(13px, calc(13px * var(--text-scale, 1))) !important;
        line-height:1.4 !important;
      }
      /* 共通の携帯用二十画素では末尾の一字が次行へ落ちる。本文は十六画素で読む。 */
      @media (max-height:500px) {
        html:root body #hud.iga #h-prog.goal-mode.goals-all-rows .pg-goals li.now {
          font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
          line-height:1.4 !important; padding:0;
        }
        html.touch body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
          font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
          line-height:1.4 !important;
        }
      }
      /* 画面外の行き先に歩数を添えた時は、同じ距離をもう一行出さない。 */
      html body #hud.iga #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur:has(.edge-goal-detail) > .goal-place {
        display:none !important;
      }
    `;
    yield 1; rt.hud.root.appendChild(layout);
    F.targetStyle = layout.sheet.cssRules[0].style;
    F.taskLabel = document.getElementById('objectives');
    F.bossLabel = document.getElementById('boss');
    const dispose = rt.dispose;
    rt.dispose = function () {
      this.hud.root.classList.remove('iga');
      layout.remove(); const result = dispose.call(this);
      // 茅の材質は民家・館とも共有する。小屋ごとに作る焼け跡だけを片付ける。
      for (const h of F.huts) { h.burnMat?.dispose(); h.burnPre?.m.dispose(); }
      return result;
    };

    // 月齢は復元せず、遊びのための月明かりで林と峰の輪郭を残す。
    yield 1; igaNight(rt);
    rt.setPhase('brief');
    F.bossName = '蒲生忠三郎';   // 丹羽の本隊が着くまでの上役（褒め言葉の声。battle.js の flags.bossName）
    // 11/6 fix61：同じ将が下知を言った十二秒の内に、続けて褒め言葉を言わない（「南の土橋へ進め」の二秒後に「よう働いた！」が出ていた）。
    { const say0 = rt.say.bind(rt), PRAISE = /^(よう働いた|天晴れじゃ|その槍、見事なり|ようやった|見事じゃ|よい働きじゃ|それでこそ男じゃ)/;
      rt.say = (who, text, dur) => { const by = F.lastSayBy || (F.lastSayBy = {});
        if (PRAISE.test(text || '') && Math.max(by[who] ?? -99, F.lastBannerT ?? -99) > rt.t - 12) return; by[who] = rt.t; return say0(who, text, dur); };
      // 11/6 fix1841：段の替わり（見出し）の十二秒内も褒めない。下知が別の口から出ると、上の記録を通らず「その槍、見事なり」が二秒後に出ていた。
      yield 1; const banner0 = rt.banner.bind(rt); rt.banner = (...a) => { F.lastBannerT = rt.t; return banner0(...a); }; }
    rt.banner('比自山に着いた夜', 'あなたは丹羽の先手。蒲生の下知で麓の陣を守れ');
    rt.obj('main', HI(rt) ? '組を率い、麓の陣の口で伊賀衆を防げ' : '麓の陣の口で、山から下りる伊賀衆を防げ', 'main');
    rt.say('蒲生忠三郎', `${nm(rt)}、山へ深追いするな。味方のそばで夜討ちに備えよ`, 5);
    // 紙（battle_events_1101）：いくつもの方面から伊賀へ。黒装束の忍びの軍にはせず、山と谷と森に拠る国人衆として。
    rt.after(2.5, () => { if (!F.ending) rt.say('使番', '各口から伊賀へ入った。丹羽様と滝川様は北で足止めじゃ', 5); });
    // 11/17 K355（漫画の手がかり：信長の忍び18巻・19巻）：二年前の一度目、信雄の一万は山道で姿の見えない伊賀衆に木の上や茂みから撃たれ、大敗した。
    yield 1; rt.after(9, () => { if (!F.ending && F.step <= 1) rt.say('足軽', '二年前、信雄様は敗れたそうじゃ。藪に気を付けよ', 4); });
    rt.marker('niwa', unitPos(F.niwaU), '味方の列', { guideAlways: true, guidePriority: 10 });
    IG_OPEN.install(rt, igaOpenCtx());   // 開幕の段（iga/shinnyu.js）：二分半で夜討ち
  },

  // ① 夜討ち
  raid(rt) {
    const F = rt.flags;
    if (F.step >= 1 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 1; F.stepT = rt.t; F.raidFireProgressT = rt.t;
    rt.world.def.raidSenseDistance = 32;
    rt.army.igaRaidFrontUntil = rt.army.time + 150;
    F.raidNearT = rt.t + 24; // 最初の迎撃中は、別の伏兵を重ねない。
    rt.setPhase('raid');
    // 夜討ちの間は列の位置を保つ。共通の攻撃判断で陣を離れ、戻る印まで動かさない。
    for (const g of [F.niwa, F.tsutsui]) {
      g.noAI = true; g.order = 'hold'; g.guard = g.guardOn = true; g.aggro = 6;
    }
    const rearGuard = F.honjin.guard;
    rearGuard.path = null; rearGuard.onArrive = null; rearGuard.roadColumn = false; rearGuard.fire = true;
    rearGuard.anchor.x = F.raidRest.x; rearGuard.anchor.z = F.raidRest.z - 4;
    rearGuard.noAI = true; rearGuard.order = 'hold'; rearGuard.fixed = false; rearGuard._fitAt = 0;
    rearGuard.formation = 'line'; rearGuard.width = 8; rearGuard.facing = Math.PI;
    rearGuard.guard = rearGuard.guardOn = true; rearGuard.guardLeash = 4; rearGuard.seekRange = 8;
    rt.unmark('niwa');
    rt.marker('raidRecovery', F.raidRest, () => igaNeedsTreatment(rt) ? '味方の後ろで手当て' : '',
      { h: 2, guideAlways: true, guidePriority: 600 });
    rt.army.playFar('kane', CAMP, 0.8);
    for (let i = 1; i < 3; i++) rt.after(i * 0.4, () => {
      if (F.step === 1 && !F.ending && !rt.over) rt.army.playFar('kane', CAMP, 0.8);
    });
    rt.banner('夜討ち', '陣の中に伊賀の者が忍び込み、小屋の軒に火をつけた');
    const alarm = rt.obj('main', '陣の口で、伊賀衆の夜討ちを防げ', 'main');
    alarm.cue = '合図：鉦の三つ打ち。夜討ちの警報'; alarm.cueT = rt.t;
    rt.say('足軽', '夜討ちじゃ！　小屋に火がついた！', 2.5);
    rt.after(3, () => { if (F.step === 1 && !F.ending) rt.say('丹羽の組頭', '小屋の火は別の組に任せよ。陣の口を守れ', 4); });
    const W = rt.world;
    battleEvent(rt, EVENT_FIRE_START, CAMP, F.niwa, 1, true, '夜討ちで陣に火の手が上がった');
    F.fires = [];
    // 初めの六つだけ屋根へ下向きに当て、実際の茅の面から燃やす。
    const roofRay = new THREE.Raycaster(), roofOrigin = new THREE.Vector3(), roofDown = new THREE.Vector3(0, -1, 0), roofHits = [];
    F.huts.slice(0, 3).forEach((h, i) => {
      const roofMeshes = [];
      h.m.children[1].traverse(part => { if (part.isMesh) roofMeshes.push(part); });
      // 炎の板の下端を茅の表面へ重ね、同じ軒の前後二か所から燃やす。
      const side = h.x < CAMP.x ? 1 : -1, ca = Math.cos(h.m.rotation.y), sa = Math.sin(h.m.rotation.y);
      const fireAt = (offset, along, size) => {
        const x = h.x + ca * offset + sa * along, z = h.z - sa * offset + ca * along;
        h.m.updateWorldMatrix(true, true);
        roofOrigin.set(x, h.m.position.y + 12, z); roofRay.set(roofOrigin, roofDown); roofHits.length = 0;
        // 高画質の近景の茅へ直接当てる。束に当てて地面の高さへ落とさない。
        roofRay.intersectObject(roofMeshes[0], false, roofHits);
        const roofY = roofHits.length ? roofHits[0].point.y : W.heightAt(x, z);
        // 照り返しは控えめに、橙寄りに（右の画面が赤くにじんでいた。10/28）。
        return W.addFire(x, z, { h: roofY - 0.08 + size * 0.3 - W.heightAt(x, z), size, blackSmoke: true, lightStrength: 3.6, lightColor: 0xffa865 });
      };
      // 同じ白い火を二列に並べず、茅の軒へ小さい火と大きい火をずらす。
      // 根元の高さは各点で屋根へ当て直す。火の数と消火の判定は変えない。
      F.fires.push(fireAt(side * 3.9, -1.15, 1.25 + i * 0.06));   // 11/6 fix61（四6）：軒の小さな火では「小屋が燃えとる」に見えなかった
      h.roofFire = fireAt(side * 3.65, 1.25, 1.05 + i * 0.05);
      const roof = roofMeshes[0];
      // 12/19 クラウドせ：開戦の後に作って裏で組んだ焦げの材質があれば使う（鍵が同じ時だけ）
      const pre = h.burnPre; h.burnPre = null;
      h.burnMat = pre && pre.key === roof.material.customProgramCacheKey() ? pre.m : igaBurnMat(roof.material, side);
      if (pre && pre.m !== h.burnMat) pre.m.dispose();
      // 消火後の焦げ跡も、近景・遠景で同じ材質を使う。
      for (const part of roofMeshes) part.material = h.burnMat;
      h.burnMat.emissive.setHex(0x4a2410); h.burnMat.emissiveIntensity = 0.08;
      // 屋内の中心へ矢印を立てず、火のある軒の外へ案内する。小屋の回転も合わせる。
      // 火の印と長押しの札は出さない。消火の組が軒の外から水を掛ける。
    });
    // 最初の三人は前の明るい陣口から歩いて寄せる。後の組の順番は変えない。
    igaAdvance(F.raiders[0], CAMP, true);
    // 11/6 fix61（九2・一4）：陣口へ着いた最初の組は本人へも斬りかかる（530 秒で命が一度も減らなかった）。二人までの枠は共通のまま。
    { const g = F.raiders[0], arrive = g.onArrive; g.onArrive = (q) => { arrive(q); if (rt.player.u.alive) { q.focus = rt.player.u; q.order = 'attack'; } }; }
    // 開戦25秒の乱戦（10/30 夜）：陣口から寄せる組は二十八秒まで崩れず討たれにくく、陣口で味方と揉み合い続ける。後からは常の通り（兵の数は同じ）
    { const g = F.raiders[0]; g.noRout = true; g.defMult = 2; rt.after(22, () => { g.noRout = false; g.defMult = 1; }); }
    // 1/02 クラウド伊賀の持ち主（act bot 0338 の49秒★★：印の陣の口へ着いて六秒、札も台詞も変わらず敵もまだ林の中）：
    //   最初の組が林から出る五秒目に、見張りの声で来る向きを知らせる（兵・刃・時刻は同じ。?sj0102koe=0 で前）
    if (typeof location === 'undefined' || !/[?&]sj0102koe=0(&|$)/.test(location.search)) {
      rt.after(5, () => { if (F.step === 1 && !F.ending && !rt.over) rt.say('見張りの足軽', '林から伊賀衆が出たぞ！　陣の口へ来る！', 2.5); });
    }
    rt.after(8, () => { if (F.step === 1 && !F.ending) rt.bark('陣の口に敵がおる！　前を向いて迎えよ'); });
    // 11/18 ク四：印の陣の口へ着いて六秒なにも起きない間があった。十六秒の所に組頭の声を一つ足す。
    rt.after(16, () => { if (F.step === 1 && !F.ending && !rt.over) rt.say('丹羽の組頭', '新手の敵じゃ。陣の口を空けるな', 3); });
  },
  douse(rt, i, byPlayer = true) {
    const F = rt.flags;
    if (F.ending || rt.over || F.step !== 1 || !F.fires[i]) return;
    rt.uninteract('f' + i); rt.unmark('f' + i);
    igaDouseFire(rt, i);
    sfx('wood', 0.4);
    F.doused++;
    F.raidFireProgressT = rt.t;
    // 次の火は消火役へ任せ直す。止まった火への下知は、戦闘の有無で揺らさない。
    F.bucketManual = false; F.bucketStallT = 0; F.douseHelp = false;
    rt.objProgress('main', `火を消した小屋 ${F.doused}／3軒`);
    if (!byPlayer) rt.bark(`小屋の火を消した（${F.doused}／3軒）`);
    if (F.doused === 1) {
      F.bucketOn = true; F.bucketIndex = -1; F.bucketT = 0; F.bucketStallT = 0;
      rt.obj('main', F._igaRaidSpent ? '陣の口の列に戻り、次の寄せに備えよ' : '陣の口で、伊賀衆の夜討ちを防げ', 'main');
      rt.marker('raidGuard', () => igaNeedsTreatment(rt) ? F.raidRest : F.niwa.anchor,
        () => igaNeedsTreatment(rt) ? '味方の後ろで手当て' : '丹羽の列へ戻る', { h: 3, guideAlways: true,
        // 深手は手当てを優先。消火が止まった後は、戦闘中も残る火の印を保つ。
        guidePriority: () => igaNeedsTreatment(rt) || !igaNeedsDousing(rt) ? 500 : 0 });
      rt.say('丹羽の組頭', '陣の口の列に戻れ。敵を防げ', 4);
    }
    if (byPlayer) rt.award((t) => t.side.push(`夜討ちの火を一軒消した（合計${F.doused}／3軒）`), `小屋の火を消した（${F.doused}／3軒）`);
  },

  // 夜討ちを退けても追い散らさない。山道へ進む前に、陣の口を固める。
  midA(rt) {
    const F = rt.flags;
    if (F.step >= 1.5 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 1.5; F.stepT = rt.t;
    rt.unmark('raidGuard');
    rt.unmark('raidRecovery');
    F.honjin.guard.anchor.x = CAMP.x + 6; F.honjin.guard.anchor.z = CAMP.z + 7;
    F.honjin.guard.guardLeash = 10;
    if (F.bucketCrew === F.honjin.guard) {
      F.honjin.guard.order = 'hold'; F.honjin.guard.dest = null; F.honjin.guard.onArrive = null;
      F.honjin.guard.width = 8; F.honjin.guard.seekRange = 8;
      F.bucketCrew = null;
    }
    for (let i = 0; i < 3; i++) { rt.uninteract('f' + i); rt.unmark('f' + i); rt.unmark('r' + i); if (F.fires[i]) igaDouseFire(rt, i); }
    retireRaid(rt, F.raiders);
    if (F.mouthRaid && !gone(F.mouthRaid)) retireRaid(rt, [F.mouthRaid]);
    for (const C of F.mouthClashes || []) C.rout?.('B', { hideAfter: 30, from: 0 });
    if (F.slopeHost) F.slopeHost.visible = false;
    for (const g of F.raidPatrols) if (!g.ambush) retireRaid(rt, [g]);
    // 12/12 クラウド伊賀の持ち主：山道の伊賀衆をここから一組ずつ立てる（一コマに一組・引っかかりを作らない）
    for (const g of F.roadGuards) if (g._preRest && g.count) { const r = g._preRest; g._preRest = null; g._swapIn = true; rt.army.queueSpawn(g, r, () => { for (const u of g.units) u.noTarget = true; }); }   // 12/15：伏せていた組の残りを同じ所で本物に
    if (!K1212IGARG_OFF && !F.roadGuards.length) for (let q = 0; q < 12; q++) rt.after(0.2 + q * 0.25, () => { if (!F.ending && !rt.over && F.step < 3) igaSpawnRoadGuards(rt, q); });
    rt.obj('main', '麓の陣の口で、夜討ちの伊賀衆を防げ', 'main');
    depthStart(rt, igaCtx(rt), igaA(rt), () => { rt.objRemove('dp'); if (!F.ending) this.assault(rt); });
  },

  // 南の守りへ取り付く。強い土塁と空堀が、正面攻めを押し返す。
  assault(rt) {
    const F = rt.flags;
    if (F.step >= 2 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 2; F.stepT = rt.t;
    for (const g of F.raidPatrols) if (!g.ambush) retireRaid(rt, [g]);
    rt.setPhase('gate');
    applyLook(rt, IGA_DAWN); rt.world.lookDark = false;
    // 11/21 クラウド kaito2（K467：act の数えで寄せが三回に一回だけ。陣の口の寄せの時は携帯の兵の上限で伊賀衆の布陣の塊がまだ立っていない）：
    //   土橋へ登る段で、布陣の塊が立った後（五十〜百三十秒の間に二十秒ごとに見る）、本人に近い塊を二つ本人の前へ走り込ませる（一度だけ・兵は足さない）
    // 11/21 14:40 クラウド kaito2：重なりの見回りは走り込みが無い回（場所が無かった）でも土橋の段の始めから回す（一本だけ）
    rt.after(5, () => { if (!F._igaFollowOn) igaChargeFollow(rt); });
    for (const t of [50, 70, 90, 110, 130]) rt.after(t, () => {
      if (F.step !== 2 || F.ending || rt.over || !rt.player.u.alive || F.k467Gate) return;
      chargeWithRoom(rt, rt.player.u.pos, { n: 2, min: 4, maxD: 160, then: (n) => { if (n) { F.k467Gate = true; if (!F._igaFollowOn) igaChargeFollow(rt); } } });
    });
    // applyLook が朝の時計も設定する。再設定すると伊賀用の空と霧が共通色に戻る。
    rt.army.playFar('sig_susume', CAMP, 1);
    rt.banner('着陣の夜が明けた', '南の土橋へ攻め上れ');
    const advance = rt.obj('main', HI(rt) ? '組を率い、南の土橋で木戸を破る味方を守れ' : '南の土橋で木戸を破る味方を守れ', 'main');
    advance.cue = '合図：法螺貝と進み太鼓。土橋へ進め'; advance.cueT = rt.t;
    // 陣を守った褒め言葉を下知の後に重ねない（下知の二秒後に「よう働いた」が出ていた）。褒めは下知の頭に入れる。
    rt.praiseT = rt.t;
    rt.say('蒲生忠三郎', '本隊を待たずに攻める。南の土橋で木戸を破る組を守れ', 5);
    // 11/19 クラウド k365-26（司令塔：濃さの弱い戦に一段）：土橋へ登る段（百八十秒）は本人の討ち取り0（act bot 136→316秒）。
    //   伊賀衆は地の利で山道の脇の藪から斬り込んだ（docs/battle_learn/iga.md の小勢の夜討ち・山道の伏せ）。登る途中の四十秒・百秒に、本人の脇（七〜十三歩）の歩ける所から
    //   伊賀衆の小勢（侍一・足軽五・刃は軽め）が斬り込む。生きる兵が二百四十人を越える時・壁越し・段が済んだ後は出さない
    // 12/23 09:30 UTC クラウド伊賀の持ち主（段3 の討ちが一〜三・描かずの通し SEED=3：本人の十五m 内の敵の多くは十二〜十九m 上の切岸の上で届かない）：
    //   同じ高さで斬り合える藪の小勢を、四十秒と百秒の間の七十秒にも一組出す（上限 igaRoom・壁越しの決まりは同じ・?apx k1223iga70=0 で前）
    const k70 = !(typeof window !== 'undefined' && window.__apx?.k1223iga70 === 0);
    for (const [t, k] of k70 ? [[40, 0], [70, 2], [100, 1]] : [[40, 0], [100, 1]]) rt.after(t, () => {
      if (F.step !== 2 || F.ending || rt.over || !rt.player.u.alive) return;
      // 12/24 19:40 UTC クラウド伊賀の持ち主（act bot --mobile 1923・1931：土橋へ登る段の本人の討ち 0・3／百二十秒、POSLOG で本人の二十五m 内の敵は
      //   一〜二人ずつだけ・藪の小勢は三度とも出ていない＝場の兵が上限で igaRoom が六に届かない）：空きが無い時は兵を足さず、
      //   本人から十八〜八十m・高さ六m 内にいる伊賀衆の槍の組（三人以上・鉄砲弓や城の列・打って出る組・頭は除く）を一つ、本人へ斬りかからせる（?k1224igayb=0 で前）
      if (igaRoom(rt) < 6) { if (!K1224IGAYB_OFF) igaPullNear(rt, k); return; }   // 11/28 クラウド 伊賀の持ち主（K564）：出る途中の兵も数え、六人が上限の内に収まる時だけ
      const P = rt.player.u.pos, W = rt.world;
      let at = null;
      for (let q = 0; q < 24 && !at; q++) {
        const rr = 7 + 3 * Math.floor(q / 8), ang = k * 2.1 + q * Math.PI / 4 + Math.floor(q / 8) * 0.39, x = P.x + Math.cos(ang) * rr, z = P.z + Math.sin(ang) * rr;
        const h = W.heightAt(x, z);
        if (W.walkable?.(x, z, h) && Math.abs(h - W.heightAt(P.x, P.z)) < 3 && !rt.army.wallBetween?.(P, 0, { x, y: h, z }, false)) at = { x, z };
      }
      if (!at) return;
      const g = enemyGroup(rt, { faction: 'iga', name: '藪から斬り込む伊賀衆', anchor: at, facing: Math.atan2(P.x - at.x, P.z - at.z), formation: 'yari', order: 'attack', aggro: 20, seekRange: 30, width: 3, morale: 70, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5 },
        dress([{ type: 'samurai', n: 1, o: { flag: 'maru' } }, { type: 'ashigaru', n: 5, o: { flag: 'maru' } }], IGA));
      g.focus = rt.player.u;
      rt.say('足軽', k === 2 ? '藪が揺れた！　伊賀衆じゃ！' : k ? 'また藪から来たぞ！　槍を向けよ！' : '藪から伊賀衆じゃ！　脇を固めよ！', 3);
    });
    // 伊賀の国人衆の頭が主郭の口で衆を励ます（局地では強く抗う）。討つ筋にはしない。城を離れる時に消す。
    // 11/6 fix4：比自山の評定を呼びかけた頭は百田藤兵衛（百地丹波は柏原城の側の頭と伝わる。docs/battle_learn/iga.md 二・六）。
    // 主郭の頭と供にも守備隊の代用旗を渡し、未指定時の織田の木瓜へ戻さない。
    // 12/12 15:00 クラウド伊賀の持ち主（全アカウント最優先の重さ）：_f19（描かず・iPhone 横の真似・SEED=1）で 136.4秒に
    //   百田藤兵衛と供（23ms）と筒井定次の手（21ms）を同じコマで作っていた→頭は 0.3秒後のコマへ、定次の手は将だけ先に作り残りを一コマ二人ずつ（人・場所・数は同じ・?apx k1212iga136=0 で前）
    const momochiMake = () => {
      if (F.momochi || rt.over) return;
      F.momochi = evPerson(rt, 1, '百田藤兵衛', { x: SHU.x + 3, z: SHU.z + 10 }, 0, { calm: true, guard: 3, u: { flag: 'maru', mon: 'none' } });
      // 11/6 fix61（一2・AT3）：頭は主郭の奥にいて前に出ない（共通の攻めの判断で山道を下り、土橋の本人の前まで来ていた）。
      F.momochi.noAI = true; F.momochi.stay = true;
    };
    const split136 = !(typeof window !== 'undefined' && window.__apx?.k1212iga136 === 0);
    if (split136) rt.after(0.3, momochiMake); else momochiMake();
    rt.after(7, () => { if (!F.ending && F.step < 3) rt.say('伊賀の国人', '主郭を守れ！　寄せ手を通すな！', 4); });
    rt.after(3.2, () => {
      if (F.step === 2 && !F.ending && !rt.over) rt.army.play('toki', F.niwa.anchor, 0.8);
    });
    F.gate.noTarget = false;
    F.bridge = { x: 0, z: -48 };
    F.bridgeRoad = {}; F.bridgeWayIndex = 0;
    F.bridgeNext = { x: 0, z: 0 }; F.bridgeGuideAt = 0;
    igaBridgeWay(rt);
    rt.marker('bridge', F.bridge, () => F.bridgeWayActive ? '' : '南の土橋', { h: 3 });
    rt.marker('bridgeWay', F.bridgeNext, () => F.bridgeWayActive ? '坂道の折れ目へ' : '',
      { h: 2, guideAlways: true, guidePriority: 200 });
    rt.zone('bridge', 0, -48, 12);
    F.bridgeT = 0; F.bridgeStandT = 0;
    // 11/6 fix61（十3・一5）：夜討ちで崩れた組も夜のうちに旗の下へ集め直し、朝は軍勢で坂を攻め上る（一列・数人ずつで、木戸の組は逃げたままだった）。
    for (const g of [F.ram, F.tsutsui]) {
      const keep = g.units.filter((u) => u.alive && !u.woundOut && !u.dropped);
      if (!keep.length) continue;
      let cx = 0, cz = 0; for (const u of keep) { cx += u.pos.x; cz += u.pos.z; u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; }
      g.routed = false; g.morale = 80; g.anchor = { x: cx / keep.length, z: cz / keep.length };
    }
    // 史実の第一戦は筒井父子の手が正面の門へ突っ込み、石と矢を浴びて潰走した（docs/battle_learn/iga.md）。長岡山から来た筒井定次の手（梅鉢）が西の道から加わる。
    if (!F.sadatsugu) {
      F.sadatsugu = allyGroup(rt, { fixed: true, name: '筒井定次の手', anchor: { x: -62, z: 18 }, facing: Math.PI, formation: 'column', width: 4, aggro: 10, noRout: false, ...(split136 ? { queue: 'rest' } : {}) },
        dress([{ type: 'busho', n: 1, o: { name: '筒井定次', horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: isTouch ? Math.max(6, Math.min(16, igaRoom(rt) - 3)) : 16 }], { flag: 'umebachi' }));
      F.sadatsugu.leader = F.sadatsugu.units[0];
      F.sadatsugu.defMult = 1; F.sadatsugu.dmgMult = 1;
      F.oda.push(F.sadatsugu);
      rt.after(4, () => { if (F.step === 2 && !F.ending) rt.say('筒井定次', '大手の門へ掛かれ！　筒井の者、続け！', 4); });
    }
    // 11/18 14:55 UTC 伊賀の持ち主（物差し「4〜7分」・act bot 570秒の内、登りが二百八十秒）：夜明けの暗転の間に、
    //   寄せ手を麓の陣から二つ目の折れ目 APPROACH[2] の上まで進めておく（夜のうちに山腹へ取り付いた形。兵は足さない）。
    //   下の二つの折れ目の山道の伊賀衆（登りの組）は、その上の二つの道へ寄せ直し、斬り合いの数は減らさない。
    if (!F.dawnLift) { F.dawnLift = true; k15Fade(rt, igaDawnClimb); }
    // 11/4 jin：土橋の左右の軽い押し合い（見せかけ）は置かない。攻めるのは本物の丹羽・筒井の組だけ。
    F.lines = [];
    // 鉄砲は実際の弾込め・射線・命中で働く。号令だけで敵の士気を下げない。
    F.igun.holdFire = false;
    F.wallBow.holdFire = false; F.wallBow.fire = true;
    // 出撃と一斉射撃は土橋への到着後に進める。登りの間に山場を終わらせない。
  },

  // 攻めあぐねた正面を離れ、麓を囲む。撤退と敗走は共通の仕掛けに任せる。
  midB(rt) {
    const F = rt.flags;
    if (F.step >= 2.5) return;
    F.step = 2.5; F.stepT = rt.t;
    // 登りの案内も土橋の案内も、退きの下知後には行き先が逆になる。
    if (rt._warpBtn) { rt._warpBtn.remove(); rt._warpBtn = null; }
    // 退きの行軍と夜の防衛は、土橋の段とは別に記録する。
    rt.setPhase('withdraw');
    rt.unmark('bridge'); rt.unmark('bridgeWay'); rt.unzone('bridge');
    const retreat = rt.obj('main', '組を連れ、麓の陣の口へ退け', 'main');
    // 12/05 18:50 UTC クラウド 伊賀の持ち主（⑥写真 13:30 の300秒：蒲生の名の札の下向き矢印と陣の口の行き先の矢印が画面の真ん中で重なる）：
    //   退く組が全部、陣の口の印 CAMP の一点へ寄っていた（蒲生は印の真上に立つ）。日暮れの暗転と同じ陣の持ち場（IGA_CAMP_HOMES）へ組ごとに退く。
    for (const g of F.oda) {
      const home = IGA_CAMP_HOMES.find(([k]) => F[k] === g);
      g.order = 'retreat'; g.anchor = home ? { x: home[1], z: home[2] } : { x: CAMP.x, z: CAMP.z }; g.dest = null; g.onArrive = null;
    }
    for (const c of F.lines) { c.push('A', -0.5); c.shake('A', 12); }
    battleEvent(rt, EVENT_RETREAT, F.bridge, F.niwa, 0, true, '正面攻めをやめ、山の麓を囲む');
    // 11/6 fix4：蒲生と堀は鐘を鳴らして寄せ手を退かせた（docs/battle_learn/iga.md 四）。退き鉦を打つ。
    sfx('kane', 0.9);
    if (F.sally) retireRaid(rt, [F.sally]);
    // 11/6 fix61（九2・三2）：退く寄せ手を、土塁から打って出た伊賀衆が坂の途中まで追い討つ（史実：石と矢を浴びて潰走。帰りの坂がただの散歩だった）。四十秒で城へ戻る。
    {
      // 11/18 ク四：act bot「13分で7人・斬り合う相手が少ない」。退く坂の追撃を七人→十人に（本人を狙う組なので斬り合いが増える）。
      const g = igaEnemy(rt, 0, -56, 10, '追い討つ伊賀衆');
      F.pursuers = g;
      if (g.units.length) {
        for (const u of g.units) { u._crouch = false; u.noTarget = false; }
        g.ambush = false; g.noAI = false; g.fixed = false; g.order = 'attack'; g.aggro = 30; g.seekRange = 40; g.focus = rt.player.u;
        rt.after(2, () => { if (!F.ending) rt.say('伊賀の地侍', '寄せ手が退くぞ！　坂の下まで追い落とせ！', 3); });
      }
      // 11/18 15:50 UTC 伊賀の持ち主（act bot 341秒：追い討つ伊賀衆の足軽が本人のそばで六秒何もしない）：
      //   四十秒の追い討ちの間、一秒ごとに、相手の無い兵で本人と同じ踏み面・八歩内の者は本人へ斬りかかる。
      const nudge = () => {
        const me = rt.player.u;
        if (F.ending || F.step !== 2.5 || g.retreatOnly || !me.alive) return;
        for (const u of g.units) {
          if (!igaReady(u) || (u.target && u.target.alive) || Math.abs(u.pos.y - me.pos.y) >= 1.5 ||
              Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= 8 || rt.army.wallBetween(u.pos, -1, me.pos)) continue;
          u.target = me; u.moveTo = null; u.aiT = 0;
        }
        rt.after(1, nudge);
      };
      rt.after(1, nudge);
      // 兵数の上限で追撃兵を出せなくても、四十秒後の撃ち止めは必ず行う。
      // 退く坂で射撃と手当てを繰り返し、帰陣できなくなるのを防ぐ。
      rt.after(40, () => {
        if (!F.ending && g.units.some((u) => u.alive)) retireRaid(rt, [g]);
        // 弓は鉄砲用の撃ち止めだけでは止まらない。帰陣後まで坂を射続けさせない。
        if (!F.ending && F.wallBow) { F.wallBow.holdFire = true; F.wallBow.fire = false; }
      });
    }
    // 11/18 17:58 UTC 伊賀の持ち主（act bot 369秒：退く坂で共通の『遠くの備』の伊賀衆から傷60を受け倒れた・弓30より多い）：
    //   退きの間、遠くの備が本人に当てる刃だけ三割に（dmgMultPlayer・味方との斬り合いはそのまま）。追い討ちの十人（本人を狙う組）も変えない。
    for (const q of rt.army.groups) if (q.team === 1 && q.name === '遠くの備') q.dmgMultPlayer = 0.3;
    F.igun.order = 'retreat'; F.igun.anchor = { x: 14, z: 30 }; F.igun.holdFire = false;
    rt.say('蒲生忠三郎', F.bridgeHeld
      ? '土橋はよく守った。組を連れ、麓の陣へ退け'
      : '土塁を越えられぬ。麓の陣へ退き、陣の口を守れ', 5);
    // 包囲の夜は準備時から東西の林に伏せた同じ隊を使う。
    // 作り直して元の隊を取り残し、実兵の枠を二重に使わない。
    depthStart(rt, igaCtx(rt), igaB(rt), () => { rt.objRemove('dp'); if (!F.ending) this.withdraw(rt); });
    // 帰陣の札にも同じ合図を残す。共通の間引きで太鼓を二重に鳴らさない。
    const returnTask = rt.objectives.find((o) => o.id === 'dp');
    if (returnTask) { returnTask.cue = retreat.cue; returnTask.cueT = retreat.cueT; }
  },

  withdraw(rt) {
    const F = rt.flags;
    if (F.step >= 3 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 3; F.stepT = rt.t;
    retireRaid(rt, F.roadGuards);
    rt.setPhase('withdraw');
    igaBeginCastleRetreat(rt);
    rt.obj('main', K1211IGA ? '麓の陣の口で、退く城兵を討て' : '麓の陣の口を守り、城兵の退きを見張れ', 'main');   // 12/11 クラウド（kaito_play_1211 の7「待つ任務はやめる」）
    rt.say('使番', '城兵が尾根伝いに退いておる', 4);

  },

  // 無人になった木戸を開け、複数の曲輪を調べる。最後の衆・奪回軍は作らない。
  inside(rt) {
    const F = rt.flags;
    if (F.step >= 3.5) return;
    F.step = 3.5; F.stepT = rt.t;
    // 夜の退去を確かめてから、木戸と曲輪を調べる。
    // 遠景の兵は尾根の先へ歩かせたまま残す。
    rt.setPhase('inside');
    applyLook(rt, IGA_DAWN); rt.world.lookDark = false;
    // 土橋の火矢で焼けた番所は、朝には火が落ちて燻る煙だけ（熱で本人を焼かない）。余韻で同じ番所へ火を掛け直さない。
    if (F.hiya?.blaze) {
      const h = F.hiya.hut; F.hiya.blaze.stop(); F.hiya.blaze = null;
      rt.world.addSmokeColumn(h.x, rt.world.heightAt(h.x, h.z) + 2, h.z, { size: 1.6 });
      F.castleHuts = F.castleHuts.filter((q) => q !== h);
    }
    // 既に破れた扉を、退去後に新品の開いた扉へ戻さない。
    if (F.gate.alive) F.gate.mesh.userData.open();
    F.gate.alive = false; F.gate.noTarget = true;
    rt.obj('main', '山道を登り、主郭と北の曲輪を調べよ', 'main');
    rt.banner('城が静まった朝', '空の比自山城の主郭へ登れ');
    igaEmptyCastleMorning(rt);
    k15Fade(rt, igaMorningGate);
    // 11/4 jin（kaito BO9・標準 二-6）：主郭へ瞬時に飛ばさない。夜が明けた麓の陣から、組と味方の手を連れて山道を歩いて登る。
    F.bossName = '丹羽長秀';
    rt.say('丹羽の組頭', '丹羽様と滝川様の本隊が着いた。主郭を調べよ', 5);
    const surveyRest = rest({ dur: 5, fn: (r) => { r.objRemove('dp'); r.obj('main', '北の曲輪を押さえよ', 'main'); }, say: [['使番', '城兵は柏原へ退いたそうじゃ', 4]] });
    const surveyStart = surveyRest.start;
    // 本人が先着しても、登城途中の味方は行軍を続ける。
    // 休息で要を現在地へ戻すと、道沿いの縦隊が切岸へ向く直線の列になり、一点に詰まる。
    surveyRest.start = (r, C, m, ctx) => surveyStart(r, C, m, { ...ctx, friends: () => [] });
    depthStart(rt, igaCtx(rt), [
      // 11/19 06:35 UTC 伊賀の持ち主（中学生 bot 0622：主郭→北の曲輪→主郭→北の曲輪と同じ二つを二度回り、二度目の主郭で何も起きない★★）：
      //   取り込みで kaito2 の見切り百二十秒の二行と 04:40 の六十秒の二行が並んでいた。六十秒の二行だけ残す
      // 11/19 04:40 UTC 伊賀の持ち主（中学生 bot POSLOG：空城の歩き 七十〜百七十秒・敵0）：見切りを百二十→六十秒に（act は十余秒で着く）
      // 11/19 07:40 UTC 伊賀の持ち主（中学生 bot 0722：704秒 主郭の印から六〜十歩で着いた扱いにならず六秒なにも起きない★★）：着く輪 6→9 歩（北の曲輪とそろえる）
      igaMove({ noCheck: !IGA_IN_OFF, to: SHU, r: 9, max: 45, label: '主郭', obj: '主郭を調べよ', cutAfter: 60, cut: (r) => moveOrAsk(r, SHU.x, SHU.z + 4, Math.PI, tr('主郭へ移る'), { must: true }), arrive: ['足軽', '主郭に人影はない', 4] }),
      // 11/19 04:45 UTC 伊賀の持ち主（中学生 bot POSLOG：主郭から北の曲輪への道で (-10,-96) を三百秒行き来し、時切れ）：北の曲輪にも六十秒の見切り（暗転して曲輪の口へ）
      igaMove({ to: KITA, r: 9, max: 45, label: '北の曲輪', obj: '道をたどり、北の曲輪を調べよ', cutAfter: 60, cut: (r) => moveOrAsk(r, KITA.x, KITA.z + 6, Math.PI, tr('北の曲輪へ移る'), { must: true }), say: [['丹羽の組頭', '北の番所も調べよ。伏兵に用心せよ', 4]] , arrive: ['足軽', '北の尾根に足跡がある。ここから退いたか', 4] }),
      surveyRest,
    ], () => { rt.objRemove('dp'); if (!F.ending) this.win(rt); });
  },

  lose(rt, reason) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    if (F.dp) F.dp.on = false;
    rt.unmark('dp'); rt.unzone('dp'); rt.objRemove('dp');
    rt.unmark('turn'); rt.unmark('bridge'); rt.unzone('bridge'); rt.unmark('raidRecovery');
    for (let i = 0; i < 3; i++) { rt.unmark('f' + i); rt.uninteract('f' + i); rt.unmark('r' + i); }
    rt.setPhase('end'); rt.objProgress('main', ''); rt.objFail('main'); rt.tracker.main = false;
    rt.banner('持ち場を守れず', reason);
    rt.player.u.invuln = true;
    // この戦の終幕で閉じる。共通の追撃・退却を重ねて、別の行き先を出さない。
    rt.finish({ failureReason: reason, scriptedEnd: true }, 9);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.obj('main', '比自山城の曲輪を押さえた', 'main'); rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '比自山城を押さえた', pts: 20 }; }, '比自山城の曲輪を押さえた');
    sfx('horagai', 0.6);
    rt.banner('比自山城を押さえた', '伊賀衆は夜のうちに城を離れた');
    rt.say('丹羽長秀', `${nm(rt)}、よく陣を守った。城の口へ組を置け`, 4);
    // 紙：最後は物量で制圧。諸口の大将が主郭へ集まり、国中の城が次々に開く。
    const me = rt.player.u.pos;
    // 総大将の織田信雄は伊勢地口にいて比自山へは来ない（docs/battle_refs/iga.md）。曲輪へ来るのは比自山を囲んだ筒井順慶と、遅れて着いた丹羽長秀。
    // 朝に麓へ合流した同じ順慶を呼ぶ。北の曲輪の脇へ新しく出さず、尾根の道を歩かせる。
    igaGather(rt, F.tsutsuiJunkei, { x: me.x + 4, z: me.z + 6 });
    // 丹羽長秀・滝川一益の本隊は第三戦の前に着いた（docs/battle_learn/iga.md 四）。自分の組の主として馬上で曲輪へ来る。
    igaGather(rt, F.niwaNagahide, { x: me.x - 4, z: me.z + 6 });
    igaGather(rt, F.takigawa, { x: me.x + 10, z: me.z + 8 });
    rt.after(4.5, () => {
      if (rt.over) return;
      rt.banner('諸口の大軍が伊賀を覆う', '四万を超える軍勢が、伊賀の各地へ攻め入った');
      // 11/6 fix4：天正七年に伊賀で負けたのは信雄で、順慶ではない。城兵が柏原へ、戦わぬ者が大和へ落ちた事に合わせる。
      rt.say('筒井順慶', '城兵は退いたか。大和への道を固めよ', 4);
    });
    rt.after(9.5, () => { if (!rt.over) rt.say('語り', '伊賀の戦は続く。西では秀吉が鳥取城を囲んでいる', 4); });
    rt.player.u.invuln = true;
    // 終幕に入ると rt.after が回らないので、場面を見せてから閉じる。
    IG_YOIN.start(rt, () => rt.finish({ scriptedEnd: true }, 5));   // 三十秒の余韻（iga/yoin.js）の後に締める
  },

  // 山麓の集落→森→外郭→堀切→主尾根→主郭、と進む流れの呼び名（足軽のいる所で変わる）
  stageOf(z) { return z > 30 ? '山麓の集落' : z > 5 ? '森の道' : z > -40 ? '外郭' : z > -62 ? '堀切' : z > FORT.z + FORT.r ? '主尾根' : '主郭'; },
  update(rt, dt) {
    if (rt.flags.mouthRaid?.noRout && rt.t > 40) rt.flags.mouthRaid.noRout = false;
    const F = rt.flags;
    igaLaterSweep(rt);
    igaHideB(rt);
    igaBurnPrep(rt);
    igaSquadRally(rt);
    igaFenceSlots(rt);
    // 逆寄せの波の間（息を整える十秒）は本人の命を一秒に九分ずつ、九割まで戻す（12/19 K804・?k1219igarest=0 で前）
    //   （七割五分・六分では act bot 0341 が六波目の 595秒に命二割を切り『退』で締まった）
    const J = rt._k780j, pu = rt.player?.u;
    if (!K1219IGAREST_OFF && J && !J.done && !J.wave && J.gap != null && pu?.alive && pu.hp < pu.maxHp * 0.9) pu.hp = Math.min(pu.maxHp * 0.9, pu.hp + pu.maxHp * 0.09 * dt);
    if (!K1213IGAMV_OFF) igaMoveNoDest(rt);
    // 11/22 クラウド 伊賀の持ち主（K564 落ちない）：記憶4GB 以下の携帯（MEM_BUDGET.real 205）で本物の兵が予算を越えた間（mem=4 の描かずの数えで
    //   2秒 274・30秒 248・200秒 221・320秒 226）、三秒ごとに、本人とカメラから離れて持ち場で待つ（hold）・斬り合っていない組の名の無い徒の兵を、
    //   味方の後ろ（六十m 外）から、まだ越える時は敵（八十m 外）から、遠い組から一組五人まで外す（天王寺・岡山・関ヶ原 k06 と同じ手）。
    //   名のある将・旗持ち・馬・本人の組は残す。前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り
    //   11/28 クラウド 伊賀の持ち主（K564）：記憶の分からない iPhone（MEM_BUDGET.real 無し）で土橋の段の4分に本物の兵 268・山 286（上限 250 越え・
    //   mem_budget 240 --mobile）。鳶ヶ巣・手取川と同じく、予算が無くても戦の上限（realCapOf＝250）で外す
    // 12/20 02:25 UTC クラウド伊賀の持ち主（act bot --mobile 0213 の730秒★：取って返す新手の弓が本人の二m で脇差を抜かず六秒立つ。
    //   波が尽きて k780WaveTick が回らなくなった後の残りの弓だった）：伊賀衆の弓が本人の三m半の内に居れば、波の外でも脇差を抜く（?k1220igabw3=0 で前）
    igaBowNear(rt, dt);
    if (isTouch && rt.player?.u && (F._igaCapT = (F._igaCapT || 0) - dt) <= 0) {
      F._igaCapT = 3;
      let over = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      over -= realCapOf(rt.def);
      //   11/28 21:40 UTC クラウド 伊賀の持ち主（K564：一コマずつの数え _k06_capsrc 300 --mobile で 5998コマ中 792コマが上限250越え・山 279（136秒
      //   筒井定次の手と伊賀衆の新手の出る一瞬）・続けての越え最長86コマ＝三秒ごとの見では出た直後の越えを四秒残していた）：越えている間は半秒ごとに見る（関ヶ原と同じ）
      if (over > 0) F._igaCapT = 0.5;
      if (over > 0) {
        const me = rt.player.u.pos, cam = rt.camera?.position, pt = rt.player.u.team;
        for (const [ally, R] of [[true, 60], [false, 80]]) {
          if (over <= 0) break;
          const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
          const gs = [];
          for (const g of rt.army.groups) {
            // 11/28 18:55 UTC クラウド 伊賀の持ち主（K564：mem_budget 240 --mobile で4分に 257〜268 人・山 275。敵の組は寄せ（attack）の下知のまま
            //   本人から五十〜百m 先で待つ物が多く、hold だけを見ていて外せる組が無かった）：敵は寄せの組も、八十m 外で斬り合っていなければ外せる組に入れる
            // 12/12 クラウド伊賀の持ち主（act bot 0325：逆寄せの『取って返す新手』二十二人が八十m 先に出た途端ここで八人まで外され、討0 のまま波が済んだ）：逆寄せの波（k781solo）は外さない
            if (g.isPlayerSquad || g.routed || !g.units || g.k781solo || (g.team === pt) !== ally || (g.order !== 'hold' && (ally || g.order !== 'attack'))) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            let cx0 = 0, cz0 = 0; for (const u of us) { cx0 += u.pos.x; cz0 += u.pos.z; }
            //   11/28 クラウド 伊賀の持ち主（K564：始めの十秒で 268 人。百二十m 先の山道に四人ずつの伊賀衆が十二組待ち、五人までの決まりで外せなかった）：
            //   本人から百二十m より先で待つ敵の組は三人まで（登る時に組の形と斬り合いは残る）
            const keep = ally ? 3 : Math.hypot(cx0 / us.length - me.x, cz0 / us.length - me.z) > 120 ? 3 : 5;   // 味方の後ろの組は三人まで（旗と将が残れば形は見える）・敵は五人まで
            if (us.length <= keep || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) || !far(u.pos))) continue;
            let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; }
            gs.push({ us, keep, d: Math.hypot(cx / us.length - me.x, cz / us.length - me.z) });
          }
          gs.sort((a, b) => b.d - a.d);
          for (const { us, keep } of gs) {
            if (over <= 0) break;
            //   11/28 19:55 UTC クラウド 伊賀の持ち主（K564：mem_budget 40 --mobile で八〜四十秒に筒井順慶の備へ供回りが47人足され53人外された＝
            //   ここで将の供回り（officerGuard）を外すと lord_retinue.js が一人きりの将とみて足し直し、作っては捨てるを三秒ごとに回していた）：供回りは外さない
            const cut = us.filter((u) => !(u.officerGuard && u.officerGuard.alive) && !u._retExtra && !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho').reverse();
            for (let k = 0; k < cut.length && over > 0 && us.length - k > keep; k++) { if (igaSeen(rt, cut[k])) continue; try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
          }
        }
        //   11/28 21:40 UTC 同（K564：越えの間、本人から七十〜百m の寄せ（attack）の下知の味方の組で誰も斬り合わない名の無い兵が四十〜六十人）：
        //   まだ越える時は、下知を問わず、本人とカメラから百m 外で誰も斬り合わない組（敵味方とも）の名の無い兵を、遠い組から一組三人まで外す
        if (over > 0) {
          const gs2 = [];
          for (const g of rt.army.groups) {
            if (g.isPlayerSquad || g.routed || !g.units || g.civ || g.k781solo) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= 3 || us.some((u) => u.atk || u.isPlayer || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) ||
                Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 100 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) <= 100))) continue;
            let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; }
            gs2.push({ us, d: Math.hypot(cx / us.length - me.x, cz / us.length - me.z) });
          }
          gs2.sort((a, b) => b.d - a.d);
          for (const { us } of gs2) {
            if (over <= 0) break;
            const cut = us.filter((u) => !(u.officerGuard && u.officerGuard.alive) && !u._retExtra && !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && !u.keepReal && u.type !== 'busho').reverse();
            for (let k = 0; k < cut.length && over > 0 && us.length - k > 3; k++) { if (igaSeen(rt, cut[k])) continue; try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
          }
        }
        //   まだ越える時は、本人とカメラから百m 外へ逃げ去った組（flee・崩れ。200秒に裏へ回る伊賀衆が183m 先）の名の無い兵を外す（戦場を去った者）
        for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
          for (const u of g.units) {
            if (over <= 0) break;
            if (!u.alive || u.gone || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.type === 'busho' ||
                Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 100 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) <= 100) || igaSeen(rt, u)) continue;
            try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
          }
        }
      }
    }
    // 11/21 クラウド kaito2（司令塔：cloud-06 の act で362秒・土橋へ登る段で本人が囲まれて倒れた）：共通の sideGuard（guard_refill.js）で、
    //   命が四割五分を切り三歩半内に敵が三人以上の時、近くの味方の組を本人の横へ寄せる。敵は弱めない・兵は足さない
    if (F.step === 2 || F.step === 3) sideGuard(rt, { key: '_igaSgT', cd: 15, hp: 0.7 });   // act 419秒：布陣の塊の足軽の一太刀 25・33 で四割五分を待つと間に合わなかった→七割で寄せる
    // 11/18 19:58 UTC 伊賀の持ち主（act bot 1947：267秒 山道の伊賀衆の侍と追い討つ伊賀衆が本人のすぐそばで六秒立つ・前にも三度）：
    //   組ごとの直しでは取りこぼすので、段を問わず一秒ごとに、本人と同じ踏み面の三歩半内で狙いの無い敵は本人へ斬りかかる。
    if (!F.ending && !(F.igaBesideAt > rt.t) && rt.player.u.alive) {
      F.igaBesideAt = rt.t + 1;
      const me = rt.player.u;
      // 12/12 クラウド 伊賀の持ち主（台帳 9170「無傷で二十一人」：act 2143 の土橋の段 178〜192秒、本人の二m 内の『山道の伊賀衆』が
      //   hold・noTarget・aggro0 のまま討たれ打ち返さない）：本人と同じ踏み面の三歩半内に入った山道の伊賀衆は、組ごと起こして本人へ斬りかかる。兵は足さない
      for (const r of F.roadGuards || []) {
        // 退きの段（2.5）の組は起こさない（act 1400 の包囲の夜で陣の口まで追って「押し負け」の負け）。登りの段の登りの組だけ
        if (F.step !== 2 || r.igaStep !== 2 || r.routed || !r.count || r.retreatOnly || r.order === 'retreat' || r._igaNearWoke) continue;
        const near = r.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.downed && u.noTarget &&
          Math.abs(u.pos.y - me.pos.y) < 1.5 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 3.5 && !rt.army.wallBetween(u.pos, -1, me.pos));
        if (!near) continue;
        r._igaNearWoke = true;
        igaAdvance(r, r.igaHome || { x: r.anchor.x, z: r.anchor.z }); r.path = null; r.onArrive = null; r.noAI = false;
        r.order = 'attack'; r.aggro = 12; r.seekRange = 12; r.focus = me; r.guard = true; r.guardLeash = 8; r.guardSight = 12;
        for (const u of r.units) if (u.alive && !u.fleeing && !u.woundOut) { u.target = me; u.moveTo = null; u.aiT = 0; }
      }
      // 12/24 12:50 UTC 同（act bot --mobile 1240 も239秒★：崩れて退く『山道の伊賀衆』の侍は retreat の号令が毎回狙いを外し、三歩半内で六秒立つ）：
      //   退く組は、本人が五m・高さの差三m 内に追いすがったら組ごと振り向いて斬りかかる（attack・的は本人）。本人が十六m 離れたら元の退く先へ戻る。兵は足さない
      if (!K1224IGARB_OFF) for (const r of F.roadGuards || []) {
        if (!r.igaRoadBroke || r.routed || !r.count) continue;
        const near = (lim) => r.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.downed && u.type !== 'bow' && u.type !== 'gun' &&
          Math.abs(u.pos.y - me.pos.y) < 3 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < lim && !rt.army.wallBetween(u.pos, -1, me.pos));
        if (r.order === 'retreat' && near(5)) {
          r._igaTurn = true; r.order = 'attack'; r.focus = me; r.aggro = 8; r.seekRange = 8;
          for (const u of r.units) if (u.alive && !u.fleeing && !u.woundOut && u.type !== 'bow' && u.type !== 'gun') { u.target = me; u.moveTo = null; u.aiT = 0; }
        } else if (r._igaTurn && r.order === 'attack' && !near(16)) {
          r._igaTurn = false; r.order = 'retreat'; r.focus = null;
        }
      }
      for (const u of rt.army.units) {
        if (u.team === me.team || !igaReady(u) || u.noTarget || u.fleeing || u.isStruct || u.group?.civ || u.group?.retreatOnly ||
            (u.target && u.target.alive) || u.atk || Math.abs(u.pos.y - me.pos.y) >= 1.5 ||
            Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= 3.5 || rt.army.wallBetween(u.pos, -1, me.pos)) continue;
        u.target = me; u.moveTo = null; u.aiT = 0;
      }
      // 11/18 23:50 UTC 伊賀の持ち主（act bot 2340 二本：180・233秒「すぐそばの敵が六秒なにもしない」＝POSLOG で、本人が山道の下の段へ降りた所に、
      //   上の道の伊賀衆が一段（1.5〜3.5m）上から本人を狙ったまま切岸の縁で足踏み）：三秒続けて縁に立つ者は、本人の段へ飛び降りて斬りかかる（一度に二人まで）。
      let drops = 0;
      for (const u of rt.army.units) {
        if (u.team === me.team || !igaReady(u) || u.noTarget || u.fleeing || u.isStruct || u.group?.civ || u.group?.retreatOnly) continue;
        const dy = u.pos.y - me.pos.y, d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        // 11/19 01:55 UTC 伊賀の持ち主（act bot 0141 三本とも「山道の伊賀衆がそばで六秒」155・209・219秒）：下の段から本人を見上げる者（dy −1.5〜−3）と、
        //   真っ直ぐの降り先が段の縁で高さが合わない者を取りこぼしていた。上下どちらの段も数え、降り先は本人のまわりの八つの角から高さの合う所を選ぶ。
        if (Math.abs(dy) < 1.5 || Math.abs(dy) >= 3.5 || d >= 5 || u.target && u.target !== me || u.swing && !u.swing.done || (dy > 0 && rt.army.wallBetween(u.pos, -1, me.pos))) { u.igaBankT = 0; continue; }
        u.igaBankT = (u.igaBankT || 0) + 1;
        if (u.igaBankT < 3 || drops >= 2) continue;
        const a0 = Math.atan2(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        let nx = 0, nz = 0, ny = 0, ok = false;
        for (let k = 0; k < 8 && !ok; k++) {
          const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4;
          nx = me.pos.x + Math.sin(a) * 1.8; nz = me.pos.z + Math.cos(a) * 1.8; ny = rt.world.heightAt(nx, nz);
          ok = Math.abs(ny - me.pos.y) <= 0.8 && !rt.army.wallBetween(me.pos, -1, { x: nx, y: ny, z: nz });
        }
        if (!ok) continue;
        drops++; u.igaBankT = 0;
        u.pos.set(nx, ny, nz); u.mesh?.position.copy(u.pos); if (u.vel) u.vel.x = u.vel.z = 0;
        u.target = me; u.moveTo = null; u.aiT = 0;
      }
    }
    if (F.momochi && !F.momochi.retreatOnly && F.momochi.order !== 'hold') { F.momochi.order = 'hold'; F.momochi.dest = null; F.momochi.focus = null; }
    // 退く下知の後も、投げた石は着地まで進める。空中に止めない。
    igaWallStones(rt, dt);
    if (F.step === 2 || F.step === 2.5) igaWallVolley(rt, dt);
    // 11/18 K358（写真 874×402・300秒）：南の土橋の段で本人だけが坂に立ち、味方の列は麓に残って周りに誰もいなかった。
    //   土橋の段の間、本人から三十m より離れた味方の組を本人の後ろへ寄せる（四秒に一度・兵は足さない・igaGather の道順を使う）
    // 11/17 照らし直し（cloud-07）：200秒の登りの写真で切岸の細道に本人と一人だけ。土橋の手前の登りの間も、遅れた組を本人の後ろへ寄せる
    // 11/17 iMac の検品：段4（麓の陣へ退き）の下りも本人と一人だけの散歩に見えた。退きの道の間も遅れた組を寄せ、列で下りる
    if ((F.step === 2 || (F.step === 2.5 && F.dp?.cur?.s.kind === 'move')) && !(F.bridgeSupAt > rt.t) && rt.player.u.alive && F.oda && F.bridge) {
      F.bridgeSupAt = rt.t + 4;
      const P = rt.player.u.pos;
      F.oda.forEach((g, i) => {
        // 道を歩いている組も、十二秒ごとに本人の今の居場所へ行き先を直す（本人が先へ駆けると、前の行き先の所で止まった。11/17 検品の撮り直し）
        if (!g || g === F.ram || g.routed || !g.count || (g.order === 'path' && rt.t - (g._igaSupT || -99) < 12)) return;
        const c = g.center();
        // 11/18 クラウド04（照らし直し③：200秒の登りの写真で前に味方が映らない）：登りの間は先頭の組を本人の次の道の折れ目（前）へ。
        //   カメラは本人の後ろから登りの先を見るので、後ろへ寄せた組は画に入らなかった。残りの組は今までどおり本人の後ろ
        if (F.step === 2 && i === 0 && F.bridgeRoad && F.bridgeStarted == null) {
          const k = Math.min(BRIDGE_ROAD_INDEX, Math.floor(F.bridgeRoad.s) + 1), q = APPROACH[k];
          if (q && Math.hypot(c.x - q[0], c.z - q[1]) > 10) { g._igaSupT = rt.t; igaGather(rt, g, { x: q[0], z: q[1] }); }
          // 11/18 クラウド04（cloud-50 の撮り直し③：200秒に坂で本人ひとり）：先頭の組が折れ目に寄ったら、その先の山道の伊賀衆を起こして
          //   味方と斬り合わせる（本人の三十〜六十m 先で斬り合いが見える）。伊賀衆は本人を待たずに先頭の組へ打ちかかる
          const lead = g.units.find((u) => igaReady(u));
          if (q && lead && Math.hypot(c.x - q[0], c.z - q[1]) < 26) for (const r of F.roadGuards || []) {
            if (r.igaStep !== 2 || r.routed || !r.ambush || !r.count) continue;
            if (Math.hypot(r.igaHome.x - q[0], r.igaHome.z - q[1]) > 28) continue;
            igaAdvance(r, r.igaHome); r.path = null; r.onArrive = null;
            for (const u of r.units) u.noTarget = false;
            r.order = 'attack'; r.aggro = 30; r.seekRange = 30; r.focus = lead; r.guard = true; r.guardLeash = 14; r.guardSight = 30;
            g.focus = r.units.find((u) => igaReady(u)) || null; g.aggro = 30;
          }
          return;
        }
        // 11/18 クラウド04（伊賀③△「霧の坂で十人ほど」）：登りの間は後ろの組を三十m でなく十八m で寄せ、本人の周りの列を画に入れる
        if (Math.hypot(c.x - P.x, c.z - P.z) > (F.step === 2 ? 18 : 30)) { g._igaSupT = rt.t; igaGather(rt, g, { x: P.x + (i - 1) * 5, z: P.z + 6 }); }
      });
    }
    rt.world.def.raidSenseDistance = igaHoldingRaid(rt) ? 32 : 0;
    // 戦の時計と兵の時計の差で、最後の寄せだけ五人枠に戻さない。
    // 山道でも同時に斬りかかる人数を絞り、深手の時は味方の後ろへ下がる余地を残す。
    const mountainFight = F.step === 2 || F.step === 2.5;
    rt.army.igaRaidFrontUntil = igaHoldingRaid(rt) || mountainFight ? rt.army.time + 1 : 0;
    // 下がる間は一人が追い、後続は味方と組み合う。手当てを終えれば通常の迎撃へ戻す。
    rt.army.igaRaidRecovering = (igaHoldingRaid(rt) || mountainFight) && igaNeedsTreatment(rt);
    // 遅れて届く人の形と増援も、一秒に一度だけ仕立てる。
    if (!(F.igaHoroAt > rt.t)) { F.igaHoroAt = rt.t + 1; F.igaHoroDress();
      // 11/18 クラウド 04:20（act bot 0404：朝の滝川の先手が move・行き先無のまま (36,95) で重なった）：
      //   重なってから広げるのでは bot が先に数える。朝の三つの備は、行き先が消えた一秒の内に今の所を持ち場の hold へ替える。
      for (const h of F.lateHosts || []) { const g = h.group;
        if (!g || g.routed || g.order !== 'move') continue;
        const c = g.center();
        // 行き先があっても十二秒ほとんど動かなければ（小屋の縁の迂回で詰まる）、今の所で hold に組み直す。
        if (g.dest) { const k = g._igaLateMv;
          if (!k || Math.hypot(c.x - k.x, c.z - k.z) > 1.5) { g._igaLateMv = { x: c.x, z: c.z, t: rt.t }; continue; }
          if (rt.t - k.t < 12) continue; }
        g._igaLateMv = null; g.dest = null; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g._fitAt = 0; g.onArrive = null; } }
    depthTick(rt, dt);
    // 11/18 クラウドク四（act bot：主郭 (5,-97) で共通の「遠くの備」五人が号令 hold のまま一点に重なり271秒から止まる★★）：
    //   五秒に一度、一点に重なった動かない備だけ、まわりの歩ける所へ輪に広げる。動く組・戦う組は触らない。
    if (!(F.igaSpreadAt > rt.t)) { F.igaSpreadAt = rt.t + 5;
      for (const g of rt.army.groups) {
        // 11/18 iga-owner-1118b（act bot 526秒：筒井定次の手15人が号令 path・行き先5歩のまま (21,-31) の折れ目で重なり10組）：
        //   道を行く味方の組も、十秒動かず重なったら次の折れ目へ送り、広げる。
        // 11/18 iga-owner-1118e（act bot 0345：486秒 追い討つ伊賀衆8人が尾根道を退く path のまま (1,-72) の主郭の口で重なり18組）：退く城兵の組も同じに。
        const walking = g.order === 'path' && Array.isArray(g.path);   // 11/18 ク四：寄せる伊賀衆（敵の path）も同じに（act bot 456秒 西の谷から寄せる9人が (-51,20) で重なり10組）
        // 着いた move（行き先無）も hold と同じに広げる（act bot 0050：朝の滝川の先手12人が (36,96) で重なり9組）。
        const settled = g.order === 'hold' || g.order === 'move' && !g.dest;
        // 12/12 23:40 UTC クラウド伊賀の持ち主（act bot --mobile 2323：291秒 退きの段、追い討つ伊賀衆8人が号令 attack・行き先無のまま (4,-73) で重なり6組★★）：
        //   行き先の無い attack の敵の組も、五秒動かず重なっていれば輪に広げる（号令と狙いは触らない）。?k1212igaatk=0 で前
        const atkStill = !K1212IGAATK_OFF && g.order === 'attack' && !g.dest && g.team !== rt.player.u.team;
        if (g.routed || (!settled && !walking && !atkStill) || g === rt.player.group) continue;
        const us = g.units.filter(u => u.alive && !u.gone && !u.dying && !u.isPlayer && !u.fleeing && !u.mounted);
        if (us.length < 4) continue;
        let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
        // 11/18 iga-owner-1118b（act bot 256秒：(2,-97) で同じ五人が重なり4組のまま）：中心から半歩の数では外れていた。bot と同じ二人の間の半歩で数える。
        let close = 0;
        for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++)
          if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.6) close++;
        if (close < us.length * 0.4) { g._igaStall = null; continue; }
        if (atkStill) {
          const k = g._igaStall;
          if (!k || Math.hypot(cx - k.x, cz - k.z) > 1.5) { g._igaStall = { x: cx, z: cz, t: rt.t }; continue; }
          if (rt.t - k.t < 5) continue;
        }
        if (walking) {
          const k = g._igaStall;
          if (!k || Math.hypot(cx - k.x, cz - k.z) > 1.5) { g._igaStall = { x: cx, z: cz, t: rt.t }; continue; }
          if (rt.t - k.t < 10) continue;
          g._igaStall = null;
          if (g.pathIdx < g.path.length - 1) g.pathIdx++;
          // 列の要が先へ進んだままだと、後列は同じ折れ目へ押し戻される。
          // 兵の足場から道順を歩き直し、空いている場所へ一人ずつ広げる。
          if (g.anchor && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) > 2) {
            g.anchor = { x: cx, z: cz }; g._fitAt = 0; g._waitT = 0;
          }
          for (const u of us) { u.moveTo = null; u.aiT = 0; }
          igaSpreadNear(rt, us, cx, cz);
          continue;
        }
        // 11/18 iga-owner-1118e（act bot 0332：562秒 滝川の先手12人が move・行き先無のまま (35,95) で重なり8組）：
        //   着いた合図（onArrive）が来ず行き先だけ消えた味方の備は、今いる所を持ち場に hold へ替え、槍の横並びに組み直させる。
        if (g.order === 'move' && !g.dest && g.team === rt.player.u.team) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g._fitAt = 0; g.onArrive = null; }
        // 輪ではなく、ひまわりの種の並び（人数が多くても隣と一歩あける）。
        // 重なっている者だけを動かし、一度に三歩まで（act bot 0046：離れて立つ者を輪の中へ九歩飛ばしていた）。
        us.forEach((u, i) => {
          const a = i * 2.4, r = 0.8 * Math.sqrt(i + 1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
          if (!us.some((o) => o !== u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6) || Math.hypot(x - u.pos.x, z - u.pos.z) > 3) return;
          if (rt.world.walkable?.(x, z) === false || Math.abs(rt.world.heightAt(x, z) - u.pos.y) > 1.2) return;
          u.pos.x = x; u.pos.z = z;
        });
      } }
    // 印を調べるための毎コマの配列コピーは作らない。
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    if (F.ending) return;
    if (!rt.player.u.alive || rt.over) return;
    if (!F.step && IG_OPEN.tick(rt, igaOpenCtx())) this.raid(rt);
    // 12/19 12:05 UTC クラウド伊賀の持ち主（段1 夜討ちの本人の討ち0〜2）：陣口の外から寄せる一番手は、陣口の布陣の備（織田の備 1）と
    //   先手に四十五〜七十秒で十人とも討たれ、陣の中の本人へ一人も来なかった。寄せて二十五秒の間、本人から十二m より外の兵は
    //   味方に狙わせず（潜む時と同じ印）、本人の外の狙いを外して寄せ切らせる（土橋の林の伊賀衆の打って出と同じ手・兵は足さない）
    if (!K1219IGARD_OFF && F.raiders?.[0]?.igaSent && !F.raidRushDone) {
      const g = F.raiders[0], P = rt.player.u.pos;
      if (!F.raidRushEnd) F.raidRushEnd = rt.t + 25;
      const over = rt.t >= F.raidRushEnd;
      for (const u of g.units) {
        const out = !u.alive || u.fleeing || u.woundOut || g.routed || g.order === 'flee';
        if (!out && !over && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) >= 12) {
          if (!u.igaRush) { u.igaRush = true; u.noTarget = true; u.igaLurk = true; }
          if (u.target && !u.target.isPlayer && u.target.team === 0) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0.5; }
        } else if (u.igaRush) { u.igaRush = false; u.igaLurk = false; if (u.alive && !u.woundOut) u.noTarget = false; }
      }
      if (over) F.raidRushDone = true;
    }
    // 12/19 14:05 UTC クラウド伊賀の持ち主（act bot 1334 の65秒★★『陣の口の印に着いて六秒なにも起きない』・POSLOG 1341：二番手『東から忍び寄る伊賀衆』八人が
    //   陣の口の本人の二〜三m まで来ても、陣の口へ着くまで味方に狙わせない印（noTarget）のまま道を歩き続け、十〜十二秒斬り合わなかった）：
    //   二番手・三番手は、組の誰かが本人の十二m 内に来たら印を外し本人へ斬り掛からせる（兵の数・刃は同じ・?k1219igaen=0 で前）
    if (!K1219IGAEN_OFF && F.step === 1 && F.raiders) {
      const P = rt.player.u.pos;
      for (let i = 1; i < F.raiders.length; i++) {
        const g = F.raiders[i];
        if (!g?.igaSent || g.igaNearFreed || g.routed || g.retreatOnly) continue;
        const live = g.units.filter((u) => u.alive && !u.fleeing && !u.woundOut);
        if (!live.some((u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12 && Math.abs(u.pos.y - rt.player.u.pos.y) < 3)) continue;
        g.igaNearFreed = true;
        for (const u of g.units) { u.igaLurk = false; if (u.alive && !u.fleeing && !u.woundOut) u.noTarget = false; }
        g.path = null; g.focus = rt.player.u; g.order = 'attack'; g.igaRaidPost = null;
        igaMelee(rt, g);
      }
    }
    if (rt.player.u.hp < rt.player.u.maxHp * 0.5 && !(F.retreatHintAt > rt.t)) {
      F.retreatHintAt = rt.t + 30;
      rt.bark('来た道を戻れ！　味方の後ろで傷の手当てをせよ', true);
    }
    // 本物へ替えた備えも持ち場を守る。近づいただけで城兵が麓へ突撃しない。
    if (!(F.sonaeCheckAt > rt.t)) {
      F.sonaeCheckAt = rt.t + 0.3;
      for (const h of F.jinHosts) for (const g of (Array.isArray(h.army.wk?.groups) ? h.army.wk.groups : [])) {   // noFake（K285）の空の入れ物は groups を持たない
        if (g.igaGuard) continue;
        g.igaGuard = true;
        if (g.team === 1) {
          g.faction = 'iga';
          for (const u of g.units) if (u.type === 'samurai' || u.type === 'busho') u.nanori = '伊賀の地侍なり！';
        }
        // 実兵へ替わった直後でも、先に届いた退去の下知を守備で上書きしない。
        // 包囲の夜（段二・五）から城兵は北へ歩いて退いている。
        if (g.retreatOnly || F.step >= 3 && g.team === 1) continue;
        g.noAI = true; g.order = 'hold'; g.guard = true;
        g.guardLeash = 6; g.guardSight = 12; g.seekRange = 8;
      }
    }
    // 本陣の待機と道詰まりを区別する。堀の奥の守りを解いて前線へ出さない。
    const chief = F.honjin?.general, cg = chief?.group;
    if (chief?.alive && !chief.fleeing && !chief.woundOut && !chief.target && chief.moving < 0.1 &&
        (cg.order === 'attack' || cg.order === 'assault' || cg.order === 'move' || cg.order === 'path')) {
      F.campWaitT = (F.campWaitT || 0) + dt;
      if (F.campWaitT > 8 && !(F.campWaitSayT > rt.t) && rt.distTo(chief.pos) < 50) {
        F.campWaitSayT = rt.t + 20;
        rt.bark(chief.stk?.n > 0 || chief.stk?.d > 0 || chief._gated
          ? '本陣の使い「道が塞がってござる。旗本を先に通されよ」'
          : '本陣の使い「久太郎殿は本陣で下知なさる。旗本は守りを固めよ」', true);
      }
    } else F.campWaitT = 0;
    F.guideT = (F.guideT || 0) - dt;
    const guide = F.guideT <= 0;
    if (guide) {
      F.guideT = 0.5;
      const rain = document.getElementById('rain-mark');
      if (rain && !rain.hidden) rain.textContent = '▲ 矢が降る　落ちる所を離れよ';
      // 任務の行数・大きな字にも合わせる。毎コマの寸法読みはしない。
      let bottom = F.taskLabel.getBoundingClientRect().bottom;
      if (!F.bossLabel.hidden) bottom = Math.max(bottom, F.bossLabel.getBoundingClientRect().bottom);
      F.targetStyle.setProperty('top', `${bottom + 8}px`, 'important');
    }
    if (guide && (F.step === 1.5 || F.step === 2.5 && F.dp?.cur?.s.kind === 'hold') && !F.ending) igaDrawToPlayer(rt);
    if (guide && F.step === 1) {
      // 消火・迎撃の下知と、深手の者が向かう手当ての印を食い違わせない。
      if (F.bucketOn && igaNeedsDousing(rt)) F.bucketManual = true;
      const text = igaNeedsTreatment(rt) ? '味方の後ろへ下がり、血を止めよ' :
        igaNeedsDousing(rt) ? `小屋の火へ。水を八秒掛けよ（${F.doused}／3軒）` : F._igaRaidSpent ? '陣の口の列に戻り、次の寄せに備えよ' : '陣の口で、伊賀衆の夜討ちを防げ';
      rt.objProgress('main', text);
      if (F.bucketOn && igaNeedsDousing(rt) && !igaNeedsTreatment(rt) && !F.douseHelp) {
        F.douseHelp = true;
        rt.say('丹羽の組頭', '火消しの組が動けぬ。控えの者は消火に回れ', 4);
      }
      igaRaidPatrol(rt);
      igaDrawToPlayer(rt);
      // 近づく敵の足音を先に鳴らす。背後の知らせは夜討ちで一度だけ。
      const p = rt.player.u;
      for (const u of rt.army.units) {
        if (!u.alive || u.team === p.team || u.isStruct || u.fleeing || u.woundOut || u.noTarget || u.group?.ambush || u.type === 'gun' || u.type === 'bow') continue;
        const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d < 24 && u.moving > 0.1 && !(F.igaFootAt > rt.t)) { F.igaFootAt = rt.t + 0.8; rt.army.play('step', u.pos, 0.9); }
        if (d > 24 || Math.abs(u.pos.y - p.pos.y) > 3 || (dx * Math.sin(p.heading) + dz * Math.cos(p.heading)) / (d || 1) >= 0.5 || rt.army.wallBetween(p.pos, p.team, u.pos)) continue;
        if (u.igaRearReadyAt == null) u.igaRearReadyAt = rt.t + 0.6;
        igaRaidNotice(rt, u);
      }
    }
    if (guide && F.step === 2 && !K1228IGAGP_OFF) igaGatePull(rt);
    if (guide && (F.step === 2 || F.step === 2.5)) {
      const playerRoad = F.guardPlayerRoad || (F.guardPlayerRoad = {});
      roadPoint(rt.player.u.pos, playerRoad);
      for (const g of F.roadGuards) {
        // 12/12 毎コマの使い捨ての配列を作らず数える（重さ）
        if (g.noRout) { let n = 0; for (const u of g.units) if (u.alive && !u.fleeing && ++n >= 3) break; if (n < 3) { g.noRout = false; g.morale = Math.min(g.morale, 20); } }
        if (g.igaStep !== F.step || g.routed) continue;
        const homeRoad = g.igaHomeRoad || (g.igaHomeRoad = {});
        if (homeRoad.along == null) {
          const home = g.igaHome;
          const point = g.igaHomeProbe || (g.igaHomeProbe = {});
          point.x = home.x; point.z = home.z; point.y = rt.world.heightAt(home.x, home.z);
          roadPoint(point, homeRoad);
        }
        // 道の中心から三歩外れた本人も、同じ踏み面ですぐそばなら迎える。
        // 平面だけ近い上下の段や、柵の向こうへは斬り込まない。
        const player = rt.player.u;
        // 11/18 iga-owner-1118c：持ち場から追って出た組（綱は十歩）は、本人が持ち場の八歩の外にいると迎えず六秒立った（act bot）。綱の内まで迎える。
        const closePlayer = igaReady(player) && g.units.some(u => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && !u.rearWound && !u.dropped && u.wpnKind !== 'none' && Math.abs(u.pos.y - player.pos.y) < 1.5 &&
          Math.hypot(u.pos.x - player.pos.x, u.pos.z - player.pos.z) < (Math.hypot(player.pos.x - g.igaHome.x, player.pos.z - g.igaHome.z) < (g.igaStep === 2 ? 20 : 14) ? 8 : 3) &&
          !rt.army.wallBetween(u.pos, -1, player.pos));
        // 伏せの印が先に外れた組も、目の前に来た寄せ手には起きて応戦する。
        if (g.ambush || closePlayer && (g.order === 'hold' || g.units.some(u => u.alive && u.noTarget))) {
          // 上下の折り返しを隔てた近さでは起こさず、道を歩いて近づいた時に迎える。
          // 道を外れて斜面を真っすぐ寄っても、すぐ横（八歩）まで来た寄せ手には起きて迎える（11/16 遊び：六秒突っ立つ敵）。
          // 11/18 クラウド 04:35（act bot 0429：登りの190秒、25歩内に山道の伊賀衆が十五人 hold のまま起きず、討ち取り4）：
          //   登りの段の組は、道から六歩・道沿い三十歩まで、または同じ高さで十六歩内まで来た本人に起きて迎える。
          const wide = g.igaStep === 2 && (playerRoad.d <= 6 && Math.abs(playerRoad.along - homeRoad.along) <= 30 ||
            Math.hypot(player.pos.x - g.igaHome.x, player.pos.z - g.igaHome.z) < 16 && Math.abs(player.pos.y - rt.world.heightAt(g.igaHome.x, g.igaHome.z)) < 3);
          if (!closePlayer && !wide && (playerRoad.d > 3 || Math.abs(playerRoad.along - homeRoad.along) > 25)) continue;
          igaAdvance(g, g.igaHome);
          // 自分の持ち場への出撃に、麓を回る経路を付けない。
          g.path = null; g.onArrive = null; g.order = 'attack';
          // 登りの組は綱を十六歩に（十歩では、広く起きた組が綱の端で本人を見たまま六秒立った・act bot 0442）。
          g.guard = true; g.guardLeash = g.igaStep === 2 ? 16 : 10; g.guardSight = 25;
          g.aggro = 22;
        }
        if (closePlayer) {
          g.focus = player;
          // 別の段や柵の向こうの古い相手を追い続けず、同じ踏み面の相手へ向き直る。
          // 既にそばの味方と組み合っている兵の攻撃は残す。
          for (const u of g.units) {
            if (!igaReady(u) || Math.abs(u.pos.y - player.pos.y) >= 1.5 ||
                Math.hypot(u.pos.x - player.pos.x, u.pos.z - player.pos.z) >= 8 ||
                rt.army.wallBetween(u.pos, -1, player.pos)) continue;
            const old = u.target;
            if (old && igaReady(old) && Math.abs(old.pos.y - u.pos.y) < 1.5 &&
                Math.hypot(old.pos.x - u.pos.x, old.pos.z - u.pos.z) < 8 &&
                !rt.army.wallBetween(u.pos, -1, old.pos)) continue;
            u.target = player; u.moveTo = null; u.aiT = 0;
          }
          continue;
        }
        if (g._igaPull > rt.t) { g.focus = player; continue; }
        // 折れ目の先は見通せなくても、道をたどって寄せ手を迎える。
        // 持ち場から道沿いに二十二歩まで。真上の別の段の兵へ狙いを吸われない。
        const road = g.igaRoadProbe || (g.igaRoadProbe = {});
        let foe = null, nearest = 22;
        for (const u of rt.army.units) {
          if (u.team === g.team || u.isStruct || u.noTarget || !igaReady(u)) continue;
          const d = Math.hypot(u.pos.x - g.igaHome.x, u.pos.z - g.igaHome.z);
          if (d >= 22) continue;
          roadPoint(u.pos, road);
          if (road.d > 3) continue;
          const along = Math.abs(road.along - homeRoad.along);
          if (along >= nearest) continue;
          foe = u; nearest = along;
        }
        // 11/18 iga-owner-1118e（act bot 0352：237秒 道から三歩外れた本人のすぐそばで山道の伊賀衆の侍が六秒立つ）：
        //   道沿いの近い相手がいなければ、同じ踏み面で八歩内の本人へ向かう。
        g.focus = foe && nearest <= 4 || !closePlayer ? foe : player;
      }
    }
    if (F.step === 1) {
      if (F.bucketOn && F.doused < 3) {
        let crew = F.bucketCrew || F.ram;
        // 控え自身が消火を引き継いで詰まった時も、別の夜番が歩いて交代する。
        const backup = crew !== F.honjin.guard && !gone(F.honjin.guard) ? F.honjin.guard : F.nightWatch;
        if ((gone(crew) || F.bucketStallT >= 26) && backup && crew !== backup && !gone(backup)) {
          crew = F.bucketCrew = backup;
          F.bucketIndex = -1; F.bucketT = 0; F.bucketStallT = 0;
          rt.say('丹羽の組頭', '本陣の控えは小屋の火を消せ', 4);
        }
        let i = F.bucketIndex;
        if (i < 0 || !F.fires[i]) {
          i = F.fires.findIndex(Boolean); F.bucketIndex = i; F.bucketT = 0;
          if (i >= 0) {
            const h = F.huts[i];
            // 二列の縦隊では後列が軒へ届かない。軒の外で横に並び、近い敵だけ迎える。
            crew.noAI = true; crew.fixed = false; crew._fitAt = 0;
            crew.formation = 'line'; crew.width = 5;
            crew.guard = true; crew.guardLeash = 3; crew.seekRange = 3;
            crew.order = 'move'; crew.dest = { x: h.x, z: h.z + 4.2 };
            crew.onArrive = (g) => { g.order = 'hold'; g.facing = Math.PI; };
          }
        }
        if (i >= 0) {
          const h = F.huts[i]; let buckets = 0;
          for (const u of crew.units) if (u.alive && !u.gone && !u.dropped && !u.downed && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget &&
              !u.atk && !u.swing && !u.target?.alive && Math.hypot(u.pos.x - h.x, u.pos.z - h.z) <= 5.2) buckets++;
          F.bucketAble = buckets;
          F.bucketStallT = buckets > 0 ? 0 : (F.bucketStallT || 0) + dt;
          F.bucketBlockedT = buckets > 0 ? 0 : (F.bucketBlockedT || 0) + dt;
          // 一人でも引き継げるが、二人の時の半分の速さで水を運ぶ。
          F.bucketT = buckets > 0 ? F.bucketT + dt * Math.min(1, buckets / 2) : 0;
          if (F.bucketT >= 8) this.douse(rt, i, false);
        }
      }
      const L = F.raiders || [];
      // 11/21 13:05 クラウド kaito2（戦略家 bot 1259 の112秒 raid「崩れた部隊が、また戦っている」東から忍び寄る伊賀衆・flee）：
      //   崩れて退く夜討ちの組は、逃げの印の無い取り残しも退かせる（土橋の林の組と同じ手）。
      for (const g of L) if (g?.routed && g.order === 'flee') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.noTarget) {
        u.fleeing = true; u.routIn = 0; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
      }
      // 退いた組へ命令を出し直さない。寄せの間に、味方へ戻って息を整える間を置く。
      for (let i = 1; i < L.length; i++) {
        // 手当ての下知と新手の寄せを重ねない。準備済みの兵は林で待つ。
        if (igaNeedsTreatment(rt)) break;
        // 11/18 夜50-08（描かずの通し：二番手が80秒・三番手が113秒にやっと出て、三番手は陣へ着く前に midA で退かされ、
        //   本人は 51〜159秒の百秒、十二歩の内に敵0人で立った）。二番手14秒・三番手26秒で寄せ、着いたら本人へ斬り込む。
        // 11/21 K467（kaito「十人ほどしか来ない。一気に大勢で来る」・描かずの数え：本人30m 内の敵 4〜11人）：二番手は一番手と同時（2秒）・三番手は8秒で寄せ、陣の口へ三十余人が一度に掛かる。兵の数は同じ。
        if (rt.t - F.stepT < (i === 2 ? 8 : 2)) break;
        // 先の組が陣口へ着いて戦っていれば、次の寄せを出す。
        // 生き残りの全滅待ちでは、陣を守れていても夜討ちが終わらない。
        // 裏の組は裏道を六十秒歩く（描かずの記録で 96→157秒）。前の組が着くのを待たず、前の組が出たら出す（11/18 クラウド 伊賀の持ち主）。
        if (L[i].igaSent || !L[i - 1].igaSent) continue;
        if (F.nextRaidAt == null) F.nextRaidAt = rt.t + (i === 1 ? 0 : 4);
        if (rt.t < F.nextRaidAt) break;
        F.nextRaidAt = null;
        // 東の組は (12,40)（陣の口の東の端）で味方に討たれ、本人と斬り合わなかった。内の (6,40) へ寄せる（11/18 クラウド 伊賀の持ち主）。
        if (igaAdvance(L[i], i === 1 ? { x: 6, z: 40 } : CAMP, true)) {
          { const g = L[i], arrive = g.onArrive; g.onArrive = (q) => { arrive?.(q); if (rt.player.u.alive && !q.retreatOnly) { q.focus = rt.player.u; q.order = 'attack'; igaMelee(rt, q); } }; }
          // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0428・0431・0435 の POSLOG：夜討ちの段に入った 80〜110秒、本人は陣の口 (3,37) で敵0〜1人のまま
          //   二十〜三十秒立ち、段1 の討ち取り 0〜3＝東の組は四十四m・裏の組は六十五m を歩いて来た）：二番手・三番手は陣の口まで駆けて寄せる（夜討ちの斬り込み）。
          //   着いたら常の足へ戻す（兵は足さない）。
          { const g = L[i], sp = g.speed, arrive3 = g.onArrive; g.speed = 4.2;
            g.onArrive = (q) => { q.speed = sp; arrive3?.(q); }; rt.after(35, () => { if (g.speed === 4.2) g.speed = sp; }); }
          rt.say('足軽', i === 1 ? '東から敵じゃ！　迎えよ！' : '裏道にも敵じゃ！', 2);
          if (i === 1) try { enemyRush(0.85); } catch (e) { console.error(e); }   // K467：寄せの始まりの音（陣太鼓の早打ちと鬨の声）
          // K467：一度に掛かった組が陣の口の味方に先に削られ、本人と斬り合う前に尽きた（act bot 0336：段1 の討ち取り0）。一番手と同じく寄せて三十秒は崩れにくく。
          { const g = L[i]; g.noRout = true; g.defMult = 2; rt.after(30, () => { g.noRout = false; g.defMult = 1; }); }
          // 描かずの記録（11/21）：東の組は林を出た (51,49) で、裏の組は裏道 (-30,66) で味方の番兵に捕まり、陣の口へ一人も着かなかった。
          //   陣の口へ着くまで（長くて三十五秒）味方に狙わせない。着いたら（onArrive）・時切れで常に戻す。
          //   igaLurk も付け、道中の組を gone() で尽きたと数えない（付けないと消火の済んだ所で夜討ちの段が寄せの着く前に終わった）。
          { const g = L[i], free = () => { for (const u of g.units) { u.igaLurk = false; if (u.alive && !u.fleeing && !u.woundOut) u.noTarget = false; } };
            for (const u of g.units) if (u.alive) { u.noTarget = true; u.igaLurk = true; }
            const arrive2 = g.onArrive; g.onArrive = (q) => { free(); arrive2?.(q); }; rt.after(35, free); }
        }
        break;
      }
      if (guide) rt.objProgress('main', igaNeedsTreatment(rt) ? rt.player.treatmentNext > rt.t
        ? '味方の後ろで休め。布を巻き直せるまで待て'
        : '敵から離れ、「血を止める」を三秒長押し' :
        F.doused < 3 ? `消火 ${F.doused}／3軒。${igaNeedsDousing(rt) ? '火のそばで水を掛けよ' : F.bucketAble >= 2 ? '火消しの組を守れ' : F._igaRaidSpent ? '陣の口の列で次の寄せに備えよ' : '味方と共に敵を防げ'}` : '火は消えた。味方の列で陣を守れ');
      for (const q of L) if (q.count < 3 && !gone(q)) q.morale = Math.min(q.morale, 20);
      // 組頭が消火の場所を知らせる。離れた場所の火を味方の台詞だけで消さない。
      const w = rt.t - F.stepT, foes = L.length >= 3 && L.every(gone);
      if (foes && !K1228IGAZ_OFF && !F._igaRaidSpent) { F._igaRaidSpent = true; rt.obj('main', '陣の口の列に戻り、次の寄せに備えよ', 'main'); }
      // 消火役が下知前に倒れても、生きた本陣の控えが次の更新で引き継ぐ。
      if (!F.bucketOn && w > 4 && (!gone(F.ram) || !gone(F.honjin.guard) || F.nightWatch && !gone(F.nightWatch))) { F.bucketOn = true; F.bucketIndex = -1; F.bucketT = 0; F.bucketStallT = 0; }
      if (F.doused < 3 && w > 55 && !F.nudge && !igaNeedsTreatment(rt)) {
        F.nudge = true;
        if (igaNeedsDousing(rt) && !F.douseHelp) rt.say('丹羽の組頭', '燃える小屋へ走れ。桶の水を掛けよ', 4);   // 釦の操作の説明を台詞に入れない（五1）
      }
      if (guide) {
        const trace = F.raidTrace || (F.raidTrace = { fires: 0, holding: '', held: 0, enemies: 0, nearest: 0 });
        trace.fires = F.fires.reduce((n, f) => n + (f ? 1 : 0), 0);
        trace.holding = rt.holdId || ''; trace.held = rt.holdT || 0; trace.enemies = 0; trace.nearest = Infinity;
        for (const g of L) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) {
          trace.enemies++; trace.nearest = Math.min(trace.nearest, Math.hypot(u.pos.x - CAMP.x, u.pos.z - CAMP.z));
        }
      }
      if (gone(F.niwa) && gone(F.tsutsui)) {
        this.lose(rt, '陣を守る味方が崩れ、陣を退く'); return;
      }
      // 消火と陣の保持が役目。林や切岸に残る一人の全滅を求め、消火済みでも時間で負けにしない。
      // 11/18 iga-owner-1118b（act bot 3回：夜討ちの段が 152・79・173秒とばらつき、7分を超える一番）：火が消えて陣を保っていれば、
      //   百秒で残りの寄せを林へ退かせる（midA が退かせる）。次の「陣の口を守れ」の三つの波で斬り合いは続く。
      // 11/18 iga-owner-1118g（act bot 0743：136秒 印「陣の口」に着いて六秒なにも起きない）：夜討ちの組が尽きた後も、
      //   消火の組の残りの火（一軒八秒）を待つ間は敵も台詞も無かった。敵が尽きたら組頭が皆で消せと呼び、三秒ごとに一軒ずつ消す。
      // 消火役が道や戦闘で動けず、林に残った敵も尽きない場合は、陣を守った後に控えが消火を引き継ぐ。
      // 本人が持ち場に戻るまでは進めず、最初の寄せと迎撃の時間も残す。
      // 消火役が軒に断続的に届くと、停止時間と水を掛けた時間が共に戻り続ける。
      // 一軒も消えない時間でも詰まりを見つけ、持ち場を守った後に控えへ引き継ぐ。
      const stalledFire = w >= 85 && (F.bucketBlockedT >= 26 || rt.t - F.raidFireProgressT >= 45) && igaRaidPostHeld(rt);
      if ((foes || stalledFire) && F.doused < 3 && !igaNeedsTreatment(rt)) {
        if (F.raidCleanT == null) { F.raidCleanT = rt.t; rt.say('丹羽の組頭', '火消しの組は残る火を消せ。ほかは陣を守れ', 4); }
        else if (rt.t - F.raidCleanT >= 3) {
          F.raidCleanT = rt.t;
          const i = F.fires.findIndex(Boolean);
          if (i >= 0) this.douse(rt, i, false);
        }
      }
      // 12/05 09:58 UTC クラウド 伊賀の持ち主（act 0933 の段1 が百七十四秒・中学生 0949 の段1 が百五十五秒＝戦が四百七十〜四百八十秒）：
      //   寄せを出し切った後の見切り 七十→六十秒・残りの見切り 百→八十五秒（次の「陣の口を守れ」の三つの波の斬り合いは変えない）。
      if (F.doused >= 3 && igaRaidPostHeld(rt) && (foes || w >= 60 && L.every((g) => g.igaSent) || w >= 85)) {
        if (!foes) rt.say('丹羽の組頭', '火は消えた。陣の口で次の敵に備えよ', 4);
        this.midA(rt); return;
      }

    }
    if (F.step === 3 && guide && rt.t - F.stepT <= (K1211IGA ? 1 : 8)) rt.objProgress('main', K1211IGA ? '陣の口へ来る城兵を討て' : '物見が木戸と曲輪を見張る');
    if (F.step === 3 && guide && rt.t - F.stepT > (K1211IGA ? 1 : 8)) {
      // 11/14 imac-own2：陣で立って二分待つだけにしない（act bot で 120 秒の待ち）。40 秒を過ぎたら、本人から遠い（60m 超）城内の遅れた兵は尾根の向こうへ抜けた事にする。
      // 11/15 クラウドわ：四十秒の立ち待ちを二十秒に（物見の報せの台詞は八秒で出る。通しで 490→531 秒が何も起きなかった）。
      // 11/18 22:45 UTC 伊賀の持ち主（POSLOG 2221：段4の後、陣で二十二秒立つだけ＝七分超えの一つ）：二十→十秒に（物見の報せの台詞は八秒のまま）。
      // 一度目に本人の近くにいた遅れ兵も、後に離れたら退去を確かめ直す。
      // 12/11 クラウド（kaito_play_1211 の7）：陣で立って待たせない。一秒目から三秒ごとに、本人から六十m 超の遅れ兵を尾根の向こうへ抜けた事にする（目の前で消さない）（?k1211iga=0 で前）
      if (rt.t - F.stepT > (K1211IGA ? 1 : 10) && rt.t >= (F.castleLateCheckAt || 0)) {
        F.castleLateCheckAt = rt.t + (K1211IGA ? 3 : 10);
        const me = rt.player.u.pos;
        // 陣の口まで追ってきた退却兵も出口待ちの列に含まれる。麓に残った遠い兵を見落とさない。
        for (const u of [...rt.army.units]) if (u.team === 1 && u.alive && !u.gone && !u.isStruct && !u.group?.civ && !u.group?.ambush && (u.pos.z < 0 || u.group?.igaCastleExitZ != null)) {
          // 12/05 クラウド 伊賀の持ち主（act bot --mobile 1146：退去待ちが357→503秒の百四十六秒・戦が五百四十五秒）：七十秒を過ぎても退き終わらない時は、本人から三十m 超の遅れ兵も尾根の向こうへ抜けた事に
          if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > (rt.t - F.stepT > 70 ? 30 : 60)) { if (!igaSeen(rt, u)) { u.fleeing = false; rt.army.despawn(u); } }
          // 本人が城へ近づくと遠方の遅れ兵として片付かない。退去の下知を受けていない組にも北への道を渡す。
          else if (u.group && u.group.igaCastleExitZ == null && !u.group._igaLateRetreat) {
            const g = u.group;
            g._igaLateRetreat = true;
            const road = [...APPROACH.slice(0, -1), ...RIDGE];
            igaCastleRetreat(g, road.filter((point) => point[1] < g.anchor.z));
          }
        }
        // 近くの退却兵は消さず、最後尾が三十秒進まなければ尾根道を歩き直す。
        for (const g of rt.army.groups) {
          if (g.igaCastleExitZ == null || !g.retreatOnly) continue;
          let rear = null;
          for (const u of g.units) if (u.alive && !u.gone && !u.woundOut && !u.rearWound && !u.dropped && u.pos.z > g.igaCastleExitZ) {
            if (!rear || u.pos.z > rear.pos.z) rear = u;
          }
          if (!rear) continue;
          const x = rear.pos.x, z = rear.pos.z;
          const last = g._igaExitProgress;
          // 前の兵だけが進むと列の中心は動くため、切岸に残った最後尾を見落とす。
          if (!last || last.unit !== rear || Math.hypot(x - last.x, z - last.z) >= 3) g._igaExitProgress = { unit: rear, x, z, t: rt.t };
          else if (rt.t - last.t >= 30) {
            const road = [...APPROACH.slice(0, -1), ...RIDGE];
            let nearest = 0, distance = Infinity;
            for (let i = 0; i < road.length; i++) {
              const d = Math.hypot(road[i][0] - x, road[i][1] - z);
              if (d < distance) { distance = d; nearest = i; }
            }
            g.anchor = { x, z }; g._waitT = 0;
            igaCastleRetreat(g, road.slice(nearest));
            g._igaExitProgress = { unit: rear, x, z, t: rt.t };
          }
        }
      }
      const clear = igaCastleCleared(rt);
      rt.objProgress('main', K1211IGA ? (clear ? '城は静まった' : '陣の口へ来る城兵を討て') : clear ? '城は静まった。物見の報せを待て' : '物見が城兵の退きを確かめている。陣を守れ');
      if (clear) this.inside(rt);
      // 城兵が曲輪に残る間は夜を保つ。秒数だけで空城にせず、北の口への退去を待つ。
    }
    // 11/18 クラウド kaito2（K365・全戦の一枚表）：本人が坂の下 (23,5) から土橋へ一歩も登らず九百秒止まり、1080秒で時切れ（act bot 5回とも）。
    //   史実でも第一戦の正面攻めは押し返された。土橋に着かないまま五分たったら、正面は攻めあぐねて麓を囲む段へ（共通の詰まらない決まり）
    // 11/19 04:45 UTC 伊賀の持ち主（中学生 bot：登りの山道で三百秒行き来・段3 だけで五分）：見切りを三百→二百秒に（act は二十〜三十秒で着く）
    // 11/19 06:50 UTC 伊賀の持ち主（act bot POSLOG 0639：登りの (8,-15)〜(10,-20) で百十秒、二十五歩内に山道の伊賀衆が二十〜四十人・討ち取り3＝段3 が百八十〜二百六十秒で七分を超す）：
    //   登って百十秒たっても土橋へ着かない時は、登りの道の伊賀衆が持ちこたえられず城へ崩れる（一度だけ。退きの段の組 2.5 と林・藪の衆は残す）
    if (F.step === 2 && F.bridgeStarted == null && !F.roadBroke && rt.t - F.stepT > 95) {   // 12/05 クラウド 伊賀の持ち主：未着の見切りを百二十秒に詰めたので百十→九十五秒
      F.roadBroke = true;
      for (const g of F.roadGuards || []) {
        if (g.igaStep !== 2 || g.routed || !g.units.some((u) => u.alive)) continue;
        // 頭（侍）が立つ組は morale 0 でも崩れない（army_morale.js headUp）。退きの号令で崩す（関ヶ原の大谷勢と同じ形）
        g.noRout = false; g.morale = 0; g.ambush = false; g.guard = g.guardOn = false; g.order = 'retreat';
        g.igaRoadBroke = true;
        for (const u of g.units) u.noTarget = false;
        // 12/12 23:50 UTC クラウド伊賀の持ち主（act bot --mobile 2332：234秒 崩れた山道の伊賀衆の侍が retreat・行き先無のまま本人のそばで六秒立つ）：
        //   退く先を道の二つ上の折れ目に（道をたどって城の方へ下がる）。?k1212igaatk=0 で前
        if (!K1212IGAATK_OFF && g.anchor) { const rd = {}; roadPoint(g.anchor, rd); const q = ROAD[Math.min(BRIDGE_ROAD_INDEX, Math.floor(rd.s || 0) + 2)]; if (q) g.dest = { x: q[0], z: q[1] }; }
      }
      rt.say('丹羽の組頭', '山道の伊賀衆が崩れたぞ。今だ、土橋へ登れ！', 3.5);
    }
    // 土橋へ届かず坂で足止めされた時は、戦闘が途切れてから道への移動を選べる。
    // 到着するまで道の案内と移動の選択を続ける。
    if (F.step === 2 && F.bridgeStarted == null && rt.t - F.stepT > 105 &&
        (!F.bridgeHelp || !rt._warpBtn && rt.t - F.bridgeHelp >= 15)) {
      const p = rt.player.u.pos;
      const busy = rt.army.units.some((u) => u.alive && !u.gone && u.team !== rt.player.u.team && !u.fleeing && !u.isStruct &&
        !u.noTarget && !u.woundOut && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 6 &&
        !rt.army.wallBetween(p, -1, u.pos));
      if (!busy) { F.bridgeHelp = rt.t; moveOrAsk(rt, 0, -42, Math.PI, '土橋の下の道へ移る', { must: true }); }
    }
    // 11/18 クラウド k365-cloud-38（一枚表③）：土橋へ上る間、本人より後ろに残った列は本人に追いつくまで足を速める（2.3 のままでは本人が先へ出て、坂の上を向いた絵に味方が四五人しか映らなかった。30m 内に七十人余りいても後ろ）
    if (F.step === 2 && F.bridgeStarted == null) {
      const p0 = rt.player.u.pos;
      for (const g of [F.ram, F.sadatsugu, F.niwa, F.tsutsui]) {
        if (!g || g.order !== 'path') continue;
        const c = g.center?.(); if (!c) continue;
        g.speed = c.z > p0.z + (K1230SHI && g === F.ram ? 0 : 10) ? 4.4 : 2.3;   // 坂は南（-z）へ上る。本人より十歩以上後ろ（北）の列だけ速める
      }
    }
    // 山道で鉄砲組の残りが縦隊の折れ目に詰まったら、その場で援護に移る。
    // 動いている間は行軍を続け、兵を移したり敵を減らしたりしない。
    if (F.step === 2 && F.igun.order === 'path' && rt.t >= (F.igunWatchAt || 0)) {
      F.igunWatchAt = rt.t + 5;
      let x = 0, z = 0, n = 0;
      for (const u of F.igun.units) if (igaReady(u) && !u.gone && !u.downed) { x += u.pos.x; z += u.pos.z; n++; }
      if (n) {
        x /= n; z /= n;
        const last = F.igunProgress;
        if (!last || last.n !== n || Math.hypot(x - last.x, z - last.z) >= 3) F.igunProgress = { x, z, n, t: rt.t };
        else if (rt.t - last.t >= 30) {
          const g = F.igun;
          g.anchor = { x, z }; g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null;
          g.noAI = false; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'line'; g.aggro = 16; g._fitAt = 0;
        }
      }
    }
    // 11/18 14:40 UTC 伊賀の持ち主：登りの間、退きの段のために伏せた山道の伊賀衆（igaStep 2.5・noTarget）が、そばの本人へ斬りかかりながら
    //   こちらからは討てなかった（描かずの通し 301秒：noTarget の三人が本人を狙う）。刃を向けた組は、その場で起きた本物の相手にする
    if (F.step === 2 && !(F.wakeLateAt > rt.t)) {
      F.wakeLateAt = rt.t + 0.5;
      for (const g of F.roadGuards || []) {
        if (g.igaStep !== 2.5 || g.igaSent || g.routed) continue;
        // 12/12 クラウド伊賀の持ち主（台帳 9170・act bot 2143「無傷で二十一人」：土橋の段で本人の二m 内の伏せの組が hold・noTarget のまま討たれ、打ち返さなかった）：
        //   斬られた者がいる組・本人が同じ踏み面の三m 内に入った組も起こす
        const pp = rt.player.u.pos;
        if (!g.units.some((u) => u.alive && u.noTarget && !u.woundOut && !u.dying && (u.target || u.atk || u.swing || u.hp < u.maxHp ||
          Math.abs(u.pos.y - pp.y) < 1.5 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 3))) continue;
        igaAdvance(g, g.igaHome || g.anchor);
        g.path = null; g.onArrive = null; g.order = 'attack';
        g.guard = true; g.guardLeash = 16; g.guardSight = 25; g.aggro = 22;
        // 登りの組と同じ見張り（そばの本人へ向き直る）に入れる。綱の端で六秒立たせない（act bot 1450 の338秒）
        g.igaStep = 2;
      }
    }
    // 12/12 クラウド 伊賀の持ち主（台帳 9170・act bot 2143＝土橋の段 178〜192秒、本人の二m 内の山道の伊賀衆が hold・noTarget のまま
    //   打ち返さず十四秒で七人討たれ「無傷で二十一人」）：登りと土橋の段の間、本人の三m 内に入った伏せの伊賀衆は組ごと起こして本人へ向ける。
    if (F.step === 2 && !(F.wakeNearAt > rt.t)) {
      F.wakeNearAt = rt.t + 0.4;
      const pu = rt.player.u;
      for (const u of rt.army.units) {
        if (!u.noTarget || !u.alive || u.team === pu.team || u.isStruct || u.fleeing || u.woundOut || u.dying || !u.group || u.group.civ) continue;
        const dx = u.pos.x - pu.pos.x, dz = u.pos.z - pu.pos.z;
        if (dx * dx + dz * dz > 9 || Math.abs(u.pos.y - pu.pos.y) >= 1.5 || rt.army.wallBetween(u.pos, -1, pu.pos)) continue;
        const g = u.group;
        igaAdvance(g, g.igaHome || g.anchor);
        g.path = null; g.onArrive = null; g.order = 'attack';
        g.guard = true; g.guardLeash = 10; g.guardSight = 25; g.aggro = 22; g.focus = pu;
        if (g.igaStep != null) g.igaStep = 2;
        for (const v of g.units) {
          if (!igaReady(v) || Math.hypot(v.pos.x - pu.pos.x, v.pos.z - pu.pos.z) >= 8) continue;
          v.target = pu; v.moveTo = null; v.aiT = 0;
        }
      }
    }
    if (F.step === 2) {
      const p = rt.player.u.pos;
      const bridgeY = rt.world.heightAt(F.bridge.x, F.bridge.z);
      const atBridge = Math.hypot(p.x - F.bridge.x, p.z - F.bridge.z) <= 12 && Math.abs(p.y - bridgeY) < 3;
      if (rt.t >= F.bridgeGuideAt) { F.bridgeGuideAt = rt.t + 0.35; igaBridgeWay(rt); }
      // 土橋の兵数は毎コマ全員を調べず、短い間隔で数え直す。
      const counts = F.bridgeCounts || (F.bridgeCounts = { at: 0, friends: 0, foes: 0 });
      if (rt.t >= counts.at) {
        counts.at = rt.t + 0.25; counts.friends = 0; counts.foes = 0;
        for (const u of rt.army.units) {
          if (!igaReady(u) || u.gone || u.downed || u.isStruct || u.group?.civ ||
              Math.abs(u.pos.y - bridgeY) >= 3 || Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z) >= 24) continue;
          if (u.team === 0) counts.friends++; else counts.foes++;
        }
      }
      const friends = counts.friends, foes = counts.foes;
      let supported = false;
      for (const u of F.ram.units) if (igaReady(u) && !u.gone && !u.downed &&
          Math.abs(u.pos.y - bridgeY) < 3 && Math.abs(p.y - u.pos.y) < 3 && Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z) < 24 && Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 12 && !rt.army.wallBetween(p, -1, u.pos)) { supported = true; break; }
      // 平面上で近い下段の道を到着としない。実際に土橋へ着いてから守備を始める。
      if (F.bridgeStarted == null && atBridge) F.bridgeStarted = rt.t;
      if (atBridge && F.bridgeHelp && rt._warpBtn) { rt._warpBtn.remove(); rt._warpBtn = null; }
      // 11/19 クラウド 伊賀の持ち主（K295 図鑑：織田勢は伊賀の土の城の小屋を火矢で焼きながら登った）：土橋に取り付いて六秒、
      //   木戸の奥の番所を一つだけ燃やす（土橋から十〜四十五m・城の内側）。兵は足さない。空き城の朝には火を落として燻りの煙だけ残す。
      if (F.bridgeStarted != null && !F.hiya && rt.t - F.bridgeStarted > 6 && rt.world.addBlaze) {
        F.hiya = { at: rt.t };
        const hut = (F.castleHuts || []).map((h) => ({ h, d: Math.hypot(h.x - F.bridge.x, h.z - F.bridge.z) }))
          .filter((o) => o.h.z < F.bridge.z - 6 && o.d > 10 && o.d < 45).sort((x, y) => x.d - y.d)[0]?.h;
        if (hut) {
          F.hiya.hut = hut; F.hiya.blaze = rt.world.addBlaze(hut.x, hut.z, { w: hut.w, d: hut.d, h: 3.2, rot: hut.rot, n: 2 });
          rt.say('蒲生忠三郎', '火矢を射込め！　木戸の奥の番所を焼け', 3);
        }
      }
      const elapsed = F.bridgeStarted == null ? 0 : rt.t - F.bridgeStarted;
      // 木戸の組が負傷・道詰まりで届かなくても、土橋へ来た丹羽・筒井の兵の
      // 退き道を守れる。本人だけでは数えず、同じ踏み面の味方が実際にそばにいる事を求める。
      // 11/15 クラウドわ：木戸の組は本人より遅れて着き、土橋で四十三秒「土橋で木戸を破る味方を守れ」のまま待っていた。見切りを四十五→二十秒に。
      if (!supported && elapsed >= 20) {
        for (const g of F.oda) {
          if (g === F.ram || g.routed) continue;
          for (const u of g.units) if (igaReady(u) && !u.downed &&
              Math.abs(u.pos.y - bridgeY) < 3 && Math.abs(p.y - u.pos.y) < 3 &&
              Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z) < 24 &&
              Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 12 && !rt.army.wallBetween(p, -1, u.pos)) {
            supported = true; F.bridgeRelief = true; break;
          }
          if (supported) break;
        }
      }
      if (F.bridgeStarted != null && elapsed >= 8 && !F.sally.igaSent) {
        igaAdvance(F.sally, F.bridge);
        // 麓で遅れた木戸の組へ下りず、土橋に実際に来た寄せ手を迎える。
        F.sally.focus = F.ram.units.find(u => igaReady(u) &&
          Math.abs(u.pos.y - bridgeY) < 3 &&
          Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z) < 12) || rt.player.u;
        rt.say('足軽', '東の林から敵じゃ！　土橋の味方が危ない！', 3);
        // 11/18 15:45 UTC 伊賀の持ち主（act bot「9分で22人・侍から受けた傷0・もっと強い奴と斬り合いたい」）：
        //   打って出る組の頭の地侍は命を二倍半にし、土橋で本人を見つけたら自ら斬りかかる（兵は足さない）。
        const ji = F.sally.units.find((u) => u.type === 'samurai' && u.alive);
        if (ji) { ji.maxHp *= 2.5; ji.hp = ji.maxHp; ji.keepReal = true; F.sallyJi = ji; }
      }
      { const ji = F.sallyJi, me = rt.player.u;
        if (ji && igaReady(ji) && me.alive && ji.target !== me && Math.abs(ji.pos.y - me.pos.y) < 1.5 &&
            Math.hypot(ji.pos.x - me.pos.x, ji.pos.z - me.pos.z) < 14 && !rt.army.wallBetween(ji.pos, -1, me.pos)) {
          ji.target = me; ji.moveTo = null; ji.aiT = 0;
          if (!F.sallyJiCalled) { F.sallyJiCalled = true; rt.say(SJ0102MEI && ji.name === '福喜多将監' ? '福喜多将監' : '伊賀の地侍', '寄せ手ども、この坂は通さぬ！', 3); }
        }
      }
      // 11/19 01:30 UTC 伊賀の持ち主（POSLOG 2123：林の伊賀衆は 272秒に打って出た途端、九人とも折れ目 (23,-34) を登る味方へ斬りかかり、
      //   三十秒で尽きて土橋へ一人も来なかった＝土橋の段に斬り合いが無い）：打って出て二十五秒の間、土橋から十二m より外の兵は
      //   折れ目の味方を狙わず、組の道（折れ目→土橋）を歩き切る。土橋の本人と味方には斬りかかる。兵は足さない。
      //   狙いを外すだけでは、味方に斬られて足が止まり十五秒で尽きた（POSLOG 0127-2）。土橋の十二m に入るまでは潜む時と同じく
      //   味方に狙わせず（noTarget・igaLurk）、入った者から斬り合える身に戻す。二十五秒で全員戻す。
      if (F.sally.igaSent && !F.sallyRushEnd) F.sallyRushEnd = rt.t + 25;
      if (F.sallyRushEnd && !F.sallyRushDone) {
        const over = rt.t >= F.sallyRushEnd;
        for (const u of F.sally.units) {
          if (!u.alive || u.fleeing || u.woundOut || F.sally.routed || F.sally.order === 'flee') {
            if (u.moveTo && u.moveTo === u._igaRushPt) u.moveTo = null;   // 崩れた兵を土橋へ歩かせ続けない（act bot「崩れた部隊が、また戦っている」）
            if (u.igaRush) { u.igaRush = false; u.igaLurk = false; if (u.alive && !u.woundOut) u.noTarget = false; }
            continue;
          }
          const far = !over && Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z) >= 12;
          if (far) {
            if (!u.igaRush) { u.igaRush = true; u.noTarget = true; u.igaLurk = true; }
            if (u.target && !u.target.isPlayer && u.target.team === 0 &&
                Math.hypot(u.target.pos.x - F.bridge.x, u.target.pos.z - F.bridge.z) >= 14) {
              u.target = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0.5;
            }
            // 11/19 03:40 UTC 伊賀の持ち主（README 01:52 の調べ「打って出た直後に折れ目で二十秒立つ」）：組の旗は土橋へ先に進むのに、
            //   兵は折れ目で、すぐそばを登る味方へ狙いを付けては上で外される繰り返しで、行き先（moveTo）を持たず立っていた。
            //   狙いの無い兵には、組の道（igaIngress）の自分より土橋に近い次の折れ目を行き先に渡し、歩き切らせる。兵は足さない。
            if (!u.target) {
              const way = F.sally.igaIngress || [];
              const dB = Math.hypot(u.pos.x - F.bridge.x, u.pos.z - F.bridge.z);
              let nx = F.bridge.x, nz = F.bridge.z;
              for (const p of way) {
                const dp = Math.hypot(p[0] - F.bridge.x, p[1] - F.bridge.z);
                if (dp < dB - 2 && Math.hypot(p[0] - u.pos.x, p[1] - u.pos.z) > 2) { nx = p[0]; nz = p[1]; break; }
              }
              const q = u._igaRushPt || (u._igaRushPt = { x: 0, z: 0 });
              q.x = nx; q.z = nz; u.moveTo = q;
            }
          } else if (u.igaRush || over) {
            if (u.moveTo === u._igaRushPt) u.moveTo = null;
            u.igaRush = false; u.noTarget = false; u.igaLurk = false;
          }
        }
        if (over) F.sallyRushDone = true;
      }
      if (F.bridgeStarted != null && elapsed >= 24 && !F.bridgeVolley) {
        F.bridgeVolley = true;
        for (const c of F.lines) c.volley('B');
        rt.say('伊賀の地侍', '土橋の敵を狙え！　この山は明け渡さぬ！', 4);
      }
      // 木戸の組が崩れた時も、土橋で残る味方の退き道を守れる。
      const guarding = (supported || !F.ram.count) && friends > foes && atBridge;
      if (F.sally.igaSent && guarding) F.bridgeT += dt;
      // 正面攻めは押し返される戦。味方の道詰まりや損耗で優勢を作れなくても、
      // 本人が土橋で出撃を受け続けたら退き鉦を鳴らす。守備の戦功とは分ける。
      if (F.sally.igaSent && atBridge) F.bridgeStandT += dt;
      // 11/15 クラウドわ：7分超えを詰める。土橋を守る時間は二十→十五秒・下知までの見切りは四十五→三十五秒。
      if (F.bridgeT >= 15 && !F.bridgeHeld) {
        F.bridgeHeld = true;
        const saved = F.ram.count && !F.bridgeRelief ? '南の土橋で木戸の組を守った' : '南の土橋で味方の退き道を守った';
        rt.award((t) => t.side.push(saved), saved);
      }
      if (guide) {
        const nearBridge = atBridge;
        const text = F.bridgeStarted == null ? F.bridgeWayActive ? '坂の印をたどり、土橋へ進め' : '道沿いの敵を押し返し、南の土橋へ進め'
          : F.ramLost || !F.ram.count ? '土橋を守り、味方の退き道を空けよ'
          : !nearBridge ? F.bridgeWayActive ? '坂の印をたどり、土橋へ戻れ' : '土橋の印へ戻り、味方を守れ'
          : !supported ? '土橋で木戸を破る味方を守れ'
          : friends <= foes ? '土橋で味方と共に敵を押し返せ'
          : F.bridgeHeld ? '土橋を保ち、寄せる敵を討て' : '土橋で木戸を破る味方を守れ';
        rt.objProgress('main', F.bridgeHeld && nearBridge ? '退き道は守った。土橋を離れるな'
          : guarding ? `味方を守った時間 ${Math.min(15, Math.floor(F.bridgeT))}／15秒`
          : text);
      }
      if (!F.ram.count && !F.ramLost) { F.ramLost = true; rt.say('丹羽の組頭', '木戸を破る組が崩れた！　土橋で味方の退きを守れ', 4); }
      if (F.sally && F.sally.igaSent && (!F.sallyRushEnd || F.sallyRushDone) && F.sally.count < 4 && !gone(F.sally)) { F.sally.noRout = false; F.sally.morale = Math.min(F.sally.morale, 20); }
      // 11/19 04:50 UTC 伊賀の持ち主（act bot 0423 の338秒「崩れた部隊が、また戦っている」林の伊賀衆・flee）：崩れて退く林の組は、
      //   逃げの印の無い取り残しも退かせる（有岡と同じ手）。
      if (F.sally?.routed && F.sally.order === 'flee') for (const u of F.sally.units) if (u.alive && !u.gone && !u.fleeing && !u.noTarget) {
        u.fleeing = true; u.routIn = 0; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
      }
      // 守り終えた後の手当てで麓へ下がっても、果たした守備を取り消さない。
      // 優勢を作れず押し返された時は、土橋で実際に迎えた四十五秒を条件に退く。
      // 未到着や麓での待機だけでは進めず、守り切れなかった場合の戦功も与えない。
      // 11/18 22:50 UTC 伊賀の持ち主（act bot 460・478・440秒＝まだ七分超え）：土橋の見切り 三十五→二十八秒・出撃が尽きた時 二十六→二十二秒・立ち四十五→三十八秒（斉射の二十四秒は残す）。
      if (F.bridgeStarted != null && (F.bridgeHeld && (elapsed >= 28 ||
          elapsed >= 22 && gone(F.sally) && friends > 0) || F.bridgeStandT >= 38)) this.midB(rt);
      // 11/21 12:50 クラウド kaito2（K582：せっかち --mobile 0242 で 153秒に土橋へ一度着いた後、本人が土橋を離れて斬り合い、立ちも守りも溜まらず
      //   600秒の切り上げまで段が進まなかった）：着いてから百五十秒たったら、正面は攻めあぐねて麓を囲む段へ（未着の二百秒の見切りと同じ形）
      // 到着後六十秒、未着なら百三十五秒で攻めあぐねて退く。守りの戦功と斉射の条件は変えない。
      // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0421：段に入って百三十秒目に土橋へ遅れて着き、そこから六十秒待って段3 が百八十八秒・戦が六百四十三秒）：
      //   段に入って百六十秒を過ぎて着いた時は、土橋の斉射（二十四秒）を受けて二十六秒で退く。早く着いた時の六十秒は変えない。
      // 12/05 09:30 UTC クラウド 伊賀の持ち主（せっかち --mobile 0801・0919：段3 が百六十秒・戦が四百九十秒＝七分超え）：遅れの見切りを百六十→百二十秒に・未着の見切りも百三十五→百二十秒に（0925 の POSLOG：坂の一つ目の折れ目で百秒斬り合い、百三十五秒目に土橋へ着いて段3 が百四十七秒）。
      //   斉射（二十四秒）の後の二十六秒は変えず、早く着いた時の六十秒も変えない。
      else if (F.bridgeStarted != null && (rt.t - F.bridgeStarted > 60 || rt.t - F.stepT > 120 && rt.t - F.bridgeStarted > 26)) { this.midB(rt); }
      // 土橋へ届かず山道で押し止められた場合も、正面攻めの失敗として退く。
      // 到着や守備の戦功は与えず、坂の戦いと帰路はそのまま残す。
      else if (F.bridgeStarted == null && rt.t - F.stepT > 120) {
        this.midB(rt);
      }
      // 道に迷った時は、見切る前に折れ目の案内を更新する。
      else if (F.bridgeStarted == null && rt.t - F.stepT > 100 && !F.bridgeDelayed) {
        F.bridgeDelayed = true; F.bridgeGuideAt = 0;
        rt.say('丹羽の組頭', '南の土橋は坂の先じゃ。味方の列に続け', 4);
      }
    }
  },

  onKill(rt, v) {
    if (v.isStruct || v.group?.civ || v.type === 'porter') return;
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onStructDestroyed(rt, s) {
    if (s !== rt.flags.gate) return;
    if (s.mesh && s.mesh.userData.fall) s.mesh.userData.fall();
    sfx('wood', 1.2);
    rt.bark('木戸は破れた。残る城兵に備え、土橋を守れ', true);
    // 門の破損は勝利にも退去にも直結させない。曲輪の守りと包囲は続く。
  },
};

// 比自山周辺の設定兵力。退去を討死として減らさない。伊賀全土の四万余を、この一城の兵と混ぜない。
iga.force = (rt) => {
  const F = rt.flags;
  // 出入りする守備兵の数ではなく、討死の記録から減らす。城兵の退去で残数を戻さない。
  const count = F.igaForce || (F.igaForce = { a: 12000, a0: 12000, b: 3500, b0: 3500, casualtiesCounted: true });
  // 空城の朝に丹羽・滝川の本隊が着く。先着一万二千から三万余へ増えても、既に討死した兵は戻さない。
  count.a0 = F.step >= 3.5 ? 30000 : 12000;
  count.a = Math.max(0, count.a0 - (F.ak || 0));
  count.b = Math.max(0, count.b0 - (F.ek || 0));
  return count;
};
// 命懸けの戦場（lethal.js）・この戦の怖さ（姿の見えない伊賀衆に、林と夜から討たれる）
iga.lethal = { soft: true };   // 11/9 係A：倒れすぎない強さ（soft）で入れ直す。前の書き：11/9 bot：命懸けの戦場を入れると、夜討ちの段で二度続けて倒れ・時間切れになった。入れ直すのは坂と夜の段の詰まりを直してから
iga.fearKind = { kind: '見えない敵', note: '姿の見えない伊賀衆に、林と夜から討たれる', w: { iso: 1.5 }, line: 'どこから来るか分からぬ！' };
// 11/18 クラウドり（比自山城 act bot 346秒 陣口の丹羽の先手7人が hold のまま一点に重なる）：hold の重なりを渦に散らす共通の手を使う
iga.holdUnstack = true;
iga.sides = { a: { name: '織田勢', mon: 'oda' }, b: { name: '比自山の伊賀衆', mon: 'maru' } };
// K1756-73（文句表 伊賀：侍大将の名札が「比自山の伊賀衆の侍大将」と字だけ目立つ）：逆寄せの将と任務の一行は短い敵の名で言う（k780_jikan の k780Foe の口）。?k1756b2=0 で前
if (!/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '')) iga.k780Foe = '伊賀衆';
// 11/15 K327：軍議の図の隊（docs/fujin/iga.md と IGA_ATTACK・IGA_DEFEND の表どおり）。以前は名が二つだけだった。
//   東の包囲陣は蒲生忠三郎（賦秀）の名で出す。丹羽長秀・滝川一益の本隊は遅れて着く所（南の谷の奥・lateHosts）に置く。伊賀衆の将は伝わらないので名を出さない。
iga.introFujin = () => {
  // 1/02 クラウド伊賀の持ち主（docs/specs/iga_mei_0102.md）：守り手の頭も伝わる名で出す。主郭は評定の頭の百田藤兵衛、
  //   蒲生の寄せを止めた東の脇曲輪は福喜多将監・町井清兵衛（伝承）。?sj0102mei=0 で前（名を出さない）
  const out = [], NAME = { gamo: '蒲生賦秀', niwa: '丹羽の先手', ...(SJ0102MEI ? { shu: '百田藤兵衛', higashi: '福喜多将監' } : null) };
  // 1/02 04:30 クラウド伊賀の持ち主（K1984 の違いの表「寄せ手の口」・公記巻十四）：寄せ手の将に入った口の名を添える（字は軍議の図だけ）。
  //   甲賀口＝蒲生・丹羽・滝川、信楽口＝堀秀政、大和口＝筒井順慶。加太口（伊勢衆）は比自山に来ないので出さない。?sj0102kuchi=0 で前
  const KUCHI = SJ0102KUCHI ? { honjin: '信楽口', gamo: '甲賀口', tsutsui: '大和口' } : {};
  for (const P of [IGA_ATTACK, IGA_DEFEND]) {
    const sn = Math.sin(P.facing), cs = Math.cos(P.facing);
    for (const s of P.sonae) {
      const x = P.honjin.x + s.at.right * cs + s.at.front * sn, z = P.honjin.z - s.at.right * sn + s.at.front * cs;
      const g = NAME[s.id] || s.general, nm = g && g !== '名は伝わらない' && !/の先手$/.test(g) ? g : undefined;
      out.push({ team: P.team, name: nm && KUCHI[s.id] ? `${nm}・${KUCHI[s.id]}` : nm, x, z, men: s.soldiers });
    }
  }
  out.push({ team: 0, name: SJ0102KUCHI ? '丹羽長秀・甲賀口' : '丹羽長秀', x: -46, z: 150, men: 3000 }, { team: 0, name: SJ0102KUCHI ? '滝川一益・甲賀口' : '滝川一益', x: 44, z: 160, men: 3000 }, { team: 0, x: -4, z: 196, men: 2500 });
  return out;
};
iga.famous = []; // 東の包囲陣の将を、南の木戸組へ重複して置かない。
// 正面攻めから帰陣する間も朝。包囲の夜へ替わった時に、景色と同じ時計で札を替える。
iga.date = (rt) => `天正九年九月　秋・${rt.world.timeKey === 'night' ? '夜' : '朝'}`;
iga.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '見張りを始める' : '');
iga.skip = (rt) => { if (rt.phase === 'brief' && !rt.over && !rt.flags.ending) iga.raid(rt); };
iga.history = '信長公記巻十四は、天正九年九月三日、信雄らが甲賀・信楽・加太・大和などの口から伊賀へ入ったと記す。九月十一日の夜間退去は佐奈具の城の記録で、比自山の落城日とは別である。比自山の詳しい攻防は後世の伊乱記で補い、蒲生忠三郎・堀秀政・筒井順慶らの包囲、繰り返す攻めへの抵抗、夜討ち、夜の城の放棄を描いた。守り手は柏原へ移ったとも伝わる。城跡は寺跡を使い、比高約百五十歩、縄張図の図読みでは南北約四百十五歩・東西約百八十五歩に曲輪と空堀が続く。南辺の土塁と空堀が強く、守りの正面と考えられる。丹羽・滝川の本隊は北の口で遅れ、第三戦の前に着いた。丹羽の先手の一組が蒲生の下知で先に戦う役割、着陣の夜の夜討ち（佐那具で蒲生の陣が受けた夜襲の型）、各隊の場所、陣の小屋の消火、土橋の鉄砲、時間配分は遊びのための復元。兵数には諸説あり、設定の味方一万二千・守り三千五百（伝わる数は織田一万〜一万三千、伊賀三千〜四千）は比自山周辺の推定で、伊賀全土の総勢でも、城に逃れた非戦の者を含む数でもない。 各備えの兵数と将ごとの細かな持ち場は、家中の組み方と地形から復元した目安で、史料に確かな布陣図が伝わるという意味ではない。 曲輪の守将の名と家紋は確定せず、丸の旗を代用した。朝と夜は数日にわたる攻防を縮めた景色で、当日の時刻・天気・月齢を確定するものではない。総本陣の信雄はこの狭い戦場には置かず、堀の局地の本陣と区別した。 城域と主な平場・南の小曲輪群・北の段数は伊賀市史の縮尺二千分の一の縄張図から読んだ目安。細かな輪郭と道、長田丸・朝屋丸の位置は推定で、読めない空堀の幅・深さ・標高は従来の復元値を保つ。近隣の川や旧河道を測量どおりに復元した地形ではない。';

// 任務の印へ向かう自動の遊び手。
// 開幕の段に渡す場所
const IG_OPEN_CTX = { castle: FORT, mouth: () => ({ x: 0, z: 24 }) };
function igaOpenCtx() { return IG_OPEN_CTX; }
// 11/15 クラウドわ：矢を避ける横跳び（playbot の cover）が山道の踏み面の外へ三歩出て、隣の折り返しへ落ちたり上の段へ乗ったりしていた。
//   折れ目 (31,-29) の上の段で道順を失い九十五秒立ち、土橋の段が二百三十秒を越えた。避け足も山道の踏み面と同じ高さの中だけにする。
//   また登りの間（土橋へ・麓へ退く道）は矢のたびに横へ跳び、十七〜三十三秒続けて足が止まり息も切れた。山道の上では避けずに走って登り降りする（人も同じ）。
// 12/12 10:00 クラウド伊賀の持ち主（act bot 0924・0933 の六本：逆寄せの新手二十五人が本人の十五m 内に三十〜四十五秒いても討0〜1 で次の波へ替わった。
//   POSLOG で本人は命が満ちたまま「避」〔囲まれたら退く共通の survive〕に入り、波から離れ続けていた）：逆寄せの間は戦が命の下限（二割）を敷くので、
//   命が四割五分より多く五m 内に刃の敵がいる間は、背を見せずに受けて立つ（真田丸・沢山と同じ botDuel の口・bot だけ・敵は弱めない・?k1212iga=0 で前）
iga.botDuel = (b) => {
  const u = b.player && b.player.u, S = b._k780j;
  // 12/19 クラウド伊賀の持ち主（K804：act bot 0345 は二波目の中で命が四割五分から二割まで一息に削られ 432秒で『退』）：受けて立つのは命が六割より多い間だけ（?k1219igarest=0 で前）
  if (K1212IGA_OFF || !S || !S.wave || S.done || !u || !u.alive || u.hp <= u.maxHp * (K1219IGAREST_OFF ? 0.45 : 0.6)) return false;
  const P = u.pos;
  return b.army.units.some((e) => e.alive && !e.fleeing && !e.downed && !e.isStruct && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 5);
};
iga.botCoverBlocked = (rt, from, to) => (rt.flags.step === 2 || rt.flags.step === 2.5) && from.z < 14 && from.z > -44 ||
  Math.abs(rt.world.heightAt(to.x, to.z) - from.y) > 1.2 || !igaRetreatPathAllowed(rt, to);
iga.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  // 12/12 クラウド伊賀の持ち主（act bot 0356・0357 の三本：逆寄せの新手は本人の6〜24m まで来たが、この頭は段の外では麓の陣口〔CAMP〕へ帰り、討0 のまま波が済んでいた）：
  //   逆寄せの波の間は既定の動き（ピン＝波の一番近い兵へ寄せて斬る）へ譲る（?k1212iga=0 で前）
  //   既定の動きは四十m 内の敵しか追わず、外では古い段の印へ向かう（act bot 0539-2：波が八十八〜百一m 先のまま三十秒立った）→ 四十m より遠い間はピンの兵へ歩いて寄る
  if (!K1212IGA_OFF && u.alive && b._k780j?.wave && !b._k780j.done) {
    const jp = jikanPin(b);
    // 12/19 クラウド伊賀の持ち主（act bot 1719-2 の709秒 (8,-172)★★：波が三十六m 内に来ると既定の動きへ譲り、門の脇の土塁へ真っすぐ当たった）：
    //   門の線をまたぐ寄せは、波の遠さに関わらず門の口を通す（?k1219igagt=0 で前）
    const jfar = jp && Math.hypot(jp.x - u.pos.x, jp.z - u.pos.z) > 36;
    if (jp && (jfar || !K1219IGAGT_OFF)) {
      // 12/12 06:50 クラウド伊賀の持ち主（act bot 0613 の一本：629秒に主郭の北 (12,-162) で★★『前へ進もうとしても進めない』）：
      //   主郭と北の曲輪の間の波へ真っすぐ寄ると、北の門 (0,-172) の脇の土塁に当たる→ 門の線をまたぐ時は門の口を通る
      const gz = SHU_NORTH[1], side = (z) => z > gz + 4 ? 1 : z < gz - 4 ? -1 : 0;
      // 門の線の帯（±四m）の内で門の口から外れて立つ時は、帯へ入る前にいた側を本人の側とみなす（?k1219igagt=0 で前）
      const su0 = side(u.pos.z);
      if (su0) b._igaGateSide = su0;
      const su = su0 || (!K1219IGAGT_OFF && Math.abs(u.pos.x - SHU_NORTH[0]) > 3 && b._igaGateSide) || 0, sp = side(jp.z);
      if (su && sp && su !== sp || su && !sp && Math.abs(u.pos.x - SHU_NORTH[0]) > 3) {
        const gx = SHU_NORTH[0], near = Math.abs(u.pos.x - gx) < 2.5 && Math.abs(u.pos.z - gz) < 9;
        goTo(p, inp, gx, near ? gz - su * 8 : gz + su * 6, 1.2); return;
      }
      if (!jfar) return false;
      goTo(p, inp, jp.x, jp.z, 3); return;
    }
    return false;
  }
  inp.quickCmd = null; inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
  if (!u.alive || F.ending) return;
  if (!F.step) {
    const g = IG_OPEN.pin(b, igaOpenCtx());
    // 12/12 クラウド伊賀の持ち主（act bot 0550-3：物見の段で五百十二秒着かず／POSLOG 0608：陣の西口 (-12〜-3,56〜60) に重なる小さな箱の南の縁を真西へ擦り、三十五秒 0.2m/秒）：
    //   林の外れ (-34,62) へ向かう時は、箱の南（z52）の折れ目 (-15,52) を通る（bot だけ・?k1212iga=0 で前）
    if (g && !K1212IGA_OFF && g.x < -20 && u.pos.x > -13.5 && u.pos.z > 47 && u.pos.z < 66) { goTo(p, inp, -15, 52, 1); return; }
    if (g) { goTo(p, inp, g.x, g.z, 2); return; }
  }
  if (F.dp && F.dp.on) {
    const C = F.dp.cur;
    const needsTreatment = igaNeedsTreatment(b);
    // 山上から陣の入口へ直進せず、山道と小屋を回る同じ折れ目をたどる。
    // 退く道は印（C.goal＝道の折れ目）をたどる。陣へ真っすぐ向かうと、土橋の上の崖で止まった（11/8：十分の時間切れ）
    if (C?.s.kind === 'move' && !C.arr && C.goal) {
      inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
      inp.runHeld = !needsTreatment && p.sta > p.maxSta * 0.3;
      // 傷がある時も、長く止まった時も、画面と同じ道の折れ目へ進む。
      // 陣への直進や近い道への戻しは、上下に重なる切岸を横切り帰陣を止めていた。
      // 行き先と折れ目の更新は igaMove に一本化する。
      goTo(p, inp, C.goal.x, C.goal.z, C.goal === C.at ? 4 : 0.4, true);
      // 帰陣中は迎撃のために足を止めない。坂では間合いの外の敵に狙われるだけで、
      // 構え続けて時間切れになっていた。敵へ構え、歩く向きは退路のまま保つ。
      const threat = F.step === 2.5 ? igaBotThreat(b) : null;
      if (threat) {
        const moving = inp.k.has('KeyW'), retreatYaw = p.yaw;
        p.yaw = Math.atan2(threat.pos.x - u.pos.x, threat.pos.z - u.pos.z);
        inp.k.delete('KeyW'); inp.guardHold = true; inp.runHeld = false;
        if (moving) {
          const along = Math.cos(retreatYaw - p.yaw), across = Math.sin(retreatYaw - p.yaw);
          if (Math.abs(along) > 0.38) inp.k.add(along > 0 ? 'KeyW' : 'KeyS');
          if (Math.abs(across) > 0.38) inp.k.add(across > 0 ? 'KeyA' : 'KeyD');
        }
      }
      return;
    }
    if (C?.s.kind === 'hold' && !F.dpBack && !needsTreatment && p.sta >= p.maxSta * 0.22) {
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
      // 印と敵へ同じコマに歩かせると、行き先が毎回変わって小屋を回る避け足が消える。
      // 迎撃の相手を先に決め、敵がいない時だけ印へ戻る。
      // 持ち場の外へ敵を追うと守った時間が増えない。輪の縁では先に列へ戻る。
      if (b.distTo(C.at) > C.botRadius - 2 ||
          !igaFightBot(b, inp, goTo, patientStrike, C.at, C.botRadius - 2)) goTo(p, inp, C.at.x, C.at.z, 4);
      return;
    }
    depthBot(b, inp, goTo);
    return;
  }
  // 傷は自然には戻らない。手当てを済ませ、息が戻れば任務に戻る。
  const canTreat = p.treatmentLeft > 0 && !p.mounted;
  if ((igaNeedsTreatment(b) && canTreat) || p.sta < p.maxSta * 0.22) b.botRest = true;
  if (b.botRest && (!igaNeedsTreatment(b) || !canTreat) && p.sta > p.maxSta * 0.55) b.botRest = false;
  // 11/18 クラウド kaito2（K365・全戦の一枚表）：土橋の手前 (23,5) で矢を受け続けて息が戻らず、立ち止まったまま九百秒（act bot 2回とも1080秒の時切れ）。登りの息継ぎは八秒までで切り上げて登る
  if (b.botRest && F.step === 2 && !igaNeedsTreatment(b)) { if ((b._igaRestAt ??= b.t) < b.t - 8) { b.botRest = false; b._igaRestAt = null; } }
  if (b.botRest) {
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
    const threat = igaBotThreat(b);
    if (p.treatmentReady && canTreat && !threat) inp.k.add('KeyE');
    // 土橋へ登る途中の息切れだけで、麓の陣まで逆走しない。傷の手当ては従来の場所へ戻る。
    // 11/18 iga-owner-1118d（描かずの通しで、息切れの八秒の立ち止まりが登りの間に繰り返され、土橋の段が三百秒近く）：息が切れても走らずに歩いて登る（人も同じ）
    else if (F.step === 2) {
      // 深手でも麓へ直進すると山道の切岸に詰まる。道を進み、手当てできる場所で止まる。
      const next = igaBridgeWay(b);
      goTo(p, inp, next.x, next.z, F.bridgeWayActive ? 0.7 : 4, true);
      inp.runHeld = false;
    } else goTo(p, inp, F.step === 1 ? F.raidRest.x : CAMP.x, F.step === 1 ? F.raidRest.z : CAMP.z + 8, 2);
    if (threat) {
      // 小屋を避ける退き道を保ち、打ち手を向いて後ろ・横へ歩く。
      const moving = inp.k.has('KeyW'), retreatYaw = p.yaw;
      p.yaw = Math.atan2(threat.pos.x - u.pos.x, threat.pos.z - u.pos.z);
      inp.k.delete('KeyW'); inp.guardHold = true; inp.runHeld = false;
      if (moving) {
        const along = Math.cos(retreatYaw - p.yaw), across = Math.sin(retreatYaw - p.yaw);
        if (Math.abs(along) > 0.38) inp.k.add(along > 0 ? 'KeyW' : 'KeyS');
        if (Math.abs(across) > 0.38) inp.k.add(across > 0 ? 'KeyA' : 'KeyD');
      }
    }
    return;
  }
  b._igaRestAt = null;
  const travelling = F.step === 2 && (b.distTo(F.bridge) > 12 ||
    Math.abs(u.pos.y - b.world.heightAt(F.bridge.x, F.bridge.z)) >= 3);
  const post = F.step === 2 ? travelling ? u.pos : F.bridge : F.niwa.anchor;
  // 夜討ちの敵を追って守備範囲の外に出たら、先に陣口へ戻る。
  if (F.step === 1 && Math.hypot(u.pos.x - CAMP.x, u.pos.z - CAMP.z) > 20) {
    inp.guardHold = false;
    goTo(p, inp, CAMP.x + 4, CAMP.z, 3);
    return;
  }
  // 麓の敵を二十四メートル先まで追うと、下知の列から一人だけ離れてしまう。
  // 登りの途中は自分へ迫る敵だけ防ぐ。下段の敗走兵を追って土橋への前進を止めない。
  // 11/18 クラウド iga 持ち主：夜討ちの東の組は陣の口の東の端（持ち場から十七歩）で味方と斬り合い、十二歩の輪の外で本人は一度も迎えなかった（夜討ちの段の討ち取り0）。陣の口の幅の二十歩まで迎える。
  if ((F.step === 1 || F.step === 2) && igaFightBot(b, inp, goTo, patientStrike, post, F.step === 1 ? 20 : 24,
      travelling || F.step === 1 && igaNeedsDousing(b))) return;
  inp.guardHold = false;
  if (F.step === 1) {
    // 一軒を消したら消火役へ任せ、林の敵を追わず味方の列へ戻る。
    if (!igaNeedsDousing(b)) {
      goTo(p, inp, CAMP.x + 4, CAMP.z, 3);
      // 列に着いたら、陣口で組み合う先手と伊賀衆の方へ向き直って次の寄せを待つ（10/30：陣の奥を向いたまま待っていた）。
      if (Math.hypot(CAMP.x + 4 - u.pos.x, CAMP.z - u.pos.z) < 3.5) { inp.k.delete('KeyW'); p.yaw = Math.atan2(2 - u.pos.x, 25 - u.pos.z); }
      return;
    }
    let it = null, bd = Infinity;
    for (const x of b.interacts) if (x.id.startsWith('f')) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; it = x; } }
    if (it) { if (bd > 4.8) goTo(p, inp, it.pos.x, it.pos.z, 4.8); else inp.k.add('KeyE'); return; }
  }
  if (F.step === 2) {
    const next = igaBridgeWay(b);
    // 既に折れ目を選んだ道を、共通の道探しでもう一度前の角へ引き戻さない。
    goTo(p, inp, next.x, next.z, F.bridgeWayActive ? 0.7 : 4, true); return;
  }
  goTo(p, inp, CAMP.x + 4, CAMP.z, 3);
};

// 持ち場の周りの、同じ高さで道が通る敵だけを迎える。敗走や城内の守り手は追わない。
function igaFightBot(b, inp, goTo, patientStrike, post, radius, defendOnly = false) {
  const p = b.player, u = p.u;
  const eligible = (o) => o.alive && o.team !== u.team && !o.fleeing && !o.woundOut && !o.noTarget && !o.invuln && o.type !== 'dummy' &&
    o.pos.z > b.flags.gz + 0.8 && Math.hypot(o.pos.x - post.x, o.pos.z - post.z) <= radius &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos, false);
  // 寄せる間も相手を保つ。毎回近い兵へ替えると、どの相手にも届かない。
  const previous = p.igaFightFoe;
  // 火へ向かう時・水を掛ける時も、持ち場の外から本人を狙う三メートル内の敵を先に迎える。
  const close = b.flags.step === 1 || defendOnly ? igaBotThreat(b) : null;
  const e = close || (defendOnly ? null : previous && eligible(previous) && Math.hypot(previous.pos.x - u.pos.x, previous.pos.z - u.pos.z) < 30
    ? previous : b.army.nearestEnemy(u, 30, eligible));
  p.igaFightFoe = e;
  if (!e) { p.igaHoldFoe = null; p.igaRoadHoldHp = null; return false; }
  // 11/18 クラウド kaito2（K365・全戦の一枚表）：登りの途中、本人を狙うだけで打ってこない相手と (23,5) で九百秒にらみ合い、act bot 4回とも1080秒の時切れ。
  //   同じ相手に八秒構えて傷が増えなければ、その相手は捨てて土橋への登りを続ける
  if (defendOnly) {
    // 坂では相手が入れ替わるたびに待ち時間が戻ると、複数の敵の前で進めなくなる。
    // 攻撃を受けた時は迎え直し、傷のない足止めだけを切り上げる。
    if (b.flags.step === 2) {
      if (p.igaRoadHoldHp == null || u.hp < p.igaRoadHoldHp - 1) {
        p.igaRoadHoldHp = u.hp; p.igaRoadHoldAt = b.t; p.igaRoadPassUntil = 0;
      }
      if (b.t < (p.igaRoadPassUntil || 0)) return false;
      if (b.t - p.igaRoadHoldAt > 12) {
        p.igaRoadPassUntil = b.t + 6; p.igaRoadHoldAt = b.t + 6; p.igaRoadHoldHp = u.hp;
        return false;
      }
    }
    if (p.igaHoldFoe !== e) { p.igaHoldFoe = e; p.igaHoldT = b.t; p.igaHoldHp = u.hp; }
    else if (b.t - p.igaHoldT > 8 && u.hp >= p.igaHoldHp - 1) { p.igaHoldT = b.t + 6; return false; }
    else if (b.t < p.igaHoldT) return false;
  }
  const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
  inp.k.delete('KeyE');
  const reach = p.weapon === 'sword' ? 1.7 : 2.8;
  if (p.lock && p.lock !== e) inp.e.add('KeyQ');
  // 登りで迎える時は敵の足元へ追わない。隣の折り返しとの間は切岸である。
  // 11/15 クラウドわ：ただし三メートル内で同じ踏み面の相手が間合いの外にいる時は一歩寄って打つ。
  //   足を止めたまま睨み合い、折れ目 (31,-29) で百七十秒動かず土橋の段が四百秒を越えていた。
  if (defendOnly && u.pos.z < 12 && u.pos.z > -42 && !(close && d > reach)) {
    inp.k.delete('KeyW'); inp.k.delete('KeyA'); inp.k.delete('KeyS'); inp.k.delete('KeyD');
    inp.runHeld = false;
  } else goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
  // 届く所で敵を向く。移動中に向きを戻すと、焚き火や小屋を避ける歩みを打ち消す。
  if (d < reach && !inp.k.has('KeyW')) p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
  let attacker = close && (close.atk?.target === u || close.swing?.target === u && !close.swing.done) ? close : null;
  let attackD = attacker ? d : Infinity;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.woundOut || o.team === u.team || o.type === 'gun' || o.type === 'bow' ||
        !(o.atk?.target === u || o.swing?.target === u && !o.swing.done) || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const od = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (od > (o.reach || 2.8) + 0.8 || od >= attackD || b.army.wallBetween(u.pos, -1, o.pos)) continue;
    attacker = o; attackD = od;
  }
  // 実際に打ち込む相手へ構える。別の敵を向いたまま背中で受けない。
  const threatened = !!attacker;
  if (attacker) {
    p.yaw = Math.atan2(attacker.pos.x - u.pos.x, attacker.pos.z - u.pos.z);
    inp.k.delete('KeyW'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    inp.runHeld = false;
  }
  // 構えたままの一押しは槍の払いになる。隙に構えを解き、突けるまで待つ。
  inp.guardHold = threatened; inp.leftPressed = false; inp.chargeHold = false;
  if (d < reach && !threatened) patientStrike(p, inp, e, d);
  return true;
}

// 振り始める前の狙いも拾う。壁や段差の向こう、味方と戦う敵には火消しを止めない。
function igaBotThreat(b) {
  const u = b.player.u;
  let nearest = null, best = 9;
  for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.woundOut || o.noTarget || o.isStruct ||
        o.type === 'dummy' || (o.type === 'gun' || o.type === 'bow') && !o.sidearm ||
        !(o.target === u || o.atk?.target === u || o.swing?.target === u && !o.swing.done) ||
        Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
    if (d2 > best || b.army.wallBetween(u.pos, -1, o.pos)) continue;
    nearest = o; best = d2;
  }
  return nearest;
}

// 準備時に実兵を置き、波はその兵への下知で表す。携帯用の実兵枠を越えない。
// 12/12 23:30 UTC クラウド伊賀の持ち主：登りと退きの道の山道の伊賀衆（十二組）。夜の間は立てず、midA から一組ずつ（重さ・K564）
function igaSpawnRoadGuards(rt, only = -1, lite = false) {
  const F = rt.flags;
  let k = 0;
  for (let i = 1; i < 7; i++) {
    const a = APPROACH[i - 1], b = APPROACH[i];
    for (const step of [2, 2.5]) {
      if (only >= 0 && k++ !== only) continue;
      // 11/18 クラウド04：登りの道の組を三人から五人に（坂の上の伊賀衆の塊が写るように・登りの段だけ）
      const nn = step === 2 ? 5 : 3;
      const g = igaEnemy(rt, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, lite ? 1 : nn, '山道の伊賀衆');
      if (lite) g._preRest = [uA(nn - 1)];   // 12/15：開戦の時は頭の地侍だけ伏せ、残りは軽い覚え（段で同じ所に本物にする）
      g.igaStep = step; g.aggro = 0;
      // 11/19 伊賀の持ち主（POSLOG：登りの間、四人の組が頭の地侍を討たれた途端に組ごと逃げ、本人の二十五歩内は逃げる兵ばかり＝斬り合いが薄い）。
      //   山の地下人は頭を討たれても二人になるまで踏みとどまる（update で解く・退きの下知 retireRaid でも解く）。
      g.noRout = true;
      for (const u of g.units) u.noTarget = true;
      F.roadGuards.push(g);
    }
  }
}
// 1/01 雲JP95（K1226IGALR の根の取り直し）：包囲の夜へ替わる時の寄せの二組（西の谷 11・山道 10）が、描かずの五本で 西の谷 4〜8 人（五本に三本）・山道 2 人（五本に四本）と薄く立っていた。
//   根は「後で外す列」ではなく（その時の列は 0 人・?k1226igalr=1 でも 西の谷 6〜7・山道 2）、本物の上限 150 席（units.js spawnSteps の REALCAP_Q）が布陣の塊 78・味方 43・敵 28 で 149 まで埋まり、
//   空きの分と「空の組は 2 人まで」に削られていた事。共通の「段に要る組の席」（g.capSeat＝先に画面の外の名の無い味方の席を空け、足りない分だけ一戦 8 人まで越える・K1756SEAT）を夜の寄せの二組に書く。
//   越えの天井は一戦 8 人のままだと西の谷が先に使い切り山道が 2 人のまま残った（四本に一本）＝姉川の磯野と同じく、この二組の間だけ 21 人（11＋10）まで（g.capOver・K0101OV）。
//   昼の組・山道の見張りは前のまま。?k0101igaseat=0 で前
const K0101IGASEAT = typeof location === 'undefined' || !/[?&]k0101igaseat=0(&|$)/.test(location.search);
// 1/02 クラウド伊賀の持ち主（docs/specs/shijitsu/iga.md の違いの表「守り手の頭の名」・紙 docs/specs/iga_mei_0102.md）：
//   第一戦で寄せ手を止めた頭は福喜多将監・町井清兵衛と伝わる（『伊乱記』系・伝承）。名の無い頭の地侍一人ずつに名を付ける。人数・型・動きは同じ。?sj0102mei=0 で前
const SJ0102KUCHI = typeof location === 'undefined' || !/[?&]sj0102kuchi=0(&|$)/.test(location.search);
const SJ0102MEI = typeof location === 'undefined' || !/[?&]sj0102mei=0(&|$)/.test(location.search);
const IGA_KASHIRA = { '林の伊賀衆': '福喜多将監', '追い討つ伊賀衆': '町井清兵衛' };
function igaEnemy(rt, x, z, n, name, list = null, seat = 0) {
  let live = 0;
  // 11/21 K467（描かずの数え：包囲の夜に場の生きた兵2626人＝布陣の塊を数え、山道を下りる十人が0人で立っていた）：布陣の塊（_fjR・fujin_place.js が自分の上限で立てる）は数えない
  const later = K1226IGALR && rt.flags._igaLater?.length ? new Set(rt.flags._igaLater) : null;
  for (const u of rt.army.units) if (u.alive && !u.group?._fjR && !later?.has(u)) live++;
  let room = Math.max(0, 240 - live);
  const troops = [];
  const mei = SJ0102MEI && !list ? IGA_KASHIRA[name] : null;
  for (const q of list || [{ type: 'samurai', n: 1, o: name === '林を回る伊賀衆'
    ? { hat: 'kabuto_m', flag: 'maru' } : mei ? { hat: 'kabuto_m', name: mei } : { hat: 'kabuto_m' } }, uA(n - 1)]) {
    const count = Math.min(room, q.n); room -= count;
    if (count) troops.push({ ...q, n: count });
  }
  // 折れ目の中ほどを守る三人組は、麓への直線でなく道に沿って一列に立つ。
  // 準備時だけ向きを決め、固定の持ち場も同じ列を使う。
  const roadPost = n === 3 && z < 12 && z > -42;
  let facing = Math.atan2(-x, CAMP.z - z);
  if (roadPost) {
    const road = {};
    roadPoint({ x, z }, road);
    const a = ROAD[Math.floor(road.s)], b = ROAD[Math.floor(road.s) + 1];
    facing = Math.atan2(a[0] - b[0], a[1] - b[1]);
  }
  const g = enemyGroup(rt, { fixed: true, ambush: !list, faction: 'iga', name, anchor: { x, z },
    facing, formation: 'column', colW: roadPost ? 1 : 2, width: 2,
    igaHome: { x, z }, order: 'hold', noAI: true, aggro: 8, morale: 85, fleeDir: { x: Math.sign(x), z: -1 }, dmgMult: 1, ...(seat && K0101IGASEAT ? { capSeat: seat, capOver: 21 } : null) }, dress(troops, IGA));
  for (const u of g.units) if (u.type === 'samurai' || u.type === 'busho') u.nanori = mei && u.name === mei ? `伊賀の住人、${mei}なり！` : '伊賀の地侍なり！';
  // 11/6 fix61：林と道の脇で待つ伏兵は身を低くして潜む（槍を立てて突っ立つ兵に見えていた。一3）。寄せる時に igaAdvance で立つ。
  if (!list) for (const u of g.units) u._crouch = true;
  return g;
}
// 11/6 fix61（二3・二7・十3：登る間に矢も石も来なかった）：第一戦の南の土橋は「石と矢を浴びて潰走」（docs/battle_learn/iga.md）。
//   土橋の段の間、大手の小曲輪の土塁の上から、坂を登る寄せ手の固まりへ石を投げ下ろし、土塁の内の弓が四〜六秒ごとに一斉に射る。
//   石は五つを使い回す（毎コマ new しない）。竹束の陰と、土塁の内の者には当てない。
let igaStoneGeo = null, igaStoneMat = null;
// 投石の更新は正面攻めの段から分け、退却中も同じ五つを着地させる。
function igaWallStones(rt, dt) {
  const stones = rt.flags.igaStones;
  if (!stones) return;
  const F = rt.flags, P = rt.player.u, A = rt.army;
  // 飛んでいる石を進め、落ちた所の寄せ手を打つ。
  for (const st of stones) if (st.t >= 0) {
    const prevX = st.mesh.position.x, prevY = st.mesh.position.y, prevZ = st.mesh.position.z;
    st.t += dt;
    const k = Math.min(1, st.t / st.dur);
    st.mesh.position.lerpVectors(st.a, st.b, k);
    st.mesh.position.y += Math.sin(k * Math.PI) * 3.2;
    st.mesh.rotation.x += dt * 9; st.mesh.rotation.z += dt * 6;
    // 竹束・柵・途中の地面に触れた石はそこで止め、陰の兵まで傷つけない。
    const hit = projectileCover(A, prevX, prevY, prevZ,
      st.mesh.position.x, st.mesh.position.y, st.mesh.position.z, null);
    if (hit.q <= 1) {
      st.t = -1; st.mesh.visible = false;
      sfx('wood', 0.25);
      continue;
    }
    if (k >= 1) {
      st.t = -1; st.mesh.visible = false;
      sfx('wood', 0.25);
      for (const u of A.units) {
        if (!u.alive || u.team !== 0 || u.isStruct || u.fleeing || u.woundOut || u.rearWound || u.dropped || u.noTarget || u.gone) continue;
        if (Math.hypot(u.pos.x - st.b.x, u.pos.z - st.b.z) > 1.4 || Math.abs(u.pos.y - st.b.y) > 2.5) continue;
        // 着弾点が近くても、竹束や柵の反対側には石を通さない。
        if (projectileCover(A, prevX, prevY, prevZ, u.pos.x, u.pos.y + 1, u.pos.z, null).q <= 1) continue;
        if (u === P && Math.random() > 0.5) continue;
        A.damage(u, u === P ? 7 : 14, st.source, { kind: 'blunt', y: u.pos.y + 1.4 });
      }
    }
  }
}
function igaWallVolley(rt, dt) {
  const F = rt.flags, P = rt.player.u, A = rt.army, W = rt.world;
  if (!F.igaStones) {
    igaStoneGeo ||= new THREE.IcosahedronGeometry(0.2, 0);
    igaStoneMat ||= new THREE.MeshStandardMaterial({ color: 0x6f675c, roughness: 1 });
    F.igaStones = [];
    F.igaClimbers = []; F.igaInBow = []; F.igaNearClimbers = [];
    for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(igaStoneGeo, igaStoneMat);
      mesh.visible = false; mesh.castShadow = true; rt.scene.add(mesh);
      F.igaStones.push({ mesh, t: -1, dur: 1, source: null, a: new THREE.Vector3(), b: new THREE.Vector3() });
    }
    F.igaStoneT = 2; F.igaVolleyT = 3;
  }
  if (!P?.alive || F.ending || rt.over) return;
  // 土塁の守り手が倒れた後や、撃ち止め・退去の下知の後に無人の投石を続けない。
  // 投げ終えた石は別の更新で着地まで進め、投げた本人を記録しておく。
  if (!F.wallBow || F.wallBow.holdFire || F.wallBow.retreatOnly) return;
  // 転倒中は起き上がるまで投げない。全滅扱いにはせず、同じ兵の回復を待つ。
  let thrower = null;
  for (const u of F.wallBow.units) if (igaReady(u) && !u.gone && !u.downed) { thrower = u; break; }
  if (!thrower) return;
  const rimZ = -55, rimY = W.heightAt(0, rimZ) + 2.6;
  // 寄せ手の固まり：土橋の下の坂（土塁から三十五歩の内）にいる味方。本人を含める。
  // 石は土塁から三十五歩まで、弓は六十五歩まで届く。
  const climbers = F.igaClimbers, inBow = F.igaInBow, near = F.igaNearClimbers;
  climbers.length = inBow.length = near.length = 0;
  for (const u of A.units) if (u.alive && u.team === 0 && !u.isStruct && !u.fleeing && !u.woundOut && !u.rearWound && !u.dropped && !u.noTarget && !u.gone && u.pos.z > rimZ + 3 && Math.abs(u.pos.x) < 30) {
    if (u.pos.z < rimZ + 36) {
      climbers.push(u);
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 14) near.push(u);
    }
    if (u.pos.z < rimZ + 66) inBow.push(u);
  }
  if (!inBow.length) return;
  // 退く間は矢だけを続け、新たな投石は正面攻めの間に限る。
  if (F.step === 2 && climbers.length && (F.igaStoneT -= dt) <= 0) {
    F.igaStoneT = 1.2 + Math.random() * 1.4;
    const st = F.igaStones.find((q) => q.t < 0);
    const pool = near.length ? near : climbers;
    const u = pool[Math.floor(Math.random() * pool.length)];
    if (st && u) {
      const fx = Math.max(-12, Math.min(12, u.pos.x + (Math.random() - 0.5) * 6));
      st.a.set(fx, rimY, rimZ);
      const tx = u.pos.x + (Math.random() - 0.5) * 2.4, tz = u.pos.z + (Math.random() - 0.5) * 2.4;
      st.b.set(tx, W.heightAt(tx, tz) + 0.2, tz);
      st.dur = 0.7 + Math.hypot(tx - fx, tz - rimZ) / 30;
      st.source = thrower;
      st.t = 0; st.mesh.position.copy(st.a); st.mesh.visible = true;
    }
  }
  if ((F.igaVolleyT -= dt) <= 0) {
    F.igaVolleyT = 4 + Math.random() * 2;
    // 共通の斉射は渡された弓兵全員から放つ。退場・深手の射手を混ぜない。
    // 器と配列は使い回し、元の隊の生死や退去の記録は変えない。
    const shooters = F.igaVolleyGroup || (F.igaVolleyGroup = { units: [] });
    shooters.units.length = 0;
    for (const u of F.wallBow.units) if (igaReady(u) && !u.gone && !u.downed && u.type === 'bow') shooters.units.push(u);
    const bow = shooters.units[0];
    // 本人も坂の射程内にいる時だけ優先する。城側や道の外へ下がった本人へ矢をそらさない。
    // 11/18 17:45 UTC 伊賀の持ち主（act bot 414秒：退く坂で背中に矢を五度受けて倒れた・弓の傷62）：
    //   退きの間は斉射の二度に一度だけ本人を狙い、ほかは一緒に退く味方の固まりへ降らせる（矢の雨は退く寄せ手全体に降った）。
    F.igaVolleyN = (F.igaVolleyN || 0) + 1;
    // 12/12 クラウド 伊賀の持ち主（act bot --mobile 1407 の292秒：退きの段で斉射を三度続けて受け、弓188で倒れた）：退きの間、本人の命が四割を切れば
    //   斉射は退く味方の固まりへ降らせる（矢の数・射手は同じ）。
    const pLow = P.hp != null && P.maxHp ? P.hp < P.maxHp * 0.4 : false;
    const others = inBow.length > 1 && F.step === 2.5 && (F.igaVolleyN % 2 === 0 || pLow);
    const at = inBow.includes(P) && !others ? P : inBow.filter((u) => !others || u !== P)[Math.floor(Math.random() * (inBow.length - (others ? 1 : 0)))] || P;
    if (bow && at) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 2, x = at.pos.x + Math.cos(a) * r, z = at.pos.z + Math.sin(a) * r;
      rainVolley(A, shooters, bow, { x, y: W.heightAt(x, z), z }, Math.hypot(x - bow.pos.x, z - bow.pos.z));
      // 命中は飛ぶ矢の当たりに任せる。時刻と着弾点からの距離だけで追加の傷を与えない。
    }
  }
}

// 11/6 fix61（二1・二2・十二1・十二2）：空城の朝。城兵は夜のうちに柏原へ退いた（伊乱記）ので、山と曲輪に伊賀の兵を一人も残さない
//   （朝の山道で伊賀の侍が斬り合い、櫓の守りが本人を撃っていた）。北へ退く列は朝も同じ道を歩かせる。
//   着いた丹羽長秀・滝川一益の三万余は、麓の谷を埋めて山へ手探りで寄せる（本物の兵の三つの備。11/18 クラウド）。
function igaEmptyCastleMorning(rt) {
  const F = rt.flags, W = rt.world;
  for (const u of [...rt.army.units]) {
    if (!u.alive || u.gone || u.team !== 1 || u.isStruct || u.group?.civ || u.group?.people) continue;
    // 曲輪が空いても、北の出口を歩く後列まで一斉に消さない。
    // 退去の下知と撃ち止めは保ち、見えなくなってから共通の判定で退場する。
    if (u.group?.igaCastleExitZ != null) continue;
    igaOut(rt, u);
  }
  for (const h of F.jinHosts || []) if (h.army.team === 1) h.army.noWake = true;
  // 11/21 クラウド 伊賀の持ち主（K582 の関所・act bot 0521：409秒 空城の主郭への山道で「伊賀衆の備 6・7」が二人で55ずつ突き、命110から一度に倒れた）：
  //   携帯は遠い布陣の塊を片付けて取っておきの列（_fjPend）へ戻し、近づくとまた立てる。朝に曲輪の兵を消しても、取っておきの伊賀衆の備が
  //   山道を登る本人の前で立ち直っていた。空城の朝は伊賀方の取っておきを捨て、立っている伊賀方の塊も表の列から外す。
  if (F._fjPend) F._fjPend = F._fjPend.filter((r) => r.side !== 1);
  if (F._fj) F._fj = F._fj.filter((g) => g && g.team !== 1);
  F.momochi = null;
  // 丹羽・滝川の本隊（北の柘植口から遅れて着いた）。南の谷の奥から山の麓へ、ゆっくり寄せる。
  F.lateHosts = [];
  // 11/18 クラウド（③太い塊・K285）：noFake では addDistantArmy が空の入れ物を返し、三万余の朝に兵が一人も来なかった。
  //   本物の兵の三つの備（家の旗の侍＋槍の足軽）に替え、南の谷から麓へ歩かせる。曲輪の敵は消えた後なので、枠（250）の内に収まる。
  const nBody = (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ? 12 : 16;
  for (const [x, z, flag, name] of [[-46, 150, 'sujikai', '丹羽の先手'], [44, 160, 'takigawa', '滝川の先手'], [-4, 196, 'sujikai', '丹羽の旗本']]) {
    const lk = { flag, armor: 0x2a2622 };
    const g = allyGroup(rt, { fixed: true, noAI: true, order: 'hold', name, anchor: { x, z }, facing: Math.PI, width: 12, formation: 'yari', spacing: 1.3,
      aggro: 4, seekRange: 6, noRout: true, fullStrength: true, queue: true },   // 12/12 重さ：三つの備（三十六人）を一コマ二人ずつ組む（遠い谷の奥・人数と並びは同じ）
      [{ type: 'samurai', n: 1, o: lk }, { type: 'ashigaru', n: nBody - 1, o: lk }]);
    if (!g) continue;
    // 下知の move（要が歩く速さで dest へ寄る）。駆けずに歩く。縦隊（column）は bot で 12人が一点に重なったので槍の横並びにする。
    g.march = true;
    // 着いたら hold に替えて持ち場を組み直す（act bot 0102：move・行き先無のまま (35,96) で12人が重なり9組）。
    // 11/18 クラウド 04:40（act bot 0433：547秒 滝川の先手12人が move・行き先(40,86)まで六歩のまま、小屋の縁の迂回で (36,96) に重なり止まる）：
    //   十五歩より近い寄せは歩かせず、その場で持ち場を移して hold に組み直す（hold の兵は持ち場の番号でずれる＝farSpread）。
    const go = (tx, tz) => { const c = g.center?.();
      if (c && Math.hypot(c.x - tx, c.z - tz) < 15) { g.order = 'hold'; g.anchor = { x: tx, z: tz }; g.dest = null; g._fitAt = 0; g.onArrive = null; return; }
      g.order = 'move'; g.dest = { x: tx, z: tz }; g._fitAt = 0;
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: tx, z: tz }; q.dest = null; q._fitAt = 0; }; };
    go(x * 0.8, z - 70);
    F.lateHosts.push({ group: g, moveTo: (tx, tz) => go(tx, tz) });
  }
  // 丹羽長秀・滝川一益は麓の陣に馬上で着き、組を山へ送る（前の場面には出さない。一6）。
  const me = rt.player.u.pos;
  F.niwaNagahide = evPerson(rt, 0, '丹羽長秀', { x: me.x - 9, z: Math.max(me.z + 10, 44) }, Math.PI, { calm: true, guard: 3, u: { horse: true, flag: NIWA.flag } });
  // 12/12 11:58 クラウド伊賀の持ち主（全アカウント最優先の重さ）：_f19（描かず・iPhone 横の真似・SEED=1）で朝の 353秒に
  //   丹羽 21ms・滝川 44ms・筒井を同じコマで作り一コマ 80ms 超→滝川を 0.25秒・筒井を 0.5秒 後のコマへ割る（人・場所・供は同じ）
  const mx = me.x, mz = me.z;
  rt.after(0.25, () => { if (rt.over || F.takigawa) return;
    // 12/12 15:15 クラウド伊賀の持ち主：_f19 で滝川の一コマが 51ms（将 37ms・供三人 14ms）→供は次のコマから一コマ二人ずつ組み、揃った後に狙わせない印を付ける（?apx k1212iga136=0 で前）
    const q = !(typeof window !== 'undefined' && window.__apx?.k1212iga136 === 0);
    F.takigawa = evPerson(rt, 0, '滝川一益', { x: mx + 11, z: Math.max(mz + 12, 46) }, Math.PI, { calm: true, guard: 3, u: { horse: true, flag: 'takigawa' }, ...(q ? { g: { queue: 'rest' } } : {}) });
    if (q) rt.after(0.3, () => { if (F.takigawa) for (const u of F.takigawa.units) u.noTarget = true; }); });
  // 長岡山の陣を離れた順慶も麓で合流し、勝ちの場まで同じ兵で登る。
  rt.after(0.5, () => { if (rt.over || F.tsutsuiJunkei) return;
  F.tsutsuiJunkei = evPerson(rt, 0, '筒井順慶', { x: CAMP.x - 18, z: CAMP.z + 18 }, Math.PI,
    { calm: true, guard: 2, u: { horse: true, flag: 'umebachi' } }); });
  rt.after(6, () => { if (!F.ending && !rt.over) rt.say('滝川一益', '罠に用心せよ。山道を確かめて登れ', 4); });
}

// 半秒ごとに近くの戦える敵を調べる。十二秒途切れたら、近い伏兵だけを寄せる。
// 三十六メートル以内の二人組が歩いて来る余裕を残し、瞬間移動や毎コマの兵作りはしない。
function igaRaidPatrol(rt) {
  const F = rt.flags, p = rt.player.u;
  if (rt.t - F.stepT < 24) return;
  // 深手で味方へ下がる者や、次の寄せを待つ間へ、別の伏兵を重ねない。
  // 林で待つ未出撃の組まで「寄せている敵」に数えると、切れ目を埋める組が動けない。
  // 遠い林に残る生き残りだけで、用意済みの二人組まで止めない。
  // 近くに戦える敵がいるかは下で調べ、寄せの間隔と手当ての猶予は保つ。
  if (igaNeedsTreatment(rt) || F.nextRaidAt > rt.t) return;
  for (const u of rt.army.units) {
    if (!igaReady(u) || u.downed || u.group?.retreatOnly || u.team === p.team || u.isStruct || u.group?.ambush) continue;
    if (Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) <= 12 && Math.abs(u.pos.y - p.pos.y) < 3 &&
        !rt.army.wallBetween(p.pos, -1, u.pos, false)) { F.raidNearT = rt.t; return; }
  }
  if (rt.t - F.raidNearT < 12) return;
  let next = null, nearest = 36;
  for (const g of F.raidPatrols) {
    if (!g.ambush) continue;
    // 待機兵は狙えなくしてあるため、gone ではなく生存で調べる。
    if (!g.units.some((u) => u.alive && !u.fleeing && !u.woundOut)) continue;
    const d = rt.distTo(g.anchor);
    if (d < nearest && Math.abs(rt.world.heightAt(g.anchor.x, g.anchor.z) - p.pos.y) < 3) { next = g; nearest = d; }
  }
  if (!next) return;
  for (const u of next.units) u.noTarget = false;
  igaAdvance(next, CAMP, true);
  // 道を歩いて陣へ寄せる。本人一人を追わせず、迎えた味方とも戦わせる。
  next.focus = null;
  F.raidNearT = rt.t;
  rt.bark('道の脇に敵がおる！　味方のそばで迎えよ');
}

// 11/18 夜50-08（描かずの通し：夜討ちの寄せ手は東西の丹羽・筒井の列に先に当たって討たれ、
//   本人は陣の口で 51〜159秒の百秒、十二歩の内に敵0人で立った）。本人のそばが八秒空いたら、
//   もう寄せている組のうち一番近い組（五十歩の内・同じ高さ）を本人へ斬り込ませる。兵は新しく作らない。
// 本人へ斬り込んだ組は、二十秒は崩れず討たれにくい（開戦の陣口の組と同じ手）。東西の列に五秒で押し潰されて背を向けていた。
// 12/25 09:40 UTC クラウド伊賀の持ち主（act bot 0850 の POSLOG：携帯では段2 で寄せに回す西の谷の組〔十一人〕が三人しか立っていない＝
//   開戦の枠空け〔sleepFarFor〕で眠らされ、起こす手〔wakeSlept〕は場の兵が上限いっぱいで空きが無く起こせない）：寄せに回す時だけ、
//   本人から八十m より遠く・斬り合っていない味方の名無しの兵を眠らせた数だけ外して枠を空け、その組は以後眠らせない（兵の総数は増えない・?k1225igawk=0 で前）
function igaWakeLent(rt, g) {
  if (!K1225IGAWK || !g) return;
  g.noSleepFar = true;
  const need = g._rfBank?.n || 0, me = rt.player?.u;
  if (!need || !me) return;
  let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  const over = n + need - realCapOf(rt.def);
  // 12/25 18:35 UTC クラウド伊賀の持ち主（全アカウントの一番の禁止）：この枠空けは本人の八十m だけで見て、画面の中・霧の手前の味方も外し得た→igaSeen の者は外さない（?k1225igavd=0 で前）
  if (over > 0) pruneFar(rt, me, over, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !u.target && !igaSeen(rt, u), 80);
}
function igaMelee(rt, g) {
  if (g.igaMeleeOn) return;
  g.igaMeleeOn = true; g.noRout = true; g.defMult = Math.max(g.defMult || 1, 1.8);
  rt.after(20, () => { g.noRout = false; g.defMult = 1; });
}
function igaDrawToPlayer(rt) {
  const F = rt.flags, p = rt.player.u;
  if (!p.alive || igaNeedsTreatment(rt)) return;
  for (const u of rt.army.units) {
    if (u.team === p.team || u.isStruct || !igaReady(u) || u.group?.ambush) continue;
    if (Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) <= 12 && Math.abs(u.pos.y - p.pos.y) < 3) { F.drawNearT = rt.t; return; }
  }
  // 12/19 19:15 UTC クラウド伊賀の持ち主（act bot 1845-2 の86秒・1731 の71秒・1334 の65秒：夜討ちの段で陣の口の印に着いて六秒なにも起きない★★）：
  //   夜討ちの段だけ、十二m 内に敵の無い間が四秒半で一番近い組を本人へ寄せる（前は八秒・兵の数と刃は同じ・?k1219igadw=0 で前）
  // 12/19 23:40 UTC クラウド伊賀の持ち主（act bot 2059 の87秒：四秒半の寄せの後も、夜討ちの段で陣の口の印に着いて六秒なにも起きない★★。
  //   寄せた組が四十〜五十m 先から歩くので六秒で二十m 内へ来ない）：夜討ちの段だけ、二十m 内に敵が無く、本人へ寄せている組も三十五m 内に無ければ、
  //   二秒で一番近い組（七十m 内）を寄せ、足軽の「夜討ちじゃ！」の声で寄せる向きを知らせる（兵の数・刃は同じ・?k1219igaar2=0 で前）
  if (F.step === 1 && !K1219IGAAR2_OFF && rt.t >= (F.drawNextT || 0) - 6 && rt.t - (F.drawNearT ?? F.stepT) >= 2) {
    let near20 = false, comingD = 1e9;
    for (const u of rt.army.units) {
      if (u.team === p.team || u.isStruct || !igaReady(u) || u.group?.ambush || Math.abs(u.pos.y - p.pos.y) >= 3) continue;
      const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z);
      if (d <= 20) { near20 = true; break; }
      // 12/28 08:55 UTC クラウド伊賀の持ち主（K1689c・自動の目 me_gate：段1 の 60〜90秒、三番手が陣の裏 (-10,53) で本人へ向いたまま三十秒詰まり、
      //   この「寄せて来る組」の枠を塞いで次の組を寄せず、映る敵 2 人が四十秒）：八秒のあいだ二m も寄って来ない組は寄せて来る組に数えない（兵は足さない・?k1228igadr=0 で前）
      if (u.group?.focus === p && d < comingD) {
        const g = u.group;
        if (!K1228IGADR_OFF) { if (g._igaCT == null || d < g._igaCD - 2) { g._igaCD = d; g._igaCT = rt.t; } if (rt.t - g._igaCT > 8) continue; }
        comingD = d;
      }
    }
    if (!near20 && comingD > 35 && igaDrawNearest(rt, 70)) {
      if (!(F.igaDrawSayT > rt.t)) { F.igaDrawSayT = rt.t + 12; rt.say('足軽', '夜討ちじゃ！　林から寄せて来る！', 2.2); }
      return;
    }
  }
  if (rt.t - (F.drawNearT ?? F.stepT) < (F.step === 1 && !K1219IGADW_OFF ? 4.5 : 8) || rt.t < (F.drawNextT || 0)) return;
  igaDrawNearest(rt, 50);
}
// 12/28 11:40 UTC クラウド伊賀の持ち主（K1497「ちょっと簡単すぎるかも」・act bot 1122/1126/1130/1135：段3 の土橋の登りの百三十秒で本人の討ち 3〜5・命 108〜110 のまま。
//   一・五秒ごとの数えで、本人を的にして三m 内に居る敵は二十本中十六本で 0 人・打ち枠は一度も埋まらない。山道の組は本人が持ち場の六歩内に来た時だけ起きるため）：
//   段3 だけ、二十五m 内に本人を的にする敵が八秒ない時は、同じ高さで四十m 内の山道の組を一つ本人へ向ける（十秒に一組まで・兵は足さない・出し入れは触らない・?k1228igagp=0 で前）
function igaGatePull(rt) {
  const F = rt.flags, p = rt.player.u;
  if (!igaReady(p) || !F.roadGuards) return;
  // 12/28 12:30 UTC（12:00・12:06 の照らし：二十五m の引き金は土塁の弓・鉄砲や遠くで立つ者で戻され向けは0回）：引き金は本人を的にした斬り手（弓・鉄砲を除く）が八m 内に無い間。
  for (const u of rt.army.units) {
    if (u.target !== p || !u.alive || u.team === p.team) continue;
    const wk = u.wpnKind || u.lookWeapon || u.weapon;
    if (wk === 'bow' || wk === 'gun') continue;
    if (Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 8) { F._igaGpT = rt.t; return; }
  }
  if (F._igaGpT == null) F._igaGpT = rt.t;
  if (rt.t - F._igaGpT < 8 || F._igaGpNext > rt.t) return;
  let best = null, bd = 40;
  for (const g of F.roadGuards) {
    if (g.igaStep !== 2 || g.routed || g.retreatOnly || g._igaPull > rt.t) continue;
    for (const u of g.units) {
      if (!igaReady(u) || Math.abs(u.pos.y - p.pos.y) >= 1.5) continue;
      const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z);
      if (d < bd && !rt.army.wallBetween(u.pos, -1, p.pos)) { bd = d; best = g; }
    }
  }
  // 同じ高さ・四十m 内に残る組が無い時（12:06 の照らし：段3 の二十本中十八本）は、道沿いの先（道の上で二十〜八十m 先）の持ち場の組を道伝いに本人の所へ下ろす（高さは道が繋ぐので問わない）。
  if (!best) {
    const pr = F._igaGpP || (F._igaGpP = {}); roadPoint(p.pos, pr);
    if (!(pr.d <= 8) || pr.along == null) return;
    let ba = Infinity;
    for (const g of F.roadGuards) {
      if (g.igaStep !== 2 || g.routed || g.retreatOnly || g._igaPull > rt.t || g._igaDown) continue;
      const hr = g.igaHomeRoad; if (hr?.along == null) continue;
      const ahead = hr.along - pr.along;
      if (ahead < 0 || ahead > 80 || !g.units.some(igaReady)) continue;
      if (ahead < ba) { ba = ahead; best = g; }
    }
    if (!best) return;
    F._igaGpNext = rt.t + 10; F._igaGpT = rt.t;
    best._igaDown = true; best._igaPull = rt.t + 25;
    if (!igaAdvance(best, { x: pr.x, z: pr.z })) return;
    best.onArrive = (q) => {
      q.path = null; q.order = 'attack'; q.focus = p;
      q.guard = true; q.guardLeash = 16; q.guardSight = 25; q.aggro = 22;
      q.igaHome = { x: q.anchor.x, z: q.anchor.z }; q.igaHomeRoad = null;
    };
    return;
  }
  F._igaGpNext = rt.t + 10; F._igaGpT = rt.t;
  igaAdvance(best, best.igaHome || best.anchor);
  best.path = null; best.onArrive = null; best.order = 'attack'; best.guard = false; best.focus = p; best.aggro = 22; best._igaPull = rt.t + 15;
  for (const u of best.units) if (igaReady(u)) { u.target = p; u.moveTo = null; u.aiT = 0; }
}
function igaDrawNearest(rt, maxD) {
  const F = rt.flags, p = rt.player.u;
  let best = null, bestD = maxD;
  for (const g of [...(F.raiders || []), ...(F.waveA || []), ...(F.waveB || []), ...(F.raidPatrols || []), ...(F.dp?.cur?.groups || [])]) {
    if (!g || g.ambush || g.retreatOnly || g.routed || g.focus === p) continue;
    for (const u of g.units) if (igaReady(u) && Math.abs(u.pos.y - p.pos.y) < 3) {
      const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z);
      if (d < bestD) { bestD = d; best = g; }
    }
  }
  if (!best) return false;
  F.drawNextT = rt.t + 10;
  best.path = null; best.focus = p; best.order = 'attack'; best.igaRaidPost = null;
  igaMelee(rt, best);
  rt.bark('陣の内へ斬り込んだ者がおる！　迎えよ');
  return true;
}

// 1/02 13:30 UTC クラウド伊賀の持ち主（段4 の本人の討ち 0〜1 の三つ目の根）：夜の寄せの組は「目の前に湧かせない」（bhelp.js K1228）で山道の上 z-85・西の谷の奥へ移されて立つのに、
//   寄せの道の始め（igaIngress[0]）は立てた所 igaHome（山道の麓 (0,4)）のまま。z-85 から麓 (0,4) へ折り返しの道を外れて真っ直ぐ向かい、切岸で止まって（act bot 1232：七十五秒で z-85→-63）陣の口へ来なかった。
//   組の今いる所が igaHome から十五m より離れていれば、道の始めを今いる所にして、山道の折れ目（APPROACH）をたどらせる（兵は同じ・出し入れは触らない・?sj0102hm=0 で前）
const SJ0102HM = !/[?&]sj0102hm=0(&|$)/.test(globalThis.location?.search || '');
function igaAdvance(g, at, guardCamp = false) {
  if (!g) return false;
  g.igaSent = true;
  g.ambush = false;
  if (g.routed || !g.units.some((u) => u.alive && !u.fleeing && !u.woundOut)) return false;
  for (const u of g.units) { u.igaLurk = false; if (u.alive && !u.fleeing && !u.woundOut) u.noTarget = false; }
  // 陣へ向かう途中で遠い番兵を狙うと、後列が道を外れ、先頭も待ち続ける。
  // 近くの迎撃には応じ、陣に着いたら従来の索敵範囲へ戻す。
  g.noAI = true; g.seekRange = 60; g.aggro = guardCamp ? 5 : 14;
  g.fixed = false; g._fitAt = 0;
  g.igaRaidPost = guardCamp ? { x: at.x, z: at.z } : null;
  let home = g.igaHome || { x: g.anchor.x, z: g.anchor.z };
  if (SJ0102HM && g.center) { const c = g.center(); if (c && Number.isFinite(c.x) && Math.hypot(c.x - home.x, c.z - home.z) > 15) home = { x: c.x, z: c.z }; }
  const path = [];
  // 柵の切れ目と火のそばを通る。暗い林から本人へ直線で殺到させない。
  if (at.z > 12 && home.z > 80) {
    // 裏の中央から斜めに入ると、十〜三十八メートルの柵に突き当たる。
    // 中央の切れ目を南へ抜けてから東西へ回す。退く時も同じ道を逆に使う。
    if (Math.abs(home.x) < 22) path.push([0, 86], [0, 74]);
    path.push([home.x < 0 ? -28 : 28, 74], [home.x < 0 ? -32 : 32, 50]);
  }
  else if (at.z > 12 && home.z >= 12 && home.z <= 80 && Math.abs(home.x) > 38)
    path.push([Math.sign(home.x) * 32, home.z < 38 ? (home.x < 0 ? 20 : 26) : 50]);
  if (g.igaBridgeApproach && at.x === 0 && at.z === -48) {
    path.push(...g.igaBridgeApproach);
  } else if (Math.abs(home.x) < 20 && home.z < -5 || K1226IGAPW && Math.abs(home.x) <= 30 && home.z < 12 && home.z > -45 && at.z > home.z) {
    for (let i = APPROACH.length - 1; i >= 0; i--) if (APPROACH[i][1] > home.z && APPROACH[i][1] < at.z) path.push(APPROACH[i]);
  } else if (at.z < -5) path.push([home.x, -20], [0, -20]);
  path.push([at.x, at.z]);
  g.igaIngress = [[home.x, home.z], ...path];
  // 後列も寄せ口まで同じ折れ目をたどる。一直線の隊列で薪や柵へ引っ掛けない。
  g.order = 'path'; g.path = g.igaIngress; g.pathIdx = 0; g.formation = 'column'; g.colW = 2;
  g.roadColumn = true;
  g.followColumnRoad = true; // 敵の後列にも、柵の口を回る道順を適用する。
  g.onArrive = (q) => {
    q.path = null;
    // 夜討ちは陣口で味方と戦う。傷を負って列の後ろへ下がる一人を陣奥まで追わない。
    q.order = guardCamp ? 'hold' : 'attack';
    if (guardCamp) { q.guard = q.guardOn = true; q.aggro = 8; q.guardLeash = 18; q.guardSight = 20; q.seekRange = 18; }
  };
  for (const u of g.units) u._crouch = false;
  return true;
}

// 持ち場を守った時間と、実際の敵の退き方で決める。秒数だけで敵の士気を落とさない。
const SJ0102YK = !/[?&]sj0102yk=0(&|$)/.test(globalThis.location?.search || '');
// 包囲の夜の寄せ直し（林の小勢）の数：本人がこの段で三人討つまでは四組まで、討てば前の二組まで（?sj0102yk=0 で前の二組）
const igaNightFreshMax = (rt, k0) => SJ0102YK && (rt.stats.kills || 0) - k0 < 3 ? 4 : 2;
function igaHold(o) {
  return {
    // 列で待つのは任務。共通の放置対策で味方を進撃させず、下の守備判定で終える。
    kind: 'hold', max: Infinity, idleAdvance: false, noHardCap: true,
    // 本人の守備と敵の到着は下で判定する。共通の四分・七分の救済で済みにしない。
    start(rt, C) {
      C.at = o.at; C.goal = o.at; C.inT = 0; C.outT = 0; C.botRadius = o.r;
      C.waves = o.waves.slice(); C.nextWaveAt = 0; C.lastWaveT = 0; C.lastContactT = 0;
      // 陣へ来た敵を外へ押し返した事も迎撃の成果。林の生き残りの全滅を求めない。
      // まだ陣へ来ていない組は区別し、待っているだけで撃退済みにしない。
      C.raidEntered = new Set(); C.raidAway = new Map(); C.repulsed = new Set(); C.raidHealth = new Map();
      C.recalled = new Set(); C.k0 = rt.stats.kills || 0;
      C.raidGone = (g) => gone(g) || C.repulsed.has(g) || C.recalled.has(g);
      rt.objRemove('main');
      rt.banner(o.title, o.sub); rt.obj('dp', o.obj, 'main');
      // 到着後も持ち場の印を残し、集まる味方と同じ所を示す。
      rt.marker('dp', C.at, o.label, { h: 3, guideAlways: true, guideDefend: true });
      rt.zone('dp', C.at.x, C.at.z, o.r);
      // 消火後も手当ての行き先を残す。陣口の印と敵の方向の印は別の役目。
      rt.marker('raidRecovery', rt.flags.raidRest, () => igaNeedsTreatment(rt) ? '味方の後ろで手当て' : '',
        { h: 2, guideAlways: true, guidePriority: 600 });
      const guard = rt.flags.honjin.guard;
      guard.anchor.x = rt.flags.raidRest.x; guard.anchor.z = rt.flags.raidRest.z - 4;
      guard.guardLeash = 4;
      rt.army.igaRaidFrontUntil = rt.army.time + 1;
      for (const [who, line, dur] of o.say || []) rt.say(who, line, dur);
      for (let i = 0; i < rt.flags.oda.length; i++) {
        const g = rt.flags.oda[i];
        // 12/25 09:20 UTC クラウド伊賀の持ち主（act bot 0850・0908：段2 の寄せは陣の口の味方七十人余りに本人の前で先に崩され、本人の討ち 0）：
        //   本人へ斬り込ませる段（seekPlayer）だけ、陣の口の味方は印の後ろ九m に構え、出て当たる間合いを八→四m に（兵は同じ・?k1225igaback=0 で前）
        const back = K1225IGABACK && o.seekPlayer;
        igaGather(rt, g, { x: C.at.x + (i - 1) * 8, z: C.at.z + (back ? 9 : 5), soft: back });
      }
      // 鉄砲組も同じ陣口へ戻す。以前の東十四・北十の持ち場は守る輪の外で、
      // そばで撃っていても守備の人数に入らなかった。消火後も帰陣後も同じ列にそろえる。
      igaGather(rt, rt.flags.igun, { x: C.at.x + 12, z: C.at.z - 4 });
    },
    tick(rt, C, m, ctx, el, dt) {
      // 10/31 一組ずつの順番待ちにしない。最初の寄せの刻みに、林と城の道に散った組を全部一斉に陣口へ寄せる。
      // 台詞は元の刻みのまま流す。どの組も、陣口へ着いたら本人を目がけて斬り込む。
      if (!C.allOut && C.waves.length && el >= C.waves[0].t) {
        C.allOut = true; C.lastWaveT = el;
        // 11/21 クラウド kaito2（K467：act の数えで本人の三十m 内の敵は平均20・布陣の塊の寄せ0）：寄せの始めに、布陣の表の伊賀衆の塊を本人に近い順に三つ、陣の口の前へ一度に走り込ませる（兵は足さない）
        chargeWithRoom(rt, C.at, { n: 3, min: 4, maxD: 200 });
        C.waves.forEach((w, i) => {
          C.groups.push(w.group);
          C.raidHealth.set(w.group, w.group.units.reduce((sum, u) => sum + (u.alive ? Math.max(0, u.hp) : 0), 0));
          // 11/18 iga-owner-1118c：act bot「12分で5〜11人・斬り合う相手が少ない」。一組おき→どの組も、陣口へ着いたら本人を目がけて斬り込む。
          if (igaAdvance(w.group, C.at, true)) {
            const arrive = w.group.onArrive;
            w.group.onArrive = (q) => { arrive(q); if (rt.player.u.alive) { q.focus = rt.player.u; q.order = 'attack'; } };
          }
        });
      }
      const w = C.waves[0];
      if (w && el >= w.t) {
        C.waves.shift();
        if (w.say && !C.raidGone(w.group)) rt.say(w.say[0], w.say[1], 3.5);
      }
      const prior = C.groups[C.groups.length - 1];
      // 仲間を失った少人数の組は退ける。林の最後の一人を探す任務にしない。
      const postY = rt.world.heightAt(C.at.x, C.at.z);
      // 12/01 K738 stall_kick 係 Mac：毎コマの組・兵の巡りを番号読みに（同じ順・同じ答え）
      for (let gi = 0; gi < C.groups.length; gi++) { const g = C.groups[gi]; if (C.raidGone(g)) continue;
        let ready = 0, near = false, intercepted = false, atEdge = false, health = 0;
        const gus = g.units;
        // 味方の突きを受けて退いた敵も数える。敵側の攻撃動作だけでは、
        // 構えたまま押し返された組や、コマの間に倒れた兵を取りこぼす。
        for (let ui = 0; ui < gus.length; ui++) { const u = gus[ui];
          if (u.alive) health += Math.max(0, u.hp);
          if (!u.noTarget && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) <= o.r + 18 &&
              Math.abs(u.pos.y - postY) < 3) atEdge = true;
        }
        if (atEdge && health < C.raidHealth.get(g) - 0.01) intercepted = true;
        for (let ui = 0; ui < gus.length; ui++) { const u = gus[ui]; if (!igaReady(u) || u.downed) continue;
          ready++;
          // 勢力を数える守備範囲とそろえる。外の六メートル帯の敵が、
          // 陣内にいないのに撃退待ちを続ける扱いにならないようにする。
          if (Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) <= o.r &&
              Math.abs(u.pos.y - postY) < 3) near = true;
          // 陣の外縁で味方と実際に槍を合わせた組も、迎撃された組として記録する。
          // 索敵中の標的や遠い待機兵だけでは数えず、林への追撃を求めない。
          const target = u.atk?.target || (u.swing && !u.swing.done ? u.swing.target : null);
          if (target && igaReady(target) && target.team === 0 &&
              Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) <= o.r + 18 &&
              Math.abs(u.pos.y - postY) < 3 && Math.abs(u.pos.y - target.pos.y) < 3 &&
              Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) <= (u.reach || 2.8) + 0.8)
            intercepted = true;
        }
        if (intercepted && !C.raidEntered.has(g)) {
          C.lastContactT = el; C.raidEntered.add(g);
        }
        if (near) {
          // 林から回り込む時間で迎撃の猶予を使い切らない。各組の初到達だけを記録する。
          if (!C.raidEntered.has(g)) C.lastContactT = el;
          C.raidEntered.add(g); C.raidAway.set(g, 0);
        }
        // 12/26 18:55 UTC クラウド伊賀の持ち主（act bot --mobile 1842 の POSLOG：包囲の夜の321秒、本人へ斬り込んだ組〔六人・本人の三m 内〕が、
        //   本人が陣の印から二十余m 外に立っていたため「陣の外へ押し返した」と十二秒で退きの下知を受け、斬り合う前に背を向けた＝夜の本人の討ち 0）：
        //   本人へ斬り込んだ組（_igaSeek）は、本人の二十m 内・同じ高さに斬れる者が居る間は押し返しに数えない（段の期限 deadline はそのまま効く・兵は足さない・?k1226igasa=0 で前）
        else if (K1226IGASA && g._igaSeek && rt.player.u.alive && gus.some((u) => igaReady(u) && !u.downed && !u.fleeing &&
          Math.abs(u.pos.y - rt.player.u.pos.y) < 3 && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) <= 20)) C.raidAway.set(g, 0);
        else if (C.raidEntered.has(g)) {
          const away = (C.raidAway.get(g) || 0) + dt;
          C.raidAway.set(g, away);
          if (away >= 12) {
            C.repulsed.add(g);
            // 消さず、来た道を歩いて退かせる。次の寄せとの間は八秒空ける。
            retireRaid(rt, [g]);
            rt.bark('陣の外へ押し返したぞ。追わずに列を守れ');
            continue;
          }
        }
        if (ready <= Math.max(2, Math.floor(g.units.length / 2))) {
          g.noRout = false; g.morale = Math.min(g.morale, 20);
        }
      }
      const p = rt.player.u.pos;
      const d = Math.hypot(p.x - C.at.x, p.z - C.at.z);
      let friend = 0, enemy = 0, otherFriend = 0;
      const aus = rt.army.units;
      for (let ui = 0; ui < aus.length; ui++) { const u = aus[ui];
        // 起き上がれる転倒は全滅扱いにせず、今この瞬間の守備人数からだけ外す。
        if (!igaReady(u) || u.downed || u.isStruct || u.group?.civ || u.group?.ambush) continue;
        if (u.team === 0 && u !== rt.player.u &&
            (rt.flags.oda.includes(u.group) || u.group === rt.flags.igun || u.group === rt.flags.nightWatch)) otherFriend++;
        if (Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > o.r ||
            Math.abs(u.pos.y - postY) > 3) continue;
        if (u.team === 0) friend++; else enemy++;
      }
      // 槍を合わせて敵を押し返す時間も、持ち場を守った時間に含める。
      const sameLevel = Math.abs(p.y - postY) < 3;
      // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0624 の POSLOG：包囲の夜 335〜405秒、本人は陣の口の外 (7,17)・(9,9)＝印から二十四〜三十二m で
      //   寄せる伊賀衆と斬り合い、守った時間が数えられず四十秒の段が七十秒に延びた＝七分超えの一つ）：陣の口の前（持ち場の広さ＋二十m 内）で
      //   八m 内の敵と組み合っている間も、持ち場を守った時間に数える（陣の内の味方の数の決まりはそのまま）。
      const fightNear = sameLevel && d > o.r && d <= o.r + 20 && !!rt.army.nearestEnemy?.(rt.player.u, 8);
      // 味方が全員倒れた場合だけ、一人で持ち場を守れる。生きた味方がいる間は従来どおり二人以上。
      // 生きた味方が山道などで足止めされても、迎撃を終えた陣口で一人をいつまでも待たせない。
      // 実際に寄せを受け、敵が退いてから十分に呼び戻す時間を置く。
      const isolatedPost = el >= 60 && !C.waves.length && C.raidEntered.size > 0 &&
        C.groups.every(C.raidGone) && enemy === 0 && d <= o.r;
      const holding = sameLevel && (d <= o.r || fightNear) && (friend >= 2 || (!otherFriend || isolatedPost) && friend >= 1) && friend >= enemy && !igaNeedsTreatment(rt);
      // 敵が退いた後、味方が持ち場の外に残ると守備時間が増えない。生き残りを歩いて呼び戻す。
      if (sameLevel && d <= o.r && friend < 2 && otherFriend && enemy === 0 && el >= (C.regatherAt || 20)) {
        C.regatherAt = el + 20;
        const F = rt.flags;
        for (let i = 0; i < F.oda.length; i++) igaGather(rt, F.oda[i], { x: C.at.x + (i - 1) * 6, z: C.at.z + 5 });
        igaGather(rt, F.igun, { x: C.at.x + 12, z: C.at.z - 4 });
        if (F.nightWatch) igaGather(rt, F.nightWatch, { x: C.at.x, z: C.at.z + 2 });
      }
      if (holding) C.inT += dt;
      // 11/18 19:45 UTC 伊賀の持ち主（act bot 1936 の136秒：印「陣の口」に着いて六秒なにも起きない＝四度目）：寄せは段の始めに一斉に出るが、
      //   林から陣口まで五十m ほど歩く間、次の台詞は九秒・十七秒まで来なかった。本人が持ち場に居て二十m 内に敵が居なければ、次の台詞を四秒半の内へ早める。
      if (d <= o.r && C.waves.length && C.waves[0].t > el + 4.5 && !rt.army.nearestEnemy?.(rt.player.u, 20)) C.waves[0].t = el + 4.5;
      // 11/18 クラウド kaito2（中学生 bot：陣の口から二十余m 外 (-9,62) で騎馬に絡まれて斬り合ううちに六十秒たち「陣の口を離れ」で負けた）：
      //   陣の近く（持ち場の広さ＋二十m 内）で敵と八m 内に組み合っている間は、離れた時間を数えない（その間は止めるだけ）
      const igaEngaged = d <= o.r + 20 && !!rt.army.nearestEnemy?.(rt.player.u, 8);
      C.outT = sameLevel && d <= o.r + 6 || igaNeedsTreatment(rt) ? 0 : igaEngaged || C.outBack && rt._warpBtn ? C.outT : C.outT + dt; // 短い押し出しと、下知どおりの手当ては離脱にしない。
      // 敵が陣へ入っていない間は、味方の集合待ちだけで「押し負け」を数えない。
      // 離脱・時間切れは別に判定し、敵が入った時の三十秒の猶予は保つ。
      C.breachT = enemy > 0 && (enemy > friend || friend < 2) ? (C.breachT || 0) + dt : 0;
      // 12/05 クラウド 伊賀の持ち主（act bot --mobile 0644：包囲の夜 365〜395秒、本人が陣の奥 (19,44)〜(30,60) へ敵を追う間に、陣の口の内で敵が味方より多い
      //   三十秒が続き「押し負け」で負けた。味方の組は持ち場の外で斬り合ったまま寄らなかった）：押し負けが十二秒続いたら、組頭が一度呼び、
      //   丹羽の組と夜の番・本陣の控えを陣の口へ寄せる（兵は足さない・負けの決まりの三十秒はそのまま）。
      if (C.breachT >= 12 && !C.breachRally) {
        C.breachRally = true;
        rt.say('丹羽の組頭', '陣の口が破られるぞ！　皆、槍をそろえよ！', 3);
        const F = rt.flags;
        for (let i = 0; i < F.oda.length; i++) igaGather(rt, F.oda[i], { x: C.at.x + (i - 1) * 6, z: C.at.z - 2 });
        igaGather(rt, F.nightWatch, { x: C.at.x, z: C.at.z + 2 });
        if (F.honjin?.guard && !igaNeedsTreatment(rt)) igaGather(rt, F.honjin.guard, { x: C.at.x + 4, z: C.at.z + 4 });
      }
      // 最後の組が陣へ届いてからも迎撃の時間を残す。出入りで期限は延ばさない。
      const deadline = Math.max(Math.max(o.dur, C.lastWaveT) + 25, C.lastContactT + 20);   // 一つの戦を四〜七分に収める
      if (C.breachT >= IGA_BREACH_LIMIT) { iga.lose(rt, '陣の口で味方が押し負け、後ろの備えへ退く'); return false; }
      // 11/18 クラウド kaito2（中学生 bot：陣の口から三十余m 離れたまま何の知らせも無く六十秒で負けた）：二十秒・四十秒で組頭が呼び戻す
      for (const w of [20, 40]) if (C.outT >= w && !(C.outCall >= w)) { C.outCall = w; rt.say('丹羽の組頭', w === 20 ? '陣の口を空けるな！　戻れ！' : '味方が持たぬ！　急いで陣の口へ戻れ！', 3); }
      if (C.outT === 0) C.outCall = 0;
      // 11/19 クラウド kaito2（中学生 bot：麓の陣へ戻った後に山の土橋 (3,-4) へ登り返し、六十秒で負けた）：一度目は暗転して陣の口へ連れ戻す。二度目で負け
      if (C.outT > 60 && !C.outBack && rt.player.u.alive) {
        C.outBack = true; C.outT = 0; C.outCall = 0;
        k15Fade(rt, (r) => { moveOrAsk(r, C.at.x, C.at.z, Math.PI, '持ち場の陣の口へ戻る', { must: true }); r.say('丹羽の組頭', '陣の口へ戻り、持ち場を守れ', 3); });
      }
      if (C.outT > 60) { iga.lose(rt, '陣の口を離れ、組を支えられなかった'); return false; }
      // 実際の迎撃と本人の守備を済ませても、林で詰まった後続の到着待ちで止めない。
      // 未到達の組は撃退数へ入れず、来た道へ退く下知を出す。時計だけでは果たさない。
      if (el > Math.max(deadline, o.dur + 90) && !C.waves.length && C.raidEntered.size > 0 &&
          holding && C.inT >= o.dur * 0.6) {
        let recalled = false;
        for (const g of C.groups) if (!C.raidGone(g) && !C.raidEntered.has(g)) {
          C.recalled.add(g); retireRaid(rt, [g]); recalled = true;
        }
        if (recalled) rt.bark('林の後続が引き返した。追わずに陣の口を守れ');
      }
      // 12/23 20:50 UTC クラウド伊賀の持ち主（act bot 1811：段2 は寄せの組が段の始めに着いて討たれ、十八秒・討1 で「守った」）：
      //   段の始めから三十秒の内に寄せが全部尽きたら、段1で退いた組（向け直せる物）か林の小勢を一つずつ、二度まで足して寄せ直す（兵は足さず向け直すのが先・o.more）。
      if (K1225IGAQ && C.allOut && !C.waves.length && el - (C.lastWaveT || 0) >= 35) {   // 林から陣の口まで歩く三十〜四十秒は待つ
        // 16:40 UTC（act bot 1617 PC：段2 の終わりに逃げる者が一人だけ二十五m 内に残り、三十八秒薄いまま）：逃げる者・手負いで退く者は「敵がいる」に数えない
        C.quietT = rt.army.nearestEnemy?.(rt.player.u, 30, (e) => !e.fleeing && !e.woundOut) ? 0 : (C.quietT || 0) + dt;
        if (C.quietT >= 10) {
          C.quietT = 0;
          // 1/02 12:30 UTC（act bot 1221 の POSLOG：包囲の夜に本人が二人討った所で、まだ山道を歩く八人の組が「静か」で引き返させられ段が閉じた）：夜は三人討つまで引き返させず本人へ向ける（?sj0102yk=0 で前）
          const idleMe = K1566 && ((SJ0102YK && o.npNight) ? (rt.stats.kills || 0) - C.k0 < 3 : (rt.stats.kills || 0) <= C.k0) && rt.player.u.alive;
          if (idleMe && (C.huntN || 0) < 3 && !C.groups.every(C.raidGone)) {
            C.huntN = (C.huntN || 0) + 1;
            for (const g of C.groups) if (!C.raidGone(g)) { g.focus = rt.player.u; g.order = 'attack'; g.stay = false; g.path = null; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 150); }
            rt.bark('伊賀衆がそなたを目がけて来るぞ！　槍を構えよ');
          } else {
            if (idleMe) C.again = true;
            for (const g of C.groups) if (!C.raidGone(g)) { C.recalled.add(g); retireRaid(rt, [g]); }
          }
        }
      }
      const k3 = K1225IGAK3 && o.seekPlayer && (rt.stats.kills || 0) - C.k0 < 3;
      if (o.more && C.allOut && !C.waves.length && (el < 30 || k3 && el < 75 || C.again) && (C.moreN || 0) < (k3 ? 5 : (o.moreMax || 2)) && C.groups.every(C.raidGone)) {
        const g0 = o.more(rt), gs = Array.isArray(g0) ? g0.filter(Boolean) : g0 ? [g0] : [];
        if (!gs.length) C.moreN = 9;
        else {
          C.moreN = (C.moreN || 0) + 1; C.lastWaveT = el; C.again = false; C.huntN = 0;
          const far = (g) => { let m = Infinity; for (const u of g.units) if (u.alive && !u.fleeing) m = Math.min(m, Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z)); return m === Infinity ? 0 : m; };
          const dMax = K1226IGASY && gs.length > 1 ? Math.max(...gs.map(far)) : 0;
          const send = (g) => {
            if (igaAdvance(g, C.at, true)) {
              const arrive = g.onArrive;
              g.onArrive = (q) => { arrive(q); if (rt.player.u.alive) { q.focus = rt.player.u; q.order = 'attack'; } };
            }
          };
          for (const g of gs) {
            C.groups.push(g);
            C.raidHealth.set(g, g.units.reduce((sum, u) => sum + (u.alive ? Math.max(0, u.hp) : 0), 0));
            const wait = dMax ? Math.min(10, (dMax - far(g)) / 3) : 0;
            if (wait >= 1.5 && !(g._igaBackC && g.igaHome === g._igaBackC)) {   // 向け直した退きの組は待たせると遠ざかるので、すぐ歩かせる
              g.igaSent = true; rt.after(wait, () => { if (rt.flags.dp?.cur === C) send(g); }); }
            else send(g);
          }
          rt.bark(['林からまた来るぞ！　槍をそろえよ', 'まだ来る！　陣の口を空けるな', '道の藪からも出たぞ！　組を離れるな'][Math.min(2, C.moreN - 1)]);
        }
      }
      // 12/24 02:20 UTC クラウド伊賀の持ち主（act bot --mobile 0209 の POSLOG：段2 の四十秒、本人は陣の口の脇 (-9,40) に立ち、寄せの組は陣の口の印へ
      //   向かう間に味方の列に止められ、本人の二十五m 内の敵は逃げ・控えばかりで段2 の本人の討ち 0〔0203 も 0〕）：o.seekPlayer の段だけ、寄せの組の誰かが
      //   本人の二十m 内・同じ高さに来たら、印へ着くのを待たず、その組で本人を目がけて斬り込む（兵は足さない・?k1224igaS=0 で前）。
      if (o.seekPlayer && rt.player.u.alive && (C.seekT = (C.seekT || 0) - dt) <= 0) {
        C.seekT = 0.5;
        const pu = rt.player.u;
        for (const g of C.groups) {
          if (g._igaSeek || C.raidGone(g)) continue;
          if (g.units.some((u) => igaReady(u) && !u.downed && Math.abs(u.pos.y - pu.pos.y) < 3 && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) <= K1225IGASEEK)) {
            g._igaSeek = true; g.noAI = true; g.aggro = 14; g.focus = pu; g.order = 'attack'; g.path = null; g.dest = null;
            // 12/25 09:10 UTC クラウド伊賀の持ち主（act bot 0850：段2 で本人へ斬り込んだ西の谷の組が、陣の口の味方七十人余りに二十秒で崩されて逃げ、本人の討ち 0）：
            //   本人へ斬り込んだ組は二十秒は崩れず討たれにくい（夜討ちの igaMelee と同じ手・兵は足さない・?k1225igasm=0 で前）
            if (K1225IGASM) igaMelee(rt, g);
            if (K1226IGANP && o.npSeek) {   // 段2 だけ（夜にも付けると陣の口の味方が押し負けて失敗した・2130）
              const np = g.units.filter((u) => u.alive && u.takeNonPlayer == null);
              for (const u of np) u.takeNonPlayer = 0.35;
              rt.after(20, () => { for (const u of np) if (u.takeNonPlayer === 0.35) u.takeNonPlayer = null; });
            }
            else if (K1227IGANN && o.npNight && (rt.stats.kills || 0) - C.k0 < 3) {   // 包囲の夜だけ・軽く短く
              const np = g.units.filter((u) => u.alive && u.takeNonPlayer == null);
              for (const u of np) u.takeNonPlayer = 0.6;
              const k0 = C.k0, off = () => { for (const u of np) if (u.takeNonPlayer === 0.6) u.takeNonPlayer = null; };
              rt.after(12, off);
              const watch = () => { if (rt.flags.dp?.cur !== C || (rt.stats.kills || 0) - k0 >= 3) off(); else if (np.some((u) => u.takeNonPlayer === 0.6)) rt.after(1, watch); };
              rt.after(1, watch);
            }
          }
        }
      }
      const clear = !C.waves.length && C.groups.every(C.raidGone);
      // 1/02 12:30 UTC クラウド伊賀の持ち主（台帳「段4 の本人の討ち 0〜1」・act bot POSLOG 1213：夜の寄せ三組のうち二組は画面の外の遠い所〔西 -110・山道 z-89〕に立ち、
      //   陣の口まで七十〜百三十m を歩く間に四十秒の守りが尽き、残る一組を陣の口の味方が先に崩すと、本人が斬らないまま「寄せが尽きた」で段が閉じた）：
      //   包囲の夜で本人がこの段でまだ三人討たず、寄せ直し（o.more）がまだ出せる間は、段の始めから七十五秒まで閉じを待つ（湧きは上限 igaRoom の内・?sj0102yk=0 で前）
      const waitMore = SJ0102YK && o.npNight && o.moreLeft?.() && (rt.stats.kills || 0) - C.k0 < 3 && el < 75 && rt.player.u.alive;
      // 最後の敵が退いたコマを時間切れで敗戦にしない。
      // 11/18 23:40 UTC 伊賀の持ち主（act bot 2319：445秒・145秒 印「陣の口」に着いて六秒なにも起きない）：寄せが全部退いて二十五m 内に敵が居なければ、
      //   守った時間の六割を待たず四割弱で次へ（空いた陣口で立たせない）。
      // 11/19 07:40 UTC 伊賀の持ち主（中学生 bot 0722：183秒 寄せが尽きた後に陣の口へ着き、十三秒の待ちで六秒なにも起きない★★）：
      //   遅れて着いた時は組頭が一声かけ、四秒守れば次へ。
      const lateClear = clear && holding && !rt.army.nearestEnemy?.(rt.player.u, 25);
      if (lateClear && !C.lateSaid) { C.lateSaid = true; rt.say('丹羽の組頭', '林の衆は退いた。槍をそろえ、陣の口を固めよ', 3); }
      if (!waitMore && clear && holding && (C.inT >= o.dur * 0.6 || lateClear && C.inT >= Math.min(o.dur * 0.35, 4))) { C.held = true; return true; }
      // 期限だけで、手当て中や未帰陣の本人が守った扱いにしない。
      // 残敵の全滅は求めず、持ち場を守った時間は撃退時と同じだけ必要にする。
      // 林にいる未到達の組を、時計だけで防いだ扱いにしない。
      const met = C.groups.every((g) => C.raidGone(g) || C.raidEntered.has(g));
      // 12/28 00:00 UTC クラウド伊賀の持ち主（act bot 2344-2 の POSLOG：包囲の夜の341秒、西の谷の寄せが本人の三m に着いた所で期限が来て段が閉じ、本人の段の討ち 0）：
      //   包囲の夜で本人がこの段で三人討つ前は、本人へ斬り込んだ組が本人の二十m 内で斬り合う間だけ、期限の閉じを二十秒まで待つ（兵は足さない・?k1228igadl=0 で前）
      const fightOn = K1228IGADL && o.npNight && el <= deadline + 20 && (rt.stats.kills || 0) - C.k0 < 3 && rt.player.u.alive &&
        C.groups.some((g) => g._igaSeek && !C.raidGone(g) && g.units.some((u) => igaReady(u) && !u.downed && !u.fleeing &&
          Math.abs(u.pos.y - rt.player.u.pos.y) < 3 && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) <= 20));
      if (!waitMore && el > deadline && !C.waves.length && met && holding && !fightOn && C.inT >= o.dur * 0.6) { C.held = true; return true; }
      C.guideT = (C.guideT || 0) - dt;
      if (C.guideT <= 0) {
        C.guideT = 0.5;
        // 場所と行いの本文は固定し、手当て・帰陣・敵の動きは補足で伝える。
        rt.objProgress('dp', igaNeedsTreatment(rt)
          ? rt.player.treatmentNext > rt.t ? '味方の後ろで休め。布を巻き直せるまで待て'
            : '敵から離れ、止まって「血を止める」を三秒長押し'
          : d > o.r
          ? '陣の印へ戻れ。離れ続けると務めを失う'
          : C.breachT > 0 ? `陣内は味方${friend}人・敵${enemy}人。列へ寄り、敵を防げ`
          : el > deadline - 15 && !clear ? '敵を防ぎきれぬ。味方の列で迎え、林へ追うな'
          : prior && !C.raidGone(prior) ? `寄せ ${C.groups.length}／${o.waves.length}。陣内の敵 ${enemy}人。${enemy ? '味方と防げ' : C.raidEntered.has(prior) ? '陣の外へ押し返した。列を守れ' : '敵が近づく。列を守れ'}`
          : C.waves.length ? '麓の陣の口で、味方と共に伊賀衆を防げ'
          : '麓の陣の口で、味方の列を守れ');
      }
      return false;
    },
    end(rt, C, m) {
      rt.unmark('dp'); rt.unzone('dp'); rt.unmark('raidRecovery');
      rt.flags.honjin.guard.anchor.x = CAMP.x + 6; rt.flags.honjin.guard.anchor.z = CAMP.z + 7;
      rt.flags.honjin.guard.guardLeash = 10;
      const won = C.held || C.inT >= o.dur * 0.6;
      if (!won) { iga.lose(rt, '陣の口を離れ、組を支えられなかった'); return; }
      rt.objDone('dp');
      if (o.reward) rt.award((t) => t.side.push(o.reward), o.reward);
      if (o.onEnd) o.onEnd(rt, m, won);
    },
  };
}

// 上の道から要だけ麓へ移すと、後列の持ち場が切岸の向こうになる。
// 生き残った同じ兵を、今いる高さから行き先まで道の順に歩かせる。
function igaGather(rt, g, at) {
  // 戦わない将と供も歩ける。攻撃対象外の印で、朝に着いた丹羽・滝川まで麓に残さない。
  if (!g || g.routed || !g.units.some(u => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.dropped)) return;
  const marching = g.order === 'path' && g.roadColumn && g.path?.length > 1;
  let c = marching ? g.anchor : g.center();
  // 折り返しをまたぐ隊の平均位置は切岸になる。道順のない組は、実際の兵の足場から集める。
  if (!marching && c.z < 12) {
    let nearest = Infinity, foot = null;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.rearWound || u.dropped) continue;
      const d = (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2;
      if (d < nearest) { nearest = d; foot = u.pos; }
    }
    if (foot) c = foot;
  }
  const from = { x: c.x, z: c.z, y: c.y ?? rt.world.heightAt(c.x, c.z) }, road = {};
  const formUp = (q) => {
    q.order = 'hold'; q.path = null; q.dest = null; q.roadColumn = false;
    // 12/24 13:10 UTC クラウド伊賀の持ち主（act bot --mobile 1258 の748秒★★：山の上 (2,-72) で『蒲生忠三郎の手』8人が輪の構えのまま一点に重なる）：輪は麓の平らな陣だけ。山の上は槍の列で。?k1224igaring=0 で前
    q.formation = q === rt.flags.niwa && (at.z >= 12 || K1224IGARING_OFF) ? 'ring' : 'yari';
    q.guard = q.guardOn = true; q.guardLeash = at.soft ? 4 : 8; q.aggro = at.soft ? 4 : 8; q._fitAt = 0;
  };
  g.noAI = true; g.focus = null; g.dest = null; g.onArrive = null;
  // 朝に合流した将と供は攻撃対象外。共通の到着判定にも含め、登城後に行軍を終える。
  g.arriveNoncombat = true;
  g.guard = g.guardOn = false; g.fixed = false; g._fitAt = 0;
  if (from.z < 12 || at.z < 12) {
    roadPoint(from, road);
    const to = {};
    roadPoint({ x: at.x, z: at.z, y: rt.world.heightAt(at.x, at.z) }, to);
    // 先着した本人が次の曲輪へ進んでも、後列の持ち場に使う通過済みの道を残す。
    const path = marching ? g.path.slice(0, Math.min(g.pathIdx, g.path.length)) : [];
    const append = (point) => {
      const last = path[path.length - 1];
      // 長さゼロの区間では縦隊の左右・前後の差が消え、全員が同じ点を目指す。
      if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) >= 0.1) path.push(point);
    };
    // 引き継ぐ古い道にも、重なった角を残さない。
    const history = path.splice(0);
    history.forEach(append);
    append([from.x, from.z]);
    const next = path.length;
    append([road.x, road.z]);
    g.anchor = { x: from.x, z: from.z };
    // 登城・下山・尾根の曲輪間の移動を分けず、両端の間の折れ目だけを通る。
    // 北の曲輪へ向かう時に一度麓へ下りたり、陣から主郭へ直進したりしない。
    if (to.s > road.s) {
      for (let i = Math.floor(road.s) + 1; i < to.s; i++) append(ROAD[i]);
    } else {
      for (let i = Math.ceil(road.s) - 1; i > to.s; i--) append(ROAD[i]);
    }
    append([to.x, to.z]); append([at.x, at.z]);
    // 既に持ち場にいる時は、重複を除いた道に次の点がない。
    // 終点のない行軍にせず、その場で隊形を整える。
    if (next >= path.length) { formUp(g); return; }
    g.path = path; g.pathIdx = next;
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true;
    // 後列も同じ折れ目を使い、近い下段へ直進しない。
    g.followColumnRoad = true;
    g.speed = 2.3; g.onArrive = formUp;
  } else {
    g.anchor = at;
    formUp(g);
  }
}

// K1756-58（12/31 西の係・b7 の測り）：二十秒ほどの歩くだけの段（麓へ退く・主郭を調べる）は〔済〕の印を出さず次の段へ。?k1231in=0 で前
const IGA_IN_OFF = /[?&]k1231in=0\b/.test(globalThis.location?.search || '');
function igaMove(o) {
  const s = move(o), start = s.start;
  // 未到着の調査を共通の放置対策で飛ばさない。到着と戦全体の猶予で進行を決める。
  s.idleAdvance = false;
  s.start = (rt, C, m, ctx) => {
    rt.objRemove('main');
    rt.unmark('turn');
    for (const g of rt.flags.oda) { g.formation = 'column'; g.colW = 2; }
    // 共通の集合は要を目的地へ移すため、行軍の引き継ぎ前には呼ばない。
    start(rt, C, m, { ...ctx, friends: () => [] });
    // 味方はここで道順を付ける。共通の足踏み救済で二十秒後に直進へ戻さない。
    C.nudged = true;
    for (let i = 0; i < rt.flags.oda.length; i++)
      igaGather(rt, rt.flags.oda[i], { x: C.at.x + (i - 1) * 8, z: C.at.z + 5 });
    igaGather(rt, rt.flags.igun, { x: C.at.x + 12, z: C.at.z - 4 });
    // 着陣した将も麓から同じ山道を登る。勝ちの場で消して作り直さない。
    igaGather(rt, rt.flags.niwaNagahide, { x: C.at.x - 4, z: C.at.z + 6 });
    igaGather(rt, rt.flags.takigawa, { x: C.at.x + 10, z: C.at.z + 8 });
    igaGather(rt, rt.flags.tsutsuiJunkei, { x: C.at.x + 4, z: C.at.z + 6 });
    C.guideUnit = { pos: rt.player.u.pos, isPlayer: true }; C.guideAt = 0;
    igaMoveRoute(rt, C);
  };
  // 11/28 クラウド 伊賀の持ち主（K582・act bot --mobile 1124/1131 三本とも：主郭の見切りの「主郭へ移る」を押して主郭へ移った後も、
  //   北の曲輪の道順は押す前の麓の九十九折り (24,-33) を指したまま。主郭の脇で六十秒迷い、二度目の見切りで移った★★）：
  //   本人が一度に十二m 以上移ったら（書いたボタンで移った時）、今いる所から道順を作り直す
  const igaMoveRoute = (rt, C) => {
    C.routeFrom = { x: rt.player.u.pos.x, z: rt.player.u.pos.z };
    // 上下の道が近い角でも、通った角へ印を戻さない。道順は段の始めと、本人が移された時だけ作る。
    const from = {}, to = {};
    roadPoint(rt.player.u.pos, from);
    roadPoint({ x: C.at.x, z: C.at.z, y: rt.world.heightAt(C.at.x, C.at.z) }, to);
    C.roadPath = []; C.roadIndex = 0;
    if (Math.min(rt.player.u.pos.z, C.at.z) < 12) {
      if (from.d > 2.8) C.roadPath.push({ x: from.x, z: from.z });
      const direction = to.s > from.s ? 1 : -1;
      C.roadDown = direction < 0;
      for (let i = direction > 0 ? Math.floor(from.s) + 1 : Math.ceil(from.s) - 1;
        direction > 0 ? i < to.s : i > to.s; i += direction)
        C.roadPath.push({ x: ROAD[i][0], z: ROAD[i][1] });
      C.roadPath.push({ x: to.x, z: to.z });
    }
  };
  s.tick = (rt, C, m, ctx, el, dt) => {
    if (!C.arr && C.routeFrom && Math.hypot(rt.player.u.pos.x - C.routeFrom.x, rt.player.u.pos.z - C.routeFrom.z) > 12) { igaMoveRoute(rt, C); C.guideAt = 0; C.nearCorner = -1; C.lowCorner = -1; }
    else if (C.routeFrom) { C.routeFrom.x = rt.player.u.pos.x; C.routeFrom.z = rt.player.u.pos.z; }
    const distance = Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z);
    if (!C.arr && distance < (o.r || 8) && Math.abs(rt.player.u.pos.y - rt.world.heightAt(C.at.x, C.at.z)) < 3) { C.arr = true; if (C.cutDone && rt._warpBtn) { rt._warpBtn.remove(); rt._warpBtn = null; } rt.unmark('dp'); rt.unzone('dp'); if (o.onArrive) o.onArrive(rt); if (o.arrive) rt.say(o.arrive[0], o.arrive[1], 4); }
    // 移動の札は移動先の近くで消えるが、曲輪そのものにはまだ届かないことがある。
    // 札が消えた後も未到着なら、案内を続けつつ再び移動を選べるようにする。
    if (!C.arr && C.cutDone && C.cutAt != null && !rt._warpBtn && rt.t - C.cutAt >= 15) C.cutDone = false;
    // 帰陣が遅れても瞬間移動させない。既存の折れ目の案内で来た道を歩いて戻す。
    // 11/18 クラウド iga-owner-1118d（journey「下りは四十秒まで」・act bot の帰陣 108〜179秒で戦が12分）：追い討ちが退いた後の長い下りは、
    //   日暮れの時の飛びとして暗転し、麓の陣の口から包囲の夜を始める（高遠の k15Fade と同じ手）。斬り合いの最中は待つ。
    if (!C.arr && o.cutAfter && el >= o.cutAfter && !C.cutDone && rt.player.u.alive) {
      const me = rt.player.u.pos;
      const busy = rt.army.units.some((u) => u.alive && !u.gone && u.team !== rt.player.u.team && !u.fleeing && !u.isStruct &&
        Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 6 && Math.abs(u.pos.y - me.y) < 3);
      if (!busy || el >= o.cutAfter + 25) {
        C.cutDone = true;
        o.cut(rt); C.cutAt = rt.t;
      }
    }
    // 11/22 11:40 クラウド 伊賀の持ち主（K582：中学生 bot --mobile 1123 の546秒 inside、北の曲輪の印の十m 内の下の段（十五歩下）に立ち、
    //   高さが違うので着いた扱いにならず六秒何も起きない★★）：行き先の十二m 内で高さが三歩以上違うまま三秒たてば、見切りの暗転を待たずに暗転して行き先の口へ移す。
    if (!C.arr && o.cut && !C.cutDone && rt.player.u.alive) {
      const me = rt.player.u.pos, below = Math.hypot(me.x - C.at.x, me.z - C.at.z) < 12 && Math.abs(me.y - rt.world.heightAt(C.at.x, C.at.z)) >= 3 &&
        !rt.army.units.some((u) => u.alive && !u.gone && u.team !== rt.player.u.team && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 6);
      if (!below) C.belowT = null;
      else if (C.belowT == null) C.belowT = rt.t;
      else if (rt.t - C.belowT >= 3) { C.cutDone = true; o.cut(rt); C.cutAt = rt.t; }
    }
    if (!C.arr && o.guideAfter && el >= o.guideAfter && !C.returnNoticed) {
      C.returnNoticed = true; C.guideAt = 0;
      rt.say('丹羽の組頭', '道を外れたか。来た道を下り、麓の陣へ戻れ', 3.5);
    }
    const arrived = !!C.arr;
    if (!C.arr && rt.t >= C.guideAt) {
      C.guideAt = rt.t + 0.5;
      const d = Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z);
      const p = rt.player.u.pos;
      while (C.roadIndex < C.roadPath.length) {
        const corner = C.roadPath[C.roadIndex];
        // 半秒ごとの更新で角を少し越しても通過とする。真上の別の段は通過に数えない。
        // 11/10：角の外れの切岸で一・四歩の手前（-23,-7）から寄れず、帰陣の段を十分止めた。段の間は九歩あるので二・二歩で通過とする。
        // 11/19 クラウド kaito2（中学生 bot：朝の登りで「道の折れ目」の印から数歩の所に立ったまま、二・二歩まで寄らず六秒何も起きない★★ 三回）：
        //   同じ高さ（差二歩内）で六歩内まで来たか、角より次の角に近い所まで来ていれば（角の脇を回り込んだ）通ったと数える
        const nx = C.roadPath[C.roadIndex + 1] || C.at, cd = Math.hypot(p.x - corner.x, p.z - corner.z);
        const passed = cd <= 6 || cd < 10 && Math.hypot(p.x - nx.x, p.z - nx.z) < Math.hypot(corner.x - nx.x, corner.z - nx.z);
        // （11/19 伊賀の持ち主の四歩の直しと重なったので、広い方の六歩にまとめた）
        // 11/21 クラウド 伊賀の持ち主（K582 携帯の見なし 中学生 bot 0818：530秒 空城の朝の登りで「道の折れ目」の十歩内に六秒いても次の角へ移らず★★）：
        //   坂の角は六〜十歩の所で高さが二歩以上違い、通過に数えなかった。十歩内に四秒いて高さの差が四歩内（別の段ではない）なら通ったと数える
        const dh = Math.abs(p.y - rt.world.heightAt(corner.x, corner.z));
        if (cd < 10 && dh < 4) { if (C.nearCorner !== C.roadIndex) { C.nearCorner = C.roadIndex; C.nearCornerT = rt.t; } }
        else if (C.nearCorner === C.roadIndex) C.nearCorner = -1;
        // 11/21 19:40 伊賀の持ち主（中学生 bot --mobile 1922-2：498秒 inside の「道の折れ目」の十歩内に六秒いても次へ移らず★★）：
        //   八歩内で高さの差が三歩内なら通ったと数え、十歩内の居残りは二秒で通ったと数える（別の段＝高さ四歩以上は今まで通り数えない）
        const lingered = C.nearCorner === C.roadIndex && rt.t - C.nearCornerT >= 2;
        // 11/29 06:45 UTC クラウド 伊賀の持ち主（K582 中学生 bot --mobile 0619 の466秒 inside：北の曲輪の手前の尾根の角 (0,-187)・高さ82 の
        //   西の斜面 (-7,-188)・高さ70 へ滑り、角の十歩内で四歩以上下のまま六秒何も起きない★★）：角の十歩内で角より四歩以上低いまま三秒たてば、
        //   その角は通った事にして次の印（最後なら行き先の「下の段の三秒」の暗転）へ進める。上の段から見下ろす時（本人が高い）は今まで通り数えない
        const low = cd < 10 && rt.world.heightAt(corner.x, corner.z) - p.y >= 4;
        if (!low) { if (C.lowCorner === C.roadIndex) C.lowCorner = -1; }
        else if (C.lowCorner !== C.roadIndex) { C.lowCorner = C.roadIndex; C.lowCornerT = rt.t; }
        const lowLong = low && rt.t - C.lowCornerT >= 3;
        // 下の斜面から上の角を通過扱いにすると、次の印へ切岸を直進して戻れなくなる。
        // 戦いが途切れた時だけ、本人が選んで山道へ戻れるようにする。
        if (lowLong && !(C.roadDown && C.roadIndex < C.roadPath.length - 1)) {
          if (!rt._warpBtn && !(C.cornerHelpAt > rt.t) && !rt.army.units.some((u) => u.alive && !u.gone && u.team !== rt.player.u.team && !u.fleeing && !u.isStruct && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 6)) {
            C.cornerHelpAt = rt.t + 15;
            moveOrAsk(rt, corner.x, corner.z, Math.PI, '山道の折れ目へ戻る', { must: true });
          }
          break;
        }
        if (!lingered && !(cd <= 8 && dh < 3) && (!passed || dh >= 2)) break;
        C.roadIndex++;
      }
      // 11/13 act bot（528〜1080秒・十分の時間切れ）：下る九十九折りで上の段から下の段へ落ちると、案内は上の段の角（二十九歩上）を指したままで、
      //   切岸を登れず (-23,-8)〜(-23,-17) で行き来した。下りでは、自分より四歩以上高い角は通った事にして、今の段の次の角を指す
      if (C.roadDown) while (C.roadIndex < C.roadPath.length - 1) {
        const corner = C.roadPath[C.roadIndex];
        if (rt.world.heightAt(corner.x, corner.z) - p.y < 4 || Math.hypot(p.x - corner.x, p.z - corner.z) > 30) break;
        C.roadIndex++;
      }
      const roadGoal = C.roadPath[C.roadIndex] || C.at;
      const next = igaCampWay(rt.army, C.guideUnit, roadGoal);
      // 小屋を回る角の到着と次の角への切替は igaCampWay に任せる。
      // その手前の1.2歩で目的地へ戻すと、出口の角を飛ばして壁へ直進してしまう。
      if (next !== C.at) {
        // 目的地と折れ目の矢印を重ねず、次に歩く所だけを同じ印で示す。
        // 最後の道の点は目的地の写しなので、参照の違いだけで地名を失わない。
        const finalPlace = next === roadGoal && C.roadIndex === C.roadPath.length - 1 &&
          Math.hypot(next.x - C.at.x, next.z - C.at.z) < (o.r || 8) &&
          Math.abs(rt.world.heightAt(next.x, next.z) - rt.world.heightAt(C.at.x, C.at.z)) < 3;
        rt.marker('dp', next, finalPlace ? o.label || '次の持ち場' : '道の折れ目', { h: 3 }); C.goal = next;
        if (!C.detour) { rt.unzone('dp'); C.detour = true; }
        rt.objProgress('dp', C.roadIndex < C.roadPath.length
          ? `道の折れ目 ${C.roadIndex}／${C.roadPath.length}。印をたどれ`
          : '道の折れ目へ回れ。堀や小屋を避けよ');
      } else {
        rt.marker('dp', C.at, o.label || '次の持ち場', { h: 3 }); C.goal = C.at;
        if (C.detour) { rt.zone('dp', C.at.x, C.at.z, o.r || 8); C.detour = false; }
        rt.objProgress('dp', `印まで あと ${Math.round(d)}歩`);
      }
    }
    if (C.arr) rt.unmark('turn');
    return arrived;
  };
  // 共通の放置救済でも、未到着の曲輪を調べ終えた扱いにしない。
  s.idleAdvance = false;
  s.max = Infinity; // 到着前の時間切れを、確認済みにはしない。
  s.noHardCap = true; // 共通の七分打ち切りでも、帰陣・曲輪の調査を飛ばさない。
  return s;
}

// 生き残りは歩いて退く。実際に見えなくなった時の退場は共通の逃走判定に任せる。
function retireRaid(rt, groups) {
  for (const g of groups || []) {
    // 撃退の判定と段の終わりで重ねて呼ばれても、退く列を最初の折れ目へ戻さない。
    if (g.retreatOnly) continue;
    g.noRout = false; g.focus = null; g.ambush = false;
    // 退く下知を受けた組は、近い追手だけ防ぎ、古い相手を追い直さない。
    g.retreatOnly = true; g.guard = g.guardOn = false; g.igaRaidPost = null;
    for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0; u.igaLurk = false; }
    const home = g.igaHome;
    g.igaRetreat = (g.igaIngress || (home ? [[home.x, home.z]] : RIDGE)).slice().reverse();
    // 最後に陣を出た地点は飛ばし、来た林・山道を逆に歩く。
    if (g.igaRetreat.length > 1) g.igaRetreat.shift();
    g.order = 'path'; g.path = g.igaRetreat; g.pathIdx = 0; g.dest = null;
    g.formation = 'column'; g.colW = 2; g.noAI = true;
    g.roadColumn = true; g.followColumnRoad = true;
    g.onArrive = (q) => {
      q.order = 'retreat'; q.path = null;
      // 陣の裏の待機場所で、行き先のない退却を続けない。
      // 柵の南側をそのまま退き、陣から離れた所で列を止める。
      if (home?.z > 80) {
        q.dest = { x: home.x, z: home.z + 24 };
        q.onArrive = (r) => { r.order = 'hold'; r.dest = null; };
      }
    };
    if (home) { g.fleeDir.x = Math.sign(home.x); g.fleeDir.z = home.z > CAMP.z ? 1 : -1; }
  }
}

// 列が崩れても同じ尾根道で退く。敗走用の道がないと、北へ直進して切岸に詰まる。
function igaCastleRetreat(g, path) {
  g.noRout = false; g.noAI = true; g.fixed = false; g.stay = false; g._fitAt = 0;
  // 敗走のままでは北への道順より逃走が優先され、城兵の退去待ちが終わらない。
  g.routed = false; g._routAt = undefined;
  g.guard = g.guardOn = false; g.focus = null; g.dest = null;
  g.holdFire = true; g.fire = false; // 北へ退く射手も撃ち止め、列の道順を優先する。
  g.retreatOnly = true; g.igaRaidPost = null;
  g.formation = 'column'; g.colW = 2; g.march = true; g.roadColumn = true;
  g.followColumnRoad = true;
  g.speed = Math.max(g.speed || 0, 3.4); // 退去の下知：急いで退かせ、麓の守りが長く何も起きない間を縮める（11/15 あ）
  // 攻撃対象外の頭と供も、道の終わりへの到着を数える。
  g.arriveNoncombat = true;
  // 最初の持ち場も道順へ残し、折れ目の後列が切岸へ直進しない。
  g.order = 'path'; g.path = [[g.anchor.x, g.anchor.z], ...path]; g.pathIdx = 0;
  g.igaRetreat = g.path;
  // 北の曲輪だけを離れても、さらに奥の曲輪にはまだ城兵がいる。
  g.igaCastleExitZ = RIDGE[RIDGE.length - 1][1] + 2;
  g.fleeDir = { x: 0, z: -1 };
  for (const u of g.units) {
    u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null;
    u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.aiT = 0;
  }
  g.onArrive = (q) => {
    const end = q.path[q.path.length - 1];
    // 先頭だけ出口へ着いても後列は城内に残る。列全体が北へ抜けるまで歩く。
    q.dest = { x: end[0], z: end[1] - 16 };
    q.order = 'retreat'; q.path = null; q.march = false; q.onArrive = null;
  };
}

// 夜討ちの間に城内の列が北へ退く。迎撃後に初めて長い退去を始めない。
// 11/22 03:40 UTC 伊賀の持ち主（戦略家 bot --mobile 0322：449秒 退く段で「続け」の組七人のうち五人が本人から百七十m 離れて逃げたまま★・前にも 482秒に一度）：
//   共通の立て直し（army_groups.js rallySquad）は得物を捨てた者を拾わず、崩れた組は士気0のまま戻らない。一向一揆（b_echizen_ikko.js）と同じく、
//   本人の命が四割より多く、組の生き残りの十二m 内に敵がいない時が四秒続けば、脇差を抜かせて「ついて来い」に戻す（兵は足さない・敵は弱めない）
function igaSquadRally(rt) {
  const F = rt.flags, P = rt.player.u;
  if (F.ending || rt.over || !P.alive || F._igaSqT > rt.t) return;
  F._igaSqT = rt.t + 1;
  const strong = P.hp > (P.maxHp || 110) * 0.4;
  for (const g of rt.squadGroups || []) {
    if (!g.routed) { g._igaRallyT = 0; continue; }
    const al = strong ? g.units.filter((u) => u.alive && !u.isPlayer && !u.downed && !u.dying && !u.dragging && !u.woundOut && !u.rearWound && !u.noTarget) : [];
    let ok = al.length > 0;
    if (ok) {
      let x = 0, z = 0;
      for (const u of al) { x += u.pos.x; z += u.pos.z; }
      x /= al.length; z /= al.length;
      ok = !rt.army.units.some((o) => o.alive && o.team !== g.team && !o.fleeing && !o.civ && !o.noTarget && Math.abs(o.pos.x - x) < 12 && Math.abs(o.pos.z - z) < 12);
    }
    g._igaRallyT = ok ? (g._igaRallyT || 0) + 1 : 0;
    if (g._igaRallyT < 4) continue;
    g._igaRallyT = 0; g.routed = false; g.rallied = true; g.morale = Math.max(g.morale || 0, 50); g.order = 'follow'; g.focus = null; g._routAt = undefined;
    g.wavered = false; g.marching = false; g.dest = null; g.path = null; g.anchor = { x: P.pos.x, z: P.pos.z };
    for (const u of al) {
      if (u.wpnKind === 'none' || !u.wpn || u.dropped) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
      u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5;
      if (rt.squad && !rt.squad.includes(u)) rt.squad.push(u);
    }
    if (!(F._igaRallySaid > rt.t - 30)) { F._igaRallySaid = rt.t; rt.say('組の者', '遅れました！　列に戻ります！', 2.6); }
  }
}

function igaBeginCastleRetreat(rt) {
  const F = rt.flags;
  if (F.castleRetreatStarted) return;
  F.castleRetreatStarted = true;
  // 南の土塁の兵も木戸から主郭へ戻って北へ退く。退去完了まで閉じると、
  // 木戸の前に残る兵と、その退去を待つ朝の段が互いを待ち続ける。
  if (F.gate.alive) F.gate.mesh.userData.open();
  F.gate.alive = false; F.gate.noTarget = true;
  // 既存の北の口から退く。柵を壊したり、守備兵を秒数だけで消したりしない。
  // 退去の下知では、遠い攻め手への射撃をやめて北の口へ歩く。
  // 南の土塁からは木戸手前の折れ目と南口を通る。主郭への直進で切岸を横切らない。
  const castleRoad = [...APPROACH.slice(0, -1), ...RIDGE];
  igaCastleRetreat(F.wallBow, castleRoad.filter(point => point[1] < F.wallBow.anchor.z));
  // 迎撃・追撃から元の持ち場へ戻った組も、城を放棄する時は北の口へ退く。
  // 土橋のそばに留めると、曲輪の確認がこの生き残りを待ち続ける。
  for (const g of [...F.roadGuards, F.sally, F.pursuers]) {
    if (g) igaCastleRetreat(g, castleRoad.filter(point => point[1] < g.anchor.z));
  }
  // 主郭の頭と供も同じ北の口へ退く。持ち場に縛ったまま消さない。
  if (F.momochi) igaCastleRetreat(F.momochi, RIDGE.filter(point => point[1] < F.momochi.anchor.z));
  F.castleChecks = [
    { x: F.bridge.x, z: F.bridge.z, r: 28 },
    { x: SHU.x, z: SHU.z, r: 22 },
    { x: KITA.x, z: KITA.z, r: 22 },
  ];
  for (const at of F.castleChecks) at.y = rt.world.heightAt(at.x, at.z);
  for (const h of F.jinHosts) if (h.army.team === 1) {
    // 退く備えから新しい守備兵を出さず、既に替えた兵にも同じ退去の下知を出す。
    h.army.noWake = true; h.army.facing = 0;
    h.moveTo(h.army.cx + h.army.off.x, h.army.cz + h.army.off.z - 110, 40, { back: true });
    for (const g of (Array.isArray(h.army.wk?.groups) ? h.army.wk.groups : [])) {
      const path = [];
      if (g.anchor.x > 35) path.push(...EAST.slice().reverse());
      for (const point of castleRoad) if (point[1] < g.anchor.z) path.push(point);
      igaCastleRetreat(g, path);
    }
  }
  for (const c of F.lines) c.rout('B', { hideAfter: Infinity, minFight: 0 });
  // 退去を始めた兵を一度だけ控える。北の奥段に残る少数の遅れで、全員の到着待ちにしない。
  F.castleRetreatUnits = rt.army.units.filter((u) => u.team === 1 && u.alive && !u.gone &&
    !u.woundOut && !u.rearWound && !u.dropped && u.group?.igaCastleExitZ != null);
}

function igaCastleCleared(rt) {
  const F = rt.flags;
  // 主な城兵が実際に北の出口を抜けた事と、調べる曲輪が空いた事を両方確かめる。
  // 時計だけでは進めず、奥の尾根の遅れた二割以下は同じ退路を歩かせ続ける。
  const column = F.castleRetreatUnits || [];
  let remaining = 0;
  for (const u of column) if (u.alive && !u.gone && !u.woundOut && !u.rearWound && !u.dropped &&
      u.pos.z > u.group.igaCastleExitZ) remaining++;
  if (remaining > Math.floor(column.length * 0.2)) return false;
  for (const u of rt.army.units) {
    if (u.team !== 1 || !u.alive || u.gone || u.isStruct || u.group?.civ || u.group?.ambush) continue;
    // 頭と供や敗走中の兵も、土橋・主郭・北の曲輪に残っていれば調査を始めない。
    const withdrawing = u.group?.igaCastleExitZ != null && !u.woundOut && !u.rearWound && !u.dropped;
    if (!withdrawing && !igaReady(u)) continue;
    for (const at of F.castleChecks) {
      // 平面で重なる下段の兵は、上の曲輪を塞いでいない。
      if (Math.abs(u.pos.y - at.y) < 3 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < at.r) return false;
    }
  }
  return true;
}

function igaCtx(rt) {
  const F = rt.flags;
  // 波は準備時に置いた隊を使う。遠景の控えを追加せず、総勢を重ねて見せない。
  return { faction: 'iga', flag: 'maru', armor: IGA.armor, dmg: 1, scale: 1, backing: false, look: (l) => dress(l, IGA), friends: () => F.oda,
    withdrawWay: igaWay }; // 手当てのために下がる時も、小屋と切岸を避けて同じ道を使う。
}
function igaA(rt) {
  // 11/18 夜50-08：三つの波の組（waveA）は開幕の物見・陣口の斬り合いで討たれ、この段の38秒は敵が来なかった。
  //   討たれた組の代わりに、まだ林に潜む二人組（準備時に置いた兵）を陣口へ寄せる。兵は新しく作らない。
  const F = rt.flags, spare = (F.raidPatrols || []).filter((g) => g.ambush && !g.retreatOnly && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut))
    .sort((a, b) => Math.hypot(a.anchor.x - CAMP.x, a.anchor.z - CAMP.z) - Math.hypot(b.anchor.x - CAMP.x, b.anchor.z - CAMP.z));
  // 12/23 17:55 UTC クラウド伊賀の持ち主（act bot --mobile 1743・1751：この段の討ち 0・0、段は 41秒・19秒＝三つの寄せの組も林の二人組も前の段で尽き、
  //   寄せが無いまま四秒で「守った」になっていた）：組も控えも尽きた寄せだけ、元の林の口（東・西）の見えない所から伊賀衆の小勢（侍一・足軽五）を出す。
  //   上限 igaRoom の内・一つの段で二組まで・見える所には出さない（?k1223igaA=0 で前）
  const K1223IGAA = !(typeof window !== 'undefined' && /[?&]k1223igaA=0(&|$)/.test(globalThis.location?.search || ''));
  let fresh = 0;
  const K1224IGAS = !(typeof window !== 'undefined' && /[?&]k1224igaS=0(&|$)/.test(globalThis.location?.search || ''));
  // 18:10 UTC（act bot 1802：上の小勢は上限 igaRoom に空きが無く出ず、段2 は 18秒・討0 のまま）：先に、段1で退いた寄せの組（retireRaid の組・三人以上が戦える）を
  //   陣の口から百二十m の内なら、その場から陣の口へ向け直す（兵は足さない）。小勢を出すのは、向け直せる組も無い時だけ。
  const backed = new Set();
  const turnBack = () => {
    if (!K1223IGAA) return null;
    let best = null, bd = 200;   // 20:45 UTC（act bot 2034：段2 は十八秒のまま＝百二十m・三人の決まりで向け直せる組が無かった）：二百m・二人へ
    for (const g of [...(F.raiders || []), ...(F.waveA || []), ...(F.raidPatrols || [])]) {
      if (!g || backed.has(g) || !g.retreatOnly || g.team !== 1) continue;
      // 20:52 UTC：退いた組は士気が落ちて逃げ（fleeing）になっている者が多い。逃げの者も数え、向け直す時に立て直す
      const us = g.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.downed && !u.dropped && u.wpnKind !== 'none');
      if (us.length < 2) continue;
      let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
      const d = Math.hypot(cx - CAMP.x, cz - CAMP.z);
      if (d < bd) { bd = d; best = g; best._igaBackC = { x: cx, z: cz }; }
    }
    if (!best) return null;
    backed.add(best);
    for (const u of best.units) if (u.alive && u.fleeing && !u.woundOut) { u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; }
    best.morale = Math.max(best.morale || 0, 60); best._routAt = undefined;
    best.retreatOnly = false; best.routed = false; best.noRout = true; best.igaHome = best._igaBackC; best.onArrive = null; best.igaRetreat = null;
    return best;
  };
  const refill = (i) => {
    const tb = turnBack(); if (tb) return tb;
    const room = igaRoom(rt);
    if (!K1223IGAA || i > 1 || fresh >= 2 || room < 3) return null;
    const [x, z] = i === 0 ? [48, 25] : [-48, 50];
    if (seenSpot(rt, x, z) || rt.world.walkable?.(x, z) === false) return null;
    fresh++;
    return igaEnemy(rt, x, z, Math.min(6, room), i === 0 ? '東の林の伊賀衆' : '西の林の伊賀衆');
  };
  const wave = (i) => F.waveA[i] && !gone(F.waveA[i]) && !F.waveA[i].retreatOnly ? F.waveA[i] : spare.shift() || (i <= 1 ? refill(i) : turnBack()) || F.waveA[i];
  // 12/23 23:50 UTC クラウド伊賀の持ち主（描かずの数え・act bot --mobile 2330：段2 の始め 109秒 で場の兵 152／上限150＝igaRoom は −7 で小勢は出せず、
  //   退いた組は一〜二人の逃げばかりで向け直せず、段2 は十四秒で尽きた。林の道にはまだ潜む二人組が四つ〔33〜50m・未出〕残っていた）：
  //   寄せ直し（o.more）は、まず林に潜む残りの二人組を陣の口へ寄せる（兵は足さない・上限を食わない）。?k1223igaA=0 で前
  const takeSpare = () => {
    if (!K1223IGAA) return null;
    while (spare.length) { const g = spare.shift(); if (g && !g.igaSent && !g.retreatOnly && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut)) return g; }
    return null;
  };
  // 12/25 08:30 UTC クラウド伊賀の持ち主（act bot 0519〜0545 五本：段2 の本人の討ち 0〜1。段2 の始めは場の兵が上限いっぱいで小勢も出せず、
  //   向け直せる組も尽きると寄せ直しが無いまま段が終わる）：最後の手として、陣の口から三十七m の西の谷に夜まで伏せる組（waveB[0]・十一人）を
  //   一度だけ陣の口へ寄せる（兵は足さない・上限を食わない）。包囲の夜は場面替えで昼の兵を消した後、同じ所へ同じ数を伏せ直す（igaB・?k1225igalb=0 で前）
  // 12/25 09:45 UTC クラウド伊賀の持ち主（act bot 0850・0915〜0927：携帯では西の谷の組が開戦の上限 150 で三人しか立たず、段2 で寄せても
  //   三人では陣の口の味方に二十秒で崩れ、本人の討ち 0〜2）：西の谷の組を寄せへ回す時だけ、十一人に満たない分を遠く画面の外の味方を眠らせた席（上限 150 の内）で
  //   同じ組に足して立てる（総数は上限を越えない・?k1225igatop=0 で前）
  const topUpB = (g) => {
    if (!K1225IGATOP || !g || g._igaTop) return;
    g._igaTop = true;
    let al = 0; for (const u of g.units) if (u.alive && !u.gone) al++;
    // 12/25 20:30 UTC クラウド伊賀の持ち主（18:40 の残り・act bot 2014 の POSLOG：寄せに回した後も西の谷の組は三人・眠りの覚え六人のまま段2 が終わった＝
    //   覚えを起こす手〔k1433_seki〕は本人の百m 内の敵が足りる間は起こさない）：覚えの分は待たずにここで同じ数を足して立て、覚えは消す（二重に立てない・数は十一人のまま・?k1225igabk=0 で前）
    const bk = K1225IGABK ? (g._rfBank?.n || 0) : 0;
    const want = 11 - al - (K1225IGABK ? 0 : (g._rfBank?.n || 0)); if (want < 3) return;   // igaWakeLent が起こす眠りの覚えの分は足さない
    let real = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) real++;
    let free = realCapOf(rt.def) - real;
    if (free < want) free += sleepFarFor(rt, want - free, 90);
    const k = Math.min(want, free); if (k < 2) return;
    g.capKeep = k;
    if (bk) { g._rfBank = null; g._wkSlept = false; }
    rt.army.queueSpawn(g, dress([uA(k)], IGA), () => { for (const u of g.units) if (u.alive && !u.gone) { u._crouch = false; u.noTarget = false; } });
  };
  const lendB = () => {
    if (!K1225IGALB || F.igaLentB) return null;
    const g = F.waveB?.[0];
    if (!g || !g.units.some((u) => u.alive && !u.gone) || g.retreatOnly) return null;   // 伏せの組は noTarget なので gone() では尽きたと数えてしまう
    F.igaLentB = true; igaWakeLent(rt, g); topUpB(g);
    return g;
  };
  return [
    rest({ dur: 4, say: [['丹羽の組頭', '林へ追うな。陣の口で次の寄せに備えよ', 4]] }),
    igaHold({ at: CAMP, dur: 38, r: 16, title: '陣の口を守れ', sub: '山から下りた伊賀衆が、左右の林へ回る', label: '陣の口', obj: '麓の陣の口で、林から出る伊賀衆を防げ',
      waves: [
        // 11/18 iga-owner-1118g（act bot 0743・0751：114・136秒 印「陣の口」に着いて六秒、林の組が二十歩の内へ来ず台詞も無い）：
        //   林から陣の口まで歩く間を見込み、三つの寄せを 5・16・28秒→2・9・17秒へ早める（台詞と寄せが七秒おきに続く）。
        // 11/18 15:55 UTC 伊賀の持ち主（act bot 1549：134秒 印「陣の口」に着いて六秒なにも起きない）：一の寄せを段の始めに出す（2→0秒）。
        { t: 0, group: wave(0), say: ['足軽', '右の林に敵じゃ！　槍を向けよ！'] },
        // 11/19 04:57 UTC 伊賀の持ち主（act bot 0450 の140秒・中学生 0450 の179秒：印「陣の口」に着いて六秒なにも起きない）：二・三の寄せを 9・17→5・12秒へ
        { t: 5, group: wave(1), say: ['足軽', '左にもおる！　林へ追うな！'] },
        // 12/25 17:10 UTC クラウド伊賀の持ち主（act bot PC 1627：段2 は四十一秒・本人の討ち 0＝寄せの三組が陣の口の手前で味方に討たれ、寄せ直しの元が皆尽きた）：
        //   PC（場に空きがある時）も西の谷の伏せを四つ目の寄せとして八秒に出す（兵は足さない・?k1225igapb=0 で前）
        // 12/25 08:30 UTC（act bot 0816：寄せ直しの最後に回しても段2 の討ち 0＝寄せ直しは前の組が尽きるまで出ない）：場の兵に空きが無い時（携帯）は、西の谷の伏せを四つ目の寄せとして八秒に出す
        ...(K1225IGALB && (K1225IGAPB || igaRoom(rt) < 6) && F.waveB?.[0] && F.waveB[0].units.some((u) => u.alive && !u.gone) ? [{ t: 8, group: (F.igaLentB = true, igaWakeLent(rt, F.waveB[0]), topUpB(F.waveB[0]), F.waveB[0]), say: ['足軽', '西の谷からも来る！　陣の口を固めよ'] }] : []),
        { t: 12, group: wave(2), say: ['丹羽の組頭', '後ろの道にも槍を向けよ。陣の口を空けるな'] },
      ], more: () => {
        const g = takeSpare() || turnBack() || refill(0) || refill(1) || lendB();
        if (!K1226IGATH || !g) return g;
        const live = (q) => q.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut).length;
        const gs = [g]; let n = live(g) + (g.capKeep || 0);
        while (n < 6 && gs.length < 4) { const x = turnBack() || takeSpare(); if (!x) break; gs.push(x); n += Math.max(1, live(x)); }
        return gs.length > 1 ? gs : g;
      }, moreMax: K1223IGAA ? 3 : 2, seekPlayer: K1224IGAS, npSeek: true, reward: '陣の口で夜討ちを退けた', onEnd: (rt) => retireRaid(rt, rt.flags.dp.cur.groups) }),
  ];
}
// 日暮れの暗転の間に、本人と自分の組・陣の味方を麓の陣の持ち場へ戻す（坂に残る味方を夜の場へ持ち越さない）。
// 11/18 19:30 UTC 伊賀の持ち主（写真 450秒：陣の前に味方が一列十五人ほど）：本人は (3,31) で北（城）を向くのに、
//   丹羽・筒井・槌の組を本人の後ろ（z36〜44）へ並べていたので画に入らなかった。本人の左右前（竹束の内）へ厚く並べ、
//   山道から下りる寄せの筋（本人の正面）は空ける。兵は足さない（実兵の枠を食わない）。
const IGA_CAMP_HOMES = [['niwa', -9, 25], ['tsutsui', -21, 29], ['ram', 13, 25], ['igun', 10, 33]];
function igaReturnCampAllies(rt) {
  const F = rt.flags;
  if (F.igaCampReturnOrdered) return;
  F.igaCampReturnOrdered = true;
  for (const [key, x, z] of IGA_CAMP_HOMES) {
    const g = F[key]; if (!g) continue;
    // 坂に残る味方も自分の足で陣へ戻る。遠くの兵を一瞬で持ち場へ移さない。
    g.order = 'move'; g.dest = { x, z }; g.path = null; g.onArrive = (q) => {
      q.order = 'hold'; q.anchor = { x, z }; q.dest = null; q.facing = Math.PI;
    };
  }
}
function igaNightfallCamp(rt) {
  // 移動を選ぶまでは味方も坂に残す。歩いて帰った時は到着時に同じ下知を出す。
  // 帰陣の到着判定と同じ場所へ移す。陣口の端では地面の高さの差で到着にならないことがある。
  askThen(rt, CAMP.x, CAMP.z, tr('陣の中へ移る'), () => {
    placePlayer(rt, CAMP.x, CAMP.z, Math.PI);
    igaReturnCampAllies(rt);
  });
}
// 11/18 14:50 UTC 伊賀の持ち主（物差し「一つの戦は4〜7分」・act bot 575秒）：朝の空城を調べる段は、麓の陣から同じ折り返しの山道を
//   敵のいないまま百秒近く登り直していた（土橋の段で一度登った道）。夜明けの暗転の間に、本人と陣の味方の列を土橋の下の山道へ運び、
//   そこから開いた木戸を抜けて主郭・北の曲輪へは歩いて入る（主郭へ飛ばさない・kaito BO9）。兵は足さず、今いる者を道沿いに二列で並べる。
function igaMorningGate(rt) {
  const F = rt.flags;
  moveOrAsk(rt, 0, -44, Math.PI, tr('土橋の下の道へ移る'));
  // 土橋の下の道 (0,-42) から来た道を下へ、折れ目をたどって並べる。
  // 11/18 19:40 UTC 伊賀の持ち主（写真 450秒：空城の段で本人が一人で先を歩き、味方は全部後ろで画に入らない）：
  //   丹羽の組だけは本人の前、木戸への道 (0,-47)→(4,-63) に二列で並べる。続く行軍で主郭へ先に歩き、本人はその背を追って登る。
  igaLineUp(rt, BRIDGE_ROAD_INDEX - 1, [...(F.oda || []).filter((g) => g !== F.niwa), F.igun, F.niwaNagahide, F.takigawa, F.tsutsuiJunkei]);
  const lead = F.niwa?.units?.filter((u) => u.alive && !u.gone && !u.woundOut && !u.isPlayer && u !== rt.player.u) || [];
  const way = APPROACH.slice(BRIDGE_ROAD_INDEX);
  lead.forEach((u, i) => {
    let d = 1 + Math.floor(i / 2) * 1.3, a = [0, -46];
    for (const b of way) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= len) { a = [a[0] + (b[0] - a[0]) * d / len, a[1] + (b[1] - a[1]) * d / len]; d = 0; break; }
      d -= len; a = b;
    }
    const ux = a[0] + (i % 2 ? 0.8 : -0.8), uz = a[1];
    u.pos.set(ux, rt.world.heightAt(ux, uz), uz); u.mesh?.position.copy(u.pos); u.heading = Math.PI;
    u.target = null; u.atk = null; u.swing = null; u.moveTo = null; if (u.vel) u.vel.x = u.vel.z = 0;
  });
  if (lead.length && F.niwa) { F.niwa.order = 'hold'; F.niwa.anchor = { x: 0, z: -52 }; F.niwa.dest = null; F.niwa.path = null; F.niwa.onArrive = null; F.niwa._fitAt = 0; }
}
function igaDawnClimb(rt) {
  // 11/18 20:50 UTC 伊賀の持ち主（act bot 2021・2032：517・513秒＝七分超え。夜明けから土橋まで百四十六秒の登り）：
  //   本人と寄せ手の取り付きだけ三つ目の折れ目 APPROACH[3] へ一段上げる。山道の伊賀衆は元の二つの道のまま（上へ詰めると四十五人が二本に重なり登りが止まった・20:36 の試し）。
  const F = rt.flags, a = APPROACH[3], b = APPROACH[4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const px = a[0] + (b[0] - a[0]) / L * 2, pz = a[1] + (b[1] - a[1]) / L * 2;
  moveOrAsk(rt, px, pz, Math.atan2(b[0] - a[0], b[1] - a[1]), tr('山道の上へ移る'));
  igaLineUp(rt, 3, [F.ram, F.sadatsugu, F.niwa, F.tsutsui, F.igun]);
  if (K1230SHI) igaLeadRam(rt, a, b);
  // 暗転中の整列は隊の行軍を解除するため、整列後に道順を渡す。
    for (const [g, x, z] of [[F.ram, 0, -42], [F.sadatsugu, 2, -45], [F.niwa, ...APPROACH[4]], [F.tsutsui, ...APPROACH[3]], [F.igun, ...APPROACH[5]]]) {
      g.formation = 'column'; g.colW = 2; g.roadColumn = true;
      g.followColumnRoad = true;
      // 後列の持ち場も折り返しをたどる。直線の縦隊を切岸へ押し付けない。
      // 消火の近距離迎撃から、土橋を守る備えへ戻す。
      g.guardOn = false;
      if (g === F.ram) { g.guard = false; g.seekRange = K1230SHI3 ? 6 : 16; }
      else if (g === F.niwa || g === F.tsutsui) g.aggro = 10;
      // 出す場所の固定はここまで。行軍中は道幅と持ち場を合わせる。
      g.fixed = false; g._fitAt = 0;
      g.noAI = true; g.focus = null;
      g.order = 'path'; g.path = [[g.anchor.x, g.anchor.z]]; g.pathIdx = 1; g.speed = 2.3;
      // 西から坂の入口へ直進すると、後列も民家と篝火の脇へ寄って止まる。
      // 民家の南を回り、西の柵の切れ目から陣内の中央へ合流する。
      // 山道の折れ目から土橋へ。護衛の列を崩して直進しない。
      for (const point of APPROACH) { if (point[1] < g.anchor.z && point[1] > z) g.path.push(point); }
      g.path.push([x, z]); g.dest = null;
      // 着いた後も後列は曲がった道に残す。直線の縦隊へ戻すと切岸へ並んでしまう。
      g.onArrive = (q) => { q._fitAt = 0; q.aggro = 16; };
    }
  // 取り付きより下の三つの道の登りの組を、取り付きより上の道へ（持ち場ごと・兵は減らさない）。
  // 11/18 21:40 UTC 伊賀の持ち主（POSLOG 2129：夜明け151秒に本人の25歩内へ敵44人。取り付きの後ろの道へ寄せた二組十人が背から起き、
  //   act bot は「避」で道の外へ逃げ、273秒まで百二十秒 z-15〜-27 を行き来した）：上の道へ、前の組と十歩以上離して一組ずつ並べる。
  const up = [[APPROACH[3], APPROACH[4], 0.82], [APPROACH[4], APPROACH[5], 0.78], [APPROACH[5], APPROACH[6], 0.3]];
  let k = 0;
  for (const g of F.roadGuards || []) {
    if (g.igaStep !== 2 || g.igaSent || !g.igaHome || g.igaHome.z <= APPROACH[3][1] || k >= up.length) continue;
    const [c, d, t] = up[k++], hx = c[0] + (d[0] - c[0]) * t, hz = c[1] + (d[1] - c[1]) * t;
    g.igaHome = { x: hx, z: hz }; g.anchor = { x: hx, z: hz }; g.igaHomeRoad = null; g._fitAt = 0;
    g.units.forEach((u, i) => {
      const ux = hx + ((i % 3) - 1) * 1.2, uz = hz + Math.floor(i / 3) * 1.2;
      u.pos.set(ux, rt.world.heightAt(ux, uz), uz); u.mesh?.position.copy(u.pos);
      u.target = null; u.atk = null; u.swing = null;
    });
  }
  // 下の折れ目に潜んだ夜の二人組は、夜明けに城へ引いた。
  for (const g of F.raidPatrols || []) {
    if (!g.ambush) continue;
    const c = g.anchor || g.igaHome; if (!c || c.z < APPROACH[2][1] - 1) continue;
    for (const u of [...g.units]) if (u.alive && !u.gone) igaOut(rt, u);
  }
}
// 山道の折れ目 APPROACH[idx] から来た道を下へ、組を二列で並べる（暗転の間だけ。兵は足さない）。
// 木戸を破る組を、本人の立つ所（a→b の二m）から上手へ六〜十八m に二列で並べる（暗転の中だけ）。上の道の伊賀衆（a→b の八割二分）より手前で止める。
function igaLeadRam(rt, a, b) {
  const g = rt.flags.ram;
  if (!g?.units) return;
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L;
  const live = g.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.isPlayer && u !== rt.player.u);
  if (!live.length) return;
  const top = Math.min(L * 0.6, 6 + Math.ceil(live.length / 2) * 1.3);
  live.forEach((u, i) => {
    const d = top - Math.floor(i / 2) * 1.3, side = i % 2 ? 0.8 : -0.8;
    const ux = a[0] + nx * d - nz * side, uz = a[1] + nz * d + nx * side;
    u.pos.set(ux, rt.world.heightAt(ux, uz), uz); u.mesh?.position.copy(u.pos);
    u.target = null; u.atk = null; u.swing = null; u.moveTo = null; if (u.vel) u.vel.x = u.vel.z = 0;
  });
  g.anchor = { x: a[0] + nx * top, z: a[1] + nz * top }; g.facing = Math.atan2(nx, nz); g._fitAt = 0;
}
function igaLineUp(rt, idx, groups) {
  const way = APPROACH.slice(0, idx + 1).reverse();
  const along = (d) => {
    let a = way[0];
    for (let k = 1; k < way.length; k++) {
      const b = way[k], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= len) { const t = d / len; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]]; }
      d -= len; a = b;
    }
    return [a[0], a[1], 1, 0];
  };
  let d = 3;
  for (const g of groups) {
    if (!g?.units) continue;
    const live = g.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.isPlayer && u !== rt.player.u);
    live.forEach((u, i) => {
      const [x0, z0, dx, dz] = along(d + Math.floor(i / 2) * 1.3), n = Math.hypot(dx, dz) || 1, side = (i % 2 ? 0.8 : -0.8);
      const ux = x0 - dz / n * side, uz = z0 + dx / n * side;
      u.pos.set(ux, rt.world.heightAt(ux, uz), uz); u.mesh?.position.copy(u.pos);
      u.target = null; u.atk = null; u.swing = null; u.moveTo = null; if (u.vel) u.vel.x = u.vel.z = 0;
    });
    d += Math.ceil(live.length / 2) * 1.3 + 2;
    const c = along(d - 2);
    g.order = 'hold'; g.anchor = { x: c[0], z: c[1] }; g.dest = null; g.path = null; g.onArrive = null; g._fitAt = 0;
  }
}
function igaB(rt) {
  const nightRoadWave = { t: 16, group: null, say: ['足軽', '山道に松明じゃ！　敵が下りて来るぞ！'] };
  const nightW0 = { t: 2, group: rt.flags.waveB[0], say: ['足軽', '長岡山の筒井陣に敵じゃ！　こちらにも来るぞ！'] };
  let nightFresh = 0, nightK0 = 0;
  return [
    // 帰りの道を歩く段を先に置く。休息が退却を止め、帰陣前に守備の失敗を数えない。
    igaMove({ noCheck: !IGA_IN_OFF, to: CAMP, r: 10, label: '包囲の陣', obj: '来た道を下り、麓の陣へ退け', guideAfter: 150, cutAfter: 18, cut: igaNightfallCamp, onArrive: igaReturnCampAllies }),   // 追い討ちとの戦いが途切れたら、長い下りを日暮れへ移す。斬り合いの間は待つ。
    rest({ dur: 4, banner: ['包囲を続けた夜', '麓の陣の口で、夜討ちを防げ'], fn: (rt) => {
      rt.objRemove('dp');
      rt.obj('main', '麓の陣の口で、夜討ちの伊賀衆を防げ', 'main');
      nightK0 = rt.stats.kills || 0;
      igaNight(rt);
      // 四十秒を待たず帰陣できた時も、昼の土塁から夜の陣へ射続けない。
      if (rt.flags.wallBow) { rt.flags.wallBow.holdFire = true; rt.flags.wallBow.fire = false; }
      // 11/6 fix61：昼の土橋の戦いで坂を追って来た組・追い討ちの組は、日暮れまでに城へ引き上げた（夜の場面替えの間に消す）。夜討ちの組だけが残る。
      const lentB = rt.flags.igaLentB ? rt.flags.waveB[0] : null;   // 12/25 段2 で寄せに回した西の谷の組は昼の兵と同じく消し、同じ所へ伏せ直す
      { const keep = new Set((rt.flags.waveB || []).filter((g) => g !== lentB)), me = rt.player.u.pos;
        for (const u of [...rt.army.units]) if (u.alive && !u.gone && u.team === 1 && !u.isStruct && !u.group?.civ && !keep.has(u.group) && u.pos.z > -45) {
          if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 18) igaOut(rt, u); else if (u.group && !u.group.retreatOnly) retireRaid(rt, [u.group]);
        } }
      igaBeginCastleRetreat(rt);
      if (lentB) { const ng = igaEnemy(rt, -34, 24, 11, '西の谷から寄せる伊賀衆', null, 11); for (const u of ng.units) u.noTarget = true; rt.flags.waveB[0] = ng; nightW0.group = ng; }
      // 11/18 iga-owner-1118e（act bot「11分で討ち取り3」）：下りの暗転で山道の伊賀衆（段2.5）と斬り合わなくなった分を、
      //   夜討ちの三つ目の寄せとして城の山道の麓から陣の口へ下ろす（昼の兵を消した後に立てるので実兵の枠は増やさない）
      if (nightRoadWave && !nightRoadWave.group) nightRoadWave.group = igaEnemy(rt, 0, 4, 10, '山道を下りて寄せる伊賀衆', null, 10);
      // 11/21 K467（描かずの数え：寄せを近づけても、陣の口の味方に先に削られ 10秒で本人30m 内9人→20秒で3人）：段1 と同じく、寄せて四十秒は崩れにくく。
      for (const g of [...(rt.flags.waveB || []), nightRoadWave.group]) if (g) { g.noRout = true; g.defMult = 2; rt.after(40, () => { g.noRout = false; g.defMult = 1; }); }
      // 11/6 fix1841：土橋で討ち減らされた後、陣の口に味方が二三人しか残らず、陣口に立つ本人がいても夜討ちに押し負けて負けた（NORENDER の流し）。
      // 包囲の陣は堀の本陣の控え（数百）を抱える。夜の番として控えの一組を本陣から陣の口へ歩かせる（湧かせず、陣の奥から来る）。
      igaGather(rt, rt.flags.nightWatch, { x: 0, z: 30 });
      // 12/05 18:50 UTC クラウド 伊賀の持ち主：歩いて帰陣した組は退く構え（後ろへ反る）のまま夜討ちを受けていた→陣の持ち場で北へ構え直す。
      for (const [key] of IGA_CAMP_HOMES) { const g = rt.flags[key]; if (g && g.order === 'retreat') { g.order = 'hold'; g.dest = null; g.facing = Math.PI; } }
      battleEvent(rt, EVENT_MESSENGER, CAMP, null, 0, true, '蒲生・堀・筒井の手が山の麓を囲んだ');
      for (const c of rt.flags.lines) c.push('A', 0.25);
    } }),
    // 11/15 クラウドわ：7分超えを詰める。包囲の夜は七十→五十秒（波は8秒・20秒のまま）。
    // 11/18 22:35 UTC 伊賀の持ち主（act bot 2221 二本：500秒前後で七分超え・包囲の夜が五十七秒）：五十→四十秒・波は8・16・22秒（寄せる兵の数は同じ）。
    // 22:55：林の二組は陣の口まで四十〜五十秒歩き、持ち場が七十五秒に延びた（POSLOG 2247）→波を2・7・16秒に。
    igaHold({ at: CAMP, dur: 40, r: 16, title: '包囲の夜', sub: '城から出た伊賀衆が、麓の陣へ切り込む', label: '陣の口', obj: '麓の陣の口で、城から出る伊賀衆を防げ',
      say: [['蒲生忠三郎', '包囲は続く。今夜も陣の口を守れ', 4]],
      waves: [
        nightW0,
        { t: 7, group: rt.flags.waveB[1], say: ['丹羽の組頭', '松明が消えた。合言葉で味方を確かめよ'] },
        nightRoadWave,
      ], more: () => {
        if (!K1225IGAN || nightFresh >= igaNightFreshMax(rt, nightK0)) return null;
        const room = igaRoom(rt); if (room < 3) return null;
        for (const [x, z] of [[48, 25], [-48, 50], [-34, 24], [40, 50]]) {
          if (seenSpot(rt, x, z) || rt.world.walkable?.(x, z) === false) continue;
          nightFresh++;
          return igaEnemy(rt, x, z, Math.min(6, room), x > 0 ? '東の林の伊賀衆' : '西の林の伊賀衆');
        }
        return null;
      }, moreLeft: () => K1225IGAN && nightFresh < igaNightFreshMax(rt, nightK0) && igaRoom(rt) >= 3, moreMax: 2, seekPlayer: K1224IGAS2, npNight: true, reward: '包囲の陣を夜討ちから守った', onEnd: (rt) => {
        retireRaid(rt, rt.flags.dp.cur.groups);
        battleEvent(rt, EVENT_UNIT_BREAK, CAMP, null, 1, true, '夜討ちの隊が、山へ退いた');
      } }),
  ];
}

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。南の木戸組には置かず、西の押さえと陣の者にだけ。百地丹波は討つ筋にしない・滝野は柏原城なので出さない。
// 総大将の織田信雄は伊勢地口から入り、比自山の前には出ない（docs/battle_refs/iga.md）。比自山を攻めたのは筒井・蒲生。
// 11/4 jin（AV7・AR4）：名のある将は馬上に。
// 11/6 fix61：筒井順慶は西の長岡山の陣（遠い囲みの備え）にいる。麓の陣の口の織田の組へ置くと、木瓜の旗の中で「わしに続け」と先頭に立っていた（一2・十4）。
// 11/6 fix4：蒲生は天正九年には忠三郎賦秀（氏郷と名乗るのは天正十二年から）。陣口の手に「蒲生忠三郎」として置き、名簿の氏郷は足さない（十4）。
iga.bushou = [];
// 城攻めの部品（siege_kit.js。battle.js が組み、毎コマ動かす）：南の木戸の左右の曲輪の柵を狭間に借り、
// 夜討ちから城兵が退くまで、柵の上の頭と銃口・閃光と白煙・矢を見せる（伊賀衆の鉄砲と弓）。兵・塀は足さない。
// 11/4 jin（BJ3・標準 二-7）：矢弾は本当に当たる（開けた所の味方は倒れ、自分にも弱く当たる。竹束・塀の陰は当たらない）。
iga.siegeKit = {
  plan: { x: SHU_SOUTH[0], z: SHU_SOUTH[1], rot: 0, W: 30, yokoya: false, moat: false, kirigishi: 0, umadashi: false, sakamogi: false, shiyori: false },
  build: { team: 1, gate: false, walls: false, bridge: false, heads: true, fire: { hurt: 0.4, near: 85, close: 14, base: .7, peak: 3.5, arrows: .45 } },
  borrow: { r: 34, flank: true },
  // 木戸が破れても土塁の守りは残る。包囲の夜に城兵が北へ退き始めたら、借りた狭間の射撃も止める。
  when: (rt) => { const F = rt.flags; return F.step >= 1 && F.step < 3 && !F.castleRetreatStarted && !F.ending && !rt.over; },
};
export { iga };

// 山城の高さ（kaito 10/3）：本物の山の比高に近づける。麓の陣は今まで通りの高さ、本丸のほうへ向かって高くなる（yamalift.js）
// 北端の外まで尾根を保ち、最後の木戸の直後に急な落差を作らない。
// 11/6 fix1841：麓の陣から土橋までの横の幅は実の約三分の一に縮めてある。高さだけ実の比高（約百五十）に近いと、坂が四十五度を超える崖になった（critic60）。横と同じ割合で高さも縮め、中腹の坂を三十度ほどに。
const LIFT = { x: 0, z: -425, tx: 0, tz: -80, w: 45, R: 110, rise: 62 };

let GRADED = null;
let BRIDGE_Y = 0;
let APPROACH_Y = null;
// 山腹と道が同じ高さを使う。曲輪の加工前に決め、互いの高さを呼び合わない。
function approachLevels() {
  if (APPROACH_Y) return APPROACH_Y;
  const lengths = [0];
  for (let i = 1; i < APPROACH.length; i++) lengths[i] = lengths[i - 1] + Math.hypot(APPROACH[i][0] - APPROACH[i - 1][0], APPROACH[i][1] - APPROACH[i - 1][1]);
  const start = baseTerrain(CAMP.x, CAMP.z), top = baseTerrain(SHU.x, SHU.z) + yamaLift(SHU.x, SHU.z, LIFT) + 5;
  APPROACH_Y = lengths.map(d => start + (top - start) * d / lengths[lengths.length - 1]);
  BRIDGE_Y = APPROACH_Y[APPROACH.findIndex(p => p[0] === 0 && p[1] === -48)];
  // 平らな土橋の始まりまで、道の長さに合わせて登る。最後の折れ目に登りを集中させない。
  const entry = APPROACH.findIndex(p => p[1] === -42);
  for (let i = 0; i < entry; i++) APPROACH_Y[i] = start + (BRIDGE_Y - start) * lengths[i] / lengths[entry];
  for (let i = 0; i < APPROACH.length; i++) if (APPROACH[i][1] >= -54 && APPROACH[i][1] <= -42) APPROACH_Y[i] = BRIDGE_Y;
  return APPROACH_Y;
}
// 道の高さは準備時に一度だけ決める。曲輪の口では床と同じ高さにし、
// 麓から木戸までは九十九折りの道の長さで均等に登る。堀の中央は土橋になる。
function prepareRoadHeights() {
  const level = id => HIJIYAMA_PLAN.kuruwa.find(k => k.id === id).level(castleTerrain);
  const shu = level('shu');
  const approachY = approachLevels();
  const rows = [
    [APPROACH, approachY],
    [RIDGE, RIDGE_LEVELS.map((id, i) => id ? level(id) : heightRaw(RIDGE[i][0], RIDGE[i][1]))],
    [EAST, [shu, shu, shu, level('higashi'), level('higashi')]],
  ];
  const segments = [];
  for (const [pts, ys] of rows) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    segments.push({ x: a[0], z: a[1], dx, dz, l2: dx * dx + dz * dz, y: ys[i - 1], dy: ys[i] - ys[i - 1] });
  }
  return segments;
}
// 麓の折れ目は前後一割だけ勾配を緩める。曲がる所で上下の道が作る
// 急な横勾配を抑え、粗い地面の補間でも次の一歩を切岸と判定させない。
// 中ほどは一定勾配。兵の道探しと視点も、描く土と同じ高さを使う。
function igaRoadHeight(s, t) {
  if (s.z > -42 && s.z <= 12) t = t < 0.1 ? t * t / 0.18
    : t > 0.9 ? 1 - (1 - t) * (1 - t) / 0.18 : (t - 0.05) / 0.9;
  return s.y + s.dy * t;
}
// 12/30 21 UTC クラウドせ（K1756-73 伊賀「土橋が坂か橋か分からない」）：南の堀切（castles/hijiyama.js の
//   hori z=-48・x 8〜34 の左右）は、下の土橋の平場（左右二十四m のすり付け）に埋められ、z=-48 の横一列が
//   x −32〜32 で 81.8〜82.0 の平らな板だった。土橋の幅十六m は残し、その外だけ堀の底を土橋の二・六m 下まで掘り戻す。
//   見える地面と兵の足もと（heightAt）は同じ一か所。?k1230dob=0 で前。
const K1230DOB = !/[?&]k1230dob=0(&|$)/.test(globalThis.location?.search || '');
function height(x, z) {
  const y = heightRoad(x, z);
  if (!K1230DOB) return y;
  const ax = Math.abs(x), dz = Math.abs(z + 48);
  if (dz >= 3.4 || ax <= 8 || ax >= 36) return y;
  // 底は幅二m・肩は三・四m。土橋の脇は一・五m で立ち上がり、外の端は三十二〜三十六m で山肌へ戻す。
  const zT = Math.max(0, Math.min(1, (3.4 - dz) / 2.4)), xT = Math.max(0, Math.min(1, (ax - 8) / 1.5, (36 - ax) / 4));
  const k = zT * zT * (3 - 2 * zT) * xT * xT * (3 - 2 * xT);
  return y - k * Math.max(0, y - (BRIDGE_Y - 2.6));
}
function heightRoad(x, z) {
  if (!GRADED) GRADED = prepareRoadHeights();
  const h = heightRaw(x, z);
  // 道の外側を広くなじませる処理は、麓の小屋の下まで山を盛らない。
  // 最初の折れ目は十二メートルより北。道の高さは保ち、南の陣へ八メートルで戻す。
  if (z >= APPROACH[0][1] + 8) return h;
  // 土橋の横は幅十六メートルの平場。両脇は二十四メートルかけて山肌へ戻す。
  // 南は半メートルで道へ戻す。三メートル先の上り道まで土橋の高さにすると、
  // 最後の折り返しに歩けない盛り上がりができる。北のすり付けは八メートル。
  const bridgeT = Math.max(0, 1 - Math.max((-54 - z) / 8, (z + 42) / 0.5, 0));
  // 平場は土橋の周りだけ。左右二十四メートルの折り返しを同じ高さへ引き上げない。
  const bridgeSide = Math.max(0, Math.min(1, (24 - Math.abs(x)) / 16));
  const bridgeBlend = bridgeT * bridgeT * (3 - 2 * bridgeT) * bridgeSide * bridgeSide * (3 - 2 * bridgeSide);
  // 最後の折れ目で法面の幅を急に替えると、同じ山肌が南北の境で裂ける。
  // 土橋の前後十二メートルで幅をつなぎ、踏み面と土橋の高さは保つ。
  const slopeT = Math.max(0, Math.min(1, (z + 54) / 12));
  const slopeFade = 3.5 + 14.5 * slopeT * slopeT * (3 - 2 * slopeT);
  const half = 2.8 + 5.2 * bridgeBlend, fade = slopeFade * (1 - bridgeBlend) + 24 * bridgeBlend;
  const edge = half + fade;
  let best = edge, second = edge, roadY = h, nearestY = h, weight = 0, sumY = 0;
  for (const s of GRADED) {
    const t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l2));
    const d = Math.hypot(x - s.x - s.dx * t, z - s.z - s.dz * t);
    if (d < edge) {
      // 隣り合う折り返しを距離で混ぜる。最短の一本へ瞬時に切り替えると、
      // 等距離の境目に数十メートルの段差ができ、兵が壁を歩いてしまう。
      const rim = 1 - d / edge, w = rim * rim / (0.01 + d * d * d * d);
      const y = igaRoadHeight(s, t);
      weight += w; sumY += y * w;
      if (d < best) { second = best; best = d; nearestY = y; }
      else second = Math.min(second, d);
    }
  }
  if (weight > 0) roadY = sumY / weight;
  // 幅五・六メートルの踏み面は、その道の高さを使う。隣の上段を混ぜると横にも急傾斜になる。
  // 道の外だけ一メートルかけて元の混ぜ方へ戻し、切岸の境をつなぐ。
  // 折り返しの先端では上下の道幅が重なる。等距離の境の六十センチだけ
  // 平均へ戻し、道の中心まで上段の高さを混ぜて歩けない勾配を作らない。
  const benchT = Math.max(0, Math.min(1, 3.8 - best, (second - best) / 0.6));
  // 土橋の前後でも道の踏み面を優先し、広い平場で上り坂を押しつぶさない。
  roadY += (nearestY - roadY) * benchT * benchT * (3 - 2 * benchT);
  // 踏み面を決めてから土橋を重ねる。逆順だと隣の坂の高さへ戻り、
  // 平らなはずの土橋に傾きと段差が残る。
  best += (Math.abs(x) - best) * bridgeBlend;
  roadY += (BRIDGE_Y - roadY) * bridgeBlend;
  if (best >= edge) return h;
  const t = Math.min(1, (edge - best) / fade), blend = t * t * (3 - 2 * t);
  const campT = Math.max(0, Math.min(1, (APPROACH[0][1] + 8 - z) / 8));
  return h + (roadY - h) * blend * campT * campT * (3 - 2 * campT);
}

// 空城を調べた後は曲輪で締める。退いた城兵との追加戦は置かない。
