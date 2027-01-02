// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { DEBAN, debanTasu } from './k0102_deban.js';   // 1/02 競4-2b：出番の組の足し（?k0102db=0 で前）
import { maeKatta } from './cleared.js';
import { UX } from './unit_x.js';
import { seenSpot, inViewSpot } from './spawn_sight.js';   // 12/26 09時 クラウド 天王寺砦の持ち主：逆寄せの出所（k1226wp）
import { litWood } from './lit_wood.js';
import { jikanOn, jikanPin } from './k780_jikan.js';
import { FACTION } from './units_data.js';   // 12/24 クラウド 天王寺砦の持ち主：供回りの形の温め（k1224rw）
import { idMark, idRestore } from './units_group.js';
import { k1345Kind, k1345Geo } from './k1345_buhin.js';
import { rosterPlan, rosterBuild } from './jinkei_roster.js';
// ======================================================================
// 織田家編　天王寺の戦い（天正四年五月七日）
// 石山本願寺を囲む織田方の天王寺砦（明智光秀らが守る）を、本願寺勢一万五千ほどが囲んだ。
// 信長は京から百騎ほどで若江へ入り、七日に集まった三千ほどで後詰に向かい、自ら先頭に立って囲みを破った。
// 信長は足に鉄砲の傷を負ったが、砦に入った後、再び打って出て本願寺勢を崩した。
// 自分は砦の守備隊。籠城→三段の後詰と呼応→砦で合流→二段で再攻撃→城戸口へ追う。
// 信長公記巻九（三）（四）を優先。若江からの全行程は場外とし、住吉口（南）から砦へ突入。
// 北（-z）は石山本願寺。砦から約二・五キロ。細かな縄張りと本陣位置は推定。
// ======================================================================
import * as THREE from 'three';
import { SASHI_ALL } from './world_army_geometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dobei, hashigo, takataba, takatabaRow, nobori, hut, yagura, tawara, kabukimon, tobira, jinmaku, dou, dorui, village, castleBoardFence, campfire, shogi, hatazao, solidRect, solidCircle, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { extScatter } from './props_ext.js';
import { addInterior } from './naka.js';
import { RANKS } from './state.js';
import { S as SETTINGS } from './settings.js';
import { segHit } from './units.js';
import { sfx } from './audio.js';
import { enemyGroup, allyGroup, centerOf } from './bhelp.js';
import { dress, gone } from './b_inabayama.js';
import { namuTex } from './b_nodafukushima.js';
import { battleEvent, EVENT_MESSENGER, EVENT_REINFORCEMENT, EVENT_VOLLEY, EVENT_COMMANDER_ADVANCE, EVENT_RETREAT } from './battle_events.js';
import { camp } from './b_mid.js';
import { sightPoint } from './battle_sight.js';
import { heightOf, buildCastlePlan } from './castle_plan.js';
import { horiboriHeight, mizubori } from './castle_parts.js';
import { castlePart } from './cgt_castle.js';
import { reset as flReset, groundAt, addDeck } from './floors.js';
import { NAKA } from './naka.js';
import { aimArm, bodyGeometry } from './units_model.js';
import { lodSwap, muddyFlag } from './units_flags.js';
import { dirtTex, mudTex } from './nature.js';
import { makeNawabari } from './nawabari.js';
import { timeslipField } from './timeslip_field.js';
import { goalsTick } from './hud_goals.js';
import { fiveGoals } from './goals5.js';
import { isEn, addEn } from './i18n.js';
if (isEn()) await import('./i18n_tennoji.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ読む。12/01：戦を始める前に待つ（任務の一覧『1 天王寺砦の南の門で…』が表の届く前に一瞬残った）
import { install as installHarada } from './tennoji/harada.js';   // ①の前：原田勢を収める（0〜3分）
import { install as installYabure } from './tennoji/yabure.js';   // 籠城の中：原田討死の報せと西の柵の破れ（3〜6分）
import { install as installFushou } from './tennoji/fushou.js';   // 後詰の中：信長、足を撃たれる（7〜9分）
import { install as installHangeki } from './tennoji/hangeki.js';   // 再攻撃の中：信長の旗・本願寺の一斉射（9〜12分）
import { install as installOiuchi } from './tennoji/oiuchi.js';   // 追撃の道中（12〜14分）
import { install as installYoin, YOIN_SEC } from './tennoji/yoin.js';   // 勝った後の余韻（最後の八秒）
import { install as installSento } from './tennoji/sento.js';   // 後詰と再攻撃の間、信長が手の先頭に立つ（K295）
import * as kakoi from './tennoji/kakoi.js';   // K361：砦を四方から囲む幟の林・四方の鉄砲・柵への寄せ・地図の輪と後詰の近づき
import { isTouch as TENNO_TOUCH } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { TENNOJI_PLAN, T_GATE, T_HONGATE, SOTO_POLY, HON_POLY, T_HOUSES, T_ROADS } from './castles/tennoji.js';

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。本人が深手の時と、定義が門・櫓へ向けた組は外す。共通の兵の考えは触らない。
function huntPlayer(rt, dt) {
  const F = rt.flags;
  const P = rt.player.u;
  if (!P) return;
  // 終戦・戦闘不能の直後は半秒の見回りを待たず、本人への追尾を外す。
  if (rt.over || F.ending || !P.alive || P.dying || P.woundOut || P.fleeing) {
    for (const g of rt.army.groups) if (g.focus === P) g.focus = null;
    return;
  }
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const weak = P.hp < P.maxHp * 0.4;
  // 11/22 09:00 UTC クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot の倒れ方が毎回違う〈門前の鉄砲・本願寺の本隊・道を塞ぐ殿〉＝
  //   三十歩内の敵の組が皆、総大将の本人へ向いて囲んでいた）：信長で出陣では総大将は馬廻と先手の後ろに居る＝本人へ向けるのは十二歩内の組だけ（家臣の版は今まで通り）
  const huntR = rt.G.lord ? 12 : 30, dropR = rt.G.lord ? 20 : 45;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.noHunt) continue;
    const mine = g.focus === P;
    if (g.focus && !mine) continue;
    if (g.routed || weak || g.order !== 'attack' || g.isPlayerSquad) { if (mine) g.focus = null; continue; }
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    // 柵越しの本人への追尾で、門へ寄せた隊を再び砦の脇へ引き戻さない。
    // 味方の柵も歩いて越せないので、両軍の柵を調べて通常の攻めへ戻す。
    if ((mine || d < huntR) && rt.army.wallBetween(c, -1, P.pos, false)) {
      if (mine) g.focus = null;
      continue;
    }
    // 11/28 23:55 UTC クラウド 天王寺砦の一時間の持ち主（K582：act bot --mobile 描かず 96〜124秒、籠城の段で門の口 z−42 の寄せ手が皆
    //   本人〈門内の槍の列の後ろ z−46.7〉へ向いたまま、間に立つ明智の槍の列と斬り合わず五m 先で二十秒立ち止まった＝門の斬り合いが止まる）：
    //   組の真ん中と本人の間に、味方の兵が二人以上挟まる時は本人へ向けず、ふつうの攻めで前の列と斬り合わせる
    if ((mine || d < huntR) && !rt.G.lord && d > 3) {
      let mid = 0;
      const vx = P.pos.x - c.x, vz = P.pos.z - c.z, L2 = vx * vx + vz * vz;
      for (const u of rt.army.units) {
        if (u.team !== 0 || u === P || !u.alive || u.gone || u.dying || u.fleeing || u.woundOut) continue;
        const wx = u.pos.x - c.x, wz = u.pos.z - c.z, k = (wx * vx + wz * vz) / L2;
        if (k <= 0.05 || k >= 0.92) continue;
        if (Math.hypot(wx - vx * k, wz - vz * k) < 1.6 && ++mid >= 2) break;
      }
      if (mid >= 2) { if (mine) g.focus = null; continue; }
    }
    if (!mine && d < huntR) g.focus = P;
    else if (mine && d > dropR) g.focus = null;
  }
}
// 12/05 18:00 UTC クラウド 天王寺砦の一時間の持ち主：本人へ寄せる小さな組が、道中の後詰や後備えと斬り合って本人まで届かない（段の討ち取り0）。
//   far(live) が真の間は道中の味方を的にせず（味方からの傷はそのまま受ける）、本人を的に保って歩かせ、着いたら元の寄せ（aggro・seekRange）に戻す。
function rushPast(rt, g, still, far, aggro, seekRange) {
  g.aggro = 0; g.seekRange = 0;
  const tick = () => {
    const F = rt.flags, P = rt.player.u;
    const live = g.units.filter((v) => v.alive && !v.fleeing && !v.gone && !v.dying);
    if (!F.ending && !rt.over && still() && live.length && far(live) && P.alive) {
      g.focus = P;
      for (const v of live) if (v.target && v.target !== P) { v.target = null; v.aiT = 0; }
      rt.after(0.5, tick); return;
    }
    g.aggro = aggro; g.seekRange = seekRange;
  };
  tick();
}
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
// 深手で戦えない兵だけが残った隊も、敵の抵抗が終わったと数える。
const spent = (g) => gone(g) || !g.units.some((u) => u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut);

// 戦の節目だけ鳴らす。合成の合図を既存の音源制限と距離・向きの処理へ渡す。
function tennojiCue(rt, kind, text, at, id = 'main') {
  const o = rt.objectives.find((o) => o.id === id);
  if (o) { o.cue = '合図：' + text; o.cueT = rt.t; }
  rt.army.playFar('sig_' + kind, at, 1);
  if (kind === 'kakari') {
    const step = rt.flags.step;
    rt.after(2.2, () => {
      const u = rt.player.u;
      if (!rt.over && !rt.flags.ending && rt.flags.step === step && u.alive && !u.dying && !u.woundOut && !u.fleeing)
        rt.army.playFar('toki', at, 0.8);
    });
  }
}

const K1212LR_OFF = typeof location !== 'undefined' && /[?&]k1212lr=0(&|$)/.test(location.search);
const K1212TK_OFF = typeof location !== 'undefined' && /[?&]k1212tk=0(&|$)/.test(location.search);
const K1212TO_OFF = typeof location !== 'undefined' && /[?&]k1212to=0(&|$)/.test(location.search);
const K1212HD_OFF = typeof location !== 'undefined' && /[?&]k1212hd=0(&|$)/.test(location.search);
const K1212AT_OFF = typeof location !== 'undefined' && /[?&]k1212at=0(&|$)/.test(location.search);
const K1224RW_OFF = typeof location !== 'undefined' && /[?&]k1224rw=0(&|$)/.test(location.search);
const K1225KW_OFF = typeof location !== 'undefined' && /[?&]k1225kw=0(&|$)/.test(location.search);   // 12/25 クラウド 天王寺砦の持ち主：読めた後の K697 の写しの温め
const K1212WJ_OFF = typeof location !== 'undefined' && /[?&]k1212wj=0(&|$)/.test(location.search);
const K1225WO_OFF = typeof location !== 'undefined' && /[?&]k1225wo=0(&|$)/.test(location.search);
const K1225WO2_OFF = typeof location !== 'undefined' && /[?&]k1225wo2=0(&|$)/.test(location.search);   // 12/25 01:05 UTC 天王寺砦の持ち主：砦の外の兵の塀越しの的の拾い直し
const K1213WL_OFF = typeof location !== 'undefined' && /[?&]k1213wl=0(&|$)/.test(location.search);
const K1212KT_OFF = typeof location !== 'undefined' && /[?&]k1212kt=0(&|$)/.test(location.search);
const K1212SM_OFF = typeof location !== 'undefined' && /[?&]k1212sm=0(&|$)/.test(location.search);
const K1212SF_OFF = typeof location !== 'undefined' && /[?&]k1212sf=0(&|$)/.test(location.search);
const K1224BW_OFF = typeof location !== 'undefined' && /[?&]k1224bw=0(&|$)/.test(location.search);   // 12/24 10:40 打って出で味方の一段目が堀の外へ来るまで東の角の北で待たせる直しを前に戻す旗
const K1219AR_OFF = typeof location !== 'undefined' && /[?&]k1219ar=0(&|$)/.test(location.search);
const K1224BK_OFF = typeof location !== 'undefined' && /[?&]k1224bk=0(&|$)/.test(location.search);   // 12/24 07:00 段3 の打って出を破れ口の門徒を払うまで待たせる直しを前に戻す旗
const K1225MS_OFF = typeof location !== 'undefined' && /[?&]k1225ms=0(&|$)/.test(location.search);   // 12/25 06:50 K1497 歩くだけの任務を畳んで五つにした直しを前の八つに戻す旗
const K1224FS_OFF = typeof location !== 'undefined' && /[?&]k1224fs=0(&|$)/.test(location.search);
// 12/24 08:30 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0757〜0830 の六本の足跡：段3 の本人の討0〜2 の回は、破れ口の門徒が東の長屋の戸口 (8〜16,-53〜-57) で
//   明智勢と揉み合い、本人は行き先のピン「番所の裏」(-7,-54) で十五〜二十m 離れて立ったまま＝ピンが敵のいない所を指していた）：
//   破れ口の門徒が砦の内に生きて残る間は、番所の裏のピンをその組の真ん中へ移す（払えばピンは番所の裏へ戻る）。?k1224bp=0 で前
const K1224BP_OFF = typeof location !== 'undefined' && /[?&]k1224bp=0(&|$)/.test(location.search);
// 12/24 12:05 UTC クラウド 天王寺砦の持ち主（09:39 の回の未・段3 の本人の討0〜3：足跡で破れ口の門徒が本人の三〜六m で明智勢を的に五十秒、
//   本人（bot）は敵を五m 内しか探さず、ピンが破れ口の組の真ん中へ移っても番所の裏 F.gz へ歩いて立っていた＝遊ぶ人はピンへ行くのに bot だけ行かない）：
//   bot は段3 でピン（breachPin）へ歩き、破れ口の門徒は十m 内なら詰めて斬る（戦の数・強さ・描く物は変えない・bot の頭だけ）。?k1224bb=0 で前
const K1224BB_OFF = typeof location !== 'undefined' && /[?&]k1224bb=0(&|$)/.test(location.search);
function breachPin(rt, home) {
  const F = rt.flags;
  if (K1224BP_OFF || rt.G?.lord) return home;
  let x = 0, z = 0, n = 0;
  for (const g of [F.fortSneak, F.fortSneak2]) if (g) for (const v of g.units) {
    if (!v.alive || v.gone || v.dying || v.fleeing || v.woundOut || !inPoly(SOTO_POLY, v.pos.x, v.pos.z)) continue;
    x += v.pos.x; z += v.pos.z; n++;
  }
  return n ? { x: x / n, z: z / n } : home;
}
// 1/02 kaito2 S1 K1295（kaito 12/21「急に現れない」）：破れ口の門徒は戸口 (15,-57.5) に並べて出すので、本人が戸口を見ていると 25m 先に 6 人が急に現れた。
//   ?k1295t=1 の時は、戸口が画に映る間（建物の陰は映らないと数える）は出さず、目を離した時に出す。既定は切
const K1295T = !(typeof location !== 'undefined' && /[?&]k1295t=0(&|$)/.test(location.search));   // 1/02 皆の既定へ（前の行の ?k1295t=1・既定は切、は古い。?k1295t=0 で前）
const doorSeen = (rt) => K1295T && inViewSpot(rt, 15, -57.5, 3);
const K1219NG_OFF = typeof location !== 'undefined' && /[?&]k1219ng=0(&|$)/.test(location.search);   // 12/19 10:50 破れ口の門徒を共通の置き直し（hiddenFrom・guardSpawn）を通さず西の長屋の陰に出す直しを前に戻す旗
// 12/19 18:00 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1750 の 93秒 fort ★★「行き先の印に着いても6秒なにも起きない」）：入城の段で本人が門の口 (2,-35)〜(0,-39) の道しるべに着いても、
//   信長の列と門の口で揉み合って番所の裏の十六m 内へ入れず、破れ口の門徒が出るのが十秒遅れた → 番所の裏の二十四m 内（門の口の内）で出す。?k1219tf=0 で前
const K1219TF_OFF = /[?&]k1219tf=0/.test(globalThis.location?.search || '');
// 12/19 20:00 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1949 ★★ 182秒 regroup「着いても六秒なにも起きない」）：合流の段（2.75）で本人が門の口 (5,-32)＝印から二十五m に
//   七十六秒立ったまま、二十四m に届かず破れ口の門徒が出なかった（段が 117→193秒）→ 合流の段は五秒経てば印の六十m 内で出す（数・強さ・道は同じ）。?k1219rg=0 で前
const K1219RG_OFF = /[?&]k1219rg=0/.test(globalThis.location?.search || '');
// 12/19 09:40 UTC 天王寺砦の持ち主：後詰の段で門前が空き「門前を守る あと8秒」の数え中も、毎コマ「！信長の列が危うい。信長の傍へ寄り、敵を払え」で上書きされ、
//   払う敵が居ないのに警めの札が出て数えが見えなかった（描かずの跡 82〜90秒）。数えの間は警めを出さない。?k1219sc=0 で前
const K1225PJ_OFF = typeof location !== 'undefined' && /[?&]k1225pj=0(&|$)/.test(location.search);   // 12/25 列を揃える段の六十m 内の待ちを前の六十秒に戻す旗
// 12/26 天王寺砦の「つづきから」で負ける件（?t1226rs=0 で前）：①続けた直後、開戦の並びの兵が「戦の途中に生まれた組」と見られて戦場の端へ移り、後詰が 180秒で門に着けず負けた
//   ②段2より後の記録が、信長が撃たれる場面（fushou.js）待ちで入城（inFort）へ進めず段1からになった
const T1226_OFF = typeof location !== 'undefined' && /[?&]t1226rs=0(&|$)/.test(location.search);
const K1219SC_OFF = typeof location !== 'undefined' && /[?&]k1219sc=0(&|$)/.test(location.search);   // 12/19 番所の裏に着いた時の二組目の門徒を前に戻す旗
// 12/25 09:50 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0941＝156秒〔失〕「打って出た二隊が崩れた」：打って出の段に入った一秒後に負け。
//   一段目・二段目は囲みと門前の段で既に二割五分を切っていた）：打って出の段に入った時の生きている数を元に崩れを測り、四人を割って入った組は数えない。?k1225sk=0 で前
const K1225SV_OFF = typeof location !== 'undefined' && /[?&]k1225sv=0(&|$)/.test(location.search);   // 12/25 打って出の段で塀ぎわに留めた組を本人へ懸からせるのを前に戻す旗
// 12/25 11:50 UTC クラウド 天王寺砦の持ち主（11:27 の回・act bot --mobile 描かず 1136：打って出の段が七十九秒・本人の討0 で追撃へ移った＝囲みが味方に崩され、
//   本人は北の囲みの四十m に入っただけで済。K1497「易しすぎにしない」）：本人がこの段で三人討つまでは追撃へ移さず、堀沿いに押し返す組を五度まで出し続ける（段の百五十秒で必ず移るのは同じ）
const K1225SQ_OFF = typeof location !== 'undefined' && /[?&]k1225sq=0(&|$)/.test(location.search);
// K1567（?try=1 の裏・?k1567=0 で前）：打って出の「着いた」は北の印の左右九十m内だけ（東へ大きく外れた所 x=200 でも着き扱いになっていた）
const K1567 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1567');
const K1225SK_OFF = typeof location !== 'undefined' && /[?&]k1225sk=0(&|$)/.test(location.search);
const K1226RA_OFF = typeof location !== 'undefined' && /[?&]k1226ra=0(&|$)/.test(location.search);   // 12/26 二段目の引き直しで要を兵の真ん中へ戻すのを前に戻す旗
const K1226RB_OFF = typeof location !== 'undefined' && /[?&]k1226rb=0(&|$)/.test(location.search);   // 12/26 砦の内の着いた扱いを道の終わりが砦の内の組だけにするのを前に戻す旗
const K1226NB_OFF = typeof location !== 'undefined' && /[?&]k1226nb=0(&|$)/.test(location.search);   // 12/26 打って出の段の信長の手の負けの境を段に入った時の数で数えるのを前に戻す旗
const K1223_NB_OFF = typeof location !== 'undefined' && /[?&]k1223nb=0(&|$)/.test(location.search);   // 12/23 救援の段の信長の手を寄せ手にだけ固くするのを前に戻す旗
const K0102NK_OFF = typeof location !== 'undefined' && /[?&]k0102nk=0(&|$)/.test(location.search);   // 01/02 救援の段の信長の手の名の無い兵を、寄せ手の一撃（IK1227）・致命傷で抜かせない（docs/specs/tennoji_nk_0102.md）を前に戻す旗
const K0102SN_OFF = typeof location !== 'undefined' && /[?&]k0102sn=0(&|$)/.test(location.search);   // 01/02 破れ口の死兵（味方の刃を五分しか受けない）が味方を斬る刃を一割に（docs/specs/tennoji_sn_0102.md）を前に戻す旗
// 01/02 13:10 UTC クラウド 天王寺砦の持ち主（checklist K0102NK の足し二「信長の手が十秒に十人余り討たれる」：描かず zensen_tooshi 330 秒・討死の出所の probe 二本で、
//   信長の手 22 人のうち討死 11・9 人、その九人ずつが『破れ口から入り直す門徒』（六人・本人の手で討たせるため味方の刃を五分しか受けない・頭を討たれても崩れない死兵）の刃＝
//   味方が斬っても減らない組が、本人へ歩く道で信長の手を一方的に斬っていた）：その組（と二組目）の刃は、本人でない名の無い味方へは一割だけ通す（組が受ける五分と釣り合う・二割五分では一太刀五十〜六十の刃が十五残り二太刀で倒れた）。
//   受ける傷の割り・数・強さ・本人への刃・道は同じ。組が出た時に一度だけ包む（それまで毎回の仕事は増えない）。?k0102sn=0 で前
function sneakSoftOnAllies(rt, F) {
  if (K0102SN_OFF || rt.army._tnSn) return;
  rt.army._tnSn = true;
  const dmg = rt.army.damage;
  rt.army.damage = function (t, amount, src, opts) {
    const g = src && src.group;
    if (g && amount > 0 && (g === F.fortSneak || g === F.fortSneak2) && t && !t.isPlayer && !t.name && t.team === rt.player?.u?.team) amount *= 0.1;
    return dmg.call(this, t, amount, src, opts);
  };
}
// 01/02 15:05 UTC クラウド 天王寺砦の持ち主（14:32 の回・描かず probe 十二本の一本：段1 の 58〜60秒に囲みの門徒の騎馬が信長の手を四人、二秒で踏み倒した。
//   出所は騎馬の踏み当たり（army_think.js の this.damage を直に呼ぶ口）で、K1223NB の固さ defMultNpc 1.8 は斬り合いの口だけが読むので、踏み当たりは固さを見ず一当たりで命の全部を抜いていた）：
//   守る間（defMultNpc が立っている間）だけ、信長の手の名の無い兵への騎馬の踏み当たりを固さで割る（斬り合いと同じ割り・数・寄せ手の強さ・本人への当たりは同じ）。
//   段1 の頭で一度だけ包む（それまでの毎回の仕事は増えない）。?k0102tr=0 で前（docs/specs/tennoji_tr_0102.md）
const K0102TR_OFF = typeof location !== 'undefined' && /[?&]k0102tr=0(&|$)/.test(location.search);
function nobuTrampleSoft(rt, F) {
  if (K0102TR_OFF || rt.army._tnTr || !F.nobu) return;
  rt.army._tnTr = true;
  const dmg = rt.army.damage, g = F.nobu;
  rt.army.damage = function (t, amount, src, opts) {
    if (amount > 0 && t && t.group === g && g.defMultNpc > 1 && !t.isPlayer && !t.name && src && src.mounted && opts && opts.pierce && opts.kind === 'thrust' && opts.raw === amount) { amount /= g.defMultNpc; opts.raw = amount; }
    return dmg.call(this, t, amount, src, opts);
  };
}
const K1219RC_OFF = typeof location !== 'undefined' && /[?&]k1219rc=0(&|$)/.test(location.search);   // 12/19 道の見通しで柵を先に見る直し（答えは同じ）を前に戻す旗
const K1214TN_OFF = typeof location !== 'undefined' && /[?&]k1214tn=0(&|$)/.test(location.search);   // 12/14 足軽も後詰の側の直しを前に戻す旗
// kaito 12/14「織田の天王寺は、自分は守る側じゃなくて、信長と救う側」：足軽の版も信長の後詰（三千）の先手に入れ、住吉口から囲みを破って砦と合流し、打って出て追い崩す。
//   合流（inFort）までの流れは信長で出陣の後詰の筋を使い、入城の後は今までの家臣の筋（打って出・追撃）のまま。
const RELIEF = (rt) => !!rt.G.lord || !K1214TN_OFF;
const K1211TN_OFF = typeof location !== 'undefined' && /[?&]k1211tn=0(&|$)/.test(location.search);   // kaito_play_1211（天王寺砦）の直しを前に戻す旗
const GATE_HOLD_SECONDS = 20; // 門内を押さえ続けて初めて陥落。押し返せば数え直す。
const FORT = { x: 0, z: -62, r: 18 };      // 天王寺砦（口は南）
const SHELTER = { x: -4, z: -74 };        // 主郭の門から六メートル奥。手当てに必要な護衛の六メートル以内に収める。
const GATE_REAR = { x: T_GATE.x, z: T_GATE.z - 6 };
const GATE_FRONT = { x: T_GATE.x, z: T_GATE.z - 3 };   // 門の口の内（明智の槍の列の三歩前）
// 南東の逆茂木の穂先（南へ約二十九メートルの線）より、五メートル外を通る。
const SORTIE_EXIT = { x: T_GATE.x, z: -24 };
const SORTIE_TURN = { x: 38, z: SORTIE_EXIT.z }; // 南門を出た後、東の堀の外へ回る角。
const HOUSE_SIDE_N = { x: 20, z: -66, inner: true }; // 東の長屋の裏から東の脇へ（南門の外への道案内のうち）
const HOUSE_SIDE_S = { x: 20, z: -56, inner: true }; // 東の長屋の東の脇の南
const K1226IH_OFF = typeof location !== 'undefined' && /[?&]k1226ih=0(&|$)/.test(location.search);
const K0102HR_OFF = typeof location !== 'undefined' && /[?&]k0102hr=0(&|$)/.test(location.search);
const SORTIE_NORTH = { x: 42, z: -110 }; // 東の逆茂木を越すまで、北へ進む道を示す。
const SORTIE_MOAT_N = { x: 0, z: -104 }; // 砦の北の土手から空堀を北へ越した先。
// 12/28 14:00 UTC クラウド 天王寺砦の持ち主（13:33 の回・18541 の続き。せっかち bot --mobile 描かず THREE_LOCAL 1346：追撃の段 557〜600秒、
//   本人が門の東の塀と空堀の間の細い土手 (3〜13,-39〜-40) で行き来し、段4・段5 の討ち取り 0 のまま切り上げ）：土手から印 (0,-24) を真っすぐ指すと
//   空堀（x4〜15・z-39.8〜-34.3 の南の腕）の西の端へ押し当たる。兵には bermBack があるが本人には無かった。
//   本人が南の土手（塀の外・堀の内の縁より北・土橋より東西）に居る時は、先に土橋の北の端 (0,-40.5) を示す（数・兵の出し入れは同じ・?k1228bm=0 で前）
const BERM_BRIDGE = { x: 0, z: -40.5, inner: true };
const K1228BM_OFF = typeof location !== 'undefined' && /[?&]k1228bm=0(&|$)/.test(location.search);
function sortieWaypoint(rt) {
  const p = rt.player.u.pos;
  if (!K1228BM_OFF && p.z > T_GATE.z && p.z < -38 && Math.abs(p.x) >= 2.2 && Math.abs(p.x) < 17 && !inPoly(SOTO_POLY, p.x, p.z)) return BERM_BRIDGE;
  // 堀を回り切った後に砦へ戻っても、追撃の道案内を南門へ戻さない。
  if (rt.flags.sortieClear) return null;
  if (inPoly(SOTO_POLY, p.x, p.z)) {
    // 12/26 07:55 UTC クラウド 天王寺砦の持ち主（act bot 0736：破れ口 (20,-64) の門徒を払った本人が東の長屋 (15,-63) の裏 (12〜15,-67) へ入り、
    //   印が南門の外 (0,-24) を真っすぐ示すので長屋の裏の板壁へ押し当たり、打って出・追撃の段の千秒余りを出られず切り上げた）：
    //   長屋の裏（x10.5〜20.5・z-72〜-66）に居る時は長屋の東の脇 (20,-66)、東の脇（x18〜21.5・z-67〜-58）では脇の南 (20,-56) を先に示す。?k1226ih=0 で前
    if (!K1226IH_OFF && p.x >= 10.5 && p.x <= 20.5 && p.z <= -66 && p.z >= -72) return p.x >= 18.5 ? HOUSE_SIDE_S : HOUSE_SIDE_N;
    if (!K1226IH_OFF && p.x >= 18 && p.x <= 21.5 && p.z < -58 && p.z > -67) return HOUSE_SIDE_S;
    return SORTIE_EXIT;
  }
  // 12/10 UTC クラウドわ（おかしい所 590・591：act bot 携帯 5本に1本、殿の段で本人が砦の北の柵（z-90）と空堀（z-96）の間の土手 (4,-91) へ
  //   入ると、印が南門の出口 (0,-24) を示して柵へ押し当たり九百秒出られなかった。堀の北 (4,-101) でも「回り切った」と見ず南門へ引き返させた）：
  //   砦の北の土手・空堀（外曲輪の外で z-88 より北・x-30〜30）に居る時は、堀を北へ越す印を示し、堀の北（z-99 より北）へ出たら回り切ったと見る。?k590=0 で前。
  if (K590 && p.x > -30 && p.x < 30 && p.z < -88) {
    if (p.z <= -99) { rt.flags.sortieClear = true; return null; }
    SORTIE_MOAT_N.x = Math.max(-14, Math.min(14, p.x)); return SORTIE_MOAT_N;
  }
  // 砦の北へ既に抜けた人を、東の堀まで引き返させない。
  if (p.z <= -110 || p.x >= 33.5 && p.z <= -102) rt.flags.sortieClear = true;
  if (rt.flags.sortieClear) return null;
  // 11/19 05:40 UTC クラウド 天王寺砦の持ち主（act bot 7回とも打って出の段の討ち取り0〜1：本人だけ味方の列より先に東の角 (42,-50) へ出て、
  //   八歩内に十〜十九人に寄られ、脇の味方0〜4で退き続けた）：堀の外を北へ進む間は、印を味方の列の先頭の三歩前までに縛る（本人だけ先へ出さない）
  // 11/21 クラウド 天王寺砦の持ち主（act bot 3回のうち2回：真東の道の印 (40,z) の六歩手前 x34 で「着いた」と立ち止まり、x36 に届かず印が替わらず★）：
  //   北へ向ける境を x33.5 に（そこから北の印 (42,-110) への道は東の逆茂木の枝先 x33.4 より三歩東を通る）
  if (p.x >= 33.5) return (rt.flags.step === 3 && sortieFront(rt)) || SORTIE_NORTH;
  // 11/18 クラウド 天王寺砦の持ち主（act bot・追撃の段：本人が東の堀の外 (34,-38) にいるのに、印が南門の出口 (0,-24) へ戻り、
  //   本人が砦の南東を行き来して追撃の段の百秒を一人も斬らずに終えた）：もう堀の外（x30 より東）にいる時は、真東の道（x40）へ寄せてから北へ
  // 12/05 20:50 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_sortietrace.mjs 241〜274秒：東の角 (35,-43) で囲まれて下がった本人が
  //   南東の逆茂木 (22,-33) の北の裏 (22,-35) に入ると、印が南門の出口 (0,-24) へ戻り、逆茂木に押し当たって三十三秒立ち尽くし段の討ち取り0）：
  //   外曲輪の外で砦の南東（x14 より東・逆茂木の線より北・東の堀の角より南）に居る時も、出口へ戻さず真東の道へ寄せる
  if (p.x >= 30 && p.z < SORTIE_EXIT.z - 2 || p.x >= 14 && p.z < -33 && p.z > -50) { SORTIE_GUIDE_EAST.z = Math.max(-100, Math.min(-30, p.z)); return SORTIE_GUIDE_EAST; }
  // 11/18 17:58 クラウド持ち主（act bot 242秒：「南門から外へ」の印の三歩内に着いても z が出口より二歩北のままだと印が替わらず、六秒なにも起きなかった）：
  //   門の外（外曲輪の外）で出口の四歩内に来たら、着いたと見て次の角（東の堀の外）を示す
  // 11/28 12:00 UTC クラウド 天王寺砦の一時間の持ち主（act bot POSLOG：追撃の段 360〜460秒、本人が土橋の南端 (4,-31) で印が (0,-24)〈出口の八歩一分〉と
  //   (38,-24)〈東の角〉を行き来し、百秒動けず討ち取り2のまま★＝東へ一歩出ると出口から八歩より遠くなり、印が出口へ戻る）：一度出口に着いたと見たら、
  //   堀の南（z-34 より南）にいる間は東の角を示し続ける。外曲輪の内へ戻るか、堀の北へ戻ったら覚え直す
  const F = rt.flags;
  if (F._tnExitOk && p.z >= -34 && p.z < SORTIE_EXIT.z + 8) return SORTIE_TURN;
  // 12/05 06:05 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し 263〜303秒：打って出で東の角 (57,-66) から味方の列の後ろへ傷を休めに戻った本人が、
  //   堀の南の外 (24〜28,-33) で印を南門の出口 (0,-24) へ戻され、三十秒行き来して斬り合いに戻れなかった）：門の外で出口より東の堀の南にいる時は、
  //   出口を経ずに東の角を示す（出口から東の角への道と同じ所を通る）
  if (p.x >= 10 && p.z >= -34 && p.z < SORTIE_EXIT.z + 8) return SORTIE_TURN;
  F._tnExitOk = false;
  if (Math.hypot(p.x - SORTIE_EXIT.x, p.z - SORTIE_EXIT.z) < 4) { F._tnExitOk = true; return SORTIE_TURN; }
  // 11/18 20:00 クラウド 天王寺砦の持ち主（描かずの通し：本人が (2,-28) の出口の四歩半で印が替わらず、後の列に揉まれて土橋を (0,-38) まで戻され三十秒余り）：
  //   逆茂木の穂先の線（z-29）より南の土橋の端なら、七歩の内で着いたと見る（東の角への道は逆茂木の外を通る）
  // 11/21 クラウド 天王寺砦の持ち主（act bot 3回とも追撃の始めに (5,-29) で印 (0,-24) の六歩半に二十五秒立った＝z が -28.5 を少し越えて着いた事にならず）：
  //   (4,-30) でも同じく四十秒立った（堀の外の縁で出口へ寄れない）→z-31.5 までを土橋の端と見る（東の逆茂木 (22,-33) の穂先は z-29 より北に留まり、東の角への道はその南を通る）
  if (p.z >= -31.5 && Math.hypot(p.x - SORTIE_EXIT.x, p.z - SORTIE_EXIT.z) < 8.5) { F._tnExitOk = true; return SORTIE_TURN; }
  return p.z < SORTIE_EXIT.z - 2 ? SORTIE_EXIT : SORTIE_TURN;
}
// 11/21 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が、囲みを破る段の始めから門の印へ一人で走り、
//   先手より先に本願寺の鉄砲衆の列へ入って 34 秒で倒れた）：信長で出陣の時は、先手（信長の手）が門の十二歩内に着くまで、
//   印を先手の列の真ん中に置く（公記「足軽に交じって」＝先手と一緒に進む）
const LORD_BREAK = { x: 0, z: 0 };
function lordBreakPin(rt) {
  const g = rt.flags.nobu;
  let n = 0, x = 0, z = 0;
  if (g && g.units) for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut) { n++; x += u.pos.x; z += u.pos.z; }
  if (n < 3) return T_GATE;
  x /= n; z /= n;
  // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が 30 秒で先手の列が門の十二歩内に着くと印が門そのものへ替わり、
  //   列の前へ出て門前の門徒・騎馬に囲まれ 43 秒で倒れた）：門の近くでも列の真ん中の六歩後ろ（南）を示す（総大将は先手の後ろで下知する）
  // 11/22 07:05 UTC 同（act bot 45秒：六歩後ろでは門前で揉み合う列の真ん中が門徒の群れの中にあり、着いた本人が横と背から八太刀で倒れた）→十二歩後ろ
  // 12/14 足軽の版（後詰の先手の一人）は信長の列の真ん中の二歩前＝列に交じって囲みに当たる（act bot：四歩後ろでは破る段の討ち取り0）
  LORD_BREAK.x = x; LORD_BREAK.z = z + (rt.G.lord ? 12 : -2);
  return LORD_BREAK;
}
const SORTIE_EAST = { x: 40, z: -40 };
// 印の到着範囲の西端でも、北へ進む境界を越える。
const SORTIE_GUIDE_EAST = { x: 44, z: -40 };
const SORTIE_FRONT = { x: 42, z: -28 };
// 堀の外（x28 より東）に出た味方の列の一番北の兵の三歩前。列がまだ堀の外に居なければ東の角の手前で待たせる。
function sortieFront(rt) {
  const F = rt.flags;
  let front = Infinity;
  const zs = rt.G.lord ? [] : null;
  for (const q of [F.saku, F.ake, F.nobu, F.taki, F.honjin && F.honjin.guard, ...(rt.squadGroups || [])]) {
    if (!q || !q.units) continue;
    for (const u of q.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.isPlayer && u.pos.x >= 28) { if (u.pos.z < front) front = u.pos.z; if (zs) zs.push(u.pos.z); }
  }
  // 東へ出た戦える味方がいなければ、存在しない列を待たず北の道を示す。
  // 12/24 10:40 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0857 の POSLOG：本人が味方の一段目（八秒遅れ）より先に東の角へ着き、
  //   印が北の道 (42,-110) を示して一人で北の本隊へ駆け、孤立して味方の居る南 (40,-32) へ戻り段4 の討0〜2）：家臣の版は、
  //   一段目（佐久間・明智）にまだ戦える者が居て、打って出から四十五秒の内なら、東の角の北 (42,-40) で一段目を待たせる。?k1224bw=0 で前
  if (front === Infinity) {
    if (!K1224BW_OFF && !rt.G.lord && F.stepT != null && rt.t - F.stepT < 45 &&
        [F.saku, F.ake].some((q) => q && q.units && q.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut))) {
      SORTIE_FRONT.z = -40; return SORTIE_FRONT;
    }
    return null;
  }
  // 11/21 22:40 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot 4回とも 186〜241 秒の打って出で倒れた。跡：印は一番北の一人の六歩後ろで、
  //   本人の二歩内に味方0・本願寺勢の本隊16人に囲まれ十一秒で命120→43）：信長で出陣の時は列の真ん中（北から数えて半ば）の六歩後ろ
  if (zs && zs.length >= 4) { zs.sort((x, y) => x - y); front = zs[zs.length >> 1]; }
  // 11/21 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が列の三歩前で本願寺勢の本隊の足軽に囲まれ 164〜169 秒で倒れた）：
  //   信長で出陣の時は列の六歩後ろ（総大将は先手の後ろで下知する）
  let z = Math.max(SORTIE_NORTH.z, Math.min(-28, front + (rt.G.lord ? 6 : -3)));
  // 12/05 13:00 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_sortietrace.mjs：本人が東の角 (42,-36) に先着し、
  //   味方の列が角を回るまで二十八秒、敵の三十歩内に誰も居ないまま立ち尽くした・段の討ち取り0）：家臣の版は、北の本隊の一番南の者の
  //   三十四歩手前までは列より先へ進ませる（本隊に揉まれる近さ＝十歩内へは出さない。列に縛る元の訳は残す）
  if (!rt.G.lord) {
    let ez = -Infinity;
    for (const q of F.last || []) for (const u of q.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && u.pos.z > ez) ez = u.pos.z;
    // 12/05 21:15 UTC 同（描かずの通し 209〜229秒：三十四歩手前の印 (42,-57〜-62) に着いた本人が二十秒 十五歩内に敵0で立った）：三十四→二十四歩（十歩内へは出さないまま）
    // 12/12 12:06 UTC 同（act bot --mobile 1156 の 252秒 sortie ★★：二十四歩手前の印に着いて六秒、敵が寄らず何も起きない）：二十四→十六歩（十歩内へは出さないまま）。?k1212sf=0 で前
    if (ez > -Infinity) z = Math.max(SORTIE_NORTH.z, Math.min(z, ez + (K1212SF_OFF ? 24 : 16)));
  }
  if (z <= SORTIE_NORTH.z + 0.5) return null;
  SORTIE_FRONT.z = z;
  return SORTIE_FRONT;
}
// 11/21 クラウド 天王寺砦の持ち主（act bot 440秒：追撃の三十五秒で城戸口の印へ替わると、印が九百歩北へ真っ直ぐ向き、
//   東の堀の外 (34,-30) の本人が砦の柵へ北へ押し続けて七十秒動けず、追撃の段の討ち取り0）：堀の外を抜けるまでは、城戸口の印も道順（東の道→北）を示す
function kidoWaypoint(rt) {
  const F = rt.flags;
  if (!F.sortieClear && !F.ending) { const w = sortieWaypoint(rt); if (w) return w; }
  // 11/28 15:45 UTC クラウド 天王寺砦の持ち主（K582・act bot --mobile 3本とも 358秒：遅れて殿の段へ移ると、印は七百六十〜八百六十歩先の城戸口のまま、
  //   本人は打って出た殿と斬り合い、締めの七十五秒まで印へ一度も近づけなかった＝行けない行き先）：城戸口から遠い間は、打って出た殿の生き残りの真ん中を示す
  const s = !F.ending && sallyAt(rt);
  if (s) return s;
  return makuExit(rt) || F.kz;
}
const SALLY_AT = { x: 0, z: 0 };
function sallyAt(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  if (!F.kidoCut || Math.hypot(p.x - F.kz.x, p.z - F.kz.z) <= 120) return null;
  // 11/29 04:45 UTC クラウド 天王寺砦の一時間の持ち主（K582：中学生 bot 416秒 chase で印に着いて六秒なにも起きない★★＝散った殿の真ん中は誰もいない野だった）：
  //   生き残りの真ん中でなく、本人に一番近い殿の者を示す（着けば必ず斬り合える）
  // 殿と戦った後は、遠くへ散った残兵を追って城戸口から引き返さない。
  // 12/05 10:40 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile POSLOG：323〜412秒、殿は本人の一〜三歩で本人を狙うのに、
  //   印が一番近い殿の足元＝本人の足元へ毎コマ動き、本人は印を追って北へ歩き続け、九十秒 討ち取りも傷も増えなかった）：
  //   本人の八歩内に殿が居る間は、印を前の所に留める（本人が立ち止まって斬り合える）
  const held = F._sallyHeldT > 0 && Math.hypot(SALLY_AT.x - p.x, SALLY_AT.z - p.z) < 8;
  let best = Infinity, close = false;
  for (const g of F.kidoG) if (g.kidoNear && !g.kidoRetreat)
    for (const v of g.units) if (v.alive && !v.dying && !v.gone && !v.fleeing && !v.woundOut && !v.noTarget && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 8) close = true;
  if (held && close) return SALLY_AT;
  F._sallyHeldT = 0;
  for (const g of F.kidoG) if (g.kidoNear && !g.kidoRetreat)
    for (const v of g.units) if (v.alive && !v.dying && !v.gone && !v.fleeing && !v.woundOut && !v.noTarget) {
      // 12/05 11:55 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile POSLOG 916秒：368〜452秒、殿が味方を追って砦の北へ下がると、
      //   印（一番近い殿）が本人を z-139→-92 の砦の北の柵と空堀の間まで連れ戻し、本人は空堀に落ちて三百五十秒出られなかった）：
      //   砦の北の空堀（z-96）より南へ下がった殿は印に選ばない（砦へ引き返させない。殿は味方が受ける）
      if (v.pos.z > -105) continue;
      const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2;
      // 交戦できないまま散った殿を延々と追わせず、城戸口で守りに加われるようにする。
      if ((F.kidoHelp || rt.t - F.kidoCutT > 60) && (d > 120 * 120 || v.pos.z > p.z + 20)) continue;
      if (d < best) { best = d; SALLY_AT.x = v.pos.x; SALLY_AT.z = v.pos.z; }
    }
  if (best === Infinity) return null;
  if (best < 64) F._sallyHeldT = 1;
  return SALLY_AT;
}
// 12/27 クラウド 天王寺砦の持ち主（台帳18111：追撃の段で砦の北の飾りの陣幕 (0,-164) の内へ南の口から入った中学生 bot が、
//   二百七十七m 北の城戸口の印へ真っすぐ歩いて奥の布に押し当たり、時切れまで八百五十秒出られなかった）：
//   本人が囲みの陣幕の内に居る間だけ、印は北に開けた口の外（kakoi.js の gapNorth）を示す。抜ければ前の印へ戻る（?k1227tjm=0 で前）
const MAKU_EXIT = { x: 0, z: 0 };
function makuExit(rt) {
  const L = rt.flags.kakoiMaku, p = rt.player?.u?.pos;
  if (!L || !p) return null;
  for (const m of L) if (Math.abs(p.x - m.x) < m.w / 2 + 0.3 && Math.abs(p.z - m.z) < m.d / 2 + 0.3) {
    MAKU_EXIT.x = m.x; MAKU_EXIT.z = m.z - m.d / 2 - 2; return MAKU_EXIT;
  }
  return null;
}
// 砦の出口までは道順を示し、野へ出た後は城戸口の同じ場所を示す。
function chaseWaypoint(rt) {
  const F = rt.flags;
  if (F.step !== 4 || F.kidoCut || F.ending || !F.chaseWay) return null;
  // 本隊が先に崩れても、まだ門の南にいる本人を堀や逆茂木へ直進させない。
  const exit = sortieWaypoint(rt);
  if (exit) return exit;
  // 道中の殿は専用の敵印で示す。城戸口への行き先を動く敵へ替えない。
  return makuExit(rt) || F.kz;
}
// 11/19 02:39 UTC act bot 416秒（終わりの後：号令 flee の組の侍が背を向けず本人の三歩で6秒立つ★）：
//   鉦の後は半秒ごとに、本人の六歩内で崩れた組に居ながら背を向けていない敵を、その場で逃げに入れる
// 11/19 03:40 UTC クラウド 天王寺の持ち主（act bot 464秒・end：城戸口から打って出た殿が flee のまま本人のそばで6秒★★3回）：
//   win の rt.finish で over になると def.update は止まり、余韻の三十秒にこの見回りが回っていなかった→時計（rt.after）で回す
// 11/19 03:45 UTC 同（直した後の act bot 461・437秒：余韻の後の「静かな戦場を歩く」間は時計が止まり、殿がまた本人のそばで立った）：
//   余韻の終わり（wide）は、本人の六十歩内で崩れた組の敵を待ちなしで全員逃がす
// 11/19 07:40 UTC クラウド 天王寺砦の持ち主（act bot 452秒・end：六十歩より外にいた殿・侍が flee の組のまま背を向けず、
//   余韻の後の歩き（時計が止まる）で本人が近づくと三歩で6秒立った★★3回）：本人のそばだけでなく、崩れた組の者は戦場の全員を見る
//   （半秒に一度・二百余人を回すだけで軽い。背を向けるまでの一秒半の間は今のまま）
// 11/21 クラウド 天王寺砦の持ち主（描かずの数え：追撃の段の始めの四十秒、本人の一m 内に敵が居り三十m 内に百〜百七十人なのに
//   本人の討ち取りが増えない＝背を向けた門徒の中を歩くだけ。台帳 K361②「斬り合う相手が少ない」）：
//   追撃の始めの四十五秒は、本人の八m 内で逃げる門徒（得物を持つ無名の足軽・侍）三人までが振り返って槍を合わせる（追い詰められた殿・二度まで）。
//   人は足さず、今いる逃げる者を一つの小さな組へ移すだけ。二十秒たつか本人が離れれば、また背を向けて北へ逃げる
function chaseTurnBack(rt) {
  const F = rt.flags, P = rt.player.u;
  const tb = F.turnBackG;
  if (tb && !tb.routed) {
    const left = tb.units.filter((v) => v.alive && !v.dying && !v.gone && !v.woundOut);
    const far = !left.some((v) => Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 14);
    if (!left.length || far || rt.t - F.turnBackT > 20 || F.kidoCut && rt.t - F.turnBackT > 12) {
      tb.noRout = false; tb.focus = null; tb.routed = true; tb.order = 'flee'; tb.fleeDir = { x: 0, z: -1 }; tb.morale = 0; tb.fleeSet = true;
      for (const v of left) if (!v.fleeing) { v.target = null; v.atk = null; v.fleeing = true; v.fleeT = rt.army.time; v.turnBack = 0; v.aiT = 0; }
    }
    return;
  }
  if ((F.turnBackN || 0) >= 2 || rt.t - F.stepT > 45 || !P?.alive || P.dying || P.woundOut || P.hp < P.maxHp * 0.5) return;
  const pick = [];
  for (const g of rt.army.groups) {
    if (!g || g.team === P.team || g.civ || g === tb || F.kidoG?.includes(g) || g === F.oiTail) continue;
    for (const v of g.units) {
      if (pick.length >= 3) break;
      if (!v.alive || v.dying || v.gone || !v.fleeing || v.woundOut || v.rearWound || v.downed || v.dropped || v.noTarget || v.name || v.isPlayer ||
          v.type === 'busho' || v.type === 'gun' || v.type === 'bow' || v.mounted || !v.wpn || v.wpnKind === 'none') continue;
      if (Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 8) pick.push(v);
    }
    if (pick.length >= 3) break;
  }
  if (pick.length < 2) return;
  let cx = 0, cz = 0;
  for (const v of pick) { cx += v.pos.x / pick.length; cz += v.pos.z / pick.length; }
  const g = rt.army.addGroup({ team: pick[0].team, faction: pick[0].group.faction, name: '振り返る門徒', order: 'attack', anchor: { x: cx, z: cz }, facing: Math.PI, formation: 'line', width: 3, aggro: 14, seekRange: 20, noRout: true, morale: 60 });
  g.hideFlags = true; g.noRing = true; g.guard = false; g.focus = P; g.dmgMult = 0.7; g.fleeDir = { x: 0, z: -1 };
  for (const v of pick) {
    const og = v.group;
    og.units.splice(og.units.indexOf(v), 1);
    for (let i = 0; i < og.units.length; i++) og.units[i].slot = i;
    og.initial = Math.max(og.units.length, (og.initial || 0) - 1);
    v.group = g; v.slot = g.units.length; g.units.push(v);
    v.fleeing = false; v.routIn = undefined; v.moraleFleeDir = null; v.fright = 0; v.target = P; v.atk = null; v.confused = 0; v.aiT = 0; v.moveTo = null;
  }
  g.leader = g.units[0]; g.initial = g.units.length;
  F.foes.push(g);
  F.turnBackG = g; F.turnBackT = rt.t; F.turnBackN = (F.turnBackN || 0) + 1;
  rt.army.play?.('eshout', g.anchor, 1);
  if (F.turnBackN === 1) rt.say('足軽', '逃げる門徒が振り返ったぞ！　突き伏せよ！', 3);
}

function endFleeTick(rt, wide = false) {
  const P = rt.player.u, R = Infinity;
  // 遠くを軽く動かす兵（farSim）も漏らさないよう、近くの升目でなく全員を見る（半秒に一度）
  for (const o of rt.army.units) {
    if (Math.abs(o.pos.x - P.pos.x) > R || Math.abs(o.pos.z - P.pos.z) > R) continue;
    if (!o.alive || o.dying || o.gone || o.fleeing || o.isPlayer || o.team === P.team || o.civ || o.noTarget || !o.group) continue;
    // 背を向けるまでの間（routIn）でも、一秒半より長く本人のそばに立つ者は逃げに入れる（act bot 482秒：馬上の鈴木孫一が flee の組で背を向けない★）
    if (!(o.group.routed || o.group.order === 'flee')) continue;
    // 11/28 10:55 同（act bot 434秒 chase：崩れた『西の柵に火を掛ける門徒』『城戸口から打って出た殿』の者が背を向ける前の間に相手を持ったまま★2）：
    //   背を向けるまでの一秒半も、相手と振りを外して斬り掛からせない（背を向ける間合いは変えない）
    if (!wide && o.routIn > 0 && (o._endStill = (o._endStill || 0) + 0.5) < 1.5) { o.target = null; o.atk = null; continue; }
    o.routIn = undefined; o.fleeing = true; o.fleeT = rt.army.time; if (!o.group.fleeDir) o.group.fleeDir = { x: 0, z: -1 };
    o.group.morale = 0; o.squadRallyTo = null; o.turnBack = 0;
    o.target = null; o.atk = null; o.swing = null; o.bind = null; o.charging = false; o.aiT = 0;
  }
  // 退き口では別の見回りが半秒ごとに呼ぶため、時計を重ねて増やさない。
  if (!rt.flags.ending || rt.ended || rt.aftermath || rt.withdrawal) return;
  // 追手が二十八歩内にいると締めの時計は二秒ずつ延びる（battle.js の退き口）。延びた間も、終幕の歩きに入るまで回し続ける
  const n = rt.flags._endFleeN = (rt.flags._endFleeN || 0) + 1;
  rt.after(0.5, () => endFleeTick(rt, n >= (YOIN_SEC - 1.5) * 2), true);
}
const GATE_DIRECTIONS = ['南', '南東', '東', '北東', '北', '北西', '西', '南西'];
function gateDirection(rt, at = T_GATE) {
  const p = rt.player, u = p.u.pos, dx = at.x - u.x, dz = at.z - (at === T_GATE ? 3 : 0) - u.z;
  if (Math.hypot(dx, dz) < 2.5) return at === T_GATE || at === GATE_REAR ? '南の門' : at === rt.flags.kz ? '城戸口' : '味方の旗';
  const turn = Math.atan2(dx, dz);
  return GATE_DIRECTIONS[(Math.round(turn / (Math.PI / 4)) % 8 + 8) % 8];
}
const HONGAN = { x: 30, z: FORT.z - 460 }; // 石山本願寺。追撃を歩いて遊べるよう、砦から城戸口まで約四百メートルに縮める（方角と位置は推定）。
const SHITEN = { x: 52, z: 6 };             // 四天王寺の焼け跡。堂の位置・被災範囲は復元。
// K1756-96（b5 12/29）：天王寺の戦だけの文句の直し。?k1756b5=0 で前
const FOOT_B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');
// 既存の赤漆・紺の装いは保ち、所属の幟を共用する。
const ODA = { flag: 'oda', armor: 0x2a2622, lace: 0x75634b, cloth: 0x4a3a2a };
// 現行の下り藤を天正四年の本願寺共通旗にしない。画質によらず既存の六字名号旗を共用する。
// 西林寺の寺紋由来：https://sairinji.org/blog/303/
// 公記巻九は当日の旗の配分を記さないため、念仏旗の配置も復元として扱う。
const HONGAN_FLAG = 'namu';
const IKKO = { armor: 0x3a342c, lace: 0x5a5040, cloth: 0x4a4236, hat: 'hachimaki', flag: 'namu' };
// 鉄砲衆の見た目の組み合わせ。五月七日の各隊を雑賀衆と特定する根拠にはしない。
const SAIKA = { armor: 0x2a2622, lace: 0x4a3a2a, hat: 'jingasa', flag: HONGAN_FLAG };
const KIDO = { x: 12, z: HONGAN.z + 62 };   // 大坂の城戸口（石山の外の木戸。この戦で本願寺の中へは入らない）
const SHIMO = { x: 34, z: KIDO.z - 18 };    // 城戸口の後ろの控え（将の名と位置は不明。前の斬り合いには出ない）
// 寺内町東側の二街区。水堀・屋敷・井楼の位置と寸法は推定。
// 城戸口の戦列・本願寺勢の退路（中央）から離し、天王寺の台地の空堀とは分ける。
const TOWN_HORI = [
  [[60, KIDO.z - 42], [112, KIDO.z - 42], [112, KIDO.z - 120], [60, KIDO.z - 120], [60, KIDO.z - 42]],
  [[60, KIDO.z - 81], [112, KIDO.z - 81]],
];
const TOWN_DITCHES = TOWN_HORI.map(pts => horiboriHeight(pts, { depth: 2.2, width: 6 }));


// 四天王寺の西、勝鬘院と茶臼山の間の台地西端とする説に合わせる。
// 大阪府立中之島図書館の位置調査：https://crd.ndl.go.jp/reference/entry/reference/show?id=1000295311&page=ref_view
// 村の家並み・民の人数・細い道筋は推定。現代の城下町は置かず、既存の村と堂を使う。
const PEOPLE_PATHS = [
  [[-56, 66], [-56, 88], [-56, 132], [-70, 182]], // 西の百姓は低地のまま南へ。台地の崖へ登らない。
  [[48, 58], [48, 82], [64, 132], [80, 190]], // 四天王寺門前の人は救援の東西道を渡らず南へ。
  [[38, -118], [54, -118], [76, -148], [120, -180]], // 勝鬘院の堂脇から東へ。砦の空堀と北への追撃路を避ける。
];
const PEOPLE_BANDS = PEOPLE_PATHS.map((path, i) => ({
  x: path[0][0], z: path[0][1], mode: i === 2 ? 'inside' : 'watch',
  kinds: i === 0 ? ['farmer', 'farmer', 'woman', 'child', 'elder']
    : i === 1 ? ['townsman', 'merchant', 'monk', 'woman', 'child']
      : ['monk', 'monk', 'woman', 'elder'],
  route: path.slice(1).map(([x, z]) => ({ x, z })),
}));
function peopleRoadDistance(x, z) {
  let distance = Infinity;
  for (const path of PEOPLE_PATHS) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    distance = Math.min(distance, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return distance;
}

// 大阪平野の西は大阪湾、東は生駒・金剛、南は和泉、北は北摂、北西は六甲の山地。
// 大阪市の地形資料：https://www.city.osaka.lg.jp/kankyo/cmsfiles/contents/0000498/498614/05.pdf
// 高画質の既存の山を遠山の見かけの高さへ直す。稜線の細部は推定。
// 頂点・材質は増減せず、準備時だけ加工する。西の低地を高い峰で塞がない。
// 六甲山地は大阪湾の北西岸に続く。海側を平らにする処理で北西の稜線まで消さない。
// 地質調査所の地形説明：https://www.gsj.jp/data/bull-gsj/47-01_02.pdf
// 神戸市の山地説明：https://www.city.kobe.lg.jp/a17526/kurashi/machizukuri/flower/rokkou/index.html
function tennojiSkyline(W) {
  // 共通の遠山の木・岩は、地形を低くする前の山肌から配置されている。
  // 元の三角形の高さを覚え、補正後も同じ山肌へ接地する。西の海上に木立を浮かせない。
  const surfaces = W.mountains.children.map(mountain => {
    const p = mountain.geometry.attributes.position;
    return { mountain, oldY: Float32Array.from({ length: p.count }, (_, i) => p.getY(i)) };
  });
  for (const mountain of W.mountains.children) {
    const p = mountain.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      const east = x / r, south = z / r;
      const edge = Math.max(0, Math.min(1, (east + .45) / .65));
      const land = edge * edge * (3 - 2 * edge);
      const northwest = Math.max(0, Math.min(1, (-south - .15) / .4));
      const rokko = .26 * northwest * northwest * (3 - 2 * northwest) * Math.max(0, -east);
      const scale = Math.max(rokko, land * (.26 * Math.max(0, east) + .16 * Math.max(0, south) + .12 * Math.max(0, -south)));
      p.setY(i, -12 + (p.getY(i) + 12) * scale);
    }
    p.needsUpdate = true;
    mountain.geometry.computeVertexNormals();
    mountain.geometry.computeBoundingSphere();
  }
  // 木・岩の数と形・材質は保つ。三角形の照合は準備時だけで、毎コマの処理は増やさない。
  const matrix = new THREE.Matrix4();
  for (const mountain of W.mountains.children) for (const detail of mountain.children) {
    if (!detail.isInstancedMesh) continue;
    for (let i = 0; i < detail.count; i++) {
      detail.getMatrixAt(i, matrix);
      const e = matrix.elements, x = e[12], z = e[14], oldGround = e[13] + .6;
      let nearest = Infinity, ground = oldGround;
      for (const surface of surfaces) {
        const geometry = surface.mountain.geometry, p = geometry.attributes.position, ids = geometry.index.array;
        for (let j = 0; j < ids.length; j += 3) {
          const a = ids[j], b = ids[j + 1], c = ids[j + 2];
          const ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c);
          if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx)
            || z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) continue;
          const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
          if (Math.abs(area) < .000001) continue;
          const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
          const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area, w = 1 - u - v;
          if (Math.min(u, v, w) < -.000001) continue;
          // 二層の山が重なる場所は、元の接地点の高さで所属する山肌を選ぶ。
          const distance = Math.abs(surface.oldY[a] * u + surface.oldY[b] * v + surface.oldY[c] * w - oldGround);
          if (distance >= nearest) continue;
          nearest = distance;
          ground = p.getY(a) * u + p.getY(b) * v + p.getY(c) * w;
        }
      }
      e[13] = ground - .6;
      detail.setMatrixAt(i, matrix);
    }
    detail.instanceMatrix.needsUpdate = true;
    detail.computeBoundingSphere();
  }
}

// 野の四角い終わりを霞の奥へつなぐ。既存の外周に一周だけ足し、兵の地面・道は変えない。
function fortHorizon(rt) {
  const W = rt.world, far = W.farLand, p = far.geometry.attributes.position;
  // 北への細長い延長部も、その脇の野も同じ台地につなぐ。
  // 共通の遠景用の丘が境界で急に始まると、四角い棚と裂け目に見える。
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  p.needsUpdate = true;
  far.geometry.computeVertexNormals();
  far.geometry.computeBoundingSphere();
  const color = far.geometry.attributes.color, edge = [];
  let cols = 1;
  while (cols < p.count && p.getZ(cols) === p.getZ(0)) cols++;
  const rows = p.count / cols;
  for (let i = 0; i < cols; i++) edge.push(i);
  for (let j = 1; j < rows; j++) edge.push(j * cols + cols - 1);
  for (let i = cols - 2; i >= 0; i--) edge.push((rows - 1) * cols + i);
  for (let j = rows - 2; j > 0; j--) edge.push(j * cols);
  const x0 = p.getX(0), x1 = p.getX(cols - 1), z0 = p.getZ(0), z1 = p.getZ(p.count - 1);
  const vertices = [], colors = [], index = [], waterIndex = [], n = edge.length;
  // 北端の下りを九百メートルの一枚斜面にせず、低地へ下り切る所にも輪を置く。
  // 高画質の静かな地面だけ。地面の材質は共用し、水面だけ一回の描画にまとめる。
  // 石山の北は淀川の本流が流れる天然の要害。大阪市中央区の解説を参照。
  // https://www.city.osaka.lg.jp/chuo/page/0000641506.html
  // 当日の川幅・岸線は不明。追撃・敗走の範囲より北に置く遠景の推定復元。
  // 岸と水面の境だけ既存の外周を分ける。水面は一枚、毎コマの処理は加えない。
  const riverMargin = z0 - (HONGAN.z - 560);
  const high = SETTINGS.quality === 'high';
  // 公記巻十三（十）は大坂の西を海と記す。西まで畑の地面を延ばさず、
  // 低湿地の先に大阪湾を補う。海岸線・水位は当日の実測ではなく推定。
  // https://ja.wikisource.org/wiki/信長公記
  // 戦場外の既存の輪を使い、淀川と材質・高さを共用する。兵の地面は変えない。
  const coastMargin = 240, waterLevel = -4;
  const margins = high ? [0, 240, riverMargin - 100, riverMargin - 70, riverMargin + 70, riverMargin + 100, 900] : [0, 900];
  for (const margin of margins) for (const i of edge) {
    const x = p.getX(i), z = p.getZ(i);
    // 東は河内低地まで見渡せる幅を取る。既存の輪を東へ伸ばし、頂点・材質は増やさない。
    const ox = x + (x === x0 ? -margin : x === x1 ? margin * (high ? 3 : 1) : 0);
    const oz = z + (z === z0 ? -margin : z === z1 ? margin : 0);
    const riverSurface = high && z === z0 && (margin === riverMargin - 70 || margin === riverMargin + 70);
    const seaSurface = high && x === x0 && margin >= coastMargin;
    vertices.push(ox, riverSurface || seaSurface ? waterLevel : margin ? baseTerrain(ox, oz) : p.getY(i), oz);
    colors.push(color.getX(i), color.getY(i), color.getZ(i));
  }
  for (let ring = 0; ring < margins.length - 1; ring++) for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const a = ring * n, b = a + n;
    const river = ring === 3 && p.getZ(edge[i]) === z0 && p.getZ(edge[next]) === z0;
    const sea = margins[ring] >= coastMargin && p.getX(edge[i]) === x0 && p.getX(edge[next]) === x0;
    const water = high && (river || sea);
    const target = water ? waterIndex : index;
    target.push(a + i, a + next, b + i, a + next, b + next, b + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index.concat(waterIndex)); geometry.computeVertexNormals();
  geometry.addGroup(0, index.length, 0);
  const waterMaterial = waterIndex.length ? new THREE.MeshStandardMaterial({ color: 0x394c48, roughness: .28, metalness: 0 }) : null;
  if (waterMaterial) geometry.addGroup(index.length, waterIndex.length, 1);
  rt.scene.add(new THREE.Mesh(geometry, waterMaterial ? [far.material, waterMaterial] : [far.material]));
  const dispose = W.dispose;
  W.dispose = function () { geometry.dispose(); if (waterMaterial) waterMaterial.dispose(); dispose.call(this); };
}

// 携帯の地面は艶を使わず、土・草・泥の色を直接混ぜる。形と足場は共通のまま。
function fortGround(rt) {
  if (SETTINGS.quality === 'high') {
    // 持ち場の足元から門外まで同じ締まった土。既存の絵・照明・足跡は保つ。
    const mat = rt.world.terrain.material;
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '|tennoji-fort-soil';
    const edges = SOTO_POLY.map(([ax, az], i) => {
      const [bx, bz] = SOTO_POLY[(i + 1) % SOTO_POLY.length];
      return `{
        vec2 a = vec2(${ax.toFixed(1)}, ${az.toFixed(1)});
        vec2 d = vec2(${(bx - ax).toFixed(1)}, ${(bz - az).toFixed(1)});
        float t = clamp(dot(vWP.xz - a, d) / dot(d, d), 0.0, 1.0);
        tnBank = min(tnBank, length(vWP.xz - a - d * t));
      }`;
    }).join('\n');
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= col;', `
        float tnFort = (1.0 - smoothstep(30.0, 37.0, abs(vWP.x)))
          * smoothstep(-104.0, -96.0, vWP.z) * (1.0 - smoothstep(-29.0, -23.0, vWP.z));
        float tnBank = 1000.0;
        ${edges}
        float tnGate = smoothstep(3.5, 6.0, length(vWP.xz - vec2(0.0, -43.0)));
        float tnTurf = (1.0 - smoothstep(1.0, 3.4, tnBank)) * tnGate
          * smoothstep(0.27, 0.65, macro2) * 0.88;
        vec3 tnSoil = dirt * vec3(0.52, 0.48, 0.43) * mix(0.82, 1.03, macro2);
        vec3 tnGrass = grass * vec3(0.48, 0.58, 0.36);
        col = mix(col, mix(tnSoil, tnGrass, tnTurf), tnFort);
        diffuseColor.rgb *= col;`);
    };
    mat.needsUpdate = true;
    // 門脇の内法に短い草の房。一本の形・材質を共用し、準備時だけ接地する。
    const blades = [];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.ConeGeometry(.12, .55, 3);
      g.translate(.08, .25, 0); g.rotateY(i * Math.PI * 2 / 3);
      blades.push(g);
    }
    const tuft = mergeGeometries(blades);
    for (const g of blades) g.dispose();
    const grassMat = new THREE.MeshLambertMaterial({ color: 0x475735 });
    const tufts = new THREE.InstancedMesh(tuft, grassMat, 96);
    const pose = new THREE.Object3D(), tint = new THREE.Color();
    for (let i = 0; i < 96; i++) {
      const side = i < 48 ? -1 : 1, n = i % 48;
      const x = side * (5.8 + (n % 16) * .72);
      const z = -44.3 - Math.floor(n / 16) * .55 + Math.sin(n * 2.4) * .18;
      pose.position.set(x, rt.world.heightAt(x, z) - .06, z);
      pose.rotation.y = n * 2.4;
      pose.scale.setScalar(.7 + (Math.sin(n * 7.1) + 1) * .3);
      pose.updateMatrix(); tufts.setMatrixAt(i, pose.matrix);
      tint.setRGB(.75 + .12 * Math.sin(n), .85, .67); tufts.setColorAt(i, tint);
    }
    tufts.receiveShadow = true; rt.scene.add(tufts);
    return;
  }
  const W = rt.world, old = W.terrain.material;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.userData.camNearSolid = true;
  mat.customProgramCacheKey = () => 'tennoji-earth';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, W.groundU);
    sh.vertexShader = 'attribute vec3 splat; attribute float water; varying vec3 vEarthMix; varying vec3 vEarthWorld; varying float vEarthWater;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vEarthMix = splat; vEarthWater = water; vEarthWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform sampler2D tGrass, tDirt, tMud, tMacro, tWear; uniform float uWet; varying vec3 vEarthMix; varying vec3 vEarthWorld; varying float vEarthWater;\n' + sh.fragmentShader.replace(
      '#include <map_fragment>', `
      vec2 uvEarth = vEarthWorld.xz;
      float tnPatch = texture2D(tMacro, uvEarth * 0.023).r;
      vec3 mixEarth = max(vEarthMix, vec3(0.0));
      vec2 marks = texture2D(tWear, (uvEarth + ${W.half.toFixed(1)}) / ${(W.half * 2).toFixed(1)}).rg;
      float trod = smoothstep(0.05, 0.75, marks.r);
      float bare = mixEarth.x * trod * 0.85;
      mixEarth.x -= bare; mixEarth.y += bare * (1.0 - uWet * 0.6); mixEarth.z += bare * uWet * 0.6;
      mixEarth /= max(0.001, mixEarth.x + mixEarth.y + mixEarth.z);
      vec3 earth = texture2D(tGrass, uvEarth * 0.21).rgb * mixEarth.x
        + texture2D(tDirt, uvEarth * 0.23).rgb * mixEarth.y
        + texture2D(tMud, uvEarth * 0.25).rgb * mixEarth.z;
      earth *= mix(0.78, 1.08, tnPatch) * (1.0 - uWet * 0.25);
      earth = mix(earth, vec3(0.075, 0.08, 0.06), smoothstep(0.3, 0.8, vEarthWater) * 0.85);
      earth = mix(earth, earth * vec3(0.55, 0.3, 0.26), smoothstep(0.08, 0.7, marks.g) * 0.75);
      // 携帯でも庭は踏み固めた暗い土、土塁の法は締めた土に草（砂浜のような明るい黄にしない。高画質と同じ色合い）。
      float tnR = length(vec2(vEarthWorld.x / 23.0, (vEarthWorld.z + 66.5) / 24.5));
      float tnYard = 1.0 - smoothstep(0.9, 1.0, tnR);
      float tnBank = smoothstep(0.86, 0.98, tnR) * (1.0 - smoothstep(1.28, 1.42, tnR));
      float tnL = dot(earth, vec3(0.3, 0.55, 0.15));
      // 日なたでも砂浜に見えないよう、庭と門前の土は灰がかった焦げ茶まで落とし、窪みほど湿って暗く。
      float tnDamp = smoothstep(0.45, 0.8, texture2D(tMacro, uvEarth * 0.061).r);
      earth = mix(earth, vec3(tnL) * vec3(0.96, 0.72, 0.48) * mix(0.48, 0.33, tnDamp), max(tnYard * 0.92, mixEarth.y * 0.8));   // 灰でなく、締めた焦げ茶の土（コンクリートの灰に見えていた。10/28）
      float tnTuft = smoothstep(0.35, 0.75, texture2D(tMacro, uvEarth * 0.19).r);
      earth = mix(earth, mix(vec3(tnL) * vec3(0.6, 0.5, 0.36) * 0.5, vec3(tnL) * vec3(0.46, 0.6, 0.26) * 0.62, tnTuft), tnBank * 0.9);
      // 柵の外の門前・寄せ手の原も、黄の砂でなく踏まれて締まった暗い土に（門の口から砂浜が覗いていた。10/29）。草は黄みが無いので残る。
      float tnSand = smoothstep(0.0, 0.07, earth.r - earth.g * 0.9) * smoothstep(0.12, 0.3, tnL) * (1.0 - tnYard);
      earth = mix(earth, vec3(tnL) * vec3(0.92, 0.72, 0.5) * mix(0.5, 0.36, tnDamp), tnSand * 0.85);
      diffuseColor.rgb *= earth;`);
  };
  W.terrain.material = mat;
  old.dispose();
}

// 城戸口にも同じ土・草の絵。町の堀の近くだけ地面を細分し、遠方は元の粗い面を保つ。
function kidoGround(rt) {
  const W = rt.world, far = W.farLand.geometry, p = far.attributes.position;
  const keep = [], near = [], vertices = [], normals = [], splat = [], remap = new Map();
  const paths = W.def.paths;
  const vertexAt = (x, z, y) => {
    const key = x + ':' + z;
    if (remap.has(key)) return remap.get(key);
    const n = vertices.length / 3;
    remap.set(key, n);
    vertices.push(x, y, z);
    normals.push(0, 1, 0);
    let distance = Infinity;
    for (const path of paths) for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      distance = Math.min(distance, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
    }
    const inTown = x > 63 && x < 109 && z > KIDO.z - 117 && z < KIDO.z - 45;
    const grass = inTown ? .08 : Math.min(1, Math.max(0, (distance - 1) / 3));
    const mud = (1 - grass) * .24;
    splat.push(grass, 1 - grass - mud, mud);
    return n;
  };
  const vertex = i => vertexAt(p.getX(i), p.getZ(i), height(p.getX(i), p.getZ(i)));
  const midpoint = (a, b) => {
    const x = (vertices[a * 3] + vertices[b * 3]) / 2;
    const z = (vertices[a * 3 + 2] + vertices[b * 3 + 2]) / 2;
    return vertexAt(x, z, height(x, z));
  };
  const subdivide = (a, b, c, depth = 0) => {
    const ids = [a, b, c], xs = ids.map(i => vertices[i * 3]), zs = ids.map(i => vertices[i * 3 + 2]);
    const touches = Math.max(...xs) > 56 && Math.min(...xs) < 116
      && Math.max(...zs) > KIDO.z - 124 && Math.min(...zs) < KIDO.z - 38;
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    if (!touches || span <= 2 || depth >= 6) { near.push(a, b, c); return; }
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    subdivide(a, ab, ca, depth + 1); subdivide(ab, b, bc, depth + 1);
    subdivide(ca, bc, c, depth + 1); subdivide(ab, bc, ca, depth + 1);
  };
  const index = far.index.array;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
    const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
    if (Math.abs(x - KIDO.x) < 130 && Math.abs(z - KIDO.z) < 180) subdivide(vertex(a), vertex(b), vertex(c));
    // 11/11 見回り：砦の北（z -260 より先）から城戸口までの追撃の野が遠景の暗い一色の板のままで、
    //   砦から北を見ると手前の土・草の地面との境が板の縁に見え、追う道も一色だった。追撃の幅だけ同じ地面の絵へ。
    else if (z < -250 && z > KIDO.z - 180 && Math.abs(x - 15) < 260) near.push(vertex(a), vertex(b), vertex(c));
    else keep.push(a, b, c);
  }
  far.setIndex(keep);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('splat', new THREE.Float32BufferAttribute(splat, 3));
  geometry.setAttribute('water', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3), 1));
  geometry.setAttribute('groundCover', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  geometry.setIndex(near); geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, W.terrain.material);
  ground.receiveShadow = true;
  rt.scene.add(ground);
  const dispose = W.dispose;
  W.dispose = function () { geometry.dispose(); dispose.call(this); };
}

// 大阪市「大坂城跡をとりまく環境」：天王寺付近約十五メートル、北の大坂城付近約二十五メートル。
// https://www.city.osaka.lg.jp/keizaisenryaku/cmsfiles/contents/0000626/626612/2syou.pdf
// 現代の標高を当日の実測値とはしない。北ほど高い地形を、高画質の下地へ比高十メートルで補う。
// 砦周辺を過ぎてから緩く上げ、城戸口と町の手前で平らにする。斜面の細部は推定。
function northPlateauRise(z) {
  if (SETTINGS.quality !== 'high') return 0;
  const t = Math.max(0, Math.min(1, (-260 - z) / 1940));
  return 10 * t * t * (3 - 2 * t);
}

// 同資料では住吉は約十メートルで、天王寺より約五メートル低い。
// 南の場外を同じ高さの台地にせず、住吉方面へ緩く下げる。距離・勾配は推定。
// 後詰の三段・退き口・民の避難路（南端 z=190）までは既存の地面を保つ。
function southPlateauFall(z) {
  if (SETTINGS.quality !== 'high') return 0;
  const t = Math.max(0, Math.min(1, (z - 260) / 1740));
  return 5 * t * t * (3 - 2 * t);
}

// 同じ大阪市資料では、上町台地は大坂城の北で急に低くなる。
// 石山の北まで高台を延ばさず、場外の遠景を低地へ戻す。崖線・幅は推定。
// 城戸口・寺内町・敗走先を含む戦場の北端までは、既存の高さを保つ。
function northPlateauEdge(z) {
  if (SETTINGS.quality !== 'high') return 1;
  const t = Math.max(0, Math.min(1, (HONGAN.z - 180 - z) / 200));
  return 1 - t * t * (3 - 2 * t);
}

// 上町台地は東西二〜三キロほどで、東は緩く河内低地へ下る。
// 大阪市「難波地域周辺の歴史」：
// https://www.city.osaka.lg.jp/kensetsu/cmsfiles/contents/0000537/537939/11-24.pdf
// 傾斜の向き：https://www.city.osaka.lg.jp/kankyo/cmsfiles/contents/0000674/674025/nakayama-zyunbi2.pdf
// 当日の崖線・勾配は不明。高画質の場外だけを補い、東の出撃路・避難路は高台に保つ。
function eastPlateauEdge(x) {
  if (SETTINGS.quality !== 'high' || x <= 1200) return 1;
  const t = Math.min(1, (x - 1200) / 1200);
  return 1 - t * t * (3 - 2 * t);
}

// 大阪市の天王寺地区の地形資料では、茶臼山は台地上の標高約二十六メートルの丘。
// https://www.city.osaka.lg.jp/kensetsu/cmsfiles/contents/0000349/349937/11-16_tennnouji-kisojouhou.pdf
// 台地約十五メートルとの差を参考に、南の場外へ比高十一メートルの遠景を補う。
// 当日の測量復元ではなく、距離は縮めた推定。後詰の持ち場を茶臼山そのものにはしない。
// 戦う範囲（南端二百六十）には裾も入れず、既存の地面の頂点・材質だけを使う。
function chausuHill(x, z) {
  if (SETTINGS.quality !== 'high' || z <= 280 || z >= 400) return 0;
  const r2 = ((x - 10) / 70) ** 2 + ((z - 340) / 60) ** 2;
  return r2 < 1 ? 11 * (1 - r2) ** 2 : 0;
}

// 下地：上町台地（天王寺側は高台、西・北西は低地）。砦の段・空堀は castles/tennoji.js の縄張りが重ねる
// K1991-K1985（12/30 docs/specs/shijitsu/tennoji.md 1-1・城と砦の寸法）：国土地理院 dem5a（置き場の asset_dem_tennoji_okayama.js）で西の縁の落差は 12〜17m。
//   今の台地 7m を 12m に上げる（?sj1985cliff=1 の時だけ・既定は切＝前と同じ。面の数は同じ）
const SJ1985_CLIFF = (typeof location !== 'undefined' && /[?&]sj1985cliff=1(&|$)/.test(location.search)) ? 12 : 7;
function baseTerrain(x, z) {
  let h = 0.3 * Math.sin(x * 0.04 + 0.2) * Math.cos(z * 0.03) + 0.2 * Math.sin(z * 0.07 + x * 0.02);
  // 崖線は x=-26 の辺り。砦の横（z -98〜-40）だけ急崖に立てる（11/2：日本歴史地名大系「西側が急崖で城地に適する」。docs/battle_refs/tennoji.md）
  const steep = Math.max(0, Math.min(1, (z + 106) / 8, (-32 - z) / 8));
  const cliff = 1 / (1 + Math.exp(-(x + 26) * (0.35 + 0.65 * steep)));
  h += (SJ1985_CLIFF + northPlateauRise(z) - southPlateauFall(z)) * cliff * northPlateauEdge(z) * eastPlateauEdge(x);
  const nw = Math.max(0, Math.min(1, (-88 - z) / 60)) * Math.max(0, Math.min(1, (6 - x) / 60));
  h -= 3 * nw;   // 北西はさらに低く・湿地がち
  // 後詰の足元の小さな起伏は保つ。茶臼山の丘は南の場外に分けて示す。
  h += 2.5 * Math.exp(-((x + 5) ** 2 + (z - 65) ** 2) / 400);
  h += chausuHill(x, z);
  if (x > 56 && x < 116 && z > KIDO.z - 124 && z < KIDO.z - 38) {
    // 交差する堀を二重に掘らず、同じ水面へつなぐ。
    let ditch = 0;
    for (const f of TOWN_DITCHES) ditch = Math.min(ditch, f(x, z));
    h += ditch;
  }
  return h;
}
const HORI_FNS = TENNOJI_PLAN.hori.map((h, i) => {
  // 南門の両脇の空堀を手前へ寄せる。中央の土橋と兵の通り道は掘らない。
  const near = SETTINGS.quality === 'high' && h.kind === 'karabori';
  const pts = near ? h.pts.map(([x, z]) => [x, z === -37 ? -40 : z]) : h.pts;
  return horiboriHeight(pts, { depth: near ? 3.4 : h.deep ?? 2, width: near ? 6.8 : h.w ?? 6 });
});
function baseWithHori(x, z) { let h = baseTerrain(x, z); for (const f of HORI_FNS) h += f(x, z); return h; }
let HEIGHT_FN = null;
function height(x, z) {
  if (!HEIGHT_FN) {
    const raw = heightOf(TENNOJI_PLAN, baseWithHori, 3);
    const pads = T_HOUSES.map((h) => ({ ...h, y: baseTerrain(FORT.x, FORT.z) + (h.kind === 'goten' ? 1.9 : 1.1) }));
    // 曲輪の縁の切岸を虎口だけ緩い坂へ替える。堀の掘り残しと口の幅の内に収める。
    const ramps = [[0, -30, 0, -46, 2.5], [-4, -63, -4, -71, 1.9]].map(([ax, az, bx, bz, w]) => ({
      ax, az, bx, bz, w, dx: bx - ax, dz: bz - az, l2: (bx - ax) ** 2 + (bz - az) ** 2,
      ya: raw(ax, az), yb: raw(bx, bz),
    }));
    HEIGHT_FN = (px, pz) => {
      let y = raw(px, pz);
      for (const r of ramps) {
        const t = ((px - r.ax) * r.dx + (pz - r.az) * r.dz) / r.l2;
        if (t < 0 || t > 1) continue;
        const d = Math.hypot(px - r.ax - r.dx * t, pz - r.az - r.dz * t);
        if (d >= r.w + .5) continue;
        const k = Math.min(1, (r.w + .5 - d) / .5);
        y += (r.ya + (r.yb - r.ya) * t - y) * k;
      }
      // 床下と入口を同じ平場へならす。土塁や主郭の切岸が小屋の隅へ食い込まない。
      for (const p of pads) {
        const d = Math.max(Math.abs(px - p.x) - p.w / 2, Math.abs(pz - p.z) - p.d / 2);
        if (d >= 1) continue;
        const k = Math.min(1, (1 - d) / .75);
        y += (p.y - y) * k;
      }
      return y;
    };
  }
  // 11/29 08:10 UTC クラウド 天王寺砦の一時間の持ち主（K564 重さ・iPhone 高）：北へ延ばした追撃の野（z < -260）は world の格子の外で、
  //   兵の足元を読むたびに下地の式（波・崖・堀・町の堀）を毎回解いていた（追撃の段の CPU の写しで height が一コマ約0.55ms）。
  //   北の野だけ、一・八m 置きの升の四隅を初めて読んだ時に覚え、描く面と同じ三角で補う（升は一つずつ要る時に作る。形・堀の深さはほぼ同じ）
  if (z < -NH_HALF && x >= -NH_HALF && x <= NH_HALF) return northHeight(x, z);
  return HEIGHT_FN(x, z);
}
const NH_HALF = 260, NH_STEP = 1.8, NH_COLS = Math.ceil(NH_HALF * 2 / NH_STEP) + 1;
let NH_GRID = null, NH_ROWS = 0;
function nhAt(i, j) {
  const k = j * NH_COLS + i;
  let v = NH_GRID[k];
  if (v !== v) { v = NH_GRID[k] = HEIGHT_FN(-NH_HALF + i * NH_STEP, -NH_HALF - j * NH_STEP); }
  return v;
}
function northHeight(x, z) {
  if (!NH_GRID) { NH_ROWS = Math.ceil((NH_HALF - (HONGAN.z - 260)) / NH_STEP) + 1; NH_GRID = new Float32Array(NH_COLS * NH_ROWS).fill(NaN); }
  const fx = (x + NH_HALF) / NH_STEP, fz = (-NH_HALF - z) / NH_STEP;
  if (fz >= NH_ROWS - 1) return HEIGHT_FN(x, z);
  const i = Math.min(NH_COLS - 2, Math.floor(fx)), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const a = nhAt(i, j), b = nhAt(i + 1, j), c = nhAt(i, j + 1), d = nhAt(i + 1, j + 1);
  return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
}

// 天正四年の四天王寺焼亡を、屋根の残る健全な堂ではなく基壇・焼け柱・落ちた瓦で示す。
// 『四天王寺造営の歴史』所載の五月十日再興綸旨を参照。七日の被災範囲・形は推定。
// https://www.lit.kobe-u.ac.jp/art-history/site(SHAO)/web%20library/no9/9-2.pdf
// 放火した側は史料で異なる。新たな炎・煙や兵は加えず、準備時だけ形と材質を共有する。
function shitennojiRuins(rt) {
  const W = rt.world, geo = new THREE.BoxGeometry(1, 1, 1), pose = new THREE.Object3D();
  const detailed = SETTINGS.quality === 'high';
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x777168 });
  const timberMat = new THREE.MeshLambertMaterial({ color: 0x302a25 });
  const tileMat = new THREE.MeshLambertMaterial({ color: 0x494643 });
  const stones = new THREE.InstancedMesh(geo, stoneMat, detailed ? (FOOT_B5 ? 180 : 81) : 26);
  const timbers = new THREE.InstancedMesh(geo, timberMat, detailed ? (FOOT_B5 ? 160 : 122) : 40);
  const tiles = new THREE.InstancedMesh(geo, tileMat, detailed ? 123 : 64);
  const pillars = detailed ? new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), stoneMat, 2) : null;
  let sn = 0, bn = 0, tn = 0;
  const put = (mesh, i, x, z, w, h, d, turn = 0, lean = 0) => {
    pose.position.set(x, W.heightAt(x, z) + h / 2, z);
    pose.rotation.set(0, turn, lean); pose.scale.set(w, h, d); pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
  };
  // K1756-96（b5 12/29「67秒、道の真ん中に平らな茶色の板と黒い二本の箱。作りかけに見える」）：回廊・門の跡の一枚板の基礎は、
  //   目の高さで板に見えた。焦げた地面に礎石を四つ並べ、焼け落ちた梁を一本寝かせる（形・材質・描く回数は同じ。?k1756b5=0 で前）
  const slab = (x, z, w, d) => {
    if (!FOOT_B5) { put(stones, sn++, x, z, w, .18, d); return; }
    W.addScorch(x, z, w * .65, d * .65);
    for (let i = 0; i < 4; i++)
      put(stones, sn++, x + (i % 2 ? .3 : -.3) * w, z + (i < 2 ? -.32 : .32) * d, .6 + (i % 3) * .08, .16 + (i % 2) * .05, .58, i * .5 + x);
    const along = d >= w;
    put(timbers, bn++, x + (along ? .35 : 0), z + (along ? 0 : .35), Math.max(w, d) * .62, .2, .22, (along ? Math.PI / 2 : 0) + Math.sin(x + z) * .35);
  };
  // 四天王寺の公式沿革は、南から塔・金堂・講堂が同じ軸に並ぶ伽藍を説明する。
  // https://www.shitennoji.or.jp/history.html
  // 高画質の二棟は金堂・講堂の跡を表し、東西並びを南北並びへ直す。
  // 間隔・寸法・七日の焼け残り方は推定。北の跡は既存の木立と東の出撃路を避ける。
  // 塔も高画質だけ南に基壇と焼け材を補う。健全な五重塔を立てず、被災範囲は断定しない。
  // 塔の位置・寸法は推定。道と兵の持ち場を避け、既存の形・材質と三回の描画を共用する。
  const northHall = detailed
    ? [SHITEN.x, SHITEN.z - 34, 7, 5] : [SHITEN.x + 16, SHITEN.z - 4, 7, 5];
  const ruins = [[SHITEN.x, SHITEN.z, 9, 6.5], northHall];
  if (detailed) ruins.push([SHITEN.x, SHITEN.z + 28, 5, 5]);
  for (const [x, z, w, d] of ruins) {
    W.addScorch(x, z, w * .8, d * .8);
    put(stones, sn++, x, z, w + 1, .24, d + 1);
    for (let i = 0; i < 12; i++) {
      const px = x + ((i % 4) / 3 - .5) * (w - 1);
      const pz = z + (Math.floor(i / 4) / 2 - .5) * (d - 1);
      put(stones, sn++, px, pz, .7, .4, .7);
      put(timbers, bn++, px, pz, .3, .55 + (i % 4) * .42, .3, i * .13);
    }
    for (let i = 0; i < 8; i++) {
      const turn = i * 2.3, len = 2 + (i % 3) * .6;
      const px = x + Math.sin(i * 5) * w * .28, pz = z + Math.cos(i * 7) * d * .28;
      put(timbers, bn++, px, pz, len, .32, .28, turn);
    }
    for (let i = 0; i < 32; i++) {
      const px = x + Math.sin(i * 2.4) * w * .52, pz = z + Math.cos(i * 3.7) * d * .52;
      put(tiles, tn++, px, pz, .5 + (i % 3) * .12, .12 + (i % 4) * .04, .4, i * 1.7, (i % 3 - 1) * .16);
    }
  }
  if (detailed) {
    // 公式の五重塔案内は礎石・心柱を伝える。堂と同じ柱列だけだった塔跡に中心を補う。
    // https://www.shitennoji.or.jp/map/gojyunoto.html
    // 天正四年の心礎の寸法・露出と心柱の残存状態は不明。低い焼け跡としての推定復元。
    // 既存の箱・材質・描画を共用し、基壇内だけに置く。通行の当たりは増やさない。
    put(stones, sn++, SHITEN.x, SHITEN.z + 28, 1.4, .48, 1.4);
    put(timbers, bn++, SHITEN.x, SHITEN.z + 28, .65, 1.1, .65);
    // 西門の外の石鳥居。公式案内・文化庁は永仁二年（1294）の石造とする。
    // https://www.shitennoji.or.jp/map/ishitorii.html
    // https://kunishitei.bunka.go.jp/heritage/detail/102/2083
    // 当日の寸法・補修状況は不明。位置は縮めた推定で、東の出撃路（x=42〜44）を空ける。
    // 円柱二本は形・材質を共用し、笠木・銅包みの島木・貫・額束は既存の箱へまとめる。
    // 現存する額の文字や後世の玉垣は写さず、通行を塞ぐ当たりも足さない。
    // 公式の西入口案内では、石鳥居の奥に西門と塔が見える。
    // 金堂の真西ではなく塔跡の西へ寄せる。当日の位置・距離は推定復元。
    // https://www.shitennoji.or.jp/map.html
    const tx = 30, tz = SHITEN.z + 28;
    const toriiY = Math.max(W.heightAt(tx, tz - 2.7), W.heightAt(tx, tz + 2.7));
    const toriiPart = (mesh, i, x, y, z, w, h, d, lean = 0) => {
      pose.position.set(x, toriiY + y, z);
      pose.rotation.set(lean, 0, 0); pose.scale.set(w, h, d); pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    };
    for (let i = 0; i < 2; i++) {
      const z = tz + (i ? 2.7 : -2.7), ground = W.heightAt(tx, z) - toriiY;
      toriiPart(stones, sn++, tx, ground + .14, z, 1.1, .28, 1.1);
      toriiPart(pillars, i, tx, (ground + 5.4) / 2, z, .38, 5.4 - ground, .38);
    }
    toriiPart(tiles, tn++, tx, 4.05, tz, .3, .32, 6.6);
    toriiPart(tiles, tn++, tx, 4.75, tz, .3, 1.1, .35);
    toriiPart(tiles, tn++, tx, 5.4, tz, .55, .3, 7.2);
    toriiPart(stones, sn++, tx, 5.7, tz, .7, .32, 3.6);
    for (const wing of [-1, 1])
      toriiPart(stones, sn++, tx, 5.82, tz + wing * 2.65, .7, .32, 1.8, -wing * .13);
    // 公式沿革では塔・金堂・講堂を回廊が囲む。東辺だけでなく、西辺の跡も補う。
    // https://www.shitennoji.or.jp/history.html
    // 七日時点の残存範囲・寸法は不明。西辺の外端は x=39 とし、x=44 の出撃路を空ける。
    // 基礎は短く分けて起伏へ接地。既存の形・材質・描画を共用し、通行を塞ぐ当たりは足さない。
    for (let wing = -1; wing <= 1; wing += 2) for (let i = 0; i < 8; i++) {
      const x = SHITEN.x + wing * 15, center = SHITEN.z - 31.5 + i * 9;
      let from = center - 4, to = center + 4;
      // 石鳥居から塔へ入る西入口を、連続した回廊跡で塞がない。
      // 公式境内案内を手がかりにした推定。八メートルの開口は当日の実測ではない。
      // 隣り合う二つの基礎と焼け柱の位置だけを詰め、部品数と描画回数は保つ。
      // https://www.shitennoji.or.jp/map.html
      if (wing === -1 && i === 6) to = tz - 4;
      if (wing === -1 && i === 7) from = tz + 4;
      const z = (from + to) / 2;
      slab(x, z, 4, to - from);
      for (let side = -1; side <= 1; side += 2)
        put(timbers, bn++, x + side * 1.5, z, .28, .5 + (i % 3) * .22, .28);
    }
    // 公式案内は西大門を推古元年創建とする。鳥居と塔の間の入口にも門の跡を示す。
    // https://www.shitennoji.or.jp/map/gokurakumon.html
    // 七日の位置・寸法・焼け残り方は推定。昭和再建の門や転法輪は写さない。
    // 参道中央と東の出撃路を空け、既存の箱・材質・三回の描画を共用する。
    const westGateX = SHITEN.x - 15;
    for (let i = 0; i < 4; i++) {
      const x = westGateX + (i < 2 ? -1 : 1), z = tz + (i % 2 ? 2.8 : -2.8);
      put(stones, sn++, x, z, .8, .28, .8);
      put(timbers, bn++, x, z, .34, .6 + i * .2, .34, i * .13);
    }
    put(timbers, bn++, westGateX + 1, tz + 3.4, .32, .3, 2.6, .12);
    for (let i = 0; i < 8; i++)
      put(tiles, tn++, westGateX + Math.sin(i * 2.4) * 1.3,
        tz + (i % 2 ? 3.1 : -3.1) + Math.cos(i * 3.7) * .4,
        .55, .14, .4, i * 1.7, (i % 3 - 1) * .16);
    // 公式沿革の回廊で囲む形に合わせ、途切れていた北端を講堂跡の両脇へつなぐ。
    // 七日の位置・寸法・残存範囲は推定。西の出撃路（x=42）の前後二メートルは空ける。
    // 低い基礎と焼け柱だけを既存の三回の描画へ足し、通行を塞ぐ当たりは設けない。
    for (const [left, right] of [[35, 40], [44, 48], [56, 69]]) {
      const z = northHall[1];
      slab((left + right) / 2, z, right - left, 4);
      for (const x of [left + .6, right - .6])
        put(timbers, bn++, x, z, .28, .65, .28);
    }
    // 公式沿革の南北の並びは中門・塔・金堂・講堂。塔の南に中門の跡を補う。
    // 七日時点の位置・寸法・被災範囲は推定。民の避難路の始点より北に収める。
    // 柱と落ちた横木だけで示し、健全な楼門や通行を塞ぐ当たりは作らない。
    const gateX = SHITEN.x, gateZ = SHITEN.z + 44;
    // 公式沿革の「回廊が囲む」形を、中門の両脇にも低い焼け跡で示す。
    // 東西辺の南端から中門へつなぐ位置・寸法・残存状態は推定。
    // 門の中央八メートルと南の避難路を空け、既存の三回の描画を共用する。
    for (let wing = -1; wing <= 1; wing += 2) {
      const x = gateX + wing * 15, z = gateZ - 4.25;
      slab(x, z, 4, 8.5);
      for (let side = -1; side <= 1; side += 2)
        put(timbers, bn++, x + side * 1.5, z, .28, .65, .28);
      slab(gateX + wing * 9.5, gateZ, 11, 4);
      for (let i = 0; i < 2; i++)
        put(timbers, bn++, gateX + wing * (6 + i * 6), gateZ, .28, .55 + i * .2, .28);
    }
    slab(gateX, gateZ, 8, 4);
    for (let i = 0; i < 4; i++) {
      const x = gateX + (i % 2 ? 2.8 : -2.8), z = gateZ + (i < 2 ? -1 : 1);
      put(stones, sn++, x, z, .8, .32, .8);
      put(timbers, bn++, x, z, .36, .6 + i * .22, .36, i * .17);
    }
    put(timbers, bn++, gateX, gateZ + .4, 6.4, .32, .4, .12);
    for (let i = 0; i < 8; i++)
      put(tiles, tn++, gateX + Math.sin(i * 2.4) * 3.4, gateZ + Math.cos(i * 3.7) * 1.6,
        .55, .14, .4, i * 1.7, (i % 3 - 1) * .16);
    // 文化庁「四天王寺旧境内」は、南大門を入ってから中門へ至る配置を記す。
    // https://kunishitei.bunka.go.jp/heritage/detail/401/1791
    // 南大門も中門の南に焼け跡で補う。七日の被災範囲・位置・寸法は推定。
    // 民の避難路（x=48）と東西の枝道（z=64）を空け、当たりは足さない。
    // 同じ箱・材質・三回の描画を使い、準備時だけ置く。
    const southGateZ = gateZ + 30;
    for (let i = 0; i < 4; i++) {
      const x = gateX + (i % 2 ? 6 : -6), z = southGateZ + (i < 2 ? -1.5 : 1.5);
      put(stones, sn++, x, z, .9, .28, .9);
      put(timbers, bn++, x, z, .38, .7 + i * .2, .38, i * .11);
    }
    put(timbers, bn++, gateX + 6, southGateZ + 3, 3.2, .32, .4, .15);
    for (let i = 0; i < 8; i++) {
      const x = gateX + (i % 2 ? 6 : -6) + Math.sin(i * 2.4) * 1.2;
      put(tiles, tn++, x, southGateZ + Math.cos(i * 3.7) * 2.2,
        .55, .14, .4, i * 1.7, (i % 3 - 1) * .16);
    }
  }
  if (FOOT_B5) { stones.count = sn; timbers.count = bn; }
  for (const mesh of pillars ? [stones, timbers, tiles, pillars] : [stones, timbers, tiles]) {
    mesh.instanceMatrix.needsUpdate = true;
    // 低い焼け跡は影を受けるだけ。柱・瓦の追加を影の描画へ持ち込まない。
    mesh.castShadow = !detailed; mesh.receiveShadow = true; rt.scene.add(mesh);
  }
  const dispose = W.dispose;
  W.dispose = function () {
    if (pillars) { pillars.geometry.dispose(); pillars.dispose(); }
    geo.dispose(); stoneMat.dispose(); timberMat.dispose(); tileMat.dispose();
    dispose.call(this);
  };
}

// 空堀の外は尖った伐り木を斜めに束ねる。直立する支柱と横木は置かない。
function fortAbatis(rt) {
  const W = rt.world, pieces = [], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();
  const branch = (ax, ay, az, bx, by, bz, radius) => {
    dir.set(bx - ax, by - ay, bz - az);
    const g = new THREE.CylinderGeometry(.006, radius, dir.length(), 5);
    q.setFromUnitVectors(up, dir.normalize()); g.applyQuaternion(q);
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); pieces.push(g);
  };
  for (const [x, z, rot, len] of [[-33, -58, Math.PI / 2, 8], [-33, -74, Math.PI / 2, 8], [33, -60, -Math.PI / 2, 8], [33, -76, -Math.PI / 2, 8], [-14, -101, Math.PI, 9], [14, -101, Math.PI, 9], [-22, -33, 0.5, 7], [22, -33, -0.5, 7]]) {
    const sn = Math.sin(rot), cs = Math.cos(rot);
    for (let i = 0; i < Math.ceil(len / .8); i++) {
      const t = -len / 2 + (i + .5) * .8 + Math.sin(i * 2.3 + x) * .18;
      const scatter = Math.sin(i * 4.1 + z) * .42;
      const ax = x + cs * t + sn * scatter, az = z - sn * t + cs * scatter, ay = W.heightAt(ax, az) + .04;
      const length = 1.8 + (1 + Math.sin(i * 2.7 + x)) * .55, sway = Math.sin(i * 1.7 + z) * .75;
      const bx = ax + sn * length + cs * sway, bz = az + cs * length - sn * sway;
      const by = W.heightAt(bx, bz) + .45 + (1 + Math.sin(i * 3.9 + x)) * .3;
      branch(ax, ay, az, bx, by, bz, .16);
      // 同じ三本分の面数で、平行な棒の束を幹と左右の枝に替える。
      for (const side of [-1, 1]) {
        const along = .38 + (1 + Math.sin(i * 2.1 + side + z)) * .17;
        const sx = ax + (bx - ax) * along, sz = az + (bz - az) * along;
        const sy = ay + (by - ay) * along;
        const spread = .5 + (1 + Math.sin(i * 3.3 + side)) * .25;
        const ex = sx + sn * .55 + cs * side * spread, ez = sz + cs * .55 - sn * side * spread;
        branch(sx, sy, sz, ex, Math.max(sy + .18, W.heightAt(ex, ez) + .12), ez, .035);
      }
    }
  }
  const geometry = mergeGeometries(pieces), material = new THREE.MeshLambertMaterial({ color: 0x776047 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = SETTINGS.quality !== 'high'; mesh.receiveShadow = true; rt.scene.add(mesh);
  for (const g of pieces) g.dispose();
}

// 動かない柵は設営時に八メートル四方へ分け、兵の足元の区画だけ調べる。
// 柵の順番と押し出す幅は保つ。角で隣の区画へ押された時も、続きの柵から調べる。
function fortWallPush(walls) {
  const entries = [];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let order = 0; order < walls.length; order++) {
    const wall = walls[order];
    if (!wall?.seg) continue;
    const [ax, az, bx, bz] = wall.seg, dx = bx - ax, dz = bz - az;
    const x0 = Math.floor((Math.min(ax, bx) - .85) / 8), x1 = Math.floor((Math.max(ax, bx) + .85) / 8);
    const z0 = Math.floor((Math.min(az, bz) - .85) / 8), z1 = Math.floor((Math.max(az, bz) + .85) / 8);
    entries.push({ wall, order, ax, az, dx, dz, l2: dx * dx + dz * dz, x0, x1, z0, z1 });
    minX = Math.min(minX, x0); maxX = Math.max(maxX, x1);
    minZ = Math.min(minZ, z0); maxZ = Math.max(maxZ, z1);
  }
  if (!entries.length) return () => {};
  const width = maxX - minX + 1, bins = new Array(width * (maxZ - minZ + 1));
  for (const e of entries) for (let z = e.z0; z <= e.z1; z++) for (let x = e.x0; x <= e.x1; x++) {
    const at = (z - minZ) * width + x - minX;
    (bins[at] || (bins[at] = [])).push(e);
  }
  const binAt = (x, z) => {
    x = Math.floor(x / 8); z = Math.floor(z / 8);
    return x < minX || x > maxX || z < minZ || z > maxZ ? undefined : bins[(z - minZ) * width + x - minX];
  };
  return (pos) => {
    let bin = binAt(pos.x, pos.z), last = -1, i = 0;
    while (bin && i < bin.length) {
      const e = bin[i++];
      if (e.order <= last) continue;
      last = e.order;
      if (!e.wall.alive || e.wall.opened) continue;
      const t = Math.max(0, Math.min(1, ((pos.x - e.ax) * e.dx + (pos.z - e.az) * e.dz) / (e.l2 || 1)));
      const ox = pos.x - e.ax - e.dx * t, oz = pos.z - e.az - e.dz * t, d = Math.hypot(ox, oz);
      if (d >= .85) continue;
      const nx = d > .001 ? ox / d : -e.dz / Math.sqrt(e.l2 || 1);
      const nz = d > .001 ? oz / d : e.dx / Math.sqrt(e.l2 || 1);
      pos.x += nx * (.85 - d); pos.z += nz * (.85 - d);
      const next = binAt(pos.x, pos.z);
      if (next !== bin) { bin = next; i = 0; }
    }
  };
}

// 天王寺だけの接地。門の口は保ち、土塁上の杭から足元を離す。
function fortSoldiers(rt) {
  const A = rt.army, W = rt.world, animate = A.animate, add = A.addUnit, loose = A.updateLooseHorses;
  const pushWalls = fortWallPush(rt.flags.C.walls);
  const canDuel = A.hooks.canDuel;
  // 門を守る乱戦では名乗りで足を止めない。打って出た後の勝負は共通のまま。
  A.hooks.canDuel = () => rt.flags.step >= 3 && !!canDuel?.();
  A.addUnit = function (g, o) { const u = add.call(this, g, o); u.tennojiGrounded = true; return u; };
  for (const u of A.units) u.tennojiGrounded = true;
  A.animate = function (u, dt, near) {
    if (u.alive && !u.dying && !u.mounted && !u.climb && !u.downed && !u.perch && !u.isStruct) {
      pushWalls(u.pos);
      // 同じ足元の地面は使い回す。床・坂と柵の当たりは毎回調べる。
      // 座標が動けば即更新し、静止中も半秒で地面を読み直す。
      if (u.tennojiGroundX !== u.pos.x || u.tennojiGroundZ !== u.pos.z ||
          !(this.time < u.tennojiGroundUntil)) {
        u.tennojiGroundX = u.pos.x; u.tennojiGroundZ = u.pos.z;
        u.tennojiGroundY = W.heightAt(u.pos.x, u.pos.z);
        u.tennojiGroundUntil = this.time + .5;
      }
      u.pos.y = groundAt(W, u.pos.x, u.pos.z, u.pos.y, u.tennojiGroundY);
    }
    animate.call(this, u, dt, near);
    if (u.alive && !u.dying && !u.mounted && !u.climb && !u.downed && !u.perch && !u.isStruct) {
      // 切岸の急な差を体全体の傾きにしない。斬り合いの腰の弾みも五センチまで。
      // 12/19 クラウド 天王寺砦の持ち主（重さ）：範囲の内なら書き戻さない（毎コマ全員の rotation へ書くと onRotationChange→四元数の作り直しが走る。答えは同じ・?k1219rc=0 で前）
      const r = u.mesh.rotation;
      if (K1219RC_OFF) { r.x = THREE.MathUtils.clamp(r.x, -.12, .12); r.z = THREE.MathUtils.clamp(r.z, -.12, .12); }
      else { if (r.x > .12 || r.x < -.12) r.x = r.x > 0 ? .12 : -.12; if (r.z > .12 || r.z < -.12) r.z = r.z > 0 ? .12 : -.12; }
      if (u.body) u.body.position.y = Math.min(.05, u.body.position.y);
      // 足が着く拍子だけ土を蹴る。斬り合いの踏み込みと敗走も同じ粒を使う。
      // 骨のある兵は録った歩みの時計、軽い兵は脚の時計へ合わせる。
      const beat = u.human && Number.isFinite(u.human.gaitPhase)
        ? Math.floor(u.human.gaitPhase * 2) : Math.floor(u.anim / Math.PI);
      const landed = u.tennojiFootBeat !== undefined && beat !== u.tennojiFootBeat;
      u.tennojiFootBeat = beat;
      if (near && !u.offscreen && !u.imp && !u.isPlayer && !u.naka && !u.woundOut &&
          !u.hit && !(u.stagger > 0) && u.moving > .35 && u.camD < 40 && landed && !rt.over && !rt.flags.ending) {
        // 全員合わせて〇・一五秒に二回まで。止まった兵から煙を出さない。
        if (this.time >= (this.tennojiFootReset || 0)) { this.tennojiFootReset = this.time + .15; this.tennojiFootN = 0; }
        if (this.tennojiFootN < 2) {
          const groundY = u.tennojiGroundX === u.pos.x && u.tennojiGroundZ === u.pos.z
            ? u.tennojiGroundY : W.heightAt(u.pos.x, u.pos.z);
          if (Math.abs(u.pos.y - groundY) < .35) {
            this.tennojiFootN++;
            const side = beat % 2 ? .14 : -.14;
            W.puff(u.pos.x + Math.cos(u.heading) * side, u.pos.z - Math.sin(u.heading) * side, 1);
          }
        }
      }
    }
  };
  A.fadesLooseHorses = true;   // 12/18 クラウドわ：空馬の薄れた写しを支度で組む印（battle_programs.js K1218HF）
  A.updateLooseHorses = function (dt) {
    loose.call(this, dt);
    const list = this.looseHorses;
    if (!list) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      // 捕らえた馬は残す。主を失った空馬は走り去った後に消す。
      if (!o.kept && !(o.held > 0) && o.t > 4) this.fadeGround(o.h, Math.min(4, Math.ceil(o.t - 4)));
      if (!o.kept && !(o.held > 0) && o.t > 8) { this.scene.remove(o.h); list.splice(i, 1); }
    }
  };
  // 深手の視点にも、通常の視点と同じ手前の門板の回避を使う。
  const player = rt.player, downCamera = player.updateDownCamera;
  const target = new THREE.Vector3(), look = new THREE.Vector3();
  player.updateDownCamera = function (dt, camera) {
    downCamera.call(this, dt, camera);
    target.copy(this.u.pos); target.y += 1.8;
    camera.getWorldDirection(look); look.multiplyScalar(12).add(camera.position);
    this.camFrontClear(target, camera.position, look, false);
    this.camPos.copy(camera.position);
    camera.lookAt(look);
  };
  // 四方の見回しなど、通常の視点更新を通らない描画でも小屋と門を避ける。
  const clampDrawCamera = W.clampDrawCamera;
  W.clampDrawCamera = function (camera) {
    clampDrawCamera?.call(this, camera);
    const u = player.u;
    if (!camera.isPerspectiveCamera || !u.alive || u.naka || player.fpK >= .5) return;
    target.copy(u.pos); target.y += 1.8;
    camera.getWorldDirection(look); look.multiplyScalar(12).add(camera.position);
    const hit = player.camBlockHit(target, camera.position, true, 79);
    if (hit !== null) camera.position.lerpVectors(target, camera.position, Math.max(0, hit - .04));
    player.camFrontClear(target, camera.position, look, false);
    player.camPos.copy(camera.position);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  };
}

// 写真の粗木・板囲い・縄締めを、付城の備蓄と村の縁へ補う。細部と位置は推定。
// 門前、土橋、救援・出撃・避難の道には置かず、兵と戦列は変えない。
function fortFieldLife(...a) { return drainSteps(fortFieldLifeK(...a)); }
function* fortFieldLifeK(rt) {
  const W = rt.world, scenery = [];
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(1, 1, 1, 5);
  const ring = new THREE.TorusGeometry(1, .035, 3, 8);
  const bowl = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  yield 1; const rotation = new THREE.Quaternion();
  // 三か所の小さな束。離れると縄・節・板の隙間を省いた一枚ずつの形へ戻す。
  for (const [cx, cz, kind] of [[-9.5, -58.5, 'cook'], [19, -70, 'stores'], [-83, 61, 'farm'], [7.3, -47.8, 'gate']]) {
    yield 1; const lod = new THREE.LOD(), base = W.heightAt(cx, cz);
    lod.position.set(cx, base, cz);
    for (const coarse of [false, true]) {
      const pieces = [];
      const add = (source, x, y, z, sx, sy, sz, color, turn = null) => {
        const g = source.clone(); g.scale(sx, sy, sz);
        if (turn) g.applyQuaternion(turn);
        g.translate(x, y, z);
        const p = g.attributes.position, colors = new Float32Array(p.count * 3), tint = new THREE.Color(color);
        for (let i = 0; i < p.count; i++) {
          const stain = .67 + .33 * Math.min(1, Math.max(0, p.getY(i) / .7));
          colors[i * 3] = tint.r * stain; colors[i * 3 + 1] = tint.g * stain; colors[i * 3 + 2] = tint.b * stain;
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); pieces.push(g);
      };
      const timber = (ax, ay, az, bx, by, bz, radius, color = 0x66523b) => {
        direction.set(bx - ax, by - ay, bz - az);
        const length = direction.length(); rotation.setFromUnitVectors(up, direction.normalize());
        add(pole, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, radius, length, radius, color, rotation);
      };
      const hoop = (x, y, z, radius) => {
        // 縄は水平に二周。竹一本ごとに材質や描画を増やさない。
        rotation.setFromAxisAngle(direction.set(1, 0, 0), Math.PI / 2);
        add(ring, x, y, z, radius, radius, 1, 0x998266, rotation);
      };
      const bundle = (x, z, h) => {
        const foot = W.heightAt(cx + x, cz + z) - base;
        if (coarse) add(pole, x, foot + h / 2, z, .36, h, .36, 0x7b8051);
        else {
          for (let i = 0; i < 13; i++) {
            const a = i * 2.4, r = i ? .08 * Math.sqrt(i) : 0;
            const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, top = h - (i % 4) * .055;
            timber(px, foot, pz, px + .035, foot + top, pz, .054, i % 3 ? 0x777e4e : 0x9a945f);
            for (let j = 1; j < 5; j++) add(pole, px, foot + j * .34, pz, .062, .028, .062, 0x999263);
          }
          hoop(x, foot + .48, z, .37); hoop(x, foot + 1.25, z, .37);
        }
      };
      if (kind === 'stores') {
        // 東長屋の背面と柵の間。立てた予備竹束と、板盾を重ねた普請材。
        for (const z of [-1.1, -.25, .6]) bundle(0, z, 1.85);
        for (let i = 0; i < (coarse ? 1 : 5); i++) {
          add(box, -1, .12 + i * .075, -.4, 1.05, coarse ? .38 : .06, 2.4, i % 2 ? 0x746047 : 0x887052);
        }
        if (!coarse) for (const z of [-1.2, .4]) add(box, -1, .52, z, 1.08, .07, .11, 0x4e4131);
      } else if (kind === 'gate') {
        // 門の内に立て並べた竹束。束ごとの竹・二周の縄が見えるよう、門の陰でも沈まない枯れ竹の色。
        // 後ろ（砦の内側）から斜めの突っ張りで支える。門の通り道（x=0）には出さない。
        for (let i = 0; i < 7; i++) {
          const x = -2.4 + i * .8, z = -x * .21;
          bundle(x, z, 1.95 - (i % 3) * .08);
          if (i % 2 === 0) timber(x, W.heightAt(cx + x, cz + z - 1.2) - base, z - 1.2, x, W.heightAt(cx + x, cz + z) - base + 1.45, z - .3, .05, 0x7a6448);
        }
        timber(-2.7, 1.1, .57 - .42, 2.7, 1.1, -.57 - .42, .045, 0x7a6448);
      } else if (kind === 'cook') {
        // 既存の焚き火を寄せた炊事場。釜・薪・風除けだけで、昼の光源は増やさない。
        for (const x of [-.65, .65]) timber(x, 0, -.45, x * .55, 1.65, -.45, .065);
        timber(-.6, 1.4, -.45, .6, 1.4, -.45, .055);
        timber(0, .85, -.45, 0, 1.4, -.45, .022, 0x37332d);
        rotation.setFromAxisAngle(direction.set(1, 0, 0), Math.PI);
        add(bowl, 0, .85, -.45, .43, .38, .43, 0x35332d, rotation);
        if (!coarse) {
          hoop(0, .84, -.45, .43);
          for (let i = 0; i < 7; i++) timber(.6 + i % 3 * .16, .1 + Math.floor(i / 3) * .14, .35,
            .7 + i % 3 * .16, .12 + Math.floor(i / 3) * .14, 1.15, .075, 0x66513b);
        }
        // 低い葦簀の風除け。門側の見通しは塞がず、小屋側にだけ寄せる。
        add(box, -1.1, .52, -.2, .06, 1.05, 2.2, 0x918360);
        if (!coarse) {
          for (let i = 0; i < 22; i++) timber(-1.06, .05, -1.25 + i * .1, -1.06, 1.06, -1.25 + i * .1, .018, 0xb0a17a);
          for (const y of [.3, .8]) add(box, -1.02, y, -.2, .035, .025, 2.2, 0x5e5037);
        }
      } else {
        // 集落の南端、畦の外の作業場。田を埋めず、畦道と民の逃げ道を空ける。
        for (const x of [-2.6, 2.6]) {
          const foot = W.heightAt(cx + x, cz - 1) - base;
          timber(x, foot, -1, x, foot + 2.3, -1, .11);
        }
        timber(-2.8, 2.05, -1, 2.8, 2.05, -1, .09);
        add(box, 0, .18, -.4, 2.4, .28, 1.4, 0x9b8a61);
        if (!coarse) {
          for (let i = 0; i < 9; i++) timber(-1.1 + i * .27, .35, -1, -1.1 + i * .27, .35, .2, .028, 0xc0ae7b);
          for (const x of [-.8, .8]) add(box, x, .36, -.4, .045, .025, 1.45, 0x6e5b3e);
          // 使いかけの低い柴垣。街道を横断する連続した壁にはしない。
          for (let i = 0; i < 11; i++) timber(-3, 0, -.8 + i * .24, -3.04, .85 + i % 3 * .08, -.8 + i * .24, .035);
          for (const y of [.3, .65]) timber(-3, y, -1, -3, y, 1.8, .028);
        }
      }
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
      mesh.receiveShadow = true; // 小物の影を携帯の影地図へ追加しない。
      lod.addLevel(mesh, coarse ? 42 : 0);
      for (const g of pieces) g.dispose();
    }
    rt.scene.add(lod); scenery.push(lod);
  }
  yield 1; box.dispose(); pole.dispose(); ring.dispose(); bowl.dispose();
  // 炊煙は既存の煙の共有枠へ一本だけ。硝煙と違う細い淡煙で、戦列を覆わない。
  const smoke = W.addSmokeColumn(-9.5, W.heightAt(-9.5, -58.95) + .7, -58.95, { size: .32 });
  const dispose = W.dispose;
  W.dispose = function () {
    W.removeSmokeColumn(smoke);
    for (const lod of scenery) {
      rt.scene.remove(lod);
      for (const level of lod.levels) level.object.geometry.dispose();
    }
    material.dispose();
    dispose.call(this);
  };
}

// 板葺きの仮設小屋。外壁と戸口の寸法を共通室内（0_naibu）へ渡す。
// 室内の近接時の処理が、購入済みの城の板床・和の部屋の部品を使う。
function fortHouses(...a) { return drainSteps(fortHousesK(...a)); }
function* fortHousesK(rt) {
  const wood = [], roofs = [], trim = [], shutters = [], rooms = [], floor = .24, doorW = 1.5;
  const detailed = true, stones = [], plaster = [];
  const stone = detailed ? new THREE.DodecahedronGeometry(1, 0) : null;
  // 小さな木目を全棟で共用。外から素材を読まず、設営時に一度だけ描く。
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8d0c2'; ctx.fillRect(0, 0, 128, 256);
  yield 1; for (let i = 0; i < 96; i++) {
    yield 1; const xx = (i * 37) % 128, yy = (i * 53) % 256;
    ctx.strokeStyle = i % 3 ? 'rgba(64,48,32,.18)' : 'rgba(255,248,230,.25)';
    ctx.lineWidth = i % 5 ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.bezierCurveTo(xx + 3, yy + 25, xx - 2, yy + 58, xx + 1, yy + 85); ctx.stroke();
  }
  const grain = new THREE.CanvasTexture(canvas);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.SRGBColorSpace;
  // 共通の小屋と同じ回り込みの光。日陰の板壁を黒一色にしない。
  // 高画質は空の映り込み、携帯の軽い材質は空からの間接光を使う。
  const houseMaterial = (options) => {
    const material = detailed
      ? new THREE.MeshStandardMaterial({ ...options, roughness: .92, metalness: 0 })
      : new THREE.MeshLambertMaterial(options);
    // 外装だけを画面の形に抜くと、屋根が破れて重し石が宙に残る。
    // 小屋は外形を保ち、既存の壁の当たりで視点を避ける。室内の見通しは共通のまま。
    material.userData.camNearSolid = true;
    if (!detailed) material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= 4.0;');
    };
    return material;
  };
  let baseY = 0;
  yield 1; const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const box = (bag, x, y, z, w, h, d, rz = 0) => {
    const g = unitBox.clone();
    g.scale(w, h, d);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const p = g.attributes.position, colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      // 足もとの泥と雨染み。上の板まで一様な茶色にしない。
      const k = bag === wood ? .62 + .38 * Math.min(1, Math.max(0, (p.getY(i) - baseY) / .9)) : 1;
      colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); bag.push(g);
  };
  yield 1; for (const h of T_HOUSES) {
    yield 1; const { x, z, w, d } = h, y = rt.world.heightAt(x, z);
    baseY = y;
    // 番所は低く、蔵は高く急な屋根、陣屋は軒を広くする。床と戸口の位置は保つ。
    const H = h.kind === 'kura' ? 3.05 : h.kind === 'goten' ? 2.85 : d < 4 ? 2.45 : 2.65;
    const pitch = h.kind === 'kura' ? .65 : h.kind === 'goten' ? .48 : .42;
    const eave = h.kind === 'goten' ? .8 : .55;
    box(wood, x, y + H / 2, z - d / 2, w, H, .12);
    for (const side of [-1, 1]) {
      box(wood, x + side * w / 2, y + H / 2, z, .12, H, d);
      const span = (w - doorW) / 2;
      box(wood, x + side * (doorW / 2 + span / 2), y + H / 2, z + d / 2, span, H, .12);
      for (const zz of [-d / 2, d / 2]) box(trim, x + side * w / 2, y + H / 2, z + zz, .2, H + .1, .2);
    }
    const top = floor + 2;
    box(wood, x, y + (top + H) / 2, z + d / 2, doorW, H - top, .12);
    // 横板の下端を重ね、斜めからも板の厚みと陰が見えるようにする。
    for (let yy = .3; yy < H - .1; yy += .32) for (const side of [-1, 1]) {
      box(wood, x + side * (w / 2 + .075), y + yy, z, .055, .08, d);
      if (side < 0) box(wood, x, y + yy, z - d / 2 - .075, w, .08, .055);
      const span = (w - doorW) / 2;
      box(wood, x + side * (doorW / 2 + span / 2), y + yy, z + d / 2 + .075, span, .08, .055);
    }
    // 板の継ぎ目と胴縁。戸口の中には部品を置かず、通れる幅を保つ。
    for (const side of [-1, 1]) {
      for (let xx = -w / 2 + .45; xx < w / 2; xx += .45) {
        const overDoor = side > 0 && Math.abs(xx) < doorW / 2 + .04;
        box(trim, x + xx, y + (overDoor ? (top + H) / 2 : H / 2), z + side * (d / 2 + .065),
          .025, overDoor ? H - top : H, .02);
      }
      for (let zz = -d / 2 + .45; zz < d / 2; zz += .45)
        box(trim, x + side * (w / 2 + .065), y + H / 2, z + zz, .02, H, .025);
      box(trim, x + side * w / 2, y + H - .1, z, .18, .16, d);
      box(trim, x, y + H - .1, z + side * d / 2, w, .16, .18);
      box(trim, x + side * (doorW / 2 + .08), y + floor + 1, z + d / 2, .16, 2.1, .22);
      // 開き戸の付け根を柱へ重ねる。戸先だけが庭に立つような隙間を残さない。
      box(shutters, x + side * (doorW / 2 + .09), y + floor + 1, z + d / 2 + .34, .08, 1.95, .7);
      for (const yy of [.55, 1.5]) {
        box(trim, x + side * (doorW / 2 + .09), y + floor + yy, z + d / 2 + .34, .12, .1, .7);
        // 柱と戸をつなぐ短い取付部。既存の木部へ結合し、描く回数を増やさない。
        box(trim, x + side * (doorW / 2 + .09), y + floor + yy, z + d / 2 + .05, .18, .14, .22);
      }
      // 窓は閉じた板戸として外壁の上へ重ねる。
      box(shutters, x + side * (w / 2 + .09), y + 1.65, z, .08, .85, 1.1);
      for (const yy of [1.18, 2.12]) box(trim, x + side * (w / 2 + .13), y + yy, z, .13, .1, 1.28);
      for (const zz of [-.59, 0, .59]) box(trim, x + side * (w / 2 + .13), y + 1.65, z + zz, .13, .94, .08);
      // 柱と横木の結び縄。短い巻きをまとめて描き、動く部品は増やさない。
      for (const zz of [-d / 2, d / 2]) for (let q = 0; q < 3; q++) {
        box(shutters, x + side * w / 2, y + H - .22 + q * .045, z + zz, .25, .025, .25);
      }
    }
    box(trim, x, y + top, z + d / 2, doorW + .32, .16, .22);
    if (detailed && h.kind === 'goten') {
      // 清洲の御殿のように、陣屋だけ土壁と板の腰。天正四年の付城の細部は推定。
      // 白漆喰の城郭にはせず、くすんだ土色の小壁を柱間へ入れる。
      yield 1; const low = .95, high = H - .23, panelH = high - low;
      for (const side of [-1, 1]) {
        const face = z + side * (d / 2 + .115);
        for (const sd of [-1, 1]) {
          const start = doorW / 2 + .18, end = w / 2 - .17;
          box(plaster, x + sd * (start + end) / 2, y + (low + high) / 2, face,
            end - start, panelH, .035);
          box(trim, x + sd * (start + end) / 2, y + low, face + side * .025,
            end - start, .12, .1);
          box(trim, x + sd * (start + end) / 2, y + (low + high) / 2, face + side * .025,
            .12, panelH, .1);
        }
        // 側面の板戸とその桟は露出させ、窓を土壁で埋めない。
        for (const sd of [-1, 1]) {
          const start = .72, end = d / 2 - .17;
          box(plaster, x + side * (w / 2 + .115), y + (low + high) / 2,
            z + sd * (start + end) / 2, .035, panelH, end - start);
          box(trim, x + side * (w / 2 + .14), y + low, z + sd * (start + end) / 2,
            .1, .12, end - start);
        }
      }
    }
    // 緩い切妻の板屋根と板の妻壁。瓦・天守の部品は使わない。
    const half = w / 2 + eave, rise = half * pitch, angle = Math.atan2(rise, half);
    // 軒先を壁より下げ、棟と妻壁の頂点をそろえる。
    const roofY = y + H - eave * pitch, slope = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      // 板葺きを軒から棟へ重ねる。端の段差で平らな一枚板に見せない。
      const rows = Math.ceil(slope / .55);
      for (let q = 0; q < rows; q++) {
        const t = (q + .5) / rows;
        if (detailed) {
          // 長い一枚板をやめ、短い葺き板ごとに褪せと軒の雨染みを描く。
          // 薄い面を二枚の三角で作り、板の数だけ箱を増やさない。
          const length = d + eave * 2, cols = Math.ceil(length / .65);
          const grid = new THREE.PlaneGeometry(slope / rows + .09, length, 1, cols);
          const g = grid.toNonIndexed(); grid.dispose();
          const p = g.attributes.position, colors = new Float32Array(p.count * 3);
          for (let i = 0; i < p.count; i++) {
            const col = Math.floor(i / 6), center = length / 2 - (col + .5) * length / cols;
            p.setY(i, center + (p.getY(i) - center) * (1 - .012 * cols / length));
            const shade = .78 + ((col * 7 + q * 11 + Math.abs(x) + (side + 1) * 3) % 13) * .022;
            const rain = q === rows - 1 ? .83 : 1;
            colors[i * 3] = shade * rain;
            colors[i * 3 + 1] = shade * rain;
            colors[i * 3 + 2] = shade * rain;
          }
          g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          g.rotateX(-Math.PI / 2); g.rotateZ(-side * angle);
          g.translate(x + side * half * t, roofY + rise * (1 - t) + .045, z);
          roofs.push(g);
        } else box(roofs, x + side * half * t, roofY + rise * (1 - t) + .025 * (1 - t), z,
          slope / rows + .09, .085, d + eave * 2, -side * angle);
      }
      for (let zz = -d / 2 - .5; zz <= d / 2 + .5; zz += .45)
        box(trim, x + side * half / 2, roofY + rise / 2 + .07, z + zz, slope, .035, .025, -side * angle);
      box(trim, x + side * half, roofY, z, .13, .18, d + eave * 2);
      if (detailed) {
        // 写真の小屋の軒裏に見える垂木の木口。隠れる屋根内部は作らず、短い張り出しだけ。
        const length = (eave + .18) / Math.cos(angle), t = half - (eave + .18) / 2;
        for (let zz = -d / 2 - .3; zz <= d / 2 + .3; zz += .65)
          box(trim, x + side * t, roofY + (half - t) * pitch - .12, z + zz,
            length, .12, .1, -side * angle);
      }
    }
    box(trim, x, roofY + rise + .07, z, .24, .2, d + 1.25);
    // 古板を押さえる横木。写真の低い番所・長屋の灰茶の板葺きに寄せる。
    for (const side of [-1, 1]) for (const zz of [-d / 3, d / 3])
      box(trim, x + side * half / 2, roofY + rise / 2 + .16, z + zz, slope, .1, .12, -side * angle);
    // 押さえ木に沿う平たい重し石。板の上へ接地させ、瓦の列のようには並べない。
    if (detailed) for (const side of [-1, 1]) for (const zz of [-d / 3, d / 3]) {
      for (const t of [.3, .72]) {
        const g = stone.clone();
        // 小さく平たい川石。大きな白い塊が屋根に浮かないよう、板へ伏せる。
        g.scale(.14 + t * .04, .05, .12); g.rotateY(zz + side);
        g.rotateZ(-side * angle);
        g.translate(x + side * half * t, roofY + rise * (1 - t) + .22, z + zz);
        stones.push(g);
      }
    }
    for (const zz of [-d / 2, d / 2]) {
      const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, w / 2 * pitch)]);
      const g = new THREE.ShapeGeometry(shape);
      if (zz < 0) g.rotateY(Math.PI);
      g.translate(x, y + H, z + zz); wood.push(g);
    }
    rooms.push(addInterior(rt.world, { ...h, levels: [{ y: y + floor, w: w - .12, d: d - .12, h: H - floor }],
      hasExterior: true, team: 0, wins: () => [], door: { side: 1, lx: 0, w: doorW, h: 2 },
      approach: { pad: .35, len: 1.1 }, oku: h.kind === 'goten' ? .35 : 0 }));
  }
  // 水を確保する板囲いの井戸も推定。道から離して見た目の半径だけ当たりを付ける。
  yield 1; const wx = 9, wz = -62, wy = rt.world.heightAt(wx, wz);
  baseY = wy;
  for (const side of [-1, 1]) {
    yield 1; box(wood, wx + side * .65, wy + .4, wz, .12, .8, 1.4);
    box(wood, wx, wy + .4, wz + side * .65, 1.4, .8, .12);
  }
  solidCircle(wx, wz, 1);
  if (detailed) {
    // 番所裏の備え盾。南の門・長屋の戸口・主郭へ上がる道から外す。
    const sx = -10, sz = -59, sy = rt.world.heightAt(sx, sz);
    for (let i = 0; i < 4; i++) {
      yield 1; const px = sx - .96 + i * .64;
      box(wood, px, sy + .86, sz, .6, 1.7, .085, 0);
      for (const yy of [.35, 1.3]) box(trim, px, sy + yy, sz - .09, .56, .1, .1);
      box(trim, px, sy + .55, sz - .3, .1, 1.1, .1, 0);
    }
    box(trim, sx, sy + .95, sz - .32, 2.7, .12, .12);
    solidRect(sx, sz - .15, 2.7, .65, 0);
    // 井戸脇の水桶。口は黒い蓋で塞がず、薄い側板と底を別に作る。
    const tub = new THREE.CylinderGeometry(.28, .24, .5, 10, 1, true);
    const hoop = new THREE.TorusGeometry(.265, .018, 4, 10); yield 1; hoop.rotateX(Math.PI / 2);
    for (const dz of [-.6, .6]) {
      yield 1; const x = wx + 1.65, z = wz + dz, y = rt.world.heightAt(x, z);
      const g = tub.clone(); g.translate(x, y + .27, z); wood.push(g);
      box(wood, x, y + .045, z, .34, .06, .34);
      for (const yy of [.14, .42]) {
        const ring = hoop.clone(); ring.translate(x, y + yy, z); trim.push(ring);
      }
    }
    tub.dispose(); hoop.dispose(); stone.dispose();
    // 東長屋の脇に予備の槍を預ける架台。常設の武器庫にせず、普請材の足と横木で組む。
    // 位置・本数は補完。門、長屋の南戸口、主郭へ上がる枝道から離す。
    yield 1; const rx = 10, rz = -62, ry = rt.world.heightAt(rx, rz);
    baseY = ry;
    for (const side of [-1, 1]) {
      yield 1; const px = rx + side * 1.3, bottom = rt.world.heightAt(px, rz) - .08;
      box(trim, px, (bottom + ry + 1.85) / 2, rz, .13, ry + 1.85 - bottom, .13);
      box(trim, px, bottom + .13, rz, .18, .18, .95);
      for (let i = 0; i < 3; i++) box(shutters, px, ry + 1.5 + i * .04, rz, .18, .025, .19);
    }
    box(trim, rx, ry + 1.55, rz, 2.9, .15, .15);
    const shaft = new THREE.CylinderGeometry(.024, .032, 1, 5);
    const bladeBase = new THREE.ConeGeometry(1, 1, 4), blade = bladeBase.toNonIndexed();
    yield 1; bladeBase.dispose();
    const lean = .16;
    for (let i = 0; i < 6; i++) {
      yield 1; const px = rx - 1 + i * .4, bottom = rt.world.heightAt(px, rz + .25);
      const length = 3.5 + (i % 3) * .12;
      const pole = shaft.clone(); pole.scale(1, length, 1); pole.rotateX(-lean);
      pole.translate(px, bottom + .06 + length * Math.cos(lean) / 2,
        rz + .25 - length * Math.sin(lean) / 2); wood.push(pole);
      // 小さな平たい穂先。別の材質を足さず、重し石と同じ灰色の結合へ入れる。
      const head = blade.clone(); head.scale(.065, .27, .022); head.rotateX(-lean);
      head.translate(px, bottom + .06 + (length + .135) * Math.cos(lean),
        rz + .25 - (length + .135) * Math.sin(lean)); stones.push(head);
    }
    yield 1; shaft.dispose(); blade.dispose();
  }
  unitBox.dispose();
  // 木部は既存の四材質へ結合。高画質の陣屋の土壁だけ一材質を共用する。
  for (const [bag, color] of [[wood, 0x6b5239], [roofs, 0x948777], [trim, 0x493727], [shutters, 0x59432f], [plaster, 0xb5a58a]]) {
    if (!bag.length) continue;
    for (const g of bag) if (!g.attributes.color) {
      const colors = new Float32Array(g.attributes.position.count * 3); colors.fill(1);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    const pieces = bag.map((g) => g.index ? g.toNonIndexed() : g);
    const geometry = mergeGeometries(pieces, false);
    const mesh = new THREE.Mesh(geometry, houseMaterial({ color, map: bag === plaster ? null : grain, vertexColors: true, side: THREE.DoubleSide }));
    // 束ねた小屋も視点の壁にする。戸口の空きは形のまま判定する。
    mesh.userData.camBlock = true;
    mesh.castShadow = mesh.receiveShadow = true; rt.scene.add(mesh);
    for (const g of pieces) if (!bag.includes(g)) g.dispose();
    for (const g of bag) g.dispose();
  }
  yield 1; if (stones.length) {
    const mesh = new THREE.Mesh(mergeGeometries(stones), houseMaterial({ color: 0x55524b }));
    mesh.castShadow = mesh.receiveShadow = true; rt.scene.add(mesh);
    for (const g of stones) g.dispose();
  }
  return rooms;
}

// 寺内町は同じ板葺き・土壁の町屋を束ねる。写真の配置を写さず、二街区だけ補う。
function templeTown(...a) { return drainSteps(templeTownK(...a)); }
function* templeTownK(rt) {
  const W = rt.world, batch = makeSimpleBatch();
  const detailed = true, fences = [];
  // 共通の静かな水面。堀底の地形は baseTerrain と kidoGround で掘ってある。
  // 北の台地と同じ比高だけ水面も上げ、堀を地中へ埋めない。
  for (const pts of TOWN_HORI) mizubori(rt, pts, { depth: 2.2, width: 6, y: 6.2 + northPlateauRise(KIDO.z) });
  for (const dz of [-61, -100]) {
    yield 1; const z = KIDO.z + dz;
    for (const [x, dd, ww] of [[72, -7, 7], [98, -7, 8], [100, 8, 12]])
      // 写真の町屋のように、黄土の壁と古板の長屋を混ぜる。板葺きの押さえ木は共通部品を使う。
      hut(W, x, z + dd, ww, 5, 0, { batch, ita: true, h: 2.5,
        boardRoof: detailed, wall: detailed ? (x === 72 ? 0xb0a084 : 0x80705a) : 0x88765d, minka: false });
    // 道沿いの板塀は囲いの入口だけ開ける。堀との間に土の通路を残す。
    const edges = [[66, z + 13, 82, z + 13], [90, z + 13, 106, z + 13],
      [66, z - 13, 106, z - 13]];
    // 屋敷の脇と隣家との境も囲う。橋から入る西側と、街区内の横道は開ける。
    if (detailed) edges.push([66, z - 13, 66, z - 2], [66, z + 2, 66, z + 13],
      [106, z - 13, 106, z + 13], [86, z - 13, 86, z - 2], [86, z + 2, 86, z + 13]);
    for (const seg of edges) {
      if (detailed) fences.push(seg);
      else {
        const fence = yield* castleBoardFenceK(W, seg, { batch, h: 1.7, samaStep: 2 });
        if (!fence.isBatchedPart) rt.scene.add(fence);
      }
      solidRect((seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2,
        Math.hypot(seg[2] - seg[0], seg[3] - seg[1]), .25,
        Math.atan2(-(seg[3] - seg[1]), seg[2] - seg[0]));
    }
  }
  yield 1; yield* finalizeSimpleBatchK(rt, batch);
  if (detailed) townBoardEnclosures(rt, fences);
  if (detailed) tennojiWorkYards(rt);
  if (detailed) townMoatStakes(rt);
  if (detailed) townServiceYards(rt);
  // 井楼の横木と屋根は共有済みの形。遠くは既存の粗い形へ切り替わる。
  for (const [x, dz, boarded, height, rot] of [[67, -47, false, 7.2, Math.PI / 2], [105, -114, true, 9.6, 0]])
    rt.scene.add(yagura(W, x, KIDO.z + dz, { height: detailed ? height : 8.8,
      rot: detailed ? rot : 0, boarded: false, logFrame: true, team: 1, mon: HONGAN_FLAG }));
  yield 1; for (const [x, dz] of [[68, -76], [104, -86]]) rt.scene.add(nobori(W, x, KIDO.z + dz, HONGAN_FLAG, 5));
  // 木橋で堂側と町、二つの街区をつなぐ。板床を実際の通れる床として登録。
  const pieces = [], supports = [], unit = new THREE.BoxGeometry(1, 1, 1);
  for (const [x, dz, w, d] of [[60, -61, 8, 2.8], [86, -81, 2.8, 8]]) {
    yield 1; const z = KIDO.z + dz, y = Math.max(W.heightAt(x - w / 2, z - d / 2), W.heightAt(x + w / 2, z + d / 2)) + .08;
    // 西の橋も進む向きに直交する短い板を桁へ渡す。高画質以外の床は従来どおり。
    const crossX = detailed && w > d, count = Math.ceil((crossX ? w : d) / .4);
    for (let i = 0; i < count; i++) {
      const g = unit.clone(); g.scale(crossX ? w / count - .012 : w, .16, crossX ? d : d / count - .012);
      g.translate(crossX ? x - w / 2 + (i + .5) * w / count : x, y - .08,
        crossX ? z : z - d / 2 + (i + .5) * d / count); pieces.push(g);
    }
    if (detailed) {
      // 清洲の門前の木橋のように、床板を橋桁と杭で受ける。橋の幅と通れる床は保つ。
      yield 1; const alongX = w > d, length = alongX ? w : d, width = alongX ? d : w;
      const box = (px, py, pz, bw, bh, bd) => {
        const g = unit.clone(); g.scale(bw, bh, bd); g.translate(px, py, pz); supports.push(g);
      };
      for (const side of [-1, 1]) {
        const cross = side * (width / 2 - .27);
        box(x + (alongX ? 0 : cross), y - .3, z + (alongX ? cross : 0),
          alongX ? length : .2, .28, alongX ? .2 : length);
      }
      for (const along of [-2, 2]) {
        const px = x + (alongX ? along : 0), pz = z + (alongX ? 0 : along);
        box(px, y - .5, pz, alongX ? .22 : width, .2, alongX ? width : .22);
        for (const side of [-1, 1]) {
          const cross = side * (width / 2 - .27);
          const sx = px + (alongX ? 0 : cross), sz = pz + (alongX ? cross : 0);
          const bottom = W.heightAt(sx, sz) - .2, top = y - .4;
          box(sx, (bottom + top) / 2, sz, .2, top - bottom, .2);
        }
      }
    }
    addDeck({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y, pad: 0, name: '寺内町の木橋' });
  }
  yield 1; const bridge = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshLambertMaterial({ color: 0x726049 }));
  bridge.castShadow = bridge.receiveShadow = true; rt.scene.add(bridge);
  if (supports.length) {
    const mesh = new THREE.Mesh(mergeGeometries(supports), bridge.material);
    mesh.castShadow = mesh.receiveShadow = true; rt.scene.add(mesh);
    for (const g of supports) g.dispose();
  }
  unit.dispose(); for (const g of pieces) g.dispose();
}

// 清洲の屋敷内のように、主屋と別の小屋・井戸を庭の端へ寄せる。位置と寸法は推定。
function townServiceYards(rt) {
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const dz of [-61, -100]) {
    const x = 90, z = KIDO.z + dz, y = rt.world.heightAt(x, z);
    const lod = new THREE.LOD(); lod.position.set(x, y, z);
    for (const coarse of [false, true]) {
      const pieces = [];
      const box = (px, py, pz, w, h, d, tint, rx = 0) => {
        const g = unit.clone(); g.scale(w, h, d); g.rotateX(rx); g.translate(px, py, pz);
        const p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color(tint);
        for (let i = 0; i < p.count; i++) {
          const k = .66 + .34 * Math.min(1, Math.max(0, (p.getY(i) - py + h / 2) / .5));
          colors[i * 3] = c.r * k; colors[i * 3 + 1] = c.g * k; colors[i * 3 + 2] = c.b * k;
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); pieces.push(g);
      };
      // 二間足らずの納屋。横道と主屋の戸口は空け、南面の戸だけ少し開ける。
      const sy = rt.world.heightAt(x, z - 9) - y;
      for (const side of [-1, 1]) {
        box(side * 1.3, sy + .85, -9, .1, 1.7, 2, 0x73624e);
        box(side * .9, sy + .85, -8, .8, 1.7, .1, 0x80705a);
        box(0, sy + 1.87, -9 + side * .68, 3.2, .09, 1.55, 0x817968, side * .32);
      }
      box(0, sy + .85, -10, 2.6, 1.7, .1, 0x73624e);
      box(0, sy + 1.58, -8, 1, .24, .1, 0x665542);
      box(0, sy + 2.12, -9, 3.3, .13, .17, 0x514637);
      if (!coarse) {
        box(.25, sy + .74, -8.06, .44, 1.46, .07, 0x5d5141);
        // 妻の三角も短い縦板で塞ぎ、屋根だけが壁から浮く隙間を残さない。
        for (let i = 0; i < 7; i++) {
          const zz = -1 + (i + .5) * 2 / 7, h = .4 * (1 - Math.abs(zz));
          for (const side of [-1, 1])
            box(side * 1.3, sy + 1.7 + h / 2, -9 + zz, .1, h, 2 / 7, 0x73624e);
        }
        for (let i = 0; i < 9; i++) for (const side of [-1, 1])
          box(-1.44 + i * .36, sy + 1.94, -9 + side * .68, .035, .04, 1.55, 0x574e40, side * .32);
      }
      // 井筒は四枚の厚板を組む。開いた口の下には暗い内側を残す。
      const wy = rt.world.heightAt(x + 1, z + 6.5) - y;
      for (const side of [-1, 1]) {
        box(1 + side * .53, wy + .36, 6.5, .12, .72, 1.18, 0x817461);
        box(1, wy + .36, 6.5 + side * .53, 1.18, .72, .12, 0x817461);
        box(1 + side * .54, wy + .75, 6.5, .2, .12, 1.35, 0x968772);
        box(1, wy + .75, 6.5 + side * .54, 1.35, .12, .2, 0x968772);
      }
      box(1, wy + .025, 6.5, .94, .04, .94, 0x39382f);
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
      mesh.castShadow = !coarse; mesh.receiveShadow = true; mesh.userData.camBlock = true;
      lod.addLevel(mesh, coarse ? 65 : 0);
      for (const g of pieces) g.dispose();
    }
    solidRect(x, z - 9, 2.6, 2, 0);
    solidRect(x + 1, z + 6.5, 1.25, 1.25, 0);
    rt.scene.add(lod);
  }
  unit.dispose();
}

// 水堀の外岸には低い乱杭と横木。岡崎の参照のように、屋敷の板塀とは別の囲いにする。
// 町と城戸口の間の橋は八メートル開ける。細かな並びは復元上の補い。
function townMoatStakes(rt) {
  const lod = new THREE.LOD(); lod.position.set(86, 0, KIDO.z - 81);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const stake = new THREE.CylinderGeometry(.055, .075, 1, 5);
  const tip = new THREE.ConeGeometry(.055, .18, 5);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const segments = [[56, -42, 56, -57], [56, -65, 56, -120],
    [56, -120, 60, -124], [60, -124, 112, -124], [112, -124, 116, -120],
    [116, -120, 116, -42], [116, -42, 112, -38], [112, -38, 60, -38], [60, -38, 56, -42]];
  for (const coarse of [false, true]) {
    const pieces = [];
    const paint = (g, tint, ground) => {
      const color = new THREE.Color(tint), p = g.attributes.position, colors = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const k = .57 + .43 * Math.min(1, Math.max(0, (p.getY(i) - ground) / .65));
        colors[i * 3] = color.r * k; colors[i * 3 + 1] = color.g * k; colors[i * 3 + 2] = color.b * k;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); pieces.push(g);
    };
    for (const [ax, az, bx, bz] of segments) {
      // 岡崎の堀端のように、近くは人が抜けられない間隔の乱杭。遠くは従来の粗い輪郭。
      const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / (coarse ? 3 : .38));
      if (!coarse) solidRect((ax + bx) / 2, KIDO.z + (az + bz) / 2, len, .16,
        Math.atan2(-(bz - az), bx - ax));
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, x = ax + (bx - ax) * t, z = KIDO.z + az + (bz - az) * t;
        const y = rt.world.heightAt(x, z), h = coarse ? 1.25 + (i % 5) * .06
          : 1.18 + ((i * 7 + Math.abs(ax)) % 11) * .035;
        const tilt = coarse ? 0 : ((i % 3) - 1) * .035;
        const g = stake.clone(); g.scale(1, h + .16, 1);
        g.rotateZ(tilt);
        g.translate(x - lod.position.x, y + (h - .16) / 2, z - lod.position.z);
        paint(g, i % 3 ? 0x7d705a : 0x94826a, y);
        if (!coarse) {
          const g = tip.clone(); g.translate(0, (h + .16) / 2 + .09, 0); g.rotateZ(tilt);
          g.translate(x - lod.position.x, y + (h - .16) / 2, z - lod.position.z);
          paint(g, 0x9a886b, y);
        }
      }
      // 横木も斜面の地面に合わせて短く分ける。土橋の開口をまたがない。
      const rails = Math.ceil(len / 3);
      for (let i = 0; i < rails; i++) {
        const t0 = i / rails, t1 = (i + 1) / rails;
        const x0 = ax + (bx - ax) * t0, z0 = KIDO.z + az + (bz - az) * t0;
        const x1 = ax + (bx - ax) * t1, z1 = KIDO.z + az + (bz - az) * t1;
        const y0 = rt.world.heightAt(x0, z0), y1 = rt.world.heightAt(x1, z1);
        const span = len / rails;
        for (const h of [.38, .92]) {
          const g = unit.clone(); g.scale(Math.hypot(span, y1 - y0), .075, .08);
          g.rotateZ(Math.atan2(y1 - y0, span)); g.rotateY(Math.atan2(-(bz - az), bx - ax));
          g.translate((x0 + x1) / 2 - lod.position.x, (y0 + y1) / 2 + h, (z0 + z1) / 2 - lod.position.z);
          paint(g, 0x645842, (y0 + y1) / 2);
        }
      }
    }
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.castShadow = !coarse; mesh.receiveShadow = true;
    lod.addLevel(mesh, coarse ? 80 : 0);
    for (const g of pieces) g.dispose();
  }
  unit.dispose(); stake.dispose(); tip.dispose(); rt.scene.add(lod);
}

// 写真の作事小屋を参考にした材木置場。二街区の空いた庭に置き、橋・横道・戦列を空ける。
// 寸法と配置は推定。高画質だけで呼び、近くの板と丸太は結合、遠くは棚と屋根の輪郭に戻す。
function tennojiWorkYards(rt) {
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const log = new THREE.CylinderGeometry(.1, .12, 1, 5); log.rotateZ(Math.PI / 2);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const dz of [-54, -93]) {
    const x = 74, z = KIDO.z + dz, y = rt.world.heightAt(x, z), lod = new THREE.LOD();
    lod.position.set(x, y, z);
    for (const coarse of [false, true]) {
      const pieces = [];
      const paint = (g, tint) => {
        const c = new THREE.Color(tint), p = g.attributes.position, colors = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const k = .72 + .28 * Math.min(1, Math.max(0, p.getY(i) / .65));
          colors[i * 3] = c.r * k; colors[i * 3 + 1] = c.g * k; colors[i * 3 + 2] = c.b * k;
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); pieces.push(g);
      };
      const box = (px, py, pz, w, h, d, tint, rz = 0) => {
        const g = unit.clone(); g.scale(w, h, d); if (rz) g.rotateZ(rz);
        g.translate(px, py, pz); paint(g, tint);
      };
      // 壁のない低い切妻。柱は庭の高さへ個別に下ろし、軒桁と棟木で支える。
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const bottom = rt.world.heightAt(x + sx * 2, z + sz * 1.3) - y - .12;
        box(sx * 2, (2.25 + bottom) / 2, sz * 1.3, .15, 2.25 - bottom, .15, 0x665441);
      }
      for (const side of [-1, 1]) {
        box(side * 2, 2.22, 0, .18, .16, 3.2, 0x514333);
        box(0, 2.28, side * 1.3, 4.4, .17, .16, 0x514333);
        const n = coarse ? 1 : 9;
        for (let i = 0; i < n; i++) box(side * 1.16, 2.6, -1.65 + (i + .5) * 3.3 / n,
          2.5, .065, 3.3 / n - (coarse ? 0 : .012),
          coarse ? 0x887760 : [0x887760, 0x978267, 0x776b59][i % 3], -side * .3);
        if (!coarse) box(side * 1.15, 2.7, 0, .09, .1, 3.4, 0x594a37);
      }
      box(0, 2.96, 0, .2, .16, 3.5, 0x594a37);
      // 地面に直置きせず、枕木の上へ積む。切り口を淡くし、丸太の側面と分ける。
      for (const sx of [-1, 1]) box(sx * 1.15, .13, -.25, .18, .2, 1.55, 0x514333);
      if (coarse) box(0, .55, -.25, 3.3, .7, 1.4, 0x927957);
      else {
        for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
          const px = (i % 2) * .05, py = .32 + row * .19, pz = -.8 + i * .24 + row * .12;
          const g = log.clone(); g.scale(3.3 - row * .15, 1, 1); g.translate(px, py, pz); paint(g, 0x8d7556);
          for (const side of [-1, 1]) box(px + side * (3.3 - row * .15) / 2, py, pz,
            .012, .13, .13, 0xb29b75);
        }
        // 奥の棚には替え板。小屋の口と左右は囲わない。
        for (const side of [-1, 1]) box(side * 1.5, .58, -1.12, .12, 1.12, .12, 0x665441);
        for (let i = 0; i < 4; i++) box((i % 2) * .08, 1.02 + i * .075, -1.12,
          3.5, .055, .4, i % 2 ? 0x9b886b : 0x7e6c53);
      }
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
      mesh.castShadow = !coarse; mesh.receiveShadow = true; lod.addLevel(mesh, coarse ? 65 : 0);
      for (const g of pieces) g.dispose();
    }
    rt.scene.add(lod);
    solidRect(x, z - .25, 3.5, 1.55, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solidCircle(x + sx * 2, z + sz * 1.3, .15);
  }
  unit.dispose(); log.dispose();
}

// 寺内町の屋敷境は狭間のない古板。細い縦板と内側の横桟をまとめ、遠くは一枚に戻す。
function townBoardEnclosures(rt, segments) {
  const lod = new THREE.LOD(), unit = new THREE.BoxGeometry(1, 1, 1);
  // 遠近の切り替えは町の中心から測る。城戸口は原点から二・五キロ離れている。
  lod.position.set(86, 0, KIDO.z - 81);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const coarse of [false, true]) {
    const pieces = [];
    for (const [ax, az, bx, bz] of segments) {
      const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
      const rot = Math.atan2(-tz, tx), n = Math.ceil(len / (coarse ? 2 : .32));
      const box = (t, y, offset, w, h, d, tint) => {
        const x = ax + tx * t - tz * offset, z = az + tz * t + tx * offset;
        const g = unit.clone(); g.scale(w, h, d); g.rotateY(rot);
        const ground = rt.world.heightAt(x, z);
        g.translate(x - lod.position.x, ground + y, z - lod.position.z);
        const p = g.attributes.position, colors = new Float32Array(p.count * 3), color = new THREE.Color(tint);
        for (let j = 0; j < p.count; j++) {
          const mud = .68 + .32 * Math.min(1, Math.max(0, (p.getY(j) - ground) / .55));
          colors[j * 3] = color.r * mud; colors[j * 3 + 1] = color.g * mud; colors[j * 3 + 2] = color.b * mud;
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); pieces.push(g);
      };
      for (let i = 0; i < n; i++) {
        const h = coarse ? 1.65 : 1.6 + (i % 4) * .035;
        box((i + .5) * len / n, h / 2, 0, len / n - (coarse ? 0 : .012), h, .07,
          coarse ? 0x786b59 : [0x786b59, 0x80725f, 0x716454, 0x8b7960][i % 4]);
      }
      if (!coarse) {
        for (const y of [.42, 1.22]) box(len / 2, y, .09, len, .1, .12, 0x554938);
        const posts = Math.ceil(len / 2);
        for (let i = 0; i <= posts; i++) box(i * len / posts, .88, .1, .13, 1.85, .15, 0x62523e);
      }
    }
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.castShadow = !coarse; mesh.receiveShadow = true; mesh.userData.camBlock = true;
    lod.addLevel(mesh, coarse ? 75 : 0);
    for (const g of pieces) g.dispose();
  }
  unit.dispose(); rt.scene.add(lod);
}

// この戦の門も視点の当たりにする。門板を網目に抜かず、共通の視点の寄せで避ける。
// 11/2 史実：天正四年の付城の門に瓦の櫓を載せない（瓦の城は同じ年の安土から）。手作りの板葺の渡櫓に戻す。
const KIT_TOP = false;
function fortGate(world, x, z, w, watch = false, closed = false) {
  // 主郭の門は扉を脇の柱ぞいまで開け放つ（持ち場の視点が門の下を通る時、半開きの扉の裏板が画面の半分を塞いでいた。10/30）
  const gate = kabukimon(world, x, z, w, 0, { roof: !watch, openFlat: !watch, doors: !closed });
  // 面の検査を待つ間も、梁・開いた扉の中へ視点を入れない。
  // 通路全体を箱で塞がず、上階・柱・冠木・左右の扉を別々に扱う。支度時だけ作る。
  const volumes = [], baseY = world.heightAt(x, z);
  const volume = (px, pz, angle, min, max) => {
    const inverse = new THREE.Matrix4().makeRotationY(angle);
    inverse.setPosition(px, baseY, pz); inverse.invert();
    volumes.push({ inverse, box: new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max)) });
  };
  if (watch) volume(x, z, 0, [-w / 2 - 1.3, 3.2, -2.95], [w / 2 + 1.3, 6.4, 1.95]);
  // 主郭の低い門にも屋根がある。面の検査の順番待ちでも、軒や棟を突き抜けない。
  // 冠木門の反りに合わせて分け、屋根の下の空間は視点が通れるままにする。
  else {
    const half = w / 2 + 1.4, depth = 1.45;
    const roofY = t => 3.62 + .88 * (.5 * t + .5 * t * t);
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const t0 = i / 6, t1 = (i + 1) / 6;
      const z0 = side * depth * (1 - t0), z1 = side * depth * (1 - t1);
      volume(x, z, 0, [-half, roofY(t0) - .16, Math.min(z0, z1) - .12],
        [half, roofY(t1) + .12, Math.max(z0, z1) + .12]);
    }
    volume(x, z, 0, [-half, 4.45, -.25], [half, 4.83, .25]);
  }
  volume(x, z, 0, [-w / 2 - .95, 3.05, -.25], [w / 2 + .95, 3.52, .25]);
  for (const side of [-1, 1]) {
    const px = x + side * (w / 2 + .17);
    for (const back of [false, true]) {
      const pz = z - (back ? 1.6 : 0), radius = back ? .17 : .23;
      const foot = world.heightAt(px, pz) - baseY;
      volume(px, pz, 0, [-radius, foot - .12, -radius], [radius, back ? 2.6 : 3.45, radius]);
    }
  }
  for (const side of [-1, 1]) volume(x + side * (w / 2 - .02), z - .1,
    side < 0 ? (watch ? 1.15 : Math.PI / 2) : Math.PI - (watch ? 1.15 : Math.PI / 2), [-.12, -.05, -.28], [w / 2 + .07, 3.15, .22]);
  if (closed) {
    // 南門は籠城中は閉じる。後詰へ呼応する下知で閂を外す。
    const doors = tobira(world, x, z, w);
    doors.position.sub(gate.position); gate.add(doors);
    const solid = solidRect(x, z, w, .32);
    volume(x, z, 0, [-w / 2, -.1, -.32], [w / 2, 3.15, .25]);
    const shut = volumes[volumes.length - 1];
    gate.userData.openGate = () => {
      doors.userData.open();
      // 開けた扉は柱ぞいに収め、既存の視点の当たりに合わせる。
      doors.userData.leaves.forEach((leaf, i) => { leaf.rotation.y = (i ? -1 : 1) * Math.PI / 2; });
      if (!shut.disabled) world._fortRoadRevision = (world._fortRoadRevision || 0) + 1;
      solid.yTop = -Infinity; shut.disabled = true;
    };
    // 原田勢を入れた後に閉め直す（tennoji/harada.js）
    const yTop0 = solid.yTop;
    gate.userData.closeGate = () => {
      doors.userData.close();
      if (shut.disabled) world._fortRoadRevision = (world._fortRoadRevision || 0) + 1;
      solid.yTop = yTop0; shut.disabled = false;
    };
  }
  const previousBlock = world.cameraBlockFraction;
  const ray = new THREE.Ray(), end = new THREE.Vector3(), contact = new THREE.Vector3();
  // 門全体の範囲は一度だけ求める。遠い城戸口などは部品ごとの座標変換を省く。
  const bounds = new THREE.Box3(), transform = new THREE.Matrix4(), partBounds = new THREE.Box3();
  for (const v of volumes) {
    transform.copy(v.inverse).invert();
    bounds.union(partBounds.copy(v.box).applyMatrix4(transform));
  }
  world.cameraBlockFraction = function (from, to) {
    let nearest = previousBlock?.call(this, from, to) ?? null;
    if (Math.max(from.x, to.x) < bounds.min.x || Math.min(from.x, to.x) > bounds.max.x ||
        Math.max(from.y, to.y) < bounds.min.y || Math.min(from.y, to.y) > bounds.max.y ||
        Math.max(from.z, to.z) < bounds.min.z || Math.min(from.z, to.z) > bounds.max.z) return nearest;
    for (const v of volumes) {
      if (v.disabled) continue;
      ray.origin.copy(from).applyMatrix4(v.inverse);
      end.copy(to).applyMatrix4(v.inverse);
      ray.direction.copy(end).sub(ray.origin);
      const length = ray.direction.length();
      if (length < .0001) continue;
      ray.direction.multiplyScalar(1 / length);
      const hit = v.box.containsPoint(ray.origin) ? 0
        : ray.intersectBox(v.box, contact) ? ray.origin.distanceTo(contact) / length : null;
      if (hit !== null && hit <= 1 && (nearest === null || hit < nearest)) nearest = hit;
    }
    return nearest;
  };
  if (watch) {
    // 板囲いの小さな渡櫓。柱と開いた扉は既存の門を使い、門下の通路幅を保つ。
    const lod = new THREE.LOD(), unit = new THREE.BoxGeometry(1, 1, 1);
    const detailed = true;
    const mat = new THREE.MeshLambertMaterial({ color: detailed ? 0xffffff : 0x75624d,
      vertexColors: detailed, side: detailed ? THREE.DoubleSide : THREE.FrontSide });
    for (const coarse of [false, true]) {
      const pieces = [];
      const paint = (g, tint) => {
        if (detailed) {
          const color = new THREE.Color(tint), colors = new Float32Array(g.attributes.position.count * 3);
          for (let i = 0; i < colors.length; i += 3) {
            colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b;
          }
          g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        }
        pieces.push(g);
      };
      const box = (px, py, pz, bw, bh, bd, rx = 0, tint = 0x75624d) => {
        const g = unit.clone(); g.scale(bw, bh, bd); g.rotateX(rx); g.translate(px, py, pz); paint(g, tint);
      };
      box(0, 3.55, -.5, w + .8, .22, 2.7);
      if (detailed && !coarse) {
        // 写真の櫓門は太い桁と腕木で上階を受ける。門下の高さと柱間はそのまま。
        for (const side of [-1, 1]) {
          box(0, 3.36, -.5 + side * 1.05, w + 1.1, .24, .22, 0, 0x514333);
          box(side * (w / 2 + .17), 3.45, -.5, .22, .2, 3.05, 0, 0x594b3b);
        }
      }
      if (detailed) {
        // 上階だけの浮いた箱にせず、右脇の踊り場へ架けた梯子でつなぐ。
        // 推定の上り口。門柱の外へ寄せ、門下の通路と既存の床は変えない。
        const lx = w / 2 + .85, bottom = world.heightAt(x + lx, z - 3.5) - world.heightAt(x, z);
        const rise = 3.66 - bottom, run = 3, tilt = Math.atan2(run, rise);
        box(lx - .2, 3.55, -.5, 1.3, .22, 1.05, 0, 0x655642);
        for (const zz of [-.9, -.1]) {
          const foot = world.heightAt(x + lx + .4, z + zz) - world.heightAt(x, z) - .12;
          box(lx + .4, (foot + 3.44) / 2, zz, .14, 3.44 - foot, .14, 0, 0x62523f);
        }
        for (const side of [-1, 1])
          box(lx + side * .36, (bottom + 3.66) / 2, -2, .09, Math.hypot(rise, run) + .25, .1, tilt, 0x73644f);
        const steps = coarse ? 5 : Math.ceil(Math.hypot(rise, run) / .38);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          box(lx, bottom + rise * t, -3.5 + run * t, .8, .07, .12, 0, 0x96836a);
        }
        // 踊り場の外側だけ手摺。梯子の先と上階への戸口は塞がない。
        for (const zz of [-.95, -.05]) box(lx + .4, 4.04, zz, .09, .9, .09, 0, 0x62523f);
        box(lx + .4, 4.48, -.5, .12, .1, 1.05, 0, 0x62523f);
      }
      // 上階の壁・屋根は城の部品の渡櫓（下見板・狭間・瓦の一枚ずつ・軒の垂木）。箱を並べた一色の板と瓦の帯に見えた（10/31 採点 近道1）。
      if (!KIT_TOP) for (const side of [-1, 1]) {
        if (detailed && side > 0) {
          for (const sd of [-1, 1]) box(side * (w / 2 + .17), 4.4, -.5 + sd * .84, .24, 2.1, .72);
          box(side * (w / 2 + .17), 5.32, -.5, .24, .26, .96);
        } else box(side * (w / 2 + .17), 4.4, -.5, .24, 2.1, 2.4);
        const count = Math.max(3, Math.round(w / 1.4)), step = (w + .5) / count;
        for (let i = 0; i < count; i++) {
          const px = -(w + .5) / 2 + (i + .5) * step, pz = -.5 + side * 1.2;
          if (coarse) box(px, 4.5, pz, step, 1.7, .1);
          else {
            box(px, 4.05, pz, step, .8, .1); box(px, 5.05, pz, step, .65, .1);
            for (const sd of [-1, 1]) box(px + sd * (step + .2) / 4, 4.58, pz, (step - .2) / 2, .25, .1);
          }
        }
        if (detailed) {
          if (!coarse) {
            // 一枚の壁に見えた面へ縦板の目地と胴縁。狭間の開口には重ねない。
            for (let px = -(w + .5) / 2 + .27; px < (w + .5) / 2; px += .27) {
              for (const [py, ph] of [[4.05, .8], [5.05, .65]]) {
                const seam = new THREE.PlaneGeometry(.012, ph);
                seam.translate(px, py, -.5 + side * 1.257);
                const plain = seam.toNonIndexed(); seam.dispose(); paint(plain, 0x4f4639);
              }
            }
            for (const py of [3.72, 4.38, 4.76, 5.34])
              box(0, py, -.5 + side * 1.28, w + .6, .1, .12, 0, 0x594b3b);
          }
          // 渡櫓の妻を板で塞ぎ、柱の上に屋根だけが浮く隙間をなくす。
          const shape = new THREE.Shape([new THREE.Vector2(-1.3, 5.4),
            new THREE.Vector2(1.3, 5.4), new THREE.Vector2(0, 5.95)]);
          const g = new THREE.ShapeGeometry(shape);
          g.rotateY(side * Math.PI / 2); g.translate(side * (w / 2 + .3), 0, -.5);
          paint(g.toNonIndexed(), 0x6b5842); g.dispose();
          if (!coarse) {
            box(side * (w / 2 + .32), 5.59, -.5, .13, .6, .13);
            box(side * (w / 2 + .32), 5.4, -.5, .13, .12, 2.65);
          }
          // 板葺きの屋根（11/2 史実：数日で築く付城。瓦は使わない）。軒を壁から一・二メートル張り出す（10/29 差の表）。
          // 板の面は色むらの帯、九十センチごとの押縁、軒先に鼻隠しの板、軒の下に垂木を並べる。
          const RW = w + 2.4, n = coarse ? 1 : Math.ceil(RW / .56), step = RW / n;
          for (let i = 0; i < n; i++) box(-RW / 2 + (i + .5) * step,
            5.49 + (coarse ? 0 : i % 3 * .006), -.5 + side * 1.18,
            step - (coarse ? 0 : .006), .12, 2.6, side * .4,
            coarse ? 0x66563f : [0x6a5a45, 0x5f513f, 0x726149][i % 3]);
          if (!coarse) {
            for (let px = -RW / 2 + .3; px < RW / 2; px += .9)
              box(px, 5.56, -.5 + side * 1.18, .09, .07, 2.62, side * .4, 0x4a3d2e);
            box(0, 4.97, -.5 + side * 2.38, RW + .1, .15, .17, 0, 0x4f4232);
            for (let px = -RW / 2 + .15; px < RW / 2; px += .3)
              box(px, 5.13, -.5 + side * 1.78, .07, .08, 1.15, side * .4, 0x3b3128);
          }
        } else box(0, 5.49, -.5 + side * 1.18, w + 2.4, .12, 2.6, side * .4);
      }
      // 棟：板の棟覆い（鬼瓦は置かない）。
      if (!KIT_TOP) box(0, 6.06, -.5, w + 2.5, .22, .42, 0, 0x55473a);
      // 妻壁と箱の頂点形式をそろえ、材質を増やさず一つの面にまとめる。
      const mergedPieces = detailed ? pieces.map(g => g.index ? g.toNonIndexed() : g) : pieces;
      const mesh = new THREE.Mesh(mergeGeometries(mergedPieces), mat);
      mesh.castShadow = !coarse; mesh.receiveShadow = true;
      lod.addLevel(mesh, coarse ? 85 : 0);
      for (const g of pieces) g.dispose();
      if (detailed) for (let i = 0; i < pieces.length; i++) if (mergedPieces[i] !== pieces[i]) mergedPieces[i].dispose();
    }
    unit.dispose(); gate.add(lod);
    // 主郭の門の上の黒い多聞は付城に重く、持ち場の正面を黒い箱でふさいだ（11/2）。屋根付きの冠木門だけにする
    if (KIT_TOP && watch) castlePart(world, 'tamon', { x, z: z - .5, rot: 0, y: baseY + 3.66, len: w + 1.2, d: 2.7, h: 2.1 }, { era: 'early' });
  }
  const materials = new Map();
  const solid = (base) => {
    if (!materials.has(base)) {
      const mat = base.clone(); mat.userData.camNearSolid = true;
      materials.set(base, mat);
    }
    return materials.get(base);
  };
  gate.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.userData.camBlock = true;
    obj.material = Array.isArray(obj.material) ? obj.material.map(solid) : solid(obj.material);
  });
  return gate;
}

// 外曲輪の土塁の法（柵の内と外の斜面）に夏草の株。庭は踏み固めた土のまま、土塁だけ草に覆わせる。
// 細い葉を束ねた一つの形を InstancedMesh で並べる（描くのは一回・作るのは一度だけ）。門の口は空ける。
function fortBankGrass(rt) {
  const W = rt.world, blades = [];
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4, lean = .18 + (k % 3) * .1, h = .55 + (k % 2) * .25, w = .07;
    const g = new THREE.BufferGeometry();
    const ca = Math.cos(a), sa = Math.sin(a);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w * sa, 0, w * ca, w * sa, 0, -w * ca, ca * lean, h, sa * lean], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([.32, .36, .18, .32, .36, .18, .78, .84, .5], 3));
    blades.push(g);
  }
  const geo = mergeGeometries(blades);
  for (const g of blades) g.dispose();
  // 法線は上向きにそろえ、横からの日でも葉の面が黒く抜けないように。
  const nrm = new Float32Array(geo.attributes.position.count * 3); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const N = 1500, mesh = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const tints = [0x6f8a3c, 0x7e9a4c, 0x8a9a52, 0x9a9558, 0x5f7a36];
  let seed = 9173; const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // 外曲輪の土塁に900株、主郭の土塁（持ち場の左右に見える柵の根）に600株。門の口は空ける。
  let n = 0;
  for (const [P, G, cx, cz, NP] of [[SOTO_POLY, T_GATE, 0, -66.5, 900], [HON_POLY, T_HONGATE, -1, -77, 600]]) {
  let per = 0;
  for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length]; per += Math.hypot(bx - ax, bz - az); }
  for (let i = 0, n0 = n; i < P.length && n - n0 < NP; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], len = Math.hypot(bx - ax, bz - az);
    let nx = -(bz - az) / len, nz = (bx - ax) / len;
    if (nx * (cx - ax) + nz * (cz - az) < 0) { nx = -nx; nz = -nz; }   // 内向き
    const cnt = Math.round(NP * len / per);
    for (let k = 0; k < cnt && n < N; k++) {
      const t = r(), inward = r() < .62 ? .4 + r() * 2.8 : -(.5 + r() * 2.2);
      const x = ax + (bx - ax) * t + nx * inward, z = az + (bz - az) * t + nz * inward;
      if (Math.abs(x - G.x) < 4.2 && z > G.z - 7 && z < G.z + 6) continue;   // 門の口
      const sc = .85 + r() * .9;
      q.setFromAxisAngle(up, r() * 6.28);
      m.compose(p.set(x, W.heightAt(x, z) - .04, z), q, s.set(sc, sc * (.8 + r() * .5), sc));
      mesh.setMatrixAt(n, m); mesh.setColorAt(n, c.setHex(tints[Math.floor(r() * tints.length)])); n++;
    }
  }
  }
  mesh.count = n;
  mesh.castShadow = false; mesh.receiveShadow = true;
  rt.scene.add(mesh);
  W.viewCull([mesh], 0, 60);   // 画面に入る株だけ描く
}

// 鉄砲の硝煙（天王寺・雑賀で使う。kaito 10/29 で戻してよくなった）。共通の硝煙は止めてあるので、戦の側で軽く描く。
// 一つの板の束（描くのは一回）に、上限 cap の綿を使い回す。筒先から前へ吹き出し、風に流れて広がって薄れる。
let SMOKE_PUFF_TEX = null;
export function makeGunSmoke(rt, cap = 64, rise = 1, tint = 0xd6d8d6, wind = [.35, .12], clearNear = false) {
  if (!SMOKE_PUFF_TEX) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const ctx = cv.getContext('2d');
    for (const [x, y, r, a] of [[32, 34, 27, .85], [23, 30, 16, .55], [42, 28, 15, .55], [33, 41, 14, .5]]) {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64);
    }
    SMOKE_PUFF_TEX = new THREE.CanvasTexture(cv);
  }
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  aP.setUsage(THREE.DynamicDrawUsage); aS.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aS', aS); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: SMOKE_PUFF_TEX }, col: { value: new THREE.Color(tint) }, clearNear: { value: clearNear ? 1 : 0 } }]),
    transparent: true, depthWrite: false, fog: true,
    vertexShader: `attribute vec3 aP; attribute vec3 aS; uniform float clearNear; varying vec2 vUv; varying float vA;
#include <fog_pars_vertex>
void main(){ vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(aP, 1.0); float c = cos(aS.y), s = sin(aS.y); vec2 q = position.xy * aS.x;
  vA = aS.z * smoothstep(0.5, 2.5, -mvPosition.z);
  // 大きく広がった煙が視点に重なり、近くの兵を白い影にしない。
  // 煙の大きさに合わせて手前だけ薄め、遠くの射撃の煙は残す。
  vA *= mix(1.0, smoothstep(aS.x * 0.75, aS.x * 1.5 + 2.5, length(mvPosition.xyz)), clearNear);
  mvPosition.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; varying vec2 vUv; varying float vA;
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, vUv);
  // 絵の補間で縁に色が残っても、四角い板の外周は描かない。
  float edge = 1.0 - smoothstep(0.38, 0.5, length(vUv - 0.5));
  gl_FragColor = vec4(col, t.a * vA * edge);
  if (gl_FragColor.a < 0.004) discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = '鉄砲の硝煙';
  rt.scene.add(mesh);
  const P = Array.from({ length: cap }, () => ({ t: 1, life: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0, s0: 0, s1: 0, r: 0 }));
  let next = 0;
  const api = {
    // 筒先の前に綿をいくつか。fx, fz は撃つ向き（長さ1）
    emit(x, y, z, fx, fz, count = 3) {
      for (let k = 0; k < count; k++) {
        const p = P[next]; next = (next + 1) % cap;
        const burst = 1.2 + k * 1.6;
        p.x = x + fx * k * .6; p.y = y + Math.random() * .3; p.z = z + fz * k * .6;
        p.vx = fx * burst + (Math.random() - .5) * .5; p.vz = fz * burst + (Math.random() - .5) * .5;
        p.t = 0; p.life = 7 + Math.random() * 4; p.s0 = .6 + k * .3; p.s1 = 4.4 + Math.random() * 2 + k * 1.1; p.r = Math.random() * 6.28;
      }
    },
    update(dt) {
      const fc = rt.scene.fog && rt.scene.fog.color;
      const amb = fc ? Math.max(.25, Math.min(1, (fc.r * .3 + fc.g * .59 + fc.b * .11) * 1.4)) : 1;
      mat.uniforms.col.value.setHex(tint).multiplyScalar(amb);
      let n = 0;
      for (const p of P) {
        if (p.t >= p.life) continue;
        p.t += dt; const u = Math.min(1, p.t / p.life), slow = Math.exp(-p.t * 1.6);
        p.x += (p.vx * slow + wind[0]) * dt; p.z += (p.vz * slow + wind[1]) * dt; p.y += .22 * rise * dt;
        aP.setXYZ(n, p.x, p.y + (.4 + u * 1.6) * rise, p.z);
        aS.setXYZ(n, p.s0 + (p.s1 - p.s0) * Math.sqrt(u), p.r + p.t * .05, .95 * (1 - u * u) * Math.min(1, p.t * 6));
        n++;
      }
      g.instanceCount = n;
      if (n) { aP.needsUpdate = true; aS.needsUpdate = true; }
    },
  };
  // 本当に撃った筒先からも吹かせる（共通の硝煙は止めてあり、筒先の火だけが残る）。この戦の軍勢だけを包む。
  const army = rt.army, shot = army && army.smoke;
  if (shot) army.smoke = function (x, y, z, fx, fz, amt = 1) {
    if (amt >= .5) api.emit(x, y, z, fx, fz, 2);
    return shot.call(this, x, y, z, fx, fz, amt);
  };
  return api;
}

// 囲まれた砦の門の内と外（持ち場から西の柵ぞいを見た画面に入る所）。門の内は柵に立て掛けた梯子と竹束、
// 柵の外は本願寺方の竹束の陰の鉄砲の寄せ手と、その硝煙。作るのは一度だけ。門の通り道（x ±5）は空ける。
// 門の口の東（x 6〜12）にも寄せ手の一組を置き、門の内から開いた扉越しに竹束と硝煙が見えるようにする（10/29：25秒の画面に煙と寄せ手が無かった）。
function fortSiegeView(rt) {
  const W = rt.world, h = (x, z) => W.heightAt(x, z);
  // 竹束の裏へ視点が回っても、板状の背面で主人公を隠さない。
  // 遠近の形を持つ束も、実際に描く面を視点の当たりに使う。
  const bundle = (x, z, rot, options) => {
    const object = takataba(W, x, z, rot, options);
    object.traverse(part => { if (part.isMesh) part.userData.camBlock = true; });
    rt.scene.add(object);
  };
  // 門の内：柵へ立て掛けた梯子（柵を越える寄せ手を突き落とす備え）と、寝かせた予備の梯子
  for (const [fx, fz, tx, tz, dy] of [[-3.6, -46.3, -3.4, -43.7, 2.7], [-7.4, -46.6, -7.9, -43.8, 2.8], [-10.8, -46.2, -11.2, -44.1, 2.5], [-5.6, -48.6, -9.6, -48.9, .25]]) {
    const m = hashigo({ x: fx, y: h(fx, fz), z: fz }, { x: tx, y: h(tx, tz) + dy, z: tz });
    m.userData.camBlock = false; rt.scene.add(m);
  }
  // 門の内：柵の下に竹束を並べる（前が門の外）
  for (const [x, z] of [[-5.2, -45.1], [-9.1, -45.4], [-13.4, -46.6]]) bundle(x, z, 0);
  // 柵の外：寄せ手の竹束（前が砦）と、その陰に並ぶ本願寺方の鉄砲衆
  // 12/12 クラウド 天王寺砦の持ち主（重さ）：寄せ手の竹束の並びは一つの LOD の InstancedMesh へ（props.js takatabaRow・描く回数 四→一・二→一）。?k1212tbr=0 で前
  const tabaRow = !/[?&]k1212tbr=0\b/.test(location.search);
  const row = (list) => { if (!tabaRow) { for (const [x, z] of list) bundle(x, z, Math.atan2(FORT.x - x, FORT.z - z), { fieldBundle: true, fieldTrestle: true }); return; }
    const object = takatabaRow(W, list.map(([x, z]) => ({ x, z, rot: Math.atan2(FORT.x - x, FORT.z - z) })));
    object.traverse(part => { if (part.isMesh) part.userData.camBlock = true; });
    rt.scene.add(object);
  };
  row([[-10.6, -35.4], [-14.2, -37.2], [-18, -39.6], [-21.6, -42.6]]);
  const people = [];
  for (let i = 0; i < 22; i++) {
    const t = i / 21, x = -9.6 - t * 14 + (i % 2) * .7, z = -32.6 - t * 9.6 + (i % 3) * .9;
    people.push({ x, z, k: i % 7 === 3 ? 'banner' : i % 5 === 1 ? 'spear' : 'gun', facing: Math.atan2(FORT.x - x, FORT.z - z) });
  }
  row([[7.4, -35], [10.6, -32.8]]);
  for (let i = 0; i < 10; i++) {
    const x = 6.6 + (i % 5) * 1.3 + (i > 4 ? .6 : 0), z = -31.4 - (i > 4 ? 2.6 : 0) - (i % 5) * .7;
    people.push({ x, z, k: i === 7 ? 'banner' : i % 4 === 2 ? 'spear' : 'gun', facing: Math.atan2(FORT.x - x, FORT.z - z) });
  }
  W.addDistantArmy({ people, armor: 0x2b2722, team: 1, flag: HONGAN_FLAG, host: false, seed: 15761 });
  // 10/31 採点 基準4：門の内から南を見た25秒の画面に、囲む本願寺方の大軍が無かった（門前の数十人だけ）。
  //   門の先七十〜九十メートルの野に、旗の林立する門徒の大軍を横に広く置き、砦を向かせる（軽い作り。本物の兵は足さない）。
  //   門から五十〜七十メートル。霞に沈まないよう、軽い兵を描かない輪を狭める。
  // 10/31 採点68：門から遠く小さかった。門の先二十〜三十メートルの堀の向こうへ寄せ、門の内の持ち場から旗の林が大きく見えるように。
  //   本人から二十メートルの内は描かない（棒人間を出さない）。門の前の本物の寄せ手と押し合う並びに。
  // 10/31 採点68「本願寺の大軍が見えない」：砦を囲む一万五千の厚みを、門の先六十〜百メートルの台地と南西・南東の野に
  //   横に長く深く置く。門内の持ち場から土塀の笠の上に旗と槍の林が並んで見える（軽い作り。本物の兵・当たりは足さない）。
  for (const [x, z, w, d, n, sd] of [[-4, -22, 64, 16, 280, 15762], [34, -30, 30, 14, 120, 15763],
    [0, 48, 130, 30, 320, 15764], [-78, 4, 56, 26, 160, 15765], [78, 4, 56, 26, 160, 15766]]) {
    const h = W.addDistantArmy({ x, z, w, d, count: n, facing: Math.atan2(FORT.x - x, FORT.z - z), armor: 0x2b2722, team: 1, kind: 'mixed', flag: HONGAN_FLAG, host: false, seed: sd,
      detailMiddle: SETTINGS.quality === 'high' ? 76 : undefined });
    if (h.army?.body) { h.army.noWake = true; h.army.U.uRealNear = { value: 20 }; }
  }
  rt.flags.gunSmoke = makeGunSmoke(rt, 96, 2.3, 0xa8a8a2, [-.25, -1.1], true);   // 実際の筒先から出た灰色の硝煙が、南の風で柵越しに流れる。
}

// 砦へ寄せる一手を、門へ続く道へ歩かせる（一手ずつの寄せと、三方の一斉の寄せで使う）。
function sendFortWave(wave) {
  const g = wave.g, road = wave.path, c = g.center();
  wave.sent = true;
  const side = c.x < 0 ? -38 : 38;
  road[0][0] = side; road[0][1] = c.z; road[1][0] = side;
  g.ai = false; g.guard = false; g.guardOn = false; g.noRing = true;
  g.aggro = 18; g.seekRange = 28; g.speed = 2.8;
  march(g, road, 'attack');
  // 既に南の門前か門内にいる隊は、砦の外へ引き返さない。
  g.pathIdx = inPoly(SOTO_POLY, c.x, c.z) ? 4 : c.z >= -40 ? 2 : 0;
}
function sotoEdgeDist(x, z) {
  let bd = 1e9;
  for (let i = 0, j = SOTO_POLY.length - 1; i < SOTO_POLY.length; j = i++) {
    const [ax, az] = SOTO_POLY[j], [bx, bz] = SOTO_POLY[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return bd;
}
function inPoly(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    // 12/01 K738 stall_kick 係 iMac（天王寺砦 alloc_prof・fortStartClear 30コマ 3.1MB）：配列の分け取りは毎回なぞりの箱を作るので番号読みに（同じ答え）
    const pi = P[i], pj = P[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// 門外の土橋や奥の主郭は、南門の占拠に数えない。
function insideGate(pos) {
  return Math.abs(pos.x - T_GATE.x) <= 12 && pos.z <= T_GATE.z - 2 &&
    pos.z >= T_GATE.z - 16 && inPoly(SOTO_POLY, pos.x, pos.z);
}

// 門は二列、開けた追撃路は四列で通り、到着後に槍をそろえる。兵を移し替えない。
function march(g, points, order = 'hold', facing = Math.PI, columns = 2) {
  if (gone(g)) return;
  // 道中と待機は決めた下知を守り、攻める地点に着いてから隊ごと前へ出る。
  g.ai = false;
  // 道中は守りの持ち場から離れ、曲がり角に沿って後列も門を通す。
  g.guard = false; g.guardOn = false; g.stay = false; g.noRing = true;
  g.roadColumn = true; g.spacing = columns > 2 ? 1.1 : Math.min(g.spacing || 0.8, 0.8);
  g.formation = 'column'; g.colW = columns;
  g.order = 'path'; g.path = points; g.pathIdx = 0; g.dest = null;
  // 前の持ち場の狙いと足止まりを持ち越さず、新しい道順をすぐ考え直す。
  g.focus = null;
  for (const u of g.units) {
    if (!u.alive || u.isPlayer) continue;
    u.target = null; u.watch = null; u.aiT = 0;
    u.settled = false; u.jammed = false; u.jamT = 0; u.nearT = 0;
  }
  g.onArrive = (q) => { if (order === 'attack') { q.guard = false; q.stay = false; q.seekRange = Math.max(q.seekRange || 0, 45); if (q.team === 0) q.ai = true; } q.guard = order === 'hold'; q.order = order; q.formation = 'yari'; q.yariRanks = 3; q.facing = facing; };
}

// 列の後ろの一人が遠い敵を追ったり柵の角に詰まったりすると、隊の要が待ち続けて行軍が止まる。
// 五秒止まった隊だけ、要を道の次の点へゆっくり進める。兵は持ち場を追って歩く（瞬間移動はしない）。
function nudgeMarch(groups, span) {
  for (const g of groups) {
    if (gone(g) || g.order !== 'path' || !g.path) { if (g) g._wd = null; continue; }
    const a = g.anchor;
    if (!g._wd || g._wd.path !== g.path) g._wd = { x: a.x, z: a.z, t: 0, path: g.path };
    const W = g._wd;
    // 自分で補った歩みを「詰まり解消」と数えず、通常の行軍が戻るまで補助を続ける。
    const moved = Math.hypot(a.x - W.x, a.z - W.z);
    W.x = a.x; W.z = a.z;
    if (moved > (g.speed || 2) * span * 0.5) { W.t = 0; continue; }
    W.t += span;
    if (W.t < 5) continue;
    const pt = g.path[g.pathIdx];
    if (!pt) {
      if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); }
      W.t = 0; continue;
    }
    const dx = pt[0] - a.x, dz = pt[1] - a.z, d = Math.hypot(dx, dz);
    if (d < 1.5) { g.pathIdx++; continue; }
    const st = Math.min(d, (g.speed || 2) * span * 0.8);
    a.x += dx / d * st; a.z += dz / d * st;
    W.x = a.x; W.z = a.z;
  }
}

// 門内へ歩いて寄り、後列も近い敵を迎える。大将の円陣や三段の待機に戻さない。
function defendGate(g, x, z) {
  g.guard = false; g.guardOn = false; g.noRing = true;
  // 道中も到着後も門の近くへ絞り、遠い寄せ手を追って持ち場を空けない。
  g.aggro = 6;
  g.spacing = 0.6; g.width = 4;
  march(g, [[x, z]], 'hold', 0);
  g.onArrive = (q) => {
    q.guard = false; q.guardOn = false; q.ai = false;
    // 加勢の自動下知で柵の外の敵へ向かわず、門内で迎え撃つ。出撃時は march が解く。
    q.stay = true;
    q.order = 'hold'; q.formation = q.isGun ? 'line' : 'yari'; q.yariRanks = 3; q.facing = 0;
    q.spacing = q.isGun ? 1.1 : 1;
    q.aggro = 6;
    for (const u of q.units) if (u.alive) u.aiT = 0;
  };
}

// 苦しい戦：生き延びた事そのものを手柄にする（残った体力と、生き残った組の者の割合で）
function survival(rt, label) {
  const u = rt.player.u, sq = rt.squad || [];
  const hpK = Math.max(0, u.hp / u.maxHp), sqK = sq.length ? sq.filter((x) => x.alive).length / sq.length : 1;
  const pts = Math.round(10 + hpK * 10 + sqK * 15);
  rt.award((t) => t.side.push(`${label}（組 ${sq.filter((x) => x.alive).length}/${sq.length}）`), `${label}・生き延びた手柄 +${pts}`);
  rt.award((t) => { t.special = { label, pts: Math.max(t.special ? t.special.pts : 0, pts) }; }, label);
}

// 準備時に全段の兵を置き、計244人（自分・最大30人の組を含む。別枠の供は最大5人）。
// 櫓の見張りと遠景の実兵化は足さず、大軍・旗・煙は共通の仕組みで描く。
// 信長公記巻九（三）（四）の三段の救援。総勢三千対一万五千。各備の実数は不明。
// 史料にない割り振りは人数不明にし、描く兵数・幅は保つ。三段は南から北へ続く。
// 住吉口からの攻撃方向を採る。各段の間隔と細い道筋は推定。
// 参照：https://kininaruart.com/artist/shincho/n9.html （巻九・四）
// 信長は先手に交じるため、三段目に本人を重ねて置かない。本願寺の個々の囲みの将は不明。
// 二段目の氏家は、公記本文の「氏家左京助」を備え表と実兵で共用。諱を本文以上に断定しない。
// 本文：https://ja.wikisource.org/wiki/信長公記 （巻九・四）
// 公記の包囲・鉄砲戦を表す推定配置。南東・南西へ逸れた筒先を砦へ向ける。
// 向きは遠景と実兵の備えを作る時だけ求める。細かな陣向きは包囲を表す復元。
// 戦い始めてからの下知・人数・攻撃の威力は変えない。
const fortFacing = (x, z) => Math.atan2(FORT.x - x, FORT.z - z);
// 公記巻九（三）（四）の包囲と住吉口からの突破を、南の遠景にも示す。
// 東に重なっていた脇備えを移すだけで、軽い兵の総数・実兵の乱戦は保つ。
// 南の細かな持ち場は推定。土橋・南門から離した台地上で砦へ向ける。
const flankAt = SETTINGS.quality === 'high' ? { x: -8, z: 0 } : { x: 84, z: -40 };
const JIN = [
  rosterPlan('織田方の備え（後詰・砦守備・木津口）', 0, { x: 8, z: 126 }, Math.PI, [
    ['first', '一段目', '佐久間信盛・松永久秀・細川藤孝・若江衆', null, -8, 72, 'oda', 'oda', 160, { w: 14, d: 8, bind: 'saku' }],
    // 公記の二段目は七将の手を合わせた備え。全員を滝川家の旗で描かない。
    // 遠景も画質を問わず実兵と同じ織田方の共通旗へ（11/6 fix61：携帯の低画質だけ滝川一色だった）。当日の旗の配分は不明。
    ['second', '二段目', '滝川一益・蜂屋頼隆・羽柴秀吉・丹羽長秀・稲葉良通・氏家左京助・安藤守就', null, 16, 98, 'oda', 'oda', 160, { w: 14, d: 8, bind: 'taki' }],
    // 公記は馬廻の段を記すが、永楽銭の旗の所在・配分は記さない。
    // 高画質では実兵・本陣と同じ所属表示の共通旗へそろえる。旗の持ち場自体は推定。
    ['third', '三段目の馬廻', '織田信長の馬廻', null, 8, 126, SETTINGS.quality === 'high' ? 'oda' : 'eiraku', 'oda', 80, { bind: 'honjin.guard' }],
    // 描画を足さない指定は後ろの零。史料にない信長の手の兵数まで零人にしない。
    ['nobunaga', '先手の足軽に交じる大将', '織田信長', null, 4, 80, 'oda', 'oda', 0, { bind: 'nobu' }],
    ['fort', '天王寺付城の守備（人数不明）', '明智光秀・佐久間信栄・猪子兵介・大津伝十郎・江州衆', null, FORT.x, FORT.z, 'akechi', 'akechi', 0, { bind: 'ake' }],
    // 荒木は先陣を請けず、木津口の押さえを申し出た。救援三段へ合流させない。
    // 西の低地に軽い遠景だけ置く。人数・細かな持ち場は不明で、位置は縮めた推定。
    ['kizu', '木津口方面の押さえ（人数不明）', '荒木村重', null, -190, -140, 'oda', 'oda', 48, { w: 16, d: 10, kind: 'spear', facing: -Math.PI / 2 }],
  ], '信長公記巻九（三）（四）。後詰三段が約三千。砦守備と木津口の押さえは別の持ち場で、人数不明。各段への人数の割り振りも不明'),
  rosterPlan('本願寺方の備え（砦の囲み・城戸口の控え）', 1, SHIMO, 0, [
    ['rairen', '城戸口の控え（推定）', '下間頼廉', null, SHIMO.x, SHIMO.z, HONGAN_FLAG, HONGAN_FLAG, 260, { bind: 'ehon.guard' }],
    // 公記巻九（四）の数千挺の鉄砲による抵抗を、西の囲みの遠景にも補う。
    // 西への配分は推定。既存の二百六十体を替え、位置・幅・実兵の斬り合いは保つ。
    // https://ja.wikisource.org/wiki/信長公記
    ['west', SETTINGS.quality === 'high' ? '砦の西の囲み・鉄砲（推定）' : '砦の西の囲み', '本願寺の将（名は不明）', null, -60, -70, 'namu', HONGAN_FLAG, 260, { w: 14, d: 26, kind: SETTINGS.quality === 'high' ? 'gun' : 'mixed', facing: fortFacing(-60, -70) }],
    // 公記巻九（四）の「数千挺」の鉄砲戦を、西の一隊だけでなく台地側にも示す。
    // 東の鉄砲の持ち場は推定。高画質の遠景だけ兵種を替え、実兵・総数・戦闘の密度は保つ。
    ['east', SETTINGS.quality === 'high' ? '砦の東の囲み・鉄砲（推定）' : '砦の東の囲み', '本願寺の将（名は不明）', null, 60, -70, HONGAN_FLAG, HONGAN_FLAG, 260, { w: 14, d: 26, kind: SETTINGS.quality === 'high' ? 'gun' : 'spear', facing: fortFacing(60, -70) }],
    // 公記の数千挺の鉄砲を北の囲みにも示す推定配置。既存の軽い兵を替え、総数は保つ。
    ['north', SETTINGS.quality === 'high' ? '砦の北の囲み・鉄砲（推定）' : '砦の北の囲み', '本願寺の将（名は不明）', null, 0, -120, 'namu', HONGAN_FLAG, 320, { w: 26, d: 12, kind: SETTINGS.quality === 'high' ? 'gun' : 'mixed', facing: fortFacing(0, -120) }],
    ['saika', '西の鉄砲の備え', '鈴木孫一', null, -84, -22, 'namu', HONGAN_FLAG, 200, { w: 16, d: 10, kind: 'gun', facing: fortFacing(-84, -22) }],
    ['rear', '城戸口の前の後備え', '本願寺の将（名は不明）', null, -6, KIDO.z + 10, 'namu', HONGAN_FLAG, 460, { w: 32, d: 14 }],
    // 公記巻九（四）は住吉口からの突破でも数千挺の鉄砲による抵抗を記す。
    // 南だけ槍兵一色にせず、既存の軽い二百二十体を鉄砲へ。配分・持ち場は推定。
    // https://ja.wikisource.org/wiki/信長公記
    ['flank', SETTINGS.quality === 'high' ? '砦の南の囲み・鉄砲（推定）' : '東の脇備え', '本願寺の将（名は不明）', null, flankAt.x, flankAt.z, 'namu', HONGAN_FLAG, 220, { w: 16, d: 18, kind: SETTINGS.quality === 'high' ? 'gun' : 'spear', facing: fortFacing(flankAt.x, flankAt.z) }],
  ], '信長公記巻九の包囲をもとに復元。各囲みの将と指揮系統は不明。城戸口の控えの位置は推定'),
];
// 西の低地の二隊は、実際に描く幅・奥行き・向きから乾いた足場を求める。
// 公記巻九（四）の包囲・鉄砲戦を表す推定配置。周囲の低湿地は残す。
// 余白二メートルは scatterHosts の散らしと兵の足元用。計算用の入れ物は準備時だけ作る。
const WEST_FOOTING = JIN[1].sonae.filter(s => s.id === 'west' || s.id === 'saika').map(s => ({
  x: SHIMO.x + s.at.right, z: SHIMO.z + s.at.front,
  sn: Math.sin(s.facing), cs: Math.cos(s.facing),
  halfW: s.w * 1.6 / 2 + 2, halfD: s.d * 1.7 / 2 + 2,
}));
function westFooting(x, z) {
  for (const p of WEST_FOOTING) {
    const dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx * p.cs - dz * p.sn) <= p.halfW
      && Math.abs(dx * p.sn + dz * p.cs) <= p.halfD) return true;
  }
  return false;
}

// 段の対象だけから最寄りを選ぶ。討死・深手・敗走はその場で外す。
function tennojiEnemy(rt) {
  const F = rt.flags, me = rt.player.u;
  if (F.ending || rt.over || !me.alive) return null;
  const groups = F.step === 3 ? F.last : F.step === 4 && F.kidoCut ? F.foes : null;
  if (!groups) return null;
  let nearest = null, distance = Infinity;
  for (const g of groups) for (const u of g.units) {
    if (!u.alive || u.gone || u.dying || u.woundOut || u.fleeing || u.noTarget || u.invuln || g.routed) continue;
    if (F.step === 4 && Math.hypot(u.pos.x - F.kz.x, u.pos.z - F.kz.z) >= 18) continue;
    const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    if (d < distance) { distance = d; nearest = u; }
  }
  return nearest;
}

const tennoji = {
  // 11/19 iMac army-04（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  realCap: TENNO_TOUCH ? Math.min(250, MEM_BUDGET.real ?? 250) : 250 + fujinRealN('tennoji'),
  // 11/22 クラウド 天王寺砦の持ち主（K564）：信長で出陣の mem=4 の数えで 30秒 293・150秒 237（鉄砲の旗本百が予算205の半分）。記憶の予算のある携帯だけ旗本を六十に
  //   11/22 14:50 同（K564）：記憶3GB の携帯（予算180）は信長で出陣の数えで 30秒 238・90〜283秒 191〜198＝その携帯だけ四十五
  lordGunN: TENNO_TOUCH && MEM_BUDGET.real ? (MEM_BUDGET.real <= 180 ? 45 : 60) : undefined,
  waitForPortrait: true, // 左下は撮れた本人の顔だけを出し、黒い人影を残さない（五6）。
  // 12/13 クラウド 天王寺砦の持ち主（21:08 の［未］：追撃・終の段に『再攻撃の一段目・砦の守備勢』17〜20人・『信長の馬廻の後ろ 西 一』12人が
  //   考えの間引き〔qualityAbstract〕のまま砦の北 (13,-86) などの一点に重なった）：攻める味方の組の遠い兵だけ重なりを解く（army_move.js・守りの立ち位置は動かさない）。?k1213tfs=0 で前
  farSeparateIdleAttackAllies: !(typeof location !== 'undefined' && /[?&]k1213tfs=0\b/.test(location.search)),
  resumeBornStay: !T1226_OFF,   // 12/26 続けた直後の兵は持ち場のまま（spawn_hide.js。?t1226rs=0 で前）
  resumeSteps: [[1, 'breakIn'], [2, 'inFort'], [3, 'sortie'], [4, 'chase']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 稲生の型。任務は一行、持ち場と残敵はピン一本で示す。
  minutes: 7,
  missionSingleLine: true, hideMissionDots: true,
  goalsAllRows: true, // 一行の案内を保ちつつ、固定の五目標を始めから全部並べる。
  enemyTriangleSigns: true, nearbyAllySignLimit: 0,
  // 12/12 物差しの問5（全ての敵の頭上に赤い印）：ピンの案内中は共通の▼が消えていた。ピンと併せて出す（▼は使い回しの250枠・新しく作らない）
  enemyTrianglesWithPin: true,
  noDodgeCard: true, noPlayerFoot: true, quietMiss: true, inouFeel: true,
  // 12/12 23:30 UTC クラウド 天王寺砦の持ち主（K582・21:08 の［未］：追撃と終の段で『再攻撃の一段目・砦の守備勢』17〜20人・『信長の馬廻の後ろ』12人が
  //   考えの間引き〔qualityAbstract〕のまま砦の北 (13,-86〜-89) に一点に重なった）：攻める味方の遠い兵は押し合いで間を空ける（八王子・八尾と同じ共通の印・?k1212fsa=0 で前）
  farSeparateIdleAttackAllies: !(typeof location !== 'undefined' && /[?&]k1212fsa=0\b/.test(location.search)),
  // 10/31：共通の物見・大寄せが、この戦の三方の一斉の寄せ（籠城）と救援の突入に重なって門が二十秒で落ち、
  //   崩れた敵を追う段でも砦の脇の遊び手へ寄せ続けて倒れていた。この三つの段は戦の定義の寄せだけにする。
  frontlineDensity: { excludePhases: ['siege', 'break', 'chase'] },
  // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の追撃で城戸口の殿に倒れる。本人への倍0.385 が一太刀の床で半分止まりになっていた）：
  //   信長で出陣の囲み破りから先だけ、本人だけの倍（dmgMultPlayer）を床にもそのまま効かせる（家臣の版は今まで通り）
  // 11/22 11:55 クラウド 天王寺砦の持ち主（K582）：mem=4 の携帯の見なしで信長で出陣が追撃（段4）で三本に一本倒れた（旗本百でも六十でも同じ・一太刀 足軽9・侍10〜12）＝追撃の段だけ床を 0.28 に
  floorGmMin: (rt) => rt.G.lord && (rt.flags.step || 0) >= 1 ? ((rt.flags.step || 0) >= 4 ? 0.28 : 0.35) : (rt.flags.step || 0) >= 4 ? 0.35 : 0.5,
  playerTaken: 0.42,   // 10/31：門内で三方の寄せと、打って出た先の小勢に削られ続け、倒れていた（bot 十に七）。越前一向一揆と同じに
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  bannerAllowed: (rt) => rt.over || !!rt.flags.ending,
  // 10/30：城戸口まで追う最後の段は、八分の打ち切りで切らない（口の残兵は九十秒で退く）
  pacingWait: (rt) => !!rt.flags.ending || rt.phase === 'chase',
  // 追撃後の新手は本人の足元に現れず、木戸を避けた街道から寄せる。
  k780WavePlace: (rt, p) => ({ x: p.x, z: p.z + (p.z - rt.flags.kz.z < 70 ? 55 : -55) }),
  // 12/24 02:50 UTC クラウド 天王寺砦の持ち主：本人が波を早く崩すと八波（既定）で 567〜706秒に締まり十二分（K804）を割った（0239 の 706秒＝送0〜7 で締）。波の上限を十一に（十三分 END で締めるのは同じ・?k1224mw=0 で前）
  k780MaxWaves: typeof location !== 'undefined' && /[?&]k1224mw=0(&|$)/.test(location.search) ? 8 : 11,
  // 11/4 p100：場所と行いで書く（AQ1・AR1・AW3）。待つだけの目標は書かない（BA3）。
  // 12/25 06:50 UTC クラウド 天王寺砦の持ち主（K1497 kaito 12/25「走っただけでミッションクリアされる…10こミッションがあるなら10チェックしかいらない」）：
  //   前の八つのうち三つ（合流せよ・列を揃えよ・東から北へ回れ）と城戸口の手前の十m は、着いただけで ✓ が出た（門の印の十m を出入りすると ✓ が付いたり消えたり）。
  //   歩くだけの任務を戦う任務に畳んで五つに：どれも本人が討つ・払うまで進まない（段の進め方・数・強さは同じ。歩く間の一行は missionHeading で出す）。?k1225ms=0 で前の八つ
  missions: K1225MS_OFF ? ['天王寺砦の南の門で寄せ手を防げ', '先手と共に、天王寺砦の囲みを破れ', '南門内で明智勢と合流せよ', '南の門内で列を揃えよ',
    '南門を出て、砦の東から北へ回れ', '砦の北を囲む門徒を討て', '退く門徒を大坂の城戸口まで追え', '城戸口の前で、味方と敵を払え']
    : ['天王寺砦の南の門で寄せ手を防げ', '先手と共に、天王寺砦の囲みを破れ', '南門内の破れ口の門徒を払い、列を揃えよ',
      '南門を出て、砦の北を囲む門徒を討て', '退く門徒を城戸口まで追い、殿を払え'],
  hideNameTag: (u) => u.team === 1 && /侍大将$|鉄砲頭$|名は不明/.test(u.name), // 名の分からない本願寺方の役の侍は名札を出さない（名札は史料に名のある将だけ）。
  goalSignOff: () => true,
  goalArrOff: !K1225MS_OFF,   // K1497：行き先の印に着いただけで右上の行に ✓ を出さない（済は段の進み＝討つ・払うだけ） // 行き先は自分のピン一本だけ。金の▼と段の呼び名（「大軍の囲み」）を重ねない（印は一つ・kaito AN・AV15）。
  missionOf(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (!K1225MS_OFF) {
      if (F.step < 2 && F.step !== 2.5) return RELIEF(rt) ? 1 : 0;
      if (F.step === 2.5) return rt.G.lord ? 2 : RELIEF(rt) ? 1 : 0;
      if (F.step === 2 || F.step === 2.75) return 2;
      return F.step === 3 ? 3 : 4;
    }
    if (F.step < 2 && F.step !== 2.5) return RELIEF(rt) ? 1 : 0;
    if (F.step === 2.5) return rt.G.lord ? 3 : RELIEF(rt) ? 1 : 0;
    if (F.step === 2 || F.step === 2.75)
      return F.gz && Math.hypot(p.x - F.gz.x, p.z - F.gz.z) < 10 && inPoly(SOTO_POLY, p.x, p.z) ? 3 : 2;
    if (F.step === 3) return sortieWaypoint(rt) ? 4 : tennojiEnemy(rt) ? 5 : 6;
    if (F.step === 4) {
      if (!F.kidoCut) return 6;
      // 城戸口の残兵がいても、済んだ砦の合流・北の囲みへ案内を戻さない。
      return Math.hypot(p.x - F.kz.x, p.z - F.kz.z) < 10 ? 7 : 6;
    }
    return 7;
  },
  missionHeading(rt) {
    const F = rt.flags;
    if (F.ending || rt.over) return rt.tracker.main ? '追撃を止めよ' : '味方へ退け';
    if (F.shelterShown) return F.shelterArrived ? '護衛の後ろで止まって休め' : '味方の列の後ろへ退け';
    if (F.step === 3 && !sortieWaypoint(rt) && !tennojiEnemy(rt))
      return '砦の東を北へ進み、味方と槍を揃えよ';
    // K1225MS：歩く間は前の一行を出す（✓ は付けない）
    if (!K1225MS_OFF) {
      if (F.step === 3 && sortieWaypoint(rt)) return '南門を出て、砦の東から北へ回れ';
      if (F.step === 4 && !F.kidoCut) return '退く門徒を大坂の城戸口まで追え';
      if (F.step === 4) return '城戸口の前で、味方と敵を払え';
    }
    return this.missions[this.missionOf(rt)];
  },
  // 頼廉は城戸口の後方で退く史実の役。討取り対象にせず、大将の印だけを出す。
  commanderSignTarget(rt) {
    const F = rt.flags, u = F.ehon?.general;
    return F.step === 4 && !F.ending && !rt.over && u?.alive && !u.gone && !u.dying && !u.woundOut && !u.fleeing ? u : null;
  },
  commanderTarget(rt) { return this.commanderSignTarget(rt); },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  missionSignTarget(rt) { return tennojiEnemy(rt); },
  missionPin(rt) {
    const F = rt.flags, me = rt.player.u;
    if (F.ending || rt.over || !me.alive) return null;
    // 12/12 07:15 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 535秒「行き先の印に着いても6秒なにも起きない」★★）：終の逆寄せ（k780）の間は
    //   この戦の update が止まり、ここのピンは追撃の段の古い行き先（城戸口の方）のまま残った。bot はそれへ歩いて新手から離れ（波の真ん中まで 66→131m）、
    //   波の間（四〜六秒）は画面のピンも古い行き先へ戻っていた。逆寄せの間は新手の一番近い兵（jikanPin）だけを示し、波の間は出さない
    if (jikanOn(rt)) return jikanPin(rt);
    // 11/28 16:00 UTC クラウド 天王寺砦の持ち主（K582・act bot --mobile 一本：勝った後の続きの段（K674・oda_more.js）の間も、行き先は八百歩先の城戸口のままで
    //   百八十秒近づけなかった）：続きの段の間は、その段の寄せ手の本人に一番近い一人を示す（越前と同じ）。寄せ手が居なければ行き先は出さない
    if (F.k652m === 'on') {
      let best = null, bd = Infinity;
      for (const g of F.dp?.cur?.groups || []) for (const v of g.units || []) {
        if (!v.alive || v.dying || v.fleeing) continue;
        const d = Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z); if (d < bd) { bd = d; best = v; }
      }
      if (!best) return null;
      const q = F.dpPin || (F.dpPin = { x: 0, z: 0, r: 3, hide: 3 });
      q.x = best.pos.x; q.z = best.pos.z;
      return q;
    }
    const pin = F.missionPin || (F.missionPin = { x: 0, z: 0, always: true, silent: true });
    pin.unit = null; pin.enemy = false; pin.route = false; pin.waiting = false; pin.arrived = false;
    pin.r = pin.hide = 3;
    let at = null;
    if (F.shelterShown) at = F.step >= 3 ? F.fieldRest : SHELTER;
    else if (F.step === 2 || F.step === 2.75) at = F.gz;
    // 原田勢を迎える間は門外、入城後は門内へ戻す。籠城の持ち場で上書きしない。
    else if (F.step === 0 && F.harada && !F.haradaDone && !rt.G.lord) at = SORTIE_EXIT;
    // 信長で出陣では F.nobuU が本人なので、印が本人の足元になり、bot が住吉口の列を離れて門の囲みへ一人で走っていた（11/21 跡：21秒で門前 (8,4)）
    // 12/05 18:10 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 3本とも後詰の段の本人の討ち取り0：門を奪いに寄せる組が門の口 (z−36〜−41) で
    //   明智の槍・後詰と斬り合う二十秒、印は列の六歩後ろの GATE_REAR のままで本人は九〜十一歩後ろに立っていた）：その組が門の二十歩内に生きている間は、
    //   印を門の口の内（GATE_FRONT・join の印と同じ所）へ出す。門の外へは出さない
    else if (F.step < 3) at = RELIEF(rt) ? F.step === 1 || F.step === 0 || F.step === 2.5 ? lordBreakPin(rt) : F.nobuU.pos
      : F.step === 1 && F.lastPush && F.lastPush.units.some((v) => v.alive && !v.fleeing && !v.gone && Math.hypot(v.pos.x - T_GATE.x, v.pos.z - T_GATE.z) < 20) ? GATE_FRONT : GATE_REAR;
    else {
      at = !F.kidoCut ? sortieWaypoint(rt) : null;
      // 討つ相手は赤い▼、行き先は固定の持ち場。敵へ替えると共通処理でピンが消える。
      // 11/28 15:55 UTC クラウド 天王寺砦の持ち主（K582・act bot --mobile 3本とも：遅れて殿の段へ移った後も、行き先は七百六十〜八百六十歩先の城戸口のままで
      //   百八十秒近づけなかった）：城戸口から遠い間は、本人へ打って出た殿の生き残りの真ん中を行き先にする（殿が退けば城戸口へ戻る）
      if (!at) at = F.step === 4 ? chaseWaypoint(rt) || sallyAt(rt) || F.kz : SORTIE_NORTH;
    }
    if (!at) return null;
    const way = fortMoveWay(rt.army, me, at);
    pin.route = way.x !== at.x || way.z !== at.z;
    if (pin.route) { pin.unit = null; pin.enemy = false; pin.r = pin.hide = .6; }
    pin.x = way.x; pin.z = way.z;
    pin.waiting = !pin.enemy && !pin.route;
    pin.arrived = pin.waiting && Math.hypot(me.pos.x - at.x, me.pos.z - at.z) < pin.r;
    return pin;
  },
  introTaskFirst: true, // 横持ちでは守る場所と勝つ条件を、人物紹介より先に読む。
  introPeopleFolded: true, // 人物の名前を半行で切らず、読みたい時に説明を開く。
  keepOpeningTaskLabel: true, // 最初も南の門内を示し、移動の手ほどきで下知を消さない。
  guardGuideAllowed: () => false, // 門の防衛・合流・出撃を、近くの一人の護衛に置き換えない。
  compactFieldGuides: true, // 太い回避の輪で足元と敵の構えを隠さない。
  compactPlayerSign: true, // 自分の足元と向きは残し、門口の兵を太い輪で覆わない。
  playerSignMinScale: .4, playerSignScale: .4, // 下限も指定し、共通の大きな輪へ戻さない。
  playerFootSignOnly: true, // 振り向く手ほどきでも、本人の胴を白い枠で隠さない。
  openingFootSignOnly: true, // 開始直後の移動の手ほどきも足元だけにし、白い筒で鎧を囲まない。
  noUnitContrast: true, // 肩越しで本人から離れる白い人型は描かず、足元と頭上の印で示す。
  compactHoldGuide: true, // 持ち場は実際の門内の小さな印で示す。
  compactDestinationArea: true, // 近すぎる待機範囲の輪で、兵の足元や画面下を囲まない。
  smallTaskAreas: true, compactFloorGuides: true, // 近い輪は細くし、画面外へ切れる半円は描かない。
  compactCombatGuides: true, // 門の乱戦で敵の隅印を重ねず、頭上の小さい印で示す。
  teamSignsOnly: true, // 白い人型で鎧や門の向こうの兵を囲まず、敵味方の頭上の印を残す。
  nearbyEnemySignLimit: 3, // 隊の詳しい表示を閉じても、門の乱戦で近い敵を見分ける。
  compactDestinationSign: true, // 出撃の矢印で、前を行く味方の頭や幟を隠さない。
  subtleTargetFrames: true, // 目当ての隊旗は細い隅で示し、旗持ちの姿を残す。
  compactRetreatSign: true,
  compactRetreatArea: true,
  keepRetreatReason: true, // 「ここへ」だけに替えず、退く理由を同じ任務札に残す。
  retreatForLimbWounds: false, // 止血後に残る足・腕の傷だけで、守備や追撃の下知を消さない。
  keepWoundTaskLabel: true, // 退く時も門や護衛への道を残す。出血・深手の退避案内は保つ。
  retreatGuideLabel(rt, reached) {
    if (rt.player.u.wounds?.bleed > .0001)
      return reached ? rt.player.treatmentLeft > 0 ? '止まって血を止めよ' : '血が出ている。味方を離れるな'
        : '血が出ている。味方の後ろへ';
    return reached ? '味方の後ろで構えよ' : rt.player.u.mobbed ? '囲まれた。味方へ下がれ' : '味方の列へ下がれ';
  },
  clearTravelGuide: true,
  coverGuidePlace: true, // 門柱などの物陰を、隊旗への集合と取り違えさせない。
  pauseTurnPractice: false, // 追撃中も振り向く操作待ちで兵と任務の時計を止めない。
  dodgeTurnDuration: 4, // 見回す手ほどきは短く示し、退く場所の案内へ戻す。
  shortDodgeArrow: true, // 回避の大矢印と太い道筋で、目前の兵を覆わない。
  retreatArrowLength: 64,
  dodgeAvoidNotices: true,
  keepTaskWithDodge: true, // よける操作の間も、出撃・追撃の目的と止まる場所を読めるようにする。
  dodgeMoveLabel(rt, side, rain) {
    return `${rain ? '矢をよけよ' : '敵から離れよ'}。指を${side}へ`;
  },
  dodgeGuideLabel: (rt, arrived, rain) => arrived ? '敵の方を向いて構えよ' : rain ? '矢の落ちる所を離れよ' : '敵から離れて構え直せ',
  // 公記巻九（四）の三千は後詰の概数。砦守備・木津口を含む全軍の人数にはしない。
  // https://ja.wikisource.org/wiki/信長公記/我自刊我書
  // 出陣時の所属は全軍、兵力の帯は人数が記される後詰として区別する。
  // 11/6 fix61（五4「味方対敵」）：開戦の札に両軍の数（公記の後詰約三千・本願寺勢約一万五千）
  introSides: { a: '織田の後詰 約三千', b: '本願寺勢 約一万五千' },
  // 11/4 p100：札は状況を二三行だけ。断り書きは書かない（kaito BE）。
  introText: (rt) => (RELIEF(rt)
    ? rt.G.lord ? '一万五千の本願寺勢が天王寺砦を囲む。信長と三千の後詰で、住吉口から囲みを破れ。'
      : '一万五千の本願寺勢が天王寺砦を囲む。信長の三千の後詰の先手に入れ。殿に続いて囲みを破り、砦の明智勢と合流せよ。'
    : '一万五千の本願寺勢が天王寺砦を四方から囲む。南の門に寄せる敵を討ち、信長の三千の後詰が着くまで門を守り抜け。'),
  phaseBanners: true,
  noticeLimit: 3,
  taskDetails: false, // 補足の字は出さず、持ち場はピンで示す。
  treatmentTaskGuidance: true,
  separateTreatmentRetreat: true, // 止血の場所を、囲みから下がるだけの印で上書きしない。
  treatmentGuideNeeded(rt) {
    const p = rt.player, u = p.u;
    // この戦の護衛への退避とそろえ、止血後に命が六割未満でも追撃へ戻れるようにする。
    return p.treatmentLeft > 0 && (u.wounds?.bleed > .0001 || u.hp < u.maxHp * .5);
  },
  treatmentApproachLabel: '手当ての印へ下がれ',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treating) return '手当てを押し続けよ';
    if (p.treatmentReady) return '「手当て」を三秒長押し';
    if (!cue?.valid) return '味方の後ろへ下がれ';
    // 布の待ち時間より先に到着を調べ、遠い印へ歩く人をその場で止めない。
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius) return '手当ての印へ下がれ';
    if (p.treatmentNext > rt.t) return `次の手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
    return '足を止め、手当てせよ';
  },
  taskDetail(rt, title, progress) {
    const cue = rt.hud.retreatGuide;
    if (cue?.active && cue.valid && !cue.treatment)
      return cue.enemy?.alive ? '敵の方を向き、構えて下がれ' : '味方の後ろで構えよ';
    if (!cue?.active || !cue.valid || !cue.treatment) {
      // 救援を待つ札でも、門を奪われる猶予を隠さない。退避・手当ては上の案内を優先する。
      if (rt.flags.pressure > 0 && rt.flags.step < 3 && !rt.over && !rt.flags.ending)
        return `！${gateDirection(rt, GATE_REAR)} 門内の味方へ。敵を押し返せ`;
      // 進む道は見出しに残し、列が崩れる危険は補足から消さない。
      if (rt.flags.reliefRisk && !rt.over && !rt.flags.ending)
        return '！信長の列が危うい。味方を離れるな';
      // 出撃の見出しと同じ道順を重ねず、次の曲がり先を補う。危険の知らせはそのまま。
      if ((rt.flags.step === 3 || rt.flags.step === 4 && !rt.flags.kidoCut) &&
          !rt.flags.shelterShown && !rt.over && !rt.flags.ending && !progress.startsWith('！')) {
        const way = sortieWaypoint(rt);
        if (way === SORTIE_EXIT || way?.inner) return '土橋の先で東へ回れ。味方と進め';
        if (way === SORTIE_TURN) return '堀を越えず、砦を左手に北へ進め';
        if (way === SORTIE_NORTH) return '北の印へ。着いたら味方と合流せよ';
        if (rt.flags.step === 4) return '北の印へ。城戸口の手前で止まれ';
      }
      return progress;
    }
    // 城戸口の進軍札を止血の見出しへ替える時は、補足も同じ行動にそろえる。
    const p = rt.player;
    if (p.treating || p.treatmentReady) return '「手当て」を三秒長押し。血を止めよ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '印へ下がれ。着いたら止まり、血を止めよ';
    return p.treatmentNext > rt.t ? '味方の後ろで構えよ' : '敵を離し、動かず手当てせよ';
  },
  keepTaskLabel: true, // 近い敵の印で、門を守る下知を討取りへ替えない。
  hideGuideSteps: true, // 門内の持ち場を遠い旗への歩数で迷わせず、退避の見出しも短く保つ。
  keepDestinationTask: true, // 出撃を「もんへすすめ」に替えず、門を出た後の曲がり先も残す。
  taskLabel(rt) { return this.missionHeading(rt); },
  keepCombatTask: true, // 構えの操作中も、持ち場と救援の進み具合を残す。
  keepTaskWithGuard: true, // 構えの釦を押す間も、城戸口で止まる下知を残す。
  keepCombatTaskHeading: true, // 「つく」の手ほどきだけにならず、出撃の道順を残す。
  keepTaskPanel: true, keepApproachTaskPanel: true, // 接敵しても任務札を敵の頭上へ移さず、同じ欄で読む。
  keepCombatTaskDetail: true, // 斬り合いの操作を教える間も、門の占拠の猶予を消さない。
  meleeGuide(rt, enemy) {
    if (!enemy?.alive || rt.flags.ending) return false;
    const p = rt.player, u = p.u;
    // 遠い敵への「近づけ」で守備・東回り・城戸口への下知を消さない。
    return Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z)
      <= p.meleeReach(p.weapon === 'sword' ? 'slash' : 'thrust') ||
      enemy.atk?.target === u || enemy.swing?.target === u && !enemy.swing.done;
  },
  contextualCoach: true, // 敵が離れたら突きの手ほどきを休め、門内で守る下知を読ませる。
  immediateTaskChanges: true, // 退避先へ着いたら、十秒待たずに手当ての操作を出す。
  immediatePhaseTasks: true,
  // 門と奥の護衛へ通じる道を優先し、小屋の脇の空き地へ逃がさない。
  routeGuidePriority: (rt) => !rt.G.lord && !rt.flags.ending &&
    (rt.flags.step < 3 || rt.flags.shelterShown || rt.flags.step === 3 && !!sortieWaypoint(rt) || rt.flags.step === 4),
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    if (rt.flags.shelterShown) return rt.flags.step >= 3 ? '味方の列の後ろへ' : '奥の護衛へ';
    if (rt.flags.step === 2 || rt.flags.step === 2.75) return '門内の脇へ';
    if (rt.flags.step < 3) return '南の門内へ';
    if (rt.flags.step === 3 || rt.flags.step === 4 && !rt.flags.kidoCut) {
      const way = sortieWaypoint(rt);
      return way === SORTIE_EXIT || way?.inner ? '南門の外へ' : way === SORTIE_NORTH ? '堀の外を北へ' : way ? '砦の東へ' : rt.flags.step === 4 ? '味方と北へ進め' : tennojiEnemy(rt) ? '北の敵の旗へ' : '北の味方の列へ';
    }
    return rt.flags.step === 4 && !rt.flags.kidoCut ? '味方と北へ進め' : '木戸の手前の印へ';
  },
  // 門と二段の列で視点へ入り込む味方や装具を避ける。姿と当たりは描画後に戻す。
  nearAllyFadeRadius: 2.2, // 視点が体へ入る近さだけを調べ、周りで戦う味方は濃く残す。
  nearHatFadeRadius: 0, // 笠だけを透かして頭巾や顔の内側を見せず、体と一緒に避ける。
  nearAllyHorseFade: true,
  nearAllyBodyOnly: true,
  nearAllySolidBody: true, // 門内の味方を部分ごとに透かさず、視点が体へ入った時だけ全身を避ける。
  nearAllyWholeOcclusion: true, // 自分との間を塞ぐ味方も全身で避け、半透明の顔・兜・馬具を重ねない。
  nearSpearFade: false, // 一斉に槍を縮めず、目の前の長柄だけ描く間避ける。
  nearLongWeaponRadius: 10, // 後列の長柄も肩越しへ届く。視点の近くの柄と竿だけ描く間避ける。
  nearGroundSpearRadius: 14, // 落ちた長柄は持ち手が遠くても穂先が目前へ届く。既存の一覧で拾う。
  nearGroundSpearClearance: 3, // 低い横画面で胸への視線より下を横切る柄も、描く間だけ避ける。
  nearFlagFadeRadius: 6,
  softOpen: 90, // 最初の囲みでは傷を半分にし、構えと退き方を覚える間を残す。
  openingGunGrace: 90, // 最初の鉄砲でも体力を残し、物陰へ退けるようにする。
  battleVoices: { lines: { ally: {
    // 筒先と一斉射の知らせを同じ文にそろえ、共通の八秒の間引きを使う。
    gunOne: ['鉄砲がこちらを狙っておる！　物陰へ退け！'],
    gunLine: ['鉄砲がこちらを狙っておる！　物陰へ退け！'],
    gunAtMe: ['鉄砲がこちらを狙っておる！　物陰へ退け！'],
    // 籠城から追撃まで、斬り合いを邪魔する平時の呟きを混ぜない。
    ambient: ['隣を離れるな', '来るぞ、構えよ'],
    encircle1: ['左右にも敵じゃ！　槍を揃えよ！', '脇にもおるぞ！　味方を離れるな！'],
    encircle2: ['囲まれたぞ！　味方の旗へ退け！', '退き口を開けよ！　皆で抜けるぞ！'],
  } } },
  jinkei: JIN,
  noWake: true,
  // 11/4：名のある将は馬上（AY7・AV7）。砦の曲輪の中の明智・信栄だけ徒（horse: false）。
  noCouriers: true, // 騎馬の使番を狭い門と曲輪の中へ走り込ませない（下知は声と札で出す）。
  noTaishoRaid: true,
  holdLine: true, // 城戸口で勝っても、共通の追撃で木戸の内へ踏み込まない。
  noDistantBattle: true,
  // 兵舎や本陣への民の自動配置を止め、民は兵の名簿に入れず共通の見物・避難を使う。
  civilianCrowd: { bands: PEOPLE_BANDS },
  // 身の回りの当時の場（timeslip_field.js）。天正四年五月七日は今の六月初め・梅雨の入りの前。
  // 植えたばかりの田と湿った畦、伸び盛りの夏草。砦の庭と門口は人馬に踏み荒らされ、門の前ほど倒れた槍と一向宗の旗が多い。
  timeslip: {
    wet: 0.35, dust: 0.35, trample: 0.3, debris: 1, arrows: 0.4,
    grass: 0x7e9a4c, grassTints: [0xffffff, 0xe4ecc4, 0xc8d49c], grassH: 1.15, tallGrass: 0.9,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a3a],
    fights: [[T_GATE.x, T_GATE.z + 6, 30], [SORTIE_TURN.x, SORTIE_TURN.z, 22], [SORTIE_NORTH.x, SORTIE_NORTH.z, 26], [KIDO.x, KIDO.z + 20, 34]],
    // 砦の庭は踏み固めた土。柵の下の土塁の法（庭の縁の輪）にだけ夏草を残す。門の口は踏み固めたまま。
    noGrass: (x, z) => inPoly(SOTO_POLY, x, z) && (Math.hypot(x / 23, (z + 66.5) / 24.5) < 0.88 || (Math.abs(x) < 5 && z > -50)),
  },
  // 12/11 kaito_play_1211 の5・19「始まる前の敵」「任務と中身の不一致」：共通の進軍の列（marchAuto）が、囲まれた砦を守る本人を南の門の七十m 外
  //   （2,28＝本願寺の鉄砲から三十七m・囲みの輪の中）へ下げて歩かせていた。籠る側は砦の内（南の門の内）から始める（?k1211tn=0 で前）。
  noMarch: !K1211TN_OFF,
  spawn: K1214TN_OFF ? { x: 2, z: -60, heading: 0 } : { x: 0, z: 77, heading: Math.PI },   // 12/14 足軽は後詰の先手（佐久間と信長の手の間）。砦の守りは明智・佐久間信栄   // 南の門と寄せ手を正面に見る。自分は砦の守備隊、信長は外から来る。
  lordSpawn: { x: 4, z: 80, heading: Math.PI },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を二割五分（侍は三割）に、刃を受けた後の3秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  // 11/18 クラウド 天王寺の持ち主（act bot 3回：受けた傷 0・19・刃の当たりは七分で八回・計86、『歯ごたえがない・無傷で38人』）：
  //   全戦の決まり（K360⑦ 本人を軽くするのは八割まで）より軽い五割だった。刃の猶予（meleeGrace）は共通の一秒半に抑えられているので、倍率だけ八割に
  cutFloor: 0.8,
  meleeGrace: { rate: 1, burst: 1, interval: 3 },
  world: {
    noFake: true,   // 11/14 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    compactScenery: true, // 低画質は静かな景物を材質ごとに結合し、画面外の部品の面を送らない。
    seed: 15764,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま（ほめた戦・自前の夏の日）
    groundHalf: 260,
    terrainTriangles: true, // 兵・草・小屋の足場を、実際に描く三角形の高さへそろえる。
    distantTerrainTriangles: true, // 軽い遠目の兵も同じ面へ据え、近づいた時に足を跳ねさせない。
    terrainContactView: true, // 門脇の土塁に視点が入り、地面の裏や空が見えるのを防ぐ。
    fieldNorth: HONGAN.z - 180, // 北だけ延ばす。砦の格子・兵数・草木の数は増やさない。
    // 西の低湿地を、外周の共通の丘陵へ盛り上げない。台地の続きも同じ下地を使う。
    // 大阪市立図書館「中世・近世の大坂」https://www.oml.city.osaka.lg.jp/page/1146.html
    // 全画質で西の低地をつなぎ、遠景の森・家も同じ地面へ接地する。細かな起伏は推定。
    farHeight: baseTerrain,
    climbTan: 0.70,
    // 12/12 14:50 UTC クラウド 天王寺砦の一時間の持ち主（14:15 の残り：北東の角 (21,-84) の兵が外へも歩けない）：描かずの升（一m 刻みの slopeTan）で、
    //   北と東の空堀が出会う角の堀の底 (22〜25,-82〜-87) が四方を坂0.8〜0.9 の升に囲まれた袋になり、入った門徒・北の囲みの兵が出られず二十秒立っていた。
    //   砦の外（|x|22.2〜32・z-93〜-72 の北の二つの角）だけ、坂0.95 までを登れる事にする（砦の側の切岸〈|x|≦22〉と塀は今のまま・?k1212mf=0 で前）
    walkFloor: /[?&]k1212mf=0(&|$)/.test(globalThis.location?.search || '') ? undefined : (x, z, W) => {
      const ax = Math.abs(x);
      return ax > 22.2 && ax < 32 && z > -93 && z < -72 && W.slopeTan(x, z) <= 0.95;
    },
    moveLim: -HONGAN.z + 170, // 城戸口と、その後ろへ退く敵まで届く。
    time: 'day',
    // 全画質で方角ごとに遠山を低くする。西の海側に高い壁のような稜線を残さない。
    mountainScale: 1,
    mountainContinuousTexture: true,
    mountainHaze: 0.65,
    distantFootOnly: true, // 後詰の軽い兵も徒歩にそろえ、砦へ続く列へ無名の騎馬を重ねない。
    ordinaryFlagStride: 4, // 無名の長柄足軽は四人に一本。隊の幟・武将・自分の組は保つ。
    wholeInfantrySilhouette: true, // 軽い姿へ戻る兵も脚を隠さず、門外で胴だけを浮かせない。
    completeCrowdLegs: true, // 骨入りの遠目の姿にも袴と脛の布を残し、具足の隙間を空洞にしない。
    livingSpearHedge: true, // 門の後列は味方を避けて槍を起こし、構える間も息と押し返しを残す。
    drawTimeUnitParts: true, // 移動・旋回後の骨と逆行列を描く時にそろえ、体の部品や槍が取り残されるのを防ぐ。
    movingHiddenBones: true, // 画面外を歩く兵も、根元が動いた時だけ骨をそろえ、宙に具足を残さない。
    fullTipMatrices: true, // 遠い兵の手首と指も同時に動かし、門口から長い皮膚の帯を伸ばさない。
    variedMarch: true, strideLimit: 1.25, // 歩調をばらし、敗走でも腿と膝を振り上げすぎない。速度は保つ。
    fallPaceSpread: .45, // 同時に討たれた兵も、膝が折れる間を一人ずつずらす。
    groundedFalls: true, settleSideFalls: true, // 横倒しの肩と胴を坂へ寝かせ、土へ埋めない。
    terrainContactFalls: true, settledFalls: true, // 段を下りて倒れた根元と、骨のある兵の腰・胸・頭を土へ戻す。
    groundedFallImpact: true, wetEarthBursts: true, // 着地した時だけ重い音と低い土粒を出す。
    bareFallenHats: true, // 落ちた陣笠に頭巾や首の形を残さない。
    slopeLitter: true, // 笠と落とした武具を、砦の坂に沿って寝かせる。
    crumpledFlags: true, // 片付け後の指物も共有の皺へ。拡大された敷板に戻さない。
    longitudinalSpearFalls: true, // 落ちた長柄の穂先と石突で坂を測る。
    smokeFogFloor: 420, // 筒先の硝煙は残し、遠い列と北へ追う道を全体の白い霞で隠さない。
    muddy: 0.3,
    softEarthCrust: true, // 土塊の陰を塊の周りへ限り、砦と追撃路の裸地に四角い継ぎ目を出さない。
    stableSlopeGrain: true, // 土塁の斑を世界座標でつなぎ、法線の向きで扇状の縞へ縮めない。
    softPathSoil: true, // 道の湿りと草際を連続して混ぜる。
    patchyGround: true, // 広い追撃路にも乾いた土と湿った窪みの斑を残す。
    // 南の住吉口から北上する道。東の枝道は退き口として残す。
    // 公記の追撃先は大坂城戸口。街道を門の二十六メートル手前で途切れさせず、木戸まで通す。
    // 寺内町への枝道は東の土塁の外を回り、既存の木橋へつなぐ。細かな道筋は推定。
    // 地面の道だけを直し、追撃の終点・兵の進路と人数・門の守りは変えない。
    paths: [
      // 公記巻九（四）の住吉口からの後詰。各段の陣位置を道の曲がり角にせず、
      // 南の場外へ続く一本の道とする。道筋は推定。兵の陣位置・進路は保つ。
      // https://ja.wikisource.org/wiki/信長公記
      SETTINGS.quality === 'high'
        ? [[8, 260], [8, 180], [8, 72], [0, 12], [0, T_GATE.z]]
        : [[8, 180], [8, 126], [16, 98], [-8, 72], [0, 12], [0, T_GATE.z]],
      // 四天王寺の回廊跡を枝道で横切らず、中門跡（z=50）の南を回る。
      // 公式沿革の伽藍配置が手がかり。当日の道筋・幅は不明なため推定復元。
      // https://www.shitennoji.or.jp/history.html
      // 高画質の地面の道だけ。東の出撃路と南の後詰道、兵の下知は保つ。
      SETTINGS.quality === 'high'
        ? [[150, 36], [80, 64], [28, 64], [24, 26], [0, 12]]
        : [[150, 36], [72, 26], [0, 12]],
      // 西入口の石鳥居へ、既存の枝道から土の参道をつなぐ。
      // 公式の境内案内を参考にした推定。西入口の開口を通し、塔の基壇の手前へつなぐ。
      // 地面の道だけとし、出撃路・兵の下知・形と材質の数は保つ。
      ...(SETTINGS.quality === 'high' ? [[[24, 26], [24, SHITEN.z + 28], [47, SHITEN.z + 28]]] : []),
      // 文化庁「四天王寺旧境内」の南大門→中門→塔の並びに合わせ、南入口も土の参道で結ぶ。
      // https://kunishitei.bunka.go.jp/heritage/detail/401/1791
      // 当日の路面・道幅は不明なため推定。門の柱間を通し、塔の基壇の南で止める。
      // 既存の東西道へ接続する地面だけの補完。兵の下知・形・材質は増やさない。
      ...(SETTINGS.quality === 'high' ? [[[SHITEN.x, SHITEN.z + 90], [SHITEN.x, SHITEN.z + 74],
        [SHITEN.x, 64], [SHITEN.x, SHITEN.z + 44], [SHITEN.x, SHITEN.z + 34]]] : []),
      // 公式沿革の塔・金堂・講堂の南北軸に合わせ、塔で途切れていた土の通路を堂の間にも示す。
      // https://www.shitennoji.or.jp/history.html
      // 当日の路面・幅は不明なため推定。各基壇の手前で止め、焼け跡の上へ道を通さない。
      // 高画質の地面だけを補い、既存の材質を共用する。兵の進路・人数・戦闘処理は保つ。
      ...(SETTINGS.quality === 'high' ? [
        [[SHITEN.x, SHITEN.z + 24], [SHITEN.x, SHITEN.z + 4]],
        [[SHITEN.x, SHITEN.z - 4], [SHITEN.x, SHITEN.z - 30]],
      ] : []),
      // 公記巻九（四）の荒木村重は木津口の押さえ。南の後詰道とは別の西の道を補う。
      // https://ja.wikisource.org/wiki/信長公記
      // 道筋は推定。既存の持ち場から西の場外へ低地のまま通し、台地の崖・砦の堀は越えない。
      // 地面の道だけで示し、兵・形・材質・毎コマの処理は増やさない。
      ...(SETTINGS.quality === 'high' ? [[[-260, -140], [-190, -140]]] : []),
      [[0, -54], [0, T_GATE.z], [0, -28], [44, -28], [44, -112], [KIDO.x, KIDO.z + 26], [KIDO.x, KIDO.z]],
      ...T_ROADS, ...PEOPLE_PATHS,
      [[KIDO.x, KIDO.z + 26], [52, KIDO.z + 26], [52, KIDO.z - 61], [86, KIDO.z - 61], [86, KIDO.z - 100]],
    ],
    height,
    moveWay: fortMoveWay,
    runnerWay: fortRunnerWay,
    clear: (x, z) => Math.abs(x) < 70 && z > -100 && z < 150 || peopleRoadDistance(x, z) < 6
      || x > 54 && x < 118 && z > KIDO.z - 126 && z < KIDO.z - 36,
    // 砦の庭は城の白い砂利でなく、雨上がりの踏み固めた土（資料との差 10/28：雪の原のように白く光っていた）。主郭も同じ土。
    tint(x, z, h, c) {
      if (!inPoly(SOTO_POLY, x, z)) return;
      const soil = .5 + .5 * Math.sin(x * .37 + z * .21) * Math.cos(z * .29 - x * .13);
      c.setRGB(.31 + soil * .03, .255 + soil * .02, .18 + soil * .015);
      // 10/31 点付け「地面が一様で暗い土」：乾いた黄土・湿った黒土・草の斑を大きく重ねる（値だけ）。
      const dry = .5 + .5 * Math.sin(x * .071 + Math.sin(z * .093) * 2.2) * Math.cos(z * .083 - x * .037);
      const wet = .5 + .5 * Math.sin(x * .113 - Math.cos(z * .079) * 1.9) * Math.sin(z * .127 + x * .05);
      const dryK = Math.min(1, Math.max(0, (dry - .4) / .25)) * .7;
      c.setRGB(c.r + (.5 - c.r) * dryK, c.g + (.4 - c.g) * dryK, c.b + (.26 - c.b) * dryK);
      const wetK = Math.min(1, Math.max(0, (wet - .55) / .25)) * .55 * (1 - dryK);
      c.setRGB(c.r + (.15 - c.r) * wetK, c.g + (.12 - c.g) * wetK, c.b + (.085 - c.b) * wetK);
      const grassK = Math.min(1, Math.max(0, (Math.sin(x * .19 + z * .27) * Math.cos(x * .15 - z * .11) - .35) / .25)) * .55;
      c.setRGB(c.r + (.3 - c.r) * grassK, c.g + (.38 - c.g) * grassK, c.b + (.14 - c.b) * grassK);
    },
    fieldStage: 'seedling',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(x, z) {
      if (x > -40 || z < -80 || z > 170) return 0;
      // 西の囲みも水面から外す。鉄砲隊は回転した隊列の端まで乾かす。
      // 持ち場・足場は推定。兵の位置・人数、周囲の低湿地は保つ。
      if (SETTINGS.quality === 'high' && westFooting(x, z)) return 0;
      // 家の敷地と避難の畦道は乾かす。水田の中へ民を走らせない。
      if (x > -96 && x < -48 && z > 32 && z < 64 || peopleRoadDistance(x, z) < 5) return 0;
      if ((Math.floor(x / 14) + Math.floor(z / 12)) % 3 === 1) return 0;
      const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.7;
    },
    trees: 260,
    tufts: 4200,
    // 市史編纂所「中世・近世の大坂」では、台地以外の多くは戦国期まで低湿地。
    // https://www.oml.city.osaka.lg.jp/page/1146.html
    // 西を東の台地と同じ濃い林にせず、疎らな木立として推定復元する。
    // 固定の木立は水田を避ける処理を通らないため、十二本とも南の乾いた台地へ移す。
    // 形・材質・本数は共用のまま。低画質の配置と、兵の数・道・戦闘処理は保つ。
    treeDensity: (x, z) => (SETTINGS.quality === 'high' && x < -40 ? 0.1 : Math.abs(x) < 80 ? 0.1 : 0.6),
    // 四天王寺の金堂跡・西回廊と出撃路に重なる固定林を、東の伽藍外へ移す。
    // 公式沿革の伽藍配置を手がかりにした補完。七日の植生は不明で、木立の位置は推定。
    // https://www.shitennoji.or.jp/history.html
    // 固定林は道を避ける処理を通らない。十二本の形・材質・本数は保つ。
    groves: [SETTINGS.quality === 'high' ? { x: -12, z: 166, r: 6, n: 12 } : { x: -40, z: 20, r: 10, n: 12 },
      SETTINGS.quality === 'high' ? { x: 96, z: -10, r: 10, n: 12 } : { x: 44, z: -10, r: 10, n: 12 }],
    fleeOut: (x, z, team) => team === 1 && (z < HONGAN.z - 120 || Math.abs(x) > 210),
  },

  waitForPlayer: true, // 動く・構える・打つまで開戦を待ち、無操作で敗退させない。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    yield 1; { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    const W = rt.world;
    // 11/8 critic60 tennoji（一2）：籠城の組の一人は砦の中で馬に乗らない。信長として遊ぶ時（後詰の大将）だけ馬上で出る
    yield 1; if (!rt.G.lord) {
      const P = rt.player;
      // 城戸口までの道は徒歩で追える長さ。追撃でも籠城兵のまま進み、馬上へ自動で替えない。
      if (P.mounted) { rt.army.setMounted(P.u, false); P.mounted = false; P.horse = null; P.loose = null; P.hspd = 0; P.u.pos.y = W.heightAt(P.u.pos.x, P.u.pos.z); }
      P.canRide = P.mayRide = P.u.mayRide = false;
    }
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの湿った田の畦・夏草・倒れた槍と旗（def.timeslip）
    yield 1; const F = rt.flags;
    tennojiSkyline(W);
    // 北は本願寺。共通の昼光は北東から差すため、この戦では南東の昼光へ直す。
    // 時刻は公記に記載がなく推定。光の高さ・強さを保ち、空と兵の影の方角をそろえる。
    // 国立天文台の太陽の方位の解説：https://www.nao.ac.jp/faq/a0109.html
    // 季節の切替で昼光を作り直しても戻らないよう、この戦の世界だけに適用する。
    if (SETTINGS.quality === 'high') {
      const lookOf = W.lookOf;
      W.lookOf = function (key) {
        const look = lookOf.call(this, key);
        // 正午は南、午後は南西。南北だけ反転して午後も東に太陽を残さない。
        // 高度と光量は保ち、既存の方向ベクトルだけを回す。
        if (key === 'noon') {
          look.sunDir.z = Math.hypot(look.sunDir.x, look.sunDir.z);
          look.sunDir.x = 0;
        } else if (key === 'day') {
          // 朝（推定）：夏至前の朝日は東北東から。門の内から南を向く持ち場で、柵と板塀の内の面が真っ黒の逆光にならない（10/28 資料との差）。
          const h = Math.hypot(look.sunDir.x, look.sunDir.z);
          look.sunDir.x = h * 0.93; look.sunDir.z = -h * 0.37;
        } else if (key === 'afternoon') {
          look.sunDir.z = Math.abs(look.sunDir.z);
          if (key === 'afternoon') look.sunDir.x = -Math.abs(look.sunDir.x);
        }
        return look;
      };
    }
    // 庭や追撃路にも同じ足形を敷き詰めない。実際に歩いた足跡は共通の処理で残す。
    // 作り置きの細粒の絵を共有し、この戦の参照だけ替える。土塁にも同じ地肌を使う。
    yield 1; W.groundU.tDirt.value = W.groundU.tBank.value = dirtTex(true, true);
    yield 1; W.groundU.tMud.value = mudTex(true);
    fortGround(rt);
    if (SETTINGS.quality === 'high') {
      // 砦の庭は雨上がりの踏み固めた暗い土、土塁の法は締めた土に草（10/28 資料との差：砂浜のような明るい黄・砂山の土塁）。
      // 形・当たり・絵は共通のまま、この戦の地面の色だけを変える。
      const mat = W.terrain.material, compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey.bind(mat);
      mat.customProgramCacheKey = () => cacheKey() + '|天王寺の庭';
      mat.onBeforeCompile = (sh, renderer) => {
        compile.call(mat, sh, renderer);
        // 砦の土（fortGround）と同じ名の変数を使うので、中括弧で囲んで重ねて宣言しない（宣言が重なると地面の陰影が作れず、雪の原のように白く写った。10/29）。
        sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= col;', `{
          float tnR = length(vec2(vWP.x / 23.0, (vWP.z + 66.5) / 24.5));
          float tnYard = 1.0 - smoothstep(0.9, 1.0, tnR);
          float tnBank = smoothstep(0.86, 0.98, tnR) * (1.0 - smoothstep(1.28, 1.42, tnR));
          float tnL = dot(col, vec3(0.3, 0.55, 0.15));
          // 日なたでも砂浜に見えないよう、庭は灰がかった焦げ茶まで落とし、湿った窪みはさらに暗く（高画質だけが使われる）。
          float tnDamp = smoothstep(0.35, 0.9, sin(vWP.x * 0.31 + sin(vWP.z * 0.23) * 1.7) * cos(vWP.z * 0.27 - vWP.x * 0.13) * 0.5 + 0.5);
          col = mix(col, vec3(tnL) * vec3(0.96, 0.72, 0.48) * mix(0.44, 0.3, tnDamp), tnYard * 0.92);   // 灰でなく、締めた焦げ茶の土（コンクリートの灰に見えていた。10/28）
          // 土塁の法は締めた暗い土に草の斑（明るい砂山に見せない）。
          float tnTuft = smoothstep(0.35, 0.75, sin(vWP.x * 1.7 + vWP.z * 0.6) * sin(vWP.z * 1.9 - vWP.x * 0.5) * 0.5 + 0.5);
          col = mix(col, mix(vec3(tnL) * vec3(0.6, 0.5, 0.36) * 0.5, vec3(tnL) * vec3(0.46, 0.6, 0.26) * 0.62, tnTuft), tnBank * 0.9);
          // 柵の外の門前・寄せ手の原も、黄の砂でなく踏まれて締まった暗い土に（門の口から砂浜が覗いていた。10/29）。
          float tnSand = smoothstep(0.0, 0.07, col.r - col.g * 0.9) * smoothstep(0.12, 0.3, tnL) * (1.0 - tnYard);
          col = mix(col, vec3(tnL) * vec3(0.92, 0.72, 0.5) * mix(0.5, 0.36, tnDamp), tnSand * 0.85);
          }
          diffuseColor.rgb *= col;`);
      };
      mat.needsUpdate = true;
    }
    F.step = 0; F.ek = 0; F.ak = 0; F.rescued = true;
    F.fieldRest = { x: GATE_REAR.x, z: GATE_REAR.z };
    // 敗報の最中でも、初めて狙われた時の鉄砲の予告は待たせない。
    rt.volleyWarnT = rt.t - 15; rt.gunWarnT = rt.t - 9;
    rt.reloadCallT = rt.t; rt.encSayT = rt.t;
    yield 1; namuTex();
    // ---- 天王寺砦：原田直政が築いた付城（castles/tennoji.js の縄張り）。外曲輪と主郭の二段、土塁の上の木柵、空堀、物見櫓 ----
    flReset();
    // 狭間の見張りと室内の守りは別の自動配置で、止める。物見櫓の上には明智勢の鉄砲・弓を立て、囲む門徒を撃ち下ろす（11/4 p100 ⑨「櫓から防ぐ」）。
    yield 1; const C = F.C = yield* buildCastlePlanK(rt, { ...TENNOJI_PLAN, kuruwa: TENNOJI_PLAN.kuruwa.map((k) => ({ ...k, sakamogi: [] })) }, { baseHeight: baseTerrain, edgeW: 3, buildTowers: true, interiorGuards: false, towerTeam: 0, team: 0, perchFaction: 'akechi', life: false, floorLook: false });
    yield 1; C.height = height;
    // 柵は味方の物。敵も門へ回し、土塁の上の杭へよじ登らせない。
    yield 1; for (const s of C.walls) if (s && s.seg) { s.team = 0; s.hp = s.maxHp = 1e9; s.noTarget = true; s.wall = true; s.noClimb = true; }
    // 柵の下の土塁は高さ関数に含まれる。別の薄い土の面を重ねると、
    // 曲輪の角や門脇で四角い縁が浮くので、地形そのものを見せる。
    // 外の門は板囲いの渡櫓、主郭は小さな冠木門（細部は推定）
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 11/4 p100：南の門は屋根付きの冠木門にする。門の内の持ち場の真上に櫓門の二階が被さり、画面の上半分をふさいでいた（kaito「真ん中の櫓が画面をふさぐ」）。
    //   上から撃つ守りは、両脇と奥の物見櫓の鉄砲（perch）が受け持つ。
    F.southGate = fortGate(W, T_GATE.x, T_GATE.z, 6.4, false, true);
    yield 1; rt.scene.add(F.southGate, fortGate(W, T_HONGATE.x, T_HONGATE.z, 4.8));
    // 外曲輪：兵舎（長屋）・兵糧の俵・焚き火。主郭：明智の本陣（陣幕）と陣屋
    yield 1; F.houses = yield* fortHousesK(rt);
    yield 1; yield* fortFieldLifeK(rt);
    yield 1; fortBankGrass(rt);
    yield 1; fortSiegeView(rt);
    yield 1; kakoi.install(rt, { march, spent });   // K361 四方の囲み（幟の林・四方の鉄砲・柵への寄せ・地図の輪）
    // 10/31 採点68 手本の白壁：持ち場から見える南の口の両脇と斜めの辺は、木柵を隠して狭間の土塀に（当たりは元の柵のまま）。
    yield 1; for (const s of C.walls) if (s?.seg && s.mesh && (s.seg[1] + s.seg[3]) / 2 > -53) s.mesh.visible = false;
    yield 1; for (const seg of [[-22, -52, -12, -43], [-12, -43, -3.4, -43], [3.4, -43, 12, -43], [12, -43, 22, -52]]) {
      // 土塁の肩で高さが揺れ、一間ごとに段になって笠が浮いた。辺ごとに足もとを一つに揃え、低い所は壁を土へ埋める。
      yield 1; let lo = Infinity, sum = 0;
      for (let i = 0; i <= 10; i++) { const y = W.heightAt(seg[0] + (seg[2] - seg[0]) * i / 10, seg[1] + (seg[3] - seg[1]) * i / 10); lo = Math.min(lo, y); sum += y; }
      // 11/2 史実：付城の塀は白漆喰・瓦にせず、砂利を塗り込めた土壁に板葺の笠と狭間（dobei の既定）。
      rt.scene.add(dobei(W, seg, { baseY: lo - .15, h: 2.2 + sum / 11 - lo }));
    }
    rt.scene.add(tawara(W, -10, -63, 0.4, 6), tawara(W, 10, -73, -0.3, 5), campfire(W, -9.5, -58.95), campfire(W, 8, -56));
    // 囲まれて数日の砦（資料との差 10/28）：門の内の両脇に竹束を立て並べ、陣屋の脇に兵糧の俵と樽・箱を積む。門の通り道は空ける。
    // 竹束の形は fortFieldLife の門の束。矢玉を受ける当たりは前の三束と同じ場所に残す。
    yield 1; for (const [x, z] of [[5.4, -47.4], [7.3, -47.8], [9.2, -48.2]]) Object.assign(solidRect(x, z, 1.9, 0.6, Math.PI), { missileH: 1.7, missileType: 'wood' });
    // 持ち場から見える門の内の東に、兵糧の俵の山と樽・箱。陣屋の脇の蓄えと同じ物を、入城の道から外して積む。
    rt.scene.add(tawara(W, 12.9, -47.9, .6, 6));
    extScatter(rt.scene, 'barrel', [{ x: 14.6, z: -49.4, rot: .3 }, { x: 11.3, z: -49.9, rot: 1.1 }], W);
    extScatter(rt.scene, 'box_a', [{ x: 14.9, z: -47.3, rot: .6 }], W);
    extScatter(rt.scene, 'sack', [{ x: -12.5, z: -61.5, rot: .4 }, { x: -12.9, z: -62.6, rot: 1.2 }, { x: 12.3, z: -71.2, rot: 2 }], W);
    yield 1; extScatter(rt.scene, 'barrel', [{ x: -13.2, z: -64.4 }, { x: 12.8, z: -74.4, rot: .5 }], W);
    extScatter(rt.scene, 'box_a', [{ x: 13.4, z: -69.6, rot: .3 }], W);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    rt.scene.add(jinmaku(W, 7, -70, 5, 2, 3), shogi(W, 5, -71, 0, { gunbai: true }),
      hatazao(W, -10, -74, 0, 4, 'akechi'));
    // 旗：門の左右・主郭・櫓の脇（織田と明智の幟）
    for (const [x, z, k, h] of [[-5, -40, 'oda', 6], [5, -40, 'akechi', 6], [-10, -71, 'akechi', 6], [8, -71, 'oda', 6], [-19, -51, 'oda', 5], [19, -80, 'akechi', 5], [0, -88, 'oda', 6]]) rt.scene.add(nobori(W, x, z, k, h));
    // 空堀の外の逆茂木（門の前は空ける）
    yield 1; fortAbatis(rt);
    fortSoldiers(rt);
    this.fallenScene(rt);
    // 縄張りの今の様子（nawabari.js）：曲輪の表を小地図・軍議に渡す。守りは織田（team 0）
    F.K = makeNawabari(rt, C, { team: 0, friendTeam: 0, enemyTeam: 1 });
    rt.nawabari = F.K;
    // 大坂の城戸口：板塀と土塁・渡櫓。東奥に堀で区切る寺内町（細部は推定）
    fortHorizon(rt);
    kidoGround(rt);
    const kidoBatch = makeSimpleBatch();
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const sg of [[KIDO.x - 40, KIDO.z - 4, KIDO.x - 4, KIDO.z], [KIDO.x + 4, KIDO.z, KIDO.x + 36, KIDO.z - 6]]) {
      yield 1; const len = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]);
      const nx = -(sg[3] - sg[1]) / len, nz = (sg[2] - sg[0]) / len;
      yield 1; const fence = yield* castleBoardFenceK(W, sg, { batch: kidoBatch, h: 2.4 });
      yield 1; if (!fence.isBatchedPart) rt.scene.add(fence);
      solidRect((sg[0] + sg[2]) / 2, (sg[1] + sg[3]) / 2, len, .3,
        Math.atan2(-(sg[3] - sg[1]), sg[2] - sg[0]));
      dorui(W, sg, nx, nz, { batch: kidoBatch, w: 2.6, h: .7,
        capEnds: true, closeBack: true });
    }
    yield 1; yield* finalizeSimpleBatchK(rt, kidoBatch);
    yield 1; yield* templeTownK(rt);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.kidoGate = fortGate(W, KIDO.x, KIDO.z, 6.4, true, true);
    F.kidoGate.userData.openGate();
    rt.scene.add(F.kidoGate);
    // ---- 四天王寺：石山合戦の焼亡を反映。位置を保ち、基壇と焼け柱を目印にする ----
    shitennojiRuins(rt);
    // 公記巻九（三）（四）は天王寺付城の守備を記すが、四天王寺伽藍内の織田陣は記さない。
    // https://ja.wikisource.org/wiki/信長公記
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 画質を問わず焼け跡を陣地と見せず、同じ幟を守備兵のいる外曲輪へ移す。
    // 旗の正確な持ち場は推定。小屋・通路を避け、形・材質・本数は保つ。
    yield 1; rt.scene.add(nobori(W, FORT.x - 8, FORT.z + 7, 'oda', 5));
    // 勝鬘院（愛染堂）：四天王寺の北西の小さな堂（周りの伽藍の目印）
    // 砦は勝鬘院と茶臼山の間。距離・堂の細部は推定、北の目印を南へ逆転させない。
    // 11/8 critic60 tennoji（四6）：五月三日に四天王寺の伽藍は焼けた。無傷の堂を立てず、焼け跡と燻る煙で示す
    W.addScorch(26, -118, 6, 5);
    W.addSmokeColumn?.(26, W.heightAt(26, -118) + 2, -118, { size: 1.6, black: true });
    // ---- 西の低地の集落 ----
    yield 1; rt.scene.add((yield* villageK(W, -72, 48, { n: 6, r: 16, seed: 1576 })));
    // 追撃の野の在家と畑（11/11 クラウドさ：砦の北から城戸口までの一キロ近くが、家も畑も無い平らな緑一色だった）。
    // oiuchi.js の「在家に火を掛けて退く」に合わせ、道の両脇の離れた所に小さな集落を三つ置く。
    // 退く門徒・追う後詰の道（x -110〜120）の外に置き、兵の道は塞がない。位置・数は推定。追撃の段まで描かない。
    yield 1; F.oiVillages = yield* kMap([[-150, -420, 0.3, 1577], [155, -650, -0.4, 1578], [-145, -860, 0.1, 1579]], ([x, z, rot, seed]) => {
      const v = village(W, x, z, { n: 5, r: 20, rot, fields: 6, smoke: 0, seed });
      v.visible = false; rt.scene.add(v); return v;
    });
    // 砦に籠もる明智・佐久間信栄の手
    yield 1; F.ake = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 6, name: '明智光秀の手', anchor: { x: 0, z: -54 }, facing: 0, width: 12, aggro: 10, noRout: false },
      // 門口を受ける槍を厚くする。総数は変えず、鉄砲は後ろの別隊と合わせる。
      dress([{ type: 'busho', n: 1, o: { name: '明智光秀', invuln: true, horse: false } }, { type: 'samurai', n: 1, o: { name: '佐久間信栄', invuln: true, horse: false, hat: 'hachimaki' } }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 2 }, { type: 'gun', n: 2 }], ODA));
    // ---- 三段の後詰。南の住吉口から北へ進む。信長本人は先手の足軽に交じる ----
    yield 1; F.nobu = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 6, name: '先手に交じる信長の手', anchor: { x: 4, z: 80 }, order: 'hold', facing: Math.PI, width: 14, aggro: 12, noRout: false },
      // 信長公記の先手の足軽に交じる姿。名のある将は馬上（AY7・kaito 11/3）。
      dress([{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 2 }, { type: 'gun', n: 2 }], ODA));
    yield 1; F.nobuU = F.nobu.units[0];
    // 公記では信長の手は門徒を切り崩して砦へ入った。士気の数字だけで背を向けて負けにせず、本当に討ち減らされた時だけ崩れる（bot の半分がここで負けていた 10/28）
    F.nobu.noRout = true;
    // 信長公記：信長は足に鉄砲傷を受けても下知を続けた。深手で陣の奥へ退かせない。
    F.nobuU.onWound = () => {
      F.nobuU.hp = Math.max(F.nobuU.hp, F.nobuU.maxHp * 0.3);
      // 合図より先に実弾を受けても、足の傷による遅れを一度だけ付ける。
      if (!F.nobuWounded) { F.nobuWounded = true; F.nobuU.speed *= 0.85; F.nobuU.run *= 0.85; }
      if (F.nobuShotSaid) return;
      F.nobuShotSaid = true;
      // 先に傷を受けた時も、知らせだけで済ませず射手の位置から硝煙を出す。
      // 出来事の記録だけでは煙は描かれない。既存の煙を使い回す。
      const gun = F.gunA?.units.find((u) => u.type === 'gun' && u.alive && !u.fleeing && !u.woundOut);
      if (gun) {
        const dx = F.nobuU.pos.x - gun.pos.x, dz = F.nobuU.pos.z - gun.pos.z;
        const length = Math.hypot(dx, dz) || 1;
        F.gunSmoke?.emit(gun.pos.x, gun.pos.y + 1.4, gun.pos.z, dx / length, dz / length, 4);
        battleEvent(rt, EVENT_VOLLEY, gun.pos, F.gunA, 1, true, '本願寺の鉄砲が信長を撃つ');
      }
      rt.army.play?.('gun', gun?.pos || F.nobuU.pos, 1);
      rt.say('足軽', '殿が撃たれた！　ひるむな、続け！', 3);
      rt.after(3.5, () => { if (!F.ending && !rt.over && rt.player.u.alive && F.nobuU.alive) rt.say('織田信長', 'この傷で退きはせぬ。かかれ！', 3); });
    };
    yield 1; F.saku = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 6, name: '一段目・佐久間と若江衆', anchor: { x: -8, z: 72 }, order: 'hold', facing: Math.PI, width: 12, aggro: 10, noRout: false },
      // 名のある将は馬上（AY7）。砦の曲輪の中（籠城の明智・信栄）だけ徒。
      dress([{ type: 'samurai', n: 1, o: { name: '佐久間信盛', invuln: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 1, o: { name: '松永久秀', invuln: true } }, { type: 'samurai', n: 1, o: { name: '細川藤孝', invuln: true } }, { type: 'ashigaru', n: 6 }, { type: 'bow', n: 2 }], ODA));
    yield 1; F.taki = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 6, name: '二段目・滝川らの手', anchor: { x: 16, z: 98 }, order: 'hold', facing: Math.PI, width: 12, aggro: 10, noRout: false },
      dress([{ type: 'samurai', n: 1, o: { name: '滝川一益', invuln: true, hat: 'kabuto_w' } }, { type: 'samurai', n: 1, o: { name: '羽柴秀吉', invuln: true } }, { type: 'samurai', n: 1, o: { name: '丹羽長秀', invuln: true } }, { type: 'samurai', n: 1, o: { name: '蜂屋頼隆', invuln: true } }, { type: 'samurai', n: 1, o: { name: '稲葉良通', invuln: true } }, { type: 'samurai', n: 1, o: { name: '氏家左京助', invuln: true } }, { type: 'samurai', n: 1, o: { name: '安藤守就', invuln: true } }, { type: 'ashigaru', n: 5 }, { type: 'bow', n: 1 }, { type: 'gun', n: 2 }], ODA));
    yield 1; F.oda = [F.nobu, F.saku, F.taki, F.ake];
    // 公記では先陣の佐久間・松永と二番の滝川らは門徒を押し崩した。士気の数字だけで背を向けず、討ち減らされた時だけ崩れる（bot の負けの多くがここ 10/28）
    F.saku.noRout = F.taki.noRout = true;
    // 将も実際の傷で退く。味方だけの威力・守りの上乗せはしない。
    yield 1; for (const g of F.oda) {
      yield 1; g.defMult = 1; g.dmgMult = 1; g.yariRanks = 3;
      for (const u of g.units) if (u.invuln) u.allyOk = true;
    }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad(RELIEF(rt) ? { x: -1, z: 83 } : { x: 9, z: -50 }, Math.PI, [{ kind: 'spear', n }]);
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 門前の組は後列の索敵を三メートルに絞らず、組頭の近くの敵にも加勢する。
    for (const g of rt.squadGroups) {
      g.formation = 'loose'; g.width = 4; g.spacing = 0.6;
      // 11/18 クラウド 天王寺砦の持ち主（act bot：籠城の段の122〜132秒で組の十五人が総崩れ＝士気0で砦の中を逃げ回り、号令が効かなかった）：
      //   囲まれた砦の中に逃げ場は無い。籠城の組は背を向けず、討たれ・傷で減るだけにする（打って出の段の noRout と同じ）
      g.noRout = true;
    }
    // ---- 砦を囲む本願寺勢 ----
    // 南の囲みは門へ進む道の始点から出す。初戦までの余分な三十メートルを省く。
    // 名の伝わらない侍大将・鉄砲頭は名を付けない（討っても「討ち取ったり」を出さない・AY7）。侍大将は馬上（11/1 C）。
    yield 1; F.ringA = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 6, faction: 'honganji', name: '囲みの門徒', anchor: { x: -8, z: -20 }, facing: fortFacing(-8, -20), order: 'hold', aggro: 16, width: 18, morale: 80, fleeDir: { x: -0.3, z: -1 }, dmgMult: 0.75 },
      dress([{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 2 }], IKKO));
    // 公記巻九（四）は大坂方の鉄砲戦を記す。所属も本願寺にそろえ、雑賀衆とは断定しない。
    yield 1; F.gunA = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 6, faction: 'honganji', name: '本願寺の鉄砲', anchor: { x: 20, z: -6 }, facing: fortFacing(20, -6), order: 'hold', aggro: 40, width: 14, morale: 90, fleeDir: { x: 0.3, z: -1 }, dmgMult: 1 },
      dress([{ type: 'samurai', n: 1, o: {} }, { type: 'gun', n: 6 }], SAIKA));
    // 門の口から南西の原を見ると、囲みの門徒の群れが土塁の外に詰めて見える（10/29 採点：門の外の原が空いていた）。人数と位置は推定。
    F.ringW = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 4, faction: 'honganji', name: '西の囲みの門徒', anchor: { x: -32, z: -36 }, facing: fortFacing(-32, -36), order: 'hold', aggro: 9, width: 16, morale: 80, fleeDir: { x: -1, z: 0.3 }, dmgMult: 0.75 },
      dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 7 }, { type: 'bow', n: 2 }], IKKO));
    // 10/30 採点：開戦25秒の画面は門内の味方の背と空の原だけだった。門の外、遊び手の前十三〜二十一歩で、
    //   門から突いて出た明智の手と、門前に詰めた門徒が、開戦すぐから押し合い斬り合う。人数・位置は推定。
    //   門内（insideGate）の外なので陥落の数え・勝ち負けの数えには入れない。遠くの本物の兵を減らし、総数は二百五十人以内のまま。
    yield 1; F.gateSally = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'yari', guard: true, guardLeash: 4, name: '門外へ突いて出た明智の手', anchor: { x: 0.5, z: -37.5 }, order: 'hold', facing: 0, width: 8, spacing: 0.9, seekRange: 7, aggro: 7, noRout: true },
      // 11/19 K365 指物の照らし（cloud-05・docs/jinmaku_sashimono_1119.md）：明智の手なので明智光秀の手・砦の幟と同じ桔梗（前は織田の木瓜）
      dress([{ type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 13 }], { ...ODA, flag: 'akechi' }));
    yield 1; F.gateMob = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 3, faction: 'honganji', name: '門前に詰めた門徒', anchor: { x: 0.5, z: -31.5 }, facing: Math.PI, order: 'hold', seekRange: 7, aggro: 7, width: 8, spacing: 0.9, morale: 90, fleeDir: { x: -0.3, z: 1 }, dmgMult: 0.6 },
      // 11/18 エ四：act bot「7分で4人・斬り合う相手が少ない」（五回続けて同じ）。門前の門徒の足軽を十四→十八人に。
      dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 18 }], IKKO));
    F.gateMob.noRout = true;   // 最初の四十秒は崩れず門前で組み合う（update で解く）
    // 12/14 天王寺の持ち主（後詰の側の足軽・act bot --mobile：本人が住吉口〈百m 外〉に居る間、携帯の兵の上限の間引き〈TENNO_TOUCH〉が門の前の二組を六人まで外し、
    //   破る段に懸かる敵が居なかった）：足軽の版は、後詰へ懸かるこの二組を間引かない（u.keep）
    yield 1; if (RELIEF(rt) && !rt.G.lord) for (const g of [F.ringA, F.gateMob]) for (const v of g.units) v.keep = true;
    // ---- 大軍（軽い作り）：砦を囲む本願寺勢、遠くの石山本願寺 ----
    // 備の表の実名は保ち、軽い兵に同名の大将を重ねて描かない。
    const hosts = rosterBuild(rt, JIN.map((plan) => ({ ...plan, sonae: plan.sonae.map((s) => ({ ...s,
      general: '配下（名は不明）',
      // 門徒の後ろまで背旗を敷き詰めず、既存の人数を少し広い持ち場へ散らす。
      ...(plan.team === 1 ? { host: false, kind: s.kind || 'spear', w: (s.w || 14) * 1.6, d: (s.d || 10) * 1.7 } : {}),
    })) })));
    // 遠すぎて形を省いた備には、描く兵も歩調や列の幅もない。
    // 名簿の備は残し、砂埃と幟は実体のある備だけに付ける。
    yield 1; F.hostE = Object.values(hosts[1]).filter((host) => host.army.n > 0);
    this.scatterHosts(rt);
    const goeido = dou(W, HONGAN.x, HONGAN.z, 16, 10, 0.3, { h: 4.2 });
    rt.scene.add(goeido, hut(W, HONGAN.x - 26, HONGAN.z + 12, 10, 7, 0.3, { h: 3.8, wall: 0x7a5a3c, roof: 0x3a3430 }));
    if (SETTINGS.quality === 'high') {
      // 興正寺史話「御堂建立」は天文十一年の阿弥陀堂建立を記す。
      // https://www.koshoji.or.jp/shiwa_108.html
      // 御影堂一棟だけにせず両堂を示す。位置・寸法・屋根の形は推定復元。
      // 城戸口より奥に置き、既存の堂の形と材質を共用する。準備時だけ複製。
      // 束ねた形（BatchedMesh）は複製できない（戦が始まらなかった 10/28）。同じ作りで一棟建てる
      const x = HONGAN.x - 38, z = HONGAN.z - 24, amidado = dou(W, x, z, 16 * .85, 10 * .85, 0.3, { h: 4.2 });
      yield 1; rt.scene.add(amidado);
      solidRect(x, z, (16 + 3.4) * .85, (10 + 3.4) * .85, .3).civilianSite = 'temple';
    }
    for (const [x, z] of [[HONGAN.x - 10, HONGAN.z + 22], [HONGAN.x + 12, HONGAN.z + 20]]) rt.scene.add(nobori(W, x, z, HONGAN_FLAG, 7));
    rt.scene.add(tawara(W, 16, 140, 0.3, 5));
    // 南の救援三段目。信長本人は先手へ出る。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 公記巻九（四）は三段目を馬廻とし、信長は先手の足軽に交じると記す。
    // https://kininaruart.com/artist/shincho/n9.html
    // 高画質では後ろの常設陣に個人の馬印を重ねず、既存の織田の幟で馬廻の持ち場を示す。
    // 当日の馬印の所在は不明。兵・陣幕・道具・移動の下知はそのまま使う。
    yield 1; F.honjin = yield* campK(rt, { x: 8, z: 126, facing: Math.PI, team: 0, faction: 'oda', mon: 'oda', noUma: SETTINGS.quality === 'high', guard: 15, reserve: 0, runTo: { x: -8, z: 72 } });
    yield 1; F.honjin.guard.name = '三段目・信長の馬廻';
    F.honjin.guard.guard = true; F.honjin.guard.guardLeash = 6;
    march(F.honjin.guard, [[8, 126]], 'hold', Math.PI);
    // 公記同条は敵の将名と指揮系統を記さない。城戸口の控えは氏名不明の将として補う。城戸口の後ろに置き、前の斬り合いには出さない。
    // 金扇の馬印も同条では確認できない。共通の陣が自動で置く印を借りず、既存の幟を目印にする。
    // 控えの背旗もそろえる。共通の門徒の装いは本願寺と同じ配色で、旗だけが違う。
    yield 1; F.ehon = yield* campK(rt, { x: SHIMO.x, z: SHIMO.z, facing: 0, team: 1, faction: SETTINGS.quality === 'high' ? 'ikko' : 'honganji', mon: HONGAN_FLAG, noUma: true, armor: 0x3a342c, general: { name: '下間頼廉', hat: 'kabuto_m', haori: 0x4a4236 }, guard: 15, reserve: 0, runTo: { x: KIDO.x, z: KIDO.z + 30 } });
    yield 1; F.ehon.guard.name = '城戸口の控え';
    F.ehon.general.keepInvuln = true;
    F.ehon.general.noTarget = true;
    // 下間頼廉：『言継卿記』天正四年五月八日条の「大坂之左右之大将」の一人。城戸口の後ろの控えの陣に馬上で控え、旗本に守られ前へ出ない（AV7）。
    //   総大将の顕如は本願寺の内で、戦場に出さない。
    F.ehon.general.group.guard = true; F.ehon.general.group.guardLeash = 2;
    // 遠い本陣も供回りが増える。一人用の縦一列では後列が背面の陣幕へ詰まるため、幕内の中央を囲んで待つ。
    F.ehon.general.group.anchor.z = SHIMO.z;
    F.ehon.general.group.formation = 'ring';
    F.ehon.general.group.width = 4;
    F.ehon.guard.guard = true; F.ehon.guard.guardLeash = 6;
    yield 1; yield* kCall(this, 'prepare', rt);
    // 軽い三段を、既存の本物の隊へ結ぶ。読む位置は使い回し、新しい兵を足さない。
    yield 1; F.hostLinks = [];
    for (const [id, q] of [['first', F.saku], ['second', F.taki], ['third', F.honjin.guard]]) {
      yield 1; const light = hosts[0][id];
      if (!light) continue;
      const at = { get x() { return q.anchor.x; }, get z() { return q.anchor.z; }, get facing() { return q.facing; } };
      light.follow(() => spent(q) ? null : at, { gap: 0 });
      F.hostLinks.push({ light, q });
    }

    // 城の組み立てで止めた室内兵を、開戦後の自動配置でも戻さない。
    // 門を守る兵が櫓へ移されると、守備の人数と再出撃の隊が食い違う。
    // 井楼の戸口は外の形に含まれる。別の黒い枠を高い床へ足さない。
    for (const I of NAKA.list) if (I.profile === 'yagura') {
      I.guards = [];
      I.hasExterior = true;
    }
    yield 1; rt.world.setTime('day');
    this.setupNotices(rt);
    tennojiGoalBoard(rt);
    rt.setPhase('brief');
    rt.obj('main', RELIEF(rt) ? '信長の先手と住吉口から天王寺砦へ進め' : HI(rt) ? '組を率い、天王寺砦の南の門で寄せ手を防げ' : '天王寺砦の南の門で寄せ手を防げ', 'main');
    if (!RELIEF(rt)) rt.marker('defend', GATE_REAR, '南の門内の槍の列', { h: 3, guideAlways: true, waitGuide: true });
    this.prologue(rt);
  },

  // 準備時だけ既存の形と色を変える。動き・敗走・遠さによる間引きは共通処理を使う。
  scatterHosts(rt) {
    const matrix = new THREE.Matrix4(), color = new THREE.Color();
    for (const host of rt.flags.hostE) {
      const army = host.army;
      // 遠すぎる備えは形を持たない控え。幟の寸法も足さず、共通の省略を保つ。
      if (!army.U) continue;
      // 四十歩ほどで棒の形へ戻さず、砦の外でも袖・脚のある中景の形を保つ。
      // 名簿の備えは距離指定を渡さないので、この戦の準備時にだけ設定する。携帯の段は保つ。
      if (SETTINGS.quality === 'high') army.U.uSplitR = { value: new THREE.Vector2(16, 76) };
      for (const mesh of host.children) {
        if (!mesh.isInstancedMesh) continue;
        const info = mesh.geometry.getAttribute('aInfo'), flags = mesh.geometry.getAttribute('aInfo2');
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          const x = matrix.elements[12], z = matrix.elements[14];
          const seed = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, n = seed - Math.floor(seed);
          matrix.elements[12] += (n - .5) * 1.3;
          matrix.elements[14] += Math.sin(seed) * .65;
          mesh.setMatrixAt(i, matrix);
          // 門徒の持ち槍は長柄一色にしない。穂先までの長さだけを変え、背丈は保つ。
          // 体と旗の複製へ同じ値を渡す。準備時だけ既存の属性を書き替える。
          if (info && info.getY(i) === 0) info.setW(i, .9 + n * .3);
          // 背の小旗は八人に一人ほど。大きな幟は残し、人の頭と胴が先に見えるようにする。
          //   12/05 クラウドさ（kaito 12/04「旗（指物）を持っていない兵は無しに」）：既定は間引かない（?sashiall=0 で前）
          if (flags && info && info.getY(i) !== 4 && !SASHI_ALL) flags.setX(i, n < .12 ? flags.getX(i) : 0);
          if (mesh === army.body) mesh.setColorAt(i, color.setRGB(.58 + n * .5, .56 + n * .46, .52 + n * .4));
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (flags) flags.needsUpdate = true;
        if (info) info.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
      // 隊と一緒に動く幟。白い小旗の列に埋もれず、散った人の群れの目印になる。
      // 共通の移動は直下の部品の位置を書き替えるので、幟の持ち場を一段内へ保つ。
      const banner = new THREE.Group();
      banner.add(nobori(rt.world, army.cx - army.hw0 * .6, army.cz - army.hd0 * .7, HONGAN_FLAG, 5));
      host.add(banner);
    }
  },

  // この戦だけの台詞の入口。待っている字幕も見直し、次の戦の準備で元に戻す。
  setupNotices(rt) {
    const F = rt.flags, hud = rt.hud;
    const original = { say: hud.say, bark: hud.bark, update: hud.update, updateLogEntry: hud.updateLogEntry, reset: hud.reset };
    // 横持ちの細い札でも、入城・道順・敗走の警告を最後まで読ませる。
    const taskStyle = document.createElement('style');
    taskStyle.textContent = tennoji.missionSingleLine ? '' : `
/* 共通の道案内は識別子を二重にして固定配置するため、この戦の欄内配置を優先する。 */
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives#objectives#objectives.keep-combat-task:not(.expand) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; min-width:0 !important; max-width:100% !important;
  height:auto !important; max-height:none !important; flex:0 0 auto !important;
}
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list,
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) li.cur .obj-text {
  display:block !important;
}
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) li.cur .obj-now,
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) .battle-action:not([hidden]) {
  white-space:normal !important; overflow-wrap:anywhere !important;
  width:100% !important; max-width:100% !important; min-width:0 !important;
  font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.4 !important;
}
html.touch body #hud.tennoji-tasks #battle-notices:not(.choosing):has(#objectives.attack-help:not(.expand)) {
  width:280px !important; max-width:calc(100vw - 176px) !important;
}
#hud.tennoji-tasks #battle-notices:not(.choosing) #objectives:not(.expand) li.cur > small {
  white-space:normal !important; overflow-wrap:anywhere; overflow:visible !important;
  width:100%; max-width:100%; min-width:0; height:auto !important; max-height:none !important;
  box-sizing:border-box;
}
/* よける指の札だけになって、何のために進むか分からなくなるのを防ぐ。 */
html body #hud.tennoji-tasks.dodge-active #battle-notices:not(.choosing) #objectives.keep-dodge-task:not(.expand),
html body #hud.tennoji-tasks.dodge-active #battle-notices:not(.choosing) #objectives.keep-dodge-task:not(.expand) #obj-list,
html body #hud.tennoji-tasks.dodge-active #battle-notices:not(.choosing) #objectives.keep-dodge-task:not(.expand) li.cur .obj-text {
  display:block !important; visibility:visible !important;
}
html body #hud.tennoji-tasks.dodge-active #battle-notices:not(.choosing) #objectives.keep-dodge-task:not(.expand) :is(.battle-action, .victory-condition) {
  display:none !important;
}
html body #hud.tennoji-tasks #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.goal-place):not(.obj-cue) {
  display:block !important;
  font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.4 !important;
}`;
    // 横持ちの会話を二十の字で大きくせず、短い警告と任務を一緒に読ませる。
    taskStyle.textContent += `
/* 開戦の札を読む間は、別の描画層の武将名と命の欄も隠す。閉じれば元へ戻る。 */
html body #hud.tennoji-tasks:has(#intro:not([hidden])) :is(#overlay, #jk-vit, #jk-map, #jk-chap, #jk-prog) {
  visibility:hidden !important;
}
/* 左の操作欄も読む札へ入り込ませない。戦が始まれば既存の配置へ戻る。 */
body:has(#hud.tennoji-tasks #intro:not([hidden])) :is(#side-ctl, #tc-sound, #tc-set) {
  visibility:hidden !important;
}
@media (max-height:500px) and (orientation:landscape) {
  /* 反撃の札で親に付いた移動を持ち越さず、出撃・回避・構えで同じ上端を使う。 */
  html.touch body #hud.tennoji-tasks.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    top:calc(12px + env(safe-area-inset-top, 0px)) !important;
    bottom:auto !important; left:50% !important; right:auto !important;
    transform:translateX(-50%) !important;
    width:280px !important; max-width:calc(100vw - 176px) !important;
    max-height:33vh !important; overflow-x:hidden !important; overflow-y:auto !important;
    justify-content:flex-start !important;
  }
  html body #hud.tennoji-tasks #battle-notices #battle-message > div#subtitle,
  html.touch.tc-low body #hud.tennoji-tasks #battle-notices #battle-message > div#subtitle {
    font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
    line-height:1.4 !important;
  }
}`;
    taskStyle.textContent += `
body:has(#hud.tennoji-tasks) #tc .tb[data-b=guard]:not([hidden]) {
  top:auto !important; bottom:calc(24px + env(safe-area-inset-bottom, 0px)) !important;
}
body:has(#hud.tennoji-tasks) #tc .tb[data-b=guard] .name {
  position:absolute !important; top:auto !important; bottom:11% !important;
  left:0 !important; right:0 !important; margin:0 auto !important;
}`;
    document.head.appendChild(taskStyle);
    hud.root.classList.add('tennoji-tasks');
    const speakers = new Map();
    for (const g of F.fighters) for (const u of g.units) if (u.name) speakers.set(u.name, u);
    for (const g of F.foes) for (const u of g.units) if (u.name) speakers.set(u.name, u);
    const retired = new Set(), generalBack = rt.army.hooks.onGeneralBack;
    rt.army.hooks.onGeneralBack = (u) => { retired.add(u); if (generalBack) generalBack(u); };
    F.warningCalls = { gun: { at: -Infinity, n: 0 }, ring: { at: -Infinity, n: 0 } };
    const gunLines = ['鉄砲がこちらを狙っておる！　物陰へ退け！', '鉄砲の筒先が向いた！　身を低くせよ！', '鉄砲の狙いを外せ！　物陰へ移れ！'];
    const ringLines = ['囲まれた！　敵に向いて構え、味方の列へ退け！', '脇の敵に背を見せるな！　構えて味方へ寄れ！', '退く道を守れ！　味方と一緒に抜けよ！'];
    const silent = () => {
      const u = rt.player.u;
      // 一度深手になった後は、回復しても戦の掛け声を再開しない。
      if (!u.alive || u.woundOut || u.hp < u.maxHp * .3 || rt.result?.down) F.speechStopped = true;
      return !!F.speechStopped;
    };
    const speakerFor = (name) => {
      const u = speakers.get(name);
      return u && (!u.alive || u.woundOut || u.fleeing || u.rearWound || retired.has(u) || u.group?.routed ||
        u.group?.order === 'retreat' || u.group?.order === 'flee') ? '使番' : name;
    };
    const words = (name, text) => {
      if (name === '明智光秀' && /無念/.test(text)) return '南門の守りが薄い！　味方と槍を揃えよ！';
      if (/木津で織田勢を退けた/.test(text)) return '木津では勝ったぞ。砦も押せ！';
      if (name === '使番' && /内からも突いて出る/.test(text)) return '後詰じゃ！　内からも突くぞ！';
      return text;
    };
    const safety = (text) => rt.player.u.alive && !rt.player.u.woundOut && !rt.over &&
      /構え|矢玉|鉄砲|物陰|傷を縛|傷が深|囲まれ/.test(text);
    hud.say = function (speaker, text, dur, urgent, detail) {
      if (tennoji.missionSingleLine) return false;
      if (silent() && !safety(text)) return false;
      const accepted = original.say.call(this, speakerFor(speaker), words(speaker, text), dur, urgent, detail);
      // 字幕で待たせるのは三件まで。あふれた声も会話の記録には残す。
      while (this.subQ.length > 3) { this.subQ.shift(); this.subDrop = true; }
      return accepted;
    };
    hud.bark = function (text, warn) {
      if (tennoji.missionSingleLine) return;
      // 一隊の敗走を追撃の下知にせず、籠城・救援・入城の間は門の持ち場を保つ。
      if (!F.ending && !rt.over && !RELIEF(rt) && F.step < 3 &&
          /敵が背を見せた！.*追え|敵が崩れた！.*押せ|弾込め.*詰めよ|撃ち終えた.*寄せよ/.test(text))
        text = '敵が退いても門を出るな。味方と槍を揃えよ！';
      if (/敵が退いても堤を下りるな/.test(text))
        text = F.step < 3 ? '敵が退いても門を離れるな。備えを保て！'
          : F.step === 3 ? '味方の列と進め。一人で敵を追うな！'
            : '城戸口で止まれ。木戸の内へ踏み込むな！';
      // 籠城中の守備兵の移動を、まだ下知待ちの後詰の到着と呼ばない。
      if ((F.step === 0 || F.step === 2.5 || F.step === 2) && /(?:[左右]手|後ろ|前)から味方が来るぞ/.test(text)) {
        // 普段の持ち場への移動で警告札を埋めず、接触を避ける必要がある時だけ知らせる。
        if (!warn) return;
        text = '門内の味方が持ち場へ寄るぞ！';
      }
      // 敗走した一隊の声を、砦全体への退却命令と取り違えさせない。
      if (!F.ending && !rt.over && /^味方の侍「/.test(text) &&
          /退き口を守れ|固まって退け|殿を残して下がれ|無駄死にするな|負傷の者を担げ/.test(text))
        text = '味方の一隊が退く！　残る者は列を守れ！';
      if (silent() && !(warn && safety(text))) return;
      // 筒先・一斉射と、二段階の囲みを、それぞれ同じ八秒の枠にまとめる。
      const key = /鉄砲.*(?:狙|構え)|筒先|火蓋/.test(text) ? 'gun'
        : /囲まれ|左右.*敵|脇にも|退き口をあけろ|左右へ回られ|横へ回られ/.test(text) ? 'ring' : null;
      if (key) {
        const call = F.warningCalls[key];
        if (rt.t - call.at < 8) return;
        call.at = rt.t; call.n++;
        const lines = key === 'gun' ? gunLines : ringLines;
        text = lines[call.n < 3 ? 0 : 1 + (call.n - 3) % 2];
        if (key === 'gun' && F.step >= 3) {
          // 野へ出た後は、物陰のない進路へ「物陰へ移れ」と命じない。
          // 北へ向かう任務と両立する、射線を外す動きを知らせる。
          text = '鉄砲だ！　筒先の正面を避け、味方と進め！';
        } else if (key === 'gun' && !RELIEF(rt) && F.step < 3) {
          const u = rt.player.u;
          const hurt = u.hp < u.maxHp * .5 || rt.player.treatmentLeft > 0 && u.wounds?.bleed > .0001;
          if (hurt) {
            const way = fortMoveWay(rt.army, u, SHELTER);
            text = Math.hypot(u.pos.x - SHELTER.x, u.pos.z - SHELTER.z) <= 2
              ? '鉄砲だ！　護衛の後ろで身を隠せ！'
              : `鉄砲だ！ ${gateDirection(rt, way)} 奥の護衛へ退け！`;
          } else {
            text = inPoly(SOTO_POLY, u.pos.x, u.pos.z)
              ? '鉄砲だ！　門柱の陰へ！'
              : `鉄砲だ！ ${gateDirection(rt, GATE_REAR)} 門内の物陰へ退け！`;
          }
        }
        if (key === 'ring' && !RELIEF(rt) && F.step < 3) {
          const at = rt.player.u.hp < rt.player.u.maxHp * .5 ? SHELTER : GATE_REAR;
          const way = at === SHELTER ? fortMoveWay(rt.army, rt.player.u, SHELTER) : at;
          const direction = gateDirection(rt, way);
          text = direction === 'ここ'
            ? at === SHELTER ? '囲まれた！　護衛の後ろで身を隠せ！' : '囲まれた！　門内で味方と構えよ！'
            : `囲まれた！ ${direction} ${at === SHELTER ? '奥の護衛へ退け' : '門内の味方へ退け'}`;
        }
      }
      const result = original.bark.call(this, text, warn);
      // 重傷になった時に、既に出した掛け声も札から外せるようにする。
      if (this.notices) for (const item of this.notices.queue) if (item.text === this.terse(text)) item.tennojiVoice = !warn;
      return result;
    };
    hud.updateLogEntry = function () {
      original.updateLogEntry.call(this);
      // 記録は残す。未読を読んだことにせず、入口の数だけ三件で止める。
      if (!this.logEntry.hidden) {
        // 携帯の数字だけの釦も、何を開くか分かる二文字にする。読み上げの件数は保つ。
        const before = this.logEntry.textContent;
        const after = /^\d+$/.test(before) ? '報せ'
          : before.replace(/未読(?:の下知・報せ)?(\d+)件/, (all, n) =>
            Number(n) > 3 ? '未読3件以上' : all);
        if (before !== after) this.logEntry.textContent = after;
      }
    };
    hud.update = function (dt, battle) {
      // 合図は聞いた直後だけ補う。携帯の任務札を三十秒も押し広げない。
      for (const o of rt.objectives) if (o.cue && rt.t - o.cueT >= 8) o.cue = '';
      // 決着後は戦の更新が止まるので、退避の札もここで片付ける。
      if (F.shelterShown && (rt.over || F.ending || !rt.player.u.alive)) {
        rt.objRemove('shelter'); rt.unmark('shelter'); F.shelterShown = false;
      }
      // 深手の退避中に、共通の救援札で敵へ引き返させない。警告の期限は保つ。
      if (F.shelterShown && this.notices) for (const item of this.notices.queue) {
        if (/^危ない！.*のそばへ。敵を押し返せ$/.test(item.text))
          item.text = F.step >= 3 ? '味方も押されている。まず列の後ろへ退け' : '味方も押されている。まず護衛の後ろへ退け';
      }
      if (silent()) {
        // 深手でも、構えと退き方の字幕は読み終えるまで残す。
        for (let i = this.subQ.length - 1; i >= 0; i--) if (!safety(this.subQ[i].text)) this.subQ.splice(i, 1);
        if (this.shownLine && !safety(this.shownLine.text)) {
          this.subT = 0; this.shownLine = null; this.shownGoalKey = null;
          window.speechSynthesis?.cancel();
        }
        if (this.notices) for (let i = this.notices.queue.length - 1; i >= 0; i--)
          if (this.notices.queue[i].tennojiVoice) this.notices.queue.splice(i, 1);
      } else {
        for (const line of this.subQ) { line.text = words(line.speaker, line.text); line.speaker = speakerFor(line.speaker); }
        if (this.shownLine && speakerFor(this.shownLine.speaker) !== this.shownLine.speaker) {
          this.subT = 0; this.shownLine = null; window.speechSynthesis?.cancel();
        }
      }
      return original.update.call(this, dt, battle);
    };
    hud.reset = function () {
      taskStyle.remove();
      this.root.classList.remove('tennoji-tasks');
      for (const key in original) this[key] = original[key];
      return original.reset.call(this);
    };
  },

  fallenScene(rt) {
    const A = rt.army, W = rt.world, animate = A.animDeath, ground = A.groundTick;
    A.fadesCorpses = true;   // 12/19：亡骸を薄れさせる戦の印（battle_programs.js が薄れた写しの描き方を支度で組む）
    const axis = new THREE.Vector3(), normal = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0), slope = new THREE.Quaternion();
    const pose = new THREE.Object3D(), inverse = new THREE.Matrix4();
    const poleGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.6, 5);
    poleGeo.translate(0, 0.8, 0);
    const poleMat = litWood({ color: 0x51412c });
    const flagMats = new Map();
    const dispose = W.dispose;
    W.dispose = function () { poleGeo.dispose(); poleMat.dispose(); for (const mat of flagMats.values()) mat.dispose(); if (dispose) dispose.call(this); };
    // 落ち槍は共通の接地を使う。端の高さだけで置き直すと、途中の土塁を貫く。
    let nextGround = 0;
    A.groundTick = function (dt, focus, cam) {
      ground.call(this, dt, focus, cam);
      if (this.time < nextGround) return;
      nextGround = this.time + .5;
      for (let i = this.dead.length - 1; i >= 0; i--) {
        const u = this.dead[i], D = u.death, age = this.time - u.killedAt;
        if (u.isPlayer || u.alive || u.dying || D?.aid || age < 4) continue;
        // 12/25 K440 kaito2 毎時二（kaito 11/20「名のある武将が死んだら、名前の知らせだけでなく遺体を残す」）：全戦の数え直し（k440_corpse_probe.mjs）で、この戦だけ
        //   名のある将（鈴木孫一・城戸口の侍大将）の亡骸が九十秒で 2→0 だった＝この戦だけの薄れの片付けが名のある者も消していた。名のある者は薄れさせず、
        //   共通の決め（army_ground.js trimCorpses：busho は残す・ほかの名のある者は十二まで）に任せる。?k440tn=0 で前
        if (K440_TN && u.name && !u.isSub) continue;
        // 12/23 クラウド 天王寺砦の持ち主（K1343「天王寺で近づくと敵が勝手に消えて戦えない」）：描かずの見張り（_f15_gone_ev）で、本人の三〜十八m で討たれた兵が
        //   四秒で薄れ始め十二秒で消えていた（三百秒に三十六体・皆この片付け）。目の前の亡骸が溶けるのは作り物に見える（共通の決め army_ground.js の F15 と同じ）。
        //   画面の中か本人の三十m 内の亡骸は、数が四十までの間は九十秒まで残し、目を離すか遠ざかってから薄れさせる。?k1223fd=0 で前
        if (UX(u)._tnFadeAt == null) {
          if (TN_FD && age < 90 && this.dead.length <= 40 && (this.corpseInView(u) || this.corpseNear(u, 30))) continue;
          UX(u)._tnFadeAt = this.time;
        }
        const fa = TN_FD ? this.time - UX(u)._tnFadeAt + 4 : age;
        // 討死・任務の数は変えず、描く亡骸だけ四段で薄くする。
        const step = Math.min(4, Math.ceil((fa - 4) / 2));
        this.fadeGround(u.mesh, step);
        if (u.dropped?.parent === this.scene) this.fadeGround(u.dropped, step);
        if (u.hatOff?.parent === this.scene) this.fadeGround(u.hatOff, step);
        // 亡骸を視線に合わせて横滑りさせない。倒れた場所で薄れ、片付ける。
        if (fa >= 12) {
          if (u.dropped?.parent === this.scene) u.dropped.userData.groundFadeAt = this.time;
          if (u.hatOff?.parent === this.scene) u.hatOff.userData.groundFadeAt = this.time;
          this.clearCorpse(i);
        }
      }
    };
    A.animDeath = function (u, dt, near) {
      u.tennojiGrounded = true;
      animate.call(this, u, dt, near);
      const D = u.death, m = u.mesh;
      if (u.gone || D.aid || D.t < 0.9) return;
      axis.copy(up).applyQuaternion(m.quaternion);
      const cx = m.position.x + axis.x * 0.85, cz = m.position.z + axis.z * 0.85;
      // 腰と胸の二点を支える共通の接地を保つ。一点で高さを上書きしない。
      if (u.armR) { aimArm(u.armR, 0.36, 0.95, 0.22); aimArm(u.armL, -0.34, 0.9, 0.18); }
      if (!u.flag) return;
      if (!u.tennojiFlagRig) {
        // 一人につき一度だけ外す。元の竿を体へ残さない。
        const rig = new THREE.Group(); rig.matrixAutoUpdate = false;
        rig.add(new THREE.Mesh(poleGeo, poleMat), u.flag); m.add(rig); u.tennojiFlagRig = rig;
        u.flag.position.set(0, 1.16, 0); u.flag.rotation.set(0, 0, 0);
        // 静止させるだけでは敷板に見える。落ちた幟と同じ共有の皺を指物にも使う。
        this.foldGroundFlag(u.flag);
        u.flag.scale.multiplyScalar(Math.min(1, 1.15 / Math.max(u.flag.scale.x, u.flag.scale.y)));
        const src = muddyFlag(u.flagMat || u.flag.material);
        if (!flagMats.has(src)) {
          const mat = src.clone();
          mat.onBeforeCompile = (sh, renderer) => {
            src.onBeforeCompile(sh, renderer);
            // 地に伏せた四角い布を風で持ち上げ、白い三角の面にしない。
            if (sh.uniforms.uGust) sh.uniforms.uGust = { value: 0 };
            if (sh.uniforms.uFlagStill) sh.uniforms.uFlagStill = { value: 1 };
          };
          mat.customProgramCacheKey = () => src.customProgramCacheKey() + '|tennojiStill';
          flagMats.set(src, mat);
        }
        u.flag.material = flagMats.get(src);
        const look = { ...u.look, pole: false }, key = u.body.userData.lookKey + '|tennojiFallen';
        lodSwap(u.body, bodyGeometry(key, look, true, 'nohead'), bodyGeometry(key, look, false, 'nohead'));
      }
      axis.y = 0; axis.normalize();
      const x = cx + axis.z * 0.85 - axis.x * 0.8, z = cz - axis.x * 0.85 - axis.z * 0.8;
      // 同じ地点の高さと傾きは使い回す。倒れ途中に動いた時だけ五点を測り直す。
      if (D.flagGroundX !== x || D.flagGroundZ !== z || D.flagFloor !== D.floor) {
        const e = 0.6;
        D.flagGroundX = x; D.flagGroundZ = z; D.flagFloor = D.floor;
        D.flagGroundY = D.floor ? u.pos.y : W.heightAt(x, z);
        if (D.floor) normal.copy(up);
        else normal.set(W.heightAt(x - e, z) - W.heightAt(x + e, z), 2 * e,
          W.heightAt(x, z - e) - W.heightAt(x, z + e)).normalize();
        D.flagNormalX = normal.x; D.flagNormalY = normal.y; D.flagNormalZ = normal.z;
      } else normal.set(D.flagNormalX, D.flagNormalY, D.flagNormalZ);
      const y = D.floor ? u.pos.y : D.flagGroundY;
      slope.setFromUnitVectors(up, normal);
      pose.position.set(x, y + 0.04, z);
      pose.rotation.set(-Math.PI / 2, Math.atan2(-axis.x, -axis.z), 0, 'YXZ');
      pose.quaternion.premultiply(slope); pose.updateMatrix(); m.updateMatrix();
      u.tennojiFlagRig.matrix.copy(inverse.copy(m.matrix).invert()).multiply(pose.matrix);
      u.tennojiFlagRig.matrixWorldNeedsUpdate = true;
    };
  },

  prepare: kStep(function* (rt) {
    const F = rt.flags;
    F.fgun = yield* allyGroupK(rt, { fixed: true, fullStrength: true, formation: 'line', guard: true, guardLeash: 3, name: '砦の鉄砲組', anchor: { x: FORT.x, z: FORT.z - 2 }, facing: 0, width: 14, aggro: 4, noRout: false },
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 2 }], ODA));
    // 検使の猪子・大津も籠城した。既存の槍兵の姿と能力で表し、四人の護衛の数は保つ。
    // 主郭の口で二列に並び、休む場所まで敵を引き込み、追い回さない。
    // 共通の加勢・目標への進軍でも南門へ連れ出さず、主郭の守りを保つ。
    F.rearGuard = yield* allyGroupK(rt, { fixed: true, fullStrength: true, ai: false, noAI: true, stay: true, formation: 'yari', guard: false, noRing: true,
      name: '主郭の護衛', anchor: { x: T_HONGATE.x, z: T_HONGATE.z - 1.5 }, facing: 0, width: 2, yariRanks: 2, spacing: 1,
      aggro: 4, noRout: false },
      dress([{ type: 'ashigaru', n: 1, o: { name: '猪子兵介' } }, { type: 'ashigaru', n: 1, o: { name: '大津伝十郎' } }, { type: 'ashigaru', n: 2 }], ODA));
    yield 1; F.ringB = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 6, faction: 'honganji', name: '囲みの新手', anchor: { x: -40, z: -6 }, facing: fortFacing(-40, -6), order: 'hold', seekRange: 70, aggro: 16, width: 12, morale: 90, fleeDir: { x: -1, z: -0.5 }, dmgMult: 1 },
        dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 5 }], IKKO));
    F.siegeW = [];
    for (const [x, z, name, facing, gun] of [[-36, -62, '西の門徒', Math.PI / 2, false], [36, -62, '東の鉄砲衆', -Math.PI / 2, true], [0, -102, '北の門徒', 0, false]]) {
      yield 1; const g = yield* enemyGroupK(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 3, faction: 'honganji', name, anchor: { x, z }, facing, order: 'hold', aggro: 22, width: 12, morale: 95, fleeDir: { x: 0, z: -1 } },
        // 11/17 kaito K361①「360度敵が囲んで鉄砲を浴びせてくる、が無い」：西と北の囲みにも弓と鉄砲を持たせ、四方から砦の内へ撃たせる（人数は推定）。
        dress(gun ? [{ type: 'samurai', n: 1 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 2 }] : [{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'bow', n: 3 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 3 }], gun ? SAIKA : IKKO));
      F.siegeW.push(g);
    }
    // 12/07 kaito（櫓から見て「全然本願寺勢に囲われてない」）：幟の林だけで人がいなかった。砦を一回りする七か所（四方の鉄砲の持ち場 FRONTS と同じ向き・半径六十歩）に
    //   本物の門徒の組を立て、持ち場で構えて砦へ撃たせる（柵へは寄せない・追わない）。後詰が囲みを破れば崩れる。パソコン 七組×十八人・携帯 七組×七人。?tkakoi=0 で前
    F.ringX = [];
    yield 1; if (!/[?&]tkakoi=0/.test(globalThis.location?.search || '')) {
      const RC = { x: 0, z: -66 }, nT = TENNO_TOUCH;
      [[-0.8, 64], [-Math.PI / 2, 60], [-2.25, 62], [Math.PI, 62], [2.25, 62], [Math.PI / 2, 60], [0.8, 64]].forEach(([th, r], i) => {
        const x = RC.x + Math.sin(th) * r, z = RC.z + Math.cos(th) * r;
        const g = enemyGroup(rt, { fixed: true, formation: 'line', guard: true, guardLeash: 4, faction: 'honganji', name: '囲みの門徒', anchor: { x, z }, facing: Math.atan2(RC.x - x, RC.z - z), order: 'hold', seekRange: 30, aggro: 8, width: 14, morale: 80, fleeDir: { x: Math.sin(th), z: Math.cos(th) } },
          dress(nT ? [{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 3 }] : [{ type: 'samurai', n: 2, o: { hat: 'hachimaki' } }, { type: 'gun', n: 6 }, { type: 'bow', n: 2 }, { type: 'ashigaru', n: 8 }], i % 2 ? SAIKA : IKKO));
        g.fire = true; g.noFrontline = true;
        F.ringX.push(g);
      });
    }
    F.last = [];
    const mk = (x, z, name, list) => {
      const g = enemyGroup(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 6, faction: 'honganji', name, anchor: { x, z }, facing: 0, order: 'hold', seekRange: 90, aggro: 10, width: 16, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 1 }, list);
      // 北の本隊は再攻撃を迎える控え。籠城中に南の敵を追い、砦の北柵へ固まらせない。
      g.noAI = true;
      g._banList = list;   // 1/02 競4-2b：書いた人数の表。次の行の _tnFull は開戦の上限 150 で二人に削られた後の数なので、足し直しが空振りしていた
      g._tnFull = g.units.length;   // 12/12 打って出る時の足し直しの元の人数（K1212LR）
      F.last.push(g);
      return g;
    };
    // 本隊と本願寺の鉄砲衆は一度に構える。本隊の後ろには門徒の大軍（軽い作り）
    // 11/6 fix61（一1）：合流の後も本願寺勢は退かず（公記）、北の囲みと城戸口の実兵が味方の後詰より薄く見えた。各組の足軽・鉄砲を足す
    yield 1; mk(-20, -126, '本願寺勢の本隊', dress([{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 2, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 11 }, { type: 'bow', n: 3 }, { type: 'gun', n: 3, o: { flag: HONGAN_FLAG } }], IKKO));
    mk(24, -130, '本願寺の鉄砲衆', dress([{ type: 'samurai', n: 2 }, { type: 'gun', n: 8 }, { type: 'ashigaru', n: 3 }], SAIKA));
    F.last[1]._tnGun = true;   // 12/12 足し直しは鉄砲を六割（K1212LR）
    F.newHand = mk(-76, -120, '本願寺の後備え', dress([{ type: 'samurai', n: 2, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 8 }], IKKO));
    F.kidoG = [];
    const add = (x, z, name, list) => {
      const g = enemyGroup(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 6, faction: 'honganji', name, anchor: { x, z }, facing: 0, order: 'hold', aggro: 20, seekRange: 30, width: 14, morale: 80, fleeDir: { x: 0, z: -1 }, dmgMult: 1 }, list);
      F.kidoG.push(g);
      return g;
    };
    // 11/18 夜 クラウド 天王寺の持ち主（act bot 4回：名のある敵の討ち取り 0。殿の頭が馬上の侍で、本人は馬の上を突き続けた）：
    //   城戸口の殿の頭を徒歩の侍大将にする（名は確かな人に当てず身分で呼ぶ。名乗りの輪には入れない）。人数は変えない
    yield 1; for (const u of add(KIDO.x - 6, KIDO.z + 14, '城戸口の殿の門徒', dress([{ type: 'busho', n: 1, o: { name: '城戸口を守る門徒の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear' } }, { type: 'ashigaru', n: 8 }], IKKO)).units) if (u.type === 'busho') { u.duelDone = true; u.takeNonPlayer = 0.15; kidoHeadHp(u.group); }   // 味方の刃では浅手で退かせず、本人が討てる所に残す
    add(KIDO.x + 22, KIDO.z + 6, '木戸の本願寺の鉄砲', dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 4 }], SAIKA));
    // 11/17 K365（cloud-30・見回り：追撃の段は城戸口まで約一キロを歩くだけで、追い討つ足軽がいない・討ち取りが十六分で六人）：
    //   北の道に退く門徒の群れを一つ置く（二つでは追撃が九分に延び、打ち切りに近かった）。近づくと振り返って槍を合わせ、討ち減らされると崩れて北へ逃げる（追い討ち）。人数と所は推定
    yield 1; F.oiBands = [[34, -420, '退く門徒の殿']].map(([x, z, name]) =>
      enemyGroup(rt, { fixed: true, formation: 'yari', guard: true, guardLeash: 10, faction: 'honganji', name, anchor: { x, z }, facing: 0, order: 'hold', aggro: 18, seekRange: 36, width: 14, morale: 55, fleeDir: { x: 0, z: -1 }, dmgMult: 0.7 },
        dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 7 }, { type: 'bow', n: 1 }], IKKO)));
    F.oiTail = F.oiBands[0];
    F.fighters = [...F.oda, F.fgun, F.rearGuard, F.honjin.guard];
    F.defenders = [F.ake, F.fgun, F.rearGuard];
    // 12/12 08:40 UTC クラウド 天王寺砦の一時間の持ち主（天王寺の関所 点56・味方 100m 11人：描かずの足跡で原田の段〈籠城の前〉の二十二〜六十七秒に、
    //   本願寺の北の囲みの寄せと鉄砲で門の内の明智光秀の手が十八→二人・砦の鉄砲組と番所の裏の守りも〇に。籠城の固さ〈siege の defMult 1.3〉が入る前に砦が空になり、
    //   信長公記の「砦を持ち堪えた」が見えない）：原田の段から籠城の間、守りの三隊を寄せ手の刃と弾にだけ固くする（本人の刃には効かない defMultNpc）。打って出たら戻す。?k1212ake=0 で前
    // 12/13 00:55 UTC クラウド 天王寺砦の一時間の持ち主（天王寺の関所 ✕ 点52・味方の百m 内 31〜72：描かずの足跡で明智光秀の手が原田の段〜籠城の百三十秒に二十一→〇。
    //   討たれ方の多くは柵の外十〜十四m からの矢玉（defMultNpc は刃だけに効く）。柵と土塁の陰の守りなので、本人でない者の矢玉を二分の五に減らす（共通の g.missileCover）。?k1213mc=0 で前
    yield 1; const K1213_MC_OFF = typeof location !== 'undefined' && /[?&]k1213mc=0(&|$)/.test(location.search);
    if (!(typeof location !== 'undefined' && /[?&]k1212ake=0(&|$)/.test(location.search))) for (const g of F.defenders) if (g) { g.defMultNpc = 1.8; if (!K1213_MC_OFF) g.missileCover = 2.5; }
    F.relief = [F.nobu, F.saku, F.taki, F.honjin.guard];
    F.foes = [F.ringA, F.gunA, F.ringB, F.ringW, ...F.siegeW, ...F.last, ...F.kidoG, ...F.oiBands];
    // 門へ寄せる足軽と道を先に用意し、半秒の見回りでは入れ物を増やさない。
    yield 1; F.fortWaves = [F.ringA, F.ringB, ...F.siegeW].map((g) => ({
      g, sent: false, path: [[0, 0], [0, -30], [0, -30], [0, -46], [0, -52]],
    }));
    F.pressure = 0; F.secured = 0;
  }),

  // 五月三日の敗報を短く伝え、五月七日の籠城へ。敗戦の再演や人の筋は入れない。
  prologue(rt) {
    rt.banner('天王寺砦、包囲される', RELIEF(rt) ? '砦の味方が危ない。先手に交じり、救いに向かえ' : '自分は砦の守り手。南の門を守れば、信長の救いが来る');
    rt.after(2, () => {
      if (rt.phase !== 'brief' || rt.flags.ending || rt.over || !rt.player.u.alive) return;
      battleEvent(rt, EVENT_MESSENGER, FORT, null, 0, false, '使番が木津の敗戦を伝える');
      rt.say('織田の使番', RELIEF(rt) ? '木津で原田直政殿が討死！　天王寺砦が囲まれました！' : '木津で敗れました！　本願寺勢が天王寺砦へ来ます！', 4);
      // 原田直政が討たれた木津の方（西）に、焼ける煙を上げる（字でなく景色で敗れた戦を見せる）
      if (!rt.flags.kizuSmoke) rt.flags.kizuSmoke = [[-300, -60], [-330, -20]].map(([x, z], i) => rt.world.addSmokeColumn?.(x, rt.world.heightAt(x, z) + 6, z, { size: 3.6 - i, black: true }));
    });
    rt.after(7, () => { if (rt.phase === 'brief' && !rt.flags.ending && !rt.over && rt.player.u.alive) rt.say(RELIEF(rt) ? '佐久間信盛' : '明智光秀', rt.G.lord ? '木津口は荒木殿に。住吉口から砦を救いましょう！' : (maeKatta(rt, 'iwamura') ? '岩村の夜を守った組じゃな。' : '') + (RELIEF(rt) ? '木津口は荒木が守る。住吉口から殿に続け！' : '木津口は荒木殿が守る。殿が来るまで南門を守れ！'), 4); });   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    // 0〜3分：原田勢を収める段（tennoji/harada.js）。信長で遊ぶ時は後詰の側なので省く
    rt.after(12, () => {
      if (rt.flags.ending || rt.over || !rt.player.u.alive || rt.flags.step !== 0) return;
      if (RELIEF(rt)) return this.siege(rt);
      rt.flags.paceHarada = installHarada(rt, { march, nudgeMarch, spent, inPoly, SOTO_POLY, T_GATE, dress, IKKO, next: () => this.siege(rt) });
    });
  },

  // ① 囲みを突き破る
  breakIn(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step >= 3 || F.breakDone) return;
    if (!rt.G.lord && rt.t < (F.holdBreakUntil || 0)) return;   // 籠城の段（tennoji/yabure.js）が済むまで後詰を待つ
    F.breakDone = true; F.breakGroups = [F.ringA, F.gunA, F.ringB, ...F.siegeW];
    for (const g of F.ringX || []) if (g && !g.routed) { g.fixed = false; g.guard = false; g.order = 'flee'; g.routed = true; g.dest = null; g.focus = null; }   // 12/07 囲みの門徒も後詰に崩れる
    F.step = 1; F.stepT = rt.t; F.secured = 0;
    rt.unmark('reliefWait');
    rt.unmark('hon'); rt.unmark('defend');
    rt.setPhase('break');
    rt.unmark('nobu');
    for (let i = 0; i < 3; i++) rt.unmark('s' + i);
    // 11/17 kaito K361①④：籠城の間、西・東・北の囲みは持ち場から四方の矢玉を浴びせ続ける。後詰が南の囲みへ掛かったら、
    //   残る囲みは北の本隊の方へ崩れて退く（後詰が囲みを打ち破る。南の門前へ寄せて後詰の入城を塞がない）。
    for (const q of F.siegeW) if (!spent(q)) {
      q.ai = false; q.guard = false; q.noRing = true; q.fire = false; q.aggro = 2; q.seekRange = 6;
      const x = q.anchor.x < -10 ? -44 : q.anchor.x > 10 ? 44 : 0;
      march(q, [[x, q.anchor.z], [x, -124]], 'hold', 0);
    }
    rt.banner('三段の後詰', F.gateHelp ? '門前の敵を押し返し、信長の後詰を迎える' : '三千ほどの後詰が、住吉口から攻め寄せる');
    battleEvent(rt, EVENT_REINFORCEMENT, F.nobuU.pos, F.nobu, 0, true, '信長の後詰、囲みへ進む');
    rt.obj('main', RELIEF(rt) ? '先手と共に、南門前の囲みを破れ'
      : HI(rt) ? '組を率い、南の門で信長の後詰が着くまで防げ' : '南の門で、信長の後詰が着くまで防げ', 'main');
    tennojiCue(rt, 'kakari', '法螺と早打ち。後詰がかかる', F.nobuU.pos);
    rt.say(rt.G.lord ? '使番' : RELIEF(rt) ? '織田信長' : '使番', rt.G.lord ? '攻めの合図です！　先手と南の門へ！' : RELIEF(rt) ? '砦の味方を救うぞ！　わしに続け！' : '救いが来たぞ！　門の敵を内から押し返せ！', 4);
    for (const [g, delay, x, gateOffset] of [[F.saku, 0, -8, -6], [F.nobu, 0, 4, 1], [F.taki, 8, 16, 12], [F.honjin.guard, 16, 8, 18]]) {
      rt.after(delay, () => {
        if (F.step !== 1 || F.ending || rt.over || !rt.player.u.alive) return;
        // 先手は門内の敵まで押し、信長は門口へ続く。敵を払う前に全隊を門外で待たせない。
        // 南から各段の道を北上し、土橋の手前で二列を中央へ寄せる。後の二段は間をあける。
        const road = [[g.anchor.x, g.anchor.z]];
        // 三段目は幕内から北へ直進すると奥の陣幕（z=120）へ詰まる。
        // 南の口から出て、楯と炊事場の外を西へ回り、幕の北で救援の道へ戻る。
        if (g === F.honjin.guard) road.push([8, 142], [-8, 142], [-8, 112], [x, 112]);
        road.push([x, 12], [x, -18], [T_GATE.x, -30], [T_GATE.x, T_GATE.z + gateOffset]);
        march(g, road, 'hold');
        // 11/29 06:15 UTC クラウド 天王寺砦の一時間の持ち主（K582 4〜7分・act bot --mobile：後詰の段が61〜88秒で本人の討ち取り0＝後詰が住吉口から門へ歩く間を待つだけ）：
        //   後詰の列は早足（毎秒三・二メートル。追撃の駆け足三・八より遅い）で門へ寄せる。道順・人数・着いた後の下知は同じ
        g.speed = Math.max(g.speed || 0, 3.2);
        // 12/26 14:55 UTC クラウド 天王寺砦の持ち主（14:33 の回・act bot --mobile 1441 の 26・31秒『先手に交じる信長の手』『二段目・滝川らの手』が型=敵が遠く歩けず）：
        //   POSLOG（毎秒）＝合図の二十秒に槍の構え（幅十四）から二列の縦隊へ組み替える間、兵の持ち場との遅れが十m を超え、要が道の先で六〜十五秒待ち（army_groups の tailLag）、
        //   兵は要の後ろの持ち場へ一度南へ下がってから北へ歩き出していた（合図の後に後詰が後ずさりして見える）。組み替えの初めの十秒だけ列の伸びを九m 多めに許し、
        //   要が歩きながら列を組ませる（道・速さ・数・強さは同じ・?k1226cf=0 で前）
        if (!K1226CF_OFF) { g.tailTol = 9; rt.after(10, () => { if (g.tailTol === 9) g.tailTol = 0; }); }
        g.seekRange = 28;
        // 道中の鉄砲は遠い敵へ足を止めて撃たない。列の後ろが残り、後詰が門へ着かなくなる。
        g.fire = false;
        g.onArrive = (q) => {
          q.fire = true;
          // 西の鉄砲や柵の外へ大将を追わせず、近い寄せ手は門前の列で迎える。
          q.ai = false; q.guard = false; q.guardOn = false;
          q.order = 'hold'; q.formation = 'yari'; q.yariRanks = 3;
          q.width = gateOffset <= 1 ? 4 : 6; q.spacing = .8; q.facing = Math.PI;
          // 信長の列は門口を保つ。先手が交戦する遠い敵へ後列まで追い出さない。
          q.aggro = q === F.nobu ? 6 : 18;
          for (const u of q.units) if (u.alive) u.aiT = 0;
        };
      });
    }
    // 後詰が来ても門の槍を外へ出さない。救援の先手が着くまで、内から門口を受ける。
    defendGate(F.ake, T_GATE.x, T_GATE.z - 6);
    // 11/18 19:55 クラウド 天王寺砦の持ち主（act bot 4回とも後詰の段の本人の討ち取り0）：印が明智の槍の列と同じ門の内（三歩後ろ）にあり、
    //   門を奪いに寄せる組は列の穂先で討たれ、本人は列の後ろで五十秒立っていた。印を列の三歩前（門の口の内）へ出す
    rt.marker('join', RELIEF(rt) ? T_GATE : GATE_FRONT, '門内で後詰を迎える', { h: 3, guideAlways: true });
    rt.marker('relief', () => F.step === 1 && F.nobuU.alive ? F.nobuU.pos : null, '門へ進む後詰', { h: 3, noGuide: true, alwaysDistance: true });
    F.ringA.order = 'attack'; F.ringA.onArrive = null; F.ringA.formation = 'yari'; F.ringA.seekRange = 40;
    // 公記巻九（四）の、後詰を鉄砲で防ぐ場面。南から来る先手へ備えを向ける。
    // 隊の細かな持ち場と向きは推定。真東へ固定せず、既存の先手の位置から準備する。
    F.gunA.facing = Math.atan2(F.nobu.anchor.x - F.gunA.anchor.x, F.nobu.anchor.z - F.gunA.anchor.z);
    // 外の後詰と、門内の守備隊で挟む。遠い敵を追わず、門口で槍を届かせる。
    F.ake.seekRange = 6;
    // 12/14 天王寺の持ち主（後詰の側の足軽・act bot 三回とも破る段の本人の討ち取り0。描かずの通し：破る段の六十秒、本人の一番近い敵が40〜99m）：
    //   門の前の囲み（囲みの門徒・門前に詰めた門徒）は門の口に留まり、着く前に明智勢と後詰の先に討たれていた。
    //   公記の「懸け合い」の通り、開戦から居るこの二組が門から打って出て、住吉口から来る先手（本人）へ懸かる。人数・強さは変えず、味方からの傷だけ三割五分に（本人と槍を合わせる前に討たれ切らない）
    if (RELIEF(rt) && !rt.G.lord) {
      const P = rt.player.u;
      for (const [g, x] of [[F.ringA, -5], [F.gateMob, 5]]) {
        if (!g || spent(g)) continue;
        // 12/19 20:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1954 ★★ 32〜39秒 break「着いても六秒」：本人は後詰の列の印（z 79→64）と歩き、門の口の二組は三・四m/秒で百十m を三十秒余り掛けて来た）：
        //   打って出る足を駆け足（四・六m/秒）に（数・強さ・道は同じ・?k1219bs=0 で前）
        g.ai = false; g.guard = false; g.guardOn = false; g.noRing = true; g.fixed = false; g.stay = false; g.speed = /[?&]k1219bs=0/.test(globalThis.location?.search || '') ? 3.4 : 4.6;
        march(g, [[x, -10], [x, 18]], 'attack');
        g.focus = P;
        // 12/20 05:20 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0452・0457・0501 の三本とも段2 の本人の討0。描かずの五秒ごとの跡：門前に詰めた門徒十五人は 41〜51秒に本人の一〜八m に着いたが
        //   十秒で十五→三人に、囲みの門徒九人も本人の三十m 先で 46〜67秒に九→一人に、どちらも周りの先手に討たれ本人の討1）：味方からの傷を三割五分→一割五分に（数・本人への強さ・道は同じ・?k1220tn=0 で前）
        for (const v of g.units) v.takeNonPlayer = /[?&]k1220tn=0/.test(globalThis.location?.search || '') ? 0.35 : 0.15;
        g.dmgMultPlayer = 0.6; g.morale = 100;
        // 12/26 17:00 UTC クラウド 天王寺砦の持ち主（16:27 の回・act bot --mobile 描かず 1635＝71秒〔失〕「信長の隊が退き、救援が崩れた」・本人は討9 で戦い中。
        //   同じ回の 1636-2 は佐久間の先手が十一→三人）：この二組は味方からの傷が一割五分なのに、味方へは元の強さ（門前 0.6・囲み 0.75）で斬るので、
        //   本人の傍を離れると道の同じ筋（x=±5）を歩く信長の手と佐久間の先手を一方的に削っていた。本人への強さ（0.6）・数・道・寄せは同じまま、
        //   味方の兵へ与える傷だけ三割に（受ける傷と釣り合う側へ）。?k1226rd=0 で前
        if (!/[?&]k1226rd=0(&|$)/.test(globalThis.location?.search || '')) g.dmgMult = 0.3;
        if (g === F.ringA) { g.noRout = true; rt.after(45, () => { g.noRout = false; }); }
        rushPast(rt, g, () => F.step === 1, (live) => live.every((v) => Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) > 10), 18, 40);
      }
    }
    // 札（かかれ）が消えてから、門内の明智が呼応する声。
    rt.after(4.5, () => { if (F.step === 1 && !F.ending && !rt.over && rt.player.u.alive) {
      F.southGate.userData.openGate();
      rt.say('明智光秀', '殿の旗じゃ！　門を開け、内から突け！', 3);
    } });
    rt.marker('ra', centerOf(F.ringA), '門前の敵の旗', { red: true, group: F.ringA });
    // 11/18 夜50-21（act bot「斬り合う相手が少なくて退屈」）：描かずに5秒ごとに測ると、後詰の段（約155〜207秒）は南の門の前の囲み（ringA・鉄砲・新手）が
    //   原田勢の段と籠城でもう討たれ切っていて、門の内の本人の十五歩内の敵が 0〜4 人・六歩内は 0 人のまま五十秒、後詰は誰もいない野を歩いて入った。
    //   「門の敵を内から押し返せ」の通り、南の囲みの残り（侍1・足軽8）が門を奪いに土橋から門の口へ寄せ、外から来る後詰と門内で挟む。門の口を塞ぐ間は入城を待つ（threat）。
    if (!RELIEF(rt) && !F.lastPush && F.ringA.units.filter((u) => u.alive && !u.fleeing).length < 4) {
      const g = F.lastPush = enemyGroup(rt, { formation: 'yari', faction: 'honganji', name: '門を奪いに寄せる門徒', anchor: { x: -4, z: -10 }, facing: fortFacing(-4, -10), order: 'hold', aggro: 18, seekRange: 28, width: 8, morale: 80, fleeDir: { x: 0, z: -1 } },
        dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 8 }], IKKO));
      g.ai = false; g.guard = false; g.guardOn = false; g.noRing = true; g.speed = 3.4; g.defMult = 1.3; g.noRout = true;
      march(g, [[-2, -20], [0, -27], [0, -40]], 'attack');
      g.focus = rt.player.u;
      // 12/05 18:00 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_breakprobe2.mjs：この組は (-46,-13) から寄せる道で、
      //   住吉口から来る佐久間の後備え・信長の馬廻の後ろと (-30〜-40,-6〜-18) で斬り合い、門の四十歩より寄れず 151秒に討たれ切った＝本人は門の内で四十秒、敵が来ない）：
      //   籠城の間に西の外 (-31〜-37,-15〜-31) へ回った佐久間の後備え・信長の馬廻の後ろの真ん中を通らないよう、土橋の真南 (-4,-10) から寄せ、
      //   土橋の手前（z>-28）までは道中の後詰に掛からず門へ急ぎ、着いてから元の寄せ（aggro 18・seekRange 28）に戻す。数・強さは変えない（寄せる道は推定）
      rushPast(rt, g, () => F.step === 1, (live) => live.some((v) => v.pos.z > -30), 18, 28);
      // 本人と槍を合わせる前に門の内の明智の列に討たれ切らないよう、味方からの傷を三割に（打って出の押し返す組と同じ）
      for (const v of g.units) v.takeNonPlayer = 0.3;
      // 11/28 クラウド 天王寺砦の一時間の持ち主（K582：act bot --mobile 0836 が212秒の後詰の段で倒れた＝この組の侍が本人を狙い、一太刀42〈床の命の六割×0.42〉を二つ続けた）：
      //   本人に当たる時だけ0.6（床も六割に＝一太刀25前後。数・味方への強さ・本人を狙う寄せは変えない）
      g.dmgMultPlayer = 0.6;
      F.foes.push(g); F.breakGroups.push(g);
      rt.after(40, () => { g.noRout = false; });
      rt.after(3, () => { if (F.step === 1 && !F.ending && !rt.over) { rt.army.play?.('eshout', { x: -30, z: -18 }, 1.3); rt.say('組頭', '南の敵が門へ来るぞ！　後詰が着くまで門を守れ！', 4); } });
      rt.marker('lp', centerOf(g), '門へ寄せる敵の旗', { red: true, group: g });
    }
    rt.marker('ga', centerOf(F.gunA), '鉄砲衆の旗', { red: true, group: F.gunA });
    rt.after(25, () => { if (F.step === 1 && !F.ending && !rt.over && rt.player.u.alive) battleEvent(rt, EVENT_COMMANDER_ADVANCE, F.nobuU.pos, F.nobu, 0, true, '信長が先手に交じり、旗を進める'); });
    // 11/1 kaito の紙：信長は少数で救いに出て、鉄砲で足を撃たれる（必ず）。撃たれても旗を下げず先へ進む。
    if (!rt.G.lord) F.paceFushou = installFushou(rt, { T_GATE, spent });   // 7〜9分：信長、足を撃たれる（この戦の一番の場面）
    rt.after(32, () => {
      const N = F.nobuU;
      if (F.paceFushou || F.ending || rt.over || !rt.player.u.alive || !N?.alive || F.nobuShotSaid) return;
      if (!F.nobuWounded) { F.nobuWounded = true; N.speed *= 0.85; N.run *= 0.85; }
      // 11/21 クラウド 天王寺砦の持ち主（K582：信長で出陣では F.nobuU が本人。筋書きの一撃で本人の命が一度に五割五分へ削られ、
      //   act bot が後の段で倒れていた）：信長で出陣の時は、撃たれた傷を命の一割五分だけにする（足の遅れと台詞は残す）
      N.hp = rt.G.lord ? Math.min(N.hp, Math.max(N.maxHp * 0.3, N.hp - N.maxHp * 0.15)) : Math.min(N.hp, N.maxHp * 0.55); N.lastHitT = 0;
      N.onWound?.();
    });
    // 12/19 17:50 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1711-2 の 32秒「行き先の印に着いても6秒なにも起きない」★★・段 break）：
    //   後詰の足軽の版で、門から打って出た二組が討たれ切った後は、信長の列（印）に並んでも三十秒の下知まで敵が寄らなかった。
    //   本人の二十五m 内に敵が五秒いなければ、西の囲みの新手をその場で懸からせる（数・強さ・道は同じ。早めるだけ。?k1219tb=0 で前）
    F.releaseRingB = () => {
      if (F.ringBOut || F.step !== 1 || F.ending || rt.over || !rt.player.u.alive) return;
      F.ringBOut = true;
      F.ringB.order = 'attack'; F.ringB.seekRange = 70;
      rt.army.play('eshout', { x: -40, z: -6 }, 1.5);
      rt.marker('rb', centerOf(F.ringB), '西の敵の旗', { red: true, group: F.ringB });
    };
    rt.after(30, F.releaseRingB);
  },

  // ② 砦へ入る
  inFort(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    if (rt.resumingCp && !T1226_OFF) { F.paceFushou = null; F.fushouDone = true; }   // 12/26 続きの段の作り直しでは、撃たれる場面は済んだ物とする
    if (F.paceFushou && !F.fushouDone) return;   // 信長が撃たれる場面（tennoji/fushou.js）が済むまで入城を待つ
    F.step = 2; F.stepT = rt.t;
    // 先手が砦へ入ったら、残る鉄砲の備えも砦へ向き直る。射程と威力は変えない。
    F.gunA.facing = fortFacing(F.gunA.anchor.x, F.gunA.anchor.z);
    F.fortWaveAt = rt.t + 20;
    if (!rt.G.lord && !F.nobuWounded) {
      F.nobuWounded = true; F.nobuU.hp = Math.min(F.nobuU.hp, F.nobuU.maxHp * 0.75);
      F.nobuU.speed *= 0.85; F.nobuU.run *= 0.85;
    }
    rt.setPhase('fort');
    for (const id of ['ra', 'ga', 'rb', 'join', 'relief']) rt.unmark(id);
    if (Math.hypot(rt.player.u.pos.x - T_GATE.x, rt.player.u.pos.z - T_GATE.z) < 28) rt.award((t) => t.side.push('救援と門前の囲みを突き破った'), '救援と門前の囲みを突き破った');
    else if (inPoly(SOTO_POLY, rt.player.u.pos.x, rt.player.u.pos.z)) rt.award((t) => t.side.push('砦を守り、救援の開いた道を保った'), '砦を守り、救援を迎えた');
    rt.banner('囲みを破った', '南門内の番所の裏で、信長の兵を迎えよ');
    rt.obj('main', '南門内の番所の裏へ下がり、信長の兵を通せ', 'main');
    // 中央の入城路を空ける。西の番所の裏と長屋の間なら、門の列を見ながら待てる。
    const G = { x: -7, z: -54 };
    rt.marker('gate', K1224BP_OFF ? G : () => breachPin(rt, G), K1224BP_OFF ? '番所の裏へ' : () => breachPin(rt, G) === G ? '番所の裏へ' : '破れ口の門徒', { h: 3, guideAlways: true, guidePriority: 500, guideRadius: 10 });
    // 持ち場は門の幟で示し、地面に輪を描かない。
    for (const [g, x, z] of [[F.saku, -5, -55], [F.ake, 6, -53], [F.nobu, -5, -60], [F.taki, 6, -60], [F.honjin.guard, 0, -63]]) {
      // 入城済みの隊は門外へ戻さない。後列も土橋に沿って二列で通す。
      g.guard = false; g.guardOn = false; g.noRing = true; g.stay = false;
      g.spacing = 0.8; g.roadColumn = true;
      const c = g.center(), entered = inPoly(SOTO_POLY, c.x, c.z);
      // 11/28 14:45 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1432：門の内に既に居た明智光秀の手が、門の内の真ん中 (0,-54) を道の一点に持ったまま
      //   信長の列の通る中で (1,-53) に二十秒立った★）：入城済みの組は真ん中の筋を通さず、その場から持ち場へ直に向かう
      const road = entered ? [[c.x, c.z], [x, z]]
        // 11/28 14:12 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1336・1359：五組が皆 門の内の (0,-54) を通るので、先に着いた明智の列が (0,-52) で待つ間に
        //   信長の手の二十一人が土橋 (3,-38)・門の口 (0,-44) で二十秒詰まった★）：門の口の四歩内で列を分け、そこから各々の持ち場へ向かう（真ん中の筋を空ける）
        : [[c.x, c.z], [0, T_GATE.z + 7], [0, T_GATE.z - 4], [(x + 0) * 0.5, -51], [x, z]];
      march(g, road, 'hold', 0);
      // 土橋を通る間は鉄砲も足を止めない。着いてから撃つ。
      g.fire = false;
      const arrive = g.onArrive;
      g.onArrive = (q) => { q.fire = true; arrive(q); };
    }
    rt.marker('nobu', () => F.nobuU.pos, '入城する信長の旗', { h: 3, noGuide: true });
    rt.after(4, () => {
      if ((F.step === 2 || F.step === 2.75) && !F.ending && !rt.over && rt.player.u.alive && F.nobuWounded) rt.say('足軽', '殿は足に傷を負った！　門の道を空けよ！', 3);
    });
    F.gz = G;
  },

  // 前段の籠城。救援が来る前に三方の寄せを受ける。
  siege(rt) {
    const F = rt.flags;
    if (F.step !== 0 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 2.5; F.stepT = rt.t;
    rt.setPhase('siege');
    rt.unmark('gate'); rt.unzone('gate'); rt.unmark('nobu');
    sfx('kane', 0.8);
    rt.banner('囲まれた', SETTINGS.quality === 'high' ? '本願寺勢が四方から砦へ押し寄せる' : '本願寺勢が三方から砦へ押し寄せる');
    rt.say(RELIEF(rt) ? '佐久間信盛' : '組頭', rt.G.lord ? '先手の列でお待ちを。合図で南の門へ進みます！' : RELIEF(rt) ? '殿は先手におられる。列を保ち、合図で南門へ！' : '南の門を守れ。柵の内で槍を揃えよ！', 4);
    rt.after(8, () => { if (F.step === 2.5 && !F.ending && !rt.over && rt.player.u.alive && !RELIEF(rt)) rt.say('佐久間信栄', '鉄砲を避けよ。門内で寄せ手を払え！', 4); });
    // 11/17 K355（漫画の手がかり：信長の忍び14巻・信長を殺した男2巻の第10話）：急ごしらえの柵の砦で、光秀は長く持たぬ危機を伝える。
    rt.after(15, () => { if (F.step === 2.5 && !F.ending && !rt.over && rt.player.u.alive && !RELIEF(rt)) rt.say('明智光秀', '長くは持たぬ。殿が来るまで守り抜け！', 4); });
    // 近い鉄砲頭の声だけ。史料にない実名や、遠い本陣から届く肉声は足さない。
    rt.after(24, () => {
      const u = F.gunA.units[0];
      if (F.step === 2.5 && !F.ending && !rt.over && rt.player.u.alive && !spent(F.gunA) && u.alive && !u.woundOut && !u.fleeing && rt.distTo(u.pos) < 70)
        rt.say('本願寺の鉄砲頭', '砦の口を狙え！　味方が前に出たら撃つな！', 3);
    });
    rt.obj('main', RELIEF(rt) ? '住吉口で先手の列に並び、攻めの合図を待て' : '天王寺砦の南の門で寄せ手を防げ', 'main');
    // 門の手前で止めず、土橋から門内へ進む。初めの斬り合いを待たせない。
    F.ringA.ai = false; F.ringA.noRing = true; F.ringA.aggro = 18;
    march(F.ringA, [[0, -30], [0, -46]], 'attack');
    F.ringA.seekRange = 32;
    F.fortWaves[0].sent = true;
    F.fortWaveAt = rt.t + 20;
    // kaito 10/31：一手ずつ二十秒おきに寄せない。三方の門徒と囲みの新手を一つの大きな寄せにし、籠城の初めに一斉に押し寄せる。
    if (!RELIEF(rt)) {
      F.siegeFollowupSent = true;
      // 11/17 kaito K361①：西・東・北の囲みまで門へ寄せると、砦の三方が空になり「囲まれている感じがない」。南の手だけを寄せ、ほかは持ち場から撃たせる。
      for (const w of F.fortWaves) if (!w.sent && !spent(w.g) && !F.siegeW.includes(w.g)) sendFortWave(w);
      for (const g of F.siegeW) { g.fire = true; g.seekRange = 60; }
    }
    // 明智の槍を大将の円陣に閉じ込めず、門の内まで進んで迎え撃つ。
    F.ake.order = 'hold'; F.ake.noRing = true;
    // 10/31 遊べる難しさ：門内の守りは柵と土塁を背にした籠城の側。一斉の寄せに二十秒で崩れないよう、受けだけ少し固くする（数は変えない）。
    for (const g of [F.ake, F.fgun, F.rearGuard]) g.defMult = 1.3;
    F.ake.guardLeash = 4;
    // 12/14 後詰の側の籠城は八秒だけ：門の扉のきわ（z−45）へ寄せてすぐ破る段の持ち場（z−49）へ戻すと、扉の裏で列が跳ねた（act bot：明智の手が六歩飛ぶ★★★）。持ち場から破る段の下知を待つ
    if (!RELIEF(rt)) { defendGate(F.ake, 0, T_GATE.z - 2); defendGate(F.fgun, 2, T_GATE.z - 12); }
    for (const g of F.siegeW) g.aggro = 28;
    if (RELIEF(rt)) rt.after(8, () => { if (F.step === 2.5) this.breakIn(rt); });
    // 12/14 天王寺の持ち主（後詰の側の足軽・act bot：門の前の囲みが、後詰の着く前に門外へ突いて出た明智の手に崩され〈囲みの門徒 逃〉、破る段に斬る相手が居なかった）：
    //   足軽の版は門外の明智の手を初めから門内へ引かせ、門の前の二組は味方からの傷を三割五分に（数・強さは変えない）
    if (RELIEF(rt) && !rt.G.lord) {
      if (!spent(F.gateSally)) defendGate(F.gateSally, -2, T_GATE.z - 4);
      for (const g of [F.ringA, F.gateMob]) if (g) for (const v of g.units) v.takeNonPlayer = 0.35;
    }
    else rt.marker('defend', GATE_REAR,
      () => F.pressure > 0 ? '門内の敵を押し返せ' : '南の門内の槍の列',
      { h: 3, guideAlways: true, waitGuide: true, guidePriority: () => F.pressure > 0 ? 500 : 0 });
    rt.marker('reliefWait', F.nobu.anchor, '後詰が来る。持ち場を守れ', { noGuide: true });
    kakoi.start(rt);   // K361：四方の鉄砲・柵への寄せ・後詰の近づき（地図）を動かし始める
    if (!RELIEF(rt)) F.paceYabure = installYabure(rt, { march, spent, dress, IKKO, GATE_REAR });   // 3〜6分：原田討死の報せと西の柵の破れ
    // 11/17 kaito K361③「あとどれぐらい待てばいいか分からない」：字を出さず、南の住吉口の道に後詰の狼煙を上げる。
    //   籠城の間、およそ一分ごとに一本ずつ、前より砦に近い所へ黒い煙が立つ（後詰が近づく）。四本目は後詰の段の少し前。位置と間合いは推定。
    if (!RELIEF(rt)) {
      for (const sec of [6, 20, 34, 48])   // 12/05 籠城の打ち切り五十二秒に合わせて詰めた（8・28・50・72→）  // 11/17 K361 長さ：籠城を詰めたので狼煙の間合いも詰めた（20・80・140・200→）
        rt.after(sec, () => {
          if (F.step !== 2.5 || F.ending || rt.over) return;
          // 11/17 K361③（iMac n-tennoji：南の門の内から南を向くと門の屋根に隠れて煙が写らない）：門の屋根が正面の空を塞いでいた。
          //   後詰の寄せる南東の丘（門から見て左手の空。右上の札・地図に掛からない。tennoji/kakoi.js の RELIEF）に立て、
          //   太く、上にもう一本重ねて高く。狼煙は黒い煙（雲の白に溶けない）
          //   描く遠さ（landmarkViewFar 既定 150m）の内に収めるため、後詰の向きのまま門から 123m→114m の所（囲みの外）に立てる
          const p = kakoi.reliefAt(sec), dx = p.x - T_GATE.x, dz = p.z - T_GATE.z, k = (124 - sec * 0.14) / Math.hypot(dx, dz);
          const sx = T_GATE.x + dx * k, z = T_GATE.z + dz * k;
          kakoi.noroshi(rt, sx, z);   // 霧を受けない黒い煙の柱（世の煙の柱は 110m 先で霧の色に溶けた）
          if (sec === 20) rt.say('物見', '南の住吉口に狼煙！　後詰の合図じゃ', 3);
        });
    }

  },
  // 1/02 iMac JPjoy 七十一本目（競4-2b・紙 docs/specs/k0102_tenno_deban.md）：打って出た先の本隊（書いた二十人）と鉄砲衆（十三人）が二人ずつだった。
  //   sortie の足し直し（?k1212lr）は元の人数を「上限で削られた後の二人」と覚え、席も 150−12 で見るので一人も足していなかった。砦で合流して列を揃える間（本人は砦の内）から、
  //   書いた表に足りない分を北の奥の見えない所へ足す。席が一杯の戦なので一度では揃わず、五秒おきに、打って出て十五秒まで（本人が着く前）だけ試す。?k0102db=0 で前
  foeTasu(rt) {
    const F = rt.flags;
    if (!DEBAN || K1212LR_OFF || F.ending || rt.over || !(F.step === 2.75 || F.step === 3 && rt.t - F.stepT < 15)) return;
    F._tasuOn = (F._tasuOn || 0) + 1;
    const f = Math.min(1, 0.2 + F._tasuOn * 0.2);   // 席が少ないので、書いた人数の四割・六割・八割・全部と、二つの組を同じ割で揃えていく（先の組だけが席を使い切らない）
    for (const g of F.last) {
      if (g === F.newHand || spent(g) || g.routed) continue;
      g.noSleepFar = true;   // これから本人を迎える組。九十m 先で待つ間に、ほかの組の席のためにまた眠らされる（real_focus.js sleepFarFor）のを止める
      F.lastRefill = (F.lastRefill || 0) + debanTasu(rt, g, (g._banList || []).map((e) => ({ ...e, n: Math.ceil((e.n ?? 1) * f - 1e-6) })), { x: 0, z: -1 }, { done: () => { if (!rt.G.lord) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = 0.3; } });
    }
    rt.after(5, () => this.foeTasu(rt));
  },

  // 合流して二段に立て直す。救援後にもう一度籠城を繰り返さない。
  regroup(rt) {
    const F = rt.flags;
    if (F.step !== 2) return;
    F.step = 2.75; F.stepT = rt.t;
    march(F.ake, [[-5, T_GATE.z - 9]], 'hold', 0);
    F.ake.guardLeash = 4;
    rt.say('明智光秀', '殿、よくぞ！　明智の者は南の門内へ集まれ！', 4);
    // 合流した静かな間に、囲みでできなかった手当てをもう一度試せる。
    F.botTreatRetryAt = 0;
    this.foeTasu(rt);
    rt.setPhase('regroup'); rt.unmark('nobu'); rt.unmark('gate'); rt.unzone('gate');
    survival(rt, '天王寺砦を守り、救援と合流した');
    rt.banner('砦で合流', '敵はなお退かず。後詰と砦の兵を二段に立て直す');
    rt.obj('main', '南の門内で明智勢と列を揃えよ', 'main');
    tennojiCue(rt, 'atsumare', '法螺の二声。門内へ集まれ', F.nobuU.pos);
    rt.marker('join', K1224BP_OFF ? F.gz : () => breachPin(rt, F.gz), K1224BP_OFF ? '番所の裏で列を揃えよ' : () => breachPin(rt, F.gz) === F.gz ? '番所の裏で列を揃えよ' : '破れ口の門徒', { h: 3, guideAlways: true, guidePriority: 500, guideRadius: 10 });
    // 門の幟の内で列を立て直す。
    // 入城した兵を同じ地点へ重ねず、門内の二段で待つ。
    for (const g of F.fighters) if (!gone(g) && g.order !== 'path') { g.order = 'hold'; g.onArrive = null; g.formation = 'yari'; g.yariRanks = 3; }
    // 11/17 K365（cloud-26 の見回り：打って出の号令「続け」で組14人中2人しか動かない＝組の多くが籠城で逃げ散り・浅手で下がったまま）：
    //   後詰と合流した所で、本人の組の生きている者を旗のもとへ呼び戻す（逃げた者は戻り、浅手で下がった者は手当てを済ませて列へ）。倒れて手当てを待つ者はそのまま
    for (const s of rt.squad || []) if (s.alive && !s.gone && !s.dying) {
      if (s.fleeing) { s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; }
      if (s.rearWound) s.rearWound = null;
      if (s.woundOut && s.woundOut.t !== Infinity && !s.invuln) { s.woundOut = null; s.noTarget = false; }
      s.target = null; s.atk = null; s.aiT = 0.3 + Math.random();
    }
    // 打って出の間は後詰が後ろにいる。本人の組は崩れて逃げ散らない（見回りの act bot で、打って出の号令の時に組の全員が逃げ・浅手で離れていた）
    for (const g of rt.squadGroups || []) if (g.count) { g.noRout = true; g.routed = false; }
    // 公記巻九（四）：家臣は寡兵を理由に再戦を諫め、信長は敵が近い今を好機とした。
    // 諫言した者の名は同条にない。既存の二つの台詞枠を使い、出撃までの間は延ばさない。
    rt.after(4, () => { if (F.step === 2.75 && !F.ending && !rt.over && rt.player.u.alive) rt.say('家臣', '敵は大軍です。再び攻めるのはお控えを！', 4); });
    rt.after(6, () => { if (F.step === 2.75 && !F.ending && !rt.over && rt.player.u.alive) rt.say(rt.G.lord ? '使番' : '織田信長', rt.G.lord ? '殿、敵は間近です。二段で攻める好機です！' : '敵が近い。天の与えた好機じゃ！　二段で攻めよ！', 4); });
  },

  // ③ 再び打って出る
  sortie(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    for (const g of F.last) g.noAI = false;
    // 12/05 19:05 UTC クラウド 天王寺砦の一時間の持ち主（段1〜4 の本人の討ち取り0〜1）：描かずの通しで打って出の段 191〜252秒、
    //   北の本隊の三組は先に着いた味方の二段に討ち減らされ（本隊 5→2・鉄砲衆 5→0）、本人は三十〜五十歩後ろを歩いて段の討ち取り0。
    //   家臣の版は、北の本隊の三組も味方からの傷を三割に（押し返しの組・門を奪う組と同じ。数・本人への強さは同じ・段の打ち切りも同じ）
    if (!rt.G.lord) for (const g of F.last) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = 0.3;
    // 12/12 18:35 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1806×3・1814・1815＝打って出の段の本人の討ち取り 0〜2、
    //   POSLOG：北の本隊の三組 34人が開戦二十〜四十秒に 13人へ痩せたまま＝携帯の兵の上限（250）の間引きが、遠くで待つこの三組の名の無い兵を外していた）：
    //   打って出る時、上限の空きの内で三組を元の人数まで足し直す（一コマ二人ずつ・見える所には湧かせない spawnGuard・味方からの傷三割も同じ）。?k1212lr=0 で前
    if (!F._tasuOn) this.foeTasu(rt);   // 途中の保存から打って出る段へ直に入った時（砦の合流を通らない）
    if (!DEBAN && !K1212LR_OFF) {
      const capN = Math.min(realCapOf(rt.def) ?? Infinity, MEM_BUDGET.real ?? Infinity, TENNO_TOUCH ? 250 : Infinity);
      let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
      let room = Number.isFinite(capN) ? capN - 12 - n - (rt.army.pendingSpawn || 0) : 40;
      F.lastRefill = 0;
      for (const g of F.last) {
        if (room <= 0) break;
        if (g === F.newHand || spent(g) || g.routed || !g._tnFull) continue;   // 後備えは二十秒待つ間に間引きへ戻るので足さない
        const live = g.units.filter((v) => v.alive && !v.gone && !v.fleeing && !v.woundOut).length;
        const k = Math.min(g._tnFull - live, room);
        if (k <= 0) continue;
        room -= k; F.lastRefill += k;
        const gunN = g._tnGun ? Math.ceil(k * 0.6) : 0;
        const list = dress([...(gunN ? [{ type: 'gun', n: gunN }] : []), ...(k - gunN ? [{ type: 'ashigaru', n: k - gunN }] : [])], g._tnGun ? SAIKA : IKKO);
        const tough = () => { if (!rt.G.lord) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = 0.3; };
        if (rt.army.queueSpawn) rt.army.queueSpawn(g, list, tough); else { rt.army.spawn(g, list); tough(); }
      }
    }
    F.saku.name = '再攻撃の一段目'; F.taki.name = '再攻撃の二段目';
    F.ake.name = '再攻撃の一段目・砦の守備勢';
    F.nobu.name = '再攻撃の二段目・信長の手';
    F.honjin.guard.name = '再攻撃の二段目・馬廻';
    rt.setPhase('sortie');
    F.paceHangeki = installHangeki(rt, { spent });   // 9〜12分：二段で打って出る間の出来事
    rt.unmark('gate'); rt.unzone('gate');
    rt.unmark('join');
    F.sortieClear = false;
    rt.marker('sortieWay', () => sortieWaypoint(rt), () =>
      (sortieWaypoint(rt) === SORTIE_EXIT || sortieWaypoint(rt)?.inner) ? '南門から外へ' : (sortieWaypoint(rt) === SORTIE_NORTH || sortieWaypoint(rt) === SORTIE_FRONT) ? '堀の外を北へ' : '砦の東を回る',
      { h: 3, guideAlways: true, guidePriority: 500 });
    rt.banner('二段で打って出る', '先の隊が敵を押し、後の隊が続く');
    rt.obj('main', HI(rt) ? '組を率い、南門から砦の東を回って北の門徒を討て' : '南門から砦の東を回り、北の門徒を討て', 'main');
    tennojiCue(rt, 'kakari', '法螺と早打ち。二段で出よ', F.nobuU.pos);
    rt.say('佐久間信盛', '攻めの合図じゃ！　南門を出て、東の堀を回れ！', 4);
    for (const q of F.oda) { q.seekRange = 40; }
    // 10/30：打って出た先で侍の三太刀で倒れる事が続いた（bot）。本人の身だけ少し固く保つ
    if (rt.player.u.group) rt.player.u.group.defMult = 1.35;
    for (const g of [F.ake, F.fgun, F.gateSally]) g.defMult = 1;   // 籠城の間だけの固さは、打って出たら戻す
    for (const g of F.defenders || []) if (g) { g.defMultNpc = 0; g.missileCover = 0; }
    for (const x of rt.squad || []) if (x.group) x.group.defMult = 1;
    // 12/25 19:20 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1655＝232秒〔失〕「打って出た二隊が崩れた」：打って出の段に入って六十二秒で、
    //   一段目・二段目が門と土橋を抜ける間に弓と槍で二割五分を割った。本人は門の口で弓を受けて二十五秒、二隊に追い付けなかった）：
    //   打って出の段の間だけ、二隊の兵が敵から受ける傷を六割に（数・敵への強さ・道は同じ。追撃の段で元に戻す・?k1225st=0 で前）
    if (!/[?&]k1225st=0(&|$)/.test(globalThis.location?.search || '')) {
      F._tnSortieTough = [];
      for (const g of [F.saku, F.taki]) if (g && g.units) for (const v of g.units) if (v.alive && v.takeNonPlayer == null) { v.takeNonPlayer = 0.6; F._tnSortieTough.push(v); }
    }
    // 公記巻九（四）の再攻撃は二段。馬廻も後段と同時に出し、三つ目の波にしない。
    // 各段への隊の割り振りと十二秒の間隔は推定。兵数・通る道・戦闘の密度は保つ。
    // 11/16 K337（描かずの通し：打って出た直後、門の口と門外に五十人余りが詰まり、本人の組が三十秒以上 門外の柱ぎわに残った）：
    //   本人と組が先に門を抜けてから、一段目の列を八秒遅れ、二段目を二十八秒遅れで出す（一段目が土橋を渡り切ってから。二段の間合いは十二秒→二十秒・推定）。
    // 11/21 K564：二段目（名のある将7人が馬上）が本人の列に重なり iPhone 高の描く回数463（330秒）。二段目の行き先を東へ十四歩離す。
    for (const [q, x, delay] of [[F.saku, 42, 8], [F.ake, 50, 8], [F.nobu, 42, 28], [F.taki, 64, 28], [F.honjin.guard, 46, 28]]) {
      rt.after(delay, () => {
        if (F.step !== 3 || F.ending || rt.over || !rt.player.u.alive) return;
        // 門では二列に絞る。門外に残る後列を門内へ戻さず、土橋の南端へ合流させる。
        // 門内の隊も中央の口から南へ出て、堀の外へ回り、北へ向かう。
        // 門前から本隊へ直進すると、砦の斜めの柵を横切ってしまう。
        // 門外から始まる道だけでは、後列の持ち場が東西へ伸び、柵と空堀に詰まる。
        // 門内の出発点と中央の道も残し、後列が南門を通る区間をたどれるようにする。
        const road = [[q.anchor.x, q.anchor.z]];
        if (inPoly(SOTO_POLY, q.anchor.x, q.anchor.z)) road.push([T_GATE.x, -52]);
        road.push([T_GATE.x, T_GATE.z + 7], [SORTIE_EXIT.x, SORTIE_EXIT.z], [SORTIE_TURN.x, SORTIE_TURN.z], [x, -112]);
        march(q, road, 'attack');
        // 後列の兵も南門と東の曲がり角を順に通す。持ち場への直進では柵に詰まる。
        q.followColumnRoad = true;
        q.seekRange = 40;
        // 門と土橋を出るまで鉄砲は撃ち止め。列の後ろを門に残さない。
        q.fire = false;
        q.onArrive = (a) => {
          // 敗北や段替わりの後に到着しても、次の下知を攻撃へ戻さない。
          if (F.step !== 3 || F.ending || rt.over || !rt.player.u.alive) return;
          a.fire = true; a.ai = true; a.order = 'attack'; a.formation = 'yari'; a.yariRanks = 3; a.seekRange = 90; a.facing = Math.PI;
        };
        (F._tnEast ||= []).push([q, x, q.onArrive]);
      });
    }
    rt.after(32, () => { if (F.step === 3 && !F.ending && !rt.over && rt.player.u.alive) battleEvent(rt, EVENT_COMMANDER_ADVANCE, F.nobuU.pos, F.nobu, 0, true, '二段目も旗を進め、本願寺勢を押す'); });
    // 探索の届かない遠い持ち場で待ち続けず、北の柵の外を回って東の戦場へ寄せる。
    for (let i = 0; i < 2; i++) {
      const q = F.last[i];
      march(q, [[42, q.anchor.z], [42, -112]], 'attack', 0);
      q.seekRange = 55;
    }
    // 火を掛け終えた西の門徒も北の囲みへ回す。柵際の守りを解き、堀の外を通す。
    const outer = F.breachOuter;
    if (outer && !spent(outer) && !outer.routed) {
      outer.focus = null; outer.followColumnRoad = true;
      march(outer, [[-48, outer.anchor.z], [-48, -112], [24, -112]], 'attack', 0);
      outer.seekRange = 55;
    }
    // 後備えも二段の攻めへ寄せる。西の遠い持ち場に残して待たせない。
    rt.after(20, () => {
      if (F.ending || rt.over || !rt.player.u.alive || F.step !== 3 || gone(F.newHand)) return;
      // 後列も西の控えから北の道をたどる。東の持ち場へ直進して砦脇の崖に詰まらせない。
      F.newHand.followColumnRoad = true;
      march(F.newHand, [[F.newHand.anchor.x, F.newHand.anchor.z], [-48, -112], [24, -112]], 'attack', 0);
      F.newHand.seekRange = 60;
      rt.say('足軽', '西から新手じゃ！　先の衆と食い止めよ！', 3);
    });
  },

  // ④ 押し戻す：崩れた本願寺勢を大坂の城戸口まで追う。城戸口の後ろには本願寺勢の控え、木戸の脇には本願寺の鉄砲が残る
  chase(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t; F.secured = 0;
    rt.setPhase('chase');
    for (const v of F._tnSortieTough || []) if (v.takeNonPlayer === 0.6) v.takeNonPlayer = null;   // 12/25 19:20 打って出の間だけの固さを戻す
    F._tnSortieTough = null;
    for (const v of F.oiVillages || []) v.visible = true;
    rt.unmark('sortieWay');
    for (let i = 0; i < F.last.length; i++) rt.unmark('sortieEnemy' + i);
    for (let i = 1; i <= 3; i++) rt.unmark('l' + i);
    battleEvent(rt, EVENT_RETREAT, KIDO, null, 1, true, '本願寺勢の旗が北の城戸口へ退く');
    if (F.sortieHelp) rt.award((t) => t.side.push('砦の東から北へ進み、二段の攻めに加わった'), '北の囲みを破る列に加わった');
    sfx('horagai', 0.9);
    rt.banner('本願寺勢、崩れる', '石山の城戸口へ退いていく');
    rt.say('足軽', '門徒が崩れたぞ！　石山へ逃げていく！', 3);
    rt.after(3.5, () => { if (F.step === 4 && !F.ending && !rt.over && rt.player.u.alive) rt.say('織田信長', '城戸口まで追え！　木戸の手前で止まれ！', 3.5); });
    rt.obj('main', HI(rt) ? '組を率い、退く門徒を大坂の城戸口まで追え' : '退く門徒を大坂の城戸口まで追え', 'main');
    for (const [q, x] of [[F.nobu, 0], [F.saku, -12], [F.taki, 22], [F.ake, 6], [F.honjin.guard, -6]]) {
      // 北へ進んだ隊は引き返させない。まだ砦の南にいる隊だけ、堀の外の角を通す。
      const points = [];
      let walked = 0;
      if (inPoly(SOTO_POLY, q.anchor.x, q.anchor.z)) {
        // 本隊が早く崩れても、出撃待ちの後段を砦の柵へ直進させない。
        points.push([T_GATE.x, -52], [SORTIE_EXIT.x, SORTIE_EXIT.z], [SORTIE_TURN.x, SORTIE_TURN.z]);
      } else if (q.anchor.z > -112 && q.order === 'path' && q.path) {
        // 土橋・東の角を歩いている列は、残りの道順を追撃へ引き継ぐ。
        // 11/18 act bot（353秒）：残りだけ渡すと、門の口に残った後列（安藤守就 (3,-40)）が通った角を失い、
        //   城戸口へ砦の柵ごしに直進して二十秒詰まった。通った道も持たせ、要は今の点から歩かせる。
        walked = Math.min(q.pathIdx, q.path.length);
        points.push(...q.path);
      }
      if (q.anchor.z > -112) points.push([42 + x, -112]);
      // 集合の半径の縁に後列を残さず、口の南側へ列全体を寄せる。
      points.push([KIDO.x + x, KIDO.z + 20]);
      // 馬上の本人だけが先着し、徒歩の後詰を城戸口で何分も待たない。
      // 徒歩の武将の駆け足（毎秒四メートル）より少し遅く、兵の速さは変えない。
      q.speed = 3.8; q.allOutRun = true;
      march(q, points, 'hold', Math.PI, 4);
      if (walked) q.pathIdx = walked;
      // 道中は目の前の敵だけ払う。遠い残兵への寄り道で列を止めない。
      q.aggro = 6; q.fire = false;
      const arrive = q.onArrive;
      q.onArrive = (a) => {
        arrive(a);
        a.aggro = 24; a.fire = true;
      };
    }
    // 退く群れを一つの地点へ重ねない。木戸の両脇と後ろへ退く。
    const host = F.jinRoster[1];
    for (const [id, x, dz] of [['rairen', 34, -48], ['west', -76, -22], ['east', 76, -22], ['north', 0, -32], ['saika', -100, -7], ['rear', -6, -48], ['flank', 110, -32]]) {
      const g = host[id];
      if (!g) continue;
      const at = g.binding.pos, z = KIDO.z + dz;
      // 長い追撃でも兵を早送りしない。近い控えは従来どおりゆっくり退く。
      g.moveTo(x, z, Math.max(45, Math.hypot(x - at.x, z - at.z) / 4), { back: true });
    }
    // 控えは陣幕の南の口から出て東を回る。北へ直進すると背面の幕に全員が詰まる。
    for (const [q, dz] of [[F.ehon.guard, -39], [F.ehon.general.group, -47]]) {
      q.followColumnRoad = true;
      march(q, [[q.anchor.x, q.anchor.z], [SHIMO.x, SHIMO.z + 12],
        [SHIMO.x + 16, SHIMO.z + 12], [SHIMO.x + 16, KIDO.z + dz],
        [SHIMO.x, KIDO.z + dz]], 'hold', 0);
    }
    // 残りの手：城戸口を守る殿の門徒と、木戸の脇の本願寺の鉄砲。後ろは氏名不明の将の控え。
    for (const g of F.kidoG) { g.aggro = 30; g.noRout = true; }
    // 10/31：本隊が崩れても砦の周りの囲みの残りが斬り続け、追う遊び手が砦の脇で倒れていた。囲みの残りも北へ崩れる。
    // 11/18 クラウド 天王寺の持ち主：打って出で本人へ押し返した北の一手も、追撃の段では本人を追わず北へ崩す（前は南の砦の脇まで本人を追い続けた）
    for (const g of F.sortieCounters || []) g.focus = null;
    for (const g of [F.ringA, F.gunA, F.ringB, F.ringW, F.gateMob, F.breachOuter, ...F.siegeW, ...(F.sortieCounters || [])]) {
      if (!g || spent(g) || g.routed) continue;
      g.noRout = false; g.morale = 0; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
    }
    // 11/29 04:40 UTC クラウド 天王寺砦の一時間の持ち主（K582：act bot --mobile 409秒 chase で倒れた＝まだ崩れていない『本願寺勢の本隊』の侍が
    //   本人へ一太刀42〈床の命の六割×0.42〉）：家臣の版の追撃の段は、北の本隊の三組が本人に当たる時だけ0.6（後詰の段の門へ寄せる組と同じ。数・味方への強さは変えない）
    if (!rt.G.lord) for (const g of F.last) if (g.dmgMultPlayer == null) g.dmgMultPlayer = 0.6;
    F.kz = { x: KIDO.x, z: KIDO.z + 16 };
    F.chaseWay = { x: 0, z: 0 };
    rt.marker('chaseWay', () => chaseWaypoint(rt), '味方と北へ追う道',
      { h: 3, guideAlways: true, guidePriority: 500 });
    // 道中を省く前は北へ追う任務を読ませ、二キロ先の距離札を方角へ重ねない。
    F.paceOiuchi = installOiuchi(rt, { march, spent, dress, IKKO, KIDO });   // 12〜14分：追撃の道中（燃える在家・道を塞ぐ殿・城戸口の手前へ）
  },

  // 城戸口へ歩いて着いた時だけ、追撃から殿との戦いへ移る。
  toKido(rt) {
    const F = rt.flags;
    // 11/18 クラウド k365-cloud-13（一枚表の「長」：追撃の道中が320〜360秒）：追撃から百六十秒たてば、遠くても殿との戦いへ移り、殿が本人の方へ打って出る
    // 11/17 K361 長さ（n-tennoji）：歩くだけの道中が百六十秒続いた。三十五秒で殿が本人の方へ打って出る（殿との戦いは残す）
    const late = rt.t - F.stepT > 35, reach = late ? Infinity : 120;
    // 砦の外へ回る前に殿を出すと、塀や堀を挟んで互いに届かず、追撃が止まる。
    if (F.kidoCut || F.ending || rt.over || !F.sortieClear || Math.hypot(rt.player.u.pos.x - F.kz.x, rt.player.u.pos.z - F.kz.z) > reach) return;
    F.kidoCut = true; F.kidoCutT = rt.t;
    if (rt.army.frontlineDensity) rt.army.frontlineDensity.clashAt = Infinity;
    rt.unmark('chaseWay');
    rt.obj('main', K590 ? '城戸口の敵を払い、木戸の外を押さえよ' : '城戸口の敵を払い、門徒を木戸へ押し戻せ', 'main');
    rt.marker('kido', () => kidoWaypoint(rt), '木戸の手前の集合場所', { h: 3, guideAlways: true, guidePriority: 500, guideRadius: 10 });
    F.kidoMarked = true;
    // 11/18 クラウド 天王寺の持ち主（act bot「斬り合う相手が少なくて退屈」7分で4人）：遅れて移る時、殿は城戸口（本人の約九百歩先）に
    //   居たまま四十五秒で締まり、本人と一度も槍を合わせなかった。本人から二百歩より遠い殿は、打って出させる。
    //   出し直しの飛びは作らず、道中の殿と同じく、本人の七十五歩先の道に城戸口から打って出た殿を一組立て、本人へ掛からせる（城戸口の殿の一組に数える）。
    if (late && Math.hypot(rt.player.u.pos.x - F.kz.x, rt.player.u.pos.z - F.kz.z) > 200) kidoSally(rt, 75);
    for (const q of F.kidoG) {
      q.guard = false; q.noRing = true; q.noRout = true;
      q.order = 'attack'; q.aggro = 60; q.seekRange = 90;
      q.dest = { x: F.kz.x, z: F.kz.z + 26 };
      if (q.kidoNear) { q.dest = null; q.focus = rt.player.u; q.seekRange = 140; continue; }   // 打って出た殿は本人へ真っ直ぐ
      // 道中へ打って出るのは別の一組。城戸口の守りまで遠くへ出ると、
      // 散った敵との長い戦いで追撃が滞り、木戸の守りも空になる。
      if (late) { const pp = rt.player.u.pos, d = Math.hypot(pp.x - F.kz.x, pp.z - F.kz.z); if (d > 120) { const k = Math.min(100, d - 40) / d; q.dest = { x: F.kz.x + (pp.x - F.kz.x) * k, z: F.kz.z + (pp.z - F.kz.z) * k }; q.seekRange = 140; } }
    }
    rt.say('織田信長', '城戸口の敵を払え！　木戸の内へは入るな！', 3.5);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end'); rt.objProgress('main', '');
    for (let i = 1; i <= 3; i++) { rt.unmark('l' + i); rt.unmark('k' + i); }
    rt.unmark('kido'); rt.unmark('nobu'); rt.unmark('chaseWay'); rt.unzone('kido');
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '天王寺砦の囲みを破り、本願寺勢を城戸口まで押し戻した', pts: 20 }; }, '天王寺の囲みを破った');
    rt.obj('halt', '城戸口で止まれ。木戸の内へ入るな', 'order');
    tennojiCue(rt, 'tomare', '鉦の二つ打ち＝追撃を止めよ', rt.player.u.pos, 'halt');
    rt.banner('城戸口まで押し戻した', '天王寺砦を救った。史料では敵二千七百余を討った');
    // 追撃はここで終える。残った敵へ隊が走り続け、木戸の奥へ入らない。
    for (const g of F.fighters) {
      if (spent(g)) continue;
      g.ai = false; g.path = null; g.dest = null; g.onArrive = null;
      g.order = 'hold'; g.guard = true; g.guardLeash = 6; g.noRing = true;
      g.guardOn = false; g.focus = null; g.aggro = 3; g.seekRange = 3; g.fire = false;
      for (const u of g.units) { u.target = null; u.moveTo = null; }
    }
    // 11/19 01:50 UTC クラウド 天王寺の持ち主（act bot 435秒・終わりの後：本願寺の鉄砲衆の足軽が攻めの下知のまま本人のそばで6秒立ち尽くした★）：
    //   鉦で追撃が止まったら、本人の四十歩内に残る本願寺方の組は崩れて北の木戸の内へ逃げ込む（公記：城戸口まで追い崩した）
    //   （戦略家 462秒：退く道の殿が城戸口に立つ本人に塞がれ、遠景の備も本人のそばで立ち尽くした★2→道を歩かせず崩れて逃げさせ、遠景の備も含める）
    const p = rt.player.u.pos;
    for (const g of rt.army.groups) {
      if (!g || g.team === rt.player.u.team || g.civ || spent(g) || g.routed) continue;
      if (g.units.some((v) => v.alive && !v.dying && !v.gone && !v.fleeing && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 40)) {
        g.noRout = false; g.ai = false; g.noAI = true; g.path = null; g.dest = null; g.onArrive = null; g.focus = null; g.fire = false;
        g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 };
        // 11/19 02:31 UTC 戦略家 bot 443秒（城戸口から打って出た殿・号令 flee のまま本人の三歩で6秒立つ★2）：
        //   崩れの始まり（背を向けるまでの間）を共通の崩れ判定が入れないので、ここで入れる。士気も尽きさせ、旗の下へ立ち直らせない
        g.morale = 0; g.fleeSet = true; g.facing = 0; g._routLeft = 1;
        // 11/21 04:50 UTC クラウド 持ち主（act bot 429秒・end：本願寺の二の手の侍・足軽が背を向けるまでの間 routIn 0.1〜0.25 のまま本人の三歩で6秒★）：
        //   決着（over）の後は崩れの遅れ（routStep）と見回りの時計が回らない時があり、背を向けずに残った→鉦の時に待たせず、その場で背を向けさせる
        for (const v of g.units) { v.target = null; v.atk = null; v.swing = null; v.bind = null; v.charging = false; v.aiT = 0; v.moveTo = null; if (v.alive && !v.fleeing && !v.isPlayer) { v.routIn = undefined; v.fleeing = true; v.fleeT = rt.army.time; v.turnBack = 0; v.squadRallyTo = null; } }
        g._routLeft = 0;
        continue;
      }
      // 本人から遠い組（砦の東に残った鈴木孫一の鉄砲衆など）は、攻めの道を外してその場で構える（act bot 442秒・行き先 (30,-70) のまま二十秒★）
      if (!F.foes.includes(g) || g.kidoRetreat) continue;
      g.ai = false; g.path = null; g.dest = null; g.onArrive = null; g.order = 'hold'; g.focus = null; g.fire = false;
      for (const v of g.units) { v.target = null; v.moveTo = null; v.aiT = 0; }
    }
    // 11/21 05:00 UTC クラウド 毎時の持ち主（act bot 433・435秒・end：後詰の三段に結んだ軽い備〈丹羽の備え・信長の馬廻の後ろ〉の味方の足軽が、
    //   城戸口へ上がった隊の後ろ (7,-143) を追って砦の北の塀の際で二十秒動けない★）：鉦で三段の後を追うのを止め、その場で構えさせる
    for (const { light } of F.hostLinks || []) light.halt?.();
    for (const g of rt.army.groups) {
      if (!g || g.team !== rt.player.u.team || g.isPlayerSquad || spent(g) || g.order !== 'move' || F.fighters.includes(g)) continue;
      g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.marching = false;
      const c = g.center?.(); if (c) g.anchor = { x: c.x, z: c.z };
      for (const v of g.units) v.moveTo = null;
    }
    // 11/22 15:00 クラウド 天王寺砦の持ち主：act bot（信長で出陣・mem=3・307秒）で、勝った後の余韻に布陣図から立った本願寺の組（『本願寺の二の手 東 一』など F.foes に無い組）が
    //   号令 attack のまま行き先で二十秒立ち続けた。鉦の後は、斬り合っていない敵の組を木戸の内へ退かせる（endFleeTick が背を向けさせる）
    for (const g of rt.army.groups) {
      if (!g || g.team === rt.player.u.team || g.isPlayerSquad || spent(g) || g.routed || g.order === 'flee' || !g.units) continue;
      if (g.units.some((v) => v.alive && !v.gone && (v.atk || v.swing || v.isStruct || v.name))) continue;
      g.noRout = false; g.focus = null; g.morale = 0; g.order = 'flee'; g.routed = true; if (!g.fleeDir) g.fleeDir = { x: 0, z: -1 };
    }
    rt.say('佐久間信盛', '鉦が二つ鳴ったぞ。木戸の前で止まれ！', 5);
    // 城戸口までの追撃は済んだ。共通の終戦後の追撃を重ねず、約三十秒の余韻（tennoji/yoin.js）の後に戦後の札へ進む（kaito 11/8「最後の30秒を削らない」）。
    installYoin(rt);
    endFleeTick(rt);
    rt.finish({ scriptedEnd: true }, YOIN_SEC);
  },

  fail(rt, reason) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; rt.tracker.main = false;
    rt.setPhase('end'); rt.objFail('main'); rt.objProgress('main', '');
    for (const id of ['relief', 'gate', 'hon', 'defend', 'reliefWait', 'nobu', 'kido', 'chaseWay', 'sortieWay', 'shelter', 'join', 'ra', 'ga', 'rb', 's0', 's1', 's2']) { rt.unmark(id); rt.unzone(id); }
    // 北の囲みの旗は隊ごとに増える。敗北後は攻撃先を残さず、退く下知だけにする。
    for (let i = 0; i < F.last.length; i++) rt.unmark('sortieEnemy' + i);
    rt.objRemove('shelter'); F.shelterShown = false; F.shelterArrived = false;
    for (let i = 1; i <= 3; i++) { rt.unmark('l' + i); rt.unmark('k' + i); }
    const why = reason || (F.pressure >= GATE_HOLD_SECONDS ? '敵に門内を押さえられた。南へ退け' : F.step === 1 && F.nobuU.woundOut ? '信長が深手で戦えなくなった。味方と退け' : '味方の守りか攻めの列が崩れた。南へ退け');
    rt.banner('味方の備え、崩れる', why);
    rt.obj('withdraw', '味方の旗へ退け。南への退き口を保て', 'order');
    tennojiCue(rt, 'nobiki', '低い法螺貝と間を空けた退き太鼓＝退け', rt.player.u.pos, 'withdraw');
    rt.say('組頭', 'これ以上は押せぬ！　味方の旗へ退け！', 4);
    // 砦を失った結末は八秒で閉じる。共通の長い撤退へ移って門内で再び囲まれない。
    rt.finish({ scriptedEnd: true, failureReason: why }, 8);
  },

  // 11/19 08:00 UTC クラウド 天王寺砦の持ち主（act bot 455・468秒・end：余韻の後の「静かな戦場を歩く」間（時計が止まり update も rt.after も回らない）に、
  //   本人が近づいて本物になった『遠くの備』の侍・足軽が flee の組のまま背を向けず、本人の三歩で6秒立った★★）：
  //   余韻の後の歩きで毎コマ呼ばれるのはこの聞き手だけなので、ここで半秒ごとに崩れた組の者を逃がす（鳴らすかどうかの答えは変えない）
  allowAmbientBattleCalls(rt) {
    // 11/29 03:00 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 0252 の 569秒 end：布陣図の遠い備『砦の北の囲みの二の手』が
    //   崩れたまま斬り合う★★30回）：退き口（rt.withdrawal）の間も、毎コマ呼ばれるこの聞き手で半秒ごとに崩れた組の者を逃がす
    if (rt.flags.ending && (rt.aftermath && rt.tracker?.main === true || rt.withdrawal)) {
      const now = performance.now();
      if (!(rt.flags._afFleeAt > now)) { rt.flags._afFleeAt = now + 500; endFleeTick(rt, true); }
    }
    return true;
  },

  update(rt, dt) {
    // 12/24 23:35 UTC クラウド 天王寺砦の持ち主（全アカウント最優先・重さ・_f19 描かず T=420 の 50ms 越えの上の二つ）：
    //   20〜31秒『明智光秀の手』へ lord_retinue が足す侍 68〜93ms・50秒『下間頼廉の本陣』へ馬廻を馬で一騎 58〜68ms（setMounted）＝その隊の初めての一人。
    //   足す侍は隊の兵の旗・紋を写すので家だけの見本（waveWarm）は当たらず、支度の内に温めても戦が始まると冷えていた（描かずの写しで初めの一人 33ms→二人目 0.7ms）。
    //   戦の初めの十五秒、一コマ一人ずつ、その二つの隊へ同じ指定の侍（徒・馬つき）を作ってすぐ外す（場・隊・番号・乱数の列には残さない）。?k1224rw=0 で前
    if (!K1224RW_OFF && rt.army && !rt.flags._rwDone && (rt.t || 0) < 15) {
      const F = rt.flags, A = rt.army;
      if (!F._rwQ) {
        F._rwQ = [];
        // 部品の体の写し（k1345_buhin.js k1345Geo・骨で曲げる）の侍・足軽・小袖と僧の立ち姿と座り姿（下間頼廉の本陣は僧の形＝k1345WarmSteps に無い 't'）も一コマ一つずつ先に作る（CACHE に先に入るだけ・形は同じ）
        for (const look of [{ tier: 1 }, {}, { sohei: true }]) { const D = k1345Kind(look, null); if (!D || !D.lod) continue; let far = D.lod.length - 1; for (let i = 1; i < D.lod.length; i++) { const gg = D.lod[i]; if ((gg.index ? gg.index.count : gg.attributes.position.count) / 3 <= 3500) { far = i; break; } } for (const sit of [true, false]) for (const lv of new Set([0, far])) F._rwQ.push({ D, lv, sit }); }
        for (const g of [F.ake, F.ehon?.general?.group]) if (g) for (const horse of [false, true]) for (let k = 0; k < 2; k++) F._rwQ.push({ g, horse });
      }
      let q = F._rwQ.shift();
      if (q && q.D) { try { k1345Geo(q.D, q.lv, q.sit); } catch (e) { /* 戦の中で作る */ } q = null; }
      else if (!q) F._rwDone = true;
      if (q) {
        const { g, horse } = q, fac = FACTION[g.faction] || {}, armor = fac.busho ?? fac.armor, id0 = idMark(), R0 = Math.random; let x = 0x5f44 + F._rwQ.length;
        Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
        try {
          const u = A.addUnit(g, { type: 'samurai', ...(armor != null ? { armor } : {}), x: g.anchor.x, z: g.anchor.z - 400, ...(horse && !rt.def.noHorse ? { horse: true } : {}) });
          if (u.mesh) A.scene.remove(u.mesh);
          let j = A.units.indexOf(u); if (j >= 0) A.units.splice(j, 1);
          j = g.units.indexOf(u); if (j >= 0) { g.units.splice(j, 1); g.initial = Math.max(0, g.initial - 1); }
          Object.assign(u, { gone: true, alive: false, group: null });
        } catch (e) { /* 作れない時は戦の中で作る */ } finally { idRestore(id0); Math.random = R0; }
      }
    }
    // 12/25 00:55 UTC クラウド 天王寺砦の持ち主（全アカウント最優先・重さ・_f19 描かず T=120 の 50ms 越え 28.8秒『明智光秀の手』の供の侍 53〜59ms・45.9秒『下間頼廉の本陣』の馬廻 42〜49ms）：
    //   CPU の標本で中身は k1345Geo（K697 の形を骨で曲げる写し）86ms。侍の形（K697S）は戦の初めにまだ読めておらず（描かずの写しで t=0 の K1345_STAT used 0・notReady 252）、
    //   上の十五秒の温めの列は作る時に読めていた形だけ積むので空、読めた後に初めて要る侍・馬上の一人がその場で近い形と遠い形を二つ一コマで作っていた。
    //   戦の初めの九十秒、読めた形の写し（侍・足軽・小袖の立ち姿と座り姿の近い・遠い）を一コマ一つずつ先に作る（CACHE に先に入るだけ・形・数・場所は同じ。three の名札の乱数は別の列で引く）。?k1225kw=0 で前
    if (!K1225KW_OFF && rt.army && !rt.flags._kwDone && (rt.t || 0) >= 4 && (rt.t || 0) < 90 && !(rt.army.spawnJobs && rt.army.spawnJobs.length)) {   // 開戦の重い四秒と、援軍を一人ずつ作るコマは避ける
      const F = rt.flags; F._kwHave = F._kwHave || new Set(); let built = false, left = 0;
      for (const look of [{ tier: 1 }, {}, { sohei: true }]) {
        if (built) break;
        const D = k1345Kind(look, null); if (!D || !D.lod || (look.sohei && D.key !== 't')) { left++; continue; }   // 小袖の形がまだ読めず足軽の形へ落ちた時は待つ
        let far = D.lod.length - 1; for (let i = 1; i < D.lod.length; i++) { const gg = D.lod[i]; if ((gg.index ? gg.index.count : gg.attributes.position.count) / 3 <= 3500) { far = i; break; } }
        for (const sit of [false, true]) for (const lv of [0, far]) {
          const key = D.key + lv + (sit ? 'q' : ''); if (built || F._kwHave.has(key)) continue;
          const R0 = Math.random; let x = 0x4b57 + F._kwHave.size;
          Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
          try { k1345Geo(D, lv, sit); } catch (e) { /* 戦の中で作る */ } finally { Math.random = R0; }
          F._kwHave.add(key); built = true;
        }
      }
      if (!built && !left) F._kwDone = true;
    }
    // 12/12 12:55 UTC クラウド 天王寺砦の一時間の持ち主（12:18 の [未]：塀ぎわで止まる兵の行き先を誰が付けるかを描かずの通し _tennoji_walltrace.mjs で数えた＝
    //   塀の外の『本願寺の北の囲み』に、共通の当たり（atari.js・一秒ごと）が塀の内の明智勢・主郭の護衛を組の的に付け、兵が的の足元へ歩いて（army_think 1286）塀ぎわで止まった）：
    //   追撃の段（段4）より前は、砦の外の組に当たりが付けた砦の内の的を外し、その的へ歩きかけた兵を考え直させる（破れ口から入る組は変えない）。?k1212at=0 で前
    if (!K1212AT_OFF && !(rt.flags.step >= 4) && rt.army) for (const g of rt.army.groups) {
      const f = g.team === 1 && g.focus && g.focus === g._atU && g.focus.pos;
      if (!f || !inPoly(SOTO_POLY, f.x, f.z) || /破れ口/.test(g.name || '')) continue;
      const c = g.center?.(); if (!c || inPoly(SOTO_POLY, c.x, c.z)) continue;
      g.focus = null; g._atU = null;
      for (const v of g.units) if (v.alive && v.moveTo && v.moveTo === v.moralePoint && inPoly(SOTO_POLY, v.moveTo.x, v.moveTo.z)) { v.moveTo = null; v.aiT = 0; }
    }
    // 11/30 stall_kick 係 Mac（K659）：携帯だけ、本人とカメラから遠く待つ名の無い兵から上限250まで外す（志賀・箕作と同じ・mem_budget --mobile の山 264）
    // 11/30 stall_kick 係 iMac（K659）：一秒ごとの見では新手の立つ一秒に 255 まで越えた→越えたコマはすぐ見直す
    if (rt.flags._tdCapT > 0 && rt.army) { const capN = Math.min(realCapOf(rt.def) ?? Infinity, MEM_BUDGET.real ?? Infinity); if (Number.isFinite(capN)) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; if (n > capN) rt.flags._tdCapT = 0; } }
    tedoMemCap(rt, dt, realCapOf(rt.def));
    // 11/30 stall_kick 係 iMac（K659）：始めの四十五秒は共通の間引きが行軍の列（十八人）に触れず、0〜29秒 251〜261 のまま残った。
    //   まだ越える時は、列のうちカメラの後ろで本人から二十五m 外の名の無い兵を外し、それでも越えれば
    //   誰もが本人とカメラから百m 外で斬り合っていない六人の待ちの組（信長の馬廻の後ろ・佐久間の後備えなど）を五人まで（遠い組から・旗・将は残す）
    { const capN = Math.min(realCapOf(rt.def) ?? Infinity, MEM_BUDGET.real ?? Infinity);
      if (rt.t <= 45 && rt.player?.u && Number.isFinite(capN)) {
        let over = -capN; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
        const me = rt.player.u.pos, cam = rt.camera?.position;
        const plain = (u) => u.alive && !u.gone && !u.name && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && !u.isSub && !u.leader && !u.isLeader && u.type !== 'busho' && !u.atk && !(u.target && u.target.alive);
        if (over > 0 && cam && rt.flags.marchG) {
          const fx = me.x - cam.x, fz = me.z - cam.z;
          for (const u of (rt.flags.marchG.units || [])) {
            if (over <= 0) break;
            if (plain(u) && (u.pos.x - cam.x) * fx + (u.pos.z - cam.z) * fz < 0 && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 25) { try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
          }
        }
        if (over > 0) {
          const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > 100 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 100);
          const gs = [];
          for (const g of rt.army.groups) {
            if (g.isPlayerSquad || g.routed || g === rt.flags.marchG || !g.units) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= 5 || !us.every((u) => far(u.pos) && !u.atk && !u.fleeing && !(u.target && u.target.alive))) continue;
            const c = g.center ? g.center() : us[0].pos;
            gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
          }
          gs.sort((x, y) => y.d - x.d);
          for (const { us } of gs) {
            if (over <= 0) break;
            const cut = us.filter(plain).reverse();
            for (let k = 0; k < cut.length && over > 0 && us.length - k > 5; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
          }
        }
      }
    }
    huntPlayer(rt, dt);
    if (!rt.flags.armyBd && rt.t > 1.5) rt.flags.armyBd = armyBackdrop(rt, { foe: HONGAN_FLAG, foeArmor: 0x2b2722, seed: 9210 }) || [];
    // 門の口で押し合う明智の手と門徒を本人の見る先の前へ寄せ、その奥に本願寺の大軍（10/31 点付け70）。門徒の組は F.foes に無く、門の占拠の数えに入らない
    frontRig(rt, dt, { until: 38, seenR: [4, 15], meleeR: [9, 11, 8, 13, 16], hostOk: (x, z) => !inPoly(SOTO_POLY, x, z),
      hostR: [30, 33, 36, 40, 46, 54], foes: () => [rt.flags.gateMob], allies: () => [rt.flags.gateSally],
      host: { team: 1, flag: HONGAN_FLAG, armor: 0x2b2722, kind: 'mixed', count: 140, w: 40, d: 16, flagRate: .6, seed: 15767 } });
    const F = rt.flags;
    // 11/22 クラウド 天王寺砦の持ち主（K564）：記憶4GB 以下の携帯（MEM_BUDGET.real＝205）で本物の兵が予算を越えた（mem=4 の描かずの数えで 30秒 275・150秒 246・300秒 218）。
    //   天王寺・岡山（k15）と関ヶ原 k06 と同じ手：三秒ごとに、本人とカメラから百m 外・持ち場で待つ・斬り合っていない組の名の無い徒の兵を、遠い組から外す（一組六人・三百m 外は四人まで残す）。
    //   まだ越える時は百五十m 外へ逃げ去った組の名の無い兵を外す。名のある将・旗持ち・馬・本人の組・前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り
    // 11/28 22:55 UTC クラウド 天王寺砦の一時間の持ち主（K564：記憶の分からない iPhone〈MEM_BUDGET.real 無し〉は mem_budget 240 --mobile で山 294・240秒 265＝上限 250 を越えても外さなかった）：
    //   予算の無い携帯も上限 250 で同じ間引きをかける（設楽原・手取川と同じ。パソコンは今まで通り）
    const CAP_ = MEM_BUDGET.real ?? 250;
    if (TENNO_TOUCH && rt.player?.u && (F._capT = (F._capT || 0) - dt) <= 0) {
      F._capT = 3;
      let over = -CAP_; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      if (over > 0) F._capT = 1;   // 11/29 越えている間は一秒ごとに見る（新しく立つ組で越えが続かないように）
      if (over > 0) {
        const me = rt.player.u.pos, cam = rt.camera?.position;
        const farR = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
        // 11/29 00:50 UTC クラウド 天王寺砦の一時間の持ち主（K564：mem_budget --mobile の一秒ごとの数えで始めの五十秒 251〜267＝上限 250 越え。
        //   先手に交じる信長の手・二段目の待つ組が本人の百m の線を少し内に跨ぎ、外れなかった）：皆がカメラの後ろなら待つ組も七十m 外で外す
        const back = (p) => !cam || (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0;
        // 11/29 02:20 UTC 同（K564：一秒ごとの数えで始めの百秒 250〜262。先手に交じる信長の手から外した供回りを、名のある将の供回りの足し
        //   （lord_retinue.js：供回りが三人を割ると上限を越えても足す）が五秒ごとに二〜十二人作り直し、外す・足すを繰り返していた）：味方の将の供回りは外さない（敵の将の供回りまで残すと追撃の段に本人の傍の敵が厚くなり act bot 6本中2本が倒れた）
        const keep = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho'
          || (u.team === rt.player.u.team && u.officerGuard && u.officerGuard.alive && !farR(u.officerGuard.pos, 300));   // 三百m 外の将の供回りは、上限242の内でしか足されないので外してよい
        const gs = [];
        for (const g of rt.army.groups) {
          if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          //   三百m 外（城戸口の控え・殿の門徒・木戸の鉄砲は始めから千m 先で追撃の段まで待つ＝見えない）は一組四人まで、それ以外は六人まで残す
          //   11/22 14:40 クラウド 天王寺砦の持ち主（K564）：記憶3GB の携帯（予算180）は mem=3 の数えで 30秒 212・60〜420秒 175〜197 と越えた＝その携帯だけ三百m 外は三人・それ以外は四人まで
          const lo = CAP_ <= 180 ? (us.every((u) => farR(u.pos, 300)) ? 3 : 4) : (us.every((u) => farR(u.pos, 300)) ? 4 : 6);
          if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !(farR(u.pos, 100) || back(u.pos) && farR(u.pos, 70)))) continue;
          const c = g.center ? g.center() : us[0].pos;
          gs.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us, lo } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !keep(u)).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
        if (over > 0) for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
          for (const u of g.units) {
            if (over <= 0) break;
            if (!u.alive || u.gone || keep(u) || !farR(u.pos, 150)) continue;
            try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
          }
        }
        // 11/28 09:40 UTC クラウド 天王寺砦の一時間の持ち主（K564：mem=4 の 180秒 221・mem=3 の 150〜270秒 191〜196。越えの元は後詰の段に
        //   布陣図から動く味方の組〈信長の馬廻の後ろ・羽柴・佐久間の後備え＝order move/attack・本人の四十〜百m〉）：まだ越える時は、
        //   味方の動く組のうち、皆がカメラの後ろ（画面に写らない）・本人の四十m 外・斬り合っていない組の名の無い兵を、遠い組から四人まで外す
        if (over > 0) {
          //   記憶3GB の携帯（予算180）は三人まで（DIAG=180 で動く組は四人に揃っても 192）。行き先の道を歩く組（order path）も入れる
          const ag = [], aLo = CAP_ <= 180 ? 3 : 4;
          for (const g of rt.army.groups) {
            if (g.team !== 0 || g.isPlayerSquad || g.routed || !g.units || g === F.marchG) continue;
            if (!(g.order === 'move' || g.order === 'attack' || g.order === 'path' || g.order === 'hold' && g._fjR)) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (us.length <= aLo || us.some((u) => u.atk || u.isPlayer || !farR(u.pos, 40) || !back(u.pos)
              || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 12)))) continue;
            const c = g.center ? g.center() : us[0].pos;
            ag.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
          }
          ag.sort((a, b) => b.d - a.d);
          for (const { us } of ag) {
            if (over <= 0) break;
            const cut = us.filter((u) => !keep(u)).reverse();
            for (let k = 0; k < cut.length && over > 0 && us.length - k > aLo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
          }
          // 11/28 23:05 UTC 同（K564：予算の無い iPhone は上の手の後も 190〜240秒 252〜267＝待つ組・味方の動く組が六人・四人に揃って切る者が尽きた）：
          //   まだ越える時は、記憶3GB の携帯と同じく、味方の動く組（カメラの後ろ・四十m 外）と三百m 外で待つ組を三人まで
          if (over > 0 && aLo > 3) {
            for (const { us } of ag) {
              if (over <= 0) break;
              const live = us.filter((u) => u.alive && !u.gone), cut = live.filter((u) => !keep(u)).reverse();
              for (let k = 0; k < cut.length && over > 0 && live.length - k > 3; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
            }
            // 11/29 02:10 UTC 同（K564：一秒ごとの数えで始めの百秒 250〜262 が続いた＝gs は「残す数より多い組」だけで、
            //   千m 先で待つ城戸口の控え・殿の門徒・木戸の鉄砲・四百m 先の退く門徒の殿〈どれも四人に揃った組〉が三人への間引きに入っていなかった）：
            //   持ち場で待つ三百m 外の組は四人の組も入れる（斬り合い・逃げる・名のある将は今まで通り外さない）
            const far3 = [];
            for (const g of rt.army.groups) {
              if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
              const us = g.units.filter((u) => u.alive && !u.gone);
              if (us.length > 3 && !us.some((u) => u.atk || u.fleeing || u.isPlayer) && us.every((u) => farR(u.pos, 300))) far3.push({ us });
            }
            for (const { us } of far3) {
              if (over <= 0) break;
              const live = us.filter((u) => u.alive && !u.gone);
              if (!live.every((u) => farR(u.pos, 300))) continue;
              const cut = live.filter((u) => !keep(u)).reverse();
              for (let k = 0; k < cut.length && over > 0 && live.length - k > 3; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
            }
          }
          // 11/29 09:55 UTC 同（K564：mem=3〈予算180〉の今の main の数えで 150〜210秒 191〜197。DIAG=180 で斬り合う組は皆本人の四十m 内、
          //   外せる残りは九十〜百三十m 先で待つ本願寺の囲み〈後備え・東西の二の手・北の門徒・東の鉄砲衆・西の門徒＝四人ずつ〉）：
          //   記憶3GB の携帯だけ、皆がカメラの後ろ（画面に写らない）で九十m 外の待つ組を三人まで。画面に写る囲み（K361）は残す
          if (over > 0 && CAP_ <= 180) {
            for (const g of rt.army.groups) {
              if (over <= 0) break;
              if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
              const live = g.units.filter((u) => u.alive && !u.gone);
              if (live.length <= 3 || live.some((u) => u.atk || u.fleeing || u.isPlayer || !farR(u.pos, 90) || !back(u.pos))) continue;
              const cut = live.filter((u) => !keep(u)).reverse();
              for (let k = 0; k < cut.length && over > 0 && live.length - k > 3; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
            }
          }
          // 11/29 10:45 UTC 同（K564：mem=3〈予算180〉の数えで 5〜30秒 194〜205。DIAG=15 で外せる残りは味方の将の供回り＝
          //   八十四m 先の先手に交じる信長の手〈将一・供回り十〉・カメラの後ろの明智光秀の手〈供回り十〉。供回りの足し〈lord_retinue.js〉は三人を割った時だけ足す）：
          //   記憶3GB の携帯だけ、将一人に供回りを三人まで残し、八十五m 外か、カメラの後ろで四十m 外の斬り合っていない者から外す（八十三m 先の本願寺の鉄砲衆の供回り九人も同じ）
          if (over > 0 && CAP_ <= 180) {
            const byL = new Map();
            for (const u of rt.army.units) {
              const L = u.officerGuard;
              if (!u.alive || u.gone || !L || !L.alive || u.name || u.isStandard || u.stdHeld || u.mounted || u.isPlayer || u.isSub) continue;
              (byL.get(L) || byL.set(L, []).get(L)).push(u);
            }
            for (const gu of byL.values()) {
              if (over <= 0) break;
              let n = gu.filter((u) => !u.fleeing).length;
              for (const u of gu) {
                if (over <= 0 || n <= 3) break;
                if (u.atk || u.fleeing || u.target && u.target.alive || !(farR(u.pos, 85) || back(u.pos) && farR(u.pos, 40))) continue;
                try { rt.army.despawn(u); over--; n--; } catch (e) { /* そのまま */ }
              }
            }
          }
        }
      }
    }
    // 11/21 11:40 UTC クラウド 天王寺砦の持ち主（K564・K457）：act bot 11:31 の足跡で、道の始めの行軍の列（飾りの味方十八人・march_open.js・自動の道）が
    //   131秒から終わりまで南の門の土橋の手前 (-8,-36) に「道」の下知のまま動かず立ち続けた（noAI の人形・狙われず斬り合わない・生きた兵の数を十八人ふさぐ）。
    //   雑賀・関ヶ原と同じ手：着いた後は、列の誰もが本人の七十m の外なら外す。そばで敵が二十m 内へ来たら、ふつうの味方の備として門で戦わせる
    { const mg = F.marchG;
    // 11/28 クラウド 天王寺砦の一時間の持ち主（K564：記憶3GB〈予算180〉の信長で出陣の30秒で 224・うち行軍の列十八人が本人の七十二m 後ろ）：
    //   記憶3GB の携帯だけ、外し始めを四十五秒→二十五秒に。本人の四十〜七十m の列もカメラの後ろなら外す（画面に写る所は今までどおり残す）
    // 11/29 09:45 UTC 同（K564：今の main の mem=4〈予算205〉描かずの数えで 30秒 212・60秒 210＝列十八人が四十五秒まで残り越えた）：記憶の予算のある携帯は皆、二十五秒から・カメラの後ろの四十〜七十m も外す
      if (mg && !F._mgOff && rt.t > (MEM_BUDGET.real && MEM_BUDGET.real <= 205 ? 25 : 45) && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const p = rt.player.u.pos, us = (mg.units || []).filter((u) => u.alive && !u.gone);
        const tight = MEM_BUDGET.real && MEM_BUDGET.real <= 205, cam = rt.camera?.position;
        // 11/28 12:50 クラウド 天王寺砦の一時間の持ち主（act bot 1234 の三本目：打って出の後 296〜321秒、列の残りの槍一人が南の門の口 (-1,-42) に attack のまま二十五秒立つ）：
        //   打って出（段3）からは門の守りも外へ出るので、列の残りは役が無い。斬り合っていない者は、段3 では本人の三十m 外でカメラの後ろなら、段4 からは四十m 外なら外す
        // 11/28 15:05 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1432・1445：起きた後の列が 70秒に土橋の手前 (-7,-35) で attack のまま、
        //   届かない行き先を持って二十秒立った★・三本に一本）：段3 より前も、起きた後に八秒動かず斬り合っていない者は、本人の三十m 外でカメラの後ろなら外す
        if (us.length && F.step < 3 && F._mgWake) {
          for (const u of us) {
            if (u.target || u.atk) { u._tnMgS = 0; continue; }
            const mv = u._tnMgP ? Math.hypot(u.pos.x - u._tnMgP.x, u.pos.z - u._tnMgP.z) : 9;
            u._tnMgP = { x: u.pos.x, z: u.pos.z };
            u._tnMgS = mv < 0.5 ? (u._tnMgS || 0) + 1 : 0;
            if (u._tnMgS < 8) continue;
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            const behind = !cam || (u.pos.x - cam.x) * (p.x - cam.x) + (u.pos.z - cam.z) * (p.z - cam.z) > 0;
            if (d > 30 && behind) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
          }
        }
        if (us.length && F.step >= 3) {
          for (const u of us) {
            if (u.target || u.atk) continue;
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            const behind = !cam || (u.pos.x - cam.x) * (p.x - cam.x) + (u.pos.z - cam.z) * (p.z - cam.z) > 0;
            // 12/23 02:00 UTC クラウド 天王寺砦の持ち主（遊んだ人の声 12/22 K1343「味方や敵が急に消える・現れる」）：段4 からも、画面に写る（カメラの前の）四十m 外の者は外さず、カメラの後ろへ回ってから外す（?k1223mg=0 で前）
            if (F.step >= 4 ? d > 40 && (behind || /[?&]k1223mg=0/.test(globalThis.location?.search || '')) : d > 30 && behind) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
          }
          if (!us.some((u) => u.alive && !u.gone)) F._mgOff = true;
        }
        if (!us.length || F._mgOff) F._mgOff = true;
        else if (!us.some((u) => {
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (d < 40 || d < 70 && !tight) return true;
          // 記憶3GB の携帯：四十〜七十m の者は、カメラの後ろ（画面に写らない）なら外してよい
          return d < 70 && (!cam || (u.pos.x - cam.x) * (p.x - cam.x) + (u.pos.z - cam.z) * (p.z - cam.z) > 0);
        })) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
        else if (!F._mgWake) {
          const c = mg.center?.();
          if (c && (rt.t > 70 || rt.army.units.some((u) => u.alive && u.team !== mg.team && !u.isStruct && !u.fleeing && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 20))) {
            F._mgWake = true;
            mg.noAI = false; mg.fixed = false; mg.ai = true; mg.aggro = 12; mg.seekRange = 30; mg.noRing = false; mg.arriveNoncombat = false; mg.order = 'hold'; mg.formation = 'yari'; mg._marchDone = true;
            for (const u of us) { u.noTarget = false; u.aiT = 0; }
          }
        }
      }
    }
    // 11/28 14:50 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1439：入城・合流の段で明智光秀の手が道の終わり (0,-53) に着いたまま、
    //   門の内の人込みで持ち場の六割に届かず『着いた』にならず、道の下知（path）のまま二十秒立った★）：味方の組が道を歩き終え、
    //   要が最後の点の二m 内で八秒動かない時は、着いたことにして持ち場の下知（onArrive）へ移す（兵の数・斬り合いは変えない）
    if (rt.t >= (F._tnArrT || 0)) {
      F._tnArrT = rt.t + 1;
      for (const g of rt.army.groups) {
        // 11/28 19:55 同（act bot --mobile 1947 の 206秒：明智光秀の手が門の内 (-4,-53) で道の下知のまま、着いた後の手順（onArrive）も道も無く『行き先無し』で二十秒★）：
        //   砦の内で着いた後の手順の無い道の下知の組は、真ん中が八秒 一m半の内に留まったら、その場の持ち場（hold）へ移す
        // 同 20:05（act bot --mobile 1956 の 231秒：同じ組が (1,-57)＝持ち場 (6,-53) の六歩で道の下知のまま『歩けず』二十秒★。真ん中は揺れて上の数えに掛からない）：
        //   砦の内で道の下知の組が、道の終わりへ十秒の間 一m も近づかなければ、着いたことにする（着いた後の手順があればそれへ、無ければその場の持ち場へ）
        if (g.team === 0 && g.order === 'path' && !g.routed && !g.isPlayerSquad && g.anchor && g.center) {
          // 道も到着後の下知も失った隊は、その場を持ち場にして次の命令を待つ。
          if ((!g.path || !g.path.length) && !g.onArrive) {
            const c = g.center();
            g.order = 'hold'; g.path = null; g.dest = null;
            g.anchor.x = c.x; g.anchor.z = c.z; g._tnProg = null; g._tnArrS = 0;
            continue;
          }
          const c = g.center(), e = g.path?.length ? g.path[g.path.length - 1] : [g.anchor.x, g.anchor.z], d = Math.hypot(c.x - e[0], c.z - e[1]);
          const P = g._tnProg && d > g._tnProg.d - 1 ? g._tnProg : (g._tnProg = { d, t: rt.t });
          // 12/26 14:00 UTC クラウド 天王寺砦の持ち主（13:27 の回・act bot 1349 の POSLOG_X：打って出の段の二段目は道の終わりが堀の外 (64,-112) なので、
          //   南の門へ歩く間は終わりへの真っすぐの間合いが縮まず、十秒ごとに着いた扱いで要が (64,-112) へ飛び、引き直し（?k1226er）と行き来して
          //   195〜282秒 砦の内と門の口を出られなかった）：この数えは道の終わりが砦の内の組だけにする（?k1226rb=0 で前）
          if (rt.t - P.t >= 10 && inPoly(SOTO_POLY, c.x, c.z) && (K1226RB_OFF || inPoly(SOTO_POLY, e[0], e[1]))) {
            g._tnProg = null; g._tnArrS = 0;
            const f = g.onArrive; g.onArrive = null; if (g.path) g.pathIdx = g.path.length;
            if (f) { g.anchor.x = e[0]; g.anchor.z = e[1]; try { f(g); } catch (er) { /* そのまま */ } }
            if (g.order === 'path') { g.order = 'hold'; g.path = null; g.dest = null; if (!f) { g.anchor.x = c.x; g.anchor.z = c.z; } }
            continue;
          }
          if (!g.onArrive) continue;
        } else if (g) g._tnProg = null;
        if (g.team !== 0 || g.order !== 'path' || !g.path || !g.onArrive || g.routed || g.isPlayerSquad) { if (g) { g._tnArrS = 0; g._tnArrR = null; } continue; }
        // 同 14:58（1446：(2,-56) で要が最後の点の八m 手前のまま、列の遅れ待ちで歩みが0＝二十秒）：砦の内（門の内）で要が八秒動かない時も、
        //   要を最後の点へ移してから持ち場の下知へ移す（兵は持ち場へふつうに歩く）
        const last = g.path[g.path.length - 1], ax = g.anchor.x, az = g.anchor.z;
        const moved = g._tnArrP ? Math.hypot(ax - g._tnArrP.x, az - g._tnArrP.z) : 9;
        g._tnArrP = { x: ax, z: az };
        const doneWay = last && (g.pathIdx || 0) >= g.path.length - 1 && Math.hypot(ax - last[0], az - last[1]) <= 2;
        // 11/28 17:05 同（act bot 1646 の 226秒・入城：先手に交じる信長の手の要が土橋の上 (4,-37)＝門の六歩外で、門の内の持ち場への道のまま二十秒動かず★）：
        //   土橋の上（門の外 十一歩・横八歩の内）で要が動かない時も同じに扱う（兵は門を通って持ち場へ歩く）
        const onBridge = az > T_GATE.z && az < T_GATE.z + 11 && Math.abs(ax - T_GATE.x) < 8;
        const stuckIn = last && moved < 0.3 && (inPoly(SOTO_POLY, ax, az) || onBridge) && inPoly(SOTO_POLY, last[0], last[1]);
        // 11/28 17:50 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1733 の 206秒・合流：明智光秀の手が門の内 (0,-55) で、持ち場 (-5,-52) の六歩手前のまま
        //   道の下知で二十秒立った★。要は列の遅れ待ちの補い（nudgeMarch）で少しずつ動くので、要の止まりでは拾えなかった）：
        //   組の真ん中が門の内で持ち場の十歩内にいて、一秒に三十cm も動かない時も同じに扱う（兵は持ち場へふつうに歩く）
        const c = g.center(), mc = g._tnArrC ? Math.hypot(c.x - g._tnArrC.x, c.z - g._tnArrC.z) : 9;
        g._tnArrC = { x: c.x, z: c.z };
        // 11/28 18:40 同（act bot --mobile 1835 の 241秒・合流：明智光秀の手の真ん中が門の内 (0,-61)＝持ち場 (6,-53) のちょうど十歩で二十秒★）：十歩を十四歩へ
        const stuckC = last && mc < 0.3 && inPoly(SOTO_POLY, c.x, c.z) && inPoly(SOTO_POLY, last[0], last[1]) && Math.hypot(c.x - last[0], c.z - last[1]) < 14;
        // 11/28 19:10 同（act bot --mobile 1858 の 221秒：明智光秀の手が門の内 (1,-53)＝持ち場の五歩で道の下知のまま二十秒★。真ん中が人込みで一秒に三十cm 余り揺れ、
        //   一秒ごとの比べでは数えが毎度0に戻った）：真ん中が八秒の間 一m半の内に留まった時も、すぐ持ち場の下知へ移す
        const R = g._tnArrR && Math.hypot(c.x - g._tnArrR.x, c.z - g._tnArrR.z) < 1.5 ? g._tnArrR : (g._tnArrR = { x: c.x, z: c.z, t: rt.t });
        const stuckW = last && rt.t - R.t >= 8 && inPoly(SOTO_POLY, c.x, c.z) && inPoly(SOTO_POLY, last[0], last[1]) && Math.hypot(c.x - last[0], c.z - last[1]) < 14;
        if (stuckW) g._tnArrS = Math.max(g._tnArrS || 0, 7);
        if (!doneWay && !stuckIn && !stuckC && !stuckW) { g._tnArrS = 0; continue; }
        if ((g._tnArrS = (g._tnArrS || 0) + 1) >= 8) {
          g._tnArrS = 0; g.anchor.x = last[0]; g.anchor.z = last[1];
          const f = g.onArrive; g.onArrive = null; g.pathIdx = g.path.length; try { f(g); } catch (e) { /* そのまま */ }
          if (g.order === 'path') g.order = 'hold';
        }
      }
    }
    // 11/28 クラウド 天王寺砦の一時間の持ち主（act bot 611秒・179秒 break：布陣図から立った『本願寺の北の囲み 東 一』が、共通の頭で
    //   塀の内の織田の組へ寄せ（行き先 (13,-75)＝砦の内）、侍が北の塀ぎわ (18,-90) で二十秒立った★）：囲みを破られる前（段3 より前）は、
    //   砦の外の本願寺の組が砦の内へ行き先を持ったら、寄せを解いてその場の囲みに留める（兵の数・射撃・目の前の斬り合いは変えない）。段3 から元へ戻す
    // 11/28 22:00 UTC 同（act bot --mobile 2152 の 245秒 regroup：段3 で留めを解くと『本願寺の北の囲み 東 二』が共通の頭で砦の内 (21,-62) へ寄せ直し、
    //   北東の塀ぎわ (21,-83) で二十秒★）：段3（合流・打って出）の間も同じく留め、追撃の段（段4）から下の北へ崩す扱いへ渡す
    // 12/25 10:05 UTC クラウド 天王寺砦の持ち主（act bot 0954・0957 の打って出の段：本人が砦の東の堀の外 (36〜46,-50〜-58) で、塀ぎわに留めた
    //   『北の囲み 東 二』（hold）が五〜七m 先に立ったまま寄って来ず、本人は味方の列に詰まって段の討 1〜5）：打って出の段で本人が砦の外に出たら、
    //   留めた組のうち真ん中が本人の二十m 内で塀を挟まない者は、留めを解いて本人へ懸からせる（数・強さは同じ）。?k1225sv=0 で前
    if (!K1225SV_OFF && F.step === 3 && F._tnWallStay?.length && rt.t >= (F._tnSvT || 0)) {
      F._tnSvT = rt.t + 1;
      const pu = rt.player.u, pp = pu.pos;
      if (pu.alive && !pu.gone && !inPoly(SOTO_POLY, pp.x, pp.z)) {
        F._tnWallStay = F._tnWallStay.filter((g) => {
          if (g.routed || !g.units.some((v) => v.alive)) return false;
          const c = g.center?.();
          if (!c || Math.hypot(c.x - pp.x, c.z - pp.z) > 20 || rt.army.wallBetween(c, -1, pp, false)) return true;
          g.stay = false; g.order = 'attack';
          if (g.anchor) { g.anchor.x = pp.x; g.anchor.z = pp.z; }
          for (const v of g.units) if (v.alive && !v.atk && !v.fleeing && Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z) < 22 && !rt.army.wallBetween(v.pos, -1, pp, false)) { v.target = pu; v.aiT = 0; }
          return false;
        });
      }
    }
    if (F.step < 4 && rt.ai && rt.t >= (F._tnWallT || 0)) {
      F._tnWallT = rt.t + 1;
      for (const g of rt.army.groups) {
        const A = g._ai;
        // 塀越しの護衛を個々の兵が狙い続けると、組の行き先を解いても塀際で止まる。
        // 外の囲みだけ、届かない相手を外して近くの敵を探し直す。
        if (g.team === 1 && !g.routed && !/破れ口/.test(g.name || '')) {
          for (const v of g.units) {
            const target = v.target;
            if (!v.alive || !target?.pos || inPoly(SOTO_POLY, v.pos.x, v.pos.z) ||
                !inPoly(SOTO_POLY, target.pos.x, target.pos.z) || sotoEdgeDist(v.pos.x, v.pos.z) >= 12 ||
                !rt.army.wallBetween(v.pos, -1, target.pos, false)) continue;
            v.target = null; v.moveTo = null; v.aiT = 0;
            // 12/12 09:20 UTC クラウド 天王寺砦の一時間の持ち主（act bot 0859・0900 の 122〜134秒 siege・break ★★：北の塀の外の『二の手』『北の囲み』の兵が
            //   塀の内の『主郭の護衛』を外されても次の考えで同じ的を拾い直し、塀ぎわで二十秒動かなかった）：外した的は四秒拾わせない（共通の crowdOk の避ける的・units.js と同じ口）。?k1212tk=0 で前
            if (!K1212TK_OFF) { v.crowdSkip = target; v.crowdSkipT = (rt.army.time || 0) + 4; }
            // 12/12 09:50 UTC クラウド 天王寺砦の一時間の持ち主（09:28 の残り：外された兵が別の塀越しの的〈明智光秀の手〉を拾い直し、東の塀の外 (23〜25,-52〜-56) で止まった）：
            //   外したその場で、塀の外の十八m 内の敵（塀を挟まない者）を代わりの的に渡す。居なければ今まで通り次の考えに任せる。?k1212to=0 で前
            if (!K1212TO_OFF) {
              const alt = rt.army.nearestEnemy(v, 18, (o) => !o.fleeing && !o.civ && !o.isStruct && !o.noTarget && o.pos &&
                !inPoly(SOTO_POLY, o.pos.x, o.pos.z) && !rt.army.wallBetween(v.pos, -1, o.pos, false));
              if (alt) { alt._tgtN = (alt._tgtN || 0) + 1; v.target = alt; }
            }
          }
        }
        // 12/12 12:05 UTC クラウド 天王寺砦の一時間の持ち主（act bot 1141・1147 の 136〜172秒 break ★〜★★：『北の囲み 東 二』『二の手 東寄り 一』の侍が
        //   「号令 attack・頭：無」のまま塀の内の砦の鉄砲組・本人へ行き先を持ち、塀の線から〇・七m (20,-83) で二十秒立った。下の組の留めは頭のある組だけ）：
        //   頭の無い attack の組も、真ん中が塀の外の十m 内で、兵の二人以上が塀越しの的を持てば、その場の囲みに留める（段4 で下の扱いと同じく解く）。?k1212hd=0 で前
        if (!K1212HD_OFF && g.team === 1 && !A && g.order === 'attack' && !g.stay && !g.routed && !/破れ口/.test(g.name || '')) {
          const c = g.center?.();
          if (c && !inPoly(SOTO_POLY, c.x, c.z) && sotoEdgeDist(c.x, c.z) < 10) {
            let n = 0;
            for (const v of g.units) {
              const t = v.alive && v.target;
              if (t?.pos && inPoly(SOTO_POLY, t.pos.x, t.pos.z) && !inPoly(SOTO_POLY, v.pos.x, v.pos.z) && rt.army.wallBetween(v.pos, -1, t.pos, false) && ++n >= 2) break;
            }
            if (n >= 2) {
              g.order = 'hold'; g.dest = null; g.path = null; g.stay = true;
              if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; }
              for (const v of g.units) if (v.alive && !v.atk && v.target?.pos && inPoly(SOTO_POLY, v.target.pos.x, v.target.pos.z)) { v.target = null; v.moveTo = null; v.aiT = 0; }
              (F._tnWallStay ||= []).push(g);
              continue;
            }
          }
        }
        // 11/28 18:40 同（act bot --mobile 1835 の 196秒 break：『本願寺の北の囲み 西 二』が斬り合いの頭（engage）で塀の内の明智光秀の手へ寄せ〈行き先 (13,-79)〉、
        //   北の塀の外 (18,-90) で二十秒★）：寄せる頭（engage・press・pursue・skirmish・lane）も同じに扱う。破れ口から入る組（breach）は変えない
        if (g.team !== 1 || !A || !A.goal || g.stay || g.routed || !['approach', 'flank', 'screen', 'relieve', 'engage', 'press', 'pursue', 'skirmish', 'lane'].includes(A.mode) || /破れ口/.test(g.name || '')) continue;
        const q = typeof A.goal === 'function' ? A.goal() : A.goal, c = q && g.center?.();
        // 11/28 10:50 同（act bot 234秒 regroup：同じ組が行き先 (22,-78)＝塀の角の上で inPoly が外と答え、(18,-90) で二十秒）：塀の線から三m 内の行き先も砦の内と見なす
        // 11/28 19:40 同（act bot --mobile 1907・1911 の 172秒 break：同じ組が flank・screen の頭で行き先 (22,-48)・(25,-68)＝塀の外だが、
        //   まっすぐの道が砦の内を通るので北の塀の外で二十秒★）：行き先までのまっすぐの道が砦の内を三m 刻みで通る時も、塀の内の行き先と同じに扱う
        const thru = (() => { if (!q || !c) return false; const L = Math.hypot(q.x - c.x, q.z - c.z), n = Math.min(40, Math.ceil(L / 3)); for (let i = 1; i < n; i++) { const k = i / n; if (inPoly(SOTO_POLY, c.x + (q.x - c.x) * k, c.z + (q.z - c.z) * k)) return true; } return false; })();
        if (!c || !(inPoly(SOTO_POLY, q.x, q.z) || sotoEdgeDist(q.x, q.z) < 3 || thru) || inPoly(SOTO_POLY, c.x, c.z)) continue;
        rt.ai.release(g, A);
        g.order = 'hold'; g.dest = null; g.path = null; g.stay = true;
        if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; }
        (F._tnWallStay ||= []).push(g);
      }
    } else if (F.step >= 4 && F._tnWallStay) { for (const g of F._tnWallStay) g.stay = false; F._tnWallStay = null; }
    // 南門の通過点に着いた攻め手は、古い歩き先を解いて次の敵を探す。
    // 門の口に残った点を追い続けると、後備えが柱の脇で立ち止まる。
    if (F.step < 4 && rt.t >= (F._tnGateArrivalT || 0)) {
      F._tnGateArrivalT = rt.t + 1;
      const pt = rt.player.u.team;
      for (const g of rt.army.groups) if (g && g.team === pt && !g.isPlayerSquad && g.order === 'attack') {
        for (const v of g.units) {
          const m = v.moveTo;
          if (!v.alive || v.target || v.atk || !m || Math.hypot(m.x - T_GATE.x, m.z - (T_GATE.z + 2)) > 1 ||
              Math.hypot(v.pos.x - m.x, v.pos.z - m.z) > 4) continue;
          v.moveTo = null; v.aiT = 0;
        }
      }
    }
    // 11/28 11:00 同（act bot 428秒 chase：布陣図から立った味方『信長の馬廻の後ろ 東 二』の足軽が、共通の頭で砦の外の敵 (32,-167) へ寄せ、
    //   砦の内 (12,-67) で塀を挟んで二十秒立った★）：追撃の段に砦の内に残る布陣図の味方の組が砦の外へ行き先を持ったら、寄せを解いて砦の守りに留める（兵の数は変えない）
    if (F.step >= 4 && rt.ai && rt.t >= (F._tnInT || 0)) {
      F._tnInT = rt.t + 1;
      const pt = rt.player.u.team;
      // 追撃に移っても南門の通過点を持つ味方は、門口に着いたら古い行き先を解く。
      for (const g of rt.army.groups) if (g && g.team === pt && !g.isPlayerSquad) {
        for (const v of g.units) {
          const m = v.moveTo;
          if (!v.alive || v.target || v.atk || !m || Math.hypot(m.x, m.z + 40) > 1 ||
              Math.hypot(v.pos.x - m.x, v.pos.z - m.z) > 4) continue;
          v.moveTo = null; v.aiT = 0;
        }
      }
      for (const g of rt.army.groups) {
        const A = g._ai;
        if (!g || g.team !== pt || g.isPlayerSquad || !A || !A.goal || g.stay || g.routed) continue;
        const q = typeof A.goal === 'function' ? A.goal() : A.goal, c = q && g.center?.();
        if (!c || !inPoly(SOTO_POLY, c.x, c.z) || inPoly(SOTO_POLY, q.x, q.z)) continue;
        rt.ai.release(g, A);
        g.order = 'hold'; g.dest = null; g.path = null; g.stay = true;
        if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; }
        for (const v of g.units) if (v.alive && !v.atk) { v.target = null; v.moveTo = null; }
      }
      // 11/28 12:10 UTC 同（act bot 12:02・433秒 chase：布陣図から立った『本願寺の北の囲み 西 二』の足軽が、砦の内の主郭の護衛へ寄せ
      //   〈行き先 (-15,-85)〉、北の塀の外 (-19,-100) で二十秒立った★）：追撃の段に砦の外の本願寺の組が砦の内へ行き先を持ったら、
      //   ほかの囲みの残り（chase の始め）と同じく北へ崩す（兵の数は変えない・城戸口の殿と木戸の鉄砲は崩さない）
      for (const g of rt.army.groups) {
        const A = g._ai;
        if (!g || g.team === pt || g.routed || g.noRout || (F.kidoG || []).includes(g)) continue;
        const q = A?.goal ? (typeof A.goal === 'function' ? A.goal() : A.goal) : null, c = g.center?.();
        // 11/28 20:45 同（act bot --mobile 2038 の 345秒 chase：『本願寺の北の囲み 西 一』の足軽が行き先 (-32,-67)＝塀の外のまま、
        //   塀の内 九m の主郭の護衛へ掛かって北西の塀の角の外 (-22,-83) で二十秒★）：塀ぎわ（八m 内）の組で、兵の掛かる相手が砦の内にいる時も同じく北へ崩す
        // 行き先が塀の外でも、砦の内の護衛を狙う組は塀越しに足踏みする。
        const tIn = c && g.units.some((v) => {
          if (!v.alive) return false;
          const target = v.target || (sotoEdgeDist(v.pos.x, v.pos.z) < 10 && rt.army.nearestEnemy(v, 15));
          return target?.pos && inPoly(SOTO_POLY, target.pos.x, target.pos.z) && rt.army.wallBetween(v.pos, -1, target.pos, false);
        });
        if (!c || inPoly(SOTO_POLY, c.x, c.z) || !(q && (inPoly(SOTO_POLY, q.x, q.z) || sotoEdgeDist(q.x, q.z) < 3) || tIn && sotoEdgeDist(c.x, c.z) < 10)) continue;
        if (A) rt.ai.release(g, A);
        g.stay = false; g.morale = 0; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
        for (const v of g.units) if (v.alive) { v.target = null; v.moveTo = null; v.aiT = 0; }
      }
    }
    // 15分の段（prototype/src/tennoji/*.js）
    F.paceHarada?.update(dt); F.paceYabure?.update(dt); F.paceFushou?.update(dt); F.paceHangeki?.update(dt); F.paceOiuchi?.update(dt); F.paceYoin?.update(dt);
    (F.paceSento ||= installSento(rt)).update(dt);
    // 鉦の後の逃がしは endFleeTick（win から時計で回す）
    // 11/19 03:55 UTC クラウド 天王寺の持ち主（act bot 429秒・chase：城戸口から打って出た殿〈号令 attack〉と崩れた組の兵〈flee〉が本人の三歩で6秒立った★）：
    //   追撃の段も半秒ごとに本人の六歩内を見て、崩れた組の者は逃がし、殿の組の者は二秒より長く立てば本人へ掛からせる
    if (F.step === 4 && !F.ending && (F._chaseNearT = (F._chaseNearT || 0) - dt) <= 0) {
      F._chaseNearT = 0.5;
      endFleeTick(rt);
      const P = rt.player.u;
      chaseTurnBack(rt);
      for (const q of F.kidoG || []) if (!q.kidoRetreat && q.order !== 'flee' && !q.routed) for (const o of q.units) {
        if (!o.alive || o.dying || o.fleeing || o.target || o.atk || o.noTarget || Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) > 4) { o._chaseIdle = 0; continue; }
        if ((o._chaseIdle = (o._chaseIdle || 0) + 0.5) < 2) continue;
        o.target = P; o.aiT = 0; o._chaseIdle = 0;
      }
      // 12/05 10:50 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile POSLOG：打って出た殿の十一人が皆 本人を狙って囲み、
      //   本人は受け流し四十九回のまま九十秒 討ち取りが増えず、殿と一緒に北へ流れた）：本人に着いた殿は組の追尾（focus）を外し、
      //   本人を狙うのは近い三人まで。残りは八歩内の味方の兵と斬り合う（人も強さも変えない）
      for (const q of F.kidoG || []) if (!q.kidoRetreat && !q.routed) {
        const on = [];
        for (const o of q.units) if (o.alive && !o.dying && !o.fleeing && o.target === P) on.push([Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z), o]);
        if (q.focus === P && on.some((e) => e[0] < 5)) { q.focus = null; q.noHunt = true; q.seekRange = 30; }
        if (on.length <= 3) continue;
        on.sort((a, b) => a[0] - b[0]);
        for (const [, o] of on.slice(3)) {
          let bd = 64, foe = null;
          for (const a of rt.army.units) if (a.team === 0 && a !== P && a.alive && !a.dying && !a.fleeing && !a.woundOut) {
            const d = (a.pos.x - o.pos.x) ** 2 + (a.pos.z - o.pos.z) ** 2;
            if (d < bd) { bd = d; foe = a; }
          }
          if (foe) { o.target = foe; o.atk = null; o.aiT = 0.8; }
        }
      }
      // 12/12 16:45 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 描かず 1635 の一本目：追撃の段の 496〜498秒、打って出た殿の足軽四人と
      //   鉄砲衆の武将の床の一太刀（足軽21＝命の一割四分）が二秒に六つ重なり、命110→0。何に斬られたか分からないまま倒れた）：
      //   信長で出陣の追撃の段は、本人の命が四割を切った時、本人の五m 内で本人を狙う殿・本願寺の者を六m 下がらせ、三秒は刃を当てさせない
      //   （六秒に一度まで〈16:55 八秒→六秒：1643 の一本目は命37 のまま八秒の間に遠くの備の弓と殿の侍に重ねられ倒れた〉。数・強さ・味方との斬り合いは変えない。退く間に本人が下がるか斬り返すかを選べる・?k1212sb=0 で前）
      if (rt.G.lord && P.alive && P.hp < P.maxHp * 0.4 && rt.t >= (F._tnSbT || 0) && !/[?&]k1212sb=0/.test(globalThis.location?.search || '')) {
        let n = 0;
        for (const o of rt.army.units) {
          if (o.team !== 1 || !o.alive || o.dying || o.fleeing || o.target !== P) continue;
          const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.hypot(dx, dz);
          if (d > 5) continue;
          o.target = null; o.atk = null; o.aiT = 0.3;
          o.moveTo = { x: P.pos.x + dx / (d || 1) * 6, z: P.pos.z + dz / (d || 1) * 6 };
          n++;
        }
        // 下がる間の三秒は、共通の反撃の間（army_combat：本人への刃は空を切る）で掛からせない
        if (n) { F._tnSbT = rt.t + 6; rt.army.playerCounterUntil = Math.max(rt.army.playerCounterUntil || 0, rt.army.time + 3); }
      }
      // 11/29 02:55 UTC クラウド 天王寺砦の一時間の持ち主（K582・中学生 bot --mobile 416秒 chase：打って出た殿の真ん中の印（sallyAt）に着いても、
      //   殿は皆、六歩より外で味方と斬り合い、六秒なにも起きなかった★★）：印の六m 内に着いたら、二十五m 内の殿の二人までを本人へ向ける（人は足さない）
      const s = sallyAt(rt);
      if (s && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) <= 6) {
        const near = [];
        for (const q of F.kidoG || []) if (q.kidoNear && !q.kidoRetreat && !q.routed) for (const o of q.units) {
          if (!o.alive || o.dying || o.gone || o.fleeing || o.noTarget || o.woundOut) continue;
          if (o.target === P) { near.length = 0; near.push(null); break; }
          const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
          if (d <= 25) near.push([d, o]);
        }
        if (near[0] !== null) { near.sort((a, b) => a[0] - b[0]); for (const [, o] of near.slice(0, 2)) { o.target = P; o.aiT = 0; } }
      }
    }
    // 発砲時の硝煙だけを流す。固定地点から重ねると、無人の竹束も撃ち続け、兵が煙に埋まる。
    F.gunSmoke?.update(dt);
    kakoi.tick(rt, dt);   // K361 四方の囲み
    // 12/25 22:25 UTC クラウド 天王寺砦の持ち主（21:15 の未「城戸口の東で立つ名の無い円陣の侍の組」：act bot 2109 の POSLOG で、
    //   その組は大将の旗本の輪（taisho_guard.js・羽柴秀吉と信長の輪・名の無い侍七〜八人）。追撃で大将が城戸口まで先に歩き、輪の兵が
    //   四十〜八十m 遅れ、一人が (43,-208) に二百五十秒置き去り＝要から二百m 余り離れて動かない）：追撃と終の段の間、味方の大将の輪の兵で、
    //   大将から五十m より離れ、十五秒で一m 半も動かず、間近（六m）の敵と斬り合っていない者は、考えを起こし直して大将の方へ歩かせる
    //   （兵の数・出し入れ・強さは変えない。歩かせるだけ）。?k1225gs=0 で前
    if (F.step >= 4 && (F._tnGsT = (F._tnGsT || 0) - dt) <= 0 && !/[?&]k1225gs=0/.test(globalThis.location?.search || '')) {
      F._tnGsT = 3;
      const pt = rt.player.u?.team ?? 0, GS = F._tnGsM || (F._tnGsM = new WeakMap());   // 兵に字を足さない（兵の字の見張り）
      for (const g of rt.army.groups) {
        const L = g.taishoGuard;
        if (!L || g.team !== pt || !L.alive) continue;
        for (const u of g.units) {
          if (!u.alive || u.fleeing || u.downed || u.woundOut || u.climb || u.perch) { GS.delete(u); continue; }
          const dl = Math.hypot(u.pos.x - L.pos.x, u.pos.z - L.pos.z);
          if (dl < 50) { GS.delete(u); continue; }
          const t = u.target;
          if (t?.alive && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 6) { GS.delete(u); continue; }
          const s = GS.get(u);
          if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1.5) { GS.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
          if (rt.t - s.t < 15) continue;
          const k = Math.min(12, dl) / dl;
          u.target = null; u.atk = null; u.bind = null; u.charging = false; u.aiT = 0; u.detailNextAt = 0; u.pinT = 0;
          u.moveTo = { x: u.pos.x + (L.pos.x - u.pos.x) * k, z: u.pos.z + (L.pos.z - u.pos.z) * k };
          GS.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t });
          F._tnGsN = (F._tnGsN || 0) + 1;
        }
      }
    }
    // 11/17 クラウド（tennoji の持ち主・見回りの「打って出・追撃で号令『続け』に組の数人しか動かない」三度目）：
    //   描かずの act bot で数えると、組は一緒に突っ込む（ally_charge）の「かかれ」のまま本人の三十〜五十歩後ろで斬り合い、
    //   「続け」は使番が走る間届かなかった。打って出と追撃の間だけ、本人から二十二歩より離れて斬り合う組は「ついて来い」へ戻す
    //   （ally_charge が十二秒敵を見ない時に戻すのと同じ戻し方。組は本人のそばで斬り合う。兵の数・強さは変えない）
    //   使番待ちの「続け」がある間は毎コマ見る（半秒おきでは、押し直しの度に使番待ちが残っていた）
    if (F.step >= 3 && F.step < 5 && ((F.sqLeashT = (F.sqLeashT || 0) - dt) <= 0 || rt.squadGroups?.some((g) => g.pending?.id === 'follow'))) {
      F.sqLeashT = 0.5;
      const pu = rt.player.u;
      if (pu?.alive) for (const g of rt.squadGroups || []) {
        // 11/18 クラウド（持ち主の回）：使番が走る間（pending）の「続け」が、使番の着く秒＋三秒を過ぎても届かない組は、その場で「ついて来い」にする
        //   （斬り合いの中の組へ使番が寄れず、見回りで「続け」に組の数人しか動かない残りの二回がこれ。使番が後で着いても pending が違うので何もしない）
        if (g.count && !g.routed && g.pending?.id === 'follow') {
          const pd = g.pending;
          pd._tq ??= rt.t;
          const gc = g.center();
          //   本人から二十五歩の内なら声が届く：使番を待たずにすぐ（見回り 547秒 14歩先の三人が使番待ちで動かなかった）
          if (Math.hypot(gc.x - pu.pos.x, gc.z - pu.pos.z) <= 25 || rt.t - pd._tq > (pd.t || 0) + 3) {
            g.pending = null;
            g.order = 'follow';
            for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.3); }
          }
          continue;
        }
        if (!g.count || g.routed || g.pending || g.order !== 'attack' || !g._apCharge) continue;
        const c = g.center();
        if (Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) <= 22) continue;
        g.order = 'follow';   // _apCharge は残す：本人が斬り合う間に、すぐまた遠くへ「かかれ」で引き出されない（ally_charge が十二秒の後に下ろす）
        for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.3); }
      }
    }
    if (F.gateMob?.noRout && rt.t > 40) {
      F.gateMob.noRout = false;
      // 10/31 遊べる難しさ：三方の一斉の寄せに、門内の守りが二十秒で崩れていた（人でも守れない数の差）。
      //   門外へ突いて出た明智の手を、寄せが着く前に門内へ引かせ、守りに数える（兵は足さない）。
      if (!spent(F.gateSally) && !F.defenders.includes(F.gateSally)) {
        defendGate(F.gateSally, -2, T_GATE.z - 4);
        F.gateSally.defMult = 1.3;
        if (!/[?&]k1213mc=0(&|$)/.test(globalThis.location?.search || '')) F.gateSally.missileCover = 2.5;   // 12/13 門内へ引いたら柵の陰の守り（上の K1213_MC と同じ）
        F.defenders.push(F.gateSally); F.fighters.push(F.gateSally);
      }
    }
    // 大軍の補いは三秒ごとに動く一隊だけ。列の足元へ散らし、中央から煙を噴かせない。
    F.hostDustT = (F.hostDustT || 0) - dt;
    if (F.hostDustT <= 0 && F.hostE.length) {
      F.hostDustT = 3;
      const host = F.hostE[F.hostDustI || 0], army = host.army;
      F.hostDustI = ((F.hostDustI || 0) + 1) % F.hostE.length;
      // 遠景を省いた控えには歩みの値も幅もない。砂ぼこりだけ省き、戦の段取りは続ける。
      if (!rt.over && !F.ending && host.visible && army.U && (army.U.uMarch.value > .2 || army.rout)) {
        const lateral = Math.sin(rt.t * 1.7) * army.hw0 * .7;
        const x = host.position.x + army.cx + army.off.x + Math.cos(army.facing) * lateral;
        const z = host.position.z + army.cz + army.off.z - Math.sin(army.facing) * lateral;
        if (
          Math.hypot(x - rt.player.u.pos.x, z - rt.player.u.pos.z) < 160 &&
          !(rt.world.rainLevel > .4 || rt.world.wetness > .5) && !rt.world.inWaterAt(x, z))
          rt.world.dustCloud(x, z, false, true);
      }
    }
    for (let i = rt.markers.length - 1; i >= 0; i--) {
      const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id);
    }
    if (F.K) F.K.tick(dt);
    for (const link of F.hostLinks) {
      // 狭い曲輪へ軽い大軍を押し込まない。列を失った局地の隊も遠景で戦い続けない。
      link.light.visible = !spent(link.q) && !inPoly(SOTO_POLY, link.q.anchor.x, link.q.anchor.z);
    }
    if (F.ending || !rt.player.u.alive || rt.over) {
      if (F.shelterShown) { rt.objRemove('shelter'); rt.unmark('shelter'); F.shelterShown = false; }
      return;
    }
    if (F.step === 1 && rt.t >= (F.gunEventAt || 0)) {
      const gun = F.gunA.units.find((u) => u.alive && !u.gone && !u.dying && !u.woundOut && !u.fleeing && u.fireT > 0);
      if (gun) { F.gunEventAt = rt.t + 8; battleEvent(rt, EVENT_VOLLEY, gun.pos, F.gunA, 1, true, '本願寺の鉄砲が救援の列を撃つ'); }
    }
    // 11/18 16:30 の回 持ち主（act bot 306秒：本願寺の鉄砲衆が城の方 (36,-31) への行き先を持ったまま (28,-90) で隊速0、馬上の鈴木孫一が二十秒立ち尽くした）：
    //   北の本隊の組が行き先を持って十五秒動かなければ、今いる所で構え直して迎え撃つ（人は足さない・減らさない）
    //   11/18 17:55 同じ回の続き（act bot 313秒：鈴木孫一が「再攻撃の一段目」の道（行き先 (22,-62)）を持ったまま (18,-91) の塀に当たり隊速0で二十秒）：
    //   攻めの道を持つ組も十五秒動かなければ、道を外して今いる所から近い敵へ掛からせる（攻めの下知は残す）
    // 11/19 06:50 UTC クラウド 天王寺砦の持ち主（act bot 344秒・追撃の段：鈴木孫一の鉄砲衆が「再攻撃の一段目」の道（行き先 (21,-65)）を持ったまま (28,-90) の塀に当たり二十秒）：
    //   追撃の段でも同じ見回りを回す
    if (F.step === 3 || F.step === 4) for (const q of F.last) {
      // 11/18 20:10 クラウド 天王寺砦の持ち主（act bot 306秒：本願寺の鉄砲衆十三人が行き先無しの攻めの下知のまま、砦の北東の角 (22,-78) の塀ぎわで一点に重なり止まった。
      //   塀の内の味方を相手に取り、塀を越せず寄れなかった）：行き先の無い攻めの組が十五秒動かず、誰とも三歩内で斬り合っていなければ、
      //   堀の外の道（東か西）へ出して近い敵へ掛からせる（人は足さない・減らさない）
      if (!gone(q) && q.order === 'attack' && !q.path && !q.dest && (q.anchorSpeed ?? 1) <= 0.05 &&
        !q.units.some((u) => u.alive && u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3))) {
        q._tnIdleT ??= rt.t;
        if (rt.t - q._tnIdleT > 15) {
          const c = q.center(); q._tnIdleT = null;
          q.focus = null; q.followColumnRoad = true;
          march(q, [[c.x >= 0 ? 42 : -48, c.z]], 'attack', 0);
          q.seekRange = Math.max(q.seekRange || 0, 60);
          for (const u of q.units) if (u.alive) { u.target = null; u.aiT = 0; u.moveTo = null; }
          continue;
        }
      } else q._tnIdleT = null;
      const pathAtk = q.order === 'attack' && (q.path || q.dest);
      if (gone(q) || (q.order !== 'move' && !pathAtk) || (q.anchorSpeed ?? 1) > 0.05) { q._tnStillT = null; continue; }
      q._tnStillT ??= rt.t;
      if (pathAtk && rt.t - q._tnStillT > 15) {
        q._tnStillT = null; q.path = null; q.dest = null; q.onArrive = null; q.seekRange = Math.max(q.seekRange || 0, 60);
        q.signalSerial = (q.signalSerial || 0) + 1;
        for (const u of q.units) if (u.alive) { u.aiT = 0; u.moveTo = null; }
        continue;
      }
      if (rt.t - q._tnStillT > 15) {
        const c = q.center(); q._tnStillT = null;
        q.order = 'hold'; q.dest = null; q.path = null; q.onArrive = null; q.guard = true;
        if (q.anchor) { q.anchor.x = c.x; q.anchor.z = c.z; } else q.anchor = { x: c.x, z: c.z };
        q.signalSerial = (q.signalSerial || 0) + 1;
        for (const u of q.units) if (u.alive) { u.aiT = 0; u.moveTo = null; }
      }
    }
    // 11/18 17:50 クラウド持ち主（描かずの通し：打って出の段 310〜350秒、本人の六歩内に本願寺の鉄砲衆・本隊が八〜十八人群がり、
    //   打てるのは二人ずつなので残りは本人の周りに輪を作って待ち、四十秒討ち取り0。本人の脇の織田の兵は誰とも当たらなかった）：
    //   本人を狙う敵が八歩内に六人を超えたら、遠い者から、本人の十八歩内の織田の兵へ相手を替える（人は足さない・減らさない）
    // 11/28 12:55 クラウド 天王寺砦の一時間の持ち主（act bot 1242 の一本目 275〜281秒 sortie：本人が味方の列の先頭の三歩前の印に着き、
    //   列が門の口で詰まる間（一段目・佐久間と若江衆 (0,-41)）六秒なにも起きず★★）：印（SORTIE_FRONT）の五歩内で四秒待ったら、組頭が列を待つ訳を一度言う（二十秒に一度まで・人も印も変えない）
    if (F.step === 3 && !F.ending && rt.player.u.alive) {
      const me = rt.player.u.pos;
      // 11/28 18:50 同（act bot --mobile 1847 の 288秒 sortie：印が列の先頭と共に動いて二度目に着いた時、二十秒に一度の縛りで台詞が出ず六秒なにも起きない★★）：
      //   印の十歩内で二秒待ったら言い、九秒に一度まで。同じ文は続けず二つの文を替わる替わる（同じ文は十八秒に一度）
      const atFront = sortieWaypoint(rt) === SORTIE_FRONT && Math.hypot(me.x - SORTIE_FRONT.x, me.z - SORTIE_FRONT.z) < 10;
      F._tnFrontWait = atFront ? (F._tnFrontWait || 0) + dt : 0;
      if (F._tnFrontWait >= 2 && rt.t >= (F._tnFrontSayT || 0)) {
        F._tnFrontSayT = rt.t + 9;
        const k = (F._tnFrontSayK = ((F._tnFrontSayK || 0) + 1) % 2);
        if (rt.G.lord) rt.say('佐久間信盛', k ? '先手が門を抜ければ、共に北へ進みます！' : '後の列が土橋を渡っております。しばしお待ちを！', 3.5);
        else rt.say('組頭', k ? '槍を揃えて待て。先の衆が門を抜けたら北へ！' : '後ろの列が土橋を渡っておる。前へ出過ぎるな！', 3.5);
      }
    }
    if (F.step === 3 && rt.t >= (F._tnCrowdT || 0)) {
      F._tnCrowdT = rt.t + 0.5;
      const me = rt.player.u, crowd = [];
      for (const e of rt.army.units) {
        if (!e.alive || e.team === me.team || e.fleeing || e.target !== me) continue;
        const d = Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
        if (d < 8) crowd.push([d, e]);
      }
      // 11/19 00:50 UTC クラウド 天王寺の持ち主（act bot 段4 の本人の討ち取り 0・1：東の鉄砲衆の侍・足軽と北の門徒が本人の四歩半に三人以上寄り、
      //   本人は囲まれて堀の外を西へ下がり続け、二十五秒で一人しか討てなかった）：刀槍で本人を狙う者は近い三人まで、残りは脇の織田の兵へ（鉄砲・弓は六人まで）
      let melee = 0;
      crowd.sort((p, q) => p[0] - q[0]);
      for (const c of crowd) c[2] = c[1].type !== 'gun' && c[1].type !== 'bow' && ++melee > 3;
      if (crowd.length > 6 || melee > 3) {
        const allies = [];
        for (const a of rt.army.units) if (a.alive && a !== me && a.team === me.team && !a.fleeing && !a.woundOut && Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 18) allies.push(a);
        if (allies.length) {
          for (let k = 0; k < crowd.length; k++) {
            if (k < 6 && !crowd[k][2]) continue;
            const e = crowd[k][1];
            let best = null, bd = 1e9;
            for (const a of allies) { const d = Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z); if (d < bd) { bd = d; best = a; } }
            e.target = best; e.aiT = 1.5;
          }
        }
      }
    }
    if (F.step === 3) for (let i = 0; i < F.last.length; i++) {
      const q = F.last[i];
      if (!gone(q) && !q.sortieMarked && sightPoint(rt, q.anchor)) { q.sortieMarked = true; rt.marker('sortieEnemy' + i, () => q.center(), '北の本隊の旗', { red: true, group: q }); }
    }
    // 城戸口では集合印でなく、実際の殿との間合いで参戦を記録する。
    // 北の囲みでも同じ条件で本人の参戦を記録する。
    // 半秒の見回りより短い槍の振りも取りこぼさず、敵のいない印で構えただけでは果たさない。
    if ((F.step === 3 && !F.sortieHelp) || (F.step === 4 && F.kidoCut && !F.kidoHelp)) {
      const me = rt.player.u;
      const groups = F.step === 3 ? F.last : F.kidoG;
      if (!me.gone && !me.dying && !me.woundOut && !me.fleeing && (me.atk || me.swing || me.guard)) for (const g of groups) {
        if (g.kidoRetreat) continue;
        for (const enemy of g.units) {
          if (!enemy.alive || enemy.gone || enemy.dying || enemy.noTarget || enemy.fleeing || enemy.woundOut) continue;
          if (Math.hypot(enemy.pos.x - me.pos.x, enemy.pos.z - me.pos.z) <= 8 &&
              Math.abs(enemy.pos.y - me.pos.y) < 3 && !rt.army.wallBetween(me.pos, -1, enemy.pos, false)) {
            if (F.step === 3) F.sortieHelp = true;
            else F.kidoHelp = true;
            break;
          }
        }
        if (F.step === 3 ? F.sortieHelp : F.kidoHelp) break;
      }
    }
    F.scanT = (F.scanT || 0) - dt;
    if (F.scanT > 0) return;
    const span = 0.5 - F.scanT; F.scanT = 0.5;
    // 11/29 03:50 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 0339 の 445秒 chase：崩れた『北の門徒』『本願寺の後備え』の者が
    //   背を向ける前に相手を持ったまま斬り合う★4回）：追撃の段は半秒ごとに、崩れた敵の組で相手を持つ者だけ、背を向ける間（routIn）は振りを外し、
    //   それを過ぎた者は逃げに入れる（崩れていない組・本人の組は変えない）
    if (F.step === 4) for (const g of rt.army.groups) {
      if (!g || !g.routed || g.team === rt.player.u.team || g.isPlayerSquad || !g.units) continue;
      for (const o of g.units) {
        if (!o.alive || o.dying || o.gone || o.fleeing || !(o.target || o.atk)) continue;
        o.target = null; o.atk = null; o.swing = null; o.bind = null; o.charging = false;
        if (o.routIn > 0) continue;
        o.routIn = undefined; o.fleeing = true; o.fleeT = rt.army.time; if (!g.fleeDir) g.fleeDir = { x: 0, z: -1 };
        o.squadRallyTo = null; o.turnBack = 0; o.aiT = 0;
      }
    }
    if (F.fighters) nudgeMarch(F.fighters, span);
    // 追撃の途中で再攻撃の列が足を止めた場合は、城戸口への下知を掛け直す。
    // 門や堀を越えた後だけに限り、兵を移さず四列で進ませる。
    if (F.step === 4) for (const [g, x] of [[F.nobu, 0], [F.saku, -12], [F.taki, 22], [F.ake, 6], [F.honjin.guard, -6]]) {
      if (gone(g) || g.routed || g.order !== 'hold' || g.anchor.z >= -112 ||
          Math.hypot(g.anchor.x - F.kz.x, g.anchor.z - F.kz.z) <= 80) continue;
      g.followColumnRoad = true;
      march(g, [[KIDO.x + x, KIDO.z + 20]], 'hold', Math.PI, 4);
      g.aggro = 6; g.fire = false;
      const arrive = g.onArrive;
      g.onArrive = (a) => { arrive(a); a.aggro = 24; a.fire = true; };
    }
    // 12/25 03:40 UTC クラウド 天王寺砦の持ち主（act bot 0140 の 613秒『再攻撃の二段目』七人 hold (25,-344)・0152 の 392秒『再攻撃の一段目』三人 hold (-5,-322)
    //   が敵の二十五m 内で『持ち場へ歩けず』二十秒立つ。上の掛け直しは城戸口の八十m の外の要にしか効かず、要が先へ進んだ後の残りの兵が止まる）：
    //   追撃・終の段も逆寄せ（K1224AH・K1224AQ）と同じく、hold の味方の組で誰も槍を向けていない時だけ、手すきの兵は二十五m 内の逃げない敵へ掛かり、
    //   それでも誰も掛からなければ（持ち場の兵が掛かるのは十五m 内・後ろの段は三〜六m 内だけ）持ち場をその敵の三m 手前へ寄せる（元の持ち場から四十m まで・敵が居なくなれば戻す・数・強さは同じ・?k1225ch=0 で前）
    if (F.step === 4 && !K1225CH_OFF) tnHoldReach(rt);
    // 12/25 12:05 UTC クラウド 天王寺砦の持ち主（11:27 の回・act bot 1146 の 182秒：打って出の段の初め、門内で出待ちの『再攻撃の二段目』十二人が hold のまま
    //   破れ口から入り直す門徒を二十五m 内に置いて誰も掛からず『持ち場へ歩けず』）：打って出の段も、手すきの兵は二十五m 内の逃げない敵へ掛かる（持ち場は動かさない・数・強さは同じ・?k1225sh=0 で前）
    else if (F.step === 3 && !K1225CH_OFF && !K1225SH_OFF && rt.t >= (F._sh25 || 0)) { F._sh25 = rt.t + 0.5; tnHoldReach(rt, true); }
    // 12/25 20:55 UTC クラウド 天王寺砦の持ち主（act bot 2030 の 177秒『塀に塞がれ』・POSLOG 2045/2046：再攻撃の二段目が門の口で道を終えると、
    //   東の堀を回らず西へ向き、塀越しの西の破れ口の門徒 (-30,-71) や西の道を回る新手 (-68〜-84,-36〜-46) を追って砦の西の塀ぎわ・南西の野へ三十秒余り逸れた）：
    //   打って出の段は、行き先が東（持ち場 x>30）の二段の兵が、塀を挟む敵か、自分より八m 以上西の敵を的にしたら外し、四秒拾わせない（数・強さ・道は同じ）。?k1225w2=0 で前
    if (F.step === 3 && !/[?&]k1225w2=0/.test(globalThis.location?.search || '') && rt.t >= (F._tnW2T || 0)) {
      F._tnW2T = rt.t + 0.5;
      for (const g of [F.saku, F.taki, F.nobu, F.ake, F.honjin?.guard]) {
        if (!g || !g.units || !g.anchor || g.anchor.x <= 30 && (K1226ER_OFF || !F._tnEast?.some((e) => e[0] === g))) continue;
        for (const v of g.units) {
          const t = v.alive && !v.isPlayer && !v.atk && v.target;
          if (!t?.pos || Math.hypot(t.pos.x - v.pos.x, t.pos.z - v.pos.z) < 4) continue;
          if (t.pos.x < v.pos.x - 8 || rt.army.wallBetween(v.pos, -1, t.pos, false)) {
            v.crowdSkip = t; v.crowdSkipT = (rt.army.time || 0) + 4; v.target = null; v.moveTo = null; v.aiT = 0;
          }
        }
      }
    }
    // 12/26 02:10 UTC クラウド 天王寺砦の持ち主（act bot 0017 の 231秒★『再攻撃の二段目』の蜂屋頼隆が砦の内 (3,-37) で塀に塞がれ二十秒・
    //   POSLOG 0150：二段目は門の口 (2,-50) で道を終えた扱いになり〈号令 attack・考え ai・探す九十m〉、要が西の鈴木孫一の備 (-37,-28) へ寄って、
    //   東の堀を回らず砦の南を西へ九十m 逸れた。上の『塀越し・西の的を外す』は要が東（x>30）の組にしか効かず、要が西へ寄った組には掛からなかった）：
    //   打って出の段に東へ出した五つの組で、道を終えたのに要も真ん中も砦の南の半ば（x<25・z>-70）に居る組は、真ん中から南の門の外→東の角→元の行き先へ
    //   道を引き直す（一つの組に二十秒に一度・数・強さ・着いた後の下知は同じ・兵の出し入れは触らない）。上の的外しも東へ出した組なら要の位置を問わず掛ける。?k1226er=0 で前
    if (F.step === 3 && !K1226ER_OFF && F._tnEast && rt.t >= (F._tnErT || 0)) {
      F._tnErT = rt.t + 1;
      for (const [q, x, arrive] of F._tnEast) {
        if (gone(q) || q.routed || q.order === 'path' || !q.anchor || rt.t < (q._tnErT || 0)) continue;
        // 12/26 06:15 UTC クラウド 天王寺砦の持ち主（05:57 の回・act bot 0602 の 187秒『再攻撃の二段目 敵が遠く歩けず (6,-55)』・POSLOG_X 0606：
        //   要は道の終わり (64,-112) へ先に着いて号令 attack になったのに、十五人は砦の内 (12〜16,-46) で三十五秒うろつき、追撃の段まで東の堀へ出なかった。
        //   上の引き直しは要が西（x<25）の組だけ見ていた）：要が東へ先に出ても、真ん中が砦の南の半ばに残り要から三十五m より離れた組も同じく引き直す。?k1226ea=0 で前
        if (q.anchor.x >= 25 && K1226EA_OFF) continue;
        const c = q.center();
        if (!c || c.x >= 25 || c.z <= -70) continue;
        if (q.anchor.x >= 25 && Math.hypot(q.anchor.x - c.x, q.anchor.z - c.z) < 35) continue;
        // 12/26 07:40 UTC クラウド 天王寺砦の持ち主（07:27 の回・act bot 0624：二段目は 202秒に門の外 (3,-40) で引き直された後、二十秒ごとに
        //   真ん中から門の外 (0,-24) へ戻され、223〜245秒に東の塀ぎわ (22〜25,-48〜-56) で行ったり来たりして追撃の段まで砦の南に残った）：
        //   要が東へ先に出た組は、真ん中が砦の内に居る時だけ引き直す。砦の外で門より東に出た組は、門の外へ戻さず東の角へ真っすぐ向かわせる。?k1226gt=0 で前
        const inFort = inPoly(SOTO_POLY, c.x, c.z);
        if (!K1226GT_OFF && q.anchor.x >= 25 && !inFort) continue;
        q._tnErT = rt.t + 20;
        const road = [[c.x, c.z]];
        if (inFort) road.push([T_GATE.x, -52], [T_GATE.x, T_GATE.z + 7]);
        if (K1226GT_OFF || inFort || c.x < SORTIE_EXIT.x + 6) road.push([SORTIE_EXIT.x, SORTIE_EXIT.z]);
        road.push([SORTIE_TURN.x, SORTIE_TURN.z], [x, -112]);
        // 12/26 13:50 UTC クラウド 天王寺砦の持ち主（13:27 の回・17104 の気がかり＝1150 の二段目が打って出の段の百四十秒 砦の南を出ず。POSLOG_X posx_taki.js・act bot 1338：
        //   175秒に門の内で歩みの止まった二段目は、着いた扱い（_tnArr）で要だけ道の終わり (64,-112) へ飛ばされ、この引き直しが掛かったが、march は要を動かさないので、
        //   要が (64,-112) から砦の上を斜めに道の始め (0,-49) へ歩き戻り、十五人は要の後ろの持ち場を追って砦の東の塀ぎわ (26〜34,-46〜-73) へ出ては戻り、
        //   245秒まで七十秒 砦の南に残った）：引き直す時は、要を兵の真ん中（道の始め）へ戻してから道を引く（数・強さ・道・着いた後の下知は同じ・?k1226ra=0 で前）
        if (!K1226RA_OFF) { q.anchor.x = c.x; q.anchor.z = c.z; }
        march(q, road, 'attack');
        q.followColumnRoad = true; q.seekRange = 40; q.fire = false; q.onArrive = arrive;
      }
    }
    // 12/26 05:05 UTC クラウド 天王寺砦の持ち主（04:46 の回・02:35 の未：POSLOG_X 0224＝『再攻撃の二段目』の要が東の堀の外 (64,-112) へ出た後、
    //   蜂屋頼隆が一人だけ砦の内 (10,-67) に百秒余り立つ。行き先は足もと・的無し。上の引き直しは組の要と真ん中で見るので、一人の取り残しに掛からない）：
    //   打って出・追撃の段に、五つの組の兵で、組の六割より多くが砦の外に出たのに砦の内で十秒動かず的も無い者は、一人で南の門→門の外→東の角まで歩かせ、
    //   角に着いたら元の考えに戻す（間近四m に敵が来たら歩きをやめて斬り合う・数・強さ・兵の出し入れは触らない）。?k1226lo=0 で前
    if ((F.step === 3 || F.step === 4) && !K1226LO_OFF && rt.t >= (F._tnLoT || 0)) {
      const dt1 = rt.t - (F._tnLoT0 ?? rt.t); F._tnLoT0 = rt.t; F._tnLoT = rt.t + 0.5;
      const at = rt.army.time || 0, LM = F._tnLoM || (F._tnLoM = new Map()), PM = F._tnLoPM || (F._tnLoPM = new Map());
      for (const g of [F.saku, F.taki, F.nobu, F.ake, F.honjin?.guard]) {
        if (!g || !g.units || gone(g) || g.routed || !g.anchor || inPoly(SOTO_POLY, g.anchor.x, g.anchor.z)) continue;
        let n = 0, nIn = 0;
        for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing) { n++; if (inPoly(SOTO_POLY, u.pos.x, u.pos.z)) nIn++; }
        const most = n && nIn < n * 0.4;
        for (const u of g.units) {
          if (!u.alive || u.isPlayer || u.downed) { if (LM.has(u)) { LM.delete(u); u.coopUntil = 0; } PM.delete(u); continue; }
          const L = LM.get(u);
          if (L) {
            const near = rt.army.nearestEnemy?.(u, 4, (o) => !o.fleeing && !o.noTarget);
            if (u.fleeing || near || at > L.until) { LM.delete(u); u.coopUntil = 0; if (near) { u.target = near; u.aiT = 1; } continue; }
            const p = L.road[L.i];
            if (Math.hypot(p[0] - u.pos.x, p[1] - u.pos.z) < 2.2 && ++L.i >= L.road.length) { LM.delete(u); u.coopUntil = 0; u.aiT = 0; continue; }
            const w = L.road[L.i];
            L.mv.x = w[0]; L.mv.z = w[1]; u.moveTo = L.mv; u.target = null; u.atk = null; u.coopUntil = at + 1.2;
            continue;
          }
          if (!most || u.fleeing || u.target || u.atk || !inPoly(SOTO_POLY, u.pos.x, u.pos.z)) { PM.delete(u); continue; }
          const P = PM.get(u);
          if (!P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 1) { PM.set(u, { x: u.pos.x, z: u.pos.z, t: 0 }); continue; }
          P.t += dt1;
          if (P.t < 10) continue;
          PM.delete(u);
          const road = [];
          if (u.pos.z < -52) road.push([T_GATE.x, -52]);
          road.push([T_GATE.x, T_GATE.z + 7], [SORTIE_EXIT.x, SORTIE_EXIT.z], [SORTIE_TURN.x, SORTIE_TURN.z]);
          { let ox = 0, oz = 0, on = 0;   // 角の先は、砦の外に出た仲間の真ん中へ（東の堀の外を回る）
            for (const o of g.units) if (o.alive && !o.isPlayer && !o.fleeing && !inPoly(SOTO_POLY, o.pos.x, o.pos.z)) { ox += o.pos.x; oz += o.pos.z; on++; }
            if (on) { ox /= on; oz /= on; if (oz < SORTIE_TURN.z - 10 && ox > 25) road.push([Math.max(ox, SORTIE_TURN.x + 4), Math.min(SORTIE_TURN.z, oz + 6)]); road.push([ox, oz]); } }
          LM.set(u, { road, i: 0, until: at + 60, mv: { x: road[0][0], z: road[0][1] } });
        }
      }
    }
    // 12/25 04:00 UTC 同じ持ち主（act bot 0345 の 223秒 sortie ★「行き先があるのに20秒動かない兵」：『松永の備え 東 二』の侍が号令 attack のまま
    //   行き先 (0,-40) の三m 手前で、二十三m 先の本願寺の二の手へ出ない＝attack の兵が寄るのは隊の三十八m 内に敵が来るまで十四m 内だけ）：
    //   打って出の段は、号令 attack で列を組んで歩いていない味方の組の誰も槍を向けていない時だけ、手すきの兵は二十五m 内の逃げない敵へ掛かる（数・強さ・持ち場は同じ・?k1225sa=0 で前）
    if (F.step === 3 && !K1225CH_OFF && !/[?&]k1225sa=0/.test(globalThis.location?.search || '') && rt.army.nearestEnemy) for (const g of rt.army.groups) {
      if (!g || g.team !== rt.player.u.team || g.isPlayerSquad || g.routed || g.order !== 'attack' || g.marching || !g.units || gone(g)) continue;
      if (g.units.some((u) => u.alive && (u.target || u.atk))) continue;
      for (const u of g.units) {
        if (!u.alive || u.downed || u.fleeing || u.isPlayer || u.qualityAbstract || u.type === 'gun' || u.type === 'bow') continue;
        const e = rt.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget); if (e) { u.target = e; u.aiT = 1.5; }
      }
    }
    // 12/19 12:45 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1123 の 306秒・1222-2 の 326秒 chase ★★：『再攻撃の二段目・信長の手』二十三人・
    //   『佐久間の後備え 西 二』二十人〈号令 hold・考えの間引き18〉が砦の内の北 (2〜3,-83〜-84) で一点に重なり、十四m 先の持ち場へ動かない。
    //   上の五つの組でない味方の組は、持ち場が砦の外でも塀の内から真っすぐ寄り、北の塀に当たっていた）：
    //   追撃の段に、砦の内に立つ味方の組の持ち場が砦の外なら、一度だけ南の門→東の堀の外の角を通してから持ち場へ歩かせる（数・持ち場は同じ・?k1219fo=0 で前）
    if (F.step === 4 && !/[?&]k1219fo=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 0 || g.isPlayerSquad || g.routed || g._tnFo || g.order !== 'hold' || !g.anchor || !g.units || gone(g) ||
          [F.nobu, F.saku, F.taki, F.ake, F.honjin?.guard].includes(g) || inPoly(SOTO_POLY, g.anchor.x, g.anchor.z)) continue;
      const c = g.center();
      if (!inPoly(SOTO_POLY, c.x, c.z)) continue;
      g._tnFo = true;
      const ax = g.anchor.x, az = g.anchor.z, fc = g.facing ?? Math.PI, ag = g.aggro;
      march(g, [[T_GATE.x, -52], [SORTIE_EXIT.x, SORTIE_EXIT.z], [SORTIE_TURN.x, SORTIE_TURN.z], [ax, az]], 'hold', fc, 4);
      if (ag != null) g.aggro = ag;
    }
    // 12/25 17:05 UTC クラウド 天王寺砦の持ち主（16:39 の回・ledger 14:10 の未 ★★ act bot 1340 の 587秒：『再攻撃の二段目・信長の手』二十二人が
    //   号令 hold・持ち場は城戸口のまま砦の内の北の塀ぎわ (13,-97) で一点に重なって止まる。列の要は nudgeMarch が道の先へ進めて城戸口に着いたが、
    //   考えを省いた遠い兵は道を追わず塀の内に残り、上の掛け直し（要が城戸口の八十m の外の時だけ）も k1219fo（五つの組は外す）も掛からない）：
    //   追撃の段に、五つの組の生きた兵の六割より多くが砦の内に十秒止まり、持ち場（要）が砦の外で兵の真ん中から六十m より遠い時だけ、
    //   要を兵の真ん中へ戻してから南の門→東の堀の外の角→北の道を通して元の持ち場へ歩かせる（一つの組に四十秒に一度まで・数・強さ・持ち場は同じ・?k1225in=0 で前）
    if (F.step === 4 && !K1225IN_OFF) tnInFort(rt, span);
    if (F.step === 4 && !K1226FS_OFF) tnFarStill(rt, span);
    if (!K1227CU_OFF) tnCatchUp(rt, span);
    // 寄せ手も同じ道詰まりの手当てをする。後列が止まって門前が空くのを防ぐ。
    // 北の囲みを攻める間も、東へ回る敵の後備えを道の途中で止めない。
    if (F.step < 4 && F.foes) nudgeMarch(F.foes, span);
    else if (F.step === 4) nudgeMarch(F.kidoG, span);
    // 11/18 17:10 クラウド持ち主（act bot 281秒・段 sortie：北へ退く北の門徒7人の内6人が考えの間引き（qualityAbstract）で道を追わず、(-38,-99) で一点に重なって止まった）：
    //   退く囲みの間引かれた兵は、要から八歩より離れていれば要へ一歩ずつ寄せる（一回に二歩半まで・瞬間移動はしない・人は足さない）
    if (F.step >= 1 && F.step < 4 && F.siegeW) for (const q of F.siegeW) {
      if (gone(q) || !q.anchor) continue;
      let i = -1;
      for (const v of q.units) {
        i++;
        if (!v.alive || v.fleeing) continue;
        // 11/28 17:55 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1745 の 180秒 break：退く北の門徒の侍が北の塀の東の角 (17,-91) に
        //   詰まり、行き先 (0,-124) へ二十秒動かなかった★／1739 の 230秒：北の囲み 東 二の足軽が (21,-83) の塀ぎわで同じ）：
        //   塀の外で塀の線から三m 内に六秒立ったままの者（斬り合っていない者）は、砦の真ん中から外へ半歩ずつ離す（塀の内へは入れない・人は足さない）
        if (!(v.qualityAbstract || v.farSim)) {
          const mt = v.moveTo, P0 = v._tnJ;
          v._tnJ = { x: v.pos.x, z: v.pos.z, n: P0 && Math.hypot(v.pos.x - P0.x, v.pos.z - P0.z) < 0.15 ? P0.n + 1 : 0 };
          if (v._tnJ.n >= 12 && !v.atk && mt && Math.hypot(mt.x - v.pos.x, mt.z - v.pos.z) > 3 && !inPoly(SOTO_POLY, v.pos.x, v.pos.z) && sotoEdgeDist(v.pos.x, v.pos.z) < 3) {
            const ox = v.pos.x - 0, oz = v.pos.z + 66, od = Math.hypot(ox, oz) || 1;
            v.pos.x += ox / od * 0.5; v.pos.z += oz / od * 0.5; v._tnJ.x = v.pos.x; v._tnJ.z = v.pos.z;
          }
          continue;
        }
        // 一人ずつ要の周りの持ち場（三列・一歩半おき）へ。同じ一点へ寄せ集めない
        const tx = q.anchor.x + (i % 3 - 1) * 1.6, tz = q.anchor.z + Math.floor(i / 3) * 1.6;
        const dx = tx - v.pos.x, dz = tz - v.pos.z, dd = Math.hypot(dx, dz);
        if (dd < 2) { v._tnPull = false; continue; }
        if (dd > 8) v._tnPull = true;
        if (!v._tnPull) continue;
        const k = Math.min(2.5, (v.speed || 2.4) * span, dd) / dd;
        v.pos.x += dx * k; v.pos.z += dz * k;
      }
    }
    // 12/12 13:45 UTC クラウド 天王寺砦の一時間の持ち主（12:10・12:18 の残り：break の塀ぎわ ★★＝『二の手 西寄り』『北の囲み 東 二』の足軽が
    //   北東の角 (21,-84) で組の的が『主郭の護衛』のまま二十秒。組の真ん中は塀から遠いので組の留めに入らず、退く囲み（siegeW）の半歩の押し出しは考え直しで戻される）：
    //   籠城（段0）〜打って出の段は、どの組の敵の兵も、塀の外で塀の線から三m 内に八秒立ったまま（斬り合っていない）なら、塀越しの的と行き先を外し、
    //   砦の真ん中から外へ六m の所を行き先にして三秒は考え直させない（兵の数・強さは変えない・塀の内へは入れない・?k1212wo=0 で前）
    if (F.step < 4 && rt.t >= (F._tnWoT || 0) && !/[?&]k1212wo=0/.test(globalThis.location?.search || '')) {
      F._tnWoT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || g.routed || /破れ口/.test(g.name || '')) continue;
        for (const v of g.units) {
          if (!v.alive || v.fleeing || v.qualityAbstract || v.farSim || v.atk) { v._tnWo = null; v._tnWf = null; continue; }
          // 12/12 18:55 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1838-2 の 89秒 harada ★：『北の囲み 西 二』の足軽が塀から二十m 余り離れた (-26,-108) で、
          //   塀の内の『主郭の護衛』を的に行き先 (-21,-82)〈北西の角の歩けない袋〉を持ったまま二十秒動かなかった。上の塀ぎわ三m の扱いに入らない）：
          //   塀の外で、塀越しの砦の内の的を持ったまま十秒動かない者は、その的を外して六秒拾わせない（数・強さは変えない・?k1212wf=0 で前）
          if (!/[?&]k1212wf=0/.test(globalThis.location?.search || '')) {
            const t = v.target, W0 = v._tnWf;
            // 12/13 00:10 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0007 の 167秒 break ★：『二の手 東寄り 二』の足軽が北東の角 (20,-83) で
            //   塀の内の『主郭の護衛』を的にしたまま二十秒。十秒で的を外しても、すぐ同じ組の別の護衛を拾い直して塀へ戻っていた）：
            //   外した後の十二秒は、塀越しの砦の内の的を拾い直す度に外し、北の角なら横の開けた所へ歩かせる（数・強さは変えない・?k1213wl=0 で前）
            if (!K1213WL_OFF && v._tnNoInT > rt.t && t?.pos && t.alive && inPoly(SOTO_POLY, t.pos.x, t.pos.z) && !inPoly(SOTO_POLY, v.pos.x, v.pos.z) && rt.army.wallBetween(v.pos, -1, t.pos, false)) {
              v.crowdSkip = t; v.crowdSkipT = (rt.army.time || 0) + 6; v.target = null; v._tnWf = null;
              if (v.pos.z < -78 && Math.abs(v.pos.x) > 10) { const sx = Math.sign(v.pos.x); v.moveTo = Math.abs(v.pos.x) < 24 ? { x: sx * 25, z: v.pos.z } : { x: sx * 25, z: -98 }; v.aiT = 2; }
              else v.moveTo = null;
              continue;
            }
            if (t?.pos && t.alive && inPoly(SOTO_POLY, t.pos.x, t.pos.z) && !inPoly(SOTO_POLY, v.pos.x, v.pos.z)) {
              // 12/12 21:00 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 2046-2 の 192秒 ★：北東の角 (18,-91) の侍が塀に押し当たり速さ0.46 で小さく揺れ、
              //   一秒ごとの0.4m の数えが毎秒消えて二十秒止まった）：数えの元を止まり始めの場所に固定し、そこから1.5m 内なら止まりと数える（?k1212wj=0 で前）
              const stay = W0 && (K1212WJ_OFF ? Math.hypot(v.pos.x - W0.x, v.pos.z - W0.z) < 0.4 : Math.hypot(v.pos.x - W0.x, v.pos.z - W0.z) < 1.5);
              v._tnWf = stay ? { x: K1212WJ_OFF ? v.pos.x : W0.x, z: K1212WJ_OFF ? v.pos.z : W0.z, n: W0.n + 1 } : { x: v.pos.x, z: v.pos.z, n: 0 };
              if (v._tnWf.n >= 10 && rt.army.wallBetween(v.pos, -1, t.pos, false)) {
                v.crowdSkip = t; v.crowdSkipT = (rt.army.time || 0) + 6;
                v.target = null; v.moveTo = null; v.aiT = 0; v._tnWf = null; v._tnNoInT = rt.t + 12;
                continue;
              }
            } else v._tnWf = null;
          }
          const P0 = v._tnWo, near = !inPoly(SOTO_POLY, v.pos.x, v.pos.z) && sotoEdgeDist(v.pos.x, v.pos.z) < 3;
          const stayO = P0 && Math.hypot(v.pos.x - P0.x, v.pos.z - P0.z) < (K1212WJ_OFF ? 0.3 : 1.5);
          v._tnWo = near ? (stayO ? { x: K1212WJ_OFF ? v.pos.x : P0.x, z: K1212WJ_OFF ? v.pos.z : P0.z, n: P0.n + 1 } : { x: v.pos.x, z: v.pos.z, n: 0 }) : null;
          if (!v._tnWo || v._tnWo.n < 8) continue;
          const tg = v.target;
          if (tg?.pos && tg.alive && !inPoly(SOTO_POLY, tg.pos.x, tg.pos.z) && Math.hypot(tg.pos.x - v.pos.x, tg.pos.z - v.pos.z) < 3) continue;
          const ox = v.pos.x, oz = v.pos.z + 66, od = Math.hypot(ox, oz) || 1;
          v.target = null; v.moveTo = { x: v.pos.x + ox / od * 6, z: v.pos.z + oz / od * 6 }; v.aiT = 3; v._tnWo.n = 0;
          // 12/12 17:10 UTC 同（act bot --mobile 1650：『本願寺の二の手 東寄り 一』の足軽が北の斜めの塀の外 (20,-83) で、塀の向こう (-16,-84) へ二十秒。
          //   外へ六m 押すと北と東の空堀の角の袋へ入り、また塀へ戻っていた。描かずの升＝角の内 (18〜21,-84〜-90) は歩けず、z-96 より北は開けている）：
          //   北の二つの角（z-78 より北・|x|>10）では、先に横へ |x|25 まで出し、出ていれば z-98 の開けた所へ上げる（塀の内へは入れない・?k1212wn=0 で前）
          if (v.pos.z < -78 && Math.abs(v.pos.x) > 10 && !/[?&]k1212wn=0/.test(globalThis.location?.search || '')) {
            const sx = Math.sign(v.pos.x);
            v.moveTo = Math.abs(v.pos.x) < 24 ? { x: sx * 25, z: v.pos.z } : { x: sx * 25, z: -98 };
          }
        }
      }
    }
    // 12/12 19:05 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1852-2 の 288秒 chase ★：『佐久間の後備え 西 一』の足軽が砦の南 (3,-40) で、
    //   塀の向こうへ逃げる本願寺の鉄砲衆を的にしたまま、三m 先の行き先を前に二十秒動かなかった）：追撃の段は、味方の兵（本人の組を除く）が塀越しの逃げる敵を
    //   的にしたまま十秒動かなければ、その的を外して六秒拾わせない（数・強さは変えない・?k1212wa=0 で前）
    // 12/12 23:40 UTC 同（act bot --mobile 2330-1 の 371秒 chase：『再攻撃の一段目・砦の守備勢』15人〈号令 hold・考えの間引き9〉が砦の北 (11,-100) で一点に重なる。
    //   行き先の種類15・持ち場15＝持ち場は別々で、八m 手前で押し合いを通らない軽い兵が詰んだ）：追撃と終の段は、味方の待つ組の軽い兵〈qualityAbstract〉も
    //   止まっている時だけ共通の farSeparate で 0.25m ずつ間を空ける（歩ける所・塀を跨がない所だけ・数・行き先は同じ・?k1212fsh=0 で前）
    if (F.step >= 4 && rt.t >= (F._tnFsT || 0) && rt.army.farSeparate && !/[?&]k1212fsh=0/.test(globalThis.location?.search || '')) {
      F._tnFsT = rt.t + 0.5;
      for (const g of rt.army.groups) {
        // 12/24 14:10 UTC クラウド 天王寺砦の持ち主（14371 の未①・act bot 1153 の 272秒 ★★：『再攻撃の一段目・砦の守備勢』11人〈号令 path・行き先4m〉が (16,-78) で一点に重なる）：
        //   道の終わりの点へ向かう path の組も、止まった軽い兵だけ同じく 0.25m ずつ離す（道の途中の組は動かさない・数・行き先は同じ・?k1224ps=0 で前）
        //   14:45 UTC 同じ持ち主の別の回が、道の途中でも隊が止まれば離すように広げた（上の道の終わりの型も含む）
        // 12/24 14:45 UTC 同（act bot 1153 の 272秒 chase ★★：『再攻撃の一段目・砦の守備勢』11人〈号令 path・行き先4m〉が (16,-78) で一点に重なる）：
        //   道を歩く組〈path〉も、隊の歩みが止まって〈隊速0.3 未満〉いる間だけ同じく離す（歩いている間は列のまま・数・行き先は同じ・?k1224ps=0 で前）
        const PS = g && g.order === 'path' && !(g.anchorSpeed > 0.3) && !/[?&]k1224ps=0/.test(globalThis.location?.search || '');
        // 12/25 20:50 UTC クラウド 天王寺砦の持ち主（act bot 1903 の 417秒 chase ★★：『下間頼廉の本陣』8人〈考えの間引き8・持ち場8〉が陣幕の南の口 (43,-467) で一点に重なる）：
        //   城戸口の控え〈F.ehon の本陣と旗本・斬り合わない敵の組〉も、止まった軽い兵だけ同じく 0.25m ずつ離す（数・行き先・強さは同じ・?k1225eh=0 で前）
        const EH = g && F.ehon && (g === F.ehon.guard || g === F.ehon.general?.group) && !/[?&]k1225eh=0/.test(globalThis.location?.search || '');
        if (!g || g.team !== 0 && !EH || g.isPlayerSquad || g.routed || g.order !== 'hold' && !PS) continue;
        for (const v of g.units) if (v.alive && v.qualityAbstract && !v.isPlayer && !v.mounted && !v.downed && !v.climb && !v.perch && !v.fleeing && !(PS && (v.target || v.atk || v.swing))) rt.army.farSeparate(v, false);
      }
    }
    // 12/12 23:35 UTC 同（act bot --mobile 2325-3 の 228秒 sortie ★：『佐久間の後備え 西 二』の足軽と安藤守就が砦の南 (3,-40) で、塀の向こう三十m 余りの
    //   本願寺の北の囲み〈hold・逃げていない〉を的にしたまま隊速0 で二十秒）：打って出の段〈段3〉からも、塀越しの八m より遠い的なら逃げていなくても同じく外す（鉄砲・弓は撃つので外さない・?k1212wa3=0 で前）
    const WA3 = !/[?&]k1212wa3=0/.test(globalThis.location?.search || '');
    if ((F.step === 4 || WA3 && F.step === 3) && rt.t >= (F._tnWaT || 0) && !/[?&]k1212wa=0/.test(globalThis.location?.search || '')) {
      F._tnWaT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 0 || g.isPlayerSquad || g.routed) continue;
        for (const v of g.units) {
          const t = v.alive && !v.isPlayer && !v.atk && v.target;
          if (!t?.pos || !t.fleeing && !(WA3 && v.type !== 'gun' && v.type !== 'bow' && Math.hypot(t.pos.x - v.pos.x, t.pos.z - v.pos.z) > 8)) { v._tnWa = null; continue; }
          const W0 = v._tnWa;
          v._tnWa = { x: v.pos.x, z: v.pos.z, n: W0 && Math.hypot(v.pos.x - W0.x, v.pos.z - W0.z) < 0.4 ? W0.n + 1 : 0 };
          // 12/24 10:55 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1038 の 217秒 sortie ★：二段目の安藤守就が砦の内 (13,-69) で塀越し十六m の的を持ったまま
          //   隊速0 で二十秒＝十秒止まって外しても六秒で同じ的へ戻る）：打って出の段は六秒止まれば外し、十五秒その的を持たせない。?k1224wa=0 で前
          const WA24 = F.step === 3 && !/[?&]k1224wa=0/.test(globalThis.location?.search || '');
          // 12/25 00:20 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 2346-2 の 241秒 sortie ★：二段目の氏家左京助が砦の内 (13,-68) で、塀越し十八m の
          //   『本願寺の二の手 東寄り 一』を的に二十秒＝六秒で外しても同じ組の別の兵を拾い直して塀へ戻っていた）：打って出の段に砦の内から塀越しの外の的を外した兵は、
          //   十五秒は塀越しの外の的を拾い直す度に外し、南門の口へ歩かせる（数・強さ・描く物は同じ・?k1225wo=0 で前）
          // 12/25 01:05 UTC 同（act bot --mobile 描かず 0053 の 204秒 sortie ★：二段目の滝川一益が砦の外の南東 (23,-41) で、塀と砦を挟んだ四十二m 先の
          //   『本願寺の北の囲み 西 二』を的に二十秒＝砦の外の兵は上の拾い直しの外しに入らず、六秒で外しても同じ組の別の兵へ戻っていた）：
          //   砦の外の兵も同じく十五秒は塀越しの的を拾い直す度に外し、砦の東の外を北へ回る道（本人の打って出の道と同じ角）へ歩かせる（数・強さ・描く物は同じ・?k1225wo2=0 で前）
          const outF = WA24 && !K1225WO2_OFF && !inPoly(SOTO_POLY, v.pos.x, v.pos.z);
          const inF = WA24 && !K1225WO_OFF && inPoly(SOTO_POLY, v.pos.x, v.pos.z) && !inPoly(SOTO_POLY, t.pos.x, t.pos.z);
          const via = inF ? GATE_MOUTH : (v.pos.x > 22 || v.pos.z < -30 ? SORTIE_NORTH : SORTIE_TURN);
          if ((inF || outF) && v._tnWaOut > rt.t && rt.army.wallBetween(v.pos, -1, t.pos, false)) {
            v.crowdSkip = t; v.crowdSkipT = (rt.army.time || 0) + 15;
            v.target = null; v.moveTo = { x: via.x, z: via.z }; v.aiT = 3; v._tnWa = null;
            continue;
          }
          if (v._tnWa.n >= (WA24 ? 6 : 10) && rt.army.wallBetween(v.pos, -1, t.pos, false)) {
            v.crowdSkip = t; v.crowdSkipT = (rt.army.time || 0) + (WA24 ? 15 : 6);
            v.target = null; v.moveTo = null; v.aiT = 0; v._tnWa = null;
            if (inF || outF) { v.moveTo = { x: via.x, z: via.z }; v.aiT = 3; v._tnWaOut = rt.t + 15; }
          }
        }
      }
    }
    // 11/18 22:55 UTC クラウド 天王寺の持ち主（act bot 411秒・段 chase：道を塞ぐ殿の門徒8人の内7人が考えの間引き（qualityAbstract）のまま
    //   (8,-167) の一点に重なって二十秒止まった・重なり13組）：追撃の段の殿と城戸口の殿も、間引かれた兵は要の周りの持ち場（五人一列・一歩半おき）へ歩かせる。
    //   斬り合っている兵（atk・target あり）は動かさない。人は足さない・瞬間移動はしない
    // 11/18 23:05 UTC クラウド 天王寺の持ち主（描かずの通し _tennoji_chief.mjs：打って出た殿の侍大将は本人の二十八歩まで寄った後、
    //   要（立てた所）へ引き返して百八十歩まで離れ、締めまで一度も本人を狙わなかった＝『名のある敵の本人の討ち取り0』の根）：
    //   退く下知の前の打って出た殿は、要を本人の足元へ移し続ける（引き綱で立てた所へ戻らない）
    if (F.step === 4 && F.kidoG) for (const q of F.kidoG) if (q.kidoNear && !q.kidoRetreat && !gone(q) && q.anchor) {
      // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot 277秒、この殿が本人の足元を追い続け、退く本人を二十秒で命87→0）：
      //   信長で出陣では総大将でなく、本人の三十歩内で一番近い味方の兵（先手の列）へ打って出る。居なければ今まで通り本人へ
      let P = rt.player.u.pos, foc = rt.player.u;
      if (rt.G.lord) {
        const c = q.center(); let bd = 30;
        for (const g of [F.saku, F.taki, F.nobu, F.ake]) if (g && g.units) for (const o of g.units) {
          if (!o.alive || o.fleeing || o.woundOut || Math.hypot(o.pos.x - P.x, o.pos.z - P.z) > 30) continue;
          const d = Math.hypot(o.pos.x - c.x, o.pos.z - c.z);
          if (d < bd) { bd = d; foc = o; }
        }
        P = foc.pos;
      }
      q.anchor.x = P.x; q.anchor.z = P.z; q.focus = foc;
    }
    // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が今の main で3回中2回、追撃の段で『道を塞ぐ殿の門徒』『本願寺の後備え』に
    //   囲まれ倒れた・家臣の版は達成のまま。39秒の門前の囲み破りでも騎馬・鉄砲・侍に六秒で倒れた）：総大将の信長は馬廻に守られて斬り合う＝信長で出陣の囲み破りから先だけ、敵の組が本人に当たる重さを五割五分に
    //   （味方への強さ・敵の数・前線の斬り合いは変えない。後から湧く殿の組も半秒ごとに拾う）
    // 11/22 10:50：布陣図から立つ本願寺の組（『本願寺の二の手 東寄り 二』など F.foes に入らない組）にも同じ重さを（act bot 1043 316秒、この組の一太刀17 で倒れた）
    if (rt.G.lord && F.step >= 1) for (const q of rt.army.groups) if (q && q.team === 1 && (q.dmgMultPlayer == null || (F.step >= 4 && !q._chaseW))) { if (F.step >= 4) q._chaseW = 1; q.dmgMultPlayer = (F.step >= 4 ? 0.28 : 0.4) * (q.dmgMult ?? 1); }
    // 12/12 15:45 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 描かず 1531 の3本＝達成1・追撃の段で倒れて失敗2。傷の元は
    //   布陣図の遠い備『砦の北の囲みの二の手』(10,-215)・『遠くの備』が、城戸口へ追う道の上で寄られて本物に立ち、崩れていないまま本人を囲む＝足軽の一太刀21 が四百余り）：
    //   本隊が崩れた後（段4）は、城戸口より百m 手前にいる囲みの二の手・遠くの備も、追撃の段の始めの囲みの残りと同じく北へ崩す
    //   （兵の数・強さは変えない・城戸口の殿と木戸の鉄砲は今のまま・?k1212nf=0 で前）
    if (F.step === 4 && !F.ending && rt.t >= (F._tnNfT || 0) && !/[?&]k1212nf=0/.test(globalThis.location?.search || '')) {
      F._tnNfT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || g.routed || g.order === 'flee' || (F.kidoG || []).includes(g)) continue;   // 17:15 同（1704：fleeSet が付いたまま背を向けない『遠くの備』を飛ばしていた）＝fleeSet でも崩れていなければ毎秒かけ直す
        // 15:40 同（1558 の2本：まだ崩れない『本願寺の鉄砲衆』『堀沿いに押し返す門徒』にも砦の北 (30〜60,-110〜-150) で囲まれた）：
        //   名の決まった二の手でなくても、砦のそば（z-200 より南）に残る本願寺の組は同じく北へ崩す
        const named = /^(砦の(北|西|東)の囲みの二の手|遠くの備)$/.test(g.name || '');
        const c = g.center?.(); if (!c || c.z < (named ? KIDO.z + 100 : -200)) continue;
        g.noRout = false; g.morale = 0; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; g.focus = null; g.winRout = true;   // 兵が二割を切るまで崩れない共通の決まり（army_groups）を越えて背を向けさせる
      }
    }
    // 12/12 20:50 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 2035-3 の 446秒：城戸口の脇 (33,-438) に本物に立った『遠くの備』五人が持ち場の待ち〈aggro の内に敵無し〉のまま、
    //   二十m 余りの所に着いた味方の再攻撃の一段目・二段目・馬廻の三組と二十秒向き合って誰も斬り合わなかった）：追撃の段は、城戸口の六十m 内に立つ崩れていない
    //   『遠くの備』を、三十五m 内の敵へ寄せる（城戸口を守る本願寺勢と同じ。数・強さは変えない・?k1212kt=0 で前）
    if (F.step === 4 && !F.ending && !K1212KT_OFF && rt.t >= (F._tnKtT || 0)) {
      F._tnKtT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || g.routed || g.order !== 'hold' || g.name !== '遠くの備') continue;
        const c = g.center?.(); if (!c || Math.hypot(c.x - KIDO.x, c.z - KIDO.z) > 60) continue;
        if (!(g.aggro >= 35)) g.aggro = 35;
        if (!(g.seekRange >= 40)) g.seekRange = 40;
      }
    }
    // 12/12 15:58 UTC 同（act bot --mobile 1546 の2本目：城戸口から打って出た殿〈本人へ真っ直ぐ・seekRange 140〉が、傷の手当てで砦の北東の角 (23,-85) に居た本人を
    //   砦の空堀の際まで追い下がって囲み倒した）：殿は城戸口の前を守る手なので、本人が砦の北の空堀より南（z>-112）に居る間は、
    //   空堀の北（z-140）で待ち、本人が北へ出たら元のとおり本人へ掛かる（数・強さは変えない・印の選び〈sallyAt の z-105〉と同じ線・?k1212kh=0 で前）
    if (F.step === 4 && !F.ending && F.kidoCut && rt.t >= (F._tnKhT || 0) && !/[?&]k1212kh=0/.test(globalThis.location?.search || '')) {
      F._tnKhT = rt.t + 1;
      const P = rt.player.u, south = P.pos.z > -112;
      for (const g of F.kidoG || []) {
        if (!g.kidoNear || g.kidoRetreat || spent(g)) continue;
        if (south) {
          const c = g.center?.(); if (!c || c.z < -150 && !g._tnKh) continue;
          g._tnKh = 1; g.focus = null; g.dest = { x: c.x, z: -140 }; g.aggro = 12; g.seekRange = 20;
          for (const v of g.units) if (v.target === P) { v.target = null; v.atk = null; v.aiT = 0; }
        } else if (g._tnKh) { g._tnKh = 0; g.dest = null; g.focus = P; g.aggro = 60; g.seekRange = 140; }
      }
    }
    // 追撃では布陣図から後に現れる二の手も本隊と同じ強さにする。味方への攻撃は変えない。
    // 12/12 20:40 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 2031：家臣の版の打って出の段〈段3〉297秒で倒れた＝本物に立った『遠くの備』の足軽の一太刀35 を三つ・
    //   『東の鉄砲衆』の侍42。六割の決まりが追撃〈段4〉からで、打って出では満のままだった）：打って出の段から同じ六割（数・味方への強さは変えない・?k1212sm=0 で前）
    if (!rt.G.lord && (F.step >= 4 || F.step === 3 && !K1212SM_OFF)) for (const q of rt.army.groups) if (q && q.team === 1 && (q.dmgMultPlayer == null || q.dmgMultPlayer > 0.6)) q.dmgMultPlayer = 0.6;   // 11/22 10:45 クラウド 天王寺砦の持ち主：0.55→0.4（act bot 1035 266秒、追撃で本願寺勢の本隊と後備えの一太刀が足軽14・侍16 のまま＝床の半分止まりで0.55 が効き切らず。床の下限 floorGmMin と組で）
    // 12/05 04:50 UTC クラウド 天王寺砦の一時間の持ち主（物差し 4〜7分：act bot 600〜637秒・描かずの通し _tennoji_grpprobe.mjs＝追撃の段の 300秒のうち
    //   二百秒余り、布陣図から立つ『本願寺の北の囲み』『本願寺の二の手』（城戸口の道の六組）が崩れずに本人へ掛かり続け、砦の北 z-90〜-160 で止まった）：
    //   公記の通り本願寺勢は崩れて城戸口へ退く。追撃に入って四十秒の後は、布陣図の本願寺の組も北の城戸口へ崩す（斬り合いの相手は道を塞ぐ殿と城戸口の殿が持つ）
    if (F.step === 4 && rt.t - F.stepT > 40) for (const q of rt.army.groups) {
      if (!q || q.team !== 1 || !q._fjR || q.routed || (F.kidoG || []).includes(q) || q === F.oiTail) continue;
      q._k582Rout = true; q.noRout = false; q.stay = false; q.fixed = false; q.morale = 0; q.fleeDir = { x: 0, z: -1 }; q.fleeSet = true;
      // 12/05 05:45 UTC 同じ一時間の持ち主（描かずの通し _tennoji_grpprobe.mjs 463〜583秒：士気0にしただけの『本願寺の二の手 東・西』が号令 attack のまま
      //   本人を狙い〈士気も44〜55へ戻り〉、本人を城戸口の二百歩手前から砦の北 z-99 まで引き戻した）：鉦の時と同じく、組を崩して背を向けさせる（兵は足さず消さない）
      q.routed = true; q.order = 'flee'; q.focus = null; q.dest = null; q.path = null; q.onArrive = null; q.fire = false; q._routLeft = 1;
      for (const v of q.units) { v.target = null; v.atk = null; v.charging = false; v.aiT = 0; v.moveTo = null; if (v.alive && !v.fleeing && !v.isPlayer) { v.routIn = undefined; v.fleeing = true; v.fleeT = rt.army.time; v.turnBack = 0; v.squadRallyTo = null; } }
      q._routLeft = 0;
    }
    if (F.step === 4) for (const q of [F.oiTail, ...(F.kidoG || [])]) {
      if (!q || gone(q) || !q.anchor || q.kidoRetreat) continue;
      let i = -1;
      for (const v of q.units) {
        i++;
        if (!v.alive || v.fleeing || v.atk || v.target || !(v.qualityAbstract || v.farSim)) continue;
        const tx = q.anchor.x + (i % 5 - 2) * 1.8, tz = q.anchor.z - Math.floor(i / 5) * 1.6;
        const dx = tx - v.pos.x, dz = tz - v.pos.z, dd = Math.hypot(dx, dz);
        if (dd < 0.6) continue;
        const k = Math.min((v.speed || 2.4) * span, dd) / dd;
        v.pos.x += dx * k; v.pos.z += dz * k;
      }
    }
    const u = rt.player.u;
    // 半秒ごとに既存の兵だけを見る。打ち込まれる前に、指で押す構えを字幕で教える。
    if (!rt.player.guard && rt.t >= (F.guardHintAt || 0)) {
      for (const enemy of rt.army.units) {
        if (!enemy.alive || enemy.woundOut || enemy.fleeing || enemy.team === u.team ||
            enemy.target !== u || !(enemy.atk || enemy.swing) || enemy.type === 'gun' || enemy.type === 'bow') continue;
        const dx = enemy.pos.x - u.pos.x, dz = enemy.pos.z - u.pos.z;
        if (dx * dx + dz * dz > 64) continue;
        F.guardHintAt = rt.t + 8;
        rt.hud.say('組頭', '敵に向かって構え、味方へ退け！', 4, true);
        break;
      }
    }
    if (rt.player.u.hp < rt.player.u.maxHp * 0.5 && !F.fieldHurtHint) {
      F.fieldHurtHint = true;
      const hit = rt.player.lastHit;
      rt.hud.say('組頭', hit && hit.ranged && rt.t - hit.t < 6
        ? '矢玉じゃ！　敵から離れ、物陰で傷を縛れ！'
        : '深手じゃ！　敵に向かって構え、味方の列へ退け！', 5, true);
    }
    const p = rt.player.u.pos, elapsed = rt.t - F.stepT;
    // 隊の生き残りが門外で止まっても、門前が十二秒空けば西の既存の一隊を回す。
    // 鉄砲の控えは除き、門へ来た槍兵がいる間は待つ。半秒の見回りで数えるだけ。
    let gateThreat = false;
    if (F.step === 2.5) for (const g of F.foes) {
      if (g === F.ringW && !F.ringWSent) continue;   // 11/18：門の西二十五歩で立つ西の囲みは、寄せる前は門の脅威に数えない（下の西の囲みの寄せが掛からなかった）
      for (const enemy of g.units) {
        if (!enemy.alive || enemy.gone || enemy.dying || enemy.fleeing || enemy.woundOut || enemy.type === 'gun' || enemy.type === 'bow') continue;
        if (Math.hypot(enemy.pos.x - T_GATE.x, enemy.pos.z - T_GATE.z) < 24) { gateThreat = true; break; }
      }
      if (gateThreat) break;
    }
    F.gateQuiet = F.step === 2.5 && !gateThreat ? (F.gateQuiet || 0) + span : 0;
    // 救援の入城中は新手を足さない。深手や守備隊の退却中も寄せを重ねない。
    // 門内でまだ斬り合う敵が四人以上いる間も、新手を重ねない。
    const siegeFollowup = F.step === 2.5 && !RELIEF(rt) && !F.siegeFollowupSent &&
      (spent(F.ringA) || F.gateQuiet >= 12) && !spent(F.ake) && !spent(F.fgun);
    if ((F.step === 2.75 || siegeFollowup) && !F.shelterShown && rt.player.u.hp >= rt.player.u.maxHp * .5 &&
        rt.t >= F.fortWaveAt && (F.gateEnemies || 0) < 4) {
      F.fortWaveAt = rt.t + 20;
      let wave = null, nearest = Infinity;
      for (const w of F.fortWaves) {
        if (w.sent || spent(w.g) || siegeFollowup && w.g !== F.ringB) continue;
        for (const u of w.g.units) if (u.alive && !u.fleeing && !u.woundOut && u.type === 'ashigaru') {
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (d < nearest) { nearest = d; wave = w; }
        }
      }
      if (wave) {
        if (siegeFollowup) {
          F.siegeFollowupSent = true;
          rt.say('組頭', '西の新手が門へ回るぞ。門内で槍を揃えよ！', 4);
        }
        sendFortWave(wave);
      }
    }
    // 11/18 クラウド（b_tennoji の持ち主）：act bot の「斬り合う相手が少なくて退屈」。描かずに測ると籠城の 75〜125 秒、
    //   門の内の本人の十五歩内に敵が五十秒続けて 0 人だった（西の囲みの門徒は門の西二十五歩で立ったまま、後詰が来ると逃げる）。
    //   籠城の始めから十秒で、西の囲みの門徒を一度だけ（破れ口の段の前に門へ着くよう急ぎ足で）土橋から門へ寄せる。後詰の段の前なので土橋は詰まらない。人数は増やさない。
    if (F.step === 2.5 && !RELIEF(rt) && !F.ringWSent && rt.t - F.stepT >= 10 &&
        !spent(F.ringW) && rt.player.u.hp >= rt.player.u.maxHp * .5) {
      F.ringWSent = true;
      // 道の終わりは門の口（z -40）。着けば攻めに替わり、huntPlayer が三十歩内の本人へ向ける（門の奥まで道で歩かせると、明智勢に討たれて本人へ届かなかった）。
      sendFortWave({ g: F.ringW, sent: false, path: [[0, 0], [0, -30], [-14, -24], [0, -27], [0, -40]] });   // 11/18 二回目：門の西の堀の際（-10,-33）で詰まった。堀の南（-14,-24）へ回ってから土橋へ
      F.ringW.speed = 3.4;
      F.ringW.defMult = 1.5;   // 門の口の明智勢に一合で崩されず、門の奥の本人まで届くよう受けだけ固く（人数・斬る強さは変えない）
      F.ringW.noRout = true;   // 11/18 二回目：土橋で原田勢と当たった所で崩れて逃げ、門へ来なかった。寄せの四十秒だけは背を向けない（討たれれば倒れる）
      rt.after(40, () => { if (F.ringW) F.ringW.noRout = false; });
      rt.say('組頭', '西の囲みが門へ寄せて来る。槍を揃えよ！', 3);
      // 11/18 クラウド（二回目）：描かずに測ると、門の外へ出ていた味方（門外へ突いて出た明智の手・砦に入った原田勢）が門の西二十歩の土橋の脇で
      //   西の囲みを捕まえ、囲みは門へ来ないまま討たれた（本人の十五歩内に 0 人）。籠城なので外へは追わず、本人の左右の門内へ引かせて槍を揃える。兵は足さない。
      for (const g of rt.army.groups) {
        if (g.team !== 0 || spent(g) || !(g === F.gateSally || g.name === '砦に入った原田勢')) continue;
        defendGate(g, g === F.gateSally ? T_GATE.x - 4 : T_GATE.x + 4, GATE_REAR.z + 1);
        for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; }
        // 11/18 夜50-21（歴史好き・戦略家の bot 126秒：原田勢の足軽が行き先 (2,-49) の七歩手前 (-5,-50) で味方に詰まり20秒動かない）：
        //   門の口は味方で込むので、十二秒たっても着いた事にならなければ、その場を持ち場として槍を揃える（着いたのと同じ手順）
        rt.after(12, () => { if (!spent(g) && g.onArrive && g.order === 'path') { const f = g.onArrive; g.onArrive = null; g.path = null; g.dest = null; f(g); } });
      }
    }
    let allies = 0, invaders = 0, defenders = 0, gateEnemies = 0, gateAllies = 0;
    for (const g of F.fighters) for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) allies++;
    for (const g of F.foes) for (const u of g.units) {
      if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && inPoly(SOTO_POLY, u.pos.x, u.pos.z)) {
        invaders++;
        if (insideGate(u.pos)) gateEnemies++;
      }
    }
    // 配下も守りに数える。自分は隊に含まれる場合も一人として数える。
    for (const g of rt.army.groups) if (g.team === 0) for (const u of g.units) {
      if (u !== rt.player.u && u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && insideGate(u.pos)) gateAllies++;
    }
    const player = rt.player.u;
    F.gateEnemies = gateEnemies;
    if (player.alive && !player.gone && !player.dying && !player.fleeing && !player.woundOut && insideGate(player.pos)) gateAllies++;
    for (const g of F.defenders) for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) defenders++;
    // 救援の入城中も、実際に門内を押さえられた時間で陥落を決める。
    // 元の守備隊が退いても、配下や後詰が押し返せば猶予が戻る。
    F.pressure = (F.step === 0 || F.step === 2.5 || F.step === 1) && gateEnemies >= 4 && gateEnemies > gateAllies ? F.pressure + span : 0;
    if (F.pressure > 0 && u.hp >= u.maxHp * .5 && rt.t >= (F.invasionHintAt || 0)) {
      F.invasionHintAt = rt.t + 8;
      rt.say(rt.G.lord ? '使番' : '組頭', RELIEF(rt) ? rt.G.lord ? '敵が門内へ！　先手と南の門へお進みください！' : '敵が門内へ！　殿に続いて南の門へ急げ！' : '敵が門内へ！　南の門へ戻り、味方と押し返せ！', 4);
    }
    if ((allies >= 6 && allies < 12 || F.step < 3 && defenders >= 4 && defenders < 8) && !F.lineWarned) {
      F.lineWarned = true;
      rt.say('組頭', '味方の列が切れそうじゃ！　組を旗のそばへ戻せ！', 4);
    }
    // 12/23 10:05 UTC クラウド 天王寺砦の持ち主（act bot 0916＝137秒〔失〕「信長の隊が退き、救援が崩れた」：列を揃える段に入った一秒後、
    //   門の外の信長の手が寄せ手の騎馬と矢玉で十七→五人に削られ、本人は門内に居たのに負けになった）：救援の段から打って出るまで（負けに数える間）、
    //   信長の手を門内の守りと同じく寄せ手の刃と矢玉にだけ固くする（共通の defMultNpc・missileCover・数と寄せ手の強さは同じ）。追い立ての段で戻す。?k1223nb=0 で前
    if (!K1223_NB_OFF && F.nobu) {
      const on = F.step >= 1 && F.step < 4;
      F.nobu.defMultNpc = on ? 1.8 : 0; F.nobu.missileCover = on ? 2.5 : 0;
      if (on) nobuTrampleSoft(rt, F);
      // 01/02 07:10 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0609＝59秒〔失〕「信長の隊が退き」・描かず POSLOG 0648：門前に詰めた門徒十三人が z=60 で後詰に当たり、
      //   八秒で信長の手が二十→十五人）：12/29 から皆の既定の「名の無い兵は一撃」（army_combat.js IK1227）と致命傷（lethal.js）は隊の固さ（defMultNpc）を見ないので、
      //   上の固さが効かず、刃が肉に入れば一太刀で倒れていた。守る間だけ、信長の手の名の無い兵に takeNonPlayer=1（傷の量は変えず・一撃と致命傷だけ外す共通の口）を付ける。
      //   数・寄せ手の強さ・本人の刃は同じ。段4 で外す。?k0102nk=0 で前
      if (!K0102NK_OFF && (on || F._nkOn)) { F._nkOn = on; for (const v of F.nobu.units) if (!v.name && v.type !== 'busho') v.takeNonPlayer = on ? 1 : undefined; }
    }
    // 負けを決める猶予中も、札の更新と救援の進行は止めない。
    if (rt.canFailMission()) {
      if (F.pressure >= GATE_HOLD_SECONDS) return this.fail(rt, '敵に門内を二十秒押さえられた。南へ退け');
      // 12/11 kaito 紙30（描かずの通し三本に二本、追撃の段で本人の四十歩内に味方四十〜五十人がいるのに、名のある再攻撃の組〔F.fighters〕の
      //   立てる者が六人を割って「味方の列が尽きた」の負けになった）：打って出の後は、本人の六十歩内の立てる味方（どの組でも）も列に数える。?k1211tn=0 で前
      let alliesNear = 0;
      if (!K1211_TN_OFF && F.step >= 3 && allies < 6) {
        const pp = rt.player.u.pos;
        for (const v of rt.army.units) if (v !== rt.player.u && v.team === rt.player.u.team && v.alive && !v.gone && !v.dying && !v.fleeing && !v.woundOut && !v.isStruct && !v.civ &&
          Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z) < 60 && ++alliesNear >= 6) break;
      }
      if (allies < 6 && alliesNear < 6) return this.fail(rt, '味方の列が尽きた。南へ退け');
      // 守備隊の人数・退却だけで即座に陥落させず、上の占拠判定を使う。
      // 入城・合流後は別の持ち場へ移るため、南門の人数を敗北条件にしない。
      // 城戸口では信長の手が崩れても、ほかの隊と口を押さえれば役目は果たせる。信長本人の深手は負け。
      if (F.step >= 1 && F.nobuU.woundOut) return this.fail(rt, '信長が深手を負い、救援を続けられなくなった');
      // 12/26 12:10 UTC クラウド 天王寺砦の持ち主（11:40 の回・act bot 1033〔失〕と 1150〔失〕288秒・POSLOG_X：打って出の段に入った時 信長の手は十四人。
      //   段の間に足し兵で g.initial が十九→二十五へ増え、負けの境（二割五分）が五人→七人へ上がり、東の堀で十四→七人に減った所で負け）：
      //   打って出の段は、二隊（?k1225sk）と同じく段に入った時の生きた数を基にして二割五分で数える（足し兵で境を上げない・数・強さは同じ）。?k1226nb=0 で前
      const nobuLive = F.nobu.units.reduce((n, u) => n + (u.alive && !u.woundOut ? 1 : 0), 0);
      let nobuBase = F.nobu.initial;
      if (F.step === 3 && !K1226NB_OFF) { if (F._nobuSortieBase == null) F._nobuSortieBase = nobuLive; nobuBase = Math.min(F.nobu.initial, Math.max(4, F._nobuSortieBase)); }
      if (F.step >= 1 && F.step < 4 && (F.nobu.routed || nobuLive <= Math.ceil(nobuBase * .25))) return this.fail(rt, '信長の隊が退き、救援が崩れた。門内で味方と敵を押し返そう');
      // 本隊が崩れて追い立てに移った後は、先の二隊が退いても負けにしない。
      const left = (g) => g.routed ? 0 : g.units.reduce((n, u) => n + (u.alive && !u.woundOut ? 1 : 0), 0) / Math.max(1, g.initial);
      if (K1225SK_OFF) { if (F.step === 3 && left(F.saku) <= .25 && left(F.taki) <= .25) return this.fail(rt, '打って出た二隊が崩れた'); }
      else if (F.step === 3) {
        const liveN = (g) => g.routed ? 0 : g.units.reduce((n, u) => n + (u.alive && !u.woundOut ? 1 : 0), 0);
        if (!F.sortieBase) F.sortieBase = { saku: liveN(F.saku), taki: liveN(F.taki), i0: { saku: F.saku.initial, taki: F.taki.initial } };
        // 12/27 03:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0301＝228秒〔失〕「打って出た二隊が崩れた」・本人は討4 で東の堀 (40,-40)）：
        //   兵の上限の間引き（units.js despawn・k153Leave の無傷の戻し）は g.units から抜き g.initial を一つ減らす。段の頭で凍らせた基の数はそのままなので、
        //   討たれていない間引きの分まで「崩れた」の二割五分へ数えていた（信長の手の K1226SH と同じ根）。隊の初めの数が減った分だけ基の数を下げる
        //   （足し兵で上げない・兵の出し入れ・数・強さは触らない・?k1227sb=0 で前）
        const sb = F.sortieBase, adj = (k, g) => K1227SB_OFF || !sb.i0 ? sb[k] : sb[k] - Math.max(0, Math.min(sb[k], sb.i0[k] - (g.initial || 0)));
        const gs = [[F.saku, adj('saku', F.saku)], [F.taki, adj('taki', F.taki)]].filter(([, n0]) => n0 >= 4);
        if (gs.length && gs.every(([g, n0]) => liveN(g) / n0 <= .25)) return this.fail(rt, '打って出た二隊が崩れた');
      }
    }
    if (F.step === 2.5) {
      const remaining = Math.ceil(GATE_HOLD_SECONDS - F.pressure);
      // 後詰への下知と到着は別。到着を約束する秒数は出さず、実際の門内の持ち場へ導く。
      const direction = gateDirection(rt, GATE_REAR);
      const hold = insideGate(p) ? '門内に寄る敵を突け' : `${direction} 門内の味方へ戻れ`;
      rt.objProgress('main', F.pressure > 0 ? remaining > 0 ? `！${direction} 門内の敵を払え。あと${remaining}秒で門を奪われる` : `！${direction} 門内の敵を払え` : RELIEF(rt) ? '先手の列を保ち、下知を待て' : defenders < 8 ? `！${direction} 門の守りが薄い。味方と共に敵を押し返せ` : invaders === 0 && spent(F.ringA) ? `${hold}。後詰が着くまで門を守れ` : insideGate(p) ? '門を出ず、味方と敵を迎え撃て' : `${hold}。味方と敵を迎え撃て`);
      // 自分か配下が門の敵を倒し、囲みを押し返せば後詰との呼応を早める。
      // 守り切るだけでも従来の時間で進む。討取りを必須にしない。
      // 守備隊が半数ほどか、どちらかの列が退いた時に後詰へ下知。到着や合流の条件は保つ。11/17 K361 長さ（n-tennoji）：九十秒→七十二秒
      // 12/05 09:50 UTC クラウド 天王寺砦の一時間の持ち主（K582 4〜7分・act bot --mobile 522秒・段1〈原田と籠城〉122秒で討ち取り2）：
      //   籠城は持ち場で待つ間が長い。打ち切りを七十二→五十二秒、早い抜けを四十五→三十五秒（門を押し返せば二十五秒）に
      if (elapsed >= 52 || (elapsed >= 35 && (defenders < 12 || F.ake.routed || F.fgun.routed)) || (elapsed >= (F.gateHelp ? 25 : 35) && spent(F.ringA) && invaders === 0)) this.breakIn(rt);
    } else if (F.step === 1) {
      let threat = 0;
      for (const g of F.breakGroups) for (const u of g.units) {
        // 入城を塞ぐ敵だけを数える。柵の脇に残る囲みは、合流後の再攻撃で押し返す。
        if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut &&
            (insideGate(u.pos) || Math.abs(u.pos.x - T_GATE.x) <= 6 &&
              u.pos.z >= T_GATE.z - 2 && u.pos.z < T_GATE.z + 18) &&
            !rt.army.wallBetween(u.pos, -1, GATE_REAR, false)) threat++;
      }
      F.entryThreat = threat;
      if (RELIEF(rt) && !rt.G.lord && !F.ringBOut && F.releaseRingB && !/[?&]k1219tb=0/.test(globalThis.location?.search || '')) {
        // 12/24 22:55 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 2242 の 55〜61秒 ★★「行き先の印に着いても6秒」段 break：門前に詰めた門徒が崩れた後、
        //   逃げる四人が本人の二十五m 内に十五秒残り、その間『敵が居る』と数えて西の新手が懸からなかった）：逃げる・手負いで退いた敵は数えない（?k1224qf=0 で前）
        F.quietT = rt.army.nearestEnemy(rt.player.u, 25, K1224QF_OFF ? undefined : (o) => !o.fleeing && !o.woundOut) ? 0 : (F.quietT || 0) + span;
        if (F.quietT >= 5 && [F.ringA, F.gateMob].every((g) => !g || spent(g))) F.releaseRingB();
      }
      let reliefNear = 0, available = 0;
      for (const g of F.relief) if (!gone(g)) for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) { available++; if (Math.hypot(u.pos.x - T_GATE.x, u.pos.z - T_GATE.z) < 28) reliefNear++; }
      const need = Math.min(6, Math.ceil(available / 2));
      const c = F.nobuU.pos;
      F.secured = need > 0 && reliefNear >= need && threat === 0 && Math.hypot(c.x - T_GATE.x, c.z - T_GATE.z) < 60 ? F.secured + span : 0;
      const reliefDistance = Math.ceil(Math.hypot(c.x - T_GATE.x, c.z - T_GATE.z) / 5) * 5;
      rt.objProgress('main', F.pressure > 0 ? `！${gateDirection(rt, GATE_REAR)} 門内の敵を払え。あと${Math.max(0, Math.ceil(GATE_HOLD_SECONDS - F.pressure))}秒で門を奪われる`
        : threat > 0 ? RELIEF(rt) ? rt.G.lord ? '先手と南門へ。敵を押し返せ' : '先手と共に、南の門の前の敵を払え'
          : !insideGate(p) ? `${gateDirection(rt, GATE_REAR)} 門内の味方へ戻り、敵を迎え撃て`
          : reliefDistance > 20 ? `救援は門まで約${reliefDistance}m。門内で迎え撃て`
          : '救援が門前へ。門内の敵を味方と押し返せ'
        : F.secured > 0 ? `門前を守る あと${Math.max(0, Math.ceil(8 - F.secured))}秒`
        : RELIEF(rt) ? `南の門へ進め。門前の味方 ${reliefNear}／${need}人`
        : reliefDistance > 20 ? insideGate(p) ? `救援まで約${reliefDistance}m` : `${gateDirection(rt, GATE_REAR)} 南の門内へ戻れ。救援が来る`
          : `${gateDirection(rt, GATE_REAR)} 門内を守れ。門前の後詰 ${reliefNear}／${need}人`);
      // 01/02 04:50 UTC クラウド 天王寺砦の持ち主（K1497・12/06「本人がやらないと進まない」：act bot --mobile 描かず THREE_LOCAL 0427 三本の段の討＝0/17/5/6/139・0/10/5/6/119・0/0/9/5/107＝
      //   三本目は『南門前の囲みを破れ』が本人の討ち取り0のまま、先手と明智が門前を払って七十秒で入城へ進んだ）：
      //   足軽の版では、この段で本人が四人討つまで入城を待ち、門前が空いていれば西の囲みの新手を懸からせる。
      //   百五十秒を過ぎた・新手も尽きた時は今まで通り進める（失敗の百八十秒より前。数・強さ・道は同じ・?k0102bk=0 で前）
      if (F.bk0 == null) F.bk0 = rt.stats.kills;
      const bkShort = !K0102BK_OFF && !rt.G.lord && rt.stats.kills - F.bk0 < 4 && elapsed < 150 && !(F.ringBOut && spent(F.ringB));
      if (F.secured >= 8 && bkShort && F.releaseRingB) F.releaseRingB();
      if (F.secured >= 8 && !bkShort) this.inFort(rt);
      else if (elapsed >= 180) this.fail(rt, '後詰が砦へ入れなかった。味方と南へ退け');
    } else if (F.step === 2 || F.step === 2.75) {
      const d = Math.hypot(p.x - F.gz.x, p.z - F.gz.z);
      // 11/18 クラウド 天王寺の持ち主（act bot：信長の入城を待つ段と合流の段の約七十秒、本人の討ち取り0）：
      //   合流の段（後詰が南の門へ入る隙）に、西の柵の破れ口（籠城で焼け落ちた所）から門徒の小さな組が砦の内へ入り直し、
      //   番所の裏で待つ本人へ寄せる（入城の間も囲みは解けていない・公記の「懸け合い」）。四人の組を一度だけ。人数と道は推定
      if ((F.step === 2 && elapsed >= 2 || F.step === 2.75) && !F.fortSneak && !doorSeen(rt) && !rt.G.lord && u.alive && !u.woundOut && (inPoly(SOTO_POLY, p.x, p.z) || !K1219NG_OFF && (d < (K1219TF_OFF ? 16 : 24) || !K1219RG_OFF && F.step === 2.75 && rt.t - F.stepT > 5 && d < 60))) {   // 12/19 10:58：門の内の一歩手前 (-1,-42・印から十四m) で待つと柵の内と数えず、組が段3 の終わり際（116〜122秒）まで出なかった
        F.fortSneak = enemyGroup(rt, { formation: 'column', faction: 'honganji', name: '破れ口から入り直す門徒', anchor: K1219NG_OFF ? { x: -15, z: -64 } : { x: 15, z: -57.5 }, ...(K1219NG_OFF ? {} : { fixed: true, noGuard: true, popOk: true }), ...(K1224BK_OFF ? {} : { capKeep: 6 }), facing: Math.PI / 2, order: 'hold', aggro: 30, seekRange: 40, width: 4, morale: 80, fleeDir: { x: -1, z: 0 } },
          dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: K1224FS_OFF ? 3 : 5 }], IKKO));   // 12/24 06:40 UTC 天王寺砦の持ち主：段3 の寄せが四人＋三人のちょびちょびで本人の討1（act bot 0608）→ 六人＋四人のまとまりに（?k1224fs=0 で前）
        const g = F.fortSneak;
        sneakSoftOnAllies(rt, F);
        g.colW = 2; g.guard = false; g.noRing = true; g.focus = rt.player.u;
        // 12/05 18:00 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し：入城の段の八秒目に出て本人の四歩へ着くのが十五秒後、段の終わりの間際＝本人の討ち取り0）：
        //   出るのを段の二秒目に、歩みを後詰の早足と同じ毎秒三・二mに（数・強さ・道は同じ）
        g.speed = Math.max(g.speed || 0, 3.2);
        // 11/18 09:50 UTC クラウド 天王寺の持ち主（act bot 3回とも段3 の本人の討ち取り0：組は門内の後詰に先に討たれる）：味方からの傷を三割に和らげ、本人が斬り結べるようにする
        for (const v of g.units) v.takeNonPlayer = 0.3;
        // 生まれる所は柵の外へ押し出される（描かずの通しで x=-31〜-48）。破れ口の内側の物陰へ置き直す
        // 12/19 10:50 UTC クラウド 天王寺砦の持ち主（10:10 の未・段3 の討ち取りが十五本とも0）：共通の hiddenFrom・guardSpawn が組を主郭の柵の内・東の長屋の裏へ移し、
        //   柵に阻まれて本人の二十m 先で詰まった。10:55 の跡で fixed・noGuard でも spawn_hide（端の群れから歩かせる）が (91,52) へ移した→ fixed・noGuard・popOk で西の長屋の陰（本人の印から見えない）に出す。数・強さは同じ。?k1219ng=0 で前
        g.units.forEach((v, i) => { v.pos.x = (K1219NG_OFF ? -16 : 14.4) + (i % 2) * 1.3; v.pos.z = (K1219NG_OFF ? -65 : -57.5) + (i >> 1) * 1.1; });
        // 柵が焼け残って破れ口が通れない回がある（描かずの通しで、柵の外を南へ回って門の外へ出た）。破れ口の内側（番所の奥の物陰）から出る
        // 12/19 11:08：西の長屋の陰 (-20,-64) から出しても主郭の柵の角 (-11,-66) に留まり（10:55・11:00 の跡）、西の長屋の戸口から出すと番所の裏の明智勢と斬り合って本人の十三m 先で討たれた（11:04）
        //   → 東の長屋に潜んでいた門徒が戸口 (15,-58) から飛び出し、明智勢の居ない東の脇 (7,-51) を通って本人の居る所へ。march が focus を消すので付け直す
        march(g, K1219NG_OFF ? [[F.gz.x - 3, F.gz.z - 3]] : [[7, -51], [p.x, p.z]], 'attack');
        // fixed は出る所を決めるためだけ（持ち場に縛ると戸口から動かなかった・11:08 の跡）。11:15 の跡で戸口の脇の明智勢と三.五m で斬り合い十秒で討たれた
        //   → 本人の三十m 内なら近くの明智勢より本人へ打ち込む（focusMeFirst・道明寺と同じ）。味方からの傷は三割→五分（11:19 の跡で一割五分でも本人の六m 手前で明智勢に討たれた。数・強さ・本人の刃は同じ）
        if (!K1219NG_OFF) { g.focus = rt.player.u; g.fixed = false; g.focusMeFirst = true; g.focusMeRange = 30; for (const v of g.units) v.takeNonPlayer = 0.05; }
        // 12/24 07:10 UTC 天王寺砦の持ち主（act bot 0655・0656：段3 の本人の討1〜2＝組の頭を討つと残りが崩れて逃げ、払ったと数えられた）：破れ口の門徒は「進まば往生極楽」の死兵として頭を討たれても崩れない（?k1224bk=0 で前）
        //   あわせて生きた兵の上限（realcap 百五十）で組が二人に削られていた（描かずの足跡 0721：六人の組が侍一・足軽一）→ capKeep で組の人数を残す
        if (!K1224BK_OFF) g.noRout = true;
        F.foes.push(g);
        rt.army.play?.('eshout', { x: -15, z: -64 }, 1.2);
        rt.say('足軽', '西の破れ口から門徒が入ったぞ！　番所の裏で迎えよ！', 3);
        // 12/11 kaito 紙7「待つ任務はやめる」：入城を待つ間の任務の札を、入り直した門徒を払う行いの字にする。?k1211tn=0 で前
        // 12/27 クラウド 天王寺砦の持ち主（act bot 0031-2：112秒「明智勢と列を揃えよ」→113秒「番所の裏で…払え」に札が戻った＝合流の段 2.75 で破れ口の組が遅れて出た）：
        //   2.75 で出る時は札を戻さず、払う事と列を揃える事を一つの先へ進む字にする（数・強さ・出る所は同じ）。?k1227ob=0 で前
        if (!K1211_TN_OFF) rt.obj('main', F.step === 2.75 && !/[?&]k1227ob=0(&|$)/.test(globalThis.location?.search || '') ? '門内に入った門徒を払い、明智勢と列を揃えよ' : '番所の裏で、西の破れ口から入った門徒を払え', 'main');
      }
      // 12/19 07:50 UTC クラウド 天王寺砦の持ち主（act bot --mobile 0738-3 の 99秒 fort ★★「番所の裏の印に着いても六秒なにも起きない」：
      //   破れ口の門徒は先に討ち尽くし、信長はまだ門の外）：印に着いた時に破れ口から二組目（三人）を一度だけ寄せる。?k1219ar=0 で前
      //   0756 の 95秒も同じ★★（一組目は柵の外へ押し出されて寄らず）：一組目の生き死にでなく、着いた時に本人の二十m 内に敵が居なければ寄せる
      if (!K1219AR_OFF && F.step === 2 && F.fortSneak && !F.fortSneak2 && !doorSeen(rt) && !rt.G.lord && u.alive && !u.woundOut &&
          d < 13 && inPoly(SOTO_POLY, p.x, p.z) && !rt.army.nearestEnemy(u, 20)) {
        const g = F.fortSneak2 = enemyGroup(rt, { formation: 'column', faction: 'honganji', name: '破れ口から続く門徒', anchor: K1219NG_OFF ? { x: -15, z: -64 } : { x: 15, z: -57.5 }, ...(K1219NG_OFF ? {} : { fixed: true, noGuard: true, popOk: true }), ...(K1224BK_OFF ? {} : { capKeep: 4 }), facing: Math.PI / 2, order: 'hold', aggro: 30, seekRange: 40, width: 3, morale: 80, fleeDir: { x: -1, z: 0 } },
          dress([{ type: 'ashigaru', n: K1224FS_OFF ? 3 : 4 }], IKKO));
        sneakSoftOnAllies(rt, F);
        g.colW = 2; g.guard = false; g.noRing = true; g.focus = rt.player.u; g.speed = Math.max(g.speed || 0, 3.2);
        for (const v of g.units) v.takeNonPlayer = 0.3;
        g.units.forEach((v, i) => { v.pos.x = (K1219NG_OFF ? -16 : 14.4) + (i % 2) * 1.3; v.pos.z = (K1219NG_OFF ? -65 : -57.5) + (i >> 1) * 1.1; });
        march(g, K1219NG_OFF ? [[F.gz.x - 3, F.gz.z - 3]] : [[7, -51], [p.x, p.z]], 'attack');
        // fixed は出る所を決めるためだけ（持ち場に縛ると戸口から動かなかった・11:08 の跡）。11:15 の跡で戸口の脇の明智勢と三.五m で斬り合い十秒で討たれた
        //   → 本人の三十m 内なら近くの明智勢より本人へ打ち込む（focusMeFirst・道明寺と同じ）。味方からの傷は三割→五分（11:19 の跡で一割五分でも本人の六m 手前で明智勢に討たれた。数・強さ・本人の刃は同じ）
        if (!K1219NG_OFF) { g.focus = rt.player.u; g.fixed = false; g.focusMeFirst = true; g.focusMeRange = 30; for (const v of g.units) v.takeNonPlayer = 0.05; }
        // 12/24 07:10 UTC 天王寺砦の持ち主（act bot 0655・0656：段3 の本人の討1〜2＝組の頭を討つと残りが崩れて逃げ、払ったと数えられた）：破れ口の門徒は「進まば往生極楽」の死兵として頭を討たれても崩れない（?k1224bk=0 で前）
        if (!K1224BK_OFF) g.noRout = true;
        F.foes.push(g);
        rt.army.play?.('eshout', { x: -15, z: -64 }, 1.2);
        rt.say('足軽', 'まだ破れ口から来るぞ！　殿が入るまで番所の裏を守れ！', 3);
      }
      // 12/26 15:45 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1536-2・POSLOG 1539-3：段3 の八十秒 本人の討0＝本人が門の外の十二m 南 (5,-31) に立つ間、
      //   破れ口の組は門の内の (7〜13,-58) に二十〜二十六m 離れて〈attack〉のまま留まり、塀に阻まれ門を回って来なかった。払う待ち（bkWait）の二十五m にも入らず段が進んだ）：
      //   四秒ごとに、組の誰も本人の十m 内に居なければ、本人の四十五m 内なら本人へ道を掛け直す（本人が砦の外なら門の口を通す）。数・強さ・出る所は同じ。?k1226bw=0 で前
      if (!/[?&]k1226bw=0(&|$)/.test(globalThis.location?.search || '') && !rt.G.lord && u.alive && !u.woundOut)
        for (const q of [F.fortSneak, F.fortSneak2]) {
          if (!q || spent(q) || rt.t < (q._bwAt || 0)) continue;
          q._bwAt = rt.t + 4;
          let dmin = 1e9;
          for (const v of q.units) if (v.alive && !v.dying && !v.fleeing && !v.woundOut) dmin = Math.min(dmin, Math.hypot(v.pos.x - p.x, v.pos.z - p.z));
          if (dmin <= 10 || dmin > 45) {
            // 本人の十m 内に着いたら、歩く間だけ外した斬り合いを戻して本人へ打ち込む
            if (q._bwWalk) { q._bwWalk = false; q.noEngage = false; q.order = 'attack'; q.focus = rt.player.u; }
            continue;
          }
          // POSLOG 1551・1551-2：組の兵は手前の明智勢（味方の傷は五分）と三・五m で斬り合い続けて (15〜20,-58) に留まっていた
          //   → 歩く間は手前の味方と斬り結ばない（noEngage・march は狙いを外す）。着いたら上で戻す
          const pin = inPoly(SOTO_POLY, p.x, p.z);
          march(q, pin ? [[p.x, p.z]] : [[T_GATE.x, T_GATE.z - 4], [T_GATE.x, T_GATE.z + 3], [p.x, p.z]], 'attack');
          q._bwWalk = true; q.noEngage = true; q.focusMeFirst = true; q.focusMeRange = 30; q.speed = Math.max(q.speed || 0, 3.2);
        }
      let inside = 0, available = 0;
      for (const g of F.fighters) for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) available++;
      if (available < 6) return this.fail(rt, '列を組む兵が足りぬ。味方と退け');
      for (const g of F.fighters) for (const u of g.units) {
        if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && inPoly(SOTO_POLY, u.pos.x, u.pos.z)) inside++;
      }
      // 信長と戦える六人が入れば合流。門外を固める馬廻の半数までは待たない。
      // 信長が門口（土橋の内の端）まで来れば入城とみなす。狭い門で後列を待って止めない。
      // 10/31：信長が門の脇の柵の外で門徒と斬り合い続け、二分の待ちで負けていた。三十秒の後は門から二十五歩内で入城とみなす。
      const nobuIn = inPoly(SOTO_POLY, F.nobuU.pos.x, F.nobuU.pos.z) ||
        Math.hypot(F.nobuU.pos.x - T_GATE.x, F.nobuU.pos.z - T_GATE.z) < (elapsed >= 30 ? 25 : 6);
      const playerIn = d < 13 && inPoly(SOTO_POLY, p.x, p.z);   // 印の輪（十歩）の縁で止まっても合流とみなす（11/9 二巡：十一歩で十分止まった）
      // 12/23 06:20 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0611：列を揃える段（2.75）で本人が印の十四m 手前 (-4,-40) の門内で
      //   門徒と斬り合い続け、輪（十三m）に一歩届かず 117秒から1080秒まで段が進まず時切れ〔失〕）：この段で三十秒待った後は、門内で印の二十二m 内なら並んだとみなす（?k1223pi=0 で前）
      const playerIn2 = playerIn || F.step === 2.75 && elapsed >= 30 && d < 22 && inPoly(SOTO_POLY, p.x, p.z) && !/[?&]k1223pi=0/.test(globalThis.location?.search || '');
      // 12/23 10:35 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1010：上の直しの後も、列を揃える段で印の二十二m の外か門の内の外に居て
      //   段が百十〜千秒進まず時切れ〔失〕・五本に一本）：この段で六十秒待った後は、印の六十m 内（砦の南の門の前後）に居れば並んだとみなして打って出る（?k1223pj=0 で前）
      // 12/25 02:00 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0137＝169秒〔失〕「信長の隊が退き、救援が崩れた」：列を揃える段で本人が門の外の十二m 南 (6,-31)・
      //   印の二十六m に四十秒立ち、六十秒の待ちが明ける一秒前に、門の外で待つ信長の手が寄せ手に削られて負けた）：待ちを三十秒に詰める（?k1225pj=0 で前の六十秒）
      const playerIn3 = playerIn2 || F.step === 2.75 && elapsed >= (K1225PJ_OFF ? 60 : 30) && d < 60 && !/[?&]k1223pj=0/.test(globalThis.location?.search || '');
      const joined = (F.step === 2.75 ? playerIn2 : playerIn) && !u.gone && !u.dying && !u.woundOut && !u.fleeing && nobuIn && inside >= 6;
      // 自分が門から一歩離れても、救援の入城待ちを数え直さない。
      F.joinWait = !nobuIn || inside < 6 ? (F.joinWait || 0) + span : 0;
      // 出血中の遊び手へ、手当てと同時に出撃の秒読みを出さない。
      // 待つのは合流後の四十五秒まで。手当てができなくても戦は進む。
      const treating = F.step === 2.75 && elapsed < 45 && !rt.G.lord &&
        rt.player.treatmentLeft > 0 && rt.player.treatmentNext <= rt.t &&
        (u.hp < u.maxHp * .5 || u.wounds?.bleed > .0001);
      const reliefDistance = Math.ceil(Math.hypot(F.nobuU.pos.x - T_GATE.x, F.nobuU.pos.z - T_GATE.z) / 10) * 10;
      // 救援が戦えない時も、門で延々と待たせない。勝ちにはせず退く下知を出す。
      if (F.step === 2 && F.joinWait >= 120) return this.fail(rt, '救援が砦へ入れぬ。列を保って南へ退け');
      // 入城がそろえば合流。列を整える十二秒は次の段で一度だけ待つ。
      // 10/31：傷を休める遊び手が印へ来ないと、救援が入っても戦が止まったままだった（bot が八分の時間切れ）。
      // 救援の到着で合流の下知を出す。出撃は本人と明智の列が門内で揃ってから。
      let akeNear = 0, akeLive = 0, akeCommanderIn = false;
      // 11/9 二巡（織田G）：光秀が崩れた手と退いて（fleeing）いると、頭が門内に居ないまま出撃が止まる。頭は列に残る一番前の者とする。
      // 光秀が深手なら出撃せず、本人の回復を待つ。退いた時だけ残る列の先頭を待つ。
      const akeHead = F.ake.units.find((v) => v.alive && !v.gone && !v.dying && !v.fleeing && !v.woundOut);
      for (const v of F.ake.units) if (v.alive && !v.gone && !v.dying && !v.fleeing && !v.woundOut) {
        akeLive++;
        if (inPoly(SOTO_POLY, v.pos.x, v.pos.z) &&
            Math.hypot(v.pos.x + 5, v.pos.z - (T_GATE.z - 9)) < 12) {
          akeNear++;
          if (v === akeHead) akeCommanderIn = true;
        }
      }
      // 明智の手が崩れて残る者が無い時は、揃うのを待たない（11/9 二巡：全員が逃げたまま十分止まった）。
      const akeWounded = F.ake.units[0]?.alive && !F.ake.units[0].gone &&
        (F.ake.units[0].woundOut || F.ake.units[0].dying);
      const akeIn = !akeWounded && (akeLive === 0 || akeCommanderIn && akeNear >= Math.min(3, akeLive));
      // 戦える列の集合待ちだけで敗北にしない。深手で出撃できない時は退く下知を出す。
      if (F.step === 2.75 && akeWounded && elapsed >= 120)
        return this.fail(rt, '明智光秀が深手を負った。味方と南へ退け');
      // 交戦後に持ち場で止まった列には、同じ門内への集合を命じ直す。
      // 11/28 15:15 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1506・1507：要が既に集まる所に居るのに八秒ごとに道を掛け直し、
      //   着いた→道→着いたを繰り返して (-1,-52〜-55) で二十秒立った★）：要が集まる所の三m 内なら掛け直さない（兵は持ち場へ歩く）
      if (F.step === 2.75 && !akeIn && !akeWounded && F.ake.order !== 'path' &&
          Math.hypot(F.ake.anchor.x + 5, F.ake.anchor.z - (T_GATE.z - 9)) > 3 &&
          rt.t >= (F.akeGatherAt || 0)) {
        F.akeGatherAt = rt.t + 8;
        march(F.ake, [[-5, T_GATE.z - 9]], 'hold', 0);
      }
      const ready = nobuIn && inside >= 6;
      rt.objProgress('main', treating ? '出撃前に奥の護衛へ退き、血を止めよ' : !playerIn ? `${gateDirection(rt, F.gz)} 番所の裏の印へ。あと${Math.ceil(d)}m` : !nobuIn ? reliefDistance > 10 ? `南門内の槍の列に並べ。信長は門まで約${reliefDistance}m` : '南門内の槍の列に並べ。門の真ん中を空けよ' : inside < 6 ? `門の内の味方 ${inside}／六人。道を空けよ` : F.step === 2 ? '味方が揃った。門内で列に並べ' : akeWounded ? '明智光秀が深手。南門内で味方と構えよ' : !akeIn ? `南門内で列を揃えよ。明智勢の集合 ${akeNear}／${Math.min(3, akeLive)}人${akeCommanderIn ? '' : '。列の頭に並べ'}` : !K1219SC_OFF && elapsed >= 12 && (K1224BK_OFF ? F.fortSneak && !spent(F.fortSneak) && elapsed < 30 : elapsed < 50 && [F.fortSneak, F.fortSneak2].some((q) => q && !spent(q))) ? '破れ口の門徒を払え。払えば出撃' : `門内で列を保て。出撃まで${Math.max(0, Math.ceil(12 - elapsed))}秒`);   // 12/19 天王寺砦の持ち主：数えが0秒のまま六秒止まって見えた→破れ口の組が残る間は払う下知
      // 12/24 07:00 UTC クラウド 天王寺砦の持ち主（act bot 0608・0614・0617：段3 の本人の討1＝破れ口の寄せが本人に届く前に、信長の入城から二十〜四十五秒で打って出へ進んだ）：
      //   本人が印の六十m 内で戦える間は、破れ口の二組（入り直す門徒・続く門徒）を払うまで打って出を待つ（本人がやらないと進まない・K780）。?k1224bk=0 で前
      //   07:25 の足跡 0718：七十五秒待つと、門の外の信長の手が削られて打って出の後に崩れた〔失〕・残る者は奥の弓で本人に寄らなかった
      //   → 待つのは破れ口の者が本人の二十五m 内で戦える間だけ・段の五十秒まで
      const bkWait = !K1224BK_OFF && F.step === 2.75 && elapsed < 50 && !u.gone && !u.dying && !u.woundOut && !u.fleeing &&
        [F.fortSneak, F.fortSneak2].some((q) => q && !spent(q) && q.units.some((v) => v.alive && !v.dying && !v.fleeing && !v.woundOut && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 25));
      if ((joined || ready && elapsed >= 30) && F.step === 2) this.regroup(rt);
      // 破れ口から入った組を払うまで（三十秒まで）打って出を待つ（11/18 クラウド 天王寺の持ち主）
      else if (F.step === 2.75 && !bkWait && !treating && !akeWounded && ((joined && akeIn && elapsed >= 12 || joined && elapsed >= 25) && (!F.fortSneak || spent(F.fortSneak) || elapsed >= 30) || playerIn3 && !u.gone && !u.dying && !u.woundOut && !u.fleeing && elapsed >= (K1211_TN_OFF ? 40 : 20))) this.sortie(rt);   // 12/11 kaito 紙7：揃うのを待つのは二十秒まで（前は四十秒）
      // 11/17 K361 長さ（n-tennoji）：明智の列が門内へ揃うのを待つだけで六十秒余り止まる回があった。本人が揃えば二十五秒、揃わなくても四十秒で打って出る
    } else if (F.step === 3) {
      let broken = true;
      for (const q of F.last) if (!spent(q)) broken = false;
      // 11/17 クラウド K365：act bot が九回に一回、打って出の段で北の囲みの残り（遠い後備え）が崩れず、本人も堀の外の北の印の手前
      //   （46,-95）で斬り合い続けて1080秒の時間切れになった。この段が五分を超えたら、残る囲みは崩れたものとして追撃へ進める
      // 12/11 kaito 紙17「自分は何もしていないのに任務が勝手に終わる」（描かずの通し：打って出の段 64秒・本人の討ち取り0 で追撃へ移った）：
      //   打ち切りは本人がこの段で二人を討つか、北の囲みの四十歩内まで来てから（4〜7分の物差しは K804 で無くなった）。?k1211tn=0 で前
      if (F.sortieK0 == null) F.sortieK0 = rt.stats.kills;
      const k1211Fought = K1211_TN_OFF || rt.stats.kills - F.sortieK0 >= 2 || F.last.some((q) => !spent(q) && Math.hypot(q.anchor.x - p.x, q.anchor.z - p.z) < 40);
      if (k1211Fought && F.sortieFoughtT == null) F.sortieFoughtT = rt.t;
      // 12/23 20:45 UTC クラウド 天王寺砦の持ち主（act bot 2021：押し返しの組が本人に届くようになったが、北の囲みの四十m に着いて二十秒で打ち切り＝段の討2）：
      //   本人がこの段で六人討つまでは四十五秒待つ（討てば今まで通り二十秒）。?k1223sc=0 で前
      const scWait = K1223SC_OFF || rt.stats.kills - F.sortieK0 >= 6 ? 20 : 45;
      const sortieLong = rt.t - F.stepT > 62 && F.sortieFoughtT != null && rt.t - F.sortieFoughtT > scWait;   // 12/05 13:00 UTC 天王寺砦の一時間の持ち主（4〜7分・描かずの通しで打って出の段が毎回この打ち切りで終わる）：75→62   // 11/17 K361 長さ（n-tennoji）：210→75（砦の東を回って北の囲みと斬り合う所は残し、崩れ待ちを詰める）   // 11/17 K365：300→210（追撃の殿を足して全体が1100秒を超え、打ち切り1260秒に近かった）
      if (sortieLong) broken = true;
      // 12/23 20:50 UTC クラウド 天王寺砦の持ち主（act bot 2034-2：押し返しの組が本人の一〜三m で斬り合っている最中に、北の囲みが味方に崩されて段が追撃へ移り、段の本人の討0）：
      //   押し返しの組が本人の二十五m 内に生きて残る間は、囲みが崩れても追撃へ移らない（四十五秒待ち・段の百五十秒で必ず移る）。?k1223sc=0 で前
      if (!K1223SC_OFF && broken && !sortieLong && rt.t - F.stepT < 150 && F.sortieCounter && !spent(F.sortieCounter) && !F.sortieCounter.routed &&
          F.sortieCounter.units.some((v) => v.alive && !v.fleeing && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 25)) broken = false;
      let seen = null;
      for (const q of F.last) if (!spent(q) && sightPoint(rt, q.anchor)) { seen = q; break; }
      if (!inPoly(SOTO_POLY, p.x, p.z) && p.x >= 34 && p.z <= -104) F.sortieClear = true;
      // 11/18 クラウド 天王寺の持ち主（act bot 441秒：打って出の段 87秒で本人の討ち取り0・七分で6人「斬り合う相手が少ない」）：
      //   本人が東の堀の外を北へ上り始めたら、北の囲みから門徒の一手（十人足らず）が堀沿いの道を南へ押し返して来る（公記の「懸け合い」・人数と向きは推定）。
      //   北の本隊を丸ごと本人へ向けると二十人に囲まれて本人が下がり続け、討ち取りが増えなかった（描かずの通し）ので、小さな一手にする
      //   十人足らずでも一度に寄せると本人が囲まれて下がり続けた（act bot 3回 討ち取り0）ので、四人の小さな組を、前の組が崩れたら次と三度まで
      // 12/25 20:30 UTC クラウド 天王寺砦の持ち主（K1497 易しすぎ：act bot --mobile 2015 の段4＝六十六秒・本人の討3 で追撃へ移る＝この三人の物差しに貼り付く）：
      //   打って出の段は本人が五人討つまで（刻限百五十秒は同じ）押し返しの四人組を出し続ける（五組→六組まで。組の大きさ・強さは同じ）。?k1225s6=0 で前（三人・五組）
      //   六人では 2024 の一本が刻限の百五十秒まで討4 で長引いたので五人
      const S6OFF = /[?&]k1225s6=0(&|$)/.test(globalThis.location?.search || ''), sqNeed = S6OFF ? 3 : 5;
      const sqShort = !K1225SQ_OFF && !rt.G.lord && rt.stats.kills - F.sortieK0 < sqNeed && rt.t - F.stepT < 150;
      if ((F.sortieCounterN || 0) < (sqShort ? (S6OFF ? 5 : 6) : 3) && (!F.sortieCounter || spent(F.sortieCounter) || F.sortieCounter.routed) && !inPoly(SOTO_POLY, p.x, p.z) && p.x >= 28 && p.z <= -36 && p.z > (sqShort ? -140 : -100)) {
        F.sortieCounterN = (F.sortieCounterN || 0) + 1;
        // 11/18 クラウド 天王寺の持ち主（K153「近くに急に出さない」）：二十八歩先の開けた堀沿いに四人が湧いて見えた。
        //   画面に写らない所（堀の土手・砦の塀の陰）があればそこから、無ければ北の囲みの列の中（百十二歩の線）から出す＝囲みから一手が分かれて来る形
        const zMin = sqShort ? -165 : -112;
        let zz = Math.max(zMin, p.z - 70);
        for (const ahead of [28, 40, 55]) { const cz = Math.max(zMin, p.z - ahead); if (!sightPoint(rt, { x: 42, y: rt.world.heightAt?.(42, cz) ?? 0, z: cz })) { zz = cz; break; } }
        const x = 42, z = zz;   // 11/18 09:55 UTC：45→28 歩先（act bot：四十五歩先では北の本隊と一緒に着き、本人が二十余りに揉まれて組を斬れなかった）
        // 12/23 20:40 UTC クラウド 天王寺砦の持ち主（act bot --mobile 2014 の足跡：組は百七十三秒に出たが本人から百二m 先に立ち、二十八秒後の段の終わりまで一度も届かなかった＝
        //   K712 の「120m 内の寄せは120m 先へ」で北の遠くへ移され、K781 の waveGate が四人の小組を出所で待たせた）：この組は堀の土手の陰から一手が分かれて来る筋の組なので、
        //   その場に立て（k712here）、待たせない（k781solo）。?k1223sc=0 で前
        const g = enemyGroup(rt, { formation: 'column', faction: 'honganji', name: '堀沿いに押し返す門徒', anchor: { x, z }, facing: 0, order: 'attack', aggro: 60, seekRange: 120, width: 6, morale: 80, fleeDir: { x: 0, z: -1 }, dmgMult: 0.7, ...(K1223SC_OFF ? {} : { k712here: true, k781solo: true, popOk: true }) },
          dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 3 }], IKKO));
        F.sortieCounter = g; (F.sortieCounters || (F.sortieCounters = [])).push(g);
        g.colW = 2; g.focus = rt.G.lord ? null : rt.player.u; g.guard = false; g.noRing = true; g.dest = null;
        // 11/18 09:50 UTC クラウド 天王寺の持ち主（act bot 段4 討ち取り0：押し返す組は列を進む味方に先に討たれ、本人は北の本隊に揉まれるだけ）：味方からの傷を三割に
        // 11/21 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が、本人だけを狙う押し返しの組に 162〜189 秒で囲まれて倒れた）：
        //   信長で出陣の時は本人を名指しで狙わせず、旗本・先手の傷もそのまま通す（総大将は旗本に守られて進む）
        if (!rt.G.lord) for (const v of g.units) v.takeNonPlayer = K1223SC_OFF ? 0.3 : 0.1;   // 12/23 20:40 UTC（act bot 2027-2：組が本人の三十六m で味方に討たれ、段4 の本人の討0）：0.3→0.1。?k1223sc=0 で前
        F.foes.push(g);
        rt.army.play?.('eshout', { x, z }, 1.2);
        if (F.sortieCounterN === 1) rt.say('足軽', '北の門徒が堀沿いに押して来るぞ！　槍を揃えよ！', 3);
      }
      const way = sortieWaypoint(rt);
      // 11/18 19:50 クラウド 天王寺砦の持ち主（act bot 277秒：門の外の土橋で「南門から外へ」の印の十歩内に入っても、
      //   組と後の列に揉まれて出口の四歩内まで六秒余りかかり、その間なにも起きなかった）：土橋へ出た所で組頭が東の角を指す
      if (!F.exitSaid && way === SORTIE_EXIT && !inPoly(SOTO_POLY, p.x, p.z) && Math.hypot(p.x - SORTIE_EXIT.x, p.z - SORTIE_EXIT.z) <= 11) {
        F.exitSaid = true;
        rt.say('組頭', '土橋を渡って東へ！　堀の外を北へ回り、囲みを突け！', 3);
      }
      // 柵越しに敵が見えても、先に南門と東の角へ導く。
      rt.objProgress('main', way ? `${gateDirection(rt, way)} ${way === SORTIE_EXIT || way?.inner ? '南門を出て土橋を渡れ' : way === SORTIE_NORTH ? '逆茂木を避け、堀の外を北へ' : '東の印へ。堀の外を回れ'}`
        : seen ? `${gateDirection(rt, seen.anchor)} 敵の旗まで約${Math.ceil(Math.hypot(seen.anchor.x - p.x, seen.anchor.z - p.z) / 5) * 5}m。味方と進め`
          : '砦の東側を北へ進め。味方と北の囲みを突け');
      // 味方が先に囲みを崩しても、砦に残る本人の任務を勝手に果たさない。
      // 敵を探し直す必要はなく、東の堀を回って戦場へ着き、構えて列に加わればよい。
      // 北の囲みを追って進んだ本人を、出口の四十五歩以内へ引き返させない。
      // 東の堀を抜けた事と、北の戦場にいる事は引き続き必要。
      // 11/19 K365（cloud-26 の act bot：本人が門の内 (1,-46) で門徒と斬り合い続け、砦の外へ出ないので段4 が八百秒進まず1080秒で時切れ）：
      //   百五十秒を過ぎたら、砦の内にいても追撃の列へ移る（道案内は追撃の印が続ける）
      const sortieStuck = rt.t - F.stepT > 150 && F.sortieFoughtT != null;
      const onField = !u.gone && !u.dying && !u.woundOut && !u.fleeing && (sortieStuck || !inPoly(SOTO_POLY, p.x, p.z)) &&
        (!K1567 || Math.abs(p.x - SORTIE_NORTH.x) <= 90) &&
        (!way && p.z <= SORTIE_NORTH.z + 6 || sortieLong && p.z <= -80 || rt.t - F.stepT > 64 && F.sortieFoughtT != null);   // 12/05 13:00 UTC：78→64   // 11/17 K361 長さ：九十秒で、遅れた本人も追撃の列へ   // 11/29 06:10 UTC 天王寺砦の持ち主（K582 4〜7分・act bot --mobile 打って出の段が九十一秒で討ち取り0）：九十→七十八秒
      if (broken && !F.sortieHelp && onField && (u.guard || sortieLong)) F.sortieHelp = true;
      if (broken && onField && F.sortieHelp && !sqShort) this.chase(rt);
      else if (broken && onField && sqShort) rt.objProgress('main', '堀沿いに押し返す門徒を討て');
      else if (broken && !way) rt.objProgress('main', '砦の東を北へ進み、味方と槍を揃えよ');
    } else if (F.step === 4) {
      // 打って出の刻限で先に追撃へ移った場合も、本人が東の堀を回り切った時に道を開く。
      // 12/05 10:10 UTC クラウド 天王寺砦の一時間の持ち主（POSLOG act bot：追撃から百秒、本人が砦の東 (37〜44,-60〜-92) で斬り合った後、
      //   印 (42,-110) の二十五歩手前で敵0〜4・速さ0のまま約四十秒止まり、城戸口の殿が出なかった）：追撃から六十秒たてば、砦の外の東 z-80 より北で道を開く
      if (!F.sortieClear && !inPoly(SOTO_POLY, p.x, p.z) && (p.z <= -110 || p.x >= 33.5 && p.z <= (rt.t - F.stepT > 60 ? -80 : -102))) F.sortieClear = true;
      // 道中を省かず、本人が城戸口へ近づくまで追撃を続ける。
      // 11/17 K365（cloud-09 の見回り：追撃の段で572秒止まり1260秒で失敗）：四分を過ぎたら、城戸口の印の近く（30m）にいる本人を待たせない。
      //   殿は木戸へ退かせ、集まる味方の数は今いる数（一人以上）で足りる事にする
      // 城戸口で本人が殿との戦いに加わった後も、遠い鉄砲組や遅れた味方を待ち続けない。
      // 交戦前には効かせず、侍大将との戦いを待つ105秒も残す。
      // 城戸口から打って出た殿と戦った後は、印の手前で足止めされても残兵を追い回さない。
      const chaseLong = F.kidoHelp && (F.kidoCutT != null && rt.t - F.kidoCutT > 120 && Math.hypot(p.x - F.kz.x, p.z - F.kz.z) <= 120 ||
        rt.t - F.stepT > 240 && Math.hypot(p.x - F.kz.x, p.z - F.kz.z) <= 30 || rt.t - F.stepT > 300 && Math.hypot(p.x - F.kz.x, p.z - F.kz.z) <= 48);
      if (!F.kidoCut && (chaseLong || rt.t - F.stepT > 35 || Math.hypot(p.x - F.kz.x, p.z - F.kz.z) <= 120)) this.toKido(rt);
      let threat = 0, near = 0;
      for (const g of F.foes) for (const u of g.units) {
        // 木戸側へ退去済みの殿は、口の近くにいても迎撃の残敵には戻さない。
        if (u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut &&
            !(g.kidoRetreat && u.pos.z <= F.kz.z - 12) &&
            Math.hypot(u.pos.x - F.kz.x, u.pos.z - F.kz.z) < 18) threat++;
      }
      // 必要人数と同じ追撃隊だけを数え、砦の守備隊で集合を満たさない。
      for (const g of F.fighters) if (g === F.ake || F.relief.includes(g)) for (const u of g.units) {
        if (u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && Math.hypot(u.pos.x - F.kz.x, u.pos.z - F.kz.z) < 30) near++;
      }
      const d = Math.hypot(p.x - F.kz.x, p.z - F.kz.z);
      // 案内の十歩の輪の縁でも到着を拾い、斬り合いの押し戻しで秒読みを失い続けない。
      // 11/18 クラウド k365-cloud-13（一枚表の「長」）：追撃から三百秒を過ぎたら、城戸口の印から四十歩の内も口を押さえた事にする（城戸口での締めが190〜226秒延びた）
      // 12/05 03:55 UTC クラウド 天王寺砦の一時間の持ち主（act bot 3回 651・856・465秒倒れ＝追撃の段が 360〜560秒・描かずの通し _tennoji_chasetrace.mjs：
      //   殿が全部退いた後も、本人は城戸口の印の 36〜43歩南で味方の列に詰まり、四十歩の輪の縁を出入りして締めが六十秒余り延びた）：三百秒の後の輪を四十八歩に
      // 12/05 05:05 UTC 同じ持ち主（描かずの通し：城戸口の殿が三組とも木戸へ退いた 488秒の後も、本人は残兵を追って印の 23〜64歩を出入りし、締めが 580秒まで延びた）：
      //   本人が殿との戦いに加わり、殿が皆退いた後は、三百秒を待たず四十八歩の内で口を押さえた事にする
      // 12/05 06:50 UTC 同じ持ち主（描かずの通し：殿が三組とも木戸へ退いた 525秒の後も、本人は木津の方の殿や雑賀の鉄砲へ寄り、
      //   印の 52〜112歩を八十秒余り出入りして締めが 608秒まで延びた＝一戦 617秒）：殿が皆退いて十五秒たてば、百二十歩の内で信長の「追うな」で締める
      const rearguardBack = F.kidoG.length > 0 && F.kidoG.every((g) => g.kidoRetreat);
      const allBack = F.kidoHelp && rearguardBack;
      if (allBack && F.allBackT == null) F.allBackT = rt.t;
      // 12/05 14:55 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_chasetrace.mjs 260 600：殿が皆退いた 480秒の後、本人は残兵と斬り合いながら
      //   印の 107〜141歩を出入りし、百二十歩の輪を出るたびに守りの秒読みが0に戻って、締めまで七十九秒（559秒）かかった）：
      //   殿が皆退いて十五秒たてば輪を百六十歩に広げ、輪を少し出ても秒読みを0に戻さず減らすだけにする
      const allBackLong = allBack && rt.t - F.allBackT > 15;
      // 味方が先に殿を退かせた時も、本人が城戸口の近くへ来れば守りに加われる。
      // 参加の記録を先に求めると、押し合いで印の十二歩内に入れないまま待ち続ける。
      // 参加前は chaseLong が立たないため、押し合いで印の十二歩内に入れないと互いを待ち続ける。
      // 追撃を十分続けた後は、木戸の手前まで自分で来た四十八歩内でも守りに加われる。
      const atKido = d <= (allBackLong ? 160 : chaseLong ? 120 : rt.t - F.stepT > 240 || rearguardBack ? 48 : 12);
      // 道中を自分で歩いて来た場合にも、城戸口の手前で印を出す。
      if (!F.kidoMarked && d <= 200) {
        F.kidoMarked = true;
        rt.marker('kido', () => kidoWaypoint(rt), '木戸の手前の集合場所', { h: 3, guideAlways: true, guidePriority: 500, guideRadius: 10 });
      }
      // 木戸脇の鉄砲も残敵に数える。時間だけでは退かせない。
      let remaining = 0, escaped = true;
      for (const g of F.kidoG) {
        let live = 0;
        for (const enemy of g.units) if (enemy.alive && !enemy.dying && !enemy.gone && !enemy.woundOut && !enemy.fleeing) {
          live++;
          // 木戸の柵で詰まっても、退く下知を受けて印より北の木戸側へ達した殿は退去済み。
          // 南の迎撃位置や東西へ離れただけでは、木戸へ退いたことにしない。
          if (enemy.pos.z > KIDO.z - 12 && !(g.kidoRetreat && enemy.pos.z <= F.kz.z - 12)) escaped = false;
        }
        remaining += live;
        // 11/16 K337（描かずの通し：本人が先に印へ着くと、殿は迎え撃ちの行き先＝印の二十六歩南で本人の背に立ち尽くし、
        //   五分たっても締めに進まなかった）：本人が印に着いたら、迎え撃ちの行き先を外して本人へ掛からせる。
        if (F.kidoCut && !g.kidoRetreat && g.dest && live && d < 14) { g.dest = null; g.focus = rt.player.u; g.order = 'attack'; }
        // 殿が討ち減らされたら、背後の木戸へ走って退く。
        // 11/18 クラウド 天王寺の持ち主（act bot「斬り合う相手が少ない」7分で2〜3人）：打って出た殿は半分討たれると九百歩先の木戸へ走り去り、
        //   本人は一、二人しか槍を合わせられなかった。打って出た殿は二人になるまで踏み止まり、一組目が崩れた時に締めまで四十秒あれば、二組目が打って出る
        // 11/18 夜 クラウド 天王寺の持ち主（act bot 3回：殿の頭の侍大将は兵が半分討たれると一緒に木戸へ走り去り、名のある敵の討ち取りが 0）：
        //   侍大将が本人の三十歩内で生きている間は、殿は退かずに踏み止まる（大将を討つか、時が過ぎれば退く）
        const chiefHolds = g.units.some((u) => u.type === 'busho' && u.alive && !u.dying && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30);
        // 打って出た殿との交戦後、遠くへ散った残兵を城戸口まで追い回させない。
        // 近くの侍大将との戦いは八十秒まで残し、城戸口そのものの守りは省かない。
        // 12/05 17:00 UTC クラウド 天王寺砦の一時間の持ち主（K582 4〜7分・描かずの通し _tennoji_chasetrace.mjs 270 560：打って出た殿が一人〈侍大将〉に
        //   なった 361秒から、本人は三十歩内で傷を休め、大将は踏み止まったまま 401秒まで四十秒何も起きなかった）：大将の踏み止まりを百五→八十秒に
        // 味方が殿と戦い、本人も近くまで来たのに参戦の記録を取り損ねた場合は、
        // 殿をいつまでも道中に留めず木戸へ退かせる。勝利には城戸口への到着が要る。
        // 道中の殿が味方を追って遠くへ散ると、本人の近さと参戦記録を互いに待ち続ける。
        // 二分後は殿を木戸へ戻す。勝利には本人の城戸口への到着と守りが別に要る。
        const sallyLong = g.kidoNear && F.kidoCutT != null &&
          (F.kidoHelp && rt.t - F.kidoCutT > (chiefHolds ? 80 : 60) ||
           rt.t - F.kidoCutT > 120);
        // 本人が殿と戦った後も、城戸口の遠い守りが残ると、到着と退却が互いを待ち続ける。
        // 交戦から二分後は守りに退却を命じるが、本人の城戸口への到着は引き続き必要。
        const guardLong = !g.kidoNear && F.kidoHelp && F.kidoCutT != null && rt.t - F.kidoCutT > 120;
        if (F.kidoCut && !g.kidoRetreat && (live <= (g.kidoNear ? 2 : Math.ceil(g.units.length / 2)) && !chiefHolds || chaseLong || sallyLong || guardLong)) {
          if (g.kidoNear && !F.kidoSally2 && rt.t - F.kidoCutT < 35) { F.kidoSally2 = true; kidoSally(rt, 45, '城戸口から新手の殿'); rt.say('織田信長', '新手が来るぞ！　押し返せ！', 3); }
          g.kidoRetreat = true; g.noRout = false;
          // 迎撃の考えと交戦相手を外し、木戸へ退く下知を途中で攻めに戻さない。
          g.ai = false;
          g.guard = false; g.aggro = 0; g.seekRange = 0; g.fire = false;
          for (const enemy of g.units) { enemy.target = null; enemy.aiT = 0; }
          // 木戸脇から真北へ退くと斜めの土塁へ突き当たる。
          // 南側で口へ寄り、開いた木戸を二列で抜ける。兵の座標は動かさない。
          // 後列も口を順に通す。要だけが曲がると鉄砲衆が脇の土塁へ直進して残る。
          g.followColumnRoad = true;
          march(g, [[g.anchor.x, Math.max(g.anchor.z, KIDO.z + 12)],
            [KIDO.x, KIDO.z + 12], [KIDO.x, KIDO.z - 26]], 'hold', 0, 2);
        }
      }
      // 自分が殿との戦いに加わってから口を押さえる。討取りの一撃は組の者でもよい。
      let available = 0;
      // 砦に残した守備隊と、後方で手当て中・倒れて動けない者は集合を待たない。
      // 近くに集まった人数と同じ条件で数え、来られない六人を待ち続けない。
      for (const g of F.fighters) if (g === F.ake || F.relief.includes(g))
        for (const mate of g.units) if (mate.alive && !mate.dying && !mate.gone && !mate.fleeing && !mate.woundOut && !mate.rearWound && !mate.downed && !mate.noTarget) available++;
      if (!available) return this.fail(rt, '追撃の列が崩れた。城戸口から味方と退け');
      // 遅れた味方が道で止まっても、本人が木戸へ着いて殿を払えば集合待ちが続かない。
      // 12/05 13:10 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_chasetrace.mjs：殿が皆木戸へ退いた 479秒の後、本人は印の七十四歩で
      //   口を押さえていたのに、遅れた味方が三十歩の輪へ六人揃うのを三十四秒待った）：殿が皆退いて十五秒たてば、集まった味方の数（一人以上）で足りる事にする
      // 殿が退いた後、追撃隊が遠くの道で止まっても、本人が木戸を守っていれば待ち続けない。
      const loneHold = allBack && rt.t - F.allBackT > 30 && near === 0;
      const need = loneHold ? 0 : chaseLong || allBack && rt.t - F.allBackT > 15 ? Math.min(6, available, Math.max(1, near)) : Math.min(6, available);
      const canSecure = !u.gone && !u.dying && !u.woundOut && !u.fleeing;
      // 先着した味方が殿を払い切った時も、本人が口で構えて押さえれば締めへ進む。
      // 口で構えて守りに加わった事は、残る殿や遅れた味方とは別に記録する。
      // これが未記録だと、残敵を退かせる刻限も集合待ちの救済も始まらない。
      // 12/05 08:55 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し _tennoji_chasetrace.mjs 280 660：本人は 500秒に印へ着き、殿は皆木戸へ退いたのに、
      //   構え（guard）をしないので F.kidoHelp が立たず、百五十秒余り締めに進まなかった＝構えを知らない人は終われない）：
      //   殿が皆木戸の内へ退いた（escaped）か、追撃から二百四十秒を過ぎたら、印に着いた事で口を押さえに加わった事にする
      // 殿が退く下知を受けた後、木戸の柵で残兵が詰まっても、口へ来た本人の参加を記録する。
      // 残敵の退去と八秒の守りは引き続き待つ。
      if (canSecure && F.kidoCut && atKido && (rt.player.u.guard || escaped || rearguardBack || rt.t - F.stepT > 240))
        F.kidoHelp = true;
      threat = remaining && !escaped ? Math.max(1, threat) : threat;
      F.secured = canSecure && F.kidoCut && F.kidoHelp && atKido && threat === 0 && near >= need ? F.secured + span : allBackLong && canSecure ? Math.max(0, F.secured - span) : 0;
      // 11/21 クラウド 天王寺の持ち主（act bot 携帯 464秒：木戸の手前の印に着いても台詞も敵も無く6秒★★）：着いた時に一度だけ下知の声
      if (atKido && canSecure && !F.kidoArriveSaid) {
        F.kidoArriveSaid = true;
        rt.say(rt.G.lord ? '使番' : '組頭', threat > 0 ? '城戸口に敵が残っておる！　味方と払え！' : '木戸の手前で槍を揃えよ！　木戸内へは入るな！', 3);
      }
      rt.objProgress('main', !F.kidoCut && F.oiTail && !spent(F.oiTail) ? '北の道を塞ぐ敵を、味方と払え'
        : sallyAt(rt) ? '城戸口から打って出た敵を、味方と払え'
        : d > 100 ? `城戸口まで約${Math.ceil(d / 100) * 100}m。味方と北へ進め` : !atKido ? '城戸口の手前の印へ。木戸内へ入るな'
          : threat > 0 ? '城戸口に残る敵を、味方と払え' : near < need ? `集まった味方 ${near}／${need}人。揃えば木戸を押さえる`
            : !F.kidoHelp ? '城戸口の手前で味方と構え、木戸を押さえよ' : `木戸内へ入るな。あと${Math.max(0, Math.ceil(8 - F.secured))}秒守れ`);
      if (F.secured >= 8) this.win(rt);
      // 11/18 クラウド k365-cloud-13（一枚表の「長」・act bot：城戸口の印から百四十歩より寄れず、殿の段が二百秒余り続いた）：
      //   殿との戦いへ移って百秒たてば、殿は木戸へ退き、信長の「追うな」で締める
      // 11/18 23:10 UTC クラウド 天王寺の持ち主（描かずの通し：打って出た殿の侍大将が本人の三歩で槍を向けた途端に七十五秒の締めが来た）：
      //   侍大将が本人の十二歩内で生きていれば、締めを三十秒まで待つ（本人が討つか、時が過ぎれば締める）
      // 刻限だけで勝ちにせず、殿との戦いか城戸口の守りに本人が加わってから締める。
      // 11/18 23:50 UTC クラウド 天王寺の持ち主（描かずの通し：侍大将を命195→11まで削った所で十歩離れた途端に締めが来て、討てずに終わった）：
      //   侍大将が半分より深手なら、本人の三十歩内まで待つ（手負いの大将を追って討ち取る間を残す）
      else if (F.kidoCutT != null && rt.t - F.kidoCutT > (F.kidoG.some((q) => q.kidoNear) ? (rt.t - F.kidoCutT < 105 && F.kidoG.some((q) => q.kidoNear && !q.kidoRetreat &&
        q.units.some((v) => v.type === 'busho' && v.alive && !v.dying && !v.fleeing && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < (v.hp < v.maxHp * 0.5 ? 30 : 12))) ? 105 : 60) : 45) && canSecure && atKido && F.kidoHelp) {   // 11/29 05:50 UTC 天王寺砦の持ち主（K582 4〜7分）：打って出た殿との締めを七十五→六十秒（act bot --mobile で締め484秒）
        // 11/19 01:10 UTC クラウド 天王寺の持ち主（act bot 3回に2回「すぐそばの敵が6秒以上なにもしない」★★・終わりの後）：
        //   締めで退く下知だけ出し、行き先が無いまま殿が本人のそばに立ち尽くしていた→上の退きと同じく木戸の口を抜けて北へ歩かせる
        for (const g of F.kidoG) if (!g.kidoRetreat) {
          g.kidoRetreat = true; g.noRout = false; g.ai = false; g.guard = false; g.aggro = 0; g.seekRange = 0; g.fire = false; g.focus = null;
          for (const enemy of g.units) { enemy.target = null; enemy.aiT = 0; }
          g.followColumnRoad = true;
          march(g, [[g.anchor.x, Math.max(g.anchor.z, KIDO.z + 12)], [KIDO.x, KIDO.z + 12], [KIDO.x, KIDO.z - 26]], 'hold', 0, 2);
        }
        rt.say('織田信長', 'それまでじゃ！　木戸より先は追うな！', 3);
        this.win(rt);
      }
    }
    // 再攻撃は二隊とも退くと敗れる。信長の隊だけでなく、先の二段の危険も知らせる。
    this.sortieWarning(rt);
    // 自分の体力だけでは分からない敗北の危険を、崩れる前から任務の札へ出す。
    // 新しい札は増やさず、退避の案内と門の占拠警告を優先する。
    F.reliefRisk = false;
    if (F.breakDone && F.step < 4 && !F.ending && !F.nobu.routed && !F.shelterShown && F.pressure <= 0 && (K1219SC_OFF || !(F.step < 2 && F.secured > 0))) {
      let ready = 0;
      for (const mate of F.nobu.units) if (mate.alive && !mate.fleeing && !mate.woundOut) ready++;
      if (F.nobu.morale < 60 || ready <= Math.ceil(F.nobu.initial * .75)) {
        F.reliefRisk = true;
        const action = rt.G.lord ? '先手の列へ戻れ' : F.step === 3 ? '味方と共に敵を押し返せ' : RELIEF(rt) && F.step < 2 ? '信長の傍へ寄り、敵を払え' : '門内から敵を押せ';
        // 門と堀を回る間は見出しの道順と組にし、柵越しへ直進させない。
        if (F.step !== 3 || !sortieWaypoint(rt)) rt.objProgress('main', '！信長の列が危うい。' + action);
        if (rt.t >= (F.reliefWarnAt || 0)) {
          F.reliefWarnAt = rt.t + 8;
          rt.say('使番', '信長の列が危うい！　' + action + '！', 4);
        }
      }
    }
    this.cover(rt);
  },

  sortieWarning(rt) {
    const F = rt.flags;
    if (F.step !== 3 || F.ending || F.shelterShown || rt.over) return;
    // 半秒の見回りで既存の二隊だけを数える。兵や印を足さず、退避と門からの道案内を保つ。
    for (let i = 0; i < 2; i++) {
      const q = i === 0 ? F.saku : F.taki, other = i === 0 ? F.taki : F.saku;
      if (spent(q)) continue;
      let ready = 0;
      for (const u of q.units) if (u.alive && !u.fleeing && !u.woundOut) ready++;
      if (!other.routed && q.morale >= 50 && ready > Math.ceil(q.initial * .65)) continue;
      const name = i === 0 ? '一段目' : '二段目';
      const action = `${gateDirection(rt, q.center())} ${name}の旗へ。崩れかけた味方を支えよ`;
      if (!sortieWaypoint(rt)) rt.objProgress('main', '！' + action);
      if (rt.t >= (F.sortieWarnAt || 0)) {
        F.sortieWarnAt = rt.t + 8;
        rt.say('使番', other.routed
          ? `もう一隊が退いた！　${name}で槍を揃えて防げ！`
          : `${name}が押されておる！　味方と槍を揃えよ！`, 4);
      }
      break;
    }
  },

  // 柵そのものが射線を遮る。曲輪全体の防御上げや傷の回復はしない。
  cover(rt) {
    const F = rt.flags, u = rt.player.u;
    if (!u.alive) return;
    const g = u.group; let sq = null;
    for (const x of rt.squad || []) if (x.alive) { sq = x; break; }
    const k = 1; // 傷は射線・柵・鎧で決める。曲輪全体を防具にしない。
    if (g) g.defMult = k;
    if (sq && sq.group && sq.group !== g) sq.group.defMult = k;
    // 打って出た後は、砦へ一人で戻さず、生きている味方の列の後ろへ退く。
    // 半秒の見回りで行き先だけ書き替え、兵や道の入れ物は増やさない。
    const field = F.step >= 3, rest = field ? F.fieldRest : SHELTER;
    const fieldSheltered = field && rt.player.treatmentShelter(u.pos);
    // 十字の印は、敵との隔たり・戦える護衛・途中の足場を調べた場所。
    // 自動操作と任務の印もこれを使い、別の列を追って歩き続けない。
    // 12/24 09:05 UTC クラウド 天王寺砦の持ち主（act bot 0849 の POSLOG：打って出の段で命が九割一分のまま、薄い血（残りの失血二分ほど）で
    //   『味方の列の後ろへ』の印が出て、本人が二十五m 内に敵五人を前に列の後ろで三十秒止まり、段4 の討0〜2）：
    //   打って出の後は、残りの失血が命の四分を超える出血（毎秒〇・一五％超）か命が半分を割った時だけ退かせる（砦の内の段は前のまま・?k1224bl=0 で前）
    const bleedTh = field && !K1224BL_OFF ? .0015 : .0001;
    const treatment = field && !rt.G.lord && !(F.shelterArrived && fieldSheltered) && (u.hp < u.maxHp * .5 || u.wounds?.bleed > bleedTh)
      ? rt.hud.retreatDestination(rt, null, true) : null;
    if (treatment?.valid) { rest.x = treatment.x; rest.z = treatment.z; }
    if (field && !treatment?.valid && !(F.shelterArrived && fieldSheltered && Math.hypot(rest.x - u.pos.x, rest.z - u.pos.z) < 6)) {
      let best = Infinity;
      // 列が崩れた時も、遠い無人の砦へ引き返す印にはしない。
      rest.x = u.pos.x; rest.z = u.pos.z;
      for (const q of F.oda) {
        let z = 0, n = 0;
        if (q.routed) continue;
        for (const mate of q.units) if (mate.alive && !mate.fleeing && !mate.woundOut) {
          z += mate.pos.z; n++;
        }
        if (n < 3) continue;
        z /= n;
        // 隊の平均から六メートルでは護衛の間合いを外れる。
        // 北へ進む列の後ろの実際の兵から四メートルに寄せる。
        for (const mate of q.units) {
          if (!mate.alive || mate.gone || mate.fleeing || mate.woundOut || mate.rearWound || mate.downed ||
              mate.stagger > 0 || mate.hp < mate.maxHp * .35 || mate === u || mate.pos.z < z) continue;
          const rx = mate.pos.x, rz = mate.pos.z + 4;
          if (inPoly(SOTO_POLY, rx, rz)) continue;
          const d = Math.hypot(rx - u.pos.x, rz - u.pos.z);
          if (d < best && rt.world.walkable(rx, rz, groundAt(rt.world, rx, rz, mate.pos.y))) {
            best = d; rest.x = rx; rest.z = rz;
          }
        }
      }
    }
    // 止血後も囲みを抜けるまでは案内する。合流の下知が出たら門の任務へ戻す。
    // 印で休む共通の回復は布を使わない。城戸口では止血後、口を押さえる任務へ戻す。
    const hurt = !rt.G.lord && F.step <= 4 && (F.step < 4 || u.wounds?.bleed > .0001) &&
      (u.hp < u.maxHp * .5 || u.wounds?.bleed > bleedTh || F.shelterShown && u.wounds?.bleed > .0001);
    if (hurt) {
      // 自動操作が止まる護衛の後ろと、画面で手当てを案内する場所をそろえる。
      const distance = Math.hypot(u.pos.x - rest.x, u.pos.z - rest.z);
      // 共通の休息が調べる三メートル以内まで寄る。四メートル手前で止めない。
      const arrived = field ? fieldSheltered && (distance < 2.5 || F.shelterArrived && distance < 2.8)
        : distance <= 2 || distance < 6 && rt.player.treatmentShelter(u.pos);
      F.shelterArrived = arrived;
      const retreat = field ? `${u.hp < u.maxHp * .5 ? '傷が深い' : '血が出ている'}。味方の列の後ろへ退け`
        : u.hp < u.maxHp * .5 ? '傷が深い。奥の護衛へ退け' : '血が出ている。奥の護衛へ退け';
      if (!F.shelterShown) {
        F.shelterShown = true;
        rt.obj('shelter', retreat, 'order');
        // 直線では小屋や主郭の柵へ向く。兵も使う門と道の曲がり角を案内する。
        rt.marker('shelter', () => F.shelterArrived ? F.step >= 3 ? F.fieldRest : SHELTER : fortMoveWay(rt.army, u, F.step >= 3 ? F.fieldRest : SHELTER), () => {
          return F.shelterArrived
            ? '護衛の後ろで止まって休め'
            : F.step >= 3 ? '味方の列の後ろへ' : '奥の護衛への道';
        },
          { h: 2, guideAlways: true, guidePriority: 600, guideRadius: 6, routeDistance: () => {
            if (F.shelterArrived) return 0;
            // 次の角までの一メートルを、護衛までの残りと誤読させない。
            const way = fortMoveWay(rt.army, u, F.step >= 3 ? F.fieldRest : SHELTER);
            return Math.hypot(u.pos.x - way.x, u.pos.z - way.z) + (way.tailDistance ?? 0);
          } });
      }
      // 道の曲がり角では回復させず、護衛の後ろへ着いた印だけを休息場所にする。
      const marker = rt.markers.find((m) => m.id === 'shelter');
      if (marker) marker.guideArea = arrived ? 'retreat' : 'move';
      const text = !arrived ? retreat : '護衛の後ろで止まって休め';
      if (rt.objectives.find((o) => o.id === 'shelter')?.text !== text) rt.obj('shelter', text, 'order');
      rt.objProgress('shelter', !arrived
        ? `${gateDirection(rt, fortMoveWay(rt.army, u, rest))} ${field ? '構えて味方の列の後ろへ' : '構えて退け。門を通って奥へ'}`
        : '敵を味方に任せ、護衛の後ろで止まって休め');
    } else if (F.shelterShown) {
      rt.objRemove('shelter'); rt.unmark('shelter'); F.shelterShown = false; F.shelterArrived = false;
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    if (F.ending || v.team !== 1 || !k || !(k.isPlayer || k.isSub || rt.squad.includes(k))) return;
    // 配下だけが遠くで討った敵を、待機中の本人の参戦にしない。
    // 本人の射撃での討取りは保ち、配下の討取りは本人も応戦できる間合いで拾う。
    const me = rt.player.u;
    if (rt.over || !me.alive || me.gone || me.dying || me.fleeing || me.woundOut ||
        (!k.isPlayer && (Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z) > 8 ||
          Math.abs(v.pos.y - me.pos.y) >= 3 || rt.army.wallBetween(me.pos, -1, v.pos, false)))) return;
    if (F.step === 2.5 && v.group === F.ringA && Math.hypot(v.pos.x - T_GATE.x, v.pos.z - T_GATE.z) < 24) F.gateHelp = true;
    if (F.step === 3 && F.last.includes(v.group)) F.sortieHelp = true;
    if (F.step === 4 && F.kidoG.includes(v.group)) F.kidoHelp = true;
    if (F.step === 4 && v.group === F.oiTail) F.oiTailHelp = true;
  },
  // 隊の崩れは共通の使番に任せ、同じ知らせを重ねない。
};

// 史料に人数がある後詰だけを数える。人数不明の守備隊を足して四千と断定しない。
// 局地の死者から全軍の残数を逆算しない。戦う兵と遠景の人数はこの値で変えない。
// 両軍の棒は実兵の討死に合わせる。本願寺勢は公記の「二千七百余討ち取る」を戦果の上限とする。
//   後詰の損は公記に数が無く、一割を上限とする推定。味方の討死の割合で減らし、段替わりや勝利だけでは減らさない。
tennoji.force = (rt) => {
  const F = rt.flags;
  // 両軍それぞれの討死を数える。敵の討死だけで味方の棒も減らさない。
  let allyDead = 0, allyTotal = 0, enemyDead = 0, enemyTotal = 0;
  // 12/10 クラウドせ（おかしい所 592「435〜725秒 敵13,823が3分以上ひとりも減らない」）：討死の割合〔死/今いる全部〕は新手が湧くたびに分母だけ増え、
  //   追撃と殿の段（317〜602秒）は討ち取りが 197→326 と進んでも割合が前の最大を越えず棒が止まっていた（_k592_force_probe.mjs）。
  //   討ち取った兵を一人ずつ数え〔隊が消えても減らない〕、一人ごとに決まった分だけ減らす。本願寺勢は約三百八十人の討ち取りで公記の二千七百余、
  //   後詰は六十人の討死で一割。?k592=0 で前。
  const seen = K592 ? (F.forceSeen ||= new WeakSet()) : null;
  for (const g of rt.army?.groups || []) for (const u of g.units) if (!u.isStruct) {
    // 地図外へ退いた兵も despawn で alive が偽になる。命を残して消えた者は討死に含めない。
    const killed = !u.alive && !(u.gone && u.hp > 0);
    if (g.team === 0 && F.relief?.includes(g)) { allyTotal++; if (killed) allyDead++; }
    else if (g.team === 1) { enemyTotal++; if (killed) enemyDead++; }
    if (seen && killed && !seen.has(u) && (g.team === 1 || (g.team === 0 && F.relief?.includes(g)))) {
      seen.add(u); if (g.team === 1) F.forceKillE = (F.forceKillE || 0) + 1; else F.forceKillA = (F.forceKillA || 0) + 1;
    }
  }
  // 段替わりで架空の討取りを足さず、前の段の討取りも捨てない。
  const enemyWant = seen ? Math.min(1, (F.forceKillE || 0) / 380) : enemyDead / Math.max(1, enemyTotal);
  const allyWant = seen ? Math.min(1, (F.forceKillA || 0) / 60) : allyDead / Math.max(1, allyTotal);
  // 討死を滑らかに反映する。史料の戦果は歴史の説明に残し、勝利だけで残数を減らさない。
  const dt = Math.max(0, Math.min(1, rt.t - (F.forceT ?? rt.t)));
  F.forceT = rt.t;
  F.forceFrac = (F.forceFrac ?? 0) + Math.max(0, enemyWant - (F.forceFrac ?? 0)) * Math.min(1, dt * .25);
  F.forceAllyFrac = (F.forceAllyFrac ?? 0) + Math.max(0, allyWant - (F.forceAllyFrac ?? 0)) * Math.min(1, dt * .25);
  return { a: Math.round(3000 - 300 * F.forceAllyFrac), a0: 3000, b: Math.round(15000 - 2700 * F.forceFrac), b0: 15000 };
};

// 11/6 fix61（kaito 九1・十1・三3）：右上は①〜⑤（stages.js の天王寺の五段）を最初から全部並べ、済んだ物に印。
//   一行の札（missionSingleLine）の言い替え（「脇へ寄れ」「踏み止まれ」）は並べる札の下に隠す。桶狭間・箕作と同じ作り。
const TN_GOALS = (lord) => [
  lord ? '信長の後詰と、住吉口から天王寺砦へ攻め寄せる' : '天王寺砦の南の門で、本願寺勢を防ぐ',
  '先手と共に、南門前の囲みを破る',
  '南門内で、明智光秀の兵と合流する',
  '南の門を出て、砦の東から北の囲みを討つ',
  '退く門徒を、大坂の城戸口まで追う',
];
const TN_ORDER = { 0: 0, 2.5: 0, 1: 1, 2: 2, 2.75: 2, 3: 3, 4: 4 };
// 12/10 クラウドわ（おかしい所 590 天王寺砦：殿の段へ移った後も右上の五つ目は「退く門徒を、大坂の城戸口まで追う」のまま、中身の任務は
//   「城戸口の殿を払い…」に替わり、札と中身が違った）：殿の段（kidoCut）からは五つ目の字も同じ行いに替える。
//   木戸の内へ入る命令と紛れないよう、敵を払って木戸の外を押さえると書く。?k590=0 で前。
const K592 = !(typeof location !== 'undefined' && /[?&]k592=0\b/.test(location.search));
const K590 = !(typeof location !== 'undefined' && /[?&]k590=0\b/.test(location.search));
const K1211_TN_OFF = typeof location !== 'undefined' && /[?&]k1211tn=0(&|$)/.test(location.search);   // 12/11 kaito 紙17（打って出の段は本人が戦ってから）
const TN_KIDO_GOAL = '城戸口の敵を払い、木戸の外を押さえる';
const TN_BOARD_CSS = `
html:root body #hud#hud#hud.tennoji-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.tennoji-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.tennoji-goals :is(#armybar, #h-prog, .field-names) { visibility:hidden !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(400px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;  max-height:44dvh !important; overflow:hidden !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals :is(li, li.now) { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.3 !important; margin:0 !important; padding:0 !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.tennoji-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }`;
function tennojiGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('tennoji-goals');
  const G5 = fiveGoals(rt) && rt._g5;
  if (G5) {
    const F = rt.flags;
    // 12/25 07:05 UTC クラウド 天王寺砦の持ち主（K1497「走っただけでミッションクリア」）：後詰の版の一つ目「住吉口から攻め寄せる」は、
    //   開戦の二十秒を歩いて列に並ぶだけで ✓ が出た（act bot 0648 段1 討0）。一つ目を二つ目の囲み破りに畳み、合流の行も破れ口の門徒を払う行いで書く（四つ）。?k1225ms=0 で前の五つ
    const rows = TN_GOALS(RELIEF(rt)).map((text, k) => ({ text, k }));
    if (RELIEF(rt) && !K1225MS_OFF) {
      rows.shift();
      rows[0].text = '住吉口から攻め寄せ、先手と共に南門前の囲みを破る';
      rows[1].text = '南門内の破れ口の門徒を払い、明智光秀の兵と列を揃える';
    }
    G5.goals = rows.map(({ text, k }) => ({ kind: 'stage', k, text, sec: 0,
      textOf: k === 4 && K590 ? () => (F.kidoCut ? TN_KIDO_GOAL : text) : undefined,
      check: (r) => (r.over && r.tracker?.main === true) || (k === 4 ? !!F.ending && r.tracker?.main === true : (TN_ORDER[F.step] ?? 0) > k) }));
    G5.done = []; G5.fail = []; G5.late = []; G5.pass = []; G5.nowI = -1;
  }
  const style = document.createElement('style');
  style.textContent = TN_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) {
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.progress = progress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('tennoji-goals'); style.remove();
    return dispose.call(this);
  };
}
// 公記巻九（四）の約三千は救援三段。人数不明の砦守備と木津口まで含む名で帯を示さない。
// https://kininaruart.com/artist/shincho/n9.html
tennoji.sides = { a: { name: SETTINGS.quality === 'high' ? '織田の後詰' : '織田軍', mon: 'oda' }, b: { name: '本願寺勢', mon: HONGAN_FLAG } };
// 将の進退はこの戦で扱う。共通の総大将採用による信長の体力三倍化を受けない。
// 氏名不明の局地の将を全軍の総大将にしない。城戸口で追い討ちを止める。
tennoji.taisho = { a: { name: '織田信長', def: true }, b: null };
// 七日の条は時刻・天気を記さない。「降雨の如く」は鉄砲の激しさの比喩。
// 昼の光と空模様を史実と取り違えないよう、出陣前にも復元であると示す。
tennoji.date = () => '天正四年五月七日　初夏（時刻・天気は推定）';
tennoji.canSkip = (rt) => (rt.over && rt.flags.ending && rt.tracker.main === true ? '戦後の札へ進む' : rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
tennoji.skip = (rt) => { if (rt.over && rt.flags.ending && rt.tracker.main === true) rt.endT = 0; else if (rt.phase === 'brief') tennoji.siege(rt); };
tennoji.history = '『信長公記』巻九による。五月三日、木津砦を攻めた三好康長・根来衆・和泉衆と原田直政らは、楼の岸から出た本願寺勢の鉄砲に敗れ、直政は討死した。天王寺砦は明智光秀・佐久間信栄、検使の猪子兵介・大津伝十郎と江州衆が守った。信長は五月五日、百騎ほどで若江へ入り、翌日も兵を集めたが、人足まで十分には揃わなかった。砦が長く持たないとの注進を受け、七日、約三千を三段に備えて約一万五千の敵へ住吉口から攻めかかった。荒木村重は先陣を請けず、木津口の押さえを申し出た。西の遠景はこの別働の持ち場を縮めて示す推定配置で、人数は不明。描く四十八体は兵力の実数ではない。信長自身も先手の足軽に交じり、足に鉄砲傷を負いながら砦へ入った。守備隊と合流しても敵は退かなかった。家臣は味方の少なさから再戦を諫めたが、信長は敵が間近に寄った今を天の与えた好機とし、二段に立て直して再攻撃した。大坂の城戸口まで追い、二千七百余を討ったと記す。兵数には諸説あり、砦の位置は月江寺付近ともいう。本願寺までの実の隔たりは約二〜三キロと推定される。遊びでは徒歩で追撃できるよう砦から約四百六十メートル（城戸口まで約四百メートル）へ縮め、北へ追う方角は保つ。後詰は住吉口からの攻めに合わせ、南から北へ三段を連ねる。若江から住吉口までの行程は場外で、各段の間隔と道の細かな位置は推定。細かな縄張り・籠城の秒数は推定で、一斉射は局地の鉄砲戦を表す。空模様は同条に記載がない。同条の鉄砲衆は大坂方として記され、各持ち場を雑賀衆とは断定できないため、本願寺の鉄砲衆と呼ぶ。鉄砲衆の具足と旗の組み合わせは推定。高画質では、近代の寺紋を天正四年の共通旗として見せないよう、下り藤を六字名号の念仏旗へ替えた。当日の旗の種類と各隊への配分は同条に記載がなく、念仏旗の配置も復元である。砦の守備兵数は不明で、後詰の約三千には含めない。味方三千は後詰だけの人数で、敵一万五千は公記の記す総勢。各備の実数は不明として扱い、描く兵の数は局地の密度を表す。検使二人の持ち場と槍兵の姿は遊びの補完。昼の明るさ、兵の小組、待つ長さは推定。二番の氏家左京助は本文の呼び名を使う。氏家の諱は同条に記されず、直通とは断定しない。本文の伊賀伊賀守に当たる将は、遊びの表示では安藤守就とする。同条だけで同一人物と確定したものではなく、この名の対応は推定である。同条は本願寺方の各囲みの将と指揮系統を記さない。城戸口の控えは氏名不明の将として補い、下間頼廉本人やその直属の隊とは断定しない。控えの位置と、東側を回る反撃の道は復元。十の付城による包囲と、その後の戦いはこの日の追撃とは分ける。四天王寺は天正四年の石山合戦で焼亡し、五月十日には再興を命じる綸旨が出ている。東の二棟はその焼け跡として復元した。七日時点の被災範囲・堂の位置と焼け柱の形は推定で、火を放った側は断定しない。高画質の追撃路は、北ほど高い上町台地の地形を補った。大阪市の地形資料にある天王寺付近と大坂城付近の標高差を参考に、砦周辺の外から石山側へ約十メートル高くする。これは当日の実測地形ではなく、坂の位置と勾配、町の水堀は推定復元である。大阪市史編纂所が戦国期の台地外を主に低湿地とする説明を参考に、高画質では西の林を疎らにし、水田に重なっていた木立を南の乾いた台地へ移した。木立の位置と密度は当日の植生が分からないため推定である。高画質の遠景では、同じ大阪市の地形資料に基づき、石山の北で上町台地から低地へ下る形を補った。崖線と下りの幅は当日の実測ではなく推定で、戦う範囲の外に置く。大阪市中央区の石山本願寺推定地の解説に基づき、高画質の場外遠景には北を流れる淀川の本流を補った。当日の岸線と川幅は不明なため、川の位置・幅・水位は推定である。城戸口と敵の敗走先より北に置き、川を渡る任務は設けない。公記巻十三（十）の大坂の地勢説明では、西は海とされる。高画質の西の場外遠景は、低湿地の先を陸地で塞がず、大阪湾の水面として補った。海岸線と水位は推定で、砦周辺の地形や兵の持ち場は変えない。';
tennoji.history += '大阪市の地形資料では、上町台地は東西二〜三キロほどで、東は緩く河内低地へ下る。高画質の東の場外遠景には、この下りと低地を補った。東の見渡せる範囲を既存の地面の頂点を伸ばして広げ、当日の実測ではない推定の勾配でつないだ。砦・出撃路・避難路の地面は保つ。高画質の三段目は馬廻の持ち場として織田の幟を残し、共通の本陣が補う個人の馬印は置かない。信長本人は先手におり、当日の馬印の所在は同条に記されないためである。';
tennoji.history += '興正寺史話「御堂建立」が記す天文十一年の阿弥陀堂建立を踏まえ、高画質の石山本願寺には御影堂と阿弥陀堂の両堂を示す。これは現存建築の再現ではなく、両堂の位置・間隔・寸法・屋根の形は推定復元である。城戸口の奥の景物として置き、追撃の終点は変えない。';
// 信長で遊ぶ時：居場所の目安（bot の目が始まりの位置を確かめる）
tennoji.history += '四天王寺の公式沿革が説明する南北軸の伽藍配置を参考に、高画質の二棟の焼け跡は南を金堂、北を講堂の跡として並べる。二棟の間隔・寸法・七日時点の焼け残り方は推定で、当日の伽藍全体の実測復元ではない。';
tennoji.history += '大阪市「特別史跡大坂城跡をとりまく環境」が示す天王寺約十五メートル・住吉約十メートルの標高を参考に、高画質の南の場外には住吉方面へ低くなる台地を補った。当日の実測ではなく、下りの始点・距離・勾配は推定である。後詰と避難路の地面は保つ。';
tennoji.history += '公記巻九（四）の住吉口からの攻撃に合わせ、高画質では南の救援路を場外の縁までつないだ。三段それぞれの陣位置を道の曲がり角にはせず、南北に続く道として補う。当日の道筋・道幅は不明なため推定復元であり、兵の陣位置と進路は変えない。';
tennoji.history += '四天王寺の公式沿革にある塔・金堂・講堂の南北の並びを参考に、高画質では金堂跡の南へ塔の基壇と焼け材を補った。七日時点の塔の被災状況、基壇の位置・寸法、堂との間隔は推定であり、現存する五重塔を当日の姿として置くものではない。';
tennoji.history += '公記巻九（四）で荒木村重が申し出た木津口の押さえに合わせ、高画質では西の持ち場から場外へ通じる低地の道を補った。南の住吉口から来る後詰三段の道とは分けて示す。木津口の持ち場は距離を縮めた配置であり、道筋・道幅は史料に記されない推定復元である。';
tennoji.history += '高画質の遠山は二重の縮小を解き、地面に沈んでいた稜線を補った。地質調査所の大阪湾北西岸の地形説明と神戸市の山地説明を参考に、北西にも六甲方面の山並みを示す。西と南西の海への見通しは保ち、既存の山の形と材質を共用する。稜線の細部と見かけの高さ、当日の見通しは推定であり、実測した眺望の再現ではない。';
tennoji.history += '四天王寺の公式沿革が説明する回廊に基づき、高画質では塔・金堂・講堂の東側に低い基礎と焼け柱の列を補った。七日時点の残存範囲・位置・寸法は不明で、この東辺は推定復元である。';
tennoji.history += '大阪市の天王寺地区の地形資料では、茶臼山は台地上の標高約二十六メートルの丘とされる。高画質では台地約十五メートルとの比高を参考に、南の場外に茶臼山の丘を補った。後詰の足元にあった小さな起伏は茶臼山そのものとはせず、戦う範囲の地面は保つ。丘の位置・距離・裾の広さと当日の形は推定であり、南北の距離は縮めている。大坂の陣の本陣や陣城はこの戦には置かない。';
tennoji.history += '高画質では東に重なっていた軽い脇備えを南へ移し、砦の四方の囲みと住吉口からの突破を示す。南の持ち場・幅・間隔は推定で、描く二百二十体は実数ではない。軽い兵の総数と、門前で斬り合う実兵の人数・進路は保つ。';
tennoji.history += '公記巻九（四）は、住吉口から攻める後詰が数千挺の鉄砲による抵抗を破って天王寺へ入ったと記す。高画質では南の囲みの軽い二百二十体も鉄砲の列とし、突破口の鉄砲戦を補う。南への鉄砲の配分・人数・持ち場は史料にない推定で、二百二十体は実数ではない。形・材質は共用し、門前で戦う実兵の人数と斬り合いは保つ。';
tennoji.history += '高画質の昼光は、北を本願寺とする地図の方角に合わせ、正午は南、午後は南西へ向ける。国立天文台の南中の説明を参考にした空の復元であり、当日の開戦時刻や晴天を裏付けるものではない。太陽の高度・光量は既存の昼の見え方を保つ。';
tennoji.history += '公記巻九（四）が記す数千挺の鉄砲戦を示すため、高画質では北の囲みも既存の軽い三百二十体を鉄砲の列として砦へ向ける。北の鉄砲の持ち場・人数・列の幅は史料に記されない推定復元で、三百二十体は実際の兵力ではない。実兵の人数と戦闘の密度は保つ。信長の手の兵数も史料では不明とし、先手や馬廻とは別の人数を断定しない。';
tennoji.history += '高画質の西の囲みと鉄砲の備えは、水田の水面に並ばないよう、隊列の幅・奥行きと砦へ向く角度に合わせ、既存の持ち場だけを乾いた地面として補った。公記巻九（四）は包囲と鉄砲戦を記すが、この西の持ち場と乾いた範囲の位置・広さは推定である。周囲の低湿地、兵の位置・人数・戦闘の密度は保つ。';
tennoji.history += '四天王寺の公式沿革にある中門・塔・金堂・講堂の南北の並びを参考に、高画質では塔跡の南へ中門の基礎・焼け柱・落ちた横木を補った。七日時点の中門の位置・寸法・被災範囲と焼け残り方は推定である。既存の形・材質と三回の描画を共用し、兵の人数・進路・戦闘の密度は保つ。';
tennoji.history += '四天王寺の公式沿革が説明する回廊で囲む伽藍を手がかりに、高画質では東辺だけだった回廊跡に西辺の低い基礎と焼け柱も補った。七日時点の西辺の位置・寸法・残存範囲は不明なため推定復元である。西側を通る出撃路を空け、通行を塞ぐ当たりは加えず、形・材質と三回の描画を共用する。';
tennoji.history += '四天王寺の公式沿革が説明する回廊で囲む形を参考に、高画質では東西の回廊跡の南端を中門の両脇へつないだ。七日時点の南辺の位置・寸法・焼け残り方は推定復元である。門の中央と南の避難路は空け、既存の形・材質と三回の描画を共用する。';
tennoji.history += '高画質では四天王寺の金堂跡・西回廊と東の出撃路に重なっていた固定の木立十二本を、伽藍の東外へ移した。公式沿革の伽藍配置を手がかりにした補完であり、七日の植生や木立の位置を裏付けるものではない。木の形・材質・本数、兵の人数・進路と戦闘の密度は保つ。';
tennoji.history += '高画質では、四天王寺の回廊跡を東西に横切っていた枝道を、中門跡の南へ回した。公式沿革の回廊で囲む伽藍配置を手がかりにした補完で、当日の道筋・幅は不明なため推定である。兵の進路・人数と戦闘の密度は保ち、道の地面だけを直す。';
tennoji.history += '四天王寺の公式沿革が説明する回廊で囲む伽藍配置を参考に、高画質では回廊跡の北端を講堂跡の両脇へつないだ。七日時点の位置・寸法・焼け残り方は推定で、西の出撃路には切れ目を残す。形・材質と三回の描画を共用し、兵の人数・進路・戦闘の密度は保つ。';
tennoji.history += '公記巻九（四）の数千挺の鉄砲による抵抗を示すため、高画質では西の囲みの軽い二百六十体も鉄砲の列として砦へ向ける。西への鉄砲の配分・持ち場・列の幅は史料にない推定であり、二百六十体は兵力の実数ではない。既存の形・材質を共用し、兵の総数と実兵の進路・斬り合いの密度は保つ。';
tennoji.history += '文化庁「四天王寺旧境内」が説明する南大門から中門へ入る伽藍配置を参考に、高画質では中門跡の南に南大門の礎石・焼け柱・落ちた瓦を補った。七日時点の位置・寸法・被災範囲は推定で、南大門の焼亡を史料から断定するものではない。民の避難路と東西の枝道を空け、既存の形・材質・描画を共用する。';
tennoji.history += '四天王寺公式案内と文化庁の指定資料が永仁二年（一二九四）の石造とする西の石鳥居を、高画質の伽藍西側に補った。石の円柱と笠木、銅包みの島木・貫・額束という形式を参考にした推定復元で、五月七日時点の寸法・補修状況・被災状況は不明である。位置と距離は縮めており、現存する額の文字と後世の玉垣は再現しない。円柱二本は形・材質を共用し、横材は焼け跡と既存の描画を共用する。兵の人数・進路・戦闘の密度は保つ。';
tennoji.history += '高画質の四天王寺西入口は、公式の境内案内と西門から塔が見える配置を参考に、石鳥居を金堂跡の西から塔跡の西へ寄せ、枝道から鳥居を経て塔の基壇手前まで土の参道をつないだ。西の回廊跡には参道に合わせた開口を設けた。現代の配置を手がかりにした推定復元で、天正四年五月七日の位置・距離・道幅・開口幅を確定するものではない。既存の基礎と柱の数・材質・描画回数、兵の進路・人数・斬り合いの密度と難しさは保つ。';
tennoji.history += '文化庁「四天王寺旧境内」が説明する南大門・中門・塔の南北の並びを参考に、高画質では南大門跡から中門跡を経て塔の基壇手前へ土の参道をつないだ。既存の東西道にも接続する。当日の路面・道幅・距離は不明なため推定復元であり、兵の人数・進路・斬り合いの密度と難しさは保つ。';
tennoji.history += '四天王寺公式案内が推古元年創建とする西大門を手がかりに、高画質では石鳥居と塔跡の間の入口へ礎石・焼け柱・落ちた瓦を補った。五月七日の門の位置・寸法・被災範囲と残存状態は推定である。昭和再建の門の姿や転法輪は再現しない。参道中央と東の出撃路を空け、既存の形・材質・描画を共用する。兵の人数・斬り合いの密度と難しさは保つ。';
tennoji.history += '高画質では、四天王寺の焼け跡にあった織田の幟一本を、明智勢が守る天王寺付城の外曲輪へ移した。公記巻九（三）（四）は付城の守備と救援を記すが、四天王寺伽藍内に織田の陣があったとは記さない。寺の焼け跡を確認済みの陣地として示さないための補正で、砦内の旗の持ち場も推定である。';
tennoji.history += '公記巻九（四）が二段目に七将を列記することに合わせ、高画質の救援二段目の遠景は滝川家一色の旗から、実兵と同じ織田方の共通旗へそろえた。当日の旗の種類・配分は不明で、この共通旗も所属を示す推定表現である。軽い兵百六十体の数・持ち場・進路、乱戦の密度と難しさは保つ。';
tennoji.history += '高画質では、四天王寺公式の五重塔案内にある礎石・心柱を手がかりに、塔跡の中央へ心礎と短い焼け柱を補った。天正四年五月七日の寸法・露出・残存状態は不明で、焼け残り方は推定である。また、公記巻九（四）が記す三段目の馬廻の遠景は、所在と配分が未確認の永楽銭旗から実兵・本陣と同じ織田方の共通旗へそろえた。この旗も所属を示す推定表現である。既存の形・材質と描画を共用し、兵の人数・進路・斬り合いの密度と難しさは保つ。';
tennoji.history += '四天王寺公式沿革の塔・金堂・講堂が南北に並ぶ配置を参考に、高画質では塔跡の北から金堂跡の南まで、金堂跡の北から講堂跡の南まで土の通路を補った。各基壇の手前で止め、堂跡を横切らない。当日の路面・幅・通路の残存状態は不明であり、伽藍配置を手がかりにした推定復元である。既存の地面と材質を使い、兵の人数・進路・斬り合いの密度と難しさは保つ。';
tennoji.history += '高画質の味方の兵力の帯は「織田の後詰」とし、公記巻九（四）が約三千と記す救援三段を対象にする。人数不明の砦守備・木津口を合わせた全軍の人数とは扱わない。出陣時の所属は織田軍のままとし、兵の人数・配置・進路・斬り合いの密度と難しさは保つ。';
tennoji.lordAt = { x: 4, z: 80, r: 12, why: '信長の手（信長は自ら先頭に立ち、天王寺砦へ打ち入った）' };

// 試し役の通り道。主郭・外曲輪の口と、兵舎を避ける角を結ぶ。
// 柵越しに突けることと、柵を歩いて越せることは別。味方の柵も道を遮る。
const BOT_ROAD = [
  [-10.5, -84], [3, -84], [-10.5, -75], [-4, -74], [-4, -70],
  [9, -71], [5, -70],
  [-4, -64], [2, -60], [-9, -60], [-9, -72], [17, -84],
  [0, -52], [0, -46], [0, -40], [SORTIE_EXIT.x, SORTIE_EXIT.z],
  // 東南の櫓の柱と斜めの柵の間から、門内の広場へ戻る角。
  [20, -56], [19, -50.5], [17, -49], [12, -48],
  [-38, SORTIE_EXIT.z], [-38, -54], [-38, -84], [-38, -110],
  [SORTIE_TURN.x, SORTIE_TURN.z], [38, -54], [38, -84], [38, -110], [0, -110],
  // 新しい小屋の戸口と、土橋を避けて西の物見へ向かう道。
  [-10, -64], [-20, -64], [-20, -73.1], [-17, -73.1], [8, -79.1],
  [-11, -46], [-18, -54], [15, -57], [-17, -66.5], [-4, -76.5],
  // 01/02 10:50 UTC クラウド 天王寺砦の持ち主（checklist 2681：追撃の段で稲葉良通が東の長屋の裏 (14,-69) で二十秒動かない。
  //   描かずの probe＝長屋の裏（x10.5〜20.5・z-72〜-66）から見える道の点が一つも無く〈裏の竹束の二つの箱 z-67.6 と z-71.2 の間の細い筋〉、
  //   fortWay は行き先 (1,-25) を真っすぐ返して長屋の板壁へ押し当てていた）：その筋の中 (13.5,-69.4) と東の出口 (20.2,-69.4) を道の点に足す
  //   〈(20.2,-69.4) は脇の南 (20,-56) へ通る・(14,-69)(16,-70)(19,-68) から見える〉。脇の南 (20,-56) は櫓の柱に塞がれ (20,-56) からどこへも抜けない
  //   行き止まりだったので、長屋の南の戸口の前 (16,-58)〈(20,-56)・(15,-57) とつながる〉も足す。?k0102hr=0 で前
  ...(K0102HR_OFF ? [] : [[13.5, -69.4], [20.2, -69.4], [16, -58]]),
].map(([x, z]) => ({ x, z }));
function roadSolidDistance(s, x, z) {
  if (s.k === 'r') {
    const dx = x - s.x, dz = z - s.z;
    const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
    return Math.hypot(Math.max(0, Math.abs(lx) - s.hw), Math.max(0, Math.abs(lz) - s.hd));
  }
  if (s.k === 'c') return Math.hypot(x - s.x, z - s.z) - s.r;
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.r;
}
const ROAD_CELL = 4;
let ROAD_NEAR = new Int32Array(256);
// 12/01 K738 stall_kick 係 iMac（天王寺砦 alloc_prof の一番上・30コマ 10.9MB）：柵・柱の囲み（x0〜z1）を一歩ごとに形の違う物から読むと、
//   読むたびに小数の箱が作られていた。升目を作る時に囲み（安全幅0.7 込み）を数の列へ一度写し、升目と近い物は番号で持つ（選ぶ物・順・答えは前と同じ）
function roadIndex(army) {
  const list = army.solids || [];
  let R = army._roadIdx;
  if (R && R.len === list.length && R.first === list[0] && R.last === list[list.length - 1]) return R;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  // 12/23 片付けの係5（K361 固まる）：砦の中の襖を開けると当たりを 1e9 の彼方へどける（naka_doors.js）。その後に升目を作り直すと升が六京個になり、
  //   Array.from が毎コマ落ちて戦が止まった。戦場の外へどけた物は囲みにも升にも入れない
  const away = (s) => !(Math.abs(s.x0) < 1e5 && Math.abs(s.x1) < 1e5 && Math.abs(s.z0) < 1e5 && Math.abs(s.z1) < 1e5);
  for (const s of list) { if (away(s)) continue; x0 = Math.min(x0, s.x0 - 0.7); z0 = Math.min(z0, s.z0 - 0.7); x1 = Math.max(x1, s.x1 + 0.7); z1 = Math.max(z1, s.z1 + 0.7); }
  if (!(x1 > x0)) { x0 = z0 = 0; x1 = z1 = 1; }
  const nx = Math.max(1, Math.ceil((x1 - x0) / ROAD_CELL) + 1), nz = Math.max(1, Math.ceil((z1 - z0) / ROAD_CELL) + 1);
  const box = new Float64Array(list.length * 4);
  R = army._roadIdx = { len: list.length, first: list[0], last: list[list.length - 1], list: list.slice(), box, mark: new Int32Array(list.length), ox: x0, oz: z0, nx, nz, stamp: R ? R.stamp : 0, cells: Array.from({ length: nx * nz }, () => []) };
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    box[i * 4] = s.x0 - 0.7; box[i * 4 + 1] = s.x1 + 0.7; box[i * 4 + 2] = s.z0 - 0.7; box[i * 4 + 3] = s.z1 + 0.7;
    if (away(s)) continue;
    const ax = Math.floor((s.x0 - 0.7 - x0) / ROAD_CELL), bx = Math.floor((s.x1 + 0.7 - x0) / ROAD_CELL);
    const az = Math.floor((s.z0 - 0.7 - z0) / ROAD_CELL), bz = Math.floor((s.z1 + 0.7 - z0) / ROAD_CELL);
    for (let cx = ax; cx <= bx; cx++) for (let cz = az; cz <= bz; cz++) R.cells[cx * nz + cz].push(i);
  }
  return R;
}
function botRoadClear(b, a, q) {
  const sts = b.army.structs;
  for (let si = 0; si < sts.length; si++) { const s = sts[si]; if (s.alive && s.seg && !s.opened && segHit(a.x, a.z, q.x, q.z, s.seg) >= 0) return false; }
  const ax0 = a.x, az0 = a.z, qx = q.x, qz = q.z;
  const n = Math.max(1, Math.ceil(Math.hypot(qx - ax0, qz - az0) / 0.5));
  // 線分の囲みに掛かる柵・柱だけを先に選ぶ（一歩ごとに約400の総なめをしていた。天王寺の熱の元。crash_1108）。選び方は一歩ごとの囲みの判定と同じ
  const mx0 = Math.min(ax0, qx), mx1 = Math.max(ax0, qx), mz0 = Math.min(az0, qz), mz1 = Math.max(az0, qz);
  // 柵・柱を四m の升目に分けて置き、線分の囲みに掛かる升目だけを見る（全部の総なめが一コマの重さの3%：K564 11/21）。選ぶ物は前と同じ
  const R = roadIndex(b.army), stamp = ++R.stamp, box = R.box, mark = R.mark, list = R.list;
  if (ROAD_NEAR.length < list.length) ROAD_NEAR = new Int32Array(list.length);
  const near = ROAD_NEAR; let nn = 0;
  const cx0 = Math.floor((mx0 - R.ox) / ROAD_CELL), cx1 = Math.floor((mx1 - R.ox) / ROAD_CELL);
  const cz0 = Math.floor((mz0 - R.oz) / ROAD_CELL), cz1 = Math.floor((mz1 - R.oz) / ROAD_CELL);
  for (let cx = Math.max(0, cx0); cx <= Math.min(R.nx - 1, cx1); cx++) for (let cz = Math.max(0, cz0); cz <= Math.min(R.nz - 1, cz1); cz++) for (let ci = 0, cell = R.cells[cx * R.nz + cz]; ci < cell.length; ci++) {
    const k = cell[ci];
    if (mark[k] === stamp) continue;
    mark[k] = stamp;
    if (mx1 < box[k * 4] || mx0 > box[k * 4 + 1] || mz1 < box[k * 4 + 2] || mz0 > box[k * 4 + 3]) continue;
    const s = list[k];
    // 開いた門の扉は、実際の当たりと同じく進路を塞がない。
    if (s.yTop === -Infinity) continue;
    if (s.struct && (!s.struct.alive || s.struct.opened)) continue;
    near[nn++] = k;
  }
  // 12/19 03 UTC クラウド 天王寺砦の持ち主（重さ・_f21_k06prof 100〜160秒：fortWay 3.2ms/歩・その内 botRoadClear 2.7ms、多くが 0.5m ごとの walkable〈坂の高さ読み三つ〉）：
  //   柵・柱の当たり（安い）を先に全部の点で見てから、坂の walkable を見る。どちらかで塞がれば false、両方通れば true で、答えは前と同じ（?k1219rc=0 で前）
  const W = b.world, wk = !K1219RC_OFF;
  for (let i = 1; i <= n; i++) {
    const x = ax0 + (qx - ax0) * i / n, z = az0 + (qz - az0) * i / n;
    if (!wk && !W.walkable(x, z)) return false;
    for (let ni = 0; ni < nn; ni++) {
      const k = near[ni];
      if (x < box[k * 4] || x > box[k * 4 + 1] || z < box[k * 4 + 2] || z > box[k * 4 + 3]) continue;
      const s = list[k];
      const d = roadSolidDistance(s, x, z);
      // 実際の当たりは徒歩0.45。柱に触れている時も、柱から離れる道は使える。
      // 安全幅0.7の内側を全部ふさぐと、押し戻された位置から一歩も出られない。
      if (d < 0.7 && d <= roadSolidDistance(s, ax0, az0) + 1e-6) return false;
    }
  }
  if (wk) for (let i = 1; i <= n; i++) if (!W.walkable(ax0 + (qx - ax0) * i / n, az0 + (qz - az0) * i / n)) return false;
  return true;
}
// 柵の線のきわ（外曲輪の角など）に立つと、柵越しの直線も「通れる」と見なされ、柵へ押し付けたまま止まる
// （act bot 11/11：再攻撃の一段目の佐久間信盛が西の角 (-23,-53) の外で七十秒以上）。
// 外曲輪の内と外をまたぐ直線は、南の口を通る時だけ通れるとする。
function fortStartClear(b, a, q) {
  if (inPoly(SOTO_POLY, a.x, a.z) !== inPoly(SOTO_POLY, q.x, q.z)) {
    const gz = T_GATE.z;
    if ((a.z - gz) * (q.z - gz) > 0 || a.z === q.z) return false;
    const x = a.x + (gz - a.z) / (q.z - a.z) * (q.x - a.x);
    if (Math.abs(x - T_GATE.x) > 3) return false;
  }
  return botRoadClear(b, a, q);
}
function fortWay(army, u, x, z) {
  const b = army._fortRoadContext || (army._fortRoadContext = { army, world: army.world }), n = BOT_ROAD.length;
  const revision = army.world._fortRoadRevision || 0;
  let R = u._fortRoad;
  if (!R) {
    R = u._fortRoad = { x, z, gx: x, gz: z, until: -1, goal: { x, z }, dist: new Float64Array(n), first: new Int16Array(n), used: new Uint8Array(n) };
  }
  if (!army._fortRoadEdges || army._fortRoadRevision !== revision) {
    const edges = army._fortRoadEdges || (army._fortRoadEdges = new Float64Array(n * n));
    edges.fill(Infinity);
    army._fortRoadRevision = revision;
    // 閉門中に調べた道を開門後も使い続けない。配列は開閉の前後で使い回す。
    // 道のつながりは全員で使い回す。道順の作り直しは半秒に一度まで。
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (botRoadClear(b, BOT_ROAD[i], BOT_ROAD[j])) {
      edges[i * n + j] = edges[j * n + i] = Math.hypot(BOT_ROAD[i].x - BOT_ROAD[j].x, BOT_ROAD[i].z - BOT_ROAD[j].z);
    }
  }
  const edges = army._fortRoadEdges;
  if (R.revision !== revision || army.time >= R.until || Math.hypot(x - R.gx, z - R.gz) > 1 || Math.hypot(u.pos.x - R.x, u.pos.z - R.z) < 0.8) {
    R.revision = revision;
    R.until = army.time + 0.5; R.gx = x; R.gz = z; R.goal.x = x; R.goal.z = z;
    R.x = x; R.z = z; R.tailDistance = 0;
    if (!fortStartClear(b, u.pos, R.goal)) {
      // 12/12 クラウド 天王寺砦の一時間の持ち主（重さ・alloc_prof 120秒 30コマ：botRoadClear 1.8MB の九割が、ここで道の点の全部〈三十六〉へ
      //   本人の足元からの見通しを毎回確かめる所）：見通しは、その点を道順で選ぶ番が来た時にだけ確かめる（直線の長さは本当の長さの下限なので、
      //   選ぶ順・道順・答えは前と同じ。早く切り上げた時は残りの点を確かめない）。ds＝足元からの直線・ok＝0 まだ 1 通る 2 塞がる・R.dist＝道の点を経た長さ
      R.used.fill(0);
      const ds = R.ds || (R.ds = new Float64Array(n)), ok = R.ok || (R.ok = new Uint8Array(n));
      // 12/19 クラウド 天王寺砦の持ち主（重さ・行ごとの見本でこの輪が fortWay の自分の時間の八割）：Math.hypot を平方根に（?k1219rc=0 で前）
      const px = u.pos.x, pz = u.pos.z, hyp = K1219RC_OFF;
      for (let i = 0; i < n; i++) {
        const ex = px - BOT_ROAD[i].x, ez = pz - BOT_ROAD[i].z;
        ds[i] = hyp ? Math.hypot(ex, ez) : Math.sqrt(ex * ex + ez * ez); ok[i] = 0;
        R.dist[i] = Infinity; R.first[i] = i;
      }
      let best = Infinity, next = -1;
      for (;;) {
        let v = -1, d = Infinity, viaStart = false;
        for (let i = 0; i < n; i++) {
          if (R.used[i]) continue;
          const st = ok[i] !== 2 && ds[i] <= R.dist[i], m = st ? ds[i] : R.dist[i];
          if (m < d) { v = i; d = m; viaStart = st; }
        }
        if (v < 0 || d >= best) break;
        if (viaStart && ok[v] === 0) { ok[v] = fortStartClear(b, u.pos, BOT_ROAD[v]) ? 1 : 2; if (ok[v] === 2) continue; }
        if (viaStart) R.first[v] = d < 0.8 ? -1 : v;
        R.dist[v] = d;
        R.used[v] = 1;
        const end = Math.hypot(x - BOT_ROAD[v].x, z - BOT_ROAD[v].z);
        if (d + end < best && botRoadClear(b, BOT_ROAD[v], R.goal)) { best = d + end; next = R.first[v]; }
        for (let j = 0; j < n; j++) if (!R.used[j] && d + edges[v * n + j] < R.dist[j]) {
          R.dist[j] = d + edges[v * n + j]; R.first[j] = R.first[v] < 0 ? j : R.first[v];
        }
      }
      if (next >= 0) {
        R.x = BOT_ROAD[next].x; R.z = BOT_ROAD[next].z;
        R.tailDistance = Math.max(0, best - Math.hypot(u.pos.x - R.x, u.pos.z - R.z));
      }
    }
  }
  return R;
}

function fortRunnerWay(army, u, want) {
  if (!u.group?.isRunner) return want;
  return fortWay(army, u, want.x, want.z);
}
function nearFort(x, z) {
  return Math.abs(x) < 32 && z < -28 && z > -100;
}
// 11/18 21:50 UTC クラウド 天王寺の持ち主（描かずの通し：追撃の段で殿の侍大将は命456・本人の一太刀は12。四秒ごとに見て九十秒、本人の手の傷は0のまま＝
//   『名のある敵の討ち取り』が九回とも0の根）：侍大将の命は同じ組の侍の一・六倍まで（侍81なら130ほど）。重い一人を斬り続ける長さでなく、十太刀ほどで討てる強さに
function kidoHeadHp(g) {
  if (!g) return;
  const sam = g.units.find((v) => v.type === 'samurai' || v.type === 'ashigaru' && !v.name);
  const cap = Math.round(Math.max(60, (sam?.maxHp || 80) * (sam?.type === 'samurai' ? 1.6 : 3.2)));
  for (const u of g.units) if (u.type === 'busho' && u.maxHp > cap) { u.maxHp = cap; u.hp = Math.min(u.hp, cap); }
}
// 城戸口から打って出た殿：本人の dist 歩先の道（城戸口の方）に一組立て、本人へ真っ直ぐ掛からせる（城戸口の殿の一組に数える）
function kidoSally(rt, dist, name = '城戸口から打って出た殿') {
  const F = rt.flags, pp = rt.player.u.pos, dx = F.kz.x - pp.x, dz = F.kz.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  // 11/18 クラウド 天王寺の持ち主（K153「近くに急に出さない」）：四十五〜七十五歩先の開けた道に十人が湧いて見えた。
  //   百三十歩より先（城戸口の方が近ければ城戸口の前＝もとの殿の群れの中）に立て、そこから本人へ駆けさせる。
  const far = Math.min(dl, Math.max(dist, 130));
  const x = pp.x + dx / dl * far, z = pp.z + dz / dl * far;
  const g = enemyGroup(rt, { formation: 'yari', faction: 'honganji', name, anchor: { x, z }, facing: Math.atan2(-dx, -dz), order: 'attack', aggro: 60, seekRange: 120, width: 12, morale: 80, fleeDir: { x: 0, z: -1 }, dmgMult: 0.7 },
    // 11/18 クラウド 天王寺の持ち主（act bot「もっと強い奴と斬り合いたい」・通しで名のある敵を討てたのは十回に一回）：
    //   二組目（新手の殿）の先頭の侍を、徒歩の名のある侍大将（一太刀で四割までしか減らない）にする。人数は変えない。名は確かな人に当てず身分で呼ぶ。
    //   馬上にすると本人が討てない馬の上を突き続けて討ち取りが減った（act bot 5回 2・9・2・7・2、前は 5〜26）ので徒歩。名乗りの輪にも入れない（輪の間は周りの門徒と斬り合えない）
    // 11/18 夜 クラウド 天王寺の持ち主（act bot：追撃の段 110秒で本人の討ち取り 0・名のある敵 0）：一組目の殿の頭も馬上の侍だと
    //   本人は馬の上を突き続ける。二組目と同じく徒歩の侍大将（名乗りの輪に入れない）にし、追撃の段で一度は名のある敵と槍を合わせる。
    dress([name === '城戸口から打って出た殿' ? { type: 'busho', n: 1, o: { name: '城戸口の殿の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear' } } : { type: 'busho', n: 1, o: { name: '新手の門徒の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear' } }, { type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 8 }], IKKO));
  // 追撃の殿は味方との戦いを保ち、本人への連続攻撃だけを少し和らげる。
  if (!rt.G.lord) g.dmgMultPlayer = 0.75;
  g.kidoNear = true; g.focus = rt.player.u;
  for (const u of g.units) if (u.type === 'busho') { u.duelDone = true; u.takeNonPlayer = 0.15; }   // 名のある敵は味方の刃で浅手にして退かせない（本人の手で討つ）
  kidoHeadHp(g);
  g.guard = false; g.noRing = true; g.noRout = true; g.dest = null; g.seekRange = 140;
  F.kidoG.push(g); F.foes.push(g);
  rt.army.play?.('eshout', { x, z }, 1.3);
  return g;
}
const sqWant = new WeakMap();
const GATE_MOUTH = { x: T_GATE.x, z: T_GATE.z + 1.5 };
function fortMoveWay(army, u, want) {
  // 11/18 クラウド（天王寺の持ち主・act bot：打って出から城戸口まで、組の二、三人が門の脇の土手・塀の角の外に百七十秒残った）：
  //   ついて来る組の者の行き先は、近い歩き先（四メートル先の小刻み）に縮められて砦の塀へ向かい続ける。
  //   本人が二十歩より遠い時は、本人の足元を行き先にして砦の道（門・南の出口・東の角）を探させる
  const P = army.playerUnit, g = u.group;
  if (g?.isPlayerSquad && g.order === 'follow' && !u.target && P?.alive && nearFort(u.pos.x, u.pos.z) &&
      Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z) > 20) {
    let q = sqWant.get(u); if (!q) sqWant.set(u, q = { x: 0, y: 0, z: 0 });
    q.x = Math.round(P.pos.x / 4) * 4; q.y = P.pos.y; q.z = Math.round(P.pos.z / 4) * 4; want = q;   // 四歩刻み：道順の作り直しを毎コマにしない
  }
  // 12/25 14:55 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1433 の 248〜507秒：『再攻撃の二段目』の先の兵が砦の内の北の柵ぎわ (-10,-88) で、
  //   持ち場（城戸口の (34,-440)・列の道の (64,-112)）へ向かう四歩先の小刻みの行き先を柵の向こうに持ち、二百六十秒柵に押し当たって『持ち場へ歩けず』）：
  //   追撃の段からの砦の内に居る再攻撃の hold・列の組の者（斬り合っていない）は、持ち場が砦の外の遠く（三十m 超）なら、持ち場そのもの（四歩刻み）を行き先にして門からの道を探させる（?k1225fa=0 で前）
  else if (!K1225FA_OFF && g && g.team === 0 && !u.isPlayer && !g.isPlayerSquad && !u.target && g.name?.startsWith('再攻撃') && (g.order === 'hold' || g.order === 'path') && g.anchor &&
      Math.abs(u.pos.x) < 23 && u.pos.z < T_GATE.z - 3 && u.pos.z > -91 && !inPoly(SOTO_POLY, g.anchor.x, g.anchor.z) &&
      (Math.abs(g.anchor.x) >= 24 || g.anchor.z < -92 || g.anchor.z > T_GATE.z) && Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z) > 30) {
    let q = sqWant.get(u); if (!q) sqWant.set(u, q = { x: 0, y: 0, z: 0 });
    q.x = Math.round(g.anchor.x / 4) * 4; q.y = u.pos.y; q.z = Math.round(g.anchor.z / 4) * 4; want = q;
  }
  // 砦の近くだけ道を探す。遠い野戦の兵には余分な判断をさせない。
  // 両端が門外でも、間の線が砦を横切る退却は道を探す。
  if (!u.group?.isRunner && !nearFort(u.pos.x, u.pos.z) && !nearFort(want.x, want.z) &&
      (Math.min(u.pos.x, want.x) >= 32 || Math.max(u.pos.x, want.x) <= -32 ||
       Math.min(u.pos.z, want.z) >= -28 || Math.max(u.pos.z, want.z) <= -100)) return want;
  // 11/18 クラウド（天王寺の持ち主）：組の者が門の脇の土手で行き先を自分の足元にされて（近い歩き先が見つからない）止まった時も、土橋へ戻す
  if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 0.8) return (u.group?.isPlayerSquad && bermBack(army, u, want)) || want;
  // 11/29 05:00 UTC クラウド 天王寺砦の一時間の持ち主（K582：中学生 bot 123秒 siege で ★★＝本人が南の塀の外の土手 (-10,-42) にいると、
  //   道の点がどれも見えず「奥の護衛への道」の印が塀の向こうの (-4,-74) を直に指し、塀に押し付けたまま止まった）：
  //   本人が南の塀の外の土手（門の口から横へ外れた所）にいて行き先が外曲輪の内なら、まず門の口の外の真ん前を示す
  if (u.isPlayer && u.pos.z > T_GATE.z && u.pos.z < T_GATE.z + 6 && Math.abs(u.pos.x - T_GATE.x) > 1.5 && Math.abs(u.pos.x - T_GATE.x) < 14 &&
      !inPoly(SOTO_POLY, u.pos.x, u.pos.z) && inPoly(SOTO_POLY, want.x, want.z)) return GATE_MOUTH;
  const out = moatOut(army, u, want) || gateStuck(army, u) || bermBack(army, u, want) || gateOutward(u, want) || outsideAhead(u, want);
  if (out) return out;
  return gateFunnel(u, fortWay(army, u, want.x, want.z));
}
// 11/19 16:20 UTC クラウド k365-cloud-15（act bot 63回のうち3回・打って出：馬上の滝川一益が南門の口のすぐ外 (3,-40) で、
//   列の道（行き先 (40,-41)・(46,-82)・(47,-96)）を持ったまま門柱に当たり二十秒）：門の口の外の柱ぎわで六秒動けない列の者は、
//   土橋の真ん中（門の六歩外）へ一度送ってから行き先へ戻す（斬り合っている者・本人には触れない）
function gateStuck(army, u) {
  const g = u.group;
  if (!g || g.order !== 'path' || u.isPlayer || u.fleeing || u.target) { u._gsM = null; return null; }
  const gz = T_GATE.z;
  // 11/28 13:00 クラウド 天王寺砦の一時間の持ち主（act bot mem=3 1254 の 369秒 chase：再攻撃の二段目・信長の手の侍が、門の内の東の柱ぎわ (9,-49) で
  //   列の道の門の口の内 (3,-45) を持ったまま二十秒歩けず★）：門の内の口の八歩・横十二歩の内でも、六秒動けない列の者は門の口の内（三歩内）の真ん中へ一歩ずつ送る
  const inside = u.pos.z <= gz && u.pos.z > gz - 8 && Math.abs(u.pos.x - T_GATE.x) < 12;
  // 11/28 13:55 クラウド 天王寺砦の一時間の持ち主（act bot --mobile 1336 の 231秒・入城：先手に交じる信長の手 二十一人の列が土橋の上 (1,-37)＝門の六歩外で
  //   門の内の列の道を持ったまま二十秒歩けず★）：土橋の上（門の五〜十一歩外・横八歩内）で六秒動けない列の者は、列の道が門の内へ続く時だけ、門の口の方へ一歩半ずつ送る
  if (!inside && u.pos.z >= gz + 5 && u.pos.z < gz + 11 && Math.abs(u.pos.x - T_GATE.x) < 8) {
    const P = g.path; let enter = false;
    if (P) for (let i = Math.max(0, g.pathIdx || 0); i < P.length; i++) if (P[i][1] < gz - 2) { enter = true; break; }
    if (!enter) { u._gsM = null; return null; }
    const t = army.time || 0, m = u._gsM || (u._gsM = { x: u.pos.x, z: u.pos.z, t, out: 0 });
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; return null; }
    if (t - m.t > 6) {
      const dx = T_GATE.x - u.pos.x, dz = gz + 1 - u.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 1.5);
      if (army.world?.walkable?.(u.pos.x + dx / d * step, u.pos.z + dz / d * step) !== false) { u.pos.x += dx / d * step; u.pos.z += dz / d * step; }
      m.x = u.pos.x; m.z = u.pos.z; m.t = t;
    }
    return null;
  }
  if (!inside &&!(u.pos.z > gz && u.pos.z < gz + 5 && Math.abs(u.pos.x - T_GATE.x) < 6)) { u._gsM = null; return null; }
  const t = army.time || 0, m = u._gsM || (u._gsM = { x: u.pos.x, z: u.pos.z, t, out: 0 });
  if (inside) {
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; return null; }
    if (t - m.t > 6) {
      const dx = T_GATE.x - u.pos.x, dz = gz - 3 - u.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 1.5);
      if (army.world?.walkable?.(u.pos.x + dx / d * step, u.pos.z + dz / d * step) !== false) { u.pos.x += dx / d * step; u.pos.z += dz / d * step; }
      m.x = u.pos.x; m.z = u.pos.z; m.t = t;
    }
    return null;
  }
  if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; }
  else if (t - m.t > 6) {
    // 二度目の流し（(-4,-40) で同じく二十秒）：行き先を替えるだけでは柱ぎわから出られなかったので、空堀の縁と同じく土橋の真ん中へ一歩分送り出す
    const dx = T_GATE.x - u.pos.x, dz = gz + 7 - u.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 2);
    u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = t; m.out = t + 4;
  }
  if (t >= m.out) return null;
  const q = u._gsQ || (u._gsQ = { x: 0, z: 0 });
  q.x = T_GATE.x; q.z = gz + 7;
  return q;
}
// 11/15 K337（act bot 二回とも・再攻撃の二段目の信長の手）：門を出た後列が、列の道の真ん中の筋（門の口 x0）へ横に引き戻され、
//   出て来る兵の人垣に阻まれて門外の柱ぎわ（x3〜5・z-41）で二十秒止まった。門を出た者は、筋へ戻さず門外の土橋の先へ進ませる。
function gateOutward(u, want) {
  const g = u.group, gz = T_GATE.z;
  if (!g || g.order !== 'path' || u.isPlayer || u.fleeing || u.target) return null;
  if (!(u.pos.z > gz + 0.3 && u.pos.z < gz + 7 && Math.abs(u.pos.x - T_GATE.x) < 8)) return null;
  if (Math.abs(want.z - u.pos.z) > 1.5 || Math.abs(want.x - u.pos.x) < 1.5) return null;   // 横へ戻す行き先だけ
  // 列の道がこの先 門の外（南の土橋・出口）を通る時だけ
  const P = g.path; let ahead = false;
  if (P) for (let i = Math.max(0, g.pathIdx || 0); i < P.length; i++) if (P[i][1] > u.pos.z + 4) { ahead = true; break; }
  if (!ahead) return null;
  const q = u._gateOut || (u._gateOut = { x: 0, z: 0 });
  q.x = T_GATE.x + Math.sign(u.pos.x - T_GATE.x) * 1.5; q.z = gz + 8;
  return q;
}
// 11/16 K337（act bot：羽柴秀吉が砦の南東の空堀の底 (19,-41)・蜂屋頼隆が土橋の西の縁で二十秒）：
//   砦の外の空堀（castles/tennoji.js の karabori）の底にいる兵は、斜めに這い上がらず、堀の外の縁へ真っ直ぐ上がる。
//   それでも八秒動けない時は、外の縁へ一歩分だけ送り出す（底に残さない）。
const MOAT_LINES = [[[4, -37], [15, -37], [28, -49], [28, -81], [18, -96], [-18, -96], [-27, -85]], [[-27, -45], [-15, -37], [-4, -37]]];
function moatLip(x, z) {
  let best = null, bd = 1e9;
  for (const L of MOAT_LINES) for (let i = 0; i + 1 < L.length; i++) {
    const [ax, az] = L[i], [bx, bz] = L[i + 1], dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < bd) { bd = d; best = [px, pz]; }
  }
  if (!best || bd > 3.2) return null;
  // 外へ向く向き（砦の中心から堀の線の点へ）
  const ox = best[0] - FORT.x, oz = best[1] - FORT.z, ol = Math.hypot(ox, oz) || 1;
  return { x: best[0] + ox / ol * 4, z: best[1] + oz / ol * 4 };
}
function moatOut(army, u, want) {
  if (u.isPlayer || u.fleeing) return null;
  const horiAt = army.world?.def?.horiAt;
  if (!horiAt || !horiAt(u.pos.x, u.pos.z)) { u._moatT = 0; return null; }
  // 11/19 16:10 UTC クラウド k365-cloud-15（act bot 323秒・打って出：馬上の鈴木孫一が東の空堀の曲がり角 (28,-90) で、堀の中の行き先 (27,-55) を持ったまま二十秒）：
  //   今いる所も行き先も堀の中だと縁へ出す助けが働かなかった。堀の底どうしでも八秒動けなければ、行き先の方へ一歩分だけ送り出す（角に掛かったまま残さない）
  if (horiAt(want.x, want.z)) {
    const t = army.time || 0, m = u._moatM || (u._moatM = { x: u.pos.x, z: u.pos.z, t });
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; }
    else if (t - m.t > 8) {
      const dx = want.x - u.pos.x, dz = want.z - u.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 2.5);
      u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = t;
    }
    return null;
  }
  // 門の前の土橋の真上は堀ではない
  if (Math.abs(u.pos.x - T_GATE.x) < 4 && u.pos.z > T_GATE.z) return null;
  const lip = moatLip(u.pos.x, u.pos.z);
  if (!lip) return null;
  // 行き先が砦の内なら外の縁でなく土橋へ
  if (inPoly(SOTO_POLY, want.x, want.z)) { lip.x = T_GATE.x + Math.sign(u.pos.x - T_GATE.x) * 1.2; lip.z = T_GATE.z + 6; }
  const t = army.time || 0, m = u._moatM || (u._moatM = { x: u.pos.x, z: u.pos.z, t });
  if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; }
  else if (t - m.t > 8) {
    // 八秒動けない：縁へ一歩分だけ送り出す
    const dx = lip.x - u.pos.x, dz = lip.z - u.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 2.5);
    u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = t;
  }
  const q = u._moatQ || (u._moatQ = { x: 0, z: 0 });
  q.x = lip.x; q.z = lip.z;
  return q;
}
// 11/16 K337（act bot 三回：打って出た兵が門の両脇、塀と空堀の間の細い土手 (x±4〜17・z-40) へ押し出され、
//   堀（深さ二・八メートル）に阻まれて二十秒止まった。滝川・氏家・稲葉ら）：土手にいる者は、まず土橋の真ん中へ戻してから行き先へ。
function bermBack(army, u, want) {
  if (u.isPlayer || u.fleeing) return null;
  const x = u.pos.x, z = u.pos.z;
  // 土手の上で目の前の敵と斬り合っている者は引き離さない
  const t = u.target;
  if (t && t.pos && Math.hypot(t.pos.x - x, t.pos.z - z) < 5) return null;
  // 11/18 クラウド 天王寺の持ち主（act bot 三回：組の一人が門の西の塀の角の外 (-14,-43) で、打って出から城戸口まで百七十秒動かない）：
  //   塀の角の外（南の塀の端より外・斜めの塀と空堀の間の細い土手）にいる組や列の者は、角を回って土手の上の門の際へ戻す。
  //   その場で本人の方へ小刻みに歩くと、砦の塀へ向かい続けて止まる
  const g = u.group, ax = Math.abs(x);
  const P = army.playerUnit;
  // 11/28 11:50 UTC クラウド 天王寺砦の一時間の持ち主（act bot 09:54・345秒 chase：再攻撃の一段目の佐久間信盛が、東の塀〈x22〉と空堀〈x25〜31〉の間の
  //   細い土手 (24,-53) で、城戸口への道を持ったまま二十秒立つ★）：東西の長い土手（z-49〜-82）にいる織田方の列・攻めの組・本人の組の者は、
  //   土手に沿って南東・南西の斜めの土手 (±18,-46.5) へ戻し、そこから上の手で門の際・土橋へ出す（斬り合っている者・本人には触れない）
  // 追撃で西の北角 (-22,-84) に残った後備えも、堀を横切る持ち場へ直進せず土手を南へ戻る。
  if (g && g.team === 0 && (g.isPlayerSquad || g.order === 'path' || g.order === 'attack' || t) && z <= -49 && z > -88 &&
      ax > 21 && ax < 25.3 && !inPoly(SOTO_POLY, x, z) && !(want.x * x > 0 && Math.abs(want.x) > 21 && Math.abs(want.x) < 25.3 && want.z <= -49 && want.z > -88)) {
    const q = u._bermBack || (u._bermBack = { x: 0, z: 0 });
    q.x = Math.sign(x) * 18; q.z = -46.5;
    const now = army.time || 0, m = u._bermL || (u._bermL = { x, z, t: now });
    if (Math.hypot(x - m.x, z - m.z) > 1) { m.x = x; m.z = z; m.t = now; }
    else if (now - m.t > 8) {
      const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 1.5);
      u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = now;
    }
    return q;
  }
  // 11/19 06:45 UTC クラウド 天王寺の持ち主（act bot 三回に一回：滝川一益が門の西の塀の角の外 (-15,-43) で、
  //   堀の向こう (32,-25) の相手へ向かって二十秒止まる）：五歩より遠い相手を持つ織田方の刀槍の者（攻めの組・列）も角を回して土橋へ戻す。
  //   五歩内の相手と斬り合う者は上の行で外してある。八秒動けない時は土手に沿って一歩分だけ送り出す
  if (g && (g.isPlayerSquad ? P && Math.hypot(P.pos.x - x, P.pos.z - z) > 10 : g.order === 'path' || g.team === 0 && u.type !== 'gun' && u.type !== 'bow' && (g.order === 'attack' || t)) && z > -49 && z <= T_GATE.z + 0.5 &&
      ax > 12.2 && ax <= 21 && !inPoly(SOTO_POLY, x, z) && !(want.x * x > 0 && Math.abs(want.x) > 12.2 && want.z > -49 && want.z <= T_GATE.z + 0.5)) {
    const q = u._bermBack || (u._bermBack = { x: 0, z: 0 });
    if (ax > 13.8 || z < T_GATE.z - 0.5) { q.x = Math.sign(x) * 13.6; q.z = -41.4; } else { q.x = Math.sign(x) * 3.2; q.z = -40.8; }
    const now = army.time || 0, m = u._bermC || (u._bermC = { x, z, t: now });
    if (Math.hypot(x - m.x, z - m.z) > 1) { m.x = x; m.z = z; m.t = now; }
    else if (now - m.t > 8) {
      const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 1.5);
      u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = now;
    }
    return q;
  }
  if (!(z > T_GATE.z + 0.5 && z < -38 && Math.abs(x) >= 3.5 && Math.abs(x) <= 17)) return null;
  // 同じ土手の上の近い行き先（門の脇の持ち場）はそのまま
  const far = g?.isPlayerSquad && P && Math.hypot(P.pos.x - x, P.pos.z - z) > 10;   // 組頭（本人）が遠い組の者は、土手の近い行き先に留めない
  if (!far && want.z > T_GATE.z && want.z < -38 && Math.sign(want.x) === Math.sign(x) && Math.abs(want.x) >= 3 && Math.hypot(want.x - x, want.z - z) < 4) return null;
  const q = u._bermBack || (u._bermBack = { x: 0, z: 0 });
  // 土手の上では堀の縁（z-39.75）に掛からないよう、まず土手に沿って土橋の際まで寄り、それから土橋へ出る
  if (Math.abs(x) > 4.2) { q.x = Math.sign(x) * 3.2; q.z = -40.8; }
  else { q.x = Math.sign(x) * 1.2; q.z = -37; }
  // 門の柱と堀の間（幅一メートル余り）で馬上の将が八秒動けない時は、土橋の上へ一歩分だけ送り出す
  const now = army.time || 0, m = u._bermM || (u._bermM = { x, z, t: now });
  if (Math.hypot(x - m.x, z - m.z) > 1) { m.x = x; m.z = z; m.t = now; }
  else if (now - m.t > 8) {
    const tx = Math.sign(x) * 1.2, tz = -37.5, dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, 2.5);
    u.pos.x += dx / d * step; u.pos.z += dz / d * step; m.x = u.pos.x; m.z = u.pos.z; m.t = now;
  }
  return q;
}
// 11/16 K337（act bot：再攻撃の一段目・砦の守備勢の侍が門の西の塀ぎわ (-14,-43) で二十秒）：打って出る列の道は砦の中の持ち場から始まる。
//   もう門の外にいる兵まで砦の中の点へ引き戻すと、塀の角に擦れて止まる。門の外にいる者は、列の道のうち門の外の次の点へ先に出す。
// 11/16 K337（act bot：羽柴秀吉が門外 (9,-40) から東の道 (45,-77) へ斜めに向かい、砦の南東の角に擦れて二十秒）：
//   門の南にいる兵が砦の向こう（北・東の野）へ向かう時は、本人の案内（sortieWaypoint）と同じく南の出口から東の角を回す。
const aroundQ = new WeakMap();
function crossesFort(a, b) {
  for (let k = 1; k < 8; k++) {
    const x = a.x + (b.x - a.x) * k / 8, z = a.z + (b.z - a.z) * k / 8;
    if (Math.abs(x) < 24 && z < -43 && z > -92) return true;
  }
  return false;
}
function aroundFort(u, want) {
  const g = u.group;
  // 西の堀の外にいる攻め手は、塀の向こうの敵へ直進せず南の土橋へ回る。
  if (g && g.team === 0 && g.order === 'attack' && !u.isPlayer && !u.fleeing &&
      u.pos.x < -25 && u.pos.x > -40 && u.pos.z < -30 && u.pos.z > -90 &&
      (inPoly(SOTO_POLY, want.x, want.z) || sotoEdgeDist(want.x, want.z) < 3) &&
      (!u.target || u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 5)) {
    let q = aroundQ.get(u); if (!q) aroundQ.set(u, q = { x: 0, z: 0 });
    q.x = -35; q.z = -25;
    return q;
  }
  if (!g || !(g.order === 'path' || g.isPlayerSquad) || u.isPlayer || u.fleeing || (u.target && !u.target.fleeing)) return null;
  // 西の堀の外から東の列へは、南の堀端を回る。退く敵を追って塀へ直進させない。
  if (g.team === 0 && u.pos.x < -25 && u.pos.x > -40 && u.pos.z < -30 && u.pos.z > -85 && want.x > 25) {
    let q = aroundQ.get(u); if (!q) aroundQ.set(u, q = { x: 0, z: 0 });
    q.x = -35; q.z = -25;
    return q;
  }
  if (u.pos.z < T_GATE.z + 1 || u.pos.x >= 34 || Math.abs(u.pos.x) > 40 || want.z > -46 || want.x < -22) return null;
  if (inPoly(SOTO_POLY, want.x, want.z) || !crossesFort(u.pos, want)) return null;
  let q = aroundQ.get(u); if (!q) aroundQ.set(u, q = { x: 0, z: 0 });
  if (u.pos.z < SORTIE_EXIT.z - 2) { q.x = Math.max(-6, Math.min(6, u.pos.x)); q.z = SORTIE_EXIT.z; }
  else { q.x = SORTIE_TURN.x; q.z = SORTIE_TURN.z; }
  return q;
}
function outsideAhead(u, want) {
  const g = u.group;
  if (!g || g.order !== 'path' || u.isPlayer || u.fleeing || u.target || !g.path) return aroundFort(u, want);
  // 西の堀の外に遅れた列も、砦を横切らず南側へ回る道を使う。
  if (u.pos.z < T_GATE.z - 2 || inPoly(SOTO_POLY, u.pos.x, u.pos.z)) return aroundFort(u, want);
  if (!inPoly(SOTO_POLY, want.x, want.z)) return aroundFort(u, want);
  const P = g.path;
  for (let i = Math.max(0, g.pathIdx || 0); i < P.length; i++) {
    if (P[i][1] <= T_GATE.z + 4 || inPoly(SOTO_POLY, P[i][0], P[i][1])) continue;
    const q = u._outAhead || (u._outAhead = { x: 0, z: 0 });
    q.x = P[i][0] + ((u.slot || 0) % 5 - 2) * 1.2; q.z = P[i][1];
    return q;
  }
  return null;
}
// 南門の口（幅6m）の脇の柱ぎわから斜めに抜けようとすると、柱に擦れて止まる（act bot 11/11：信長・滝川らが門の内の東の柱ぎわ x2.5 で二十秒以上）。
// 門を挟んで内と外を行き来する時は、口の真ん中の筋へ寄ってから通す。入れ物は兵ごとに使い回す。
function gateFunnel(u, R) {
  const gx = T_GATE.x, gz = T_GATE.z, ox = u.pos.x - gx;
  if (Math.abs(ox) < 0.7 || Math.abs(ox) > 5) return R;
  const inner = u.pos.z < gz - 0.3 && u.pos.z > gz - 6, outer = u.pos.z > gz + 0.3 && u.pos.z < gz + 6;
  if (!(inner && R.z > gz + 0.3 || outer && R.z < gz - 0.3)) return R;
  const q = u._gateFunnel || (u._gateFunnel = { x: 0, z: 0 });
  q.x = gx; q.z = inner ? Math.min(gz - 2.2, u.pos.z) : Math.max(gz + 2.2, u.pos.z);
  return q;
}
// 砦の南から北の敵へ向かう時は、味方の列と同じく堀の外（東か西の角）を回る。砦の柵を横切らない。
function botAround(u, x, z) {
  if (u.pos.z > FORT.z + 12 && z < FORT.z - 4 && Math.abs(u.pos.x - FORT.x) < 34) {
    const sx = x >= FORT.x ? 1 : -1;
    return [FORT.x + sx * SORTIE_TURN.x, SORTIE_EXIT.z];
  }
  return [x, z];
}
function botWalk(p, inp, x, z, r, goTo) {
  const want = p.u._fortGoal || (p.u._fortGoal = { x, z });
  want.x = x; want.z = z;
  // 北の長い道では砦の曲がり角を探さない。行き先の入れ物も使い回す。
  const R = fortMoveWay(p.rt.army, p.u, want);
  // 11/21 22:55 クラウド 天王寺砦の持ち主（K582・信長で出陣の act bot 108秒 ★★：門の外の口 (-4,-40) で門の真ん中 (0,-40) へ寄れず、
  //   入城する列に挟まれて四十秒立った）：門の外の口で五秒動けない時は、土橋の真ん中（門の六歩外）へ三秒下がってから入り直す
  const u = p.u, gz = T_GATE.z, t = p.rt.t;
  if (u.pos.z > gz && u.pos.z < gz + 6 && Math.abs(u.pos.x - T_GATE.x) < 6 && R.z < u.pos.z) {
    const m = u._botGateM || (u._botGateM = { x: u.pos.x, z: u.pos.z, t, back: 0 });
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { m.x = u.pos.x; m.z = u.pos.z; m.t = t; }
    else if (t - m.t > 5) { m.back = t + 3; m.t = t; }
    if (m.back > t) { goTo(p, inp, T_GATE.x, gz + 6, 0.8, true); return; }
  } else u._botGateM = null;
  // 同じ入れ物で曲がり角をもう一度探し、元の行き先を上書きしない。
  goTo(p, inp, R.x, R.z, R.x === x && R.z === z ? r : 0.6, true);
}
// 道順を保ったまま、打ち込む相手へ構える。
function botFaceWalking(p, inp, e) {
  const walkYaw = p.yaw, walking = inp.k.has('KeyW');
  p.yaw = Math.atan2(e.pos.x - p.u.pos.x, e.pos.z - p.u.pos.z);
  if (p.lock && p.lock !== e) inp.e.add('KeyQ');
  if (!walking) return;
  inp.k.delete('KeyW');
  const da = walkYaw - p.yaw;
  if (Math.abs(Math.cos(da)) > 0.3) inp.k.add(Math.cos(da) > 0 ? 'KeyW' : 'KeyS');
  if (Math.abs(Math.sin(da)) > 0.3) inp.k.add(Math.sin(da) > 0 ? 'KeyA' : 'KeyD');
}

// 素直な遊び手：囲みの兵と戦い、砦の門に入り、打って出て本願寺勢と戦う
// 人ごとの突進で、門を通る道順と深手の退避を上書きしない。
tennoji.botOrders = true;
// 共通の直線退避では柵に詰まる。危険時も砦の門と兵舎を回る。
tennoji.botDefendsFort = true;
// 矢玉の避け足も、櫓の柱・兵舎・切岸を越える向きには出さない。
tennoji.botCoverBlocked = (b, a, q) => !botRoadClear(b, a, q);
// 12/12 09:10 UTC クラウド 天王寺砦の一時間の持ち主（07:20 の残り：終の逆寄せの三波目が本人の 90〜140m に立ったまま寄って来ない回）：
//   出所（k780WavePlace の ±55m）は見える所を避ける湧かせ方で遠くへずらされる事があり、寄せる先（anchor）が出所のままだと aggro 30・seek 80 の外で立ち止まった。
//   河田・今福と同じく、三秒ごとに波の寄せる先を本人の辺りへ（数・強さ・出所は同じ）。?k1212tw=0 で前
const K1212TW_OFF = typeof location !== 'undefined' && /[?&]k1212tw=0(&|$)/.test(location.search);
// 12/19 12:40 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1216 の3本：終の逆寄せ八波・二十五人ずつの波ごとの本人の討ち取りが三本とも全波で0、
//   波は十五〜三十秒で二十五→六〜十人に減り、本人の三十〜六十m 先で城戸口の味方の組に討ち尽くされていた＝1216-3 の「斬り合う相手が少なくて退屈」★の根）：
//   新手の兵は味方からの傷を三割五分に和らげる（破れ口の門徒と同じ口・数・強さ・本人の刃は同じ）。?k1219wt=0 で前
const K1226PK_OFF = typeof location !== 'undefined' && /[?&]k1226pk=0(&|$)/.test(location.search);
const K1227TH_OFF = typeof location !== 'undefined' && /[?&]k1227th=0(&|$)/.test(location.search);
const K1226HI_OFF = typeof location !== 'undefined' && /[?&]k1226hi=0(&|$)/.test(location.search);
const K1219WT_OFF = typeof location !== 'undefined' && /[?&]k1219wt=0(&|$)/.test(location.search);
tennoji.k780WaveTick = (rt, W, dt) => {
  // 12/23 22:50 UTC 照らし：波の終わりの訳（頭討＝侍大将が倒れた・崩＝組が崩れた）を逆寄せの足跡に一度だけ書く（描く物・数・強さは変えない）
  if (!W.tnWhy && (W.leadDown || W.g.routed)) { W.tnWhy = 1; const P = rt.player?.u?.pos, L = W.lead; (rt._k780j?.log || []).push(`${rt.t | 0}:${W.leadDown ? '頭討' : '崩'}${L && P ? Math.round(Math.hypot(L.pos.x - P.x, L.pos.z - P.z)) + 'm' : ''}/${W.g.count || 0}`); }
  // 12/23 01:40 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0132：終の逆寄せ六波とも本人の討0。波は本人の六〜三十m に着くが
  //   十五〜三十秒で十九→四・五人へ城戸口の味方の刃に減らされる）：越前（b_echizen.js 12/20）と同じく、味方からの傷を三割五分→一割二分に、
  //   本人へ当たる刃は六割に、本人の八m 内で狙いの無い波の兵は本人へ掛かる者が三人に満たない間は本人へ（数・出所・寄せは同じ・?k1223tw=0 で前）
  if (!K1219WT_OFF && W.tnHard !== W.g) { W.tnHard = W.g; for (const v of W.g.units) if (v.takeNonPlayer == null || v.takeNonPlayer === 0.35) v.takeNonPlayer = K1223TW_OFF ? 0.35 : 0.12; if (!K1223TW_OFF && !rt.G?.lord) W.g.dmgMultPlayer = Math.min(W.g.dmgMultPlayer ?? (W.g.dmgMult ?? 1), (W.g.dmgMult ?? 1) * 0.6); }
  // 12/23 03:55 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0340：逆寄せ五波目の途中 626秒に命が二割を切り『退』で締め＝十二分〈720秒〉に届かず、
  //   波ごとの本人の討ちも0〜4。命は逆寄せの始めに七割へ戻すだけで、波を重ねるたびに削られ続けた）：二波目からも、新手が来る前に息を整える＝命を六割まで戻す
  //   （数・強さ・出所・刻は同じ・?k1223br=0 で前）
  // 12/23 09:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0850・0857：652秒・659秒で命が二割を切り『退』＝十二分〈720秒〉に届かない。
  //   四波目が本人の十〜二十m に居座り、息を整える隙も無かった）：十二分までは組頭が退かせない＝逆寄せの間の命の下限を二割六分に（十二分の後は前の通り二割で『退』）。?k1223ik=0 で前
//   → 波の間（gap）も効くよう、下限は毎コマ回る口 k780HoldTick（この下）に置く
  if (!K1223BR_OFF && W.tnBreath !== W.g) { W.tnBreath = W.g; const me = rt.player?.u; if (me?.alive && me.hp < me.maxHp * 0.6) { me.hp = me.maxHp * 0.6; if (me.wounds) me.wounds.bleed = 0; } }
  // 12/23 16:20 UTC クラウド 天王寺砦の持ち主（15:50 の照らしの続き・act bot --mobile 描かず 1605 の足跡 二秒ごと）：前の波は着いて九十秒・出て百四十五秒で
  //   「済んだ」とされ、生き残り（八〜十九人）を残したまま次の新手が出ていた＝594〜694秒、本人の二十五m 内に四波 四十〜四十五人が重なり、本人は命の下限（二割六分）に
  //   貼り付いて百秒 討0（下がるばかり）。前の波の生き残りが本人の四十五m 内に八人以上いる間は、次の新手を出所（本人の九十m 外の見えない陣）で待たせる
  //   （多くて六十秒・待つ間は波の刻を数えない・数・強さ・出所は同じ・?k1223hq=0 で前）
  if (!K1223HQ_OFF) {
    const L = rt._tnWaves || (rt._tnWaves = []);
    if (!L.includes(W.g)) { L.push(W.g); W.tnHq = L.length > 1; W.tnHq0 = rt.t; }
    if (W.tnHq) {
      const P0 = rt.player?.u?.pos; let old = 0;
      if (P0) for (const g of L) if (g !== W.g && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing && !u.downed && (K1226HI_OFF || !u.surrender && !u.noTarget) && Math.abs(u.pos.x - P0.x) < 45 && Math.abs(u.pos.z - P0.z) < 45 && Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) < 45) old++;
      const near = P0 && W.g.count && W.g.center ? (() => { const c = W.g.center(); return Math.hypot(c.x - P0.x, c.z - P0.z) < 55; })() : false;
      // 12/26 19:00 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1840 の逆寄せ五波目：前の波の残り八人余りが本人の四十五m 内と数えられ、
      //   新手は出所（六十六m）で六十秒待ったが、本人は誰とも斬り合えず六十秒止まったまま討0〈止14→74〉。前の 1023 も同じ型〈止32〉。
      //   残りは降参（片膝・討てない印）や塀の向こうの者で、本人の相手になっていなかった）：降参・討てない者は残りに数えず、
      //   本人が十秒より長く止まっている間は待たせない（数・強さ・出所は同じ・?k1226hi=0 で前）
      // 12/26 21:00 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 2040 の 604〜720秒：了着 二つ・止15〜33。足跡＝前の波の残り三十八〜六十七人が
      //   本人の一〜四m を囲み、十三〜三十五人が本人を狙い、息が0〜16 のまま刃が出ず止まっていた＝止まりは「相手が居ない」でなく「囲まれ過ぎ」）：
      //   十秒止まりで待たせない口は、本人を狙う残りが八m 内に三人に満たない時だけ（?k1226pk=0 で前）。新手を放つ時に本人の四十五m 内の残りが
      //   十六人以上なら、前の波の組は退いて新手と入れ替わる（逃げ足で歩いて去る・消さない・数・強さ・出所は同じ・?k1226pk=0 で前）
      //   続き（2057-2 の 655〜715秒：残り三十人・本人を狙う二十三人に囲まれ息0 のまま六十秒待った）：十秒止まりで残りが十六人以上なら待たずに入れ替える
      let eng = 0;
      if (!K1226PK_OFF && P0) for (const g of L) if (g !== W.g && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing && !u.downed && u.target === rt.player.u && Math.abs(u.pos.x - P0.x) < 8 && Math.abs(u.pos.z - P0.z) < 8) eng++;
      // 12/27 天王寺砦の持ち主（act bot --mobile 描かず 0141 の五波目：残り8〜15人に本人が3人以上狙われる形は十秒止まりの口から外れ、
      //   新手が出所で六十秒 hold のまま本人は九十秒止まった）：二十秒超えて止まれば囲まれていても待たず、残りが8人以上なら入れ替える。docs/specs/tennoji_7ha_1227.md。?k1227th=0 で前
      const stuck = !K1227TH_OFF && (rt.player?.idleIn || 0) > 20;
      if (old >= 8 && !near && !stuck && rt.t - W.tnHq0 < 60 && (K1226HI_OFF || (rt.player?.idleIn || 0) <= 10 || (eng >= 3 && old < 16))) {
        if (W.g.order !== 'hold') { W.g.order = 'hold'; W.g.stay = true; W.g.dest = null; W.g.path = null; const c = W.g.count && W.g.center ? W.g.center() : null; if (c) W.g.anchor = { x: c.x, z: c.z }; }
        W.t0 = rt.t; W.arr = null; W.tnT = 0;
        // 12/24 20:20 UTC クラウド 天王寺砦の持ち主（波の足跡 _tn_wave_probe：三波目〈699秒〉が出所 百三十八m で待つ間に、本人が前の波の残りを五人討ち、
        //   その討ちが『この波の本人の討ち（W.k0 から）』に数えられ、波は一度も寄せずに済んだとされ次の新手へ移った＝待った波は来ずに百二十m の外へ溜まり、ow24 で退かされていた）：
        //   待つ間は波の討ちの数え始めを今に合わせる（前の波の残りを討っても、待つ波を済ませない・数・強さ・出所は同じ・?k1224hk=0 で前）
        if (!K1224HK_OFF) W.k0 = rt.stats?.kills || 0;
        return;
      }
      W.tnHq = false;
      if (!K1226PK_OFF && (old >= 16 || stuck && old >= 8)) { let n = 0; for (const g of L) if (g !== W.g && !g.routed && g.count > 0) { g.routed = true; g.focus = null; g.order = 'flee'; g.noRout = false; rt.army.routStep?.(g, 0); n++; } if (n) (rt._k780j?.log || []).push(`${rt.t | 0}:替${old}/${n}`); }
      if (!K1224HK_OFF) W.k0 = rt.stats?.kills || 0;
      if (W.g.order === 'hold') { W.g.order = 'attack'; W.g.stay = false; }
      (rt._k780j?.log || []).push(`${rt.t | 0}:待${Math.round(rt.t - W.tnHq0)}`);
    }
  }
  if (K1212TW_OFF) return;
  W.tnT = (W.tnT || 0) - dt;
  if (W.tnT > 0) return;
  W.tnT = 3;
  const p = rt.player?.u?.pos;
  if (p && !W.g.routed && W.g.order === 'attack') W.g.anchor = { x: p.x, z: p.z };
  // 12/23 08:25 UTC クラウド 天王寺砦の持ち主（04:12 の【未】波の兵が七十七〜八十九m に立ち二十五秒ほど止まってから寄る）：
  //   新手は共通の湧きの関所（spawn_hide.js）で陣・端へ移され、出た時の出所へ『move』で歩く。歩きの間は上の寄せる先の付け替えが効かず、
  //   本人が動いた後は出所に着いて（本人の七十m 外）止まり、九十〜百八十秒の刻限まで立っていた→歩きの行き先も三秒ごとに本人の辺りへ（本人の七十m 内で元の寄せに戻る・数・強さ・出所は同じ・?k1223wk=0 で前）
  if (!K1223WK_OFF && p && !W.g.routed && W.g._hideWalk && W.g.order === 'move') { W.g._hideWalk.to = { x: p.x, z: p.z }; W.g.dest = { x: p.x, z: p.z }; W.g.path = null; }
  // 12/23 09:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0850：652秒で『退』＝十二分〈720秒〉に届かず。四波目の新手が出所から七十五秒歩く間も
  //   命は戻らず、前の波の残りに削られたまま着いた所で二割を切った）：十二分までは、本人の十二m 内に敵の居ない間だけ息を整える＝三秒ごとに命を二分戻す（六割まで。
  //   斬り合いの最中は戻さない・数・強さ・出所は同じ・?k1223ik=0 で前）
  if (!K1223IK_OFF && (rt.t || 0) < 720) {
    const mu = rt.player?.u;
    if (mu?.alive && !rt.G?.lord && mu.hp < mu.maxHp * 0.6) {
      let close = false;
      for (const v of rt.army?.units || []) if (v.alive && !v.fleeing && !v.isStruct && !v.civ && v.team !== mu.team && Math.abs(v.pos.x - mu.pos.x) < 12 && Math.abs(v.pos.z - mu.pos.z) < 12 && Math.hypot(v.pos.x - mu.pos.x, v.pos.z - mu.pos.z) < 12) { close = true; break; }
      if (!close) mu.hp = Math.min(mu.maxHp * 0.6, mu.hp + mu.maxHp * 0.02);
    }
  }
  const me = rt.player?.u;
  if (K1223TW_OFF || !p || !me?.alive || rt.G?.lord || W.g.routed) return;
  // 12/23 14:30 UTC クラウド 天王寺砦の持ち主（13:25 の照らし：波は道中の三・五m 内の味方に先に掛かり本人の二十〜四十m に留まる・組ごとの focusMeFirst では本人を狙う兵が九〜十七人に増え囲まれる）：
  //   本人の三十m 内の波の兵のうち近い三人だけに u.meFirst（手前の味方を構わず本人へ）、四人目からは外し、本人を狙った四人目より後ろの狙いも解く（数・強さ・出所は同じ・?k1223f3=0 で前）
  if (!K1223F3_OFF) {
    const cand = [];
    for (const u of W.g.units) { u.meFirst = false; if (u.alive && !u.fleeing && !u.downed) { const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < 50) cand.push([d, u]); } }
    cand.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < cand.length; i++) { const u = cand[i][1]; if (i < 3) u.meFirst = true; else if (u.target === me) { u.target = null; u.aiT = 0; } }
    W.g.focusMeRange = Math.max(W.g.focusMeRange || 8, 50);
  }
  let onMe = 0; for (const u of W.g.units) if (u.alive && !u.fleeing && !u.downed && u.target === me) onMe++;
  for (const u of W.g.units) {
    if (onMe >= 3) break;
    if (!u.alive || u.target || u.fleeing || u.downed || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 8) continue;
    u.target = me; u.aiT = 0.6; onMe++;
  }
  // 12/23 14:50 UTC クラウド 天王寺砦の持ち主（act bot 1438 ★★「行き先があるのに20秒動かない兵」600秒：取って返す新手の足軽が本人の二十一m・寄せる先の十二m で隊速0.8 のまま立つ。
  //   寄せる的が外れた後の波は『attack』の持ち場（本人を要にした陣の後ろの段）に立ち、十四m より遠い敵へ出ない＝波が本人の十〜四十m に留まる根の一つ）：
  //   本人の三十m 内に着いた波の手すきの兵は、二十五m 内の一番近い敵（本人か味方）へ自分で掛かる（数・強さ・出所は同じ・?k1223sk=0 で前）
  if (!K1223SK_OFF && rt.army.nearestEnemy) for (const u of W.g.units) {
    if (!u.alive || u.target || u.fleeing || u.downed || u.type === 'gun' || u.type === 'bow' || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 30) continue;
    const e = rt.army.nearestEnemy(u, 25); if (e) { u.target = e; u.aiT = 1.5; }
  }
  // 12/23 23:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 2240 の 491秒「敵を前に20秒止まった」：『再攻撃の二段目・信長の手』十八人が
  //   城戸口 (14,-424) の持ち場で『hold』のまま、二十五m 内に寄せた新手が居ても誰も槍を向けず二十秒立っていた）：逆寄せの間、
  //   持ち場に立つ味方の手すきの兵は（本人から遠い『再攻撃の二段目』(30,-373) の『持ち場へ歩けず』も）、二十m 内の新手の兵へ自分で掛かる（新手への味方の傷は一割二分のまま＝本人の相手は残る・数・強さ・持ち場は同じ・?k1223ah=0 で前）
  if (!K1223AH_OFF && rt.army.nearestEnemy) for (const g of rt.army.groups) {
    if (!g || g.team !== me.team || g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
    for (const u of g.units) {
      if (!u.alive || u.target || u.fleeing || u.downed || u.isPlayer || u.type === 'gun' || u.type === 'bow') continue;
      const e = rt.army.nearestEnemy(u, 20, (o) => o.group === W.g); if (e) { u.target = e; u.aiT = 1.5; }
    }
    // 12/24 00:30 UTC クラウド 天王寺砦の持ち主（23:25 の未の続き：新手でない敵＝前の波の残り・城戸口の殿 を前にした『hold』の二十秒の止まり 1〜4回）：
    //   組の誰も槍を向けていない時だけ、手すきの兵は二十五m 内の逃げない・狙える敵の全部へ掛かる（?k1224ah=0 で前）
    if (K1224AH_OFF || (rt.t || 0) < (g._ah24 || 0) || g.units.some((u) => u.alive && (u.target || u.atk))) continue;
    g._ah24 = (rt.t || 0) + 0.5;   // 半秒おき（重さを増やさない）
    for (const u of g.units) {
      if (!u.alive || u.target || u.fleeing || u.downed || u.isPlayer || u.type === 'gun' || u.type === 'bow') continue;
      const e = rt.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget); if (e) { u.target = e; u.aiT = 1.5; }
    }
    // 12/24 01:15 UTC クラウド 天王寺砦の持ち主（00:18 の未の続き：再攻撃の二段目 (32,-400) の遠くで考えを省かれた兵は、army_quality.js が
    //   毎回 u.target を外すので上の掛かりが効かず、持ち場で待ったままだった。省かれた兵の斬り合いは組の囲みが五m 内に触れた時だけ起きる）：
    //   組の全員が考えを省かれ、二十五m 内に逃げない敵が居る時は、持ち場（anchor）をその敵の三m 手前へ寄せる（元の持ち場から四十m まで・
    //   敵が居なくなれば元へ戻す・省かれた兵同士の押し合いで討ち合う・数・強さは同じ・?k1224aq=0 で前）
    if (K1224AQ_OFF || !g.anchor) continue;
    const live = g.units.filter((u) => u.alive && !u.downed);
    if (!live.length || !live.every((u) => u.qualityAbstract)) {
      if (g._aqHome && !live.some((u) => u.target)) { g.anchor = g._aqHome; g._aqHome = null; }
      continue;
    }
    const c = g.center ? g.center() : live[0].pos;
    const e = rt.army.nearestEnemy(live[0], 25, (o) => !o.fleeing && !o.noTarget && o.team !== g.team);
    const home = g._aqHome || g.anchor;   // 持ち場の入れ物は他と分け合う事があるので書き換えず、新しい入れ物に替える
    if (e && Math.hypot(e.pos.x - home.x, e.pos.z - home.z) < 40) {
      const dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
      g._aqHome = home; g.anchor = { x: e.pos.x - dx / d * 3, z: e.pos.z - dz / d * 3 };
    } else if (g._aqHome) { g.anchor = home; g._aqHome = null; }
  }
};
const K1224HK_OFF = typeof location !== 'undefined' && /[?&]k1224hk=0(&|$)/.test(location.search);
const K1224BL_OFF = typeof location !== 'undefined' && /[?&]k1224bl=0(&|$)/.test(location.search);
const K1224AQ_OFF = typeof location !== 'undefined' && /[?&]k1224aq=0(&|$)/.test(location.search);
// 12/24 00:45 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0025-2 の 748秒 ★★「行き先があるのに20秒動かない兵」：前の波の『取って返す新手』の残り
//   （頭を討たれず時切れで次の波へ移った組）が本人の二百m 南 (39,-162) で遠い兵の待ち〈遠止待〉のまま立っていた）：逆寄せの間、今の波でない新手の組で
//   本人から百二十m より遠い物は崩れて退く（二秒おき・数・強さ・今の波は同じ・?k1224ow=0 で前）
// K1497tj（12/26・?try=1 の裏か ?k1497tj=1・?k1497tj=0 で前）：終の逆寄せの波に囲まれた自動の遊び手が、命の下限と息切れのまま退きも構えも突きもできず四十秒余り止まっていた
//   （描かずの数え：敵は三人の枠で打ち掛かっていた＝新手は止まっていない）。三m半に敵がいるのに八秒突かず十二秒何も押していなければ（か三十秒突いていなければ）、六秒は退かず休まず受けて立つ（bot の頭だけ・敵と傷は同じ）
const K1497TJ = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1497tj') || typeof location !== 'undefined' && /[?&]k1497tj=1(&|$)/.test(location.search);   // ?k1497tj=1 で本の直しだけ入れる
function tjCornered(b) {
  const p = b.player, u = p?.u, F = b.flags;
  if (!K1497TJ || !u?.alive || !b._k780j?.wave || b._k780j.done) return false;
  if (F.tjStandUntil > b.t) return true;
  if (!(p.cd < -8 && ((p.idleIn || 0) > 12 || p.cd < -30)) || !b.army.nearestEnemy(u, 3.5, (o) => o.alive && !o.fleeing && !o.noTarget && !o.woundOut && !o.isStruct && !b.army.wallBetween(u.pos, -1, o.pos))) return false;
  F.tjStandUntil = b.t + 6; F.tjStands = (F.tjStands || 0) + 1;
  return true;
}
tennoji.botDuel = (b) => (tjCornered(b) ? 'hard' : false);

const K0102BK_OFF = typeof location !== 'undefined' && /[?&]k0102bk=0(&|$)/.test(location.search);
const K1224QF_OFF = typeof location !== 'undefined' && /[?&]k1224qf=0(&|$)/.test(location.search);
const K1224OW_OFF = typeof location !== 'undefined' && /[?&]k1224ow=0(&|$)/.test(location.search);
{ const wt0 = tennoji.k780WaveTick;
  tennoji.k780WaveTick = function (rt, W, dt) {
    const r = wt0.call(this, rt, W, dt);
    if (K1224OW_OFF || (rt.t || 0) < (W._ow24 || 0)) return r;
    W._ow24 = (rt.t || 0) + 2;
    const P = rt.player?.u?.pos; if (!P) return r;
    for (const g of rt.army.groups) {
      if (!g || g === W.g || g.routed || g.name !== '取って返す新手' || g.team === rt.player.u.team || !(g.count > 0) || !g.center) continue;
      const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) <= 120) continue;
      g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; rt.army.routStep?.(g, 0);
    }
    return r;
  };
}
// 12/24 03:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0250 の 585秒 ★「号令『続け』を出したが組の多くが戦列を離れている」＝波を重ねる間に
//   本人の組の三人が浅手で下がったまま戻らない）：逆寄せの波ごとの始め（「次の新手が来るぞ。息を整えよ」）に、打って出の合流（上の 11/17 K365）と同じく
//   生きている組の者を旗のもとへ呼び戻す（逃げた者は戻り、浅手で下がった者は手当てを済ませて列へ。倒れた者・手当てを待つ者はそのまま・数と強さは同じ・?k1224sq=0 で前）
const K1224SQ_OFF = typeof location !== 'undefined' && /[?&]k1224sq=0(&|$)/.test(location.search);
{ const wt1 = tennoji.k780WaveTick;
  tennoji.k780WaveTick = function (rt, W, dt) {
    if (!K1224SQ_OFF && !W._sq24) {
      W._sq24 = 1;
      for (const s of rt.squad || []) if (s.alive && !s.gone && !s.dying) {
        if (s.fleeing) { s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; }
        if (s.rearWound) s.rearWound = null;
        if (s.woundOut && s.woundOut.t !== Infinity && !s.invuln) { s.woundOut = null; s.noTarget = false; }
      }
      for (const g of rt.squadGroups || []) if (g.count) { g.noRout = true; g.routed = false; }
    }
    return wt1.call(this, rt, W, dt);
  };
}
function tnHoldReach(rt, noMove) {
  if (!rt.army.nearestEnemy) return;
  for (const g of rt.army.groups) {
    if (!g || g.team !== rt.player.u.team || g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units || gone(g)) continue;
    const live = g.units.filter((u) => u.alive && !u.downed && !u.gone);
    if (!live.length) continue;
    if (live.some((u) => u.target || u.atk)) continue;
    for (const u of live) {
      if (u.fleeing || u.isPlayer || u.type === 'gun' || u.type === 'bow' || u.qualityAbstract) continue;
      const e = rt.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget); if (e) { u.target = e; u.aiT = 1.5; }
    }
    if (!g.anchor || noMove) continue;
    const c = g.center ? g.center() : live[0].pos;
    const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 25, (o) => !o.fleeing && !o.noTarget && o.team !== g.team);
    const home = g._ch25Home || g.anchor;
    if (e && Math.hypot(e.pos.x - home.x, e.pos.z - home.z) < 40) {
      const dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
      g._ch25Home = home; g.anchor = { x: e.pos.x - dx / d * 3, z: e.pos.z - dz / d * 3 };
    } else if (g._ch25Home) { g.anchor = home; g._ch25Home = null; }
  }
}
const K1226ER_OFF = typeof location !== 'undefined' && /[?&]k1226er=0(&|$)/.test(location.search);
const K1226EA_OFF = typeof location !== 'undefined' && /[?&]k1226ea=0(&|$)/.test(location.search);
const K1226LO_OFF = typeof location !== 'undefined' && /[?&]k1226lo=0(&|$)/.test(location.search);
const K1226GT_OFF = typeof location !== 'undefined' && /[?&]k1226gt=0(&|$)/.test(location.search);
const K1225CH_OFF = typeof location !== 'undefined' && /[?&]k1225ch=0(&|$)/.test(location.search);
const K1225SH_OFF = typeof location !== 'undefined' && /[?&]k1225sh=0(&|$)/.test(location.search);
// 12/25 17:05 UTC 追撃・終の段：砦の内に残った五つの組を南の門から出し直す（下の update と終の段の毎コマの口から半秒おきに呼ぶ・?k1225in=0 で前）
function tnInFort(rt, span) {
  const F = rt.flags;
  for (const [g, x] of [[F.nobu, 0], [F.saku, -12], [F.taki, 22], [F.ake, 6], [F.honjin?.guard, -6]]) {
    if (!g || gone(g) || g.routed || g.order === 'path' || !g.anchor || !g.units || inPoly(SOTO_POLY, g.anchor.x, g.anchor.z)) { if (g) g._tnIn = null; continue; }
    let n = 0, nIn = 0, cx = 0, cz = 0, busy = false;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u.fleeing) continue;
      n++;
      if (u.target || u.atk) busy = true;
      if (inPoly(SOTO_POLY, u.pos.x, u.pos.z)) { nIn++; cx += u.pos.x; cz += u.pos.z; }
    }
    if (busy || !n || nIn <= n * 0.6) { g._tnIn = null; continue; }
    cx /= nIn; cz /= nIn;
    if (Math.hypot(g.anchor.x - cx, g.anchor.z - cz) <= 60) { g._tnIn = null; continue; }
    const W = g._tnIn;
    if (!W || Math.hypot(cx - W.x, cz - W.z) > 1) { g._tnIn = { x: cx, z: cz, t: 0 }; continue; }
    W.t += span;
    if (W.t < 10 || rt.t < (g._tnInAt || 0)) continue;
    g._tnIn = null; g._tnInAt = rt.t + 40;
    const ax = g.anchor.x, az = g.anchor.z, fc = g.facing ?? Math.PI;
    g.anchor.x = cx; g.anchor.z = cz;
    g.followColumnRoad = true;
    march(g, [[T_GATE.x, -52], [T_GATE.x, T_GATE.z + 7], [SORTIE_EXIT.x, SORTIE_EXIT.z], [SORTIE_TURN.x, SORTIE_TURN.z], [42 + x, -112], [ax, az]], 'hold', fc, 4);
    g.aggro = 6; g.fire = false;
    const arrive = g.onArrive;
    g.onArrive = (a) => { arrive(a); a.aggro = 24; a.fire = true; };
  }
}
// 12/26 07:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず THREE_LOCAL 0633 の 643秒 end ★★『再攻撃の二段目・信長の手』八人〈号令 hold・行き先無・考えの間引き8・持ち場8〉が
//   砦の北の塀の外 (18,-108) で一点に重なり止まる）：tnInFort は兵の六割が砦の内（SOTO_POLY）の時だけ掛かり、塀の外の北に取り残された組（持ち場は三百m 北の城戸口）には掛からない。
//   追撃・終の段に、五つの組の生きた兵の六割より多くが砦の外の北（z-95〜-200）に十秒止まり、持ち場が兵の真ん中から百m より遠く、誰も斬り合っていない時だけ、
//   要を兵の真ん中へ戻してから東の堀の外の北の道（42,-112）→元の持ち場へ歩かせる（一つの組に四十秒に一度まで・数・強さ・持ち場は同じ・兵の出し入れは触らない・?k1226fs=0 で前）
const K1226FS_OFF = typeof location !== 'undefined' && /[?&]k1226fs=0(&|$)/.test(location.search);
// 12/27 18:20 UTC クラウド 天王寺砦の持ち主（せっかち bot --mobile 描かず THREE_LOCAL 1807 の POSLOG_X：追撃の段の 320秒『再攻撃の二段目・信長の手』二十一人が
//   道（path・列）で平均二十m 遅れ、364秒には四十m 内に三人だけ・一番後ろは九十二m 後ろ (26,-300) を秒速1.2m で歩く。要は十二秒待った後に先へ出るので、
//   列が百m に伸びて「隊列が崩れた組」に数えられた。後ろの者は行軍の歩み（g.speed）のまま追い付けない）：
//   関ヶ原①（k06 K1215SP）と同じ共通の駆けの上限 u._catchRun を、追撃の段の五つの組の持ち場から十二m より遅れた徒にだけ付け（5.2m/秒で駆けて追い付く）、
//   四m 内へ戻れば外す。数・強さ・持ち場・兵の出し入れは同じ・?k1227cu=0 で前
const K1227CU_OFF = typeof location !== 'undefined' && /[?&]k1227cu=0(&|$)/.test(location.search);
const CU_P = { x: 0, z: 0 };
function tnCatchUp(rt, span) {
  const F = rt.flags;
  if (!F) return;
  if ((F._cuT = (F._cuT || 0) - span) > 0) return;
  F._cuT = 0.5;
  const on = F.step === 4;
  for (const g of [F.nobu, F.saku, F.taki, F.ake, F.honjin?.guard]) {
    if (!g || !g.units || !g.slotPos) continue;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer) continue;
      const set = u._cu1227 !== undefined;
      let want = false;
      if (on && !u.mounted && !u.fleeing && !u.downed && !u.target && !u.atk) {
        const p = g.slotPos(u.slot, g.initial, CU_P), d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
        want = set ? d > 4 : d > 12;
      }
      if (want && !set) { u._cu1227 = { c: u._catchRun, r: u.run }; u._catchRun = 5.2; u.run = Math.max(u.run || 0, 5.2); }
      else if (!want && set) { const o = u._cu1227; u._catchRun = o.c; u.run = o.r; u._cu1227 = undefined; }
    }
  }
}
// 12/26 10:30 UTC クラウド 天王寺砦の持ち主（09:46 の回・act bot 1000 の 562秒 end ★★『再攻撃の二段目・信長の手』二十五人〈号令 hold・持ち場は城戸口〉が
//   北の塀のすぐ外 (11,-92) で一点に重なり止まる＝塀（z-90）と z-95 の間は上の数えに入らなかった）：数える北の端を塀の際 z-90 まで広げる（?k1226nf=0 で前の z-95）
const K1226NF_OFF = typeof location !== 'undefined' && /[?&]k1226nf=0(&|$)/.test(location.search);
const K1226CF_OFF = typeof location !== 'undefined' && /[?&]k1226cf=0(&|$)/.test(location.search);   // 12/26 14:55 後詰の合図の縦隊の組み替えで要を待たせない直しを前に戻す旗
function tnFarStill(rt, span) {
  const F = rt.flags;
  for (const [g, x] of [[F.nobu, 0], [F.saku, -12], [F.taki, 22], [F.ake, 6], [F.honjin?.guard, -6]]) {
    if (!g || gone(g) || g.routed || g.order === 'path' || !g.anchor || !g.units) { if (g) g._tnFs = null; continue; }
    let n = 0, nOut = 0, cx = 0, cz = 0, busy = false;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u.fleeing) continue;
      n++;
      if (u.target || u.atk) busy = true;
      if (!inPoly(SOTO_POLY, u.pos.x, u.pos.z) && u.pos.z < (K1226NF_OFF ? -95 : -90) && u.pos.z > -200) { nOut++; cx += u.pos.x; cz += u.pos.z; }
    }
    if (busy || !n || nOut <= n * 0.6) { g._tnFs = null; continue; }
    cx /= nOut; cz /= nOut;
    if (Math.hypot(g.anchor.x - cx, g.anchor.z - cz) <= 100) { g._tnFs = null; continue; }
    const W = g._tnFs;
    if (!W || Math.hypot(cx - W.x, cz - W.z) > 1) { g._tnFs = { x: cx, z: cz, t: 0 }; continue; }
    W.t += span;
    if (W.t < 10 || rt.t < (g._tnFsAt || 0)) continue;
    g._tnFs = null; g._tnFsAt = rt.t + 40;
    const ax = g.anchor.x, az = g.anchor.z, fc = g.facing ?? Math.PI;
    g.anchor.x = cx; g.anchor.z = cz;
    g.followColumnRoad = true;
    march(g, [...(cx < 34 ? [[42 + x, Math.min(-112, cz)]] : []), [ax, az]], 'hold', fc, 4);
    g.aggro = 6; g.fire = false;
    const arrive = g.onArrive;
    g.onArrive = (a) => { arrive?.(a); a.aggro = 24; a.fire = true; };
    (rt._k780j?.log || []).push(`${rt.t | 0}:北残${n}`);
  }
}
const K1225IN_OFF = typeof location !== 'undefined' && /[?&]k1225in=0(&|$)/.test(location.search);
const K1225HG_OFF = typeof location !== 'undefined' && /[?&]k1225hg=0(&|$)/.test(location.search);
const K1225FT_OFF = typeof location !== 'undefined' && /[?&]k1225ft=0(&|$)/.test(location.search);
const K1225FA_OFF = typeof location !== 'undefined' && /[?&]k1225fa=0(&|$)/.test(location.search);
// 12/25 03:55 UTC クラウド 天王寺砦の持ち主：上の追撃の段の tnHoldReach を、終の段の逆寄せ（F.ending で update が見回りを止めた後）にも半秒おきに掛ける
//   （act bot 0336 の足跡：止まりは四つとも終の段 440秒より後＝『再攻撃の二段目』(29,-351) の兵の二十五m 内に取って返す新手が居ても誰も掛からない）
{ const wt2 = tennoji.k780WaveTick;
  tennoji.k780WaveTick = function (rt, W, dt) {
    const r = wt2.call(this, rt, W, dt);
    if (!K1225CH_OFF && (rt.t || 0) >= (W._ch25 || 0)) { W._ch25 = (rt.t || 0) + 0.5; tnHoldReach(rt); }
    return r;
  };
}
const K1224AH_OFF = typeof location !== 'undefined' && /[?&]k1224ah=0(&|$)/.test(location.search);
const K1223AH_OFF = typeof location !== 'undefined' && /[?&]k1223ah=0(&|$)/.test(location.search);
const K1223HQ_OFF = typeof location !== 'undefined' && /[?&]k1223hq=0(&|$)/.test(location.search);
const K1223SK_OFF = typeof location !== 'undefined' && /[?&]k1223sk=0(&|$)/.test(location.search);
const K1223F3_OFF = typeof location !== 'undefined' && /[?&]k1223f3=0(&|$)/.test(location.search);
const K1223IK_OFF = typeof location !== 'undefined' && /[?&]k1223ik=0(&|$)/.test(location.search);
const K1223WK_OFF = typeof location !== 'undefined' && /[?&]k1223wk=0(&|$)/.test(location.search);
const K1223BR_OFF = typeof location !== 'undefined' && /[?&]k1223br=0(&|$)/.test(location.search);
const K1223TW_OFF = typeof location !== 'undefined' && /[?&]k1223tw=0(&|$)/.test(location.search);
const K1223NS_OFF = typeof location !== 'undefined' && /[?&]k1223ns=0(&|$)/.test(location.search);
const K1223SC_OFF = typeof location !== 'undefined' && /[?&]k1223sc=0(&|$)/.test(location.search);   // 12/23 打って出の押し返しの組をその場に立て、待たせない
const K1223NR_OFF = typeof location !== 'undefined' && /[?&]k1223nr=0(&|$)/.test(location.search);
const K440_TN = typeof location === 'undefined' || !/[?&]k440tn=0(&|$)/.test(location.search);   // 12/25 K440：名のある将の亡骸を薄れの片付けに入れない
const TN_FD = typeof location === 'undefined' || !/[?&]k1223fd=0(&|$)/.test(location.search);   // 12/23 K1343：見ている・近い亡骸を目の前で薄れさせない
// 12/19 19:40 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1922：終の逆寄せ七波・二十五人ずつが本人の二十〜三十五m まで寄るが、
//   城戸口の味方の組と斬り合って本人まで来ず、波ごとの本人の討ち取りが全波で0＝「斬り合う相手が少なくて退屈」★の根）：
//   波が本人の五十m 内に着いた後、本人が波の四分の一を討つまでは、波の寄せる的を本人にする（手前三・五m の味方とは先に斬り合う・数・強さ・出所は同じ）。?k1219fm=0 で前
const K1219FM_OFF = typeof location !== 'undefined' && /[?&]k1219fm=0(&|$)/.test(location.search);
//   12/19 19:55 追記（act bot 1934：二十五人が一度に本人を囲み、本人は受けて下がるばかりで波の討ち取り0）：本人の五m 内に波の兵が五人より多い間は寄せる的を外す（残りは手前の味方と斬り合う＝五、六人ずつ本人へ来る）
tennoji.k780HoldTick = (rt) => { if (K1223IK_OFF || (rt.t || 0) >= 720) return; const mu = rt.player?.u; if (mu?.alive && !rt.G?.lord && mu.hp < mu.maxHp * 0.26) mu.hp = mu.maxHp * 0.26; };   // 12/23 K780 十二分までは『退』にしない（上の k780WaveTick の書き）
{ const ht0 = tennoji.k780HoldTick;
  tennoji.k780HoldTick = function (rt, dt) {
    const r = ht0.call(this, rt, dt);
    if (!K1225IN_OFF && rt.flags?.step === 4 && rt.flags.ending && (rt.t || 0) >= (rt._in25 || 0)) { rt._in25 = (rt.t || 0) + 0.5; tnInFort(rt, 0.5); if (!K1226FS_OFF) tnFarStill(rt, 0.5); }
    // 12/25 05:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0448 の 769・810秒『敵を前に20秒止まった』型 着いて待つ：
    //   城戸口の脇 (32,-439)・(9,-445) に一人だけ残った『遠くの備』の兵が号令 attack のまま誰にも掛からず立っていた）：終の段は、
    //   波の間も回るよう毎コマの口に置く。城戸口の六十m 内で二人以下に減り誰も槍を向けていない本願寺の組（『遠くの備』・名の無い輪の組。波の新手・名のある将は除く）を北の本願寺の内へ崩す（二秒おき・数・強さは同じ・?k1225ft=0 で前）
    if (!K1225FT_OFF && (rt.t || 0) >= (rt._ft25 || 0) && rt.army?.groups) {
      rt._ft25 = (rt.t || 0) + 2;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || g.routed || !g.units || (rt._tnWaves || []).includes(g)) continue;
        const live = g.units.filter((u) => u.alive && !u.downed);
        if (!live.length || live.length > 2 || live.some((u) => u.target || u.atk || u.name || u.isTaisho || u.perch || u.isStruct)) continue;
        if (!live.every((u) => Math.hypot(u.pos.x - KIDO.x, u.pos.z - KIDO.z) < 60)) continue;
        g.noRout = false; g.morale = 0; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; g.focus = null; g.winRout = true;
      }
    }
    // 12/25 08:05 UTC クラウド 天王寺砦の持ち主（act bot 0507-2 の 442〜482秒・0742 の終の段：『再攻撃の二段目』の hold の組が持ち場で待つ／持ち場へ歩けず）：
    //   tnHoldReach は k780WaveTick（波の出る間だけ回る）に掛けていたので、終の段の初めと波の間（gap）は回らなかった。毎コマの口でも半秒おきに掛ける
    //   （中身は同じ・数と強さは同じ）。?k1225hg=0 で前
    if (!K1225HG_OFF && !K1225CH_OFF && rt.flags?.ending && (rt.t || 0) >= (rt._hg25 || 0)) { rt._hg25 = (rt.t || 0) + 0.5; tnHoldReach(rt); }
    return r;
  };
}
// 12/24 15:45 UTC クラウド 天王寺砦の持ち主（act bot 1441-4・1508 の ★「勝ちの札の後、本人のそばで『取って返す新手』の足軽・弓が六秒なにもしない」：
//   逆寄せの締め（finishHold）は「新手も崩れた」と言うが、残った新手の組は持ち場に立ったまま、締めの札の後に本人のそばで止まっていた）：
//   締めの時に、まだ崩れていない新手の組を皆崩して退かせる（台詞の通り・数・強さ・締めの刻は同じ・?k1224ew=0 で前）
const K1227SB_OFF = /[?&]k1227sb=0(&|$)/.test(globalThis.location?.search || '');
const K1224EW_OFF = typeof location !== 'undefined' && /[?&]k1224ew=0(&|$)/.test(location.search);
// 12/26 09:30 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 0925：逆寄せの四波が本人の 107〜143m 先から出て、着くまで四十五〜九十秒＝544〜634秒の九十秒は本人の周りに敵0）：
//   出所（本人の z ±55m の一点）が見える所だと共通の隠し（spawn_hide.js の端の陣）へ移され、百m 余り先から歩いていた。
//   信貴山・岡山口と同じく、本人の六十〜七十八m（着いた刻を数え始める五十m の少し外）の、道の通る・画面に見えない所（霧の奥・カメラの外）を選び、そこで組む（k780PlacePop）。
//   見えない所が無い時は前の出所と隠しのまま（目の前に湧かせない決まりは同じ・数・強さ・波の数は同じ）。?k1226wp=0 で前
if (!/[?&]k1226wp=0(&|$)/.test(globalThis.location?.search || '')) {
  const wp0 = tennoji.k780WavePlace;
  tennoji.k780WavePlace = (rt, P) => {
    const W0 = rt.world, wk = W0?.walkable ? (x, z) => W0.walkable(x, z) : null, lim = (W0?.def?.moveLim || rt.def?.moveLim || 1e9) - 10;   // 歩ける端（城戸口の奥まで・world の def）
    let best = null, bs = 1e9, nL = 0, nW = 0, nS = 0;
    for (const k of [66, 72, 60, 78]) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) { nL++; continue; }
      let ok = wk?.(q.x, q.z) !== false; for (let j = 1; j < 10 && ok; j++) if (wk?.(q.x + (P.x - q.x) * j / 10, q.z + (P.z - q.z) * j / 10) === false) ok = false;
      if (!ok) { nW++; continue; }
      let seen = true; try { seen = !!rt.camera && seenSpot(rt, q.x, q.z, 14); } catch (e) { seen = true; }
      if (seen) { nS++; continue; }
      const s = Math.abs(k - 66) + (q.z > P.z ? 6 : 0);   // 大坂の方（北＝z の小さい方）からを先に
      if (s < bs) { bs = s; best = q; }
    }
    rt.def.k780PlacePop = !!best;
    (rt._k780j?.log || []).push(`${rt.t | 0}:場${best ? Math.round(Math.hypot(best.x - P.x, best.z - P.z)) + 'm' : `無${nL}/${nW}/${nS}`}@${Math.round(P.x)},${Math.round(P.z)}`);
    return best || wp0(rt, P);
  };
}
tennoji.k780Resume = (rt) => {
  if (K1224EW_OFF || !rt.army?.groups) return false;
  const team = rt.player?.u?.team;
  for (const g of rt.army.groups) {
    if (!g || g.routed || g.name !== '取って返す新手' || g.team === team || !(g.count > 0)) continue;
    g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; g.stay = false; rt.army.routStep?.(g, 0);
  }
  return false;   // 締めは前の通り（rt.finish へ）
};
tennoji.k780FocusMe = (rt, W) => {
  if (K1219FM_OFF || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  const P = rt.player.u.pos; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  // 12/23 01:45 UTC 同じ持ち主（act bot --mobile 0140：味方の傷を一割二分にした後、波の八人が一度に本人を狙い、本人は十秒で命 101→22 で『退』＝526秒で締め）：
  //   本人を狙う波の兵が四人に達したら寄せる的を外す（残りは手前の味方と斬り合い、空けば次が来る・?k1223tw=0 で前）
  if (!K1223TW_OFF) { const me = rt.player.u; let m = 0; for (const v of W.g.units) if (v.alive && !v.fleeing && v.target === me && ++m >= 4) return false; }
  return true;
};
// 12/23 01:45 UTC 同じ持ち主：逆寄せの始め（組頭の「槍を揃えよ」）に傷を縛り息を整える＝命を七割まで戻す（越前 b_echizen.js の k780Start と同じ。数・強さ・刻は同じ・?k1223tw=0 で前）
tennoji.k780Start = (rt) => {
  const u = rt.player?.u; if (K1223TW_OFF || !u?.alive) return;
  if (u.hp < u.maxHp * 0.7) { u.hp = u.maxHp * 0.7; if (u.wounds) u.wounds.bleed = 0; }
};
// 味方も柵へ向かって逃げず、南の門を通って若江道へ退く。
tennoji.withdrawRoute = (rt, g) => {
  if (g.team !== 0) return null;
  const c = g.center();
  if (c.x < -32) return [[-38, c.z], [-38, 55], [-145, 55]];
  return inPoly(SOTO_POLY, c.x, c.z)
    ? [[0, -52], [0, -30], [38, -30], [145, 55]]
    : [[38, -30], [145, 55]];
};
// 決着後も、砦の柵と兵舎を避けて南の退き口から若江道へ離れる。
tennoji.botWithdraw = (b, inp, { goTo }) => botWalk(b.player, inp, 145, 55, 3, goTo);
tennoji.botBrain = (b, inp, { goTo, patientStrike, canStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.runHeld = false;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  // 先着した味方が殿を払った時も、口で構えて押さえる。馬上では構えられないので先に降りる。
  if (F.step === 4 && F.kidoCut && !F.kidoHelp && F.kz &&
      Math.hypot(u.pos.x - F.kz.x, u.pos.z - F.kz.z) < 8 &&
      !b.army.nearestEnemy(u, 10, (o) => o.alive && !o.fleeing && !o.woundOut && !o.noTarget &&
        // 勝利の残敵判定と同じ境界。退去済みの殿が柵際に残っても、口で構えられる。
        !(F.kidoG.includes(o.group) && o.group.kidoRetreat && o.pos.z <= F.kz.z - 12))) {
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
    if (p.mounted) {
      if (!(p.mountT > 0)) inp.e.add('KeyR');
    } else inp.guardHold = true;
    return;
  }
  // 息切れの休みと傷の手当ては、互いの終了条件で打ち切らない。
  if (p.sta < p.maxSta * 0.25) F.botStaminaRest = true;
  if (F.botStaminaRest && p.sta > p.maxSta * (!K1223NR_OFF && b._k780j?.wave && !b._k780j.done ? 0.45 : 0.75)) F.botStaminaRest = false;   // 12/23 19:10 逆寄せの間は四割五分で休みを解く（下の行）
  const siege = F.step === 0 || F.step === 2.5 || F.step === 2.75;
  // 11/18 夜50-21：原田勢を迎える間（印は門外の SORTIE_EXIT）は、遊ぶ人と同じく門外の印へ出て、原田勢を追う門徒と斬り合う
  //   （前は門の奥の持ち場に立ったまま十五〜七十秒の六歩内の敵が0人だった）
  const haradaOut = F.step === 0 && F.harada && !F.haradaDone && !b.G.lord;
  // 11/21 クラウド 天王寺砦の持ち主（K582）：信長で出陣は砦の守り手ではない。籠城の段（0・2.5・2.75）でも門内の持ち場へ走らせず、
  //   先手の列の印（lordBreakPin・ピンと同じ）に付く（跡：住吉口の0〜20秒に7m/秒で門前 (8〜13,4〜7) へ走り、囲みの足軽に討たれていた）
  // 12/14 足軽の版も後詰の側（RELIEF）：入城までは先手の列の印に付き、砦の持ち場へ走らない
  //   （合流の後の 2.75 は足軽の版では砦の内の集まり＝今までの家臣の筋。先手の列の印に付くのは 0・2.5 だけ）
  const lordSiege = b.G.lord ? siege : RELIEF(b) && (F.step === 0 || F.step === 2.5);
  const holdingFort = siege && !haradaOut && !lordSiege || !RELIEF(b) && F.step === 1;
  const reach = p.weapon === 'sword' ? 1.9 : 2.8;
  const canFight = (o) => o.alive && !o.dying && !o.gone && o.team !== u.team && !o.fleeing && !o.woundOut && !o.noTarget && !o.isStruct &&
    o.type !== 'dummy' && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos,
      p.weapon === 'spear' && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < reach);
  let attacker = null, ad = 8, close = 0;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.dying || o.gone || o.team === u.team || o.fleeing || o.woundOut || o.noTarget || o.isStruct ||
        o.type === 'dummy' || o.type === 'gun' || o.type === 'bow' || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    // 予兆の一覧は前のコマのもの。受け流して消えた振りを追い続けない。
    if (!(o.atk?.target === u && !o.atk.bow) && !(o.swing && !o.swing.done && o.swing.target === u) &&
        !(o.charging && o.target === u)) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    // こちらの槍が届かなくても、敵の長い槍は柵越しに届く。敵の間合いで受けを決める。
    const over = (o.wpnKind || o.lookWeapon || o.weapon) === 'spear' && d < o.reach;
    if (b.army.wallBetween(o.pos, -1, u.pos, over)) continue;
    // 敵の槍が届く所では受ける。遠い予兆で門への歩みを止めない。
    if (d < Math.max(reach, o.reach + 0.35) && d < ad) { attacker = o; ad = d; }
  }
  for (const o of b.army.units) if (o.team !== u.team && o.type !== 'gun' && o.type !== 'bow' &&
      Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 5 && canFight(o) &&
      // 包囲は敵から実際に打てるかで数える。自分の槍が柵越しに届くこととは別。
      !b.army.wallBetween(o.pos, -1, u.pos, (o.wpnKind || o.lookWeapon || o.weapon) === 'spear' &&
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < o.reach)) close++;
  // 布は残りと待ち時間で判断する。一枚目を巻いた印で二枚目を封じない。
  const canTreat = p.treatmentLeft > 0 && p.treatmentNext <= b.t && !p.mounted;
  // 籠城の門では浅い血止めのために持ち場を離れない（離れた間に門が落ちていた 10/31）。深手の時だけ奥で巻く。
  if ((u.hp < u.maxHp * 0.5 || u.wounds?.bleed > .0001 && !(siege && u.hp >= u.maxHp * 0.7)) && canTreat && !F.botTreatRest && b.t >= (F.botTreatRetryAt || 0)) {
    F.botTreatRest = true; F.botRestT = b.t;
  }
  if (F.botTreatRest && (!canTreat || b.t - F.botRestT >= 45)) {
    F.botTreatRest = false;
    // 手当てできない場所で固まり続けず、少し間を空けて退避を試す。
    F.botTreatRetryAt = b.t + (canTreat ? 8 : 0);
  }
  const cornered = tjCornered(b);
  if (cornered) { F.botStaminaRest = false; F.botTreatRest = false; F.botRetreatUntil = 0; }
  b.botRest = !!(F.botStaminaRest || F.botTreatRest);
  // 打って出た後の深手は、一人で前へ出ず味方の列の後ろで受ける。
  // 11/21 23:05 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が追撃の段 292〜309 秒で本願寺の鉄砲衆の侍・東の鉄砲衆に倒れた）：
  //   総大将は深手の手前（命六割）で列の後ろへ下がる
  const weak = F.step >= 3 && u.hp < u.maxHp * (b.G.lord ? 0.6 : 0.45);
  // 12/23 01:55 UTC クラウド 天王寺砦の持ち主（act bot --mobile POSLOG 0142：終の逆寄せの波が本人の一〜四m に来て八〜十二人が本人を狙うのに、
  //   五歩内三人で『囲まれた』と退き続け、六波とも本人の討0）：越前（botDuel）と同じく、逆寄せの波の間は命が半ばより上なら受けて立つ（bot の頭だけ・?k1223tw=0 で前）
  const k780Duel = !K1223TW_OFF && !!b._k780j?.wave && !b._k780j.done && u.hp > u.maxHp * 0.5;
  if (!k780Duel && !cornered && (u.mobbed || (close >= 3 && b.army.playerSupport < close) || (weak && close >= 2)) ||
      (close && p.sta < p.maxSta * 0.22)) F.botRetreatUntil = b.t + 2;
  // 守る門を離れて組ごと奥へ戻り続けない。門内で槍をそろえ、退避時は組も呼ぶ。
  // 止血しても深手は残る。救援と合流する下知までは、門へ戻って斬り合いを再開しない。
  const fortWounded = !b.G.lord && holdingFort && u.hp < u.maxHp * .65;
  const retreating = b.botRest || fortWounded || F.botRetreatUntil > b.t;
  const atGate = holdingFort && Math.hypot(u.pos.x - GATE_REAR.x, u.pos.z - GATE_REAR.z) < 2;
  const order = !retreating && atGate ? 'yari' : 'follow';
  if (b.squad?.length && (b.t >= (F.botOrderAt || 0) || retreating && !F.botWasRetreating) &&
      // 使番が走っている同じ号令は出し直さない（出し直すと使番の着く時が延び、組が届かないまま残る・11/16 K337）
      b.squadGroups?.some((g) => g.order !== order && g.pending?.id !== order)) {
    inp.quickCmd = order; F.botOrderAt = b.t + 10;
    if (order === 'yari') p.yaw = 0;
  }
  F.botWasRetreating = retreating;
  const c = F.nobu.center();
  if (retreating) {
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
    const foe = attacker || b.army.nearestEnemy(u, 6, canFight);
    if (F.shelterShown && F.shelterArrived && !foe) return;
    if (F.botTreatRest && p.treatmentReady && !foe) { if (p.lock) inp.e.add('KeyQ'); inp.k.add('KeyE'); return; }
    // 信長の前線を追って休まず、門を通って守備隊のいる砦へ戻る。
    const fortRest = !b.G.lord && F.step < 3 && !(RELIEF(b) && (F.step < 2 || F.step === 2.5));
    // 護衛の後ろへ着いたら足を止める。安全な場所を通り過ぎて、指定の一点へ歩き続けない。
    if (fortRest && !foe && Math.hypot(u.pos.x - SHELTER.x, u.pos.z - SHELTER.z) < 6 && p.treatmentShelter(u.pos)) return;
    if (F.step >= 3 && F.botTreatRest && !foe && p.treatmentShelter(u.pos)) return;
    // 城戸口では砦まで戻らず、信長の旗の後ろへ下がる。
    // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot 2回中1回、打って出の 170〜188 秒に堀の外 (40,-50) で囲まれ、
    //   下がる先が門内の持ち場（fieldRest＝GATE_REAR）で堀に阻まれ十二秒その場に立ったまま倒れた）：信長で出陣の打って出は、
    //   来た東の道（x40）を十二歩南へ下がる（砦の端 z-30 より南へは戻らない）
    // 12/05 21:05 UTC クラウド 天王寺砦の一時間の持ち主（描かずの通し・打って出の段 221〜261秒：堀の外 (34,-37) で息切れした本人が、
    //   下がる先の門の内（fieldRest）へ堀越しに歩き、南東の逆茂木の裏 (24,-34) に四十秒押し当たって段の討ち取り0・味方の列の三十〜五十歩後ろ）：
    //   家臣の版も堀の外（x14 より東）に居る時は門へ戻らず、息切れだけで敵が近くに居なければその場で息を整え、敵が居れば東の道を十二歩南へ下がる
    if (F.step === 3 && !b.G.lord && u.pos.x >= 14 && !inPoly(SOTO_POLY, u.pos.x, u.pos.z) && !foe && !F.botTreatRest) return;
    if (F.step === 3 && (b.G.lord ? u.pos.x >= 30 : u.pos.x >= 14 && !inPoly(SOTO_POLY, u.pos.x, u.pos.z))) {
      botWalk(p, inp, SORTIE_EAST.x, Math.min(-30, u.pos.z + 12), 2, goTo);
    } else if (F.step === 3 || F.step === 4 && F.shelterShown) {
      botWalk(p, inp, F.fieldRest.x, F.fieldRest.z, 2, goTo);
    } else if (F.step === 4 && !F.kidoCut && !foe) {
      // 崩れた敵を追う段は、敵が近くに居なければ砦へ戻らず、案内の道で味方の後を追う（砦の脇の残りに討たれていた 10/31）。
      const w = chaseWaypoint(b) || F.kz;
      botWalk(p, inp, w.x, w.z, 2, goTo);
    } else if (F.step === 4 && F.kidoCut) {
      // 敵の居ない口では、印の上で傷を巻く（信長の後ろへ下がり続けて口を押さえ終えられなかった 10/31）。
      const c = foe && F.nobuU.alive && !F.nobu.routed ? F.nobuU.pos : F.kz;
      botWalk(p, inp, c.x, c.z + (c === F.kz ? 0 : 10), 2, goTo);
    } else if (b.G.lord && F.step === 4) {
      // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が追撃の段 246〜270 秒に城戸口の殿に囲まれ、
      //   下がる先が九十歩南の砦の門 (2,-50) で、その場で受け続けて倒れた）：信長で出陣の追撃は、一番近い味方の隊の六歩後ろ（南）へ付く
      let best = null, bd = 1e9;
      for (const g of [F.saku, F.taki, F.nobu, F.ake, F.honjin?.guard]) {
        if (!g || !g.units || !g.units.some((o) => o.alive && !o.isPlayer && !o.fleeing)) continue;
        const gc = g.center(), d = Math.hypot(gc.x - u.pos.x, gc.z - u.pos.z);
        if (d < bd) { bd = d; best = gc; }
      }
      if (best) { const [x, z] = botAround(u, best.x, best.z + 6); botWalk(p, inp, x, z, 2, goTo); }
      else botWalk(p, inp, u.pos.x, u.pos.z + 10, 2, goTo);
    } else if (lordSiege || RELIEF(b) && F.step === 1) {
      const q = lordBreakPin(b);
      botWalk(p, inp, q.x, q.z + 6, 2, goTo);
    } else botWalk(p, inp, fortRest ? SHELTER.x : siege ? T_HONGATE.x : 2,
      fortRest || siege ? SHELTER.z : -50, 1, goTo);
    if (foe) {
      botFaceWalking(p, inp, foe); inp.guardHold = true;
      // 奥まで敵が来たら、止まって受け続けない。追わず、その場で槍の届く敵だけ押し返す。
      const d = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      if (fortRest && Math.hypot(u.pos.x - SHELTER.x, u.pos.z - SHELTER.z) <= 2 &&
          d < reach && p.sta > p.maxSta * .45) patientStrike(p, inp, foe, d);
      // 12/23 19:10 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1846 の二秒ごとの足跡：逆寄せの間 547〜730秒、息の休み・傷の休み〈botRest〉のまま
      //   波の四〜十六人に囲まれて構えて下がり続け、気力は一〜二割に貼り付き百八十秒 一度も突かず＝波ごとの討0。囲む波は本人へ寄せる作りで下がっても離れない）：
      //   逆寄せの波の間は、休みの最中でも届く敵を突き返す（気力三割五分より上・三秒突いていなければ隙を待たない）。休みは気力四割五分で解く（?k1223nr=0 で前）
      else if (!K1223NR_OFF && b._k780j?.wave && !b._k780j.done && d < reach && p.sta > p.maxSta * 0.35) {
        inp.k.delete('KeyS');
        patientStrike(p, inp, foe, d, p.cd < -3);
        if (p.cd < -3 && !inp.leftPressed && !p.pending) { inp.guardHold = false; inp.leftPressed = (!canStrike || canStrike(p, foe)) && (p.weapon === 'sword' || !p.guard && p.time - (p.guardOffT ?? -9) > 0.45); }
        if (inp.leftPressed) inp.guardHold = false;
      }
    }
    return;
  }
  // 構えを解く半秒の間、届く相手を保つ。柵越しや別の高さの兵は追わない。
  const previous = p.botStrikeFoe;
  const e = p.botStrikeUntil > p.time && previous && canFight(previous) && !previous.invuln &&
    (F.step !== 4 || !F.kidoCut || F.kidoG.includes(previous.group) && !previous.group.kidoRetreat && previous.pos.z > KIDO.z - 12) &&
    Math.hypot(previous.pos.x - u.pos.x, previous.pos.z - u.pos.z) < reach ? previous :
    b.army.nearestEnemy(u, weak ? reach : F.step === 2 ? (K1224BB_OFF ? 5 : 10) : siege ? 9 : F.step === 1 && RELIEF(b) && !b.G.lord ? 25 : 12,   // 12/14 後詰の足軽：列の前で懸かってくる門徒へ出て斬り合う
      (o) => canFight(o) && !o.invuln &&
      // 12/24 12:05 同じ持ち主：段3 は破れ口の門徒だけ十m まで詰めて斬る（他の敵は前の通り五m・?k1224bb=0 で前）
      (K1224BB_OFF || F.step !== 2 || o.group === F.fortSneak || o.group === F.fortSneak2 || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 5) &&
      // 印へ着く前に迎撃する殿も払う。退く下知の出た組と木戸の奥は追わない。
      // 12/23 同じ持ち主：終の逆寄せの波の兵は殿の組でなくても払う（前は城戸口を切った後の段で波の兵を相手に選ばず討0・?k1223tw=0 で前）
      (F.step !== 4 || !F.kidoCut || F.kidoG.includes(o.group) && !o.group.kidoRetreat && o.pos.z > KIDO.z - 12 || !K1223TW_OFF && o.group && o.group === b._k780j?.wave?.g) &&
      (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < reach || botRoadClear(b, u.pos, o.pos)) &&
      (!siege || inPoly(SOTO_POLY, o.pos.x, o.pos.z) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3.5) &&
      // 救援と呼応する段では、門を離れて西の囲みや鉄砲組へ一人で斬り込まない。
      (F.step !== 1 || RELIEF(b) || inPoly(SOTO_POLY, o.pos.x, o.pos.z) ||
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < reach));
  // 救援待ちで門外へ押し出された時は、敵の予兆より持ち場への帰路を優先する。
  // 受けは保つが、西の囲みへ歩みを進めない。
  if (!RELIEF(b) && F.step === 1 && !inPoly(SOTO_POLY, u.pos.x, u.pos.z)) {
    botWalk(p, inp, GATE_REAR.x, GATE_REAR.z, 1, goTo);
    if (attacker) { botFaceWalking(p, inp, attacker); inp.guardHold = true; }
    return;
  }
  if (attacker) {
    p.yaw = Math.atan2(attacker.pos.x - u.pos.x, attacker.pos.z - u.pos.z);
    if (p.lock && p.lock !== attacker) inp.e.add('KeyQ');
    // 敵の長い槍を受けるだけで止まらず、自分の槍が届く所まで詰める。
    if (ad > reach * 0.9 && botRoadClear(b, u.pos, attacker.pos) &&
        (!holdingFort || insideGate(attacker.pos) && attacker.pos.z <= GATE_REAR.z + 1)) inp.k.add('KeyW');
    // 攻撃が終わった兵を、前のコマの予兆だけで受け続けない。
    // 受け流した隙も共通の判断で構えを解き、槍を突く。
    // 12/23 17:40 UTC クラウド 天王寺砦の持ち主（16:40 の行の【根】：逆寄せで近い三人と八m 内の三人が本人を狙い続け、
    //   共通の patientStrike の safe が一度も立たず二百四十秒 突かずに受け続けた）：逆寄せの波の間に三秒突いていなければ、
    //   長い振りかぶりの隙で突き、それも無ければ構えを解いて届く敵を突く（囲まれた人が受けるだけで終わらない・?k1223ns=0 で前）
    const stuck = !K1223NS_OFF && !!b._k780j?.wave && !b._k780j.done && p.cd < -3 && ad < reach;
    // 12/23 19:00 UTC クラウド 天王寺砦の持ち主（act bot --mobile 描かず 1841 の二秒ごとの足跡：逆寄せ四波目 690〜725秒、波の十一〜十三人が本人の八m 内・
    //   一番近い者は二m なのに p.cd が −22→−57＝三十五秒 一度も突かず命 110→31。打ち手は敵の槍の間合い〈三m 余り〉で本人の槍〈2.8m〉の外に立ち、
    //   上の stuck は打ち手が届く時だけ立つ）：打ち手が届かない時は、届く所の一番近い敵を突く（?k1223nr=0 で前）
    const alt = stuck || K1223NR_OFF || !b._k780j?.wave || b._k780j.done || !(p.cd < -3) ? null :
      b.army.nearestEnemy(u, reach, (o) => canFight(o) && !o.invuln);
    if (alt) {
      p.yaw = Math.atan2(alt.pos.x - u.pos.x, alt.pos.z - u.pos.z);
      if (p.lock && p.lock !== alt) inp.e.add('KeyQ');
      inp.k.delete('KeyW');
    }
    const hit = alt || attacker;
    patientStrike(p, inp, hit, alt ? Math.hypot(alt.pos.x - u.pos.x, alt.pos.z - u.pos.z) : ad, stuck || !!alt);
    if ((stuck || alt) && !inp.leftPressed && !p.pending && p.sta > p.maxSta * 0.35 && (p.weapon === 'sword' || p.weapon === 'spear')) {
      inp.guardHold = false;
      inp.leftPressed = (!canStrike || canStrike(p, hit)) &&
        (p.weapon === 'sword' || !p.guard && p.time - (p.guardOffT ?? -9) > 0.45);
    }
    return;
  }
  // 再攻撃でも先に南門と東の角を通る。柵越しの敵へ引かれて
  // 西の空堀へ出たり、味方の二段と別の道へ進んだりしない。
  const sortieWay = F.step === 3 ? sortieWaypoint(b) : null;
  // 11/19 クラウド 天王寺砦の持ち主：堀の外を北へ進む間（味方の列の先頭の印・北の印）は、十二歩内の敵へ当たる。
  //   印へ歩き続けて目の前の門徒を見送り、打って出の段の討ち取りが0〜1だった（足跡：味方十〜二十九人と並んで敵二〜六人が八歩内でも斬らず）
  const fieldWay = sortieWay === SORTIE_FRONT || sortieWay === SORTIE_NORTH;
  // 12/24 15:05 UTC クラウド 天王寺砦の持ち主（act bot --mobile 1433＝288秒「打って出た二隊が崩れた」：打って出の段の 248〜288秒、本人が砦の北の柵の内
  //   〈主郭の裏 (0〜8,-87)〉に四十秒立ち、柵の外の門徒を的にしたまま弓を十七受け、南門へ出なかった）：南門の出口を示す間は、外曲輪の外〈柵の向こう〉の敵を的にせず
  //   出口へ歩く（bot の頭だけ・戦の数と強さは同じ・?k1224sx=0 で前）
  const sxOver = sortieWay === SORTIE_EXIT && e && !/[?&]k1224sx=0/.test(globalThis.location?.search || '') && !inPoly(SOTO_POLY, e.pos.x, e.pos.z);
  if (sortieWay && (!e || sxOver || !fieldWay && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > reach)) {
    inp.guardHold = false;
    botWalk(p, inp, sortieWay.x, sortieWay.z, 1, goTo);
    return;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    // 籠城中は門外の敵を追って味方の槍の列から飛び出さない。
    // 破れ口・北の空堀から砦の内へ入った門徒は、門を離れても詰めて払う（印の通り）。
    const raid = siege && (e.group === F.breachG || e.group === F.northClimb || !K1224BB_OFF && (e.group === F.fortSneak || e.group === F.fortSneak2));
    if (d > reach * 0.9 && botRoadClear(b, u.pos, e.pos) && (!holdingFort || raid || insideGate(e.pos) && e.pos.z <= GATE_REAR.z + 1)) inp.k.add('KeyW');
    // 構えたまま突くと払いになる。敵の隙に構えを解いてから突く。
    // 12/23 19:00 同じ持ち主：逆寄せの波の間に三秒突いていなければ、届く敵は隙を待たず突く（上の打ち手の口と同じ・?k1223nr=0 で前）
    const stuckE = !K1223NR_OFF && !!b._k780j?.wave && !b._k780j.done && p.cd < -3 && d < reach;
    patientStrike(p, inp, e, d, stuckE);
    if (stuckE && !inp.leftPressed && !p.pending && p.sta > p.maxSta * 0.35 && (p.weapon === 'sword' || p.weapon === 'spear')) {
      inp.guardHold = false;
      inp.leftPressed = (!canStrike || canStrike(p, e)) && (p.weapon === 'sword' || !p.guard && p.time - (p.guardOffT ?? -9) > 0.45);
    }
    return;
  }
  inp.guardHold = false;
  if (F.step === 1) {
    // 討取りのために遠い隊の中心を追わず、明智勢と救援の合流する門前を保つ。
    const q = RELIEF(b) && !b.G.lord ? lordBreakPin(b) : null;   // 12/14 足軽の後詰は信長の列に交じって門へ
    botWalk(p, inp, q ? q.x : T_GATE.x, q ? q.z : b.G.lord ? T_GATE.z + 7 : GATE_REAR.z, 1, goTo);
    return;
  }
  if (F.step === 2) { const q = K1224BB_OFF ? F.gz : breachPin(b, F.gz); botWalk(p, inp, q.x, q.z, 1.5, goTo); return; }
  // 11/16 K337：籠城の段の「西の柵の破れ口」「北の空堀を登る門徒」の印へ、遊ぶ人と同じく走って払う
  //   （前は門内の持ち場に留まり、籠城の二百五十秒で討ち取り0と数えていた）。
  if (siege && !lordSiege && u.hp >= u.maxHp * 0.5) {
    // 12/24 12:30 同じ持ち主：合流の段（F.step 2.75・regroup）も籠城と同じ頭で門内に留まり、破れ口の門徒（入り直す・続く）が十八m 先の長屋の脇に居ても立っていた（1157 の二本で段の討0）→ その二組も払いに行く（?k1224bb=0 で前）
    for (const R of [F.breachG, F.northClimb, ...(K1224BB_OFF ? [] : [F.fortSneak, F.fortSneak2])]) {
      if (!R || spent(R)) continue;
      const c = R.center();
      if (!inPoly(SOTO_POLY, c.x, c.z) && !inPoly(HON_POLY, c.x, c.z)) continue;
      botWalk(p, inp, c.x, c.z, 2, goTo);
      return;
    }
  }
  if (haradaOut) { botWalk(p, inp, SORTIE_EXIT.x, SORTIE_EXIT.z, 2, goTo); return; }
  if (lordSiege) {
    const q = b.def.missionPin?.(b) || lordBreakPin(b);
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 3) botWalk(p, inp, q.x, q.z, 2, goTo);
    return;
  }
  if (siege) {
    botWalk(p, inp, GATE_REAR.x, GATE_REAR.z, 1, goTo);
    // 持ち場に着いたら、門の外で組み合う門前の斬り合いへ向き直る（10/30：西の小屋の壁を見たまま待っていた）。
    if (Math.hypot(GATE_REAR.x - u.pos.x, GATE_REAR.z - u.pos.z) < 2.6) { inp.k.delete('KeyW'); p.yaw = Math.atan2(0.5 - u.pos.x, -33 - u.pos.z); }   // 味方の列に阻まれて二歩手前で止まる事がある
    if (inp.quickCmd === 'yari') p.yaw = 0;
    return;
  }
  // 北の囲みを味方が先に払った時も、本人は印へ進んで列へ加わる。
  if (F.step === 3 && F.last.every(spent)) {
    if (Math.hypot(u.pos.x - SORTIE_NORTH.x, u.pos.z - SORTIE_NORTH.z) >= 12)
      botWalk(p, inp, SORTIE_NORTH.x, SORTIE_NORTH.z, 3, goTo);
    else inp.guardHold = true;
    return;
  }
  // 城戸口の敵が払われた後は、深手でも印へ進んで口を押さえる。
  if (weak && (F.step === 3 || b.army.nearestEnemy(u, 10, canFight))) {
    // 退避札と同じ後列へ付く。別の隊の平均を追って案内から離れない。
    if (F.step === 3) {
      // 堀の外では門へ戻らず、東の道を南へ（上の退きと同じ・逆茂木に押し当たらない）
      if (u.pos.x >= 14 && !inPoly(SOTO_POLY, u.pos.x, u.pos.z)) botWalk(p, inp, SORTIE_EAST.x, Math.min(-30, u.pos.z + 12), 2, goTo);
      else botWalk(p, inp, F.fieldRest.x, F.fieldRest.z, 2, goTo);
      return;
    }
    // 近い味方の隊の後ろ（砦の側）へ付く。
    let best = null, bd = 1e9;
    for (const g of [F.saku, F.taki, F.nobu, F.ake, F.honjin.guard]) {
      if (spent(g)) continue;
      const c = g.center(), d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
      if (d < bd) { bd = d; best = c; }
    }
    if (best && !inPoly(SOTO_POLY, u.pos.x, u.pos.z)) { const [x, z] = botAround(u, best.x, best.z + 6); botWalk(p, inp, x, z, 2, goTo); return; }
  }
  if (F.step === 3) {
    // 一人で敵の本隊へ駆けず、先の段の味方と並んで当たる。味方が敵に組んだ所へ加わる。
    let q = null, qd = 1e9, mate = null;
    for (const g of [F.saku, F.ake, F.nobu, F.taki]) {
      if (spent(g)) continue;
      const c = g.center();
      if (!mate) mate = c;
      for (const x of F.last || []) {
        if (spent(x)) continue;
        const t = x.center(), d = Math.hypot(t.x - c.x, t.z - c.z);
        if (d < qd) { qd = d; q = x; mate = c; }
      }
    }
    if (inPoly(SOTO_POLY, u.pos.x, u.pos.z)) { botWalk(p, inp, FORT.x, FORT.z + FORT.r + 4, 1, goTo); return; }
    if (q && qd < 25) { const t = q.center(), [x, z] = botAround(u, t.x, t.z); botWalk(p, inp, x, z, 2, goTo); return; }
    // 11/28 07:55 UTC クラウド 天王寺砦の持ち主（act bot 3本とも打って出の段で行き先のピンへ届かず・描かずの跡 323〜351秒：
    //   ピンは列の先頭の三歩前 (42,-82→-110) へ進むのに、本人は後ろに残った一番手の隊の真ん中 (40,-56) で二十五秒立ち、六十m 内に敵0）：
    //   組んだ敵が近くに無い時は、遊ぶ人と同じくピン（列の先頭）へ進む。後ろの隊の真ん中へは寄せない
    { const w = sortieWaypoint(b); if (w && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) > 6) { botWalk(p, inp, w.x, w.z, 3, goTo); return; } }
    if (mate) { const [x, z] = botAround(u, mate.x, mate.z + 3); botWalk(p, inp, x, z, 3, goTo); return; }
  }
  if (F.step === 4 && F.kz) {
    // 城戸口の殿が先に動いても、砦を出るまでは堀沿いの道を通る。
    const exit = sortieWaypoint(b);
    if (exit) { botWalk(p, inp, exit.x, exit.z, 1, goTo); return; }
    const destination = kidoWaypoint(b);
    let [kx, kz] = botAround(u, destination.x, destination.z);
    // 11/22 クラウド 天王寺砦の持ち主（K582：信長で出陣の act bot が追撃の 248 秒に命満ちのまま馬で味方より二百歩先へ駆け、
    //   道を塞ぐ殿の門徒の中へ一人で入り十五秒で倒れた）：信長で出陣の追撃は、味方の先頭（一番北）の四歩後ろより先へ出ない（総大将は先手の後ろ）
    if (b.G.lord && !F.kidoCut) {
      let lead = null;
      for (const g of [F.saku, F.taki, F.nobu, F.ake]) if (g && g.units) for (const o of g.units)
        if (o.alive && !o.isPlayer && !o.fleeing && !o.woundOut && (!lead || o.pos.z < lead.pos.z)) lead = o;
      if (lead && kz < lead.pos.z + 4) { kz = lead.pos.z + 4; kx = lead.pos.x; }
      // 11/22 同（act bot 314秒：布を使い切った命十余りのまま追撃の道を北へ五十歩進み、城戸口から打って出た殿に討たれた）：
      //   深手（命六割より下）の間は先頭でなく一番近い味方の隊の八歩後ろに付いて進む
      if (weak) {
        let best = null, bd = 1e9;
        for (const g of [F.saku, F.taki, F.nobu, F.ake, F.honjin?.guard]) {
          if (spent(g)) continue;
          const gc = g.center(), d = Math.hypot(gc.x - u.pos.x, gc.z - u.pos.z);
          if (d < bd) { bd = d; best = gc; }
        }
        if (best && best.z + 8 > kz) [kx, kz] = botAround(u, best.x, best.z + 8);
      }
    }
    // 砦の出口と戦闘では歩き、長い追撃路では駆ける。息切れ時の歩きは本人の移動処理で扱う。
    // 殿を払った後も城戸口までは長い。敵が遠い追撃路では引き続き駆ける。
    inp.runHeld = Math.hypot(kx - u.pos.x, kz - u.pos.z) > 30 && (!e || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 15);
    botWalk(p, inp, kx, kz, 2, goTo); return;
  }
  botWalk(p, inp, c.x + 2, c.z + 4, 3, goTo);
};

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。塙直政は五月三日に討死・荒木は木津口の押さえ・顕如は本願寺の内。下間頼廉は城戸口の控えの陣の将（F.ehon）として出す。
tennoji.bushou = ['鈴木孫一'];
// 鈴木孫一は雑賀の鉄砲衆の頭。門前の斬り合いの群れではなく、砦の東の鉄砲の隊に馬上で付ける（11/4）。
// 11/19 cloud-05（歴史好きの見回り）：鈴木孫一（雑賀孫一）は天王寺の後も生きる（天正十年の雑賀の内紛まで『宇野主水日記』）。討たれず手傷で退く
tennoji.famous = [{ name: '鈴木孫一', g: /^本願寺の鉄砲衆$/, horse: true, mustLive: true }];
// 11/2 点付け「名札の重なり」：門の奥へ百歩以上見通すので、外で待つ後詰の将の名まで十枚が門の上に積み重なった。名札は近い五十五歩の内だけ。
tennoji.nameRange = 55;
// 命懸けの戦場（lethal.js・docs/lethal_howto.md。11/9 係A：本願寺の寄せと鉄砲）
tennoji.lethal = tennoji.lethal ?? true;
// K118（kaito 11/4 BO3「城・砦は攻める側も守る側も鉄砲と弓で次々に倒れる。どこから来るか分からない矢弾に怯える白熱」）：
//   共通の流れ矢玉（missile.js）を砦の戦だけ濃くする。そばの雑兵が倒れるのは六人まで・二十八秒おき → 十二人まで・十六秒おき、最初は三十秒。
tennoji.missile = tennoji.missile ?? { stray: 1.5, allyMax: 12, gap: 16, firstAlly: 30 };
export { tennoji };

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

// 10/31 点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所へ置いた乱戦と大軍が画面から外れた。
// 置き場を決め打ちにせず、本人の見る先（カメラから本人への向き）の前 8〜25m へ敵味方の組を寄せて斬り合わせ、
// その奥 30〜60m に旗の林立する敵の大軍（軽い作り）を置く。本物の兵は足さない。
// o：{ until（組を寄せる秒）, defMult, release(rt)（寄せ終えた後の後始末）, hostUntil, host（addDistantArmy の設定）, hostOk(x, z), meleeOk(x, z), meleeR, foes(rt), allies(rt) }
function frontRig(rt, dt, o) {
  const F = rt.flags, P = rt.player.u, cam = rt.camera, W = rt.world;
  if (!P?.alive || !cam || rt.over) return;
  const R = F.frontRig || (F.frontRig = { t: 0 });
  if ((R.t -= dt) > 0) return;
  R.t = 0.5;
  let fx = P.pos.x - cam.position.x, fz = P.pos.z - cam.position.z;
  const fl = Math.hypot(fx, fz);
  if (fl < 0.5) return;
  fx /= fl; fz /= fl;
  if (o.host && rt.t < (o.hostUntil || 120)) {
    // カメラは斬り合いの中で大きく振れる。大軍は本人の周り四方（90度おき）に置き、本人の歩みに付いて歩かせる
    //   （どちらを向いても、どれか一つが画面の奥に入る。向きが変わるたびに大軍を滑らせない）。
    if (!R.hosts) { R.base = Math.atan2(fx, fz); R.hosts = []; R.aims = []; R.px = R.pz = 1e9; }
    if (Math.hypot(P.pos.x - R.px, P.pos.z - R.pz) > 8) {
      R.px = P.pos.x; R.pz = P.pos.z;
      for (let k = 0; k < 4; k++) {
        const a = R.base + k * Math.PI / 2, s = rigSpot(W, P.pos, Math.sin(a), Math.cos(a), o.hostR || [46, 40, 52, 36, 58, 32], o.hostOk, false);
        if (s) R.aims[k] = { x: s.x, z: s.z, facing: Math.atan2(-s.fx, -s.fz) };
      }
    }
    for (let k = 0; k < 4; k++) {
      const at = R.aims[k];
      if (!at || R.hosts[k]) continue;
      const h = R.hosts[k] = W.addDistantArmy({ kind: 'spear', flagRate: .6, detailMiddle: 76, count: 130, w: 44, d: 14, ...o.host, seed: (o.host.seed || 1) + k, x: at.x, z: at.z, facing: at.facing, host: false });
      if (h?.army) {
        h.army.noWake = true;
        // 軽い兵は本人から六十歩の内を描かない。本人の周りの大軍だけ、その輪を狭める（近い所は本物の組が埋める）。
        if (h.army.U) h.army.U.uRealNear = { value: 24 };
        h.follow(() => (rt.t < (o.hostUntil || 120) ? R.aims[k] : null), { gap: 0, speed: 4 });
      }
    }
  }
  if (!o.foes) return;
  if (rt.t > (o.until || 45)) {
    // 寄せる間だけ崩れず討たれにくくした組を、元へ戻す（一度だけ）
    if (R.kept) { for (const [g, k] of R.kept) { g.noRout = k.noRout; g.defMult = Math.min(k.defMult ?? 1, g.defMult ?? 1); g.aggro = k.aggro; g.seekRange = k.seekRange; g.retreatOnly = k.retreatOnly; } R.kept = null; if (o.release) o.release(rt); }
    return;
  }
  const ok = (g) => g && g.count && !g.routed;
  const foes = o.foes(rt).filter(ok), allies = (o.allies ? o.allies(rt) : []).filter(ok);
  let M = null;
  R.kept = R.kept || new Map();
  for (const g of [...foes, ...allies]) {
    // 25秒の画面まで斬り合いが続くよう、寄せる間は崩れず討たれにくく（兵の数は変えない）
    if (!R.kept.has(g)) {
      R.kept.set(g, { noRout: g.noRout, defMult: g.defMult, aggro: g.aggro, seekRange: g.seekRange, retreatOnly: g.retreatOnly });
      g.noRout = true; g.defMult = Math.max(g.defMult || 1, o.defMult || 2.4); g.aggro = Math.max(g.aggro || 0, 10); g.seekRange = Math.max(g.seekRange || 0, 14); g.retreatOnly = false;
    }
    const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
    let eng = false;
    for (const u of g.units) {
      const t = u.target;
      if (u.alive && t?.alive && t.pos && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 6) { eng = true; break; }
    }
    const seen = d > (o.seenR?.[0] ?? 6) && d < (o.seenR?.[1] ?? 26) && dx * fx + dz * fz > d * 0.82;
    if (g._rig) {
      // 着いた・斬り合いになった：その場で打ち合う
      // 信長で出陣では采配が g.dest を空にする事がある（11/21 クラウド 天王寺砦の持ち主・en_left_probe lord:oda で落ちた）
      if (eng && seen || !g.dest || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 4) {
        g._rig = false; g.order = 'attack'; g.march = false; g.signalSerial = (g.signalSerial || 0) + 1;
        for (const u of g.units) if (u.alive) u.aiT = 0;
        continue;
      }
    } else if (seen || (g._rigAt || 0) > rt.t) continue;   // 見えない所で斬り合う組も、四秒おきに見る先へ寄せ直す
    M = M || rigSpot(W, P.pos, fx, fz, o.meleeR || [14, 12, 17, 10, 20], o.meleeOk, true);
    if (!M) return;
    const k = foes.includes(g) ? 2 : -2, x = M.x + M.fx * k, z = M.z + M.fz * k;
    if (g._rig && g.dest && Math.hypot(g.dest.x - x, g.dest.z - z) < 5) continue;
    g.order = 'move'; g.dest = { x, z }; g.march = false; g.path = null; g.onArrive = null; g.focus = null;
    if (g.anchor) { g.anchor.x = x; g.anchor.z = z; }
    g._rig = true; g._rigAt = rt.t + 4; g.signalSerial = (g.signalSerial || 0) + 1;
    for (const u of g.units) if (u.alive) u.aiT = 0;
  }
}
function rigSpot(W, p, fx, fz, rs, ok, walk) {
  for (const r of rs) for (const turn of [0, .2, -.2, .4, -.4, .6, -.6]) {
    const c = Math.cos(turn), s = Math.sin(turn), ax = fx * c + fz * s, az = -fx * s + fz * c;
    const x = p.x + ax * r, z = p.z + az * r, y = W.heightAt(x, z);
    if (Math.abs(y - p.y) > (walk ? 4 : 12) || W.inWaterAt?.(x, z) || ok && !ok(x, z)) continue;
    if (walk && W.walkable && !W.walkable(x, z, y)) continue;
    return { x, z, fx: ax, fz: az };
  }
  return null;
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more.js
import { odaMore, MORE as ODA_MORE } from './oda_more.js';
// 12/26 22:50 UTC クラウド 天王寺砦の持ち主（台帳 17551・K1497 kaito 12/06「何もしなくても段が進むのは不可」：act bot --mobile 2017 で続きの段5『門徒の殿』・段6『雑賀の鉄砲組』が
//   本人が足元の印に立ったまま討0 で刻限四十五秒の timeoutWin で済んだ）：天王寺・岡山・真田丸と同じ共通の killFirst（本人が一人討つまで刻切れを五十秒まで延ばす）・
//   nearKill（討つまで「近くに居た秒」で済ませない）・timeoutNoMark（討0 の刻切れは〔済〕無し）・npcTake（本人でない刃を三割五分＝味方が先に崩さない）・quietWin（〔済〕は終いの段だけ）。
//   敵の数・強さ・兵の出し入れは同じ。?k1226tkf=0 で前
if (!/[?&]k1226tkf=0(&|$)/.test(globalThis.location?.search || '') && ODA_MORE.tennoji) Object.assign(ODA_MORE.tennoji, { killFirst: 50, nearKill: true, timeoutNoMark: true, npcTake: 0.35, quietWin: true });
// 01/02 クラウド 天王寺砦の持ち主（K1497・act bot --mobile 描かず 0439-2 の POSLOG：段『雑賀の鉄砲組』で鉄砲組を味方が崩した後、共通の「残り」（b_depth task89More）が
//   城戸口の板塀の裏 (39,-484)・(29,-500) に組まれ、塀（KIDO.x−40〜＋36・口は KIDO.x±4 の八m だけ）に当たって三十秒より長く動かず、本人は討0 のまま百七秒『独り』で刻切れに済んだ）：
//   続きの段の寄せが塀の裏（KIDO.z＋6 より南）に組まれる時だけ、木戸の口の外 (KIDO.x, KIDO.z＋14) に組み直す（数・強さ・寄せ方・刻は同じ。塀の北は前のまま）。
//   口の内に組むと鉄砲組は塀の裏で間合いを取って留まり、本人が任務『木戸の内へ入るな』の内へ誘われた（0446-3）ので外にする。?k0102kb=0 で前
if (!/[?&]k0102kb=0(&|$)/.test(globalThis.location?.search || '') && ODA_MORE.tennoji) ODA_MORE.tennoji.foeBorn = (rt, from) => {
  if (!from || from.z >= KIDO.z + 6) return null;
  // 01/02 06時 クラウド 天王寺砦の持ち主（重さの帳 gate：口の外の一点 (KIDO.x, KIDO.z＋14) に組むと、本人の目の前に兵が湧き〈popOk＝共通の隠しに掛けない〉、
  //   同じ箱で交互の旧と比べ一コマ95% +14%（中央は −1%）・K1295「急に敵が現れる」にも当たる）：塀の外（木戸の口から南へ十四〜四十四m・東西±二十四m）で
  //   今の画面に映らない一番近い所に組み、そこから歩いて来る。どこも映る時は塀の裏のまま（前の通り＝共通の手に任せる）。組む時に一度だけ数十点を見る
  const W = rt.world;
  for (const dz of [14, 24, 34, 44]) for (const dx of [0, 12, -12, 24, -24]) {
    const x = KIDO.x + dx, z = KIDO.z + dz;
    if (W?.walkable?.(x, z) === false) continue;
    if (rt.camera && inViewSpot(rt, x, z, 8)) continue;
    return { x, z };
  }
  return null;
};
import { drainSteps, kMap, kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { buildCastlePlanK } from './castle_plan.js';
import { villageK, castleBoardFenceK, finalizeSimpleBatchK } from './props.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { campK } from './b_mid.js';
odaMore(tennoji, 'tennoji');
