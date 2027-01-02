// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { litWood } from './lit_wood.js';
const F64TAG = !(typeof location !== 'undefined' && /[?&]f64tag=0(&|$)/.test(location.search));   // 12/19 F64 → 12/25 既定で入（?f64tag=0 で前）
import { rosterPlan, rosterBuild } from './jinkei_roster.js';
// 雑賀攻め・小雑賀川。史料の芯は信長公記巻十「雑賀御陣之事」。
// 渡河 → 高岸と鉄砲に阻まれる → 東岸へ引く → 川を限って対陣。
// 桶・杭、局地の回り込み、秒数と人数は遊びの補完。川岸の寸法は旧配置を回転。
import { aheadOf, inStage } from './scene_beats.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nobori, hut, yagura, village, solidRect, solidSeg, castleBoardFence, dorui,
  makeSimpleBatch, finalizeSimpleBatch, paintGeo, campfire } from './props.js';
import { S as SETTINGS } from './settings.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { sightUnit } from './battle_sight.js';
import { addTaba } from './taketaba.js';
import { scriptedShotBlocked } from './projectile_cover.js';
import { drawGroundAt } from './render_camera.js';
import { enemyGroup, allyGroup, wallLine } from './bhelp.js';
import { dress, customFlag } from './b_inabayama.js';
import { camp } from './b_mid.js';
import { makeGunSmoke } from './b_tennoji.js';
import { rockShape } from './rock_shape.js';
import { NAMED_GEAR } from './named_gear.js';
import { place as placeSaikaBushou } from './saika/bushou.js';   // 浜手の三将と雑賀の顔（孫一・土橋）の持ち場
import * as TEPPO_SHU from './saika/teppo_shu.js';   // K122：柵の内の鉄砲衆の多さを、幟・一斉射の火と白煙・篝火・鳥で（人の形は足さない）
import { install as installMono } from './saika/mono.js';   // 0〜2分：川べりの物見と、川上から渡る小組
import { install as installMago } from './saika/magoichi.js';   // 渡河の中：孫一の手、高岸を下る（この戦の一番の場面）
import { install as installTsutsumi } from './saika/tsutsumi.js';
import { seenSpot } from './spawn_sight.js';   // 対陣の中：川下の堤の鉄砲陣
import { install as installYoin, YOIN_SEC } from './saika/yoin.js';   // 和議の後の余韻（最後の30秒）
import { jikanHold, jikanOn } from './k780_jikan.js';   // 12/23 18:00 続きの段の後は余韻の前に逆寄せ
import { KACCHU } from './kacchu_data.js';
import { sendOrder } from './denrei.js';
import { timeslipField } from './timeslip_field.js';
import { battleEvent, EVENT_RETREAT, EVENT_MESSENGER } from './battle_events.js';
import { goalsTick } from './hud_goals.js';
import { nakaFind } from './naka.js';
import { VIEW } from './viewport.js';
import { isTouch as SAIKA_TOUCH } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { MEM_BUDGET } from './device_tier.js';   // 11/28 K564 記憶の予算   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { isEn, addEn } from './i18n.js';
import { SK, SA_HALF, SA_SEG, SA_LIM, SA_AREA } from './saika/wide.js';   // 12/09 クラウドわ K834
// K516 英語版：英語の時だけ雑賀の字の表を読む（日本語の時は読まない）。クラウド 雑賀の持ち主 11/21
if (isEn()) import('./i18n_saika.js').then((m) => addEn(m.default)).catch(() => {});
// 指図の字幕・掛け声の札だけを黙らせた画面係の包み。戦の組み立ての中で作ると、包みの手が組み立ての場（rt＝戦）を抱え、
//   画面係の聞き手を通して閉じた戦が丸ごと記憶に残った（11/17 記憶の測り）。外で作る
const quietSay = () => false, quietBark = () => {};
function quietHud(hud) {
  return new Proxy(hud, { get(target, key, receiver) {
    return key === 'say' ? quietSay : key === 'bark' ? quietBark : Reflect.get(target, key, receiver);
  } });
}

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。本人が深手の時と、定義が門・櫓へ向けた組は外す。共通の兵の考えは触らない。
// 12/19 07:30 UTC クラウド 雑賀の持ち主（重さ・K564）：携帯の兵の上限の間引き（update から出した。中身は同じ）。
//   進軍の序（march_prologue.js）の間は def.update が止まり、携帯の見なし（描かず）で序の百秒あまり生きた兵が 329〜344（上限 250）のままだった。
//   序の間も半秒ごとに同じ間引きを回す（setup の saikaProCap・?k1219pro=0 で前）
const EGUIDE10 = !/[?&]k1219eg=0/.test(globalThis.location?.search || '');   // 和議の段で使者と並ぶ本人の道の点を十m 内で送る（下の egR・?k1219eg=0 で前）
const K1219RC = !/[?&]k1219rc=0/.test(globalThis.location?.search || '');   // 東岸の味方の備が後陣の陣幕の縁で重なれば幕の西に渦で置く（下の _saikaRcT・?k1219rc=0 で前）
const K1220RV = !/[?&]k1220rv=0/.test(globalThis.location?.search || '');   // 和議の段に川の中・西で止まる東岸の布陣の塊を渡った口の道で東岸へ退かせる（下の _rvAt・?k1220rv=0 で前）
const SQSPIRAL = !/[?&]k1219sq=0/.test(globalThis.location?.search || '');   // 柵の後ろの組の画面の内の重なりも渦の形に散らす（下の _saikaSqSt・?k1219sq=0 で前）
// 01/02 クラウド 雑賀の持ち主：佐久間信盛（山手の大将）は旗本が厚みの間引きで消え独り（組 1 人）になると、共通の K468（army_think.js の独りの将は近くの八人より多い味方の隊の後ろへ）で
//   開戦前から前の隊に付いて東岸の陣（x 100）を離れ、川を渡って西岸 (-24,-35) で棒立ちになっていた（描かずの跡 0102）。陣の組だけ noLone で陣に留める（?k0102lc=0 で前）
const K0102LC = !/[?&]k0102lc=0/.test(globalThis.location?.search || '');
const S5TNP = !/[?&]k1219s5=0/.test(globalThis.location?.search || '');
// 12/20 04:50 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_stepkills act：渡河の段 215〜298秒で本人の討2・孫一の手十七人の八割を堀の先手と杭の組が五十秒で先に討ち切った）：
//   渡河の段も本人が西岸へ着いた後は、本人の十二m 内の敵の徒を本人でない者からの傷三割に（下の S5TNP の輪・数と強さ・本人の刃は同じ・?k1220c2=0 で前）
const SWMOVE = !/[?&]k1220sw=0/.test(globalThis.location?.search || '');   // 川上・川下の寄せの、柵の向こうへ歩く先を握って立つ兵を仲間の斬り合いへ（下の _sWall・?k1220sw=0 で前）
const K1223GUN = !/[?&]k1223gun=0/.test(globalThis.location?.search || '');   // 渡河の段の孫一の手の鉄砲衆を法尻の道で味方に先に討たせない（下の farBladeT）
const K1223NSF = !/[?&]k1223nsf=0/.test(globalThis.location?.search || '');   // 本人に当たる筋書きの組を眠らせず（noSleepFar）・寄せの組は上限 150 を越えても出す（capKeep・下の F.raiders・?k1223nsf=0 で前）
// K1454（12/24 テスターC「杭の輪が3分の1で止まる」）：十六人の組のうち十一人が、共通の割合（bhelp.js の mixList・雑賀攻めは鉄砲が多い）で鉄砲に替わり、
//   四十〜七十m 先の雑賀衆を狙って立ち止まるので縄まで来ず、引くのは足軽の一人か本人だけだった。縄を引く組は替えない（keep・人数は同じ）。?try=1 の裏・?k1454=0 で前
const K1454 = !(globalThis.__k71off ? globalThis.__k71off('k1454') : true);
const K1224WK = !/[?&]k1224wk=0/.test(globalThis.location?.search || '');   // 杭を外す先手の組を間引き（saikaMemCap）で二人へ削らない（下の F.workers・?k1224wk=0 で前）
const K1224HR = !/[?&]k1224hr=0/.test(globalThis.location?.search || '');   // 竹束の段の川上・川下の寄せを、本人に届く前に崩れさせない（下の bankHoldNR・?k1224hr=0 で前）
const K1226KR = !/[?&]k1226kr=0/.test(globalThis.location?.search || '');   // 杭の段の寄せ（川べりの雑賀衆・川上下 ±34 の組）を間引き（saikaMemCap）で二人へ削らない（下の F.skirmish・?k1226kr=0 で前）
const K1226KF = !/[?&]k1226kf=0/.test(globalThis.location?.search || '');   // 杭の段、本人を的にした寄せの組は本人の十二m 内なら手前の味方より本人へ打ち込む（共通の focusMeFirst・下の tickRaiders・?k1226kf=0 で前）
const K1226KY = !/[?&]k1226ky=0/.test(globalThis.location?.search || '');   // 杭の段、本人を的にした寄せの組は本人でない者の傷を三割五分に（共通の takeNonPlayer・長篠城・杭瀬川と同じ・下の tickRaiders・?k1226ky=0 で前）
const K1226BG = !/[?&]k1226bg=0/.test(globalThis.location?.search || '');   // bot だけ：杭の段、作業場へ歩く間も本人の五m 内の寄せは払う（下の saika.botBrain・?k1226bg=0 で前）
const K1224RK = !/[?&]k1224rk=0/.test(globalThis.location?.search || '');   // 柵を守る雑賀衆を間引き（saikaMemCap）で四人へ削らない（下の F.reserve・?k1224rk=0 で前）
const K1224AO = !/[?&]k1224ao=0/.test(globalThis.location?.search || '');   // 川岸の寄せの組（F.raiders）を全戦共通の全力の寄せ（all_out.js frontSpread）に使わせない（下の saika.allOutSkip・?k1224ao=0 で前）
const K1224PFR = !/[?&]k1224pfr=0/.test(globalThis.location?.search || '');   // 杭の段の控え四組（bankRelief）だけ足並み待ち（marchPace）を外して駆けて寄せる（K1224PF を狭めた・下の sendRaider・?k1224pfr=0 で前）
const K1224TN = !/[?&]k1224tn=0/.test(globalThis.location?.search || '');   // 杭の段の寄せを本人の二十五m 内から味方の刃三割に（本人の組が十二〜二十五m で先に討ち尽くす根・下の tnpIn・?k1224tn=0 で前）
const K1225BF = !/[?&]k1225bf=0/.test(globalThis.location?.search || '');   // 西岸の竹矢来の竹を六角・結び縄六つ割りに（三角 -29%・下の bambooPostF・?k1225bf=0 で前）
const K1225SQ = !/[?&]k1225sq=0/.test(globalThis.location?.search || '');   // 渡河・退きの段、本人の組の兵が柵越しの的を握って六秒立てば的を外して本人の脇へ（下の SQ_WALL・?k1225sq=0 で前）
const K1226SQ = !/[?&]k1226sq=0/.test(globalThis.location?.search || '');   // 上の K1225SQ で外した後四秒、柵越しの的を握り直したらまた外す（下の S.hold・?k1226sq=0 で前）
const K1227VG = !/[?&]k1227vg=0/.test(globalThis.location?.search || '');   // 川上の先駆けは本人の二十四m 内に来るまで道の味方と斬り合わず駆ける（下の tickRaiders・?k1227vg=0 で前）
const K1227UP = !/[?&]k1227up=0/.test(globalThis.location?.search || '');   // 退き・竹束の段（step 3・4）に本人の命が六割あれば、川上の寄せ（−100 の組）だけ先に放つ（下の tickRaiders・?k1227up=0 で前）
const K1227ST = !/[?&]k1227st=0/.test(globalThis.location?.search || '');   // ±46 の寄せ際で待つ二組の兵を要へ寄せ、本人でない的を捨てさせる（下の tickRaiders・?k1227st=0 で前）
// 01/02 立身 K1985-saika3：公記「乗渡し」「岸高く候て馬もあからす」。堀の先手の足軽三人を騎馬武者三騎に置き換え、渡って高岸の下で馬が止まり、退く（人数は同じ・?k0102kb=0 で前）
const K0102KB = !/[?&]k0102kb=0(&|$)/.test(globalThis.location?.search || '');
const K1226TK = !/[?&]k1226tk=0/.test(globalThis.location?.search || '');   // 退きの段の追手：柵を守る雑賀衆のうち八人までを、画面に映らない時だけ柵の内から柵の外（高岸の上）へ移し、四十五秒の後は映らない時に柵の内へ戻す（下の retreat・?k1226tk=0 で前）
const K1226TB = !/[?&]k1226tb=0/.test(globalThis.location?.search || '');   // 東岸の四つの竹束の節の蓋を描かず内の竹の側を六角に（一束 8936→約6700 三角・下の bankTabaGeo・?k1226tb=0 で前）
const SQ_WALL = new WeakMap();   // 本人の組の兵ごとの、柵越しに立ち始めた所と時（u に字を足さない）
const K1225BC = !/[?&]k1225bc=0/.test(globalThis.location?.search || '');   // 西岸の竹矢来を七十m ほどの塊に分け、画面の外を描かない（下の bankStep・?k1225bc=0 で前）
const C2TNP = !/[?&]k1220c2=0/.test(globalThis.location?.search || '');   // 竹束と堤の段の本人の十二m 内の敵を味方が先に討たない（下の farBladeT・?k1219s5=0 で前）
function saikaMemCap(rt, dt) {
  const capN = MEM_BUDGET.real || 250;
  if (SAIKA_TOUCH && capN && rt.player?.u && (rt.flags._capT = (rt.flags._capT || 0) - dt) <= 0) {
    rt.flags._capT = 3;
    let over = -capN; for (let _k0 = 0, _a0 = rt.army.units, u; _k0 < _a0.length && ((u = _a0[_k0]), true); _k0++) if (u.alive && !u.gone && u.type !== 'porter') over++;
    if (over > 0) {
      const me = rt.player.u.pos, cam = rt.camera?.position;
      const farR = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
      // 12/05 18:40 UTC クラウド 雑賀の持ち主（K582・描かずの跡 _saika_kuitrace.mjs chu）：④の寄せ（±100 の二組・各十五人）と控えに付けた「消さない印」（keepReal）を
      //   この間引きが見ておらず、持ち場で待つ間に各四人へ削られ、寄せる途中で崩れて④の「川上・川下から雑賀衆が寄せる」で敵が一人も来なかった（248〜312秒 本人の三十m 内の敵0）。印の付いた兵は外さない
      const keep = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.keepReal || u.type === 'busho';
      const gs = [];
      for (let _k1 = 0, _a1 = rt.army.groups, g; _k1 < _a1.length && ((g = _a1[_k1]), true); _k1++) {
        if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
        const us = g.units.filter((u) => u.alive && !u.gone);
        //   雑賀の野は狭く、多くの組が百m 内に居る＝狙いの無い（誰も的を持たない）後ろの組は七十m 外から外す。百m 外は四人・三百m 外は三人まで（記憶3GB は一人少なく）
        const idle = !us.some((u) => u.target && u.target.alive);
        const lo = (us.every((u) => farR(u.pos, 300)) ? 3 : us.every((u) => farR(u.pos, 100)) ? 4 : 6) - (capN <= 180 ? 1 : 0);
        if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !farR(u.pos, idle ? 70 : 100))) continue;
        const c = g.center ? g.center() : us[0].pos;
        gs.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
      }
      gs.sort((a, b) => b.d - a.d);
      for (const { us, lo } of gs) {
        if (over <= 0) break;
        const cut = us.filter((u) => !keep(u)).reverse();
        for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
      }
      if (over > 0) for (let _k2 = 0, _a2 = rt.army.groups, g; _k2 < _a2.length && ((g = _a2[_k2]), true); _k2++) {
        if (over <= 0) break;
        if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
        for (let _k3 = 0, _a3 = g.units, u; _k3 < _a3.length && ((u = _a3[_k3]), true); _k3++) {
          if (over <= 0) break;
          if (!u.alive || u.gone || keep(u) || !farR(u.pos, 150)) continue;
          try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
        }
      }
      // 11/29 10:40 UTC クラウド 雑賀の持ち主（K564）：?mem=4 の描かずの数えで 30〜390秒に 219〜228人（予算205）。持ち場で待つ組はもう四人まで外し済みで、
      //   残りは百m 外を歩く（move・attack の）後備えと、百m 外で待つ四人の組だった。まだ越える時だけ、本人とカメラから百m 外・斬り合いも狙いも無い組を、
      //   歩いていても三人（記憶3GB は二人）まで外す。名のある将・旗持ち・馬・本人の組・前線は減らさない
      if (over > 0) {
        const gs2 = [];
        for (let _k4 = 0, _a4 = rt.army.groups, g; _k4 < _a4.length && ((g = _a4[_k4]), true); _k4++) {
          if (g.isPlayerSquad || g.routed || g.civ || !g.units || !['hold', 'move', 'attack'].includes(g.order)) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          const lo = capN <= 180 ? 2 : 3;
          if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive) || !farR(u.pos, 100))) continue;
          const c = g.center ? g.center() : us[0].pos;
          gs2.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
        }
        gs2.sort((a, b) => b.d - a.d);
        for (const { us, lo } of gs2) {
          if (over <= 0) break;
          const cut = us.filter((u) => !keep(u)).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
    }
  }
}

function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  if (!P?.alive) return;
  const weak = P.hp < P.maxHp * 0.4;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.noHunt) continue;
    const mine = g.focus === P;
    if (g.focus && !mine) continue;
    if (g.routed || weak || g.order !== 'attack' || g.isPlayerSquad) { if (mine) g.focus = null; continue; }
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (!mine && d < 30) g.focus = P;
    else if (mine && d > 45) g.focus = null;
  }
  // 12/05 03:30 UTC クラウド 雑賀の持ち主（携帯の act bot 0322「23人を無傷で討った・歯ごたえがない」受けた傷0・突き42/当たり42）：
  //   本人が斬る敵は本人の三〜四歩内で味方と斬り合っていて本人を見ず、寄った侍も振りかぶる前の軽いよろけが途切れない。
  //   鴫野・八尾若江と同じ形で、①本人の脇・背の近い二人を本人へ振り向かせ ②本人を狙う者の軽いよろけを一秒に一度解いて向き直らせる。
  //   兵の数・強さ・押し合いは変えない。本人の命が六割半を切ったら止める（和議の段と終わりも止める）
  if (P.hp >= P.maxHp * 0.65 && !F.ending && rt.phase !== 'parley') sk5Turn(rt, P);
}
function sk5Turn(rt, P) {
  const A = rt.army, now = A.time;
  let a = null, ad = 99, b = null, bd = 99;
  const sh = Math.sin(P.heading || 0), ch = Math.cos(P.heading || 0);
  for (let i = 0, us = A.units, u; i < us.length && ((u = us[i]), true); i++) {
    if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || u.downed || u.dying || u.mounted || u.invuln || u.noTarget) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d0 = dx * dx + dz * dz;
    if (d0 > 16) continue;
    if (u.target === P) {
      // ② 本人を狙う者：振りかぶる前の軽いよろけ（〇・六秒まで）を一秒に一度解く。重い一撃・膝つき・転び・受け流しは解かない
      if (u.poiseVsP && !u.atk && !u.swing && u.stagger > 0 && u.stagger <= 0.6 && d0 <= 9 && !(u._sk5T > now)) {
        const h = u.hit;
        if (!(h && (h.heavy || h.kind === 'kneel' || h.tumble || h.res === 'block'))) { u._sk5T = now + 1; u.stagger = 0; u.heading = Math.atan2(-dx, -dz); u.aiT = 0; }
      }
      continue;
    }
    if (u.atk || u.type === 'gun' || u.type === 'bow' || !u.target || !u.target.alive || u.target.team !== P.team || u.group?.routed || u.group?.ambush) continue;
    const side = (sh * dx + ch * dz) < 0.3 * Math.sqrt(d0);
    if (d0 >= (side ? 16 : 9)) continue;
    const d = d0 - (u.type === 'samurai' ? 2 : 0) - (side ? 8 : 0);
    if (d < ad) { b = a; bd = ad; a = u; ad = d; } else if (d < bd) { b = u; bd = d; }
  }
  // ① 味方と斬り合う近い二人を本人へ（侍・脇と背を先に）。軽い突きで振りを止めない（poiseVsP）
  for (const u of [a, b]) if (u && !A.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; u.poiseVsP = true; }
}
const WEST = -Math.PI / 2, EAST = Math.PI / 2;
// 北（川上・負の奥行き）から南（川下・正の奥行き）へ並べる。
// 水の波は点列の順に流れる。岸・浅瀬の位置は保ち、下知の川上・川下とそろえる。
// 和歌浦へ至る川筋を手掛かりにした復元で、当日の潮による逆流までは再現しない。
// https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0604_kinokawa/0604_kinokawa_01.html
// 高では遠景の地面（奥行き±330）より先まで水面をつなぐ。
// ±240で止めると、その先は共通の遠景が掘る川床だけになってしまう。
// 元の両端の傾きを延ばし、戦列・渡り口の川筋と幅・深さは保つ。
// 市公開のガイド二頁が示す南下して和歌浦へ注ぐ川の、景観としての補完。
// https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
const RIVER_REACH = SETTINGS.quality === 'high' ? 340 : 240;
const RIVER = [[-24 + (RIVER_REACH - 100) * 6 / 140, -RIVER_REACH],
  [-24, -100], [-20, 0], [-18, 100], [-18 - (RIVER_REACH - 100) * 4 / 140, RIVER_REACH]];
// 岸の植生と湿った土にも同じ川筋を使う。川下を直線で延ばして陸へずらさない。
function riverCenter(z) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1];
    if (z >= a[1] && z <= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
  }
  return z < RIVER[0][1] ? RIVER[0][0] : RIVER[RIVER.length - 1][0];
}
const BANK = -44;
// 川上の杭から外す（10/30 採点：杭抜き組が遠くて小さい）。持ち場の正面の川べりで組が縄を引く。
const STAKES = [{ x: -21, z: -18 }, { x: -20, z: 0 }, { x: -19, z: 18 }];
// 11/5 fixc1732（一6・十4）：川べりの杭の組と東岸の鉄砲衆は堀秀政の手。織田の黄の木瓜の幟でなく、堀の三つ盛亀甲を背に差す。
const ODA = { flag: 'hori' };
// 本の足軽の赤茶の陣笠と黒漆の胴。色だけを替え、形と材質は共有する。
const SAIKA = { armor: 0x2a2622, lace: 0x4a3a2a, hat: 'jingasa', hatColor: 0x713a30, flag: 'yatagarasu' };
// 雑賀の地侍の足軽は笠を被らず、額に鉄の鉢金を当てた鉢巻の者も混じる（10/30 採点：具足と鉢金の本物らしさ）。
// 01/02 立身 K1985-saika5：公記は、山手の道案内に根来の杉之坊と雑賀の三緘衆が立ったと記す。先手の脇の鉄砲十二人の前の四人を、根来の地侍二人（白い鉢巻・白っぽい糸の胴）と三緘の衆二人（黒い鉢巻・赤茶の糸）に替える。
//   撃つ役・人数・持ち場は同じ。味方なので堀の指物を差す。根来は僧兵の形（sohei）を試したが、近くで具足も無い黒い体に見えたので、地侍の具足姿にする（?k0102ng=0 で前）
const K0102NG = !/[?&]k0102ng=0(&|$)/.test(globalThis.location?.search || '');
const ANNAI = [{ type: 'gun', n: 2, o: { armor: 0x3a342c, lace: 0xcfc7b4, hat: 'hachimaki', hachi: 0xe4ddcb } },
  { type: 'gun', n: 2, o: { armor: 0x2a2622, lace: 0x5a3a26, hat: 'hachimaki', hachi: 0x3b3a36 } }];
const SAIKA_HACHI = { hat: 'hachimaki', hachi: 0x3b3a36, lace: 0x5a3a26 };
// 急坂は x=-36 付近。待つ印を法面に掛けず、川を渡った先の低い足場へ置く。
const SHORE = { x: -31, z: 0 }, BACK = { x: 12, z: 0 };
const EAST_MOUTH = { x: -16, z: 0 }, WEST_MOUTH = { x: -30, z: 0 };
const REAR = { x: 58, z: 0 };
const COVER = { x: 9, z: 3 };
const COVER_TURNS = [{ x: 5, z: 6 }, { x: 9, z: 6 }, { x: 5, z: -6 }, { x: 9, z: -6 }];
// 西から竹束の陰へ入る時は、四束の端を回る。束を抜ける直線へ案内しない。
function coverApproach(p) {
  // 11/8 関所：束の列（x 6.8〜7.2）より東にいれば、もう陰の中。端を回らせない（x 8 で z の正負が替わるたび南北の端へ往復し、止まったまま負けた）
  if (p.x >= 7.6) return null;
  return COVER_TURNS[(p.z < 0 ? 2 : 0) + (Math.abs(p.z) < 5 ? 0 : 1)];
}
const REPORT_FROM = { x: 120, z: 32 };
const SIGNAL_FROM = { x: 72, z: 0 };
const NO_HOSTS = [];
// 小雑賀川当日の陣羽織は確認できない。堀は羽織なしの控えめな復元とし、
// 立物・家紋は共通表を使う。戦の開始前に一度だけ作り、近景と遠景で共用する。
const SAIKA_KACCHU = {
  // 岐阜県博物館館報第二号（昭和五十三年度）、出品一覧三十三：
  // 住吉神社蔵「金小札浅葱糸威胴丸」（伝堀秀政所用・堀家伝来）。
  // https://www.gifu-kenpaku.jp/wp-content/uploads/2022/09/岐阜県博物館_館報第2号_昭和53年度（1979）.pdf
  // 雑賀での着用は未確認。伝来品を手掛かりに、既存の毛引威の形で補う。
  // 兜まで金色にはせず、鉢と立物は従来の控えめな復元を保つ。
  '堀秀政': { ...KACCHU['堀秀政'], armor: 0xb99a4d, lace: 0x67a6ad,
    odo: 0x67a6ad, doStyle: 'kebiki', doKebiki: true, goldKozane: true, domaru: true, haori: 0, shikoroStyle: 'kebiki',
    shinobi: 0x67a6ad, shikoroHishinui: 0x67a6ad, shikoroMimiito: 0x67a6ad,
    kusazuriHishinui: 0x67a6ad, takahimo: 0x67a6ad, wakiita: true, kurijime: 0x67a6ad,
    sodeMimiito: 0x67a6ad, sodeLining: 0x493026, kusazuriMimiito: 0x67a6ad, momonariHagi: true },
};
// 雑賀の任務・手ほどき・声を一つの縦の欄へ収める。
// 元の右上の座標を持ち越さず、小地図と川岸の行き先を空ける。
function installSaikaNotices(rt) {
  const root = rt.hud.root, dispose = rt.dispose;
  // 待機専用の描画は smallTaskAreas を通らない。雑賀だけ足元の小印へそろえる。
  // 守りの広さと到着判定はそのままにし、応戦中も白い大輪へ戻さない。
  const waitFrame = rt.hud.drawWaitFrame;
  const smallWaitFrame = function (g, battle, pos, radius) {
    return battle === rt ? this.drawTargetFootRing(g, battle, pos, .65)
      : waitFrame.call(this, g, battle, pos, radius);
  };
  rt.hud.drawWaitFrame = smallWaitFrame;
  const style = document.createElement('style');
  style.textContent = `
/* 長押しの釦が出ても、場所・残り時間・護衛の下知を消さない。 */
html body #hud.saika-notices.working #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand):not([hidden]):not(.notice-muted) {
 display:block !important; order:-2;
}
html body #hud.saika-notices.working #prompt button[data-work]::after {
 content:'この札を押し続ける'; grid-column:1 / -1;
 font-size:max(13px, calc(13px * var(--text-scale, 1))); line-height:1.5;
}
/* 操作札を先頭に保つ。長い護衛の説明で押す所が欄の外へ追い出されない。 */
html body #hud.saika-notices.working #prompt.work-action:not([hidden]) {
 order:-3; top:0 !important;
}
/* 長押し中は操作札に名前と割合が出る。任務は護衛の下知と補足を残す。 */
html:root body #hud.saika-notices.working #battle-notices #objectives#objectives:not(.expand) #obj-list li.cur .obj-now {
 font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
}
/* 向きを変える手ほどきの間も、戻る目的と杭抜きの進みは残す。
   親欄の声や手ほどきは隠したまま、選ばれた任務だけを見せる。 */
html body #hud.saika-notices:is(.touch-turn-coach,.dodge-turn-coach,.wait-guard-active,.dodge-active,.cover-guidance,.rain-danger) #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand):not([hidden]):not(.notice-muted) {
 display:block !important; visibility:visible !important; pointer-events:auto;
}
/* 回避中は共通側が本文も畳む。任務の見出しと進みだけを戻す。 */
html body #hud.saika-notices:is(.dodge-active,.rain-danger) #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand):not([hidden]):not(.notice-muted) #obj-list {
 display:block !important;
}
/* 物陰へ向かう札の末尾を枠内で折り返す。釦の押せる広さは保つ。 */
html body #hud.saika-notices button.cover-guide.hold-cover span {
 white-space:normal; overflow-wrap:anywhere; word-break:normal;
}
/* 補足と本文を横取り合いにしない。細い本文欄へ一文字ずつ折れるのを防ぐ。 */
html body #hud.saika-notices #battle-notices #objectives:not(.expand) li.cur,
html body #hud.saika-notices #battle-notices #objectives:not(.expand) li.cur :is(.obj-text,.obj-now) {
 display:block !important; width:100% !important; max-width:100% !important;
 min-width:0 !important; box-sizing:border-box;
 white-space:normal !important; overflow-wrap:anywhere !important; word-break:normal !important;
}
html body #hud.saika-notices #battle-notices #objectives:not(.expand) li.cur small {
 display:block !important; width:100%; margin:4px 0 0;
 font-size:max(13px, calc(13px * var(--text-scale, 1))) !important; line-height:1.5 !important;
}
/* 応戦の操作が出ても、小旗へ戻る任務と本数・進み・距離を残す。 */
html body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) > #obj-list {
 display:block !important;
}
html body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.obj-cue):not(.goal-place) {
 display:block !important;
}
html body #hud.saika-notices #battle-notices #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) li.cur .obj-text {
 display:block !important;
}
html body #hud.saika-notices #battle-notices #objectives.keep-combat-task.has-action:not(.expand) li.cur .obj-now {
 font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
}
/* 接敵中の共通の二行制限でも、護衛の指図と作業の進みを切らない。
   携帯にも効かせ、操作札と補足を別々の行へ収める。 */
html body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur .obj-now,
html body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) .battle-action:not([hidden]) {
 display:block !important; width:100% !important; max-width:100% !important;
 min-width:0 !important; box-sizing:border-box;
 height:auto !important; max-height:none !important; overflow:visible !important;
 white-space:normal !important; overflow-wrap:anywhere !important;
 -webkit-line-clamp:unset !important; line-clamp:unset !important; line-height:1.5 !important;
}
@media (min-height:501px) {
 /* 縦に広い画面は入力方法によらず左へ。指で操作対応の卓上端末も小地図を空ける。 */
 html:root body #hud.saika-notices #battle-notices:not(.choosing),
 html:root body #hud.saika-notices.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
  left:16px !important; right:auto !important; top:104px !important; bottom:auto !important;
  width:min(320px, 30vw) !important; height:auto !important;
  max-height:calc(100% - 104px - var(--name-floor, 184px)) !important;
  display:flex; flex-direction:column; gap:8px; overflow-y:auto;
 }
 html:root body #hud.saika-notices #battle-notices > :is(#objectives,#banner,#tutorial,#situation,#skiphint,#battle-message),
 html:root body #hud.saika-notices #battle-notices #battle-message > :is(#subtitle,.battle-notice) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; max-width:100% !important; min-width:0;
  height:auto !important; max-height:none !important; margin:0 !important;
  box-sizing:border-box; flex:0 0 auto;
 }
 html:root body #hud.saika-notices #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,.battle-action,small.goal-place),
 html:root body #hud.saika-notices #battle-notices #tutorial :is(.what,.how) {
  white-space:normal !important; overflow-wrap:anywhere !important; word-break:normal !important;
  height:auto !important; max-height:none !important; overflow:visible !important; line-height:1.5 !important;
  text-overflow:clip; -webkit-line-clamp:unset !important;
 }
 /* 地面へ移す任務もこの欄へ戻す。手ほどきの固定高と大見出しを持ち越さない。 */
 html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
  position:relative !important; inset:auto !important; width:100% !important; max-width:100% !important;
 }
 html:root body #hud.saika-notices #battle-notices #tutorial.coach {
  height:auto !important; min-height:44px !important; max-height:none !important; overflow:visible !important;
 }
 html:root body #hud.saika-notices #battle-notices #objectives:not(.expand) :is(li.cur,.obj-now,.battle-action) {
  font-size:max(20px, calc(20px * var(--text-scale, 1))) !important;
 }
 html:root body #hud.saika-notices #battle-notices #tutorial :is(.what,.how) {
  font-size:max(15px, calc(15px * var(--text-scale, 1))) !important;
 }
 /* 進み・距離・合図も補足の大きさを保つ。 */
 html:root body #hud.saika-notices #battle-notices #objectives:not(.expand) #obj-list li.cur small {
  font-size:max(15px, calc(15px * var(--text-scale, 1))) !important;
 }
}
/* 卓上端末でも最初の下知を読める高さを取り、開始の釦は本文と分ける。 */
html body #hud #intro#intro[data-battle="saika"] > .card.card {
 width:min(560px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
 height:min(620px, 72dvh); display:flex; flex-direction:column; gap:8px;
}
html body #hud #intro#intro[data-battle="saika"] .intro-reading {
 flex:1 1 auto; min-height:0; overflow-y:auto; touch-action:pan-y; pointer-events:auto;
 padding-bottom:8px; scroll-padding-bottom:8px; overscroll-behavior:contain;
}
html body #hud #intro#intro[data-battle="saika"] #intro-wait {
 white-space:pre-line; text-align:left;
}
html body #hud #intro#intro[data-battle="saika"] #intro-go { flex-shrink:0; }
@media (max-height:500px) {
 /* 開戦前も横幅を使い、下知の末尾と開始の釦を別々に収める。 */
 html body #hud #intro#intro[data-battle="saika"] > .card.card {
  width:min(620px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
  height:calc(100dvh - 16px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
  max-height:calc(100dvh - 16px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
  display:flex; flex-direction:column; gap:8px; padding:12px 16px;
 }
 html body #hud #intro#intro[data-battle="saika"] .intro-reading {
  min-height:0; overflow-y:auto; touch-action:pan-y; pointer-events:auto;
  padding-bottom:8px; scroll-padding-bottom:8px;
 }
 html body #hud #intro#intro[data-battle="saika"] #intro-go { flex-shrink:0; }
 /* 長い傷の文で格子の最小幅を広げず、命の棒と数字を墨の札に収める。 */
 html.touch.tc-low body #hud.saika-notices .bl {
  width:min(264px, calc(40vw - 24px)) !important; max-width:calc(100vw - 32px);
  box-sizing:border-box;
 }
 html body #hud.saika-notices .bl #h-hp.hp {
  width:100%; min-width:0; box-sizing:border-box; grid-template-columns:minmax(0, 1fr) auto !important;
  gap:4px 8px;
 }
 html body #hud.saika-notices .bl #h-hp > :is(span,.hp-remaining) {
  min-width:0; font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
 }
 html body #hud.saika-notices .bl #h-hp.hp i { min-width:0; width:100%; height:14px !important; }
 html body #hud.saika-notices .bl #h-hp em {
  min-width:0; max-width:100%; overflow-wrap:anywhere;
  font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.4;
 }
 html body #hud.saika-notices .bl #h-hp em small { font-size:inherit; white-space:normal; }
 html body #hud.saika-notices .bl #h-hp em svg { width:16px; height:18px; }
 /* 共通の携帯用二十五％制限より強く指定し、三行の案内を切らない。 */
 html body #hud.saika-notices #battle-notices:not(.choosing):has(#objectives),
 html body #hud.saika-notices.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
  left:auto !important; right:calc(88px + env(safe-area-inset-right, 0px)) !important;
  top:calc(8px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
  width:min(320px, calc(50vw - 104px - env(safe-area-inset-right, 0px))) !important;
  max-height:min(44vh, calc(100% - 152px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))) !important; height:auto !important;
  display:flex; flex-direction:column; gap:8px; overflow-y:auto; pointer-events:auto;
 }
 /* 退避の大見出しと空の添え行で、仕事の進みを札の下へ押し出さない。 */
 html body #hud.saika-notices.retreat-priority #battle-notices #objectives:not(.expand) .obj-now {
  font-size:max(20px, calc(20px * var(--text-scale, 1))) !important;
 }
 html body #hud.saika-notices #battle-notices #objectives:not(.expand) .retreat-caption:empty {
  display:none !important;
 }
 html body #hud.saika-notices #battle-notices #objectives:not(.expand) {
  min-width:0 !important;
 }
 html body #hud.saika-notices #battle-notices:not(.choosing) > :is(#objectives,#banner,#tutorial,#situation,#skiphint,#battle-message),
 html body #hud.saika-notices #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; max-width:100% !important; margin:0 !important; box-sizing:border-box;
  height:auto !important; max-height:none !important; flex:0 0 auto;
 }
 html body #hud.saika-notices #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,small) {
  white-space:normal !important; overflow-wrap:anywhere; line-height:1.4 !important;
  height:auto !important; max-height:none !important; overflow:visible !important;
  text-overflow:clip; -webkit-line-clamp:unset !important;
 }
 html body #hud.saika-notices #battle-notices #objectives:not(.expand) .battle-action {
  font-size:max(20px, calc(20px * var(--text-scale, 1))) !important; line-height:1.4 !important;
 }
 html body #hud.saika-notices #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur small.goal-place {
  font-size:max(13px, calc(13px * var(--text-scale, 1))) !important;
 }
}

/* 作業の割合と、今することを別の行へ。長押しが届く場所も文で伝える。 */
html body #hud.saika-notices #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur small:not(.obj-cue):not(.goal-place) {
 white-space:pre-line !important;
 height:auto !important; max-height:none !important; overflow:visible !important;
 text-overflow:clip !important; -webkit-line-clamp:unset !important; line-clamp:unset !important;
}
/* 反撃の札でも任務を先に読む。共通の中央寄せと一行幅を持ち越さない。 */
html:root body #hud.saika-notices #battle-notices:not(.choosing) {
 transform:none !important;
}
html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand) {
 display:flex !important; flex-direction:column;
}
html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand) #obj-list {
 display:block !important; order:-1; margin:0 0 4px !important;
}
html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
 display:block !important;
}
html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand) .battle-action.attack-action:not([hidden]) {
 width:100% !important; max-width:100% !important; white-space:normal !important;
 overflow-wrap:anywhere !important; word-break:normal !important;
 font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
}
/* 共通の地面札より優先し、退避中も任務を定位置へ戻す。
   旗の印と矢印は地面に残し、兵の胸元を説明札で覆わない。 */
html:root body #hud.saika-notices.single-guide #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
 position:relative !important; inset:auto !important; transform:none !important;
 width:100% !important; max-width:100% !important; min-width:0 !important;
}
/* 短い道案内も知らせ欄に収める。共通の中央固定は軍勢の札と重なる。
   共通側の二重の識別子に合わせ、杭の進みと守る秒数も隠さない。 */
html:root body #hud.saika-notices.single-guide #battle-notices:not(.choosing) #objectives#objectives.route-summary:not(.expand) {
 position:relative !important; inset:auto !important; transform:none !important;
 width:100% !important; max-width:100% !important; min-width:0 !important;
}
html:root body #hud.saika-notices.single-guide #battle-notices #objectives#objectives.route-summary:not(.expand) li.cur > small:not(.obj-cue):not(.goal-place) {
 display:block !important;
}
@media (max-height:500px) {
 html:root body #hud.saika-notices.single-guide #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur .obj-now {
  display:block !important; font-size:max(18px, calc(18px * var(--text-scale, 1))) !important;
  line-height:1.4 !important; padding:0 !important;
 }
 html:root body #hud.saika-notices #battle-notices:not(.choosing) #objectives:not(.expand) .retreat-caption:empty {
  display:none !important;
 }
}

`;
  root.classList.add('saika-notices'); document.head.appendChild(style);
  rt.dispose = function () {
    if (rt.hud.drawWaitFrame === smallWaitFrame) rt.hud.drawWaitFrame = waitFrame;
    root.classList.remove('saika-notices'); style.remove(); this.dispose = dispose;
    return dispose.call(this);
  };
}
// 11/5 fixc1732（kaito 九1・十1・九3）：右上は目標①〜⑤を最初から全部並べ、済んだ物に印（hud_goals の札）。
//   雑賀は一行の任務札（missionSingleLine）のまま、その後に目標の札を重ねて置き換える。両軍の今の兵の数の棒も常に出す。
function installSaikaGoals(rt) {
  const hud = rt.hud, hudProgress = hud.progress, def = rt.def, dispose = rt.dispose;
  hud.progress = function (battle) {
    const out = hudProgress.apply(this, arguments);
    if (battle === rt && this.prog && !rt.over) {
      const one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  const style = document.createElement('style');
  style.textContent = `
html:root body #hud#hud#hud.saika-goals:not(.photo):not(.ending) #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
/* 締めでは親の任務札が薄くなる。人数だけを強制表示して読めない札を残さない。 */
html:root body #hud#hud#hud.saika-goals.ending #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.saika-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.saika-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
/* 携帯共通の一行省略より優先し、場所と行いを最後まで読めるようにする。 */
html:root body #hud#hud#hud#hud#hud.saika-goals #h-prog#h-prog#h-prog.goal-mode .pg-goals li span {
 color:inherit !important; background:none !important; flex:1 1 0; min-width:0;
 white-space:normal !important; overflow:hidden !important; text-overflow:clip !important;
 overflow-wrap:anywhere; word-break:normal; text-wrap:wrap;
}
/* 11/18 K358 クラウド kaito2（写真）：上の overflow:visible で、共通の二行の切り（K360）の後の三行目の上半分が札の下にはみ出していた。二行で切る共通の型に戻す */
html:root body #hud#hud#hud#hud#hud.saika-goals #h-prog#h-prog#h-prog.goal-mode .pg-goals li span[data-clamp] { display:-webkit-box !important; -webkit-box-orient:vertical; -webkit-line-clamp:2; max-height:2.8em; line-height:1.4 !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#ff8a78 !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }
/* 任務変更は一覧にも出る。中央の大札を重ねず、戦況は左に一件だけ残す。 */
html:root body #hud.saika-goals #center-call {
 left:calc(16px + env(safe-area-inset-left, 0px)); right:auto; top:104px;
 width:min(280px, 30vw); align-items:flex-start;
}
html:root body #hud.saika-goals #center-call .cc {
 max-width:100%; box-sizing:border-box; padding:4px 8px; font-size:max(16px, calc(16px * var(--text-scale, 1)));
 line-height:1.4; letter-spacing:0; text-align:left;
}
html:root body #hud.saika-goals #center-call .cc.blue,
html:root body #hud.saika-goals #center-call .cc:has(~ .cc:not(.blue)) { display:none !important; }
@media (max-height:500px) {
 html:root body #hud#hud#hud.saika-goals #h-prog#h-prog.goal-mode {
  max-width:min(350px, 40vw) !important; padding:4px 8px !important;
 }
 html:root body #hud.saika-goals #h-prog .pg-goals ul { gap:1px; }
 html:root body #hud.saika-goals #h-prog.goals-all-rows .pg-goals li {
  font-size:max(13px, calc(13px * var(--text-scale, 1))) !important; line-height:1.3; padding:1px 0;
 }
}`;
  document.head.appendChild(style); hud.root.classList.add('saika-goals');
  // 敵全員の▼は共通の印に任せる。古い補助の印を重ねず、名札だけ補う。
  const foeMarks = hud.foeMarks, box = document.createElement('div'), v = new THREE.Vector3();
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  hud.root.appendChild(box);
  // 後から加わった浜手の三将も、戦わない将を省く共通の名札に任せず表示する。
  const nameTags = Array.from({ length: 5 }, () => {
    const el = document.createElement('span');
    el.hidden = true;
    el.style.cssText = 'position:absolute;left:0;top:0;padding:2px 8px;border:1px solid #c9a24a;border-radius:3px;background:rgba(20,18,15,.82);color:#f6ecd2;font-size:15px;line-height:1.4;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px #000;pointer-events:none';
    box.appendChild(el);
    return el;
  });
  hud.foeMarks = function (battle) {
    rt._saikaTri = battle === rt;
    let out;
    try { out = foeMarks.call(this, battle); } finally { rt._saikaTri = false; }
    if (battle !== rt) return out;
    const me = rt.player.u;
    const on = me.alive && !rt.over && !rt.flags.ending && !rt.choice && !this.introWaiting && !rt.player.camShot && !this.bigmap && !this.root.classList.contains('photo');
    // 11/6 c0443（九3・五2）：堀秀政・佐久間信盛の名が戦の間ずっと出なかった（共通の名札は雑賀では出ない）。
    //   九十 m 内で画面に入る名のある味方の将の頭上に名を出す。浜手の三将を含め、札は五枚を使い回す。
    let k = 0;
    if (on) for (const u of rt.flags.namedAllies || []) {
      if (k >= nameTags.length || !u.alive || u.gone || (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 > 8100) continue;
      v.set(u.pos.x, u.pos.y + (u.mounted ? 3.7 : 2.7), u.pos.z).project(rt.camera);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > .95 || Math.abs(v.y) > .9) continue;
      const el = nameTags[k++];
      if (el.textContent !== u.name) { el.textContent = u.name; el._hw = 0; }
      el.hidden = false;
      let tx = (v.x + 1) * VIEW.w / 2, ty = (1 - v.y) * VIEW.h / 2;
      if (F64TAG) { if (!el._hw) { el._hw = (el.offsetWidth || 120) / 2 + 4; el._hh = (el.offsetHeight || 26) + 4; } const hw = el._hw; tx = Math.min(VIEW.w - hw, Math.max(hw, tx)); ty = Math.max(el._hh, ty); }   /* 12/19 F64 → 12/25 既定で入（?f64tag=0 で前）。箱の大きさは名が替わった時だけ測る */   // 名札の箱が画面の上・左右の縁から半分はみ出る（Hori Hidemasa）→ 縁の内側に収める（位置だけ）
      el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,-100%)`;
    }
    for (let i = k; i < nameTags.length; i++) nameTags[i].hidden = true;
    return out;
  };
  rt.dispose = function () {
    if (hud.progress !== hudProgress) hud.progress = hudProgress;
    if (hud.foeMarks !== foeMarks) hud.foeMarks = foeMarks;
    box.remove();
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('saika-goals'); style.remove(); this.dispose = dispose;
    return dispose ? dispose.call(this) : undefined;
  };
}
// 隊旗と据えた幟に、竿と上辺を残した布のたわみを付ける。元の共有形は変えない。
// 兵が増える時だけ整え、同じ布形を使い回す。風と近接時の透かしは従来のまま。
function installSaikaCloth(rt) {
  const shapes = new Map(), flags = [], seen = new Set(), army = rt.army;
  const addUnit = army.addUnit, dispose = rt.dispose;
  const dressFlag = (flag) => {
    if (!flag || seen.has(flag)) return;
    seen.add(flag);
    const original = flag.geometry;
    if (!shapes.has(original)) {
      const g = original.clone(), p = g.attributes.position, uv = g.attributes.uv;
      g.computeBoundingBox();
      // 背の小旗と据え幟では布の丈が違う。長い幟にも見える折りを付ける。
      const fold = Math.min(.18, (g.boundingBox.max.y - g.boundingBox.min.y) * .06);
      for (let i = 0; i < p.count; i++) {
        const free = uv.getX(i), down = 1 - uv.getY(i), k = free * down;
        // 自由端を内側へ巻く。上辺と竿側は動かさず、長い幟の直線の輪郭を崩す。
        const curl = fold * free * free * down;
        p.setX(i, p.getX(i) - curl);
        p.setZ(i, p.getZ(i) + Math.sin(free * Math.PI) * down * fold
          + Math.sin(free * 9 + down * 5) * fold * k + curl);
        p.setY(i, p.getY(i) - fold * free * free * down);
      }
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); shapes.set(original, g);
    }
    flags.push({ flag, original }); flag.geometry = shapes.get(original);
  };
  const dressUnit = (u) => { dressFlag(u.flag); dressFlag(u.standardFlag); };
  for (const u of army.units) dressUnit(u);
  // 川べりの大幟や作業の小旗にも同じ布形を使う。設営時の一回だけ拾う。
  rt.scene.traverse((obj) => dressFlag(obj.userData.flag));
  army.addUnit = function (...args) {
    const u = addUnit.apply(this, args); dressUnit(u); return u;
  };
  rt.dispose = function () {
    army.addUnit = addUnit;
    for (const { flag, original } of flags) flag.geometry = original;
    for (const g of shapes.values()) g.dispose();
    this.dispose = dispose; return dispose.call(this);
  };
}
// 小雑賀川沿いの集落の復元。中野城や後世の天守を、この局地へ持ち込まない。
// 家並みの三方を水路で区切る。川上・川下の渡り道（z=±140）は従来のまま空ける。
const TOWN_DITCHES = [1, -1].map(side => ({
  pts: [[-39, side * 124], [-126, side * 124], [-126, side * 186], [-39, side * 186]],
  w: 3, depth: 1.5,
}));
// 川沿いの陸道（奥行き±140）から、門と屋敷内の道（±156）へ折れる。
// 農漁村の集落景観の補完で、史料に記された街道ではない。
// 水路の内側・囲いの外側で曲がり、川床や高岸への新しい道は作らない。
const TOWN_PATHS = [1, -1].map(side => [
  [-45, side * 140], [-45, side * 156], [-55, side * 156], [-118, side * 156],
]);
const townClearing = (x, z) => SETTINGS.quality === 'high'
  && x > -134 && x < -34 && Math.abs(z) > 118 && Math.abs(z) < 194;
// 和歌山市の雑賀衆ガイドの地理図では、川の東は中郷・社家郷・南郷の農耕地。
// https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
// 区画と寸法は復元。戦列・作業場を避けた後方だけに、春の休閑田を置く。
const fieldSoil = { r: .40, g: .34, b: .24 };
// 根来方面へ抜ける後方道。田の外で北東へ折る。道筋と幅は景観の復元。
const EAST_ROAD_Z = -126, EAST_ROAD_HALF = 5;
const FIELD_DRAINS = [101, 147];
// 休閑田の区画間に浅い排水溝。東岸の農耕地を手掛かりにした景観の補完で、
// 当日の水路跡を確認したものではない。北への道・根来方面の道・畦を避ける。
// 地面の高さと色だけで表し、水面・石・材質や毎コマの処理を増やさない。
function fieldDrain(x, z) {
  if (SETTINGS.quality !== 'high' || x <= 108 || x >= 184) return 0;
  const d = Math.min(Math.abs(Math.abs(z) - FIELD_DRAINS[0]), Math.abs(Math.abs(z) - FIELD_DRAINS[1]));
  const t = Math.max(0, Math.min(1, (1.5 - d), (x - 108) / 2, (184 - x) / 2));
  return t * t * (3 - 2 * t);
}
// 公記にある焼き払いの跡。敷地は復元で、休閑田と畦の上へ家を重ねない。
// 北への道の西側へ寄せ、焼け跡と倒れた材も道幅の外へ収める。
const RUINS = SETTINGS.quality === 'high'
  ? [[78, -112], [78, -156], [78, -196]]
  : [[78, -112], [118, -110], [140, -112]];
function ruinClearing(x, z) {
  if (SETTINGS.quality !== 'high') return false;
  for (const [rx, rz] of RUINS) if (Math.abs(x - rx) < 10 && Math.abs(z - rz) < 8) return true;
  return false;
}
// 田の内側だけでなく、畦と農道の縁も農耕地として空ける。
// 共通の田判定は土色の区画だけなので、その隙間には木や竹が生えてしまう。
// 和歌山市のガイドにある東岸の農耕地を手掛かりにした復元。戦列の木立は範囲外。
const fieldClearing = (x, z) => SETTINGS.quality === 'high'
  && x > 104 && x < 188 && Math.abs(z) > 52 && Math.abs(z) < 194;
// 同ガイドの雑賀荘は砂地が多い。高岸の後方を東岸の田畑と描き分ける。
// 砂地の広がりは景観の復元。川床・高岸・集落の寸法と当たりは変えない。
const westSandSoil = { r: .57, g: .50, b: .36 };
function westSand(x, z) {
  const edge = Math.max(0, Math.min(1, (-64 - x) / 40));
  return edge * edge * (3 - 2 * edge) * (.72 + .08 * Math.sin(x * .08 + z * .035)) * mirokuSoil(x, z);
}
// 弥勒寺山の内は砂丘の色を抜く割合（裾の四m 外で1・内で0）。下の westDrySand と同じ境
function mirokuSoil(x, z) {
  const hill = Math.max(0, Math.min(1, (mirokuD(x, z) - MIROKU.r + 4) / 10));
  return hill * hill * (3 - 2 * hill) * (1 - yamaIn(x, z));   // 本山も砂丘でなく土の山（K1985-saika2）
}
// 砂丘は集落の奥にも続く。奥行きだけで切ると、西の砂丘が泥と林床へ戻ってしまう。
// 囲いの内側と三方の水路には六メートルの湿った余白を残し、その外で砂へつなぐ。
// 区画と乾湿は景観の復元。下の風紋も同じ範囲を使い、集落の庭には描かない。
function westDrySand(x, z) {
  const edge = Math.max(0, Math.min(1, (-68 - x) / 37));
  const outside = Math.max(-132 - x, x + 33, 118 - Math.abs(z), Math.abs(z) - 192);
  const dry = Math.max(0, Math.min(1, outside / 8));
  // 12/05 K122（kaito「山は何も無い」）：弥勒寺山（秋葉山）まで砂丘の色に塗られ、草の無い白い砂の円錐に写った（高所 12m の写真）。
  //   山は砂丘でなく土の丘。裾の四m 外から内は砂を抜き（westSand・westDrySand とも）、共通の草と土の斜面・草株に戻す（形・木・兵は変えない）
  return edge * edge * (3 - 2 * edge) * dry * dry * (3 - 2 * dry) * mirokuSoil(x, z);
}
function eastFields(x, z) {
  if (SETTINGS.quality !== 'high' || x < 108 || x > 184 || Math.abs(z) < 56 || Math.abs(z) > 190) return 0;
  const dx = (x - 108) % 38, dz = (Math.abs(z) - 56) % 46;
  return Math.max(0, Math.min(1, dx - 3, 35 - dx, dz - 3, 41 - dz, (190 - Math.abs(z)) / 2,
    Math.abs(z - EAST_ROAD_Z) - EAST_ROAD_HALF));
}

// 東岸の農耕地を、土色だけの平面でなく低い畦で区切る。区画・寸法は景観の復元。
// 戦列と北への陸道の外だけ。一つの形と材質へまとめ、移動・射撃の当たりは足さない。
function saikaFieldBanks(rt) {
  const W = rt.world, vertices = [];
  const ridge = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 4);
    const nx = -(bz - az) / len, nz = (bx - ax) / len;
    const widths = [-.65, -.22, .22, .65], lifts = [-.025, .18, .18, -.025];
    const point = (t, k) => {
      const x = ax + (bx - ax) * t + nx * widths[k];
      const z = az + (bz - az) * t + nz * widths[k];
      return [x, W.heightAt(x, z) + lifts[k], z];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      const a = point(i / n, k), b = point((i + 1) / n, k);
      const c = point((i + 1) / n, k + 1), d = point(i / n, k + 1);
      vertices.push(...a, ...d, ...b, ...b, ...d, ...c);
    }
  };
  for (const side of [-1, 1]) {
    // 排水溝を畦の盛土でせき止めない。溝幅三メートルに法面の裾の余白を足す。
    // 水口の位置・寸法は農耕地の景観の補完。既存の畦の形から切れ目だけを外す。
    const gaps = FIELD_DRAINS.map(z => [z - 2.2, z + 2.2]);
    if (side < 0) gaps.push([-EAST_ROAD_Z - EAST_ROAD_HALF - .65,
      -EAST_ROAD_Z + EAST_ROAD_HALF + .65]);
    gaps.sort((a, b) => a[0] - b[0]);
    for (const x of [109.5, 147.5, 182.5]) {
      let from = 57.5;
      for (const [a, b] of gaps) {
        ridge(x, side * from, x, side * a);
        from = b;
      }
      ridge(x, side * from, x, side * 188.5);
    }
    for (const z of [57.5, 103.5, 149.5, 188.5]) ridge(109.5, side * z, 182.5, side * z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const banks = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x786c4d }));
  banks.castShadow = true; banks.receiveShadow = true;
  rt.scene.add(banks);
}

// 番所・長屋と渡り道を避けた畑。畦を挟む小区画を地面と草で共有する。
const SAIKA_FIELDS = [[-122, -88, -112, 112], [-84, -58, 64, 112], [-84, -58, -112, -64]];
const SAIKA_DRY = new THREE.Color(0xc5b99b), SAIKA_YOUNG = new THREE.Color(0x7a8a4a);
const SAIKA_FLOWER = new THREE.Color(0xe0ba38);
function saikaFieldAt(x, z) {
  if (mirokuD(x, z) < MIROKU.r + 2) return 0;   // 弥勒寺山の裾に畑を描かない
  for (const [x0, x1, z0, z1] of SAIKA_FIELDS) {
    const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    if (edge <= 0) continue;
    return Math.min(1, edge, Math.abs(((z - z0) % 28) - 14) - .55);
  }
  return 0;
}
// 高では西岸を広い畝畑にせず、砂州の風紋へ置き換える。面や絵は足さない。
// 和歌山市公開の雑賀衆ガイド二〜三頁。砂地が多く農耕に適さない地域との記述。
// https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
// 持ち場の東岸の地肌を、平らな砂の一枚から川原らしく描き分ける（10/28：手前が明るい砂の一枚で、玉石が丸い札に見えた）。
// 水際から陸へ数mは濡れた泥の帯（縁を波で崩す）、その先は砂に枯れ芝の斑を入り組ませる。準備の時に頂点の配分だけ直す。
// 渡り口の踏み跡（z=0 付近）と兵の列は形も当たりも変えない。
// 西の高岸の法面も、明るい砂の一枚から（10/28：25秒の画面の上で対岸が白っぽい砂の斜面に見えた）。
// 水際は濡れた泥の帯、法面は砂に枯れ芝の大きな斑と踏まれた土の筋。準備の時に頂点の配分だけ直す（形・当たり・描く回は同じ）。
function saikaFarBank(W) {
  const geo = W.terrain?.geometry, pos = geo?.attributes.position;
  const splat = geo?.attributes.splat;
  if (!pos || !splat) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (z < -70 || z > 150 || x > 10 || x < -60) continue;
    const d = (riverCenter(z) - 6) - x;                       // 西の水際からの隔たり
    if (d < -1 || d > 26) continue;
    const wob = Math.sin(z * .37 - x * .21) * 1.2 + Math.sin(z * 1.13 + x * .5) * .5;
    const wet = Math.max(0, Math.min(1, (2.6 + wob - d) / 2));
    const n = Math.sin(x * .23 - z * .17) * Math.cos(z * .27 + x * .11) + .5 * Math.sin(x * .9 - z * .7);
    const tuft = d > 3 ? Math.max(0, Math.min(1, (n + .35) * 1.8)) * Math.min(1, (d - 3) / 2) : 0;
    let g = splat.getX(i), s = splat.getY(i), m = splat.getZ(i);
    const toMud = (g + s) * wet * .7;
    m += toMud; g *= 1 - wet * .7; s *= 1 - wet * .7;
    const toGrass = s * tuft;
    s -= toGrass; g += toGrass;
    const t = g + s + m || 1;
    splat.setXYZ(i, g / t, s / t, m / t);
  }
  splat.needsUpdate = true;
}

// K122（kaito「山は何も無い」）：紀ノ川・和歌川沿いの低い山の裾は、近世まで段々の畑（麦・野菜）と土の畦で刻まれていた。
// 近い二つの山並みの中腹に、等高線に沿う段（平らな畑の帯と畦の陰の筋）を山の色の中に描く。
// 形を足さないので宙に浮かず、描く回数も三角も増えない（山の材質の色だけ・準備時に一度）。
// 段の高さ・場所は史料の実測でなく、遠目に「人の手の入った山」と分かる程度の補い。
// 12/05 K122（kaito「山は何も無い」）：弥勒寺山の斜面は草の割合が二〜四割で、砂色の土が勝ち白い砂山に写った（頂点の配分を描かずに測った）。
//   木を切り払った後の斜面は枯れ草と若草の芝に覆われる。頂の削った平場と帯曲輪の切岸の筋だけ土を残し、ほかを草へ寄せる（頂点の配分だけ・準備時に一度）。
function saikaMirokuTurf(W) {
  const geo = W.terrain.geometry, pos = geo.attributes.position, splat = geo.attributes.splat;
  if (!splat) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = mirokuD(x, z);
    if (d > MIROKU.r + 6) {
      // 本山（K1985-saika2）：林の下草と枯れ草。頂の平場と、谷の筋だけ土を残す
      const y = yamaIn(x, z);
      if (y <= 0) continue;
      const rho = yamaRho(x, z), g1 = splat.getX(i), d1 = splat.getY(i), m1 = splat.getZ(i);
      const w1 = y * (.72 + .16 * Math.sin(x * .21 + z * .17) * Math.sin(z * .29 - x * .13)) * (rho < .14 ? .5 : 1);
      if (g1 >= w1) continue;
      const a1 = w1 - g1, f1 = d1 + m1 || 1;
      splat.setXYZ(i, w1, d1 - a1 * d1 / f1, m1 - a1 * m1 / f1);
      continue;
    }
    const k = (1 - mirokuSoil(x, z)) * Math.max(0, Math.min(1, (d - MIROKU.top - .5) / 1.5));
    if (k <= 0) continue;
    // 切岸の段（t≒.75 の帯）と、踏まれた筋は土のまま残す
    const band = Math.max(0, 1 - Math.abs(d - (MIROKU.r - .75 * (MIROKU.r - MIROKU.top))) / 1.0);
    const patch = .5 + .5 * Math.sin(x * .61 + z * .37) * Math.sin(z * .53 - x * .29);
    const want = k * (.78 + .18 * patch) * (1 - band * .45);
    const g0 = splat.getX(i), d0 = splat.getY(i), m0 = splat.getZ(i);
    if (g0 >= want) continue;
    const add = want - g0, from = d0 + m0 || 1;
    splat.setXYZ(i, want, d0 - add * d0 / from, m0 - add * m0 / from);
  }
  splat.needsUpdate = true;
}
function saikaTerraces(W) {
  for (let layer = 0; layer < 2 && layer < (W.mountMats || []).length; layer++) {
    const mat = W.mountMats[layer], key = 'vec3 mountain = mix(c, hc, hz);';
    if (!mat.fragmentShader.includes(key) || mat.userData.saikaTerraces) continue;
    mat.userData.saikaTerraces = true;
    mat.fragmentShader = mat.fragmentShader.replace(key, `
      // 中腹だけ（裾の霞と稜線の木立は残す）。畑の塊は斑に置き、山の全部を段にしない。
      float terrK = smoothstep(0.1, 0.24, vCrest) * (1.0 - smoothstep(0.52, 0.7, vCrest))
        * smoothstep(0.42, 0.58, n(vec2(q.x * 0.011, layer * 4.0 + 2.0)));
      // 段の高さは約三メートル。一枚ずつ少し揺らし、定規で引いた縞にしない。
      float tY = vP.y / 3.0 + n(vec2(q.x * 0.025, layer + 1.0)) * 0.7;
      float tRow = floor(tY), tIn = fract(tY);
      // 二月下旬：麦の青い段と、冬の土のままの段を、畦で区切った区画ごとに替える。
      float plot = h(vec2(floor(q.x / (14.0 + h(vec2(tRow, 3.0)) * 16.0)), tRow + layer * 31.0));
      vec3 field = mix(vec3(0.27, 0.31, 0.17), vec3(0.33, 0.28, 0.20), step(0.55, plot));
      // 段の縁の下（石や土の畦）は陰で暗く、その上の段の面は明るい。
      float riser = 1.0 - smoothstep(0.0, 0.16, tIn);
      field *= mix(1.0, 0.55, riser) * mix(0.92, 1.06, tIn);
      c = mix(c, field, terrK * 0.85);
      hz *= 1.0 - terrK * 0.12;
      ` + key);
    mat.needsUpdate = true;
  }
}

function saikaNearBank(W) {
  const geo = W.terrain?.geometry, pos = geo?.attributes.position;
  const splat = geo?.attributes.splat, cover = geo?.attributes.groundCover;
  if (!pos || !splat) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (z < -60 || z > 90 || x < -40 || x > 40) continue;
    const d = x - (riverCenter(z) + 6);                       // 東の水際からの隔たり
    if (d < -1 || d > 34) continue;
    const wob = Math.sin(z * .41 + x * .17) * 1.3 + Math.sin(z * 1.27 - x * .6) * .6;
    const wet = Math.max(0, Math.min(1, (3.2 + wob - d) / 2.2));
    const n = Math.sin(x * .29 + z * .13) * Math.cos(z * .31 - x * .09) + .5 * Math.sin(x * 1.1 + z * .8);
    const tuft = d > 6 ? Math.max(0, Math.min(1, (n - .35) * 1.6)) * Math.min(1, (d - 6) / 4) : 0;
    let g = splat.getX(i), s = splat.getY(i), m = splat.getZ(i);
    const toMud = (g + s) * wet * .75;
    m += toMud; g *= 1 - wet * .75; s *= 1 - wet * .75;
    const toGrass = s * tuft * .7;
    s -= toGrass; g += toGrass;
    const t = g + s + m || 1;
    splat.setXYZ(i, g / t, s / t, m / t);
    if (cover) cover.setY(i, cover.getY(i) * (1 - wet));
  }
  splat.needsUpdate = true; if (cover) cover.needsUpdate = true;
}
function saikaFieldSurface(W) {
  const mat = W.terrain.material, compile = mat.onBeforeCompile;
  const cacheKey = mat.customProgramCacheKey();
  const sandy = SETTINGS.quality === 'high';
  if (sandy) {
    // 土色だけを砂色にしても、共通の配分では内陸の砂地に泥と林床が重なる。
    // 市公開のガイドにある砂州・砂丘の景観として、後方の乾いた部分を土へ戻す。
    // 集落の水路・川際・高岸は範囲外。準備時に既存の頂点だけ直し、足場は保つ。
    const geo = W.terrain.geometry, pos = geo.attributes.position;
    const splat = geo.attributes.splat, cover = geo.attributes.groundCover;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const sand = westDrySand(x, z);
      // 東岸も土色を重ねるだけでは、休閑田に共通の林床と泥が残る。
      // 田の内側と排水溝だけで配分を変え、畦・農道・川岸の湿りは保つ。
      // 市の農耕地の記述を手掛かりにした復元で、当日の乾湿を断定しない。
      const drain = fieldDrain(x, z), field = Math.max(eastFields(x, z), drain);
      if (field > 0) {
        const grass = splat.getX(i), mud = splat.getZ(i);
        const cleared = grass * field * .85;
        const dried = mud * field * .65 * (1 - drain);
        splat.setXYZ(i, grass - cleared, splat.getY(i) + cleared + dried, mud - dried);
        cover.setY(i, cover.getY(i) * (1 - field));
      }
      if (!sand) continue;
      const grass = splat.getX(i), mud = splat.getZ(i);
      const dry = (grass + mud) * sand * .9;
      splat.setXYZ(i, grass * (1 - sand * .9), splat.getY(i) + dry, mud * (1 - sand * .9));
      cover.setY(i, cover.getY(i) * (1 - sand));
    }
    splat.needsUpdate = true; cover.needsUpdate = true;
  }
  const masks = SAIKA_FIELDS.map(([x0, x1, z0, z1]) => `
    { float edge = min(min(vWP.x - ${x0.toFixed(1)}, ${x1.toFixed(1)} - vWP.x),
        min(vWP.z - ${z0.toFixed(1)}, ${z1.toFixed(1)} - vWP.z));
      float crossBank = abs(mod(vWP.z - ${z0.toFixed(1)}, 28.0) - 14.0);
      field = max(field, smoothstep(0.0, 0.9, edge) * smoothstep(0.55, 1.05, crossBank));
      bank = max(bank, smoothstep(-0.3, 0.1, edge) * (1.0 - smoothstep(0.1, 0.7, abs(edge))));
      bank = max(bank, smoothstep(0.0, 0.9, edge) * (1.0 - smoothstep(0.55, 1.05, crossBank))); }
  `).join('');
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= col;', sandy ? `
      float outsideTown = max(max(-132.0 - vWP.x, vWP.x + 33.0),
        max(118.0 - abs(vWP.z), abs(vWP.z) - 192.0));
      float sand = (1.0 - smoothstep(-105.0, -68.0, vWP.x))
        * smoothstep(0.0, 8.0, outsideTown);
      float tonA = sin(vWP.x * 0.23 + sin(vWP.z * 0.19) * 2.1) * sin(vWP.z * 0.31 + sin(vWP.x * 0.14) * 1.7);
      float tonB = sin(vWP.x * 0.61 + vWP.z * 0.47) * sin(vWP.z * 0.83 - vWP.x * 0.29);
      col *= vec3(1.0 + tonA * 0.07 + tonB * 0.035, 1.0 + tonA * 0.06 + tonB * 0.03, 1.0 + tonA * 0.03 - tonB * 0.02);
      float ripplePhase = vWP.x * 9.0 + vWP.z * 2.4 + sin(vWP.z * 0.45) * 1.8;
      float rippleNear = 1.0 - smoothstep(20.0, 65.0, length(vWP - cameraPosition));
      rippleNear *= 1.0 - smoothstep(0.35, 1.1, fwidth(ripplePhase));
      col *= 1.0 + cos(ripplePhase) * 0.09 * sand * rippleNear;
      ${K0102YAMA ? `// 弥勒寺山の本山（K1985-saika2）：遠くでは木の一本一本が描かれず、淡い砂山に写った。山肌を松の林の暗い緑の斑にする（丘の陣は前の色のまま）
      float yama = smoothstep(7.0, 15.0, vWP.y) * smoothstep(${(MIROKU.r - 2).toFixed(1)}, ${(MIROKU.r + 3).toFixed(1)}, length(vec2(vWP.x - (${MIROKU.x.toFixed(1)}), max(0.0, abs(vWP.z - ${MIROKU.z.toFixed(1)}) - ${MIROKU.L.toFixed(1)}))));
      float yamaK = 0.5 + 0.5 * sin(vWP.x * 0.71 + sin(vWP.z * 0.53) * 2.3) * sin(vWP.z * 0.83 - vWP.x * 0.37 + sin(vWP.y * 0.4));
      col *= mix(vec3(1.0), mix(vec3(0.24, 0.34, 0.22), vec3(0.50, 0.58, 0.40), yamaK * yamaK), yama * (1.0 - 0.5 * smoothstep(${(YAMA.h + 1).toFixed(1)}, ${(YAMA.h + 3).toFixed(1)}, vWP.y)));
      ` : ''}
      diffuseColor.rgb *= col;` : `
      float field = 0.0, bank = 0.0;
      ${masks}
      col *= 1.0 + sin(vWP.x * 0.23 + sin(vWP.z * 0.19) * 2.1) * sin(vWP.z * 0.31 + sin(vWP.x * 0.14) * 1.7) * 0.06;
      float furrow = cos((vWP.x + 122.0) * 5.236);
      float furrowNear = 1.0 - smoothstep(28.0, 85.0, length(vWP - cameraPosition));
      furrowNear *= 1.0 - smoothstep(0.35, 1.1, fwidth(vWP.x) * 5.236);
      col *= mix(1.0, 0.82 + furrow * 0.22 * furrowNear, field);
      col = mix(col, col * vec3(1.22, 1.05, 0.77), bank * 0.65);
      diffuseColor.rgb *= col;`);
  };
  mat.customProgramCacheKey = () => cacheKey + (sandy ? '|saikaSand' + (K0102YAMA ? 'Y' : '') : '|saikaFields');
  mat.needsUpdate = true;
}

// 見張り用の小窓は用途からの推定（出所と範囲は雑賀の参照記録）。
// 既存の側窓を保ち、東を向く表口の左右にも連子窓を置く。
// 戸の引き込み先は中央に残す。外装・内装・当たりは同じ開口を共用する。
function saikaWatchWindows(w, d) {
  return [
    ...[-1, 1].map(s => ({ face: 'x', s, t: -d * .18, w: .8, y0: 1.45, y1: 1.95 })),
    ...[-1, 1].map(s => ({ face: 'z', s: 1, t: s * (w / 2 - .8), w: .6, y0: 1.45, y1: 1.95 })),
  ];
}
// 長屋の板戸を閉めても、入口土間へ明かりを取る用途からの推定。
// 内寸と土間の深さは interior_layouts の nagaya に合わせ、
// 側壁の隅柱と間仕切りの横引き溝を避ける。出所と範囲は雑賀の参照記録。
function saikaBarracksEntryWindows(d) {
  if (SETTINGS.quality !== 'high') return [];
  const innerD = d - .18, depth = Math.min(1.4, innerD * .3);
  const t = (innerD - depth) / 2;
  return [-1, 1].map(s => ({ face: 'x', s, t, w: .5, y0: 1.45, y1: 1.95 }));
}
// 板屋根の番所・長屋と、町の入口。新しい兵や城攻めの目標は作らない。
function* saikaSettlement(rt) {   // K626：80ms ごとに一コマ返す（yield* で回す・作る物は同じ）
  let tY = performance.now();
  const W = rt.world, batch = makeSimpleBatch();
  // 本の古い板葺きは橙一色ではなく、灰褐色の古板に茶色の差し替え板が混じる。
  // 雑賀の家並みだけへ渡し、門・井楼や他の戦の屋根色は共通部品に任せる。
  const boardRoofColors = [0x786b57, 0x6d6252, 0x897354, 0x736b5d, 0x625b4e];
  // 側窓を襖境へ掛けず、取次の中央に納める推定復元。
  // 内寸・奥座敷の比率・板間の深さは interior_layouts の saikaHouse とそろえる。
  // 外壁・枠・格子・採光と当たりは既存の共通処理へ渡す。
  const houseSideWindows = d => {
    const innerD = d - .18, cut = -innerD / 2 + innerD * .38, entry = innerD / 2 - 1.3;
    const windows = [-1, 1].map(s => ({ face: 'x', s, t: (cut + entry) / 2, w: .8, y0: 1.45, y1: 1.95 }));
    if (SETTINGS.quality === 'high') {
      // 取次の窓だけでは、襖を閉めた奥座敷が無窓になる。
      // 床の間と反対の側壁へ連子窓を補う推定（雑賀の参照記録）。
      // 文机より上で採光し、奥壁の柱と襖の引き込み先から離す。
      windows.push({ face: 'x', s: 1, t: (-innerD / 2 + cut) / 2,
        w: .8, y0: 1.45, y1: 1.95 });
      // 板戸と内障子を閉めても、板敷きの入口へ明かりを取る用途からの推定。
      // 手本と推定の範囲は雑賀の参照記録「屋敷の板敷き入口の採光」。
      // 一・三メートルの板間の中央へ小窓を納め、両端に四十センチ残す。
      // 外壁・内壁・柱割りと当たりは既存の同じ開口を共用する。
      for (const s of [-1, 1]) windows.push({ face: 'x', s, t: (entry + innerD / 2) / 2,
        w: .5, y0: 1.45, y1: 1.95 });
    }
    return windows;
  };
  const gateParts = [], cube = new THREE.BoxGeometry(1, 1, 1);
  // 11/21 雑賀の持ち主 K564（読み込みの秒）：箱を一つの行列で一度に置き、色を塗る前の索引無しの形は一度だけ作る。
  //   前は箱ごとに複写・寸法・二つの回し・移しで五度形を書き直し、色の後で索引を外していた（出る形は同じ）
  const cubeFlat = cube.toNonIndexed();
  const boxM = new THREE.Matrix4(), boxR = new THREE.Matrix4();
  const box = (x, y, z, w, h, d, rot = 0, rz = 0, color = 0x67513c) => {
    boxM.makeScale(w, h, d);
    if (rz) boxM.premultiply(boxR.makeRotationZ(rz));
    if (rot) boxM.premultiply(boxR.makeRotationY(rot));
    boxM.elements[12] = x; boxM.elements[13] = y; boxM.elements[14] = z;
    const g = cubeFlat.clone(); g.applyMatrix4(boxM);
    gateParts.push(paintGeo(g, color));
  };
  // 屋敷境は低い板塀。門から奥への道と、各戸の出入り口は塞がない。
  const yardFence = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / .48);
    const rot = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const h = 1.05 + (i % 3) * .045;
      box(x, W.heightAt(x, z) + h / 2, z, len / n - .035, h, .055,
        rot, 0, [0x72634e, 0x685b49, 0x7c6b54][i % 3]);
    }
    for (const h of [.25, .85]) {
      const y = Math.max(W.heightAt(ax, az), W.heightAt(bx, bz));
      box((ax + bx) / 2, y + h, (az + bz) / 2, len, .09, .11, rot);
    }
  };
  const stakePlaces = [];
  const gate = (x, z) => {
    const rot = EAST, y = Math.max(W.heightAt(x, z - 3), W.heightAt(x, z + 3));
    const P = (lx, lz) => [x + lz, z - lx];
    const part = (lx, ly, lz, w, h, d, rz = 0, col) => {
      const [px, pz] = P(lx, lz); box(px, y + ly, pz, w, h, d, rot, rz, col);
    };
    // 四脚の門の上に板張りの渡櫓。下の口と上階の窓を実際に空ける。
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      part(sx * 2.7, 1.65, sz * 1.2, .3, 3.5, .3);
      const [px, pz] = P(sx * 2.7, sz * 1.2); solidRect(px, pz, .38, .38);
    }
    part(0, 3.1, 0, 6.2, .28, 2.9);
    part(3.25, 3.95, 0, .12, 1.5, 2.8);
    // 町側へ開いた両扉。通り抜ける口を保ち、板と裏の横桟を見せる。
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) part(sx * 2.5, 1.45, -1.2 + i * .4,
        .1, 2.7, .39, 0, i % 2 ? 0x695940 : 0x75634b);
      for (const h of [.4, 1.4, 2.5]) part(sx * 2.41, h, -.2, .13, .14, 2.4);
    }
    // 上階へ上がる口と梯子は通路の脇。入口に壁を残したまま梯子を掛けない。
    for (const sz of [-1, 1]) part(-3.25, 3.95, sz * .94, .12, 1.5, .92);
    const foot = W.heightAt(x, z + 5.6) - y;
    const rise = 3.24 - foot, run = 2.45, angle = Math.atan2(rise, run);
    for (const lz of [-.4, .4]) part(-4.375, (foot + 3.24) / 2, lz,
      Math.hypot(run, rise), .11, .11, angle, 0x70604a);
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      part(-5.6 + run * t, foot + rise * t, 0, .13, .09, .93, 0, 0x8b785b);
    }
    for (const sz of [-1, 1]) {
      // 吹き放しの格子から縦板壁へ。左右二つの狭間だけ実際に抜く。
      for (let i = -8; i <= 8; i++) {
        const col = [0x75614a, 0x685640, 0x806b50][(i + 8) % 3];
        const px = i * 6.6 / 17, bw = 6.6 / 17 - .008;
        part(px, 3.45, sz * 1.4, bw, .5, .12, 0, 0x514635);
        part(px, 4.55, sz * 1.4, bw, .3, .12, 0, col);
        if (Math.abs(i) === 4) {
          part(px, 3.75, sz * 1.4, bw, .1, .12, 0, col);
          part(px, 4.325, sz * 1.4, bw, .15, .12, 0, col);
        } else part(px, 4.05, sz * 1.4, bw, .7, .12, 0, col);
      }
      for (const h of [3.22, 4.65]) part(0, h, sz * 1.48, 6.7, .12, .13);
      // 切妻の三角も縦板で閉じる。屋根の下に大きな吹き抜けを残さない。
      for (let i = -7; i <= 7; i++) {
        const lx = i * .39, bw = .382, base = 4.65;
        const g = cube.clone(), p = g.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const px = lx + p.getX(j) * bw;
          p.setXYZ(j, px, p.getY(j) > 0 ? 5.57 - Math.abs(px) * Math.tan(.3) : base,
            sz * 1.4 + p.getZ(j) * .12);
        }
        g.computeVertexNormals(); g.rotateY(rot); g.translate(x, y, z);
        gateParts.push(paintGeo(g, [0x75614a, 0x685640, 0x806b50][(i + 7) % 3]));
        g.dispose();
      }
    }
    for (const sx of [-1, 1]) {
      // 一枚の平板をやめ、板の継ぎ目と雨で暗くなった軒を付ける。
      for (let q = 0; q < 3; q++) for (let i = 0; i < 8; i++) {
        const t = (q - 1) * 4 / 3;
        part(sx * (1.85 + t * Math.cos(.3)), 5.05 - t * Math.sin(.3),
          -1.75 + i * .5, 4 / 3 + .025, .1, .492, -sx * .3,
          [0x80694e, 0x6b563e, 0x514735][q]);
      }
      // 棟から軒へ流す押さえ木。瓦・石垣は足さない。
      for (const lz of [-1.6, 0, 1.6]) part(sx * 1.85, 5.16, lz, 4, .09, .09, -sx * .3);
    }
    part(0, 5.67, 0, .18, .15, 4.1);
  };
  // 清洲の屋敷の写真を手掛かりに、庭の隅へ小さな木組みの井戸。
  // 地下を掘る地形や兵を増やさず、井桁の中の水面と釣瓶縄を基本形で作る。
  const well = (x, z) => {
    let y = W.heightAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      y = Math.max(y, W.heightAt(x + sx * .65, z + sz * .5));
    box(x, y + .06, z, 1.05, .06, .85, 0, 0, 0x28362f);
    for (const h of [.18, .38, .58]) {
      for (const sz of [-1, 1]) box(x, y + h, z + sz * .5, 1.35, .18, .13, 0, 0, 0x64533f);
      for (const sx of [-1, 1]) box(x + sx * .6, y + h + .05, z, .13, .18, 1.15);
    }
    for (const sx of [-1, 1]) {
      const py = W.heightAt(x + sx * .65, z);
      box(x + sx * .65, (py + y + 2.35) / 2, z, .13, y + 2.35 - py, .13);
      box(x + sx * .43, y + 2.48, z, .95, .08, 1.6, 0, -sx * .35, 0x766046);
    }
    box(x, y + 2.25, z, 1.55, .13, .13);
    box(x, y + 2.65, z, .14, .12, 1.7, 0, 0, 0x514331);
    box(x, y + 1.2, z, .025, 1.9, .025, 0, 0, 0xa18b62);
    solidRect(x, z, 1.35, 1.15);
  };
  // 岡崎の普請場のような吹き放しの材木覆い。柱・横木・板屋根を既存の束へ結合。
  const timberCover = (x, z, w, d) => {
    let y = W.heightAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      y = Math.max(y, W.heightAt(x + sx * w / 2, z + sz * d / 2));
    for (const sx of [-1, 1]) {
      const h = sx < 0 ? 1.6 : 1.95;
      for (const sz of [-1, 1]) {
        const px = x + sx * w / 2, pz = z + sz * d / 2, gy = W.heightAt(px, pz);
        box(px, (gy + y + h) / 2, pz, .12, y + h - gy, .12);
      }
      box(x + sx * w / 2, y + h, z, .15, .13, d + .35);
    }
    const slope = Math.atan2(.35, w), n = Math.ceil((d + .6) / .45);
    for (let i = 0; i < n; i++) box(x, y + 1.84, z - (d + .6) / 2 + (i + .5) * (d + .6) / n,
      Math.hypot(w, .35) + .6, .07, (d + .6) / n - .008, 0, slope,
      [0x71634e, 0x81715b, 0x625845][i % 3]);
    // 桟木で地面から浮かせ、雨に当たる木口と板の隙間を残す。
    for (const sz of [-1, 1]) box(x, y + .12, z + sz * d * .32, w, .18, .16);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
      box(x + (col - 1) * w * .25, y + .3 + row * .17, z + (row % 2) * .06,
        w * .21, .13, d * .86, 0, 0, row === 2 ? 0x927956 : 0x67543d);
  };
  // 岡崎の作事場のように、材木覆いの脇で馬脚に長い挽き板を載せる。
  // 建物や井戸の口を避けた庭だけに置き、既存の結合形へまとめる。
  const workBench = (x, z) => {
    let y = W.heightAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      y = Math.max(y, W.heightAt(x + sx * .5, z + sz * 1.05));
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) box(x + sx * .28, y + .47, z + sz * .9,
        .12, 1.04, .14, 0, sx * .48, 0x655642);
      box(x, y + .79, z + sz * .9, 1.15, .14, .18, 0, 0, 0x8c785b);
      box(x, y + .28, z + sz * .9, .95, .09, .1);
    }
    box(x, y + .95, z, .65, .17, 3.1, 0, 0, 0x968264);
    box(x, y + .32, z, .1, .12, 2.05, 0, 0, 0x5b503e);
    // 切り落とした端材は一山に揃えず、足元へ二枚だけずらす。
    for (let i = 0; i < 2; i++) {
      const px = x + .85 + i * .21, pz = z + .4 - i * .35;
      box(px, W.heightAt(px, pz) + .08, pz, .19, .1, 1.1 + i * .35,
        .12 + i * .13, 0, i ? 0x7e6b50 : 0x9a8360);
    }
  };
  // 写真の屋敷は土壁と腰板、格子戸が混じる。主屋だけ道側へ浅い下屋を出す。
  // 戸口と屋敷境の間を空け、主屋の板戸が横へ滑る範囲も残す。
  const houseFront = (x, z, w, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    let y = W.heightAt(x, z), eaveY = 2.05;
    for (const dx of [-w / 2, w / 2]) for (const dz of [-2.5, 2.5])
      y = Math.max(y, W.heightAt(x + dx * c + dz * s, z - dx * s + dz * c));
    // 主屋は床下と戸の引き込み先まで測って建つ。庇も同じ基準高へ合わせる。
    // 四隅だけで決め直すと、中央が高い敷地で庇が戸口へ下がってしまう。
    if (SETTINGS.quality === 'high') {
      const house = nakaFind(x, z);
      if (house) {
        y = house.levels[0].y - .25;
        // 上がり床の上でも外戸より十五センチ高い梁下を取る推定補修。
        // 柱・梁・庇は同じ高さへ上げる（手本と寸法の範囲は雑賀の参照記録）。
        eaveY = Math.max(eaveY, house.levels[0].y - y + house.door.h + .15 + .065);
      }
    }
    const part = (px, py, pz, bw, bh, bd, rz = 0, col = 0x67513c) =>
      box(x + px * c + pz * s, y + py, z - px * s + pz * c,
        bw, bh, bd, rot, rz, col);
    for (const side of [-1, 1]) {
      // 土壁の足もとは雨跳ねを受ける横板。中央の戸を覆わない。
      for (let j = 0; j < 3; j++) part(side * (w / 4 + .4), .3 + j * .18, 2.56,
        w / 2 - .85, .17, .065, 0, [0x655747, 0x756450, 0x80705a][j]);
      if (SETTINGS.quality !== 'high') {
        const wx = side * w * .29;
        part(wx, 1.5, 2.58, 1.1, .65, .06, 0, 0x3f3b30);
        for (let j = -3; j <= 3; j++) part(wx + j * .15, 1.5, 2.63,
          .035, .66, .045, 0, 0x928064);
        for (const yy of [1.15, 1.85]) part(wx, yy, 2.63, 1.22, .07, .09);
      }
      const px = side * (w / 2 - .25), pz = 3.35;
      const gy = W.heightAt(x + px * c + pz * s, z - px * s + pz * c) - y;
      part(px, (gy + eaveY) / 2, pz, .12, eaveY - gy, .12);
      part(side * (w / 4 - .1), eaveY, pz, w / 2 - .6, .13, .14);
    }
    // 柱を戸の両脇へ寄せず、下屋の端で受ける。軒先は灰褐色へ落とす。
    const roof = cube.clone(); roof.scale(w + .4, .07, 1.2); roof.rotateX(.15);
    roof.translate(0, eaveY + .11, 2.95); roof.rotateY(rot); roof.translate(x, y, z);
    gateParts.push(paintGeo(roof, 0x6b6252)); roof.dispose();
  };
  // 射手の後ろを空け、低い切妻の番所と長屋を岸に平行に置く。
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const z of [-20, 20]) hut(W, -65, z, 7, 5, EAST,
    { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
      // 高の板間は十二センチ上がる。弓掛けの上端二・〇二メートルを
      // 梁と持送りの下へ納める推定補修（雑賀の参照記録）。
      h: SETTINGS.quality === 'high' ? 2.7 : 2.3, minka: false, batch,
      interior: { name: '雑賀の番所', kind: 'bansho', profile: 'anegawa', interiorUse: 'saikaWatch', team: 1,
        windows: saikaWatchWindows(7, 5) } });
  // 短辺に屋根勾配を掛け、長辺に棟を通す。敷地は同じまま棟高を約二メートル下げる。
  for (const z of [-48, 48]) hut(W, -76, z, 4.5, 16, 0,
    { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
      // 岸沿いの二棟も外観だけの箱にせず、共通の引き戸から共同寝所へ入れる。
      // 土間・板床・梁組は姉川の仕組みを共用する推定。手本は雑賀の参照記録。
      // 床上の弓掛け一・九メートルと梁下面の間に余裕を取る。
      h: SETTINGS.quality === 'high' ? 2.6 : 2.4, minka: false, batch,
      interior: { name: '雑賀の兵の長屋', kind: 'nagaya', profile: 'anegawa', interiorUse: 'saikaBarracks', team: 1,
        // 十六メートルの寝所に対して共通の側窓一対だけでは採光が奥へ偏る。
        // 前後に一対ずつ分け、入口の土間・間仕切り・奥の弓掛けを避ける推定復元。
        windows: [
          ...[-4, 4].flatMap(t => [-1, 1].map(s =>
            ({ face: 'x', s, t, w: .8, y0: 1.45, y1: 1.95 }))),
          ...saikaBarracksEntryWindows(16),
        ] } });
  // 番所の奥に二階の高い住まいの並び。東岸の持ち場から板塀越しに屋根の連なりが見える（位置・高さは推定）。
  // 中央の渡り道（奥行き±10）と長屋の脇は空け、退く道を塞がない。
  for (const [i, z] of [-38, -26, -14, 14, 26, 38].entries()) {
    hut(W, -88 - (i % 2) * 3, z, 7, 5.5, EAST,
      { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
        wall: i % 3 ? 0x7e7464 : 0xb0a58d, h: 4.3 + (i % 3) * .3, minka: false, batch,
        // 地侍の住まいと仮定した地上階の補完。手本と推定の範囲は docs/battle_refs/saika.md。
        // 外の高さを室内へ流用せず、既存の竿縁天井・畳・柱と長押を二・四メートルへ納める。
        // 表の板戸、取次の障子、奥の襖は naka の札と横引きを共用し、内装は近づいた時だけ作る。
        ...(SETTINGS.quality === 'high' ? { interior: {
          name: '雑賀の奥の住まい', kind: 'yashiki', profile: 'anegawa',
          interiorUse: 'saikaHouse', ceilingHeight: 2.4, team: 1,
          windows: houseSideWindows(5.5),
        } } : {}) });
  }
  // 西岸の柵のすぐ裏に二階の町屋を並べる。25秒の画面は杭の小旗から川下（z+）を向くので、
  // 右上の柵の上に屋根と白壁の連なりが大きく入る（10/28 採点：対岸の家並みを大きく。位置・高さは推定）。
  // 川上（z-）を向く画面でも柵の上に家並みが続くよう、同じ並びを川上へも置く（10/29 17:10 採点：川向こうの町並みが弱い）。
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const [i, z] of [44, 54, 64, 74, 84, 94, 104, 114, 124, 134, -44, -54, -64, -74, -84, -94, -104, -114, -124].entries()) {
    // 高では十九軒とも地上階へ入れる。川側の軒先は柵と近いため、戸口と踏み段を集落側へ向ける。
    // 一乗谷の復原武家屋敷を用途の手掛かりとした推定。雑賀当日の間取り・階高は不明。
    // 出所・推定の区別は docs/battle_refs/saika.md「柵沿いの屋敷十九軒」に記録。
    // https://asakura-museum.pref.fukui.lg.jp/site/walk
    yield 1; const enterable = SETTINGS.quality === 'high';
    yield 1; hut(W, -48.5 - (i % 2) * 2, z, 7, 8.5, enterable ? WEST : EAST,
      { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
        // 手前の四軒も本二階の高さに。川沿いを向く画面では対岸の家並みが小さく沈んでいた（10/29：家並みを大きく。高さは推定）。
        wall: i % 2 ? 0x7e7464 : 0xb0a58d, h: Math.abs(z) < 80 ? 5.8 + (i % 2) * .5 : 6.6 + (i % 3) * .5, minka: false, batch,
        // 外の高さを保ち、地上階の天井・畳・柱と長押・建具の当たりを共通の内高へそろえる。
        // 中は接近時だけ作り、表の板戸・取次の障子・奥の襖は既存の「開ける」と横引きを使う。
        ...(enterable ? { interior: {
          name: '雑賀の柵沿いの屋敷', kind: 'yashiki', profile: 'anegawa',
          interiorUse: 'saikaHouse', ceilingHeight: 2.4, team: 1,
          windows: houseSideWindows(8.5),
        } } : {}) });
  }
  // 西岸の鉄砲の小組（川下の端は z24）の裏、柵際に平屋の町屋を二軒。25秒の画面の右上に
  // 屋根の切れない大きさで入る（10/28 採点：対岸の家並みを大きく。位置・高さは推定）。
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const [i, [x, z]] of [[-53, 33], [-56.5, 25.5]].entries()) {
    hut(W, x, z, 7.5, 7.5, EAST,
      { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
        wall: i ? 0xb0a58d : 0x7e7464, h: 4.6 + i * .4, minka: false, batch,
        // 柵裏の二軒も地上階へ入れる。外形の高さをそのまま室内高にせず、
        // 小屋裏の下に竿縁天井を張る推定復元（手本は雑賀の参照記録）。
        // 既存の畳・柱・長押と、札で開ける襖・障子・表の板戸を共用する。
        ...(SETTINGS.quality === 'high' ? { interior: {
          name: '雑賀の柵裏の屋敷', kind: 'yashiki', profile: 'anegawa',
          interiorUse: 'saikaHouse', ceilingHeight: 2.4, team: 1,
          windows: houseSideWindows(7.5),
        } } : {}) });
  }
  // 佐久間の陣幕の脇に兵糧の覆いと普請材。中央の帰路・旗本の持ち場を空ける。
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  hut(W, 88, 25, 4, 10, EAST,
    { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
      // 兵糧小屋も板戸から土間・板床へ入れる。俵と棚、梁・屋根裏は既存部品を共用する推定復元。
      // 高では床下二十五センチと上がり床十二センチを差し引いても、
      // 内戸の高さを一・八八メートル取る。梁・屋根と当たりも同じ高さで作る。
      // 寸法は用途からの推定（雑賀の参照記録「兵糧小屋の内戸の高さ」）。
      h: SETTINGS.quality === 'high' ? 2.5 : 2.3, minka: false, batch,
      interior: { name: '佐久間勢の兵糧小屋', kind: 'kura', profile: 'anegawa', interiorUse: 'saikaGrain', team: 0,
        // 長い荷置き場の入口寄りだけに採光を偏らせず、奥にも高い連子窓を分ける推定。
        // 手本と推定の範囲は雑賀の参照記録「兵糧小屋の奥側の採光」。
        // 奥の棚を避け、俵より上・間仕切りより奥へ納める。
        // 外壁と内壁・格子・当たりは同じ開口を共用し、引き戸の引き代を空ける。
        // 荷受けの土間にも明かり取りを分け、外戸と内戸を閉めた時に無窓にしない。
        // 土間側の窓は間仕切りから二十九センチ、隅柱からも離す。
        // 窓割りは用途からの推定（雑賀の参照記録「兵糧小屋の土間の採光」）。
        ...(SETTINGS.quality === 'high' ? { windows: [-2.2, 1, 4.3].flatMap(t => [-1, 1].map(s =>
          ({ face: 'x', s, t, w: .6, y0: 1.55, y1: 1.95 }))) } : {}),
      } });
  timberCover(82.65, 32, 2, 5.5);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  workBench(79.5, 32);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < 3; i++) {
    const x = 89 + i * 1.3, z = 30, y = W.heightAt(x, z);
    box(x, y + .45, z, 1.1, .9, .85, 0, 0, 0x79664d);
    for (const dz of [-.3, .3]) box(x, y + .93, z + dz, 1.15, .07, .09);
  }
  // 本の野戦兵器の横木と結び縄に寄せた、竹束補修用の備蓄と炊事場。
  // 当日の設備を断定するものではなく景観の補完。陣幕の南の小屋脇に限り、
  // 中央の帰路・川上下の寄せ・兵の枠は変えない。静物は既存の結合形へ収める。
  const bamboo = new THREE.CylinderGeometry(.065, .075, 1, 6);
  const bale = new THREE.CylinderGeometry(.35, .35, 1.05, 10);
  const cord = new THREE.TorusGeometry(1, .018, 3, 10);
  const stone = new THREE.IcosahedronGeometry(1, 0);
  const pot = new THREE.LatheGeometry([
    [0, 0], [.24, 0], [.39, .12], [.42, .36], [.32, .53], [.34, .58],
    [.29, .58], [.27, .51], [.35, .35], [.32, .14], [0, .07],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const storePart = (shape, x, y, z, sx, sy, sz, rx, ry, color) => {
    const g = shape.clone(); g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry);
    g.translate(x, y, z); gateParts.push(paintGeo(g, color)); g.dispose();
  };
  // 覆いの下で桟木に載せる。竹の木口・節・外側の縄を残す。
  const by = W.heightAt(82.65, 32);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4 - row; col++) {
    const x = 82.65 + (col - (3 - row) / 2) * .17, y = by + .9 + row * .14;
    storePart(bamboo, x, y, 32, 1, 4.3, 1, Math.PI / 2, 0,
      [0x8c895b, 0x72794f, 0xa49a69][col % 3]);
    for (const dz of [-1.65, -.65, .55, 1.6])
      storePart(cord, x, y, 32 + dz, .078, .078, .7, 0, 0, 0xb0a27a);
  }
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const dz of [-1.3, 1.3])
    storePart(cord, 82.65, by + 1.02, 32 + dz, .41, .32, 1, 0, 0, 0x64553b);
  // 俵は二段だけ。編み目を大量の線にせず、胴縄と締めた両端で形を見せる。
  const fy = Math.max(W.heightAt(89, 32.5), W.heightAt(91, 32.5));
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const dz of [-.45, .45]) box(90, fy + .12, 32.5 + dz, 3.3, .18, .16);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < 5; i++) {
    const x = i < 3 ? 89 + i : 89.5 + (i - 3), y = fy + .56 + (i < 3 ? 0 : .62);
    storePart(bale, x, y, 32.5, 1, 1, 1, Math.PI / 2, 0,
      i % 2 ? 0x998452 : 0xae9963);
    for (const dz of [-.48, -.25, .25, .48])
      storePart(cord, x, y, 32.5 + dz, .355, .355, 1, 0, 0, 0x675b3d);
    for (const dz of [-.535, .535]) {
      box(x, y, 32.5 + dz, .61, .045, .028, 0, 0, 0x716341);
      box(x, y, 32.5 + dz, .045, .61, .028, 0, 0, 0x716341);
    }
  }
  // 昼の焚き口は薪と熾火を低く囲う。光源や大きな炎を増やさない。
  const cx = 88, cz = 36, cy = W.heightAt(cx, cz);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    storePart(stone, cx + Math.cos(a) * .6, cy + .14, cz + Math.sin(a) * .6,
      .25, .17, .23, i, a, i % 2 ? 0x726d5d : 0x635c4d);
  }
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < 3; i++) {
    box(cx + (i - 1) * .18, cy + .12, cz, .13, .13, .8, (i - 1) * .25, 0, 0x342a22);
    box(cx + (i - 1) * .14, cy + .2, cz + .1, .08, .035, .25, 0, 0, 0x9a4d29);
  }
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  storePart(pot, cx, cy + .29, cz, 1, 1, 1, 0, 0, 0x36332d);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const dx of [-.48, .48]) box(cx + dx, cy + .95, cz, .08, 1.9, .08);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  box(cx, cy + 1.9, cz, 1.3, .09, .09);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  box(cx, cy + 1.38, cz, .025, .94, .025, 0, 0, 0x4a4234);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  storePart(cord, cx, cy + .91, cz, .22, .18, 1, 0, 0, 0x464139);
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const g of [bamboo, bale, cord, stone, pot]) g.dispose();
  // 薄い炊煙六粒だけを一回で描く。時間は既存の値を読むだけで、毎コマ物を作らない。
  const smokeGeo = new THREE.BufferGeometry(), smokePos = [], smokeSeed = [];
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < 6; i++) { smokePos.push(cx, cy + .45, cz); smokeSeed.push(i / 6); }
  smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(smokePos, 3));
  smokeGeo.setAttribute('cookSeed', new THREE.Float32BufferAttribute(smokeSeed, 1));
  smokeGeo.computeBoundingSphere(); smokeGeo.boundingSphere.radius = 6;
  const smokeMat = new THREE.PointsMaterial({ color: 0xaaa99b, size: 1.35,
    transparent: true, opacity: .12, depthWrite: false });
  smokeMat.onBeforeCompile = sh => {
    sh.uniforms.cookTime = { get value() { return SETTINGS.reduceMotion ? 0 : W.time || 0; } };
    sh.vertexShader = 'uniform float cookTime; attribute float cookSeed; varying float cookLife;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        cookLife = fract(cookTime * .085 + cookSeed);
        transformed += vec3(cookLife * cookLife * 2.4, cookLife * 3.3,
          sin(cookLife * 5.0 + cookSeed * 9.0) * cookLife * .35);`);
    sh.fragmentShader = 'varying float cookLife;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 puff = gl_PointCoord * 2.0 - 1.0;
        diffuseColor.a *= max(0.0, 1.0 - dot(puff, puff)) * sin(cookLife * 3.141593);
        if (diffuseColor.a < .003) discard;`);
  };
  rt.scene.add(new THREE.Points(smokeGeo, smokeMat));
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (const side of [1, -1]) {
    const z0 = side * 156, x0 = -55, x1 = -118, za = z0 - 12, zb = z0 + 12;
    const edge = [[x0, za], [x1, za], [x1, zb], [x0, zb]];
    // 土塁の低い法面と板塀を重ね、川側の入口は門へつなぐ。
    const segs = [...edge.slice(0, -1).map((p, i) => [...p, ...edge[i + 1]]),
      [x0, z0 - 3.5, x0, za], [x0, zb, x0, z0 + 3.5]];
    for (const seg of segs) {
      const len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]);
      const nx = -(seg[3] - seg[1]) / len, nz = (seg[2] - seg[0]) / len;
      dorui(W, seg, nx, nz,
        { w: 2.5, h: .65, bareSoil: true, capEnds: true, closeBack: true, batch });
      // 岡崎の写真のように板塀の外へ乱杭を一列。門前と既存の渡り道を空ける。
      const n = Math.floor(len / .85);
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, off = 1.9 + (i % 3) * .12;
        stakePlaces.push({ x: seg[0] + (seg[2] - seg[0]) * t + nx * off,
          z: seg[1] + (seg[3] - seg[1]) * t + nz * off, nx, nz });
      }
      // 写真の乱杭は横木二段で結ばれる。四本分ずつ継ぎ、門の口へ渡さない。
      for (let i = 0; i < n - 1; i += 4) {
        const a = stakePlaces[stakePlaces.length - n + i];
        const b = stakePlaces[stakePlaces.length - n + Math.min(i + 4, n - 1)];
        const dx = b.x - a.x, dz = b.z - a.z, span = Math.hypot(dx, dz);
        const ay = W.heightAt(a.x, a.z), by = W.heightAt(b.x, b.z);
        for (const h of [.28, .65]) box((a.x + b.x) / 2, (ay + by) / 2 + h,
          (a.z + b.z) / 2, Math.hypot(span, by - ay) + .16, .1, .24,
          Math.atan2(-dz, dx), Math.atan2(by - ay, span), 0x665b48);
      }
      // 岡崎の乱杭に掛けた戸板。連続壁にせず、所々だけ横木へ立て掛ける。
      // 上端を杭へ寄せ、裏の桟を町側に向ける。門の両脇の短い列は空ける。
      if (len > 20) for (let i = 7; i < n - 3; i += 13) {
        const a = stakePlaces[stakePlaces.length - n + i];
        const rot = Math.atan2(-nz, nx), lean = .24, h = 1.35;
        const px = a.x + nx * .22, pz = a.z + nz * .22;
        const y = W.heightAt(px, pz) + h / 2;
        for (let j = 0; j < 4; j++) {
          const u = (j - 1.5) * .25;
          box(px - nz * u, y, pz + nx * u, .075, h, .242, rot, lean,
            [0x8b795c, 0x796950, 0x948064, 0x73634c][j]);
        }
        for (const dy of [-.4, .4]) {
          const off = -.075 - Math.sin(lean) * dy;
          box(px + nx * off, y + Math.cos(lean) * dy, pz + nz * off,
            .09, .09, 1.05, rot, lean, 0x5d503e);
        }
      }
      // 写真の板塀は浅い笠板を掛け、尖った外の乱杭とは作りを分ける。
      castleBoardFence(W, seg, { h: 2.1, boardCap: true, boardSeams: true, batch });
      const rot = Math.atan2(-(seg[3] - seg[1]), seg[2] - seg[0]);
      // 屋敷側の横桟と控え柱。横桟は狭間より下と上に置く。
      for (const h of [.35, 1.98]) {
        const nRail = Math.ceil(len / 3.5);
        for (let i = 0; i < nRail; i++) {
          const t = (i + .5) / nRail;
          const px = seg[0] + (seg[2] - seg[0]) * t - nx * .16;
          const pz = seg[1] + (seg[3] - seg[1]) * t - nz * .16;
          box(px, W.heightAt(px, pz) + h, pz, len / nRail + .05, .11, .12, rot, 0, 0x594e3e);
        }
      }
      for (let u = 1.7; u < len - .8; u += 3.5) {
        const t = u / len, px = seg[0] + (seg[2] - seg[0]) * t;
        const pz = seg[1] + (seg[3] - seg[1]) * t;
        const ax = px - nx * 1.15, az = pz - nz * 1.15;
        const bx = px - nx * .16, bz = pz - nz * .16;
        const ay = W.heightAt(ax, az) + .08, by = W.heightAt(px, pz) + 1.94;
        const run = Math.hypot(bx - ax, bz - az), rise = by - ay;
        box((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2,
          Math.hypot(run, rise), .13, .13, Math.atan2(-(bz - az), bx - ax),
          Math.atan2(rise, run), 0x6c604b);
      }
      solidRect((seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2, len, .25,
        Math.atan2(-(seg[3] - seg[1]), seg[2] - seg[0]));
    }
    gate(x0, z0);
    // 同じ十一軒を、道と中庭を挟む屋敷の並びへ。入口から奥まで道幅を残す。
    for (let i = 0; i < (side === 1 ? 6 : 5); i++) {
      const x = -69 - Math.floor(i / 2) * 17, z = z0 + (i % 2 ? 6.5 : -6.5);
      const w = i % 3 ? 7 : 10, rot = i % 2 ? Math.PI : 0, mainHouse = i % 3 === 0;
      hut(W, x, z, w, 5, rot,
        { ita: true, boardRoof: true, boardRoofColors, weatheredBoards: true,
          wall: mainHouse ? 0xb0a58d : 0x7e7464,
          h: mainHouse || SETTINGS.quality === 'high' ? 2.6 : 2.4, batch,
          // 一乗谷の復原主殿を手掛かりにした推定（出所は雑賀の参照記録）。
          // 室内の形・材質・襖と障子の開閉は既存の平屋の仕組みを共用する。
          // 付属の長屋も外形だけの塞がった箱にせず、土間・板間・寝所へ入れる。
          // 梁下へ弓掛けが納まる高さを取り、戸口と板戸は共通の仕組みを使う。
          interior: { name: mainHouse ? '雑賀の屋敷' : '雑賀の長屋',
            kind: mainHouse ? 'yashiki' : 'nagaya', profile: 'anegawa', team: 1,
            // 高の付属長屋七棟も雑賀用の寝所を共用。筵・弓・箱を板床へ載せ、
            // 薄い筵を歩けるようにし、箱を壁際へ寄せて中央の通路を空ける。
            ...(mainHouse ? { interiorUse: 'saikaHouse' }
              : SETTINGS.quality === 'high' ? {
                interiorUse: 'saikaBarracks',
                // 付属長屋七棟は窓の指定がなく、閉じた板戸の奥が四方とも板壁だった。
                // 寝所の左右に連子窓を一つずつ補う用途からの推定（雑賀の参照記録）。
                // 奥の弓掛けと手前の箱・間仕切りを避け、筵より上で採光する。
                // 外壁・内壁・格子・当たりには共通処理で同じ開口を渡す。
                windows: [
                  ...[-1, 1].map(s =>
                    ({ face: 'x', s, t: -.8, w: .8, y0: 1.45, y1: 1.95 })),
                  ...saikaBarracksEntryWindows(5),
                ],
              } : {}),
            // 一乗谷の復原武家屋敷を用途の手掛かりとした推定。雑賀当日の窓割りは不明。
            // https://asakura-museum.pref.fukui.lg.jp/site/walk
            // 正面の格子を暗い板へ貼らず、外壁・内壁・当たりに同じ開口を渡す。
            // 戸口の左右への引き代を空け、既存の連子・窓枠・採光を使い回す。
            ...(mainHouse ? { windows: [
              ...[-1, 1].map(s => ({ face: 'z', s: 1, t: s * w * .29, w: 1.1, y0: 1.175, y1: 1.825 })),
              ...houseSideWindows(5),
            ] } : {}) } });
      if (mainHouse) houseFront(x, z, w, rot);
      const s = i % 2 ? 1 : -1;
      yardFence(x - 7.5, z0 + s * 3, x - 7.5, z0 + s * 10.5);
      yardFence(x - 7.5, z0 + s * 3, x - 2, z0 + s * 3);
      yardFence(x + 2, z0 + s * 3, x + 7.5, z0 + s * 3);
      if (i === 1 || i === 3) well(x + 6.5, z0 + s * 9.4);
      // 一軒おきに材木覆いを置く。井戸と中央の道から離し、庭の隅に収める。
      if (i % 2 === 0) {
        timberCover(x + 6, z0 + s * 8.7, 1.6, 2.4);
        if (i === 0) workBench(x + 3, z0 + s * 9.1);
      }
      else for (let j = 0; j < 4; j++) {
        const px = x + 6.4, pz = z + (j - 1.5) * .25;
        box(px, W.heightAt(px, pz) + .18, pz, 1.2, .24, .19, 0, 0, 0x786044);
      }
    }
    if (SETTINGS.quality === 'high') {
      // 市公開の雑賀衆ガイド二頁では、西の砂地では漁業・海運が盛んだった。
      // 武家屋敷だけに見せず、集落の庭の空きへ網干しを補う。位置・形は復元。
      // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
      // 囲い・家・井戸・中央の道から離す。既存の箱と静物の束を使い、当たりは足さない。
      const x = -114, z = z0 - 6.5;
      const y = Math.max(W.heightAt(x - 1.6, z), W.heightAt(x + 1.6, z));
      for (const dx of [-1.6, 1.6]) {
        const ground = W.heightAt(x + dx, z);
        box(x + dx, (ground + y + 1.8) / 2, z, .09, y + 1.8 - ground, .09);
      }
      box(x, y + 1.7, z, 3.5, .08, .08, 0, 0, 0x7b6b50);
      // 縄は面で塞がず、小さな網目を残す。中央が少したるむよう横糸を分ける。
      for (let i = 0; i <= 8; i++) {
        const dx = (i - 4) * .36, sag = .14 * (1 - (dx / 1.44) ** 2);
        box(x + dx, y + 1.08 - sag, z, .018, 1.18, .018, 0, 0, 0x8b8065);
      }
      for (let row = 0; row < 6; row++) for (let i = 0; i < 8; i++) {
        const ax = (i - 4) * .36, bx = ax + .36;
        const ay = y + .49 + row * .236 - .14 * (1 - (ax / 1.44) ** 2);
        const by = y + .49 + row * .236 - .14 * (1 - (bx / 1.44) ** 2);
        box(x + (ax + bx) / 2, (ay + by) / 2, z,
          Math.hypot(.36, by - ay), .018, .018, 0, Math.atan2(by - ay, .36), 0x8b8065);
      }
    }
    rt.scene.add(nobori(W, x0 - 2, z0 + 5, 'yatagarasu', 5));
  }
  // 尖らせた木杭の形と材質を全周で共有。一回の描画で済ませる。
  const shaft = new THREE.CylinderGeometry(.055, .085, 1.05, 5);
  shaft.translate(0, .425, 0);
  const tip = new THREE.ConeGeometry(.055, .25, 5); tip.translate(0, 1.075, 0);
  const stakeGeo = mergeGeometries([shaft, tip]); shaft.dispose(); tip.dispose();
  const stakes = new THREE.InstancedMesh(stakeGeo,
    litWood({ color: 0x75644d }), stakePlaces.length);
  const pose = new THREE.Object3D();
  if (performance.now() - tY > 80) { yield; tY = performance.now(); }
  for (let i = 0; i < stakePlaces.length; i++) {
    const p = stakePlaces[i];
    pose.position.set(p.x, W.heightAt(p.x, p.z), p.z);
    pose.rotation.set(p.nz * .14, i * 2.4, -p.nx * .14);
    pose.scale.set(1, .85 + (i % 5) * .07, 1); pose.updateMatrix();
    stakes.setMatrixAt(i, pose.matrix);
  }
  stakes.instanceMatrix.needsUpdate = true; stakes.castShadow = stakes.receiveShadow = true;
  rt.scene.add(stakes);
  const mesh = new THREE.Mesh(mergeGeometries(gateParts),
    new THREE.MeshLambertMaterial({ vertexColors: true }));
  for (const g of gateParts) g.dispose(); cube.dispose(); cubeFlat.dispose();
  gateParts.length = 0;   // 11/27 クラウド29（K564）：まとめた後の部品の形を手放す（box の閉包が残ると配列ごと生き、雑賀で七百余りの形が残っていた。見た目は同じ）
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true; rt.scene.add(mesh);
  yield 1; yield* finalizeSimpleBatchK(rt, batch);
}
// 鈴木孫一が籠った弥勒寺山（今の秋葉山）の陣。小雑賀川の西、川下寄りの独り山（docs/battle_refs/saika.md）。
// 天守も石垣も無い土の山の陣：頂を削って柵で囲み、井楼と八咫烏の幟。川へ向く東に坂の虎口。
// 柵・井楼の寸法は復元。遊ぶ所（高岸より東）からは遠く、当たりは足さない。
const K168MIROKU = !/[?&]nok168miroku/.test(globalThis.location?.search || '');
function saikaMiroku(rt) {
  const W = rt.world, batch = makeSimpleBatch(), { x, z } = MIROKU, R = MIROKU.top + 2.4;
  const ring = [];
  const L = MIROKU.L, N = L ? 16 : 10;
  if (L) {
    // 東の真ん中の一間（虎口）の南の端から、南・西・北と回って北の端まで
    const P = 4 * L + 2 * Math.PI * R, gate = 5.8;
    for (let i = 0; i <= N; i++) {
      let u = gate / 2 + i / N * (P - gate), q;
      if (u <= L) q = [R, u];
      else if ((u -= L) <= Math.PI * R) q = [Math.cos(u / R) * R, L + Math.sin(u / R) * R];
      else if ((u -= Math.PI * R) <= 2 * L) q = [-R, L - u];
      else if ((u -= 2 * L) <= Math.PI * R) q = [-Math.cos(u / R) * R, -L - Math.sin(u / R) * R];
      else q = [R, -L + u - Math.PI * R];
      ring.push([x + q[0], z + q[1]]);
    }
  } else for (let i = 0; i <= 10; i++) {
    const a = i / 10 * Math.PI * 2 + .3;
    ring.push([x + Math.cos(a) * R, z + Math.sin(a) * R]);
  }
  for (let i = 0; i < N; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    // 東（川の側）の一間を虎口として空ける。
    if (!L && (ax + bx) / 2 > x + R * .85) continue;
    castleBoardFence(W, [ax, az, bx, bz], { h: 2.1, boardCap: true, batch });
    // 12/06 クラウドわ K168：頂の柵の輪は形だけで当たりが無く、山を越える組や本人が柵を素通りした（collide_audit 雑賀の疑い13のうち11）
    //   → 柵の線に細い当たり（東の虎口は空いたまま・鉄砲は柵越しに撃てる高さ。?nok168miroku で前）
    //   弾の高さは決めない（柵の際二m半の内から撃つ弾は柵に止まらない・projectile_cover の auto）
    if (K168MIROKU) solidSeg(ax, az, bx, bz, 0.15);
  }
  // 1/02 クラウド 雑賀の持ち主（docs/specs/shijitsu/saika.md 6 章・K1985）：頂の東に土塁の跡（約30m・訪問記）。
  //   虎口の左右の柵の内へ二間ずつ低い土塁を沿わせ、柵の足元を盛る（縮めた山に合わせ約23m）。
  //   同じ batch に入れ、描くのは土塁の材一つ分。当たりは足さない（弾よけの盛り土だけ・遊ぶ所から遠い）。?k0102dorui=0 で前
  if (!/[?&]k0102dorui=0/.test(globalThis.location?.search || '')) {
    for (const i of L ? [0, 1, N - 2, N - 1] : [0, 1, 7, 8]) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1], mx = (ax + bx) / 2 - x, zz = (az + bz) / 2 - z, mz = zz - Math.max(-L, Math.min(L, zz));
      const ml = Math.hypot(mx, mz), nx = -mx / ml, nz = -mz / ml;
      // 頂は半径 top の平場。土塁の頂を柵の線より内へ二十cm 寄せ、切岸へ掛けない。
      dorui(W, [ax + nx * .5, az + nz * .5, bx + nx * .5, bz + nz * .5], nx, nz,
        { w: 2.2, h: .75, capEnds: true, closeBack: true, batch });
    }
  }
  finalizeSimpleBatch(rt, batch);
  const tower = yagura(W, x - 2, z + 1, { rot: EAST, height: 8.8, boarded: false, logFrame: true, mon: 'yatagarasu' });
  tower.traverse((obj) => { if (obj.isMesh) obj.userData.noBatch = true; });
  rt.scene.add(tower, hut(W, x - 4, z - 5, 6, 4.5, EAST,
    { ita: true, boardRoof: true, weatheredBoards: true,
      // 川岸の番所と同じ上がり床・弓掛けを使うため、梁下もそろえる。
      h: SETTINGS.quality === 'high' ? 2.7 : 2.6,
      interior: { name: '弥勒寺山の陣小屋', kind: 'bansho', profile: 'anegawa', interiorUse: 'saikaWatch', team: 1,
        windows: saikaWatchWindows(6, 4.5) } }));
  for (const [dx, dz] of [[4, -6], [5, 5], [-6, 6]]) rt.scene.add(nobori(W, x + dx, z + dz + Math.sign(dz) * L * .8, 'yatagarasu', 6));
}
// 柵の内の鉄砲衆の作業場（docs/books/sengoku_tensho_03.md「雑賀・根来が出る戦：鉄砲衆の陣を作業場に（大釜・弾を鋳る火）」。imac-own3 11/15）。
// 鉄砲の列の後ろ、真ん中の道を外した所に、鉛を溶かす大釜を三つ石に据えて火を焚く。当たりは足さない。位置は推定。
function saikaFoundry(rt) {
  const W = rt.world, x = -59, z = 8, y = W.heightAt(x, z);
  rt.scene.add(campfire(W, x, z));
  // 11/21 K564（iPhone 高の描く回数）：石三つ・大釜・板・笊を六つ描かず、色を頂点に持たせた一つの形にまとめる（見た目は同じ）
  const parts = [], col = new THREE.Color();
  const add = (geo, hex, px, py, pz) => {
    const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    g.translate(px, py, pz); col.setHex(hex);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); parts.push(g);
  };
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    add(new THREE.DodecahedronGeometry(0.2, 0), 0x5d574d, x + Math.cos(a) * 0.42, y + 0.14, z + Math.sin(a) * 0.42);
  }
  add(new THREE.CylinderGeometry(0.46, 0.32, 0.42, 10, 1, true), 0x24211f, x, y + 0.52, z);
  // 弾を流す型の板と、冷ます鉛玉の笊（笊は低い円盤）
  add(new THREE.BoxGeometry(0.9, 0.08, 0.35), 0x6b5640, x + 1.2, y + 0.06, z + 0.3);
  add(new THREE.CylinderGeometry(0.32, 0.26, 0.1, 10), 0x9a8257, x - 1.1, y + 0.05, z - 0.4);
  const merged = mergeGeometries(parts); for (const g of parts) g.dispose();
  rt.scene.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  W.addFire(x, z, { size: 0.55, h: 0.12, lightRadius: 8 });
}
// 資料本の弾除け用竹束に合わせ、縦に束ねた竹を横木と縄で支える。
// この川岸の四枚だけ同じ形を使い、ほかの戦の竹束は変えない。
function bankTabaGeo() {
  const parts = [], color = new THREE.Color();
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    color.setHex(hex);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(g);
  };
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 0.36;
    // 太い七本の筒から、外周十二本・内周六本・芯の細竹へ。同じ束幅と高さを保つ。
    for (let i = 0; i < 19; i++) {
      const angle = i < 12 ? i * Math.PI / 6 : (i - 12) * Math.PI / 3;
      const radius = i < 12 ? .14 : i < 18 ? .07 : 0;
      const sx = x + Math.cos(angle) * radius;
      const sz = -0.04 + Math.sin(angle) * radius;
      // 11/6 c0443（八1）：切り口が全部同じ五角に見えた。丸い八角にし、太さと丈を一本ずつ違える
      const h = 1.5 - ((k * 7 + i * 5) % 9) * 0.012, rr = 0.029 + ((k * 5 + i * 3) % 4) * 0.003;
      // 12/26 クラウド 雑賀の持ち主（重さ・一束 8936 三角×四束）：内の七本は外周十二本に囲まれて側がほぼ見えないので側だけ六角に（上の切り口は八角のまま・?k1226tb=0 で前）
      const stalk = new THREE.CylinderGeometry(rr, rr + 0.002, h, K1226TB && i >= 12 ? 6 : 8, 1, true);
      stalk.translate(sx, h / 2, sz); add(stalk, [0x86844a, 0x78783f, 0x908a50, 0x7e7a44][(i + k) % 4]);
      const rim = new THREE.RingGeometry(rr * .72, rr, 8);
      rim.rotateX(-Math.PI / 2); rim.translate(sx, h, sz); add(rim, [0xb8a676, 0xa89a6a, 0xc4b27e][(i + k) % 3]);
      const mouth = new THREE.CircleGeometry(rr * .72, 8);
      mouth.rotateX(-Math.PI / 2); mouth.translate(sx, h - .045, sz); add(mouth, 0x443e25);
      // 表へ出る竹だけ二段の節を付け、結合した一つの形を四つの竹束で共有する。
      if (i < 12) for (const y of [.5, 1.02]) {
        // 節の輪は竹より四mm 太いだけで、蓋は竹の中に隠れる＝蓋を描かない（一束 -1920 三角・見た目は同じ・?k1226tb=0 で前）
        const node = new THREE.CylinderGeometry(rr + .004, rr + .004, .02, 8, 1, K1226TB);
        node.translate(sx, y + (i % 3) * .025, sz); add(node, 0x96905a);
      }
    }
    for (const y of [0.27, 0.76, 1.24]) {
      const rope = new THREE.TorusGeometry(0.175, 0.018, 4, 10);
      rope.rotateX(Math.PI / 2); rope.translate(x, y, -0.04); add(rope, 0xc2ac79);
    }
  }
  for (const y of [0.35, 1.08]) {
    const rail = new THREE.CylinderGeometry(0.04, 0.045, 1.82, 6);
    rail.rotateZ(Math.PI / 2); rail.translate(0, y, -0.24); add(rail, 0x8a8650);
  }
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  for (const x of [-0.6, 0.6]) {
    direction.set(0, 1.22, -1.1);
    const brace = new THREE.CylinderGeometry(0.04, 0.05, direction.length(), 6);
    brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, direction.normalize()));
    brace.translate(x, 0.61, 0.69); add(brace, 0x8a8650);
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}
// 倒れた者や後送された者は、守りの列に数えない。
const bankReady = (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.group?.routed;
const SK_RG_OFF = typeof location !== 'undefined' && /[?&]k1226rg=0(&|$)/.test(location.search);
// 画面外の知らせは後陣で受け、そこから実際に走る使番が本人へ届ける。
// 使番が討たれても任務の段は待たせない。
function report(rt, text) {
  sendOrder(rt, REPORT_FROM, rt.player.u, { id: 'saikaReport', apply() {
    if (rt.flags.ending || rt.over || !rt.player.u.alive) return;
    rt.say('伝令', text, 5);
    battleEvent(rt, EVENT_MESSENGER, rt.player.u.pos, rt.flags.hori, 0, false, text);
  } }, { team: 0, faction: 'oda', name: '山手の使番' });
}
// 竹束の見える幅と高さだけで矢玉を遮る。束の隙間や上を通る弾は止めない。
function syncTabaCover(rt) {
  for (const tb of rt.flags.bankTabas) {
    const s = tb.saikaSolid, rot = tb.rot + Math.PI;
    s.x = tb.x; s.z = tb.z; s.c = Math.cos(rot); s.s = Math.sin(rot);
    const dx = Math.abs(s.c) * s.hw + Math.abs(s.s) * s.hd;
    const dz = Math.abs(s.s) * s.hw + Math.abs(s.c) * s.hd;
    s.x0 = s.x - dx; s.x1 = s.x + dx; s.z0 = s.z - dz; s.z1 = s.z + dz;
    s.yTop = rt.world.heightAt(s.x, s.z) + s.missileH;
  }
}
// 杭抜きは手が空いた間だけ進む。一人なら倍の時間を掛け、応戦しても引いた分は残す。
function canWork(u, a) {
  // 遠い敵を覚えているだけでは手を止めない。実際に応戦する間は縄を引けない。
  return bankReady(u) && !u.saikaBucket && !u.atk && !u.swing && !u.stagger &&
    // 11/28 17:50 UTC クラウド 雑賀の持ち主（K582 一段目の延び・描かずの通し _saika_s1trace.mjs）：二列の組は小旗の東へ四〜五m 伸びて立ち、
    //   縄に届く三m の内は0〜1人＝引く手が半分で一本に二十秒あまり。縄の届く間を四・五m に（組は動かさない）
    Math.hypot(u.pos.x - a.workAt.x, u.pos.z - a.workAt.z) < 4.5 &&
    !(u.target && bankReady(u.target) && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6));
}
function workHands(rt, a) {
  let hands = 0;
  a.rope.visible = false;
  // 本人が小旗を守る間だけ組の作業を進める。後陣に立ったまま三か所とも済ませない。
  // 敵を迎える十六歩の範囲は残し、離れても引いた分は失わない。
  // 11/21 K582（携帯 act bot 1740-2：二か所目の小旗へ本人が十八m より寄れず 103→491秒 杭が進まず、そのまま倒れた）：
  //   本人が来ないまま二分進まなければ、組だけで縄を引き始める（K203 本人が何もしなくても物語は進む）。一度始めたらその杭は続ける。
  //   11/28 13:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分・描かずの通し：三か所目 (-19,18) の小旗から二十四m の中の杭 (-19,-6) で本人が斬り合ったまま
  //   118→205秒 杭が0％のまま＝一段目が二百秒に延びる元）：待つのを二分→四十五秒に（本人が隣の杭で敵を抑えているのも守りのうち）
  if (!a.selfWork && rt.t - (a.workHelpAt ?? rt.t) > 45) a.selfWork = true;
  //   11/28 17:55 UTC 同じ持ち主（描かずの通し：一本目の杭 (-19,-22) で斬り合う本人から二本目の小旗まで二十一〜二十四m で、組が四十五秒待った）：
  //   守りの間を十六→二十六m に（杭の間は十八m。隣の杭で敵を抑える本人も守りに数える）
  if (!a.selfWork && Math.hypot(rt.player.u.pos.x - a.workAt.x, rt.player.u.pos.z - a.workAt.z) >= 26) return 0;
  for (const g of rt.flags.workParties) for (const u of g.units) {
    if (g !== rt.flags.workers && u.type !== 'ashigaru') continue;
    if (!canWork(u, a)) continue;
    hands++;
    if (!a.rope.visible) {
      const v = a.rope.geometry.attributes.position;
      const tug = Math.sin(rt.t * 3) * 0.08;
      v.setXYZ(0, a.x, rt.world.heightAt(a.x, a.z) + 0.7, a.z);
      v.setXYZ(1, u.pos.x + tug, u.pos.y + 0.8, u.pos.z);
      v.needsUpdate = true; a.rope.visible = true;
    }
  }
  return hands;
}
// 縄を引いた分は本人と作業兵で共有する。応戦や離れた後も続きから引ける。
// 竹束の見回りも途中から再開する。共通の長押しや他の戦には持ち込まない。
function installSaikaWork(rt) {
  const updateHold = rt.updateHold, dispose = rt.dispose;
  rt.updateHold = function (dt, input) {
    // 手当ての専用札は、近くの杭や竹束より先に共通処理へ渡す。
    if (input.key('TreatWound') || this.hud.workHoldId === 'bandage')
      return updateHold.call(this, dt, input);
    const F = this.flags, it = this.nearestInteract();
    const a = F.step === 1 && F.stakes[F.workIndex];
    const cover = F.step === 4 && !F.cover && it?.id === 'cover';
    if (!cover && (!a || a.pulled || it?.id !== 's' + a.i)) return updateHold.call(this, dt, input);
    const u = this.player.u, hurt = this.headHoldTaken !== this.stats.taken;
    this.headHoldTaken = this.stats.taken;
    const held = input.key('KeyE') || this.hud.workHoldId === it.id;
    // 馬の上でも杭の縄と竹束の作業はできる（乗ったまま押しても進まず、迷わせていた）。
    if (!held || !u.alive || this.over || F.ending ||
        u.moving || u.pAtk || u.swing || u.stagger || this.player.guard || input.left || hurt) {
      this.holdT = 0; this.holdId = null; this.holdPct = 0;
      return;
    }
    this.holdT = (cover ? F.coverWorkT : a.workT) || 0; this.holdId = it.id;
    updateHold.call(this, dt, input);
    if (cover) { if (!F.cover) F.coverWorkT = this.holdT; }
    else if (!a.pulled) a.workT = this.holdT;
  };
  rt.dispose = function () {
    this.updateHold = updateHold; this.dispose = dispose;
    return dispose.call(this);
  };
}
function crowTex() {
  return customFlag('yatagarasu', (g) => {
    g.translate(64, 84); g.scale(40, 40);
    g.beginPath(); g.ellipse(0, 0.05, 0.5, 0.36, -0.2, 0, Math.PI * 2); g.fill();          // 胴
    g.beginPath(); g.arc(0.42, -0.36, 0.2, 0, Math.PI * 2); g.fill();                       // 頭
    g.beginPath(); g.moveTo(0.58, -0.42); g.lineTo(0.9, -0.34); g.lineTo(0.58, -0.28); g.closePath(); g.fill();   // 嘴
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-0.1, -0.1); g.quadraticCurveTo(-0.5, -0.9 * (sd > 0 ? 1 : 0.8), -0.95, -0.55 + sd * 0.1); g.quadraticCurveTo(-0.55, -0.2, -0.2, 0.2); g.closePath(); g.fill(); }   // 翼
    g.beginPath(); g.moveTo(-0.45, 0.2); g.lineTo(-0.95, 0.5); g.lineTo(-0.5, 0.36); g.closePath(); g.fill();   // 尾
    g.lineWidth = 0.07;
    for (const dx of [-0.12, 0.04, 0.2]) { g.beginPath(); g.moveTo(dx, 0.35); g.lineTo(dx - 0.05, 0.85); g.stroke(); }   // 三本の足
    g.fillStyle = '#e9e3d4'; g.beginPath(); g.arc(0.48, -0.4, 0.05, 0, Math.PI * 2); g.fill();   // 目
  });
}

// 外した桶の底を、歩行用の補間でなく実際に描く地面へ着ける。
// 配置時だけ全頂点を測る。桶の形・材質は三つの作業場で共用する。
function placeSaikaBucket(world, bucket, x, z, tilt = 0) {
  const p = bucket.geometry.attributes.position, c = Math.cos(tilt), s = Math.sin(tilt);
  let y = -Infinity;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i) * c - p.getY(i) * s;
    const py = p.getX(i) * s + p.getY(i) * c;
    y = Math.max(y, drawGroundAt(world, x + px, z + p.getZ(i)) - py);
  }
  bucket.rotation.z = tilt;
  bucket.position.set(x, y - .015, z);
}
// 弥勒寺山：裾は緩く、頂の下に帯曲輪の段と切岸。頂は削った平場。高さと広さは縮めた復元。
// 01/02 立身 K1985-saika9：史実の頂の高まりは南北に長い（約20×50m・docs/specs/shijitsu/saika.md）。丸い丘を南北へ 20m 引き延ばす
//   （L＝真ん中の尾根の片側。柵の輪は 19×39m・東西の幅と高さは同じ）。?k0102wa=0 で前の丸。saika/teppo_shu.js の MIROKU と同じ値
const MIROKU = { x: -116, z: 42, r: 26, top: 7, h: 14, L: /[?&]k0102wa=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 10 };
// 丘の尾根（南北の線分）からの遠さ。丘の内外・地面の色・木を避ける所は皆これを通る
function mirokuD(x, z) { return Math.hypot(x - MIROKU.x, Math.max(0, Math.abs(z - MIROKU.z) - MIROKU.L)); }
function mirokuHill(x, z) {
  const d = mirokuD(x, z);
  if (d >= MIROKU.r) return 0;
  const t = (MIROKU.r - d) / (MIROKU.r - MIROKU.top);
  const s = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  return MIROKU.h * (.5 * s(t / .6) + .5 * s((t - .75) / .12));
}
// 01/02 立身 K1985-saika2：史実の弥勒寺山（秋葉山 73m・比高 約65m）に対し、上の丘は 14m（四分の一）。
//   丘は柵・井楼・鉄砲衆・幟の場なので一つも動かさず、孫一の出曲輪として残し、その真後ろ（西）へ本山を史実の高さで足す。
//   高さは丘と本山の高い方を取る（足さない）＝丘の形は前と同じ。裾は後備え（-110,0）・集落（x -134 より東・z 118 より南）・川に掛からない楕円。
//   地面の端（x -230）より西の半分は、地図の外の野（farLift）で続ける＝形・描く回数・頂点は増えない。?k0102yama=0 で前
const K0102YAMA = !/[?&]k0102yama=0(&|$)/.test(globalThis.location?.search || '');
const YAMA = { x: -214, z: 44, rx: 110, rz: 96, h: 65 };
const YAMA_KATA = [[-206, 94, 66, 47], [-216, -2, 62, 36]];   // 北と南の肩の峰 [x, z, 裾の半径, 高さ]（一つの円い山にしない）
function yamaRho(x, z) {
  const ax = (x - YAMA.x) / YAMA.rx, az = (z - YAMA.z) / YAMA.rz, r = Math.hypot(ax, az);
  if (r >= 1 || r < .12) return r;
  // 尾根と谷：裾の外へは張り出さない（縮める側だけ）
  const a = Math.atan2(az, ax), k = Math.min(1, (r - .12) / .2);
  return r * (1 + k * (.05 * (1 + Math.sin(a * 3 + 2.3)) + .03 * (1 + Math.sin(a * 9 + r * 5))));
}
function yamaHill(x, z) {
  if (!K0102YAMA || x > YAMA.x + YAMA.rx || z < -66 || z > 162) return 0;
  const r = yamaRho(x, z);
  let h = 0;
  if (r < 1) {
    const u = Math.min(1, (1 - r) / .9);   // 頂は削った平場（およそ 22×19m）
    h = YAMA.h * (.35 * u * u * (3 - 2 * u) + .65 * Math.pow(u, 1.3));
  }
  for (const [kx, kz, kr, kh] of YAMA_KATA) {
    const d = Math.hypot(x - kx, z - kz) / kr;
    if (d >= 1) continue;
    const u = 1 - d, g = kh * u * u * (3 - 2 * u), m = 9, t = Math.max(0, Math.min(1, .5 + .5 * (g - h) / m));
    h = h * (1 - t) + g * t + m * t * (1 - t) * Math.min(1, Math.min(g, h) / 6);   // 鞍部をなだらかにつなぐ
  }
  return h;
}
// 山の内の割合（裾の外で0・少し登れば1）。砂の色を抜き、林を置く境に使う
function yamaIn(x, z) { return K0102YAMA ? Math.min(1, yamaHill(x, z) / 5) : 0; }
function height(x, z) {
  // 和歌川沿いの低地として復元。南東の仮の丘を川床へ重ねると、
  // 川下の水面まで約四メートルせり上がるため、局地は小起伏と公記の高岸だけにする。
  // 地形の手掛かり（寸法は推定）：国土交通省「和歌山平野の古地理変遷」
  // https://www.kkr.mlit.go.jp/wakayama/history/kinokawa/1.html
  let h = 0.35 * Math.sin(-z * 0.03 + 0.2) * Math.cos(x * 0.028) + 0.25 * Math.sin(x * 0.07 - z * 0.02);
  h += 3.2 / (1 + Math.exp((x - (BANK + 8)) / 0.7)) * Math.max(0, Math.min(1, (140 - Math.abs(z)) / 30));
  h += Math.max(mirokuHill(x, z), yamaHill(x, z));
  if (SETTINGS.quality === 'high') {
    // 作業場・戦列から離れた田の隙間だけ掘る。渡河の川床と高岸には触れない。
    h -= .24 * fieldDrain(x, z);
    // 雑賀荘の砂州・砂丘を手掛かりに、西の遠い後方だけへ低い砂の稜線を置く。
    // 寸法と形は復元。高岸・控え・集落・渡り道のある x >= -140 は従来の高さ。
    // 既存の地面へ織り込み、形や材質、当たりの壁は増やさない。
    // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
    // 稜線の寄与が零の戦列では、二つの正弦を求めない。高さは同じ。
    if (x < -140) {
      const edge = Math.min(1, (-140 - x) / 60);
      const ridge = .5 + .5 * Math.sin(x * .055 + .6 * Math.sin(z * .016));
      h += 1.1 * edge * edge * (3 - 2 * edge) * ridge * ridge;
    }
  }
  return h;
}
// 寄せ・一人称・揺れの後の実位置を守る。この戦の川底の杭は独自の形なので、
// 共通の建物判定だけでは視点が中へ入る。杭を抜いた口には補正を残さない。
// 近い区画だけ元の半透明描画へ戻す。ほかの杭と縄はまとめ描画を保つ。
// 配列の控えと書き込み先は設営時に用意し、切り替わった時だけ更新する。
function setSaikaRiverNear(shared, s, near) {
  const part = shared?.segs.get(s);
  if (!part || part.near === near) return;
  part.near = near;
  if (near) { part.posts.fill(0); part.rope.fill(0); }
  else { part.posts.set(part.postSource); part.rope.set(part.ropeSource); }
  shared.posts.instanceMatrix.needsUpdate = true;
  shared.rope.geometry.attributes.position.needsUpdate = true;
  s.mesh.children[0].visible = s.mesh.children[3].visible = near;
}
function installSaikaCamera(rt, fences) {
  const player = rt.player, updateCamera = player.updateCamera, dispose = rt.dispose;
  const W = rt.world, direction = new THREE.Vector3(), corner = new THREE.Vector3();
  const game = rt.game, drawNow = game?.drawNow;
  // 描画なしでも、視点が面の内側だったかを数値で調べられる。
  const measure = rt.flags.saikaView = { groundGap: 0, waterGap: 0, inStake: false, lift: 0 };
  // 面の対角線を決め打ちせず、共通の描く地面と同じ頂点・面を測る。
  const groundY = (x, z) => drawGroundAt(W, x, z);
  const guardCamera = (camera) => {
    if (rt.game?.photo) return;
    camera.updateMatrixWorld();
    const p = camera.position;
    const ground = groundY(p.x, p.z), water = W.heightAt(p.x, p.z) + W.waterDepthAt(p.x, p.z);
    measure.groundGap = p.y - ground; measure.waterGap = p.y - water;
    measure.inStake = false;
    let y = Math.max(ground + 0.8, water + 0.8);
    // 視点の中心だけでなく、手前の描く面の四隅も地面・水面の外に保つ。
    // 視野角や縦横比を切り替えた直後の片側だけのめり込みを防ぐ。
    const hh = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
    for (let i = 0; i < 4; i++) {
      corner.set((i & 1 ? 1 : -1) * hh * camera.aspect, (i & 2 ? 1 : -1) * hh, -camera.near)
        .applyQuaternion(camera.quaternion);
      const x = p.x + corner.x, z = p.z + corner.z;
      y = Math.max(y, Math.max(groundY(x, z), W.heightAt(x, z) + W.waterDepthAt(x, z)) + 0.08 - corner.y);
    }
    const shared = rt.flags.saikaRiverShared;
    for (const s of fences) {
      if (!s.alive || !s.mesh?.parent) continue;
      const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
      const x = ax + dx * t, z = az + dz * t;
      // 杭列ごとの材質を準備時に作り、視点に近い列だけ薄くする。
      const distance = Math.hypot(p.x - x, p.z - z);
      const opacity = 0.16 + 0.84 * Math.max(0, Math.min(1, (distance - 1) / 4));
      const posts = s.mesh.children[0], rope = s.mesh.children[3];
      setSaikaRiverNear(shared, s, opacity < 1);
      posts.material.opacity = opacity; posts.material.depthWrite = opacity >= 1;
      posts.castShadow = opacity >= 1;
      rope.material.opacity = opacity; rope.material.depthWrite = opacity >= 1;
      // 傾いた杭と手前の切り口の余白も含め、重なる時だけ杭の上へ出す。
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < 1.1 ** 2) {
        measure.inStake = true;
        y = Math.max(y, W.heightAt(x, z) + 2.6);
      }
    }
    for (const a of rt.flags.stakes) {
      const bucket = a.bucket;
      if (!bucket) continue;
      const opacity = 0.18 + 0.82 * Math.max(0, Math.min(1, (p.distanceTo(bucket.position) - 1) / 3));
      bucket.material.opacity = opacity; bucket.material.depthWrite = opacity >= 1;
    }
    // 視点と本人の間を塞ぐ束だけ描かない。縄や竹の裏面が重なる半透明の壁を避ける。
    // 視線が外れた束は不透明に戻す。弾除けと兵の当たりは変えない。
    for (const tb of rt.flags.bankTabas) {
      const s = tb.saikaSolid, target = player.u.pos;
      const cx = (p.x - tb.x) * s.c - (p.z - tb.z) * s.s;
      const cz = (p.x - tb.x) * s.s + (p.z - tb.z) * s.c;
      const tx = (target.x - tb.x) * s.c - (target.z - tb.z) * s.s;
      const tz = (target.x - tb.x) * s.s + (target.z - tb.z) * s.c;
      const t = Math.abs(tz - cz) > 0.001 ? -cz / (tz - cz) : -1;
      const h = p.y + (target.y + 1.1 - p.y) * t - tb.m.position.y;
      const blocks = t >= 0 && t <= 1 && Math.abs(cx + (tx - cx) * t) < s.hw + 0.2
        && h > -0.1 && h < 1.75;
      // 視点の中心が外でも、すぐ脇の竹の切り口が大写しになる範囲は空ける。
      const inside = Math.abs(cx) < s.hw + 0.5 && Math.abs(cz) < s.hd + 1.2
        && p.y < tb.m.position.y + 2.15;
      tb.m.visible = !blocks && !inside;
      tb.m.material.opacity = 1; tb.m.material.depthWrite = true;
      tb.m.castShadow = tb.m.visible;
    }
    measure.lift = Math.max(0, y - p.y);
    if (!measure.lift) return;
    camera.getWorldDirection(direction);
    p.y = y; player.camPos.copy(p);
    direction.add(p); camera.lookAt(direction);
    camera.updateMatrixWorld();
  };
  player.updateCamera = function (dt, camera) {
    updateCamera.call(this, dt, camera); guardCamera(camera);
  };
  // 速回し後の直接描画は視点更新を通らない。描く直前にも同じ補正を通す。
  const guardedDraw = function (fresh, scene) {
    const current = this.battle === rt && (!scene || scene === rt.scene);
    if (current) guardCamera(this.camera);
    const result = drawNow.call(this, fresh, scene);
    // 寄った視点や地面を避けた後の行列で、足元の輪も投影し直す。
    // 直接描画の時だけ通し、普段の毎コマには重ねない。
    if (current && rt.ready && rt.hud.rt === rt && !this.photo) rt.hud.drawOverlay(rt);
    return result;
  };
  if (drawNow) game.drawNow = guardedDraw;
  rt.dispose = function () {
    if (game?.drawNow === guardedDraw) game.drawNow = drawNow;
    for (const s of fences) {
      s.mesh.children[0].material.dispose(); s.mesh.children[3].material.dispose();
    }
    for (const a of rt.flags.stakes) {
      a.bucket.material.dispose();
    }
    player.updateCamera = updateCamera; this.dispose = dispose;
    return dispose.call(this);
  };
}
// この川岸だけ、背後の初撃の待ち時間を延ばす。共通の受け流し判定を使う。
function installSaikaRear(rt) {
  const army = rt.army, rear = army.hooks.onRearApproach, dispose = rt.dispose;
  // 背後の敵は足音と方角で知らせる。水面へ黒い板状の補助影を重ねない。
  army.hooks.onRearApproach = (u, target) => {
    u.rearGraceUntil = army.time + 1.6;
    if (u.atk && !u.atk.ranged && !u.atk.bow) {
      u.atk.t = Math.max(u.atk.t, 1.6); u.atk.dur = Math.max(u.atk.dur, u.atk.t);
    }
    u.rearParryUntil = army.time + Math.max(u.atk?.t || 0, 1.6) + 1.4;
    army.play('step', u.pos, 0.9);
    if (rear) rear(u, target);
  };
  rt.dispose = function () {
    army.hooks.onRearApproach = rear; this.dispose = dispose;
    return dispose.call(this);
  };
}
function tickSaikaRear(rt) {
  const F = rt.flags;
  if (rt.over || F.ending || !rt.player.u.alive) return;
  if (rt.t < (F.saikaRearScanAt || 0)) return;
  F.saikaRearScanAt = rt.t + 0.15;
  const player = rt.player.u, p = player.pos;
  let nearest = null, distance = 9, approaching = false;
  for (const u of rt.army.units) {
    if (!bankReady(u) || u.team === player.team || u.noTarget || u.type === 'gun' || u.type === 'bow' ||
        !rt.army.behindOf(player, u) || Math.abs(u.pos.y - p.y) > 2) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d >= 9 || rt.army.wallBetween(p, -1, u.pos) || rt.army.terrainBlocks(p, u.pos)) continue;
    // 後ろにいるだけの控えや、味方と戦う敵を「迫る足音」にしない。
    // 本人の移動で距離が縮んだ時も鳴らさず、敵自身の歩く向きを見る。
    const closing = u.moving > 0.25 && ((p.x - u.pos.x) * u.vel.x + (p.z - u.pos.z) * u.vel.z) > d * 0.25;
    const striking = u.atk?.target === player || u.swing?.target === player && !u.swing.done;
    if (!closing && !striking) continue;
    if (d < distance) { nearest = u; distance = d; approaching = closing; }
  }
  if (!nearest) return;
  if (approaching && rt.t >= (F.saikaRearStepAt || 0)) {
    F.saikaRearStepAt = rt.t + 0.55;
    rt.army.play('step', nearest.pos, 0.35 + (9 - distance) * 0.07);
  }
  if ((F.saikaRearNoticeAt ?? -99) + 8 <= rt.t) {
    F.saikaRearNoticeAt = rt.t; rt.rearWindupT = rt.t;
    rt.hud.damageFrom(Math.atan2(nearest.pos.x - p.x, nearest.pos.z - p.z) - rt.player.yaw);
    rt.bark(approaching ? '後ろから足音！　振り向いて構えよ' : '背後に敵！　振り向いて構えよ', true);
  }
}
function moveGroup(g, to, facing, rt) {
  if (g.routed || !g.count) return;
  const withdrawing = rt && to.x >= -8 && g.retreatOnly && g.order === 'path' && g.path?.length;
  // fixed は初めの配置を守る指定。歩き始めた列は道幅に合わせて持ち場を詰める。
  g.fixed = false;
  g.pending = null; g.focus = null; g._gather = false; g.retreatOnly = false;
  // 使番の下知を戻す処理は行き先の座標を書き換える。任務の足場や杭の位置を共有しない。
  g.order = 'move'; g.dest = { x: to.x, z: to.z }; g.aggro = 6; g.formation = 'column'; g.colW = 2;
  // 本人だけ先に戻って次の段へ入っても、川にいる先手を杭へ直進させない。
  // 退き道を新しい持ち場まで結び、東岸へ着くまでは追撃を控える。
  if (withdrawing) {
    // 隊の中心が東岸へ出ても、後列はまだ川にいる。通過済みの口と竹束の迂回路を消さず延ばす。
    const end = g.path[g.path.length - 1];
    g.path.push(...withdrawRoad(rt, { x: end[0], z: end[1] }, to));
    g.order = 'path'; g.retreatOnly = true;
    g.roadColumn = true; g.followColumnRoad = true;
  } else if (rt && to.x >= -8) {
    const c = g.center();
    if (c.x < -8) {
      g.anchor.x = c.x; g.anchor.z = c.z; g.retreatOnly = true;
      // 後列も折れ曲がる道に沿わせ、先頭が東へ出た時に杭列を斜めに横切らせない。
      g.roadColumn = true; g.followColumnRoad = true;
      g.order = 'path'; g.path = [[c.x, c.z], ...withdrawRoad(rt, c, to)]; g.pathIdx = 0;
    }
  }
  g.onArrive = (q) => { q.order = 'hold'; q.retreatOnly = false; q.facing = facing; q.aggro = 10; q.formation = q.units.every((u) => u.type === 'gun' || u.type === 'bow') ? 'line' : 'yari'; };
}
// 東岸を見回り、杭抜きと川上・川下の寄せを援護する。道と到着処理は一度だけ作る。
function patrolBank(g, x, z) {
  // 見回りの下知を射手の盾になる判断で上書きさせない。兵ごとの移動と応戦は続ける。
  g.noAI = true;
  g.saikaPatrol = [{ x, z }, { x, z: -z }];
  g.saikaPatrolIndex = 0;
  g.fixed = false; g.order = 'move'; g.dest = g.saikaPatrol[0];
  g.formation = 'column'; g.colW = 3; g.aggro = 18; g.guardSight = 30; g.guardLeash = 10;
  const turn = (q) => {
    q.saikaPatrolIndex = 1 - q.saikaPatrolIndex;
    q.dest = q.saikaPatrol[q.saikaPatrolIndex]; q.onArrive = turn;
  };
  g.onArrive = turn;
}
// 杭抜きの間は見回りに出ず、今の作業場の東側で組を守る。
// 行き先は設営時に用意し、次の杭へ移る時だけ下知を替える。
function guardWork(g, a) {
  moveGroup(g, g.saikaWorkSupport ? a.workAt : a.guardAt, WEST);
  g.guard = true; g.guardSight = 18; g.guardLeash = 6;
  // 引き継ぐ組も二列で縄へ寄る。敵が近ければ従来どおり応戦する。
  if (g.saikaWorkSupport) g.onArrive = (q) => {
    q.order = 'hold'; q.facing = WEST; q.formation = 'column'; q.colW = 2; q.aggro = 6;
  };
}
// 初めからいる小組へ下知し、敵が途切れたら次の組が歩いて寄る。
// 行き先は準備時に作って使い回す。杭列の東側を通り、西岸の柵へは出さない。
function sendRaider(g, z, x = -11, focus = null) {
  if (g.routed || !g.count) return;
  g.bankCommitted = true;
  if (g.bankRelief || g._k1226nt) for (const u of g.units) u.noTarget = false;   // 控え（と K1226KR の川べりの組）は放つまで味方の狙いから外してある
  g.bankDest.x = x; g.bankDest.z = z;
  g.fixed = false; g.order = 'move'; g.dest = g.bankDest;
  g.focus = focus; g.aggro = 12; g.seekRange = 24;
  // 12/05 12:45 UTC 雑賀の持ち主（描かずの数え：杭の段 76〜116秒、控えの四組が五十〜百m を歩きで寄せ、本人の二十m 内に敵0の切れ目四十秒）：
  //   控えは駆け足で寄せる（数・強さ・道は同じ）
  g.formation = 'column'; g.colW = 2; g.speed = g.bankRelief || g.bankFast ? 4.4 : 3;
  // 12/25 クラウド 雑賀の持ち主（19:45 の跡：控えの要が一秒一m＝足並み待ちで杭の段の本人へ届かない。K1224PF は全部の寄せと退きの段に付けて 95% ✕）：控え四組だけ駆けて寄せる
  // 12/27 17:05 UTC 同じ持ち主（K1227ST・跡 _saika_flanktrace 二本目：竹束の段で放った二組の要は一秒一m あまり＝足並み待ちで、±46 から本人まで二十秒かかった）：竹束の段で放つ二組（bankFast）も駆けて寄せる（?k1227st=0 で前）
  if (K1224PFR && (g.bankRelief || K1227ST && g.bankFast)) g.paceFree = true;
  g.onArrive = g.bankArrive;
}
// 11/18 18:30 JST クラウド 雑賀の持ち主（描かずの数え：川べりの雑賀衆十八人が物見の段の41秒で崩れて川上へ逃げ去り、
//   杭の段の終わり〜渡河の初め（150〜230秒）に本人の十歩内の敵が0のまま八十秒）：崩れた川べりの寄せは、
//   東岸の道を四十歩より遠くまで逃げた所で旗の下へ一度だけ集まり、杭抜きの段で作業場と本人へ寄せ直す。兵は足さない（生き残りだけ・四人より少なければ立て直さない）。
// ▼の名：missionPin が今指す点の呼び名（字は短い場所の名だけ）。
function saikaFoeSign(rt, u) {
  const me = rt.player.u, p = me.pos;
  if (rt._triT !== rt.t) {
    rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
    const c = rt._triCand || (rt._triCand = []); c.length = 0;
    for (const v of rt.army.units) { if (!v.alive || v.team === me.team || v.isStruct) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 625) c.push(d, v); }
    // 選んだ距離だけ除外し、配列の切り出しと詰め直しを毎コマ六回行わない。
    for (let k = 0; k < 6 && c.length; k++) {
      let bi = 0;
      for (let j = 2; j < c.length; j += 2) if (c[j] < c[bi]) bi = j;
      if (c[bi] === Infinity) break;
      near.add(c[bi + 1]); c[bi] = Infinity;
    }
  }
  return u.target === me || u.atk?.target === me || rt._triNear.has(u);
}
function saikaPinName(rt, at) {
  const F = rt.flags;
  if (F.ending) return rt.player.u.pos.x <= -8 ? '中央の口' : '佐久間信盛の陣';
  if (rt.phase === 'tsutsumi') return '川下の堤';
  if (rt.phase === 'mono') return '川上の物見の場';
  if (F.step === 6) return at === REAR_CAMP_MOUTH || at === REAR_CAMP_IN ? '陣幕の口' : F.envoy?.units[0] && at === F.envoy.units[0].pos ? '雑賀の使者' : '佐久間信盛の陣';
  if (F.step <= 1) return '川べりの小旗';
  if ((F.step === 2 || F.step === 3) && rt.markers.some((m) => m.id === 'riverTurn')) return '中央の口';
  if (F.step === 2) return F.reached ? '西岸の高岸の下' : '西岸の足場';
  if (F.step === 3) return '東岸の旗';
  return '東岸の竹束';
}
function tickRaidRally(rt) {
  const F = rt.flags;
  if (F.step > 1 || !F.skirmish) return;
  for (const g of [F.skirmish, F.flanks[0], F.flanks[1]]) {
    if (!g || !g.routed || g.saikaRallied) continue;
    if (g._sRoutAt === undefined) g._sRoutAt = rt.t;
    if (rt.t - g._sRoutAt < 10) continue;
    const keep = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget && !u.surrender);
    if (keep.length < 4) { g.saikaRallied = true; continue; }
    // 本人や味方のそばでは立て直さない。四十歩より遠くへ逃げた者が四人そろった所に旗を立て、遅れた者もそこへ集める。
    const far = keep.filter((u) => Math.abs(u.pos.z) >= 40);
    if (far.length < 4) continue;
    let x = 0, z = 0;
    for (const u of far) { x += u.pos.x; z += u.pos.z; }
    x /= far.length; z /= far.length;
    g.saikaRallied = true; g.rallied = true;
    // 人数が初めの半分を切っているので、崩れの許しを外さないとすぐまた崩れる（共通の立て直しは四割五分が要る）。二度目の寄せは討たれるまで退かない。
    g.routed = false; g.wavered = false; g.morale = 60; g.noRout = true;
    g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.marching = false;
    g.anchor = { x, z }; g.facing = z > 0 ? Math.PI : 0; g._face = g.facing;
    for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.fleePathIdx = 0; u.keepReal = true; u.aiT = 0.3 + Math.random();
      if (!u.wpn || !u.wpn.parent) rt.army.drawSidearm?.(u); }   // 逃げる間に槍を捨てた者は脇差を抜いて戻る
    // 杭抜きの段なら次の見回り（tickRaiders）で本人と作業場へ寄せる。物見の段なら杭抜きの初め（stakes）の下知を待つ。
    g.bankCommitted = true; g.bankStep = -1; g.bankWorkUntil = 0;
    const L = keep.find((u) => u.banner) || keep[0];
    L.cheer = 1; rt.army.play?.('eshout', L.pos, 0.8);
  }
}
// K1227UP：川上の寄せ（±46 で待つ十五人）から足軽五人を一つの小組に移し、退き・竹束の段の本人へ駆けさせる（兵は足さない・組を移すだけ）
function saikaUpVanguard(rt, F, g, x, z) {
  const P = rt.player.u, pick = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && u.type === 'ashigaru').slice(0, 5);
  if (pick.length < 3) return;
  const ax = pick.reduce((s, u) => s + u.pos.x, 0) / pick.length, az = pick.reduce((s, u) => s + u.pos.z, 0) / pick.length;
  const sg = enemyGroup(rt, { faction: 'saika', name: '川上の雑賀の先駆け', anchor: { x: ax, z: az }, facing: 0, formation: 'yari', order: 'hold', aggro: 12, seekRange: 24, morale: 100,
    fleeDir: { x: 0, z: -1 } }, []);
  for (const u of pick) {
    g.units = g.units.filter((q) => q !== u); u.group = sg; u.slot = sg.units.length; sg.units.push(u);
    u.noTarget = false; u.takeNonPlayer = 0.12; u.target = null; u.atk = null; u.aiT = 0; u.settled = false;
  }
  g.initial = Math.max(1, (g.initial || 15) - pick.length); g._cntF = -1; if (g.leader && pick.includes(g.leader)) g.leader = g.units.find((u) => u.alive) || null;
  sg.initial = pick.length; sg._cntF = -1;
  Object.assign(sg, { k1227up5: true, noHunt: true, noGuard: true, noAI: true, noSleepFar: true, bankSide: '川上', bankArrive: g.bankArrive, fleePath: g.fleePath,
    bankDest: { x: -11, z: -18 }, bankFast: true, paceFree: true, focusMeFirst: true, focusMeRange: K1227VG ? 60 : 12, dmgMultPlayer: 0.6, bankHoldNR: true, noRout: true });   // K1227VG：本人を的にした後は六十m 内の者も道の味方より本人へ（跡で二人が五十m 先で味方を握ったまま）
  F.flanks.push(sg); F.raiders.push(sg);
  sendRaider(sg, z, x, Math.hypot(ax - P.pos.x, az - P.pos.z) < 24 ? P : null);
  sg.bankStep = F.step; sg.bankWorkUntil = rt.t + 8;
  rt.say('組頭', '川上から雑賀の槍が来る！　先に払え', 4);
}
function tickRaiders(rt, dt) {
  const F = rt.flags;
  if (F.step < 1 || F.step > 5) return;
  F.raidCheckT = (F.raidCheckT || 0) - dt;
  if (F.raidCheckT > 0) return;
  F.raidCheckT = 0.5;
  let near = false, available = false, next = null, nextDist = Infinity;
  const p = rt.player.u.pos;
  const work = F.step === 1 && F.stakes.find((a) => !a.pulled);
  const at = work ? work.guardAt : p;
  // 杭抜きの寄せは作業場を狙う。離れた本人を追って護衛の列まで連れ出さない。
  const focus = p.x >= -19 && p.x <= BACK.x + 28 && Math.abs(p.z) <= 72 &&
    (!work || Math.hypot(p.x - work.workAt.x, p.z - work.workAt.z) < 16) ? rt.player.u : null;   // 11/6 c0443（九2）：小旗の近くで守る本人にも寄せが来る（前は八歩内だけで、本人は一度も当たらなかった）
  // 杭抜きと渡河の間は東岸から迎える。西岸の柵へ敵味方を追い込まない。
  // 三つ目の杭の作業場所も杭列の東側にある。そこまで寄せを届かせる。
  // 11/18 21:55 UTC クラウド 雑賀の持ち主（描かずの数え：杭の段 81〜141秒の本人の討ち取り0）：小旗の近くで守る本人がいれば、寄せは護衛の立つ杭の東七歩でなく本人の足元へ。
  //   護衛の槍の列に先に当たって討ち尽くされず、本人と斬り合う（兵は足さない）
  const meet = work && focus ? p : at;
  // 本人が作業場で迎える間、護衛は縄の組の八歩内だけを守る（十八歩で先に出て寄せを討ち切らない）
  for (const g of F.escorts) if (g.guard && !g.saikaWorkSupport) {
    if (g.saikaSight0 === undefined) g.saikaSight0 = g.guardSight;
    g.guardSight = work && focus ? 8 : g.saikaSight0;
  }
  const x = Math.max(-19, Math.min(BACK.x + 28, meet.x));
  const z = Math.max(-72, Math.min(72, meet.z));
  for (const g of F.raiders) {
    if (g._sFarWalk && (F.step !== 1 || g.retreatOnly || g.routed)) { g._sFarWalk = false; g.noEngage = false; }
    if (g.retreatOnly) continue;   // 引く下知を出した組を、本人への寄せへ戻さない。
    let ready = false, distance = Infinity;
    for (const u of g.units) if (bankReady(u)) {
      // 寄せの控えは射手だけ残っても出す。出さないままだと残人数に数え続け、東岸の守りが終わらない。
      if (g.bankReserve || (u.type !== 'gun' && u.type !== 'bow')) ready = true;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      distance = Math.min(distance, d);
      // 射手や柵越しの敵は、斬り合いの切れ目を埋めたことにしない。
      if (u.type !== 'gun' && u.type !== 'bow' && d < 4.5 && Math.abs(u.pos.y - p.y) < 3 &&
          !rt.army.wallBetween(u.pos, -1, p)) near = true;
    }
    // 12/26 14:40 UTC クラウド 雑賀の持ち主（K1226KY・K1497・14:05 の【次の回】：描かずの跡 _saika_kuiyose で杭の段の芯「川べりの雑賀衆」十四人は本人の一〜九m に居ながら
    //   二十九〜四十一秒、本人が作業場へ歩いて着く前に味方の足軽（a）が十人を討ち、本人の討0）：本人が四十五m 内に来た寄せの組（本人が作業場へ歩く間も）は、本人でない者の傷を三割五分に（数・強さ・道・本人への刃は同じ）
    if (K1226KY) { const ky = F.step === 1 && distance < 45; if (ky !== !!g._k1226ky) { g._k1226ky = ky; for (const u of g.units) u.takeNonPlayer = ky ? 0.35 : undefined; } }
    if (!ready) continue;
    available = true;
    // 追加の寄せも初めからいる兵。切れ目が来るまで川べりの持ち場を守る。
    if (g.bankRelief && !g.bankCommitted) continue;
    // 後ろの二組は東岸の守りの山場に残す。現れる時も配置済みの兵が歩く。
    if (g.bankReserve) {
      // 11/5 fixc1732（九2）：④の初めに放つ（前は百二十八歩を歩いて、④の四十秒の間だれも来なかった）。
      //   退く間や③の竹束で放つと、深手の本人が「列を整える」を押せずに負けた（主人公のせいで無い負けにしない）。
      //   百歩を歩くと二十五秒かかる。退く太鼓（step 3）で川べりの外れ（±46）まで静かに寄せて槍を構えさせ、④で放つ。
      if ((F.step >= 3 || K1227UP && F.step === 2 && g.anchor.z < 0) && !g.bankStaged) {   // K1227UP：川上の組は渡河の段から ±46 へ寄せて待つ（百m を歩くと退きと竹束の三十秒に届かない）
        g.bankStaged = true;
        // 12/05 18:50 UTC クラウド 雑賀の持ち主（描かずの跡 chu）：寄せ際（±46）で待つ間に味方の見回りに狙われ、川上の組は十五人が四人に減って④の初めに崩れていた。
        //   放つ（④）まで味方の狙いから外したまま（下の放つ所で外す）
        g.fixed = false; g.order = 'move'; g.formation = 'column'; g.colW = 2; g.aggro = 4;
        g.dest = { x: -9, z: g.anchor.z > 0 ? 46 : -46 };
        const face = g.anchor.z > 0 ? Math.PI : 0;
        g.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.facing = face; q.aggro = 4; };
      }
      // 12/27 06:00 UTC クラウド 雑賀の持ち主（K1497・段3〈退きと竹束〉の本人の討0 が七本続く：_saika_chasetrace で柵の外の追手は高岸 x−36 の崖を降りられず
      //   〈公記「岸高く」〉、退きと竹束の三十秒は本人の二十m 内に敵0、組頭の「列を組む味方を守れ！敵は槍で払え！」に敵が来ない）：竹束の段に入った時に
      //   〈退き太鼓から〉本人の命が六割あれば、±46 へ寄せる川上の組だけを先に放つ（数・強さ・道は同じ・川下は今まで通り④で・竹束を整えても寄せは続く・?k1227up=0 で前）
      // 12/27 06:40 UTC 同じ持ち主（06:08 の跡：十五人を先に放つと退いた後の本人〈命六割〉が 81→11 まで削られ段3 で倒れた）：組ごと放たず、足軽五人だけを
      //   「川上の先駆け」の小組に分けて放つ（残る十人は今まで通り④で・兵は足さない・本人への刃六割・味方からの刃一割二分（味方が先に討ち尽くさない）・本人を先に狙う）
      // 12/27 17:00 UTC クラウド 雑賀の持ち主（K1227ST・K1497・16:15 の【次の回】(a)：跡 _saika_flanktrace で、±46 へ寄せた二組の要は ±46 に着いたが、
      //   兵は川上が (-9,-71) で道の味方を的に握ったまま落ち着き（settled・行き先無し）十人とも要の二十五m 後ろに残り、川下は (-9,56) で止まった
      //   →竹束の段で放つと本人まで六十〜七十五m を歩き、届くまで四十秒・届くと一度に十七人）：寄せ際で待つ間、本人でない的を捨て、要から八m より遅れた兵に持ち場を渡す
      //   （放つ所の下の寄せの兵と同じ手・数・強さ・道・放つ時は同じ・?k1227st=0 で前）
      if (K1227ST && g.bankStaged && g.bankReserve && g.anchor) for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.downed || u.dying) continue;
        if (u.target && u.target !== rt.player.u) { u.target = null; u.atk = null; u.aiT = 0; }
        if (!u.target && !u.moveTo && Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) > 8) { u.settled = false; u.moveTo = g.slotPos(u.slot, g.initial); u.aiT = 0; }
      }
      if (K1227UP && (F.step === 3 || F.step === 4) && g.bankReserve && g.anchor.z < 0 && !g.k1227up && rt.player.u.hp >= rt.player.u.maxHp * 0.6) { g.k1227up = true; saikaUpVanguard(rt, F, g, x, z); }
      if (F.step < 5 || rt.t < g.bankReleaseAt) continue;
      g.bankReserve = false; g.stay = false; g.bankStep = F.step; g.bankReleasedAt = rt.t;
      // 12/24 12:50 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_s5ready act：竹束の段 254秒に放った川上・川下の二組（十人・十五人）が ±30 で二十四秒動かず、
      //   278秒に一人も討たれないまま二組そろって背を向けて ±99 へ逃げ、段が三十秒で済んで本人の討0＝★「退屈」）：本人に届いて六割を討たれるまでは崩れない（数・強さ・道は同じ）
      if (K1224HR) { g.bankHoldNR = true; g.noRout = true; g.routed = false; g.morale = Math.max(g.morale || 0, 60); }
      for (const u of g.units) u.noTarget = false;
      // 11/6 c0443（九2・一3）：④の寄せは竹束の陰の本人へ打ちかかる（前は味方とだけ斬り合い、本人の命は 110 のままだった）
      // 12/05 14:40 UTC 雑賀の持ち主（K582 一戦4〜7分：描かずの跡で竹束の段の寄せが ±46〜74 の持ち場から本人を的にしたまま三十秒動かず、
      //   三十秒後の出し直しで歩きに落ちて段が八十秒）：本人が二十四m より遠い間は的を持たせず駆け足のまま寄せ、八秒で本人への寄せへ移す（数・強さ・道は同じ）
      g.bankFast = true;
      sendRaider(g, g.anchor.z > 0 ? 18 : -18, -2, distance < 24 ? rt.player.u : null);
      g.bankWorkUntil = rt.t + 8;
    }
    if (!g.bankCommitted) {
      if (distance < nextDist) { next = g; nextDist = distance; }
      continue;
    }
    // 最初の小組は作業場へ先回りする。本人がまだ後方でも行き先を変えない。
    if (rt.t < g.bankWorkUntil) continue;
    // 12/05 13:00 UTC 雑賀の持ち主（描かずの数え：杭の段 58〜118秒、本人を的にした寄せの兵が四十〜六十m 先で的だけ持って立ち止まり、
    //   本人の二十m 内に敵0の切れ目が四十秒）：本人から二十四m より遠い間は的を持たせず行き先へ歩かせ、寄ってから本人を的に（数・強さ・道は同じ）
    const gf = focus && distance < 24 ? focus : null;
    if (g.bankStep !== F.step || Math.hypot(g.bankDest.x - x, g.bankDest.z - z) > 3 || g.focus !== gf) {
      g.bankStep = F.step;
      sendRaider(g, z, x, gf);
    }
    //   遠い間は道の脇の味方に槍を向けて立ち止まらない（味方は遠い寄せを狙わないので、片方だけが向き合って四十秒立っていた）。杭の段だけ
    // 12/05 18:50 UTC 同じ持ち主：④（step 5）の寄せも、本人から遠い間に竹束の見回りと斬り合って四十二〜五十m 先で六十秒止まり、本人へ届かなかった（描かずの跡 chu 332〜400秒）→④も同じ
    // 12/26 13:40 UTC クラウド 雑賀の持ち主（K1226KF・K1497・11:55 の【次の回】：杭の段の寄せは厚くなったが本人の討 0・3・3＝寄せの兵が本人の脇の味方の足軽と先に組み合い、
    //   味方に討たれていた）：杭の段で本人を的にした組は、本人の十二m 内の兵は手前の味方より本人へ打ち込む（共通の focusMeFirst・田野・上田と同じ口。数・強さ・道は同じ）
    if (K1226KF) { const fm = F.step === 1 && gf === rt.player.u; if (fm !== !!g._k1226fm) { g._k1226fm = fm; g.focusMeFirst = fm; g.focusMeRange = fm ? 12 : undefined; } }
    // 12/27 10:00 UTC クラウド 雑賀の持ち主（K1227VG・K1497・act bot 0935 の段3 討0：跡 _saika_uptrace 二本目で「川上の雑賀の先駆け」五人は放った時に親の組と
    //   川上 (-9,-74) で味方と斬り合っていて、本人の七十五m 先で的を握ったまま三十秒動かず味方に討ち尽くされた）：先駆けは本人の二十四m 内に来るまで、杭と④の寄せと同じく
    //   道の味方に槍を向けず駆ける（数・強さ・道・本人への刃は同じ・?k1227vg=0 で前）
    const far = (F.step === 1 || F.step === 5 || (K1227VG && g.k1227up5)) && !gf;
    if (far !== !!g._sFarWalk) { g._sFarWalk = far; g.noEngage = far; g.aggro = far ? 2 : 12; }
    // 12/12 17:25 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_raidtrace3：杭の段 52〜120秒、寄せの控えの兵が持ち場 (-9,±80〜97) で
    //   四十〜六十m 先の味方を的に握ったまま行き先も持たず五十秒立ち、要（anchor）だけが本人へ駆けて組が届かなかった＝本人の二十五m 内の敵0）：
    //   寄せて行く組の兵は、十二m より遠い的（本人は除く）を捨てて組へ付いて歩く（数・強さ・道は同じ）
    //   跡 rt4：的を捨てても、落ち着いた（settled）まま行き先の無い兵は考えが回るまで四十秒あまり立っていた → 要から八m より遅れて行き先の無い兵には持ち場を渡す
    if (g.order === 'move') for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.downed || u.dying) continue;
      const t = u.target;
      if (t && t !== rt.player.u && (!t.alive || (g._sFarWalk && g.k1227up5) || t.pos && Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) > 12)) { u.target = null; u.atk = null; u.aiT = 0; }
      if (!u.target && !u.moveTo && Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) > 8) {
        u.settled = false; u.moveTo = g.slotPos(u.slot, g.initial); u.aiT = 0;
      }
    }
  }
  F.raidsSpent = !available;
  F.raidGapT = near ? 0 : (F.raidGapT || 0) + 0.5;
  // 六秒の切れ目で、残る組のうち実際に近い組へ下知する。
  // 寄せた組は本人を狙い続け、到着しただけで寄せを済ませない。
  // 十二秒の切れ目には、川上・川下に用意した四組から近い組を回す。
  // 兵や形を戦闘中に作らず、倒れた組を作り直さない。
  if (F.raidGapT >= 12 && !next && (F.step === 1 || F.step === 4)) {
    let relief = null, distance = Infinity;
    for (const g of F.bankRelief) {
      if (g.bankCommitted || g.routed) continue;
      for (const u of g.units) if (bankReady(u)) {
        const d = Math.hypot(u.pos.x - x, u.pos.z - z);
        if (d < distance) { relief = g; distance = d; }
      }
    }
    if (relief) {
      relief.bankStep = F.step;
      sendRaider(relief, z, x, focus);
      F.raidGapT = 0;
    }
  }
  if (F.raidGapT >= 6 && next) {
    next.bankStep = F.step;
    sendRaider(next, z, x, focus);
    F.raidGapT = 0;
  }
}
// すでにいる後陣・近い控えを先手へ回す。新兵は作らず、五秒ごとに見る。
function reinforceBank(rt, dt) {
  const F = rt.flags;
  if (F.step < 1 || F.step > 5) return;
  F.reinforceT -= dt;
  if (F.reinforceT > 0) return;
  F.reinforceT = 5;
  // 作業兵だけが倒れて、そばの護衛が手を貸さないまま終わるのを防ぐ。
  // 既存の組が歩いて引き継ぐ。将や射手は縄引きに数えず、新兵も足さない。
  const work = F.step === 1 && F.stakes[F.workIndex];
  if (work && !work.pulled) {
    let workers = 0;
    for (const g of F.workParties) for (const u of g.units)
      if (bankReady(u) && u.type === 'ashigaru') workers++;
    // 生存者がいても、後列や障害物で縄へ届かないと作業は止まる。
    // 本人が守って二十秒進まない時も、近くの護衛が歩いて引き継ぐ。
    const stalled = rt.t - (work.workHelpAt ?? rt.t) >= 20 &&
      Math.hypot(rt.player.u.pos.x - work.workAt.x, rt.player.u.pos.z - work.workAt.z) < (K1454 ? 26 : 16);   // K1454：組が引ける守りの間（26m）とそろえる（16〜26m で守る本人の時だけ引き継ぎが来なかった）
    if (workers < 2 || stalled) for (const g of F.escorts) {
      if (g.routed || F.workParties.includes(g)) continue;
      let hands = 0;
      for (const u of g.units) if (bankReady(u) && u.type === 'ashigaru') hands++;
      if (hands < 2) continue;
      g.saikaWorkSupport = true; F.workParties.push(g); guardWork(g, work);
      work.workHelpAt = rt.t;
      rt.say('組頭', '手の空いた者は縄へ！　残る者は槍で守れ', 4);
      break;
    }
  }
  let ready = 0;
  for (const g of F.escorts) for (const u of g.units) if (bankReady(u)) ready++;
  if (ready >= 10) return;
  for (const g of F.defenders) {
    if (g === F.workers || g === F.teppo || F.escorts.includes(g) || g.routed) continue;
    let hands = 0;
    for (const u of g.units) if (bankReady(u) && u.type !== 'gun' && u.type !== 'bow') hands++;
    if (hands < 2) continue;
    F.escorts.push(g);
    // 杭の東側を守る。渡河中に減った場合もまず東岸へ集める。
    const work = F.step === 1 && F.stakes[F.workIndex];
    if (work) guardWork(g, work);
    else patrolBank(g, -5, 22);
    return;
  }
}
function warnBank(rt, key, title, text, at = BACK) {
  const F = rt.flags;
  if (F[key]) return;
  F[key] = true;
  rt.banner(title, text);
  rt.marker('bankDanger', at, title, { h: 3 });
}
// 西岸の家並み（-66,±27・家の当たりは半径14）を、a から b への真っすぐな道が抜けるか（新手の横の列の幅を見て半径20で見る）
function throughSaikaVillage(a, b) {
  for (const vz of [-27, 27]) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((-66 - a.x) * dx + (vz - a.z) * dz) / l2));
    if (Math.hypot(a.x + dx * t + 66, a.z + dz * t - vz) < 20) return true;
  }
  return false;
}

// K1985-saika3：騎馬武者三騎の渡り。中央の口を二列で渡り、高岸の下（x -34）で横に開いて止まる。馬は岸を前に棒立ちになり嘶く。三度試して上がれず、同じ口から東岸へ退く。
const RIDE_X = -34;
function ridersCross(rt) {
  const g = rt.flags.riders;
  if (!g || g.routed || !g.count || g._kb) return;
  g._kb = { st: 1, t: rt.t, n: 0 };
  const c = g.center();
  g.fixed = false; g.pending = null; g.focus = null; g._gather = false;
  g.anchor.x = c.x; g.anchor.z = c.z; g.formation = 'column'; g.colW = 2; g.aggro = 2;   // 二騎ずつ二列（一列だと後ろの馬が杭の並びの東に残る）
  g.roadColumn = true; g.followColumnRoad = true; g.tailTol = 30;
  g.speed = 5.5; g.paceFree = true;   // 馬の速足で徒歩の列より先に渡る
  g.order = 'path'; g.path = [[c.x, c.z], [EAST_MOUTH.x + 5, -1], [WEST_MOUTH.x, -1], [RIDE_X, -1]]; g.pathIdx = 0;
  g.onArrive = (q) => { q.order = 'hold'; };
}
function ridersTick(rt) {
  const g = rt.flags.riders, S = g?._kb;
  if (!S || S.st > 2 || rt.t < (S.next || 0)) return;
  S.next = rt.t + 0.5;
  if (g.routed || !g.count) { S.st = 3; return; }
  if (S.st === 1) {
    // 皆が杭の並び（x -20）を抜けたら横に開く（早く開くと後ろの馬が残った杭に当たって渡れない）
    let east = false; for (const u of g.units) if (bankReady(u) && u.pos.x > -23.5) east = true;
    if (east && rt.t - S.t < 42 && rt.flags.step === 2) return;
    S.st = 2; S.t = rt.t;
    g.path = null; g.order = 'hold'; g.facing = WEST;
    g.anchor.x = RIDE_X; g.anchor.z = -1; g.formation = 'line'; g.colW = undefined; g.width = 14; g.spacing = 4;   // 持ち場ごと岸の下へ（行き先の座標を兵に書いても、守りの下知が自分の持ち場へ戻す）
    // 公記「武者数人を失う」：着いた三騎のうち一騎だけを柵の鉄砲の狙いに戻す
    g.units.forEach((u, i) => { if (i >= 2) { u.noTarget = false; u.invuln = false; } });
    return;
  }
  // 岸の下で横に開き、馬ごとに時をずらして棒立ち・嘶き
  let k = 0;
  for (const u of g.units) {
    const i = k++;
    if (!bankReady(u) || !u.mounted) continue;
    if (u.pos.x > RIDE_X + 4 && rt.t - S.t < 9 || rt.t < (u._kbT || 0)) continue;
    u._kbT = rt.t + 2.6 + i * 0.5;
    u.moveTo = null; if (u.mv) u.mv.x = u.mv.z = 0;
    u.stagger = Math.max(u.stagger || 0, 1.1);
    const H = u.horse?.userData.horse; if (H) H.rear = 0.8;
    rt.army.play('neigh', u.pos, 0.8);
    S.n++;
  }
  if (rt.t - S.t > 15 || rt.flags.step >= 3) ridersBack(rt);
}
function ridersBack(rt) {
  const g = rt.flags.riders;
  if (!g || !g._kb || g._kb.st === 3) return;
  g._kb.st = 3;
  if (g.routed || !g.count) return;
  g.facing = EAST;
  withdrawGroup(rt, g, { x: 27, z: -13 });
  g.colW = 1; g.tailTol = 30;
}

function phase(rt, step, name, text, at, label) {
  const F = rt.flags;
  F.step = step; F.stepT = rt.t; F.inT = 0;
  // 川岸の合図で既に伝わった下知。古い使番の到着で渡河の札へ戻させない。
  rt.setPhase(name);
  const objective = rt.obj('main', text, 'main', true);
  objective.cue = ''; objective.cueT = 0;
  rt.objProgress('main', '');
  rt.unmark('goal'); rt.unmark('bankDanger');
  if (at) rt.marker('goal', at, label, { h: 3 });
}
// 渡河・引き退き・停止は文の拾い読みではなく、下知の段に合わせる。
// 共通の合成音を後陣から鳴らし、同じ意味を任務札にも残す。
function bankSignal(rt, kind, cue) {
  const o = rt.objectives.find((o) => o.id === 'main');
  if (o) { o.cue = cue; o.cueT = rt.t; }
  rt.army.playFar('sig_' + kind, SIGNAL_FROM, 1);
}
// 東側の兵を杭の向こうへ戻さない。西側では抜けた口を使い、未開通なら杭列の端を回る。
// 下知が出た時だけ道を作る。毎コマの道探しには使わない。
function withdrawRoad(rt, c, to = { x: 58, z: 0 }) {
  const road = [];
  const finish = (from) => {
    // 東岸の竹束（x=7、z=-4〜4）を正面から抜けず、列ごと端を回る。
    // 先頭だけ端へ寄せても後列が斜めに束へ戻るので、両側の角を道に残す。
    if (from.x < 8 && to.x > 6 && to.x > from.x) {
      const z = from.z + (to.z - from.z) * (7 - from.x) / (to.x - from.x);
      if (Math.abs(z) < 6) {
        const side = z < 0 ? -8 : 8;
        road.push([Math.min(from.x, 4), side], [10, side]);
      }
    }
    road.push([to.x, to.z]);
    return road;
  };
  if (c.x >= -8) return finish(c);
  const east = { x: -8, z: c.z }, west = { x: -28, z: c.z };
  // 杭ぎわでは出発点が当たりの幅に入る。両側とも塞がった判定なら、
  // 東へ抜ける。東側の兵を西へ戻す道にすると、残った杭に突っ込む。
  if (!rt.army.wallBetween(c, -1, east) || rt.army.wallBetween(c, -1, west)) {
    road.push([-8, c.z]);
    return finish(east);
  }
  let opening = null, distance = Infinity;
  for (const a of rt.flags.stakes) if (a.pulled && Math.abs(a.z - c.z) < distance) {
    opening = a; distance = Math.abs(a.z - c.z);
  }
  const z = opening ? opening.z : c.z > 0 ? 76 : -66;
  road.push([-28, z], [-8, z]);
  return finish({ x: -8, z });
}
function withdrawGroup(rt, g, to) {
  if (g.routed || !g.count) return;
  const c = g.center();
  g.pending = null; g.focus = null; g._gather = false;
  g.fixed = false; g.retreatOnly = true; g.anchor.x = c.x; g.anchor.z = c.z;
  // 先頭の向きだけで縦隊を並べると、口で曲がった後列が残る杭に突き当たる。
  // 出発点から道を残し、後列も渡った口をたどって東岸へ戻す。
  g.roadColumn = true; g.followColumnRoad = true;
  g.order = 'path'; g.path = [[c.x, c.z], ...withdrawRoad(rt, c, to)]; g.pathIdx = 0;
  g.aggro = 6; g.formation = 'column'; g.colW = 2;
  g.onArrive = (q) => { q.order = 'hold'; q.retreatOnly = false; q.facing = WEST; q.formation = q.units.every((u) => u.type === 'gun' || u.type === 'bow') ? 'line' : 'yari'; q.aggro = 10; };
  const L = rt.flags._wdrGs || (rt.flags._wdrGs = []); if (!L.includes(g)) L.push(g); g._wdrT = 0;
}
// 表すのは目の前の持ち場だけ。人数と各将の座標は復元で、紀州全軍の総数ではない。
// 稲葉父子・氏家・飯沼の紀ノ川の守り、和泉の信長、浜手の信忠・孫一は画面外。
const JIN = [
  rosterPlan('川岸の対陣', 0, { x: 72, z: 0 }, WEST, [
    ['sakuma', '後陣（佐久間勢・復元）', '佐久間勢の組頭（名は不明）', 16, 72, 0, 'sakuma', 'sakuma', 0, { bind: 'honjin' }],
    ['hori', '渡河の援護', '堀秀政', 19, 26, 0, 'hori', 'hori', 0, { bind: 'hori' }],
    ['workers', '杭を外す組', '堀秀政の配下（名は不明）', 10, 20, 0, 'hori', 'hori', 0, { bind: 'workers' }],
    // 11/5 fixc1732（一6・十4）：杭の組と東岸の鉄砲は堀秀政の配下。織田の黄の木瓜でなく、堀の三つ盛亀甲の旗を持たせる。
    ['guns', '東岸の鉄砲', '堀秀政の配下（名は不明）', 12, 10, 0, 'hori', 'hori', 0, { bind: 'teppo' }],
    // 公記にある山手の諸勢を、既存の控えで表す。K1749（kaito 12/28「10こえるように」）：公記に名のある大将本人を、控えの後ろに旗と供で立てる（saika/bushou.js）。
    // 川上・川下・後方への割り当てと人数は復元で、史料の陣所や総兵数ではない。
    // 11/13 K122（kaito 11/6「軍勢がいなさすぎ（子供の喧嘩）」）：遠くの控えの軽い軍勢を三倍ほどに（川岸の本物の兵の数は変えない）
    ['north', '川上の控え（羽柴勢・復元）', '羽柴秀吉', 360, 50, -70, 'oda', 'oda', 360, { w: 48, d: 30, host: 56 }],
    ['south', '川下の控え（荒木勢・復元）', '荒木村重', 360, 50, 70, 'oda', 'oda', 360, { w: 48, d: 30, host: 56 }],
    // 12/12 04:00 UTC クラウド 雑賀の持ち主（act bot 携帯 0355 の★「戦う兵が遠景の大軍の中に埋もれる」：佐久間の陣（x 96〜100）の兵が、この控えの軽い軍勢（x 110・奥行き28）の前の塊 (92,-1)(93,4) の中）：
    //   控えを陣の後ろ二十二m（x 132）へ下げる（数・幅・奥行きは同じ）
    ['rear', '後方の控え（別所勢・復元）', '別所長治・別所重宗', 240, 132, 0, 'oda', 'oda', 240, { w: 40, d: 28 }],
  ], '信長公記巻十。佐久間・羽柴・荒木・別所・堀は山手勢。川岸に描く各勢の持ち場・人数・佐久間の陣所は復元。各勢の総兵数ではない'),
  rosterPlan('高岸の守り', 1, { x: -110, z: 0 }, EAST, [
    ...[-24, -12, 0, 12, 24].map((z, i) => ['gun' + i, '柵の鉄砲の小組', '雑賀の将（名は不明）', 10, -47, z, 'yatagarasu', 'yatagarasu', 0, { bind: 'gunPosts.' + i }]),
    ['spear', '柵の控え', '雑賀の将（名は不明）', 20, -57, 0, 'yatagarasu', 'yatagarasu', 0, { bind: 'reserve' }],
    ['upstream', '川上の柵と林', '雑賀の将（名は不明）', 140, -57, -64, 'yatagarasu', 'yatagarasu', 140, { kind: 'gun', w: 32, d: 20, host: 18 }],
    ['downstream', '川下の柵と家', '雑賀の将（名は不明）', 140, -57, 64, 'yatagarasu', 'yatagarasu', 140, { kind: 'gun', w: 32, d: 20, host: 18 }],
    ['rear', '西岸の後備え', '雑賀の将（名は不明）', 220, -110, 0, 'yatagarasu', 'yatagarasu', 220, { w: 40, d: 28 }],
    ['scout', '川上を回った小組', '雑賀の将（名は不明）', 8, -9, -32, 'yatagarasu', 'yatagarasu', 0, { bind: 'skirmish' }],
    ['northRaid', '川上を回った小組', '雑賀の将（名は不明）', 7, -9, -48, 'yatagarasu', 'yatagarasu', 0, { bind: 'flanks.1' }],
    ['southRaid', '川下を回った小組', '雑賀の将（名は不明）', 7, -9, 48, 'yatagarasu', 'yatagarasu', 0, { bind: 'flanks.0' }],
    ['northFollow', '川上の寄せ（竹束の段）', '雑賀の将（名は不明）', 15, -9, -100, 'yatagarasu', 'yatagarasu', 0, { bind: 'flanks.3' }],
    ['southFollow', '川下の寄せ（竹束の段）', '雑賀の将（名は不明）', 15, -9, 100, 'yatagarasu', 'yatagarasu', 0, { bind: 'flanks.2' }],
    ...[80, -80, 96, -96].map((z, i) => ['relief' + i, z > 0 ? '川下の寄せの控え' : '川上の寄せの控え',
      '雑賀の将（名は不明）', 5, -9, z, 'yatagarasu', 'yatagarasu', 0, { bind: 'bankRelief.' + i }]),
  ], '信長公記巻十。川岸の将名は不明。川上・川下の渡りと小組の動きは復元'),
];
// 備え表でも、紀州へ出た総勢と、この局地へ割り当てた人数を区別する。
for (const plan of JIN) plan.numbers = 'この川岸の持ち場ごとの目安。史料の総兵数ではない';
// 東岸に寄せている残敵だけを案内する。西岸の射手や待機中の控えは追わせない。
const saikaFoe = (u) => !!u?.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut &&
  !u.noTarget && !u.isStruct && !u.civ && !u.downed && !u.rearWound && !u.group?.routed && !u.group?.retreatOnly;
function saikaNearestFoe(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  if (F.ending || F.step !== 5 || F.paceTsutsumi) return null;
  if (F.foePickT === rt.t && (F.nearestFoe === null || saikaFoe(F.nearestFoe))) return F.nearestFoe;
  F.foePickT = rt.t;
  let best = null, distance = Infinity;
  for (const g of F.raiders || NO_HOSTS) {
    if (g.noAI || g.routed) continue;
    for (const u of g.units) {
      if (!saikaFoe(u) || Math.hypot(u.pos.x - BACK.x, u.pos.z - BACK.z) >= 24) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < distance) { distance = d; best = u; }
    }
  }
  F.nearestFoe = best;
  return best;
}
// 右上の①〜⑤（stages.js の saika と同じ字。段ごとに一つ）
const K1226HB = !/[?&]k1226hb=0(&|$)/.test(globalThis.location?.search || '');
// 竹束の段の川上・川下の寄せ（flanks[2] より後）の残り（下の waveRemaining と同じ数え）
function waveRemainingPre(F) {
  let n = 0;
  for (let i = 2; i < (F.flanks?.length || 0); i++) { const g = F.flanks[i]; if (!g.routed && !g.retreatOnly) for (const u of g.units) if (bankReady(u)) n++; }
  return n;
}
const SAIKA_LINE = [
  '川べりの小旗で、杭を外す組を守れ',
  '中央の渡り口を渡り、西岸の高岸の下へ進め',
  '東岸へ退き、竹束の陰で列を組め',
  '川上・川下の寄せを払い、堤の鉄砲陣を取れ',
  '雑賀の使者を、佐久間信盛の陣まで送れ',
];
// 佐久間信盛の陣（誓紙の取り次ぎ。信長は鳥取郷の本陣で、この川岸にはいない）
const SAKUMA_AT = { x: 96, z: 0 };
// 誓紙の使者は川上で川を渡り、東岸の道を下って来る（初めから戦場の外れに置く。途中で飛ばさない）
// 11/6 c0443（九2）：前は百七十歩先で、迎えに行って送るまで八十秒、誰とも会わない散歩になった。川上の渡りの東岸（八十歩）に置く
const ENVOY_AT = { x: 6, z: -84 };
// 後陣（x72）の陣幕を抜けず、その北を回って佐久間の陣へ
const ENVOY_ROAD = [[14, -60], [30, -38], [56, -27], [86, -20], [SAKUMA_AT.x + 2, -7]];
const ENVOY_GUIDE = ENVOY_ROAD.map(([x, z]) => ({ x, z }));
// 後陣（72,0・幅16・奥行12）の陣幕の口は南（z+6）だけ。幕の内から出る時の口の外
const REAR_CAMP_MOUTH = { x: 72, z: 10 };   // 幕の内のどこからでも真っすぐ口（x 69〜75）を抜ける所
// 11/29 01:40 UTC クラウド 雑賀の持ち主（中学生 bot 2344 の616秒★★「陣幕の口」に着いて六秒なにも起きない）：口の印 (72,8) は着いた（二・五m 内）と見る輪が幕の内（z<6.6）に掛かり、
//   幕の内に立ったまま印だけ着いて次の行き先へ替わらなかった。口の外を二m 先へ出し、着く輪が幕の外だけになるように
// 11/29 09:55 UTC 同じ持ち主（携帯の act bot 0902-3 の512秒★★ 和議の段で「陣幕の口」に着いて六秒なにも起きない）：幕の当たりは x 64〜80・z −6〜6（props.js jinmaku）なのに、
//   内と見る範囲が幕の外の〇・六m（±8.6・±6.6）まで掛かり、幕の東の外 (80.3,…) に立つと印が幕の内の口の前 (72,3) を指して、幕に突き当たったまま替わらなかった。
//   内の者の真ん中は幕から体の半分（〇・四m）より内なので、内と見るのは ±7.9・±5.9 まで（幕の外は東の角の外・使者の道の案内に任せる）
const inRearCamp = (p) => Math.abs(p.x - 72) < 7.9 && p.z > -5.9 && p.z < (Math.abs(p.x - 72) < 3 ? 6.6 : 5.9);   // 口（x 69〜75）に立つ者は今まで通り口の外へ出す
// 11/29 05:40 UTC クラウド 雑賀の持ち主（中学生 bot 0523 の528秒★★「陣幕の口」に着いて六秒なにも起きない・二度目）：幕の内の隅（口の筋 x69〜75 の外）から
//   口の外へ斜めに歩くと口の脇の幕に突き当たって滑り、六秒たっても幕の内のまま印が替わらなかった。口の筋から外れている間は、まず幕の内の口の前（72,3）を示し、
//   着いたら口の外へ替える（印が前へ進むので、着いた事がすぐ見える）
const REAR_CAMP_IN = { x: 72, z: 3 };
const rearCampExit = (p) => (Math.abs(p.x - 72) < 2.5 ? REAR_CAMP_MOUTH : REAR_CAMP_IN);
const REAR_CAMP_NE = { x: 84, z: -12 }, REAR_CAMP_SE = { x: 84, z: 12 };   // 幕の東の外から西へ回る時の北・南の角の外
const REAR_CAMP_NW = { x: 60, z: -12 }, REAR_CAMP_SW = { x: 60, z: 12 };
// 会う前も道を下って本人へ寄る（11/18 クラウド雑賀：川上の道口で立って待つと、堤から迎えに行く間の45〜60秒「何も起きない」が六回に三回）。
// 会う前に陣の口へ着けば、そこで本人を待つ。会った後は三十歩より離れると道の途中で待つ（⑤の頭）。
const ENVOY_APPROACH = ENVOY_ROAD.slice();
const K0102PW = !/[?&]k0102pw=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 クラウド雑賀：和議の頭で本人の二十m 内に止められる敵の組は、本人から離れた所で止める（下の parley・?k0102pw=0 で前）
const K1230SA_OFF = typeof location !== 'undefined' && /[?&]k1230sa=0(&|$)/.test(location.search);   // 12/30 さ：使者送りの道の不服の雑賀衆（parley の輪）
const K1223Y_OFF = typeof location !== 'undefined' && /[?&]k1223y=0(&|$)/.test(location.search);
const SK_SP_OFF = typeof location !== 'undefined' && /[?&]k1226sp=0(&|$)/.test(location.search);   // 12/26 逆寄せの間は古い段の▼を出さない（missionPin）
const K1223W_OFF = typeof location !== 'undefined' && /[?&]k1223w=0(&|$)/.test(location.search);
const saika = {
  // 11/19 iMac army-04（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す＝新手・筋書きの空きは前と同じ。携帯は今まで
  realCap: SAIKA_TOUCH ? Math.min(250, MEM_BUDGET.real ?? 250) : 250 + fujinRealN('saika'),
  // 11/18 21:30 UTC クラウド 雑賀の持ち主（20:40 の残り：330秒の一人称の写真で堤の段に赤い▼が三つ以上同時に立ち、兵より印が目立つ）：
  //   岩石城・賤ヶ岳と同じく、本人を狙う敵と二十五m 内の近い六人だけに▼（遠い敵は旗の赤い縁と煙で分かる）。
  //   頭上の▼（hud.foeMarks の間）だけを絞る。field_signs の近くの敵の選び（狙い・打ち合い）には効かせない（効かせると act bot の討ち取りが 13→1 に落ちた）
  enemySignVisible: (rt, u) => !rt._saikaTri || saikaFoeSign(rt, u),
  // 11/18 K363 クラウド k365-cloud-50（司令塔：cloud-14 の確かめで「途中から続ける」が無い戦）：段（F.step 1 杭抜き・2 渡河・3 退き・4 竹束で整える・5 東岸の対陣・6 和議）を順に作り直す。
  //   前の段の任務は音もなく済ませる（杭は全部抜けた・西岸へ着いた・孫一の手は払った・列は整った）。段の中の筋書き（物見・孫一・堤）は今の段だけ動かす
  resumeSteps: [
    [1, function (rt) { if (rt.flags.step === 0) this.stakes(rt); }],
    [2, function (rt) {
      const F = rt.flags;
      if (F.step !== 1) return;
      for (const a of F.stakes || []) if (!a.pulled) this.pull(rt, a, true);
      if (F.step === 1) this.cross(rt);
    }],
    [3, function (rt) {
      const F = rt.flags;
      if (F.step !== 2) return;
      F.reached = true; F.bankWarned = true; F.magoDone = true; F.paceMago = null;   // 孫一の手は渡河の段の物。続ける時は出さない
      this.retreat(rt);
    }],
    [4, function (rt) { if (rt.flags.step === 3) this.regroup(rt); }],
    [5, function (rt) {
      const F = rt.flags;
      if (F.step !== 4) return;
      // 「列を整える」の長押しを済ませた時と同じ（鉄砲衆を竹束へ・後陣の槍を前へ）
      moveGroup(F.teppo, { x: 10, z: 0 }, WEST); F.teppo.holdFire = false; F.teppo.facing = WEST;
      F.cover = true; rt.uninteract('cover');
      if (F.honjin?.guard && !F.escorts.includes(F.honjin.guard)) { F.escorts.push(F.honjin.guard); patrolBank(F.honjin.guard, 20, 22); }
      this.hold(rt);
    }],
    [6, function (rt) { const F = rt.flags; if (F.step !== 5) return; F.paceTsutsumi = null; F.tsutsumiDone = true; this.parley(rt); }],
  ],
  // 続ける時の本人の置き場：渡河は東岸の口の手前、退きは西岸の足場、竹束の段からは竹束の陰
  resumeAt(rt, step, from) {
    if (step === 2) return { x: EAST_MOUTH.x + 8, z: EAST_MOUTH.z };
    if (step === 3) return { x: SHORE.x + 2, z: SHORE.z };
    if (step >= 4) return { x: COVER.x + 3, z: COVER.z };
    return from;
  },
  playerTaken: 0.8,   // 11/19 連絡帳 2705（夜50-03）：共通の takenOf が八割より軽くしない（K360⑦）ので 0.5 は 0.8 として効いていた＝書く値を効く値に合わせた（動きは同じ）。元 0.5＝11/9 二巡（織田H）：堤の段で川上・川下から囲まれ、bot が三回のうち二回倒れた（0.7 でも倒れた）。人数と斬り合いは減らさない
  jinkei: JIN,
  lethal: { max: 3, firstAt: 150, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md）。実在の将は筋書きのまま
  namedKacchu: SAIKA_KACCHU,
  // 稲生の型。右上の任務一行・ピン・敵の▼・大将の印だけを使う。
  // 共通の一件表示へ戻さず、最初から五件と達成の印を並べる。
  missionSingleLine: true, hideMissionDots: true, hideGuideSteps: true,
  enemyTriangleSigns: true, keepBattleSigns: true, nearbyAllySignLimit: 0, noDodgeCard: true,
  // 行き先の印を使う間も敵全員の赤い▼を残す（九3・五3）。
  enemySignMaxPixels: 34,   // 近い敵の印が重なって視界を覆わず、届く一人も同じ上限へ収める。
  enemyNameSignGap: 38,   // 川岸の鉄砲頭の名を、赤い敵印の上へ離す。
  nameRange: 90,   // 11/6 c0443（九3・五2）：堀秀政・佐久間信盛の名が戦の間ずっと出なかった（共通は十八 m 内だけ）。九十 m 内の名のある将に名を出す

  quietMiss: true, noPlayerFoot: true,
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  goalSignOnly: true,  // 11/4 jin（BH6）：行き先は頭上の▼一つだけ。地面の旗・矢印・輪を出さない
  goalSignTriangle: true, // 画面の外でも行き先を矢印へ替えず、同じ▼で示す。
  goalSignAction(rt) { return this.missionHeading(rt); },  // 頭上の札も今の目標と同じ場所と行い（「印へ進め」にしない。AR1）
  noFrontFill: true,   // 作り物の乱戦を足さない（AR7）
  noHatamotoMass: true,   // 将の後ろの軽い作りの備を置かない（AF）
  // 誓紙を受け取った後は停戦。締めの途中で共通の逆寄せを始めると、
  // 和議の段が再び動き、終わりの札を何度も先送りしてしまう。
  // 12/23 クラウド 雑賀の持ち主（K804・K780「一戦は15分ほど」）：act bot 0301 は 546秒（九分）で締まった＝和議の後の続きの三段（K674）が済んでも
  //   共通の逆寄せを止めていたため。続きの三段が済んだ後（k652m done＝残る雑賀の組を討ち払った後）は共通の逆寄せを許す（戦の update は逆寄せの間止まるので和議の段は動かない）。?k1223w=0 で前
  k780NoEndWave: (rt, info) => !!rt.flags.ending && !!rt.flags.bankCeasefire && !!info?.scriptedEnd && (K1223W_OFF || rt.flags.k652m !== 'done'),
  bannerAllowed: (rt) => rt.over || !!rt.flags.ending,
  // 11/4 jin（AR1・AW3）：場所と行いで言う。「ここ」「この敵」「印」の字は使わない
  // 11/6 fixc1753（三1・九1・十1）：右上の一行は段ごとに固め、途中で言い替えない。「待て」「印」は使わず、場所と行いだけ。
  //   ①〜⑤は stages.js の saika と goals5 と同じ字（SAIKA_LINE）。
  missions: SAIKA_LINE.slice(),  goals5(rt) {
    const F = rt.flags, won = () => rt.tracker?.main === true;
    return [
      { kind: 'stage', k: 0, text: SAIKA_LINE[0], noun: '川べりの小旗', check: () => won() || (F.step || 0) >= 2 },
      // 11/28 16:50 UTC クラウド 雑賀の持ち主（act bot 1636 の描かずの通し：196〜264秒、本人は西岸の高岸の下で構えたまま（▼も「高岸の下で構える所」）、
      //   右上の一行だけが着いた時に「退き太鼓。東岸の竹束の陰で列を組め」へ進み、太鼓の鳴る六十八秒前から引けと言っていた）：②は退き太鼓（step 3）まで続ける
      { kind: 'stage', k: 1, text: SAIKA_LINE[1], noun: '西岸の高岸の下', check: () => won() || !!F.reached && (F.step || 0) >= 3,
        fail: () => (F.step || 0) >= 3 && !F.reached },
      { kind: 'stage', k: 2, text: SAIKA_LINE[2], noun: '東岸の竹束', check: () => won() || (F.step || 0) >= 5 },
      { kind: 'stage', k: 3, text: SAIKA_LINE[3], noun: '竹束の陰', check: () => won() || (F.step || 0) >= 6 },
      { kind: 'stage', k: 4, text: SAIKA_LINE[4], noun: '佐久間信盛の陣', check: won },
    ];
  },
  missionOf(rt) {
    const s = rt.flags.step || 0;
    return s <= 1 ? 0 : s === 2 ? 1 : s <= 4 ? 2 : s === 5 ? 3 : 4;
  },
  guardMarkGroup(rt) { const F = rt.flags; return F.step <= 1 && !F.ending ? F.workers : null; },   // 12/31 K1756-88：一つ目の任務で守る組＝杭を外す先手の組の頭上に青▼（field_signs.js）
  missionHeading(rt) {
    const F = rt.flags;
    if (F.ending) return rt.tracker.main ? '雑賀の使者を、佐久間信盛の陣まで送った' : '中央の口を戻り、後陣へ引け';
    return SAIKA_LINE[this.missionOf(rt)];
  },
  // 名の不明なこの局地の組頭を使う。討取りを勝利条件にはしない。
  commanderSignTarget(rt) {
    return !rt.flags.ending && saikaFoe(rt.flags.saikaBoss) ? rt.flags.saikaBoss : null;
  },
  commanderTarget(rt) {
    const u = this.commanderSignTarget(rt);
    return u && saikaNearestFoe(rt) === u ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  missionSignTarget(rt) { return saikaNearestFoe(rt); },
  missionPin(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (rt.over || !rt.player.u.alive || F.ending && rt.tracker.main) return null;
    // 12/26 01:30 UTC クラウド 雑賀の持ち主（act bot 2341 の541秒★★：締めの逆寄せ「雑賀衆の侍大将を討て」の始め、新手が立つまでの六秒と波の間は
    //   共通の新手のピン（jikanPin）が無く、▼は和議の段の goal＝佐久間の陣 (100,-4) へ戻り、本人が着いて六秒なにも起きなかった）：逆寄せの間は古い段の行き先を出さない
    //   （越前 K1212EC と同じ手・新手が立てば共通のピンが侍大将を指す・兵の数と強さは同じ・?k1226sp=0 で前）
    if (!SK_SP_OFF && jikanOn(rt)) return null;
    // 11/29 10:00 UTC 同じ持ち主（携帯の中学生 bot 0950 の639秒★★「前へ進めない」：続きの段で本人が陣幕の内 (79,1) から北の幕の向こう (79,-7) へ真っすぐ歩き、北の幕に突き当たった）：
    //   続きの段でも幕の内にいる間だけは南の口の外を示す（出たら段の印 dp だけ）
    if (F.k652m === 'on') {
      if (!inRearCamp(p)) return null;   // 続きの段の間は段の印（dp）だけ。⑤の陣幕の口・使者を示さない（11/29 08:50 UTC・高遠・桶狭間と同じ）
      const at = rearCampExit(p), qc = F.saikaCampPin || (F.saikaCampPin = { x: 0, z: 0, r: 2.5, hide: 2.5, hideDistance: 0 });
      Object.assign(qc, { x: at.x, z: at.z, unit: null, enemy: false, waiting: false, arrived: false, progress: 0, route: true, label: '陣幕の口', step: F.step });
      return qc;
    }
    // 到着後も杭抜き・渡河・整列が続く。共通の六歩以内の省略で印を消さない。
    const q = F.saikaPin || (F.saikaPin = { x: 0, z: 0, r: 5, hide: 5, hideDistance: 0 });
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false; q.progress = 0; q.route = false;
    let at = BACK, r = 16;
    // 敵は赤い敵印で示す。行き先を敵へ替えると、頭上の案内が敵扱いとなり、
    // 物陰や射程の判定で消える。応戦中も守る竹束の場所を示し続ける。
    if (!F.ending && rt.phase === 'tsutsumi') {
      // 取り返しの手は杭の外を回って来る。敵隊の中心へ案内すると、
      // 堤を守る本人まで川中へ戻り、残る杭列に突き当たってしまう。
      // 敵の赤い印は残し、行き先は取り終えた後も堤に保つ。
      at = F.tsutsumiAt; r = 12;
    } else if (!F.ending && rt.phase === 'mono') {
      // 追加された物見・堤の下知でも、古い杭や竹束へ案内しない。
      let target = null;
      for (let i = 0; i < 2 && !target; i++) {
        const id = rt.phase === 'mono' ? (i ? 'mono' : 'monoRaid') : (i ? 'tsutsumi' : 'tsutsumiR');
        const marker = rt.markers.find((m) => m.id === id);
        if (marker) target = typeof marker.pos === 'function' ? marker.pos() : marker.pos;
      }
      // 物見直後の六秒と、払い終えて下知を待つ三秒は敵の印が無い。
      // 別の竹束へ戻さず、物見の持ち場を示し続ける。
      // 堤を守った後の和議待ちも、退く敵隊の中心へ追わせず占拠した堤を示す。
      at = target || (rt.phase === 'mono' ? F.monoLook : F.tsutsumiAt); r = 6;
    } else if (F.ending) {
      const m = rt.markers.find((m) => m.id === 'goal');
      at = m ? typeof m.pos === 'function' ? m.pos() : m.pos : REAR;
      r = 5;
    } else if (F.step <= 1) {
      const a = F.stakes.find((a) => !a.pulled);
      at = a ? a.workAt : SHORE; r = a ? 8 : 7;
      q.waiting = !!a; q.progress = a ? (a.workT || 0) / 12 : 0;
    } else if (F.step === 2 || F.step === 3) {
      const turn = rt.markers.find((m) => m.id === 'riverTurn');
      at = turn ? typeof turn.pos === 'function' ? turn.pos() : turn.pos : F.step === 2 ? SHORE : BACK;
      // 11/28 19:50 UTC クラウド 雑賀の持ち主（せっかち bot 携帯 1943 の★★：166秒 印「西岸の足場」の七m 内で六秒なにも起きない）：
      //   着いた事（F.reached）は x<-28 も要るのに、印は七m で消えていた（川の西の端 x -24〜-28 で印だけ消える）。着く前は三m（＝x<-28）で消す
      r = turn ? 2 : F.step === 2 ? (F.reached ? 7 : 3) : 16;
      q.route = !!turn;
      q.waiting = !turn && (F.step === 3 || !!F.reached);
      q.progress = F.step === 3 ? Math.min(1, F.inT / 5) : 0;
    } else if (F.step === 4 && !F.cover) {
      const turn = coverApproach(p);
      at = turn || COVER; r = turn ? 0.3 : 3.2; q.route = !!turn;
      q.waiting = !turn; q.progress = (F.coverWorkT || 0) / 6;
    } else if (F.step === 6) {
      // ⑤ 使者へ寄り、一緒に佐久間の陣へ。使者のそばにいる間は陣を示す。
      const m = F.envoy?.units[0];
      const envoyDistance = m ? Math.hypot(p.x - m.pos.x, p.z - m.pos.z) : Infinity;
      const withEnvoy = m && envoyDistance < 12;
      // 途中で使者に会った時は、既に通った川上の道へ引き返さず、使者の道の一つ手前から送る。
      if (withEnvoy && !F.envoyMet) {
        F.envoyPlayerIdx = Math.max(F.envoyPlayerIdx || 0, (F.envoy.pathIdx || 0) - 1);
        F.envoyMet = true;
      }
      // 使者は雑賀方（敵の組）なので、q.unit に渡すと頭上が「斬る相手」の剣の印になる。行き先の▼だけを使者の上へ。
      // 一度会っても三十歩を離れると使者は止まる。陣だけを示し続けず、迎えに戻す。
      // 歩く途中の十二〜三十歩では陣を示し、案内が細かく往復しないようにする。
      const envoyAtCamp = m && Math.hypot(m.pos.x - SAKUMA_AT.x, m.pos.z - SAKUMA_AT.z) < 16;
      // 使者が先に陣へ着いたら、幕越しの使者を追わせず陣の口へ案内する。
      if (envoyAtCamp) { at = SAKUMA_AT; r = 10; q.waiting = true; }
      else if (m && !withEnvoy && (!F.envoyMet || (envoyDistance > 30 && !F.envoyGo))) { at = m.pos; r = 6; }
      else {
        // 陣へ直進すると後陣の陣幕に突き当たる。本人も使者と同じ北回りの道をたどる。
        let i = F.envoyPlayerIdx || 0;
        // 12/19 13:55 UTC クラウド 雑賀の持ち主（act bot 1314 の527秒★★「佐久間信盛の陣に着いて六秒なにも起きない」）：使者の七m 横を歩く本人は、
        //   使者の道の一つ目 (14,-60) の十m 内まで来ても五m 内を踏まず、▼が陣から百m の道の点に留まった。使者と並ぶ間は、
        //   陣幕から遠い道の点（三つ目まで）は十m 内で次へ送る（陣幕の角の点は五m のまま・?k1219eg=0 で前）
        const egR = (k) => (EGUIDE10 && withEnvoy && k <= 2 ? 10 : 5);
        while (i < ENVOY_GUIDE.length && Math.hypot(p.x - ENVOY_GUIDE[i].x, p.z - ENVOY_GUIDE[i].z) < egR(i)) i++;
        F.envoyPlayerIdx = i;
        at = ENVOY_GUIDE[i] || SAKUMA_AT; r = i < ENVOY_GUIDE.length ? 2.5 : 10;
        q.route = i < ENVOY_GUIDE.length; q.waiting = !q.route;
      }
      // 11/19 クラウド 雑賀の持ち主（中学生 bot 1080秒で時間切れ）：後陣（72,0）の陣幕の内へ入った本人が、幕に押し付いて
      //   (79,-4) で五百秒止まった（陣幕の口は南 z+6 だけ）。使者へも陣へも、幕の内にいる間はまず南の口の外を示す。
      // 11/28 12:45 UTC 同じ持ち主（携帯の act bot 1229-2 の522秒★★：本人が陣幕の東の外 (81,-1) から西の使者 (-38,-15) へ真っすぐ歩き幕に突き当たった）：
      //   幕の東の外にいて西を指す時は、先に幕の北か南の角の外を示す
      // 12/12 13:52 UTC クラウド 雑賀の持ち主（act bot 1342：本人が角 (60,-12) の二m 手前 (61,-10) に立つと、|z|<10 の間は同じ角を指し続けて印が替わらなかった）：
      //   回る角の四m 内まで来たら、幕の向こう側の角を指す（幕の北・南の外を通って抜ける）
      const cornerOr = (A, B) => (Math.hypot(p.x - A.x, p.z - A.z) < 4 ? B : A);
      if (p.x > 78 && Math.abs(p.z) < 10 && at.x < 70) { at = p.z < 0 ? cornerOr(REAR_CAMP_NE, REAR_CAMP_NW) : cornerOr(REAR_CAMP_SE, REAR_CAMP_SW); r = 2.5; q.route = true; q.waiting = false; }
      // 西から東の使者へ向かう時も、陣幕を横切らず近い角を回る。
      // 12/12 16:20 UTC クラウド 雑賀の持ち主（act bot 1606：使者は先に陣へ着き、本人は幕の南西の外 (64,10) に千秒立ち時間切れ＝|z| が十ちょうどで角の案内に掛からず、
      //   陣へ真っすぐ指して幕の南東の角へ押し付いた）：幕の西から東の幅（x<80）・角の外の幅（|z|<12.5）まで角を回らせ、西の角を過ぎたら東の角を指す
      if (p.x < 80 && Math.abs(p.z) < 12.5 && at.x > 80 && Math.abs(at.z) < 10) { const W = p.z < 0 ? REAR_CAMP_NW : REAR_CAMP_SW, E = p.z < 0 ? REAR_CAMP_NE : REAR_CAMP_SE; at = p.x < W.x - 1 && Math.hypot(p.x - W.x, p.z - W.z) >= 4 ? W : E; r = 2.5; q.route = true; q.waiting = false; }
      if (inRearCamp(p)) { at = rearCampExit(p); r = 2.5; q.route = true; q.waiting = false; }
    } else {
      at = COVER; q.waiting = true; r = 8;
    }
    q.x = at.x; q.z = at.z; q.r = q.hide = r;
    q.arrived = q.waiting && Math.hypot(p.x - at.x, p.z - at.z) < r;
    // 11/18 20:40 UTC クラウド 雑賀の持ち主（写真：退きの段の▼に「高岸の下」）：この▼は名を持たず、
    //   共通の▼が任務の手引きの古い札の字（②の「高岸の下へ付け」）から名を拾っていた。今指す所の名を段ごとに持たせる。
    q.label = saikaPinName(rt, at);
    q.step = F.step;
    return q;
  },
  // 東岸の農耕地と西岸の雑賀荘は市の地理図を手掛かりにする。渡河地点の実測ではない。
  // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
  introPlace: '小雑賀川の東岸',
  // 史実と操作を同じ案内へまとめる。重複した指定で史実の説明を上書きしない。
  // 公記巻十の山手・浜手の区別。詳しい諸将・分進の日付は戦後の史実に残す。
  // https://ja.wikisource.org/wiki/信長公記
  introText: '天正五年二月、織田軍は山手と浜手の二手で紀伊の雑賀を攻める。山手の先手は堀秀政。\n小雑賀川の向こうは馬も上がれぬ高い岸と柵。雑賀の鉄砲が待ち構える。',
  noTaisho: true, // 信長・孫一をこの局地へ自動配置し、討取り・本陣襲撃で決着させない。
  // 公記は高岸・柵・鉄砲による渡河阻止を記し、この局地の兵力比は記さない。
  // 共通の開戦演出は正面百五十歩先を仮の大軍として映すため、
  // 雑賀では通常の開戦視点を使い、実際の川岸と守りを見せる。描く兵は減らさない。
  noDespair: true,
  compactIntro: true,
  introTaskFirst: true, // 最初の行き先と操作を、人物・川岸の補足より先に読む。
  noGroundGuide: true, // 通し確認に残った足元の印を止め、行き先の印を残す。
  quietArmyCalls: true, // K122（iMac 11/16）：中央に「敵が横から回り込む」「味方が追撃に移った」の字が浮いた。字は出さず、法螺と動きで伝える。
  noTravelArrow: true, // 道案内専用の足元・画面端の矢印も出さない。
  flagDirectionOnly: true, // 歩数は任務にある。添える行は向きだけにして二重表示を避ける。
  compactTravelArrow: true, // 道案内は行き先の短い矢印。手前の兵を太い帯で隠さない。
  singleRouteGuide: true, // 道筋が描けた時は足元からの案内線を重ねず、行き先の印を残す。
  compactDestinationSign: true, // 携帯の中央で旗の印が兵の上半身を隠さない。
  groundFlagGuides: true, // 杭抜きの実旗を縦長の白枠で覆わず、根元の小印へ案内する。
  footFlagGuides: true, // 実旗を指定した時も根元の印一つ。本人や任務札から長い線を渡さない。
  compactFlagGuide: true, // 戻る隊旗も足元へそろえ、川面と兵の姿を空ける。
  compactRetreatSign: true, // 手傷で退く時も小さい旗と矢印を使う。
  retreatArrowLength: 64, // 退避先まで白線を渡さず、足元の短い矢印と旗で示す。
  keepRetreatReason: true, // 「ここへ」だけにせず、手傷・囲まれ・息切れの理由を残す。
  keepWoundRetreatReason: true, // 負傷しても杭抜きの小旗へ戻る下知に置き換えない。
  keepRetreatGestureReason: true, // なぞる向きは補足へ。手傷の理由と戻る仕事を見出しに残す。
  woundEffectMin: .05,
  // 浅い手足の傷だけで、渡河中も退避先へ往復させない。
  // 出血・深手・包囲・息切れと、被弾直後の退避は共通の判定に任せる。
  woundRetreatNeeded(rt) {
    const u = rt.player.u;
    return u.wounds?.bleed > .0001 || u.hp < u.maxHp * .3 || u.woundSlow > .15 || u.armWound > .15;
  },
  treatmentCrossSign: true, // 杭抜きの旗と、手当てする場所の十字を見分ける。
  treatmentApproachLabel: '味方へ下がって手当て',
  treatmentMoveCaption(rt) {
    // 手当てへ移動中も、操作の説明だけで出血と退避の目的を隠さない。
    return rt.def.treatmentGuideLabel(rt, rt.hud.retreatGuide);
  },
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treatmentReady) return p.treating ? '「手当て」を押し続けよ' : '「手当て」を三秒長押し';
    if (!cue?.valid) return '構えて、味方の後ろへ下がれ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '味方へ下がって手当て';
    if (p.treatmentNext > rt.t) return 'ここで待て。手当ての支度中';
    if (p.aiming || p.draw > 0 || p.chargeT > 0) return '狙いを外し、ここで止まれ';
    return 'ここで止まれ。敵が離れたら手当て';
  },
  compactDestinationArea: true, // 待つ範囲が画面を横切る時は輪を省き、旗と下知を残す。到着判定は変えない。
  // 近い持ち場を四角へ縮めても、肩越しでは兵を覆う。上限付きの足元の輪を使う。
  smallTaskAreas: true, smallRetreatAreas: true, taskAreaFootRing: true,
  compactGroundGoalRing: true, subtleGroundGuides: true,
  hidePlayerSign: true, // 自分は背中と足元で見分けられる。近い視点で切れる白い輪を重ねない。
  playerFootSignOnly: true, // 別経路で描く本人の白い人型も抑える。見やすさ優先の設定は残す。
  teamSignsOnly: true, // 味方の白い人型を省き、頭上の丸で見分ける。
  noUnitContrast: true, // 敵側には上の指定が効かない。体からずれる白い人型を省き、頭上の敵味方の印を残す。
  compactCombatGuides: true, // 接敵の向きは既存の短い矢印で示し、構えと槍先を空ける。
  enemyCornerSign: true, // 敵案内が読む四隅の指定。胴を太い白枠で囲まない。
  enemyFrameAtPosition: true, // 骨の更新前でも、今いる場所へ印を合わせる。
  enemyFootRingRadius: .4, // 足元の小印にし、隣の兵や川岸を白輪で覆わない。
  compactApproachGuide: true, // 間合いへ寄る時も、短い足元の矢印で示す。
  subtleFlagFrames: true, // 実物の小旗には細い輪だけを添える。
  subtleTargetFrames: true, // 戻る隊旗の囲みを細め、布と旗持ちの姿を見せる。
  subtleEnemyFrames: true, // 狙う敵は細い四隅で示し、構えと装具を太い箱で覆わない。
  namedGuideMarkers: true,
  coverGuidePlace: true, // 鉄砲を避ける物陰を、川を渡る途中の「旗へ戻れ」と取り違えさせない。
  coverGuideLabel: '鉄砲を避け、物陰へ',
  // 危険への退避と、渡河後の引き退きの下知を区別する。
  retreatGuideLabel(rt, reached) {
    if (reached) return rt.flags.step === 1 ? '構えよ。敵が離れたら小旗へ' : '味方のそばで構えよ';
    const p = rt.player;
    // 被弾直後の退避は軽い傷でも出る。深手かどうかは残る体力で分ける。
    if (p.u.hp < p.u.maxHp * .3) return '深手だ。味方へ下がれ';
    if (p.u.mobbed) return '囲まれた。味方へ下がれ';
    if (p.u.wounds?.bleed > .0001) return '血が出ている。味方へ下がれ';
    if (p.u.woundSlow > (this.woundEffectMin ?? 0)) return '足にけが。味方へ下がれ';
    if (p.u.armWound > (this.woundEffectMin ?? 0)) return '腕にけが。味方へ下がれ';
    if (p.sta < 20) return '息を整えよ。味方へ下がれ';
    if (rt.t < (rt.retreatUntil || 0)) return '手傷だ。味方へ下がれ';
    return '敵から離れ、味方へ';
  },
  // 退避を先に教えつつ、元の仕事と進みを同じ一枚に残す。
  // 手傷の歩数表示だけで、杭抜きや最後の守りを忘れさせない。
  taskDetail(rt, title, progress) {
    const cue = rt.hud.retreatGuide, F = rt.flags;
    if (!cue?.active || !cue.valid || F.ending) return progress;
    const reached = Math.hypot(cue.x - rt.player.u.pos.x, cue.z - rt.player.u.pos.z) < cue.radius;
    const reason = cue.treatment ? this.treatmentGuideLabel(rt, cue) : this.retreatGuideLabel(rt, reached);
    // 見出しに退避の理由が出ていれば繰り返さず、仕事の進みを残す。
    const detail = title.startsWith(reason) ? '' : `${reason}\n`;
    // 退避中も作業兵の状態と長押しの説明を残し、零％のまま待たせない。
    return `${detail}${progress}`;
  },
  // 元気に渡る・引き返す間は中央の口を案内する。応戦・深手・息切れでは身を守る案内を残す。
  routeGuidePriority: (rt) => !rt.flags.ending && (rt.flags.step === 2 || rt.flags.step === 3) &&
    rt.player.inCombatT <= 0 && rt.player.u.hp >= rt.player.u.maxHp * .6 &&
    !rt.player.u.mobbed && rt.player.sta >= 20 && rt.t >= (rt.retreatUntil || 0),
  // 行き先と危険を避ける印を、同じ「ここへ」で呼ばない。
  travelGuideLabel(rt) {
    const F = rt.flags;
    if (F.ending) return rt.player.u.pos.x <= -8 ? '中央の口へ' : '後ろの陣へ';
    if (rt.phase === 'mono') return rt.markers.some((m) => m.id === 'monoRaid') ? '川上から渡る雑賀衆へ' : '川上の物見の場へ';
    if (rt.phase === 'tsutsumi') return rt.markers.some((m) => m.id === 'tsutsumiR') ? '堤を取り返す雑賀衆へ' : '川下の堤へ';
    if (F.step === 6) {
      const m = F.envoy?.units[0], p = rt.player.u.pos;
      const d = m ? Math.hypot(p.x - m.pos.x, p.z - m.pos.z) : Infinity;
      return m && (F.envoyMet ? d > 30 : d >= 12) ? '雑賀の使者へ' : '佐久間信盛の陣へ';
    }
    if (F.step <= 1) return '川べりの小旗へ';
    // 中央へ揃える印と、その先の岸を同じ「渡り口」で呼ばない。
    if ((F.step === 2 || F.step === 3) && rt.markers.some((m) => m.id === 'riverTurn')) return '中央の口へ';
    if (F.step === 2) return F.reached ? '西岸の高岸の下で、川へ向き直って構えよ' : '西岸の足場へ';
    return F.step === 3 ? '東岸の旗へ' : F.step === 4 ? '竹束へ' : '東岸の旗へ';
  },
  keepWaitOrderLabel: true, // 待つ場所の共通表示でも、見張り・応戦・守り終えた待機を区別する。
  waitOrderLabel(rt, reached) {
    if (rt.flags.step === 2) return reached ? '西岸の高岸の下で、川へ向き直って構えよ' : '西岸の高岸の下へ戻れ';
    if (rt.flags.step === 5 && !rt.flags.ending) {
      if (!reached) return '東岸の旗へ戻れ';
      return rt.flags.holdTask || '旗のそばで川沿いを見張れ';
    }
    return reached ? '東岸の旗のそばで川沿いを見張れ' : '東岸の旗へ戻れ';
  },
  dodgeLabel(_rt, direction, rain) {
    return direction ? `${direction.startsWith('右') ? '右' : '左'}へよける` : rain ? '矢をよける' : '敵から離れよ';
  },
  // 退避の仮の旗を、杭抜きの小旗や東岸へ戻る隊旗と呼び分ける。
  dodgeGuideLabel(_rt, arrived, rain) {
    return arrived ? 'ここで構えよ' : rain ? '矢を避ける印へ' : '敵を避ける印へ';
  },
  staminaLabel: '気力',
  // 足元で待つ下知と取り違えない。防いだ後の反撃も同じ操作札で教える。
  guardStartText: '敵の一撃を防げ',
  guardWaitText: '構えて一撃を防げ',
  meleeApproachText: '印の敵へなぞって進む', // 反撃の案内は、任務の小旗と呼び分ける。
  releaseGuardForAttack: true,
  // 二十秒を数える間も、遠い敵を追う案内で持ち場から誘い出さない。
  // 案内する相手そのものを調べる。別の敵が近いだけで遠い反撃先を許さない。
  meleeGuide(rt, enemy) {
    if (rt.flags.step !== 5) return true;
    const p = rt.player.u;
    return !!enemy && enemy.team !== p.team && bankReady(enemy) && !enemy.noTarget &&
      !enemy.isStruct && enemy.type !== 'gun' && enemy.type !== 'bow' &&
      Math.hypot(enemy.pos.x - p.pos.x, enemy.pos.z - p.pos.z) <= 4.5 &&
      Math.abs(enemy.pos.y - p.pos.y) < 3 && !rt.army.wallBetween(p.pos, -1, enemy.pos);
  },
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u;
    if (!enemy || !bankReady(enemy) || enemy.atk || enemy.swing && !enemy.swing.done ||
        Math.abs(enemy.pos.y - u.pos.y) > 1.5 ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) > P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust') ||
        rt.army.wallBetween(u.pos, -1, enemy.pos)) return false;
    // 別の槍が本人へ振り下ろされる間は、防ぐ案内を続ける。
    for (const e of rt.army.threats || NO_HOSTS) {
      if (e.team === u.team || !bankReady(e)) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5) return false;
    }
    return true;
  },
  nearAllyFadeRadius: 1.1, // 視点へ入り込む一人だけ避け、隣の具足は濃く残す。
  nearAllySolidBody: true, // 顔・胴を別々に透かし、首だけ浮く姿を作らない。
  nearAllyWholeOcclusion: true, // 自分との間を塞ぐ味方も、描く間だけ全身で避ける。
  nearAllyHorseFade: true, // 目の高さを越える騎手だけでなく、手前の馬の胴も透かす。
  nearHatFadeRadius: 0, // 笠と首布を透かさず、視点への食い込みは全身で避ける。
  nearSpearFade: false, // 一律に槍を縮めず、視線を塞ぐ柄だけ既存の判定で避ける。
  nearLongWeaponRadius: 3.2, // 目のすぐ脇だけ避ける。十歩以内の味方全員を素手にしない。
  nearGroundSpearRadius: 12, // 川岸に落ちた長柄も、持ち手から離れた穂先まで拾う。
  nearGroundSpearClearance: 3, // 視点の下や脇へ差し込む落ち槍も避け、画面を横切る柄を残さない。
  nearFlagWholeOcclusion: true, // 視界を塞ぐ旗は竿と布を一緒に避け、浮いた黄色い板を残さない。
  nearEnemyWeaponSolid: true, // 戦う相手の槍を距離だけで消さず、構えと間合いを見せる。
  keepPlayerWeapon: true, // 自分の槍も構えている手元から消さない。
  nearFlagFadeRadius: 6, // 横から入る長い幟も、本人との間を塞ぐ時だけ避ける。
  camPull: 1.1, camLift: 0.45, // 味方の笠が手前へ重なっても、構えと足元を見る余白を保つ。
  // 任務の文と印の名前が違っても、今の作業場へ案内する。
  guideMarker(rt) {
    const F = rt.flags;
    if (F.ending) return 'goal';
    if (F.step === 1) return F.workIndex >= 0 && F.workIndex < 3 ? 's' + F.workIndex : '';
    if ((F.step === 2 || F.step === 3) && rt.markers.some((m) => m.id === 'riverTurn')) return 'riverTurn';
    return 'goal';
  },
  fullDrawArea: true, // 直接描画でも、前の影・仕上げの描く範囲を画面へ持ち越さない。
  noDistantBattle: true, // 備え表にない軍勢と川を越える自動の押し合いを足さない。
  botOrders: true, // 杭抜き・渡河・引き退きの道順を、遊び手の突進で上書きしない。
  taskDetails: true, // 携帯でも、杭の本数・縄を引いた割合・長押しの案内を残す。
  keepCombatTask: true, // 操作の札が出ても、杭抜きの本数と進み具合を隠さない。
  keepCombatTaskDetail: true, // 退避・応戦の見出しでも、作業の進みと復帰先を残す。
  keepTaskWithWork: true, // 作業釦だけを選び、任務を知らせの候補から外さない。
  keepTaskWithGuard: true, // 構える釦が出ても、杭抜き組を守る目的を残す。
  keepTaskWithDodge: true, // よけた後も、作業の小旗へ戻る指図を残す。
  keepTaskWithRain: true, // 鉄砲を避ける間も、杭抜きの本数と戻る小旗を残す。
  keepTaskWithCoach: true, // なぞる手ほどきだけで、元の任務を知らせの候補から外さない。
  keepTaskLabel: true, // 応戦中も「杭のそばで敵を払え」など、守る目的を残す。
  keepCombatTaskHeading: true, // 携帯の接敵案内で見出しまで操作文へ替えない。操作は下の一行だけ。
  keepTaskPanel: true, // 敵の胸元へ札を動かさず、任務と進みを同じ欄に保つ。
  keepApproachTaskPanel: true, // 敵へ寄る時も同じ欄を使い、旗へ戻る目的を読み続けられるようにする。
  // 近くの味方一人を自動で護衛対象にせず、杭抜き・渡河・引き退きの下知を保つ。
  keepRescueTaskLabel: true,
  guardGuideAllowed: () => false,
  keepDestinationTask: true, // 小旗へ着いても、護衛や長押しを「旗へすすめ」で消さない。
  keepFlagTravelTask: true, // 「あの旗へ」に替えず、何か所目の小旗かを残す。
  // 歩数は下の方向案内に一本化する。到着半径を引いた別の歩数を見出しへ重ねない。
  flagTravelLabel: (_rt, title) => title,
  keepFlagArrivalTask: true,
  immediateTaskChanges: true, // 到着・応戦・長押しの切り替えを十秒待たせない。
  immediatePhaseTasks: true, // 渡河から引き退きへ替わった下知をすぐに見せる。
  noReserve: true, // 近い控えの置換とは別に、後詰の新兵を足さない。
  // 自動の備も岸ごとの持ち場に置く。川中や対岸に味方を作ると、杭越しの追撃で止まる。
  // 11/15 クラウドす（K324・act bot 196秒「新手12人が重なり17組で止まる」(-58,21)）：西岸の家並み（-66,±27・半径14）の中には置かない。
  //   家の間に置かれた新手は、柵の内の空きへ出る道を家に塞がれ、一点に重なったまま動けなかった。
  // 11/15 クラウドい：家並み（x=-48.5・|z|44〜134）の東側 x>-56 の新手は家の間（隙1.5m）で足を塞がれ (-44,48) で20秒止まった。|z|>=40 では家の西 x<=-56 だけに置く。
  // 11/18 K358③ クラウド k365-cloud-50（照らし直し「200秒は空の野に一人」）：渡河と退きの段（step 2・3）は、川を渡る先手と杭の組で前60m が埋まったと見なされ、
  //   柵の上の雑賀の新手も東岸の味方の新手も出なかった。この二段だけ前を敵の本物の数で数える（野田福島 cloud-13 と同じ手）。置き場は下の reserveOk のまま（敵は柵の奥・味方は竹束の東）
  frontFillFoe: (rt) => rt.flags.step === 2 || rt.flags.step === 3,
  reserveOk: (rt, p, foe) => !rt.flags.bankCeasefire && rt.flags.step < 6 &&
    Math.abs(p.z) < 100 && (foe ? p.x <= -54 && (Math.abs(p.z) < 40 || p.x <= -56) && Math.hypot(p.x + 66, Math.abs(p.z) - 27) > 24 : p.x >= 16),   // 新手は幅18の横の列。端の兵も家に掛からない間を取る
  reserveRelease: () => false, // 渡河と寄せは筋書きの組が担い、二線は岸を守る。
  reserveFold: (rt) => !!rt.flags.bankCeasefire || rt.flags.step >= 6,
  footRunners: true, // 杭と竹束が並ぶ浅瀬では使番も徒歩。馬で作業兵の間へ割り込まない。
  // 共通の二騎は別枠で作られ、徒歩の指定も母衣の指定も通らない。
  // この狭い作業場では置かず、下知は既存の徒歩の使番に任せる。
  noCouriers: true,
  sideTaskAfter: Infinity, // 高岸の櫓を取る用事を足さず、渡河と引き退きの下知を守る。
  // 杭抜きも護衛の戦う段。任務の文が変わっても小勢の寄せを止めない。
  frontlineDensity: { phases: ['stakes', 'cross', 'regroup', 'hold'] },
  // 11/21 クラウド（雑賀の持ち主・act bot 316秒★★「土橋の手 柵の南 二が一点に重なって止まる」3回）：共通の起こし（fujin_wake.js K457）が
  //   西岸の柵の後ろの雑賀の塊（布陣の表 saS1〜6）を「かかれ」にし、川へ向かって柵（x −47）に当たって六人が一点に詰まっていた。
  //   史実の雑賀は柵の内から撃って岸を守り、柵を降りない（kaito 11/6 BY「敵が柵から降りてくる（中から撃つ）」）。雑賀の塊は起こさず持ち場で撃たせる。
  //   柵の後ろ（x −68・−96）は川（前線）から五十〜八十m＝K495 の「前線から百五十m より後ろ」には入らない。織田の塊は従来どおり起こす。
  fujinWakeHold: (rt, g) => g.team === 1,
  wakeRoom: 235, // 使番の余地を残し、近い控えを同じ場所の本物へ替える。
  // 身の回りの当時の場（timeslip_field.js）。天正五年二月は今の三月半ば・早春。
  // 小雑賀川の岸はぬかるみ、去年の枯れ葦と芽吹いた草が混じる。渡り口ほど踏み荒らされ、倒れた槍と雑賀方の旗が多い。
  timeslip: {
    wet: 0.6, dust: 0.15, trample: 0.3, debris: 1, arrows: 0.25, reeds: 0.85,
    grassLift: 0.18, grass: 0xd2c48e, grassTints: [0xffffff, 0xe8dcb0, 0xb8cc8c], grassH: 1.0, tallGrass: 0.6,
    flagColors: [0xe6dfcc, 0x24211e, 0x713a30],
    fights: [[SHORE.x, SHORE.z, 26], [EAST_MOUTH.x, EAST_MOUTH.z, 22], [WEST_MOUTH.x - 10, WEST_MOUTH.z, 24], [COVER.x, COVER.z, 16]],
  },
  noHorse: true, namedHorse: true,   // 11/18 K358：名のある将だけ馬上
    // 小雑賀川は膝まで水の渡りと高い岸（「馬も上がれぬ高岸」）。徒歩で杭を抜き、竹束の陰で列を整える。
  playerRegen: 0.015,   // 稲生の標準：戦っていない間は命がゆっくり戻る（岸の鉄砲・矢で削られたまま作業へ戻れない事を防ぐ）
  spawn: { x: 8, z: -6, heading: WEST },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.6倍に、刃を受けた後の3秒は次の刃を通さない（bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.8,   // 11/19 K360⑦：本人を軽くするのは八割まで
  meleeGrace: { rate: 1, burst: 1, interval: 3 },
  world: {
    // 12/09 クラウドわ K834：地面の端だけ外へ（saika/wide.js）。川・高岸・柵・家並み・陣・田の座標は変えない。前の広さでは三つとも無し＝今のまま
    ...(SK === 1 ? {} : { groundHalf: SA_HALF, groundSeg: SA_SEG, moveLim: SA_LIM }),
    noboriBand: 2, blockForm: true,   // 11/18 K358（天王寺の物差し③太い塊と幟の林）：東岸の先手と西岸の鉄砲衆を厚い四角の塊にし、二人に一人を幟に（クラウド kaito2）
    namedHorse: true,   // 11/18 K358（K315「名のある武将は馬に」）：堀秀政ら名のある将だけは馬上（兵は膝までの渡りなので徒歩のまま）
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    blockedHint: () => '陣幕は東にある。西へ進み、杭の印へ寄れ。渡る時は中央の口を通れ',
    // 公記のこの渡河記事には天候・時刻の記載がない。昼と湿った岸は見た目の復元。
    seed: 15772, time: 'day', fieldStage: 'fallow', muddy: 0.6, waterSlow: true,
    // 11/8 critic60（八1・二2）：二月下旬なのに強い真昼の光と濃い影・青々した草だった。薄雲の冷たい光と、枯れ野・葉の落ちた木に
    overcast: true, winter: true, autumn: true,
    // 早春の晴れた昼。対岸の家並み・井楼・松を霞で白く透かさない（10/28 資料との差：透けた白い木の絵）。松の樹冠の縁も板の段にしない。
    fogFar: 360, raggedPineCrowns: true,
    // 東は＋横、南は＋奥行き。共通の正回転では南の日が東へ戻るため、西へ進める。
    // 当日の時刻は不明。移動の速さと光・影の品質は保ち、方角だけを合わせる。
    // https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html
    sunDriftSign: -1,
    // 川を往復して画面外へ出た兵も、手首と指・具足を同じ位置へそろえる。
    // 槍は持ち主と同じ束で描き、透かした兵の柄だけを宙へ残さない。
    drawTimeUnitParts: true, fullTipMatrices: true, movingHiddenBones: true,
    // 胴や騎手の骨へ刺さった矢を、親の縮尺で長槍ほどに引き伸ばさない。
    keepPinnedArrowSize: true, pinnedArrowAxisScale: true, pinnedArrowRenderScale: true,
    // 川岸の足の踏み替えと、槍衾の呼吸・押し返しを一人ずつずらす。当たりの間は変えない。
    variedMarch: true, livingSpearHedge: true,
    // 川沿いの二つの軽い斬り合いは、十六歩先から黒い輪郭へ落とさない。
    // 既存の袖・顔のある中距離の形を使う。控えも腕を省いた黒い胴にしない。
    // 兵数と実兵への置換は増やさない。
    clashMiddleDetail: 40, lowArmyDetail: true, middleInfantryArms: true,
    noHaori: true, // 本の足軽の具足姿へそろえ、組頭にも陣羽織・母衣を着せない。
    // 弓は柵の控えにまとめる。実際に放つ矢だけを飛ばし、数十本の追加矢を降らせない。
    noArrowRain: true,
    // 岸の石と根元の葉を立体にし、近い三角の黒い塊を作らない。
    groundedSlopeRocks: true, curvedRockTufts: true, rockDrawGround: true,
    // 11/8 critic60（八1）：川原の石が黒い半球の同じ丸さに並んだ・近くの松が円盤を重ねたお盆の形だった。石は形を崩した丸い岩、木は立体の枝葉に
    roundRocks: true, rockLowerRimContact: true, thickTrees: true,
    tabaSolid: true,   // 据えた竹束は人も馬も抜けられない（騎馬が竹束の中を素通りした。11/8 critic60）
    rockSlopeContact: true, // 回転した岩の腹と縁を、描く川岸の斜面へ埋める。設営時だけ。
    litRockTufts: true, // 葉の裏にも空の光を当て、岩際の根草を黒い刃にしない。
    // 落ちた笠に首の垂れ布を残さず、川岸に縁を着ける。
    bareFallenHats: true, slopeLitter: true,
    longitudinalSpearFalls: true, // 握りではなく穂先と石突で岸の高さを測り、落ち槍を宙へ持ち上げない。
    // 横倒しのひねりを地面へ収め、亡骸と落ちた槍を重ねすぎない。
    groundedFalls: true, settleSideFalls: true, spreadFalls: true, crumpledFlags: true,
    // 同時に撃たれても膝が折れる間をずらし、体が地に着いた時にだけ重い音を出す。
    fallPaceSpread: 0.35, groundedFallImpact: true,
    // 湿った岸では白い土煙を立てず、既存の粒の枠で低く暗い泥を散らす。
    wetEarthBursts: true,
    // 土塊の升の境を陰と凹凸から除き、川岸を敷石の格子に見せない。
    softEarthCrust: true,
    nearAllyFadeRadius: 1.1, // 更新側も描く直前の全身よけに合わせる。
    // 共通の八十歩の上限では、昼でも対岸と後陣が白く消える。
    // この川岸だけ見通しを延ばす。兵・草木の数や細かい形の距離は増やさない。
    battleViewDistance: 160, smokeFogFloor: 300,
    // 火口の煙は残し、数十秒溜まる名残だけ小さく短くする。
    gunHazeScale: .65,
    streams: [{ pts: RIVER, w: 12, depth: 0.65, sedimentWater: true }, ...(TOWN_DITCHES)],
    // 陸道は水際で切る。川床まで道扱いにして急な岸を登れる抜け道にしない。
    // 川上・川下の小組は従来どおり浅い川床を渡る。橋は史料にないので描かない。
    paths: [[[150, 0], [30, 0], [-6, 0]],
      // 紀ノ川方面の北へ通じる後方の陸道。正確な道筋は復元で、渡り口そのものは画面外。
      ...(SETTINGS.quality === 'high' ? [[[96, -240], [96, -140], [96, 0]]] : []),
      // 川を限って対陣する東岸も、川上・川下の控えを後方道へ結ぶ。
      // 山手勢の配置を補う復元の陣内道。公記に道筋の記載はない。
      // 田（x >= 108）と焼失家屋（x=78、z <= -112）の外で既存の道へ接続する。
      // 川べりの戦列・渡り口から離し、地面の道判定だけで表す。
      ...(SETTINGS.quality === 'high' ? [
        [[96, -70], [50, -70]],
        [[96, 0], [96, 70], [50, 70]],
      ] : []),
      // 根来寺は小雑賀の北東。田と畦の既存の口を保ち、田の外で北東へ折る。
      // 市公開の地理図を手掛かりにした方角の復元で、当日の行軍路の断定ではない。
      // 渡河・斬り合いの持ち場から離し、兵や地面の形は増やさない。
      ...(SETTINGS.quality === 'high' ? [[[240, -170], [196, EAST_ROAD_Z], [184, EAST_ROAD_Z], [96, EAST_ROAD_Z]]] : []),
      ...(SETTINGS.quality === 'high' ? TOWN_PATHS : []),
      // 公記の高岸の守りを、後備えから孤立した三つの備えに見せない。
      // 柵の西の平坦部だけに連絡路を補う。道筋は復元で、史料の街道ではない。
      // 番所・長屋・集落の水路を避け、高岸や川床には登れる道を通さない。
      ...(SETTINGS.quality === 'high' ? [
        [[-86, -64], [-86, 0], [-86, 64]],
        [[-110, 0], [-86, 0], [-57, 0]],
        [[-86, -64], [-57, -64]], [[-86, 64], [-57, 64]],
        // 備えから川沿いの集落へ。水路の手前で東へ折れ、既存の町道へつなぐ。
        // 高岸の西に収め、柵を越える道・橋・新しい渡り口は作らない。
        // 陣と集落をつなぐ景観の補完で、当日の連絡路が判明したものではない。
        [[-86, -64], [-86, -110], [-45, -110], [-45, -140]],
        [[-86, 64], [-86, 110], [-45, 110], [-45, 140]],
      ] : []),
      [[4, 140], [-5, 140]], [[-35, 140], [-120, 140]],
      [[4, -140], [-8, -140]], [[-37, -140], [-120, -140]]], height,
    ...(K0102YAMA ? { farLift: (x, z) => (x < -SA_HALF ? yamaHill(x, z) - yamaHill(-SA_HALF, z) : 0) } : {}),
    paddy: eastFields,
    tint(x, z, h, c) {
      if (x < -38 && x > -140 && Math.abs(z) < 200 && !townClearing(x, z)) {
        const spring = .5 + .5 * Math.sin(x * .19 + Math.sin(z * .13)) * Math.cos(z * .23);
        // 若草と越冬した枯れ草の斑。色だけで草原を明るい緑一色にしない。
        c.copy(SAIKA_DRY).lerp(SAIKA_YOUNG, spring).multiplyScalar(.48);
        if (SETTINGS.quality !== 'high') {
          const field = Math.max(0, saikaFieldAt(x, z));
          c.lerp({ r: .235, g: .205, b: .115 }, field * .9);
        }
      } else if (x >= -38) {
        // 東岸（織田の持ち場）も二月の枯れ芝に若草が少し（資料との差 10/28：岸の草が初夏の緑一色だった）。
        const spring = .5 + .5 * Math.sin(x * .23 + Math.sin(z * .17)) * Math.cos(z * .19);
        // 草の割合は色の緑の勝ちで決まるので、緑をわずかに勝たせたまま枯れ色の黄土へ寄せる（裸の砂地にしない）。
        const k = (c.r + c.g + c.b) / .76;
        c.setRGB(.34 * k, (.326 + spring * .03) * k, .21 * k);
      }
      // 高岸の雨筋と崩れた砂土。足場と登れる傾斜は変えず、法面だけへ不規則に重ねる。
      const slope = Math.max(0, 1 - Math.abs(x - (BANK + 8)) / 7)
        * Math.max(0, Math.min(1, (115 - Math.abs(z)) / 15));
      const wash = Math.pow(.5 + .5 * Math.sin(z * 1.71 + Math.sin(z * .31) * 2 + x * .22), 6);
      const patch = .5 + .5 * Math.sin(z * .47 + x * .8) * Math.sin(z * .19 - x * .57);
      c.lerp({ r: .37, g: .28, b: .18 }, slope * Math.min(.8, wash * .65 + patch * .35));
      if (SETTINGS.quality === 'high') {
        // 公記の「岸高く」を土の急岸として見せる景観の補完。地層の実測ではない。
        // 雨筋だけの一様な斜面にせず、高さに沿う薄い土色の帯を重ねる。
        // 地面の頂点色だけを使い、岸の高さ・傾斜と歩ける範囲は保つ。
        const layer = .5 + .5 * Math.sin(h * 10 + Math.sin(z * .12) * .7);
        c.lerp({ r: .49, g: .37, b: .24 }, slope * layer * .24);
      }
      if (SETTINGS.quality === 'high') {
        // 西の砂地を地面の色へ織り込み、既存の草・木・兵・陰影の細かさを保つ。
        // 後で屋敷の踏み跡と水際の湿った土を重ね、砂で塗り潰さない。
        c.lerp(westSandSoil, westSand(x, z));
        // 田を水田の青や夏草にせず、既存の地面に土色の区画と畦の余白を描く。
        c.lerp(fieldSoil, eastFields(x, z) * .9);
        // 田を一面の水田にせず、乾いた溝底と湿った土の筋を描く。
        c.lerp({ r: .28, g: .25, b: .18 }, fieldDrain(x, z) * .8);
        // 本の屋敷地のような踏み固めた砂土。水路と外の岸は土色で塗り潰さない。
        const dz = Math.abs(Math.abs(z) - 156);
        const yard = Math.max(0, Math.min(1, (x + 120) / 2, (-53 - x) / 2, (13 - dz) / 2));
        const road = Math.max(0, Math.min(1, (x + 119) / 2, (-42 - x) / 3, (3 - dz) / 1.5));
        const wear = .85 + .1 * Math.sin(x * .83 + z * .57) * Math.sin(z * 1.13);
        c.lerp({ r: .48, g: .405, b: .30 }, Math.max(yard * .78, road * .92) * wear);
      }
      if (z >= RIVER[0][1] && z <= RIVER[RIVER.length - 1][1]) {
        const cx = riverCenter(z);
        const edge = Math.abs(Math.abs(x - cx) - 12);
        if (edge < 4) {
          // 西の砂地と東の農耕地の色を残し、水際だけ湿った土へつなぐ。
          // 当日の河床の粒度は不明なので、両岸を一律の明るい礫浜にはしない。
          const grain = .92 + .08 * Math.sin(x * 3.7 + z * 5.3) * Math.sin(z * 2.9 - x * 4.1);
          c.lerp({ r: .27 * grain, g: .22 * grain, b: .14 * grain }, (1 - edge / 4) * .75);
        }
      }
    },
    // 11/5 fixc1732（九5・四1）：佐久間の陣の脇と使者の道に切り抜きのような木が近く写った。陣の周りと道は開けた田畑にする。
    clear: (x, z) => (Math.abs(z) < 90 && x > -90 && x < 135) || (x > -20 && x < 50 && z > -185 && z < -80)
      || townClearing(x, z) || fieldClearing(x, z) || ruinClearing(x, z)
      || mirokuD(x, z) < MIROKU.top + 5,
    // 早春の踏み荒らされた川岸。背の高い株を減らし、泥と兵の足元を見せる。
    trees: Math.round(304 * SA_AREA), noBamboo: true, tufts: Math.round(1700 * SA_AREA),   // 12/09 K834：広げた面積の分だけ（林と草の濃さは前のまま）
    tuftTint: 0xc5b99b, thickTrees: true, roundNeedles: true, layeredNeedles: true, detailedBoardShields: true,
    tuftColor(x, z, c) {
      const spring = .5 + .5 * Math.sin(x * .19 + Math.sin(z * .13)) * Math.cos(z * .23);
      // 材質の枯れ草色を掛けた後も若草色になるよう、株の色を補正する。
      c.copy(SAIKA_DRY).lerp(SAIKA_YOUNG, spring);
      // 砂丘まで湿った川岸と同じ若草色にしない。地面と同じ乾湿の境を使う。
      // 市公開の砂州・砂丘の地理を手掛かりにした色の復元で、当日の植生は不明。
      // 既存の株の色だけを変え、草・兵の数や形、材質は増減しない。
      if (SETTINGS.quality === 'high') c.lerp(SAIKA_DRY, westDrySand(x, z) * .8);
      const field = saikaFieldAt(x, z), ridge = Math.cos((x + 122) * 5.236);
      if (SETTINGS.quality !== 'high' && field > .15 && ridge > .65 && Math.sin(z * .91 + x * .37) > .72) {
        c.copy(SAIKA_FLOWER);
      }
      c.setRGB(c.r / SAIKA_DRY.r, c.g / SAIKA_DRY.g, c.b / SAIKA_DRY.b);
    },
    // 草の総数を増やさず、法尻と東岸の道肩へ群落の起点を寄せる。
    undergrowthBands: [
      { x: -40, z: 0, w: 3, d: 105 },
      { x: -36.5, z: 0, w: 1.1, d: 100 },
      { x: -3, z: 0, w: 2.5, d: 85 },
      { x: 20, z: 0, w: 5, d: 90 },
      { x: -105, z: 0, w: 15, d: 110 },
      { x: -71, z: 86, w: 11, d: 23 },
      { x: -71, z: -86, w: 11, d: 23 },
    ],
    // 写真の井楼の通し柱と、交互に重ねた横木。雑賀の二基だけが指定する。
    lookoutLogFrame: true,
    // 既存の枝先の凹凸と閉じた樹冠を使い、積んだ円錐と裂けた葉の面を避ける。
    raggedNeedles: true, softFarNeedles: true, closedFarCrowns: true, unevenCrowns: true,
    // 市の地理図が示す低地・砂州に合わせ、共通の杉主体の林を松の多い木立へ。
    // 樹種の比率は景観の補完。総数・配置・乱数の消費と既存の共有形は保つ。
    // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
    treeMix: SETTINGS.quality === 'high' ? { sugi: .12, matsu: .78 } : undefined,
    // 市のガイドが示す東の農耕地・西の砂州を、戦場外の森で塞がない。
    // 共通の遠景は近景の treeDensity を通らないため、同じ疎林の景観を別途指定する。
    // 本数の割合は復元。兵の密度・木の形や材質の細かさは変えない。
    farTreeDensity: SETTINGS.quality === 'high' ? (x, z) => {
      if (x > 0) return .08;
      if (mirokuD(x, z) < MIROKU.r) return 0;
      if (yamaIn(x, z) > .2) return 1;
      return 1 - westDrySand(x, z) * .82;
    } : undefined,
    // 東岸の低地を、田の区画の外だけ密林で囲まない。
    // 農耕地の地理を手掛かりに疎林へつなぐ。個々の木の位置は復元で、
    // 川岸の松と屋敷脇の竹は下の帯へまとめ、兵の配置は保つ。
    // 弥勒寺山は陣を構えるため斜面の木を切り払った姿にする（山の形と柵を川岸から読ませる）。
    treeDensity: (x, z) => townClearing(x, z) || fieldClearing(x, z)
      || ruinClearing(x, z) || saikaFieldAt(x, z) > 0
      || mirokuD(x, z) < MIROKU.r ? 0 :
      // 本山は松の山（頂の平場だけ伐り開く）。総数は同じで、砂地の林から回る
      yamaIn(x, z) > .2 ? (yamaRho(x, z) < .15 ? 0 : .8) :
      SETTINGS.quality === 'high' && x > 0 ? .08 :
      // 西の砂地も一様な密林にしない。川岸の木立・集落の囲いは保つ。
      // 杉や松の細かさと総数の設定を保ち、既存の配置判定だけで疎林へつなぐ。
      SETTINGS.quality === 'high' && x < -100 ? .8 - .62 * Math.min(1, (-100 - x) / 60) :
      Math.abs(z) < 100 && x > -100 && x < 90 ? 0.1 : 0.8,
    // 背景の木と無作為な竹林を振り替える。既存の竹一株は七本なので、各帯四株で二十八本。
    groves: [
      { x: -133, z: 156, r: .6, line: [0, 22], n: 4, kind: 'take' },
      { x: -133, z: -156, r: .6, line: [0, 22], n: 4, kind: 'take' },
      { x: -59, z: 94, r: .6, line: [0, 18], n: 4, kind: 'take' },
      { x: -59, z: -94, r: .6, line: [0, 18], n: 4, kind: 'take' },
      // 高では集落へ折れる道（奥行き±110）の手前に並木を収める。
      // 指定の林は共通の道避けを通らないため、端の松も道から八メートル以上離す。
      // 道も植生も景観の復元。本数と共有の形・材質、川岸の戦列は保つ。
      { x: -49, z: SETTINGS.quality === 'high' ? 78 : 84, r: .5,
        line: [0, SETTINGS.quality === 'high' ? 48 : 52], n: 16, kind: 'matsu' },
      { x: -49, z: SETTINGS.quality === 'high' ? -78 : -84, r: .5,
        line: [0, SETTINGS.quality === 'high' ? 48 : 52], n: 16, kind: 'matsu' },
    ],
    climbTan: 0.70,
    fleeOut: (x, z, team) => team === 1 ? x < -110 : x > 120,
  },
  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    // 12/19 クラウド 雑賀の持ち主（重さ・K564）：進軍の序の間も半秒ごとに携帯の兵の上限の間引きを回す（遠い待ちの組だけ・?k1219pro=0 で前）
    if (!/[?&]k1219pro=0/.test(globalThis.location?.search || '')) {
      const saikaProCap = () => { if (rt.over || rt.t > 0 || rt._prologue?.done) return; if (rt._prologue) saikaMemCap(rt, 0.5); rt.after(0.5, saikaProCap, true, true); };
      rt.after(0.2, saikaProCap, true, true);
    }
    saikaLive = rt; yield 1; { const _r = saikaLive; _r?.cleanupTasks?.add?.(() => { if (saikaLive === _r) saikaLive = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
    rt.cleanupTasks?.add(() => { if (saikaLive === rt) saikaLive = null; });   // 閉じた戦を持ち続けない（11/17 記憶の測り）
    // 戦を出たら手放す（持ったままだと戦がまるごと残った。11/8 docs/crash_1108.md）
    rt.cleanupTasks?.add(() => { if (saikaLive === rt) saikaLive = null; });
    // 11/2 win_1102b：竹束の段で敵が寄ると共通の退きの案内（retreat-priority）が作業札を隠し、指では「列を整える」を押せず七分で負けた。
    //   竹束の長押しの札だけは、退きの案内・避けの合図の間も見えて押せるまま残す（戦を出たら外す）。
    yield 1; {
      const st = document.createElement('style');
      st.textContent = 'html body #hud:is(.retreat-priority,.dodge-active,.rain-danger) #prompt.work-action[data-action="列を整える"]:not([hidden]) { visibility:visible !important; }';
      document.head.appendChild(st);
      const d0 = rt.dispose;
      rt.dispose = function () { st.remove(); this.dispose = d0; return d0 ? d0.call(this) : undefined; };
    }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（この戦だけ）
    // 11/19 03:45 UTC クラウド 雑賀の持ち主（描かずの数え：五百秒で本人へ振れた敵の刃は三回・受けた傷0。本人の突き二つで倒れ、振りかぶる前に押し戻されて終わる）：
    //   具足を着た雑賀の地侍は、本人の軽い突き（重い一撃でない刃）を六割五分で受ける＝三つ目の突きまで立ち、その間に打ち返す。重い一撃・鉄砲・矢・味方の刃はそのまま
    { const A = rt.army, dm = A.damage, me = rt.player.u;
      A.damage = function (t, a, s, o) {
        if (s === me && t && !t.isStruct && t.team !== me.team && !t.name && (t.type === 'ashigaru' || t.type === 'samurai') && o && o.kind !== 'gun' && o.kind !== 'arrow' && o.kind !== 'charge' && a < (t.maxHp || 100) * 0.28) a *= 0.65;
        return dm.call(this, t, a, s, o);
      }; }
    const F = rt.flags, W = rt.world;
    yield 1; yield* timeslipFieldK(rt);   // 身の回りのぬかるんだ岸・枯れ葦・倒れた槍と旗（def.timeslip）
    // 遠くの木の葉の板は日に白く透けた絵に見える。遠景の板だけ色を沈め、近くの松と同じ緑へ寄せる。
    yield 1; {
      const darkened = new Map();
      rt.scene.traverse((m) => {
        const far = m.userData?.farFoliage;
        if (!far?.isInstancedMesh || !far.userData.treeFoliage || Array.isArray(far.material)) return;
        if (!darkened.has(far.material)) { const c = far.material.clone(); c.color.setRGB(.66, .72, .58); darkened.set(far.material, c); }
        far.material = darkened.get(far.material);
      });
    }
    yield 1; if (SETTINGS.quality === 'high') saikaFieldBanks(rt);
    if (SETTINGS.quality === 'high' && W.farLand) {
      // 市公開の雑賀衆ガイドが示す西の砂州を、戦場外の地面の色にもつなぐ。
      // 東の低地も春の休閑田へつなぎ、共通の夏草色や林床へ急に戻さない。
      // 既存の頂点色と濃淡だけを使う。東の丘陵は範囲外とする。
      // 砂地の範囲は景観の復元。川筋・高岸・兵の足場や木の数には触れない。
      // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
      const geo = W.farLand.geometry, pos = geo.attributes.position, colors = geo.attributes.color;
      yield 1; for (let i = 0; i < pos.count; i++) {
        yield 1; const x = pos.getX(i), z = pos.getZ(i);
        const sand = westDrySand(x, z);
        const grain = .92 + .08 * Math.sin(x * .08 + z * .035);
        // 市の地理図が示す東岸の農耕地を手掛かりにした景観の補完。
        // 区画・耕作の状態は当日の記録ではない。川筋と遠山の色は保つ。
        const east = Math.max(0, Math.min(1, (x - 108) / 40));
        const low = Math.max(0, Math.min(1, (14 - pos.getY(i)) / 8));
        const fallow = east * east * (3 - 2 * east) * low * low * (3 - 2 * low);
        const plot = .9 + .1 * Math.sin(Math.floor(x / 38) * 7 + Math.floor(z / 46) * 3);
        colors.setXYZ(i,
          (colors.getX(i) * (1 - sand) + westSandSoil.r * grain * sand) * (1 - fallow) + fieldSoil.r * plot * fallow,
          (colors.getY(i) * (1 - sand) + westSandSoil.g * grain * sand) * (1 - fallow) + fieldSoil.g * plot * fallow,
          (colors.getZ(i) * (1 - sand) + westSandSoil.b * grain * sand) * (1 - fallow) + fieldSoil.b * plot * fallow);
      }
      colors.needsUpdate = true;
    }
    // 北は負の奥行き。共通の昼光は北東からなので、この川岸では春の南中前後を想定する。
    // 当日の時刻は不明。明るさ・雲・影の品質を保ち、光源と空の太陽を同じ南へ向ける。
    yield 1; const daylight = W.currentLook();
    daylight.sunDir.set(0, 1.2, 1).normalize();
    W.applyLook(daylight);
    // 共通の遠山は全周を高峰で囲む。和歌川下流を山間の盆地に見せない。
    // 和歌浦へ開ける南は低く、南西の秋葉山方面は低い丘、北・東は遠い山並みとする。
    // 国土交通省「紀の川の歴史」の旧河道・和歌浦を手掛かりにした方角の復元。
    // https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0604_kinokawa/0604_kinokawa_01.html
    // 和歌山市の雑賀衆ガイドは小雑賀の対岸に秋葉山を示す。南西まで一様に潰さない。
    // https://www.city.wakayama.wakayama.jp/_res/projects/default_project/_page_/001/034/752/saikapdf.pdf
    // 峰の形や見かけの高さは実測でない。既存の三層の頂点だけを準備時に直す。
    yield 1; for (const mountain of W.mountains.children) {
      yield 1; const geo = mountain.geometry, pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
        const south = Math.max(0, Math.min(1, ((z - x * 0.35) / (r * Math.hypot(1, 0.35)) - 0.72) / 0.22));
        const open = south * south * (3 - 2 * south);
        const west = Math.max(0, -x / r);
        // 市の地理図では西は雑賀荘の砂州と海側。全周の山を縮めるだけでは
        // 真西にも高い稜線が残るため、高では西向きの範囲を低地へなだらかに開く。
        // 南西の秋葉山方面と北・東の山並みは範囲外。海岸線の位置は断定しない。
        const coast = SETTINGS.quality === 'high' ? Math.max(0, Math.min(1, (west - .82) / .18)) : 0;
        const coastOpen = coast * coast * (3 - 2 * coast);
        // 南西の狭い範囲だけ稜線を残す。南の開け・近い高岸・兵の足場には触れない。
        const southwest = Math.max(0, Math.min(1, ((-x + z) / (r * Math.SQRT2) - 0.9) / 0.1));
        const ridge = southwest * southwest * (3 - 2 * southwest);
        // 11/6 fixc1753（四5・二1）：和歌山平野は低地。北の和泉山脈は十キロほど先なので、北も東も低く遠い稜線にする（前は目の前の高い山並み）。
        const north = Math.max(0, -z / r);
        const scale = Math.max((1 - 0.6 * west * west) * (1 - 0.94 * open)
          * (1 - 0.94 * coastOpen), 0.3 * ridge) * (0.42 + 0.18 * north);
        const y = -12 + (pos.getY(i) + 12) * scale;
        pos.setY(i, y); uv.setY(i, y);
      }
      pos.needsUpdate = true; uv.needsUpdate = true;
      geo.computeVertexNormals(); geo.computeBoundingSphere();
    }
    // 近景だけを描く時は遠山が空なので、植え直す物もない。
    const nearMountain = W.mountains.children[0];
    yield 1; if (SETTINGS.quality === 'high' && nearMountain) {
      // 共通の山の木・露岩は、上の稜線修正より先に元の山肌へ置かれる。
      // 南の開けや西の低丘の上空に残さず、修正済みの三角面から配置し直す。
      // 古い二つの束は解放し、同じ種・描画予算・共有形の仕組みで準備時だけ作る。
      // 後ろから外し、子の配列を複製せずに済ませる。
      for (let i = nearMountain.children.length - 1; i >= 0; i--) {
        yield 1; const detail = nearMountain.children[i];
        if (!detail.isInstancedMesh) continue;
        nearMountain.remove(detail);
        detail.geometry.dispose(); detail.material.dispose();
        detail.dispose();
      }
      // K122（kaito「山は何も無い」）：遠景の森を描かない作りでは山肌が灰の板だった（木0・岩0）。低い山並みに杉の帯と露岩を置く（二回の描画・準備時だけ）。
      W.buildMountainDetails(1024);
    }
    // 川岸は網目に抜かない。既存の視点補正で描く地面の上へ保つ。
    W.terrain.material.userData.camNearSolid = true;
    saikaTerraces(W);
    yield 1; saikaMirokuTurf(W);
    saikaFieldSurface(W);
    saikaNearBank(W);
    saikaFarBank(W);
    F.step = 0; F.pulled = 0; F.ak = 0; F.ek = 0; F.pressure = 0;
    // この戦だけ、届く時と表示する時の両方で古い渡河の声を止める。
    F.oldCrossWord = (text) => F.step >= 3 && /渡れ|西岸へ進め|向こう岸へ取り付け|退く下知を待て|退く合図(?:に備えよ|を待て)/.test(text);
    const say = rt.say;
    rt.say = function (sp, text, dur) {
      if (F.oldCrossWord(text)) return;
      return say.call(this, sp, text, dur);
    };
    const hud = rt.hud;
    // 指図の字幕・掛け声の札は出さず、任務一行と合図の音にそろえる。
    // 共用の画面係は触らず、この戦の参照だけを包み、退出時に戻す。
    // 12/23 クラウド 雑賀の持ち主（重さ・描かずの CPU 標本 400秒：包みの get の罠が自分の時間だけで 1.1秒＝兵の考えより上位）：
    //   rt.hud を Proxy で包まず、画面係の say・bark だけを、画面係がこの戦に付いている間（hud.rt === rt）黙らせる。退出時に戻す（?k1223hq=0 で前）
    yield 1; const HQ = !/[?&]k1223hq=0(&|$)/.test(globalThis.location?.search || '');
    const hudSay = hud.say, hudBark = hud.bark, ownSay = Object.prototype.hasOwnProperty.call(hud, 'say'), ownBark = Object.prototype.hasOwnProperty.call(hud, 'bark');
    if (HQ) {
      hud.say = function () { return this.rt === rt || !rt.ready && !rt.over ? false : hudSay.apply(this, arguments); };
      hud.bark = function () { if (this.rt !== rt && (rt.ready || rt.over)) return hudBark.apply(this, arguments); };
    } else rt.hud = quietHud(hud);
    const qSay = hud.say, qBark = hud.bark;
    const disposeNotices = rt.dispose;
    rt.dispose = function () {
      if (HQ) {
        if (hud.say === qSay) { if (ownSay) hud.say = hudSay; else delete hud.say; }
        if (hud.bark === qBark) { if (ownBark) hud.bark = hudBark; else delete hud.bark; }
      }
      this.hud = hud; this.say = say; this.dispose = disposeNotices;
      return disposeNotices.call(this);
    };
    // 不透明な水面の裏は描かない。川底から見た暗い面で地面や兵を覆わせない。
    // 上向きの面と水深の判定は残し、杭抜き・渡河の足場を変えない。
    yield 1; for (const st of W.def.streams) {
      yield 1; st.mesh.material.side = THREE.FrontSide;
      // 小雑賀川だけ、既存の深さと岸からの距離で水の縁を透かす。
      // 細長い水面の切り口を残さず、川床・渡河判定と描画数は変えない。
      if (st.sedimentWater) {
        yield 1; const mat = st.mesh.material, compile = mat.onBeforeCompile;
        const cacheKey = mat.customProgramCacheKey();
        // 五列の川面を共通の二列用補修へ渡すと、岸の透けと川幅方向が失われる。
        // 雑賀で仕上げた面として保ち、兵の初回更新でも不透明へ戻さない。
        st.mesh.userData.waterSurfaceReady = true;
        mat.transparent = true; mat.opacity = .72; mat.depthWrite = false; mat.alphaTest = .01;
        // 早春の澄んだ流れに空と対岸を映す（のっぺりした灰の板にしない）。形・深さ・判定は変えない。
        // 10/31 水面が平ら：照りと映りを値だけ強めた（.08・1.5）→ 11/19：寝た目線では材質の映り（霞の白い空）が水の色を覆い、
        // 灰の砂地に見えた。空の映りは共通の水の上塗りに任せ、材質の映りは弱く。岸の砂が透けないよう少し濃く。
        mat.roughness = .3; mat.envMapIntensity = .35; mat.opacity = .92;
        mat.onBeforeCompile = function (shader, renderer) {
          compile.call(this, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
            diffuseColor.a *= smoothstep(0.0, 0.65 + bedNoise * 0.8, ${st.w.toFixed(2)} - abs(vWaterBed.y))
              * smoothstep(0.0, 0.12, vWaterBed.x);
            // 川下へ流れる長い明暗の筋（10/28 採点：灰青の板で流れが無い）。形・深さ・描く回数は変えない。
            vec2 sDir = normalize(vWaterFlow + vec2(0.00001));
            float sAl = dot(vWPw.xz, sDir), sAc = dot(vWPw.xz, vec2(-sDir.y, sDir.x));
            float sN = texture2D(tMacro, vec2(sAc * 0.08, sAl * 0.010 - uTime * 0.045)).r * 0.6
              + texture2D(tMacro, vec2(sAc * 0.21 + 0.37, sAl * 0.028 - uTime * 0.10)).r * 0.4;
            float sStreak = smoothstep(0.38, 0.64, sN);
            // 明るい筋は白く飛ばさず、暗い淵は緑がかった深い色に（10/29：川全体が乳白の灰の板に見えた）。
            diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.42, 0.48, 0.46), diffuseColor.rgb * 1.15 + vec3(0.04, 0.05, 0.045), sStreak);
            // 濁りの斑と岸の映り込み（10/30 採点：水の青が一色）。岸寄りの浅瀬は泥で黄土に濁り、岸の草と土手が暗く映る。
            float sEdge = smoothstep(${(st.w * .35).toFixed(2)}, ${st.w.toFixed(2)}, abs(vWaterBed.y));
            float sMud = texture2D(tMacro, vWPw.xz * 0.018 + vec2(0.0, -uTime * 0.004)).r;
            // 11/19 04:30：泥の黄土（.40）が川幅の大半に六〜七割かかり、乾いた河原の玉石と同じ灰白に見えた（三人称の写真）。
            // 泥は岸寄りの細い帯だけ・暗い色に、流れの中ほどは暗い青緑にして、乾いた河原と水の境を分ける。
            vec3 sSilt = vec3(0.25, 0.23, 0.16), sDeep = vec3(0.10, 0.16, 0.15), sBank = vec3(0.14, 0.14, 0.09);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.21, 0.21) * (0.6 + sN * 0.8), 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * sDeep * 4.0, (1.0 - sEdge) * 0.55);
            diffuseColor.rgb = mix(diffuseColor.rgb, sSilt, clamp(sEdge * 0.4 + smoothstep(0.5, 0.85, sMud) * 0.15, 0.0, 0.45));
            diffuseColor.rgb = mix(diffuseColor.rgb, sBank, smoothstep(0.6, 1.0, sEdge) * 0.6);
            // 流れに沿う細い白い筋（泡の筋）。
            diffuseColor.rgb += vec3(0.07, 0.07, 0.06) * smoothstep(0.70, 0.76, sN) * (1.0 - smoothstep(0.76, 0.84, sN));
            #include <alphatest_fragment>`).replace('#include <opaque_fragment>', `
            // 春の日を砕いて映す細かな照り。近くだけ、流れと一緒に動く。
            float sG = texture2D(tMacro, vWPw.xz * 1.4 - sDir * uTime * 0.35).r
              * texture2D(tMacro, vWPw.xz * 2.2 - sDir * uTime * 0.2 + 0.5).r;
            outgoingLight += vec3(1.0, 0.96, 0.86) * smoothstep(0.40, 0.55, sG)
              * (1.0 - smoothstep(25.0, 140.0, length(vWPw - cameraPosition))) * 0.45;
            #include <opaque_fragment>`);
        };
        mat.customProgramCacheKey = () => cacheKey + '|saikaShore5';
        // 11/19：水面が灰の砂地に見えた（携帯の横の目線）。元＝共通の水の上塗り（water_body.js）が霞んだ空を六割映し、
        // 雲の濃淡と波の向きで砕けて灰の砂の帯になる。設楽原の小川と同じく、この川だけ空の映りを弱く平らにし、水の暗さで川と分からせる。
        mat.userData.surfacePatch = (fs) => fs
          .replace('(0.72 + sfCloud * 0.56)', '(0.86 + sfCloud * 0.2)')
          .replace('* 6.0, 0.3, 1.6), 0.35', '* 2.0, 0.6, 1.2), 0.35')
          // 11/19 04:40：色を切り分けた（映りを外すと滑らかな暗い水・映りを足すと雲の雑音で灰の砂利）→映りの重みと上限を下げ、波頭の照りも弱く。
          // 映りの前の水の身は、乾いた河原と同じ明るさの灰。少し沈めて青緑に寄せ、川の帯を河原から分ける。
          .replace('vec3 sfV = normalize(cameraPosition - vSurfaceWorld);', 'vec3 sfV = normalize(cameraPosition - vSurfaceWorld); outgoingLight *= vec3(0.6, 0.7, 0.7);')
          .replace('sfFres * 0.60 * sfFacet', 'sfFres * 0.12 * sfFacet')
          .replace('* (1.0 - sfRiff * 0.35), 0.0, 0.86));', '* (1.0 - sfRiff * 0.35), 0.0, 0.35));')
          .replace('* sfNear * (1.0 - sfFoamW) * 0.09 *', '* sfNear * (1.0 - sfFoamW) * 0.03 *')
          // 映る空は霞の白でなく、岸の木立と土手を含んだ暗い青緑に寄せる
          .replace('sfSky *= 1.0 - uSurfaceNight * 0.65;', 'sfSky *= (1.0 - uSurfaceNight * 0.65) * vec3(0.45, 0.56, 0.56);')
          .replace('float sfRif = 1.0 - smoothstep(0.04, 0.28, sfBD);', 'float sfRif = (1.0 - smoothstep(0.0, 0.08, sfBD)) * 0.5;');
      }
      st.mesh.material.needsUpdate = true;
    }
    // 川の色・影・流れは共通の水処理に任せ、白くする上書きや水面の重ね描きをしない。
    const surfaceY = (x, z) => W.heightAt(x, z) + W.waterDepthAt(x, z) + 0.035;
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 春の川辺は前年の枯れ茎を主体にし、短い新芽を交ぜる。季節からの景観の補完。
    // ヨシの地上部は冬に枯れ、春に芽を出す。当地・当日の植生の確定ではない。
    // https://www.cgr.mlit.go.jp/ootagawa/Bio/plants/index082.htm
    const springReeds = SETTINGS.quality === 'high';
    // 葦は細い茎と垂れる葉を一つの形にまとめる。裸の棒の等間隔な列にしない。
    yield 1; const reedParts = [new THREE.CylinderGeometry(0.008, 0.018, 1, 4)];
    for (let j = 0; j < 2; j++) {
      yield 1; const leaf = new THREE.PlaneGeometry(.085, .52, 1, 3), p = leaf.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = (p.getY(k) + .26) / .52;
        p.setXYZ(k, p.getX(k) * (1 - t * .95) + .34 * t,
          -.12 + j * .24 + .24 * Math.sin(t * Math.PI) - .22 * t, .055 * Math.sin(t * Math.PI));
        // 枯れ葉は細く巻いて下へ垂らす。夏の幅広い葉を株全体へ残さない。
        if (springReeds) p.setXYZ(k, p.getX(k) * .55,
          p.getY(k) - .3 * t * t, p.getZ(k) * .45);
      }
      leaf.rotateY(j * 2.7); leaf.computeVertexNormals(); reedParts.push(leaf);
    }
    yield 1; const reedGeo = mergeGeometries(reedParts);
    for (const part of reedParts) part.dispose();
    const reeds = new THREE.InstancedMesh(reedGeo,
      new THREE.MeshLambertMaterial({ color: springReeds ? 0xffffff : 0x77764a, side: THREE.DoubleSide }), 360);
    const reedPose = new THREE.Object3D();
    const reedColor = new THREE.Color();
    let reedN = 0;   // 渡り口の葦は y の拡大を 0 にせず、並べない（潰れた行列は法線が NaN になり、にじみが画面の半分を黒く塗った）
    // 岸の葦は一株六本の茂みに（10/29 採点：葦が少ない）。形は一つ・描くのは一回のまま。
    yield 1; for (let i = 0; i < 360; i++) {
      yield 1; const clump = Math.floor((i % 180) / 6), side = i < 180 ? -1 : 1;
      const z = (clump - 15) * 6.4 + Math.sin(clump * 5.7 + side) * 1.4 + Math.sin(i * 11) * 1.1;
      if (Math.abs(z) < 7) continue;
      // 市公開の地理図を手掛かりにした川岸の景観補完。植生の位置・背丈は実測ではない。
      // 川下まで同じ川筋を使い、高画質では低い群落にずらして等間隔な列を避ける。
      const cx = riverCenter(z);
      const high = SETTINGS.quality === 'high';
      const offset = (high ? Math.sin(clump * 7) * .7 + Math.cos(i * 2.4) * .4 : Math.sin(i * 7) * .7) + Math.sin(i * 3.1) * .6;
      // 一株の六本のうち二本は水際（流れの縁）に。岸の土手の上だけの列にしない。
      const x = i % 6 >= 4 ? cx + side * (6.3 + Math.abs(Math.sin(i * 5.3)) * 1.3) : cx + side * (13.2 + offset);
      const shoot = springReeds && i % 8 === 0;
      // 葦は人の背を越える丈（二メートル前後）。岸の向こうを塞がない程度に揃えず伸ばす。
      const h = (high ? .65 + (Math.sin(i * 11) + 1) * .4 : .8 + (Math.sin(i * 11) + 1) * .45)
        * (shoot ? .32 : 1.9);
      // 描く川岸へ根元を差し込む。春の新芽も地面の上へ浮かせない。
      reedPose.position.set(x, drawGroundAt(W, x, z) + h * .48, z);
      reedPose.scale.set(1, h, 1);
      reedPose.rotation.set(Math.sin(i) * 0.18, i * 2.4, side * 0.15);
      reedPose.updateMatrix(); reeds.setMatrixAt(reedN, reedPose.matrix);
      if (springReeds) {
        yield 1; reedColor.setHex(shoot ? 0x747b46 : 0x9a835d).multiplyScalar(.86 + (Math.sin(i * 3.7) + 1) * .1);
        reeds.setColorAt(reedN, reedColor);
      }
      reedN++;
    }
    reeds.count = reedN; reeds.instanceMatrix.needsUpdate = true; rt.scene.add(reeds);
    if (springReeds) reeds.instanceColor.needsUpdate = true;
    // 手前の岸の水際に、川が運んだ丸い玉石の帯（10/28 採点：持ち場の手前が平らな砂の一枚）。
    // 水際ほど濡れて黒く、陸へ上がるほど乾いて白っぽい。半分を砂に埋め、当たりは無い。一回の描画、毎コマの処理は無い。
    {
      const cobble = new THREE.InstancedMesh(rockShape(1, true, 1),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: .35 }), 760);
      yield 1; const pose = new THREE.Object3D(), tint = new THREE.Color();
      let s = 4127, n = 0;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      // 西の対岸の水際にも同じ帯を置く（25秒の画面は川下を向き、右の法尻が平らな砂の斜面に見えた）。
      for (let i = 0; i < 4400 && n < 760; i++) {
        yield 1; const west = n >= 420;
        const z = west ? -8 + rnd() * 78 : -26 + rnd() * 52;
        const edge = riverCenter(z) + (west ? -6 : 6);         // 水際（川幅12）
        const k = Math.pow(rnd(), 1.6);                        // 水際に多く、陸へ疎らに
        const x = edge + (west ? -1 : 1) * (.2 + k * (west ? 5 : 7));
        if (W.inWaterAt(x, z) || (Math.abs(z - 2) < 2.2 && rnd() < .7)) continue;   // 渡り口の踏み跡は少し空ける
        // 11/18 ⑥ 一人称の手前左で、陸の奥の大きな玉石が宙に浮いた灰の丸い塊に見えた。陸へ上がるほど小さく、
        // 半ばまで砂へ埋める（川岸の斜面で下手の腹が浮かないよう、中心を地面より下げる）。
        const r = (.09 + rnd() * .2) * (1.1 - k * .65) * (west ? 1.15 : 1);
        pose.position.set(x, drawGroundAt(W, x, z) - r * .22, z);
        pose.rotation.set(rnd() * .4, rnd() * 6.3, rnd() * .4);
        pose.scale.set(r * (.8 + rnd() * .6), r * (.85 + rnd() * .4), r * (.8 + rnd() * .5));
        pose.updateMatrix(); cobble.setMatrixAt(n, pose.matrix);
        // 日の照る砂の上で青白い丸い札に見えた（10/28）。砂岩・緑色岩の茶や灰緑を混ぜ、乾いた石も砂より暗く。
        // 11/19 ⑥ 一人称で、乾いた陸の玉石まで砂より黒い斑点の林に見えた（紀の川の河原の石は乾くと砂と同じか明るい灰白）。
        // 水際の濡れた石は黒いまま、陸の乾いた石だけ明るく・濃淡を広く。
        const wet = 1 - Math.min(1, k * 2.2), v = (.12 + rnd() * .1 + (1 - wet) * (.1 + rnd() * .12)) * (1 - wet * .4), hue = rnd();
        cobble.setColorAt(n++, hue < .45 ? tint.setRGB(v * 1.12, v * .98, v * .78)
          : hue < .75 ? tint.setRGB(v * .9, v * .98, v * .86) : tint.setRGB(v * 1.05, v * .88, v * .7));
      }
      cobble.count = n; cobble.receiveShadow = true; cobble.castShadow = false; yield 1; cobble.computeBoundingSphere();
      rt.scene.add(cobble);
      W.viewCull([cobble], 0, 45);   // 画面に入る玉石だけ・遠い玉石は描かない（iPhone の三角を減らす）
    }
    // 玉石の間を埋める細かな砂利（10/29 15:10 採点：持ち場の手前の岸が砂利の一枚）。三〜八 cm の粒を水際から陸へ疎らに、
    // 濡れた所ほど黒く。形は一つ・描くのは一回・当たりは無い。
    {
      const grit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, envMapIntensity: .3 }), 2200);
      yield 1; const pose = new THREE.Object3D(), tint = new THREE.Color();
      let s = 9157, n = 0;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 7000 && n < 2200; i++) {
        yield 1; const z = -30 + rnd() * 60;
        const k = Math.pow(rnd(), 1.3), x = riverCenter(z) + 6 + .1 + k * 11;
        if (W.inWaterAt(x, z) || (Math.abs(z - 2) < 1.6 && rnd() < .8)) continue;
        const r = (.03 + rnd() * .05) * (1.1 - k * .4);
        pose.position.set(x, drawGroundAt(W, x, z) + r * .2, z);
        pose.rotation.set(rnd() * 3, rnd() * 6.3, rnd() * 3);
        pose.scale.set(r * (1 + rnd() * .6), r * (.5 + rnd() * .3), r * (1 + rnd() * .4));
        pose.updateMatrix(); grit.setMatrixAt(n, pose.matrix);
        const wet = 1 - Math.min(1, k * 2.5), v = (.16 + rnd() * .16) * (1 - wet * .5), hue = rnd();
        grit.setColorAt(n++, hue < .5 ? tint.setRGB(v * 1.1, v, v * .84) : hue < .8 ? tint.setRGB(v * .92, v * .96, v * .9) : tint.setRGB(v * 1.12, v * .9, v * .74));
      }
      grit.count = n; grit.receiveShadow = true; grit.castShadow = false; yield 1; grit.computeBoundingSphere();
      rt.scene.add(grit);
      W.viewCull([grit], 0, 30);
    }
    // 水際に打ち上がった流木。皮の剥げた灰褐色の幹を、半ば砂に埋めて両岸に寝かせる（一回の描画・当たり無し）。
    {
      const logGeo = new THREE.CylinderGeometry(.6, 1, 1, 7, 1); logGeo.rotateZ(Math.PI / 2);
      const logs = new THREE.InstancedMesh(logGeo,
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, envMapIntensity: .3 }), 26);
      const pose = new THREE.Object3D(), tint = new THREE.Color();
      let s = 9151, n = 0;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      yield 1; for (let i = 0; i < 200 && n < 26; i++) {
        yield 1; const west = i % 3 !== 0;
        const z = west ? -4 + rnd() * 70 : -24 + rnd() * 48;
        if (Math.abs(z - 2) < 4 || STAKES.some((p) => Math.abs(p.z - z) < 2.5)) continue;   // 渡り口と杭の作業場は空ける
        const x = riverCenter(z) + (west ? -1 : 1) * (6.4 + rnd() * 1.8);
        if (W.inWaterAt(x, z)) continue;
        const len = 1.4 + rnd() * 2.6, r = .07 + rnd() * .1;
        pose.position.set(x, drawGroundAt(W, x, z) + r * .35, z);
        pose.rotation.set(0, (rnd() - .5) * 1.4 + Math.PI / 2, (rnd() - .5) * .12);
        pose.scale.set(len, r, r);
        pose.updateMatrix(); logs.setMatrixAt(n, pose.matrix);
        const v = .3 + rnd() * .14;
        logs.setColorAt(n++, tint.setRGB(v * 1.05, v * .97, v * .86));
      }
      logs.count = n; logs.receiveShadow = true; logs.castShadow = true; yield 1; logs.computeBoundingSphere();
      rt.scene.add(logs);
    }
    // 狙われている印は毎回保つ。遠い射手の同じ警告文だけは三十秒あける。
    const gunNotice = rt.army.hooks.onGunAtPlayer, arrowNotice = rt.army.hooks.onArrowAtPlayer;
    rt.army.hooks.onGunAtPlayer = () => {
      rt.aimedT = Math.max(rt.aimedT || 0, 2.5);
      if (rt.t < (F.gunNoticeAt || 0)) return;
      F.gunNoticeAt = rt.t + 30; gunNotice();
    };
    rt.army.hooks.onArrowAtPlayer = () => {
      if (rt.t < 10 || rt.t < (F.arrowNoticeAt || 0)) return;
      F.arrowNoticeAt = rt.t + 30; arrowNotice();
    };
    F.rescued = true; // 倒れた直後の担ぎ起こし・全快で戦列へ戻さない。
    F.hist = { bank: '史料', withdrawal: '史料', stakes: '補完', flank: '補完', numbers: '仮置き' };
    yield 1; crowTex();
    // 川底は柵の並びと分ける。曲がった丸太と逆茂木に、結び縄を添える。
    // 丸い胴と短い削り先を分ける。胴の頂点を潰して刃のような長い面を作らない。
    yield 1; const stakeBody = new THREE.CylinderGeometry(0.085, 0.11, .82, 8);
    stakeBody.translate(0, -.09, 0);
    const stakeTip = new THREE.ConeGeometry(.085, .18, 8);
    stakeTip.translate(0, .41, 0);
    const stakeGeo = mergeGeometries([stakeBody, stakeTip]);
    stakeBody.dispose(); stakeTip.dispose();
    // 水に浸かった根元は濃く、乾いた木口は明るく。丸い側面にも陰影を残す。
    const stakeColors = [], stakePos = stakeGeo.attributes.position;
    yield 1; const wetWood = new THREE.Color(0x49392a), dryWood = new THREE.Color(0x927453), woodColor = new THREE.Color();
    for (let i = 0; i < stakePos.count; i++) {
      yield 1; woodColor.copy(wetWood).lerp(dryWood, Math.max(0, stakePos.getY(i) + 0.5));
      stakeColors.push(woodColor.r, woodColor.g, woodColor.b);
    }
    stakeGeo.setAttribute('color', new THREE.Float32BufferAttribute(stakeColors, 3));
    stakeGeo.computeVertexNormals();
    const stakeMat = litWood({ vertexColors: true });
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x79694e });
    const stakePose = new THREE.Object3D(), tie = new THREE.Vector3(), axis = new THREE.Vector3();
    // 輪を閉じず、隣の杭の波ともつなげない。白い鎖の帯に見せない。
    yield 1; const waveGeo = new THREE.RingGeometry(0.18, 0.195, 12, 1, 0.3, Math.PI * 0.7);
    waveGeo.rotateX(-Math.PI / 2);
    const waveMat = new THREE.MeshBasicMaterial({ color: 0xb4c3b8, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const foamGeo = new THREE.PlaneGeometry(0.24, 0.8);
    foamGeo.rotateX(-Math.PI / 2);
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xc0cbbb, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    foamMat.onBeforeCompile = sh => {
      sh.uniforms.uFlowTime = { get value() { return SETTINGS.reduceMotion ? 0 : W.time || 0; } };
      sh.vertexShader = 'varying vec2 vWakeUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWakeUv = uv;');
      sh.fragmentShader = 'uniform float uFlowTime; varying vec2 vWakeUv;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float along = 1.0 - vWakeUv.y;
        float width = 0.08 + along * 0.28;
        float trail = 1.0 - smoothstep(width, width + 0.14, abs(vWakeUv.x - 0.5) * 2.0);
        float pulses = 0.65 + 0.35 * sin(along * 28.0 - uFlowTime * 6.0);
        diffuseColor.a *= trail * (1.0 - along) * pulses;
        if (diffuseColor.a < 0.004) discard;`);
    };
    const riverFence = (world, seg) => {
      const m = new THREE.Group(), [ax, az, bx, bz] = seg;
      const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.75));
      const ties = [], lastTie = new THREE.Vector3();
      const postsMat = stakeMat.clone(); postsMat.transparent = true;
      const posts = new THREE.InstancedMesh(stakeGeo, postsMat, n + 1 + Math.floor((n + 2) / 3));
      const waves = new THREE.InstancedMesh(waveGeo, waveMat, Math.floor(n / 3) + 1);
      const foam = new THREE.InstancedMesh(foamGeo, foamMat, Math.floor(n / 3) + 1);
      let count = 0;
      for (let i = 0; i <= n; i++) {
        const k = Math.sin(ax * 13 + az * 7 + i * 11);
        const x = ax + (bx - ax) * i / n + k * 0.15;
        const z = az + (bz - az) * i / n + k * 0.13;
        const y = world.heightAt(x, z), h = 1.15 + (k + 1) * 0.175;
        stakePose.scale.set(0.85 + (k + 1) * 0.2, h, 1);
        // 同じ側へ傾く櫛にせず、川底へ根元を打ち込む。傾きで底が浮く分も戻す。
        stakePose.rotation.set(k * 0.35, i * 0.7, Math.sin(x * 17 + z * 9) * 0.48);
        axis.set(0, 1, 0).applyQuaternion(stakePose.quaternion);
        const cy = y + axis.y * h * 0.5 - 0.12;
        stakePose.position.set(x, cy, z);
        stakePose.updateMatrix(); posts.setMatrixAt(count++, stakePose.matrix);
        // 結び目も水面との交点も、傾けた杭の実際の軸から求める。
        tie.set(0, 0.19 + (k + 1) * 0.065, 0).applyMatrix4(stakePose.matrix);
        // 四本ほどの小束で結ぶ。白い一本の手すりを川の端まで渡さない。
        if (i && i % 5 !== 0) {
          const mx = (lastTie.x + tie.x) * 0.5, mz = (lastTie.z + tie.z) * 0.5;
          const my = (lastTie.y + tie.y) * 0.5 - 0.1 - (k + 1) * 0.045;
          ties.push(lastTie.x, lastTie.y, lastTie.z, mx, my, mz,
            mx, my, mz, tie.x, tie.y, tie.z);
        }
        lastTie.copy(tie);
        let wx = x, wz = z;
        // 水面は川筋に沿って傾くので、交点を二回寄せる。
        for (let j = 0; j < 2; j++) {
          const d = (surfaceY(wx, wz) - cy) / axis.y;
          wx = x + axis.x * d; wz = z + axis.z * d;
        }
        const wy = surfaceY(wx, wz);
        // 全ての杭へ輪を並べると白い鎖に見える。短い波を三本に一本だけ添える。
        if (i % 3 === 0) {
          stakePose.position.set(wx, wy, wz);
          stakePose.rotation.set(0, k, 0); stakePose.scale.set(1, 1, 1.1 + k * 0.15);
          stakePose.updateMatrix(); waves.setMatrixAt(i / 3, stakePose.matrix);
        }
        // 泡は杭の軸と水面の交点を囲む。杭抜きでは杭と一緒に消える。
        // 川の点の順へ伸ばす。杭との交点を筋の上流端に置く。
        let fx = 0, fz = 1;
        for (let j = 0; j < RIVER.length - 1; j++) {
          const a = RIVER[j], b = RIVER[j + 1];
          if (wz < a[1] || wz > b[1]) continue;
          const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
          fx = (b[0] - a[0]) / length; fz = (b[1] - a[1]) / length; break;
        }
        // 泡を全ての杭へ同じ長さで並べず、短い流れを間引く。
        if (i % 3 === 0) {
          // 平面の上流端を杭へそろえ、泡が杭を越えて上流へはみ出さないようにする。
          const scale = .7 + (k + 1) * .25, tail = .4 * scale;
          stakePose.position.set(wx + fx * tail, surfaceY(wx + fx * tail, wz + fz * tail), wz + fz * tail);
          stakePose.rotation.set(0, Math.atan2(fx, fz), 0); stakePose.scale.set(1, 1, scale);
          stakePose.updateMatrix(); foam.setMatrixAt(i / 3, stakePose.matrix);
        }
        if (i % 3 === 1) {
          stakePose.scale.set(0.7, 1.5, 0.7); stakePose.rotation.set(0, 0, -1.1);
          stakePose.position.set(x + 0.4, y + 0.3, z);
          stakePose.updateMatrix(); posts.setMatrixAt(count++, stakePose.matrix);
        }
      }
      posts.castShadow = true; posts.receiveShadow = true;
      posts.instanceMatrix.needsUpdate = true; m.add(posts);
      waves.instanceMatrix.needsUpdate = true; m.add(waves);
      foam.instanceMatrix.needsUpdate = true; m.add(foam);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ties, 3));
      const tiesMat = ropeMat.clone(); tiesMat.transparent = true;
      m.add(new THREE.LineSegments(g, tiesMat));
      return m;
    };
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 西岸の遠景は尖った竹矢来。横竹と結び縄を一つの形へまとめ、裸の竿にしない。
    yield 1; const bambooMat = litWood({ color: 0x82734a });
    const bambooPost = new THREE.CylinderGeometry(0.065, 0.085, 1, 8);
    const bambooTip = new THREE.ConeGeometry(0.065, 0.25, 8);
    // 12/25 クラウド 雑賀の持ち主（重さ K1225BF）：西岸の竹矢来（x=-45・二百二十m）は一コマで八万三千の三角（場面の一割八分・影でもう一度）。
    //   竹一本＝竿32・穂先16・結び縄二つ96。柵の竹だけ、竿と穂先を六角に（穂先の底は竿の中なので蓋無し）、結び縄を六つ割りに＝一本102（-29%）。
    //   裾の乱杭（下の posts）は竿の上が見えるので元の bambooPost のまま。?k1225bf=0 で前
    const bambooPostF = K1225BF ? new THREE.CylinderGeometry(0.065, 0.085, 1, 6) : bambooPost;
    yield 1; const bambooTipF = K1225BF ? new THREE.ConeGeometry(0.065, 0.25, 6, 1, true) : bambooTip;
    // 11/21 K564：結び縄は寝かせた形を一度だけ作り、一本ずつは置くだけ（前は一本ずつ回していた。出る形は同じ）
    const bambooTie = new THREE.TorusGeometry(0.095, 0.018, 3, K1225BF ? 6 : 8).rotateX(Math.PI / 2);
    const _postM = new THREE.Matrix4();
    const bankFence = (world, seg, { h, partsOut = null }) => {
      const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az);
      // 射手の正面は狭間のある板塀、その間は竹矢来。同じ壁の耐久と当たりを保つ。
      const midZ = Math.abs((az + bz) / 2);
      // 中央の五つの射手と川上・川下の備えを覆う。間は既存の竹矢来へ戻す。
      // 長い城壁の帯を作らず、壁の高さ・当たり・射手の足場は変えない。
      // 11/6 fixc1753（二1・十3）：公記は「川岸に柵」。隙間の無い板塀にせず、全部を竹の柵にして、柵越しに鉄砲衆が見えるようにする。
      if (false && (midZ < 30 || Math.abs(midZ - 64) < 7)) {
        // 板塀は笠板と目地を見せ、外へ突き出す乱杭は裾の列にまとめる。
        return castleBoardFence(world, seg, { h, boardCap: true, boardSeams: true, unevenBoards: true });
      }
      const n = Math.max(2, Math.ceil(len / 0.48)), parts = [];
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
        const y = world.heightAt(x, z), hh = h - 0.18 + Math.sin(z * 2.7) * 0.12;
        if (partsOut) {   // 写さず、元の形と置き方だけを持つ（bankWrite が束へ直に書く）
          parts.push({ g: bambooPostF, m: [new THREE.Matrix4().makeScale(1, hh + 0.2, 1).setPosition(x, y + hh / 2 - 0.1, z)] });
          parts.push({ g: bambooTipF, m: [new THREE.Matrix4().makeTranslation(x, y + hh + 0.025, z)] });
          for (const hy of [0.55, h * 0.72]) parts.push({ g: bambooTie, m: [new THREE.Matrix4().makeTranslation(x, y + hy, z)] });
          continue;
        }
        const post = bambooPostF.clone().applyMatrix4(_postM.makeScale(1, hh + 0.2, 1).setPosition(x, y + hh / 2 - 0.1, z)); parts.push(post);
        const tip = bambooTipF.clone(); tip.translate(x, y + hh + 0.025, z); parts.push(tip);
        for (const hy of [0.55, h * 0.72]) {
          const tie = bambooTie.clone(); tie.translate(x, y + hy, z); parts.push(tie);
        }
      }
      for (const hy of [0.55, h * 0.72]) {
        const a = new THREE.Vector3(ax, world.heightAt(ax, az) + hy, az + 0.1);
        const b = new THREE.Vector3(bx, world.heightAt(bx, bz) + hy, bz + 0.1), d = b.clone().sub(a);
        const rail = new THREE.CylinderGeometry(0.045, 0.045, d.length(), 6);
        rail.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
        rail.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(partsOut ? { g: rail, m: [], own: true } : rail);
      }
      if (SETTINGS.quality === 'high') {
        // 公記の「川岸に柵」を手掛かりに、竹矢来の横木を支える控えを陣内へ置く。
        // 形・間隔は復元。高岸の外や射手の正面へ突き出さず、壁の当たりは保つ。
        // 既存の竹の形と材質を使い、準備時に同じ一枚の形へまとめる。
        const rearX = -(bz - az) / len, rearZ = (bx - ax) / len;
        const supports = Math.max(1, Math.ceil(len / 3));
        for (let i = 0; i < supports; i++) {
          const t = (i + .5) / supports;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          const foot = new THREE.Vector3(x + rearX * .9,
            world.heightAt(x + rearX * .9, z + rearZ * .9) - .08, z + rearZ * .9);
          const top = new THREE.Vector3(x, world.heightAt(x, z) + h * .72, z);
          const direction = top.clone().sub(foot);
          if (partsOut) {
            const L = direction.length();
            parts.push({ g: bambooPostF, m: [new THREE.Matrix4().makeScale(1, L, 1),
              new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())),
              new THREE.Matrix4().makeTranslation((foot.x + top.x) / 2, (foot.y + top.y) / 2, (foot.z + top.z) / 2)] });
            continue;
          }
          const brace = bambooPostF.clone(); brace.scale(1, direction.length(), 1);
          brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
          brace.translate((foot.x + top.x) / 2, (foot.y + top.y) / 2, (foot.z + top.z) / 2);
          parts.push(brace);
        }
      }
      if (partsOut) { partsOut.push(...parts); return null; }
      const mesh = new THREE.Mesh(mergeGeometries(parts), bambooMat);
      for (const part of parts) part.dispose();
      mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    };
    // 12/05 F02（K564 支度の山・雑賀 27MB）：西岸の竹矢来は竹・穂先・結び縄を一本ずつ写して（clone）置き、区画ごとにまとめ、柵の線へもう一度まとめていた。
    //   写さずに元の形と置き方（行列）だけを持ち、柵の線の束へ直に書く（bankWrite）。置き方の計算は three の applyMatrix4 と同じ順・同じ丸め（一段ごとに 32 ビットへ）で、
    //   出来る形は前と一ビットも違わない。?apx の bankold で前の通り、bankcheck で前の作りと照らす（window.__bankChk）
    const bankApx = typeof window !== 'undefined' ? window.__apx : null, bankFlat = !bankApx?.bankold;
    yield 1; const BANK_MAX = new WeakMap(), bankV = new THREE.Vector3(), f32 = Math.fround;
    const bankWrite = (recs) => {
      let nv = 0, ni = 0, big = false;
      for (const r of recs) {
        const A = r.g.attributes, I = r.g.index;
        if (!I || Object.keys(A).join() !== 'position,normal,uv' || ['position', 'normal', 'uv'].some((k) => A[k].isInterleavedBufferAttribute || A[k].normalized || !(A[k].array instanceof Float32Array))) return null;
        let mx = BANK_MAX.get(r.g);
        if (mx === undefined) { mx = 0; for (let j = 0; j < I.count; j++) mx = Math.max(mx, I.array[j]); BANK_MAX.set(r.g, mx); }
        if (mx + nv >= 65535) big = true;
        nv += A.position.count; ni += I.count;
      }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = big ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (const r of recs) {
        const A = r.g.attributes, P = A.position.array, N = A.normal.array, T = A.uv.array, I = r.g.index.array, cnt = A.position.count;
        const nm = r.m.map((m) => new THREE.Matrix3().getNormalMatrix(m));
        for (let i = 0; i < cnt; i++) {
          const k = i * 3, d = (vo + i) * 3;
          bankV.set(P[k], P[k + 1], P[k + 2]);
          for (const m of r.m) { bankV.applyMatrix4(m); bankV.set(f32(bankV.x), f32(bankV.y), f32(bankV.z)); }
          pos[d] = bankV.x; pos[d + 1] = bankV.y; pos[d + 2] = bankV.z;
          bankV.set(N[k], N[k + 1], N[k + 2]);
          for (const m of nm) { bankV.applyNormalMatrix(m); bankV.set(f32(bankV.x), f32(bankV.y), f32(bankV.z)); }
          nor[d] = bankV.x; nor[d + 1] = bankV.y; nor[d + 2] = bankV.z;
          uv[(vo + i) * 2] = T[i * 2]; uv[(vo + i) * 2 + 1] = T[i * 2 + 1];
        }
        for (let j = 0; j < I.length; j++) idx[io + j] = I[j] + vo;
        vo += cnt; io += I.length;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      return g;
    };
    const cameraFences = [];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const wall = (pts, name, h = 2.5) => {
      const river = name === '川底の杭';
      // 11/10 重さ：壊れない西岸の竹矢来は区画（三十余り）を一つずつ描かず、まとめて一つの形にする（当たりは区画のまま）
      const bankGeos = [];
      const bankOld = [];
      const bankOne = (world, seg, o) => {
        if (bankFlat) {
          const recs = []; bankFence(world, seg, { ...o, partsOut: recs }); bankGeos.push(recs);
          if (bankApx?.bankcheck) bankOld.push(bankFence(world, seg, o).geometry);
        } else { const m = bankFence(world, seg, o); bankGeos.push(m.geometry); }
        const e = new THREE.Object3D(); e.isBatchedPart = true; return e;
      };
      const segs = wallLine(rt, pts, { team: 1, hp: 1e9, name, segLen: 6,
        mesh: river ? riverFence : bankOne, meshOpt: { h } });
      // 11/21 K564：六区画ずつ（四つ）から、一つの柵の線を丸ごと一つの形に（iPhone 高の描く回数を三つ減らす）
      // 12/25 クラウド 雑賀の持ち主（重さ K1225BC）：二百二十m の竹矢来を丸ごと一つにすると、画面に入るのが一部でも六万の三角を毎コマ全部描く。
      //   十二区画（約七十m）ほどの塊に分け、画面の外の塊は描かない（描く回数は一つ二つ増える）。?k1225bc=0 で前（丸ごと一つ）
      const bankStep = K1225BC ? Math.ceil(bankGeos.length / Math.max(1, Math.ceil(bankGeos.length / 12))) : 64;
      for (let i = 0; i < bankGeos.length; i += bankStep) {
        const part = bankGeos.slice(i, i + bankStep);
        let geo = null;
        if (bankFlat) {
          const recs = part.flat();
          geo = bankWrite(recs);
          // まとめられない形が混じれば（今は無い）、前と同じに写してまとめる
          if (!geo) geo = mergeGeometries(recs.map((r) => { const g = r.g.clone(); for (const m of r.m) g.applyMatrix4(m); return g; }));
          for (const r of recs) if (r.own) r.g.dispose();
          if (bankApx?.bankcheck) {
            const old = mergeGeometries(bankOld.slice(i, i + bankStep)), R = (window.__bankChk ||= { lines: 0, same: 0 });
            const eq = (x, y) => x.constructor === y.constructor && x.length === y.length && x.every((v, k) => Object.is(v, y[k]));
            R.lines++; if (Object.keys(old.attributes).join() === Object.keys(geo.attributes).join() && Object.keys(geo.attributes).every((k) => eq(old.attributes[k].array, geo.attributes[k].array)) && eq(old.index.array, geo.index.array)) R.same++;
            old.dispose();
          }
        } else { geo = mergeGeometries(part); for (const g of part) g.dispose(); }
        const mesh = new THREE.Mesh(geo, bambooMat);
        mesh.castShadow = true; mesh.receiveShadow = true; rt.scene.add(mesh);
      }
      for (const s of segs) { s.noTarget = true; s.wall = true; }
      if (river) cameraFences.push(...segs);
      return segs;
    };
    yield 1; F.stakes = STAKES.map((a, i) => { const half = i === 1 ? 6 : 4; return { ...a, i, pulled: false, segs: wall([[a.x, a.z - half], [a.x, a.z + half]], '川底の杭', 1.2) }; });
    const staticRiver = [
      ...wall([[-19, 70], [-18, 22]], '川底の杭', 1.2),
      ...wall([[-19, 14], [-21, 6]], '川底の杭', 1.2),
      ...wall([[-21, -6], [-22, -14]], '川底の杭', 1.2),
      ...wall([[-22, -22], [-23, -60]], '川底の杭', 1.2),
    ].filter((s) => s.mesh?.children?.length === 4);
    // 11/21 K564 重さ（iPhone 画質「高」の始めで描く回数 330）：抜かない杭の列は区画ごとに杭・波・泡・縄の四回ずつ描いていた（約八十回）。
    //   同じ形と材質を一つずつの束にまとめて描く。波と泡は常に束で、杭と縄は視点が杭の列に寄って薄くする時だけ区画ごとの元へ戻す。
    yield 1; if (staticRiver.length) {
      let nPost = 0, nWave = 0, nFoam = 0;
      for (const s of staticRiver) { const c = s.mesh.children; nPost += c[0].count; nWave += c[1].count; nFoam += c[2].count; }
      const c0 = staticRiver[0].mesh.children;
      const posts = new THREE.InstancedMesh(c0[0].geometry, stakeMat, nPost);
      const waves = new THREE.InstancedMesh(c0[1].geometry, c0[1].material, nWave);
      const foam = new THREE.InstancedMesh(c0[2].geometry, c0[2].material, nFoam);
      yield 1; const ropePts = [], mtx = new THREE.Matrix4(), segs = new Map();
      let ip = 0, iw = 0, iff = 0;
      for (const s of staticRiver) {
        yield 1; const [p, w, f, r] = s.mesh.children;
        const postStart = ip * 16, ropeStart = ropePts.length;
        for (let i = 0; i < p.count; i++) { p.getMatrixAt(i, mtx); posts.setMatrixAt(ip++, mtx); }
        for (let i = 0; i < w.count; i++) { w.getMatrixAt(i, mtx); waves.setMatrixAt(iw++, mtx); }
        for (let i = 0; i < f.count; i++) { f.getMatrixAt(i, mtx); foam.setMatrixAt(iff++, mtx); }
        ropePts.push(...r.geometry.attributes.position.array);
        const postView = posts.instanceMatrix.array.subarray(postStart, ip * 16);
        segs.set(s, { near: false, posts: postView, postSource: postView.slice(),
          ropeStart, ropeEnd: ropePts.length });
        p.visible = false; r.visible = false; w.visible = false; f.visible = false;
      }
      yield 1; for (const m of [posts, waves, foam]) { yield 1; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
      posts.castShadow = posts.receiveShadow = true;
      const ropeGeo = new THREE.BufferGeometry();
      ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropePts, 3));
      for (const part of segs.values()) {
        yield 1; part.rope = ropeGeo.attributes.position.array.subarray(part.ropeStart, part.ropeEnd);
        part.ropeSource = part.rope.slice();
      }
      const rope = new THREE.LineSegments(ropeGeo, ropeMat);
      rt.scene.add(posts, waves, foam, rope);
      rt.flags.saikaRiverShared = { segs, posts, rope };
    }
    // 高い西岸は柵で連続して塞ぐ。口を抜いて城攻めへ転じる戦にはしない。
    wall([[BANK, -110], [BANK, 110]], '西岸の柵', 1.9);   // 胸ほどの竹柵（鉄砲衆の上半身が柵越しに見える）
    if (true) {
      // 高岸の色は地面の tint で付ける。別の刻みの薄い土面を重ねると、
      // 地面の三角形と交差し、法肩が裂けたり茶色の板が突き出したりする。
      // 歩く高さ・柵・射手の持ち場は変えず、下の小石で凹凸を残す。
      // 小石と土塊は斜面へ埋め、土の一枚面を崩す。全て同じ形・材質、一回の描画。
      const stones = new THREE.InstancedMesh(rockShape(1, true, 1),
        new THREE.MeshLambertMaterial({ color: 0xc8beb0, vertexColors: true }), 88);
      yield 1; const stoneUp = new THREE.Vector3(0, 1, 0), stoneNormal = new THREE.Vector3();
      const stoneTurn = new THREE.Quaternion(), stoneVertex = new THREE.Vector3();
      const stonePoints = stones.geometry.attributes.position;
      for (let i = 0; i < 88; i++) {
        yield 1; const z = -106 + i * 2.43 + Math.sin(i * 7) * .65;
        // 高では三つに一つを法尻の土塊へ回す。小石が急斜面に均等に貼り付く列を避ける。
        // 中央の待つ足場は空け、既存の八十八個の枠と当たりなしの作りを保つ。
        const toe = SETTINGS.quality === 'high' && i % 3 === 0 && Math.abs(z) > 9;
        const x = toe ? BANK + 12 + Math.sin(i * 2.4) * .9 : BANK + 7 + Math.sin(i * 2.4) * 3.8;
        const s = .14 + (i % 5) * .045;
        // 薄い石を法面の低い側まで下げると、上端だけが円盤のように残る。
        // 描く斜面へ厚みを向け、下半分の縁だけを土へ収める。設営時だけ計算する。
        const ground = drawGroundAt(W, x, z);
        stoneNormal.set(drawGroundAt(W, x - s, z) - drawGroundAt(W, x + s, z),
          2 * s, drawGroundAt(W, x, z - s) - drawGroundAt(W, x, z + s)).normalize();
        reedPose.position.set(x, ground - s * .12, z);
        reedPose.quaternion.setFromUnitVectors(stoneUp, stoneNormal);
        stoneTurn.setFromAxisAngle(stoneUp, i * 2.3); reedPose.quaternion.multiply(stoneTurn);
        reedPose.scale.set(s * (1.05 + (i % 3) * .16), s * (.95 + (i % 4) * .1), s);
        reedPose.updateMatrix();
        let sink = 0;
        for (let j = 0; j < stonePoints.count; j++) {
          if (stonePoints.getY(j) > 0) continue;
          stoneVertex.fromBufferAttribute(stonePoints, j).applyMatrix4(reedPose.matrix);
          sink = Math.max(sink, stoneVertex.y - drawGroundAt(W, stoneVertex.x, stoneVertex.z));
        }
        reedPose.position.y -= sink;
        reedPose.updateMatrix(); stones.setMatrixAt(i, reedPose.matrix);
      }
      stones.instanceMatrix.needsUpdate = true; stones.receiveShadow = true; yield 1; rt.scene.add(stones);
      // 裾の乱杭は一つの形・一回の描画。高岸の登れなさと兵の密度はそのまま。
      const posts = new THREE.InstancedMesh(bambooPost, bambooMat, 276);
      for (let i = 0; i < 276; i++) {
        yield 1; const z = -109 + i * .79, x = BANK + 1.2 + Math.sin(i * 2.3) * .3;
        const h = .75 + (i % 4) * .09;
        reedPose.position.set(x, W.heightAt(x, z) + h * .42, z);
        reedPose.rotation.set(Math.sin(i * 3) * .14, 0, -.28 - (i % 3) * .08);
        reedPose.scale.set(1.3, h, 1.3); reedPose.updateMatrix(); posts.setMatrixAt(i, reedPose.matrix);
      }
      posts.instanceMatrix.needsUpdate = true; posts.castShadow = posts.receiveShadow = true; yield 1; rt.scene.add(posts);
    }
    installSaikaCamera(rt, cameraFences);
    installSaikaRear(rt);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    installSaikaWork(rt);
    installSaikaGoals(rt);
    // 低い硝煙は残し、視点に重なる大きな煙だけ既存の近接よけで薄める。
    rt.flags.gunSmoke = makeGunSmoke(rt, 64, .3, 0xd6d8d6, [.35, .12], true);
    F.gunSmokeMuzzle = new THREE.Vector3();
    // 口を開けた桶と二本の箍。同じ形を三か所で共用する。
    const bucketBody = new THREE.LatheGeometry([
      [0, -0.4], [0.48, -0.4], [0.56, 0.4], [0.515, 0.4], [0.435, -0.35], [0, -0.35],
    ].map(([r, y]) => new THREE.Vector2(r, y)), 20);
    // 側板ごとに色を変え、黒い金属の容器に見える単色を避ける。
    yield 1; const bucketPos = bucketBody.attributes.position, bucketColors = [], bucketColor = new THREE.Color();
    for (let i = 0; i < bucketPos.count; i++) {
      yield 1; const angle = Math.atan2(bucketPos.getX(i), bucketPos.getZ(i));
      const board = Math.round(angle / (Math.PI * 2) * 20);
      bucketColor.setHex(board % 3 === 0 ? 0x786247 : board % 3 === 1 ? 0x8b7251 : 0x69543d);
      bucketColors.push(bucketColor.r, bucketColor.g, bucketColor.b);
    }
    bucketBody.setAttribute('color', new THREE.Float32BufferAttribute(bucketColors, 3));
    const bucketParts = [bucketBody];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; for (const y of [-0.26, 0.26]) {
      yield 1; const hoop = new THREE.TorusGeometry(0.52 + y * 0.1, 0.018, 4, 20);
      hoop.rotateX(Math.PI / 2); hoop.translate(0, y, 0);
      const colors = [];
      bucketColor.setHex(0xaca079);
      for (let i = 0; i < hoop.attributes.position.count; i++) colors.push(bucketColor.r, bucketColor.g, bucketColor.b);
      hoop.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); bucketParts.push(hoop);
    }
    const geo = mergeGeometries(bucketParts);
    yield 1; for (const part of bucketParts) part.dispose();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    // 川底の壺と槍先は伝承に沿う見た目の補完。形と材質を三つの持ち場で使い回す。
    const jarGeo = new THREE.LatheGeometry([
      [0, 0], [0.22, 0], [0.38, 0.12], [0.44, 0.3], [0.34, 0.46],
      [0.18, 0.52], [0.18, 0.62], [0.13, 0.62], [0.13, 0.5],
      [0.28, 0.42], [0.34, 0.3], [0.28, 0.15], [0, 0.08],
    ].map(([r, y]) => new THREE.Vector2(r, y)), 8);
    yield 1; const shaftGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.28, 5);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const tipGeo = new THREE.OctahedronGeometry(1);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const trapMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const a of F.stakes) {
      yield 1; const ropeGeo = new THREE.BufferGeometry();
      ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
      a.rope = new THREE.Line(ropeGeo, ropeMat); a.rope.visible = false; a.rope.frustumCulled = false;
      rt.scene.add(a.rope);
      // 小旗の根元へ着けば長押しが届く。元の位置は作業半径の外にあった。
      // 竿だけを低くすると共通の二・八歩の布が川底へ埋まる。
      // 五歩の幟を丸ごと縮め、小旗の布・横竿・乳を水面より上へ収める。
      a.workFlag = nobori(W, a.x + 2.2, a.z + 0.9, 'hori', 5);   // 11/5 fixc1732（一6）：杭の組は堀の配下。堀の旗を立てる
      a.workFlag.scale.multiplyScalar(2.4 / 5);
      a.workFlag.visible = a.i === 0; rt.scene.add(a.workFlag);
      // 行き先は実物の小旗と既存の案内印で示し、宙に浮く光の棒を重ねない。
      const bucketMat = mat.clone(); bucketMat.transparent = true;
      a.bucket = new THREE.Mesh(geo, bucketMat);
      a.bucket.position.set(a.x + 0.8, W.heightAt(a.x, a.z) - 0.3, a.z + 1);   // 伏せ桶も川底へ半ば沈める
      a.bucket.rotation.z = 0.5; rt.scene.add(a.bucket);
      a.bucket.castShadow = a.bucket.receiveShadow = true;
      // 11/21 K564 重さ：壺・柄・槍先の五つを一つの形（色は頂点）にまとめ、一回で描く。抜く時は今まで通り丸ごと外す。
      const trapParts = [];
      const trapPart = (geo, hex, x, y, z, sx = 1, sy = 1, sz = 1) => {
        const g = geo.clone().scale(sx, sy, sz).translate(x, y, z), c = new THREE.Color(hex), cols = [];
        for (let i = 0; i < g.attributes.position.count; i++) cols.push(c.r, c.g, c.b);
        g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); trapParts.push(g.index ? g.toNonIndexed() : g);
      };
      trapPart(jarGeo, 0x574235, a.x - 0.8, W.heightAt(a.x - 0.8, a.z - 1) - 0.3, a.z - 1);   // 11/6 c0443（八1）：川底に埋めた壺。水の上に置いた壺に見えたので、口だけ出す
      for (const dz of [-2.5, 2.5]) {
        const x = a.x - 0.3, z = a.z + dz, y = W.heightAt(x, z);
        trapPart(shaftGeo, 0x574235, x, y + 0.12, z);
        trapPart(tipGeo, 0x53514b, x, y + 0.35, z, 0.08, 0.22, 0.035);
      }
      for (const g of trapParts) { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); }
      a.riverTraps = new THREE.Mesh(mergeGeometries(trapParts), trapMat);
      for (const g of trapParts) g.dispose();
      rt.scene.add(a.riverTraps);
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; if (true) {
      yield* saikaSettlement(rt);
      yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
      yield 1; saikaMiroku(rt);
      yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
      saikaFoundry(rt);
      yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
      yield* TEPPO_SHU.buildK(rt);
      // 柵の内の雑賀の家並み（資料との差 10/28：広い砂地に小屋が四つだけだった）。川へ出る真ん中の道は空ける。
      // 柵の際へ寄せ、川の手前の持ち場から屋根と軒が見える所に置く（10/28 資料との差：家並みを大きく）。
      // 高の集落は家全体の当たりで戸口を塞がず、村の民家の出入りと内装を共用する。
      // 土間・竈・板間・炉・梁組は暮らしの用途からの推定（雑賀の参照記録）。
      // 既存の板戸は「開ける」の札で横へ滑り、内装は近づいた時だけ作る。
      const villageInterior = SETTINGS.quality === 'high' ? {
        groundedHomes: true,
        interior: { name: '雑賀の集落の民家', kind: 'minka', profile: 'anegawa', interiorUse: 'saikaHome', team: 1 },
      } : {};
      yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
      yield 1; for (const z of [-27, 27]) rt.scene.add((yield* villageK(W, -66, z,
        { n: 4, r: 14, rot: WEST, seed: 15770 + z, smoke: 0, bamboo: 1, ...villageInterior })));
      // 川下の西岸の奥に雑賀の在所。東岸を川下へ歩く間、正面右奥に屋根の群れが見える（位置は推定）。
      yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
      rt.scene.add(village(W, -62, 152,
        { n: 6, r: 18, rot: EAST, seed: 15743, smoke: 0, ...villageInterior }));
      // 本の野戦井楼に合わせ、足元まで横木の井桁を見せ、板囲いは上の射撃床に限る。
      for (const z of [-30, 30]) {
        yield 1; const tower = yagura(W, -50, z,
          { rot: EAST, height: 8.8, boarded: false, logFrame: true, mon: 'yatagarasu' });
        // 二基の外観は元の描き方を保つ。静物の束は描画より先に表示を写すため、
        // 描画時に遠近の形が替わる井楼は束から外し、守兵と外観の表示をそろえる。
        // 形・材質・床・守兵は既存のまま。ほかの戦の束ね方は変えない。
        tower.traverse((obj) => { if (obj.isMesh) obj.userData.noBatch = true; });
        rt.scene.add(tower);
      }
    } else {
      rt.scene.add(hut(W, -60, 20, 7, 5, WEST), hut(W, -64, -14, 7, 5, WEST));
      // 携帯でも本にある横木組みと板囲いを残す。既存の軽い形を二基で使う。
      yield 1; for (const z of [-30, 30]) rt.scene.add(yagura(W, -48, z,
        { rot: EAST, height: 8.8, boarded: false, logFrame: true, mon: 'yatagarasu' }));
      rt.scene.add(village(W, -56, 150, { n: 6, r: 18, rot: WEST, seed: 15741, smoke: 0 }));
      rt.scene.add(village(W, -70, -150, { n: 5, r: 16, rot: WEST, seed: 15742, smoke: 0 }));
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const z of [-44, -26, 2, 40]) rt.scene.add(nobori(W, -47, z, 'yatagarasu', 6));
    // 11/18 K358③ クラウド k365-cloud-50：川から見上げる高岸の上に、柵の鉄砲衆の八咫烏の幟を林のように（四本では対岸に敵の厚みが見えなかった）。
    //   幟は兵ではない（K285 の絵の兵の禁止に当たらない）・束で描くので軽い・当たりは無い。柵（x −47）の内 x −50 に六 m おき
    yield 1; for (const z of [-38, -32, -20, -14, -8, 8, 14, 20, 26, 33]) rt.scene.add(nobori(W, -50, z, 'yatagarasu', 6.5));
    // 公記巻十の山手勢が周辺を焼いた記述に沿う。焼かれた家の場所・形は復元。
    // https://ja.wikisource.org/wiki/信長公記
    // 渡河の前に起きた焼き払いの跡だけを置き、戦列や帰路に火・壁を増やさない。
    const ruinTimbers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 1, 8),
      new THREE.MeshLambertMaterial({ color: 0x302820 }), 24);
    const ruinPose = new THREE.Object3D();
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    let ruinN = 0;
    // 北への陸道（x=96）と根来方面の枝道（z=-126）から外す。
    // 焼失家屋の位置は復元。焼け跡の幅と倒れた材まで含め、道の口を塞がない。
    // 準備前の植生判定と同じ敷地を使い、焼けた柱の中へ木や竹を生やさない。
    yield 1; for (const [x, z] of RUINS) {
      yield 1; W.addScorch(x, z, 9, 7);
      for (let i = 0; i < 8; i++) {
        const standing = i < 4;
        const px = x + (standing ? (i & 1 ? 3 : -3) : Math.sin(i * 7) * 3);
        const pz = z + (standing ? (i & 2 ? 2 : -2) : Math.cos(i * 5) * 2);
        const h = standing ? 1.1 + i * 0.3 : 3 + (i & 1);
        ruinPose.position.set(px, W.heightAt(px, pz) + (standing ? h / 2 : 0.16), pz);
        ruinPose.rotation.set(standing ? 0 : Math.PI / 2, i * 0.7, standing ? 0.06 : 0);
        ruinPose.scale.set(1, h, 1); ruinPose.updateMatrix();
        ruinTimbers.setMatrixAt(ruinN++, ruinPose.matrix);
      }
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    ruinTimbers.instanceMatrix.needsUpdate = true;
    ruinTimbers.castShadow = true; ruinTimbers.receiveShadow = true; yield 1; rt.scene.add(ruinTimbers);
    yield 1; F.hori = yield* allyGroupK(rt, { name: '堀秀政の先手', fixed: true, fullStrength: true, fleeDir: { x: 1, z: 0 }, guard: true, guardSight: 20, guardLeash: 6, anchor: { x: 26, z: 0 }, facing: WEST, width: 14, aggro: 10, formation: 'yari' },
      // 11/18 K358③ クラウド k365-cloud-50：200秒の渡河・退きで川に見えるのはこの先手。奥の浜手三将の供を外した枠で足軽を 13→25 に（厚い塊と幟の林で渡る）
      dress([{ type: 'ashigaru', n: K0102KB ? 22 : 25 }, { type: 'bow', n: 3 }, { type: 'samurai', n: 2 }, { type: 'busho', n: 1, o: { name: '堀秀政', invuln: true, horse: true } }], { flag: 'hori' }));
    // K1985-saika3：上で減らした三人分を、先手の脇の騎馬武者三騎に（初めから立つ。後から湧かせない）。渡河の合図までは持ち場を動かさず、斬り込みの突進もさせない（noAI）
    yield 1; if (K0102KB) { F.riders = yield* allyGroupK(rt, { name: '堀の手の騎馬武者', noAI: true, noGuard: true, noFrontline: true, noSeat: true, fixed: true, fullStrength: true, noRout: true, fleeDir: { x: 1, z: 0 }, anchor: { x: 25, z: -13 }, facing: WEST, width: 9, spacing: 2.6, aggro: 2, formation: 'line' },
      dress([{ type: 'cavalry', n: 3, o: { horseBattle: 'mounted' } }], { flag: 'hori' }));
      for (const u of F.riders.units) { u.keepReal = true; u.noTarget = true; u.invuln = true; } }   // 六十八 m 届く柵の鉄砲と流れ玉が、渡る前の東岸で馬を撃ち倒す（跡で七秒に二騎）。岸の下に着くまで狙いと傷から外す
    yield 1; F.workers = yield* allyGroupK(rt, { noAI: true, noGuard: true, noFrontline: true, name: '杭を外す先手の組', fixed: true, fullStrength: true, anchor: { x: 2, z: -6 }, facing: WEST, width: 4, formation: 'column', colW: 2, aggro: 2, fleeDir: { x: 1, z: 0 } }, dress([{ type: 'ashigaru', n: 16, ...(K1454 ? { o: { keep: true } } : null) }], ODA)); // 杭抜き組の群れを大きく（10/29 17:10 採点）
    F.workParties = [F.workers];
    // 11/18 19:00 JST 雑賀の持ち主（描かずの数え：一本目を抜いた108秒に杭の組が組ごと崩れて東の x 60 まで逃げ去り、二本目に手が無く杭の段が百二十秒止まった）：
    //   縄を引く組は護衛の陰で働くので組ごとは崩さない（深手の者は一人ずつ下がる）。兵は足さない。
    F.workers.noRout = true;
    // 12/24 09:40 UTC クラウド 雑賀の持ち主（act bot 携帯 0919：杭の段が 437秒・段の討0。描かずの跡で、杭を外す先手の組 16人が支度の十秒で二人・七十秒で〇人＝
    //   本人が百m 先の陣から来る間に saikaMemCap（百m 外で待つ組は四人・歩く組は三人まで）が消し、縄に手が無く本人一人で三本を十二秒ずつ長押し）：
    //   縄を引く前の十人に「消さない印」（keepReal・柵を守る雑賀衆と同じ）を付け、間引きは他の遠い組から取る（本物の兵の総数・強さは同じ・?k1224wk=0 で前）
    yield 1; if (K1224WK) { for (const u of F.workers.units.slice(0, 10)) u.keepReal = true; F.workers.noSleepFar = true; }
    for (const a of F.stakes) {
      a.workAt = { x: a.x + 2.2, z: a.z };
      a.guardAt = { x: a.x + 7, z: a.z };
    }
    F.teppo = yield* allyGroupK(rt, { name: '東岸の織田鉄砲衆', fixed: true, fullStrength: true, fleeDir: { x: 1, z: 0 }, guard: true, guardSight: 65, guardLeash: 3, anchor: { x: 10, z: -16 }, facing: WEST, width: 6, ranks: 1, aggro: 65 }, dress(K0102NG ? [...ANNAI, { type: 'gun', n: 8 }] : [{ type: 'gun', n: 12 }], ODA));
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 五組それぞれ五人ずつ二段。全体で二十五人ずつ二列にし、共通の段交代で撃ち続ける。
    yield 1; F.gunPosts = [-24, -12, 0, 12, 24].map((z, i) => {
      const g = enemyGroup(rt, { faction: 'saika', fixed: true, name: '西岸の鉄砲の小組', anchor: { x: -47, z }, facing: EAST, width: 5, ranks: 2,
        order: 'hold', guard: true, guardSight: 68, guardLeash: 3, aggro: 68, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'gun', n: 10 }], SAIKA));
      for (const u of g.units) u.cd = 2 + i * 4 + u.slot;
      return g;
    });
    F.reserve = yield* enemyGroupK(rt, { faction: 'saika', fixed: true, name: '柵を守る雑賀衆', anchor: { x: -57, z: 0 }, facing: EAST, formation: 'yari', width: 10, ...(K1223NSF ? { capKeep: 20 } : {}),
      order: 'hold', guard: true, guardSight: 20, guardLeash: 5, aggro: 10, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'samurai', n: 1, o: { name: '雑賀の組頭', flagScale: 2.2, haori: 0 } }, { type: 'samurai', n: 1 }, { type: 'bow', n: 5 }, { type: 'ashigaru', n: 13 }], SAIKA));
    F.saikaBoss = F.reserve.units[0];
    // 11/28 14:50 UTC クラウド 雑賀の持ち主（K582・携帯 act bot 1418 の★★：渡河の段の187〜210秒、西岸で本人の背から柵を守る雑賀衆の足軽に35ずつ三突きで倒れた）：
    //   本人に当たる刃だけ六割に（兵の数・味方との斬り合いの強さは同じ）
    F.reserve.dmgMultPlayer = 0.6;
    // 12/24 00:40 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_rsvwho・_saika_rsvcount：柵を守る雑賀衆は二十人で立つが、t=0 に支度の間引きで十二人、
    //   一秒の内に saikaMemCap（本人の百m 外で待つ組は四人まで）で四人へ消され、渡河の段に本人の前へ出るのは組頭と三人だった）：
    //   この組の前の十二人に「消さない印」（keepReal・寄せの控えと同じ）を付け、間引きは他の遠い組から取る（本物の兵の総数は同じ・?k1224rk=0 で前）
    yield 1; if (K1224RK) for (const u of F.reserve.units.slice(0, 12)) u.keepReal = true;   // 十二人まで（支度の間引きの芯と同じ数・総数の増えを小さく）
    // 地元の小組は、川上・川下を渡った東岸の道に初めからいる。開始後に兵を足さない。
    // 川上から寄せ、持ち場から見て杭抜きの組の正面で当たる（10/30 採点：兵が左に寄る）。
    F.skirmish = yield* enemyGroupK(rt, { faction: 'saika', fixed: true, name: '川べりの雑賀衆', anchor: { x: -9, z: -24 }, facing: 0,
      formation: 'yari', order: 'hold', aggro: 10, fleeDir: { x: 0, z: -1 } }, dress([{ type: 'ashigaru', n: 10 }, { type: 'ashigaru', n: 8, o: SAIKA_HACHI }], SAIKA));   // 10/30 25秒：乱戦が写る数へ（前の8人は画面にまばら）
    // 12/26 11:40 UTC クラウド 雑賀の持ち主（K1497・描かずの跡 _saika_kuiyose.mjs：杭の段の寄せの芯「川べりの雑賀衆」は支度で十四人に、
    //   序の間（本人が百m 東の陣にいる間）に saikaMemCap が十二人を消して二人になり、川上下 ±34 の組も九人ずつ消えて、杭の段の三十〜七十四秒は
    //   本人の十五m 内の敵 0・段の本人の討 1〜3 だった）：この三組の兵に「消さない印」（keepReal・柵を守る雑賀衆・杭の組と同じ）を付け、
    //   間引きは他の遠い組から取る（本物の兵の総数の上限・強さ・道は同じ・?k1226kr=0 で前）
    //   あわせて物見の段（step 0）に東岸の味方に討ち切られ（跡で三十二秒に十四人中十一人が討たれていた）杭の段に寄せが残らないので、
    //   控えと同じく放つ（sendRaider）まで味方の狙いから外す
    if (K1226KR) { F.skirmish._k1226nt = true; for (const u of F.skirmish.units) { u.keepReal = true; u.noTarget = true; } }
    // 11/6 fixc1753（九2・一3）：後ろの二組は④「竹束の陰で川上・川下の寄せを払う」で本当に来る寄せ。
    //   前は ±64 に置き、杭抜きの間に味方の見回りと斬り合って全滅し、④で敵が一人も来なかった。
    //   川上・川下の外れ（±100。11/5 fixc1732 で ±128 から寄せた）で槍を構えて待たせ、④の初めに駆けて寄せる。人数も一組十一人へ。
    yield 1; F.flanks = [34, -34, 100, -100].map((z) => enemyGroup(rt, { faction: 'saika', fixed: true, name: z > 0 ? '川下の雑賀衆' : '川上の雑賀衆',
      anchor: { x: -9, z }, facing: z > 0 ? Math.PI : 0, formation: 'yari', order: 'hold', aggro: 10, ...(K1223NSF ? { capKeep: 15 } : {}),
      fleeDir: { x: 0, z: z > 0 ? 1 : -1 } }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: Math.abs(z) >= 100 ? 10 : 6 }, { type: 'ashigaru', n: 3, o: SAIKA_HACHI }, { type: 'gun', n: 1 }], SAIKA)));   // 11/18 K358 クラウド kaito2：④の寄せ（±100）は一組十一人だと野に数人がまばら（写真）・act bot「斬り合う相手が少ない」。四人足して十五人に
    if (K1226KR) for (const g of F.flanks.slice(0, 2)) for (const u of g.units.slice(0, 7)) u.keepReal = true;   // ±34 の二組は七人まで
    // かつて戦闘中に足していた二十人も準備時に置き、人数と道筋を保つ。
    yield 1; F.bankRelief = [80, -80, 96, -96].map((z) => {
      const g = enemyGroup(rt, { faction: 'saika', fixed: true, name: z > 0 ? '川下の寄せの控え' : '川上の寄せの控え',
        anchor: { x: -9, z }, facing: z > 0 ? Math.PI : 0, formation: 'yari', order: 'hold', aggro: 10, ...(K1223NSF ? { capKeep: 7 } : {}),
        fleeDir: { x: 0, z: z > 0 ? 1 : -1 } }, dress([{ type: 'ashigaru', n: 7 }], SAIKA));   // 10/30 五人→二人（川の中の斬り合いへ回す）
      // 12/12 23:55 UTC クラウド 雑賀の持ち主（kaito「敵はちょびちょび湧かせず、まとまった数で押し寄せる」・描かずの跡 _saika_gaptrace：杭の段 70〜76秒に四組が本人の九m 内へ揃うが
      //   一組三〜五人で一人二人討たれると崩れ、82秒から二十秒余り寄せが切れた。天王寺の関所の斬り合う 7／14）：控えを一組五人→七人（四組で八人増し・道と強さは同じ）
      // 11/19 クラウド 雑賀の持ち主（描かずの数え：物見の段で寄せが尽き、杭の段の83〜133秒に本人の十五歩内の敵0・切れ目五十四秒。
      //   控えの四組（各二人）のうち二組は物見の段に味方に討たれて0）：控えを一組五人に戻し、放つまで味方の狙いから外し、厚みの間引きでも消さない。
      g.bankRelief = true;
      for (const u of g.units) { u.noTarget = true; u.keepReal = true; }
      return g;
    });
    // 10/31 採点 基準4：持ち場から川上を見た25秒の画面に、雑賀衆の大軍が無く小組だけだった。
    //   川上の小組の後ろ（東岸の道）に、旗の林立する雑賀の大軍を一つの塊で置き、小組をその先手に見せる（軽い作り。本物の兵は足さない）。
    // 11/4 jin（AF・AQ6）：近づくと消える見せかけの大軍は置かない。川上の寄せは本物の小組と陣の備え（jinkei）で見せる
    F.raiders = [F.skirmish, ...F.flanks, ...F.bankRelief];
    // 寄せの狙いは tickRaiders が作業場と本人で決める（共通の本人狙いと取り合わない）。
    yield 1; for (const g of F.raiders) g.noHunt = true;
    // stay：共通の寄せ（battle_pressure）に④より前に呼び出されないよう、放つまで持ち場に留める。
    for (const g of F.flanks.slice(2)) { g.bankReserve = true; g.bankReleaseAt = Infinity; g.stay = true; }
    // 11/18 クラウド 雑賀の持ち主：④の寄せ（±100の二組・三十人）が、本人から百歩より遠い間に厚みの控え（depth_reserve の pruneFar）に消され、
    //   ④の「川上・川下の寄せを払え」で敵が一人も来ず三十秒立って待っていた（描かずの数え：杭の段の84〜121秒に三十人とも despawn）。消さない印を付ける。
    //   また杭の段で、川上の控え（味方の厚み）が百歩の先のこの組へ寄って斬り合い、④の前に崩していた。③で寄せ始めるまでは狙わせず、自らも寄らない。
    yield 1; for (const g of F.flanks.slice(2)) { yield 1; g.aggro = 0; for (const u of g.units) { u.keepReal = true; u.noTarget = true; } }
    for (const g of F.flanks) g.bankSide = g.anchor.z > 0 ? '川下' : '川上';
    for (const g of F.raiders) {
      g.bankDest = { x: -11, z: 18 }; g.noGuard = true; g.noAI = true;
      g.bankArrive = (q) => { q.order = q.focus ? 'attack' : 'hold'; q.formation = 'yari'; q.aggro = 12; };
      const z = g.anchor.z > 0 ? 140 : -140;
      g.fleePath = [[4, z], [-20, z], [-64, z], [-120, z]];
    }
    // 10/30 採点：開戦25秒の画面は川岸の隊列で、押し合いが右の槍列だけだった。持ち場から西の川を見る正面、十五歩ほど先の浅瀬で、
    //   西岸から渡ってきた雑賀衆と、川へ踏み込んだ堀の先手が開戦すぐから押し合い斬り合う。杭抜きの組（川上の杭）からは六歩外す。人数・位置は推定。
    //   遠い控えを減らした分だけ置き、本物の兵は二百五十人以内。勝ち負けの数えには入れない。
    yield 1; F.fordSally = yield* allyGroupK(rt, { name: '浅瀬へ踏み込んだ堀の先手', noSeat: true /* K1756②：席を足さない（k1756_seki.js） */, fixed: true, fullStrength: true, fleeDir: { x: 1, z: 0 }, guard: true, guardLeash: 3, anchor: { x: -19, z: -20 }, facing: WEST, width: 7, spacing: 0.9, aggro: 7, seekRange: 7, formation: 'yari', noRout: true },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14 }], { flag: 'hori' }));
    F.fordRaid = yield* enemyGroupK(rt, { faction: 'saika', fixed: true, name: '浅瀬を渡る雑賀衆', anchor: { x: -25, z: -20 }, facing: EAST, width: 7, spacing: 0.9, formation: 'yari',
      order: 'hold', guard: true, guardLeash: 3, aggro: 7, seekRange: 7, morale: 90, fleeDir: { x: -1, z: 0 }, dmgMult: 0.6 }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }, { type: 'ashigaru', n: 5, o: SAIKA_HACHI }], SAIKA));
    F.fordRaid.noRout = true;   // 最初の四十秒は崩れず浅瀬で組み合う（update で解く）
    // 開戦25秒の乱戦（10/30 夜）：浅瀬の押し合いと川べりの雑賀衆は二十八秒まで崩れず討たれにくく、持ち場の前十〜二十歩で斬り合いを続ける。後からは常の通り（兵の数は同じ）
    F.fordRaid.defMult = 2.4; F.fordSally.defMult = 1.6; F.skirmish.noRout = true; F.skirmish.defMult = 2;
    yield 1; rt.after(28, () => { F.fordRaid.defMult = 1; F.fordSally.defMult = 1; F.skirmish.noRout = false; F.skirmish.defMult = 1; });
    // 12/23 23:40 UTC クラウド 雑賀の持ち主（20:30 の★「斬り合う相手が少なくて退屈」・描かずの跡 _saika_s1foe：杭の段・渡河の段に本人の二十五m 内の敵0、五分で討3）：
    //   「柵を守る雑賀衆」17人・「川べりの雑賀衆」13人が支度の後すぐ real_focus.js の眠らせ（sleepFarFor）で三人に減り、本人が来ても起きなかった。
    //   川上川下の寄せ・寄せの控えは上限 150（K1270）で並べる人数より少なく出ていた。本人に当たる組は眠らせず、寄せの組は書いた人数まで出す（数の書きは同じ）
    if (K1223NSF) for (const g of [F.reserve, F.skirmish, F.fordRaid, ...F.flanks, ...F.bankRelief]) if (g) g.noSleepFar = true;
    F.defenders = [F.hori, F.workers, F.teppo];
    // 援護の鉄砲の前に用意済みの竹束。後で四束を無から作らない。
    // 鉄砲の列の幅に合わせ、四束とも射手の前へ据える。
    yield 1; F.bankTabas = [-3, -1, 1, 3].map((z) => addTaba(rt, 7, z, 0, { rot: WEST, fixed: true, detailed: true }));
    const bankCoverGeo = bankTabaGeo();
    for (const tb of F.bankTabas) {
      yield 1; tb.m.geometry = bankCoverGeo;
      tb.m.material = tb.m.material.clone(); tb.m.material.transparent = true;
      tb.saikaSolid = solidRect(tb.x, tb.z, 1.82, 0.6, tb.rot + Math.PI);
      // 縦に束ねた竹の上端は約1.47m。後ろの支え棒まで見えない壁にしない。
      tb.saikaSolid.missileH = 1.47; tb.saikaSolid.missileType = 'wood';
    }
    const disposeBank = rt.dispose;
    rt.dispose = function () {
      for (const tb of F.bankTabas) tb.m.material.dispose();
      bankCoverGeo.dispose(); this.dispose = disposeBank;
      return disposeBank.call(this);
    };
    yield 1; syncTabaCover(rt);
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: 24, z: -10 }, WEST, [{ kind: 'spear', n }]);
    // 佐久間勢の一部を表す後陣。公記に位置の記載がない本人や馬印は置かない。
    // 幕・幟と旗本の人数は保ち、名の分からない組頭が先手を援護する。
    yield 1; F.honjin = yield* campK(rt, { x: 72, z: 0, facing: WEST, team: 0, faction: 'oda', mon: 'sakuma', noUma: true, general: { name: '佐久間勢の組頭' }, guard: 15, guardFlag: 'sakuma', reserve: 0, runTo: BACK });
    // 組頭と供回りは後陣を守る。前へ出す旗本とは別に、射手の盾として竹束へ移らせない。
    yield 1; const rearGuard = F.honjin.general?.group;
    if (rearGuard) {
      rearGuard.fixed = true; rearGuard.guard = true;
      rearGuard.guardSight = 18; rearGuard.guardLeash = 4;
    }
    yield 1; moveGroup(F.honjin.guard, { x: 58, z: 0 }, WEST);
    F.defenders.push(F.honjin.guard);
    F.escorts = [F.hori]; F.reinforceT = 0;
    // 11/18 クラウド k365-26（雑賀の段①・act bot で8分に突き6回）：杭の組を守る護衛（堀の先手）が渡って来る雑賀衆を先に討ち、本人の斬り合いが無かった。護衛の刃を軽くして本人と分ける
    F.hori.dmgMult = Math.min(F.hori.dmgMult ?? 1, 0.45);
    F.honjin.guard.guard = true; F.honjin.guard.guardSight = 24; F.honjin.guard.guardLeash = 6;
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 堀の先手の置き幟も、本人の指物・隊旗と同じ三つ盛亀甲に花菱で補う。
    // 当日の旗は未確認。既存の家紋の絵を共用し、幟や旗持ちは増やさない。
    yield 1; rt.scene.add(nobori(W, 30, -30, NAMED_GEAR['堀秀政'].flag, 6));
    // 組頭の陣は幕・旗本・置き幟を同じ家紋でそろえ、本人の旗印とは断定しない。
    rt.scene.add(nobori(W, 76, 8, 'sakuma', 6));
    // 11/6 fixc1753（一2・二1・二6）：信長は鳥取郷の本陣にいて、小雑賀川の岸には出ていない（docs/battle_learn/saika.md）。
    //   明智・滝川は浜手の将で、この山手の川岸にはいない。孫一も平井の居館の方にいた。ここには置かない。
    //   誓紙は佐久間信盛を通して出された。山手の大将の佐久間は後ろの陣で馬上、旗本に囲まれて使者を迎える。
    yield 1; F.lordCamp = yield* allyGroupK(rt, { name: '佐久間信盛の陣', fixed: true, noHunt: true, fullStrength: true, anchor: { x: SAKUMA_AT.x + 4, z: 0 }, facing: WEST, width: 6, order: 'hold', aggro: 4, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '佐久間信盛', invuln: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 8 }], { flag: 'sakuma' }));
    yield 1; rt.scene.add(nobori(W, 104, -6, 'sakuma', 7)); rt.scene.add(nobori(W, 104, 6, 'sakuma', 7));
    yield 1; F.bushou = yield* placeK(rt, { dress, SAIKA, WEST, EAST });   // docs/generals_oda_1108 の必須の将（saika/bushou.js）
    // 誓紙の使者（雑賀の年寄りの使い）。川上で川を渡った東岸の外れに初めからいて、⑤で道を下って来る。
    yield 1; F.envoy = yield* enemyGroupK(rt, { faction: 'saika', fixed: true, noAI: true, noGuard: true, noFrontline: true, noHunt: true, name: '雑賀の使者', anchor: { ...ENVOY_AT }, facing: Math.PI, width: 3, order: 'hold', aggro: 0, noRout: true, fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'samurai', n: 1, o: { name: '雑賀の使者', invuln: true, haori: 0 } }, { type: 'ashigaru', n: 2 }], SAIKA));
    F.envoy.noHunt = true; F.lordCamp.noHunt = true; if (K0102LC) F.lordCamp.noLone = true;
    yield 1; F.namedAllies = [F.hori.units.find((u) => u.name === '堀秀政'), F.lordCamp.units.find((u) => u.name === '佐久間信盛')].filter(Boolean);
    for (const g of F.bushou) if (g.team === rt.player.u.team) {
      for (const u of g.units) if (u.name && u.type === 'busho') F.namedAllies.push(u);
    }
    for (const u of F.envoy.units) { u.noTarget = true; u.invuln = true; u.cd = 1e9; }
    F.magoichi = F.envoy;
    // 11/15 K122（iMac四十六）：本物の兵は両軍で290の内。支度の終わりで二百七十に収め、開戦すぐに来る物見櫓の守り（六）と
    //   川上から渡る小組（七）を足しても越えない。組下（本人の配下・最大三十）がいる時もこの内。削るのは名の無い兵だけで、
    //   後ろの旗本・本陣の供・柵の控え・堀の先手・鉄砲の列の順に、各組の芯（下の数）を残す。寄せ・浅瀬・杭抜きの組は削らない。
    yield 1; {
      let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) n++;
      let over = n - 270;
      const thin = [[F.honjin.guard, 8], [F.lordCamp, 8], [F.reserve, 12], [F.hori, 14], [F.teppo, 8], [F.skirmish, 14], ...F.gunPosts.map((g) => [g, 8])];
      for (const [g, keep] of thin) {
        if (over <= 0) break;
        if (!g?.units) continue;
        const plain = g.units.filter((u) => u.alive && !u.gone && !u.name && u.type !== 'busho' && !u.isPlayer).reverse();
        for (const u of plain.slice(0, Math.max(0, plain.length - keep))) { if (over <= 0) break; rt.army.despawn(u); over--; }
      }
    }
    // 11/18 K122（kaito 11/6「山は何も無い」）：孫一の籠った弥勒寺山の頂の柵の内に、本物の雑賀の鉄砲衆を少し立たせる（K285 見せかけの兵は使わない）。
    //   遠く（川岸から七十歩）で斬り合いに来ないので考えは持たせない（noAI・軽い）。両軍の本物の内（二百七十＋寄せ）を越えない数だけ。人数と並びは復元。
    yield 1; {
      let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) n++;
      const k = Math.min(9, 277 - n);
      if (k >= 4) F.mirokuGuard = yield* enemyGroupK(rt, { faction: 'saika', fixed: true, noAI: true, noGuard: true, noFrontline: true, noHunt: true, name: '弥勒寺山の雑賀衆',
        anchor: { x: MIROKU.x + 2, z: MIROKU.z + 1 }, facing: EAST, width: 5, order: 'hold', aggro: 0, noRout: true, fleeDir: { x: -1, z: 0 } },
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: k - 1 }], SAIKA));
      yield 1; if (F.mirokuGuard) for (const u of F.mirokuGuard.units) u.keepReal = true;   // 遠いので厚みの控え（pruneFar）に消されないように
    }
    rosterBuild(rt, JIN);
    F.lightHosts = [];
    for (const plan of JIN) for (const s of plan.sonae) {
      const m = F.jinRoster[plan.team][s.id];
      if (!m) continue;
      m.army.noWake = false;
      F.lightHosts.push(m.army);
    }
    // 遠い四つの控えの後詰（当たりのない見せ兵）から各四十人分の描画枠を川沿いへ回す。
    // 本物の寄せ・攻撃・任務は従来のまま。中央の作業口と川底には列を置かない。
    // 11/4 jin（AP9・AR7）：川沿いの作り物の押し合い（近づくと消える）はやめる。押し合いは浅瀬の本物の兵で見せる
    yield 1; installSaikaCloth(rt);
    // 中野城と紀ノ川はこの狭い川岸の外。陸上の舟や小屋を城と呼ぶ復元はしない。
    phase(rt, 0, 'brief', SAIKA_LINE[0], F.stakes[0].workAt, '杭抜きの小旗');
    rt.banner('川向こうの柵から鉄砲だ', '川べりの小旗へ。杭抜き組を守れ');
    rt.say('堀秀政', '向こう岸から撃ってくるぞ。杭を外す組を守れ！', 5);
    // 11/17 K355（漫画の手がかり：信長の忍び15巻 第269話）：根来と三緘の衆が織田の道案内に付いたが、浅瀬の先は柵と鉄砲の列。
    rt.after(9, () => { if (F.step <= 1 && !F.ending) rt.say('組頭', maeKatta(rt, 'tennoji') ? '天王寺の囲みを破った組じゃ。根来と三緘の衆が道案内、川底には気をつけよ' : '根来と三緘の衆が道案内じゃ。川底には気をつけよ', 4); });
    // 川岸の敵将の名は公記にない。孫一をここへ置かず、声も組頭とする。
    yield 1; rt.after(18, () => {
      if (F.step === 1 && !F.ending && F.gunPosts.some((g) => g.units.some((u) => bankReady(u) && sightUnit(rt, u))))
        rt.say('雑賀の組頭', '川を渡らせるな！　柵から狙え！', 4);
    });
    // 12/25 K1610（本の入れ・docs/books/gunshi_futari_kaito_shots.md：雑賀の鉄砲は射程に入るまで撃たない）：川岸の組頭が撃ち急ぐ者を止める一言（台詞だけ・?try=1 の裏・?k1610=0 で前）
    rt.after(31, () => {
      if (!(globalThis.__k71off ? globalThis.__k71off('k1610') : true) && F.step === 1 && !F.ending && F.gunPosts.some((g) => g.units.some((u) => bankReady(u) && sightUnit(rt, u))))
        rt.say('雑賀の組頭', '撃ち急ぐな。川の中ほどまで引きつけてから放て', 4);
    });
    // 0〜2分：川べりの物見（saika/mono.js）。済んだら杭抜きの段へ
    yield 1; rt.after(5, () => { if (F.step === 0 && !F.ending) F.paceMono = installMono(rt, { dress, SAIKA, missionText: SAIKA_LINE[0], next: () => this.stakes(rt) }); });
  },
  stakes(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step !== 0) return;
    phase(rt, 1, 'stakes', SAIKA_LINE[0]);
    F.workIndex = -1;
    // 12/19 14:35 UTC クラウド 雑賀の持ち主（中学生 bot 1418・1430 の★★★：杭の段で本人が東岸の持ち場を離れ川の中ほどより西へ出て、
    //   西岸の鉄砲の小組と寄せの控えの共通の弾・槍で122〜140秒に倒れた＝四本に二本）：杭の段の間だけ、本人が川の中ほど（x -8）より西にいる時、
    //   この二つの組の本人への傷を六割に（柵を守る雑賀衆と同じ。撃つ回数・兵の数・味方への強さは同じ・K826 のまま・?k1219st=0 で前）
    if (!/[?&]k1219st=0/.test(globalThis.location?.search || '')) {
      const NM = /^(西岸の鉄砲の小組|川下の寄せの控え|川上の寄せの控え)$/;
      const gs = rt.army.groups.filter((g) => NM.test(g.name || '') && g.dmgMultPlayer == null);
      const tick = () => {
        const on = F.step === 1 && !F.ending && !rt.over && rt.player.u.pos.x < -8;
        for (const g of gs) if (g.dmgMultPlayer == null || g._k1219st) { g.dmgMultPlayer = on ? 0.6 : null; g._k1219st = on; }
        if (F.step === 1 && !F.ending && !rt.over) rt.after(1, tick);
        else for (const g of gs) if (g._k1219st) { g.dmgMultPlayer = null; g._k1219st = false; }
      };
      tick();
    }
    rt.say('組頭', '杭に縄を掛けよ。槍持ちは前を守れ', 4);
    rt.after(5, () => { if (F.step === 1 && !F.ending) rt.say('堀秀政', '手が空けば、おぬしも杭抜きを手伝え', 5); });
    sendRaider(F.skirmish, F.stakes[0].z);
    // 十四歩先の作業場へ直ちに寄せ、最初の十四秒は後方の本人を追わせない。
    F.skirmish.bankStep = F.step;
    F.skirmish.bankWorkUntil = rt.t + 14;
    // kaito 10/31：川べりの小組を一組ずつ順に寄せない。川上・川下の組と控えを一つの群れにし、杭抜きの初めに一斉に寄せる。
    //   後ろの二組（山場の組）は東岸の守りの初めに、二手そろって寄せる。
    let k = 0;
    for (const g of [...F.flanks.slice(0, 2), ...F.bankRelief]) {
      sendRaider(g, F.stakes[0].z + (k % 2 ? 4 : -4), -11 + (k++ >> 1) * 2.5);
      g.bankStep = F.step; g.bankWorkUntil = rt.t + 14;
    }
  },
  pull(rt, a, byPlayer = false) {
    if (rt.flags.ending || rt.over || !rt.player.u.alive || rt.flags.step !== 1 || a.pulled) return;
    const helper = rt.flags.workParties.some((g) => g.units.some((u) =>
      (g === rt.flags.workers || u.type === 'ashigaru') && canWork(u, a)));
    // 長押しを終えた本人は、一人でも杭を抜ける。組だけの自動作業には手が要る。
    if (!helper && !byPlayer) return;
    a.pulled = true; rt.flags.pulled++;
    // 本数が増えた瞬間に前の作業の割合を消す。次の杭の案内は次の更新で出す。
    rt.flags.progressAt = 0; rt.objProgress('main', '');
    a.rope.visible = false; rt.scene.remove(a.workFlag);
    rt.uninteract('s' + a.i); rt.unmark('s' + a.i);
    // 外した桶は東岸の作業場の脇へ置く。槍を持つ兵に宙で追従させない。
    placeSaikaBucket(rt.world, a.bucket, -6, a.z + 1);
    rt.scene.remove(a.riverTraps); // 杭と一緒に取り除き、通した渡り口に障害の形を残さない。
    for (const s of a.segs) { s.alive = false; if (s.mesh) rt.scene.remove(s.mesh); }
    sfx('wood', 0.8);
    rt.award((t) => { if (!t.side.includes('川底の杭を外した')) t.side.push('川底の杭を外した'); }, `川底の杭を外した（${rt.flags.pulled}／3）`);
    if (rt.flags.pulled === 1) rt.say('組頭', byPlayer ? '杭が抜けたぞ！　次の杭へ縄を掛けよ' : '杭が抜けたぞ！　杭抜き組、次の杭へ移れ！', 4);
  },
  cross(rt) {
    const F = rt.flags;
    phase(rt, 2, 'cross', SAIKA_LINE[1], SHORE, '西岸の足場');
    F.paceMago = installMago(rt, { dress, SAIKA, SHORE });   // 孫一の手、高岸を下る（retreat はこの段が済むまで待つ）
    bankSignal(rt, 'susume', '合図：法螺貝と進み太鼓。渡河');
    rt.banner('小雑賀川を渡れ', '向こう岸は高い。銃声が止んだら中央の渡り口へ');
    rt.say('堀秀政', '進み太鼓じゃ！　敵が玉を込める間に渡れ！', 5);
    rt.after(3, () => {
      if (F.step !== 2 || F.ending || rt.over || !rt.player.u.alive || !F.hori.units.some(bankReady)) return;
      rt.army.playFar('toki', F.hori.center(), 0.65);
    });
    rt.marker('riverTurn', EAST_MOUTH, '岸沿いに中央の口へ');
    // 11/29 04:40 UTC クラウド 雑賀の持ち主（K582・せっかち 0357／act 0303 の★★：渡河の段の157〜170秒、西岸の足場の本人が背から柵を守る雑賀衆の足軽に二十一ずつ五突きで倒れた）：
    //   描かずの通し（prototype/tools/_saika_rsvtrace.mjs）で、柵の守り手は見張り（guard）が本人に気づくと持ち場 (-57,0) を五m 前へ出し、間合いも十四m に上げ、
    //   間合いを十四m に上げて柵の際の者が足場の近くへ寄せていた。この段の間は柵の内で構えたまま（隊の考えを止め・間合い四m・持ち場を柵へ）。
    //   見張り（guard）は外さない（外すと共通の寄せ battle_pressure が攻めの下知で拾い、持ち場が東岸へ飛んで本人が柵へ誘われた・試し 0442）。
    //   退きの段（retreat）の打って出る下知の前に元へ戻す。兵の数・強さは同じ。
    { const R = F.reserve;
      if (R && !R.routed && R.count && R.anchor) {
        F.reserveK = { noAI: !!R.noAI, aggro: R.aggro };
        R.noAI = true; R.aggro = 4; R.order = 'hold'; R.focus = null;
        R.anchor = { x: -57, z: 0 }; R.facing = EAST;
      } }
    // 11/6 fixc1753（二3・十3）：高岸の上から撃ち下ろす玉は重く、渡る先手が次々に倒れる（公記「武者数人を失う」・名所図会）。
    for (const g of F.gunPosts) { g.dmgMult = 2.2; for (const u of g.units) u.cd = Math.min(u.cd, 0.5 + u.slot * 0.7); }
    // 脇の杭から西岸へ直進すると、口の間に残る杭列へ突き当たる。
    // 先手も作業兵も東岸で中央へそろえ、開いた口を二列で渡る。
    // 11/18 クラウド雑賀の持ち主（act bot 211秒「浅瀬へ踏み込んだ堀の先手 ord=hold n=3」）：開戦の浅瀬を生き残った先手は
    //   東岸へ上がった後、渡河にも退きにも呼ばれず数人で立ち尽くしていた。杭の組と一緒に渡し、退きも同じ道で戻す（兵は足さない）
    const fs = F.fordSally;
    if (fs && fs.count && !fs.routed && !F.workParties.includes(fs)) { fs.guard = false; fs.noRout = false; F.workParties.push(fs); }
    // 11/19 07:00 クラウド 雑賀の持ち主（act bot 三回に二回「浅瀬へ踏み込んだ堀の先手 ord=path n=4〜7 at(-7,-20)」の止まり）：
    //   列の後ろの二人が浅瀬の敵と斬り合ったままで、列の頭が十五秒ほど待って動かなかった。渡る列は伸びを許して先に口へ進む（兵は足さない）
    if (fs && fs.count && !fs.routed) fs.tailTol = Math.max(fs.tailTol || 0, 30);   // 一人残りが西岸で崩れずに立ち続けないよう、崩れの許しも戻す
    ridersCross(rt);   // K1985-saika3
    let crossingLane = 0;
    for (const g of new Set([F.hori, ...F.workParties])) {
      moveGroup(g, SHORE, WEST);
      if (g.routed || !g.count) continue;
      // 杭抜きの古い下知や敵への注目で、渡河の道を上書きしない。
      g.pending = null; g.focus = null; g._gather = false;
      // 後列も東岸から中央の口をたどる。先頭だけ曲げると、後列が杭列へ斜めに進んで止まる。
      const c = g.center();
      g.anchor.x = c.x; g.anchor.z = c.z;
      g.roadColumn = true; g.followColumnRoad = true;
      // 中央を本人に空け、列は抜いた杭の左右を通る。
      const z = crossingLane++ % 2 ? 2.5 : -2.5;
      g.order = 'path'; g.path = [[c.x, c.z], [EAST_MOUTH.x + 5, z], [WEST_MOUTH.x, z], [SHORE.x, SHORE.z]]; g.pathIdx = 0;
    }
  },
  retreat(rt) {
    const F = rt.flags;
    phase(rt, 3, 'retreat', SAIKA_LINE[2], BACK, '東岸の旗');
    bankSignal(rt, 'saika_nobiki', '合図：法螺貝と退き太鼓。東岸へ引け');
    // 使番がすでに届いて字幕の順番を待っている場合も取り消す。
    for (let i = rt.hud.subQ.length - 1; i >= 0; i--) if (F.oldCrossWord(rt.hud.subQ[i].text)) rt.hud.subQ.splice(i, 1);
    if (rt.hud.shownLine && F.oldCrossWord(rt.hud.shownLine.text)) rt.hud.nextSub();
    rt.banner('先手退け', F.reached ? '高い岸と鉄砲に阻まれた。東岸へ引き返せ' : '西岸に届かなかった。東岸へ戻り、列を守れ');
    if (!F.reached) rt.say('伝令', '先手は渡り切れませぬ！　東岸へ退けとの下知！', 5);
    rt.say('堀秀政', '中央の渡り口から東岸へ退け！　鉄砲衆、味方を守れ', 5);
    rt.unmark('riverTurn');
    // 11/29 01:50 UTC クラウド 雑賀の持ち主（中学生 bot 0125-3 の281秒★★「中央の口を戻る」に着いて六秒なにも起きない）：
    //   高岸の下（-31,±3）で太鼓を聞くと、印は二〜四m 先の西の口 (-30,0) を指し、着いた途端に東の口へ跳んで、着いても何も起きなかった。
    //   西の口の五m 内なら初めから東の口を指す（川筋はそのまま口を通る）
    if (rt.player.u.pos.x <= -8) rt.marker('riverTurn', () => {
      const pp = rt.player.u.pos;
      return pp.x < -22 && Math.abs(pp.z) > 2 && Math.hypot(pp.x - WEST_MOUTH.x, pp.z - WEST_MOUTH.z) > 5 ? WEST_MOUTH : EAST_MOUTH;
    },
    '中央の口を戻る');
    // 11/5 fixc1732（一7・九4）：全部の組を東岸の旗の一点へ戻すと、竹束の前で団子になり本人の方を向いた。
    //   堀の旗本は竹束の後ろ、杭の組は川上・川下へ間を空けて並べ、川（西）を向かせる。
    // 11/18 K358 クラウド kaito2（一枚表 ③：退きの段の写真で本人が野に一人）：先手の組がすぐ東岸の奥へ下がり、川から戻る本人の周りが空になった。
    //   初めの25秒は杭の組が中央の口の東（川べり）で間を空けて並び、退く本人を受け止めてから竹束の後ろへ下がる
    const back = () => {
      if (F.step > 4 || F.ending || rt.over) return;   // 竹束の段（4）に入っていても川べりに残さず下げる
      withdrawGroup(rt, F.hori, { x: BACK.x + 7, z: 0 });
      let wi = 0;
      for (const g of F.workParties) if (g !== F.hori) {
        const k = wi++;
        withdrawGroup(rt, g, { x: BACK.x - 1 + (k >> 1) * 3, z: (k % 2 ? -1 : 1) * (9 + (k >> 1) * 6) });
      }
    };
    { let wi = 0;
      for (const g of F.workParties) if (g !== F.hori) { const k = wi++; withdrawGroup(rt, g, { x: EAST_MOUTH.x + 4 + (k >> 1) * 2, z: EAST_MOUTH.z + (k % 2 ? -1 : 1) * (5 + (k >> 1) * 4) }); }
      withdrawGroup(rt, F.hori, { x: BACK.x + 7, z: 0 });
      rt.after(25, back); }
    battleEvent(rt, EVENT_RETREAT, SHORE, F.hori, 0, true, '先手が引く。川の道を戻れ');
    // 11/18 クラウド kaito2（一枚表③ △：退く段の200秒で本人の近くに追う敵がいず絵が薄い）：柵を守る雑賀衆が攻めの下知で川を渡って追って出て、
    //   退く先手と川を挟んで当たる。四十五秒で柵へ戻る（兵は足さない・組頭も同じ組のまま）
    { const R = F.reserve;
      if (R && F.reserveK) { Object.assign(R, F.reserveK); F.reserveK = null; }
      if (R && !R.routed && R.count && R.anchor) {
        const k0 = { guard: R.guard, fixed: R.fixed, order: R.order, aggro: R.aggro };
        R.guard = false; R.fixed = false; R.order = 'attack'; R.aggro = 14;
        rt.after(45, () => { if (R.routed || !R.anchor) return; Object.assign(R, k0); R.order = 'hold'; });
        // 12/26 22:50 UTC クラウド 雑賀の持ち主（22:00 の【未】段3 の追手の出所：攻めの下知でも柵を守る雑賀衆は二百二十m の竹矢来（x−44）に
        //   前の列が当たって止まり、退く本人を一人も追えなかった。柵は口を抜かない決まり（城攻めにしない））：柵の内の兵を八人まで、その兵の所も行き先も
        //   画面に映らない時だけ、柵の外の高岸の上（x−41〜−39・本人の z の辺り）へ移す（裏の木戸から出た見立て）。四十五秒の後の守りの下知では、
        //   柵の外に残った者を映らない時に柵の内へ戻す。兵の数・強さ・刻は同じ。映る所では動かさない（消える兵・湧く兵を作らない）
        if (K1226TK) {
          const wet = (x, z) => (rt.world?.inWaterAt && rt.world.inWaterAt(x, z)) || rt.world?.walkable?.(x, z) === false;
          const tick = () => {
            if (rt.over || R.routed || !R.count) return;
            const att = R.order === 'attack' && F.step <= 4 && !F.ending;
            const P = rt.player.u.pos;
            let out = 0;
            for (const u of R.units) if (u.alive && !u.gone && u.pos.x > BANK) out++;
            if (!att && !out) return;
            let moved = 0;
            for (const u of R.units) {
              if (moved >= 2 || !u.alive || u.gone || u.isPlayer || u.isOfficer || u.officerGuard || u.type === 'busho' || u.atk) continue;
              const west = u.pos.x < BANK - 0.5;
              if (att ? (!west || out >= 8) : west) continue;
              const tx = att ? BANK + 3 + Math.random() * 2 : R.anchor.x + 2 + Math.random() * 3;
              const tz = att ? Math.max(-26, Math.min(26, P.z + (Math.random() - 0.5) * 16)) : Math.max(-100, Math.min(100, u.pos.z));
              if (wet(tx, tz) || seenSpot(rt, u.pos.x, u.pos.z, 2) || seenSpot(rt, tx, tz, 3)) continue;
              u.pos.x = tx; u.pos.z = tz; u.pos.y = rt.world.heightAt(tx, tz); u.mesh?.position.copy(u.pos);
              u._cpx = tx; u._cpz = tz; u.moveTo = null; u.target = null; u.watch = null; u.settled = false; u.aiT = 0; u.warpedOnce = true;
              moved++; if (att) out++; else out--;
              F.tkMoved = (F.tkMoved || 0) + (att ? 1 : -1);
            }
            rt.after(1, tick);
          };
          rt.after(1, tick);
        }
      } }
    F.teppo.holdFire = false;
    // 12/19 12:50 UTC クラウド 雑賀の持ち主（10:40 の [未]・act bot 1035 の257秒★★ 退きの段で西岸に残った本人が倒れた。受けた傷の六割が
    //   「西岸の鉄砲の小組」の十五m の撃ち＝186。この組だけ本人への倍が無く、孫一の手・柵の雑賀衆は 0.6）：
    //   退き太鼓から本人が川の中ほど（x -8）を東へ越えるまで、西岸の鉄砲の小組の本人への弾だけ四割五分に。兵の数・撃つ間・味方への強さは同じ。
    // 12/20 02:20 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 0211 の345秒★★ 退きの段で倒れた。最後の傷の 314〜345秒は「鈴木の後備え 北 一」の足軽に
    //   背と横から囲まれた（足軽 143）：退きの段で西にいる間は、鈴木の後備えの本人への刃も同じ四割五分に（?k1220ss=0 で前）。
    { const posts = (F.gunPosts || []).filter((g) => g && g.dmgMultPlayer == null);
      if (!/[?&]k1220ss=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) if (g && g.dmgMultPlayer == null && /^鈴木の後備え/.test(g.name || '')) posts.push(g);
      for (const g of posts) g.dmgMultPlayer = 0.45;
      const back = () => {
        // 12/20 05:00 UTC 同じ持ち主（描かずの跡 _saika_stepkills act・渡河の段の直しの後：退きの段 364秒、川の中ほどを越えた (-6,-2) で
        //   十五m 内に西岸の鉄砲十二人を背にしたまま倒れた＝x -8 で四割五分を外すと、まだ川の中で背を撃たれる）：外すのは東岸へ上がった x 2 から（?k1220ss2=0 で前）
        if (rt.over || F.ending || F.step > 3 || rt.player.u.pos.x > (/[?&]k1220ss2=0/.test(globalThis.location?.search || '') ? -8 : 2)) { for (const g of posts) g.dmgMultPlayer = null; return; }
        rt.after(1, back);
      };
      rt.after(1, back); }
    // 東岸の寄せは敵の切れ目に合わせて動く。遠い待機点へ戻す下知を重ねない。
  },
  regroup(rt) {
    const F = rt.flags;
    rt.unmark('riverTurn');
    F.coverWorkT = 0;
    for (const g of F.gunPosts) g.dmgMult = 1;
    phase(rt, 4, 'regroup', SAIKA_LINE[2], COVER, '竹束の陰で列を整える所');
    bankSignal(rt, 'saika_tomare', '合図：間を空けた鉦二つ。止まれ');
    rt.objProgress('main', '竹束の陰で止まり、出た札を六秒押し続けよ');
    const marker = rt.markers.find((m) => m.id === 'goal');
    if (marker) marker.guideAlways = true;
    moveGroup(F.teppo, { x: 10, z: 0 }, WEST);
    // 11/8 critic60（九4・一5）：④で本人の周りに百人ほどが団子になって押し合った。自分の組は竹束の後ろに横一列の槍の備で西を向いて留まる
    // 複数の組を同じ持ち場へ重ねず、竹束の後ろで段を分ける。
    let squadRow = 0;
    for (const g of rt.squadGroups || []) if (g.count && !g.routed) {
      // 以前の集合・使番・狙いを残すと、整列直後に追従や古い下知へ戻ってしまう。
      g.pending = null; g._gather = false; g.focus = null; g.onArrive = null;
      g.order = 'hold'; g.anchor = { x: COVER.x + 4 + squadRow++ * 5, z: COVER.z };
      g.holdAgainstHelp = true;   // 本人が打たれても救援の追撃で竹束の備えを崩さない。
      g.facing = WEST; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10); g.seekRange = 8;
    }
    rt.say('堀秀政', '鉦が二度鳴ったら止まれ。竹束の陰で列を組め', 5);
    rt.after(5, () => { if (F.step === 4 && !F.ending) rt.say('組頭', '列を組む味方を守れ！　敵は槍で払え！', 5); });
    // 作業半径だけでは束の敵側にも届く。端を回って東の陰へ入った時だけ札を出す。
    rt.addInteract('cover', () => coverApproach(rt.player.u.pos) ? null : COVER, '列を整える', () => {
      if (coverApproach(rt.player.u.pos) || Math.hypot(rt.player.u.pos.x - COVER.x, rt.player.u.pos.z - COVER.z) >= 4) return;
      // 12/27 06:00 UTC 同じ持ち主（K1227UP の続き：寄せが竹束の十m 内へ来ても、押し終えれば列が整い段が済んだ＝本人の討0 のまま）：
      //   本人の十m 内に東岸へ渡った刃の敵がいる間は押し終えても整わず、組頭が「先に払え」（払えばもう一度押す・?k1227up=0 で前）
      //   先に放った川上の先駆け（五人）が三人より多く残って本人の五十m 内へ来ている間も同じ（三人討つか崩せば整う・本人の命が三割五分を割れば縛らない）
      const up = K1227UP && rt.player.u.hp >= rt.player.u.maxHp * 0.35 && F.flanks.find((g) => g.k1227up5 && !g.routed && g.count > 2 &&
        g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 50));
      if (up || K1227UP && rt.army.nearestEnemy(rt.player.u, 10, (u) => bankReady(u) && !u.noTarget && !u.isStruct && u.type !== 'gun' && u.type !== 'bow' && u.pos.x > -6)) {
        if (rt.t - (F.upSaidT ?? -99) > 8) { F.upSaidT = rt.t; rt.say('組頭', up ? '川上から雑賀の槍が来る！　先に払え、列はそれからじゃ' : '敵が寄せて来た！　先に払え、列はそれからじゃ', 4); }
        return;
      }
      F.setCover(true);
    }, { r: 4, hold: 6, prio: 20 });   // 馬上でも竹束の脇から届く広さ
    F.setCover = (byPlayer) => {
      if (F.ending || rt.over || !rt.player.u.alive || F.step !== 4 || F.cover) return;
      // 据えた束は動かさない。見回る槍の組に追わせると、人の手なしに滑ってしまう。
      moveGroup(F.teppo, { x: 10, z: 0 }, WEST); F.teppo.holdFire = false; F.teppo.facing = WEST;
      F.cover = true; rt.uninteract('cover');
      rt.award((t) => t.side.push('東岸の守りを固めた'), '東岸の守りを固めた');
      // 守りを確かめた手柄で、既存の後陣の槍を鉄砲衆の後ろへ回す。
      if (!F.escorts.includes(F.honjin.guard)) {
        F.escorts.push(F.honjin.guard); patrolBank(F.honjin.guard, 20, 22);
      }
      if (!byPlayer) rt.say('組頭', '列が整いました！', 3);
      rt.say('堀秀政', '後陣の槍隊、前へ！　鉄砲衆を守れ', 5);
    };
  },
  hold(rt) {
    const F = rt.flags;
    rt.uninteract('cover');
    // 11/28 16:50 UTC クラウド 雑賀の持ち主（act bot 1642 の描かずの通し 351〜455秒）：堤の鉄砲陣・物見の間も goal 印（矢印の行き先）が
    //   後ろの「竹束の陰」(9,3) に残り、▼（missionPin）は川下の堤を指していた。堤・物見の間は goal 印も▼と同じ点・同じ名にする（和議の段と同じ手）
    const pin5 = () => (rt.phase === 'tsutsumi' || rt.phase === 'mono') && F.step === 5 && F.saikaPin?.step === 5 ? F.saikaPin : null;
    phase(rt, 5, 'hold', SAIKA_LINE[3], () => pin5() || COVER, () => pin5()?.label || '竹束の陰');
    rt.banner('川を挟んでにらみ合い', '川上・川下から雑賀衆が寄せる');
    // 11/6 fixc1753（一5・九4）：味方の隊も竹束の列へ並び、川上・川下へ槍を向ける（団子にしない）。
    for (let i = 0; i < F.escorts.length; i++) {
      const g = F.escorts[i];
      // 援護の組が増えても、同じ二か所へ重ねず川上・川下に段を分ける。
      const row = Math.floor(i / 2);
      moveGroup(g, { x: COVER.x + 3, z: (i % 2 ? -1 : 1) * (14 + row * 8) }, i % 2 ? Math.PI : 0, rt);
    }
    // kaito 10/31：待っていた二組は時をずらさず、川上・川下から同時に寄せる。
    F.flanks[2].bankReleaseAt = rt.t + 1;
    F.flanks[3].bankReleaseAt = rt.t + 1;
    F.lastRaidAt = rt.t + 20;
    rt.after(4, () => { if (F.step === 5 && !F.ending) rt.say('見張り', '川上と川下から雑賀の槍が来るぞ！', 4); });
    rt.after(60, () => {
      if (F.step === 5 && !F.ending) rt.say('佐久間勢の組頭', '川を越えるな。東岸で堀の先手を支えよ', 5);
    });

    rt.after(76, () => {
      if (F.step !== 5) return;
      report(rt, '稲葉父子、氏家左京亮、飯沼勘平が紀の川の渡り口を守っております');
    });
  },
  update(rt, dt) {
    // 11/28 07:40 UTC クラウド 雑賀の持ち主（K564）：記憶4GB の携帯（?mem=4・予算205）の描かずの数えで 30秒 285・60秒 278・300秒 229 と予算を越えた。
    //   天王寺砦と同じ手：三秒ごとに、本人とカメラから百m 外・持ち場で待つ・斬り合っていない組の名の無い徒の兵を、遠い組から外す（一組六人・三百m 外は四人まで残す。記憶3GB は三人・四人）。
    //   まだ越える時は百五十m 外へ逃げ去った組の名の無い兵を外す。名のある将・旗持ち・馬・本人の組・前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り
    // 11/29 18:55 UTC stall_kick 係（K659）：記憶の量を返さない iPhone の WebView（MEM_BUDGET.real が空）ではこの手が働かず、iPhone の見なし（874×402・描かず）で
    //   15〜300秒ずっと 257〜292人（上限 250 越え）だった。山中城と同じく、空の時は def.realCap と同じ 250 を上限にする（予算のある端末は今まで通り）
    saikaMemCap(rt, dt);
    // 11/18 22:25 UTC クラウド 雑賀の持ち主（act bot 22:18「22人を無傷・歯ごたえがない」）：雑賀衆の侍・組頭は本人の軽い突きでは振りを止めない
    //   （太田城・千石堀・根白坂・八王子と同じ共通の u.poiseVsP。兵の数と強さは変えない）。一秒に一度、途中で出る組にも付ける
    if (rt.t >= (rt.flags._poiseAt || 0)) {
      rt.flags._poiseAt = rt.t + 1;
      const myTeam = rt.player.u.team;
      for (let _k5 = 0, _a5 = rt.army.groups, g; _k5 < _a5.length && ((g = _a5[_k5]), true); _k5++) if (g.team !== myTeam && !g.civ) for (let _k6 = 0, _a6 = g.units || [], u; _k6 < _a6.length && ((u = _a6[_k6]), true); _k6++) if (!u.poiseVsP && (u.type === 'samurai' || u.type === 'busho' || u.type === 'ashigaru')) u.poiseVsP = true;
    }
    // 11/21 11:40 UTC クラウド 雑賀の持ち主（K582・携帯の act bot 1118 の★★）：渡河の段の346秒、本人が西岸へ渡った後で
    //   自分の組17人が「ついて来い」のまま東岸 (15,-8) に一点に重なって二十秒動かなかった（行き先は皆四m 先・持ち場は別々＝押し合いで止まる）。
    //   段2〜5 の間、三秒に一度、六秒で一m も進まず本人から二十四歩より遠い画面の外の者を、本人の来た道の十六歩後ろへ寄せて駆け寄らせる（和議の段の escortPull と同じ手）
    { const F = rt.flags, P = rt.player;
    // 11/21 12:50 UTC 同じ持ち主（携帯の act bot 1221 の66秒・1230-2 の291秒の★★「隊が一点に重なる」19人）：描かずの携帯の見なし（UA=iphone）で、
    //   組の遠い六人（qualityAbstract）が始めの後陣の陣幕の内 (64.6,-5.3) に詰まり、本人の四十六m 後ろで一点に重なったまま杭の段を過ごした
    //   （遠い兵は陣幕の口（南）へ回らない）。寄せる段を杭の段（段0〜1）にも広げる
      // 12/05 17:55 UTC クラウド 雑賀の持ち主（携帯の中学生 bot 1738 の471秒★★「土橋の手 柵の南 二」6人（遠くの軽い動きの兵）が和議の段で構えのまま (-57,30) に重なる）：
      //   下の柵の後ろの雑賀の塊の重なり直しが④まで（step<=5）しか回らず、和議（step 6）で重なりを解かなかった。重なり直しは和議の間も回す（自分の組の寄せは今まで通り④まで。和議は escortPull が受け持つ）
      if (F.step <= 6 && P.u.alive && !F.ending && rt.t >= (F._sqPullAt || 0)) {
    //   攻めの下知（bot の号令）の間も、遠く画面の外で止まった者は同じく寄せる
        F._sqPullAt = rt.t + 3;
        const W = rt.world, p = P.u.pos, ph = P.travelH ?? P.u.heading, bx = p.x - Math.sin(ph) * 16, bz = p.z - Math.cos(ph) * 16;
        let n = 0;
        for (const g of F.step <= 5 ? rt.squadGroups || [] : []) if ((g.order === 'follow' || g.order === 'attack') && g.count && !g.routed) for (let _k7 = 0, _a7 = g.units, u; _k7 < _a7.length && ((u = _a7[_k7]), true); _k7++) {
          if (!u.alive || u.gone || u.isPlayer || u.mounted) continue;
          const S = u._sqStill || (u._sqStill = { x: u.pos.x, z: u.pos.z, t: rt.t });
          // 陣幕の内で幕に沿って横へ滑る者は一m より動くので、本人が幕の外なら幕の内にいる事を止まったと見なす（同じ 1221 の確かめ：一人が幕の西の縁 (64.6,1〜4) を行き来）
          const caged = inRearCamp(u.pos) && !inRearCamp(p);
          if (!caged && Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 1) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; continue; }
          if (rt.t - S.t < 6 || u.downed || u.woundOut || u.rearWound || u.fleeing || u.target || u.atk || u.offscreen === false) continue;
          if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 24) continue;
          const tx = bx + (n % 3 - 1) * 1.6, tz = bz + (n / 3 | 0) * 1.6; n++;
          if (!W.walkable(tx, tz)) continue;
          u.pos.x = tx; u.pos.z = tz; u.pos.y = W.heightAt(tx, tz); u._cpx = undefined; u.warpedOnce = true;
          u.moveTo = null; u._slopeX = u._slopeZ = 0; u._slopeSide = 0; u.aiT = 0; u._sqBest = undefined;
          S.x = tx; S.z = tz; S.t = rt.t;
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
        // 11/21 12:00 UTC 同じ持ち主（携帯の act bot 1130・1144 の★★「土橋の後備え 南 一／二」6人（絵の兵5）が号令 move のまま (-92,40) に重なる）：
        //   柵の後ろ（x −47 より西）の雑賀の塊が、歩けの下知のまま十秒で一m も進まず本人から六十m より遠い時は、今いる所で構えに戻す（行き先の消えた歩けの直し＝fujinAdvance と同じ形）
        //   11/28 05:30 UTC 同じ持ち主（携帯の act bot 0520 の126秒★★「鈴木孫一の手 柵の北 二」6人が歩けのまま行き先無しで (-76,-37) に重なる）：行き先の消えた組も同じく構えに戻す
        for (let _k8 = 0, _a8 = rt.army.groups, g; _k8 < _a8.length && ((g = _a8[_k8]), true); _k8++) {
          //   11/28 11:55 UTC 同じ持ち主（携帯の act bot 1122 の271秒★★「土橋の後備え 南 二」6人が構え（hold）のまま (-99,45) に重なる）：構えの組も、画面の外で重なった兵を持ち場へ置き直す
          const holdG = g.order === 'hold';
          if (g.team !== 1 || (g.order !== 'move' && !holdG) || g.routed || !g.count || g.isPlayerSquad) continue;
          const c = g.center(), M = g._saikaMv || (g._saikaMv = { x: c.x, z: c.z, t: rt.t });
          // 12/19 03:40 UTC クラウド 雑賀の持ち主（携帯 act bot 0316 の582秒★★「鈴木の後備え 北 一」19人が move のまま (-85,-19) に重なる・遠くの軽い動きの兵18）：
          //   描かずの跡（tools/_saika_sbprobe.mjs）で、和議の段の537秒に湧いた塊（布陣の表 saS3）が湧いた一点から十九人の0.5m 内の重なり41組のまま歩き、
          //   十秒の止まりの見張りが効くまで二十秒余り重なっていた（遠くの軽い動きの兵は自分で散らない）。柵の後ろの組で、0.5m 内の重なりが人数の半分を越え、
          //   本人から百m より遠いか画面の外の者は、湧いた時から持ち場の並び（slotPos）へ置く（数・強さ・行き先は同じ）
          if (c.x <= -47 && rt.t - (g._saikaSpT || -9) >= 3) {
            g._saikaSpT = rt.t;
            const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted && u.qualityAbstract && !u.atk && u.slot != null), W = rt.world;
            let close = 0;
            for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
            if (al.length >= 4 && close * 2 > al.length) for (const u of al) {
              if (u.offscreen === false && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 100) continue;
              const q = g.slotPos(u.slot, g.units.length);
              if (!q || !W.walkable(q.x, q.z)) continue;
              u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
              if (u.mesh) u.mesh.position.copy(u.pos);
            }
          }
          // 12/19 17:30 UTC クラウド 雑賀の持ち主（携帯 中学生 bot 1436 の441秒★「土橋の後備え 南 二」19人が和議の段で (-58,31) に一点に重なり止まる）：
          //   上の置き直しは画面の外か百m より遠い遠くの軽い兵だけで、本人から百m 内の画面の内の塊（近くの重い兵を含む）は誰も解かなかった。
          //   柵の後ろの組で、0.5m 内の重なりが人数の半分を越えたまま四秒続けば、斬り合う者を除き真ん中から渦の形に一人三m までずらす（有岡の後備えと同じ手）。
          //   歩けのまま行き先の六m 内で重なった組は、その場の構えにして同じ一点へ戻らせない（数・強さ・持ち場は同じ・?k1219sq=0 で前）
          if (SQSPIRAL && c.x <= -47) {
            const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted && !u.fleeing && !u.downed && !u.woundOut);
            let close = 0;
            for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
            if (al.length < 5 || close <= al.length * 0.5) g._saikaSqSt = null;
            else if (!g._saikaSqSt) g._saikaSqSt = rt.t;
            else if (rt.t - g._saikaSqSt >= 4) {
              g._saikaSqSt = null;
              let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
              if (!holdG) { const d = g.dest; if (!d || Math.hypot(d.x - cx, d.z - cz) < 6) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; } }
              const W = rt.world;
              al.forEach((u, i) => {
                if (u.atk) return;
                const r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4, q = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r };
                if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 3 || !W.walkable(q.x, q.z) || rt.army.wallBetween?.({ x: cx, y: u.pos.y, z: cz }, u.team, q)) return;
                u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0;
                if (u.mesh) u.mesh.position.copy(u.pos);
              });
            }
          }
          // 12/05 21:50 UTC 同じ持ち主（本物らしさ・描かずの数え）：250秒「土橋の手 柵の南 一」5人（遠くの軽い動きの兵）が西の外れから持ち場 (-68,37) へ
          //   弥勒寺山の切岸（急さ 1.59＝五十度越え）をまっすぐよじ登って越えていた（遠くの兵は道を探さない）。山の輪の内で歩けの組は、
          //   皆が本人から百m より遠いか画面の外なら、山を回り込んだと見て持ち場の並びへ置く（数・強さ・持ち場は同じ）
          if (!holdG && g.dest && mirokuD(c.x, c.z) < MIROKU.r && mirokuD(g.dest.x, g.dest.z) > MIROKU.r) {
            const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted), W = rt.world;
            if (al.length && al.every((u) => u.qualityAbstract && (u.offscreen !== false || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 100))) {
              const d = { x: g.dest.x, z: g.dest.z };
              g.order = 'hold'; g.anchor = d; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
              for (const u of al) {
                const q = u.slot != null ? g.slotPos(u.slot, g.units.length) : null;
                if (!q || !W.walkable(q.x, q.z)) continue;
                u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
                if (u.mesh) u.mesh.position.copy(u.pos);
              }
              M.x = d.x; M.z = d.z; M.t = rt.t;
              continue;
            }
          }
          //   11/28 06:40 UTC 同じ持ち主（携帯の act bot 0631 の126秒★★ 同じ「柵の北 二」が move のまま重なる）：一m 動けば数え直していたので、
          //   押し合いで少しずつずれる組を見逃した（bot は二十秒で一・五m 内を止まりと見る）。十秒ごとに三m 進んだかで見て、止まりなら
          //   構えに戻し、画面の外で重なった兵（遠くの軽い動きの兵は自分で散らない）を持ち場へ置き直す
          if (rt.t - M.t < 10) continue;
          const moved = Math.hypot(c.x - M.x, c.z - M.z); M.x = c.x; M.z = c.z; M.t = rt.t;
          // 遠くの簡略動作の兵だけの構えは、本人から三十五歩以上離れれば重なりを解く。
          const abstractHold = holdG && g.units.some((u) => u.alive && u.qualityAbstract);
          if ((!holdG && moved >= 3) || c.x > -47 || Math.hypot(c.x - p.x, c.z - p.z) < (abstractHold ? 35 : 60)) continue;
          // 11/28 14:45 UTC 同じ持ち主（携帯の act bot 1435-2 の241秒★★「土橋の後備え 南 一」5人が構えのまま (-93,42) に重なる・atk0）：
          //   構えの見張りの兵は遠い敵を狙い（target）に持ったままのことがあり、斬り合っていなくても置き直しを外していた → 狙いが六m 内の者だけを斬り合いと見る
          if (g.units.some((u) => u.alive && (u.atk || (u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6))))) continue;
          // 11/29 09:50 UTC 同じ持ち主（携帯の act bot 0924 の131秒★★「土橋の手 柵の南 一」5人が構えのまま (-124,63) に重なる）：描かずの跡（tools/_saika_dobashi.mjs）で、
          //   柵の南の土橋の四組は西の外れ (-136,57) に出て持ち場 (-68,34)・(-96,34) へ「歩け」を受けるが、遠くの軽い動きの兵は歩かず、十秒の止まりの見張りが
          //   今いる外れで構えにしていた（持ち場の六十m 西で重なったまま終わりまで）。行き先が八m より先なら、持ち場で構えにし、遠い兵をその持ち場へ置く
          const toDest = !holdG && g.dest && Math.hypot(g.dest.x - c.x, g.dest.z - c.z) > 8 ? { x: g.dest.x, z: g.dest.z } : null;
          if (!holdG) { g.order = 'hold'; g.anchor = toDest || { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
          const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted), W = rt.world;
          for (const u of al) {
            if (toDest && u.slot != null && !(u.offscreen === false && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 100)) {
              const q = g.slotPos(u.slot, g.units.length);
              if (q && W.walkable(q.x, q.z)) { u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos); continue; }
            }
            // 11/28 22:55 UTC 同じ持ち主（携帯の act bot 2219 の286秒★★「土橋の後備え 南 一」5人（遠くの軽い動きの兵5）が構えのまま持ち場の四十m 西 (-124,63) に重なる）：
            //   本人が西を向くと百二十m 先でも画面の内（offscreen=false）になり、置き直しを外していた。本人から百m より遠い者は画面の内でも置き直す（携帯の画面では豆粒の遠さ）
            if ((u.offscreen === false && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 100) || (!u.qualityAbstract && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 60) || u.slot == null || !al.some((v) => v !== u && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.5)) continue;
            const q = g.slotPos(u.slot, g.units.length);
            if (!q || !W.walkable(q.x, q.z)) continue;
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
            if (u.mesh) u.mesh.position.copy(u.pos);
          }
        }
        // 12/19 19:50 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 1918 の376秒★★「羽柴の手 川上の寄り 一」20人（遠くの軽い動きの兵19）が move のまま後陣の陣幕の西の縁 (63,3) に重なる・散らし17秒前）：
        //   共通の散らし（depth_reserve.js holdUnstack）の渦の席が陣幕の当たりの内に落ちて置けず、遠くの軽い兵は自分で幕を回らない。東岸の味方の左右の備（本人の組でない）が
        //   陣幕の外の箱（x 61〜83・z −9〜9）で0.5m 内の重なりが人数の半分を越えたまま六秒続けば、幕の西五m (59, z) に渦の形で置き、行き先が十四m 内ならそこで構えにする
        //   （画面の内で本人から六十m 内の者は動かさない・数・強さは同じ・?k1219rc=0 で前）
        //   19:55 同じ持ち主（中学生 bot 1938-2 の728秒★★「佐久間の手 後陣の北 一」14人が和議の段 move・行き先無で幕の東 (85,-3) に重なる・散らし15秒前）：箱を x 56〜88・z −12〜12 に広げ、幕の東の組は幕の東 (87, z) に置く。建物の当たりの内には置かない
        if (K1219RC) for (let _k9 = 0, _a9 = rt.army.groups, g; _k9 < _a9.length && ((g = _a9[_k9]), true); _k9++) {
          if (g.team !== P.u.team || g.isPlayerSquad || g.routed || !g.count || (g.order !== 'move' && g.order !== 'hold')) { if (g) g._saikaRcT = null; continue; }
          const c = g.center(); if (!c || Math.abs(c.x - 72) > 16 || Math.abs(c.z) > 12) { g._saikaRcT = null; continue; }
          const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted && !u.fleeing && !u.downed && !u.woundOut);
          let close = 0;
          for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
          if (al.length < 5 || close <= al.length * 0.5 || al.some((u) => u.atk)) { g._saikaRcT = null; continue; }
          if (g._saikaRcT == null) { g._saikaRcT = rt.t; continue; }
          if (rt.t - g._saikaRcT < 6) continue;
          g._saikaRcT = null;
          const ox = c.x < 72 ? 59 : 87, oz = Math.max(-10, Math.min(10, c.z));
          if (g.order === 'move' && (!g.dest || Math.hypot(g.dest.x - c.x, g.dest.z - c.z) < 14)) { g.order = 'hold'; g.anchor = { x: ox, z: oz }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
          else if (g.order === 'hold' && g.anchor && Math.hypot(g.anchor.x - c.x, g.anchor.z - c.z) < 14) { g.anchor.x = ox; g.anchor.z = oz; }
          al.forEach((u, i) => {
            const r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4, q = { x: ox + Math.cos(a) * r, z: oz + Math.sin(a) * r };
            if (!W.walkable(q.x, q.z) || inRearCamp(q) || rt.army.solidBlocked?.(u, q.x, q.z)) return;
            // 本人の見える所（和議の段は本人が後陣にいる）では置かず、軽い兵は共通の寄せ（一・五秒ごとに2.5m）で、本物の兵は歩いて渦の席へ
            if (u.offscreen === false && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 60) { if (u.qualityAbstract) (rt._ugL || (rt._ugL = [])).push({ u, x: q.x, z: q.z, t: rt.t + 12 }); else { u.moveTo = q; u.aiT = 3; } return; }
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u._farWant = null; u._farPin = null; u.aiT = 0; u.warpedOnce = true;
            if (u.mesh) u.mesh.position.copy(u.pos);
          });
        }
      }
    }
    // 11/21 06:30 UTC クラウド 雑賀の持ち主（K564・K582 の関所）：act bot 06:19 の足跡で、道の始めの行軍の列（飾りの味方十八人・march_open.js）が
    //   211秒から終わりまで「攻め」の下知のまま (-2,-16) で動かず立ち続けた（noAI の人形・携帯の生きた兵の数を十八人ふさぐ）。
    //   関ヶ原と同じ手：列の誰もが本人の七十m の外なら外す。そばで敵が十五m 内へ来たら、ふつうの味方の備として戦わせる
    { const F = rt.flags, mg = F.marchG;
      if (mg && !F._mgOff && rt.t > 60 && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const p = rt.player.u.pos, us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
        else if (!F._mgWake) {
          const c = mg.center?.();
          // 11/21 13:55 雑賀の持ち主（携帯 act bot 1322-saika）：本人が七十m 内に居続けると、杭の段の181〜331秒に列が (2,-7) で「攻め」の下知のまま立ち続けた。
          //   行軍の段が済んだ（百八十秒の後）なら、敵が寄らなくても、その場で構えるふつうの味方の備にする
          // 11/29 02:40 UTC 同じ持ち主（携帯の歴史好き bot 0222 の175秒★★「行軍の列[attack]18」が杭の段で棒立ち）：march_open.js の行軍は九十秒で道を終える。
          //   百八十秒まで待たず、道を終えた（path でない）九十五秒の後に構えの備にする
          // 行軍中に攻めの下知へ変わると、行軍用の判断が止まり、九十五秒まで敵を前に立ち尽くす。
          if (c && (mg.order === 'attack' || rt.t > 180 || (rt.t > 95 && (mg._marchDone || mg.order !== 'path')) || rt.army.units.some((u) => u.alive && u.team !== mg.team && !u.isStruct && !u.fleeing && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 15))) {
            F._mgWake = true;
            // 行軍の列のまま残った頭と崩れない設定も戻す。敵を前に「攻め」で止まり続けないよう、以後は普通の備として動く。
            mg._marchDone = true; mg.marchDeco = false; mg.noAI = false; mg.ai = true; mg.noRout = false;
            mg.fixed = false; mg.aggro = 9; delete mg.seekRange; mg.noRing = false; mg.arriveNoncombat = false; mg.order = 'hold'; mg.formation = 'yari';
            // 行軍中の攻め先を引き継ぐと、構えに戻した直後に遠い敵へ攻め続けて止まる。
            mg.focus = null; mg.pending = null; mg.dest = null; mg.path = null; mg._gather = false;
            mg.anchor.x = c.x; mg.anchor.z = c.z;
            for (const u of us) { u.noTarget = false; u.target = null; u.moveTo = null; u.aiT = 0; }
          }
        }
      } }
    // 11/19 03:40 UTC クラウド 雑賀の持ち主（act bot 03:20「16人斬って受けた傷0」）：雑賀の地侍の足軽も、本人の軽い突き一つでは振りを止めない（上の poiseVsP を足軽へも）。
    //   刃の軽さも全戦の決まり（K360⑦ 本人を軽くするのは八割まで）へ＝cutFloor 0.6→0.8。数と強さは変えない
    // 11/18 07:50 UTC クラウド 雑賀の持ち主（描かずの足跡：渡河で崩れた堀秀政の先手の二人が、東へ逃げる向きのまま
    //   東岸の竹束（x 7・z ±4）の西の面 (6.3,0) に押し付き、④⑤の140秒そこで足踏みしていた）：束の前に来た逃げる兵は束の端を回して東へ抜けさせる。
    if (rt.flags.bankTabas && rt.t >= (rt.flags._tabaFleeAt || 0)) {
      rt.flags._tabaFleeAt = rt.t + 0.5;
      rt.army.forNear?.(5, 0, 7, (u) => {
        if (!u.alive || !u.fleeing || u.fleePath || u.isPlayer || u.pos.x < 2 || u.pos.x > 7.4 || Math.abs(u.pos.z) > 5.5) return;
        const s = u.pos.z < 0 ? -1 : 1, fx = (u.moraleFleeDir || u.group?.fleeDir)?.x ?? 1;
        if (fx <= 0) return;   // 西へ逃げる兵（雑賀衆）は束の手前で向きが違う
        u.fleePath = [[4, s * 7], [11, s * 7], [60, s * 10]]; u.fleePathIdx = 0; u._saikaFlee = true;
      });
      // 11/21 19:30 UTC クラウド 雑賀の持ち主（携帯の act bot 1919-saika の★「羽柴の手 川上の寄り 一」の二人が号令 move・行き先 (56,-5) のまま
      //   竹束の列の北の端の西 (6,-4) で20秒動かず）：東へ歩く味方が束の西の面で四秒止まったら、束の端の外（|z|≥5.5）へ滑らせてから東へ抜けさせる。
      rt.army.forNear?.(5, 0, 7, (u) => {
        if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.team !== rt.player.u.team || u.target || u.atk) return;
        if (u.pos.x < 3 || u.pos.x > 7.6 || Math.abs(u.pos.z) > 5.4) { u._tabaStill = null; return; }
        // 11/28 11:50 UTC 同じ持ち主（携帯の act bot 1117・1122・1132 の71〜86秒★「杭を外す先手の組」16人が move のまま (7,-6) で二十秒動かず＝一段目が189〜236秒に延びる元）：
        //   西の杭へ歩く組も束の東の面で止まるので、西へ歩く者（行き先 x≤1）も同じく束の端の外へ滑らせる
        const d = u.group?.dest; if (!d || (d.x < 9 && d.x > 1)) { u._tabaStill = null; return; }
        const S = u._tabaStill || (u._tabaStill = { x: u.pos.x, z: u.pos.z, t: rt.t });
        if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.5) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; return; }
        if (rt.t - S.t < 4) return;
        const s = u.pos.z < 0 ? -1 : 1, nz = s * Math.min(5.6, Math.abs(u.pos.z) + 0.45);
        if (!rt.world.walkable(u.pos.x, nz)) return;
        u.pos.z = nz; u.pos.y = rt.world.heightAt(u.pos.x, nz); u._cpx = undefined; u.aiT = 0;
        if (u.mesh) u.mesh.position.copy(u.pos);
      });
      // 11/28 12:40 UTC 同じ持ち主（携帯の act bot 0835・1220-3 で一段目が253〜292秒に延びた★＝『杭を外す先手の組』が (-15,-7)、
      //   『堀秀政の先手』が (-1,-13) で move のまま二十秒歩けない）：杭の段の間、川の中（x -22〜3）で五秒歩けない二組の兵は、
      //   進む向きの横へ半歩ずつ滑らせて詰まりを解く（竹束の端の滑らせと同じ型・前へ跳ばさないので杭も柵も抜けない）
      if (rt.flags.step === 1) for (const g of [rt.flags.workers, rt.flags.hori]) {
        if (!g || g.order !== 'move' || !g.dest) continue;
        for (let _k9 = 0, _a9 = g.units, u; _k9 < _a9.length && ((u = _a9[_k9]), true); _k9++) {
          if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.pos.x < -22 || u.pos.x > 3) { u._wkStill = null; continue; }
          const dx = g.dest.x - u.pos.x, dz = g.dest.z - u.pos.z, dd = Math.hypot(dx, dz);
          if (dd < 3) { u._wkStill = null; continue; }
          const S = u._wkStill || (u._wkStill = { x: u.pos.x, z: u.pos.z, t: rt.t, side: (u.id || 0) % 2 ? 1 : -1 });
          if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.5) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; continue; }
          if (rt.t - S.t < 5) continue;
          let moved = false;
          for (const side of [S.side, -S.side]) {
            const nx = u.pos.x + (-dz / dd) * side * 0.45 + dx / dd * 0.1, nz = u.pos.z + (dx / dd) * side * 0.45 + dz / dd * 0.1;
            if (!rt.world.walkable(nx, nz)) continue;
            u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u._cpx = undefined; u.aiT = 0;
            if (u.mesh) u.mesh.position.copy(u.pos);
            S.side = side; moved = true; break;
          }
          if (!moved) S.t = rt.t;
        }
      }
      // 同じ足跡：崩れて西へ逃げる雑賀衆が、登れない西の高岸の足（x -35）に押し付いて三分立ち続けた（z -86〜18 に五人）。
      //   岸の足に来た者は川沿いに川上・川下へ走り、岸の切れる ±140 から西へ抜ける（町の道と同じ所）。
      for (let _k10 = 0, _a10 = rt.army.units, u; _k10 < _a10.length && ((u = _a10[_k10]), true); _k10++) {
        if (u._saikaFlee && !u.fleeing) { u.fleePath = null; u._saikaFlee = false; }   // 立ち直った兵に古い退路を残さない
        if (!u.alive || u.gone || !u.fleeing || u.fleePath || u.team === rt.player.u.team || u.pos.x < -38 || u.pos.x > -31) continue;
        const s = u.pos.z < 0 ? -1 : 1;
        u.fleePath = [[-31, s * 140], [-40, s * 140], [-120, s * 140]]; u.fleePathIdx = 0; u._saikaFlee = true;
      }
      // 同じ足跡：東へ逃げる味方が後陣（x 72）の陣幕の西の面 (64,6)(60,-10) に押し付いて百五十秒立った。使者の道と同じ北回りで抜ける。
      for (let _k11 = 0, _a11 = rt.army.units, u; _k11 < _a11.length && ((u = _a11[_k11]), true); _k11++) {
        if (!u.alive || u.gone || !u.fleeing || u.fleePath || u.team !== rt.player.u.team || u.isPlayer || u.pos.x < 54 || u.pos.x > 71 || Math.abs(u.pos.z) > 22) continue;
        u.fleePath = [[56, -27], [86, -22], [120, -22]]; u.fleePathIdx = 0; u._saikaFlee = true;
      }
    }
    // 11/15 クラウドわ（K324・act bot 316〜396秒「東岸の織田鉄砲衆12人 号令 move・縦隊・(8,0) で重なり21組」）：
    //   竹束（x 7・z ±4）のすぐ東 (10,0) へ縦隊で寄せると、列の後ろの持ち場が竹束の西へ伸び、兵が束に当たって着かない。
    //   要が持ち場に着いたら縦隊を解き、竹束の東で西を向く二列の横隊に構えさせる。
    const TP = rt.flags.teppo;
    if (TP && !TP.routed && TP.order === 'move' && TP.dest && Math.abs(TP.dest.x - 10) < 0.5 && Math.abs(TP.dest.z) < 0.5 &&
        Math.hypot(TP.anchor.x - TP.dest.x, TP.anchor.z - TP.dest.z) < 0.5) {
      const f = TP.onArrive; TP.onArrive = null;
      TP.anchor.x = 10.5; TP.anchor.z = 0; TP.dest = null;
      if (f) f(TP);
      TP.order = 'hold'; TP.facing = WEST; TP.formation = 'line'; TP.width = 6;
    }
    // 12/05 15:50 UTC クラウド 雑賀の持ち主（act bot 携帯 1533 の211秒「東岸の織田鉄砲衆 ord=move 行き先無し」が (11,-16) で棒立ち）：
    //   move のまま行き先も道も無くなった時は、竹束の段より後なら竹束の東 (10,0) へ歩かせ直し、前なら今の所で構えさせる
    if (TP && !TP.routed && TP.count && TP.order === 'move' && !TP.dest && !TP.path?.length) {
      if ((rt.flags.step || 0) >= 4) moveGroup(TP, { x: 10, z: 0 }, WEST);
      else { const c = TP.center(); TP.anchor = { x: c.x, z: c.z }; TP.order = 'hold'; TP.facing = WEST; TP.formation = 'line'; }
    }
    // 12/05 20:05 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 1957 の386秒★★「佐久間の手 後陣の北 一」6人が号令 move のまま行き先無しで (91,27) に重なる・1933 の166秒「鈴木孫一の手 柵の北 二」も行き先無し）：
    //   どの組も move のまま行き先も道も無いのが四秒続いたら、今いる所で構えに戻す（本人の組・崩れた組は除く。兵の数・強さは同じ）
    if (rt.t >= (rt.flags.noDestChkAt || 0)) {
      rt.flags.noDestChkAt = rt.t + 1;
      for (let _k = 0, _a = rt.army.groups, g; _k < _a.length && ((g = _a[_k]), true); _k++) {
        if (g.order !== 'move' || g.dest || g.path?.length || g.routed || !g.count || g.isPlayerSquad || g === TP) { if (g._saikaNoDest) g._saikaNoDest = 0; continue; }
        if (!g._saikaNoDest) { g._saikaNoDest = rt.t; continue; }
        if (rt.t - g._saikaNoDest < 4) continue;
        const c = g.center();
        g._saikaNoDest = 0; g.anchor = { x: c.x, z: c.z }; g.order = 'hold'; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
        if (g.formation === 'column') g.formation = g.units.every((u) => u.type === 'gun' || u.type === 'bow') ? 'line' : 'yari';
      }
      // 12/12 04:50 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 0442 の276秒★★「佐久間の手 後陣の北 一」14人（遠くの軽い動きの兵13）が号令 move・行き先十四m のまま
      //   後陣の陣幕の内 (72,1) に重なる）：遠くの軽い動きの兵は幕の口（南）へ回らず、幕に押し付いて止まる。歩けの組の要が幕の内で六秒に一・五m も進まなければ、
      //   幕の内の画面の外の者（または遠くの軽い動きの者）を行き先の持ち場へ置く（行き先が幕の内なら口の外へ。兵の数・強さ・行き先は同じ）
      const pp = rt.player.u.pos, W = rt.world;
      for (let _k = 0, _a = rt.army.groups, g; _k < _a.length && ((g = _a[_k]), true); _k++) {
        if (g.order !== 'move' || !g.dest || g.routed || !g.count || g.isPlayerSquad || g === TP || g === rt.flags.envoy) { g._rcStuck = null; continue; }
        const c = g.center();
        if (!c || !inRearCamp(c)) { g._rcStuck = null; continue; }
        const R = g._rcStuck || (g._rcStuck = { x: c.x, z: c.z, t: rt.t });
        if (Math.hypot(c.x - R.x, c.z - R.z) > 1.5) { R.x = c.x; R.z = c.z; R.t = rt.t; continue; }
        if (rt.t - R.t < 6) continue;
        R.t = rt.t;
        const D = inRearCamp(g.dest) ? REAR_CAMP_MOUTH : g.dest;
        let k = 0;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.mounted || !inRearCamp(u.pos)) continue;
          if (!u.qualityAbstract && (u.offscreen === false || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 40)) continue;
          let q = u.slot != null && D === g.dest ? g.slotPos(u.slot, g.units.length) : null;
          if (!q || inRearCamp(q) || !W.walkable(q.x, q.z)) { q = { x: D.x + (k % 4 - 1.5) * 1.6, z: D.z + 2 + (k >> 2) * 1.6 }; k++; }
          if (inRearCamp(q) || !W.walkable(q.x, q.z)) continue;
          u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt(q.x, q.z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
      }
    }
    // 共通の新手が近敵を追って杭や高岸へ向かわないよう、岸の守りへ引き継ぐ。
    // 待ちの解除もここで済ませ、共通の接敵処理が再び攻撃の下知へ替えないようにする。
    for (let _k12 = 0, _a12 = rt.army.groups, g; _k12 < _a12.length && ((g = _a12[_k12]), true); _k12++) if ((g.isReserve || g._rsv) && !g.saikaBankReserve && !g.routed) {
      g.saikaBankReserve = true; g.stay = false; g.focus = null;
      g.order = 'hold'; g.dest = null; g.path = null;
      g.guard = true; g.noGuard = false; g.guardSight = 30; g.guardLeash = 4;
      g.aggro = 14; g.seekRange = 18; g.facing = g.team === 0 ? WEST : EAST;
      // 11/15 imac-own3（act bot 256秒「新手11人が一点に重なって止まる」(-66,-17)）：道中の縦列のまま構えさせず、槍・鉄砲の横の列に開く。
      g.formation = g.units.every((u) => u.type === 'gun' || u.type === 'bow') ? 'line' : 'yari';
      // 西岸の家並み（-66,±27・半径14）の中で構えると、家の間に詰まって一点に重なる（act bot 221秒・256秒）。柵の内の空き（x -54）へ出てから構える。
      const c = g.center();
      if (g.team === 1 && c.x < -57 && Math.abs(Math.abs(c.z) - 27) < 16) {
        const fm = g.formation, face = g.facing;
        // 家並みの横（同じ z）へ真っすぐ出ると、間の家に当たって止まる（act bot 11/15 (-60,26)「号令 move」のまま重なる）。家並みの間の道（z ±9）へ出る。
        g.order = 'move'; g.dest = { x: -55, z: Math.sign(c.z || 1) * 9 };
        g.onArrive = (q) => { q.order = 'hold'; q.dest = null; q.formation = fm; q.facing = face; };
      }
    }
    // 11/15 クラウドす（K324・act bot 201秒「新手12人 号令 hold・(-64,17)」）：共通の待つ備は本人の動きに合わせて持ち場（anchor）を置き直す。
    //   新しい持ち場への真っすぐな道が西岸の家並みを抜けると、兵が家に当たって一点に重なる。道が家並みに掛かる置き直しは取り消し、元の持ち場で構えさせる。
    if (rt.t >= (rt.flags.sbAnchorT || 0)) {
      rt.flags.sbAnchorT = rt.t + 0.5;
      for (let _k13 = 0, _a13 = rt.army.groups, g; _k13 < _a13.length && ((g = _a13[_k13]), true); _k13++) {
        if (!g.saikaBankReserve || g.team !== 1 || g.routed || !g.anchor) continue;
        const A = g._sbA;
        if (!A) { g._sbA = { x: g.anchor.x, z: g.anchor.z }; continue; }
        if (A.x === g.anchor.x && A.z === g.anchor.z) continue;
        const c = g.center();
        if (c && throughSaikaVillage(c, g.anchor)) { g.anchor.x = A.x; g.anchor.z = A.z; }
        else { A.x = g.anchor.x; A.z = g.anchor.z; }
      }
      // 11/15 クラウドわ（K324・act bot 185秒「新手の足軽が attack・行き先(-33,29)(-24,18)・(-44,48) で20秒」）：
      //   西岸の柵（x=BANK・川上から川下まで切れ目なし）の内の新手が東岸の敵へ打って出ると、柵に当たって止まる。
      //   柵の内の新手は柵越しに追わず、柵の内で構える（二線は岸を守る。kaito K122「敵が柵から降りてくる」）。
      for (let _k14 = 0, _a14 = rt.army.groups, g; _k14 < _a14.length && ((g = _a14[_k14]), true); _k14++) {
        if (!g.saikaBankReserve || g.team !== 1 || g.routed || !g.count) continue;
        const c = g.center();
        if (!c || c.x > BANK + 1) continue;
        g.guardSight = Math.min(g.guardSight || 30, 12); g.seekRange = Math.min(g.seekRange || 18, 6);
        if (g.order === 'attack' || g.order === 'move' && g.dest && g.dest.x > BANK) {
          g.order = 'hold'; g.focus = null; g.dest = null; g.path = null;
          if (g.anchor.x > BANK - 4) g.anchor.x = BANK - 4;
          g.facing = EAST;
        }
        for (let _k15 = 0, _a15 = g.units, u; _k15 < _a15.length && ((u = _a15[_k15]), true); _k15++) if (u.alive && u.target && u.target.pos && u.target.pos.x > BANK + 0.5) u.target = null;
      }
      // 川上・川下の味方の寄せが持ち場に着いた後も、遠い柵の敵を追う下知だけが残ることがある。
      // 近くに戦う敵がいなければその場で構え、敵が寄れば見張りとして迎える。
      for (const g of rt.army.groups) {
        if (g.team !== rt.player.u.team || g.routed || g.order !== 'attack' || !g.count ||
            !/^(羽柴の手 川上の寄り|羽柴の後備え 川上|荒木の手 川下の寄り)/.test(g.name || '')) continue;
        const c = g.center();
        // 12/12 19:20 UTC クラウド 雑賀の持ち主（act bot 1901 の147秒★「羽柴の後備え 川上 一」の足軽が西岸の鉄砲の小組を的に握ったまま、間に塀で (-35,-3) に二十秒立つ）：
        //   組の他の者が斬り合っていると組ごとの見張りに掛からない。塀越しの的を握って六秒動かない兵は的を外し、組の真ん中へ歩かせる（数・強さは同じ）
        for (let _kw = 0, _aw = g.units, u; _kw < _aw.length && ((u = _aw[_kw]), true); _kw++) {
          // 12/20 06:00 UTC クラウド 雑賀の持ち主（act bot 0548 の119秒★「羽柴の後備え 川上 一」の足軽が的なしのまま行き先 (-48,-14)＝柵の向こうへ歩こうとして (-35,3) に二十秒立つ）：
          //   的でなく歩く先（moveTo）が柵の向こうの者も同じに数え、組の真ん中が二m 内なら、組で斬り合っている仲間の所へ（いなければ柵から四m 東へ）歩かせる。?k1220sw=0 で前
          const wallT = !!u.target?.pos && rt.army.wallBetween(u.pos, -1, u.target.pos);
          const wallM = SWMOVE && !wallT && !!u.moveTo && u.moveTo.x < BANK && u.pos.x > BANK && rt.army.wallBetween(u.pos, -1, u.moveTo);
          if (!bankReady(u) || u.atk || !(wallT || wallM)) { u._sWall = null; continue; }
          const S = u._sWall || (u._sWall = { x: u.pos.x, z: u.pos.z, t: rt.t });
          if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 1) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; continue; }
          if (rt.t - S.t < 6) continue;
          u._sWall = null; u.target = null; u.watch = null; u.settled = false; u.aiT = 0;
          if (c && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 2) u.moveTo = { x: c.x, z: c.z };
          else if (SWMOVE) {
            let mate = null, md = 1e9;
            for (let _km = 0, _am = g.units, o; _km < _am.length && ((o = _am[_km]), true); _km++) {
              if (o === u || !o.alive || !o.atk || o.pos.x < BANK) continue;
              const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
              if (d < md) { md = d; mate = o; }
            }
            u.moveTo = mate ? { x: mate.pos.x, z: mate.pos.z } : { x: Math.max(u.pos.x + 4, BANK + 8), z: u.pos.z };
          }
        }
        if (g.units.some((u) => {
          if (!bankReady(u)) return false;
          if (u.atk) return true;
          const enemy = u.target || rt.army.nearestEnemy?.(u, 25);
          return enemy?.pos && !rt.army.wallBetween(u.pos, -1, enemy.pos);
        })) {
          g._saikaIdle = null; continue;
        }
        // 行き先を失った攻めの組も、十秒動かなければ持ち場で構える。
        if (!g.dest || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 8) {
          const idle = g._saikaIdle;
          if (!idle || Math.hypot(c.x - idle.x, c.z - idle.z) > 2) {
            g._saikaIdle = { x: c.x, z: c.z, t: rt.t }; continue;
          }
          if (rt.t - idle.t < 10) continue;
        }
        g._saikaIdle = null;
        // 12/05 05:45 UTC 雑賀の持ち主（act bot 0522・0524・0527 の311〜356秒「羽柴の手 川上の寄り 一」「羽柴の後備え 川上 一」が
        //   (-28〜-36, -8〜10) の西の高岸の足で構えたまま二十秒ずつ立つ）：登れない高岸の下（川より西）で構えさせず、渡った口を戻って東岸で構える
        if (c.x < -24) { withdrawGroup(rt, g, { x: BACK.x - 4, z: Math.max(-30, Math.min(30, c.z * 2)) }); continue; }
        g.pending = null; g.focus = null; g.dest = null; g.path = null;
        g.anchor.x = c.x; g.anchor.z = c.z; g.order = 'hold';
        g.guard = true; g.guardSight = 25; g.guardLeash = 4; g.formation = 'yari';
      }
    }
    // 12/25 23:40 UTC クラウド 雑賀の持ち主（act bot 1727 の250秒★★「味方の太郎左・久蔵」＝本人の組の名なし attack が、西岸の鉄砲の小組 (-51,-8) を的に握ったまま
    //   間に塀（西岸の竹矢来 x−44）で (-36,-1) に二十秒立つ）：上の羽柴・荒木の寄せの手（_sWall）と同じく、渡河・退きの段は本人の組の兵も、
    //   柵越しの的か柵の向こうの歩く先を握って六秒動かなければ的を外し、本人の脇（柵の手前）へ歩かせる。兵の数・強さは同じ。?k1225sq=0 で前
    //   12/26 クラウド 雑賀の持ち主：見回りは半秒に一度だけ（毎コマ wallBetween を引かない・gate の揺れの元を消す）
    if (K1225SQ && (rt.flags.step === 2 || rt.flags.step === 3) && rt.player.u.alive && rt.t >= (rt.flags.sqT || 0)) {
      rt.flags.sqT = rt.t + 0.5;
      const pp = rt.player.u.pos;
      for (const g of rt.squadGroups || []) if (g.count && !g.routed) for (let _kq = 0, _aq = g.units, u; _kq < _aq.length && ((u = _aq[_kq]), true); _kq++) {
        if (!u.alive || u.isPlayer) continue;
        const wallT = !!u.target?.pos && u.target.pos.x < BANK && u.pos.x > BANK && rt.army.wallBetween(u.pos, -1, u.target.pos);
        const wallM = !wallT && !!u.moveTo && u.moveTo.x < BANK && u.pos.x > BANK && rt.army.wallBetween(u.pos, -1, u.moveTo);
        let S = SQ_WALL.get(u);
        // 12/26 03:20 UTC クラウド 雑賀の持ち主（act bot 0306 の220秒★ 清蔵が柵を守る雑賀衆を的に二十秒立つ）：外した直後に考え直し（aiT=0）で同じ柵越しの的を握り直し、
        //   六秒ごとに外しても一歩も動かなかった。外してから四秒は、握り直したらその場でまた外し本人の脇へ歩かせ続ける（?k1226sq=0 で前）
        if (K1226SQ && S?.hold) {
          if (rt.t < S.hold) { if (!u.atk && (wallT || wallM)) { u.target = null; u.watch = null; u.moveTo = { x: S.mx, z: S.mz }; } continue; }
          SQ_WALL.delete(u); S = null;
        }
        if (u.atk || !(wallT || wallM)) { SQ_WALL.delete(u); continue; }
        if (!S) SQ_WALL.set(u, S = { x: u.pos.x, z: u.pos.z, t: rt.t });
        if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 1) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; continue; }
        if (rt.t - S.t < 6) continue;
        SQ_WALL.delete(u); u.target = null; u.watch = null; u.settled = false; u.aiT = 0;
        u.moveTo = { x: Math.max(pp.x + 2.5, BANK + 6), z: pp.z + (u.slot % 2 ? 2 : -2) };
        if (K1226SQ) SQ_WALL.set(u, { hold: rt.t + 4, mx: u.moveTo.x, mz: u.moveTo.z });
      }
    }
    huntPlayer(rt, dt);
    // 和歌川の川底の壺（図鑑 docs/books/nobunaga_zukan_1114.md・台帳 K295）：杭と壺の並びへ踏み込んだ織田の騎馬は足を取られて止まる（嘶いて立ち止まる）。本人の馬は止めない
    if (rt.flags.stakes && rt.t >= (rt.flags.jarHorseT || 0)) {
      rt.flags.jarHorseT = rt.t + 0.5;
      for (let _k16 = 0, _a16 = rt.army.units, u; _k16 < _a16.length && ((u = _a16[_k16]), true); _k16++) {
        if (!u.alive || !u.mounted || u.isPlayer || u.team !== 0 || u.fleeing || (u._jarT || 0) > rt.t) continue;
        if (!rt.flags.stakes.some((a) => !a.pulled && Math.abs(u.pos.x - a.x) < 2.6 && Math.abs(u.pos.z - a.z) < 5)) continue;
        u._jarT = rt.t + 8; u.stagger = Math.max(u.stagger || 0, 1.6); if (u.mv) u.mv.x = u.mv.z = 0;
        rt.army.play('neigh', u.pos, 0.8);
      }
    }
    ridersTick(rt);   // K1985-saika3
    if (rt.flags.fordRaid?.noRout && rt.t > 40) rt.flags.fordRaid.noRout = false;
    // 11/14 K122（kaito 11/6「川の中で突っ立つ部隊」）：開戦の浅瀬の押し合いが痩せた後も、両組が膝まで水の中で持ち場を守って立ち尽くしていた。
    //   片方が六人を切るか九十秒を過ぎたら、雑賀衆は西岸の柵の内へ、堀の先手は東岸へ上がる（兵は足さない・減らさない）。
    const fr = rt.flags.fordRaid, fs = rt.flags.fordSally;
    if (fr && fs && !rt.flags.fordDone && rt.t > 60 && (fr.count <= 5 || fs.count <= 5 || rt.t > 90)) {
      rt.flags.fordDone = true;
      if (fr.count && !fr.routed) { fr.fixed = false; fr.guard = false; fr.order = 'move'; fr.dest = { x: -58, z: -20 }; fr.aggro = 4; fr.facing = EAST;
        fr.onArrive = (q) => { q.order = 'hold'; q.dest = null; q.formation = 'yari'; q.guard = true; q.guardLeash = 4; q.aggro = 8; }; }
      if (fs.count && !fs.routed) moveGroup(fs, { x: -6, z: -20 }, WEST, rt);
    }
    // 11/4 jin（AP10・AF）：持ち場の四方に作り物の合戦（armyBackdrop）を置かない。いない所に軍勢を見せない
    const F = rt.flags;
    // 11/18 17:50 JST クラウド雑賀の持ち主（act bot 216秒「杭を外す先手の組 ord=path n=10 at(-28,2) mv=false」）：退きの段で
    //   川の中の列の先頭が、遅れた一人を待って西岸の口に立ち続けた。堀の先手も含め、十秒動かなければ列の伸びを許して先頭から東岸へ戻す（兵は足さない）
    // 12/05 05:25 UTC 同じ持ち主（act bot 0518 の211秒「堀秀政の先手 ord=path at(-17,3) 敵が遠く歩けず」）：workParties は杭の組だけで、
    //   上の「堀の先手も含め」が効いていなかった。堀の先手も同じ見張りに入れる
    // 12/12 11:20 UTC 同じ持ち主（全アカウントの最優先＝引っかかり）：毎コマ new Set と二つの配列を作り捨てていた（GC の元）。組の顔ぶれが変わった時だけ並べ直す（中身は同じ）
    if (F.step >= 3 && F.workParties && (F._wdKey !== F.workParties.length * 2 + (F.hori ? 1 : 0) || F._wdWp !== F.workParties || F._wdH !== F.hori)) {
      F._wdKey = F.workParties.length * 2 + (F.hori ? 1 : 0); F._wdWp = F.workParties; F._wdH = F.hori;
      F._wdList = [...new Set([...F.workParties, F.hori].filter(Boolean))];
    }
    if (F.step >= 3 && F.workParties) for (const g of F._wdList) {
      if (g.routed || !g.count || g.order !== 'path' || !g.retreatOnly) { if (g._wdT) g._wdT = 0; continue; }
      const a = g.anchor;
      if (a.x > -6) { g._wdT = 0; continue; }
      if (!g._wdT || Math.hypot(a.x - g._wdX, a.z - g._wdZ) > 1.2) { g._wdT = rt.t; g._wdX = a.x; g._wdZ = a.z; continue; }
      if (rt.t - g._wdT > 10 && !(g.tailTol >= 40)) g.tailTol = 40;
    }
    // 11/29 03:50 UTC クラウド 雑賀の持ち主（歴史好き bot 0336 の305秒★★「堀秀政の先手[path]8」が対陣の段で三十m 内の敵を前に止まる）：
    //   竹束の段より後で堀の先手が退きの道のまま、敵が二十m 内に来たら道を捨てて応じ、八秒に一・二m も進まなければ次の道の点へ進める
    const H = F.hori;
    // 12/05 05:55 UTC 同じ持ち主（act bot 0546 の206秒「堀秀政の先手 ord=path at(-16,4) 敵が遠く歩けず」）：列の伸びを許すだけでは退きの段（3）で動かなかった。
    //   八秒進まなければ次の道の点へ進める手を、退きの段から効かせる
    if (F.step >= 3 && H && !H.routed && H.count && H.order === 'path' && H.path?.length) {
      const a = H.anchor;
      // 杭の西で道を捨てると、先手が川中で敵を追い続けて東岸の持ち場へ戻れない。
      // 12/05 17:00 UTC 同じ持ち主（携帯の歴史好き bot 1631 の255秒★★「堀秀政の先手[path]13」・描かずの跡 _saika_rtrace.mjs）：
      //   列の頭（anchor）だけ杭の東 x -8 を越え、体の中心は西岸の口 x -21 のまま「攻め」に替わり、西の尾が川中の敵を追って
      //   八秒の空きで退き道へ戻る、を四十秒くり返した（堤の段の初めに先手が堤へ来ない）。頭でなく体の中心が杭の東へ出てから応じる
      if (a.x > -8 && H.center().x > -8 && H.units.some((u) => u.alive && !u.fleeing && rt.army.nearestEnemy?.(u, 20))) {
        H.path = null; H.pathIdx = 0; H.retreatOnly = false; H.roadColumn = false; H.followColumnRoad = false;
        H.order = 'attack'; H.formation = 'yari'; H._hwT = 0; H._hwAtk = true;
      } else if (!H._hwT || Math.hypot(a.x - H._hwX, a.z - H._hwZ) > 1.2) { H._hwT = rt.t; H._hwX = a.x; H._hwZ = a.z; }
      else if (rt.t - H._hwT > 8) { H._hwT = rt.t; if ((H.pathIdx || 0) < H.path.length - 1) H.pathIdx = (H.pathIdx || 0) + 1; }
    }
    // 12/05 06:05 UTC 同じ持ち主（act bot 0554 の361〜381秒「堀秀政の先手 ord=attack n=29 at(-9,-3)」）：上で道を捨てて応じた後、
    //   敵が去っても「攻め」のまま川べりに立った。十五m 内に敵の無いまま八秒経てば、東岸の持ち場へ戻す
    if (H && H._hwAtk && H.order === 'attack' && !H.routed && H.count && !F.ending) {
      if (H.units.some((u) => u.alive && !u.fleeing && (u.atk || rt.army.nearestEnemy?.(u, 15)))) H._hwIdle = rt.t;
      else if (rt.t - (H._hwIdle ?? rt.t) > 8) { H._hwAtk = false; H._hwIdle = null; withdrawGroup(rt, H, { x: BACK.x + 7, z: 0 }); }
      else if (H._hwIdle == null) H._hwIdle = rt.t;
    }
    // 12/12 11:40 UTC 同じ持ち主（携帯・描かず 歴史好き bot 1113 の356〜376秒「羽柴の手 川上の寄り 一 ord=path at(-33,4)」が西の高岸の足で二十秒「敵の前で歩けず」）：
    //   withdrawGroup で東岸へ退く組（堀の先手の外）も、八秒に一・二m も列の頭が進まなければ次の道の点へ進め、道の終わりで止まれば着いた事にする（兵の数・道は同じ）
    if (F._wdrGs) for (let i = F._wdrGs.length - 1; i >= 0; i--) {
      const g = F._wdrGs[i];
      if (g === H) continue;
      if (g.routed || !g.count || g.order !== 'path' || !g.retreatOnly || !g.path?.length) { F._wdrGs.splice(i, 1); continue; }
      const a = g.anchor;
      if (!g._wdrT || Math.hypot(a.x - g._wdrX, a.z - g._wdrZ) > 1.2) { g._wdrT = rt.t; g._wdrX = a.x; g._wdrZ = a.z; continue; }
      if (rt.t - g._wdrT <= 8) continue;
      g._wdrT = rt.t;
      if ((g.pathIdx || 0) < g.path.length - 1) g.pathIdx = (g.pathIdx || 0) + 1;
      else { const arrive = g.onArrive; g.onArrive = null; g.path = null; g.dest = null; if (arrive) arrive(g); else g.order = 'hold'; F._wdrGs.splice(i, 1); }
    }
    // 12/20 00:50 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 0026 の491秒★★「羽柴の手 川上の寄り 一」17人が和議の段 move のまま (6,2) に重なる／
    //   描かずの跡 _saika_rcprobe：「同 二」16〜18人が和議の段 391〜523秒、本人を追う布陣の歩け（fujin_place の _fjMoving）で川の中 (-12〜-19, ±15) を百三十秒うろつく＝K122「川の中で突っ立つ部隊」）：
    //   和議の段に、東岸の布陣の塊（本人の組でない）が川の中か西（x 2 より西）で十秒動かなければ、渡った口の道（withdrawRoad）で東岸の後陣の前（x 30）へ退かせる（数・強さは同じ・?k1220rv=0 で前）
    if (K1220RV && F.step === 6 && rt.t >= (F._rvT || 0)) {
      F._rvT = rt.t + 1;
      for (let _kr = 0, _ar = rt.army.groups, g; _kr < _ar.length && ((g = _ar[_kr]), true); _kr++) {
        if (g.team !== rt.player.u.team || !g._fjR || g.isPlayerSquad || g.routed || !g.count || g.order === 'path' || (F._wdrGs && F._wdrGs.includes(g))) { if (g) g._rvAt = null; continue; }
        const c = g.center(); if (!c || c.x > 2) { g._rvAt = null; continue; }
        const S = g._rvAt; if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 4) { g._rvAt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - S.t < 10) continue;
        g._rvAt = null;
        withdrawGroup(rt, g, { x: 30, z: Math.max(-30, Math.min(30, c.z * 2)) });   // 竹束（x 7）の際で重ならないよう、東岸の後陣の前（x 30）まで
        g._fjMoving = true; g.keepMoveOrder = true;   // 布陣の付いて来る歩けに道の途中で上書きさせない
        const arr = g.onArrive; g.onArrive = (q) => { arr(q); q._fjMoving = false; q.keepMoveOrder = false; q.anchor = { x: q.center().x, z: q.center().z }; };
      }
    }
    tickSaikaRear(rt);
    F.gunSmoke?.update(dt);
    TEPPO_SHU.tick(rt, dt);
    if (F.ending || rt.over || !rt.player.u.alive) return;
    // 倒れた後に物見の手柄や堤の占拠を進めない。各段も本人の生存を確かめてから動かす。
    F.paceMono?.update(dt); F.paceMago?.update(dt); F.paceTsutsumi?.update(dt);
    tickRaiders(rt, dt);
    // 12/05 09:00 UTC クラウド 雑賀の持ち主（描かずの数え・寄せの段 229〜268秒：川上・川下の雑賀衆の十一人のうち七人を、
    //   本人から四十八〜六十六m の味方の鉄砲（東岸の織田鉄砲衆・羽柴/荒木の後備え）が撃ち倒し、本人の討ち取り0＝任務「寄せを払え」が本人の手に残らない）：
    //   寄せの段だけ、本人の二十二m より遠い寄せの兵は味方に狙わせない（寄せの数・強さ・道は同じ。近づけば狙える）。退く下知・崩れ・段の後は外す
    { const F = rt.flags;
      if ((F.saikaFarT = (F.saikaFarT || 0) - dt) <= 0 && F.flanks) {
        F.saikaFarT = 0.5;
        // 12/05 10:30 UTC 同じ持ち主（描かずの数え・杭の段 60〜114秒：寄せの十三人を羽柴の後備え・東岸の鉄砲衆が本人から二十四〜六十七m で倒し、本人0）：
        //   杭の段（step 1）も寄せ（F.raiders）に同じ手を当てる
        const p = rt.player.u.pos, alive = !F.ending && rt.player.u.alive, s1 = F.step === 1 && alive, on = F.step === 5 && alive;
        //   段が替われば外す（寄せの全部を毎回見て、付けた印を残さない）
        const L = F.raiders || F.flanks;
        for (let i = 0; i < L.length; i++) {
          const g = L[i], live = (s1 || (on && g.bankCommitted && F.flanks.indexOf(g) >= 2)) && !g.retreatOnly && !g.routed;
          for (let _k = 0, _a = g.units, u; _k < _a.length && ((u = _a[_k]), true); _k++) {
            const far = live && u.alive && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 22;
            if (far && !u.noTarget) { u.noTarget = true; u._saikaFarNT = true; }
            else if (!far && u._saikaFarNT) { u.noTarget = false; u._saikaFarNT = false; }
          }
        }
      } }
    tickRaidRally(rt);
    // 11/18 クラウド雑賀の持ち主（act bot 389秒 達成・本人の討ち取り6／味方53「斬り合う相手が少なくて退屈」）：
    //   ①〜④の間、本人から二十五歩より遠い味方の隊は刃を半分に（遠くで先に討ち切らず、本人の行く先に斬り合う相手を残す）。
    //   本人のそばの隊・敵の数と強さは変えない（木津川口 fa55ce7814 と同じ手）
    if (F.step >= 1 && F.step <= 5 && (F.farBladeT = (F.farBladeT || 0) - dt) <= 0) {
      F.farBladeT = 1;
      const me = rt.player.u, P = me.pos;
      for (let _k17 = 0, _a17 = rt.army.groups, g; _k17 < _a17.length && ((g = _a17[_k17]), true); _k17++) {
        if (g.team !== me.team || g.isPlayerSquad || g === me.group || g.routed || !g.count) continue;
        if (g._saikaBlade == null) g._saikaBlade = g.dmgMult ?? 1;
        const c = g.center();
        // 11/18 18:55 JST 雑賀の持ち主（act bot「7分で6人」・段2 渡河の討ち取り0〜1）：坂の下の足場では堀の先手が孫一の手を先に討ち切っていた。
        //   渡河の段だけ、そばの味方の刃も六割に（敵の数と強さ・本人の刃は同じ）
        // 12/12 17:45 UTC 同じ持ち主（描かずの跡 _saika_s1kill：杭の段で本人の四〜五m まで寄せた控えの兵を、杭を外す先手の鉄砲・荒木の後備え・行軍の列の弓が先に倒していた）：杭の段も六割に
        // 12/12 19:20 UTC 同じ持ち主（描かずの跡 _saika_stepkills act：竹束の段（step 5・川上・川下の寄せを払う）が二十九秒で済み本人の討ち1・二十五m 内の敵0〜2＝寄せを味方が先に討ち切った）：
        //   竹束と堤の段（step 5）も六割に（敵の数と強さ・本人の刃は同じ）
        const nearBlade = F.step === 2 || F.step === 1 || F.step === 5 ? 0.6 : 1;
        g.dmgMult = c && Math.hypot(c.x - P.x, c.z - P.z) > 25 ? g._saikaBlade * 0.5 : g._saikaBlade * nearBlade;
      }
      // 12/12 19:50 UTC 同じ持ち主（act bot 1936 で段1 の討0・描かずの跡 _saika_s1kill：本人の七〜十三m まで来た寄せの兵を、
      //   羽柴の手 川上の寄り・羽柴の後備え・杭を外す先手の鉄砲が先に倒していた＝組の刃を六割にしても足りない）：
      //   杭の段だけ、本人の十二m 内へ来た寄せの兵は本人でない者からの傷を三割に（十八m より離れたら戻す。数と強さ・本人の刃は同じ）
      for (let _k = 0, _a = F.raiders || [], g; _k < _a.length && ((g = _a[_k]), true); _k++) {
        for (let _j = 0, _b = g.units, u; _j < _b.length && ((u = _b[_j]), true); _j++) {
          if (!u.alive) continue;
          const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
          // 12/24 22:35 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_s1kill：杭の段に討たれた寄せ五十人の内、本人の二十五m 内の二十六人を本人の組（名の無い組）十七・杭を外す先手の鉄砲三などが倒し本人は0。十二m では届く前に討たれる）：
          //   二十五m 内から傷を三割に（三十m より離れたら戻す）。足並みの外し（K1224PF・重さの帳で 95% ✕）とは分けた
          const tnpIn = K1224TN ? 25 : 12, tnpOut = K1224TN ? 30 : 18;
          if (F.step === 1 && d < tnpIn && u.takeNonPlayer == null) { u.takeNonPlayer = 0.3; u._saikaTnp = true; }
          else if (u._saikaTnp && (F.step !== 1 || d > tnpOut)) { u.takeNonPlayer = null; u._saikaTnp = false; }
        }
      }
      // 12/19 10:15 UTC クラウド 雑賀の持ち主（描かずの跡 act：竹束と堤の段（step 5）の本人の討ち0＝寄せの「土橋の後備え 南 二」を
      //   旗本・羽柴の手・杭を外す先手が、堤の守り手を「味方の新手」が、本人の十五m 内に八人いる間に先に倒した）：
      //   step 5 も、本人の十二m 内へ来た敵の名の無い徒の兵は本人でない者からの傷を三割に（十八m より離れたら戻す。数と強さ・本人の刃は同じ・?k1219s5=0 で前）
      if (S5TNP) for (let _k = 0, _a = rt.army.units, u; _k < _a.length && ((u = _a[_k]), true); _k++) {
        if (u.team === me.team || u.name || u.mounted || u.isStruct) continue;
        if (!u.alive) { if (u._saikaTnp5) { u.takeNonPlayer = null; u._saikaTnp5 = false; } continue; }
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        const tnpStep = F.step === 5 || K1226KR && F.step === 1 && F.raiders.includes(u.group) || C2TNP && F.step === 2 && F.reached && /孫一の手/.test(u.group?.name || '');   // 渡河の段は孫一の手だけ（他の組まで残すと退きの段の本人の周りが厚くなり倒れた・05:00 の跡）
        // 12/26 クラウド 雑賀の持ち主（K1226KR・_saika_kuiyose：杭の段に残した川べりの組十四人を杭の組の足軽が二十秒で討ち切り、本人の討1）：杭の段も寄せの組だけ同じ三割
        // 12/23 クラウド 雑賀の持ち主（描かずの跡 _saika_crossfoe：先の組「鈴木孫一の手の鉄砲衆」は法尻を下る途中で味方に削られ、本人の十五m 内へ一度も来なかった）：
        //   渡河の段の鉄砲衆だけ、本人の四十m 内なら本人でない者からの傷を三割に（法尻の道の間。数と強さ・本人の刃は同じ・?k1223gun=0 で前）
        const near = d < 12 || K1223GUN && F.step === 2 && d < 40 && u.group === F.magoG;
        if (tnpStep && near && u.takeNonPlayer == null) { u.takeNonPlayer = 0.3; u._saikaTnp5 = true; }
        else if (u._saikaTnp5 && (!tnpStep || d > (K1223GUN && u.group === F.magoG ? 46 : 18))) { u.takeNonPlayer = null; u._saikaTnp5 = false; }
      }
    }
    // 画質にかかわらず、実際に放った生存中の射手の筒から一度だけ出す。
    // 携帯では一回に一人まで。無人の岸や装填中の兵から煙を出さない。
    F.gunSmokeT = (F.gunSmokeT || 0) - dt;
    if (F.step < 6 && !F.bankCeasefire && F.gunSmokeT <= 0) {
      const high = SETTINGS.quality === 'high';
      F.gunSmokeT = high ? .16 : .4;
      const me = rt.player.u, muzzle = F.gunSmokeMuzzle;
      for (let _k18 = 0, _a18 = rt.army.units, u; _k18 < _a18.length && ((u = _a18[_k18]), true); _k18++) {
        if (!u.alive || u.gone || u.type !== 'gun' || u.team === me.team || u.gunShotAt === undefined ||
            u.saikaSmokeShotAt === u.gunShotAt) continue;
        u.saikaSmokeShotAt = u.gunShotAt;
        if (rt.army.time - u.gunShotAt > .5 || rt.army.time < u.gunShotAt ||
            Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 80) continue;
        const f = u.heading ?? 0, fx = Math.sin(f), fz = Math.cos(f);
        muzzle.set(u.pos.x + fx * 1.3, u.pos.y + 1.46, u.pos.z + fz * 1.3);
        if (u.wpn?.parent) {
          u.wpn.updateWorldMatrix(true, false);
          muzzle.set(0, .034, 1.02).applyMatrix4(u.wpn.matrixWorld);
        }
        F.gunSmoke?.emit(muzzle.x, muzzle.y, muzzle.z, fx, fz);
        if (!high) break;
      }
    }
    // 歩く兵の足踏みを既存の飛沫・波紋へ渡す。近くを順に拾い、配列を増やさない。
    F.waterStepT = (F.waterStepT || 0) - dt;
    if (F.waterStepT <= 0 && !SETTINGS.reduceMotion) {
      F.waterStepT = .16;
      const units = rt.army.units, p = rt.player.u.pos;
      let emitted = 0;
      for (let j = 0; j < units.length; j++) {
        const i = ((F.waterStepI || 0) + j) % units.length, u = units[i];
        if (!u.alive || u.gone || u.isStruct || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 38 || Math.hypot(u.vel.x, u.vel.z) < .3) continue;
        if (rt.world.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) <= .02) continue;
        rt.world.spray(u.pos.x, u.pos.z, 3);
        if (++emitted >= 3) { F.waterStepI = i + 1; break; }
      }
    }
    // 小組が順に撃つ。二分後に全組の銃声を重ね、近接の寄せを埋めない。
    const volley = Math.floor(rt.t / 12) % F.gunPosts.length;
    // 11/6 fixc1753（二3・十3）：渡る間と引く間は、高岸の柵の五組が絶え間なく撃つ（名所図会の「間断なく」）。
    const crossingFire = F.step === 2 || F.step === 3;
    // 柵の竹が玉の筋を遮り、共通の弾ではほとんど当たらなかった（11/6 の流しで渡る間の味方の討死 0）。
    //   渡る間は二、三秒ごとに柵の射手の一人が川の中の味方の足軽を撃ち倒す（筒先の火・煙・音は本物の射手から）。名の無い兵だけ・十人まで。
    if (crossingFire && rt.t >= (F.bankShotAt || 0) && (F.bankKills || 0) < 10) {
      F.bankShotAt = rt.t + 2 + Math.random() * 1.8;
      let shooter = null, target = null, best = Infinity;
      const pick = (rt.t * 7.3) % 5 | 0;
      for (const u of F.gunPosts[pick].units) if (bankReady(u) && u.type === 'gun') { shooter = u; break; }
      if (shooter) for (let _k19 = 0, _a19 = rt.army.units, u; _k19 < _a19.length && ((u = _a19[_k19]), true); _k19++) {
        if (!bankReady(u) || u.team !== 0 || u.isPlayer || u.name || u.invuln || u.isStruct || u.mounted || u.noTarget) continue;
        if (u.pos.x > -10 || u.pos.x < -36 || Math.abs(u.pos.z) > 26) continue;
        const d = Math.abs(u.pos.z - shooter.pos.z) + Math.random() * 12;
        if (d < best) { best = d; target = u; }
      }
      if (shooter && target) {
        const A = rt.army, fx = Math.sin(shooter.heading), fz = Math.cos(shooter.heading);
        const mx = shooter.pos.x + fx * 1.2, my = shooter.pos.y + 1.45, mz = shooter.pos.z + fz * 1.2;
        A.flash(mx, my, mz, 1); A.smoke(mx, my, mz, fx, fz, 1.2); A.play('gun', shooter.pos, 1.6);
        shooter.gunShotAt = A.time; shooter.fireT = 0.45;
        // 味方への筋書きの玉も、本人への玉と同じく手前の遮蔽物で止める。
        const cover = scriptedShotBlocked(A, shooter, target);
        if (cover) {
          const l = Math.hypot(shooter.pos.x - target.pos.x, shooter.pos.z - target.pos.z) || 1;
          A.projectileImpact(cover.x, cover.y, cover.z, cover.type,
            (shooter.pos.x - target.pos.x) / l, (shooter.pos.z - target.pos.z) / l);
        } else {
          A.damage(target, target.hp + 5, shooter, { kind: 'gun', pierce: true });
          if (!bankReady(target)) F.bankKills = (F.bankKills || 0) + 1;
        }
      }
    }
    // 11/6 c0443（二3・十3）：川の中の本人も高岸から狙われる（前は渡っても命が 110 のまま、渡河の怖さが無かった）。
    //   七秒ほどに一度、柵の射手の一人が本人を撃つ。手傷は負うが、命の六割五分より下へは削らない（深手で④の長押しができなくなる）（主人公のせいで無い負けにしない）。
    // 12/07 kaito「柵の前にいるのに全然打たれない」K826：渡る間だけでなく、和議の前は柵の前にいる本人を二〜三秒半に一度撃つ（?k826=0 で前）
    const K826 = !/[?&]k826=0\b/.test(globalThis.location?.search || '');
    if ((K826 ? F.step >= 1 && F.step < 6 && !F.bankCeasefire : F.step === 2) && rt.t >= (F.meShotAt || 0)) {   // 撃つのは渡る間だけ（退く間も撃つと、避け足で高岸の裾へ寄り口へ戻れなかった）
      F.meShotAt = rt.t + (K826 ? 2 + Math.random() * 1.5 : 6 + Math.random() * 3);
      const me = rt.player.u;
      if (me.alive && (K826 ? F.gunPosts.some((g) => g.units.some((u) => bankReady(u) && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 70)) : me.pos.x < -10 && me.pos.x > -36 && Math.abs(me.pos.z) < 26)) {
        let shooter = null;
        for (const g of F.gunPosts) for (let _k20 = 0, _a20 = g.units, u; _k20 < _a20.length && ((u = _a20[_k20]), true); _k20++) if (!shooter && bankReady(u) && u.type === 'gun' && (K826 ? Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 70 && Math.random() < 0.5 : Math.abs(u.pos.z - me.pos.z) < 20)) shooter = u;
        if (shooter) {
          const A = rt.army, fx = Math.sin(shooter.heading), fz = Math.cos(shooter.heading);
          const mx = shooter.pos.x + fx * 1.2, my = shooter.pos.y + 1.45, mz = shooter.pos.z + fz * 1.2;
          A.flash(mx, my, mz, 1); A.smoke(mx, my, mz, fx, fz, 1.2); A.play('gun', shooter.pos, 1.8);
          shooter.gunShotAt = A.time; shooter.fireT = 0.45;
          // 共通の傷（A.damage）は具足・出血・深手の退きまで動き、二発で命が半分になって④の長押しより先に「手当てへ下がれ」に引かれた。
          //   ここは玉のかすり傷として命だけを八ずつ削り、七割より下へは削らない
          // 命だけを減らすかすり傷も、通常の玉と同じく手前の竹束・柵で止める。
          const cover = scriptedShotBlocked(A, shooter, me);
          if (cover) {
            const l = Math.hypot(shooter.pos.x - me.pos.x, shooter.pos.z - me.pos.z) || 1;
            A.projectileImpact(cover.x, cover.y, cover.z, cover.type,
              (shooter.pos.x - me.pos.x) / l, (shooter.pos.z - me.pos.z) / l);
          } else {
            const hurt = Math.min(8, me.hp - me.maxHp * 0.7);
            // 11/19 クラウド 雑賀の持ち主：かすり傷も受けた傷の数に入れる（本能寺の火と同じ。前は命が減っても戦の記録は無傷のままだった）
            if (hurt > 1) { me.hp -= hurt; rt.stats.taken += hurt; sfx('hit', 0.7); }
            rt.hud.damageFrom?.(Math.atan2(shooter.pos.x - me.pos.x, shooter.pos.z - me.pos.z) - rt.player.yaw);
          }
        }
      }
    }
    for (let i = 0; i < F.gunPosts.length; i++) F.gunPosts[i].fire = F.step < 6 && !F.bankCeasefire && (crossingFire || i === volley);
    // 替わった味方の控えは東岸を見回る。敵は西岸の持ち場を守る。
    for (let _k21 = 0, _a21 = rt.army.groups, g; _k21 < _a21.length && ((g = _a21[_k21]), true); _k21++) if (g.woke && g.woke.jinkeiGuard && !g.saikaGuard) {
      g.saikaGuard = true; g.noGuard = false; g.guard = true; g.guardLeash = 6;
      // 和議の使者が歩いている間に控えが実兵になっても、射撃を再開しない。
      if (F.step >= 6 || F.bankCeasefire) { g.fire = false; g.holdFire = true; }
      const guns = g.woke.kind === 'gun';
      g.guardSight = guns ? 68 : 14; g.aggro = guns ? 68 : 8; g.seekRange = g.guardSight;
      g.formation = guns ? 'line' : 'yari';
      // 川上・川下の控えも、近づいた途端に共通の二段交代へ変えない。
      // 公記に交代射撃の記述はない。一列の持ち場は復元で、兵数と射撃の時間帯は保つ。
      if (guns && SETTINGS.quality === 'high') {
        g.ranks = 1; g.width = Math.max(1, g.initial);
      }
      for (let _k22 = 0, _a22 = g.units, u; _k22 < _a22.length && ((u = _a22[_k22]), true); _k22++) if (u.mesh) u.mesh.scale.set(1, 1, 1);
      if (g.team === 0) {
        patrolBank(g, 12 + (g.id % 3) * 4, g.anchor.z < 0 ? -26 : 26);
        F.defenders.push(g);
      }
    }
    for (let _k23 = 0, _a23 = rt.army.groups, g; _k23 < _a23.length && ((g = _a23[_k23]), true); _k23++) if (g.team === 1 && g.saikaGuard && g.woke.kind === 'gun') g.fire = F.step < 6 && !F.bankCeasefire && g.id % F.gunPosts.length === volley;
    reinforceBank(rt, dt);
    const el = rt.t - F.stepT, p = rt.player.u.pos;
    // 各段の案内で任務へ戻せる間は、経過時間だけで失敗にしない。
    // 東岸を実際に押された時の敗北は、下の寄せ手と旗の判定で決める。
    // 守りは旗の周囲を保った時間で判定する。味方が敵を払っても達成できる。
    const notice = rt.t >= (F.progressAt || 0);
    if (notice) F.progressAt = rt.t + 0.5;
    if (F.step === 1) {
      const a = F.stakes.find((s) => !s.pulled);
      if (a && F.workIndex !== a.i) {
        F.workIndex = a.i; moveGroup(F.workers, a.workAt, WEST);
        a.workHelpAt = rt.t;
        for (const g of F.escorts) guardWork(g, a);
        // 作業する杭を一か所ずつ知らせる。作業兵が減っても本人が外せる。
        a.workFlag.visible = true;
        // 作業場の小旗そのものを案内し、護衛兵の隊旗や敵を示す剣と取り違えさせない。
        rt.marker('s' + a.i, a.workAt, `杭抜きの小旗 ${a.i + 1}か所目`, {
          h: 2.4, guideAlways: true, guideFlag: true, guideRadius: 2.6,
          guideFlagMesh: () => a.workFlag.userData.flag,
        });
        rt.addInteract('s' + a.i, a.workAt, '杭を外す', () => this.pull(rt, a, true), { r: 2.6, hold: 12, prio: 20 });
        // 作業兵は遠い敵を追わず、手元の敵だけに応戦する。
        F.workers.aggro = 2;
        // 六人を横へ広げると端の者が縄に届かない。到着後も二列で手元を囲む。
        F.workers.onArrive = (g) => { g.order = 'hold'; g.facing = WEST; g.formation = 'column'; g.colW = 2; g.aggro = 2; };
      }
      // 12/05 20:00 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分・描かずの跡 _saika_stktrace.mjs chu：杭抜き組の半分が東岸で斬り合う間、
      //   小旗へ来た四人は十六人分の縦列の後ろの持ち場（小旗の六m 東）で止まって縄に届かず、組の中心も着かないまま move が続いた）：
      //   二秒ごとに、小旗に近い者から前の持ち場を詰めて割り直す（兵の数・強さ・道は同じ）
      if (a && rt.t >= (F.slotFixAt || 0)) {
        F.slotFixAt = rt.t + 2;
        const g = F.workers;
        if (g && !g.routed) {
          const at = a.workAt, us = g.units.filter((u) => u.alive && !u.gone && u.slot >= 0);
          us.sort((u, v) => Math.hypot(u.pos.x - at.x, u.pos.z - at.z) - Math.hypot(v.pos.x - at.x, v.pos.z - at.z));
          // 減った組の持ち場は前から詰める（十六人分の縦列の後ろの持ち場は小旗から十m あまり離れる）
          let ch = false;
          for (let k = 0; k < us.length; k++) if (us[k].slot !== k) { us[k].slot = k; ch = true; }
          if (ch) g._mix = null;
        }
      }
      if (a) {
        // 初めて向かう旗と、護衛から離れた後に戻る旗を区別する。
        if (Math.hypot(p.x - a.workAt.x, p.z - a.workAt.z) < 8) a.playerVisited = true;
        const hands = workHands(rt, a);
        a.workHands = hands;
        if (hands > 0) {
          // 12/05 クラウド 雑賀の持ち主（K582 一戦4〜7分・描かずの通し：二か所目・三か所目は縄に一人だけ届く間が十六秒ずつ続き、半分の速さで杭の段が八十四秒）：
          //   一人の時は三分の二の速さに（二人で一杯は同じ）
          a.workT = Math.min(12, (a.workT || 0) + dt * Math.min(1, (hands + 1) / 3));
          a.workHelpAt = rt.t;
        }
        // 味方が引いた分も、本人の長押し札と同じ割合にする。
        if (rt.holdId === 's' + a.i) {
          rt.holdT = a.workT || 0; rt.holdPct = rt.holdT / 12;
        }
        // 抜く杭と結び縄だけを持ち上げる。泡と波は水面に残す。
        for (const seg of a.segs) if (seg.mesh) {
          const lift = (a.workT || 0) / 12 * 0.35;
          seg.mesh.children[0].position.y = lift;
          seg.mesh.children[3].position.y = lift;
        }
        if (a.workT >= 12) {
          this.pull(rt, a);
          // 抜いた杭の割合を、増えた本数や次の行き先と一緒に表示しない。
          if (a.pulled) return;
        }
      } else if (F.workIndex !== 3) { F.workIndex = 3; moveGroup(F.workers, { x: 20, z: 0 }, WEST); }
      const percent = Math.round((a?.workT || 0) / 12 * 100);
      // 半秒前の割合を残さず、札と同じ一％刻みで更新する。
      if (notice || F.workPercent !== percent || F.workNoticeIndex !== F.workIndex) {
        F.workPercent = percent; F.workNoticeIndex = F.workIndex;
        const distance = a ? Math.hypot(p.x - a.workAt.x, p.z - a.workAt.z) : Infinity;
        const working = a && a.workHands > 0;
        // 作業の割合だけでは、護衛を続けるか自分で引くか分からない。
        // 作業できる組の残りと、応戦で手が止まった状態を区別する。
        let workersLeft = 0, workersMoving = false;
        for (const g of F.workParties) for (let _k24 = 0, _a24 = g.units, u; _k24 < _a24.length && ((u = _a24[_k24]), true); _k24++)
          if (bankReady(u) && u.type === 'ashigaru') {
            workersLeft++;
            if (a && g.order === 'move' && Math.hypot(u.pos.x - a.workAt.x, u.pos.z - a.workAt.z) >= 3)
              workersMoving = true;
          }
        // 目標の文は段の初めから固定する。作業と応戦の案内は進み具合に出す。
        const fighting = rt.army.nearestEnemy(rt.player.u, 4.5, (u) =>
          bankReady(u) && !u.noTarget && !u.isStruct && u.type !== 'gun' && u.type !== 'bow' &&
          Math.abs(u.pos.y - p.y) < 3 && !rt.army.wallBetween(p, -1, u.pos));
        // 離れた本人の応戦と、作業場の護衛を同じ指図にしない。
        // 組が引いている間は、遠くの本人へ長押しを勧めない。
        const workState = distance >= 8 ?
          (fighting ? 'そばの敵を払い、小旗へ' : working ? '味方が作業中。小旗のそばへ' :
            workersMoving ? '小旗へ寄り、味方の作業を守れ' : '小旗へ寄り、「杭を外す」を長押し') :
          fighting ? '敵を払い、杭抜き組を守れ' : working ? '味方が作業中。そばで守れ' :
          workersMoving ? '味方が来る。小旗のそばで守れ' :
          distance >= 2.6 ? '小旗の根元へ近づこう' : '「杭を外す」を長押し';
        const handsState = !a ? '' : working ? a.workHands === 1 ? '味方一人で作業中。ゆっくり進む' : '味方が縄を引いている' :
          fighting ? '敵が近い。まず構えて身を守れ' :
          workersLeft === 0 ? '縄を引く味方がいない' : workersMoving ? '味方が小旗へ移動中' : '味方は縄を引けない。自分でも杭を外せる';
        rt.objProgress('main', `杭抜き ${F.pulled}／3か所・この杭 ${percent}％\n${handsState}\n${workState}`);
        const marker = a && rt.markers.find((m) => m.id === 's' + a.i);
        if (marker) marker.label = `杭抜きの小旗 ${a.i + 1}か所目`;
      }
      if (el > 55 && !F.help && F.pulled !== 3) { F.help = true; rt.say('堀秀政', '杭に掛けた縄を引け。人手が減っても、渡り口を開け', 5); }
      if (el >= 180 && F.pulled < 3) warnBank(rt, 'stakesWarn', '川の杭抜きを急げ', '川べりの小旗へ寄れ。「杭を外す」を長押しじゃ', a?.workAt);
      if (F.pulled === 3) this.cross(rt);
      // 杭抜きや応戦を続けられる間は、知らせていない時間だけで敗北にしない。
    } else if (F.step === 2) {
      // 中央の口へ揃ったら西岸を案内する。渡り始めても東岸へ引き戻す札を残さない。
      // 11/19 06:40 クラウド 雑賀の持ち主（act bot 0621：133秒 印「岸沿いに中央の口へ」の十m 内に着いて六秒なにも起きない）：
      //   口の手前で味方の列に詰まると、口の筋（|z|<2）へ入れず印が残った。口へ寄ったら組頭が渡り口を示し、四歩半の内で西岸の印へ替える。
      const dMouth = Math.hypot(p.x - EAST_MOUTH.x, p.z - EAST_MOUTH.z);
      // 11/21 19:45 UTC 同じ持ち主（携帯の中学生 bot 1936-saika の★★：178秒 印の十m 内・九m の外で六秒なにも起きない）：
      //   台詞を十m 半の内へ広げる（印替えは口の筋か四m 半の内のまま。19:55 せっかち bot で、早く替えると (-17,-4) から杭列へ真っすぐ向かい三百秒越えられなかった）
      const nearMouth = dMouth < 10.5 && rt.markers.some((m) => m.id === 'riverTurn');
      if (nearMouth && !F.mouthSaid) { F.mouthSaid = true; rt.say('組頭', '杭を抜いた渡り口じゃ！　銃声が止んだら一気に渡れ', 4); }
      if (p.x <= EAST_MOUTH.x + 2 && Math.abs(p.z) < 2 || dMouth < 4.5) rt.unmark('riverTurn');
      if (p.x < -28 && p.x > BANK && Math.hypot(p.x - SHORE.x, p.z - SHORE.z) < 7) F.reached = true;
      // 12/12 03:50 UTC クラウド 雑賀の持ち主（携帯の中学生 bot 0336 の★★：152秒 印「西岸の足場」の十m 内・三m の外で六秒なにも起きない）：
      //   印は三m（＝x<-28 の着き）まで消えない。十m 半の内へ寄ったら、組頭が岸の足場を示して一声（印替えは今まで通り三m）
      if (!F.reached && !F.shoreSaid && Math.hypot(p.x - SHORE.x, p.z - SHORE.z) < 10.5) { F.shoreSaid = true; rt.say('組頭', 'あと一息じゃ！　岸の足場へ上がれ、川の中で止まるな', 3.5); }
      // 時間だけで「上がれぬ」と言わせず、本人が対岸へ届いた時に伝える。
      if (F.reached && !F.bankWarned) {
        F.bankWarned = true;
        F.bankWaitAt = rt.t;
        rt.unmark('riverTurn');
        const objective = rt.obj('main', SAIKA_LINE[1], 'main', true);
        // 渡り終えた後に「進め」の合図を残し、坂へ誘わない。
        objective.cue = ''; objective.cueT = 0;
        // 到着後は進む印を待つ印へ替える。高岸を登る任務と取り違えさせない。
        // 待つ輪は到着判定と同じ範囲。引く下知で通常の行き先へ戻る。
        rt.marker('goal', SHORE, '西岸の高岸の下で構える所', {
          h: .3, guideArea: 'wait', guideRadius: 7,
          waitArrived: () => Math.hypot(rt.player.u.pos.x - SHORE.x, rt.player.u.pos.z - SHORE.z) < 7,
          waitGuide: () => '西岸の高岸の下で、川へ向き直って構えよ',
        });
        // 公記の「岸高く候て馬もあからす」。騎馬の突入は追加せず、退く理由を伝える。
        rt.say('堀秀政', '馬も上がれぬ！　川へ向き直り、岸の敵を払え！', 4);
      }
      if (notice) rt.objProgress('main', F.reached ?
        Math.hypot(p.x - SHORE.x, p.z - SHORE.z) < 7 ?
          '川へ向き直って構えよ。退き太鼓で東岸へ戻れ' : '西岸の高岸の下へ戻り、川へ向き直って構えよ' :
        '中央の渡り口を通り、西岸の坂の下へ');
      // 坂の下へ着いてから待つ。渡河に掛かった時間で合図を即座に切り替えない。
      // 西岸へ届かないまま時間だけで③へ進むと、②を果たし直せず最後に必ず未達となる。
      if (F.reached && rt.t - F.bankWaitAt >= 16 && (!F.paceMago || F.magoDone)) this.retreat(rt);
    } else if (F.step === 3) {
      // 退きの援護中、移動の下知だけ残って行き先が消えた鉄砲衆を東岸の持ち場へ戻す。
      if (F.teppo && !F.teppo.routed && F.teppo.count && F.teppo.order === 'move' && !F.teppo.dest) {
        moveGroup(F.teppo, { x: 10, z: 0 }, WEST, rt);
      }
      // 川筋から横へ外れても、東岸へ着けば旗を案内する。
      // 11/28 19:30 UTC クラウド 雑賀の持ち主（act bot 1925 携帯★★：206秒 印「中央の口を戻る」(-16,0) に着いて六秒なにも起きない）：
      //   印は x>-8 まで消えず、口に着いた本人の前に残っていた。口の四m 半の内か口より東の筋に入ったら旗へ替え、組頭が一言言う（②の口と同じ手）
      const dBack = Math.hypot(p.x - EAST_MOUTH.x, p.z - EAST_MOUTH.z);
      if (p.x > -8 || dBack < 4.5 || p.x >= EAST_MOUTH.x && Math.abs(p.z) < 3) {
        if (rt.markers.some((m) => m.id === 'riverTurn') && !F.backMouthSaid) { F.backMouthSaid = true; rt.say('組頭', '渡り口を抜けたぞ！　東岸の旗まで退け', 4); }
        rt.unmark('riverTurn');
      }
      if (Math.hypot(p.x - BACK.x, p.z - BACK.z) < 16) F.inT += dt;
      else F.inT = 0;
      const distance = Math.hypot(p.x - BACK.x, p.z - BACK.z);
      if (notice) {
        rt.objProgress('main', distance >= 16 ? '中央の口から東岸へ' : `旗のそばで あと${Math.max(0, Math.ceil(5 - F.inT))}秒`);
      }
      if (F.inT >= 5) this.regroup(rt);
      else {
        if (el >= 50) warnBank(rt, 'returnWarn', '東岸の旗へ戻れ', '中央の口を戻り、東岸の旗へ集まれ');
        // 道を探したり敵を払った時間だけでは失敗にしない。旗へ戻れば続けられる。
      }
    } else if (F.step === 4) {
      if (notice) {
        const close = !coverApproach(p) && Math.hypot(p.x - COVER.x, p.z - COVER.z) < 4;
        const fighting = rt.army.nearestEnemy(rt.player.u, 4.5, (u) =>
          bankReady(u) && !u.noTarget && !u.isStruct && u.type !== 'gun' && u.type !== 'bow' &&
          Math.abs(u.pos.y - p.y) < 3 && !rt.army.wallBetween(p, -1, u.pos));
        rt.objProgress('main', fighting ? '整えた分は残る。敵を払って続けよ' :
          close ? `列を整える ${Math.min(6, Math.floor(F.coverWorkT || 0))}／6秒\n止まって、作業の札を押し続けよう。敵が来たら先に払え` : '竹束の陰へ。出た「列を整える」の札を六秒長押し');
      }
      // 11/28 23:50 UTC クラウド 雑賀の持ち主（K582・K203：携帯の中学生 bot 2338 で退きと竹束の段が131秒〈act は30〜40秒〉・六秒の長押しは
      //   初めての人に難しい）：東岸の旗の十六m 内に戻ってから四十秒たてば、本人が押さなくても組が列を整える（押せば今まで通りすぐ）
      // 12/05 19:00 UTC 同じ持ち主（描かずの跡 chu：竹束の陰に着いてから四十秒、敵0のまま立って待った）：四十→二十秒（押せば今まで通りすぐ）
      // 12/26 20:30 UTC 同じ持ち主（K1497・kaito 12/06「何もしなくても段が進むは不可」：act bot 2023・2026 とも退きと竹束の段が二十八秒・討0 で〔済〕）：
      //   本人の二十m 内に追って来た雑賀衆（刃の者）が残る間は、二十秒たっても組が勝手に列を整えない＝追手を払ってから（六十秒で今まで通り・押せば今まで通りすぐ・?k1226rg=0 で前）
      const chase = !SK_RG_OFF && rt.army.nearestEnemy(rt.player.u, 20, (u) => bankReady(u) && !u.noTarget && !u.isStruct && u.type !== 'gun' && u.type !== 'bow' && u.pos.x > -6);
      if (!F.cover && el >= 20 && (!chase || el >= 60) && Math.hypot(p.x - BACK.x, p.z - BACK.z) < 16) F.setCover(false);
      if (F.cover) this.hold(rt);
      else {
        if (el >= 70) warnBank(rt, 'coverWarn', '東岸の守りを固めよ', '竹束の陰で止まれ。「列を整える」を長押しじゃ', COVER);
        // 敵を払う間も作業を再開できる。知らせていない九十秒の締切は設けない。
      }
    } else if (F.step === 5) {
      // 堤へ出る下知の後は、竹束の旧判定で呼び戻したり失敗にしない。
      if (K1224HR) for (const g of F.flanks) if (g.bankHoldNR) {
        //   放って二十五秒ほどで、組が崩れていないのに兵がそろって背を向けた（跡 306秒・十五人のまま）→ 立てる者（傷の浅い者）を数え、背を向けた者を組へ戻す
        let ready = 0; for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.woundOut && !u.rearWound && !u.downed && u.hp >= u.maxHp * .35) ready++;
        if (F.paceTsutsumi || g.retreatOnly || g.routed || ready <= Math.max(2, Math.floor(g.units.length * .4))) { g.bankHoldNR = false; g.noRout = false; }
        else for (const u of g.units) if (u.alive && u.fleeing && !u.woundOut && !u.rearWound && u.hp >= u.maxHp * .35) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.routIn = undefined; u.aiT = 0; }
      }
      if (F.paceTsutsumi) return;
      // 残る一人が遠い杭や岩で止まっても、全滅するまで探させない。
      // 寄せた組は八割を失うか三分攻めたら、初めから用意した浅瀬の道で引く。
      // 退く兵が旗の周りに残る間は、下の threat で東岸の安全を確かめる。
      // 杭抜きから残った寄せ手も対象。後の二組だけを退かせると、
      // 初めの組の一人が東岸に残ると、安全の判定が刻限まで通らなくなる。
      let withdrew = false;
      for (const g of F.raiders) {
        if (!g.bankCommitted || g.routed || g.retreatOnly) continue;
        let ready = 0;
        for (let _k25 = 0, _a25 = g.units, u; _k25 < _a25.length && ((u = _a25[_k25]), true); _k25++) if (bankReady(u)) ready++;
        // 11/21 15:40 UTC クラウド 雑賀の持ち主（K582：せっかちの携帯 bot で④が百九十五秒・戦が七分半）：三分でなく二分寄せたら引く。
        // 11/28 19:05 UTC 同じ持ち主（K582 一戦4〜7分・描かずの通し：竹束の段 224→325秒の百秒、本人は竹束の陰で寄せを待つだけ）：二分→七十五秒で引く（数・強さは同じ）
        // 12/05 14:40 UTC 同じ持ち主：四人の組は二割が〇人で、残る一人が五十m 先で七十五秒まで立っていた→一人きりなら引く
        // 後の寄せは実際に放ってから数える。放つ前の遅れで攻めずに退かせない。
        const assaultTime = g.bankReleasedAt == null ? el : rt.t - g.bankReleasedAt;
        if (!ready || ready > Math.max(1, Math.floor(g.units.length * .2)) && assaultTime < 75) continue;
        g.pending = null; g._gather = false; g.focus = null; g.retreatOnly = true; g.fixed = false;
        g.order = 'path'; g.path = g.fleePath; g.pathIdx = 0;
        g.formation = 'column'; g.colW = 2; g.holdFire = true; g.fire = false;
        g.onArrive = (q) => { q.order = 'hold'; q.facing = EAST; };
        withdrew = true;
      }
      if (withdrew) rt.say('見張り', '雑賀衆が退くぞ。追わず、東岸を守れ', 4);
      let threat = 0, deep = 0;
      for (const g of F.raiders) for (let _k26 = 0, _a26 = g.units, u; _k26 < _a26.length && ((u = _a26[_k26]), true); _k26++) {
        if (!g.retreatOnly && !g.routed && bankReady(u) && Math.hypot(u.pos.x - BACK.x, u.pos.z - BACK.z) < 24) {
          threat++;
          // 退却兵は追わせない。浅瀬で残兵が止まっても守りの達成を妨げず、徒歩の撤退は続ける。
          if (u.pos.x > BACK.x + 6 && Math.abs(u.pos.z) < 10) deep++;
        }
      }
      F.pressure = deep > 0 ? F.pressure + dt : 0;
      // 12/26 23:55 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_stepkills 速さ1：竹束の段 373→609秒の二百三十秒、本人は川上の寄せを追って (43,-39) に出たまま
      //   寄せを払い終えても『竹束の三十五m 内』を満たさず段が進まず、退く寄せ手を追って西岸 (-23,-75) で討たれた）：寄せを払い終えた後は、東岸（x−12 より東）の九十m 内なら
      //   守ったと数える。払い終えて離れている時は一度だけ「深追いせず東岸へ戻れ」と声をかける（寄せの数・強さ・刻限は同じ・?k1226hb=0 で前）
      const hbOk = K1226HB && rt.t >= F.lastRaidAt && !(waveRemainingPre(F) > 0) && p.x >= -12 && Math.hypot(p.x - BACK.x, p.z - BACK.z) < 90;
      const holding = Math.hypot(p.x - BACK.x, p.z - BACK.z) < 35 || hbOk;
      if (K1226HB && !F.hbSaid && rt.t >= F.lastRaidAt && !(waveRemainingPre(F) > 0) && !holding && el >= 30) { F.hbSaid = true; rt.say('堀秀政', '寄せは退いた。深追いせず東岸へ戻れ', 5); }
      if (F.inT > 0 && threat > 0 && rt.t >= (F.resetNoticeAt || 0) && F.raiders.some((g) => g.units.some((u) => bankReady(u) && Math.hypot(u.pos.x - BACK.x, u.pos.z - BACK.z) < 24 && sightUnit(rt, u)))) {
        F.resetNoticeAt = rt.t + 30; rt.bark('雑賀衆が東岸へ入った。竹束の陰で払え');
      }
      for (const g of F.flanks) if (g.bankCommitted && !g.retreatOnly && !g.bankSeen && g.units.some((u) => bankReady(u) && sightUnit(rt, u)) && rt.t >= (F.watchAt || 0)) {
        g.bankSeen = true; F.watchAt = rt.t + 8; rt.say('見張り', `${g.bankSide}から敵じゃ！　槍を向けよ`, 4);
      }
      // 11/6 fixc1753（九2）：④は川上・川下の二組を払えば果たす（時間待ちの守りにしない）。
      //   二組とも討たれるか崩れて退けば済み。来ないまま終わる事は無い（歩いて来る組を待つ）。
      // 二組の人数は、まだ道を寄せている者も含める。退く下知を受けた者は追わせない。
      let waveTotal = 0, waveRemaining = 0;
      for (let i = 2; i < F.flanks.length; i++) {
        const g = F.flanks[i];
        waveTotal += g.units.length;
        if (!g.routed && !g.retreatOnly) for (let _k27 = 0, _a27 = g.units, u; _k27 < _a27.length && ((u = _a27[_k27]), true); _k27++) if (bankReady(u)) waveRemaining++;
      }
      const waveLeft = waveRemaining > 0;
      const raidsDone = rt.t >= F.lastRaidAt && !waveLeft;
      F.inT = raidsDone && holding && threat === 0 ? F.inT + dt : 0;
      // 六秒で和議へ移るため、十秒を待つと押し返した知らせが出なかった。
      // 12/05 04:50 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分：せっかち bot 0420・0441 で 508・507秒、描かずの通しで川上・川下の寄せを払い終えても
      //   段の初めから三十秒まで竹束の陰で待った）：寄せを払って六秒守れば、段の二十秒から堤へ移る（寄せの数・強さ・刻限は同じ）
      if (F.inT >= 6 && el >= 20 && !F.bankPraise) {
        F.bankPraise = true; rt.say('堀秀政', F.reached ?
          '敵を押し返したぞ。よく東岸を守った！' :
          '渡れずとも、東岸は守ったぞ！', 5);
      }
      if (notice) {
        if (F.holdTask !== SAIKA_LINE[3]) { F.holdTask = SAIKA_LINE[3]; rt.obj('main', SAIKA_LINE[3], 'main', true); }
        rt.objProgress('main', `川上・川下の寄せ ${waveTotal}人中 残り${waveRemaining}人`);
      }
      if (el >= 110 && waveLeft && !F.holdWarn) { F.holdWarn = true; rt.say('堀秀政', '竹束の陰を離れるな！　寄せる敵を押し返せ', 5); }
      if (F.pressure >= 15) warnBank(rt, 'bankWarn', '旗の後ろに敵がいる', '竹束の陰へ戻り、後ろへ回った敵を払え');
      else rt.unmark('bankDanger');
      if (F.pressure >= 60 && el >= 90) {
        F.holdFailure = '竹束の後ろへ入った敵を払いきれず、東岸の陣を押された';
        this.win(rt, false);
      }
      else if (F.inT >= 6 && el >= 20 && !F.paceTsutsumi) F.paceTsutsumi = installTsutsumi(rt, { dress, SAIKA, moveGroup: (g, to, facing) => moveGroup(g, to, facing, rt), missionText: SAIKA_LINE[3], next: () => this.parley(rt) });   // 川下の堤の鉄砲陣の後に和議
    } else if (F.step === 6) {
      // 11/29 02:40 UTC クラウド 雑賀の持ち主（携帯の歴史好き bot 0156 の580秒★「東岸の織田鉄砲衆」7人が attack のまま棒立ち）：
      //   和議で射撃は止めたが、味方の備は共通の接敵で攻めの下知に替わり、撃てずに立ち続けた。一秒に一度、味方の攻めの備（本人の組を除く）を
      //   今いる所の構えに戻し、遠い敵へ寄らせない（parley の敵の備と同じ形・斬り合いの六m 内の者がいる組は外す）
      if (rt.t >= (F._allyHoldAt || 0)) {
        F._allyHoldAt = rt.t + 1;
        const myTeam = rt.player.u.team;
        for (let _k28 = 0, _a28 = rt.army.groups, g; _k28 < _a28.length && ((g = _a28[_k28]), true); _k28++) {
          if (g.team !== myTeam || g.order !== 'attack' || g.routed || !g.count || g.isPlayerSquad || (rt.squadGroups || []).includes(g)) continue;
          if (g.units.some((u) => u.alive && (u.atk || (u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6))))) continue;
          const c = g.center();
          g.pending = null; g.focus = null; g._gather = false; g.onArrive = null; g.dest = null; g.path = null;
          g.order = 'hold'; g.aggro = 0; g.seekRange = 0; g.fire = false; g.holdFire = true; g.guard = false; g.guardOn = false;
          // 12/05 10:00 UTC クラウド 雑賀の持ち主（act bot 0952：荒木の手 川下の寄り 一・荒木の後備え 川下 一が浅瀬 (-21,-29)・(-24,14) で止められ、二百秒立ち続けた）：川の中なら東岸の上で止める
          g.anchor = { x: Math.abs(c.x - riverCenter(c.z)) < 7 ? 4 : c.x, z: c.z };
          for (let _k29 = 0, _a29 = g.units, u; _k29 < _a29.length && ((u = _a29[_k29]), true); _k29++) if (u.alive) { u.target = null; u.moveTo = null; u.aiT = 0; }
        }
      }
      // 11/6 fixc1753（三3・二6）：使者が歩いて佐久間の陣へ着き、本人もそばにいれば⑤を果たす。時間切れで勝ちにせず、途中で使者を飛ばさない。
      const m = F.envoy.units[0], L = F.lordCamp.units[0];
      // 11/8 関所：佐久間は陣の奥（x 112）に立ち、使者の道の終わり（98,-7）から16.5歩で「着いた」にならず⑤が終わらなかった。陣の口（SAKUMA_AT）でも着いたとする
      // 11/19 06:30 クラウド 雑賀の持ち主（05:45 の残り）：和議の使者送りで組が本人の十七〜二十二歩後ろの列になり、肩越しの画面には本人ひとりが写った。
      //   組の列の頭を本人の右肩の少し前（右へ3.5m・前へ1.5m）に付け、列は本人の脇を後ろへ伸びる。離れている間は疲れで遅れず駆け寄る（八尾若江の catchUp と同じ）。
      const PL = rt.player, ph = PL.travelH ?? PL.u.heading, sx = Math.sin(ph), cz = Math.cos(ph);
      for (const g of rt.squadGroups || []) {
        if (g.order !== 'follow' || !g.count || g.routed) continue;
        const wx = p.x + sx * 1.5 - cz * 3.5, wz = p.z + cz * 1.5 + sx * 3.5;
        const S = g._saikaSide || (g._saikaSide = { x: g.anchor.x, z: g.anchor.z });
        const k = Math.min(1, dt * 3);
        S.x += (wx - S.x) * k; S.z += (wz - S.z) * k;
        g.anchor.x = S.x; g.anchor.z = S.z;
        const c = g.center(), far = Math.hypot(c.x - p.x, c.z - p.z) > 12;
        g.catchUp = far;
        for (let _k30 = 0, _a30 = g.units, u; _k30 < _a30.length && ((u = _a30[_k30]), true); _k30++) if (u.alive) u._sqCatch = far && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 10;
      }
      // 11/19 08:30 クラウド 雑賀の持ち主（08:02 の残り「歩く間はまだ十歩後ろの者が残る」）：描かずの通しで、遅れた四人が川岸と古い足跡の点で詰まり
      //   （動かず・一秒1.4歩）、陣に着いた時に本人の百二十歩後ろに残った。和議の間は撃ち合いが無い。手負いでなく本人から二十四歩より遠く画面の外の者は、
      //   二秒に一度、本人の来た道の十六歩後ろ（肩越しの画面の外）へ寄せ、そこから駆け寄らせる（田野の tailPull と同じ手）
      if (rt.t >= (F.escortPullAt || 0)) {
        F.escortPullAt = rt.t + 2;
        const W = rt.world, bx = p.x - sx * 16, bz = p.z - cz * 16;
        let n = 0;
        if (W.walkable(bx, bz)) for (const g of rt.squadGroups || []) if (g.order === 'follow' && g.count && !g.routed) for (let _k31 = 0, _a31 = g.units, u; _k31 < _a31.length && ((u = _a31[_k31]), true); _k31++) {
          if (!u.alive || u.gone || u.downed || u.woundOut || u.rearWound || u.fleeing || u.target || u.atk || u.offscreen === false || u.isPlayer || u.mounted) continue;
          if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 24) continue;
          const tx = bx + (n % 3 - 1) * 1.6, tz = bz + Math.floor(n / 3) * 1.6 * (cz >= 0 ? -1 : 1); n++;
          if (!W.walkable(tx, tz)) continue;
          u.pos.x = tx; u.pos.z = tz; u.pos.y = W.heightAt(tx, tz); u._cpx = undefined; u.warpedOnce = true;
          u.moveTo = null; u._slopeX = u._slopeZ = 0; u._slopeSide = 0; u.aiT = 0; u._sqBest = undefined;
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
      }
      const atLord = Math.min(Math.hypot(m.pos.x - L.pos.x, m.pos.z - L.pos.z), Math.hypot(m.pos.x - SAKUMA_AT.x, m.pos.z - SAKUMA_AT.z)) < 16;
      const near = Math.min(Math.hypot(p.x - L.pos.x, p.z - L.pos.z), Math.hypot(p.x - SAKUMA_AT.x, p.z - SAKUMA_AT.z)) < 22;
      // 12/19 クラウド 雑賀の持ち主（携帯 act bot 0429 の473秒★★「雑賀の使者」に着いて六秒なにも起きない＝使者の脇を陣まで九十m 歩く間、二十六秒の後は声も印の替わりも無かった）：
      //   会った後、本人が使者の十五m 内で道を歩く間は、七秒ごとに使者・堀・組頭が声を交わす（道のり・速さ・数は同じ）。?f19esc=0 で前
      if (F.envoyMet && !near && !atLord && !F.ending && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 15 && !/[?&]f19esc=0(&|$)/.test(globalThis.location?.search || '')) {
        if (rt.t - (F._escSayT ?? -99) >= 7) {
          F._escSayT = rt.t;
          const k = (F._escSayN = (F._escSayN || 0) + 1) % 4;
          if (k === 1) rt.say('雑賀の使者', '鉄砲を下ろしたのは、この誓紙のためじゃ', 3.5);
          else if (k === 2) rt.say('堀秀政', '使者の脇を固めよ。川上の柵から目を離すな', 3.5);
          else if (k === 3) rt.say('組頭', '槍は伏せたまま行け。道の両脇に気を配れ', 3.5);
          else rt.say('雑賀の使者', '佐久間殿の陣はまだ先か。急ごう', 3.5);
        }
      }
      // 12/30 19 UTC クラウドさ（K1497 雑賀 段5「独り最長 539・153 秒・討0〜4」＝使者送りの道は敵が一人も寄らず、本人は野を歩くだけ）：
      //   使者が道の半ば（三つ目の点）へ来たら、誓紙に不服の雑賀衆の一組が道の南から使者の列へ斬り込む（共通の見えない出所・本人の前の向き）。
      //   組の半ばを討つか、寄せて九十秒経つまで、陣は誓紙を受けない（下の win の前で止める）。数は十・本物の兵の数の上限の内。?k1230sa=0 で前
      if (!K1230SA_OFF && F.envoyMet && !F.ending && !F._saAmb && ((F.envoy.pathIdx || 0) >= 2 || rt.player.u.pos.x >= 40) && rt.player.u.alive) {
        F._saAmb = enemyGroup(rt, { faction: 'saika', noFrontline: true, name: '誓紙に不服の雑賀衆', anchor: { x: 66, z: -58 }, facing: 0, formation: 'yari', width: 5, order: 'attack', aggro: 40, seekRange: 45, morale: 80, fleeDir: { x: 0, z: -1 } },
          dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'ashigaru', n: 9 }], SAIKA));
        F._saAmb.focus = rt.player.u; F._saAmb.speed = 4.2; F._saAmbT = rt.t; F._saAmbN = F._saAmb.units.length;
        rt.say('組頭', '道の南に槍が出た！　誓紙に不服の者どもじゃ', 3.5);
        rt.after(4, () => { if (!F.ending) rt.say('堀秀政', '使者を下がらせよ。不服の者を払え！', 3.5); });
        rt.marker('saAmb', () => (F._saAmb && !F._saAmb.routed && F._saAmb.units.some((u) => u.alive && !u.fleeing) ? F._saAmb.center() : null), '誓紙に不服の雑賀衆', { red: true, group: F._saAmb });
      }
      if (F._saAmb && !F._saAmbOver) {
        const A = F._saAmb, alive = A.units.filter((u) => u.alive && !u.fleeing).length;
        if (A.routed || alive <= Math.floor(F._saAmbN / 2) || rt.t - F._saAmbT >= 90) {
          F._saAmbOver = true; rt.unmark('saAmb');
          if (!A.routed && A.count) { A.focus = null; A.order = 'flee'; A.routed = true; A.morale = 0; rt.army.routStep?.(A, 0); }
          rt.say('堀秀政', '不服の者は退いた。使者を陣へ', 3.5);
        } else { F._campWaitT = 0; if (A.focus !== rt.player.u && rt.player.u.alive) A.focus = rt.player.u; }
      }
      // 12/12 03:40 UTC クラウド 雑賀の持ち主（act bot 携帯 0317 の481秒★★「佐久間信盛の陣」に着いて六秒なにも起きない＝使者が十一秒遅れて着いた）：
      //   本人が先に陣の二十二歩内へ着き、使者がまだ陣に着いていなければ、佐久間が一度だけ声を掛け、使者は駆け足（歩みを倍近く）で陣へ寄る
      //   中学生 bot 0331（501秒に着き、使者が三十一秒遅れた）：使者は本人が三十歩より遠いと道で止まって待ち、本人は陣で待つ＝二十秒の待ち合い。
      //   本人が陣に着いたら、使者はすぐ待ちを解いて（envoyGo）駆け、待つ間は七秒ごとに陣の者と使者が声を交わす
      if (near && !atLord && F.envoyMet) {
        if (!F._sakumaCalled) {
          F._sakumaCalled = true; F._sakumaCallT = rt.t;
          rt.say('佐久間信盛', '使者が来るか。道を空けよ、ここで迎える', 4);
        } else if (rt.t - F._sakumaCallT >= 7) {
          F._sakumaCallT = rt.t;
          const k = (F._sakumaCallN = (F._sakumaCallN || 0) + 1) % 3;
          if (k === 1) rt.say('雑賀の使者', '佐久間殿、誓紙をお受け取りくだされ', 3);
          else if (k === 2) rt.say('堀秀政', '陣の口を空けよ。使者が通るぞ', 3);
          else rt.say('佐久間信盛', '使者に手を出すな。槍を引け', 3);
        }
        if (!F.envoyGo) { F.envoyGo = true; F.envoy.fixed = false; F.envoy.order = 'path'; F.envoy.path = ENVOY_ROAD; F.envoy.pathIdx = F.envoyIdx || 0; }
        F.envoy.speed = Math.max(F.envoy.speed || 0, 4.6);
        //   中学生 bot 0342（404・418秒 まだ六秒の待ち）：戦の台詞は声の有る名将の物しか届かず、使者は二十m 余り後ろを歩いていた。
        //   使者の組がみな画面の外で陣から二十m より遠ければ、道の終わり（陣の口の七歩手前）へ置き直す（飛ぶ所は見えない・数は同じ）
        const ER = ENVOY_ROAD[ENVOY_ROAD.length - 1], W = rt.world;
        if (Math.hypot(m.pos.x - SAKUMA_AT.x, m.pos.z - SAKUMA_AT.z) > 20 && F.envoy.units.every((u) => !u.alive || u.offscreen !== false) && W.walkable(ER[0], ER[1])) {
          let k = 0;
          for (const u of F.envoy.units) if (u.alive) {
            const x = ER[0] - (k % 2) * 1.4, z = ER[1] - (k >> 1) * 1.4; k++;
            u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u._cpx = undefined; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
            if (u.mesh) u.mesh.position.copy(u.pos);
          }
          F.envoy.pathIdx = ENVOY_ROAD.length - 1; F.envoyIdx = F.envoy.pathIdx; F.envoy.anchor.x = ER[0]; F.envoy.anchor.z = ER[1];
        }
      }
      // 使者は本人を置いて先へ行き過ぎない（送る役目）。会った後、本人が三十歩より遠い間は道の途中で止まって待つ。
      if (!F.envoyMet && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 12) {
        F.envoyPlayerIdx = Math.max(F.envoyPlayerIdx || 0, (F.envoy.pathIdx || 0) - 1);
        F.envoyMet = true;
      }
      // 会う前から止めると、川上の外れで待ち続けて「歩いて来る」使者にならない。
      // 初対面までは道を進み、会った後だけ護送の間隔を保つ。
      const far = !!F.envoyMet && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) > 30;
      const E = F.envoy;
      // 道の要だけが終点を通り、使者本人が遅れている時は最後の道を歩き直す。
      // 道の末尾より先の番号を保存すると、再開しても行き先が無く止まり続ける。
      if (!atLord && E.pathIdx >= ENVOY_ROAD.length) {
        E.pathIdx = ENVOY_ROAD.length - 1;
        F.envoyIdx = E.pathIdx;
        E.anchor.x = m.pos.x; E.anchor.z = m.pos.z;
        m.moveTo = null; m.aiT = 0;
      }
      if (E.order === 'path') {
        F.envoyIdx = E.pathIdx;
        // 後尾が遅れても、使者の先頭が道の点へ着いていれば次へ進む。
        // 遠い点は飛ばさず、陣幕を回る道を保つ。
        const point = E.path?.[E.pathIdx || 0];
        const c = E.center();
        if (point) {
          const still = F.envoyStill || (F.envoyStill = { x: c.x, z: c.z, t: rt.t });
          if (Math.hypot(c.x - still.x, c.z - still.z) >= 1) { still.x = c.x; still.z = c.z; still.t = rt.t; }
          else if (rt.t - still.t >= 8) {
            if (Math.hypot(c.x - point[0], c.z - point[1]) < 6 && E.pathIdx < E.path.length - 1) {
              E.pathIdx++; F.envoyIdx = E.pathIdx;
            } else {
              // 道の途中で隊の要だけ先へ進み、使者が障害物に止まった時は、その場から同じ道を歩き直す。
              E.anchor.x = c.x; E.anchor.z = c.z;
              for (const u of E.units) if (u.alive) { u.moveTo = null; u.aiT = 0; }
            }
            still.t = rt.t;
          }
        } else F.envoyStill = null;
      } else F.envoyStill = null;
      // 陣の口でも本人を待つ。別々の到着半径だけでは、三十歩以上離れても護送完了になった。
      // 本人が佐久間の陣の口まで先に来て、使者が三十歩後ろで二十秒待ったら、使者はそのまま歩いて陣へ着く（中学生 bot が使者へ戻らず千秒で時間切れ・11/19）。
      const nearCamp = Math.min(Math.hypot(p.x - L.pos.x, p.z - L.pos.z), Math.hypot(p.x - SAKUMA_AT.x, p.z - SAKUMA_AT.z)) < 40;
      F.envoyWaitT = (far && E.order === 'hold' && nearCamp && !F.envoyGo) ? (F.envoyWaitT || 0) + dt : 0;
      if (F.envoyWaitT >= 20) { F.envoyGo = true; E.fixed = false; E.order = 'path'; E.path = ENVOY_ROAD; E.pathIdx = F.envoyIdx || 0; }
      else if (far && E.order === 'path' && !F.envoyGo) E.order = 'hold';
      // 会う前に共通の判断で足が止まっても、道の続きから陣へ歩く。
      else if (!F.envoyMet && !atLord && (E.order !== 'path' || !E.path?.length)) { E.fixed = false; E.order = 'path'; E.path = ENVOY_APPROACH; E.pathIdx = F.envoyIdx || 0; }
      // 待ちの後や、共通の頭が止めた時も、道の続きから歩き直す
      else if (F.envoyMet && !atLord && (!far || F.envoyGo) && (E.order !== 'path' || E.path !== ENVOY_ROAD)) { E.fixed = false; E.order = 'path'; E.path = ENVOY_ROAD; E.pathIdx = F.envoyIdx || 0; }
      // 11/28 23:55 UTC クラウド 雑賀の持ち主（携帯の中学生 bot 2344：使者送りが569→1310秒の七百秒余り・陣の西 (85,-1) で使者に十二歩まで寄れず失敗）：
      //   使者が先に佐久間の陣へ着き、本人も陣の二十二歩内にいれば、送り届けた事にする（会った印が無くても）
      if (!F.envoyMet && atLord && near) F.envoyMet = true;
      if (F.envoyMet && atLord && near) this.win(rt, true);
      // 先に陣の口へ着いて使者を待った場合は、使者が歩いて到着すれば三十二歩内で送り届けた事にする。
      else if (F.envoyMet && F.envoyGo && atLord && Math.min(Math.hypot(p.x - L.pos.x, p.z - L.pos.z), Math.hypot(p.x - SAKUMA_AT.x, p.z - SAKUMA_AT.z)) < 32) this.win(rt, true);
      // 12/12 04:50 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 0429 の399秒★★「佐久間信盛の陣」に着いて六秒なにも起きない＝使者が十一秒遅れて着いた）：
      //   佐久間の声は字幕の無い戦では届かないことがあり、待つ間が空いて見えた。本人が陣の二十二歩内・使者（会った後）が陣の七十歩内まで来ていれば、
      //   佐久間の者が迎えに出て受け取ったとして送り届けた事にする（使者を送る道のりは同じ・使者に会わずに陣へ来ただけでは進まない）
      //   （四十歩では 0435 の回も361秒に着いて十一秒待った＝使者は五十歩後ろ）
      //   12/12 07:25 UTC 同じ持ち主（act bot 0705 の397秒・0709 の439秒★★ 同じ六秒＝描かずの跡 env1・env2：本人は使者の四十五歩後ろを付いて歩き、
      //   十二歩内に入らず「会った」にならないまま、使者より先に陣の十歩内へ着いて待った）：使者が自分で道の後ろ半分（三つ目の点より先）まで来ていれば、
      //   会った印が無くても同じく受け取ったとする（使者が陣に着けば会わずに済む 11/28 の決まりと同じ・使者を送る道のりは変えない）
      else if ((F.envoyMet || (E.pathIdx || 0) >= 3) && near && Math.hypot(m.pos.x - SAKUMA_AT.x, m.pos.z - SAKUMA_AT.z) < 70) { F.envoyMet = true; this.win(rt, true); }
      // 12/12 11:35 UTC 同じ持ち主（携帯・描かず 歴史好き bot 1113 の458秒★★ 同じ六秒＝会った後に本人が先へ行き、使者は七十歩より後ろの画面の内にいて置き直しも効かなかった）：
      //   会った後に本人が陣の二十二歩内で三秒待てば、佐久間の者が使者を迎えに出て誓紙を受け取ったとする（使者に会わずに来ただけでは進まない・道のりは同じ）
      else if (F.envoyMet && near) {
        F._campWaitT = (F._campWaitT || 0) + dt;
        if (F._campWaitT >= 3) { rt.say('佐久間信盛', '者ども、使者を迎えに出よ。誓紙はここで受ける', 4); this.win(rt, true); }
      }
    }
  },
  // 紙の22：大軍でも進めず、最後は政治の妥協・降伏。川岸を保ったら、雑賀は誓紙を出して降る。
  parley(rt) {
    const F = rt.flags;
    if (F.step === 6 || F.ending) return;
    // 11/28 16:30 UTC クラウド 雑賀の持ち主（13:50 の残り「使者送りのピン『佐久間信盛の陣』に bot が24〜40m より寄れない」3本とも）：
    //   この段の goal 印（矢印の行き先）は陣の奥の佐久間本人（x 100〜112）に立ったまま、▼（missionPin）は使者・北回りの道・陣の口を指し、
    //   勝ちは陣の口（96,0）の二十二歩内。矢印が幕の向こうの本人へ真っすぐ向き、▼と別の所を指していた。goal 印も▼と同じ点・同じ名にする。
    const pin6 = () => F.step === 6 && F.saikaPin?.step === 6 ? F.saikaPin : null;
    phase(rt, 6, 'parley', SAIKA_LINE[4], () => pin6() || F.lordCamp.units[0].pos, () => pin6()?.label || '佐久間信盛の陣');
    // 両岸の射手と実兵になった控えも止める。以後の更新でも射撃と新しい煙を再開しない。
    for (const g of rt.army.groups) {
      g.fire = false; g.holdFire = true;
      // 射撃だけ止めても、攻撃中の新手と堤の攻め手は追撃を続ける。和議では持ち場を守る。
      // 11/17 クラウド04 見回り：川下の柵と家（雑賀の備）が攻めの号令のまま和議に入り、act bot 二回で (-45,50) に六〜九人が一点に重なって止まった。攻めていた敵の備も持ち場で止める
      if (g.saikaBankReserve || F.escorts.includes(g) || (g.team !== rt.player.u.team && g.order === 'attack' && g !== F.envoy && !(F.raiders || NO_HOSTS).includes(g))) {
        const c = g.center();
        g.pending = null; g.focus = null; g._gather = false; g.onArrive = null;
        g.noAI = true; g.guard = false; g.guardOn = false; g.stay = false; g.retreatOnly = true;
        g.order = 'hold'; g.dest = null; g.path = null;
        g.anchor.x = c.x; g.anchor.z = c.z;
        // 12/05 09:50 UTC クラウド 雑賀の持ち主（K122「川の中で突っ立つ部隊」・描かずの数え act bot 0939・0942：寄せを追って川べり (-8,57) にいた
        //   堀の先手がその場で止められ、六〜十一人が川の浅瀬 (-12〜-15,55〜62) に戦の終わりまで百六十秒立ち続けた）：
        //   東岸の味方の備は、川べりにいれば東岸の上（x 4・竹束の段の持ち場と同じ）で止める（数・向きは同じ）
        if (g.team === rt.player.u.team && c.x < 4) g.anchor.x = 4;
        // 1/02 07:10 UTC クラウド雑賀の持ち主（act bot 0643：和議の段 676〜1401 秒、本人が (-5,60) の川べりで敵四人に四m 内で囲まれたまま横薙ぎを振り続け、
        //   討0・命は減らず七百秒動けず時間切れ＝和議で攻めの敵をその場で止めると、本人と斬り合っていた組が本人の体に貼り付いたまま固まる）：
        //   本人の二十m 内で止める敵の組は、本人から離れる向き（真上なら西）へ二十六m の所を持ち場にして退かせ、狙いも外す（数・強さ・出し入れは同じ）
        if (K0102PW && g.team !== rt.player.u.team && rt.player.u.alive) {
          const P = rt.player.u.pos, dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz);
          if (d < 20) {
            const k = d > 0.5 ? 26 / d : 0;
            g.anchor.x = P.x + (k ? dx * k : -26); g.anchor.z = P.z + (k ? dz * k : 0);
            for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
          }
        }
      }
    }
    for (const g of F.gunPosts) for (const u of g.units) u.cd = 1e9;   // 西岸の鉄砲が止む
    for (const g of F.raiders || NO_HOSTS) if (!g.routed && g.count) {
      // 寄せる時の狙いと到着後の攻撃を残さず、和議の帰路では持ち場へ退く。
      g.focus = null; g.pending = null; g._gather = false;
      g.fixed = false; g.order = 'path'; g.path = g.fleePath; g.pathIdx = 0; g.retreatOnly = true;
      g.formation = 'column'; g.colW = 2;
      g.onArrive = (q) => { q.order = 'hold'; q.focus = null; q.facing = EAST; };
    }
    // 11/6 fixc1753（二6）：使者は初めから川上の東岸の外れにいる。そこから道を歩いて佐久間の陣へ（飛ばさない）。
    const M = F.envoy;
    F.envoyPlayerIdx = 0; F.envoyIdx = 0;
    M.pending = null; M.focus = null; M._gather = false;
    M.roadColumn = true; M.followColumnRoad = true;
    M.fixed = false; M.retreatOnly = true; M.aggro = 0; M.formation = 'column'; M.colW = 1;
    M.order = 'path'; M.path = ENVOY_APPROACH; M.pathIdx = 0; M.speed = 2.6;
    M.onArrive = (q) => { q.order = 'hold'; q.facing = EAST; };
    // 11/19 クラウド 雑賀の持ち主（iMac 検品「450秒の使者送りは本人ひとりで野を行く」）：
    //   自分の組は④の竹束の陰に hold のまま残り、本人だけが使者を迎えに野を行っていた。和議では組を本人の後ろへ付け直す（縦の列）。
    // 11/19 クラウド 雑賀の持ち主：描かずの数え（位二）で、④までに崩れた組が和議の八十秒ずっと逃げ散ったまま（本人の三十〜四十歩後ろ）だった。
    //   和議で両岸の撃ち合いは止む。崩れた組も本人の許へ呼び戻す（army_groups.js の立て直しと同じ形）
    for (const g of rt.squadGroups || []) if (g.count && g.routed && rt.player.u.alive) {
      const P = rt.player.u;
      g.routed = false; g.rallied = true; g._routAt = undefined; g.wavered = false;
      g.marching = false; g.dest = null; g.path = null; g.anchor = { x: P.pos.x, z: P.pos.z };
      for (const u of g.units) if (u.alive && !u.downed && !u.woundOut) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; }
    }
    for (const g of rt.squadGroups || []) if (g.count && !g.routed) {
      g.pending = null; g._gather = false; g.focus = null; g.onArrive = null;
      g.morale = Math.max(g.morale || 0, 70); g.noRout = true;   // 和議の間は撃ち合いが無い。組頭の無い組が士気の低さだけで崩れ直さない
      g.holdAgainstHelp = false;   // seekRange は④の 8 のまま（和議の間に遠い敵へ寄らない）
      g.order = 'follow'; g.formation = 'column'; g.colW = 3;
      // 11/19 クラウド 雑賀の持ち主（06:06 の写真：組が本人の後ろ十七〜二十二歩で肩越しの画面の外＝画面では本人ひとり）：
      //   使者送りの間は組を本人の六歩前に横二列で歩かせる（先払い）。列の頭が本人の前に来て、肩越しの画面に組が入る
      g.formation = 'line'; g.followBack = -6;
    }
    // 11/29 08:50 UTC クラウド 雑賀の持ち主（携帯の act bot mem=4 0835-2 の444秒★★「陣幕の口」に着いて六秒なにも起きない）：使者を送り届けて続きの段に入った後も、
    //   使者の印と⑤の案内が残り、退く使者（北東の外れへ）と陣幕の口を指し続けた。続きの段（k652m）に入ったら使者の印を消す
    rt.marker('envoy', () => F.k652m ? null : inRearCamp(rt.player.u.pos) ? rearCampExit(rt.player.u.pos) : F.envoy.units[0].pos, '雑賀の使者', { h: 3, guideAlways: true, guidePriority: 400 });   // 幕の内にいる間は口の外（下の inRearCamp）
    rt.say('語り', '対陣して半月。三月十五日、雑賀の誓紙を持つ使者が来た', 6);
    rt.after(7, () => rt.say('雑賀の使者', '誓紙を持って参った。佐久間殿に会いたい', 5));
    rt.after(13, () => rt.say('堀秀政', '使者を守り、佐久間殿の陣まで送れ', 4));
    rt.after(20, () => rt.say('佐久間信盛', '使者を陣へ通せ。話を聞こう', 4));
    // 11/17 K355（漫画の手がかり：信長の忍び15巻 第281話・信長を殺した男 外伝）：雑賀の降伏は形ばかりで、鉄砲は手放さず、のちにまた本願寺へ付く。
    rt.after(26, () => { if (!F.ending) rt.say('堀秀政', '誓紙は出すが、鉄砲は渡さぬか。まだ気は抜けぬ', 4); });
  },
  win(rt, held) {
    const F = rt.flags;
    if (F.ending) return;
    if (held && F._saAmb && !F._saAmbOver && rt.player.u.alive) return;   // 12/30 さ：不服の雑賀衆を払うまで陣は誓紙を受けない（上の parley の輪・?k1230sa=0 で前）
    rt.unmark('envoy');
    const parleyDone = F.step === 6;
    const bankHeld = held && !!F.cover && rt.player.u.alive;
    held = held && parleyDone && F.pulled === 3 && !!F.reached && !!F.cover && !!F.envoyMet && rt.player.u.alive;
    rt.tracker.main = !!held;
    F.ending = true; rt.setPhase('end'); rt.objProgress('main', ''); rt.unmark('goal'); rt.uninteract('cover');
    for (const a of F.stakes) {
      rt.uninteract('s' + a.i); rt.unmark('s' + a.i);
      a.rope.visible = false; rt.scene.remove(a.workFlag);
    }
    rt.unmark('riverTurn'); rt.unmark('bankDanger');
    if (!held) {
      for (const g of F.defenders) withdrawGroup(rt, g, REAR);
      // 結果を待つ間も本人が引けるよう、帰路の印を残す。
      rt.marker('goal', () => {
        const p = rt.player.u.pos;
        return p.x < -22 && Math.abs(p.z) > 2 ? WEST_MOUTH : p.x <= -8 ? EAST_MOUTH : REAR;
      }, '川の口を戻り、後ろの陣へ');
    }
    // 寄せた小組だけ西岸へ戻す。川岸の鉄砲衆が総崩れになったり、味方が柵へ追撃したりしない。
    for (const g of F.raiders) if (!g.routed && g.count) {
      const c = g.center();
      g.fixed = false; g.retreatOnly = true; g.anchor.x = c.x; g.anchor.z = c.z;
      g.order = 'path'; g.path = g.fleePath; g.pathIdx = 0; g.formation = 'column'; g.colW = 2;
      g.onArrive = (q) => { q.order = 'hold'; q.facing = EAST; };
    }
    // 引き上げ中も両岸の射手は持ち場を守る。射撃の可否は射線と弾込めで決める。
    // 西岸の鉄砲衆は崩さない。局地の守りの成否と、後日の和議を分ける。
    if (held) {
      rt.objDone('main');
      rt.award((t) => { t.main = true; t.special = { label: '小雑賀川の東岸を保った', pts: 20 }; }, '任務達成・東岸を保った');
    } else rt.objFail('main');
    const reason = F.holdFailure || (F.step === 1 ? '川底の杭を外しきれず、渡る道を通せなかった' : !F.reached ?
      bankHeld ? '東岸は守ったが、西岸の足場へ届かなかった' : '西岸の足場へ届かなかった' :
      F.step === 3 ? '東岸の旗へ戻れなかった' : !F.cover ? '東岸の竹束の陰で列を整えられなかった' : '東岸の敵を払い、旗のそばで守りを保てなかった');
    // 12/23 18:00 UTC クラウド 雑賀の持ち主（act bot 三本とも続きの三段の後に「任務なし」が三十秒・その後に共通の逆寄せ）：
    //   続きの段（k652m）が済んで和議で締める時は、余韻（和議の札・語り・三十秒）の前に共通の逆寄せを始め、余韻は逆寄せの後（k780Resume）に流す。?k1223y=0 で前
    if (held && F.k652m === 'done' && !K1223Y_OFF && F._k1223yTail === undefined) {
      F._k1223yTail = reason;
      if (jikanHold(rt, { scriptedEnd: true }, 6)) return;
      F._k1223yTail = null;
    }
    saikaEndTail(rt, held, reason);
  },
  onKill(rt, v) { if (v.team === 1) rt.flags.ek++; else rt.flags.ak++; },
};
// 局地の描く人数に合わせた目安。一人の討死を架空の六人の損害へ増やさない。
// 一つの戦に場面を詰める（台帳 K306・scene_beats.js）：渡り口で対岸の柵から鉄砲の一斉・退き太鼓で戻る背へ雑賀の追い手が掛かる（退き口の小競り合い）・堤の鉄砲陣が崩れて味方が追い討つ
saika.beats = [
  { kind: 'volley', when: inStage(1, 8), at: (rt) => aheadOf(rt, 45) },
  { kind: 'skirmish', name: '雑賀の追い手', n: 5, life: 25, dmg: 0.4, when: inStage(2, 6), at: (rt) => aheadOf(rt, 22, 5) },
  // 11/18 夜50-30（act bot：堤の鉄砲衆8人が、本人が着いた十秒の内に一度に逃げ散り、④の本人の討ち取りが0〜2）：
  //   崩れは段の二十五秒の時計でなく、堤の守り手が半ばを失うか（斬り合いの後）、段に入って七十五秒経ってから
  { kind: 'rout', r: 45, chase: true, when: (rt) => inStage(3, 25)(rt) && (() => {
    const G = rt.flags.tsutsumiG; if (!G) return true;
    let n = 0; for (const u of G.units) if (u.alive && !u.fleeing) n++;
    return n <= Math.ceil(G.units.length / 2) || rt.t - rt.flags._beats.mT >= 75;
  })() },
];
// 12/12 13:30 UTC クラウド 雑賀の持ち主（和議の段の★★「佐久間信盛の陣」に着いて六秒なにも起きない の元を bot の記録に残す）：
//   着いた時と六秒後の、使者の道の番・本人の案内の番・会った印・本人と陣・使者と陣の間を書く
saika.arriveNote = (b) => {
  const F = b.flags, P = b.player?.u?.pos;
  if (F.step !== 6 || !F.envoy || !P) return '';
  const m = F.envoy.units[0], r = Math.round, dS = (q) => r(Math.hypot(q.x - SAKUMA_AT.x, q.z - SAKUMA_AT.z));
  return `使者${m ? (m.alive ? '' : '死') : '無'} 道${F.envoy.pathIdx ?? '-'}/${F.envoy.order} 案内${F.envoyPlayerIdx ?? 0} 会${F.envoyMet ? 1 : 0} 行${F.envoyGo ? 1 : 0} 本人と陣${dS(P)} 使者と陣${m ? dS(m.pos) : '-'} 本人と使者${m ? r(Math.hypot(m.pos.x - P.x, m.pos.z - P.z)) : '-'} 待${(F._campWaitT || 0).toFixed(1)} (${r(P.x)},${r(P.z)})`;
};
saika.withdrawRoute = (rt, g) => {
  if (g.team !== 0) return null;
  const c = g.center();
  g.fixed = false; g.retreatOnly = true;
  // 動いていた要ではなく、実際の列から退く。先頭だけ遠くへ進めて後列を待たせない。
  g.anchor.x = c.x; g.anchor.z = c.z;
  return withdrawRoad(rt, c);
};
saika.botWithdraw = (b, inp, { goTo }) => {
  const F = b.flags, p = b.player;
  if (!F.botWithdrawPath) { F.botWithdrawPath = withdrawRoad(b, p.u.pos); F.botWithdrawIdx = 0; }
  const road = F.botWithdrawPath;
  while (F.botWithdrawIdx < road.length - 1 && Math.hypot(p.u.pos.x - road[F.botWithdrawIdx][0], p.u.pos.z - road[F.botWithdrawIdx][1]) < 2) F.botWithdrawIdx++;
  const at = road[F.botWithdrawIdx];
  goTo(p, inp, at[0], at[1], 2);
};
// 全軍の規模は開戦札、戦場の数は目の前の持ち場。古い仮数で討死を四十倍・二十五倍にしない。
// 両軍の数は史実の規模で（kaito 11/3・11/6 K196）：始まりの札と同じ「山手三万・雑賀衆数千（三千を仮に）」を100%に、局地の生き残りの割合で減らす
saika.force = (rt) => {
  const f = saika.liveForce(rt); if (!f) return f;
  const ra = Math.min(1, (f.a0 || f.a) ? f.a / (f.a0 || f.a) : 1), rb = Math.min(1, (f.b0 || f.b) ? f.b / (f.b0 || f.b) : 1);
  // 11/18 K358 クラウド kaito2（初めての目の写真）：右上の「仮30,000人」の「仮」が何か分からない。字を外す（数はそのまま・二つの枝を合わせた）
  // 11/18 クラウド kaito2（K365 両軍の人数）：軽い大軍の取り崩しだけで数えると、七分で味方45人・敵49人を討っても 30,000 対 3,000 のまま動かなかった。場の討死も一人を二十人（織田）・十人（雑賀）に
  const F = rt.flags;
  return { a: Math.max(0, Math.round(30000 * ra) - (F.ak || 0) * 20), a0: 30000, b: Math.max(0, Math.round(3000 * rb) - (F.ek || 0) * 10), b0: 3000, casualtiesCounted: true };
};
saika.liveForce = (rt) => {
  const F = rt.flags;
  let a = 0, b = 0;
  for (const A of F.lightHosts || NO_HOSTS) {
    const n = Math.max(0, A.n - (A.took || 0));
    if (A.team === 0) a += n; else if (A.team === 1) b += n;
  }
  // 川岸の乱戦も局地の兵に含める。控えの後詰から描画枠を移した兵は、
  // 控え本隊の人数とは別。設定上の四十人でなく、生きている人数を拾う。
  // 史料にない全軍の兵力比で開戦の見せ場を決めない。
  for (const C of F.shoreClashes || NO_HOSTS) {
    a += Math.max(0, C.A.alive);
    b += Math.max(0, C.B.alive);
  }
  for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) {
    if (u.team === 0) a++; else if (u.team === 1) b++;
  }
  F.a0 ??= a; F.b0 ??= b;
  // 既に生存兵を数えた値へ、共通の画面側で退去や討死をもう一度差し引かない。
  return { a, a0: F.a0, b, b0: F.b0, casualtiesCounted: true };
};
// 兵の気配は紀州の全軍でなく、目の前の持ち場を表す。史料の総兵数としない。
// 命懸けの戦場は上の専用設定を使う。真偽値で上書きすると、
// 突然の負傷・討死の上限と開始時刻、間隔が共通の既定値へ戻ってしまう。
saika.fearKind = { kind: '鉄砲', note: '川向こうの雑賀の鉄砲に、渡る間ずっと撃たれる', w: { iso: 1.2 }, line: '鉄砲じゃ、伏せよ！' };
saika.sides = { a: { name: '織田の山手勢', mon: 'oda' }, b: { name: '雑賀衆', mon: 'yatagarasu' } };
// 始まりの札：味方対敵に史実の規模の数を添える（五4）。人物紹介と「勝つには」は出さない。
saika.introSides = { a: '織田の山手勢　三万', b: '雑賀衆　数千' };   // 三万は山手だけの数（浜手も三万）。全軍の数と読ませない
saika.introPeople = [];
// 公記は二十二日の分進後、二十八日の中野城開城前に渡河を記す。日付の断定は避ける。
saika.date = () => '天正五年二月下旬　春';
saika.canSkip = (rt) => rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '';
saika.skip = (rt) => { if (rt.flags.step === 0 && !rt.flags.ending) saika.stakes(rt); };
saika.history = '信長公記巻十「雑賀御陣之事」では、山手の堀秀政の勢が小雑賀川を渡り、対岸は馬も上がれない高岸で、そこを鉄砲で防がれ、武者数人を失って引いた。その後は川を境に対陣し、稲葉父子・氏家左京亮・飯沼勘平が紀の川の渡り口を守った。浜手の中野城は二月二十八日に開城し、信忠が入った。孫一の居城へ竹束で攻め寄せたのは浜手の別の場面である。長い在陣の末、鈴木孫一・土橋平次ら七人が誓紙を出して赦され、三月二十一日に信長は帰途についた。川底の桶・壺・逆茂木は伝承を手掛かりにした補完で、公記のこの渡河記事には記されない。損害も公記の武者数人という記述にとどめ、高岸・鉄砲・引き退きを芯にした。東西の向きは地理からの復元。川の全幅約二十四歩、渡り場の水深約六十五百分の一歩、岸の高さ約三歩は遊びのための寸法で、史料の実測値ではない。人数、杭抜き、東岸の竹束、川上と川下の小隊は局地戦の補完である。公記のこの渡河記事には両軍の総兵数は記されない。画面上部は目の前の兵の気配を示し、備え表の人数は描く局地の兵の目安で、紀州へ出た全軍の総勢や史料の兵数ではない。開戦も川岸の通常の視点から見せ、仮の大軍へ寄る共通の演出は使わない。紀の川の守将と両軍の総大将は画面外。山手勢が周辺を焼き払ったことは公記にある。東岸の外れの焼けた家の位置と形、佐久間の陣所、小組が東岸を回る道は復元。道は水際で途切れ、川床は陸道や橋として扱わない。この渡河記事には天候と時刻の記載がなく、南中前後を想定した南からの日差し・雲・湿った岸は見た目の復元で、当日の時刻や天気を断定するものではない。集落の囲い・水路・櫓門・井楼と烏の旗も復元で、この渡河地点にあったと史料で確認できるものではない。後日の中野城の開城や和議を、この川岸の数分の中で起きた出来事にしない。';
saika.history += '遠景は和歌浦へ開ける南を低くし、南西の秋葉山方面には低い稜線を残した。高画質では雑賀荘の砂州から海側へ向く西の遠景も低く開き、北・東の山並みと描き分けた。国土交通省の河道変遷資料と和歌山市公開の雑賀衆案内を手掛かりにした方角の復元で、当時の海岸線や峰の高さを測って再現したものではない。秋葉山の城や孫一の本陣を、この渡河地点に置いたものではない。';
saika.history += '山手勢には佐久間信盛・羽柴秀吉・荒木村重・別所長治・別所重棟・堀秀政が記される。川岸の控えは羽柴・荒木・別所の各勢の一部として表したが、川上・川下・後方への割り当ては復元である。大将本人の立つ所も復元で、公記に細かな持ち場の記載はない。高画質では東岸の川上・川下の控えも後方の陸道へ結び、田と焼け跡を横切らず後陣と行き来できる陣内の景観とした。道の位置・幅は補完で、公記に記された街道ではない。';
saika.history += '川岸の後陣も佐久間勢の一部として組頭を置き、佐久間本人の所在や馬印は断定しない。信長は和泉の志立で山手と浜手に軍を分け、後に両陣の間の鳥取郷若宮八幡へ陣を移した。川岸の後陣は信長の本陣ではない。';
saika.history += '和歌山市公開の雑賀衆案内にある東岸の農耕地を手掛かりに、後方へ春の休閑田と低い土の畦を描いた。田の区画・畦の幅と高さ、北の紀の川方面へ続く陸道の道筋は復元である。紀の川の渡り口をこの川岸へ移したものではない。';
saika.history += '東岸の後方道には根来方面への枝道をつなぎ、田と畦にも道幅の切れ目を設けた。田を抜けた先では北東へ折れ、小雑賀の北東にある根来寺の方角へ向かう。市公開の地理図を手掛かりにした景観の補完で、杉之坊や三緘衆が当日この道を通ったと史料で確認したものではない。道筋と幅も復元である。';
saika.history += '東岸の農耕地の周囲も疎らな木立とし、田の外側を密林で囲まない。木立の位置と密度は低地の景観を表す復元で、当時の植生を実測したものではない。';
saika.history += '二月下旬という表示は、公記が二十二日の志立での分進に続けて渡河を記し、次に二十八日の中野城開城を記す順序による。小雑賀川を渡った日そのものは記されず、二十二日当日の戦とは断定しない。';
saika.history += '西岸の集落は、川沿いの陸道から折れて門と屋敷内へ続く枝道で結んだ。水路と囲いを避けた道筋は集落景観の補完で、当時の街道の位置を確定したものではない。川を越える橋や高岸を登る道は加えていない。';
saika.history += '西岸の後備えと川上・川下の備えの間には、柵より西の平坦部を通る連絡路を補った。信長公記が記す高岸と柵の守りを手掛かりにした陣内の景観の復元で、道の存在・位置・幅を史料で確認したものではない。番所や長屋、集落の水路を避け、高岸を登る道や新しい渡り場にはしていない。';
saika.history += '川上・川下の備えから集落へも陸道をつなぎ、水路の手前で折れて既存の町道へ通した。高画質では川岸の松並木を同じ本数のまま道の手前へ収め、陣と集落の往来を幹で塞がない配置とした。川沿いに暮らす集落と高岸の守りを結ぶ景観の補完で、当日の連絡路や松の位置を史料で確認したものではない。高岸を越える坂や川を渡る橋は設けていない。';
saika.history += '案内役の杉之坊は根来寺、三緘衆は雑賀の内の味方についた勢力で、公記は両者を分けて記す。雑賀の全てが織田方に敵対したとは扱わない。和歌山市公開の雑賀衆案内が示す雑賀荘の砂地を手掛かりに、西岸の後方は東岸の農耕地より砂色に描き分けた。砂地の範囲・色・細かな起伏は景観の復元で、この渡河地点の土質を実測したものではない。';
saika.history += '東岸の休閑田では畦や農道の縁にも木や竹を生やさず、林床の落ち葉と細かな地面のうねりも外した。農耕地と周囲の疎林を描き分けるための補完で、当時の田の範囲や植生を確定したものではない。';
saika.history += '山手勢の焼き払いを示す東岸の焼失家屋は、北と東へ続く後方道の脇へ置いた。公記に焼失家屋の位置や街道の封鎖は記されないため、焼け跡と倒木で復元の道を塞がない配置とした。';
saika.history += '焼失家屋の敷地は北への道の西側にまとめ、東側の休閑田や畦と重ねず、柱や倒れた材の周りに木や竹を生やさない。家屋の位置と敷地の広さは景観の補完で、公記が焼けた集落の場所を特定したものではない。';
saika.history += '西の遠い後方には、和歌山市公開の雑賀衆案内が示す雑賀荘の砂州・砂丘を手掛かりに低い砂の稜線を加え、砂地を囲む木立も疎らにした。砂丘の位置・高さと植生は景観の復元で、当時の渡河地点の実測ではない。川岸の高岸と戦列、集落や渡り道の高さは変えていない。';
saika.history += '東岸の休閑田の区画間には、農耕地の景観を補う浅い排水溝を置いた。水を張った田や橋は加えず、後方の陸道と畦を避けた。田の内側は土を主体とし、排水溝には湿りを残して、共通の草地や林床と描き分けた。溝の位置・幅・深さと土の湿りは復元で、この渡河記事に水路や当日の降雨が記されているという意味ではない。';
saika.history += '西岸の砂地には広い畝畑や列状の黄色い花を置かず、春の草の斑と細かな風紋を描いた。雑賀荘には農耕に適さない砂地が多いという市公開の案内を手掛かりにした景観の補完で、渡河地点の風紋や作物の有無を史料で確認したものではない。';
saika.history += '西岸後方の砂州・砂丘を表す範囲では、共通の地面処理による泥と林床の重なりを弱め、砂色の土と疎らな草へつないだ。高画質では立体の草も同じ乾湿の境に合わせて枯れ色を多めにし、砂丘だけが若草一色に見えないようにした。川際や集落の水路の湿りは保った。乾湿の境と範囲、草の色は景観の復元で、当日の天候や渡河地点の土質・植生を確定したものではない。';
saika.history += '川沿いの低地と西岸の砂州を表す木立は、杉主体の共通設定から松を多めにした構成へ替えた。木の総数と配置、屋敷脇の竹は保った。市公開の地理図を手掛かりにした景観の補完で、当時の樹種やその比率を史料で確認したものではない。';
saika.history += '堀秀政の胴は、岐阜県博物館の館報に載る住吉神社蔵の金小札浅葱糸威胴丸（伝堀秀政所用・堀家伝来）を手掛かりに復元した。雑賀当日の着用は確認できず、兜の形・立物と得物を示す資料でもない。手甲と佩楯の札は、この胴の金色を流用せず黒漆で補った復元案であり、伝来品の色を示すものではない。';
saika.history += '堀の胴丸には、胴丸の形式に従って右脇の引き合わせと引合緒を補った。位置・本数・色は復元案で、伝来品の細部や雑賀当日の姿を示すものではない。';
saika.history += '堀の両胸には、袖を着けた胴丸の形式に従って杏葉を補った。兵庫県立歴史博物館の形式解説を手掛かりとし、黒漆の色・輪郭・吊り緒は復元案である。伝来品の付属品や雑賀当日の装備を確認したものではない。';
saika.history += '堀の喉輪も伝来品の付属品を確認したものではない。胴の金色を流用せず、兜に合わせた黒漆と浅葱の威糸で補う復元案とした。';
saika.history += '堀の胸板・小鰭・袖の冠板は、小札とは別の一枚板として、兜に合わせた黒漆で補った。金小札の色を一律に広げないための復元案であり、伝来品の板の色や文様を再現したものではない。';
saika.history += '堀の袖は、兵庫県立歴史博物館の胴丸の形式解説に従い、小さな壺袖から幅広い大袖へ補った。金小札と浅葱の威糸を胴と揃え、冠板は黒漆とした。大袖の寸法・段数・色と雑賀当日の着用は未確認の復元案である。';
saika.history += '堀の大袖には、肩上と冠板をつなぐ袖緒を浅葱色で補った。緒の本数・位置・太さ・色は復元案で、伝来品の細部や小雑賀川当日の姿を確認したものではない。';
saika.history += '堀の草摺は、兵庫県立歴史博物館が示す胴丸の基本形式に沿って八間に分け、歩くと各間が揺れるように補った。伝来品の間数や小雑賀川当日の姿を確認したものではない。';
saika.history += '堀の先手の置き幟は、本人の指物・隊旗と同じ三つ盛亀甲に花菱で所属を示す復元案。小雑賀川当日の旗印・色・寸法を確認したものではない。';
saika.history += '堀の大袖の裾板には、山口県の文化財要録「紺糸威肩紅腹巻」付大袖に記される菱縫を手掛かりに、交差する縫い糸を補った。浅葱色・針目の数と寸法は復元案であり、同資料の紅糸や、堀の伝来品・雑賀当日の細部を再現したものではない。';
saika.history += '堀の背の総角は、胴の小札に埋まらない位置へ直し、背の鐶から下げた。鐶から総角を下げる構造は名古屋刀剣博物館の部位解説を手掛かりとした。鐶の意匠・寸法・浅葱の緒は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の大袖の後ろには、背の総角へつなぐ緒を補った。名古屋刀剣博物館の構造解説を手掛かりとし、総角側を背に残して袖側が揺れる形とした。浅葱色・結び方・寸法は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の兜には、顎の下へ回す忍緒を補った。千葉県立関宿城博物館の忍緒解説と名古屋刀剣博物館の着付け解説を手掛かりとした。浅葱の色、結び方・寸法は復元案で、堀の所用品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の草摺の裾板には、一乗谷朝倉氏遺跡の発掘調査報告二十にある草摺最下段の菱縫を手掛かりに、交差する縫い糸を補った。浅葱色・針目の数・寸法は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の胸板と肩上には、高紐を補った。名古屋刀剣博物館の構造解説を手掛かりとする。近い姿では肩上へ結ぶ紐と短い垂れを残し、胸の鐶から下がる共通の紐を二重に付けない形へ直した。浅葱色・結び方・寸法は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の胴丸の背の上端には、肩上を受ける押付板を補った。名古屋刀剣博物館の胴丸の構造解説を手掛かりとし、小札と分けて黒漆で復元した。色・輪郭・寸法は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の胴丸の両脇上端には、名古屋刀剣博物館の構造解説に従い、脇板を補った。腕の下で中央が低くなる黒漆の板とし、金小札と分けた。色・輪郭・寸法は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の右脇の引合緒には、結びの輪と短い垂れを補った。名古屋刀剣博物館の引合緒解説を手掛かりとし、合わせ目を締める紐として表した。浅葱色・結び方・本数・寸法は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の胴と草摺をつなぐ揺糸は、画質「高」で一続きの筒から八間それぞれを吊る糸へ補った。名古屋刀剣博物館の構造解説を手掛かりとし、浅葱色・各間四本の糸・長さは復元案である。堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の杏葉は、画質「高」で胸の鐶から肩上へ吊り元を直し、高紐を覆う高さで胸の曲面に沿わせた。遠い姿にも同じ吊り元と位置を保ち、距離で胸の下へ移る表示を直した。名古屋刀剣博物館の構造解説を手掛かりとした復元案で、黒漆の色・輪郭・寸法や伝来品の付属品、小雑賀川当日の着用を確認したものではない。';
saika.history += '堀の兜の錣の裾板には、近い姿で交差する菱縫の糸を補った。菱縫という甲冑の縫い方を手掛かりとする復元案で、浅葱の色、針目の数・寸法は堀の伝来品や雑賀当日の姿を確認したものではない。';
saika.history += '堀の大袖の前後の縁には、画質「高」で耳糸を補った。広島県の文化財解説にある安土桃山時代の銀小札白糸威胴丸具足の大袖の耳糸を、構造の手掛かりとした。浅葱色・太さ・通し方は復元案で、その具足の萌葱色や、堀の伝来品・雑賀当日の細部を再現したものではない。';
saika.history += '堀の草摺の左右の縁には、近い姿で浅葱の耳糸を補った。広島県の銀小札白糸威胴丸具足の解説にある草摺の耳糸を構造の手掛かりとした。色・太さ・通し方は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の兜の錣の左右の縁には、画質「高」の近い姿で耳糸を補った。文化庁の文化遺産データベースにある伊達政宗所用の黒漆五枚胴具足の錣の耳糸を、構造の手掛かりとした。浅葱の色、太さ・通し方は復元案で、その具足の萌黄色や堀の所用品・雑賀当日の姿を再現したものではない。';
saika.history += '堀の胴丸の右腰には繰締鐶を、腰回りには背で交差して前で結ぶ繰締緒を、画質「高」で補った。名古屋刀剣博物館の構造解説と胴丸の調査解説を手掛かりとした。浅葱の色・結び方・寸法と簡素な鐶は復元案で、堀の伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の大袖を肩上へ留める袖緒は、画質「高」で肩側を胴へ残し、冠板側を袖とともに動かす形へ直した。袖を肩から吊る構造を手掛かりにした動きの復元案で、当日の結び方や所用品の細部を確認したものではない。';
saika.lordAt = { x: 102, z: 0, r: 12, why: '総大将で遊ぶ場合の後方の陣。川岸に信長がいたという史料上の保証ではない' };
saika.lordSpawn = { x: 102, z: 0, heading: WEST };
saika.history += '西岸の砂丘は集落のさらに西や川上・川下にも地面の砂の質感をつなぎ、奥行きだけで泥や林床へ切り替えない。集落の囲いと三方の水路の周りは湿りを保ち、庭に風紋を描かない。砂と湿った土の境界は景観の補完で、当時の乾湿を確定したものではない。';
saika.history += '東岸の休閑田の畦には、浅い排水溝が通る位置に水口を設け、溝を盛土でせき止めない形にした。市公開の案内が示す農耕地を手掛かりにした景観の補完で、水口の位置や寸法を史料で確認したものではない。';
saika.history += '高画質では、川上・川下の鉄砲の控えが近くの兵へ替わった後も、一列の持ち場で描く。公記の渡河記事には鉄砲で防いだことが記されるが、段を交代して撃つ記述はない。一列の配置は遊びの復元で、史実の射撃陣形と断定するものではない。射撃を許す時間帯と兵数は変えていない。';
saika.history += '川岸の葦は川下まで曲がる水際に沿わせ、高画質では背丈と株の間隔をずらして低い群落とした。渡り口は空けたまま、既存の形と材質を使い回す。植生の位置・背丈は景観の補完で、当日の植生を史料で確認したものではない。';
saika.history += '高画質の葦は春の季節感に合わせ、前年の褐色の枯れ茎と巻いて垂れた葉を主体に、短い新芽を少数交ぜた。国土交通省のよしの生態解説を手掛かりにした景観の補完で、小雑賀川の当日の植生や芽吹きの時期・割合を確定したものではない。株の配置と総数、渡り口の空きは保った。';
saika.history += '川底の杭に添える短い泡の筋も、川面と同じく北から和歌浦へ向かう川筋に沿わせた。国土交通省の河道変遷資料を手掛かりにした景観の復元で、当日の流速や潮による逆流を確定したものではない。';
saika.history += '高画質の遠山の木と露岩も、和歌浦へ開ける南と西の低丘に合わせた山肌へ置き直した。市公開の地理図を手掛かりにした景観の補完で、当時の植生や露岩の位置を確定したものではない。';
saika.history += '高画質では、西岸後方の砂州の色を戦場外の遠景にもつなぎ、境界で共通の緑の畑色へ戻らないようにした。市公開の雑賀衆案内が示す砂地を手掛かりにした景観の復元で、当時の砂州の範囲や海岸線を確定したものではない。遠景の地形と木立、兵の配置は保った。';
saika.history += '西岸の集落には、砂地の雑賀荘で漁業・海運が盛んだったという市公開の雑賀衆案内を手掛かりに、高画質で庭の網干しを補った。網干しの位置・形は生活景観の復元で、当日の渡河地点にあったと史料で確認したものではない。道と戦列には置いていない。';
saika.history += '高画質では、戦場の外へ続く木立も東の農耕地と西の砂州に合わせて疎らにし、近景の低地を境界のすぐ外の密林で囲まないようにした。和歌山市公開の雑賀衆案内を手掛かりにした景観の補完で、当時の木の位置や本数を確定したものではない。遠景の木の形と材質、川岸の兵と斬り合いの密度は保った。';
saika.history += '高画質では、東岸の農耕地に続く遠景の低地も土色の休閑田へつなぎ、共通の夏草色や林床へ急に戻らないようにした。和歌山市公開の雑賀衆案内が示す東岸の農耕地を手掛かりにした景観の補完で、当日の作付けや田の区画を確定したものではない。遠景の丘陵・川筋と兵の配置は保ち、既存の地面の頂点色だけを使った。';
saika.history += '高画質では、川面を遠景の外までつなぎ、川床だけを残して途中で水が途切れないようにした。市公開の雑賀衆案内が示す和歌浦へ南下する川を手掛かりにした景観の補完で、当時の川筋や水位の実測ではない。渡河地点の川筋・幅・深さと高岸、兵の配置は保った。';
saika.history += '高画質では、公記の馬も上がれない高岸を土の急岸として見せるため、斜面に薄い土色の帯を補い、既存の小石の一部を法尻の土塊へ振り替えた。土の帯や崩れ方は景観の補完で、当日の地層や土質を確認したものではない。岸の高さ・傾斜、渡り口と兵の持ち場は保った。';
saika.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const F = b.flags, p = b.player, u = p.u;
  // 避け足の横歩き・後退・駆け足を、次の作業や渡河へ持ち越さない。
  // 入力を保持する道具でも、今の下知の方向だけに歩く。
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  inp.runHeld = false;
  if (!u.alive || F.ending && b.tracker.main === true) return;
  // 杭抜き中も目の前の打ち手を受け、隙には反撃する。
  // 味方への振りを受け続けたり、移動先へ向き直って構えを背けたりしない。
  inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
  let attacker = null, attackDist = 4.5;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.team === u.team || o.fleeing || o.type === 'gun' || o.type === 'bow' ||
        Math.abs(o.pos.y - u.pos.y) >= 3 ||
        b.army.wallBetween(u.pos, -1, o.pos)) continue;
    const attacking = o.atk?.target === u ||
      (o.swing && !o.swing.done && o.swing.target === u) || (o.charging && o.target === u);
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (attacking && d < attackDist) { attacker = o; attackDist = d; }
  }
  const reach = p.weapon === 'sword' ? 1.9 : 2.8;
  // 物見と堤の下知では、旧来の杭・竹束へ戻らず、追加された持ち場へ進む。
  if (b.phase === 'mono' || b.phase === 'tsutsumi') {
    const raidId = b.phase === 'mono' ? 'monoRaid' : 'tsutsumiR';
    const placeId = b.phase === 'mono' ? 'mono' : 'tsutsumi';
    const marker = b.markers.find((m) => m.id === raidId) || b.markers.find((m) => m.id === placeId);
    const group = marker?.group;
    let foe = attacker;
    let distance = Infinity;
    // 11/10：堤の段で川の中の取り返しの手を追って杭列（x -19、z 22〜70）の西へ出ると、堤へ真っすぐ戻ろうとして杭に突き当たり、刻限まで止まった。
    //   杭の向こうの敵は追わず、西へ出てしまった時は杭列の北の端（z 70）の外、z 77 を回って戻る（-28,73 からの直進も杭に当たった）。
    const pastStakes = (q) => q.x < -17.5 && q.z > 20 && q.z < 82;
    // 川下へ回る敵も西岸にいる間は追わず、浅瀬の東側で迎える。
    // 北端より先の敵を直接追うと、杭の端へ往復し続けることがある。
    const westOfStakes = (q) => q.x < -17.5;
    if (b.phase === 'tsutsumi' && pastStakes(u.pos) && (!attacker || attackDist >= reach)) {
      if (p.lock) inp.e.add('KeyQ');
      if (u.pos.z < 75) goTo(p, inp, u.pos.x < -22 ? u.pos.x : -22, 78, 1.2); else goTo(p, inp, -6, 77, 1.5);
      return;
    }
    // 11/18 夜50-30（act bot 1080秒で失敗：杭列の北の端 (-18,75) に800秒立った）：杭の向こうから突いて来る者を相手に選ぶと、
    //   西へ一歩出ては杭の回り道で東へ戻るのを繰り返した。杭の向こうの打ち手は、本人も杭の向こうにいる時だけ相手にする
    if (b.phase === 'tsutsumi' && foe && westOfStakes(foe.pos) && !westOfStakes(u.pos)) foe = null;
    for (const o of group?.units || NO_HOSTS) if (saikaFoe(o) && !(b.phase === 'tsutsumi' && westOfStakes(o.pos))) {
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < distance) { distance = d; foe = o; }
    }
    if (foe) {
      const d = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      if (d > reach * .85) goTo(p, inp, foe.pos.x, foe.pos.z, reach * .85);
      patientStrike(p, inp, foe, d);
    } else {
      if (p.lock) inp.e.add('KeyQ');
      const at = marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos);
      // 11/18 夜50-30（act bot 1080秒で失敗二回：杭列の北の端 (-18,75) に七百秒立つ）：杭の向こうを渡って来る取り返しの手の印を追うと、
      //   杭の向こうへ出ては回り道で戻るのを繰り返した。印が杭の向こうにある間は、取り返しの道（z 76）の東の口で待ち受ける
      if (b.phase === 'tsutsumi' && at && westOfStakes(at) && !westOfStakes(u.pos)) goTo(p, inp, -10, 72, 2);
      else if (at) goTo(p, inp, at.x, at.z, 3);
      else if (b.phase === 'tsutsumi') goTo(p, inp, -4, 58, 3);
    }
    return;
  }

  // 引く下知が出たら、届く一撃だけを受ける。敵へ詰めて川の口を離れない。
  // 結果待ちの終幕でも操作を止めず、味方と後ろの陣へ引く。
  if (F.step === 3 || F.ending) {
    // 川を出た直後も反撃で足を止めず、東岸の旗へ戻る。竹束の端を回って陰へ入る。
    if (F.step === 3) {
      if (p.lock) inp.e.add('KeyQ');
      const to = u.pos.x < -22 && Math.abs(u.pos.z) > 2 ? WEST_MOUTH :
        u.pos.x < -12 ? u.pos.x > EAST_MOUTH.x - 3 && Math.abs(u.pos.z) < 3 ? BACK : EAST_MOUTH :
        coverApproach(u.pos) || BACK;
      goTo(p, inp, to.x, to.z, 1.5);
      inp.guardHold = !!attacker && attackDist < reach;
      return;
    }
    if (attacker && attackDist < reach) {
      if (p.lock && p.lock !== attacker) inp.e.add('KeyQ');
      p.yaw = Math.atan2(attacker.pos.x - u.pos.x, attacker.pos.z - u.pos.z);
      patientStrike(p, inp, attacker, attackDist);
      return;
    }
    if (p.lock) inp.e.add('KeyQ');
    const to = u.pos.x < -22 && Math.abs(u.pos.z) > 2 ? WEST_MOUTH : F.ending ? REAR : BACK;
    goTo(p, inp, to.x, to.z, 1.5);
    return;
  }
  // 渡河の下知では西岸へ着くことを先にする。近い敵への反撃で六十秒を使い切らない。
  // 届く打ち手には歩きながら構え、足場へ着いてから応戦する。
  if (F.step === 2 && !F.reached) {
    if (p.lock) inp.e.add('KeyQ');
    const to = u.pos.x > -22 && Math.abs(u.pos.z) > 2 ? EAST_MOUTH : SHORE;
    goTo(p, inp, to.x, to.z, 1.5);
    inp.guardHold = !!attacker && attackDist < reach;
    return;
  }
  // 11/2 win_1102b：竹束の段で、輪の外の寄せ手と打ち合い続けて七分を使い切った（3回に2回）。
  //   輪の外では構えたまま竹束へ寄り、輪の内では止まって長押しし、打ち込む者だけを受ける（bot だけ）。
  if (F.step === 4 && !F.cover) {
    const turn = coverApproach(u.pos);
    if (turn) {
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, turn.x, turn.z, 0.25);
      inp.guardHold = !!attacker && attackDist < reach;
      return;
    }
    const it = b.interacts.find((i) => i.id === 'cover');
    const at = it && (typeof it.pos === 'function' ? it.pos() : it.pos);
    if (at) {
      const dc = Math.hypot(at.x - u.pos.x, at.z - u.pos.z);
      if (dc >= it.r - 0.4) {
        if (p.lock) inp.e.add('KeyQ');
        goTo(p, inp, at.x, at.z, Math.max(0.6, it.r - 1.2));
        inp.guardHold = !!attacker && attackDist < reach;
        return;
      }
      // 12/27 06:55 UTC 雑賀の持ち主（bot だけ・K1227UP：跡 _saika_uptrace で川上の先駆け五人が本人の二〜四m に来ても、bot は長押しを続けて突かず、
      //   味方が二人まで減らして整った＝本人の討0）：先駆けが三人より多く残って八m 内にいる間は長押しを止めて払う（?k1227up=0 で前）
      const vg = K1227UP && F.flanks.find((g) => g.k1227up5 && !g.routed && g.count > 2);
      const vf = vg && b.army.nearestEnemy(u, 8, (o) => o.group === vg && !o.fleeing && !o.downed && !o.woundOut);
      if (vf) {
        const dv = Math.hypot(vf.pos.x - u.pos.x, vf.pos.z - u.pos.z);
        if (p.lock && p.lock !== vf) inp.e.add('KeyQ');
        p.yaw = Math.atan2(vf.pos.x - u.pos.x, vf.pos.z - u.pos.z);
        if (dv > reach * 0.85) goTo(p, inp, vf.pos.x, vf.pos.z, reach * 0.85);
        patientStrike(p, inp, vf, dv);
        return;
      }
      inp.k.add('KeyE');
      // 長押しは動く・打つ・構える間は進まない。輪の内では、今こちらへ打ち込む者だけを受ける。
      if (!attacker || attackDist >= reach) { if (p.lock) inp.e.add('KeyQ'); return; }
    }
  }
  // 杭抜きの護衛は、作業する組のそばへ来た敵を迎える。
  // 自分の槍の間合いだけを探すと、数歩先で味方を襲う敵を見過ごす。
  const work = F.step === 1 ? F.stakes.find((a) => !a.pulled) : null;
  const guardEnemy = work ? b.army.nearestEnemy(u, 12, (o) =>
    !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'gun' && o.type !== 'bow' &&
    o.pos.x > -19 && Math.hypot(o.pos.x - work.workAt.x, o.pos.z - work.workAt.z) < 8 &&
    Math.hypot(u.pos.x - work.workAt.x, u.pos.z - work.workAt.z) < 12 &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos)) : null;
  // 杭や竹束の作業中も、寄せた小組が味方と斬り合っていれば近くへ踏み込む。
  const bankEnemy = F.step === 1 || F.step === 4 || F.step === 5 ? b.army.nearestEnemy(u, 12, (o) =>
    o.group?.bankCommitted && !o.fleeing && !o.woundOut && !o.rearWound && !o.downed &&
    !o.noTarget && o.type !== 'gun' && o.type !== 'bow' && o.pos.x > -18 &&
    (F.step !== 4 || Math.hypot(o.pos.x - COVER.x, o.pos.z - COVER.z) < 6 &&
      Math.hypot(u.pos.x - COVER.x, u.pos.z - COVER.z) < 6) &&
    (F.step !== 1 || work && Math.hypot(o.pos.x - work.workAt.x, o.pos.z - work.workAt.z) < 8 &&
      Math.hypot(u.pos.x - work.workAt.x, u.pos.z - work.workAt.z) < 12) &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos)) : null;
  const e = attacker || guardEnemy || bankEnemy || strikeTarget(b, F.step === 5 ? 20 : reach);
  const d = e ? Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) : Infinity;
  // 渡河・引き退き・杭抜きでは近い敵だけ払う。西岸の射手を追わない。
  // 杭抜きでは間合いの外の敵を追わず、近い一撃を受けたら作業へ戻る。
  const pursue = e && F.step !== 1 && (e === guardEnemy || e === bankEnemy || F.step === 5 && e.pos.x > -14);
  const awayFromWork = work && Math.hypot(u.pos.x - work.workAt.x, u.pos.z - work.workAt.z) >= 8;
  // 作業場を離れたら追撃を止める。届く初撃だけ受け、旗への道へ戻る。
  // 近い打ち手がいても敵へ踏み込まない。斬り合いで十六歩の作業範囲を離れ、四分で失敗していた。
  if (awayFromWork) {
    // 12/26 15:00 UTC クラウド 雑賀の持ち主（bot だけ・K1497：跡 ky6 で作業場へ歩く途中、川べりの雑賀衆十四人が味方と斬り合う脇を五〜九m で素通りし段1 の討1）：
    //   作業場へ歩く間も、本人の五m 内で東岸に居る寄せの兵は払ってから歩く（?k1226bg=0 で前）
    if (K1226BG && F.step === 1) {
      const n5 = b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.downed && !o.woundOut && o.type !== 'gun' && o.type !== 'bow' &&
        o.pos.x > -18 && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
      if (n5) {
        const dn = Math.hypot(n5.pos.x - u.pos.x, n5.pos.z - u.pos.z);
        if (p.lock && p.lock !== n5) inp.e.add('KeyQ');
        p.yaw = Math.atan2(n5.pos.x - u.pos.x, n5.pos.z - u.pos.z);
        if (dn > reach * 0.85) goTo(p, inp, n5.pos.x, n5.pos.z, reach * 0.85);
        patientStrike(p, inp, n5, dn);
        return;
      }
    }
    if (p.lock) inp.e.add('KeyQ');
    // 11/21 20:45 クラウド 雑賀の持ち主（せっかち bot 2029-saika-2：①の191〜405秒、抜いた一つ目の口から西岸 (-40,-35) へ出て、
    //   二つ目の小旗へ直進しては残る杭列に当たり、二百秒さまよって600秒切れ）：杭列の西にいて小旗との間に杭がある時は、
    //   抜いた口の西の手前へ寄ってから口を東へ抜ける（bot だけ）。
    if (u.pos.x < -21 && b.army.wallBetween(u.pos, -1, work.workAt)) {
      let gap = null, gd = Infinity;
      for (const a of F.stakes) if (a.pulled) { const d = Math.hypot(a.x - u.pos.x, a.z - u.pos.z); if (d < gd) { gd = d; gap = a; } }
      if (gap) {
        const inLine = Math.abs(u.pos.z - gap.z) < 2.5 && u.pos.x > gap.x - 6;
        goTo(p, inp, inLine ? gap.x + 3 : gap.x - 4, gap.z, 1.2);
        inp.guardHold = !!attacker && attackDist < reach;
        return;
      }
    }
    goTo(p, inp, work.workAt.x, work.workAt.z, 2);
    inp.guardHold = !!attacker && attackDist < reach;
    return;
  }
  if (e && (attacker && !work || d < reach || pursue)) {
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 杭抜きでは届く敵だけ払い、遠い打ち手を追って小旗との往復を続けない。
    // ほかの段では敵の槍だけが届く所で止まらず、反撃の間合いへ詰める。
    if (!work && d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    patientStrike(p, inp, e, d);
    return;
  }
  // 鉄砲・弓の避け足は共通の頭に任せ、打ち手を払ったら作業と下知へ戻る。
  if (F.step === 1 || F.step === 4 && !F.cover) {
    let nearest = null, distance = Infinity;
    // 今の作業場所を選ぶ。作業兵がいなくても長押しで杭を外す。
    for (const it of b.interacts) if (F.step === 4 ? it.id === 'cover' : work && it.id === 's' + work.i) {
      const at = typeof it.pos === 'function' ? it.pos() : it.pos;
      if (!at) continue;
      const d = Math.hypot(at.x - u.pos.x, at.z - u.pos.z);
      if (d < distance) { nearest = it; distance = d; }
    }
    // 杭の印へ近づきすぎず、長押しが届いたら作業する。回避で少し離れても戻りすぎない。
    // 指の棒は粗い。境目（半径ちょうど）で歩きと長押しを往復しないよう、一歩内へ入ってから押す。
    if (nearest) { const at = typeof nearest.pos === 'function' ? nearest.pos() : nearest.pos; if (distance >= nearest.r - 0.15) goTo(p, inp, at.x, at.z, Math.max(0.6, nearest.r - 0.7)); else inp.k.add('KeyE'); }
    return;
  }
  // 脇の杭から西岸を直線で狙うと、残る杭列に当たる。東側で中央の口へ合わせてから渡る。
  if (F.step === 2) {
    // 到着後も印へ詰め続けると、坂へ踏み込み、退く下知と逆を向く。
    // 低い足場を離れた時だけ戻り、それ以外は川へ向き直って待つ。
    if (F.reached && Math.hypot(u.pos.x - SHORE.x, u.pos.z - SHORE.z) < 3) {
      if (p.lock) inp.e.add('KeyQ');
      p.yaw = EAST;
      return;
    }
    const to = u.pos.x > -22 && Math.abs(u.pos.z) > 2 ? EAST_MOUTH : SHORE;
    goTo(p, inp, to.x, to.z, 1.5);
    return;
  }
  // ⑤ 使者へ寄り、並んで佐久間の陣へ送る。
  if (F.step === 6) {
    const m = F.envoy.units[0];
    // 12/12 13:40 UTC クラウド 雑賀の持ち主（act bot 1334 の435秒★★「佐久間信盛の陣」に着いて六秒なにも起きない＝記録：使者は先に陣（八歩）・会0・本人は四十六歩西の (51,8)）：
    //   印は後陣の陣幕を回る角 (60,12) を指していたのに、bot は使者へ真っすぐ歩いて幕に沿って這い、角に着かず印が替わらなかった。会う前で印が回り道を指す時は印へ歩く
    //   12/12 13:50 UTC 同じ持ち主：印へ歩かせると act bot 1342 で角 (60,-12) の二m 手前 (61,-10) に千秒詰まり時間切れ（角の印は本人が |z|<10 の間ずっと同じ角を指す）＝戻した。
    //   12/12 13:55 UTC 同じ持ち主（1349 の385秒も同じ★★）：角の四m 内で印が向こうの角へ替わるようにしたので、会う前で印が回り道を指す間は印へ歩く（角へは二m まで）
    const q6 = F.saikaPin?.step === 6 ? F.saikaPin : null;
    if (!F.envoyMet && q6?.route) goTo(p, inp, q6.x, q6.z, 2);
    else if (!F.envoyMet) goTo(p, inp, m.pos.x, m.pos.z, 4);
    else {
      // 使者の行く手を塞がず、斜め後ろについて歩く
      const dx = SAKUMA_AT.x - m.pos.x, dz = SAKUMA_AT.z - m.pos.z, l = Math.hypot(dx, dz) || 1;
      goTo(p, inp, m.pos.x - dx / l * 4 - dz / l * 2.5, m.pos.z - dz / l * 4 + dx / l * 2.5, 2);
    }
    return;
  }
  // ④ 竹束の陰（東側）で川を向いて構える。カメラを敵のいない東へ向けたままにしない。
  if (Math.hypot(u.pos.x - COVER.x, u.pos.z - COVER.z) > 3) goTo(p, inp, COVER.x, COVER.z, 2.5);
  else p.yaw = WEST;
};
// https://www.meihaku.jp/armor-basic/armor-highlight/
saika.history += '堀の大袖には、画質「高」の近い姿で浅葱の毛引威の糸を補った。名古屋刀剣博物館の毛引威の構造解説を手掛かりに、幅いっぱいへ細かく糸を並べ、金小札の段とともに揺れる共有形へ結合した。本数・幅・通し方は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の草摺には、画質「高」の近い姿で浅葱の毛引威の糸を補った。名古屋刀剣博物館の毛引威の構造解説を手掛かりに、八間の各段へ細かい糸を並べ、既存の草摺とともに揺れる共有形へ結合した。本数・幅・通し方は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
// 毛引威の構造だけを参考にし、堀の兜の所用品を再現したとはしない。
// https://www.touken-world.jp/tips/59008/
saika.history += '堀の兜の錣には、近い姿で浅葱の毛引威の糸を補った。刀剣ワールドの甲冑制作の解説を構造の手掛かりに、各段の表へ細かい糸を並べ、共有する頭の形へ結合した。錣の威し方・浅葱の色・本数・寸法は復元案で、伝来品や雑賀当日の兜の細部を確認したものではない。';
// https://www.touken-world.jp/tips/59008/
saika.history += '堀の胴には、画質「高」の近い姿で浅葱の毛引威の糸を補った。刀剣ワールドの甲冑制作の解説を構造の手掛かりに、小札の各段へ密に糸を並べ、胸板・押付板・脇板には重ねず、胴の共有形へ結合した。本数・幅・通し方は復元案で、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '堀の胴丸は、画質「高」で右脇の引き合わせを黒線だけで表さず、小札と毛引威を分けて内側へ鎧下を補った。名古屋刀剣博物館の胴丸の構造解説を手掛かりとする復元案で、開きの幅や鎧下の色、伝来品や雑賀当日の細部を確認したものではない。';
saika.history += '高画質の堀の桃形兜には、中央で鉄板を矧ぎ合わせる構造を細い鎬で補った。文化庁の文化遺産データベースにある桃形兜の解説を構造の手掛かりとする復元案で、堀の所用兜や雑賀当日の着用を確認したものではない。参考品の金箔・立物・錣は移さず、従来の黒漆と無立物を保った。';
// https://bunkazai.pref.yamaguchi.lg.jp/sp/bunkazai/summary.asp?mid=70095
saika.history += '高画質の堀の大袖には、山口県の紺糸威肩紅腹巻に付く大袖の裏包・栗色韋無地という記載を構造の手掛かりに、内側へ薄い裏革を補った。金小札の表とは仕上げを分け、既存の袖の共有形へ結合した。色・厚さ・段ごとの張り方は復元案で、堀の伝来品や雑賀当日の装備を確認したものではない。';
saika.history += '堀の桃形兜の矧ぎ目と大袖の裏包は、部位だけでなく全身と頭の共有形を選ぶ際にも区別する。同じ配色の装備を先に作った場合でも、高画質の構造の補完が消えないようにした。矧ぎ目・裏包の史料上の位置付けは従来どおり復元案である。';
saika.history += '雑賀衆の幟の八咫烏は後世の言い伝えの色が濃い印で、当日の旗を史料で確かめたものではない。弥勒寺山の頂の東の低い土塁は、東側に約三十歩残るとする訪問記を手掛かりに、山の縮尺に合わせて短く補った。遺構は無いとする記録もあり、形と高さは復元である。';
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。浜手の諸将。雑賀の将は名を断定しないので出さない。
// 11/6 fixc1753（一6・二1）：滝川・明智・細川・筒井は浜手の将で、この山手の小雑賀川にはいない。名を足さない。
saika.bushou = [];
// 11/2 win_1102b：竹束の段で、共通の退き癖（survive）と鉄砲の避け足（cover）が戦の頭より先に動き、
//   bot が輪の内で「列を整える」を一度も押せず七分で負けた（3回に2回）。竹束のそばで命が三割を超える間だけ戦の頭に任せる（bot だけ）。
// 11/18 夜50-30：③の退きで、戦の頭の後に共通の鉄砲の避け足（cover）が横歩きを足し、東の口から南西へ押されて西岸の柵の前を何分もさまよった（act bot 611秒）。
//   退きの段は構えたまま口へ歩くだけにする（bot だけ・命が三割を切れば共通の退きに任せる）
// 11/21 20:40 クラウド 雑賀の持ち主（せっかち bot 2024-saika：渡河の段 182〜335秒、口の手前 (-16〜-18, -3〜-8) を十五秒ごとの避け足で南へ押され、口の筋へ入れず600秒切れ）：
//   ②の渡河も西岸へ着くまでは避け足をせず、構えたまま口へ歩く（bot だけ・命が三割を切れば共通の退きに任せる）
saika.botNoCover = (b) => (b.flags.step === 3 || b.flags.step === 2 && !b.flags.reached) && b.player.u.hp > b.player.u.maxHp * 0.3 ||
  // 12/12 06:05 UTC 同じ持ち主（12/12 11:58 三十→十m：三十m の線で避け足と寄りが釣り合い、堤の手前 (0,30) に立ち続けた）：堤の段で堤の十m より外にいる間は、戦の頭の後の避け足も足さない（下の botDefendsFort と同じ訳・bot だけ）
  b.phase === 'tsutsumi' && b.player.u.hp > b.player.u.maxHp * 0.5 && Math.hypot(b.player.u.pos.x + 4, b.player.u.pos.z - 58) > 10 ||
  // 12/12 21:15 UTC 同じ持ち主：竹束の段で竹束の七m より外にいる間も、戦の頭の後の避け足を足さない（上の botDefendsFort と同じ訳・bot だけ）
  b.flags.step === 4 && !b.flags.cover && b.player.u.hp > b.player.u.maxHp * 0.5 && Math.hypot(b.player.u.pos.x - COVER.x, b.player.u.pos.z - COVER.z) > 7;
// 12/27 20:50 UTC クラウド 雑賀の持ち主（16:15 の［未］(b)・跡 _saika_holdhurt：堤の段で本人（bot）が命五割を割るたび、共通の退き（survive）が
//   五十m 先の味方を次々に退き先に選び、堤 (-4,58) から竹束の南 (7,-35)〜(27,-11) まで九十m 退いては堤へ歩く往復を三度＝二百秒歩いて段の討2）：
//   堤の段の退き先は、堤の二十六m 内（堤へ寄せた味方の先手・鉄砲衆の並ぶ東南の側）までにとどめる（bot だけ。人の操作・敵の数と強さ・玉は同じ・?k1227tr=0 で前）
const K1227TR = !/[?&]k1227tr=0(&|$)/.test(globalThis.location?.search || '');
saika.botRetreatWay = (b, back) => {
  if (!K1227TR || b.phase !== 'tsutsumi' || b.flags.ending) return back;
  const dx = back.x + 4, dz = back.z - 58, l = Math.hypot(dx, dz);
  if (l <= 26 && back.x > -12) return back;
  const w = b._saikaTrWay || (b._saikaTrWay = { x: 0, z: 0 });
  // 川（杭列 x −17.5 より西）へは退かせない。向きが西なら堤の東南へ。
  const k = l > 0.1 ? 26 / l : 0;
  w.x = Math.max(-12, -4 + (l > 0.1 ? dx * k : 18)); w.z = 58 + (l > 0.1 ? dz * k : -18);
  return w;
};
let saikaLive = null;
Object.defineProperty(saika, 'botDefendsFort', { configurable: true, get() {
  const rt = saikaLive, u = rt?.player?.u;
  if (!rt || rt.over || !u || rt.def?.botBrain !== saika.botBrain) return false;
  const F = rt.flags;
  // 杭抜きの小旗を離れた時は、共通の物陰探しより先に持ち場へ戻す。
  // 戻る判断は戦の頭にあるが、避け足に上書きされると作業範囲へ帰れなかった。
  if (F.step === 1 && u.hp > u.maxHp * 0.3) {
    const work = F.stakes.find((a) => !a.pulled);
    if (work && Math.hypot(u.pos.x - work.workAt.x, u.pos.z - work.workAt.z) >= 8) return true;
  }
  // 11/6 fix61：③の退きで、鉄砲の避け足（cover）が高岸の裾へ寄り続け、口へ戻れず時切れになった（6回に2回）。
  //   東岸の旗へ戻るまで、命が三割を超えれば戦の頭（構えたまま口へ歩く）に任せる（bot だけ）。
  if (F.step === 3 && u.hp > u.maxHp * 0.3) return true;
  // 11/6 c0443：渡る間に柵の玉が本人に当たるようにしたら、共通の退き（survive）が川の中で横へ逃げ、口を外れて③で時切れになった（bot だけ）
  if (F.step === 2 && u.pos.x < -10 && u.hp > u.maxHp * 0.3) return true;
  // 12/12 06:00 UTC クラウド 雑賀の持ち主（act bot の描かずの跡 fx1・p3：堤の段で堤の守り手・西岸の鉄砲の避け足が本人を堤の三十〜四十五m から
  //   川べりの (-18〜-24,-30〜-100) へ押し流し、近くに敵のいない所で避け続けて堤へ戻らず、段が四百七十秒続いた）：堤の三十m より外にいる間は、
  //   命が半分を超えれば戦の頭（堤へ歩く）に任せる（bot だけ。人の操作と玉は変えない）
  if (rt.phase === 'tsutsumi' && u.hp > u.maxHp * 0.5 && Math.hypot(u.pos.x + 4, u.pos.z - 58) > 10) return true;
  // 12/12 21:15 UTC クラウド 雑賀の持ち主（20:25 の [未]・描かずの跡 prototype/tools/_saika_s3way.mjs：竹束の段に入った (6,-6) から、竹束の七m の外では
  //   共通の鉄砲の避け足と退き（cover・survive）が戦の頭より先に動き、本人を南西 (-41,-85) へ押し流して千秒段が済まなかった）：
  //   竹束の列を整えるまでは、命が三割を超えれば七m の外でも戦の頭（構えたまま竹束の端を回って陰へ歩く）に任せる（bot だけ。人の操作と玉は変えない）
  return F.step === 4 && !F.cover && u.hp > u.maxHp * 0.3;
} });
// 11/18 クラウド 雑賀の持ち主：③の退きで、戦の頭のあとに呼ばれる鉄砲の避け足（cover）が、口へ戻る bot を
//   西岸の柵の前（-36,-21）へ横へ押し出し、退きの段が六十〜七百秒かかった（足跡で確かめた）。
//   川の口より西にいる間は、退きの道を外れる横の避け足をしない（bot だけ。人の操作と玉は変えない）。
//   11/21 20:45 同じ持ち主：①の杭抜きでも、避け足で杭列の西（抜いた口の向こう）へ押し出さない（せっかち bot 2029-saika-2）。
saika.botCoverBlocked = (b, from, to) => b.flags.step === 1 && to.x < -20 && to.x < from.x ||
  b.flags.step === 3 && from.x < -8 &&
  (to.x < from.x - .3 || Math.abs(to.z) > Math.max(2.5, Math.abs(from.z)));
// 12/19 クラウドせ（iMac omosa-fps の数・renraku 12/20 15:04）：景物の束（static_batch.js）は 32m の升に同じ材質六つ以上の所しかまとめず、散らばった景物が一つずつ描かれていた。
//   金ヶ崎・長島・三木と同じく升を 100m に広げ二つからまとめる＝雑賀：一つずつ描く景物 52→35・束 0→7（形・材質・見た目は同じ・束の作りは読み込みの内）。?k1219sbs2=0 で前
if (!/[?&]k1219sbs2=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) { saika.staticBatchCell = 100; saika.staticBatchMinN = 2; }
export { saika };

// 大軍対大軍の奥の乱戦（10/29 夜「常に乱戦激戦」「大軍対大軍に見える」）。持ち場の四方、本物の兵の居ない乾いた所に、
// 軽い大軍どうしの押し合い斬り合いを置く（兵力の数・当たり・任務には入れない）。始めに一度だけ置き場を選ぶ。
function armyBackdrop(rt, o) {
  const W = rt.world, cam = rt.camera, P = rt.player && rt.player.u;
  if (!cam || !P) return null;
  const d = new THREE.Vector3(); cam.getWorldDirection(d); d.y = 0;
  if (d.lengthSq() < 1e-4) return null;
  d.normalize();
  const out = [];
  let fx = d.x, fz = d.z, sx = fz, sz = -fx, facing = Math.atan2(fx, fz);
  const clear = (x, z, r) => {
    if (W.inWaterAt && (W.inWaterAt(x, z) || W.inWaterAt(x + sx * r * .5, z + sz * r * .5) || W.inWaterAt(x - sx * r * .5, z - sz * r * .5))) return false;
    for (const u of rt.army.units) if (u.alive && Math.abs(u.pos.x - x) < r && Math.abs(u.pos.z - z) < r) return false;
    const h = W.heightAt(x, z);
    return Math.abs(W.heightAt(x + sx * r * .5, z + sz * r * .5) - h) < 6 && Math.abs(W.heightAt(x - sx * r * .5, z - sz * r * .5) - h) < 6;
  };
  // 持ち場の周りの四方に置き、カメラがどちらを向いても、どれか一つの合戦が画面の奥に入るようにする。
  const ax = d.x, az = d.z;
  for (const [ang, seed] of [[0, 1], [Math.PI / 2, 2], [Math.PI, 3], [-Math.PI / 2, 4]]) {
    const c = Math.cos(ang), s = Math.sin(ang);
    fx = ax * c + az * s; fz = -ax * s + az * c; sx = fz; sz = -fx; facing = Math.atan2(fx, fz);
    let at = null;
    for (let k = 0; k < 8 && !at; k++) {
      const r = 80 + k * 14, x = P.pos.x + fx * r, z = P.pos.z + fz * r;
      if (clear(x, z, 20)) at = [x, z];
    }
    if (!at) continue;
    const C = W.addClash({ x: at[0], z: at[1], facing, w: 46, bw: 6, gap: 2.6, seed: (o.seed || 900) + seed, rt,
      play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, ax, az) => rt.army.smoke(x, y, z, ax, az),
      noRout: true, killRate: .006, maxDrift: 3, host: false, corpses: 12,
      A: { flag: o.ally || 'oda', armor: o.allyArmor ?? 0x2a2622, count: 110, flagRate: .25 },
      B: { flag: o.foe, flagTex: o.foeTex, armor: o.foeArmor ?? 0x2a2622, count: 110, flagRate: .25 } });
    if (C && C.go) C.go();
    out.push(C);
  }
  return out;
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2 } from "./oda_more2.js";
import { timeslipFieldK } from './timeslip_field.js';
import { finalizeSimpleBatchK, villageK } from './props.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { placeK } from './saika/bushou.js';
import { campK } from './b_mid.js';
//   使者を送り届けた所で『送れ』の一行を済にして外す（前は続きの三段の間も済まない主の任務として並び、右上が二行になった・act bot 11/28 0425）
// 12/24 12:20 UTC クラウド 雑賀の持ち主（10:10 の残り「竹束の段（hold）で川上・川下の寄せが本人へ来ない」）：描かずの跡（_saika_holdtrace・_saika_whoattack）で、
//   竹束の段のために川上・川下の外れ（±100）で待たせた二組（F.flanks[2]・[3]・各十五人）を、開戦77秒に全戦共通の全力の寄せ（all_out.js frontSpread＝持ち場の備も二十秒で前線へ）が
//   stay を外して前線へ送り、渡河の段（150〜290秒）に東岸の味方と斬り合って士気0で崩れ、竹束の段（324秒〜）には一人二人しか残っていなかった（本人の三十m 内の敵 4〜6）。
//   川岸の寄せの組は tickRaiders が作業場と本人で動かす筋書きの組なので、段1〜5 の間は全力の寄せに使わせない（数・強さ・道は同じ・?k1224ao=0 で前）
if (K1224AO) { const s0 = saika.allOutSkip; saika.allOutSkip = function (rt, g) { const F = rt.flags; if (F && F.step <= 5 && !F.ending && F.raiders && F.raiders.includes(g)) return true; return s0 ? s0.call(this, rt, g) : false; }; }
// K1454：杭を抜き終えるまで、縄を引く組（F.workers）も全力の寄せに使わせない（二本目の途中で突撃の下知が出て西の柵へ走り、残りの杭が止まった）
// 12/28 13:40 UTC クラウド 雑賀の持ち主（K1497 K582・10:25／11:00 の跡の続き）：跡 _saika_namewho（ao 印つき）で、柵の後ろの後備え「土橋の後備え 南 一／二」（布陣の表 saS4）が
//   全戦共通の全力の寄せ（all_out.js frontSpread・_allOut 'front'）で stay を外され、渡河・退きの段（段2〜4）に本人の足元へ寄せて囲んでいた（act bot 0827 414秒・0946 329秒の倒れ）。
//   段4 までは持ち場（柵の後ろ）に留め、竹束と堤の段（段5〜）からは今まで通り寄せに使う（数・強さ・道は同じ・?k1228ds=0 で前）
const K1228DS = !/[?&]k1228ds=0/.test(globalThis.location?.search || '');
if (K1228DS) { const s0 = saika.allOutSkip; saika.allOutSkip = function (rt, g) { const F = rt.flags; if (F && F.step <= 4 && !F.ending && g?._fjR?.key === 'saS4') return true; return s0 ? s0.call(this, rt, g) : false; }; }
if (K1454) { const s0 = saika.allOutSkip; saika.allOutSkip = function (rt, g) { const F = rt.flags; if (F && F.step <= 1 && !F.ending && g === F.workers) return true; return s0 ? s0.call(this, rt, g) : false; }; }
odaMore2(saika, 'saika', (rt, held) => { const ok = !!held && !rt.flags.ending && rt.flags.step === 6 && rt.player.u.alive; if (ok) { rt.objDone('main'); rt.objRemove('main'); rt.unmark('goal'); rt.unmark('envoy'); } return ok; });   // 11/29 09:00 UTC：⑤の行き先「雑賀の使者」(98,-7) の印も続きの段に残っていた
//   続きの三段が尽きて締めに入った後も、段の新手（社家の槍組・東岸の組）が本人を追って突き、勝った後に倒れた（act bot 11/28 0418・0453）→ 締めに入った所で残る敵の組を退かせる（続きの段の始めと同じ形）
{ const u0 = saika.update; saika.update = function (rt, dt) { const r = u0.call(this, rt, dt); const F = rt.flags;
  if (F.k652m === 'done' && !F._k674calm) { F._k674calm = true; for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed) { g.noRout = false; g.focus = null; g.hunt = false; g.order = 'flee'; g.routed = true; g.morale = 0; } }
  //   11/28 20:30 UTC クラウド 雑賀の持ち主（act bot 携帯 2018-2 の★：580秒 締めの間に「東岸の雑賀組」「堤の鉄砲組」が flee のまま斬り合う）：
  //   組を退かせても兵が前の的を持ち続けていた。締めの後は退く組の兵の的と振りを毎コマ外して背を向けさせる（信貴山と同じ手）
  //   11/29 03:45 UTC 同じ（歴史好き bot 0336 の523秒★「雑賀の使者」flee のまま狙いを持つ）：続きの段の始め（tokugawa_more）で崩した組も同じく背を向けさせる
  if (F._k674calm || F.k652m === 'on') for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.routed || !g.units?.length) continue;
    for (const u of g.units) {
      if (!u.alive || (u.fleeing && !u.target && !u.atk)) continue;
      u.target = null; u.atk = null; u.swing = null; u.fleeing = true;
      if (!u.moraleFleeDir) u.moraleFleeDir = g.fleeDir || { x: -1, z: 0 };
    }
  }
  return r; }; }

// 12/23 クラウド 雑賀の持ち主（K804・K780：和議の後に共通の逆寄せを許した act bot 0307 の 556〜812秒）：新手は出所の無い共通の置き方で本人の九十五m 先に湧き、
//   三波とも本人から 95→237m・95→187m と離れて討0（★「斬り合う相手が少なくて退屈」）。越前と同じく、本人の前と左右の三十四〜四十六m の歩ける所（川の中・塀越し・
//   高さの差十m 超は外す）で味方の一番薄い所から「取って返す」・寄せる先を三秒ごとに本人の辺りへ・波の真ん中が四十m 内に着いたら本人へ寄せる。数・強さ・刻は同じ。?k1223wp=0 で前
const SK_WC_OFF = typeof location !== 'undefined' && /[?&]k1226wc=0(&|$)/.test(location.search);
const SK_WP_OFF = typeof location !== 'undefined' && /[?&]k1223wp=0(&|$)/.test(location.search);
// 12/26 22:00 UTC クラウド 雑賀の持ち主（K781・K1497・act bot 2142 の締め：出所を選んでも画面に映る所なので共通の隠し（spawn_hide）が端の陣へ移し、
//   二波目〜四波目が本人の七十一〜百五m で組んで十五〜二十秒歩き、三波目は討0 のまま味方に了）：本人の後ろも含めた輪から画面に映らない出所を選び、
//   映らない所を選べた時だけその場に組む（k780PlacePop・上田・岩村と同じ口）。映らない所が無ければ前の通り（数・強さ・刻は同じ・?k1226wh=0 で前）
const SK_WH_OFF = typeof location !== 'undefined' && /[?&]k1226wh=0(&|$)/.test(location.search);
saika.k780WavePlace = (rt, p) => {
  if (SK_WP_OFF || !p) return null;
  const W = rt.world, A = rt.army, tm = rt.player?.u?.team, cam = rt.camera;
  const half = W?.half || 1e9, lim = Math.min(rt.def?.moveLim || 1e9, half - 4) - 6;
  const wet = (x, z) => (W?.inWaterAt && W.inWaterAt(x, z)) || W?.walkable?.(x, z) === false;
  const fwd = cam ? Math.atan2(p.z - cam.position.z, p.x - cam.position.x) : 0;
  const h0p = W?.heightAt ? W.heightAt(p.x, p.z) : 0;
  let best = null, bs = 1e9, bestSeen = false;
  // 12/26 17:30 UTC 雑賀の持ち主（K1226WC）：本人が川と布陣から百m 越えて南へ流れた時は、前の半円だけでなく本人の後ろ（真ん中寄り）の出所も選べるようにする
  const far = !SK_WC_OFF && Math.hypot(p.x, p.z) > 100, nI = far || !SK_WH_OFF ? 20 : 11;
  saika.k780PlacePop = false;
  for (const k of [40, 34, 46]) for (let i = 0; i < nI; i++) {
    const a = fwd + (i - 5) * Math.PI / 10, q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || wet(q.x, q.z)) continue;
    let ok = true;
    for (let j = 1; j < 8 && ok; j++) if (wet(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8)) ok = false;
    if (ok && W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - h0p) > 10) ok = false;
    if (!ok) continue;
    try { if (A?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
    let n = 0;
    for (const u of A?.units || []) if (u.alive && !u.gone && !u.isPlayer && u.team === tm && Math.abs(u.pos.x - (q.x + p.x) / 2) < 22 && Math.abs(u.pos.z - (q.z + p.z) / 2) < 22) n++;
    // 12/26 雑賀の持ち主（act bot 1627：締めの四波の出所が (-11,-24)→(59,-129)→(60,-179)→(61,-212) と波ごとに南へ四十m ずつ退き、本人は小雑賀川と
    //   両軍の布陣（K781）から二百m 離れた地の端で斬り合った）：川の辺りから百十m を越える出所は一m ごとに〇・五の重みで避ける（数・強さ・刻は同じ・?k1226wc=0 で前）
    const seen = !SK_WH_OFF && cam && seenSpot(rt, q.x, q.z);
    const sc = n + Math.min(Math.abs(i - 5), 20 - Math.abs(i - 5)) * 0.3 + (SK_WC_OFF ? 0 : Math.max(0, Math.hypot(q.x, q.z) - 110) * 0.5) + (seen ? 40 : 0);
    if (sc < bs) { bs = sc; best = q; bestSeen = seen; }
  }
  if (best && !SK_WH_OFF && cam && !bestSeen) saika.k780PlacePop = true;
  if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:雑(${best.x | 0},${best.z | 0})味${bs | 0}${saika.k780PlacePop ? '隠' : ''}`);
  return best;
};
saika.k780WaveTick = (rt, W, dt) => {
  if (SK_WP_OFF || !W?.g || W.g.routed) return;
  //   act bot 0313 の二本：波は本人の八〜二十m まで来るが、本人の周りの厚い味方（味 9〜10）の刃で先に崩れ本人の討0〜1＝越前と同じく新手は本人でない者の刃に三倍固く（本人への強さと数は同じ）
  if (!W.g._skNpc) { W.g._skNpc = true; W.g.defMultNpc = Math.max(W.g.defMultNpc || 0, 3); }
  if ((W.skAimT = (W.skAimT || 0) - (dt || 0)) > 0) return;
  W.skAimT = 3;
  const p = rt.player?.u?.pos;
  if (p) W.g.anchor = { x: p.x, z: p.z };
};
//   選んだ出所に組む（共通の隠しが端の陣へ回し、二百九十m 先から歩かせた・0313-2 の三波目）
saika.k780PlacePop = !SK_WP_OFF;
saika.k780FocusMe = (rt, W) => {
  if (SK_WP_OFF || !W?.g?.center || !W.g.count) return false;
  const c = W.g.center(), p = rt.player?.u?.pos;
  // 12/26 04:50 UTC クラウド 雑賀の持ち主（act bot 0441：締めの四波とも波の真ん中が本人の三十〜六十五m に留まり、波ごとに討0＝本人が歩くと四十m の内へ入らず寄せない）：
  //   七十m の内なら本人へ寄せる（兵の数・強さ・刻は同じ・?k1226fm=0 で前）
  return !!p && Math.hypot(c.x - p.x, c.z - p.z) < (SK_FM_OFF ? 40 : 70);
};
const SK_FM_OFF = typeof location !== 'undefined' && /[?&]k1226fm=0(&|$)/.test(location.search);
// 12/23 同じ持ち主（act bot 0307〜0321：逆寄せの波が本人の八〜二十m に寄っても bot は打ち掛からず、六波で本人の討0〜1）：
//   越前・天王寺と同じく、逆寄せの波の間は命が半ばより上なら受けて立つ（bot の頭だけ・兵の数・強さは同じ・?k1223bd=0 で前）
const SK_BD_OFF = typeof location !== 'undefined' && /[?&]k1223bd=0(&|$)/.test(location.search);
// 12/26 16:00 UTC 同じ持ち主（act bot 1545：締めの波が本人の四〜七m まで寄っても十五人のまま波ごとに討0〜3＝堤と送りの段の傷で命が半ばを割り、bot は受けて立たない）：
//   受けて立つ命の境を半ば→三割に（bot の頭だけ・人の遊び・兵の数・強さは同じ・?k1226bd=0 で前）
const SK_BD2_OFF = typeof location !== 'undefined' && /[?&]k1226bd=0(&|$)/.test(location.search);
saika.botDuel = (b) => (!SK_BD_OFF && b._k780j?.wave && !b._k780j.done && b.player?.u?.hp > b.player.u.maxHp * (SK_BD2_OFF ? 0.5 : 0.3) ? true : null);
// 12/26 19:55 UTC 同じ持ち主（act bot --mobile 1945：締めの四波目で 598秒に命が二割を切り『退』で締め、戦が九分五十九秒で終わった〔K658・K804 の十二〜十八分〕）：
//   賤ヶ岳・道明寺・鳶ヶ巣・木津・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（命の下限二割で倒れない・兵の数・強さ・刻は同じ・?k1226sst=0 で前）
if (!/[?&]k1226sst=0(&|$)/.test(globalThis.location?.search || '')) saika.k780Stay = true;
// 和議・退きの札と語り・余韻（end の終わり。12/23 18:00 に逆寄せの後へ回せるよう分けた）
function saikaEndTail(rt, held, reason) {
  const F = rt.flags;
    rt.banner(held ? '雑賀の誓紙を受け取った' : '先手は後ろの陣へ引く', held ? '高岸は越えられず、和議で兵を返す' : reason);
    // 勝ち切らない終わり（和議）。共通の「合戦に勝利」の大きな字は出さない。
    if (held) F.victoryShown = true;
    if (held) {
      rt.say('雑賀の使者', '年寄衆七人の誓紙にござる。信長様に従い申す', 5);
      rt.after(5, () => rt.say('佐久間信盛', '受け取った。上様へ届ける。約束を守れ', 4));
    } else rt.say('堀秀政', 'これまでじゃ。後陣へ引け！　散らずに退け', 5);
    // 任務の成否で雑賀全軍を敗走させない。対陣のまま閉じ、飛んでいる矢玉と傷は残す。
    if (!held) rt.after(5, () => rt.say('語り', F.reached ?
      '高い岸と鉄砲に阻まれ、堀秀政は引いた。川を挟む対陣は続く' :
      F.pulled < 3 ? '渡る道を通せず、先手は引いた。川を挟む対陣は続く' :
      '西岸へ届かず、先手は引いた。川を挟む対陣は続く', 4));
    rt.after(10, () => rt.say('語り', held ? '雑賀と和議を結んだ。次は北国、手取川へ' : 'やがて雑賀と和議を結ぶ。次は北国、手取川へ', 4));
    // 共通の目標達成による早仕舞いも待たせ、法螺・堀の台詞・鉦まで流してから結果へ渡す。
    if (held) {
      installYoin(rt);
      rt._closing = { at: rt.t + YOIN_SEC, info: { scriptedEnd: true }, delay: 0 };
    }
    else rt.finish({ scriptedEnd: true, failureReason: reason }, 16);
}
saika.k780Resume = (rt) => {
  const F = rt.flags;
  if (F._k1223yTail == null) return false;
  const r = F._k1223yTail; F._k1223yTail = null;
  saikaEndTail(rt, true, r);
  // 12/23 20:00 UTC クラウド 雑賀の持ち主（18:08 の枝の act bot：逆寄せの〔済〕の後に残った新手が本人を囲んで倒し、一本は九百九十秒を越えても締まらなかった）：
  //   余韻に入ったら残る敵の組を背を向けさせ（和議で兵を返す）、本人は余韻の間倒れない（共通の締めと同じ invuln）。余韻の刻を三秒過ぎても締まらなければ締める
  const me = rt.player.u.team;
  for (const g of rt.army.groups) if (g.team !== me && !g.civ && g.count > 0 && !g.routed) { g.noRout = false; g.focus = null; g.hunt = false; g.order = 'flee'; g.routed = true; g.morale = 0; rt.army.routStep?.(g, 0); }
  rt.player.u.invuln = true;
  rt.after(YOIN_SEC + 3, () => { if (!rt.over) { rt._closing = null; rt._closingDone = true; rt.finish({ scriptedEnd: true }, 0); } });
  return true;
};
// 12/24 16:50 UTC クラウド 雑賀の持ち主（act bot --mobile 描かず 1642：締めの逆寄せ 580〜588秒の三波が〔送n:1〕＝新手が一人ずつしか立たず、本人の四十六〜六十六m 先で尽きた扱い）：
//   共通の本物の兵の上限（K1270）で波が削られていた。岩村・賤ヶ岳と同じ共通の口（def.k780CapKeep）で、波を十四人までは上限で削らない（数の書き・強さ・出所は同じ・?k1224sck=0 で前）
if (!/[?&]k1224sck=0(&|$)/.test(globalThis.location?.search || '')) saika.k780CapKeep = 14;

// 12/26 22:55 UTC クラウド 雑賀の持ち主（K1497・K1226TK の後の act bot 2243：締めの四波のうち三波が〔了将〕で十五〜二十秒で次へ移り、二波目は本人の二十六m で
//   本人の討0 のまま将が味方に討たれた・四波目は本人の一〜三m で三十秒 討0）：諏訪原・長篠と同じ共通の口（k780_jikan の def.k780LeadSec）で、波の侍大将は本人が当てる前は
//   味方の刃で六割より減らず、本人が当ててから二十五秒より早くは倒れない（大将を討てば波が崩れる決まり・人数・出所・寄せ方・描く物は同じ）。?k1226lsc=0 で前
if (!/[?&]k1226lsc=0(&|$)/.test(globalThis.location?.search || '')) saika.k780LeadSec = 25;
// 12/31 06 UTC クラウドせ（K1497 雑賀・act --mobile 描かず三本の跡：竹束〈step 4〉と寄せ〈step 5〉で共通の関〈k1489_gate〉が閉じると、一番近い敵＝西岸の高岸の上の
//   「柵を守る雑賀衆」(-26〜-40) に「敵」の印を立て、本人は任務〈東岸で列を組め・寄せを払え〉と逆に川を西へ渡り直して高岸の下 (-20〜-36) で四十〜六十秒「行けない」まで立ち、
//   一本は戻る間に気力 3 まで使い切って川下の寄せ十五人に囲まれ 582秒で倒れた）：上田と同じ共通の口で、step 4・5 は一番近い敵が西岸（x<-18）なら関を閉じず、閉じていれば開いて貸しを持ち越す
//   （兵の数・強さ・出し入れ・描く物は同じ・半秒に一度だけ数える・?k1231se=0 で前）
const K1231SE = !/[?&]k1231se=0\b/.test(globalThis.location?.search || '');
saika.k89Skip = (rt) => {
  const st = rt.flags?.step || 0;
  if (!K1231SE || (st !== 4 && st !== 5)) return false;
  const F = rt.flags;
  if (F._k1231seT != null && rt.t - F._k1231seT < 0.5) return F._k1231se;
  F._k1231seT = rt.t;
  const P = rt.player?.u?.pos; if (!P) return (F._k1231se = false);
  let b = null, bd = 90;
  for (const g of rt.army.groups) { if (!g || g.team !== 1 || g.routed || g.hidden || !g.count) continue; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.isStruct) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } } }
  return (F._k1231se = !!b && b.pos.x < -18);
};
saika.k89Open = (rt) => saika.k89Skip(rt);
