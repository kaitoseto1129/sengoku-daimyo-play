import { f96Sashi, f96On } from './f96_hata.js';
import { K1834 } from './k1834_sugata.js';
import { F95HAORI } from './f95_hero.js';
import { UX } from './unit_x.js';
import { F93, f93Tick } from './f93_hisshi.js';
import { T14, t14Tick } from './t14_hisshi.js';
import { prepareQuality, qualityThink } from './army_quality.js';
import { F12O } from './f12_opaque.js';   // 12/19 F12：近い味方の槍を薄めない（?f12opaque=1・既定は切）
import { f58SaoOn, f58SaoDraw } from './f58_sao.js';
import { f66StdOn, f66StdDraw } from './f66_std.js';
import { F85_TE, f85TeDraw } from './f85_te.js';
import { f94uOn } from './f94_yari.js';
import { f94OwnRestore, f94OwnDraw } from './f94_own.js';   // 12/28 F94   // 12/27 F94（?f94uma=1・既定は切）
import { f72J2On, f72J2Draw } from './f72_j2.js';
import { F15SPILL, SPILL, T14SP } from './f15_spill.js';
import { psB, psE } from './perf_sec.js';
import { woundTick } from './wounds.js';
import { lethalTick } from './lethal.js';
import { missileTick } from './missile.js';
import { gunWeather, rangedSupply } from './weapon_reality.js';
import { nanbanLook } from './nanban.js';
import { NAMED_GEAR } from './named_gear.js';
import { KACCHU } from './kacchu_data.js';
import { genericKacchu } from './kacchu_generic.js';
import { uniformArmor } from './armor_uniform.js';
import { houseGear } from './house_gear.js';
import { eraKacchu, eraFace } from './kacchu_era.js';
import { K2_T } from './kacchu2.js';   // K739 陣羽織の裾の揺れの時計（旗と同じ）
import { recoverGround, mountainWay } from './army_local_way.js';
import { officerSetup, officerEscort, guardSpot } from './officer.js';
import { cavalryRole } from './cavalry_tactics.js';
import { takedaRider, takedaRiderLook, takedaHorseStyle, takedaRiderFinish } from './takeda_kiba.js';
import { weatherSight, weatherSees } from './weather_gameplay.js';
import { INTERIOR_WALLS, interiorBlocked, interiorShotClear } from './shironaka.js';
import * as THREE from 'three';
import { shedModel, SHED_CAP } from './unit_shed.js';
import { ikkiArmOne } from './ikki_emono.js';   // K1538 一揆の得物（spawnSteps の一か所）
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flagTexture, drawMon, hasMon } from './textures.js';
import { sfx, withPan } from './audio.js';
import { S, MEM_TIGHT, CPU_LEAN } from './settings.js';
import { TIER, MEM_BUDGET, memBudgetScale, REALCAP_Q, K1433_SEKI_IDS, K0101_ALLY_SEAT_IDS, K0101_ALLY_SEAT, K1231MIX, K1231MIX_R } from './device_tier.js';
import { BASHO } from './basho_hyo.js';   // 12/31 Kaito：本来の場面の表（味方の枠の割 wari）
const BASHO_ON = typeof location === 'undefined' || !/[?&]basho=0(&|$)/.test(location.search);
import { FLAT } from './flat_rule.js';
import { PARK_VIEW, parkSight } from './park_view.js';
const K1231IE = !(typeof location !== 'undefined' && /[?&]k1231ie=0(&|$)/.test(location.search));   // 12/31 クラウドさ K1687-b
const T7IE = !(typeof location !== 'undefined' && /[?&]t7ie=0(&|$)/.test(location.search));   // 12/29 T7 K1687
const K1687B = !(typeof location !== 'undefined' && /[?&]k1687b=0(&|$)/.test(location.search));   // 12/31 K1687-b 家を書かない隊の旗
const KP_OFF = typeof location !== 'undefined' && /[?&]k1225kp=0\b/.test(location.search);   // 12/25 K1225KP（updateImpostors の体を場へ戻す）
import { WIND_STATE, isNoRender, hasMultiDraw } from './world.js';
import { updateWaterBody, waterMaterial, waterBatchKey, refreshWaterMaterials } from './water_body.js';
// 役目ごとに分けたファイル
import { Group, Unit, COUNT_FRAME, makeUnit, unitSpare, unitSpareTick } from './units_group.js';
import { shadowList, markNearest } from './unit_shadow_list.js';
import { ROOT1227, ROOT_STAT } from './root_soldiers.js';   // 12/27 根の直し②（?root1227=1 の時だけ・docs/specs/root_soldiers_1227.md）
import { rootRest, rootLod, ROOT1227 as ROOTREST } from './root1227.js';   // 12/27 重さの根 R1 休みの列（?root1227=1 の時だけ）
import { heichouAttach } from './heichou_army.js';   // 12/27 兵の帳（?heichou=1 の時だけ・docs/specs/heichou_1226.md）   // 12/11 改修19
import { FACTION, HOUSE_POWER, TYPES, GENERALS, SKIN_TONES } from './units_data.js';
import { buildModel, modelBuilt, finalLook, k1345Ride } from './units_look.js';
import { batchHumanParts, batchHorseTack, batchHumanBody, humanBatchBegin } from './army_human_batch.js';
import { groundAt } from './floors.js';
import { palOf, palNeedsRb } from './unit_pal.js';
import { horseStyleFor, coatOf, buildHorse, paint, at, MAT, MAT_I, MAT_P, P, merge, MK, RIDE, seatLegs, rng, EMBER_GEO, dropLazyGeo, sweepHorseCache } from './units_model.js';
import { F12RNG as F12RNG_U, visRun } from './f12_rng.js';
const F12CAMD = typeof location !== 'undefined' && /[?&]f12camd=1(&|$)/.test(location.search);
const hyp = (x, z) => Math.sqrt(x * x + z * z);   // 12/07 重さ：Math.hypot より軽い（比べる値は同じ）
const F10_LODLAZY = typeof location !== 'undefined' && !/[?&]f10lodlazy=0(&|$)/.test(location.search);   // 12/12 F10：束の色の組の下ごしらえで、作っていない細かい形を作らせない（12/12 既定入り・=0 で前）
const K153_SPREAD = typeof location === 'undefined' || !/[?&]k153=0(&|$)/.test(location.search);
const K1214NL_OFF = typeof location !== 'undefined' && /[?&]k1214nl=0(&|$)/.test(location.search);   // 12/14 クラウドわ：顔の無い名の武将の姿を名で選ぶ（addUnit の lid）
// 12/11 F15（1.11「近づくと消える兵」k14 八尾若江）：兵を描く遠さ（world.vis 80m ほど）より霧の端が先にある戦（八尾若江 132m・上田 346m）で、その間の徒の兵が体ごと描かれず、
//   霧の中に立つはずの味方の備が 80〜98m の線で消えていた。その間の兵は焼いた束（VAT の遠い形・立体）だけで描く（骨の人・部品の体・得物の根は出さない。数・動き・当たりは同じ）。?fogvat=0 で前
// 二つ目：霧の端の 92% より先（霧の色が九割二分より濃い＝world_weather.js の霧の式）の兵は束でも描かない（三角を減らす。画素の差は霧の端だけ）
const FOGVAT_FAR = 150;   // 霧がもっと先にある晴れた戦（上田 346m）も、束で描くのは 150m まで（11/18 kaito「遠くは描かない」の 150m のまま）
const FOGVAT = typeof location === 'undefined' || !/[?&]fogvat=0(&|$)/.test(location.search);
// 12/26 クラウド F54（?f54vis=1・既定は切。kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：岩崎 t07 PC の 62 秒、二の丸の城兵 10 人が
//   本人の 73〜77m・霧 297m の手前で一コマで消えた（vis 80 の線で外れ、束にも替わらない＝地形の陰の判じ terrainHides が真。門の奥に足が見えていた）。
//   前の見回りで描いていて（体か束）、今も画面の中に居る兵は、地形の陰の判じだけでは消さない（線の内なら体・線の外なら束のまま）。画面の外へ出た兵・霧の奥の兵は今のまま
const F54VIS = typeof location !== 'undefined' && /[?&]f54vis=[12](&|$)/.test(location.search);
import { K0102YK, yamaHid } from './yama_kage.js';   // 1/02 O1：山の陰に丸ごと入った兵は描かない（yamaKage）
const F54VIS2 = F54VIS && /[?&]f54vis=2(&|$)/.test(location.search);
// 12/28 K1749（忍城の近づく試し）：湧いた兵の一コマの現れを止める ?f54root=1 を、戦の定義 def.kieruKeep = true の戦だけ旗なしで効かせる口（?f54vis・?f54wata は皆の既定に入った）。
//   軍（Army）を作る時に戦ごとに決め直す。印の無い戦は旗の通りで前と同じ道。?kieruKeep=0 で前
let F54ROOT = false;
const KIERU_KEEP_OFF = typeof location !== 'undefined' && /[?&]kieruKeep=0(&|$)/.test(location.search);
const F54ROOT_Q = typeof location !== 'undefined' && /[?&]f54root=[12](&|$)/.test(location.search);
const F54ROOTTH = F54ROOT_Q && /[?&]f54root=2(&|$)/.test(location.search);   /* 12/28 F54：=1 は生まれた兵の一コマの現れだけ直す。=2 は加えて、描いていて画面の中の兵に山の陰の判じを掛けない（=2 は三角 +18%・描く回数 +8〜30% で重い） */   /* 12/28 F54（司令塔「止まりでなく消す決まりの口を一か所」）：岩崎 t07 の二の丸の城兵は、止まりの後にカメラが動いた一コマで山の陰の判じ（terrainHides）が描いていた兵を隠していた（stack で units.js の山の陰の一行と名指し・62.28 秒・76m）。?f54root=1 で、前のコマに描いていて今も画面の中の兵には山の陰の判じを掛けない（本当に山の陰なら地面が深さで隠す） */   /* 12/28 F54：?f54vis=2 は、帯へ渡せない映っていた兵を本物でなく軽い束（_fogVat・FOGVAT_FAR の内）で残す（=1 の記憶の上乗せ +20〜94MB を減らす試し） */
// 12/26 F12（?f12ring=1・既定は切・1.11 近づくと消える兵）：見通しの輪は本人からの遠さで測っていたので、カメラが本人から離れる戦（木津川の舟の上ほか）で、カメラの 18m 先に映っている兵を「輪の外」と隠していた。カメラからの遠さが近ければそれでも測る
const F12RING = typeof location === 'undefined' || !/[?&]f12ring=0(&|$)/.test(location.search);   // 12/29 K1794（kaito「普段にも入れて」）：既定で入。?f12ring=0 で前 ／ 12/28 T12：?k1226nw=1（集まる段で味方を行き先に立たせる）も輪の直しが要る（志賀の近づく試し：k1226nw だけ 消え 6・旗なし 1・輪の直しと一緒 0）
const _f54Sph = new THREE.Sphere(new THREE.Vector3(), 2.6);   /* 12/28 F54：画面の中の判じは体の上半・指物の先まで（腰 1.6m の球では、城の塀の上で頭と指物だけ映る兵を画面の外と見ていた・岩崎 t07） */
// 12/12 F15（八尾若江の霧の線の内でずっと描かれない味方の騎馬 3〜4 人）：騎馬は焼いた束（crowd_vat）に馬が載らないので、霧の手前の束で描く帯（_fogVat）でも体ごと隠れていた。
//   その帯の騎馬だけは隠さず今の体（人と馬の形のまま）で描く。一コマ 24 騎まで（重さの歯止め）。12/12 司令塔の判断で既定入り（?f15kiba=0 で前。前後の写真用に window.__apx.f15kiba0 でも切れる）
const F15KIBA = typeof location === 'undefined' || !/[?&]f15kiba=0(&|$)/.test(location.search);
// 12/27 kaito2 文句の束20（三方ヶ原 12「武田の寄せのほぼ全員が馬に乗っている。馬上は頭分だけ、多くは徒の槍に」）：名の無い騎馬（type cavalry・馬の指しなし）は、
//   その軍の兵の一割まで（始めの四騎は通す）。越えた分は馬を作らず徒の侍で出す。名のある将・使番・馬を名指した兵（o.horse）は数えない。?mk1227t20=1 の時だけ（既定は前のまま・kaito への問い付き）
const MK1227T20 = typeof location !== 'undefined' && /[?&]mk1227t20=1(&|$)/.test(location.search);
// 12/12 F15 二つ目（上田：霧の手前の帯に居る敵の侍・馬を降りた騎馬・塀や櫓の上の鉄砲が、焼いた束に載らず〔vatOn 偽〕帯の中でも描かれなかった）：
//   帯の兵で束に載っていない者は、騎馬と同じく隠さず今の体で描く（騎馬と合わせて一コマ 24 人まで）。12/12 司令塔の判断で既定入り（?f15fv2=0 で前・写真用に window.__apx.f15fv20）。
//   24 人の枠は本人に近い順（前のコマの候補の遠さから 24 番目を線にする。上田 t32：配列の前の兵に枠を取られ 109〜147m の 14 人が一度に消えた）。?f15near=1 の時だけ（既定は切・上田の t32 は枠でなく帯の印が外れる別の訳だったので）
// 12/29 T14（設楽原の馬場隊・一番の禁止「近づくと消える」・docs/specs/t14_wata_1229.md）：見通しの輪の外の帯（_fogVat＝隠す印のまま焼いた束だけで描く）の兵へ近づくと、束でも人でも描かれない 1〜2 秒が出た（874×402 で 14〜25m の 2〜10 人）。
//   T14HAN（?t14han=0 で前）：?f54vis の「止まりの後 1 秒は判じを保つ」は、体で描いている兵だけに掛ける。帯の兵まで保つと、一コマ 0.5 秒を超える所では判じが止まったままになり、90m の時の「輪の外」の答えで目の前まで来た
//   T14WATA（?t14wata=0 で前）：帯の兵に骨の人が出たら（束は手を引く）、隠す印をすぐ外して人で描く。前は 24 人の枠から漏れると束の積み（SPILL）へ回され、人が居るので束にも載らなかった
const T14HAN = typeof location === 'undefined' || !/[?&]t14han=0(&|$)/.test(location.search), T14WATA = typeof location === 'undefined' || !/[?&]t14wata=0(&|$)/.test(location.search);
const F15FV2 = typeof location === 'undefined' || !/[?&]f15fv2=0(&|$)/.test(location.search);
const F15NEAR = typeof location !== 'undefined' && /[?&]f15near=1(&|$)/.test(location.search);
const _f15D = new Float32Array(512);
// 12/11 kaito 紙15「味方が急に消える」：45〜90m の画面に見えている兵も、外す時は走らせて画面の外で外す（?k1211_15=0 で前の 45m）
const K1224QF = typeof location === 'undefined' || !/[?&]k1224qf=0(&|$)/.test(location.search);   // 12/24 クラウド 長久手：積んだコマには作らない（updateSpawnJobs・def.spawnNextFrame の戦だけ）
const K1225_LF = !(typeof location !== 'undefined' && /[?&]k1225lf=0(&|$)/.test(location.search));
// K1225LD（12/25 kaito「映っている兵が近づくと消える」は一切禁止）：退く者に替えた映っている兵へ、戦の片付けが次の半秒にもう一度 despawn を掛けるとその場で消えた
//   （真田丸 roomFar：近づく試し 描く・TOUCH=1 で外し 14＝退く者に替わって 0.5 秒・カメラ 72〜79m）。映っている間の二度目は聞かず、画面の外へ出た時に leaveField が外す。?k1225ld=0 で前
const K1225_LD = !(typeof location !== 'undefined' && /[?&]k1225ld=0(&|$)/.test(location.search));
const K1211_LEAVE_D = typeof location !== 'undefined' && /[?&]k1211_15=0(&|$)/.test(location.search) ? 45 : 90;
// K1341 ②（12/26 kaito2 毎時二）：下がらせる線を「霧の果ての九割（170m まで）」へ延ばす（depth_reserve.js seenNow と同じ線）。前は 90m の先は映っていてもその場で外した
//   （描かずの全戦の数え：本能寺の上限の削りで 93〜111m の明智勢 16 人・真田丸の篠山の鉄砲 97〜99m）。?k1341b=0 で前（90m）
const K1341B = typeof location === 'undefined' || !/[?&]k1341b=0(&|$)/.test(location.search);
// 12/29 T12（K1341 の漏れ・T8 の見つけ）：九割と 170m の打ち切りは霧の果てより手前なので、画面の内に薄く見える退く者を外し得た（上田 605 秒 170m・霧の果て 208m）。
//   映っている間は霧の果てを越えるまで外さない（画面の外へ出れば前のとおり 20m から外す）
const K1341D = typeof location === 'undefined' || !/[?&]k1341d=0(&|$)/.test(location.search);   // 12/29 K1794（kaito「普段にも入れて」）：既定で入。?k1341d=0 で前
// 12/31 b5（K1756-99・九鬼の係の見立て）：戦が bodySight（m）で霧の果てより先まで体を描く時（本能寺 130m）は、そこまでを映っている内に数える（spawn_sight.js の K1226BS と同じ穴）。?k1756ld=0 で前
const K1756LD = typeof location === 'undefined' || !/[?&]k1756ld=0(&|$)/.test(location.search);
const k1341LeaveD = (A) => (K1341D ? Math.max(K1211_LEAVE_D, A.world?.scene?.fog?.far ?? 150, K1756LD && A.world?.def?.bodySight || 0) : K1341B ? Math.max(K1211_LEAVE_D, Math.min(170, (A.world?.scene?.fog?.far ?? 150) * 0.9)) : K1211_LEAVE_D);
const PB13_RALLY = !(typeof location !== 'undefined' && /[?&]pb13rally=0(&|$)/.test(location.search));
const K0102SAO = typeof location === 'undefined' || !/[?&]k0102sao=0(&|$)/.test(location.search);   // 1/02 クラウド k02：束の兵の背の竿（humans_lifecycle.js vatSashiPole・lowBatch）は画質「低」の 10m の内も束へ（形も材質も全員で一つ）
const K1341A = typeof location === 'undefined' || !/[?&]k1341a=0(&|$)/.test(location.search);   // K1341：映っている味方の兵も、その場で消さず下がらせて画面の外で外す
const K0103_NEAR = typeof location === 'undefined' || !/[?&]k0103near=0(&|$)/.test(location.search);   // 1/03 自動係③（heichou_1226 の 10）：本人の周り 15m の兵は、画面の外（真後ろ・横）でも映っている兵と同じに扱い、その場で消さない
const K0102_CIV = typeof location === 'undefined' || !/[?&]k0102civ=0(&|$)/.test(location.search);   // 1/02 し：退く者へ移せない者（civ・味方の名のある将）も映る間は消さない
const K153_LEAVE = typeof location === 'undefined' || !/[?&]k153leave=0(&|$)/.test(location.search);   // K153：画面の中の近い兵を筋書きが外す時は、逃がして画面の外で外す   // K153：描き始めの遠さを兵ごとに散らす
const SPTHRU = typeof location === 'undefined' || !/[?&]spthru=0(&|$)/.test(location.search);   // 12/08：カメラが柄の中を通る槍だけ薄く
const A4_HOLD = typeof location === 'undefined' || !/[?&]a4=0(&|$)/.test(location.search);   // youken A4：近い味方の槍を消さず薄く
// K742 根③（12/08 iMac・kaito 12/04「槍と武将が近くで消える」）：nearAllyFadeRadius を持たない戦（三方ヶ原など）では、カメラと本人の間の帯（6m まで）に入った味方を
//   体ごと・槍ごと消していた（三方ヶ原 150秒 騎乗のカメラ：10〜12m 先の槍足軽 4人が槍ごと消えた）。描く直前の透かし（player_view.js nearAllyVisit・既定 2.2m）は全部の戦で動くので、
//   味方は消さずに透かしへ任せる（持ち物を持つ戦と同じ扱い）。霧・見通しで消すのは前のまま。?k742fade=0 で前
const K742FADE = typeof location === 'undefined' || !/[?&]k742fade=0(&|$)/.test(location.search);
let F55NEAR = typeof location !== 'undefined' && /[?&]f55near=1(&|$)/.test(location.search);   // 12/19 F55：本能寺の前夜に隠した隊の兵を見せ直さない（既定 切）
export function __f55nearSet(v) { const was = F55NEAR; F55NEAR = !!v; return was; }   // 確かめ用（同じコマで切／入の写真）
// 12/14 kaito「近くに行くと、味方の持ってる槍とかが消える」：味方の体・得物を避けるのはカメラが体（1m）・柄（0.5m）の中に入る時だけ。?k1214=0 で前
export const K1214_GEAR = typeof location === 'undefined' || !/[?&]k1214=0(&|$)/.test(location.search);
export const CAM_LENS_BODY = 1.0, CAM_LENS_SPEAR = 0.5, CAM_LENS_HELD = 0.6;
const F63GC = typeof location !== 'undefined' && /[?&]f63gc=1(&|$)/.test(location.search);   // 12/19 クラウド F63：束の表の回し方（下の batchDraw）
const f63ZeroN = (e) => { e.n = 0; };
const F11ST = { on: typeof location !== 'undefined' && /[?&]f11state=1(&|$)/.test(location.search) };   // 12/19 F11：地面の槍の束の一コマおきの入れ替わりを止める（batchLitter）。照らし用に window.__f11state.on で切り替えられる
if (typeof window !== 'undefined') window.__f11state = F11ST;   // 照らしの道具が同じ頁で切り替える口（切のままなら何もしない）
let F10NE = typeof location !== 'undefined' && /[?&]f10ne=1(&|$)/.test(location.search);   // 12/19 F10：nearestEnemy の広い探しで八m の先探しで落ちた者を数え直さない
if (typeof window !== 'undefined') window.__f10neSet = (v) => { const w = F10NE; F10NE = !!v; return w; };   // 確かめの道具（_f10_ne.mjs）が同じ呼びで入切を比べる
const K0101YG_OFF = typeof location !== 'undefined' && /[?&]k0101yg=0\b/.test(location.search);
const K830_PERCH_OFF = typeof location !== 'undefined' && /[?&]k830perch=0(&|$)/.test(location.search);   // K830：塀・櫓の上の撃ち手を地面の槍の的にしない。?k830perch=0 で前
import { numberedFlag, FLAG_T, FLAG_W, FLAG_FOCUS, flagBlocksView, fadedWeapon, fadeViewFlag, IMP, BATCH, LOD, flagArrLayer, flagArrayMaterial, flagArrGeo, flagArrReset, F21SPLIT, f21Drain, HI_MADE, LAZY_HI, HI_BUDGET } from './units_flags.js';
import { ArmyCombat } from './army_combat.js';
import { ArmyFx } from './army_fx.js';
import { ArmyRanged } from './army_ranged.js';
import { ArmyGroups } from './army_groups.js';
import { ArmyThink } from './army_think.js';
import { surrenderSweep } from './army_morale.js';
const K789B_U = typeof location === 'undefined' || !/[?&]k789b=0(&|$)/.test(location.search);   // K789 23 騎射の騎馬。?k789b=0 で前
import { ThinkBudget } from './army_budget.js';
import { ArmyDuel } from './army_duel.js';
import { ArmyMove, fordWay } from './army_move.js';
import { bodiesWorkerTick } from './army_bodies_worker.js';
import { ArmyAnim } from './army_anim.js';
import { ArmyGround, fallenMaterial } from './army_ground.js';
import { signalWait } from './army_signals.js';
import { aliveGuard } from './army_alive.js';
import { reservedModel, reservedHorse, horseSeed } from './army_reserve.js';
import { LAC_OF, LAC_SABI, lacKind, houseHash, houseCore, ASHI_ONE, ONE_LAC, ONE_LACE } from './lacquer_kind.js';
// 足軽の漆の色（軍ごとの基の一色。御貸具足の三通り：黒漆の照り違い・錆地・赤備え。表は lacquer_kind.js で近い兵の作り分け
//   soldierVar（humans_dress.js）・遠い大軍（world_army.js）と同じ。人ごとの差は soldierVar が付ける。青・紺は使わない）
// 六組（vi）ごとの漆：半分は家の基の色、残りは同じ種類（黒漆・錆地・朱）の表の隣の色と、使い込んで褪せた色。
//   一つの軍が一色の複製に見えないように（共通の差の1「兵が灰・黒の同じ形で単調」11/1）。形の鍵は六組のままで増えない
// 一つの家の足軽は全員同じ漆（kaito 11/3 の手本 docs/ashigaru_ref_1101/ref8_uniform「全部統一」）。人ごとの差は使い込みの照りだけ（humans_dress.js soldierVar）
function ashigaruLacquerVar(fac, flag) {
  const f = String(flag || (fac && fac.flag) || '');
  const k = lacKind(f), T = LAC_OF[k], h = houseHash(f) % T.length;
  if (ASHI_ONE && k !== 3) return ONE_LAC;   // 12/04 kaito 1.11①：足軽の漆は全家で一つ（錆地の一揆・雑賀も黒漆。赤備えだけ朱）
  return T[h][0];
}

// 大将の名（taisho_guard.js の BIG と同じ）。この名の居る組の兵は侍の姿（addGroup の spawn）
const LORD_LOOK = new Set(['織田信長', '羽柴秀吉', '木下秀吉', '木下藤吉郎', '豊臣秀吉', '羽柴秀長', '豊臣秀長', '徳川家康', '徳川秀忠']);
// 名の無い侍の威の色（紅・萌黄・白・茶・紫・黒。現存の当世具足に多い糸の色を、褪せた染めの明るさで）。赤備えの家は使わない
const SAM_ODO = [0x8a2c22, 0x5e6232, 0xb2a88c, 0x74502c, 0x4c2e46, 0x2c2824];
// 名の無い侍の胴と鉢の漆（null は戦・家の色のまま。錆地・溜塗・茶漆・照りの黒漆）
const SAM_LAC = [null, 0x4a3e30, null, 0x3a1e16, 0x16130f, 0x4a3222];
const RED_HOUSE = new Set(['takeda', 'akazonae', 'ii', 'sanada']);
const K1687_OFF = typeof location !== 'undefined' && /[?&]k1687=0(&|$)/.test(location.search);   // 12/27 立身 K1687：家の無い隊を織田に落とさない（?k1687=0 で前）
const sideLook = (sf, team) => { if (K1687_OFF || !sf) return FACTION.oda; const f = sf[team === 1 ? 1 : 0]; return f === 'oda' ? FACTION.oda : f && FACTION[f] && !RED_HOUSE.has(f) ? FACTION[f] : FACTION.enemy; };
const N10_KAGE = typeof location === 'undefined' || !/[?&]n10kage=0/.test(location.search);
// 12/07 K809b（関ヶ原 任務5・本人の前に本物が寄った後、携帯の描く回数 107〜135→181〜221）：①近くの武将・名のある者（本人を除く）の部品を、24m より先と同じく
//   細かい形と材質のまま同じ材質の束へ（指物の竿と布・兜の小物・馬具が一人ずつ描かれていた）②地に落ちた槍・刀（薄れかけの半透明・10m の内・刃を曇らせた材質）で
//   束へ入らず一本ずつ描かれていた物を、形と材質の組の束へ。形・材質・色・影は同じ。?k809b=0 で前
const K809B0 = typeof location === 'undefined' || !/[?&]k809b=0(&|$)/.test(location.search);
let K809B = K809B0;   // 測りの道具が同じ場面で前後を比べる時だけ window.__apx.k809boff で切る（batchDraw の頭で読み直す）
// 12/17 クラウドし（重さ全戦共通・信貴山の三角 1.12 の 11万→33万）：24m より先の武将・名のある者を束へ入れる時（keepFar0・11/17 K365）、
//   部品の細かい形（hiNow）を遠さに関わらず選んでいた（信貴山の開戦で 116〜177m 先の将 6 人の具足だけで一コマ約 6.6万面・作らずに済む細かい形も作っていた）。
//   一人ずつ描いた時（units_flags.js lodSwap の onBeforeRender）と同じく、カメラとの遠さで形を選ぶ（lodByCam＝前に一人ずつ描いた時の絵と同じ）。?k1217kf=0 で前
const K1217KF = typeof location === 'undefined' || !/[?&]k1217kf=0(&|$)/.test(location.search);
// 11/19 K365 クラウド38（司令塔：足軽の具足の家ごとの揃い）：陣笠・胴の紋は、備の大将の家の旗が家紋なら、その家の紋にする。
//   前は軍の大きな家の紋（織田の木瓜・徳川の葵・豊臣の桐）で、滝川・佐久間・水野・榊原・九鬼の備の足軽も主家の紋を負っていた。
//   当時の足軽の具足は家ごとの貸し具足で、陣笠にはその家の紋を入れる。軍の旗印（永楽銭・五三桐・無地の丸・南無など）は家紋でないので除く
const NOT_HOUSE_MON = new Set(['eiraku', 'oda', 'tokugawa', 'toyotomi', 'kiri53', 'maru', 'ichimonji', 'namu', 'ikko', 'furin', 'honganji', 'akazonae', 'takeda', 'plain', 'none']);
//   家紋と別の旗印を使う家は旗から家紋を引く（榊原＝「無」の字の旗・家紋は源氏車、藤堂＝白餅三つの旗・家紋は蔦）
const FLAG_HOUSE_MON = { sakakibara: 'genjiguruma', '榊原の日輪無': 'genjiguruma', '高虎の三つ丸餅': 'todo', 'sashi:字無:#ece6d6:#16140f': 'sengoku' };
//   一人ずつの旗（sashi:紋:地色:墨色）は、その紋が家紋の絵なら陣笠・胴にも同じ紋（11/20 井伊直盛の橘・松井の笹・前野の鷹の羽・石川の笹竜胆）
const sashiMon = (f) => { const m = /^sashi:([^:]+):/.exec(f); return m && !m[1].startsWith('字') && m[1] !== '白線' && !NOT_HOUSE_MON.has(m[1]) && hasMon(m[1]) ? m[1] : undefined; };
// 11/21 K365：織田の旗（木瓜・永楽銭）の備は、紋の決まらない時も陣笠を木瓜に（長篠の徳川編で野々村の備が葵の陣笠だった）
const houseMon = (f) => (typeof f !== 'string' ? undefined : FLAG_HOUSE_MON[f] || sashiMon(f) || (!NOT_HOUSE_MON.has(f) && hasMon(f) ? f : undefined));
// 10/7 の版（2fde947c1 の units_data.js）の家ごとの侍の胴と三つの威（kaito 11/3 old_good「侍も1か月前の姿に」）
const OLD_SAM_FAC = {
  oda: [0x2a2e36, 0x3e5070, 0x33445e, 0x5a4a3a], imagawa: [0x3f2a24, 0x7a3a2a, 0x5a3a2a, 0x33291f], rokkaku: [0x33291f, 0x5a4630, 0x3a5a3a, 0x2e3a52],
  saito: [0x35382c, 0x6b6a4a, 0x5a5a3a, 0x7a6a4a], mori: [0x2c3330, 0x4a6a62, 0x3a5a52, 0x6a5a3a], azai: [0x2e2a26, 0x3c5a48, 0x5a4630, 0x2e3a52],
  asakura: [0x33291f, 0x7a5a2a, 0x3a5a3a, 0x6a4a2a],   /* 11/8 critic60 刀根坂（五3）：織田の青い威と見分けるため朝倉の紺を朽葉に */ uesugi: [0x24221f, 0x2e3a52, 0x5a4630, 0x4a4a3a], honganji: [0x3a342c, 0x5a5040, 0x4a3a2a, 0x2e3a52],
  ikko: [0x3a342c, 0x5a5040, 0x4a3a2a, 0x2e3a52], tokugawa: [0x24221f, 0x5a4630, 0x2e3a52, 0x4a3a2a], takeda: [0x3a2622, 0x9a2e20, 0x7a2a1c, 0x5a2a20],
  akazonae: [0x8e1f16, 0xb8342a, 0xa02a20, 0x7a1e16],
};
// 名の無い侍の自前の具足（六組）：家の黒漆が半分、残りは錆地（鉄の地のまま）・茶漆・褪せた黒漆。
//   どの家も胴が黒に近く、侍の並びが灰・黒の同じ形に見えた（共通の差の1・11/1）。朱は赤備え・敵の印と紛れるので使わない
function samuraiLacquer(fac, vi) {
  if (vi === 1) return 0x5a4632;
  if (vi === 3) return 0x4e3020;
  if (vi === 5) return new THREE.Color(fac.armor).lerp(new THREE.Color(0x6a5a44), 0.4).getHex();
  return vi === 4 ? fac.busho ?? fac.armor : fac.armor;
}


const CAV1206 = typeof location === 'undefined' || !/[?&]cav1206=0(&|$)/.test(location.search);   // 12/06 kaito 名の無い騎馬武者は真っ黒
export { MK, UNIT_MAT, UNIT_WET, haoriFold, HORSE_HOOK, poseArms, SPEARS, spearSpec, arrowGeometry, makeWeapon, setBowDraw, kickSpear, ENEMY_HORSE, COATS, coatOf, animateHorse, soheiLook, headEnvelope, katoGeometry } from './units_model.js';
export { weaponMesh, LOD, IDLE } from './units_flags.js';
export { lookParts, lookPartsLazy } from './units_look.js';
// 12/12 司令塔の決め：既定で入（?f21uuid=0 で前）。四戦の比べで敵が減った戦が無く・将の顔ぶれ同じ・違いは乱数の並びの替わりだけ（docs/status/f21_omosa_top.md 6-25）
const F21UUID = typeof location !== 'undefined' && !/[?&]f21uuid=0(&|$)/.test(location.search);
const F41D07 = typeof location !== 'undefined' && /[?&]f41d07=[12](&|$)/.test(location.search);   // 12/25 F41（=1 と =2 の両方）：作り置きの馬を番号で替わる拵えの分も（既定は切）
const F21HORSE = typeof location !== 'undefined' && /[?&]f21horse=1(&|$)/.test(location.search);   // 12/12 F21：addUnit の馬づくりも別の乱数で（既定は切）
let f21S = 0x9e3779b9; const f21Rnd = () => { f21S ^= f21S << 13; f21S ^= f21S >>> 17; f21S ^= f21S << 5; return (f21S >>> 0) / 4294967296; };   // 札用の別の乱数（xorshift32）
export const f21Mark = () => f21S, f21Restore = (v) => { f21S = v; };   // 12/25 F41 ?f41d07：見本を作る間の札の乱数を戻す
export { FORM_JA } from './units_group.js';
export { TYPES, GENERALS, SKIN_TONES, FACTION, RIDE, seatLegs, horseStyleFor, buildHorse, FLAG_T, IMP, buildModel, Group, Unit };
export { HOUSE_NAME, SWING, STAIN_PLANE, STAIN_TEX, roundDot, PCOL, erf, segHit, TOFF, clamp01, SW_POSE, SW_HASSO, SW_JODAN, lerpPose, RELOAD, GUN_POSE, GUN_KNEEL_AIM, BOW_POSE, _nk, _dUp, _dN, _dQ, _dI };

// 稲生の信勝方の足軽の漆（弁柄・鉄錆・赤茶）。赤みは残して黒漆と藍の味方と見分ける（彩度の低い茶は色替えで無視されるため）。
const TOFF = typeof location !== 'undefined' && /[?&]toff\b/.test(location.search);   // 試し：緊迫の仕組みを切る
const OLD_SOLO2 = typeof location !== 'undefined' && /[?&]oldsolo2\b/.test(location.search);
// 12/05 F21（天王寺・手取川 200 秒の描く回数 300）：携帯で一人だけの形の入れ物の合わせた上限（UB_BUDGET）が、後から作った小さな入れ物（一つ 1〜1.7MB・使うのは 0〜19%）で埋まり、
//   別の材質の一人だけの束が入れ物を作れずに一つずつ描かれていた（90 コマで 996 回の諦め）。携帯では三つ目からの入れ物の余裕を四分の一に（十七個目からと同じ）。上限・絵は同じ。?f21room=0 で前の通り
const K1212SP = typeof location === 'undefined' || !/[?&]k1212sp=0(&|$)/.test(location.search);   // 12/12 クラウドか：携帯の一人描きの入れ物一つを枠の四分の一まで
const K1229SE = typeof location === 'undefined' || !/[?&]k1229se=0(&|$)/.test(location.search);   // 12/29 K1845-dc1（クラウドせ）：形が一つしか来ない材質に一人描きの入れ物を作らない（描く本数は同じで枠だけ食っていた）
const F21_ROOM = typeof location === 'undefined' || !/[?&]f21room=0/.test(location.search);   // 前後の比べ：携帯の SOLO の入れ物を小さいままに（K564）
// 12/05 F21（司令塔の決め・d07 三方ヶ原 400 秒で一人だけの束が一コマ 71 回）：枠の八割を占める大きな入れ物（甲冑の材質・2.5MB 以上）の中身の多くが、
//   討たれた・去った兵の形のまま場所を取っていた（145・72・69 個のうち直前 60 コマに使ったのは 9・12・20 個）。枠が埋まって待つ束がある間は、
//   直前 120 コマに使った形が四分の一に満たない大きな入れ物を詰め直す（今の返す道で形を元の配列へ戻して捨て、今使う形だけで小さく作り直させる）。
//   同じ入れ物は 1800 コマに一度まで（三木の作り直しの繰り返しの落ちを避ける）。形・材質・数は同じ。?f21repack=0 で前の通り
const F21_REPACK = typeof location === 'undefined' || !/[?&]f21repack=0/.test(location.search);
// 重さ k06・d15（12/12 F24）：近くの兵を探す升目を兵の数で作る（Army._gridSparse）。升目の中身は同じ。12/12 司令塔の許しで既定入り・?f24grid=0 で前の通り
const F24_GRID = typeof location === 'undefined' || !/[?&]f24grid=0/.test(location.search);
// 12/18 K365 F56（重さ k06 関ヶ原・?f56k06grid=1 で入・既定は切）：_gridSparse は升目（k06 は約 4.4万升）の側の数の表 gT0・gT1 を一歩に二度、全部 0 で埋めていた。
//   数を書くのは兵のいる升（二百ほど）だけなので、前に書いた升の番だけを覚えて 0 に戻す（表の全部の値は前と同じ＝ほかの升はずっと 0）。表を作り直した時は前の覚えを捨てる
// 12/19 クラウド F73（重さ d11・?f73clr=1・既定は切）：隊の周りの敵の無い幅（groupClear）を、隊ごとに升目の全部の兵（設楽原で約二千）を一人ずつ見ずに、
//   升の囲い（0.01m の余白つき）で敵に届き得ない列・升を外して求める。残った兵は元と同じ式・同じ写しの位置で比べるので、一番近い値（最小）は同じ。?f73clrchk=1 で元の巡りと比べて違いを数える
let F73CLR = typeof location !== 'undefined' && /[?&]f73clr=1(&|$)/.test(location.search);
const F73CLRCHK = typeof location !== 'undefined' && /[?&]f73clrchk=1(&|$)/.test(location.search);
const F73C = globalThis.__f73clr = { n: 0, diff: 0, fast: 0 };
export function __f73clrSet(v) { const was = F73CLR; F73CLR = !!v; return was; }   // 確かめ用（同じ頁で切と入を交互に測る）
const F56K06GRID = typeof location !== 'undefined' && /[?&]f56k06grid=1(&|$)/.test(location.search);
let G56W = null, G56N = 0, G56T0 = null, G56T1 = null;
// 12/05 F20（k06 関ヶ原 406 秒：枠 30MB のうち 29.4MB を甲冑の材質の入れ物三つが占め、そのうち一つは 93 コマ描いていないのに、ほかの材質は
//   入れ物を作れず一人〜四人の束を一つずつ描いていた（戦の通しで枠の諦め 9,524 回・一コマ 16〜65 回）。枠が埋まって待つ束がある間は、
//   同じ材質のほかの入れ物が今も描いている大きな入れ物（2.5MB 以上）が九十コマ（約三秒）描かれなければ、作り直しの回数に関わらず返して枠を回す
//   （その材質はほかの入れ物で描き続けるので、すぐ作り直す行き来にならない）。F21 の詰め（?f21repack）とは別の条件。?f20k06pool=0 で前の通り
const F20_POOL = typeof location === 'undefined' || !/[?&]f20k06pool=0/.test(location.search);
const OLD_SHARE = typeof location !== 'undefined' && /[?&]oldshare\b/.test(location.search);   // 前後の比べ：支度の時の兵の軽い形の使い回しを切る（K564）
let TATAKE_GEO = null;
const NO_OBR = THREE.Object3D.prototype.onBeforeRender;   // 部品ごとの描く前の仕掛けが無い印   // 竹束の形（giveTatake で一度だけ作る）
// 重なる音をまとめる：[そのまま鳴らす数, まとめた音の名]
const SOUND_BUNCH = { gun: [2, 'volley'], string: [3, 'volleyBow'], arrow: [3, null], arrowGround: [2, null], hooves: [2, 'gallop'], neigh: [2, null], kin: [3, null], yoroi: [3, null], thunk: [3, null], hizara: [2, null], hit: [4, null] };
// 史実で生き延びる武将（invuln）の体力の下限（最大の何割）。ここまで削ると手傷を負って退く
export const WOUND_FLOOR = 0.35;
// 倒れる動き（animDeath）の長さ。これより後の倒れた体は、最後の姿勢のまま止める
export const DEATH_END = 2.2;
// 12/25 クラウドせ：上限で削った名の無い兵は全戦で削りの覚え（_ntBank・札の数や眠りの起こしとは別）に入れ、本人の 55m 内に来れば k1433_seki.js の nearTopTick が席の内で起こす。?k1225nt=0 で前
const K1225CKQ = !(typeof location !== 'undefined' && /[?&]k1225ckq=0\b/.test(location.search));
const K1756SEAT = !/[?&]k1756seat=0(&|$)/.test(globalThis.location?.search || '');
// 1/01 雲JP95（根の帳 1/1・紙 docs/specs/jp95_zero2_3_noai_seki_0101.md）：筋書きが動かす敵の組（g.noAI）は、上限で削られた兵の覚え（bankTrim＝後で席が空けば起こす）が無く、削られたら戻らない。
//   織田・豊臣・徳川 63 戦の描かずの数えで 17 戦・46 組（墨俣 斎藤の二の手 7→0・岐阜 織田秀信の旗本 10→0・岩村 山道の夜討ち勢 9→0・刀根坂 朝倉の後備え 9→2 ほか）。
//   戦が始まって六秒より後・本人から 150m 内・書いた名の無い兵が 6 人以上の、席の指定（capSeat・capKeep）の無い noAI の敵の組は、書いた人数を「段に要る組の席」（下の K1756SEAT と同じ道＝先に画面の外の名の無い味方の席を空け、
//   足りない分だけ一戦 8 人まで越える）として扱う。味方・AI の組・遠い組・開戦の並べは前のまま。?k0101ns=0 で前
const K0101NS = !/[?&]k0101ns=0(&|$)/.test(globalThis.location?.search || '');
const K0101OV = !/[?&]k0101ov=0(&|$)/.test(globalThis.location?.search || '');   // 1/01 クラウドせ K1689d：隊ごとの越えの天井 g.capOver
const K1225NT = !(typeof location !== 'undefined' && /[?&]k1225nt=0\b/.test(location.search));
const K0101WF = !(typeof location !== 'undefined' && /[?&]k0101wf=0\b/.test(location.search));   // 1/01 せ：wari の戦で味方が席を越えた後の空の組の二人の下限を外す
// 12/26 K1226TW 全戦（姉川 PC：見えない所に生まれた兵が、同じコマの置き直しで本人の近くの画の中に急に現れた）：出し終わりの置き直し（隊の侍を後ろへ・将の供を持ち場へ）の
//   先が画の中（army.spawnSeen＝開戦の後の seenSpot。開戦の前はいつも false）なら、生まれた所に残して歩かせる（officerThink が持ち場へ寄せる）。
//   残すのは①生まれた所が画の外②生まれた所も画の中だが本人から先以上に遠い（どちらも現れるなら遠い方が目立たない）。
//   前のまま置き直すのは：塀や櫓の上に据えた兵（perch）、生まれた所と先の間に塀がある（歩いて着けず孤立する）。兵の数は変えない。?k1226tw=0 で前
const K1226TW = !(typeof location !== 'undefined' && /[?&]k1226tw=0\b/.test(location.search));
const BORN_TO = { x: 0, z: 0 };
function keepBorn(army, g, u, x, z) {
  if (!K1226TW || !army.spawnSeen || u.perch || !army.spawnSeen(x, z)) return false;
  BORN_TO.x = x; BORN_TO.z = z;
  if (army.spawnSeen(u.pos.x, u.pos.z)) {
    const P = army.playerUnit?.pos;
    if (!P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < Math.hypot(x - P.x, z - P.z)) return false;
  }
  return !army.wallBetween(u.pos, -1, BORN_TO);
}
const K483 = !/[?&]k483=0(&|$)/.test(globalThis.location?.search || '');
// K1886（12/30 試し遊び）：衣を指していない小者（type porter）は、具足も着物も着ない体で出て尻が裸に見えた（稲生の行列の小荷駄・三木の兵糧担ぎ）。小袖の形を着せる。?k1886=0 で前
const K1886P = !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '');
const K1433SEKI = !(globalThis.__k71off ? globalThis.__k71off('k1433seki') : true);
// 01/01 四十五本目：効かせるのは PC の道（指でない端末）だけ。席を埋めていた元（k1433_seki.js nearTopTick の起こし直し）が PC の道でしか回らず、
//   携帯の道は今の main でも味方の後詰が立つ（森部 描かず一本：作った 4 組・本物 88〜149／150）＝携帯の動きは一字も変えない（touch.js の isTouch と同じ見分け）
const K0101SEKI = !/[?&]k0101seki=0(&|$)/.test(globalThis.location?.search || '') && !(typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);   // 01/01 四十本目：味方の取り分（敵の組の席は上限の七割まで・device_tier.js の K0101_ALLY_SEAT_IDS の戦だけ）
const K1433FLAG = !(globalThis.__k71off ? globalThis.__k71off('k1433flag') : true), K1433_FLAG_IDS = new Set(['iga', 'iwamura', 'hieizan']);
// 上限で削った名の無い兵を、組の眠りの覚え（real_focus.js と同じ形）に足す
function bankTrim(g, sp, n, F = '_rfBank') {   // F：'_ntBank'＝K1225NT の覚え（札の数・眠りの起こしには数えない）
  try {
    const o = { ...(sp.o || {}) }, key = sp.type + '|' + JSON.stringify(o);
    const B = g[F] || (g[F] = { n: 0, m: new Map() });
    const e = B.m.get(key) || { type: sp.type, n: 0, o }; e.n += n; B.n += n; B.m.set(key, e);
  } catch (e) { /* 覚えられない形の兵は前のまま削るだけ */ }
}
// 本物の兵（CPU で動かす者）の上限。姉川のように大軍がぶつかる戦でも、重さが兵の数に引きずられないように
const REALCAP = { low: 120, mid: 180, high: 250 };
const liveFoe = (e) => !e.fleeing && !e.isStruct && !e.downed && !e.noTarget;   // 毎コマ new しない
const K645_OLD = typeof location !== 'undefined' && /[?&]k645old\b/.test(location.search);   // 測り比べ用（前の鉄砲）
// K645③：組の真ん中から八十m 内に戦える敵がいるか（組ごとに 1.2 秒に一度だけ数える）
function gunFoeNear(army, g) {
  if (g._gfnAt !== undefined && army.time - g._gfnAt < 1.2 && army.time >= g._gfnAt) return g._gfn;
  g._gfnAt = army.time; g._gfn = false;
  const c = g.center(g._gfnC || (g._gfnC = { x: 0, z: 0 }));
  army.forNear(c.x, c.z, 80, (e) => { if (!g._gfn && e.alive && e.team !== g.team && !e.fleeing && !e.isStruct && !e.civ && !e.noTarget && (e.pos.x - c.x) ** 2 + (e.pos.z - c.z) ** 2 < 6400) g._gfn = true; });
  return g._gfn;
}
const byCrowdTarget = (a, b) => a.target.id - b.target.id || a._crowdD - b._crowdD;
const byCameraDistance = (a, b) => (a.camD || 0) - (b.camD || 0);
// 12/11 改修09 t45：カメラに近い順の上位 keep 人だけ本物の兵に残す（cand の順は崩してよい）。sort の代わりに、その場で k 番目を選ぶ（平均 O(n)）。
//   同じ距離の者は sort（安定）と同じく元の並びの先の者を残す
function farPick(cand, keep) {
  const n = cand.length;
  if (keep >= n) { for (let i = 0; i < n; i++) cand[i].farSim = false; return; }
  if (keep <= 0) { for (let i = 0; i < n; i++) cand[i].farSim = true; return; }
  for (let i = 0; i < n; i++) cand[i]._farOrd = i;
  const key = F12CAMD ? (u) => u.focusD || 0 : (u) => u.camD || 0;   // 12/25 F12 ?f12camd：本物の兵に残す順も本人からの近さで
  const less = (a, b) => key(a) < key(b) || key(a) === key(b) && a._farOrd < b._farOrd;
  let lo = 0, hi = n - 1;
  const k = keep - 1;
  while (lo < hi) {
    const p = cand[(lo + hi) >> 1];
    let i = lo, j = hi;
    while (i <= j) {
      while (less(cand[i], p)) i++;
      while (less(p, cand[j])) j--;
      if (i <= j) { const t = cand[i]; cand[i] = cand[j]; cand[j] = t; i++; j--; }
    }
    if (k <= j) hi = j; else if (k >= i) lo = i; else break;
  }
  for (let i = 0; i < n; i++) cand[i].farSim = i >= keep;
}
// 名のある武将は一人で出さない（kaito 11/2 P・O）：隊に旗本の侍と足軽の備が足りなければ足す（全戦共通）。
//   侍は武将の家の具足の色に揃え、足軽の具足にしない（keep）。持ち場を o.x で決めた城主・一人の座（width 1。旗本は別の隊）・g.noRetinue の隊・自分の組は除く。見える兵は 240 まで
const RETINUE_SAM = 6, RETINUE_ALL = 14;
function retinueList(army, g, list) {
  if (g.isPlayerSquad || g.noRetinue || g.width === 1 || !Array.isArray(list)) return list;
  const chief = list.find((e) => e && e.n > 0 && e.type === 'busho' && e.o && e.o.name && e.o.x == null && !e.o.kosode && !e.o.sohei && !e.o.honnoCloth);
  if (!chief) return list;
  let sam = 0, all = 0;
  for (const e of [...g.units.filter((u) => u.alive && u.type !== 'busho'), ...list.filter((e) => e && e.type !== 'busho')]) {
    const n = e.n ?? 1; all += n;
    if (e.type === 'samurai' || e.type === 'cavalry') sam += n;
  }
  let room = 240;
  for (const u of army.units) if (u.alive) room--;
  const addS = Math.max(0, Math.min(room, RETINUE_SAM - sam));
  const addA = Math.max(0, Math.min(room - addS, RETINUE_ALL - all - addS));
  if (!addS && !addA) return list;
  const gd = GENERALS[chief.o.name.replace(/^.* /, '')];
  //   rt：足した旗本の印（10月初めの侍の姿 oldSam では、武将の色を写さず家の胴と威の六組にする。kaito 11/3 old_good）
  const look = { rt: 1, ...(gd ? { armor: gd.armor, lace: gd.lace } : chief.o.armor != null ? { armor: chief.o.armor } : {}), ...(chief.o.flag !== undefined ? { flag: chief.o.flag } : {}) };
  return [...list, ...(addS ? [{ type: 'samurai', n: addS, o: look }] : []), ...(addA ? [{ type: 'ashigaru', n: addA, o: chief.o.flag !== undefined ? { flag: chief.o.flag } : undefined }] : [])];
}

// 遠い行軍・待機だけを間引く。接敵の確認は既存の升目と同じ関数を使い回す。
function countPlayerCrowd(o, army) {
  const P = army.playerUnit, c = army.crowdWork;
  // 指定した戦では、退いた負傷者を包囲する敵や支えの人数へ戻さない。
  if (army.world.def.crowdFighter && !army.world.def.crowdFighter(o)) return;
  if (!o.alive || o === P || o.noTarget || o.type === 'dummy' || o.type === 'porter' || o.fleeing ||
      Math.abs(o.pos.y - P.pos.y) > 1.8 || army.wallBetween(P.pos, -1, o.pos)) return;
  const d = hyp(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
  if (o.team !== P.team) {
    if (o.sidearm || o.type !== 'gun' && o.type !== 'bow') c.foe10++;
    if (d < 6 && (o.sidearm || o.type !== 'gun' && o.type !== 'bow')) {
      c.foe++;
      const a = Math.atan2(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
      c.sectors |= 1 << (Math.floor((a + Math.PI) / (Math.PI / 2)) & 3);
    }
  } else if (d < 6 && !o.rearWound && !o.woundOut && !o.dropped && !o.downed && (c.ally6++, d >= 4.5)) {
    // 6m 内の味方は囲まれる前の知らせに使う。支え（4.5m）には数えない。
  } else if (d < 4.5 && !o.rearWound && !o.woundOut && !o.dropped && !o.downed && !(o.pinT > army.time) && !(o.stagger > 0.7)) c.ally++;
}
function senseDetailEnemy(o, u) {
  if (!o.alive || o.team === u.team || o.noTarget || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
  const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
  if (dx * dx + dz * dz < 196) u.detailEnemy = true;
}
function distantIdle(u, dist) {
  return u.offscreen && dist > 80 && !u.target && !u.group.routed && !u.group.isPlayerSquad &&
    !u.atk && !u.swing && !(u.contactStopT > 0) && !u.fleeing;
}
// 判断だけの時計。近くの斬り合いは毎秒20回、遠い非交戦兵は8回。移動と攻撃の時計は保つ。
const K1215WT = typeof location === 'undefined' || !/[?&]k1215wt=0\b/.test(location.search);
const K832T = typeof location === 'undefined' || !/[?&]k832=0\b/.test(location.search);
// 12/27 軽くする28案の3「考えるのは一秒 3〜5 回（遠く 1 回）」（一の組・docs/specs/gouri_light_1227.md の 3 の下・?root1227=1 の陰・この案だけ切るのは ?gouri3=0）：
//   人が決め直すのは一秒に数回（反応 0.2〜0.3 秒）。本人の 8m より外の名無しの徒の槍刀で、打っても打たれてもおらず刃の届く間（reach+3m）に相手のいない兵は、
//   三十m 内・敵の近くでも毎秒 20 回でなく 5 回、三十〜六十m は 3 回、六十m より遠くは 1 回だけ考える。動き・足・当たりは毎コマのまま（立ち尽くさない＝行き先は前の答えのまま進む）。
//   打ち合い中・刃の届く間・鉄砲と弓（撃つ拍子が考えに乗る）・名のある者・騎馬・自分の組・門破り・逃げ・崩れは前のまま。近さ・接敵で段が替われば呼ぶ側（_unitStep）がその場で時計を詰める。
const GOURI3 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search) && !/[?&]gouri3=0(&|$)/.test(location.search);
// 12/27 軽くする28案の9「大将と旗本は本人が近づくまで考えない」（一の組・docs/specs/gouri_light_1227.md の 案9 の下・?root1227=1 の陰・この案だけ切るのは ?gouri9=0）：
//   大将は本陣の奥で動かない。待つ備（hold・stay・fixed の組）の名のある者・その供（officerGuard）・旗持ちで、本人から 80m より遠く、相手も十四m 内の敵（detailEnemy）も無く、
//   打っても打たれてもいない間は、考えを一秒に一度だけにする（前は三〜四回。関ヶ原：80m 先の静かな大将と旗本の考え 36,277 回＝一コマの 2.6%）。
//   本人が 80m 内へ来た・敵が十四m 内へ来た・相手を持った・打たれた・組が動き出した／崩れたら、呼ぶ側（_unitStep）がその場で時計を詰める。動き・足・当たり・見た目は毎コマのまま。
const GOURI9 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search) && !/[?&]gouri9=0(&|$)/.test(location.search);
function unitThinkInterval(army, u, dist) {
  if (GOURI9 && dist > 80 && (u.name || u.officerGuard || u.isStandard || u.stdHeld) && !u.isSub && !u.isPlayer && !u.target && !u.detailEnemy &&
      !u.atk && !u.swing && !u.bind && !u.charging && !u.hit && !(u.stagger > 0) && !u.fleeing && !u.group.routed && !u.group.isPlayerSquad &&
      (u.group.order === 'hold' || u.group.stay || u.group.fixed) && u.group.order !== 'move' && u.group.order !== 'attack') return 1;
  // 走る本人の近くと攻撃中の兵を優先し、周囲の索敵を一斉に行わない。
  if (army.playerRunning && dist > 8 && !u.atk && !u.swing && !u.bind && !u.charging && !u.hit && !(u.stagger > 0)) return dist < 30 ? 1 / 10 : 1 / 4;
  // 12/08 kaito K832「自分の視野の範囲は確実に生きるように」：画面の外で斬り合っていない兵（本人の 8m より外）は判断を六分の一秒ごとに（?k832=0 で前）
  if (K832T && u.offscreen && dist > 8 && !u.atk && !u.swing && !u.bind && !u.charging && !u.hit && !(u.stagger > 0) && !u.detailEnemy) return dist < 30 ? 1 / 6 : 1 / 3;
  // 12/15 09 UTC クラウドわ（重さ・m14 鳥取の囲みで全軍が本人の三十m 内に詰まり、持ち場に立ち着いて待つだけの兵まで毎秒20回考えていた）：
  //   本人の 8m より外で、持ち場（hold・yari）に立ち着いた（settled）・狙いも十四m 内の敵も無い名無しの兵は、画面の中でも判断を八分の一秒ごとに（動き・手足・足は毎コマのまま。?k1215wt=0 で前）
  if (K1215WT && dist > 8 && u.settled && !u.target && !u.detailEnemy && !u.name && !u.isSub && !u.atk && !u.swing && !u.bind && !u.charging &&
      !u.hit && !(u.stagger > 0) && !u.fleeing && !u.group.routed && !u.group.isPlayerSquad && (u.group.order === 'hold' || u.group.order === 'yari')) return 1 / 8;
  if (GOURI3 && dist > 8 && !u.name && !u.isSub && !u.isPlayer && !u.mounted && u.type !== 'gun' && u.type !== 'bow' &&
      !u.group.isPlayerSquad && u.group.order !== 'assault' && !u.atk && !u.swing && !u.bind && !u.charging &&
      !u.hit && !(u.stagger > 0) && !u.fleeing && !u.group.routed) {
    const tD = u.target ? army.distTo(u, u.target) : Infinity;
    if (!(tD < (u.reach || 2) + 3)) return dist <= 30 || u.detailEnemy || tD < Math.max(14, u.reach + 8) ? 1 / 5 : dist <= 60 ? 1 / 3 : 1;
  }
  if (dist <= 30 || u.detailEnemy || u.atk || u.swing || u.bind || u.charging ||
      u.hit || u.stagger > 0 || u.fleeing || u.group.routed ||
      u.target && army.distTo(u, u.target) < Math.max(14, u.reach + 8)) return 1 / 20;
  // 熱の兆しから遠い兵の判断だけを間引く。近くの斬り合いの時計は保つ。
  const hot = (window.__heatBackgroundLevel || window.__heatLevel || 0) >= 1;
  // 12/05 owner3（熱）：iPhone は 60m より遠い兵の判断の時計を半分に（60m 内は前の通り。?apx の noheat3 で前の通り）
  if (MEM_TIGHT && dist > 60 && !window.__apx?.noheat3) return hot ? 1 / 2 : 1 / 4;
  return hot ? 1 / 4 : 1 / 8;
}
function unitThinkDelay(time, id, interval) {
  // 番号から決まる位相を使う。処理落ちしても、同時に期限を迎えた兵の時計が固まらない。
  const phase = (id * 0.61803398875 % 1) * interval;
  return (Math.floor((time + phase + 1e-6) / interval) + 1) * interval - phase - time;
}
function detailInterval(army, u, dist) {
  // 近い兵と斬り合いは毎コマ。遠い相手への追跡は、的がいるだけで毎コマへ戻さない。
  if (dist <= (u.offscreen ? 25 : 30) || u.name || u.isSub || u.atk || u.swing || u.bind || u.charging ||
      u.climb || u.perch || u.naka || u.hit || u.stagger > 0 || u.downed || u.pinT > army.time ||
      u.woundOut || u.rearWound || u.fleeing || u.group.routed || u.contactStopT > 0 ||
      Math.abs(u.push.x) + Math.abs(u.push.z) > 0.1) return 0;
  const target = u.target;
  if (target && (target.isPlayer || !target.alive || target.opened || target.noTarget || target.team === u.team ||
      army.distTo(u, target) < Math.max(14, u.reach + 8))) return 0;
  const farIdle = distantIdle(u, dist);
  if (!(u.detailSenseAt > army.time)) {
    u.detailEnemy = false;
    army.forNearIn(u.pos.x, u.pos.z, 14, 14, senseDetailEnemy, u);
    u.detailSenseAt = army.time + (farIdle ? 0.4 : 0.2 + (u.id % 5) * 0.02);
  }
  return u.detailEnemy ? 0 : farIdle ? 0.25 : dist > 100 || u.offscreen || MEM_TIGHT && dist > 60 && !window.__apx?.noheat3 ? 0.1 : 0.05;
}
// 判断とは別の時計。追跡・接敵・押し合い・敗走はそのコマから戻す。
// 12/07 docs/追加最適化2_update系.md 対策1・3（パソコンの距離の段）：携帯だけだった間引きをパソコンにも。?pclod=0・__apx.nopclod で前
const F72LOD = typeof location !== 'undefined' && /[?&]f72lod=1(&|$)/.test(location.search);   // 12/27 F72（既定切）：画面の外の待ち兵の判断の間引きを熱い時の形に（_unitStep の offIdle）
const PCLOD = !CPU_LEAN && (typeof location === 'undefined' || !/[?&]pclod=0\b/.test(location.search));
function motionUrgent(u, dist, interval) {
  return dist <= 30 || !interval || !!u.target || u.atk || u.swing || u.bind || u.charging ||
    u.hit || u.stagger > 0 || u.fleeing || u.group.routed || u.contactStopT > 0 ||
    Math.abs(u.push.x) + Math.abs(u.push.z) > 0.1;
}
function senseMotionContact(o, u) {
  if (o === u || !o.alive || o.isStruct || o.type === 'dummy' || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
  const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
  const radius = u.mounted || o.mounted ? 2.4 : Math.max(0.85, u.motionBodySpace || 0);
  if (dx * dx + dz * dz < radius * radius) u.motionContact = true;
}
function motionStep(army, u, dt, dist, interval) {
  u.motionDt = (u.motionDt || 0) + dt;
  const every = u.offscreen || dist > 70 ? (MEM_TIGHT && dist > 60 && !window.__apx?.noheat3 ? 6 : 4) : 2;
  u.motionFrame = (u.motionFrame ?? u.id % every) + 1;
  if (!motionUrgent(u, dist, interval) && u.motionFrame < every) {
    // 味方との押し合いも待たせない。当たりの計算より先に、接触だけ安く調べる。
    u.motionContact = false; u.motionBodySpace = army.world.def.meleeBodySpace || 0;
    army.forNearIn(u.pos.x, u.pos.z, Math.max(2.4, u.motionBodySpace), Math.max(2.4, u.motionBodySpace), senseMotionContact, u);
    if (!u.motionContact) return 0;
  }
  const elapsed = u.motionDt;
  u.motionDt = 0; u.motionFrame = 0;
  return elapsed;
}
const unitMatrixWorld = THREE.Object3D.prototype.updateMatrixWorld;
const _hrMW = new THREE.Matrix4();
// 12/30 zenbu-v1（K1756-39・稲葉山の騎馬の乗り手が馬の首の所に浮く・66m）：画面の外の印（u.offscreen）は兵の更新の時＝このコマのカメラが動く前に付く。カメラが振れて画に入ったコマは
//   印だけ「外」のままなので、下の省きが根だけ直し、馬・手足・旗は最大 2m 前の場所に残って描かれた（乗り手の束は今の鞍に置く＝馬とだけ離れる）。
//   コマの終わりのカメラ（battle.js update1）で見直し、今の画に入っている兵は省かずに全部求め直す。印は変えない（戦の進みは同じ）。?v1gai=0 で前
const V1GAI = typeof location === 'undefined' || !/[?&]v1gai=0(&|$)/.test(location.search);
const _gaiF = new THREE.Frustum(), _gaiM = new THREE.Matrix4(), _gaiS = new THREE.Sphere();
let _gaiOn = false;
export function unitDrawView(cam) {
  if (!V1GAI || !cam) return;
  cam.updateMatrixWorld(); _gaiF.setFromProjectionMatrix(_gaiM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _gaiOn = true;
}
function nowInView(u) {
  if (!_gaiOn) return false;
  _gaiS.center.set(u.pos.x, u.pos.y + 1, u.pos.z); _gaiS.radius = Math.max(u.mounted ? 6 : 3.4, (u.wpn?.userData.spec?.L || 0) + 1);   // 大きさは army_quality.js の印と同じ
  return _gaiF.intersectsSphere(_gaiS);
}
// 見えず影も落とさない兵の部品は辿らない。再表示時に全て求め直す。
// 当たりや得物が直接求める updateWorldMatrix は従来のまま使える。
function visibleUnitMatrixWorld(force) {
  const u = this._armyUnit;
  // 旗持ち（stdHeld）は降りる：四・五メートルの竿は体が画面の外でも写り、行列が前の場所（カメラの目の前など）に残ると、画面を縦に割る黒い棒になった（11/2 鳥取）。
  // 11/22 K629（k592-net の見つけた「兵の手足が大きな筒に見える」・1600×900）：画面の外の間に遠くへ動いた（布陣・移し）兵の手足の行列が前の場所（カメラの目の前など）に
  //   残り、その古い行列は視錐台の内にあるので、体の無い腕だけが宙に描かれた。最後に全部の行列を求めた所から 2m 動いたら、画面の外でも一度降りて求め直す
  const mwStale = u && u._mwX !== undefined && (u.pos.x - u._mwX) ** 2 + (u.pos.z - u._mwZ) ** 2 > 4;
  if (u?.alive && u.offscreen && u._mwX !== undefined && !mwStale && !u.shOn && !u.dying && !u.dragging && !u.climb && !u.downed && !u.stdHeld && !nowInView(u)) {
    // 根の位置は更新し、見えない手足と旗へは降りない。再表示時は全て更新する。
    //   兵の根は matrixAutoUpdate を切ってある（buildModel の unitMW が自分で updateMatrix する作り）。ここで置き換えた後も自分で行列を作り直す
    this.updateMatrix();
    if (this.matrixWorldAutoUpdate) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix);
      else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    }
    this.matrixWorldNeedsUpdate = true;
    // 骨の人の根元だけは、動いた時に降りる（下の skipHiddenMW が骨と頭の受けを今の位置へそろえる）。
    //   降りないと、画面外の印のまま歩いた兵の骨と頭の受けが前の場所に残り、frustumCulled を切った顔・笠だけが野に描かれた
    //   （10/29 志賀 stage_shot：兵82〜88の頭が体から17〜34m離れて首だけの兵に見えた。humans_lifecycle の直しはここで止まり届かなかった）
    const h = u.human, hr = h?.root;
    // 12/27 F94（K1226g「持ち手の無い槍」の iPhone の騎馬・?f94uma=1・既定は切）：乗り手の骨の人は兵の根でなく鞍の入れ物（u.seat）の子なので、上の「根元だけは降りる」が
    //   掛からず、画面の外の印（u.offscreen）のまま駆ける騎馬の乗り手の骨が前の場所に残った（2m 動くまで＝上の mwStale。携帯は骨を動かす選び〔映っている〕と
    //   この印の判じが食い違うコマがあり、映っている騎馬の腕と手が槍の束から最大 2.9m 後ろへ置き去りに見えた・九家の流し iPhone 874 で 93／延べ 2,090）。
    //   鞍の子の骨の人も、動いた時は鞍の行列を今の所へ直してから同じく降りる
    const f94s = hr && hr.visible && u.seat && hr.parent === u.seat && f94uOn();
    if (f94s) { if (u.seat.matrixAutoUpdate) u.seat.updateMatrix(); u.seat.matrixWorld.multiplyMatrices(this.matrixWorld, u.seat.matrix); }
    if (hr && hr.visible && (hr.parent === this || f94s)) {
      if (hr.matrixAutoUpdate) hr.updateMatrix();
      _hrMW.multiplyMatrices(f94s ? u.seat.matrixWorld : this.matrixWorld, hr.matrix);
      if (!h.mw0 || !_hrMW.equals(h.mw0)) { hr.updateMatrixWorld(true); (h.mw0 || (h.mw0 = new THREE.Matrix4())).copy(hr.matrixWorld); }
    }
    return;
  }
  // 画面外から差す影も、今の位置と姿勢へ揃える。
  // 倒れ切った亡骸は誰も updateWorldMatrix を呼ばず、根の行列が倒れる前（立ち姿・前の場所）のまま残った。
  //   VAT と骨の人はこの行列で描くので、亡骸が立ったまま膝まで土に埋まり、沈むと首と肩だけが地面から出た（墨俣・田野・金ヶ崎）
  if (u) { u._mwX = u.pos.x; u._mwZ = u.pos.z; }
  this.updateMatrix();
  // 11/18 K365：hidden_skip.js の止まった物を省く決まりを兵の中でも使う（ここは三の元の関数を掴んでいて、兵の部品を毎コマ全部掛け算していた）
  (THREE.Object3D.prototype.__hiddenSkip ? THREE.Object3D.prototype.updateMatrixWorld : unitMatrixWorld).call(this, force);
}
const _dUp = new THREE.Vector3(), _dN = new THREE.Vector3(), _dQ = new THREE.Quaternion(), _dI = new THREE.Quaternion();
const _camTip = new THREE.Vector3(), _camButt = new THREE.Vector3();

// 着物の色のずれ：k=0 そのまま、1 少し暗く柿渋（赤茶）寄り、2 少し明るく褪せる（灰に寄る）
const _cv = new THREE.Color(), _cw = new THREE.Color();
// 11/26 クラウドし K521③（姉川 kaito の写真の真っ黒の人）：名の無い侍は黒漆の胴に既定の墨の小袖（0x2b2622）が六人に二人当たり、
//   袖・草摺の下・袴まで全身が墨一色の影に見えた（家の色の表 units_data も墨が多い）。名の無い侍だけ、墨に近い衣（一番明るい色が 0x34 より下）を
//   柿渋の茶へ四割寄せる（足軽・武将・戦が決めた色は不変・形の数も同じ）
const samCloth = (u, hex) => {
  if (u.type !== 'samurai' || u.name || hex == null) return hex;
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  if (Math.max(r, g, b) >= 0x34) return hex;
  const m = (a, t) => Math.round(a + (t - a) * 0.4);
  return (m(r, 0x6a) << 16) | (m(g, 0x56) << 8) | m(b, 0x40);
};
function clothVar(hex, k) {
  if (!k) return hex;
  _cv.setHex(hex);
  // 1：柿渋・土に染まって赤茶へ　2：日に褪せて灰がかる　3：洗いざらしで白ちゃける　4：泥で暗く濁る
  if (k === 1) { _cv.multiplyScalar(0.95); _cv.lerp(_cw.setHex(0x5a3522), 0.16); }
  else if (k === 2) { _cv.multiplyScalar(1.1); _cv.lerp(_cw.setHex(0x5c5a52), 0.2); }
  else if (k === 3) { _cv.lerp(_cw.setHex(0x6a6454), 0.3); }
  else { _cv.multiplyScalar(0.82); _cv.lerp(_cw.setHex(0x3a2e20), 0.2); }
  return _cv.getHex();
}

// 味方の具足・服・威・鎧下に青（藍・紺・水色）を使わない（kaito 10/28 夜）。青みの色は同じ明るさの茶・黒漆の色に替える。
// 見分けは敵の頭上の赤い▽だけ。形を作る前に一度だけ通す（毎コマではない）。
export function unBlue(c) {
  if (!Number.isInteger(c) || c < 0x10000 || c > 0xffffff) return c;
  const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
  if (b < r + 14 || b < g || b - Math.min(r, g) < 14) return c;
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const ch = (v) => Math.min(255, Math.round(v));
  return ch(l * 1.15) << 16 | ch(l * 0.98) << 8 | ch(l * 0.8);
}
const NOBLUE_SKIP = new Set(['skin', 'face', 'tier', 'vi', 'flag', 'standard', 'mon', 'kacchu']);
const _noBlueKacchu = new Map();   // 武将の具足の表は形の使い回しの鍵なので、直した写しも一人一つに保つ
const NEAR_FLAG_THIN = !(typeof location !== 'undefined' && /[?&]nearflag=0/.test(location.search));
const K1211FLAG = !(typeof location !== 'undefined' && /[?&]k1211flag=0/.test(location.search));
// 12/22 kaito（夜）「近づいたら旗が見えなくなったり、旗がめっちゃちっちゃくなったりする」：近いカメラで旗を消す・細くする三つの手を外す
//   ①六m 内で幟・隊旗の布を細くし二・七m 内で消す（NEAR_FLAG_THIN）②戦ごとの近い味方の指物を消す（nearAllyFlagHide）
//   ③本人と狙う敵への視線を塞ぐ旗を消す（九m・二十八m）→ カメラが布の中に入る（一・二m 内）時だけ。「近づいて消える直しは二度と出さない」。?k1222flag=0 で前
const K1222FLAG = !(typeof location !== 'undefined' && /[?&]k1222flag=0/.test(location.search));
// 12/24 Kaito perf22（重さ・全戦共通・docs/status/perf_1211.md の 12/24 夜の節）：_unitStep の「視線を塞ぐ旗を隠す」所は、上の K1222FLAG からは答え（fade）を
//   カメラが布の中に入る兵（一・二m 内）にしか使わないのに、旗を持つ兵の全員ぶん毎コマ視線の確かめ（flagBlocksView＝根までの行列の作り直しと布の箱の当て）を呼んでいた。
//   iPhone と同じ JS の機械（シミュレータの Safari）で数えて：桶狭間 一コマ 147 回・高遠 282 回（行列まで直すのが 80〜104 回）・答えを使うのは一コマ 1 回ほど（本人の旗）。
//   答えを使わない旗は確かめを呼ばない。同じ頁の中で六コマごとに入り切りして比べた効きは、軍勢の更新 桶狭間 −0.10ms・高遠 −0.20ms（−1.5〜−3%。小さいが全戦に掛かる）。
//   あわせて材質の戻し fadeViewFlag(f, false) も呼ばない（薄くする側の呼びは「透かさずに隠す」に替えた時から無く、戻す物が無いまま全部の旗の子を毎コマ辿っていた）。
//   旗の見える・見えない（f.visible）の決まりは前と同じ。?k1224fl=0 で前
const K1224FL = !(typeof location !== 'undefined' && /[?&]k1224fl=0(&|$)/.test(location.search));
function allyNoBlue(look, deep = true) {
  for (const k in look) {
    // 仙石家伝来具足の紺糸威は、本人の鉢の指定がある時だけ保つ。
    if (look.bowl === 'sengoku_kasa' && look.preserveLace && ['lace', 'odo', 'shikoroLace', 'kusazuriBands'].includes(k)) continue;
    // 元忠の伝所用具足の紺糸は錣も保つ。対象年以外は従来どおり。
    if (look.toriiFushimi && look.preserveLace && k === 'shikoroLace') continue;
    // 康政の南蛮胴と信繁の大坂の復元具足は紺糸を保つ。織田編と他の武将は従来どおり。
    if ((look.flag === '榊原の日輪無' || look.flag === 'sashi:無地:#9a2a20:#9a2a20' || look.toriiFushimi) && look.preserveLace && ['lace', 'odo', 'kusazuriBands'].includes(k)) continue;
    if (NOBLUE_SKIP.has(k)) continue;
    const v = look[k];
    if (typeof v === 'number') look[k] = unBlue(v);
    else if (Array.isArray(v) && v.some((x) => typeof x === 'number' && unBlue(x) !== x)) look[k] = v.map(unBlue);
  }
  if (!deep) return;
  const kc = look.kacchu || (typeof look.face === 'string' && look.face.startsWith('g:') ? KACCHU[look.face.slice(2)] : null);
  if (!kc) return;
  let c = _noBlueKacchu.get(kc);
  if (!c) { c = { ...kc }; allyNoBlue(c, false); _noBlueKacchu.set(kc, c); }
  look.kacchu = c;
}

// ---------------- 軍勢の管理 ----------------
// まとめて描く兵の種類の番号（軽い兵の形：0 槍 1 鉄砲 2 弓 3 侍）
// 遠い軽い兵の束へ渡す、近い兵と同じ作り分けの色（humans_dress.js の soldierTint が入る。読み込み前は null で、元の一色のまま）
import { ArmyShape } from './obj_shape.js';   // 12/16 クラウドわ：軍を V8 の速い形に
import { IMP_TINT } from './imp_tint.js';
import { F20UB, canonGeo } from './f20_canon.js';   // 12/19 F20：中身の同じ形の束をそろえる（?f20ub=1・既定は切）   // 11/21 入れ物は葉の部品へ（循環の読み順で落ちない）
import { softSteps } from './setup_steps.js';
import { yieldSeats } from './k1756_seki.js';   // 12/31 K1756②：任務の相手の席
import { K5KUBI, clearNeck } from './k5_umakubi.js';
import { startSize, growInit, growTo, growPending } from './k1801_grow.js';   // 12/29 K1801：入れ物を使う分だけで始めて広げる
// 12/19 F58（1.11「槍が手から浮く」残り・雑賀）：手負いを引きずる・担ぐ助け手（u.dragging・介錯でない）の得物は隠す決め（army_anim.js CARRY_HIDE・12/05 F11）だが、
//   隠すのは動きを付けるコマだけで、動きを間引くコマ（animateBody の早い戻り）では下の「得物を見せる」決めが見せ直し、槍が胸の高さに浮いて見えるコマが出た。
//   引きずる間は毎コマ隠し直す。既定は切（?f58drag=1 で入れる）
const F58_DRAG = typeof location !== 'undefined' && /[?&]f58drag=1\b/.test(location.search);
// 12/27 クラウド 木津川口 k08 の持ち主（act bot 六本に三本「自分のすぐそばの敵が6秒以上なにもしない」＝取って返す新手の弓が、討たれた味方を引きずる間は本人が三m 内に来ても手を止めず、判断も脇差の口も回らなかった）：
//   引きずる者は、三・五m 内に見通しの通る敵（塀越し・段の上は除く・脇差の口と同じ篩）が来たら、負傷兵を置いて向き直る（半秒に一度だけ調べる・全戦共通・二組まで）。?k1227drg=0 で前
const K1227DRG = typeof location === 'undefined' || !/[?&]k1227drg=0(&|$)/.test(location.search);
const DRG_FOE = (o, u, army) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.8 && !army.wallBetween(u.pos, -1, o.pos);
export { IMP_TINT };
// 12/1 クラウドせ（K744 一の残り）：人夫の荷の既定。前は茶の箱一つ（一人ずつ new）→ 背負子（二本の縦木と横木）に俵を二つ縄で括った形を一つだけ作って皆で使う
let NINPU_LOAD = null;
function ninpuLoad() {
  if (NINPU_LOAD) return NINPU_LOAD;
  const parts = [];
  for (const x of [-0.17, 0.17]) { const g = new THREE.CylinderGeometry(0.022, 0.026, 0.78, 5); g.translate(x, 1.22, -0.2); parts.push(paint(g, 0x4a3624)); }
  for (const y of [0.95, 1.25, 1.52]) { const g = new THREE.CylinderGeometry(0.018, 0.018, 0.4, 5); g.rotateZ(Math.PI / 2); g.translate(0, y, -0.21); parts.push(paint(g, 0x4a3624)); }
  // 12/05 クラウド三木の持ち主（物差し⑥ 三木の荷駄の写真）：俵が真っすぐな黄色い筒に見えた。藁の地（MK.straw）・くすんだ藁の色・
  //   中ほどのふくらみ（両端は細く）・縄の三巻きに。俵の数・大きさ・負う所は同じ
  const bulge = (k) => 1 + 0.09 * (1 - k * k);   // k＝俵の端から端を -1〜1
  for (const [y, r] of [[1.12, 0.15], [1.4, 0.14]]) {
    const b = new THREE.CylinderGeometry(r, r, 0.56, 14, 4);
    { const ps = b.attributes.position; for (let i = 0; i < ps.count; i++) { const f = bulge(ps.getY(i) / 0.28); ps.setX(i, ps.getX(i) * f); ps.setZ(i, ps.getZ(i) * f); } b.computeVertexNormals(); }
    b.rotateZ(Math.PI / 2); b.scale(1, 0.92, 1); b.translate(0, y, -0.36); parts.push(paint(b, 0x877a58, false, MK.straw));
    for (const x of [-0.285, 0.285]) { const e = new THREE.CircleGeometry(r * 0.96, 14); e.rotateY(x < 0 ? -Math.PI / 2 : Math.PI / 2); e.scale(1, 0.92, 1); e.translate(x, y, -0.36); parts.push(paint(e, 0x62543a, false, MK.straw)); }
    for (const x of [-0.19, 0, 0.19]) { const t = new THREE.TorusGeometry(r * bulge(x / 0.28) + 0.008, 0.011, 4, 12); t.rotateY(Math.PI / 2); t.scale(1, 0.92, 1); t.translate(x, y, -0.36); parts.push(paint(t, 0x5e4e34, false, MK.straw)); }
  }
  NINPU_LOAD = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return NINPU_LOAD;
}
const IMP_KIND = { ashigaru: 0, gun: 1, bow: 2, samurai: 3, porter: 3 };   // 人足・逃げる人（porter）は得物を持たない侍の形（兜は無し）
// 画質「低」の遠い兵（10m より先。背丈が五十画素ほど）の部品は、頂点を 4cm の升でまとめた粗い形で描く（色・素材の印は元の頂点のまま）。
//   遠い形（lo）でも一人二千面ほどあり、百人の乱戦で二十万面を越えていた。人数・動き・並びは変えない
const COARSE_BY = new Map();
// iPhone：升でまとめた粗い形（部品ごと・升の大きさごとに別の形）は作らない。GPU process（約 600MB で切られる）に形が溜まる（10/19）
// 初めて見る形の頂点整理を描画中にまとめて行わない。完成までは元の形で全員を描く。
// 待ち行列は軍ごとに持ち、戦が終われば未完の仕事も一緒に手放す。完成した形だけ共有する。
function coarseGeo(g, work, cell = 0.04, minTri = cell > 0.06 ? 120 : 300) {
  const ck = cell + '|' + minTri;
  let C = COARSE_BY.get(ck);
  if (!C) COARSE_BY.set(ck, C = new WeakMap());
  const cached = C.get(g);
  if (cached !== undefined) return cached;
  const triN = (g.index ? g.index.count : g.attributes.position.count) / 3;
  if (triN <= minTri || g.morphAttributes.position || g.groups?.length > 1) { C.set(g, g); return g; }
  let pending = work.pending.get(C);
  if (!pending) work.pending.set(C, pending = new WeakSet());
  if (!pending.has(g)) { pending.add(g); work.jobs.push(makeCoarseGeo(g, cell, minTri, C)); }
  return g;
}
function* makeCoarseGeo(g, cell, minTri, C) {
  let r = g;
  const pos = g.attributes.position, n = pos.count, idx = g.index ? g.index.array : null;
  const triN = idx ? idx.length / 3 : n / 3;
  if (triN > minTri && !g.morphAttributes.position && !(g.groups && g.groups.length > 1)) {
    // 升の鍵は数（文字の鍵は一頂点ごとに捨てる物を作り、四倍遅くで一コマ一ミリ秒を使い切っていた）。升の並び・合わせ方は元のまま
    const map = new Map(), rep = [], remap = new Int32Array(n), sum = [];
    const flat = !pos.isInterleavedBufferAttribute && !pos.normalized && pos.itemSize === 3 ? pos.array : null;
    for (let i = 0; i < n; i++) {
      if (i % 512 === 0) yield;
      const x = flat ? flat[i * 3] : pos.getX(i), y = flat ? flat[i * 3 + 1] : pos.getY(i), z = flat ? flat[i * 3 + 2] : pos.getZ(i);
      const ix = Math.round(x / cell), iy = Math.round(y / cell), iz = Math.round(z / cell);
      const k = ix > -32768 && ix < 32767 && iy > -32768 && iy < 32767 && iz > -32768 && iz < 32767
        ? (ix + 32768) * 4294967296 + (iy + 32768) * 65536 + (iz + 32768) : ix + ',' + iy + ',' + iz;
      let j = map.get(k);
      if (j === undefined) { j = rep.length; map.set(k, j); rep.push(i); sum.push(0, 0, 0, 0); }
      remap[i] = j; const q = j * 4; sum[q] += x; sum[q + 1] += y; sum[q + 2] += z; sum[q + 3]++;
    }
    const tri = [];
    for (let t = 0; t < triN; t++) {
      if (t % 512 === 0) yield;
      const a = remap[idx ? idx[t * 3] : t * 3], b = remap[idx ? idx[t * 3 + 1] : t * 3 + 1], c = remap[idx ? idx[t * 3 + 2] : t * 3 + 2];
      if (a !== b && b !== c && a !== c) tri.push(a, b, c);
    }
    if (tri.length / 3 < triN * 0.8) {
      const out = new THREE.BufferGeometry();
      for (const name in g.attributes) {
        const at = g.attributes[name], sz = at.itemSize, arr = new at.array.constructor(rep.length * sz);   // 8 bit の色などは型を保つ
        for (let j = 0; j < rep.length; j++) {
          if (j % 512 === 0) yield;
          for (let k = 0; k < sz; k++) arr[j * sz + k] = at.array[rep[j] * sz + k];
        }
        if (name === 'position') for (let j = 0; j < rep.length; j++) { if (j % 512 === 0) yield; const q = j * 4; arr[j * 3] = sum[q] / sum[q + 3]; arr[j * 3 + 1] = sum[q + 1] / sum[q + 3]; arr[j * 3 + 2] = sum[q + 2] / sum[q + 3]; }
        out.setAttribute(name, new THREE.BufferAttribute(arr, sz, at.normalized));
      }
      out.setIndex(tri);
      out.userData = { ...g.userData };
      out.computeBoundingSphere();
      r = out;
    }
  }
  C.set(g, r);
}
// 一コマ約1ms、最大32手順。大きな形も128頂点・128面ずつ進める。
function advanceCoarse(work) {
  if (work.head >= work.jobs.length) return;
  const until = performance.now() + 1;
  let steps = 0;
  do {
    if (work.jobs[work.head].next().done) { work.jobs[work.head++] = null; }
  } while (work.head < work.jobs.length && ++steps < 32 && performance.now() < until);
  if (work.head === work.jobs.length) { work.jobs.length = 0; work.head = 0; }
}
// 兵の部品の影：部品の囲み（中心と半径）に合わせて置く楕円の玉。形ごとの囲みは一度だけ数える
const SHADOW_BLOB = new THREE.IcosahedronGeometry(1, 1);
// 12m より先の部品の影は二十面の玉（影の描き込みの升目では八十面と見分けが付かない）
const SHADOW_BLOB_LO = new THREE.IcosahedronGeometry(1, 0);
// 影専用の形は、描画順や人数の切り替えにかかわらず色と深さを書かない。
// 通常の兵の材質を使うと、影用の大きな囲みが黒い面として地面を隠しうる。
const SHADOW_ONLY_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const SHADOW_BOX = new WeakMap(), _shM = new THREE.Matrix4();
// 11/16 K328 残り：兵の根は左右に映してある（units_look.js mirrorMatrix・行列の向きが負）。束（InstancedMesh・BatchedMesh）は
//   一人ずつの行列が負でも表裏を返さず、体の外側を「裏」として描いていた（裏の暗化・光も裏から＝遠い兵が黒い塊）。
//   行列が負の部品は別の束へ分け、束の側を左右に映して（three が表裏を返す）、一人ずつの行列は映し返して入れる（crowd_vat.js と同じ）
const NEG_KEYS = new WeakMap();
// K809b：近くの武将の部品を束へ入れる時は、一つずつ描いた時の描く前の手（lodSwap）と同じく、その部品とカメラの遠さで細かい形と遠い形を選ぶ
const HI_PRE = { f: -1, ms: 0, n: 0 };   // 12/12 F10：細かい形の先作りの一コマの枠
if (typeof window !== 'undefined' && F10_LODLAZY) window.__hiPre = HI_PRE;
function hiPrefetch(L) {
  const f = globalThis.__frameNo | 0;
  if (HI_PRE.f !== f) { HI_PRE.f = f; HI_PRE.ms = 0; }
  if (HI_PRE.ms >= 3) return;
  const t0 = performance.now(); void L[0]; HI_PRE.ms += performance.now() - t0; HI_PRE.n++;
}
const F20_PRE_Q = typeof location !== 'undefined' && /[?&]f20pre=1/.test(location.search);
const F20_PRE = { on: false, split: false, hiN0: 0, wait: 0, band: 10, cur: 0, n: 0, ms: 0, max: 0 };
if (typeof window !== 'undefined') { window.__f20pre = F20_PRE; window.__f20preOne = (cam) => f20PreOne(cam); }   // 確かめの道具が同じコマで先作りを回す
// 12/12 F20（?f20split=1・既定は切・司令塔の①）：束ねの道で、まだ無い細かい形をその場で作るのは一コマに一つまで。二つ目からはそのコマだけ今の粗い形で描き、次のコマへ回す
//   （開戦やカメラを振った時に、騎馬の将の胴 44ms・馬の胴 29ms・兜 などが一コマに重なって 140〜160ms になっていた）。作る形は同じで、回したコマだけ粗い形が一〜数コマ長く出る
const F20_SPLIT_Q = typeof location !== 'undefined' && /[?&]f20split=1/.test(location.search);
//   12/12 司令塔（根白坂 t08 75.2秒も同じ根）：枠は描く直前の道（units_flags lodSwapLazy の onBeforeRender）と同じ一コマ 4ms の HI_BUDGET を分け合う。枠を使い切ったコマでは作らない
// 12/17 16 UTC クラウドし：骨の人がまだ居ない兵の 16m 内の細かい形を近い何人までにするか（?k1217sn=人数・=0 で前）
const SN_CAP = (() => { const q = typeof location !== 'undefined' && /[?&]k1217sn=(\d+)/.exec(location.search); return q ? +q[1] : 4; })();
function hiNow(L) {
  if (F20_PRE.split && L.peekHi && L[1] && !L.peekHi()) {
    const r = window.__game?.renderer, f = r ? r.info.render.frame : -2;
    if (HI_BUDGET.f !== f) { HI_BUDGET.f = f; HI_BUDGET.ms = 0; }
    if (HI_BUDGET.ms >= 4) { F20_PRE.wait++; return L[1]; }
    const t0 = performance.now(), g = L[0]; HI_BUDGET.ms += performance.now() - t0; return g;
  }
  return L[0];
}
// 12/12 F20（?f20ahead=1・既定は切・司令塔）：形を作る関数には触らず、近づきそうな部品（今の動きのまま 4 秒先に細かい形の距離へ入る物）を見積もり、
//   静かなコマ（このコマと前の二コマにその場の作りが無い）に、今の作りを丸ごと一つだけ先に作っておく。もう距離の内にいて画面の外にいる物（カメラを振ると作られる）を先にする。入った時は作ってある形を使う＝粗い形は出ない・同じコマの絵は同じ。
//   見積もりは遅く作る形の表（LAZY_HI）を一コマ 300 件ずつ巡り、前に見た時の場所との差で動きを出す（カメラの動きも同じく差で出す）
const F20_AHEAD_Q = typeof location !== 'undefined' && /[?&]f20ahead=1/.test(location.search);
const F20_AH = { f: 0, last: -99, cur: 0, cam: null, camT: 0, n: 0, ms: 0, max: 0, best: null, bestT: 9 };
if (typeof window !== 'undefined') window.__f20ahead = F20_AH;
function f20Ahead(cam, builtNow) {
  const A = LAZY_HI, ce = cam.matrixWorld.elements, now = performance.now() / 1000;
  F20_AH.f++;
  if (builtNow) F20_AH.last = F20_AH.f;
  // カメラの動き（前のコマとの差）
  const cx = ce[12], cz = ce[14];
  let cvx = 0, cvz = 0;
  if (F20_AH.cam) { const dt = now - F20_AH.camT; if (dt > 0 && dt < 1) { cvx = (cx - F20_AH.cam[0]) / dt; cvz = (cz - F20_AH.cam[1]) / dt; } }
  F20_AH.cam = [cx, cz]; F20_AH.camT = now;
  const n = Math.min(300, A.length);
  for (let k = 0; k < n && A.length; k++) {
    if (F20_AH.cur >= A.length) F20_AH.cur = 0;
    const e = A[F20_AH.cur], m = e.m.deref(), L = m && m.userData.lod;
    if (!m || !L || !L.peekHi || L.peekHi()) { A[F20_AH.cur] = A[A.length - 1]; A.pop(); continue; }   // 12/19 F20：L は mesh から読む（表に L を持つと前の戦の兵を掴み続けた）
    F20_AH.cur++;
    if (!m.parent) continue;
    const w = m.matrixWorld.elements, x = w[12], z = w[14];
    let vx = 0, vz = 0;
    if (e.p) { const dt = now - e.p[2]; if (dt > 0 && dt < 3) { vx = (x - e.p[0]) / dt; vz = (z - e.p[1]) / dt; } }
    e.p = [x, z, now];
    const near = L[2], nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
    const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    // もう距離の内にいるのに細かい形が無い物＝画面の外にいて描かれていない物（カメラを振った時にその場で作られる・山の多く）は一番先に作る
    const rx = vx - cvx, rz = vz - cvz;
    let tIn = d2 < nr * nr ? 0 : 9;
    if (tIn) for (let t = 0.5; t <= 4; t += 0.5) { const px = dx + rx * t, pz = dz + rz * t; if (px * px + pz * pz < nr * nr) { tIn = t; break; } }
    if (tIn < F20_AH.bestT) { F20_AH.bestT = tIn; F20_AH.best = e; }
  }
  // 静かなコマ：このコマと前の二コマにその場の作りが無い時だけ、一番早く入る物を一つ作る
  if (!builtNow && F20_AH.f - F20_AH.last >= 3 && F20_AH.best) {
    const e = F20_AH.best; F20_AH.best = null; F20_AH.bestT = 9;
    const m = e.m.deref(), L = m && m.userData.lod;
    if (L && L.peekHi && !L.peekHi()) { const t0 = performance.now(); void L[0]; const ms = performance.now() - t0; F20_AH.n++; F20_AH.ms += ms; F20_AH.max = Math.max(F20_AH.max, ms); F20_AH.last = F20_AH.f; }
  }
  // 見積もりは一周（表の全部を見る）ごとに新しくする
  if (F20_AH.cur >= A.length) { F20_AH.best = null; F20_AH.bestT = 9; }
}
function f20PreOne(cam) {
  const A = LAZY_HI, ce = cam.matrixWorld.elements, n = Math.min(400, A.length);
  for (let k = 0; k < n && A.length; k++) {
    if (F20_PRE.cur >= A.length) F20_PRE.cur = 0;
    const e = A[F20_PRE.cur], m = e.m.deref(), L = m && m.userData.lod;
    if (!m || !L || !L.peekHi || L.peekHi()) { A[F20_PRE.cur] = A[A.length - 1]; A.pop(); continue; }   // 消えた物・もう作った物は表から外す（12/19 F20：L は mesh から読む）
    F20_PRE.cur++;
    if (!m.parent) continue;
    const w = m.matrixWorld.elements, dx = w[12] - ce[12], dy = w[13] - ce[13], dz = w[14] - ce[14], near = L[2];
    const nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
    if (dx * dx + dy * dy + dz * dz >= (nr + F20_PRE.band) ** 2) continue;
    const t0 = performance.now(); void L[0]; const ms = performance.now() - t0; F20_PRE.n++; F20_PRE.ms += ms; F20_PRE.max = Math.max(F20_PRE.max, ms);
    return;
  }
}
function lodByCam(c, L, B) {
  const ce = B.cam && B.cam.matrixWorld.elements;
  if (!ce || !LOD.on) return L[0];
  const e = c.matrixWorld.elements, dx = e[12] - ce[12], dy = e[13] - ce[13], dz = e[14] - ce[14], near = L[2];
  const nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
  return dx * dx + dy * dy + dz * dz < nr * nr && !(LOD.low && c.material?.transparent) ? L[0] : L[1];
}
function negKey(k) { let n = NEG_KEYS.get(k); if (!n) NEG_KEYS.set(k, n = {}); return n; }
function negM(m) { if (window.__apx?.oldneg) return false; const e = m.elements; return e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]) < 0; }
// 行列を束へ写す。映した束（neg）には左右の映しを掛けて入れる（一行目の符号を返す）
function putM(m, e, i) { m.toArray(e.arr, i * 16); if (e.neg) { const a = e.arr, o = i * 16; a[o] = -a[o]; a[o + 4] = -a[o + 4]; a[o + 8] = -a[o + 8]; a[o + 12] = -a[o + 12]; } }
function shadowBox(g) {
  let m = SHADOW_BOX.get(g);
  if (m) return m;
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox, c = new THREE.Vector3(), h = new THREE.Vector3();
  b.getCenter(c); b.getSize(h).multiplyScalar(0.5).max(new THREE.Vector3(0.02, 0.02, 0.02));
  m = new THREE.Matrix4().compose(c, new THREE.Quaternion(), h);
  SHADOW_BOX.set(g, m);
  return m;
}
// 倒れた兵の補光の材質（army_ground.js fallenMaterial）で、元が兵の材質の物
// 一人だけの形をまとめる入れ物（soloDraw）：材質と頂点の作りごとに一つ。形の数・頂点・番号の上限
//   （10/28：乱戦では三人・四人だけの束と、入れ物の数の上限（十）で溢れた束が一コマ百回ほど残っていた。四人まで・十六まで。x_multi2・x_pools10 で元に）
const RX_FENCE = /柵/;   // 回りの中で正規表現の字を書くと通るたびに作る（10/31 三木）
// 11/27 K564（クラウドわ・三木 iPhone 高）：入れ物は材質ごとに一つで、一つきりの形しか持たない入れ物が十六の枠を塞ぎ（休眠しないので返らない）、
//   後から来た材質の一人だけの形が百ほど一つずつ描かれ、乱戦の描く回数が 370〜420 に（同じ場面で枠を三十二にすると 368→282・271→226）。
//   入れ物は要る時だけ一コマ一つ作り、空けば返るので、枠を三十二に（__apx.pools=16 で前の通り）
// 11/27 K564（クラウド Sanae）：上杉の手取川の乱戦で、同じ材質の入れ物が三つとも満ち（古い形の場所が残り、新しい形が入らない）一人だけの束が五十ほど一つずつ描かれていた。
//   同じ場面で入れ物を作り直して比べた：分け 3→5・数 16→20・形の枠 420→1024 で 371→299（形の枠は行列の表だけで軽い。入れ物の記憶は 56→59MB）。古い形の残った入れ物が溜まり数 20 でも満ちた回があり 28 に（作るのは要る時だけ。作り直すと 11 に戻る）。?apx の soloG・shards・pools で前の値と比べられる
// 二つを合わせた：枠 32（クラウドわ）・分け 5・形の枠 1024（クラウド Sanae）
const UB_BUDGET = 40 * 1048576;   // 11/30 K630：携帯の一人だけの形の入れ物（unitBatch）の合わせた上限（humanBatch の HB_BUDGET と同じ考え）
const SOLO = { on: true, multi: 4, pools: 32, shards: 5, g: 1024, v: 150000, i: 480000 }, _soloM = new THREE.Matrix4();
// 満ちた入れ物で、二秒ほど使っていない形の場所のうち、大きさの足りるいちばん小さい所へ上書きする（無ければ -1）
// 束（BatchedMesh）専用の材質の写し。元の材質を束と普通の形で使い回すと、three が物の入れ替わりごとに
// 描き方を選び直し（getParameters・文字列の鍵）、毎秒数十MBの捨てる物を作っていた。写しは onBeforeCompile・鍵・defines を引き継ぐ。
const batchVariants = new WeakMap();
function batchVariant(mat) {
  if (!mat || !mat.isMaterial) return mat;
  let v = batchVariants.get(mat);
  if (!v) {
    v = mat.clone();
    v.onBeforeCompile = mat.onBeforeCompile;
    if (mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) v.customProgramCacheKey = mat.customProgramCacheKey;
    if (mat.defines) v.defines = Object.assign({}, mat.defines);
    v.userData = mat.userData;
    v.name = (mat.name || '') + '|batch';
    batchVariants.set(mat, v);
  }
  return v;
}
// 配列の長さだけを知る。GPU にだけ置いた形（main.js の gpuOnly）・束へ預けた形（_poolRef）は、長さを見るだけで読み戻さない
//   （読み戻しは GPU を待たせる。満ちた入れ物の空き探しで毎秒数回起きていた。10/23）
function soloNeedsReadback(g) {
  // 12/05 F02：GPU だけの入れ物へ預けた形も、CPU の入れ物へ写す時は取り分を読み戻すので、読み戻しを許すコマ（GO.may）まで待たせる
  for (const k in g.attributes) { const a = g.attributes[k]; if (a._gpuRef || a._poolRef && a._poolRef.src && a._poolRef.src._gpuRef) return true; }
  return !!(g.index && g.index._gpuRef);
}
function arrayLength(a) { return a._gpuRef ? a._gpuRef.len : a._poolRef ? a._poolRef.len : a.array.length; }
// 11/30 K564【難】（クラウドす）：兵の体の色（color・col2）は、まとめた形が 8 bit の正規化・部品の形が float と二つの型で来て、
//   同じ材質の一人だけの入れ物が型ごとに割れていた（関ヶ原 426秒で体の材質一つが八つ）。入れ物の色は float に揃え、8 bit の形は写す時に float へ直す
//   （手放した配列を戻す時は 8 bit へ戻す）。?apx の oldnorm で前の通り
// 12/25 K1506①：手放した形（dropLazyGeo）は、型を見るだけなら覚えてある型を返す（array に触ると形を丸ごと作り直す）
let k1506p = null;
function K1506P() { return k1506p ?? (k1506p = !(globalThis.__k71off ? globalThis.__k71off('k1506p') : true)); }
// 手放す前に色の表へ入れる。組の先頭（組の形と属性を分け合う形）なら true＝手放さない
export const K1506P_STAT = { n: 0, keep: 0 };
let k1506pX = 0x1506;
const k1506pRnd = () => ((k1506pX = (Math.imul(k1506pX, 1103515245) + 12345) >>> 0) / 4294967296);
function palFirst(g) {
  if (palNeedsRb(g)) return false;
  const R0 = Math.random;
  Math.random = k1506pRnd;
  try { const q = palOf(g, true); if (q) K1506P_STAT.n++; return !!q && q.geo.attributes.color === g.attributes.color; } finally { Math.random = R0; }
}
const SOLO_Q = new Map([[Uint8Array, 255], [Uint16Array, 65535]]);
function attrCtor(a) { return a._lazyDropped && a._lazyCtor && K1506P() ? a._lazyCtor : a._gpuRef ? a._gpuRef.ctor : a._poolRef ? a._poolRef.ctor : a.array && a.array.constructor; }
function soloLooseName(k, a) { return (k === 'color' || k === 'col2') && a.normalized && !a.isInterleavedBufferAttribute && SOLO_Q.has(attrCtor(a)) && !(typeof window !== 'undefined' && window.__apx?.oldnorm); }
function soloLoose(src, dst) { return !!src.normalized && !dst.normalized && attrCtor(dst) === Float32Array && SOLO_Q.has(attrCtor(src)) && !(typeof window !== 'undefined' && window.__apx?.oldnorm); }
function soloValidate(geo) {
  const bg = this.geometry;
  if (!!geo.getIndex() !== !!bg.getIndex()) throw new Error('BatchedMesh: All geometries must consistently have "index".');
  for (const k in bg.attributes) {
    if (k === 'batchId') continue;
    const a = geo.getAttribute(k), d = bg.attributes[k];
    if (!a) throw new Error(`BatchedMesh: Added geometry missing "${k}". All geometries must have consistent attributes.`);
    if (a.itemSize !== d.itemSize || (a.normalized !== d.normalized && !soloLoose(a, d))) throw new Error('BatchedMesh: All attributes must have a consistent itemSize and normalized value.');
  }
}
function soloReuse(pool, g, nv, ni, frame) {
  if (pool.reuseOff || growPending(pool.bm)) return -1;
  // 形の属性は後から変わることもある。初回の判定だけに頼らず、
  // 古い場所へ写す前に全属性の長さを確認し、合わなければ元の描き方に任せる。
  for (const name in pool.bm.geometry.attributes) {
    if (name === 'batchId') continue;
    const src = g.attributes[name], dst = pool.bm.geometry.attributes[name];
    if (!src || src.isInterleavedBufferAttribute || src.itemSize !== dst.itemSize ||
        (src.normalized !== dst.normalized && !soloLoose(src, dst)) || src.count !== nv || arrayLength(src) !== nv * src.itemSize) return -1;
  }
  const R = pool.bm._reservedRanges;
  let best = -1, bestV = Infinity;
  for (let id = 0; id < R.length; id++) {
    if (frame - (pool.last[id] || 0) < 120) continue;
    const r = R[id];
    if (r.vertexCount < nv || (ni && r.indexCount < ni) || r.vertexCount >= bestV) continue;
    best = id; bestV = r.vertexCount;
  }
  if (best < 0) return -1;
  // 第百六十版は球を新しい形から写し、未計算なら無効化するため、
  // 次の視野判定で getBoundingSphereAt が古い球を使うことはない。
  if (pool.geos[best] && pool.geos[best] !== g) soloMaterialize(pool.geos[best]);
  try { pool.bm.setGeometryAt(best, g); }
  catch (err) {
    if (!(err instanceof RangeError)) throw err;
    // 転送途中の場所を再利用しない。元の描き方へ戻す。
    pool.reuseOff = true;
    pool.bm.setVisibleAt(best, false);
  }
  const old = pool.geos[best];
  if (old) { const a = pool.ids.get(old); if (a) { const j = a.indexOf(best); if (j >= 0) a.splice(j, 1); if (!a.length) pool.ids.delete(old); } }
  if (pool.reuseOff) { pool.geos[best] = null; return -1; }
  SOLO_STAT.reused++;
  return best;
}
// 束へ写した元の形の CPU の配列を手放す（束の配列に同じ中身がある。要る時は束の場所から写し戻す）。
//   一人（二人）だけの形は束で描くので three が送らず、gpuOnly（送った後に手放す）が効かず、
//   兵 237 人の形 97MB（＋遠さの段 14MB）が開戦の間ずっと二重に残っていた（森部・Chrome。10/20）
const SOLO_DROP_MIN = 4096;
const LAZY_IDLE_MS = 60000;   // 描かれなくなってから配列を手放すまでの時間
let LAZY_NOW = 0;
// 六秒ごとの省メモリ巡回を分割する。兵や部品の数が増えても一コマへ集めない。
function sweepLazyGeometries(army, now) {
  const w = army._lazySweep || (army._lazySweep = { active: false, unit: 0, end: 0, phase: 0, nodes: [], children: [], geo: 0 });
  if (!w.active) {
    if (now - army._lazySweepAt <= 6000) return;
    army._lazySweepAt = now;
    w.active = true; w.unit = 0; w.end = army.units.length; w.phase = 0;
  }
  const start = performance.now();
  let drops = 0;
  for (let steps = 0; steps < 64 && drops < 4; steps++) {
    if (performance.now() - start >= 0.5) break;
    if (w.unit >= Math.min(w.end, army.units.length)) { w.active = false; sweepHorseCache(now, LAZY_IDLE_MS); break; }
    const u = army.units[w.unit];
    let g = null;
    if (w.phase < 2) {
      const m = w.phase++ === 0 ? u.body : u.head;
      g = m && m.userData.lod && lodAt(m.userData.lod, 0);
    } else if (w.phase === 2) {
      w.phase = 3;
      // 倒れた兵だけでなく、生きた兵の全部品も見る（骨入りの人に替わって隠れている兵・束で描く兵の部品は 10 秒描かれないと手放す。10/21）
      if (u.mesh) { w.nodes.push(u.mesh); w.children.push(-1); w.geo = 0; }
    } else if (w.nodes.length) {
      const top = w.nodes.length - 1, o = w.nodes[top];
      if (w.children[top] === -1) {
        const lod = o.isMesh && o.userData.lod;
        const count = o.isMesh ? (lod ? lod.length : 1) : 0;
        if (w.geo < count) { g = lod ? lodAt(lod, w.geo) : o.geometry; w.geo++; }
        else { w.children[top] = 0; w.geo = 0; }
      } else if (w.children[top] < o.children.length) {
        w.nodes.push(o.children[w.children[top]++]); w.children.push(-1); w.geo = 0;
      } else { w.nodes.pop(); w.children.pop(); }
    } else { w.unit++; w.phase = 0; }
    // 巡回の途中で描かれた形は残す。共有形を守る判定は元の解放処理へ任せる。
    //   手放すのは 60 秒描かれない形だけ（10 秒だと、乱戦で隠れては出る兵の形を毎分 180 回ほど作り直し、iPhone の WebContent を 2GB まで押して落ちていた。10/21）
    if (g && g.isBufferGeometry && g._make && !g._lazy && (!g._lazyRestored || (g.userData.lazyAgain && g.userData.cpuUse)) && now - (g.userData.cpuUse || 0) > (g._lazyRestored ? 2 * LAZY_IDLE_MS : LAZY_IDLE_MS)) {
      // 12/25 K1506①：まだ一度も使っていない形（印 cpuUse が無い＝湧いたばかりの兵）は、すぐに「60 秒使っていない」に当たって開戦の数秒後に手放され、見えたコマで一度に作り直していた
      //   （森部・墨俣で一コマ 10 個・天王寺 11 個）。初めて見た時から 60 秒を数え、手放す時は先に色の表へ入れる
      if (K1506P() && !g.userData.cpuUse) {
        if (g._k1506p0 === undefined) g._k1506p0 = now;
        if (now - g._k1506p0 <= LAZY_IDLE_MS || palFirst(g)) continue;
      }
      dropLazyGeo(g); drops++;
    }
  }
}
// 12/12 F21（K727・?f21lodlazy=1・既定は切）：上の巡回は兵ごとに部品の木を一つずつたどるので、稲葉山（兵 237）では一巡に百秒を越え、
//   兵の体・頭の細かい形（遠近の表の一段目＝近くでだけ描く形）が 60 秒使われなくても手放されず、378 個・約 80MB が CPU に残っていた。
//   六秒ごとに、兵の体・頭の遠近の表だけを軽く見て、同じ条件（作り方を覚えている・60 秒使われていない・まだ戻していない）の形を手放す（一コマ 0.5ms まで）。
//   近づいて要る時は今まで通り同じ鍵で作り直す（作る形は同じ）。作り直しの間は戦の乱数を引かない（units_model.js restoreLazy の _f21lod）
const F21LODLAZY = typeof location !== 'undefined' && /[?&]f21lodlazy=1(&|$)/.test(location.search);
export const F21LOD_STAT = { dropped: 0, bytes: 0, passes: 0 };
if (typeof window !== 'undefined' && F21LODLAZY) window.__f21lod = F21LOD_STAT;
function sweepLodHi(army, now) {
  const w = army._f21lod || (army._f21lod = { i: 0, at: -1e9, on: false });
  if (!w.on) { if (now - w.at <= 6000) return; w.at = now; w.on = true; w.i = 0; F21LOD_STAT.passes++; }
  const t0 = performance.now(), U = army.units;
  while (w.i < U.length) {
    const u = U[w.i++];
    for (const m of [u.body, u.head]) {
      const lod = m && m.userData.lod; if (!lod) continue;
      for (let k = 0; k < lod.length; k++) {
        const g = lod[k];
        if (!g || !g.isBufferGeometry || g === m.geometry || !g._make || g._lazy || g._lazyRestored || now - (g.userData.cpuUse || 0) <= LAZY_IDLE_MS) continue;
        let b = 0; for (const key in g.attributes) { const a = g.attributes[key]; if (!a._unitShared && !a._gpuRef && !a._poolRef && !a._sbLean && Object.getOwnPropertyDescriptor(a, 'array')?.value) b += a.array.byteLength; }
        if (dropLazyGeo(g)) { g._f21lod = true; F21LOD_STAT.dropped++; F21LOD_STAT.bytes += b; }
      }
    }
    if (performance.now() - t0 >= 0.5) return;
  }
  w.on = false;
}
// 支度の直後に一度だけ：まだ一度も描いていない兵の部品の形（遠さの段の控え・束で描く兵・隠れた兵）の配列を先に手放す。
//   六秒ごとの巡回は開戦後にしか回らず、組み立てで作った形（天王寺で約 40MB）が支度の山（人・顔・絵の送り）に重なって
//   iPhone・iPad の支度中の落ちになっていた（11/10）。最初の一枚で描く近い兵の形は、今までどおり同じ鍵で作り直される
// 名のある将の近い形はまだ作っていなければ作らずに覗く（K214・11/18）
const lodAt = (lod, i) => (i === 0 && lod.peekHi ? lod.peekHi() : lod[i]);
// 12/01 K564 記憶の見張り（mem_guard.js）が天井の手前で呼ぶ：idle ミリ秒 CPU で使っていない兵の部品の形と馬の形の配列を、六秒ごとの巡回を待たずに一度に手放す（作り直せる物だけ）
function memShedLazy(army, idle) {
  const now = LAZY_NOW || performance.now();
  let bytes = 0;
  const one = (g) => {
    if (!g || !g.isBufferGeometry || !g._make || g._lazy || (g._lazyRestored && !(g.userData.lazyAgain && g.userData.cpuUse)) || now - (g.userData.cpuUse || 0) <= idle) return;
    // 12/04 F20：GPU だけに手放した配列（_gpuRef）・束へ預けた配列（_poolRef・_sbLean）は CPU の量が無い。数えるために array に触ると GPU から読み戻して待ち、その後すぐ手放していた（三方ヶ原 113秒で9回・1.5MB）
    let b = 0; for (const k in g.attributes) { const a = g.attributes[k]; if (!a._unitShared && !a._gpuRef && !a._poolRef && !a._sbLean && a.array) b += a.array.byteLength; }
    if (dropLazyGeo(g)) bytes += b;
  };
  const walk = (o) => {
    if (o.isMesh) { const lod = o.userData.lod; if (lod) for (let i = 0; i < lod.length; i++) one(lodAt(lod, i)); else one(o.geometry); }
    for (const c of o.children) walk(c);
  };
  for (const u of army.units) {
    for (const m of [u.body, u.head]) { const lod = m && m.userData.lod; if (lod) for (let i = 0; i < lod.length; i++) one(lodAt(lod, i)); }
    if (u.mesh) walk(u.mesh);
  }
  sweepHorseCache(now, idle);
  return bytes;
}
function dropHiddenLazy(army) {
  let n = 0;
  // 12/25 K1506①（?try=1 の裏・?k1506p=0 で前）：ここで手放した形は、兵が初めて見えたコマに色の表（palOf）が色を読むので、その場で作り直していた
  //   （天王寺 x15 の開戦 25 コマで 59 個・一コマ 28〜57ms）。手放す前に色の表へ入れておけば、束は組の形と表の行だけで描けて元の配列を読まない（見た目は同じ）。
  //   組の先頭の形は、組の形と属性を分け合い、後から来る形との比べにも読むので手放さない。支度で引く乱数（形の札）は戦の列に混ぜない
  const PRE = K1506P();
  const one = (g) => {
    if (!g || !g.isBufferGeometry || !g._make || g._lazy || g._lazyRestored || g.userData.cpuUse) return;
    if (PRE && palFirst(g)) { K1506P_STAT.keep++; return; }
    if (dropLazyGeo(g)) n++;
  };
  const walk = (o) => {
    if (o.isMesh) { const lod = o.userData.lod; if (lod) for (let i = 0; i < lod.length; i++) one(lodAt(lod, i)); else one(o.geometry); }
    for (const c of o.children) walk(c);
  };
  for (const u of army.units) {
    for (const m of [u.body, u.head]) { const lod = m && m.userData.lod; if (lod) for (let i = 0; i < lod.length; i++) one(lodAt(lod, i)); }
    if (u.mesh) walk(u.mesh);
  }
  return n;
}
function soloDropArrays(pool, id, g) {
  const r = pool.bm._reservedRanges[id], bg = pool.bm.geometry;
  if (!r || (window.__apx && window.__apx.nosolo)) return;   // x_nosolo：実機で切って比べる
  const drop = (a, src, isIndex) => {
    const why = (w) => { SOLO_STAT.skip[w] = (SOLO_STAT.skip[w] || 0) + 1; };
    if (!a || !src) return why('nosrc'); if (a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute) return why('inst'); if (a._gpuRef) return why('gpuRef'); if (a._poolRef) return why('poolRef');
    const d = Object.getOwnPropertyDescriptor(a, 'array');
    if (!d || d.get) return why('getter'); if (!a.array || a.array.byteLength < SOLO_DROP_MIN) return why('small');
    // 12/04 F20（d07 が重い）：入れ物の配列が GPU だけの時（main.js が手放した後）に src.array へ触ると、入れ物を丸ごと GPU から読み戻して待ち、CPU に残していた
    //   （三方ヶ原 46秒で12回）。その時はこの形の配列を預けずに持ったままにする（入れ物は GPU だけのまま＝記憶は前より増えない）。?apx の solosrc で前の通り
    // 12/05 F02：GPU の中で写す道がある時は、GPU だけの入れ物にも預ける（入れ物の配列に触らずに、型だけ見る。番号と型を縮める色は今まで通り預けない）
    if (src._f02pend && pool.bm._k1801p) return why('srcgpu');   // K1801：広げたばかりで中身が GPU にだけ有る入れ物（次に描くとまた GPU だけになる）
    if (src._gpuRef && !(window.__apx && window.__apx.solosrc)) {
      const sg = src._gpuRef;
      if (window.__apx?.f02gpudrop && !isIndex && soloGpuCopy() && sg.target === 34962 && sg.ctor === a.array.constructor && !!a.normalized === !!src.normalized && !soloLoose(a, src)) {
        SOLO_STAT.drop++; SOLO_STAT.dropGpu = (SOLO_STAT.dropGpu || 0) + 1;
        a._poolRef = { pool, id, src, q: 0, ctor: a.array.constructor, len: a.array.length, start: r.vertexStart * a.itemSize, sub: 0 };
        Object.defineProperty(a, 'array', SOLO_ARRAY); return;
      }
      return why('srcgpu');
    }
    if (!src.array) return why('srcarr'); const q = soloLoose(a, src) ? SOLO_Q.get(a.array.constructor) : 0;
    if (!q && a.array.constructor !== src.array.constructor) return why('ctor'); if (!q && !!a.normalized !== !!src.normalized) return why('norm');
    SOLO_STAT.drop++;
    // 12/04 F20：形の配列を預かった入れ物の配列は GPU だけに手放さない（main.js の keepCpu）。手放すと、預けた形を一人描き・別の入れ物へ戻すたびに入れ物を丸ごと
    //   GPU から読み戻して待っていた（三方ヶ原 46秒で約30回）。前も最初の預けで読み戻して CPU に残っていたので、記憶は前と同じ
    // 12/05 F02（K564【難】）：GPU の中で写す道（main.js の f02copy）がある時は、位置・法線・uv など型の同じ配列（番号と型を縮めた色は除く）は入れ物を GPU だけに手放してよい。
    //   預けた形を初めて送る時は入れ物の取り分を GPU の中で写し、CPU で読む人には取り分だけ読み戻す（soloRestore）。?f02gpucopy=1 で入る（既定は切り・main.js の f02copy）
    if (!(window.__apx && window.__apx.solosrc) && !(isIndex === false && !q && soloGpuCopy())) src.keepCpu = true;
    a._poolRef = { pool, id, src, q, ctor: a.array.constructor, len: a.array.length, start: isIndex ? r.indexStart : r.vertexStart * a.itemSize, sub: isIndex ? r.vertexStart : 0 };
    Object.defineProperty(a, 'array', SOLO_ARRAY);   // K481 cloud-28：読み手は共通の関数（閉じた関数だと形の表に最初の溜めが残った）
  };
  for (const k in g.attributes) drop(g.attributes[k], bg.attributes[k], false);
  if (g.index && bg.index && r.indexStart >= 0) drop(g.index, bg.index, true);
}
// 12/17 Kaito：束の鍵ごとに手放した回数（鍵は形か材質。WeakMap なので捨てた形は抱えない・字の鍵は小さな Map）
const BK_OFF = typeof location !== 'undefined' && /[?&]k1217bk=0(&|$)/.test(location.search);
// 12/17 クラウドせ（さ 16 UTC の【未】稲葉山 実機 Safari 10.6fps・unitBatch の行列の毎コマ送り）：束ごとに毎コマ入れ物の全部（cap 人分）を送り直していた。
//   前のコマに送った中身と同じなら送らず、違う時も入っている n 人分だけを送る（止まった兵・落ちた刀・倒れた馬・刺さった矢の束が毎コマ 0 回に。答えは同じ）。?k1217ub=0 で前
const UB_SAME = typeof location === 'undefined' || !/[?&]k1217ub=0(&|$)/.test(location.search);
function ubSame(e) {
  const n16 = e.n * 16, a = e.arr; let p = e.sent;
  let same = !!p && e.sentN === e.n;
  if (same) for (let i = 0; i < n16; i++) if (a[i] !== p[i]) { same = false; break; }
  if (same && e.col) { const c = e.col, q = e.sentC; for (let i = 0, k = e.n * 3; i < k; i++) if (c[i] !== q[i]) { same = false; break; } }
  if (same) return true;
  if (!p || p.length < a.length) p = e.sent = new Float32Array(a.length);
  p.set(a.subarray(0, n16)); e.sentN = e.n;
  if (e.col) { if (!e.sentC || e.sentC.length < e.col.length) e.sentC = new Float32Array(e.col.length); e.sentC.set(e.col.subarray(0, e.n * 3)); }
  return false;
}
const RE_W = new WeakMap(), RE_S = new Map();
const reOf = (k) => (k && typeof k === 'object' ? RE_W.get(k) : RE_S.get(k)) || 0;
const reBump = (k) => { if (k && typeof k === 'object') RE_W.set(k, reOf(k) + 1); else if (RE_S.size < 4096) RE_S.set(k, reOf(k) + 1); };
const SOLO_STAT = { drop: 0, restore: 0, poolsMade: 0, poolsDisposed: 0, reused: 0, full: 0, batchesMade: 0, batchesDisposed: 0, skip: {} };   // 確かめ用の数（window.__solo）
if (typeof window !== 'undefined') window.__solo = SOLO_STAT;
const SOLO_ARRAY = {
  configurable: true, enumerable: true,
  get() { return soloRestore(this); },
  set(v) { this._poolRef = null; Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); },
};
// 12/05 F02：GPU の中で写した形を返す（dispose）時、入れ物の場所がまだその形の物なら、読み戻さずに入れ物への預けへ戻す（また送る時は GPU の中で写す）。main.js の dispose が呼ぶ
if (typeof window !== 'undefined') window.__soloRevert = (a) => { const ref = a._f02ref; if (!ref || !a._gpuRef || !ref.src || !ref.src._gpuRef || !ref.pool || !P_ALIVE(ref.pool)) return false;
  a._f02ref = null; a._gpuRef = null; a._poolRef = ref; Object.defineProperty(a, 'array', SOLO_ARRAY); SOLO_STAT.revert = (SOLO_STAT.revert || 0) + 1; return true; };
const P_ALIVE = (pool) => !!pool.bm && !pool.bm._f02dead;
const soloGpuCopy = () => typeof window !== 'undefined' && !!window.__gpuOnly?.f02copy;
function soloRestore(a) {
  const ref = a._poolRef; a._poolRef = null;
  SOLO_STAT.restore++;
  // 12/05 F02：入れ物が GPU だけの時は入れ物を丸ごと読み戻さない。three が buffer を作る時（createBuffer）は空の配列を渡して GPU の中で写させ（main.js の gpuFill）、
  //   ほかの読み手には形の取り分だけを読み戻す
  const sg = ref.src && ref.src._gpuRef;
  if (sg && !ref.q && !ref.sub && sg.target === 34962 && sg.ctor === ref.ctor && soloGpuCopy()) {
    const out = new ref.ctor(ref.len), B = ref.ctor.BYTES_PER_ELEMENT;
    if (a.onUploadCallback === THREE.BufferAttribute.prototype.onUploadCallback && /createBuffer[ @(]/.test(new Error().stack || '')) { a._gpuFill = { buf: sg.buf, off: ref.start * B, bytes: ref.len * B, ref: sg, start: ref.start }; a._f02ref = ref; if (window.__f02dbg) out._f02ph = 1; SOLO_STAT.restoreGpu = (SOLO_STAT.restoreGpu || 0) + 1; }
    else { window.__gpuOnly.readRange(sg, ref.start, out); SOLO_STAT.restoreRange = (SOLO_STAT.restoreRange || 0) + 1; }
    Object.defineProperty(a, 'array', { value: out, writable: true, configurable: true, enumerable: true });
    return out;
  }
  if (typeof window !== 'undefined' && window.__srLog) { const k = (new Error().stack || '').split('\n').slice(3, 8).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+/, '$1:$2').slice(0, 60)).join(' < '); window.__srLog[k] = (window.__srLog[k] || 0) + 1; }   // 確かめ用：束からの写し戻しを呼び元ごとに数える（main.js の __rbLog と同じ型）
  const out = new ref.ctor(ref.len);
  const src = ref.src.array;
  if (src && ref.start + ref.len <= src.length) {
    if (ref.q) { const q = ref.q; for (let i = 0; i < ref.len; i++) { const v = src[ref.start + i]; out[i] = Math.round((v < 0 ? 0 : v > 1 ? 1 : v) * q); } }
    else out.set(src.subarray(ref.start, ref.start + ref.len));
    if (ref.sub) for (let i = 0; i < ref.len; i++) out[i] -= ref.sub;
  }
  Object.defineProperty(a, 'array', { value: out, writable: true, configurable: true, enumerable: true });
  return out;
}
// 束の場所を書き換える・束を返す前に、その場所から写し戻す形の配列を戻しておく
function soloMaterialize(g) {
  if (!g) return;
  // 12/05 F02：GPU の中で写した形は、入れ物の場所が書き換わる・返されると預けへ戻れない（片付けの時は今まで通り読み戻す）
  for (const k in g.attributes) if (g.attributes[k]._f02ref) g.attributes[k]._f02ref = null;
  for (const k in g.attributes) if (g.attributes[k]._poolRef) void g.attributes[k].array;
  if (g.index && g.index._poolRef) void g.index.array;
}
// 11/30 K481 kaito2 毎時二（戸次川 t06 の出入り）：戦を出る時、束へ預けた形（_poolRef）の配列を戻し、束への糸を切る。
//   戦をまたいで使い回す兵の形（merge の置き場・色の組）が _poolRef → 束 → BatchedMesh と前の戦の束を丸ごと掴み、出入りのたびに heap が +15〜20MB ずつ増えていた
export function soloRelease(army) {
  const P = army && army.solo; if (!P) return;
  for (const pool of P.pools.values()) { for (const g of pool.geos) soloMaterialize(g); pool.geos.length = 0; pool.ids.clear(); if (pool.bm) pool.bm._f02dead = true; }
  P.pools.clear(); P.poolBytes = 0;
}
// 写した形の場所だけを送る（既定では入れ物の全部を送り直す）
function soloUpload(bm, id) {
  const r = bm._reservedRanges[id], geo = bm.geometry;
  for (const k in geo.attributes) { const a = geo.attributes[k]; a.addUpdateRange(r.vertexStart * a.itemSize, r.vertexCount * a.itemSize); }
  if (geo.index && r.indexStart >= 0) geo.index.addUpdateRange(r.indexStart, r.indexCount);
}
function fallenOf(m) { const f = m?.userData?.fallenSrc; return !!f && (f === MAT || f.userData?.waterSource === MAT); }
const FALLEN_KEYS = new WeakMap();
function fallenKey(geo, mat) {
  let m = FALLEN_KEYS.get(mat);
  if (!m) FALLEN_KEYS.set(mat, m = new WeakMap());
  let k = m.get(geo);
  if (!k) m.set(geo, k = {});
  return k;
}
// iPhone（MEM_TIGHT）では、ほかの兵の小さな部品（紐・小札・飾り）の影を描かない。体と大きい具足の影の中に収まり、
// 影の描く回数だけが一人に四十ほど増えていた（三方ヶ原で一コマの影が百八十回。11/1）。本人と骨で動く体は今まで通り。
export function shadowWorth(o, u) {
  if (!MEM_TIGHT || u?.isPlayer || o.isSkinnedMesh) return true;
  let r = o.userData.shR;
  if (r === undefined) {
    const g = o.geometry;
    if (g && !g.boundingSphere) g.computeBoundingSphere();
    const sc = o.scale ? Math.max(o.scale.x, o.scale.y, o.scale.z) : 1;
    r = o.userData.shR = g?.boundingSphere ? g.boundingSphere.radius * sc : 1;
  }
  return r >= 0.25;
}
// 12/4 iMac 見た目（K705 騎馬と馬具）：名のある武将の馬の厚総（房）が、家の糸の色（信長の黒・家康の紺など）のまま夜や影でほぼ黒になり、
//   房の無い馬に見えた（手本 docs/kaito_refs_all/20261007/b8548cd2.jpg は大将の馬に一目で分かる色の厚総）。暗すぎる房だけ、色合いはそのままに明るさと鮮やかさを上げる。
//   色の無い黒・灰の房は緋に。足軽・騎馬の馬は今のまま。?k705fusa=0 で前
const K753U = typeof location === 'undefined' || !/[?&]k753=0/.test(location.search);   // K753 名の無い武将の見た目（kaito 12/05）
const K705_FUSA = typeof location === 'undefined' || !/[?&]k705fusa=0/.test(location.search);
// 12/31 K1756-102 kyou7（長久手の池田・堀の馬の房が薄紫）：下の明るさ 0.36 は計算用（線形）の数で、画面では 0x7676c2 の薄紫・0xb7d151 の黄緑まで明るくなり、
//   黒・灰を緋にする見分けも外れていた。目に見える色（sRGB）の数で同じ決まりを当てる。?k1756fu=0 で前
const FUSA_ME = typeof location === 'undefined' || !/[?&]k1756fu=0(&|$)/.test(location.search);
const _fusaC = new THREE.Color(), _fusaH = {};
function fusaVisible(hex) {
  if (FUSA_ME) {
    _fusaC.setHex(hex).getHSL(_fusaH, THREE.SRGBColorSpace);
    if (_fusaH.h > 0.16 && _fusaH.h < 0.94) {   // 緑・青・紫だけ。朱・茶・金の房は今の色のまま
      if (_fusaH.l >= 0.3) return hex;
      if (_fusaH.s < 0.2) return 0xa8281c;
      return _fusaC.setHSL(_fusaH.h, Math.max(0.5, _fusaH.s), 0.36, THREE.SRGBColorSpace).getHex();
    }
  }
  _fusaC.setHex(hex).getHSL(_fusaH);
  if (_fusaH.l >= 0.3) return hex;
  if (_fusaH.s < 0.2) return 0xa8281c;
  return _fusaC.setHSL(_fusaH.h, Math.max(0.5, _fusaH.s), 0.36).getHex();
}
// K715：鞍を失ってから四十秒の、百二十m 内の者（cavalry_tactics.js remountTick が空き馬へ歩かせる）
const rehorsing = (army, u) => u.lostHorseAt !== undefined && !u.mounted && u.focusD <= 120 && army.time - u.lostHorseAt < 40;

// 12/11（JPjoy 8800）：カメラから兵（足から 3.6m の高さ）への線を、地面が 0.5m 以上越える所があれば true（山・丘の陰）。25m より近い兵は見る
// 12/12 クラウドさ（重さ）：兵（u）を渡した時は、前に調べた時からカメラと兵がどちらも 1m 内しか動いていなければ前の答えを使う（地面八点の高さ読みを省く）。?apx の k1212th0 で前の通り
// 12/13 F15（1.11 近づくと消える兵・関ヶ原 k06 near_swap：本人の 37m の味方の騎馬が丘の線で一コマ消えて戻った＝ちらつき）：騎馬は馬の背の上に乗り手と指物が立ち、
//   指物の先は足から 4.8m ほど。3.6m で測ると、丘の上に乗り手と指物が見えているのに陰と決めて消していた。騎馬だけ 4.8m で測る（描くだけ・戦の中身は同じ）。既定入り・?f15thk=0 で前
const F15THK = typeof location === 'undefined' || !/[?&]f15thk=0(&|$)/.test(location.search);   // 12/13 司令塔：既定入り（?f15thk=0 で前）
// 12/23 K1335（kaito 12/22 関ヶ原のリール「近づいたら消えるがやっぱ多かった」）：坂の下・稜線の向こうの味方が、指物と頭が稜線の上に見えているのに陰と決めて消えていた
//   （関ヶ原 徳川方 歩み寄りの確かめ：画面の中の味方が 34〜40m で消え 28〜30m で戻るのが 3分で 30〜38回。陰の判定を切った写真では同じ兵の旗と頭が稜線に見えている）。
//   描く地面の三角は heightAt より粗く、稜線の高さが 0.5m の余裕を越えて違う。地面が線を 2m 越える時だけ陰とする（本当の山の陰は今まで通り消す）。?k1222th=0 で前
const TH22 = typeof location === 'undefined' || !/[?&]k1222th=0(&|$)/.test(location.search);
const TH_MARGIN = TH22 ? 2 : 0.5;
function terrainHides(world, cam, p, u, topH = 3.6) {
  if (u && !window.__apx?.k1212th0) {
    if (u._thR !== undefined && (p.x - u._thPx) ** 2 + (p.y - u._thPy) ** 2 + (p.z - u._thPz) ** 2 < 1 && (cam.x - u._thCx) ** 2 + (cam.y - u._thCy) ** 2 + (cam.z - u._thCz) ** 2 < 1) return u._thR;
    u._thPx = p.x; u._thPy = p.y; u._thPz = p.z; u._thCx = cam.x; u._thCy = cam.y; u._thCz = cam.z;
    return (u._thR = terrainHides(world, cam, p, null, F15THK && u.mounted ? 4.8 : 3.6));
  }
  const dx = p.x - cam.x, dz = p.z - cam.z, d2 = dx * dx + dz * dz;
  if (d2 < 625) return false;
  const top = p.y + topH;
  for (let k = 1; k <= 8; k++) {
    const f = k / 9, x = cam.x + dx * f, z = cam.z + dz * f;
    if (world.heightAt(x, z) > cam.y + (top - cam.y) * f + TH_MARGIN) return true;
  }
  return false;
}

const K1219BORN_OFF = typeof location !== 'undefined' && /[?&]k1219born=0(&|$)/.test(location.search);
// 12/30 v1（K582 佐和山・docs/specs/k582_nokori_1230.md）：自分の側の塀は 2.5m 内なら素通し（守り手が内から塀越しに突く作り）。本人が曲輪へ攻め込み、城方が塀の外へ出た時も効き、
//   外の城方の刃だけが塀を抜けて届き、本人からは届かなかった（三の丸の南の塀：本人 17 突き 4 当たり・倒れて負け）。的が曲輪の内・自分が外の時だけ素通しをやめる。?v1sk=0 で前
const SOTOKARA = typeof location === 'undefined' || !/[?&]v1sk=0(&|$)/.test(location.search);
const KAESU = typeof location === 'undefined' || !/[?&]v1kae=0(&|$)/.test(location.search);
function inPoly2(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function outsideIn(cas, team, ax, az, tx, tz) {
  for (let i = 0; i < cas.length; i++) if (cas[i].team === team) for (let k = 0, L = cas[i].all; k < L.length; k++) if (inPoly2(L[k], tx, tz) && !inPoly2(L[k], ax, az)) return true;
  return false;
}

export class Army extends ArmyShape {
  memShed(idle) { return memShedLazy(this, idle); }
  // 12/05 F41（1.11 重さ・e09 松川の更新の山）：戦の途中に湧く騎馬の馬の形（拵え×毛色ごとに一つ・初めての一頭で 30〜35ms）を、支度の内に作っておく。
  //   いる隊の家ごとに、兵の馬に出る毛色（重み w>0）と並・侍大将の二つの位で一頭ずつ作り、形の置き場（units_model の horseCache）に入れるだけ（場には置かない）。
  //   ?apx の f41horsewarm=1 の時だけ（読み込みの伸びと記憶を実機で量ってから既定にする）
  warmHorseShapes() {
    const def = this.world.def;
    if (def.noHorse) return { n: 0, ms: 0 };
    const t0 = performance.now(), facs = new Set(), seen = new Set();
    for (const g of this.groups) if (g.faction) facs.add(g.faction);
    // 12/16 クラウドさ（わ 19 UTC の【未】・c10 関ヶ原 東軍の追手の初めの一騎 addUnit 36ms）：段の途中で湧く家も入れる。
    //   段の敵は f.faction か無ければ sides.b.faction（light_battle.js）。始めに居ない家の馬が戦の中で初めて作られていた。?k1216hwf=0 で前
    if (!/[?&]k1216hwf=0\b/.test(globalThis.location?.search || '')) {
      for (const k of ['a', 'b']) if (def.sides?.[k]?.faction) facs.add(def.sides[k].faction);
      for (const s of def.steps || []) {
        if (!s || typeof s !== 'object') continue;
        const A = (x) => Array.isArray(x) ? x : [];
        const L = [...A(s.foes), ...A(s.waves).flatMap((w) => A(w?.foes)), ...A(s.later).flatMap((w) => A(w?.foes)), ...A(s.ambush?.foes)];
        for (const f of L) if (f && typeof f === 'object' && f.faction) facs.add(f.faction);
      }
    }
    let n = 0;
    for (const f of facs) for (const rank of [0, 1]) for (let seed = 1; seed < 400; seed++) {
      let st = horseStyleFor(seed, rank, f);
      if (def.horseCoat) st = def.horseCoat(st, seed);
      const k = [st.coat, st.mane, st.tack, st.saddle, st.aori, st.tassels, st.armor].join('|');
      if (seen.has(k)) continue;
      seen.add(k);
      try { buildHorse(st); n++; } catch (e) { /* 作れなければ戦の中で作る */ }
      if (seen.size > 48) break;
    }
    return { n, ms: Math.round(performance.now() - t0) };
  }
  constructor(scene, world, hooks = {}) {
    F54ROOT = F54ROOT_Q || !KIERU_KEEP_OFF && !!hooks.def?.kieruKeep;   // hooks.def＝戦の定義（world.def は定義の world の部分だけ）
    super();   // 12/16 クラウドわ：持ち物を先に揃えた形（obj_shape.js・?k1216as=0 で前）
    this.scene = scene;
    this.world = world;
    this.hooks = hooks;
    this.units = [];
    this.spawnJobs = [];
    this.pendingSpawn = 0;
    this.sndQ = [];
    this.sndPool = Array.from({ length: 64 }, () => ({ at: 0, name: '', pos: { x: 0, y: 0, z: 0 }, vol: 0 }));
    this.yieldPoints = [];
    this.lodCandidates = [];
    this.moraleSense = { u: null, horse: null, horseD: 100, runner: null, runners: 0, friends: 0, foes: 0, flank: 0, vets: 0, foeRunners: 0 };
    this.groups = [];
    this.structs = [];
    this.arrows = [];
    this.prepareArrows();
    this.dead = [];
    this._lazySweepAt = 0;
    this.thinkWork = new ThinkBudget();
    this.bulletCandidates = [];
    this.prepareBullets();
    this.gridX0 = this.gridZ0 = Infinity;
    this.gridX1 = this.gridZ1 = -Infinity;
    this.gW = this.gH = this.gridN = 0;
    this.mountedList = [];
    this.playerShotAimers = [];
    this.cell = 6;
    this.lodT = 0;
    this.time = 0;
    this.buildParticles();
    this.tmpSphere = new THREE.Sphere(new THREE.Vector3(), 2.5);
  }

  addGroup(o) {
    // 豊臣・徳川の戦（battle.js が noOda に両方の家を入れる）：家の決まっていない隊・織田の家の隊は、その側の家に（11/3 AV5）
    if (this.noOda && (!o.faction || o.faction === 'oda')) o = { ...o, faction: this.noOda[o.team === 1 ? 1 : 0] };
    const g = new Group(o);
    // 12/31 クラウドさ K1687-b（上杉編の小田原で北条方の塀の裏の鉄砲衆・旗本が永楽銭の旗）：家を書かない隊は Group の既定で 'oda' になる。
    //   その既定を引き継いだ隊（塀の裏の鉄砲衆は foe の 'oda' を引く）も同じ。両側とも織田でない戦（def.sides に oda・eiraku が無い）では、見た目（旗・紋）だけその側の家に（強さ・台詞は g.faction のまま・addUnit の T7 の所）。?k1231ie=0 で前
    if (K1231IE && (!o.faction || o.faction === 'oda') && !this.noOda) { const S = this.ieSides, q = S && (o.team === 1 ? S.b : S.a); if (q && q.faction && !/^(oda|eiraku)$/.test(S.a?.faction || S.a?.mon || '') && !/^(oda|eiraku)$/.test(S.b?.faction || S.b?.mon || '') && !(this.world?.def?.keepOda?.length)) g._ieVis = q; }
    // 12/08 kaito（映画『関ヶ原』の騎馬の突撃の間・docs/kaito_refs_all/20261208/kiba_kankaku_movie_sekigahara.webp「空間はこれくらいでいい。騎馬隊も」）：
    //   戦の定義が openOrder（{ foot, cav }・m）を決めた時は、全ての隊の並びを開く（units_group.js の layout・slotPos）。?openorder=0 で前
    if (this.world?.def?.openOrder && !o.noOpen && !(typeof location !== 'undefined' && /[?&]openorder=0\b/.test(location.search))) g.openOrder = this.world.def.openOrder;
    // 12/22 K1234（battle.js が両軍一万を超える戦に wdef.k1234 を付ける）：隊の並びを開いて濃さを半分に（units_group.js layout）
    if (this.world?.def?.k1234 && !o.noOpen && !g.openOrder) g.k1234 = this.world.def.k1234;
    // 布陣の表の旗（fujin_read.js・K292）：隊の名に大将の名があれば、その家の旗を隊に（家の決まりの旗のままの兵だけ替える）
    //   豊臣・徳川の戦（noOda）では織田の旗（木瓜・永楽銭）を戻さない（K197）
    //   11/21 K586：表の紋が「none」（紋の出所なし）の時は替えない。前は高坂昌信の備の家の旗が無地の旗に替わっていた（三方ヶ原・オンライン）
    if (this.fujinLook && o.name) { const f = this.fujinLook(o.name) || (this.fujinLook.boss && o.team !== 1 && (o.faction === undefined || o.faction === 'oda') ? this.fujinLook.boss(o.name) : null); if (f && f !== 'none' && !(this.noOda && (f === 'oda' || f === 'eiraku'))) g._fjFlag = f; }   // 12/27 束5：名の無い味方の組は上官の旗（fujin_read.js bossLook）
    this.groups.push(g);
    return g;
  }

  addUnit(g, o) {
    // 12/19 クラウド 高遠の持ち主（act bot --mobile 0526・0535・0539・0544：味方の新手・使番の騎馬が戦場の端の外 (211,22)(217,-79)(-226,40) に生まれ、
    //   次の一歩の押し出し（collide の端の引き戻し）で端の 203 へ一息に戻され「戦場の外」「一息で飛んだ」★★12〜44回。生まれる所の出所は一つでなかった）：
    //   端（moveLim）の外の四十m までに生まれる兵は、生まれる時に端の内へ置く（次の一歩で同じ所へ引き戻されるのを先にするだけ。遠くに置く飾りは触らない・全戦共通・?k1219born=0 で前）
    if (!K1219BORN_OFF && o && Number.isFinite(o.x) && Number.isFinite(o.z)) {
      const L = (this.world?.def?.moveLim || 176) - 0.5, ax = Math.abs(o.x), az = Math.abs(o.z);
      if ((ax > L || az > L) && ax < L + 40 && az < L + 40) o = { ...o, x: Math.max(-L, Math.min(L, o.x)), z: Math.max(-L, Math.min(L, o.z)) };
    }
    // 11/19 K365 クラウド k365-cloud-38：信雄の隊（家 nobukatsu）の織田の旗は、家の表の旗（信勝方の柴田の雁金）でなく白地の木瓜（小牧・長久手）
    if (this.noOda && (o.flag === 'oda' || o.flag === 'eiraku')) o = { ...o, flag: g.faction === 'nobukatsu' ? 'nobukatsu' : FACTION[g.faction]?.flag || g.faction };
    if (g._fjFlag && !o.name && o.type !== 'dummy' && o.flag !== g._fjFlag && (o.flag === undefined || o.flag === 'oda' || o.flag === 'eiraku' || o.flag === FACTION[g.faction]?.flag)) o = { ...o, flag: g._fjFlag };
    // 後から足す供回り・旗本（lord_retinue・taisho_guard）は旗の指定が無い。隊の仲間の旗と紋に合わせる
    //   （家の表に無い豊臣・明智などの隊で、足した侍だけ織田の旗と木瓜の紋になった。kaito AQ4・AV5）
    if (o.flag === undefined && o.mon === undefined && g.units.length) {
      const m = g.units.find((v) => !v.isPlayer && v.look && v.look.mon && v.look.flag && !String(v.look.flag).startsWith('sashi'));
      if (m) o = { ...o, flag: m.look.flag, ...(m.look.mon !== 'none' ? { mon: m.look.mon } : {}) };
    } else if (o.mon === undefined && typeof o.flag === 'string' && !o.flag.startsWith('sashi') && !FACTION[o.flag] && g.units.length) {
      // 旗だけ指定した兵（家の表に無い旗）は、胴の紋も隊の仲間の紋に合わせる（織田の木瓜に戻さない）
      // 11/19 K365 クラウド38：大将の紋が「無し」（人の紋の絵が無いだけ）の時は兵へ引き継がない。前は関ヶ原の福島・金森の足軽の陣笠が紋無しになった
      const m = g.units.find((v) => !v.isPlayer && v.look && v.look.flag === o.flag && v.look.mon && v.look.mon !== 'none');
      if (m) o = { ...o, mon: m.look.mon };
    }
    // 12/29 T7 K1687（kaito 12/27「織田と関係ないのに永楽銭の旗をつけてたりする」）：家が旗の表に無く（相良・尼子・伊東ほか）、旗も仲間も無い兵は、
    //   織田の旗へ落とさず、この戦のその家の紋（def.sides）を使う。塀の裏の鉄砲衆が 九戦 108 人 織田の木瓜だった。?t7ie=0 で前
    // 01/01 雲JP39：布陣の表が名の無い兵へ旗 'oda' を名指しする隊（島津編 根白坂の「羽柴の後詰」23 人）も同じ（豊臣・徳川編は下の noOda の行が同じ事をしている）
    if (g._ieVis && (o.flag === 'oda' || o.flag === 'eiraku') && !o.name && (o.mon === undefined || o.mon === 'oda' || o.mon === 'eiraku')) o = { ...o, flag: undefined, mon: undefined };
    if (g._ieVis && o.flag === undefined && o.mon === undefined && o.type !== 'dummy') {   // 12/31 K1687-b（上の addGroup）
      const q = g._ieVis, F = FACTION[q.faction];
      if (F?.flag) o = { ...o, flag: F.flag }; else if (q.mon) o = { ...o, flag: q.mon, mon: q.mon };
    } else if (g._ieVis && o.flag === null && o.mon === undefined && o.type !== 'dummy' && g._ieVis.mon && g._ieVis.mon !== 'none') o = { ...o, mon: g._ieVis.mon };   // 01/01 雲JP39：旗を持たない者（flag: null）は胴の紋だけその側の家に（小田原の残り一人）
    if (T7IE && o.flag === undefined && o.mon === undefined && g.faction && !FACTION[g.faction]) {
      const D = this.ieSides, q = D && (D.a?.faction === g.faction ? D.a : D.b?.faction === g.faction ? D.b : null);
      if (q?.mon) o = { ...o, flag: q.mon, mon: q.mon };
    }
    // 12/31 K1687-b（雲J）：家を書かない隊は Group の既定で家 'oda' になり、上の T7 を通らず織田の旗だった（上杉編 小田原の塀の裏の鉄砲衆 6 人が永楽銭）。
    //   隣の隊の家を写す隊（wall_volley.js 374 行の foe.faction）も同じ。織田家の出ない編（battle.js が ieDefOda=false を付ける）で、その側の紋が 'oda' でなければ、旗と紋だけをその側の家の紋（def.sides）に。家（強さ HOUSE_POWER・台詞）は 'oda' のまま変えない。?k1687b=0 で前
    if (K1687B && o.flag === undefined && o.mon === undefined && g.faction === 'oda' && this.ieDefOda === false) {
      const q = this.ieSides && (g.team === 1 ? this.ieSides.b : this.ieSides.a);
      if (q?.mon && q.mon !== 'oda') o = { ...o, flag: q.mon, mon: q.mon };
    }
    // 古い戦の定義で別の家を借りている隊も、指定した旗に具足と衣を合わせる
    const fac = FACTION[o.flag] || (o.flag === 'namu' ? FACTION.ikko : o.flag === 'sagarifuji' ? FACTION.honganji : null)
      || FACTION[g.faction] || sideLook(this.sideFac, g.team);
    // ↑ 12/27 立身 K1687（kaito 12/27「織田と関係ないのに永楽銭の旗をつけてたりする」）：家の決まっていない隊（上杉編・伊達編などの共通の「塀の裏の城方の鉄砲衆」ほか）は
    //   ここで織田（黄地に永楽通宝の旗）に落ちていた。見た目だけ、その側の家（battle.js の sideFac＝戦の sides・筋書きの家。赤備えの家へは落とさない）に、それも無ければ紋無しの無地に。
    //   隊の家（g.faction）は替えない（家の強さ HOUSE_POWER・台詞はそのまま）。織田の側の戦は前のまま。?k1687=0 で前
    const u = makeUnit({ team: g.team, ...o });   // F21：先置きの済んだ入れ物があれば使う（units_group.js・?f21pool=0 で前）
    // K467 の騎馬（cloud-32）：布陣の表で馬に乗せた足軽・侍（depth_reserve.js cavKeep）は、命と一撃を元の型のまま（家の強さの倍はこの後に同じく掛かる）
    if (o._cvKeep && TYPES[o._cvKeep]) { u.hp = u.maxHp = TYPES[o._cvKeep].hp; u.dmg = TYPES[o._cvKeep].dmg; }
    const hpw = HOUSE_POWER[g.faction];
    if (hpw && hpw !== 1 && !g.butai?.flatHouse && !u.isPlayer && !o.name && o.hp == null && u.type !== 'dummy' && u.type !== 'porter') {
      u._hp0 = u.maxHp; u.hp = u.maxHp = Math.round(u.maxHp * hpw); u.dmg *= hpw; u._hpw = hpw;   // _hpw：後で flatHouse にした備（オンラインの試合）が戻せるように
    }
    u.group = g;
    u.slot = g.initial;
    g.units.push(u);
    g.initial++;
    const t = TYPES[u.type];
    // 名のある実在の武将は、その人の兜・甲冑・陣羽織で
    // 12/08 kaito 12/04「長篠の羽柴秀吉が豊臣の旗」：本能寺（1582）より前の戦の秀吉は織田家の部将＝陣羽織の紋・指物は織田の木瓜（units_data.js の '羽柴秀吉|若'）。?b3era=0 で前
    const genKey = o.name ? o.name.replace(/^.* /, '') : '';
    // 12/28 K1749：o.vatNameOk（兵の束で描く侍）は将の専用の顔・具足を引かない（引くと一人ずつ別に描かれる）
    const gen = (genKey && !o.vatNameOk && ((this.hooks.year && this.hooks.year < 1582 && GENERALS[genKey + '|若'] && !/[?&]b3era=0/.test(globalThis.location?.search || '')) ? GENERALS[genKey + '|若'] : GENERALS[genKey])) || {};
    // 名のある武将の得物と振るい方（named_gear.js）。戦が得物を指した時はそちら
    const gear = o.name && ['busho', 'samurai', 'cavalry'].includes(u.type) ? NAMED_GEAR[o.name.replace(/^.* /, '')] : null;
    // 12/1 K742 僧兵：薙刀（'naginata'）は得物の型に無く手ぶらになっていた→長柄（spear）で持たせ、人の作りで薙刀の形に替える（humans_runtime.js）
    const naginataW = (o.weapon || gear?.weapon) === 'naginata';
    let gearWeapon = naginataW ? 'spear' : o.weapon || gear?.weapon || t.weapon;
    // 大名・名将（gen.lord）：自分から斬り合いに出ず、指図は後ろから（army_think.js の持ち場判定で使う）
    u.isLord = !!gen.lord;
    u.namedShadow = !!gen.face || u.type === 'busho';
    if (o.vatNameOk) u.vatNameOk = true;   // 12/28 K1749：名を持つ侍も兵の束で描いてよい印を、組の書き（o）から受ける
    officerSetup(u);
    // 使番は大将のいる隊の騎馬の二騎だけ。役目は保ち、姿は家の指物で示す。
    const horoCav = u.type === 'cavalry' && o.flag === undefined && (g._horoN || 0) < 2 && g.units.some((x) => x.type === 'busho');
    if (horoCav) g._horoN = (g._horoN || 0) + 1;
    cavalryRole(u, g, o, horoCav);
    // K789 23 騎射（12/07 クラウド）：馬上で戦う名の無い騎馬の六騎に一騎（一つの戦で八騎まで）は弓を持ち、馬を流しながら左へ射る（army_think.js kisha）。def.noKisha で無し・?k789b=0 で前
    if (K789B_U && u.type === 'cavalry' && !o.name && !o.weapon && !gear && !horoCav && u.horseBattle === 'mounted' && !u.isPlayer && !g.isPlayerSquad && !this.world.def.noKisha &&
        (this._kishaN = (this._kishaN || 0) + 1) % 6 === 3 && this._kishaN < 48) { gearWeapon = 'bow'; u.kisha789 = true; u.range = 45; u.cdBase = 3.4; }
    // 見た目の組み合わせ（一人ずつ変えるが、形の数が増えすぎないよう六通りに束ねる）
    const detail85 = true && !u.isPlayer && !gen.face && u.type !== 'dummy';
    // 顔のある名将は名で決める（支度で作り置いた姿と、出る時の姿をそろえる。army_reserve.js）
    let nh = 0; if (!detail85 && gen.face) for (const ch of o.name) nh = (Math.imul(nh, 31) + ch.charCodeAt(0)) >>> 0;
    // 12/14 クラウドわ（重さ・七尾 u11：表の大将〔顔の無い名の将〕は衣の色・顔を兵の番号で選んでいて、支度で温めた見本と出る時の姿の鍵が合わず、
    //   出る時に体の形を作り直していた 12〜41ms）：顔の無い名の武将は番号でなく名で選ぶ（同じ家の色の表の中から。見本と出る時がそろう）。?k1214nl=0 で前
    let lid = u.id; if (detail85 && o.name && u.type === 'busho' && !u.isPlayer && !K1214NL_OFF) { lid = 0; for (const ch of o.name) lid = (Math.imul(lid, 31) + ch.charCodeAt(0)) >>> 0; lid %= 1e6; }
    const vi = detail85 ? (Math.imul(lid ^ 193, 1597334677) >>> 0) % 6 : gen.face ? nh % 6 : u.id % 6;
    // 装備とは別の個体差。作る時だけ求め、形・材質・描く束は増やさない。
    const physique = (salt) => (Math.imul(u.id ^ salt, 1597334677) >>> 0) / 4294967296;
    // 画質「低」（携帯）：顔と着物のずれを減らし、同じ形の兵を増やす（形ごとに一つずつ描く回数が、兵の数に比べて多すぎるので）
    const lowQ = false;
    // 名のある武将の本陣・旗本・馬廻・近習の兵は足軽ではなく侍の姿（当世具足・兜・袖・指物・腰の刀。kaito 11/2 O）。見た目だけで、役目と強さは元の兵のまま
    const esc = ['ashigaru', 'bow', 'gun'].includes(u.type) && !o.name && !o.kosode && !o.sohei && !o.ashiTaisho
      && (/(本陣|旗本|馬廻|近習|小姓)/.test(g.name || '') || g.units.some((x) => x.isLord) || g.lordHere);
    const tier = u.type === 'player' ? (o.tier ?? 0) : gen.armor ? 3 : u.type === 'busho' ? 3 : (u.type === 'samurai' || u.type === 'cavalry' || esc) ? 1 : 0;
    const privateArmor = tier === 1 && !gen.armor;
    const loanArmor = tier === 0 && ['ashigaru', 'bow', 'gun'].includes(u.type);
    // 12/06 kaito（映画の手本「普通の騎馬武者はこんな感じで真っ黒」）：名の無い騎馬武者は黒漆の具足・黒の兜に、紺や黒茶の暗い威。赤備えは赤のまま。?cav1206=0 で前
    const cavBlack = CAV1206 && u.type === 'cavalry' && privateArmor && fac.flag !== 'akazonae';
    const armor = o.armor ?? gen.armor ?? (loanArmor && fac.flag !== 'akazonae' ? 0xa27b50 : u.type === 'busho' ? (fac.busho ?? 0x1c1a1a) : cavBlack ? 0x141312 : privateArmor && fac.flag !== 'akazonae' ? samuraiLacquer(fac, vi) : fac.armor);
    // 12/25 K1433：ikusa_rules 九「指物を全員」。flag: null の伊賀衆・岩村の浅野左近らにも家の指物（?try=1・?k1433flag=0 で前）
    // 12/27 根の直し②（?root1227=1）：どの兵も生まれた時に家の指物を持つ＝K1433 の三戦の名指しを全戦へ。馬印持ち・幟持ち（別の旗を持つ）・町の人・造り物は今まで通り
    const rootFlag = ROOT1227 && o.flag === null && !o.honnoCloth && !o.uma && !o.standard && !o.kosode && !g.people && !g.civ && u.type !== 'dummy';
    if (rootFlag && u.type !== 'porter') ROOT_STAT.flagForced++;
    const forceFlag = rootFlag || o.flag === null && !o.honnoCloth && !!this.world.def?.battleId && (K1433FLAG && K1433_FLAG_IDS.has(this.world.def.battleId)
      // 12/27 K483：戦ごとの一覧でなく全戦で、戦う兵（得物・笠兜あり）の flag: null にも家の指物。非戦闘の姿（得物なし・小袖・笠なし）と pole: false（南蛮マント）・noSashi（城内の守り）は除く。?k483=0 で前
      || K483 && u.type !== 'porter' && u.type !== 'dummy' && o.weapon !== 'none' && !o.kosode && o.hat !== 'none' && o.pole !== false && !o.noSashi && !o.civ && !o.noTarget);
    const look = {
      detail85, armor, helm: o.helm ?? gen.helm ?? armor,
      hatColor: o.hatColor ?? (loanArmor ? (detail85 ? [fac.hatColor ?? fac.armor, 0x121110, 0x1c1916][vi % 3] : fac.hatColor ?? fac.armor) : undefined),
      doStyle: o.doStyle ?? (loanArmor ? fac.doStyle ?? 'okegawa' : privateArmor && vi % 3 === 1 ? 'okegawa' : undefined),
      // 貸し具足の胴は明るい革色、鎧下は茶・柿渋・生成り。威は家の指定を使う
      lace: o.lace ?? gen.lace ?? (loanArmor ? fac.lace : cavBlack ? [0x1c1b1a, 0x1d2230, 0x2a221c][vi % 3] : [fac.lace, fac.lace2 || fac.lace, fac.lace3 || fac.lace][vi % 3]),
      // 兵の型は出世の六つの位と同じ姿（kaito 11/6 BW・物差し十五の1）：雑兵は鉢巻、足軽は揃いの陣笠、侍（足軽大将・組頭）は丸い兜、
      //   騎馬武者は侍大将の前立の兜、名のある武将はその人の兜。前立・脇立を一人ずつ混ぜない（指定した姿は優先）
      hat: (gen.hatFix && gen.hat) || ((esc && /^(jingasa|hachimaki)/.test(o.hat || '') ? undefined : o.hat) ?? gen.hat ?? (u.type === 'busho' ? 'kabuto_b' : privateArmor ? (u.type === 'cavalry' ? 'kabuto_m' : 'kabuto') : loanArmor ? fac.hat ?? t.hat : t.hat)),
      tenugui: tier === 0 && (detail85 ? vi % 2 === 0 : vi === 2),
      kasaDrape: this.world.def.kasaDrape !== false && (o.kasaDrape ?? fac.kasaDrape ?? true),
      hachi: o.hachi,   // 鉢巻の色（手ごとに変えて、味方の手を見分ける）
      sode: loanArmor ? false : o.sode ?? (u.type === 'samurai' || u.type === 'cavalry' || u.type === 'busho' || esc),
      kote: o.kote ?? (tier >= 1 ? 3 : undefined),
      // 陣羽織はマントに見えるので誰にも着せない（kaito 10/24「マントやめて」）。
      haori: 0,
      // 足軽もみな指物を背負う。大きさは揃えて一回り大きく（kaito 11/2 Q「敵味方の旗を大きく見やすく、数を多く」・P「味方の兵は旗指物をちゃんと背負う」）。
      //   隊旗の旗持ちは幟の大きさ（下の addGroup）。戦が ordinaryFlagStride を決めた時だけ間引く
      pole: (o.flag !== null || forceFlag) && u.type !== 'porter',
      flag: (o.flag === null && !forceFlag) || u.type === 'porter' ? null : (o.flag || gen.flag || fac.flag || (ROOT1227 ? (ROOT_STAT.flagSide++, g.team === 0 ? (this.world.def?.sides?.a?.mon || 'oda') : (this.world.def?.sides?.b?.mon || 'enemy')) : undefined)),   // 根の直し②：家の旗が無い家は側の紋
      flagScale: o.flagScale ?? (o.name || o.horse || u.type === 'cavalry' || u.type === 'busho' ? 1.3 : 1),   /* 11/19 kaito「背中の指物は小さく」：並の兵の背旗は幅一尺・丈二尺余（約 0.31×0.68m。docs/soldier_look_1119.md）。前は 1.3 倍（0.47×0.94m）で列の頭の上が布の壁になった */
      flagShape: o.flagShape ?? (loanArmor ? fac.flagShape ?? 0 : privateArmor ? vi % 3 : 0),
      standard: o.standard || null,
      // 戦の年代に合わせた具足。共有の表を参照し、近景と遠景で同じ装備を使う。
      kacchu: o.name ? this.world.def.namedKacchu?.[o.name.replace(/^.* /, '')] : null,
      weapon: gearWeapon, naginata: naginataW ? 1 : 0, style: gear?.style || '',
      swordHand: gear?.swordHand,
      // 足軽の槍は長柄（三間・5.4m。K291『雑兵足軽たちの戦い』）
      weaponExtra: o.weaponExtra ?? (gearWeapon === 'sword' ? gear?.weaponExtra : 0) ?? 0,
      // 槍の拵え：足軽は長柄（三間。織田は三間半・上杉と北条は二間半＝docs/ashigaru_kosho_1117.md）、騎馬と侍は素槍、武将は大身槍
      spear: o.spear ?? (o.weaponExtra != null ? null : gear?.spear && gearWeapon === 'spear' ? gear.spear : u.type === 'ashigaru' && !esc && !o.weapon ? (g.faction === 'oda' ? 'nagae35' : g.faction === 'uesugi' || g.faction === 'hojo' ? 'nagae25' : 'nagae') : u.type === 'busho' ? 'omi' : 'su'),
      skin: o.skin ?? gen.skin ?? SKIN_TONES[vi],
      // 顔：名のある武将はその人の顔、本人は本人の顔、兵は十二の顔から
      face: o.face ?? (gen.face ? 'g:' + eraFace(o.name.replace(/^.* /, ''), this.hooks.year) : ((lowQ ? vi : detail85 ? vi + 6 * (Math.floor(lid / 6) % 2) : u.id) * 7) % 12),
      // 11/20 全戦の見た目②（同じ顔）：遠い形は肌と顔を組にして十二通りに抑えている（形を作る数を増やさない）が、そのため近くの骨の入った兵も
      //   同じ肌の者は二つの顔しか持たず、並ぶと同じ顔が続いた。近くの顔（humans_face・humans_runtime が見る）だけ、肌と別に兵ごとに十二から選ぶ
      nearFace: o.face == null && !gen.face && !u.isPlayer ? (Math.imul(u.id ^ 0x2c1b, 2654435761) >>> 0) % 12 : undefined,
      // 鎧下・袴の色：藍・茶・鼠・黒
      //   同じ色でも人ごとに明るさと色あいを ±6% ずらす（褪せた藍・柿渋寄り・生成り寄り。形の数が増えすぎないよう三通り）
      cloth: (this.world.def.allyCloth && u.team === 0 && u.type === 'ashigaru' && !u.name ? this.world.def.allyCloth[u.id % this.world.def.allyCloth.length] : o.cloth) ?? clothVar((loanArmor ? [0x4a3a2a, 0x5e4630, 0x7a6a50, 0x3e3328, 0x6a4a30, 0x8a7c62][vi] : samCloth(u, (fac.cloth || [0x2b2622, 0x3a3024, 0x3a2e24, 0x34342e, 0x4a3a2a, 0x2b2622])[vi])), lowQ ? 0 : Math.floor((gen.face && !detail85 ? nh : lid) / 6) % 5),
      saya: u.type === 'samurai' || u.type === 'busho' || u.type === 'cavalry' || esc || o.saya,
      menpo: o.menpo ?? (gen.armor ? gen.menpo || 0 : (u.type === 'busho' && vi % 2 === 0 ? 0x6a1c14 : u.type === 'samurai' && u.id % 2 === 0 ? 0x1c1a18 : 0)),
      menpoStyle: o.menpoStyle ?? gen.menpoStyle ?? (u.type === 'busho' ? 'hanbo' : 'full'),
      // 丸い母衣は自動で足さない。史実の武将や戦が明示した母衣だけ残す。
      // 武将の既定の母衣は背のマントに見えて安っぽい（kaito 10/23 稲生 8・18・24）。戦が明示した母衣衆だけ残す。
      horo: o.horo ?? 0,
      tier, vi, mon: ((m) => (this.noOda && this.noOda[u.team === 1 ? 1 : 0] !== 'oda' && (g.faction !== 'nobukatsu' || this.noOda[u.team === 1 ? 1 : 0] === 'kari') && (m === 'oda' || m === 'eiraku') ? (fac.flag !== 'oda' ? fac.flag : this.noOda[u.team === 1 ? 1 : 0]) : m))(o.mon ?? gen.mon ?? houseMon(o.flag || gen.flag) ?? (['oda', 'eiraku'].includes(o.flag || gen.flag) ? 'oda' : undefined) ?? (g.faction === 'nobukatsu' && this.noOda ? 'oda' : fac.flag)), haoriMonCol: gen.haoriMonCol,
      trim: o.trim || 0, left: o.left || null, uma: o.uma || null, dirt: o.dirt, hero: u.type === 'player',
      // 本物の胴丸（humans.js の3Dスキャン）を着る（侍大将より上の本人など）
      real: o.real || (o.name && (u.type === 'busho' || o.horse) ? 1 : 0),
      // 本人の 9/29 の侍大将の胴丸と動き（player.js playerLook。humans_runtime・humans_armor・humans_mocap が見る）
      hero9: u.type === 'player' && o.hero9 ? 1 : 0,
      // 本人の朱漆の札の色（player.js playerLook。侍大将・部将だけ）
      shu: u.type === 'player' && o.hero9 && o.shu || 0,
      // 本人が家老の段：胴を緋の毛引威に（humans_armor.js heroMaterial0929 の H9_KEB）
      keb: u.type === 'player' && o.hero9 && o.keb || 0,
      // 本人の兜の漆と前立（見た目の品 cosmetics.js。humans_armor.js kabutoStyle が見る）
      kbCrest: u.type === 'player' && o.kbCrest || undefined, kbLac: u.type === 'player' && o.kbLac || undefined,
      // 本人の鉢の形（player.js playerLook の kbBowl。humans_armor.js kbBowlGeo）
      kbBowl: u.type === 'player' && o.kbBowl || undefined,
      ...(u.type === 'player' && o.myKb ? { myKb: o.myKb } : {}),   // K1840：大名が自分で作った兜
      officer: !!o.officer || !!(o.name && (u.type === 'busho' || o.horse)),
      // 僧兵（humans.js で白い裹頭・袈裟・薙刀を着せる）
      sohei: o.sohei || (o.kosode || (K1886P && u.type === 'porter') ? 1 : 0),
      bankCloth: !!(o.kosode && this.world.def.bankCloth),
      // 小袖姿（甲冑を着ない。寝所から出た信長・小姓・寺の僧。soheiLook の kosode の枝で衣だけにする）。bozu は剃った頭
      kosode: o.kosode || (K1886P && u.type === 'porter' && !o.sohei ? 1 : 0), honnoCloth: !!o.honnoCloth, kosodeCol: o.kosodeCol || (K1886P && u.type === 'porter' && !o.sohei ? o.cloth || 0x4a4034 : 0), kazuki: o.kazuki || 0, bozu: o.bozu || 0, obi: o.obi || 0,
      ...(o.hakCol != null ? { hakCol: o.hakCol } : {}),
      ...(u.type === 'player' && o.f95g != null ? { f95g: o.f95g } : {}),
      ...(F95HAORI && u.type === 'player' && o.f95coat && o.haori ? { haori: o.haori, f95coat: 1 } : {}),   // ?f95haori=1：本人の陣羽織の品の色を姿に残す（上の haori: 0 は兵のマントを止める決めで、品の色まで消していた）   // K1226d（?f95hero=1 の時だけ player.js が添える）   // K718（12/23）：袴の色を姿で決めた人（小田原の白装束）
    };
    // 兜は侍から上（kaito 11/5 九の6「足軽は陣笠・鉢巻でよい」）：戦の定義や家が足軽・弓・鉄砲（位 0）に兜を指しても、揃いの陣笠にする。名のある人・本人は除く
    if (tier === 0 && u.type !== 'player' && !gen.hatFix && !o.name && !o.kosode && /^kabuto/.test(look.hat || '')) look.hat = 'jingasa';
    // 兵の型は五つ（十四7・kaito 11/6）：兜の無い足軽（鉢巻）・陣笠の足軽・侍（丸い兜。組頭・足軽大将も）・騎馬武者・名のある武将。
    //   名の無い侍は丸い兜一つ、名の無い騎馬武者は一つの兜にまとめる（前立・脇立の兜を名の無い兵に被せない）
    if (tier === 0 && u.type !== 'player' && u.type !== 'porter' && !o.name && !o.kosode && !o.sohei && look.hat === 'none') look.hat = 'hachimaki';
    if (tier === 1 && u.type !== 'player' && !gen.hatFix && !o.name && !o.kosode && !o.sohei && /^kabuto/.test(look.hat || '')) look.hat = u.type === 'cavalry' || o.horse ? 'kabuto_m' : 'kabuto';
    // 11/12 kaito 天王寺 遊び5-16：騎馬の侍・騎馬武者は全員兜をしっかり被る。馬に乗る名の無い兵は位を問わず騎馬武者の兜（陣笠・鉢巻・無帽の騎馬を残さない）
    if ((u.type === 'cavalry' || o.horse) && u.type !== 'player' && !gen.hatFix && !o.name && !o.kosode && !o.sohei && !u.isCourier && !/^kabuto/.test(look.hat || '')) look.hat = 'kabuto_m';
    // 主人公の足軽・組頭の間は御貸具足（player.js の playerLook が漆の色を渡す。見た目だけ）
    if (u.type === 'player' && o.lacquer != null) look.lacquer = o.lacquer;
    const redRider = takedaRider(u, g, o) && !this.world.def.noHorse;
    if (redRider) u.horseBattle = 'mounted';
    if (redRider) takedaRiderLook(look, o.flag || (g.name.includes('真田') ? 'sanada' : g.faction));
    if ((o.name === '織田信長' || (u.type === 'player' && this.hooks.nobunaga)) && this.hooks.nanban && !o.kosode) Object.assign(look, nanbanLook(look));
    // 戦が指定した旗色だけ替える。具足・所属・兵の強さは元の家のまま。
    const fieldLook = this.world.def;
    // 11/3 kaito「前はすごく良かった」10月初めの足軽（docs/kaito_refs_1103 の old_good_13〜16）：全員が同じ姿。下の作り分けと簡素な貸し具足（look.lacquer）を使わない
    const oldGood = loanArmor && u.type !== 'player' && !u.name && !o.kosode && !o.sohei && !redRider;
    // 足軽・組頭の位の本人も同じ姿（kaito 11/3 夕 AV 2「赤タイツのよう。足軽の位は old_good・ref08 の足軽で」）。鎧下は ref08 の茶の裁着袴、腰の刀は持ち物のまま
    const heroGood = u.type === 'player' && (o.tier ?? 0) === 0 && o.lacquer != null && !o.kosode && !o.sohei && !o.ashiTaisho && !o.real && !o.hero9;
    // 貸し具足の家の色は保ち、六組の使い込みと仕立ての差を近景・遠景で共用する。
    // 見た目だけを替え、防御力・背丈・当たりの大きさは変えない。
    if (fieldLook.variedInfantry && loanArmor && !u.name && !lowQ && !oldGood) {
      if (o.armor == null || fieldLook.variedLoanArmor) look.armor = new THREE.Color(look.armor).lerp(new THREE.Color(0x726554), [0.04, 0.12, 0.08, 0.18, 0.06, 0.14][vi]).getHex();
      if (fieldLook.variedLoanArmor && o.dirt == null) look.dirt = [0.46, 0.64, 0.53, 0.72, 0.59, 0.68][vi];
      // 同じ貸し胴でも補修した威糸は褪せ方が違う。既存の六組だけで色を共用する。
      //   11/3（ref8「一つの家の足軽は全員同じ姿」）：縅の褪せの散らしと、下の笠・鉢巻の混ぜはやめる（使い込みの汚れだけ残す）
      if (o.hatColor == null) look.hatColor = new THREE.Color(look.hatColor ?? armor).lerp(new THREE.Color(0x84745b), [0.12, 0.04, 0.2, 0.08, 0.16, 0.06][vi]).getHex();
      // 六組のうち二組だけ細身の陣笠へ。既存の形を共用し、指定された兜や笠は守る。
      if (o.hat == null && !gen.hatFix && look.hat === 'jingasa' && (vi === 1 || vi === 4)) look.hat = 'jingasa_n';
      if (o.doStyle == null && vi === 2) look.doStyle = 'sugake';
      if (o.kote == null) look.kote = [3, 1, 3, 0, 3, 1][vi];
    }
    // 戦の年代に合わせた具足は、近い骨の人と遠い形で同じ指定を使う。
    const kacchu = o.name && fieldLook.namedKacchu?.[o.name.replace(/^.* /, '')];
    if (kacchu && !look.kosode && !look.sohei && !look.nanban) Object.assign(look, kacchu, { kacchu });
    // 伝来品の年より前の戦では、その品の立物・胴を着せない（kacchu_era.js）
    const era = !kacchu && gen.face && eraKacchu(o.name.replace(/^.* /, ''), this.hooks.year);
    if (era && !look.kosode && !look.sohei && !look.nanban) Object.assign(look, era, { kacchu: era });
    // 豊臣・徳川の戦では、甲冑の表の織田の紋も、その人の側の家へ（11/3 AV5）
    //   本物の織田家の側（noOda がその側を 'oda'：岐阜城・河田の秀信方）は木瓜の紋のまま（前は旗の家 nobukatsu の旗＝柴田の雁金を紋にしていた。K365）
    //   12/30 K1687：賤ヶ岳の柴田方は家の名札に nobukatsu を借りている（側の紋は雁金 kari）。旗の無い二人だけ織田の木瓜のままだった → 側の紋が kari の戦では紋も雁金へ（長久手の織田信雄は前のまま）
    if (this.noOda && this.noOda[u.team === 1 ? 1 : 0] !== 'oda' && (u.group?.faction !== 'nobukatsu' || this.noOda[u.team === 1 ? 1 : 0] === 'kari') && (look.mon === 'oda' || look.mon === 'eiraku')) look.mon = fac.flag !== 'oda' ? fac.flag : this.noOda[u.team === 1 ? 1 : 0];
    // 11/17 K352 kaito「豊臣方なのに永楽銭（織田）の旗が常にある」：名のある将の指物（仙石秀久の永楽銭など sashi:eiraku:…）も、豊臣・徳川の戦ではその側の家の旗へ
    //   本物の織田家の側（noOda がその側を 'oda' のまま：岐阜城・河田の織田秀信方）は、信長の永楽銭でなく白地の木瓜（nobukatsu の絵）に（K365 11/18：五七桐の旗に木瓜の紋で混じっていた）
    if (this.noOda && typeof look.flag === 'string' && /^(oda|eiraku)$|^sashi:(oda|eiraku):/.test(look.flag)) { const side = this.noOda[u.team === 1 ? 1 : 0]; look.flag = side === 'oda' || u.group?.faction === 'nobukatsu' ? 'nobukatsu' : side === 'tokugawa' ? 'tokugawa' : 'toyotomi'; }   // その側が徳川なら葵、ほかは豊臣の桐
    //   名のある将の甲冑の表（kacchu_required の指物・紋）は形を作る時に上から重なるので、その側の家を持たせて units_look.js でも同じに替える（K365：仙石秀久の永楽銭が残っていた）
    if (this.noOda) look.noOdaSide = u.group?.faction === 'nobukatsu' ? 'oda' : this.noOda[u.team === 1 ? 1 : 0];   // 信雄の隊は織田の家として木瓜（K365 11/19）
    look.longHoro = fieldLook.longHoro === 'round' ? 'round' : !!fieldLook.longHoro;
    // 味方には印・輪・縁取りを付けない（kaito 10/28 夜）。肩の合印も付けない。
    look.shoulderMark = 0;
    look.flagBoost = u.team === 0 ? fieldLook.allyFlagBoost || 0 : 0;
    // 敵味方を具足の色で塗り分けない（赤と青に塗るとイラストに見える。kaito 10/28）。見分けは背の旗・旗の赤い縁・頭上の印だけ。
    // 本人だけ笠と兜を金にし、背の金の小旗とそろえて乱戦でも一目で分かるようにする。
    //   笠は金箔押の古金（鈍い照りと擦れ。真っ黄色の塗りにしない）
    if (fieldLook.battleKey === 'inou' && u.type === 'player' && !look.kosode) { look.helm = 0xd9a63a; look.hatColor = 0xa07c34; look.kasaGold = 1; }
    // 足軽（貸し具足）は簡素に：陣笠と胴は同じ漆の一色（軍ごとに黒・茶・朱）、籠手と袖は無し、鎧下は生成り・茶の布（kaito 10/30）
    if (loanArmor && !oldGood && !u.name && !look.kosode && !look.sohei && !(u.type === 'player' && fieldLook.battleKey === 'inou')) {
      const lqFlag = fieldLook.armyFlagKinds?.[look.flag] || look.flag;
      const lq = ashigaruLacquerVar(fac, lqFlag);
      // 陣笠は胴と同じ漆に揃える（11/3 kaito の手本 ref8「同じ黒い陣笠」。隊の中で笠の色をばらつかせない）
      const lqHat = lq;
      look.lacquer = lq; look.armor = lq; look.hatColor = lqHat; look.kote = 0; look.sode = false; look.saya = false; look.doStyle = undefined;
      // 11/1 kaito の手本（docs/ashigaru_ref_1101）：腰に打刀と脇差、笠の下に白い手拭い。小さな袖と袖印は胴の形（units_model.js の loan）が持つ
      look.saya = true; look.tenugui = true;
      // 家ごとの布の色の芯（lacquer_kind.js の houseCore：柿渋・生成り・弁柄・茶・丁子茶・褪せた赤）を六人に二人。残りは褪せた生成り・茶（明るすぎる色は人形の手足に見える）
      const core = houseCore(fieldLook.armyFlagKinds?.[look.flag] || look.flag || fac.flag);
      // [頭, 胴（1 桶側の胴・0 鎧下だけ）, 草摺（1 有り・0 無し）, 鎧下の布]
      //   11/3 kaito の手本 ref8_uniform「一つの家の足軽は全員同じ姿：同じ黒い陣笠・同じ桶側胴と縅・同じ草摺と白い腰帯・同じ脛当。茶色・赤茶の混ざり物はなくす」：
      //   六組とも陣笠・桶側胴・草摺・家の芯の布（墨・鼠・焦げ茶の幅。lacquer_kind.js CLOTH_CORE）に揃える。家ごとの違いは旗と布の芯で出す
      const KIT = ['jingasa', 1, 1, core];
      look.cloth = KIT[3];
      // 胴と草摺の有無（戦が胴の形を指した兵・赤備えは揃いの胴のまま）
      if (o.doStyle == null && lacKind(fieldLook.armyFlagKinds?.[look.flag] || look.flag || fac.flag) !== 3) {
        if (!KIT[1]) look.doStyle = 'none';
        else if (!KIT[2]) look.kusazuriCount = 0;
      }
      const forced = o.hat != null, hat0 = look.hat || '';
      if (!fieldLook.variedHeadgear && !gen.hatFix && !gen.hat && (/^jingasa/.test(hat0) || (forced && hat0 === 'hachimaki'))) {
        // 11/3：隊の中で頭を混ぜない（ref8）。戦が指した頭はそのまま、指していなければ揃いの陣笠
        const h = forced ? hat0 : KIT[0];
        look.hat = h;
        if (look.hat === 'hachimaki' && hat0 !== 'hachimaki') { look.tenugui = false; if (look.hachi == null) look.hachi = houseHash(String(look.flag || fac.flag)) % 2 ? 0xbfb59c : core; }
        // 自前の兜：丸い鉢（vi 4）は錆地の鉄、頭形（vi 5）は胴の漆を沈めた色
        if (look.hat === 'kabuto' && o.helm == null) look.helm = vi === 4 ? 0x4a3e30 : new THREE.Color(lq).multiplyScalar(0.8).getHex();   // 11/17 K359：戦が兜の色を指した時（真田の赤）はそのまま
      }
    }
    // 本人の足軽（kaito 11/2 Q「自分が操作している侍の見た目に違和感」）：六組の明るい生成りの鎧下と白い手拭いで、後ろから見ると
    //   白い頭と白い手足（白いタイツのよう）に見えた。手本 docs/ashigaru_ref_1101 の「茶の裁着袴」どおり本人の茶の鎧下に戻し、手拭いと笠の下の白い垂れ布は外して首を見せる
    if (u.type === 'player' && !look.kosode && !look.sohei && (o.tier ?? 0) === 0) { if (o.cloth) look.cloth = o.cloth; look.tenugui = false; look.kasaDrape = false; }
    look.flag = fieldLook.armyFlagKinds?.[look.flag] || look.flag;
    look.standard = fieldLook.armyFlagKinds?.[look.standard] || look.standard;
    // 全戦の武将は、背に垂れる母衣を外して袖なしの陣羽織を着る。
    if ((u.type === 'busho' || gen.armor) && !look.kosode && !look.sohei && !fieldLook.noHaori) {
      look.haori = look.haori || look.horo || gen.haori || fac.haori || 0x34342e;
      look.horo = 0; look.longHoro = false;
    }
    if (fieldLook.noHaori) { look.haori = 0; look.horo = 0; look.longHoro = false; look.noHaori = true; }   // noHaori：名のある武将の陣羽織の足し（k705_bushou.js K739N）も止める
    if (u.team === 0) allyNoBlue(look);
    if (F95HAORI && look.f95coat) look.haori = o.haori;   // ?f95haori=1：本人が選んだ陣羽織の品の色は「味方は青くしない」の塗り替えから外す（紺羅紗が茶に替わっていた）。本人の見分けは背の金の旗
    // 10月初めの足軽（old_good）：黒い広い陣笠・黒紺の桶側胴・紺の格子の草摺・黒い筒臑当・黒紺の鎧下。手拭いと垂れ布と刀は無し。
    //   色は 10/7 の版（2fde947c1 の units_data.js 織田の armor・lace・cloth）。赤備えの家だけ胴と笠を家の朱のまま
    //   赤備えは史実の家（RED_HOUSE：武田・井伊・真田）だけ朱のまま（AV 1「家の色は史実の物だけ」）
    if (oldGood || heroGood) {
      const red = oldGood && !o.noRed && RED_HOUSE.has(String(look.flag || fac.flag || ''));   // o.noRed：赤備えより前の年の家（1590 の真田など。11/8 critic60 八王子）
      const keep = heroGood ? { cloth: look.cloth, saya: look.saya, hatColor: look.kasaGold ? look.hatColor : 0x1c1916 } : null;
      Object.assign(look, { oldGood: 1, armor: red ? fac.armor : 0x2a2e36, hatColor: red ? fac.armor : 0x1c1916, lace: red ? fac.lace : 0x3e5070,
        cloth: [0x1f1e1f, 0x2a3040, 0x1f2533, 0x2e3438, 0x1f1e1f, 0x2a3040][vi], doStyle: 'okegawa', hat: o.hat && !/^(jingasa|kabuto)/.test(o.hat) ? o.hat : 'jingasa', sode: false, kote: undefined,
        tenugui: false, kasaDrape: false, saya: false, lacquer: undefined, kusazuriCount: undefined }, keep || {});
      // K348（11/16 クラウドせ）：赤備えの朱の胴に、黒紺の家地の籠手と鎧下が青灰の袖に見え「鎧の上にシャツ」になっていた（docs/armor_study.md 武田の侍・足軽）。
      //   赤備えの家だけ、籠手の家地と鎧下を青の無い墨・焦げ茶にし、両手とも篠籠手を着ける（六組の一つは素肌の前腕だった）。籠手の鉄の篠・鎖は元のまま
      if (red && !heroGood) { look.cloth = [0x1f1c1a, 0x2a2420, 0x24201c, 0x2e2622, 0x1f1c1a, 0x2a2420][vi]; look.kote = 3; }
      if (heroGood) look.hat = K1834 && o.f95g === 0 && o.hat === 'hachimaki' ? 'hachimaki' : 'jingasa';   // K1836：雑兵の段の本人は笠なしの鉢巻（player.js playerLook）
      // 11/19 kaito「兵は全戦共通の部品。見た目を一気に」：揃いの御貸具足でも、塗りの古さ・貸し出しの年で黒の深さが一人ずつ違う（docs/soldier_look_1119.md）。
      //   姿（黒い広い陣笠・黒紺の桶側胴・筒臑当）は 11/3 の old_good のまま。六組（vi）の中で笠と胴の黒の色みと明るさだけを少しずらす（形の数は六組のまま増えない）。
      //   笠：黒漆・溜塗がかった黒・錆地の鉄・照りの落ちた黒。胴：黒紺・墨・鉄の地。鎧下の明るさは下（11/20）で決める
      if (oldGood && !red) {
        look.hatColor = [0x1c1916, 0x2b1f18, 0x26241f, 0x1c1916, 0x181716, 0x2a221b][vi];
        // 11/20 長：陣笠の形を四種（units_model.js hatParts の kasaShape）。六組のうち三組は今の円錐のまま、一文字・とがり・浅い椀を一組ずつ
        if (o.hat == null || o.hat === 'jingasa') look.kasaShape = [0, 1, 0, 2, 3, 0][vi];
        // 11/20 長「縅の糸の色の筋」：胴の素懸の糸（look.odoshi）。家ごとに一色（旗の名から）、兵ごとに明るさを少し違える。
        //   味方は青を使わない（kaito 10/31）：萌黄・紅・茶・白・紫。敵は紺・浅葱も。草摺の裾板に紅の菱縫・二筋の素懸（units_model.js の既にある作り）
        const oh = houseHash(String(look.flag || fac.flag || ''));
        // 12/04 kaito 1.11①「家ごとに足軽の具足の色が違う（緑・橙など）＝おかしい」：縅は全家で一つの焦げ茶（ONE_LACE。明るさの差だけ人ごと）。?ashione=0 で前
        if (ASHI_ONE) look.odoshi = new THREE.Color(ONE_LACE).multiplyScalar([1, 0.9, 1.06, 0.95, 1.03, 0.88][vi]).getHex(); else
        look.odoshi = new THREE.Color((u.team === 0 ? [0x86963e, 0xb23a2a, 0xa67238, 0xc8be9e, 0x86507a] : [0x3a5c98, 0x62a2aa, 0xb23a2a, 0x86963e, 0xc8be9e])[oh % 5]).multiplyScalar([0.86, 0.78, 0.92, 0.82, 0.9, 0.75][vi]).getHex();
        look.kusazuriHishinui = 0x8e3024; look.kusazuriSugake = 1;
        look.armor = [0x2a2e36, 0x2d2c2c, 0x2a2e36, 0x33312d, 0x262a31, 0x2f2c29][vi];
      }
      if (!look.kasaGold) look.helm = look.armor;
      // 11/8 critic60 有岡（四3）：10月初めの足軽の紺の衣・紺の威が、上の「味方は青くしない」（allyNoBlue）の後に入り、敵味方が同じ青灰に並んだ。
      //   味方は戦の土色の衣（def.allyCloth）を戻し、青を抜き直す（敵は紺のまま。見分けは衣の色と旗）
      if (oldGood && u.team === 0 && !u.isPlayer) {
        const ac = this.world.def.allyCloth;
        if (ac && u.type === 'ashigaru' && !u.name) look.cloth = ac[u.id % ac.length];
        allyNoBlue(look, false);
      }
      // 11/18 クラウド 伊賀：敵の衣の色を戦の定義の物のまま保つ（def.enemyOwnLook）。10月初めの足軽の紺に上書きされ、味方と同じ暗い影に並んでいた
      if (oldGood && u.team !== 0 && this.world.def.enemyOwnLook) { if (o.cloth != null) look.cloth = o.cloth; }
      // 11/20 長「昼の戦で兵が黒一色の影に見える」（設楽原の昼の寄り：笠・胴・鎧下・袴・脛当が全部同じ黒で、人の形が読めなかった）：
      //   鎧下と袴は褪せた麻・木綿の明るさへ（いちばん明るい色の成分を 0x4c〜0x60 まで。色みは戦・家の決めた物のまま、六組で少し違える）。黒漆の胴・笠との間に明暗の差が出る
      if (oldGood && !red) {
        const h = look.cloth | 0, R = (h >> 16) & 255, G = (h >> 8) & 255, B = h & 255, k = Math.min(3, [0x5a, 0x50, 0x60, 0x54, 0x5c, 0x4c][vi] / Math.max(R, G, B, 1));   // 0x62〜0x7a では夜明け前の姉川で中ほどの兵の手足が白っぽい灰に浮いた（白い人形に見せない）
        // 味方は青く見せない（kaito 10/31）：明るくした墨・鼠は空の色をもらって青灰に見えるので、味方だけ生成り・柿渋の側へ少し寄せる（緑 0.95・青 0.84）
        const w = u.team === 0 ? [1, 0.95, 0.84] : [1, 1, 1];
        if (k > 1) look.cloth = (Math.min(255, Math.round(R * k * w[0])) << 16) | (Math.min(255, Math.round(G * k * w[1])) << 8) | Math.min(255, Math.round(B * k * w[2]));
      }
    }
    // 名の無い侍（旗本・馬廻・近習を含む）の具足は自前の物なので、人ごとに威と漆が違う（現存の当世具足の紅・萌黄・白・茶・紫・黒糸威、黒漆・錆地・溜塗）。
    //   戦の定義は隊の全員に家の一色（例 桶狭間 胴 0x24221f・威 0x5a4630）を渡すので、侍が胴も威も同じ焦げ茶の一色に並んでいた（11/3）。
    //   家の色は六人に一人残す。赤備え（武田・井伊・真田）は朱のまま。青（紺・浅葱）は使わない
    // 10月初めの侍（kaito 11/3 old_good_14・15「侍も1か月前の姿に」）：徒歩侍・旗本・馬廻・騎馬武者・名だけの侍大将は 10/7 の版（2fde947c1）の作り。
    //   胴は家の漆と黒・焦げ茶の六組、威は家の三色、三人に一人は桶側胴。当世具足の共通の作り（genericKacchu）は使わない。
    //   兜は 10/7 の六組のうち作り物の前立（鍬形・月・日輪。11/2 で外した）だけ無地の兜に。赤備え・足軽大将・顔のある武将はそのまま
    // 11/9 kaito（天王寺の声 12「侍の甲冑が室町時代っぽい」）：10/7 の侍（大袖と胴丸寄りの胴・丸い兜）は戦の定義が def.oldSam を立てた時だけ。
    //   ほかは下の genericKacchu（真田幸村と同じ作りの当世具足：頭形・桃形の鉢、桶側胴・仏胴、当世袖。手本 docs/tosei_gusoku_1109.md）
    const oldSam = !!this.world.def.oldSam && privateArmor && !gen.face && !o.ashiTaisho && !look.kosode && !look.sohei && !look.takedaRed && !look.nanban && !redRider && /^kabuto/.test(look.hat || '');
    if (oldSam) {
      const F = OLD_SAM_FAC[fac.flag] || OLD_SAM_FAC[g.faction] || OLD_SAM_FAC.oda;
      const oa = o.rt ? null : o.armor, ol = o.rt ? null : o.lace;
      const arm = oa ?? (fac.flag !== 'akazonae' ? [F[0], 0x1c1a1a, 0x33291f, 0x24221f, 0x2a1c18, 0x151312][vi] : fac.armor);
      Object.assign(look, { oldSam: 1, armor: arm, helm: (o.rt ? null : o.helm) ?? arm, lace: ol ?? F[1 + vi % 3], doStyle: o.doStyle ?? (vi % 3 === 1 ? 'okegawa' : undefined),
        hat: /^kabuto_[mfw]$/.test(look.hat) ? 'kabuto' : look.hat, sode: o.sode ?? true, saya: true });
    }
    if (privateArmor && !oldSam && !o.name && !look.kosode && !look.sohei && !look.takedaRed && !RED_HOUSE.has(String(look.flag || fac.flag)) && /^kabuto/.test(look.hat || '')) {
      const hh = houseHash(String(fac.flag || ''));
      if (vi) look.lace = SAM_ODO[(vi + hh) % SAM_ODO.length];
      const lq = SAM_LAC[(vi + (hh >>> 3)) % SAM_LAC.length];
      if (lq != null) { look.armor = lq; look.helm = lq; }
    }
    // 名の無い侍・侍大将は名将と同じ当世具足（丸い兜・絵の胴・板の前立にしない。kaito 11/1 E）
    if (!look.oldSam) genericKacchu(look);
    // 足軽大将（bhelp.js が足軽の組の頭の侍に o.ashiTaisho を付ける）：手本 docs/ashigaru_ref_1101 の ref5・6 の姿
    //   黒漆の頭形兜（立物なし）に太い麻の縄の顎紐、横矧の桶側胴の胸板だけ金、紺の縅の袖と草摺、腰に刀。背の指物は家の旗のまま（敵味方の見分け）
    if (o.ashiTaisho && look.kacchu?.generic) {
      const at = { bowl: 'zunari', crest: 'none', doStyle: 'okegawa', armor: 0x1c1a18, helm: 0x161412, lace: 0x22305a, odo: 0x22305a, menpo: 0, haori: 0, lac: 'kuro', fuki: 'kuro', helmetCord: 1, helmetRope: 0xb09a72, munaitaGold: 1 };
      Object.assign(look.kacchu, at); Object.assign(look, at, { sode: true, saya: true });
      // 手本（docs/ashigaru_ref_1101）の足軽大将の指物：紺地に白の線（味方だけ。敵は家の旗のまま＝敵味方の見分けを崩さない）
      if (u.team === 0 && look.flag && !look.standard && !look.horo) look.flag = 'sashi:白線:#22305a:#ece6d6';
    }
    // 本人が足軽大将の段（player.js playerLook の ashiTaisho）：兵の足軽大将と同じ当世具足の作り。縅は黒に近い褐色（具足を青く塗らない）。背は本人の金の旗のまま
    if (u.type === 'player' && o.ashiTaisho && !look.real && !look.kosode && !look.nanban && !look.sohei) {
      const at = { bowl: 'zunari', crest: 'none', doStyle: 'okegawa', armor: 0x1c1a18, helm: 0x161412, lace: 0x2a2724, odo: 0x2a2724, menpo: 0, menpoStyle: 'hanbo', haori: 0, mon: look.mon,
        hat: 'kabuto', hatFix: 1, lac: 'kuro', fuki: 'kuro', helmetCord: 1, helmetRope: 0xb09a72, munaitaGold: 2, ref: '', generic: 1 };
      Object.assign(look, at, { kacchu: at, sode: true, saya: true });
    }
    // 甲冑の色と型をそろえる（kaito 11/3 夕 AV 1。armor_uniform.js）：侍・侍大将・名のある武将は黒漆が基、赤備えの家だけ朱。位は前立で
    if (!look.kacchu && typeof look.face === 'string' && look.face.startsWith('g:') && KACCHU[look.face.slice(2)] && !look.kosode && !look.sohei && !look.nanban) look.kacchu = KACCHU[look.face.slice(2)];
    uniformArmor(look, { flag: o.noRed ? null : [look.flag, fac.flag, g.faction].find((f) => RED_HOUSE.has(String(f || ''))), named: !!o.name, busho: u.type === 'busho' });
    // H3 家の装い（house_gear.js）：伊達の金の尖り笠と弦月の前立。旗の鍵で決める
    houseGear(look, { flag: fac.flag, named: !!o.name, type: u.type, busho: u.type === 'busho', ashiTaisho: !!o.ashiTaisho, team: u.team });
    // 全戦共通：背の受筒から一本だけ立てる。母衣衆と幟持ちは背の旗を重ねない。
    look.straightFlag = true;
    if (look.standard || look.horo) { look.flag = null; look.pole = false; }
    // 指定した戦だけ、無名の長柄足軽の指物を間引く。組・旗持ち・名のある者は残す。
    // K483（kaito 11/20「旗（指物）を背負っていない武将と兵がいる。その家の指物を全員に」）：戦ごとの ordinaryFlagStride（無名の足軽の指物を三〜四人に一本）は使わない。全員が背負う
    const flagStride = 1;
    if (flagStride > 1 && u.type === 'ashigaru' && u.team !== 0 && !u.name && !g.isPlayerSquad &&
        !look.standard && !look.uma && look.flagScale < 1.8 && u.id % flagStride !== 0) {
      look.flag = null; look.pole = false;
    }
    // 戦の途中に湧く兵（援軍・新手）：一コマで軽い形づくりが重なったら（一人 10〜20ms）、残りの兵の遠くの軽い形は
    //   もう作ってある顔と衣の濃さの姿で作る（具足・兜・旗・得物・家の色は同じ。近くで骨の入った人になる時は本当の姿＝u.look のまま）
    if (this._bmT !== this.time) { this._bmT = this.time; this._bmMs = 0; }
    let built = look;
    const allyCl = this.world.def.allyCloth && u.team === 0 && u.type === 'ashigaru' && !u.name;
    //   10/28：一人目でも 20〜35ms（4倍遅く）かかり、姉川の援軍六十人で重いコマの 95% を押し上げていた。戦の途中は一人目から使い回す
    // 11/21 K564（川中島の始め：束 121 のうち 92 が兵一人二人＝兵ごとに遠くの軽い形が別）：支度の時（戦の始め）の兵も同じく、作ってある衣の濃さ・顔の軽い形を使い回す
    //   （近くの骨入りの姿は u.look の本当の姿のまま＝近くの見た目は同じ）。?oldshare で前
    if ((this.time > 0 || !OLD_SHARE) && (this._bmMs > 6 || !window.__apx?.oldspawn) && !u.isPlayer && !look.hero && !gen.face && o.face == null && u.type !== 'busho' && !modelBuilt(look)) {
      const base = (loanArmor ? [0x4a3a2a, 0x5e4630, 0x7a6a50, 0x3e3328, 0x6a4a30, 0x8a7c62][vi] : samCloth(u, (fac.cloth || [0x2b2622, 0x3a3024, 0x3a2e24, 0x34342e, 0x4a3a2a, 0x2b2622])[vi]));
      const shades = o.cloth != null || allyCl ? [look.cloth] : [0, 1, 2, 3, 4].map((k) => clothVar(base, k));
      find: for (const cloth of shades) for (let f = 0; f < 12; f++) { const alt = { ...look, cloth, face: (look.face + f) % 12 }; if (modelBuilt(alt)) { built = alt; break find; } }
    }
    const _bm0 = performance.now();
    // 後から出る名のある武将は、支度で作り置いた軽い形を使う（army_reserve.js）
    // F21（12/11・量りだけ）：軽い形づくりの間に乱数を引くか・兵の番号や名簿が動くかを数える（道具が window.__f21bm を置いた時だけ。_f21_sweep.mjs の PRE）
    const _f21 = typeof window !== 'undefined' && window.__f21bm, _f21r = _f21 ? _f21.rnd() : 0, _f21n = _f21 ? this.units.length : 0, _f21i = _f21 ? u.id : 0;
    // F21（12/11・?f21uuid=1・既定は切）：軽い形づくりの間だけ Math.random を別の乱数へ差し替える（three の札 uuid が形一つに四回引く分を、戦の乱数から外す）。
    //   既定の乱数の並びは変えない（旗の無い時は何もしない）。形づくりを先送りする直し（?f21split）の土台
    //   二段目 ?f21split=1（既定は切・?f21uuid=1 と一緒の時だけ）：戦の途中の湧きは、胴・頭・脚・腕の形づくりを次のコマへ回す（units_flags.js f21Pend・コマの頭の f21Drain）
    if (F21UUID) { const pd = F21SPLIT && this.time > 0 && !u.isPlayer && !this.reserving; const r0 = Math.random; Math.random = f21Rnd; try { if (!reservedModel(this, u, built, buildModel)) buildModel(u, built, pd); } finally { Math.random = r0; } if (u._f21p) { (this._f21q || (this._f21q = [])).push(u._f21p); u._f21p = null; } }
    else if (!reservedModel(this, u, built, buildModel)) buildModel(u, built);
    if (_f21) { _f21.n++; const dr = _f21.rnd() - _f21r; if (dr) { _f21.rndN++; _f21.rndSum += dr; if (_f21.ex.length < 8) _f21.ex.push([u.type, u.name || '', dr, built.hat, built.weapon]); } if (this.units.length !== _f21n || u.id !== _f21i) _f21.book++; }
    if (built !== look) u.look = finalLook(look);
    this._bmMs += performance.now() - _bm0;
    if (u.flag && fieldLook.unitFlagMaterial) u.flag.material = fieldLook.unitFlagMaterial(u.flag.material);
    // 11/15 K292 クラウドす：幟の帯・大きな指物（flagScale）は units_look.js で決めた大きさを残す（ここで 0.85 に戻すと、どの戦も引きで竿だけになっていた）
    if (look.straightFlag && u.flag && !look.hero && !((look.flagScale || 1) > 1.05) && !f96On()) {
      u.flag.scale.set(0.85, 0.95, 1);
      u.flag.position.set(0, 2.36, -0.22);
    }
    f96Sashi(u, look);   // 12/27 F96（K1226c・?f96hata=1・既定は切）：背の指物・幟の布を身分ごとの一つの表の大きさへ（f96_hata.js）
    u.mesh._armyUnit = u;
    if (!u.isPlayer) {
      u.mesh.updateMatrixWorld = visibleUnitMatrixWorld;
    }
    if (!look.hero && !gen.face && u.type !== 'dummy') {
      // 首の付け根は保ち、同じ顔の部品の幅・奥行き・長さだけを変える。
      const fy = 0.97 + physique(173) * 0.06;
      u.head.scale.set(0.94 + physique(719) * 0.12, fy, 0.96 + physique(1093) * 0.08);
      u.head.position.y = 1.43 * (1 - fy);
    }
    // 船上など乗馬禁止の戦では、増援も武将も馬を作る前に徒立ちにする。
    // 11/16 K338（K293・K315「名のある武将は全員馬に乗せる」）：def.namedHorse の戦は、徒歩の戦でも名のある武将だけは馬に乗せる
    // K639 ⑨：o.forceHorse は乗馬禁止の戦でも馬に乗せる（本能寺の明智の騎馬武者。本人は乗れないまま）
    if (fieldLook.noHorse && !o.forceHorse && !(fieldLook.namedHorse && u.type === 'busho' && o.name && o.horse !== false)) o = { ...o, horse: false };
    if (MK1227T20 && !u.isPlayer) { const T = this._mk20 || (this._mk20 = [[0, 0], [0, 0]]), t = T[u.team === 0 ? 0 : 1]; t[0]++;
      if (u.type === 'cavalry' && o.horse === undefined && !o.name && !g.isPlayerSquad) { if (t[1] + 1 > Math.max(4, t[0] * 0.1)) { o = { ...o, horse: false }; u._kibaOff = 1; } else t[1]++; } }
    if (u.type === 'cavalry' && o.horse === undefined) o = { ...o, horse: true };
    if (u.type === 'cavalry' && (g.interiorHold || (this._rideChk && this.walledIn(u.pos)))) o = { ...o, horse: false };
    // 名のある武将（武将・GENERALS の人）は馬に乗る（kaito 2026-09-29）。o.horse: false で徒。塀に囲まれた曲輪の中（籠城）は徒（rideCheck）
    // 侍大将は最初から馬に乗っている（kaito 11/1 C）：名に「大将」とある侍も武将と同じに馬に乗せる。
    if (o.horse === undefined && (u.type === 'busho' || gen.face || u.type === 'samurai' && o.name && (o.name.includes('大将') || !/[組衆隊兵侍備者足軽頭]|守り|番/.test(o.name))) && !g.isPlayerSquad && !(this._rideChk && this.walledIn(u.pos))) { o = { ...o, horse: true }; u.autoHorse = true; }
    // 名のある武将の馬は、家の色の馬具（鞍の縁は金、厚総は大きく）
    const hst = (sd = horseSeed(this, u)) => { const s = horseStyleFor(sd, gen.face ? 2 : u.type === 'busho' ? 1 : 0, g.faction); if (gen.tack) { s.tack = gen.tack; s.tassels = gen.tack === 0x2a2420 || gen.tack === 0x1a1816 ? (gen.lace ?? s.tassels) : new THREE.Color(gen.tack).multiplyScalar(1.3).getHex(); s.cushion = gen.haori ?? s.cushion; } const C = gen.coat && coatOf(gen.coat); if (C) { s.coat = C.coat; s.mane = C.mane; s.points = C.points; } if (K705_FUSA && (gen.face || u.type === 'busho')) s.tassels = fusaVisible(s.tassels); if (K753U && u.type === 'busho' && !gen.face && !o.name && !gen.tack && !gen.coat) { s.coat = 0x8e7c6a; s.mane = 0x14100c; s.points = 1; s.tassels = 0xd2701e; s.big = 1; } return s; };   // K753（kaito 12/05 の手本の写真）：名の無い武将の馬は灰茶の粕毛・黒い鬣に、橙の大きな房。?k753=0 で前
    if (o.horse) {
      const baseStyle = o.horseStyle || hst();
      const style = redRider ? takedaHorseStyle(baseStyle) : baseStyle;
      const fstyle = fieldLook.horseCoat ? fieldLook.horseCoat(style, horseSeed(this, u)) : style;
      // 12/12 F21：馬づくりも f21uuid の別の乱数で（形の札 uuid・馬の歩みの位相が戦の乱数を引くと、形が先にあるか無いかで戦の流れがずれた）。
      //   司令塔の決め：敵の湧きの幅を各3本で示すまで既定は切（?f21horse=1 で入）
      const mkHorse = () => { if (!F21UUID || !F21HORSE || Math.random === f21Rnd || (typeof window !== 'undefined' && window.__apx?.f21horse0)) return buildHorse(fstyle); const r0 = Math.random; Math.random = f21Rnd; try { return buildHorse(fstyle); } finally { Math.random = r0; } };
      // 12/25 F41（?f41d07=1・既定は切）：作り置きの時、出る時の番号で替わる拵え（三方ヶ原の horseCoat は番号の偶奇で毛色が替わる）を、出る時と同じ式で番号を変えて求め、
      //   拵えの違う馬も一頭ずつ取り置く（d07 の山県昌景：偶数の番号で出ると取り置きが外れ、出る一歩で馬を組んでいた 11.7ms）。渡すのは拵えが全く同じ時だけ＝出る馬は前と同じ
      const alts = F41D07 && this.reserving === 'likely' ? () => { const out = []; for (let sd = 1; sd <= 24; sd++) { const b0 = o.horseStyle || hst(sd); const s1 = redRider ? takedaHorseStyle(b0) : b0; out.push(fieldLook.horseCoat ? fieldLook.horseCoat(s1, sd) : s1); } return out; } : null;
      this.setMounted(u, true, reservedHorse(this, u, mkHorse, fstyle, alts));
    }
    if (redRider && u.mounted) takedaRiderFinish(u);
    if (u.type === 'porter') {
      // 戦の定義で渡された荷の形は共用する。
      const load = new THREE.Mesh(o.porterLoad || ninpuLoad(), MAT);
      u.mesh.add(load);
    }
    // 体格のばらつき：高画質は平均の背丈から±6％。ほかの画質は従来の背丈、肩幅も人ごとに
    if (u.type !== 'player' && u.type !== 'dummy' && !o.horse) {
      const hi = u.type === 'samurai' || u.type === 'busho';
      const h = detail85 ? (hi ? 0.9425 : 0.9225) * (0.94 + physique(31) * 0.12) : (hi ? 0.908 : 0.891) + physique(31) * (hi ? 0.069 : 0.063), w = 0.90 + physique(487) * 0.20;
      u.mesh.scale.set(h * w, h, h * (0.92 + physique(997) * 0.14));
    }
    // 本人も当時の背丈に（1.63m ほどで一定。兵の 1.55〜1.70m の中ほど）
    if (u.type === 'player') u.mesh.scale.setScalar(0.935);
    // 立ち姿の癖：人ごとに胸の前傾を少し変える（猫背・反り身。共通の差の1・11/1。毎コマの数の足し算だけ）
    if (u.type !== 'player' && u.type !== 'dummy') u.stanceLean = (physique(2711) - 0.35) * 0.12;
    u.bodyRadius = 0.3 * Math.max(Math.abs(u.mesh.scale.x), Math.abs(u.mesh.scale.z));
    u.bodyHeight = 1.72 * u.mesh.scale.y;
    u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y);
    u.mesh.position.copy(u.pos);
    u.heading = o.heading ?? g.facing;
    u.mesh.rotation.y = u.heading;
    if (o.tatake) this.giveTatake(u);
    if (F54ROOT) { u._f54h = 1; u._f54F = this.frameNo | 0; (this._f54born || (this._f54born = [])).push(u); }   /* 生まれた兵は、初めの判じ（_unitStep・parkedView）まで場（scene）へ置かない（隠す印は替えない＝ほかの所の隠しを上書きしない） */   /* 12/28 F54 ?f54root：生まれた兵は、初めの描く・描かないの判じ（_unitStep）までは描かない（岩崎 t07 の二の丸の城兵 二 二：63 秒に湧いた兵が判じの前の一コマだけ描かれ、次のコマで山の陰の判じに隠されて「消えた」と見えていた・f54dbg で prev=0 を確かめた） */
    u.mesh.userData.unitRoot = true;   // 12/07 K809：カメラの見通しの巡り（player_view.js refreshCameraBlocks）は兵の体の中へ降りない
    if (!F54ROOT) this.scene.add(u.mesh);
    this.units.push(u);
    if (this._born) { if (this._born.length < 400) this._born.push(u); } else this._born = [u];
    if (typeof window !== 'undefined' && window.__birthTrace) { const st = String(new Error().stack).split('\n').slice(2).map((l) => (l.match(/src\/([\w.]+\.js):(\d+)/) || [])).filter((m) => m[1] && !/^(units|units_group|bhelp|army_\w+|depth_reserve|fujin_place|spawn_\w+)\.js$/.test(m[1])); u._src = this._qSrc ? 'q:' + this._qSrc : st.length ? st[0][1] + ':' + st[0][2] : 'common'; u._src0 = (String(new Error().stack).split('\n').slice(2).map((l) => (l.match(/src\/([\w.]+\.js)/) || [])[1]).filter((f) => f && f !== 'units.js')[0]) || '?'; }   // 12/14 front_audit：開戦の後に生まれた兵の出所   // 12/14 spawn_hide.js：このコマに出た兵（見える所の急な湧きを画面の外へ）
    // 12/14：同じ戦で討たれた将の名で新しく出る兵は、その将として扱わない（名札・討ち取りの記録・名で探す筋書きから外す）。?k1214slain=0 で前
    if (u.name && this._slain && this._slain.has(u.team + '|' + String(u.name).replace(/^.* /, '')) && !(typeof location !== 'undefined' && /[?&]k1214slain=0/.test(location.search))) {
      this._reslain = (this._reslain || 0) + 1; u.slainEcho = u.name; u.dupOf = u.name; u.name = null; u.isTaisho = false; u.oTaisho = false;
    }
    // 12/12 F41（e09 本庄繁長が二人）：軽い型の厚みの写し（light_battle.js の新手・三の手）の名のある将は、姿は名のとおりに作った上で、
    //   名は残し（名で足す供回り・旗本・守りと姿は前と同じ）、印 dupOf を付けて頭上の名札（field_signs・hud_overlay）と討ち取りの記録（battle.js）だけ出さない。?apx nof41dup で前
    if (o.dupCopy && u.name && !(typeof window !== 'undefined' && window.__apx?.nof41dup)) u.dupOf = u.name;
    return u;
  }
  // 竹束（弾よけ）を持たせる：体の前に竹の束を立てて寄せる。持つ者のすぐ後ろの味方には弾が通りにくい（coverBetween）
  //   戦の定義から o: { tatake: true } で。討たれれば束は倒れる（体と一緒に）
  giveTatake(u) {
    if (!TATAKE_GEO) {
      // K742⑦（kaito 11/29 写真「柵は黄色く綺麗すぎる竹の筒」）：前は同じ太さ・同じ色の筒九本を一列の板に並べ、平たい黒い板二枚で留めていた。
      //   本物の竹束（『図解 武器と甲冑』の仕寄り）は、細い竹を何十本も丸く束ね、藁縄で三か所を巻いた太い束を三つ並べた物。
      //   竹は一本ずつ太さ・高さ・傾きが違い、乾いて白茶けた枯れ色と青みの残る色がまじる。切り口は筒の口（中は空）。
      //   形は一度だけ作って皆で使い回す（描く回数は前と同じ一つ）。中の見えない芯は作らない。
      const parts = [];
      let s = 9173; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
      const culm = [0x7d7454, 0x6c6c4a, 0x857c5e, 0x625e42, 0x76704e];
      for (let b = 0; b < 3; b++) {
        const bx = (b - 1) * 0.29, bz = (b % 2) * 0.025, br = 0.13;
        const rings = [[11, br], [5, br * 0.48]];
        let k = 0;
        for (const [cnt, rr] of rings) for (let i = 0; i < cnt; i++, k++) {
          const a = (i + (rr < br ? 0.5 : 0) + r() * 0.3) / cnt * Math.PI * 2;
          const rad = 0.021 + r() * 0.011, h = 1.66 + r() * 0.2 + (rr < br ? 0.06 : 0);
          const c = new THREE.CylinderGeometry(rad * 0.88, rad, h, 6, 1, true);
          const x = bx + Math.cos(a) * rr, z = bz + Math.sin(a) * rr * 0.8;
          parts.push(P(at(c, x, h / 2 + 0.02, z, (r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05), culm[(b * 7 + k * 3) % culm.length], { reg: 'wood', mk: MK.wood }));
        }
        // 藁縄の三巻き（裾・中・上）。束の太さに合わせ、少し傾けて手で巻いたように
        for (const y of [0.32, 0.92, 1.46]) {
          const t = new THREE.TorusGeometry(br + 0.022, 0.017, 4, 10);
          parts.push(P(at(t, bx, y + (r() - 0.5) * 0.06, bz, Math.PI / 2 + (r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.1), 0x55482f, { reg: 'straw', mk: MK.straw }));
        }
      }
      // 三つの束を後ろで繋ぐ横木一本と、担ぐ手の掛かる縦の控え（持つ者の側）
      const bar = new THREE.CylinderGeometry(0.026, 0.028, 0.9, 5);
      parts.push(P(at(bar, 0, 1.02, -0.17, 0, 0, Math.PI / 2), 0x5a4030, { reg: 'wood' }));
      const brace = new THREE.CylinderGeometry(0.022, 0.026, 1.1, 5);
      parts.push(P(at(brace, 0, 0.6, -0.2, 0.12, 0, 0), 0x5a4030, { reg: 'wood' }));
      TATAKE_GEO = merge(parts);
    }
    const m = new THREE.Mesh(TATAKE_GEO, MAT);
    m.position.set(0.05, 0, 0.62); m.rotation.x = -0.08;
    m.castShadow = true;
    u.mesh.add(m);
    u.tatake = m;
  }

  // 動く影は近くの兵・馬だけ。固定物の影は支度中に地面へ焼いてある。
  selectShadows(focus) {
    if (this.shadowNext > this.time) return;
    this.shadowNext = this.time + 1;
    // 影はカメラの前の近くだけ（kaito 10/27③）。後ろ 4m より向こうの兵は影を描かない（影の箱も前へ寄せてある。world_update.js）
    const ce = this.world.cullCam?.matrixWorld.elements;
    let fx = 0, fz = 0;
    if (ce) { const l = hyp(ce[8], ce[10]) || 1; fx = -ce[8] / l; fz = -ce[10] / l; }
    // iPhone は動く影を 12m まで（16m の先の人の影は画面で数画素。影の描く回数を三割ほど減らす。11/1）
    const sd = MEM_TIGHT ? Math.min(this.shadowDist, MEM_BUDGET.shadowDist ?? 12) : this.shadowDist;   // 11/20 記憶の予算
    // iPhone は動く影を近い順に 14 人まで（11/11：城攻めの坂で 12m の内に兵が詰まり、骨入りの影の描く回数が桶狭間の二倍になった。実機の稲葉山 93ms）
    const cap = MEM_TIGHT ? 14 : Infinity;
    let near = null, nearStamp = 0;
    const oldSel = window.__apx?.oldshsel;
    if (cap < Infinity && focus && !oldSel) nearStamp = markNearest(this.units, focus, fx, fz, sd * sd, cap);
    if (cap < Infinity && focus && oldSel) {
      const cand = [];
      for (const u of this.units) { if (u.isPlayer || !u.alive) continue; const dx = u.mesh.position.x - focus.x, dz = u.mesh.position.z - focus.z, d2 = dx * dx + dz * dz; if (d2 < sd * sd && dx * fx + dz * fz > -4) cand.push([d2, u]); }
      if (cand.length > cap) { cand.sort((a, b) => a[0] - b[0]); near = new Set(); for (let i = 0; i < cap; i++) near.add(cand[i][1]); }
    }
    for (const u of this.units) {
      const dx = focus ? u.mesh.position.x - focus.x : 0, dz = focus ? u.mesh.position.z - focus.z : 0;
      const distance2 = focus ? dx * dx + dz * dz : Infinity;
      u.shadowSelected = !!u.isPlayer || (distance2 < sd * sd && dx * fx + dz * fz > -4 && (near ? near.has(u) : !nearStamp || u._shNear === nearStamp));
      const on = u.shadowSelected && u.qualityTier !== 2 && this.shadows !== false && u.alive && !u.dying && !u.gone;
      if (u.shSet && u.shOn === on && !on) continue;
      u.shOn = on; u.shSet = true;
      if (!oldSel) {
        const list = shadowList(u);
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (o.userData.unitCastShadow === undefined) o.userData.unitCastShadow = o.userData.cs0 ?? o.castShadow;
          o.castShadow = on && o.userData.unitCastShadow && shadowWorth(o, u);
        }
        continue;
      }
      u.mesh.traverse(o => {
        if (!o.isMesh) return;
        if (o.userData.unitCastShadow === undefined) o.userData.unitCastShadow = o.userData.cs0 ?? o.castShadow;
        o.castShadow = on && o.userData.unitCastShadow && shadowWorth(o, u);
      });
    }
  }
  // 部隊を陣形どおりに一括配置
  // 12/12 クラウド k13_domyoji（重さ）：'rest'（名の将だけ先に立てる）の時、共通の旗本の足し（retinueList）を先に見て、足す分を列へ回すため（bhelp.js nowAndRest）
  retinueOf(g, list) { return retinueList(this, g, list); }
  spawn(g, list) {
    const work = this.spawnSteps(g, list);
    let step = work.next();
    while (!step.done) step = work.next();
    const one = list.filter((s) => (s.o?.name || s.name) && (s.n ?? 1) === 1).map((s) => s.o?.name || s.name);
    if (one.length) this.oneOfName(g, new Set(one));
    return step.value;
  }
  // K1360：spawn と同じ物・同じ順。一人ごとに軽い区切り（setup_steps.js）
  *spawnK(g, list) {
    const v = yield* softSteps(this.spawnSteps(g, list));
    const one = list.filter((s) => (s.o?.name || s.name) && (s.n ?? 1) === 1).map((s) => s.o?.name || s.name);
    if (one.length) this.oneOfName(g, new Set(one));
    return v;
  }
  // K363（全戦）：同じ名の将が戦場に二人いないように。新しく出した備に名のある将がいれば、別の備に残る同じ名・同じ側の将を音もなく下げる
  //   （筋書きで将が次の持ち場へ移る時、前の持ち場の将を片付け忘れると二人になる。天王寺・岡山の毛利勝永）。備に allowDupName がある時は見逃す
  oneOfName(g, names) {
    if (!g || g.allowDupName) return;
    for (const u of g.units) {
      // 武将（busho）だけ。『馬廻の侍』『小姓衆』のような役の名は何人いてもよい
      if (!u.name || u.type !== 'busho' || !names.has(u.name) || !u.alive || u.isPlayer) continue;
      for (const o of this.units) if (o !== u && o.type === 'busho' && o.alive && !o.gone && !o.isPlayer && o.name === u.name && o.team === u.team && o.group !== g && !o.group?.allowDupName) this.despawn(o);
    }
  }
  // 12/30 v4（K285）：本物の上限（spawnSteps の REALCAP_Q）の空きの席。上限の無い時は Infinity。軽い兵を本物に替える側が、立てられる数だけ取るため（battle_army_kit.js K1230RC）
  //   01/01 四十本目：team を渡すと、その側の組が今 立てられる席（味方の取り分の戦では、敵の側は上限の七割から今の敵を引いた数まで）。渡さなければ前と同じ
  realFree(team) { if (!REALCAP_Q) return Infinity; let a = 0, f = 0; for (let i = 0; i < this.units.length; i++) { const u = this.units[i]; if (u.alive && !u.gone && !u.isPlayer) { a++; if (u.team !== 0) f++; } } return team != null && team !== 0 && this.allySeat() ? Math.min(REALCAP_Q - a, REALCAP_Q - this.allySeat() - f) : REALCAP_Q - a; }
  allySeat() { return K0101SEKI && REALCAP_Q && K0101_ALLY_SEAT_IDS.has(this.world?.def?.battleId) ? Math.round(REALCAP_Q * K0101_ALLY_SEAT) : 0; }
  // 援軍は人数と陣形を保ち、一コマ二人・四ミリ秒までに分ける。
  queueSpawn(g, list, complete = null) {
    const n = list.reduce((sum, spec) => sum + spec.n, 0);
    this.pendingSpawn += n;
    this.spawnJobs.push({ f: K1224QF && this.world?.def?.spawnNextFrame ? (this._spawnFr | 0) + 1 : -1, names: list.filter((s) => s.o?.name).map((s) => s.o.name), work: this.spawnSteps(g, list), left: n, complete, src: typeof window !== 'undefined' && window.__birthTrace ? ((String(new Error().stack).split('\n').slice(2).map((l) => (l.match(/src\/([\w.]+\.js):(\d+)/) || [])).filter((m) => m[1] && !/^(units|units_group|bhelp|army_\w+)\.js$/.test(m[1]))[0]) || []).slice(1).join(':') : null });   // 12/15 front_audit：一コマずつ出す援軍の呼び手
  }
  updateSpawnJobs() {
    this._spawnFr = (this._spawnFr | 0) + 1;   // K1224QF：このコマに積んだ組は次のコマから（下の f）
    if (!this.spawnJobs.length) return;
    const began = performance.now();
    let made = 0;
    while (this.spawnJobs.length) {
      const job = this.spawnJobs[0];
      // 12/24 K1224QF クラウド 長久手の持ち主（重さ）：def.spawnNextFrame の戦だけ、積んだコマには作らず次のコマから（その場で作った先頭の侍 73ms と列の一人目の騎馬 50ms が開戦の同じ一コマに重なり 187ms）。?k1224qf=0 で前
      if (job.f === (this._spawnFr | 0)) break;
      this._qSrc = job.src; const step = job.work.next(); this._qSrc = null;
      if (step.done) {
        this.pendingSpawn -= job.left;
        this.spawnJobs.shift();
        if (job.complete) job.complete(step.value);
      } else {
        job.left--; this.pendingSpawn--; made++;
      }
      if (made >= 2 || performance.now() - began >= 4) break;
    }
  }
  // 12/21 K1270：上限で出さなかった名の無い兵は、その隊の後ろに軽い大軍（addDistantArmy）で立てる＝見た目の人数を減らさない。一つの戦で 1600 人まで
  capFill(g, n) {
    const W = this.world;
    if (!W?.addDistantArmy || W.def?.noFake) return;
    this._capFillN = this._capFillN || 0;
    const k = Math.min(n, 1600 - this._capFillN);
    if (k < 12) return;
    this._capFillN += k;
    try {
      const f = g.facing || 0, a = g.anchor || { x: 0, z: 0 };
      const w = Math.max(12, Math.min(60, Math.sqrt(k) * 3)), d = Math.max(8, Math.min(30, k / w * 6)), back = d * 0.5 + 10;
      const mon = FACTION[g.faction]?.flag || g.faction;
      W.addDistantArmy({ x: a.x - Math.sin(f) * back, z: a.z - Math.cos(f) * back, w, d, count: k, facing: f, team: g.team, mon, flagTex: flagTexture(mon), farFill: true, host: false, seed: g.id });
    } catch (e) { /* 見せの兵が立たなくても戦は止めない */ }
  }
  *spawnSteps(g, list) {
    const n0 = list.reduce((a, sp) => a + (sp.n ?? 1), 0);   // 書いた人数（旗本の足しの前）
    list = retinueList(this, g, list);
    // 12/20 kaito「250の時と150の時の差を見たい」：?realcap=数 の時だけ、生きた本物の兵がその数を越えないよう、名の無い兵の人数を削って出す（名のある将・本人の組はそのまま）。既定は何もしない
    // 12/21 K1270：既定 150。隊が空にならないよう、名のある将もいない空の隊だけは名の無い兵を 2 人まで出す（任務の隊が一人もいないまま倒れた事にならない）
    let capDrop = 0;
    if (REALCAP_Q && !g.isPlayerSquad) {
      let alive = 0; for (const u of this.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
      const want = list.reduce((a, sp) => a + (sp.o?.name || sp.name ? 0 : sp.n ?? 1), 0);
      const empty = !g.units.some((u) => u.alive) && !list.some((sp) => sp.o?.name || sp.name);
      // 12/24 K1433（天王寺の関所の不通）：上限 150 は変えず、名の無い味方は上限の 60% まで（残りは敵の席）。削った名の無い兵は捨てずに
      //   眠りの覚え（g._rfBank）に入れ、席が空けば k1433_seki.js が起こす。飾りの行軍の列（noAI）は 2 人の下限を置かない。?try=1 の裏（?k1433seki=0 で前）
      let free = REALCAP_Q - alive, floor2 = empty;
      const seki = (K1433SEKI && K1433_SEKI_IDS.has(this.world.def?.battleId)) || (K1231MIX && this._k1231mix);   // 12/31 K1231MIX（軽い型の戦だけ・device_tier.js）
      if (seki && g.team === 0 && !/[?&]k1433ally=0/.test(globalThis.location?.search || '')) {   // 味方の開戦の上限（敵の席を残す）。対象は K1433_SEKI_IDS の戦だけ・?k1433ally=0 で前
        let ally = 0; for (const u of this.units) if (u.alive && !u.gone && !u.isPlayer && u.team === 0) ally++;
        free = Math.min(free, Math.round(REALCAP_Q * (K1231MIX && this._k1231mix ? K1231MIX_R : 0.6)) - ally);
        if (g.noAI) floor2 = false;
      }
      // 12/31 Kaito（kaito 志賀「敵がいない・城を攻めてこない・全然劣勢な感じがしない」）：携帯の描く流しで数えると、本物の枠 150 のうち味方が 95〜132 を取り、
      //   敵は開戦 29・籠城 9〜13 しか立てなかった（敵の波が枠で削られる）。本来の場面の表（basho_hyo.js）の wari＝「名の無い味方は枠の何割まで」を読み、残りを敵の席に残す。
      //   名の有る将・capKeep の隊はそのまま。削った分は今まで通り capFill（軽い軍勢）が受ける。表に wari の無い戦は何も変わらない。?basho=0 で前
      const bt = BASHO_ON ? BASHO[this.world.def?.battleId] : null, bw = bt && bt.ugoku ? bt.wari : 0;
      if (bw > 0 && g.team === 0) {
        let ally = 0; for (const u of this.units) if (u.alive && !u.gone && !u.isPlayer && u.team === 0) ally++;
        free = Math.min(free, Math.round(REALCAP_Q * bw) - ally);
        if (g.noAI) floor2 = false;
        // 1/01 クラウドせ（志賀 し 16:50 の根）：味方が wari の席を越えた後は、名の無い空の組の「二人まで」も置かない（志賀は後詰・櫓の守りの二人ずつが約60人で、敵の席が空かなかった）。
        //   立てないだけで、映っている兵は消さない。段の組（capSeat・capKeep・noSleepFar）は前のまま・?k0101wf=0 で前
        if (K0101WF && floor2 && free <= 0 && !g.capSeat && !g.capKeep && !g.noSleepFar) floor2 = false;
      }
      // 01/01 iMac JPjoy 四十本目（味方の取り分・docs/specs/k0101_mikata_seki_0101.md）：敵の組は、上限から味方の取り分（三割）を引いた席まで。討たれた味方の席を敵の立て口が先に埋めず、
      //   味方の後詰（depth_reserve.js）が立てる。名のある将・空の組の下限二人・capKeep・capSeat は前と同じ。削った名の無い兵は前と同じく軽い大軍（capFill）へ。?k0101seki=0 で前
      { const seat = g.team !== 0 ? this.allySeat() : 0; if (seat) { let foe = 0; for (const u of this.units) if (u.alive && !u.gone && !u.isPlayer && u.team !== 0) foe++; free = Math.min(free, REALCAP_Q - seat - foe); } }
      // 12/28 kaito2 T1（?root1227=1 の時だけ・?rootyield=0 で前・docs/specs/kazu_t1_1228.md「敵の波へ席を渡す」）：敵の組が席の不足で削られる時、映っていない味方（体を預けた兵）が席の半分を越えて持つ分を渡す
      if (g.team !== 0 && this._rbYield && want > free) free += this._rbYield(want - Math.max(0, free), REALCAP_Q);
      let room = Math.max(floor2 ? Math.min(want, 2) : 0, free);
      // 12/23：筋書きが中の兵を名指しで使う隊（capKeep＝残す人数）は上限を越えても出す。削ると刀根坂・小谷城は支度で止まり、設楽原の馬場は一人で立っていた
      // 12/24 クラウドさ（K717 根白坂）：名のある将だけ先に立てる呼び（名の無い兵が零＝want 0）で使い切らず、名の無い兵を出す呼びまで残す。
      //   capKeepWait を書いた隊だけ（b_depth の spec.capKeep）。ほかの戦の capKeep は今まで通り
      //   12/25 クラウド 河田の持ち主（act bot --mobile 0929：続きの段の寄せが二人ずつ出す呼び〔b_depth の spec.queue〕で、初めの二人で capKeep を使い切り、残りが上限で削られ渡し場の槍 一人・後詰 二人）：
      //   capKeepWait の隊は、出した人数だけ減らして書いた人数に届くまで残す（ほかの capKeep は今まで通り・?k1225ckq=0 で前）
      if (g._ckLeft > 0 && want > 0) { room = Math.max(room, Math.min(want, g._ckLeft)); g._ckLeft = Math.max(0, g._ckLeft - want); }
      if (g.capKeep && (want > 0 || !g.capKeepWait)) { room = Math.max(room, Math.min(want, g.capKeep)); if (g.capKeepWait && K1225CKQ) g._ckLeft = Math.max(0, g.capKeep - want); g.capKeep = 0; }   // 一度きり（fujin_layout が隊の設定を写して控えの隊を作る時に移さない）
      if (room < want) { const f0 = Math.max(0, free), y = yieldSeats(this, g, n0, Math.min(want, n0) - Math.max(room > 2 ? room : 0, f0)); if (y > 0) room = Math.max(room, f0 + y); }   // 12/31 K1756②：外した人数の分だけ通す
      // 12/30 K1756：段に要る組（g.capSeat＝出したい人数。志賀の物見・野田福島の水路と竹束）が上限で二人に削られ、戦いが起きなかった。
      //   先に画面の外の味方の席を空け、足りない分だけ上限を越える（今越えている兵は一戦で八人まで）。capKeep を書いた隊には使わない。?k1756seat=0 で前
      const nsSeat = K0101NS && !g.capSeat && !g.capKeep && g.team !== 0 && g.noAI && want >= 6 && want > room && this.time > 6 && this.nearMe?.(g, 150) ? want : 0;   // K0101NS：席の指定の無い noAI の敵の組
      if (K1756SEAT && (g.capSeat || nsSeat) && !g.capKeep && want > room) {
        let need = Math.min(want, g.capSeat || nsSeat) - room;
        if (need > 0) {
          const freed = this.seatYield?.(need) || 0; room += freed; need -= freed;
          let over = 0; for (const o of (this._seatOver ||= [])) over += Math.min(o.n, o.g.units.reduce((a, u) => a + (u.alive && !u.gone ? 1 : 0), 0));
          // 1/01 クラウドせ（K1689d 姉川・し の手 1）：越えの天井は一戦で八人のまま、隊が g.capOver を書いた時だけその隊の間はそこまで越える（磯野の突撃が十人で止まった）。?k0101ov=0 で前
          const lim = K0101OV && g.capOver > 8 ? g.capOver : 8;
          const extra = Math.max(0, Math.min(need, lim - over)); if (extra) { room += extra; this._seatOver.push({ g, n: extra }); }
        }
      }
      list = list.map((sp) => { if (sp.o?.name || sp.name) return sp; const k = Math.min(sp.n ?? 1, room); room -= k; capDrop += (sp.n ?? 1) - k; if ((seki || K1225NT) && k < (sp.n ?? 1) && !g.noAI) bankTrim(g, sp, (sp.n ?? 1) - k, seki ? '_rfBank' : '_ntBank'); return k === (sp.n ?? 1) ? sp : { ...sp, n: k }; }).filter((sp) => (sp.n ?? 1) > 0);
    }
    // 戦が始まった後の敵は、見える所に湧かせない（battle.js の guardSpawn が出る所をずらす）
    if (this.spawnGuard) list = this.spawnGuard(g, list) || list;
    const spawnAt = list.spawnAt || null;   // 12/24：ずらした出す所（持ち場 g.anchor は次のコマに戻る。battle.js K1224GS）
    if (capDrop >= 12 && !(K1433SEKI && g._k1433f)) { g._k1433f = true; this.capFill(g, capDrop); }
    const n = list.reduce((a, s) => a + s.n, 0);
    const total = g.initial + n;
    // 隊の種類：六割より多くが鉄砲なら鉄砲の隊（段を組んで入れ替わる）、騎馬なら騎馬の隊（間を広くとる）
    const cnt = (ty) => g.units.filter((x) => x.slot >= 0 && x.type === ty).length + list.reduce((a, s) => a + (s.type === ty ? s.n : 0), 0);
    // 持ち場を決めるための、並びの番ごとの兵の種類（騎馬の混じる隊で騎馬を塊にする。馬に乗る武将も騎馬に数える）
    g._slotTypes = new Array(g.initial);
    for (const x of g.units) if (x.slot >= 0) g._slotTypes[x.slot] = x.type === 'cavalry' || x.mounted ? 'cavalry' : x.type;
    for (const s of list) for (let k = 0; k < s.n; k++) g._slotTypes.push(s.type === 'cavalry' || (s.o && s.o.horse) ? 'cavalry' : s.type);
    g._mix = null;
    g.isGun = total >= 4 && cnt('gun') >= total * 0.6;
    g._spawnN = total;   // 並べる途中でも、全員そろった時の段の数で並べる（gunRanks）
    g.cav = total >= 3 && cnt('cavalry') >= total * 0.6;
    g.cavShare = cnt('cavalry') / Math.max(1, total);
    // 兵種（11/11 要件 P0-5）：六割より多くが同じ得物なら、その兵種の隊（鉄砲・騎馬・弓・槍）。ほかは混ぜた隊
    g.isBow = total >= 4 && cnt('bow') >= total * 0.6;
    g.arm = g.isGun ? 'gun' : g.cav ? 'cavalry' : g.isBow ? 'bow' : cnt('ashigaru') >= total * 0.6 ? 'spear' : 'mixed';
    if (g.isGun && !g.front) g.front = [];
    let i = g.units.length;
    const out = [];
    let banner = total >= 8 && !g.isPlayerSquad && !g.units.some((x) => x.banner);
    // 隊旗のほかに、六人に一人は大きな幟の指物（kaito 11/2 Q「軍勢が少なくても旗がぶわっと並べば本物らしくなる」）。戦う兵のまま
    // 戦が noboriBand（N）を決めた時は、N 人に一人を幟にし、指物の大きさを決めた隊でも幟を立てる（K292 図鑑の「旗の帯」）
    if (this.world.def.blockForm && !g.isPlayerSquad) { if (!g.blocky) g._mix = null; g.blocky = true; }   // 11/14 K292：備を厚い四角の塊に（units_group.js layout）
    const band = !this.world.def.noboriFactions || this.world.def.noboriFactions.includes(g.faction) ? this.world.def.noboriBand || 0 : 0, bigEvery = band ? Math.max(8, band * 4) : 12;   // noboriFactions：幟の帯をその家だけに（本能寺は寄せる明智だけ。寺の内の上様の小姓は幟を負わない）
    // noboriSam：名の無い徒の侍も幟の帯に入れる（11/15 K292 クラウドさ：天王寺の徳川の先手は侍・鉄砲が多く、後ろからの引きで家の旗が少なかった）
    // 11/19 kaito「幟は幟持ちだけに」：前は布陣の表のある戦（noboriBand 1）で全員・帯の戦（2）で二人に一人が丈 3m の幟を背負い、兵の前が白い壁になった。
    //   幟持ちは帯の戦で八〜十二人に一人・ほかは十二人に一人（合戦図屏風の備：幟は備の後ろに数本ずつ固まる。docs/soldier_look_1119.md）
    // 11/20 長：隊旗の立つ隊（八人以上。上の banner）は幟持ちを一人減らす（八人の隊に隊旗一本＋幟一本が立ち、丘が布の壁になった。設楽原）
    let bigFlags = total >= 6 && !g.isPlayerSquad ? Math.max(banner ? 0 : 1, Math.round(total / bigEvery) - (banner ? 1 : 0)) : 0, bigStep = 0;
    // 組の番号：同じ側・同じ家の徒歩の隊に、出た順に一番〜三番（騎馬の隊・小さな隊には付けない）
    if (!g.kumiNo && !g.cav && total >= 6) {
      const K = this.kumiCount || (this.kumiCount = {}), k = g.team + '|' + g.faction;
      K[k] = (K[k] || 0) + 1;
      if (K[k] <= 3) g.kumiNo = K[k];   // 一・二・三は裏から見ても同じ形（布の裏から透けて見えても字が崩れない）
    }
    // 12/28 K1749：vatNameOk（供として兵の束に載る将）は組の大将に数えない（八王子の前田の先手に旗持ちが付き、描く回数が 20 余り増えていた）
    const chiefSpec = list.find((e) => e.n > 0 && e.o && e.o.name && !e.o.vatNameOk && (e.type === 'busho' || e.type === 'samurai') && !e.o.kosode && !e.o.sohei && e.o.flag !== null && (e.o.hat ?? GENERALS[e.o.name.replace(/^.* /, '')]?.hat) !== 'none');
    // 大将（信長・秀吉・秀長・家康・秀忠と大名）の居る組は、大将より先に出る兵も侍の姿に（kaito_play O「大将の周りに足軽の陣笠を置かない」。
    //   前は組の並びで大将が後に出ると、先に出た足軽が陣笠のままだった＝「羽柴秀吉の手」「信長の床几」など）
    //   大きな本隊（40 人より多い組）は足軽の組のまま（侍ばかりの軍にしない・重くしない）。近くは taisho_guard.js の旗本が囲む
    if (!g.lordHere && !g.isPlayerSquad && total <= 40) g.lordHere = list.some((e) => e.n > 0 && e.o && e.o.name && (LORD_LOOK.has(e.o.name.replace(/^.* /, '')) || GENERALS[e.o.name.replace(/^.* /, '')]?.lord));
    let standard = !g.isPlayerSquad && !g.units.some((u) => u.isStandard) && chiefSpec;
    let standardBearer = null;
    // 名のある武将の旗印と馬印（named_gear.js）。馬印は別の徒一人が背負う
    const chiefName = chiefSpec?.o.name.replace(/^.* /, '');
    // 康政の対象年代と伏見の元忠は、具足の時代指定と同じ旗印・馬印を使う。
    const chiefGear = ((chiefName === '羽柴秀長' || chiefName === '豊臣秀長') && this.hooks.year >= 1582 && this.hooks.year <= 1591) || (chiefName === '黒田官兵衛' && this.hooks.year >= 1582 && this.hooks.year <= 1590) || (chiefName === '高山右近' && (this.hooks.year === 1582 || this.hooks.year === 1583)) || (chiefName === '榊原康政' && this.hooks.year >= 1584) || (chiefName === '鳥居元忠' && this.hooks.year === 1600)
      ? eraKacchu(chiefName, this.hooks.year) : chiefName ? NAMED_GEAR[chiefName] : null;
    let umaBearer = null, umaKind = !g.isPlayerSquad && chiefGear?.uma && !g.units.some((u) => u.isUma) ? chiefGear.uma : null;
    // 蠅取形の伝来は関ヶ原または大坂。小牧・長久手・小田原へ遡らせない。
    if (chiefName === '井伊直政' && !(this.hooks.year >= 1600 && this.hooks.year <= 1602)) umaKind = null;
    // 11/21 K586：蒲生氏郷の三階菅笠は小田原征伐（1590）の後に許された（ja.wikipedia「蒲生氏郷」）。それより前の戦には立てない
    if (chiefName === '蒲生氏郷' && this.hooks.year < 1590) umaKind = null;
    // 羽柴期以降の秀吉だけ、単独の瓢箪を房状の千成瓢箪へ。織田編の指定は保つ。
    if (umaKind === 'gourd' && this.hooks.year >= 1582 && /^(羽柴|豊臣)秀吉$/.test(chiefSpec?.o.name || '')) umaKind = 'sennari';
    // 基本は足軽。大きな隊の名の無い侍は三人に一人だけ侍の具足にし、残りは足軽の具足で戦う（kaito 10/23 稲生 44。軽くもなる）。
    let samN = 0;
    for (const spec of list) {
      for (let k = 0; k < spec.n; k++) {
        const home = g.anchor; if (spawnAt) g.anchor = spawnAt;
        const p = g.slotPos(i, total);
        g.anchor = home;
        const liteSam = spec.type === 'samurai' && total >= 10 && !g.isPlayerSquad && !(chiefSpec && g.lordHere) && !spec.o?.name && !spec.o?.keep && !spec.o?.horse && !spec.o?.armor && samN++ % 3 !== 0;
        // 大きめの部隊には隊旗を持つ旗持ちを一人（鉄砲の隊は、小旗の中に大きな隊旗が一本）
        const bo = banner && (spec.type === 'ashigaru' || (g.isGun && spec.type === 'gun')) && !(spec.o && spec.o.flag === null) ? { flagScale: 2.1 } : {};
        const big = !bo.flagScale && bigFlags > 0 && (spec.type === 'ashigaru' || (band && spec.type === 'gun') || (band && this.world.def.noboriSam && spec.type === 'samurai' && !spec.o?.horse)) && !spec.o?.name && spec.o?.flag !== null && (spec.o?.flagScale == null || (band && spec.o.flagScale < 1.8)) && bigStep++ % bigEvery === Math.min(3, bigEvery >> 1) ? { flagScale: band ? (this.world.def.noboriScale || 2.8) : 1.9 } : {};   // noboriScale：引きで家の旗の色が読めるよう、戦ごとに幟の帯の大きさを決める（K292 設楽原 iMac七）。11/15 iMac三十 K324：既定を 2.4→2.8（稲生3・設楽原3.1 と戦ごとに上げていた。引きで細い線に溶けない）
        if (big.flagScale) bigFlags--;
        const so = standard && spec.type === 'ashigaru' && !spec.o?.name && !spec.o?.sohei && !spec.o?.kosode && !spec.o?.keep && !spec.o?.horse && spec.o?.flag !== null
          ? { standard: chiefGear?.flag || chiefSpec.o.flag || GENERALS[chiefSpec.o.name.replace(/^.* /, '')]?.flag || FACTION[g.faction]?.flag || (g.team === 0 ? (this.world.def?.sides?.a?.mon || 'oda') : (this.world.def?.sides?.b?.mon || 'enemy')), flag: null, weapon: 'none', dmg: 0 } : {};
        // 徒のいない騎馬の馬廻（手取川の謙信など）は、名の無い騎馬の侍一騎が馬印を持つ（11/8 織田編の武将の見た目）
        const footUma = umaKind && spec.type === 'ashigaru' && !spec.o?.name && !spec.o?.sohei && !spec.o?.kosode && !spec.o?.keep && !spec.o?.horse && spec.o?.flag !== null;
        const horseUma = umaKind && spec.type === 'samurai' && spec.o?.horse && !spec.o?.name && !spec.o?.keep && spec.o?.flag !== null
          && !list.some((e) => e.n > 0 && e.type === 'ashigaru' && !e.o?.name && !e.o?.horse && !e.o?.keep && e.o?.flag !== null);
        const uo = umaKind && !so.standard && !bo.flagScale && (footUma || horseUma)
          ? { uma: umaKind, flag: null, weapon: 'none', dmg: 0 } : {};
        const u = this.addUnit(g, { type: liteSam ? 'ashigaru' : spec.type, x: p.x + (Math.random() - 0.5) * 0.4, z: p.z + (Math.random() - 0.5) * 0.4, ...(spec.o || {}), ...big, ...bo, ...so, ...uo });
        // 12/16 Kaito（全217戦の報告 2章「兵が戦場の外に出た」35戦・「一息で飛んだ」の多く）：新手・遠くの備を戦場の端（moveLim）の外に湧かせると、
        //   押し合いの端の留め（army_move）で次のコマに端へ十数m 一息に引き戻されていた（箕作 (45,-244)→(45,-230)・野田福島 (251,113)→(226,113)）。
        //   湧かせる一か所（ここ）で、出す所を端の 2m 内へ収める。戦ごとの置き場の直しは要らなくなる
        { const L = (this.world.def.moveLim || 176) - 2; if (!u.isPlayer && (Math.abs(u.pos.x) > L || Math.abs(u.pos.z) > L)) { u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z)); u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y); u.mesh?.position.copy(u.pos); } }
        if (uo.uma) { u.isUma = u.isStandard = true; umaBearer = u; umaKind = null; }   // 旗持ちと同じく斬り合わず主将の後ろに付く
        if (so.standard) { u.isStandard = true; standardBearer = u; standard = false; }
        if (bo.flagScale && !so.standard) { u.banner = true; banner = false; }
        else if (g.kumiNo && u.flag && !u.name && u.look && u.look.flag && u.type !== 'cavalry') u.flag.material = numberedFlag(u.look.flag, g.kumiNo);
        if (u.flag && this.world.def.unitFlagMaterial) u.flag.material = this.world.def.unitFlagMaterial(u.flag.material);
        if (spec.o?.ikkiEmono && !liteSam) ikkiArmOne(u, i);   // K1538（12/31 クラウドさ）：一揆の槍の足軽は Blender の竹槍・薙刀へ。部隊も enemyGroup も通る一か所（ikki_emono.js・?k1231em=0 で前）
        u._bornT = this.time;   // 出たコマ（下の並べ直しで、既に歩き出した者を一息で飛ばさない）
        // 12/05 クラウド今福の持ち主（act bot 220秒 ★★「兵が一息で飛んだ」：後藤又兵衛の隊が一コマ二人ずつ出る間、先に出た兵は鯰江川の深み (-50,-21) に立って見え、
        //   出し終わりの下の recoverGround で堤 (-53,-13) へ八〜十四m 一息に移された）：歩けない所に出た兵は、出たそのコマに足場へ置く（下の置き直しは残す）
        if (recoverGround(this, u)) { u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y); u.mesh.position.copy(u.pos); }
        out.push(u);
        i++;
        if (g.onEachSpawn) g.onEachSpawn(u);   // 12/12 クラウドさ：一コマ二人ずつ組む隊で、出たその場に据える口（wall_volley.js の塀の撃ち手）
        yield u;
      }
    }
    officerEscort(g);
    if (standardBearer) {
      const chief = g.units.find((u) => u.name === chiefSpec.o.name);
      if (chief) { standardBearer.officerGuard = chief; standardBearer.officerGuardSlot = 1; }
    }
    if (umaBearer) {
      const chief = g.units.find((u) => u.name === chiefSpec.o.name);
      if (chief) { umaBearer.officerGuard = chief; umaBearer.officerGuardSlot = 2; }
    }
    // 11/16 クラウドす：出す仕事は一コマ二人ずつで、先に出た者は既に見えて歩いている。戦の始まった後（time>0）に
    //   コマをまたいで出た者まで将の後ろ・供の持ち場へ置き直すと、一息で4〜7m飛んで戻る（姉川の act bot：磯野員昌の隊の侍が105〜151秒に往復）。
    //   置き直すのは、このコマに出た者だけ。前のコマに出た者は officerThink が歩いて持ち場へ寄せる
    const fresh = (u) => u._bornT === this.time;
    //   12/26 K1226TW：置き直しの先が画の中の時は keepBorn（下）が生まれた所を残し、officerThink が歩いて寄せる
    for (const u of out) if (u.isOfficer && fresh(u) && g.initial >= 4 && !g.fixed && !g.isPlayerSquad && !u.keep) {
      const f = g.forward(), c = g.center(), x = c.x - f.x * 7, z = c.z - f.z * 7;
      if (keepBorn(this, g, u, x, z)) continue;
      u.pos.x = x; u.pos.z = z; u.warpedOnce = true;
      u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y); u.mesh.position.copy(u.pos);
    }
    // 11/15 K338 姉川：出す時の置き直しなので飛びに数えない（warpedOnce）
    for (const u of out) if (u.officerGuard && fresh(u) && !g.isPlayerSquad) {
      guardSpot(g, u.officerGuard, u, BORN_TO);
      if (keepBorn(this, g, u, BORN_TO.x, BORN_TO.z)) continue;
      u.pos.x = BORN_TO.x; u.pos.z = BORN_TO.z; u.warpedOnce = true;
      u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y); u.mesh.position.copy(u.pos);
    }
    // 峠の増援は、後ろの列や武将の供も含めて場の内へ収めてから出す。
    // 出す時だけ調べ、並びを崩さず隊全体の持ち場をずらす。
    if (this.world.def.keepSpawnInside && out.length) {
      const lim = (this.world.def.moveLim || 176) - 0.3;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const u of out) {
        minX = Math.min(minX, u.pos.x); maxX = Math.max(maxX, u.pos.x);
        minZ = Math.min(minZ, u.pos.z); maxZ = Math.max(maxZ, u.pos.z);
      }
      const dx = Math.max(-lim - minX, Math.min(0, lim - maxX));
      const dz = Math.max(-lim - minZ, Math.min(0, lim - maxZ));
      if (dx || dz) {
        g.anchor.x += dx; g.anchor.z += dz;
        for (const u of out) {
          u.pos.x += dx; u.pos.z += dz;
          u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y);
          u.mesh.position.copy(u.pos);
        }
      }
    }
    for (const u of out) if (recoverGround(this, u)) {
      u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y); u.mesh.position.copy(u.pos);
    }
    return out;
  }

  addStruct(s) {
    const st = Object.assign({ isStruct: true, alive: true, hp: 100, maxHp: 100, team: 0 }, s);
    this.structs.push(st);
    return st;
  }

  // ---------------- 空間検索 ----------------
  // 近くの兵を探す升目：鍵は数（文字列を毎コマ作らない）、升の入れ物は使い回す
  rebuildGrid() {
    // 近くの兵を探す升目（10/24 型付き配列）：生きている兵を升の順に一列へ並べ（数え分け）、升ごとの始まりの番だけを持つ。
    //   升の中の順は兵の並び順のまま（従来の Map の升と同じ順で調べる）。位置と側は Float32Array に写し、
    //   forNearIn・nearestEnemy は物を開く前に写しの距離で候補を落とす。
    const c = this.cell, units = this.units, n = units.length;
    this.gridUnitsN = n;   // 12/12 F19（horse_reality.js の ?f19loose）：升目を作った時の兵の数（後で足された・抜かれた兵があれば升目を使わない）
    if (!this.gX || this.gX.length < n) {
      const cap = Math.max(256, n * 2);
      this.gX = new Float32Array(cap); this.gZ = new Float32Array(cap); this.gTeam = new Int32Array(cap);
      this.gCX = new Int32Array(cap); this.gCZ = new Int32Array(cap); this.gTmp = new Array(cap);
      this.gList = new Array(cap);
    }
    const CX = this.gCX, CZ = this.gCZ, tmp = this.gTmp;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    this.maxBodyRadius = 0.6;
    const ml = this.mountedList;
    ml.length = 0;
    let m = 0;
    for (let k = 0; k < n; k++) {
      const u = units[k];
      if (!u.alive) continue;
      u.gridOrder = m;
      if (u.mounted) ml.push(u);
      const br = u.bodyRadius || 0.3;
      if (br > this.maxBodyRadius) this.maxBodyRadius = br;
      const x = Math.floor(u.pos.x / c), z = Math.floor(u.pos.z / c);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
      CX[m] = x; CZ[m] = z; tmp[m] = u; m++;
    }
    // 12/15 クラウドわ（重さ・if01 長篠の steer の一番の行＝兵ごとに騎馬の一覧を全部開いていた）：騎馬の位置を型付き配列に写し、steer は写しで遠い騎馬を開かずに落とす
    if (!this.mlX || this.mlX.length < ml.length) { this.mlX = new Float32Array(Math.max(64, ml.length * 2)); this.mlZ = new Float32Array(this.mlX.length); }
    for (let i = 0, MX = this.mlX, MZ = this.mlZ; i < ml.length; i++) { MX[i] = ml[i].pos.x; MZ[i] = ml[i].pos.z; }
    // 12/01 K564 設楽原の実機の落ち：升目の並び（gList）の前の生きた数より後ろは前のまま残り、倒れて退いた兵（と馬・体の木）を掴み続けていた。空にする
    for (let q = m, q1 = this.gridN | 0; q < q1; q++) this.gList[q] = null;
    this.gridN = m;
    this.gridSerial = (this.gridSerial | 0) + 1;
    this.gridX0 = x0; this.gridX1 = x1;
    this.gridZ0 = z0; this.gridZ1 = z1;
    const W = m ? x1 - x0 + 1 : 0, H = m ? z1 - z0 + 1 : 0, cells = W * H;
    this.gW = W; this.gH = H;
    if (!this.gStart || this.gStart.length < cells + 1) {
      const cap = Math.max(1024, cells * 2 + 1);
      this.gStart = new Int32Array(cap); this.gCur = new Int32Array(cap);
      this.gT0 = new Int32Array(cap); this.gT1 = new Int32Array(cap);
    }
    if (!this.gRowMin || this.gRowMin.length < W) { this.gRowMin = new Int32Array(Math.max(64, W * 2)); this.gRowMax = new Int32Array(Math.max(64, W * 2)); }
    const start = this.gStart, cur = this.gCur, rmin = this.gRowMin, rmax = this.gRowMax, t0 = this.gT0, t1 = this.gT1;
    if (F24_GRID) { this._gridSparse(m, x0, z0, W, H, cells); return; }
    start.fill(0, 0, cells + 1); t0.fill(0, 0, cells); t1.fill(0, 0, cells);
    for (let i = 0; i < W; i++) { rmin[i] = 0x3fffffff; rmax[i] = -0x3fffffff; }
    for (let k = 0; k < m; k++) {
      const i = CX[k] - x0, j = CZ[k];
      start[i * H + (j - z0) + 1]++;
      if (j < rmin[i]) rmin[i] = j;
      if (j > rmax[i]) rmax[i] = j;
    }
    for (let q = 0; q < cells; q++) { start[q + 1] += start[q]; cur[q] = start[q]; }
    const L = this.gList, X = this.gX, Z = this.gZ, T = this.gTeam;
    for (let k = 0; k < m; k++) {
      const q = cur[(CX[k] - x0) * H + (CZ[k] - z0)]++, u = tmp[k];
      L[q] = u; X[q] = u.pos.x; Z[q] = u.pos.z; T[q] = u.team;
      // 升ごとの側の数：敵のいない升は nearestEnemy が中を開かない。
      if (u.team === 0) t0[(CX[k] - x0) * H + (CZ[k] - z0)]++;
      else if (u.team === 1) t1[(CX[k] - x0) * H + (CZ[k] - z0)]++;
      tmp[k] = null;
    }
  }

  // 重さ k06・d15（12/12 F24・?f24grid）：上の rebuildGrid の後半と同じ升目（gStart・gList・gX・gZ・gTeam・gT0・gT1・gRowMin/Max）を、
  //   升の数（W×H）でなく兵の数で作る。k06 は家康の本陣と西の端の兵で升目が 216×205＝4.4万升になり、兵 190 人のために
  //   4.4万升の足し上げを一歩に二度回していた（描かずの測りで関数の一番）。兵のいる升だけを並べ替えて、間の空き升は同じ値で埋める。
  //   gStart の全部の升の値・gList の順（兵の並び順のまま）は前と同じ。gCur は兵のいる升だけを書く（ほかでは読まない）。
  _gridSparse(m, x0, z0, W, H, cells) {
    const start = this.gStart, cur = this.gCur, rmin = this.gRowMin, rmax = this.gRowMax, t0 = this.gT0, t1 = this.gT1;
    const CX = this.gCX, CZ = this.gCZ, tmp = this.gTmp;
    if (!this.gQ || this.gQ.length < m) { this.gQ = new Int32Array(this.gCX.length); this.gQs = new Int32Array(this.gCX.length); }
    const Q = this.gQ;
    if (!F56K06GRID) { t0.fill(0, 0, cells); t1.fill(0, 0, cells); }
    else {
      if (G56T0 === t0 && G56T1 === t1) for (let k = 0; k < G56N; k++) { const q = G56W[k]; t0[q] = 0; t1[q] = 0; }
      else { t0.fill(0, 0, cells); t1.fill(0, 0, cells); G56T0 = t0; G56T1 = t1; }   // 初めて・作り直した表は前と同じく全部埋める（覚えの外に古い数を残さない）
      if (!G56W || G56W.length < m) G56W = new Int32Array(Math.max(256, m * 2));
      G56N = 0;
    }
    for (let i = 0; i < W; i++) { rmin[i] = 0x3fffffff; rmax[i] = -0x3fffffff; }
    for (let k = 0; k < m; k++) {
      const i = CX[k] - x0, j = CZ[k];
      Q[k] = i * H + (j - z0);
      if (j < rmin[i]) rmin[i] = j;
      if (j > rmax[i]) rmax[i] = j;
    }
    const Qs = this.gQs.subarray(0, m); Qs.set(Q.subarray(0, m)); Qs.sort();
    let run = 0, done = 0;
    for (let a = 0; a < m;) {
      const q = Qs[a]; let b = a + 1;
      while (b < m && Qs[b] === q) b++;
      start.fill(run, done, q + 1); cur[q] = run;
      run += b - a; done = q + 1; a = b;
    }
    start.fill(run, done, cells + 1);
    const L = this.gList, X = this.gX, Z = this.gZ, T = this.gTeam;
    for (let k = 0; k < m; k++) {
      const cq = Q[k], q = cur[cq]++, u = tmp[k];
      L[q] = u; X[q] = u.pos.x; Z[q] = u.pos.z; T[q] = u.team;
      if (u.team === 0) t0[cq]++;
      else if (u.team === 1) t1[cq]++;
      if (F56K06GRID && (u.team === 0 || u.team === 1)) G56W[G56N++] = cq;
      tmp[k] = null;
    }
  }

  // 升 (i, j) の番（兵のいない升・升目の外は -1）。中身は gList[gStart[番] .. gStart[番 + 1])。
  gridCell(i, j) {
    const a = i - this.gridX0, b = j - this.gridZ0;
    if (a < 0 || b < 0 || a >= this.gW || b >= this.gH) return -1;
    const q = a * this.gH + b;
    return this.gStart[q] === this.gStart[q + 1] ? -1 : q;
  }

  forNear(x, z, r, fn, context) {
    const c = this.cell;
    // 兵が一人もいない外側の升は調べない。候補の順・数・当たりの範囲は保つ。
    const x0 = Math.max(this.gridX0, Math.floor((x - r) / c)), x1 = Math.min(this.gridX1, Math.floor((x + r) / c));
    const z0 = Math.max(this.gridZ0, Math.floor((z - r) / c)), z1 = Math.min(this.gridZ1, Math.floor((z + r) / c));
    if (x0 > x1 || z0 > z1) return;
    const H = this.gH, gx = this.gridX0, gz = this.gridZ0, start = this.gStart, L = this.gList, rmin = this.gRowMin, rmax = this.gRowMax;
    for (let i = x0; i <= x1; i++) {
      const col = i - gx, j0 = Math.max(z0, rmin[col]), j1 = Math.min(z1, rmax[col]);
      if (j0 > j1) continue;
      const base = col * H - gz;
      for (let q = start[base + j0], end = start[base + j1 + 1]; q < end; q++) fn(L[q], context);
    }
  }

  // forNear と同じ升・同じ順で、升目に写した位置が (x, z) から keep より遠い兵を開かずに落とす。
  //   keep は呼び出し側の距離の判定より 1m 広く取る（同じコマの中で先に動いた兵を取りこぼさない）。
  forNearIn(x, z, r, keep, fn, context) {
    const c = this.cell;
    const x0 = Math.max(this.gridX0, Math.floor((x - r) / c)), x1 = Math.min(this.gridX1, Math.floor((x + r) / c));
    const z0 = Math.max(this.gridZ0, Math.floor((z - r) / c)), z1 = Math.min(this.gridZ1, Math.floor((z + r) / c));
    if (x0 > x1 || z0 > z1) return;
    const k2 = (keep + 1) * (keep + 1);
    const H = this.gH, gx = this.gridX0, gz = this.gridZ0, start = this.gStart, L = this.gList, X = this.gX, Z = this.gZ, rmin = this.gRowMin, rmax = this.gRowMax;
    for (let i = x0; i <= x1; i++) {
      const col = i - gx, j0 = Math.max(z0, rmin[col]), j1 = Math.min(z1, rmax[col]);
      if (j0 > j1) continue;
      const base = col * H - gz;
      const ex = Math.max(0, i * c - x, x - (i + 1) * c);
      if (ex * ex > k2) continue;
      for (let q = start[base + j0], end = start[base + j1 + 1]; q < end; q++) {
        const dx = X[q] - x, dz = Z[q] - z;
        if (dx * dx + dz * dz <= k2) fn(L[q], context);
      }
    }
  }

  // 隊ごとに一度（升目を作るたび）：隊の兵を囲む四角から一番近い敵（升目の写し）までの距離。
  //   広い索敵（8m より遠く）は、この距離より 2m 以上遠くまで敵がいなければ升を開かずに「いない」と決める（組の判断を兵で使い回す）。
  // F73 ?f73clr：groupClear の最小を升目で求める（-1＝使えない＝元の巡りへ）。近い列から外へ回り、列・升の囲いが今の最小以上なら開かない
  _clearMin(team, box) {
    const own = team === 0 ? this.gT0 : team === 1 ? this.gT1 : null;
    const W = this.gW | 0, H = this.gH | 0;
    if (!own || !this.gridN || !W || !H || this.gridUnitsN !== this.units.length) return -1;
    const c = this.cell, gx = this.gridX0, gz = this.gridZ0, start = this.gStart, rmin = this.gRowMin, rmax = this.gRowMax, X = this.gX, Z = this.gZ, T = this.gTeam, M = 0.01;
    let best = Infinity;
    const ci = Math.max(0, Math.min(W - 1, Math.floor((box.x0 + box.x1) * 0.5 / c) - gx));
    for (let s = 0, lo = ci, hi = ci + 1, loOn = true, hiOn = true; loOn || hiOn; s++) {
      let i;
      if (s & 1) { if (!hiOn) continue; i = hi++; if (hi > W) hiOn = false; if (i >= W) { hiOn = false; continue; } }
      else { if (!loOn) continue; i = lo--; if (lo < 0) loOn = false; if (i < 0) { loOn = false; continue; } }
      const ex = Math.max(0, box.x0 - ((gx + i + 1) * c + M), ((gx + i) * c - M) - box.x1), ex2 = ex * ex;
      if (ex2 >= best) { if (s & 1) { if (((gx + i) * c - M) > box.x1) hiOn = false; } else if (((gx + i + 1) * c + M) < box.x0) loOn = false; continue; }   // この先の列は箱からもっと遠い
      const j0 = rmin[i], j1 = rmax[i], base = i * H - gz;
      for (let j = j0; j <= j1; j++) {
        const cq = base + j, s0 = start[cq], s1 = start[cq + 1];
        if (s0 === s1 || s1 - s0 === own[cq]) continue;
        const ez = Math.max(0, box.z0 - ((j + 1) * c + M), (j * c - M) - box.z1);
        if (ex2 + ez * ez >= best) continue;
        for (let q = s0; q < s1; q++) {
          if (T[q] === team) continue;
          const ex1 = Math.max(0, box.x0 - X[q], X[q] - box.x1), ez1 = Math.max(0, box.z0 - Z[q], Z[q] - box.z1), d2 = ex1 * ex1 + ez1 * ez1;
          if (d2 < best) { best = d2; if (d2 === 0) return 0; }
        }
      }
    }
    return best;
  }
  groupClear(g) {
    if (g._clearSerial === this.gridSerial) return g._clear;
    g._clearSerial = this.gridSerial;
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity, team = null, mixed = false;
    for (let i = 0, US = g.units; i < US.length; i++) {
      const o = US[i];
      if (!o.alive) continue;
      if (team === null) team = o.team; else if (o.team !== team) mixed = true;
      const x = o.pos.x, z = o.pos.z;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (z < bz0) bz0 = z;
      if (z > bz1) bz1 = z;
    }
    const box = g._clearBox || (g._clearBox = { x0: 0, x1: 0, z0: 0, z1: 0, team: 0 });
    box.x0 = bx0 - 0.5; box.x1 = bx1 + 0.5; box.z0 = bz0 - 0.5; box.z1 = bz1 + 0.5; box.team = team;
    let best = Infinity;
    const fast = F73CLR && team !== null && !mixed ? this._clearMin(team, box) : -1;
    if (fast >= 0) {
      best = fast; F73C.fast++;
      if (F73CLRCHK) { let b2 = Infinity; const X = this.gX, Z = this.gZ, T = this.gTeam; for (let q = 0, n = this.gridN; q < n; q++) { if (T[q] === team) continue; const ex = Math.max(0, box.x0 - X[q], X[q] - box.x1), ez = Math.max(0, box.z0 - Z[q], Z[q] - box.z1), d2 = ex * ex + ez * ez; if (d2 < b2) { b2 = d2; if (d2 === 0) break; } } F73C.n++; if (!Object.is(b2, best)) F73C.diff++; }
    } else if (team !== null && !mixed) {
      const X = this.gX, Z = this.gZ, T = this.gTeam;
      for (let q = 0, n = this.gridN; q < n; q++) {
        if (T[q] === team) continue;
        const ex = Math.max(0, box.x0 - X[q], X[q] - box.x1), ez = Math.max(0, box.z0 - Z[q], Z[q] - box.z1), d2 = ex * ex + ez * ez;
        if (d2 < best) { best = d2; if (d2 === 0) break; }
      }
    } else best = 0;
    g._clear = Math.sqrt(best);
    return g._clear;
  }

  nearestEnemy(u, r, filter, area = null) {
    r = Math.min(r, weatherSight(this.world));
    // 組の判断：隊のまわりに敵がいなければ、兵ごとの広い索敵をしない（結果は同じ「いない」）。
    const g = u.group;
    if (g && g.units && r > 8 && this.gridN) {
      const clear = this.groupClear(g), box = g._clearBox;
      if (clear > r + 2 && box.team === u.team && u.pos.x >= box.x0 && u.pos.x <= box.x1 && u.pos.z >= box.z0 && u.pos.z <= box.z1) return null;
    }
    // 12/15 クラウドか（重さ・桶狭間〔実機 16.5fps〕：斬り合いの只中で必死さの 26m の索敵が升を百ほど開き、敵を全部集めてから一番近いのを選んでいた＝nearestEnemy が一歩の一番）：
    //   篩の無い広い索敵は、先に八m の内を探し、居ればそれを返す（近い順に見通しを確かめて最初に通った一人＝八m 内に通る者が居れば広く探しても同じ者。
    //   十m より遠い逃げる敵の後回しも八m の内には掛からない）。居なければ今までどおり広く探す。?apx k1215ring=0 で前
    let skip2 = -1;
    if (!filter && r > 12 && globalThis.__apx?.k1215ring !== 0) { const o = this.nearestEnemy(u, 8, null, area); if (o) return o;
      // 12/19 クラウド F10（重さ d14・?f10ne=1・既定は切）：八m の先探しが null＝八m の内の候補（同じ篩・同じ見通し）は皆、見通しの判定で落ちた。
      //   広い探しで同じ候補の壁・霧・煙の見通しを数え直さない（答えは同じ：落ちる者を初めから入れないだけ。高遠の塀の向こうの近い敵で一人 6.5µs の多く）
      if (F10NE) { const r8 = Math.min(8, weatherSight(this.world)); skip2 = r8 * r8; } }
    const r2 = r * r;
    // 攻めかかる隊は、10m より遠くの逃げる敵を後回しにする（深追いしない）
    const late = u.group && u.group.order === 'attack';
    const c = this.cell, x = u.pos.x, z = u.pos.z;
    // 遠方の索敵でも、全兵を囲む升の外へ検索を広げない。
    let x0 = Math.max(this.gridX0, Math.floor((x - r) / c)), x1 = Math.min(this.gridX1, Math.floor((x + r) / c));
    let z0 = Math.max(this.gridZ0, Math.floor((z - r) / c)), z1 = Math.min(this.gridZ1, Math.floor((z + r) / c));
    // 相手の居場所が決まっている寄せでは、その升だけを調べる。升の順と見通しの判定は共通。
    if (area) {
      x0 = Math.max(x0, area.x0); x1 = Math.min(x1, area.x1);
      z0 = Math.max(z0, area.z0); z1 = Math.min(z1, area.z1);
    }
    const spear = (u.wpnKind || u.lookWeapon || u.weapon) === 'spear';
    // 01/01 iMac JPjoy 十三本目：櫓の窓に据えた撃ち手の見通しは、撃つ時と同じ窓の判定（目の高さ 1.46m）一つで決める。
    //   前は下の interiorBlocked が胸の高さ 1m の線でもう一度落とし、腰の壁に全部掛かって、墨俣の櫓の八人は 260 秒 敵が 40m 内に居ても 0 発だった（K499 の続き）。?k0101yg=0 で前
    const mado = !K0101YG_OFF && !!u.perch && !!u.naka && !u.sidearm && (u.type === 'gun' || u.type === 'bow');
    // 升目の候補を直接たどり、検索ごとの関数を作らない。同距離の順も保つ。
    //   写した側と位置（1m の余裕）で、物を開く前に味方と遠い兵を落とす。
    if (x0 > x1 || z0 > z1) return null;
    const NB = this._neB || (this._neB = []), dep = this._neD = (this._neD || 0) + 1;
    // K738 本の手1（11/30 stall_kick 係 Mac）：候補の近さを普通の配列に入れると、小数が一つずつ数の箱になり設楽原で一コマ約100KB の掃除の種になっていた。型付き配列に持つ（足りなければ倍に広げる）
    const B = NB[dep] || (NB[dep] = { k: new Float64Array(256), o: [], n: 0 }); B.n = 0;
    const keep2 = (r + 1) * (r + 1), team = u.team, own = team === 0 ? this.gT0 : team === 1 ? this.gT1 : null;
    const H = this.gH, gx = this.gridX0, gz = this.gridZ0, start = this.gStart, L = this.gList, X = this.gX, Z = this.gZ, T = this.gTeam, rmin = this.gRowMin, rmax = this.gRowMax;
    for (let i = x0; i <= x1; i++) {
      const col = i - gx, j0 = Math.max(z0, rmin[col]), j1 = Math.min(z1, rmax[col]);
      if (j0 > j1) continue;
      const base = col * H - gz;
      // 円から外れる隅の升は開かない（升の一番近い点が keep より遠い）。
      const ex = Math.max(0, i * c - x, x - (i + 1) * c), ex2 = ex * ex;
      if (ex2 > keep2) continue;
      for (let j = j0; j <= j1; j++) {
        const cq = base + j, s0 = start[cq], s1 = start[cq + 1];
        if (s0 === s1 || s1 - s0 === (own ? own[cq] : -1)) continue;
        const ez = Math.max(0, j * c - z, z - (j + 1) * c);
        if (ex2 + ez * ez > keep2) continue;
        for (let q = s0; q < s1; q++) {
          if (T[q] === team) continue;
          const sx = X[q] - x, sz = Z[q] - z;
          if (sx * sx + sz * sz > keep2) continue;
          const o = L[q];
          if (o.team === u.team || !o.alive || (o.invuln && !o.allyOk) || o.noTarget) continue;
          if (o.soloFor && o.soloFor !== u && o.soloFor.alive) continue;
          const dx = o.pos.x - x, dz = o.pos.z - z, d = dx * dx + dz * dz;
          // ?f10ne：先探しが確かに見た者だけ外す＝今の位置でも升目の写しの位置でも八m 内（写しが八m 内なら先探しの升の範囲・角の篩・keep の篩を必ず通っている）
          if (d >= r2 || d < skip2 && sx * sx + sz * sz < skip2) continue;
          const k = late && o.fleeing && d > 100 ? d + 1e6 : d;
          // K499 12/03 kaito2 毎時：櫓の窓に据えた撃ち手（u.perch の鉄砲・弓）は、下の地面の敵も狙う（床ごしの線は呼び手の interiorShotClear と下の interiorBlocked が落とす）。
          //   前は櫓の中（naka）の者は高さ一・八m 内の敵しか拾わず、天王寺砦の物見櫓の六人は六百秒で一発だった
          if ((u.naka && !(u.perch && !u.sidearm && (u.type === 'gun' || u.type === 'bow')) || o.naka) && Math.abs(o.pos.y - u.pos.y) > 1.8) continue;
          // K830 12/08（佐和山 act bot 108秒「行き先があるのに20秒動かない」：枡形の上の石田鉄砲衆＝K826 の塀の上の撃ち手を、味方の足軽が槍で狙って塀の下に立ち尽くした）：
          //   塀・櫓の上に据えた者（o.perch）は、地面の槍・刀の兵（遊び手でない）の的にしない（届かない）。撃ち手（鉄砲・弓）は今までどおり狙う。?k830perch=0 で前
          if (o.perch && u.type && u.alive && !u.isPlayer && !u.perch && !u.climb && (u.sidearm || (u.type !== 'gun' && u.type !== 'bow')) && Math.abs(o.pos.y - u.pos.y) > 1.8 && !K830_PERCH_OFF) continue;
          if (B.n === B.k.length) { const nk = new Float64Array(B.k.length * 2); nk.set(B.k); B.k = nk; }
          B.k[B.n] = k; B.o[B.n] = o; B.n++;
        }
      }
    }
    // K360⑥（11/17 n-atsumi・密集の重さ）：前は升目の順に「今の一番より近い候補」が出るたびに、壁・霧・森・煙の見通しを数えていた
    //   （鉄砲の煙の多い長篠で見通しの数えが一コマの約一割）。候補を先に集め、近い順に確かめて、最初に通った一人で止める（答えは前と同じ：
    //   一番近い、通る相手。同じ距離は升目の順の先）。呼び出し側の判定の中でまた探しても混ざらないよう、入れ物は深さごと
    try {
      for (;;) {
        let mi = -1, mk = Infinity;
        for (let i = 0; i < B.n; i++) if (B.k[i] < mk) { mk = B.k[i]; mi = i; }
        if (mi < 0) return null;
        const o = B.o[mi]; B.k[mi] = Infinity;
        if (filter && !filter(o, u, this)) continue;
        // 四十七本目（同じ日）：窓の見通しだけ通すと、墨俣の櫓の八人が開戦 0〜3 分に、筋書きが出番まで止めている組（g.noAI＝先手の控え・日暮れの寄せ手・三の手）を 30〜70m 先で 16 人討った。
        //   櫓は柵の上から遠くまで見えるので、地面の弓と違い控えに届く。止められている組は出番まで窓から狙わない（出番で筋書きが noAI を外せば狙う）。
        if (mado && o.group && o.group.noAI) continue;
        if (mado ? !interiorShotClear(u, o) : interiorBlocked(INTERIOR_WALLS, u.pos, o.pos, spear)) continue;
        if (weatherSees(this.world, u.pos, o.pos)) return o;
      }
    } finally { this._neD = dep - 1; B.n = 0; }
  }

  // pos から的 tp までの間に塀・柵（seg）があるか。塀のすぐ内側（2.5m 以内）の城方が外を突くのはよいが、外から内へは届かない
  // pos から tp までの間にある、よその側の塀・柵（無ければ null）
  wallAt(pos, team, tp) {
    let nearest = null, distance = Infinity;
    // 斬り合う人数は保ち、通り道にある区画の柵・塀だけを調べる。
    const cx0 = Math.floor(Math.min(pos.x, tp.x) / 16), cx1 = Math.floor(Math.max(pos.x, tp.x) / 16);
    const cz0 = Math.floor(Math.min(pos.z, tp.z) / 16), cz1 = Math.floor(Math.max(pos.z, tp.z) / 16);
    const grid = this.segGrid();
    const list = cx0 === cx1 && cz0 === cz1 ? grid.get(cx0 * 4096 + cz0) || NO_SEGS
      : (cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 16 ? (SEG_ALONG ? segsAlong(grid, pos.x, pos.z, tp.x, tp.z, cx0, cx1) : this.structs) : segsIn(grid, cx0, cx1, cz0, cz1);
    for (let i = 0, n = segLen(list); i < n; i++) {
      const s = list[i];
      if (!s.alive || s.opened || !s.seg || s.team === team) continue;
      const q = segHit(pos.x, pos.z, tp.x, tp.z, s.seg);
      if (q >= 0 && q < distance) { nearest = s; distance = q; }
    }
    return nearest;
  }
  // over：槍で柵越しに突く（すぐ前の柵は、敵味方どちらの柵でも越えて届く。塀は越えない）
  // clear：柵越しに届く間合い（既定 2.2m）。馬上は馬の図体の分だけ柵に近寄れないので、呼ぶ側が広げて渡す
  // 柵や塀を16m の区画へ置く。支度済みの表へ追加分だけ登録し、戦の途中で全件を作り直さない（seg は動かない）。
  segGrid() {
    const list = this.structs;
    const grid = this._segGrid || (this._segGrid = new Map());
    // 開戦前の prepareCollisionGrids で余りの升も用意し、増設時の配列づくりを先に済ませる。
    const free = this._segGridFree || (this._segGridFree = []);
    let start = this._segGridN || 0;
    if (this._segGridList !== list || start > list.length || start && list[start - 1] !== this._segGridLast) {
      for (const cell of grid.values()) { cell.length = 0; free.push(cell); }
      grid.clear(); start = 0;
    }
    if (start === list.length && this._segGridList === list) return grid;
    for (let i = start; i < list.length; i++) {
      const s = list[i];
      const g = s.seg; if (!g) continue;
      // 12/15：端が壊れた（無限・極端に遠い）線は区画に入れない（区画を数える輪が尽きず頁が固まった：相馬・月山富田・小浜）
      if (!(Math.abs(g[0]) < 20000 && Math.abs(g[1]) < 20000 && Math.abs(g[2]) < 20000 && Math.abs(g[3]) < 20000)) { if (typeof window !== 'undefined' && !window.__badSeg) window.__badSeg = [s.name, ...g]; continue; }
      for (let cx = Math.floor(Math.min(g[0], g[2]) / 16); cx <= Math.floor(Math.max(g[0], g[2]) / 16); cx++)
        for (let cz = Math.floor(Math.min(g[1], g[3]) / 16); cz <= Math.floor(Math.max(g[1], g[3]) / 16); cz++) {
          const k = cx * 4096 + cz; let a = grid.get(k); if (!a) grid.set(k, a = free.pop() || []); a.push(s);
        }
    }
    this._segGridList = list; this._segGridN = list.length; this._segGridLast = list[list.length - 1];
    if (!this._segGridPrepared) {
      for (let i = 0; i < 64; i++) free.push([]);
      this._segGridPrepared = true;
    }
    return grid;
  }

  wallBetween(pos, team, tp, over = false, clear = 2.2) {
    if (interiorBlocked(INTERIOR_WALLS, pos, tp, over)) return true;
    // 柵や塀を16m の区画に分けて、線の通る区画の物だけを調べる（岩村は一コマに六千回呼ばれ、毎回百の柵を全部見て一コマ三百ミリ秒かかっていた。10/7）
    const ax = pos.x, az = pos.z, rX = tp.x - ax, rZ = tp.z - az;
    // 12/15：位置が壊れた（極端に遠い・数でない）兵や的との線は塀を数えない（区画を数える輪が尽きず頁が固まった：相馬・月山富田・小浜）
    if (!(Math.abs(ax) < 20000 && Math.abs(az) < 20000 && Math.abs(tp.x) < 20000 && Math.abs(tp.z) < 20000)) { if (typeof window !== 'undefined' && !window.__badPos) window.__badPos = [ax, az, tp.x, tp.z, String(new Error().stack).split('\n').slice(2, 6).join(' | ')]; return false; }
    const x0 = Math.min(ax, tp.x), x1 = Math.max(ax, tp.x), z0 = Math.min(az, tp.z), z1 = Math.max(az, tp.z);
    const grid = this.segGrid();
    const cx0 = Math.floor(x0 / 16), cx1 = Math.floor(x1 / 16), cz0 = Math.floor(z0 / 16), cz1 = Math.floor(z1 / 16);
    const list = cx0 === cx1 && cz0 === cz1 ? grid.get(cx0 * 4096 + cz0) || NO_SEGS
      : (cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 16 ? (SEG_ALONG ? segsAlong(grid, ax, az, tp.x, tp.z, cx0, cx1) : this.structs) : segsIn(grid, cx0, cx1, cz0, cz1);
    // 11/28 K732⑥ K564（設楽原のパソコンで一コマ約1.4MB をここで作り掃除が重かった）：配列の for…of と分け取りを番号で読む形へ（答えは同じ）
    for (let i = 0, n = segLen(list); i < n; i++) {
      const s = list[i], g = s.seg;
      if (!g || !s.alive || s.opened) continue;
      if ((g[0] < x0 && g[2] < x0) || (g[0] > x1 && g[2] > x1) || (g[1] < z0 && g[3] < z0) || (g[1] > z1 && g[3] > z1)) continue;
      // segHit を手で開く（呼ぶたびに小数を箱に入れて渡していた。答えは同じ）
      const sX = g[2] - g[0], sZ = g[3] - g[1], den = rX * sZ - rZ * sX;
      if (den < 1e-9 && den > -1e-9) continue;
      const qx = g[0] - ax, qz = g[1] - az, hu = (qx * sZ - qz * sX) / den, hv = (qx * rZ - qz * rX) / den;
      if (!(hu >= 0 && hu <= 1 && hv >= 0 && hv <= 1)) continue;
      if (s.team === team && distToSeg(pos.x, pos.z, s.seg) < 2.5 && !(SOTOKARA && this.casAll && outsideIn(this.casAll, team, ax, az, tp.x, tp.z))) continue;
      if (over && RX_FENCE.test(s.name || '') && distToSeg(pos.x, pos.z, s.seg) < clear) continue;
      return true;
    }
    return false;
  }

  // allyMounted：的を絞った（lockRef と同じ）味方の騎馬（乗り手でなく馬だけ）だけ的に含める（自分の馬・味方の馬も討てるように。kaito 10/1。狙ってもいない味方へ毎振りで当たっていたのを直す）
  // fenceClear：柵越しに届く間合い（馬上の突きは馬の図体の分だけ呼ぶ側が広げる。既定 2.2m）
  enemiesInArc(pos, heading, reach, halfAngle, team, over = false, allyMounted = false, fenceClear = 2.2, lockRef = null) {
    const out = [];
    const fx = Math.sin(heading), fz = Math.cos(heading);
    this.forNearIn(pos.x, pos.z, reach + 1, reach + 0.95, (o) => {
      // 討たれない武将も、手傷を負って退くまでは突ける（damage で下限に止める）
      const sameSide = o.team === team;
      // 討たれない武将（殿など invuln）は、味方の馬の的からは外す（うっかり主君を落馬させない）。狙ってもいない味方へは当たらない（lockRef と同じ時だけ）
      if ((sameSide && !(allyMounted && o === lockRef && !o.isPlayer && ((o.mounted && o.horse && !o.invuln) || (o.name && o.invuln && !o.woundOut)))) || !o.alive || o.gone || o.noTarget && !(o.aimOk && lockRef !== false && team === 0) || (o.invuln && o.woundOut)) return;   // aimOk：本人の側だけが突ける控えの兵（設楽原 K560）
      const dx = o.pos.x - pos.x, dz = o.pos.z - pos.z;
      if (o.naka && Math.abs(o.pos.y - pos.y) > 1.8) return;
      const d = hyp(dx, dz);
      // 的には体の太さ（半径 0.3m ほど、馬上は 0.6m）がある：穂先が体の端にかかれば当たる
      const rad = o.mounted ? 0.6 : 0.3;
      if (d > reach + 0.35 + rad) return;
      const cos = d < 0.01 ? 1 : (dx * fx + dz * fz) / d;
      if (halfAngle < Math.PI && cos < Math.cos(Math.min(1.4, halfAngle + Math.atan2(rad, Math.max(0.5, d))))) return;   // halfAngle が π なら、まわり全部
      // 槍や刀の向きから外れた兵には壁を調べない。乱戦の人数と当たる相手は保つ。
      // 12/30 K582：塀を挟んだ刃は両方か無しか。相手からこちらへ届く所（相手の側の塀の 2.5m 内）では、こちらの刃も届く。?v1kae=0 で前
      if (this.wallBetween(pos, team, o.pos, over, fenceClear) && !(KAESU && !sameSide && !o.isStruct && !this.wallBetween(o.pos, o.team, pos))) return;
      out.push({ u: o, d, cos });
    });
    out.sort((a, b) => a.d - b.d);
    return out;
  }

  // 位置に応じた音量と左右の定位で鳴らす
  // 遠くの音は、見えてから遅れて届く（音の速さ 340m/秒。25m より遠い時だけ）。待つ音は毎コマの smokes の所で鳴らす
  playFar(name, pos, vol = 1) {
    const P = this.playerUnit, d = P && pos ? hyp(pos.x - P.pos.x, pos.z - P.pos.z) : 0;
    if (d < 25) { this.play(name, pos, vol); return; }
    const q = this.sndPool.pop() || { at: 0, name: '', pos: { x: 0, y: 0, z: 0 }, vol: 0 };
    q.at = this.time + d / 340; q.name = name; q.vol = vol;
    q.pos.x = pos.x; q.pos.y = pos.y; q.pos.z = pos.z;
    this.sndQ.push(q);
  }
  play(name, pos, vol = 1) {
    // 騎馬が何頭も駆け直しても、蹄の要求を三秒以上あける。
    // 渡り口で水音と泥の音が切り替わっても、同じ群れの蹄を重ねない。
    // 軍の時刻で間引くので、音を鳴らさない計測でも連続要求を増やさない。
    if (name === 'hooves' || name === 'hoovesWet' || name === 'hoovesWalkWet' ||
        name === 'hoovesWade' || name === 'hoovesWadeQuick' || name === 'gallop') {
      if (this.hoofSoundAt > this.time) return;
      this.hoofSoundAt = this.time + (name === 'gallop' ? 4 : 3.2);
    }
    // 同じ音が一度にたくさん重なるときは、まとめて一つの大きな音にする（一斉射撃・弓の斉射・騎馬の群れ）
    const lim = SOUND_BUNCH[name];
    if (lim) {
      const s = this.sndBunch || (this.sndBunch = {});
      const clusters = s[name] || (s[name] = []);
      let r = null, oldest = null;
      for (const b of clusters) {
        if (!oldest || b.t < oldest.t) oldest = b;
        if (this.time - b.t <= 0.4 && b.hasPos === !!pos && (!pos || hyp(pos.x - b.x, pos.z - b.z) <= 12 && Math.abs((pos.y || 0) - b.y) <= 3)) { r = b; break; }
      }
      if (!r) {
        // 十六か所まで使い回す。遠い組の一発目をほかの組の斉射へ混ぜない。
        r = oldest && (this.time - oldest.t > 0.4 || clusters.length >= 16) ? oldest : { t: -9, n: 0 };
        if (!clusters.includes(r)) clusters.push(r);
        r.t = this.time; r.n = 0; r.hasPos = !!pos;
        r.x = pos?.x || 0; r.y = pos?.y || 0; r.z = pos?.z || 0;
      }
      if (this.time - r.t > 0.4) { r.t = this.time; r.n = 0; }
      r.n++;
      if (r.n > lim[0]) {
        // 短く揃った鉄砲は一斉射、間の空いた鉄砲はばらばらの音にまとめる
        const bunch = name === 'gun' && this.world.def.smallGunVolley && this.time - r.t <= 0.16 ? 'volleySmall'
          : name === 'gun' && this.time - r.t > 0.16 ? 'gunScatter' : lim[1];
        // 撃った数が多いほど厚く：九発目・十七発目で一斉の音をもう一つ重ねる
        if (lim[1] && (r.n === 9 || r.n === 17)) { name = bunch; vol *= 0.75; }
        else if (r.n !== lim[0] + 1 || !lim[1]) return;
        else { name = bunch; vol *= 1.1; }
      }
    }
    const v = this.hooks.volumeAt ? this.hooks.volumeAt(pos) : 1;
    const pan = this.hooks.panAt ? this.hooks.panAt(pos) : 0;
    withPan(pan, () => sfx(name, v * vol));
  }

  // 馬に乗せる・降ろす（乗り手の手・旗・馬印を鞍の高さへ）
  setMounted(u, on, horse) {
    if (on && this.world.def.noHorse && !(u.isPlayer && this.world.def.playerHorse) && !(this.world.def.namedHorse && u.type === 'busho' && u.name)) return;
    if (!!u.mounted === on || on && !(horse || u.horse)) return;
    const dy = on ? RIDE.y : -RIDE.y;
    for (const part of [u.hand, u.flag, u.uma]) if (part) part.position.y += dy;
    // 乗り手（体・脚・手・旗・馬印）は「鞍」の入れ物に入れ、馬の背の上下・前後の揺れをそのまま受ける
    const riderParts = [u.body, u.legL, u.legR, u.hand, u.flag, u.uma];
    if (on) {
      u.horse = horse || u.horse;
      if (u.horse !== u._horseHpFor) { u.horseHp = undefined; u.horseMax = undefined; u._horseHpFor = u.horse; }   // 乗り換えたら馬の体力を新しく
      if (u.horse.parent !== u.mesh) u.mesh.add(u.horse);
      u.horse.position.set(0, 0, 0); u.horse.rotation.set(0, 0, 0);
      if (!u.seat) { u.seat = new THREE.Group(); u.seat.matrixAutoUpdate = false; }
      u.seat.matrix.identity(); if (!u.isPlayer) u.seat.matrix.multiply(RIDE.fit); u.mesh.add(u.seat);
      for (const part of riderParts) if (part) u.seat.add(part);
      u.rideFix = true;
      seatLegs(u);
    } else {
      if (u.horse && u.horse.parent === u.mesh) u.mesh.remove(u.horse);
      for (const part of riderParts) if (part) u.mesh.add(part);
      if (u.human && u.human.root.parent === u.seat) u.mesh.add(u.human.root);
      if (u.seat) u.mesh.remove(u.seat);
      u.rideFix = false;
      u.legL.position.set(0.11, 0.74, 0); u.legR.position.set(-0.11, 0.74, 0);
      u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0);
      if (u.shinL) { u.shinL.rotation.set(0, 0, 0); u.shinR.rotation.set(0, 0, 0); }
    }
    u.mounted = on;
    if (u.body && u.body.userData.k1345) k1345Ride(u, on);   // K1345：K697 の形の体は座り姿・立ち姿を替える
    if (!on) { u.charging = false; u.cv = null; u.cvT = 0; u._chargeWait = null; }
  }

  // 塀・柵（seg の構え）に四方を囲まれた所か：八方へ 70m の線を引き、六方より多くが構えに当たれば曲輪の中
  walledIn(p) {
    const segs = this.structs.filter((s) => s.seg && !s.noCharge && !s.horse && s.alive !== false && !s.opened);
    if (segs.length < 4) return false;
    let hit = 0;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, dx = Math.sin(a) * 70, dz = Math.cos(a) * 70;
      for (const s of segs) {
        const [ax, az, bx, bz] = s.seg, ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-6) continue;
        const t = ((ax - p.x) * ez - (az - p.z) * ex) / den, v = ((ax - p.x) * dz - (az - p.z) * dx) / den;
        if (t > 0 && t < 1 && v >= 0 && v <= 1) { hit++; break; }
      }
    }
    return hit >= 6;
  }
  // 戦の始めの一度：曲輪の中では武将も騎馬の侍も降ろす（兵を置いてから塀を立てる戦があるため）
  rideCheck() {
    this._rideChk = true;
    for (const u of this.units) if ((u.autoHorse || u.type === 'cavalry' || u.horseBattle === 'foot') && u.mounted && this.walledIn(u.pos)) { const h = u.horse; this.setMounted(u, false); if (h && h.parent) h.parent.remove(h); u.horse = null; }
  }

  // 最初の戦闘更新で描き方が変わらないよう、支度の時にも呼ぶ。
  prepareDrawMaterials() {
    const hq = true;
    if (!!MAT.defines.UNIT_HQ !== hq) { if (hq) MAT.defines.UNIT_HQ = 1; else delete MAT.defines.UNIT_HQ; MAT.needsUpdate = true; MAT_I.needsUpdate = true; MAT_P.needsUpdate = true; refreshWaterMaterials(MAT); refreshWaterMaterials(MAT_I); refreshWaterMaterials(MAT_P); }
  }

  update(dt, focus, cam, frustum) {
    this._updT0 = performance.now();   // 12/12 クラウドし：一コマの兵の更新の始まり（笠の先作りが重いコマを避ける・army_combat.js hatWarmTick）
    COUNT_FRAME.n++;   // 隊の人数の覚えを新しいコマで捨てる（units_group.js の get count）
    if (F21SPLIT) f21Drain(this);   // F21（?f21split=1）：前のコマに湧いた兵の形をここで作る
    unitSpareTick();   // F21：兵の入れ物の先置きを一コマに一つ溜める（48 まで・?f21pool=0 で切）。F24 ?f24spare=1：160 まで・一コマ 1.5ms まで
    // 自動計測だけ。生成済みの兵の数と姿を保ち、判断・移動・押し合い・攻撃の当たりを進めない。
    if (window.__apx?.noai) {
      this.time += dt;
      for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];   // K738：番号で読む（for…of の入れ物を作らない・同じ順）
        if (!u.isPlayer) { u.vel.x = u.vel.z = u.mv.x = u.mv.z = 0; }
        this.animate(u, dt, hyp(u.pos.x - focus.x, u.pos.z - focus.z) < 45);
      }
      this.updateSmoke(dt); this.updateParticles(dt); this.updateStains(dt);
      return;
    }
    const draw = !isNoRender();
    this.prepareDrawMaterials();
    this.updateSpawnJobs();
    if (S.flagMotion) FLAG_T.value += dt;
    K2_T.value = FLAG_T.value;
    if (focus) FLAG_FOCUS.value.set(focus.x || 0, focus.y || 0, focus.z || 0);
    FLAG_W.value.set(WIND_STATE.dirX, WIND_STATE.dirZ);
    this.wind = Math.atan2(WIND_STATE.dirX, WIND_STATE.dirZ);
    this.time += dt;
    this.frameNo = (this.frameNo | 0) + 1;
    if (T14SP) SPILL.list.length = 0;   // 枠漏れの帯の兵の列は、この一回りで積み直す（描く側では空けない）
    if (F54ROOT && this._f54born?.length) { const L = this._f54born; let w = 0; for (let i = 0; i < L.length; i++) { const u = L[i]; if (!u._f54h) continue; if (this.frameNo - u._f54F > 2) { u._f54h = 0; if (u.mesh && !u.mesh.parent && !u.gone) this.scene.add(u.mesh); continue; } L[w++] = u; } L.length = w; }   /* ?f54root：生まれて二コマ過ぎても判じを通らなかった兵（すぐ休ませた兵など）は、前の通り描く（隠したままにしない） */
    if (F54VIS) { const t = performance.now(); if (this._f54pt && t - this._f54pt > 500) this._f54hold = t + 1000; this._f54pt = t; }   // 12/27 F54（?f54vis・司令塔）：前のコマから 500ms 超止まったら、その後 1 秒は描く・描かないの判じを保つ（下の霧の判じ）
    if (this.world) this.world._hEpoch = this.frameNo;   // 改修12：地形の高さの一コマの控えを新しく
    if (this._surr) surrenderSweep(this);   // 降参した者の連れ去り（考えの回らない兵も・army_morale.js）
    if (this.time >= (this._pruneAt || 0)) { this._pruneAt = this.time + 6; this.pruneGone(); }
    const noGate = !!(window.__apx && window.__apx.nogate);
    this.midPose = !(window.__apx && (window.__apx.nogate || window.__apx.nomid));   // 実機の試し x_nomid：18m 先の手足の二コマに一度を切って比べる
    const hot = (window.__heatBackgroundLevel || 0) >= 2;   // 端末がかなり熱い（画面外の兵の判断だけ粗くする）   // 実機の試し x_nogate：コマ数の間引きを切って比べる
    this._viewFrustum = frustum;
    // 12/11 改修08 t45：全兵の巡りを一つにまとめ、数える（army.scanN＝このコマの全兵の巡りの回数。__apx.scanold で前の分けた巡り）
    const scanOld = !!window.__apx?.scanold;
    this.scanN = 1;
    for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];
      if (!scanOld) u._tgtN = 0;
      if (draw) updateWaterBody(u, this.world, dt, this);
      if (!this.aftermath && u.alive) {
        gunWeather(this, u, dt);
        if (!u.isPlayer && !u.sidearm) rangedSupply(this, u, this.time);
      }
    }
    if (this.aftermath) {
      // 判断・攻撃・増援は進めず、既にある兵と煙だけを動かす。
      for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];
        const near = hyp(u.pos.x - focus.x, u.pos.z - focus.z) < 45;
        this.animate(u, dt, near);
      }
      this.updateSmoke(dt);
      this.updateParticles(dt);
      this.updateStains(dt);
      this.updateFalling(dt);
      this.updateLooseHorses(dt);
      return;
    }
    this.rebuildGrid();
    { const t0 = psB(); prepareQuality(this, focus, cam, frustum, dt); psE('humans', t0); }   // 改修26 の測り
    this.selectShadows(this.playerUnit?.pos || focus);
    this.budgetThinking = true;
    { const t0 = psB(); bodiesWorkerTick(this); psE('bodiesWorker', t0); }   // 押し合いの近傍の合計を別の芯へ（前のコマの答えを受け取り、今の位置を送る）
    // プレイヤーを狙って構えている敵（予備動作の表示と同時攻撃数の制限に使う）
    if (!this.threats) this.threats = [];
    this.threats.length = 0;
    this.playerShotAimers.length = 0;
    this.playerAttackers = 0;
    // 支度から振り切るまでを数える。射撃は近接の二人枠を塞がない。全員をたどるのは一度だけ。
    // 一人の敵へ向かう徒歩の数（_tgtN）も数える：群がらないよう crowdOk が見る（kaito 10/24）。
    if (scanOld) { this.scanN++; for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu]; u._tgtN = 0; } }
    const crowded = this._crowdList || (this._crowdList = []);
    crowded.length = 0;
    this.scanN++;
    for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];
      if (!u.alive) continue;
      const tg = u.target;
      if (tg && !tg.isStruct && !u.mounted && (u.sidearm || u.type !== 'gun' && u.type !== 'bow')) {
        tg._tgtN++;
        if (!scanOld && !tg.isPlayer && !u.isPlayer) crowded.push(u);   // 群がりの候補（下で _tgtN > 3 の相手だけ残す）
      }
      if ((u.atk?.ranged || u.atk?.bow) && u.atk.target.isPlayer) this.playerShotAimers.push(u);
      if ((u.atk && u.atk.target.isPlayer && !u.atk.bow) || (u.swing && !u.swing.done && u.swing.target && u.swing.target.isPlayer) || (u.charging && u.cv === 'in' && u.target && u.target.isPlayer && hyp(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 10)) this.threats.push(u);
      if (!u.fleeing && !u.group?.routed && (u.playerMeleeUntil > this.time || u.atk && u.atk.target.isPlayer && !u.atk.ranged && !u.atk.bow || u.swing && u.swing.target?.isPlayer)) this.playerAttackers++;
    }
    // 一人の敵に向かう徒歩は三人まで（kaito 10/24「ひしめき合うのはダメ」）。近い三人と打ち合い中の者は残し、
    //   寄せて行く途中の残りは狙いを外して判断し直させる（crowdOk がその敵を一秒半は選ばせない）。
    {
      // 前は全兵をもう一度巡った。今は上の数えの巡りで狙いを持つ徒歩だけを集めてあり、その中から相手に四人以上向かう者を残す（同じ順・同じ者）
      if (scanOld) {
        this.scanN++;
        for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];
          const tg = u.target;
          if (!u.alive || !tg || !(tg._tgtN > 3) || tg.isPlayer || tg.isStruct || u.mounted || u.isPlayer || !(u.sidearm || u.type !== 'gun' && u.type !== 'bow')) continue;
          u._crowdD = (u.pos.x - tg.pos.x) ** 2 + (u.pos.z - tg.pos.z) ** 2;
          crowded.push(u);
        }
      } else {
        let m = 0;
        for (let iu = 0; iu < crowded.length; iu++) { const u = crowded[iu], tg = u.target;
          if (!(tg._tgtN > 3)) continue;
          u._crowdD = (u.pos.x - tg.pos.x) ** 2 + (u.pos.z - tg.pos.z) ** 2;
          crowded[m++] = u;
        }
        crowded.length = m;
      }
      if (crowded.length) {
        crowded.sort(byCrowdTarget);
        let last = null, k = 0;
        for (let iu = 0, UA = crowded; iu < UA.length; iu++) { const u = UA[iu];
          const tg = u.target;
          if (tg !== last) { last = tg; k = 0; }
          if (++k <= 3 || u.atk || u.swing || u.bind || u._crowdD < 4.84) continue;
          u.target = null; u.aiT = 0; u.crowdSkip = tg; u.crowdSkipT = this.time + 1.5; tg._tgtN--;
        }
        crowded.length = 0;
      }
    }
    if (!this._rideChk) this.rideCheck();
    // 囲まれ具合を四分の一秒ごとに調べる。敵は槍の届く辺り、支えはすぐそばだけ。
    if ((this.crowdT = (this.crowdT || 0) - dt) <= 0) {
      this.crowdT = 0.25;
      const P = this.playerUnit;
      const c = this.crowdWork || (this.crowdWork = { foe: 0, ally: 0, sectors: 0, foe10: 0, ally6: 0 });
      c.foe = c.ally = c.sectors = c.foe10 = c.ally6 = 0;
      if (P && P.alive) this.forNear(P.pos.x, P.pos.z, 10, countPlayerCrowd, this);
      const { foe, ally, sectors, foe10, ally6 } = c;
      this.playerCrowd = foe;
      // 二方向以上から三人に寄られれば危険。遠い味方は目前の槍を止められない。
      const spread = sectors && (sectors & (sectors - 1));
      this.playerMobbed = !!(foe >= 3 && spread && ally < foe);
      this.playerSupport = ally;
      // 囲まれる前の知らせ：10m 内の敵が五秒で四人以上増え、6m 内に味方がいない時（battle.js が台詞と印を出す）。
      const hist = this._crowdHist || (this._crowdHist = new Int16Array(20));
      const hi = (this._crowdHi = ((this._crowdHi || 0) + 1) % 20);
      const before = hist[hi];
      hist[hi] = foe10;
      if (P && P.alive && foe10 - before >= 4 && ally6 === 0 && !this.playerMobbed) this.playerMobSoon = this.time;
      // 囲まれ具合や戦ごとの人数指定によらず、同時の斬り合いは二人まで。
      this.attackCap = 2;
      if (P) P.mobbed = this.playerMobbed;
    }
    this.updateGroups(dt);
    if (F93) f93Tick(this);   // F93 ?f93=1：隊ごとの「戦いの段か・一番近い敵の備」の帳（f93_hisshi.js・一秒に一度）
    if (T14) t14Tick(this);   // K1226p ?f93=1&t14=1（t14_hisshi.js・一秒に一度）
    this.duelTick(dt);
    // 遠景の大軍（world.js）が、本物の兵のいる所に重ならないよう道を譲らせる（0.7 秒ごと）
    if (this.world.yieldArmies && (this.yieldT = (this.yieldT || 0) - dt) <= 0 && !this.world.yieldWork?.pending) {
      const pts = this.yieldPoints;
      pts.length = 0;
      for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu]; if (u.alive && !u.gone && u.type !== 'dummy') pts.push(u.pos); }
      this.world.yieldArmies(pts, 0.7 - this.yieldT);
      this.yieldT = 0.7;
    }
    this.world.yieldArmyStep?.();
    this.lodT -= dt;
    const doLod = this.lodT <= 0;
    if (doLod) this.lodT = 0.4;
    // 11/21 K590②（cloud-32）：手綱（一騎一本の線＝一騎ごとに一回描く）は、三十 m より遠い騎馬では描かない（一画素の線でほぼ見えない）。
    //   遠い兵は腕の構え（units_model.js poseArms）が間引かれて、そこで消す決まりが届かないので、ここで 0.4 秒ごとに消す。近づけば poseArms が戻す
    const reinsInLod = doLod && !scanOld && !!REALCAP.high;   // 改修08：手綱の巡りは下の遠景の選びの巡りでまとめて見る
    if (doLod && !reinsInLod) for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu]; const R = u.riderModel?.reins; if (R && R.visible && !u.isPlayer && u.camD > 30) R.visible = false; }
    this.groundTick(dt, focus, cam);
    // 本物の兵（AI・当たり・動きを毎コマ計算する者）の上限：画質「低」は約120・「中」は約180（戦の数に関わらず）。
    // 本人から60m以内は必ず動かし、その外で近い者（camD が小さい）から選ぶ。あふれた分は u.farSim を立てて、遠い軽い軍勢と同じ GPU 任せの扱いへ回す
    // （名のある者・プレイヤーを狙っている者・打ち合っている最中の者は、絞りの対象から外して戦いを止めない）
    if (doLod) {
      const cap = REALCAP.high;
      let protectedCount = 0;
      if (cap) {
        const cand = this.lodCandidates;
        cand.length = 0;
        this.scanN++;
        for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu];
          if (reinsInLod) { const R = u.riderModel?.reins; if (R && R.visible && !u.isPlayer && u.camD > 30) R.visible = false; }
          if (!u.alive || u.type === 'dummy') { u.farSim = false; continue; }
          if (u.isPlayer || u.isSub || u.name) { u.farSim = false; protectedCount++; continue; }
          // 近くの兵は画質によらず戦わせる。遠い兵だけを従来の枠で間引く。
          if (u.focusD <= 60) { u.farSim = false; protectedCount++; continue; }
          // K715：鞍を失ったばかりの者は、空き馬へ戻る四十秒の間は百二十m まで本物の判断（遠景扱いは行き先が隊の持ち場だけで馬へ寄らない）
          if (rehorsing(this, u)) { u.farSim = false; protectedCount++; continue; }
          // 殿へ向かう一隊は、遠景扱いで判断ごと止めると出た場所で立ち尽くす。
          if (u.atk || u.swing || (u.target && u.target.isPlayer) || (u.group && u.group.focus && u.group.focus.alive && !u.group.isPlayerSquad)) { u.farSim = false; protectedCount++; continue; }
          // 11/18 K365（全戦の棒立ち・cloud-06）：遠景扱いの兵は狙いを毎コマ消されるので、22m 内の敵の1.2m 手前まで寄っても斬りかからず、
          //   隊ごと敵を前に二十秒立った（act bot「敵を前に20秒止まった」19〜58回の大半）。三・五 m 内に戦える敵がいる者だけ遠景から外す（上限の枠の数はそのまま）
          // 11/21 クラウド kaito2（K564 根白坂のパソコン：休む兵2800人に0.4秒ごと三・五 m の敵探し）：idleSkip の兵は組の五十m 内に敵がいない時だけ休むので、探さずに候補へ
          if (!u.idleSkip && !u.fleeing && !u.noTarget && u.group && !u.group.routed && !u.group.hidden && u.type !== 'gun' && u.type !== 'bow' &&
            this.nearestEnemy(u, 3.5, liveFoe)) { u.farSim = false; protectedCount++; continue; }
          // K645③（kaito 11/23「鉄砲隊は敵が届く所にいる間はずっと撃ち続ける（音も）」）：遠景扱いの鉄砲は狙いを毎コマ消され、本人から六十m 先の鉄砲隊が
          //   敵を前に黙っていた（天王寺・関ヶ原の鉄砲の放ちの大半が止まる訳）。筒を持つ鉄砲足軽は、組の撃てる遠さ（八十m）に戦える敵がいれば遠景から外す。
          //   外した分は上の枠（cap）から引くので、本物の兵の数は増えない（遠い槍・刀の者が先に遠景へ回る）
          if (!K645_OLD && u.type === 'gun' && !u.sidearm && !u.fleeing && u.gunAmmo !== 0 && u.group && !u.group.routed && !u.group.hidden && !u.group.ambush && u.group.fire !== false && gunFoeNear(this, u.group)) { u.farSim = false; protectedCount++; continue; }
          cand.push(u);
        }
        const keepN = Math.max(0, cap - protectedCount);
        if (scanOld || window.__apx?.farsort) {
          cand.sort(byCameraDistance);
          for (let i = 0; i < cand.length; i++) cand[i].farSim = i >= keepN;
        } else farPick(cand, keepN);   // 12/11 改修09 t45：sort をやめ、近い keepN 人を一度の選びで（同じ人を選ぶ）
      } else {
        for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu]; u.farSim = false; }
      }
    }
    // 影を落とすのは「影が画面に落ちる兵」だけ（光から見た向きで、画面に映る地面の範囲に重なる兵）。見た目は同じで影の描き込みが減る（10/21 熱）
    // 12/11 mini JPjoy 重さ：一人分の更新を _unitStep へ分けた。大きな update が型の違う兵で最適化の取り消し（wrong map）を繰り返し、
    //   一コマに一度しか呼ばれないので遅い走り方のまま何十コマも残っていた。一人分は一コマに数百回呼ばれ、取り消されてもすぐ最適化に戻る（中身は同じ）
    this.scanN++;
    if (ROOTREST) { for (let iu = 0, UA = this.units; iu < UA.length; iu++) { const u = UA[iu], d = rootRest(this, u, dt, doLod); if (d) this._unitStep(u, d, focus, cam, frustum, draw, noGate, hot, rootLod(u, doLod)); } }   // 12/27 重さの根 R1：画面の外の休む兵・遠景の兵は四コマに一度（root1227.js・?root1227=1 の時だけ）
    else for (let iu = 0, UA = this.units; iu < UA.length; iu++) this._unitStep(UA[iu], dt, focus, cam, frustum, draw, noGate, hot, doLod);
    // 移動後の升を判断と弾矢で共用し、升の境を越えた兵も取りこぼさない。
    this.rebuildGrid();
    if (K5KUBI && this.mountedList.length) clearNeck(this, dt);   // K1756-96：映る騎馬の首の下に居る徒歩を横へ（k5_umakubi.js・?k5kubi=0 で前）
    this.thinkWork.run(this);
    this.budgetThinking = false;
    if (draw) this.updateImpostors(cam);
    this.updateBullets(dt);
    this.updateArrows(dt);
    if (this.lethal) lethalTick(this, dt);   // 命懸けの戦場（lethal.js）
    if (this.missile) missileTick(this, dt);   // 弓・鉄砲の怖さ（missile.js）
    this.updateSmoke(dt);
    this.updateParticles(dt);
    this.updateStains(dt);
    this.updateFalling(dt);
    this.updateLooseHorses(dt);
  }

  // 12/11 mini JPjoy 重さ：update の一人分（上の説明）。continue は return に
  // 12/28 T14 ?cutsee=1 だけが呼ぶ（heichou_army.js・既定は切）：今のカメラで山の陰の兵に、描かない印を先に付ける。見える兵には触らない
  _seeBack(u, cam) {
    if (!cam || !this.world || this.world.ohView || !this.world.heightAt || window.__apx?.noterrocc) return;
    u._thR = undefined; u._fogSeeAt = 0;   // 前の答えは飛ぶ前のカメラの物。次のコマで必ず判じ直す
    if (!terrainHides(this.world, cam, u.pos, u)) return;
    u._fogSee = false; u._fogVat = false; u.camHidden = true; u.camAt = this.frameNo; u.mesh.visible = false; if (u.wpn) u.wpn.visible = false;
  }

  _unitStep(u, dt, focus, cam, frustum, draw, noGate, hot, doLod) {
      // 救助・足止め・遠景の更新を省く前に、倒れた相手への狙いを外す（使番も。戦の筋書きが将へ掛からせた後、倒れた将を狙い続けていた）。
      if (u.alive && u.target && !u.target.isStruct && (!u.target.alive || u.target.dying || u.target.gone || u.target.noTarget)) {
        const target = u.target;
        u.target = null; u.aiT = 0;
        if (u.atk?.target === target) u.atk = null;
        if (u.swing?.target === target && !u.swing.done) u.swing = null;
        if (u.bind?.o === target) u.bind = null;
      }
      // 使番の歩みは命を運ぶ処理だけで進める。骨と描画は通常の兵と共有する。
      if (u.isCourier) return;
      // 11/17 K168 クラウド kaito2：置かれた最初のコマと、筋書きで3m を超えて置き直された時（梯子を越えた新手・持ち場の引き直し）に、
      //   建物・屋敷・櫓（army.solids）の中に立つ者を外へ押し出す（全戦。伏見で開戦時に本陣・手勢が館の中に立っていた）
      // 11/28 K564（cloud-12・設楽原の柵の鉄砲衆 千余人）：戦の側が休ませた兵（idleSkip）は、置かれた時の一度の確かめの後は足もとを見ない（持ち場に立つだけで動かない）
      if (u.alive && !u.isPlayer && !u.climb && !u.perch && this.solids?.length && this.solidBlocked && !(u.idleSkip && u._spawnChkX !== undefined)) {
        const sx = u._spawnChkX;
        // 11/20 クラウド（⑤すり抜け・箕作の三の郭の小屋：脇備えの兵が箱の中に入ったまま、持ち場へ歩けず二十秒立っていた）：
        //   置き直しの時だけでなく、一秒ほどに一度も足もとを見る（櫓・建物の部屋の中の兵 u.naka・中の守りは見ない）
        const recheck = !u.naka && !u._interiorGuard && this.time >= (u._solidChkT || 0);
        if (recheck) u._solidChkT = this.time + 1 + (u.id % 7) * 0.05;
        if (sx === undefined || (u.pos.x - sx) ** 2 + (u.pos.z - u._spawnChkZ) ** 2 > 9 || recheck && this.solidBlocked(u, u.pos.x, u.pos.z)) {
          const ox = u.pos.x, oz = u.pos.z, oy = u.pos.y, wasIn = this.solidBlocked(u, ox, oz);
          for (let k = 0; k < 8 && this.solidBlocked(u, u.pos.x, u.pos.z); k++) { u._cpx = undefined; this.collide(u, 0.1); }
          // 11/19 K168：押し出す向きが塀・柵の線の向こうなら押し出しを捨て、線を越えない空きへ出す（下の solidEscape）
          if (wasIn && this.structs?.length && this.wallBetween({ x: ox, z: oz }, -1, u.pos)) { u.pos.x = ox; u.pos.z = oz; u.pos.y = oy; }
          // 11/17 K168：並んだ二つの箱（長屋・小田原の陣小屋）の継ぎ目に置かれた者は、両方の箱から押し返されて出られない → 近い空いた所を探して出す
          if (this.solidBlocked(u, u.pos.x, u.pos.z)) this.solidEscape(u);
        }
        u._spawnChkX = u.pos.x; u._spawnChkZ = u.pos.z;
      }
      // 倒れ切って固まった体・逃げ去った者は、もう何も計算しない（数が増えても重くならない）
      if (!u.alive && (u.gone || (u.death && !u.mounted && u.death.t >= DEATH_END && !u.death.aid && !(u.death.throe > u.death.th)) || (u.mounted && u.deadT >= 4))) {
        if (!u.gone && u.death?.poolP && !u.death.pool) this.k682Pool(u, u.death);   // K682 要件書14：倒れ切った体は十秒たったら血溜まりを置く（army_anim.js）
        return;
      }
      // 深手で倒れた者と搬送済みの者は、出血・攻撃・隊への復帰を進めない。
      if (u.gone && u.evacuatedWound) return;
      // 11/17 iMac n-nagashino（K356・設楽原の柵の全長の鉄砲衆）：戦の側が idleSkip を立てた兵（本人と敵から遠い、持ち場で立つだけの兵）は、
      //   この回の判断・足・手足・傷の計算を丸ごと休む（遠景の束（updateImpostors）は別の所で描く）。立てるのは戦の側だけ
      if (u.idleSkip && u.alive) {
        // 12/12 クラウド伊賀の持ち主（act bot 1414 128秒 gate：休ませた味方の鉄砲と弥助が、倒れた伊賀の侍を三秒より長く狙ったまま・28回）：休む兵は考えを通らず古い狙いが残る。倒れた・去った相手は休む間も外す（全戦共通）
        if (u.target && (u.target.alive === false || u.target.gone) && !u.target.isStruct) { u.target = null; u.atk = null; }
        // 12/11 F15：休む兵（idle_park.js・idle_far.js ほか＝場から外した体）も、霧の手前に居れば焼いた束で描く印だけ 0.25 秒ごとに付け直す（上の判断・足・手足は休んだまま）。?fogvat=0 で前
        if (FOGVAT && cam && u.mesh && !u.mesh.parent && !(u._fogSeeAt > this.time)) {
          u._fogSeeAt = this.time + 0.25 + (u.id % 7) * 0.01;
          const P = this.playerUnit, fogFar = this.world.scene?.fog?.far ?? 150;
          u._fogVat = !!P && !this.world.ohView && (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 <= Math.min(fogFar * 0.92, FOGVAT_FAR) ** 2 && !(!window.__apx?.noterrocc && this.world.heightAt && terrainHides(this.world, cam, u.pos, u));
        }
        return;
      }
      if (u.dying) { u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0; this.animate(u, dt, true); return; }
      woundTick(u, dt);
      if (u.alive && !u.isPlayer && u.hp <= 0) {
        if (u.invuln || u.mustLive || u.onWound) {
          u.hp = u.maxHp * WOUND_FLOOR; if (u.wounds) u.wounds.bleed = 0;   // 11/27 cloud-10：wounds の無い兵（関ヶ原 段9・act bot 777秒で二本とも TypeError で落ちた）
          if (!u.woundOut && !u.onWound) this.generalWounded(u, u.woundSource);
        } else if (u.woundSource && !u.woundSource.isPlayer && (this.heroFinishCap(u, u.maxHp, u.woundSource) < u.maxHp || u.takeNonPlayer != null)) {
          // 12/05 19:10 クラウド 紀州：戦が「本人の手で討たせたい」と決めた将（takeNonPlayer）は、味方の付けた傷の失血でも死なない（太田の雑賀の侍大将が味方117m先で失血死・全戦共通）
          // K189：味方の付けた傷の失血でも、名のある敵将のとどめは主人公に残す（待ちの決まりは heroFinishCap と同じ）
          u.hp = u.maxHp * 0.15; if (u.wounds) u.wounds.bleed = 0;
        } else if (u.isSub && this.subSpare?.(u)) { /* 12/27 文句の束13：組の者の失血の討死も歩みを通す（army_combat.js subSpare・旗の無い時は必ず false＝前のまま） */
        } else { this._k708R = (this._k708R || 0) + 1; try { this.kill(u, u.woundSource); } finally { this._k708R--; } }   // K708：本物の傷からの失血
      }
      if (u.dying) { u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0; this.animate(u, dt, true); return; }
      // 止め・遅回し中も、打たれた体のよろけは実時間で進める。
      const reactionExtra = dt * Math.max(0, (this.hitReactionScale || 1) - 1);
      if (u.hit && reactionExtra > 0) u.hit.t += reactionExtra;
      if (u.hitFlash > 0) u.hitFlash -= dt + reactionExtra;
      u.lastHitT += dt;
      const focusD = u.focusD;
      if (focusD <= 60 || rehorsing(this, u)) u.farSim = false;
      // 手足の省き・旗・判断の間引きは、本人とカメラの近い方で決める（開戦の引きや写真モードで、カメラの前の兵が棒立ちにならないように）
      const dist = F12CAMD ? focusD : Math.min(focusD, u.camD);   // 12/25 F12 ?f12camd=1（確かめの道具だけが付ける）：カメラの近さで判断の回り方を変えない（答えの照らしを揃える）
      const near = dist < 70;
      // 背後八歩の敵は、近づく足音と長い影で気付ける。音は全体で間引く。
      const P = this.playerUnit;
      const raidSense = this.world.def.raidSenseDistance || 0;
      let rear = u.alive && !u.isPlayer && P?.alive && u.team !== P.team && focusD < (raidSense || 8) &&
        !u.fleeing && !u.woundOut && !u.noTarget && !u.group?.hidden && Math.abs(u.pos.y - P.pos.y) < 1.8 &&
        (raidSense ? ((u.pos.x - P.pos.x) * Math.sin(P.heading) + (u.pos.z - P.pos.z) * Math.cos(P.heading)) / (focusD || 1) < 0.5 : this.behindOf(P, u));
      if (rear) {
        if (!(u.rearSenseAt > this.time)) { u.rearSenseAt = this.time + 0.25; u.rearClear = !this.wallBetween(u.pos, u.team, P.pos); }
        rear = u.rearClear;
      }
      if (rear && u.moving > 0.2 && !(this.rearStepAt > this.time)) {
        this.rearStepAt = this.time + 0.4;
        this.play(this.world.rainLevel > 0.3 ? 'stepWet' : 'step', u.pos, 1.2);
        if (this.hooks.onRearApproach) this.hooks.onRearApproach(u, P);
      }
      // 当たった人だけ、判断・足・得物の時計を同じ短い間止める。
      u.contactFrozen = !u.qualityAbstract && u.alive && !u.isPlayer && !u.dragging && u.contactStopT > 0;
      if (u.contactFrozen) {
        // 11/19 クラウド k365-cloud-07（越前30秒 874×402：カメラと本人の間 2.1m に立つ味方が画面の真ん中を塞いだ）：
        //   打たれて止まる間は下の「カメラのすぐ前の味方を消す」を飛ばしていたので、斬り合う味方が消えずに残った。止まる間も同じ決まりで消す
        if (draw && cam && P && u.team === P.team && !this.world.def?.nearAllyFadeRadius && !K742FADE) {
          const cd = hyp(u.pos.x - cam.x, u.pos.z - cam.z), dy = Math.abs(u.pos.y + 1.2 - cam.y);
          let blk = cd < 2.2 && dy < 2;
          if (!blk && cd < 6 && dy < 5) {
            const ax = P.pos.x - cam.x, az = P.pos.z - cam.z, L = hyp(ax, az) || 1, vx = u.pos.x - cam.x, vz = u.pos.z - cam.z;
            const along = (vx * ax + vz * az) / L, side = Math.abs(vx * az - vz * ax) / L;
            const lineY = cam.y + (P.pos.y + 1.2 - cam.y) * Math.max(0, Math.min(1, along / L));
            blk = along > 0 && along < L - 0.4 && side < 1.1 && (dy < 2.4 || lineY > u.pos.y - 0.2 && lineY < u.pos.y + 2);
          }
          if (blk && !u.camHidden) { u.camHidden = true; u.mesh.visible = false; if (u.wpn) u.wpn.visible = false; }
          u.camAt = this.frameNo;
        }
        u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0;
        u.contactStopT = Math.max(0, u.contactStopT - dt);
        // 足と得物は止めたまま、下知と敗走の判断だけ受け取る。
        u.aiT -= dt;
        if (u.aiT <= 0 || u.receivedSignal !== u.group.signalSerial || u.group.routed || u.fleeing) {
          this.think(u); u.aiT = unitThinkDelay(this.time, u.id, unitThinkInterval(this, u, dist));
          if (!signalWait(this, u.group, u)) u.receivedSignal = u.group.signalSerial;
        }
        return;
      }
      if (u.slipT > 0) u.slipT = Math.max(0, u.slipT - dt);
      if (doLod && u.alive) {
        // 徒歩兵は距離だけで脚を消さない。遠景は既存の軽い全身へ替える。
        // 全身を骨の人・焼いた動き・絵札で描く間は、元の脚だけを戻さない。
        u.legL.visible = u.legR.visible = (near || !u.mounted) && !u.efuda && !u.vatOn && !u.human?.root.visible;
        // K665②（kaito 11/25 伏見の写真「腰から下だけ黒い人の形」）：焼いた動き・骨の人から軽い全身へ戻る時、胴だけ隠れたまま
        //   脚が戻り、野に脚だけが立った（森部で一度直した物を全戦で）。脚を描く時は胴も描く
        if (u.legL.visible && u.body && !u.body.visible) u.body.visible = true;
        if (u.flag) u.flag.visible = (dist < 110 || this.world.ohView) && !(u.group && u.group.hideFlags && (!ROOT1227 || u.group.hidden || u.group.ambush || u.group._ai?.ambushWait || this.world.def?.battleKey === 'honnoji'));   // 根の直し②：指物を隠すのは隠れた備（伏兵）と本能寺だけ   // 引きの視点（world.ohView・K106）は遠い戦線の旗も
        // 11/19 クラウド山崎：戦が nearAllyFlagHide（m）を決めた時は、カメラの間近の味方の指物・幟を描かない（手前の幟の林が画面の三分の一を塞いだ）
        if (!K1222FLAG && u.flag && u.flag.visible && this.world.def.nearAllyFlagHide && u.team === 0 && !u.isStandard && !u.isUma && u.camD < this.world.def.nearAllyFlagHide) u.flag.visible = false;
        // 11/20 iMac 足軽の係・長（kaito 11/19「幟が兵の前を壁のように塞ぐ」の本題は本人の視点の近さ）：全戦で、カメラの六m内に入った幟・隊旗（flagScale 1.8 以上）は
        //   布の幅を巻いた幟のように細くし（六m で元の幅・三m で一割半）、二・七m より内は布を描かない。兵の体・竿を持つ手・並の指物はそのまま。
        //   本人の組は幟を負わない（spawnSteps）ので、塞ぐのは隣の備の幟持ち。持ち場は動かさず、カメラに近い時の布だけ細くする。?nearflag=0 で前
        if (K1222FLAG && u.flag && u._flagSx0 != null && u.flag.scale.x !== u._flagSx0) { u.flag.scale.x = u._flagSx0; u.flag.updateMatrix(); }   // 前に細くした布を元の幅へ
        if (!K1222FLAG && u.flag && NEAR_FLAG_THIN && (u.look?.flagScale || 1) >= 1.8 && !u.isStandard && !u.isUma) {
          const sx0 = u._flagSx0 ?? (u._flagSx0 = u.flag.scale.x), d = u.camD ?? dist;
          if (d < 6) {
            if (d < 2.7) u.flag.visible = false;
            else { const k = Math.max(0.15, (d - 3) / 3); if (Math.abs(u.flag.scale.x - sx0 * k) > 0.01) { u.flag.scale.x = sx0 * k; u.flag.updateMatrix(); } }
          } else if (u.flag.scale.x !== sx0) { u.flag.scale.x = sx0; u.flag.updateMatrix(); }
        }
      }
      // 画面の外にいる兵は手足の動きを省く
      const detailWake = !F12CAMD && u.qualityWasOffscreen && !u.offscreen;   // 12/25 F12 ?f12camd：画面に入った時の考え直しをしない
      if (detailWake) { u.detailNextAt = 0; u.detailSenseAt = 0; }
      // カメラのすぐ前にいる兵は消して視界を確保する
      if (draw && cam && u.alive && !u.isPlayer) {
        u.spearNearCamera = false; u.spearThruCam = false; u.spearCamD = Infinity;
        const cd = hyp(u.pos.x - cam.x, u.pos.z - cam.z);
        // 消すのは味方だけ（自分のすぐ横で斬り合っている者は除く）。敵は、カメラが体の中に入るほど近い時（0.6m）だけ消す
        //   （斬り合う相手・打ちかかってくる敵が、カメラの近くで透けて見えなくならないように）
        const P = this.playerUnit;
        // 敵は近くても消さない（乱戦で敵が急に消えた。テストプレイの声 10/24）
        const lim = u.team !== (P ? P.team : 0) ? 0 : (u.target && u.target.alive && !u.target.isStruct && P && hyp(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 1.6 ? 0.6 : 2.2);
        // 11/21 クラウド（樫井 201秒 874×402）：馬上の味方は馬の体が長く、2.2m・幅 1.1m の決まりの外から本人を丸ごと隠した。def.mountedAllyView の戦だけ馬上の味方は 3.2m・幅 1.7m まで消す
        const wideM = u.mounted && lim > 1 && this.world.def?.mountedAllyView;
        const fadeAlly = K742FADE && P && u.team === P.team;   // K742 根③：味方は消さず描く直前の透かしへ
        let hide = !fadeAlly && cd < (wideM ? 3.2 : lim) && Math.abs(u.pos.y + 1.2 - cam.y) < 2;
        // 味方がカメラと自分の間の細い道（幅 1.1m）に立って前の敵を隠す時も消す（B012。6m まで）
        // 11/19 クラウド伊賀：山道で視点を頭の上三m へ上げると、高さの差 2.4m を超え、目の前の味方の背が本人を隠した（240秒の写真）。
        //   その所での視線の高さ（カメラ→本人の胸）が味方の体（足〜頭）を通る時も消す。
        if (!hide && !fadeAlly && cd < 6 && P && u.team === P.team && Math.abs(u.pos.y + 1.2 - cam.y) < 5) {
          const ax = P.pos.x - cam.x, az = P.pos.z - cam.z, L = hyp(ax, az) || 1, vx = u.pos.x - cam.x, vz = u.pos.z - cam.z;
          const along = (vx * ax + vz * az) / L, side = Math.abs(vx * az - vz * ax) / L;
          const lineY = cam.y + (P.pos.y + 1.2 - cam.y) * Math.max(0, Math.min(1, along / L));
          hide = along > 0 && along < L - 0.4 && side < (wideM ? 1.7 : 1.1) &&
            (Math.abs(u.pos.y + 1.2 - cam.y) < 2.4 || lineY > u.pos.y - 0.2 && lineY < u.pos.y + 2);
        }
        // 横や斜め後ろの味方の槍も、カメラの三メートル以内なら得物だけ隠す。
        // 端点は使い回し、近い槍だけ実際の構えを世界の位置へ直す。
        if (!hide && P && u.team === P.team && u.wpn && (u.wpnKind || u.lookWeapon) === 'spear' && cd < (u.wpn.userData.spec?.L || 6.3) + 4) {
          const w = u.wpn;
          w.updateWorldMatrix(true, false);
          _camTip.set(0, 0, w.userData.tip ?? 2).applyMatrix4(w.matrixWorld);
          const flex = w.userData.flex;
          if (flex?.on) {
            flex.b.updateWorldMatrix(true, false);
            _camTip.set(0, 0, flex.G.tip - flex.G.j2).applyMatrix4(flex.b.matrixWorld);
          }
          _camButt.set(0, 0, w.userData.butt ?? -1.6).applyMatrix4(w.matrixWorld);
          const dx = _camTip.x - _camButt.x, dy = _camTip.y - _camButt.y, dz = _camTip.z - _camButt.z;
          const len2 = dx * dx + dy * dy + dz * dz;
          const t = Math.max(0, Math.min(1, ((cam.x - _camButt.x) * dx + (cam.y - _camButt.y) * dy + (cam.z - _camButt.z) * dz) / (len2 || 1)));
          const spD = Math.hypot(_camButt.x + dx * t - cam.x, _camButt.y + dy * t - cam.y, _camButt.z + dz * t - cam.z);
          u.spearNearCamera = spD <= 3; u.spearCamD = spD;
          // 12/08 kaito（関ヶ原 段5「長い槍が画面を斜めに何本も横切り、カメラが槍の中を通っている」）：柄がカメラの一・二m 内を通る味方の槍だけ薄くする（A4 の「近いだけでは薄くしない」はそのまま）。?spthru=0 で前
          u.spearThruCam = SPTHRU && spD <= 1.2;
        }
        // 霧の外の敵は体・旗・軽い遠景への置き換えも隠す。近づけば戻す。
        //   霧・林・煙の見通しは一人ずつ時をずらして 0.12 秒ごとに調べ直す（毎コマ全ての敵で煙の粒を全てたどると重い）
        //   11/18 kaito「遠くは描かない」：味方も同じ。霧の無い戦は 150m より先を描かない（数・動き・当たりはそのまま、描くだけ止める）
        //   11/20 クラウドわ（kaito_now 2 本能寺）：戦が bodySight（m）を決めた時は、霧の見通しが短くてもそこまで体を描く（指物は 110m まで出るので、通りに旗だけが立ち兵の体が無かった）
        if (P && u !== P) {
          if (!(u._fogSeeAt > this.time) && !(F54VIS && (u._fogSee || !T14HAN && u._fogVat) && performance.now() < (this._f54hold || 0))) {   /* ?f54vis：止まりの後 1 秒は、描いていた兵を隠す・束へ渡す判じをしない（止まりの後はカメラも兵も一度に動き、映っていた兵を消していた・岩崎 t07・設楽原） */ u._fogSeeAt = this.time + 0.12 + (u.id % 7) * 0.01; const vis = Math.max(Math.min(this.world.vis ?? Infinity, this.world.scene?.fog?.far ?? 150), this.world.def?.bodySight || 0); // K153・K615①・K627①（12/04 kaito「遠くから近づくと消える・急に本物に替わる」）：晴れた戦は霧の端（携帯 250m ほど）が兵を描く遠さ（110m）よりずっと先にあり、
            //   霧に隠れないまま 110m の線で備が丸ごと一コマで現れ・消えた（姉川 348秒：味方 56 人が一度に）。霧が先にある時だけ、描き始めの遠さを兵ごとに 88〜112% に散らし（真ん中は前と同じ＝描く数の平均は変えない）、
            //   一人ずつ入れ替わる形にする（数・動き・当たりは同じ）。線の上で出たり消えたりしないよう、見えている兵は 4m 先まで残す。?k153=0 で前
            const fogFar = this.world.scene?.fog?.far ?? 150;
            const lim = K153_SPREAD && fogFar > vis * 1.08 ? vis * (0.88 + 0.24 * ((u.id * 0.6180339887) % 1)) + (u._fogSee ? 4 : 0) : vis;
            let fd2 = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
            if (F12RING && cam) { const c2 = (u.pos.x - cam.x) ** 2 + (u.pos.z - cam.z) ** 2; if (c2 < fd2) { if (fd2 > lim * lim && c2 <= lim * lim) globalThis.__f12ringN = (globalThis.__f12ringN || 0) + 1; fd2 = c2; } }   // 数えは確かめの道具の為（輪の内に入れた回数・旗の時だけ）
            const f54prev = !!(u._fogSee || u._fogVat), f54inF = !!frustum && frustum.intersectsSphere(_f54Sph.set(_f54Sph.center.set(u.pos.x, u.pos.y + 1.8, u.pos.z), 2.6)); const f54was = (F54VIS || F54ROOT) && f54prev && f54inF;
            u._fogSee = this.world.ohView || fd2 <= lim * lim;
            u._fogVat = FOGVAT && !u._fogSee && fogFar > vis * 1.08 && fd2 <= Math.min(fogFar * 0.92, FOGVAT_FAR) ** 2 && !!cam && !(!window.__apx?.noterrocc && this.world.heightAt && terrainHides(this.world, cam, u.pos, u));
            // 12/11 kaito「見えていない所・後ろは一切描かない」（JPjoy 8800）：山・丘の陰の兵は描かない（地形の遮り）。カメラから兵の指物の先（足から 3.6m）への線の下に、
            //   途中の地面が 0.5m 以上出ていれば隠す（八点を調べる・0.12 秒ごと）。数・動き・当たりはそのまま。?apx の noterrocc で前の通り
            if (u._fogSee && cam && !this.world.ohView && !window.__apx?.noterrocc && this.world.heightAt && !(F54ROOTTH && f54was)) u._fogSee = !terrainHides(this.world, cam, u.pos, u);
            if (F54ROOT && globalThis.__f54dbgOn && !u._fogSee && (u.mesh?.visible || u.imp) && !u.camHidden && (!globalThis.__f54dbgOn.length || (u.group?.name || '').includes(globalThis.__f54dbgOn))) { const D = globalThis.__f54dbg || (globalThis.__f54dbg = []); if (D.length < 300) D.push([+this.time.toFixed(2), u.id, u.group?.name || '', f54was ? 1 : 0, f54prev ? 1 : 0, f54inF ? 1 : 0, fd2 <= lim * lim ? 1 : 0, Math.round(Math.sqrt(fd2))]); }   /* 12/28 F54 確かめ（?f54root・__f54dbgOn の時だけ）：描いていた兵が隠れた時の判じの材料 */
            if (F54VIS && f54was && !u._fogSee && !u._fogVat) { if (fd2 <= lim * lim) u._fogSee = true; else if (FOGVAT && fogFar > vis * 1.08 && fd2 <= Math.min(fogFar * 0.92, FOGVAT_FAR) ** 2 && cam) u._fogVat = true; else if (F54VIS2 && FOGVAT && cam && fd2 <= FOGVAT_FAR * FOGVAT_FAR) u._fogVat = true; else u._fogSee = true; }   // 12/27 F54（司令塔）：軽い束の帯が無い（霧の遠さが vis の 1.08 倍に届かない・帯の外）時は、映っている兵を本物のまま残す（帯へ渡せない兵は消さない。画面の外へ出れば次の判じで描かなくなる）   // ?f54vis：映っていた兵は地形の陰の判じで消さない
            if (K0102YK && (u._fogSee || u._fogVat) && cam && this.yamaKage(cam, u)) { u._ykOn = this.time; u._fogSee = false; u._fogVat = false; }   // _ykOn＝この判じが隠した時（確かめの道具 o1_yama_ana.mjs が読む）
          }   // 描く・描かないは霧で見えなくなる遠さで決める（判断の見通しより手前で消さない。稲生 54）
          if (!u._fogSee && !(T14WATA && u._fogVat && u.human?.root?.visible)) hide = true;
          if (hide && !u._fogSee && u._fogVat && (F15KIBA && u.mounted && !(typeof window !== 'undefined' && window.__apx?.f15kiba0) || F15FV2 && !u.vatOn && !(typeof window !== 'undefined' && window.__apx?.f15fv20))) {
            if (this._f15kF !== this.frameNo) {   // コマの始め：前のコマの候補の遠さ（二乗）から 24 番目に近い値を線にする
              this._f15kF = this.frameNo; this._f15kN = 0; const n = Math.min(this._f15kC || 0, _f15D.length);
              if (F15NEAR && n > 24) { const a = _f15D.subarray(0, n).sort(); this._f15kR = a[23]; } else this._f15kR = Infinity;
              this._f15kC = 0;
            }
            const d2 = P ? (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 : 0;
            if ((this._f15kC || 0) < _f15D.length) _f15D[this._f15kC++] = d2;
            if (this._f15kN < 24 && d2 <= (this._f15kR ?? Infinity)) { this._f15kN++; hide = false; u._f15show = this.frameNo; }
            else if (F15SPILL && !u.mounted) { if (u._vatNo || !u.vatL || !u.vatR) { hide = false; u._f15show = this.frameNo; } else if (SPILL.list.length < 512) SPILL.list.push(u); }   // 枠から漏れた帯の兵：束で描く（載れない兵だけ今の体・f15_spill.js）
            else if (F15SPILL) { hide = false; u._f15show = this.frameNo; }
          }
        }
        // 有岡では近い味方を描画直前に透かす。ここで消すと透かす対象からも外れてしまう。
        if (this.world.def && this.world.def.nearAllyFadeRadius && P && u.team === P.team) hide = false;
        // 部品だけの姿（骨の人・VAT の前）の扱いは、人と VAT を選んだ後の humans_runtime.js の formGuard が決める（倒れた・止まった兵も含めて。no_pop）
        // 11/21 K470（cloud-37）：カメラの十二m 内の味方を戻すのは、最後に隠すべきだった時から 0.8 秒たってから（本人の脇の槍組が一秒に何度も消えて現れ、点滅して見えた・戸次川 8〜10m）
        if (P && u.team === P.team && cd < 12) { if (hide) u._chT = this.time + 0.8; else if (u.camHidden && (u._chT || 0) > this.time) hide = true; }   // 隠すのはすぐ・戻すのは隠れてから 0.8 秒たって（塞ぐ間は必ず消える）
        // 12/19 K365 F55（1.11「近づくと消える兵」本能寺・?f55near=1 で入、既定 切）：本能寺の前夜に隠した明智の隊（honnoji/zenya.js の hideFoes・g._zenyaHid）の兵を、
        //   ここで毎コマ見せ直していた（隠すのは四半秒ごと）。本人が近い時だけ通る所で、間近の敵が見えては消えるのを繰り返した。前夜の間は見せ直さない（隠した隊の兵は前の通り描かない）
        if (F55NEAR && u.group?._zenyaHid) hide = true;   // _zenyaHid を付けるのは honnoji/zenya.js だけ
        if (hide && this.k89on && !u.camHidden && u.mesh.visible && cd > 12 && !u.group?._zenyaHid) hide = false;   // K1889：撃った先を寄せて見せる間は、映っている兵を遠さで隠さない
        u.camHidden = hide; u.camAt = this.frameNo; if (u._f54h) { u._f54h = 0; if (!u.mesh.parent && !u.gone) this.scene.add(u.mesh); }
        u.mesh.visible = !hide;
        // 得物はカメラのすぐ前（体ごと消す 2.2m）まで見せる。隠すと手だけが宙を握って見える（鉄砲・弓・刀は近くても隠さない）
        // u.noWpn：得物を手に持たない間（本能寺の前夜の茶会・能・寝床。11/19 kaito「茶会も、寝る時も刀を持ったまま」）
        if (u.wpn && !(u.human && u.human.cmdHid)) u.wpn.visible = !hide && !u.noWpn && !u.sayaIn && dist < 95 && (((cd > lim || fadeAlly) && (A4_HOLD || !u.spearNearCamera)) || (u.wpnKind || u.lookWeapon) !== 'spear');   // 体を消した兵の槍だけが宙に浮かない（11/19 伊賀 240秒）
        // 乱戦の槍も指物と同じく、カメラと自分の間にある近い味方の分だけ薄くする（画面の真ん中を塞がないように）
        if (u.wpn && u.wpn.visible && !u.isSub && (u.wpnKind || u.lookWeapon) === 'spear') {
          let wfade = false;
          // 12/14 kaito（関ヶ原「近くに行くと、味方の持ってる槍とかが消える」）：自分の前の扇（本人の五m 先まで）と狙う敵への線に掛かる味方の槍を三割の濃さへ薄めていたので、
          //   隊へ寄るほど味方の槍が消えて見えた。味方の槍を薄めるのは柄がカメラの一・二m 内を通る時（spearThruCam）だけ。?k1214=0 で前
          if (!K1214_GEAR && cd < 9 && !this.world.def.solidSpearView) {
            const P = this.playerUnit;
            if (cd < 3.2 && u.team === P?.team && !A4_HOLD) wfade = true;
            else if (P && u.team === P.team) {
              const ax = P.pos.x - cam.x, az = P.pos.z - cam.z, L = hyp(ax, az) || 1;
              const vx = u.pos.x - cam.x, vz = u.pos.z - cam.z;
              const along = (vx * ax + vz * az) / L;
              const side = Math.abs(vx * az - vz * ax) / L;
              wfade = along > 0 && along < L + 5 && side < 1.0 + along * 0.4;
            }
          }
          // youken A4（12/03 クラウド Sanae・kaito「槍足軽に近づくと手に何も無い」）：カメラの三m 内を通る味方の槍を消し（spearNearCamera）、3.2m 内の味方の槍を三割の濃さへ薄くしていたので、
          //   寄ると槍足軽の手に何も無く見えた。近さだけでは消さず薄くもしない（本人との間を塞ぐ時・狙う敵を隠す時だけ薄く。上と下の決まりのまま）。?a4=0 で前
          if (u.spearThruCam) wfade = true;
          const viewTarget = this.missionMarkedEnemy;
          if (!(K1214_GEAR && u.team === this.playerUnit?.team) && !this.world.def.solidSpearView && viewTarget?.alive && u !== viewTarget && u !== this.playerUnit &&
              u.team === this.playerUnit?.team && cd < 24 && flagBlocksView(u.wpn, cam, viewTarget.pos, 0)) wfade = true;
          if (!u.wpnMat) u.wpnMat = u.wpn.material;
          // 12/19 F12（kaito K159「どんな時も透けさせない」・山崎 31 秒：カメラの 4m 前の味方の槍が三割の濃さで透けた）：?f12opaque=1 の時は槍を薄めない（濃いまま。レンズに触れる近さは player_view が描く間だけ避ける）
          UX(u)._f12fade = wfade;   // 12/19 F12：切なら薄めていた槍の印（?f12opaque の縮めはこの槍だけ）
          if (F12O.on) wfade = false;
          if (wfade !== !!u.wpnFaded) { u.wpnFaded = wfade; u.wpn.material = wfade ? fadedWeapon(u.wpnMat) : u.wpnMat; }
        }
      }
      // 自分と狙う一人への視線を塞ぐ手前の旗だけ隠す。
      if (draw && cam && u.alive && (u.flag || u.standardFlag)) {
        for (let i = 0; i < 2; i++) {
          const f = i === 0 ? u.flag : u.standardFlag;
          if (!f) continue;
          f.visible = dist < 110 && !u.group?.hideFlags;
          // 12/24 Kaito perf22（K1224FL）：下の答え（fade）を使うのは「稲生でなく、K1222FLAG ならカメラの一・二m 内」の旗だけ（下の if と同じ式）。使わない旗は視線の確かめを呼ばない
          if (K1224FL && !(this.world.def.battleKey !== 'inou' && (!K1222FLAG || u.camD < 1.2))) continue;
          const target = this.missionMarkedEnemy;
          // 桶狭間・稲生では本人を見分ける無地の金旗を消さず、周りの旗だけ薄くする。
          const keepSelfFlag = (this.world.def.battleKey === 'okehazama' || this.world.def.battleKey === 'inou' || this.world.def.keepSelfFlag) && u.isPlayer && f === u.flag;   // world.keepSelfFlag：その戦も本人の金の小旗を消さない（杭瀬川 11/19）
          // kaito_play_1211 の12（12/11 kaito「近づくと旗が消える」）：本人への視線を塞ぐと隠すのは幟・隊旗（flagScale 1.8 以上）だけ。背の小さな指物は細く、本人を隠さないので残す。?k1211flag=0 で前
          const smallSashi = K1211FLAG && f === u.flag && (u.look?.flagScale || 1) < 1.8 && !u.isStandard;
          // K1224FL：二本目で行列の作り直しを省く（keep）のは、一本目をこの旗に本当に当てた時だけ（前は「九m 内」で渡し、ほかの兵の旗の確かめが間に入る事に頼っていた）
          let viewed = false;
          const fade = !keepSelfFlag && f.visible && (u.camD < 9 && !smallSashi && (viewed = true, flagBlocksView(f, cam, this.playerUnit?.pos)) ||
            target?.alive && u !== target && u.camD < 28 && flagBlocksView(f, cam, target.pos, 0, K1224FL ? viewed : u.camD < 9));   // F21：一本目を当てた旗は、二本目で根までの行列を作り直さない（答えは同じ）
          // 視線を塞ぐ旗は透かさずに隠す。半透明の白い板を写さない。
          if (fade && this.world.def.battleKey !== 'inou' && (!K1222FLAG || u.camD < 1.2)) f.visible = false;
          if (!K1224FL) fadeViewFlag(f, false);
        }
      }
      // 救助中は既にいる仲間を使い、判断・攻撃を止める。移動は負傷兵の側で一度だけ進める。
      if (u.alive && u.dragging) {
        const d = u.dragging;
        if (d.gone || !d.death?.aid || d.death.helper !== u || u.fleeing || u.stagger > 0 || u.lastHitT < 0.6 ||
          K1227DRG && !((u._closeChkT = (u._closeChkT || 0) - dt) > 0) && (u._closeChkT = 0.5, this.nearestEnemy(u, 3.5, DRG_FOE))) {
          if (d.death?.helper === u) {
            this.endAid(d); d.death.aid = true;
          }
          if (u.wpn) u.wpn.visible = true;
          u.dragging = null; u.vel.x = u.vel.z = 0; u.moving = 0; u.aiT = 0;
        } else { if (F58_DRAG && d.death.mercyT == null && u.wpn) u.wpn.visible = false; u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0; this.animate(u, dt, near); return; }   // F58_DRAG：上の「得物を見せる」決めが毎コマ見せ直すので、引きずる間はここで隠し直す
      }
      if (!u.alive || u.isPlayer || u.type === 'dummy') { u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0; this.animate(u, dt, near); return; }
      if (u.guarding > 0) u.guarding = Math.max(0, u.guarding - dt);
      const detailRate = !CPU_LEAN || u.farSim || u.qualityAbstract || detailWake ? 0 : detailInterval(this, u, dist);
      if (u.farSim || u.qualityAbstract) {
        // 遠景は行き先だけ部隊の時計で選び、足は毎コマ進める。
        u.target = null; u.atk = null; u.swing = null; u.bind = null;
        u.qualityMoveDt = (u.qualityMoveDt || 0) + dt;
        u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0;
        if (u.confused > 0) u.confused = Math.max(0, u.confused - dt);
        u.cd -= dt; u.aiT -= dt;
        if (u.reload) { if (u.moving > 0.05 || u.fleeing) u.cd += dt; else u.reload.t += dt; if (u.cd <= 0) u.reload = null; }
        if (u.stagger > 0) u.stagger = Math.max(0, u.stagger - dt);
        const farOrderChanged = u._farOrder !== u.group.order || u._farSignal !== u.group.signalSerial || u._farFleeing !== u.fleeing;
        if (!u._farWant || farOrderChanged || u.qualityMoveDt >= 0.6) {
          const g = u.group; u.qualityMoveDt = 0;
          u._farOrder = g.order; u._farSignal = g.signalSerial; u._farFleeing = u.fleeing;
          const slot = g.slotPos(u.slot, g.initial, u.qualityPoint || (u.qualityPoint = { x: 0, z: 0 }));
          // 攻める隊は、遠景でも指定された相手へ持ち場ごと進む。
          const aim = g.focus;
          if (aim?.alive && !aim.noTarget && !aim.opened && g.order === 'attack' && !g.hidden && !g.routed && !u.fleeing) {
            const point = aim.pos || this.targetPoint(aim, u);
            slot.x += point.x - g.anchor.x; slot.z += point.z - g.anchor.z;
          }
          // 11/18 クラウド（鳶ヶ巣山）：攻め口の道（g.assault）を持つ隊も、遠景では持ち場（出た所）に立ち続け、本人から60m 外の槍組が
          //   五つの砦のどこにも寄せず、砦は時計だけで落ちていた。遠景でも攻め口の道の次の点へ、一人ずつ少しずらして歩かせる
          if (g.order === 'assault' && g.assault && !g.routed && !u.fleeing) {
            const st = g.assault(u);
            let sx = st && (st.pos ? st.pos.x : st.x), sz = st && (st.pos ? st.pos.z : st.z);
            // 11/18 クラウド 長篠城の持ち主（act bot 96秒 w1：梯子の寄せ6人＝皆遠い兵が、狙いの塀（seg だけで x・z の無い物）へ歩けず、出た所 (-11,-42) で一点に重なる★★）：
            //   塀の線が狙いなら、線の上の一番近い点から自分の側へ一・五m 手前を行き先にする
            if (st && st.seg && !Number.isFinite(sx)) {
              const sg = st.seg, ax = sg[0], az = sg[1], bx = sg[2], bz = sg[3], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
              const t = Math.max(0, Math.min(1, ((u.pos.x - ax) * ex + (u.pos.z - az) * ez) / l2)), px = ax + ex * t, pz = az + ez * t;
              const dx = u.pos.x - px, dz = u.pos.z - pz, d = hyp(dx, dz) || 1;
              sx = px + dx / d * 1.5; sz = pz + dz / d * 1.5;
            }
            if (Number.isFinite(sx) && Number.isFinite(sz)) { const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m); slot.x = sx + Math.sin(a) * r; slot.z = sz + Math.cos(a) * r; }
          }
          // 11/13 クラウドか K074：遠景の軽い兵も、持ち場・攻めの隊は 22m 内の敵へ自分で歩み寄る（持ち場から30m まで）。前は持ち場で敵を前に立ち続けた
          const o = g.order;
          if ((o === 'hold' || o === 'yari' || o === 'attack' || o === 'assault' || o === 'charge' || o === 'idle') &&
              !g.hidden && !g.routed && !u.fleeing && !u.noTarget) {
            // 11/20 K469（刀根坂の数え：持ち場の遠い兵が、敵が22m の境目にいると寄る・戻るを繰り返した）：寄り始めは22m・やめるのは26m と幅を持たせる
            const foe = this.nearestEnemy(u, u._farApp ? 26 : 22, liveFoe);
            // 11/18 夜50-04（小谷 act bot 251秒 kyogoku・562秒 cut：味方の新手・信長の旗本の絵の兵12人が hold のまま、塀・木戸の向こうの敵へ寄って
            //   塀の際の一点に重なり、渦に散らしても0.6秒ごとに塀へ戻った）：塀・柵の向こうの敵へは寄らず持ち場に立つ
            // 11/18 クラウド 長篠城の持ち主（act bot 151秒 w1：塀に付いて守る西の槍の組5人＝皆遠い兵が、塀の外の寄せ手へ歩み寄って塀ぎわ (-24,-24) に重なる★★）：
            //   塀に付いて守る組（g.wallGuard）は、敵が塀の向こうなら近い兵（army_think.js）と同じく持ち場のまま塀越しに構える
            //   （味方の塀は 2.5m 内だと wallBetween が見ないので、塀に付いて立つ組は持ち場から team -1 で見る）
            u._farApp = !!(foe && hyp(foe.pos.x - slot.x, foe.pos.z - slot.z) < (u._farApp ? 34 : 30) && !this.wallBetween(u.pos, u.team, foe.pos) && !(g.wallGuard && this.wallBetween(slot, -1, foe.pos)));
            if (u._farApp) {
              // 11/14 クラウドさ K074：全員が同じ敵の 1.2m 手前を行き先にすると、隊が一点に重なって立ち尽くした（越前勢 16人・毛利の新手 8人）。
              //   隊の向き（持ち場→敵）に対する横の並びと後ろの列は持ち場のまま保ち、隊ごと敵の前へ寄せる
              const ax = foe.pos.x - g.anchor.x, az = foe.pos.z - g.anchor.z, ad = hyp(ax, az) || 1, dx = ax / ad, dz = az / ad;
              const ox = slot.x - g.anchor.x, oz = slot.z - g.anchor.z, side = ox * dz - oz * dx, back = Math.max(0, 4 - (ox * dx + oz * dz));
              slot.x = foe.pos.x - dx * (1.2 + back) + dz * side; slot.z = foe.pos.z - dz * (1.2 + back) - dx * side;   // 前の列（持ち場から 4m 前）が敵の 1.2m 手前
            }
          }
          let q = g.order === 'flee' || u.fleeing ? u.moralePoint : slot;
          // 11/14 クラウドせ K287：遠景の兵も、一人で背を向けた者は自分の逃げる向き（moraleFleeDir）と集まり直す旗（squadRallyTo）に従う。
          //   前は隊の fleeDir だけを見て、天王寺の岡山口で浮き足立った将軍の旗本が敵の前線へ60m走り、戻らなかった
          if (q === u.moralePoint) {
            const rt = u.fleeing && !g.routed ? u.squadRallyTo : null, f = (u.fleeing && u.moraleFleeDir) || g.fleeDir;
            if (rt) { q.x = rt.x; q.z = rt.z; } else { q.x = u.pos.x + f.x * 10; q.z = u.pos.z + f.z * 10; }
          }
          // 遠い兵も同じ曲がり角と退き道を使う。直線だけでは曲輪の柵で止まる。
          q = mountainWay(this, u, q);
          if (u.fleeing && this.world.def.fleeWay) q = this.world.def.fleeWay(this, u, q);
          else if ((q !== u._mountainWant || this.world.def.moveWayOnMountain) && this.world.def.moveWay) q = this.world.def.moveWay(this, u, q);   // 11/18 三木：山道の行き先にも柵の回り道
          // 11/19 クラウド29（城攻め19戦の中学生 bot：高遠 829秒 味方の新手12人が hold のまま行き先5種に重なる・散らしても戻る）：持ち場（hold）の遠い兵のずらしは全戦の既定に（def.farSpread: false で外す）。'all' は今までどおり戦ごと
          // 11/18 クラウドク四（伊賀 act bot 683秒：着いた滝川の先手12人が道の折れ目・小屋の縁へ同じ行き先を返され一点に重なる★★）：
          //   着いた隊の遠い兵が道の迂回で slot から外された時だけ、持ち場の番号で一歩ずつずらす（def.farSpread を持つ戦だけ）。
          // 12/05 クラウド 八王子の持ち主：橋の上・手すりの角を抜ける細い道筋の点（noSpread の印）はずらさない（ずらすと遠い兵が曳橋の南の袂の手すりの角へ戻され止まった）
          if (this.world.def.farSpread !== false && q !== slot && q !== u.moralePoint && !q.noSpread && !u.fleeing && (g.order === 'hold' || g.order === 'move' && !g.dest || this.world.def.farSpread === 'all' && (g.order === 'attack' || g.order === 'move' || g.order === 'follow'))) {   // 11/19 越前一向一揆の持ち主（act bot 0118：511秒 奥の院で本人の組5人が「続け」のまま (7,-26) の石段の角に重なる★★）：'all' の戦は続けの遠い兵も   // 11/18 夜50-23：'all' の戦（箕作）はかかれ・行けの遠い兵も（act bot 101秒 敵の新手13人が attack のまま大手道の角 (-45,-29) に重なる）
            // 11/18 クラウドか（箕作 act bot 211秒：裏手の崖の縁 (-27,-119) で遠い新手12人が attack のまま重なり、渦に散らした5秒後にまた戻る）：
            //   ずらした点が崖の外・段違いだと全員が同じ角の一点へ戻っていた。ずらしの向きを四つ回し、幅も半分まで試す
            const ox = ((u.slot % 4) - 1.5) * 0.9, oz = ((Math.floor(u.slot / 4) % 4) - 1.5) * 0.9, qy = this.world.heightAt(q.x, q.z);
            for (let k = 0; k < 8; k++) {
              const s = k < 4 ? 1 : 0.5, rx = [ox, -oz, -ox, oz][k % 4] * s, rz = [oz, ox, -oz, -ox][k % 4] * s, sx = q.x + rx, sz = q.z + rz;
              if (this.world.walkable?.(sx, sz) !== false && Math.abs(this.world.heightAt(sx, sz) - qy) < 1) { q = { x: sx, z: sz }; break; }
            }
          }
          q = fordWay(this, u, q);   // 11/17 クラウド K358：遠い兵も深みに阻まれたら浅瀬へ回る（army_move.js の fordWay）
          // 軽い移動も、行き先を先に場の内へ収める。
          const lim = this.world.def.moveLim || 176;
          const point = u._farWant || (u._farWant = { x: 0, z: 0 });
          point.x = Math.max(-lim, Math.min(lim, q.x)); point.z = Math.max(-lim, Math.min(lim, q.z));
          // 11/20 K452（全戦の棒立ち・足踏み）：待つ備（stay・hold）の遠い兵が、歩けない所・塀の向こうの持ち場へ進めず足踏みし続けた（田野の滝川の後備え・真田丸の櫓の鉄砲）。
          //   advanceFar が「塞がれて進めない」と見た兵は、下知と行き先が変わらない間、立つ所を持ち場にして待つ（近い兵の nearT・jammed と同じ考え）
          const pin = u._farPin;
          if (pin) { if (pin.o === g.order && pin.s === g.signalSerial && (g.stay || pin.sc) && !u.fleeing && hyp(point.x - pin.qx, point.z - pin.qz) < 3) { point.x = pin.x; point.z = pin.z; } else u._farPin = null; }
        }
        // 11/29 K582 手取川（act bot 0541 313秒「安藤・金森の備 一」の遠い兵が態[軽外鼓]・速0 のまま二十秒）：下知を聞き分ける待ちは一秒ほどの物。
        //   下知が続けて重なっても、遠い兵が四秒より長く立ち止まり続けないようにする
        let sw = signalWait(this, u.group, u);
        //   11/29 07:05 クラウド手取川（act bot 0700 二本：同じ備の遠い兵が態[軽鼓]・遠止待＝待ちのまま二十秒）：下知が一秒ごとに重ね直され、
        //   待ちが一コマ切れるたびに四秒の数えが零へ戻っていた。待ちの切れ目が三秒続いた時だけ数え直す
        if (!sw) { if (u._sigW0 != null) { if (u._sigOff == null) u._sigOff = this.time; else if (this.time - u._sigOff > 3) u._sigW0 = u._sigOff = null; } }
        else { u._sigOff = null; if (u._sigW0 == null) u._sigW0 = this.time; else if (this.time - u._sigW0 > 4) sw = false; }
        this.advanceFar(u, dt, sw);
        if (this.leaveField(u)) return;
        // 遠い兵も近い兵と同じ端を守る。間引きの待ち時間にも押された位置を残さない。
        const fieldLim = this.world.def.moveLim || 176;
        if (Math.abs(u.pos.x) > fieldLim || Math.abs(u.pos.z) > fieldLim) {
          u.pos.x = Math.max(-fieldLim, Math.min(fieldLim, u.pos.x));
          u.pos.z = Math.max(-fieldLim, Math.min(fieldLim, u.pos.z));
          u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y);
        }
        if (!u.offscreen) { if (F12RNG_U) visRun(this.animate, this, [u, dt, near]); else this.animate(u, dt, near); }   // 12/25 F12 ?f12rng：画面の中だけ回す動きは見た目の乱数
        else {
          // K715：伏せた時間は姿を描く時（animate）にしか進まず、目の外の遠くで鞍から落ちた者は起きないまま空き馬へ戻れなかった
          if (u.downed && (u.downed.t += dt) >= u.downed.dur) { u.downed = null; u.mesh.rotation.order = 'XYZ'; u.mesh.rotation.set(0, u.heading, 0); }
          u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading;
        }
        return;
      }
      // 再び遠景へ移った時には、古い道を使わず選び直す。
      u._farWant = null;
      // 陣中の待機は既に並んだ位置を保つ。下知の変更・接敵・手傷は待機より先。
      if (u.jinchu) {
        const p = u.jinchu, g = u.group;
        // 周囲の確認は一人ずつ時をずらし、四分の一秒に一度まで。
        if ((u.jinchuCheckT || 0) <= this.time) {
          u.jinchuCheckT = this.time + 0.25 + (u.id % 5) * 0.03;
          if (this.nearestEnemy(u, 12)) p.danger = true;
        }
        if (u.hit || u.target) p.danger = true;
        if (!p.danger && !g.routed && g.order === 'hold' && g.aggro === 0 && !u.fleeing) {
          // 法螺で立った後（prelude.js の陣立て）は、前へ詰めた持ち場まで歩かせる（K204 開戦10秒の止まり）
          if (!p.standing || !p.formed) {
            u.detailDt = 0; u.detailNextAt = 0; u.motionDt = 0; u.motionFrame = 0;
            u.vel.x = u.vel.z = 0; u.mv.x = u.mv.z = 0; u.moving = 0;
            this.animate(u, dt, near); return;
          }
        } else { u.jinchu = null; u.aiT = 0; }
      }
      // 遠い非交戦兵は毎秒20回・さらに遠ければ10回、画面外の遠い待機兵は4回。時計をためる。
      // 号令の変更は待たずに受け取る。体と絵には別の時計を使う。
      // 携帯では行動・攻撃・弾込めの時計をまとめない。索敵を含む判断だけに別の間隔を使う。
      const interval = CPU_LEAN ? 0 : detailRate;
      // 接敵や接近で遠距離の条件を外れたら、長く取った判断の待ち時間も持ち越さない。
      if (u.detailSlow && interval !== 0.25) { u.detailNextAt = 0; u.aiT = 0; }
      u.detailSlow = interval === 0.25;
      const simDt = dt + (u.detailDt || 0);
      const orderChanged = u.detailOrder !== u.group.order || u.detailSignal !== u.group.signalSerial;
      // 判断・移動・攻撃の時計は毎コマ進める。iPhone の判断間隔は別に保つ。
      // 携帯：画面の外で敵に向かっていない兵（旗持ち・武将・討たれない者など遠景に回せない者や、後ろの味方）は、判断と足取りを
      //   30m の外は四コマに一度・12m の外は二コマに一度（経過はためて渡す）。位置は下で毎コマ進め、押し合いも毎コマなので歩みは跳ばない。
      //   画面に入れば次のコマから毎コマ。号令が変われば待たない
      //   画面の中でも 15m より遠い兵は二コマに一度。向きは休むコマも前の判断の向きへ毎コマ回す（turnTo）
      const uOff = F12CAMD ? false : u.offscreen;   // 12/25 F12 ?f12camd：画面の外かどうか（カメラ）で判断の間引きを変えない
      const offIdle = CPU_LEAN && !noGate && (uOff ? dist > 12 : dist > 15) && !orderChanged && !u.target && !u.atk && !u.swing && !u.bind &&
        !u.hit && !u.charging && !(u.stagger > 0) && !u.fleeing && !u.group.routed && !u.dragging && !u.climb && simDt < (F72LOD && uOff && dist > 80 ? 0.45 : 0.25) &&
        ((this.frameNo + u.id) & (uOff && dist > 30 ? (hot || F72LOD && dist > 80 ? 7 : 3) : uOff && (hot || F72LOD) ? 3 : 1)) !== 0;   // かなり熱い時は画面外だけさらに間引く（画面の中は同じ）
      // 12/27 F72 ?f72lod=1（既定切）：熱い時の画面の外の間引きを常に使う（画面の外で 80m より遠い待ち兵は八コマに一度・0.45 秒まで溜める、画面の外の 12〜30m は二コマに一度→四コマに一度）。画面の中は同じ
      // 11/9 重さ（司令塔の判断：遠い兵・群れの中の兵ほど考える回数を減らす。近くの敵と味方は今のまま）：
      //   本人から 22m より先で、相手へ寄って行く途中（まだ打ち合っていない・打たれていない）の兵も、判断と足取りを二コマに一度（経過はためて渡す）。
      //   位置は下で毎コマ進め、押し合いも毎コマ。相手の間合い +4m に入れば毎コマへ戻る。__apx.nomid で切って比べられる
      const farApproach = !offIdle && CPU_LEAN && !noGate && this.midPose && dist > 22 && !orderChanged && u.target && !u.atk && !u.swing && !u.bind &&
        !u.hit && !u.charging && !(u.stagger > 0) && !u.fleeing && !u.group.routed && !u.dragging && !u.climb && !u.downed && simDt < 0.12 &&
        ((this.frameNo + u.id) & 1) !== 0 && !u.target.isPlayer && this.distTo(u, u.target) > (u.reach || 2) + 4;
      // 対策1：パソコンも 30m より先で打ち合っていない兵は、判断と足取り（act）を二コマに一度（経過はためて渡す）。間合い +4m・号令の変わり・被弾で毎コマへ戻る
      const pcHalf = PCLOD && !offIdle && !farApproach && !noGate && !window.__apx?.nopclod && dist > 30 && !orderChanged && !u.atk && !u.swing && !u.bind &&
        !u.hit && !u.charging && !(u.stagger > 0) && !u.fleeing && !u.group.routed && !u.dragging && !u.climb && !u.downed && !u.naka && simDt < 0.12 &&
        ((this.frameNo + u.id) & 1) !== 0 && (!u.target || !u.target.isPlayer && !u.target.isStruct && this.distTo(u, u.target) > (u.reach || 2) + 4);
      if ((offIdle || farApproach || pcHalf) && u._turnH !== undefined && !uOff) this.turn(u, u._turnH, dt, u._turnR);
      if (offIdle || farApproach || pcHalf || interval && !orderChanged && u.detailNextAt > this.time + 1e-6) {
        u.detailDt = simDt;
      } else {
        u.detailDt = 0; u.detailOrder = u.group.order; u.detailSignal = u.group.signalSerial;
        // 兵ごとに時をずらし、全員の重い更新が同じコマへ固まらないようにする。
        const phase = (u.id % 17) * interval / 17;
        u.detailNextAt = interval ? (Math.floor((this.time + phase + 1e-6) / interval) + 1) * interval - phase : 0;
        if (u.confused > 0) u.confused -= simDt;
        u.cd -= simDt;
        // 込め直しは足を止めてでないとできない（歩いている間は進まない）
        if (u.reload) { if (hyp(u.mv.x, u.mv.z) > 0.05 || hyp(u.vel.x, u.vel.z) > 0.05 || u.fleeing) u.cd += simDt; else u.reload.t += simDt; if (u.cd <= 0) u.reload = null; }
        // AI の間引き（遠い兵ほど判断間隔を長くする）
        const thinkInterval = unitThinkInterval(this, u, dist);
        if (u.thinkInterval !== thinkInterval) {
          // 接近・画面への復帰・接敵で、遠くにいた時の長い待ち時間を持ち越さない。
          // 筋書きが無期限の待機を指定した兵の時計は保つ。
          if (Number.isFinite(u.aiT)) u.aiT = Math.min(u.aiT, unitThinkDelay(this.time, u.id, thinkInterval));
          u.thinkInterval = thinkInterval;
        }
        u.aiT -= simDt;
        if (u.aiT <= 0) {
          qualityThink(this, u);
          u.aiT = unitThinkDelay(this.time, u.id, thinkInterval);
        }
        if (u.target && (!u.target.alive || (u.target.team === u.team && !u.target.isStruct))) { u.target = null; u.aiT = 0; }
        this.act(u, simDt, near);
        aliveGuard(this, u, simDt);   // 近くの敵を突っ立たせない（army_alive.js・kaito 10/28）
        if (!u.mounted && hyp(u.push.x, u.push.z) > 0.35 && hyp(u.mv.x, u.mv.z) < 0.3) u.slipT = Math.max(u.slipT || 0, 0.12);
        // 乾いた日に隊が動けば土ぼこりが立つ（近くの兵だけ）
        if (dist < 55 && !(this.world.def.plantedMudSteps && !u.mounted && !u.isPlayer && near &&
            !u.offscreen && !u.imp && u.camD < 35) &&
            (u.mounted ? 1 : 0.18) * hyp(u.vel.x, u.vel.z) * simDt > Math.random() * 1.2)
          this.world.puff(u.pos.x, u.pos.z, u.mounted ? 2 : 1);
      }
      // 位置は判断を休むコマも毎コマ進める（判断を間引いた兵が二〜四コマ分を一度に跳ばないよう。10/20）
      if (u.vel.x !== 0 || u.vel.z !== 0) {
        const px0 = u.pos.x, pz0 = u.pos.z;
        const nextX = px0 + u.vel.x * dt, nextZ = pz0 + u.vel.z * dt;
        // 数でない歩みを足場や近隣の計算へ渡さない。今の位置で踏み直す。
        // 12/05 クラウドか K168（真田丸 左右の口の脇の塀：前の押し戻しで塀の線の一m 内に居た兵の 0.16m の歩みが線を跨ぎ、押し戻しが向こう側へ出していた）：
        //   柵・塀の近く（u._stNear）の兵だけ、歩みの一歩が柵・塀の線（敵味方を問わず）を跨ぐなら、そのコマは歩かない（線から離れた兵は見ない・重さ K643）
        if (Number.isFinite(nextX) && Number.isFinite(nextZ) && u._stNear && !u.isPlayer && !u.climb && !u.perch && this.wallBetween(u.pos, -1, { x: nextX, z: nextZ })) {
          u.vel.x = u.vel.z = 0;
        } else if (Number.isFinite(nextX) && Number.isFinite(nextZ)) {
          u.pos.x = nextX; u.pos.z = nextZ;
        } else {
          u.vel.x = u.vel.z = u.mv.x = u.mv.z = u.push.x = u.push.z = 0;
          u.aiT = 0;
        }
        // 急な坂（切岸など）は登れない：道でなければ足が止まる（stk の詰まり判定で道へ回り直す）
        if (!this.world.walkable(u.pos.x, u.pos.z) && this.world.walkable(px0, pz0)) {
          u.pos.x = px0; u.pos.z = pz0; u.vel.x = 0; u.vel.z = 0; if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
        }
      }
      // 移動と体の当たりは毎コマ進める。
      // 対策3：パソコンで 30m より先の、急ぎでない兵は押し合い・当たりを二コマ（画面外・70m 先は四コマ）に一度。接触が安い下調べで見つかれば毎コマ（motionStep）
      const motionDt = PCLOD && !window.__apx?.nopclod && !u._stNear && dist > 30 ? motionStep(this, u, dt, dist, 1) : dt;
      if (motionDt) {
        this.bodies(u, motionDt);
        this.collide(u, motionDt);
        if (dist > 20 && !u.atk && !u.jinchu) this.unpile(u);   // 12/29 K1756-38：金ヶ崎で退いて来た味方 11 人が 108 秒 一点に居た＝近い道の兵も山だけほどく（army_move.js の K1756K）
      }
      const lim = this.world.def.moveLim || 176;
      if (this.leaveField(u)) return;
      // 櫓の上の守り（perch.js）：床の上の持ち場から動かない（逃げ出したら解く）
      if (u.perch) { if (u.fleeing) u.perch = null; else { u.pos.x = u.perch.x; u.pos.z = u.perch.z; u.vel.x = 0; u.vel.z = 0; if (u.mv) { u.mv.x = 0; u.mv.z = 0; } } }
      u.pos.x = Math.max(-lim, Math.min(lim, u.pos.x));
      u.pos.z = Math.max(-lim, Math.min(lim, u.pos.z));
      // 舟に固定した兵は甲板の高さを保つ。普通の兵・櫓の持ち場は従来の地面判定を使う。
      if (u.perch && u.perch.y != null) u.pos.y = u.perch.y;
      else {
        const water = this.world.def.water;
        if (water && u.pos.x > water.x - 1 && u.pos.x < (water.x2 ?? Infinity) + 1) {
          u.pos.x = water.x2 != null && u.pos.x > (water.x + water.x2) / 2 ? water.x2 + 1 : water.x - 1;
        }
        // 動いていない兵の同じ足場は短く使い回す。押し合い・移動・階の変更は即座に調べる。
        if (u._footX !== u.pos.x || u._footZ !== u.pos.z || u._footY !== u.pos.y ||
            !(u._footAt > this.time) || u.naka || u.climb || u.target || u.atk || u.swing || u.bind || u.hit || u.stagger > 0) {
          u.pos.y = groundAt(this.world, u.pos.x, u.pos.z, u.pos.y);
          u._footX = u.pos.x; u._footZ = u.pos.z; u._footY = u.pos.y;
          u._footAt = this.time + 0.1;
        }
      }
      // 姿勢へ渡す経過時間を保つ。
      u.motionAnimDt = (u.motionAnimDt || 0) + dt;
      // パソコンの手足は毎コマ。iPhone の距離別更新は animate 側に任せる。
      this.animate(u, u.motionAnimDt, near); u.motionAnimDt = 0;
  }

  // 遠近どちらの移動でも、逃げ切った兵だけを戦場から外す。
  leaveField(u) {
    // K153：筋書きが外した退く者は、画面の外か 45m 先へ出たら外す
    //   K1225LF（12/25 kaito「映っている兵が近づくと消える」は一切禁止）：二十五秒たっても、画面に映る間は外さない（画面の外へ出た時だけ）。?k1225lf=0 で前
    if (u._k153Leave != null && !u.gone && (u.offscreen && u.camD > 20 || u.camD > k1341LeaveD(this) || this.time - u._k153Leave > 25 && (u.offscreen || !K1225_LF)) && !(this._shirizoku?.has(u) && !u.offscreen)) { this._despawnNow = true; try { this.despawn(u); } finally { this._despawnNow = false; } return true; }
    if (u.fleeing && !u.isPlayer && u.offscreen && u.camD > 45) {
      if (!(u.escapeCheckAt > this.time)) {
        u.escapeCheckAt = this.time + 1;
        u.escapeThreat = !!this.nearestEnemy(u, 25);
      }
      const lim = this.world.def.moveLim || 176;
      const outside = Math.abs(u.pos.x) >= lim - 0.5 || Math.abs(u.pos.z) >= lim - 0.5 ||
        (this.world.def.fleeOut && this.world.def.fleeOut(u.pos.x, u.pos.z, u.team));
      const far = this.world.def.fleeFar !== false && !u.invuln && !u.name && u.camD > 90 && this.time - (u.fleeT ?? this.time) > 10;
      // 見える兵や追手の届く兵は残し、確認は一秒に一度まで。
      if (!u.escapeThreat && (outside || far)) { this.despawn(u); return true; }
    }
    return false;
  }

  // 1/02 O1（?k0102yk=1・既定は切・docs/specs/o1_yama_kage_0102.md）：映っていた兵が山の陰に丸ごと入って一秒続いたら、描くのをやめてよい（一点も映らない兵）。
  //   前は ?f54vis の消え止めが、画面の枠に居る限り陰の兵も描き続けさせた（信貴山の始め 枠の中の 80 人のうち 58 人が地面の陰・その束の画素は 0）。
  //   縁の兵を消さない為に：指物の先（足から 5.5m）まで・目を 3m 高くして見ても陰・当たりと描くの両方の地面が越える・それが一秒続く（yama_kage.js）
  yamaKage(cam, u) {
    const W = this.world, p = u.pos;
    if (!W.heightAt || W.ohView) { u._ykT = 0; return false; }
    // 前に調べた時からカメラと兵がどちらも 1m 内なら前の答え（地面の読みを省く）
    if (u._ykP === undefined || (p.x - u._ykP) ** 2 + (p.z - u._ykZ) ** 2 > 1 || (cam.x - u._ykX) ** 2 + (cam.y - u._ykY) ** 2 + (cam.z - u._ykW) ** 2 > 1) { u._ykP = p.x; u._ykZ = p.z; u._ykX = cam.x; u._ykY = cam.y; u._ykW = cam.z; u._ykH = yamaHid(W, cam, p.x, p.y + 5.5, p.z, 3); }
    const hid = u._ykH;
    const gap = this.time - (u._ykL || 0) > 1; u._ykL = this.time;   // 間が空いた（画面の外に居た・休んでいた）時は数え直す
    if (!hid) { u._ykT = 0; return false; }
    if (!u._ykT || gap) { u._ykT = this.time + 1; return false; }
    return this.time >= u._ykT;
  }

  // 遠い兵をまとめて描く（IMP）。兵の種類の番号は IMP_KIND（毎コマ作らない）。甲冑の色と旗ごとに、軽い兵の形の束を一つ持つ
  // 12/25 休ませて並びから外した兵（this.parked のうち戦が parkView を立てた者）の見え方を、並びの兵と同じ決まりで付け直す（park_view.js）。
  //   焼いた束の選び（crowd_vat vatSelect）が束の並びを作る前に毎コマ呼ぶ。考え・歩み・当たりは休んだまま
  parkedView(cam) {
    const L = this.parked; if (!PARK_VIEW || !L?.length || !cam) return;
    const W = this.world, P = this.playerUnit; if (!P) return;
    const fogFar = W.scene?.fog?.far ?? 150, vis = W.ohView ? Infinity : Math.max(Math.min(W.vis ?? Infinity, fogFar), W.def?.bodySight || 0);
    const cp = cam.position;
    for (let i = 0; i < L.length; i++) {
      const u = L[i]; if (!u.parkView || !u.alive || u.gone || !u.mesh) continue;
      u.camD = hyp(u.pos.x - cp.x, u.pos.z - cp.z);
      if (u.qualityTier != null && u.camD > FLAT.far) u.qualityTier = 2;   // 霧の先は遠景の束へ（外した時の段のままだと束にも入らず消える）
      if (!(u._fogSeeAt > this.time) && !(F54VIS && (u._fogSee || !T14HAN && u._fogVat) && performance.now() < (this._f54hold || 0))) {   /* 12/27 F54 ?f54vis：止まりの後 1 秒は判じを保つ（並びの兵と同じ） */
        u._fogSeeAt = this.time + 0.12 + (u.id % 7) * 0.01;
        const f54was = (F54VIS || F54ROOT) && !!(u._fogSee || u._fogVat) && !!this._viewFrustum && this._viewFrustum.intersectsSphere(_f54Sph.set(_f54Sph.center.set(u.pos.x, u.pos.y + 1.8, u.pos.z), 2.6));   /* ?f54vis：休ませた兵（岩崎の二の丸の城兵など）も、映っていた兵は遠さで消さない */
        const s = parkSight(hyp(u.pos.x - P.pos.x, u.pos.z - P.pos.z), fogFar, vis, FLAT.far, FOGVAT_FAR);
        const hid = (s.see || s.fogVat) && !W.ohView && !window.__apx?.noterrocc && W.heightAt && !(F54ROOTTH && f54was) ? terrainHides(W, cp, u.pos, u) : false;   // 山の陰は描かない（並びの兵と同じ）
        u._fogSee = s.see && !hid; u._fogVat = !W.ohView && s.fogVat && !hid; u.parkHid = hid;
        if (F54VIS && f54was && !hid && !u._fogSee && !u._fogVat) { if (F54VIS2 && FOGVAT && hyp(u.pos.x - P.pos.x, u.pos.z - P.pos.z) <= FOGVAT_FAR) u._fogVat = true; else u._fogSee = true; }   /* ?f54vis：帯へ渡せない映っていた兵は本物のまま残す（画面の外へ出れば次の判じで描かない） */
      }
      // 隠すのは山の陰だけ。遠さでは隠さない（体を場に残した組は前から遠くも見えていた・体を外した組は焼いた束の線の先を遠景の束が描く）
      u.camHidden = !!u.parkHid; u.camAt = this.frameNo; if (u._f54h) { u._f54h = 0; if (!u.mesh.parent && !u.gone) this.scene.add(u.mesh); }
      if (!u.imp) u.mesh.visible = !u.camHidden;
      if (u.wpn && u.camHidden) u.wpn.visible = false; else if (u.wpn && !u.vatOn && !u.imp) u.wpn.visible = !u.noWpn && !u.sayaIn;
    }
  }

  updateImpostors(cam) {
    if (!this.world.makeImpostor) return;
    const I = this.imp || (this.imp = new Map());
    if (cam) { const c = this.impCam || (this.impCam = { x: 0, z: 0 }); c.x = cam.x; c.z = cam.z; }
    for (const st of I.values()) st.n = 0;
    // 11/17 iMac n-nagashino K356：戦の側が休ませて units から外した兵（this.parked・設楽原の遠い柵の鉄砲衆）も、遠景の束には描く
    const impLists = this.parked?.length ? [this.units, this.parked] : [this.units];
    for (const impList of impLists) for (const u of impList) {
      const k = IMP_KIND[u.type];
      const far = IMP.on && u.qualityTier === 2 && u.alive && !u.camHidden && !u.efuda && !u.vatOn &&
        !u.isPlayer && !u.isSub && !u.isStandard && !u.mounted && k !== undefined && !u.name &&
        !(u.fall > 0) && u.look && !(u.human?.root?.visible) && !u.perch && !u.naka && !u.climb &&
        !(FLAT.on && (u.camD ?? 0) < FLAT.far + (u.imp ? 0 : 3));   // 霧の手前は軽い兵の束にしない（flat_rule.js。kaito 10/28）
      if (!far) { if (u.imp) { u.imp = false; if (u.mesh && !u.gone) u.mesh.visible = !u.camHidden;
          // 12/25 K1225KP：遠くで休んで体を場から外した兵（idle_far.js の _kyParent）が束から外れた（霧の手前へ入った）ら、そのコマで体を場へ戻す（戻さないと画面の中で消える）
          if (u.mesh && !u.mesh.parent && u._kyParent && !u.gone && !KP_OFF) { u._kyParent.add(u.mesh); u._kyParent = null; } } continue; }
      u.imp = true;
      u.mesh.visible = false;
      // 見えない遠景も元の形を隠すが、束には送らない。
      if (TIER.weak && this._viewFrustum) {
        this.tmpSphere.center.set(u.pos.x, u.pos.y + 1, u.pos.z);
        this.tmpSphere.radius = Math.max(3.4, (u.wpn?.userData.spec?.L || 0) + 1);
        if (!this._viewFrustum.intersectsSphere(this.tmpSphere)) continue;
      }
      // 一つの束（160 人）があふれたら、同じ甲冑と旗の二つ目・三つ目の束へ（あふれた兵を一人ずつ描かない）
      // 束の名（甲冑と旗）は兵ごとに一度だけ作る（毎コマ字をつながない）
      //   兵ごとの色（下の impTint）がある兵は、漆の色を束の名に入れない（六組の漆を散らしても束と描く回数が増えない）
      if (u.impTintLook !== u.look && IMP_TINT.fn) { u.impTintLook = u.look; try { u.impTint = IMP_TINT.fn(u.look); } catch (e) { u.impTint = null; } }
      if (u.impLook !== u.look) { u.impLook = u.look; u.impKey = (u.impTint ? 'T' : u.look.armor) + '|' + (u.look.flag || ''); }
      // 三方ヶ原の低画質は56m、小谷は66m、そのほかの低画質は110mから、さらに軽い形の別の束へ。
      // 高も 110m より先は、さらに軽い形の別の束へ（背丈五画素ほど）
      const xf = u.camD > (u.impXf ? 104 : 110);
      u.impXf = xf;
      const key0 = xf ? u.impKey + '|x' : u.impKey;
      let key = key0, st = I.get(key), kk = 1;
      while (st && st.n >= st.im.cap && kk < 4) { key = key0 + '#' + kk++; st = I.get(key); }
      if (!st) {
        st = { im: this.world.makeImpostor(u.look.armor, u.look.flag || 'tokugawa', 160, xf), n: 0 }; I.set(key, st);
        // 兵の更新なしにカメラだけ大きく動いた（写真モード）：そのカメラからの遠さでまとめ直す
        st.im.onCam = (p) => {
          const c = this.impCam;
          if (c && hyp(p.x - c.x, p.z - c.z) < 8) return;
          for (const q of this.units) q.camD = hyp(q.pos.x - p.x, q.pos.z - p.z);
          this.updateImpostors(p);
        };
      }
      if (st.n >= st.im.cap) { u.imp = false; u.mesh.visible = true; continue; }
      const helm = u.look.hat && u.look.hat.startsWith('kabuto') ? 1 : 0;
      // 近い兵と同じ具足・笠の色（姿ごとに一度だけ決める。上で束の名より先に決めてある。近づいて骨の人に替わっても色が飛ばない）
      st.im.put(st.n++, u.pos.x, u.pos.z, u.heading, k, helm, k === 0 ? 1.25 : 0, u.look.flag ? ((u.look.flagScale || 0) >= 2 ? 2 : 1) : 0, (u.id * 0.618) % 1, u.impTint);   // K483（kaito 11/20「その家の指物を全員に」）：遠い束でも指物を持つ者は全員描く（前は味方三人に一人・敵三人に二人）   // 11/20 長「丘に黄色い旗の壁」：遠い束の並の指物は味方三人に一人・敵三人に二人だけ描く（幟と隊旗は全部。近い兵の指物はそのまま。敵は旗で見分けるので多めに残す）
    }
    for (const st of I.values()) st.im.commit(st.n);
    // 01/02 クラウド k02：空の体の束は描かない（world_army.js commit）。全部の束が空の時だけ、写真の視点の見張り（onCam）に一つの体を残す（写しは0なので描く命令は出ない）
    let anyImp = null; for (const st of I.values()) { if (st.n > 0) { anyImp = null; break; } anyImp = anyImp || st; }
    if (anyImp) anyImp.im.meshes[0].visible = true;
  }

  // 接触影の板と材質（全員で共用）。支度（battle_programs.js）でも描き方を先に作れるよう、見本を返す（11/17 K365 長篠城：開戦0秒に組まれていた）
  contactMaterial() {
    // 全員で一枚の板と材質を共用し、透明度で柔らかい丸を描く。
    this.contactGeo = new THREE.PlaneGeometry(0.9, 0.9);
    this.contactGeo.rotateX(-Math.PI / 2);
    this.contactMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.contactMat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec2 vContactUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvContactUv = uv;');
      sh.fragmentShader = 'varying vec2 vContactUv;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // 両足の接点へ芯を寄せ、胴の下は薄く広がる陰にする。一枚の共用面のまま描く。
        vec2 sole = vContactUv * 2.0 - 1.0;
        float bodyShade = (1.0 - smoothstep(0.08, 1.0, length(sole))) * 0.48;
        sole.x = abs(sole.x) - 0.32;
        float footShade = 1.0 - smoothstep(0.05, 0.56, length(sole * vec2(1.4, 0.9)));
        diffuseColor.a *= max(bodyShade, footShade);`);
    };
    this.contactMat.customProgramCacheKey = () => 'ground-contact-shade';
  }
  contactProgramSample() {
    if (this.world.def.noFootShadows) return null;
    if (!this.contactGeo) this.contactMaterial();
    return new THREE.InstancedMesh(this.contactGeo, this.contactMat, 1);
  }
  // 全兵の接触影。既存の描画の巡回と束を使い、兵の骨や体格から独立した地面の板にする。
  contactShadow(u, B) {
    // 足元の板を省く戦では、束ねた接触影も作らない。
    if (this.world.def.noFootShadows) return;
    if ((u.qualityTier === 2 && !this.world.def.contactShadowRange) || !u.alive || u.dying || u.gone || u.isStruct || u.type === 'dummy' || !u.mesh?.parent || (!u.mesh.visible && !u.imp && !(N10_KAGE && u.human?.root.visible))) return;   // K705：骨の入った近くの人（元の体を隠す）も陰を
    const p = u.pos, focus = this.playerUnit?.pos || this.world.lastFocus;
    // 影地図の淡い影にも足元の芯を残す。遠い兵には追加しない。
    const range = this.world.def.contactShadowRange ?? 24;
    if (!focus) return;
    const fd2 = (p.x - focus.x) ** 2 + (p.z - focus.z) ** 2;
    // K635②③：影地図のある戦でも、本人と本人から約7m の人には接地の陰を残す（影地図の影は足と脇の接点が薄く、浮いた人形に見える）。共用の束へ数人足すだけで描く回数・記憶は同じ。
    // K705（12/1 iMac 家の係・群れの近くの兵）：カメラから16m 内の兵も、本人から7m の外で接地の陰を残す（影地図の淡い影だけでは足もとが浮いて見えた・設楽原の前後 docs/status/k705/kage_*）。
    //   共用の束へ数十人足すだけ（描く回数は同じ）。?n10kage=0 で前
    if ((u.shOn && !this.world.def.contactShadows && u !== this.playerUnit && fd2 >= 49 && !(N10_KAGE && (u.camD ?? 99) < 16)) || fd2 >= range * range) return;
    B.sph.center.set(p.x, p.y, p.z); B.sph.radius = 0.6;
    if (!B.fr.intersectsSphere(B.sph)) return;
    if (!this.contactGeo) this.contactMaterial();
    const c = u.groundShade || (u.groundShade = { x: Infinity, y: Infinity, z: Infinity, sx: 0, sz: 0, next: 0, water: false });
    // 地面の読み直しは移動した時だけ、最大でも 0.4 秒に一度。時刻をずらし、全兵を同じコマで調べない。
    if (this.time >= c.next && (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) > 0.35 || Math.abs(p.y - c.y) > 0.1)) {
      const W = this.world;
      c.sx = (groundAt(W, p.x + 0.35, p.z, p.y) - groundAt(W, p.x - 0.35, p.z, p.y)) / 0.7;
      c.sz = (groundAt(W, p.x, p.z + 0.35, p.y) - groundAt(W, p.x, p.z - 0.35, p.y)) / 0.7;
      c.x = p.x; c.y = p.y; c.z = p.z;
      c.h = groundAt(W, p.x, p.z, p.y);
      c.water = W.inWaterAt(p.x, p.z, p.y);
      c.next = this.time + 0.4 + (u.id % 8) * 0.025;
    }
    if (c.water || c.sx * c.sx + c.sz * c.sz > 4) return;
    let e = B.mapF.get(this.contactMat);
    if (!e || e.n >= e.cap) e = this.batchGrow(this.contactGeo, e, B.mapF, false, this.contactMat);
    // 水平の二軸に坂の高さを足す。兵ごとの行列や三角の形は作り直さない。
    const a = e.arr, i = e.n++ * 16;
    // 馬は胴の下まで伸ばし、人は両足を包む。向きも坂も同じ行列へ写す。
    // 影地図がある人馬は接点へ縮め、二重の大きな黒丸にしない。
    // 曇天では影地図の影が淡い。接触影を両足へ届かせ、足元の芯を残す。
    const span = u.shOn ? 0.85 : 1;
    const sx = (u.mounted ? 1.25 : 0.95) * span, sz = (u.mounted ? 2.6 : 1.1) * span;
    const sn = Math.sin(u.heading), cs = Math.cos(u.heading);
    const xx = cs * sx, xz = -sn * sx, zx = sn * sz, zz = cs * sz;
    a[i] = xx; a[i + 1] = c.sx * xx + c.sz * xz; a[i + 2] = xz; a[i + 3] = 0;
    a[i + 4] = 0; a[i + 5] = 1; a[i + 6] = 0; a[i + 7] = 0;
    a[i + 8] = zx; a[i + 9] = c.sx * zx + c.sz * zz; a[i + 10] = zz; a[i + 11] = 0;
    a[i + 12] = p.x; a[i + 13] = (c.h ?? p.y) + 0.025; a[i + 14] = p.z; a[i + 15] = 1;
    // K705（12/1 iMac 家の係）：影地図のある戦の、カメラ16m 内・本人7m 外の兵は、陰が淡くて浮いて見えた（kage_* の前後で差が小さい）。同じ板をもう一枚重ねて足もとの芯を濃く（一枚で 0.58→重ねて約 0.82）。束の数だけで描く回数は同じ
    if (N10_KAGE && u.shOn && u !== this.playerUnit && fd2 >= 49 && (u.camD ?? 99) < 16 && e.n < e.cap) { const j = e.n++ * 16; for (let k = 0; k < 16; k++) a[j + k] = a[i + k]; }
  }

  // 軽い兵（本物の人になっていない兵）をまとめて描く：兵の材質の部品を、形ごとに一つの InstancedMesh へ入れる
  //   （一人 8〜10 回描いていたのを、全員で形の数だけに）。描く直前（行列が新しくなった後）に Battle が呼ぶ
  //   形（近い形・遠い形）と影を落とすかどうかで束を分ける。
  //   まとめた部品は layers を空にして、本来の描画と影から外す（行列の更新と動きは今までどおり）
  // 支度の直後（main.js）：見えない兵の形の配列を先に手放す（iPhone・iPad の支度中の山を下げる）
  dropHiddenShapes() { return MEM_TIGHT && !(window.__apx && window.__apx.nolazy) && !(window.__apx && window.__apx.nodropfirst) ? dropHiddenLazy(this) : 0; }
  batchDraw(cam) {
    const hiN0 = F20_PRE.hiN0 = HI_MADE.n; F20_PRE.on = F20_PRE_Q || !!window.__apx?.f20pre; F20_PRE.split = F20_SPLIT_Q || !!window.__apx?.f20split; F20_PRE.ahead = F20_AHEAD_Q || !!window.__apx?.f20ahead;
    const coarse = this._coarse || (this._coarse = { pending: new Map(), jobs: [], head: 0 });
    // F21（?f21split=1）：時が止まっている間（札・間）も、形を待つ兵を描くコマで一人ずつ進める（待ったまま消えない）
    if (F21SPLIT && this._f21q && this._f21q.length) { if (this._f21bt === this.time) f21Drain(this, 0); this._f21bt = this.time; }
    advanceCoarse(coarse);
    LAZY_NOW = performance.now();
    K809B = K809B0 && !window.__apx?.k809boff;
    // iPhone：10 秒描かれていない体・頭の細かい形の配列を手放す（要る時に作り直す。units_model の lazyGeo）
    if (MEM_TIGHT && !(window.__apx && window.__apx.nolazy)) sweepLazyGeometries(this, LAZY_NOW);   // x_nolazy：実機で切って比べる
    if (MEM_TIGHT && F21LODLAZY && !(window.__apx && window.__apx.nolazy)) sweepLodHi(this, LAZY_NOW);
    this.restoreBatchRoots();
    // 中景の焼いた動きの兵（crowd_vat.js）：手を見せ直す兵の行列も、下の束ねの前に今のコマへそろえる
    if (this.vatDraw && cam) this.vatDraw(cam);
    if (f66StdOn()) f66StdDraw(this);   // 12/23 F58：骨の旗持ちの隊旗を、描く姿の骨の手へ（?f66std=1・腕を一コマおきに動かす兵）
    if (f72J2On()) f72J2Draw(this);   // 12/25 F72：拳より後ろの節を曲げない（F24）を、描く直前の今の柄の滑りでもう一度（?f72j2=1・f72_j2.js）
    f94OwnRestore(this);   // 12/28 F94（?f94yari=1・既定は切）：前のコマの「胴をよける回し」を取り消す（f85TeDraw の取り消しより前）
    if (F85_TE) f85TeDraw(this);   // 12/23 F85：描く姿の骨の手と得物の束の離れを、描く直前にもう一度寄せる（?f85te=1・f85_te.js）
    f94OwnDraw(this);   // 12/28 F94（?f94yari=1・既定は切）：骨が決まった後、柄が持ち主の胴の芯を通る時だけ束を掌を軸に回して胴の外を通す（f94_own.js）
    if (f58SaoOn()) f58SaoDraw(this);   // 12/19 F58：兵に持たせた幟・馬印の竿を、今描く焼いた動きの手へ（?f58sao=1・f58_sao.js）
    this.selectShadows(this.playerUnit?.pos || this.world.lastFocus);
    // 描かない早送りの後の一枚（写真・測り）も、遊びの時と同じく遠い兵を束の軽い形へ写してから描く
    if (cam && isNoRender()) { const p = cam.position; for (const q of this.units) q.camD = hyp(q.pos.x - p.x, q.pos.z - p.z); this.updateImpostors(p); }
    const B = this.batch || (this.batch = { map: new Map(), mapC: new Map(), mapF: new Map(), maps: null, d2: 0, on: true, prev: [], cur: [], tag: 0, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), sph: new THREE.Sphere(new THREE.Vector3(), 3.4) });
    if (!B.mapF) B.mapF = new Map();
    if (!B.faReset) { B.faReset = true; flagArrReset(); }   // 11/28 K564：遠い指物の重ね絵は戦ごとに作り直す（戦をまたいで家の数だけ積まない）
    if (!B.mapM) B.mapM = new Map();
    if (!B.materialKeys) B.materialKeys = new WeakMap();
    if (!B.mapS) B.mapS = new Map();
    if (!B.maps || B.maps.length < 5) B.maps = [B.map, B.mapC, B.mapF, B.mapM, B.mapS];
    // 戦の指定距離まで細かい形を保つ（units_flags.js も同じ値を見る）。指定のない高画質は16m。
    //   骨の入った人を作り終えるまでの間に目の前へ出る形なので、低でも 9m で粗い形に落とさない（10/7 本能寺の御殿）
    // K626：オンラインの開戦の幕の間（match.js の降りる前の待ち）は、低と同じく細かい形を近い三人までにする（骨の人を作り終えるまで部品ごとに千余り描いていた）
    const low = TIER.weak || (globalThis.__k626low || 0) > performance.now();   // 期限つき（幕が切れて呼ばれなくなれば半秒で戻る）
    LOD.near = low ? this.world.def.lowUnitNear ?? (this.world.def.denseFront || this.world.def.lowArmyDetail ? 10 : 16) : this.world.def.highUnitNear ?? 16;
    B.sh = false; B.low = low;   // 低は影を描かないので、画面の外の兵の影の部品を束ねない
    B.cameraMask = cam ? cam.layers.mask : 1;
    B.cam = cam || null;   // 兜の遠近の手（lodObr）を束の前に呼ぶ（army_human_batch.js・11/24 K564）
    if (!B.partSphere) B.partSphere = new THREE.Sphere();
    if (!B.hiddenRoots) B.hiddenRoots = [];
    const tag = ++B.tag;
    humanBatchBegin(B);
    for (const bm of B.maps) { if (F63GC) bm.forEach(f63ZeroN); else for (const e of bm.values()) e.n = 0; }
    if (BATCH.on && cam) {
      B.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); B.fr.setFromProjectionMatrix(B.pm);
      const ce = cam.matrixWorld.elements, cx = ce[12], cy = ce[13], cz = ce[14];
      const W1 = B.w1 || (B.w1 = { children: [null] });
      // 画質「低」：細かい形（9m の内）は近い三人まで（実際の遊びでは 40m の内は骨の入った人が描くので、ここは人を作り終える前の短い間だけの形）。
      //   鉄砲の列や城の乱戦で目の前に四十人ほどが重なると、細かい形だけで五十万面になっていた（人数と並びは変えない）
      const NL = B.nearList || (B.nearList = []);
      NL.length = 0;
      if (low) {
        for (const u of this.units) {
          u._hiOK = false;
          const m = u.mesh;
          if (!m || !m.visible || u.imp) continue;
          const e = m.matrixWorld.elements, d2 = (e[12] - cx) ** 2 + (e[13] - cy) ** 2 + (e[14] - cz) ** 2;
          if (d2 < 81) {
            // 必要なのは近い三人だけ。密集しても全員を並べ替えず、三枠を使い回す。
            // 同じ距離なら元の順を保ち、細かく描く人と兵の密度は変えない。
            UX(u)._hiD2 = d2;
            let at = NL.length;
            while (at > 0 && UX(NL[at - 1])._hiD2 > d2) at--;
            if (at < 3) {
              const last = Math.min(NL.length, 2);
              for (let i = last; i > at; i--) NL[i] = NL[i - 1];
              NL[at] = u;
            }
          }
        }
        for (let i = 0; i < NL.length && i < 3; i++) NL[i]._hiOK = true;
      }
      const snCap = globalThis.window?.__apx?.k1217sn ?? SN_CAP;   // __apx.k1217sn：同じ場面の前後の比べ
      if (snCap > 0) {
        // 12/17 16 UTC クラウドし（重さ全戦共通・信貴山の開戦 47〜53万面のうち 36万が束）：骨の人がまだ居ない兵（序の間・人を作り終える前）は、
        //   16m の内でも細かい形（一人 1.35万面）を近い SN_CAP 人までにし、ほかは 8〜15m の普段の形で描く。骨の人が出来た兵・武将・名のある者は今まで通り。?k1217sn=人数・=0 で前
        //   画質「低」の上の近い三人（_hiOK）は、束の道で誰も見ておらず効いていなかった（低でも 16m 内が全員細かい形）。低はここで三人に
        const cap = low ? Math.min(3, snCap) : snCap, NS = B.snList || (B.snList = []);
        NS.length = 0;
        for (const u of this.units) {
          UX(u)._snLo = false;
          const m = u.mesh;
          if (!m || !m.visible || u.imp || u.human || u.isPlayer || u.name || u.isSub || u.type === 'busho') continue;
          const e = m.matrixWorld.elements, d2 = (e[12] - cx) ** 2 + (e[13] - cy) ** 2 + (e[14] - cz) ** 2;
          if (d2 >= 256) continue;
          UX(u)._snLo = true; UX(u)._hiD2 = d2;
          let at = NS.length;
          while (at > 0 && UX(NS[at - 1])._hiD2 > d2) at--;
          if (at < cap) {
            const last = Math.min(NS.length, cap - 1);
            for (let i = last; i > at; i--) NS[i] = NS[i - 1];
            NS[at] = u;
          }
        }
        for (let i = 0; i < NS.length && i < cap; i++) UX(NS[i])._snLo = false;
      }
      B.hiOK = true;
      for (const u of this.units) {
        const m = u.mesh;
        // F21（?f21split=1）：形を待つ兵は、描く間だけ丸ごと隠す（足元の影・束も作らない。描いた後 restoreBatchRoots で戻る）
        if (m && m._f21h) { if (m.visible) { m.visible = false; B.hiddenRoots.push(m); } continue; }
        this.contactShadow(u, B);
        // 落ちた陣笠（地面に一つずつ置いた形）も同じ束へ（一つずつ描かない）
        const hat = u.hatOff;
        if (hat && hat.parent && hat.visible && !hat.userData.groundKept) {
          const he = hat.matrixWorld.elements, hx = he[12] - cx, hy = he[13] - cy, hz = he[14] - cz;
          B.d2 = hx * hx + hy * hy + hz * hz;
          B.sph.center.set(he[12], he[13] + 1.6, he[14]);
          B.sph.radius = 3.4;
          B.on = B.fr.intersectsSphere(B.sph);
          B.hide = low && B.d2 > 2025;
          W1.children[0] = hat; this.batchWalk(W1, null, tag, B);
        }
        // 本人と武将は固有の材質・細かな形を保ち、一般兵だけまとめて描く。
        const keepQuality = u.isPlayer || u.type === 'busho' || u.look && (u.look.hero || typeof u.look.face === 'string' && u.look.face.startsWith('g:'));
        // 24m より先の武将・名のある者は、細かな形と材質のまま（fullDetail）同じ束へ入れる。一人ずつ部品ごとに描いていた
        //   （三方ヶ原の騎馬の寄せ：遠い騎馬武者15騎の部品256を一つずつ。181は同じ材質。11/17 K365）。本人は今までどおり
        const keepFar0 = keepQuality && !u.isPlayer && (u.camD ?? 0) >= 24 && !window.__apx?.nokeepfar;
        const nearKeep = K809B && keepQuality && !u.isPlayer && !keepFar0, keepFar = keepFar0 || nearKeep;
        if (keepQuality && !keepFar && (u.mounted || u.horse) && m && m.visible && m.parent && !u.imp) {
          // 11/21 K564【難】（クラウドし）：近くの武将の骨入りの馬の馬具（鞍・胸繋・尻繋）は一頭ずつ描かれていた（道明寺30秒で M:BN_* 約34回）。
          //   馬具は共有の材質なので、武将の体は今までどおり固有のまま、馬具だけ材質ごとの束へ入れる
          const e = m.matrixWorld.elements;
          B.sph.center.set(e[12], e[13] + 1, e[14]); B.sph.radius = 6;
          B.on = B.fr.intersectsSphere(B.sph);
          batchHorseTack(this, u, B, tag);
        }
        // 11/21 K564【難】（クラウドせ）：近くの武将・名のある者の体の部品（固有の材質のまま）も材質ごとの束へ。本人は元のまま
        if (keepQuality && !keepFar && !u.isPlayer && u.human && m && m.visible && m.parent && !u.imp) {
          const e = m.matrixWorld.elements;
          B.sph.center.set(e[12], e[13] + 1, e[14]); B.sph.radius = u.mounted ? 6 : 3.4;
          B.on = B.fr.intersectsSphere(B.sph);
          batchHumanBody(this, u, B, tag);
        }
        // 11/22 K564【難】手取川：骨の入った人の手の槍（しなる時は柄・中・先の三つの節）は一本ずつ描かれていた（渡り口の乱戦で M:spear 21回）。
        //   同じ形と材質の兵の束へ（形は細かいまま・影は元の形の影の束）。持ち主か槍を隠した時は描かない。本人は元のまま。指定の戦だけ
        if (this.world.def.humanSpearBatch && u.human && !u.isPlayer && !u.imp) this.batchHumanSpear(u, B, tag, W1, cx, cy, cz, keepQuality && !keepFar);
        if (!m || !m.visible || !m.parent || u.imp || keepQuality && !keepFar) continue;
        B.sh = u.qualityTier !== 2 && !!u.shOn && u.alive && !u.dying && !u.gone;
        B.pl = !!u.isPlayer || !!u.namedShadow || keepFar;   // 束へ入れた武将の影は部品の形のまま
        const e = m.matrixWorld.elements, dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz;
        B.d2 = dx * dx + dy * dy + dz * dz;
        B.sph.center.set(e[12], e[13] + 1, e[14]);
        // 長い槍の先と馬印が画面に残る間は、体の中心が外でも省かない。
        B.sph.radius = Math.max(u.mounted ? 6 : 3.4, (u.wpn?.userData.spec?.L || 0) + 1);
        // 画面の外の兵は、影を落とす部品だけ束ねる（影の描き込みで一つずつ描かない。見えない部品は元どおり外される）
        B.on = B.fr.intersectsSphere(B.sph);
        // 画質「低」（携帯）：150m より先の兵（背丈が二、三画素）と、45m より先の倒れた兵は、部品を描かない（一人ずつ描く旗・得物も）
        B.hide = low && (!B.on && !nearKeep || !keepFar && (B.d2 > 22500 || (!u.alive && B.d2 > 2025)));   // K809b：近くの武将は画面の外でも影の部品を残す（前は辿らず元のまま）
        // パソコンの近景と武将は細かな形を保ち、遠い一般兵は共有済みの距離別の形で束ねる。
        B.fullDetail = keepFar || (MEM_TIGHT ? u.qualityTier === 0 :
          !!(u.isPlayer || u.name || u.isSub || u.type === 'busho') ||
          Math.min(u.focusD ?? Infinity, u.camD ?? Math.sqrt(B.d2)) <= Math.max(16, LOD.near));
        B.poolFar = !B.fullDetail && (u.qualityTier > 0 || MEM_TIGHT && !!u.poolFar);
        if (UX(u)._snLo && !keepFar) { if (u.human) UX(u)._snLo = false; else { B.fullDetail = false; B.poolFar = true; } }   // 12/17 し：序の間の 16m 内の細かい形は近い数人まで（上の SN_CAP）
        B.hiOK = !low || !!u._hiOK;
        B.kq = nearKeep || K1217KF && keepFar0 && !window.__apx?.k1217kfoff;   // K809b：近くの武将は画質「低」の 10m の内も束へ（前は辿らず元のまま一つずつ）
        const retained = this.batchWalk(m, u.human && u.human.root, tag, B);
        B.hiOK = true; B.pl = false; B.poolFar = false; B.fullDetail = false; B.kq = false;
        // 軽い形にした人の指物（竿の骨に付け替えてあるので上の辿りでは届かない）も束へ。近くの細かな布の旗は元のまま
        const fl = u.flag, h = u.human;
        if (fl && h && h.lodFar && fl.parent && fl.parent === h.flagHolder && fl.visible && !fl.material?.userData?.nearFlag) { W1.children[0] = fl; this.batchWalk(W1, null, tag, B); }
        // 骨の入った人の髪・目・傷・近くの指物も、形と材質の組ごとの束へ（一人ずつ描かない）
        if (h) { batchHumanParts(this, u, B, tag); batchHumanBody(this, u, B, tag); }
        // 11/28 K564【難】（クラウドさ）：骨の無い軽い乗り手（侍・騎馬）の骨入りの馬の馬具も束へ。前は骨の入った人だけで、u12 手取川の近い騎馬で鞍・胸繋・尻繋が一頭ずつ（?apx の nolighttack で前）
        else if (u.horse && !window.__apx?.nolighttack) batchHorseTack(this, u, B, tag);
        B.sh = false;
        // 全部品が束へ移った兵は、描く間だけ親から走査を止める。骨・独自の材質は残す。
        // 高でも同じ（描いた後 onAfterRender の restoreBatchRoots で戻す。部品 2,300 個の木を projectObject と影の走査が辿らない。10/21 引き算）
        if (!retained && !m.isMesh) { m.visible = false; m._f11bh = 1; B.hiddenRoots.push(m); }   // _f11bh：描く間だけ隠した印（props.js の幟の束が「見えない親」と取り違えないよう。?f11state）
      }
      // 地に落ちた得物と、地面に刺さった矢（どちらも場に一つずつ置いた形）も同じ束へ。画質「低」は 35m より先を描かない
      //   城攻めのように討たれる者が多い戦では、落ちた槍と矢だけで描く回数が二百を越えていた
      const loose = (o) => {
        const oe = o.matrixWorld.elements, ox = oe[12] - cx, oy = oe[13] - cy, oz = oe[14] - cz;
        B.d2 = ox * ox + oy * oy + oz * oz;
        B.sph.center.set(oe[12], oe[13], oe[14]);
        B.sph.radius = Math.max(3.4, (o.userData.spec?.L || 0) + 1);
        B.on = B.fr.intersectsSphere(B.sph);
        B.hide = low && B.d2 > 1225;
        W1.children[0] = o; this.batchWalk(W1, null, tag, B);
        if (K809B && B.on && !B.hide) this.batchLitter(o, tag, B);
      };
      for (const u of this.units) { const w = u.dropped; if (w && w.parent === this.scene && w.visible && !w.userData.groundKept) loose(w); }
      // 主を失った馬・倒れた馬（場に一頭ずつ置いた馬）も同じ束へ。三方ヶ原の騎馬の突撃の後、馬だけで百回ほど描いていた
      const horse = (h) => {
        if (!h || h.parent !== this.scene || !h.visible) return;
        const he = h.matrixWorld.elements, hx = he[12] - cx, hy = he[13] - cy, hz = he[14] - cz;
        B.d2 = hx * hx + hy * hy + hz * hz;
        B.sph.center.set(he[12], he[13] + 1, he[14]); B.sph.radius = 3.4;
        B.on = B.fr.intersectsSphere(B.sph);
        B.hide = low && (!B.on || B.d2 > 22500);
        W1.children[0] = h; this.batchWalk(W1, null, tag, B);
        // 空馬・倒れた馬の骨入りの馬の馬具も束へ（11/28 K564 クラウドさ。?apx の nolighttack で前）
        if (h.userData?.horse?.real && !window.__apx?.nolighttack) { const HT = B.hLoose || (B.hLoose = { mounted: true, horse: null }); HT.horse = h; batchHorseTack(this, HT, B, tag); HT.horse = null; }
      };
      if (this.looseHorses) for (const o of this.looseHorses) horse(o.h);
      if (this.fallenHorses) for (const o of this.fallenHorses) horse(o.h);
      // 陣の中で絵図を囲む人（camp_life.js。軍勢の外の形）も同じ束へ
      if (this.extraBodies) for (const m of this.extraBodies) horse(m);
      if (this.litter) for (const o of this.litter) if (o.parent === this.scene && o.visible) loose(o);
      if (this.arrows) for (const a of this.arrows) if (a.stuck && a.mesh.parent === this.scene && a.mesh.visible) loose(a.mesh);
    }
    if (BATCH.on && cam) this.mergeReins(B, tag);
    this.soloDraw(B);
    // 前のコマでまとめていて今は外れた部品を、元の描き方へ戻す
    for (const c of B.prev) if (c.userData.bT !== tag) c.layers.mask = 1;
    const t = B.prev; B.prev = B.cur; B.cur = t; t.length = 0;
    const ubOne = (e, key, bm) => {
      e.im.count = e.n; e.im.visible = e.n > 0; e.im.userData.sn = e.n;
      if (e.n) {
        e.idle = 0;
        if (!UB_SAME) { e.im.instanceMatrix.needsUpdate = true; if (e.col) e.im.instanceColor.needsUpdate = true; }
        else if (!ubSame(e)) {
          const m = e.im.instanceMatrix; m.clearUpdateRanges(); m.addUpdateRange(0, e.n * 16); m.needsUpdate = true;
          if (e.col) { const c = e.im.instanceColor; c.clearUpdateRanges(); c.addUpdateRange(0, e.n * 3); c.needsUpdate = true; }
        }
      }
      // 20 秒ほど誰も入らない束は手放す（兵の着せ替えで形が入れ替わるたびに束が増え、古い形を GPU に残していた。要ればまた作る。10/19）
      // 12/17 Kaito（1.13 関所の実機で関ヶ原が 692 秒で落ちた根）：手放した束がすぐまた要る鍵は、手放すたびに待ちを倍に（六回まで）。
      //   本人が陣で止まっている関ヶ原の Mac の WebKit で、340 秒に束の手放し 3303・同じ鍵の作り直し 38 回ずつ（約九秒ごと）。作るたびに GL の buffer と
      //   配列を新しく取り、JS の heap の外（WebKit malloc）が伸びた。?k1217bk=0 で前の通り
      else if ((e.idle = (e.idle || 0) + 1) > (MEM_TIGHT ? 240 : 900) * (BK_OFF ? 1 : 1 << Math.min(6, reOf(key))) && B.retired < 2 && B.retireMs < 0.5) {
        const started = performance.now();
        if (!BK_OFF) reBump(key);
        this.scene.remove(e.im); e.im.dispose(); bm.delete(key); SOLO_STAT.batchesDisposed++;
        B.retired++; B.retireMs += performance.now() - started;
      }
    };
    // 12/19 クラウド F63（?f63gc=1・既定は切）：束の表（Map）を for…of の [鍵, 値] で回すと、一つの束ごとに二つの値の配列と回し手の答えの物を作って捨てていた
    //   （e09 の一コマの割り当ての『next < batchDraw』約 30KB）。forEach で同じ順に同じ物を回す（途中で消した束の扱いも for…of と同じ）
    for (const bm of B.maps) { if (F63GC) bm.forEach(ubOne); else for (const [key, e] of bm) ubOne(e, key, bm); }
    // 12/12 F20（d07 の一番長いコマ 145ms の根）：近い兵と馬の細かい形（騎馬の将の胴 44ms・馬の胴 29ms）は、16m／30m の内へ入ったコマで、束ねの道（batchWalk）が
    //   枠なしでその場に作っていた（同じコマに二つ三つ重なる。多くはカメラを振った時に 16m 内の兵が画面へ入る時）。画面の外も含め、あと 10m で入る部品の
//   細かい形を、このコマにほかの作りが無かった時だけ一つ先に作っておく（遅く作る形の表 LAZY_HI を一コマ 400 件ずつ巡る）。
    //   作る形・使い始める距離・描く物は同じ（作る時が前へずれるだけ＝画素は同じ）。?f20pre=1 で入（既定は切）
    if (F20_PRE.on && HI_MADE.n === hiN0 && cam) f20PreOne(cam);
    if (F20_PRE.ahead && cam) f20Ahead(cam, HI_MADE.n !== hiN0);
  }
  // 11/27 K564（クラウド Sanae）：騎馬の手綱（units_model.js の riderTack が毎コマ動かす線。一騎に一つ）を、場面の座標へ写して一本の線の束で描く。
  //   手取川の乱戦で近くの騎馬の手綱が一騎ずつ九回描かれていた。形・色・動きは同じ（このコマの動いた後の位置を写す）。?apx の noreinmerge で前の通り
  mergeReins(B, tag) {
    if (window.__apx?.noreinmerge) { if (this._reins) this._reins.l.visible = false; return; }
    let M = this._reins;
    if (!M) {
      const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(20 * 3 * 48), 3).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', a); g.setDrawRange(0, 0);
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial()); l.frustumCulled = false; l.matrixAutoUpdate = false; l.name = 'reinBatch'; l.visible = false;
      this.scene.add(l); M = this._reins = { g, a, l, cap: 48 };
    }
    const arr = M.a.array, sph = B.partSphere;
    let n = 0, mat = null;
    for (const u of this.units) {
      const R = u.riderModel && u.riderModel.reins;
      if (!R || !R.visible || !(R.layers.mask & B.cameraMask) && R.userData.bT === undefined) continue;
      let vis = true; for (let o = R.parent; o; o = o.parent) { if (!o.visible) { vis = false; break; } if (o === this.scene) break; }
      if (!vis || !R.parent) continue;
      const src = R.geometry.attributes.position, cnt = src.count;
      if (cnt !== 20 || n >= M.cap || mat && R.material !== mat) continue;
      if (R.geometry.boundingSphere && !B.fr.intersectsSphere(sph.copy(R.geometry.boundingSphere).applyMatrix4(R.matrixWorld))) continue;
      mat = R.material;
      const e = R.matrixWorld.elements, s0 = src.array, o0 = n * 60;
      for (let i = 0; i < 60; i += 3) {
        const x = s0[i], y = s0[i + 1], z = s0[i + 2];
        arr[o0 + i] = e[0] * x + e[4] * y + e[8] * z + e[12]; arr[o0 + i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; arr[o0 + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      R.layers.mask = 0; R.userData.bT = tag; B.cur.push(R); n++;
    }
    M.l.visible = n > 0;
    if (n) { M.l.material = mat; M.g.setDrawRange(0, n * 20); M.a.clearUpdateRanges?.(); M.a.needsUpdate = true; }
  }
  // 一人だけが使う形（その兵だけの甲冑・倒れ姿・小袖など）の束は、一つの束で一人を描いていた（兵の数だけ描く回数が増える）。
  //   材質と頂点の作りが同じ物を、一つの BatchedMesh へまとめて一回で描く（形は初めて使う時に一度だけ写す。行列は毎コマ）。
  //   形・材質・色・動きは変えない。一括描画の拡張の無い機種と、入れ物が満ちた時は今までどおり
  soloDraw(B) {
    const P = this.solo || (this.solo = { pools: new Map(), sig: new WeakMap(), frame: 0, again: new Map() });
    P.frame++;
    if (window.__apx?.multi) SOLO.multi = window.__apx.multi;
    if (window.__apx?.pools) SOLO.pools = window.__apx.pools;
    if (window.__apx?.soloG) SOLO.g = window.__apx.soloG; if (window.__apx?.soloV) SOLO.v = window.__apx.soloV; if (window.__apx?.shards) SOLO.shards = window.__apx.shards;   // K564 の比べ用
    // 同時に休眠した束を一斉に返さない。通常の束と合わせて二つまで、返却が半ミリ秒を越えたら次のコマへ。
    // 待つ束も非表示にし、再び使う束は休眠を取り消す。返却待ちの配列や写しは作らない。
    B.retired = 0; B.retireMs = 0;
    let restored = 0;
    // 束が多い時は一コマに返す数（二つ・半ミリ秒）を前借りで増やす（十二・一ミリ秒）。姿の入れ替えで一人だけの束が次々に出来、
    //   二つずつでは追いつかず、森部 4 分で 1100 個に増え、捨てた形（束ねた人の色の配列）を鍵に抱えていた（10/20）
    if (B.maps) { let nb = 0; for (const bm of B.maps) nb += bm.size; if (nb > 240) { B.retired = -10; B.retireMs = -0.5; } }
    // 装いの切替で使わなくなった束も返す。元の形への参照と大きな頂点配列を戦の終わりまで抱えない。
    // 短い休眠は再利用し、今も描く兵の束は保つ。材質はほかの束と共有なので返さない。
    for (const [key, pool] of P.pools) {
      pool.idle = pool.used.length ? 0 : (pool.idle || 0) + 1;
      if (pool.used.length && !pool.repacking) pool.retireGeo = 0;
      // 詰め直しは一度に一つだけ（天王寺で四つが同時に入り、戻し終わるまで二分ほど束に入らない兵が増えた）
      if (P.repackKey && !P.pools.has(P.repackKey)) P.repackKey = null;
      if (F21_REPACK && F21_ROOM && MEM_TIGHT && !pool.repacking && !P.repackKey && (P.capT || -9) >= P.frame - 2 && (pool.bytes || 0) >= 2.5 * 1048576
        && P.frame - ((P.repackAt || (P.repackAt = new Map())).get(key) ?? -1e9) > 1800 && pool.ng >= 8) {
        let fresh = 0; for (let id = 0; id < pool.ng; id++) if (P.frame - (pool.last[id] || 0) < 120) fresh++;
        if (fresh < pool.ng * 0.25) { pool.repacking = true; P.repackKey = key; pool.retireGeo = 0; SOLO_STAT.repackStart = (SOLO_STAT.repackStart || 0) + 1; }
      }
      for (const id of pool.used) pool.bm.setVisibleAt(id, false);
      pool.used.length = 0; pool.bm.visible = false;
      // 一度返して作り直した束は、休眠を長く待ってから返す（10/31 iPhone 三木：大きな束を十秒ごとに返しては作り直し、開戦150秒に落ちた）
      // 11/24 K643（iPhone の桶狭間の落ち）：携帯は休眠 240 コマ（8秒）で必ず返していて、一度返して作り直した束の「長く待つ」が効いていなかった。
      //   桶狭間 200秒に束の入れ物を 340 個作り直し、返す前の読み戻しと合わせて約280MB の配列を作っては捨てていた（iPhone の WebKit は片付けが追いつかず WebContent が伸びる）。
      //   携帯も、作り直した束は 64秒・120秒・176秒と長く待つ（__apx.oldretire で前の通り）
      // 12/05 F21（枠の割り振り・手取川と天王寺の一つずつ描く束）：携帯で枠（UB_BUDGET）が埋まり、入れ物を作れずに待つ一人だけの束がある間（P.capT＝直前の二コマで諦めた）は、
      //   作り直した事の無い小さな入れ物（2.5MB 未満）が六十コマ（約二秒）使われなければ返して、待っている材質へ枠を回す。大きな入れ物・一度作り直した入れ物は今まで通り長く待つ。?f21room=0 で前の通り
      const capEarly = F21_ROOM && MEM_TIGHT && (P.capT || -9) >= P.frame - 2 && (pool.bytes || 0) < 2.5 * 1048576 && !P.again.get(key) && pool.idle > 60;
      const capIdleBig = F20_POOL && F21_ROOM && MEM_TIGHT && !capEarly && (P.capT || -9) >= P.frame - 2 && (pool.bytes || 0) >= 2.5 * 1048576 && pool.idle > 90 &&
        (() => { const mk = String(key).split('|')[0]; for (const [k2, q] of P.pools) if (q !== pool && q.idle === 0 && String(k2).split('|')[0] === mk) return true; return false; })();
      if (capIdleBig && !pool._f20cnt) { pool._f20cnt = 1; SOLO_STAT.f20idleBig = (SOLO_STAT.f20idleBig || 0) + 1; }
      if ((capEarly || capIdleBig || pool.repacking || pool.idle > (MEM_TIGHT ? 240 * (window.__apx?.oldretire ? 1 : 1 + 7 * Math.min(3, P.again.get(key) || 0)) : 900 * (1 + 3 * Math.min(3, P.again.get(key) || 0))) ) && B.retired < 2 && B.retireMs < 0.5) {
        const started = performance.now();
        // 配列は束の中だけに残っている。全形を一度に読み戻すと、返却一つでも
        // 大量の確保と写しが集中する。束を残したまま一コマ一配列ずつ戻す。
        let scanned = 0, waiting = false;
        pool.retireGeo = pool.retireGeo || 0;
        while (pool.retireGeo < pool.geos.length && scanned < 32) {
          const g = pool.geos[pool.retireGeo];
          for (const name in g?.attributes) {
            const a = g.attributes[name];
            if (!a._poolRef) continue;
            if (restored >= (pool.repacking ? 8 : 1)) { waiting = true; break; }   // 詰め直し中は一コマ八つまで戻す（0.5ms の枠は同じ）
            void a.array; restored++;
          }
          if (waiting) break;
          if (g?.index?._poolRef) {
            if (restored >= (pool.repacking ? 8 : 1)) { waiting = true; break; }
            void g.index.array; restored++;
          }
          pool.retireGeo++; scanned++;
          if (performance.now() - started >= 0.5) break;
        }
        B.retireMs += performance.now() - started;
        if (waiting || pool.retireGeo < pool.geos.length || B.retireMs >= 0.5) continue;
        const disposeAt = performance.now();
        this.scene.remove(pool.bm); pool.bm._f02dead = true; pool.bm.dispose(); P.pools.delete(key); SOLO_STAT.poolsDisposed++; P.poolBytes = Math.max(0, (P.poolBytes || 0) - (pool.bytes || 0)); SOLO_STAT.poolBytes = P.poolBytes; P.again.set(key, (P.again.get(key) || 0) + 1);
        if (pool.repacking) { P.repackKey = null; P.repackAt.set(key, P.frame); SOLO_STAT.repacked = (SOLO_STAT.repacked || 0) + 1; }
        B.retired++; B.retireMs += performance.now() - disposeAt;
      }
    }
    if (!SOLO.on || !hasMultiDraw()) return;
    // 新しい装い・援軍が重なっても、大きな入れ物は一コマ一つ、形の転送は四つまで。
    // 作成・転送の実作業が1msを越えたら次のコマへ。未完成の兵は元の束で全員描く。
    let made = 0, copied = 0, workMs = 0;
    // 11/21 K564（cloud-12）：筋書きの戦も携帯で同じに（兵一人二人の束が残る元・?oldsolo2 で前）
    const soloOnline = !!(this.world.def.onlineMatch || window.__army4k || !OLD_SOLO2);   // 11/21 K590②：オンラインだけ、一コマに束へ移す形を 32・2ms まで（乱戦に一度に出来る一人だけの形を早く移し切る）
    for (const bm of [B.map, B.mapM]) for (const e of bm.values()) {
      // 一人（二人まで）だけが使う形。二人の時は形を二つ写す
      if (e.n < 1 || e.n > SOLO.multi || e.mixed || !e.src || !e.bmat || !e.bmat.isMaterial || e.im.material?.transparent) continue;
      const g = e.src;
      let sig = P.sig.get(g);
      if (sig === undefined) {
        sig = g.morphAttributes.position || (g.groups && g.groups.length > 1) || !g.attributes.position ? '' : (g.index ? 'i' : 'n');
        if (g.isInstancedBufferGeometry) sig = '';
        if (sig) for (const k of Object.keys(g.attributes).sort()) {
          const a = g.attributes[k];
          // 頂点数と違う長さの値は束へ写せない。元の描き方を保つ。
          if (a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute || a.count !== g.attributes.position.count) { sig = ''; break; }
          sig += ',' + k + a.itemSize + (a.normalized && !soloLooseName(k, a) ? 'n' : '');
        }
        P.sig.set(g, sig);
      }
      if (!sig) continue;
      // 満ちた入れ物は、同じ材質の二つ目・三つ目へ回す（10/23 実機：満杯待ちが30秒に二千回。束ねられない一人だけの束が百五十ほど残り、描く回数を押し上げていた）
      const base = e.bmat.uuid + '|' + sig + (e.neg ? '|n' : '');
      let key = base, pool = P.pools.get(key);
      for (let s = 1; s < SOLO.shards && pool && (pool.fullAt > P.frame - 60 || K809B && pool.repacking) && !pool.ids.has(g); s++)   // K809b：詰め直し中（返す途中）の入れ物へは新しい形を入れず次の写しへ（返すまで一人だけの束が残っていた）
      { key = base + '|' + s; pool = P.pools.get(key); }
      // 12/07 K809b：携帯で一つの材質（関ヶ原の任務5では鏡写しの体の材質）が二つ目・三つ目の写しを作って入れ物の枠（UB_BUDGET）を使い切り、
      //   ほかの材質の一人だけの束が入れ物を持てず一つずつ描かれていた。写しが満ちても、枠の半分を越えていたら新しい写しは作らず、
      //   一番前に満ちた写しの、しばらく描いていない場所へ上書きする（soloReuse・前からある満ちた時の手）。ほかの材質へ枠を残す。
      //   ほかの材質が枠で断られて待っている間（二秒ほど）は枠の半分、そうでない時は枠の九割で写しを止める（入れ物を作り始めた所で写しを絞らない）
      if (!pool && K809B && MEM_TIGHT && key !== base && (P.poolBytes || 0) > UB_BUDGET * memBudgetScale() * ((P.capOtherT ?? -1e9) >= P.frame - 60 && P.capOtherBase !== base ? 0.5 : 0.9)) {
        let fb = null, fk = null;
        for (let s2 = 0; s2 < SOLO.shards; s2++) { const k2 = s2 ? base + '|' + s2 : base, q = P.pools.get(k2); if (q && !q.repacking && (!fb || (q.fullAt ?? -1e9) < (fb.fullAt ?? -1e9))) { fb = q; fk = k2; } }
        if (!fb) continue;
        pool = fb; key = fk; SOLO_STAT.k809bShard = (SOLO_STAT.k809bShard || 0) + 1;
      }
      if (!pool) {
        // 11/29 K564【難】（クラウドせ）：関ヶ原の崩れの刻（567秒）は入れ物が上限の三十二で満ち（小さな入れ物が多い）、体の入れ物の二つ目の写し（shard）が作れず、
        //   二・三人だけの体の束が十ほど一つずつ描かれていた。戦の def.soloPools で、その戦だけ上限を上げる（三十二を越えた分は roomS で小さく取る）
        if (P.pools.size >= (window.__apx?.pools ? SOLO.pools : this.world.def.soloPools || SOLO.pools) || made >= 1 || workMs >= 1) continue;
        if (K1229SE && (P.one?.get(key) || 0) > P.frame) continue;   // K1845-dc1：形が一つだけだった材質は二秒ほど見積もり直さない
        const started = performance.now();
        let fastCap = false;
        // 12/04 F21（重さ・k06 関ヶ原）：携帯で入れ物の合わせた上限（UB_BUDGET）が埋まった後、入れ物の無い一人だけの束（関ヶ原 100 秒で 13 のうち 10）が
        //   毎コマ一つずつ、下の「全部の束を巡って大きさを見積もる」所を回してから上限で諦めていた（一コマ約 10 回・作れた入れ物 0）。
        //   見積もりの一番小さい値（頂点・番号は余裕の下限、形の数は上限まで）でも上限を越えるなら、巡らずに同じ答え（作らない）を返す。
        //   下の式で bytes は必ずこの値以上になるので、答えは前と同じ。?apx の f21cap=0（__apx.f21capOff）と oldsolo・oldsolog・ubnocap の時は前の通り
        if (MEM_TIGHT && !window.__apx?.f21capOff && !window.__apx?.ubnocap && !window.__apx?.oldsolo && !window.__apx?.oldsolog) {
          const big0 = !!(this.world.def.onlineMatch || window.__army4k || !OLD_SOLO2), ms0 = memBudgetScale();
          const roomV0 = Math.round((!big0 ? 16000 : 32000) * ms0), roomS0 = P.pools.size >= (F21_ROOM ? 2 : 16) && !window.__apx?.bigextra ? 4 : 1;
          const minV = Math.min(SOLO.v, roomV0 / roomS0), minI = g.index ? Math.min(SOLO.i, roomV0 * 3 / roomS0) : 0;
          let minB = minI * 4 + SOLO.g * 64;
          for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k]; minB += minV * a.itemSize * (soloLooseName(k, a) ? 4 : (attrCtor(a)?.BYTES_PER_ELEMENT || 4)); }
          if ((P.poolBytes || 0) + minB > UB_BUDGET * ms0) {
            // 確かめ用（__apx.f21capVerify）：飛ばさずに下の元の見積もりも回し、元も「作らない」になるかを数える（違えば SOLO_STAT.capMis）
            if (window.__apx?.f21capVerify) fastCap = true;
            else { SOLO_STAT.capped = (SOLO_STAT.capped || 0) + 1; SOLO_STAT.cappedFast = (SOLO_STAT.cappedFast || 0) + 1; P.capT = P.frame; if (key === base) { P.capOtherT = P.frame; P.capOtherBase = base; } continue; }
          }
        }
        // 最大十五万頂点を材質ごとに先取りせず、今束ねる部品の分だけ確保する。
        // 後から入り切らない形は、従来どおり元の束で全員を描く。
        let maxV = 0, maxI = 0, maxG = 0, nShape = 0;
        const names = Object.keys(g.attributes).sort();
        for (const map of [B.map, B.mapM]) for (const entry of map.values()) {
          const shape = entry.src;
          if (entry.n < 1 || entry.n > SOLO.multi || entry.mixed || entry.bmat?.uuid !== e.bmat.uuid || !entry.neg !== !e.neg || !shape || entry.im.material?.transparent) continue;
          if (!!shape.index !== !!g.index || Object.keys(shape.attributes).length !== names.length) continue;
          if (!names.every(name => {
            const a = shape.attributes[name], ref = g.attributes[name];
            return a && a.itemSize === ref.itemSize && (!!a.normalized === !!ref.normalized || (soloLooseName(name, a) || !a.normalized) && (soloLooseName(name, ref) || !ref.normalized));
          })) continue;
          maxV += Math.ceil(shape.attributes.position.count * 1.15) * entry.n;
          maxI += (shape.index ? Math.ceil(shape.index.count * 1.15) : 0) * entry.n;
          maxG += entry.n; nShape++;
        }
        // 12/29 K1845-dc1（クラウドせ・関ヶ原 180 秒で入れ物 41 のうち中身一つが 12）：この材質で一人描きの形が一つしか無い時は入れ物を作らない。
        //   一つの形だけなら元の束でも入れ物でも一本で描くので本数は同じで、入れ物は枠（UB_BUDGET）だけ食い、ほかの材質が枠で断られて一つずつ描かれていた。
        //   形が二つ以上来たら今まで通り作る。元の束は今まで通り全員を描く（映る兵は替わらない）。?k1229se=0 で前
        if (K1229SE && nShape < 2) { (P.one || (P.one = new Map())).set(key, P.frame + 60); SOLO_STAT.k1229one = (SOLO_STAT.k1229one || 0) + 1; workMs += performance.now() - started; continue; }
        const needV = maxV, needI = maxI;   // K1801：今すぐ要る分
        // 作った時の分だけでは、後から来る一人だけの形が入らず（入れ物は大きくならない）、入れ物の数の上限（十）に小さな物が並んで
        //   乱戦の一人・二人だけの束が一コマ二百回ほど残っていた（10/28 姉川）。後から来る分も見込んで余裕を取る（小さな形なので一つ 1MB ほど）
        // 11/21 K590②（cloud-32・オンラインの乱戦で描く回数が300を越えた）：オンラインの試合（def.onlineMatch・試しの野の window.__army4k）だけ、
        //   携帯でも入れ物をパソコンと同じ大きさに（小さな入れ物が満ちて、一人・二人だけの束が一コマ百五十ほど残っていた）。筋書きの戦は今まで通り
        const soloBig = !!(this.world.def.onlineMatch || window.__army4k || !OLD_SOLO2);
        const _ms = MEM_TIGHT ? memBudgetScale() : 1;   // 11/22 K623：落ちた端末・記憶の少ない携帯は入れ物を 0.75〜0.6 に（描く回数は over300 が測る）
        const roomG = Math.round((MEM_TIGHT && !soloBig ? 48 : 96) * _ms), roomV = Math.round((MEM_TIGHT && !soloBig ? 16000 : 32000) * _ms);
        // 11/27 K564（クラウドわ）：十七個目からの入れ物は、一つ・二つの形しか来ない材質の物なので、余裕を四分の一に（枠を三十二にした時、
        //   大きな余裕のままでは三木の JS の山が 530MB→650〜720MB に膨らんだ）。入り切らない形は今まで通り元の束で描く
        const roomS = P.pools.size >= (F21_ROOM && MEM_TIGHT ? 2 : 16) && !window.__apx?.bigextra ? 4 : 1;
        if (!window.__apx?.oldsolo) maxG = Math.max(maxG * 2, roomG), maxV = Math.max(maxV * 2, roomV / roomS), maxI = g.index ? Math.max(maxI * 2, roomV * 3 / roomS) : maxI;
        maxV = Math.min(SOLO.v, maxV); maxI = Math.min(SOLO.i, maxI); maxG = Math.min(SOLO.g, maxG);
        // 11/27 K564【難】（クラウドさ）：上杉の手取川の乱戦で、兵の材質の入れ物が形の数（作った時の二倍＝322・202）で満ち、頂点はまだ二万ほど余っているのに
        //   一人だけの束が四十ほど一つずつ描かれていた。形の数の枠は行列の表だけで軽い（420 でも数KB）ので、いつも上限まで取る（頂点・番号の枠は今まで通り）。?apx の oldsolog で前の通り
        if (!window.__apx?.oldsolog) maxG = SOLO.g;
        // 11/30 K630（クラウドさ・iMac の実機の落ち 設楽原131秒・比叡山869秒）：humanBatch には HB_BUDGET があるが、この入れ物には頂点の合わせた上限が無く、
        //   Chrome の iPhone 見なしで設楽原2分に 3→61MB まで伸びていた。携帯（MEM_TIGHT）だけ、入れ物の合わせたバイトを UB_BUDGET の内に。越えたら作らず元の束で描く。?apx の ubnocap で前の通り
        let bytes = maxI * 4 + maxG * 64;
        for (const k of names) { const a = g.attributes[k]; bytes += maxV * a.itemSize * (soloLooseName(k, a) ? 4 : (attrCtor(a)?.BYTES_PER_ELEMENT || 4)); }
        // 12/12 クラウドか（重さ・手取川 170秒）：携帯で兵の体の材質の入れ物が一つ 10.5MB（十五万頂点・色は float）で三つ立ち、枠 30MB を使い切って、
        //   騎馬の馬具の三つの材質（一人描きの束 約50）が入れ物を持てず一つずつ描かれていた。携帯は一つの入れ物を枠の四分の一までに（頂点・番号を同じ割合で縮める）。
        //   入り切らない形は今まで通り二つ目の写しか元の束で描く。?k1212sp=0 で前
        if (MEM_TIGHT && K1212SP && !window.__apx?.ubnocap) {
          const cap = UB_BUDGET * memBudgetScale() * 0.25;
          if (bytes > cap) {
            const fixB = maxG * 64, varB = bytes - fixB, sc = Math.max(0.05, (cap - fixB) / varB);
            maxV = Math.floor(maxV * sc); maxI = Math.floor(maxI * sc / 3) * 3; bytes = fixB + Math.ceil(varB * sc);
            SOLO_STAT.k1212sp = (SOLO_STAT.k1212sp || 0) + 1;
          }
        }
        if (MEM_TIGHT && !window.__apx?.ubnocap && (P.poolBytes || 0) + bytes > UB_BUDGET * memBudgetScale()) { SOLO_STAT.capped = (SOLO_STAT.capped || 0) + 1; P.capT = P.frame; if (key === base) { P.capOtherT = P.frame; P.capOtherBase = base; } if (fastCap) SOLO_STAT.capSame = (SOLO_STAT.capSame || 0) + 1; continue; }
        if (fastCap) SOLO_STAT.capMis = (SOLO_STAT.capMis || 0) + 1;
        const bmesh = new THREE.BatchedMesh(maxG, startSize(needV, maxV), startSize(needI, maxI), batchVariant(e.bmat));   // 12/29 K1801（k1801_grow.js・?k1801d=0 で前）：使う分だけで始めて、足す時に maxV・maxI まで広げる
        // 12/04 F20：型だけの見本をいつも渡す（前は色の型を直す時だけ。ほかの時は三が最初の形の配列に触り、GPU だけに手放した形を読み戻して待っていた）。?apx の soloinit で前の通り
        if (!window.__apx?.soloinit || names.some((k) => soloLooseName(k, g.attributes[k]))) {
          // 色を float の入れ物で始める（三の _initializeGeometry は最初の形の型で取るので、型だけの見本を先に渡す。配列には触らない）
          const ref = { attributes: {}, getAttribute(n) { return this.attributes[n]; }, getIndex() { return g.index || null; } };
          for (const k of names) { const a = g.attributes[k], loose = soloLooseName(k, a); ref.attributes[k] = { array: new (loose ? Float32Array : attrCtor(a))(0), itemSize: a.itemSize, normalized: loose ? false : a.normalized, usage: a.usage, constructor: THREE.BufferAttribute }; }
          bmesh._initializeGeometry(ref); growInit(bmesh, maxV, maxI);
        }
        bmesh._validateGeometry = soloValidate;
        bmesh.name = 'unitBatch'; bmesh.matrixAutoUpdate = false; bmesh.frustumCulled = false; bmesh.perObjectFrustumCulled = true; bmesh.sortObjects = false;
        if (e.neg) { bmesh.matrix.makeScale(-1, 1, 1); bmesh.matrixWorld.copy(bmesh.matrix); }
        bmesh.castShadow = false; bmesh.receiveShadow = e.im.receiveShadow;
        this.scene.add(bmesh);
        pool = { bm: bmesh, ids: new Map(), retry: new WeakMap(), geos: [], last: [], used: [], nv: 0, ni: 0, ng: 0, maxV, maxI, maxG, bytes }; P.pools.set(key, pool); P.poolBytes = (P.poolBytes || 0) + bytes; SOLO_STAT.poolBytes = P.poolBytes;
        SOLO_STAT.poolsMade++;
        made++; workMs += performance.now() - started;
      }
      // 満ちた束への転送を毎コマ試さない。待つ間も元の束で全員描く。
      if ((pool.retry.get(g) || 0) > P.frame) continue;
      let ids = pool.ids.get(g);
      // CPU の配列を手放した形は、写す時に GPU から読み戻す（GPU を待つ）。読み戻しを許すコマ（main.js の may：既に読み戻したコマか十五コマに一度）だけ試し、
      //   読み戻しが起きたコマには十まで・4ms までまとめて写す（固まるコマを減らす。10/27 tarapon「乱戦でカクつく」）
      const GO = globalThis.__gpuOnly;
      if (GO && (!ids || ids.length < e.n) && !GO.may() && soloNeedsReadback(g)) { SOLO_STAT.waitRb = (SOLO_STAT.waitRb || 0) + 1; continue; }
      if (!ids) pool.ids.set(g, ids = []);
      while (ids.length < e.n) {
        const synced = !!GO && GO.readback !== GO.rb0;
        // GPU から読み戻す形は一コマ4つ（読み戻したコマは10）まで。CPU に配列が残る形は写しが軽いので、数でなく時間（1ms）で区切り16まで
        //   （一コマ4つでは、開戦に一度に六百ほど出来る一人だけの形が束へ移り切るまで実機でも一分ほど掛かり、その間一人ずつ描いていた。11/17 K365 手取川・三方ヶ原）
        const rbNeed = GO && soloNeedsReadback(g), fast = !rbNeed && !window.__apx?.soloslow;
        if (fast ? copied >= (soloOnline ? 32 : 16) || workMs >= (soloOnline ? 2 : 1) : copied >= (synced ? 10 : 4) || workMs >= (synced ? 4 : 1)) { SOLO_STAT.waitBudget = (SOLO_STAT.waitBudget || 0) + 1; if (rbNeed) SOLO_STAT.waitBudgetRb = (SOLO_STAT.waitBudgetRb || 0) + 1; break; }
        const started = performance.now();
        const nv = g.attributes.position.count, ni = g.index ? g.index.count : 0, rv = Math.ceil(nv * 1.15), ri = ni ? Math.ceil(ni * 1.15) : 0;
        // 入れ物が満ちたら、しばらく使っていない形の場所（大きさの足りる物）へ上書きする（多めに取った場所の大きさで数える）
        let id;
        if (pool.nv + rv > pool.maxV || pool.ni + ri > pool.maxI || pool.ng >= pool.maxG) id = soloReuse(pool, g, nv, ni, P.frame);
        // 11/27 K564（クラウド Sanae）：写す時の失敗（形の作りが合わない等）一つで入れ物ごと『満ち』にしていた（ng＝上限）。手取川の乱戦で分けの二つ目・三つ目が
        //   頂点三千ほどのまま満ちとなり、一人だけの束が百ほど一つずつ描かれていた。満ちの失敗（枠を越えた）だけ満ちにし、ほかの失敗はその形だけ二十秒待たせる。?apx の oldaddfail で前の通り
        else { try { growTo(pool.bm, pool.nv + rv, pool.ni + ri, pool.maxV, pool.maxI); id = pool.bm.addGeometry(g, rv, ni ? ri : -1); } catch (err) { const msg = String(err && err.message || err); SOLO_STAT.addErr = msg.slice(0, 120); SOLO_STAT.addErrN = (SOLO_STAT.addErrN || 0) + 1;
          if (window.__apx?.oldaddfail || /Maximum|exceeds/i.test(msg)) { pool.ng = pool.maxG; id = -1; } else { pool.retry.set(g, P.frame + 600); id = -2; } } if (id >= 0) { pool.nv += rv; pool.ni += ri; pool.ng++; } }
        if (id === -2) break;
        if (id < 0) { pool.retry.set(g, P.frame + 30); pool.fullAt = P.frame; SOLO_STAT.full++; const fw = SOLO_STAT.fullWhy || (SOLO_STAT.fullWhy = {}), w = pool.ng >= pool.maxG ? 'g' : pool.nv + rv > pool.maxV ? 'v' + pool.maxV : 'i'; fw[w] = (fw[w] || 0) + 1; break; }
        pool.retry.delete(g);
        soloUpload(pool.bm, id);
        // 二人分の片方だけ出来た場合、完成まで元の束に任せる。
        pool.bm.setVisibleAt(id, false);
        ids.push(id); pool.geos[id] = g; pool.last[id] = P.frame;
        soloDropArrays(pool, id, g);
        copied++; workMs += performance.now() - started;
      }
      if (ids.length < e.n) {
        if (!ids.length) pool.ids.delete(g);
        continue;
      }
      for (let k = 0; k < e.n; k++) {
        const id = ids[k];
        pool.last[id] = P.frame;
        _soloM.fromArray(e.arr, k * 16); pool.bm.setMatrixAt(id, _soloM); pool.bm.setVisibleAt(id, true); pool.used.push(id);
      }
      e.n = 0;
    }
    for (const pool of P.pools.values()) pool.bm.visible = pool.used.length > 0;
  }
  restoreBatchRoots() {
    const roots = this.batch && this.batch.hiddenRoots;
    if (!roots) return;
    for (const root of roots) { root.visible = true; root._f11bh = 0; }
    roots.length = 0;
  }
  batchWalk(o, skip, tag, B) {
    const ch = o.children;
    let retained = false;
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (!c.visible) continue;
      if (c === skip) { retained = true; continue; }
      if (B.hide) { if (c.isMesh && !c.isSkinnedMesh) { c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c); } }
      else if (c.isMesh && (c.material === MAT || c.material?.userData?.waterSource === MAT || fallenOf(c.material) || (c.material?.userData?.batchAs === MAT && B.d2 > (c.material.userData.batchNear || 0))) && (B.on || (c.castShadow && B.sh)) && !c.isSkinnedMesh && !c.isInstancedMesh) {
        const L = c.userData.lod;
        if (L || c.onBeforeRender === NO_OBR) {
          let geo = c.geometry;
          if (L) {
            const limit = B.low ? this.world.def.lowUnitNear || this.world.def.denseFront || this.world.def.lowArmyDetail
              : this.world.def.highUnitNear && (L[2] == null || L[2] <= 16);
            const nr = limit ? Math.min(L[2] ?? LOD.near, LOD.near) : L[2] ?? LOD.near;
            // 12/12 F10（?f10lodlazy=1）：作っていない細かい形は、近さの境（nr）の 14m 手前から一コマ 3ms までで先に作る（境に入った時には出来ている＝絵は同じ。
            //   一度に何人も近づいた時に一コマで何人分も作らない）。カメラが飛んで急に境の内に入った時だけ、今まで通りその場で作る
            if (F10_LODLAZY && L.peekHi && !L.peekHi() && LOD.on && !B.poolFar && !B.kq && !B.fullDetail && B.d2 < (nr + 14) * (nr + 14) && B.d2 >= nr * nr) hiPrefetch(L);
            geo = B.kq ? lodByCam(c, L, B) : B.fullDetail ? hiNow(L) : B.poolFar ? L[1] : !LOD.on || B.d2 < nr * nr ? hiNow(L) : L[1];
          }
          // 色の表（unit_pal）の束で描く形は、元の形の配列を使わない（組の形を描く）。配列を使う時だけ印を押し、iPhone の掃除で手放せるようにする
          //   （倒れた兵の体と頭が印を押され続け、死体 120 で 50MB が残っていた。10/20）
          // 12/11 改修01（t44）：段の切り替わりで初めて組み分けする形は、その時には CPU の写しを手放していて GPU から読み戻していた（関ヶ原 163KB）。
          //   初めて見た時に、まだ写しのある段の形を先に組み分けしておく（同じ組み分け＝見た目は同じ）。?apx の palprime0 で前の通り
          // 12/12 F10（重さ d14・?f10lodlazy=1）：for…of で回すと、まだ作っていない近くの細かい形（lodSwapLazy の L[0]）をここで作らせていた
          //   （d14 で開戦の束の一回目に 520 個・60 秒で体 23MB）。作っていない段は飛ばす（要る時＝近づいた時に作られ、その時は写しがあるので読み戻さない）
          if (L && !L._palP && !window.__apx?.palprime0) { L._palP = 1; for (let i = 0; i < L.length; i++) { const q = i === 0 && F10_LODLAZY && L.peekHi ? L.peekHi() : L[i]; if (q && q.isBufferGeometry && q !== geo && !palNeedsRb(q)) palOf(q); } }
          if (!palOf(geo)) geo.userData.cpuUse = LAZY_NOW;
          // 16m より先の部品は頂点を升でまとめる。三方ヶ原と小谷は8cm、そのほかは5cm。
          //   遠さの段ごとに別の形にすると、同じ部品の束が段の数だけ増える（描く回数が増える）ので、16m より先は一つの粗さにそろえる
          if (!B.fullDetail && LOD.on && !B.low && !MEM_TIGHT && B.d2 >= 256) geo = coarseGeo(geo, this._coarse, this.world.def.highUnitGrid ?? 0.05);
          // 影を落とすのは 30m の内の部品だけ。影は画面の描き込みと別の束で、粗い形で描く（影の輪郭に細かい面は要らない）。
          //   画面の外の兵は影の束にだけ入れる。低は影を描かない
          const cs = c.castShadow && B.sh && !B.low && B.d2 < 900;
          // 槍を含む兵全体の球で残った後、見えない体の部品だけを束から外す。影は別に残す。
          let on = B.on;
          if (on && this.world.def.unitPartCull) {
            if (!geo.boundingSphere) geo.computeBoundingSphere();
            on = B.fr.intersectsSphere(B.partSphere.copy(geo.boundingSphere).applyMatrix4(c.matrixWorld));
          }
          if (!on && !cs) { c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c); if (c.children.length) this.batchWalk(c, skip, tag, B); continue; }
          const wet = c.material.userData?.waterLevel || 0;
          const put = (bm, g0, shadowOnly) => {
            if (F20UB && !window.__apx?.f20uboff) g0 = canonGeo(g0);   // 12/19 F20：一人描き（soloDraw）の印 e.src もそろえた形にする（混ざり扱いで入れ物から外れない）
            let geo = g0;
            const pi = palOf(geo);   // 全画質で、色だけ違う形は一つの束へ（色と濡れ具合は保つ）
            if (pi) geo = pi.geo;
            if (F20UB && !window.__apx?.f20uboff) geo = canonGeo(geo);   // 12/19 F20：中身の同じ別の形の物は同じ束へ（f20_canon.js・?f20ub=1）
            let mat = !shadowOnly && wet ? waterMaterial(pi ? MAT_P : MAT_I, wet) : null;
            // 倒れた兵：補光の材質の束へ（一人 6 回ずつ描いていた。三方ヶ原の雪で百回ほど）
            //   画質「低」の遠い形（9m より先）は補光を省き、生きた兵と同じ束へ（倒れた兵の分だけ束が倍になっていた）
            const fallen = !shadowOnly && fallenOf(c.material) && !(B.low && !(L && geo === L[0]));
            if (fallen) mat = fallenMaterial(mat || (pi ? MAT_P : MAT_I));
            const key0 = fallen ? fallenKey(geo, mat) : mat ? waterBatchKey(geo, mat) : geo;
            const neg = !shadowOnly && negM(c.matrixWorld), key = neg ? negKey(key0) : key0;
            let e = bm.get(key);
            if (!e || e.n >= e.cap) e = this.batchGrow(geo, e, bm, shadowOnly, mat, key, neg);
            putM(c.matrixWorld, e, e.n);
            if (pi) e.col[e.n * 3] = pi.row;
            e.n++;
            // 一人だけの形になった時（soloDraw）のために、色の表を通す前の形と、それに合う材質を覚える
            if (!shadowOnly) {
              const bm2 = !pi ? e.im.material : fallen ? fallenMaterial(wet ? waterMaterial(MAT_I, wet) : MAT_I) : wet ? waterMaterial(MAT_I, wet) : MAT_I;
              // 色の表で一つにまとめた束では、兵ごとに元の形が違う事がある（違えば二人分を写さない）
              if (e.n === 1) e.mixed = false; else if (e.src !== g0 || e.bmat !== bm2) e.mixed = true;
              e.src = g0; e.bmat = bm2;
            }
          };
          if (on) put(B.map, geo, false);
          // 影は部品ごとの形を使わず、部品の囲みに合わせた低い多面体（楕円の玉）一つの束で描く（影の輪郭だけ。描く回数を一回に）
          if (cs && B.pl) this.shadowReal(B, geo, c);
          else if (cs) {
            const bx = shadowBox(geo);
            const SB = B.d2 > 144 ? SHADOW_BLOB_LO : SHADOW_BLOB;
            let e = B.mapS.get(SB);
            if (!e || e.n >= e.cap) e = this.batchGrow(SB, e, B.mapS, true, null, SB);
            _shM.multiplyMatrices(c.matrixWorld, bx);
            _shM.toArray(e.arr, e.n * 16);
            e.n++;
          }
          c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c);
        }
      }
      // 低画質の遠い部品は、体以外の共有材質も形と材質の組で束ねる。
      // 独自の描画処理・骨・半透明の得物は元の描き方を保つ。
      //   高は近くも束ねる（形と材質はそのまま。影は楕円の玉の束で落とす）
      else if (B.on && (!B.low || B.d2 > 100 || B.kq || (this.world.def.lowArmyDetail && c.material?.userData.unitBatch) || K0102SAO && c.userData.lowBatch || c.material?.userData.lowNearBatch) && c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh
        && !c.geometry.userData.unitFlag && c.geometry !== EMBER_GEO
        && c.material?.isMaterial && (!c.material.transparent || c.material.userData.unitBatch)
        && (!c.geometry.groups.length || this.world.def.lowMaterialBatch) && !c.geometry.morphAttributes.position
        && (c.userData.lod || c.onBeforeRender === NO_OBR)) {
        const L = c.userData.lod, g0 = L && B.kq ? lodByCam(c, L, B) : L && !B.fullDetail && (B.poolFar || LOD.on && (B.low || B.d2 >= LOD.near * LOD.near)) ? L[1] : L ? L[0] : c.geometry;
        g0.userData.cpuUse = LAZY_NOW;
        // 体の部品と同じく（高だけ）：16m より先は 8cm の升の粗い形、8〜16m は中くらいの形（無ければ 3cm の升）。8m の内は細かい形のまま
        const geo = B.fullDetail || !LOD.on || B.low || B.d2 < 64 || MEM_TIGHT ? g0 : B.d2 >= 256 ? coarseGeo(g0, this._coarse, 0.08) : g0 !== (L ? L[0] : c.geometry) ? g0 : L && (L[2] ?? LOD.near) <= LOD.near ? L[1] : coarseGeo(g0, this._coarse, 0.03);
        let keys = B.materialKeys.get(c.material);
        if (!keys) { keys = new WeakMap(); B.materialKeys.set(c.material, keys); }
        let key = keys.get(geo);
        if (!key) { key = {}; keys.set(geo, key); }
        const neg = negM(c.matrixWorld); if (neg) key = negKey(key);
        let e = B.mapM.get(key);
        if (!e || e.n >= e.cap) e = this.batchGrow(geo, e, B.mapM, false, c.material, key, neg);
        putM(c.matrixWorld, e, e.n); e.n++;
        if (e.n === 1) e.mixed = false; else if (e.src !== geo) e.mixed = true;
        e.src = geo; e.bmat = c.material;
        // 高：影を落とす部品は、影だけの楕円の玉の束にも入れる
        if (!B.low && B.sh && c.castShadow && B.d2 < 900 && B.pl) this.shadowReal(B, geo, c);
        else if (!B.low && B.sh && c.castShadow && B.d2 < 900) {
          const SB = B.d2 > 144 ? SHADOW_BLOB_LO : SHADOW_BLOB;
          let s = B.mapS.get(SB);
          if (!s || s.n >= s.cap) s = this.batchGrow(SB, s, B.mapS, true, null, SB);
          _shM.multiplyMatrices(c.matrixWorld, shadowBox(geo)); _shM.toArray(s.arr, s.n * 16); s.n++;
        }
        c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c);
      }
      // 指物も旗の材質ごとに束ね、投影影は共通の形の束へ入れる（薄れた旗は元のまま）。
      // 足もとの丸い影も、同じ材質なので一つの束へ
      else if (c.isMesh && c.material?.isMaterial && B.on && !c.isInstancedMesh && (c.geometry.userData.unitFlag && !c.material.transparent)) {
        // 同じ家の旗でも両軍に分かれる戦があるため、形と材質で束ねる。
        // 11/28 K564（クラウド k365-cloud-03）：4m より先の指物は家に関わらず一つの材質の束（旗の絵の重ね絵・units_flags.js flagArrLayer）。
        //   重ね絵は元の半分（128×256）。4m 先の指物は画面で 120×240 画素ほどなので、元の絵でも同じ細かさの段を読む
        const fl = B.d2 > 16 ? flagArrLayer(c.material, B.tag) : -1;
        if (fl >= 0) {
          const am = flagArrayMaterial(c.material);
          let keys = B.materialKeys.get(am);
          if (!keys) { keys = new WeakMap(); B.materialKeys.set(am, keys); }
          let key = keys.get(c.geometry);
          if (!key) { key = {}; keys.set(c.geometry, key); }
          const neg = negM(c.matrixWorld); if (neg) key = negKey(key);
          let e = B.mapF.get(key);
          if (!e || e.n >= e.cap || !e.flA) { const old = e; e = this.batchGrow(c.geometry, e, B.mapF, false, am, key, neg); flagArrGeo(e, old, c.geometry); }
          putM(c.matrixWorld, e, e.n); e.flA.array[e.n] = fl; e.flA.needsUpdate = true; e.n++;
          if (c.castShadow && B.sh && B.d2 < 900) this.shadowReal(B, c.geometry, c);
          c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c);
          if (c.children.length && this.batchWalk(c, skip, tag, B)) retained = true;
          continue;
        }
        let keys = B.materialKeys.get(c.material);
        if (!keys) { keys = new WeakMap(); B.materialKeys.set(c.material, keys); }
        let key = keys.get(c.geometry);
        if (!key) { key = {}; keys.set(c.geometry, key); }
        const neg = negM(c.matrixWorld); if (neg) key = negKey(key);
        let e = B.mapF.get(key);
        if (!e || e.n >= e.cap) e = this.batchGrow(c.geometry, e, B.mapF, false, c.material, key, neg);
        putM(c.matrixWorld, e, e.n); e.n++;
        if (c.castShadow && B.sh && B.d2 < 900) this.shadowReal(B, c.geometry, c);
        c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c);
      }
      // 鉄砲の火縄の火（一つずつ描く小さな玉）は 20m より先では一画素にも満たないので描かない
      else if (c.geometry === EMBER_GEO && B.d2 > 400) { c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c); }
      // 騎馬の手綱（一画素の線を一本ずつ描く）も 20m より先では描かない（本当の太さは十分の一画素ほど。線だけ太く浮いていた）
      else if (c.isLineSegments && B.d2 > 400) { c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c); }
      // 前の束から外れた部品は、この後 layers が戻るので親を隠さない。
      if ((c.isMesh || c.isSprite || c.isPoints || c.isLine || c.isLight) && ((c.layers.mask & B.cameraMask) || (c.userData.bT !== undefined && c.userData.bT !== tag && (B.cameraMask & 1)))) retained = true;
      if (c.children.length && this.batchWalk(c, skip, tag, B)) retained = true;
    }
    return retained;
  }
  // 骨の入った人の手の槍を束へ（humanSpearBatch の戦だけ）。槍から場面まで全部見えている時だけ（隠した持ち主・槍は描かない）
  batchHumanSpear(u, B, tag, W1, cx, cy, cz, kept = false) {
    const w = u.wpn;
    if (!w || !w.isMesh || w.userData.kind !== 'spear' || w.material !== MAT || w.userData.bT === tag || w.onBeforeRender !== NO_OBR) return;
    let inRoot = false;
    for (let o = w; o && o !== this.scene; o = o.parent) { if (!o.visible) return; if (o === u.human.root) inRoot = true; }
    // 体の外（軽い形の兵の下）へ移した槍は、そちらの辿りが束ねる。11/27 K564（クラウド Sanae）：近くの武将・名のある者（kept）はその辿りを通らず、手取川の乱戦で槍の三つの節が一本ずつ九回描かれていた＝ここで束へ
    if (!w.parent || !inRoot && !(kept && !window.__apx?.nokeptspear)) return;
    const e = w.matrixWorld.elements, dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz;
    B.d2 = dx * dx + dy * dy + dz * dz;
    B.sph.center.set(e[12], e[13], e[14]); B.sph.radius = (w.userData.spec?.L || 6) + 1;
    B.on = B.fr.intersectsSphere(B.sph);
    B.hide = false; B.fullDetail = true; B.pl = true; B.poolFar = false;
    B.sh = u.qualityTier !== 2 && !!u.shOn && u.alive && !u.dying && !u.gone;
    W1.children[0] = w; this.batchWalk(W1, null, tag, B);
    B.sh = false; B.pl = false; B.fullDetail = false;
  }
  // K809b：地に落ちた得物・矢で上の辿り（batchWalk）が束へ入れなかった部品（薄れかけの半透明・画質「低」の 10m の内・刃を曇らせた材質）を、
  //   形と材質の組の束へ。形は一つずつ描いた時と同じ選び方（lodSwap の描く前の手：近ければ細かい形）。材質は元のまま（薄れの段ごとに共有）。影は元の形の影の束
  batchLitter(o, tag, B) {
    const L0 = B.litW || (B.litW = []); L0.length = 0; L0.push(o);
    const cam = B.cam, ce = cam && cam.matrixWorld.elements;
    for (let k = 0; k < L0.length; k++) {
      const c = L0[k];
      if (!c.visible) continue;
      for (const ch of c.children) L0.push(ch);
      // 12/19 クラウド F11（?f11state=1・既定は切）：前のコマにこの束で隠した物（layers 0・bT＝前のコマの印）を「ほかの理由で隠された物」と取り違えて飛ばし、
      //   地面の槍・落ちた物が一コマおきに束と一つずつの描きを行き来していた（e09 松川で一コマおきに細い竿が出たり消えたりした元）。前のコマの印の物は束に入れ続ける
      if (!c.isMesh || c.isSkinnedMesh || c.isInstancedMesh || c.userData.bT === tag || (!(c.layers.mask & B.cameraMask) && !(F11ST.on && c.userData.bT === tag - 1))) continue;
      const m = c.material, g1 = c.geometry, L = c.userData.lod;
      if (!m?.isMaterial || g1.groups.length || g1.morphAttributes.position || !(L || c.onBeforeRender === NO_OBR) || g1.userData.unitFlag || g1.userData.pal) continue;
      let geo = g1;
      if (L && ce) {
        const e = c.matrixWorld.elements, dx = e[12] - ce[12], dy = e[13] - ce[13], dz = e[14] - ce[14], near = L[2];
        const nr = near != null && near <= 16 ? Math.min(near, LOD.near) : (near ?? LOD.near);
        geo = !LOD.on || (dx * dx + dy * dy + dz * dz < nr * nr && !(LOD.low && m.transparent)) ? L[0] : L[1];
        if (!geo || geo.userData.pal) continue;
      }
      let keys = B.materialKeys.get(m);
      if (!keys) { keys = new WeakMap(); B.materialKeys.set(m, keys); }
      let key = keys.get(geo);
      if (!key) { key = {}; keys.set(geo, key); }
      const neg = negM(c.matrixWorld); if (neg) key = negKey(key);
      let e = B.mapM.get(key);
      if (!e || e.n >= e.cap) e = this.batchGrow(geo, e, B.mapM, false, m, key, neg);
      putM(c.matrixWorld, e, e.n); e.n++;
      if (e.n === 1) e.mixed = false; else if (e.src !== geo) e.mixed = true;
      e.src = geo; e.bmat = m;
      if (c.castShadow && !B.low) this.shadowReal(B, geo, c);
      c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c);
    }
    L0.length = 0;
  }
  // 本人の部品の影：形ごとの影だけの束（画面の描き込みでは 0 人）へ、元の形のまま入れる
  shadowReal(B, geo, c) {
    let e = B.mapS.get(geo);
    if (!e || e.n >= e.cap) e = this.batchGrow(geo, e, B.mapS, true, null, geo);
    c.matrixWorld.toArray(e.arr, e.n * 16);
    e.n++;
  }
  batchGrow(geo, e, bm, cast, mat = null, key = null, neg = false) {
    SOLO_STAT.batchesMade++;
    const cap = e ? e.cap * 2 : 16;
    const isP = !!geo.userData.pal;
    const im = new THREE.InstancedMesh(geo, bm === this.batch?.mapS ? SHADOW_ONLY_MAT : mat || (isP ? MAT_P : MAT_I), cap);
    if (isP) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    im.matrixAutoUpdate = false; im.frustumCulled = false; im.name = 'unitBatch'; im.castShadow = !!cast; im.userData.unitShadowBatch = !!cast;
    if (neg) { im.matrix.makeScale(-1, 1, 1); im.matrixWorld.copy(im.matrix); }
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (bm === this.batch?.mapS) {
      // 影だけの束：影の描き込みの前に数を戻し、画面の描き込みでは 0 人にする（0 人は描く回数にも入らない）
      im.onBeforeShadow = () => { im.count = im.userData.sn || 0; };
      im.onBeforeRender = () => { im.count = 0; };
    }
    const ne = { im, cap, n: e ? e.n : 0, arr: im.instanceMatrix.array, col: isP ? im.instanceColor.array : null, neg: !!neg };
    if (e) { ne.arr.set(e.arr.subarray(0, e.n * 16)); if (isP) ne.col.set(e.col.subarray(0, e.n * 3)); this.scene.remove(e.im); e.im.dispose(); SOLO_STAT.batchesDisposed++; }
    this.scene.add(im); bm.set(key || (isP ? geo : (mat || geo)), ne);
    return ne;
  }

  // 退場した兵（遠景へ戻した・片付けた骸・運び出した）を兵の表から外す（10/31 実機の iPhone で設楽原・三木が落ちる元）。
  //   外さないと、起こしては戻すたびに表が伸び、毎コマの輪とやり直しの写しが死んだ兵まで抱えて記憶が増え続けた。
  //   名のある者・使番（また出る）・本人は残す。隊の表（g.units）は討死の数え に使うので触らない。
  //   骨の人（u.human）を借りている間は残す（人の貸し借りは兵の表を見て返すので、外すと人が返らない）。
  //   起こした兵だけの隊（recyclable）は、全員が退場したら隊の表からも外す。やり直しは写しの配列から元へ戻る。
  pruneGone() {
    const U = this.units;
    let j = 0;
    // 12/12 クラウド 山崎の持ち主（重さ・引っかかり）：六秒ごとに溜まった去った兵を一コマで全部手放すと、その一コマが長くなった
    //   （山崎 33秒・CPU 四倍遅くの描かず 600コマ：長いコマ 18 の中身の一番が shedModel 7.3ms/コマ）。一度に手放すのは SHED_CAP 人までにし、
    //   残りは兵の表に残したまま（去った兵は動かず描かれない）0.25 秒後に続ける。?apx の shedall で前の通り
    let cap = (typeof window !== 'undefined' && window.__apx?.shedall) ? Infinity : SHED_CAP;
    for (let i = 0; i < U.length; i++) {
      const u = U[i];
      if (cap > 0 && u.gone && !u.alive && !u.name && !u.isPlayer && !u.isSub && !u.isCourier && !u.civ && !u.group?.isRunner && !u.mesh?.parent && !u.human && !u._humanBuild) {
        cap--;
        if (u.target) u.target = null;
        shedModel(u);
        continue;
      }
      U[j++] = u;
    }
    if (j < U.length) U.length = j;
    // 12/1 クラウドわ（K564 設楽原 実機 734秒の落ち）：休ませて兵の並びから外した兵（this.parked・設楽原の farpark・木津川口の沖の船団）が
    //   休む間に去る・倒れると、組が起きるまで parked に残り、形の木（一人 約百の Object3D）が手放されなかった。描かず携帯で 60→240秒に
    //   parked の去った兵 17→139・持ったままの形の木 122。並びと同じ決まりで外して形を手放す（休みの数 _shedN は起きる時と同じく一つ戻す）
    const P = this.parked;
    if (P?.length) {
      j = 0;
      for (let i = 0; i < P.length; i++) {
        const u = P[i];
        if (cap > 0 && u.gone && !u.alive && !u.name && !u.isPlayer && !u.isSub && !u.isCourier && !u.civ && !u.group?.isRunner && !u.mesh?.parent && !u.human && !u._humanBuild) {
          cap--;
          if ((u._shFp || u._kzPark) && this._shedN) this._shedN[u.team] = Math.max(0, (this._shedN[u.team] || 0) - 1);
          if (u.target) u.target = null;
          shedModel(u);
          continue;
        }
        P[j++] = u;
      }
      if (j < P.length) P.length = j;
    }
    if (cap <= 0) this._pruneAt = this.time + 0.25;
    const G = this.groups;
    j = 0;
    for (let i = 0; i < G.length; i++) {
      const g = G[i];
      // 12/25 重さ⑬：形を手放した兵を、鼓舞の役の覚え（g._rallyLeader）がつかんだままにしない。去った兵は鼓舞できないので null でも働きは同じ
      //   （undefined にはしない＝次の兵を選び直さない）。組の頭 g.leader・_head は勝ち負けと崩れに使うので触らない。?pb13rally=0 で前
      if (PB13_RALLY && g._rallyLeader?._shed) g._rallyLeader = null;
      if (g.recyclable && !g.isPlayerSquad && g.units.length && g.units.every((u) => u.gone && !u.alive && !u.name)) continue;
      G[j++] = g;
    }
    if (j < G.length) G.length = j;
  }

  // K153：筋書きが外す画面の中の兵を、退く者の隊へ移して走らせる（外すのは画面の外へ出てから・最長二十五秒）
  k153Leave(u) {
    try {
      let L = this._k153Leavers;
      if (!L || !this.groups.includes(L)) L = this._k153Leavers = this.addGroup({ team: 1, name: '退く者', order: 'flee', routed: true, morale: 0, noRout: false, anchor: { x: u.pos.x, z: u.pos.z } });
      // K1341（12/26 kaito2 毎時二・kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：味方の名の無い兵も、映っている間はその場で消さない。
      //   全戦の描かずの数え（k1341_mabiki.mjs）で、映る所でその場で外れた兵の七割が味方（諏訪原の行軍の列が 22〜25m で 15 人・稲葉山の備の縮め・使番・本能寺の能の役者）。
      //   敵と同じく「下がる者」の隊へ移し、本人から離れる向きへ下がらせて画面の外で外す。両軍の札は減らさない（無傷の戻しと同じく _shedN に数える）。?k1341a=0 で前
      let ally = false;
      if (L.team !== u.team) {
        if (!K1341A || u.name || u.type === 'busho' || u.isSub || u.mounted && u.group?.isPlayerSquad) return false;
        L = this._k1341LeaversA;
        if (!L || !this.groups.includes(L)) L = this._k1341LeaversA = this.addGroup({ team: u.team, name: '下がる者', order: 'flee', routed: true, morale: 0, noRout: false, anchor: { x: u.pos.x, z: u.pos.z } });
        if (L.team !== u.team) return false;
        ally = true;
      }
      const g = u.group;
      if (ally) {
        const P = this.playerUnit; let dx = P ? u.pos.x - P.pos.x : 0, dz = P ? u.pos.z - P.pos.z : 1; const d = Math.hypot(dx, dz) || 1;
        u.moraleFleeDir = { x: dx / d, z: dz / d }; u.squadRallyTo = null;
        if (u.hp > 0 && !u.fleeing && !u.woundOut && !u.rearWound && g && g !== L) {   // 無傷の戻しと同じ数え（despawn の下の段は、退く間は fleeing なので通らない）
          for (const o of g.units) if (o !== u && o.slot > u.slot) o.slot--;
          if (g._slotTypes) g._slotTypes.splice(u.slot, 1);
          u.slot = -1; g._mix = null; u._shrunk = true;
          (this._shedN ||= {})[u.team] = ((this._shedN ||= {})[u.team] || 0) + 1;
          g.initial = Math.max(0, g.initial - 1);
        }
      }
      if (g && g !== L) { const i = g.units.indexOf(u); if (i >= 0) g.units.splice(i, 1); g._cntF = -1; if (g.leader === u) g.leader = null; }
      u.group = L; L.units.push(u); L._cntF = -1;
      u._k153Leave = this.time || 1e-6; u.fleeing = true;   // K1884：戦の始まり（時刻 0）は印が「無い」と読まれ、隊を回して外す輪が終わらず固まった（k17 終幕）
       u.fleeT = this.time; u.noTarget = true; u.invuln = true;
      u.target = null; u.atk = null; u.swing = null; u.bind = null;
      for (const o of this.units) { if (o === u || !o.alive) continue; if (o.target === u) { o.target = null; o.aiT = 0; } if (o.atk?.target === u) o.atk = null; if (o.swing?.target === u && !o.swing.done) o.swing = null; }
      (this._k153LeaveN ||= { n: 0 }).n++;
      return true;
    } catch (e) { return false; }
  }

  despawn(u) {
    if (u.gone) return;
    // 12/05 クラウド F01（K153・kaito「近づくと消える兵」）：戦ごとの筋書きが、画面の中・カメラの 45m 内の生きた兵を外すと、目の前で一度に消えた
    //   （織田・豊臣 47 戦の描く通しで 44 人：長久手の榊原の手 5 人が 5〜9m・忍の夜討ち・山中の松田の手・信貴山の曲輪の家来など）。
    //   その兵は元の隊から抜いて「退く者」の隊に移し、狙われない形で本人から離れる向きへ走らせ、画面の外（カメラの 45m 先）へ出た所で外す（leaveField）。
    //   筋書きの数え（隊の兵）からはその場で抜けるので、段の進みは今まで通り。保存からの戻し（_despawnNow）と画面の外の兵は今まで通りすぐ外す。?k153leave=0 で前
    // 1/03 自動係③：本人の周り 15m の兵は、振り向けば居る所＝画面の外でも「映っている」と同じに扱う（下の三つの判じの !offscreen を seen に替えた）。?k0103near=0 で前
    const P = K0103_NEAR && this.playerUnit, near = !!(P && u.pos && P.pos && hyp(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 15);
    const seen = near || (!u.offscreen && (u.camD ?? 999) < k1341LeaveD(this));
    if (K153_LEAVE && !this._despawnNow && u.alive && !u.isPlayer && !u.isStruct && !u.civ && u.mesh && seen && !u._k153Leave && u.type !== 'dummy' && !u.bakeRig) {
      if (this.k153Leave(u)) return;
    }
    // 1/02 クラウドし（全64戦の描かずの数え root1227_all 旗なし 種7：伏見 73 秒に家康の旗本 8 人〔civ・名のある将〕が 41〜45m で映ったまま一度に消えた）：
    //   上の退く者の隊へ移せない者（civ・味方の名のある将・本人の馬上の組）は、その場で消さず印だけ付けて今の動きのまま歩かせ、画面の外へ出た所で leaveField が外す。?k0102civ=0 で前
    if (K0102_CIV && !this._despawnNow && u._k153Leave == null && u.alive && !u.isPlayer && !u.isStruct && u.mesh && seen && u.type !== 'dummy' && !u.bakeRig) { u._k153Leave = this.time || 1e-6; return; }
    if (K1225_LD && !this._despawnNow && u._k153Leave != null && u.alive && u.mesh && seen) return;   // K1225LD：映っている退く者はその場で消さない
    if (u._k153Leave && u.group && u.group === this._k153Leavers) { const L = u.group.units, i = L.indexOf(u); if (i >= 0) L.splice(i, 1); }
    if (u.loopP) this.freeSama(u);
    u.target = null; u.atk = null; u.swing = null; u.bind = null;
    // 退いて地図の外・遠景の手前へ消えた者は「討たれた」のではない（討ち取りは army_combat.js の kill だけが決める）
    //   名のある武将（busho・名あり）が退いて消える時は、討たれた扱いにせず「落ち延びた」の知らせだけ出す
    const fled = u.alive && u.fleeing && u.name && u.type === 'busho';
    // 無傷の遠景への置き換えは死傷に含めず、陣形の人数と持ち場も一緒に詰める。
    if (u.alive && u.hp > 0 && !u.fleeing && !u.woundOut && !u.rearWound && u.group) {
      const g = u.group; for (const o of g.units) if (o !== u && o.slot > u.slot) o.slot--;
      if (g._slotTypes) g._slotTypes.splice(u.slot, 1);
      u.slot = -1; g._mix = null; u._shrunk = true;
      // 11/21 クラウド k365-03（森部の右上の敵の札が 5,020→1,220）：無傷で退かせた数を軍ごとに覚え、札（hud_army.countedForce）が討死に数えないようにする
      if (!u.isStruct && !u.civ) (this._shedN ||= {})[u.team] = ((this._shedN ||= {})[u.team] || 0) + 1;   // 無傷で遠景へ戻した印（討たれていない。unit_shed.js が隊の表からも外す）
      g.initial = Math.max(0, g.initial - 1);
    }
    u.alive = false;
    u.gone = true;
    // 11/18 夜50-10（野田福島の act bot：夜の段で去った足軽・鉄砲を味方の侍が3秒以上狙い続けた★★★30回。考えの外す手は三か所にあるが、
    //   持ち場で構える（hold）・考えを間引かれた兵は回らないまま残った）：外した者を狙っていた兵の狙いを、外すその場で一度に解く
    for (const o of this.units) {
      if (o === u || !o.alive) continue;
      if (o.target === u) { o.target = null; o.aiT = 0; }
      if (o.atk?.target === u) o.atk = null;
      if (o.swing?.target === u && !o.swing.done) o.swing = null;
    }
    // 11/18 小田原の持ち主：隊の人数の覚え（get count）は units.length が変わらないと同じコマの数を返す。
    //   段の替わり目など Army.update が回らない間に遠くの兵を外すと、外した兵を数え続けて「北条の本丸 40/18」と出た。外したら覚えを捨てる
    if (u.group) u.group._cntF = -1;
    for (const a of this.arrows) if (a.host === u) a.life = 0;
    this.scene.remove(u.mesh);
    if (fled && this.hooks.onFlee) this.hooks.onFlee(u);
    // 逃げた者が捨てた槍・陣笠は、潰走の跡として地面に残す（残すのは 160 個まで。あふれたら本人から一番遠い物から片付ける）
    this.keepLitter(u.dropped); this.keepLitter(u.hatOff);
  }
}

// Army の手法は役目ごとのファイルに分けてある。class の手法と同じ形（書き換えられる・数え上げない）で足す
for (const part of [ArmyCombat, ArmyFx, ArmyRanged, ArmyGroups, ArmyThink, ArmyDuel, ArmyMove, ArmyAnim, ArmyGround]) for (const k of Object.keys(part)) Object.defineProperty(Army.prototype, k, { value: part[k], writable: true, configurable: true, enumerable: false });


// 技の長さ（秒）と、穂先・刃が届く時（割合）
// 長柄の叩きは、振り上げ（構えの溜め）の後、柄が撓んで 0.2 秒で落ちる（三間柄の重さ）
const SWING = { thrust: [0.22, 0.5], charge: [0.2, 0], slam: [0.3, 0.67], sweep: [0.34, 0.55], kesa: [0.26, 0.55], gyaku: [0.26, 0.55], yoko: [0.26, 0.5], tsuki: [0.22, 0.5], butt: [0.24, 0.55] };
// 刀の構え [x, y, z, 上下, 左右, 刃の向き]（手の置き所。体の外の座標）
const SW_POSE = {
  sage: [0.28, 1.0, 0.25, 0.5, 0, 0], chudan: [0.12, 1.12, 0.32, -0.45, -0.08, 0],
  // 袈裟：振りかぶりは小さく（柄頭を右の肩の前・刀は頭の後ろへ倒さない）、右の肩口から左の腰へ斬り抜ける（甲冑の肩上と首の隙間を通る）
  kesa0: [0.26, 1.5, 0.1, -1.75, 0.32, -0.3], kesa1: [-0.16, 0.92, 0.44, 0.78, -0.6, -0.5],
  gyaku0: [-0.12, 0.92, 0.2, 0.7, -0.7, 2.6], gyaku1: [0.3, 1.58, 0.38, -1.4, 0.55, 2.6],
  yoko0: [0.38, 1.3, 0.0, -0.15, 1.5, -1.57], yoko1: [-0.25, 1.25, 0.35, -0.1, -1.2, -1.57],
  // 突き：手元を右腰へ引き、喉（面頬と胴の隙間）の高さへ真っ直ぐ突き出す
  tsuki0: [0.18, 1.12, 0.0, -0.06, 0, 1.57], tsuki1: [0.06, 1.3, 0.72, -0.04, -0.04, 1.57],
  // 馬上の斬り：右の肩の上へ振りかぶり、馬の右の脇の低い所（徒歩の相手の肩・首）へ斬り下ろす
  uma0: [0.32, 1.68, -0.02, -2.3, 0.45, -0.25], uma1: [0.5, 0.92, 0.42, 0.85, 0.35, -0.55],
  // 受け：柄を右のこめかみの前へ上げ、切先を左下へ垂らして刀身を斜めに（鎬で相手の刃を左下へ受け流す）
  uke: [0.2, 1.55, 0.3, 0.75, -0.9, 0], cheer: [0.3, 1.9, 0.1, -1.6, 0, 0],
};
// 八相・上段（中段と袈裟の振りかぶりの間の形から作る）
const SW_HASSO = [0.26, 1.42, 0.12, -1.55, 0.2, -0.15], SW_JODAN = [0.14, 1.66, 0.16, -1.9, 0.05, 0];
// 鉄砲の構え [x, y, z, 上下]（10/31：火蓋を切る時から頬付けの高さで、筒は水平に前。腰だめにしない）
const GUN_POSE = {
  carry: [0.3, 1.08, 0.18, -0.8], ready: [0.2, 1.2, 0.26, -0.22], kiri: [0.1, 1.42, 0.26, -0.04], aim: [0.07, 1.52, 0.24, 0], fire: [0.07, 1.52, 0.24, 0],
  lower: [0.24, 0.74, 0.34, -1.45], powder: [0.24, 0.74, 0.34, -1.45], ball: [0.24, 0.74, 0.34, -1.45], ram: [0.24, 0.74, 0.34, -1.45], prime: [0.18, 1.02, 0.3, -0.12], match: [0.18, 1.02, 0.3, -0.12],
};
// 膝をついて狙う時の手の足し [前へ, 下へ]（手本 ref3：頬を台木に付けて筒は目の高さ）。体の膝つき（idl.drop）の上に足す。
// 11/12 kaito 天王寺 12「鉄砲を撃つ構えが変」：前は胸を 0.6 屈めて手を 0.38 下げ、筒が胸の高さで頭が筒の上に浮いていた→胸を起こし（humans_motion.js）、手の下げを小さく
const GUN_KNEEL_AIM = [0.1, 0.14];
// 込め直しの手順と、それぞれにかかる割合（合わせて 1）
const RELOAD = [['lower', 0.06], ['powder', 0.16], ['ball', 0.1], ['ram', 0.34], ['prime', 0.22], ['match', 0.12]];
// 弓の構え [x, y, z, 上下, 左右]（弓を持つ左手）
const BOW_POSE = { rest: [-0.28, 1.0, 0.18, 0.12, 0], nock: [-0.05, 1.08, 0.36, 0.05, -0.2], raise: [0.02, 1.76, 0.3, 0, -0.25], kai: [-0.02, 1.5, 0.62, 0, -0.3] };
const lerpPose = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
// 槍の突きの出（0..1）：溜めから加速して一気に突き出し（出の半ば、当たる時に伸び切る。一コマで跳ばない）、穂先を一瞬とどめ、
// 中くらいの速さ（0.26 秒ほど）で手元へ繰り込んで構え直す。humans.js の体の踏み込みも同じ拍子で
export function thrustOut(p, dur = 0.22, retract = 0.26) {
  if (p < 0.5) { const x = p / 0.5; return x * x * (3 - 2 * x); }
  if (p < 0.66) return 1;
  const r = clamp01((p - 0.66) * dur / retract);
  return 1 - r * r * (3 - 2 * r);
}
const _nk = new THREE.Vector3();
// 血の見せ方（設定）：2 あり・1 控えめ・0 なし
export function bloodLv() { const b = S.blood; return b === 'off' ? 0 : b === 'low' ? 1 : 2; }
// 粒の色
// 血は色の値（直線の明るさ）で暗い赤。画面では (128,24,20) ほど＝写真の血の色（前の 0.36 は画面で桃色の (161,52,45) に見えた。11/5）
// 11/7 共通：血は黒みのある赤（真っ赤な絵の具の塊に見えた）
// youken B2（12/04 クラウドせ）：0.11 は日向の草の上で黒い粒に見え「血が出ない」と言われた。濡れた赤黒へ少し上げる（0.36 の桃色には戻さない）。?b2blood=0 で前
const B2C = typeof location === 'undefined' || !/[?&]b2blood=0(&|$)/.test(location.search);
const PCOL = { blood: B2C ? [0.17, 0.011, 0.008] : [0.11, 0.008, 0.007], dust: [0.42, 0.37, 0.29], cloth: [0.36, 0.34, 0.3], wood: [0.45, 0.36, 0.24] };
// 染みの形：縁の不揃いな円を三通り
// 地面の染み：寝かせた板に、にじんだ染みの絵（白地の濃淡とアルファ。色は材質の色で付ける）
const STAIN_PLANE = new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2);
// 束11（12/18 PC の声「血が変」・手本 Ghost of Tsushima の地の血）：前の絵はぼかした丸の重なりで、地面に赤い霧を吹いたように見えた。
//   血は表面の張りで縁がはっきりし、厚い真ん中ほど暗く、縁は薄く赤い。飛んだ滴は外へ向いた細い涙の形。絵を作るのは読み込みの一度だけ（毎コマの重さは同じ）。?t11=0 で前
const T11S = typeof location === 'undefined' || !/[?&]t11=0(&|$)/.test(location.search);
function t11Stain(g, r, S) {
  const C = S / 2;
  // 溜まり：不揃いな縁の塊（中心のまわりに寄り添う丸を縁のくっきりした塗りで重ねる）
  g.fillStyle = '#fff';
  const lobe = (x, y, rad) => { g.beginPath(); g.ellipse(x, y, rad, rad * (0.75 + r() * 0.4), r() * 3.14, 0, Math.PI * 2); g.fill(); };
  lobe(C, C, S * 0.2);
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = S * (0.06 + r() * 0.13); lobe(C + Math.cos(a) * d, C + Math.sin(a) * d, S * (0.05 + r() * 0.09)); }
  // 縁から流れ出た細い筋（地の窪みへ）
  for (let i = 0; i < 3; i++) { const a = r() * 6.28, d0 = S * 0.16, d1 = d0 + S * (0.06 + r() * 0.1); g.lineCap = 'round'; g.lineWidth = 2 + r() * 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(C + Math.cos(a) * d0, C + Math.sin(a) * d0); g.quadraticCurveTo(C + Math.cos(a + 0.2) * (d0 + d1) / 2, C + Math.sin(a + 0.2) * (d0 + d1) / 2, C + Math.cos(a) * d1, C + Math.sin(a) * d1); g.stroke(); }
  // 飛んだ滴：一方へ寄った扇に、外へ尾を引く涙の形。遠いほど小さい
  const fan = r() * 6.28;
  for (let i = 0; i < 22; i++) {
    const a = fan + (r() - 0.5) * 1.6, d = S * (0.26 + r() * 0.2), rad = 0.8 + r() * 2.2 * (1 - (d / S - 0.26) * 1.6);
    const x = C + Math.cos(a) * d, y = C + Math.sin(a) * d;
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rad * (1.6 + r() * 1.6), rad, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = S * (0.22 + r() * 0.24); g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 0.6 + r() * 1.1, 0, Math.PI * 2); g.fill(); }
  // 厚い真ん中ほど暗く（色は材質で付くので明るさで）、縁は少し明るく薄い。縁の一二点だけ柔らかく
  const img = g.getImageData(0, 0, S, S), D = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4; if (!D[i + 3]) continue;
    const d = Math.hypot(x - C, y - C) / (S * 0.24), th = Math.max(0, 1 - d);
    const n = (0.62 + 0.38 * (1 - th)) * (0.9 + r() * 0.1);
    D[i] = D[i + 1] = D[i + 2] = 255 * n; D[i + 3] = D[i + 3] * (0.78 + 0.22 * th) * (0.94 + r() * 0.06);
  }
  g.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.filter = 'blur(0.6px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-over';
}
const STAIN_TEX = [0, 1, 2].map((s) => {
  const r = rng(71 + s * 13), S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (T11S) { t11Stain(g, r, S); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // 大きな溜まり一つと、まわりに寄り添う小さな溜まり（縁が不規則に）
  const blob = (x, y, rad, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.85})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };
  blob(S / 2, S / 2, S * 0.28, 0.95);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = S * (0.1 + r() * 0.2); blob(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, S * (0.06 + r() * 0.12), 0.6 + r() * 0.35); }
  // 飛び散った小さな点
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = S * (0.3 + r() * 0.16); blob(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 1.5 + r() * 3, 0.7); }
  // 土に吸われたむら（明暗の雑音）
  const img = g.getImageData(0, 0, S, S), D = img.data;
  for (let i = 0; i < D.length; i += 4) { const n = 0.75 + r() * 0.25; D[i] = D[i + 1] = D[i + 2] = 255 * n; D[i + 3] *= 0.8 + r() * 0.2; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
});
// 粒の丸い絵（血しぶき・土・火花。縁をぼかす）
let _dot = null;
function roundDot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  _dot = new THREE.CanvasTexture(c);
  return _dot;
}
// 誤差関数（弾の当たる見込み）
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }
// 線分 a→b が柵の線 s と交わる所（a→b の割合 0..1）。交わらなければ -1
const NO_SEGS = [];
const SEG_SET = new Set(), SEG_OUT = [];
// 戦を出た時に作業用の表を空にする（前の戦の柵と場面をつかみ続けた。11/8 docs/crash_1108.md）
export function segScratchClear() { SEG_SET.clear(); SEG_OUT.length = 0; SEG_N = 0; }
// 11/21 クラウド 鳶ヶ巣の持ち主（K564）：重なりの見分けを Set から呼ぶ度の印（s._segQ）に替えた（同じ答え・同じ並び。描かずの CPU の写しで segsIn が上位八番目）
let SEG_Q = 0;
// 12/01 K738 stall_kick 係 Mac（設楽原 alloc_prof で segsIn 30コマ 859KB）：length=0 で中の置き場を捨てて push で作り直していた。
//   入れ物は捨てずに頭から上書きし、数は SEG_N に置く（読む側は segLen で数を取る。同じ順・同じ答え。残りの古い物は segScratchClear で空く）
let SEG_N = 0;
function segsIn(grid, cx0, cx1, cz0, cz1) {
  let n = 0; const q = ++SEG_Q;
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
    const a = grid.get(cx * 4096 + cz); if (!a) continue;
    for (let i = 0; i < a.length; i++) { const s = a[i]; if (s._segQ !== q) { s._segQ = q; SEG_OUT[n++] = s; } }
  }
  SEG_N = n;
  return SEG_OUT;
}
// 12/12 クラウドわ（重さ・全64戦・鳥取 83秒の wallBetween 18ms）：区画が 16 を越える長い線は this.structs（塀・柵・長屋の全部）を見ていた。
//   線の通る区画だけを x の列ごとに辿る（列の中の線の z の幅＋0.05m の余り）。線と交わる柵は交わる点の区画に必ず載るので答えは同じ。?k1212wb=0 で前
const SEG_ALONG = !(typeof location !== 'undefined' && /[?&]k1212wb=0/.test(location.search || ''));
function segsAlong(grid, ax, az, bx, bz, cx0, cx1) {
  let n = 0; const q = ++SEG_Q;
  const dx = bx - ax, dz = bz - az, xl = Math.min(ax, bx), xr = Math.max(ax, bx);
  for (let cx = cx0; cx <= cx1; cx++) {
    let za, zb;
    if (dx === 0) { za = az; zb = bz; }
    else {
      const xa = Math.max(xl, cx * 16), xb = Math.min(xr, cx * 16 + 16);
      za = az + (xa - ax) / dx * dz; zb = az + (xb - ax) / dx * dz;
    }
    const lo = Math.floor((Math.min(za, zb) - 0.05) / 16), hi = Math.floor((Math.max(za, zb) + 0.05) / 16);
    for (let cz = lo; cz <= hi; cz++) {
      const a = grid.get(cx * 4096 + cz); if (!a) continue;
      for (let i = 0; i < a.length; i++) { const s = a[i]; if (s._segQ !== q) { s._segQ = q; SEG_OUT[n++] = s; } }
    }
  }
  SEG_N = n;
  return SEG_OUT;
}
function segLen(list) { return list === SEG_OUT ? SEG_N : list.length; }
function segHit(ax, az, bx, bz, s) {
  const cx = s[0], cz = s[1], dx = s[2], dz = s[3];
  const rX = bx - ax, rZ = bz - az, sX = dx - cx, sZ = dz - cz;
  const den = rX * sZ - rZ * sX;
  if (Math.abs(den) < 1e-9) return -1;
  const qx = cx - ax, qz = cz - az;
  const u = (qx * sZ - qz * sX) / den, v = (qx * rZ - qz * rX) / den;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? u : -1;
}

export function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function distToSeg(x, z, s) {
  // 11/21 クラウド k365-03（K564 掃除の跳ね・alloc_prof：steer の毎コマの割り当ての一番＝分割代入と hypot）：配列の番号で読み、平方根で求める（答えは同じ）
  const ax = s[0], az = s[1], bx = s[2], bz = s[3];
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  let t = ((x - ax) * dx + (z - az) * dz) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + dx * t - x, ez = az + dz * t - z;
  return Math.sqrt(ex * ex + ez * ez);
}

// 空馬の元の持ち主の家の名（「武田の馬を分捕った」の札に使う）
const HOUSE_NAME = { nobukatsu: '信勝方', tokugawa: '徳川', takeda: '武田', akazonae: '山県の赤備え', okudaira: '奥平', oda: '織田', imagawa: '今川', saito: '斎藤', rokkaku: '六角' };
// F21（12/11・?f21uuid=1 の時だけ）：乗り手と馬の支度（setMounted：馬・乗り手の形・馬具）の間の札（uuid）も戦の乱数から外す。
//   形の置き場に当たるかどうかで札の数が変わり（一騎 166〜586 回）、形づくりを次のコマへ回す ?f21split で作る順が替わると戦の乱数がずれるため
if (F21UUID) { const sm = Army.prototype.setMounted; Army.prototype.setMounted = function (...a) { const r0 = Math.random; if (r0 === f21Rnd) return sm.apply(this, a); Math.random = f21Rnd; try { return sm.apply(this, a); } finally { Math.random = r0; } }; }
heichouAttach(Army);   // 12/27 兵の帳：?heichou=1 の時だけ addUnit・despawn・update を包む（映る兵は外さず影で残す）
