// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { useTerrain } from './asset_manifest.js';
import { installResume } from './shigisan/resume.js';
import { isTouch } from './touch.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { fujinRealN } from './fujin_layout.js';
import { aheadOf, inStage } from './scene_beats.js';
import { pressureTick } from './battle_pressure.js';
import { siegeStages } from './siege_stages.js';
import { rosterPlan, rosterBuild } from './jinkei_roster.js';
// ======================================================================
// 織田家編　信貴山城の戦い（天正五年十月）
// 石山本願寺攻めの陣を勝手に払い、信長に背いた松永久秀は、大和の信貴山城に籠もった。
// 片岡城の落城後、織田信忠を大将に、明智光秀・羽柴秀吉・筒井順慶らが城を囲み、十月十日に夜攻め。
// 森好久の内通は後世の伝え。信長公記では久秀自身が天主に火をかけて焼死した。
// 足軽は信忠の軍の筒井順慶の手に付く。①筒井の者の案内で、尾根道を登る（横から伏兵）
// ②矢を受けながら打ち手を守る ③木戸を破り、北尾根の曲輪を押さえる ④寝返りと火の手、久秀自害の知らせ
// 向き：北（-z）の山の上に城。南（+z）の麓に織田の陣
// ======================================================================
import { yamaLift } from './yamalift.js';
import { install as installFumoto, prebuildK as fumotoPrebuildK, K1756SG } from './shigisan/fumoto.js';   // 0〜2分半：城の麓・火矢と松永の物見
import { install as installOtoshi } from './shigisan/otoshi.js';   // 3〜5分：尾根道の石落とし
import { install as installKaeshi } from './shigisan/kaeshi.js';   // 6〜9分：城内の火・松永の逆寄せ・筒井の後続
import { install as installKousan } from './shigisan/kousan.js';
import { install as installEnjou } from './shigisan/enjou.js';   // 11〜13分：本丸に火が回る   // 9〜12分：降伏の勧めと久秀の拒み・本丸の打って出
import * as THREE from 'three';
const SG_CONE = typeof location !== 'undefined' && /[?&]k1756cone=1(&|$)/.test(location.search);
const K150AMB = typeof location !== 'undefined' && /[?&]k150amb=1(&|$)/.test(location.search);   // 1/02 K150（雲C12・O1）：伏兵がまだ伏せている内は見下ろさない・既定は切
const MK1228S = typeof location === 'undefined' || !/[?&]mk1228s=0(&|$)/.test(location.search);   // 12/28 文句の束7 (1)(3) 門前の画が頭の真上に残る時は皆のカメラへ返す
// 1/02 kaito2 フル乙（やることリスト「信貴山の門前でカメラが頭の真上・36 組中 14」・docs/specs/k0102_shigi_kame.md）：上の mk1228s は ?try=1 の陰のままで、旗なしの遊び手は頭の真上の画（離れ 0m・高さ 4.6m・見下ろし 62 度）を見ていた＝皆の既定へ（?mk1228s=0 で前）。
//   あわせて、伏兵・掛矢の段の高い目（4.6m）は 2.4m 下がれない時も門前の画をやめる（離れ 0.7〜1.8m で見下ろし 44〜59 度が残っていた。?k0102sgk=0 で前）
const K0102SGK = typeof location === 'undefined' || !/[?&]k0102sgk=0(&|$)/.test(location.search);
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addInterior, facePanels, nakaGuide } from './naka.js';
import { stoneTex, barkTex, woodTex, dirtTex, mudTex, groundDetailTex } from './nature.js';
import { nobori, hut, village, yagura, campfire, kagaribiBatch, farFireDots, kabukimon, gateRoofFrame, tawara, tobira, palisade, solidRect, makeSimpleBatch, finalizeSimpleBatch, castleStoneMat, castleMat, ishigaki, makeKitBatch, finalizeKitBatch, solidSeg } from './props.js';
import { monomi, horiboriHeight } from './castle_parts.js';
import { RANKS } from './state.js';
import { S as SETTINGS } from './settings.js';
import { sfx } from './audio.js';
import { gauss, enemyGroup, allyGroup, centerOf, unitPos, wallLine, k712March } from './bhelp.js';
import { dress, gone } from './b_inabayama.js';
import { KIT } from './b_nagashinojo.js';
import { sightPoint, sightUnit, sightScreenUnit, cameraWallBlocked } from './battle_sight.js';
import { camp } from './b_mid.js';
import { placeGroup } from './b_opening.js';
import { localClear } from './army_local_way.js';
import { groundAt } from './floors.js';
import { drawGroundAt } from './render_camera.js';
import { cloneRoomNearMaterial } from './player.js';
import { buildCastlePlan, buildCastlePlanSteps, makeLordKeep, heightOf, inPoly } from './castle_plan.js';
import { makeSiegeZones, ZONE_STATE, siegeFighter } from './siege_zones.js';

import { timeslipField } from './timeslip_field.js';
import { SHIGISAN_PLAN, TOP, GATE, TOWER, RIDGE1, RIDGE2, RIDGE3, RIDGE4, YASHIKI, MEDAKE, TEMPLE, ROAD as SITE_ROAD, TEMPLE_ZONE, ROUTES } from './castles/shigisan.js';
import { demRelief, demDetail } from './dem.js';
import { dressStage } from './stage_dress.js';
import { rainVolley } from './arrow_rain.js';
const SHIGI_RG_OFF = typeof location !== 'undefined' && /[?&]k1216rg=0(&|$)/.test(location.search);
import { inViewSpot } from './spawn_sight.js';
import { awaySpot } from './shigisan/sight1211.js';   // 12/11 間近に湧く組を奥へ   // K712 小勢を画面の外から
import { castlePart } from './cgt_castle.js';
import { addTaba, patchGunCover, placeTaba } from './taketaba.js';
import { makeRockTraps } from './siege_rocks.js';
import { isEn, addEn } from './i18n.js';
import { REALCAP_Q, realCapOf } from './device_tier.js';
import { debanAto } from './k0102_deban.js';   // 1/02 競4-2b：城内の守りが開戦の上限で 0〜二人に削られたまま本人を迎える（?k0102db=0 で前）
import { jikanBefore } from './k780_jikan.js';
// 01/01 iMac JPjoy 六十九本目・二件目：十二分より前に落城の締めに入る回は「締め→逆寄せ→もう一度締め」になり、締めの語りの後に新手が来ていた（描かず 22:55 締めの旗 593 秒・逆寄せ 620〜786 秒）。
//   姉川・桶狭間・箕作と同じ共通の口（jikanBefore）を締めの頭で呼び、逆寄せを締めの前に出す。?k0101sj=0 で前
const K0101SJ = typeof location === 'undefined' || !/[?&]k0101sj=0(&|$)/.test(location.search);
if (isEn()) import('./i18n_shigisan.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ信貴山の画面の字の表を読む

// 11/6 fix61（十3・二3）：筒井の鉄砲組は竹束を前に立てて尾根道を登る。束は列の頭の二歩半先・道の片側の半分に付き
//   （後から登る門を打つ組の列は道の中ほどを通る。束は当たりを持たないので、列の筋に置かない）、
//   組が止まった所でそのまま据える。前からの矢玉は束の陰で防ぐ（共通の taketaba）。
function tabaTick(rt, dt) {
  const F = rt.flags;
  for (const tb of F.sgTabas || []) {
    const g = tb.sgVan;
    if (F.step >= 3.2 || gone(g) || g.order !== 'path' || !g.path?.[g.pathIdx]) continue;
    let lead = null, best = Infinity;
    const aim = g.path[g.pathIdx];
    // 倒れた先頭役で束を止めず、動ける兵へ引き継ぐ。運び手が尽きた束は据え置く。
    for (const u of g.units) if (siegeFighter(u) && !u.rearWound) { const d = Math.hypot(u.pos.x - aim[0], u.pos.z - aim[1]); if (d < best) { best = d; lead = u; } }
    if (!lead || best < 3.5) continue;
    const dx = aim[0] - lead.pos.x, dz = aim[1] - lead.pos.z, d = best;
    const ux = dx / d, uz = dz / d, ahead = 2.5;
    const tx = lead.pos.x + ux * ahead - uz * tb.sgOff, tz = lead.pos.z + uz * ahead + ux * tb.sgOff;
    const k = Math.min(1, dt * 2.5);
    tb.x += (tx - tb.x) * k; tb.z += (tz - tb.z) * k;
    if (d > 1) tb.rot = Math.atan2(ux, uz);
    placeTaba(rt, tb);
  }
}

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。本人が深手の時と、定義が門・櫓へ向けた組は外す。共通の兵の考えは触らない。
// 11/18 クラウド 夜50-07：段2（門脇の印に二秒立つ）の波は縛りで一度も出ていなかった。縛りを外すと本人が印へ行かず小勢と斬り合い段2が248秒になった（act bot 05:13）ので段2の波を外した
// 11/18 クラウド k365-26（司令塔：信貴山の本人の討ち取りが3〜8で『斬り合う相手が少ない』）：段ごとに本人を目がける松永の小勢（八人・刃は軽め）を
//   段が始まってからの決まった秒に本人の脇の歩ける所から出す。味方に先に討たれても次の波で斬り合いが途切れないように。兵の数は生きている兵が二百四十人以下の時だけ
// 11/19 クラウド k365-26（cloud-03 の頼み・段4 を百八十秒へ）：城内の波を七つ→五つ（175・220秒を外す。段4 の討ち取りは6〜32で足りている）
// 11/21 17:5x クラウド 信貴山の持ち主（K582・せっかち 17:43 600秒切り上げ）：城内の段が240秒・百秒目と百三十秒目の波が西の帯道 (-45,-90) で本人と六十秒斬り合った。城内の波を五つ→三つ（10・45・80秒）
// 12/05 06:5x クラウド 信貴山の持ち主（K582・段1〜2 の討ち取り0）：段2（木戸脇の印・五十五秒で切れる）に波を一つ（六秒）
// 12/05 17:5x クラウド 信貴山の持ち主（K582・K306 段1〜3 の討ち取り0）：act bot 携帯 描かず 1735・1736・1736-2 の3本とも段1〜3（約二百〜三百秒）で討ち取り0。
//   本人は木戸の前で塀の内の木戸の弓（届かない）を狙ったまま待つ。段2に三十秒の波を一つ足す（段2は刻で終わるので長さは延びない。段3にも五十秒の波を足した試しは 1743 で門の打ちの後に倒れた回があり外した）
const K26_WAVES = { 0: [22], 1: [15, 40, 70, 95, 120], 2: [6, 30], 3: [12], 3.2: [10, 30], 3.5: [10, 45, 80], 4: [25, 70, 115, 160, 205, 250] };
// 11/18 クラウド 信貴山の持ち主：act bot 21:25〜21:29 で本丸の段が二百秒を越える回は『13〜16分で9〜10人・斬り合う相手が少なくて退屈』。本丸の段が長引く時だけ四十五秒ごとに三つ足す（小勢は守兵に数えないので終わりは延びない）
// 11/18 クラウド 信貴山の持ち主：act bot 19:36〜19:39 で城内の段 240秒に討2・本丸の段 210秒に討1（『11〜13分で10人』）。本丸の段に三つ足す（城内の段の後ろにも二つ足すと 883・964秒に延びたので外した）。
//   本丸の終わりは小勢（k26）を守兵に数えない（honmaruDefendersGone・曲輪の確保の unitFilter）ので、終わりは延びない   // 11/18 夜50-07：縛りを外した後は全部の波が出て 579〜872秒に延びた。城内を三つに。本丸の段の波は南口の持ち場に入って守兵に数えられ、終わりを延ばす（本丸の段 371・500秒）ので外した   // ④の後半・⑤は小勢（五人）を二度だけ。前に八人を三度足すと本丸で時間切れになった
// 11/18 クラウド k365-26：小勢を出した所に置くようにした後、城の中の段（二百四十秒の回）で波三つでは討ち取り1〜3。百・百三十秒にも足す
// 11/18 クラウド k365-26：段0（始めの五十秒）は波が無く、①の木戸の前の待ち（69〜160秒）は討ち取り0〜3。段0に一つ、①に二つ足す（木戸の前は待ちなので長さは延びない）
function k26Waves(rt) {
  const F = rt.flags;
  // 11/19 クラウドす：締め（F.ending）の間も、止まった小勢・逃げ兵・味方を外す見張りは回す（act bot 12:52 668秒 end：本丸の段の小勢5人が
  //   (-41,-165) で attack のまま一点に重なり二十秒止まった★★）。新しい波だけを出さない（下の K26_WAVES の前で返す）
  // 12/28 クラウド 信貴山の持ち主（K1228FU・急がば回れ：act bot 携帯 描かず THREE_LOCAL --speed=4 1048 の76秒★★「松永の西の斜面の備 三 二」9人が (-18,-114) で hold・八組重なる・旗 qualityAbstract8＝
  //   根：F.stepT は段1（climb）で初めて入るので、麓の段（fumoto・始めの百〜百四十秒）はこの見張りの全部が頭で返り、遠い兵の重なりの散らし・置き直し（下の rsvStackT）が一度も回っていなかった。
  //   一か所：麓の段も重なりの散らし・置き直しの一段だけ回す（兵の外し・寄せ・波・強さは段1から前のまま。兵の数・出し入れ・映る兵は触らない。?k1228fu=0 で前）
  if (rt.over || !rt.player.u.alive) return;
  const sgPre = F.stepT == null;
  if (sgPre && !K1228FU) return;
  if (!sgPre) {
  sgWaveUnstuck(rt);   // 12/20 06時 K1220WU：逆寄せの後（締めの後）も止まった新手の外しを回す
  sgSlopeUnstuck(rt);   // 12/24 16時半 K1224SU：塀に阻まれた斜面の備の遠い兵も外す
  sgSlopeBypass(rt);   // 12/25 K1225SB：通り過ぎた斜面の備は本人を引き戻さず崩れて退く
  sgCloseFace(rt);   // 12/27 K1227CF：曲輪の段で本人の三m 内の敵が味方を的にしたまま並ぶ時は、本人を的にする者を三人まで足す
  sgQuietPull(rt);   // 12/26 K1226QP：曲輪の段で本人の二十二m 内に敵がいない時が十五秒続いたら、道の先の敵の組から寄せる
  sgLedgeFoe(rt);   // 12/25 K1225LF：本丸の段で切岸の下に止まった敵は崩れて退く
  sgEndYashiki(rt);   // 12/25 K1225YE：落城の後、離れて映らない松永屋敷の残りの組は崩れて退く
  sgFarStill(rt);   // 12/25 K1225FS：本人から百m より遠く映らない味方の寄せの組が十二秒動かなければ、その場で構えに替える
  sgFarMore(rt);   // 12/25 K1225FM：続きの段の寄せが本人から八十m より遠く映らずに止まっていれば、本人の方へ行軍させる
  sgMakeRoom(rt);   // 12/25 K1225MR：近い布陣の行が上限で起きない時、画面の外の兵を先に退かせて枠を空ける
  // 11/19 クラウド 信貴山の持ち主：小勢・新手の外の組（名の無い「部隊」）も、崩れた後に的を持ったまま斬りかかり、
  //   「崩れた部隊が、また戦っている」★が続いた（act bot 11/19 01:08・02:25 172秒 tower）。崩れた組の兵は毎コマ的を外して背を向けさせる
  for (const g of rt.army.groups) {
    if (!g.routed || g.isPlayerSquad || !g.units?.length) continue;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || (u.fleeing && !u.target && !u.atk)) continue;
      u.target = null; u.atk = null; u.swing = null; u.fleeing = true;
      if (!u.moraleFleeDir) u.moraleFleeDir = g.fleeDir || { x: 0, z: g.team === 0 ? 1 : -1 };
    }
  }
  // 司令塔 11/18：本人の近く（半径二十歩）の味方の組は打ち込みを下げ、本人に斬らせる側へ。離れれば元へ戻す（一秒ごと）
  if (!((F.k26NearT || 0) > rt.t)) {
    F.k26NearT = rt.t + 1;
    const P = rt.player.u.pos;
    for (const g of rt.army.groups) {
      if (g.team !== 0 || g.isPlayerSquad || !g.units?.length) continue;
      let near = false;
      for (const u of g.units) if (u.alive && !u.isPlayer && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 20) { near = true; break; }
      if (near && !g.k26Soft) { g.k26Soft = true; g.k26Dmg = g.dmgMult; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.35); }
      else if (!near && g.k26Soft) { g.k26Soft = false; g.dmgMult = g.k26Dmg; }
    }
  }
  // 11/18 クラウド 一時間の持ち主：本人を狙う小勢が本丸の西の口の柵越し（本人 (-16,-137)・二歩先）に張り付き、互いに打っても届かず、
  //   本人が十三分そこで突き続けて北尾根の曲輪へ向かえず時間切れ（act bot 11/18 04:35 1080秒 段4/5 interior）。柵越しに十秒届かない兵は退く
  if (!((F.k26FenceT || 0) > rt.t)) {
    F.k26FenceT = rt.t + 1;
    const me = rt.player.u;
    for (const g of rt.army.groups) {
      if (g.team === me.team || !g.units?.length) continue;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.gone || u.isStruct || u.perch) continue;
        // 11/18 クラウド 夜50-07：本人を狙っていない新手でも、本人の二歩先で命30のまま突かれ続け、本丸の段が1080秒で時間切れ（act bot 05:36 (6,-171)）。
        //   本人の五歩内で、柵越しか高さが一歩半より違い、十秒命の減らない敵も退く
        const close = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 5;
        const aimed = g.focus === me || u.target === me;
        // 12/27 11時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1014 の527秒★「自分のすぐそばの敵が6秒以上なにもしない」＝南口の松永の衆の鉄砲が本人の一m で塀を挟み
        //   的無しのまま六秒立った）：根＝塀越しで的の無い者を「近い」と見るのは命が減らない時だけで、味方の鉄砲・弓に少しずつ削られている者は数えが毎秒〇に戻り、
        //   K1224FW の五秒の退きが効かなかった。塀を挟み的も刃も無い者は命の増減に関わらず近いと数える（兵の数・出し入れは触らない・?k1227fw=0 で前）
        const wb = close && rt.army.wallBetween?.(me.pos, -1, u.pos);
        const near = close && ((aimed && wb) || (K1227FW && wb && !u.target && !u.atk) ||
          (u._k26Hp === u.hp && (Math.abs(u.pos.y - me.pos.y) > 1.5 || wb)));
        // 11/18 クラウド 一時間の持ち主：同じ高さ・塀なしでも、本人の二歩先の侍が命75のまま十分打ち合い、段3.5のまま1080秒で負けた
        //   （act bot 11/18 07:28 (-69,-129)）。本人の五歩内で二十秒命の減らない敵も退く
        u._k26Same = close && u._k26Hp === u.hp ? (u._k26Same || 0) + 1 : 0;
        u._k26Hp = u.hp;
        u._k26Fence = near ? (u._k26Fence || 0) + 1 : 0;
        // 12/24 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0738 の273秒★「自分のすぐそばの敵が6秒以上なにもしない」＝土橋の段に「松永の東の斜面の備 三 一」の足軽が
        //   本人の三・五m 内で塀を挟み、的無しのまま立った）：塀を挟み的も刃も無い者は五秒で退く（?k1224fw=0 で前）
        const fw = K1224FW && near && !u.target && !u.atk && wb ? 5 : 10;
        if (u._k26Fence >= fw || u._k26Same >= 20) { u.fleeing = true; u.target = null; u.aiT = 0; u.moraleFleeDir = g.fleeDir || { x: 0, z: -1 }; }
      }
    }
  }
  // 11/18 クラウド 夜50-07：本人を狙う小勢が、本人から離れた所で道を失って立ち尽くす（act bot 11/18 04:59 176秒 sally (-33,-44) 行き先があるのに20秒動かない★★・
  //   456秒 honmaru (-50,-178) 六人が attack のまま一点に重なる★★）。一秒ごとに見て、斬り合っていないのに十秒動けない兵は、
  //   本人から二十五歩より遠ければ静かに外す（本人の目の前では外さない）。近い者は本人へ狙い直す
  if (!((F.k26StuckT || 0) > rt.t)) {
    F.k26StuckT = rt.t + 1;
    const me = rt.player.u;
    // 11/18 クラウド k365-26：逃げる敵の足軽が本人の上の段 (y103・十二歩先) で詰まり、本人がそれへ九百秒斬りかかり続けて曲輪で時間切れ（act bot 1080秒 interior 討ち取り0）。
    //   逃げる名の無い敵が十五秒動けなければ、どの組でも静かに外す
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.dying || !u.fleeing || u.team === me.team || u.name || u.isStruct || u.perch) {
        if (u._k26FT) { u._k26FT = 0; u._k26FS = 0; u._k26F = null; }
        continue;
      }
      const q = u._k26F, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
      u._k26F = { x: u.pos.x, z: u.pos.z };
      u._k26FS = moved < 0.8 ? (u._k26FS || 0) + 1 : 0;
      // 11/18 クラウド k365-26：逃げ兵が少しずつ揺れて「動けない」に数えられず、本人が門の外 (27,-41) で十歩先の逃げ兵へ七百秒突き続けて時間切れ（act bot 1080秒 interior）。
      //   本人の三十歩内で逃げ始めてから二十五秒たった名の無い敵も外す
      u._k26FT = (u._k26FT || 0) + 1;
      if (u._k26FT >= 25 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) u._k26FS = 15;
      if (u._k26FS >= 15) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } }
    }
    // 11/18 クラウド 一時間の持ち主：置き場の箱（reserveOk）をすり抜けた敵の新手も同じく立ち尽くす（act bot 11/18 09:24：363秒 interior
    //   (-12,-117) 本丸の塀の外で行き先 (-38,-74) へ二人が塀に阻まれ20秒動かない・733秒 honmaru (24,-145) 十二人が attack のまま一点に重なる★★）。
    //   箱を足し続けず、敵の新手もこの見張りに入れる。本人の二十五歩内でも二十五秒動けなければ、本人の十歩より遠い者は外す
    for (const g of rt.army.groups) {
      // 12/23 19:0x クラウド 信貴山の持ち主（act bot 1851 の222秒★「行き先があるのに20秒動かない兵」：南口の松永の衆の足軽が口の内の奥 (-6,-121) で塀に阻まれ、本人へ寄れず速さ0・軽外）：
      //   南口の出迎えの組もこの見張りに入れる（十秒動けず本人から二十五歩より遠ければ静かに外す。?k1223sg=0 で前）
      if ((g.name !== '本人を狙う松永の小勢' && !(g.name === '新手' && g.team !== me.team) && !(K1223SG && g.name === '南口の松永の衆')) || !g.units?.length) continue;
      for (const u of g.units.slice()) {
        if (!u.alive || u.gone || u.dying) continue;
        // 11/18 クラウド k365-26：本丸で小勢の侍と味方（近くで打ち込みを下げた組）が決着せずに組み合い、本人は味方越しに突けず五百秒止まった（act bot 1080秒 honmaru outclr）。
        //   出て九十秒を過ぎ、本人を狙っていない者は静かに外す
        // 11/18 クラウド k365-26：小勢は近くの味方へ斬りかかって本人まで来ない（突き8回の回・段①188秒で討ち取り0）。本人の十五歩内の小勢は本人を的に
        // 11/18 クラウド 信貴山の持ち主：崩れて退く小勢（flee）にも的を付け直し、「崩れた部隊が、また戦っている」が七回出た（act bot 17:38 171秒 tower）。崩れた組・逃げる兵は狙い直さず、相手を外して背を向けさせる
        if (g.routed || g.order === 'flee') { if (u.target && !u.name) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; } }
        else if (g.k26 && me.alive && !u.fleeing && u.target !== me && !u.atk && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 15 && !rt.army.wallBetween?.(me.pos, -1, u.pos)) { u.target = me; u.aiT = 0; }
        // 11/29 クラウド 信貴山の持ち主（K582 一戦の長さ）：待ちの小勢は道の途中で味方に討たれぬよう四倍の固さ（defMult 4）で出るが、本人と組み合っても
        //   そのままで、本丸の段の南口の手前で四人を討つのに六十秒かかった（act bot 0025 439→499秒）。本人の六歩内で本人を的にしたら元の固さに戻す
        if (g.k26 && g.defMult > 1 && u.target === me && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 6) g.defMult = 1;
        // 11/21 クラウド 信貴山の持ち主：本丸の段の小勢と本人が南口の西 (-30,-85) で二百秒斬り合い続け、南口へ寄れず1080秒の時間切れ（act bot 04:52）。
        //   本丸の段で出て四十五秒を過ぎ、南口から二十四歩より離れた小勢は、南口の方へ背を向けて退く（本人は追って南口へ戻る）
        if (F.step === 4 && g.k26 && !u.fleeing && rt.t - (g.k26Born ?? rt.t) > 45) {
          const mx = TOP.x - u.pos.x, mz = TOP.z + TOP.r - u.pos.z, md = Math.hypot(mx, mz);
          if (md > 24) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.moraleFleeDir = { x: mx / md, z: mz / md }; u.aiT = 0; continue; }
        }
        if (rt.t - (g.k26Born ?? rt.t) > 90 && u.target !== me && !(u.atk && u.atk.target === me)) { try { sgDrop(rt, u); } catch (e) { /* そのまま */ } continue; }
        const q = u._k26Q, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
        u._k26Q = { x: u.pos.x, z: u.pos.z };
        const fighting = u.atk || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3.5));
        u._k26Still = moved < 0.8 && !fighting ? (u._k26Still || 0) + 1 : 0;
        if (u._k26Still < 10) continue;
        const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        if (d > 25) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } }
        else if (u._k26Still === 10 && me.alive && !g.routed && g.order !== 'flee' && !u.fleeing) { u.target = me; u.aiT = 0; }
        else if (u._k26Still >= 25 && d > 10) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } }
      }
    }
  }
  // 11/18 クラウド 一時間の持ち主：味方の足軽が塀越し・逃げる敵・遠い新手を的にしたまま二十秒動かない（act bot 11/18 04〜07時 4回：
  //   (31,-42)・(93,-26)・本丸の塀の外 (0,-117) の手前）。一秒ごとに見て、斬り合わずに十二秒動けない味方は的を外して考え直させ、
  //   本人から三十歩より遠ければ静かに外す（本人の目の前では外さない）
  if (!((F.allyStuckT || 0) > rt.t)) {
    F.allyStuckT = rt.t + 1;
    const me = rt.player.u;
    for (const u of rt.army.units) {
      if (u.team !== me.team || u.isPlayer || !u.alive || u.gone || u.dying || u.isStruct || u.perch || u.group?.isPlayerSquad || u.group?.noAI) continue;
      // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2218 の103秒、下の斬り合いの見分けで TypeError（pos の無い的）が出て戦が止まり〔失〕）：的に pos が無ければ斬り合いと数えない
      const q = u._asQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
      u._asQ = { x: u.pos.x, z: u.pos.z };
      // 塀越しや高さの違う相手には刃が届かない。近いだけで斬り合いと数えると、門の脇で的を持ったまま止まり続ける。
      const fighting = u.atk || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3.5 &&
        Math.abs(u.target.pos.y - u.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, -1, u.target.pos));
      // 11/18 クラウド 一時間の持ち主：道を歩く（path）組も入れる。筒井の後続9人が西の帯道の外の斜面 (-86,-159) で path のまま重なった
      //   （見回り キ四 11/18 09:30 act bot 451秒 honmaru・重なり13組）。本人の三十歩内でも、二十秒動けず画面の外の者は外す
      // 12/23 11時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0537-3 の468秒：「筒井の先手（追いついた組）」の侍が (-42,-67) で号令 move・
      //   行き先 (-8,-100) が塀の向こうのまま二十秒速さ0。共通の味方の寄せ（ally_goal.js）が組の真ん中で塀を見て move に替えるので、
      //   塀の手前に残った一人は attack・path の見張りに掛からなかった）：move の組も同じく数える（?k1223mv=0 で前）
      const k1223mv = u.group?.order === 'move' && !/[?&]k1223mv=0(&|$)/.test(globalThis.location?.search || '');
      u._asN = moved < 0.8 && !fighting && (u.group?.order === 'attack' || u.group?.order === 'path' || k1223mv) ? (u._asN || 0) + 1 : 0;
      if (u._asN < 12) continue;
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 30 || (u._asN >= 20 && u.offscreen)) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } }
      // 届かない行き先も消し、同じ点へ戻らず近くの敵や持ち場を選び直す。
      else if (u._asN === 12) { u.target = null; u.moveTo = null; u._farWant = null; u.aiT = 0; }
    }
    // 11/18 クラウド 信貴山の持ち主：味方の新手10人が下の曲輪の西の柵の内 (-40,-184) で号令 path・行き先無しのまま一点に重なった
    //   （act bot 11/18 19:22 552秒 honmaru ★★）。本人の三十歩内で外せない時は、道を歩く組の半分より多くが十二秒動けなければ、
    //   その場の歩ける所を持ち場にして槍の横列に広げる（hold）
    for (const g of rt.army.groups) {
      if (g.team !== me.team || g.isPlayerSquad || g.routed || g.noAI || g.fixed || !g.count) continue;
      if (g.order !== 'path' && !(g.order === 'move' && !/[?&]k1223mv=0(&|$)/.test(globalThis.location?.search || ''))) continue;
      let n = 0, st = 0;
      for (const u of g.units) if (u.alive && !u.gone) { n++; if ((u._asN || 0) >= 12) st++; }
      if (n < 3 || st * 2 <= n) continue;
      // 持ち場は城内の道（尾根道・帯道）の一番近い点に。柵の際の窪みで広げても同じ所に重なる（act bot 11/18 19:31 819秒 (-46,-185) hold）
      const c = g.center(), W = rt.world, road = F.castleRoute?.length ? F.castleRoute : ROAD;
      let at = null, bd = 25;
      for (const q of road) { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < bd && W.walkable?.(q[0], q[1]) !== false && Math.abs(W.heightAt(q[0], q[1]) - W.heightAt(c.x, c.z)) < 4) { bd = d; at = { x: q[0], z: q[1] }; } }
      if (!at) at = W.walkable?.(c.x, c.z) === false ? walkableNear(W, c.x, c.z, W.heightAt(c.x, c.z)) : c;
      if (!at) continue;
      g.anchor.x = at.x; g.anchor.z = at.z; g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.onArrive = null;
      // 12/23 11時：move の組は共通の味方の寄せ（ally_goal.js）が八秒ごとに塀の向こうへ寄せ直し、構えに替えても数え直しの輪になる（act bot 1132 の★★三回）。
      //   構えに替えたら六十秒は寄せ直さない（?k1223mv=0 で前）
      if (g.order === 'move') g._agGo = rt.t + 60;
      g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 7);
      for (const u of g.units) if (u.alive) { u._asN = 0; u.moveTo = null; u.aiT = 0; }
    }
  }
  // 11/18 クラウド 信貴山の持ち主：曲輪へ退く木戸脇の控え（path）が本人の三歩横を素通りし、六秒なにもしなかった（act bot 17:46 333秒 interior）。
  //   道を歩く名の無い敵（崩れていない組）は、本人の四歩内で塀を挟まなければ本人へ打ちかかる
  if (!((F.passByT || 0) > rt.t)) {
    F.passByT = rt.t + 1;
    const me = rt.player.u;
    if (me.alive && !me.noTarget) for (const u of rt.army.units) {
      if (u.team === me.team || !u.alive || u.gone || u.dying || u.fleeing || u.name || u.isStruct || u.perch || u.target || u.atk) continue;
      const g = u.group;
      // 11/18 クラウド 信貴山の持ち主：号令 attack の敵の新手も、的を持たずに本人のすぐそばで六秒なにもしなかった（act bot 11/18 19:22 198秒 sally ★★×3）
      if (!g || (g.order !== 'path' && g.order !== 'attack') || g.routed || g.retreatOnly || g.noAI) continue;
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 4 || Math.abs(u.pos.y - me.pos.y) > 2 || rt.army.wallBetween?.(me.pos, -1, u.pos)) continue;
      u.target = me; u.aiT = 0;
    }
  }
  // （11/19 クラウド：同じ見張りの二つ目の写し（passByT が一つ目で先に立つので一度も走らない）を外した）
  // 11/19 クラウド k365-26：置き場の箱（reserveOk の x<-68・z<-60）の外へ歩いて落ちた新手が、西の斜面 (-94,-144) で敵12・味方11 一点に重なった
  //   （act bot 11/18 15:17 673秒 interior・15:18 521秒 honmaru ★★）。その斜面で十秒動けない新手（敵味方とも）は静かに外す
  if (!((F.k26SlopeT || 0) > rt.t)) {
    F.k26SlopeT = rt.t + 1;
    for (const g of rt.army.groups) {
      if (!(g.name === '新手' || g.name === '味方の新手' || g.isReserve) || !g.units?.length) continue;
      for (const u of g.units.slice()) {
        // 下の曲輪の西の柵際にも、遠くの新手が流れ着いて重なる（12/1、-45,-185）。
        // 本人の近くや斬り合い中は残し、遠くで動けない兵だけを外す。
        // 12/05 クラウド 信貴山の持ち主：味方の新手12人が (-41,-184) で二十秒重なった（act bot 0537 506秒 honmaru ★★）。
        //   柵の際の x -36〜-40 にも並び、柵越しの敵を的にしたまま「斬り合い中」とみなされて外れなかった。柵を挟む的は斬り合いに数えない
        const edge = u.pos.x < -36 && u.pos.z > -206 && u.pos.z < -170 &&
          Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 30 &&
          !u.atk && !(u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4 && !rt.army.wallBetween?.(u.pos, -1, u.target.pos)));
        // 12/05 07:5x クラウド 信貴山の持ち主：攻めの新手を下の見張りで構えに替えた後も、門の外の南 (18,-30) で味方の新手12人が hold のまま一点に重なった
        //   （act bot 携帯 0742-2 431秒 honmaru ★★・重なり10組・11/28 の (29,-24) と同じ筋）。構えに替えた味方の新手で、本人から五十歩より遠く斬り合っていない兵も同じく外す
        const heldFar = g.team === 0 && g._sgHeldT != null && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 50 &&
          !u.atk && !(u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4));
        // 12/05 08:5x クラウド 信貴山の持ち主：構えの号令のまま六十歩先の持ち場へ向かう味方の新手8人が、門の東の内 (15,-64) で塀に阻まれ九組重なった
        //   （act bot 携帯 0841-3 401秒 interior ★★・本人は九十歩先の西の帯道）。構えのまま二十歩より先へ行けず、本人から五十歩より遠く斬り合っていない兵も同じく外す
        const holdStuck = g.team === 0 && g.order === 'hold' && u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 20 &&
          Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 50 &&
          !u.atk && !(u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4));
        if (!u.alive || u.gone || u.dying || u.name || !(u.pos.x < -68 && u.pos.z < -60 || edge || heldFar || holdStuck)) { u._k26Sl = 0; continue; }
        const q = u._k26SlQ;
        let moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
        u._k26SlQ = { x: u.pos.x, z: u.pos.z };
        // 12/05 19:4x クラウド 信貴山の持ち主：act bot 携帯 1925 の406秒、門の東の内 (16,-63) で味方の新手12人（遠くの軽い兵11）が hold・行き先44m のまま
        //   二十八組重なった★★（本人は六十歩先の南口）。重なりの散らし（farSeparate）で毎秒少しずつ揺れ、その場の動きでは止まりと数えられなかった。
        //   構えのまま塀に阻まれる兵は、行き先へ近づいた分で数える（揺れても近づかなければ止まり）
        if (holdStuck && !edge && !heldFar) {
          const dTo = Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z);
          moved = u._k26SlD != null ? u._k26SlD - dTo : 9;
          u._k26SlD = dTo;
        } else u._k26SlD = null;
        u._k26Sl = moved < 0.8 ? (u._k26Sl || 0) + 1 : 0;
        if (u._k26Sl >= 10) { try { sgDrop(rt, u); } catch (e) { /* そのまま */ } }
      }
    }
  }
  }   // ここまで麓の段（K1228FU）では回さない
  // 11/19 クラウド 信貴山の持ち主：本丸の段で味方の新手12人が (26,-155) で attack のまま一点に重なって止まった（act bot 02:43 577秒 honmaru ★★）。
  //   越前の同じ直しに倣い、攻めの号令の新手が十秒三歩も動かず四十歩内に戦える敵がいなければ、横に広げて構え（hold）に替える
  if (!((F.rsvStackT || 0) > rt.t)) {
    F.rsvStackT = rt.t + 1;
    for (const g of rt.army.groups) {
      // 12/05 14:5x UTC クラウド 信貴山の持ち主：act bot 携帯 描かず 1434 の536秒★★、麓の「細川の後詰」12人（遠くの軽い兵・qualityAbstract）が
      //   (31,90) に hold のまま十組重なった（遠い兵は押し合いを通らず、構えの組の重なりは解かれない）。味方の構えの組の遠い兵は、毎秒その場で重なりだけ解く
      // 12/19 09時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 0930-2 の562秒「味方の新手」12人 (84,116)・0930-3 の471秒「佐久間の後詰 二」12人 (35,57)＝
      //   締めの段に味方の寄せ（move）の組の遠い兵が十〜十二組重なる★★。八秒ごとの輪への置き直しの後、一〜三秒で同じ一点へ寄り直していた）：
      //   味方の寄せの組の止まった遠い兵も、構えの組と同じく毎秒その場で重なりだけ解く（歩いている兵は farSeparate が速さで外す。?k1219mf=0 で前）
      // 12/19 17時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1448 の501秒★★「取って返す新手」25人が (-2,-115) で path・行き先42m のまま五十三組重なる＝
      //   駆けて寄せる波（K1219WF）の頭が先へ出た後、塀で止まった兵が一点に寄り、八秒ごとの輪への置き直しの間に寄り直す）：
      //   締めの逆寄せの新手の止まった遠い兵も、毎秒その場で重なりだけ解く（歩いている兵は farSeparate が速さで外す。数・強さ・行き先は同じ。?k1219wd=0 で前）
      // 12/23 20:5x UTC クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2048 の824秒★★「取って返す新手」14人が (42,-9) で move・行き先1m のまま十組重なる・散らし四秒前＝
      //   寄せ（move）の号令の新手は毎秒の散らしからも、置き直した所の留めからも外れていた）：寄せの号令の時も同じく散らし、留める（?k1223wm=0 で前）
      if (K1219WD && g.team === 1 && g.name === '取って返す新手' && (g.order === 'path' || g.order === 'attack' || K1223WM && g.order === 'move') && g.count && !g.routed) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      // 12/28 K1228EA（act bot 1054 の422秒★★「本人を狙う松永の小勢」6人 (-94,-144) move・四組・散らし十二秒前）：敵の組の毎秒の散らしは号令も問わない（歩いている兵は farSeparate が速さで外す）
      if (K1227GH && g.team === 1 && (g.order === 'hold' || K1228EA) && g.count && !g.routed) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      if (g.team === 0 && (g.order === 'hold' || K1219MF && g.order === 'move' || K1219AK && g.order === 'attack' && (/の後詰/.test(g.name || '') || K1227SN && g.name === '味方の新手')) && g.count && !g.routed && !g.isPlayerSquad) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      // 12/12 08:1x クラウド 信貴山の持ち主（act bot 携帯 0737・0744-2・0744-3 の三本に三本、30秒に麓の「明智の後詰 二」10人が (98,30) で hold のまま十二〜十五組重なる★★）：
      //   位置の記録 0803 で12秒目に四〜五人が同じ一点 (102.2,31.4) に置かれていた（持ち場が歩けず同じ所へ寄せられ、〇・二五m ずつの散らしでは解けない）。
      //   味方の構えの組で〇・三m 内に重なった遠い兵は、一度だけ一・二〜三・六m の輪の上の歩ける所へ置き直す（人数・号令は同じ）。?k1212ak=0 で前
      // 12/12 09時 クラウド 信貴山の持ち主（act bot 携帯 0842-3 の271秒★★、「松永の西の斜面の備 三 二」9人が (-21,-100) で attack・行き先無しのまま十四組重なる・散らしは二秒前）：
      //   斜面の備の攻めの組も、遠い兵が〇・三m 内に重なっていれば八秒に一度まで同じく輪の上へ置き直す（?k1212bt=0 で前）
      const sgSlope = K1212BT && g.team === 1 && (g.order === 'attack' || K1212SH2 && g.order === 'hold') && g.count && !g.routed && /^松永の(東|西)の斜面の備/.test(g.name || '') && !((g._sgUnstackT || 0) > rt.t);
      //   味方の構えの組も一度きりでなく八秒に一度まで（act bot 携帯 0905・0905-2 の30秒、明智の後詰 二が持ち場へ寄せ直されて再び十組・六組重なった）
      // 12/19 クラウド 信貴山の持ち主（act bot 携帯 描かず 0323・0327・0333 の三本に三本、締めの逆寄せの段に味方の道を歩く・寄せる組の遠い兵が一点に重なる★★：
      //   451秒「筒井の後詰 二」15人 path・421秒「筒井の後詰め」9人 path・632秒「味方の新手」11人 move。散らしは一〜五秒前に掛かっていた）：
      //   味方の道（path）・寄せ（move）の組も、止まって〇・三m 内に重なった遠い兵だけ八秒に一度まで輪の上へ置き直す（歩いている兵は動かさない）。?k1219mv=0 で前
      //   締めの逆寄せの新手（敵・k780_jikan.js）も同じ（act bot 携帯 0345-2 の718秒「取って返す新手」25人が (22,-52) で path・行き先無しのまま四十四組重なる★★）
      //   松永の寄せ（move）の組も同じ（act bot 携帯 0350 の331秒「松永屋敷」7人が (59,-237) で move・行き先無しのまま四組重なる★★。構えの守りの立ち位置は動かさない）
      // 12/19 09時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0901 の859秒★★「取って返す新手」25人が (-3,-159) で attack・行き先無のまま二十二組重なる）：
      //   締めの逆寄せの新手は攻めの号令の時も、止まって重なった遠い兵だけ同じく輪の上へ置き直す（?k1219wa=0 で前）
      const sgMv = K1219MV && (g.team === 0 || g.team === 1) && (g.order === 'path' || g.order === 'move' ||
        g.team === 1 && g.order === 'attack' && g.name === '取って返す新手' && !/[?&]k1219wa=0(&|$)/.test(globalThis.location?.search || '') ||
        // 12/19 11時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1101-2 の231秒★★「松永屋敷」7人が (65,-232) で attack・行き先135m のまま六組重なる）：
        //   松永屋敷の攻めの組も、止まって重なった遠い兵だけ同じく輪の上へ置き直す（歩いている兵は動かさない。?k1219my=0 で前）
        g.team === 1 && g.order === 'attack' && g.name === '松永屋敷' && !/[?&]k1219my=0(&|$)/.test(globalThis.location?.search || '') ||
        // 12/19 20時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1947-3 の411秒★★「筒井の後詰 一」15人が (-40,-146) で attack・行き先3m のまま三十組重なる・散らし一秒前）：
        //   味方の後詰（布陣の表の深みの備）の攻めの組も、止まって重なった遠い兵だけ同じく輪の上へ置き直す（歩いている兵は動かさない。?k1219ak=0 で前）
        // 12/27 12時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0846 の337秒★★「味方の新手」11人が (-23,-10) で attack・行き先18m のまま八組重なる・旗 qualityAbstract10・散らし三秒前＝
        //   攻めの号令の味方の組は名に「後詰」がある時だけ毎秒の散らしと輪への置き直しに入り、攻めの味方の新手は外れていた）：攻めの味方の新手も後詰と同じく入れる（遠い軽い兵だけ・数・号令・行き先は同じ・?k1227sn=0 で前）
        K1219AK && g.team === 0 && g.order === 'attack' && (/の後詰/.test(g.name || '') || K1227SN && g.name === '味方の新手') ||
        // 12/28 クラウド 信貴山の持ち主（K1228EA：act bot 携帯 描かず THREE_LOCAL --speed=4 1050 の784秒★★「屋敷の家来」10人が (-74,-125) で attack・行き先115m のまま十一組重なる・旗 qualityAbstract7・散らし二秒前＝
        //   敵の攻めの組は名が「取って返す新手」「松永屋敷」の時だけ置き直しに入っていた）：K1227GH の構えと同じく、敵の攻めの組も名を問わず、止まって重なった遠い兵だけ置き直す（歩いている兵・数・号令・行き先は同じ・?k1228ea=0 で前）
        K1228EA && g.team === 1 && g.order === 'attack');
      // 12/20 03時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 0256-3 の312秒★★「松永屋敷」7人が (69,-227) で hold・行き先無のまま六組重なる・散らし四秒前。01:50 の行の①と同じ所）：
      //   松永屋敷の構えの組も、止まって重なった遠い兵だけ八秒に一度まで輪の上へ置き直し、置き直した所を持ち場として留める（斜面の備と同じ。?k1220yh=0 で前）
      // 12/27 21時台 クラウド 信貴山の持ち主（K1227GH・急がば回れ：act bot 携帯 描かず THREE_LOCAL --speed=4 2112 の703秒★★「土橋の殿」9人が (48,-66) で hold・行き先32m のまま十一組重なる・旗 qualityAbstract8・散らし6秒前＝
      //   敵の構えの組は名が「松永屋敷」の時だけ散らし・置き直し・留めに入っていた。名を一つずつ足す直しを止め、敵の構えの組は名を問わず松永屋敷と同じ扱いにする
      //   （止まった遠い軽い兵だけ・映る細かい兵・数・号令・行き先は同じ。?k1227gh=0 で前）
      const sgYs = g.team === 1 && g.order === 'hold' && (g.name === '松永屋敷' || K1227GH) && g.count && !g.routed && !((g._sgUnstackT || 0) > rt.t) && !/[?&]k1220yh=0(&|$)/.test(globalThis.location?.search || '');
      if (sgSlope || sgYs || K1212AK && (g.team === 0 && g.order === 'hold' || sgMv) && g.count && !g.routed && !g.isPlayerSquad && !(K1212BT ? (g._sgUnstackT || 0) > rt.t : g._sgUnstack)) {
        // 12/23 18:15 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1753 の411秒★★「細川の後詰 一」5人が麓 (38,64) で move・行き先無のまま十組重なる・散らし十二秒前）：
        //   味方の後詰の寄せ（move）の組は、八秒ごとの置き直しの間に同じ一点へ寄り直していた。四秒に一度まで置き直す（数・号令・行き先は同じ。?k1223mi=0 で前）
        // 12/23 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2202 の572秒★★「細川の後詰 二」5人が麓 (31,60) で hold・行き先無のまま六組重なる・散らし六秒前）：
        //   構えに替えた味方の後詰も同じく四秒に一度まで置き直す（?k1223mh=0 で前）
        // 12/24 00時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0030 の713秒★★「筒井の後詰 二」18人が麓 (66,2) で attack・行き先18m のまま二十一組重なる）：
        //   攻めの号令の味方の後詰も、寄せ・構えと同じく四秒に一度まで置き直す（?k1224at=0 で前）
        // 12/24 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0259 の648秒★★「織田の後備え 西の端 二」8人が麓 (36,26) で hold・行き先21m のまま十組重なる・散らし六秒前）：
        //   構えの後備えは八秒ごと・〇・三m 内だけの置き直しで、〇・三〜〇・五m の間で並んだまま残っていた。構えの味方の後備え・後詰は四秒に一度まで・〇・五m 内も置き直す（?k1224hb=0 で前）
        // 12/25 02時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0222 の477秒★★「味方の新手」6人（鉄砲3・弓3）が (91,-15) で hold・行き先1m のまま六組重なる・散らし一秒前）：
        //   構えの味方の新手も後備え・後詰と同じく四秒に一度まで・〇・五m 内も置き直す（?k1225sh=0 で前）
        // 12/25 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0740 の734秒・0657-3 の693秒★★「松永屋敷」7人が (93,-202) で hold・行き先3m のまま六組重なる・散らし五秒前＝
        //   八秒ごと・〇・三m 内だけの置き直しで、〇・三〜〇・五m の間で並んだまま残っていた）：構えの松永屋敷も味方の後備えと同じく四秒に一度まで・〇・五m 内も置き直す（?k1225yh=0 で前）
        // 12/25 21時台 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2132 の457秒★★「明智光秀の手」12人が (57,-34) で hold・行き先13m のまま九組重なる・旗 qualityAbstract10 farSim0・散らし三秒前＝
        //   名に後詰・後備えの無い布陣の表の味方の構えの組は八秒ごと・〇・三m 内の置き直しで、近い考えの兵が持ち場へ歩き戻っていた）：味方の構えの組は名を問わず四秒に一度・〇・五m・箱で見て、
        //   置き直した所を持ち場として留める（後備え・後詰・羽柴の囲みと同じ。?k1225ah=0 で前）
        const sgHb = K1224HB && (g.team === 1 && g.order === 'hold' && (g.name === '松永屋敷' || K1227GH) && !/[?&]k1225yh=0(&|$)/.test(globalThis.location?.search || '') || g.team === 0 && g.order === 'hold' && (/の後(備え|詰(?!め))/.test(g.name || '') || g.name === '味方の新手' && !/[?&]k1225sh=0(&|$)/.test(globalThis.location?.search || '') || K1225AH && sgFarG(rt, g)));
        // 12/25 10時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1004-2 の602秒★★ 締めの「取って返す新手」16人が (42,-70) で attack・行き先82m のまま三十五組重なる・散らし十三秒前）：
        //   逆寄せの新手も味方の後詰と同じく四秒に一度まで置き直し、見張りと同じ箱でも重なりを見る（数・号令・行き先は同じ。?k1225wb=0 で前）
        //   狭い口で二十人余りが詰まると一・二〜三・六m の輪の二十四か所が埋まって置けなかった（1018-2 の769秒 (42,-69) 四十八組）＝輪を六m まで四十八か所に広げる（松永屋敷 K1223YS と同じ）
        const sgWb = K1225WB && g.team === 1 && g.name === '取って返す新手';
        g._sgUnstackT = rt.t + (sgHb || sgWb || K1223MI && g.team === 0 && /の後詰/.test(g.name || '') && (sgMv && g.order === 'move' || K1223MH && g.order === 'hold' || K1224AT && sgMv && g.order === 'attack') ? 4 : 8); g._sgUnstack = true;
        // 12/19 06時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 0634-2 の657秒「明智の後詰 二」10人が (98,10) で move・行き先無しのまま八組、
        //   0634-3 の602秒「細川の後詰 二」5人が (-29,-143) で move・行き先1m のまま三組重なる★★）：歩けない縁へ押し続ける兵は速さが残り「歩いている」と見なされ外れていた。
        //   前の置き直しから一m も動いていない兵は、速さがあっても止まった兵として置き直す（?k1219mv2=0 で前）
        // 12/26 11時半 クラウド 信貴山の持ち主（11:10 の描かずの測り：557秒「織田の後備え 西の端 三」44人＝細かい兵・qualityAbstract 0・本人から百八十六m が
        //   hold の縦隊のまま二人ずつ十五組重なる。置き直しは軽い兵だけを見ていた）：味方の組は、カメラから百二十m 外で映っていない（sgSeen でない）細かい兵も
        //   重なりを見て輪の上へ置き直す（映る兵・本人の組・斬り合う兵は動かさない。数・号令・行き先は同じ。?k1226fd=0 で前）
        const sgFd = (u) => K1226FD && g.team === 0 && !u.qualityAbstract && !u.isPlayer && !u.dying && !u.fleeing && (u.camD ?? 0) > 120 && !sgSeen(rt, u);
        const al = g.units.filter((u) => u.alive && !u.gone && (u.qualityAbstract || sgFd(u)) && !u.atk && !u.perch && !u.climb && !(sgMv && Math.hypot(u.mv?.x || 0, u.mv?.z || 0) > 0.3 && !(K1219MV2 && u._sgLp && Math.hypot(u.pos.x - u._sgLp.x, u.pos.z - u._sgLp.z) < 1)));
        if (sgMv && K1219MV2) for (const u of g.units) if (u.alive) u._sgLp = { x: u.pos.x, z: u.pos.z };
        for (let i = K1225YA ? 0 : 1; i < al.length; i++) {
          const u = al[i];
          // 12/19 11時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1128-3 の271秒「松永屋敷」7人 (70,-225) attack・1128-2 の587秒「明智の後詰 一」5人 (60,-4) move が
          //   〇・三〜〇・五m の間で並んだまま重なる★★。毎秒の散らしは速さの残る兵を外し、置き直しは〇・三m 内だけを見ていた）：
          //   道・寄せ・攻めの組（sgMv）は〇・四五m 内の重なりも置き直す（構えの組と斜面の備は前のまま。?k1219mv3=0 で前）
          const sgR = sgMv && !/[?&]k1219mv3=0(&|$)/.test(globalThis.location?.search || '') ? 0.45 : sgHb ? 0.5 : 0.3;
          // 12/25 09時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0901-3 の532秒★★「筒井の後詰 二」10人が (-17,-153) で attack・行き先26m のまま六組重なる・散らし三秒前）：
          //   見張り（bot）は縦横〇・五m の箱で重なりを数え、置き直しは〇・四五m の輪だけを見ていた（斜めの〇・四五〜〇・七m が残る）。味方の組は箱でも重なりを見る（?k1225bx=0 で前）
          //   構えの松永屋敷も同じ（0912-2 の577秒★★ (88,-204) hold・九組・散らし三秒前）
          const sgBx = K1225BX && (g.team === 0 || sgHb || sgWb);
          // 12/25 16時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1628 の668秒★★「松永屋敷」8人が (91,-203) で hold・六組重なる・旗 qualityAbstract7＝
          //   置き直しは遠い軽い兵（qualityAbstract）同士だけを見ていて、近くの細かい兵一人に重なった軽い兵は残り、置き先もその一人を避けていなかった）：
          //   箱で見る組は、同じ組の細かい兵も重なりの相手と置き先の邪魔に数える（細かい兵そのものは動かさない。?k1225ya=0 で前）
          const sgDt = sgBx && K1225YA ? g.units.filter((o) => o.alive && !o.gone && !o.qualityAbstract && !o.isPlayer && !o.dying && !o.fleeing && o !== u && !(K1226FD && al.includes(o))) : null;
          const sgNear = (o) => Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < sgR || sgBx && Math.abs(o.pos.x - u.pos.x) < 0.5 && Math.abs(o.pos.z - u.pos.z) < 0.5;
          if (!al.some((o, j) => j < i && sgNear(o)) && !(sgDt && sgDt.some(sgNear))) continue;
          // 12/26 18時台 クラウド 信貴山の持ち主（K1226TX・docs/specs/shigisan_tx_1226.md。act bot 携帯 描かず THREE_LOCAL --speed=4 1833 の708秒「細川の後詰 二」11人 (31,64) 二十一組・1841 の327秒 同じ組 5人 (38,64) 六組★★・散らし一〜四秒前）：
          //   百八十m 外の兵が持ち場から二・四m より遠い一点に寄って重なると、K1226TF の「持ち場から二・四m 内」で輪の置き先が全部外れ、置き直せずに残っていた（tidyFar は持ち場が歩けないと据えない）。
          //   一回り目で置けなければ、二回り目は二・四m の縛りを外して輪へ置く（?k1226tx=0 で前）
          for (let k0 = 0, kN = K1223YS && g.team === 1 && g.name === '松永屋敷' || sgWb ? 48 : 24; k0 < (K1226TX ? kN * 2 : kN); k0++) {
            const k = k0 % kN, sgTfOff = k0 >= kN;
            const r = 1.2 * (1 + (k >> 3)), a = (k & 7) * Math.PI / 4 + i * 0.7, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
            // 12/26 11時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1048-2 の658秒★★「織田信忠の旗本」21人が (12,179) で hold・十四組重なる・散らし0秒前）：
            //   カメラから百八十m 外の兵は、持ち場から二・五m 外れると共通の tidyFar（army_groups.js）が一秒ごとに持ち場へ据え直す。ここで一・二〜三・六m の輪へ置き直しても
            //   持ち場へ戻され、同じ所に重なり直していた。百八十m 外の兵の置き先は持ち場から二・四m 内に限る（?k1226tf=0 で前）
            if (K1226TF && !sgTfOff && (u.camD ?? 0) > 180 && u.slot >= 0 && g.slotPos) { const q = g.slotPos(u.slot, g.initial, sgTfP); if (q && Math.hypot(q.x - x, q.z - z) >= 2.4) continue; }
            if (rt.world.walkable?.(x, z) === false || al.some((o) => o !== u && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.8) || sgDt && sgDt.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < 0.8)) continue;
            const ox0 = u.pos.x, oz0 = u.pos.z;
            u.pos.set(x, rt.world.heightAt(x, z), z); u.mesh?.position.copy(u.pos); g._sgUnN = (g._sgUnN || 0) + 1;
            // 12/19 10時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 0936-2 の176秒★★「松永の東の斜面の備 三 二」9人が (57,-80) で hold のまま七組重なる）：
            //   構えの斜面の備は輪へ置き直しても、持ち場（歩けない斜面の上）の一番近い同じ一点へ一〜三秒で寄り直していた。
            //   置き直した所を持ち場として留める（units.js の _farPin・depth_reserve と同じ。号令・合図・行き先が変われば外れる。?k1219sp=0 で前）
            // 12/19 14時台 クラウド 信貴山の持ち主（act bot 携帯 描かず 1441-3 の693秒★★「信忠の旗本の後備え 西 一」12人が麓 (-8,48) で hold・行き先無のまま十六組重なる）：
            //   遠くで止まって構えに替えた味方の組（_sgMvHeld）も、置き直した所を持ち場として留める（?k1219mh=0 で前）
            // 12/19 23時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2331-3 の406秒★★「織田の西の野の後詰 一」12人が麓 (-42,11) で hold・行き先無のまま二十組重なる・散らし五秒前＝
            //   布陣の表のまま構える深みの備は _sgMvHeld でなく、置き直しても持ち場の同じ一点へ寄り直していた）：味方の「〜の後詰」「〜の後備え」の構えの組も置き直した所を留める（?k1219hp=0 で前）
            if (K1219SP && (sgSlope || sgYs || g._sgMvHeld && !/[?&]k1219mh=0(&|$)/.test(globalThis.location?.search || '') ||
              g.team === 0 && /の後(備え|詰(?!め))/.test(g.name || '') && !/[?&]k1219hp=0(&|$)/.test(globalThis.location?.search || '') ||
              // 12/23 01時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0125 の693秒★★「羽柴の囲みの西 二」12人が麓 (-35,64) で hold・行き先5m のまま三十六組重なる・散らし四秒前＝
              //   布陣の表の囲みの備は名に後詰・後備えが無く、置き直しても持ち場の同じ一点へ寄り直していた）：味方の羽柴の囲みの構えの組も置き直した所を留める（?k1223hh=0 で前）
              g.team === 0 && /^羽柴の囲み/.test(g.name || '') && !/[?&]k1223hh=0(&|$)/.test(globalThis.location?.search || '') || K1225AH && g.team === 0 && sgFarG(rt, g)) && g.order === 'hold' && (u._farWant || K1225NP && !u.farSim && u.moveTo)) {
              if (u._farWant) u._farPin = { x, z, o: g.order, s: g.signalSerial, qx: u._farWant.x, qz: u._farWant.z, sc: true };
              // 12/25 18時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1831 の749秒★★「松永屋敷」7人が (93,-202) で hold・行き先3m のまま五組重なる・旗 farSim0 qualityAbstract6・行き先の種類7・散らし五秒前＝
              //   描きは軽いが考えは近い兵（farSim でない）で、_farPin が効かず、輪へ置いても四秒の間に塞がれた持ち場の手前の同じ所へ歩き戻っていた）：
              //   考えの近い兵も置き直した所を持ち場として留める（army_think.js の _nearPin に sc の印＝stay でない組でも留める。号令・合図・行き先が変われば外れる。?k1225np=0 で前）
              if (K1225NP && !u.farSim && u.moveTo) u._nearPin = { pt: { x, z }, qx: u.moveTo.x, qz: u.moveTo.z, o: g.order, s: g.signalSerial, sc: true };
            }
            // 12/19 12時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1148-3 の246秒「明智の後詰 一」10人が (59,-70) で move・行き先1m のまま三十六組重なる★★
            //   ＝持ち場の手前の歩ける一点へ皆が寄り、輪へ置き直しても一〜三秒で寄り直す）：寄せ（move）の組で持ち場の四m 内まで来て重なった兵は、
            //   置き直した所を持ち場として留める（行き先・号令・合図が変われば外れる。歩いている兵・遠い兵は前のまま。?k1219mp=0 で前）
            //   道（path）の組も同じ（1158-3 の136秒「筒井の後詰 一」24人が (70,39) で path・行き先2m のまま十七組重なる★★。道の次の点へ進めば外れる。?k1219mp2=0 で前）
            // 12/19 23時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2331 の617秒★★「筒井の後詰 一」8人が (-34,-145) で attack・行き先1m のまま九組重なる・散らし六秒前・
            //   行き先の種類8＝兵ごとの持ち場が切岸の向こうで、皆が手前の歩ける一点へ寄り直す。22:45・22:50 の行と同じ所）：
            //   味方の「〜の後詰」の攻めの組も、持ち場の四m 内で置き直した兵はその所を持ち場として留める（号令・合図・行き先が変われば外れる。?k1219ap2=0 で前）
            else if (sgMv && (g.order === 'move' || g.order === 'path' && !/[?&]k1219mp2=0(&|$)/.test(globalThis.location?.search || '') ||
              g.order === 'attack' && g.team === 0 && /の後詰/.test(g.name || '') && !/[?&]k1219ap2=0(&|$)/.test(globalThis.location?.search || '') ||
              // 12/20 05時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0511-2 の668秒★★ 締めの逆寄せ「取って返す新手」18人が本丸の北 (-9,-168) で attack・行き先0m のまま九十一組重なる・
              //   持ち場の種類18・散らし一秒前＝持ち場が歩けず皆が同じ歩ける一点へ寄り直す）：逆寄せの新手の攻めの組も、持ち場の四m 内で置き直した兵はその所を持ち場として留める（?k1220wp=0 で前）
              (g.order === 'attack' || K1223WM && g.order === 'move') && g.team === 1 && g.name === '取って返す新手' && !/[?&]k1220wp=0(&|$)/.test(globalThis.location?.search || '')) && u._farWant && ox0 != null && Math.hypot(ox0 - u._farWant.x, oz0 - u._farWant.z) < 4 && !/[?&]k1219mp=0(&|$)/.test(globalThis.location?.search || '')) u._farPin = { x, z, o: g.order, s: g.signalSerial, qx: u._farWant.x, qz: u._farWant.z, sc: true };
            // 12/26 23時 クラウド 信貴山の持ち主（K1226AM・docs/specs/shigisan_am_1226.md。act bot 携帯 描かず THREE_LOCAL --speed=4 2202 の779秒★★ 締めの「明智の後詰 一」5人が
            //   号令 move・行き先2m のまま六組重なる・旗 qualityAbstract4・散らし5秒前＝描きは軽いが考えは近い兵（farSim でない）は _farWant が無く、上の寄せの留めが効かずに
            //   輪へ置いても四秒の間に行き先の同じ一点へ歩き戻っていた）：寄せ（move）の組の考えの近い兵も、行き先の四m 内で置き直した所を持ち場として留める
            //   （army_think.js の _nearPin・sc の印。号令・合図・行き先が変われば外れる。数・号令・行き先は同じ。?k1226am=0 で前）
            if (K1226AM && sgMv && g.order === 'move' && !u.farSim && !u._farWant && u.moveTo && Math.hypot(ox0 - u.moveTo.x, oz0 - u.moveTo.z) < 4) u._nearPin = { pt: { x, z }, qx: u.moveTo.x, qz: u.moveTo.z, o: g.order, s: g.signalSerial, sc: true };
            break;
          }
        }
        // 12/12 12時 クラウド 信貴山の持ち主（act bot 携帯 1206-2 の211秒★★、「松永の東の斜面の備 一 一」11人が (-21,-100) で attack・行き先無しのまま八組重なる。
        //   八秒ごとに輪へ置き直しても、刃の届かない的へ同じ一点へ寄り直す）：斜面の備の攻めの組を三度置き直しても誰も四m 内の的と斬り合っていなければ、
        //   その場で横に広げて構え（hold）に替える（huntPlayer は攻めの組だけ本人へ向けるので、構えの組はそこで槍をそろえて待つ）。?k1212sh=0 で前
        if (K1212SH && sgSlope && g.order === 'attack' && g._sgUnN >= 3 && !g.units.some((u) => u.alive && u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4))) {
          const c = g.center();
          g._sgUnN = 0; g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10); g.anchor = { x: c.x, z: c.z }; g.focus = null;
          g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.onArrive = null;
          for (const u of g.units) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; }
        }
      }
      // 12/05 20:1x クラウド 信貴山の持ち主：act bot 携帯 1958-2 の391秒、門の東の斜面 (63,-79) で「松永の東の斜面の備 二 二」5人（遠くの軽い兵）が attack・行き先無しのまま三組重なった★★。
      //   斜面の備の攻めの組の遠い兵も、毎秒その場で重なりだけ解く（持ち場・号令は変えない）
      // 12/05 20:5x クラウド 信貴山の持ち主：act bot 携帯 2053-2 の321秒、持ち場の近く (50,-82) で同じ備5人が attack・行き先無しのまま六組重なった★★（兵に寄る先 moveTo が残り、解く数から外れていた）。
      //   止まった兵だけを解く（farSeparate が速さで見る）ので、moveTo の有る無しでは外さない
      // 12/12 17時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1656：城内の段、「松永の西の斜面の備 二 一」だけ本人への傷の倍が無く足軽の一太刀三十九が四つで431秒に倒れた〔失〕）：
      //   斜面の備の本人への一太刀は小勢・帯道の槍衆と同じ六割に（味方の兵との斬り合い・人数・下知は同じ。?k1212sl=0 で前）
      if (g.team === 1 && g.dmgMultPlayer == null && !/[?&]k1212sl=0(&|$)/.test(globalThis.location?.search || '') && /^松永の(東|西)の斜面の備/.test(g.name || '')) g.dmgMultPlayer = 0.6;
      // 12/12 21時 クラウド 信貴山の持ち主（act bot 携帯 2058-2 の186秒★★、構えに替えた「松永の東の斜面の備 一 一」8人が (-21,-99) で hold のまま六組重なる・散らし15秒前）：
      //   斜面の備は構えの組も、攻めの組と同じく毎秒の散らしと八秒ごとの輪への置き直しを掛ける（?k1212sh2=0 で前）
      if (g.team === 1 && (g.order === 'attack' || K1212SH2 && g.order === 'hold') && g.count && !g.routed && /^松永の(東|西)の斜面の備/.test(g.name || '')) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      // 12/19 07時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0640-2 の301秒★★「松永屋敷」7人が (69,-230) で move のまま四組重なる）：
      //   描かずの見張り 0647〜0705（組の order・dest を包んで出所を取った）＝湧きの組（spawn_hide.js）が北尾根の東の斜面 (56,-243) に出た後、
      //   全戦共通の前線張り（all_out.js frontSpread の sendFront）が本人の近くの備へ move を出し、切岸を越えられず百五十秒そこで重なっていた。
      //   松永方の前線張りの寄せ（_allOut）の組が本人から七十m より遠く、十五秒で二m も動かず誰も十m 内の的と斬り合っていなければ、
      //   前線張りから外し（histStay・all_out の movable が外す）その場で横に広げて構え（hold）に替える（?k1219ms=0 で前）
      // 12/19 08:4x クラウド 信貴山の持ち主（act bot 携帯 描かず 0823-2 の401秒★★「信忠の旗本の後備え 西 二」7人が麓 (37,63) で move・行き先3m のまま十五組重なる。
      //   八秒ごとの輪への置き直しの後もまた同じ一点へ寄り直す）：麓の味方の寄せの組も、本人から七十m より遠く十五秒で二m も動かなければ同じく構えに替える
      //   （前線張りの印の有る無しは問わない。?k1219ms0=1 で入る）
      //   → 既定は切り：act bot 携帯 描かず 0841-2 で麓の段に「筒井の先手の旗へ寄れ」のまま千三百八十秒止まり〔失〕（筋書きの寄せの組まで構えに替えた見込み）・信忠の後備えの重なりも 0841-2 の1142秒に残った
      // 12/19 14時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1430-2 の536秒★★「織田の後備え 東の端 一」12人が麓 (32,56) で move・行き先6m のまま十組重なる。
      //   持ち場は麓の奥 (120,172)＝筋書きの寄せでなく前線張り（all_out.js）で出た組）：味方の組も前線張りの印（_allOut）の有る時だけ同じく構えに替える
      //   （筋書きの寄せの組は印が無いので外れる。?k1219ma=0 で前）
      if (K1219MS && (g.team === 1 && g._allOut || K1219MS0 && g.team === 0 || g.team === 0 && g._allOut && !/[?&]k1219ma=0(&|$)/.test(globalThis.location?.search || '') ||
        // 12/19 17時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1705-2 の496秒★★「信忠の旗本の後備え 東 二」12人が麓 (53,34) で move・行き先無のまま十組重なる・散らし十秒前＝
        //   前線張りの印の無い麓の後備えの寄せ。筋書きの寄せの組には「後備え」の名は無い）：麓の後備え（名に「後備え」）の寄せの組も同じく構えに替える（?k1219mr=0 で前）
        K1219MR && g.team === 0 && (K1219AT ? /の後(備え|詰(?!め))/ : /の後備え/).test(g.name || '') ||
        // 12/19 20時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1923-3 の551秒★★「松永屋敷」9人が北尾根の切岸 (70,-235) で move・行き先無のまま八組重なる・散らし二秒前＝
        //   前線張りの印の無い布陣の塊の寄せ。毎秒の散らしと八秒の置き直しの間に同じ一点へ寄り直す）：松永屋敷の寄せの組も、遠くで十五秒止まれば同じく構えに替える（?k1219my3=0 で前）
        K1219MY3 && g.team === 1 && g.name === '松永屋敷' ||
        // 12/20 05時 クラウド 信貴山の持ち主：筒井の後詰めの道の組は逆寄せの外でもこの見張りに入れる（下の号令の並びの K1220TP と対。0445 の810秒にも (-88,-90) で path のまま二十秒立つ兵）
        K1220TP && g.team === 0 && g.order === 'path' && g.name === '筒井の後詰め' ||
        // 12/20 05時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0501-3 の652秒★★「羽柴の囲みの西 二」12人が麓 (-33,46) で move・行き先4m のまま十二組重なる＝布陣の表の囲みの備は名に後詰・後備えが無く見張りから外れていた）：
        //   味方の羽柴の囲みの寄せの組も、本人から七十m より遠く十五秒止まれば構えに替え、遠い兵の真ん中で見る（?k1220hk=0 で前）
        K1220HK && g.team === 0 && g.order === 'move' && /^羽柴の囲み/.test(g.name || '') ||
        // 12/19 19時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1904 の416秒★★「筒井の後詰め」9人が (-78,-88) で path・行き先無のまま七組重なる・散らし五秒前／
        //   1721-3 の607秒にも同じ組が (-77,-81) で十組）：締めの逆寄せの間（筋書きの update は止まる・k780_jikan.js の frozen）は、
        //   味方の道・寄せの組も本人から七十m より遠く十五秒止まれば同じく構えに替える（逆寄せの外の段は前のまま。?k1219eh=0 で前）
        K1219EH && g.team === 0 && rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) &&
        // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2213-2 の136秒★★「筒井の後詰 一」24人が麓 (69,39) で path・行き先3m のまま十七組重なる・散らし十秒前＝
        //   1158-3 の136秒と同じ所。道の途中で列の遅れを待つ間に先の兵が一点に寄る）：味方の「〜の後詰」の道（path）の組も、逆寄せの外でも十五秒止まれば同じく構えに替える
        //   （筋書きの「筒井の後詰め」は外す。?k1219ap=0 で前）
        (g.order === 'move' || K1219EH && g.team === 0 && g.order === 'path' && rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null) ||
          K1219AP && g.team === 0 && g.order === 'path' && /の後詰(?!め)/.test(g.name || '') ||
          // 12/20 04時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0308 の507秒★★「筒井の後詰め」5人が西の斜面 (-105,-89) で path・行き先無のまま三組重なる・散らし一秒前＝
          //   逆寄せの外の段で、筒井の後詰めの道の組は替えの見張りから外れていた）：逆寄せの外でも十五秒止まり斬り合っていなければ構えに替える（?k1220tp=0 で前）
          K1220TP && g.team === 0 && g.order === 'path' && g.name === '筒井の後詰め' ||
          // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2231 の311秒★★「松永屋敷」7人が北尾根の切岸 (69,-228) で attack・行き先80m のまま四組重なる）：
          //   松永屋敷の攻めの組も、遠くで十五秒止まれば同じく構えに替える（本人が寄れば構えの組の気で斬り掛かる。?k1219my4=0 で前）
          K1219MY4 && g.team === 1 && g.name === '松永屋敷' && g.order === 'attack') && g.count && !g.routed && !g.isPlayerSquad && !g.noAI) {
        // 12/19 17時半 クラウド 信貴山の持ち主（1714-3 の501秒★★「信忠の旗本の後備え 西 一」12人が (54,33) で move・行き先無のまま十五組重なる＝上の K1219MR でも替わらず）：
        //   組の真ん中は遠い兵でない一人（侍）が歩くと二m 動き、十五秒の数え直しが続いていた。麓の後備えは遠い兵だけの真ん中で止まりを見る（?k1219mr2=0 で前）
        let c1 = g.center();
        // 12/19 20時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1941-2 の753秒★★「羽柴の後詰 二」12人が麓 (59,75) で move・行き先無のまま十組重なる・散らし四秒前＝
        //   布陣の表の深みの備（名に「後詰」）は「後備え」の名で見る上の替えから外れていた）：麓の後詰めの寄せの組も同じく構えに替え、遠い兵の真ん中で止まりを見る（?k1219at=0 で前）
        // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2231-3 の552秒★★「松永屋敷」9人が (70,-236) で move・行き先無のまま十一組重なる・散らし十五秒前＝
        //   遠い兵でない侍が歩くと真ん中が動き、十五秒の数え直しが続いて構えに替わらなかった）：松永屋敷も遠い兵だけの真ん中で止まりを見る（?k1219my4=0 で前）
        if (K1219MR && g.team === 0 && (K1219AT ? /の後(備え|詰(?!め))/ : /の後備え/).test(g.name || '') && !/[?&]k1219mr2=0(&|$)/.test(globalThis.location?.search || '') ||
          K1219MY4 && g.team === 1 && g.name === '松永屋敷' || K1220TP && g.team === 0 && g.name === '筒井の後詰め' || K1220HK && g.team === 0 && /^羽柴の囲み/.test(g.name || '')) {
          let ax = 0, az = 0, an = 0;
          for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract) { ax += u.pos.x; az += u.pos.z; an++; }
          if (an >= 3) c1 = { x: ax / an, z: az / an };
        }
        const me1 = rt.player?.u, S1 = g._sgMvSt;
        if (!S1 || Math.hypot(c1.x - S1.x, c1.z - S1.z) > 2) g._sgMvSt = { x: c1.x, z: c1.z, t: rt.t };
        // 12/19 20時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2043 の402秒★★「筒井の後詰 一」24人が下の曲輪 (-8,-186) で move・行き先1m のまま十九組重なる・散らし一秒前。
        //   行き先の種類24＝兵ごとの持ち場が柵・切岸の向こうで歩けず、本人が七十m 内に居たので替えから外れた）：味方の「〜の後詰」の寄せの組は、
        //   本人が近くても十五秒動かず斬り合っていなければ同じく構えに替える（筋書きの「筒井の後詰め」は外す。?k1219an=0 で前）
        //   麓の「〜の後備え」の寄せの組も同じ（2049 の779秒「織田の後備え 西の端 二」12人が (-21,14) で move・行き先無のまま三十四組重なる★★）
        else if (rt.t - S1.t >= 15 && me1 && (Math.hypot(c1.x - me1.pos.x, c1.z - me1.pos.z) > 70 || K1219AN && g.team === 0 && /の後(備え|詰(?!め))/.test(g.name || '') ||
          // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2103 の642秒★★「筒井の後詰め」9人が (-77,-82) で path・行き先4m のまま十一組重なる＝逆寄せの間、本人が七十m 内に居て替えから外れた）：
          //   締めの逆寄せの間（この中で path が入るのはその時だけ）は筋書きの「筒井の後詰め」の道の組も本人が近くても同じく構えに替える（?k1219nd=0 で前）
          K1219ND && g.team === 0 && g.order === 'path' && g.name === '筒井の後詰め' ||
          // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2227-3 の461秒★★「筒井の後詰め」9人が (-84,-89) で path・行き先1m のまま十一組重なる・散らし0秒前＝
          //   1904・2103 と同じ西の所。逆寄せの間の替え（K1219EH）は本人から七十m より遠い時だけだった）：逆寄せの間の筒井の後詰めの道の組は本人が近くても同じく構えに替える（?k1219ep=0 で前）
          K1219EP && g.team === 0 && g.name === '筒井の後詰め' && g.order === 'path' && rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) &&
          // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2226 の688秒★★「筒井の後詰 二」24人が下の曲輪 (4,-194) で move・行き先7m のまま十五組重なる・散らし十七秒前＝
          //   柵の向こう十m 内の敵を的にした兵が居て「斬り合っている」と見なされ、替えから外れ続けた）：味方の後詰・後備えは刃の届く四m 内の的だけを斬り合いと見る（?k1219nf=0 で前）
          !g.units.some((u) => u.alive && u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < (K1219NF && g.team === 0 && (/の後(備え|詰(?!め))/.test(g.name || '') || K1220TP && g.name === '筒井の後詰め' && g.order === 'path') || K1223YM && g.team === 1 && g.name === '松永屋敷' ? 4 : 10)))) {
          // ↑ 12/23 14時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1432 の451秒★★「松永屋敷」7人が北尾根の切岸 (71,-222) で move・行き先無のまま十組／1442-3 の501秒 9人が (74,-220) で二十一組重なる＝11:55 の残りと同じ所）：
          //   切岸の下十m 内の敵を的にした兵が居て「斬り合っている」と見なされ、遠くで止まった寄せを構えに替える K1219MY3 から外れ続けた見込み。松永屋敷も刃の届く四m 内の的だけを斬り合いと見る（?k1223ym=0 で前）
          // ↑ 12/20 05時 クラウド 信貴山の持ち主（0501-2 の411秒★★「筒井の後詰め」9人が (-72,-86) で path・行き先1m のまま十二組重なる）：筒井の後詰めの道の組も刃の届く四m 内の的だけを斬り合いと見る（?k1220tp=0 で前）
          // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2235 の617秒★★「筒井の後詰 一」23人が (-32,-150) で move・行き先17m のまま七十一組重なる・散らし六秒前＝
          //   構えに替えても、布陣の綱（fujin_leash.js）が本人の近くで留めていた前の寄せの号令（_lsh）へ戻し、また同じ所へ寄せていた見込み）：替えた時に綱の留めも外す（?k1219nl=0 で前）
          if (!/[?&]k1219nl=0(&|$)/.test(globalThis.location?.search || '')) g._lsh = null;
          g._sgMvSt = null; g._sgMvHeld = true; g.histStay = true; g._allOut = null;
          g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10); g.anchor = { x: c1.x, z: c1.z };
          g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.onArrive = null; g.keepMoveOrder = false;
          for (const u of g.units) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; }
        }
      }
      // 12/23 15時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1432 の451秒・1442-3 の501秒・1448-2 の441秒★★「松永屋敷」7〜9人が北尾根の切岸 (71〜74,-220〜-222) で
      //   move・行き先無のまま五〜二十一組重なる＝十五秒で構えに替える K1219MY3 を四m の斬り合いに絞っても残った。替えても何かがまた寄せを出し直す見込み）：
      //   松永屋敷の寄せの組は、本人から七十m より遠く、兵が誰も歩く先（moveTo）を持たず斬り合ってもいなければ、待たずにその場で構えに替える
      //   （構えの組の散らしと置き直した所の留め K1220YH が掛かる。本人が寄れば構えの組の気で斬り掛かる。?k1223ym=0 で前）
      // 12/25 02時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0205 の678秒★★「織田の後備え 西の端 一」7人が麓 (33,36) で move・行き先2m のまま五組重なる・散らし一秒前＝
      //   締めの段で十五秒の止まりの数え（K1219MR）が、侍が歩くたびに数え直しになり替わらなかった見込み）：味方の「〜の後備え」「〜の後詰」の寄せの組も、松永屋敷と同じく
      //   本人から七十m より遠く、兵が誰も歩く先を持たず斬り合ってもいなければ、待たずにその場で構えに替える（筋書きの「筒井の後詰め」は外す。?k1225bm=0 で前）
      if ((K1223YM && g.team === 1 && g.name === '松永屋敷' || K1225BM && g.team === 0 && /の後(備え|詰(?!め))/.test(g.name || '')) && g.order === 'move' && g.count && !g.routed && !g.noAI && rt.player?.u) {
        const c = g.center(), pu = rt.player.u;
        // 味方の後備え・後詰は、道（path）を持たず、行き先が無いか真ん中から五m 内の時だけ（寄せの途中の組・登る組は止めない）
        if (Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 70 && !g.units.some((u) => u.alive && !u.gone && (u.moveTo || u.atk)) &&
          (g.team === 1 || !g.path?.length && (!g.dest || Math.hypot(g.dest.x - c.x, g.dest.z - c.z) < 5))) {
          g._lsh = null; g._sgMvSt = null; g._sgMvHeld = true; g.histStay = true; g._allOut = null;
          g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10); g.anchor = { x: c.x, z: c.z };
          g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.onArrive = null; g.keepMoveOrder = false;
          for (const u of g.units) { u.aiT = 0; u.target = null; u._farWant = null; }
        }
      }
      // 12/19 11時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1108-2 の541秒★★「松永屋敷」8人が北尾根 (70,-227) で move・行き先無のまま五組重なる。八秒ごとの輪への置き直しの間に寄り直す）：
      //   松永屋敷の寄せ・攻めの組の止まった遠い兵も、味方の寄せの組と同じく毎秒その場で重なりだけ解く（歩いている兵は farSeparate が速さで外す。?k1219my2=0 で前）
      if (g.team === 1 && g.name === '松永屋敷' && (g.order === 'move' || g.order === 'attack') && g.count && !g.routed && !/[?&]k1219my2=0(&|$)/.test(globalThis.location?.search || '')) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2227 の131秒★★、門が破れて麓から登る「筒井の後詰 二」17人が寺の側の道 (85,-8) で path・行き先0m のまま十七組重なる・散らし0秒前＝
      //   角の持ち場が切岸に掛かり、皆が着いたと見なされず次の角へ進まなかった）：登る筒井の後詰（_sgUp）が道で十五秒二m も動かず四m 内の的と斬り合っていなければ、
      //   次の角へ進める（道の終わりなら着いた時の下知＝曲輪へ懸かる。人数・道は同じ。?k1219nu=0 で前）
      if (K1219NU && g._sgUp && g.team === 0 && g.order === 'path' && g.path && g.count && !g.routed) {
        let ax = 0, az = 0, an = 0;
        for (const u of g.units) if (u.alive && !u.gone) { ax += u.pos.x; az += u.pos.z; an++; }
        if (an) {
          const cx = ax / an, cz = az / an, U = g._sgUpSt;
          if (!U || Math.hypot(cx - U.x, cz - U.z) > 2) g._sgUpSt = { x: cx, z: cz, t: rt.t };
          else if (rt.t - U.t >= 15 && !g.units.some((u) => u.alive && u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4))) {
            g._sgUpSt = null; g.pathIdx = (g.pathIdx || 0) + 1; g._waitT = 0;
            if (g.pathIdx >= g.path.length && g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); }
            for (const u of g.units) { u.aiT = 0; u.moveTo = null; u._farWant = null; u._farPin = null; }
          }
        }
      }
      // 12/19 22時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2103-2 の481秒★★「羽柴の後詰 一」11人が麓 (60,42) で hold・行き先無のまま七組重なる＝
      //   布陣の表のまま構えて立つ深みの備は、寄せから構えに替えた組（_sgMvHeld）でないので散らしから外れていた）：
      //   味方の「〜の後詰」「〜の後備え」の構えの組も、止まった遠い兵の重なりを毎秒その場で解く（持ち場・号令は変えない。?k1219nh=0 で前）
      // 12/23 16時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1552 の456秒★★「松永屋敷」7人が (93,-175) で hold・行き先無のまま十組重なる・散らし一秒前／
      //   1552-2 の541秒 8人が (84,-191) で move・七組＝八秒の輪への置き直しの後も同じ一点へ寄り直す）：松永屋敷の構えの組も、止まった遠い兵の重なりを毎秒その場で解き、
      //   八秒の置き直しは輪を七m まで広げて探す（持ち場・号令は変えない。?k1223ys=0 で前）
      // 12/25 05時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0451 の597秒★★「羽柴の囲みの西 一」8人が麓 (-35,46) で hold・行き先無のまま十一組重なる・散らし八秒前＝
      //   布陣の表のまま構えて立つ羽柴の囲みは名に後詰・後備えが無く、毎秒の散らしから外れていた）：羽柴の囲みの構えの組も同じく毎秒その場で重なりだけ解く（?k1225hh=0 で前）
      if ((g._sgMvHeld || K1219NH && g.team === 0 && /の後(備え|詰(?!め))/.test(g.name || '') || K1223YS && g.team === 1 && g.name === '松永屋敷' || K1225HH && g.team === 0 && /^羽柴の囲み/.test(g.name || '')) && g.order === 'hold' && g.count && !g.routed) for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      // 12/19 17時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1721-2 の708秒★★「味方の新手」11人が (-50,-76) で move・行き先0m のまま二十二組重なる／
      //   1448-2 の516秒にも同じ所で六人四組）：寄せ（move）で行き先に着いて止まった味方の新手も、攻め・道と同じく止まりを見て広げた構えに替える（?k1219mn=0 で前）
      const sgMn = g.order === 'move' && g.name === '味方の新手' && !/[?&]k1219mn=0(&|$)/.test(globalThis.location?.search || '');
      if (g.team !== 0 || g.routed || !g.count || (g.order !== 'attack' && g.order !== 'path' && !sgMn) ||
        // 12/19 20時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1956-2 の608秒「筒井の後詰 一」9人 (-36,-149)・1956-3 の703秒「細川の後詰 二」12人 (38,61) が
        //   attack・行き先20〜37m のまま十二〜二十一組重なる★★＝布陣の表の深みの備は新手の印が無く、止まった攻めの組を構えに替える見張りから外れていた）：
        //   味方の後詰（筋書きの「筒井の後詰め」は外す）の攻めの組も、同じく十秒動かず斬り合っていなければ広げた構えに替える（?k1219ak=0 で前）
        !(g.isReserve || g.name === '味方の新手' || K1219AK && g.order === 'attack' && /の後詰(?!め)/.test(g.name || ''))) { g._sgRsvSt = null; continue; }
      let c = g.center();
      // 12/19 20時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2002-3 の592秒★★「味方の新手」13人（侍1・遠い兵12）が (87,30) で move・行き先86m のまま七組重なる・散らし一秒前）：
      //   組の真ん中は遠い兵でない侍が歩くと三m 動き、十秒の数え直しが続いて構えに替わらなかった。寄せの味方の新手は遠い兵だけの真ん中で止まりを見る（麓の後備えの K1219MR2 と同じ・?k1219mn3=0 で前）
      // 12/20 04時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0308-2 の673秒★★「味方の新手」12人（侍1・遠い兵11）が (92,13) で attack・行き先無のまま十組重なる・散らし四秒前）：
      //   攻めの味方の新手も侍の歩みで真ん中が動き十秒の数え直しが続いた。遠い兵だけの真ん中で止まりを見る（?k1220na=0 で前）
      if ((sgMn || K1220NA && g.order === 'attack' && g.name === '味方の新手') && !/[?&]k1219mn3=0(&|$)/.test(globalThis.location?.search || '')) {
        let ax = 0, az = 0, an = 0;
        for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract) { ax += u.pos.x; az += u.pos.z; an++; }
        if (an >= 3) c = { x: ax / an, z: az / an };
      }
      // 遠くの行軍兵も押し合う。要だけ先へ進む隊は、要の移動ではなく兵の中心で停滞を測る。
      // 12/20 05時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0453-2 の557秒★★「味方の新手」5人（弓4）が (-50,-76) で move・行き先2m のまま三組重なる＝
      //   1721-2・1912-3 と同じ西の帯道の口。持ち場の手前の歩ける一点へ寄り直し、八秒の置き直しの間に重なり直す）：寄せの味方の新手の止まった遠い兵も、道の組と同じく毎秒その場で重なりを解く（?k1220ms=0 で前）
      if (g.order === 'path' || sgMn && !/[?&]k1220ms=0(&|$)/.test(globalThis.location?.search || '')) for (const u of g.units) if (u.alive && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb) rt.army.farSeparate?.(u, true);
      const S = g._sgRsvSt;
      if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 3) { g._sgRsvSt = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - S.t < (g.order === 'path' ? 20 : 10)) continue;
      // 11/28 20:4x クラウド 信貴山の持ち主：門の外の東 (29,-24) で味方の新手12人が行き先十歩の敵へ寄れず、attack のまま二十八組重なった（act bot 携帯 2033 466秒 interior ★★）。
      //   四十歩内に敵がいても、二十秒動かず誰も斬り合っていなければ（刃の届く四歩内に的が無い）同じく広げて構えに替える
      const near = rt.army.units.some((o) => o.alive && o.team !== g.team && !o.fleeing && !o.civ && !o.isStruct && Math.abs(o.pos.x - c.x) < 40 && Math.abs(o.pos.z - c.z) < 40);
      // 12/19 19時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1912-3 の541秒★★「味方の新手」6人（弓）が (-68,-85) で move・行き先無のまま四組重なる・散らし0秒前）：
      //   寄せで着いた味方の新手は、四十歩内に敵が居ると二十秒待ってから構えに替えていた。見張りの二十秒より先に替わるよう、寄せの組の待ちは十二秒に（?k1219mn2=0 で前）
      // 12/19 21時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2049-3 の436秒★★「味方の新手」5人（足軽2・弓3）が (-50,-76) で attack・行き先87m のまま六組重なる・散らし四秒前）：
      //   攻めの味方の新手も、四十歩内に敵が居る時の待ちを寄せと同じ十二秒に（斬り合っていれば替えない。?k1219na=0 で前）
      const nearW = (sgMn && !/[?&]k1219mn2=0(&|$)/.test(globalThis.location?.search || '') || g.order === 'attack' && g.name === '味方の新手' && !/[?&]k1219na=0(&|$)/.test(globalThis.location?.search || '') ||
        // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2236 の713秒★★「佐久間の後詰 二」12人が麓 (47,45) で attack・行き先29m のまま十組重なる・散らし一秒前）：
        //   味方の「〜の後詰」の攻めの組も、四十歩内に敵が居る時の待ちを十二秒に（斬り合っていれば替えない。?k1219ka=0 で前）
        K1219AK && g.order === 'attack' && /の後詰(?!め)/.test(g.name || '') && !/[?&]k1219ka=0(&|$)/.test(globalThis.location?.search || '')) ? 12 : 20;
      // 12/19 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2218-2 の663秒★★「味方の新手」5人（弓）が (-68,-85) で move・行き先0m のまま六組重なる・散らし0秒前＝
      //   19:25 の行と同じ所。四歩内の的が塀の向こう・高さの違う所に居ても斬り合いと数え、構えへの替えが毎回数え直されていた）：
      //   塀越し・三m より高さの違う的は斬り合いと数えない（上の止まり見張りと同じ見分け。?k1219nw=0 で前）
      const sgNW = !/[?&]k1219nw=0(&|$)/.test(globalThis.location?.search || '');
      if (near && (rt.t - S.t < nearW || g.units.some((u) => u.alive && u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4 &&
        !(sgNW && (Math.abs(u.target.pos.y - u.pos.y) >= 3 || rt.army.wallBetween?.(u.pos, -1, u.target.pos)))))) { if (rt.t - S.t >= nearW) g._sgRsvSt = null; continue; }
      g._sgRsvSt = null; g._sgHeldT = rt.t; g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 12); g.anchor = { x: c.x, z: c.z };
      g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.roadColumn = false; g.onArrive = null;
      for (const u of g.units) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; }
    }
  }
  if (sgPre) return;   // 麓の段は重なりの見張りだけ（波・外し・寄せは前のまま）
  if (F.ending) return;
  const W = K26_WAVES[F.step];
  if (!W) return;
  // 11/19 07:4x クラウド 信貴山の持ち主：火が回った後は、火から逃げ出た松永の兵が相手。本人を南口から引き離す小勢はもう出さない（act bot 07:36 の1084秒の負け）
  if (F.step === 4 && F.paceEnjou) return;
  if ((F.k26WaveCheck || 0) > rt.t) return;
  F.k26WaveCheck = rt.t + 1;
  F.k26Done ??= {};
  const el = rt.t - F.stepT;
  for (let i = 0; i < W.length; i++) {
    const key = F.step + ':' + i;
    if (F.k26Done[key] || el < W[i]) continue;
    // 門を抜けるのが遅れた時、待ち続けた最初の波まで後から重ねない。
    if (F.step === 3.5 && el > 150) { F.k26Done[key] = true; continue; }
    // 11/18 クラウド 信貴山の持ち主：城内の段の後の波（175・220秒）は、本人が印から二十歩内にいる時だけ出す。道を外れた所へ出すと本人が南へ引かれ 1080秒の時間切れ（act bot 21:48）
    // 11/19 07:3x クラウド 信貴山の持ち主：門が破れた時に本人が門の東の内 (15,-82) にいると、10秒の波が門の脇に出て、本人が追ううちに門の外の東 (13〜36,-53〜-61) へ
    //   百五十秒引き出され、曲輪の段 335秒・この段の討ち取り0（act bot 07:24 806秒）。城内の段の波は、本人が門の内にいる時だけ出す（門の外なら入るまで待つ）
    if (F.step === 3.5 && rt.player.u.pos.z > GATE.z + 2) continue;
    // 11/19 クラウドせ：曲輪の段の始めの波（i<5）にも同じ縛り。本人が印から四十九歩離れた本丸の西の角 (-16,-140) へ小勢を追い、
    //   柵越しに次々出る小勢と九十秒打ち合えず段4が313秒・討ち取り0（act bot 12:58 816秒）。印から二十歩より離れていれば、戻るまで待つ
    if (F.step === 3.5 && i < 5 && F.castleGuidePoint && !F.castleGuideReturning && Math.hypot(rt.player.u.pos.x - F.castleGuidePoint.x, rt.player.u.pos.z - F.castleGuidePoint.z) > 20) continue;
    // 11/21 クラウド 信貴山の持ち主：城内の段の五つの波（10〜130秒）が全部門の内の口で出て、本人が門 (0,-66) で百五十秒斬り合い続け、
    //   段4が461秒・戦が839秒（4〜7分を越える。act bot 04:23）。三つ目からの波は、本人が門を二十歩より奥へ抜けてから、前の波から三十秒おいて出す（尾根道の行く手で斬り合う）
    // 門の通過が遅れて複数の波が待っていた時も、同時に重ねず道中で順に寄せる。
    if (F.step === 3.5 && rt.t - (F.k26InT ?? -1e9) < 30) continue;
    // 12/12 12時 クラウド 信貴山の持ち主（act bot 携帯 1206：城内の段 335秒、本人の二十五m 内に「本人を狙う松永の小勢」十八人＝前の段と前の波の残りに次の波が重なり、
    //   鉄砲と弓も受けて十三秒で命110→63、366秒で倒れた〔失〕）：本人の三十m 内に打ちかかる小勢がまだ六人以上いる間は、次の波を待たせる（?k1212kc=0 で前）
    if (K1212KC && F.step >= 3.5) {
      if (k26NearCount(rt) >= 6) continue;
    }
    if (F.step === 3.5 && i >= 2 && i < 5 && rt.player.u.pos.z > GATE.z - 20) continue;
    // 11/21 16:3x クラウド 信貴山の持ち主（K582 携帯の見なし・せっかち 16:24）：門を抜けるのが遅れた回は三つ目からの波が段の百二十秒より後に続けて出て、
    //   本人が門の内 (-2〜-20,-79〜-89) で九十秒小勢と斬り合い、城内の段が298秒・本丸の途中で十分の切り上げ。段が百五十秒を過ぎたら新しい波は出さない
    // 同じく本丸の段も七十五秒を過ぎたら新しい波を出さない（せっかち 16:24・16:29：北の曲輪から南口へ六十秒歩いた後、南口の三十〜四十歩で二つの波と
    //   六十〜九十秒斬り合い口へ寄れず切り上げ。百二十秒では間に合わなかった）
    if (F.step === 4 && el > 75) { F.k26Done[key] = true; continue; }
    if (F.step === 3.5 && i >= 5 && !(F.castleGuidePoint && !F.castleGuideReturning && Math.hypot(rt.player.u.pos.x - F.castleGuidePoint.x, rt.player.u.pos.z - F.castleGuidePoint.z) < 20)) continue;
    // 11/19 クラウドす（【難】本丸への往復）：本丸の段の波（25・70秒）が下の曲輪から戻る西の帯道 (-61,-150) に出て、本人が九十秒そこで斬り合い、
    //   南口へ着くのが段の始めから百五十秒後だった（act bot 13:49 732秒：489秒 (-34,-184)→610秒 (-47,-133)→640秒 (-29,-83)）。
    //   本丸の段の波は、本人が南口 (0,-90) の近くに来てから、二十秒おきに一つずつ出す（帯道の戻りは斬り合わずに歩く）
    //   四十歩の輪では本丸の西の帯 (-31,-118) が入り、そこで六十秒斬り合った（act bot 13:53）。南口の二十八歩内・館の中ほどより南だけにする
    if (F.step === 4 && (Math.hypot(rt.player.u.pos.x - TOP.x, rt.player.u.pos.z - TOP.z - TOP.r) > 28 || rt.player.u.pos.z < TOP.z + 10 || rt.t - (F.k26HonT || 0) < 20)) continue;
    // 11/21 クラウド 信貴山の持ち主（K582・戦の長さ）：本丸が味方の物（主 friend）になった後も南口の近くで波が出て、本人が追って南口から四十歩離れ、
    //   口を守る二十秒が始まらず本丸の段が239秒・戦724秒（act bot 10:34：575秒 主friend→635秒まで (-34,-106)・(-34,-83) で小勢を追う）。本丸を取った後は新しい波を出さない
    if (F.step === 4 && F.SZ?.byId.shu?.owner === ZONE_STATE.FRIEND) continue;
    const P = rt.player.u.pos, Wd = rt.world, gq = F.castleGuidePoint;
    // 11/19 クラウド 信貴山の持ち主（一時間）：城内と本丸の段では小勢が本人の後ろや脇に出て、本人が追ううちに門の方へ引き戻された（act bot 08:36 曲輪の口23歩→63歩・印の番号が17→8へ戻る・戦が640〜830秒）。
    //   印が道の先を指している時は、まず印の向き（本人の前）に出す。斬り合いが行き先の方へ進む。出せなければ今まで通り回りを探す
    let a = (F.k26WaveN = (F.k26WaveN || 0) + 1) * 2.1;
    if (F.step >= 3.5 && gq && !F.castleGuideReturning && !F.castleGuideBlocked && Math.hypot(gq.x - P.x, gq.z - P.z) > 3) a = Math.atan2(gq.z - P.z, gq.x - P.x);
    // 12/05 クラウド 信貴山の持ち主（K582 一戦の長さ）：尾根道・木戸脇・門の段（段1〜3）では波が回り順の向きに出て、本人が門の東 (24〜45,-54〜-59) へ小勢を追い、
    //   木戸脇の印から三十歩離れて段1 124秒・段2 100秒・二つで討ち取り1（act bot 携帯 0926 652秒）。段1・2も行き先（門前・木戸脇の印）の向きに出す
    //   門を打つ段（3）は門の正面へ寄せると木戸の弓と挟まれて倒れた（act bot 0931 209秒）ので、今まで通り
    else if (F.step === 1 || F.step === 2) {
      const o = F.step === 2 ? TOWER_POST : (F.gateGather || F.guidePoint);
      if (o && Math.hypot(o.x - P.x, o.z - P.z) > 6) a = Math.atan2(o.z - P.z, o.x - P.x);
    }
    let at = null;
    // 11/18 クラウド k365-26：木戸の前の段①（約百二十秒）は三回とも討ち取り0。門前の切岸で七歩の輪に出せる所が無かった。七・十・十三歩の三つの輪で探す
    // 12/05 kaito2 毎時（K712 kaito 11/26「兵が近くでループしてくるのはやめて」）：小勢は本人の七〜十三歩・画面の中に湧いていた（描かずの数え 60m 内 51人・一番近い 7m・同じ所に三度＝ループ）。
    //   まず二十二・三十・四十歩の輪で画面の外（カメラの視錐台の外か建物の陰）を探し、そこから本人へ歩かせる。近い輪（十三・十・七歩）も画面の外の所だけ。無ければこの秒は出さない（次の秒にまた探す）。?k712off で前の出し方
    const K712S = !/[?&]k712off\b/.test(globalThis.location?.search || ''), RR = K712S ? [22, 30, 40, 13, 10, 7] : [7, 10, 13];
    // 12/05 19:0x クラウド 信貴山の持ち主（K582・K306 段1〜3 の討ち取り0）：門の外の段では、輪で選んだ所が切岸の上下の段（本人と高さ四〜五m 違い）や
    //   門の西の柵の外 (-12,-54) で、小勢が本人を的にしたまま六十秒その場から寄れず、段1〜3 で討ち取り0のまま崩れて消えた（act bot 携帯 描かず 1847 の足跡）。
    //   門の外の段（0〜3.2）は、まず門の外の道（登城道・寺の側の道・櫓への道）の上で本人の十八〜四十歩・画面の外・高さ三m 内・塀を挟まない所を、行き先の向きに近い順に選ぶ
    if (F.step < 3.5) {
      let bs = 1e9; const hp = Wd.heightAt(P.x, P.z);
      for (const line of WALK_LINES) for (let i = 1; i < line.length; i++) {
        const A0 = line[i - 1], B0 = line[i], n = Math.max(1, Math.ceil(Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) / 3));
        for (let s = 0; s <= n; s++) {
          const x = A0[0] + (B0[0] - A0[0]) * s / n, z = A0[1] + (B0[1] - A0[1]) * s / n, d = Math.hypot(x - P.x, z - P.z);
          if (d < 18 || d > 40 || z < GATE.z + 2 || (x > -46 && x < -20 && z > -58 && z < -32)) continue;
          const da = Math.abs(Math.atan2(Math.sin(Math.atan2(z - P.z, x - P.x) - a), Math.cos(Math.atan2(z - P.z, x - P.x) - a))), sc = da * 10 + d * 0.2;
          if (sc >= bs) continue;
          const h = Wd.heightAt(x, z);
          if (Math.abs(h - hp) > 3 || Wd.walkable?.(x, z, h) === false || (K712S && inViewSpot(rt, x, z, 3)) || rt.army.wallBetween?.(P, 0, { x, y: h, z }, false)) continue;
          bs = sc; at = { x, z, far: true };
        }
      }
    }
    for (let k = 0; k < RR.length * 8 && !at; k++) {
      const rr = RR[Math.floor(k / 8)], ang = a + k * Math.PI / 4 + Math.floor(k / 8) * 0.39, x = P.x + Math.cos(ang) * rr, z = P.z + Math.sin(ang) * rr;
      if (K712S && inViewSpot(rt, x, z, 3)) continue;
      const h = Wd.heightAt(x, z);
      // 11/18 クラウド 一時間の持ち主：門の西の下の段 (-33,-44) は兵が出ても動けない窪み（味方の新手も置かない箱）。小勢も出さない（act bot 11/18 04:29・04:30 gate 190秒 行き先があるのに20秒動かない）
      if (x > -46 && x < -20 && z > -58 && z < -32) continue;
      // 11/18 クラウド 一時間の持ち主：北尾根の下の曲輪の西の柵の外（新手も置かない箱）にも出さない。小勢6人が (-51,-185) で柵に阻まれ一点に重なった（act bot 11/18 09:4x 366秒 interior ★★）
      if (x < -46 && z > -206 && z < -170) continue;
      // 11/19 クラウドせ：曲輪の段は、登る帯道（ROAD）から九歩の内にだけ出す。道を外れた本丸の西の切岸の上へ出すと、本人が追って道を外れる
      if (F.step === 3.5 && sgRoadDist(x, z) > 9) continue;
      if (Wd.walkable?.(x, z, h) && Math.abs(h - Wd.heightAt(P.x, P.z)) < (rr > 13 ? 5 : 3) && !rt.army.wallBetween?.(P, 0, { x, y: h, z }, false)) at = { x, z, far: rr > 13 };
    }
    // 城内の曲がり道では輪の候補が道から外れ、寄せ手が一度も出ないことがある。道上も探し、進行方向から歩いて来させる。
    if (!at && F.step === 3.5 && gq && !F.castleGuideReturning) {
      let best = Infinity; const hp = Wd.heightAt(P.x, P.z);
      for (let j = CLIMB_END + 1; j < ROAD.length - 1; j++) {
        const A = ROAD[j], B = ROAD[j + 1], n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 3));
        for (let s = 0; s <= n; s++) {
          const x = A[0] + (B[0] - A[0]) * s / n, z = A[1] + (B[1] - A[1]) * s / n;
          const d = Math.hypot(x - P.x, z - P.z);
          if (d < 18 || d > 40 || z > GATE.z + 2 || (x < -46 && z > -206 && z < -170)) continue;
          const da = Math.abs(Math.atan2(Math.sin(Math.atan2(z - P.z, x - P.x) - a), Math.cos(Math.atan2(z - P.z, x - P.x) - a)));
          if (da > Math.PI / 2) continue;
          const score = da * 10 + d * 0.2, h = Wd.heightAt(x, z);
          if (score >= best || Math.abs(h - hp) > 3 || Wd.walkable?.(x, z, h) === false || (K712S && inViewSpot(rt, x, z, 3)) || rt.army.wallBetween?.(P, 0, { x, y: h, z }, false)) continue;
          best = score; at = { x, z, far: true };
        }
      }
    }
    if (!at) continue;
    let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone) alive++;
    // 11/18 クラウド 夜50-07：生きている兵は222〜255人を行き来し、十六の波のうち六つが二百四十の縛りで出ていなかった（描かずの測り 60〜420秒）。
    //   縛りを越える時は、本人から七十歩より遠い名の無い敵の足軽（遠い新手から）を同じ数だけ静かに外し、その分の小勢を本人の脇へ出す（兵の総数は増やさない）
    if (alive > 240) {
      const Pm = rt.player.u.pos, need = alive - 240 + (F.step >= 4 ? 5 : 8), far = [];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.team !== 1 || u.name || u.isStruct || u.perch || u.type !== 'ashigaru' || !u.group || u.group.name === '本人を狙う松永の小勢') continue;
        const d = Math.hypot(u.pos.x - Pm.x, u.pos.z - Pm.z);
        if (d > 70) far.push([d + (u.group.name === '新手' ? 1000 : 0), u]);
      }
      if (far.length < need) continue;
      far.sort((x, y) => y[0] - x[0]);
      for (let j = 0; j < need; j++) { try { sgDrop(rt, far[j][1]); } catch (e) { /* 外せなければそのまま */ } }
    }
    // 出せる場所と兵数を確保できた時だけ、この波と間隔を記録する。
    F.k26Done[key] = true;
    if (F.step === 3.5) F.k26InT = rt.t;
    if (F.step === 4) F.k26HonT = rt.t;
    const g = enemyGroup(rt, { faction: 'matsunaga', name: '本人を狙う松永の小勢', anchor: at, facing: Math.atan2(P.x - at.x, P.z - at.z), formation: 'yari', order: 'attack', aggro: 20, seekRange: 30, width: 3, morale: 75, fleeDir: { x: 0, z: -1 }, dmgMult: 0.4 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: F.step >= 4 ? 4 : 7 }], MATSU));
    // 11/18 クラウド k365-26：描かずの測りで、波は本人の七歩先に出したはずが35〜40歩先に並んでいた（隊の出る所から行き先へ歩かせていた）。出した所にそのまま置く
    placeGroup(rt, g, at.x, at.z);
    // 12/05 18:5x クラウド 信貴山の持ち主（K582・K306 段1〜3 の討ち取り0）：act bot 携帯 描かず 1825 の3本とも段1〜3 で討ち取り0。下知の見張りで、
    //   小勢は placeGroup で構え（hold）に替わり、出た所（本人の二十二〜四十歩）で門前の味方に斬られて十七秒で二割を切り崩れていた。
    //   門の外の段（0〜3.2）だけ、打ちかかる下知へ戻し、本人でない兵の刃には六倍固くする（本人の刃はそのまま。army_combat の defMultNpc）
    // 12/05 20:0x クラウド 信貴山の持ち主（K582 城内の段 75〜270秒・討ち取り 0〜5）：城内の段（3.5）でも小勢は出た所で構えに替わり、本人が門と南口の間の切岸を
    //   九十秒追って討ち取り0の回が多かった（act bot 携帯 1937-2・1944-3）。城内の段も打ちかかる下知へ戻す（向こうから寄せて来て斬り合いが早く済む）
    if (F.step <= 3.5) { g.order = 'attack'; g.defMultNpc = 6; }
    g.focus = rt.player.u; g.k26 = true; g.k26Born = rt.t;
    if (at.far) for (const u of g.units) { u.target = rt.player.u; u.aiT = 0; }   // K712：画面の外から本人へ歩いて寄せる
    g.defMult = 4;   // 11/18 クラウド k365-26：味方の討ち取り100〜120・本人の突き10〜15で、小勢は味方に先に斬られていた。味方の刃（strike）だけ四分の一に。本人の太刀（army.damage）はそのまま   // 本人を追う小勢は本丸の守兵に数えない（11/18：数えると本丸で1080秒の時間切れ）
    if (!F.k26Said || rt.t - F.k26Said > 20) { F.k26Said = rt.t; rt.say('足軽', ['松永の小勢がこっちへ来るぞ！', '脇から斬り込んで来た！　お頭を狙うておる！', 'また松永の者じゃ！　槍を構えよ！'][F.k26WaveN % 3], 2.6); }
  }
}
function sgRoadDist(x, z) {
  let best = 1e9;
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1], b = ROAD[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
}
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  if (!P?.alive) return;
  const weak = P.hp < P.maxHp * 0.4;
  // 12/12 18時（act bot 1703 の334秒・城内の段）：斜面の備の攻めの組が三つ同時に本人へ寄り、退き続けて倒れた。
  //   本人を狙う歩きの組（櫓の射手は除く）は同時に二つまで。三つ目からは味方の兵と斬り合わせる。?k1212hp=0 で前
  const capOn = !/[?&]k1212hp=0(&|$)/.test(globalThis.location?.search || '');
  let hunters = 0;
  if (capOn) for (const g of rt.army.groups) if (g.team === 1 && g.count && g.focus === P && !g.units.some((u) => u.perch)) hunters++;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.noHunt) continue;
    // 討たれた相手への指定を残すと、近くの本人へ狙い直す所まで進めない。
    if (g.focus && (!g.focus.alive || g.focus.team === g.team || (!g.focus.isStruct && !siegeFighter(g.focus)))) g.focus = null;
    const mine = g.focus === P;
    if (g.focus && !mine) continue;
    // 櫓の射手は持ち場を守る命令のまま狙う。既に戦っている相手からは奪わない。
    const perch = g.units.some((u) => siegeFighter(u) && u.perch && !u.sidearm && (u.type === 'bow' || u.type === 'gun'));
    if (g.routed || g.retreatOnly || g.noAI || g.ambush || weak || g.fire === false ||
        (g.order !== 'attack' && !(perch && g.order === 'hold')) || g.isPlayerSquad) { if (mine) g.focus = null; continue; }
    if (perch && !mine && g.units.some((u) => siegeFighter(u) && u.target && siegeFighter(u.target) && u.target.team !== g.team)) continue;
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (!mine && d < 30) {
      if (capOn && !perch && hunters >= 2) continue;
      if (!perch) hunters++;
      g.focus = P;
      for (const u of g.units) if (siegeFighter(u)) u.aiT = 0;
    }
    else if (mine && d > 45) g.focus = null;
  }
}
// 11/6 fixc1429（critic60「門の前で命が一度も減らない・守り手も矢弾も見えない」・十3・二3）：門の内の弓は塀越しに射上げる。
//   木戸に寄る間（本人が門から三十二歩内・木戸が立つ間）は、四〜六秒ごとに寄せ手の固まり（本人の周り）へ一斉射ちを落とす（共通の矢の雨。
//   一人一本・当たりも共通のまま）。塀の内の鉄砲も本人を狙い直す。
function gateVolley(rt, dt) {
  const F = rt.flags, P = rt.player.u;
  if ((F._volleyT = (F._volleyT || 0) - dt) > 0) return;
  F._volleyT = 4 + Math.random() * 2;
  if (!P?.alive || F.ending || rt.over || !(F.step >= 1 && F.step < 3.5) || !F.gate?.alive || !F.arch || gone(F.arch)) return;
  const d = Math.hypot(P.pos.x - GATE.x, P.pos.z - GATE.z);
  if (d > 32 || P.hp < P.maxHp * 0.3) return;
  if (F.arch.fire === false) return;
  // 倒れた守兵・退く備から矢を出さない。共通の斉射へも戦える射手だけを渡す。
  const volley = F.sgVolleyGroup || (F.sgVolleyGroup = { units: [] });
  const live = volley.units;
  live.length = 0;
  for (const u of F.arch.units) if (siegeFighter(u)) live.push(u);
  const bow = live.find((u) => u.type === 'bow');
  if (bow) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 1.5, x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
    rainVolley(rt.army, volley, bow, { x, y: rt.world.heightAt(x, z), z }, Math.hypot(x - bow.pos.x, z - bow.pos.z));
    // 被害は実際に飛ぶ矢の当たりだけ。固定の時刻で別に命を減らすと、到着前や斉射できない時にも傷を負う。
  }
  for (const u of live) if (u.type === 'gun' && Math.random() < .3) { u.target = P; u.aiT = 2.5; }
}
let sgDem = null;
// 標高が届いたら、寺から里へ下る民の道も同じ地形で整え直す。
useTerrain('dem_shigisan', (data) => { sgDem = data; ROAD_SEGMENTS = null; ROOM_LEVELS = null; GATE_LEVELS = null; PEOPLE_LEVELS = null; });
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

// 本の足軽写真：黒漆の貸し胴・赤茶の陣笠・藍の着物。既存の形と材質を共用する。
const LOAN_LOOK = { armor: 0x302824, hatColor: 0x63372e, cloth: 0x253740, doStyle: 'okegawa', kasaDrape: true };
const ODA = { ...LOAN_LOOK, flag: 'oda' };
const TSUTSUI = { ...LOAN_LOOK, flag: 'umebachi', hachi: 0xd6cfbe };   // 筒井の手：梅鉢の旗（筒井家の紋。11/5 共通の係）・夜攻めの合印の白い鉢巻（11/5：緑をやめた。四3）。背旗は通常の寸法。
const MATSU = { ...LOAN_LOOK, flag: 'todo' };            // 松永の蔦（藤堂蔦の紋で代える）
// 陣幕は南にしか口がない。登城道・遊び手・組の出発地点を囲わぬよう、道の東へ置く。
const TSUTSUI_CAMP = { x: 26, z: 104 };
// 門内で西の櫓の足元を斜めに横切らず、奥まで抜けてから西へ折れる。
const ROAD = SITE_ROAD.flatMap((p) => p[0] === GATE.x && p[1] === GATE.z ? [p, [GATE.x, GATE.z - 12]] : [p[0] === -36 && p[1] >= -132 ? [-48, p[1]] : p]);
// 門脇の守りは柵の外から。空堀を横切らず、土橋から持ち場へ寄る。
// 櫓の脚元へ潜らず、門と櫓の間の土橋から打ち手を守る。
const TOWER_POST = { x: GATE.x + 8, z: GATE.z + 6 };
const SG_TS = { world: null, bs: [] };   // 身の回りの置き物で切岸を外すための今の世界
const TOWER_APPROACH = [[GATE.x, GATE.z + 6], [TOWER_POST.x, TOWER_POST.z]];
const CLIMB_END = ROAD.findIndex((q) => q[1] === GATE.z) - 1;
// 長い登りは出陣前に済ませ、門前へ続く最後の折り返しから始める。
// 尾根の戦いの後も、敵のいない九十九折りを何分も歩かせない。
const OPEN_I = CLIMB_END - 1;
const OPEN_PT = ROAD[OPEN_I];
// 最初の敵は同じ折り返しの十八歩先。谷の斜面から先手を待たせない（10/30：十二歩では斬り合いが画面の下に切れた）。
const OPEN_NEXT = ROAD[OPEN_I + 1];
const AMBUSH_T = 18 / Math.hypot(OPEN_NEXT[0] - OPEN_PT[0], OPEN_NEXT[1] - OPEN_PT[1]);
const AMBUSH_PT = [OPEN_PT[0] + (OPEN_NEXT[0] - OPEN_PT[0]) * AMBUSH_T, OPEN_PT[1] + (OPEN_NEXT[1] - OPEN_PT[1]) * AMBUSH_T];
const AMBUSH_APPROACH = [OPEN_NEXT, AMBUSH_PT];
const INNER_HALF = 3.2; // 城内は細い土道。切岸から離れた西の帯道を通る。
const ROAD_HALF = 6; // 馬が向きを変え、二列の兵とすれ違える平らな幅。

// 山上の城下町を作らず、既存の麓の里と朝護孫子寺に民を置く。
// 城と寺の関係は奈良県の城跡解説を参照。里・民・避難路の細かな位置は推定。
// https://www.pref.nara.lg.jp/ikasu-nara/naranoshiro/shigisanjo/index.html
// 山門から南へ下り、羽柴の囲みの南を回って細川の後備えの東へ出る。
// 麓では家並み・田を横切らず、東端の畦から南の里外れへ退く。
const PEOPLE_ROADS = [
  // 山門の外から整地し、寺の平場と下り道の間に急な山肌を残さない。
  [[46, 14], [46, 30], [46, 46], [70, 60], [104, 54], [132, 100], [136, 150], [136, 186], [136, 200], [136, 210], [136, 220], [136, 230], [136, 240], [136, 250], [136, 260], [136, 270]],
  [[104, 154], [120, 154], [136, 150]],
  // 待つ場所は東の道脇へ。枝道の末尾を既存の道に合わせ、高さも合流点から整える。
  // 再避難の畦も同じ十歩ごとの高さを受け取り、並ぶ道の境に段差を作らない。
  ...[200, 210, 220, 230, 240, 250, 260, 270].map((z) => [[144, z], [136, z]]),
  // 待ち場所を南へつなぎ、再避難で兵のいる本道へ戻らず里外れへ下れるようにする。
  // 田の東側の推定の畦道。終わりは既存の道へ合流させる。
  [[144, 200], [144, 210], [144, 220], [144, 230], [144, 240], [144, 250], [144, 260], [144, 270], [136, 270]],
  // 再避難の組も南への畦を塞がず、その東の道脇で待つ。合流点から高さを合わせる。
  ...[240, 250, 260, 270].map((z) => [[152, z], [144, z]]),
  // 再避難先にも南への抜け道を残す。西から兵や火が来ても、元の畦へ戻らず離れられる。
  // 既存の待ち場所を順に結び、最後の組からも六十歩先まで里外れの道を延ばす。
  // 各線の末尾は整地済みの合流点。家並みと田の東を通る推定の道で、史実の道筋とはしない。
  [[152, 240], [152, 250], [152, 260], [152, 270]],
  [[152, 330], [152, 310], [152, 290], [152, 270]],
  // 南への抜け道を待ち場所で塞がない。再避難の家族は、さらに東の枝道へ収める。
  // 合流点を末尾に置き、抜け道と同じ高さから整える。細かな位置は推定。
  ...[240, 250, 260, 270].map((z) => [[160, z], [152, z]]),
];
// 再避難も境内・参道・畦道の内側を使い、田や道の外の山腹へ逃がさない。
// 里外れの待ち場所より南にも道を残す。道の幅は描画と同じ半幅五歩。
function peopleGroundAllowed(x, z) {
  if (Math.abs(x - TEMPLE.x) < TEMPLE.r && Math.abs(z - TEMPLE.z) < TEMPLE.r) return true;
  for (const pts of PEOPLE_ROADS) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= 5) return true;
  }
  return false;
}
// 道脇の避難先にも、元の山肌へ戻す幅を残す。東端を途中で切ると民のすぐ脇に段差ができる。
const PEOPLE_GROUND_MARGIN = 9;
const PEOPLE_GROUND_BOUNDS = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
for (const pts of PEOPLE_ROADS) for (const [x, z] of pts) {
  PEOPLE_GROUND_BOUNDS.minX = Math.min(PEOPLE_GROUND_BOUNDS.minX, x - PEOPLE_GROUND_MARGIN);
  PEOPLE_GROUND_BOUNDS.maxX = Math.max(PEOPLE_GROUND_BOUNDS.maxX, x + PEOPLE_GROUND_MARGIN);
  PEOPLE_GROUND_BOUNDS.minZ = Math.min(PEOPLE_GROUND_BOUNDS.minZ, z - PEOPLE_GROUND_MARGIN);
  PEOPLE_GROUND_BOUNDS.maxZ = Math.max(PEOPLE_GROUND_BOUNDS.maxZ, z + PEOPLE_GROUND_MARGIN);
}
const peopleRoute = (pts) => pts.map(([x, z]) => ({ x, z }));
// 後続が通る畦の中央で立ち止まらず、十歩ずつ離れた道脇へ退く。
// 組の最後尾も中央から二歩以上離れる長さを取り、親子の待つ間隔を保つ。
const peopleEscape = (pts, endZ) => peopleRoute([...pts.filter((p) => p[1] < endZ), [136, endZ], [144, endZ]]);
// 避難先に兵や火が迫ったら東の畦を南へ進み、さらに東の枝道で待つ。
// 南への抜け道（東百五十二歩）を渡り切り、その先に八歩の待ち場所を取る。
// 五人組の最後尾も抜け道の中央から二歩以上離し、後続の避難を塞がない。
// 畦の細かな位置は推定。危険・柵・勾配の確認は共通の逃走処理に任せる。
const peopleOnward = (z) => peopleRoute([[144, z], [144, z + 40], [152, z + 40], [160, z + 40]]);
const PEOPLE_BANDS = [
  // 堂の西側から山門の開口へ。北・南・東の木柵を横切らない。
  // 狭い山門では曲がり角まで進む。四歩手前で次の角を目指すと南の柵へ向かってしまう。
  // 境内で堂の外にいる組も見物として扱い、里と同じく兵四十歩・火二十二歩の外で待つ。
  // 堂内扱いでは初めの安全確認が省かれ、近い兵や火の脇に出たり、逃げ始めが遅れたりする。
  { x: TEMPLE.x - 6, z: TEMPLE.z, mode: 'watch', routeEnd: 'wait', routeReach: 0.7, kinds: ['monk', 'monk', 'woman', 'child'],
    route: peopleEscape([[49, 14], ...PEOPLE_ROADS[0]], 230), onwardRoute: peopleOnward(230) },
  // 寺の参道と里の外れで遠巻きに見る人。軍の本陣や城の番所には足さない。
  // 見物場所も最初の道の点に含める。次の遠い角までの直線を出発条件にせず、
  // 参道の端にいる親子もまず道の中央へ寄ってから下る。安全な待ち場所の探索もここから始める。
  { x: 104, z: 54, routeEnd: 'wait', routeReach: 0.7, kinds: ['monk', 'merchant', 'farmer', 'woman', 'child'],
    route: peopleEscape(PEOPLE_ROADS[0].slice(4), 220), onwardRoute: peopleOnward(220) },
  // 里でも角の直前まで進んでから曲がる。四歩手前で次へ移ると畦道の合流点を飛ばす。
  // 里の枝道も出発点から渡す。本道は合流点の次からつなぎ、同じ角を二度渡さない。
  { x: 104, z: 154, routeEnd: 'wait', routeReach: 0.7, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'],
    route: peopleEscape([...PEOPLE_ROADS[1], ...PEOPLE_ROADS[0].slice(7)], 210), onwardRoute: peopleOnward(210) },
  // 里外れの組も出発点と終点を渡す。一点だけでは共通の間隔計算が働かず、親子や商人が重なる。
  { x: 136, z: 186, routeEnd: 'wait', routeReach: 0.7, kinds: ['townsman', 'merchant', 'woman', 'child'],
    route: peopleEscape(PEOPLE_ROADS[0].slice(7), 200), onwardRoute: peopleOnward(200) },
];
// 終点は地形の端ではなく里外れ。姿を消さず待ち、兵や火が迫れば共通の仕組みで再び逃げる。

// 実際の先手から合成の合図を出す。任務の文から推測する共通合図との二重打ちを防ぐ。
function siegeSignal(rt, kind) {
  if (kind === 'kakari' || kind === 'nobiki') (rt.cueAt || (rt.cueAt = {}))[kind] = rt.t;
  rt.army.playFar('sig_' + kind, rt.flags.tsuU.pos, 0.9);
}

// 門脇の守りは同じ地面で、歩いて届く時だけ。櫓の床や切岸の下は持ち場にしない。
// 印の到着と二秒の守りに同じ判定を使い、範囲の食い違いを防ぐ。
function towerPostReached(rt) {
  const p = rt.player.u.pos;
  return !rt.player.u.naka && Math.hypot(p.x - TOWER_POST.x, p.z - TOWER_POST.z) < 4.6
    && Math.abs(p.y - rt.world.heightAt(TOWER_POST.x, TOWER_POST.z)) < 1
    && guideClear(rt, p, TOWER_POST);
}

// 本人の道案内は、実際の一歩と同じ段差・下り・床を調べる。
// 道の印だけで急な段を通せると判断せず、横が急でも縦に歩ける坂は通す。
function guideClear(rt, from, to) {
  const W = rt.world, lim = W.def.moveLim || 176;
  if (Math.abs(to.x) > lim || Math.abs(to.z) > lim || rt.army.wallBetween(from, -1, to)) return false;
  const dx = to.x - from.x, dz = to.z - from.z;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4));
  let x = from.x, z = from.z, y = groundAt(W, x, z, from.y ?? rt.player.u.pos.y);
  for (let i = 1; i <= n; i++) {
    const nx = from.x + dx * i / n, nz = from.z + dz * i / n;
    const h = groundAt(W, nx, nz, y);
    if (h - y > 0.91 || y - h > W.def.maxWalkDrop || !rt.player.canStep(x, z, nx, nz, y)) return false;
    x = nx; z = nz; y = h;
  }
  return true;
}

// 櫓の脚や柵の端を挟んだ印へ直進させず、両側から歩いて届く近い曲がり角を示す。
// 道の順番は変えない。近い障害だけを調べ、入れ物と見つけた角を使い回す。
function guideAround(rt, p, goal) {
  const q = rt.flags.castleGuideBend, W = rt.world;
  q.goal.x = goal.x; q.goal.z = goal.z; q.goal.y = W.heightAt(goal.x, goal.z);
  // 11/21 K564：本人から印までを四十cm刻みで毎コマ確かめていた（城内の段で一コマの一〜二ms）。
  //   本人が三十cm内・印が同じ・〇・二秒内なら前の答えを使う（印の出し方の遅れは〇・二秒まで）
  const gc = q.clearMemo || (q.clearMemo = { t: -9, px: 0, pz: 0, gx: 0, gz: 0, ok: false });
  if (!(rt.t - gc.t < 0.2 && rt.t >= gc.t && Math.abs(p.x - gc.px) < 0.3 && Math.abs(p.z - gc.pz) < 0.3 && gc.gx === goal.x && gc.gz === goal.z)) {
    gc.t = rt.t; gc.px = p.x; gc.pz = p.z; gc.gx = goal.x; gc.gz = goal.z; gc.ok = guideClear(rt, p, q.goal);
  }
  if (gc.ok) { q.active = false; return false; }
  // 二つの角で壁を回る時は、最初の角に着いたら再探索を待たず、歩ける保存済みの次の角へ渡す。
  // 探索の二秒待ちで案内を消したり、着いた角を選び直して足元を指し続けない。
  if (q.active && q.twoTurns && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 1
      && Math.hypot(p.x - q.point.x, p.z - q.point.z) <= 0.8
      && guideClear(rt, p, q.turn) && guideClear(rt, q.turn, q.goal)) {
    q.point.x = q.turn.x; q.point.y = q.turn.y; q.point.z = q.turn.z;
    q.twoTurns = false;
  }
  // 11/18 クラウド 信貴山の持ち主：回り道の印 (-34,-129) が本人の足元のまま、本人が六百五十秒立ち尽くして曲輪の段で時間切れ（act bot 20:4x 1080秒 interior）。
  //   回り道の角の一歩半内に三秒いても先が開けない時は、二つ目の角へ渡すか、その角を捨てて今の所から探し直す
  // 11/29 クラウド 信貴山の持ち主：本丸の段で本人が門の長屋の角の印 (-16,-68) の二歩手前 (-16,-70) に千秒立ち、1580秒の時間切れ（act bot 0351-2）。
  //   印は二歩（guideNear 2）で「着いた」と見えるのに、ここは一歩半でないと数えなかった。印と同じ二歩に半歩足した二歩半で数える
  if (q.active && Math.hypot(p.x - q.point.x, p.z - q.point.z) <= 2.5) {
    if (q.nearT == null) q.nearT = rt.t;
    else if (rt.t - q.nearT > 3) {
      q.nearT = null;
      if (q.twoTurns) { q.point.x = q.turn.x; q.point.y = q.turn.y; q.point.z = q.turn.z; q.twoTurns = false; }
      else { q.active = false; q.next = 0; q.skipX = q.point.x; q.skipZ = q.point.z; }
    }
  } else q.nearT = null;
  // 12/28 クラウド 信貴山の持ち主（act bot 携帯 描かず 2353-2：本人が館の柵の回り道の印 (5,-89) の五m 手前 (10,-88) で三百秒動かず、段が時間を食った）。
  //   印までの線は guideClear で通るのに、当たり（柵の杭・置き物）で足が止まり、二歩半に入らないので上の「三秒で捨てる」が効かなかった。
  //   印へ向かう間に六秒で六十cm も進まなければ、その角を捨てて今の所から探し直す（上の二歩半と同じ捨て方・?k1228gs=0 で前）
  if (K1228GS && q.active) {
    const pg = q.prog || (q.prog = { t: rt.t, x: p.x, z: p.z, px: NaN, pz: NaN });
    if (pg.px !== q.point.x || pg.pz !== q.point.z || Math.hypot(p.x - pg.x, p.z - pg.z) > 0.6 || rt.t < pg.t) {
      pg.t = rt.t; pg.x = p.x; pg.z = p.z; pg.px = q.point.x; pg.pz = q.point.z;
    } else if (rt.t - pg.t > 6 && Math.hypot(p.x - q.point.x, p.z - q.point.z) > 2.5
        && !rt.army.units.some((o) => o.alive && o.team !== rt.player.u.team && !o.fleeing && !o.civ && !o.isStruct && Math.abs(o.pos.x - p.x) < 8 && Math.abs(o.pos.z - p.z) < 8)) {   // 斬り合いで立ち止まっている時は捨てない
      pg.t = rt.t; q.gsN = (q.gsN || 0) + 1;   // 捨てた数（確かめの記録の口）
      if (q.twoTurns) { q.point.x = q.turn.x; q.point.y = q.turn.y; q.point.z = q.turn.z; q.twoTurns = false; }
      else { q.active = false; q.next = 0; q.skipX = q.point.x; q.skipZ = q.point.z; }
    }
  }
  // 曲がり角の一歩手前でも、壁の向こうへ直進できるまでは同じ角を保つ。
  if (q.active && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 1
      && guideClear(rt, p, q.point)
      && (q.twoTurns ? guideClear(rt, q.point, q.turn) && guideClear(rt, q.turn, q.goal) : guideClear(rt, q.point, q.goal))) {
    goal.x = q.point.x; goal.z = q.point.z; return true;
  }
  q.active = false;
  if (rt.t < q.next || Math.hypot(p.x - goal.x, p.z - goal.z) > 40) return false;
  q.next = rt.t + 2;
  q.twoTurns = false;
  const heading = Math.atan2(goal.x - p.x, goal.z - p.z), probe = q.probe;
  let best = Infinity;
  // 八歩幅の番所の壁際でも角へ回れるよう、十歩まで。二秒ごとの探索に限る。
  for (let r = 2; r <= 10; r += 2) for (let i = 0; i < 8; i++) {
    const a = heading + i * Math.PI / 4;
    probe.x = p.x + Math.sin(a) * r; probe.z = p.z + Math.cos(a) * r;
    const cost = r + Math.hypot(probe.x - goal.x, probe.z - goal.z);
    if (cost >= best) continue;
    probe.y = W.heightAt(probe.x, probe.z);
    if (!guideClear(rt, p, probe) || !guideClear(rt, probe, q.goal)) continue;
    best = cost; q.point.x = probe.x; q.point.y = probe.y; q.point.z = probe.z; q.active = true;
  }
  // 壁の反対側へは二つの角が要る。一つの角から印が見えなくても、壁際で案内を失わない。
  // 建物ごとの四隅だけを使い、隣り合う角の二通りを調べる。探索も二秒に一度だけ。
  if (!q.active) for (const corners of q.corners) {
    for (const c of corners) {
      c.near = Math.hypot(p.x - c.x, p.z - c.z) <= 12;
      c.from = c.near && Math.hypot(p.x - c.x, p.z - c.z) > 1.5 && !(q.skipX != null && Math.hypot(c.x - q.skipX, c.z - q.skipZ) < 1) && guideClear(rt, p, c);
      c.to = Math.hypot(goal.x - c.x, goal.z - c.z) <= 16 && guideClear(rt, c, q.goal);
    }
    for (let i = 0; i < 4; i++) for (const offset of [1, 3]) {
      const a = corners[i], b = corners[(i + offset) % 4];
      if (!a.from || !b.to) continue;
      const cost = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(a.x - b.x, a.z - b.z)
        + Math.hypot(b.x - goal.x, b.z - goal.z);
      if (cost >= best || !guideClear(rt, a, b)) continue;
      best = cost; q.point.x = a.x; q.point.y = a.y; q.point.z = a.z;
      q.turn.x = b.x; q.turn.y = b.y; q.turn.z = b.z;
      q.active = q.twoTurns = true;
    }
  }
  if (!q.active) return false;
  q.gx = goal.x; q.gz = goal.z;
  goal.x = q.point.x; goal.z = q.point.z;
  return true;
}

// 番所へ押し込まれた時は、外壁越しの道でなく戸口を順に通る。
// 戸口の内側にそろえてから踏み段の外へ。建物を出切るまで同じ出口を保つ。
// 1/02 iMac JPjoy 七十一本目（競4-2b・紙 docs/specs/k0102_shigi_deban.md）：下の曲輪の松永勢（書いた十二人）と久秀の旗本（八人）は開戦の上限 150 で一人も立たず、
//   本丸の南口の守り（九人）・控え（五人）は二人だけで、門を破って入った城内が空いていた。書いた人数に足りない分を曲輪の奥の見えない所へ足す。
//   本丸の三組は麓の段へ入る時から（登り・木戸の段からでは、斜面の備が席を使い切り、本人も三十〜六十m まで来ていて足せない回があった）、
//   遠い下の曲輪は門が破れた時から、席が空くまで数秒おきに試す。討たれた分は戻さない（debanAto）。?k0102db=0 で前
function shiroDeban(rt, key, groups, times) {
  const B = rt.flags.shiroBan ||= {};
  if (B[key]) return;
  B[key] = true;
  groups.forEach((g, i) => {
    if (!g?._banList) return;
    g.noSleepFar = true;   // 足した兵を、ほかの組の席のために眠らせない
    const done = () => { for (const u of g.units) u.cdBase = Math.max(u.cdBase || 0, u.type === 'gun' || u.type === 'bow' ? 4.5 : 2.4); };   // 打ちの間は開戦から居る兵と同じ
    debanAto(rt, g, g._banList, { x: 0, z: -1 }, { gap: 5 + i, times, now: i === 0, done });
  });
}
function castleExitGuide(rt, goal) {
  const F = rt.flags, u = rt.player.u, p = u.pos, exit = F.castleExit;
  // 外の印へ戻した時、室内の階の高さを持ち越さない。
  goal.y = undefined;
  // 12/12 09時 クラウド 信貴山の持ち主（act bot 携帯 0854-2：段4の199〜1380秒、本人が門の内の建物 (16,-87) で印「戸口から外へ」が足元に立ったまま
  //   千秒一歩も動かず時間切れ〔失〕）。戸口の印の上で六秒動かなければ、その印は踏んだとして次へ（戸口の内→外→道の案内）。同じ床に戻って印を探し直さない（?k1212bt=0 で前）
  if (K1212BT && exit.skipNaka != null && u.naka !== exit.skipNaka) exit.skipNaka = null;
  if (!exit.room && u.naka != null && !(K1212BT && exit.skipNaka === u.naka)) {
    if (F.C.seat.naka.id + 1 === u.naka) exit.room = F.C.seat.naka;
    else for (const room of F.rooms) if (room.naka.id + 1 === u.naka) {
      exit.room = room.naka; break;
    }
    if (exit.room) {
      exit.through = false;
      // 入った時だけ用意し、上階からも実際の階段と間取りを通って戸口へ戻す。
      exit.guide = nakaGuide(exit.room, exit.room.doorIn);
    }
  }
  const I = exit.room;
  if (!I) return false;
  const dx = p.x - I.x, dz = p.z - I.z;
  const lx = dx * I.c - dz * I.s, lz = (dx * I.s + dz * I.c) * I.door.side;
  // 出口の点を踏み越しても、戸口から地面へ出ていれば道案内へ戻す。
  // 壁の横や上階から外へ出た場合は、出口を通過した扱いにしない。
  const outsideDoor = exit.through && u.naka == null && lz > I.levels[0].d / 2
    && Math.abs(lx - I.door.lx) < I.door.w / 2 + 0.6
    && Math.abs(p.y - rt.world.heightAt(p.x, p.z)) < 0.8;
  if (outsideDoor || Math.hypot(p.x - I.doorOut.x, p.z - I.doorOut.z) < 0.65 && Math.abs(p.y - I.doorOut.y) < 0.8) {
    exit.room = null; return false;
  }
  if (!exit.through && Math.hypot(p.x - I.doorIn.x, p.z - I.doorIn.z) < 0.55 && Math.abs(p.y - I.doorIn.y) < 0.8) exit.through = true;
  if (exit.through) {
    goal.x = I.doorOut.x; goal.z = I.doorOut.z; goal.y = I.doorOut.y;
  } else {
    const q = exit.guide();
    if (!q) { exit.room = null; return false; }
    goal.x = q.x; goal.z = q.z; goal.y = q.y;
  }
  if (K1212BT) {
    const st = exit.stall;
    if (!st || Math.hypot(p.x - st.x, p.z - st.z) > 0.5) exit.stall = { x: p.x, z: p.z, t: rt.t };
    else if (rt.t - st.t >= 6 && Math.hypot(p.x - goal.x, p.z - goal.z) < 1.2) {
      exit.stall = null;
      if (!exit.through) exit.through = true;
      else { exit.room = null; exit.skipNaka = u.naka; return false; }
    }
  }
  // 12/26 02時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0231-3＝1380秒〔失〕：火の回った本丸の段 314→1380秒、本人は戸口の印 (-21,-67) の
  //   三m 手前 (-20,-70)・高さ113 で、十一m 下の逃げる侍へ向いて突きの足踏み（二〜六m の揺れ）を千秒続け、上の六秒の留まり（〇・五m・印の一・二m 内）に掛からず出られなかった）：
  //   「戸口から外へ」の案内の間、二十五秒のあいだ三m の内に留まり、三m 内に同じ高さの敵がいなければ、戸口の外の点へ数秒かけて運ぶ（sgGlide・?k1226ng=0 で前）
  if (K1226NG && u.alive && !u.climb && !u.perch) {
    const sq = exit.stuck;
    if (!sq || Math.hypot(p.x - sq.x, p.z - sq.z) > 3) exit.stuck = { x: p.x, z: p.z, t: rt.t };
    else if (rt.t - sq.t >= 25) {
      let foe = false;
      for (const e of rt.army.units) {
        if (e.team === u.team || !e.alive || e.gone || e.isStruct || e.fleeing || e.downed) continue;
        if (Math.abs(e.pos.y - p.y) < 1.5 && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 3) { foe = true; break; }
      }
      exit.stuck = null;
      const o = I.doorOut, oh = rt.world.heightAt(o.x, o.z);
      if (!foe && rt.world.walkable(o.x, o.z, oh)) {
        const ox = o.x, oz = o.z;
        sgGlide(rt, ox, oz, () => { p.x = ox; p.z = oz; p.y = oh; u.mesh?.position.copy(p); });
        exit.room = null; exit.skipNaka = null;
        if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:戸口で留まった本人を外へ(${ox | 0},${oz | 0})`);
        return false;
      }
    }
  }
  F.castleGuideArrived = false;
  return true;
}

// 退く先の支配と、そこまでの道を読む。調べる点は準備時の入れ物を使い回す。
function withdrawalOpen(rt, w) {
  if (rt.flags.SZ?.byId[w.to]?.owner === ZONE_STATE.FRIEND || !w.path.length) return false;
  const c = w.g.center(), a = w.probeA, b = w.probeB;
  let start = 0, best = Infinity;
  for (let i = 0; i < w.path.length; i++) {
    const p = w.path[i], d = Math.hypot(c.x - p[0], c.z - p[1]);
    if (d < best) { best = d; start = i; }
  }
  a.x = c.x; a.z = c.z; a.y = rt.world.heightAt(a.x, a.z);
  for (let i = start; i < w.path.length; i++) {
    const p = w.path[i], dx = p[0] - a.x, dz = p[1] - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 3));
    const ax = a.x, az = a.z;
    for (let k = 1; k <= n; k++) {
      b.x = ax + dx * k / n; b.z = az + dz * k / n; b.y = rt.world.heightAt(b.x, b.z);
      if (!rt.world.walkable(b.x, b.z) || rt.army.wallBetween(a, -1, b)) return false;
      for (const u of rt.army.units) if (u.alive && !u.isStruct && u.team !== w.g.team && !u.fleeing && !u.woundOut && !u.gone && Math.hypot(u.pos.x - b.x, u.pos.z - b.z) < 3 && Math.abs(u.pos.y - b.y) < 3) return false;
      a.x = b.x; a.y = b.y; a.z = b.z;
    }
  }
  w.start = start;
  return true;
}

// 麓から雄嶽まで約300m。道は分岐を含め最大勾配0.58の切り通しでつなぐ。
const LIFT = { x: 0, z: -242, tx: 0, tz: -60, w: 40, R: 150, rise: 250 };
function base(x, z) {
  let h = 0.5 * Math.sin(x * 0.04 + 0.3) * Math.cos(z * 0.03) + 0.35 * Math.sin(z * 0.07 + x * 0.03);
  // 信貴山（北が高い）。kaito 10/3：比高約300m に近づける持ち上げ
  h += yamaLift(x, z, LIFT);
  h += 46 * gauss(x, z, 0, -110, 4200) + 10 * gauss(x, z, -60, -80, 2000) + 12 * gauss(x, z, 70, -120, 2400);
  // 南の雌嶽は雄嶽より低い山腹を持つ。峰を足しても道の勾配上限は共通の整地で保つ。
  h = Math.max(h, (LIFT.rise + 46 + 3 - 37) * gauss(x, z, MEDAKE.x, MEDAKE.z, 3600));
  // 生駒の山並み
  h += 30 * gauss(x, z, -200, -140, 10000);
  return h;
}
// 曲輪の段・土塁・切岸を、柵と同じ縄張りから読む。
// この攻め口だけ、門の先の柵の口も二列で抜けられる幅にする。
const ATTACK_PLAN = { ...SHIGISAN_PLAN,
  exactGapEdges: true, // 道と柵の実際の交点を使い、重なる口の間へ逆向きの板塀を残さない。
  continuousEdges: true, // 土の段は内外を同じ高さでつなぎ、縁に七歩の裂け目を作らない。
  terrainBanks: true, // 土塁は歩く地面に含める。別格子の薄い土の帯を重ね、切岸から浮かせない。
  sakamogiMaxRise: 1.1, // 逆茂木は緩い足場だけ。切岸をまたぐ長い伐り木にしない。
  lordSeat: { ...SHIGISAN_PLAN.lordSeat, floors: 2, b: 8, name: '山頂の天主' },
  paths: SHIGISAN_PLAN.paths.map((p) => p.id === 'ote' ? { ...p, pts: ROAD } : p),
  kuruwa: SHIGISAN_PLAN.kuruwa.map((k) => ({ ...k, ...(k.gapW ? { gapW: 9 } : {}) })),
  koguchi: SHIGISAN_PLAN.koguchi.map((g) => ({ ...g, w: g.id === 'gate' ? 11.4 : 7.4 })),
};
const TERRAIN_EDGE = 20; // 曲輪の床は保ち、外の山肌へ二十歩でつなぐ。切岸の長い壁状の面を和らげる。
let TERRAIN = heightOf(ATTACK_PLAN, base, TERRAIN_EDGE);
let SUMMIT_CUT = 0;
// 道と曲輪を下げた分は周りの尾根にも反映する。元の山頂だけ残すと城が深い穴になる。
function groundCut(x, z) { return SUMMIT_CUT * yamaLift(x, z, LIFT) / LIFT.rise; }
// 堀の形は読み込み時に一度だけ作り、地形と城の区域で同じ寸法を使う。
const HORI_HEIGHTS = SHIGISAN_PLAN.hori.map((h) => horiboriHeight(h.pts, { width: h.w, depth: h.deep }));
const FLAT_PADS = [[GATE.x, GATE.z - 12, 15], [TEMPLE.x, TEMPLE.z, 14]];
// 標高読みの郭群の外に、左右の枝尾根へ小さな段を128連ねる。
// 調査の「120を超える曲輪」を示す推定の遠景。実兵・建物・当たりは増やさない。
// 一点につき段を一つだけ読む。全曲輪の多角形を毎回調べない。
const SIDE_TERRACES = Array.from({ length: 8 }, (_, row) => {
  const z = YASHIKI.z + row * 24, shift = Math.sin(row * 0.8) * 5;
  return { z, shift, levels: [-1, 1].map((side) => Array.from({ length: 8 }, (_, col) => base(side * (164 + col * 20 + shift), z) + 1)) };
});
function sideTerraceHeight(x, z, h) {
  const row = Math.round((z - YASHIKI.z) / 24);
  if (row < 0 || row >= SIDE_TERRACES.length) return h;
  const q = SIDE_TERRACES[row], col = Math.round((Math.abs(x) - 164 - q.shift) / 20);
  if (col < 0 || col >= 8) return h;
  const dx = Math.abs(Math.abs(x) - (164 + col * 20 + q.shift)), dz = Math.abs(z - q.z);
  const blend = Math.max(0, Math.min(1, (10 - dx) / 3, (12 - dz) / 3));
  const cx = (x < 0 ? -1 : 1) * (164 + col * 20 + q.shift);
  return h + (q.levels[x < 0 ? 0 : 1][col] - groundCut(cx, q.z) - h) * blend;
}
const DEM_RELIEF = { xy: 1, cx: 0, cz: 0, inner: 420, fade: 40, scale: 0.16, az: 0.8 };
const DEM_DETAIL = { xy: 1, ox: TOP.x + 15, oz: TOP.z, cz: -10, win: 30, scale: 0.5 };
let DEM_KEEP = null;
function demMask(x, z) {
  if (!DEM_KEEP) {
    const boxes = SHIGISAN_PLAN.kuruwa.filter((k) => k.poly).map((k) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [px, pz] of k.poly) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
      return [x0, x1, z0, z1];
    });
    const segs = [];
    for (const line of [SITE_ROAD, ROAD, ...ROUTES.map((r) => r.pts), ...PEOPLE_ROADS]) for (let i = 1; i < line.length; i++) segs.push([line[i - 1], line[i]]);
    // 線分ごとの囲みの箱（K214・11/18）：箱までの一軸の隔たりが今の d より遠い線分は d を縮めないので計らずに飛ばす（答えは同じ）
    const sb = new Float64Array(segs.length * 4);
    segs.forEach(([[ax, az], [bx, bz]], i) => { sb[i * 4] = Math.min(ax, bx); sb[i * 4 + 1] = Math.max(ax, bx); sb[i * 4 + 2] = Math.min(az, bz); sb[i * 4 + 3] = Math.max(az, bz); });
    DEM_KEEP = { boxes, segs, sb, spots: [[TSUTSUI_CAMP.x, TSUTSUI_CAMP.z, 45], [TEMPLE.x, TEMPLE.z, 30], [GATE.x, GATE.z, 40], [MEDAKE.x, MEDAKE.z, 45], ...CAMP_CLEARINGS.map((c) => [c.x, c.z, Math.max(c.hw, c.hd)])] };
  }
  // 尾根の上の攻め口（主郭から屋敷まで、東西60歩）は手で作った段と道のまま。兵が回り込む足場を変えない。
  let d = z < 10 && z > -420 ? Math.max(0, Math.abs(x) - 60) : Infinity;
  for (const [x0, x1, z0, z1] of DEM_KEEP.boxes) d = Math.min(d, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
  for (const [cx, cz, r] of DEM_KEEP.spots) d = Math.min(d, Math.max(0, Math.hypot(x - cx, z - cz) - r));
  if (d < 10) return 0;
  const SB = DEM_KEEP.sb, SG = DEM_KEEP.segs;
  for (let i = 0; i < SG.length; i++) {
    const gap = Math.max(SB[i * 4] - x, x - SB[i * 4 + 1], SB[i * 4 + 2] - z, z - SB[i * 4 + 3]);
    if (gap - 8 > d + 1e-6) continue;
    const [[ax, az], [bx, bz]] = SG[i];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t) - 8);
    if (d < 10) return 0;
  }
  return Math.min(1, (d - 10) / 14);
}
function heightRaw(x, z) {
  let h = base(x, z) - groundCut(x, z);
  for (const dip of HORI_HEIGHTS) h += dip(x, z);
  h = TERRAIN(x, z, h);
  // 門内の平場と、戦いの外の寺の境内も水平にする。
  for (const [cx, cz, r] of FLAT_PADS) {
    const t = Math.max(0, Math.min(1, (r + 3 - Math.hypot(x - cx, z - cz)) / 3));
    h += (roadProfile(cx, cz) - h) * t;
  }
  // 国土地理院の標高：城の外の遠い山肌にだけ、実際の起伏を足す（座標1は約1m。山肌も横を縮めない）
  if (sgDem) h += demRelief(sgDem, x, z, DEM_RELIEF);
  // 実測の尾根と谷の凹凸（5m 格子）を、曲輪・道・陣の外の山肌に足す。雄嶽の頂（実測の格子で西15m・北10m）を主郭に合わせる。
  // 曲輪の床・道・建物・陣の高さは変えない（当たりと持ち場はそのまま）。
  if (sgDem) { const k = demMask(x, z); if (k > 0) h += k * demDetail(sgDem, x, z, DEM_DETAIL); }
  return sideTerraceHeight(x, z, h);
}

// 建物と戸口を共通室内に渡す。板壁と板葺きの簡素な建物で推定復元する。
const BUILDINGS = [
  { x: TOP.x + 10, z: TOP.z + 2, w: 7, d: 5, name: '本丸の番所', kind: 'bansho' },
  { x: -21, z: GATE.z - 5, w: 8, d: 4, name: '門の長屋', kind: 'nagaya' },
  { x: 16, z: GATE.z - 20, w: 6, d: 4, name: '門の兵糧蔵', kind: 'kura' },
  { x: RIDGE1.x + 9, z: RIDGE1.z, w: 4, d: 3, name: '北尾根の番所', kind: 'bansho' },
  { x: RIDGE2.x + 9, z: RIDGE2.z - 2, w: 4, d: 3, name: '上の曲輪の詰所', kind: 'bansho' },
  { x: YASHIKI.x, z: YASHIKI.z - 3, w: 11, d: 7, name: '松永屋敷の主殿', kind: 'goten' },
  { x: YASHIKI.x + 10, z: YASHIKI.z - 7, w: 5, d: 3.5, name: '屋敷の長屋', kind: 'nagaya' },
  { x: YASHIKI.x + 11, z: YASHIKI.z + 5, w: 4, d: 3, name: '屋敷の蔵', kind: 'kura' },
  { x: TEMPLE.x, z: TEMPLE.z, w: 9, d: 7, name: '朝護孫子寺の堂', kind: 'hondo' },
];
const ROOM_PATHS = [
  [[0, -98], [10, -98], [10, -104]], [[0, -66], [0, -68], [-21, -68], [-21, -67.5]],
  [[0, -66], [0, -72], [24, -72], [24, -80], [16, -80], [16, -82.5]],
  [[RIDGE1.x, RIDGE1.z + 4], [RIDGE1.x + 9, RIDGE1.z + 4], [RIDGE1.x + 9, RIDGE1.z + 3]],
  [[RIDGE2.x, RIDGE2.z + 2], [RIDGE2.x + 9, RIDGE2.z + 2], [RIDGE2.x + 9, RIDGE2.z + 1]],
  [[YASHIKI.x, YASHIKI.z + 7], [YASHIKI.x, YASHIKI.z + 2]],
  [[YASHIKI.x + 15, YASHIKI.z], [YASHIKI.x + 15, YASHIKI.z - 3], [YASHIKI.x + 10, YASHIKI.z - 3]],
  [[YASHIKI.x + 15, YASHIKI.z], [YASHIKI.x + 15, YASHIKI.z + 9], [YASHIKI.x + 11, YASHIKI.z + 9]],
  [[TEMPLE.x - TEMPLE.r, TEMPLE.z], [TEMPLE.x - 6, TEMPLE.z + 6], [TEMPLE.x, TEMPLE.z + 6]],
];
const WALK_LINES = [ROAD, TOWER_APPROACH, AMBUSH_APPROACH, ...ROUTES.slice(1).map((r) => r.pts), ...ROOM_PATHS];
// 民の道は城の道の整地計算から分ける。城の曲輪・戦う兵の足場を下げない。
let PEOPLE_LEVELS = null;
function peopleHeight(x, z, h) {
  const bounds = PEOPLE_GROUND_BOUNDS;
  if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return h;
  if (!PEOPLE_LEVELS) {
    const nodes = new Map();
    PEOPLE_LEVELS = PEOPLE_ROADS.map((pts, line) => {
    const levels = pts.map(([px, pz]) => heightWithoutPeople(px, pz));
    // 既存の道との合流点は保ち、里へ下る道だけ勾配を抑える。
    for (let i = 1; !line && i < pts.length; i++) {
      const rise = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * 0.5;
      levels[i] = Math.max(levels[i - 1] - rise, Math.min(levels[i - 1], levels[i]));
    }
    // 里の枝道は、先に作った下り道の合流点から逆向きに整える。
    if (line) {
      levels[pts.length - 1] = nodes.get(pts[pts.length - 1].join(','));
      // 八歩の待ち場所は合流点と同じ高さ。別々の山肌に合わせると、
      // 半幅五歩の並行する畦が重なる境に段差ができ、親子が渡れなくなる。
      const refugeBranch = pts.length === 2 && pts[0][1] === pts[1][1];
      for (let i = pts.length - 2; i >= 0; i--) {
        const rise = Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]) * 0.5;
        // 待ち場所をつなぐ道も、先に整えた枝道の高さへ合わせて段差を作らない。
        levels[i] = nodes.get(pts[i].join(',')) ?? (refugeBranch ? levels[i + 1]
          : Math.max(levels[i + 1] - rise, Math.min(levels[i + 1] + rise, levels[i])));
      }
    }
    for (let i = 0; i < pts.length; i++) nodes.set(pts[i].join(','), levels[i]);
    return pts.slice(1).map((b, i) => ({ ax: pts[i][0], az: pts[i][1], dx: b[0] - pts[i][0], dz: b[1] - pts[i][1], h0: levels[i], h1: levels[i + 1] }));
    });
  }
  let best = Infinity, floor = h;
  for (const line of PEOPLE_LEVELS) for (const q of line) {
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / (q.dx * q.dx + q.dz * q.dz)));
    const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
    if (d < best) { best = d; floor = q.h0 + (q.h1 - q.h0) * t; }
  }
  const t = Math.max(0, Math.min(1, (PEOPLE_GROUND_MARGIN - best) / 4));
  // 山門と南への曲がり角は同じ平場へ。北端だけなだらかに元の地面へ戻す。
  const entry = Math.max(0, Math.min(1, (z - 5) / 4));
  return h + (floor - h) * t * t * (3 - 2 * t) * entry * entry * (3 - 2 * entry);
}
// 道の縦の高さは準備時だけ計算。曲輪間は坂でつなぎ、段の縁の急変を避ける。
const ROAD_LEVELS = SHIGISAN_PLAN.kuruwa.filter((k) => k.id !== 'medake').map((k) => {
  const x = k.poly.reduce((n, p) => n + p[0], 0) / k.poly.length, z = k.poly.reduce((n, p) => n + p[1], 0) / k.poly.length;
  return { id: k.id, poly: k.poly, offset: k.level(base) - SHIGISAN_PLAN.kuruwa.find((q) => q.id === 'shu').level(base), x, z, r: Math.max(...k.poly.map((p) => Math.hypot(p[0] - x, p[1] - z))), h: SHIGISAN_PLAN.kuruwa.find((q) => q.id === k.id).level(base) };
});
function roadLevel(x, z) {
  let best = Infinity, h = base(x, z);
  for (const q of ROAD_LEVELS) if (inPoly(q.poly, x, z)) return q.h;
  for (const q of ROAD_LEVELS) {
    const d = Math.hypot(x - q.x, z - q.z), score = d / q.r;
    if (d < Math.min(q.r, 20) + 3 && score < best) { best = score; h = q.h; }
  }
  if (best === Infinity && Math.hypot(x - GATE.x, z - GATE.z + 12) < 22) h = base(GATE.x, GATE.z - 12);
  if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 17) h = base(TEMPLE.x, TEMPLE.z);
  return h;
}
function makeRoadSegments() {
  const lines = WALK_LINES.flatMap((pts) => pts.slice(1).map((b, i) => {
    const a = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    return { ax: a[0], az: a[1], dx, dz, cuts: [0, 1] };
  }));
  // 分岐・交差点にも同じ高さを与え、別の道へ移る所に段差を作らない。
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j], den = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(den) < 1e-8) continue;
    const x = b.ax - a.ax, z = b.az - a.az;
    const t = (x * b.dz - z * b.dx) / den, u = (x * a.dz - z * a.dx) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { a.cuts.push(t); b.cuts.push(u); }
  }
  // 山腹で道の幅が重なる所にも高さの節を置く。交差しない近い道も谷底と尾根に分けない。
  for (const a of lines) for (const b of lines) {
    if (a === b) continue;
    for (const end of [0, 1]) {
      const x = a.ax + a.dx * end, z = a.az + a.dz * end;
      const t = Math.max(0, Math.min(1, ((x - b.ax) * b.dx + (z - b.az) * b.dz) / (b.dx * b.dx + b.dz * b.dz || 1)));
      if (Math.hypot(x - b.ax - b.dx * t, z - b.az - b.dz * t) < ROAD_HALF * 2) b.cuts.push(t);
    }
  }
  const segments = lines.flatMap((q) => {
    const cuts = [...new Set(q.cuts)].sort((a, b) => a - b);
    return cuts.slice(1).flatMap((t, i) => {
      const t0 = cuts[i], ax = q.ax + q.dx * t0, az = q.az + q.dz * t0;
      const dx = q.dx * (t - t0), dz = q.dz * (t - t0), l2 = dx * dx + dz * dz;
      return l2 < 1e-8 ? [] : [{ ax, az, dx, dz, l2, half: az + dz / 2 < GATE.z - 10 ? INNER_HALF : ROAD_HALF, h0: roadLevel(ax, az), h1: roadLevel(ax + dx, az + dz) }];
    });
  });
  const nodes = new Map();
  const node = (x, z, h) => {
    const key = x.toFixed(5) + ',' + z.toFixed(5);
    if (!nodes.has(key)) nodes.set(key, { x, z, h });
    return nodes.get(key);
  };
  for (const q of segments) { q.a = node(q.ax, q.az, q.h0); q.b = node(q.ax + q.dx, q.az + q.dz, q.h1); }
  const nearby = [], points = [...nodes.values()];
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    const a = points[i], b = points[j], d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d < ROAD_HALF * 2) nearby.push({ a, b, rise: d * (a.z < GATE.z - 10 && b.z < GATE.z - 10 ? 0.14 : 0.2) });
  }
  const relax = () => {
    // 道の切り通しを造り、どの分岐も同じ床・勾配上限にそろえる。毎コマは行わない。
    for (let pass = 0; pass < nodes.size; pass++) {
      let changed = false;
      for (const q of segments) {
        // 城内の折り返しは描画格子の補間でも歩行上限を越えない余裕を残す。
        const rise = Math.sqrt(q.l2) * (q.half === INNER_HALF ? 0.38 : 0.58);
        if (q.a.h > q.b.h + rise + 1e-6) { q.a.h = q.b.h + rise; changed = true; }
        if (q.b.h > q.a.h + rise + 1e-6) { q.b.h = q.a.h + rise; changed = true; }
      }
      for (const q of nearby) {
        if (q.a.h > q.b.h + q.rise + 1e-6) { q.a.h = q.b.h + q.rise; changed = true; }
        if (q.b.h > q.a.h + q.rise + 1e-6) { q.b.h = q.a.h + q.rise; changed = true; }
      }
      if (!changed) break;
    }
  };
  relax();
  // 登城道の勾配から共通の基準高だけを下げ、測った平場同士の高低差は保つ。
  let summit = Infinity;
  for (const p of points) {
    p.pad = ROAD_LEVELS.find((q) => inPoly(q.poly, p.x, p.z));
    if (p.pad) summit = Math.min(summit, p.h - p.pad.offset);
  }
  for (const q of ROAD_LEVELS) q.h = summit + q.offset;
  for (const p of points) if (p.pad) p.h = p.pad.h;
  relax();
  for (const q of segments) { q.h0 = q.a.h; q.h1 = q.b.h; delete q.a; delete q.b; }
  return segments;
}
let ROAD_SEGMENTS = null;
// 切り通しで下がった道と曲輪の床をそろえる。元の床のままだと五十歩以上の崖が道の脇に残る。
function prepareRoadGround() {
  PEOPLE_LEVELS = null;
  // 標高素材が届いて再計算する時も、前回下げた床を出発点にしない。
  for (const q of ROAD_LEVELS) q.h = SHIGISAN_PLAN.kuruwa.find((k) => k.id === q.id).level(base);
  ROAD_SEGMENTS = makeRoadSegments();
  const summit = ROAD_LEVELS.find((q) => q.id === 'shu').h;
  SUMMIT_CUT = Math.max(0, base(TOP.x, TOP.z) + 3 - summit);
  for (const k of ATTACK_PLAN.kuruwa) {
    // 雌嶽も同じ基準高へ。雄嶽より三十七歩低い関係を保つ。
    if (k.id === 'medake') { k.level = summit - 37; continue; }
    const pad = ROAD_LEVELS.find((q) => q.id === k.id);
    if (!pad) continue;
    k.level = pad.h;
  }
  TERRAIN = heightOf(ATTACK_PLAN, base, TERRAIN_EDGE);
}
let PROFILE_BOX = null, PROFILE_BOX_OF = null;
function roadProfile(x, z) {
  // 線分ごとに（半幅＋15歩）広げた箱を作り、箱の外は重みが0なので飛ばす（箱の中を同じ順で足すので答えは同じ）。
  // どの線分の重みも0の時だけ、前と同じく全部から一番近い道の床を返す
  if (PROFILE_BOX_OF !== ROAD_SEGMENTS) {
    PROFILE_BOX_OF = ROAD_SEGMENTS;
    PROFILE_BOX = ROAD_SEGMENTS.map((q) => { const r = q.half + 15, bx = q.ax + q.dx, bz = q.az + q.dz; return [Math.min(q.ax, bx) - r, Math.max(q.ax, bx) + r, Math.min(q.az, bz) - r, Math.max(q.az, bz) + r]; });
  }
  let total = 0, weight = 0;
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const b = PROFILE_BOX[i];
    if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
    const q = ROAD_SEGMENTS[i];
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
    const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t), floor = q.h0 + (q.h1 - q.h0) * t;
    // 並走する別の高さの道で、中心線まで波打たせない。交点は同じ高さでなじむ。
    // 山肌へ戻す十五歩の範囲まで同じ重みを残す。四歩で打ち切ると、
    // まだ道の高さを混ぜる場所で最寄りの別の道へ切り替わり、壁や尖った峰になる。
    if (d < q.half + 15) { const w = Math.pow(1 - d / (q.half + 15), 2) / (d * d + 0.04); total += floor * w; weight += w; }
  }
  if (weight > 0) return total / weight;
  let best = Infinity, h = 0;
  for (const q of ROAD_SEGMENTS) {
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
    const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
    if (d < best) { best = d; h = q.h0 + (q.h1 - q.h0) * t; }
  }
  return h;
}
// 11/21 K564（読み込みの重さ）：道の区間は百九十五。地面の六万余りの点ごとに全部を回していた。
//   八歩の升ごとに、その升のどの点でも答えに効き得る区間だけを前もって選ぶ（点から区間への距離は升の中で
//   升の半径より変わらない・床の高さは両端の間）。効かない区間は最小・最大を変えないので、答えは前と同じ。
const RH_CELL = 8, RH_HALF = 440;
let RH_GRID = null, RH_GRID_OF = null;
function roadCandidates(x, z) {
  if (RH_GRID_OF !== ROAD_SEGMENTS) { RH_GRID_OF = ROAD_SEGMENTS; RH_GRID = new Map(); }
  const n = Math.ceil(RH_HALF * 2 / RH_CELL), ci = Math.floor((x + RH_HALF) / RH_CELL), cj = Math.floor((z + RH_HALF) / RH_CELL);
  if (ci < 0 || cj < 0 || ci >= n || cj >= n) return ROAD_SEGMENTS;
  const key = cj * n + ci;
  let list = RH_GRID.get(key);
  if (list) return list;
  const cx = -RH_HALF + (ci + 0.5) * RH_CELL, cz = -RH_HALF + (cj + 0.5) * RH_CELL, r = RH_CELL * Math.SQRT1_2 + 1e-6;
  const lo = [], hi = [];
  let minUs = Infinity, maxLf = -Infinity;
  for (const q of ROAD_SEGMENTS) {
    const t = Math.max(0, Math.min(1, ((cx - q.ax) * q.dx + (cz - q.az) * q.dz) / q.l2));
    const d = Math.hypot(cx - q.ax - q.dx * t, cz - q.az - q.dz * t), dmin = Math.max(0, d - r), dmax = d + r;
    const fmin = Math.min(q.h0, q.h1), fmax = Math.max(q.h0, q.h1);
    lo.push(dmin); hi.push(dmax);
    minUs = Math.min(minUs, fmax + Math.max(0, dmax - q.half) * 0.85);
    maxLf = Math.max(maxLf, fmin - Math.max(0, dmax - q.half) * 0.85);
  }
  list = [];
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const q = ROAD_SEGMENTS[i], dmin = lo[i];
    const fmin = Math.min(q.h0, q.h1), fmax = Math.max(q.h0, q.h1);
    const blendHit = dmin < q.half + 15;
    const shoulderHit = fmin + Math.max(0, dmin - q.half) * 0.85 <= minUs + 1e-6;
    const footHit = fmax - Math.max(0, dmin - q.half) * 0.85 >= maxLf - 1e-6;
    if (blendHit || shoulderHit || footHit) list.push(q);
  }
  RH_GRID.set(key, list);
  return list;
}
function roadHeight(x, z) {
  if (!ROAD_SEGMENTS) prepareRoadGround();
  let blend = 0, shoulder = Infinity, foot = -Infinity;
  for (const q of roadCandidates(x, z)) {
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
    const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
    // 幅の違う道の境で、最寄りの一本が切り替わっても山肌の高さを跳ねさせない。
    blend = Math.max(blend, Math.max(0, Math.min(1, (q.half + 15 - d) / 12)));
    // 切り通しの脇も道から続く土の斜面にする。点ごとの最小値なので途中で崖へ跳ねない。
    const floor = q.h0 + (q.h1 - q.h0) * t;
    shoulder = Math.min(shoulder, floor + Math.max(0, d - q.half) * 0.85);
    // 盛った道の下にも山腹をつなぐ。削る側だけを制限すると、
    // 元の谷底へ十二歩で百歩落ちる薄い尾根や、尖った土の壁が残る。
    foot = Math.max(foot, floor - Math.max(0, d - q.half) * 0.85);
  }
  // 合流する道は同じ高さへなじませ、脇だけ土の斜面へ戻す。
  const f = blend * blend * (3 - 2 * blend);
  // 11/21 K564（読み込みの重さ）：道から遠い所（f=0）で道の床を、道の真上（f=1）で山肌を求めない。
  //   掛ける重みが0なので答えは前と同じ。f=0 の時の道の床の探しは全部の区間を回して、読み込みの一秒近くを食っていた。
  if (f === 0) return Math.max(foot, Math.min(heightRaw(x, z), shoulder));
  if (f === 1) return roadProfile(x, z);
  return Math.max(foot, Math.min(heightRaw(x, z), shoulder)) * (1 - f) + roadProfile(x, z) * f;
}
let ROOM_LEVELS = null;
let GATE_LEVELS = null;
function gateGround(h, x, z) {
  // 門の両側と物見櫓の足元を、登城道と同じ坂の平場にする。
  // 道だけを深く切ると、二歩先の守兵や柵の根元と十数メートル離れてしまう。
  // 西の帰り道（x=-30）まで門の高さで上書きすると、本丸へ戻る坂を塞ぐ。
  let gateBlend = Math.max(0, Math.min(1, (26 - Math.abs(x - GATE.x)) / 6,
    // 最後の折り返しへ広げると、道を横切る急斜面になる。門脇の土橋までに限る。
    (z - (GATE.z - 12)) / 6, ((GATE.z + 10) - z) / 6));
  if (gateBlend > 0) {
    // 門脇の整地で最後の折り返しを再び削らない。道幅の内側は計算済みの
    // 坂を保ち、外へ二歩で門脇の平場になじませる。足場は準備時だけ計算する。
    for (const q of ROAD_SEGMENTS) {
      const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
      const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
      gateBlend = Math.min(gateBlend, Math.max(0, Math.min(1, (d - q.half) / 2)));
    }
    if (gateBlend === 0) return h;
    if (!GATE_LEVELS) GATE_LEVELS = [roadHeight(GATE.x, GATE.z - 6), roadHeight(GATE.x, GATE.z + 6)];
    const t = (z - (GATE.z - 6)) / 12;
    const floor = GATE_LEVELS[0] + (GATE_LEVELS[1] - GATE_LEVELS[0]) * t;
    const k = gateBlend * gateBlend * (3 - 2 * gateBlend);
    h += (floor - h) * k;
  }
  return h;
}
function heightWithoutPeople(x, z) {
  let h = gateGround(roadHeight(x, z), x, z);
  if (!ROOM_LEVELS) ROOM_LEVELS = BUILDINGS.map((q) => {
    const z = q.z + q.d / 2 + 1.5;
    return gateGround(roadHeight(q.x, z), q.x, z);
  });
  for (let i = 0; i < BUILDINGS.length; i++) {
    const q = BUILDINGS[i];
    // 床下だけをならす。戸口の外は道の高さを保ち、共通室内の踏み段で床へつなぐ。
    if (z > q.z + q.d / 2 + 0.2) continue;
    const dx = Math.abs(x - q.x) - q.w / 2 - 0.2;
    const dz = z < q.z ? q.z - z - q.d / 2 - 0.2 : z - q.z - q.d / 2 - 1.5;
    // 戸口の前で整地を突然打ち切らず、最後の一歩で元の道へつなぐ。
    const front = Math.max(0, Math.min(1, (q.z + q.d / 2 + 0.2 - z) / 1.2));
    const t = Math.max(0, Math.min(1, 1 - Math.max(dx, dz) / 1.2)) * front;
    if (t > 0) h += (ROOM_LEVELS[i] - h) * t;
  }
  return h;
}
// 11/2 史料（docs/battle_refs/shigisan.md）：城の頂は雄岳（主郭・437m）で、南西の雌岳はそれより低い（約400m）。
// 西の道の高さに支えられ、雌岳の辺りが主郭より五十歩ほど高く残っていた。門の窪地と北の尾根は触らず、
// 南西の山肌だけを、主郭から下る坂と、主郭より三十余歩低い雌岳の頂から下る坂の高い方まで下げる（二つの峰と鞍部）。
const SHU_LEVEL = ROAD_LEVELS.find((q) => q.id === 'shu');
function sstep01(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
function medakeCap(x, z, h) {
  const d = Math.hypot(x - TOP.x, z - TOP.z);
  // 雌岳へ下げる境を五十歩でつなぐ。二十五歩では登城道の西に土の壁が戻る。
  const w = sstep01((-25 - x) / 50) * sstep01((z + 100) / 25) * (1 - sstep01((d - 200) / 60));
  if (w <= 0) return h;
  const dm = Math.hypot(x - MEDAKE.x, z - MEDAKE.z);
  const cap = Math.max(SHU_LEVEL.h + 12 - 0.6 * Math.max(0, d - 60), SHU_LEVEL.h - 34 - 0.6 * Math.max(0, dm - 45));
  return h > cap ? h + (cap - h) * w : h;
}
// 丹羽の持ち場は山腹の小さな平場。斜面のままだと横陣の持ち場が全て要へ縮まり、兵が重なる。
// 布陣図の位置は保ち、備の足元だけをならす。縁は八歩で元の山肌につなぐ。
let NIWA_GROUND = null;
// 11/21 K564（読み込みの重さ）：World の地面の升目と ridgeTerrain の細かい升目は同じ点を二度求めていた。
//   読み込みの間だけ点ごとの高さを覚え、ridgeTerrain の後で捨てる（標高素材・道の床が替われば覚えを捨てる）。
let HEIGHT_MEMO = null, HEIGHT_MEMO_SEALED = false;
function height(x, z) {
  if (!HEIGHT_MEMO && !HEIGHT_MEMO_SEALED) heightMemoOn();
  const M = HEIGHT_MEMO;
  if (M) {
    if (M.dem !== sgDem || M.road !== ROAD_SEGMENTS || M.people !== PEOPLE_LEVELS) { HEIGHT_MEMO = null; return heightCalc(x, z); }
    let row = M.m.get(x);
    if (row === undefined) M.m.set(x, row = new Map());
    let h = row.get(z);
    if (h === undefined) { h = heightCalc(x, z); if (M.n < 80000 && M.dem === sgDem && M.road === ROAD_SEGMENTS && M.people === PEOPLE_LEVELS) { row.set(z, h); M.n++; } }
    return h;
  }
  return heightCalc(x, z);
}
function heightMemoOn() {
  if (!ROAD_SEGMENTS) prepareRoadGround();
  // 里の道の床（PEOPLE_LEVELS）は範囲の中の初めの点で作られる。先に作ってから覚えを始める。
  const B = PEOPLE_GROUND_BOUNDS;
  heightCalc(0, 0); if (B.minX <= B.maxX) heightCalc((B.minX + B.maxX) / 2, (B.minZ + B.maxZ) / 2);
  HEIGHT_MEMO = { dem: sgDem, road: ROAD_SEGMENTS, people: PEOPLE_LEVELS, m: new Map(), n: 0 };
}
function heightCalc(x, z) {
  const h = medakeCap(x, z, peopleHeight(x, z, heightWithoutPeople(x, z)));
  const edge = Math.max(Math.abs(x - 106) - 12, Math.abs(z + 12) - 12);
  if (edge >= 8) return h;
  if (!NIWA_GROUND || NIWA_GROUND.dem !== sgDem) {
    NIWA_GROUND = { dem: sgDem, h: medakeCap(106, -12, peopleHeight(106, -12, heightWithoutPeople(106, -12))) };
  }
  return h + (NIWA_GROUND.h - h) * (1 - sstep01(Math.max(0, edge) / 8));
}

// 材質・基本形は全棟で共有。外壁の戸口と共通室内の当たりを同じ幅にする。
const ROOM_BOX = new THREE.BoxGeometry(1, 1, 1);
const ROOM_MAT = new THREE.MeshLambertMaterial({ color: 0x594735, map: woodTex() });
// この城の板壁と板葺きは褪せた灰褐色。木目を重ねても夜に黒くつぶれない色にする。
// 雨に褪せた屋根・乾いた壁・地際の黒ずみを頂点色で分ける。
const ROOM_WORN_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, map: woodTex() });
// 信貴山の木戸だけ、反り・箱棟・懸魚を付けない直線の板葺きにする。
// 柱と通り幅は共通部品を使い、館の表門は控柱まで屋根を掛ける推定復元。
function boardGate(W, x, z, w, rot = 0, house = false) {
  const high = true;
  const gate = kabukimon(W, x, z, w, rot, high ? { doors: false, roof: false, yakui: house } : { doors: false });
  // 木戸には室内番号がない。梁の下や柱際の視点も、この門だけの透かしに含める。
  gate.userData.sgView = { gate: true, x, z, c: Math.cos(rot), s: Math.sin(rot),
    levels: [{ w: w + 1.6, d: house ? 6 : 3.5, y: W.heightAt(x, z), h: 5 }] };
  gate.userData.noMerge = true;
  if (!high) return gate;
  const parts = [], details = [], half = house ? 2.1 : 1.35, pitch = house ? .38 : .32, offset = house ? -.8 : 0, eave = 3.65;
  let detail = false;
  const box = (px, py, pz, bw, bh, bd, tilt = 0, tone = 0x887b67) => {
    const g = ROOM_BOX.clone().scale(bw, bh, bd), color = new THREE.Color(tone);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.rotateX(tilt); g.translate(px, py, pz); (detail ? details : parts).push(g);
  };
  for (const side of [-1, 1]) {
    const cy = eave + half * Math.tan(pitch) / 2;
    box(0, cy, offset + side * half / 2, w + 1.4, .1, half / Math.cos(pitch), side * pitch, 0x969183);
    // 棟から軒へ流れる古板と差し替え板。細部は近くの木戸だけに残す。
    detail = true;
    const count = Math.ceil((w + 1.4) / .55), step = (w + 1.4) / count;
    for (let i = 0; i < count; i++) box(-(w + 1.4) / 2 + (i + .5) * step,
      cy + .065 + i % 3 * .008, offset + side * half / 2,
      step - .012, .035, half / Math.cos(pitch), side * pitch,
      (i + (side > 0 ? 2 : 0)) % 7 === 0 ? 0x8a7358 : i % 3 === 0 ? 0x62665a : 0x7c7768);
    detail = false;
    // 葺き段と横の押さえ木は少数の長い板で表す。
    for (const t of [.28, .66, 1]) box(0, eave + half * (1 - t) * Math.tan(pitch) + .08,
      offset + side * half * t, w + 1.5, .07, .1);
  }
  box(0, eave + half * Math.tan(pitch) + .09, offset, w + 1.6, .12, .24);
  const roof = new THREE.Mesh(mergeGeometries(parts), ROOM_WORN_MAT);
  for (const g of parts) g.dispose();
  roof.castShadow = roof.receiveShadow = true; roof.userData.camBlock = true; gate.add(roof);
  const frame = gateRoofFrame(w, { eave, half, rise: half * Math.tan(pitch), offset });
  gate.add(frame);
  const lod = new THREE.LOD(), boards = new THREE.Mesh(mergeGeometries(details), ROOM_WORN_MAT);
  boards.receiveShadow = true; boards.userData.camNear = true;
  lod.addLevel(boards, 0); lod.addLevel(new THREE.Group(), 65); gate.add(lod);
  // 11/18 クラウド 信貴山の持ち主（⑥写真 300秒「屋根が目の高さで画面を横一文字に塞ぐ」）：視点が軒の高さで木戸の近くにある間だけ板葺きを隠す（gateRoofSight）
  gate.userData.sgRoof = { parts: [roof, frame, lod], x, z, c: Math.cos(rot), s: Math.sin(rot), w: w + 1.6,
    y: W.heightAt(x, z), lo: eave - .8, hi: eave + half * Math.tan(pitch) + .9, hidden: false };
  for (const g of details) g.dispose();
  return gate;
}
// 11/18 クラウド 信貴山の持ち主：肩越しの視点が木戸の軒と同じ高さに来ると、薄い板葺きが画面の真ん中を横一文字に塞ぎ、
//   曲輪の斬り合いが屋根の下の隙間にしか見えなかった（⑥写真 docs/evidence_cloud_1118/shigisan/night50_07_300s_third_874x402.jpg）。
//   視点が軒〜棟の高さで木戸の九歩内にある間だけ屋根を隠す（柱・扉・当たりは残す。見下ろす・見上げる時は屋根を描く）。
function gateRoofSight(rt) {
  const F = rt.flags, cam = rt.camera;
  if (!cam) return;
  if (!F.sgGateRoofs) { F.sgGateRoofs = []; rt.scene.traverse((o) => { if (o.userData.sgRoof) F.sgGateRoofs.push(o.userData.sgRoof); }); }
  const p = cam.position;
  for (const g of F.sgGateRoofs) {
    const dx = p.x - g.x, dz = p.z - g.z, lx = dx * g.c - dz * g.s, lz = dx * g.s + dz * g.c, h = p.y - g.y;
    const m = g.hidden ? .4 : 0;
    const hide = Math.abs(lx) < g.w / 2 + 1.5 + m && Math.abs(lz) < 9 + m && h > g.lo - m && h < g.hi + m;
    if (hide === g.hidden) continue;
    g.hidden = hide;
    for (const o of g.parts) o.visible = !hide;
  }
}
// 家臣の小屋を曲輪ごとの屋敷に見せる細い木柵。正面中央の六歩は開ける。
// 遠景は小屋と幟を残し、細い格子は省く。当たりや守兵は足さない。
const FENCE_POLE = new THREE.CylinderGeometry(.5, .6, 1, 5);
const K168SG_OFF = () => /[?&]nok168sg/.test(globalThis.location?.search || '');
function branchFence(rt, x, z) {
  const parts = [], W = rt.world, y = W.heightAt(x, z);
  const box = (px, py, pz, w, h, d, rot = 0, pole = false, tone = 0x625d4e) => {
    const g = (pole ? FENCE_POLE : ROOM_BOX).clone().scale(w, h, d);
    const p = g.attributes.position, colors = new Float32Array(p.count * 3), color = new THREE.Color(tone);
    const ground = W.heightAt(x + px, z + pz) - y;
    // 地際は湿った暗色、上は日に褪せた灰褐色。共通の木材は染め直さない。
    for (let i = 0; i < p.count; i++) {
      const f = 1 - Math.max(0, 1 - (py + p.getY(i) - ground) / .55) * .28;
      colors[i * 3] = color.r * f; colors[i * 3 + 1] = color.g * f; colors[i * 3 + 2] = color.b * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.rotateY(rot); g.translate(px, py, pz); parts.push(g);
  };
  for (const [ax, az, bx, bz] of [[-11, -5.5, 11, -5.5], [-11, -5.5, -11, 5], [11, -5.5, 11, 5], [-11, 5, -3, 5], [3, 5, 11, 5]]) {
    // 12/06 クラウドか K168：屋敷の木柵に当たり（兵も本人も杭の列を素通りした・collide_audit 信貴山）。正面中央の六歩の口は空いたまま。?nok168sg で前
    if (!K168SG_OFF()) solidSeg(x + ax, z + az, x + bx, z + bz, .3);
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), n = Math.ceil(len / .55);
    for (let i = 0; i <= n; i++) {
      const px = ax + dx * i / n, pz = az + dz * i / n, ground = W.heightAt(x + px, z + pz) - y;
      const width = .09 + i % 3 * .012;
      box(px, ground + .68, pz, width, 1.46 + (i % 5) * .035, width, i * .7, true,
        i % 7 === 0 ? 0x82735b : i % 3 === 0 ? 0x555b4c : 0x696657);
      // 要所の支柱に二段の縄掛け。輪を細分せず、角を回す短い帯で示す。
      if (i % 4 === 0) for (const h of [.4, 1.15]) box(px, ground + h, pz, .16, .065, .17, 0, false, 0x8c7d61);
    }
    // 短い横木を地面に沿わせ、段の縁で宙に浮く一本の材にしない。
    for (let i = 0; i < Math.ceil(len / 2); i++) {
      const count = Math.ceil(len / 2), t = (i + .5) / count, px = ax + dx * t, pz = az + dz * t;
      const ground = W.heightAt(x + px, z + pz) - y;
      for (const h of [.4, 1.15]) box(px, ground + h, pz, len / count + .08, .08, .1, Math.atan2(-dz, dx));
    }
  }
  const near = new THREE.Mesh(mergeGeometries(parts), ROOM_WORN_MAT), lod = new THREE.LOD();
  for (const g of parts) g.dispose();
  near.receiveShadow = true; lod.position.set(x, y, z);
  lod.addLevel(near, 0); lod.addLevel(new THREE.Group(), 110); rt.scene.add(lod);
}
// 道脇の自然石は灰色の石肌を使う。
const STEP_MAT = new THREE.MeshLambertMaterial({ color: 0x7a7266, map: stoneTex() });
const ROOF_STONE = new THREE.IcosahedronGeometry(1, 0);
// 石段の踏面と石積みの側面は、他の城の石垣の目地・濃淡を使い回す。
// 共通材質の色は変えず、この夜の石だけ土に近い暗い灰茶にする。
let STAIR_MAT = null;
function stairMaterial() {
  if (STAIR_MAT) return STAIR_MAT;
  STAIR_MAT = castleStoneMat('warishi').clone();
  STAIR_MAT.vertexColors = false;
  STAIR_MAT.color.setHex(0x625d51);
  // 各段の実寸で目地を貼る。高い側面も絵を引き伸ばさず、段ごとに貼る位置をずらす。
  STAIR_MAT.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 sgSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec2 sgFace = abs(normal.x) > 0.5 ? sgSize.zy : (abs(normal.y) > 0.5 ? sgSize.xz : sgSize.xy);
        vec2 sgUV = uv * sgFace / 2.2 + instanceMatrix[3].xz / 2.2;
        #ifdef USE_MAP
          vMapUv = (mapTransform * vec3(sgUV, 1.0)).xy;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = (normalMapTransform * vec3(sgUV, 1.0)).xy;
        #endif
      #endif`);
  };
  STAIR_MAT.customProgramCacheKey = () => '信貴山の石段';
  return STAIR_MAT;
}
// 基本形は一つ。目地の大きさは段の実寸から材質側でそろえる。
const STAIR_BOX = ROOM_BOX.clone();
// 岩は崩れた石垣ではなく山肌の自然石。道の合流・戸口・曲輪の戦う平場には置かない。
function stoneSpace(x, z, flat = false) {
  // 急な切岸へ小石を刺すと、底の黒い面だけが土から突き出す。
  // 道の整地は変えず、露頭を置く足場だけ準備時に選ぶ。
  if (flat) {
    const h = height(x, z);
    if (Math.max(Math.abs(height(x + 1, z) - h), Math.abs(height(x - 1, z) - h),
      Math.abs(height(x, z + 1) - h), Math.abs(height(x, z - 1) - h)) > 0.7) return false;
  }
  if (ROAD_LEVELS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 3)) return false;
  if (BUILDINGS.some((q) => Math.abs(x - q.x) < q.w / 2 + 3 && Math.abs(z - q.z) < q.d / 2 + 3)) return false;
  if (Math.hypot(x - TOWER.x, z - TOWER.z) < 6) return false;
  for (const line of WALK_LINES) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < ROAD_HALF + 2) return false;
  }
  return true;
}
// 平蜘蛛の釜と天守が爆ぜる（のちの伝えを絵にする）：望楼の上の階に火の玉・閃き・黒煙・飛び散る板と瓦。
// 形と材質は一度だけ作り、破片は一つの InstancedMesh で動かす（毎コマ new しない）。
// 四階の床は9.3、屋根の棟は12.23。古い7.3の案内は三階の壁の内側を指していた。
// 屋根から立つ炎を案内と見届けの共通の点にし、壁を見ただけで締めない。
const KEEP_AT = { x: TOP.x - 2, z: TOP.z - 8, up: 5.3, fireH: 9.3, viewH: 12.6 };
let BLAST_KIT = null;
function blastKit() {
  if (BLAST_KIT) return BLAST_KIT;
  // 縁のぼけた丸をキャンバスに一度だけ描き、火の玉と煙の板に使い回す
  const soft = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const glow = soft([[0, 'rgba(255,255,225,1)'], [0.15, 'rgba(255,235,145,0.9)'], [0.38, 'rgba(255,165,55,0.5)'], [0.65, 'rgba(255,130,35,0.12)'], [0.88, 'rgba(255,130,35,0)'], [1, 'rgba(255,130,35,0)']]);
  const puff = soft([[0, 'rgba(40,34,30,0.95)'], [0.55, 'rgba(32,28,25,0.6)'], [1, 'rgba(25,22,20,0)']]);
  const add = { map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  BLAST_KIT = {
    fireMat: new THREE.SpriteMaterial({ color: 0xffffff, opacity: 0.7, ...add }),
    coreMat: new THREE.SpriteMaterial({ color: 0xffffff, opacity: 1, ...add }),
    smokeMat: new THREE.SpriteMaterial({ map: puff, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
    chip: new THREE.BoxGeometry(1, 1, 1),
    chipMat: new THREE.MeshLambertMaterial({ color: 0x3a2a1c }),
    emberMat: new THREE.MeshBasicMaterial({ color: 0xff9a40, fog: false }),
  };
  return BLAST_KIT;
}
function keepBlast(rt) {
  const F = rt.flags, W = rt.world, K = blastKit();
  if (F.blast) return;
  const x = KEEP_AT.x, z = KEEP_AT.z, y = W.heightAt(x, z) + KEEP_AT.up;
  const root = new THREE.Group();
  // 上の階の幅（3.8）ほどの炎を、小さな玉五つで作る。ずれと膨らみで丸い板の輪郭を残さない。
  const flames = [], core = new THREE.Sprite(K.coreMat.clone());
  const lobes = [[0, 0.2, 0, 3], [-0.65, 0.55, 0.2, 2.5], [0.7, 0.35, -0.25, 2.6], [-0.15, 1, -0.6, 2.3], [0.3, -0.4, 0.6, 2.4]];
  for (const [dx, dy, dz, size] of lobes) {
    const m = new THREE.Sprite(K.fireMat.clone());
    m.position.set(x + dx, y + dy, z + dz); m.scale.setScalar(size);
    flames.push({ m, dx, dy, dz, size }); root.add(m);
  }
  core.position.set(x, y + 0.2, z);
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Sprite(K.smokeMat.clone());
    p.position.set(x + (Math.random() - 0.5) * 2, y + 0.5, z + (Math.random() - 0.5) * 2); p.scale.setScalar(0.1);
    puffs.push({ m: p, vx: (Math.random() - 0.5) * 1.6, vy: 2.2 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 1.6, s: 2.2 + Math.random() * 1.6 });
    root.add(p);
  }
  // 板・瓦の破片（暗い木）と火の粉（光る）
  const N = 36, E = 18;
  const chips = new THREE.InstancedMesh(K.chip, K.chipMat, N), embers = new THREE.InstancedMesh(K.chip, K.emberMat, E);
  chips.frustumCulled = embers.frustumCulled = false;
  const bits = [];
  for (let i = 0; i < N + E; i++) {
    const a = Math.random() * Math.PI * 2, up = 0.35 + Math.random() * 0.9, sp = (i < N ? 7 : 10) + Math.random() * 9;
    bits.push({ x, y: y + (Math.random() - 0.3), z, vx: Math.cos(a) * sp * (1 - up * 0.5), vy: sp * up + 3, vz: Math.sin(a) * sp * (1 - up * 0.5),
      rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 14,
      sx: i < N ? 0.25 + Math.random() * 0.6 : 0.12, sy: i < N ? 0.05 + Math.random() * 0.08 : 0.12, sz: i < N ? 0.2 + Math.random() * 0.35 : 0.12, rest: false });
  }
  root.add(core, chips, embers);
  rt.scene.add(root);
  const B = F.blast = { t: 0, root, flames, core, puffs, chips, embers, bits, N, E, x, y, z };
  const o3 = new THREE.Object3D();
  const step = () => {
    const dt = 0.033;
    B.t += dt;
    const t = B.t;
    // 小さな炎が広がりながら薄れ、一秒以内に黒煙へ移る。白黄の芯は短い閃きだけ。
    const spread = 1 - Math.exp(-t * 5), fadeFire = Math.max(0, 1 - t / 0.95);
    for (const f of flames) {
      f.m.scale.setScalar(f.size * (1 + spread * 0.45));
      f.m.position.set(x + f.dx * (1 + spread), y + f.dy * (1 + spread * 0.7) + t * 0.9, z + f.dz * (1 + spread));
      f.m.material.opacity = 0.7 * fadeFire * fadeFire;
      f.m.visible = f.m.material.opacity > 0.01;
    }
    core.scale.setScalar(1.8 + spread * 0.7); core.material.opacity = Math.max(0, 1 - t / 0.35);
    core.visible = core.material.opacity > 0.01;
    for (const p of puffs) {
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.vy *= 0.985;
      p.m.scale.setScalar(Math.min(p.s * 3, 0.5 + t * p.s * 1.4));
      p.m.material.opacity = Math.max(0, 0.85 * Math.min(1, t / 0.65) * (1 - t / 9));
    }
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i];
      if (!b.rest) {
        b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt;
        const g = W.heightAt(b.x, b.z) + 0.04;
        if (b.y < g) { b.y = g; b.rest = true; }
      }
      o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.rest ? 0 : b.rx, b.ry, 0);
      const fade = i >= N ? Math.max(0.001, 1 - t / 2.6) : 1;
      o3.scale.set(b.sx * fade, b.sy * fade, b.sz * fade); o3.updateMatrix();
      (i < N ? chips : embers).setMatrixAt(i < N ? i : i - N, o3.matrix);
    }
    chips.instanceMatrix.needsUpdate = true; embers.instanceMatrix.needsUpdate = true;
    if (t < 10) rt.after(dt, step);
    else { for (const p of puffs) root.remove(p.m); for (const f of flames) root.remove(f.m); root.remove(core, embers); }
  };
  step();
  // 上の階が燃え続ける。黒煙の柱を二本
  F.keepFire = W.addFire(x, z, { size: 2.2, h: KEEP_AT.up - 0.6, blackSmoke: true });
  W.addSmokeColumn(x, y + 2, z, { size: 2.6, black: true });
  W.addSmokeColumn(x + 1.5, y + 1, z - 1, { size: 2, black: true });
  if (rt.army) rt.army.playFar('tenshuBlast', { x, y, z }, 1); else sfx('tenshuBlast', 1);
  rt.player?.addShake?.(0.4);
}

function boardRoom(rt, q) {
  const y = rt.world.heightAt(q.x, q.z), parts = [], details = [], stones = [], H = 2.6, high = true;
  const lattice = high && ['goten', 'nagaya', 'bansho'].includes(q.kind), windowW = Math.min(1.4, q.d - 1);
  let detail = false;
  const tint = (g, hex, yy, wall = false) => {
    if (!high) return;
    const p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color(hex);
    const seed = Math.sin(q.x * 3.1 + q.z * 1.7) * .035;
    for (let i = 0; i < p.count; i++) {
      const damp = wall ? Math.max(0, 1 - (yy + p.getY(i)) / .85) * .3 : 0;
      const f = 1 + seed - damp;
      colors[i * 3] = c.r * f; colors[i * 3 + 1] = c.g * f; colors[i * 3 + 2] = c.b * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  };
  const box = (x, yy, z, w, h, d, rot = 0, tone = null) => {
    const g = ROOM_BOX.clone().scale(w, h, d), uv = g.attributes.uv, normal = g.attributes.normal;
    // 床も壁も木目を同じ大きさで貼り、広い板を引き伸ばした平面にしない。
    for (let i = 0; i < uv.count; i++) {
      const side = Math.abs(normal.getX(i)) > 0.5, top = Math.abs(normal.getY(i)) > 0.5;
      const u = uv.getX(i), v = uv.getY(i);
      // 板葺きの木目は棟から軒へ。壁の縦板とは向きを変える。
      if (high && tone && top) uv.setXY(i, v * d / 3, u * w / 3);
      else uv.setXY(i, u * (side ? d : w) / 3, v * (top ? d : h) / 3);
    }
    tint(g, tone ?? 0x9a8b76, yy, tone === null);
    g.rotateX(rot); g.translate(q.x + x, y + yy, q.z + z); (detail ? details : parts).push(g);
  };
  // 板屋根は軒から棟まで壁の上へ載せ、妻をふさぐ。細い押縁だけ遠景で省く。
  const roof = (w, d, eave, pitch) => {
    const half = (d + 1.2) / 2, cy = eave + half * Math.tan(pitch) / 2 + .08;
    for (const side of [-1, 1]) box(0, cy, side * half / 2, w + 1.2, .1, half / Math.cos(pitch), side * pitch, 0x8b897c);
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, d / 2 * Math.tan(pitch)); shape.closePath();
    for (const side of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: false, steps: 1, curveSegments: 1 });
      // 箱と同じ索引付きの形へそろえてから結合する。
      g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      tint(g, 0x9a8b76, eave);
      g.rotateY(Math.PI / 2); g.translate(q.x + side * w / 2 - .07, y + eave + .08 + .6 * Math.tan(pitch), q.z); parts.push(g);
    }
    box(0, eave + half * Math.tan(pitch) + .16, 0, w + 1.4, .14, .18, 0, 0x514c40);
    detail = true;
    for (const side of [-1, 1]) {
      // 薄板を軒から棟へ重ねた葺き段。遠くは下の一枚屋根だけに戻す。
      const rows = Math.ceil(half / .5), step = half / rows;
      for (let i = 0; i < rows; i++) {
        const t = (i + .5) / rows;
        box(0, eave + half * (1 - t) * Math.tan(pitch) + .14,
          side * half * t, w + 1.2, .045, (step + .07) / Math.cos(pitch), side * pitch,
          i === rows - 1 ? 0x555a4b : i % 3 === 1 ? 0x827565 : 0x969183);
      }
      for (let x = -w / 2; x <= w / 2; x += .65) box(x, cy + .105, side * half / 2, .035, .035, half / Math.cos(pitch), side * pitch);
      for (const t of [.35, .78]) {
        const yy = eave + half * (1 - t) * Math.tan(pitch) + .23;
        box(0, yy, side * half * t, w + 1.3, .09, .1);
        // 押さえ木に沿う少数の平たい自然石。屋根の左右で間隔と大きさをずらす。
        for (const sx of [-1, 1]) stones.push([sx * w * .28 + side * .12, yy + .12,
          side * half * t, .18 + t * .08, .1, .15 + (sx === side ? .05 : 0)]);
      }
    }
    detail = false;
  };
  box(0, high ? .24 : .15, 0, q.w, high ? .12 : .3, q.d);
  // 描画格子の斜面は建物の途中も横切る。四辺とも二歩以内の間隔で束を下ろし、
  // 長屋の端や側面を空中へ張り出させない。既存の木材へ結合し、描画回数は増やさない。
  const support = (x, z) => {
    const bottom = rt.world.heightAt(q.x + x, q.z + z) - y - .12, top = .18;
    if (bottom < top) box(x, (bottom + top) / 2, z, .32, top - bottom, .32, 0, high ? 0x4c493d : null);
  };
  const halfW = q.w / 2 - .25, halfD = q.d / 2 - .25;
  const across = Math.max(1, Math.ceil(halfW * 2 / 1.5)), along = Math.max(1, Math.ceil(halfD * 2 / 1.5));
  for (const side of [-1, 1]) {
    for (let i = 0; i <= across; i++) support(-halfW + halfW * 2 * i / across, side * halfD);
    for (let i = 1; i < along; i++) support(side * halfW, -halfD + halfD * 2 * i / along);
  }
  box(0, H / 2 + 0.2, -q.d / 2, q.w, H, 0.14);
  for (const side of [-1, 1]) {
    if (lattice) {
      // 写真の屋敷の格子窓。板壁自体を割り、暗い窓の絵を貼るだけにしない。
      for (const [a, b, low, top] of facePanels(q.d, H, [{ t0: -windowW / 2, t1: windowW / 2, y0: .9, y1: 1.9 }])) {
        box(side * q.w / 2, .2 + (low + top) / 2, (a + b) / 2, .14, top - low, b - a);
      }
      for (const yy of [1.08, 2.12]) box(side * (q.w / 2 + .08), yy, 0, .12, .1, windowW + .2);
      for (let i = 0; i <= 6; i++) box(side * (q.w / 2 + .08), 1.6, -windowW / 2 + windowW * i / 6, .08, 1, .045);
      // 上へ跳ね上げた板戸と支え。軒下に収まり、歩く当たりは増やさない。
      box(side * (q.w / 2 + .32), 2.22, 0, .65, .07, windowW + .15, 0, 0x8b897c);
    } else box(side * q.w / 2, H / 2 + 0.2, 0, 0.14, H, q.d);
    box(side * (q.w + 1.6) / 4, H / 2 + 0.2, q.d / 2, (q.w - 1.6) / 2, H, 0.14);
    if (q.keep && !high) {
      for (const sx of [-1, 1]) box(sx * (q.w + 5.4) / 4, H + 0.45, side * (q.d + 1.2) / 4, (q.w - 3) / 2, 0.1, (q.d + 1.2) / (2 * Math.cos(0.3)), side * 0.3, high ? 0x8b897c : null);
      box(0, H + 0.15, side * (q.d + 4.6) / 4, 4.2, 0.1, (q.d - 2.2) / (2 * Math.cos(0.3)), side * 0.3, high ? 0x8b897c : null);
    } else if (!high) box(0, H + 0.45, side * (q.d + 1.2) / 4, q.w + 1.2, 0.1, (q.d + 1.2) / (2 * Math.cos(0.3)), side * 0.3);
  }
  if (high && !q.keep) roof(q.w, q.d, H + .2, q.kind === 'hondo' ? .45 : .32);
  if (high && q.keep) {
    // 望楼の下屋は上階の四面へ取り付く寄棟。分かれた長方形の屋根の間に隙間を残さない。
    // 形が確定していない天守の推定。外周・床・戸口は動かさず、屋根だけをつなぐ。
    const outer = [[-q.w / 2 - .6, -q.d / 2 - .6], [q.w / 2 + .6, -q.d / 2 - .6],
      [q.w / 2 + .6, q.d / 2 + .6], [-q.w / 2 - .6, q.d / 2 + .6]];
    const inner = [[-1.9, -1.6], [1.9, -1.6], [1.9, 1.6], [-1.9, 1.6]];
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4, a = outer[side], b = outer[next], c = inner[next], d = inner[side];
      const p = [a[0], 2.9, a[1], b[0], 2.9, b[1], c[0], 4.14, c[1], d[0], 4.14, d[1]];
      const g = new THREE.BufferGeometry();
      // 厚みのある四枚の台形を同じ隅棟で合わせ、上階の板壁へ差し込む。
      g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...p.map((v, i) => i % 3 === 1 ? v - .1 : v)], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, (_, i) => {
        const k = i % 4; return [p[k * 3] / 3, p[k * 3 + 2] / 3];
      }).flat(), 2));
      g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7,
        0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
      g.computeVertexNormals(); tint(g, side % 2 ? 0x969183 : 0x8b897c, 0);
      g.translate(q.x, y, q.z); parts.push(g);
      // 葺き段と押さえ木は台形の幅へ縮め、隅棟から隣の屋根へ突き抜けない。
      detail = true;
      const cross = side % 2 === 1;
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const topSpan = Math.hypot(c[0] - d[0], c[1] - d[1]);
      const run = Math.hypot((a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2);
      const pitch = Math.atan2(1.24, run) * (side === 0 || side === 3 ? -1 : 1);
      for (const t of [.2, .4, .6, .8]) {
        const xx = (a[0] + b[0]) / 2 * (1 - t) + (c[0] + d[0]) / 2 * t;
        const zz = (a[1] + b[1]) / 2 * (1 - t) + (c[1] + d[1]) / 2 * t;
        const length = span * (1 - t) + topSpan * t;
        const rail = ROOM_BOX.clone().scale(length, .055, .09);
        rail.rotateX(pitch); if (cross) rail.rotateY(Math.PI / 2);
        tint(rail, t === .4 || t === .8 ? 0x514c40 : 0x827565, 0);
        rail.translate(q.x + xx, y + 2.97 + 1.24 * t, q.z + zz); details.push(rail);
        if (t === .4 || t === .8) for (const sx of [-1, 1]) stones.push([
          xx + (cross ? 0 : sx * length * .27), 3.1 + 1.24 * t,
          zz + (cross ? sx * length * .27 : 0), .24, .11, .19]);
      }
      detail = false;
    }
  }
  box(0, 2.6, q.d / 2, 1.6, 0.4, 0.14);
  // 隅柱・戸口の柱・貫と屋根の押さえ木（大和の板葺き小屋として推定）。
  for (const x of [-q.w / 2, q.w / 2, -0.8, 0.8]) box(x, H / 2 + 0.2, q.d / 2, 0.16, H, 0.2);
  for (const side of [-1, 1]) {
    if (lattice) {
      for (const end of [-1, 1]) box(side * q.w / 2, 1.45, end * (q.d + windowW) / 4, .2, .12, (q.d - windowW) / 2);
    } else box(side * q.w / 2, 1.45, 0, 0.2, 0.12, q.d);
    if (!high) for (const x of [-q.w / 3, 0, q.w / 3]) box(x, H + 0.52, side * (q.d + 1.2) / 4, 0.1, 0.1, (q.d + 1.2) / (2 * Math.cos(0.3)), side * 0.3);
  }
  if (high) {
    detail = true;
    for (let x = -q.w / 2 + .4; x < q.w / 2; x += .55) {
      box(x, 1.5, -q.d / 2 - .08, .045, H - .1, .045);
      if (Math.abs(x) > .95) box(x, 1.5, q.d / 2 + .08, .045, H - .1, .045);
    }
    for (const side of [-1, 1]) for (let z = -q.d / 2 + .4; z < q.d / 2; z += .55) {
      if (lattice && Math.abs(z) < windowW / 2 + .08) continue;
      box(side * (q.w / 2 + .08), 1.5, z, .045, H - .1, .045);
    }
    // 細い板の押縁と、屋敷を支える太い柱・足固め・桁を分ける。
    // 春日山の長屋のような軸組。格子窓と中央の戸口には材を渡さない。
    const wallBays = Math.ceil(q.w / 1.8);
    for (let i = 0; i <= wallBays; i++) {
      const px = -q.w / 2 + q.w * i / wallBays;
      box(px, 1.5, -q.d / 2 - .1, .14, H, .16, 0, 0x514b3e);
      if (Math.abs(px) > 1) box(px, 1.5, q.d / 2 + .1, .14, H, .16, 0, 0x514b3e);
    }
    for (const yy of [.4, 2.7]) {
      box(0, yy, -q.d / 2 - .1, q.w + .2, .15, .16, 0, 0x514b3e);
      for (const side of [-1, 1]) {
        box(side * (q.w + 1.6) / 4, yy, q.d / 2 + .1, (q.w - 1.6) / 2, .15, .16, 0, 0x514b3e);
        box(side * (q.w / 2 + .1), yy, 0, .16, .15, q.d, 0, 0x514b3e);
      }
    }
    const sideBays = Math.ceil(q.d / 1.8);
    for (const side of [-1, 1]) for (let i = 0; i <= sideBays; i++) {
      const pz = -q.d / 2 + q.d * i / sideBays;
      if (lattice && Math.abs(pz) < windowW / 2 + .12) continue;
      box(side * (q.w / 2 + .1), 1.5, pz, .16, H, .14, 0, 0x514b3e);
    }
    detail = false;
    // 主殿と番所に柱で支える庇。戸口と通り道の中央は空ける。
    if (['goten', 'bansho', 'nagaya'].includes(q.kind)) {
      box(0, 2.25, q.d / 2 + .65, q.w + .5, .09, 1.5, .18, 0x8b897c);
      // 長い庇を両端だけで飛ばさず、写真の長屋のように二間弱ごとに受ける。
      // 正面中央の二歩は戸口と参入路に残す。柱は既存の縁板の端に収める。
      const bays = Math.max(1, Math.ceil((q.w - .5) / 2));
      for (let i = 0; i <= bays; i++) {
        const px = -(q.w / 2 - .25) + (q.w - .5) * i / bays;
        if (Math.abs(px) < 1) continue;
        box(px, 1.1, q.d / 2 + 1.25, .12, 2.2, .12);
        detail = true;
        box(px, 1.88, q.d / 2 + .94, .09, .1, .85, .65, 0x625643);
        detail = false;
      }
      box(0, 2.08, q.d / 2 + 1.25, q.w - .25, .14, .16, 0, 0x514b3e);
      // 庇の下の縁板と束。戸口中央と室内への踏み込みは空ける。
      detail = true;
      // 一枚の灰色の庇を、棟側から軒へ流す薄い板と褪せの違いで割る。
      // 下地は遠景に残し、近くの葺き板だけ既存の細部と一緒に結合する。
      const canopyBoards = Math.ceil((q.w + .5) / .4), canopyStep = (q.w + .5) / canopyBoards;
      for (let i = 0; i < canopyBoards; i++) {
        box(-(q.w + .5) / 2 + (i + .5) * canopyStep, 2.31 + i % 3 * .006,
          q.d / 2 + .65, canopyStep - .012, .035, 1.5, .18,
          i % 7 === 2 ? 0x8a7358 : i % 3 === 0 ? 0x62665a : 0x7c7768);
      }
      for (const side of [-1, 1]) box(side * (q.w / 2 + .25), 2.26,
        q.d / 2 + .65, .09, .13, 1.56, .18, 0x514b3e);
      // 写真の庇は細い垂木を並べ、端の柱を斜めの控えで桁へつなぐ。
      for (let x = -q.w / 2; x <= q.w / 2 + .01; x += .6) {
        box(x, 2.16, q.d / 2 + .65, .065, .1, 1.55, .18, 0x514b3e);
      }
      for (const side of [-1, 1]) {
        box(side * (q.w + 1.8) / 4, .23, q.d / 2 + .55, (q.w - 1.8) / 2, .12, .9);
        box(side * (q.w / 2 - .25), .08, q.d / 2 + .85, .18, .24, .18);
      }
      detail = false;
    }
  }
  const levels = [{ y: y + 0.3, w: q.w - 0.14, d: q.d - 0.14, h: H }];
  if (q.keep) {
    // 広い下屋の上に小さな望楼。白壁・石垣の台・鯱・層塔は付けない。
    const w = 3.8, d = 3.2, floor = 4.1, h = 2.4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * w / 2, floor / 2, sz * d / 2, 0.16, floor, 0.16);
    for (const side of [-1, 1]) {
      if (high) {
        // 望楼の四面に実際の窓を空け、板の箱の姿を崩す。
        for (const [bottom, tall] of [[0, .9], [1.9, .5]]) {
          box(0, floor + bottom + tall / 2, side * d / 2, w, tall, .14);
          box(side * w / 2, floor + bottom + tall / 2, 0, .14, tall, d);
        }
        for (const end of [-1, 1]) {
          box(end * (w / 2 - .35), floor + 1.4, side * d / 2, .7, 1, .14);
          box(side * w / 2, floor + 1.4, end * (d / 2 - .35), .14, 1, .7);
        }
      } else {
        box(0, floor + h / 2, side * d / 2, w, h, .14);
        box(side * w / 2, floor + h / 2, 0, .14, h, d);
        box(0, floor + h + .45, side * (d + 1.2) / 4, w + 1.2, .12, (d + 1.2) / (2 * Math.cos(.38)), side * .38);
      }
      box(0, floor + 0.8, side * (d + 0.8) / 2, w + 1, 0.1, 0.1);
      box(side * (w + 0.8) / 2, floor + 0.8, 0, 0.1, 0.1, d + 1);
    }
    if (high) roof(w, d, floor + h, .38);
    levels.push({ y: y + floor + 0.08, w: w - 0.14, d: d - 0.14, h });
  }
  const naka = addInterior(rt.world, { ...q, team: 1,
    wins: () => lattice ? [-1, 1].map((s) => ({ face: 'x', s, t: 0, w: windowW, y0: .8, y1: 1.8 })) : [],
    levels, door: { side: 1, lx: 0, w: 1.4 }, approach: { pad: 0.35, len: 1.2 }, oku: 0 });
  if (q.keep) for (const [x0, x1, z0, z1] of naka.levels[1].pieces) box((x0 + x1) / 2, levels[1].y - y - 0.08, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0);
  const roomMat = high ? ROOM_WORN_MAT : ROOM_MAT;
  const mesh = new THREE.Mesh(mergeGeometries(parts), roomMat); mesh.castShadow = true; mesh.receiveShadow = true;
  // 自作の板壁・屋根も視点を止める。外を歩く本人の背後へ壁が入り込むのを防ぐ。
  mesh.userData.camBlock = true; mesh.userData.naka = naka; rt.scene.add(mesh);
  if (details.length) {
    const geo = mergeGeometries(details); geo.translate(-q.x, -y, -q.z);
    const lod = new THREE.LOD(), near = new THREE.Mesh(geo, roomMat);
    near.receiveShadow = true; lod.position.set(q.x, y, q.z);
    const close = new THREE.Group(); close.add(near);
    if (stones.length) {
      const ballast = new THREE.InstancedMesh(ROOF_STONE, STEP_MAT, stones.length), dummy = new THREE.Object3D();
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, sz, w, h, d] = stones[i];
        dummy.position.set(sx, sy, sz); dummy.scale.set(w, h, d); dummy.rotation.y = i * 1.7;
        dummy.updateMatrix(); ballast.setMatrixAt(i, dummy.matrix);
      }
      ballast.castShadow = ballast.receiveShadow = true; close.add(ballast);
    }
    lod.addLevel(close, 0); lod.addLevel(new THREE.Group(), 85); mesh.add(lod);
    for (const g of details) g.dispose();
  }
  for (const g of parts) g.dispose();
  return { mesh, naka };
}

// 兵糧小屋の裏の槍架けと積み材。配置は推定。道と戦う平場の当たりは増やさない。
function ridgeEquipment(rt) {
  const W = rt.world, frames = [], shafts = [], heads = [];
  for (const [x, z] of [[RIDGE3.x + 5, RIDGE3.z - 2.7], [RIDGE4.x + 5, RIDGE4.z - 2.7], [YASHIKI.x + 11, YASHIKI.z + 2.7]]) {
    const y = W.heightAt(x, z);
    if (Math.abs(W.heightAt(x - 1.2, z) - y) > .5 || Math.abs(W.heightAt(x + 1.2, z) - y) > .5) continue;
    for (const side of [-1, 1]) frames.push([x + side * 1.1, y + .8, z, .12, 1.9, .12]);
    frames.push([x, y + 1.5, z, 2.5, .12, .12]);
    for (let i = 0; i < 5; i++) {
      const px = x - .85 + i * .42;
      shafts.push([px, y + 1.8, z + .18, .035, 3.6, .035, -.09]);
      heads.push([px, y + 3.7, z + .35, .07, .3, .07, -.09]);
    }
    for (let i = 0; i < 4; i++) shafts.push([x, y + .12 + Math.floor(i / 2) * .2, z - .5 - i % 2 * .22, .1, 2.8, .1, Math.PI / 2]);
  }
  const dummy = new THREE.Object3D();
  const put = (geo, mat, items) => {
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      const [x, y, z, sx, sy, sz, rot = 0] = items[i];
      dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rot === Math.PI / 2 ? 0 : rot, 0, rot === Math.PI / 2 ? rot : 0);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true; rt.scene.add(mesh); W.viewCull([mesh], 0);
  };
  put(ROOM_BOX, ROOM_MAT, frames);
  put(new THREE.CylinderGeometry(1, 1, 1, 5), ROOM_MAT, shafts);
  put(new THREE.ConeGeometry(1, 1, 4), STEP_MAT, heads);
}

// 夜攻めの備え。物の種類は本の野戦兵器・清洲の裏方小屋を参考にした推定配置。
// 道・戸口・戦う中央を空け、小屋の裏と郭の端だけに置く。当たりも実兵も増やさない。
function siegeStores(rt) {
  const W = rt.world;
  const box = ROOM_BOX, pole = new THREE.CylinderGeometry(1, 1, 1, 5);
  const ring = new THREE.TorusGeometry(1, .035, 3, 8);
  const pot = new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: woodTex() });
  const pose = new THREE.Object3D(), color = new THREE.Color();
  let bambooKit = null;
  // 一地点一束で描き、遠くは竹束の輪郭と屋根だけ。細い縄・節・薪は近くでだけ送る。
  const site = (x, z, kind) => {
    const y = W.heightAt(x, z), coarse = [], detail = [];
    if (kind === 'bamboo' && bambooKit) {
      const copy = bambooKit.clone(); copy.position.set(x, y, z); rt.scene.add(copy); return;
    }
    const footAt = (dx, dz) => W.heightAt(x + dx, z + dz) - y;
    const add = (parts, geo, tint, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      const g = geo.clone();
      pose.position.set(px, py, pz); pose.scale.set(sx, sy, sz); pose.rotation.set(rx, ry, rz);
      pose.updateMatrix(); g.applyMatrix4(pose.matrix);
      const a = new Float32Array(g.attributes.position.count * 3); color.setHex(tint);
      for (let i = 0; i < a.length; i += 3) { a[i] = color.r; a[i + 1] = color.g; a[i + 2] = color.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
    };
    if (kind === 'bamboo') {
      // 二束だけの控え。黄色一色の壁でなく、切口・節・二か所の縄で束ねた青竹にする。
      for (let b = 0; b < 2; b++) {
        const bx = b * .86 - .43, h = 1.65 + b * .16;
        add(coarse, pole, 0x696747, bx, h / 2, 0, .38, h, .38);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, px = bx + Math.cos(a) * .34, pz = Math.sin(a) * .34;
          const ph = h + (i % 3 - 1) * .045;
          add(detail, pole, i % 2 ? 0x8a8854 : 0x657044, px, ph / 2, pz, .075, ph, .075);
          add(detail, pole, 0xb5a477, px, ph + .008, pz, .067, .018, .067);
          for (const yy of [.36, .86, 1.35]) add(detail, pole, 0x9a9764, px, yy, pz, .083, .028, .083);
        }
        for (const yy of [.5, 1.18]) add(detail, ring, 0x51432f, bx, yy, 0, .44, .44, .44, Math.PI / 2);
      }
    } else if (kind === 'shelter') {
      // 幕囲いの脇の板葺き陣小屋。南は開け、兵糧と運搬具を雨露から守る。
      const rise = Math.max(0, ...[-1.7, 1.7].flatMap(dx => [-1.1, 1.1].map(dz => footAt(dx, dz))));
      for (const dx of [-1.7, 1.7]) for (const dz of [-1.1, 1.1]) {
        const foot = footAt(dx, dz);
        add(coarse, pole, 0x60503b, dx, (foot + rise + 2.35) / 2, dz, .085, rise + 2.35 - foot, .085);
      }
      for (const dz of [-1.1, 1.1]) add(coarse, box, 0x69563c, 0, rise + 2.28, dz, 3.9, .13, .13);
      for (const side of [-1, 1]) {
        add(coarse, box, 0x726451, 0, rise + 2.57, side * .66, 4.1, .10, 1.48, side * .3);
        for (let i = 0; i < 10; i++) add(detail, box, i % 2 ? 0x83755f : 0x625844,
          -1.85 + i * .41, rise + 2.63, side * .66, .032, .035, 1.48, side * .3);
        add(detail, pole, 0x574a37, 0, rise + 2.74, side * .68, .055, 4.25, .055, 0, 0, Math.PI / 2);
      }
      for (let i = 0; i < 7; i++) {
        const px = -1.53 + i * .51, foot = footAt(px, -1.1), top = rise + 2.15;
        add(detail, box, i % 2 ? 0x6e604a : 0x81745b, px, (foot + top) / 2, -1.1, .49, top - foot, .055);
      }
      // 縄を掛けた木箱と担ぎ棒。戦国の山道なので車輪付き攻城具は置かない。
      for (let i = 0; i < 3; i++) {
        const px = -.9 + i * .75, foot = footAt(px, -.45);
        add(coarse, box, 0x79684c, px, foot + .3, -.45, .67, .6, .75);
        for (const dx of [-.22, .22]) add(detail, box, 0x4e4231, px + dx, foot + .31, -.45, .035, .63, .79);
      }
      for (const dx of [-1.3, 1.3]) {
        const foot = footAt(dx, .5), top = rise + .12;
        add(detail, box, 0x514430, dx, (foot + top) / 2, .5, .12, top - foot, .65);
      }
      for (let i = 0; i < 3; i++) add(detail, pole, 0x887149, .2, rise + .17 + i * .1, .5, .045, 3.6, .045, 0, 0, Math.PI / 2);
    } else {
      // 既存の焚火の上に鍋。灯り・炎・煙の仕組みは共用し、照明は増やさない。
      for (const dx of [-.75, .75]) {
        const foot = footAt(dx, 0);
        add(coarse, pole, 0x60503c, dx, (foot + 1.64) / 2, 0, .055, 1.64 - foot, .055);
      }
      add(coarse, pole, 0x60503c, 0, 1.62, 0, .06, 1.8, .06, 0, 0, Math.PI / 2);
      add(detail, pole, 0x39362e, 0, 1.27, 0, .023, .65, .023);
      add(coarse, pot, 0x302e28, 0, .94, 0, .43, .43, .43);
      add(detail, ring, 0x4b4638, 0, .94, 0, .43, .43, .43, Math.PI / 2);
      for (let i = 0; i < 5; i++) add(detail, pole, 0x67533c, 1.25, footAt(1.25, -.3) + .08 + Math.floor(i / 3) * .14,
        -.5 + (i % 3) * .17, .07, .9, .07, 0, 0, Math.PI / 2);
    }
    const root = new THREE.Group(); root.position.set(x, y, z);
    const put = (parts) => {
      const mesh = new THREE.Mesh(mergeGeometries(parts), mat); mesh.receiveShadow = true;
      for (const g of parts) g.dispose();
      return mesh;
    };
    const silhouette = put(coarse), fine = put(detail);
    const near = new THREE.Mesh(mergeGeometries([silhouette.geometry, fine.geometry]), mat);
    near.receiveShadow = true; fine.geometry.dispose();
    const lod = new THREE.LOD(); lod.userData.noMerge = true; lod.addLevel(near, 0);
    lod.addLevel(new THREE.Mesh(silhouette.geometry, mat), 48);
    lod.addLevel(new THREE.Group(), 125); root.add(lod); rt.scene.add(root);
    if (kind === 'bamboo') bambooKit = root;
  };
  for (const [x, z] of [[14, GATE.z - 10], [16, GATE.z - 2], [RIDGE1.x - 10, RIDGE1.z - 3], [RIDGE3.x - 8, RIDGE3.z]]) site(x, z, 'bamboo');
  site(-26, 140, 'shelter');
  site(-20, 124, 'cook');
  W.addSmokeColumn(-20, W.heightAt(-20, 124) + 1, 124, { size: .4 });
  pole.dispose(); ring.dispose(); pot.dispose();
}

// この山だけ地面の格子を細分する。歩行も描く三角形の面へ合わせる。
// 草・土・岩の共通材質と属性は再利用し、準備時に一度だけ組み直す。
function ridgeTerrain(...a) { return drainSteps(ridgeTerrainK(...a)); }
function* ridgeTerrainK(W) {
  const old = W.terrain.geometry, nx = old.parameters.widthSegments, nz = old.parameters.heightSegments;
  // 低画質の描画格子は歩行格子より粗い。元の面の幅から読み、山の端まで覆う。
  const stepX = old.parameters.width / nx, stepZ = old.parameters.height / nz;
  const xs = [], zs = [];
  for (let i = 0; i <= nx; i++) {
    yield 1; const x = -W.half + i * stepX; xs.push(x);
    if (i < nx && Math.abs(x) < 140) xs.push(x + stepX / 2);
  }
  for (let j = 0; j <= nz; j++) {
    yield 1; const z = -W.half + j * stepZ; zs.push(z);
    if (j < nz && z > YASHIKI.z - 26 && z < 30) zs.push(z + stepZ / 2);
  }
  const oldHeight = W.heightAt.bind(W), heights = new Float32Array(xs.length * zs.length);
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
    const x = xs[i], z = zs[j];
    heights[j * xs.length + i] = height(x, z);
  }
  HEIGHT_MEMO = null; HEIGHT_MEMO_SEALED = true;   // 読み込みの後は覚えない（記憶を持ち続けない）
  // 切岸の中の孤立した高い頂点は細い三角になる。道と建物を避け、周囲へ丸くなじませる。
  yield 1; const sourceHeights = heights.slice(), stride = xs.length;
  for (let j = 1; j < zs.length - 1; j++) for (let i = 1; i < xs.length - 1; i++) {
    if (Math.abs(xs[i]) > 140 || zs[j] < YASHIKI.z - 26 || zs[j] > 30) continue;
    const k = j * stride + i, h = sourceHeights[k];
    const rim = Math.max(sourceHeights[k - 1], sourceHeights[k + 1], sourceHeights[k - stride], sourceHeights[k + stride]);
    if (h > rim + 3 && stoneSpace(xs[i], zs[j])) heights[k] = rim + 1;
  }
  // 描く格子と歩く格子を共有する。細い道へ粗い格子の崖が被さらないようにする。
  const findCell = (list, v) => {
    let lo = 0, hi = list.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= v) lo = m; else hi = m; }
    return lo;
  };
  W.heightAt = (x, z) => {
    if (x < xs[0] || x > xs[xs.length - 1] || z < zs[0] || z > zs[zs.length - 1]) return oldHeight(x, z);
    const i = findCell(xs, x), j = findCell(zs, z), a = j * xs.length + i;
    const tx = (x - xs[i]) / (xs[i + 1] - xs[i]), tz = (z - zs[j]) / (zs[j + 1] - zs[j]);
    const h00 = heights[a], h10 = heights[a + 1], h01 = heights[a + xs.length], h11 = heights[a + xs.length + 1];
    return tx + tz <= 1
      ? h00 + (h10 - h00) * tx + (h01 - h00) * tz
      : h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
  };
  yield 1; const g = new THREE.BufferGeometry(), count = xs.length * zs.length;
  for (const [name, attr] of Object.entries(old.attributes)) {
    if (name === 'normal') continue;
    const values = new Float32Array(count * attr.itemSize);
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], fx = (x + W.half) / stepX, fz = (z + W.half) / stepZ;
      const ix = Math.min(nx - 1, Math.floor(fx)), iz = Math.min(nz - 1, Math.floor(fz));
      const tx = fx - ix, tz = fz - iz, a = iz * (nx + 1) + ix;
      const k = (j * xs.length + i) * attr.itemSize;
      for (let n = 0; n < attr.itemSize; n++) {
        const read = (v) => attr.array[v * attr.itemSize + n];
        values[k + n] = (read(a) * (1 - tx) + read(a + 1) * tx) * (1 - tz)
          + (read(a + nx + 1) * (1 - tx) + read(a + nx + 2) * tx) * tz;
      }
      if (name === 'position') { values[k] = x; values[k + 1] = W.heightAt(x, z); values[k + 2] = z; }
      if (name === 'splat' && z < GATE.z - 10) {
        for (const q of ROAD_SEGMENTS) {
          const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
          if (Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t) < q.half) {
            values[k] = 0.04; values[k + 1] = 0.94; values[k + 2] = 0.02; break;
          }
        }
      }
    }
    g.setAttribute(name, new THREE.BufferAttribute(values, attr.itemSize));
  }
  const indices = [];
  yield 1; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const a = j * xs.length + i, b = a + xs.length;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setIndex(indices); g.computeVertexNormals();
  W.terrain.geometry = g; old.dispose();
}

// 土道は地面自身の草・土・岩の材質で描く。別の帯を重ねて三角の破片を作らない。
function ridgeSoil(rt) {
  const stones = [], roots = [], W = rt.world;
  // 平場の外の切岸にも露頭と根を置く。道・建物の当たりには加えない。
  for (let z = -216; z <= -76; z += 14) for (const side of [-1, 1]) {
    const x = side * (42 + 7 * Math.sin(z * 0.19));
    if (!stoneSpace(x, z, true) || Math.hypot(x - GATE.x, z - GATE.z) < 40) continue;
    stones.push([x, z]); roots.push([x + side * 0.8, z + 0.7, z * 0.13]);
  }
  for (const q of ROAD_SEGMENTS) {
    if (q.az < -218 || q.az > OPEN_PT[1] + 30) continue;
    const len = Math.sqrt(q.l2), nx = q.dz / len, nz = -q.dx / len;
    const n = Math.max(1, Math.ceil(len / 1.2));
    // 木と岩は道の外へ。土に半ば埋めた岩と根は当たりを増やさない。
    for (let i = 0; i < n; i += 12) {
      const t = (i + 0.5) / n, side = i % 24 ? -1 : 1;
      const x = q.ax + q.dx * t + nx * side * (ROAD_HALF + 3);
      const z = q.az + q.dz * t + nz * side * (ROAD_HALF + 3);
      if (!stoneSpace(x, z, true) || Math.hypot(x - GATE.x, z - GATE.z) < 40) continue;   // 門前の持ち場の足元に、夜に黒い箱に見える露頭を置かない（10/29 採点）
      stones.push([x, z]); roots.push([x + nx * side * 0.5, z + nz * side * 0.5, Math.atan2(q.dx, q.dz)]);
    }
  }
  const dummy = new THREE.Object3D();
  const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), STEP_MAT, stones.length);
  const rootGeo = new THREE.CylinderGeometry(0.07, 0.13, 1, 5); rootGeo.rotateZ(Math.PI / 2);
  const treeN = Math.ceil(stones.length / 3);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 4.8, 5), new THREE.MeshLambertMaterial({ color: 0x796047, map: barkTex() }), treeN);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 5.6, 6), new THREE.MeshLambertMaterial({ color: 0x384a30 }), treeN);
  const root = new THREE.InstancedMesh(rootGeo, new THREE.MeshLambertMaterial({ color: 0x806344, map: barkTex() }), roots.length);
  let planted = 0;
  const rockPoint = new THREE.Vector3(), rockVertices = rock.geometry.attributes.position;
  for (let i = 0; i < stones.length; i++) {
    const [x, z] = stones[i]; dummy.position.set(x, W.heightAt(x, z) - 0.12, z);
    dummy.rotation.set(0.08, i * 1.7, 0.06); dummy.scale.set(0.7 + i % 3 * 0.35, 0.5 + i % 4 * 0.18, 0.9); dummy.updateMatrix();
    // 中心だけで接地させると、下り側の縁が宙へ出る。準備時に下半分を土へ埋める。
    let sink = 0;
    for (let j = 0; j < rockVertices.count; j++) {
      if (rockVertices.getY(j) > -0.25) continue;
      rockPoint.fromBufferAttribute(rockVertices, j).applyMatrix4(dummy.matrix);
      sink = Math.max(sink, rockPoint.y - W.heightAt(rockPoint.x, rockPoint.z) + 0.12);
    }
    dummy.position.y -= sink; dummy.updateMatrix(); rock.setMatrixAt(i, dummy.matrix);
    if (i % 3 === 0) {
      const [rx, rz] = roots[i], tx = x + (rx - x) * 30, tz = z + (rz - z) * 30, y = W.heightAt(tx, tz);
      let near = !!W.def.clear?.(tx, tz);
      for (const q of ROAD_SEGMENTS) {
        const t = Math.max(0, Math.min(1, ((tx - q.ax) * q.dx + (tz - q.az) * q.dz) / q.l2));
        if (Math.hypot(tx - q.ax - q.dx * t, tz - q.az - q.dz * t) < 16) { near = true; break; }
      }
      if (!near) {
        dummy.rotation.set(0, i * 1.7, 0); dummy.scale.set(1, 1, 1);
        dummy.position.set(tx, y + 2.25, tz); dummy.updateMatrix(); trunk.setMatrixAt(planted, dummy.matrix);
        dummy.position.y = y + 5; dummy.updateMatrix(); crown.setMatrixAt(planted++, dummy.matrix);
      }
    }
    const [rx, rz, rot] = roots[i], dx = Math.cos(rot) * 0.7, dz = -Math.sin(rot) * 0.7;
    const ha = W.heightAt(rx - dx, rz - dz), hb = W.heightAt(rx + dx, rz + dz);
    dummy.position.set(rx, (ha + hb) / 2 + 0.04, rz);
    dummy.rotation.set(0, rot, Math.atan2(hb - ha, 1.4)); dummy.scale.set(1.4, 1, 1); dummy.updateMatrix(); root.setMatrixAt(i, dummy.matrix);
  }
  trunk.count = crown.count = planted;
  // 露頭の脇に寝かせた根の丸太は、岩と並ぶと斜面に浮いた金槌の形に見えた（10/28 資料との差の調べ）。根は描かない。
  root.count = 0;
  rock.receiveShadow = root.receiveShadow = true; rt.scene.add(rock, root, ...(SG_CONE ? [trunk, crown] : []));   // 12/30 b11：道の脇の円すいの木はやめ、戦場の本物の木（def の groves）にした。?k1756cone=1 で元
  // 固有の露頭・根・木も、共通の草木と同じく画面外の個体を束から外す。
  // 幹と葉は同じ並びで詰め、木の数や道・斜面の当たりは変えない。
  W.viewCull([rock], 0);
  W.viewCull([root], 0);
  if (SG_CONE) W.viewCull([trunk, crown], 16);
}

// 持ち場から25秒の画面の大半を占める、門から山頂へ上がる尾根の斜面（x -14〜34・z -60〜-6）を、
// 月に白く光る灰緑の一枚の板でなく、写真の土と枯れ草の肌・下草の株・露頭の石にする（10/30 採点「左上の斜面が灰緑の一枚の板に縦の筋」）。
// 描く地面（drawGroundAt）に同じ形の皮を重ね、凹凸は急な所の外へだけ出す。縁と道（緩い所）は地面の下へ潜らせ、浮かせない。準備の時だけ。
function sgHash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function sgNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = sgHash(ix, iz), b = sgHash(ix + 1, iz), c = sgHash(ix, iz + 1), d = sgHash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
// 野面の石垣・狭間の板塀の絵：白く光る置物でなく、月夜に沈む古い漆喰の灰・黒い下見板・燻し瓦・野面の石で組む（10/30 採点 点検4）。
// 絵はキャンバスで一度だけ描き（石垣・壁・瓦）、形は箱と寄棟の屋根だけ。見た目だけで当たりは持たない。
let SG_KEEP = null;
function sgKeepKit() {
  if (SG_KEEP) return SG_KEEP;
  let seed = 91; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  // 野面積み：大小の自然石を崩れた横目地の段に積み、石ごとに濃淡、目地は深い黒（継ぎ目が写る）。
  const stone = canvas(512, 512, (g, W, H) => {
    g.fillStyle = '#141311'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H;) {
      const rowH = 34 + R() * 30;
      for (let x = -R() * 40; x < W;) {
        const w = 40 + R() * 70, v = 70 + R() * 70, wm = R() * 14;
        const pts = [[x + 3 + R() * 6, y + 3 + R() * 5], [x + w - 3 - R() * 6, y + 2 + R() * 6], [x + w - 2 - R() * 5, y + rowH - 3 - R() * 6], [x + 2 + R() * 6, y + rowH - 2 - R() * 5]];
        for (const dx of [0, -W, W]) {
          g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + dx, py) : g.moveTo(px + dx, py))); g.closePath();
          const gr = g.createLinearGradient(x + dx, y, x + dx + w * .4, y + rowH);
          gr.addColorStop(0, `rgb(${v + 18 | 0},${v + 16 - wm | 0},${v + 8 - wm | 0})`); gr.addColorStop(1, `rgb(${v - 22 | 0},${v - 24 | 0},${v - 28 | 0})`);
          g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2; g.stroke();
        }
        if (R() < .35) { g.fillStyle = `rgba(52,64,38,${.25 + R() * .3})`; g.beginPath(); g.ellipse(x + w * R(), y + rowH * .7, w * .3, rowH * .2, 0, 0, 7); g.fill(); }
        x += w;
      }
      y += rowH;
    }
  });
  // 壁：上は煤けて灰になった古い漆喰（雨だれの筋）、下は黒い下見板（板の重なりの影）、その中に狭間（四角＝鉄砲・三角＝弓）と格子窓。
  const wall = canvas(512, 256, (g, W, H) => {
    const cut = H * .42;
    g.fillStyle = '#6a6761'; g.fillRect(0, 0, W, cut);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(40,38,34,${R() * .25})`; g.fillRect(R() * W, R() * cut * .4, 1 + R() * 3, cut * (.3 + R() * .7)); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(150,146,138,${R() * .12})`; g.beginPath(); g.ellipse(R() * W, R() * cut, 10 + R() * 30, 4 + R() * 10, 0, 0, 7); g.fill(); }
    for (let y = cut; y < H; y += 14) {
      g.fillStyle = `rgb(${24 + R() * 8 | 0},${22 + R() * 7 | 0},${20 + R() * 6 | 0})`; g.fillRect(0, y, W, 14);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y + 12, W, 2);
      g.fillStyle = 'rgba(90,84,74,0.18)'; g.fillRect(0, y, W, 1);
    }
    for (let x = 0; x < W; x += 64) { g.fillStyle = '#17140f'; g.fillRect(x, cut, 6, H - cut); }
    g.fillStyle = '#2a2621'; g.fillRect(0, cut - 4, W, 6);
    for (let x = 32; x < W; x += 64) {
      g.fillStyle = '#050505';
      if ((x / 64 | 0) % 2) g.fillRect(x - 7, cut + 40, 14, 14);
      else { g.beginPath(); g.moveTo(x - 8, cut + 56); g.lineTo(x + 8, cut + 56); g.lineTo(x, cut + 42); g.closePath(); g.fill(); }
    }
    for (const x of [96, 352]) {
      g.fillStyle = '#0c0b0a'; g.fillRect(x - 30, cut * .3, 60, cut * .5);
      g.fillStyle = '#3b352d'; for (let k = 0; k <= 6; k++) g.fillRect(x - 30 + k * 10, cut * .3, 3, cut * .5);
    }
  });
  // 瓦：燻し瓦の丸瓦の縦の列と段ごとの陰、苔の斑。
  const tile = canvas(256, 256, (g, W, H) => {
    g.fillStyle = '#1d1e20'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0), v = 58 + R() * 14 | 0;
      gr.addColorStop(0, '#141516'); gr.addColorStop(.45, `rgb(${v},${v + 2},${v + 6})`); gr.addColorStop(1, '#101112');
      g.fillStyle = gr; g.fillRect(x + 2, 0, 12, H);
    }
    for (let y = 0; y < H; y += 21) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y, W, 3); g.fillStyle = 'rgba(120,118,112,0.12)'; g.fillRect(0, y + 3, W, 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,96,72,${R() * .2})`; g.beginPath(); g.ellipse(R() * W, R() * H, 6 + R() * 16, 3 + R() * 6, 0, 0, 7); g.fill(); }
  });
  const mat = (map, rough) => new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });
  SG_KEEP = { stone: mat(stone, .95), wall: mat(wall, .9), tile: mat(tile, .7), wood: new THREE.MeshStandardMaterial({ color: 0x1c1915, roughness: .9 }) };
  return SG_KEEP;
}
// 寄棟の屋根：軒の四辺から棟へ（w が棟の向き）。uv は寸法に合わせ、瓦の列が屋根の大きさで伸びない。
function hipRoof(w, d, h) {
  const r = Math.max(0, (w - d) / 2), pos = [], uv = [];
  const E = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], T = [[-r, 0], [r, 0], [r, 0], [-r, 0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = E[i], b = E[j], ta = T[i], tb = T[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3, sl = Math.hypot(h, d / 2) / 3;
    const q = [[a[0], .2, a[1], 0, 0], [b[0], .2, b[1], len, 0], [tb[0], h, tb[1], len, sl], [ta[0], h, ta[1], 0, sl]];
    for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// 板塀の絵：古びた黒い縦板・押縁・腰の横桟と、狭間（四角＝鉄砲・三角＝弓）の黒い口。
let SG_HEI = null;
function sgHeiMat() {
  if (SG_HEI) return SG_HEI;
  let seed = 37; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  for (let x = 0; x < 512; x += 16) {
    const v = 30 + R() * 16 | 0; g.fillStyle = `rgb(${v + 6},${v + 2},${v - 3})`; g.fillRect(x, 0, 16, 256);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 15, 0, 1, 256);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(110,100,84,${R() * .12})`; g.fillRect(x + R() * 14, 0, 1, 256); }
  }
  for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(70,74,52,${R() * .25})`; g.beginPath(); g.ellipse(R() * 512, 230 + R() * 26, 20 + R() * 30, 6 + R() * 8, 0, 0, 7); g.fill(); }
  g.fillStyle = '#1a1612'; g.fillRect(0, 70, 512, 9); g.fillRect(0, 196, 512, 9);
  for (let x = 64; x < 512; x += 128) {
    g.fillStyle = '#030303';
    if ((x / 128 | 0) % 2) g.fillRect(x - 10, 110, 20, 20);
    else { g.beginPath(); g.moveTo(x - 11, 134); g.lineTo(x + 11, 134); g.lineTo(x, 112); g.closePath(); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  SG_HEI = new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide });
  return SG_HEI;
}
// 線 pts に沿う帯の形（左右の高さを関数で）。uv は横の長さ・縦の高さを寸法で（絵が伸びない）。
function sgBand(pts, step, at, uScale, vScale) {
  const pos = [], uv = [], idx = []; let u = 0, n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(len / step));
    for (let j = (i === 1 ? 0 : 1); j <= k; j++) {
      const x = ax + (bx - ax) * j / k, z = az + (bz - az) * j / k;
      if (n) u += Math.hypot(x - pos[pos.length - 6], z - pos[pos.length - 4]);
      const [lo, hi] = at(x, z);
      pos.push(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2]);
      uv.push(u / uScale, lo[1] / vScale, u / uScale, hi[1] / vScale);
      if (n) idx.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1);
      n++;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// 石垣の上の狭間の板塀（板と押縁・腰の横桟・狭間の口）。柱は地面から立てる。
function sgHei(rt, pts, base, h = 2.2) {
  const mat = sgHeiMat();
  const g = sgBand(pts, 1, (x, z) => { const b = base(x, z); return [[x, b - .3, z], [x, b + h, z]]; }, 4, h + .3);
  const parts = [g];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(len / 1.8));
    for (let j = 0; j <= k; j++) {
      const x = ax + (bx - ax) * j / k, z = az + (bz - az) * j / k, b = base(x, z);
      const p = new THREE.BoxGeometry(.14, h + .7, .14); p.translate(x - .1, b + (h + .7) / 2 - .5, z); parts.push(p);
    }
  }
  // 12/06 クラウドか K168：西の曲輪の肩の板塀に当たり（飾りで当たりが無く、兵も本人も板の壁を素通りした・collide_audit 信貴山）。?nok168sg で前
  if (!K168SG_OFF()) for (let i = 1; i < pts.length; i++) solidSeg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], .3);
  const capG = sgBand(pts, 1, (x, z) => { const b = base(x, z) + h; return [[x + .28, b - .1, z], [x - .28, b + .06, z]]; }, 4, 1);
  const wood = sgKeepKit().wood;
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; rt.scene.add(m);
  const posts = new THREE.Mesh(mergeGeometries(parts.slice(1)), wood); posts.castShadow = true; rt.scene.add(posts);
  const cm = new THREE.Mesh(capG, sgKeepKit().tile); cm.castShadow = true; rt.scene.add(cm);
  cm.material.side = THREE.DoubleSide;
}
// 篝火は十二基。一基ごとに二回描かず、並びの束（鉄籠と薪の二回）へ一つずつ置く（iPhone の描く回数を減らす）。炎は今までどおり addFire。
function kagaPlace(rt, W, x, z) {
  // 11/5 専門家の目：篝火は平らな所に据える。切岸の斜面の中ほどに立てない（四十五度の斜面に立つ鉄籠が浮いて見えた）。
  //   近く二歩の内で一番平らな所へ寄せ（道の真ん中へは出さない）、どこも急なら置かない。
  const slope = (px, pz) => Math.max(Math.abs(W.heightAt(px + .6, pz) - W.heightAt(px - .6, pz)), Math.abs(W.heightAt(px, pz + .6) - W.heightAt(px, pz - .6))) / 1.2;
  let best = slope(x, z), bx = x, bz = z;
  for (let r = .75; r <= 2.25 && best > .3; r += .75) for (let k = 0; k < 12; k++) {
    const px = x + Math.cos(k * Math.PI / 6) * r, pz = z + Math.sin(k * Math.PI / 6) * r, s = slope(px, pz);
    if (s < best) { best = s; bx = px; bz = pz; }
  }
  if (best > .45) return;
  x = bx; z = bz;
  // 据えられる足場が見つかってから作る。見つからない時に原点へ十六基残さない。
  let G = rt._sgKaga;
  if (!G) {
    G = rt._sgKaga = { grp: kagaribiBatch(W, Array.from({ length: 16 }, () => [0, 0])), n: 0, m: new THREE.Matrix4() };
    rt.scene.add(G.grp);
  }
  G.m.makeTranslation(x, W.heightAt(x, z), z);
  for (const im of G.grp.children) { im.setMatrixAt(G.n, G.m); }
  G.n++;
  for (const im of G.grp.children) { im.count = G.n; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
  W.addFire(x, z, { torch: true, h: 1.35 });
}
function slopeSkin(...a) { return drainSteps(slopeSkinK(...a)); }
function* slopeSkinK(rt) {
  const W = rt.world, H = (x, z) => drawGroundAt(W, x, z);
  const skin = new THREE.MeshStandardMaterial({ map: groundDetailTex('dirt'), vertexColors: true, roughness: .97, metalness: 0 });
  // 写真の土の絵は明るさだけを使い、色は頂点の色（湿った山の土・枯れ草・苔）で決める。
  skin.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      vec3 sgPh = texture2D(map, vMapUv).rgb; float sgPl = dot(sgPh, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb *= vec3(sgPl * 1.7);
      // 10/31 手本（docs/layout-ref/shigisan/）：離れた斜面は常緑の緑が主で、紅葉の赤・橙・黄が斑に混じる。近い土と草は元のまま。
      // 11/5 専門家の目：門前の切岸（裸の土）に紅葉の赤い縞が帯で出て、塗った絵に見えた。森の色は遠い斜面だけ・紅葉は淡い斑に。
      float sgFar = smoothstep(30.0, 70.0, length(vViewPosition));
      float sgCr = 0.5 + 0.5 * sin(vMapUv.x * 1.7 + sin(vMapUv.y * 1.3) * 2.6) * sin(vMapUv.y * 1.9 + vMapUv.x * 0.6);
      float sgL2 = max(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.1) * 1.3;
      vec3 sgCan = sgL2 * mix(vec3(0.50, 1.10, 0.42), vec3(0.34, 0.86, 0.40), sgPl);
      sgCan = mix(sgCan, sgL2 * vec3(1.75, 0.58, 0.24), smoothstep(0.66, 0.84, sgCr) * 0.3);
      sgCan = mix(sgCan, sgL2 * vec3(1.30, 1.05, 0.38), smoothstep(0.10, 0.0, sgCr) * 0.3);
      diffuseColor.rgb = mix(diffuseColor.rgb, sgCan, sgFar * 0.9);
      #endif`);
  };
  skin.customProgramCacheKey = () => '信貴山の斜面の皮';
  const blades = [];
  yield 1; for (let i = 0; i < 11; i++) {
    yield 1; const a = i * 2.39, lean = .3 + (i % 3) * .16, h = .5 + (i % 4) * .17, w = .04;
    const g = new THREE.BufferGeometry(), pos = [], idx = [];
    for (let s = 0; s <= 3; s++) {
      const t = s / 3, r = lean * t * t, ww = w * (1 - t * .9), cx = Math.cos(a) * r, cz = Math.sin(a) * r, y = h * t;
      pos.push(cx - Math.sin(a) * ww, y, cz + Math.cos(a) * ww, cx + Math.sin(a) * ww, y, cz - Math.cos(a) * ww);
      if (s) idx.push(2 * s - 2, 2 * s - 1, 2 * s, 2 * s - 1, 2 * s + 1, 2 * s);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); blades.push(g.toNonIndexed());
  }
  yield 1; const tuft = mergeGeometries(blades); tuft.computeVertexNormals();
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x6d6046, roughness: 1, side: THREE.DoubleSide });
  const rock = new THREE.IcosahedronGeometry(1, 1), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) { yield 1; const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = .78 + sgHash(x * 3.1 + z, y * 2.7) * .4; rp.setXYZ(i, x * k * 1.1, y * k * .75, z * k); }
  rock.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({ map: stoneTex(), color: 0x75716a, roughness: .93 });
  const X0 = -40, X1 = 34, Z0 = -78, Z1 = -6, D = .6;   // 門の西の縁の上（25秒の目のすぐ脇の土手）まで（10/30）
  const nx = Math.round((X1 - X0) / D), nz = Math.round((Z1 - Z0) / D), pos = [], col = [], uv = [], idx = [], tufts = [], rocks = [];
  // 11/19 クラウド k365-cloud-03（1600×900 の始まりの写真）：土の色が暗すぎ（.045 前後）、夜の地面の中で門の下の一帯だけ縁の尖った黒い板に見えた。2.5倍に
  yield 1; const c = new THREE.Color(), soilC = new THREE.Color(.045, .036, .026).multiplyScalar(2.5), dryC = new THREE.Color(.1, .082, .05).multiplyScalar(2.5), mossC = new THREE.Color(.04, .047, .027).multiplyScalar(2.5);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * D, z = Z0 + j * D, y = H(x, z);
    const gx = (H(x + .5, z) - H(x - .5, z)), gz = (H(x, z + .5) - H(x, z - .5)), sl = Math.hypot(gx, gz);
    const nl = Math.hypot(gx, 1, gz), nX = -gx / nl, nY = 1 / nl, nZ = -gz / nl;
    const edge = Math.max(0, Math.min(1, Math.min(i, nx - i, j, nz - j) / 3));
    const steep = Math.max(0, Math.min(1, (sl - .25) / .35)) * edge;   // 道と平場（緩い所）は凹凸を出さない
    const lump = sgNoise(x * .4, z * .4) * .22 + sgNoise(x * 1.5 + 7, z * 1.5) * .1;
    const off = edge * (.05 + steep * lump) - (1 - edge) * .1;
    pos.push(x + nX * off, y + nY * off, z + nZ * off);
    uv.push(x * .4 + z * .12, z * .4 - y * .25);
    const patch = sgNoise(x * .3 + 3, z * .3), wet = sgNoise(x * .9, z * .9 + 5);
    c.copy(soilC).lerp(dryC, Math.max(0, Math.min(1, (patch - .35) / .35)) * (.4 + steep * .6)).lerp(mossC, Math.max(0, (wet - .6) / .4) * .7);
    c.multiplyScalar(.8 + sgHash(x * 9, z * 9) * .4);
    col.push(c.r, c.g, c.b);
    if (i && j) { const a = (j - 1) * (nx + 1) + i - 1, b = a + 1, cc = a + nx + 1, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
    if (steep > .5 && edge >= 1) {
      const h = sgHash(x * 3.7 + 1, z * 5.3);
      if (h < .3) tufts.push([x + (sgHash(x, z * 2) - .5) * D, z + (sgHash(z, x) - .5) * D, .7 + sgHash(z * 3, x) * .9]);
      else if (h > .975) rocks.push([x, z, .3 + sgHash(z, x * 3) * .6]);
    }
  }
  yield 1; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, skin); m.receiveShadow = true; m.matrixAutoUpdate = false; rt.scene.add(m);
  m.userData.passable = true;   // 12/06 クラウドか K168：描く地面に重ねた土の皮（地面そのもの・踏んで登る）。collide_audit が急な斜面の皮を壁と数えていた（疑い 15 件）
  yield 1; const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
  const tm = new THREE.InstancedMesh(tuft, tuftMat, tufts.length);
  tufts.forEach(([x, z, k], i) => {
    e.set((sgHash(x, z) - .5) * .3, sgHash(z, x) * 6.28, (sgHash(x * 2, z) - .5) * .3); q.setFromEuler(e);
    tm.setMatrixAt(i, mtx.compose(p.set(x, H(x, z) - .04, z), q, s.set(k, k * (.8 + sgHash(x, z * 3) * .5), k)));
    const v = .75 + sgHash(x * 5, z) * .5; tm.setColorAt(i, tint.setRGB(v, v * (.95 + sgHash(z * 5, x) * .15), v * .9));
  });
  tm.castShadow = tm.receiveShadow = true; yield 1; rt.scene.add(tm);
  const rm = new THREE.InstancedMesh(rock, rockMat, rocks.length);
  rocks.forEach(([x, z, r], i) => {
    e.set(sgHash(x, z) * 3, sgHash(z, x) * 6.28, 0); q.setFromEuler(e);
    rm.setMatrixAt(i, mtx.compose(p.set(x, H(x, z) - r * .6, z), q, s.set(r, r, r)));
  });
  rm.castShadow = rm.receiveShadow = true; rt.scene.add(rm);
  // 画面に入る株だけ・遠すぎる草は描かない（iPhone：草の三角が毎コマ十万を超えていた）
  W.viewCull([tm], 0, 48); W.viewCull([rm], 0, 70);
}

// 持ち場の正面にある南斜面の推定復元。三段の土の縁を地面へ差し込み、
// 道から離れた所だけに透ける二段貫を置く。準備時に三材質へまとめる。
function openingTerraces(rt) {
  const W = rt.world, soil = [], turf = [], wood = [];
  const box = (parts, x, y, z, w, h, d) => {
    const g = ROOM_BOX.clone().scale(w, h, d).translate(x, y, z); parts.push(g);
  };
  const clear = (x, z) => {
    for (const q of ROAD_SEGMENTS) {
      const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
      if (Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t) < q.half + 3) return false;
    }
    return true;
  };
  for (const z of [GATE.z - 7, GATE.z - 20, TOP.z + 14]) {
    for (let x = -25; x < 25; x += 2) {
      if (![x, x + 1, x + 2].every((xx) => clear(xx, z) && clear(xx, z + 2))) continue;
      const a = W.heightAt(x, z), b = W.heightAt(x + 2, z);
      if (Math.abs(a - b) > 1.2) continue;
      const lower = Math.min(W.heightAt(x, z + 2), W.heightAt(x + 2, z + 2));
      const top = Math.min(a, b) + .12;
      if (top - lower < .6 || top - lower > 3.5) continue;
      // 上面は山へ食い込み、外面の裾も地中へ。白い独立した壁にはしない。
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([
        x, a + .08, z - .4, x + 2, b + .08, z - .4, x + 2, top, z + 1.7, x, top, z + 1.7,
        x, lower - .25, z + 2, x + 2, lower - .25, z + 2,
      ], 3));
      g.setIndex([0, 3, 2, 0, 2, 1, 3, 4, 5, 3, 5, 2]); g.computeVertexNormals();
      soil.push(g);
      box(turf, x + 1, top + .035, z + 1.55, 2.04, .09, .4);
      box(wood, x, top + .9, z + 1.25, .13, 1.9, .13);
      for (const h of [.55, 1.25]) box(wood, x + 1, top + h, z + 1.25, 2.1, .1, .12);
    }
  }
  for (const [parts, color] of [[soil, 0x433b2b], [turf, 0x414832], [wood, 0x77796e]]) {
    if (!parts.length) continue;
    const g = mergeGeometries(parts); for (const part of parts) part.dispose();
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color }));
    mesh.receiveShadow = true; rt.scene.add(mesh);
  }
  // 山頂と柵の稜線だけに斜めの冷たい月光。影の描画や毎コマの更新は増やさない。
  const moon = new THREE.DirectionalLight(0xb8cbea, .65);
  const y = W.heightAt(TOP.x, TOP.z);
  moon.position.set(TOP.x + 65, y + 85, TOP.z + 25);
  moon.target.position.set(TOP.x, y + 3, TOP.z);
  rt.scene.add(moon, moon.target);
}

// 曲輪へ降りる西の帯道だけ、崖へ出る所を低い木柵で区切る。分岐の口は塞がない。
// 組み立て時だけ柵の両側を読む。素手で越える二歩ほどの間に切岸があれば口へ回る。
function unsafeFenceClimb(W, seg) {
  const [ax, az, bx, bz] = seg, dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 0.01) return true;
  const nx = -dz / len, nz = dx / len, n = Math.max(1, Math.ceil(len / 2));
  for (let i = 0; i <= n; i++) {
    const x = ax + dx * i / n, z = az + dz * i / n;
    const a = W.heightAt(x + nx * 1.6, z + nz * 1.6), b = W.heightAt(x - nx * 1.6, z - nz * 1.6);
    const y = W.heightAt(x, z);
    if (Math.max(a, b, y) - Math.min(a, b, y) > 1.5) return true;
  }
  return false;
}
function innerRails(rt, batch) {
  const first = ROAD.findIndex((p) => p[1] === GATE.z - 12);
  const end = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
  for (let i = first + 1; i <= end; i++) {
    const a = ROAD[i - 1], b = ROAD[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const n = Math.ceil(len / 5), nx = dz / len, nz = -dx / len;
    for (const side of [-1, 1]) for (let j = 1; j < n - 1; j++) {
      const t = (j + 0.5) / n, x = a[0] + dx * t, z = a[1] + dz * t;
      const fx = x + nx * side * (INNER_HALF + 1), fz = z + nz * side * (INNER_HALF + 1);
      if (Math.abs(rt.world.heightAt(fx + nx * side * 3, fz + nz * side * 3) - rt.world.heightAt(x, z)) < 2.1) continue;
      let mouth = false;
      for (const q of ROAD_SEGMENTS) {
        const u = Math.max(0, Math.min(1, ((fx - q.ax) * q.dx + (fz - q.az) * q.dz) / q.l2));
        if (Math.hypot(fx - q.ax - q.dx * u, fz - q.az - q.dz * u) < q.half + 0.5) { mouth = true; break; }
      }
      if (mouth) continue;
      const half = len / n * 0.5;
      const pts = [[fx - dx / len * half, fz - dz / len * half], [fx + dx / len * half, fz + dz / len * half]];
      for (const w of wallLine(rt, pts, { team: 1, hp: 1e9, name: '道脇の柵', h: 1.2, meshOpt: { h: 1.2, batch }, segLen: 6 })) { w.noTarget = true; w.wall = true; w.noClimb = true; }
    }
  }
}

// 本人へ寄る兵は段ごとに二人、門内では三人まで。後続は味方と戦い、道の外へ押し出さない。
function shigisanCombatSpace(army, u) {
  const p = army.playerUnit, F = army.shigisanFlags;
  if (!p?.alive || !F || u.team === p.team || u.noTarget || u.isStruct || u.group?.noAI || u.group?.ambush || u.group?.retreatOnly || ((u.type === 'gun' || u.type === 'bow') && !u.sidearm)) return null;
  const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, d = Math.hypot(dx, dz);
  if (d >= 12 || Math.abs(u.pos.y - p.pos.y) > 3) return null;
  if (u.target?.alive && u.target !== p && u.target.team === p.team) return null;
  const rest = F.sgRest;
  if (!rest && F.sgFront.includes(u)) return null;
  if (d >= 7 && u.target !== p && u.atk?.target !== p) return null;
  // 12/24 10時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0932 の313秒★「自分のすぐそばの敵が6秒以上なにもしない」＝
  //   「本丸から打って出た松永の衆」の足軽が本人の三・五m 内で相手枠の外（playerOpeningBlocked）・退き場（sgWait）も無く、的無しで立った）：
  //   退き場を持たない兵にもその場で退き場を持たせ、坂と柵で一歩も退けず本人の三・五m 内に詰まった者は、一秒だけ枠の外でも本人と斬り合う（?k1224cs=0 で前）
  let q = u.sgWait;
  if (!q && K1224CS && d < 7) q = u.sgWait = { x: u.pos.x, y: u.pos.y, z: u.pos.z };
  if (!q) return null;
  // 退き足は一歩ずつ。坂と柵で退けなければその場で構える。
  q.x = u.pos.x; q.z = u.pos.z; q.y = u.pos.y;
  if (d < 7 && d > 0.1) {
    const x = q.x + dx / d * 1.2, z = q.z + dz / d * 1.2, y = army.world.heightAt(x, z);
    q.x = x; q.z = z; q.y = y;
    if (!army.world.walkable(x, z) || Math.abs(y - u.pos.y) > 0.6 || army.wallBetween(u.pos, -1, q)
        || army.world.onRoad(u.pos.x, u.pos.z) && !army.world.onRoad(x, z)) {
      q.x = u.pos.x; q.z = u.pos.z; q.y = u.pos.y;
      // 12/24 13時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1335 の475秒〔失〕本丸の段の西の斜面 (-55,-89) で倒れた＝
      //   相手枠の三人のほかに、坂で退けない「松永の東・西の斜面の備」の幾人もが同時にこの枠の外の斬り合いに入り、命49→15 を九秒で減らした「囲」）：
      //   枠の外で斬り合えるのは一度に一人だけ、本人の命が四割を切ったら枠の外の者は斬り合わない（その場で構える。?k1224c1=0 で前）
      if (K1224CS && d < 3.5 && !army.wallBetween(u.pos, -1, p.pos)) {
        const c1 = K1224C1 ? F._sgCornerU : null;
        if (K1224C1 && (p.hp < p.maxHp * 0.4 || c1 && c1 !== u && c1.alive && !c1.fleeing && (c1._sgCornerT || 0) > army.time)) return q;
        if (K1224C1) F._sgCornerU = u;
        u._sgCornerT = army.time + 1; u.playerOpeningBlocked = false; return null;
      }
    }
  }
  return q;
}
function well(rt, x, z) {
  const y = rt.world.heightAt(x, z), parts = [];
  for (const side of [-1, 1]) {
    const a = ROOM_BOX.clone().scale(1.8, 0.65, 0.14).translate(x, y + 0.325, z + side * 0.83);
    const b = ROOM_BOX.clone().scale(0.14, 0.65, 1.8).translate(x + side * 0.83, y + 0.325, z); parts.push(a, b);
  }
  rt.scene.add(new THREE.Mesh(mergeGeometries(parts), ROOM_MAT));
  for (const g of parts) g.dispose();
  solidRect(x, z, 1.8, 1.8, 0); // 木枠の井戸の見た目と当たりを合わせる（場所・形は推定）。
}

// 信長公記巻十は信忠の下知で佐久間・羽柴・明智・丹羽が諸口から夜攻めしたと記す。
// https://ja.wikisource.org/wiki/信長公記
// 筒井・細川は片岡城攻めの記事に見える。城の参照表と既存の尾根道に合わせ、人数・攻め口の位置は補完。
// 松永の蔦は既存の近い蔦の紋で代える。
const JIN = [
  rosterPlan('山麓の包囲', 0, { x: 0, z: 142 }, Math.PI, [
    ['nobutada', '本陣', '織田信忠', 8000, 0, 142, 'oda', 'oda', 0, { bind: 'honjin' }],
    ['tsutsui', '大手の仕寄り', '筒井順慶', 3000, TSUTSUI_CAMP.x, TSUTSUI_CAMP.z, 'umebachi', 'umebachi', 0, { bind: 'tsuCamp' }],
    // 11/6 fixc1845 布陣：筒井・明智・細川は法隆寺（城の東）に陣を取って先陣となった（battle_learn）。明智と細川は東の寺側へ、羽柴は西尾根の囲みへ。
    ['akechi', '東の寺側の仕寄り', '明智光秀', 5000, 70, 10, 'akechi', 'akechi', 200, { w: 24, d: 25, generalRear: true }],
    ['hashiba', '西尾根の囲み', '羽柴秀吉', 5000, -70, 20, 'oda', 'oda', 200, { w: 24, d: 25, generalRear: true }],
    ['hosokawa', '東の仕寄り', '細川藤孝', 3000, 60, 120, 'oda', 'oda', 220, { w: 26, d: 25, generalRear: true }],
    ['sakuma', '西の攻め口', '佐久間信盛', 5000, -106, -12, 'sakuma', 'sakuma', 160, { w: 22, d: 24, generalRear: true }],
    ['niwa', '東の攻め口', '丹羽長秀', 5000, 106, -12, 'sujikai', 'sujikai', 160, { w: 22, d: 24, generalRear: true }],
    ['reserve', '西の後備え', '織田信忠の配下（名は不明）', 6000, -60, 120, 'eiraku', 'oda', 220, { w: 26, d: 25, generalRear: true }],
  ], '信長公記巻十の夜攻め。両軍の総数・各備の人数・攻め口の位置は遊びの推定'),
  rosterPlan('尾根と曲輪の守り', 1, TOP, 0, [
    ['hisahide', '本陣', '松永久秀', 2200, TOP.x, TOP.z, 'todo', 'todo', 0, { bind: 'ehon.lord' }],
    ['mori', '城内の鉄砲組', '森好久', 200, TOP.x - 10, TOP.z + 4, 'todo', 'todo', 0, { bind: 'mori' }],
    ['gate', '大手の木戸', '松永久秀の配下（名は不明）', 1600, GATE.x + 8, GATE.z - 5, 'todo', 'todo', 0, { bind: 'arch' }],
    ['lower', '北尾根の下の曲輪', '松永久秀の配下（名は不明）', 1600, RIDGE1.x, RIDGE1.z, 'todo', 'todo', 0, { bind: 'rg1' }],
    ['upper', '北尾根の上の曲輪', '松永久秀の配下（名は不明）', 800, RIDGE2.x, RIDGE2.z, 'todo', 'todo', 0, { bind: 'rg2' }],
    ['yashiki', '松永屋敷', '松永久秀の配下（名は不明）', 1600, YASHIKI.x, YASHIKI.z, 'todo', 'todo', 0, { bind: 'ryk' }],
  ], '信貴山城の曲輪資料。守兵の人数・持ち場と森好久の内通は推定・伝承。朝護孫子寺に守備隊は置かない'),
];
// 包囲の備えと陣幕の周りだけを空ける。山腹全体を伐採した平場にはしない。
// 位置は備え表から一度だけ作り、兵の持ち場へ木を生やさない。
const CAMP_CLEARINGS = JIN[0].sonae.map((s) => ({
  x: JIN[0].honjin.x - s.at.right, z: JIN[0].honjin.z - s.at.front,
  hw: (s.w || 32) / 2 + 8, hd: (s.d || 32) / 2 + 8,
}));
// 今の攻め口の残敵だけを選ぶ。道案内と共用し、別の曲輪や屋内の久秀へ突進させない。
const K1212FP = typeof location === 'undefined' || !/[?&]k1212fp=0(&|$)/.test(location.search);   // 12/12 13時 クラウド 信貴山の持ち主：敵の印の候補を近い順に確かめる
const _sgFoeC = [];
function shigisanFoe(rt) {
  const F = rt.flags, me = rt.player.u, p = me.pos;
  if (F.ending || rt.over || !me.alive) return null;
  // 同じコマでも寝返りや退却の下知が入る。前に選んだ兵にも敵の条件を確かめ直す。
  if (F.foePickT === rt.t && F.foePickStep === F.step && (!F.foePick ||
      F.foePick.alive && F.foePick.hp > 0 && F.foePick.team !== me.team &&
      !F.foePick.isStruct && !F.foePick.civ && !F.foePick.group?.civ &&
      !F.foePick.dying && !F.foePick.downed && !F.foePick.gone && !F.foePick.fleeing &&
      !F.foePick.woundOut && !F.foePick.noTarget && !F.foePick.invuln &&
      !F.foePick.group?.noAI && !F.foePick.group?.ambush &&
      !F.foePick.group?.retreatOnly && !F.foePick.group?.routed)) return F.foePick;
  F.foePickStep = F.step;
  F.foePickT = rt.t;
  const zone = F.step >= 3.5 ? F.SZ?.byId[F.step === 4 ? 'shu' : 'ridge1'] : null;
  let best = null, distance = Infinity;
  // 12/12 13時 クラウド 信貴山の持ち主（重さ・描かずの跳ね _shigi_spk 631秒：missionPin 一コマ 40ms）：候補ごとに通り道の確かめ（guideClear）を呼んでいた。
  //   候補を近い順に並べ、最初に通れた一人で止める（選ぶ兵は前と同じ・一番近くて通れる者）。?k1212fp=0 で前
  if (K1212FP) {
    const C = _sgFoeC; C.length = 0;
    for (const u of rt.army.units) {
      if (!u.alive || u.hp <= 0 || u.team === me.team || u.isStruct || u.civ || u.group?.civ ||
          u.gone || u.dying || u.downed || u.woundOut || u.fleeing || u.noTarget || u.invuln ||
          u.group?.noAI || u.group?.ambush || u.group?.retreatOnly || u.group?.routed) continue;
      if (F.step === 1 ? u.group !== F.amb : F.step === 3.2 ? u.group !== F.sally : !zone || !zone.test(u.pos.x, u.pos.z)) continue;
      if (zone && (!zone.test(p.x, p.z) || !F.castleGuideArrived)) continue;
      if (Math.abs(u.pos.y - p.y) > 3) continue;
      u._sgFd = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      C.push(u);
    }
    C.sort((a, b) => a._sgFd - b._sgFd);
    for (const u of C) if (guideClear(rt, p, u.pos)) { best = u; break; }
    C.length = 0;
    return (F.foePick = best);
  }
  for (const u of rt.army.units) {
    if (!u.alive || u.hp <= 0 || u.team === me.team || u.isStruct || u.civ || u.group?.civ ||
        u.gone || u.dying || u.downed || u.woundOut || u.fleeing || u.noTarget || u.invuln ||
        u.group?.noAI || u.group?.ambush || u.group?.retreatOnly || u.group?.routed) continue;
    if (F.step === 1 ? u.group !== F.amb : F.step === 3.2 ? u.group !== F.sally : !zone || !zone.test(u.pos.x, u.pos.z)) continue;
    if (zone && (!zone.test(p.x, p.z) || !F.castleGuideArrived)) continue;
    if (Math.abs(u.pos.y - p.y) > 3) continue;
    const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (d < distance && guideClear(rt, p, u.pos)) { best = u; distance = d; }
  }
  return (F.foePick = best);
}

// 10/31：時計だけで段を進めない。本人が歩いたか敵を討った後に限る（立っているだけで段が進まないように）
// 右上の①〜⑤（stages.js の shigisan と同じ字）
// kaito_play_1211 の7（「〜を待つ」任務はやめる）：門前の待ちを十二秒→五秒・札を行いの字に・尾根の角の声を「揃えて進め」に。?k1211s=0 で前
const K1211S = typeof location === 'undefined' || !/[?&]k1211s=0(&|$)/.test(location.search);
const K1212SK = typeof location === 'undefined' || !/[?&]k1212sk=0(&|$)/.test(location.search);   // 12/12 12時 クラウド 信貴山の持ち主：塀の裏の鉄砲衆の当たりを五秒に八まで
const K1212SH = typeof location === 'undefined' || !/[?&]k1212sh=0(&|$)/.test(location.search);   // 12/12 12時 クラウド 信貴山の持ち主：重なり直す斜面の備を構えに替える
// 本人の三十m 内で打ちかかっている「本人を狙う小勢」（k26）の数。
function k26NearCount(rt) {
  const me = rt.player.u; let n = 0;
  for (const g of rt.army.groups) if (g.k26 && !g.routed && g.order !== 'flee') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) n++;
  return n;
}
const K1212KC = typeof location === 'undefined' || !/[?&]k1212kc=0(&|$)/.test(location.search);   // 12/12 12時 クラウド 信貴山の持ち主：小勢が六人以上残る間は次の波を待つ
const K1212FJ = typeof location === 'undefined' || !/[?&]k1212fj=0(&|$)/.test(location.search);   // 12/12 クラウド 信貴山の持ち主：歩けない斜面の上の味方の布陣の塊を歩ける所へ移す
const K1212SH2 = typeof location === 'undefined' || !/[?&]k1212sh2=0(&|$)/.test(location.search);   // 12/12 21時：斜面の備の構えの組も重なりを解く
const K1212FJ2 = typeof location === 'undefined' || !/[?&]k1212fj2=0(&|$)/.test(location.search);   // 12/12 21時：後から生まれた塊も生まれた時に一度見る
const K1226WN = typeof location === 'undefined' || !/[?&]k1226wn=0(&|$)/.test(location.search);   // 12/26 05時 クラウド 信貴山の持ち主：塀を挟んで十〜二十m で止まった逆寄せの波も道を引き直す
const K1226HW = typeof location === 'undefined' || !/[?&]k1226hw=0(&|$)/.test(location.search);   // 12/26 クラウド 信貴山の持ち主：城の段で窪みに落ちて上の敵へ寄れない本人を道の角へ運ぶ
const K1226NG = typeof location === 'undefined' || !/[?&]k1226ng=0(&|$)/.test(location.search);   // 12/26 クラウド 信貴山の持ち主：戸口の案内で二十五秒留まった本人を戸口の外へ運ぶ
const K1212BT = typeof location === 'undefined' || !/[?&]k1212bt=0(&|$)/.test(location.search);   // 12/12 09時 クラウド 信貴山の持ち主：曲輪の口の帯道で刃の届かない残兵を十二秒で退かせ、着いた時に組頭が一言
const K1212UP = typeof location === 'undefined' || !/[?&]k1212up=0(&|$)/.test(location.search);   // 12/12 23時 クラウド 信貴山の持ち主：門が破れたら麓の筒井の後詰二塊が曲輪へ登る
const K1219UP = typeof location === 'undefined' || !/[?&]k1219up=0(&|$)/.test(location.search);   // 12/19 クラウド 信貴山の持ち主：登る筒井の後詰を表の片付けに外させない
const K1212AK = typeof location === 'undefined' || !/[?&]k1212ak=0(&|$)/.test(location.search);   // 12/12 クラウド 信貴山の持ち主：味方の構えの組で重なって置かれた兵を一度だけ散らす
const K1219UR = typeof location === 'undefined' || !/[?&]k1219ur=0(&|$)/.test(location.search);   // 12/19 クラウド 信貴山の持ち主：登る筒井の後詰は切岸を避け、歩ける斜面を探して尾根道へ入る
const K1219MS0 = typeof location !== 'undefined' && /[?&]k1219ms0=1(&|$)/.test(location.search);   // 12/19 08時半 クラウド 信貴山の持ち主：遠くで止まった味方の寄せの組も構えに替える
const K1219MR = typeof location === 'undefined' || !/[?&]k1219mr=0(&|$)/.test(location.search);   // 12/19 17時 クラウド 信貴山の持ち主：麓の後備えの寄せの組も遠くで止まれば構えに
const K1224NF = typeof location === 'undefined' || !/[?&]k1224nf=0(&|$)/.test(location.search);   // 12/24 クラウド 信貴山の持ち主：本人の四m 内の noAI の組の兵も相手枠に入れる
// 12/24 15時 クラウド 信貴山の持ち主（K306 段1〜3 の討ち取り0）：尾根の松永勢は先手と斬り合う間ずっと本人の相手枠の外＝playerOpeningBlocked のまま、本人の狙いにも bot の的にも入らなかった。尾根の松永勢だけは味方と斬り合っていても相手枠に入れる（?k1224af=0 で前）
const K1224AF = typeof location === 'undefined' || !/[?&]k1224af=0(&|$)/.test(location.search);
// 12/24 18時 クラウド 信貴山の持ち主（act bot 携帯 1833-2 の段4：270秒に印 #9 (-32,-89) から三十秒で #1 門の内 (0,-66) へ戻され、敵のいない門の口で段4 が243秒・討2）：
//   曲輪の段でも道の戻り口・塞がれた時の角選びで、通り過ぎた角ほど重くする（本丸の段と同じ一区間一・五）。?k1224rb=0 で前
const K1224RB = typeof location === 'undefined' || !/[?&]k1224rb=0(&|$)/.test(location.search);
const K1224HB = typeof location === 'undefined' || !/[?&]k1224hb=0(&|$)/.test(location.search);   // 12/24 03時 クラウド 信貴山の持ち主：構えの味方の後備え・後詰は四秒ごと・〇・五m 内も置き直す
const K1224GT = typeof location === 'undefined' || !/[?&]k1224gt=0(&|$)/.test(location.search);   // 12/24 07時 クラウド 信貴山の持ち主：行き先の札が小さな地図に掛かる間は札を隠す
const K1224SG = typeof location === 'undefined' || !/[?&]k1224sg=0(&|$)/.test(location.search);   // 12/24 07時 クラウド 信貴山の持ち主：門を打つ間に木戸脇の控えを門の内の道へ寄せ、開けばすぐ打って出る
const K1224SR = typeof location === 'undefined' || !/[?&]k1224sr=0(&|$)/.test(location.search);   // 12/24 09時 クラウド 信貴山の持ち主：「道へ戻る」で印へ近づけない本人は、揺れても三十秒で印の道の点へ運ぶ
const K1224RP = typeof location === 'undefined' || !/[?&]k1224rp=0(&|$)/.test(location.search);   // 12/24 09時 クラウド 信貴山の持ち主：退く木戸脇の控えは間近の本人にだけ向き直る
const K1224KR = typeof location === 'undefined' || !/[?&]k1224kr=0(&|$)/.test(location.search);   // 12/24 03時 クラウド 信貴山の持ち主：木戸脇の控えを眠らせない（土橋の打って出が四人だった）
const K1224WS = typeof location === 'undefined' || !/[?&]k1224ws=0(&|$)/.test(location.search);   // 12/24 03時 クラウド 信貴山の持ち主：道行きの味方の兵が塀の向こうの持ち場へ立てば、塀を挟まない道の角へ歩かせる
const K1219EH = typeof location === 'undefined' || !/[?&]k1219eh=0(&|$)/.test(location.search);   // 12/19 19時 クラウド 信貴山の持ち主：締めの逆寄せの間、遠くで止まった味方の道・寄せの組を構えに替える
const K1223SL = typeof location === 'undefined' || !/[?&]k1223sl=0(&|$)/.test(location.search);   // 12/23 21時 クラウド 信貴山の持ち主：土橋の打って出を本人でない刃に固く・本人が討たねば四十五秒待つ
const K1223WM = typeof location === 'undefined' || !/[?&]k1223wm=0(&|$)/.test(location.search);   // 12/23 20:5x クラウド 信貴山の持ち主：逆寄せの新手の寄せの号令も散らし・留める
const K1219WD = typeof location === 'undefined' || !/[?&]k1219wd=0(&|$)/.test(location.search);   // 12/19 17時 クラウド 信貴山の持ち主：締めの逆寄せの新手の止まった遠い兵も毎秒重なりを解く
const K1219MY3 = typeof location === 'undefined' || !/[?&]k1219my3=0(&|$)/.test(location.search);   // 12/19 20時 クラウド 信貴山の持ち主：遠くで止まった松永屋敷の寄せの組も構えに
const K1219NF = typeof location === 'undefined' || !/[?&]k1219nf=0(&|$)/.test(location.search);   // 12/19 22時 クラウド 信貴山の持ち主：後詰・後備えの寄せの替えは四m 内の的だけを斬り合いと見る
const K1219NU = typeof location === 'undefined' || !/[?&]k1219nu=0(&|$)/.test(location.search);   // 12/19 22時 クラウド 信貴山の持ち主：登る筒井の後詰が道で止まれば次の角へ
const K1219NH = typeof location === 'undefined' || !/[?&]k1219nh=0(&|$)/.test(location.search);   // 12/19 22時 クラウド 信貴山の持ち主：味方の後詰・後備えの構えの組の重なりを毎秒解く
const K1219ND = typeof location === 'undefined' || !/[?&]k1219nd=0(&|$)/.test(location.search);   // 12/19 22時 クラウド 信貴山の持ち主：逆寄せの間、筒井の後詰めの道の組も本人の近くで止まれば構えに
const K1219EP = typeof location === 'undefined' || !/[?&]k1219ep=0(&|$)/.test(location.search);   // 12/19 22時半 クラウド 信貴山の持ち主：逆寄せの間の筒井の後詰めの道の組は本人が近くても止まれば構えに
const K1220TP = typeof location === 'undefined' || !/[?&]k1220tp=0(&|$)/.test(location.search);   // 12/20 04時 クラウド 信貴山の持ち主：筒井の後詰めの道の組は逆寄せの外でも止まれば構えに（遠い兵の真ん中で見る）
const K1220HK = typeof location === 'undefined' || !/[?&]k1220hk=0(&|$)/.test(location.search);   // 12/20 05時 クラウド 信貴山の持ち主：羽柴の囲みの寄せの組も遠くで止まれば構えに
const K1220NA = typeof location === 'undefined' || !/[?&]k1220na=0(&|$)/.test(location.search);   // 12/20 04時 クラウド 信貴山の持ち主：攻めの味方の新手も遠い兵だけの真ん中で止まりを見る
// 本人から七十m より遠く、誰も本人の三十m 内にいない組（味方の構えの組の置き直しを、本人と並んで戦う組に効かせない＝AH の初めの形で act bot が二本続けて倒れた）
function sgFarG(rt, g) {
  const me = rt.player?.u; if (!me) return false;
  let n = 0, cx = 0, cz = 0;
  for (const u of g.units) if (u.alive && !u.gone) { n++; cx += u.pos.x; cz += u.pos.z; if (Math.abs(u.pos.x - me.pos.x) < 30 && Math.abs(u.pos.z - me.pos.z) < 30) return false; }
  return n > 0 && Math.hypot(cx / n - me.pos.x, cz / n - me.pos.z) > 70;
}
const K1225AH = !/[?&]k1225ah=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 21時台 クラウド 信貴山の持ち主：味方の構えの組は名を問わず四秒ごとに重なりを置き直して留める
const K1225PU = typeof location === 'undefined' || !/[?&]k1225pu=0(&|$)/.test(location.search);   // 12/25 06時半 クラウド 信貴山の持ち主：城の段で本人を的にしてついて歩く六m 内の敵へ向き直る（bot）
const K1225BM = typeof location === 'undefined' || !/[?&]k1225bm=0(&|$)/.test(location.search);   // 12/25 02時 クラウド 信貴山の持ち主：遠くで歩く先の無い味方の後備え・後詰の寄せは待たずに構えへ
const K1223YM = typeof location === 'undefined' || !/[?&]k1223ym=0(&|$)/.test(location.search);   // 12/23 14時半 クラウド 信貴山の持ち主：遠くで止まった松永屋敷の寄せは四m 内の的だけを斬り合いと見て構えに替える
const K1224FL = typeof location === 'undefined' || !/[?&]k1224fl=0(&|$)/.test(location.search);   // 12/24 クラウド 信貴山の持ち主：土橋の脇の組の固さを本人の刃には掛けない
const K1224HD = typeof location === 'undefined' || !/[?&]k1224hd=0(&|$)/.test(location.search);   // 12/24 06時 クラウド 信貴山の持ち主：段1 の伏兵の固さは百五十秒まで・二百十秒で崩して門前へ
const K1224SH = typeof location === 'undefined' || !/[?&]k1224sh=0(&|$)/.test(location.search);   // 12/24 06時 クラウド 信貴山の持ち主：土橋で本人が討たない間は打って出を本人へ向け縛りを延ばす
const sgTfP = { x: 0, z: 0 };
const K1227SK3 = typeof location === 'undefined' || !/[?&]k1227sk3=0(&|$)/.test(location.search);   // 12/27 02時 クラウド 信貴山の持ち主（K1497）：土橋の段で本人が三人に届かない間は七十秒まで進めない
const K1226SK = typeof location === 'undefined' || !/[?&]k1226sk=0(&|$)/.test(location.search);   // 12/26 11時 クラウド 信貴山の持ち主（K1497）：土橋の段は本人が三人討つまで「残りが少ない」だけでは進めない
// 12/26 16時半 クラウド 信貴山の持ち主：土橋の段の足跡に、門の口（門から内外六m）の味方の数・打って出の一番近い者と本人の間を足す（打って出が門の口で味方に詰まるかを見る）
function sgMouthLog(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  let a = 0, d = 1e9;
  for (const g of F.oda || []) if (!gone(g)) for (const u of g.units) if (u.alive && Math.abs(u.pos.x - GATE.x) < 6 && Math.abs(u.pos.z - GATE.z) < 6) a++;
  if (!gone(F.sally)) for (const u of F.sally.units) if (u.alive) d = Math.min(d, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
  return `口味${a}近${d < 1e9 ? Math.round(d) : '-'}m`;
}
const K1226AM = typeof location === 'undefined' || !/[?&]k1226am=0(&|$)/.test(location.search);   // 12/26 23時 クラウド 信貴山の持ち主：寄せの組の考えの近い兵も置き直した所を留める（docs/specs/shigisan_am_1226.md）
const K1226TW = typeof location === 'undefined' || !/[?&]k1226tw=0(&|$)/.test(location.search);   // 12/26 18時半 クラウド 信貴山の持ち主：土橋の段の遊び手は板壁越しの相手を狙い続けない
const K1226NR = typeof location === 'undefined' || !/[?&]k1226nr=0(&|$)/.test(location.search);   // 12/26 15時半 クラウド 信貴山の持ち主：土橋の段で本人が三人討つまで打って出を崩れさせない
const K1226YZ = typeof location === 'undefined' || !/[?&]k1226yz=0(&|$)/.test(location.search);   // 12/26 14時 クラウド 信貴山の持ち主（K1497）：土橋の段で本人が三人討つまで、打って出の残りが半分を割ったら味方の刃と矢玉に固くし、斬る相手を本人に残す
const K1226TX = typeof location === 'undefined' || !/[?&]k1226tx=0(&|$)/.test(location.search);   // 12/26 18時台 クラウド 信貴山の持ち主：百八十m 外の重なりで持ち場から二・四m 内に置けなければ縛りを外して輪へ置く
const K1226TF = typeof location === 'undefined' || !/[?&]k1226tf=0(&|$)/.test(location.search);   // 12/26 11時 クラウド 信貴山の持ち主：百八十m 外の重なりの置き直しは持ち場から二・四m 内へ（tidyFar に持ち場へ戻されて重なり直す）
const K1224AB = typeof location === 'undefined' || !/[?&]k1224ab=0(&|$)/.test(location.search);   // 12/24 クラウド 信貴山の持ち主：段1 の伏兵は本人が一人討つまで本人でない刃に固い
const K1224CS = typeof location === 'undefined' || !/[?&]k1224cs=0(&|$)/.test(location.search);   // 12/24 10時 クラウド 信貴山の持ち主：相手枠の外で退き場の無い間近の敵は斬り合う
const K1224C1 = typeof location === 'undefined' || !/[?&]k1224c1=0(&|$)/.test(location.search);   // 12/24 13時半 クラウド 信貴山の持ち主：相手枠の外の間近の斬り合いは一度に一人・本人の命四割より下では無し
const K1227SN = typeof location === 'undefined' || !/[?&]k1227sn=0(&|$)/.test(location.search);   // 12/27 クラウド 信貴山の持ち主：攻めの味方の新手の止まった遠い兵も重なりを解く
const K1227FW = typeof location === 'undefined' || !/[?&]k1227fw=0(&|$)/.test(location.search);   // 12/27 クラウド 信貴山の持ち主：塀を挟み的の無い敵は命が削られていても五秒で退く
const K1224FW = typeof location === 'undefined' || !/[?&]k1224fw=0(&|$)/.test(location.search);   // 12/24 08時 クラウド 信貴山の持ち主：本人の五m 内で塀を挟み的の無い敵は五秒で退く
const K1224LS = typeof location === 'undefined' || !/[?&]k1224ls=0(&|$)/.test(location.search);   // 12/24 08時 クラウド 信貴山の持ち主：下の曲輪の口で近くても四十五秒命の減らない守兵は退く
const K1225GG = typeof location === 'undefined' || !/[?&]k1225gg=0(&|$)/.test(location.search);   // 12/25 03時 クラウド 信貴山の持ち主：門を打つ段で押しても二十秒動けない本人を土橋の正面へ運ぶ
const K1224GS2 = typeof location === 'undefined' || !/[?&]k1224gs2=0(&|$)/.test(location.search);   // 12/24 07時半 クラウド 信貴山の持ち主：城内の段で押しても二十秒動けない本人を近い道の角へ運ぶ
const K1223PK = typeof location === 'undefined' || !/[?&]k1223pk=0(&|$)/.test(location.search);   // 12/23 20時 クラウド 信貴山の持ち主：段1 は本人が伏兵を討つまで門前で進めず、伏兵を本人へ懸からせる
const K1223YS = typeof location === 'undefined' || !/[?&]k1223ys=0(&|$)/.test(location.search);   // 12/23 16時 クラウド 信貴山の持ち主：松永屋敷の構えの組の重なりを毎秒解き、置き直しの輪を七m まで広げる
const K1219MY4 = typeof location === 'undefined' || !/[?&]k1219my4=0(&|$)/.test(location.search);   // 12/19 22時半 クラウド 信貴山の持ち主：松永屋敷の攻めの組も遠くで止まれば構えに・遠い兵の真ん中で見る
const K1219AP = typeof location === 'undefined' || !/[?&]k1219ap=0(&|$)/.test(location.search);   // 12/19 22時 クラウド 信貴山の持ち主：味方の後詰の道の組も止まれば構えに
const K1219AN = typeof location === 'undefined' || !/[?&]k1219an=0(&|$)/.test(location.search);   // 12/19 20時半 クラウド 信貴山の持ち主：味方の後詰の寄せの組は本人が近くても止まれば構えに
const K1219AT = typeof location === 'undefined' || !/[?&]k1219at=0(&|$)/.test(location.search);   // 12/19 20時 クラウド 信貴山の持ち主：麓の後詰めの寄せの組も遠くで止まれば構えに
const K1219AK = typeof location === 'undefined' || !/[?&]k1219ak=0(&|$)/.test(location.search);   // 12/19 20時 クラウド 信貴山の持ち主：味方の後詰の攻めの組の止まって重なった遠い兵も解く
const K1219MS = typeof location === 'undefined' || !/[?&]k1219ms=0(&|$)/.test(location.search);   // 12/19 07時 クラウド 信貴山の持ち主：遠くで切岸に詰まった松永の前線張りの組は構えに替える
const K1219WR2 = typeof location === 'undefined' || !/[?&]k1219wr2=0(&|$)/.test(location.search);   // 12/19 11時 クラウド 信貴山の持ち主：塀を挟んで止まった逆寄せの波の道を引き直す
const K1227BO = typeof location === 'undefined' || !/[?&]k1227bo=0(&|$)/.test(location.search);   // 12/27 クラウド 信貴山の持ち主：曲輪の段は下知の戦の縛りを解いて遊び手が近い敵を突く
function sgBotOrdersOff(def) {
  const b = globalThis.__game?.battle, F = b?.flags;
  if (!(F && b.def === def && F.step >= 3.5 && F.step < 4 && !F.ending && !F.retreating && !F.road)) return false;
  // 12/27 11時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1120 の281秒〔失〕：曲輪の段で縛りを解いた遊び手が近い斜面の備を追って印 (0,-78) から三十四m 東の (33,-68) へ流れ、
  //   東西の斜面の備に囲まれて倒れた／1125-2：同じく門の外 (38,-29)〜(50,-33) へ流れ、段4 が三百七十秒・討1）：道を外れて「戻る」印が出た時と、印から二十五m より離れた時は縛りを戻して印へ帰す（?k1227bo2=0 で前）
  if (K1227BO2) { const g = F.castleGuidePoint, P = b.player?.u; if (F.castleGuideReturning || g && P && Math.hypot(P.pos.x - g.x, P.pos.z - g.z) > 25) return false; }
  return true;
}
const K1227BO2 = typeof location === 'undefined' || !/[?&]k1227bo2=0(&|$)/.test(location.search);
const K1219SP = typeof location === 'undefined' || !/[?&]k1219sp=0(&|$)/.test(location.search);   // 12/19 10時半 クラウド 信貴山の持ち主：構えの斜面の備の置き直した兵を持ち場に留める
const K1219MF = typeof location === 'undefined' || !/[?&]k1219mf=0(&|$)/.test(location.search);   // 12/19 09時半 クラウド 信貴山の持ち主：味方の寄せの組の止まった遠い兵も毎秒重なりを解く
const K1219MV2 = typeof location === 'undefined' || !/[?&]k1219mv2=0(&|$)/.test(location.search);   // 12/19 06時半 クラウド 信貴山の持ち主：速さが残っても一m 動かない道・寄せの組の重なった兵も置き直す
const K1219MV = typeof location === 'undefined' || !/[?&]k1219mv=0(&|$)/.test(location.search);   // 12/19 クラウド 信貴山の持ち主：味方の道・寄せの組の止まって重なった遠い兵も輪へ置き直す
const K649_OFF = typeof location !== 'undefined' && /[?&]k649=0\b/.test(location.search);
const SG_GOALS = ['尾根道の伏兵を討ち、大手の木戸へ登る', '大手の木戸を掛矢で打つ', '土橋で、打って出た松永勢を討つ', '北尾根の下の曲輪を取り、松永屋敷への道を断つ', '本丸の南口へ攻め入り、館の前を固める'];
const SG_START_GUIDES = ['fumotoT', 'fumotoS', 'tsu'];
// 持ち場で構える間（門脇の守り・木戸の前でそろう・曲輪と南口で構える）。行き先の印を持ち場のピンにする
// 11/18 クラウド k365-cloud-03（cloud-33：main e405d5fea6 で味方の新手が行き先 (-23,-153) を持ったまま二十秒動かない）：
//   (-23,-153) は本丸の西の下の鞍部（高さ約61）と段（約80）の間の歩けない急な斜面。味方の組の持ち場・行き先が歩けない所に置かれた時は、
//   組の今の高さに近い（四m 内）一番近い歩ける所へ移す。一秒に一度だけ見る（入れ物は使い回す）。
const _agfP = { x: 0, z: 0 };
function walkableNear(W, x, z, y) {
  let best = null, bd = Infinity;
  for (let r = 1.5; r <= 13.5 && !best; r += 1.5) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (W.walkable?.(px, pz) === false || Math.abs(W.heightAt(px, pz) - y) > 4) continue;
    if (r < bd) { bd = r; best = { x: px, z: pz }; }
  }
  return best;
}
function allyGroundFix(rt) {
  const F = rt.flags, W = rt.world, me = rt.player?.u;
  if (!me || F._agfT > rt.t) return;
  F._agfT = rt.t + 1;
  // 11/18 クラウド 一時間の持ち主：道を歩き終えた味方の組が、着いた事にならず（onArrive 無し）号令 path・行き先無しのまま残り、
  //   遠くの軽い兵（qualityAbstract）の十二人が門の西の内 (-10,-74) で一点に重なって止まった（act bot 11/18 01:27 336秒 honmaru ★★）。
  //   道が尽きて三秒たった組は、その場の持ち場で槍を構えて待つ（hold）に替える
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || !g.count || g.order !== 'path') { g._sgPathEnd = 0; continue; }
    if (g.path && g.path[g.pathIdx || 0]) { g._sgPathEnd = 0; continue; }
    g._sgPathEnd = (g._sgPathEnd || 0) + 1;
    // 着いた時の下知（onArrive）を持つ組は、兵が持ち場に揃わず着かない事がある（筒井の後詰め9人が (-28,-143) で重なった・01:4x 2回目）。六秒で下知を出す
    if (g._sgPathEnd < (g.onArrive ? 6 : 3)) continue;
    g._sgPathEnd = 0;
    if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); if (g.order !== 'path') { for (const u of g.units) if (u.alive) u.aiT = Math.min(u.aiT ?? 0, 0.3); continue; } }
    g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 7);
    for (const u of g.units) if (u.alive) u.aiT = Math.min(u.aiT ?? 0, 0.3);
  }
  // 11/18 クラウド 一時間の持ち主：筒井の後詰め9人（うち遠くの軽い兵8）が (-29,-143) で一点に重なり、要は遅れを置いて先へ歩き続けた
  //   （act bot 11/18 02:21 306〜326秒 honmaru・anch 2.38＝遅れを十五秒待った後の歩み）。要から十二歩より遅れ、八秒動けない兵は、
  //   本人から見えない所（三十歩より遠く、画面の外か四十五歩より遠く）に限り、要の後ろの通れる所へ移す
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || !g.count || g.order !== 'path' || !((g._waitT || 0) > 15)) continue;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.target || u.atk || u.woundOut || u.downed || u.gone) { u._sgStk = null; continue; }
      const s = u._sgStk || (u._sgStk = { x: u.pos.x, z: u.pos.z, n: 0 });
      if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 0.6) { s.x = u.pos.x; s.z = u.pos.z; s.n = 0; continue; }
      if (++s.n < 8 || Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 12) continue;
      const dm = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (dm < 30 || !(u.offscreen || dm > 45)) continue;
      // 12/25 18時 クラウド 信貴山の持ち主（全アカウントの一番の禁止「映っている兵が消える」・act bot 携帯 描かず 1759 の足跡：440秒「筒井の後詰め」の遠い兵一人が
      //   この手で四十八m 跳んだ＝四十五歩より遠ければ映っていても移していた）：映る兵（画面の内・霧の手前）は移さない。移す先も映る所なら移さない（?k1225gf=0 で前）
      if (K1225GF && sgSeen(rt, u)) continue;
      const q = g.slotPos(u.slot, g.initial);
      const fix = q && W.walkable?.(q.x, q.z) !== false && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(g.anchor.x, g.anchor.z)) < 4 ? q
        : walkableNear(W, g.anchor.x, g.anchor.z, W.heightAt(g.anchor.x, g.anchor.z));
      if (!fix || Math.hypot(fix.x - me.pos.x, fix.z - me.pos.z) < 30 || K1225GF && inViewSpot(rt, fix.x, fix.z, 2)) continue;
      u.pos.set(fix.x, W.heightAt(fix.x, fix.z), fix.z); u.mesh?.position.copy(u.pos);
      u.moveTo = null; u._farWant = null; u.aiT = 0; u.warpedOnce = true; s.x = u.pos.x; s.z = u.pos.z; s.n = 0;
      // 12/25 19時 クラウド 信貴山の持ち主（描かずの跳びの見張り _sg_jumpprobe：385〜387秒「丹羽長秀の備」の遅れた兵をこの手で十m 移すと、
      //   warpedOnce が前から立ったままで一息の見張り（warp_guard.js）が毎秒元へ戻し、十四m/秒で滑らせ直していた＝移しと戻しの行き来）：
      //   映らない所の移しと決めた後なので、見張りの前の位置の覚えも新しい所へ置き直す（?k1225wg=0 で前）
      if (K1225WG) u._wg = null;
    }
  }
  // 12/24 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0255 の638秒★「筒井の後詰め」の足軽一人が (-27,-67) で path・行き先 (1,-101)・塀ありのまま二十秒）：
  //   九十九折れの角で列から外れた兵が、塀の向こうの持ち場へ真っすぐ歩こうとして立っていた（組は待っていないので上の手に入らない）。
  //   道行きの味方の兵が十秒動かず、要が六m より遠く塀の向こうなら、組の道の角のうち塀を挟まずに歩ける一番近い角へ一度歩かせる（見える所で移さない。?k1224ws=0 で前）
  if (K1224WS) for (const g of rt.army.groups) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || !g.count || g.order !== 'path' || !g.path?.length) continue;
    const A = rt.army;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.target || u.atk || u.woundOut || u.downed || u.gone || u.isPlayer) { u._sgWs = null; continue; }
      const s = u._sgWs || (u._sgWs = { x: u.pos.x, z: u.pos.z, n: 0 });
      if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 0.6) { s.x = u.pos.x; s.z = u.pos.z; s.n = 0; continue; }
      if (++s.n < 10 || Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 6) continue;
      if (!A.wallBetween(u.pos, -1, { x: g.anchor.x, y: u.pos.y, z: g.anchor.z })) continue;
      let best = null, bd = Infinity;
      const last = Math.min(g.path.length - 1, (g.pathIdx || 0) + 1);
      for (let i = 0; i <= last; i++) {
        const p = g.path[i], px = p.x ?? p[0], pz = p.z ?? p[1];
        const d = Math.hypot(px - u.pos.x, pz - u.pos.z);
        if (d < 1.5 || d >= bd || W.walkable?.(px, pz) === false || Math.abs(W.heightAt(px, pz) - u.pos.y) > 4) continue;
        if (A.wallBetween(u.pos, -1, { x: px, y: u.pos.y, z: pz })) continue;
        bd = d; best = { x: px, z: pz };
      }
      if (!best) continue;
      u.moveTo = best; u._farWant = null; u.aiT = Math.max(u.aiT ?? 0, Math.min(6, bd / 2 + 1)); s.n = 0;
    }
  }
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.isPlayerSquad || g.routed || !g.count || g.fixed) continue;
    for (const key of ['dest', 'anchor']) {
      const q = g[key];
      if (!q || W.walkable?.(q.x, q.z) !== false) continue;
      const c = g.center(_agfP), lead = g.units.find((u) => u.alive && !u.gone);
      if (!lead) break;
      const fix = walkableNear(W, q.x, q.z, lead.pos.y) || walkableNear(W, c.x, c.z, lead.pos.y);
      if (!fix) continue;
      g[key] = { ...q, x: fix.x, z: fix.z };   // 共用の点（城の定数など）を書き換えない
      for (const u of g.units) if (u.alive && u.moveTo && W.walkable?.(u.moveTo.x, u.moveTo.z) === false) { u.moveTo = null; u.aiT = Math.min(u.aiT ?? 0, 0.3); }
    }
  }
}
function sgHolding(rt) {
  const F = rt.flags;
  if (F.ending || rt.over) return false;
  if (F.step === 2) return true;
  if (F.step === 3 || F.step === 3.2 || shigisanFoe(rt)) return false;
  if (F.step >= 3.5) return !!(F.castleGuideArrived && !F.castleGuideLeaving);
  return F.gateWaitT != null;
}
const shiPlayed = (rt) => rt.stats.kills > 0 || rt.stats.dist >= 20;
// 炎上後の印も含む南口の地上。同じ持ち場を残敵と終幕で使う。
function honmaruAtPost(rt) {
  const p = rt.player.u, zone = rt.flags.SZ?.byId.shu;
  return !p.naka && Math.abs(p.pos.y - rt.world.heightAt(p.pos.x, p.pos.z)) <= 2.5 &&
    (zone?.test(p.pos.x, p.pos.z) || Math.hypot(p.pos.x - TOP.x, p.pos.z - (TOP.z + TOP.r + 4)) < 10);
}
// 南口の地上に着いた本人から壁で隔てられた守兵は、確保と終幕の両方で同じ扱いにする。
// 11/18 クラウド 一時間の持ち主：本人が九十九折れの東の切岸の面 (42,-21) に乗り、上りは急さで・下りは一歩1.2mの落ち（maxWalkDrop）で止まり、
//   八分そこから一歩も出られず段3.5のまま1080秒で負けた（act bot 11/18 05:27）。歩けない升の上で六秒動けなければ、近い歩ける足場（高さの差が小さい所）へ下ろす。
// 11/18 クラウド 一時間の持ち主：逃げる松永の足軽が切岸や柵の際で足を止めたまま残り、本人（act bot）がそれを追って段3.5のまま1080秒で負けた
//   （act bot 11/18 05:27 (42,-21)・05:43 (27,-41)・どちらも 逃flee の足軽が二十m先・高さ違い）。逃げる敵が八秒動けず本人から十二歩より遠ければ、落ち延びたとして静かに外す
// 登城道（九十九折れ）を六歩ごとに区切った点。麓から門まで。一度だけ作る。
let CLIMB_PTS = null;
function climbPoints() {
  if (CLIMB_PTS) return CLIMB_PTS;
  const gi = ROAD.findIndex((q) => q[0] === GATE.x && q[1] === GATE.z), pts = [];
  for (let i = 1; i <= gi; i++) {
    const a = ROAD[i - 1], b = ROAD[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return (CLIMB_PTS = pts);
}
function stuckFleeGone(rt) {
  const F = rt.flags;
  if (F._sfT > rt.t) return;
  F._sfT = rt.t + 1;
  const me = rt.player.u;
  for (const u of rt.army.units) {
    if (u.team === me.team || !u.alive || u.gone || u.dying || u.isStruct || !(u.fleeing || u.group?.order === 'flee')) {
      if (u._sfQ) { u._sfN = 0; u._sfM = 0; u._sfQ = null; u._sfHp = null; }
      continue;
    }
    const q = u._sfQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
    u._sfQ = { x: u.pos.x, z: u.pos.z };
    u._sfN = moved < 0.8 ? (u._sfN || 0) + 1 : 0;
    const near = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (u._sfN >= 8 && near > 12 && !(K1211S && near < 40 && inViewSpot(rt, u.pos.x, u.pos.z, 1))) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } continue; }
    // 11/18 クラウド 信貴山の持ち主：門の口 (0,-60) で逃げる足軽（命7）が本人の二〜八歩先を行き来し、四十秒突いても命が減らず1080秒の負け（act bot 14:40）。
    //   本人の十八歩内で二十秒命の減らない逃げ足軽は落ち延びたとして外す（14:47 も (41,-24) で十五m先の命1の逃げ足軽へ矢を射続けて1080秒）
    if (near < 18 && u.hp === u._sfHp) u._sfM = (u._sfM || 0) + 1; else u._sfM = 0;
    u._sfHp = u.hp;
    // 12/11 JPjoy 8795（kaito_play_1211 の15「消える」）：描かずの通し 63〜65秒に本人の二〜十四m の逃げ足が消えた→画面に見えている間は外さない（?k1211s=0 で前）
    if (u._sfM >= 20 && !(K1211S && inViewSpot(rt, u.pos.x, u.pos.z, 1))) { try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ } }
  }
}
const K1225GR = !/[?&]k1225gr=0(&|$)/.test(globalThis.location?.search || '');
const K1225HH = !/[?&]k1225hh=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 05時 クラウド 信貴山の持ち主：羽柴の囲みの構えの組も毎秒その場で重なりを解く
const K1225EG = !/[?&]k1225eg=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 05時 クラウド 信貴山の持ち主：火の回った後と締めの間は、止まった本人を南口の外の持ち場へ運ぶ
function playerCliffFree(rt) {
  const F = rt.flags, P = rt.player.u, W = rt.world;
  if (F._cfT > rt.t) return;
  F._cfT = rt.t + 1;
  // 11/19 クラウド k365-cloud-03（中学生 bot 2回：登りの段で九十九折れの角 (34,-16)・高さ165 から東の切岸の下の窪み (41,-25)・高さ118 へ落ち、
  //   窪みは歩けるが道へ上がれず、千秒そこで動けず1080秒の負け）：段3より前で、本人が二十五歩内の登城道より十m 以上低い所で十五秒一歩も動けなければ、
  //   その道の点（歩ける所）へ戻す（下の『歩けない面』の救いと同じ置き直し）
  if (F.step <= 3.2 && P.alive && !P.naka && !P.climb && !P.perch) {
    // 壁へ押して小刻みに揺れる間も止まりに数える（十五秒前の足場から三歩の内）
    const mv = F._cfLX == null ? 9 : Math.hypot(P.pos.x - F._cfLX, P.pos.z - F._cfLZ);
    if (mv > 3) { F._cfLX = P.pos.x; F._cfLZ = P.pos.z; F._cfLN = 0; } else F._cfLN = (F._cfLN || 0) + 1;
    if (F._cfLN >= 15) {
      // 11/19 二つ目（中学生 bot 1080秒の負け：段0〜1で東へ外れ、門の東の窪地 (53,-82)・高さ94 から門の下 (4,-66)・高さ104 へ。道の点は四十一歩先・八m 上）：
      //   一番近い道の点（門の口の四歩より手前・四十五歩内）が六m 以上上なら戻す
      let best = null, bd = Infinity;
      for (const q of climbPoints()) {
        if (q[1] < GATE.z + 4) continue;
        const d = Math.hypot(P.pos.x - q[0], P.pos.z - q[1]);
        if (d > 45 || d >= bd) continue;
        const h = W.heightAt(q[0], q[1]);
        if (!W.walkable(q[0], q[1], h)) continue;
        bd = d; best = { x: q[0], z: q[1], h };
      }
      if (best && best.h - P.pos.y < 6) best = null;
      // 11/27 クラウド k365-03（K667 kaito 11/25「ワープは全部禁止」・司令塔 11/27 字の釦は足さない）：六m より遠い戻しは一コマで飛ばさず数秒かけて運ぶ（sgGlide）
      if (best) { const bb = best; F._cfLN = 0; sgGlide(rt, bb.x, bb.z, () => { P.pos.x = bb.x; P.pos.z = bb.z; P.pos.y = bb.h; P.mesh?.position.copy(P.pos); F._cfLX = bb.x; F._cfLZ = bb.z; }); return; }
    }
  }
  // 12/24 07時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0654 の★★「前へ進もうとしても進めない」二十三回・千三百八十秒の〔失〕）：
  //   城内の段で本人が門の西の物見櫓の脚の脇の高み (-17,-69)・高さ111 に上がると、どの向きへも一歩が通らず（道は七m 下）、印 (-16,-67) へ押し続けて動けなかった
  //   （描かずの見張り prototype/tools/_shig_gate17.mjs で置くと四十秒一歩も動かず）。段3.5・4 で、押しているのに二十秒で一・五m も動けず、
  //   三m 内に打ち合える敵がいなければ、一番近い歩ける道の角へ運ぶ（sgGlide・?k1224gs2=0 で前）
  if (K1224GS2 && (F.step === 3.5 || F.step === 4) && P.alive && !P.naka && !P.climb && !P.perch && F.castleRoute?.length) {
    const pushing = Math.abs(rt.player.inX || 0) + Math.abs(rt.player.inZ || 0) > 0.3;
    const mv = F._cfIX == null ? 9 : Math.hypot(P.pos.x - F._cfIX, P.pos.z - F._cfIZ);
    let foe = false;
    // 12/25 04時 クラウド 信貴山の持ち主（act bot 携帯 0349 の段4 392〜512秒★★：同じ物見櫓の脚の脇 (-17,-73) で七m 下の斜面の備へ押し続け百二十秒。
    //   斬り合いの揺れで一・五m を越える足踏みがあると数え直しになり運ばれなかった）：十五秒前の足場から三m の内の足踏みも止まりに数える（?k1225gm=0 で前）
    const mvLim = K1225GR && !/[?&]k1225gm=0(&|$)/.test(globalThis.location?.search || '') ? 3 : 1.5;
    // 12/26 02時50分 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0241＝504秒〔失〕「持ち場の務めを果たせず」：続きの段「土橋の殿」で本人が
    //   南口の北の窪み (-11,-119)・高さ98 に落ち、三m 上 (高さ101) の土橋の殿へ四〜八m 先から逆手の構えのまま六十秒寄れず、段の討0 で負けた。押していない間は数えなかった）：
    //   押していなくても、十二m 内に高さが二・五m 以上違う敵がいて同じ高さの敵がいなければ、窪みに落ちたとして止まりに数える（?k1226hw=0 で前）
    let hollow = false;
    if (!pushing && K1226HW && mv <= mvLim) for (const u of rt.army.units) {
      if (u.team === P.team || !u.alive || u.gone || u.isStruct || u.fleeing || u.downed) continue;
      if (Math.abs(u.pos.y - P.pos.y) >= 2.5 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12) { hollow = true; break; }
    }
    if ((pushing || hollow) && mv <= mvLim) for (const u of rt.army.units) {
      if (u.team === P.team || !u.alive || u.gone || u.isStruct || u.fleeing || u.downed) continue;
      if (Math.abs(u.pos.y - P.pos.y) < 1.5 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3) { foe = true; break; }
    }
    if (!(pushing || hollow) || mv > mvLim || foe) { F._cfIX = P.pos.x; F._cfIZ = P.pos.z; F._cfIN = 0; } else F._cfIN = (F._cfIN || 0) + 1;
    if (F._cfIN >= 20) {
      let best = null, bd = Infinity;
      // 12/25 03時50分 クラウド 信貴山の持ち主（act bot 携帯 0332 の段4 397〜487秒：本人が門の北の斜面の窪み (-12,-117) で三m 上の「東の斜面の備 二 二」へ押し続け、
      //   印は「塞」のまま九十秒動けず討1。三十m 内に道の角が無く運べなかった）：印が塞がれている間は五十m 内の角まで探す（?k1225gr=0 で前）
      const maxR = K1225GR && F.castleGuideBlocked ? 50 : 30;
      for (const q of F.castleRoute) {
        const d = Math.hypot(P.pos.x - q[0], P.pos.z - q[1]);
        if (d < 2 || d > maxR || d >= bd) continue;
        const h = W.heightAt(q[0], q[1]);
        if (!W.walkable(q[0], q[1], h)) continue;
        bd = d; best = { x: q[0], z: q[1], h };
      }
      // 12/25 05時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0444-2 の782秒★★「前へ進もうとしても進めない」：締めの間、本人が南口の内の奥 (6,-121) から
      //   南口の外の印 (0,-102) へ押し続けて動けず。近い道の角は本丸の内（同じく塀の向こう）を選んでいた）：火の回った後（paceEnjou）と締めの間は、
      //   南口の外の持ち場（honmaruAtPost の真ん中）が歩けて四十m 内なら、そこへ運ぶ（?k1225eg=0 で前）
      if (K1225EG && (F.paceEnjou || F.ending)) {
        const ex = TOP.x, ez = TOP.z + TOP.r + 4, eh = W.heightAt(ex, ez), ed = Math.hypot(P.pos.x - ex, P.pos.z - ez);
        if (ed > 3 && ed < 40 && W.walkable(ex, ez, eh)) best = { x: ex, z: ez, h: eh };
      }
      F._cfIN = 0;
      if (best) { const bb = best; sgGlide(rt, bb.x, bb.z, () => { P.pos.x = bb.x; P.pos.z = bb.z; P.pos.y = bb.h; P.mesh?.position.copy(P.pos); F._cfIX = bb.x; F._cfIZ = bb.z; }); return; }
    }
  }
  // 12/25 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0238：門を打つ段が202→292秒の九十秒、本人は門の印 (0,-65) の十三m 東
  //   (13,-63)・高さ106 の塀の脇で塀の上の木戸の弓へ向いたまま動かず、打って出・付け入りの後まで尾を引き十六分で討3）：門を打つ段で、押しているのに
  //   二十秒で一・五m も動けず、三m 内に同じ高さの敵がいず、打つ所から五m より遠ければ、土橋の正面 (門の六m 前) へ数秒かけて運ぶ（sgGlide・?k1225gg=0 で前）
  if (K1225GG && F.step === 3 && P.alive && !P.naka && !P.climb && !P.perch && F.gateHitPoint && !F.approachByRoad) {
    const pushing = Math.abs(rt.player.inX || 0) + Math.abs(rt.player.inZ || 0) > 0.3;
    const mv = F._cfGX == null ? 9 : Math.hypot(P.pos.x - F._cfGX, P.pos.z - F._cfGZ);
    const far = Math.hypot(P.pos.x - F.gateHitPoint.x, P.pos.z - F.gateHitPoint.z) > 5;
    let foe = false;
    if (pushing && far && mv <= 1.5) for (const u of rt.army.units) {
      if (u.team === P.team || !u.alive || u.gone || u.isStruct || u.fleeing || u.downed) continue;
      if (Math.abs(u.pos.y - P.pos.y) < 1.5 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3) { foe = true; break; }
    }
    if (!pushing || !far || mv > 1.5 || foe) { F._cfGX = P.pos.x; F._cfGZ = P.pos.z; F._cfGN = 0; } else F._cfGN = (F._cfGN || 0) + 1;
    if (F._cfGN >= 20) {
      F._cfGN = 0;
      const tx = GATE.x, tz = GATE.z + 6, th = W.heightAt(tx, tz);
      if (W.walkable(tx, tz, th)) { sgGlide(rt, tx, tz, () => { P.pos.x = tx; P.pos.z = tz; P.pos.y = th; P.mesh?.position.copy(P.pos); F._cfGX = tx; F._cfGZ = tz; }); return; }
    }
  }
  if (!P.alive || P.naka || P.climb || P.perch || W.walkable(P.pos.x, P.pos.z, P.pos.y)) { F._cfN = 0; return; }
  const moved = F._cfX == null ? 9 : Math.hypot(P.pos.x - F._cfX, P.pos.z - F._cfZ);
  F._cfX = P.pos.x; F._cfZ = P.pos.z;
  F._cfN = moved < 0.4 ? (F._cfN || 0) + 1 : 0;
  if (F._cfN < 6) return;
  let best = null, bd = Infinity;
  for (let r = 1.5; r <= 12 && !best; r += 1.5) for (let a = 0; a < 16; a++) {
    const x = P.pos.x + Math.cos(a / 16 * Math.PI * 2) * r, z = P.pos.z + Math.sin(a / 16 * Math.PI * 2) * r, h = W.heightAt(x, z);
    if (!W.walkable(x, z, h) || !W.walkable(x + .8, z, W.heightAt(x + .8, z)) || !W.walkable(x - .8, z, W.heightAt(x - .8, z))) continue;
    const d = Math.abs(h - P.pos.y) + r * .5;
    if (d < bd) { bd = d; best = { x, z, h }; }
  }
  if (!best) return;
  F._cfN = 0;
  { const bb = best; sgGlide(rt, bb.x, bb.z, () => { P.pos.x = bb.x; P.pos.z = bb.z; P.pos.y = bb.h; P.mesh?.position.copy(P.pos); F._cfX = bb.x; F._cfZ = bb.z; }); }   // K667：数秒かけて運ぶ
}
// 11/27 クラウド k365-03（K667 kaito 11/25「ワープは全部禁止」・司令塔：字の釦を足さない＝kaito 10/23 Simple）：止まりの救いの戻しは、
//   六m 内（または開戦二秒内）はその場で、遠ければ一・五〜四秒かけて本人を行き先へ運ぶ（一コマ半m ほど・カメラも付いて行く）。運び終えたら done
function sgGlide(rt, x, z, done) {
  const P = rt.player?.u, F = rt.flags; if (!P) return false;
  const d = Math.hypot(x - P.pos.x, z - P.pos.z);
  if ((rt.t || 0) < 2 || d <= 6) { done(); return true; }
  if (F._sgGlide) return false;
  F._sgGlide = { fx: P.pos.x, fz: P.pos.z, fy: P.pos.y, tx: x, tz: z, ty: rt.world.heightAt(x, z), t: 0, dur: Math.min(4, Math.max(1.5, d / 5)), done };
  return false;
}
function sgGlideTick(rt, dt) {
  const F = rt.flags, G = F._sgGlide, P = rt.player?.u; if (!G || !P) return;
  if (!P.alive || rt.over) { F._sgGlide = null; return; }
  G.t += dt; const k0 = Math.min(1, G.t / G.dur), k = k0 * k0 * (3 - 2 * k0);
  const x = G.fx + (G.tx - G.fx) * k, z = G.fz + (G.tz - G.fz) * k;
  P.pos.x = x; P.pos.z = z; P.pos.y = Math.max(G.fy + (G.ty - G.fy) * k, rt.world.heightAt(x, z));
  P.mesh?.position.copy(P.pos); P.moveTo = null; if (P.vel) { P.vel.x = 0; P.vel.z = 0; }
  if (k0 >= 1) { F._sgGlide = null; G.done(); }
}
function honmaruBlockedDefender(rt, u) {
  const p = rt.player.u, F = rt.flags;
  // 下の曲輪の口でも同じ：本人が口の地上に着いているのに、柵・壁越しで届かない守兵で確保が止まらない（11/17 キ四：act bot が (-33,-191) で構えたまま 1080秒失敗）
  if (F.step === 3.5 && !F.lowerTaken) {
    const z1 = F.SZ?.byId.ridge1;
    const mouthX = RIDGE1.x, mouthZ = RIDGE1.z + RIDGE1.r;
    const atMouth = Math.hypot(p.pos.x - mouthX, p.pos.z - mouthZ) < 22 &&
      Math.abs(p.pos.y - rt.world.heightAt(mouthX, mouthZ)) < 8;
    return !!z1 && !p.naka && Math.abs(p.pos.y - rt.world.heightAt(p.pos.x, p.pos.z)) <= 2.5 &&
      (z1.test(p.pos.x, p.pos.z) || atMouth) && z1.test(u.pos.x, u.pos.z) &&
      (Math.abs(u.pos.y - p.pos.y) >= 3 || rt.army.wallBetween(p.pos, -1, u.pos));
  }
  const zone = F.SZ?.byId.shu;
  return F.step === 4 && zone && honmaruAtPost(rt) &&
    zone.test(u.pos.x, u.pos.z) &&
    (Math.abs(u.pos.y - p.pos.y) >= 3 || rt.army.wallBetween(p.pos, -1, u.pos));
}
// 曲輪の制圧と同じく、地上で戦える守兵だけを数える。
// 倒れた兵・櫓の上・南口の持ち場の外に残る兵で、確保済みの南口の終幕を止めない。
// 初期の守備隊だけでなく、降伏拒否や炎上の後に打って出た兵も含める。
function honmaruDefendersGone(rt) {
  const zone = rt.flags.SZ?.byId.shu, p = rt.player.u.pos;
  if (!zone) return false;
  return !rt.army.units.some((u) => u.team !== rt.player.u.team && siegeFighter(u) && !u.group?.k26 &&
    Math.abs(u.pos.y - rt.world.heightAt(u.pos.x, u.pos.z)) < 3 &&
    zone.test(u.pos.x, u.pos.z) &&
    // 曲輪の確保では遠くの新手を数えない。南口でも同じ扱いにし、近くの新手との戦いは残す。
    (!(u.group?.isReserve || u.group?._rsv || u.group?._far) || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 14) &&
    // 本人が持ち場に着いているのに、柵・壁越しで届かない守兵は数えない（立ち止まった敵で城取りが止まらない）
    !honmaruBlockedDefender(rt, u));
}
// 南口を離れた後に、以前の滞在時間だけで城取りを認めない。
// 11/19 クラウド 信貴山の持ち主：bot の記録に、本人が四十歩内で狙う敵（bot と同じ選び方）の場所・組・高さの差を残す（曲輪の段で印から離れて歩いた訳を見る）
function sgBotAim(rt) {
  const me = rt.player.u, e = rt.army.nearestEnemy?.(me, 40, (o) => o.type !== 'dummy' && !o.noTarget && !((o.fleeing || o.group?.routed) && !o.name));
  return e ? `狙${Math.round(e.pos.x)},${Math.round(e.pos.z)}${e.group?.name || ''}${Math.round(e.pos.y - me.pos.y)}命${Math.round(e.hp)}` : '';
}
function honmaruPostReached(rt) {
  const F = rt.flags, z = F.SZ?.byId.shu;
  // 上階や切岸の下は、平面の座標が重なっても南口の持ち場ではない。
  if (!honmaruAtPost(rt)) return false;
  // 南口に居る時間だけで、まだ敵の本丸を取ったことにしない。
  if (F.step === 4 && F.lowerTaken && z?.owner === ZONE_STATE.FRIEND && honmaruDefendersGone(rt)) return true;
  // 11/19 クラウド 信貴山の持ち主：火が回った後、本人が南口の外の印 (0,-83) に三百秒立ち、近くの敵は逃げる者と小勢だけなのに、
  //   本丸の確保の判定が戻らず守る秒が数えられず1080秒の負け（act bot 01:34 討27）。火が回った後は、印の六歩内の地上に立ち、
  //   十四歩内に打ちかかれる敵がいなければ口を固めている事にする（館の奥の守兵は火で退く）
  if (F.step !== 4 || !F.lowerTaken || !F.paceEnjou) return false;
  const P = rt.player.u, p = P.pos;
  if (P.naka || Math.abs(p.y - rt.world.heightAt(p.x, p.z)) > 2.5 || Math.hypot(p.x - TOP.x, p.z - (TOP.z + TOP.r + 7)) > 6) return false;
  // 11/19 07:4x クラウド 信貴山の持ち主：本人を追う小勢（k26）が南口の七〜十三歩に出るたびに口を固める秒が0に戻り、本人が小勢を追って口を離れ、
  //   西の尾根道を回って戻るうちに1084秒の負け（act bot 07:36 守20・降1・火1 のまま 538〜1084秒）。小勢は本丸の守兵と同じく数えない
  return !rt.army.units.some((u) => u.team !== P.team && siegeFighter(u) && !u.group?.k26 && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 14 && !rt.army.wallBetween(p, -1, u.pos));
}
// 六歩ごとの角で待ち直さず、一つの段の道全体で二十五秒まで先手を待つ。
function waitForCastleAllies(rt, route, near, from = 1) {
  if (!(near > 16 && near < 90)) return false;
  const waits = rt.flags.guideWaits || (rt.flags.guideWaits = new WeakMap());
  // 11/22 クラウド 信貴山の持ち主（一時間）：本丸の段で待つ十五秒、声の後は何も起きず「印に着いても6秒なにも起きない」★★（act bot 11/22 00:24 351秒 (-46,-132)）
  //   →待ち始めに、道の三つ先の角から松永の小勢（四人）を本人へ打って出させる（構えて待て＝寄せる敵を受ける。一つの道に一度だけ）
  if (!waits.has(route) && !rt.flags.ending) {
    // 12/05 kaito2 毎時（K712）：三つ先の角が画面の中なら、四〜六つ先の角で画面の外の所を使う（見えている所に急に湧かせない）。無ければ出さない
    let q = route[Math.min(route.length - 1, from + 3)];
    if (!/[?&]k712off\b/.test(globalThis.location?.search || '')) { q = null; for (let j = from + 3; j <= from + 6 && j < route.length; j++) if (!inViewSpot(rt, route[j][0], route[j][1], 3)) { q = route[j]; break; } }
    const p = rt.player.u.pos, dx = q ? p.x - q[0] : 0, dz = q ? p.z - q[1] : 0;
    // 12/12 16時半 クラウド 信貴山の持ち主（act bot 携帯 1624：城内の段 274秒、小勢の波の残り十人に、この待ちの四人が重なって十四人・
    //   気力の尽きた本人が囲まれ 306秒に倒れた〔失〕）：波と同じく、本人の三十m 内に打ちかかる小勢が六人以上いる時は出さない（?k1212kc=0 で前）
    if (q && Math.hypot(dx, dz) > 8 && !(K1212KC && k26NearCount(rt) >= 6)) {
      const g = enemyGroup(rt, { faction: 'matsunaga', name: '本人を狙う松永の小勢', anchor: { x: q[0], z: q[1] }, facing: Math.atan2(dx, dz), formation: 'yari', order: 'attack', aggro: 20, seekRange: 30, width: 2, morale: 75, fleeDir: { x: 0, z: -1 }, dmgMult: 0.4 },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }], MATSU));
      placeGroup(rt, g, q[0], q[1]);
      g.order = 'attack'; g.focus = rt.player.u; g.k26 = true; g.k26Born = rt.t; g.defMult = 4;
      for (const u of g.units) { u.target = rt.player.u; u.aiT = 0; }   // K712：角の陰から本人へ寄せる
    }
  }
  // 11/18 クラウド 信貴山の持ち主：二十五秒、印の上で何も起きず立たされた（act bot 20:4x 535秒 interior (-37,-90)「印に着いても6秒なにも起きない」★★）。
  //   待つのは四秒までにし、待ち始めに組頭が先手を呼ぶ声を掛ける（本人が待つ訳が分かるように）
  if (!waits.has(route)) {
    // 同じ角で見通しを待った時間も、先手を待つ四秒に含める。
    const cornerWait = rt.flags._cornerWaitI === from ? Math.max(0, rt.t - rt.flags._cornerWaitT) : 0;
    waits.set(route, rt.t + Math.max(0, 4 - cornerWait));
    rt.say('組頭', K1211S ? '先走るな！　先手と足並みをそろえよ！' : '先走るな！　ここで槍を構え、先手を待て！', 3.5);
  }
  return rt.t < waits.get(route);
}
// 入口まで攻めて守兵の七割五分を崩せば、残兵は退く。櫓・負傷兵を探す全滅待ちにしない。
function withdrawBrokenSection(rt, id, groups) {
  const P = rt.player.u, zone = rt.flags.SZ.byId[id];
  if (P.naka || !zone.test(P.pos.x, P.pos.z) ||
      Math.abs(P.pos.y - rt.world.heightAt(P.pos.x, P.pos.z)) > 2.5) return;
  let total = 0, live = 0;
  for (const g of groups) {
    total += g.initial;
    for (const u of g.units) if (siegeFighter(u)) live++;
  }
  if (!total || live > total * 0.25) return;
  for (const g of groups) {
    g.noRout = false; g.retreatOnly = true; g.focus = null;
    for (const u of g.units) if (siegeFighter(u)) {
      u.fleeing = true; u.target = null; u.aiT = 0;
      u.moraleFleeDir = g.fleeDir || { x: 0, z: -1 };
    }
  }
}
const shigisan = {
  // 12/19 08:5x クラウド 信貴山の持ち主（act bot 携帯 描かず 0828：逆寄せの七波目、命108→56 を十五秒で失い 701秒に「退」で締まる・受けた傷の二番目は弓 75〜91）：
  //   組が決めた本人への倍（新手・斜面の備の六割など）を矢にも効かせる（軽くする向きだけ・army_ranged.js arrowGroupMult。?k1219ar=0 で前）
  arrowGroupMult: typeof location === 'undefined' || !/[?&]k1219ar=0(&|$)/.test(location.search),
  gunGroupMult: true, // 木戸の守兵に決めた傷の倍率を矢弾にも効かせ、門脇での連続被弾を抑える。
  // 11/19 係（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  realCap: isTouch ? 250 : 250 + fujinRealN('shigisan'),
  resumeSteps: [[1, 'climb'], [2, 'tower'], [3, 'gateFight']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  terrainCameraLift: false, // 切岸の上へ持ち上げず、斜面の手前へ寄せて道を見る。
  selfFrameMinDistance: 2.5, // 柵際で寄った時は、本人の胴へ振り向かず前を見る。
  maxFramedFov: 65, // 狭い所で全身を収めようとして、陣笠を大きく歪めない。
  terrainLookWeight: 0.25, // 切岸を避けた直後も、本人の頭より進む道を優先する。
  // 門前で縁の上を見上げる間は、足を画面に入れるために見下ろし直さない（10/29 採点）。
  // 窪地の底を真上から見下ろさず、目の高さへ下げて縁の上の柵と櫓を画面の上に入れる（10/28 採点）。
  camLift: -.6,
  // 視点の地形回避は共通処理へ任せ、門前でも本人が向けた方角を保つ。
  hideMissionDots: true,
  // 顔を覚えていない時も黒い影を固定せず、撮れた本人の顔を一度だけ出す。
  waitForPortrait: true,
  // 行き先はいつも黄色の印一つ。青い「ついていく相手」を同時に出さない（AL・AS）。
  noLeaderFollow: true,
  // 共通の「味方の小勢・敵の小勢」（六人ずつ湧く見せかけ）は足さない（AQ・AT・AW6）。城兵は曲輪の持ち場の本物だけ。
  frontlineDensity: false,
  pinOnlyDestination: true,
  // 12/12 07:4x クラウド 信貴山の持ち主（act bot 携帯 0724・0737 の二本が段5 で時間切れ〔失〕）：下の曲輪の周りの塀の裏の撃ち手（K826・塀越しで斬れない）を
  //   四十m 内に見つけるたびに追い、印「本丸へ続く尾根道」へ向かわず五百〜八百秒さまよった。試しの遊び手だけ追わずに印へ向かう（playbot.js・佐和山と同じ。人の遊びは変わらない）
  botSkipWallGuns: true,
  botWallGunNear: 6,   // 12/12 18時半：六m 内で同じ高さの撃ち手は追わずとも斬る（道の上に立って塞ぐ時。playbot.js）
  goalSignOnly: true, // 11/4：行き先は頭上の金の▼一つだけ（持ち場のピンの上向きの矢印を重ねない。AV15・BH6）
  singleDestinationArrow: true, // 行き先の印一つに、足元からの道の矢印を重ねない（⑧・AJ）。
  enemyTriangleSigns: true,
  enemyTriangleAll: true, // 密集した城兵や行き先の印に近い敵も、所属の赤い▼を間引かない。
  // 手前の味方・旗・切岸へ、奥の城兵の印だけを透かして重ねない。
  enemySignDepthTest: true,
  // 隊幅に沿った架空の三点ではなく、見えている軽い城兵本人の頭上へ付ける。
  lightEnemyTriangleSigns: true,
  lightEnemySignRange: 170,
  lightEnemySignVisible: (rt, p) => sightPoint(rt, p, 170, true, 0.8),
  // 肩越しの視点から体が隠れる敵には印だけを浮かせない（通し確認の斜面・後方）。
  enemySignVisible: (rt, u) => sightScreenUnit(rt, u),
  keepBattleSigns: true, // 行き先の案内中も、将の名札と敵全員の赤い▼を残す。
  forceBarAlways: true, // 両軍の人数の棒を、行き先の案内中も表示する。
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  quietMiss: true,
  noPlayerFoot: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  // 通し確認：中央の追撃・目標の重ね書きで、天主の火と行き先の名を隠さない。
  quietCenterCalls: true,
  // 使番の知らせ・諸将の声・降伏拒否は、火の手や打って出の理由として戦の途中にも伝える。
  speechAllowed: (rt, who) => rt.over || !!rt.flags.ending ||
    /^(使番|信忠の使番|織田信忠|筒井順慶|筒井の侍|明智光秀|松永久秀|松永久通|松永の侍|組頭|足軽)$/.test(who),
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || /討死|討ち取|崩れ|三の丸から火の手/.test(text),
  // 11/6 fixc1429：右上の目標は①〜⑤を始めから全部並べ（stages.js の段・goals5）、段の中で言い替えない（九1・十1）。
  //   「敵を何人討つ」で埋めない（三1）。一行の札も今の段の字をそのまま出す。
  stageGoalsOnly: true,
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 命懸けの戦場（11/9 徳川A：弱めて入れる。突然の討死は二つまで・三分過ぎから）
  missions: SG_GOALS,
  missionOf(rt) {
    const F = rt.flags;
    if (F.ending || rt.over) return 4;
    return F.step >= 4 ? 4 : F.step >= 3.5 ? 3 : F.step >= 3.2 ? 2 : F.step >= 2 ? 1 : 0;
  },
  missionHeading(rt) { return SG_GOALS[this.missionOf(rt)]; },
  // 火を見届ける操作は終幕にも必要。自動確認だけ、天主の印へ向く操作を続ける。
  botDuringEnding: (rt) => !!rt.flags.ending && rt.markers.some((m) => m.id === 'keep'),
  missionSignTarget: shigisanFoe,
  foeMarkVisible(rt, u) { return u === this.commanderSignTarget(rt); },
  // 久秀は屋内で自害する大将。討取りの対象にせず、地図と戦場の大将印だけを出す。
  commanderSignTarget(rt) {
    const u = rt.flags.ehon?.lord;
    return !rt.flags.ending && !rt.over && u?.alive && !u.gone && !u.dying ? u : null;
  },
  missionPin(rt) {
    const F = rt.flags, p = rt.player;
    if (rt.over || !p.u.alive) return null;
    const q = F.missionPin || (F.missionPin = { always: true, silent: true, arrow: false });
    const enemy = shigisanFoe(rt);
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false;
    q.defend = false; q.route = false; q.gate = false; q.marker = null;
    q.r = q.hide = .5; q.y = undefined;
    // 落城の語りの間も、燃える天主を見上げる案内を残す。
    // 通常の行き先は終幕で止めるため、天主の印をここで直接返す。
    if (F.ending) {
      const keep = rt.markers.find((m) => m.id === 'keep');
      if (!keep) return null;
      q.key = 'keep'; q.marker = keep; q.route = true;
      q.x = KEEP_AT.x; q.z = KEEP_AT.z;
      q.y = rt.world.heightAt(q.x, q.z) + KEEP_AT.viewH;
      return q;
    }
    if (enemy) {
      if (p.inRange && p.rangeCueTarget === enemy) return null;
      q.key = 'foe'; q.unit = enemy; q.enemy = true;
      q.x = enemy.pos.x; q.z = enemy.pos.z;
      return q;
    }
    const id = this.guideMarker(rt);
    const marker = rt.markers.find((m) => m.id === id);
    let pos = marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos);
    const defending = sgHolding(rt);
    const postArrived = defending && F.step === 2 && towerPostReached(rt);
    // 着いた後も持ち場のピンを残す。敵が消えた同じコマで守りへ替える。
    if (defending && id !== 'enjou') pos = F.step === 2 ? F.approachByRoad && !postArrived ? F.approachGuide : TOWER_POST
      : F.step === 1 ? F.gateGather : F.castleGuidePoint;
    if (!pos) return null;
    q.key = id; q.marker = marker; q.x = pos.x; q.z = pos.z; q.y = pos.y;
    // 守る範囲を白い破線の輪と小旗で囲まない（10/28 採点）。ピン一つで示し、判定の半径は変えない。
    q.waiting = defending; q.defend = false; q.route = !defending;
    q.gate = F.step === 3; q.r = q.hide = defending ? 1.1 : .5; // 輪だけ小さくし、持ち場の判定は保つ。
    q.arrived = defending && (F.step === 2 ? postArrived
      : Math.hypot(p.u.pos.x - q.x, p.u.pos.z - q.z) < 3.2);
    return q;
  },
  introText: '筒井の先手と尾根道を登り、大手の木戸を掛矢で打つ。打って出た松永勢を退け、本丸の南口へ攻め入る。',   // 11/5：断りの一文をやめた（五4）
  compactIntro: true,
  introTaskFirst: true, // 城の紹介より先に、最初の下知と勝つ条件を読む。
  noticeOnce: true, // 同じ下知・使番の知らせは一戦に一度だけ。
  sideTaskAfter: Infinity, // 櫓の中を取る別任務で、打ち手の守りと曲輪取りを邪魔しない。
  battleVoices: { lines: { ally: {
    ambient: ['信貴山の城を囲んでおる。先手と進め', '尾根道では前の仲間に続け', '松永勢は曲輪におる。槍をそろえよ'],
    order: ['信忠「諸口の味方と寄せよ。尾根の口を押さえよ！」'],
  }, enemy: {
    ambient: ['松永の城を守れ。木戸を渡すな！', '久秀様と久通様は本丸の館におられる。持ち場を守れ！'],
    push: ['尾根の口で押し返せ！'],
    waver: ['次の曲輪へ下がれ。列を立て直せ！'],
  } } },
  noHorse: true, // 山城の細い石段を登る。徒歩で出る
  // 坂や櫓を避けた後も、本人の胴が下端から消えるほど空を見上げない（328巡目）。
  // 見回し・狙い・屋内・終幕は元の視点を使う。方向用のベクトルは門前と共用する。
  frameRoadCamera(rt, camera) {
    const P = rt.player, u = P.u;
    if (!SETTINGS.autoCam || !u.alive || u.naka || rt.over || rt.flags.ending || rt.game?.photo ||
        P.aiming || P.lock || P.cine || P.camShot || P.camFixed || P.overHold || P.fpK > .01 || (P.lookIdle || 0) < .7) return;
    const look = rt.flags.entranceLook;
    camera.getWorldDirection(look);
    const span = Math.max(.001, Math.hypot(look.x, look.z));
    if (Math.hypot(look.x, look.z) < .001) {
      const yaw = P.yaw + (P.camYawOff || 0);
      look.x = Math.sin(yaw) * span; look.z = Math.cos(yaw) * span;
    }
    const distance = Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z);
    const halfFov = Math.atan(Math.tan(camera.fov * Math.PI / 360) / camera.zoom);
    const bodyPitch = Math.atan2(u.pos.y + 1.2 - camera.position.y, Math.max(.5, distance));
    const maxPitch = Math.min(.2, bodyPitch + halfFov * .7);
    if (Math.atan2(look.y, span) <= maxPitch + .000001) return;
    look.y = span * Math.tan(maxPitch);
    look.add(camera.position);
    camera.lookAt(look);
  },
  // 門前では地形回避の押し上げを短い肩越しへ戻し、山頂まで空を残す。
  // 描く地面も調べ、背後が斜面なら高く逃げず本人へ寄る。
  frameCastleEntrance(rt, camera) {
    const P = rt.player, u = P.u, W = rt.world, p = u.pos;
    if (!u.alive || u.naka || rt.over || rt.game?.photo || P.aiming || P.fpK > .01 ||
        P.lookIdle < .7 || p.z < GATE.z - 3 || Math.hypot(p.x - OPEN_PT[0], p.z - OPEN_PT[1]) > 70) return;
    const yaw = P.yaw + (P.camYawOff || 0), sx = Math.sin(yaw), sz = Math.cos(yaw);
    const eye = rt.flags.entranceEye, look = rt.flags.entranceLook;
    // 尾根の伏兵と斬り合う間（10/30）：筒井の手の頭越しに見下ろし、目の前の乱戦を画面に入れる（上を向いて城だけを写さない）
    const F = rt.flags, ambFight = F.amb && (F.step | 0) <= 1 && ambLive(F.amb) && (!K150AMB || F.ambSeen);
    // 11/19 クラウド 信貴山の持ち主（見回り写真 docs/evidence_cloud_1118/patrol_08/shigisan_200s_kabe.png）：掛矢の段は肩越しが
    //   木戸の扉の高さに入り、画面の三分の二が黒い扉で本人は頭だけ、扉の向こうの敵の印だけが板の上に浮いた。
    //   木戸の正面の九歩内では軒より上から扉越しに見下ろし、打つ扉と内で構える松永勢を一つの画に入れる（軒の屋根は gateRoofSight が隠す）。
    const gateFight = F.step === 3 && p.z > GATE.z - 1 && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 9;
    // 10/31：3.4m では本人に重なる筒井の手の頭と背旗に伏兵が隠れた。もう一段高く、少し見下ろして頭越しに斬り合いを入れる。
    eye.set(p.x, p.y + (ambFight || gateFight ? 4.6 : 2.35), p.z);
    const cx0 = camera.position.x, cy0 = camera.position.y, cz0 = camera.position.z;   // 12/28 文句の束7 (1)(3)：皆のカメラが決めた所を覚える
    camera.position.copy(eye);
    for (let d = .5; d <= 4.5; d += .5) {
      const x = p.x - sx * d, z = p.z - sz * d;
      const floor = Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
      if (floor + .8 > eye.y) break;
      look.set(x, eye.y, z);
      camera.position.copy(look);
    }
    const hit = P.camBlockHit(eye, camera.position);
    if (hit !== null) camera.position.lerpVectors(eye, camera.position, Math.max(0, hit - .12));
    // 12/28 kaito2 文句の束7 (1)(3)（土橋 (14.4,-60.3)・輪と土だけ・本人が映らない）：後ろがすぐ斜面・塀だと一歩も下がれず、目が本人の頭の真上
    //   （横 0〜1m・高さ 2.35〜4.6m・見下ろし 47〜62 度）に残り、頭の 1m 内なので本人が隠れた。下がれたのが 1.2m 未満の時はこの門前の画をやめ、
    //   皆のカメラ（体よけ・壁の寄せを持つ）が決めた所のままにする（?try=1 か ?mk1228s=1・?mk1228s=0 で前）
    if (MK1228S && Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < (K0102SGK && (ambFight || gateFight) ? 2.4 : 1.2)) { camera.position.set(cx0, cy0, cz0); return; }
    // 足元の印へ視線を落とさず、門の上に主郭と望楼を重ねる。
    const distance = Math.hypot(TOP.x - p.x, TOP.z - p.z);
    const rise = ambFight ? -.2 : gateFight ? -.1 : Math.max(.08, Math.min(.32, (W.heightAt(TOP.x, TOP.z) + 3.5 - eye.y) / Math.max(1, distance)));
    look.set(p.x + sx * 18, eye.y + rise * 18, p.z + sz * 18);
    // K365 クラウド36（描かずの見張り 300 秒に 94 秒）：山頂を見上げると本人の胸が画面の下へ外れていた。
    //   見上げても胸が画面の下の一割の内に残る所までにする（城は胸の上に残る）
    {
      const c = camera.position, hd = Math.max(.5, Math.hypot(c.x - p.x, c.z - p.z)), span = Math.hypot(look.x - c.x, look.z - c.z);
      const halfV = Math.atan(Math.tan(camera.fov * Math.PI / 360) / camera.zoom);
      const maxPitch = Math.atan2(p.y + 1.2 - c.y, hd) + halfV * .8;
      look.y = Math.min(look.y, c.y + span * Math.tan(maxPitch));
    }
    camera.up.set(0, 1, 0); camera.lookAt(look);
    P.camPos.copy(camera.position);
  },
  jinkei: JIN,
  // 11/21 クラウド 信貴山の持ち主（K582 の関所・act/せっかち bot 76・101秒 climb「明智の後詰 一」6人が (94〜98,10〜14) で一点に重なる★★ 4回に2回）：
  //   麓の織田の塊（fujin_layout の sgO*・持ち場で待つ表）は武将に付けた塊（K456）として明智光秀らの横の持ち場へ 'move' を出し、寺の東の斜面で届かず詰まった。
  //   城を囲む織田の塊は武将に付いて行かず持ち場で待つ（鴫野の fujinFollowHold と同じ形）。松永方は表の stayPut・noEngage のまま
  fujinFollowHold: (rt, g) => g?.team === 0 && !g._sgUp,
  //   同じ塊が共通の起こし（fujin_wake.js K457）の「かかれ」で山の斜面へ寄せ、本丸の段と終わりに (93,-26)・(39,66) で6〜12人が重なった★★（直した後の bot 20:43・20:46）→起こさず囲みの持ち場で待つ（雑賀の fujinWakeHold と同じ形）
  // 11/28 クラウド k365-cloud-03（01 の織田編の章の通し 196秒 倒れ）：木戸の右脇の段（step 2）で松永の東の斜面の備（布陣の塊）が起き、本人を鉄砲一発50で撃った。
  //   門が破れるまで（step 3 の前）は松永方の布陣の塊も起こさず持ち場で待たせる（金ヶ崎・墨俣の 01 の直しと同じ形）。門の矢と櫓の守りはそのまま
  // 11/28 09:25 クラウド 信貴山の持ち主（K582・act bot 携帯 0925 262秒 倒れ・討0）：門を打つ段（step 3）で起きた東の斜面の備三組（29人・鉄砲入り）が
  //   打って出の段に門の外の東 (42〜46,-50〜-56) へ下り、本人に鉄砲39・侍46・足軽39が重なった → 門が破れるまで（step 3.5 の前）は持ち場で待つ
  fujinWakeHold: (rt, g) => (g?.team === 0 && !g._sgUp) || (g?.team === 1 && (rt.flags.step ?? 0) < 3.5),
  // 共通の民の描画・兵と火の接近判定を使う。兵数・当たり・戦功には入れない。
  // 山の高低差と個別の再避難路を使い、小谷の里道専用の逃走へ切り替えない。
  // 地面の焚火（大きさ1.3）も避け、篝火（大きさ0.7）は見物を妨げない。
  // 見物は兵四十歩・地面の火二十二歩の外から。歩く兵が近づいても四十歩で逃げる。
  // 山門・畦の曲がり角では道沿いの距離で子・年寄りを待つ。再避難でも安全な大人が付き添う。
  // 親子・年寄りの組は初めに遅い人の走る速さへそろえ、大人だけが先行して待つ動きを抑える。
  // 近景も七人分を使い回し、里の町人・商人を百姓へ替えない。
  // 門・櫓や退場済みの兵を見物せず、軽い包囲兵も含めて尾根・柵・民家の壁に隠れない兵へ顔を向ける。
  // 山門・民家の角では、組から隠れても本人に見える兵を探し直す。
  // 待ち場所では二分歩以内まで進む。前後の到着のずれを含めても、一・四歩の間隔を九分歩より広く保つ。
  // 初めの場所が危険なら下り道を八歩以内ごとに探し、近い安全な所で親子そろって待つ。
  // 迂回して角を越えた民は、六歩以内の通れる次の角へ合流し、危険な角へ逆戻りしない。
  // 家並み・井戸・斜めの柵の外接四角で、実際には通れる参道や畦を塞がない。
  // 歩き先は五分の一秒ごとに再確認し、移動した兵や新しい火へ走り込み続けない。
  // 落城後も寺と里の火を見張り、まだ下り道にいる家族の避難を続ける。
  civilianCrowd: { evacuateAfterBattle: true, groundAllowed: peopleGroundAllowed, preciseSolids: true, presentSoldiersOnly: true, watchLightSoldiers: true, bands: PEOPLE_BANDS, watchRouteFallback: true, watchRouteStep: 8, modelKinds: ['farmer', 'woman', 'child', 'monk', 'elder', 'merchant', 'townsman'], watchDistance: 40, approachDistance: 40, watchFires: true, fireSize: 1, individualDanger: true, escapeDanger: true, heightAware: true, preciseRoute: true, reachableRoute: true, rejoinRoute: true, recheckEscapeStep: true, refugeSpacing: 1.4, refugeReach: 0.2, continueFromRefuge: true, personalSpace: 0.9, watchSoldiers: true, watchSight: true, individualWatch: true, watchBuildings: true, keepTogether: true, keepFamiliesTogether: true, familyGap: 8, familyAlongRoute: true, familyAfterRefuge: true,
    // 寺と里の者が同じ畦へ合流しても、待つ家族や前の人をすり抜けない。
    // 道選びと実際の歩みに同じ間隔を取り、空いた道脇へ回る。
    keepCivilianSpacing: true, moveSpacing: 0.85,
    // 近い組の逃げ始めにも気付く。尾根・堂・家並みの陰では十二歩以内の声だけ届く。
    // 合図は三秒で切り、山の反対側や遠い里まで一斉に逃げ出させない。
    neighborAlarmDistance: 24, neighborAlarmDuration: 3, noticeHearingDistance: 12, watchTerrainSight: true,
  },
  noDistantBattle: true, // 固有の備え表だけを使い、別の本陣や押し合いを自動で重ねない。
  noAvHost: true, // 11/5 専門家の目：隊の後ろの軽い段を付けない（筒井の陣の旗本・本丸の北に描いた兵の段が重なった。小谷・三木と同じ）。
  noTaisho: true, // 自害の戦を、共通の城主討取り勝利にしない。両将はこの戦で置く。
  noWake: false, // 包囲の同じ兵を近い所から本物へ替える。城の守備は増やさない。
  noReserve: true, // 麓の兵を主人公の補充兵へ変えない。
  // 11/19 クラウド k365-cloud-03（司令塔：段4が長い。act bot で付け入りの後、門の内 (0,-60〜-78) に新手が次々出て最大44人と二百秒斬り合い、
  //   印が門の内で止まったまま曲輪へ進めなかった）：付け入りの段で本人が門の三十歩内にいる間は新手を出さず、曲輪の側へ進んでから出す（敵の強さ・数の上限は同じ）
  frontFillWhen: (r) => !(r.flags.step === 3.5 && !r.player.u.naka && Math.hypot(r.player.u.pos.x - GATE.x, r.player.u.pos.z - GATE.z) < 30),
  reserveRelease: (r) => !(r.flags.step === 3.5 && !r.player.u.naka && Math.hypot(r.player.u.pos.x - GATE.x, r.player.u.pos.z - GATE.z) < 30),
  wakeRoom: 247, // 包囲の交代兵を含め、実兵は二百五十人ほどまで。
  openingSafe: 12, // 下知と敵の姿を確かめる間は、手傷と落馬を防ぐ。
  // 11/6 fixc0814：attackWarningDelay（向きの合図から一秒は当てない）をやめた。八秒より間を空けて射る弓・鉄砲は一発ごとに合図からやり直しになり、
  //   門前の矢玉も曲輪の槍も本人に一度も当たらず、始めから勝ちまで命が百のままだった（描いて遊んだ写真と流しで当たり0回。十3・二3）。
  meleeThreatRange: 4.5, // 別の段や離れた控えを、目前の打ち手として囲まない。
  meleeThreatHeight: 3,
  releaseGuardForAttack: true,
  waitGuardButtonText: '押し続けて防ぐ',
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u;
    if (enemy.playerOpeningBlocked || enemy.atk || enemy.swing && !enemy.swing.done ||
        Math.abs(enemy.pos.y - u.pos.y) > 1.5 ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) > P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust') ||
        !localClear(rt.army, enemy.pos, u.pos, true)) return false;
    // 別の兵が打ち込む時は守りを保つ。打ち終わりだけ、構えの長押しを解いて反撃へ。
    for (const e of rt.army.units) {
      if (e.team === u.team || !e.alive || e.fleeing || e.woundOut || e.gone || e.noTarget || e.playerOpeningBlocked) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.abs(e.pos.y - u.pos.y) < 3 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5 &&
          localClear(rt.army, e.pos, u.pos, true)) return false;
    }
    return true;
  },
  armySignals: false, // 合図は siegeSignal で鳴らす。「敵を退け」を味方の退却と誤読させない。
  compactThreats: true, // 「前・敵の槍」だけでなく、向きと防ぎ方を短く伝える。
  avoidWaymarkThreats: true, // 危険札は尾根道の印と距離を覆わない。
  strictHits: true, // 続けて打たれた時も、手傷を自動で軽くしない。
  enemyTactics: { advance: false, withdraw: false, flank: false, reinforce: false },
  // 12/27 11時50分 クラウド 信貴山の持ち主（act bot 携帯 描かず 1131 の393〜423秒：曲輪の段で印 (-36,-79) の一m に「西の斜面の備 三 一」の侍が居て、遊び手は受けてばかりで三十秒突かず段4 が討0）：
  //   縛りを解いた曲輪の段の間は、命が半分より多ければ受けの最中も突きを消さない（川田・道明寺と同じ共通の botKeepStrike・遊び手だけ・?k1227ks=0 で前）
  botKeepStrike(b) { if (/[?&]k1227ks=0(&|$)/.test(globalThis.location?.search || '')) return false; const u = b.player?.u; return !!(K1227BO && u?.alive && u.hp > u.maxHp * 0.5 && sgBotOrdersOff(this)); },
  get botOrders() { return !K1227BO || !sgBotOrdersOff(this); }, // 柵の口への回り道・門の外の持ち場を、遊び手の突進で上書きしない。
  // 12/27 05時半 クラウド 信貴山の持ち主（描かずの足跡：曲輪の段 step 3.5 の 396〜405秒、斜面の備の足軽が一・七m・同じ高さ・塀なしで本人を打ち命110→81、本人の当て0 のまま）：
  //   botOrders が遊び手の性格の突き・寄せを止め、三m 内の受けの返しだけにしていた。曲輪の段（step 3.5）だけ縛りを解く。本丸の段（step 4）まで解くと 863秒に囲まれて倒れた（0541）ので前のまま。?k1227bo=0 で前
  // 11/14 クラウドす：待つ備・新手は本人と同じ段（高さの差 9m 内）にだけ置く。尾根の西の急な斜面（x -70〜-50）の下の谷（30m 低い）に
  //   味方の新手が置かれ、登れずに x -74 の斜面の根に十数人が重なって止まっていた（act bot ★★★273回）
  reserveOk(rt, p, foe) {
    const me = rt.player?.u, W = rt.world, h = W.heightAt(p.x, p.z);
    // 11/16 クラウドす：本人が西の帯道（x -48）にいる間は、味方の新手を置き直さない（下の reserveNoAlly と対）。帯道の西は切岸と急な斜面で、
    //   置き直しの真っ直ぐな歩きで斜面へ落ち (-61,-81)・(-73,-87)・(-91,-149) に重なった（act bot 11/16 05:53・08:53）。置けなければ今の持ち場に残る
    if (!foe && me && me.pos.x < -38) return false;
    // 11/15 クラウドメ三：敵の新手は本人から 46m 内にだけ置く。遠い尾根へ置くと行き先まで50m超の道で棒立ちになる（act bot (-51,-187)）
    if (foe && me && Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 46) return false;
    // 11/19 クラウドせ：曲輪の段（門が破れた後）は、敵の新手は門の内にだけ、本人が門の内にいる時だけ置く。門の外の本人の脇へ置くと、
    //   本人がそれを追って門の外の九十九折れ (34,-36)〜(62,-18) を三百秒行き来し、曲輪の段が417秒・討ち取り0（act bot 14:00 929秒）。破れた城の新手は城の内から出る
    if (foe && me && rt.flags.step === 3.5 && (p.z > GATE.z - 4 || me.pos.z > GATE.z + 2)) return false;
    if (me && Math.abs(h - me.pos.y) >= 9) return false;
    // 11/16 クラウドす：門の西の切岸の外の段（x<-44・z -100〜-58）には置かない。斜めに細く歩けない帯が走り、置いた隊の列が帯にかかって
    //   味方の新手12人が (-59,-80) で一点に重なって止まった（act bot 11/16 00:46・00:52・00:56・interior。隅と道の見回りでは除けきれなかった）
    if (p.x < -38 && p.z > -112 && p.z < -48) return false; // 11/17 キ四：箱を東・北南へ広げた（(-58,-80) の hold が残った）
    // 11/16 クラウドす：北尾根の下の曲輪（RIDGE1）の西の柵の外（x<-46・z -206〜-170）にも置かない。敵の新手が (-52,-187) に置かれ、
    //   柵の内の口 (-36,-178) へ入れず二十秒棒立ちになった（act bot 11/16 05:47・honmaru 792秒 ★★×3）。
    if (p.x < -40 && p.z > -206 && p.z < -170) return false;
    // 西の帯道（x -60）より西の斜面（x<-68）にも置かない。味方の新手13人が (-91,-149) に置かれ、hold のまま一点に重なった（act bot 11/16 05:53・interior 356秒）
    if (p.x < -68 && p.z < -60) return false;
    // 11/18 クラウド k365-cloud-03：本丸の北東の高い段（x 20〜44・z -172〜-134・高さ約107）は周りが切岸で、本丸へ下りる道が無い。
    //   味方の新手12人が段の西の縁 (23,-146) で一点に重なって止まった（act bot 11/17 20:41・honmaru 496秒 ★★）
    // 11/19 クラウド 夜50-35：その段の北の外 (39,-205) にも味方の新手12人が置かれ、hold・行き先無しで一点に重なった（act bot 11/19 04:25 516秒 honmaru ★★・重なり25組）。同じ切岸の続きなので北へ z -214 まで広げる
    if (p.x > 20 && p.z > -214 && p.z < -134) return false;
    // 11/18 クラウド 一時間の持ち主：北尾根の上の曲輪（RIDGE2 (0,-180)）の北の外 (-2,-195) に新手12人が置かれ、行き先10m・attack のまま
    //   切岸に阻まれ一点に重なった（act bot 11/18 04:24 441秒 honmaru ★★）。曲輪の内でない北の外の帯には置かない
    if (p.x > -16 && p.x < 16 && p.z > -212 && p.z < -186 && !rt.flags.C?.kuruwa?.ridge2?.test?.(p.x, p.z)) return false;
    // 11/17 iMac n-tennoji（K358）：本丸の段で味方の新手12人が本丸の西の口の外 (-35,-146) に置かれ、hold のまま一点に重なった（act bot 11/17 499秒・honmaru 452秒 ★★）。本丸の西の段の外には味方を置かない。
    // 11/18 クラウド 一時間の持ち主：敵の新手（10人・attack・行き先無し）も同じ所 (-34,-154) で一点に重なった（act bot 11/18 01:22 446秒 honmaru ★★・
    //   cloud-33 の 3回の流しでも 松永の衆 attack が同じ辺り）。本丸の西の口の外には敵味方とも置かない
    // 11/18 クラウド 一時間の持ち主：箱の東の縁のすぐ外 (-23,-143) にも味方の新手13人が置かれ、行き先無し・hold で一点に重なった（act bot 11/18 03:49 281秒 honmaru ★★）。東の縁を -24→-16 へ
    if (p.x < -16 && p.z > -172 && p.z < -130) return false; // 11/17 クラウドキ四：本丸の西の口の外 (-32,-153)・(-29,-158) でも新手12人が重なった（act bot 381秒 honmaru）ので、箱を東・北へ広げた
    // 11/17 クラウドキ四：門の西の内側 (-13,-74) に味方の新手が置かれ、行き先 (-26,-71) へ20秒動かなかった（act bot 416秒 interior ★★×7・足軽と侍が一点）。門の西の脇には置かない。
    if (!foe && p.x > -30 && p.x < 22 && p.z > -92 && p.z < -62) return false; // 11/18 キ四：箱を東（x22）・北（z-92）へ広げた（(9,-81) に味方の新手6人が行き先無しで重なった・act bot 266秒 interior）
    // 11/18 クラウドキ四：(-33,-44) に味方の新手が置かれ、行き先 (6,-55) へ20秒動かなかった（act bot sally 210秒 ★★×5）。
    if (!foe && p.x > -46 && p.x < -20 && p.z > -58 && p.z < -32) return false;
    // 11/17 クラウドキ四：下の九十九折れの外 (27,3) に味方の新手12人が置かれ、hold のまま一点に重なった（act bot 663秒 interior ★★）。
    if (!foe && p.x > 12 && p.x < 44 && p.z > -12 && p.z < 18) return false;
    // 11/18 クラウド 一時間の持ち主：門の東の柵（(28,-62)〜(48,-63.5)）のすぐ南の外 (42,-58) に味方の新手12人が置かれ、隊の後列が柵にかかって
    //   hold のまま一点に重なった（act bot 11/18 03:41 241秒 interior ★★・重なり22組）。柵の南の帯（柵から10m内）には置かない
    if (p.x > 22 && p.x < 56 && p.z > -66 && p.z < -52) return false;
    // 11/17 クラウドキ四：本人が下の段（z>-120）にいる間、塀の向こうの上の段 (23,-144) へ敵の新手を置かない。行き先 (11,-122) へ塀に阻まれ20秒動かなかった（act bot 259秒 interior ★★×7）。
    if (foe && me && me.pos.z > -120 && p.x > 8 && p.x < 44 && p.z > -156 && p.z < -134) return false;
    // 11/17 クラウドキ四：終わり際 (-5,-119) に味方の新手5人が置かれ一点に重なった（act bot 577秒 end ★★）。本丸の鉄砲組の北の脇には置かない。
    // 11/19 クラウド 信貴山の持ち主：同じ所 (-9,-120) に新手5人が置かれ、行き先74m・attack のまま一点に重なった（act bot 11/19 01:40 sally 241秒 ★★）。敵の新手も置かない
    if (p.x > -16 && p.x < 8 && p.z > -130 && p.z < -110) return false;
    // 11/18 クラウド 一時間の持ち主：本丸の塀の南東の外 (18,-131) にも味方の新手13人が置かれ、hold・行き先無しで一点に重なった
    //   （act bot 11/18 09:3x 326秒 honmaru ★★・重なり9組）。本丸の東の塀の外の帯（本丸の縁から二十歩内の南東）には味方を置かない
    if (!foe && p.x >= 8 && p.x < 28 && p.z > -142 && p.z < -116) return false;
    // 本丸の段（step 4）の敵の新手は、本丸へ登る本人の後ろ（下の曲輪の側・本人より 8m 以上北）へ置かない。後ろから追う形になり、柵と切岸に阻まれて止まる。
    if (foe && me && rt.flags.step === 4 && p.z < me.pos.z - 8) return false;
    // 同じ高さでも切岸や柵で分かれた場所へ新手を置くと、近い味方へ進めず棒立ちになる。
    if (me && !localClear(rt.army, me.pos, { x: p.x, y: h, z: p.z }, true)) return false;
    // 11/16 クラウドす：本人から置き場までの間に歩けない帯（尾根の西の切岸）があれば置かない。帯の向こうへ置かれた味方の新手12人が
    //   帯の手前 (-59,-80) で一点に重なって止まった（act bot 11/16 00:46・00:52・interior）
    if (me) { const L = Math.hypot(p.x - me.pos.x, p.z - me.pos.z), n = Math.ceil(L / 2);
      for (let i = 1; i < n; i++) { const t = i / n; if (W.walkable?.(me.pos.x + (p.x - me.pos.x) * t, me.pos.z + (p.z - me.pos.z) * t) === false) return false; } }
    // 中心だけ平らでも、横陣の端が切岸へ落ちる。十八歩幅の隊全体を置ける平場に限る。
    // 11/15 クラウドす：門の脇の物見櫓（TOWER）の足元にも置かない。櫓の脚の板壁に囲まれ、敵の新手 (15,-64)・味方の新手 (13,-65) が
    //   行き先があるのに20秒動かなかった（act bot 19:07・22:46。櫓の中心から1〜2m・北側の半周が壁）
    // 11/16 クラウドす：隅だけでなく3m刻みで隊の幅を見る。尾根の西の切岸（(-58,-80) 辺り）は斜めに細く歩けない帯が走り、
    //   ±9m の隅の間をすり抜けて帯の上に味方の新手12人が置かれ、一点に重なって止まった（act bot 11/16 00:46・interior 301秒）
    for (const dx of [-9, -6, -3, 0, 3, 6, 9]) for (const dz of [-4, -2, 0, 2, 4]) {
      if (Math.hypot(p.x + dx - TOWER.x, p.z + dz - TOWER.z) < 6 ||
          Math.abs(W.heightAt(p.x + dx, p.z + dz) - h) > 2 ||
          W.walkable?.(p.x + dx, p.z + dz) === false) return false;
    }
    return true;
  },
  // 炎上は最後の打って出を受けた後。ここから新しい城兵を足して制圧を振り出しへ戻さない。
  // 11/16 クラウドす：本人が西の帯道にいる間は味方の新手を作らず、待つ備を駆け出させもしない（駆けた新手が帯道の西の斜面 (-91,-149) へ下りて登れず止まった。act bot 08:53 ★★×4）
  reserveNoAlly: (rt) => (rt.player?.u?.pos.x ?? 0) < -38,
  reserveFold: (rt) => !!(rt.flags.paceEnjou || rt.flags.ending),
  taskDetails: true, // 門の操作と曲輪の守りの進み具合を、携帯でも読めるようにする。
  keepCombatTask: true, // 避ける操作中も、打ち手の守りや曲輪取りの下知を残す。
  keepCombatTaskHeading: true, // 接敵の押し方へ替えず、門や曲輪で果たす下知を残す。
  keepCombatTaskDetail: true, // 斬り合いの案内中も、任務の進み具合と補足を残す。
  keepTaskPanel: true, keepApproachTaskPanel: true, // 敵の位置へ札を移さず、同じ知らせ欄で読む。
  keepTaskWithGuard: true, keepGuardTaskLabel: true, // 構えている間も、門の打ち手や曲輪を守る下知を残す。
  keepTaskWithDodge: true, // 回避の札だけにせず、今の持ち場も残す。
  keepOpeningTaskLabel: true, // 指の動かし方で、最初の行き先を消さない。
  keepTaskLabel: true,
  keepDestinationTask: true,
  keepFlagTravelTask: true, keepFlagArrivalTask: true,
  // 先手を待つ印へ向かう時も、指の操作だけで曲輪取りの下知を消さない。
  waitTravelLabel(rt) { return this.taskLabel(rt, '先手の旗に続け'); },
  hideGuideSteps: true, // 尾根の敵と戦う札へ、遠い旗の直線距離を差し込まない。行き先は道の印で示す。
  immediateTaskChanges: true,
  distanceUnit: 'steps',
  distanceText: () => '',
  taskDetail: () => '',
  keepRetreatReason: true, // 「わを見て」へ縮めず、仲間の後ろへ下がる指図を保つ。
  // 止血した浅い傷は任務へ戻す。傷そのものと歩み・槍への影響は残す。
  // 表示と道案内が別の退避判定を持つと、命が十分でも終戦まで下がれと出続ける。
  woundRetreatNeeded(rt) {
    const u = rt.player.u;
    return u.wounds?.bleed > 0.0001 || u.hp < u.maxHp * 0.3 || u.woundSlow > 0.25 || u.armWound > 0.25;
  },
  treatmentGuideNeeded(rt) {
    const p = rt.player, u = p.u;
    return p.treatmentLeft > 0 && !(p.treatmentNext > rt.t) &&
      (u.wounds?.bleed > 0.0001 || u.hp < u.maxHp * 0.6);
  },
  // 口へ着いたら道順より守兵との戦いを示す。別の段の敵を追わせない。
  castleFightNeeded(rt) {
    const F = rt.flags;
    if (F.castleGuideLeaving) return false;
    if (F.ending || !F.castleGuideArrived || F.step !== 3.5 && F.step !== 4) return false;
    const zone = F.SZ?.byId[F.step === 4 ? 'shu' : 'ridge1'];
    const player = rt.player.u, p = player.pos;
    if (!zone || !zone.enemies || !zone.test(p.x, p.z)) return false;
    // 郭の奥や柵の向こうに残る人数だけで、空き地に反撃を命じない。
    // 同じ持ち場で、目前に見え、槍を交わせる高さと通り道の敵だけを見る。
    for (const u of rt.army.units) {
      if (u.team === player.team || !u.alive || u.isStruct || u.fleeing || u.woundOut || u.downed || u.gone || u.noTarget ||
          u.group?.noAI || u.group?.ambush || u.group?.retreatOnly || u.group?.routed || u.group?.order === 'flee') continue;
      if (Math.abs(u.pos.y - p.y) > 3 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 12 || !zone.test(u.pos.x, u.pos.z)) continue;
      if (localClear(rt.army, p, u.pos, true) && sightUnit(rt, u)) return true;
    }
    return false;
  },
  // 道案内を空き地への退避で消さない。深手・疲れ・近い敵・射撃予告は守りを優先。
  routeGuidePriority(rt) {
    const F = rt.flags, p = rt.player, u = p.u;
    // 打ち合いの余韻だけで退かせない。手当て済みの浅手は、傷が残っても任務へ戻す。
    if (F.ending || F.step < 1 || this.castleFightNeeded(rt) || this.woundRetreatNeeded(rt) || this.treatmentGuideNeeded(rt) ||
        u.mobbed || p.sta < 20 || rt.t < (rt.retreatUntil || 0)) return false;
    // 12/16 クラウドし（重さ）：HUD・印・カメラが一コマに何度も呼び、そのたびに全部の兵を見ていた（210〜240秒 自分 922ms）。
    //   兵の動きの刻（army.time）と本人の位置が同じ間は答えを使い回す（?k1216rg=0 で前）
    const ck = SHIGI_RG_OFF ? null : this._rgMemo || (this._rgMemo = { rt: null, t: NaN, at: NaN, x: NaN, z: NaN, v: true });
    if (ck && ck.rt === rt && ck.t === rt.t && ck.at === rt.army.time && ck.x === u.pos.x && ck.z === u.pos.z) return ck.v;
    const v = this._rgScan(rt, u);
    if (ck) { ck.rt = rt; ck.t = rt.t; ck.at = rt.army.time; ck.x = u.pos.x; ck.z = u.pos.z; ck.v = v; }
    return v;
  },
  _rgScan(rt, u) {
    for (const enemy of rt.army.units) {
      if (enemy.team === u.team || !enemy.alive || enemy.fleeing || enemy.woundOut || enemy.gone || enemy.noTarget || enemy.isStruct ||
          enemy.downed || enemy.dying || enemy.playerOpeningBlocked || enemy.group?.noAI || enemy.group?.ambush ||
          enemy.group?.retreatOnly || enemy.group?.routed || enemy.group?.order === 'flee') continue;
      const dx = enemy.pos.x - u.pos.x, dz = enemy.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 4.5 * 4.5 && Math.abs(enemy.pos.y - u.pos.y) < 3 && localClear(rt.army, enemy.pos, u.pos, true)) return false;
      if (d2 < 8100 && enemy.shotWarnUntil > rt.army.time && sightUnit(rt, enemy)) return false;
    }
    return true;
  },
  // 退く印も実際に歩ける道へ限る。仲間の後ろでも切岸へ下ろさない。
  retreatPointAllowed(rt, point) {
    return rt.world.onRoad(point.x, point.z) && guideClear(rt, rt.player.u.pos, point);
  },
  retreatGuideLabel(rt, reached) {
    // 退く間は今の一手だけ。次の行き先は任務の説明に残し、携帯で二行に割らない。
    if (this.woundRetreatNeeded(rt)) return reached ? '手傷が深い。構えよ' : '手傷が深い。味方へ';
    if (rt.player.u.mobbed) return reached ? '味方と囲みを防げ' : '囲まれた。味方へ退け';
    if (rt.player.sta < 20) return reached ? '止まり、息を整えよ' : '息切れ。味方へ下がれ';
    return reached ? '味方の後ろで構えよ' : '味方の後ろへ下がれ';
  },
  dodgeGuideLabel: (_rt, arrived, rain) => rain
    ? arrived ? '構え、矢をやり過ごせ' : '矢の落ちる所から退け'
    : arrived ? '槍を構えよ' : '敵から少し離れよ',
  // 矢の雨は別の表示口を使う。実物の旗へ逃げる下知と取り違えない。
  rainDodgeGuideLabel: (_rt, arrived) => arrived ? '矢をやり過ごせ' : '矢の落ちる所から退け',
  dodgeActionText: '押し続ける', // 横画面の札で末尾の「る」だけを次の行へ落とさない。
  dodgePointAllowed(rt, point) {
    return this.retreatPointAllowed(rt, point);
  },
  dodgeTurnLabel: (rt, right, touch) => touch
    ? `${right ? '右' : '左'}へなぞり、退く先を見る`
    : `手元の操作器を${right ? '右' : '左'}へ動かし、退く先を見る`,
  dodgeTurnDuration: 3.5,
  pauseTurnPractice: false, // 振り向く手ほどきでも合戦を止めず、案内は短時間だけ添える。
  dodgeAvoidNotices: true, // 携帯の退避札と指の絵も、任務の札を避ける。
  taskLabel(rt, text) {
    const F = rt.flags;
    if (F.ending || F.step < 1 || F.k652m === 'on') return text;   // 続きの段（K674）の間は、その段の任務の一行を出す（南口を固める札が五段とも残った）
    if (F.paceEnjou && !F.enjouDone) return '本丸の南口の外で、味方と敵を止めよ';
    if (F.step === 1 && F.gateWaitT != null) return K1211S ? '門前で槍を構え、打ち手を守れ' : '門前で先手を待て';
    if (F.castleGuideBlocked) return '崖を避け、来た道へ戻れ';
    if (F.castleGuideLeaving) return rt.player.u.nakaLevel > 0 ? '階段を下り、戸口から尾根道へ戻れ' : '建物の戸口から尾根道へ戻れ';
    if (F.castleGuideDetouring) return '建物や柵を回り、道の印へ';
    if (F.castleGuideReturning) return '道の印へ。そこから尾根道を進め';
    if (F.step < 3.5 && F.climbReturning && (F.step === 1 || F.approachByRoad)) return '尾根道の印へ戻れ';
    // 接敵後も「進め」だけでは、目前の敵を素通りしてよいように見える。
    if (F.step === 1) return F.ambSeen && ambLive(F.amb)
      ? '先手と尾根の敵を退けよ' : '先手と尾根道を進め';
    if (F.step === 2) return '門の右脇で打ち手を守れ';
    if (F.step === 3) return '木戸の正面から掛矢で打て';
    if (F.step === 3.2) return '土橋で、打って出た松永勢を退けよ';
    if (this.castleFightNeeded(rt)) return F.step === 4 ? '先手と本丸の敵を討て' : '先手と曲輪の敵を討て';
    if (F.castleGuideArrived) return F.step === 4 ? '先手と本丸の南口を守れ' : '先手と曲輪を取れ';
    return F.step === 4 ? '西の尾根道から、本丸の南口へ' : '門を抜け、西の道から曲輪へ';
  },
  waitOrderLabel(rt) { return this.missionHeading(rt); },
  compactFieldGuides: true, // 兵や退き道を太い輪で覆わず、小さな印で示す。
  compactCombatGuides: true, // 敵へ向く矢印を短くし、近い兵の胴や槍を隠さない。
  compactDodgeGuide: true, // 回避先の旗・輪・矢印を小さくそろえ、足元を空ける。
  compactFloorGuides: true, groundCombatMarkers: true, // 退く先の輪は小さく地面に沿わせる。切岸越しには描かない。
  singleRetreatArrow: true, // 回避も退避も短い矢印一本。兵の列を横切る点線を重ねない。
  retreatArrowLength: 90, // 退く向きは足元の短い線で示し、兵や尾根を横断しない。
  escapePlaceLabel: (_rt, rain, side) => rain ? `${side}へよけ、矢を避けよ` : '退く先の印へ',
  compactRetreatArea: true,
  smallTaskAreas: true, smallRetreatAreas: true, // 門前の持ち場も退く範囲も、小さな地面の印で示す。
  compactDestinationArea: true,
  subtleTargetFrames: true, // 狙う相手は細い隅の印で示し、太い四角で具足を囲まない。
  hidePlayerSign: true, // 肩越しに見える本人の白輪を消し、足の接地と尾根道を見せる。
  noUnitContrast: true, // 胴に重なる白い人形の線を消し、具足と姿勢で本人を見せる。
  nearSceneryScreenCut: false, // 画面中央の四角で門の柱・屋根を切らない。目の直前の面だけ避ける。
  nearAllyFadeRadius: 2.2,
  nearAllySolidBody: true, // 視点を味方の体から避け、顔・胴・具足を別々に透かさない。
  nearAllyWholeOcclusion: true, // 本人を隠す味方も全身で避け、首や得物だけを宙に残さない。
  groundLockRing: true, // 狙う相手の輪も尾根の傾斜へ沿わせ、坂から浮かせない。
  coverGuidePlace: true, // 射線を遮る柱や壁を、存在しない旗と呼ばない。
  // 遠い柵や山肌で止まった射線を、足元の物かげと取り違えない。
  // 道から歩いて届き、胸と頭を守る実物が二歩ほど以内にある所だけ案内する。
  coverHitAllowed(rt, hit, point, shooter) {
    return !!hit.object && (1 - hit.q) * Math.hypot(point.x - shooter.pos.x, point.z - shooter.pos.z) <= 2.25
      && guideClear(rt, rt.player.u.pos, point);
  },
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    const F = rt.flags;
    if (F.castleGuideLeaving) return rt.player.u.nakaLevel > 0 ? '下り階段へ' : '戸口から外へ';
    if (F.castleGuideDetouring) return '回り道の印へ';
    if (F.castleGuideReturning) return '道へ戻る';
    if (F.step < 3.5 && F.climbReturning && (F.step === 1 || F.approachByRoad)) return '尾根道へ';
    return F.step === 1 ? '尾根道へ' : F.step === 2 ? '門の右脇へ'
      : F.step === 3 ? '門の正面へ' : F.step === 3.5 ? '曲輪の入口へ' : '本丸の南口へ';
  },
  immediatePhaseTasks: true,
  largeWaymarks: true, // 夜の尾根でも、戻る向きと曲がり角の名を読み取れるようにする。
  singleDestinationArrow: true, // 足元を指す下矢印と、進む向きの上矢印を重ねない。
  compactDestinationSign: true, // 携帯の近い兵や槍を、大きな行き先の矢印で覆わない。
  groundFlagGuides: true, footFlagGuides: true, // 先手の幟を白い大輪で囲まず、根元の小旗で示す。
  avoidDestinationNotices: true, // 行き先が任務札と重なる時は、空いている側で向きを示す。
  avoidAllDestinationNotices: true, // 道の印が旗の形でも、任務札や退く操作の札を避ける。
  // 文と印の名が違っても、今の段の行き先を必ず選ぶ。敵の印へ直進させない。
  guideMarker(rt) {
    const F = rt.flags;
    if (rt.over) return null;
    if (F.ending) return rt.markers.some((m) => m.id === 'keep') ? 'keep' : null;
    // 麓の段にも行き先を出す。倒れた物見の印は飛ばし、下知後は先手の旗を優先する。
    if (F.step < 1) {
      for (const id of SG_START_GUIDES) {
        const marker = rt.markers.find((m) => m.id === id);
        const pos = marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos);
        if (pos) return id;
      }
      return null;
    }
    // 炎上中は館の前から南口の外へ退く。古い道の終点で待たせない。
    if (F.paceEnjou) return 'enjou';   // 口を固めた後も、落城の締めまで南口の外の印を示す
    // 敵が門内から出て来る間も、土橋の持ち場を示す。
    if (F.step === 3.2) return 'sallyPost';
    if (F.castleGuideBlocked) return null;
    // 尾根で戦う間は敵の奥へ進ませない。道へ戻る時と門前待機は印を残す。
    if (this.taskLabel(rt, '') === '先手と尾根の敵を退けよ' || this.castleFightNeeded(rt)) return null;
    return F.step === 1 ? 'climb' : F.step === 2 ? 'tower' : F.step === 3 ? 'gate'
      : F.step === 3.5 ? 'rg1' : F.step === 4 ? 'honmaru' : null;
  },
  noCouriers: true,  // 戦に加わらない伝令の騎馬は置かない（稲生の標準。kaito 10/24「動かない味方と敵は一切排除」）
  noControlsHelp: true, // 操作の字（なぞって動く・つく）は出さない（操作は尾張の戦で覚える。kaito 10/20）
  // 持ち場では、門の櫓と山頂の天守の間を向く。最初の画面に櫓・東の切岸の柵・天守が入る（10/28 資料との差：天守と段が画面に無い）。
  // 12/29 K1756-90：進軍から始める自動の道（march_open.js marchAuto）は、本人を道の無い東の斜面 (80,-4)・先手から七十m に置き、麓の段が本人の着く前に終わっていた。
  //   始まりを登城道の上・先手の列の三十m 後ろにする（坂を登る所から始めるのは同じ）。?k1756sg=0 で前
  //   12/30：味方の列が画面に入る分、描く回数が 46→88・一コマ +31%（箱の新旧同時の測り三組）で、この戦の重さの帳の上限 52 を超える。帳を変える決めが出るまで既定は前の始まり。?k1756sgm=1 で新しい始まり
  ...(K1756SG && /[?&]k1756sgm=1(&|$)/.test(globalThis.location?.search || '') ? { marchIn: { road: [[ROAD[OPEN_I - 1][0] + (OPEN_PT[0] - ROAD[OPEN_I - 1][0]) * 0.55, ROAD[OPEN_I - 1][1] + (OPEN_PT[1] - ROAD[OPEN_I - 1][1]) * 0.55], OPEN_PT], behind: 2 } } : {}),
  spawn: { x: OPEN_PT[0], z: OPEN_PT[1], heading: Math.atan2(TOP.x + 4 - OPEN_PT[0], TOP.z + 10 - OPEN_PT[1]) },
  // 身の回りの当時の場（timeslip_field.js）。天正五年十月十日は今の十一月半ば・晩秋の山城の夜。
  // 尾根道と曲輪は乾いた土に落ち葉と折れ枝、枯れた尾花。門前と曲輪の口ほど倒れた槍・矢・松永方の旗が散る。切岸と石垣の面には置かない。
  timeslip: {
    // 折れ枝は坂で長い枝が宙に浮き、葉の塊と合わせて緑の金槌に見えた。置かない。
    wet: 0, dust: 0.35, trample: 0.3, debris: 1, arrows: 0.8, branches: 0,
    grass: 0x8c7e52, grassTints: [0xffffff, 0xe4d0a0, 0xc8b48a], grassH: 1.15, tallGrass: 1.3, // 平場の縁に枯れ尾花の株を密に（一面の黄土にしない）
    flagColors: [0xe4ded0, 0x22201c, 0x4a5a3a],
    fights: [[GATE.x, GATE.z + 8, 30], [TOWER_POST.x, TOWER_POST.z, 22], [RIDGE1.x, RIDGE1.z, 26], [TOP.x, TOP.z, 30]],
    skip: (x, z) => { const W = SG_TS.world; if (!W) return false; const h = W.heightAt(x, z); return Math.abs(W.heightAt(x + 1.5, z) - h) > 1 || Math.abs(W.heightAt(x, z + 1.5) - h) > 1; },
  },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を三割五分（侍は四割強）に、刃を受けた後の2.2秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.7,
  meleeGrace: { rate: 1, burst: 1, interval: 2.2 },
  world: {
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    seed: 15770,
    groundHalf: 420, // 北端の屋敷の切岸まで。草木・実兵の数は増やさない。
    maxWalkDrop: 1.2, // 列を避ける一歩で切岸へ下りず、尾根道と木戸を通る。
    terrainTriangles: true, // 兵と門の足元を、見えている地面の三角形へそろえる。
    keepTerrainGrid: true, // 携帯でも足場と同じ格子。粗い地面の切岸に人物と道を埋めない。
    armyHeightLOD: true, // 麓と山上の控えは、高低差も含めて遠い兵の細部を省く。
    nearAllyFadeRadius: 2.2, // 共通の部分隠しを止め、この戦の全身での視点よけにそろえる。
    noHorse: true, // 軍勢も徒歩。武将や後から現れる兵を細い尾根へ騎馬で送らない。
    distantFootOnly: true, // 軽い包囲兵の大将も徒立ちにし、尾根へ馬を混ぜない。
    naturalArrowRain: true, // 遠矢を太い黒い棒へ拡大せず、実寸と夜の霧で見せる。
    arrowRainPerBow: 1, // 少数の守弓から数十本を増やさず、射手の人数に合わせる。
    enemyArrowWarnings: true, // 味方の斉射で持ち場を離れさせない。矢と当たりは残す。
    arrowRainGroundCue: false, // 門前を白黒の太い帯で囲まない。矢の影・警告・退き先の案内は残す。
    noGroundArrows: true, // 一本ずつの矢も一斉射ちも、外れ矢を門前へ積み重ねない。
    moveLim: 410, // 北端の屋敷へ実際に歩いて入れる範囲。城や兵の大きさは変えない。
    // 11/19 クラウドか（Opus）：遠い軽い兵（qualityAbstract）は0.6秒ごとに尾根道の角（mountainWay）を皆同じ一点で受け取り、
    //   新手12人が hold のまま一点に重なり、渦に散らしても四秒で戻った（act bot 11/18 15:17 673秒 interior・11/19 08:53 602秒 honmaru ★★）。
    //   置き場の箱を足すだけでは尽きないので、箕作と同じく道の角を持ち場の番号でずらす（units.js farSpread）
    farSpread: 'all',
    fieldStage: 'stubble',
    paddy: (x, z) => x > 84 && x < 130 && z > 164 && z < 204 ? 1 : 0,
    time: 'night',
    // 11/6 fixc1429（critic60「ずっと曇りの昼」・四6）：上げ過ぎた月明かりを夜へ戻す。十日の月（半月過ぎ）に照らされた尾根と、
    //   篝火・三の丸の火・天主の火が浮く暗さ。空と霧は鉛色でなく夜の紺鼠。兵と城の輪郭は月の縁で読む。
    // 11/6 fixc0814（描いて遊んだ④⑤の林の帯道）：月の直射が強く、木の影がくっきり落ちる明るい地面が曇りの昼に見えた（八1・四6）。月を半月過ぎの淡さへ。
    nightLift: 1.7,
    nightFill: 0.75,
    nightMoonMin: 0.9,
    nightLight: { hemiSky: 0x5f6878, hemiGround: 0x2e3326, sky: 0x1b2230, fog: 0x1c232d, top: 0x090d15 },
    lowNightExposure: 1.6,
    unitNightScale: 0, // 兵だけの白い縁取りを止め、道と同じ月光・篝火で漆と布を照らす。
    fogFar: 310, // 月明かりの尾根越しに、城の櫓の輪郭を見せる。
    treePadMul: 1.2, // 幹は道の半幅六歩より外。折り返しの外の林縁を近づける。
    cedarBoughs: true, raggedPineCrowns: true, // 共通の枝房を使い、杉の大きな葉幕と松の水平な板の縁を崩す。
    nearTreeFadeRadius: 8, // 肩越しの視点から尾根までをふさぐ近い幹・葉房を透かす。木の数や当たりは保つ。
    autumn: true, // 枯草と葉の残る雑木。山全体を冬枯れの裸地にしない。
    autumnLeafMix: 0.4, // 10/31 点付け：手本（docs/layout-ref/shigisan/）は緑の山に紅葉が混じる。山を赤茶一色にせず緑を主に。
    treeMix: { sugi: 0.24, matsu: 0.62 }, // 杉ばかりの尖った列にせず、松と雑木の樹冠を交ぜる。
    slopeForest: 0.65, cliffRock: 0.18, // 道の土を保ち、切岸には林床・苔・露岩の斑を残す。
    slopeForestTint: true, // 既存の山肌の色で沢の陰と緑褐色の斑を残し、一面の裸土を抑える。
    muddy: 0.3,
    softEarthCrust: true, // 土塊の陰を塊の縁に限り、山道を四角い板の継ぎ目にしない。
    stableSlopeGrain: true, // 坂の細かな起伏で土の模様を細い縞へ引き延ばさない。
    stableCliffGrain: true, // 切岸の苔も連続した座標で読み、面の曲がり目で細い筋にしない。
    // 兵数・間隔・移動速度・技の時計は保ち、山道の歩調と槍衾の息だけをずらす。
    variedMarch: true, livingSpearHedge: true,
    noHaori: true, // 足軽を主にし、武将にも陣羽織と母衣を足さない。
    variedInfantry: true, // 貸し具足の仕立て・使い込みに既存の差を付ける。
    ordinaryFlagStride: 3, // 無名の長柄足軽の指物は三人に一本。先手の幟と本人の組は残す。
    strideLimit: 1.25, // 敗走でも腿を頭まで振り上げず、足の踏み替えで駆ける。
    fallPaceSpread: 0.35, // 同時に討たれた兵も、膝が折れる間は一人ずつ変える。
    groundedFalls: true, settleSideFalls: true, // 横倒しの胴を支え、肩を山道の斜面へ寝かせる。
    contactFalls: true, // 体が地を打った所で一度だけ、具足と土の音を鳴らす。
    groundStains: true, // 血の跡を地面へ沿わせ、坂から浮く四角い面を残さない。
    wetEarthBursts: true, // 湿った足元には、既存の粒で低く短い土跳ねを添える。
    terrainTags: true,   // 急斜面・細道・森で速さ・向き変え・疲れが変わる（terrain_tags.js）
    combatSpace: shigisanCombatSpace,
    paths: [ { pts: ROAD.slice(0, CLIMB_END + 3), w: ROAD_HALF }, { pts: ROAD.slice(CLIMB_END + 2), w: INNER_HALF }, ...WALK_LINES.slice(1).map((pts) => ({ pts, w: pts[0][1] < GATE.z - 10 ? INNER_HALF : ROAD_HALF })), ...PEOPLE_ROADS.map((pts) => ({ pts, w: 5 })) ],   // 登城道と、寺・里から下る民の道
    pathWidth: ROAD_HALF, // 整地した道の半幅と合わせ、列の端を切岸と誤って止めない。
    height,
    blockedEscape: true, // 柵際で五秒詰まった時だけ、歩ける向きへ退く。
    blockedHint: (rt) => rt.flags.step < 2 ? '尾根道の曲がり角の印へ戻れ。急な山肌は登れない' : rt.flags.step < 3.5 ? '門前の道を進め。門が開くまで先手を守れ' : '曲輪へは柵の口と尾根道を進め。本丸へは西を回り南の口へ',
    // 草土の割合を読む色は共通のまま。暗くするために緑を減らすと、山腹まで裸土になる。
    // 曲輪の形だけ空け、段と段の間の山腹を一括で裸地にしない。道の空きは paths で保つ。
    clear: (x, z) => CAMP_CLEARINGS.some((p) => Math.abs(x - p.x) < p.hw && Math.abs(z - p.z) < p.hd)
      || (Math.abs(z - GATE.z) < 10 && Math.abs(x) < 48)
      || Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 17
      || ATTACK_PLAN.kuruwa.some((k) => inPoly(k.poly, x, z)),
    trees: 276,
    rocks: 0, // 共通の散布岩は使わず、道と平場を避けた少量の自然石だけにする。
    tufts: 1800,
    // 本数は据え置き。見えない遠い外周より、尾根を囲む近い斜面へ配分する。
    treeDensity: (x, z) => (Math.abs(x) < 144 && z > YASHIKI.z - 24 && z < 130 ? 1 : 0.06),
    // 同じ百四十四本を、最初の折り返しと西の帯道の林縁へ配る。
    // 東西六十八歩では道から遠すぎる。西の帯道は中心が六十歩なので、その外へ置く。
    // 追加の林にも道・曲輪・本陣の空きを適用し、当たりと案内を塞がない。
    clearGroves: true,
    groves: [
      ...(SG_CONE ? [] : [[-6, -131.4], [94.2, -61.3], [30, -316.4], [-70.8, -102.6]].map(([x, z]) => ({ x, z, r: 0, n: 1, kind: 'matsu' }))),   // もと円すいの四本
      { x: -48, z: -30, r: 7, line: [0, 32], n: 24 },
      { x: 48, z: -30, r: 7, line: [0, 32], n: 24 },
      // 11/17 クラウド：-76 では林縁が帯道の西の際 (-68,-117) にかかり、斬り合いの相手が木の陰で当たらず本人が十四分止まった（act bot 15:07・interior）。西へ十歩退ける
      { x: -86, z: -112, r: 7, line: [0, 48], n: 24 },
      { x: 48, z: -112, r: 7, line: [0, 48], n: 24 },
      { x: -76, z: -180, r: 7, line: [0, 48], n: 24 },
      { x: 32, z: -202, r: 7, line: [0, 48], n: 24 },
    ],
    fleeOut: (x, z, team) => team === 1 && (z < YASHIKI.z - 28 || Math.abs(x) > 160),
  },

  waitForPlayer: false, // 組頭の下知の後、法螺の合図で寄せる。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    // 12/12 12時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1237：本丸の段の始め、帯道の印 (-39,-151) の手前 (-32,-155) で
    //   「塀の裏の城方の鉄砲衆」（K826・塀越しで斬れない）が三十m から五十秒撃ち続け、一発二十一〜三十九を重ねて鉄砲225 で543秒に倒れた〔失〕）：
    //   岩石城（t07）と同じ手で、塀の裏の鉄砲衆の本人への当たりは五秒の内に合わせて八まで。越えた分は一割（撃つ数・音・煙・怯み・味方への当たりは同じ）。?k1212sk=0 で前
    if (K1212SK) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      // 12/12 16時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1629-2：城内の段で塀の裏の鉄砲衆の一発三十九が十秒おきに重なり、鉄砲194 で623秒に倒れた〔失〕）：
      //   弾の印（hitKind）は元の takeDamage の中で消えるので、後で見ると締めが一度も効いていなかった。呼ぶ前に覚える
      const hp0 = this.u.hp, gunK = this.u.hitKind === 'gun'; let tk = td.call(this, a, s);
      if (s?.group?.k826 && tk > 0 && gunK) {
        const w = rt.flags._k826w || (rt.flags._k826w = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, 8 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.1;
        if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk;
    }; }
    // 12/19 09時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0855：締めの逆寄せの間、命85 から十五秒で二割を切り 580秒に「退」で締まる。
    //   その戦の受けた傷は弓44・鉄砲23＝波の外の城方の矢弾が新手と重なる）：逆寄せの波が場に居る間は、波の外の組の矢弾の本人への当たりを五秒の内に十まで。
    //   越えた分は一割（撃つ数・音・味方への当たりは同じ・波の新手の矢は波の倍のまま）。?k1219wr=0 で前
    yield 1; if (!/[?&]k1219wr=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const hp0 = this.u.hp, rk = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; let tk = td.call(this, a, s);
      const wg = rt._k780j?.wave?.g;
      if (wg && rk && tk > 0 && s?.group !== wg && !s?.group?.k826) {
        const w = rt.flags._sgWr || (rt.flags._sgWr = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, 10 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.1;
        if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk;
    }; }
    // 12/19 11時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1122：逆寄せの一波目が本人の一m に組まれ、命110→74→26 を三十秒で削られ 454秒に「退」で締まる
    //   ＝八分で討2・十二分に届かず〔K804〕。波の一太刀の倍・波の外の矢弾の上限はどちらも効いていたが、二十五人の囲みの数で削られる）：
    //   逆寄せの波が場に居て本人の命が半分を切ったら、どこからの傷も五秒の内に八まで・越えた分は一割五分（下限の命・撃つ数・斬り合い・数は同じ。?k1219wc=0 で前）
    yield 1; if (!/[?&]k1219wc=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const hp0 = this.u.hp; let tk = td.call(this, a, s);
      // 12/19 11時50分 同（1143 の一本：命110 のまま二十五人の波が二m に寄り、四秒で二割を切って 662秒に「退」）：命が半分より上の間も五秒の内に二十まで（?k1219wc2=0 で前）
      const wc2 = !/[?&]k1219wc2=0(&|$)/.test(globalThis.location?.search || ''), hi = hp0 >= this.u.maxHp * 0.5;
      if (rt._k780j?.wave?.g && tk > 0 && (!hi || wc2)) {
        const w = rt.flags._sgWc || (rt.flags._sgWc = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, (hi ? 20 : 8) - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.15;
        if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk;
    }; }
    const W = rt.world;
    const F = rt.flags;
    yield 1; F.entranceEye = new THREE.Vector3(); F.entranceLook = new THREE.Vector3();
    const entranceCamera = rt.player.updateCamera, entranceClamp = W.clampDrawCamera;
    rt.player.updateCamera = function (dt, camera) {
      entranceCamera.call(this, dt, camera);
      rt.def.frameCastleEntrance(rt, camera);
      rt.def.frameRoadCamera(rt, camera);
    };
    W.clampDrawCamera = function (camera) {
      entranceClamp?.call(this, camera);
      if (camera.isPerspectiveCamera) {
        rt.def.frameCastleEntrance(rt, camera);
        rt.def.frameRoadCamera(rt, camera);
      }
    };
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    SG_TS.world = W; yield 1; rt.cleanupTasks?.add(() => { SG_TS.world = null; });   // 閉じた戦の世界を持ち続けない（11/17 記憶の測り）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの落ち葉・倒れた槍と旗・枯れ草（def.timeslip。切岸は外す）
    // 待機専用の描画は小さな任務印の指定を通らない。崖をまたぐ白い大輪を足元の印へ替える。
    // 到着半径と先手を待つ時間は保ち、終戦時に共通の描画へ戻す。
    yield 1; const waitFrame = rt.hud.drawWaitFrame;
    rt.hud.drawWaitFrame = function (g, battle, pos, radius) {
      return battle === rt ? this.drawTargetFootRing(g, battle, pos, 0.65)
        : waitFrame.call(this, g, battle, pos, radius);
    };
    // 谷側の空き地へ誘わず、尾根道から歩いて届く場所だけを矢の退き先にする。
    // 12/12 クラウド 信貴山の持ち主（全アカウント最優先・重さ）：逃げ先探しは候補ごとに、点・周りの八点・本人からの一m ごとの点へ
    //   本人からの通り道 guideClear（四十cm 刻み）を呼び、一コマ 6〜10ms。同じコマで通れると分かった点（本人の足元を含む）の
    //   一・七m 内なら、その点からの短い道だけを確かめる（通れた点を繋いだ道も歩ける道。道の上かは今まで通り毎回見る）
    yield 1; const rainMemo = { t: NaN, px: NaN, pz: NaN, n: 0, pts: Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0 })) };
    rt.army.hooks.rainEscapePointAllowed = (point) => {
      if (!rt.world.onRoad(point.x, point.z)) return false;
      const P = rt.player.u.pos, M = rainMemo;
      if (M.t !== rt.army.time || M.px !== P.x || M.pz !== P.z) {
        M.t = rt.army.time; M.px = P.x; M.pz = P.z; M.n = 1;
        M.pts[0].x = P.x; M.pts[0].y = P.y; M.pts[0].z = P.z;
      }
      let from = null, bd = 1.7 * 1.7;
      for (let i = 0; i < Math.min(M.n, 8); i++) {
        const q = M.pts[i], dx = point.x - q.x, dz = point.z - q.z, d2 = dx * dx + dz * dz;
        if (d2 < bd) { bd = d2; from = q; }
      }
      const ok = from ? guideClear(rt, from, point) : this.dodgePointAllowed(rt, point);
      if (ok) { const q = M.pts[1 + (M.n++ - 1) % 7]; q.x = point.x; q.y = point.y; q.z = point.z; }
      return ok;
    };
    // 携帯横持ちの長押し札を右の「守る」から離す。首取りも掛矢も同じ場所で押せる。
    yield 1; const workStyle = document.createElement('style');
    workStyle.textContent = `
html.touch.tc-low body #hud.shigisan-work #prompt.work-action:not([hidden]) {
 position:fixed !important; inset:auto auto calc(112px + env(safe-area-inset-bottom, 0px)) 50% !important;
 transform:translateX(-50%) !important; width:60px !important; margin:0 !important;
}
html.touch.tc-low body #hud.shigisan-work #prompt.work-action button[data-work] { max-width:60px; }
`;
    yield 1; document.head.appendChild(workStyle);
    rt.hud.root.classList.add('shigisan-work');
    const dispose = rt.dispose;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    rt.dispose = function () {
      this.hud.drawWaitFrame = waitFrame;
      this.hud.root.classList.remove('shigisan-work');
      workStyle.remove();
      return dispose.call(this);
    };
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    F.hist = { castleSite: 'HIST_B', mainKeep: 'HIST_B', ridgeKuruwa: 'HIST_B', templeArea: 'HIST_B', matsunagaEnd: 'HIST_A', tsutsuiRidge: 'HIST_B', routes: 'GAME_C', sally: 'GAME_C' };
    F.sgFront = []; F.sgFrontAt = 0; rt.army.shigisanFlags = F;
    SG_TS.bs = [];
    F.step = 0; F.ek = 0; F.ak = 0; F.firstFoe = null; F.firstFightT = null;
    // 縄張り（castle_plan.js）：曲輪の囲いと段を共通化。大手の閉じた門だけは戦の側で作る
    yield 1; yield* ridgeTerrainK(W);
    yield 1; rt.cleanupTasks?.add(() => { HEIGHT_MEMO = null; HEIGHT_MEMO_SEALED = false; });   // 次の戦の読み込みでまた覚える
    W.noClimb = W.noClimb || [];
    // 11/18 クラウド 一時間の持ち主：門の西の下の段の小さな高まり（x -47〜-28・z -58〜-38。高さ 117→128 の土の瘤）は切岸でなく、
    //   急な升（##）が窪み (-40,-42) を囲んで、入り込んだ小勢と味方の新手が二十秒動けなかった（act bot 11/18 04:29〜04:53 の5回 (-33,-44)/(-38,-47)）。
    //   本当の切岸（x<-47 の西の曲輪の縁）は残し、この瘤だけ歩いて下りられるようにする
    const knoll = (x, z) => x > -47 && x < -28 && z > -58 && z < -38;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; W.noClimb.push((x, z) => z < GATE.z - 10 && z > -270 && Math.abs(x) < 110 && !knoll(x, z) && !W.onRoad(x, z) && W.slopeTan(x, z) > 0.70);
    // 12/27 10時 クラウド 信貴山の持ち主 K1227KB（act bot 携帯 0846-2 の738秒★★「前へ進もうとしても進めない」(-14,-124)・0332 (-12,-117)・0241 (-11,-119)：
    //   南口の西の平場（高さ101）の縁から下る急な斜面に、勾配が〇・七を割る升が六つ（(-10,-120) 98・(-10,-122) 97・(-12,-122) 96・(-14,-122) 94・(-14,-120) 94・(-16,-124) 90）
    //   だけ歩ける細い溝として残り、平場から一歩ずつ下りられるのに上がれない袋になっていた（_shig_kubomi.mjs の升の表）。
    //   運ぶ手当て（K1224GS2・K1226HW）でなく根で、この斜面の箱の中で平場より一・五m 低い所は入れないようにする（道は外す・兵の数・出し入れは同じ・?k1227kb=0 で前）
    if (!/[?&]k1227kb=0(&|$)/.test(globalThis.location?.search || '')) W.noClimb.push((x, z) => x > -21 && x < -7 && z > -128 && z < -116.5 && !W.onRoad(x, z) && W.heightAt(x, z) < 99.6);
    //   world.walkable は noClimb の後に勾配（0.70）をもう一度見るので、瘤の中は noClimb に当たらなければ通す（この戦だけ）
    { const normalWalkable = W.walkable;
      // K738 12/01：毎コマ多く呼ばれるので some の使い捨ての関数を作らず番号読みで見る（同じ答え）
      W.walkable = function (x, z, y) {
        if (knoll(x, z)) { const nc = this.noClimb; let hit = false; for (let i = 0; i < nc.length; i++) if (nc[i](x, z)) { hit = true; break; } if (!hit) return true; }
        return normalWalkable.call(this, x, z, y);
      }; }
    // 星は遠い空の点にする。携帯の小さな画面で白い粒が降っているように見せない。
    if (W.stars) { W.stars.material.size = 0.35; W.stars.material.opacity = 0.22; }
    yield 1; if (W.stars) W.stars.geometry.setDrawRange(0, 100);
    // 旧暦十日は上弦を過ぎ、満月より前。満ちていく月を約七割の明るい面で推定する。
    // https://www.nao.ac.jp/faq/a0201.html （月相と旧暦の日付）。正確な当夜の傾き・天気は未確定。
    // 元の月の絵・材質を準備時にだけ使い直し、夜攻めの足元の明るさは保つ。
    if (W.moon) {
      const tex = W.moon.material.map, c = tex.image;
      c.width = c.height = 256;
      const ctx = c.getContext('2d'), r = 48;
      const glow = ctx.createRadialGradient(140, 115, 0, 128, 128, r);
      glow.addColorStop(0, '#f0f4ff'); yield 1; glow.addColorStop(1, '#b4c4e6');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(128, 128, r, -Math.PI / 2, Math.PI / 2);
      ctx.ellipse(128, 128, r * 0.36, r, 0, Math.PI / 2, Math.PI * 1.5);
      ctx.closePath(); ctx.fill();
      tex.needsUpdate = true;
      W.moon.scale.setScalar(10);
    }
    // 山道に土塊と足形を升目のように繰り返さない。粒と連続した濃淡の絵を準備時に共有する。
    // 切岸にも同じ土を使い、生成した土壁の四角い区画を山肌へ貼らない。
    W.groundU.tDirt.value = W.groundU.tBank.value = dirtTex(true);
    yield 1; W.groundU.tMud.value = mudTex(true);
    // この城の崖だけ、細かな岩を面の向きごとに貼る。縦筋や座標を混ぜて潰さない。
    const mat = W.terrain.material, compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey.bind(mat);
    // 月明かりの強さは保ち、この戦の地面だけを湿った褐色に寄せる。
    // 土・草・岩の絵は共用し、別の面や材質を足さない。
    mat.color.setRGB(0.66, 0.65, 0.53);
    mat.customProgramCacheKey = () => cacheKey() + '|信貴山の岩肌';
    mat.onBeforeCompile = (sh, renderer) => {
      compile.call(mat, sh, renderer);
      sh.uniforms.sgStoneFace = { value: stoneTex() };
      sh.fragmentShader = 'uniform sampler2D sgStoneFace;\n' + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('col = mix(col, cliff, steep);', `
        vec3 rw = pow(abs(gN), vec3(4.0)); rw /= max(0.001, rw.x + rw.y + rw.z);
        vec3 stoneFace = texture2D(sgStoneFace, vWP.zy / 2.2).rgb * rw.x
          + texture2D(sgStoneFace, vWP.xy / 2.2).rgb * rw.z
          + texture2D(sgStoneFace, vWP.xz / 2.2).rgb * rw.y;
        // 山肌は土と自然石。石垣の目地を山全体へ貼らない。
        // 計算済みの雨溝・土塊・苔を残す。元の土の絵だけへ戻すと巨大な灰色の壁になる。
        vec3 bankSoil = mix(earth, cliff, 0.25) * vec3(0.92, 0.96, 0.84);
        float exposure = smoothstep(0.56, 0.78, macro2) * 0.45;
        float stoneShade = dot(stoneFace, vec3(0.3, 0.55, 0.15));
        vec3 dampStone = mix(stoneFace * vec3(0.62, 0.67, 0.61), vec3(stoneShade) * vec3(0.42, 0.51, 0.36), smoothstep(0.52, 0.76, macro2) * 0.65);
        cliff = mix(bankSoil, dampStone, exposure);
        // 切岸の大きな面にも湿った土色を通し、月光で白い壁に見えるのを抑える。
        cliff *= vec3(0.78, 0.80, 0.72);
        col = mix(col, cliff, steep);`);
      // 近い急斜面でも林床・苔の斑を残す。道の踏み跡による抑制は保ち、
      // 足場・曲輪の高さ・木の数を変えず、一面の白い土壁を和らげる。
      sh.fragmentShader = sh.fragmentShader.replace(
        'mix(1.0 - 0.85 * steep, 1.0, farK)', 'mix(1.0 - 0.35 * steep, 1.0, farK)');
      // 赤橙の斑だけを抑え、土の褐色を残す。夜の山肌を一面の灰色にしない。
      sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= col;', `
        float warmPatch = smoothstep(0.02, 0.16, col.r - col.g);
        vec3 nightSoil = vec3(dot(col, vec3(0.3, 0.55, 0.15))) * vec3(0.84, 0.78, 0.66);
        col = mix(col, nightSoil, warmPatch * 0.45);
        // 尾根の斜面は百を超える曲輪の段。一枚の黄土にせず、等高の段ごとに
        // 縁の暗い切岸と、上の枯れ草の平場を描く（形と当たりは変えない）。踏み跡の道には描かない。
        float sgSlope = smoothstep(0.995, 0.95, gN.y) * (1.0 - smoothstep(0.5, 0.42, gN.y));
        float sgStep = fract(vWP.y / 2.4 + (macro2 - 0.5) * 0.35);
        float sgLip = smoothstep(0.80, 0.93, sgStep) * (1.0 - smoothstep(0.96, 1.0, sgStep));
        float sgShelf = 1.0 - smoothstep(0.0, 0.32, sgStep);
        float sgOn = sgSlope * (1.0 - clamp(wear * 1.2, 0.0, 1.0));
        vec3 sgGrass = vec3(dot(col, vec3(0.3, 0.55, 0.15))) * vec3(0.80, 0.84, 0.66);
        col = mix(col, sgGrass, sgOn * (0.55 + sgShelf * 0.35));
        col *= 1.0 - sgOn * 0.18; // 月夜の斜面を明るい黄土の壁にしない
        col *= 1.0 - sgOn * sgLip * 0.6;
        // 門前の平場も一面の黄土にしない。月夜の湿った土に、枯れ芝と落ち葉の斑を大きく散らす（形と当たりは変えない。10/28 資料との差）。
        float sgFlat = smoothstep(0.90, 0.985, gN.y);
        float sgM = 0.5 + 0.28 * sin(vWP.x * 0.31 + sin(vWP.z * 0.19) * 2.3) + 0.22 * sin(vWP.z * 0.43 + vWP.x * 0.13 + macro2 * 3.0);
        float sgL = dot(col, vec3(0.3, 0.55, 0.15));
        col = mix(col, vec3(sgL) * vec3(0.66, 0.70, 0.50), sgFlat * smoothstep(0.38, 0.72, sgM) * (1.0 - clamp(wear * 0.9, 0.0, 0.8)) * 0.75);
        col = mix(col, vec3(sgL) * vec3(0.58, 0.46, 0.34), sgFlat * smoothstep(0.30, 0.12, sgM) * 0.5);
        col *= mix(1.0, 0.6, sgFlat); // 門前の平場を砂浜の明るさにしない
        // 10/31 手本（docs/layout-ref/shigisan/）：奥の山は常緑の緑が主で、紅葉の赤・橙・黄が斑に混じる。
        // 十六歩より先の斜面だけを樹冠の色にする（近い道・曲輪の土は元のまま）。踏み跡の道には塗らない。
        float sgFar = smoothstep(16.0, 45.0, soilViewDistance) * (1.0 - smoothstep(0.985, 0.999, gN.y) * 0.5) * (1.0 - clamp(wear * 1.5, 0.0, 1.0));
        float sgCanL = max(sgL, 0.12) * 1.25;
        float sgCrown = 0.5 + 0.5 * sin(vWP.x * 0.21 + sin(vWP.z * 0.17) * 2.6) * sin(vWP.z * 0.23 + vWP.x * 0.07 + macro2 * 4.0);
        vec3 sgCanopy = sgCanL * mix(vec3(0.50, 1.10, 0.42), vec3(0.34, 0.86, 0.40), smoothstep(0.3, 0.7, macro2));
        sgCanopy = mix(sgCanopy, sgCanL * vec3(1.75, 0.58, 0.24), smoothstep(0.66, 0.84, sgCrown) * 0.9);
        sgCanopy = mix(sgCanopy, sgCanL * vec3(1.30, 1.05, 0.38), smoothstep(0.08, 0.0, sgCrown) * 0.6);
        col = mix(col, sgCanopy * (0.8 + 0.4 * sgCrown), sgFar * 0.92);
        diffuseColor.rgb *= col;`);
    };
    // 地面は透かさず、空・星と草木を深さで遮る。近い切岸は共通のカメラ退避で避ける。
    // 大きな一枚の地形を半透明の列へ入れると、草木や建物との描く順が不安定になる。
    mat.userData.camNearSolid = true;
    mat.transparent = false; mat.opacity = 1; mat.depthWrite = true; mat.alphaHash = false;
    mat.needsUpdate = true;
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 館の板塀と、奥の段の透ける木柵を分け、切岸とひな壇を見せる。
    // 画質は戦の開始時に読む。ほかの画質の縄張りと当たりは保つ。
    yield 1; const visualPlan = { ...ATTACK_PLAN,
      kuruwa: ATTACK_PLAN.kuruwa.map((k) => ['shu', 'ridge2', 'ridge3', 'ridge4'].includes(k.id)
        ? { ...k, wallOpt: { ...k.wallOpt, openFence: true, h: 1.8 } } : k) };
    F.C = yield* buildCastlePlanSteps(rt, { ...visualPlan, lifeDense: 1.6, lifeNoFlags: true, lifeFires: 8 }, { life: true, ladders: true, buildSeat: false, baseHeight: base, edgeW: TERRAIN_EDGE });
    // 共通の天守は白壁と層を重ねる形なので、この城だけ板壁の小さな望楼にする。
    yield 1; const seat = boardRoom(rt, { x: TOP.x - 2, z: TOP.z - 8, w: 8, d: 6, name: '山頂の天主', kind: 'tenshu', keep: true });
    // 11/18 クラウド35（K365 城の見た目）：麓の陣から、月夜の山の上の天主と尾根の物見の火が見えず、山城が黒い山だけだった。
    //   天主の前と尾根の物見の足もとに、遠くでも見える小さな橙の火の点（props.js の farFireDots・光源は増やさない）
    rt.scene.add(farFireDots([[TOP.x + 3, TOP.z - 2], [TOP.x - 6, TOP.z - 2], [-40, -192], [-5, -310], [-6, -363], [0, -372]].map(([x, z]) => [x, W.heightAt(x, z) + 3.5, z])));
    // 月夜の遠景で天守と松永屋敷を影として読ませる：板壁の小窓に灯りを少しだけ点す（一つの形・一回の描画）。
    yield 1; {
      const lit = [], at = (cx, cz, w, d, hy, xs) => {
        const y = W.heightAt(cx, cz) + hy;
        for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const o of xs) {
          if (nz > 0 && Math.abs(o) < 1.2) continue;   // 戸口の上は空ける
          const g = new THREE.PlaneGeometry(0.95, 0.5);
          g.rotateY(Math.atan2(nx, nz));
          const half = nz ? d / 2 : w / 2, along = nz ? o : o * d / w;
          g.translate(cx + nx * (half + 0.1) + (nz ? along : 0), y, cz + nz * (half + 0.1) + (nx ? along : 0));
          lit.push(g);
        }
      };
      yield 1; at(TOP.x - 2, TOP.z - 8, 8, 6, 1.7, [-2.4, 2.4]);
      at(YASHIKI.x, YASHIKI.z - 3, 11, 7, 1.5, [-3.6, 0.0, 3.6]);
      at(TOP.x - 2, TOP.z - 8, 3.6, 3.0, 7.7, [-.8, .8]);
      // 松永の「四階の櫓」の伝えに寄せ、望楼の棟の上へ小さな最上階と寄棟を一つ重ねる（見た目だけ。入れる床は変えない）。
      // 窪地の向こうの尾根上で、持ち場から月夜の空に三重の影として読ませる。
      {
        const sx = TOP.x - 2, sz = TOP.z - 8, sy = W.heightAt(sx, sz), wood = [], roofs = [];
        const b = (w, h, d, y) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(sx, sy + y, sz); wood.push(g); };
        // 11/6 fixc1429（critic60「遠くの細い塔・五重塔のよう」・四5）：上の二つの階が細い棒に見えた。望楼型の四階櫓らしく、
        //   三階は二階の床いっぱい・四階はその七割の幅にし、軒を深く出す（雄岳の頂から城を見下ろす重さ）。
        yield 1; b(3.6, 1.9, 3.0, 7.65); b(4.2, .14, 3.6, 6.75);
        const hip = new THREE.ConeGeometry(3.7, 1.35, 4, 1); hip.rotateY(Math.PI / 4); hip.scale(1.2, 1, 1.02);
        hip.translate(sx, sy + 9.2, sz); roofs.push(hip);
        // 11/2 史料（docs/battle_refs/shigisan.md）：天主は四階櫓。三重の上へ細い四階目と寄棟を重ね、雄岳の頂に一つだけ立てる。
        b(2.7, 1.7, 2.3, 10.1); b(3.1, .12, 2.7, 9.3);
        const hip2 = new THREE.ConeGeometry(2.9, 1.25, 4, 1); hip2.rotateY(Math.PI / 4); hip2.scale(1.2, 1, 1.02);
        yield 1; hip2.translate(sx, sy + 11.55, sz); roofs.push(hip2);
        const ridge = new THREE.BoxGeometry(1.1, .16, .16); ridge.translate(sx, sy + 12.15, sz); roofs.push(ridge);
        const top = new THREE.Group();
        // 11/2：一色の板は月に白く浮いた。上の二つの階も下見板の壁・燻し瓦の絵（城の石垣と同じ使い回しの絵）で。
        const K = sgKeepKit();
        top.add(new THREE.Mesh(mergeGeometries(wood), K.wall), new THREE.Mesh(mergeGeometries(roofs), K.tile));
        for (const g of [...wood, ...roofs]) g.dispose();
        yield 1; top.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
        rt.scene.add(top);
      }
      const glow = new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ color: 0xe0a050, side: THREE.DoubleSide }));
      for (const g of lit) g.dispose();
      rt.scene.add(glow);
    }
    F.C.seat = { naka: seat.naka, spot: seat.naka.lordSpot, where: seat.naka.where, team: 1 };
    rt.castleSeat = F.C.seat;
    // 下の曲輪・屋敷の木柵は破れる。切岸・空堀と本丸の囲いは保つ。
    yield 1; for (const s of F.C.walls) if (s && s.seg) {
      s.hp = s.maxHp = 650; s.noTarget = false; s.wall = true;
      // 切岸をまたぐ柵は素手で越えない。数十歩上の地面へ空中を登る動きを防ぐ。
      s.noClimb = unsafeFenceClimb(W, s.seg);
    }
    const noT = (segs) => { for (const s of segs) { s.noTarget = true; s.wall = true; s.noClimb = true; } return segs; };
    // この戦で足す木柵は材質・近い区画ごとにまとめる。
    // 区画の当たりと壊れる窓口は既存の一括描画の仕組みで保つ。
    const fences = makeSimpleBatch();
    fences.mergeFence = true;
    // ---- 門の曲輪：柵と門、脇の物見櫓 ----
    // 写真の山城の門脇は細い杭と二段の横木。館の板塀とは透け方を分ける。
    // 高さ・柵の当たり・開口は保ち、共通部品の高画質用の疎な柵を使う。
    const gateFenceOpt = { batch: fences, lightFence: true };
    yield 1; noT((yield* wallLineK(rt, [[-28, GATE.z + 4], [-5.5, GATE.z]], { team: 1, hp: 1e9, name: '柵', segLen: 5, meshOpt: gateFenceOpt })));
    noT((yield* wallLineK(rt, [[5.5, GATE.z], [28, GATE.z + 4]], { team: 1, hp: 1e9, name: '柵', segLen: 5, meshOpt: gateFenceOpt })));
    // 門の東は窪地へ落ちる切岸の縁。持ち場の正面右に、縁に沿う柵と篝火を続けて段の形を見せる（道と門前の平場は空ける）。
    noT((yield* wallLineK(rt, [[28, GATE.z + 4], [38, GATE.z + 3.5], [48, GATE.z + 2.5]], { team: 1, hp: 1e9, name: '柵', segLen: 5, meshOpt: gateFenceOpt })));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; kagaPlace(rt, W, 41, GATE.z + 6.5);
    F.gate = rt.army.addStruct({ seg: [-5.5, GATE.z, 5.5, GATE.z], nx: 0, nz: 1, hp: 1800, maxHp: 1800, armor: 0.22, team: 1, name: '門' });
    const dm = tobira(W, GATE.x, GATE.z, 11, 0);   // 閉じた扉（破られると根元から倒れる）
    F.gate.mesh = dm;
    // 11/6 fixc1429（critic60「屋根も櫓も無い板の壁一枚」）：大手の木戸は本柱と控柱に切妻の屋根を架けた薬医門の形に（house）。
    //   扉の外の面の八双金物・肘金の帯は、城門の扉の外に打つ物で正しい（姫路城・彦根城の門扉と同じ）。
    rt.scene.add(dm, boardGate(W, GATE.x, GATE.z, 11.4, 0, true));
    // 11/6 fixc1429（critic60「麓に丸太を組んだ井楼」）：丸太を井の字に組んだ吹き放しの井楼は寄せ手の攻め櫓に見える。
    //   城方の物見櫓は板で囲った櫓にする（床の高さ・当たりは保つ）。
    const towerOpt = { logFrame: false, boarded: true, mon: MATSU.flag };
    yield 1; F.tower = yagura(W, TOWER.x, TOWER.z, towerOpt);
    yield 1; rt.scene.add(F.tower, yagura(W, -12, GATE.z - 6, towerOpt));
    // ---- 本丸（雄嶽の主郭）：柵の囲い（南に口）と、板葺きの館 ----
    noT(F.C.walls.filter((w) => w.name === '主郭（館）'));
    rt.scene.add(boardGate(W, 0, TOP.z + TOP.r, 7.4, 0, true));
    // 松永の小さな天守は板壁の望楼。切岸は土を主にし、縁の一部だけ低い石積みを添える。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 門前の篝火は尾根道の幅六歩と、門の右脇の守りから離す。炎は鉄籠の高さに合わせる。
    // 主郭の南の木戸の両脇にも篝火。持ち場から見上げた天守と柵の影を火で縁取る（10/28 資料との差：天守が見えない）。
    yield 1; for (const [x, z] of [[-9, GATE.z + 12], [10, GATE.z + 12], [TOP.x - 5.6, TOP.z - 1.5], [TOP.x + 1.6, TOP.z - 1.5], [TOP.x - 6, TOP.z + TOP.r - 3], [TOP.x + 6, TOP.z + TOP.r - 3]]) {
      yield 1; kagaPlace(rt, W, x, z);
    }
    // 夜の高い尾根では近い遠景の板が空へせり出す。山の板を消して同じ空へつなぐ。
    W.mountains.visible = false;
    ridgeSoil(rt);
    // 11/6 fixc1429：曲輪の縁の石積みと算木積みの隅（terraceStone）はやめた。天正五年の大和の山城は土の切岸（critic60「煉瓦の石垣」・八1）
    openingTerraces(rt);
    yield 1; yield* slopeSkinK(rt);
    // 道は整地済みの土の坂。全尾根へ連続する推定の石段を重ねない。
    yield 1; innerRails(rt, fences);
    well(rt, TOP.x - 11, TOP.z + 2);
    well(rt, YASHIKI.x - 11, YASHIKI.z - 5);
    yield 1; F.rooms = BUILDINGS.map((q) => boardRoom(rt, q));
    yield 1; for (const room of F.rooms) room.naka.guards = []; // 入れる建物に兵を増やさない。寺は戦の外。
    for (const [x, z] of [[-6, GATE.z - 4], [6, GATE.z - 4], [TOP.x - 16, TOP.z + 6], [TOP.x + 14, TOP.z + 10]]) rt.scene.add(nobori(W, x, z, 'todo', z < TOP.z + 12 ? 8 : 6));
    // 五段の土塁と柵は共通の縄張りからまとめて描く。口だけ開いた木戸。
    F.monomi = SHIGISAN_PLAN.yagura.filter((y) => y.id !== 'monomi_gate').map((y) => monomi(rt, y.at[0], y.at[1], { ...towerOpt, height: 8.8, team: 1, name: '物見櫓' }));
    yield 1; for (const c of [RIDGE1, RIDGE2, RIDGE3, RIDGE4, YASHIKI]) rt.scene.add(boardGate(W, c.x, c.z + c.r, 7, 0, c === YASHIKI));
    // 主尾根の正面は東。閉門を増やさず、既存の道の開口と同じ位置に木戸を置く。
    for (const c of [RIDGE1, YASHIKI]) rt.scene.add(boardGate(W, c.x + c.w, c.z, 7.4, Math.PI / 2, c === YASHIKI));
    // 持ち場の門前：一色の平場を踏み跡の土と窪みの泥に崩し、半ば埋まった岩と根の草、寄せ手の俵・材木を手前の左右へ（共通の stage_dress）。
    // 小屋・塀・幟・井楼は城の物があるので足さない。道・建物・急な切岸は部品の側で避ける。
    {
      const view = dressStage(rt, { huts: 0, fence: false, flag: false, yagura: false, clutter: 0, fire: false, rocks: 0, wet: 0.7, trodden: 0.9 });
      // 月明かりで白く浮く平場の土を、夜露に濡れた暗い土の斑へ沈める（準備の時に一度だけ。頂点の配分だけ）。
      const geo = W.terrain?.geometry, P = geo?.attributes.position, sp = geo?.attributes.splat;
      yield 1; if (P && sp) {
        for (let i = 0; i < P.count; i++) {
          yield 1; const x = P.getX(i), z = P.getZ(i), d = Math.hypot(x - view.x, z - view.z);
          if (d > 60) continue;
          const n = 0.5 + 0.5 * Math.sin(x * 0.43 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.37 - x * 0.12);
          const k = (1 - d / 60) * (0.35 + 0.4 * n);
          const g = sp.getX(i), dd = sp.getY(i), m = sp.getZ(i), t = dd * k;
          sp.setXYZ(i, g, dd - t, m + t);
        }
        // 窪地を囲む斜面は一色の土でなく、写真の下草と山の土の斑に（10/29 採点：斜面が写真の素材でない）。道の帯は崩さない。
        yield 1; for (let i = 0; i < P.count; i++) {
          yield 1; const x = P.getX(i), z = P.getZ(i), d = Math.hypot(x - view.x, z - view.z);
          if (d > 110) continue;
          const sl = Math.hypot(W.heightAt(x + 1, z) - W.heightAt(x - 1, z), W.heightAt(x, z + 1) - W.heightAt(x, z - 1)) / 2;
          if (sl < .25) continue;
          const n = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.cos(z * 0.23) * 2.4) * Math.sin(z * 0.29 + x * 0.17);
          const k = Math.min(1, (sl - .25) * 2.5) * (1 - Math.max(0, d - 80) / 30) * (0.5 + 0.5 * n);
          const g = sp.getX(i), dd = sp.getY(i), m = sp.getZ(i);
          sp.setXYZ(i, g + (1 - g) * k, dd * (1 - k), m * (1 - k));
        }
        sp.needsUpdate = true;
      }
    }
    // 門脇の持ち場から西を向くと、窪地の縁の上（画面の上三分の一）に西の曲輪が立つ：
    // 切岸の肩に柵と篝火・幟、平場の奥に板張りの高い櫓を月夜の空へ影として（飾り。当たりなし・準備の時に一度）。
    yield 1; {
      const y0 = W.heightAt(TOWER_POST.x, TOWER_POST.z);
      const crest = (z) => { for (let x = TOWER_POST.x - 12; x > TOWER_POST.x - 60; x -= 1) if (W.heightAt(x, z) > y0 + 2.5) return x; return null; };
      const pts = [-44, -52, -60, -68, -76].map((z) => [crest(z), z]).filter((p) => p[0] !== null);
      // 10/30 採点 点検4：丸太の柵でなく、石垣の天端に狭間の板塀（月夜に黒い板と狭間の口）。
      // 帯を置く座標そのものの地面へ据える。切岸のさらに西の高さを読むと塀が浮く。
      if (pts.length >= 2) sgHei(rt, pts.map(([x, z]) => [x - .6, z]), (x, z) => W.heightAt(x, z));
      yield 1; for (const [k, p] of pts.entries()) {
        yield 1; if (k === 1 || k === 3) { yield 1; kagaPlace(rt, W, p[0] - 1.2, p[1]); }
        if (k === 0 || k === 2 || k === 4) rt.scene.add(nobori(W, p[0] - 2, p[1] + 1.5, 'todo', 7));
      }
      const mid = pts[Math.floor(pts.length / 2)];
      if (mid) rt.scene.add(yagura(W, mid[0] - 9, mid[1] - 3, { height: 11, boarded: true, rot: Math.PI / 2 }));
      // 縁の上の段（10/29 採点：天守・切岸が見えない、石の壁がのっぺり、背に敵が居ない）：
      // 切岸の肩を野面の石垣で締め、奥の高みに狭間の板塀と二重の望楼（天守の影）、柵の内に松永方の兵の群れ（軽い遠景の兵。当たりなし）。
      if (mid && pts.length >= 2) {
        // 11/6 fixc1429（critic60「茶色の煉瓦を階段に積んだ石垣」・八1）：天正五年の大和の山城は土塁と切岸が主で、石は破城で崩れた僅かな石積みだけ。
        //   切岸の肩と裾の野面の石垣（段に刻んだ帯）はやめ、土の切岸と板塀で見せる。
        // 切岸の上の肩：狭間を切った板塀を月夜の空へ（柵の上の段）。
        const crest2 = (z) => { for (let x = TOWER_POST.x - 12; x > TOWER_POST.x - 70; x -= 1) if (W.heightAt(x, z) > y0 + 8) return x - 1; return null; };
        yield 1; const top2 = [-46, -56, -66, -76].map((z) => [crest2(z), z]).filter((p) => p[0] !== null);
        if (top2.length >= 2) castlePart(W, 'hei', { pts: top2, kind: 'ita', h: 2.4, sama: 1.4 }, { era: 'early' });
        // 11/2 史料：天主は雄岳の山頂（主郭）に一つだけ。縁の上の段に置いていた飾りの櫓はやめ、目線は主郭の天主へ向ける。
        const kx = mid[0] - 21, kz = mid[1] + 5; SG_TS.view = { x: kx, z: kz }; SG_TS.keep = { x: KEEP_AT.x, z: KEEP_AT.z };
        castlePart(W, 'hei', { pts: [[kx + 7, kz - 9], [kx + 7, kz + 9]], kind: 'ita', h: 2.4, sama: 1.5 }, { era: 'early' });
        // 11/4 p100（AA・AT9）：板塀の内に描いただけの松永勢を詰めない。門を抜けて歩いて行ける曲輪で、近づくと消える見せかけになる。
        // 11/6 fixc1429（critic60「石垣の上の空に白い板が十枚ほど浮く」「煉瓦の石垣」・八1）：左の斜面の裾の野面の石垣と、
        //   斜めに刻んで上る白漆喰の土塀をやめた（段の白い箱が宙に浮いて見えた）。土の切岸の上に黒い板塀（top2）だけを残す。足もとに篝火と幟。
        const tx = TOWER_POST.x, tz = TOWER_POST.z;
        let fx = kx - tx, fz = kz - tz; yield 1; { const d = Math.hypot(fx, fz) || 1; fx /= d; fz /= d; }
        const lx = fz, lz = -fx;   // 天主を向いて左
        for (const [a, o, k] of [[3.5, 2.6, 'fire'], [5, -2.8, 'flag'], [8, 3.2, 'flag']]) {
          yield 1; const x = tx + fx * a + lx * o, z = tz + fz * a + lz * o;
          if (k === 'fire') { yield 1; kagaPlace(rt, W, x, z); } else rt.scene.add(nobori(W, x, z, ODA.flag, 5));
        }
      }
    }
    // 遠い二段の兵糧小屋は板葺きで材質ごとにまとめる（室内なし）。
    const huts = makeSimpleBatch();
    // 高画質では共通部品の板葺きを指定。各屋根三十個の石を並べる姿を避ける。
    const hutRoof = { boardRoof: true, weatheredBoards: true, boardRoofColors: [0x777062, 0x69685b, 0x82745f, 0x726a58] };
    for (const c of [RIDGE3, RIDGE4]) hut(W, c.x + 5, c.z, 3.5, 3, 0, { ita: true, minka: false, batch: huts, ...hutRoof });
    yield 1; if (true) {
      // 枝尾根の既存の平場にだけ家臣の小屋を対で置く。中央と道の口は空ける。
      // 写真の並びを参考にした推定。城下の民家や新しい守兵にはしない。
      for (const [id, buildings, flag] of [
        ['branch1', [[-6, -1.5, 7, 4, 0], [6.5, -1, 3.5, 3, Math.PI / 2]], [2, -3.7]],
        ['branch4', [[-6.5, -1, 4, 3, Math.PI / 2], [5.5, -2, 7, 4, 0]], [-2, -3.7]],
        // 01/02 kaito2 フル六（家の浮き）：この平場は西の四 m が山側の上り斜面（高さ 54.1→58）。主屋 (80.5,-222) 幅 8 の西の隅が斜面に乗り、
        //   土台が高い隅に合って東の側が 3.99m 浮いていた → 幅 6 にして 2.5m 東へ（東の端は 1.5m だけ出る・中央の口と幟は空いたまま）。?k0102sg=0 で前
        ['branch10', [/[?&]k0102sg=0\b/.test(globalThis.location?.search || '') ? [-5.5, -2, 8, 4, 0] : [-3, -2, 6, 4, 0], [6.5, -.5, 4, 3, Math.PI / 2]], [2, -3.7]],
      ]) {
        yield 1; const k = ATTACK_PLAN.kuruwa.find((p) => p.id === id);
        const x = k.poly.reduce((sum, p) => sum + p[0], 0) / k.poly.length;
        const z = k.poly.reduce((sum, p) => sum + p[1], 0) / k.poly.length;
        // 同寸の二棟を反復せず、主屋と妻を向けた付属屋で庭を囲む。入口中央は空ける。
        for (const [dx, dz, w, d, rot] of buildings) hut(W, x + dx, z + dz, w, d, rot, { ita: true, minka: false, solid: false, batch: huts, ...hutRoof });
        yield 1; branchFence(rt, x, z);
        yield 1; rt.scene.add(nobori(W, x + flag[0], z + flag[1], MATSU.flag, 5));
      }
      yield 1; for (const c of [RIDGE3, RIDGE4]) rt.scene.add(nobori(W, c.x - 7, c.z - 3, MATSU.flag, 5));
    }
    yield 1; yield* finalizeSimpleBatchK(rt, huts);
    yield 1; ridgeEquipment(rt);
    for (const [x, z] of [[RIDGE1.x + 7, RIDGE1.z - 1], [RIDGE2.x - 6, RIDGE2.z + 1]]) rt.scene.add(nobori(W, x, z, 'todo', z < TOP.z + 12 ? 8 : 6));
    // ---- 松永屋敷（北尾根のさらに奥の郭。主殿・家臣の詰所・倉。暮らしと政治の区域。通り抜けを塞がぬよう、壁は装飾の低い塀だけ） ----
    rt.scene.add(tawara(W, YASHIKI.x + 8, YASHIKI.z + 1, 0.2, 5));
    yield 1; rt.scene.add(nobori(W, YASHIKI.x - YASHIKI.r + 1, YASHIKI.z, 'todo', 6));
    // ---- 朝護孫子寺の区域（今の建物は写さない。民のいる寺を攻撃目標にしない） ----
    palisade(W, [TEMPLE.x - TEMPLE.r, TEMPLE.z - TEMPLE.r, TEMPLE.x + TEMPLE.r, TEMPLE.z - TEMPLE.r], { h: 2.2, batch: fences });
    // 民の暮らす里は斜面の四隅まで接地させ、畦道脇の家が浮いたり土へ埋まったりしないようにする。
    // 門前から遠くても、民の出発地と避難路に接する里は省かない。
    // 既存のまとめ描画で五軒と田を一度だけ作る。東の畦道は空けたままにする。
    yield 1; rt.scene.add((yield* villageK(W, 104, 180, { n: 5, fields: 5, seed: 1577, groundedHomes: true })));
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 寺の区域は城の区域と分ける：四方を木柵で囲み、山門を西（城の登城道の側）へ向け、境内の灯と僧の姿を置く。戦いの的にしない
    yield 1; {
      const P = TEMPLE_ZONE.poly, R = TEMPLE.r;
      for (const seg of [[TEMPLE.x - R, TEMPLE.z + R, TEMPLE.x + R, TEMPLE.z + R], [TEMPLE.x + R, TEMPLE.z - R, TEMPLE.x + R, TEMPLE.z + R], [TEMPLE.x - R, TEMPLE.z - R, TEMPLE.x - R, TEMPLE.z - 2], [TEMPLE.x - R, TEMPLE.z + 2, TEMPLE.x - R, TEMPLE.z + R]]) palisade(W, seg, { h: 2.2, batch: fences });
      rt.scene.add(kabukimon(W, TEMPLE_ZONE.sanmon.x, TEMPLE_ZONE.sanmon.z, 4.4, Math.PI / 2, { doors: false }));
      F.templeZone = TEMPLE_ZONE;
    }
    yield 1; yield* finalizeSimpleBatchK(rt, fences);
    // ---- 筒井の先手・鉄砲組・門を破る組 ----
    yield 1; F.tsutsui = yield* allyGroupK(rt, { name: '筒井順慶の手', anchor: { x: 2, z: 92 }, facing: Math.PI, width: 12, aggro: 10, noRout: true },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16 }, { type: 'bow', n: 4 }], TSUTSUI));
    yield 1; F.tsuU = F.tsutsui.units[0]; // 尾根道の先導。順慶本人は麓の陣に置く。
    yield 1; F.ake = yield* allyGroupK(rt, { name: '筒井の鉄砲組', anchor: { x: -20, z: 100 }, facing: Math.PI, width: 12, aggro: 10, noRout: true },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 6 }], TSUTSUI));
    yield 1; F.ram = yield* allyGroupK(rt, { name: '門を破る組', anchor: { x: 14, z: 108 }, facing: Math.PI, width: 5, aggro: 3, noRout: true, formation: 'column' },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12, o: { hat: 'jingasa_n' } }], ODA));
    yield 1; F.oda = [F.tsutsui, F.ake, F.ram];
    for (const g of F.oda) { g.noRout = true; g.formation = 'column'; g.width = 5; g.defMult = 2.6; g.dmgMult = 1; }   // 10/30：本丸の南口の前で先手が尽きて負けが続いた（bot）
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: OPEN_PT[0] + 3, z: OPEN_PT[1] + 5 }, Math.PI, [{ kind: 'spear', n }]);
    F.oda.forEach((g, i) => {
      const start = Math.max(1, OPEN_I - i), at = ROAD[start];
      placeGroup(rt, g, at[0], at[1]);
      // 出発時の後列も折れた道へ置く。直線の並びでは切岸に立ってしまう。
      g.order = 'path'; g.path = ROAD; g.pathIdx = start + 1; g.roadColumn = true; g.colW = 2;
      for (const u of g.units) {
        const p = g.slotPos(u.slot, g.initial);
        u.pos.set(p.x, W.heightAt(p.x, p.z), p.z); u.mesh.position.copy(u.pos);
      }
      // 配置後に道沿いの持ち場を設定し、麓の迎撃でも後列を切岸へ向けない。
      march(rt, g, []); g.onArrive = null;
      g.path = ROAD.slice(0, start + 1); g.pathIdx = start; g.speed = 0;
      for (const u of g.units) u.moveTo = null;
    });
    // 竹束：筒井の鉄砲組に二つ（玉込めの間を束の陰で凌ぐ）。門を打つ組は掛矢を抱えるので持たない。
    yield 1; patchGunCover(rt);
    F.sgTabas = [[F.ake, 2], [F.ake, 4]].map(([g, off]) => {
      // 始めは列の頭の先・登る向きの道の片側に立てておく。
      const at = ROAD[g.pathIdx], to = ROAD[g.pathIdx + 1], d = Math.hypot(to[0] - at[0], to[1] - at[1]);
      const ux = (to[0] - at[0]) / d, uz = (to[1] - at[1]) / d;
      const tb = addTaba(rt, at[0] + ux * 4 - uz * off, at[1] + uz * 4 + ux * off, 0, { fixed: true, rot: Math.atan2(ux, uz) });
      tb.sgVan = g; tb.sgOff = off;
      // 11/6 fix4：動く束が三十一秒目に静止物の結合へ吸われ、本物は隠れて写しが登り口に残っていた（写真）。有岡と同じく外す。
      tb.m.userData.noFreeze = true;
      return tb;
    });
    // 落石：木戸の脇の塀の内から、九十九折りの最後の二つの折れへ石を落とす（木戸が開くまで）。
    //   筋は道を斜めに横切る一本だけにし、列の一人二人が巻き込まれる（列ごと倒さない。b_k03_gifu と同じ考え）。
    yield 1; F.rocks = makeRockTraps(rt, { posts: [
      { id: 'east', team: 1, stock: 3, interval: [14, 20], lane: [[20, -61], [22, -50], [24, -38]], active: () => F.step >= 1 && F.step < 3.2 },
      { id: 'west', team: 1, stock: 3, interval: [16, 22], lane: [[-6, -61], [-3, -52], [3, -43], [8, -34]], active: () => F.step >= 1 && F.step < 3.2 }] });
    // ---- 木戸の内の弓と鉄砲 ----
    yield 1; F.arch = yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '木戸の弓', anchor: { x: 8, z: GATE.z - 3 }, facing: 0, width: 14, aggro: 40, noRout: false, morale: 100, fleeDir: { x: 0, z: -1 }, dmgMult: 1 },
      dress([{ type: 'bow', n: 10 }, { type: 'gun', n: 7 }], MATSU));
    // ---- 麓の織田の陣と大軍（軽い作り） ----
    yield 1; rt.scene.add(tawara(W, -16, 132, 0.3, 6));
    // 麓の総大将 織田信忠の本陣と、本丸の松永久秀の陣所（旗本は本丸の内に控える）
    // 総大将は信忠。信長はこの戦に出ていないので、信長の金の唐傘の馬印は立てない（K365 11/18）
    yield 1; F.honjin = yield* campK(rt, { x: 0, z: 142, facing: Math.PI, team: 0, faction: 'oda', mon: 'oda', noUma: true, general: { name: '織田信忠', hat: 'kabuto_m', haori: 0x7a1d14 }, guard: 15, reserve: 200, runTo: { x: 2, z: 92 } });
    // 旗本は生成時の南の口の前を守る。北へ持ち場だけ移すと閉じた陣幕へ全員が詰まる。
    yield 1; F.honjin.guard.guard = true; F.honjin.guard.guardLeash = 12;
    // 総大将は陣幕の内の床几に座る（十三4・鳥取と同じ）。順慶は先手の陣で同じく床几に。
    if (F.honjin.general) { F.honjin.general._crouch = true; F.honjin.general._nest = true; }
    // 11/5：信長の床几はやめた。信長は安土にいて信貴山へは来ていない（信長公記・多聞院日記）。麓の本陣は総大将の信忠だけ（七1・battle_learn）。
    // 明智光秀は東の寺側の仕寄りの備えの後ろ（麓の側）に馬上で控える（11/6 fixc1845：法隆寺に陣した先陣で、城の東）（片岡城を落とした手）。備えの塊に重ねない。名のある将は旗本に囲ませる（AW6・AV7）。
    yield 1; F.akechiG = yield* allyGroupK(rt, { name: '明智光秀の手', fixed: true, noHunt: true, anchor: { x: 70, z: 29 }, facing: Math.PI, width: 6, order: 'hold', aggro: 4, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '明智光秀', invuln: true, keep: true, horse: true, flag: 'akechi' } }, { type: 'samurai', n: 10, o: { flag: 'akechi' } }], ODA));
    // 11/18 クラウド 信貴山の持ち主：旗本の持ち場 (26,115) は陣の南の急な斜面（歩けない）で、十五人が幕の内の三歩四方の平場 (28,104) に一点に重なった
    //   （act bot 15:35・15:36 開戦20〜25秒「隊が一点に重なって止まる」★★）。陣の西の登城道 (11,104〜116) に縦二列で並べる
    yield 1; F.tsuCamp = yield* campK(rt, { ...TSUTSUI_CAMP, facing: Math.PI, team: 0, mon: 'umebachi', general: { name: '筒井順慶' }, guard: 15, reserve: 0, runTo: { x: 2, z: 80 }, guardAt: { x: 11, z: 108, formation: 'column' }, guardWidth: 2 });
    // 旗本は南の口を守る。閉じた北の幕を横切る持ち場へ動かさない。
    yield 1; F.tsuCamp.guard.guard = true; F.tsuCamp.guard.guardLeash = 12;
    if (F.tsuCamp.general) F.tsuCamp.general._crouch = true;
    // 本陣の護衛は既存の旗本が担う。一人用の座へ供回り八人を追加すると陣幕に詰まる。
    // 自由行動の攻撃命令でも、将を幕の外の敵へ追わせない。
    yield 1; for (const c of [F.honjin, F.tsuCamp]) if (c.general) {
      const g = c.general.group;
      g.noRetinue = true; g.noAI = true; g.noFrontline = true; g.guard = true;
    }
    yield 1; F.ehon = yield* makeLordKeepK(rt, { name: '松永久秀', naka: F.C.seat.naka, faction: 'matsunaga', flag: 'todo', guardN: 4 });
    yield 1; yield* rt.army.spawnK(F.ehon.lord.group, [{ type: 'busho', n: 1, o: { name: '松永久通', x: F.ehon.spot.x + 1.5, z: F.ehon.spot.z, invuln: true } }]);
    F.hisamichi = F.ehon.lord.group.units[1];
    F.hisamichi.keep = true; F.hisamichi.noTarget = true; F.hisamichi.pos.y = F.ehon.spot.y;
    F.ehon.lord.invuln = true; F.ehon.lord.noTarget = true; F.ehon.lord.group.noAI = true;
    // 11/21 クラウド 信貴山の持ち主：共通の供回り（lord_retinue.js）が父子の居所の隊へ侍・足軽を見えない所で足し、天主の奥の間 (10,-120) で
    //   五人が hold のまま一点に重なり（act bot 03:22 406秒 ★★×2）、一人は館を出て本人の (-27,-91) まで来た。天主の守りは旗本と近習が持つので、父子の隊には足さない
    F.ehon.lord.group.noRetinue = true;
    // 11/29 クラウド 信貴山の持ち主：noRetinue でも、布陣の表で久秀に付けた塊（fujin_place.js K466「武将の組が八人を切れば塊から十二人まで移す」）が
    //   39秒に侍・足軽を父子の隊へ移し、天主の奥 (-16,-117) で十人が hold のまま重なった（act bot 0132 241秒 ★★・0137 の記録「居所39s段0+1 samurai」）。
    //   父子は館の奥に据えた二人だけの座なので、建物の中の守り（interiorHold）として K466 の移しから外す
    F.ehon.lord.group.interiorHold = true;
    yield 1; for (const u of [F.ehon.lord, F.hisamichi]) { u.aiT = Infinity; u.perch = { x: u.pos.x, z: u.pos.z }; u.noRetinue = true; }
    // 史料の最期は自害。室内の共通の一騎打ち案内は使わない。
    F.C.seat.naka.onEnter = null; F.C.seat.naka.onLevel = null;
    F.amb = yield* enemyGroupK(rt, { fixed: true, ambush: true, faction: 'matsunaga', name: '尾根の松永勢', anchor: { x: AMBUSH_PT[0], z: AMBUSH_PT[1] }, facing: Math.atan2(OPEN_PT[0] - AMBUSH_PT[0], OPEN_PT[1] - AMBUSH_PT[1]), formation: 'column', order: 'hold', aggro: 16, width: 5, morale: 100, fleeDir: { x: -1, z: -0.5 } },
      // 10/30 採点：25秒の画面で味方が密で敵が遠い。尾根道の先に厚い松永勢を置き、先手と押し合い斬り合わせる。
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 25 }], MATSU));
    // 12/23 18:5x クラウド 信貴山の持ち主（K306 段1〜4 の討ち取り0・act bot 携帯 1800・1839「簡単すぎる・もっと強い奴と斬り合いたい」）：尾根の松永勢二十八人は
    //   47秒に七人・62秒に0人と先手の刃で十五秒ほどで尽き、本人は一人も斬れなかった。本人でない兵の刃には三倍固くする（本人の刃・数・置き場は同じ。?k1223amb=0 で前）
    yield 1; if (!/[?&]k1223amb=0(&|$)/.test(globalThis.location?.search || '')) F.amb.defMultNpc = 3;
    // 12/23 20時 クラウド 信貴山の持ち主：defMultNpc は刃だけに効き、先手の鉄砲と弓の矢玉で尽きていた。本人でない者の矢玉も三分の一に（共通の missileCover・?k1223pk=0 で前）
    if (K1223PK) F.amb.missileCover = 3;
    yield 1; yield* fumotoPrebuildK(rt, { dress, MATSU, ROAD, OPEN_I });   // 12/29 K1756-90：麓の段の物見は支度の間に木戸の外へ
    // 伏兵の両脇の道端に篝火。夜の斬り合いを火で照らす（道の幅六歩の外。当たりなし）。
    {
      const dx = OPEN_NEXT[0] - OPEN_PT[0], dz = OPEN_NEXT[1] - OPEN_PT[1], L = Math.hypot(dx, dz), sx = -dz / L, sz = dx / L;
      // 持ち場の脇に置くと鉄籠が画面の左を塞いだ。伏兵の六歩先、道の両端に置く。
      const ax = AMBUSH_PT[0] + dx / L * 6, az = AMBUSH_PT[1] + dz / L * 6;
      yield 1; for (const k of [-1, 1]) { yield 1; const x = ax + sx * k * (ROAD_HALF + 1.5), z = az + sz * k * (ROAD_HALF + 1.5); kagaPlace(rt, W, x, z); }
    }
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 後列も登城道に沿わせ、藪の急斜面へ並べない。下知までは動かさない。
    march(rt, F.amb, [OPEN_PT]);
    F.amb.path = [OPEN_NEXT, AMBUSH_PT, OPEN_PT]; F.amb.pathIdx = 2; F.amb.speed = 0;
    for (const u of F.amb.units) {
      yield 1; const q = F.amb.slotPos(u.slot, F.amb.initial);
      u.pos.set(q.x, W.heightAt(q.x, q.z), q.z); u.mesh.position.copy(u.pos);
    }
    yield 1; F.sally = yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '木戸脇の控え', anchor: { x: 22, z: GATE.z - 10 }, facing: 0, formation: 'yari', order: 'hold', aggro: 8, width: 6, morale: 90, fleeDir: { x: 0.5, z: -1 }, ...(K1224KR ? { capKeep: 12 } : {}) },
      dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 22 }], MATSU));   // 11/17 クラウド：木戸脇は開戦から240秒まで30人のまま。八人を下の曲輪と屋敷へ回し、兵の総数（最多267）は増やさない
    // 12/24 03時 クラウド 信貴山の持ち主（K306 段3 の討ち取り0：act bot 携帯 描かず 0255・0259・0305・0309 の四本とも土橋の段の始めに「生4」）：
    //   描かずの見張り（prototype/tools/_shig_sallyprobe.mjs）で、木戸脇の控え二十六人が出来た時から四人だった＝本物の兵の上限（units.js spawnSteps の REALCAP_Q・K1270 既定150）で
    //   名の無い兵が削られ、のちに布陣の表の枠空け（real_focus.js sleepFarFor）が三人まで眠らせていた。門が開いて打って出ても四人で、先手に討たれて本人の討ち取り0のまま段が済んだ。
    //   後で本人へ打って出る筋書きの組なので、上限を越えても十二人は出し（capKeep・刀根坂・小谷城と同じ）、眠らせない（稲葉山の大手と同じ g.noSleepFar。?k1224kr=0 で前）
    yield 1; if (K1224KR) { F.sally.noSleepFar = true; for (const u of F.sally.units) u.keepReal = true; }
    F.rg1 =yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '下の曲輪の松永勢', anchor: { x: RIDGE1.x - 3, z: RIDGE1.z }, facing: Math.PI, formation: 'yari', order: 'hold', aggro: 14, width: 10, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 1 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], MATSU));   // 八人では味方の新手に180秒前に消され、曲輪の斬り合いが薄い（act bot『8分で3人』）
    yield 1; F.rg2 = yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '上の曲輪の松永勢', anchor: { x: RIDGE2.x, z: RIDGE2.z }, facing: Math.PI, formation: 'yari', order: 'hold', aggro: 14, width: 9, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 1 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }], MATSU));
    F.ryk = yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '松永屋敷の守り', anchor: { x: YASHIKI.x + 11, z: YASHIKI.z - 1 }, facing: Math.PI, formation: 'yari', order: 'hold', aggro: 14, width: 10, morale: 85, fleeDir: { x: 1, z: 0 }, dmgMult: 1 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], MATSU));
    const mk = (x, z, name, list) => enemyGroup(rt, { fixed: true, faction: 'matsunaga', name, anchor: { x, z }, facing: 0, order: 'hold', seekRange: 20, aggro: 16, width: 7, formation: 'yari', morale: 100, noRout: false, fleeDir: { x: 0, z: -1 }, dmgMult: 1 }, dress(list, MATSU));
    // 森好久の鉄砲二百は備え表で示す。近くの四人だけを実兵にする。
    // 内通の知らせまで控え、討取りで伝承に沿う寝返りの段を消さない。
    yield 1; F.mori = yield* enemyGroupK(rt, { fixed: true, faction: 'matsunaga', name: '森好久の鉄砲組', anchor: { x: TOP.x - 10, z: TOP.z + 4 }, facing: 0, order: 'hold', formation: 'gun', width: 5, noRout: true, morale: 100, aggro: 0 }, dress([{ type: 'gun', n: 4 }], MATSU));
    F.mori.noAI = true;
    for (const u of F.mori.units) { u.noTarget = true; u.invuln = true; }
    // 実際に戦う守兵だけを絞る。包囲の総勢と、父子が城内で自害する筋は保つ。
    F.last = [mk(TOP.x, TOP.z + TOP.r - 4, '本丸の南口の守り', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 1 }])];   // 実際に戦う本丸の守りは絞る（城の総勢は備え表で示す。bot 10/30）
    yield 1; F.last.push(mk(TOP.x + 11, TOP.z + 10, '本丸の控え', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }]));
    for (const g of F.last) g.dmgMult = 0.8;
    F.arch.dmgMult = 0.5;   // 門の内の弓は先手を削り過ぎない（bot 10/30。10/31 打ち手の組が崩れたので更に浅く）
    for (const [x, z, k] of [[-8, 130, 'oda'], [8, 130, 'eiraku'], [-30, 110, 'akechi'], [30, 110, 'oda']]) rt.scene.add(nobori(W, x, z, k, 6));
    for (const g of [F.arch, F.amb, F.sally, F.rg1, F.rg2, F.ryk, ...F.last, F.ehon.guard, ...F.ehon.kin]) { g.noAI = true; g.noRout = false; }
    F.amb.noAI = true; // 登りの下知で、同じ道の敵を必ず前へ出す。
    // 1/02 書いた人数を覚える（shiroDeban が、その段へ入る時に足りない分を足す）
    F.rg1._banList = dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], MATSU); F.ehon.guard._banList = dress([{ type: 'samurai', n: 8 }], MATSU);
    F.last[0]._banList = dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 1 }], MATSU); F.last[1]._banList = dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], MATSU);
    F.amb.noRout = true;   // 10/30：最初の四十秒は崩れて逃げず、尾根道で先手と組み合う（update で解く）
    yield 1; for (const u of rt.army.units) if (u.team === 1) {
      u.playerOpeningBlocked = true; u.sgWait = { x: u.pos.x, y: u.pos.y, z: u.pos.z };
      u.cdBase = Math.max(u.cdBase || 0, u.type === 'gun' || u.type === 'bow' ? 4.5 : 2.4);
    }
    for (const g of F.oda) g.noAI = true;
    // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：尾根道の伏兵 → 木戸 → 曲輪（下・上・屋敷）→ 本丸。
    //   今の段の守りだけが打って出て、奥の曲輪は持ち場で構えて待つ。段が長引けば使番が知らせる（11章）
    F.gateStageGroups = [F.arch, F.sally];
    yield 1; F.stages = siegeStages(rt, [
      { groups: [F.amb], at: { x: GATE.x, z: GATE.z - 6 }, done: () => F.step >= 3, report: '尾根道の伏兵、まだ退きませぬ！', reportAfter: 70 },
      { groups: F.gateStageGroups, at: { x: RIDGE1.x, z: RIDGE1.z }, done: () => F.step >= 3.5, report: '木戸、まだ破れず！　櫓から射られております！', reportAfter: 60 },
      { groups: [F.rg1, F.rg2, F.ryk], at: { x: TOP.x, z: TOP.z + TOP.r - 4 }, done: () => F.step >= 4, report: '曲輪の松永勢、しぶとく持ちこたえております！', reportAfter: 80 },
      { groups: F.last, at: { x: TOP.x, z: TOP.z }, done: () => false },
    ], { runner: '使番' });
    // 傷ついた守りは同じ兵のまま次の曲輪へ歩いて下がる。
    yield 1; F.withdraw = [
      { g: F.sally, path: ROAD.slice(ROAD.findIndex((p) => p[1] === GATE.z), ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z) + 1) },
      { g: F.rg1, path: ROAD.slice(ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z), ROAD.findIndex((p) => p[0] === RIDGE2.x && p[1] === RIDGE2.z) + 1) },
      { g: F.rg2, path: ROAD.slice(ROAD.findIndex((p) => p[0] === RIDGE2.x && p[1] === RIDGE2.z)) },
      { g: F.ryk, path: ROUTES.find((r) => r.id === 'yashiki').pts.slice(6).concat([[TOP.x, TOP.z + 8]]) },
    ];
    yield 1; for (let i = 0; i < F.withdraw.length; i++) {
      const w = F.withdraw[i]; w.to = ['ridge1', 'ridge2', 'shu', 'shu'][i];
      w.probeA = { x: 0, y: 0, z: 0 }; w.probeB = { x: 0, y: 0, z: 0 };
    }
    rosterBuild(rt, JIN);
    // 包囲の備えだけを交代させる。城へ勝手に登らず、元の兵種と損害を引き継ぐ。
    for (const m of Object.values(F.jinRoster[0])) m.army.noWake = false;
    for (const a of W.armies || []) if (a.team === undefined) { a.team = 0; a.noWake = false; a.jinkeiGuard = true; }
    // 城方の軽い備は本物へ替えない（10/31 bot：門前で城方の軽い備が「備の兵」として起き、門の打ち手と先手を二十人余り討って退かせた）。
    yield 1; for (const a of W.armies || []) if (a.team === 1) a.noWake = true;
    for (const [x, z] of [[-20, 124], [20, 126]]) { yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z); }
    siegeStores(rt);

    // 物見の床だけでなく地上の脚組も、近い視点の見通しに含める。
    // 当たり・床・梯子は保ち、この戦の櫓にだけ範囲を持たせる。
    rt.scene.traverse(o => {
      const I = o.userData.naka;
      if (I?.kind !== 'yagura' || !I.open) return;
      const y = W.heightAt(I.x, I.z), top = I.levels[I.levels.length - 1];
      o.userData.sgView = { id: I.id, x: I.x, z: I.z, c: I.c, s: I.s,
        levels: [{ w: 4, d: 4, y, h: top.y + top.h - y }] };
      o.userData.noMerge = true;
    });
    // 棟・木戸・櫓ごとに近い梁・板壁だけを透かす。離れた門や柵は深さを保つ。
    yield 1; const smoothCopies = new Map();
    const smoothMat = (mat, owner) => {
      let copies = smoothCopies.get(owner);
      if (!copies) { copies = new Map(); smoothCopies.set(owner, copies); }
      if (!copies.has(mat)) {
        // 共有材質へ前の見通し処理が付いていても、同じ処理を二重に足さない。
        const m = cloneRoomNearMaterial(mat, { value: 0 }); m.userData.sgSmoothNear = true;
        // ほぼ透明な手前の板を何層も重ねると、門の中が白い箱に見える。
        // この戦の近い壁だけ抜き、残る板は奥の板を深さで遮る。
        const compile = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
        m.onBeforeCompile = (sh, renderer) => {
          compile.call(m, sh, renderer);
          sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.a *= camKeep;',
            'if (camKeep < 0.65) discard;');
        };
        m.customProgramCacheKey = () => key() + '|信貴山の近い板';
        m.transparent = false; m.depthWrite = true; m.alphaHash = false;
        m.forceSinglePass = true;
        copies.set(mat, m);
      }
      return copies.get(mat);
    };
    const prepareNearMesh = (o, room = null) => {
      if (!o.isMesh) return;
      let owner = room;
      for (let at = o; !owner && at && at !== rt.scene; at = at.parent) {
        if (at.userData.sgView) { owner = at.userData.sgView; break; }
        if (at.userData.naka?.sgOverhead) { owner = at.userData.naka; break; }
      }
      if (!owner) return;
      o.userData.camNear = true;
      o.material = Array.isArray(o.material) ? o.material.map(m => smoothMat(m, owner)) : smoothMat(o.material, owner);
      // 本人も視点も外にいる間は壁を残す。棟へ入り込んだ時だけ近い面を透かす。
      const materials = Array.isArray(o.material) ? o.material : [o.material], before = o.onBeforeRender;
      o.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
        before.call(this, renderer, scene, camera, geometry, material, group);
        // 本人が外でも、肩越しの視点だけ棟へ入る場合は近い梁を透かす。
        // この棟の範囲だけを調べ、離れた門・柵の深さは保つ。
        const dx = camera.position.x - owner.x, dz = camera.position.z - owner.z;
        const lx = dx * owner.c - dz * owner.s, lz = dx * owner.s + dz * owner.c;
        let inside = !owner.gate && rt.player.u.naka === owner.id + 1;
        for (const lv of owner.levels) {
          // 壁のすぐ外でも肩越しの視点をふさぐ。足場と遠い壁は共通処理で残す。
          if (Math.abs(lx) < lv.w / 2 + 2 && Math.abs(lz) < lv.d / 2 + 2
              && camera.position.y > lv.y - .3 && camera.position.y < lv.y + lv.h + 2) { inside = true; break; }
        }
        for (const m of materials) m.userData.sgRoomInside.value = inside ? 1 : 0;
      };
    };
    yield 1; rt.scene.traverse(o => prepareNearMesh(o));
    // 室内は接近してから作られる。開始時の走査にない壁にも同じ見通しを付ける。
    W.def.prepareInteriorMesh = (mesh, room) => mesh.traverse(o => prepareNearMesh(o, room));

    rt.world.setTime('night');
    // 寺公式の沿革は天正五年の堂塔焼失を記す。毘沙門堂は十月四日に焼けた（battle_learn）。夜攻めの夜は焼け跡が燻る。
    // https://www.sigisan.or.jp/about/
    // 堂の東寄りの火。西の山門と南への下り道は空ける。
    F.templeFire = rt.world.addFire(TEMPLE.x + 3, TEMPLE.z - 2, { size: 1.1, h: 0.8, blackSmoke: true });
    yield 1; rt.setPhase('brief'); rt.objProgress('main', '');
    rt.banner('松永久秀、信長に背く', '本願寺攻めの陣を払い、信貴山城に籠もった');
    rt.obj('main', '筒井の先手と尾根道を登り、大手の木戸へ向かう', 'main');
    rt.say('組頭', maeKatta(rt, 'tedorigawa') ? '手取川を生きて渡った足じゃ。筒井の旗に続け、尾根道を進むぞ！' : '筒井の旗に続け。尾根道を進むぞ！', 5);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    // 筒井順慶との因縁：大和を十年争った宿敵。順慶の手が先導する。
    rt.after(6, () => { if (!F.ending) rt.say('筒井順慶', '久秀との長い争いも、今宵で終わりじゃ！', 5); });
    rt.after(12, () => { if (!F.ending) rt.banner('片岡城、落ちる', '光秀らが支城を落とした。次は信貴山城'); });
    rt.after(20, () => { if (!F.ending) rt.say('明智光秀', '片岡城は落ちた。諸口から信貴山を攻めよ！', 4); });
    yield 1; rt.marker('tsu', unitPos(F.tsuU), '先手の持ち場', {});
    rt.after(5, () => this.climb(rt));
    F.climbTimer = rt.timers[rt.timers.length - 1];
  },

  // ① 尾根道を登る
  climb(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step >= 1) return;
    shiroDeban(rt, 'hon', [F.last?.[0], F.last?.[1], F.ehon?.guard], 80);   // 麓の段へ入る時（本人は本丸の百二十m 先）
    // 城の麓の段（shigisan/fumoto.js）が済むまで待つ
    // K365 クラウド（途中から続けるの通し）：段1から続けると、流し直しの間は麓の段（fumoto）が済んでおらず段0へ戻っていた。流し直しの間は麓を済んだ物とする
    if (!rt.G.lord && !F.fumotoDone && rt.resumingCp) F.fumotoDone = true;
    if (!rt.G.lord && !F.fumotoDone) { if (!F.paceFumoto) F.paceFumoto = installFumoto(rt, { dress, MATSU, ROAD, OPEN_I, march, next: () => this.climb(rt) }); return; }
    F.step = 1; F.assaultT = rt.t; F.stepT = rt.t;
    if (!rt.G.lord) F.paceOtoshi = installOtoshi(rt, { dress, MATSU, ROAD, CLIMB_END });   // 尾根道の石落とし（tower はこの段が済むまで待つ）
    rt.setPhase('climb'); rt.objProgress('main', '');
    rt.unmark('tsu');
    siegeSignal(rt, 'susume');
    rt.banner('進みの合図', '法螺貝と進み太鼓。筒井の衆に続け');
    rt.obj('main', '尾根道の伏兵を討ち、大手の木戸の前へ登る', 'main');
    rt.say('組頭', '法螺と進み太鼓じゃ！　列を離れず、先手に続け！', 4);
    F.guidePoint = { x: OPEN_PT[0], z: OPEN_PT[1] };
    rt.marker('climb', () => this.taskLabel(rt, '') === '先手と尾根の敵を退けよ' ? null : F.guidePoint, () => F.gateWaitT != null ? '先手の旗' : F.climbReturning ? '尾根道へ戻る' : '尾根道の角', { guideAlways: true, guideNear: 2 });
    F.climbMarker = rt.markers.find((m) => m.id === 'climb');
    const road = ROAD.slice(0, ROAD.findIndex((p) => p[1] === GATE.z));
    F.gateGather = { x: GATE.x, z: GATE.z + 6 };
    F.oda.forEach((g, i) => march(rt, g, road.slice(Math.max(1, OPEN_I - i) + 1)));
    F.ambCommitted = true; F.amb.ambush = false; F.amb.noAI = false; F.amb.speed = 2.3;
    F.amb.onArrive = (g) => { g.order = 'attack'; g.formation = 'column'; g.colW = 2; g.seekRange = 24; };
    for (const u of F.amb.units) { u._crouch = false; u.aiT = 0; }
  },

  // ② 物見からの矢を受けながら打ち手を守る
  tower(rt) {
    const F = rt.flags;
    if (F.step >= 2 || F.ending || rt.over || !rt.player.u.alive) return;
    // 11/18 K363 cloud-14：段2から続けると、流し直しの間は石落とし（otoshi）が済まず段1に留まっていた。流し直しの間は済んだ物とし、印と目標も下げる
    if (!rt.G.lord && F.paceOtoshi && !F.otoshiDone && rt.resumingCp) { F.otoshiDone = true; rt.unmark('otoshiG'); rt.objRemove('otoshi'); }
    if (!rt.G.lord && F.paceOtoshi && !F.otoshiDone) return;   // 尾根道の石落とし（shigisan/otoshi.js）が済むまで待つ
    F.step = 2; F.stepT = rt.t;
    F.climbReturning = false; F.approachByRoad = false;
    rt.setPhase('tower'); rt.objProgress('main', '');
    rt.unmark('amb'); rt.unmark('climb');
    rt.award((t) => t.side.push('尾根の伏兵を退けた'), '伏兵を退けた');
    rt.banner('門の前', '木戸の内から矢が降ってくる');
    rt.obj('main', '木戸の右脇に立ち、打ち手を矢から守る', 'main');
    rt.say('組頭', '門の右脇へ寄れ。矢を避け、打ち手を守れ！', 3.5);
    const P = TOWER_POST;
    F.tp = P;
    F.approachGuide = { x: P.x, z: P.z };
    rt.marker('tower', () => F.approachGuide, () => F.approachByRoad ? F.climbReturning ? '尾根道へ戻る' : '尾根道の角' : '打ち手を守る所', { h: 3, guideAlways: true, guideNear: 2 });
    // 「門脇で打ち手を守る　長押し」の札は出さない（10/28 採点）。持ち場に二秒立てば守りに就く。
    F.towerHoldT = 0;
    // 立つ所はピン一つで示す（白い破線の大きな輪は画面を横切った。10/28 採点）。長押しの判定の広さは同じ。
    // 打ち手は登城道の最後まで進める。門脇へ下げると、空堀と壊せない柵へ向かってしまう。
    F.ram.onArrive = (q) => { q.order = 'hold'; q.formation = 'column'; q.facing = Math.PI; };
    const cover = F.oda[0];
    if (!gone(cover)) {
      const approach = cover.order === 'path' && cover.path ? cover.path.slice(cover.pathIdx) : [];
      march(rt, cover, approach.concat(TOWER_APPROACH));
      cover.onArrive = (q) => { q.order = 'hold'; q.formation = 'column'; q.facing = Math.PI; };
    }
    // 遅れた先手も折り返しを通る。鉄砲組は道の後ろに止め、斜面への近道をさせない。
    for (let i = 0; i < 2; i++) {
      const g = F.oda[i];
      if (gone(g) || g === cover) continue;
      if (g.order === 'path' && g.path) {
        let stop = 0, best = Infinity;
        for (let j = 0; j < g.path.length; j++) {
          const p = g.path[j], d = Math.hypot(p[0] - GATE.x, p[1] - (GATE.z + 20 + i * 8));
          if (d < best) { best = d; stop = j; }
        }
        if (stop >= g.pathIdx) g.path = g.path.slice(0, stop + 1);
        else g.order = 'hold';
      }
      g.onArrive = (q) => { q.order = 'hold'; q.formation = 'column'; q.facing = Math.PI; };
    }
    // 12/11 kaito_play_1211 の18・17（意味の分からない任務・何もしないのに済む）：「木戸の右脇の印に立つ」は印に二秒立つだけで済んだ（通しで三秒）。
    //   立つだけの段はやめ、門前に着いたらすぐ掛矢で門を打つ段へ（矢の降る門前の絵と声は同じ）。?k1211s=0 で前
    if (K1211S) this.coverTower(rt, false);
  },
  coverTower(rt, byPlayer = true) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step !== 2 || F.towerCovered) return;
    F.towerCovered = true;
    rt.uninteract('tower'); rt.unmark('tower'); rt.unzone('tower');
    // 攻め手は櫓に火を放たず、門前の打ち手を守る。
    if (byPlayer) rt.award((t) => t.side.push('矢を防ぎ、門前の打ち手を守った'), '門前の打ち手を守った');
    this.gateFight(rt);
  },

  // ③ 門を破る
  gateFight(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    F.climbReturning = false; F.approachByRoad = false;
    rt.setPhase('gate'); rt.objProgress('main', '');
    rt.obj('main', '大手の木戸を正面から掛矢で打つ', 'main');
    rt.say('組頭', '門の正面へ！　打ち手と力を合わせ、門を打ち破れ！', 3.5);
    // 12/24 07時 クラウド 信貴山の持ち主（K306 段3 土橋の討ち取り0：act bot 携帯 0410・0453 で打って出た兵が門の東二十二m の持ち場から歩き出し、
    //   三十秒たっても門の外に一人も出ず（外0）、門の内で先手の矢玉に減って本人の討0のまま段が済んだ）：門を打つ間に控えを門の内の道（門から十一m 奥）へ寄せて待たせる。
    //   木戸が開けばすぐ土橋へ押し出す（山中城の型・打って出る前に門の裏へ集まる。数・刃は同じ。?k1224sg=0 で前）
    if (K1224SG && !gone(F.sally)) {
      const S = F.sally;
      S.fixed = false; march(rt, S, [[GATE.x + 8, GATE.z - 11], [GATE.x, GATE.z - 11]]);
      S.onArrive = (g) => { g.order = 'hold'; g.formation = 'yari'; g.width = 6; g.fixed = true; g.facing = 0; g.anchor = { x: GATE.x, z: GATE.z - 11 }; };
    }
    // 持ち場の下知は任務の案内から読む。古い門脇の台詞を次の段へ持ち越さない。
    const R = F.ram;
    // 遅れた打ち手も九十九折りを登り切り、土橋の正面から門へ取り付く。
    const approach = R.order === 'path' && R.path ? R.path.slice(R.pathIdx) : [];
    // 土橋で北へ向き直ってから到着を判定する。斜めの縦隊のままだと後列が空堀へ出る。
    approach.push([GATE.x, GATE.z + 6], [GATE.x, GATE.z + 4]);
    march(rt, R, approach);
    // 門前の一人が持ち場へ着けば打ち始める。後列五人を待って止めない。
    R.arriveCount = 1; R.arriveRadius = 2;
    R.aggro = 2;
    R.onArrive = (q) => {
      q.order = 'assault'; q.formation = 'column'; q.facing = Math.PI;
      q.assault = () => (F.gate.alive ? F.gate : null);
    };
    for (const g of [F.tsutsui, F.ake]) {
      if (g.order === 'path') g.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.facing = Math.PI; q.seekRange = 20; };
      else { g.order = 'hold'; g.formation = 'yari'; g.facing = Math.PI; g.seekRange = 20; }
    }
    const hitPoint = { x: GATE.x, z: GATE.z + 1.4 };
    F.gateHitPoint = hitPoint;
    F.approachGuide = { x: hitPoint.x, z: hitPoint.z };
    rt.marker('gate', () => F.approachGuide, () => F.approachByRoad ? F.climbReturning ? '尾根道へ戻る' : '尾根道の角' : '門を打つ所', { h: 4, guideAlways: true, guideNear: 2 });
    rt.addInteract('ramgate', hitPoint, '掛矢で門を打つ', () => {
      if (F.step !== 3 || F.ending || rt.over || !rt.player.u.alive || !F.gate.alive) return;
      F.ramHits = (F.ramHits || 0) + 1;   // 12/11：本人が掛矢を振った数（振らない間は門が割れない）
      rt.army.damage(F.gate, 55, rt.player.u);
      rt.army.play('wood', GATE, 1.1);
      rt.game.hitstop = 0.05;
    }, { r: 4.6, hold: 0.6 });
    F.sally.aggro = 16; // 木戸の内で構え、攻め手を受ける。
    // 門を打つ間、木戸の脇の守りの刃は浅く（10/31 bot：先手が門前で削られ尽きて退いた）。門が破れた後の駆け下りで元へ戻す。
    F.sally.dmgMult = 0.45; F.arch.dmgMult = 0.4;
    if (!F.gate.alive) this.sallyOut(rt);

  },

  // ③.2 付け入り（山中城の型・docs/kaito_refs_1103 ref04〜07）：門が割れかけると、城兵が木戸を内から開き、
  //   打ち手を討ちに打って出る。土橋の前で迎え撃ち、崩れて門内へ退く兵に続いて城内へ入る。
  sallyOut(rt) {
    const F = rt.flags;
    if (F.step !== 3 || F.ending || rt.over || !rt.player.u.alive) return;
    // 控えが既に退いた時は城内へ。破壊済みの門でも段を止めない。
    if (gone(F.sally)) {
      if (F.gate.alive && F.gate.hp > 0) {
        // 破壊の通知から同じ打って出の判定へ戻らないよう、先に城内へ進む。
        this.interior(rt);
        rt.army.damage(F.gate, F.gate.hp / (1 - F.gate.armor) + 1, null);
      } else this.interior(rt);
      return;
    }
    F.step = 3.2; F.stepT = rt.t; F.sallyOpen = true;
    rt.setPhase('sally'); rt.objProgress('main', '');
    rt.uninteract('ramgate'); rt.unmark('gate');
    // 扉は内へ開く。割れ板は撒かず、門の口を空ける（通れる）。
    if (F.gate.mesh) F.gate.mesh.visible = false;
    if (F.gate.alive && F.gate.hp > 0) rt.army.damage(F.gate, F.gate.hp / (1 - F.gate.armor) + 1, null);
    rt.army.playFar('wood', { x: GATE.x, y: rt.world.heightAt(GATE.x, GATE.z), z: GATE.z }, 1);   // 門は塀の当たり（pos が無い）。門の場所から鳴らす
    rt.banner('木戸が開く', '松永勢が打ち手に襲いかかる');
    rt.obj('main', '門から打って出た松永勢を、土橋の前で迎え撃つ', 'main');
    rt.say('組頭', '敵が出たぞ！　土橋で止め、打ち手を守れ！', 4);
    const S = F.sally;
    F.sallyN = S.units.filter((u) => u.alive).length; F.sallyKills0 = rt.stats.kills;
    S.fixed = false; S.noAI = false; S.ambush = false; S.dmgMult = 1; S.speed = 3.4; S.morale = 70;
    // 12/23 21時 クラウド 信貴山の持ち主（K306 段3 の討ち取り0・act bot 携帯 描かず THREE_LOCAL --speed=4 2048：土橋の段は95→115秒の二十秒で、本人の討ち取り0のまま付け入りへ）：
    //   打って出た兵は先手・打ち手の刃で二十秒ほどで三割を割っていた。本人でない兵の刃には三倍固くする（伏兵と同じ。本人の刃・数・置き場は同じ。?k1223sl=0 で前）
    if (K1223SL) S.defMultNpc = 3;
    // 11/5 bot：控えの持ち場（門の東）から列を組むと、列の後ろが東の高みへ伸び、十数人が門と逆へ歩いて詰まった。
    //   列の頭を門の内の道に置き、後ろは城内の道（北）へ伸ばす。
    S.anchor = { x: GATE.x, z: GATE.z - 8 };
    march(rt, S, [[GATE.x, GATE.z - 6], [GATE.x, GATE.z + 2], [GATE.x, GATE.z + 8]]);
    S.onArrive = (g) => { g.order = 'attack'; g.formation = 'yari'; g.width = 7; g.seekRange = 24; g.aggro = 18; };
    for (const u of S.units) { u.aiT = 0; u.target = null; }
    // 打ち手は掛矢を置き、槍で受ける。先手も門の前で迎える。
    const R = F.ram; R.assault = null; R.order = 'hold'; R.aggro = 10; R.seekRange = 14;
    for (const g of [F.tsutsui, F.ake]) if (!gone(g)) { g.aggro = 16; g.seekRange = 22; }
    // 11/21 16:5x クラウド 信貴山の持ち主（K582）：打って出の段で木戸の弓を一（全力）に戻すと、門の外 (12,-56) で斜面の備と斬り合う本人に
    //   弓・鉄砲が一太刀39ずつ重なり、act bot が296秒で倒れた（11/21 16:43）。木戸の弓は六割に留める（門の前の段の0.4より強く、全力より浅く）
    F.arch.dmgMult = 0.6;
    // 門の内の弓は門の口を空けて東の脇へ寄る（打って出る兵が弓の列に詰まって門を出られなかった。11/5 bot）。
    if (!gone(F.arch)) { F.arch.fixed = false; F.arch.anchor = { x: GATE.x + 14, z: GATE.z - 5 }; F.arch.order = 'hold'; }
    const at = centerOf(S);
    rt.marker('sally', () => (gone(S) || F.step !== 3.2 ? null : at()),'打って出た松永勢', { red: true, group: S });
    rt.marker('sallyPost', { x: GATE.x, z: GATE.z + 6 }, '土橋', { guideAlways: true, guideNear: 2 });
    // 11/18 クラウド k365-26（③の斬り合いの少なさ・司令塔の次案）：味方の寄せは元のまま、門の脇の道から六人が回り込み、本人を目がけて来る
    //   （前は打って出た兵を筒井・明智の組が先に受け、本人は避けるだけで突き6）。刃は軽め
    {
      const P = rt.player.u.pos, side = P.x >= GATE.x ? 1 : -1, W = rt.world;
      let at = { x: P.x + side * 7, z: P.z - 4 };
      if (!W.walkable?.(at.x, at.z, W.heightAt(at.x, at.z)) || (at.x > -46 && at.x < -20 && at.z > -58 && at.z < -32)) at = { x: GATE.x + side * 5, z: GATE.z + 3 };
      // 12/11 kaito_play_1211 の15（目の前に敵が急に湧く）：本人の六〜九m 脇へ六人が湧いた→開いた木戸の内（門から十四m 奥・塀の陰）から、打って出の後ろに続いて本人へ回り出る。?k1211s=0 で前
      if (K1211S) at = { x: GATE.x + side * 2, z: GATE.z - 14 };
      F.k26Flank = enemyGroup(rt, { faction: 'matsunaga', name: '脇から回った松永勢', anchor: at, facing: Math.PI, formation: 'yari', order: 'attack', aggro: 20, seekRange: 30, width: 3, morale: 80, fleeDir: { x: 0.5, z: -1 }, dmgMult: 0.4 },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], MATSU));
      placeGroup(rt, F.k26Flank, at.x, at.z);
      F.k26Flank.focus = rt.player.u; F.k26Flank.defMult = 4; if (K1211S) F.k26Flank.seekRange = 50;
      // 12/24 クラウド 信貴山の持ち主（K306 段3 の討ち取り0〜1・act bot 携帯 0422・0438・0442）：本人を目がける脇の組の四倍の固さが本人の刃にも掛かり、本人が討てなかった。本人の刃には固くしない（?k1224fl=0 で前）
      if (K1224FL) F.k26Flank.defMultPlayer = 1;
      rt.after(2.5, () => { if (!F.ending && !rt.over) rt.say('足軽', '脇の道からも回って来たぞ！　お頭を狙うておる！', 3); });
    }
  },
  // 迎え撃った兵が崩れて門内へ退く。その背に続いて門を抜ける（付け入り）。
  tsukeiri(rt) {
    const F = rt.flags;
    if (F.step !== 3.2) return;
    rt.unmark('sally'); rt.unmark('sallyPost');
    const S = F.sally;
    if (!gone(S)) {
      const g0 = ROAD.findIndex((p) => p[1] === GATE.z), a1 = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
      S.retreatOnly = true; S.noRout = true;
      // 12/24 09時 クラウド 信貴山の持ち主：退く木戸脇の控えが本人の脇を素通りした（0755 242秒★）。三・五歩内の本人にだけ向き直る（?k1224rp=0 で前）
      if (K1224RP) S.retreatPlayerReach = 3.5;
      // 11/6 fixc1845：退く兵の周りは寄せ手だらけなので、傷ついた守りの「退く道が空いているか」の見張りが道を塞がれたと見て、
      //   付け入りの退きを門前の持ち場（hold）へ戻していた（打って出た二十余人が門前に三分残り、本人も門前で止まった）。付け入りの後は見張りから外す。
      if (F.withdraw) F.withdraw = F.withdraw.filter((w) => w.g !== S);
      // 段替えの共通処理も、消耗した守兵を hold に戻す。付け入りの退路はこの戦の行軍で保つ。
      const stageIndex = F.gateStageGroups.indexOf(S);
      if (stageIndex >= 0) F.gateStageGroups.splice(stageIndex, 1);
      march(rt, S,[[GATE.x, GATE.z + 2]].concat(ROAD.slice(g0, a1 + 1)));
      S.onArrive = (g) => {
        g.order = F.rg1Out ? 'attack' : 'hold'; g.retreatOnly = false; g.formation = 'yari'; g.facing = Math.PI;
        if (F.rg1Out) { g.seekRange = 30; g.aggro = 24; }
      };
    }
    rt.award((t) => t.side.push('打って出た松永勢を土橋で退けた'), '打って出た敵を退けた');
    rt.banner('付け入り', '退く松永勢に紛れて、門の内へ');
    rt.say('組頭', '退く敵に続いて門へ入れ！　木戸を閉めさせるな！', 4);
    // 11/17 K355（漫画の手がかり：信長を殺した男 外伝「日輪の劇場」）：広い山城は守りが曲輪ごとに散り、四万に囲まれて内から崩れる。
    rt.after(6, () => { if (!F.ending && !rt.over && rt.player.u.alive) rt.say('足軽', '曲輪が多く、守る兵が足りぬようじゃ', 3.5); });
    this.interior(rt);
  },

  // ③.5 下の曲輪を足場に取り、西の尾根道から本丸の南の口へ寄せる。
  // 屋敷は独立した守りとして残し、遠い曲輪の全掃討を勝利条件にしない。
  interior(rt) {
    const F = rt.flags;
    if (F.step >= 3.5) return;
    F.step = 3.5; F.stepT = rt.t;
    // 寺の火は始まりからの燻り（11/5：毘沙門堂は十月四日に焼けた。十日の夜攻めの最中に燃え出すのは史実と合わない）。
    rt.setPhase('interior'); rt.objProgress('main', '');
    shiroDeban(rt, 'shita', [F.rg1], 24);
    rt.uninteract('ramgate'); rt.uninteract('tower'); rt.unzone('tower');
    for (const id of ['tower', 'gate', 'sally', 'sallyPost', 'gather']) rt.unmark(id);
    for (const o of rt.objectives.slice()) if (o.id.startsWith('yagura_take_')) { rt.objRemove(o.id); rt.unmark(o.id); }
    for (const id of Array.from(rt.orderObjectives?.keys() || [])) if (id.startsWith('yagura_take_')) rt.objRemove(id);
    rt.award((t) => t.side.push('門を破った'), '門を破った');
    siegeSignal(rt, 'kakari');
    rt.after(1.8, () => {
      if (!F.ending && !rt.over && rt.player.u.alive && F.step === 3.5) rt.army.play('toki', F.tsuU.pos, 0.7);
    });
    rt.banner('門、破れる', '先手に続き、北尾根の下の曲輪へ進む');
    rt.obj('main', F.sallyOpen ? '退く松永勢に続いて門を抜け、北尾根の下の曲輪を取る' : '門を抜け、北尾根の下の曲輪を取る', 'main');
    rt.say('組頭', '太鼓が速まったぞ！　門を抜け、北の曲輪へ攻めよ！', 4);
    // 11/21 クラウド 信貴山の持ち主（K582 携帯の見なし・せっかち 13:23）：門が破れた時に門の外の東 (31〜45,-54〜-57) で松永の東の斜面の備が残り、
    //   本人がそれを追って六十秒「道へ戻る」を行き来し、城内の段が246→534秒・600秒で切り上げ。門の外に下りて来ていた斜面の備は、門が破れたら
    //   斜面の持ち場へ退く（四十五秒は寄せずに歩く。着けば持ち場で構える）。本人の前に敵がいなくなり、印の門の内へ向かえる
    for (const g of rt.army.groups) {
      if (g.team !== 1 || gone(g) || !g._fjR || !/^松永の(東|西)の斜面の備/.test(g.name || '')) continue;
      let n = 0, cx = 0, cz = 0;
      for (const u of g.units) if (u.alive) { n++; cx += u.pos.x; cz += u.pos.z; }
      if (!n) continue;
      cx /= n; cz /= n;
      // 11/28 19:xx クラウド 信貴山の持ち主（K582 act bot 4本 城内の段 178〜230秒）：門の内の東 (26,-89) で本人と九十秒斬り合う東の斜面の備も退かせる（門の内は門から三十五歩まで）
      const dG = Math.hypot(cx - GATE.x, cz - GATE.z);
      if (dG > 70 || (cz < GATE.z - 4 && dG > 35)) continue;
      g.noAI = true; g.stay = false; g.order = 'move'; g.path = null; g.dest = { x: g._fjR.x, z: g._fjR.z };
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
      // 12/05 17:1x クラウド 信貴山の持ち主：act bot 携帯 1702 の311秒、持ち場 (52,-82) に着いた「東の斜面の備 二 二」五人が四十五秒の待ちの間 move のまま一点に重なった★★
      //   → 持ち場に着いたらその場で構えに戻す（構えの並びで散る）
      g.onArrive = (gg) => { if (!gone(gg)) { gg.noAI = false; gg.order = 'hold'; } };
      rt.after(45, () => { if (!gone(g)) { g.noAI = false; g.order = 'hold'; } });
    }
    // 11/21 クラウド 信貴山の持ち主（K582 携帯の見なし・せっかち 14:24）：土橋の段で門の外に出た「本人を狙う小勢」と「脇から回った松永勢」が
    //   城内の段に入っても門の外の東 (26,-47) に残って本人を狙い、本人がそれを追って門の口から東へ百秒引き出された（城内の段 240→528秒・600秒で切り上げ）。
    //   門の外に残る小勢は、付け入りの兵と同じく門の内へ退いて曲輪へ向かう（本人を狙わない。追えば門の内へ入る）
    {
      const g0 = ROAD.findIndex((p) => p[1] === GATE.z), a1 = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
      for (const g of rt.army.groups) {
        if (g.team !== 1 || gone(g) || !(g.k26 || g === F.k26Flank) || g0 < 0 || a1 < 0) continue;
        const c = g.center();
        // 12/05 20:0x クラウド 信貴山の持ち主（K582 段4の頭）：門から七十歩より遠い門の外の東にいた「脇から回った松永勢」は退かずに本人を狙い続け、
        //   本人がそれを追って門の外の東 (58,-48) を九十秒行き来した（act bot 携帯 1937-2 段4 239→328秒）。門の外の小勢は遠くても崩れて逃げる
        if (c.z < GATE.z - 4) continue;
        g.focus = null; g.retreatOnly = true; g.noRout = true;
        // 12/05 10:4x クラウド 信貴山の持ち主（K582 段4の頭の六十秒）：退く小勢が手の届く追手（1.8歩）ごとに足を止めて打ち合い、本人がそれを追って
        //   門の外の東 (24,-44)→(24,-53) を三十秒で九歩しか進まず、門の口へ着くまで六十秒（act bot 携帯 描かず 1025 段4 157秒）。
        //   門を破られて退く小勢は振り返らずに門の内へ駆け込む（追えば門を抜けて曲輪の方へ進む。背は討てる）
        g.retreatReach = 0; g.speed = Math.max(g.speed || 0, 3.4);
        // 12/05 11:0x 同じ持ち主：門から三十歩より遠い門の外の東 (57,-59) の小勢は、門まで帰る道が長く、本人が追って門の外を九十秒行き来した
        //   （act bot 1053 段4 249秒）。遠い小勢は門へ帰らず、その場から山の下へ崩れて逃げる（逃げる兵は追わない。印の門へ向かえる）
        const dG = Math.hypot(c.x - GATE.x, c.z - GATE.z);
        if (dG > 30) {
          g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: (c.x - GATE.x) / dG, z: (c.z - GATE.z) / dG };
          for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
          continue;
        }
        for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
        march(rt, g, [[GATE.x, GATE.z + 2]].concat(ROAD.slice(g0, a1 + 1)));
        g.onArrive = (q) => { q.order = 'hold'; q.retreatOnly = false; q.retreatReach = undefined; q.formation = 'yari'; q.facing = Math.PI; };
      }
      // 11/29 クラウド 信貴山の持ち主（K582 一戦の長さ）：門が破れても門の内の東の脇 (7〜15,-60〜-67) に木戸の弓が残り、本人がそれと門の口で
      //   三十〜六十秒斬り合ってから曲輪へ向かった（act bot 0148 城内の段 229→387秒 の初め・259秒「戻」狙 木戸の弓）。
      //   門を破られた弓衆も、退く松永勢と一緒に尾根道を曲輪へ退き、着いたら曲輪の口で構える（曲輪で討てる。門の口には残らない）
      if (!gone(F.arch) && g0 >= 0 && a1 >= 0) {
        const A = F.arch;
        A.fixed = false; A.noAI = false; A.focus = null; A.retreatOnly = true; A.noRout = true; A.fire = false;
        for (const u of A.units) if (u.alive) { u.target = null; u.atk = null; }
        march(rt, A, [[GATE.x, GATE.z - 4]].concat(ROAD.slice(g0 + 1, a1 + 1)));
        A.onArrive = (q) => { q.order = 'hold'; q.retreatOnly = false; q.noRout = false; q.fire = true; q.facing = Math.PI; };
      }
    }
    // 11/21 クラウド 信貴山の持ち主（K582・act 15:30 城内の段 208→551秒）：始めの行軍の列（march_open.js・十四人）が門の外の東 (32,-43) に
    //   hold のまま残り、深手の本人がこの列へ下がって門の外の東を百八十秒行き来した（印は門の内の「戻」）。門が破れたら列も門を抜けて
    //   曲輪へ続く尾根道の初めの角まで進み、そこで槍をそろえて構える（本人が下がる先を門の内に）
    {
      const mg = F.marchG, g0 = ROAD.findIndex((p) => p[1] === GATE.z);
      if (mg && !gone(mg) && g0 >= 0) {
        mg.fixed = false; mg.noAI = false; mg.aggro = 12; mg.seekRange = 16; mg._marchDone = true;
        march(rt, mg, [[GATE.x, GATE.z + 2]].concat(ROAD.slice(g0, Math.min(ROAD.length, g0 + 3))));
        mg.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.facing = Math.PI; };
      }
    }
    // 門を破る組は掛矢を置いて門の内の口を固める（三組が同じ尾根道に重なって止まっていた。二巡 豊臣A 11/9）
    for (const q of F.oda) if (q !== F.ram) march(rt, q, ROAD.slice(ROAD.findIndex((p) => p[1] === GATE.z), ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z) + 1));
    // 12/12 23時 クラウド 信貴山の持ち主（天王寺の関所 ✕ 点38・斬0：曲輪の段の368秒、本人の百m 内の味方が0人。筒井の先手は土橋の段までに
    //   一〜三人に減り、麓の筒井の後詰（布陣の表の塊・44人ずつ）は持ち場で待ったまま。本人一人で三百余りの松永勢に向かう形だった）：
    //   門が破れたら、麓の筒井の後詰の大きい二塊が尾根道を登って門を抜け、下の曲輪の口で松永勢と斬り合う（信長公記：十日の夜に筒井らが攻め上る）。
    //   兵は足さない（今いる表の兵を動かすだけ）。?k1212up=0 で前
    if (K1212UP) {
      const a1 = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
      const ups = rt.army.groups.filter((g) => g.team === 0 && !gone(g) && g._fjR && /^筒井の後詰/.test(g.name || ''))
        .sort((x, y) => y.units.filter((u) => u.alive).length - x.units.filter((u) => u.alive).length).slice(0, 2);
      for (const g of ups) {
        if (a1 < 0) break;
        const c = g.center();
        let i0 = 0, best = Infinity;
        for (let i = 0; i <= a1; i++) { const d = Math.hypot(ROAD[i][0] - c.x, ROAD[i][1] - c.z); if (d < best) { best = d; i0 = i; } }
        // 12/19 K1219UR：麓の持ち場 (66,0)・(66,13) から一番近い道の角 (34,-16) へは高さ七十m の切岸で、二塊は (52,-19)・(64,-7) で
        //   百秒〜三百秒止まり、討たれて二人ずつに減っていた（描かずの見張り _shig_upprobe 0450）。歩ける斜面を二歩の升で探して道へ入る。
        g._sgUp = true; g.stay = false; g.fixed = false; g.noAI = false; g.noRout = true; g.formation = 'column'; g.width = 5; g.speed = Math.max(g.speed || 0, 3);
        // 布陣の持ち場も曲輪の口へ移す（共通の綱 fujin_leash が麓の持ち場へ引き戻さない）
        g._fjR = Object.assign(Object.create(Object.getPrototypeOf(g._fjR)), g._fjR, { x: RIDGE1.x, z: RIDGE1.z + 18, _gu: null });
        for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
        // 12/19 クラウド 信貴山の持ち主（12/19 04:00 の行の【未】①）：登り始めた塊は本人から九十m 余り離れた麓の画面の外にいるため、
        //   布陣の表の片付け（fujin_place.js の上限の空け・本人の 60m より遠く映っていない備を外す）に一人ずつ外され（gone）、
        //   麓 (55〜75,0〜20) に一〜六人が残って百〜三百秒動かず、曲輪の口に着く者が0だった（act bot 携帯 描かず 0534 の見張り：外された45人みな gone）。
        //   登る塊は表の並びから外し、兵を本物のまま残す（高遠の後詰と同じ keepReal・眠らせない）。?k1219up=0 で前
        if (K1219UP) {
          const L = rt.flags._fj, li = L ? L.indexOf(g) : -1; if (li >= 0) L.splice(li, 1);
          g.noSleepFar = true; g._fjGo = true; g._fjWoke = true;
          for (const u of g.units) if (u.alive) u.keepReal = true;
        }
        // 同じ見張り：南の登城道の九十九折れの角は麓の塊から東へ二十五〜四十m の切岸の向こうで、兵が角へ寄れずに止まり、
        //   十二秒で味方の止まりの片付け（allyStuck）に外されていた。麓の東の塊は、明智の備の寺の側の道（ROUTES tera・(70,30)→(84,0)→(66,-18)→門の東）を
        //   登って門を抜け、尾根道へ入る
        const tera = K1219UP && ROUTES.find((r) => r.id === 'tera')?.pts, g0 = ROAD.findIndex((p) => p[1] === GATE.z);
        let j0 = -1, jb = Infinity;
        if (tera && g0 >= 0) for (let j = 0; j < tera.length - 2; j++) { const d = Math.hypot(tera[j][0] - c.x, tera[j][1] - c.z); if (d < jb) { jb = d; j0 = j; } }
        //   （同じ時に別の係が K1219UR＝歩ける斜面の升の道を入れた。合わせた後の act bot 0610 では升の道の一塊が麓 (64,-9) で十五人止まり外されたので、
        //   寺の側の道を先に（0545 は二塊とも曲輪の口へ着いた）、無い時に升の道）
        const foot = !(j0 >= 0 && jb < best) && K1219UR ? sgFootRoute(rt, c, a1) : null;
        if (j0 >= 0 && jb < best) march(rt, g, tera.slice(j0).concat(ROAD.slice(g0, a1 + 1)));
        else if (foot) { g._sgFoot = foot.pts.length; march(rt, g, foot.pts.concat(ROAD.slice(foot.i + 1, a1 + 1))); }
        else march(rt, g, ROAD.slice(i0, a1 + 1));
        g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.width = 8; q.seekRange = 30; q.aggro = 16; };
      }
      if (ups.length) rt.after(6, () => { if (!F.ending && !rt.over && F.step === 3.5) rt.say('組頭', '筒井の後詰が麓から登って来るぞ！　共に曲輪へ懸かれ！', 4); });
    }
    F.ram.assault = null;
    if (!gone(F.ram)) {
      // 門外の道順のまま横へ動かすと、到着後の後列が古い道へ戻って止まる。
      // 開いた門の中央を抜けてから脇へ寄り、守る場所まで道順をつなぐ。
      march(rt, F.ram, [[GATE.x, GATE.z], [GATE.x, GATE.z - 6], [GATE.x - 8, GATE.z - 6]]);
      F.ram.onArrive = (q) => { q.order = 'hold'; q.aggro = 12; q.seekRange = 16; };
    }
    // kaito 10/31：曲輪ごとに一組ずつ待たせない。上と下の曲輪の兵が木戸脇の控えと一つの群れになり、
    //   門を抜けた寄せ手へ尾根道を一斉に駆け下りて打ちかかる（屋敷と本丸の守りは残す）。
    // 付け入りの時は、打って出た兵がもう退いている。曲輪の兵は持ち場で槍をそろえて受ける。
    if (!F.sallyOpen) {
      const g0 = ROAD.findIndex((p) => p[1] === GATE.z);
      const a1 = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z), a2 = ROAD.findIndex((p) => p[0] === RIDGE2.x && p[1] === RIDGE2.z);
      const charge = (q) => { q.order = 'attack'; q.formation = 'yari'; q.width = 9; q.seekRange = 30; q.aggro = 16; };
      for (const [g, from] of [[F.rg2, a2], [F.rg1, a1]]) {
        if (gone(g) || from < 0 || g0 < 0) continue;
        march(rt, g, ROAD.slice(g0, from).reverse());
        g.aggro = 16; g.speed = 3.4; g.onArrive = charge;
        const w = F.withdraw.find((x) => x.g === g);
        if (w) w.sent = true;
      }
      if (!gone(F.sally)) { F.sally.fixed = false; F.sally.dmgMult = 1; charge(F.sally); }
    }
    // 柵の口から八歩も曲輪に含める。後列五人の到着を待たず、敵を退ければ確保できる。
    const entry = (id, c) => (x, z) => F.C.kuruwa[id].test(x, z)
      || Math.hypot(x - c.x, z - c.z - c.r) <= 8;
    // 南口の持ち場と制圧範囲をそろえる。口の外の印で守る本人も数え、
    // 遠くに残った味方を待ち続けない。同じ範囲の敵は守兵として数える。
    const entryShu = (x, z) => (F.C.kuruwa.shu.test(x, z) && z > TOP.z - 1)
      || Math.hypot(x - TOP.x, z - TOP.z - TOP.r) <= 8
      || Math.hypot(x - TOP.x, z - (TOP.z + TOP.r + 4)) < 10;
    F.SZ = makeSiegeZones(rt, {
      zones: [
        { id: 'ridge1', name: '北尾根の曲輪（下）', test: entry('ridge1', RIDGE1), pos: F.C.kuruwa.ridge1.centroid, need: 1, hold: 5 },
        { id: 'ridge2', name: '北尾根の曲輪（上）', test: F.C.kuruwa.ridge2.test, pos: F.C.kuruwa.ridge2.centroid, need: 5, hold: 10 },
        { id: 'yashiki', name: '松永屋敷', test: F.C.kuruwa.yashiki.test, pos: F.C.kuruwa.yashiki.centroid, need: 5, hold: 10 },
        { id: 'shu', name: '本丸', test: entryShu, pos: { x: TOP.x, z: TOP.z + 8 }, need: 2, hold: 8 },
      ],
      links: [['ridge1', 'ridge2'], ['ridge1', 'yashiki'], ['ridge2', 'shu'], ['yashiki', 'shu']],
      friendTeam: 0, enemyTeam: 1,
      noReinforce: () => true,
      // 退く兵・負傷兵・本丸の館内の父子で曲輪の確保を止めない。
      // 11/6 fixc2137：物見櫓の上（床の高さ九歩）の侍二人で下の曲輪が敵のままになり、曲輪の兵を討っても取れずに「別の先手」で済んでいた。地面に立つ兵だけ数える。
      unitFilter: (u) => !u.fleeing && !u.woundOut && !u.gone && !u.noTarget && Math.abs(u.pos.y - rt.world.heightAt(u.pos.x, u.pos.z)) < 3 &&
        // 終幕だけ残敵から外しても、先に必要な本丸の確保が止まる。味方の人数は従来どおり数える。
        // 12/10 クラウドわ（おかしい所 649・650）：本人について塀の裏へ据わる共通の撃ち手（wall_volley.js K826・12人・据え直し三度）が
        //   下の曲輪の縄の内に立ち、敵12のまま曲輪が取れず④が八分進まなかった（act bot 携帯 541〜923秒 敵12）。塀の撃ち手は曲輪の守りに数えない。?k649=0 で前
        (u.team === rt.player.u.team || (!u.group?.k26 && !(u.group?.k826 && !K649_OFF) && !honmaruBlockedDefender(rt, u) &&
          (F.step !== 4 || !(u.group?.isReserve || u.group?._rsv || u.group?._far) ||
            Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 14))),
      onFall: (id) => this.onZoneFall(rt, id),
    });
    // 11/19 クラウド 信貴山の持ち主（一時間）：土橋で打って出を迎えた本人が門の外の東 (29,-45) にいると、門の内から始まる道順へ戻る口が見えず、
    //   印が本人の足元 (28,-45) を指したまま二分止まった（act bot 03:5x 280〜400秒）。門の外にいる時は、門の前の一点から道順を始める
    const gi = ROAD.findIndex((p) => p[1] === GATE.z), outside = rt.player.u.pos.z > GATE.z + 2;
    this.castleGuide(rt, ROAD.slice(outside ? gi - 1 : gi, ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z) + 1), 'rg1', '敵のいる下の曲輪');
    F.lowerPrevEnemies = Infinity; F.lowerStallAt = rt.t; F.lowerGuideI = F.castleGuideI || 0;
    F.lowerDefenders = [F.rg1, F.sally];
    if (!rt.G.lord) F.paceKaeshi = installKaeshi(rt, { dress, MATSU, TSUTSUI, RIDGE1, RIDGE2, GATE, ROAD, march, next: () => { if (F.honmaruWanted) this.honmaru(rt); } });   // 城内の火・逆寄せ・筒井の後続

  },
  onZoneFall(rt, id, doorstep = false) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || (!doorstep && F.SZ.byId[id].owner !== ZONE_STATE.FRIEND)) return;
    if (id === 'ridge1') {
      if (F.lowerTaken) return;
      // 別の先手だけで制圧しても、本人が曲輪の口へ着くまで④を済ませない。
      const p = rt.player.u.pos;
      if (rt.player.u.naka || (!doorstep && !F.SZ.byId.ridge1.test(p.x, p.z)) ||
          Math.abs(p.y - rt.world.heightAt(p.x, p.z)) > 2.5) return;
      F.lowerTaken = true; F.stepT = rt.t;
      // 11/18 クラウド 一時間の持ち主：口で取った本人を、曲輪の真ん中へ入って出直させない（本丸の段で案内が (-33,-192) を指したまま、
      //   口の南で百三十秒斬り合い続けた。act bot 08:36）。曲輪の中に立って取った時だけ、真ん中を通る道のまま
      if (!F.C.kuruwa.ridge1.test(p.x, p.z)) F.lowerBypass = true;
      rt.award((t) => t.side.push('北尾根の下の曲輪を取った'), '下の曲輪を取った');
      rt.unmark('rg1'); F.innerDone = true; F.innerRoute = 'ridge2';
      rt.say('組頭', '曲輪は取った！　西の尾根道から本丸の南口へ進め！', 4.5);
      this.honmaru(rt);
    } else if ((id === 'ridge2' || id === 'yashiki') && F.lowerTaken) {
      rt.award((t) => t.side.push(id === 'ridge2' ? '正面の曲輪を抜けた' : '松永屋敷から回り込んだ'), id === 'ridge2' ? '正面の曲輪を抜けた' : '松永屋敷から回り込んだ');
    }
  },

  // ④ 本丸の館の前
  honmaru(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    if (!rt.G.lord && F.paceKaeshi && !F.kaeshiDone) { F.honmaruWanted = true; return; }   // 逆寄せの段（shigisan/kaeshi.js）が済むまで待つ
    F.step = 4; F.stepT = rt.t;
    if (!rt.G.lord) F.paceKousan = installKousan(rt, { dress, MATSU, TOP });
    // 炎上後の持ち場への下知は、本人が南口を制圧して守ってから出す。
    // 道中で切り替えると、門前から切岸越しに南口の外へ直進して止まる。
    rt.setPhase('honmaru'); rt.objProgress('main', '');
    // 11/28 23:3x クラウド 信貴山の持ち主（K582 一戦4〜7分）：下の曲輪を取った後も、曲輪の北 (-34〜-19,-184〜-192) で本人が残りの小勢と四十〜六十秒斬り合い、
    //   南口へ戻る間が百二十秒（act bot 携帯 2324：403秒 段5→523秒 南口）。曲輪を取った時に、本人の三十五歩内の名の無い敵は曲輪の北へ退く
    { const me = rt.player.u;
      for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== me.team && !u.name && !u.isStruct && !u.perch && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 35) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; u.moraleFleeDir = { x: 0, z: -1 }; } }
    rt.unmark('gate'); rt.unmark('sally');
    siegeSignal(rt, 'susume');
    rt.banner('本丸へ', '木戸の内で、松永の衆が槍をそろえる');
    rt.obj('main', '西の尾根道から本丸の南口へ攻め入る', 'main');
    // 11/5：筒井の先手が押し返された後、三の丸あたりから火の手が上がって城の守りが乱れた（多聞院日記の猛火・和州諸将軍伝の内通）。字でなく火で見せる。
    rt.after(25, () => { if (!F.ending && !F.endPending && !rt.over) this.betrayal(rt); });
    rt.say('組頭', '西の尾根道から本丸の南口へ！　敵を退け、先手と入口を守れ！', 4);
    rt.marker('l1', centerOf(F.last[0]), '本丸の守り', { red: true, group: F.last[0] });
    rt.unmark('rg2'); rt.unmark('yashiki'); rt.unmark('branch'); rt.uninteract('yashikiRoute');
    const a = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
    // 本丸への下知で上の曲輪の中心へ往復させない。屋敷からの帰路にもある西の帯道を使う。
    // 別の先手へ任せた下の曲輪にも入り直さず、南の口から同じ帯道へ進む。
    const west = ROAD.findIndex((p) => p[0] === -60 && p[1] === -166);
    const route = F.innerRoute === 'yashiki' ? ROUTES.find((q) => q.id === 'yashiki').pts.slice(6).concat([[0, TOP.z + 8]])
      // 11/19 クラウド 信貴山の持ち主（一時間）：登って来た帯道 (-36,-132)→(-36,-94) を戻すと、(-35,-149) の印で先が見通せず三回とも1080秒の時間切れ（act bot 04:43〜04:50）。西の大回りのまま
      : ROAD.slice(F.lowerBypass ? a + 1 : a, a + 2).concat(ROAD.slice(west));
    const approachEnd = F.lowerBypass ? ROAD[a] : route[0];
    for (const q of F.oda) {
      // 掛矢の組は門内の口を守る。先手と同じ狭い帯道へ呼び戻さない。
      if (q === F.ram) continue;
      // 後続は曲輪の南口、先手は中心が終点。終点が違っても未通過の角を保つ。
      // 南口までの道を捨てると、木戸から切岸へ直進して止まる。
      const end = q.path?.[q.path.length - 1];
      const approach = q.order === 'path' && end
        ? q.path.slice(q.pathIdx, end[0] === approachEnd[0] && end[1] === approachEnd[1] ? -1 : undefined) : [];
      march(rt, q, approach.concat(route));
    }
    // 後詰め：筒井の新手が門を抜けて続く（先手が尽きて負け続けた。bot 10/30）。
    {
      const gate = ROAD.findIndex((p) => p[0] === GATE.x && p[1] === GATE.z);
      const mouth = ROAD[gate - 1];
      // 11/17 K358（iMac n-kwatch の検品・455秒）：後詰めは門の外から出て本人に追い越され、本丸へ向かう本人の画面には誰もいなかった。
      //   本人より一つ先の角に出し、南口へ先に立って進ませる（人数・道は同じ）。
      // 11/18 クラウド 一時間の持ち主：下の曲輪の口 (-33,-184) に出すと、後列が曲輪の西の柵の外 (-50,-186) に並び、柵に阻まれて九人が重なった
      //   （act bot 11/18 02:53 366秒 honmaru）。西の帯道の角 (-60,-166) に出し、後列は本来の道（(0,-171) からの帯道）に沿わせる
      const aheadI = F.innerRoute !== 'yashiki' && route.length > 3 ? 2 : Math.min(1, route.length - 1);
      const ahead = route[aheadI] || mouth;
      const rg = allyGroup(rt, { name: '筒井の後詰め', anchor: { x: ahead[0], z: ahead[1] }, facing: Math.PI, width: 5, aggro: 10, noRout: true, formation: 'column' },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }, { type: 'bow', n: 3 }], TSUTSUI));
      rg.noRout = true; rg.formation = 'column'; rg.width = 5; rg.defMult = 2.6; rg.dmgMult = 1;
      // 門外の後詰めにも、木戸から下の曲輪までの折り返しを渡す。
      // 先手用の道だけでは、最初の曲輪へ切岸を直進して詰まる。
      const slotPos = rg.slotPos;
      march(rt, rg, route.slice(Math.min(aheadI + 1, route.length - 1)));
      // 12/24 00時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2355 の457秒★★「筒井の後詰め」5人が西の帯道 (-86,-89) で path・行き先無のまま三組重なる＝
      //   道を歩き終えても号令が path のまま残り、持ち場が一点に寄っていた）：道の終わりに着いたら横に広げて構える（?k1224tz=0 で前）
      if (!/[?&]k1224tz=0(&|$)/.test(globalThis.location?.search || '')) rg.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.width = 7; q.aggro = 14; };
      // 出発時から後列を九十九折りに沿わせる。門前の直線へ延ばすと切岸に残る。
      // 歩く途中の回り道補正ではなく、元の持ち場で初期配置する。
      for (const u of rg.units) { const q = slotPos.call(rg, u.slot, rg.initial); u.pos.set(q.x, rt.world.heightAt(q.x, q.z), q.z); u.mesh.position.copy(u.pos); }
      F.oda.push(rg);
      rt.say('組頭', '筒井の後詰めが木戸へ登って来るぞ！　先手は本丸へ！', 4);
    }
    // 12/05 クラウド 信貴山の持ち主（AT10・act bot 0525 の★『斬り合う相手が少ない』12分で討11）：下の曲輪から本丸の南口へ戻る西の帯道 (-60,-166)→(-60,-132) は
    //   敵も味方もいない二百歩の歩きだった。帯道の中ほどに、本丸から下りて来た松永の槍衆（十人）が道を塞ぐ。後詰めと本人がここで斬り合ってから南口へ（道・印は同じ）
    // 口への帯道で取った時（lowerFar）は本人が西の帯を通らない。置くと槍衆が口の味方へ寄って一点に重なった（act bot 携帯 1344-2 436秒 (-48,-185) ★★）
    if (F.innerRoute !== 'yashiki' && !F.beltGuard && !F.lowerFar) {
      const at = { x: -60, z: -146 };
      F.beltGuard = enemyGroup(rt, { faction: 'matsunaga', name: '帯道の松永の槍衆', anchor: at, facing: Math.PI, formation: 'yari', order: 'hold', aggro: 18, seekRange: 24, width: 5, morale: 70, fleeDir: { x: 1, z: 0.3 }, dmgMult: 0.6 },
        dress([{ type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 8 }], MATSU));
      rt.after(6, () => { if (!F.ending && !rt.over && F.beltGuard.units.some(siegeFighter)) rt.say('組頭', '西の帯道に松永の槍衆じゃ！　突き崩して南口へ抜けよ！', 3.5); });
    }
    // 本人も通過前の角を保つが、任せた曲輪の中心へ向かう最後の区間だけは外す。
    let previous = F.castleRoute || [];
    const from = F.castleGuideI || 1;
    if (F.lowerBypass) {
      const mouth = previous.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z + RIDGE1.r);
      if (mouth >= 0) previous = previous.slice(0, mouth + 1);
    }
    // 口への帯道で取った時は、口へ登らせず、今いる帯道から西の帯 (-30,-132) を経て南口へ
    const meP = rt.player.u.pos;
    if (F.lowerFar && F.innerRoute !== 'yashiki') previous = [];
    this.castleGuide(rt, F.lowerFar && F.innerRoute !== 'yashiki'
      ? [[meP.x, meP.z], [-48, -132]].concat(ROAD.slice(ROAD.findIndex((p) => p[0] === -30 && p[1] === -132)))
      : previous.concat(route), 'honmaru', '本丸の南口');
    // 六歩に分け直すと丸め誤差で古い区間が再分割される。同じ番号でなく、同じ角を引き継ぐ。
    const oldPoint = previous[Math.min(from, previous.length - 1)];
    if (oldPoint) {
      const index = F.castleRoute.findIndex((p) => Math.hypot(p[0] - oldPoint[0], p[1] - oldPoint[1]) < 0.01);
      F.castleGuideI = index > 0 ? index : Math.min(from, F.castleRoute.length - 1);
    }
    F.castleGuidePoint.x = F.castleRoute[F.castleGuideI][0];
    F.castleGuidePoint.z = F.castleRoute[F.castleGuideI][1];
    rt.after(6, () => { if (!F.ending && !rt.over && rt.player.u.alive) this.betrayal(rt); });
  },

  // 遠い目的地へ直進させず、味方と同じ道の次の角を示す。入れ物は段の始めに一度だけ作る。
  castleGuide(rt, route, id, label) {
    const F = rt.flags;
    // 登城道への帰り指示を、門を抜けた後の下知へ持ち越さない。
    F.climbReturning = false;
    // 長い直線も六歩ずつ示す。遠い角だけを指して、途中の坂や柵を横切らせない。
    const points = [route[0]];
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (distance < 0.01) continue; // 前の道の終点と、次の道の始点の重複を除く。
      const n = Math.max(1, Math.ceil(distance / 6));
      for (let k = 1; k <= n; k++) points.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    route = points;
    F.castleRoute = route; F.castleGuideI = 1; F.castleGuideReturning = false; F.castleGuideArrived = false;
    F.castleGuidePoint = { x: route[1][0], z: route[1][1] };
    F.castleGuideProbe = { x: 0, z: 0 };
    F.castleExit = { room: null, through: false, guide: null };
    F.castleGuideLeaving = false; F.castleGuideBlocked = false;
    // 外壁と櫓の脚組みを回る角は、この段の始めに一度だけ用意する。
    const obstacles = [...BUILDINGS, { ...TOWER, w: 5, d: 5 },
      { x: RIDGE1.x - 7, z: RIDGE1.z - 4, w: 5, d: 5 },
      { x: RIDGE4.x - 5, z: RIDGE4.z + 1.5, w: 5, d: 5 },
      { x: YASHIKI.x - 6, z: YASHIKI.z + 7, w: 5, d: 5 }];
    const corners = obstacles.map((o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
      const x = o.x + sx * (o.w / 2 + 1.2), z = o.z + sz * (o.d / 2 + 1.2);
      return { x, y: rt.world.heightAt(x, z), z, near: false, from: false, to: false };
    }));
    // 押されて柵の外へ出た時も、実際の端から口へ戻す。建物の角だけでは
    // 長い板塀の脇に戻り口が見つからない。道に近い区画の角を支度時だけ足す。
    for (const s of rt.army.units) {
      if (!s.alive || !s.isStruct || !s.seg) continue;
      const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len < 0.1 || !route.some(([x, z]) => Math.min(Math.hypot(x - ax, z - az), Math.hypot(x - bx, z - bz)) < 12)) continue;
      const tx = dx / len * 1.2, tz = dz / len * 1.2, nx = -tz, nz = tx;
      corners.push([[ax - tx + nx, az - tz + nz], [bx + tx + nx, bz + tz + nz],
        [bx + tx - nx, bz + tz - nz], [ax - tx - nx, az - tz - nz]].map(([x, z]) =>
        ({ x, y: rt.world.heightAt(x, z), z, near: false, from: false, to: false })));
    }
    F.castleGuideBend = { goal: { x: 0, y: 0, z: 0 }, probe: { x: 0, y: 0, z: 0 }, point: { x: 0, y: 0, z: 0 },
      turn: { x: 0, y: 0, z: 0 }, corners, twoTurns: false, active: false, next: 0 };
    F.castleGuideDetouring = false;
    rt.marker(id, () => F.castleGuideBlocked || this.castleFightNeeded(rt) ? null : F.castleGuidePoint, () => F.castleGuideLeaving ? rt.player.u.nakaLevel > 0 ? '下り階段へ' : '戸口から外へ' : F.castleGuideDetouring ? '建物や柵の回り道' : F.castleGuideReturning ? '道へ戻る' : F.castleGuideI === route.length - 1 ? label : id === 'honmaru' ? '本丸へ続く尾根道' : '曲輪へ続く尾根道', { guideAlways: true, guideNear: 2 });
  },

  // 内通の伝承を遊びの段として残す。久秀による天主の放火とは分ける。
  betrayal(rt) {
    const F = rt.flags;
    if (F.betrayed) return;
    F.betrayed = true; F.betrayalAt = rt.t;
    const g = F.mori;
    g.team = 0; g.noAI = false; g.aggro = 18; g.seekRange = 24; g.order = 'hold'; g.facing = Math.PI;
    for (const u of g.units) { u.team = 0; u.noTarget = false; u.invuln = false; u.target = null; u.aiT = 0; u.playerOpeningBlocked = false; }
    // 古い敵の狙いを消す。味方になった鉄砲組へ味方が撃ち続けない。
    for (const u of rt.army.units) if (u.target?.team === u.team) { u.target = null; u.aiT = 0; }
    // 三の丸あたりの火の手（鉄砲組の脇。持ち場の兵には重ねない）
    F.sannomaruFire = rt.world.addFire(TOP.x - 15, TOP.z + 7, { size: 2.4, h: 2.6, blackSmoke: true });
    rt.banner('三の丸から火の手', '城の内側が騒がしい');
    rt.say('使番', '城内の鉄砲組が寝返ったとの噂じゃ！', 5);
  },

  botStat() { return SG_TS.bs.length ? `門と曲輪の段 ${SG_TS.bs.join(' ')}` : ''; },

  win(rt, otherFront = false) {
    const F = rt.flags;
    if (F.ending || F.endPending) return;
    // 降伏の勧めと本丸の打って出（shigisan/kousan.js）が済むまで落城にしない（まだ本丸の段に入っていなければ入れる）
    if (!rt.G.lord && (F.paceKaeshi || F.paceKousan) && !(F.kousanDone && F.enjouDone)) { if (F.kaeshiDone && F.step < 4) this.honmaru(rt); return; }
    // 本丸の制圧から直接呼ばれる時も、南口を二十秒守る条件を省略しない。
    // 11/28 クラウド 信貴山の持ち主：続きの段（K674）は南口を固めた後に始まるので、段が尽きた後は南口へ戻らせない
    //   （act bot 05:26：続きの段が924秒に尽きた後、本人が土橋・麓の寺の方から南口へ歩き戻るまで287秒なにも起きず1211秒で締め）
    const more = F.k652m === 'done';
    if (!more && (!honmaruPostReached(rt) || !F.reachedShu)) return;
    // 諸口の決着が先でも、内通の段を父子の最期の知らせより前に見せる。
    if (!F.betrayed || rt.t - F.betrayalAt < 8) {
      this.betrayal(rt); F.endPending = true;
      rt.after(Math.max(0.5, 8 - (rt.t - F.betrayalAt)), () => {
        F.endPending = false;
        // 待つ間に本丸を押し返された時は、本人の城取りをまだ認めない。
        const zone = F.SZ?.byId.shu;
        const held = more || (honmaruPostReached(rt) && (otherFront || zone.test(rt.player.u.pos.x, rt.player.u.pos.z)));
        if (held && !F.ending && !rt.over && rt.player.u.alive) this.win(rt, otherFront);
      });
      return;
    }
    if (K0101SJ && jikanBefore(rt, () => { if (!F.ending) this.win(rt, otherFront); })) return;
    F.ending = true;
    // 続きの段の残りの組（屋敷の家来など）は落城で手を止める（act bot 05:38：締めの間も本人へ寄せ、屋敷の塀に押し戻されて6m を百十四回行き来した）
    if (more) for (const g of new Set([...(F._k652g || []), ...(F.dp?.cur?.groups || [])])) if (g.count && !g.routed) { g.focus = null; g.order = 'hold'; g.fire = false; g.noEngage = true; }
    rt.setPhase('end'); rt.objProgress('main', '');
    // 南口の印は優先度が高く、残すと終幕の天主より先に案内される。
    for (const id of ['tsu', 'amb', 'branch', 'climb', 'gate', 'gather', 'rg1', 'rg2', 'yashiki', 'honmaru', 'l1', 'l2', 'tower', 'enjou']) rt.unmark(id);
    rt.uninteract('yashikiRoute'); rt.uninteract('tower'); rt.uninteract('ramgate'); rt.unzone('tower');
    // 落城を見聞きできる本丸の兵だけに伝える。離れた曲輪の守りは残す。
    for (const q of F.last || []) if (!gone(q) && Math.hypot(q.center().x - TOP.x, q.center().z - TOP.z) < TOP.r + 12) { q.noRout = false; q.morale = Math.min(q.morale, 15); }
    // 目標の済は締める時に付ける（済を付けると共通の締めが二秒半で先に走り、天主の火を見せる前に勝ちの札が出た）
    if (otherFront && F.reachedShu) {
      F.settleWin = true;
      rt.say('組頭', '味方と本丸へ入ったぞ！　南口を守れ！', 5);
      rt.award((t) => { t.main = true; t.special = { label: '信貴山城の本丸の南口まで攻め上った', pts: 15 }; }, '信貴山城を攻め落とした');
    } else if (otherFront) {
      rt.objFail('main'); rt.tracker.main = false;
      rt.say('組頭', '諸口の味方が本丸へ入った！　こちらは持ち場を守れ！', 5);
    } else {
      F.settleWin = true;
      rt.award((t) => { t.main = true; t.special = { label: '信貴山城の本丸の館の前まで攻め入った', pts: 20 }; }, '信貴山城を攻め落とした');
    }
    sfx('horagai', 0.8);
    rt.banner('久秀、天主に火をかける', '');   // 11/5：出典の断りは画面に出さない（五1）。history に書く
    const W = rt.world;
    // 館の南壁から火を出す。軒の外の空中へ置かず、根元は壁の足元に残す。
    F.castleFire = W.addFire(KEEP_AT.x, KEEP_AT.z + ATTACK_PLAN.lordSeat.d / 2 - 0.2,
      { size: 2, h: 0.45, blackSmoke: true });
    F.castleFireAt = rt.t;
    // 城内の自害は戦後の語りで知らせ、足軽による討取りにしない。
    // 天主の火（信長公記：久秀が自ら火をかけて焼死）。平蜘蛛・爆死の伝えは絵にしない。
    rt.marker('keep', { x: KEEP_AT.x, z: KEEP_AT.z }, '天主の上の階', { h: KEEP_AT.viewH });
    // kaito 11/1 の紙：平蜘蛛と爆死は後の脚色が強い。史実の演出にせず、天主の火と自害だけを見せる。
    rt.after(1.2, () => rt.say('松永久秀', '降伏はせぬ。わしはこの城で果てる', 4.5));
    rt.after(3.4, () => {
      // 最期の言葉の後、姿を消さず室内で倒す。田野と同じ自害の処理で、
      // 通常の討取りの知らせや手柄を発生させず、室内の床を保つ。
      for (const u of [F.ehon.lord, F.hisamichi]) {
        u.alive = false; u.hp = 0; u.noTarget = true; u.deadT = 0;
        u.atk = null; u.swing = null; u.target = null;
        u.death = { kind: 'side', side: 1, t: 0, pace: 1, floor: true, fwd: false };
        if (u.human) u.human.still = false;
      }
      // 11/6 fixc2137：火が館の内（床から一歩余り）にあり、壁と屋根に隠れて本丸の南口から一度も見えなかった（描いて遊んだ写真）。屋根を抜けて炎と黒煙が立つ高さに。
      F.endRoofFire = W.addFire(KEEP_AT.x, KEEP_AT.z, { size: 4.5, h: KEEP_AT.fireH, blackSmoke: true });
      rt.banner('久秀の最期', '天主は燃え落ち、久秀は城内で自害した');
    });
    rt.after(5.2, () => rt.say('筒井順慶', '久秀め、自ら火をかけたか……。大和は筒井が預かる', 5));
    rt.after(6.4, () => rt.say('', '――大和の山城は落ちた。だが、大坂では本願寺との戦が続く', 4.5));
    // 旅の紙 5:10「天主が夜空を焼き、味方が鬨の声」（imac-own3 11/15）：燃える天主を見上げる間に、麓から勝鬨を一度だけ。
    rt.after(9.5, () => { if (!rt.ended) sfx('kachidoki', 0.6); });
    // 固有の終幕を保つ。共通の追撃へ移ると、父子の最期を伝える台詞が消える。
    rt.after(0.5, function growFire() {
      shigisan.withdrawTick(rt);
      if (!rt.ended && rt.t - F.castleFireAt < 28) rt.after(0.5, growFire);
    });
    // 11/6 fixc2137：締めると戦の時計が止まり（勝ちの札は四秒半で閉じる）、上の天主の火・久秀の最期・順慶の言葉が一つも出ずに終わっていた（描いて遊んだ写真・九7・四6）。
    //   天主に火が回り、順慶の言葉と語りが出てから締める。
    // 11/6 fixc0814（描いて遊んだ終わり・二度）：カメラは勝手に回らない（kaito 11/2 V）ので、西から口へ来た本人は
    //   東を向いたまま、北の天主の火を一度も見ずに勝ちの札になっていた（四6・二4）。▼「天主の上の階」を残し、本人が天主の方を向いて
    //   二秒見るまで締めを待つ。時間だけでは、火を見たことにしない。
    F.keepSeen = 0;
    // 左右が合っていても、空や足元を見ている間は火を見たことにしない。
    const keepView = new THREE.Vector3(), keepFire = new THREE.Vector3();
    const settle = () => {
      if (rt.over) return;
      const pl = rt.player, P = pl?.u?.pos;
      // 終幕の待ち時間中に倒れた本人へ、南口を守り切った印を付けない。
      if (!P || !pl.u.alive || pl.u.hp <= 0) return;
      {
        rt.camera.updateMatrixWorld();
        // 屋根の上の一点だけでは、横長の画面の縁や軒に隠れて終幕が終わらない。
        // 実際に燃えている天主の屋根と南壁の炎のどちらかを見届ける。
        let visible = false;
        for (let n = 0; n < 2; n++) {
          const fire = n === 0 ? F.endRoofFire : F.castleFire;
          if (!fire) continue;
          keepFire.set(fire.x, fire.base + fire.size * .5, fire.z);
          keepView.copy(keepFire).project(rt.camera);
          const eye = rt.camera.position;
          let fireVisible = Math.abs(keepView.x) < 0.95 && Math.abs(keepView.y) < 0.95 && keepView.z > -1 && keepView.z < 1 &&
            !cameraWallBlocked(rt, eye, keepFire, eye.y, keepFire.y);
          // 画面内でも塀や切岸の裏なら、天主の火を見たことにしない。
          // 炎自身の煙で待ち続けないよう、遮る建物と地面だけを調べる。
          const steps = Math.max(2, Math.min(24, Math.ceil(Math.hypot(keepFire.x - eye.x, keepFire.z - eye.z) / 3)));
          for (let i = 1; fireVisible && i < steps; i++) {
            const t = i / steps;
            if (W.heightAt(eye.x + (keepFire.x - eye.x) * t, eye.z + (keepFire.z - eye.z) * t) >
                eye.y + (keepFire.y - eye.y) * t - 0.3) fireVisible = false;
          }
          if (fireVisible) { visible = true; break; }
        }
        // 揺らぎや一瞬の遮りで、既に見た時間を毎回消さない。
        if (visible) F.keepSeen += 0.5;
        // 11/28 クラウド 信貴山の持ち主：続きの段（K674）の後は本人が土橋・麓の方にいて、天主の火が尾根に隠れ、締めが百三十秒以上
        //   待ったまま「南口の外で口を固めよ」の札が変わらなかった（act bot 07:27 921秒の勝ちから end のまま 1460・1596秒）。続きの段の後は十五秒で締める
        F.settleT0 ??= rt.t;
        if (F.keepSeen < 2 && !(more && rt.t - F.settleT0 > 15)) { rt.after(0.5, settle); return; }
      }
      rt.unmark('keep');
      if (F.settleWin) { rt.objDone('main'); rt.tracker.main = true; }
      rt.finish({ scriptedEnd: true, failureReason: otherFront && !F.reachedShu
        ? '本丸の持ち場を取る前に、別の攻め口の味方が城を落とした。' : undefined }, 15);
    };
    // 六・四秒後に始まる四・五秒の語りを、勝利の札で遮らない。
    rt.after(11.4, settle);
  },

  update(rt, dt) {
    // 12/12 09:5x クラウド 信貴山の持ち主（act bot 携帯 0940-2 の30秒★★、08:1x の一度だけの散らし K1212AK の後も「明智の後詰 二」10人が (97,30) で重なる）：
    //   描かずの見張りで、布陣の表の麓の東の野の塊「明智の後詰 一・二」の持ち場 (113,28)・(101,28) が歩けない斜面（x94 より東）の上にあり、
    //   兵が歩ける縁の一点 (104,29) へ寄せられて十人が〇・七m の内に重なっていた（散らしても持ち場へ戻る）。
    //   始めの一度だけ、持ち場が歩けない味方の布陣の塊を、兵の並びがそっくり歩ける一番近い所（ほかの塊から九m 離す）へ持ち場ごと移す。?k1212fj=0 で前
    // 12/12 21時 クラウド 信貴山の持ち主（act bot 携帯 2052-3 の35秒★★「明智の後詰 二」10人が (98,31) で十二組重なる）：その塊は30秒に生まれ、
    //   0.3秒の一度きりの見回りでは兵がおらず素通りしていた（持ち場 (97.8,27.2) は歩けないまま）。兵のいる塊を一つずつ、生まれた後の初めの一コマで一度だけ見る。?k1212fj2=0 で前
    if (K1212SN && rt.phase === 'honmaru') sgNavStep(rt, 2);
    if (K0102ES) sgEscort4(rt);
    if (K1212FJ && rt.t > 0.3 && (K1212FJ2 ? !((rt.flags._k1212fjT || 0) > rt.t) : !rt.flags._k1212fj)) {
      const F = rt.flags; F._k1212fj = true; F._k1212fjT = rt.t + 0.5;
      const W = rt.world, ok = (x, z) => W.walkable?.(x, z) !== false;
      const fj = rt.army.groups.filter((g) => g.team === 0 && g._fjR && g.anchor && !g.routed && g.count && !g._k1212fjSeen);
      for (const g of fj) {
        const al = g.units.filter((u) => u.alive && !u.gone);
        if (al.length) g._k1212fjSeen = true;
        if (!al.length || ok(g.anchor.x, g.anchor.z) && al.every((u) => ok(u.pos.x, u.pos.z))) continue;
        // 並びの形は持ち場からの兵の置き場の差（重なった兵は横一・二m・縦一m の二列に並べ直す）
        const off = al.map((u, i) => ({ x: ((i % 5) - 2) * 1.2, z: (i / 5 | 0) * 1.0 }));
        let best = null;
        for (let r = 2; r <= 30 && !best; r += 2) for (let k = 0; k < 16 && !best; k++) {
          const a = k * Math.PI / 8, x = g.anchor.x + Math.cos(a) * r, z = g.anchor.z + Math.sin(a) * r;
          if (!off.every((o) => ok(x + o.x, z + o.z) && ok(x + o.x * 1.6, z + o.z + 1))) continue;
          if (rt.army.groups.some((h) => h !== g && h.team === 0 && h.anchor && h.count && Math.hypot(h.anchor.x - x, h.anchor.z - z) < 9)) continue;
          best = { x, z };
        }
        if (!best) continue;
        g.anchor.x = best.x; g.anchor.z = best.z;
        g._fjR = { ...g._fjR, x: best.x, z: best.z };
      // 武将に付けた塊（fujin_place K466）は武将の横の持ち場（歩けない斜面）へ駆け戻って重なった（act bot 携帯 1007 の60秒「明智の後詰 一」move のまま十四組）→移した塊は付いて戻らない
      g._k466Wt = Infinity;
        al.forEach((u, i) => {
          const x = best.x + off[i].x, z = best.z + off[i].z;
          u.pos.set(x, W.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; u._farWant = null; u._farEsc = null; u.warpedOnce = true;   // 戦の前の札の間の置き直し（飛びと数えない）
        });
      }
    }
    // 11/30 stall_kick 係 Mac（K659）：携帯だけ、本物の兵が 250 を越える間は本人とカメラから遠く待つ名の無い兵から外す（三木・森部と同じ共通の手・パソコンは動かない）
    tedoMemCap(rt, dt, 250);
    sgGlideTick(rt, dt);   // K667：止まりの救いの運び
    // 12/24 06:30 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず 0453 の206秒 ★ HUD の札の重なり：行き先の札 .gs-tag と小さな地図 #jk-map・874×402 で三回）：
    //   真田丸・山中城と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・半秒に一度・?k1224gs=0 で前）
    if (typeof document !== 'undefined' && (rt.flags._k1224gsT = (rt.flags._k1224gsT || 0) - dt) <= 0) {
      rt.flags._k1224gsT = 0.5;
      if (!(rt.flags._k1224gsOff ??= /[?&]k1224gs=0/.test(globalThis.location?.search || ''))) {
        const tag = document.querySelector('#goal-sign .gs-tag'), map = document.getElementById('jk-map');
        if (tag) {
          let hit = false;
          if (map && map.offsetParent !== null) {
            tag.style.visibility = '';
            const a = tag.getBoundingClientRect(), m = map.getBoundingClientRect();
            hit = a.width > 0 && m.width > 0 && a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top;
          }
          tag.style.visibility = hit ? 'hidden' : '';
        }
      }
    }
    { const F = rt.flags; F.paceFumoto?.update(dt); F.paceOtoshi?.update(dt); F.paceKaeshi?.update(dt); F.paceKousan?.update(dt); F.paceEnjou?.update(dt); }   // 15分の段（prototype/src/shigisan/*.js）
    // 門を打つ間は打ち手を守る段。本人狙いは門が破れてからの群れの寄せで使う。
    if (rt.flags.step >= 3.5) huntPlayer(rt, dt);
    k26Waves(rt);
    playerCliffFree(rt);
    stuckFleeGone(rt);
    gateRoofSight(rt);
    // 11/16 クラウドす：狙えない兵（寝返る前の森好久の鉄砲組・無敵）へ向けた狙いは外す。待つ備を出す時の狙いは一番近い敵を選び、
    //   本丸の鉄砲組 (-10,-106) を狙った味方の新手6人が足元で一点に重なり二十秒止まった（act bot 11/16 08:47・interior 336秒）
    if (!(rt.flags._ntT > rt.t)) { rt.flags._ntT = rt.t + 1; for (const g of rt.army.groups) if (g.focus && (g.focus.noTarget || g.focus.invuln) && !g.focus.isPlayer) g.focus = null; }
    allyGroundFix(rt);
    allyPace(rt);
    if (K1756SG) sgRoadTick(rt, march);
    gateVolley(rt, dt);
    tabaTick(rt, dt);
    if (rt.flags.rocks && !rt.over) rt.flags.rocks.tick(dt);
    // 11/6 fixc1429（critic60「灰紫の色の無い人形」「空に兵が浮く」・九5・十5）：持ち場の三十五歩先から置いていた描いただけの乱戦（addClash）をやめた。
    //   軽い兵は近くでは人形に見え、山の斜面の上で空に浮いた。合戦の広さは麓の包囲の備え（遠く）と、本物の兵で見せる。
    const F = rt.flags;
    // 崩れた隊の印は消す（古い印が「あちらじゃ」の行き先にならないように）
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    KIT.backTick(rt);
    // 最初の一人を見失っても、他の守兵がいつまでも本人を見逃さない。
    if (F.step >= 1 && rt.t - F.assaultT >= 25) F.firstFightDone = true;
    // 最初は見える徒歩の敵一人だけが本人へ打ちかかる。味方との戦いは続く。
    if (F.step >= 1 && rt.t >= 12 && !F.firstFoe && !F.firstFightDone) {
      let nearest = 12;
      for (const u of F.amb.units) if (u.alive && !u.fleeing && !u.woundOut && sightUnit(rt, u) && !rt.army.wallBetween(u.pos, -1, rt.player.u.pos)) {
        const d = Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z);
        if (d < nearest) { nearest = d; F.firstFoe = u; }
      }
      if (F.firstFoe) { rt.say('組頭', '敵が来るぞ！　槍をそろえ、ここで食い止めよ！', 4); }
      else if (F.step >= 2 && gone(F.amb)) F.firstFightDone = true;
    }
    if (F.firstFoe && !F.firstFightDone) {
      const u = F.firstFoe, p = rt.player.u;
      if (!u.alive || u.fleeing || u.woundOut) F.firstFightDone = true;
      else {
        u.target = p; u.aiT = 0.5;
        if (F.firstFightT == null && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 3 && !rt.army.wallBetween(u.pos, -1, p.pos)) F.firstFightT = rt.t;
        if (F.firstFightT != null && rt.t - F.firstFightT >= 12) F.firstFightDone = true;
      }
    }
    if (rt.t >= F.sgFrontAt) {
      F.sgFrontAt = rt.t + 0.5; F.sgFront.length = 0;
      const p = rt.player.u, limit = F.firstFightDone ? (F.step < 3.5 ? 2 : 3) : 1;
      for (const u of rt.army.units) {
        if (u.team === p.team || !u.alive || u.fleeing || u.woundOut || u.gone || u.noTarget || u.isStruct || u.group?.ambush) continue;
        // 12/24 02時 クラウド 信貴山の持ち主（台帳 00:50 の【未】：本人が南口の西で「松永の東の斜面の備」の一人と百二十秒打ち合い命13→11・
        //   描かずの見張り 0208 で本丸の段の「本丸の控え」が本人の二m 先に本人を的にして四百秒立ち、命36→16 と一ずつしか減らない）：
        //   筋書きで止めた組（noAI）の兵は相手枠に入れず playerOpeningBlocked のまま＝本人を打たず・本人の狙いにも入らない像になっていた。
        //   本人の四m 内で高さの差一・五m 内・塀を挟まない兵は、noAI の組でも相手枠に入れて斬り合わせる（?k1224nf=0 で前）
        if (u.group?.noAI && !(K1224NF && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 4 && Math.abs(u.pos.y - p.pos.y) < 1.5 && localClear(rt.army, u.pos, p.pos, true))) continue;
        if ((u.type === 'gun' || u.type === 'bow') && !u.sidearm || !F.firstFightDone && u !== F.firstFoe) continue;
        // 味方と斬り合う兵で本人の相手枠を埋めず、手の空いた守兵にも応戦させる。
        if (u.target && u.target !== p && siegeFighter(u.target) && u.target.team === p.team && !(K1224AF && u.group === F.amb && p.hp >= p.maxHp * 0.55)) continue;   // 命五割五分より下では前と同じ（門の段へ深手で入らない）
        const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z);
        if (d > 12 || Math.abs(u.pos.y - p.pos.y) > 3 || !localClear(rt.army, u.pos, p.pos, true)) continue;
        u.sgDistance = d;
        let i = 0;
        while (i < F.sgFront.length && F.sgFront[i].sgDistance <= d) i++;
        if (i < limit) {
          for (let j = Math.min(limit - 1, F.sgFront.length); j > i; j--) F.sgFront[j] = F.sgFront[j - 1];
          F.sgFront[i] = u;
        }
      }
    }
    F.sgRest = F.firstFightDone && (rt.t - F.assaultT) % 8 >= 6;
    for (const u of rt.army.units) if (u.team === 1) {
      const ranged = (u.type === 'gun' || u.type === 'bow') && !u.sidearm;
      u.playerOpeningBlocked = rt.t < 12 || (!F.firstFightDone ? u !== F.firstFoe : !ranged && (F.sgRest || !F.sgFront.includes(u)) && !(K1224CS && (u._sgCornerT || 0) > rt.army.time));
    }
    if (F.ending || rt.over || !rt.player.u.alive) return;
    // 曲輪を取り、南口を二十秒守ってから、諸口の味方と落城の締めへ。
    // 待つ間も口を守る。時間だけで未達の目標を失敗や勝利にしない。
    if (F.step === 4 && rt.t >= (F.bsT4 || 0)) {   // bot の記録（botStat）：本丸の段の様子を三十秒ごとに
      F.bsT4 = rt.t + 30;
      const pp = rt.player.u.pos, zs = F.SZ?.byId.shu;
      SG_TS.bs.push(`本${Math.round(rt.t)}s口${Math.round(Math.hypot(pp.x - TOP.x, pp.z - (TOP.z + TOP.r + 7)))}m敵${zs?.enemies}味${zs?.friends}主${zs?.owner}降${F.kousanDone ? 1 : 0}火${F.paceEnjou ? 1 : 0}守${Math.round(F.shuT || 0)}(${Math.round(pp.x)},${Math.round(pp.z)})印${F.castleGuidePoint ? Math.round(F.castleGuidePoint.x) + ',' + Math.round(F.castleGuidePoint.z) : '-'}${F.castleGuideReturning ? '戻' : ''}道${F.innerRoute || '-'}${F.lowerBypass ? '脇' : ''}${sgBotAim(rt)}`);
    }
    // 11/19 クラウド 信貴山の持ち主（一時間）：本丸の段が180〜640秒かかり、南口の手前 (-30,-95) で本人が一分止まる・1080秒の時間切れ（act bot 03:3x・03:4x）。
    //   曲輪の段と同じく、本丸の段が二分半を過ぎたら、本人の四十歩内の名の無い敵は六十秒ごとに本丸の奥へ退く（南口を二十秒守るのは省かない）
    // 11/21 クラウド 信貴山の持ち主（K582 の関所）：携帯の見なしで、せっかちの bot が本丸の段（429→600秒）の途中で十分の切り上げ・
    //   中学生の bot は本丸の段だけで405秒（西の斜面の備と百五十秒斬り合い）＝戦全体961秒。曲輪の段と同じく、崩れの始まりを百五十秒→九十秒、繰り返しを六十秒→四十五秒に
    if (F.step === 4 && !F.reachedShu && rt.t - F.stepT > 90 && rt.t >= (F.k26ShuRoutT || 0)) {
      const first = !F.k26ShuRout;
      F.k26ShuRout = true; F.k26ShuRoutT = rt.t + 45;
      const me = rt.player.u;
      for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== me.team && !u.name && !u.isStruct && !u.perch && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 12 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 40) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; u.moraleFleeDir = { x: 0, z: -1 }; }
      if (first) rt.say('筒井の組頭', '本丸の衆が崩れたぞ！　南口へ寄せよ！', 3);
    }
    // 12/05 14:3x UTC クラウド 信貴山の持ち主：act bot 携帯 描かず 1425 の482秒★、帯道の槍衆の残りが持ち場 (-60,-146) から六十歩離れた
    //   南口の西の切岸 (-67,-84) で、筒井の先手 (0,-72) を狙う attack のまま二十秒動けなかった。持ち場から三十歩より離れ、本人の二十歩より外の槍衆は崩れて本人から離れる向きへ逃がす
    if (F.step === 4 && F.beltGuard && rt.t >= (F.beltSweepT || 0)) {
      F.beltSweepT = rt.t + 1;
      const me = rt.player.u.pos;
      for (const u of F.beltGuard.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x + 60, u.pos.z + 146) > 30 && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 20) {
        const dx = u.pos.x - me.x, dz = u.pos.z - me.z, d = Math.hypot(dx, dz) || 1;
        u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; u.moraleFleeDir = { x: dx / d, z: dz / d };
      }
    }
    if (honmaruPostReached(rt)) {
      if (!F.reachedShu) {
        F.shuT = (F.shuT || 0) + dt;
        // 12/05 08:5x クラウド 信貴山の持ち主（K582 一戦の長さ）：炎上の見届けは11/29に二十六秒へ詰めた（口に着いて守り始めた時に火を回す）のに、
        //   二十秒守った後の待ちが十二秒のまま残り、着いてから続きの段まで三十二秒以上立って待った（act bot 携帯 0827・0834 着→続き 27〜70秒）。
        //   守った後の待ちを十二秒→六秒に（二十＋六＝見届けの二十六秒にそろえる。見届け・寝返りの声・二十秒の守りは同じ）
        if (F.shuT >= 20) { F.reachedShu = true; F.reachedWinAt = rt.t + 6; }   // 11/21 十五→十二秒（炎上の見届け三十五秒に合わせる・K582 せっかち）
      }
    }
    // 南口の外で敵と戦っている間は守った秒を止め、戻ってから続きを数える。
    // 炎上の見届けと同じ扱いにし、二十秒の守り自体は省かない。
    // 11/18 クラウド 信貴山の持ち主：南口に着いてから二十秒守り、その後に炎上の段（四十五秒）を始めていたので、着いてから締めまで八十秒近く何も変わらなかった
    //   （act bot 568秒：南口492秒→炎上523秒→締め581秒）。着いて口を取った時に火を回し、二十秒の守りと炎上の見届けを重ねる（落城は二十秒守った後のまま）
    if (!rt.G.lord && F.kousanDone && (F.reachedShu || F.shuT > 0) && !F.paceEnjou) {
      // 待機列から出た新手は reserveFold の対象外。炎上で退く城兵に合わせてこちらも退く。
      for (const g of rt.army.groups) if (g.team !== rt.player.u.team && (g.isReserve || g._rsv)) {
        g.focus = null; g.stay = false; g.noRout = false; g.retreatOnly = true;
        for (const u of g.units) if (siegeFighter(u)) {
          u.fleeing = true; u.target = null; u.aiT = 0; u.moraleFleeDir = { x: 0, z: -1 };
        }
      }
      F.paceEnjou = installEnjou(rt, { dress, MATSU, TOP, postReached: () => honmaruPostReached(rt), betrayal: () => this.betrayal(rt) });
    }
    if (F.reachedWinAt && rt.t >= F.reachedWinAt) {
      this.win(rt, true);
      // 降伏拒否・炎上の段を待つ間も、道案内と止まった先手の復帰を続ける。
      if (F.ending || F.endPending) return;
    }
    // 別口による落城を、戦後に初めて知らされないよう一度だけ伝える。
    if (rt.t >= 390 && !F.otherFrontSaid) {
      F.otherFrontSaid = true;
      rt.say('使番', F.step >= 3.5
        ? '別口の味方が本丸へ迫るぞ！　先手と本丸の南口へ進め！'
        : '別口の味方が本丸へ迫るぞ！　先手と持ち場を守れ！', 6);
    }
    // 門の内の控えを門外へ呼び出さない。段を越えた守兵だけを寄せる。
    if (F.step >= 1 && rt.t >= (F.pressureAt || 0)) pressureTick(rt, F.step, F.step < 3.5 ? [F.amb] : F.step < 4 ? [F.rg1, F.rg2, F.ryk] : F.last, F.oda, this.taskLabel(rt, '先手の旗に続け'));
    F.watchT = (F.watchT || 0) - dt;
    if (F.watchT <= 0) {
      F.watchT = 0.5;
      castleReinforcements(rt);
      // 交代した兵は元の備えの並びへ戻る。将を一番前の枠へ寄せない。
      for (const a of rt.world.armies || []) if (a.jinkeiGuard) for (const g of (Array.isArray(a.wk?.groups) ? a.wk.groups : [])) {
        if (g.sgSlots) continue;
        g.noAI = true; g.guard = true; g.guardLeash = 12;
        g.sgSlots = g.units.map((u) => ({ dx: u.pos.x - g.anchor.x, dz: u.pos.z - g.anchor.z, x: u.pos.x, z: u.pos.z }));
        const slotPos = g.slotPos;
        g.slotPos = function (i, n) {
          const p = this.sgSlots[i];
          if (!p || this.order !== 'hold' || this.routed) return slotPos.call(this, i, n);
          p.x = this.anchor.x + p.dx; p.z = this.anchor.z + p.dz; return p;
        };
      }
      if (F.SZ) {
        if (F.step === 3.5) withdrawBrokenSection(rt, 'ridge1', F.lowerDefenders);
        else if (F.step === 4) withdrawBrokenSection(rt, 'shu', F.last);
      }
      // 本丸の控えだけを、つながる上の曲輪へ送る。大将の護衛は動かさない。
      if (F.SZ && !F.defenseSent && !gone(F.last[1]) &&
          F.SZ.byId.ridge2.owner !== ZONE_STATE.FRIEND &&
          (F.rg2.count <= F.rg2.initial * 0.6 || F.SZ.byId.ridge2.friends > 0)) {
        F.defenseSent = true;
        const i = ROAD.findIndex((p) => p[0] === RIDGE2.x && p[1] === RIDGE2.z);
        march(rt, F.last[1], ROAD.slice(i).reverse());
        F.last[1].onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.facing = Math.PI; q.seekRange = 18; };
      }
      if (F.defenseSent && !F.counterSent && !gone(F.last[1]) && F.last[1].order === 'hold' &&
          F.SZ.byId.ridge2.owner !== ZONE_STATE.FRIEND && F.SZ.byId.ridge1.owner === ZONE_STATE.FRIEND) {
        F.counterSent = true;
        const a = ROAD.findIndex((p) => p[0] === RIDGE1.x && p[1] === RIDGE1.z);
        const b = ROAD.findIndex((p) => p[0] === RIDGE2.x && p[1] === RIDGE2.z);
        march(rt, F.last[1], ROAD.slice(a, b + 1).reverse());
        F.last[1].onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.seekRange = 18; };
      }
      for (const w of F.withdraw) if (!gone(w.g) && (!w.sent || w.g.order === 'path') && (w.g.count <= w.g.initial * 0.55 || w.g.morale < 55)) {
        if (!withdrawalOpen(rt, w)) { w.sent = false; w.g.order = 'hold'; w.g.formation = 'yari'; w.g.aggro = 14; w.g.onArrive = null; continue; }
        if (w.sent) continue;
        w.sent = true; march(rt, w.g, w.path);
        // march が先頭に残した通過済みの道を飛ばし、退却路の現在地から進む。
        // 退却路だけの番号で上書きすると、古い道へ戻って曲輪の手前で止まる。
        w.g.pathIdx += w.start;
        w.g.facing = 0; w.g.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.width = 7; q.facing = 0; q.aggro = 14; };
      }
    }
    // 12/23 20時 クラウド 信貴山の持ち主（2011 の50秒に伏7・65秒に伏0＝本人が着く前に先手の矢玉と崩れで尽きた）：本人が伏兵を一人討つまで（百十秒まで）は崩れて逃げない（?k1223pk=0 で前）
    // 12/23 23時半 クラウド 信貴山の持ち主（2219：段1 は48秒から。百十秒の刻みで崩れて最後の一人が逃げ、門前の『本人が討つまで』の百五十秒を待たず110秒に段2・討0）：
    //   段1 の間は門前の待ちと同じ百五十秒まで崩さない（?k1223pk=0 で前）
    if (F.amb.noRout && rt.t > 40 && !(K1223PK && !(F.ambPK > 0) && (rt.t < 110 || F.step === 1 && rt.t - F.stepT < 150))) F.amb.noRout = false;
    if (K1224AB && F.step > 1 && !F.ambTnpOff) { F.ambTnpOff = true; F.amb.defMultNpc = 3; F.amb.missileCover = 3; for (const u of F.amb.units) u.takeNonPlayer = null; }   // 段1 を過ぎたら伏兵の固さを前へ戻す
    if (F.step === 1) {
      const p = rt.player.u.pos, end = CLIMB_END;
      climbWayPoint(rt.player, ROAD[end][0], ROAD[end][1], F.guidePoint);
      if (!F.ambSeen && F.amb.units.some((u) => u.alive && (u.target || !u._crouch))) {
        F.ambSeen = true;
        rt.say('足軽', '尾根に松永勢がおるがや！', 3);
        rt.obj('main', '尾根道の伏兵を討ち、大手の木戸の前へ登る', 'main');
        rt.marker('amb', centerOf(F.amb), '尾根の松永勢', { red: true, group: F.amb });
      }
      let available = 0, arrived = 0;
      for (const g of F.oda) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut) { available++; if (Math.hypot(u.pos.x - F.gateGather.x, u.pos.z - F.gateGather.z) < 18) arrived++; }
      const need = Math.min(5, Math.ceil(available / 2));
      let roadThreat = false;
      for (const u of F.amb.units) if (u.alive && !u.fleeing && !u.woundOut) {
        for (let i = 1; i <= CLIMB_END; i++) if (Math.hypot(u.pos.x - ROAD[i][0], u.pos.z - ROAD[i][1]) < 18) { roadThreat = true; break; }
        if (roadThreat) break;
      }
      let atGate = Math.hypot(p.x - F.gateGather.x, p.z - F.gateGather.z) < 20;
      // 12/23 20時半 クラウド 信貴山の持ち主（2017 の77秒に伏3・本人の討0のまま先手の刃で尽きた）：本人が一人も討たず伏兵が六人を切れば、残りは本人でない者の刃と矢玉にほぼ倒れない
      //   （本人の刃は同じ。本人が一人討てば三倍に戻す。?k1223pk=0 で前）
      if (K1223PK && !gone(F.amb)) {
        // 12/24 クラウド 信貴山の持ち主（act bot 携帯 0430・0438：六人を切って固くした後も、名の無い足軽の付けた傷の失血で伏兵が討たれ、本人の相手が尽きた）：
        //   固い間は失血・矢玉の下限も本人でない者に効かせにくくする（takeNonPlayer。六人より前から固くすると本人が届かない崖の伏兵が残り段1 が百六十秒・0449。?k1224ab=0 で前）
        // 12/24 06:40 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず 0619：本人が崖の伏兵 (-28,-26) の十一m 下 (-17,-23) で届かず六百秒立ち、
        //   固いままの伏兵（命5）を味方も討てず段1 が千三百八十秒続いて〔失〕）：固いのは段1 の百五十秒まで（門前の待ちと同じ刻）。?k1224hd=0 で前
        const hard = !(F.ambPK > 0) && F.amb.units.filter((u) => u.alive && !u.woundOut).length <= 6 && (!K1224HD || rt.t - F.stepT < 150);
        F.amb.defMultNpc = hard ? 30 : 3; F.amb.missileCover = hard ? 30 : 3; if (K1224AB) for (const u of F.amb.units) u.takeNonPlayer = hard ? 0.05 : null;   // 斬り合いの外の当たり（失血・矢玉の下限・槍衾）も本人でない者には効かせにくく
      }
      // 12/23 20時 クラウド 信貴山の持ち主（K306 段1〜3 の討ち取り0・act bot 携帯 1839・1845・1851・1857 みな段1 討0＝本人は伏兵の脇を通り過ぎて門前に着き、
      //   伏兵が道から退けば五秒で次の段へ進んでいた。「任務は本人がやらないと進まない」kaito 12/06）：本人が伏兵を一人も討たず伏兵が残る間は門前の待ちを数えず、
      //   残った伏兵を本人へ懸からせる（百五十秒たてば前のまま進める。?k1223pk=0 で前）
      if (K1223PK && atGate && !(F.ambPK > 0) && ambLive(F.amb) && rt.t - F.stepT < 150) {
        atGate = false;
        if (!F.ambSentPK) {
          F.ambSentPK = true; F.ambCommitted = true; F.amb.ambush = false; F.amb.noAI = false; F.amb.speed = 2.6;
          F.amb.order = 'attack'; F.amb.formation = 'column'; F.amb.seekRange = 60; F.amb.aggro = 30; F.amb.path = null; F.amb.onArrive = null; F.amb.focus = rt.player.u;
          for (const u of F.amb.units) if (u.alive && !u.fleeing) { u._crouch = false; u.aiT = 0; u.moveTo = null; u.target = rt.player.u; }
          rt.say('組頭', '伏兵が背から来るぞ！　振り向いて討て！', 3.5);
        }
      }
      // 12/24 06:40 UTC 同（0619）：段1 が二百十秒を過ぎても本人が門前に着かず伏兵が残る時は、残りの伏兵を崩して城へ退かせ、赤い印を外して門前へ導く（?k1224hd=0 で前）
      if (K1224HD && !F.ambStallOff && rt.t - F.stepT > 210 && !atGate && ambLive(F.amb)) {
        F.ambStallOff = true; F.amb.noRout = false; F.amb.winRout = true; F.amb.morale = 0; rt.unmark('amb');
        rt.say('組頭', '伏兵が退くぞ！　木戸の前へ登れ！', 3);
      }
      const wait = F.climbWait || (F.climbWait = { arrived: 0, need: 0 });
      wait.arrived = arrived; wait.need = need;
      if ((gone(F.amb) || F.ambCommitted && !roadThreat) && need > 0 && arrived >= need && atGate && shiPlayed(rt)) this.tower(rt);
      // 先手が切岸の上の物見へ槍を向けて坂の途中で止まると、門前に揃わず次の段へ進めなかった（bot が 480 秒で失敗）。
      // 敵が道から退いたら、遅れた隊をすぐ道へ戻す。十二秒で着いた者から門脇へ移る。
      // 尾根の伏兵が道の脇に残って退かないと、門前で三分待たせていた（bot 10/26）。門前に着いて一分たてば、残りは先手に任せて進める。
      else if (F.step === 1 && atGate && shiPlayed(rt) && (!roadThreat || rt.t - F.stepT > 60)) {
        F.gateWaitT = F.gateWaitT ?? rt.t;
        if (F.reMarchT == null || rt.t - F.reMarchT >= 8) {
          F.reMarchT = rt.t;
          const road = ROAD.slice(0, ROAD.findIndex((q) => q[1] === GATE.z));
          for (const g of F.oda) {
            if (gone(g)) continue;
            const c = g.center();
            if (Math.hypot(c.x - F.gateGather.x, c.z - F.gateGather.z) < 18) continue;
            let near = 0, nd = Infinity;
            for (let i = 0; i < road.length; i++) { const d = Math.hypot(road[i][0] - c.x, road[i][1] - c.z); if (d < nd) { nd = d; near = i; } }
            g.focus = null; g.aggro = 6; g.seekRange = 8;
            for (const u of g.units) { u.target = null; u.aiT = 0; }
            march(rt, g, road.slice(near + 1));
          }
          if (!F.waitSaid) { F.waitSaid = true; rt.say('組頭', '後続を呼ぶ。門前で備え、打ち手を守れ！', 3.5); }
        }
        if (rt.t - F.gateWaitT >= (K1211S ? 5 : 12)) this.tower(rt);
      } else if (F.step === 1) {
        F.gateWaitT = null;
        F.reMarchT = null; F.waitSaid = false;
        // 伏兵が崩れて二分たてば、先手が門前を押さえた事にして次の段（門脇の守り）へ。印が門へ導く。
        // 10/31：本人が門前の近く（四十歩）まで登っていなければ進めない（立っているだけで段が進まないように）
        // 12/05：石落としの刻（otoshi.js）と合わせて百二十秒→八十秒（act bot 0424 で尾根道の段が百二十秒の刻いっぱい）→ 12/05 12:4x 六十秒（act bot 1233-2）
        if (!ambLive(F.amb) && !roadThreat && rt.t - F.stepT > 60 && shiPlayed(rt) && Math.hypot(p.x - F.gateGather.x, p.z - F.gateGather.z) < 40) this.tower(rt);
      }
      // 待つ下知の間は歩数と進む矢印を出さない。離れたら元の尾根道の案内へ戻す。
      // 門前の判定・十二秒の待ち時間はそのまま、既存の印を待機用に切り替える。
      if (F.step === 1) {
        const waiting = F.gateWaitT != null, marker = F.climbMarker;
        marker.waitGuide = waiting; marker.guideRadius = waiting ? 20 : 2;
        if (waiting) {
          F.guidePoint.x = F.gateGather.x; F.guidePoint.z = F.gateGather.z;
        }
      }
      // 走り抜けても伏兵を退けたことにしない。門前に寄せ、同じ兵と戦わせる。
      if (F.step === 1 && roadThreat && !F.gateChallenge && Math.hypot(p.x - F.gateGather.x, p.z - F.gateGather.z) < 20) {
        F.gateChallenge = true; F.amb.ambush = false; F.ambCommitted = true;
        if (!gone(F.amb)) {
          march(rt, F.amb, ROAD.slice(OPEN_I + 1, CLIMB_END + 1));
          F.amb.onArrive = (g) => { g.order = 'attack'; g.formation = 'yari'; g.seekRange = 24; };
        }
        rt.say('組頭', gone(F.amb) ? '門前に敵が残るぞ！　槍をそろえて押し返せ！' : '尾根の敵が追って来るぞ！　先手と踏みとどまれ！', 4);
      }
    }
    // 11/29 クラウド 信貴山の持ち主（K582 一戦の長さ）：尾根道の段（45→172秒・一戦で一番長い）の止まりの訳も十五秒ごとに残す（門前の距離・着いた先手／要る数・伏兵の残り・待ちの始め）
    // 11/29 同：松永父子の居所の隊に、父子でない兵が入った時の中身を一度だけ残す（act bot 0132 の241秒 ★★：侍3・足軽5が館の中で重なる）
    if (!F.bsLordG && F.ehon?.lord?.group) { const xs = F.ehon.lord.group.units.filter((u) => u !== F.ehon.lord && u !== F.hisamichi);
      if (xs.length) { F.bsLordG = true; SG_TS.bs.push(`居所${Math.round(rt.t)}s段${F.step}+${xs.length}:` + xs.slice(0, 4).map((u) => `${u.type}${u._retExtra ? '供' : ''}${u.officerGuard ? '守' : ''}${u.qualityAbstract ? '抽' : ''}(${Math.round(u.pos.x)},${Math.round(u.pos.z)})`).join('/')); } }
    if (F.step === 1 && rt.t >= (F.bsT1 || 0)) {
      F.bsT1 = rt.t + 15;
      const pp = rt.player.u.pos, w = F.climbWait || {};
      SG_TS.bs.push(`登・${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)})門前${Math.round(Math.hypot(pp.x - F.gateGather.x, pp.z - F.gateGather.z))}m着${w.arrived ?? '-'}/${w.need ?? '-'}伏${F.amb.units.filter((u) => u.alive && !u.fleeing && !u.woundOut).length}${F.ambCommitted ? '出' : ''}${F.gateWaitT != null ? '待' + Math.round(rt.t - F.gateWaitT) : ''}段${Math.round(rt.t - F.stepT)}${sgBotAim(rt)}`);
    }
    if ((F.step === 2 || F.step === 3) && rt.t >= (F.bsT2 || 0)) {   // bot の記録（botStat）：門の段の本人の居所を十五秒ごとに
      F.bsT2 = rt.t + 15;
      const pp = rt.player.u.pos, tg = F.step === 2 ? TOWER_POST : F.gateHitPoint, ag = F.approachGuide;
      SG_TS.bs.push(`門${F.step}・${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)},y${Math.round(pp.y)})的${tg ? Math.round(Math.hypot(pp.x - tg.x, pp.z - tg.z)) : '-'}m印${ag ? Math.round(ag.x) + ',' + Math.round(ag.z) : '-'}${F.approachByRoad ? '道' : ''}${F.climbReturning ? '戻' : ''}${rt.player.u.naka ? '中' : ''}${sgBotAim(rt)}`);
    }
    // 12/05 19:5x クラウド 信貴山の持ち主（K582 土橋の段が毎回百十秒の刻いっぱい）：土橋の段の本人の居所・地面からの高さ・迎えた秒・残りも十五秒ごとに残す
    if (F.step === 3.2 && rt.t >= (F.bsT3 || 0)) {
      F.bsT3 = rt.t + 15;
      const pp = rt.player.u.pos, sc = gone(F.sally) ? null : F.sally.center();
      SG_TS.bs.push(`土・${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)},地${(pp.y - rt.world.heightAt(pp.x, pp.z)).toFixed(1)})橋${Math.round(Math.hypot(pp.x - GATE.x, pp.z - (GATE.z + 6)))}m迎${Math.round(F.sallyHoldT || 0)}出${sc ? Math.round(sc.x) + ',' + Math.round(sc.z) : '-'}生${gone(F.sally) ? 0 : F.sally.units.filter((u) => u.alive).length}外${gone(F.sally) ? 0 : F.sally.units.filter((u) => u.alive && u.pos.z > GATE.z - 2).length}段${Math.round(rt.t - F.stepT)}${sgBotAim(rt)}${sgMouthLog(rt)}`);
    }
    if (F.step === 2 && !F.towerCovered && rt.player.u.alive) {
      F.towerHoldT = towerPostReached(rt) ? (F.towerHoldT || 0) + dt : 0;
      if (F.towerHoldT >= 2) this.coverTower(rt);
      // 12/05 クラウド 信貴山の持ち主（K582 一戦の長さ）：act bot 0322 で本人が門前十〜二十m で木戸から出た敵と斬り合い続け、
      // 印へ立たないまま段2が143秒続いた（討つたびに止まりの時計が戻る）。門前で五十五秒戦えば、打ち手を守ったのと同じとする。
      else if (rt.t - F.stepT > 55) {
        const pp = rt.player.u.pos;
        if (Math.hypot(pp.x - TOWER_POST.x, pp.z - TOWER_POST.z) < 24 && Math.abs(pp.z - GATE.z) < 20) this.coverTower(rt);
      }
      // 12/05 11:4x クラウド 信貴山の持ち主（K582 一戦4〜7分）：act bot 携帯 1127-2 で本人が木戸の東 (25〜38,-47〜-61) で塀の上の木戸の弓・木戸脇の控えと
      //   斬り合い、印 (8,-60) に立たないまま段2が226秒（討つたびに止まりの時計が戻る）。段2が七十秒を過ぎ、本人が門脇の印の三十五歩内にいれば、
      //   門前の先手が打ち手の守りを引き継いで門を打つ段へ（手柄の「打ち手を守った」は付けない）
      if (!F.towerCovered && rt.t - F.stepT > 70 && Math.hypot(rt.player.u.pos.x - TOWER_POST.x, rt.player.u.pos.z - TOWER_POST.z) < 35) this.coverTower(rt, false);
    }
    F.guideT = (F.guideT || 0) - dt;
    if (F.guideT <= 0) {
      F.guideT = F.step >= 3.5 ? 0.5 : 1;
      // 12/24 07時 クラウド 信貴山の持ち主（act bot 携帯 0453 の206秒★「HUD の札どうしが重なる」：行き先の札 .gs-tag と小さな地図 #jk-map・874×402 で三回）：
      //   真田丸・山中城と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・この見回りに乗せて足しの重さ無し・?k1224gt=0 で前）
      if (K1224GT && typeof document !== 'undefined') {
        const tag = document.querySelector('#goal-sign .gs-tag'), map = document.getElementById('jk-map');
        if (tag) {
          let hit = false;
          if (map && map.offsetParent !== null) {
            tag.style.visibility = '';
            const a = tag.getBoundingClientRect(), m = map.getBoundingClientRect();
            hit = a.width > 0 && m.width > 0 && a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top;
          }
          tag.style.visibility = hit ? 'hidden' : '';
        }
      }
      if (F.step === 1) {
        // 伏兵が逃げ散ったら、崖の上下を指す赤い印を消し、道の印だけを残す。
        if (F.ambSeen && !ambLive(F.amb)) rt.unmark('amb');
        // K442：12秒の後は石落とし（otoshi）が済むまで門脇へ進まない。0秒を出したまま待たせない
        rt.objProgress('main', F.gateWaitT != null && F.climbWait ? rt.t - F.gateWaitT < 11 ? `門前で備えよ。あと${Math.ceil(12 - (rt.t - F.gateWaitT))}秒で門脇へ` : '石落としの組を払え。払えば門脇へ' : !ambLive(F.amb) ? '敵は退いた。先手と門前へ' : sightPoint(rt, F.amb.anchor) ? '先手と尾根の松永勢を退けよ' : '尾根道を進め。先手を離れるな');
      }
      if (F.step === 2 || F.step === 3) {
        const p = rt.player.u.pos, target = F.step === 2 ? TOWER_POST : F.gateHitPoint;
        // 南北の位置が門に近くても、櫓横の切岸から持ち場へは直進できない。
        F.approachByRoad = p.z > GATE.z + 9 || !guideClear(rt, p, target);
        if (F.approachByRoad) {
          climbWayPoint(rt.player, GATE.x, GATE.z + 6, F.approachGuide);
          // 12/05 15:0x UTC クラウド 信貴山の持ち主：act bot 携帯 描かず 1434-3 の143〜158秒★★、門の東 (35,-51) から「尾根道へ戻る」の印 (30,-47) に着いても
          //   印が動かず十五秒なにも起きなかった。戻り口の三歩内に三秒いれば、戻りは済んだとして印を門の持ち場へ渡す
          if (F.climbReturning && Math.hypot(p.x - F.approachGuide.x, p.z - F.approachGuide.z) < 3) {
            if (F._sgRetAtT == null) F._sgRetAtT = rt.t;
            if (rt.t - F._sgRetAtT >= 3) { F.climbReturning = false; F.approachGuide.x = target.x; F.approachGuide.z = target.z; }
          } else F._sgRetAtT = null;
        } else {
          // 道から持ち場へ着いたら、前の折り返しで出した「道へ戻れ」を解除する。
          F.climbReturning = false;
          F.approachGuide.x = target.x; F.approachGuide.z = target.z;
        }
      }
      if (F.step === 2) rt.objProgress('main', '門の右脇の印へ。そこで打ち手を守れ');
      if (F.step === 3.5 || F.step === 4) {
        const route = F.castleRoute, p = rt.player.u.pos, guideFrom = F.castleGuideI;
        const id = F.step === 4 ? 'shu' : !F.lowerTaken ? 'ridge1' : F.innerRoute === 'yashiki' ? 'yashiki' : 'ridge2';
        const zone = F.SZ.byId[id];
        const inside = zone.test(p.x, p.z);
        // 口を離れたら、同じ平場でも到着扱いを解く。
        // 歩いて戻れる事と、今ここで守れる事は別。道案内を再開して先手へ戻す。
        if (F.castleGuideArrived && !inside) F.castleGuideArrived = false;
        // 戦いながら目的の口へ着いた者を、未通過の古い曲がり角へ戻さない。
        // 同じ平場から最後の印まで歩ける時だけ。柵越し・切岸の上下は到着にしない。
        if (!F.castleGuideArrived && inside) {
          const goal = route[route.length - 1], probe = F.castleGuideProbe;
          probe.x = goal[0]; probe.z = goal[1];
          if (guideClear(rt, p, probe)) {
            F.castleGuideI = route.length - 1; F.castleGuideArrived = true;
            // 12/23 18:3x クラウド 信貴山の持ち主（act bot 1800 の476秒★★「本丸の南口」に着いても六秒なにも起きない）：南口の一度きりの出迎え（k26South）は
            //   先の到着で使い切り、口を離れて戻った二度目の到着では台詞も敵も無かった。戻って着いた時は、口の四十歩内の松永勢（五人まで）を本人へ寄せ、組頭が一声（二十秒に一度・?k1223re=0 で前）
            // 12/23 21時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2100 の573秒★★ 同じ「本丸の南口」でまた六秒なにも起きない＝口を出入りして二十秒の間に戻った）：
            //   一声の間を同じ文の決まり（八秒に一度）まで縮める（?k1223re2=0 で前）
            if (K1223RE && F.step === 4 && F.k26South && !F.paceEnjou && !F.ending && !k1225Busy(rt) && rt.t - (F.k1223ReT ?? -99) > (/[?&]k1223re2=0(&|$)/.test(globalThis.location?.search || '') ? 20 : 8)) {
              F.k1223ReT = rt.t;
              const me = rt.player.u; let n = 0;
              for (const u of rt.army.units) {
                if (n >= 5) break;
                if (!u.alive || u.gone || u.team === me.team || u.fleeing || !siegeFighter(u) || Math.abs(u.pos.y - p.y) > 3 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 40) continue;
                u.target = me; u.aiT = 0; n++;
              }
              rt.say('組頭', n ? '南口へ戻ったか！　口の内の松永勢が寄せて来る、槍を構えよ！' : '南口を押さえた！　先手と口を固め、本丸の火の手を待て！', 3);
            }
          }
        }
        // 11/17 クラウド k365-26（検品 kenpin/shigisan_3koma.jpg：455秒「本丸の南口へ攻め入り」で本人ひとり・味方も敵も見えない）：
        //   本人が南口の平場に着いた時、味方の先手が道の途中で遅れていれば、本人のすぐ後ろに筒井の先手の一組（本物・六人）を追いつかせ、
        //   口の内から松永の衆の一組（本物・五人）を打って出させる。一度だけ。重さは十一人
        if (F.step === 4 && F.castleGuideArrived && !F.k26South && !F.ending) {
          const near = (F.oda || []).some((g) => g.units?.some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 22));
          F.k26South = true;
          if (!near) {
            const back = route[Math.max(0, route.length - 2)], dx = back[0] - p.x, dz = back[1] - p.z, dl = Math.hypot(dx, dz) || 1;
            // 12/11 kaito_play_1211 の15：本人の四m 後ろへ味方を立てていた→来た道を二十八m 戻った所（見えていれば前の四m）から歩いて追いつく
            const bk = K1211S && Math.hypot(back[0] - p.x, back[1] - p.z) >= 28 && !inViewSpot(rt, p.x + dx / dl * 28, p.z + dz / dl * 28, 3) ? 28 : 4;
            const ax = p.x + dx / dl * bk, az = p.z + dz / dl * bk;
            const ag = allyGroup(rt, { name: '筒井の先手（追いついた組）', anchor: { x: ax, z: az }, facing: Math.atan2(-dx, -dz), width: 3, aggro: 12, noRout: true, formation: 'yari' },
              dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], TSUTSUI));
            F.oda.push(ag);
            if (bk > 4) march(rt, ag, [[p.x + dx / dl * 4, p.z + dz / dl * 4]]);
            const goal = route[route.length - 1];
            const sq = awaySpot(rt, { x: goal[0], z: goal[1] });   // 12/11：口の内の奥（本人から二十七m より先・見えない所）から打って出る
            const sg = enemyGroup(rt, { name: '南口の松永の衆', anchor: { x: sq.x, z: sq.z }, facing: Math.atan2(dx, dz), width: 3, aggro: 14, morale: 70, formation: 'yari' },
              dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], MATSU));
            if (sq.x !== goal[0] || sq.z !== goal[1]) { sg.order = 'attack'; sg.focus = rt.player.u; sg.seekRange = Math.max(sg.seekRange || 0, 45); }
            rt.say('組頭', '南口から松永勢が出たぞ！　先手、続け！', 3);
          } else {
            // 11/18 キ四：味方が近くにいると着いても何も起きなかった（act bot 440秒 本丸の南口で6秒）→口の内から松永の衆の一組だけ出す
            const goal = route[route.length - 1], dx = goal[0] - p.x, dz = goal[1] - p.z;
            const sq = awaySpot(rt, { x: goal[0], z: goal[1] });   // 12/11：同じく口の内の奥から
            const sg = enemyGroup(rt, { name: '南口の松永の衆', anchor: { x: sq.x, z: sq.z }, facing: Math.atan2(-dx, -dz), width: 3, aggro: 14, morale: 70, formation: 'yari' },
              dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], MATSU));
            if (sq.x !== goal[0] || sq.z !== goal[1]) { sg.order = 'attack'; sg.focus = rt.player.u; sg.seekRange = Math.max(sg.seekRange || 0, 45); }
            rt.say('組頭', '南口から松永勢が出たぞ！　討ち払え！', 3);
          }
        }
        // 12/23 23時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2322 の448秒★★「本丸の南口」に着いても六秒なにも起きない＝印の十m 内まで来ても
        //   平場の内（zone）に入らないか切岸越しで到着にならず、出迎えも一声も無かった）：南口の印の十m 内に三秒いて到着にならない時は、口の内の松永勢（五人まで）を本人へ寄せ組頭が一声（八秒に一度・?k1223nr=0 で前）
        // 12/24 00時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0023 の531秒★★「本丸の南口」に着いても六秒なにも起きない＝口に着いて到着の扱いのまま
        //   立ち続け、味方0・敵0で本丸の持ち主が松永のまま変わらず、到着し直しでないので一声も無かった）：到着の扱いのままでも同じ見張りを掛け、味方の先手を口へ寄せる。
        //   本人が口の平場に六秒いて味方が来なければ、本丸は本人ひとりで取れる事にする（need 2→1・?k1224sa=0 で前）
        const K1224SA = !/[?&]k1224sa=0(&|$)/.test(globalThis.location?.search || '');
        if (K1224SA && F.step === 4 && F.castleGuideArrived && !F.paceEnjou && !F.ending && zone && zone.owner !== ZONE_STATE.FRIEND && zone.enemies === 0) {
          F._k1224SaT = (F._k1224SaT || 0) + dt;
          if (F._k1224SaT >= 6 && zone.need > 1) zone.need = 1;
        } else if (F._k1224SaT) F._k1224SaT = 0;
        if (K1223NR && F.step === 4 && (!F.castleGuideArrived || K1224SA) && !F.paceEnjou && !F.ending && route?.length) {
          const gl = route[route.length - 1];
          if (Math.hypot(gl[0] - p.x, gl[1] - p.z) <= 10) {
            if (F._k1223NrAt == null) F._k1223NrAt = rt.t;
            if (rt.t - F._k1223NrAt >= 3 && rt.t - (F.k1223ReT ?? -99) > 8 && !k1225Busy(rt)) {
              F.k1223ReT = rt.t;
              const me = rt.player.u; let n = 0;
              for (const u of rt.army.units) {
                if (n >= 5) break;
                if (!u.alive || u.gone || u.team === me.team || u.fleeing || !siegeFighter(u) || Math.abs(u.pos.y - p.y) > 4 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 45) continue;
                u.target = me; u.aiT = 0; n++;
              }
              if (K1224SA && !n) {   // 寄せる敵が無い時は、近い味方の先手を口へ寄せる
                let best = null, bd = 90;
                for (const g of F.oda || []) { if (gone(g)) continue; const c = g.center(), d = Math.hypot(c.x - gl[0], c.z - gl[1]); if (d > 12 && d < bd) { bd = d; best = g; } }
                if (best) { best.focus = null; for (const u of best.units) { u.target = null; u.aiT = 0; } march(rt, best, [[gl[0], gl[1]]]); }
              }
              rt.say('組頭', n ? '南口じゃ！　口の内から松永勢が寄せて来る、槍を構えよ！' : F.castleGuideArrived ? '南口を押さえた！　先手、口へ寄れ。本丸を取るぞ！' : '南口が見えたぞ！　口の内へ踏み込め！', 3);
            }
          } else F._k1223NrAt = null;
        }
        // 打ち合いで数歩先へ押されても、通過済みの角まで引き返させない。
        // 近い先の道に実際に歩いて届く時だけ進める。柵越しや別の段は飛ばさない。
        if (!F.castleGuideArrived) {
          const probe = F.castleGuideProbe;
          let nearest = Infinity, next = F.castleGuideI;
          for (let i = F.castleGuideI; i < Math.min(route.length, F.castleGuideI + 13); i++) {
            const a = route[i - 1], b = route[i], dx = b[0] - a[0], dz = b[1] - a[1];
            // 行き帰りが重なる曲輪の口でも、折り返す先を先読みしない。
            // まず今の道の端へ着いてから、下の到着判定で次へ進める。
            if (i > F.castleGuideI) {
              const prev = route[i - 2];
              if ((a[0] - prev[0]) * dx + (a[1] - prev[1]) * dz < 0) break;
            }
            const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            probe.x = a[0] + dx * t; probe.z = a[1] + dz * t;
            const d = Math.hypot(p.x - probe.x, p.z - probe.z);
            if (d >= INNER_HALF || d >= nearest - 0.25 || !guideClear(rt, p, probe)) continue;
            // 道の横へ届いても、その先が板壁なら次の角へ飛ばさない。
            const end = F.castleGuideBend.goal;
            end.x = b[0]; end.z = b[1];
            if (!guideClear(rt, p, end)) continue;
            nearest = d; next = i;
          }
          F.castleGuideI = next;
          // 11/19 クラウド 信貴山の持ち主（一時間）：本丸の段で、斬り合いに押されて西の帯道の東 (-53,-147)〜(-44,-138) へ出た本人に、
          //   二十歩後ろの角 (-60,-166) を六十〜九十秒指したままだった（act bot 06:23 本383〜473秒・道幅三歩の外では先の角へ進まない）。
          //   本丸の段だけ、先の角（折り返しの手前まで）が今の角より六歩以上近く、十五歩内に直に見える時は、その角へ進める
          if (F.step === 4) {
            const cur = route[F.castleGuideI], dc = Math.hypot(p.x - cur[0], p.z - cur[1]);
            let bestD = Math.min(15, dc - 6), bestI = -1;
            for (let i = F.castleGuideI + 1; i < Math.min(route.length, F.castleGuideI + 20); i++) {
              const a = route[i - 1], b = route[i], prev = route[i - 2];
              if (prev && (a[0] - prev[0]) * (b[0] - a[0]) + (a[1] - prev[1]) * (b[1] - a[1]) < 0) break;
              const d = Math.hypot(p.x - b[0], p.z - b[1]);
              if (d >= bestD) continue;
              probe.x = b[0]; probe.z = b[1];
              if (!guideClear(rt, p, probe)) continue;
              bestD = d; bestI = i;
            }
            if (bestI > 0) F.castleGuideI = bestI;
          }
        }
        while (F.castleGuideI < route.length - 1) {
          const a = route[F.castleGuideI - 1], b = route[F.castleGuideI];
          const dx = b[0] - a[0], dz = b[1] - a[1];
          const t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1);
          // 打ち合いで角の先へ押された者にも、今立つ道の続きを示す。
          // 曲輪へ入り、同じ道を戻る折り返しは実際に角まで進ませる。
          const c = route[F.castleGuideI + 1], nx = c[0] - b[0], nz = c[1] - b[1];
          const nextT = ((p.x - b[0]) * nx + (p.z - b[1]) * nz) / (nx * nx + nz * nz || 1);
          const pastCorner = dx * nx + dz * nz >= 0 && nextT > 0 && nextT <= 1
            && Math.hypot(p.x - b[0] - nx * nextT, p.z - b[1] - nz * nextT) < INNER_HALF;
          // 城内の細道の幅で到着を読む。柵や切岸を挟む角は、近くても通ったことにしない。
          const probe = F.castleGuideProbe;
          probe.x = b[0]; probe.z = b[1];
          // 11/19 クラウド 信貴山の持ち主（一時間）：本人が門の内の角の印 (-21,-67) の三〜四歩手前 (-19,-70) で七百秒止まり、曲輪の段で1080秒の負け（act bot 08:30）。
          //   行き先のピンは四歩で「着いた」と見えるのに、角は三歩でないと次へ進まなかった。ピンと同じ四歩で角に着いた事にする
          if (Math.hypot(p.x - b[0], p.z - b[1]) >= 4 && !pastCorner && !(t >= 1 && t < 1.2 && Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t) < INNER_HALF)) break;
          if (!guideClear(rt, p, probe)) break;
          // 角の三歩手前で曲がると柵の内側へ食い込む。次の印へ通れる所まで角を保つ。
          probe.x = c[0]; probe.z = c[1];
          // 角に着いても次が番所で隠れる時は、次の区間へ進めて回り道を探す。
          // 古い角を足元に残したままでは、回り道の探索まで届かない。
          // 11/19 クラウド k365-cloud-03（中学生 bot「印に着いても6秒なにも起きない」★★ 計7件・柵の角）：角の三歩内に着いて四秒、次が見通せないまま印が動かない時は、
          //   次の角へ進めて下の回り道の探しに任せる（着いた印をそのまま足元に残さない）
          if (!guideClear(rt, p, probe) && Math.hypot(p.x - b[0], p.z - b[1]) > 0.8) {
            if (F._cornerWaitI !== F.castleGuideI) { F._cornerWaitI = F.castleGuideI; F._cornerWaitT = rt.t; }
            if (rt.t - F._cornerWaitT < 4) break;
          }
          F.castleGuideI++;
        }
        // 11/6 fixc2137：門の内から曲輪、曲輪から本丸の南口まで、本人だけが先へ駆けて一人で一分歩いていた（描いて遊んだ 128〜182・209〜269 秒。一5・九4）。
        //   味方の兵が十六歩の内にいない間は▼を次の角へ進めず、先手の列が追い付くのを待つ（十二秒まで。先手が尽きた時は待たない）。
        // 本丸への帰路は後詰めが先行し、南口でも遅れた先手を補う。
        // 角の見通し待ちに先手待ちを重ねると、着いた印が六秒以上残る。
        if (F.step === 3.5 && F.castleGuideI > guideFrom && !inside) {
          let near = Infinity;
          for (const q of F.oda) if (!gone(q)) for (const u of q.units) if (u.alive && !u.fleeing && !u.woundOut) near = Math.min(near, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
          // 11/6 fixc0814：十二秒では門前で組み合う先手を待ち切れず、本人だけ曲輪へ出た → 二十五秒まで待つ。
          //   同じ角で待つのは一度だけ（味方が寄っては離れるたびに待ち直し、曲輪の口で三百秒止まった回があった）。
          if (waitForCastleAllies(rt, route, near, guideFrom)) F.castleGuideI = guideFrom;
        }
        F.castleGuidePoint.x = route[F.castleGuideI][0]; F.castleGuidePoint.z = route[F.castleGuideI][1];
        if (inside && F.castleGuideI === route.length - 1 && Math.hypot(p.x - F.castleGuidePoint.x, p.z - F.castleGuidePoint.z) < 3
            && guideClear(rt, p, F.castleGuidePoint)) F.castleGuideArrived = true;
        // 道を外れた時は、いま通る区間へ戻る場所を示す。遠い角への斜めの近道を避ける。
        const a = route[F.castleGuideI - 1], b = route[F.castleGuideI];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const probe = F.castleGuideProbe;
        probe.x = a[0] + dx * t; probe.z = a[1] + dz * t;
        // 押し合いで通過済みの道へ落ちた時は、そこから戻れる口を探す。
        // 今の角だけを指すと、間の切岸を登ろうとして何分も止まる。
        let returnDistance = Math.hypot(p.x - probe.x, p.z - probe.z);
        // 道端から三歩以内でも、切岸や柵を挟めば直進できない。
        const blockedCorner = !F.castleGuideArrived && !guideClear(rt, p, F.castleGuidePoint);
        const detouring = blockedCorner && guideAround(rt, p, F.castleGuidePoint);
        let rejoined = false;
        // 道の上で次の角が塞がれただけなら、末尾の回り道で避ける。
        // 足元に近い通過済みの道へ戻すと、番所の脇で案内が前後し続ける。
        // 戻り口を探すのは、道幅の外か、今の道との間に柵・切岸がある時だけ。
        if (!F.castleGuideArrived && !detouring && blockedCorner && (returnDistance > INNER_HALF || !guideClear(rt, p, probe))) {
          let best = Infinity, rejoin = F.castleGuideI, rx = probe.x, rz = probe.z;
          // 打ち合いで先の道へ出た者も、歩いて届く区間へ戻す。
          // 通過済みの道だけを探すと、背後の切岸を登れず足元の印から動けなくなる。
          // 押し合いで先の曲輪へ出た時は、十三区間先より遠い道にも戻れる。
          // 直進できる点とその先の角だけを選ぶ。遠い区間は一度の距離計算で外す。
          const current = F.castleGuideI, last = route.length - 1;
          for (let i = 1; i <= last; i++) {
            const ra = route[i - 1], rb = route[i], vx = rb[0] - ra[0], vz = rb[1] - ra[1];
            const s = Math.max(0, Math.min(1, ((p.x - ra[0]) * vx + (p.z - ra[1]) * vz) / (vx * vx + vz * vz || 1)));
            if (Math.hypot(p.x - ra[0] - vx * s, p.z - ra[1] - vz * s) > Math.min(60, best)) continue;
            // 真横の一点が柵で塞がれていても、同じ道の口から戻れる。
            // 六歩以下の区間を一歩半ずつ調べ、入れ物は使い回す。
            const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) / 1.5));
            for (let k = -1; k <= n; k++) {
              const t = k < 0 ? s : k / n;
              probe.x = ra[0] + vx * t; probe.z = ra[1] + vz * t;
              const d = Math.hypot(p.x - probe.x, p.z - probe.z);
              // 11/19 クラウド 信貴山の持ち主（一時間）：本丸の段の道は「登って来た道＋下の曲輪から南口への道」をつないだ物で、同じ西の帯道を二度通る。
              //   戻り口を前後同じ重さで選ぶと、南口へ下る途中 (-48,-123) で三十区間前の登りの角へ戻され、下の曲輪の口まで北へ引き返した（act bot 05:49 本660〜684秒）。
              //   本丸の段では後ろの区間ほど重くし、近い数区間だけへ戻す
              const score = d + ((F.step === 4 || (K1224RB && F.step === 3.5)) && i < current ? (current - i) * 1.5 : Math.abs(i - current) * .1);
              if (d > 60 || score >= best || !guideClear(rt, p, probe)) continue;
              // 戻った点から道の次の角まで歩ける事も確かめる。
              // 足元だけ通れる行き止まりを選ぶと、同じ切岸を登り続ける。
              const end = F.castleGuideBend.goal;
              end.x = rb[0]; end.z = rb[1]; end.y = rt.world.heightAt(end.x, end.z);
              if (!guideClear(rt, probe, end)) continue;
              best = score; rejoin = i; rx = probe.x; rz = probe.z;
            }
          }
          if (best < Infinity) {
            probe.x = rx; probe.z = rz;
            F.castleGuideI = rejoin;
            F.castleGuidePoint.x = route[rejoin][0]; F.castleGuidePoint.z = route[rejoin][1];
            returnDistance = Math.hypot(p.x - rx, p.z - rz);
            rejoined = true;
          } else {
            // 戻れる口がなければ、元の角を残して近場の回り道を探す。
            probe.x = a[0] + dx * t; probe.z = a[1] + dz * t;
          }
        }
        // 道端で札が行き来しないよう、一度戻し始めたら中央近くまで案内を保つ。
        // 戻り口に着いたら次の角へ。塞がれた古い角の判定で足元を指し続けない。
        F.castleGuideReturning = !F.castleGuideArrived && !detouring && (blockedCorner || rejoined) && (rejoined || guideClear(rt, p, probe))
          && returnDistance > (F.castleGuideReturning || rejoined ? 1.2 : INNER_HALF);
        if (F.castleGuideReturning) { F.castleGuidePoint.x = probe.x; F.castleGuidePoint.z = probe.z; }
        F.castleGuideDetouring = detouring || !F.castleGuideArrived && guideAround(rt, p, F.castleGuidePoint);
        F.castleGuideLeaving = castleExitGuide(rt, F.castleGuidePoint);
        // 回り道も戻り口も見つからない時は、崖の向こうの角を進む印にしない。
        // 次の探索で歩ける道が見つかれば、自動で印を戻す。道順と終戦の時計は保つ。
        // 室内の階段は地面の道と別の床。外の崖判定で出口の案内を消さない。
        F.castleGuideBlocked = !F.castleGuideLeaving && !F.castleGuideArrived && !guideClear(rt, p, F.castleGuidePoint);
        // 11/6 fixc1845：本丸の西の帯道（-30,-127 の辺り）で▼が消えたまま一分余り立ち尽くし、七分半の諸口の決着で⑤が失敗になった（描いて遊んだ二回とも）。
        //   塞がれた同じ更新で、本人から歩いて届く道の角へ戻す。印を消して六秒待たせない。
        if (F.castleGuideBlocked) {
          let best = Infinity, bi = -1;
          for (let i = 1; i < route.length; i++) {
            probe.x = route[i][0]; probe.z = route[i][1];
            // 本丸へ戻る道は登り道と重なるため、古い角を選ぶと下の曲輪へ引き返す。
            const d = Math.hypot(p.x - probe.x, p.z - probe.z) - (i >= F.castleGuideI ? 4 : 0)
              + ((F.step === 4 || (K1224RB && F.step === 3.5)) && i < F.castleGuideI ? (F.castleGuideI - i) * 1.5 : 0);
            if (d < best && d < 50 && guideClear(rt, p, probe)) { best = d; bi = i; }
          }
          if (bi > 0) {
            F.castleGuideI = Math.max(bi, Math.min(F.castleGuideI, bi + 1));
            if (!guideClear(rt, p, { x: route[F.castleGuideI][0], z: route[F.castleGuideI][1] })) F.castleGuideI = bi;
            F.castleGuidePoint.x = route[F.castleGuideI][0]; F.castleGuidePoint.z = route[F.castleGuideI][1];
            F.castleGuideBlocked = false; F.castleGuideReturning = false;
          } else {
            // 11/18 クラウド k365-cloud-03：柵に囲まれた角（北尾根の下の曲輪の東 (-17,-178)）へ入ると、どの道の角へも直には歩けず、
            //   印が消えたまま本丸の段で七分止まった（act bot 1080秒失敗）。一歩外（3〜12m）の歩ける点で、そこから道の角へ歩ける所を一時の印にする。
            // 重い探しは一秒に一度だけ。探した一時の印は次の探しまで使う（道の角と一時の印の和が一番短い所）。
            const hop = F._hop || (F._hop = { x: 0, z: 0, ok: false }), q2 = F._hop2 || (F._hop2 = { x: 0, z: 0 }), c = F._hopC || (F._hopC = { x: 0, z: 0, y: 0 });
            if (!(F._hopT > rt.t)) {
              F._hopT = rt.t + 1; hop.ok = false;
              let bestH = Infinity;
              for (let r = 3; r <= 12; r += 3) for (let k = 0; k < 16; k++) {
                c.x = p.x + Math.cos(k * Math.PI / 8) * r; c.z = p.z + Math.sin(k * Math.PI / 8) * r;
                if (rt.world.walkable?.(c.x, c.z) === false) continue;
                // 柵の線の上に立つと（北尾根の曲輪（上）の柵 (3〜9,-171) の上で止まった）、どの向きも柵を跨ぐと出る。0.8m 踏み出した所から見る
                if (!guideClear(rt, p, c)) {
                  const k8 = 0.8 / r, sx = p.x + (c.x - p.x) * k8, sz = p.z + (c.z - p.z) * k8;
                  const sp = F._hopS || (F._hopS = { x: 0, z: 0, y: 0 }); sp.x = sx; sp.z = sz; sp.y = p.y;
                  if (!rt.player.canStep(p.x, p.z, sx, sz, p.y) || !guideClear(rt, sp, c)) continue;
                }
                c.y = rt.world.heightAt(c.x, c.z);
                for (let i = 1; i < route.length; i++) {
                  q2.x = route[i][0]; q2.z = route[i][1];
                  const d = r + Math.hypot(c.x - q2.x, c.z - q2.z);
                  if (d >= bestH || d - r > 30 || !guideClear(rt, c, q2)) continue;
                  bestH = d; hop.x = c.x; hop.z = c.z; hop.ok = true;
                }
              }
            }
            if (hop.ok) { F.castleGuidePoint.x = hop.x; F.castleGuidePoint.z = hop.z; F.castleGuideBlocked = false; F.castleGuideReturning = true; }
            else {
              // 11/18 クラウド 信貴山の持ち主：門が破れた後、本人が小勢と斬り合ううちに門の南の九十九折れ (-17,-21) まで下り、
              //   城内の道の角はどれも五十歩より遠いか切岸の向こうで、印が消えたまま段3.5で七百秒止まった（act bot 15:22 二回 1080秒）。
              //   登城道（九十九折れ）の上で、本人から歩いて届く一番門に近い点を一時の印にする。門に着けば城内の道へ戻る。
              const climb = climbPoints();
              for (let i = climb.length - 1; i >= 0; i--) {
                q2.x = climb[i][0]; q2.z = climb[i][1];
                if (Math.hypot(p.x - q2.x, p.z - q2.z) > 40 || !guideClear(rt, p, q2)) continue;
                F.castleGuidePoint.x = q2.x; F.castleGuidePoint.z = q2.z; F.castleGuideBlocked = false; F.castleGuideReturning = true;
                break;
              }
              // 11/18 クラウド 信貴山の持ち主：曲輪の段で本人が東へ退き、寺の側の道・東の尾根道 (55,-81)〜(92,-87) に出ると、
              //   城内の道の角も登城道も五十歩より遠く、印が消えたまま四百秒止まった（act bot 11/18 17:0x interior 時間切れ★★）。
              //   全ての道（ROUTES）を六歩ごとの点でつなぎ、本人から歩いて届く点から、城内の道の角か門まで道沿いに一番近い順をたどる。
              if (F.castleGuideBlocked) {
                const net = F._routeNet || (F._routeNet = (() => {
                  const pts = [], adj = [];
                  for (const r of ROUTES) {
                    let prev = -1;
                    for (let i = 0; i < r.pts.length; i++) {
                      const a2 = r.pts[i - 1] || r.pts[i], b2 = r.pts[i], n = i ? Math.max(1, Math.ceil(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / 6)) : 1;
                      for (let k = 1; k <= n; k++) {
                        pts.push([a2[0] + (b2[0] - a2[0]) * k / n, a2[1] + (b2[1] - a2[1]) * k / n]); adj.push([]);
                        const j = pts.length - 1;
                        if (prev >= 0) { adj[j].push(prev); adj[prev].push(j); }
                        prev = j;
                      }
                    }
                  }
                  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
                    if (!adj[i].includes(j) && Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 7) { adj[i].push(j); adj[j].push(i); }
                  return { pts, adj };
                })());
                const nav = F._routeNav || (F._routeNav = { x: 0, z: 0, ok: false, t: -1, key: null });
                if (!(nav.t > rt.t) || nav.key !== route) {
                  nav.t = rt.t + 1; nav.key = route; nav.ok = false;
                  const { pts, adj } = net, N = pts.length, dist = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1);
                  // 行き先：城内の道の角か門から四歩内の点（道沿いの距離を逆にたどる）
                  const goalPt = (q) => Math.hypot(q[0] - GATE.x, q[1] - GATE.z) < 4 || route.some((r) => Math.hypot(q[0] - r[0], q[1] - r[1]) < 4);
                  const open = [];
                  for (let i = 0; i < N; i++) if (goalPt(pts[i])) { dist[i] = 0; open.push(i); }
                  while (open.length) {
                    let bi = 0; for (let k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[bi]]) bi = k;
                    const i = open[bi]; open[bi] = open[open.length - 1]; open.pop();
                    for (const j of adj[i]) {
                      const d = dist[i] + Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
                      if (d < dist[j]) { if (dist[j] === Infinity) open.push(j); dist[j] = d; from[j] = i; }
                    }
                  }
                  let best = Infinity, bi = -1;
                  for (let i = 0; i < N; i++) {
                    if (dist[i] === Infinity) continue;
                    const d0 = Math.hypot(p.x - pts[i][0], p.z - pts[i][1]);
                    if (d0 > 45 || d0 + dist[i] >= best) continue;
                    q2.x = pts[i][0]; q2.z = pts[i][1];
                    if (!guideClear(rt, p, q2)) continue;
                    best = d0 + dist[i]; bi = i;
                  }
                  if (bi >= 0) {
                    // 歩いて届く限り、道沿いに先の点を指す（足元の点で止めない）
                    let k = bi;
                    for (let s = 0; s < 6 && from[k] >= 0; s++) {
                      q2.x = pts[from[k]][0]; q2.z = pts[from[k]][1];
                      if (Math.hypot(p.x - q2.x, p.z - q2.z) > 24 || !guideClear(rt, p, q2)) break;
                      k = from[k];
                    }
                    nav.x = pts[k][0]; nav.z = pts[k][1]; nav.ok = true;
                  }
                }
                if (nav.ok) { F.castleGuidePoint.x = nav.x; F.castleGuidePoint.z = nav.z; F.castleGuideBlocked = false; F.castleGuideReturning = true; }
              }
            }
          }
        }
        // 11/18 クラウド 信貴山の持ち主：門の南東の九十九折れの下 (27,-41) に下りた本人に、案内が門の内 (0,-72) を指したまま（間は歩けない切岸）、
        //   本人が三十秒より長く一歩も動けず段3.5で1080秒の負け（act bot 15:49）。門より南の登城道の上では、道の次の点を印にする
        // 11/19 クラウド 信貴山の持ち主：退き足で東の寺の前 (66,8) まで下りた本人に印が一つも無く（x<60 の外）、寺の印の前で百秒立った（act bot 01:29 段3.5 555秒）。東西百歩まで道へ戻す
        if (p.z > GATE.z + 7 && Math.abs(p.x) < 100 && p.z < 100 && !F.castleGuideLeaving) {
          const climb = climbPoints();
          let j = 0, bd = Infinity;
          for (let i = 0; i < climb.length; i++) { const d = Math.hypot(p.x - climb[i][0], p.z - climb[i][1]); if (d < bd) { bd = d; j = i; } }
          let k = Math.min(climb.length - 1, j + 1);
          // 11/18 クラウド 信貴山の持ち主：九十九折れの二つの折れの間の斜面 (27,-41) では、道の次の点 (33,-46) が切岸の上で歩いて届かず、
          //   「道へ戻る@33,-46」を指したまま六百秒止まった（act bot 21:09・3回に1回）。一秒に一度、門へ一番近い歩いて届く道の点（二十歩内）を探し、無ければ足元の一番近い点へ
          const cg = F._climbGo || (F._climbGo = { t: -1, k: -1 });
          if (!(cg.t > rt.t)) {
            cg.t = rt.t + 1; cg.k = -1;
            const q3 = F._climbQ || (F._climbQ = { x: 0, z: 0 });
            q3.x = climb[k][0]; q3.z = climb[k][1];
            // 11/21 クラウド 信貴山の持ち主（K582）：門の下の最後の折れの間 (14,-47)〜(27,-41) は緩い斜面で門まで歩いて届くのに、
            //   印が折れの角 (33,-46) を指し、本人が角へ回ってから戻る間に九十秒（act bot 11:23 214〜304秒）。門の近く（三十六歩内）では
            //   次の点より先に、門へ一番近い歩いて届く道の点（二十歩内）を選ぶ
            // 12/05 20:4x クラウド 信貴山の持ち主（K582 城内の段の長さ）：土橋の段で脇の組を追って門の南東 (38,-28) まで下りた本人に、印が九十九折れを
            //   下の (34,-16)→(18,-19)→(-16,-26) と全部回らせ、城内の段が二百六十秒（act bot 携帯 描かず 2036 の243〜351秒）。門の四十六歩内まで、門へ近い歩いて届く道の点を先に選ぶ
            const nearGate = p.z < GATE.z + 46;
            const nextOk = guideClear(rt, p, q3);
            if (nearGate || !nextOk) {
              for (let i = climb.length - 1; i > (nextOk ? k : -1); i--) {
                q3.x = climb[i][0]; q3.z = climb[i][1];
                if (Math.hypot(p.x - q3.x, p.z - q3.z) > 20 || !guideClear(rt, p, q3)) continue;
                cg.k = i; break;
              }
              if (cg.k < 0 && !nextOk) cg.k = j;
            }
          }
          if (cg.k >= 0) k = cg.k;
          F.castleGuidePoint.x = climb[k][0]; F.castleGuidePoint.z = climb[k][1]; F.castleGuideBlocked = false; F.castleGuideReturning = true;
        }
        // 11/18 クラウド 信貴山の持ち主：本人が西の斜面の窪み (-76,-88) へ下り、城内の道・登城道・道の網のどこへも歩いて届かず、
        //   印が消えたまま段3.5で七百秒止まって時間切れ（act bot 21:35・討ち取り8）。印の消えた所で四十秒、二歩も動けず、
        //   十二歩内に生きた敵がいなければ、近い道の網の点（歩ける所）へ本人を移す（窪みからは自分で出られない）
        {
          const sk = F._sgPStk || (F._sgPStk = { x: p.x, z: p.z, t: rt.t });
          // 11/19 クラウド 信貴山の持ち主：登城道の東の斜面 (29,-10) で印「道へ戻る@34,-16」が六歩先に出たまま一歩も寄れず、敵もいないのに六百秒止まって1080秒の負け（act bot 01:40）。
          //   11/19 同じ見張りが、本丸の脇 (-12,-117) で印が消えたまま三百秒止まっても効かなかった（act bot 01:46・天主の中の久秀の守り＝高さ違い・柵越しを敵に数えていた）。打ちかかれる敵だけを数える
          //   印が「道へ戻る」の時も、三歩の輪から出ずに六十秒経ち十二歩内に敵がいなければ、近い城内の道の点へ移す
          // 11/21 クラウド 信貴山の持ち主（K582 携帯の見なし・せっかち 07:41）：門の外の東 (26,-42) の「道へ戻る」の印の前で六十秒立ち止まり、城内の段が266→600秒。
          //   「道へ戻る」で動けない時は三十秒で移す（印の消えた所の四十秒より短く。敵が十二歩内にいる間は移さないのは同じ）
          const stuckR = F.castleGuideReturning && !F.castleGuideBlocked;
          // 12/24 09時 クラウド 信貴山の持ち主（act bot 携帯 0913・0926・0747-2：段4 で門の外の東 (55,-61) から印「道へ戻る」(72,-22) を押し、
          //   回り込みの揺れで三歩の輪を出入りして三十秒が数わらず、九十〜三百秒止まった）。「道へ戻る」の間は印へ二歩近づいた時だけ数え直す（?k1224sr=0 で前）
          const gq = F.castleGuidePoint, gqd = stuckR && gq ? Math.hypot(gq.x - p.x, gq.z - p.z) : 0;
          const srOn = K1224SR && stuckR && gq;
          if (!(F.castleGuideBlocked || stuckR) || (srOn ? !(gqd > (sk.best ?? Infinity) - 2) : Math.hypot(p.x - sk.x, p.z - sk.z) > (stuckR ? 3 : 2))) { sk.x = p.x; sk.z = p.z; sk.t = rt.t; sk.best = srOn ? gqd : Infinity; }
          else if (rt.t - sk.t > (stuckR ? 30 : 40) && !rt.army.units.some((u) => u.team !== rt.player.u.team && siegeFighter(u) && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12 && localClear(rt.army, p, u.pos, true))) {
            let best = null, bd = Infinity;
            for (const r of ROUTES) for (const q of r.pts) {
              const d = Math.hypot(q[0] - p.x, q[1] - p.z);
              if (d < bd && d > 3 && rt.world.walkable?.(q[0], q[1]) !== false) { bd = d; best = q; }
            }
            //   運ぶ先も、近い道の点（東の尾根道の口 (57,-60)＝また止まる所）でなく、その「道へ戻る」の印の道の点にする
            if (srOn && gqd > 6 && rt.world.walkable?.(gq.x, gq.z) !== false) best = [gq.x, gq.z];
            if (best) {
              const pu = rt.player.u, Wd = rt.world;
              sk.t = rt.t;   // K667：遠い時は一コマで飛ばさず数秒かけて運ぶ（sgGlide）
              sgGlide(rt, best[0], best[1], () => { pu.pos.set(best[0], Wd.heightAt(best[0], best[1]), best[1]); pu.mesh?.position.copy(pu.pos);
                pu.moveTo = null; F.castleGuideBlocked = false; sk.x = best[0]; sk.z = best[1]; sk.t = rt.t; });
            }
          }
        }
        // 12/29 K1756-90（中学生の遊び手・本丸の段 212→951秒）：西の帯道の脇の下段 (-38,-146) で、回り道の印と「道へ戻る」の印が足元の二〜八歩で入れ替わり続け、
        //   上の見張りは印が替わるたびに数え直して一度も効かなかった。印の種類でなく「十二m の輪から四十五秒出ていない・まだ曲輪の口に着いていない・十二m 内に打ちかかれる敵がいない」で数え、
        //   一番近い本丸への道の角へ運ぶ（運び方は上と同じ sgGlide）。?k1756sg=0 で前
        if (K1756SG && !inside && !F.castleGuideArrived && !F.castleGuideLeaving) {
          const rk = F._sgRing || (F._sgRing = { x: p.x, z: p.z, t: rt.t });
          if (Math.hypot(p.x - rk.x, p.z - rk.z) > 12) { rk.x = p.x; rk.z = p.z; rk.t = rt.t; }
          else if (rt.t - rk.t > 45 && rt.t >= (rk.next || 0)) {
            rk.next = rt.t + 2;
            if (!rt.army.units.some((u) => u.team !== rt.player.u.team && siegeFighter(u) && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12 && localClear(rt.army, p, u.pos, true))) {
              let bi = -1, bd = 40;
              for (let i = 1; i < route.length; i++) {
                const d = Math.hypot(route[i][0] - p.x, route[i][1] - p.z) + (F.step === 4 ? -i * 0.6 : Math.abs(i - F.castleGuideI) * 0.1);
                if (d < bd && rt.world.walkable?.(route[i][0], route[i][1]) !== false) { bd = d; bi = i; }
              }
              if (bi > 0) {
                const pu = rt.player.u, bx = route[bi][0], bz = route[bi][1];
                rk.t = rt.t; F._sgRingN = (F._sgRingN || 0) + 1;
                sgGlide(rt, bx, bz, () => { pu.pos.set(bx, rt.world.heightAt(bx, bz), bz); pu.mesh?.position.copy(pu.pos); pu.moveTo = null;
                  F.castleGuideI = bi; F.castleGuideReturning = false; F.castleGuideBlocked = false; F.castleGuideBend.active = false; rk.x = bx; rk.z = bz; rk.t = rt.t; });
              }
            }
          }
        } else if (F._sgRing) F._sgRing.t = rt.t;
        // 11/18 クラウド 信貴山の持ち主：九十九折れの間の斜面 (27,-41) で、印「道へ戻る」(33,-46) が塞がれず八歩先に見えるのに、
        //   本人が押し続けても一歩も上がれず、段3.5で五百五十秒止まって1080秒の負け（act bot 22:51・f58f47c41 の後も）。
        //   印が三歩より遠く、本人が向きを押したまま二十五秒、一歩半も動けず、六歩内に生きた敵がいなければ、印の足場へ上げる
        {
          const gp = F.castleGuidePoint, pl = rt.player;
          const sp = F._sgPush || (F._sgPush = { x: p.x, z: p.z, t: rt.t });
          const pushing = Math.abs(pl.inX || 0) + Math.abs(pl.inZ || 0) > 0.3;
          // 11/19 クラウド 信貴山の持ち主：同じ所 (26〜27,-41) で本人が小刻みに揺れて一歩半の輪を出入りし、近くに逃げる新手が二人残って、
          //   この見張りが一度も効かずに四百七十秒止まった（act bot 11/19 00:43 interior 時間切れ）。揺れでなく「印へ一歩も近づかない」で数え、逃げる敵は数えない
          const gd = gp ? Math.hypot(gp.x - p.x, gp.z - p.z) : 0;
          if (!gp || F.castleGuideBlocked || !pushing || gd < 3 || gp.x !== sp.gx || gp.z !== sp.gz || gd < sp.best - 1) { sp.x = p.x; sp.z = p.z; sp.t = rt.t; sp.best = gd; sp.gx = gp?.x; sp.gz = gp?.z; }
          else if (rt.t - sp.t > 25 && rt.world.walkable?.(gp.x, gp.z) !== false &&
            !rt.army.units.some((u) => u.alive && !u.gone && !u.fleeing && u.team !== pl.u.team && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 6)) {
            const pu = pl.u, Wd = rt.world;
            sp.t = rt.t;   // K667：遠い時は一コマで飛ばさず数秒かけて運ぶ（sgGlide）
            { const gx = gp.x, gz = gp.z; sgGlide(rt, gx, gz, () => { pu.pos.set(gx, Wd.heightAt(gx, gz), gz); pu.mesh?.position.copy(pu.pos);
              pu.moveTo = null; sp.x = gx; sp.z = gz; sp.t = rt.t; }); }
          }
        }
        if (!F.paceEnjou) rt.objProgress('main', F.castleGuideLeaving ? rt.player.u.nakaLevel > 0 ? '下り階段の印へ。下の階から戸口へ戻れ' : F.castleExit.through ? '戸口を抜け、踏み段から道へ戻れ' : '戸口の内側の印へ。壁を回って外へ戻れ'
          : F.castleGuideDetouring ? '建物や柵を回り、印から尾根道へ進め'
          : (F.castleGuideReturning || !rt.world.onRoad(p.x, p.z)) && !inside ? '崖を登らず、道の印へ戻れ。そこから尾根道を進め'
          : zone.owner === ZONE_STATE.FRIEND ? F.step === 4 ? !inside ? '本丸を取った。南口の印で先手と守れ' : '先手と南口を守り、残る敵を退けよ' : '味方が曲輪を取った。道の印から本丸の南口へ'
          : zone.enemies > 0 ? !inside ? F.step === 4 ? '西の道から本丸の南口へ。敵を退けよ' : '道の印から曲輪の入口へ。敵を退けよ' : F.step === 4 ? '先手と本丸の敵を討て' : '先手と曲輪の敵を討て'
          : !inside ? F.step === 4 ? '敵は退いた。道の印から本丸の南口へ' : '敵は退いた。道の印から曲輪の入口へ'
          : zone.friends < zone.need ? `先手と入口へ集まれ（味方 ${zone.friends}／${zone.need}人）`
          : rt.t < zone.quietUntil ? `先手と入口を守れ。あと${Math.ceil(zone.quietUntil - rt.t)}秒で確保を始める`
          : `敵は退いた。あと${Math.max(0, Math.ceil(zone.hold - zone.holdT))}秒、${F.step === 4 ? '本丸の南口' : '北尾根の下の曲輪'}を守れ`);
      }
      if (F.step === 3) {
        rt.objProgress('main', sightPoint(rt, GATE) ? gateWord(F.gate) : '門の正面へ回れ。柵の脇からは打てない');
      }
    }
    // 11/5 専門家の目（二5）：自分が掛矢を振らずに見ていると、打ち手だけでは門が割れず、先手が尽きて退き太鼓で負けた。
    //   十月五日の飯田基次の打って出のように、門前に寄せが長く張り付けば城兵の方から木戸を開いて打ち手を討ちに出る。
    // 12/05 クラウド 信貴山の持ち主（K582 一戦の長さ）：act bot 0441・0441-2 で門を打つ段が二度とも六十秒の刻いっぱい（138→198秒・83→198秒の段2）。刻を四十五秒に
    // 12/05 21:0x クラウド 信貴山の持ち主（K582 一戦が 548〜600秒で4〜7分を越える）：門を打つ段は act bot 九本とも四十五秒の刻で門が破れていた（木戸脇の印の段と合わせて段2が毎回百秒）。刻を三十五秒に
    // 12/11 kaito_play_1211 の17（何もしないのに済む任務）：印へ歩くだけの通しで、掛矢を一度も振らずに三十五秒の刻で門が開いた。
    //   本人が掛矢を二度振るまでは刻でも打ち手の手でも開かない（二十五秒ごとに組頭が促す）。九十秒 振らなければ前の通り城兵の方から開く（門へ着けない人を止めない）。?k1211s=0 で前
    if (K1211S && F.step === 3 && !F.ending && F.gate.alive && (F.ramHits || 0) < 2 && rt.t - F.stepT < 90) {
      if (rt.t - F.stepT > 20 && rt.t >= (F.ramSayT || 0)) { F.ramSayT = rt.t + 25; rt.say('組頭', '門の正面で掛矢を振れ！　打ち手に手を貸せ！', 3.5); }
    } else
    if (F.step === 3 && !F.ending && rt.t - F.stepT > 35 && F.gate.alive) this.sallyOut(rt);
    // 11/19 クラウド k365-cloud-03（司令塔：段4の長さの①。act bot 3回とも、本人が門の東の外 (12〜51,-33〜-75) で新手と本人を狙う小勢に
    //   寄られて命23〜44まで削られ、手当てに百三十秒下がった。味方の組はみな門の内へ進み、二十歩内に助けがいなかった）：
    //   土橋と付け入りの後の段で、本人が門の四十五歩内で三人以上に寄られている間は、門を破る組を本人の所へ寄せて一緒に斬り合わせる（敵は触らない）
    if ((F.step === 3.2 || F.step === 3.5) && !F.ending && !gone(F.ram) && (F._ramGuardT = (F._ramGuardT || 0) - dt) <= 0) {
      F._ramGuardT = 1;
      const P = rt.player.u;
      let foes = 0;
      if (P.alive && !P.naka && Math.hypot(P.pos.x - GATE.x, P.pos.z - GATE.z) < 45) {
        for (const u of rt.army.units) if (u.alive && !u.fleeing && !u.woundOut && !u.isStruct && u.team !== P.team &&
          Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 10 && Math.abs(u.pos.y - P.pos.y) < 3) foes++;
      }
      if (foes >= 3) {
        F._ramGuard = true; F.ram.order = 'attack'; F.ram.path = null; F.ram.onArrive = null; F.ram.marching = false;
        F.ram.anchor.x = P.pos.x; F.ram.anchor.z = P.pos.z; F.ram.aggro = 16; F.ram.seekRange = 18;
      } else if (F._ramGuard && foes === 0) {
        F._ramGuard = false; F.ram.order = 'hold'; F.ram.aggro = 12; F.ram.seekRange = 16; F.ram.anchor.x = GATE.x - 8; F.ram.anchor.z = GATE.z - 6;   // 門の内の持ち場へ戻す
      }
    }
    if (F.step === 3.2 && !F.ending) {
      // 11/5 bot：門の内の弓の後ろで詰まった数人が出て来ないまま、土橋の段が四分余り続いた。
      //   四十秒を過ぎたら、門の外へ打って出た兵だけを数える（門の内に残る兵は付け入りで曲輪へ退く）。
      let n = 0;
      const late = rt.t - F.stepT > 40;
      // 倒れた者や捕らえられた備を残敵に数え、付け入りを止めない。
      for (const u of F.sally.units) if (siegeFighter(u) && (!late || u.pos.z > GATE.z - 2)) n++;
      rt.objProgress('main', `打って出た松永勢　残り${n}人`);
      // 門外に残った兵が道脇で詰まっても、迎撃を無期限に続けない。
      // 本人が土橋の地上で二分迎えた時は、残兵も既存の退路で曲輪へ下がる。
      // 遠くで待つだけ・上階や切岸の下にいる間は、迎撃した時間に数えない。
      const p = rt.player.u;
      const atBridge = !p.naka && Math.hypot(p.pos.x - GATE.x, p.pos.z - (GATE.z + 6)) < 24 &&
        Math.abs(p.pos.y - rt.world.heightAt(p.pos.x, p.pos.z)) <= 2.5;
      F.sallyHoldT = atBridge ? (F.sallyHoldT || 0) + dt : 0;
      if (atBridge) F.sallyVisited = true;
      // 土橋の脇で打って出た兵と戦った場合も迎撃を認める。
      // 地上で討ち取るか、脇で実際に打って出の兵に狙われている時も迎撃とする。
      if (!F.sallyVisited && !p.naka && Math.abs(p.pos.y - rt.world.heightAt(p.pos.x, p.pos.z)) <= 2.5 &&
          Math.hypot(p.pos.x - GATE.x, p.pos.z - (GATE.z + 6)) < 40 &&
          F.sally.units.some((u) => siegeFighter(u) && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 12 &&
            Math.abs(u.pos.y - p.pos.y) < 3 && (rt.stats.kills > (F.sallyKills0 ?? 0) || u.target === p))) F.sallyVisited = true;
      // 11/18 クラウド k365-26：本人が土橋を外れて (34,-33) の斜面で詰まり、③が八百秒続いて1080秒の時間切れ（act bot）。四分で残兵は曲輪へ退く
      // 11/19 クラウド 信貴山の持ち主（一時間）：土橋の段が105秒・本人の討ち取り0で、戦が729秒に延びた（act bot 04:24）。土橋で七十秒迎えたら・段が百五十秒を過ぎたら付け入りへ
      // 11/19 クラウド k365-cloud-03（cloud-29 の見回り：土橋の段が28秒で付け入りへ進み、本人は脇の組と斬り合う前に段が終わって討ち取り0）：
      //   残りが少ないだけで進むのは、本人がこの段で一人討った後か、二十秒たった後
      // 12/23 21時 クラウド 信貴山の持ち主（K306・kaito 12/06「任務は本人がやらないと進まない」）：本人が討たないまま二十秒で進んでいた。討たない時は四十五秒まで待つ（?k1223sl=0 で前）
      const fought0 = rt.stats.kills > (F.sallyKills0 ?? 0) || rt.t - F.stepT >= (K1223SL ? 45 : 20);
      // 12/26 11時 クラウド 信貴山の持ち主（K1497「達成しやすいと離脱される」・act bot 携帯 描かず THREE_LOCAL --speed=4 1036：土橋の段が106→135秒の二十九秒・本人の討1 で
      //   残りが三割を割って付け入りへ進み、段2〜4 の〔済〕が四十六秒に三つ並んだ）：「残りが少ない」で進むのは本人がこの段で三人討った後か、四十五秒たった後か、残り0（?k1226sk=0 で前）
      const fought = K1226SK ? rt.stats.kills - (F.sallyKills0 ?? 0) >= 3 || rt.t - F.stepT >= 45 || n === 0 : fought0;
      // 11/21 17:3x クラウド 信貴山の持ち主（K582・せっかち 17:25 600秒で切り上げ・土橋の段 113秒）：一つの戦は4〜7分。土橋で五十秒迎えたら・段が百十秒を過ぎたら付け入りへ
      // 12/05 20:4x クラウド 信貴山の持ち主（K582 一戦の長さ）：打って出た兵が門の口 (0,-67) で味方と押し合ったまま門の外へ出ず「残り20/21」のまま、
      //   本人は門の東の斜面 (31,-53)（土橋から三十二歩・数えの外）で脇の組と斬り合い、土橋の段が百十秒の縛りまで続いた（act bot 携帯 描かず 2026・2036 の二本／四本）。縛りを八十秒に
      // 残兵の退却は本人が土橋へ来てから。遠くで待つだけで任務を果たさない。
      // 12/24 06:50 UTC クラウド 信貴山の持ち主（K306 段3 の討ち取り0・act bot 携帯 描かず 0631-2：本人は始めの三十秒を木戸の弓へ向かい、
      //   四十五秒目に木戸脇の控えと斬り合い始めた五秒後、土橋で五十秒迎えた縛りで「生12」のまま付け入りへ進んだ）：本人がこの段でまだ討たない間は、
      //   十五秒目に打って出た兵を本人へ向け、縛りを七十五秒・百秒に延ばす（討てば前のまま。?k1224sh=0 で前）
      const noKill = K1224SH && !(rt.stats.kills > (F.sallyKills0 ?? 0));
      if (noKill && !F.sallyFocusPK && rt.t - F.stepT > 15) {
        F.sallyFocusPK = true; F.sally.focus = p; F.sally.seekRange = Math.max(F.sally.seekRange || 0, 40); F.sally.aggro = Math.max(F.sally.aggro || 0, 30);
        for (const u of F.sally.units) if (siegeFighter(u) && !u.fleeing && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 40) { u.aiT = 0; u.target = p; }
      }
      // 12/26 14時 クラウド 信貴山の持ち主（K1497・act bot 携帯 描かず --speed=4 1339：段3 148→193秒 討1＝残りが三割を割った後、味方が打って出を討ち尽くし本人の斬る相手が無いまま四十五秒の時限で進んだ）：
      //   本人がこの段で三人討つまでは、打って出の残りが半分を割ったら残りを本人でない者の刃に十倍・矢玉に四倍固くする（本人の刃はそのまま・数と置き場は同じ。三人討てば元の三倍へ。?k1226yz=0 で前）
      if (K1226YZ && F.sally) {
        const mine = rt.stats.kills - (F.sallyKills0 ?? 0);
        const want = mine < 3 && n <= Math.ceil((F.sallyN || 0) * 0.5);
        // 12/26 15時半 クラウド 信貴山の持ち主（act bot 携帯 描かず --speed=4 1532：段3 78→148秒 討0＝本人が木戸脇の控えと斬り合う間に、打って出が「生9」のまま
        //   百二十三〜百三十八秒に崩れて背を向け（gone＝routed）、残り0 と見なされ七十秒で付け入りへ進んだ）：本人がこの段で三人討つまでは打って出を崩れさせない（noRout。三人討てば元へ。?k1226nr=0 で前）
        if (K1226NR) { if (mine < 3 && !F.sally.routed) { if (!F.sallyNR) { F.sallyNR = true; F.sally._nrPrev = !!F.sally.noRout; } F.sally.noRout = true; } else if (F.sallyNR && mine >= 3) { F.sallyNR = false; if (!F.sally.retreatOnly) F.sally.noRout = F.sally._nrPrev; } }
        if (want && !F.sallyYZ) { F.sallyYZ = true; F.sally.defMultNpc = 10; F.sally.missileCover = 4; }
        else if (!want && F.sallyYZ && mine >= 3) { F.sallyYZ = false; F.sally.defMultNpc = K1223SL ? 3 : 0; F.sally.missileCover = 0; }
      }
      // 12/27 02時 クラウド 信貴山の持ち主（K1497・act bot 携帯 描かず THREE_LOCAL --speed=4 0156：段3 94→139秒 討1＝本人が一人討った後、四十五秒の時限で
      //   残り6（三割を割る）と見なして付け入りへ進んだ。124秒には打って出と0m で斬り合っていた）：本人がこの段で三人に届かない間は、討0 と同じく
      //   七十秒・土橋で七十五秒・縛り百秒まで待つ（三人討てば前のまま。打って出の数・強さ・置き場は同じ。?k1227sk3=0 で前・紙 docs/specs/shigisan_sk3_1227.md）
      const few = noKill || (K1227SK3 && rt.stats.kills - (F.sallyKills0 ?? 0) < 3);
      const fought2 = fought && !(few && rt.t - F.stepT < 70);   // 0639：四十五秒で残りを門の内の者を数えず三割と見なして進んだ（討0）→本人が討たない間は七十秒まで
      if (F.sallyVisited && ((fought2 && n <= Math.max(3, Math.round(F.sallyN * 0.3))) || F.sallyHoldT >= (few ? 75 : 50) || rt.t - F.stepT > (few ? 100 : 80))) this.tsukeiri(rt);
    }
    // 先手の消耗だけで本人の任務を失敗にしない。時間で城取りも済ませず、各持ち場の条件を保つ。
    let ready = 0;
    for (const q of F.oda) for (const u of q.units) if (u.alive && !u.fleeing && !u.woundOut) ready++;
    const exhausted = F.step >= 1 && ready < (F.step >= 3.5 ? 1 : 5);
    if (!F.ending && exhausted && !F.assaultLossSaid) {
      F.assaultLossSaid = true;
      rt.say('使番', '筒井の先手が減っております！　尾根道の敵を警戒せよ！', 5);
    }
    if (F.step >= 3.5 && F.SZ) {
      // 先手が全員倒れた後は、来ない二人目を待たない。
      // 本人による地上の占拠・残敵排除・八秒の確保と終幕の守りは省かない。
      const shu = F.SZ.byId.shu, player = rt.player.u;
      // 遠くで生き残った先手を待ち続けない。本人が地上の持ち場に立ち、守兵を払って待った時だけ一人で確保できる。
      const aloneAtShu = F.step === 4 && !player.naka && shu.test(player.pos.x, player.pos.z) &&
        Math.abs(player.pos.y - rt.world.heightAt(player.pos.x, player.pos.z)) <= 2.5 &&
        shu.enemies === 0 && shu.friends < 2;
      F.shuAloneT = aloneAtShu ? (F.shuAloneT || 0) + dt : 0;
      shu.need = ready > 0 && F.shuAloneT < 20 ? 2 : 1;
      F.SZ.tick(dt);
      const s = F.SZ.byId;
      // 南口でも、遠くの守兵が柵や切岸で立ち往生すると制圧が終わらない。
      // 本人が持ち場に着いた後、近づけず傷も受けない無名の守兵だけを退かせる。
      if (F.step === 4 && honmaruAtPost(rt) && rt.t >= (F.shuStallCheckAt || 0)) {
        F.shuStallCheckAt = rt.t + 1;
        const p = player.pos;
        for (const u of rt.army.units) {
          if (u.team === player.team || !siegeFighter(u) || u.name || u.perch || !shu.test(u.pos.x, u.pos.z) ||
              Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= 8) {
            u._sgShuStall = null; continue;
          }
          const dist = Math.hypot(u.pos.x - p.x, u.pos.z - p.z), prev = u._sgShuStall;
          if (!prev || dist < prev.dist - 3 || u.hp < prev.hp) u._sgShuStall = { dist, hp: u.hp, t: rt.t };
          else if (rt.t - prev.t >= 30) {
            u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0;
            u.moraleFleeDir = { x: 0, z: -1 }; u._sgShuStall = null;
          }
        }
      }
      // 口から届かない残兵が動かず、下の曲輪の確保だけを止め続けないようにする。
      // 本人が口に着いた後も戦える近くの敵は残し、離れた場所か壁の向こうで止まった兵だけ退く。
      if (F.step === 3.5 && !F.lowerTaken && rt.t >= (F.lowerStallCheckAt || 0)) {
        // 停滞は三十秒で判定するため、全兵の走査は一秒ごとで足りる。
        F.lowerStallCheckAt = rt.t + 1;
        const p = player.pos, mx = RIDGE1.x, mz = RIDGE1.z + RIDGE1.r;
        const atMouth = !player.naka && Math.abs(p.y - rt.world.heightAt(p.x, p.z)) <= 2.5 &&
          Math.hypot(p.x - mx, p.z - mz) < 22 && Math.abs(p.y - rt.world.heightAt(mx, mz)) < 8;
        // 帯道で守兵を待つ場合も、柵の向こうで立ち往生した兵を見張る。
        const atBelt = !player.naka && Math.abs(p.y - rt.world.heightAt(p.x, p.z)) <= 2.5 &&
          Math.hypot(p.x - mx, p.z - mz) < 52 && p.x > -56 && p.x < -36 && p.z > -176 && p.z < -126;
        // 12/12 09時 クラウド 信貴山の持ち主（K175・act bot 携帯 0842-2）：本人が帯道の印「曲輪へ続く尾根道」(-42,-153) に着いても、柵の奥で刃の届かない
        //   木戸脇の控えが三十秒の見張りの間残り、十七秒なにも起きず段5へ（406→423秒）。帯道では刃の届かない残兵は十二秒で退き、着いた時に組頭が一言（?k1212bt=0 で前）
        if (K1212BT && atBelt && !F.lowerBeltSay && s.ridge1.enemies > 0) {
          F.lowerBeltSay = true;
          rt.say('組頭', '敵は柵の奥じゃ！　曲輪の入口を押し開けよ！', 3.5);
        }
        for (const u of rt.army.units) {
          if ((!atMouth && !atBelt) || u.team === player.team || !siegeFighter(u) || u.name || u.perch || !s.ridge1.test(u.pos.x, u.pos.z)) {
            u._sgLowerStall = null; continue;
          }
          // 切岸の上下で平面上は近くても、刃が届かない守兵は停滞を見張る。
          const blocked = Math.abs(u.pos.y - p.y) >= 3 || rt.army.wallBetween(p, -1, u.pos);
          const distant = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 18 || blocked;
          const mouthDist = Math.hypot(u.pos.x - mx, u.pos.z - mz);
          const prev = u._sgLowerStall;
          // 12/24 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0747-2 の〔失〕：本人が曲輪の口 (-33,-191) で六m 先の「本丸の南口の守り」の侍（構え・命75）へ
          //   五百秒撃ち続けても命が減らず、曲輪の残り1のまま千三百八十秒）：近くても四十五秒命の減らない守兵は退く（?k1224ls=0 で前）
          if (!distant && K1224LS) {
            if (!prev || u.hp < prev.hp || prev.near !== 1) u._sgLowerStall = { dist: mouthDist, hp: u.hp, t: rt.t, near: 1 };
            else if (rt.t - prev.t >= 45) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; u.moraleFleeDir = { x: 0, z: -1 }; u._sgLowerStall = null; }
          } else if (!distant) u._sgLowerStall = null;
          // 柵沿いを往復するだけでは口へ近づけない。口への前進か被弾で待ち時間を更新する。
          else if (!prev || prev.near || u.hp < prev.hp || (!blocked && mouthDist < prev.dist - 3)) {
            u._sgLowerStall = { dist: mouthDist, hp: u.hp, t: rt.t };
          } else if (rt.t - prev.t >= (K1212BT && atBelt && blocked ? 12 : 30)) {
            u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0;
            u.moraleFleeDir = { x: 0, z: -1 }; u._sgLowerStall = null;
          }
        }
      }
      // 味方が先に取った曲輪にも、本人の到着後に達成を付ける。
      if (F.step === 3.5 && !F.lowerTaken && s.ridge1.owner === ZONE_STATE.FRIEND) this.onZoneFall(rt, 'ridge1');
      // 11/18 クラウド 一時間の持ち主：味方の先手が尽きると曲輪に入る味方がいず、守りを討ち尽くしても敵のままだった。
      //   本人が口の二十二歩内（同じ高さ・八歩差まで）で、曲輪に守りが一人も残らず八秒たてば、本人の手で取ったとする
      //   （act bot 08:36：守り0のまま口の二十歩手前で斬り合い、六十六秒そこで止まった）
      if (F.step === 3.5 && !F.lowerTaken && s.ridge1.enemies === 0) {
        const pp = rt.player.u.pos, mx = RIDGE1.x, mz = RIDGE1.z + RIDGE1.r;
        const nearMouth = !rt.player.u.naka && Math.abs(pp.y - rt.world.heightAt(pp.x, pp.z)) <= 2.5 &&
          Math.hypot(pp.x - mx, pp.z - mz) < 22 && Math.abs(pp.y - rt.world.heightAt(mx, mz)) < 8;
        F.lowerEmptyT = nearMouth ? (F.lowerEmptyT || 0) + dt : 0;
        if (F.lowerEmptyT >= 8) this.onZoneFall(rt, 'ridge1', true);
        // 12/05 13:5x クラウド 信貴山の持ち主（K582 一戦の長さ）：曲輪の守りが尽きた後も、本人は帯道 (-48,-130) から口 (-33,-184) まで登り、
        //   着いた途端に本丸の段になって同じ帯道を下り直していた（act bot 携帯 1339：412秒 (-48,-130)→436秒 口→472秒 (-48,-132)・敵0の往復五十秒）。
        //   守りが一人も残らず、本人が口への帯道（口の五十二歩内）に三秒いれば、そこで取ったとし、本丸へはその場から戻す
        else if (!rt.player.u.naka && Math.abs(pp.y - rt.world.heightAt(pp.x, pp.z)) <= 2.5 && Math.hypot(pp.x - mx, pp.z - mz) < 52 &&
          pp.x > -56 && pp.x < -36 && pp.z > -176 && pp.z < -126) {
          F.lowerFarT = (F.lowerFarT || 0) + dt;
          if (F.lowerFarT >= 3) { F.lowerFar = true; this.onZoneFall(rt, 'ridge1', true); }
        } else F.lowerFarT = 0;
      } else { F.lowerEmptyT = 0; F.lowerFarT = 0; }
      if (F.step === 3.5) {
        const z = s.ridge1;
        // 11/6 fixc1429：本人が曲輪の口へ歩いて行く間は数えない（着いた途端に「別の先手が道を開いた」で④が済み、曲輪で一度も戦わずに本丸へ戻されていた）
        const pp = rt.player.u.pos, far = Math.hypot(pp.x - RIDGE1.x, pp.z - RIDGE1.z - RIDGE1.r) > 30;
        // 11/6 fixc2137：曲輪の守りが持ち場で槍を立てたまま動かず、着いた本人と先手が一度も当たらずに「別の先手が道を開いた」で済んでいた（描いて遊んだ 182〜209 秒）。
        //   寄せ手が口へ四十歩まで来たら、下の曲輪の兵と退いて来た打って出の兵が槍をそろえて口へ出て来る（九2・一3）。
        if (!F.rg1Out && Math.hypot(pp.x - RIDGE1.x, pp.z - RIDGE1.z - RIDGE1.r) < 40) {
          F.rg1Out = true;
          // 付け入りで退く兵は曲輪へ着いてから反撃する。門前で退きの行軍を取り消さない。
          for (const g of [F.rg1, F.sally]) if (!gone(g) && !g.retreatOnly) {
            g.noAI = false; g.fixed = false; g.retreatOnly = false; g.ambush = false;
            g.anchor = { x: RIDGE1.x, z: RIDGE1.z + RIDGE1.r }; g.order = 'attack'; g.formation = 'yari'; g.seekRange = 30; g.aggro = 24;
            for (const u of g.units) { u.aiT = 0; u.target = null; }
          }
        }
        // 11/18 クラウド k365-26：本人が曲輪の手前 (-22,-142) で次々来る兵と七百五十秒斬り合い、曲輪へ入れず1080秒の時間切れ（act bot 討ち取り21）。
        //   曲輪の段が五分を過ぎたら、本人の四十歩内の名の無い敵は曲輪の奥へ退く（曲輪の確保は本人が入るまで省かない）
        // 11/19 クラウド 信貴山の持ち主：崩れが一度きりだと、後から来た新手（敵24〜45人）が門の内 (-19,-72) で本人を囲み、
        //   本人が退きと斬り合いを繰り返して八百秒曲輪へ進めず1080秒の時間切れ（act bot 11/19 00:32・00:55 interior）。九十秒ごとに繰り返す
        // 11/19 クラウド 信貴山の持ち主（一時間）：この段だけで371秒（act bot 03:22 233→604秒・戦全体789秒で決まりの4〜7分の倍）。崩れを五分→二分半・九十秒ごと→六十秒ごとに早める
        // 11/21 クラウド k365-03（司令塔：act bot で戦全体1011秒・この段だけ380〜440秒。本人は門の内で寄せる新手と斬り合っては退き、討ち取り0〜2）：崩れの始まりを百五十秒→九十秒、繰り返しを六十秒→四十五秒に
        // 11/28 23:5x クラウド 信貴山の持ち主（K582 一戦4〜7分）：本丸の段の戻りを縮めた後も城内の段が197〜235秒（act bot 携帯 2346・2349・2353）。崩れの始まりを九十秒→六十秒に
        // 12/05 12:3x クラウド 信貴山の持ち主（K582 一戦4〜7分）：act bot 携帯 1229 で城内の段の頭 302→363秒、本人は門の口 (10〜26,-61〜-75) で息切れ（sta21）のまま
        //   寄せる松永勢と打ち合い二十歩しか進まず（段4 158〜202秒）。崩れの始まりを六十秒→四十秒に
        if (rt.t - F.stepT > 40 && rt.t >= (F.k26LowerRoutT || 0)) {
          const first = !F.k26LowerRout;
          F.k26LowerRout = true; F.k26LowerRoutT = rt.t + 45;
          const me = rt.player.u;
          // 目の前で戦う敵は残し、道を塞ぐ遠い後続だけを退かせる。
          for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== me.team && !u.name && !u.isStruct && !u.perch && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 12 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 40) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; u.moraleFleeDir = { x: 0, z: -1 }; }
          if (first) rt.say('筒井の組頭', '敵は崩れたぞ！　今のうちに曲輪へ入れ！', 3);
        }
        // 11/19 クラウド 信貴山の持ち主：bot の記録に曲輪の段の様子を三十秒ごとに残す（botStat）
        if (rt.t >= (F.bsT || 0)) { F.bsT = rt.t + 30; let nn = 0; for (const u of rt.army.units) if (u.alive && u.team !== rt.player.u.team && !u.isStruct && !u.fleeing && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 15) nn++; SG_TS.bs.push(`${Math.round(rt.t)}s近${nn}印${F.castleGuidePoint ? Math.round(F.castleGuidePoint.x) + ',' + Math.round(F.castleGuidePoint.z) + '#' + F.castleGuideI + (F.castleGuideReturning ? '戻' : '') + (F.castleGuideBlocked ? '塞' : '') + (guideClear(rt, pp, F.castleGuidePoint) ? '' : '隔') + (Math.abs(rt.player.inX || 0) + Math.abs(rt.player.inZ || 0) > 0.3 ? '押' : '') : '-'}口${Math.round(Math.hypot(pp.x - RIDGE1.x, pp.z - RIDGE1.z - RIDGE1.r))}m敵${z.enemies}味${z.friends ?? '-'}(${Math.round(pp.x)},${Math.round(pp.z)})${sgBotAim(rt)}`); }
        // 遠いだけでは進んだことにしない。道の角を越えた時は停滞の時計を戻す。
        if ((far && (F.castleGuideI || 0) > F.lowerGuideI) || z.enemies < F.lowerPrevEnemies || z.holdT > (F.lowerHold || 0)) F.lowerStallAt = rt.t;
        F.lowerGuideI = F.castleGuideI || 0;
        F.lowerPrevEnemies = z.enemies; F.lowerHold = z.holdT;
        // 一分間進まなければ先手を道へ戻す。曲輪取り自体は省略しない。
        if (rt.t - F.lowerStallAt >= 60) {
          F.lowerStallAt = rt.t;
          F.advanceT = rt.t - 30;
          this.assistAdvance(rt);
        }
      }
      // 続きの任務を終えた後は、守り終えた南口まで戻らず落城へ進む。
      if (F.k652m === 'done' || honmaruPostReached(rt)) this.win(rt);
    }
    if (F.ending || rt.over) return;
    // 十五秒ごとに距離と戦果を比べる。三十秒の停滞には先手の援護を出す。
    if (!F.ending && F.step >= 1 && rt.t >= (F.stallCheckT || 0)) {
      F.stallCheckT = rt.t + 15;
      this.assistAdvance(rt);
      for (const q of F.oda) {
        if (gone(q)) continue;
        const c = q.center();
        const stopped = q.sgStep === F.step && Math.hypot(c.x - q.sgX, c.z - q.sgZ) < 2;
        q.sgStall = stopped ? (q.sgStall || 0) + 15 : 0;
        q.sgStep = F.step; q.sgX = c.x; q.sgZ = c.z;
        if (q.sgStall >= 45 && F.stallSaidStep !== F.step && rt.t >= (F.stallSayT || 0) && sightPoint(rt, c)) {
          F.stallSayT = rt.t + 45; F.stallSaidStep = F.step;
          const waypoint = q.order === 'path' ? q.path?.[q.pathIdx] : null;
          const blocked = waypoint && rt.army.wallBetween(c, -1, { x: waypoint[0], z: waypoint[1] });
          rt.say('組頭', q.order === 'assault' || blocked ? '門か柵に阻まれたか。先手へ戻り、打ち手を守れ！' : q.order === 'path' ? '列が止まっておるぞ。尾根道へ戻り、先手に続け！' : '先手が待っておるぞ。兵をそろえ、敵を崩せ！', 5);
          const stalledStep = F.step;
          rt.marker('gather', () => gone(q) || F.ending || F.step !== stalledStep || q.sgStall < 45 ? null : q.center(), '先手へ集まれ', { group: q });
          break;
        }
      }
    }

  },

  // 三十秒間、距離も戦果も変わらなければ、同じ兵を道に沿って押し出す。
  // 兵の追加・瞬間移動・時間だけの勝利は行わない。
  assistAdvance(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    const id = F.step === 4 ? 'shu' : F.step === 3.5 ? (!F.lowerTaken ? 'ridge1' : F.innerRoute === 'yashiki' ? 'yashiki' : 'ridge2') : String(F.step);
    const goal = F.SZ?.byId[id]?.pos || (F.step === 2 ? TOWER_POST : GATE);
    let distance = Math.hypot(p.x - goal.x, p.z - goal.z);
    for (const g of F.oda) if (!gone(g) && !(F.step >= 3.5 && g === F.ram)) {
      const c = g.center(); distance = Math.min(distance, Math.hypot(c.x - goal.x, c.z - goal.z));
    }
    const hp = F.gate.alive ? F.gate.hp : 0;
    if (F.advanceId !== id || distance < F.advanceDistance - 3 || F.advanceKills !== F.ek || F.advanceGateHp !== hp) {
      F.advanceId = id; F.advanceDistance = distance; F.advanceKills = F.ek; F.advanceGateHp = hp; F.advanceT = rt.t;
    }
    if (rt.t - F.advanceT < 30) return;
    F.advanceT = rt.t; rt.unmark('gather');
    // 土橋で迎え撃つ間は持ち場を保つ。登城道の終点へ戻すと打ち手から離れてしまう。
    if (F.step === 3.2) return;
    if (F.step === 2) {
      // 近くの先手が打ち手の守りを引き継ぐ。
      for (const g of F.oda) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 18) { this.coverTower(rt, false); return; }
    }
    if (F.step === 3 && !(K1211S && (F.ramHits || 0) < 2 && rt.t - F.stepT < 90)) {
      for (const u of F.ram.units) if (u.alive && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 10) {
        // 停滞時も内から開門して打って出る。門を直接壊すと、
        // 破壊の通知で城内へ進み、③の土橋の戦いを飛ばしてしまう。
        this.sallyOut(rt);
        return;
      }
      this.gateFightApproach(rt);
      return;
    }
    // 停滞時の先手も、本人と同じ本丸への道へ。古い曲輪往復へ戻さない。
    const path = F.step === 4 && F.castleRoute ? F.castleRoute
      : id === 'yashiki' ? ROUTES.find((r) => r.id === 'yashiki').pts : ROAD;
    let end = F.step < 3.5 ? CLIMB_END : 0, best = Infinity;
    if (F.step >= 3.5) for (let i = 0; i < path.length; i++) {
      const d = Math.hypot(path[i][0] - goal.x, path[i][1] - goal.z);
      if (d < best) { best = d; end = i; }
    }
    // 11/6 fixc0814：本丸への道は曲輪への行きと帰りが西の帯道で並ぶ。道の始めから一番近い点を探すと、帰りの道を進む先手が
    //   行きの点に取られて曲輪へ引き返していた（流しの 187〜217 秒・描いた写真で本人だけ南口へ）。本人の今の角より十区間前から探す。
    const start = F.step < 3.5 ? OPEN_I : path === ROAD ? CLIMB_END + 1 : path === F.castleRoute ? Math.max(0, Math.min(end, (F.castleGuideI || 0) - 10)) : 0;
    for (const g of F.oda) if (!gone(g) && !(F.step >= 3.5 && g === F.ram)) {
      // 本丸への後詰めは、まだ門から曲輪へ登っていることがある。
      // 本人の帰り道へ寄せ直すと、途中の角を飛ばし切岸で止まる。
      // 行軍中は自分の未通過の道と後列用の履歴を保ち、敵への寄り道だけを解く。
      if (F.step === 4 && g.order === 'path' && g.path?.[g.pathIdx]) {
        for (const u of g.units) if (u.alive) { u.target = null; u.moveTo = null; u.aiT = 0; }
        continue;
      }
      let from = start, near = Infinity;
      const c = g.center();
      for (let i = start; i <= end; i++) {
        const d = Math.hypot(c.x - path[i][0], c.z - path[i][1]);
        if (d < near) { near = d; from = i; }
      }
      // 通った道へ引き返さず、線分の先へ向かう。後列も同じ列に戻す。
      if (from < end && Math.hypot(c.x - path[from + 1][0], c.z - path[from + 1][1]) < Math.hypot(path[from][0] - path[from + 1][0], path[from][1] - path[from + 1][1])) from++;
      march(rt, g, path.slice(from, end + 1));
      for (const u of g.units) if (u.alive) { u.target = null; u.moveTo = null; u.aiT = 0; }
    }
    const enemy = F.step < 3.5 ? F.amb : id === 'ridge1' ? F.rg1 : id === 'ridge2' ? F.rg2 : id === 'yashiki' ? F.ryk : F.last[0];
    if (enemy && !gone(enemy) && !enemy.retreatOnly) {
      enemy.ambush = false;
      // 門を抜けた味方へ、守りの同じ兵が曲輪の口まで出る。
      march(rt, enemy, path.slice(Math.max(start, end - 1), end + 1).reverse());
      enemy.onArrive = (g) => { g.order = 'attack'; g.seekRange = 24; g.aggro = 18; };
    }
    rt.say('組頭', F.step < 3.5 ? '先手よ、尾根道を押し上がれ！' : F.step === 4 ? '味方は本丸へ寄せよ！　残る守りを崩せ！' : F.lowerTaken ? '下の曲輪は味方が取った。先手よ、上へ進め！' : '門は開いた。先手よ、西の道から曲輪へ進め！', 4);
  },
  gateFightApproach(rt) {
    const F = rt.flags;
    const R = F.ram;
    let approach = R.order === 'path' && R.path ? R.path.slice(R.pathIdx) : [];
    if (!approach.length && R.anchor.z > GATE.z + 9) {
      let from = OPEN_I, best = Infinity;
      for (let i = 0; i <= CLIMB_END; i++) {
        const d = Math.hypot(R.anchor.x - ROAD[i][0], R.anchor.z - ROAD[i][1]);
        if (d < best) { best = d; from = i; }
      }
      approach = ROAD.slice(from, CLIMB_END + 1);
    }
    approach.push([GATE.x, GATE.z + 6], [GATE.x, GATE.z + 4]);
    march(rt, R, approach);
    R.arriveCount = 1; R.arriveRadius = 2;
    F.ram.onArrive = (g) => { g.order = 'assault'; g.facing = Math.PI; g.assault = () => F.gate.alive ? F.gate : null; };
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    if (v.team === 1 && k && k === rt.player?.u && v.group === F.amb) F.ambPK = (F.ambPK || 0) + 1;   // K1223PK：本人が討った尾根の伏兵の数
    if (v.group === F.amb && F.step <= 1 && SG_TS.bs.length < 400) SG_TS.bs.push(`伏討${Math.round(rt.t)}s:${k ? (k.isPlayer ? '本人' : (k.group?.name || '?') + '/' + k.type) : '無'}${v.fleeing ? '逃' : ''}`);   // 12/24 クラウド 信貴山の持ち主：段1 の伏兵を誰が討ったか（bot の記録）
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g.team !== 1 || !sightPoint(rt, g.anchor) || rt.t < (F.routSayT || 0)) return;   // 同じ知らせを続けて出さない
    F.routSayT = rt.t + 10;
    rt.say('足軽', `${String(g.name).replace(/（[^）]*）/g, '')}が逃げてくがや！`, 2.5);
  },
  onStructHit(rt, s) {
    const F = rt.flags;
    if (s !== F.gate) return;
    if (!F.gateCreek && s.hp < s.maxHp * 0.5) { F.gateCreek = true; rt.bark('門の板が割れてきた'); }
    if (K1211S && F.step === 3 && (F.ramHits || 0) < 2 && rt.t - F.stepT < 90) { if (s.hp < s.maxHp * 0.62) s.hp = s.maxHp * 0.62; return; }   // 12/11：本人が振るまで打ち手だけでは割れない
    if (F.step === 3 && s.hp < s.maxHp * 0.6) this.sallyOut(rt);
  },
  onStructDestroyed(rt, s) {
    const F = rt.flags;
    if (s !== F.gate || F.sallyOpen) return;
    if (s.mesh) brokenGate(rt, s.mesh);
    sfx('wood', 1.2);
    rt.unmark('gate'); rt.unmark('sally');
    // 火による倒壊でも、控えが残るなら土橋の迎撃を飛ばさない。
    if (!F.ending && !rt.over && rt.player.u.alive && F.step === 3) this.sallyOut(rt);
  },

};

// 総勢は諸説ある。本人のまわりの実際の討死に、諸口の討死・降り・落ちを段ごとの割合で足す（おかしい所 651・下の k651Loss）。
// 一つの戦に場面を詰める（台帳 K306・scene_beats.js）：夜攻めの前に山の上から鉄砲の一斉・北尾根の曲輪を取ると松永の兵が崩れて味方が追い討つ
shigisan.beats = [
  { kind: 'volley', when: inStage(0, 3), at: (rt) => aheadOf(rt, 60) },
  { kind: 'rout', r: 45, chase: true, when: inStage(3, 30) },
];
shigisan.force = (rt) => {
  const F = rt.flags;
  const f = F.force || (F.force = { a: 40000, a0: 40000, b: 8000, b0: 8000, casualtiesCounted: true });
  const k = K651 ? k651Loss(rt) : { a: 0, b: 0 };
  f.a = Math.max(0, f.a0 - (F.ak || 0) - k.a);
  f.b = Math.max(0, f.b0 - (F.ek || 0) - k.b);
  return f;
};
// 12/10 クラウドす おかしい所 651（kaito 12/08）「敵8,000が12分で50人しか減らない・味方40,000もほとんど減らない＝城攻めに見えない」：
//   数は本人のまわりの本物の討死を一人ずつ引くだけで、諸口（佐久間・羽柴・明智・丹羽・筒井）の夜攻めの討死・降り・落ちが数に出なかった。
//   段が進むごとに、諸口で落ちた松永の兵と寄せ手の手負い・討死を割合で引く（一度に跳ばず、毎秒少しずつ寄せる）。
//   松永は門で一割・二の門の逆寄せで二割・城の内で三割・北尾根の曲輪で四割五分・本丸で六割・天主の火で八割五分（残りは降った兵と落ちた兵）。
//   寄せ手は門で一分・曲輪で三分・本丸で五分（山城の夜攻めで寄せ手の方が討たれる数は少なくない）。?k651=0 で前。
const K651 = !/[?&]k651=0(&|$)/.test(globalThis.location?.search || '');
function k651Loss(rt) {
  const F = rt.flags, s = F.step || 0;
  const tb = F.ending ? .85 : s >= 4 ? .6 : F.lowerTaken ? .45 : s >= 3.5 ? .3 : s >= 3.2 ? .2 : s >= 3 ? .12 : s >= 2 ? .05 : s >= 1 ? .02 : 0;
  const ta = F.ending ? .05 : s >= 4 ? .04 : F.lowerTaken ? .03 : s >= 3.5 ? .02 : s >= 3 ? .015 : s >= 1 ? .005 : 0;
  const L = F.k651 || (F.k651 = { a: 0, b: 0, t: rt.t });
  const dt = Math.max(0, Math.min(5, rt.t - L.t)); L.t = rt.t;
  // 一秒に松永は十二人ほど・寄せ手は二十人ほどまで寄せる（一度に跳ばない）。天主の火の後は松永を四倍で。
  const rb = (F.ending ? .006 : .0015) * dt, ra = .0005 * dt;
  L.b = Math.min(tb, L.b + Math.min(rb, Math.max(0, tb - L.b)));
  L.a = Math.min(ta, L.a + Math.min(ra, Math.max(0, ta - L.a)));
  return { a: Math.round(L.a * 40000), b: Math.round(L.b * 8000) };
}
// 命懸けの強さは定義内の回数・開始時刻・間隔を保つ。真偽値で上書きすると既定の強さへ戻ってしまう。
shigisan.fearKind = { kind: '炎上', note: '燃える山城の狭い曲輪で、上から撃たれる', w: { iso: 1.3 }, line: '火が回るぞ！' };
shigisan.sides = { a: { name: '織田軍', mon: 'oda' }, b: { name: '松永軍', mon: 'todo' } };
// 父子は高櫓の内。架空の名乗り・討取りの段は設けない。
shigisan.famous = []; // 海老名は片岡城の討死記事。久通を木戸外の討取り役にしない。
shigisan.date = () => '天正五年十月十日　冬・夜攻め';
shigisan.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '城攻めの下知まで待つ' : '');
shigisan.skip = (rt) => {
  const F = rt.flags;
  if (F.step === 0 && !F.ending && F.climbTimer) F.climbTimer.t = Math.min(F.climbTimer.t, 0.2);
};
shigisan.history = '天正五年（1577）八月、石山本願寺を囲む陣にいた松永久秀は、勝手に陣を払って大和の信貴山城に籠もり、再び信長に背いた。信長は嫡男の織田信忠を大将に、佐久間信盛・羽柴秀吉・明智光秀・丹羽長秀らを諸口へ向かわせ、筒井順慶・細川藤孝らも攻めに加わり、支城の片岡城を落としてから信貴山城を囲んだ。『信長公記』は十月十日の晩に諸口から夜攻めが行われ、守兵が防戦する中、久秀が自ら天主に火をかけて焼死したと記す。森好久が鉄砲二百を率いて寝返った話は後世の伝えで、同書には記されていない。遊びでは筒井の先手が押し返された後、三の丸あたりから火の手が上がる場面として残し、天主の火は久秀による放火として描く。この日は、十年前に東大寺の大仏殿が焼けた日と同じで、人々は因果と噂したと『信長公記』は伝える。久秀が名物の茶釜「平蜘蛛」を打ち砕いて死んだという話は、のちの伝えである。火薬で釜とともに爆ぜたという話は昭和に広まった伝えで、遊びでは描かず、天主の火と自害だけを見せる。総大将の信忠は鹿の角の脇立の兜で自ら険しい山を攻め上ったと『信長公記』は記す。信長は安土にいて、この城攻めには来ていない。大和はその後、筒井順慶が治めた（大和一国を正式に任されたのは天正八年）。松永の紋は蔦で、ここでは近い形の蔦の紋で旗を描いている。兵の数には諸説ある。織田四万・松永八千はこの戦の仮の目安で、『信長公記』に当夜の両軍の総数は記されていない。城には百二十を超える曲輪があり、北尾根には松永屋敷がある。山頂の天主は安土の先がけともいわれるが、形は確定していない。各将の攻め口・北尾根の細かな攻め順・伏兵・枝尾根の小曲輪の配置・板壁の望楼の形は推定で、当夜の天気は確定していない。月の形は旧暦十日から満月前と推定したもので、当夜の正確な月齢・傾きや見え方を再現したものではない。';

// 11/6 fixc0814（描いて遊んだ 110〜250 秒）：門を抜けた後、味方の列は歩き（2.8）のままで、駆ける本人だけが曲輪と本丸の南口へ先に出て、
//   写真には本人一人しか写らなかった（一5・九4）。懸かれの後の寄せ手は駆け足で、本人が列から離れると列の頭も足を速めて並ぶ。
function allyPace(rt) {
  const F = rt.flags;
  if (!(F.step >= 3.5) || F.ending || !F.oda) return;
  const p = rt.player.u.pos;
  //   列の頭は本人の十歩ほど先を保つ（後ろに付く列が本人の周りと前に見える）。本人より二十歩余り先へ出たら歩みを落として待つ。
  for (const q of F.oda) {
    if (gone(q) || q.order !== 'path') continue;
    const w = q.path[q.pathIdx];
    if (!w) continue;
    const dx = w[0] - q.anchor.x, dz = w[1] - q.anchor.z, l = Math.hypot(dx, dz) || 1;
    const ahead = ((q.anchor.x - p.x) * dx + (q.anchor.z - p.z) * dz) / l;
    q.speed = ahead < 8 ? 4.8 : ahead > 22 ? 2.4 : 3.9;
  }
}
// 本丸へ寄せる新手も、既存の先手と同じ尾根道と南口を通る。
// 柵の向こうの敵へ直進する攻撃命令を、通れる道へ一度だけ引き継ぐ。
function castleReinforcements(rt) {
  const F = rt.flags, route = F.castleRoute;
  // 11/18 クラウド 夜50-07（K341⑤厚み）：城内の段（3.5）でも同じく道へ引き継ぐ。味方の新手30人が本人の105m後ろ (-5,-57) に留まり、
  //   本人の30m内の味方が8→5人・敵の新手48人と薄くなった（描かずの測り 360・440秒）
  if ((F.step !== 4 && F.step !== 3.5) || F.paceEnjou || !route?.length || rt.t < (F.reserveMarchAt || 0)) return;
  F.reserveMarchAt = rt.t + 2;
  for (const g of rt.army.groups) {
    if (g.team !== rt.player.u.team || !(g.isReserve || g._rsv || g._far) ||
        g.stay || g.routed || gone(g) || g.order !== 'attack' || F.oda.includes(g)) continue;
    const c = g.center(), from = { x: c.x, y: rt.world.heightAt(c.x, c.z), z: c.z };
    let nearest = -1, distance = Infinity;
    for (let i = 0; i < route.length; i++) {
      const p = route[i], d = Math.hypot(p[0] - c.x, p[1] - c.z);
      if (d > distance + 0.01) continue;
      const to = { x: p[0], y: rt.world.heightAt(p[0], p[1]), z: p[1] };
      if (localClear(rt.army, from, to, true)) { nearest = i; distance = d; }
    }
    if (nearest < 0) continue;
    g.fixed = false; g.ai = false; g.noAI = false; g.focus = null;
    // 11/16 クラウドす：本丸の口まで三十歩内で真っ直ぐ行ける新手は、一列の道で歩かせず槍をそろえて攻めさせる。
    //   道の終わり近くで列にすると、後列が通った角へ戻る持ち場を取り合い、本丸の南口 (-8,-92)・(-2,-114) で
    //   十一人が一点に重なって止まった（act bot 11/16 11:47・11:53・honmaru 406秒・900秒）
    const end = route[route.length - 1], toEnd = { x: end[0], y: rt.world.heightAt(end[0], end[1]), z: end[1] };
    if (Math.hypot(end[0] - c.x, end[1] - c.z) < 30 && localClear(rt.army, from, toEnd, true)) {
      g.order = 'attack'; g.roadColumn = false; g.path = null; g.formation = 'yari'; g.width = 9;
      g.anchor = { x: end[0], z: end[1] }; g.seekRange = 24; g.aggro = 18; g.guard = false;
      for (const u of g.units) if (siegeFighter(u)) { u.target = null; u.moveTo = null; u.aiT = 0; }
      F.oda.push(g);
      continue;
    }
    march(rt, g, route.slice(nearest));
    for (const u of g.units) if (siegeFighter(u)) { u.target = null; u.moveTo = null; u.aiT = 0; }
    F.oda.push(g);
  }
}
// 12/19 K1219UR：麓の塊から尾根道（ROAD の 0〜maxI の線）まで、切岸を通らない歩き道を二歩の升の幅探しで出す（門が破れた時に一度だけ・升は千余り）。
//   歩ける＝army_local_way の山の足元と同じ（walkable で、傾き climbTan 以下か道の上）。見つからなければ null（前の直線の道）。
function sgFootRoute(rt, c, maxI) {
  const W = rt.world, C = 2, X0 = c.x - 90, Z0 = c.z - 90, N = 91;
  const tan = W.def?.climbTan ?? 0.70;
  const ok = (x, z) => W.walkable(x, z, W.heightAt(x, z)) && (!W.slopeTan || W.slopeTan(x, z) <= tan || W.onRoad(x, z));
  const nearRoad = (x, z) => {
    // 道の線から四歩内で、高さも道と二歩内（切岸の下から上の道を「近い」と取らない。0500 の見張りで (48,-17) の崖下から (34,-16) の道へ向かい止まった）
    const h = W.heightAt(x, z);
    for (let k = 1; k <= maxI; k++) {
      const [a, b] = ROAD[k - 1], [d, e] = ROAD[k], dx = d - a, dz = e - b, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)), px = a + t * dx, pz = b + t * dz;
      if (Math.hypot(px - x, pz - z) < 4 && Math.abs(W.heightAt(px, pz) - h) < 2) return k;
    }
    return -1;
  };
  const prev = new Int32Array(N * N).fill(-2), q = [];
  const s0 = 45 * N + 45; prev[s0] = -1; q.push(s0);
  let hit = -1, hitI = -1;
  for (let h = 0; h < q.length && q.length < N * N; h++) {
    const k = q[h], i = k % N, j = (k / N) | 0, x = X0 + i * C, z = Z0 + j * C;
    if (h > 0) { const ri = nearRoad(x, z); if (ri > 0) { hit = k; hitI = ri; break; } }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const nk = nj * N + ni;
      const nx = X0 + ni * C, nz = Z0 + nj * C;
      if (prev[nk] !== -2 || !ok(nx, nz) || !ok(x + di, z + dj) || Math.abs(W.heightAt(nx, nz) - W.heightAt(x, z)) > tan * C * Math.hypot(di, dj) || rt.army.wallBetween({ x, y: W.heightAt(x, z), z }, -1, { x: nx, y: W.heightAt(nx, nz), z: nz })) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  if (hit < 0) return null;
  const cells = [];
  for (let k = hit; k >= 0; k = prev[k]) cells.push([X0 + (k % N) * C, Z0 + ((k / N) | 0) * C]);
  cells.reverse();
  // 真っ直ぐ歩いて切岸・柵に当たらない一番遠い升を次の角にする（0.7歩ごとに足元を読む）。道へ入った所の次の角（ROAD[hitI]）へ続ける
  const see = (a, b) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7));
    for (let k = 1; k <= n; k++) if (!ok(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false;
    return !rt.army.wallBetween({ x: a[0], y: W.heightAt(a[0], a[1]), z: a[1] }, -1, { x: b[0], y: W.heightAt(b[0], b[1]), z: b[1] });
  };
  const pts = [];
  for (let a = 0; a < cells.length - 1;) {
    let b = a + 1;
    while (b + 1 < cells.length && b - a < 12 && see(cells[a], cells[b + 1])) b++;
    pts.push(cells[b]); a = b;
  }
  pts.push([ROAD[hitI][0], ROAD[hitI][1]]);
  return { pts, i: hitI };
}

function march(rt, g, pts) {
  if (gone(g)) return;
  // 止まっても後列は通った道に沿う。門前で北へ向き直ると、直線の後列は切岸へ出る。
  if (!g.sgRoadSlots) {
    g.sgRoadSlots = true;
    const slotPos = g.slotPos;
    g.slotPos = function (i, n) {
      if (this.routed || !this.roadColumn || !this.path?.length) return slotPos.apply(this, arguments);
      // 11/6 fixc0814（描いて遊んだ 100〜170 秒）：門の下で遅れた味方は、要の後ろの持ち場へ切岸越しに真っ直ぐ向かって止まり、
      //   隊の要だけが本人と曲輪へ進んでいた（本人の三十歩内の味方は二〜四人）。十四歩より遅れた者は、通って来た道の次の角を追って登る。
      // 逆寄せの敵も、先頭が攻撃へ移った後の後列を切岸へ直進させない。
      if (this.order === 'path' || this.order === 'hold' || this.order === 'assault' || this.order === 'attack') {
        // 先頭が到着して止まった後も、遅れた後列は折り返しを通る。
        const order = this.order, formation = this.formation;
        this.order = 'path'; this.formation = 'column';
        let r;
        try { r = slotPos.apply(this, arguments); }
        finally { this.order = order; this.formation = formation; }
        const u = this.units.find((x) => x.slot === i && x.alive);
        if (!u) return r;
        const distance = Math.hypot(u.pos.x - r.x, u.pos.z - r.z);
        // 近い後列も、折り返しを横切れば切岸で止まる。半秒ごとに直進を調べる。
        // 門を抜けた先手が欠け、本人だけで曲輪の敵を受ける原因にもなる。
        const check = u.sgSlotClear || (u.sgSlotClear = { at: -1, x: 0, z: 0, clear: false });
        if (distance < 14) {
          if (rt.t >= check.at || Math.hypot(r.x - check.x, r.z - check.z) > 2) {
            check.at = rt.t + 0.5; check.x = r.x; check.z = r.z;
            check.clear = localClear(rt.army, u.pos, r, true);
          }
          if (check.clear) return r;
        }
        const P = this.path, last = Math.min(this.pathIdx, P.length - 1);
        // 同じ兵の道探しは半秒ごと。毎コマ全区間を調べない。
        if (check.path === P && check.last === last && rt.t < check.routeAt && Math.hypot(r.x - check.gx, r.z - check.gz) < 1) {
          r.x = check.rx; r.z = check.rz; return r;
        }
        const goalX = r.x, goalZ = r.z;
        const probe = check.probe || (check.probe = { x: 0, z: 0 });
        let best = Infinity, k = -1, goalBest = Infinity, goalK = -1, goalPX = goalX, goalPZ = goalZ;
        for (let j = 1; j <= last; j++) {
          const a = P[j - 1], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1];
          // 援護の下知で同じ角が重なっても、長さの無い区間へ全員を集めない。
          if (dx * dx + dz * dz < 0.01) continue;
          const t = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
          const d = Math.hypot(u.pos.x - a[0] - dx * t, u.pos.z - a[1] - dz * t);
          // 切岸の向こうの近い道を選ぶと、後列が同じ角へ戻り続ける。
          // 今いる所から戻れる道だけを比べ、同じ場所なら新しい側を選ぶ。
          if (d <= best + 0.01) {
            probe.x = a[0] + dx * t; probe.z = a[1] + dz * t;
            if (localClear(rt.army, u.pos, probe, true)) { best = d; k = j; }
          }
          const tGoal = Math.max(0, Math.min(1, ((goalX - a[0]) * dx + (goalZ - a[1]) * dz) / (dx * dx + dz * dz || 1)));
          const gx = a[0] + dx * tGoal, gz = a[1] + dz * tGoal;
          const gd = Math.hypot(goalX - gx, goalZ - gz);
          if (gd <= goalBest + 0.01) { goalBest = gd; goalK = j; goalPX = gx; goalPZ = gz; }
        }
        if (k < 0) return r;
        // 後列が持ち場を通り越した時は道を戻る。全員を先の角へ集めない。
        const forward = k < goalK;
        let corner = forward ? k : k - 1;
        if (k !== goalK && Math.hypot(u.pos.x - P[corner][0], u.pos.z - P[corner][1]) < 2.5) {
          const nextK = k + (forward ? 1 : -1), nextCorner = forward ? nextK : nextK - 1;
          r.x = nextK === goalK ? goalPX : P[nextCorner][0];
          r.z = nextK === goalK ? goalPZ : P[nextCorner][1];
          // 角の二歩手前から切岸を斜めに横切らない。実際に通れる時だけ次へ。
          if (localClear(rt.army, u.pos, r, true)) { k = nextK; corner = nextCorner; }
        }
        const same = k === goalK;
        const baseX = same ? goalPX : P[corner][0], baseZ = same ? goalPZ : P[corner][1];
        r.x = baseX; r.z = baseZ;
        // 角の仮の行き先にも列ごとの前後差を残す。同じ側の全員を一つの点へ集めない。
        // 差は角を通過したとみなす二歩半以内に収め、後列も次の区間へ進める。
        const a = P[k - 1], dx = P[k][0] - a[0], dz = P[k][1] - a[1], len = Math.hypot(dx, dz);
        if (len > 0.01) {
          const back = same ? 0 : Math.min(1.6, len * 0.4) * Math.floor(i / 2) / Math.max(1, Math.ceil(n / 2) - 1);
          const along = back * (forward ? -1 : 1);
          r.x += dx / len * along; r.z += dz / len * along;
          const side = i % 2 ? 0.45 : -0.45;
          r.x -= dz / len * side; r.z += dx / len * side;
          if (!localClear(rt.army, u.pos, r, true)) { r.x = baseX; r.z = baseZ; }
        }
        check.path = P; check.last = last; check.routeAt = rt.t + 0.5;
        check.gx = goalX; check.gz = goalZ;
        check.rx = r.x; check.rz = r.z;
        return r;
      }
      if (this.order !== 'hold' && this.order !== 'assault') return slotPos.call(this, i, n);
      const order = this.order, formation = this.formation;
      this.order = 'path'; this.formation = 'column';
      try { return slotPos.call(this, i, n); }
      finally { this.order = order; this.formation = formation; }
    };
  }
  // 後列の持ち場に使う、通って来た道を残す。
  let history = g.roadColumn && g.path ? g.path.slice(0, Math.min(g.pathIdx, g.path.length)) : [];
  if (!history.length) {
    const i = ROAD.findIndex((p) => Math.hypot(p[0] - g.anchor.x, p[1] - g.anchor.z) < 1);
    if (i > 0) history = ROAD.slice(0, i);
  }
  // 下知を継ぐ時に同じ角を重ねない。長さのない区間では先頭の左右差が消え、同じ点で列が詰まる。
  const path = [];
  const append = (p) => {
    const last = path[path.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.1) path.push(p);
  };
  history.forEach(append);
  append([g.anchor.x, g.anchor.z]);
  const next = path.length;
  pts.forEach(append);
  g.order = 'path'; g.path = path; g.pathIdx = next; g.roadColumn = true; g.formation = 'column'; g.colW = 2; g.width = 5; g.speed = 2.8; g.guard = false;
  // 味方は五人、物見や逆寄せは二人が着けば展開し、後列を待ちながら一点に重ならない。
  g.arriveCount = g.team === 0 ? 5 : 2; g.arriveRadius = 4;
  g.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.width = 7; q.aggro = 14; };
}
function gateWord(g) {
  return g.hp > g.maxHp * 0.65 ? '門はまだ堅い' : g.hp > g.maxHp * 0.3 ? '門の板が割れてきた' : '門が大きくきしむ';
}

// 壊れた木戸は短い割れ板へ。一枚の扉全体を最高点まで持ち上げ、黒い床板にしない。
// 破壊時に一度だけ作り、共通の箱と木肌を二十四本で使い回す。当たりや道の高さは変えない。
function brokenGate(rt, gate) {
  if (gate.userData.sgBroken) return;
  gate.userData.sgBroken = true; gate.visible = false;
  const W = rt.world, mesh = new THREE.InstancedMesh(ROOM_BOX, ROOM_MAT, 24);
  const dummy = new THREE.Object3D();
  const normal = new THREE.Vector3(), along = new THREE.Vector3(), across = new THREE.Vector3();
  const basis = new THREE.Matrix4(), contact = new THREE.Vector3();
  for (let i = 0; i < 24; i++) {
    const col = i % 12, row = Math.floor(i / 12);
    // 開口の両脇へ短い板を散らす。通り口を二列の床板で敷き詰めない。
    const side = col < 6 ? -1 : 1, n = col % 6;
    const x = GATE.x + side * (2.8 + n * .42) + Math.sin(i * 2.4) * .16;
    const z = GATE.z - .4 - row * 1.3 + Math.sin(i * 1.7) * .55;
    const length = .45 + (i * 7 % 11) * .05, angle = Math.sin(i * 2.1) * .95;
    const dx = Math.sin(angle), dz = Math.cos(angle), halfWidth = .07 + (i % 4) * .015;
    // 長手の坂だけでなく横の傾きも読む。回転後の実際の底を地面へ接地させる。
    const h = W.heightAt(x, z), span = .25;
    const sx = (W.heightAt(x + span, z) - W.heightAt(x - span, z)) / (span * 2);
    const sz = (W.heightAt(x, z + span) - W.heightAt(x, z - span)) / (span * 2);
    normal.set(-sx, 1, -sz).normalize();
    along.set(dx, sx * dx + sz * dz, dz).normalize();
    across.crossVectors(normal, along).normalize();
    normal.crossVectors(along, across).normalize();
    basis.makeBasis(across, normal, along); dummy.quaternion.setFromRotationMatrix(basis);
    dummy.position.set(x, h, z); dummy.scale.set(halfWidth * 2, .07, length); dummy.updateMatrix();
    let y = -Infinity;
    for (const side of [-.5, 0, .5]) for (const end of [-.5, 0, .5]) {
      contact.set(side, -.5, end).applyMatrix4(dummy.matrix);
      y = Math.max(y, W.heightAt(contact.x, contact.z) - contact.y);
    }
    dummy.position.y += y - .015; dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.receiveShadow = true; mesh.castShadow = true; rt.scene.add(mesh);
}

// 素直な遊び手：筒井について登り、伏兵と戦い、門脇で矢を防ぎ、門を破る組を守り、天守の前で戦う
// 本丸は東西に長い柵。円を仮定した回り道で、道の印へ進む向きを上書きしない。
shigisan.botBrain = (b, inp, o) => { sgBot(b, inp, o); gateSteer(b, inp); };
// 12/12 16時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1555・1555-2）：門を打つ段で試しの遊び手が門の東二十二m (22,-60) で櫓と木戸の弓の矢を
//   横へ避け続け、九十秒 掛矢を一度も振らず気力0（傷は一割も無い）、九十秒の待ちで城兵の方から門が開いた＝「何もしないのに済む」形に見えていた。
//   1555 はその気力切れのまま土橋の段へ入り、本人を狙う小勢から退き続けて門の外の東 (66,-24) へ引き出され、討0のまま335秒で倒れた〔失〕。
//   門を打つ段の避け足は、門を打つ所から遠ざかる側へは踏まない（両側とも遠ざかるなら避けずに門へ歩く）。人の遊び・矢の数と強さは変わらない。?k1212gc=0 で前
const K1212GC = typeof location === 'undefined' || !/[?&]k1212gc=0(&|$)/.test(location.search);
// 12/12 21時台 クラウド 信貴山の持ち主（act bot 携帯 描かず 2131-3）：城内の段で上の曲輪の脇 (-14〜5,-168〜-192) に入り、塀の裏の城方の鉄砲衆
//   十四〜十八人が代わる代わる狙うたびに横へ避け続け（命は一度も減らず110のまま）、三百秒余り印「曲輪へ続く尾根道」へ寄れず城内の段が677秒・討0だった。
//   曲輪の段（3.5・4）で命が六割より多い間は、避け足は十秒のうち五秒までにし、越えたら四秒は避けずに案内の道を歩く。人の遊び・弾の数と強さは変わらない。?k1212cv=0 で前
const K1212CV = typeof location === 'undefined' || !/[?&]k1212cv=0(&|$)/.test(location.search);
function sgCoverBudget(b) {
  const F = b.flags, u = b.player?.u;
  if (!K1212CV || !u || F.step !== 3.5 && F.step !== 4 || u.hp < u.maxHp * 0.6) return false;
  const C = b._sgCov || (b._sgCov = { w: b.t, acc: 0, last: -1, until: -1 });
  if (b.t < C.until) return true;
  if (b.t - C.w > 10) { C.w = b.t; C.acc = 0; }
  if (C.last >= 0 && b.t - C.last < 0.2) C.acc += b.t - C.last;
  C.last = b.t;
  if (C.acc > 5) { C.until = b.t + 4; C.w = C.until; C.acc = 0; C.last = -1; return true; }
  return false;
}
shigisan.botCoverBlocked = (b, from, to) => {
  if (sgCoverBudget(b)) return true;
  const g = b.flags.approachGuide;
  if (!K1212GC || b.phase !== 'gate' || !g) return false;
  return Math.hypot(to.x - g.x, to.z - g.z) > Math.hypot(from.x - g.x, from.z - g.z) + 0.5;
};
// 12/12 10:5x クラウド 信貴山の持ち主：締めの逆寄せの間は本人に命の下限（二割）があり倒れない。試しの遊び手は五m 内に四人で「囲まれた」と退き続け、
//   壁際で速さ0のまま百七十秒一人も討たなかった。逆寄せの波の間だけ、命が三割五分より多い間は受けて立つ（'hard' にすると二十秒で二割を割り、
//   組頭が退かせて663秒で締まった＝十二分に届かない）。人の遊び・敵の数と強さは変わらない。?k1212kw=0 で前
// 12/24 16時 同（act bot 携帯 描かず 1536 の373秒〔失〕：段4 の (-12,-53) で試しの遊び手が「囲まれた」と退き続けたが、坂と柵で四十秒一歩も退けず、
//   背を向けたまま松永の東・西の斜面の備の二人に背と前から打たれ命65→0）：退こうとして八秒一m 半も動けない時は、命が三割五分より多い間は向き直って受けて立つ
//   （試しの遊び手だけ・人の遊び・敵の数と強さは変わらない。?k1224bd=0 で前）
const K1224BD = !/[?&]k1224bd=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 17時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1727 の610秒〔失〕：段4 の (-12,-107) で命が三割五分を割った後も「囲まれた」と退き続け、
//   坂で三十七秒一歩も退けず「松永の西の斜面の備」五人に背を打たれ倒れた・その間の討0）：退けずに向き直った時は、命が三割五分を割っていても受けて立つ
//   （試しの遊び手だけ・人の遊び・敵の数と強さ・兵の出し入れは変わらない。?k1225st=0 で前）
const K1225ST = !/[?&]k1225st=0(&|$)/.test(globalThis.location?.search || '');
shigisan.botDuel = (b) => {
  if (K1212KW && b._k780j?.wave && (b.player?.u?.hpFloor || 0) > 0) return true;
  const u = b.player?.u;
  if (!K1224BD || !u?.alive) return null;
  const q = b.flags._sgBd || (b.flags._sgBd = { x: u.pos.x, z: u.pos.z, t: b.t });
  if ((q.until || 0) > b.t) return K1225ST ? 'hard' : true;   // 向き直ったら六秒は受けて立つ
  if (!((b.botSurviveUntil || 0) > b.t) || Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 1.5) { q.x = u.pos.x; q.z = u.pos.z; q.t = b.t; return null; }
  if (b.t - q.t < 8) return null;
  q.until = b.t + 6; q.t = b.t + 6; return K1225ST ? 'hard' : true;
};
// 12/11 kaito_play_1211 の15（目の前に敵が急に湧く）：締めの逆寄せ（k780_jikan.js「取って返す新手」）は、山城の内で見えない所が見つからない回に
//   本人の一〜二m へ十二人が湧いた（描かずの通し 444秒）。出所を城の曲輪（下・上の曲輪・松永屋敷・本丸）と木戸の前のうち、本人から四十五m より遠い一番近い所に決める。?k1211s=0 で前
shigisan.k780WavePlace = (rt, p) => {
  if (!K1211S) return null;
  const K = rt.flags.C?.kuruwa, c = [];
  for (const id of ['ridge1', 'ridge2', 'yashiki', 'shu']) { const q = K?.[id]?.centroid; if (q && Number.isFinite(q.x)) c.push(q); }
  c.push({ x: TOP.x, z: TOP.z + 8 }, { x: GATE.x, z: GATE.z + 8 }, { x: ROAD[Math.max(0, CLIMB_END - 2)][0], z: ROAD[Math.max(0, CLIMB_END - 2)][1] });
  rt.flags._sgWaveRoute = null;
  if (K1212SG) { const r = sgWaveRoute(rt, p); if (r) { rt.flags._sgWaveRoute = r; return { x: r[0][0], z: r[0][1] }; } }
  let best = null, bd = Infinity;
  for (const q of c) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d >= 45 && d < bd) { bd = d; best = q; } }
  return best ? { x: best.x, z: best.z } : null;
};
// 12/12 クラウド 信貴山の持ち主（台帳 05:05・05:15 の行の続き）：締めの逆寄せの新手二十五人が、出所から本人へ真っすぐ寄ろうとして門の外の塀の脇 (-15,-63) で
//   「塀に塞がれ」止まり、波ごとに十五〜八十四秒動かなかった。城の道（登城道・尾根道・曲輪の通り道＝WALK_LINES）を網にし、本人の近くの道から
//   道のりで五十五m 先の所に出し、道の点を順に列で歩かせて、着くか頭が本人の十四m 内に入ったら斬り掛からせる（数・強さ・刻は同じ）。?k1212sg=0 で前
const K1212SG = typeof location === 'undefined' || !/[?&]k1212sg=0(&|$)/.test(location.search);
const K1212SG2 = typeof location === 'undefined' || !/[?&]k1212sg2=0(&|$)/.test(location.search);
let SG_NAV = null, SG_NAV_B = null;
// 12/12 21時 クラウド 信貴山の持ち主（重さ・perf_audit_1211）：この網は締めの逆寄せの初めの波で一度に作っていて、描かずの測り（tools/_shigi_net.mjs）で
//   一回目だけ 52ms（パソコン。携帯では百ms 越えの引っかかり）掛かっていた。本丸の段の間に一コマ二ms までずつ前もって作り、波の時は出来た網を使う
//   （作りかけの時は残りをその場で作る＝前と同じ）。網の中身は前と同じ。?k1212sn=0 で前
const K1212SN = typeof location === 'undefined' || !/[?&]k1212sn=0(&|$)/.test(location.search);
function sgNav(rt) { sgNavStep(rt, Infinity); return SG_NAV; }
function sgNavStep(rt, budget) {
  if (SG_NAV && SG_NAV.army === rt.army) return true;
  const A = rt.army, W = rt.world;
  if (!SG_NAV_B || SG_NAV_B.army !== A) SG_NAV_B = { army: A, pts: [], adj: [], li: 0, i: 0, ms: 0 };
  const B = SG_NAV_B, { pts, adj } = B, t0 = performance.now();
  const at = (x, z) => ({ x, y: 0, z });
  const add = (x, z) => { for (let i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - x) < 3 && Math.abs(pts[i][1] - z) < 3) return i; pts.push([x, z]); adj.push([]); return pts.length - 1; };
  // 道の一つ一つの間も、塀・柵（wallBetween）と建物・置き物（solids）を一・五m ごとに見て、塞がれた間はつながない（0538：門の前の置き物で列が詰まった）
  const fake = { pos: { x: 0, y: 0, z: 0 }, mounted: false };
  const open = (a, b) => {
    const [ax, az] = pts[a], [bx, bz] = pts[b];
    if (A.wallBetween?.(at(ax, az), -1, at(bx, bz))) return false;
    if (!A.solids?.length || !A.solidAt) return true;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; fake.pos.y = W.heightAt(x, z); if (A.solidAt(fake, x, z)) return false; }
    return true;
  };
  const link = (a, b) => {
    if (a === b || adj[a].some((e) => e[0] === b) || !open(a, b)) return;
    const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
    adj[a].push([b, d]); adj[b].push([a, d]);
  };
  const over = () => performance.now() - t0 > budget;
  for (; B.li < WALK_LINES.length; B.li++) {
    if (over()) { B.ms += performance.now() - t0; return false; }
    const line = WALK_LINES[B.li];
    let prev = -1;
    for (let i = 0; i < line.length; i++) {
      if (i > 0) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 8);
        for (let k = 1; k < n; k++) { const id = add(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (prev >= 0) link(prev, id); prev = id; }
      }
      const id = add(line[i][0], line[i][1]); if (prev >= 0) link(prev, id); prev = id;
    }
  }
  // 別の道どうしの近い点（十二m 内・段差三m 内・塀を挟まない）をつなぐ
  for (; B.i < pts.length; B.i++) {
    if (over()) { B.ms += performance.now() - t0; return false; }
    const i = B.i;
    for (let j = i + 1; j < pts.length; j++) {
      const [ax, az] = pts[i], [bx, bz] = pts[j];
      if (Math.abs(ax - bx) > 12 || Math.abs(az - bz) > 12 || Math.hypot(ax - bx, az - bz) > 12) continue;
      if (Math.abs(W.heightAt(ax, az) - W.heightAt(bx, bz)) > 3) continue;
      link(i, j);
    }
  }
  B.ms += performance.now() - t0;
  rt._k780j?.log?.push(`${rt.t | 0}:網${pts.length}点${Math.round(B.ms)}ms`);
  SG_NAV = { army: A, pts, adj }; SG_NAV_B = null;
  return true;
}
// 12/19 11時：塀を挟んで止まった波の頭の所から、本人の近くの道の点までの城の道の網の道（無ければ null）
// 1/02 06時 クラウド 信貴山の持ち主（K582 basho_gate 段4「西の尾根から本丸へ」で本人が一人＝本人の 30m の味方 表 8／量り 0〜2。
//   見張り _shig_bg4.mjs：段4 の大きい味方の組（筒井の後詰 一 20・味方の新手 12）は本人から百四十〜百七十m で attack／move のまま止まり、
//   共通の ally_goal.js は 120m より遠い組を呼ばないので、尾根道の本人の後ろには二〜八人しか来なかった）：
//   段4 の間、本人の 30m の味方が六人より少なければ、六秒ごとに四十〜二百二十m の味方の組（敵と斬り合っていない・四人以上）を二つまで、
//   城内の道の網（sgRouteFrom）で本人の後ろの尾根道の点へ駆けさせる（着いたら寄せて斬る）。兵の数・出し入れ・敵は同じ。?k0102es=0 で前
const K0102ES = !/[?&]k0102es=0(&|$)/.test(globalThis.location?.search || '');
const K0102ES2 = !/[?&]k0102es2=0(&|$)/.test(globalThis.location?.search || '');
const K0102BK = !/[?&]k0102bk=0(&|$)/.test(globalThis.location?.search || '');
// 1/02 13時 K0102SN：_shig_bg4（main 08f5615）の段4 で「味方の新手」12人が fixed のまま本人から七十〜百三十m に三百秒残り、30m の味方 0。
//   新手も後詰と同じく呼べる組に入れる（名の有る将の手は fixed のまま）。?k0102sn=0 で前
const K0102SN = !/[?&]k0102sn=0(&|$)/.test(globalThis.location?.search || '');
function sgEscort4(rt) {
  const F = rt.flags, me = rt.player?.u, route = F.castleRoute;
  if (F.step !== 4 || !me?.alive || !route?.length || (F._sgEscT || 0) > rt.t) return;
  F._sgEscT = rt.t + 6;
  const A = rt.army, P = me.pos;
  let near30 = 0;
  for (const u of A.units) if (u.team === me.team && u !== me && u.alive && !u.gone && !u.fleeing && !u.woundOut && Math.abs(u.pos.x - P.x) < 30 && Math.abs(u.pos.z - P.z) < 30 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 30) near30++;
  if (near30 >= 6) return;
  // 本人の後ろの尾根道の点（本人に一番近い道の点から三つ戻る）
  let pi = 0, pd = Infinity;
  const gi = Math.min(route.length - 1, F.castleGuideI || 0);
  for (let i = Math.max(0, gi - 15); i <= gi; i++) { const d = Math.hypot(route[i][0] - P.x, route[i][1] - P.z); if (d < pd) { pd = d; pi = i; } }
  // 1/02 10時半 K0102BK：三つ戻りの点は本人から二十五〜三十一m（_shig_bg4 の段4：着いた組が 30m の輪の外の 30〜31m で hold のまま・✕ ally30）。
  //   道のりで十m 以上戻る一番近い点にする（着いた組が本人の 30m に入る）。?k0102bk=0 で前
  let bi = Math.max(0, pi - 3);
  if (K0102BK) { bi = pi; while (bi > 0 && Math.hypot(route[bi][0] - P.x, route[bi][1] - P.z) < 10) bi--; }
  const back = pd < 30 ? { x: route[bi][0], y: 0, z: route[bi][1] } : { x: P.x, y: P.y, z: P.z };
  const cand = [];
  for (const g of A.groups) {
    // 1/02 K0102ES2：持ち場に据えた「後詰」（筒井の後詰 二 16人 hold・fixed が百三十〜百七十m に残り、段4 の 30m の味方 0）も呼ぶ。
    //   名の有る将の手（明智光秀の手・丹羽長秀の備）は布陣なので fixed のまま動かさない。?k0102es2=0 で前
    if (g.team !== me.team || g.isPlayerSquad || g.routed || g.noAI || (g.fixed && !(K0102ES2 && /後詰/.test(g.name || '')) && !(K0102SN && /新手/.test(g.name || ''))) || g === F.ram || gone(g)) continue;
    const live = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut);
    if (live.length < 4) continue;
    const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < 40 || d > 220) continue;
    // 道を駆けている最中（自分が出した道で、行き先が本人の後ろから二十五m 内）はそのまま
    if (g._sgEsc && g.order === 'path' && g.path?.length && rt.t - g._sgEsc < 25) {
      const e = g.path[g.path.length - 1];
      if (Math.hypot(e[0] - back.x, e[1] - back.z) < 25) continue;
    }
    // 敵と斬り合っている組は動かさない（中心の二十m に生きた敵）
    let fight = false;
    for (const u of live) if (u.target?.alive && u.target.team !== me.team && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 20) { fight = true; break; }
    if (fight) continue;
    cand.push({ g, n: live.length, c });
  }
  cand.sort((a, b) => b.n - a.n);
  let sent = 0;
  for (const { g, c } of cand) {
    if (sent >= 2) break;
    const r = sgRouteFrom(rt, c, back);
    if (!r) continue;
    r.push([back.x, back.z]);
    sent++;
    g._sgEsc = rt.t; g._agGo = rt.t + 60;
    g.fixed = false; g.order = 'path'; g.path = r; g.pathIdx = 1; g.dest = null; g.anchor = { x: r[0][0], z: r[0][1] };
    g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.march = true; g.keepMoveOrder = false; g.paceFree = true; g.tailTol = 200;
    for (const u of g.units) if (u.alive) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; u._farPin = null; }
    g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.march = false; q.roadColumn = false; q.followColumnRoad = false; q.formation = 'loose'; q.width = Math.max(q.width || 0, 12); q.seekRange = Math.max(q.seekRange || 0, 24); };
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:後ろへ${g.name}${r.length}(${c.x | 0},${c.z | 0})`);
  }
}
function sgRouteFrom(rt, from, p) {
  const N = sgNav(rt), { pts, adj } = N, A = rt.army, n = pts.length;
  if (!n) return null;
  const near = (q, lim) => { let s = -1, sd = Infinity; for (let i = 0; i < n; i++) { const d = Math.hypot(pts[i][0] - q.x, pts[i][1] - q.z); if (d < sd && d < lim && !A.wallBetween?.(q, -1, { x: pts[i][0], y: 0, z: pts[i][1] })) { sd = d; s = i; } } return s; };
  const s = near(p, 30), t = near(from, 25);
  if (s < 0 || t < 0 || s === t) return null;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  dist[s] = 0;
  for (;;) {
    let u = -1, ud = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || u === t || ud > 220) break;
    done[u] = 1;
    for (const [v, w] of adj[u]) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  if (!Number.isFinite(dist[t])) return null;
  const route = [[from.x, from.z]];
  for (let i = t; i >= 0; i = prev[i]) route.push(pts[i].slice());
  return route.length >= 2 ? route : null;
}
function sgWaveRoute(rt, p) {
  const N = sgNav(rt), { pts, adj } = N, A = rt.army, n = pts.length;
  if (!n) return null;
  // 本人の近くの道の点（塀を挟まない一番近い点）から道のりを測る
  let s = -1, sd = Infinity;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z);
    if (d < sd && d < 30 && !A.wallBetween?.(p, -1, { x: pts[i][0], y: 0, z: pts[i][1] })) { sd = d; s = i; }
  }
  if (s < 0) return null;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  dist[s] = 0;
  for (;;) {
    let u = -1, ud = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || ud > 160) break;
    done[u] = 1;
    for (const [v, w] of adj[u]) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  // 道のりで五十五m より先・真っすぐ四十五m より遠い点のうち、見えない所の一番近い点（無ければ見える所の一番近い点）
  // 12/12 07:20 クラウド 信貴山の持ち主：act bot 携帯 描かず 0701 で、本人が門の外の東 (32,-69) にいる時の二・三波が道のり五十五m 先の (-30,-80) から歩き、
  //   五十秒の波の間に 63→42→52→30m・66→57m と寄り切らず討0のまま次の波・締めになった。見えない所（塀・切岸の裏）に限り、道のり三十八m・真っすぐ三十m まで寄せて出す
  //   （見える所は前のまま五十五m・四十五m。目の前に湧かせない 12/11 の決まりは保つ）。?k1212sg2=0 で前
  let best = -1, bv = Infinity;
  for (let i = 0; i < n; i++) {
    if (!(dist[i] >= 38 && dist[i] <= 160)) continue;
    const far = Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z);
    if (far < 30) continue;
    const seen = inViewSpot(rt, pts[i][0], pts[i][1], 1);
    if ((seen || !K1212SG2) && (dist[i] < 55 || far < 45)) continue;
    const v = dist[i] + (seen ? 200 : 0);
    if (v < bv) { bv = v; best = i; }
  }
  if (best < 0) return null;
  const route = [];
  for (let i = best; i >= 0; i = prev[i]) route.push(pts[i].slice());
  return route.length >= 2 ? route : null;
}
// 12/12 10:5x クラウド 信貴山の持ち主（act bot 携帯 描かず 1037・1042：締めの逆寄せの百七十〜二百五十秒、討0）：波は着いて四十五秒で次の波が出るが、
//   前の波の残りがそのまま本人の周りに居残り、二波・三波と重なって二十五m 内に七十六人・五m 内に十〜十四人が溜まった（重さも上がる）。
//   新しい波が出たら、前の波の残りは崩れて退かせる（遠景へ。討ち取りには数えない）。?k1212kw=0 で前
// 12/19 08時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0751-2・逆寄せの記録 375〜489秒・490〜604秒）：道の網で選んだ見えない出所（道のり三十八〜五十五m）に組んだ新手が、
//   共通の隠し（spawn_hide.js・12/15）で二百十m 先の端の陣へ移されてから歩き、百十m 先の切岸で止まって二波続けて本人へ届かず討0（四十五秒なにも起きない★）。
//   選んだ出所のまま組ませる（k780_jikan.js の k780PlacePop・?k1219wp=0 で前）
shigisan.k780PlacePop = true;
// 12/19 19時 クラウド 信貴山の持ち主（K804・17:43 の行：act bot 携帯 描かず 1729 の三本＝700・740・750秒、1904 の三本は八波目が 714〜725秒に出て 747〜788秒）：
//   逆寄せが八波（k780_jikan.js の既定の上限）で尽き、本人が早く崩す回は十二分（720秒）を割った。上限を十二に延ばし、十三分（END）の刻で締める（数・強さ・波の作りは同じ。?k1219mw=0 で前）
if (!/[?&]k1219mw=0(&|$)/.test(globalThis.location?.search || '')) shigisan.k780MaxWaves = 12;
// 12/24 15:50 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず 1513・1513-2 の逆寄せ：波は本人の五十m に着いてから、かかれまでの歩みで五十二→十七m を四十五秒かけて寄り、
//   着いて四十五秒の打ち切りが先に来て九〜十二波みな「討0」・本人の受けた足軽と侍の傷は一・一＝「侍大将を討て」のまま四十五秒なにも起きない（段 end）が二回）：
//   根来・上田と同じ共通の口で、着いた後も本人から十八m より遠い波の兵は駆けて寄せる（数・刃・強さ・刻は同じ）。?k1224sgrf=0 で前
if (!/[?&]k1224sgrf=0(&|$)/.test(globalThis.location?.search || '')) shigisan.k780RunFar = 18;
// 12/26 23時半 クラウド 信貴山の持ち主（K1497・act bot 携帯 描かず 2343：逆寄せ十一波のうち「了将」四波は本人の討0・「了本」は十五秒ほどで七人討てば次へ・本人の命は四百八十三〜七百九十一秒 百十のまま）：
//   越前・有岡・長篠・木津・須々木と同じ共通の口で、次の波へは本人が波の四割を討った時、波の侍大将は本人が斬り結んでから二十五秒より早く倒れない（味方の刃では六割より下がらない）。
//   人数・出所・寄せ方・描く物は同じ・波は十三分の刻で締めるので長さも同じ。紙 docs/specs/shigisan_wd_1226.md・?k1226wd=0 で前
if (!/[?&]k1226wd=0(&|$)/.test(globalThis.location?.search || '')) { shigisan.k780DoneRate = 0.4; shigisan.k780LeadSec = 25; }
// 12/23 05:50 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0528 の663秒：締めの逆寄せの六〜十二波が侍大将一人しか立たず（送N:1）、
//   出た四秒で尽きた扱い（spent）になり七つの波が二十五秒で流れて十二分を割った＝K1270 の本物の兵の上限（既定百五十）に城の陣が詰まり、新手の名の無い兵が削られていた）：
//   有岡と同じく、波を出す前に本人から九十m 先・画面の外で斬り合っていない兵（組が三人より多い・名の無い者・退いた前の波の兵を先に）を遠景へ退かせ（討ち取りに数えない）、
//   波の枠を空ける。数・強さ・刻は同じ。?k1223wl=0 で前
const K1225SV = !/[?&]k1225sv=0(&|$)/.test(globalThis.location?.search || '');
// 画面の中で霧の果ての手前に映る兵（体のある者）。小牧の K1225VD と同じ見方
function sgSeen(rt, u) { return !!u.mesh && !u.offscreen && (u.camD ?? 999) < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5); }
// この戦の片付け（止まった兵・逃げ兵・上限の空け）の外し口。カメラ九十m 内の映る兵は units.js の despawn が「退く者」に替えて走らせるが、
//   九十m〜霧の果ての映る兵はその場で消えていた→その間の兵は外さず、次の見回り（画面の外か霧の奥へ出た時）に回す（K1225SV）
//   12/25 14時 クラウド 信貴山の持ち主（近づく試し kieru_walk TOUCH=1 WARM=200：本人の三十m 内の逃げ足軽三人が九十m 内で despawn→「退く者」に替わり ✕〔外し 3〕）：
//   九十m 内の映る兵も外さない（画面の外か霧の奥へ出た時だけ外す）。?k1225sv=0 で前
function sgDrop(rt, u) { if (K1225SV && sgSeen(rt, u)) return false; rt.army.despawn(u); return true; }
// 12/25 15時 クラウド 信貴山の持ち主（近づく試し kieru_walk TOUCH=1：K1225SV で映る兵を残すと本物が上限（百五十）に詰まり、本人の五十m 内に来た布陣の行
//   （fujin_light.js の noWake の束）が起きずに四十m の輪で消えた〔束 12・live151〕）：一秒に一度、本人の六十m 内に起きを待つ行があり上限まで二十四人の空きが無ければ、
//   画面の外（霧の奥も）で斬り合わず的も無い名の無い兵を本人から遠い順に退かせ（討ち取りに数えない）、その行の枠を空ける。映る兵には触らない。兵の上限は越えない。?k1225mr=0 で前
const K1225MR = !/[?&]k1225mr=0(&|$)/.test(globalThis.location?.search || '');
const K1225GF = !/[?&]k1225gf=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 18時：遅れた後詰めの移しは映る兵・映る先では行わない
function sgMakeRoom(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!K1225MR || !K1225SV || !me?.alive || !rt.army?.despawn || (F._sgMrT ?? -9) > rt.t - 1) return;
  F._sgMrT = rt.t;
  // 待つ行のうち、軽い描き（fujin_light.js）が今映っていて本人の五十五m 内に来た物だけ（ほかの訳で待つ行には触らない）
  const P = me.pos, pend = (F._fjPend || []).concat(F._fjNext || []), LM = F._fjLight?.m;
  if (!LM || !pend.some((r) => { const L = LM.get(r.key + '|' + (r.name || '') + '|' + Math.round(r._off || 0)); return L && L.visible !== false && Math.hypot(r.x - P.x, r.z - P.z) - Math.max(r.w || 20, r.d || 10) / 2 < 55; })) return;
  const cap = Math.min(REALCAP_Q || 250, realCapOf(rt.def));
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone) live++;
  if (live + 12 < cap) return;   // 空きが十二人あれば行は立つ（fujin_place の近い行の小さな塊）
  F._sgMrT = rt.t + 5;   // 空けた後は六秒待つ（空けては埋まるの繰り返しで敵が痩せない）
  const need = Math.min(24, live + 24 - cap);
  const pick = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing || u.target) continue;
    const g = u.group; if (!g || g.isPlayerSquad || g.isRunner || sgSeen(rt, u)) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 45) continue;
    pick.push([u, d + (u.fleeing || g.routed ? 1000 : 0)]);
  }
  pick.sort((a, b) => b[1] - a[1]);
  let k = 0; for (const [u] of pick) { if (k >= need) break; try { rt.army.despawn(u); k++; } catch (e) { /* 外せなければそのまま */ } }
  if (k && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:sg空${k}`);
}
shigisan.k780Live = (rt, all) => {
  if (!REALCAP_Q || !rt.army?.despawn || /[?&]k1223wl=0(&|$)/.test(globalThis.location?.search || '')) return all;
  let alive = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  const want = alive - (REALCAP_Q - 2 - (rt._k780j?.size || 23));
  if (want <= 0) return all;
  const P = rt.player.u.pos, tm = rt.player.u.team, pick = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing) continue;
    const g = u.group; if (!g || g.isPlayerSquad || g.isRunner) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
    const oldWave = g.name === '取って返す新手' && (g.routed || u.fleeing);
    // 12/25 11:5x UTC クラウド 信貴山の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：前は画面の中でもカメラから六十m（前の波）・九十m より先なら
    //   遠景へ退かせていた＝霧の果て（夜 310m）の手前で映っている兵が消えた。画面の中で霧の果ての手前に映る兵は退かせない（画面の外か霧の奥だけ）。?k1225sv=0 で前
    if (K1225SV && sgSeen(rt, u)) continue;
    if (oldWave) { if (d < 40 || !u.offscreen && (u.camD ?? 0) < 60) continue; pick.push([u, d + 5000]); continue; }
    if (u.target || (g.count || 0) <= 3 || d < 90) continue;
    if (!u.offscreen && (u.camD ?? 0) < 90) continue;
    pick.push([u, d + (u.team === tm ? 1000 : 0)]);
  }
  pick.sort((a, b) => b[1] - a[1]);
  let freed = 0;
  for (const [u] of pick) { if (freed >= want) break; if (u.group.name !== '取って返す新手' && (u.group.count || 0) <= 3) continue; rt.army.despawn(u); freed++; }
  if (freed && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:sg遠${freed}`);
  return all - freed;
};
const K1225WA = !/[?&]k1225wa=0(&|$)/.test(globalThis.location?.search || '');
const K1212KW = typeof location === 'undefined' || !/[?&]k1212kw=0(&|$)/.test(location.search);
const K1219WF = typeof location === 'undefined' || !/[?&]k1219wf=0(&|$)/.test(location.search);
const K1223MH = !/[?&]k1223mh=0(&|$)/.test(globalThis.location?.search || '');
const K1223MI = !/[?&]k1223mi=0(&|$)/.test(globalThis.location?.search || '');
const K1223SG = !/[?&]k1223sg=0(&|$)/.test(globalThis.location?.search || '');
const K1223RE = !/[?&]k1223re=0(&|$)/.test(globalThis.location?.search || '');
const K1224AT = !/[?&]k1224at=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 00時半：攻めの味方の後詰の重なりも四秒に一度まで置き直す
const K1223NR = !/[?&]k1223nr=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 23時半：南口の印の十m 内で到着にならない時も一声と寄せ
// 12/25 10時 クラウド 信貴山の持ち主（act bot 0920-2 の738秒〔倒〕本丸の段で「南口の松永の衆」に横と囲みから八太刀＝K1223RE・NR の寄せが八秒ごとに
//   五人ずつ本人へ足し、斬り合いの最中にも重ねていた）：寄せは「六秒なにも起きない」時の手当てなので、本人の六m 内に本人を的にした敵が三人いる時・命が四割を切った時は寄せない（?k1225mb=0 で前）
const K1225WB = !/[?&]k1225wb=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 10時：締めの逆寄せの新手も四秒に一度・箱で重なりを置き直す
const K1225MB = !/[?&]k1225mb=0(&|$)/.test(globalThis.location?.search || '');
function k1225Busy(rt) {
  if (!K1225MB) return false;
  const me = rt.player?.u; if (!me) return false;
  if (me.hp < me.maxHp * 0.4) return true;
  let c = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === me.team || u.target !== me) continue;
    if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 6 && ++c >= 3) return true;
  }
  return false;
}
const K1223WN = !/[?&]k1223wn=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 16時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1607-2 の732〜735秒：逆寄せの四波目の尾十五人が出所の脇 (43,-67〜-70)、五波目の尾十二人が
//   門の外の塀の脇 (-15,-62) で一歩も動けず、上の二つの外しで静かに消され、二十五人の波が十〜九人に痩せた＝大軍で押し寄せる（K781）が崩れる）：
//   外す前に一度だけ、その波の道（g.path）の点のうち本人から二十八m より遠く本人と塀を挟む所（無ければ四十m より遠い所）で、本人に一番近い点へ置き直す（見えない所の一度の置き直し＝warpedOnce）
//   （画面の外の兵だけ・一人一度まで・置けなければ前と同じく外す。数・強さ・刻は同じ。?k1224wr=0 で前）
const K1224WR = !/[?&]k1224wr=0(&|$)/.test(globalThis.location?.search || '');
function sgWaveRelocate(rt, u, me) {
  if (!K1224WR || u._sgWrN || !me) return false;
  const P = u.group?.path; if (!Array.isArray(P) || P.length < 2) return false;
  let best = null, bd = Infinity;
  for (const q of P) {
    const x = q[0], z = q[1], d = Math.hypot(x - me.pos.x, z - me.pos.z);
    if (d < 28 || d >= bd || Math.hypot(x - u.pos.x, z - u.pos.z) < 6 || rt.world.walkable?.(x, z) === false) continue;
    if (d < 40 && !rt.army.wallBetween?.({ x, y: rt.world.heightAt(x, z), z }, -1, me.pos)) continue;
    bd = d; best = q;
  }
  if (!best) return false;
  u._sgWrN = 1;
  const x = best[0] + (Math.random() - 0.5) * 2, z = best[1] + (Math.random() - 0.5) * 2;
  u.pos.set(x, rt.world.heightAt(x, z), z); u.mesh?.position.copy(u.pos);
  u.warpedOnce = true; u.moveTo = null; u._farWant = null; u._farPin = null; u.target = null; u.aiT = 0; u._sgWuN = 0; u._sgWsN = 0; u._sgWuQ = null; u._sgWsQ = null;
  if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:止まった新手を道へ(${x | 0},${z | 0})`);
  return true;
}
// 12/24 16時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1607-2 の403秒★「行き先があるのに20秒動かない兵」：本丸の段に「松永の東の斜面の備 三 二」の足軽が
//   本丸の東 (15,-132) で攻めの行き先 (-8,-111) と塀を挟み、画面の外・軽外・速さ0 で立つ。斜面の備は小勢・新手の見張りの外だった）：
//   斜面の備の兵が攻めの号令のまま、本人から三十m より遠く本人と塀を挟み、斬り合わず十五秒一m も動かず画面の外なら静かに外す（討ち取りには数えない。?k1224su=0 で前）
const K1225BX = !/[?&]k1225bx=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 09時：味方の組の重なりを見張りと同じ箱で見る
const K1225WG = !/[?&]k1225wg=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 19時：遅れた後詰めの移しの後、一息の見張りの覚えも置き直す
const K1225NP = !/[?&]k1225np=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 18時半：考えの近い兵も置き直した所を留める
const K1226FD = !/[?&]k1226fd=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 11時半：味方の組の百二十m 外で映らない細かい兵も重なりを置き直す
const K1225YA = !/[?&]k1225ya=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 16時半：箱で見る組は同じ組の細かい兵も重なりの相手に数える
const K1224SU = !/[?&]k1224su=0(&|$)/.test(globalThis.location?.search || '');
function sgSlopeUnstuck(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1224SU || !me?.alive || (F._sgSuT || 0) > rt.t) return;
  F._sgSuT = rt.t + 1;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.order !== 'attack' || g.routed || !g.count || !/^松永の(東|西)の斜面の備/.test(g.name || '')) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.atk || u.perch || u.climb || u.name) { u._sgSuN = 0; continue; }
      const q = u._sgSuQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
      u._sgSuQ = { x: u.pos.x, z: u.pos.z };
      const stuck = moved < 1 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 30 && rt.army.wallBetween?.(u.pos, -1, me.pos);
      u._sgSuN = stuck ? (u._sgSuN || 0) + 1 : 0;
      if (u._sgSuN < 15 || !u.offscreen) continue;
      if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:塀の斜面の兵を外す(${u.pos.x | 0},${u.pos.z | 0})`);
      try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ }
    }
  }
  // 12/26 07時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0705 の480秒★「行き先があるのに20秒動かない兵」＝屋敷の家来の足軽が (38,-59) で
  //   行き先 (-2,-82) と塀を挟み画面の外・速さ0.46 のまま立つ、0706 の755秒★＝名の無い味方の足軽が (-11,-123) で行き先 (-25,-125) と塀を挟み同じく立つ。
  //   上の見張りは斜面の備の攻めの兵だけだった）：どの組の名の無い兵も、行き先が五m より先・行き先か本人との間に塀・本人から三十m より遠く・斬り合わず
  //   十五秒一m も動かず、画面の外（霧の奥も・sgDrop が映る兵は外さない）なら静かに外す（討ち取りには数えない。?k1226gu=0 で前）
  //   構えの組（松永屋敷など持ち場で待つ兵）は外さない（一度目の三本で松永屋敷の構えの兵まで二十〜六十人外れたため攻め・寄せ・道の組だけに絞った）
  if (!K1226GU) return;
  for (const g of rt.army.groups) {
    if (!g.count || g.routed || g.order === 'hold' || g.isPlayerSquad || g.isRunner || g.civ || g.interiorHold || g.name === '使番' || /^松永の(東|西)の斜面の備/.test(g.name || '')) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.fleeing || u.atk || u.swing || u.perch || u.climb || u.name || u.type === 'busho' || u.isStruct || u.keep || u.mustLive || u.isStandard || u.isCourier) { u._sgGuN = 0; continue; }
      const w = u._farWant || u.moveTo, q = u._sgGuQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
      u._sgGuQ = { x: u.pos.x, z: u.pos.z };
      const far5 = moved < 1 && w && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) > 5 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 30;
      const walled = far5 && (rt.army.wallBetween?.(u.pos, -1, { x: w.x, y: rt.world.heightAt(w.x, w.z), z: w.z }) || rt.army.wallBetween?.(u.pos, -1, me.pos));
      // 12/26 20時半 K1226LS：塀の無い所でも、組から離れて（同じ手の兵が二m 内に一人もいない＝列の順待ちでない）十八秒一m も動かない画面の外の兵は外す
      const lone = K1226LS && far5 && !walled && !rt.army.units.some((o) => o !== u && o.alive && o.team === u.team && Math.abs(o.pos.x - u.pos.x) < 2 && Math.abs(o.pos.z - u.pos.z) < 2 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2);
      u._sgGuN = walled || lone ? (u._sgGuN || 0) + 1 : 0;
      // 12/27 17時半 K1227EN（act bot 1223-2 の716秒★・2254 の554秒★★「縁の下の組」の足軽が塀に阻まれ映ったまま二十秒動かない）：
      //   映っている兵は外さない（全アカウントの一番の禁止）。代わりに塀を挟まない十五m 内の相手へ的を付け替え、無ければ行き先を捨てて考え直させる（?k1227en=0 で前）
      if (K1227EN && walled && u._sgGuN >= 15 && !u.offscreen) {
        u._sgGuN = 0; u.moveTo = null; u._farWant = null; u.target = null; u.aiT = 0;
        let best = null, bd = 15;
        for (const o of rt.army.units) {
          if (o.team === u.team || !o.alive || o.gone || o.dying || o.isStruct || o.perch || Math.abs(o.pos.x - u.pos.x) > bd || Math.abs(o.pos.z - u.pos.z) > bd) continue;
          const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
          if (d < bd && Math.abs(o.pos.y - u.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, -1, o.pos)) { bd = d; best = o; }
        }
        if (best) u.target = best;
        if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:塀に阻まれ映る兵の的を付け替え(${u.pos.x | 0},${u.pos.z | 0})${best ? '' : '無'}`);
        continue;
      }
      if (u._sgGuN < (walled ? 15 : 18) || !u.offscreen) continue;
      try { if (sgDrop(rt, u) && rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:塀に阻まれた兵を外す(${u.pos.x | 0},${u.pos.z | 0})`); } catch (e) { /* 外せなければそのまま */ }
    }
  }
}
const K1226GU = !/[?&]k1226gu=0(&|$)/.test(globalThis.location?.search || '');
const K1227GH = !/[?&]k1227gh=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 21時台：敵の構えの組は名を問わず重なりを解く
const K1227EN = !/[?&]k1227en=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 17時半：塀に阻まれ映る兵は外さず的を付け替える
const K1228EA = !/[?&]k1228ea=0(&|$)/.test(globalThis.location?.search || '');   // 12/28：敵の攻めの組も名を問わず止まった遠い兵の重なりを置き直す
const K1228FU = !/[?&]k1228fu=0(&|$)/.test(globalThis.location?.search || '');   // 12/28：麓の段も遠い兵の重なりの散らし・置き直しを回す
const K1228GS = !/[?&]k1228gs=0(&|$)/.test(globalThis.location?.search || '');   // 12/28：回り道の印へ六秒進めなければ角を捨てて探し直す
const K1226LS = !/[?&]k1226ls=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 20時半：塀の無い所で組から離れて十八秒動かない画面の外の兵も外す
// 12/25 03時半 クラウド 信貴山の持ち主（act bot 携帯 0255-2・0238 の段4＝下の曲輪の段の行き来）：本人が帯道 (-47,-107)＝印 #19 の手前まで進んだのに、
//   門の近くの持ち場で構える「松永の西の斜面の備 三 一」の兵が四十m 内に残り、それを追って門の内 (-7,-87) まで引き返し、印が #19→#9→#5 と戻った（380→500秒・討0）。
//   城の段で本人が十五の角より先へ進んだ後、本人より六つ以上後ろの角の脇に残る斜面の備（本人の二十五m より遠く、本人の十m 内に兵がいない組）は、
//   取り残されたとして崩れて山の下へ退く（逃げる兵は追わずに先へ進める。前に立つ組・斬り合う組はそのまま。?k1225sb=0 で前）
// 12/25 19時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1931＝1380秒〔失〕：火の回った本丸の段 337→1380秒、本人は南口の印 (0,-83) の
//   十四m 東 (14,-86) で、二m 下の切岸に立つ松永の足軽（命17・攻めの号令）へ七m 先から千秒突き続け、一度も当たらず口へ戻れなかった）：
//   本丸の段（段4）で、本人の十二m 内・高さが一・五m より違い・十五秒一m も動かず斬り合わない敵の名の無い兵は、切岸に取り残されたとして
//   本人から離れる向きへ崩れて退く（消さずに背を見せて逃げる。数・強さは同じ。?k1225lf=0 で前）
const K1225LF = !/[?&]k1225lf=0(&|$)/.test(globalThis.location?.search || '');
function sgLedgeFoe(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1225LF || !me?.alive || F.step !== 4 || (F._sgLfT || 0) > rt.t) return;
  F._sgLfT = rt.t + 1;
  for (const u of rt.army.units) {
    if (u.team === me.team || !u.alive || u.gone || u.fleeing || u.name || u.isStruct || u.perch || u.climb || u.type === 'busho') { u._sgLfN = 0; continue; }
    const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d = Math.hypot(dx, dz);
    if (d > 12 || Math.abs(u.pos.y - me.pos.y) < 1.5) { u._sgLfN = 0; continue; }
    const q = u._sgLfQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
    if (!q || moved >= 1) u._sgLfQ = { x: u.pos.x, z: u.pos.z };
    u._sgLfN = moved < 1 && !u.atk ? (u._sgLfN || 0) + 1 : 0;
    if (u._sgLfN < 15) continue;
    u._sgLfN = 0; u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0;
    const k = d > 0.1 ? 1 / d : 1;
    u.moraleFleeDir = { x: dx * k, z: dz * k };
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:切岸の敵が退く(${u.pos.x | 0},${u.pos.z | 0})`);
  }
}
const K1225SO = !/[?&]k1225so=0(&|$)/.test(globalThis.location?.search || '');
const K1225SB = !/[?&]k1225sb=0(&|$)/.test(globalThis.location?.search || '');
const K1226SD = !/[?&]k1226sd=0(&|$)/.test(globalThis.location?.search || '');
const K1226SL = !/[?&]k1226sl=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 05時 クラウド 信貴山の持ち主：下の曲輪の段が二百秒を越えたら、本人から離れた斜面の備は崩れて退く
// 12/25 21時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2127 の633秒★★「松永屋敷」9人が (101,-202) で hold・九組重なる・qualityAbstract8＝
//   締めの段で手を止めた（noEngage の構え）屋敷の残りの組が、本人から百m 離れた所で持ち場へ寄り直し、四秒ごとの置き直しの間に重なり続けていた（1628・1831・0740 の★★も同じ締めの段）。
//   落城の後（F.ending）、本人から五十m より遠く、誰も画面に映っていない松永屋敷の組は、城が落ちたとして本人から離れる向きへ崩れて退く（消さない。逃げ足は fleeOut で北の果てへ）。?k1225ye=0 で前
const K1225YE = !/[?&]k1225ye=0(&|$)/.test(globalThis.location?.search || '');
function sgEndYashiki(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1225YE || !me?.alive || !F.ending || (F._sgYeT || 0) > rt.t) return;
  F._sgYeT = rt.t + 2;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g._sgYe || !g.count || g.name !== '松永屋敷') continue;
    let n = 0, cx = 0, cz = 0, seen = false;
    for (const u of g.units) if (u.alive && !u.gone) { n++; cx += u.pos.x; cz += u.pos.z; if (sgSeen(rt, u)) seen = true; }
    if (!n || seen) continue;
    cx /= n; cz /= n;
    const d = Math.hypot(cx - me.pos.x, cz - me.pos.z);
    if (d < 50) continue;
    g._sgYe = true;
    g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: (cx - me.pos.x) / d, z: (cz - me.pos.z) / d }; g.focus = null;
    for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:落城で屋敷の残りを退かす(${cx | 0},${cz | 0})`);
  }
}
// 12/25 22時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2227-2 の482秒★★「縁の下の組」5人 (88,-205) attack 行き先無 重なり6組）：
//   続きの段「松永屋敷」の後の寄せが、見えない所の選び（tokugawa_more.js hideFrom0）の遠い手で本人 (14,-85) から百四十m 先の屋敷の内に立ち、
//   段の場所への向け直し（b_depth nudge）は attack・探す広さ九十m なので本人も味方も届かず、その場で重なって止まり、段は本人が一人も討てずに刻切れ（448→506秒）。
//   続きの段の組で、本人から八十m より遠く、誰も画面に映らず、行軍していない組は、本人の今の所へ行軍させる（k712March・本人の七十m 内で元の下知へ）。
//   数・強さ・出所は同じ。消さない・跳ばさない。?k1225fm=0 で前
// 12/25 23時 クラウド 信貴山の持ち主（act bot 携帯 描かず 2242 の688秒★★ 締めの「明智の後詰 二」10人が麓 (98,29) で move・行き先無のまま九組重なる・散らし一秒前）：
//   遠くで止まった寄せを構えに替える手（K1219MR・K1225BM）は、兵の誰かが歩く先を持つ・侍が歩くと数え直す、で外れていた。
//   味方の寄せの組で、本人から百m より遠く、誰も画面に映らず、組の真ん中が十二秒のあいだ三m も動かなければ、その場で構えに替える（構えの散らしと留めが掛かる）。
//   筋書きの「筒井の後詰め」・考えを止めた組（noAI）は外す。数・強さは同じ・消さない・跳ばさない。?k1225fs=0 で前
const K1225FS = !/[?&]k1225fs=0(&|$)/.test(globalThis.location?.search || '');
function sgFarStill(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1225FS || !me?.alive || (F._sgFsT || 0) > rt.t) return;
  F._sgFsT = rt.t + 2;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || g.isPlayerSquad || g.order !== 'move' || g.routed || g.noAI || !g.count || g.name === '筒井の後詰め') { if (g._sgFs) g._sgFs = null; continue; }
    let n = 0, cx = 0, cz = 0, seen = false;
    for (const u of g.units) if (u.alive && !u.gone) { n++; cx += u.pos.x; cz += u.pos.z; if (sgSeen(rt, u)) seen = true; }
    if (!n) continue;
    cx /= n; cz /= n;
    if (seen || Math.hypot(cx - me.pos.x, cz - me.pos.z) < 100) { g._sgFs = null; continue; }
    const S = g._sgFs;
    if (!S || Math.hypot(cx - S.x, cz - S.z) > 3) { g._sgFs = { x: cx, z: cz, t: rt.t }; continue; }
    if (rt.t - S.t < 12) continue;
    g._sgFs = null; g._lsh = null; g._sgMvSt = null; g._sgMvHeld = true; g.histStay = true; g._allOut = null;
    g.order = 'hold'; g.formation = 'yari'; g.width = Math.max(g.width || 0, 10); g.anchor = { x: cx, z: cz };
    g.path = null; g.pathIdx = 0; g.dest = null; g.marching = false; g.onArrive = null; g.keepMoveOrder = false;
    for (const u of g.units) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; }
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:遠く止まった味方の寄せを構えに(${cx | 0},${cz | 0})`);
  }
}
const K1225FM = !/[?&]k1225fm=0(&|$)/.test(globalThis.location?.search || '');
function sgFarMore(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1225FM || !me?.alive || F.ending || F.k652m !== 'on' || (F._sgFmT || 0) > rt.t) return;
  F._sgFmT = rt.t + 2;
  for (const g of F.dp?.cur?.groups || []) {
    if (g.team !== 1 || g.routed || g._k712Walk || g.noAI || !g.count) continue;
    let n = 0, cx = 0, cz = 0, seen = false;
    for (const u of g.units) if (u.alive && !u.gone) { n++; cx += u.pos.x; cz += u.pos.z; if (sgSeen(rt, u)) seen = true; }
    if (!n || seen) continue;
    cx /= n; cz /= n;
    if (Math.hypot(cx - me.pos.x, cz - me.pos.z) < 80) continue;
    g.anchor = { x: me.pos.x, z: me.pos.z };
    k712March(rt, g, { x: me.pos.x, z: me.pos.z });
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:遠い続きの寄せを本人へ行軍(${cx | 0},${cz | 0})`);
  }
}
// 12/26 07時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0733 の段4「北尾根の下の曲輪を取る」220→363秒・本人の討ち取り1：
//   K1226SD で脇・後ろの斜面の備が退いた後、本人は 293〜363秒の七十秒、尾根道 #11→#17 を一人で歩き二十二m 内に敵がいなかった（記録「近0」が続いた）。
//   一段で討つ数は一〜二人＝K1497「易しすぎ」・「斬り合う相手が少なくて退屈」（0551-3 の 13分で12人・0600 の 13分で8人）の根）：
//   曲輪の段で本人の二十二m 内に敵の兵がいない時が十五秒続いたら、道で本人の今の角から一〜六先にいる敵の組（三十〜九十m・退いていない・櫓の上でない）の
//   近い一組の槍・刀の兵（弓・鉄砲は除く）八人までを本人へ寄せる（歩いて来る。数・強さは同じ・消さない・跳ばさない・二十五秒に一度まで。?k1226qp=0 で前）
const K1226QP = !/[?&]k1226qp=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 23時台 クラウド 信貴山の持ち主（act bot 携帯 描かず 2351・2352：段4 190→498秒・198→486秒で本人の討5・2。本人は門の内 #1〜#5 で
//   松永の東・西の斜面の備を追い、記録は「押」「隔」＝斜面の上・板壁の向こうの相手に刃が届かないまま三百秒。その間も二十二m 内に敵がいるので K1226QP の寄せが掛からなかった）：
//   静けさの数えで、刃の届かない敵（塀の向こう・高低二・五m 超）は数えない＝届く相手がいない時が十五秒続けば道の先の組を寄せる。数・強さは同じ。紙 docs/specs/shigisan_qr_1226.md・?k1226qr=0 で前
const K1226QR = !/[?&]k1226qr=0(&|$)/.test(globalThis.location?.search || '');
// 弓・鉄砲は塀や櫓から射るので寄せない（槍と刀の兵だけ）
function sgQpMelee(u) { return siegeFighter(u) && !u.fleeing && !u.perch && !u.gone && u.type !== 'bow' && u.type !== 'gun'; }
function sgQuietPull(rt) {
  const me = rt.player?.u, F = rt.flags, route = F.castleRoute;
  if (!K1226QP || !me?.alive || F.ending || !route || F.step !== 3.5 || (F._sgQpT || 0) > rt.t) return;
  F._sgQpT = rt.t + 1;
  const P = me.pos;
  let foeNear = false;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === me.team || u.fleeing || u.isStruct) continue;
    if (Math.abs(u.pos.x - P.x) < 22 && Math.abs(u.pos.z - P.z) < 22 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 22) {
      // 12/26 23時台 K1226QR：塀・板壁の向こうか、二・五m より高低の違う斜面の上の敵（本人の刃が届かない）は「近くにいる」と数えない
      if (K1226QR && (Math.abs(u.pos.y - P.y) > 2.5 || rt.army.wallBetween?.(P, -1, u.pos))) continue;
      foeNear = true; break;
    }
  }
  if (foeNear) { F._sgQpQ = rt.t; return; }
  if (F._sgQpQ == null) F._sgQpQ = rt.t;
  if (rt.t - F._sgQpQ < 15 || (F._sgQpLast ?? -99) > rt.t - 25) return;
  const curI = Math.max(F.castleGuideI || 1, F._sgSbMax || 1);
  let bestG = null, bestD = Infinity;
  for (const g of rt.army.groups) {
    if (g.team === me.team || g.routed || g.isRunner || g.noAI || !g.count || g.order === 'flee') continue;
    let n = 0, cx = 0, cz = 0;
    for (const u of g.units) if (sgQpMelee(u)) { n++; cx += u.pos.x; cz += u.pos.z; }
    if (n < 2) continue;
    cx /= n; cz /= n;
    const d = Math.hypot(cx - P.x, cz - P.z);
    if (d < 30 || d > 90 || d >= bestD) continue;
    let si = -1, sd = Infinity;
    for (let i = 0; i < route.length; i++) { const r = Math.hypot(cx - route[i][0], cz - route[i][1]); if (r < sd) { sd = r; si = i; } }
    if (si < curI + 1 || si > curI + 6 || sd > 30) continue;
    bestG = g; bestD = d;
  }
  if (!bestG) return;
  F._sgQpLast = rt.t; F._sgQpQ = rt.t;
  const pick = bestG.units.filter(sgQpMelee)
    .sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z)).slice(0, 8);
  bestG.focus = me; bestG.seekRange = Math.max(bestG.seekRange || 0, 95); bestG.aggro = Math.max(bestG.aggro || 0, 95);
  for (const u of pick) { u.target = me; u.aiT = 0; }
  if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:静けさに道の先の組を寄せる(${bestG.name || '-'}×${pick.length},${bestD | 0}m)`);
}
// 12/27 05時 クラウド 信貴山の持ち主（K1497「易しすぎ」・act bot 携帯 描かず THREE_LOCAL --speed=4 0303 の段4 339〜345秒：
//   「松永の西の斜面の備」が本人の一〜三m・高低差〇・六m 内・塀なしで四〜五人並ぶのに、皆が味方を的にしたまま（tO）で本人の命110 が減らない。
//   0508 の一本でも段4（249→786秒）で本人へ届いた太刀は二十一・命は110 のまま）：
//   曲輪の段（3.5・4）で、本人の三m 内に味方を的にしたまま並ぶ敵がいて、本人を的にする敵が三m 内に三人に足りない時は、
//   近い者から三人になるまで本人を的にさせる（振りかぶり中・組み打ち中・逃げる者・塀越し・高低差二m 超は外す。兵の数・出し入れ・強さは同じ。?k1227cf=0 で前）
const K1227CF = typeof location === 'undefined' || !/[?&]k1227cf=0(&|$)/.test(location.search);
function sgCloseFace(rt) {
  const me = rt.player?.u, F = rt.flags;
  if (!K1227CF || !me?.alive || F.ending || !(F.step === 3.5 || F.step === 4) || (F._sgCfT || 0) > rt.t) return;
  F._sgCfT = rt.t + 1;
  const A = rt.army, cand = [];
  let onMe = 0;
  for (const u of A.units) {
    if (!u.alive || u.team === me.team || u.dying || u.gone || u.fleeing || u.isStruct || u.civ || u.noTarget || u.group?.routed || u.group?.k826) continue;
    const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d2 = dx * dx + dz * dz;
    if (d2 > 9 || Math.abs(u.pos.y - me.pos.y) > 2) continue;
    if (u.target === me) { onMe++; continue; }
    if (!u.target || u.swing || u.atk || u.bind || u.type === 'gun' || u.type === 'bow') continue;
    if (A.wallBetween?.(me.pos, -1, u.pos)) continue;
    cand.push([d2, u]);
  }
  if (onMe >= 3 || !cand.length) return;
  cand.sort((p, q) => p[0] - q[0]);
  for (let i = 0; i < cand.length && onMe < 3; i++, onMe++) {
    const u = cand[i][1];
    u.target = me; u.aiT = 2;
  }
}
function sgSlopeBypass(rt) {
  const me = rt.player?.u, F = rt.flags, route = F.castleRoute;
  if (!K1225SB || !me?.alive || F.ending || !route || !(F.step === 3.5 || F.step === 4) || (F._sgSbT || 0) > rt.t) return;
  F._sgSbT = rt.t + 1;
  if (F._sgSbRoute !== route) { F._sgSbRoute = route; F._sgSbMax = F.castleGuideI || 1; }
  F._sgSbMax = Math.max(F._sgSbMax, F.castleGuideI || 1);
  const maxI = F._sgSbMax;
  // 12/25 04時 同じ持ち主（act bot 携帯 0355 の段4 153→643秒：門が破れた後も本人が門の外の南 (37,-43)・(-6,-36) の斜面の備を追って
  //   三百秒門の外を行き来し、印が #1〜#5 から進まなかった）：門が破れて三十秒より後、門の外（門より四m 南）に残る斜面の備は、
  //   本人の六m 内に兵がいなければ門から離れる向きへ崩れて退く（?k1225so=0 で前）
  if (F._sgSbStep !== F.step) { F._sgSbStep = F.step; F._sgSbStepT = rt.t; }
  const outGate = K1225SO && F.step === 3.5 && rt.t - F._sgSbStepT > 30;
  // 12/26 05時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0528 の段4 159→422秒・0350-2 の 274→740秒：
  //   本人が門の内を西へ #9 (-5,-87) まで進んだ後、道から三十m 余り東の斜面 (29〜58,-65〜-89) の「東の斜面の備」に寄られて追い、
  //   印が #9→#4→#1 と戻って口まで百三十〜百六十m のまま進まない）：曲輪の段で本人が道の六の角より先へ進んだら、
  //   本人の今の角より二つ先までの所で、道から二十五m より外か四つより後ろの角に残る斜面の備は、本人の十m 内に兵がいず十八m より遠ければ本人から離れる向きへ崩れて退く
  //   （先の本丸の段の備は残す）
  //   （消さない・跳ばさない・数は同じ。?k1226sd=0 で前）
  const side = K1226SD && F.step === 3.5 && maxI >= 6;
  // 12/26 05時 クラウド 信貴山の持ち主（act bot 携帯 0350-2 の段「北尾根の下の曲輪を取る」274→740秒・討6：本人が門の内の東西の斜面 (0,-33)〜(54,-54) で
  //   東・西の斜面の備を順に追い、案内が #1/#2 の間で戻り続けて曲輪の口まで百三十〜百六十m のまま。十五の角より手前なので上の取り残しに掛からない）：
  //   この段が二百秒を越えたら、本人の十m 内に兵のいない二十五m より遠い斜面の備は、本人から離れる向きへ崩れて退く（近くで斬り合う備は残す。?k1226sl=0 で前）
  const late = K1226SL && F.step === 3.5 && rt.t - F._sgSbStepT > 200;
  if (maxI < 15 && !outGate && !late && !side) return;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g._sgSb || !g.count || !/^松永の(東|西)の斜面の備/.test(g.name || '')) continue;
    let n = 0, cx = 0, cz = 0, near = false, close = false;
    for (const u of g.units) if (u.alive && !u.gone) {
      n++; cx += u.pos.x; cz += u.pos.z;
      const du = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (du < 10) near = true;
      if (du < 6) close = true;
    }
    if (!n) continue;
    cx /= n; cz /= n;
    if (outGate && !close && cz > GATE.z + 4) {
      const dG = Math.hypot(cx - GATE.x, cz - GATE.z) || 1;
      g._sgSb = true;
      g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: (cx - GATE.x) / dG, z: (cz - GATE.z) / dG }; g.focus = null;
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
      if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:門の外の斜面の備を退かす(${cx | 0},${cz | 0})`);
      continue;
    }
    if (side && !near) {
      const dS = Math.hypot(cx - me.pos.x, cz - me.pos.z);
      let si = -1, sd = Infinity;
      for (let i = 0; i < route.length; i++) { const d = Math.hypot(cx - route[i][0], cz - route[i][1]); if (d < sd) { sd = d; si = i; } }
      if (dS >= 18 && si <= maxI + 2 && (sd > 25 || si <= maxI - 4)) {
        g._sgSb = true;
        const fx = (cx - me.pos.x) / dS, fz = (cz - me.pos.z) / dS;
        g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: fx, z: fz }; g.focus = null;
        for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
        if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:脇の斜面の備を退かす(${cx | 0},${cz | 0})#${si}/${maxI}`);
        continue;
      }
    }
    if ((maxI < 15 && !late) || near) continue;
    const dMe = Math.hypot(cx - me.pos.x, cz - me.pos.z);
    if (dMe < 25) continue;
    if (late && maxI < 15) {
      g._sgSb = true;
      const lx = (cx - me.pos.x) / dMe, lz = (cz - me.pos.z) / dMe;
      g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: lx, z: lz }; g.focus = null;
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
      if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:長い段の斜面の備を退かす(${cx | 0},${cz | 0})`);
      continue;
    }
    let bi = -1, bd = 30;
    for (let i = 0; i <= Math.min(maxI, route.length - 1); i++) {
      const d = Math.hypot(cx - route[i][0], cz - route[i][1]);
      if (d < bd) { bd = d; bi = i; }
    }
    if (bi < 0 || bi > maxI - 6) continue;
    g._sgSb = true;
    const fx = (cx - me.pos.x) / dMe, fz = (cz - me.pos.z) / dMe;
    g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: fx, z: fz }; g.focus = null;
    for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; u.aiT = 0; u.moraleFleeDir = g.fleeDir; }
    if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:通り過ぎた斜面の備を退かす(${cx | 0},${cz | 0})#${bi}/${maxI}`);
  }
}
function sgWaveUnstuck(rt) {
  const me = rt.player?.u;
  if (me?.alive && !/[?&]k1220wu=0(&|$)/.test(globalThis.location?.search || '') && !((rt.flags._sgWuT || 0) > rt.t)) {
    rt.flags._sgWuT = rt.t + 1;
    for (const q of rt.army.groups) {
      if (q.team !== 1 || q.name !== '取って返す新手' || q.order === 'flee' || q.routed || !q.count) continue;
      for (const u of q.units) {
        if (!u.alive || u.gone || u.fleeing || u.atk || u.perch || u.climb) { u._sgWuN = 0; continue; }
        const p0 = u._sgWuQ, moved = p0 ? Math.hypot(u.pos.x - p0.x, u.pos.z - p0.z) : 9;
        u._sgWuQ = { x: u.pos.x, z: u.pos.z };
        const w = u._farWant || u.moveTo, dm = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z), wFar = w && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) > 5;
        // 12/23 17:50 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1735 の840秒★★「行き先があるのに20秒動かない兵」三回：
        //   取って返す新手の足軽と弓が門の外の西 (-11,-74) で、本人から二十二m・行き先 (-22,-78) の十一m 手前に速さ0・態[軽外]で立つ。
        //   上の外しは本人から三十m より遠い兵だけだった）：画面の外で軽く回る兵（qualityAbstract）は、本人から十二m より遠ければ、
        //   行き先が五m より先のまま十二秒一m も動かない時に同じく静かに外す（画面の中・斬り合う兵は外さない。?k1223wn=0 で前）
        const near = K1223WN && u.qualityAbstract && dm > 12 && wFar;
        const stuck = moved < 1 && (near || dm > 30 &&
          (wFar || rt.army.wallBetween?.(u.pos, -1, me.pos)));
        u._sgWuN = stuck ? (u._sgWuN || 0) + 1 : 0;
        if (u._sgWuN < 12 || !u.offscreen) continue;
        if (sgWaveRelocate(rt, u, me)) continue;
        if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:止まった新手を外す(${u.pos.x | 0},${u.pos.z | 0})`);
        try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ }
      }
    }
  }
}
shigisan.k780WaveTick = (rt, W) => {
  const g = W?.g, me = rt.player?.u;
  // 12/24 16時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1543・1543-2：K1224SGRF で波は十五〜三十秒で本人の十m に着くのに、九波みな本人の討0）：
  //   本人の相手枠（sgFront・sgRest・playerOpeningBlocked）は筋書きの update で作るが、逆寄せの間は update が止まる（k780_jikan.js の frozen）ため、
  //   枠は波の前の古い兵のまま・新手はみな枠の外＝十m の輪で構えて待ち、本人を打たず本人の狙いにも入らなかった。
  //   逆寄せの間はここで半秒ごとに枠を作り直す（三人まで・休み無し・決まりは前と同じ）。?k1224wf=0 で前
  const F0 = rt.army?.shigisanFlags;
  if (g && me?.alive && F0 && Array.isArray(F0.sgFront) && !/[?&]k1224wf=0(&|$)/.test(globalThis.location?.search || '') && !((F0._sgWfT || 0) > rt.t)) {
    F0._sgWfT = rt.t + 0.5; F0.sgFront.length = 0; F0.sgRest = false;
    const L = [];
    for (const u of rt.army.units) {
      if (u.team === me.team || !u.alive || u.fleeing || u.woundOut || u.gone || u.noTarget || u.isStruct || u.group?.ambush) continue;
      if ((u.type === 'gun' || u.type === 'bow') && !u.sidearm) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d > 12 || Math.abs(u.pos.y - me.pos.y) > 3 || !localClear(rt.army, u.pos, me.pos, true)) continue;
      u.sgDistance = d; L.push(u);
    }
    L.sort((a, b) => a.sgDistance - b.sgDistance);
    for (let i = 0; i < Math.min(3, L.length); i++) F0.sgFront.push(L[i]);
    for (const u of rt.army.units) if (u.team === 1) {
      const ranged = (u.type === 'gun' || u.type === 'bow') && !u.sidearm;
      u.playerOpeningBlocked = !ranged && !F0.sgFront.includes(u) && !(K1224CS && (u._sgCornerT || 0) > rt.army.time);
    }
  }
  // 12/25 23時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 2330 の侍大将の段 429→789秒：新手は本人から三十二m の塀の向こうに出るので、
  //   組の真ん中が五十m 内＝「着いた」と出た途端に数え始め（k780_jikan.js の W.arr）、頭が道を回って本人の十m に届く四十五秒目に次の波が出て前の波は退き、
  //   初めの三波は本人の討0・「侍大将を討て」のまま四十六秒なにも起きない★）：波の兵の誰かが本人の十五m 内に来るまでは「着いた」の刻を今に置き続ける
  //   （一度届けば前のまま。出て百十秒の打ち切り・数・強さは同じ。?k1225wa=0 で前）
  if (K1225WA && g && W.arr != null && !W._sgArrOk && me?.alive) {
    let hd = Infinity;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < hd) hd = d; }
    if (hd > 15) W.arr = rt.t; else W._sgArrOk = true;
  }
  if (K1212KW && g && rt.flags._sgLastWave !== g) {
    const old = rt.flags._sgLastWave; rt.flags._sgLastWave = g;
    if (old && old !== g && old.count && !old.routed) { old.focus = null; old.noRout = false; old.order = 'flee'; old.routed = true; rt.army.routStep?.(old, 0); rt._k780j?.log?.push(`${rt.t | 0}:前の波を退かせ${old.count}`); }
  }
  // 12/19 08時 クラウド 信貴山の持ち主（K1219WP の後 act bot 携帯 描かず 0757 の三本＝波が届くようになり、本人が十五〜三十秒で命二割の「退」に締まって 462〜546秒＝十二分に届かず）：
  //   新手の本人への一太刀は斜面の備・小勢と同じ六割に（味方との斬り合い・数・強さは同じ。?k1219wd=0 で前）
  // 12/19 08:4x クラウド 信貴山の持ち主（act bot 携帯 描かず 0823：本丸を 359秒で落とし、逆寄せの三波目の 540秒に命二割の「退」で締めて 541秒＝十二分に届かず）：
  //   波が組まれる時に本人の命が半分を切っていたら、その波の本人への一太刀は三割五分に（波の数・強さ・味方との斬り合いは同じ。?k1219wh=0 で前）
  //   → 組む時だけ見ても、命九割で組まれた波に十五秒で97→40 と削られ 614・678秒に「退」で締まった（act bot 0850・0850-2）。波の間ずっと本人の命を見て、
  //   半分を切ったら三割五分・三割五分を切ったら二割五分に下げる（戻れば六割に戻す）
  if (g && (g.dmgMultPlayer == null || g._sgDmW) && !/[?&]k1219wd=0(&|$)/.test(globalThis.location?.search || '')) {
    const r = me ? me.hp / Math.max(1, me.maxHp) : 1, wh = !/[?&]k1219wh=0(&|$)/.test(globalThis.location?.search || '');
    g.dmgMultPlayer = wh && r < 0.35 ? 0.25 : wh && r < 0.5 ? 0.35 : 0.6; g._sgDmW = true;
  }
  // 波の頭の所と号令を十五秒ごとに記録へ（描かずの見張りで止まる所を見る。記録だけ）
  if (g && me && rt._k780j?.log && (rt.t - (g._sgHL || -99)) >= 15) {
    g._sgHL = rt.t; let h = null, hd = Infinity, t = null, td = -1;
    for (const u of g.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < hd) { hd = d; h = u; } if (d > td) { td = d; t = u; } }
    if (t && td - hd > 30) rt._k780j.log.push(`${rt.t | 0}:尾(${t.pos.x | 0},${t.pos.z | 0})${t.qualityAbstract ? '遠' : ''}${t.moveTo ? '行' : ''}${t.offscreen ? '外' : ''}要(${g.anchor?.x | 0},${g.anchor?.z | 0})待${(g._waitT || 0) | 0}`);
    if (h) rt._k780j.log.push(`${rt.t | 0}:頭(${h.pos.x | 0},${h.pos.z | 0})${g.order}${g.pathIdx ?? ''}/${g.path?.length ?? ''}${h.target ? '的' : ''}${rt.army.wallBetween?.(h.pos, -1, me.pos) ? '塀' : ''}命${me.hp | 0}`);
  }
  if (g && g._sgWaveRouted && g.order === 'path' && me?.alive && g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 14)) g.onArrive?.(g);
  // 12/19 11時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1046 の 476〜631秒：三波続けて新手の頭が本人と塀を挟んだまま 35→46m・42→30m と寄り切らず討0、
  //   締めの段の討ちが4で「斬り合う相手が少ない」）：道を歩き終えて攻めに替わった波の頭が、本人と塀を挟んで二十m より遠く、十五秒で五m も寄らなければ、
  //   今いる所から本人の近くの道の点まで、城の道の網を通る道を引き直して列で歩かせる（一つの波に二度まで。数・強さ・刻は同じ。?k1219wr2=0 で前）
  // 12/19 12時 クラウド 信貴山の持ち主（act bot 携帯 描かず 1153 の 604〜653秒・654〜703秒：二波続けて新手が出所から道の一つ目の点へ向かう途中の塀の裏
  //   (-20,-103)・(6,-85) で path1/5 のまま三十六〜三十九m 止まり、「取って返す敵の新手を退けよ」のまま四十六秒なにも起きない★）：
  //   道を歩く間（path）に止まった波も同じく引き直す（?k1219wr3=0 で前）
  const wr3 = !/[?&]k1219wr3=0(&|$)/.test(globalThis.location?.search || '');
  if (K1219WR2 && g && g._sgWaveRouted && (g.order === 'attack' || wr3 && g.order === 'path') && me?.alive && (g._sgReN || 0) < 2) {
    let h = null, hd = Infinity;
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < hd) { hd = d; h = u; } }
    const S = g._sgReSt;
    // 12/26 05時 クラウド 信貴山の持ち主（act bot 0351 の侍大将の段 629〜693秒：二波目の頭が (6,-89)・(7,-88) で本人 (-11,-96) と塀を挟んで十九〜二十m に止まり、
    //   二十m の縛りの内側なので引き直しに掛からず「侍大将を討て」のまま四十五〜四十六秒なにも起きない★が二度）：塀を挟む間は十m まで、止まりの見極めは十秒で引き直す（?k1226wn=0 で前）
    if (!h || hd < (K1226WN ? 10 : 20) || !rt.army.wallBetween?.(h.pos, -1, me.pos)) g._sgReSt = null;
    else if (!S || hd < S.d - (K1226WN ? 3 : 5)) g._sgReSt = { d: hd, t: rt.t };
    else if (rt.t - S.t >= (K1226WN ? 10 : 15)) {
      g._sgReSt = null; g._sgReN = (g._sgReN || 0) + 1;
      const r = sgRouteFrom(rt, h.pos, me.pos);
      if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:引き直し${r ? r.length : 0}(${h.pos.x | 0},${h.pos.z | 0})`);
      if (r) {
        g.order = 'path'; g.path = r; g.pathIdx = 1; g.dest = null; g.anchor = { x: r[0][0], z: r[0][1] };
        g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.march = true; g.keepMoveOrder = false; g.tailTol = 30;
        if (K1219WF) { g.paceFree = true; g.tailTol = 200; }
        for (const u of g.units) { u.aiT = 0; u.target = null; u.moveTo = null; u._farWant = null; u._farPin = null; }
        g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.march = false; q.roadColumn = false; q.followColumnRoad = false; q.formation = 'loose'; q.width = Math.max(q.width || 0, 12); };
      }
    }
  }
  // 12/20 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0133-3 の726秒★：締めの逆寄せの侍一人が (-13,-74) で塀に阻まれ、
  //   塀の向こう三十一m の本人を的にしたまま二十秒立つ）：初めの試し＝道の網の次の点を行き先にする、は 0249 の三本で同じ兵に七〜八回掛かり
  //   一歩も動かなかった（塀の内の (17,-122)・(-13,-52) は二十五m 内に塀を挟まない道の点が無い）。波の兵が本人と塀を挟んで三十m より遠く、
  //   十二秒一m も動かず斬り合わず画面の外なら、味方の止まりと同じく静かに外す（討ち取りには数えない。波の数・刻は同じ。?k1220ws=0 で前）
  if (g && me?.alive && g.order !== 'flee' && !g.routed && !/[?&]k1220ws=0(&|$)/.test(globalThis.location?.search || '') && !((g._sgWsT || 0) > rt.t)) {
    g._sgWsT = rt.t + 1;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.atk || u.perch || u.climb) { u._sgWsN = 0; continue; }
      const q = u._sgWsQ, moved = q ? Math.hypot(u.pos.x - q.x, u.pos.z - q.z) : 9;
      u._sgWsQ = { x: u.pos.x, z: u.pos.z };
      const stuck = moved < 1 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 30 && rt.army.wallBetween?.(u.pos, -1, me.pos);
      u._sgWsN = stuck ? (u._sgWsN || 0) + 1 : 0;
      if (u._sgWsN < 12 || !u.offscreen) continue;
      if (sgWaveRelocate(rt, u, me)) continue;
      if (rt._k780j?.log) rt._k780j.log.push(`${rt.t | 0}:塀の兵を外す(${u.pos.x | 0},${u.pos.z | 0})`);
      try { sgDrop(rt, u); } catch (e) { /* 外せなければそのまま */ }
    }
  }
  // 12/20 06時 クラウド 信貴山の持ち主（act bot 携帯 描かず 0529-2 の794秒★★「取って返す新手」25人が門の外の西 (-32,-68) で hold・行き先無のまま十六組重なる・
  //   四人が (-44.4,-69.8)・三人が (-41.6,-67.1) の同じ一点に速さ0で立ち、十三〜十七m 東の行き先へ歩けない。本人とは塀を挟まず上の外しに掛からない。
  //   次の波に替わった前の波の組（W.g でない）は外しの見張りの外だった）：前の波も含め、取って返す新手の兵が本人から三十m より遠く画面の外で、
  //   十二秒一m も動かず斬り合わず、本人と塀を挟むか行き先が五m より先なら、同じく静かに外す（討ち取りには数えない。今の波の数・刻は同じ。?k1220wu=0 で前）
  sgWaveUnstuck(rt);
  const route = rt.flags._sgWaveRoute;
  if (!route || !g || g._sgWaveRouted) return;
  g._sgWaveRouted = true; rt.flags._sgWaveRoute = null;
  const L = rt._k780j?.log, e = route[route.length - 1];
  if (L) L.push(`${rt.t | 0}:道${route.length}(${route[0][0] | 0},${route[0][1] | 0})→(${e[0] | 0},${e[1] | 0})本人(${me?.pos.x | 0},${me?.pos.z | 0})`);
  g.fixed = false; g.order = 'path'; g.path = route; g.pathIdx = 1; g.dest = null;
  g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.march = true; g.keepMoveOrder = false; g.tailTol = 30;
  // 12/19 14時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 1423-2：逆寄せの七波のうち四波が 討0 のまま五十秒で次の波に替わり、
  //   「取って返す敵の新手を退けよ」のまま四十六秒なにも起きない★が二度。記録＝波の頭は道の一つ目の点で「待9〜55」＝
  //   共通の隠し（spawn_hide.js）で百m 先の端に出た尾を待って止まり、十五秒で五m しか寄らなかった）：
  //   逆寄せの波は「駆けて寄せる」隊（army_groups.js の paceFree）にし、列の伸び（tailTol）も二百m まで許して頭を先に本人へ寄せる
  //   （遅れた兵は駆けて追い付く。数・強さ・刻は同じ。?k1219wf=0 で前）
  if (K1219WF) { g.paceFree = true; g.tailTol = 200; }
  g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.march = false; q.roadColumn = false; q.followColumnRoad = false; q.formation = 'loose'; q.width = Math.max(q.width || 0, 12); };
};
const K1228BD = !/[?&]k1228bd=0(&|$)/.test(globalThis.location?.search || '');
// 12/28 15時 クラウド 信貴山の持ち主（K1228EW・急がば回れ：act bot 携帯 描かず THREE_LOCAL --speed=4 1502 の三本で「松永軍の侍大将を討て」が 117・205・272秒、
//   1502-2 は 669→840秒の間 本人が (-13,-80) に速0 で立ち討8→9＝bot が締め（F.ending）の間ずっと天守を眺めて、逆寄せの波へ一歩も寄らない。人は波と斬り合う）：
//   締めの間でも逆寄せの波（k780_jikan.js の wave）が場に居る間は、波の兵の一番近い者（届く高さを先に）へ寄って突く（bot だけ・戦の作り・兵・波は一字も触らない。?k1228ew=0 で前）
const K1228EW = !/[?&]k1228ew=0(&|$)/.test(globalThis.location?.search || '');
function sgBot(b, inp, { goTo, patientStrike, strikeTarget }) {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  if (!u.alive) return;
  if (F.ending) {
    inp.k.clear(); inp.e.clear(); inp.axis = null;
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false; inp.guardHold = false;
    const wg = K1228EW && !b.over && b._k780j && !b._k780j.done ? b._k780j.wave?.g : null;
    if (wg && wg.count && !wg.routed) {
      let tg = null, td = Infinity;
      for (const o of wg.units) {
        if (!o.alive || o.gone || o.fleeing || o.team === u.team) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) + (Math.abs(o.pos.y - u.pos.y) > 1.5 ? 40 : 0);
        if (d < td) { td = d; tg = o; }
      }
      if (tg) {
        const e = strikeTarget(b, 6) || tg, d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.7 : 2.8;
        if (p.lock && p.lock !== e) inp.e.add('KeyQ');
        p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        if (d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
        patientStrike(p, inp, e, d);
        return;
      }
    }
    const keep = b.markers.find((m) => m.id === 'keep');
    if (!keep || b.over || b.ended) return;
    if (p.lock) inp.e.add('KeyQ');
    const x = KEEP_AT.x, z = KEEP_AT.z, eye = b.camera.position;
    p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); p.camYawOff = 0;
    p.pitch = Math.max(-.5, Math.min(.55, Math.atan2(
      b.world.heightAt(x, z) + KEEP_AT.viewH - eye.y,
      Math.max(1, Math.hypot(x - eye.x, z - eye.z)))));
    p.lookIdle = 0;
    return;
  }
  // 傷は自然に戻らず、手当ても五％まで。処置を済ませたら任務へ戻る。
  const canTreat = p.treatmentLeft > 0 && !p.bandaged && !p.mounted;
  if (u.hp < u.maxHp * 0.5 && canTreat && b.t >= (b._sgTreatRetry || 0)) b.botRest = true;
  if (!canTreat || u.hp >= u.maxHp * 0.5) { b.botRest = false; b._sgTreatSince = null; }
  if (b.botRest) {
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
    if (p.treatmentReady) { b._sgTreatSince = null; inp.k.add('KeyE'); return; }
    // 味方が動き続ける、または坂の向こうにいて手当てできない時は、追い続けず任務へ戻る。
    if (b._sgTreatSince == null) b._sgTreatSince = b.t;
    if (b.t - b._sgTreatSince > 25) {
      b.botRest = false; b._sgTreatSince = null; b._sgTreatRetry = b.t + 30;
    }
    // 麓の定点で待つと味方から離れ、傷を縛れない。近い味方へ戻って止まる。
    let mate = null, md = Infinity;
    for (const o of b.army.units) {
      if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.type === 'dummy' || o.noTarget ||
          Math.abs(o.pos.y - u.pos.y) >= 3 || b.army.wallBetween(u.pos, -1, o.pos)) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < md) { mate = o; md = d; }
    }
    if (b.botRest && mate) { goTo(p, inp, mate.pos.x, mate.pos.z, 4); return; }
    if (b.botRest) { b.botRest = false; b._sgTreatSince = null; b._sgTreatRetry = b.t + 30; }
  }
  // 柵越しに届く打ち手を先に受け、構えを解く間は反撃の相手を保つ。
  // 毎回いちばん近い兵へ替えると、半秒の待ちをやり直して突けなくなる。
  // 門を破る段では、柵越しに槍が届く木戸の弓を突き続けて門へ行かないことがあった。柵の向こうの相手は門の後に回す。
  let e = strikeTarget(b, F.step === 2 || F.step >= 3.5 ? 6 : 12);
  if (e && F.step === 3 && b.army.wallBetween(u.pos, -1, e.pos)) e = null;
  // 11/17 K358：曲輪の段で、塀越しの足軽（命28のまま）を九分突き続けて倒れた（act bot・interior 226〜762秒）。
  //   同じ相手の命が十二秒減らない時は、二十秒その相手を外して道の案内へ戻る。
  if (e && e.botSkipUntil > b.t) e = null;
  // 11/18 K358（act bot・曲輪の段で三十秒以上止まる二つ）：
  //   ①坂の上の段（高さの差 0.8m 超）の敵は突きが届かず命が減らない。二人を交互に狙い直すと、下の「同じ相手」の見張りが毎回やり直しになった。
  //   ②物見櫓の上の守り（高さの差 2m 超）を追って櫓へ登り、降りられなくなった（cloud-26 の櫓の守り）。
  //   本人の段より 0.8m 以上高い・低い相手は、道の段（step≥3）では狙わない。命の減らない見張りは敵ごとに持つ。
  // 11/18 クラウド k365-cloud-03：ただし本人を打っている間近（3m 内・高さの差 1.6m 内）の相手は狙う。本丸の段で西の帯道 (-48,-86) に立ち、
  //   一段低い（1m）足軽に突かれ続けたまま七分構えず、1080秒で任務を落とした（act bot 11/18）
  if (e && F.step >= 3 && Math.abs(e.pos.y - u.pos.y) > 0.8 &&
      !(Math.abs(e.pos.y - u.pos.y) < 1.6 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3 &&
        (e.atk?.target === u || e.swing?.target === u || e.target === u) && !b.army.wallBetween(u.pos, -1, e.pos))) e = null;
  // 11/18 クラウド k365-cloud-03：間近（3m 内）で本人を打ち続ける相手は見捨てない。見捨てて歩こうとしても打たれて動けず、
  //   命75の侍の前で七分止まった（act bot 1080秒失敗・(6,-171)・(-69,-117)）。代わりに下で受けずに突く。
  const closeFoe = e && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3 &&
    (e.atk?.target === u || e.swing?.target === u || e.target === u) && !b.army.wallBetween(u.pos, -1, e.pos) &&
    // 11/18 クラウドキ四：本丸の西の柵 (-46,-185) の外の足軽（命8）へ 2m で四十秒突いたが穂先が柵で止まり、1080秒で失敗した。槍の突きが柵を越えない相手は見捨てない相手に入れない。
    !(p.weapon === 'spear' && b.army.wallBetween(u.pos, u.team, e.pos, true, p.meleeFenceClear(p.meleeReach('thrust'))));   // 柵越しの相手は届かないので除く
  if (e) {
    if (e._sgWatchHp === undefined || e.hp < e._sgWatchHp) { e._sgWatchHp = e.hp; e._sgWatchT = b.t; }
    // 11/18 クラウド 一時間の持ち主：間近の相手でも、四十秒命が減らない時は外す。本丸の段 (-43,-184) で 2m 先の足軽（命30）を
    //   互いに届かないまま 369〜1080秒突き続け、時間切れで任務を落とした（act bot 11/18 01:45）
    else if (b.t - e._sgWatchT > (closeFoe ? 40 : 15)) { e.botSkipUntil = b.t + 90; e._sgWatchHp = undefined; e = null; }
  }
  if (e) {
    const S = b._sgStale;
    if (S && S.e === e && e.hp < S.hp) b._sgHitT = b.t;
    if (!S || S.e !== e || e.hp < S.hp) b._sgStale = { e, hp: e.hp, t: b.t };
    else if (b.t - S.t > 12 && !closeFoe) { e.botSkipUntil = b.t + 90; b._sgStale = null; e = null; }
  }
  // 七人の届かない敵を十二秒ずつ順に狙い直し、帯道の西の斜面 (-62,-106) で五分動かなかった（act bot 11/17）。
  //   敵を狙ったまま二十秒で三歩も動けず、誰も討てていない時は、二十秒だけ敵を見ずに道の案内へ戻る。
  {
    const M = b._sgMove || (b._sgMove = { x: u.pos.x, z: u.pos.z, t: b.t });
    if (Math.hypot(u.pos.x - M.x, u.pos.z - M.z) > 3 || !e || b.t - (b._sgHitT ?? -99) < 12) { M.x = u.pos.x; M.z = u.pos.z; M.t = b.t; }
    else if (b.t - M.t > 20) { b._sgIgnoreUntil = b.t + 20; M.x = u.pos.x; M.z = u.pos.z; M.t = b.t; }
    if (b._sgIgnoreUntil > b.t && F.step >= 3.5 && !closeFoe) e = null;
  }
  // 12/26 18時半 クラウド 信貴山の持ち主（K1226TW・docs/specs/shigisan_tw_1226.md）：土橋の段で物見櫓の脚の内から板壁越しの控えへ三十秒構え、段3 の討0（act bot 1634）。土橋の段も塀越しの相手は外して土橋の印へ出る
  if (e && (F.step >= 3.5 || K1226TW && F.step === 3.2) && b.army.wallBetween(u.pos, -1, e.pos) &&
      Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 1.2) e = null;
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    const attacking = e.atk?.target === u || e.swing?.target === u || e.charging && e.target === u;
    // 12/25 06時半 クラウド 信貴山の持ち主（K306 退屈の★・act bot 携帯 0624 討12・描かずの見張り _shig_sally2.mjs：曲輪の段の 270〜320秒、
    //   本人を的にした「本人を狙う松永の小勢」「東の斜面の備」が四〜六m の脇・後ろを五十秒ついて歩き、本人は「通り過ぎた敵」「道の外」として外して歩き続け、討1）：
    //   城の段で本人を的にして六m 内・同じ高さ（一・二m 内）・塀を挟まない者は、後ろ・道の外でも向き直って迎える（追う先は寄って来る相手なので戻りは数m。?k1225pu=0 で前）
    const pursuer = K1225PU && F.step >= 3.5 && e.target === u && !e.fleeing && d < 6 && Math.abs(e.pos.y - u.pos.y) < 1.2 && !b.army.wallBetween(u.pos, -1, e.pos);
    // 門内では谷へ逃げた兵を追わない。届く打ち込みを受けたら、道の順に戻る。
    // 曲輪の外の一人へ寄り続けると、案内から五十歩離れて夜攻めが終わっていた。
    if (F.step >= 1 && d > reach * 0.85 &&
        (!b.world.onRoad(e.pos.x, e.pos.z) && !pursuer || !guideClear(b, u.pos, e.pos))) e = null;
    if (e && F.step >= 3.5 && d > reach * 0.85 && F.castleRoute?.length > 1 && !F.castleGuideArrived && !pursuer) {
      // 同じ道にいても、通り過ぎた敵を追って任務から逆戻りしない。
      // 道の切り替え直後は最初の点を指すことがある。その時も隣の区間で判定する。
      const i = Math.max(1, Math.min(F.castleGuideI || 1, F.castleRoute.length - 1));
      const a = F.castleRoute[i - 1], c = F.castleRoute[i];
      const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
      if (len > 0.01 && ((e.pos.x - u.pos.x) * dx + (e.pos.z - u.pos.z) * dz) / len < -2) e = null;
      // 別の道に立つ敵も「道の上」になる。今の尾根から横へ追って谷へ下らない。
      if (e) {
        const t = Math.max(0, Math.min(1, ((e.pos.x - a[0]) * dx + (e.pos.z - a[1]) * dz) / (len * len || 1)));
        if (F.castleGuideReturning || Math.hypot(e.pos.x - a[0] - dx * t, e.pos.z - a[1] - dz * t) > INNER_HALF + 1) e = null;
      }
    }
    // 届く打ち込みには応じる。離れた控えや別の段の兵を追って、道の案内を止めない。
    if (e && d > reach && !attacking && (e.playerOpeningBlocked || !guideClear(b, u.pos, e.pos))) e = null;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 狙いの固定が別の兵へ向け直し、打ち手に背を向けるのを防ぐ。
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.7 : 2.8;
    // 山の別の段の敵を追わず、通れる相手へ寄る。詰まった時は共通の回り道を使う。
    if (d > reach * 0.85 && !e.charging && !b.army.wallBetween(u.pos, -1, e.pos)) {
      if (F.step === 1) climbBotWay(p, inp, e.pos.x, e.pos.z, reach * 0.85, goTo);
      else goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    }
    // 構えたままの連打は槍の払いになり、気力を失う。受けた後に構えを解いて突く。
    patientStrike(p, inp, e, d);
    // 打ち込みが途切れない相手で八秒命が減らない時は、受けずに突く（上の closeFoe）
    if (closeFoe && b._sgStale?.e === e && b.t - b._sgStale.t > 8 && d < reach && p.cd <= 0 && !p.pending) {
      inp.guardHold = false; inp.leftPressed = true;
    }
    // 道や回り道を向いたまま受けたり突いたりしない。打ち合う時は相手へ向き直って止まる。
    if (inp.guardHold || inp.leftPressed) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      inp.k.delete('KeyW');
    }
    return;
  }
  inp.guardHold = false;
  if (F.step === 1) {
    // 先手も伏兵も、別の折り返しから直線で追うと切岸へ出てしまう。
    // 人が見ている道の印をたどり、伏兵へ戻る時も同じ道で戻る。
    // 近くで戦える相手は上で選ぶ。逃げた者も含む隊の平均位置を追うと、道を外れて谷へ下る。
    climbBotWay(p, inp, ROAD[CLIMB_END][0], ROAD[CLIMB_END][1], 2, goTo);
    return;
  }
  if (F.step === 2) {
    if (!F.towerCovered) {
      const d = Math.hypot(TOWER_POST.x - u.pos.x, TOWER_POST.z - u.pos.z);
      // 伏兵から櫓へ斜めに近道せず、登城道を登り切って土橋から門脇の道へ進む。持ち場に立てば守りに就く。
      if (F.approachByRoad) goTo(p, inp, F.approachGuide.x, F.approachGuide.z, 1);
      else if (d > 1.4) goTo(p, inp, TOWER_POST.x, TOWER_POST.z, 1);
    }
    return;
  }
  if (F.step === 3) {
    if (F.approachByRoad) { goTo(p, inp, F.approachGuide.x, F.approachGuide.z, 1); return; }
    const it = b.interacts.find((q) => q.id === 'ramgate');
    if (it) {
      const d = Math.hypot(it.pos.x - u.pos.x, it.pos.z - u.pos.z);
      // 櫓から斜めに門へ向かわず、造成した道を戻って土橋の正面へ出る。
      // 馬や打ち手に押されても、実際に操作が届く範囲なら門を打つ。
      if (d < it.r && b.nearestInteract() === it) {
        inp.k.delete('KeyW'); inp.runHeld = false; inp.chargeHold = false;
        p.yaw = Math.PI; inp.k.add('KeyE');
      } else if (Math.abs(u.pos.x - GATE.x) > 2.5) {
        goTo(p, inp, GATE.x, GATE.z + 6, 1);
      } else goTo(p, inp, it.pos.x, it.pos.z, it.r - 0.4);
    }
    return;
  }
  if (F.step === 3.2) { goTo(p, inp, GATE.x, GATE.z + 6, 1.5); return; }
  if (F.step === 3.5 || F.step === 4) {
    // 12/28 13時半 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1327：続きの段「松永屋敷に立てこもる家来を討て」が 506→742秒の二百三十六秒。
    //   518〜639秒は本人が炎上の持ち場（印 0,-102）の近くに立ち、二十八m 先の「屋敷の家来」(45〜50,-109) へ寄らず、二十五m 内の敵0。
    //   根＝下の「炎上の持ち場へ退く」が続きの段（k652m on）の間も勝ち、bot が段の組へ向かわない。人には続きの段の印が出る）：
    //   続きの段の間は、段の組の一番近い生きた兵へ寄る（bot だけ・戦の作りは同じ。?k1228bd=0 で前）
    if (K1228BD && F.k652m === 'on') {
      // 12/31 K1756-90：守る段は口の持ち場へ、下って攻める段は印（道の角）の通りに歩く（遊び手だけ）
      const C9 = F.dp?.cur, V9 = C9?.viaOn && C9.goal, A9 = C9?.s?.kind === 'hold' && C9.at && Math.hypot(C9.at.x - u.pos.x, C9.at.z - u.pos.z) > 9 ? C9.at : V9;
      if (A9) { goTo(p, inp, A9.x, A9.z, 1.2); return; }
      let tg = null, td = Infinity;
      for (const g of F.dp?.cur?.groups || []) {
        if (g.team === u.team || g.routed || !g.count) continue;
        for (const o of g.units) {
          // 斜面の上下（一・五m 超）の兵は刃が届かず、真上に立ったまま三百秒止まった（1348-2 の「土橋の殿」高低差四m・498→806秒）。届く高さの兵だけ
          if (!o.alive || o.gone || o.fleeing || Math.abs(o.pos.y - u.pos.y) > 1.5) continue;
          const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
          if (d < td) { td = d; tg = o; }
        }
      }
      // 塀越しの兵を外すと炎上の持ち場へ戻って立ち、屋敷の段が百一秒に延びた（1353 の699→800秒）。塀越しでも寄る（goTo が口へ回る）
      if (tg && td > 4) { goTo(p, inp, tg.pos.x, tg.pos.z, 2); return; }
    }
    // 人に示す炎上時の持ち場と同じ所へ退き、館の前で待ち続けない。
    if (F.paceEnjou && !F.enjouDone) {
      const post = b.markers.find((m) => m.id === 'enjou');
      // 11/10：印の場所は関数の事がある。そのまま .x を読むと行き先が NaN になり、本丸の段で刻限まで立ち止まった。
      const at = post && (typeof post.pos === 'function' ? post.pos() : post.pos);
      if (at && Number.isFinite(at.x) && Number.isFinite(at.z) && guideClear(b, u.pos, at)) { goTo(p, inp, at.x, at.z, 1.5); return; }
    }
    if (u.pos.z > GATE.z + 9) { climbBotWay(p, inp, GATE.x, GATE.z + 6, 1, goTo); return; }
    // 11/29 クラウド 信貴山の持ち主：門の内の西の長屋の脇 (-16,-70) で、印 (-16,-68) へ寄ると門の四歩内に入って門の真ん中 (0,-72) へ戻され、
    //   また印へ寄るのを千秒くり返して1580秒の時間切れ（act bot 0351-2）。門の内で門の口から六歩より横にいる時は、門へ戻さず印に従う
    if (u.pos.z > GATE.z - 4 && (u.pos.z > GATE.z || Math.abs(u.pos.x - GATE.x) < 6)) {
      if (u.pos.z > GATE.z && Math.abs(u.pos.x - GATE.x) > 3.5) goTo(p, inp, GATE.x, GATE.z + 6, 1);
      else goTo(p, inp, GATE.x, GATE.z - 6, 1);
      return;
    }
    const id = F.step === 4 ? 'shu' : !F.lowerTaken ? 'ridge1' : F.innerRoute === 'yashiki' ? 'yashiki' : 'ridge2';
    // 行きと帰りが重なる尾根道を毎回「近い線」で選ぶと、同じ角へ戻り続ける。
    // 人に示す順番と同じ角を通り、最後は曲輪の持ち場へ入る。
    // 人に出す帰り先と同じ印を使う。独自の狭い幅で戻すと、札が前を指しても横へ歩き続ける。
    // 最後の角も実際に通ってから曲輪へ入る。柵の口を斜めに飛ばさない。
    const goal = F.castleGuideArrived ? id === 'shu' ? HONMARU_POST : F.SZ.byId[id].pos : F.castleGuidePoint;
    // 11/10：斬り合いで帯道の西（-55,-120）へ押し出され、四十歩先の角 (-38,-168) へ斜面を直進して十分止まり刻限切れ。
    //   今の角から十歩より離れた時は、通って来た道の一番近い角へ戻り、そこから角を順にたどる。
    const route = F.castleRoute, gi = F.castleGuideI;
    if (!F.castleGuideArrived && !F.castleGuideDetouring && !F.castleGuideReturning && !F.castleGuideLeaving
        && route && gi > 0 && Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z) > 10) {
      let j = gi, best = Infinity;
      for (let i = Math.max(0, gi - 12); i <= gi; i++) {
        const d = Math.hypot(route[i][0] - u.pos.x, route[i][1] - u.pos.z);
        if (d < best) { best = d; j = i; }
      }
      // 角の手前で四秒近づけない時（味方の列・斬り合いの押し合い）は、一つ先の角を目当てにする。
      const R = b._sgRe || (b._sgRe = { j: -1, skip: 0, d: Infinity, t: 0 });
      if (R.j !== j) { R.j = j; R.skip = 0; R.d = Infinity; R.t = b.t; }
      const k = Math.min(gi, j + (best < 2.5 ? 1 : 0) + R.skip), q = route[k];
      const dq = Math.hypot(q[0] - u.pos.x, q[1] - u.pos.z);
      if (dq < R.d - 0.5) { R.d = dq; R.t = b.t; }
      else if (b.t - R.t > 4) { R.skip++; R.d = Infinity; R.t = b.t; }
      goTo(p, inp, q[0], q[1], 0.8);
      return;
    }
    // 回り道の角は、次の道が開ける所まで寄る。八十センチ手前で止まると、
    // 壁の向こうへ通れる判定にならず、同じ足元の印を指したまま刻限を迎える。
    goTo(p, inp, goal.x, goal.z, F.castleGuideLeaving ? 0.35 : F.castleGuideArrived ? 1.5 : F.castleGuideDetouring ? 0.2 : 0.8);
    return;
  }
  // 麓の集合先は先手の進軍で遠くなる。道の入口へ戻り、折り返しを通って旗へ向かう。
  inp.guardHold = false;
  inp.runHeld = false; inp.chargeHold = false;
  if (b.phase === 'fumoto') {
    const mark = b.markers.find((m) => m.id === 'fumotoT' || m.id === 'fumotoS');
    const target = mark && (typeof mark.pos === 'function' ? mark.pos() : mark.pos);
    if (target && Number.isFinite(target.x) && Number.isFinite(target.z)) {
      const from = p._sgRoadFrom || (p._sgRoadFrom = {});
      climbRoadPoint(u.pos.x, u.pos.z, from);
      if (from.d > 55) goTo(p, inp, ROAD[1][0], ROAD[1][1], 3);
      else climbBotWay(p, inp, target.x, target.z, 5, goTo);
    }
  }
}

// 門内の尾根道も曲がり角をたどる。直線の近道で柵や切岸へ進ませない。
function castleBotWay(p, inp, path, goal, goTo) {
  const pos = p.u.pos;
  let from = 0, to = 0, bestFrom = Infinity, bestTo = Infinity;
  for (let i = 0; i < path.length; i++) {
    const q = path[i], d = Math.hypot(q[0] - goal.x, q[1] - goal.z);
    if (d < bestTo) { bestTo = d; to = i; }
  }
  // 点の近さだけで選ぶと、門の六歩内から門へ戻って永遠に往復する。
  // 目的地までの道の線分へ位置を写し、その先の曲がり角へ進む。
  for (let i = 1; i <= to; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((pos.x - a[0]) * dx + (pos.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(pos.x - a[0] - dx * t, pos.z - a[1] - dz * t);
    if (d < bestFrom - 0.01 || Math.abs(d - bestFrom) < 0.01 && i > from) { bestFrom = d; from = i; }
  }
  if (from === to || !to) { goTo(p, inp, goal.x, goal.z, 2); return; }
  if (Math.hypot(path[from][0] - pos.x, path[from][1] - pos.z) < 3) from++;
  const q = path[Math.min(from, to)];
  goTo(p, inp, q[0], q[1], 1.5);
}
// 登城道上の位置を、折り返しの番号と割合で表す。結果の入れ物は使い回す。
function climbRoadPoint(x, z, out) {
  out.d = Infinity;
  for (let i = 0; i < CLIMB_END; i++) {
    const a = ROAD[i], b = ROAD[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(x - qx, z - qz);
    if (d >= out.d) continue;
    out.x = qx; out.z = qz; out.s = i + t; out.d = d;
  }
}
// 伏兵に、まだ刃を向けて来る者が残るか（逃げる者・深手の者は数えない）
function ambLive(g) { return !gone(g) && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut); }
function climbWayPoint(p, x, z, out) {
  const from = p._sgRoadFrom || (p._sgRoadFrom = {}), to = p._sgRoadTo || (p._sgRoadTo = {});
  const goal = p._sgRoadGoal || (p._sgRoadGoal = {});
  goal.x = x; goal.z = z; goal.y = p.u.pos.y;
  climbRoadPoint(p.u.pos.x, p.u.pos.z, from);
  climbRoadPoint(x, z, to);
  // 道の幅内でも、切岸の下や柵の外へ押される事がある。距離だけで復帰を済ませない。
  p.rt.flags.climbReturning = from.d > ROAD_HALF - 1 || !guideClear(p.rt, p.u.pos, from);
  // 真横の道が切岸の上なら、歩いて戻れる道の口を探す。再探索は半秒に一度だけ。
  if (p.rt.flags.climbReturning) {
    const q = p._sgRejoin || (p._sgRejoin = { x: 0, z: 0, at: -1, found: false, probe: {} });
    if (p.rt.t >= q.at) {
      q.at = p.rt.t + 0.5; q.found = false;
      let best = Infinity;
      for (let i = 0; i < CLIMB_END; i++) {
        const a = ROAD[i], b = ROAD[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
        for (let k = 0; k <= n; k++) {
          const probe = q.probe;
          probe.x = a[0] + (b[0] - a[0]) * k / n; probe.z = a[1] + (b[1] - a[1]) * k / n;
          const d = Math.hypot(probe.x - p.u.pos.x, probe.z - p.u.pos.z);
          if (d > 60 || d >= best || !guideClear(p.rt, p.u.pos, probe)) continue;
          // 戻り口から次の角まで進める所だけ選ぶ。足元の行き止まりへ戻し続けない。
          const end = to.s < i ? a : b;
          goal.x = end[0]; goal.z = end[1]; goal.y = p.rt.world.heightAt(goal.x, goal.z);
          if (!guideClear(p.rt, probe, goal)) continue;
          best = d; q.x = probe.x; q.z = probe.z; q.found = true;
        }
      }
    }
    out.x = q.found ? q.x : from.x; out.z = q.found ? q.z : from.z; return;
  }
  // 最後は同じ道の上の伏兵へ寄る。
  if (Math.abs(from.s - to.s) < 0.08 && Math.hypot(x - p.u.pos.x, z - p.u.pos.z) < 12 && guideClear(p.rt, p.u.pos, goal)) {
    out.x = x; out.z = z; return;
  }
  const forward = to.s > from.s;
  let i = forward ? Math.floor(from.s) + 1 : Math.ceil(from.s) - 1;
  // 曲がり角は 2.5m 内で済みとする。1.2m だと、角に味方が立つと「角へ戻る／次へ進む」を一歩ごとに繰り返し、
  // 指の操作の bot が 33,-46 の角で 480 秒止まった（角に寄れる距離より判定が狭かった）。
  // 12/28 T11 K1752：戻り向き（行き先が道の後ろ）でも同じ行き来が起きた（角 (33,-46) の 2.5m の縁で「角へ戻る／旗へ進む」が一コマおきに入れ替わり、
  //   遊び手が 18m 手前で千秒動けなかった）。済ませた角は向きごとに覚える。?k1752=0 で前
  const K1752 = typeof location === 'undefined' || !/[?&]k1752=0(&|$)/.test(location.search), dir = forward ? 1 : -1;
  if (i >= 0 && i <= CLIMB_END && Math.hypot(ROAD[i][0] - p.u.pos.x, ROAD[i][1] - p.u.pos.z) < 2.5) { if (forward || K1752) { p._sgCornerDone = i; p._sgCornerDir = dir; } i += dir; }
  // 一度済ませた角へは、近くにいる間は戻らない（済みの判定の縁で行き来しない）。
  else if ((forward || K1752) && p._sgCornerDone === i && (!K1752 || p._sgCornerDir === dir) && Math.hypot(ROAD[i][0] - p.u.pos.x, ROAD[i][1] - p.u.pos.z) < 8) i += dir;
  if (i >= 0 && i <= CLIMB_END && (forward ? i <= to.s : i >= to.s)) {
    out.x = ROAD[i][0]; out.z = ROAD[i][1];
  } else if (Math.hypot(to.x - p.u.pos.x, to.z - p.u.pos.z) > 1.2) {
    out.x = to.x; out.z = to.z;
  } else if (guideClear(p.rt, p.u.pos, goal)) { out.x = x; out.z = z; }
  else { out.x = p.u.pos.x; out.z = p.u.pos.z; }
}

// 人に示す角と同じ順で進む。任務が変わっても、谷から門へ直進しない。
// 12/12 21時半 クラウド 信貴山の持ち主（act bot 携帯 描かず 2123・二本に一本）：城内の段の頭に門の外の東 (19,-59) で、道の上の行き先が
//   本人の足元（道の終わりの一・二m 内で、印への間が通れない判定）になり、速さ0のまま千二百秒立ち続けて時間切れ〔失〕。
//   足元に立ち続けるのが四秒を越えたら、三秒だけ印へ直に歩かせる（goTo の回り込みに任せる）。?k1212cw=0 で前
const K1212CW = typeof location === 'undefined' || !/[?&]k1212cw=0(&|$)/.test(location.search);
function climbBotWay(p, inp, x, z, r, goTo) {
  const out = p._sgWayPoint || (p._sgWayPoint = {});
  climbWayPoint(p, x, z, out);
  if (K1212CW) {
    const t = p.rt.t, S = p._sgStand || (p._sgStand = { t0: null, until: -1 });
    if (t < S.until) { goTo(p, inp, x, z, r); return; }
    if (Math.hypot(out.x - p.u.pos.x, out.z - p.u.pos.z) < 1 && Math.hypot(x - p.u.pos.x, z - p.u.pos.z) > r + 2) {
      if (S.t0 == null) S.t0 = t;
      else if (t - S.t0 > 4) { S.t0 = null; S.until = t + 3; goTo(p, inp, x, z, r); return; }
    } else S.t0 = null;
  }
  goTo(p, inp, out.x, out.z, out.x === x && out.z === z ? r : 1);
}

const HONMARU_POST = { x: TOP.x, z: TOP.z + 8 };
function gateSteer(b, inp) {
  if (!inp.k.has('KeyW') || (b.flags.gate && b.flags.gate.alive)) return;
  const p = b.player, u = p.u, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  const az = u.pos.z + fz * 3, ax = u.pos.x + fx * 3;
  if (Math.abs(u.pos.x) < 4.5 || Math.abs(u.pos.x) > 30 || Math.abs(ax) < 4.5) return;
  const wz = GATE.z + (Math.min(28, Math.abs(u.pos.x)) - 5.5) / 22.5 * 4;   // その x での柵の z
  if (u.pos.z > wz + 0.3 && az < wz + 1.5) p.yaw = Math.atan2(-u.pos.x, GATE.z + 4 - u.pos.z);
  else if (u.pos.z < wz - 0.3 && az > wz - 1.5) p.yaw = Math.atan2(-u.pos.x, GATE.z - 3 - u.pos.z);
}

shigisan.withdrawTick = (rt) => {
  const F = rt.flags, f = F.castleFire;
  if (!f) return;
  const t = Math.min(1, (rt.t - F.castleFireAt) / 12);
  f.size = 2 + t * 2;
  const ground = rt.world.heightAt(f.x, f.z);
  // 火勢は増しても根元を上空へ運ばない。増えた高さは炎自身の大きさで表す。
  f.base = ground + 0.45 + f.size * 0.35;
  // 内の炎・照り返し・煙も、壁に接した炎と同じ高さへそろえる。
  f.big = f.size >= 2; f.inner.position.y = f.base - f.size * 0.08;
  f.ly = f.base - ground + f.size * 0.3;
  f.glow?.scale.setScalar(7 * Math.max(1, f.size / 1.3));
  if (rt.t >= (F.castleSmokeAt || 0) && f.smoke != null && rt.world.smokeCol) {
    F.castleSmokeAt = rt.t + 0.5;
    const smoke = rt.world.smokeCol;
    for (let k = 0; k < smoke.PER; k++) { const i = f.smoke * smoke.PER + k; smoke.pos[i * 3 + 1] = f.base + f.size * 0.5; smoke.seed[i * 2 + 1] = Math.min(4, f.size * 0.9); }
    smoke.pts.geometry.attributes.position.needsUpdate = smoke.pts.geometry.attributes.seed.needsUpdate = true;
  }
};
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。
shigisan.holdUnstack = true; shigisan.stackAllAttack = true; shigisan.stackMove = true;   // 11/21 クラウド 信貴山の持ち主：act bot 156秒 (-71,-86)・146秒 (76,-243) 松永の東の斜面の備の小組5人が move・行き先無しで一点に重なる★★。move の組も共通の渦の散らしに入れる（金ヶ崎・箕作・高遠と同じ）
   // 11/18 え：act bot 461秒 interior (-10,-75) 味方の新手6人が attack のまま一点に重なる★★。共通の渦の散らしを使う
shigisan.bushou = ['佐久間信盛', '羽柴秀吉', '明智光秀', '細川藤孝'];
// 城攻めの部品（siege_kit.js。battle.js が組み、毎コマ動かす）：大手の門の左右の柵と折れ（横矢の面）を狭間に借り、
// 櫓を越えて門へ寄る間だけ、柵の上の陣笠と銃口・閃光と白煙・矢を見せる。兵・塀・門は足さない。当てない（傷は筋書きのまま）。
shigisan.siegeKit = {
  plan: { x: 0, z: GATE.z, rot: 0, W: 48, yokoya: false, moat: false, kirigishi: 0, umadashi: false, sakamogi: false, shiyori: false },
  build: { team: 1, gate: false, walls: false, bridge: false, heads: true, fire: { hurt: 0, near: 90, close: 16, base: .9, peak: 4, arrows: .35 } },
  borrow: { r: 52, name: '柵', flank: true },
  when: (rt) => { const F = rt.flags; return F.step >= 2 && F.step < 3.5 && F.gate?.alive && !F.ending && !rt.over; },
};
export { shigisan };

// bot の記録の跡に、攻め口の兵の数（生き・逃げ・深手）を残す（10/30）
shigisan.botDbg = (b) => (b.flags.step >= 3.5 ? (() => { const P = b.player.u.pos; let n = null, nd = 1e9; for (const u of b.army.units) if (u.team !== b.player.u.team && u.alive) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < nd) { nd = d; n = u; } } const zz = b.flags.SZ?.byId.shu, pt = b.flags.castleGuidePoint; return n ? `[${zz && b.flags.step === 4 ? (zz.test(P.x, P.z) ? 'in' : 'out') + (pt && guideClear(b, P, pt) ? 'clr' : 'blk') + zz.owner + 'lt' + (b.flags.lowerTaken ? 1 : 0) + (b.player.u.naka ? 'N' : '') : ''}敵${nd.toFixed(0)}m hp${Math.round(n.hp)} y${n.pos.y.toFixed(0)} ${n.fleeing ? '逃' : ''}${n.woundOut ? '傷' : ''}${n.naka ? '中' : ''}${n.group?.order || ''}${n.hidden ? '隠' : ''}${n.inv || n.invuln ? '無敵' : ''} ${n.kind || n.type || ''}] ` : '[敵なし] '; })() : '') + (b.flags.step >= 3.5 && b.flags.castleGuidePoint ? `g${b.flags.castleGuidePoint.x.toFixed(0)},${b.flags.castleGuidePoint.z.toFixed(0)}${b.flags.castleGuideBlocked ? 'B' : ''}${b.flags.castleGuideArrived ? 'A' : ''} ` : '') + (b.flags.oda || []).map((q) => `${q.units.filter((u) => u.alive && !u.fleeing && !u.woundOut).length}/${q.units.filter((u) => u.alive).length}/${q.units.length}`).join(',');

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2 } from "./oda_more2.js";
import { tick as sgRoadTick } from './shigisan/tsuzuki.js';   // 12/29 K1756-90
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { villageK, finalizeSimpleBatchK } from './props.js';
import { allyGroupK, wallLineK, enemyGroupK } from './bhelp.js';
import { campK } from './b_mid.js';
import { makeLordKeepK } from './castle_plan.js';
// 途中の記録を段3より後にも（shigisan/resume.js・?k0102sg=1 の時だけ）
installResume(shigisan, { GATE, RIDGE1, TOP });
odaMore2(shigisan, 'shigisan', (rt) => { const F = rt.flags; if (F.ending || F.endPending || !rt.player.u.alive) return false; if (!rt.G.lord && (F.paceKaeshi || F.paceKousan) && !(F.kousanDone && F.enjouDone)) return false; return honmaruPostReached(rt) && !!F.reachedShu; });
