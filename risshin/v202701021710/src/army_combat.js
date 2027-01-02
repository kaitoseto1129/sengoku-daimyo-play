import { K1489, allyKill } from './k1489_task.js';
import { UXR, UX } from './unit_x.js';
import { woundHit } from './wounds.js';
import { deathOf } from './unit_shape.js';
import { HIST_SV, histSurvives } from './hist_survive.js';   // 12/09 わ：戦で死んでいない将
import { shirizokuKill } from './shirizoku.js';
import { ikiSpare } from './busho_shini.js';   // 12/31 m1：侍の型の生き残る将は溺れ・失血でも倒れない
const K1393 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1393') : /[?&]k1393=0/.test(location.search));
// K1498（kaito 12/25「馬に乗ってる敵を一斬りで倒せてしまう。もう少し強くしていい」）：本人の刃・槍が騎馬の敵（馬上・馬を失って徒立ちになった者）に当たる一太刀は
//   命の三割四分まで（名の無い騎馬は三太刀＋馬への当たりで三〜五太刀）、名のある将は一割五分まで（五太刀より多い）。打たれた騎馬は本人へすぐ突き返し、馬を討たれて落ちる傷も浅い。
//   手柄の点・兵どうしの斬り合いは変えない。?try=1 の端末だけ・?k1498=0 で前
const K1498 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1498') : /[?&]k1498=0/.test(location.search));
// 12/30 クラウド aimi v1（K1756-126・紙 docs/specs/k1756_126_1230.md）：戦が付けた「本人の手で討たせたい」（takeNonPlayer）は、筋書きが討死と決めた後（_k708Doom の間）は効かせない。
//   道明寺の又兵衛は味方の傷 0 のまま討死の命を受け、K708 の待つ「本物の当たり」が毎秒来ても傷 0 で外れ扱いになり、命 1 で四十〜百秒 立ち続けて段が止まった（takeNonPlayer を使う戦は 59 本）。?v1doom=0 で前
const V1DOOM = typeof location === 'undefined' || !/[?&]v1doom=0(&|$)/.test(location.search);
//   もう一つの根は「とどめは本人に」の床（heroFinishCap・一割五分で最長百八十秒）。佐和山の宇多・鴫野の井上・諏訪原・道明寺が一人ずつ heroWaitS=0 で外していた → 筋書きが決めた者（any の印。一騎打ちの名指しは前のまま）は床も外す
const doomedNow = (t, time) => V1DOOM && !!t._k708Doom && t._k708Doom.any === true && t._k708Doom.until >= time;
const forHero = (t, time) => t.takeNonPlayer != null && !doomedNow(t, time);
const K0102HN = typeof location === 'undefined' || !/[?&]k0102hn=0(&|$)/.test(location.search);   // RS0102-30e 命の残る本人を筋書きの kill で倒さない
const K1227HW = typeof location === 'undefined' || !/[?&]k1227hw=0(&|$)/.test(location.search);
// 12/27 クラウド domyoji の持ち主 K1227NK（docs/specs/named_keep_1227.md）：K189『名のある将のとどめは主人公』を名乗る侍（type samurai・t.name）にも。?k1227nk=0 で前（busho・殿・総大将だけ）
const K1227NK = typeof location === 'undefined' || !/[?&]k1227nk=0(&|$)/.test(location.search);   // K189 の四十〜八十m の待ち百二十秒（heroFinishCap）
const hyp = (x, z) => Math.sqrt(x * x + z * z);   // 12/07 重さ：Math.hypot より軽い（比べる値は同じ）
const K1224SS = typeof location === 'undefined' || !/[?&]k1224ss=0(&|$)/.test(location.search);   // 12/24 倒れた幟の竿を両端の地面へ沿わせる（0 で前）
const K789B = typeof location === 'undefined' || !/[?&]k789b=0(&|$)/.test(location.search);   // K789 残り（組討ち・騎射・馬上の引き）。?k789b=0 で前
const K433_FOOT = typeof location === 'undefined' || !/[?&]k433foot=0(&|$)/.test(location.search);   // 12/19 K433：乗らない身の時は討った将の馬を留めない。?k433foot=0 で前
import { scriptedShotBlocked } from './projectile_cover.js';
import { spearReach } from './weapon_reality.js';
const K1212HQ2 = typeof location === 'undefined' || !/[?&]k1212hq2=0\b/.test(location.search);   // 12/12 クラウドし：笠の先作りを一コマ一つの形・重いコマは避ける
// 12/18 kaito 姉川（anegawa_bug_1218）：地面に黒い笠の欠けが浮いて転がっていた。落ちる笠はコードで組んだ古い頭の笠で、3D の兵の笠と合わず、坂に半ば埋まって欠けて見えた
//   （11/8 黒い円錐・11/19 黒い円盤・11/25 水に浮く・12/12 黒い三角と同じ根）。全戦で笠を落とさない（先作りもしない＝軽くなる）。?k1218hat=1 で前
const K1218HAT = typeof location !== 'undefined' && /[?&]k1218hat=1(&|$)/.test(location.search);
const F08HAT = typeof location === 'undefined' || !/[?&]f08hat=0(&|$)/.test(location.search);   // 12/12 F08：落とした陣笠を今の頭の場所へ（司令塔の判断で既定入り・関所 218 戦 通・?f08hat=0 で前）
const f08hatOn = () => (typeof window !== 'undefined' && window.__f08hat != null ? !!window.__f08hat : F08HAT);   // 同じコマの前後写真の道具（_f08_hat_ab）だけが window.__f08hat で切り替える
// 12/12 F53（耳川・厳島の見回り）：28m より遠くで落ちた弓は、遠くの兵の軽い弓（細い黒い線の弓と二本の弦）のまま地に残り、近づくと黒い線の人の形に見えた。
//   落とす時に近くの兵と同じ本物の和弓（src/yumi.js・読めている時だけ）へ替えてから寝かせる。形・色は手に持った近くの弓と同じ物。既定で入る（?f53yumi=0 で前）
// 12/27 文句の束3 の残り（骸の並びと山・kaito2）：はじめは ?try=1 か ?mk1228n=1 の陰。空いた所へ半歩（spreadFalls 7 戦）が戦ごとの旗だったのを、旗の無い戦の既定にも掛ける（落ちた長柄の向きを ±26 度に散らす案は、描いた写真で柄が ✕ に交わって見えたので外した）。向きのばらし（variedFalls）は数で根でなかったので触らない。道具は window.__apx.mk1228n でも入れる
// 12/29 kaito2：皆の既定へ（?mk1228n=0 で前）。今の main の描かず act 400 秒＝先の亡骸の 0.6m 内へ倒れた数 姉川 16／272→1／330・金ヶ崎と箕作は docs/status/monku_menu_1227.md 束3
const MK3N_Q = typeof location !== 'undefined' && !/[?&]mk1228n=0(&|$)/.test(location.search);
const K0102MZ = typeof location === 'undefined' || !/[?&]k0102mz=0(&|$)/.test(location.search);   // 01/02：浅瀬で討たれた兵の倒れ先は水の中も通す（下の空き探し）
const K0102SK = typeof location === 'undefined' || !/[?&]k0102sk=0(&|$)/.test(location.search);   // 01/02：坂の倒れ先は勾配で高さの差を許す（下の空き探し）
const mk3n = () => MK3N_Q || (typeof window !== 'undefined' && !!window.__apx?.mk1228n);
const F53YUMI = typeof location === 'undefined' || !/[?&]f53yumi=0(&|$)/.test(location.search);   // 12/12 司令塔の判断で既定入り（関所 全部の筋 通）・?f53yumi=0 で前   // 前後の比べの道具（_f53_yumi.mjs）は window.__apx.f53yumi でも入れる
// 12/27 kaito 21時「敵が1人・周りに味方が6人、攻撃し合ってるのに死なない」（docs/specs/death_root_1227.md）：?death1227=1 の時、名の無い兵どうしの斬り合いだけ刃の物差しを一つに戻す
//   （隊の刃の弱め dmgMult<1・固め defMult>1・defMultNpc・npcTakeMult<1 を掛けない）。本人の刃・本人が受ける刃・名のある将・構え物（門・柵）は今のまま。88 戦の allyDmg は書き換えない
//   12/27 16:30 UTC 数（紙の①）：既定のままでも囲まれた兵は中央 1.5〜2.5 秒で倒れていて、刃を戻しても変わらず（中央 2〜2.5 秒）、桶狭間の act bot が 356 秒で倒れた（一本）。
//   死なない敵の根は刃でなく K1489 の「残した敵」（k1489_task.js allyKill）だったので、刃の物差しは ?death1227dmg=1 の別の旗に分けた（?death1227=1 だけでは刃は前と同じ）
export const DEATH1227 = typeof location !== 'undefined' && /[?&]death1227dmg=1(&|$)/.test(location.search);
// 12/27 21:05 kaito「名の無い兵は一撃で倒れる（ワンキル）。一振り・一突きに 1〜2 秒。傷か死かの区別は要らない」：?death1227=1 の時、刃・槍が肉に入った名の無い兵はその一撃で倒れる（damage の一か所）。
//   受け・かわし・甲冑に止まった一撃は前のまま外れる。名のある将・本人・戦が命の下限や「本人の手で」と決めた者（hpFloor・takeNonPlayer・mustLive・invuln）は前のまま。?death1227ik=0 で一撃だけ切る
export const IK1227 = typeof location !== 'undefined' && /[?&]death1227=1(&|$)/.test(location.search) && !/[?&]death1227ik=0(&|$)/.test(location.search);
const K1231LS = typeof location === 'undefined' || !/[?&]k1231ls=0(&|$)/.test(location.search);   // 戦が弱めた味方の刃を、一撃・致命傷・玉の下限で抜けさせない（damage の weak）
// 01/02 iMac JPjoy（K1756-123b・紙 docs/specs/k0102_kata.md）：戦が組に付けた固め（g.defMultNpc>1・g.npcTakeMult<1＝本人でない者の刃だけ和らげる。敵も、守らせている味方の隊も）は strike の傷だけを割っていて、後ろの一撃（IK1227）・致命傷が命の全部まで引き上げていた。
//   damage の入口で組の固めを読み、刃の一撃は割合の見込みでだけ・致命傷は無しに（傷の量は触らない）。矢玉は g.missileCover・gunGuard の持ち場のまま。?k0102kt=0 で前
const K0102KT = typeof location === 'undefined' || !/[?&]k0102kt=0(&|$)/.test(location.search);
const kataWari = (g) => (g.defMultNpc > 1 ? 1 / g.defMultNpc : 1) * (g.npcTakeMult != null && g.npcTakeMult < 1 ? Math.max(0, g.npcTakeMult) : 1);
const K0101YK = typeof location === 'undefined' || !/[?&]k0101yk=0(&|$)/.test(location.search);   // 戦の命の止めを一撃が追い越さない（damage の中）
// 四回目：戦ごとの「本人の手で」（takeNonPlayer・58 本の戦が名の無い兵にも掛ける＝味方の刃を 3〜30% に削る三つ目の手）を、名の無い兵にだけ掛けない（?death1227=1&death1227tnp=1 の陰。名のある将は前のまま）
const TNP1227 = IK1227 && /[?&]death1227tnp=1(&|$)/.test(location.search);
const K829 = typeof location === 'undefined' || !/[?&]k829=0\b/.test(location.search);   // 12/07 kaito：兵どうしの打ち合いを速く（army_think.js と同じ）
import { officerBroken } from './officer.js';
import { ASSIST } from './battle_assist.js';
// Army の手法：当たりと打ち合い（damage・strike・landSwing・kill・手傷・得物を落とす・落馬）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { WOUND_FLOOR, bloodLv, HOUSE_NAME, SWING } from './units.js';
import { RIDE, bodyGeometry, MAT, makeWeapon, flexSpear, setBowDraw, kickSpear, litterMaterial } from './units_model.js';
import { lookKey, headOf } from './units_look.js';
import { lodSwap, muddyFlag } from './units_flags.js';
import * as THREE from 'three';
const B2K = typeof location === 'undefined' || !/[?&]b2blood=0(&|$)/.test(location.search);   // youken B2 の血の噴き（?b2blood=0 で前）
// K682（kaito 11/25 流血・負傷の要件書 6・7・17・24）：血の出方を得物ごとに分ける。打撃・馬・転倒・石は血を出さず（頭だけ少し）、
//   鉄砲は爆ぜず小〜中の飛沫と衣の染み・矢は小さく、討ち取りの二度目の噴き（B2）は斬った刀だけ・槍は小〜中。?k682=0 で前
const K682 = typeof location === 'undefined' || !/[?&]k682=0(&|$)/.test(location.search);
const K682_BLUNT = new Set(['charge', 'blunt', 'ram', 'rock', 'trample', 'slam', 'butt', 'fall']);
// K682 要件書9（12/05 クラウドし）：動脈の出血。首・脇（肩）・上腕の内・太腿の付け根へ刃の深手の時だけ、極めて稀に心拍に合わせ二〜五度、弱まりながら噴く。?k682art=0 で前
const K682ART = K682 && (typeof location === 'undefined' || !/[?&]k682art=0(&|$)/.test(location.search));
const K682ART_PART = new Set(['neck', 'shoulder', 'arm', 'thigh']);
import { moraleDeath, moralePlayerFight, groupHead, yariHolds, yariShaken } from './army_morale.js';
import { lethalBlow, lethalDeath } from './lethal.js';
import { missileHit, missilePlayerAfter } from './missile.js';
import { GENERALS, TYPES, HOUSE_POWER } from './units_data.js';
const K808 = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);   // 12/08 家の強さの比・鉄砲の近い斬り合いの弱さ
import { INTERIOR_WALLS, interiorBlocked, interiorSwingScale } from './shironaka.js';
import { markArmor } from './armor_wear.js';
import { groundAt, deckAt } from './floors.js';
import { S } from './settings.js';
import { slopeLitter as alignLitter, contactLitter, flattenLitter, seatLitterAxis } from './army_ground.js';
import { yariMatch, yariClash } from './yari_awase.js';
import { frontlineMelee } from './frontline_density.js';
import { hontouTaken } from './hontou_balance.js';
import { playerMeleeSlot, playerHitLimit, shiniMae } from './player_pressure.js';
import { k708Gate, k708Note, k708Doomed, realHit } from './k708_real_death.js';
let F75_MESH = true; try { F75_MESH = new URLSearchParams(location.search).get('f75mesh') !== '0'; } catch (e) {}   // 12/19 F75：長宗我部 c15 で数回に一度、形・押し戻しの無い物に当たって落ちる。12/24 全戦の通しで今も落ちたので既定を入に（?f75mesh=0 で前）
import { k786Kill } from './gore_k786.js';
const MK13P = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227n') || typeof location !== 'undefined' && /[?&]mk1227n=1(&|$)/.test(location.search);   // 12/27 文句の束13：組の討死の歩み（subSpare）
const MK13OFF = typeof location !== 'undefined' && /[?&]mk1227n=0(&|$)/.test(location.search);
import { k537Float } from './k537_float.js';
import { F92SHINU } from './f92.js';
const K782_PULL = typeof location === 'undefined' || !/[?&]k782=0(&|$)/.test(location.search);   // K782：?k782=0 で抜く音を止める
const DULL_BLADE = new WeakMap();   // 地に落ちた刀の曇らせた材質（元の材質ごとに一つ）

// 当たりごとに作らない、技と部位の固定表。
const HIT_DURATION = { flinch: 0.25, recoil: 0.5, side: 0.55, stumble: 0.55, kneel: 1.3 };
const ARMOR_STOP = { thrust: 0.42, charge: 0.25, tsuki: 0.4, kesa: 0.55, gyaku: 0.55, yoko: 0.55, slam: 0.3, sweep: 0.5, arrow: 0.55, gun: 0.06, butt: 0.6 };
const KOTE_VARIANTS = [3, 3, 1, 3, 0, 3];
const EMPTY_LOOK = {};
// 結果は読むだけの固定表。別の兵への当たりでも内容を上書きしない。
const HIT_ZONES = {};
for (const part of ['head', 'neck', 'shoulder', 'torso', 'arm', 'thigh', 'leg']) {
  HIT_ZONES[part] = {};
  for (const res of ['flesh', 'armor', 'gap']) HIT_ZONES[part][res] = Object.freeze({ part, res });
}

// 地形で列が乱れている間は、槍をそろえた隊の強みを使えない。
function formationReady(g, time) { return g.formLoose == null || time - g.formLoose >= 1.5; }

// 倒れる時だけ経路を調べる。二本の入れ物を共有し、描画中の壁探索は増やさない。
const fallFrom = new THREE.Vector3(), fallTo = new THREE.Vector3();
function fallTravelScale(army, from, dx, dz) {
  const length = hyp(dx, dz);
  if (length < 0.001) return 1;
  fallTo.set(from.x + dx, from.y, from.z + dz);
  if (!army.wallBetween(from, -1, fallTo)) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 5; i++) {
    const mid = (lo + hi) * 0.5;
    fallTo.set(from.x + dx * mid, from.y, from.z + dz * mid);
    if (army.wallBetween(from, -1, fallTo)) hi = mid;
    else lo = mid;
  }
  return Math.max(0, lo - 0.15 / length);
}

// Army の手法（units.js の class Army に足す）
export const ArmyCombat = {

  // ---------------- ダメージ ----------------
  // opts：kind 技（thrust 突き・slam 叩き・sweep 払い・kesa/gyaku/yoko 斬り・tsuki 刀の突き・charge 騎馬の突き・butt 台尻・arrow 矢・gun 弾）、
  //       pierce 構えで防げない、out 振りの記録（res に 'hit'|'armor'|'block' を書く）、y 当たった高さ、d 撃った遠さ
  damage(t, amount, src, opts = {}) {
    // 12/31 iMac JPjoy：戦が rt.army.damage を包んで「本人の相手への味方の刃」を弱めた割合（元の傷は opts.raw）。下の玉の下限・致命傷・一撃（IK1227。index.html が既定で入れる）で抜けないようにする。名のある将は外す（筋書きの討死が遅れる。森部の両将）。?k1231ls=0 で前
    const weak = K1231LS && opts.raw > 0 && amount < opts.raw * 0.6 && src && !src.isPlayer && t && !t.isPlayer && !t.name && t.team !== this.playerUnit?.team ? amount / opts.raw : 1;
    if (globalThis.__lsLog && opts.raw > 0 && amount < opts.raw * 0.6 && src && !src.isPlayer && t && !t.isPlayer && !t.name && t.team !== this.playerUnit?.team) globalThis.__lsLog.n++;   // 量る道具（k1231_ls_probe.mjs）が置いた時だけ
    // K317 一騎打ちのオンライン：相手の分身への一撃は、ここで傷にせずホストの決め（net_duel.js）へ回す
    if (t?.netDuel) { t.netDuel(amount, src, opts); if (opts.out) opts.out.res = 'miss'; return; }
    // 12/19 F75：反対側で遊ぶ戦の「本人の代わり」（k14/side.js 等の shMe の ghost）は段を進める物差しで、斬られない（形も押し戻しも無い）。狙われても傷にしない（?f75mesh=1・既定は切）
    if (F75_MESH && t?.isGhost) { if (opts.out) opts.out.res = 'miss'; return; }
    // 12/11 クラウドし（kaito_play_1211 の5「始まる前から両軍の数が減る」）：進軍の序（march_prologue.js・戦の時計が止まる間）は、本人と本人へ向かう一撃のほかは傷にしない
    //   （稲生の物見の小競り合い・遠くの備の斬り合いで、序の間に兵が倒れ、戦が始まる時に両軍の数が減っていた）。?k1211_5=0 で前
    if (this._proCalm && !t?.isPlayer && !src?.isPlayer) { if (opts.out) opts.out.res = 'armor'; return; }
    // K613（kaito 11/22「全然修羅じゃない。本陣も信長も一瞬で討ち取れた」）：厳しい本陣の総大将（match.js honjinWall が isTaisho='k613' を立てる＝上級・修羅の相手・対戦）には、
    //   旗本が身代わりに入る。旗本の本物が四分の一より多く残り、総大将の三・五m 内に手の空いた旗本が居る間は、本人の一撃をその旗本が受ける
    //   （総大将の HP・本人の強さは触らない。旗本を崩さないと総大将へ届かない＝pvp_rules の hatamotoBroken と同じ割合）
    if (t?.isTaisho === 'k613' && src?.isPlayer && t.group && !t.group.routed) {
      const g = t.group;
      if (g.count > Math.max(4, (g.initial || g.count) * 0.25)) {
        let w = null, wd = 3.5;
        for (const o of g.units) { if (o === t || !o.alive || o.gone || o.fleeing || o.downed || o.woundOut || o.isPlayer) continue; const d = hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z); if (d < wd) { wd = d; w = o; } }
        if (w) { w.target = src; t = w; g._k613Shield = (g._k613Shield || 0) + 1; }
      }
    }
    // K629 ⑪（kaito 11/22「撃ち取りが簡単すぎる」）：諸大名戦の敵将の守り（match.js が taishoU.dmgTakenK を立てる。他の戦には無い）
    if (t?.dmgTakenK && amount > 0) amount *= t.dmgTakenK;
    // K708：筋書きが『討つ』と決めた者へ、決めた撃ち手・斬り手の本物の当たりが来た時だけ、その一撃で討つ（k708_real_death.js）
    if (t?._k708Doom && amount > 0) amount = k708Doomed(this, t, src, amount);
    if (t?.isPlayer) t.hitIncoming = opts.incoming || null;
    // 11/19 cloud-05（歴史好きの見回り：三方ヶ原で酒井忠次・内藤昌豊が討たれた）：戦の定義の survives（その戦を生き延びる将の名）は、初めて打たれた時に mustLive にする
    //   （軍勢を組む共通の作りから出る将にも、一人ずつ印を付けずに効かせる。刃で倒れず手傷で退く）
    if (t?.name && !t.isPlayer && t.mustLive === undefined && (HIST_SV ? histSurvives(this.world?.def, t) : this.world?.def?.survives?.includes(t.name))) t.mustLive = true;   // 12/09 わ：戦で死んでいない将の表も（hist_survive.js）
    // 「少し前からやり直す」の直後は数秒、倒されない（すぐ死んで操作できないのを防ぐ）
    if (t?.isPlayer && (t.graceUntil || 0) > this.time) { if (opts.out) opts.out.res = 'armor'; return; }
    // この局面を易しくした時（battle_assist.js）：本人の受ける傷を二割減らす
    if (t?.isPlayer && this[ASSIST]?.easy && amount > 0) amount *= 0.8;
    // 戦が決めた「本人の手で討たせたい将」（t.takeNonPlayer）：本人でない者からの傷だけを和らげる（今福の守将 11/18）
    if (t && forHero(t, this.time) && src && !src.isPlayer && amount > 0) { if (IK1227 && !t.name && !t.isPlayer) this._tnpN = (this._tnpN || 0) + 1; if (!(TNP1227 && !t.name && !t.isPlayer && !t.isTaisho)) amount *= t.takeNonPlayer; }
    if (!t?.alive || t.gone || !Number.isFinite(amount) || amount <= 0) { if (opts.out) opts.out.res = 'miss'; return; }
    // K1393（kaito 12/23「敵が強すぎるから、2斬りとかで倒せるくらいに調整してほしい」）：本人の一撃は、名の無い兵（将・総大将・柵や門でない者）へは命の六割を下回らない。
    //   全戦共通。二太刀で倒れる（鎧の減りは後で掛かるので三太刀の時もある）。?k1393=0 で前
    if (K1393 && src?.isPlayer && !t.isPlayer && !t.struct && !t.isStruct && !t.name && !t.isTaisho && !t.mustLive && !t._k708Doom && amount > 0) amount = Math.max(amount, (t.maxHp || t.hp || 0) * 0.6);
    // 上限に達した連打で、傷がなくてもよろめき続けることを防ぐ。
    if (t.isPlayer && playerHitLimit(this, t, 1, src, opts.kind, false) <= 0) {
      if (opts.out) opts.out.res = 'miss'; return;
    }
    if (!t.isStruct && src?.pos && !src.isStruct) {
      const kind = opts.kind || 'thrust';
      const spear = kind === 'thrust' && (src.wpnKind || src.lookWeapon || src.weapon) === 'spear';
      // 矢弾は飛ぶ線で壁に当たる。上下の階の近接制限を撃ち下ろしには使わない。
      const ranged = kind === 'arrow' || kind === 'gun';
      // 徒歩・騎馬とも、傷を渡す直前の実際の距離で確かめる。
      // 振り始めてから馬で離れた相手へ、古い間合いの一撃を通さない。
      if (t.isPlayer && !ranged && !opts.yaguraDrop) {
        const reach = (src.wpnKind || src.lookWeapon || src.weapon) === 'spear' ? spearReach(src, kind) : src.reach;
        const limit = reach + (t.bodyRadius || 0.3) + (kind === 'charge' ? 0.9 : 0.4);
        if (!Number.isFinite(limit) || hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) > limit) {
          if (opts.out) opts.out.res = 'miss';
          return;
        }
      }
      if (!ranged && !opts.yaguraDrop && (((src.naka || t.naka) && Math.abs(src.pos.y - t.pos.y) > 1.8) || interiorBlocked(INTERIOR_WALLS, src.pos, t.pos, spear))) {
        if (opts.out) opts.out.res = 'miss';
        return;
      }
      if (!ranged && !opts.yaguraDrop) amount *= interiorSwingScale(INTERIOR_WALLS, src, kind);
      // 飛ぶ玉を作らない筋書きの一斉射も、的の手前の竹束・塀・柵で止まる（kaito 十四3）。飛ぶ玉と矢（opts.incoming あり）は飛ぶ筋で調べ済み
      if (ranged && !opts.incoming && !opts.noCover) {
        const c = scriptedShotBlocked(this, src, t);
        if (c) { const cl = hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) || 1; this.projectileImpact(c.x, c.y, c.z, c.type, (src.pos.x - t.pos.x) / cl, (src.pos.z - t.pos.z) / cl); if (opts.out) opts.out.res = 'cover'; return; }
      }
    }
    // 振りかぶりを通らない踏み当たりにも、背後の初撃の予告を先に出す。
    if (t.isPlayer && src?.pos && !src.isStruct && src.team !== t.team && opts.kind !== 'gun' && opts.kind !== 'arrow') {
      if (src.playerQueue || !playerMeleeSlot(this, src)) { if (opts.out) opts.out.res = 'miss'; return; }
      this.rearWindup(src, t);
      if (src.rearGraceUntil > this.time) { if (opts.out) opts.out.res = 'miss'; return; }
    }
    if (!t.isStruct && t.group && t.group.formation === 'yari') yariShaken(this, t, src, opts.kind);
    // 同じ側の人への一撃は止める。誤射を扱う戦の矢玉と、選んで打つ味方の馬だけは別。
    if (!t.isStruct && src && !src.isStruct && src.team === t.team && src !== t &&
      !(this.world.def.friendlyProjectiles && (opts.kind === 'gun' || opts.kind === 'arrow')) &&
      !(src.isPlayer && this.playerUnit === src && t.name && t.invuln && this.mayWound(t, src) && opts.selectedAlly)) {
      const kind = opts.kind || 'thrust';
      if (!t.isPlayer && t.mounted && t.horse && !t.invuln && kind !== 'gun' && kind !== 'arrow') {
        this.horseDamage(t, amount, src, kind); if (opts.out) opts.out.res = 'hit';
      } else if (opts.out) opts.out.res = 'miss';
      return;
    }
    // 深手の体への追撃は、新しい死体を作らず討死へ移す。
    if (t.dying) { if (src?.isPlayer) t.heroHitAt = this.hooks?.now?.(); this.finishAid(t, false); if (opts.out) opts.out.res = 'hit'; return; }
    // 本陣前の備えが残る間は、旗本が大将への一撃を防ぐ。史実の手傷とは別に扱う。
    // 12/04 youken D1（kaito「攻撃しても大将が傷を受けないのもおかしい。当たったら効く・ただし旗本に守られて近づけない」・全戦）：
    //   本人の一撃は、大将の五m 内に手の空いた同じ組の兵が居ればその兵が割って入って受ける。居なければ大将に通る
    //   （史実で生き延びる大将は invuln・mustLive の下限で手傷を負って退く＝討たれはしない）。本人でない者の一撃は今まで通り旗本が防ぐ
    if (t.campProtected) {
      let w = null;
      if (src?.isPlayer && t.group) {
        let wd = 5;
        for (const o of t.group.units) { if (o === t || !o.alive || o.gone || o.fleeing || o.downed || o.woundOut || o.isPlayer || o.name) continue; const d = hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z); if (d < wd) { wd = d; w = o; } }
      }
      if (!src?.isPlayer) { if (opts.out) opts.out.res = 'armor'; return; }
      if (w) { w.target = src; t = w; }
    }
    // 12/25 遅れた討死（battle.js onKill の ownHitT）：本人が最後に当てた刻を覚える。深手・失血・後の味方の一撃で後から死んでも、手を下した刻はここ
    if (src?.isPlayer) t.heroHitAt = this.hooks?.now?.();
    const out = opts.out;
    if (t.isStruct) {
      // 束22：柵（柵・木戸）は、手に斧・掛矢を持つ兵（u.weapon が'axe'か、o.axeShare の割で決まる兵）が打つと損2倍
      let mul = 1;
      if (src && /柵|木戸/.test(t.name || '')) {
        const isAxe = src.weapon === 'axe' || (t.axeShare > 0 && ((src.id || 0) % 100) < t.axeShare * 100);
        if (isAxe) mul = 2;
      }
      t.hp -= amount * mul * (1 - (t.armor || 0));
      t.hitT = this.time;
      if (out) out.res = 'hit';
      // 門は丸太の重い音（wood）、柵・塀は乾いた打つ音（knock）
      if (Math.random() < 0.5) this.play(/門/.test(t.name || '') ? 'wood' : 'knock', t.seg ? { x: (t.seg[0] + t.seg[2]) / 2, z: (t.seg[1] + t.seg[3]) / 2 } : { x: t.x, z: t.z }, /門/.test(t.name || '') ? 1 : 0.8);
      if (this.hooks.onStructHit) this.hooks.onStructHit(t, src);
      if (src && src.pos) t.hitFrom = { x: src.pos.x, z: src.pos.z };
      this.structWear(t);
      if (t.hp <= 0) { t.alive = false; t.hp = 0; this.structFall(t); if (this.hooks.onStructDestroyed) this.hooks.onStructDestroyed(t); }
      return;
    }
    // 史実で生き延びる武将（invuln）：遊び手の一撃だけは通る。ただし体力は最大の 35% で止まり、そこで手傷を負って退く。
    // 味方の兵や筋書きの弾は今まで通り甲冑で弾く（勝手に史実が崩れないように）
    if (t.invuln && !this.mayWound(t, src)) { if (out) out.res = 'armor'; return; }
    // K789 7 組討ちは第三者に割り込まれる：組んだ相手でない者の一撃が通ったら、二人は離れる（kumiEnd は army_think.js）
    if (t.kumi789 && K789B && t.kumi789.o !== src && this.kumiEnd) this.kumiEnd(t, 'cut');
    // 切岸を登る間・堀の底は受ける損が増える（堀の底は打つ者が 1.5m 以上高い時だけ。army_move の steer が置く。束21）
    if (t._tdef > 1 && (!t._tdefHigh || (src && src.pos && src.pos.y - t.pos.y >= 1.5))) amount *= t._tdef;
    const kind = opts.kind || 'thrust';
    // 坂の上から攻める方が強い（kaito 11/1「地形が効く」）：打つ者が 1.2m 以上高ければ損を一割五分増し、低ければ一割減らす。
    if (src && src.pos && t.pos && kind !== 'gun') { const dy = src.pos.y - t.pos.y; if (dy >= 1.2) amount *= 1.15; else if (dy <= -1.2) amount *= 0.9; }
    if (src?.armWound > 0 && kind !== 'gun' && kind !== 'arrow') amount *= 1 - src.armWound;
    // 自分の組の形の強み。並び直し中・潰走中には効かない。射撃には突撃の力を乗せない。
    const sg = src && src.group, tg = t.group;
    const melee = kind !== 'gun' && kind !== 'arrow';
    const weakM = K0102KT && melee && src && !src.isPlayer && t && !t.isPlayer && !t.name && t.group ? weak * kataWari(t.group) : weak;   // 組の固めも掛けた刃の割合（一撃と致命傷だけが読む）
    // 12/13 クラウド 天王寺砦の持ち主：柵と土塁の陰で守る組は、本人でない者の矢玉を減らせる（g.missileCover・既定なし＝どの戦も変わらない）
    if (!melee && tg && tg.missileCover && !src?.isPlayer) amount /= tg.missileCover;
    // 近接の傷は実際の武器の間合い内だけ。古い狙いや筋書きから遠い斬撃を通さない。
    if (melee && t.isPlayer && src?.pos && !src.isStruct && hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) > Math.min(4.5, src.reach + 0.6)) { if (out) out.res = 'miss'; return; }
    // 踏み当たりなど、振り出しを通らない近接攻撃も同じ二人枠と反撃の間を守る。
    if (melee && t.isPlayer && src && !src.isStruct) {
      if (this.playerCounterUntil > this.time || !(src.playerMeleeUntil > this.time) && this.playerAttackers >= (this.playerAtkMax || 2)) { if (out) out.res = 'miss'; return; }
      if (!(src.playerMeleeUntil > this.time)) { this.playerAttackers = (this.playerAttackers || 0) + 1; src.playerMeleeUntil = this.time + 0.9; }
    }
    // 地面の高低だけを見る。馬上の高さを坂の利に数えない。
    if (melee && src?.pos && !src.isStruct) {
      const rise = src.naka || t.naka ? src.pos.y - t.pos.y : this.world.heightAt(src.pos.x, src.pos.z) - this.world.heightAt(t.pos.x, t.pos.z);
      amount *= 1 + Math.max(-0.22, Math.min(0.3, rise * 0.16));
    }
    if (melee && sg && formationReady(sg, this.time) && sg.isPlayerSquad && sg.formation === 'gyorin' && sg.order === 'attack' && !sg.routed && !src.fleeing && !(sg._reformT > this.time)) amount *= 1.2;
    if (melee && tg && formationReady(tg, this.time) && tg.isPlayerSquad && tg.formation === 'ring' && tg.order === 'hold' && !tg.routed && !t.fleeing && tg.morale >= 45 && !(tg._reformT > this.time)) amount *= 0.75;

    // どちらから打たれたか（打たれた者の向きから見て）。side：右から 1、左から -1
    let from = 'front', side = Math.random() < 0.5 ? 1 : -1;
    if (src && src.pos) {
      const dx = opts.incoming ? -opts.incoming.x : src.pos.x - t.pos.x, dz = opts.incoming ? -opts.incoming.z : src.pos.z - t.pos.z, d = hyp(dx, dz) || 1;
      const fw = (dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / d;
      const rt = (dx * Math.cos(t.heading) - dz * Math.sin(t.heading)) / d;
      side = rt >= 0 ? 1 : -1;
      from = fw > 0.5 ? 'front' : fw < -0.45 ? 'back' : side > 0 ? 'right' : 'left';
    }
    // 長柄の正面同士は、体より先に柄を叩く。押し下げられた後の一撃は通常の傷になる。
    if (kind === 'slam' && !opts.pierce && yariClash(this, src, t, out)) {
      kickSpear(src.wpn, 4); kickSpear(t.wpn, -4);
      return;
    }
    // 受けが続き過ぎない：正面から2回連ねて受けたら、3回目は受けない（横・後ろからは受けられない。連ねた数は当たれば0に戻る）
    const closeHit = melee && src?.isPlayer && t.team !== src.team && t.type === 'ashigaru' && !t.name && !t.invuln &&
      hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) <= 4 && kind !== 'butt';
    const blkOk = !closeHit && from === 'front' && !(t._blkStreak >= 2);
    // 一騎打ち：敵将は受けて打ち合い、ときに鍔迫り合いになる。隙を突いた一撃は深く入る（正面からだけ。横・後ろは素通し）
    if (this.duel && t === this.duel.foe && src && src.isPlayer && kind !== 'gun' && kind !== 'arrow' && blkOk) {
      const D = this.duel;
      if (D.openT > this.time) {
        amount *= 1.7; D.openT = 0;
        if (this.time > (D.cheerT || 0)) { D.cheerT = this.time + 4; this.play('shout', src.pos, 0.7); }
      } else if (!opts.pierce && !t.atk && !t.swing && !D.bind && this.time > D.naT && !(t.stagger > 0)) {
        if (this.time > D.bindCd && Math.random() < 0.25) {
          // 鍔迫り合い：刃と刃が噛み合い、押し合う（0.9 秒。押し勝った方が相手を崩す）
          D.bindCd = this.time + 6; D.bind = { t: 0.9 };
          t.atk = null; t.swing = null; t.stagger = 0.9;
          t.bindPoseT = this.time + 0.9;
          this.clashAt(src, t); this.play('parry', t.pos, 1);
          if (out) out.res = 'block';
          t._blkStreak = (t._blkStreak || 0) + 1;
          return;
        }
        // 12/05 クラウド一宮：戦の定義が一人の将に duelBlockP（一騎打ちの受けの割合・既定 0.3）を付けた時はそれを使う
        if (this.time > D.blockCd && Math.random() < (t.duelBlockP ?? 0.3)) {
          // 受け：打ち合いの金の音と火花。半歩下がる
          D.blockCd = this.time + 1.1; t.guardFlash = 0.3; t.guarding = 0.6; t.cd = Math.min(t.cd, 0.35);
          this.clashAt(src, t); this.play('clash', t.pos, 0.8);
          const dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, dl = hyp(dx, dz) || 1;
          t.push.x += dx / dl * 1.4; t.push.z += dz / dl * 1.4;
          if (out) out.res = 'block';
          t._blkStreak = (t._blkStreak || 0) + 1;
          return;
        }
      }
    }
    // 騎馬武者を狙った弾・矢・穂先が、大きな的の馬に当たることがある：馬の体力が減り、尽きれば倒れて
    // 乗り手は生きたまま投げ出される（本人は除く。名のある武将も馬を失えば落馬する）
    // 11/8 kaito：名のある（討たれない）敵将でも、本人が馬を狙えば馬は傷つき倒れて将は落ちる。味方の鉄砲も同じ
    // 11/18 K365（杭瀬川の bot「島左近・明石全登に当たっても命が減らない」）：馬の倒れない将（討たれない名のある将）は、
    //   本人の突きの六割が倒れない馬へ逸れて何も起きなかった。その将へは馬へ逸らさず、乗り手に当てる（手傷で退くのは今まで通り）
    //   11/20 K468 クラウド k365-cloud-40（kaito「武将の HP が刺しても減らない」三方ヶ原の小山田・勝頼）：史実で生き延びる将（mustLive）も同じ。
    //   本人の突きの半分ほどが馬へ逸れて、将の命の棒が動かなかった
    if (t.mounted && t.horse && !t.isPlayer && (!t.invuln || this.horseFoe(t, src, kind)) && !((t.invuln || t.mustLive && src?.isPlayer) && t.name && !t.mortalHorse)) {
      const hc = (kind === 'gun' || kind === 'arrow') && opts.y != null ? (opts.y < t.pos.y + RIDE.y ? 1 : 0) : this.horseHitChance(t, src, kind);
      if (hc > 0 && Math.random() < hc) {
        if (out) out.horse = t.horse;
        this.horseDamage(t, amount, src, kind);
        if (out) out.res = 'hit';
        return;
      }
    }
    const missile = kind === 'gun' || kind === 'arrow';
    if (t.isPlayer && t.mounted && missile && opts.y != null && opts.y < t.pos.y + RIDE.y && this.hooks.playerDamage) {
      if (out) out.horse = t.horse;
      t.hitHorse = true; t.hitKind = kind; this.hooks.playerDamage(amount, src);
      if (out) out.res = 'hit';
      return;
    }
    const missileZone = missile || t.isPlayer ? this.hitZone(t, kind, src, opts) : null;
    // 本人の甲冑にも矢と弾は止まる。止まった弾は小さな打撲だけ。
    if (t.isPlayer && missile && missileZone && missileZone.res === 'armor') {
      t.hitPart = missileZone.part; t.hitKind = kind; t.hitArmor = true; t.hitIncoming = opts.incoming || null;
      const bruise = Math.min(amount * 0.08, t.maxHp * 0.04);
      const taken = playerHitLimit(this, t, this.hooks.playerDamage ? this.hooks.playerDamage(bruise, src) : bruise, src, kind);
      woundHit(t, Math.max(0, taken), missileZone.part, side, kind, true, this.world, src);
      // 12/13 クラウド 木津川口（徳川編）の持ち主（act bot --mobile 2355 の一本・608秒で倒れた〔失〕）：甲冑に止まった玉の打撲だけ戦の命の下限（hpFloor）を通らず、
      //   続きの段の下限一割二分の下で 19→14→10→6→3→0 と削られて倒れた。肉に入った玉・刃と同じく下限で止める。?k1213bf=0 で前
      const bf = t.hpFloor > 0 && !(typeof location !== 'undefined' && /[?&]k1213bf=0\b/.test(location.search)) ? Math.max(0, t.hp - t.maxHp * t.hpFloor) : Infinity;
      t.hp = Math.max(0, t.hp - Math.min(bf, Math.max(0, taken)));
      t.hitArmor = false; t.lastHitT = 0;
      if (out) out.res = 'armor';
      this.armorSpark(t, src, missileZone.part, kind);
      return;
    }
    if (t.isPlayer && this.hooks.playerDamage) {
      t.hitPart = missileZone ? missileZone.part : null; t.hitIncoming = opts.incoming || null;
      t.hitKind = kind;   // 何で打たれたか（player.js の takeDamage が弾の重さを見る）
      // 構えて受けた：刃と刃（柄）が当たって火花
      if (t.guard && from === 'front' && src && !src.isStruct && kind !== 'gun' && kind !== 'arrow') { this.clashAt(src, t); if (out) out.res = 'block'; }
      amount = this.hooks.playerDamage(amount, src);
      if (melee && src) { src.rearParryUntil = 0; src.rearWarned = false; }
      if (amount <= 0) { if (out) out.res = t.guard ? 'block' : 'miss'; return; }
    }
    // 敵も正面からの攻撃は構えて防ぐことがある（薙ぎ・溜め突き・反撃・背後からは防げない）
    // 総大将・殿（isTaisho）は、配下（isSub・isTomo）の攻撃にも受けて応じる（旗本だけでなく本人も手強い）
    const bossVsAlly = (t.isTaisho || t.isOfficer) && src && (src.isSub || src.isTomo);
    // 兵どうし（本人の絡まない斬り合い）も、正面の一撃を柄や刀で受けて打ち合う。一合で決まらず、火花と金の音が続く激戦にする。
    const ranks = !missile && src && !src.isPlayer && !src.isStruct && !t.isPlayer && !t.isStruct && !t.invuln && !bossVsAlly && t.type !== 'dummy' && !opts.pierce && !(t.stagger > 0) && !t.fleeing &&
      (t.type === 'ashigaru' || t.type === 'samurai' || t.type === 'busho' || t.sidearm);
    if (ranks && blkOk && Math.random() < Math.min(0.5, ({ ashigaru: 0.16, samurai: 0.26, busho: 0.32 }[t.type] || 0.14) * (t.guarding > 0 ? 1.5 : 1))) {
      amount *= 0.15;
      t.guardFlash = 0.3; t._blkStreak = (t._blkStreak || 0) + 1; t.cd = Math.min(t.cd ?? 0.4, 0.25);
      const dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, dl = hyp(dx, dz) || 1;
      t.push.x += dx / dl * 0.8; t.push.z += dz / dl * 0.8;
      if (t.camD < 40) { this.clashAt(src, t); this.play('clash', t.pos, 0.5); }
      if (out) out.res = 'block';
      amount = this.finishCap(t, amount, src, opts.kind);
      t.hp -= amount; t.lastHitT = 0;
      if (t.hp <= 0 && !this.subHold(t)) this.kill(t, src);
      return;
    }
    // K708 に足す（kaito 11/26「その分もっと」）：兵どうしの斬り合い（本人・名のある者の絡まない）で受けられなかった一撃は二割五分重く（深手で倒れる数を前の見せかけ込みの数へ戻す。本人の受ける傷は変えない）
    if (ranks && !t.name && !(typeof location !== 'undefined' && /[?&]k708v=0\b/.test(location.search))) amount *= 1.25;
    if (!missile && src && (src.isPlayer || bossVsAlly) && !t.isPlayer && !opts.pierce && t.type !== 'dummy' && !(t.stagger > 0) && !t.atk && !t.fleeing) {
      // 構えの姿勢をとっている敵は防ぎやすく、そうでない敵は防ぎにくい
      // （構えていても受けるのは半分まで。侍が構えると八割を越えて受けていて、突いても突いても通らなかった）
      // 総大将・殿は本人が手強く、構えていなくても打ち合いに応じる（易しさで弱めは taisho.js の hp 側で調整）
      const cap = t.isTaisho || t.isOfficer ? 0.68 : 0.5;
      const base = t.isTaisho || t.isOfficer ? 0.62 : ({ ashigaru: 0.18, samurai: 0.38, busho: 0.5, bow: 0.05 }[t.type] || 0);
      let chance = Math.min(cap, base * (t.guarding > 0 ? 2.2 : t.isTaisho ? 1.1 : 0.6) * (t.group && t.group._reformT > this.time ? 0.3 : 1));
      if (bossVsAlly) chance *= 0.65;   // 配下の数で押し切れるよう、旗本相手よりは受けにくくする
      if (K1393 && src?.isPlayer && !t.name && !t.isTaisho && !t.isOfficer) chance *= 0.35;   // K1393：名の無い兵は本人の太刀をあまり受けない（二太刀ほどで倒れる）
      if (blkOk && Math.random() < chance) {
        // 足軽も構えの初めに槍先を外す。受け続けず、二度まで・正面だけ。
        const parry = t.type === 'ashigaru' && t.guarding > 0.45 && kind !== 'gun' && kind !== 'arrow' && !opts.guardBreak;
        amount *= parry ? 0.05 : 0.2;
        if (parry) {
          this.play('parry', t.pos, 0.7);
          t.guarding = 0; t.cd = Math.min(t.cd || 0, 0.12);
          if (!t.mounted && t.focusD <= 15 && (t.wpnKind || t.lookWeapon) === 'spear') t.yariParryUntil = this.time + 0.3;
        }
        t.guardFlash = 0.35;
        t._blkStreak = (t._blkStreak || 0) + 1;
        // 構えを崩す技（叩き下ろし・上段の斬り下ろし）は、受けられても相手の構えを崩してよろめかせる
        if (opts.guardBreak) { t.guarding = 0; t.stagger = Math.max(t.stagger || 0, 0.8); t.atk = null; t.cd = Math.max(t.cd || 0, 0.9); }
        this.clashAt(src, t);
        if (out) out.res = 'block';
        if (this.hooks.onBlocked) this.hooks.onBlocked(t);
        woundHit(t, amount, 'arm', side, kind, true, this.world, src);
        amount = this.finishCap(t, amount, src, opts.kind);
        t.hp -= amount; this.officerStand(t); t.lastHitT = 0;
        // 返し技：受けた総大将・殿は、すぐに打ち返す構えに入る（間合いが保てていれば次の一振りが速い）
        if (t.isTaisho || t.isOfficer) t.cd = Math.min(t.cd ?? 0.5, 0.15);
        if (t.invuln && !this.playerMayKill(t, src) && t.hp <= t.maxHp * WOUND_FLOOR) { t.hp = t.maxHp * WOUND_FLOOR; this.generalWounded(t, src); return; }
        if (t.hp <= 0 && !this.subHold(t)) this.kill(t, src);
        return;
      }
    }
    // 当たった所と甲冑：甲冑に当たれば弾かれて浅手、隙間に通れば深手
    let z = missileZone || (t.isPlayer ? HIT_ZONES.torso.flesh : this.hitZone(t, kind, src, opts));
    // 11/8 kaito：騎馬の侍に鉄砲が当たれば落馬する。甲冑に止まった玉でも衝撃で鞍から落ち、馬は駆け去る（討たれない将も同じ）
    //   肉に入った玉で討たれない時も、手負いのまま鞍から落ちる（討たれる時は kill の落馬）
    const gunSev = z.part === 'head' || z.part === 'neck' ? 1.1 : z.part === 'torso' ? (t.name ? 0.8 : 1.05) : 0.4;
    const gunHurt = z.res === 'armor' || t.invuln ? 0 : Math.max(amount * (gunSev / 0.8), t.maxHp * gunSev);
    //   遠い玉（30m より先）が甲冑か手足に当たっただけなら、乗り手は鞍に残る（騎馬が寄る前に皆落ちて見えなくならないよう）
    const gunNear = !src?.pos || hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) < 30 || gunHurt && gunSev >= 0.8;
    if (kind === 'gun' && t.mounted && t.horse && !t.isPlayer && gunNear && t.hp - gunHurt > 0 && (!t.invuln || this.horseFoe(t, src, kind))) {
      if (gunHurt) { woundHit(t, gunHurt, z.part, side, kind, false, this.world, src); t.hp -= UXR(t)._shiniFloor > 0 && !(src && src.isPlayer && src.team !== t.team) ? Math.min(gunHurt, Math.max(0, t.hp - t.maxHp * UXR(t)._shiniFloor)) : gunHurt; }   // 12/23 討ち死にしない将（busho_shini.js）
      this.pullOff(t, src, true);
      if (out) out.res = 'hit';
      return;
    }
    // 鎧を抜いた弾は部位に応じた深手。名前で耐える回数を決めない。
    if (kind === 'gun' && z.res !== 'armor' && !t.isPlayer && t.type !== 'dummy') {
      // K644④（kaito 11/23「一斉射で本物の兵がバタバタ倒れるべき」）：名の無い兵は、胴に入った玉で倒れる（前は命の八割で多くが立ち続けた）
      let severity = z.part === 'head' || z.part === 'neck' ? 1.1 : z.part === 'torso' ? (t.name ? 0.8 : 1.05) : 0.4;
      // K644④ 続き（クラウドわ 11/23）：百m 内の手足の玉でも、名の無い徒の兵は倒れる（六匁玉で手足を砕かれ立てない）。
      //   設楽原の一斉射で当たっても倒れなかった多くが手足の 0.4 だった（army_ranged の「百m 内は一発」が手足で半分に削られていた）
      //   youken H4（武田編 d11）：撃ち手の組が g.gunNoOneShot を立てた時は、手足の玉は深手（命の四割ほど）・胴は命の八割の深手で一発では倒し切らない（頭と首は倒れる）
      const noOne = !!src?.group?.gunNoOneShot;
      if (noOne && severity > 0.8 && z.part === 'torso' && !t.name) severity = 0.8;   // 胴の一発目は命の八割の深手（二発目で倒れる）・頭と首は倒れる
      if (severity < 1 && !noOne && !t.name && !t.mounted && !t.isTaisho && !t.ashiTaisho && !t.invuln && !src?.isPlayer && (opts.d ?? 999) <= 100) severity = 1.05;
      amount = Math.max(amount * (severity / 0.8), t.maxHp * severity);
      if (weak < 1) amount = Math.min(amount, t.maxHp * severity * weak);
      // 12/05 クラウド 越前一向の持ち主（印を付けた act bot 1015：山門の潜り戸の衆徒が味方の鉄砲の一発で倒れていた＝命の下限が takeNonPlayer の後に掛かっていた）：
      //   戦が「本人の手で討たせたい」と決めた者（t.takeNonPlayer）は、本人でない者の玉の下限も同じ割合にする（全戦共通）
      if (forHero(t, this.time) && src && !src.isPlayer && !(TNP1227 && !t.name && !t.isPlayer && !t.isTaisho)) amount = Math.min(amount, t.maxHp * severity * t.takeNonPlayer);
      // 11/18 K365（K352 kaito「豊久が鉄砲一発で死ぬ」を全戦へ）：本人の敵の名のある将は一発では倒れない（一発で命の四割まで。史実でここで討たれる将は除く）
      const P = this.playerUnit;
      if (t.name && (t.type === 'busho' || t.isOfficer || t.isTaisho) && P && t.team !== P.team && !t.historyFall) amount = Math.min(amount, t.maxHp * 0.4);
    } else if (z.res === 'armor' && missile) amount *= 0.08;
    else if (z.res === 'armor') amount *= kind === 'slam' ? 0.5 : src && src.isPlayer && t.name ? 0.45 : 0.22;
    else if (z.res === 'gap') amount *= 1.3;
    else if (z.part === 'head' || z.part === 'neck') amount *= 1.4;
    // 自ら斬り込む名のある武将・馬上の武者は討たれにくく（雑兵の刀槍は浅手に。本人と鉄砲・矢は今のまま 11/1）
    if ((t.bushoFightT > this.time || (t.target && t.target.alive && (t.type === 'busho' || t.mounted))) && t.name && !t.isPlayer && src && !src.isPlayer && !missile && kind !== 'gun') amount *= 0.55;
    // 普通の足軽の鎧でも、槍は三突き・刀は四太刀までで決着する。侍と武将は従来の甲冑の強さを保つ。
    if (closeHit) amount = Math.max(amount, t.maxHp * Math.max(this.world.def.playerMeleeFloor || 0, (src.wpnKind || src.lookWeapon || src.weapon) === 'sword' ? 0.25 : 1 / 3) + 0.01);
    // 11/7 kaito（全戦）：本人の刃・槍で、足軽（槍・鉄砲・弓・小者）は一突きで倒れる。侍から上（侍・足軽大将・騎馬・武将・名のある者）は一突きでは倒れない
    if (src?.isPlayer && melee && !t.isPlayer && !t.invuln && t.team !== src.team) {
      const low = !t.name && !t.mounted && !t.ashiTaisho && !t.isTaisho && t !== t.group?.leader && t.type !== 'samurai' && t.type !== 'busho' && t.type !== 'cavalry';
      if (low && !opts.gunButt) amount = Math.max(amount, t.hp + 0.01);   // K357④：鉄砲の台尻（player_melee.js が ?k357g=1 の時だけ印を渡す）は刃でないので一突きの決まりに入れない
      else if (t.hp > t.maxHp * 0.6) amount = Math.min(amount, t.hp - t.maxHp * 0.15);
    }
    // 横や背を突かれた：すぐそばの手の空いた味方（三人まで）が振り返って迎える
    if (from !== 'front' && !t.isPlayer && t.group && src && src.alive && !src.isStruct && src.pos && src.team !== t.team) {
      // 遊び手に突かれた時は一人だけ（三人が一度に向かってくると、横槍が割に合わなくなる）
      let k = src.isPlayer ? 2 : 0;
      this.forNear(t.pos.x, t.pos.z, 3.5, (o) => {
        if (k < 3 && o !== t && o.alive && o.group === t.group && !t.group.routed && !o.isPlayer && !o.fleeing && !o.atk && !(o.target && o.target.alive) && o.type !== 'gun' && o.type !== 'bow') { o.target = src; k++; }
      });
    }
    // 背を打たれた者は深手になりやすい（逃げる背はなお。追い討ちの怖さ）。飛び道具は向きで変えない
    if (from === 'back' && !t.isPlayer && !t.isSub && kind !== 'gun' && kind !== 'arrow') amount *= t.fleeing ? 1.5 : 1.3;   // 自分の組の兵は除く（組が横から突かれて一度に崩れないように）
    if (out) out.res = z.res === 'armor' ? 'armor' : 'hit';
    t._blkStreak = 0;
    // world.allyTaken：味方の兵の受ける傷の倍率（城攻めで寄せ手が三分で溶けて、戦が進まなくなる戦だけ）
    if (!t.isPlayer && t.team === 0 && this.world.def.allyTaken) amount *= this.world.def.allyTaken;
    if (!t.isPlayer && !t.isSub) amount *= hontouTaken(this, t);   // 1.11③ 本人のそばで味方が数で勝つ間は、味方も同じだけ倒れる（hontou_balance.js）
    if (this.lethal && weakM === 1) amount = lethalBlow(this, t, amount, src, kind, z, from);   // 武器ごとの致命傷（lethal.js）
    if (missile && this.missile) amount = missileHit(this, t, amount, src, kind);   // 弓・鉄砲の圧（missile.js）
    if (!t.isPlayer && this.hooks.rescueDamage) amount = this.hooks.rescueDamage(t, amount, src);   // src は 11/18 木津川口（本人と斬り合う侍への味方の横槍）
    if (t.isPlayer) {
      amount = playerHitLimit(this, t, amount, src, kind);
      if (!(amount > 0)) { if (out) out.res = 'miss'; return; }
      if (missile && this.missile) amount = missilePlayerAfter(this, t, amount, src, kind);   // 「難しい」だけ近い鉄砲の一発（missile.js）
      if (t.hpFloor > 0) amount = Math.min(amount, Math.max(0, t.hp - t.maxHp * t.hpFloor));
      // 11/18 K365：史実で生き延びる将（討てない将）の一太刀は、本人の命の二割まで（一撃で削りすぎない。打ってはくる）
      if (src && src.name && !src.isPlayer && src.team !== t.team && !missile && (src.mustLive || src.onWound || src.keepInvuln || src.campProtected))
        amount = Math.min(amount, t.maxHp * (src.playerHitCap ?? 0.2));   // 戦が決めた命の下限（筋書きの退く段など。11/18 忍城の柵）   // 11/19 cloud-10：将ごとに上限を下げられる（src.playerHitCap・関ヶ原の明石は一割）
    }
    if (IK1227 && melee && !opts.gunButt && amount > 0 && z.res !== 'armor' && src && !src.isStruct && src.team !== t.team && !t.isPlayer && !t.name && !t.isStruct && !t.invuln && !t.mustLive && !t.isTaisho && !t.civ && !(t.hpFloor > 0) && t.type !== 'dummy' && !(!TNP1227 && t.takeNonPlayer != null && !src.isPlayer) && (weakM === 1 || Math.random() < weakM)) amount = Math.max(amount, t.hp + 0.01);   // ワンキル。弱めた刃（weak）の一撃は弱めた割合の見込みでだけ（外に出すと「囲んでも死なない敵」に戻る）（docs/specs/death_root_1227.md 三回目）
    amount = this.finishCap(t, amount, src, opts.kind);
    if (t.isPlayer) amount = shiniMae(this, t, amount, src?.isPlayer || src?.netDuel);   // K1756-60：倒れる寸前の合図より先に命を尽きさせない
    woundHit(t, amount, z.part, side, kind, z.res === 'armor', this.world, src);
    t.hp -= amount;
    if (src && src.isPlayer && amount > 0 && (t.type === 'busho' || this.heroAssistAll || K1489)) t.heroDmg = (t.heroDmg || 0) + amount;   // heroAssistAll：戦の def.heroAssist（名無しの兵も、本人が三分の一削れば手柄）   // 与えた傷の量で手柄を決める（battle.js onKill）
    if (melee && src && src.isPlayer && amount > 0) moralePlayerFight(this, src, t);
    if (kind === 'kesa' || kind === 'gyaku' || kind === 'yoko' || kind === 'sweep') markArmor(t, 'scar', src, this.hideBlood);
    if (this.hooks.onMeritHit) this.hooks.onMeritHit(t, src, kind, amount);
    this.officerStand(t);
    if (missile && z.res !== 'armor' && t.type !== 'dummy') t.rangedWound = Math.max(t.rangedWound || 0, Math.min(0.65, amount / t.maxHp));
    // 遊び手の一撃が名のある将に当たった：小さくよろめく（命中音は後で一度だけ鳴らす）
    if (src && src.isPlayer && t.name && kind !== 'gun' && kind !== 'arrow') {
      t.stagger = Math.max(t.stagger || 0, z.res === 'armor' ? 0.2 : 0.35);
    }
    // 討たれない武将は下限で止まる（最後に手傷の知らせ）
    // 11/19 cloud-05（司令塔：歴史好きの見回り）：史料で生き延びる名のある将（mustLive）も刃・矢玉で倒れず、下限で手傷を負って退く
    //   （山崎で mustLive の斎藤利三・阿閉貞征・溝尾茂朝が刃で倒れ『討たれた』と出ていた。木の傷の道 woundTick と同じ扱い）
    const woundNow = (t.invuln || (t.mustLive && t.name)) && !this.playerMayKill(t, src) && t.hp <= t.maxHp * WOUND_FLOOR;
    // 11/20 K468：下限より深く入った一撃で命の棒を下限まで戻さない（刺したのに棒が伸びて見えた）。倒れない所までは減らす
    if (woundNow) t.hp = Math.max(t.maxHp * 0.08, Math.min(t.hp, t.maxHp * WOUND_FLOOR));
    t.lastHitT = 0;
    t.hitFlash = 0.08;
    // K635③ 兵の傷の息：近く（20m）で手傷を負った兵だけ、深さで息を変える（一人三秒に一度・声は使わない）
    if (!t.isPlayer && t.alive && t.hp > 0 && amount > 0 && !(t.camD > 20) && !(t._hurtSndT > this.time) && t.type !== 'dummy' && !t.isStruct && !t.civ) { t._hurtSndT = this.time + 3; const sev = Math.min(1, amount / Math.max(1, t.maxHp)); this.play(sev > 0.12 && Math.random() < 0.6 ? 'hurtVoice' : 'hurtGasp', t.pos, 0.5 + sev * 1.5); }   // 中・重の傷は六割を声の束の傷の声（ぐっ・うっ 等）
    // 倒せない敵（ux.md E）：遊び手の打つ一撃が10秒続けて体力を減らさない雑兵は、倒れる扱いにする
    if (src?.isPlayer && t.team !== src.team && !t.invuln && !t.name && !t.isStruct && !t.mustLive && t.type !== 'dummy' && t.alive) {
      if (t._ndHp === undefined || t.hp < t._ndHp - 0.01) { t._ndHp = t.hp; t._ndT = this.time; }
      else if (this.time - t._ndT >= 10) { t.hp = 0; this.kill(t, src); return; }
    }
    // 渡河中の矢・弾は足場を乱す。隊の動揺は一秒に一度までに抑える。
    const crossingShot = (kind === 'arrow' || kind === 'gun') && amount > 0 && this.world.def.waterSlow && this.world.waterFootDepthAt(t.pos.x, t.pos.z, t.pos.y) > 0.15;
    if (crossingShot) {
      t.stagger = Math.max(t.stagger || 0, 0.8); t.charging = false;
      if (t.group) {
        t.group.formLoose = this.time;
        if (!(t.group._riverShotT > this.time)) {
          t.group._riverShotT = this.time + 1;
          t.group.morale = Math.max(0, t.group.morale - 4);
        }
      }
      this.world.spray(t.pos.x, t.pos.z, 5);
    }
    if (t.isSub && t.hp > 0 && t.hp < t.maxHp * 0.3 && !t.woundedWarned && this.hooks.onSubWounded) { t.woundedWarned = true; this.hooks.onSubWounded(t); }
    // 組の者は深手で列の後ろへ下がり、隣が割って入る（深手の一秒後に討たれて組が溶けないように）
    if (t.isSub && t.hp > 0 && t.hp < t.maxHp * 0.3 && !t.subBack) this.subFallBack(t, src);
    if (t.isSub && src && !src.isStruct && t.group && this.hooks.onSquadFlanked) {
      const f = t.group.forward();
      const dx = src.pos.x - t.pos.x, dz = src.pos.z - t.pos.z;
      const d = hyp(dx, dz) || 1;
      if ((dx * f.x + dz * f.z) / d < -0.3) this.hooks.onSquadFlanked(t.group);
    }
    // 体の崩れ：甲冑で止まれば小さく怯むだけ。脚をやられれば膝をつく。前からはのけぞり、横からは横へ、後ろからは前へよろける
    const heavy = amount >= t.maxHp * 0.28 || kind === 'charge' || (kind === 'gun' && z.res !== 'armor');
    let hk;
    if (z.res === 'armor') hk = 'flinch';
    else if ((z.part === 'leg' || z.part === 'thigh') && (heavy || Math.random() < 0.45)) hk = 'kneel';
    else if (from === 'back') hk = 'stumble';
    else if (from === 'left' || from === 'right') hk = 'side';
    else hk = heavy && Math.random() < 0.45 ? 'kneel' : 'recoil';
    if (crossingShot && z.res !== 'armor') hk = t.mounted || t.isPlayer ? 'recoil' : 'kneel';
    // 長柄で上から叩かれると、甲冑の上からでも膝が折れやすい。頭を叩かれた者は陣笠が飛ぶ
    if (kind === 'slam' && hk !== 'kneel' && Math.random() < 0.3) hk = 'kneel';
    if (kind === 'slam' && z.part === 'head' && !t.isPlayer && !t.mounted && Math.random() < 0.5) this.dropHat(t);
    if ((t.mounted || t.isPlayer) && hk === 'kneel') hk = 'recoil';
    // 馬上の者に弾が当たると、馬が驚いて竿立ちになることがある（しばらく動けない）
    if (kind === 'gun' && t.mounted && !t.isPlayer && t.horse && t.horse.userData.horse && Math.random() < 0.3) {
      t.horse.userData.horse.rear = 0.8; t.stagger = Math.max(t.stagger || 0, 1.1); t.charging = false;
      this.play('neigh', t.pos, 0.8);
    }
    // 膝をつくほど崩れた者は、四人に一人ほど陣笠を落とし、拾わずに戦い続ける
    if (hk === 'kneel' && !t.isPlayer && Math.random() < 0.25) this.dropHat(t);
    // 大きな崩れ（膝をつく）は 2.5 秒に一度まで（一人を延々と封じ込めない）
    if (hk === 'kneel' && t.lastKneelT > this.time - 2.5) hk = 'recoil';
    // 泥・急な坂では、よろけた者が足を取られて転ぶことがある（2〜2.6 秒かけて手をついて起き上がる。遊び手と馬上の者は除く）
    let tumble = 0;
    if ((hk === 'stumble' || hk === 'side' || hk === 'kneel') && !t.isPlayer && !t.mounted && t.type !== 'dummy' && !(t.lastKneelT > this.time - 2.5)) {
      const W = this.world, e = 0.8, p = t.pos;
      const sl = hyp(W.heightAt(p.x + e, p.z) - W.heightAt(p.x - e, p.z), W.heightAt(p.x, p.z + e) - W.heightAt(p.x, p.z - e)) / (2 * e);
      const mud = (W.def && W.def.muddy) || (this.rain > 0.3);
      if ((mud || sl > 0.25) && Math.random() < 0.3) { hk = 'kneel'; tumble = 2 + Math.random() * 0.6; }
    }
    const severity = Math.min(1, Math.max(0, amount / t.maxHp) / 0.45);
    // 自分の一撃が当たった相手は、誰の一撃よりも大きく崩れる（重い当たりは膝が抜ける）。当たり・傷の量は変えない。
    const byP = !!src?.isPlayer && !t.isPlayer && t.type !== 'dummy' && z.res !== 'armor';
    if (byP && hk === 'recoil' && !t.mounted && severity > 0.45 && !(t.lastKneelT > this.time - 2.5) && Math.random() < 0.4) hk = 'kneel';
    const amp = Math.min(2, (0.55 + severity * 1.05) * (0.9 + Math.random() * 0.2) * (byP ? 1.45 : 1));
    t.hit = { kind: hk, t: 0, dur: tumble || HIT_DURATION[hk] * (0.8 + severity * 0.4) * (byP ? 1.25 : 1), amp, severity, from, side, part: z.part, res: z.res, heavy, wkind: kind, tumble: !!tumble, byP };
    if (kind !== 'gun' && kind !== 'arrow' && src && t.type !== 'dummy') this.contactStop(src, t, z.res === 'armor' ? 0.04 : 0.035 + severity * 0.035);
    // 突きには後ずさり、斬りには横への踏み直しを残す。連打で遠くへ押し出さない。
    const cut = kind === 'kesa' || kind === 'gyaku' || kind === 'yoko' || kind === 'sweep';
    if ((kind === 'thrust' || kind === 'tsuki' || (cut && src?.isPlayer)) && z.res !== 'armor' && src && src.pos && !t.mounted && !t.isPlayer && t.type !== 'dummy' && !(t.feedbackStepT > this.time)) {
      const dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, d = hyp(dx, dz) || 1;
      t.feedbackStepT = this.time + 0.8;
      // 自分の突きは一歩半押し戻し、斬りは大きく横へよろけさせる。
      const back = src.isPlayer ? (cut ? 0.32 : 0.72) : (cut ? 0.18 : 0.42), lat = src.isPlayer ? 0.32 : 0.2;
      t.hit.stepX = dx / d * back + (cut ? dz / d * side * lat : 0);
      t.hit.stepZ = dz / d * back - (cut ? dx / d * side * lat : 0);
      t.hit.step = 0; t.hit.stepDur = src.isPlayer ? 0.4 : 0.28;
    }
    t.lastHit = t.hit;
    if (hk === 'kneel') markArmor(t, 'mud', src, this.hideBlood);
    if (!t.isPlayer && t.type !== 'dummy') {
      // 11/17 クラウド kaito2（一騎討ちの手応え）：一騎討ちの敵将は軽い当たりでは振りを止めない（体幹）。重い一撃・膝つき・隙を突いた一撃だけが崩す。
      //   数えでは本人の連打で毎回振りが止まり、敵将の振りが一度も本人へ届かなかった（三方ヶ原の一騎討ち5回で 0）
      const poise = this.duel && this.duel.foe === t && !heavy && hk !== 'kneel' && !(this.duel.openT > this.time) && t.atk && !t.atk.ranged
        || (t.poiseVsP && byP && !heavy && hk !== 'kneel' && t.atk && !t.atk.ranged);   // 11/18 根白坂の持ち主：戦が選んだ強い敵（u.poiseVsP）も、本人の軽い突きでは振りを止めない（act bot で受けた傷0）
      const stg = hk === 'kneel' ? 1.2 : hk === 'flinch' || poise ? 0.1 : K1498 && byP && t.mounted ? 0.2 : 0.32;   // K1498：騎馬は本人の連打で固まらない
      if (hk === 'kneel') t.lastKneelT = this.time;
      // 振りかぶっていた技は崩れて出せない（弓も引き直し）
      if (stg > 0.3 && t.atk && !t.atk.ranged) { t.atk = null; t.cd = Math.max(t.cd, 0.6); }
      if (!(t.stagger > stg)) t.stagger = stg;
      if (tumble) t.stagger = Math.max(t.stagger, tumble - 0.3);
      // 打たれた勢いでわずかに押される（吹き飛ばしはしない）
      if (src && src.pos) {
        const dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, d = hyp(dx, dz) || 1;
        const push = hk === 'flinch' ? 0.25 : hk === 'kneel' ? 0.5 : kind === 'charge' ? 1.8 : 0.65 + severity;
        // 12/11 F44（K564 漏れ探しの流し・長宗我部 c15 八尾 120〜180秒で一度「t.push が無い」例外）：押しの入れ物を持たない的（兵の作りでない物）でも戦を止めない
        if (t.push) { t.push.x += dx / d * push; t.push.z += dz / d * push; }
        t.slipT = Math.max(t.slipT || 0, 0.12 + severity * 0.12);
        // 騎馬の突きは重い：大きく押し込み（押し合いの力で滑らかに）、すぐ隣の者も巻き込んで膝をつかせる
        if (kind === 'charge' && src.mounted) {
          // 12/19 F54（長宗我部 c15 八尾 100〜200秒・bot の流しで「t.push が無い」例外＝戦が止まる）：上の F44 の守りが騎馬の突きの一行に掛かっていなかった
          if (t.push) { t.push.x += dx / d * 5; t.push.z += dz / d * 5; }
          // 11/19 クラウド k365-cloud-32（騎馬の突っ込みで歩兵が崩れる・Total War の物差し）：前は騎馬の突きを受けても隊の士気は斬られた分しか下がらず、
          //   突っ込まれた備が揺らがなかった。突撃を受けた徒歩の隊は一秒に一度だけ士気を6（脇・背からは12）下げる。本人の組と名のある将の旗本は軽く（半分）
          const tg = t.group;
          if (tg && !t.mounted && !tg.routed && !(tg._chargeShockT > this.time)) {
            tg._chargeShockT = this.time + 1;
            const f = tg.forward(), fdot = (-dx * f.x - dz * f.z) / d;
            // 11/21 cloud-47：オンラインの名目1000の備（g.pvpBack・描かれない後ろの兵を reserveCount に持つ）は、前の者の割合だけ揺らぐ（十秒の突撃で千人の備が崩れない）
            const shock = (fdot < 0.2 ? 12 : 6) * (tg.isPlayerSquad || tg.noRout ? 0.5 : 1) * (tg.pvpBack && tg.reserveCount > 0 ? Math.max(0.25, (tg.initial || 1) / ((tg.initial || 1) + tg.reserveCount)) : 1);
            tg.morale = Math.max(0, tg.morale - shock);
          }
          this.forNear(t.pos.x, t.pos.z, 1.4, (o) => {
            if (o !== t && o.alive && o.team === t.team && !o.isPlayer && !o.mounted && Math.random() < 0.35 && hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z) < 1.4) { o.stagger = Math.max(o.stagger || 0, 0.9); o.push.x += dx / d * 3; o.push.z += dz / d * 3; }
          });
        }
      }
    }
    // 自分の攻撃が当たった手応え（怯みは連続しない）
    if (src && src.isPlayer && !t.isPlayer) {
      // よろけは一秒に一度まで（続けて当てても固め続けない）。当たった相手は目に見えて半歩崩れる長さに
      if (!(t.lastStagT > this.time - 1)) { t.stagger = Math.max(t.stagger || 0, 0.34); t.lastStagT = this.time; }
      if (this.hitFlash && z.res !== 'block') this.hitFlash(t.pos.x, this.partY(t, z.part), t.pos.z, amount >= t.maxHp * 0.3 || !t.alive);
      if (this.hooks.onPlayerLanded) this.hooks.onPlayerLanded(t, amount);
    }
    // 火花は金具・小札に当たった時だけ（下の armorSpark）。肉や布を斬った時は火花を出さない。
    // K554（kaito 長篠「鉄砲が当たっても血が出ない」）：弾は小札を抜けるので、甲冑に当たっても火花に血を重ねる（人だけ）
    if (K682) { const L = t._bk || (t._bk = { kind: '', part: '', spear: false, t: 0 }); L.kind = kind; L.part = z.part; L.spear = (src?.wpnKind || src?.lookWeapon || src?.weapon) === 'spear'; L.t = this.time; }   // K682：討ち取りの血を最後の一撃の得物で決める
    if (z.res === 'armor') { this.armorSpark(t, src, z.part, kind); if (kind === 'gun' && amount > 0 && t.type !== 'dummy' && t.maxHp <= 9000) this.bleed(t, src, kind, amount / t.maxHp, z.part); }
    else if (t.type === 'dummy' || t.maxHp > 9000) { this.burst(t.pos.x, this.partY(t, z.part), t.pos.z, 4, t.type === 'dummy' ? 'wood' : 'cloth', 0, 0, t.pos.y); this.play(kind === 'gun' ? 'bulletHit' : 'hit', t.pos, 0.7); }   // 藁人形・稽古の相手は血を出さない
    else { this.bleed(t, src, kind, amount / t.maxHp, z.part); if (!(this.k89on && kind === 'gun' && src?.isPlayer)) this.play(kind === 'gun' ? 'bulletHit' : src?.isPlayer && melee ? 'playerCut' : 'hit', t.pos, kind === 'arrow' ? 0.6 : 1); if (melee && K782_PULL && !(t.camD > 15) && (src?.wpnKind || src?.lookWeapon || src?.weapon) === 'spear') this.play('spearPull', t.pos, src?.isPlayer ? 0.8 : 0.5); }   // K1889：寄せて見せる一発の当たりの音は、寄った頭に一度（k1889_utta.js showFx）。K782 39章：槍を突いた後に抜く音（少し遅れて）
    // 側面・背面の判定（自分の組による攻撃のみ）
    if (src && !src.isStruct && t.group && t.team !== 0 && (src.isPlayer || src.isSub)) {
      const g = t.group;
      const dx = src.pos.x - t.pos.x, dz = src.pos.z - t.pos.z;
      const d = hyp(dx, dz) || 1;
      const f = g.forward();
      const dot = (dx * f.x + dz * f.z) / d;
      if (dot < 0.2 && !g.routed) {
        g.flankHits++;
        g.morale -= 1.2;
        if (this.hooks.onFlank) this.hooks.onFlank(g, src);
        if (this.hooks.onFlankHit) this.hooks.onFlankHit(g);
      }
    }
    if (woundNow) { this.generalWounded(t, src); return; }
    if (t.hp <= 0 && this.subHold(t)) return;
    if (t.hp <= 0) {
      // プレイヤーの重傷処理は Battle 側で行う
      if (t.isPlayer) { t.hp = 0; return; }
      this.kill(t, src);
    }
  },

  // 組の者の粘り：深手を負ってから四秒の内の一撃は、討たれずに膝をつく（一度だけ）。その間に下がるか、隣が庇う
  subHold(t) {
    if (t.isSub && !t.isPlayer && !(t.subGraceT > this.time) && this.subSpare?.(t)) return true;   // 12/27 文句の束13（旗 MK13P は subSpare の中で見る）
    if (!t.isSub || t.isPlayer || !(t.subGraceT > this.time)) return false;
    t.subGraceT = 0; t.hp = Math.max(1, t.maxHp * 0.05);
    t.hit = { kind: 'kneel', t: 0, dur: 1.3, from: 'front', side: 1, part: 'torso', res: 'hit', heavy: true, wkind: 'thrust' };
    t.lastHit = t.hit; t.lastKneelT = this.time; t.stagger = Math.max(t.stagger || 0, 1.1);
    t.atk = null; t.swing = null;
    return true;
  },
  // 12/27 文句の束13（組が溶けて誰も触れない・27 件 19 戦）kaito2：自分の組の討死に「歩み」を付ける（皆が通る一か所＝討たれる直前の subHold）。
  //   数（描かずの act・位 3・mk13_kumi.mjs）：刀根坂 20→0（半分を割る 156 秒）・信貴山 20→2（180 秒）。討ったのは槍刀の侍と将が八割・本人から 15m 内が七割＝離れたからでなく、
  //   15 分の戦（K804）を替えの無い一つの組が戦い続けるので必ず尽きる。深手で下がる今の仕組み（subFallBack）は 14 秒で前へ戻り、次の一太刀で討たれていた。
  //   直し：組の討死は「始めの人数の半分を 15 分で」の歩みまで（20 人なら 90 秒に一人・溜めは二人まで）。歩みを越える一太刀は討死にせず、深手で膝をつき列の後ろへ下がる（今ある姿と道）。
    //   本人から遠い所ほど「見ていない間に溶けた」の文句になる（刀根坂：本人が 60〜120m 先へ出た間に 15 人）ので、距離では分けない。馬上の者・戦が def.noSubSpare を立てた戦は守らない。
    //   失血の討死（units.js の woundTick の後）も同じ歩みを通す（下がっている間に失血で討たれていた＝歩みの外の道）。戦の筋が直に討たせる者（kill を直に呼ぶ）は歩みの外。
  //   ?try=1 か ?mk1227n=1 の陰・?mk1227n=0 で前（傷の倍率 ?mk1227m と補い ?mk1227r は別の枝 claude/vibrant-feynman-ebavyc の同じ束の直し）。紙 docs/specs/monku_taba13_kumi_1227.md
  subSpare(t) {
    const P = this.playerUnit;
    if (!(MK13P || this.world.def.mk13 && !MK13OFF) || !P || !P.alive || !t.group || t.mounted || this.world.def.noSubSpare) return false;
    const S = this._mk13 || (this._mk13 = { tok: 0, last: 0, n0: 0, spared: 0, fell: 0, kept: 0 });
    if (!S.n0) { for (const u of this.units) if (u.isSub) S.n0++; S.n0 = Math.max(4, S.n0); }
    S.tok = Math.min(2, S.tok + (this.time - S.last) * S.n0 * 0.5 / 900); S.last = this.time;
    // 下がっている間（14 秒）の次の一太刀は、姿を替えずに命だけ留める（同じ者が一秒ごとに膝をつき直さない）
    if (UXR(t)._mk13T > this.time) { S.kept++; t.hp = Math.max(1, t.maxHp * 0.3); if (t.wounds) t.wounds.bleed = 0; return true; }
    if (S.tok >= 1) { S.tok -= 1; S.fell++; return false; }
    S.spared++; UX(t)._mk13T = this.time + 14;
    t.hp = t.maxHp * 0.5; if (t.wounds) t.wounds.bleed = 0;   // 手当て：失血を止める
    t.hit = { kind: 'kneel', t: 0, dur: 1.3, from: 'front', side: 1, part: 'torso', res: 'hit', heavy: true, wkind: 'thrust' };
    t.lastHit = t.hit; t.lastKneelT = this.time; t.stagger = Math.max(t.stagger || 0, 1.1);
    t.atk = null; t.swing = null;
    if (!t.rearWound) this.subFallBack(t, null);
    t.subGraceT = 0;
    return true;
  },
  // 深手の組の者：打った者から離れ、列の後ろ七歩へ下がる。近くの元気な者が一人割って入り、一人が肩を貸す
  subFallBack(t, src) {
    t.subBack = true; t.subGraceT = this.time + 4;
    const g = t.group;
    if (!g || t.mounted || t.fleeing || g.routed) return;
    const f = g.forward();
    let ax = -f.x, az = -f.z;
    if (src && src.pos) { const dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, d = hyp(dx, dz) || 1; ax = ax * 0.5 + dx / d * 0.5; az = az * 0.5 + dz / d * 0.5; }
    const ad = hyp(ax, az) || 1; ax /= ad; az /= ad;
    const lim = (this.world.def.moveLim || 176) - 0.5;
    const to = { x: Math.max(-lim, Math.min(lim, t.pos.x + ax * 7)), z: Math.max(-lim, Math.min(lim, t.pos.z + az * 7)) };
    if (this.wallBetween(t.pos, -1, to) || Math.abs(this.world.heightAt(to.x, to.z) - t.pos.y) > 2.5) return;
    t.rearWound = { to, t: this.time + 14 };
    t.target = null; t.atk = null; t.swing = null; t.aiT = 0;
    let cover = null, escort = null, cd = 6, ed = 6;
    this.forNear(t.pos.x, t.pos.z, 6, (o) => {
      if (o === t || !o.alive || o.team !== t.team || o.isPlayer || o.fleeing || o.rearWound || o.woundOut || o.cover || o.escort || o.mounted || o.type === 'gun' || o.type === 'bow' || o.type === 'porter' || o.hp < o.maxHp * 0.5 || Math.abs(o.pos.y - t.pos.y) > 1.8) return;
      const d = hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z);
      if (d < cd) { if (cover && cd < ed) { escort = cover; ed = cd; } cover = o; cd = d; } else if (d < ed) { escort = o; ed = d; }
    });
    if (cover && src && src.pos) {
      const px = src.pos.x - t.pos.x, pz = src.pos.z - t.pos.z, pd = hyp(px, pz) || 1;
      cover.cover = { t: this.time + 5, x: t.pos.x + px / pd * 1.2, z: t.pos.z + pz / pd * 1.2 };
      cover.confused = 0; cover.aiT = 0;
    }
    if (escort) { escort.escort = { u: t, s: Math.random() < 0.5 ? 1 : -1 }; escort.aiT = 0; }
  },

  // 討たれない指定は本人の攻撃でも守り、手傷で退かせる。
  playerMayKill(t, src) { return !!(src && src.isPlayer && !t.invuln && !t.mustLive && !t.onWound && t.type !== 'dummy'); },

  // 遊び手の一撃が、討たれない武将（invuln）に通るか。手傷を負って退いた後は通らない
  mayWound(t, src) {
    // 筋書きが許した武将（allyOk：桶狭間の義元など）は、味方の兵の一撃も通る
    if (t.allyOk && src && src.alive !== undefined && t.team !== src.team && !t.woundOut) return true;
    return !!(src && src.isPlayer && !t.isPlayer && (t.team !== src.team || !!t.name) && !t.woundOut && t.type !== 'dummy' && t.type !== 'porter');
  },

  // 手傷を負わせた：武将はよろめき、近くの旗本が割って入り、武将は自陣の奥へ退く（馬なら駆け去る）。
  // 以後この戦では狙えない（noTarget）。知らせと戦功は woundQ を見た player.js が出す
  generalWounded(t, src) {
    if (t.woundOut) return;
    // 戦の定義が手傷の後を自分で書く者（桶狭間の義元など）は、退かせずに任せる
    if (t.onWound) { t.onWound(src); return; }
    // 11/6 kaito 九-4「HP が尽きた兵は必ず倒れる（歩いて去らない）」：名の無い者は、討たれない印が付いていても討たれて倒れる。
    //   筋書きが生かす者（mustLive・総大将・使番・民）だけは除く
    if (!t.name && !t.mustLive && !t.isTaisho && !t.isLord && !t.oTaisho && !t.isCourier && !t.civ && !t.isPlayer && t.type !== 'dummy') { t.hp = 0; this.kill(t, src); return; }
    // 敵の名のある将も、本人が命を尽きさせれば倒れる（十四8・BV kaito 11/6「命を0にしても死なずに突っ立つ」「敵の大将を討てば勝ちにしてよい」）。
    //   筋書きが生かす者（mustLive・onWound）だけは手傷で退く
    if (t.name && src?.isPlayer && t.team !== src.team && !t.mustLive && !t.isCourier && !t.civ && t.type !== 'dummy') { t.invuln = false; t.hp = 0; this.kill(t, src); return; }
    const g = t.group;
    const sp = src && src.pos ? src.pos : t.pos;
    // 打った者から見た向き（p）と、退く向き（a：打った者から離れ、隊の後ろへ）
    let px = sp.x - t.pos.x, pz = sp.z - t.pos.z, pd = hyp(px, pz);
    if (pd < 0.01) { px = Math.sin(t.heading); pz = Math.cos(t.heading); pd = 1; }
    px /= pd; pz /= pd;
    let ax = -px, az = -pz;
    if (g) { const f = g.forward(); ax = ax * 0.6 - f.x; az = az * 0.6 - f.z; }
    const ad = hyp(ax, az) || 1; ax /= ad; az /= ad;
    // 徒歩の武将は背を向けて歩き去らず、その場に片膝をついて旗本に守られる（kaito 11/5 BQ・九-4）。馬上の将は馬で退く
    // 11/20 K468：史実で生き延びる将（mustLive・討てない印 invuln の無い者）は徒歩でもその場に残らず、隊の後ろへ退く（命の下限のまま刺され続けない）
    const retire = t.mustLive && !t.invuln;
    const far = t.mounted || retire ? 30 : 0, lim = (this.world.def.moveLim || 176) - 0.5;
    const to = { x: Math.max(-lim, Math.min(lim, t.pos.x + ax * far)), z: Math.max(-lim, Math.min(lim, t.pos.z + az * far)) };
    t.woundOut = { t: this.time + (t.mounted ? 12 : 18), to, stay: !t.mounted && !retire };
    if (!t.mounted) t.hp = Math.min(t.hp, t.maxHp * 0.28);   // 片膝と柄で体を支える深手の構え（army_anim の woundRest）
    t.noTarget = true;
    t.target = null; t.atk = null; t.swing = null; t.charging = false; t.aiT = 0;
    // よろめく（徒歩なら膝をつき、馬上なら仰け反って馬が竿立ち）
    t.hit = { kind: t.mounted ? 'recoil' : 'kneel', t: 0, dur: t.mounted ? 0.6 : 1.2, from: 'front', side: 1, part: 'torso', res: 'gap', heavy: true, wkind: 'thrust' };
    t.lastHit = t.hit; t.lastKneelT = this.time;
    t.stagger = Math.max(t.stagger || 0, t.mounted ? 0.5 : 1.0);
    if (t.mounted && !t.isPlayer && t.horse && t.horse.userData.horse) t.horse.userData.horse.rear = 0.6;   // 自分の馬はスペースの時だけ竿立ち（kaito 11/6 CA）
    // 近くの旗本（槍・刀の者を三人まで）が、武将と打った者の間に割って入る
    // 全員分の距離の組と並べ替えを作らず、近い三人だけをその場で選ぶ。
    // 同じ距離なら先に見つけた者を優先し、従来の割り込み順を保つ。
    let first = null, second = null, third = null;
    let d1 = Infinity, d2 = Infinity, d3 = Infinity;
    this.forNear(t.pos.x, t.pos.z, 9, (o) => {
      if (o === t || !o.alive || o.team !== t.team || o.isPlayer || o.fleeing || o.invuln || o.type === 'dummy' || o.type === 'porter' || o.type === 'gun' || o.type === 'bow' || o.stdHeld || o.woundOut || o.rearWound || o.climb || o.perch || o.dragging || Math.abs(o.pos.y - t.pos.y) > 1.8 || this.wallBetween(t.pos, -1, o.pos)) return;
      const d = hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z);
      if (d < d1) { third = second; d3 = d2; second = first; d2 = d1; first = o; d1 = d; }
      else if (d < d2) { third = second; d3 = d2; second = o; d2 = d; }
      else if (d < d3) { third = o; d3 = d; }
    });
    for (let i = 0; i < 3; i++) {
      const o = i === 0 ? first : i === 1 ? second : third;
      if (!o) break;
      const k = (i - 1) * 1.1;
      o.cover = { t: this.time + 5, x: t.pos.x + px * 1.4 - pz * k, z: t.pos.z + pz * 1.4 + px * k };
      o.confused = 0; o.aiT = 0;
      // 徒歩の武将には、割って入った後の二人が左右から肩を貸して一緒に退く（u.escort）
      if (!t.mounted && i >= 1) o.escort = { u: t, s: i === 1 ? 1 : -1 };
    }
    if (g) g.morale -= 10;   // 大将の手傷に隊が揺らぐ
    this.play('eshout', t.pos, 1.3);
    this.play('yoroi', t.pos, 1);
    (this.woundQ || (this.woundQ = [])).push({ u: t, src });
  },

  // どこに当たり、甲冑がそれを止めたか：{ part: head|neck|shoulder|torso|arm|thigh|leg, res: armor 弾かれた|gap 隙間に通った|flesh 素肌・布 }
  hitZone(t, kind, src, opts) {
    const r = Math.random();
    let part;
    if (opts.y != null) {
      const scale = t.mesh?.scale.y || 1;
      const low = t.mounted ? 1 : t.downed || t.pinT > this.time ? 0.3 : t.duckT > this.time ? 0.55 : 1 - Math.min(1, t.idl?.sit || 0) * 0.42;
      const h = (opts.y - t.pos.y - (t.mounted ? RIDE.y : 0)) / (scale * low);
      part = h > 1.52 ? 'head' : h > 1.36 ? (r < 0.4 ? 'neck' : 'shoulder') : h > 0.95 ? (r < 0.8 ? 'torso' : 'arm') : h > 0.5 ? 'thigh' : 'leg';
    } else if (kind === 'slam' || kind === 'kesa') part = r < 0.4 ? 'head' : r < 0.8 ? 'shoulder' : 'arm';
    else if (kind === 'gyaku') part = r < 0.4 ? 'arm' : r < 0.75 ? 'torso' : 'thigh';
    else if (kind === 'sweep' || kind === 'yoko') part = r < 0.35 ? 'arm' : r < 0.7 ? 'torso' : r < 0.82 ? 'neck' : 'thigh';
    else if (t.mounted && src && !src.mounted) part = r < 0.45 ? 'thigh' : r < 0.85 ? 'torso' : 'arm';   // 下から馬上の者を突く
    else part = r < 0.08 ? 'head' : r < 0.15 ? 'neck' : r < 0.6 ? 'torso' : r < 0.7 ? 'arm' : r < 0.88 ? 'thigh' : 'leg';
    if (t.type === 'dummy' || t.type === 'porter') return HIT_ZONES[part].flesh;
    const L = t.look || EMPTY_LOOK, T = L.tier || 0;
    const kab = !t.hatOff && !!(L.hat && L.hat.startsWith('kabuto')), jin = !t.hatOff && !!(L.hat && L.hat.startsWith('jingasa'));
    // 覆われている割合：足軽は胴と陣笠、侍は籠手・佩楯・臑当まで
    let cover = 0;
    if (!L.kosode) switch (part) {
      case 'head': cover = kab ? 0.85 : jin ? 0.6 : 0; break;
      case 'neck': cover = T >= 1 ? 0.45 : 0.1; break;
      case 'shoulder': cover = L.sode ? 0.85 : 0.35; break;
      case 'torso': cover = 0.92; break;
      case 'arm': {
        const k = L.kote ?? (T >= 1 ? 3 : KOTE_VARIANTS[(L.vi || 0) % 6]);
        cover = k === 3 ? 0.7 : k ? 0.35 : 0; break;
      }
      case 'thigh': cover = T >= 1 ? 0.65 : 0.2; break;
      case 'leg': cover = T >= 1 ? 0.75 : 0.35; break;
    }
    // 甲冑に止められやすさ（技ごと）。弾は近ければ胴も抜く
    let stop = ARMOR_STOP[kind] ?? 0.45;
    if (kind === 'gun' && opts.d) stop += Math.min(0.35, opts.d / 150);
    if (kind === 'gun' && opts.incoming) {
      const v = opts.incoming, len = hyp(v.x, v.z) || 1;
      const frontal = Math.abs((v.x * Math.sin(t.heading) + v.z * Math.cos(t.heading)) / len);
      // 胴の面へ浅く入る弾ほど、通る鉄が厚くなり逸れやすい。
      if (part === 'torso' || part === 'shoulder') stop = Math.min(0.9, stop / Math.max(0.2, frontal));
    }
    if (T >= 2) stop *= 1.15;
    // K644④（kaito 11/23「一部隊の一斉射で相当な数の敵がバタバタ倒れるべき。本物の兵が」）：名の無い足軽（御貸具足の桶側胴・陣笠）は、
    //   百m 内の玉をほとんど止めない（斜めでも二割五分まで）。名のある将・侍の具足は今まで通り
    if (kind === 'gun' && !t.name && T < 1 && (opts.d ?? 0) < 100) stop = Math.min(stop, 0.25);
    if (src && src.isPlayer && kind !== 'gun' && kind !== 'arrow') stop *= opts.pierce ? 0 : 0.55;   // 自分の槍は隙間を狙って突く
    if (Math.random() < cover * stop) return HIT_ZONES[part].armor;
    return HIT_ZONES[part][cover > 0.5 ? 'gap' : 'flesh'];
  },

  // 当たった所の高さ（体の座標）
  partY(t, part) { return t.pos.y + (t.mounted ? RIDE.y : 0) + ({ head: 1.58, neck: 1.46, shoulder: 1.42, arm: 1.15, torso: 1.15, thigh: 0.78, leg: 0.42 }[part] || 1.15); },

  // 甲冑に弾かれた：小さな火花と、小札に当たる乾いた音
  armorSpark(t, src, part, kind) {
    let nx = 0, nz = 0;
    if (src && src.pos) { nx = src.pos.x - t.pos.x; nz = src.pos.z - t.pos.z; const d = hyp(nx, nz) || 1; nx /= d; nz /= d; }
    if (kind !== 'slam' && kind !== 'butt') this.spark(t.pos.x + nx * 0.25, this.partY(t, part), t.pos.z + nz * 0.25, kind === 'gun' ? 5 : 3);
    // 弾が胴や兜で弾かれた時は、高い金の音（ちゅいん）
    this.play(kind === 'gun' ? 'bulletArmor' : src?.isPlayer && kind !== 'arrow' ? 'playerArmor' : 'yoroi', t.pos, kind === 'arrow' ? 0.6 : kind === 'gun' ? 0.9 : 1);
  },

  // 当たった二人だけを数コマ止める。遠景の打ち合いで戦全体を止めない。
  contactStop(a, b, dur) {
    // 遊び手の打ち合いは、既存の全体の短い止めに任せる（二重に延ばさない）。
    if (a.isPlayer || b.isPlayer) return;
    if (Math.min(a.camD ?? Infinity, b.camD ?? Infinity) > 35) return;
    if (!a.isPlayer) a.contactStopT = Math.max(a.contactStopT || 0, dur);
    if (!b.isPlayer) b.contactStopT = Math.max(b.contactStopT || 0, dur);
  },

  // 刃と刃・柄が打ち合う：二人の間の、受けた側の少し前で火花と金の音
  clashAt(a, b) {
    const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = hyp(dx, dz) || 1;
    const k = Math.min(0.9, d * 0.35);
    // 刀・槍の刃が噛み合う位置に、小さな火花を二つ三つ。
    const aw = a.wpnKind || a.lookWeapon, bw = b.wpnKind || b.lookWeapon;
    this.contactStop(a, b, aw === 'sword' || bw === 'sword' ? 0.065 : 0.045);
    if (!b.isPlayer && !b.mounted) b.slipT = Math.max(b.slipT || 0, 0.22);
    // 受け流された得物に肩と腰が引かれ、片足を踏み直す。
    if (!a.isPlayer && !a.mounted && a.type !== 'dummy') {
      const side = Math.sin(a.heading) * dz - Math.cos(a.heading) * dx >= 0 ? 1 : -1;
      a.hit = { kind: 'side', t: 0, dur: 0.42, side, amp: 0.75, heavy: false, res: 'block' };
      a.stagger = Math.max(a.stagger || 0, 0.18); a.slipT = Math.max(a.slipT || 0, 0.18);
      a.push.x += dz / d * side * 0.7; a.push.z -= dx / d * side * 0.7;
    }
    // 槍同士でも穂先の受けは金属音。石突き・鉄砲の柄は木の音。
    if ((aw !== 'sword' && aw !== 'spear') || (bw !== 'sword' && bw !== 'spear') || a.swing?.kind === 'butt') { this.play('wood', b.pos, 0.7); return; }
    this.spark(b.pos.x + dx / d * k, b.pos.y + (b.mounted ? RIDE.y : 0) + 1.3, b.pos.z + dz / d * k, 2 + (Math.random() < 0.5 ? 1 : 0));
    this.play(b.camD < 18 ? 'nearClash' : 'kin', b.pos, 1);
  },

  // 血：小さな飛沫と、地面の小さな染み（控えめ。設定で「控えめ」「なし」にできる）
  bleed(t, src, kind, sev, part = 'torso') {
    const lv = this.hideBlood ? 0 : bloodLv();
    // K682：討ち取り（kill）は一・五秒内の最後の一撃の得物と所で出方を決める。分からない時（筋書きの倒し）は今まで通り刀の出方
    let wk = kind, spear = false;
    if (K682) {
      const L = t._bk;
      if (kind === 'kill' && L && this.time - L.t < 1.5) { wk = L.kind; part = L.part || part; spear = L.spear; }
      else if (kind !== 'kill') spear = (src?.wpnKind || src?.lookWeapon || src?.weapon) === 'spear';
      if (kind === 'kill') { t._kw = wk; t._kwPart = part; t._kwSpear = spear; }   // K682 要件書14：血溜まりの大きさを討ち取りの得物で（army_anim.js k682Pool）
      // 打撃・馬・転倒・石：血は出さない（頭への強打だけ少し）。土埃と布だけ
      if (K682_BLUNT.has(wk) && part !== 'head') {
        let bx = 0, bz = 0;
        if (src && src.pos) { bx = t.pos.x - src.pos.x; bz = t.pos.z - src.pos.z; const d = hyp(bx, bz) || 1; bx /= d; bz /= d; }
        this.burst(t.pos.x + bx * 0.15, this.partY(t, part), t.pos.z + bz * 0.15, 3, kind === 'kill' ? 'dust' : 'cloth', bx, bz, t.pos.y);
        return;
      }
    }
    if (lv > 0 && sev > 0) {
      markArmor(t, 'blood', src, this.hideBlood);
      if (src && wk !== 'arrow' && wk !== 'gun' && kind !== 'arrow' && kind !== 'gun' && this.distTo(t, src) < 2.8) markArmor(src, 'blood', t, this.hideBlood);
    }
    let nx = 0, nz = 0;
    if (src && src.pos) { nx = t.pos.x - src.pos.x; nz = t.pos.z - src.pos.z; const d = hyp(nx, nz) || 1; nx /= d; nz /= d; }
    const y = this.partY(t, part);
    if (lv === 0) { this.burst(t.pos.x + nx * 0.15, y, t.pos.z + nz * 0.15, 3, 'cloth', nx, nz, t.pos.y); return; }
    let n = Math.round((lv === 2 ? 5 : 2) + Math.min(1, sev) * (lv === 2 ? 11 : 4) + (kind === 'gun' && !K682 ? 3 : 0));   // 11/2 夕：倒した時の飛沫が見えなかった
    // K682：鉄砲は爆ぜない（小〜中・討たれた時はほぼ飛沫なしで倒れる）・矢は小さく・槍は刀より少し少なく・頭の強打は少し
    if (K682) {
      const cap = wk === 'gun' ? (kind === 'kill' ? 3 : 8) : wk === 'arrow' ? (kind === 'kill' ? 4 : 6) : K682_BLUNT.has(wk) ? 3 : spear ? 12 : 99;
      n = Math.min(n, lv === 2 ? cap : Math.max(1, Math.round(cap / 2)));
    }
    this.burst(t.pos.x + nx * 0.15, y, t.pos.z + nz * 0.15, n, 'blood', nx, nz, t.pos.y);
    // 要件書9・23：動脈は有効な命中の一分以下。刃（刀・槍）の深手か討ち取りで、首・脇・腕・太腿に当たり、近く（26m 内）の時だけ四分の確かさ。同時に二人まで
    if (K682ART && lv === 2 && wk !== 'gun' && wk !== 'arrow' && !K682_BLUNT.has(wk) && K682ART_PART.has(part) && (kind === 'kill' || sev >= 0.35) &&
        (t.camD == null || t.camD < 26) && Math.random() < 0.04) {
      const A = this._art || (this._art = []);
      if (A.length < 2 && !A.some((q) => q.t === t)) A.push({ t, part, nx, nz, k: 0, n: 2 + Math.floor(Math.random() * 4), next: this.time + 0.3 + Math.random() * 0.2, gap: 0.7 + Math.random() * 0.2 });
    }
    if (K682 && (wk === 'gun' || wk === 'arrow' || K682_BLUNT.has(wk))) return;   // 飛び道具・打撃は地面へ散らさない（衣の染みだけ。倒れた後の血だまりは別）
    // youken B2（12/04 クラウドせ・kaito「血が出ない・グロさが無い」）：討ち取った一太刀は斬り口から二度目の噴き（上へ高く・前へ強く）を足し、
    //   近く（26m の内）で討たれた者の前には飛び散った血の跡を地面に一つ足す。?b2blood=0 で前
    if (B2K && lv === 2 && kind === 'kill') {
      // K682：二度目の噴きは刀の斬った向きへ。槍は抜いた時の短い噴きで小さく前へ弱く
      if (K682 && spear) this.burst(t.pos.x + nx * 0.1, y + 0.06, t.pos.z + nz * 0.1, 5, 'blood', nx * 0.8, nz * 0.8, t.pos.y);
      else this.burst(t.pos.x + nx * 0.1, y + 0.12, t.pos.z + nz * 0.1, 10, 'blood', nx * 1.4, nz * 1.4, t.pos.y);
      if (t.camD == null || t.camD < 26) this.stain(t.pos.x + nx * 0.7, t.pos.z + nz * 0.7, 0.16 + Math.random() * 0.08, 90);
    }
    if (Math.random() < (lv === 2 ? 0.25 + 0.5 * Math.min(1, sev) : 0.2)) this.stain(t.pos.x + nx * (0.3 + Math.random() * 0.6), t.pos.z + nz * (0.3 + Math.random() * 0.6), (0.07 + 0.12 * Math.min(1, sev) + Math.random() * 0.06) * (lv === 2 ? 1.3 : 1), 70);
  },

  // K682 要件書9：動脈の噴きを心拍ごとに一つずつ。強さは一度ごとに六割へ弱まり、倒れた者は低い所から。血を消す設定・動きを減らすでは止める
  arterialTick() {
    const A = this._art;
    for (let i = A.length - 1; i >= 0; i--) {
      const q = A[i], t = q.t;
      if (this.hideBlood || bloodLv() < 2 || S.reduceMotion || !t.pos || t.removed) { A.splice(i, 1); continue; }
      if (this.time < q.next) continue;
      const f = Math.pow(0.6, q.k), down = !t.alive;
      const y = down ? t.pos.y + 0.22 : this.partY(t, q.part);
      // 脈は斬った向きへ細く速く（前の量の半分ほどの粒・前へ強く）。地には飛んだ先へ小さな跡を一つ
      this.burst(t.pos.x + q.nx * 0.12, y, t.pos.z + q.nz * 0.12, Math.max(1, Math.round(6 * f)), 'blood', q.nx * (0.6 + 1.1 * f), q.nz * (0.6 + 1.1 * f), t.pos.y);
      if (q.k < 2) this.stain(t.pos.x + q.nx * (0.5 + 0.5 * f), t.pos.z + q.nz * (0.5 + 0.5 * f), 0.05 + 0.04 * f, 60);
      q.k++; q.next = this.time + q.gap * (1 + 0.15 * q.k);   // 弱るほど脈は遅く
      if (q.k >= q.n) A.splice(i, 1);
    }
  },

  noticeFallen(t) {
    this.forNear(t.pos.x, t.pos.z, 6, (o) => {
      if (!o.alive || o.team !== t.team || o.isPlayer || o.mounted || o.fleeing || o.atk || o.swing || o.hit || o.stagger > 0 || o.fallenLookCd > this.time) return;
      const dx = t.pos.x - o.pos.x, dz = t.pos.z - o.pos.z;
      if (dx * dx + dz * dz > 36 || Math.abs(o.pos.y - t.pos.y) > 1.8 || this.wallBetween(o.pos, -1, t.pos) || (o.target && o.target.alive && this.distTo(o, o.target) < 2.5) || Math.random() >= 0.45) return;
      o.fallenLookX = t.pos.x; o.fallenLookZ = t.pos.z;
      o.fallenLookLeft = 0.65; o.fallenLookCd = this.time + 5;
      o.stagger = Math.max(o.stagger || 0, 0.25);
    });
  },

  // 整った隊の近習が武将を一度だけ退かせる。二度目からは討ち取れる（突いても死なない武将を無くす。kaito 10/23 稲生 30・51）。
  officerStand(t) {
    if (!t.isOfficer || t.isTaisho || (this.duel && !this.duel.auto && this.duel.foe === t) || officerBroken(t) || t.hp > t.maxHp * 0.35 || t.officerSaved) return;
    t.officerSaved = true; t.hp = t.maxHp * 0.35; t.officerBackUntil = this.time + 8;
  },

  // U（kaito 11/2 夜）：名のある敵将のとどめは主人公に残す。味方の兵の刀槍・矢玉は命の一割五分まで弱らせるだけ。
  //   主人公が 80m より遠い・倒れている・戦の定義が def.allyMayFinish を立てた時は従来どおり（戦が止まらないように）。
  //   主人公の与えた傷は t.heroDmg に数え、四分の一を超えていれば味方が討っても主人公の手柄にする（kill）。
  k1498(t, amount, src, kind) {
    if (!K1498 || !src || !src.isPlayer || t.isPlayer || t.team === src.team || !(t.mounted || t._rode) || kind === 'gun' || kind === 'arrow' || t._k708Doom || this.world.def.duel) return amount;
    t.target = src; t.cd = Math.min(t.cd ?? 0.6, 0.6);   // 突き返し：槍の振りは今ある騎馬の動き（army_think の突き）
    return Math.min(amount, t.maxHp * (t.name || t.isTaisho ? 0.15 : 0.34));
  },
  // 命を引く三つの道（受け・受け流し・当たり）が皆通る止め。
  // 1/1 クラウド K0101YK（紙 docs/specs/k0101_yuka.md）：戦が hooks.rescueDamage で決めた「本人でない者の刃では命の何割まで」の止めを、名の無い兵の一撃（IK1227）が追い越していた（真田丸・道明寺・本能寺・関ヶ原）。
  //   受け・受け流しの道は rescueDamage を通らずに引いて帰るので、そこの討つ一太刀も越えていた（関ヶ原の残りの一人＝block/gyaku）→ 一撃の後の一行でなく、ここに置く。
  //   討つ一太刀の時だけ、止めに「どこまで削ってよいか」を聞き直して、そこで止める。割合で弱めるだけの戦は答えが大きいので前と同じ。?k0101yk=0 で前
  finishCap(t, amount, src, kind) {
    amount = this.heroFinishCap(t, this.k1498(t, amount, src, kind), src);
    if (K0101YK && IK1227 && amount >= t.hp && src && !src.isPlayer && !t.isPlayer && !t.name && t.hp > 0 && !t._k708Doom && this.hooks.rescueDamage &&
        !(t.team === 0 && t.rescueUntil === undefined && (t.type === 'busho' || t.group?.leader === t))) amount = Math.max(0, Math.min(amount, this.hooks.rescueDamage(t, 1e9, src)));   // 最後の行：味方の将の「この人を守れ」（battle_danger.js）をここから始めない
    return amount;
  },
  heroFinishCap(t, amount, src) {
    if (t._k780cap && amount > 0) amount = t._k780cap(amount, src);   // K1497 逆寄せの侍大将は決めた秒より早くは倒れない（k780_jikan.js・持つ戦だけ）
    // 12/23 kaito「史実で死んでいない武将は死なない」：討ち死にしない将（busho_shini.js が _shiniFloor を付ける）は兵・矢玉では命の下限より下がらない。本人が敵の将を討つ一撃は止めない
    //   12/30 v1：討ち死にする将の見せ場の下限（_shini 2・K1756m）は「筋書きが討つ時は今のまま」の約束だが、K708 が筋書きの倒しを当たり待ちに替えるので効いてしまい、最長百二十秒 倒れなかった → 筋書きが決めた後は外す（討ち死にしない将の三割の下限は残す）
    if (UXR(t)._shiniFloor > 0 && amount > 0 && !(UXR(t)._shini === 2 && doomedNow(t, this.time)) && !(src && src.isPlayer && src.team !== t.team)) amount = Math.min(amount, Math.max(0, t.hp - t.maxHp * UXR(t)._shiniFloor));
    const P = this.playerUnit;
    if (!src || !P || t.isPlayer || t.isStruct || !t.name || t.team === P.team || !(t.type === 'busho' || t.isOfficer || t.isTaisho || (K1227NK && t.type === 'samurai'))) return amount;
    if (src.isPlayer) { t.heroDmg = (t.heroDmg || 0) + Math.max(0, Math.min(amount, t.hp)); return amount; }
    const pd = hyp(P.pos.x - t.pos.x, P.pos.z - t.pos.z);
    // 戦の定義が一人の将に heroReach（待つ間合い m）・heroWaitS（待つ秒）を付けた時はそれを使う（高遠の諏訪勝右衛門 11/18）
    if (src.team !== P.team || this.world.def.allyMayFinish || !P.alive || pd > (t.heroReach ?? 80)) return amount;
    // 弱ったまま 45 秒たっても主人公が来なければ、味方が討つ（戦を止めない）
    // K189（kaito 11/3「名のある将のとどめは主人公」）：本人が40m内に居る間は三分まで待つ（稲葉山の bot で、27m先の日根野を百秒後に味方が討った）
    const floor = t.maxHp * 0.15;
    if (t.hp - amount > floor || doomedNow(t, this.time)) return amount;
    if (t.heroWaitT == null) t.heroWaitT = this.time;
    // 12/27 クラウド 関ヶ原の持ち主 K1227HW（K189 の根・皆が通る一か所）：四十〜八十m の待ちを四十五秒→百二十秒に（寝返り・殿のように持ち場が散る段で、四十m を少し越えた将を味方が討っていた＝関ヶ原の豊久・平塚・戸田）。待ちは秒で切れるので段は止まらない。?k1227hw=0 で前
    if (this.time - t.heroWaitT > (t.heroWaitS ?? (pd <= 40 ? 180 : (K1227HW ? 120 : 45)))) return amount;
    return Math.max(0, t.hp - floor);
  },

  kill(t, src) {
    if (!t.alive || t.gone) return;
    if (K1489 && allyKill(t, src, this)) return;   // 任務の残りの敵は本人に残す（k1489_task.js）
    // 12/09 クラウドわ（おかしい所「史実」150・243・351・629・844）：戦で死んでいない将は、一度も打たれずに筋書きや失血の道で倒される時も手傷で退く
    if (HIST_SV && !t.dying && !t.isPlayer && t.mustLive !== false && histSurvives(this.world?.def, t)) {   // 筋書きが mustLive = false にして倒す時だけ倒れる
      t.mustLive = true; if (!(t.hp > 0)) t.hp = t.maxHp * WOUND_FLOOR; if (t.wounds) t.wounds.bleed = 0;
      if (!t.woundOut && !t.onWound) this.generalWounded(t, src);
      return;
    }
    if (ikiSpare(t, src)) return;
    // K708（kaito 11/26）：本物の弾・矢・刃の当たりの道の外から呼ばれた倒しは止め、近くの本物の敵に本当に撃たせる・斬らせる
    if (k708Gate(this, t, src)) return;
    { const P = this.playerUnit;
      if (src && !src.isPlayer && P && t.name && t.team !== P.team && (t.type === 'busho' || t.isOfficer || t.isTaisho || (K1227NK && t.type === 'samurai')) && (t.heroDmg || 0) >= t.maxHp * 0.25) src = P; }
    if (t.dying) { this.finishAid(t, false); return; }
    // 本人の重傷・討死は戦の側（playerDown）で決める（ここで倒すと決着の札が出ない）
    // RS0102-30e（?k0102hn=0 で前）：傷の道（takeDamage・失血・火・槍衾）は命を 0 にしてからここへ来る。命が残ったまま来るのは、筋書きが「倒す兵」を選ぶ輪に本人が混じった時だけ
    //   （武田 d11 の柵の斉射＝命 77〜100% から一発で倒れ、何にやられたかも出ない）。本人は倒さない。呼ばれた数は _honninKill に残す
    if (t.isPlayer && this.playerUnit === t) { if (K0102HN && t.hp > 0) { this._honninKill = (this._honninKill || 0) + 1; return; } t.hp = 0; return; }
    // 11/17 K113（kaito 11/5「HP が尽きると背を向けて去る」・11/6 九-4「命を0にしたら必ず倒れる」）：本人が命を0にした将は近習が救わず倒れる
    if (src && !src.isPlayer && t.isOfficer && !t.isTaisho && !(this.duel && !this.duel.auto && this.duel.foe === t) && !officerBroken(t) && !t.officerSaved) { this.officerStand(t); return; }
    if (shirizokuKill(this, t, src)) return;   // K1225SZ：この戦で死んでいない将は、手傷で歩いて退く
    if (this.duel && t === this.duel.foe) this.duelEnd(true);
    t.alive = false;
    // 12/14 kaito「一回殺した武将が、また別にスポーンしてきた」：討たれた名のある将を覚える（units.js が同じ名の新しい兵を名の無い者にする）
    if (t.name && !t.dupOf && !t.isPlayer) (this._slain || (this._slain = new Set())).add(t.team + '|' + String(t.name).replace(/^.* /, ''));
    // K587（12/02 kaito2 毎時）：オンラインの名目の備（g.pvpBack）の本物が、本人でない者の近い刃（五m 内）で倒れた数（butai が名目の減りを meleeK 倍にする）
    { const g = t.group; if (g?.pvpBack && src && !src.isPlayer && src.pos && hyp(src.pos.x - t.pos.x, src.pos.z - t.pos.z) < 5) g._meleeDead = (g._meleeDead || 0) + 1; }
    k708Note(this, t, src);
    // 倒した時は血しぶきを一度（設定の「血の見せ方」に従う。kaito 10/23 稲生 10）
    if (!t.isStruct && t.type !== "dummy" && t.type !== "porter") this.bleed(t, src, "kill", 1, "torso");
    // 背の布は倒れた時に外す。骨の姿が止まっても、布だけを宙へ残さない。
    // 地面へ残す指物は fallenKit が竿付きで置く。形と材質の参照は保つ。
    if (t.flag) {
      t.flag.removeFromParent();
      t.flag.visible = false;
      t.flag.userData.groundDetached = true;
    }
    if (t.dragging?.death?.helper === t) {
      const d = t.dragging; this.endAid(d); d.death.aid = true;
    }
    if (t.blob) t.blob.visible = false;
    t.hp = 0;
    t.deadT = 0;
    // 近くで倒れる重みだけを聞かせる。音の側でも連続する死傷を二組までに絞る。
    const contactFall = this.world.def.groundedFallImpact || this.world.def.contactFalls;
    // 生きた馬から落ちる乗り手は、地を打った時に鳴らす（下の unhorse で impactPending を立てる）
    const fallsOff = t.mounted && t.horse && (t.horseHp === undefined || t.horseHp > 0);
    if (t.type !== 'dummy' && !t.downed && !fallsOff && (!contactFall || t.mounted)) this.play('bodyFall', t.pos, 0.8);
    t.atk = null; t.swing = null; t.reload = null; t.target = null; t.bind = null;
    if (t.loopP) this.freeSama(t);
    t.fall = (Math.random() < 0.5 ? 1 : -1);
    t.fallAxis = Math.random() < 0.3 ? 'z' : 'x';
    // 倒れ方：打たれた向きと所で決める。多くは膝から力が抜けて崩れる
    const L = t.lastHit || {};
    const r = Math.random();
    let kind;
    // 乗り手の死だけでは生きた馬を倒さない。主を失えば空馬になって逃げる。
    if (t.mounted) kind = t.horse && (t.horseHp === undefined || t.horseHp > 0) ? 'unhorse' : 'horse';
    else if (L.from === 'back') kind = r < 0.65 ? 'forward' : 'crumple';
    else if (L.from === 'left' || L.from === 'right') kind = r < 0.55 ? 'side' : 'crumple';
    else if (L.wkind === 'gun' || L.wkind === 'charge' || (L.heavy && (L.wkind === 'thrust' || L.wkind === 'tsuki'))) kind = r < 0.55 ? 'back' : 'crumple';
    else if (L.part === 'leg' || L.part === 'thigh') kind = 'crumple';
    else if ((L.wkind === 'yoko' || L.wkind === 'sweep') && r < 0.65) kind = 'side';
    else if (L.severity < 0.3) kind = 'crumple';
    else if (L.severity > 0.7 && (L.wkind === 'kesa' || L.wkind === 'gyaku' || L.wkind === 'yoko')) kind = L.wkind === 'yoko' ? 'side' : 'forward';
    else kind = r < 0.5 ? 'crumple' : r < 0.7 ? 'forward' : r < 0.9 ? 'back' : 'side';
    // 横へは、打たれた側と反対へ倒れる
    // 志賀の切岸では、移動中の高さの遅れを板床と取り違えない。
    // 本当に床に乗る兵と室内は、その床を保つ。他の戦の判定は変えない。
    const onFloor = !!t.naka || (this.world.def.terrainContactFalls
      ? deckAt(t.pos.x, t.pos.z, t.pos.y) !== null
      : Math.abs(t.pos.y - this.world.heightAt(t.pos.x, t.pos.z)) > 0.35);
    t.death = deathOf({ kind, floor: onFloor, side: L.side ? -L.side : t.fall, t: 0, fwd: Math.random() < 0.6, pace: 1.1 - (L.severity ?? 0.5) * 0.3 + Math.random() * 0.1 });   // 12/12 し：形を揃える（unit_shape.js DeathShape）
    // 討たれる直前の肩と腰を、最初の短い間だけ倒れ方へ引き継ぐ。
    // 討死の時だけ数値を覚え、毎コマの形や材質は増やさない。
    if (this.world.def.carryFallPosture && !t.mounted && !t.isPlayer && !t.climb && !t.downed && t.body) {
      t.death.startBodyX = t.body.rotation.x; t.death.startBodyY = t.body.rotation.y;
      t.death.startBodyZ = t.body.rotation.z; t.death.startBodyHeight = t.body.position.y;
    }
    // 指定した戦の徒歩兵だけ、同時に撃たれても膝が折れる間をずらす。傷と戦力には触れない。
    if (!t.mounted && !t.isPlayer && this.world.def.fallPaceSpread) {
      t.death.pace += ((t.id * .61803398875) % 1 - .5) * this.world.def.fallPaceSpread;
    }
    t.death.cutTw = kind === 'side' && (L.wkind === 'yoko' || L.wkind === 'sweep');
    t.death.impactPending = !!contactFall && !t.mounted && !t.downed && t.type !== 'dummy';
    // 深手は戦力から外しても生存扱い。四人まで、救助は二組までで既存の体を使う。
    // 11/5 kaito BQ「HP を削っても死なずに歩いて去る」：討たれた兵は倒れたまま。這う・担がれて去るのは戦の定義が woundAid を立てた時だけ
    if (!F92SHINU && !IK1227 && this.world.def.woundAid && !t.mounted && !t.isPlayer && (!t.name || t.isSub) && !t.kerai && !t.isTomo && t.type !== 'busho' && t.type !== 'dummy' && !t.perch && !t.climb && !t.downed && Math.abs(t.pos.y - this.world.heightAt(t.pos.x, t.pos.z)) < 0.35 && L.part !== 'head' && L.part !== 'neck' && Math.random() < (L.heavy ? 0.2 : 0.65)) {
      let wounded = 0;
      for (const d of this.dead) if (!d.gone && d.death?.aid) wounded++;
      if (wounded < 4) {
        const D = t.death;
        D.kind = 'forward'; D.fwd = true; D.aid = true; D.aidT = 0; D.aidDur = 30 + Math.random() * 20;
        D.dx = -Math.sin(t.group?.facing ?? t.heading); D.dz = -Math.cos(t.group?.facing ?? t.heading);
        D.startX = t.pos.x; D.startZ = t.pos.z; D.source = src; D.seekAt = 1.5;
        t.alive = true; t.dying = true; t.noTarget = true; t.hp = 1;
        t.woundOut = { t: Infinity, to: { x: t.pos.x, z: t.pos.z } };
        t.heading = Math.atan2(D.dx, D.dz);
        if (t.wounds) t.wounds.bleed = 0;
      }
    }
    // 倒れる向きと所を人ごとにばらす（列のまま同じ向き・同じ間で並んで倒れないように）。よろめいて半歩ずれる
    if (!t.mounted && !t.isPlayer) {
      const sa = Math.random() * 6.283, sr = 0.15 + Math.random() * 0.35;
      Object.assign(t.death, { tw: (Math.random() - 0.5) * (this.world.def.variedFalls ? 4.8 : 1.2), sx: Math.sin(sa) * sr, sz: Math.cos(sa) * sr });
      // 大河内は、空いた場所とは別に、体が実際に崩れる側へ半歩よろめく。
      // 背を斬られても無関係な方向へ回り込み、土の上を滑る見え方を避ける。
      // 深手の救助は後で姿と移動をまとめて決める。床・馬上も対象にしない。
      if (this.world.def.weightedFallTravel && !t.death.floor && !t.death.aid) {
        const D = t.death;
        const forward = D.kind === 'forward' || D.kind === 'crumple' && D.fwd;
        const back = D.kind === 'back';
        const angle = t.heading + (forward ? 0 : back ? Math.PI : D.side * Math.PI / 2);
        D.tw *= D.cutTw ? 0.35 : 0.25;
        D.sx = Math.sin(angle) * sr; D.sz = Math.cos(angle) * sr;
      }
      // 急な坂（勾配 0.3 より急）で倒れた者は、坂の下へ 1〜3m ずり落ちる・転がる
      const W = this.world, e = 0.8, p = t.pos;
      const gx = (groundAt(W, p.x + e, p.z, p.y) - groundAt(W, p.x - e, p.z, p.y)) / (2 * e), gz = (groundAt(W, p.x, p.z + e, p.y) - groundAt(W, p.x, p.z - e, p.y)) / (2 * e);
      const sl = hyp(gx, gz);
      if (sl > 0.3 && !t.death.floor && !t.death.aid) {
        let k = Math.min(3, (sl - 0.2) * 5) * (0.7 + Math.random() * 0.5);
        // 大河内の泥坂は、緩い斜面でも数歩滑る氷面にしない。
        // 既存の勾配と個体差で距離を決め、討死時にだけ計算する。
        if (W.def.groundedMudSlide) k = Math.min(1.1, k * 0.32);
        t.death.roll = { x: -gx / sl * k, z: -gz / sl * k };
        if (W.def.groundedMudSlide) {
          t.death.roll.duration = 0.55 + k * 0.5;
          // 体の長軸と斜面がそろう時は回さず、横向きの胴だけわずかに流れる。
          t.death.roll.turn = Math.sin(t.heading) * (-gz / sl) - Math.cos(t.heading) * (-gx / sl);
          t.death.roll.turn *= Math.min(0.14, k * 0.16);
        }
      }
    }
    // 自分の一撃で討たれた者は一番大きく崩れる：打たれた向きへよろめいて倒れ、斬りは体が回る。突きは後ろへ倒れやすい。
    if (src?.isPlayer && src.pos && !t.mounted && !t.isPlayer && !t.death.aid && !t.death.floor && t.type !== 'dummy') {
      const D = t.death, dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, d = hyp(dx, dz) || 1;
      const thrust = L.wkind === 'thrust' || L.wkind === 'tsuki', cutK = L.wkind === 'kesa' || L.wkind === 'gyaku' || L.wkind === 'yoko' || L.wkind === 'sweep';
      if (thrust && D.kind !== 'forward' && Math.random() < 0.6) D.kind = 'back';
      const r = (thrust ? 0.8 : 0.55) + Math.random() * 0.35, x = t.pos.x + dx / d * r, z = t.pos.z + dz / d * r;
      if (this.aidWalkable(t, x, z) && !this.wallBetween(t.pos, -1, { x, z })) { D.sx = dx / d * r; D.sz = dz / d * r; }
      if (cutK) D.tw = (L.side || t.fall) * (1.1 + Math.random() * 0.9);
      D.pace = Math.max(D.pace, 1.15);
    } else if (src?.pos && src !== t && !t.mounted && !t.isPlayer && !t.death.aid && !t.death.floor && t.type !== 'dummy' && !this.world.def.weightedFallTravel) {
      // 11/19 K365 cloud-40：兵どうしで討たれた者は、よろめく向きが打ち手と無関係（ばらばら）だった。
      //   打ち手から離れる向きへ半歩よろめく（突き・鉄砲は押されて少し大きく後ろへ、斬りは体が回る）。自分が討った時よりは小さく
      const D = t.death, dx = t.pos.x - src.pos.x, dz = t.pos.z - src.pos.z, d = hyp(dx, dz) || 1;
      const push = L.wkind === 'thrust' || L.wkind === 'tsuki' || L.wkind === 'gun', cutK = L.wkind === 'kesa' || L.wkind === 'gyaku' || L.wkind === 'yoko' || L.wkind === 'sweep';
      const r = (push ? 0.5 : 0.3) + Math.random() * 0.25, x = t.pos.x + dx / d * r, z = t.pos.z + dz / d * r;
      if (this.aidWalkable(t, x, z) && !this.wallBetween(t.pos, -1, { x, z })) { D.sx = dx / d * r; D.sz = dz / d * r; }
      if (cutK) D.tw = (L.side || t.fall) * (0.7 + Math.random() * 0.6);
    }
    // 倒れた後に少しだけ手足が動く者がいる（近くの者だけ・同時に四人まで。最後は静かな亡骸へ戻す）
    if (!t.mounted && !t.isPlayer && !t.death.aid && t.type !== 'dummy' && t.camD < 30 && Math.random() < (src?.isPlayer ? 0.6 : 0.3)) {
      let n = 0;
      for (const d of this.dead) if (!d.gone && d.death && d.death.throe > d.death.th) n++;
      if (n < 4) { t.death.throe = 2.4 + Math.random() * 2.4; t.death.th = 0; }
    }
    // 鳥取の密集した持ち場だけ、倒れる先を空いた地面へ半歩ずつ探す。
    // 深手の救助・室内・馬上は従来どおり。討死時にだけ調べる。
    const mk3 = !this.world.def.spreadFalls && mk3n();   // 旗の無い戦：歩幅は小さく（0.5・0.9・1.3m）、1.2m 空けば止める（土の上を滑って見えない幅）
    if ((this.world.def.spreadFalls || mk3) && !t.mounted && !t.isPlayer && !t.death.floor && !t.death.aid) {
      const D = t.death;
      const weighted = this.world.def.weightedFallTravel;
      const direction = weighted ? Math.atan2(D.sx, D.sz) : 0;
      let best = -1, sx = D.sx, sz = D.sz;
      // 01/02 kaito2 フル五（束3 骸の並び・docs/specs/k0102_muku_narabi.md）：水の中は倒れ先の候補から外れるので、川の浅瀬で討たれた兵（姉川は候補の四割）は空きへ寄れず、
      //   立っていた列のまま肩を接して並んだ。本人が水の中に立って討たれた時だけ、水の中の候補も通す（深さは今の「高さの差 0.35m まで」の調べが守る・?k0102mz=0 で前）
      //   同じ日の続き：坂では「高さの差 0.35m まで」で候補が弾かれ（金ヶ崎は候補の 25%・箕作 17%）、坂の戦の線で亡骸が重なった。旗の無い戦は、歩幅の 0.55 倍までの高さの差を許す（1.3m 先で 0.72m・石垣の段は越えない・?k0102sk=0 で前）
      const wet = (K0102MZ && this.world.inWaterAt?.(t.pos.x, t.pos.z) ? 1 : 0) | (K0102SK && mk3 ? 2 : 0);
      for (let i = 0; i < 25; i++) {
        // 密集でも前後を逆転させない。倒れ込む側の草鞋一歩分で空きを探す。
        // 兵の位置・人数・当たりは保ち、既存の候補数と壁の調べだけを使う。
        const a = weighted ? direction + (((i * .61803398875) % 1) - .5) * 1.8 : t.id * 2.39996 + i * 2.39996;
        const r = i === 0 ? 0 : weighted ? .25 + Math.floor((i - 1) / 8) * .2 : mk3 ? .5 + Math.floor((i - 1) / 8) * .4 : .7 + Math.floor((i - 1) / 8) * .65;
        const dx = i === 0 ? D.sx : Math.sin(a) * r, dz = i === 0 ? D.sz : Math.cos(a) * r;
        const x = t.pos.x + dx + (D.roll?.x || 0), z = t.pos.z + dz + (D.roll?.z || 0);
        if (!this.aidWalkable(t, x, z, wet) || this.wallBetween(t.pos, -1, { x, z })) continue;
        let gap = 9;
        for (const d of this.dead) {
          if (d.gone || Math.abs(d.pos.y - t.pos.y) > .8) continue;
          const ox = d.pos.x + (d.death?.sx || 0) + (d.death?.roll?.x || 0);
          const oz = d.pos.z + (d.death?.sz || 0) + (d.death?.roll?.z || 0);
          gap = Math.min(gap, (x - ox) ** 2 + (z - oz) ** 2);
        }
        if (gap > best) { best = gap; sx = dx; sz = dz; }
        if (gap >= (mk3 ? 1.2 : 2.2) ** 2) break;
      }
      D.sx = sx; D.sz = sz;
    }
    if (t.death.aid) { t.death.tw = 0; t.death.sx = 0; t.death.sz = 0; }
    if (this.world.def.blockedFallTravel && !t.mounted && !t.isPlayer && !t.death.floor && !t.death.aid) {
      const D = t.death;
      const step = fallTravelScale(this, t.pos, D.sx || 0, D.sz || 0);
      D.sx *= step; D.sz *= step;
      if (D.roll) {
        // 滑り始めは半歩のよろめきと重なる。開始点と終了点の両方から壁を調べる。
        fallFrom.set(t.pos.x + D.sx, t.pos.y, t.pos.z + D.sz);
        const slide = Math.min(fallTravelScale(this, t.pos, D.roll.x, D.roll.z),
          fallTravelScale(this, fallFrom, D.roll.x, D.roll.z));
        D.roll.x *= slide; D.roll.z *= slide;
        if (this.world.def.groundedMudSlide) D.roll.turn *= slide;
      }
    }
    // 馬上で弾・矢に倒れた者は、駆ける勢いのまま前へ投げ出される（横へずり落ちず）
    if (kind === 'unhorse' && (L.wkind === 'gun' || L.wkind === 'arrow') && hyp(t.vel.x, t.vel.z) > 3) t.death.throwF = true;
    if (kind === 'unhorse') this.unhorse(t);
    // 馬ごと倒れる者は、手の武器をすぐ落とす（徒歩の者は倒れながら落とす）
    if (kind === 'horse') this.dropWeapon(t);
    const g = t.group;
    if (g) {
      // 死傷は人数に対する割合で響く。個人の恐怖と連鎖は別に残す。
      g.morale -= (100 / Math.max(6, g.initial + (g.reserveCount || 0))) * 0.85 * (this[ASSIST]?.support && g.team === this.playerUnit?.team ? 0.7 : 1);   // 援護を強くした時は味方が崩れにくい
      if (t === g.leader) {
        g.morale -= 30;
        if (this.hooks.onLeaderKilled) this.hooks.onLeaderKilled(g, src);
        // 部隊長の死：一定確率で混乱
        for (const o of g.units) if (o.alive && Math.random() < 0.45) o.confused = 4 + Math.random() * 4;
      }
      // 11/7 共通（背を向けるのは退く下知か、組の頭が討たれた時だけ）：頭を討たれた組は、その場で崩れて自分の城・本陣の方へ逃げる。
      //   自分の組・不退転の組・町の者は除く（崩れは army_groups の updateGroups が次のコマで始める）
      if (!g.isPlayerSquad && !g.noRout && !g.civ && (t === g.leader || t === groupHead(g))) g.morale = Math.min(g.morale, 15);
    }
    if (t.type === 'busho') {
      // 周りの隊は、隊ごとに一度だけ揺らぐ（兵一人ごとに下げると、一度に潰走してしまう）
      const seen = new Set();
      this.forNear(t.pos.x, t.pos.z, 30, (o) => { if (o.team === t.team && o.group) seen.add(o.group); });
      for (const og of seen) og.morale -= 6;
    }
    if (t.tag === 'flag' && g) g.morale -= 15;
    moraleDeath(this, t);
    if (this.lethal) lethalDeath(this, t);
    // 隣の兵が倒れた瞬間、顔をそちらへ向ける。目の前の敵を迎えている者・敗走中の者は振り返らない
    if (!t.isPlayer) this.noticeFallen(t);
    // 前の段が倒れたら、同じ列の後ろの者が前へ出て穴を埋める（槍・侍の横陣と槍衾。鉄砲の段は gunRotate、騎馬の混じる隊は塊のまま）
    //   自分の組も、横に並んで持ち場を守る時（待て・槍衾・かかれ）は同じように穴を埋める
    if (g && !g.isGun && !(g.cavShare > 0.1) && (g.formation === 'line' || g.formation === 'yari') && !g.marching && (!g.isPlayerSquad || g.order === 'hold' || g.order === 'yari' || g.order === 'attack')) {
      const { cols } = g.layout(g.initial);
      for (let s = t.slot + cols; s < g.initial; s += cols) {
        const o = g.units.find((x) => x.slot === s);
        if (o && o.alive && !o.fleeing && !o.isPlayer && !o.name && o !== g.leader && !o.stdHeld && !o.woundOut && !o.rearWound && !o.climb && !o.perch && !o.mounted && !o.downed && !(o.pinT > this.time) && !(o.stagger > 0) && !o.dragging && !o.atk && !o.swing && !o.bind && o.type !== 'porter') { o.slot = t.slot; t.slot = s; break; }
      }
    }
    // 叫び：一撃で倒れた者（重い一撃・弾）はほとんど声を上げず、じわじわ削られた者はうめく
    // K635③（kaito 11/21 音の要件書「死：必ず叫ばせない」）：近く（30m）で倒れた者だけ、無言35%・息35%・短い声20%・大きい声8%・長い声2%。
    //   鉄砲・重い一撃は無言で崩れる割合を高く（70%）。声は war_speech の die（同じ録音は25秒あける）
    if (!t.isPlayer && !(t.camD > 30)) {
      const r = Math.random(), q = L.heavy || L.wkind === 'gun' ? 0.7 : 0.35, br = q + (1 - q) * 0.54;
      if (r >= q && r < br) this.play('soldierBreath', t.pos, 0.8);
      else if (r >= br) this.play('dieVoice', t.pos, r > 0.98 ? 3 : r > 0.9 ? 2 : 1);
    }
    // 自分が名のある武将を討った：まわりの味方が「ようやった」と声を上げ、得物を突き上げる
    if (t.type === 'busho' && src && src.isPlayer) {
      this.forNear(src.pos.x, src.pos.z, 22, (o) => { if (o.alive && o.team === src.team && !o.isPlayer && !o.target && !o.fleeing && !o.group?.routed && !o.woundOut && !o.rearWound && !o.downed && !(o.pinT > this.time) && !(o.stagger > 0) && !o.atk && !o.swing && !o.dragging && !o.climb && !o.bind && Math.random() < 0.6) o.cheer = 1 + Math.random() * 0.6; });
      this.play('shout', src.pos, 0.8);
    }
    if (!(F75_MESH && !t.mesh)) this.dead.push(t);   // 12/19 F75：形の無い者を亡骸の列に入れない（長宗我部 c15 の落ちの元・?f75mesh=1）
    t.killedAt = this.time;
    this.corpseAt(t, 1);
    k537Float(this, t);   // K537（kaito 11/20）：本人のまわりの深い水で倒れた者は水面に浮かせる（k537_float.js・?k537=0 で前）
    k786Kill(this, t, src);   // K786（kaito 12/06）：まれな首・腕・脚の欠損（gore_k786.js・?k786=0 で前）
    this.trimCorpses();
    // 討った者は一呼吸（0.5〜1 秒）止まって息をつく
    if (src && !src.isPlayer && src.alive && src.pos) src.pauseT = this.time + 0.5 + Math.random() * 0.5;
    if (!t.dying && this.hooks.onKill) this.hooks.onKill(t, src);
  },

  // 倒れた体のある所（2m の升ごとの数）。生きた兵はその上をゆっくり歩く
  corpseAt(t, k) {
    const C = this.corpses || (this.corpses = new Map());
    const key = k > 0 ? (t.corpseKey = (Math.floor(t.pos.x / 2) + 20000) * 40000 + Math.floor(t.pos.z / 2) + 20000) : t.corpseKey;
    const n = (C.get(key) || 0) + k;
    if (n > 0) C.set(key, n); else C.delete(key);
    // 11/18 クラウドす（樫井④ look_2112_t201）：升ごとの亡骸の一覧。近くの味方が亡骸の上に立たず半歩よける（army_move の steer）
    const L = this.corpseCells || (this.corpseCells = new Map());
    let a = L.get(key);
    if (k > 0) { if (!a) L.set(key, a = []); if (!a.includes(t)) a.push(t); }
    else if (a) { const i = a.indexOf(t); if (i >= 0) a.splice(i, 1); if (!a.length) L.delete(key); }
  },
  // 12/12 クラウドし（K365 重さ・全戦）：倒れ終わり（animDeath の t>0.9）の dropHat が、その姿の笠だけの形と脱げた頭を
  //   初めて作るコマが太っていた（高遠の長いコマに約 5ms／CPU 四倍遅く・諏訪原は携帯だけ swHatWarm で先に作っていた）。
  //   倒れ始めに姿の鍵を列に積み、groundTick から一コマ一つだけ先に作る（作った形は共通の置き場に残る・見た目と落とす数は同じ）。?k1212hat=0 で前
  hatWarmQ(u) {
    if (!K1218HAT) return;
    if (typeof window !== 'undefined' && window.__apx?.k1212hat0) return;
    const L = u.look;
    if (!L || u.isPlayer || !u.head || u.hatOff) return;
    if (!(L.hat === 'jingasa' || L.hat === 'jingasa_n' || (this.world.def.fallenHelmets && L.hat?.startsWith('kabuto')))) return;
    const rate = this.world.def.hatDropRate;
    if (rate != null && ((u.id * 0.737) % 1) >= rate) return;
    if (u.id % 3 !== 0 && !L.hat?.startsWith('kabuto')) return;
    let key = u._hatL === L ? u._hatK : null;
    if (!key) { try { key = lookKey(L); } catch (e) { return; } u._hatL = L; u._hatK = key; }
    const seen = this._hatSeen || (this._hatSeen = new Set());
    if (seen.has(key)) return;
    seen.add(key);
    const q = this._hatQ || (this._hatQ = []);
    if (q.length < 12) q.push(key, L);
  },
  // 12/12 クラウドし 三（K365 重さ・全戦）：開戦 0.9〜3秒に本人の六十m 内の兵の笠・兜の形を一コマ一つずつ作り、
  //   布施・上野原で一コマ 15〜30ms（兜の形）の山になっていた。読み込みの間（buildRest）に同じ兵の形を先に作る
  //   （一つの形ごとに支度へ一コマ返す・作る形と数は同じ・作った姿は _hatSeen に入り戦の中では作らない）。?k1212hpre=0 で前
  *hatWarmPre() {
    if (!K1218HAT) return;
    if (typeof window !== 'undefined' && (window.__apx?.k1212hat0 || /[?&]k1212hpre=0\b/.test(location.search))) return;
    const me = this.playerUnit; if (!me) return;
    const U = this.units, q = this._hatQ || (this._hatQ = []);
    let made = 0;
    for (let i = 0; i < U.length && made < 24; i++) {
      const u = U[i];
      if (!u.alive || u.gone || Math.abs(u.pos.x - me.pos.x) > 60 || Math.abs(u.pos.z - me.pos.z) > 60) continue;
      this.hatWarmQ(u);
      while (q.length && made < 24) {
        const key = q.shift(), L = q.shift(); made++;
        const bare = L.hat === 'jingasa' || L.hat === 'jingasa_n';
        try { bodyGeometry(key, L, true, bare ? 'fallenHat' : 'head'); } catch (e) { /* 落ちる時に作る */ }
        yield;
        try { headOf(L, true); headOf(L, false); } catch (e) { /* 落ちる時に作る */ }
        yield;
      }
    }
    this._hatStep = 0;
  },
  hatWarmTick() {
    if (!K1218HAT) return;
    const q = this._hatQ || (this._hatQ = []);
    //   打たれた拍子（slam・kneel）の dropHat は生きた兵に出るので、列が空の時は〇・三秒ごとに本人の六十m 内の兵を一人だけ見て積む（諏訪原の swHatWarm を全戦へ）
    if (!q.length) {
      if (typeof window !== 'undefined' && window.__apx?.k1212hat0) return;
      const me = this.playerUnit; if (!me) return;
      if ((this._hatScanT = (this._hatScanT || 0) + 1) < 18) return;
      this._hatScanT = 0;
      const U = this.units, n = U.length; if (!n) return;
      let i = this._hatScanI || 0;
      for (let c = 0; c < n && !q.length; c++) {
        const u = U[i = (i + 1) % n];
        if (!u.alive || u.gone || Math.abs(u.pos.x - me.pos.x) > 60 || Math.abs(u.pos.z - me.pos.z) > 60) continue;
        this.hatWarmQ(u);
      }
      this._hatScanI = i;
      if (!q.length) return;
    }
    // 12/12 クラウドし 二：一つの姿の三つの形（笠・兜の形 6〜24ms・脱げた頭の近い形・遠い形）を一コマで作り、高遠で一コマ 34〜87ms の山になっていた。
    //   一コマに一つの形だけ作り、兵の更新がここまでで普段（ならし）より重いコマ（湧き・組みと重なったコマ）は作らずに次へ回す（四十コマ待てば作る）。
    //   作る形と数は同じ・作れなかった分は今まで通り落ちる時に作る。?k1212hq2=0 で前
    if (K1212HQ2 && !(typeof window !== 'undefined' && window.__apx?.k1212hq2off)) {
      const el = performance.now() - (this._updT0 || 0), av = this._hatEl == null ? el : this._hatEl;
      this._hatEl = av + (Math.min(el, av * 3 + 2) - av) * 0.1;
      if (el > av * 1.25 + 1 && (this._hatSkip = (this._hatSkip || 0) + 1) < 40) return;
      this._hatSkip = 0;
      const key = q[0], L = q[1], k = this._hatStep || 0;
      try {
        if (k === 0) { const bare = L.hat === 'jingasa' || L.hat === 'jingasa_n'; bodyGeometry(key, L, true, bare ? 'fallenHat' : 'head'); }
        else if (k === 1) headOf(L, true); else headOf(L, false);
      } catch (e) { /* 作れなければ落ちる時に作る */ }
      if (k >= 2) { this._hatStep = 0; q.splice(0, 2); } else this._hatStep = k + 1;
      return;
    }
    const key = q.shift(), L = q.shift();
    try { const bare = L.hat === 'jingasa' || L.hat === 'jingasa_n'; bodyGeometry(key, L, true, bare ? 'fallenHat' : 'head'); headOf(L, true); headOf(L, false); } catch (e) { /* 作れなければ落ちる時に作る */ }
  },
  // 陣笠を頭から落とす：頭の形を顔だけにし、笠だけの形を頭の先の地面に置く（骨の体は humans.js が u.hatOff を見て頭の笠を隠す）
  dropHat(u) {
    if (u.hatOff || !K1218HAT) return;
    // def.world.hatDropRate（0〜1）：笠を落とす者の割合（11/8 小牧 八1：地に何十も転がる陣笠が倒れた兵より目立った）
    const rate = this.world.def.hatDropRate;
    if (rate != null && ((u.id * 0.737) % 1) >= rate) return;
    const L = u.look;
    if (!L || !(L.hat === 'jingasa' || L.hat === 'jingasa_n' ||
      (this.world.def.fallenHelmets && L.hat?.startsWith('kabuto'))) || !u.head || u.isPlayer) return;
    // 11/25 K522（姉川の川の中）：水に落ちた笠が水面に何枚も浮いて見えた。水の中では落とさない（全戦の川・堀で同じ）
    if ((this.world.waterDepthAt?.(u.pos.x, u.pos.z) || 0) > 0.1) return;
    // 11/8 critic60（八1・稲生 f_11・f_12・木津 33・志賀 48）：落ちた笠が倒れた兵より多く、黒い円錐やテントの列に見えた。落とすのは三人に一人
    if (u.id % 3 !== 0 && !L.hat?.startsWith('kabuto')) return;
    const key = lookKey(L);
    // 落とすのは笠だけ。頭・面頬まで複製すると、亡骸の横に首が浮いて見える。
    const bare = L.hat === 'jingasa' || L.hat === 'jingasa_n';
    const g = bodyGeometry(key, L, true, bare ? 'fallenHat' : 'head');
    if (!g) return;
    u.head.geometry = headOf(L, true);
    lodSwap(u.head, u.head.geometry, headOf(L, false));
    // 頭のてっぺんのすぐ先。笠は上を向いて地面に伏せる（少し傾く）
    u.mesh.updateMatrixWorld(true);
    const hp = new THREE.Vector3(0, 1.62, 0).applyMatrix4(u.head.matrixWorld);
    const tp = new THREE.Vector3(0, 1.9, 0).applyMatrix4(u.head.matrixWorld);
    // 12/12 F08（1.11 黒い三角の二本目・北条 h04 の体の無い陣笠）：骨の人・焼いた束で描く兵の部品の頭（u.head）は描かずに別の所に置かれ、
    //   その行列から笠の場所を取ると、持ち主から 60〜70m 離れた所（h04 の 100 秒で落とした 28 枚とも）に笠だけが転がっていた。
    //   頭の場所を兵の今の位置と向き（立ち姿の頭の高さ）から取る（笠の形・数・傾け・地面への寝かせは同じ）。司令塔の判断で既定入り・?f08hat=0 で前
    if (f08hatOn()) { const sc = u.mesh.scale.y || 1, hd = u.heading || 0; hp.set(u.pos.x, u.pos.y + 1.62 * sc, u.pos.z); tp.set(u.pos.x + Math.sin(hd) * 0.1, u.pos.y + 1.9 * sc, u.pos.z + Math.cos(hd) * 0.1); }
    const dx = tp.x - hp.x, dz = tp.z - hp.z, dl = hyp(dx, dz) || 1;
    const sd = (u.id * 0.37) % 1 - 0.5;
    // 11/8 critic60 森部（四6）：笠が体から離れて転がって見えた。頭のすぐ先（0.1m）に、横へもずらさずに伏せる
    const x = hp.x + dx / dl * 0.1 - dz / dl * sd * 0.12, z = hp.z + dz / dl * 0.1 + dx / dl * sd * 0.12;
    const y = this.world.heightAt(x, z);
    const m = new THREE.Mesh(g, MAT);
    m.castShadow = true;
    // 形は立ち姿の体の座標（縁の高さ 約 1.64）。縁が地面に着くよう下げる
    m.position.set(x, y - 1.63, z);
    m.rotation.set(0, u.id * 2.4, 0);
    const buriedHat = this.world.def.battleKey === 'inabayama';
    const tilt = (buriedHat ? 0.55 : 0.42) + ((u.id * 0.61) % 1) * 0.2;   // 11/8：真上を向いた円錐に見せず、横へ転がった笠に
    m.rotateOnWorldAxis(new THREE.Vector3(Math.cos(u.id), 0, Math.sin(u.id)), tilt);
    if (true || this.world.def.slopeLitter) alignLitter(m, this.world, hp.y);
    // 傾けた分、縁の低い側が沈まないよう少し持ち上げる
    m.position.y += Math.sin(tilt) * 0.4;
    // 回した中心が笠の真ん中になるよう、回す前の中心（0, 1.66, 0）の分を戻す
    const c0 = new THREE.Vector3(0, 1.66, 0).applyQuaternion(m.quaternion);
    m.position.x += -c0.x; m.position.z += -c0.z; m.position.y += 1.66 - c0.y;
    {
      // 落とす時だけ、笠の縁と兜を斜面・板床へ合わせる。
      m.scale.copy(u.mesh.scale);
      if (true) {
        contactLitter(m, this.world, hp.y);
        if (buriedHat) m.position.y -= 0.12;
      } else {
        const p = g.attributes.position, point = new THREE.Vector3();
        let lift = -Infinity;
        m.updateMatrix();
        for (let i = 0; i < p.count; i++) {
          point.fromBufferAttribute(p, i).applyMatrix4(m.matrix);
          lift = Math.max(lift, groundAt(this.world, point.x, point.z, hp.y) + 0.015 - point.y);
        }
        if (Number.isFinite(lift)) m.position.y += lift - (buriedHat ? 0.12 : 0);
      }
    }
    this.scene.add(m);
    u.hatOff = m;
    this.keepLitter(m);
  },

  // 脇差を抜く：鉄砲は足もとに置き、短い刀で斬り合う（撃つのはやめる）
  drawSidearm(u) {
    // K645③：鉄砲は足もとに置くだけ。寄った敵が離れたら拾い直して撃ち戻る（pickGun）。拾うために筒と手の中の据わりを覚えておく
    if (u.type === 'gun' && !u.isPlayer && !u.sidearm) {
      const gw = u.wpn?.parent ? u.wpn : null;   // 筒の形を持たない兵（描かない兵）は値だけ覚える
      u._gunKit = { orig: u.wpn, w: gw, hand: gw?.parent, p: gw?.position.clone(), q: gw?.quaternion.clone(), s: gw?.scale.clone(), range: u.range, cdBase: u.cdBase, windup: u.windup, dmg: u.dmg, reach: u.reach, kind: u.wpnKind };
    }
    this.dropWeapon(u);
    const w = makeWeapon('sword');
    w.scale.setScalar(0.72);   // 脇差（打刀より短い）
    u.hand.add(w); u.wpn = w; u.wpnKind = 'sword'; u.sidearm = true; u.dropped = null;
    u.range = 0; u.cdBase = 1.7; u.cd = Math.min(u.cd, 0.6); u.windup = 0.5; u.dmg = 9; u.reach = 1.25; u.reload = null; u.atk = null; u.swing = null;
    if (u.camD < 30) this.play('swing', u.pos, 0.3);
  },
  // K645③（kaito 11/23「鉄砲隊は敵が届く所にいる間はずっと撃ち続ける」）：脇差を抜いた鉄砲足軽が、近くの敵が去った後も刀のまま立ち尽くしていた（関ヶ原の鉄砲の四割）。
  //   足もとに置いた筒がまだ地にあれば拾い上げ、手の据わりと撃ち手の値を戻す（込めから始める）。筒が薄れて消えていれば拾わない
  pickGun(u) {
    const K = u._gunKit;
    if (!K) return false;
    let w = K.w;
    // 置いた筒が足もとの散らかりの間引きで薄れた・消えた時は、腰の替えの筒を構える（同じ形をもう一つ作る。拾い直しは一人一度きりの稀な事）
    if (w && (w.parent !== this.scene || w.userData.groundFadeAt != null)) { w = makeWeapon('gun'); w.userData.spare = true; }
    if (w && !K.hand?.parent) return false;
    if (u.wpn && u.wpn !== w && u.wpn.parent) u.wpn.parent.remove(u.wpn);
    if (w) {
      if (w.parent === this.scene) this.scene.remove(w);
      const L = this.litter; if (L) { const i = L.indexOf(w); if (i >= 0) L.splice(i, 1); }
      w.userData.groundKept = false; w.userData.groundAt = undefined;
      w.position.copy(K.p); w.quaternion.copy(K.q); w.scale.copy(K.s);
      K.hand.add(w);
      if (w.userData.ember) w.userData.ember.visible = true;
    }
    u.wpn = w || K.orig; u.wpnKind = K.kind; u.sidearm = false; u.dropped = null; u._gunKit = null;
    u.range = K.range; u.cdBase = K.cdBase; u.windup = K.windup; u.dmg = K.dmg; u.reach = K.reach;
    u.atk = null; u.swing = null; u.target = null; u.aiT = 0;
    this.startReload(u); u.cd = Math.min(u.cd, 6 + Math.random() * 4); if (u.reload) u.reload.dur = u.cd;   // 拾って火縄を吹き直す間（込め直しの半ばほど）
    return true;
  },
  // 手の武器を地面に落とす（地面の傾きに沿わせる）
  dropWeapon(t) {
    const w = t.wpn;
    if (!w || !w.parent || t.isPlayer || t.dropped === w) return;
    w.parent.remove(w);
    flexSpear(w, 0, false, 0);
    const B = w.userData.bow;
    if (B) { if (F53YUMI || (typeof window !== 'undefined' && window.__apx?.f53yumi)) B.near = true; setBowDraw(w, 0, null); B.ar.visible = false; }
    if (w.userData.gunMade) w.userData.ember.visible = false;
    const mk3 = !this.world.def.spreadFalls && mk3n();
    const spread = (this.world.def.spreadFalls || mk3) && !t.mounted && !t.death?.floor;
    const spear = !!w.userData.flex;
    const D = t.death;
    const aligned = this.world.def.groundedFalls && D && !t.mounted && !D.floor && !D.aid && spear && D.kind !== 'unhorse';
    // 槍は隊の進む軸に沿って倒す。大きな横振れで隣の柄を横切らせない。
    let a = (spear ? (t.group?._face ?? t.group?.facing ?? t.heading) + (t.id % 5 - 2) * 0.055 : t.heading + (spread ? (D?.tw || 0) + (t.id % 5 - 2) * .65 : (Math.random() - 0.5) * 1.5)) + (B ? Math.PI / 2 : 0);
    if (spear) { w.userData.groundSpear = true; w.userData.owner = t; }   // owner：K1227YARI（army_ground.js）が持ち主の体の遠さを見る
    // 11/18 手取川：地に落ちた長柄の黒漆が空を映して長い白い線に浮くので、泥で曇らせた材質へ（折れた先の節も）
    if (spear) { const LM = litterMaterial(); w.traverse((m) => { if (m.isMesh && m.material === MAT) m.material = LM; }); }
    if (aligned) {
      // 倒れる途中の手ではなく、寝た体の足から頭への向きに沿わせる。
      // 横倒し・後ろ倒し・斜めの崩れも、体と同じ回転順で地面へ写す。
      const lie = Math.PI / 2 * 0.96;
      const side = D.kind === 'side' || D.kind === 'crumple' && !D.fwd;
      // 横斬りの肩を寝かせる戦では、倒れる途中の斜め姿で槍だけを固定しない。
      const cutTw = D.cutTw && !(this.world.def.settledSpearFalls && this.world.def.settleSideFalls);
      const rx = side ? (cutTw ? lie * 0.45 : 0) : D.kind === 'back' ? -lie : lie;
      const rz = side ? -D.side * lie * (cutTw ? 0.8 : 1) : 0;
      a = t.heading + (D.tw || 0) + (D.roll ? 0.5 * (D.side || 1) : 0)
        + Math.atan2(-Math.sin(rz), Math.sin(rx) * Math.cos(rz));
    }
    const moved = spread || aligned;
    const x = t.pos.x + (moved ? D?.sx || 0 : 0) + (aligned ? D.roll?.x || 0 : 0) + Math.sin(a + (aligned ? Math.PI / 2 : 1.2)) * 0.45;
    const z = t.pos.z + (moved ? D?.sz || 0 : 0) + (aligned ? D.roll?.z || 0 : 0) + Math.cos(a + (aligned ? Math.PI / 2 : 1.2)) * 0.45;
    const L = (w.userData.tip || 1) - (w.userData.butt || -0.3);
    // 長い堤では握りの前後が非対称。実際の石突と穂先で坂を測る。
    const longSpear = spear && this.world.def.longitudinalSpearFalls;
    const back = longSpear ? -(w.userData.butt || -0.3) : L * 0.4;
    const front = longSpear ? (w.userData.tip || 1) : L * 0.6;
    const x0 = x - Math.sin(a) * back, z0 = z - Math.cos(a) * back;
    const x1 = x + Math.sin(a) * front, z1 = z + Math.cos(a) * front;
    const y0 = groundAt(this.world, x0, z0, t.pos.y);
    const y1 = groundAt(this.world, x1, z1, t.pos.y);
    const slopeLitter = this.world.def.slopeLitter;
    w.position.set(x, (slopeLitter ? y0 + (y1 - y0) * back / L : (y0 + y1) / 2) + 0.03, z);
    // 高画質は横の傾きも含めて法線へ回す。他の画質は従来の角度を保つ。
    const slope = true && !longSpear ? 0 : slopeLitter ? Math.atan2(y1 - y0, L) : Math.max(-0.35, Math.min(0.35, Math.atan2(y1 - y0, L)));
    if (w.userData.standard) {
      // 幟は縦の柄を竿ごと寝かせる。布だけを宙に立てたまま残さない。
      w.rotation.set(Math.PI / 2 - slope, a, 0, 'YXZ');
      if (t.standardFlag) {
        t.standardFlag.visible = true;
        // 全戦で布を地に垂らす。竿は元の長さのまま、布だけ皺にする。
        this.foldGroundFlag(t.standardFlag);
      }
    } else w.rotation.set(-slope, a, B ? Math.PI / 2 : 0, 'YXZ');
    if (true) {
      // 中央の急な法線で上書きすると、長柄の端を支えるため全体が宙へ上がる。
      if (!longSpear) alignLitter(w, this.world, t.pos.y);
      // 長柄は地へ刺した棒・宙へ斜めに立つ棒にしない（全戦の共通）
      // 志賀の急斜面では刀も法線に沿って立つ。接地で持ち上げる前に刃を寝かせる。
      if ((spear || w.userData.kind === 'sword') && !w.userData.standard) flattenLitter(w);
      if (spear && !w.userData.standard) { seatLitterAxis(w, this.world, t.pos.y, w.userData.butt ?? -0.3, w.userData.tip ?? 1); }
      else if (w.userData.standard && K1224SS) seatLitterAxis(w, this.world, t.pos.y, w.userData.butt ?? -1.05, w.userData.tip ?? 2.55, 'y');   // 12/24 戸次川の持ち主：倒れた幟の竿の片端が坂で宙に浮く（361秒の写真）＝竿の両端の下の地面に沿わせる。?k1224ss=0 で前   // K639 ⑮：柄の両端の下の地面に沿わせる（端を宙に残さない）
      contactLitter(w, this.world, t.pos.y, 0.025);
    } else if ((t.wpnKind || t.lookWeapon) === 'sword') {
      // 刀を落とす時だけ刃と柄を支える。坂へ埋めず、浮かせすぎない。
      const point = new THREE.Vector3();
      if (!w.geometry.boundingBox) w.geometry.computeBoundingBox();
      const box = w.geometry.boundingBox;
      w.updateMatrix();
      let lift = -Infinity;
      for (let i = 0; i <= 6; i++) {
        point.set(0, box.min.y, box.min.z + (box.max.z - box.min.z) * i / 6).applyMatrix4(w.matrix);
        lift = Math.max(lift, groundAt(this.world, point.x, point.z, t.pos.y) + 0.025 - point.y);
      }
      if (Number.isFinite(lift)) w.position.y += lift;
      // 11/8 critic60 有岡（四5）：夜の地面に落ちた刀が白く光った。地に落ちた刃は土と露で曇らせ、空の映り込みを抑える（材質は元ごとに一つだけ作って使い回す）
      w.traverse((m) => {
        if (!m.isMesh || !m.material || Array.isArray(m.material)) return;
        let dull = DULL_BLADE.get(m.material);
        if (!dull) { dull = m.material.clone(); if ('roughness' in dull) dull.roughness = Math.max(dull.roughness ?? 0, 0.75); if ('metalness' in dull) dull.metalness = Math.min(dull.metalness ?? 0, 0.35); if ('envMapIntensity' in dull) dull.envMapIntensity = 0.2; DULL_BLADE.set(m.material, dull); }
        m.material = dull;
      });
    }
    this.scene.add(w);
    t.dropped = w;
    this.keepLitter(w);
  },

  // 落馬：討たれた乗り手が鞍から横へずり落ち、主を失った馬は駆け去る
  unhorse(t) {
    const h = t.horse;
    const spd = hyp(t.vel.x, t.vel.z);
    this.dropWeapon(t);
    this.setMounted(t, false);
    t.lostHorseAt = this.time;   // K715：落ちても生きている者は、近くの空き馬へ戻って乗る（cavalry_tactics.js remountTick）
    if (h) {
      if (h.parent) h.parent.remove(h);
      h.position.copy(t.mesh.position); h.rotation.set(0, t.heading, 0);
      this.scene.add(h);
      const L = this.looseHorses || (this.looseHorses = []);
      // 元の乗り手の家・名と、馬の速さ・体力（プレイヤーが捕らえて乗るときに使う）
      const gname = t.name ? t.name.replace(/^.* /, '') : '';
      const from = {
        team: t.team, house: HOUSE_NAME[t.group && t.group.faction] || '', name: GENERALS[gname] ? gname : '',
        speed: Math.max(0.9, Math.min(1.12, (t.run || 8.5) / 8.5)), hp: t.horseHp ?? Math.round((t.maxHp || 110) * 1.3), maxHp: t.horseMax ?? Math.round((t.maxHp || 110) * 1.3), hfat: t.hfat || 0,
      };
      // 本人のそば（15m）で主を失った馬は、少し駆けてから止まり、寄れば手綱を取って乗れる（kaito 10/23 稲生 12）
      // 乗れない身分（雑兵・足軽）のそばでは止まらず駆け去る。乱戦の真ん中に空馬を立たせない（11/6 共通 馬・乗り手）
      const P0 = this.playerUnit, P0ride = !!(P0 && P0.alive && !this.world.def.noHorse);
      // 11/20 K433（kaito 本能寺「落馬した敵将の馬に乗れる」・全戦）：騎馬武者が倒れたら、馬は逃げずにその場にしばらく立つ。
      //   敵将の馬は身分を問わず乗れる（分捕り）。ほかの馬は乗れる身分（足軽大将から）の時だけ留める
      // 12/19 K433（kaito2 毎時二）：物差し 7 で乗らない身（足軽の頃・徒で行く戦）の時は、討った将の馬も留めない。乗れないのに六十秒そばに立ち残っていた（天王寺）。?k433foot=0 で前
      const foeLord = !!(P0ride && !(K433_FOOT && P0.footOnly) && from.name && from.team !== P0.team);
      const tame = P0ride && (foeLord || P0.mayRide !== false);
      const stay = tame ? this.time + (from.name || from.team === P0.team ? 60 : 30) : 0;
      L.push({ h, heading: t.heading + (Math.random() - 0.5) * 0.9, spd: tame ? Math.min(spd, 1.2) : Math.max(spd, 4), t: 0, from, tame, calm: tame || undefined, stay, lord: foeLord || undefined });
      // 多すぎる時は古い空馬から消す（プレイヤーが置いた馬は残す）
      // 空馬は 20 頭まで（戦場を駆け回る馬を見せる）。多すぎる時は、置いた馬を除いて本人から一番遠い馬から消す
      if (L.length > 20) { const P = this.playerUnit; let k = -1, bd = -1; L.forEach((o, j) => { if (o.kept) return; const d = P ? hyp(o.h.position.x - P.pos.x, o.h.position.z - P.pos.z) : j; if (d > bd) { bd = d; k = j; } }); if (k >= 0) this.scene.remove(L.splice(k, 1)[0].h); }
      if (h.userData.horse) h.userData.horse.spook = tame ? 0 : 1;
      this.play('neigh', t.pos, 0.7);
    }
    // 乗り手は馬の勢いのまま前へ運ばれる（11/13 K059）。前の塀・柵の向こうへは滑らせない
    const D = t.death;
    D.vx = Math.min(spd, 9) * 0.5;
    D.fwdMax = Math.min(2.2, D.vx * 0.95) * fallTravelScale(this, t.pos, Math.sin(t.heading) * 2.2, Math.cos(t.heading) * 2.2);
    if (t.type !== 'dummy') D.impactPending = true;
  },
  // 馬を狙った一撃が、乗り手でなく馬に当たる見込み（弾・矢は的が大きく当たりやすい。槍衾に突っ込んだ馬は脚や胴を狙われやすい）
  horseHitChance(t, src, kind) {
    const named = t.type === 'busho' || !!t.name;
    // K639 ⑭（kaito 11/22「騎乗の敵将だけを撃ちたいのに馬まで倒れる→馬は残す・乗りたい」）：本人の鉄砲は乗り手に当てる（馬は倒さない。乗り手が倒れれば空馬が残る）
    if (kind === 'gun') return src && src.isPlayer ? 0 : named ? 0.14 : 0.08;
    if (kind === 'arrow') return named ? 0.05 : 0.08;
    if (kind === 'thrust' || kind === 'tsuki' || kind === 'charge' || kind === 'slam' || kind === 'sweep' || kind === 'yoko' || kind === 'kesa' || kind === 'gyaku') {
      let c = named ? 0.05 : 0.08;
      // 遊び手が馬上の敵を斬り・突く時は、狙って馬の脚・胸を払える（当たれば馬が倒れて将が落ちる）
      // 徒歩の本人は馬の胸と脚が目の前にある（馬上同士では乗り手を打つことが多い。11/8 kaito）
      if (src && src.isPlayer) c = src.mounted ? 0.35 : 0.6;
      // 槍衾（槍の構え）で待ち受ける隊へ突っ込んだ馬は、狙われやすい
      if (src && src.group && yariHolds(this, src.group) && (t.charging || kind === 'charge')) c += 0.3;
      return Math.min(src && src.isPlayer ? 0.65 : 0.55, c);
    }
    return 0;
  },
  // 討たれない将の馬を倒してよい一撃：本人の一撃か、本人の側の鉄砲
  horseFoe(t, src, kind) {
    if (!src || src.isStruct || src.team === t.team) return false;
    return !!src.isPlayer || kind === 'gun' && !!this.playerUnit && src.team === this.playerUnit.team;
  },
  // 落ちた名のある将は徒歩で戦い続ける：落馬では討たれない（体力の四分の一は残す）
  fallFloor(t) {
    if ((t.invuln || t.name) && t.hp < t.maxHp * 0.25) t.hp = t.maxHp * 0.25;
  },
  // 馬に手傷を負わせる：体力が尽きれば倒れる（horseShot）。尽きなければ驚いて竿立ちになり、少し動けなくなる
  horseDamage(t, amount, src, kind) {
    // 11/8 critic60 忍（一2）：討たれない名のある将（invuln）は馬も倒れない（正木丹波守・甲斐姫が門の前で徒歩になっていた）
    if (t.invuln && !t.isPlayer && t.name && !t.mortalHorse) return;
    if (t.horseHp === undefined) { t.horseMax = Math.round((t.maxHp || 110) * 1.3); t.horseHp = t.horseMax; }
    // 馬の傷も一撃の重さに応じる。弱い弾でも必ず即死、という扱いをやめる
    const force = Math.max(0, amount) / 34;
    // 鉄砲の玉を受けた馬は崩れ落ちる（11/8 kaito：騎馬の侍に鉄砲が当たれば落馬する）。本人の刃は三太刀ほどで倒れる
    const hAmt = kind === 'gun' ? t.horseMax : t.horseMax * Math.max(src && src.isPlayer ? 0.36 : 0, Math.min(1.2, force * (kind === 'arrow' ? 0.4 : src && src.isPlayer ? 0.55 : 0.3)));
    t.horseHp = Math.max(0, t.horseHp - hAmt);
    const h = t.horse, H = h && h.userData.horse;
    // 馬を刺せば馬も血を流す（kaito 11/12 天王寺 15）。刃と矢玉で馬の脇腹から飛沫、倒れた所には染み。設定の「血なし」には従う
    if (hAmt > 0 && !this.hideBlood && bloodLv() > 0) {
      let nx = 0, nz = 0;
      if (src && src.pos) { nx = t.pos.x - src.pos.x; nz = t.pos.z - src.pos.z; const d = hyp(nx, nz) || 1; nx /= d; nz /= d; }
      const n = kind === 'gun' ? 10 : kind === 'arrow' ? 4 : 7;
      this.burst(t.pos.x + nx * 0.5, t.pos.y + 1.15, t.pos.z + nz * 0.5, n, 'blood', nx, nz, t.pos.y);
      if (t.horseHp <= 0) this.stain(t.pos.x + nx * 0.6, t.pos.z + nz * 0.6, 0.35 + Math.random() * 0.15, 90, 0.4);
    }
    if (H && !t.isPlayer) H.rear = Math.min(1, (H.rear || 0) + (kind === 'gun' ? 0.8 : 0.5));   // 自分の馬はスペースの時だけ竿立ち（kaito 11/6 CA）
    if (t.horseHp <= 0) { this.horseShot(t, src); return; }
    t.stagger = Math.max(t.stagger || 0, kind === 'gun' ? 1.1 : 0.5);
    // 槍衾に突っ込んだ騎馬は、棹立ちになって跳ね返され離れる（11/11 専門家3）。自分の組の槍衾が止めたら戦功
    if (t.charging && src && src.group && kind !== 'gun' && kind !== 'arrow' && yariHolds(this, src.group)) {
      const bx = t.pos.x - src.pos.x, bz = t.pos.z - src.pos.z, bl = hyp(bx, bz) || 1;
      t.vel.x = bx / bl * 4; t.vel.z = bz / bl * 4;
      t.stagger = Math.max(t.stagger, 0.9);
      this.play('neigh', t.pos, 0.9);
      if (this.hooks.onHorseStop && (src.isPlayer || src.isSub || src.isTomo || src.group.isPlayerSquad)) this.hooks.onHorseStop(t);
    }
    t.charging = false;
    if (Math.random() < (kind === 'gun' ? 0.9 : 0.5)) this.play('neigh', t.pos, kind === 'gun' ? 0.8 : 0.6);
  },
  // K715：生きて鞍を失う者の、乗っていた時の兵の種類と足・間合いを覚える。空き馬に乗り直したら戻す（remountTick）
  keepRide(t) {
    t.lostHorseAt = this.time; t._ownHorse = t.horse;
    if (!t._rode) t._rode = { type: t.type, speed: t.speed, run: t.run, reach: t.reach };
  },
  // 馬が討たれた（乗り手は生きている）：馬は前へ崩れて横倒しに。乗り手は前へ投げ出されるか、四割ほどは馬の下敷きになって
  //   しばらく動けず（3〜4 秒）、這い出してから徒歩の侍として戦い続ける
  horseShot(t, src) {
    const h = t.horse, H = h && h.userData.horse;
    const spd = hyp(t.vel.x, t.vel.z);
    this.keepRide(t);   // K715：馬を討たれて落ちた者も、別の空き馬へ戻って乗る
    this.setMounted(t, false);
    t.horse = null; t.charging = false; t.atk = null; t.swing = null; t.target = null;
    if (h) {
      if (h.parent) h.parent.remove(h);
      h.position.copy(t.mesh.position); h.rotation.set(0, t.heading, 0);
      this.scene.add(h);
      if (H) { H.dead = true; H.deadT = 0; }
      // 駆けていた馬は勢いのまま少しのめって滑る
      (this.fallenHorses || (this.fallenHorses = [])).push({ h, t: 0, vx: Math.sin(t.heading) * spd * 0.55, vz: Math.cos(t.heading) * spd * 0.55 });
      this.play('neigh', t.pos, 0.9);
    }
    // 徒歩になった乗り手：侍の足と間合いで戦う
    // 徒歩になった武将は武将のまま（名乗り・手柄の数えを変えない）。騎馬の兵は侍に
    const S = t.type === 'busho' ? TYPES.busho : TYPES.samurai;
    if (t.type !== 'busho') t.type = 'samurai';
    t.speed = S.speed; t.run = S.run; t.reach = Math.max(S.reach, (t.reach || 2.7) * 0.95);   // 槍はそのまま持つ
    const pinned = Math.random() < 0.4;
    const fx = Math.sin(t.heading), fz = Math.cos(t.heading), rx = Math.cos(t.heading), rz = -Math.sin(t.heading);
    // 置き場所へ移し、見た目は鞍の所から落とす（army_anim の u.downed。瞬きで飛ばない）
    t.hit = null;
    if (pinned) {
      // 下敷き：馬と一緒に右の脇へ倒れ、脚を抜こうともがいてから起きる
      const k = 0.9;
      t.pinT = this.time + 3 + Math.random();
      // 馬は右の脇腹（rx の逆の側）を下に倒れる。脚を馬の下に、頭を外へ
      t.pos.x -= rx * k; t.pos.z -= rz * k;
      t.downed = { t: 0, dur: 3.2 + Math.random() * 0.8, side: -1, ox: rx * k, oz: rz * k };
    } else {
      // 投げ出される：駆けていた勢いで前へ 1.5〜3m、うつ伏せに落ちて起き上がる
      const k = Math.min(3, 1.2 + spd * 0.2);
      t.pos.x += fx * k; t.pos.z += fz * k;
      t.downed = { t: 0, dur: 1.7 + Math.random() * 0.6, side: 0, pitch: 1, ox: -fx * k, oz: -fz * k };
    }
    t.stagger = t.downed.dur;
    t.pos.y = this.world.heightAt(t.pos.x, t.pos.z);
    t.lastKneelT = this.time; t.mv.x = t.mv.z = 0;
    // 落ちた乗り手も無傷ではない（体力の四割半から六割を失う。尽きればその場で討たれる。名のある将は徒歩で戦い続ける）
    t.hp -= (t.hpFloor > 0 || UXR(t)._shiniFloor > 0) ? Math.min(t.maxHp * (0.45 + Math.random() * 0.15), Math.max(0, t.hp - t.maxHp * Math.max(t.hpFloor || 0, UXR(t)._shiniFloor || 0))) : t.maxHp * (K1498 && src && src.isPlayer ? 0.2 : 0.45 + Math.random() * 0.15); t.lastHitT = 0; this.fallFloor(t);   // 11/21 クラウド 忍城：戦が決めた命の下限（hpFloor）を落馬の傷にも（章の通しの夜の段で、命百から落馬の一度で二割へ削れて倒れた）
    if (t.hp <= 0) { t.downed = null; this.kill(t, src); return; }
    this.play('thud', t.pos, 0.9);
    if (t.group) t.group.morale -= 2;
    this.burst(t.pos.x, t.pos.y + 0.1, t.pos.z, 6, 'dust', fx, fz);
  },
  // 引き落とし（十文字槍の鎌を乗り手に掛けて手前へ引く）：乗り手は生きたまま、引いた者の側へ鞍からずり落ちて地に倒れ、
  //   しばらく伏せてから起き上がり、徒歩の侍として戦う。主を失った馬は空馬になって逃げる（手綱を取れれば捕らえられる）
  pullOff(t, src, away = false) {
    const h = t.horse;
    this.keepRide(t);   // K715：引き落とされて生きている者も、近くの空き馬へ戻って乗る（cavalry_tactics.js remountTick）
    this.setMounted(t, false);
    t.horse = null; t.charging = false; t.atk = null; t.swing = null; t.target = null;
    if (h) {
      if (h.parent) h.parent.remove(h);
      h.position.copy(t.mesh.position); h.rotation.set(0, t.heading, 0);
      this.scene.add(h);
      const L = this.looseHorses || (this.looseHorses = []);
      const gname = t.name ? t.name.replace(/^.* /, '') : '';
      const from = {
        team: t.team, house: HOUSE_NAME[t.group && t.group.faction] || '', name: GENERALS[gname] ? gname : '',
        speed: Math.max(0.9, Math.min(1.12, (t.run || 8.5) / 8.5)), hp: t.horseHp ?? Math.round((t.maxHp || 110) * 1.3), maxHp: t.horseMax ?? Math.round((t.maxHp || 110) * 1.3), hfat: t.hfat || 0,
      };
      // 主を振り落とした馬は、そのまま戦場から逃げる。
      // 11/22 K629 ⑩（kaito「敵将を鉄砲で撃つと馬から落ちるが、空いた馬に R で乗れない」）：鉄砲の落馬はここ（kill の unhorse でない）を通り、
      //   討った将の馬の印（lord）も落ち着きも付かず、足軽・大名の身でも乗れる K433 の空馬にならなかった。本人のそば（25m）で落ちた敵将の馬は
      //   unhorse と同じく数歩でその場に止まり、身分を問わず手綱を取れる。ほかの馬も乗れる身分なら止まる。遠くの馬は今まで通り逃げる
      const P0 = this.playerUnit, near0 = !!(P0 && P0.alive && !this.world.def.noHorse && hyp(P0.pos.x - t.pos.x, P0.pos.z - t.pos.z) < 60);   // youken H3：味方の馬は60m内で倒れても留める（鉄砲で騎馬が大勢落ちる戦で乗れる馬が残る）
      const foeLord = !!(near0 && !(K433_FOOT && P0.footOnly) && (from.name || t.type === 'busho') && from.team !== P0.team);   // 12/19 K433：乗らない身の時は留めない（上の unhorse と同じ）
      const tame = near0 && (foeLord || P0.mayRide !== false);
      L.push({ h, owner: t, heading: t.heading + (Math.random() - 0.5) * 1.2, spd: tame ? 1.2 : 3.5, t: 0, from, tame, calm: tame || undefined, stay: tame ? this.time + (foeLord || from.team === P0.team ? 60 : 30) : 0, lord: foeLord || undefined });
      if (L.length > 20) { const P = this.playerUnit; let k = -1, bd = -1; L.forEach((o, j) => { if (o.kept || o.h === h) return; const d = P ? hyp(o.h.position.x - P.pos.x, o.h.position.z - P.pos.z) : j; if (d > bd) { bd = d; k = j; } }); if (k >= 0) this.scene.remove(L.splice(k, 1)[0].h); }
      if (h.userData.horse) { h.userData.horse.spook = 1; h.userData.horse.rear = 0.8; }
      this.play('neigh', t.pos, 0.8);
    }
    // 徒歩になった武将は武将のまま（名乗り・手柄の数えを変えない）。騎馬の兵は侍に
    const S = t.type === 'busho' ? TYPES.busho : TYPES.samurai;
    if (t.type !== 'busho') t.type = 'samurai';
    t.speed = S.speed; t.run = S.run; t.reach = Math.max(S.reach, (t.reach || 2.7) * 0.95);
    // 引いた者の側（馬の脇）へ落ちる：着く所へ置き、見た目は鞍の所から滑らせる（army_anim の u.downed）
    const rx = Math.cos(t.heading), rz = -Math.sin(t.heading);   // 乗り手の右
    const side = (src && ((src.pos.x - t.pos.x) * rx + (src.pos.z - t.pos.z) * rz) < 0 ? -1 : 1) * (away ? -1 : 1);
    const k = 1.1;
    t.pos.x += rx * side * k; t.pos.z += rz * side * k;
    t.pos.y = this.world.heightAt(t.pos.x, t.pos.z);
    const dur = 2.6 + Math.random() * 0.8;
    t.downed = { t: 0, dur, side: -side, ox: -rx * side * k, oz: -rz * side * k };
    t.stagger = Math.max(t.stagger || 0, dur); t.mv.x = t.mv.z = 0;
    t.hit = null; t.lastKneelT = this.time;
    t.hp -= (t.hpFloor > 0 || UXR(t)._shiniFloor > 0) ? Math.min(t.maxHp * 0.15, Math.max(0, t.hp - t.maxHp * Math.max(t.hpFloor || 0, UXR(t)._shiniFloor || 0))) : t.maxHp * 0.15; t.lastHitT = 0; this.fallFloor(t);   // 11/18 クラウド 岐阜城：戦が決めた命の下限（hpFloor）を倒されの傷にも
    if (t.hp <= 0) { t.downed = null; this.kill(t, src); return; }
    if (t.group) t.group.morale -= 3;
    this.burst(t.pos.x, t.pos.y + 0.1, t.pos.z, 8, 'dust', rx * side, rz * side);
    this.play('thud', t.pos, 0.9);
  },

  // 間合いに入った相手を打つ（当たり外れと倍率）。sw は振りの記録（当たり・甲冑・受け・空振りを書く）
  strike(u, t, near, mult = 1, sw = null) {
    // 狙ってから寝返った相手にも、味方への打ち合いを始めない。
    if (t.team === u.team) { if (sw) sw.res = 'miss'; return; }
    const g = u.group;
    if (t.isPlayer && u.playerMeleeUntil > this.time) u.playerMeleeUntil = Math.max(u.playerMeleeUntil, this.time + 0.9);
    // 11/17 K359 iMac n-k15：戦が隊の攻めを上げても、本人に当たる時だけ別の倍（g.dmgMultPlayer）を使える（天王寺の毛利・真田は徳川の前を崩す1.4〜1.8倍のまま本人を二太刀で倒した）
    const d27 = DEATH1227 && !u.isPlayer && !t.isPlayer && !u.name && !t.name && !t.isStruct && !t.invuln && !t.mustLive && t.type !== 'dummy';   // 名の無い兵どうし
    let dmg = u.dmg * (t.isPlayer && g.dmgMultPlayer != null ? g.dmgMultPlayer : d27 ? Math.max(1, g.dmgMult ?? 1) : (g.dmgMult ?? 1)) * (0.8 + Math.random() * 0.4) * mult;
    if (u.type === 'gun' && !u.sidearm) dmg *= 0.2;  // 鉄砲足軽の白兵は弱い
    // 12/19 クラウド 鳥取の持ち主（12/06「任務は本人がやらないと進まない」）：戦が本人の相手と決めた組（t.group.npcTakeMult）は、本人でない兵の刃をその倍に（味方の組が先に崩して本人の討ち取りが0になるのを防ぐ）
    if (!u.isPlayer && t.group?.npcTakeMult != null) dmg *= d27 ? Math.max(1, t.group.npcTakeMult) : t.group.npcTakeMult;
    if (K829 && !t.isPlayer && !u.isPlayer && !t.isStruct && !t.invuln) dmg *= 1.6;   // 12/08 kaito「半分に」2.2→1.6   // 12/07 kaito K829：兵どうしは一太刀・二太刀で倒れる
    if (!u.fleeing && !u.dropped && !(g._reformT > this.time) && (u.wpnKind || u.lookWeapon) === 'spear' && yariHolds(this, g)) dmg *= 1.35;
    // 槍衾の固さは正面からの一撃だけ（横・後ろからは固くない。11/11 要件 P0-3）
    if (t.group && !t.isStruct && !t.fleeing && !t.dropped && !(t.group._reformT > this.time) && !(t.yariOpenUntil > this.time) && yariHolds(this, t.group)) {
      const f = t.group._face ?? t.group.facing ?? t.heading, ddx = u.pos.x - t.pos.x, ddz = u.pos.z - t.pos.z;
      if ((ddx * Math.sin(f) + ddz * Math.cos(f)) / (hyp(ddx, ddz) || 1) > 0.4) dmg *= 0.75;
    }
    if (t.group && t.group.defMult) dmg /= (u.isPlayer && t.group.defMultPlayer != null && !t.name ? t.group.defMultPlayer : d27 ? Math.min(1, t.group.defMult) : t.group.defMult);   // 12/12 クラウド k15持ち主：本人の刃が名の無い兵に当たる時だけ別の固さ（g.defMultPlayer・既定なし＝前と同じ）
    // 12/05 クラウド 設楽原の持ち主：本人のために置いた敵（設楽原の瀬の甘利の退き残り）は、本人でない兵の刃には固くできる（g.defMultNpc・既定なし）
    if (t.group && t.group.defMultNpc && !u.isPlayer && !(d27 && t.group.defMultNpc > 1)) dmg /= t.group.defMultNpc;
    // 12/08 kaito 12/04③「武田兵1人＝織田兵5人ほど・家ごとの強い兵の印象を全戦に」：名の無い兵どうしの斬り合いは、家の強さ（HOUSE_POWER）の比の一・五乗を刃に掛ける。
    //   命の倍（units.js）と合わせて、武田1.3 対 織田0.85 で一対一の力はおよそ五倍。本人・名のある将への刃と、本人が受ける刃は変えない。
    //   鉄砲・弓の者は近い斬り合いに弱い（刀を抜くのが遅い・逃げ腰）：受ける刃は一・五倍・振る刃は六割（kaito「破れた所の鉄砲隊はなすすべもなく斬られる」）。?k808=0 で前
    if (K808 && !u.isPlayer && !t.isPlayer && !t.isStruct) {
      if (!u.name && !t.name) {
        const pa = HOUSE_POWER[g?.faction] || 1, pb = HOUSE_POWER[t.group?.faction] || 1;
        if (pa !== pb) dmg *= Math.min(2.4, Math.max(0.42, (pa / pb) ** 1.5));
      }
      if (t.type === 'gun' || t.type === 'bow') dmg *= 1.5;
      if (u.type === 'bow') dmg *= 0.6;   // 鉄砲の者は上の 0.2 で既に弱い
    }
    if (t.isPlayer) dmg *= 0.9;
    const kind = sw ? sw.kind : 'thrust';
    if (kind === 'butt' && (u.wpnKind || u.lookWeapon) === 'spear') dmg *= 0.65;
    // 当たる率：正面で構えている相手には当たりにくく、横や背からは当たりやすい。逃げる背・崩れた者にはよく当たる
    let pHit = 0.72;
    if (!t.isPlayer && !t.isStruct) {
      const dx = u.pos.x - t.pos.x, dz = u.pos.z - t.pos.z, dl = hyp(dx, dz) || 1;
      const fw = (dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / dl;
      pHit = fw > 0.5 ? (t.guarding > 0 || t.guardFlash > 0 ? 0.5 : 0.66) : fw < -0.45 ? 0.9 : 0.82;
      if (t.fleeing || t.stagger > 0.3) pHit = Math.max(pHit, 0.9);
      if (K789B && t.kumi789) pHit = Math.max(pHit, 0.92);   // K789 15 組討ち中は無敵にしない（受けもかわしも出来ない）
      if (t.group && t.group._reformT > this.time) pHit = Math.min(0.95, pHit + 0.12);
    }
    if ((kind === 'slam' && yariMatch(u, t, this.time)) || Math.random() < (t.isPlayer || t.isStruct ? 0.9 : pHit)) {
      realHit(this, () => this.damage(t, dmg, u, { kind, out: sw, raw: dmg }));
      // K789 14：打たれてよろめいた相手（とても近い）へは、ときどき組み付いて崩しにかかる
      if (K789B && near && t.alive && !t.isStruct && t.stagger > 0.3 && this.kumiTry) this.kumiTry(u, t, 0.15);
    }
    else if (t.isStruct) { if (sw) sw.res = 'miss'; }
    else if (!t.fleeing && !t.kumi789 && (!t.dropped || t.sidearm) && !t.downed && !(t.pinT > this.time) && !(t.stagger > 0.3) && !this.behindOf(t, u) && Math.random() < 0.6) {
      // 受けられた：刃と刃・柄と柄が打ち合う
      if (sw) sw.res = 'block';
      t.guardFlash = 0.3;
      if (near) this.clashAt(u, t);
      // 受けた側は勢いに押されて半歩下がる
      if (!t.isPlayer && !(F75_MESH && !t.push)) { const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z, dl = hyp(dx, dz) || 1; t.push.x += dx / dl * 1.6; t.push.z += dz / dl * 1.6; }
      // 刀の鍔迫り合いと、乱れた槍の石突きからの組み打ち。決着は既存の押し合いで付ける。
      const sword = (o) => (o.wpnKind || o.lookWeapon) === 'sword';
      if ((sword(u) && sword(t) || kind === 'butt' && frontlineMelee(this, u) && this.distTo(u, t) < 1.5) &&
          !t.isPlayer && !u.mounted && !t.mounted && !u.bind && !t.bind && Math.random() < 0.3) {
        u.stagger = Math.max(u.stagger || 0, 0.6); t.stagger = Math.max(t.stagger || 0, 0.6);
        u.bind = { o: t, t: 0.6 };
        // 噛み合った二人は刃を高く合わせて胸を寄せ、押し合う姿にする（見た目だけ。army_anim.js）
        u.bindPoseT = t.bindPoseT = this.time + 0.6;
      } else if (K789B && near && this.kumiTry) this.kumiTry(u, t, 0.2);   // K789 14：とても近くで受け合った時に組み付く
    } else {
      // かわされた：穂先・刃は体の脇を抜ける
      if (sw) sw.res = 'miss';
      if (near) this.play('swing', u.pos, 0.5);
    }
    // 槍衾の正面へ寄った徒歩の敵はひるむ（穂先を突き出されて半歩さがる。11/11 槍衾 docs/kaito_ikusa_kozo_1111.md 1）
    //   当たり・受け・かわしの if/else の連なりの後に置く（間に挟むと当たりが「受けた」に上書きされ、柵など pos の無い物で落ちた。11/11 クラウドか）
    if (!t.isStruct && !t.isPlayer && !t.mounted && !t.name && t.alive && !t.fleeing && !(t._yariFlinch > this.time) &&
        (u.wpnKind || u.lookWeapon) === 'spear' && yariHolds(this, g)) {
      const f = g._face ?? g.facing ?? u.heading, fx = t.pos.x - u.pos.x, fz = t.pos.z - u.pos.z, fl = hyp(fx, fz) || 1;
      t._yariFlinch = this.time + 3.5;
      if ((fx * Math.sin(f) + fz * Math.cos(f)) / fl > 0.5 && Math.random() < 0.55) {
        const q = t.moralePoint || (t.moralePoint = { x: 0, z: 0 });
        q.x = t.pos.x + fx / fl * 1.8; q.z = t.pos.z + fz / fl * 1.8;
        t.backFace = Math.atan2(-fx, -fz); t.backUntil = Math.max(t.backUntil || 0, this.time + 0.7);
        t.fright = (t.fright || 0) + 2;
      }
    }
  },
  // 背後の打ち込みは毎回、声と赤い縁を出してから〇・六秒待つ。
  rearWindup(u, t, fresh = false) {
    if (!t?.isPlayer || !t.alive || u.team === t.team || !this.behindOf(t, u)) return;
    if (!fresh && u.rearWarned && u.rearWarnExpires > this.time) return;
    u.rearWarned = true;
    u.rearWarnExpires = this.time + Math.max(u.atk?.t || 0, 0.6) + 1;
    u.rearGraceUntil = this.time + 0.6;
    u.rearParryUntil = this.time + Math.max(u.atk?.t || 0, 0.6) + 1.4;
    if (u.atk && !u.atk.ranged && !u.atk.bow) { u.atk.t = Math.max(u.atk.t, 0.6); u.atk.dur = Math.max(u.atk.dur, 0.6); }
    if (this.hooks.onRearStrike) this.hooks.onRearStrike(u, t);
    else if (this.hooks.onRearApproach) this.hooks.onRearApproach(u, t, true);
  },
  // o が t の背の側（後ろ 110° ほど）にいるか
  behindOf(t, o) {
    if (!t.pos || !o.pos) return false;   // 門・柵（pos の無い struct）を打った時は背も前も無い（11/11 クラウドわ：高遠の流しで落ちた）
    const dx = o.pos.x - t.pos.x, dz = o.pos.z - t.pos.z, d = hyp(dx, dz) || 1;
    return (dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / d < -0.35;
  },
  // 振り出す：技ごとの長さ（秒）と、穂先・刃が届く時（割合）
  startSwing(u, kind, t) {
    // 誤射した味方を反撃相手にせず、同じ側への振りを出さない。
    if (t && t.team === u.team) return;
    const S_ = SWING[kind] || SWING.thrust;
    u.lastMeleeKind = kind;
    u.swing = { kind, t: 0, dur: S_[0], at: S_[1], target: t, done: false, res: null, d: t ? this.distTo(u, t) : 0, charging: u.charging, side: Math.random() < 0.5 ? 1 : -1 };
    u.strikeT = 0.2;
    if (kind === 'slam') { u.slamT = S_[0]; kickSpear(u.wpn, -2.5); }
    if (kind === 'sweep') u.sweepT = S_[0];
    if (u.camD < 30) this.play(kind === 'thrust' || kind === 'tsuki' ? 'thrust' : kind === 'slam' || kind === 'butt' ? 'swing' : 'slash', u.pos, 0.45);
  },
  // 届いた時：まだ間合いにいて、前にいれば打つ。離れていれば空を切る（遠すぎる所や横の者には当たらない）
  landSwing(u, s, near) {
    const t = s.target;
    if (!t || !t.alive || t.gone || t.opened || t.team === u.team || !t.isStruct && t.noTarget && !(this.duel && this.duel.foe === t)) { s.res = 'miss'; return; }
    const d = this.distTo(u, t);
    s.d = d;
    const sword = (u.wpnKind || u.lookWeapon) === 'sword';
    const short = s.kind === 'butt' && (u.wpnKind || u.lookWeapon) === 'spear';
    // 馬上の者は馬の胴の幅だけ的が太い（11/18 クラウド イ四・難 K362：徒の槍の穂先が馬の脇を素通りしていた）
    const tR = (t.bodyRadius || 0.3) + (t.mounted && !u.mounted ? 0.3 : 0);
    const lim = (u.wpnKind || u.lookWeapon) === 'spear' ? spearReach(u, s.kind) + tR : u.reach + (t.isStruct ? 0.4 : sword ? 0.15 : 0.3);
    let front = 1;
    if (!t.isStruct) { const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z; front = (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / (hyp(dx, dz) || 1); }
    // 槍の突きは穂先の通る細い筋で判定。横に外れた体へ飛び移らない。
    const narrow = (u.wpnKind || u.lookWeapon) === 'spear' && (s.kind === 'thrust' || s.kind === 'charge' || s.kind === 'slam');
    const minFront = narrow ? Math.cos(Math.max(t.isPlayer && this.world.def.closeCombatAssist ? 0.45 : 0, Math.atan2(tR + 0.05, Math.max(0.1, d)))) : s.kind === 'sweep' || s.kind === 'yoko' ? 0.2 : 0.55;
    // 塀・柵の向こうの者には届かない（s.overWall：戦が塀ぎわで塀越しに突かせた一突きだけは越える。長篠城 11/19）
    if (d > lim || front < minFront || (!t.isStruct && !s.overWall && this.wallBetween(u.pos, u.team, t.pos, s.kind === 'thrust' && (u.wpnKind || u.lookWeapon || u.weapon) === 'spear'))) { s.res = 'miss'; if (near) this.play('swing', u.pos, 0.4); this.duelOpen(u, t, s.heavy ? 1 : s.fast ? 0.8 : 0.5); return; }
    const mult = s.charging ? 1.8 : s.heavy ? 1.65 : 1;
    if (s.charging) { u.charging = false; u.chargeCd = this.time + 5; }
    const hp0 = t.hp;
    this.strike(u, t, near, mult, s);
    // 詰められた槍兵は石突きで押して間を作る。体力を削るより押し返す一手
    if (short && s.res && s.res !== 'miss' && t.alive && !t.isPlayer && !t.mounted && !t.isStruct && t.push) {
      const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z, dl = hyp(dx, dz) || 1;
      t.push.x += dx / dl * 2; t.push.z += dz / dl * 2;
    }
    // 一騎打ち：敵将の大振りが受けられ・外れると、体が流れて隙ができる
    if (t.alive && t.hp >= hp0) this.duelOpen(u, t, s.heavy ? 1 : s.fast ? 0.6 : 0.4);
    // 穂先が止まった勢いで柄が撓む（甲冑・受けで止まれば強く）
    if (s.res && s.res !== 'miss') kickSpear(u.wpn, s.kind === 'slam' ? 5 : s.res === 'hit' ? 1.6 : 3);
  }
};
