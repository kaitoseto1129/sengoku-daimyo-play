import * as THREE from 'three';
import { monoHeading } from './k1212_mono.js';   // 12/12 物差し 問い1：任務を3〜6つにまとめる（?k1212mono=0 で前）
// ======================================================================
// 豊臣編 1. 山崎の戦い（docs/chapter2_toyotomi.md の「1. 山崎の戦い」。調べは docs/battle_refs/t01_yamazaki.md）
// 天正十年（1582）六月十三日の午後四時ごろ。天王山と淀川の間の狭い野、円明寺川。主人公は自分の備を連れた備大将で、羽柴軍の中央〜天王山寄り。
// 11/10 docs/yamazaki_spec_1109.md で作り直し：序に備中の本陣（急報→秀吉「戻るぞ。」→第二章 豊臣編）と操作できる中国大返し（t01_yamazaki/ogaeshi.js）。
//   山崎は ①布陣 ②前線を押し上げる ③斎藤隊を崩す（天王山の圧力は遠くと知らせ）④明智の反撃で崩れた中央を立て直す
//   ⑤明智の両翼が崩れる（右で池田勢が津田を破り、左で秀長の旗が進む）中で阿閉の隊を押し破る ⑥明智軍を追い殿を破る ⑦勝竜寺へ追撃。光秀は討たない。
//   池田恒興は川手（淀川側）の別の手で、主人公とは別に動く。以下の古い目標の書き付けは 11/9 までの形。
// 目標（場所と行い。kaito AQ1・AR1・AW3・AW7）：
//   ①高山右近の陣の右で、川を渡って来た斎藤勢を押し返す（中央が押される）
//   ②東の浅瀬で、池田勢と円明寺川を渡る（南を向く明智の左手＝淀川側が薄い）
//   ③淀川沿いの津田信春の隊を討ち破る
//   ④西へ回り、斎藤利三の隊を横から突き破る（中川・高山・堀も前から押す）
//   ⑤御坊塚の前で、殿の御牧兼顕の隊を討ち破る（その間に光秀は旗本と勝竜寺城へ退く。最期は戦の後の知らせ）
//   開戦は伊勢貞興が中川の隊へ襲いかかり、堀秀政が後詰に着く（docs/battle_learn/t01_yamazaki.md 四）
// 負け：前の中川・高山の隊が二つとも崩れる。時の制限は目標ごと（goals5.js）。
// 見せかけの大軍・軽い乱戦は置かない（AA・AF・AQ6）。兵は全部本物で、両軍の比はおよそ五対二（四万対一万六千）。
// 総大将（秀吉・光秀）は後ろの本陣で旗本に囲まれ、前に出ない・討てない（AR3・AT3）。
// 地形：国土地理院の標高（asset_dem_yamazaki.js・dem.mjs の yamazaki）。ゲームの 1 を実の 6m に縮め、
//   西の天王山の裾だけ高さを残す。円明寺川と淀川は遊び用の復元（川筋・浅瀬の位置は推定）。
// 座標：南が +z（羽柴勢）、北が −z（明智勢）、西が −x（天王山）、東が +x（淀川）。
// ======================================================================
import { prewarmRunner } from './denrei.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { askThen } from './b_opening.js';
import { wideOf } from './field_wide.js';
const WD = wideOf('t01_yamazaki');
import { useTerrain } from './asset_manifest.js';
import { demSample } from './dem.js';
import { enemyGroup, allyGroup, nm } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { nobori, yagura, kabukimon, castleBoardFence, solidSeg, ishigaki } from './props.js';
import { withGuard } from './toyo_bot.js';
import { STAGES } from './stages.js';
import { sfx } from './audio.js';
import { revealName } from './battle_intel.js';
import { goalsTick } from './hud_goals.js';
import { yamazakiQuiet } from './t01_yamazaki/after_quiet.js';
// 15分の段（kaito 11/8 夜 docs/toyo15_plan_1108.md）：段の中身は t01_yamazaki/ に一段一ファイル
import { farArmies, report } from './t01_yamazaki/far.js';
import * as March from './t01_yamazaki/march.js';
import * as Counter from './t01_yamazaki/counter.js';
import * as Pursuit from './t01_yamazaki/pursuit.js';
import * as Ogaeshi from './t01_yamazaki/ogaeshi.js';
import { T01_DEPTH } from './t01_yamazaki/depth.js';
import { tick as ymItsuwa } from './t01_yamazaki/itsuwa.js';   // 12/10 クラウドか：本の逸話 右近の祈り・利三と二人の子（居合わせた時だけ・?ymitsu=0 で前）
import { isTouch } from './touch.js';
import { realCapOf } from './device_tier.js';   // 11/28 K564 ymMemTrim
import { takatoMemCap } from './takato/memcap.js';   // 11/29 stall_kick 係（K659）：携帯で本物の兵を上限 250 の内へ
import { fujinRealN } from './fujin_layout.js';
import { isEn, addEn } from './i18n.js';
// K516 英語版：英語の時だけ山崎の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_yamazaki.js').then((m) => addEn(m.default)).catch(() => {});

let dem = null;
useTerrain('dem_yamazaki', (data) => { dem = data; });
const DEM_XY = 6, OX = -110, OZ = 300;   // ゲームの (x, z) → 実の (x·6−110, z·6+300) m（中心は円明寺川の下流の南）
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const demH = (x, z) => Math.max(0, demSample(dem, x * DEM_XY + OX, z * DEM_XY + OZ) - 8) * 0.32;
// 野をならす輪（半径 5 と 10＝実の 30m・60m）。今の標高には名神・鉄道の築堤や堤防が入り、野が砂丘のような瘤だらけになった（11/6 描いて遊んだ写真）
const RING = [0, 1, 2, 3, 4, 5].flatMap((i) => { const a = i * Math.PI / 3; return [[5 * Math.cos(a), 5 * Math.sin(a)], [10 * Math.cos(a + 0.5), 10 * Math.sin(a + 0.5)]]; });
function height0(x, z) {
  let h = 0.35 * Math.sin(x * 0.045 + 0.7) * Math.cos(z * 0.037);
  if (dem) {
    // 天王山の裾より東の野は、天正の頃の平らな田と湿地に近づける（山の高さは残す）
    let d = demH(x, z);
    const k = sstep(-100, -76, x);
    if (k > 0) { let s = d; for (const [a, b] of RING) s += demH(x + a, z + b); d = d * (1 - k) + (s / (RING.length + 1)) * k; }
    h += d;
  }
  // 御坊塚：古墳を曲輪にした光秀の本陣（恵解山古墳の説。長い塚と周りの空堀）
  const e = Math.hypot((x - MOUND.x / WD) / 13, (z - MOUND.z / WD) / 19);
  h += 3.4 * (1 - sstep(0.62, 1, e)) - 1.1 * sstep(1.02, 1.12, e) * (1 - sstep(1.22, 1.34, e));
  // 勝竜寺城の土塁（西と北の高い土手。前の柵の後ろ）
  if (x > 26 * WD && x < 102 * WD && z < -188 * WD && z > -204 * WD) h += 2.6 * sstep(26, 32, x) * (1 - sstep(96, 102, x)) * sstep(-188, -191, z) * (1 - sstep(-201, -204, z));
  return h;
}
// 淀川寄りの沼と湿田（大軍がまとまって動けない。池田勢は淀川の岸の際を通った）
function marsh0(x, z) {
  if (x < 74 * WD || z < -100 * WD || z > 150 * WD) return 0;
  const k = sstep(74, 86, x) * (1 - sstep(102, 106, x)) * sstep(-100, -88, z) * (1 - sstep(138, 150, z));
  return k * (0.75 + 0.25 * Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.17));
}
const height = (x, z) => height0(x / WD, z / WD);   // K834 広い戦場：地形は広げた分だけ引き伸ばす
const marsh = (x, z) => marsh0(x / WD, z / WD);

const AK = { flag: 'akechi', armor: 0x2c2a27 };
const HA = 'toyotomi', IK = 'ageha', HO = 'hori', KU = 'kuroda';
// 円明寺川（西の天王山の裾から東の淀川へ）。浅瀬は中ほど（斎藤勢が渡る）と東の淀川沿い（池田勢が渡る）
const ENMYOJI = [[-125 * WD, -34 * WD], [-90 * WD, -26 * WD], [-50 * WD, -16 * WD], [0 * WD, -8 * WD], [50 * WD, -2 * WD], [102 * WD, 4 * WD]];
const YODO = [[118 * WD, -220 * WD], [110 * WD, -60 * WD], [104 * WD, 60 * WD], [98 * WD, 220 * WD]];
const START = { x: -22 * WD, z: 150 * WD };       // 秀吉の本陣の前の街道（大返しの到着。①で先陣へ上る）
// 11/18 K365（照らし直し：200秒の写真は野に騎馬二騎だけ）：段1は先陣まで百二十 m を一人で駆け、味方の列が後ろに残っていた。段1の始めは本陣の北（先陣まで約八十 m）に置く
const MARCH0 = { x: -22 * WD, z: 108 * WD };
const HOLD = { x: -20 * WD, z: 14 * WD };           // 高山右近の陣の右（中ほどの浅瀬の南）
const SAITO = { x: -4 * WD, z: -36 * WD };          // 斎藤利三の隊（中ほど。南を向く）
const ISE = { x: 14 * WD, z: -104 * WD };           // 伊勢貞興の隊（明智の二陣。御坊塚の前）
const ATSUJI = { x: -6 * WD, z: -66 * WD };        // 阿閉貞征の隊（明智の中央の二陣。⑤）
const GOBO = { x: 18 * WD, z: -140 * WD };          // 御坊塚の光秀の本陣の前
const GOBO_PIN = { x: 16 * WD, z: -96 * WD };       // ⑤の行き先（御坊塚の前。殿の御牧の隊がここへ突きかかる。動かさない）
const HONJIN_A = { x: 18 * WD, z: -158 * WD };      // 光秀の床几（陣幕の中）
const SHORYUJI = { x: 64 * WD, z: -186 * WD };      // 勝竜寺城の前（光秀の退く先）
const HIDE = { x: -34 * WD, z: 112 * WD };          // 秀吉の本陣（南の後ろ。宝積寺の麓。振り返ると陣幕と名が見える近さに。critic60：秀吉がどこにいるか分からない）
const MOUND = { x: 18 * WD, z: -164 * WD };         // 御坊塚の古墳の真ん中
// 携帯の横（844）で一行に収まる長さに（目標の札が右へはみ出さない）。「崩す」は使わない（kaito 三1）。途中で言い替えない（十1）
// 15分の七段（11/8 夜）：①到着 ②前衛の押し合い ③渡河と津田 ④光秀本隊の反撃 ⑤斎藤の横 ⑥御牧の殿 ⑦追撃
// 11/10 指示書（docs/yamazaki_spec_1109.md）の十五分：①布陣 ②前衛 ③天王山の圧力と斎藤隊 ④明智の反撃 ⑤両翼の崩れ ⑥追え ⑦追撃
const TEXT = ['',
  '先陣の高山右近の陣へ駆けつける',
  '右近の右で斎藤勢を押し返す',
  '川を渡り、斎藤利三の隊を崩す',
  '円明寺川の南岸で中央を立て直す',
  '川の北岸で阿閉貞征の隊を破る',
  '明智軍を追い、御坊塚の殿を破る',
  '退く明智軍を勝竜寺城まで追う'];   // 11/18 K358：携帯の横の札（二行）で末が「…」に切れないよう十五字まで
// 11/21 cloud-06（act bot「自分のすぐそばの敵が6秒以上なにもしない」）：三歩半の内で狙いの無い敵（手傷で下がる者・鉄砲弓は除く）は、塀を挟まなければ本人へ打ちかかる
//   （一宮・桶狭間と同じ形。敵の数・刃は変えない）
// 11/28 12:30 UTC クラウド 山崎の持ち主（K564・act bot --mobile 648秒：『明智の備 14 一』5人が hold・考えを間引いた兵（qualityAbstract5）のまま
//   (117,-86) で重なり6組・二十秒、共通の散らしは一度も掛からず（散らし 無）。前にも 明智の備 4・10・15・18 で同じ★）：
//   二秒ごとに、明智の備の組で本人から四十m より遠い間引かれた兵が半分より多く 0.5m 内に重なっていたら、組の芯の周りの渦（1.3m 間）へ
//   一回四m まで寄せる（見えない遠さ・兵の数と強さは変えない・振りの最中の兵は触らない）
// 淀川の芯の x（z ごと）
function yodoX(z) {
  const L = YODO;
  if (z <= L[0][1]) return L[0][0];
  for (let i = 1; i < L.length; i++) if (z <= L[i][1]) { const [x0, z0] = L[i - 1], [x1, z1] = L[i]; return x0 + (x1 - x0) * (z - z0) / (z1 - z0); }
  return L[L.length - 1][0];
}
function akUnstack(rt) {
  const F = rt.flags; if (F._akUsT > rt.t) return; F._akUsT = rt.t + 2;
  const me = rt.player?.u?.pos; if (!me) return;
  for (const g of rt.army.groups) {
    // 12:35：直した後の act bot で『羽柴の後備え 13 一』7人（farSim7・move・行き先無・(104,142)）が同じに重なった。羽柴の後備えの塊も同じに散らす
    // 16:25 UTC：act bot --mobile 461秒『我が備』17人（farSim12・move・行き先92m）が本人の七十m 後ろ (-26,83) で重なり33組。本人の組も遠い時は同じに散らす
    // 11/29 07:00 UTC クラウド 山崎の持ち主（act bot --mobile 915秒『池田恒興の隊』8人 (75,-185)＝勝竜寺城の東・attack・qualityAbstract7 で重なり7組）：
    //   羽柴方の名のある隊（〜の隊）も、遠くで間引かれて重なった時は同じに散らす（数と強さは同じ）
    if (g.routed || !(/^(明智の備|羽柴の後備え|我が備$)/.test(g.name || '') || g.team === rt.player.u.team && /の隊$/.test(g.name || ''))) continue;
    const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted && !u.fleeing && !u.downed && !u.woundOut && !u.atk && !u.perch && !u.climb);
    // 13:35：『明智の備 4 一』5人（騎馬の侍が一人混じる・重なり3組・572秒）は徒の四人で数えて掛からなかった。四人から数え、重なりが半分なら掛ける
    if (al.length < 4) continue;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
    // 11/28 15:05 UTC クラウド 山崎の持ち主（act bot --mobile 592秒『明智の備 4 二』が (111,13)＝淀川の中で重なり止まり）：
    //   組の芯が淀川の水の中（川の芯から十二m 内）なら、渦の芯を西の岸（川の芯から十五m 西）に置き、水から上げる（数と強さは同じ）
    const yx = yodoX(cz), inYodo = cx > yx - 12;
    if (inYodo) { cx = Math.min(cx, yx - 15); if (g.order === 'move' && g.dest && g.dest.x > yx - 12) g.dest = { x: yx - 15, z: g.dest.z }; }
    // 12:25：『明智の備 5 二』6人の内 1人だけ間引かれていない組（834秒・move・行き先無）も重なった。間引かれた兵が半分以上なら掛ける。間引かれていない兵は直に置かず歩かせる
    // 13:45：『明智の備 4 二』5人（qualityAbstract5・(113,-59)）が本人の四十m 内で重なり六回。近い時は一回 0.6m ずつ寄せる（目に跳びが見えない）
    const nearMe = Math.hypot(cx - me.x, cz - me.z) < 40;
    // 11/29 03:30 UTC：act bot --mobile 612秒『明智の備 18 一』(117,-87) が川の中で重なり二度（岸まで二十一m を一回1.6m で二十六秒）→本人から四十m 外の川の中は一回四m（見えない遠さ）
    // 16:05 UTC：直した後の act bot 809秒『明智の備 18 二』(121,-129)＝淀川の東の半ばで重なり止まり。本人の四十m 内の一回0.6m では二十m の岸まで七十秒かかった→川の中は歩く速さ（一回1.6m）で岸へ上げる
    if (al.filter((u) => u.qualityAbstract || u.farSim).length * 2 < al.length && !inYodo) continue;
    let close = 0;
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
    if (close * 2 < al.length && !inYodo) continue;
    al.forEach((u, i) => {
      const r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4;
      let px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r;
      // 11/29 05:35 UTC クラウド 山崎の持ち主（act bot --mobile 526秒『明智の備 4 二』5人 (113,33)＝淀川の中・move・行き先無で重なり『散らし 無』）：
      //   渦の点が歩けないか塀の向こうだと、その兵は動かさずに抜けていた。塞がれたら、その兵の今の所から渦の芯の向きへ（川の中なら真西へ）一人ずつずらした点を使う
      // 11/29 10:35 UTC クラウド 山崎の持ち主（act bot --mobile 592秒『明智の備 4 二』5人 (113,33)＝淀川の中で重なり★★・05:35 の直しの後も）：
      //   本人から四十m 外の川の中では、塀の見張り（wallBetween）で動かさずに抜けないよう、歩けるかだけを見る（見えない遠さ・数と強さは同じ）
      const blocked = (x, z) => rt.world?.walkable?.(x, z) === false || !(inYodo && !nearMe) && rt.army.wallBetween?.(u.pos, -1, { x, z });
      if (blocked(px, pz)) {
        const ox = inYodo ? -1 : cx - u.pos.x, oz = inYodo ? 0 : cz - u.pos.z, ol = Math.hypot(ox, oz) || 1, s2 = (i % 2 ? 1 : -1) * 0.7 * Math.ceil(i / 2);
        px = u.pos.x + ox / ol * 4 - oz / ol * s2; pz = u.pos.z + oz / ol * 4 + ox / ol * s2;
        if (blocked(px, pz)) return;
      }
      if (!u.qualityAbstract && !u.farSim) { u.moveTo = { x: px, z: pz }; u.aiT = 3; return; }
      const dx = px - u.pos.x, dz = pz - u.pos.z, d = Math.hypot(dx, dz), lim = inYodo ? (nearMe ? 1.6 : 4) : nearMe ? 0.6 : 4, k = d > lim ? lim / d : 1;
      u.pos.x += dx * k; u.pos.z += dz * k;
      const h = rt.world?.heightAt?.(u.pos.x, u.pos.z); if (h != null && Number.isFinite(h)) u.pos.y = h;
      u.moveTo = null; u._farWant = null;
    });
    if (g.order === 'hold' && g.anchor && (Math.hypot(g.anchor.x - cx, g.anchor.z - cz) < 20 || inYodo && g.anchor.x > yodoX(g.anchor.z) - 12)) { g.anchor.x = cx; g.anchor.z = cz; }
  }
}
// 12/02 kaito2 毎時（K175・act bot --mobile 342・387・547秒★★・添え書き『右×』）：消えた（死んだ・消した）同じ名の将が兵の名簿の先に残ると、
//   声の門（battleSpeaker）が名で先にそれを見つけ、生きている高山右近・中川・堀の声（着いた時・持ち場・急かし）を捨てていた。
//   二秒に一度、生きている将と同じ名の消えた兵から名を外し、討たれた声の覚え（_deadSpeakers）からも除く（遊びの数と強さは同じ）
const VOICE_LORDS = ['高山右近', '中川清秀', '堀秀政', '池田恒興', '羽柴秀吉'];
function liveSpeakers(rt) {
  const F = rt.flags; if ((F._lvsT || 0) > rt.t) return; F._lvsT = rt.t + 2;
  // 12/12 11:10 クラウド 山崎の持ち主（重さ）：名ごとに兵の名簿を二度ずつ（五人で十回）見ていた→一度で生きた将を拾い、二度目で消えた同名を外す
  const liveBy = new Map();
  for (const u of rt.army.units) if (u.name && u.alive && !u.gone && !u.fled && VOICE_LORDS.includes(u.name) && !liveBy.has(u.name)) liveBy.set(u.name, u);
  if (!liveBy.size) return;
  for (const u of rt.army.units) if (u.name && (!u.alive || u.gone || u.fled) && liveBy.has(u.name) && liveBy.get(u.name) !== u) u.name = '';
  for (const nm of liveBy.keys()) rt._deadSpeakers?.delete(nm);
}
function wakeBeside(rt) {
  const F = rt.flags; if ((F._wakeAt || 0) > rt.t) return; F._wakeAt = rt.t + 0.5;
  const P = rt.player?.u; if (!P?.alive || P.noTarget) return;
  // 12/19 22:45 UTC クラウド 山崎の持ち主（act bot --mobile 2236 の 640秒★・2121 の 600秒★：柴田源左衛門（mustLive・騎馬）が本人のそばで六秒『号令 move・aiT0・行26m・見0』）：
  //   行26m＝手傷で退く行き先（army_combat の woundOut.to は三十m 先）。手傷の将は退く間 noTarget を立てるが、一騎打ちの見物の輪の戻し（army_duel の w.noTarget）などで
  //   退く途中に noTarget だけ外れ、狙いは毎コマ消される（army_think の woundOut の道）のに『そばで何もしない敵』に見えていた→退く間は noTarget を立て直す。?apx ymWoNt0 で前
  const woNt = !(typeof window !== 'undefined' && window.__apx?.ymWoNt0);
  for (const u of rt.army.units) {
    if (woNt && u.woundOut && u.mustLive && !u.noTarget && u.alive && !u.fleeing && u.team !== P.team) u.noTarget = true;
    // 11/29 04:05 UTC クラウド 山崎の持ち主（act bot --mobile 387秒★「すぐそばの敵が6秒以上なにもしない」松田政近の隊の侍・号令 attack）：
    //   狙いを持つ兵は外していたので、狙いが五m より遠い（届かない味方を追う途中で本人に触れて立つ）兵も本人へ移す。振りの最中は触らない（数と強さは同じ）
    // 04:25 UTC：直した後の act bot 435秒★ 柴田源左衛門（斎藤勢の先手・騎馬・attack）が本人のそばで六秒。名のある将は狙いが近くても、そばの本人と打ち合う
    const tg = u.target;
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.woundOut || u.noTarget || tg === P || tg && (u.atk || !tg.alive || !tg.pos || !u.name && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 5) || u.civ || u.isStruct || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
    // 12/05 15:40 UTC クラウド 山崎の持ち主（act bot --mobile 442秒★ 柴田源左衛門（騎馬・attack・狙い無し・行き先20m）が本人のそばで六秒）：騎馬は馬の長さだけ届きを五m に
    const R = u.mounted ? 5 : 3.6;
    if (Math.abs(u.pos.x - P.pos.x) > R || Math.abs(u.pos.z - P.pos.z) > R) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < R && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
  }
}
// 11/28 K564（クラウド山崎の持ち主）：携帯 mem_budget 600 --mobile で本物の兵の山 446（上限 270）。本戦の段1 で中川・高山・秀長・旗本・明智の
//   筋書きの組（約百八十）が立つ時、大返しで寄せた羽柴の後備え（三十の塊・約百九十）が持ち場へ戻るだけで残っていた。
//   携帯だけ、越えた分を本人とカメラから七十m 外の、斬り合っていない名無しの後備え・列の後尾から外す（遠い順・塊に二人、列の後尾に三人は残す）。
//   無傷で遠景へ戻す扱い（despawn）なので討死に数えない。名のある将・本人の組・前線の組は触らない。
// 12/12 05:15 UTC クラウド 山崎の持ち主（K564）：一秒ごとの数え（描かず・iPhone 見なし）で、大返しの後の暗転の配置（deploySteps の秀吉・光秀の旗本、
//   秀長・中川・高山・加藤の隊 約百三十）が後備えの残る所へ一度に立ち、281秒に本物の兵 386（上限 250）→次の一秒で外す、の山と手放しが出ていた。
//   pre＝{ reserve }：暗転の配置の頭で、立つ分の空きを先に作る（画面は暗いので遠さの物差しは使わない。塊に二人・列の後尾に三人は残すのは前のまま）。
//   __apx.ymPreTrim0 で前
// 12/12 06:15 UTC 同（K564）：段2・3 の筋書きの組（堀秀政の隊・斎藤利三の隊・斎藤の後手）が立つ時も 273〜286 に越え、二十秒近く外の儘だった
//   →立てる前に pre＝{ reserve, vis:true }（画面は見えているので遠さの物差しは前のまま）で空きを作る（ymReserve・__apx.ymPreTrim0 で前）
const ymReserve = (rt, n) => { if (!(typeof window !== 'undefined' && window.__apx?.ymPreTrim0)) ymMemTrim(rt, 0, { reserve: n, vis: true }); };
function ymMemTrim(rt, dt, pre) {
  const F = rt.flags, me = rt.player?.u;
  if (!isTouch || !me || rt.over) return;   // 大返しの道行き（段の前）も 300 で越えていた（遠い後備えだけ外す・寄せた塊は近いので残る）
  if (!pre && (F._ymMemT = (F._ymMemT || 0) - dt) > 0) return;
  F._ymMemT = 2;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  let left = n - realCapOf(rt.def) + (pre ? pre.reserve : 0);
  if (left <= 0) return;
  F._ymMemT = 0.5;
  const cam = rt.camera?.position, far = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
  const gs = rt.army.groups.filter((g) => g.team === me.team && !g.isPlayerSquad && /^(羽柴の後備え|大返しの列の後尾)/.test(g.name || ''));
  const cand = [];
  for (const g of gs) {
    // 12/12 06:20 UTC 同（K564）：段3 の 405秒、本人から二百三十〜三百三十m 先に羽柴の後備えの二人組が三十組（六十人）残り、筋書きの組が立つと 275〜285 に越えた。
    //   本人とカメラから二百m 外の塊は一人まで（遠景の束で姿は残る・__apx.ymKeep2 で前）
    const live = g.units.filter((u) => u.alive && !u.gone), far2 = !(typeof window !== 'undefined' && window.__apx?.ymKeep2) && live.every((u) => far(u) > 200 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 200));
    const keep = /後尾/.test(g.name) ? 3 : far2 ? 1 : 2;
    const c = live.filter((u) => !u.name && u.type !== 'busho' && !u.isPlayer && !u.atk && !u.swing && !u.target && !u.officerGuard &&
      (pre && !pre.vis || far(u) > 70 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 70))).sort((a, b) => far(b) - far(a));
    cand.push(...c.slice(0, Math.max(0, live.length - keep)));
  }
  cand.sort((a, b) => far(b) - far(a));
  for (const u of cand) { if (left <= 0) break; rt.army.despawn(u); left--; }
}
const NUM = '①②③④⑤⑥⑦';
// 大返しの導入の間、遠くに立つ羽柴の後備えの塊を本人の周りへ寄せる（八秒ごと・三つまで）。段1 で元の持ち場（_fjR）へ戻す
function yamThin(rt, F) {
  if ((F._ytT || 0) > rt.t) return; F._ytT = rt.t + 8;
  const me = rt.player?.u; if (!me?.alive) return;
  const mine = (g) => g._fjR && g.team === me.team && !g.routed && g.count >= 6 && !g.isPlayerSquad;
  if (F.stage) {   // 本戦：寄せた塊を元へ
    if (!F._ytOn) return; F._ytOn = false;
    for (const g of rt.army.groups) if (g._ytMoved) { g._ytMoved = false; g._fjGo = false; g.fixed = !!g._ytFixed; g.order = 'move'; g.dest = { x: g._fjR.x, z: g._fjR.z }; g.onArrive = (q) => { q.order = 'hold'; }; }
    return;
  }
  F._ytOn = true;
  const h = me.heading || 0, fx = Math.sin(h), fz = Math.cos(h);
  const slots = [[-10, -12], [10, -12], [-7, -22], [7, -22]];   // 本人の左後ろ・右後ろの二重（横・前後の m）
  const cand = rt.army.groups.filter((g) => mine(g) && !g._ytMoved).map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - me.pos.x, c.z - me.pos.z) }; }).filter((q) => q.d > 40 && q.d < 170).sort((a, b) => a.d - b.d);
  const moved = rt.army.groups.filter((g) => g._ytMoved);
  for (const { g } of cand) { if (moved.length >= 4) break; g._ytMoved = true; moved.push(g); }
  moved.forEach((g, i) => {
    const [sx, sz] = slots[i % 4], x = me.pos.x + fz * sx + fx * sz, z = me.pos.z - fx * sx + fz * sz;
    const lim = (rt.world.def?.moveLim || 210 * WD) - 10;
    // 12/05 クラウド 山崎の持ち主（act bot 153秒『兵が戦場の外に出た』(85,211)・描かずの足跡で『羽柴の後備え 3 一』が淀川の中 (108,209) に五十秒余り詰まる）：
    //   本人が南東の端を歩くと、寄せる行き先が淀川（芯 x≈99・幅22）の中と端の際に落ちていた。行き先は淀川の西の岸から十四m 内側・端から十六m 内側まで
    const dz = Math.max(-lim, Math.min(lim - 6, z));
    g._fjGo = true; g.stay = false; g._ytFixed ??= !!g.fixed; g.fixed = false; g.speed = Math.max(g.speed || 0, 4.2); g.order = 'move'; g.dest = { x: Math.max(-lim, Math.min(yodoX(dz) - 25, x)), z: dz }; g.onArrive = (q) => { q.order = 'hold'; q.facing = h; };
  });
}
const LAST = 7, DONE = 8;
// 段の変わり目に画面の真ん中へ出す一行（AT7：何をするか）
const CUE = ['', '', '', '川を渡り、斎藤の隊へ', '明智の反撃', '円明寺川の北岸で阿閉の隊を押し破れ', '明智軍を追え', '勝竜寺城へ追え'];
const NOUN = ['', '先陣', '斎藤勢', '斎藤利三の隊', '光秀本隊', '阿閉貞征の隊', '御牧兼顕の殿', '勝竜寺城'];
// 目標に名を挙げた敵将と、陣の分かっている将は伏せない（右上が「見えぬ敵の陣を物見する」に化けない）
const KNOWN = ['斎藤利三', '津田信春', '御牧兼顕', '阿閉貞征', '伊勢貞興', '松田政近', '並河易家', '明智光秀', '柴田源左衛門', '溝尾茂朝'];
const PIN = { x: 0, z: 0, r: 8, hide: 6, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

const live = (g) => g && g.units.some((u) => u.alive && !u.gone);
// 12/29 K1756-99：?k1756b5=0 で前
const K1756B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');
// 11/18 21:00 クラウド山崎の持ち主：act bot ★「崩れた部隊が、また戦っている」（570秒 溝尾の旗本・二陣・段5へ移る時）。
//   筋書きで崩した隊は、背を向けるまでの遅れ（最長1.4秒）の間に、斬り合いで三秒立っていた者が「追い詰められた」と見て打ち返していた（army_think の cornerFight）。
//   崩す時に狙いと「立ち止まった時計」を外し、遅れの間は打ち返さない（背を向けた後の追い詰めは今のまま）
function rout(rt, g) {
  if (!live(g)) return;
  g.routed = true; g.order = 'flee';
  const T = rt.army.time;
  for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.cornerUntil = 0; u.cornerFoe = null; u._fsT = T; u._fsx = u.pos.x; u._fsz = u.pos.z; }
}
// 戦えなくなった負傷兵と敗走した備は、押し返すべき戦力に含めない。
function aliveGroupN(g) {
  if (!g || g.routed) return 0;
  let n = 0;
  for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut) n++;
  return n;
}
function aliveN(gs) {
  if (!Array.isArray(gs)) return aliveGroupN(gs);
  let n = 0;
  for (const g of gs) n += aliveGroupN(g);
  return n;
}
function allN(gs) {
  if (!Array.isArray(gs)) return gs ? gs.units.length : 0;
  let n = 0;
  for (const g of gs) if (g) n += g.units.length;
  return n;
}
const broken = (g) => !g || g.routed || aliveN(g) < 4;
// K1903（12/31・六段目が 312 秒かかった一本の根）：兵の上限で殿の残りが後から少しずつ足される戦では、組み終えた知らせ（onFull）が将一人の時に来て、
//   殿の数え guardN が 24→1 に書き直されていた。段の終わりは「1 の六割まで減る」＝一人残らず討つまで来ず、散った最後の一人を追い回した。組む前の列の長さより小さくしない。?k1903c=0 で前
const K1903C = !/[?&]k1903c=0(&|$)/.test(globalThis.location?.search || '');
const K1224YM6 = !/[?&]k1224ym6=0/.test(globalThis.location?.search || '');   // 12/24 段6 は殿が尽き持ち場に三秒で追撃へ
const K1225YM5 = !/[?&]k1225ym5=0/.test(globalThis.location?.search || '');   // 12/25 段5 は持ち場に着いて阿閉の兵が二十五m 内に三秒いなければ寄せ戻す
const K1224YM2 = !/[?&]k1224ym2=0/.test(globalThis.location?.search || '');   // 12/24 段2〜4 の命の手当てを二段に・段2 にも
const K1225BES = !/[?&]k1225bes=0/.test(globalThis.location?.search || '');   // 12/25 寄せの二人を越えた侍でも、本人の四m 内に立つ者は狙いを放さない（act bot 728秒 ★『すぐそばの敵が6秒なにもしない』御牧の殿）
// 12/25 19:20 UTC クラウド 山崎の持ち主（act bot 1801 の 778秒 倒れ★★：段5 の北岸で命九割二分のまま『備の兵』の足軽に囲まれ、一太刀40 を続けて六秒で 92→0）：
//   囲まれた間の倍 0.5 は一太刀の床（player_hurt.js・足軽で命の五割×倍）にそのまま効き、床が命の四分の一のまま残った。段5 で囲まれた間だけ倍と床の下限を 0.35 に（七割の手当てと同じ）。?k1225ymm=0 で前
const K1225YMM = !/[?&]k1225ymm=0/.test(globalThis.location?.search || '');
// 12/26 04:50 UTC クラウド 山崎の持ち主（act bot 0322 の 691秒 倒れ★★：段5 の北へ歩く途中 (-24,-26) で息5 のまま『備の兵』hold 十一人に囲まれ、命92→0 を四秒）：
//   息が尽きると構えで受けられず、囲まれた間の 0.35 でも十一本の槍が続けて通った。段5 で囲まれ、かつ息が二割を切った間は、四割五分を切った時と同じ 0.2（床も四分の一）に。数・寄せ方・味方との斬り合いは同じ。?k1226ymx=0 で前
const K1226YMA = !/[?&]k1226yma=0/.test(globalThis.location?.search || '');
const K1226YMC = !/[?&]k1226ymc=0/.test(globalThis.location?.search || '');
const K1226YMX = !/[?&]k1226ymx=0/.test(globalThis.location?.search || '');
const ymWinded = (rt) => { const p = rt.player; return K1226YMX && !!p?.u?.mobbed && p.maxSta > 0 && p.sta < p.maxSta * 0.2; };
const K1225FG = !/[?&]k1225fg=0/.test(globalThis.location?.search || '');
const K1226YMH = !/[?&]k1226ymh=0/.test(globalThis.location?.search || '');   // 12/26 段5 は構える『備の兵』の出る間合いを六m に（act bot 0322 の 691秒 倒れ★★）
// 12/25 05:10 UTC クラウド 山崎の持ち主（act bot 0431：段2→3→4→5 がどれも本人の討0 で進んだ。kaito 12/06「任務は本人がやらないと進まない」）：
//   段2〜5 は本人がその段で二人討つまで進めない（百二十秒を越えたら保険で進む）。本人の二十五m 内に敵が六秒いない時は、近い明智の組を本人へ寄せる（無ければ明智の残り八人を北から一度ずつ・段に二度まで）。?k1225ymk=0 で前
const K1225YML = !/[?&]k1225yml=0/.test(globalThis.location?.search || '');   // 12/25 段5 の手当てを並びに無い近くの組にも
const K1225KAG = !/[?&]k1225kag=0/.test(globalThis.location?.search || '');   // 12/25 13:50 寄せる組は名のある将の無い十人以下の組だけ（act bot 1344 の 433秒：松田政近の隊 十四人・騎馬の武将二人を本人へ丸ごと寄せ、六秒で 100→0 の倒れ★★）
const K1225KAW = !/[?&]k1225kaw=0/.test(globalThis.location?.search || '');   // 12/25 18:30 寄せた組が十二秒で本人に届かなければ外し、次は別の組か『明智の残り』（act bot 1812 の段4 で百二十秒 討0）
const K1225KAS = !/[?&]k1225kas=0/.test(globalThis.location?.search || '');   // 12/25 『明智の残り』は本人のまわりで味方の薄い向きから出す（味方の厚みに食われて本人に届かなかった）
const K1226YMN = !/[?&]k1226ymn=0/.test(globalThis.location?.search || '');   // 12/26 『明智の残り』は本人でない兵の刃を四分の一に（本人の前に届く前に味方に食われない）
const K1225YMK = !/[?&]k1225ymk=0/.test(globalThis.location?.search || '');
const ymKOk = (rt) => { const F = rt.flags; return !K1225YMK || (rt.stats?.kills ?? 0) - (F.stK0 ?? 0) >= 2 || rt.t - F.st0 > 120; };   // 12/25 手当ての間は一太刀の床も倍に合わせる（def.floorGmMin）
const K1213YM3 = !/[?&]k1213ym3=0/.test(globalThis.location?.search || '');   // 12/13 段3 にも命の手当て（update の段3）
const K1211YM = !/[?&]k1211ym=0/.test(globalThis.location?.search || '');
// 12/23 クラウド 山崎の持ち主（act bot 05:28 622秒 倒れ★★＝受けた傷 124 の全部が松田政近の隊の騎馬の武将二人・一太刀 48）：並ぶ伊勢・斎藤の隊と同じく本人に当たる時だけ倍 0.6（味方との斬り合いは今のまま。?k1223mtd=0 で前）
//   同じ 10:30 の act bot 906秒 倒れ★★＝受けた傷の多くが阿閉貞征の隊の侍（段5・一太刀三十余り）→阿閉の隊にも同じ 0.6（段5 の命四割五分を切った時の 0.2 は今のまま）
const K1223MTD = !/[?&]k1223mtd=0/.test(globalThis.location?.search || '');
// 12/23 18:10 UTC クラウド 山崎の持ち主（act bot --mobile 507秒 倒れ＝段1 伊勢貞興の隊に囲まれ十八秒で命100→0〔武将82〕）：伊勢の隊も本人に当たる時だけ倍 0.35（味方との斬り合いは今のまま。?k1223ise=0 で前）
const K1223ISE = !/[?&]k1223ise=0/.test(globalThis.location?.search || '');
// 12/24 斎藤利三の旗本が段3 で本人に一太刀37（act bot 618秒の倒れ★★）。並ぶ隊と同じく本人に当たる時だけ 0.6。?k1224sai=0 で前
const K1224SAI = !/[?&]k1224sai=0/.test(globalThis.location?.search || '');
// 12/24 06:10 UTC クラウド 山崎の持ち主（act bot --mobile 796秒 倒れ★★）：段5 の川の北岸で阿閉貞征の隊に囲まれ、命十割から五秒で二割七分（侍26 が続けて）。
//   四割五分の手当ては削られ切った後にしか効かない。段6 と同じく、命が七割を切ったら先に一段（0.35）弱める。?k1224ats=0 で前
const K1224ATS = !(globalThis.__k71off ? globalThis.__k71off('k1224ats') : /[?&]k1224ats=0/.test(globalThis.location?.search || ''));   // ?try=1 の裏
// 12/24 17:50 UTC クラウド 山崎の持ち主（act bot --mobile 823秒 倒れ★★：段5 の川の北岸 (-6,-49) で命四割台のまま、名の無い明智の組（名札の無い侍四人）が
//   一太刀26・28 を入れ続けた。上の手当ては名のある組（阿閉・御牧・新手・明智の備）だけで、名の無い組は倍が掛からず素通りだった）：段6 と同じく、
//   段5 も本人に刃を向ける明智の組すべてに同じ手当て（七割で0.35・四割五分で0.2）を掛ける。味方の組との斬り合い・数・寄せ方は同じ。?k1224ym5=0 で前
const K1224YM5 = !(globalThis.__k71off ? globalThis.__k71off('k1224ym5') : /[?&]k1224ym5=0/.test(globalThis.location?.search || ''));
// 12/24 23:40 UTC クラウド山崎の持ち主（act bot --mobile 2319 の 650秒 倒れ★★：段5 の川の北岸で命八割八分のまま『備の兵』に囲まれ、一秒余りで88→36→0。七割より上は手当てが無かった）：
//   段5 で囲まれている（mobbed）間は、命が七割より上でも本人への刃を半分まで（河田と同じ型・味方との斬り合いと数は同じ）。?k1224ymb=0 で前
const K1224YMB = !(globalThis.__k71off ? globalThis.__k71off('k1224ymb') : /[?&]k1224ymb=0/.test(globalThis.location?.search || ''));
const K1219SAI = !/[?&]k1219sai=0/.test(globalThis.location?.search || '');   // 12/19 段4 より後に斎藤の組を崩し直す   // 12/11 kaito_play_1211 の30・39（fujin_layout.js と同じ旗）
// 12/11 kaito_play_1211 の30・31（act bot 603秒：味方360対敵254なのに、二十二人の中川・高山の隊が四人を切って負け）：
//   前で支える隊は、その将の布陣の備（中川清秀の一の備 左・高山右近の先鋒 中央＝千五百の塊）も合わせて数える。備が立っていれば崩れていない。?k1211_17=0 で前
const FRONT_FILL = new Map([['中川清秀の隊', '中川清秀の一の備 左'], ['高山右近の隊', '高山右近の先鋒 中央']]);
const frontBroken = (rt, g) => {
  if (!broken(g)) return false;
  if (/[?&]k1211_17=0/.test(globalThis.location?.search || '')) return true;
  const fill = g && FRONT_FILL.get(g.name);
  if (fill && rt.army.groups.some((q) => q && q.name === fill && !broken(q))) return false;
  // 前の持ち場（その隊の持ち場の四十五m 内）に味方の兵が十二人より多く残って戦っていれば、列は崩れていない
  const a = g && (g.anchor || g.center?.());
  if (!a) return true;
  let n = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && !u.fleeing && !u.civ && !u.isStruct && u.team === rt.player.u.team && Math.abs(u.pos.x - a.x) < 45 && Math.abs(u.pos.z - a.z) < 45 && ++n > 12) return false;
  return true;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function groupNearPlayer(g, p) {
  if (!g || g.routed) return false;
  for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && dist(u.pos, p) < 15) return true;
  return false;
}
// 11/19 クラウド山崎の持ち主（⑥写真の悪い所三）：遠い敵将の名札が手前の味方の塊の上に出て、どの兵の名か分からなかった
//   （300秒 松田政近の名が左の味方の騎馬の上）。手前三十m内の味方の体がその将の頭を隠す時だけ名札を出さない（〇・四秒ごとに調べる）
const _tagV = {};
function yamNameVisible(rt, u) {
  if (u.team !== 1 || !rt.camera) return true;
  const cam = rt.camera.position, d = Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z);
  if (d < 30) return true;
  if (u._ymTagT > rt.t) return u._ymTagOk;
  u._ymTagT = rt.t + 0.4;
  const a = _tagV.a || (_tagV.a = cam.clone()), b = _tagV.b || (_tagV.b = cam.clone());
  a.set(u.pos.x, u.pos.y + (u.mounted ? 3.3 : 2.35), u.pos.z).project(rt.camera);
  if (a.z > 1 || a.z < -1) return (u._ymTagOk = true);
  const asp = rt.camera.aspect || 2, near = Math.min(d - 15, 30);
  let ok = true;
  for (const o of rt.army.units) {
    if (!o.alive || o.gone || o.team !== 0 || o.isPlayer || o.isStruct || !o.mesh?.visible) continue;
    if (Math.hypot(o.pos.x - cam.x, o.pos.z - cam.z) > near) continue;
    b.set(o.pos.x, o.pos.y + (o.mounted ? 1.8 : 1.1), o.pos.z).project(rt.camera);
    if (b.z > 1 || b.z < -1) continue;
    if (Math.abs(b.x - a.x) * asp < 0.14 && Math.abs(b.y - a.y) < 0.3) { ok = false; break; }
  }
  return (u._ymTagOk = ok);
}
// 寄せの先頭が敵と接したら応戦へ。隊の要が着いても、斬り合う兵が持ち場へ
// 戻るのを六割待つ到着判定では、移動の下知が残り、後続まで足を止めてしまう。
// 11/18 夜50-18（act bot 307秒 明智の鉄砲の小組・687秒 御牧の殿の鉄砲：本人から2〜3.3m で六秒なにもしない）：
//   共通の手は二歩半の内でしか脇差を抜かない。本人から四 m の内に三秒いた鉄砲・弓は脇差を抜いて本人へ斬り掛かる（越前の closeBowDraw と同じ）
function closeShooterDraw(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  if ((F._ymShT = (F._ymShT || 0) - dt) > 0 || !me?.alive) return;
  F._ymShT = 1;
  rt.army.forNear?.(me.pos.x, me.pos.z, 4, (u) => {
    if (!u.alive || u.team === me.team || (u.type !== 'gun' && u.type !== 'bow') || u.sidearm || u.fleeing || u.mounted || u.perch || u.group?.routed || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 4) { if (u) u._ymShN = 0; return; }
    if (u.atk || (u._ymShN = (u._ymShN || 0) + 1) < 3) return;
    try { rt.army.drawSidearm(u); } catch (e) { return; }
    u.target = me; u.aiT = Math.min(u.aiT || 0, 0.3);
  });
}
function moveContact(rt, g) {
  if (!g || g.routed || g.order !== 'move' || !g.onArrive || (g._yamMcAt || 0) > rt.t) return;
  g._yamMcAt = rt.t + 0.5;
  const p = rt.player?.u; if (!p?.alive || p.noTarget) return;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.woundOut || dist(u.pos, p.pos) > 8 || Math.abs(u.pos.y - p.pos.y) > 2 || rt.army.wallBetween(u.pos, u.team, p.pos)) continue;
    const arrive = g.onArrive; g.onArrive = null;
    arrive(g);
    if (g.order === 'hold') g.order = 'attack';
    return;
  }
}
function engageOnContact(rt, g) {
  if (!g || g.routed || g.order !== 'move' || !g.dest || !g.onArrive || g._tateRe ||
      dist(g.anchor, g.dest) > 0.5 || g._yamContactAt > rt.t) return;
  g._yamContactAt = rt.t + 0.5;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget) continue;
    const p = rt.player.u;
    const foe = u.target?.alive && !u.target.noTarget && !u.target.fleeing ? u.target : p;
    if (!foe.alive || foe.team === u.team || foe.noTarget || dist(u.pos, foe.pos) > 10 ||
        Math.abs(u.pos.y - foe.pos.y) > 2 || rt.army.wallBetween(u.pos, u.team, foe.pos)) continue;
    const arrive = g.onArrive;
    g.onArrive = null;
    arrive(g);
    return;
  }
}
// 六割以上を退けた後、持ち場を一分間押さえれば残兵は退く。
// 健在の隊・寄り道中の時刻では進めず、岩や陣幕の裏の数人を探し続けさせない。
function pressedOut(F, left, total, dt) {
  if (F.fieldAt !== F.stage || !total || left > total * 0.4) F.pressT = 0;
  else F.pressT = (F.pressT || 0) + dt;
  F.pressLeft = left;
  return F.pressT >= 60;
}
// 旗と胴の紋（mon）はその家の物だけ（AQ4・AV5。家の表に無い旗は、紋が織田の木瓜に戻るので mon も渡す）
const fl = (list, flag) => list.map((s) => ({ ...s, o: { flag, mon: (s.o && s.o.flag) || flag, ...(s.o || {}) } }));
const ak = (list) => list.map((s) => ({ ...s, o: { flag: AK.flag, mon: AK.flag, armor: AK.armor, ...(s.o || {}) } }));
// 一つの備（槍・鉄砲・弓・侍の割合。kaito の兵の割合に寄せる）
const knot = (n, extra = []) => [...extra, { type: 'ashigaru', n: Math.ceil(n * 0.55), o: { flagScale: 1 } }, { type: 'gun', n: Math.max(1, Math.round(n * 0.18)) },
  { type: 'bow', n: Math.max(1, Math.round(n * 0.08)) }, { type: 'samurai', n: Math.max(1, Math.round(n * 0.19)) }];
// 円明寺川の筋の z（x で引く）。川を越えたかを見る
function riverZ(x) {
  const L = ENMYOJI;
  if (x <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [x0, z0] = L[i - 1], [x1, z1] = L[i]; return z0 + (z1 - z0) * (x - x0) / (x1 - x0); }
  return L[L.length - 1][1];
}

// 勝竜寺城の前（光秀の退く先）：狭間の板塀・冠木門・櫓・幟。細川藤孝が直した平城で、陣の丸太柵ではない（学び 三）。当たりは塀
function shoryujiFront(...a) { return drainSteps(shoryujiFrontK(...a)); }
function* shoryujiFrontK(rt) {
  const W = rt.world, x = SHORYUJI.x, z = SHORYUJI.z;
  rt.scene.add(kabukimon(W, x, z, 6, 0));
  //   1571 年の改修で石垣と瓦を使った早い城（国交省の多言語解説・長岡京市）。塀の足もとに腰の石垣
  for (const seg of [[x - 30, z, x - 4, z], [x + 4, z, x + 30, z]]) {
    yield 1; rt.scene.add(ishigaki(W, [[seg[0], seg[1] + 0.5], [seg[2], seg[3] + 0.5]], { out: -1, top: 1.2, minH: 1.2, maxH: 2, sink: 0.4 }));
    rt.scene.add((yield* castleBoardFenceK(W, seg, { h: 2.6, samaStep: 1.5 })));
    Object.assign(solidSeg(...seg, 0.2), { missileH: 2.6, missileType: 'wood' });
  }
  rt.scene.add(yagura(W, x - 18, z - 7, { mon: 'akechi', team: 1 }));
  rt.scene.add(yagura(W, x + 18, z - 7, { mon: 'akechi', team: 1 }));
}
// 11/6 fixc0328（kaito 九1・九3・十1・十二1）：右上は①〜⑤を最初から全部並べ、済んだ物に印（hud_goals の札）。両軍の今の兵の数の棒も上に常に出す。
//   見える敵は一人残らず頭上に大きな赤い▼（共通の印は近い四人まで）。有岡・越前と同じ作り。時の字は出さない。
const YAM_BOARD_CSS = `
/* 大返しでは明智との決戦の人数を重ねない。山崎では一覧の中に数と棒を収める。 */
html:root body #hud#hud#hud#hud.yam-prelude #armybar#armybar#armybar:not([hidden]) { display:none !important; }
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog .pg-dots { display:none !important; }
/* K690（11/28 クラウド山崎）：「大返しを飛ばす」は共通の mission-only・field-clean に隠され、序の間に一度も見えていなかった。序の間だけ必ず出す */
html:root body #hud#hud#hud#hud.yam-prelude #battle-notices#battle-notices:has(> #skiphint:not([hidden])) { display:block !important; visibility:visible !important; }
html:root body #hud#hud#hud#hud.yam-prelude #skiphint#skiphint#skiphint:not([hidden]) { display:flex !important; visibility:visible !important; opacity:1 !important; pointer-events:auto !important; z-index:30; }
html.touch body #hud#hud#hud#hud.yam-prelude #skiphint#skiphint#skiphint:not([hidden]) { position:fixed !important; left:auto !important; transform:none !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; top:calc(236px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important; width:auto !important; max-width:240px; min-height:44px; padding:0 14px; background:rgba(20,16,10,.86); border:1px solid #c9a24a; border-radius:8px; font-size:15px; color:#fff; }
/* 11/18 検品（iMac n-hetsugi）：序の札だけ形が違い、行き先の印が小さな点で浮いた。本戦の目標の札と同じ箱・同じ赤い四角の印・左揃えにそろえる */
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box; text-align:left !important;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog .pg-st { display:flex !important; flex-direction:row !important; align-items:flex-start !important; justify-content:flex-start !important; gap:10px; }
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog .pg-st > b { display:none !important; }
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog .pg-st > span { text-align:left !important; color:#fff !important; }
html:root body #hud#hud#hud.yam-prelude #h-prog#h-prog .pg-st::before {
 content:""; flex:none; width:16px; height:16px; margin-top:3px; box-sizing:border-box; border:2px solid #ff5a46; border-radius:2px;
 box-shadow:0 0 6px rgba(255,70,50,.8); background:radial-gradient(circle, #ff5a46 0 3px, transparent 3.5px);
}
html:root body #hud#hud#hud.yam-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog #armybar#armybar .gauge.one {
 display:block !important; grid-column:1 / -1; width:100%;
}
html:root body #hud#hud#hud.yam-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.yam-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em.tm) { display:none !important; }
@media (max-height:500px) {
 html:root body #hud#hud#hud.yam-goals #h-prog#h-prog.goal-mode {
  max-height:45svh; overflow-y:auto; overscroll-behavior:contain; pointer-events:auto;
 }
}`;
function yamGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  // 最初の表示更新より前も序の扱いにし、決戦の人数と任務札を重ねない。
  const pre = !rt.flags.stage;
  hud.root.classList.toggle('yam-goals', !pre);
  hud.root.classList.toggle('yam-prelude', pre);
  if (pre && hud.prog) hud.prog.classList.remove('goal-mode');
  const style = document.createElement('style');
  style.textContent = YAM_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress, goalsList = rt.def.goalsList;
  let shownStage = null;
  hud.progress = function (battle) {
    // 序（備中の本陣と大返し）の間は山崎の目標の並びと両軍の数を出さない（その幕の一行だけ）
    const pre = battle === rt && !rt.flags.stage;
    // 12/09 クラウドし（根5・okashii_1000 の812）：序の間は帯の札で、決戦（271秒）から箱の札に替わり形が変わっていた。
    //   序の間も同じ箱の形にし、行はその幕の一行だけ（番号なし・人数は yam-prelude で隠す。本能寺の goalsHeadOnly と同じ作り・?k5keep=0 で前の帯）
    const keep = pre && !/[?&]k5keep=0/.test(location.search);
    hud.root.classList.toggle('yam-goals', !pre || keep);
    hud.root.classList.toggle('yam-prelude', pre);
    if (pre && !keep && this.prog) this.prog.classList.remove('goal-mode');
    if (battle === rt) {
      rt.def.goalsAllRows = !pre;
      rt.def.goalsHeadOnly = keep ? () => true : undefined;
      // 共通の戦の札は goalsAllRows が偽でも一覧を描く。序では一覧そのものを止める。
      rt.def.goalsList = pre && !keep ? false : goalsList;
    }
    const out = progress.call(this, battle);
    if (keep && this.prog && !rt.over) goalsTick(this.prog, rt, null, true);
    if (battle === rt && this.prog && !rt.over && !pre) {
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
      // 小さい横画面でも、段が変わった時は今の務めを札の内へ戻す。
      if (shownStage !== rt.flags.stage) {
        shownStage = rt.flags.stage;
        const row = this.prog.querySelector?.('.pg-goals li.now');
        if (row && this.prog.scrollHeight > this.prog.clientHeight) {
          const box = this.prog.getBoundingClientRect(), item = row.getBoundingClientRect();
          if (item.bottom > box.bottom) this.prog.scrollTop += item.bottom - box.bottom + 9;
          else if (item.top < box.top) this.prog.scrollTop -= box.top - item.top + 8;
        }
      }
    }
    return out;
  };
  // 敵全員の▼は共通の field_signs が付ける。山崎だけ重ねて描かない。
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.progress = progress;
    rt.def.goalsList = goalsList;
    rt.def.goalsAllRows = true;
    rt.def.goalsHeadOnly = undefined;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('yam-goals', 'yam-prelude'); style.remove();
    return dispose.call(this);
  };
}

// 旗を一本ずつ倒す（倒れた旗は野に残る。追撃の時に見える）
function dropFlags(rt, list, gap) {
  const F = rt.flags, order = F.stageOrder;
  (list || []).forEach((f, i) => rt.after(i * gap, () => {
    if (rt.flags !== F || F.stageOrder !== order || rt.over || rt.retryOpen || !rt.player.u.alive || !f || f.userData.down) return;
    f.userData.down = true;
    // 竿だけを横へ倒すと布の幅が縦に残り、板が地面に刺さる。布の面ごと地面へ寝かせる。
    const W = rt.world, x = f.position.x, z = f.position.z;
    const dx = (W.heightAt(x + 1, z) - W.heightAt(x - 1, z)) / 2;
    const dz = (W.heightAt(x, z + 1) - W.heightAt(x, z - 1)) / 2;
    f.rotation.x = Math.atan2(-1, -dz);
    f.rotation.y = Math.atan2(-dx, Math.hypot(1, dz));
    f.rotation.z = (i % 2 ? 1 : -1) * 0.4;
    f.position.y = W.heightAt(x, z) + 0.12;
  }));
}

// 本陣の旗本（陣幕の中と前）。動かず、前に出ない。大将は討てない
function honjinGuard(rt, team, at, facing, name, lead, flag, n, horse = false, extra = null) {
  const mk = team ? enemyGroup : allyGroup;
  const g = mk(rt, { name, anchor: { ...at }, facing, width: 10, formation: 'line', aggro: 4, seekRange: 8, order: 'hold', fixed: true, noRout: true, morale: 99, ...(team ? { faction: 'akechi' } : { fullStrength: true }), ...(extra || {}) },
    (team ? ak : (l) => fl(l, flag))([{ type: 'busho', n: 1, o: team ? { name: lead, mustLive: true, horse } : { name: lead, invuln: true, horse } }, { type: 'samurai', n: Math.round(n * 0.45), o: { keep: true } },
      { type: 'ashigaru', n: Math.round(n * 0.35), o: { flagScale: 1, keep: true } }, { type: 'gun', n: Math.round(n * 0.2), o: { keep: true } }]));
  g.honjin = true;
  g.stay = true;   // 敵の采配（ai.js）や目標の敵寄せ（goal_foe.js）に前へ呼ばれない（光秀が最前へ歩いて来ていた）
  // 11/21 kaito（山崎）：「明智光秀と本陣の兵に攻撃できず戦が終わらない」→明智の旗本と光秀は斬れる（光秀は史実で落ち延びるので mustLive：刃で倒れず、傷を負って退く）。羽柴の旗本は今まで通り討てない
  if (!team) for (const u of g.units) { u.invuln = true; u.noTarget = true; }
  return g;
}
// 12/19 04:20 UTC クラウド 山崎の持ち主（重さ・全アカウント最優先）：_f19_hikkakari（描かず・iPhone 横の真似）404.7秒の暗転の配置の頭で
//   秀吉の旗本（十六人）を一コマで組み 42ms（D.deployStep）→光秀の旗本と同じく名の将だけその場、残りは一コマ二人ずつ（queue 'rest'）。
//   旗本の兵の討たれず・狙われずは組み終わり（onFull）で残りの兵にも付ける（配置は暗転の内・敵は遠い）。?apx ymHideQ0 で前
function hideGuard(rt, YQ) {
  if (!YQ.queue || (typeof window !== 'undefined' && window.__apx?.ymHideQ0)) return honjinGuard(rt, 0, { x: HIDE.x, z: HIDE.z - 6 }, Math.PI, '秀吉の旗本', '羽柴秀吉', HA, 16);
  return honjinGuard(rt, 0, { x: HIDE.x, z: HIDE.z - 6 }, Math.PI, '秀吉の旗本', '羽柴秀吉', HA, 16, false,
    { ...YQ, onFull: (g) => { for (const u of g.units) { u.invuln = true; u.noTarget = true; } } });
}

// 12/19 15:40 UTC クラウド 山崎の持ち主（act bot --mobile 471秒★★9回『敵の兵 5人が遠景の大軍 #0 の中 (-90,20)』＝描かずの照らしで #0 は高山右近の隊に結んだ後ろの列。
//   共通の列の見張り（army_depth_view.js tailPush）は行き先（v.lx）の箱だけを見るので、列が行き先へ歩く途中の今いる所へ回り込んだ明智の兵が入っても隠れなかった）：
//   見えている列の今いる所（束の真ん中に A.off を足した所）の箱に相手の本物の兵が二人を越えて居れば一度隠す（共通の見張りが空いた行き先に組み直す）。山崎だけ・?apx ymTailFoe0 で前
const _tfV = new THREE.Vector3(), _tf = { n: 0, x: 0, z: 0, r2: 0, team: 0, bg: null };
const _tfVisit = (u) => { if (u.alive && !u.gone && !u.fleeing && u.team !== _tf.team && u.type !== 'dummy' && u.type !== 'porter' && (u.pos.x - _tf.x) ** 2 + (u.pos.z - _tf.z) ** 2 < _tf.r2) _tf.n++; };
function tailFoeHide(rt) {
  const T = rt.flags.depth?.tails, R = rt.army; if (!T || !R?.forNear || (typeof window !== 'undefined' && window.__apx?.ymTailFoe0)) return;
  for (const v of T) {
    // 12/19 17:25 UTC クラウド 山崎の持ち主（#9 の揺れ：描かずの照らし 560〜700秒で秀吉の旗本の後ろの列が、本陣の後ろに集まる味方の本物の兵で
    //   共通の横ずらし ±30m を八秒ごとに左右へ繰り返し、そのたびに味方の上を歩いて横切った）：備の noSide（depth.js）の列は横ずらしを常に 0 に留める
    //   （depth.js の tailBack で本陣の真後ろの集まり場から二十五m 下げてある）。山崎だけ・?apx ymNoSide0 で前
    if (v.s?.o?.noSide && !v._nsLock && !(typeof window !== 'undefined' && window.__apx?.ymNoSide0)) { v._nsLock = true; v.side = 0; Object.defineProperty(v, 'side', { get: () => 0, set() {}, configurable: true }); }
    // 12/20 01:45 UTC クラウド 山崎の持ち主（act bot --mobile 431秒★★8回『味方 4〜6人が遠景の大軍 #9 (-46,180) の中』＝描かずの照らし（scratchpad tp.mjs・395〜440秒）で
    //   #9 は秀吉の旗本の後ろの列。軍議の明けの暗転で旗本がまだ組まれていない間（結び先なし）は列が備の元の所 (-46,179)＝本陣の前の味方の通り道に立ち、
    //   組み始め（一人〜三十人・真ん中が持ち場から四十m 離れた所から寄る）の三十秒は列が (-126,294)→(-64,216) と滑った）：
    //   noSide の列は、結んだ旗本が八人そろい本陣の前（HIDE の六m 前）の十二m 内に寄るまで隠す（共通の occT に乗せる）。山崎だけ・?apx ymTailBind0 で前
    if (v._nsLock && !(typeof window !== 'undefined' && window.__apx?.ymTailBind0)) {
      const bg = v.s.o.bind?.(rt); let n = 0; if (bg?.units) for (const u of bg.units) if (u.alive && !u.gone) n++;
      const c = n >= 8 && bg.center?.(), a = { x: HIDE.x, z: HIDE.z - 6 };
      if (!('_ymHold' in v)) { let o = v.occT || 0; v._ymHold = false; Object.defineProperty(v, 'occT', { get() { return this._ymHold ? 1e9 : o; }, set(x) { o = x; }, configurable: true }); }
      v._ymHold = !c || Math.hypot(c.x - a.x, c.z - a.z) > 12;
      if (v._ymHold) { if (v.g?.visible) v.g.visible = false; continue; }
    }
    const g = v.g, A = g?.army; if (!g.visible || !A?.off || !g.localToWorld) continue;
    const w = g.localToWorld(_tfV.set(A.off.x + (A.cx || 0), 0, A.off.z + (A.cz || 0)));
    const r = (v.wide || 20) * 0.5 + 2; _tf.n = 0; _tf.x = w.x; _tf.z = w.z; _tf.r2 = r * r; _tf.team = v.team;
    R.forNear(w.x, w.z, r, _tfVisit);
    if (_tf.n > 2) g.visible = false;
    // 同（noSide の列）：本陣の後ろを抜ける味方の本物の兵（結んだ旗本の外）が三人を越えて列の中に居れば、横でなく後ろへ八m ずつ下げ八秒は戻さない（共通の push・pushHold に乗せる）
    else if (v._nsLock && (v.push || 0) < 32) {
      const bg = v.s.o.bind?.(rt); _tf.n = 0; _tf.team = 1 - v.team; _tf.bg = bg && bg.units ? bg : null;
      R.forNear(w.x, w.z, r, _tfOwn);
      // 12/26 10:55 UTC クラウド 山崎の持ち主（act bot 1029 の 476秒★『味方の兵 5人が遠景の大軍 #1 (-57,174) の中』＝本陣の後ろの noSide の列。_tfOwn は結んだ旗本を数えず、
      //   ymTailOwn（結んだ隊の三人越え）は noSide の列に掛からなかった）：結んだ旗本が三人を越えて列の中に居ても同じく後ろへ下げる（?apx ymTailNsB0 で前）
      if (_tf.bg && !(typeof window !== 'undefined' && window.__apx?.ymTailNsB0)) for (const u of _tf.bg.units) if (u.alive && !u.gone && (u.pos.x - w.x) ** 2 + (u.pos.z - w.z) ** 2 < _tf.r2) _tf.n++;
      if (_tf.n > 3) { v.push = Math.min(32, (v.push || 0) + 8); v.pushHold = 8; }
    }
    // 12/25 12:40 UTC クラウド 山崎の持ち主（act bot 1218 の 621秒★『戦う兵が遠景の大軍 #17・#3 の中』・描かずの照らしで列の中に居たのは結んだ本物の隊そのもの＝池田 9人・秀長 10人が百秒ずっと）：
    //   共通の tailPush は結んだ隊を数えない。結んだ隊が四人を越えて列の中に入ったら、列を四m ずつ後ろへ下げ、戦の間は戻さない（戻すと下げる・戻るの揺れになる・三十二m まで）。山崎だけ・?apx ymTailOwn0 で前
    else if (!v._nsLock && !(typeof window !== 'undefined' && window.__apx?.ymTailOwn0)) {
      const bg = v.s?.o?.bind?.(rt);
      if (bg?.units) {
        let n = 0; for (const u of bg.units) if (u.alive && !u.gone && (u.pos.x - w.x) ** 2 + (u.pos.z - w.z) ** 2 < _tf.r2) n++;
        // 12/26 01:40 UTC クラウド 山崎の持ち主（act bot 0117 の 476秒★『味方の兵 4人が遠景の大軍 #1 (-112,-6) の中』三回＝四人ちょうどは n>4 に掛からなかった）：三人から下げる（?apx ymTailOwn4 で前）
        if (n > ((typeof window !== 'undefined' && window.__apx?.ymTailOwn4) ? 4 : 2)) v._ymOwnP = Math.min(32, (v._ymOwnP || 0) + 4);
      }
      // 12/26 07:10 UTC クラウド 山崎の持ち主（act bot 0629 の 592秒★『戦う兵が遠景の大軍 #4 (-2,-34) の中』三回＝描かずの照らし（_t01_far.mjs）で #4 は堀秀政の隊の後ろの列。
      //   中に居たのは近づいて替わった味方の『備の兵』・大返しの足軽（結んだ堀の隊の外）と敵一人で、敵の三人越え・結んだ隊の三人越えのどちらにも掛からなかった）：
      //   結んだ隊の外の本物の兵（敵味方とも）が三人を越えて列の中に居ても、同じく四m ずつ後ろへ下げる（隠さない＝見えている列を消さない）。山崎だけ・?apx ymTailAny0 で前
      if (!(typeof window !== 'undefined' && window.__apx?.ymTailAny0)) {
        _tf.n = 0; _tf.bg = bg && bg.units ? bg : null; R.forNear(w.x, w.z, r, _tfAny);
        if (_tf.n > 3) v._ymOwnP = Math.min(32, (v._ymOwnP || 0) + 4);
      }
      if (v._ymOwnP) { v.push = Math.max(v.push || 0, v._ymOwnP); v.pushHold = Math.max(v.pushHold || 0, 8); }
    }
  }
}
const _tfAny = (u) => { if (u.alive && !u.gone && !u.fleeing && u.group !== _tf.bg && u.type !== 'dummy' && u.type !== 'porter' && (u.pos.x - _tf.x) ** 2 + (u.pos.z - _tf.z) ** 2 < _tf.r2) _tf.n++; };
const _tfOwn = (u) => { if (u.alive && !u.gone && !u.fleeing && u.team !== _tf.team && u.group !== _tf.bg && u.type !== 'dummy' && u.type !== 'porter' && (u.pos.x - _tf.x) ** 2 + (u.pos.z - _tf.z) ** 2 < _tf.r2) _tf.n++; };

const t01_yamazaki = {
  quietArmyCalls: true,   // 11/17 K358 iMac n-k15：中央の「味方が総崩れ」「敵が横から回り込む」「味方が追撃に移った」を出さない（場面が変わって味方の数が落ちた時に崩れと出た・字の札は出さない決まり）
  spawn: { x: START.x, z: START.z, heading: Math.PI },
  // K474（kaito 11/20 夕「全部の戦を進軍から始める」）：大返しの列の後尾として、本陣の前の街道を南の端の手前（z190・11/21：z198 だと後ろの組が枠 210 の外 (-60,211) に出た）から北へ上って START に着く。
  //   自動の道（72m 下がる）は戦場の枠（210）の外に出て引けなかった。北の先に天王山の麓と明智の陣が見える
  marchIn: { road: [[-20 * WD, 190 * WD], [-21 * WD, 175 * WD], [-22 * WD, 160 * WD]], name: '大返しの列の後尾', facing: Math.PI },
  prelude: 4,
  compactIntro: true,
  introText: () => '六月三日の夜。備中高松の羽柴の陣へ、京から馬が駆け込む。十日の後、山崎で明智と決戦。',
  // 始まりの札は戦の名・年・味方対敵（数）・二三行だけ（kaito 五4・十二1）
  introSides: { a: '羽柴 四万', b: '明智 一万六千' },
  introPeople: [],
  // 右上は今の目標を番号付きで（「味方の旗へ」「見えぬ敵の陣を物見する」に替えない。kaito 三1・十1）
  missionHeading: (rt) => { const F = rt.flags; if (!F.stage) return F.pro && F.oStep !== 0 ? NUM[F.pro - 1] + (F.pro === 3 && F.oStep >= 4 && Ogaeshi.COUNCIL_TEXT ? Ogaeshi.COUNCIL_TEXT[F.proInner ? 1 : 0] : F.pro === 3 && F.oStep >= 2 && Ogaeshi.HILL_TEXT ? Ogaeshi.HILL_TEXT : Ogaeshi.TEXT[F.pro]) : F.proLake ? '岸から、水の上の舟を見届ける' : '備中高松の羽柴本陣で京の急報を受ける'; const n = Math.min(LAST, Math.max(1, F.stage)); return NUM[n - 1] + TEXT[n]; },
  // 倒れた札に案内の字（「味方のそばで戦おう」）を添えない（kaito 五1）
  retryAdvice: () => ' ',
  // 途中の共通の見出し（「一騎打ち」「敵将が倒れた」「敵の隊が崩れた」）は説明の字なので出さない（五1。11/6 の流しで一つの戦に四つ出た）
  bannerAllowed: (rt, t) => t !== '一騎打ち' && t !== '敵将が倒れた' && t !== '敵の隊が崩れた',
  missionSingleLine: true,
  expectMin: 15,              // 進み具合の棒は十五分で（15分の七段・11/8 夜）
  // 12/12 06:20 UTC クラウド 山崎の持ち主（K564）：乱戦の起こし（備の兵）が 250 まで埋め、筋書きの組（堀・斎藤・後手・暗転の配置）が立つと 275〜303 に越えた→携帯は起こしを 230 まで（二十人の空き）。パソコンは今まで通り
  wakeRoom: isTouch ? 230 : undefined,
  realCap: isTouch ? 250 : 340 + fujinRealN('t01_yamazaki'),   // 11/29 stall_kick 係（K659）：携帯は 270→250（k564_mem_mobile の 60秒で本物の兵 304＝上限越え。全戦の携帯の物差し 250 に合わせる）
  //   （前は携帯 270）11/19 K338：本物の兵の上限を天王寺・岡山と同じに（既定250。本人の40m 内が足軽10人と薄かった＝11/18 写真 kamon_38）
  // 11/21 クラウド持ち主（K564 落ちない・重くない）：携帯で、布陣の後備え（川の南の野の塊 28）が段1のうちに皆起きて本人のまわりへ寄り、
  //   本物の兵が 457 人（上限 270）・1コマ 15〜16ms（前は 11ms 台）になっていた。携帯は生きた兵が上限＋30 を越える間は新しく起こさず、
  //   持ち場で待たせる（idle_far で休み、遠景の束で姿は残る）。討たれて減ればまた近い塊から起きる（fujin_wake.js の def.fujinWakeHold）
  fujinWakeHold: (rt, g) => {
    if (!isTouch) return false;
    const F = rt.flags;
    if (!(F.stage >= 1) || rt.t - (F.st0 || 0) < 12) return true;   // 大返しの道行き（段の前）と、本戦の両軍が立つ（段1 の七秒後）までは後ろの野の塊は持ち場で待つ
    if (F._ymLiveT !== rt.t) { F._ymLiveT = rt.t; let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && (!u.idleSkip || !(typeof window !== 'undefined' && window.__apx?.ymWakeOver0))) n++; F._ymLive = n; }   // 休む兵（遠景の束）は数えない→12/12 K564：数える（ymMemTrim・takatoMemCap と同じ物差し。数えないと起きた塊で 300 に越えた）
    if (F._ymLive >= realCapOf(rt.def)) return true;   // 11/28 K564：上限（携帯 270）で止める（前は 300・ymMemTrim と同じ物差し）
    // 12/12 06:20 UTC クラウド 山崎の持ち主（K564）：一秒ごとの数えで、上限の手前（240 前後）で二十四人の塊が起き 264〜279 に越え、
    //   ymMemTrim が外すまで三十秒近く上限の外に居た（245・302・319秒）→起こした後に上限を越える塊は待たせる（__apx.ymWakeOver0 で前）
    if (F._ymLive + (g?.count || 0) > realCapOf(rt.def) && !(typeof window !== 'undefined' && window.__apx?.ymWakeOver0)) return true;
    F._ymLive += g?.count || 0;   // 同じ回で起こす塊の分も数える（一度に皆起こさない）
    return false;
  },
  // 12/12 08:50 UTC クラウド 山崎の持ち主（全アカウント最優先の重さ）：_f19_hikkakari（描かず・iPhone 横の真似）で序の2.0秒に 175ms の一コマ＝
  //   大返しの備中の場なのに、山崎の広い戦場の行（wide_field 十人を一コマで組み 86ms）と布陣の表の『高山右近の先鋒』（35ms）が立っていた。
  //   山崎の兵は大返しの間は見えない（暗転の配置 deploySteps で並ぶ）→配置が済むまで両方を止める（済めば fujin_place の一コマの枠・
  //   wide_field の二人ずつの組みで少しずつ立つ）。?apx ymRowHold0 で前
  fujinRowHold: (rt) => !rt.flags.deployed && !(typeof window !== 'undefined' && window.__apx?.ymRowHold0),
  wideRowOk: (rt) => !!rt.flags.deployed || (typeof window !== 'undefined' && !!window.__apx?.ymRowHold0),
  // 12/12 F44（司令塔の振り・関所の不通を戻す）：上の止めは兵の行だけ。大きな地図の布陣図の駒は止めない（止めた行も薄い駒で出す・hud_map.js）
  fujinHoldOnMap: true,
  //   陣立ての表の備（depth_real：織田信孝・黒田官兵衛・中村一氏の備＝1.2・2.2秒に 16〜20ms ずつ・2.2秒のコマ 50ms）も同じく配置まで立てない
  depthReal: (rt) => !!rt.flags.deployed || (typeof window !== 'undefined' && !!window.__apx?.ymRowHold0),
  depth: T01_DEPTH,           // 軍勢の厚み・陣立て（t01_yamazaki/depth.js・docs/army_depth_howto.md）
  lethal: { max: 4, firstAt: 90, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md）。実在の将は討たない
  fearKind: { kind: 'river_crossing', note: '雨の湿地で川を渡り、敵の横を突く', w: { losses: 1.2, flank: 1.4 }, line: '川を背にしては退けぬぞ！' },
  goalsAllRows: true,         // 最初から目標の並びと達成印を出す（critic60 九1・十1）
  goalsKeepCompleted: true,   // 勝ちの締めでも達成印を残し、最後の務めの一行へ戻さない。
  goalsVisibleRows: 5,        // 七段の順は保ち、携帯には今の五つを出す（三 目標）。
  goalCountLabel: '退けた兵 ', // 討死だけでなく敗走も数える。何人中何人かを示す。
  hideGuideSteps: true,
  noCouriers: true,
  // 11/29 クラウド山崎の持ち主（K175・act bot --mobile の「先陣の陣の印で六秒なにも起きない★★」の元）：先陣の陣（JOIN）は右近から十七 m。
  //   十二 m より遠い右近の声は使番に回され、届く時に二十五 m 内なので捨てられ、着いた時の声が黙っていた→二十五 m 内は直に聞こえる
  // 11/30 kaito2 毎時（act bot --mobile 385秒★★ がまた出た）：印の縁（十 m）に立つと右近（陣から十七 m・馬で動く）まで二十七 m を越え、また使番に回って黙った→四十 m
  speechNear: 40,
  // 11/30 kaito2 毎時：bot の「着いて六秒なにも起きない」の記録に、段1 の様子を添える（遊びは変えない）
  arriveNote: (rt) => { const F = rt.flags, P = rt.player.u.pos, n = (g) => (g?.units || []).filter((u) => u.alive && !u.gone && !u.fleeing).length;
    const nearE = rt.army.nearestEnemy?.(rt.player.u, 80); return `段${F.stage}・m${F.mStep}・陣${Math.round(Math.hypot(P.x + 30, P.z - 30))}m・物見${n(F.scouts)}伏${n(F.ambush)}小組${n(F.skirm)}・敵近${nearE ? Math.round(Math.hypot(nearE.pos.x - P.x, nearE.pos.z - P.z)) : '-'}m・押${Math.round(F.mHoldAny || 0)}/${Math.round(F.mSkHoldT || 0)}・待${Math.round(F.mJoinWait || 0)}・言${F.mArrSaid ? 1 : 0}${F.mArrN || 0}・t${Math.round(rt.t)}・st${Math.round(F.st0 || 0)}・着t${Math.round(F.mArrT || 0)}・急t${Math.round(F.mLullSayT || 0)}・寄${Math.round(F.mLullT || 0)}・右${(() => { const u = rt.army.units.find((q) => q.name && /高山右近$/.test(q.name)); return !u ? 'なし' : !u.alive || u.fled || u.gone ? '×' : Math.round(Math.hypot(u.pos.x - P.x, u.pos.z - P.z)) + 'm'; })()}`; },
  noTaisho: true,
  // 中国大返し（三〜四分）と山崎（十五分）、勝報の余韻までを含める。
  pacingCap: 1320,
  pacingWait: (rt) => !!rt.flags.pStep || !!rt.flags.ending,
  reserveFrom: 30,            // 待つ備を早めに立てて90秒の陣の厚みを足す（クラウドけ 11/13）
  // 12/05 クラウド 山崎の持ち主（act bot 678秒★★『味方の新手』12人が淀川の中 (114,-59) に一点に重なり止まった）：待つ備・新手の置き場を淀川の西の岸から十四m 内側へ
  reserveBound: (p) => (p && p.x > yodoX(p.z) - 25 ? { ...p, x: yodoX(p.z) - 25 } : p),
  // 12/19 12:15 UTC クラウド 山崎の持ち主（act bot --mobile 1046 bot2 の★★『兵が戦場の外に出た』12回・味方の足軽 (47,342)）：前を埋める味方の新手（depth_reserve frontFill）は
  //   見えない所 q に生まれ持ち場 p を anchor に持つので、端の後詰の群れへ移す時（spawn_hide.js）に『群れ＋(q−p)』へずれ、z 250〜336 の端に出ていた（_t01_ffwho の照らし：
  //   (28,-144) に生まれ (-60,191) へ移された）。伏見・道明寺・小田原と同じ f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
  f11Edge: true,
  // 大返し・先陣への合流は決めた小競り合いだけ。総崩れの後は殿と門の守りだけを追う。
  // 共通の新手が行軍へ割り込み、退いた明智の二陣を追撃のたびに作り直すのを防ぐ。
  reserveFold: (rt) => !(rt.flags.stage >= 2 && rt.flags.stage <= 5),
  noFrontFill: true,
  goalSignOnly: true,         // 行き先は頭上の金の▼一つだけ（持ち場の旗・輪・地面の矢印を重ねない）
  goalSignNoEdge: true,       // 見えない行き先の印を画面の縁へ貼り付けない
  noLeaderFollow: true,
  noHatamotoMass: true,       // 将の後ろの軽い作りの備も置かない（近づける所に見せかけの兵を置かない。AA・AF）       // 印は行き先の一つだけ（青い『ついていく相手』の印を出さない。AL・AV15）          // 作り物の乱戦を足さない（AA・AR7）
  frontlineDensity: false,    // 小勢を足さない（本物の兵の枠を段の備に残す）
  // K781（kaito 12/06「見渡すと左右にあまりいない・局地だけの再現は良くない」・12/07 クラウドか）：左右の翼は布陣図 docs/fujin/t01_yamazaki.md の
  //   円明寺川を挟んで斬り合った家＝羽柴は中川・高山・池田・加藤・堀・秀長・黒田（天王山）、明智は斎藤利三・伊勢貞興・松田・並河・津田。
  //   秀吉の旗本・丹羽・信孝・中村・堀尾の後詰と、光秀の御坊塚の旗本・溝尾・勝竜寺の留守はこの夕は寄せていない（二線・奥に立つだけ）。
  //   前は中国大返しの道行き（段の前）から南の野に斬り合いが立ち、翼に「毛利の使い」「羽柴の本陣」が出ていた→本戦（段1）から
  sayu: {
    on: (rt) => rt.flags.stage >= 1,
    first: /中川|高山右近|池田恒興|池田元助|加藤光泰|堀秀政|羽柴秀長|黒田|斎藤利三|伊勢|松田政近|並河|津田信春/,
    still: (name) => /羽柴秀吉|羽柴の本陣|羽柴の陣|丹羽|信孝|中村|堀尾|毛利|伝令|安国寺|宮部|明智光秀|明智の旗本|溝尾|勝竜寺|荷駄|大返し|姫路/.test(name),
  },
  alwaysMelee: false,
  foeMarks: true,
  // 討てない光秀と旗本も敵の所属印は出す。共通処理は noTarget の兵の▼を既定で省く。
  foeMarkVisible: (_rt, u) => u.team === 1 && !!u.group?.honjin,
  nearbyAllySignLimit: 0,     // 共通の近距離の丸印も出さない（critic60 五2）。
  nameRange: 90,              // 名のある将の名は遠くからも出す（既定の十八では斎藤・津田・御牧の名が一度も見えなかった。kaito 五2・九3）
  nameTagLimit: 12,           // 既存の十二枚を使い、並河・松田などの名を近い一、二人だけの枠で消さない。
  nearAllyFlagHide: 9,        // カメラの九m内の味方の指物・幟は描かない（⑥写真 300秒：左の幟の林が画面の三分の一を塞いだ）。遠い幟の林は残す
  nameTagVisible: yamNameVisible,  // 手前の味方の塊に隠れた遠い敵将の名は出さない（上の yamNameVisible）
  nameTagsAtHead: true,       // 本人が隠れた時は名も隠し、頭から離れた宙へずらさない。
  closeCombatAssist: true,
  noWinCrane: true,
  playerTaken: 0.3,           // 羽柴が二倍以上の戦。主人公だけが十秒で倒れない（kaito 十二3）
  // 12/25 04:40 UTC クラウド 山崎の持ち主（act bot --mobile 0409 の514秒 倒れ★★：段3 の円明寺川で命五割から斎藤利三の隊の武将・侍・騎馬の刃に二十秒で削り切られた）：
  //   段の命の手当て（lowHpGuard・七割で 0.35／四割五分で 0.2）は組の本人への倍を下げるが、侍・武将・騎馬の一太刀の床（player_hurt.js）は倍を半分までしか通さず手当てが効かなかった。
  //   床の下限を四分の一に（倍が半分より小さい時だけ効く＝手当ての間だけ。天王寺砦と同じ口）。?k1225fg=0 で前
  // 12/26 06:40 UTC K1226YMC（?k1226ymc=0 で前）：段5 で命七割を切った間は、一太刀の上限にも組の本人への倍を掛ける（下限 0.4＝上限28→11 余り。0511 の789秒：倍0.2 でも一太刀26）
  hitCapGm: (rt) => { const u = rt.player?.u; return K1226YMC && rt.flags?.stage === 5 && u && u.maxHp > 0 && u.hp < u.maxHp * 0.7 ? 0.4 : 0; },
  // 12/26 09:30 UTC K1226YMA（?k1226yma=0 で前）：段5 で命四割五分を切った間は、どの組の刃でも一太刀は命の一割三分まで（act bot 0653 の825秒：命三割四分から侍の一太刀26 で三秒に0。
  //   組の倍 0.2 と上限 0.4・床 0.25 のどれも通らなかった一太刀が残った＝どの組かに依らず止める）
  meleeHitMax: (rt, src) => { const u = rt.player?.u; return K1226YMA && rt.flags?.stage === 5 && src?.team === 1 && u && u.maxHp > 0 && u.hp < u.maxHp * 0.45 ? u.maxHp * 0.13 : 0; },
  floorGmMin: (rt) => { const u = rt.player?.u; return K1225FG && u && u.maxHp > 0 && u.hp < u.maxHp * 0.7 ? 0.25 : (rt.flags?.stage === 5 && ymWinded(rt)) ? 0.25 : (K1225YMM && u && u.mobbed && rt.flags?.stage === 5) ? 0.35 : 0.5; },   // 命七割より上は前と同じ（段5 で囲まれた間だけ 0.35・K1225YMM）
  //   11/6 fixc0328：それでも①の斎藤勢・浅瀬の手前で十秒に百から一へ落ちた（共通の一太刀の下限）。一度に受ける槍は命の四割まで・一・二秒は次を通さない（越前と同じ口）
  meleeGrace: { rate: 0.05, burst: 0.4, interval: 1.2 },
  sides: { a: { name: '羽柴勢', mon: HA }, b: { name: '明智勢', mon: 'akechi', faction: 'akechi' } },
  date: () => '天正十年（1582）六月十三日　申の刻',
  // 11/19 cloud-05（歴史好きの見回り）：山崎で討死した明智方の将（『太閤記』・『兼見卿記』）。退いて場を去っても『落ち延びた』と言わない
  diedHere: ['伊勢貞興', '松田政近', '御牧兼顕', '津田信春'],
  history: '本能寺の変の十一日後、備中高松から大返しの羽柴勢およそ四万が、明智勢およそ一万六千と天王山と淀川の間の狭い野でぶつかった。雨の夕方、伊勢貞興が中川清秀の隊に襲いかかって戦が始まり、斎藤利三も円明寺川を渡って高山右近の隊を押した。堀秀政が後詰に着いて支え、天王山の手では羽柴秀長・黒田官兵衛が松田政近・並河易家と戦った。やがて池田恒興らが淀川沿いの浅瀬を渡り、津田信春の隊を破って明智の横を突いた。明智勢は総崩れとなり、御牧兼顕が殿となって討死する間に、光秀は御坊塚の本陣から勝竜寺城へ退いた。光秀は夜に城を出て坂本へ向かう途中、小栗栖で討たれた。',
  force(rt) {
    const F = rt.flags;
    // 勝ちの締め（段6）でも⑤の後の数のまま（段の表の外で一万六千に戻らない）
    const k = [0, 0, 0.05, 0.2, 0.3, 0.55, 0.8, 0.86, 0.88][Math.min(DONE, F.stage || 0)];
    return { a: 40000 - (F.ak || 0) * 30, a0: 40000, b: Math.max(1500, Math.round(16000 * (1 - k)) - (F.ek || 0) * 10), b0: 16000 }   // 11/21 kaito：本物の明智が二千超になり一人 30 だと開戦の一分で 1,500 の床へ落ちた→一人 10;
  },
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    // 行き先は段ごとに一つで動かさない（AW3・BK4）。浅瀬は渡った北の岸に一つ
    if (F.stage >= DONE) return null;
    // 序（備中の本陣と大返し）は幕ごとの行き先。本陣の場面（急報）の間も街道の口を示す
    if (!F.stage) return Ogaeshi.pin(F) || (F.pro ? null : March.JOIN);
    // 12/05 クラウド 山崎の持ち主：門が閉じた後の余韻（三十五秒）に門前の▼が残り、act bot が二回とも「行き先へ行けず（最も近くて十三m）」。
    //   門前の務めは門から十八m で始まるので、⑦の行き先の輪は十六m に・門が閉じたら行き先を消す
    if (F.stage === 7 && F.pStep) return null;
    const p = [March.JOIN, March.JOIN, HOLD, SAITO, Counter.STAND, ATSUJI, GOBO_PIN, Pursuit.GATE][F.stage || 0];
    PIN.x = p.x; PIN.z = p.z; PIN.r = F.stage === 7 ? 16 : 8;
    return PIN;
  },
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    seed: 1582,
    // ⑥悪い所3（11/18 クラウド）：霧の端が兵を描く遠さ（80m）に縛られ、天王山の裾の取り合い・御坊塚の明智の控えが乳白に消えていた。
    //   小雨の霞は残し（雨の分だけ遠さを縮める）、霧の端だけを二百m余りへ。兵を描く遠さ・数・敵の見通しは同じ
    clearAir: true,
    clearAirFar: 300,
    // 申の刻（午後四時ごろ。旧暦六月十三日＝七月二日で日の入りは七時過ぎ）の雨。夕焼けの赤い空は時刻にも雨にも合わない（critic60：④だけ空が赤い）。
    //   雨雲の下の昼過ぎの暗さ（雨は小雨 0.3 のまま）
    time: 'storm',
    // 追撃でも雨雲を保ったまま暮れる。共通の夕暮れの朱い日差し・晴れ間へ替えない（critic60 四6）。
    duskLight: { sky: 0x737d80, fog: 0x818b8e, top: 0x515d64, sun: 0xb9c4c8,
      sunI: 0.65, hemiSky: 0x9eafb5, hemiGround: 0x55534b, hemiI: 1.2,
      sunPos: [-120, 17, -24], vis: 200, cloud: 0, cover: 0.85, glowK: 0 },
    height,
    waterSlow: true,
    arrowGroupMult: true,   // 12/05 クラウド 山崎の持ち主：命が四割五分を切った時の本人への弱め（段5・6）を弓の矢にも（army_ranged.js）
    riverCross: true,
    escapeDeepWater: true,     // 淀川の深みに入った時、浅い岸へ戻れるようにする
    // 川底が平らな深みでも、西岸へ近づく一歩を許す。水深の差だけでは岸へ戻れない。
    escapeWaterStep: (x0, z0, x, z) => x0 > yodoX(z0) - 22 && x0 < yodoX(z0) + 22 && x - yodoX(z) < x0 - yodoX(z0),
    wetStart: 0.55,             // 雨の土（足が重く、土煙が立たない）
    paddy: marsh,               // 淀川寄りの沼と湿田（泥で遅くなる）
    streams: [
      { pts: ENMYOJI, w: 5, depth: 1.1, fords: [{ x: -26 * WD, w: 18 * WD }, { x: 62 * WD, w: 20 * WD }] },
      { pts: YODO, w: 22, depth: 2.6 },
      // 勝竜寺城の前の水堀（門の前だけ土橋）
      { pts: [[28 * WD, -180 * WD], [100 * WD, -180 * WD]], w: 3, depth: 1.3, fords: [{ x: 64 * WD, w: 7 * WD }] },
    ],
    paths: [[[-30 * WD, 130 * WD], [-10 * WD, 70 * WD], [-20 * WD, 14 * WD]], [[-20 * WD, 30 * WD], [30 * WD, 26 * WD], [62 * WD, 14 * WD]], [[64 * WD, -16 * WD], [40 * WD, -80 * WD], [18 * WD, -140 * WD], [64 * WD, -186 * WD]]],
    tint(x, z, h, c) {
      // 川の両岸は田と葦の湿地（暗い緑と泥）。天王山の裾は濃い草
      const d = Math.abs(z - riverZ(x));
      if (d < 20) { const k = 1 - d / 20; c.setRGB(c.r * (1 - 0.3 * k) + 0.06 * k, c.g * (1 - 0.2 * k) + 0.05 * k, c.b * (1 - 0.3 * k) + 0.02 * k); }
      // 淀川寄りの沼と湿田は、水の浮いた暗い泥と葦の色（広い草の野と見分けが付く。critic60：沼地が無い）
      const m = marsh(x, z);
      if (m > 0) { const k = Math.min(1, m * 1.1); c.setRGB(c.r * (1 - 0.45 * k) + 0.05 * k, c.g * (1 - 0.42 * k) + 0.045 * k, c.b * (1 - 0.3 * k) + 0.035 * k); }
      // 御坊塚の古墳の上は、刈らない草と笹の暗い緑のまだら（11/18 クラウド 山崎：門前の写真で塚の平らな頂が白っぽい一枚の板に見えた）
      const em = Math.hypot((x - MOUND.x) / (13 * WD), (z - MOUND.z) / (19 * WD));
      if (em < 1.12) { const k = 1 - sstep(0.85, 1.12, em), q = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.37) * Math.cos(z * 0.71 - x * 0.23); c.setRGB(c.r * (1 - 0.3 * k) + 0.01 * k * q, c.g * (1 - 0.16 * k) + 0.025 * k * q, c.b * (1 - 0.34 * k)); }
      const p = 0.5 + 0.5 * Math.sin(x * 0.06 + 1.1) * Math.cos(z * 0.05);
      c.multiplyScalar(0.74 + p * 0.2);   // 11/5 史料の雨気・夕方の暗さ
    },
    clear: (x, z) => x > -110 * WD && x < 96 * WD && z > -200 * WD && z < 172 * WD,
    trees: 260,
    tufts: 2600,
    treeDensity: (x, z) => (x < -100 * WD ? 1 : x > 120 * WD || z < -205 * WD || z > 174 * WD ? 0.6 : 0),
    fleeOut: (x, z, team) => (team === 1 ? z < -200 * WD : z > 170 * WD),
    groundHalf: Math.round(220 * WD),   // 12/15 kaito（もしもの山崎「地形の無い平らな緑一色の所にいる」）：K834 で持ち場を倍にしたのに地面の広さが 180 のままで、本人の出る所（z 218）・羽柴の陣・細川と筒井の陣が地面の外だった。地面を動ける所の外まで
    moveLim: Math.round(210 * WD),   // 二巡 11/9：勝竜寺城（z −186）と御坊塚の裏まで戦場の内に（退く明智勢が 176 の端を越えていた）
    // 11/28 15:55 UTC クラウド 山崎の持ち主（K564・15:32 の［未］①：act bot --mobile 557秒『明智の備 4 二』5人が (114,-62)＝淀川の中で重なり止まり。
    //   持ち場を西へ寄せても寄せ（fujinAdvance）・追いの行き先が川の中にあり、岸上げの後にまた川へ戻った）：
    //   西の岸にいる明智の兵の行き先が淀川の水の中（川の芯から十二m 内）なら、西の岸（芯から十三〜十六m 西）で止める（兵の数・強さ・寄せる向きは同じ）
    moveWay: (army, u, q) => {
      if (!q || u.isPlayer || u.team !== 1 || u.pos.x > yodoX(u.pos.z) + 11) return q;
      const yx = yodoX(q.z); if (q.x <= yx - 12) return q;   // 16:35：川の東の向こうの狙いへも川を渡らせない（act bot 733秒『明智の備 9 二』attack が (113,-60) で重なり）
      const w = u._yodoQ || (u._yodoQ = { x: 0, z: 0 }); w.x = yx - 13 - ((u.slot || 0) % 4) * 0.9; w.z = q.z; return w;
    },
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const F = rt.flags;
    { const T = rt._tpl || (rt._tpl = {});   // 11/19 army-07：布陣の表の備（fujin_place）が使う装束の手本。組が小さく覚えられない戦なので先に置く
      T.E = T.E || { o: { team: 1, faction: 'akechi' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
      T.A = T.A || { o: { team: 0, faction: 'oda' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] }; }
    F.stage = 0; F.ek = 0; F.ak = 0; F.ending = false; F.holdPlayer = true;
    // 序の予約を待つ間も本戦の①を出さない（通し確認：向きを変える間に目標の文が替わった）。
    F.pro = 1; F.oStep = 0;
    // 両軍の本陣（陣幕・馬印）と、中の旗本（本物の兵。前に出ない）
    // 秀吉の本陣に金の瓢箪の馬印（11/18 クラウド山崎の持ち主：羽柴の紋の陣には既定の馬印が無く、陣幕だけだった。
    //   天正十年からの千成の扱いは b_mid.js の camp と同じ。本 docs/books/nobukoro_431_08.md「秀吉の金の瓢箪の馬印」）
    yield 1; KIT.honjin(rt, HIDE.x, HIDE.z, { mon: HA, people: false, fire: false, uma: 'sennari' });
    yield 1; KIT.honjin(rt, HONJIN_A.x, HONJIN_A.z, { mon: 'akechi', people: false, fire: false });
    yield 1; yield* shoryujiFrontK(rt);
    // 中川・高山の陣の後ろの幟はその家の紋（羽柴の紋を借りない。11/18 クラウド）
    yield 1; for (const [x, z, m] of [[-80, 34, 'kurusu'], [-46, 30, 'shichiyo'], [-14, 66, HA]]) rt.scene.add(nobori(rt.world, x, z, m));
    // 天王山の裾の秀長・官兵衛の手の幟（川手の野から山の手の取り合いの場所が見える。critic60：天王山が霧の山の絵のまま）
    yield 1; F.tennoFlags = [[-112, 32, KU], [-116, 20, HA], [-108, 12, KU], [-120, 40, HA]].map(([x, z, m]) => { const f = nobori(rt.world, x, z, m); rt.scene.add(f); return f; });
    // 後ろの秀吉の本陣の幟（振り返ると陣幕と旗が見える）
    for (const [x, z] of [[HIDE.x - 12, HIDE.z - 10], [HIDE.x + 12, HIDE.z - 10], [HIDE.x, HIDE.z - 14]]) rt.scene.add(nobori(rt.world, x, z, HA));
    // 明智の旗（⑤⑥で右・左・中の順に倒れる。本能寺で味方の旗が消えたのと逆。11/10 指示書）
    const akf = (L) => L.map(([x, z]) => { const f = nobori(rt.world, x, z, AK.flag); rt.scene.add(f); return f; });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.akFlagsR = akf([[70 * WD, -64 * WD], [82 * WD, -44 * WD]]);
    F.akFlagsL = akf([[-92 * WD, -42 * WD], [-80 * WD, -58 * WD]]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.akFlagsC = akf([[-10 * WD, -50 * WD], [4 * WD, -82 * WD], [10 * WD, -130 * WD], [30 * WD, -130 * WD]]);
    // 自分の備（主人公が連れる隊。大返しから山崎まで脇に付いて動く。11/10 指示書：主人公は備大将で自分の部隊を連れている）
    yield 1; F.ikeda = yield* allyGroupK(rt, { name: '我が備', anchor: { x: START.x + 4, z: START.z + 6 }, facing: Math.PI, width: 10, formation: 'line', aggro: 12, morale: 95, noRout: true, fullStrength: true, speed: 5, dmgMult: 0.45 },
      fl(knot(22), HA));
    yield 1; yield* Ogaeshi.propsK(rt);
    yield 1; yield* Ogaeshi.prewarmK(rt, this.ctx(rt));
    // 12/12 クラウド 山崎の持ち主（重さ・全アカウント最優先：_f19 描かず・iPhone 横の真似で 63.2秒に知らせの使番の騎馬を一騎作り 52ms＝馬と母衣の初めての作り）：
    //   支度で使番を作り置く（denrei.js prewarmRunner・設楽原・諏訪原と同じ）。家は使番の既定 'oda' と自分の隊の家。?k1212ymr=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212ymr=0/.test(location.search))) try {
      prewarmRunner(rt, 0, 'oda', 2);   // 二騎目：先の知らせが一騎目を使う流しがあった（63.2秒 58ms が残った）
      const pf = rt.player?.group?.faction; yield 1; if (pf && pf !== 'oda') prewarmRunner(rt, 0, pf, 1);
    } catch (e) { /* 出る時に作る */ }
    for (const n of KNOWN) revealName(rt, n);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yamGoalBoard(rt);
    // 勝ち（段 6）の後は、この戦の締め（勝ち鬨と言葉の十六秒半の後）だけで結果へ。殿の将を討った等の共通の勝ちで先に締めない
    const fin0 = rt.finish;
    rt.finish = function (info = {}, ...rest) {
      if (!info.scriptedEnd && !info.down) return;
      return fin0.call(this, info, ...rest);
    };
    // 共通の「横槍が入ったぞ」は、池田勢が明智の横を突く③④の間に一度だけ（critic60：一つの戦で五回以上同じ台詞）
    const say0 = rt.say;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.say = function (who, text, ...rest) {
      if (typeof text === 'string' && /横槍/.test(text)) { if (F.yokoSaid || (F.stage || 0) < 4) return false; F.yokoSaid = true; }
      return say0.call(this, who, text, ...rest);
    };
    yield 1; farArmies(rt); if (F.pro === 1 && !F.stage) Ogaeshi.proFar?.(rt, true);   // K1902：序の間は味方の描いた備を隠す（始まる前に・ogaeshi.js proFar）。遠くの戦（街道の後ろ備え・天王山の取り合い・明智の控え。t01_yamazaki/far.js）
    // 序：備中の本陣の急報から中国大返し（t01_yamazaki/ogaeshi.js）。済めば toYamazaki で山崎へ
    const proOrder = F.proOrder;
    rt.after(1.5, () => {
      // 途中再開で既に始めた幕を、支度時の予約で備中へ戻さない。
      if (rt.flags !== F || F.proOrder !== proOrder || F.stage || F.ending || rt.over || rt.retryOpen || !rt.player.u.alive) { if (rt.flags === F && F.stage) Ogaeshi.proFar?.(rt, false); return; }
      Ogaeshi.start(rt, this.ctx(rt));
    });
  },
  // 大返しの終わり（暗転の間）：山崎の手前へ。兵を並べ、雨の申の刻にして①へ
  toYamazaki(rt, quiet = false) {
    const F = rt.flags;
    Ogaeshi.clear(rt);
    this.deploy(rt);
    try { rt.world.dayClock = null; rt.world.setTime('storm', true); } catch (e) { /* 空はそのまま */ }
    // 雨の夕方（公家の日記に雨。鉄砲は撃てる小雨）
    if (rt.world.setRainTarget) { rt.world.setRainTarget(0.3); rt.world.rainLevel = 0.3; }
    const P = rt.player.u, W = rt.world;
    rt.cutT = rt.t;   // 暗転の間の置き直し（audit が「兵が飛んだ」に数えない）
    askThen(rt, MARCH0.x, MARCH0.z, '山崎の手前へ向かう', () => {   // K667：遠い移しはボタンを押した時だけ
    rt.cutT = rt.t;   // 11/28 クラウド山崎の持ち主：札を押して移った時の置き直しも数えない（押すのが暗転の後だと上の cutT から1.5秒過ぎ、act bot 366秒 46回）
    P.pos.set(MARCH0.x, W.heightAt(MARCH0.x, MARCH0.z), MARCH0.z); P.mesh?.position.copy(P.pos); P.heading = Math.PI; rt.player.yaw = Math.PI;
    for (const g of [...(rt.squadGroups || []), F.ikeda]) if (g) { let i = 0; for (const u of g.units) if (u.alive && !u.gone && u !== P) { const x = MARCH0.x - 3 + (i % 3) * 2.2 + (Math.floor(i / 3) % 2) * 0.8, z = g === F.ikeda ? MARCH0.z - 7 - Math.floor(i / 3) * 3.6 : MARCH0.z + 3 + Math.floor(i / 3) * 2.4; /* 池田の列は本人の前の街道に長く並べる（K358）。本人の組は後ろ（11/18 cloud-06：組も前に置くと本人へ付いて戻り、池田の列と挟んで道を塞ぎ、はじめての遊び手が段1で150秒進めなかった） */ u.pos.set(x, W.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; i++; } }
    });
    try { rt.army.rebuildGrid?.(); } catch (e) { /* 次のコマ */ }
    F.holdPlayer = false;
    if (!quiet) rt.banner('山崎の手前', '六月十三日。天王山の麓に、京へ向かう味方の旗が集まる');
    // 11/17 K355（センゴク一統記6巻）：大山崎の町は明智にも羽柴にも禁制を買っていた。秀吉は町を焼かず、陣を街道の上だけに置かせた
    //   11/18 k41：6・10.5秒では march.js の着到の知らせ（1〜19秒）と並び字幕が16秒遅れた→知らせの切れる31・35.5秒へ
    if (!quiet) rt.after(31, () => { if (!F.ending) rt.say('羽柴秀吉', '大山崎の町には火を掛けるな。陣は街道の上だけじゃ。町の者を敵に回すでない', 3.6); });
    // 11/18 K355（一統記6巻 VOL.48）：町の入口で秀吉は町衆に頭を下げ、笑わせて味方に付けた
    if (!quiet) rt.after(35.5, () => { if (!F.ending) rt.say('羽柴秀吉', '馬の糞も外へ捨てさせる。兵が粗相したら、この頭をひっぱたいてくれい', 3.4); });
    this.stage(rt, 1);
  },

  // 11/19 クラウド k365-cloud-37（K374 一番重いコマ：大返しの暗転→①で 199人を一コマに作り 750ms）：組を一つずつ作る段に分けた。
  //   暗転（1.6秒）の間に ogaeshi.js の tick が deployStep を毎コマ呼んで一組ずつ作り、暗転が明けて toYamazaki が deploy を呼んだら残りをまとめて作る（兵は本物・数は同じ）
  deploy(rt) {
    const F = rt.flags;
    if (F.deployed) return;
    // K1226YMA：本人の刃の傷を、上限・床の後に def.meleeHitMax で止める（この戦だけ・player_hurt.js は触らない）
    const P = rt.player;
    if (K1226YMA && P && !P._ymHitMax) {
      P._ymHitMax = true; const td = P.takeDamage.bind(P), def = this;
      P.takeDamage = (a, src) => { const k = P.u?.hitKind, d = td(a, src); if (!(d > 0) || k === 'gun' || k === 'arrow' || !src || src.isStruct) return d; const mx = def.meleeHitMax(rt, src); return mx > 0 && d > mx ? mx : d; };
    }
    const it = rt._yamaDep || (rt._yamaDep = this.deploySteps(rt));
    F._ymDepForce = true;   // 12/12 下の YQ：暗転が明けたら組みの待ちをせず残りを一度に（組みの列は後のコマで続く）
    while (!it.next().done);
    F.deployed = true; rt._yamaDep = null;
  },
  deployStep(rt) {
    const F = rt.flags;
    if (F.deployed) return;
    const it = rt._yamaDep || (rt._yamaDep = this.deploySteps(rt));
    if (it.next().done) { F.deployed = true; rt._yamaDep = null; }
  },
  // 山崎の本物の兵を並べる（序の大返しが済んで暗転している間に。11/10）
  *deploySteps(rt) {
    const F = rt.flags;
    if (F.deployed) return;
    // F.deployed は deploy／deployStep が作り終えた時に立てる
    // 12/12 06:30 UTC クラウド 山崎の持ち主（K564）：暗転の間（画面は消えている）に配置が立つ時、軍議の席の諸将の組（約六十）と序の隊が
    //   まだ残り（片付けは暗転が明けた時の ogaeshi.js clear）、274秒に本物の兵 387→次の数秒で外す、の山が出ていた→配置の頭で先に片付ける
    //   （clear と同じ組・同じ外し方。名は外す＝声の門が名で見つけない。__apx.ymPreClear0 で前）
    if (!(typeof window !== 'undefined' && window.__apx?.ymPreClear0)) {
      for (const g of [...(F.council || []), F.proHon, F.rider, F.preRider, F.preHon, F.preKei, F.tired, F.newG, F.proScouts, F.proScouts2, F.hillScouts, F.nida, F.bandit, F.turnG, F.kei, F.fallen]) if (g) for (const u of g.units) if (u.alive && !u.gone) { rt.army.despawn(u); if ((F.council || []).includes(g)) u.name = ''; }
    }
    if (!(typeof window !== 'undefined' && window.__apx?.ymPreTrim0)) ymMemTrim(rt, 0, { reserve: 140 });   // 12/12 K564：立つ分の空きを先に（上の ymMemTrim の説明）
    // 12/12 09:15 UTC クラウド 山崎の持ち主（全アカウント最優先の重さ）：_f19_hikkakari（描かず・iPhone 横の真似）で暗転の配置の一組ごとのコマが 68〜100ms
    //   （中川・高山の隊 二十四人を一コマで組む 80〜88ms）→味方の隊は名のある将だけその場で、残りの兵は一コマ二人ずつ（queue 'rest'・堀秀政の隊と同じ）。
    //   最後に組みの列が空くまで暗転の内で待ち、明けたら（deploy の _ymDepForce）待たない。敵は数えの無い光秀の旗本・松田・伊勢の隊も同じ（名の将はその場で立つので mitsuU は前のまま）。斎藤の二つの先手は直ぐに数える（w1N）ので前のまま。?apx ymDepQ0 で前
    const YQ = !(typeof window !== 'undefined' && window.__apx?.ymDepQ0) ? { queue: 'rest' } : {};
    // 12/19 23:25 UTC クラウド 山崎の持ち主（落ちない）：ここで false に戻すと、deploySteps を一度も進めずに deploy が呼ばれた時（途中からの再開 resumeFn(1) など）
    //   deploy の立てた true を消し、下の『組みの列が空くまで待つ』の while を deploy の同じコマの輪が回し続けて固まった（描かずの照らしで toYamazaki が三分返らず）。戻さない
    F.hideG = hideGuard(rt, YQ);
    yield;
    F.mitsuG = honjinGuard(rt, 1, { x: HONJIN_A.x, z: HONJIN_A.z + 4 }, 0, '明智光秀の旗本', '明智光秀', AK.flag, 14, true, YQ);   // 光秀は⑤で馬に乗って勝竜寺城へ退く
    F.mitsuU = F.mitsuG.units.find((u) => u.name === '明智光秀');
    // 天王山の裾を押さえる秀長・官兵衛の手（鉄砲で撃ち下ろす）
    yield;
    F.tenno = allyGroup(rt, { name: '羽柴秀長の隊', anchor: { x: -104 * WD, z: 26 * WD }, facing: Math.PI, width: 10, aggro: 10, seekRange: 34, morale: 95, noRout: true, fullStrength: true, order: 'hold', ...YQ },
      fl([{ type: 'busho', n: 1, o: { name: '羽柴秀長', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '黒田官兵衛', invuln: true, horse: true, flag: KU } },
        { type: 'gun', n: 9 }, { type: 'ashigaru', n: 4, o: { flagScale: 1 } }], HA));   // 鉄砲を厚く（山から撃ち下ろす煙が野から見える。critic60：天王山が台詞だけ）
    // 前で支える中川・高山の隊（二人は史実で生き残るので討たれない）
    yield;
    F.naka = allyGroup(rt, { noLone: K1756B5, ...(K1756B5 ? { seekRange: 16 } : {}), name: '中川清秀の隊', anchor: { x: -74 * WD, z: 20 * WD }, facing: Math.PI, width: 10, formation: 'line', aggro: 14, morale: 90, noRout: true, fullStrength: true, dmgMult: 0.4, ...YQ },
      fl(knot(22, [{ type: 'busho', n: 1, o: { name: '中川清秀', invuln: true, horse: true } }]), 'kurusu'));   // 中川クルス（十字の紋）は花クルスで推した（11/18 クラウド。羽柴の紋ではなく摂津衆の自前の旗）
    yield;
    F.taka = allyGroup(rt, { noLone: K1756B5, ...(K1756B5 ? { seekRange: 16 } : {}), name: '高山右近の隊', anchor: { x: -42 * WD, z: 18 * WD }, facing: Math.PI, width: 10, formation: 'line', aggro: 14, morale: 90, noRout: true, fullStrength: true, dmgMult: 0.38, ...YQ },
      fl(knot(22, [{ type: 'busho', n: 1, o: { name: '高山右近', invuln: true, horse: true } }]), 'shichiyo'));   // 高山家の七曜（11/18 クラウド）
    // 池田恒興の手（川手・淀川側の別の手。主人公とは別に動き、⑤で東の浅瀬を渡って津田の隊を破る）
    yield;
    // 12/05 15:20 UTC クラウド 山崎の持ち主（act bot --mobile 326・491・562秒：池田恒興の隊 (66,33)・加藤光泰の隊 (78,38) が二十五m 内の明智勢を前に持ち場で二十秒立った）：
    //   持ち場で打ちかかる届き（hold は aggro が届き）10→24m（持ち場は同じ・数と強さは同じ）。二十五m 内に来た敵には打ちかかる
    F.ikedaR = allyGroup(rt, { name: '池田恒興の隊', anchor: { x: 66 * WD, z: 30 * WD }, facing: Math.PI, width: 10, formation: 'line', aggro: 24, seekRange: 16, morale: 95, noRout: true, fullStrength: true, order: 'hold', dmgMult: 0.45, ...YQ },
      fl(knot(8, [{ type: 'busho', n: 1, o: { name: '池田恒興', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '池田元助', invuln: true, horse: true } }]), IK));
    // 川手の兵を分け、追撃の下知だけ残っていた加藤の隊も実際に置く。
    yield;
    F.kato = allyGroup(rt, { name: '加藤光泰の隊', anchor: { x: 78 * WD, z: 36 * WD }, facing: Math.PI, width: 6, formation: 'line', aggro: 24, seekRange: 16, morale: 95, noRout: true, fullStrength: true, order: 'hold', dmgMult: 0.45 },
      fl(knot(4, [{ type: 'busho', n: 1, o: { name: '加藤光泰', invuln: true, horse: true } }]), HA));
    // 明智の西の手（松田・並河。天王山の裾）と、川向こうの津田・斎藤の本隊。前に出ない時は川の北で構える
    yield;
    // 12/23 05:50 UTC クラウド 山崎の持ち主（act bot 622秒 倒れ★★＝受けた傷 124 の全部が松田政近の隊の騎馬の武将二人〔一太刀 48〕。並ぶ伊勢 0.5・斎藤 0.55 の隊と違い倍が無かった）：
    //   本人に当たる時だけの倍（dmgMultPlayer 0.6）を入れる。味方の隊との斬り合いは今のまま。?k1223mtd=0 で前
    F.matsuda = enemyGroup(rt, { name: '松田政近の隊', faction: 'akechi', anchor: { x: -84 * WD, z: -46 * WD }, facing: 0, width: 10, formation: 'line', order: 'hold', aggro: 10, seekRange: 20, ...(K1223MTD ? { dmgMultPlayer: 0.6 } : {}), ...YQ },
      ak(knot(12, [{ type: 'busho', n: 1, o: { name: '松田政近', horse: true } }, { type: 'busho', n: 1, o: { name: '並河易家', horse: true } }])));
    // 川向こうに構える明智の先手（始まりから見える。①で川を渡って寄せる）
    //   伊勢貞興は中川の隊へ襲いかかって戦を始めた（学び 四）。斎藤の先手は高山の隊を押す
    yield;
    F.w1 = [
      enemyGroup(rt, { name: '斎藤勢の先手', faction: 'akechi', anchor: { x: -30 * WD, z: -30 * WD }, facing: 0, width: 10, formation: 'line', order: 'hold', aggro: 6, seekRange: 10, morale: 85, dmgMult: 0.6, ...YQ },
      // 11/18 クラウド 山崎の持ち主（史実）：柴田源左衛門（勝定）は山崎を生きて退き、後に堀秀政に仕えた。野では傷で下がる（mustLive）
        ak(knot(18, [{ type: 'samurai', n: 1, o: { name: '柴田源左衛門', mustLive: true, horse: true } }]))),
    ];
    yield;   // 12/12：二つの先手を一コマずつ（同じコマで 100ms・暗転の内）。数え（w1N）は両方そろった後のまま
    F.w1.push(
      enemyGroup(rt, { name: '斎藤利三の先手', faction: 'akechi', anchor: { x: -4 * WD, z: -28 * WD }, facing: 0, width: 10, formation: 'line', order: 'hold', aggro: 6, seekRange: 10, morale: 85, dmgMult: 0.6, ...YQ },
        ak(knot(16))));
    // 12/12 12:30 UTC クラウド 山崎の持ち主（重さ）：二つの先手も一コマ二人ずつ（_f19_hikkakari で 301.9秒 65ms・302.0秒 31ms）。
    //   数え（w1N）は下の組み終わりの待ちの後に数え直し、使う所（段2 の frontN）でも今の隊の人数と比べて大きい方を取る
    F.w1N = allN(F.w1);
    // 中川へ寄せる下知を保つ。共通の采配で中央へ向け直すと、山裾の兵だけが遠い持ち場に取り残される。
    yield;
    F.iseW = enemyGroup(rt, { name: '伊勢貞興の隊', faction: 'akechi', anchor: { x: -62 * WD, z: -38 * WD }, facing: 0, width: 10, formation: 'line', order: 'hold', aggro: 6, seekRange: 10, morale: 88, dmgMult: 0.5, noAI: true, ...(K1223ISE ? { dmgMultPlayer: 0.35 } : {}), ...YQ },
      ak(knot(14, [{ type: 'busho', n: 1, o: { name: '伊勢貞興', horse: true } }])));
    // 到着の段では采配に前へ呼ばせず、開戦の順を守る。
    for (const g of [...F.w1, F.iseW]) g.stay = true;
    while (YQ.queue && rt.army.pendingSpawn > 0 && !F._ymDepForce) yield;   // 12/12：味方の隊の残りの兵が組み終わるまで暗転の内で待つ
    if (YQ.queue) F.w1N = Math.max(F.w1N, allN(F.w1));
  },

  // 羽柴勢の棒も討たれた分だけ減らす（四万のまま動かない。両軍の今の数を出す 九3）
  onKill(rt, v) {
    if (v.team === 0) rt.flags.ak = (rt.flags.ak || 0) + 1;
    else if (v.team === 1) rt.flags.ek = (rt.flags.ek || 0) + 1;
  },

  stage(rt, n) {
    const F = rt.flags;
    // 阿閉の段だけの手加減を、次の段や途中からの再開へ持ち越さない。
    if (F.stage === 5 || F.stage === 6) for (const g of [...rt.army.groups, ...(F.ymExtraGs || [])]) if (g._ymLowDm) {
      g.dmgMultPlayer = g._ymLowDm.v; g._ymLowDm = null;
    }
    (F.log = F.log || []).push([n, Math.round(rt.t), Math.round(rt.player.u.pos.x), Math.round(rt.player.u.pos.z)]);
    F.ymExtraGs = null;
    const marchK = !F.stage && n === 1 ? (rt.stats?.kills ?? 0) : null;   // K1225YMW：序の大返し（備中〜富田）の間に本人が討った数
    F.stage = n; F.st0 = rt.t; F.stK0 = rt.stats?.kills ?? 0;
    for (const g of F.kaGs || []) if (live(g) && !g.routed) rout(rt, g);
    F.kaGs = [];
    F.pressT = 0; F.pressLeft = null; F.goboHoldT = 0; F.fieldJoined = false; F.fieldTime = 0; F.s3Zero = 0;
    // 11/18 K365 iMac n-k15（越前・賤ヶ岳と同じ）：K360⑦の後、⑥御牧の殿の騎馬に討たれた（act bot 786秒）。段が変わるたびに息を整え、命を八割五分まで戻す（傷の重さは変えない）
    { const me = rt.player?.u; if (me?.alive && me.maxHp) me.hp = Math.max(me.hp, me.maxHp * 0.85); }
    // 同じ段をやり直しても、前の開戦の下知・後詰・声を持ち越さない。
    const order = F.stageOrder = (F.stageOrder || 0) + 1;
    const after = (sec, fn) => rt.after(sec, () => {
      if (rt.flags !== F || F.stageOrder !== order || F.stage !== n || F.ending || rt.over || rt.retryOpen || !rt.player.u.alive) return;
      fn();
    });
    rt.obj('main', TEXT[n], 'main');
    // 12/25 15:55 UTC クラウド 山崎の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…全部治して」「チェックマークが頻繁に現れると簡単すぎる」）：
    //   ①『備中から富田まで大返しで急ぐ』は、本人が大返しの間に一人も討たず（荷駄の野盗・明智の物見を味方任せ・時切れ）走り着いただけなら〔済〕の印を出さず、
    //   次の任務の札へ黙って替える（岩石城の K1225GAN64 と同じ。段の進み方・敵の数と強さは同じ）。?k1225ymw=0 で前
    if (marchK !== null && marchK < 1 && !(typeof location !== 'undefined' && /[?&]k1225ymw=0(&|$)/.test(location.search))) {
      const o = rt.objectives?.find((x) => x.id === 'mono0');
      if (o && o.state === 'done') { if (rt.lastMainDone === o.text) rt.lastMainDone = null; rt.objRemove('mono0'); }
    }
    if (CUE[n]) rt.banner(CUE[n], '');
    if (n === 1) { March.start(rt, this.ctx(rt)); return; }
    if (n === 4) {
      rt.award((t) => t.side.push('斎藤利三の隊を崩した'), '斎藤利三の隊を崩した');
      for (const g of F.saiGs || []) rout(rt, g);
      Counter.start(rt, this.ctx(rt));
      return;
    }
    // 12/11 kaito_play_1211 の16・30・39（act bot 681〜757秒：「明智軍を追い」の段で、本人が北へ進むと明智の布陣の備〔4・5・9・10・15〕が四十四人ずつ新しく立って寄せ、
    //   追う側の味方190に敵449〜489で倒れた。阿閉の段でも北へ出ると後ろの備が立ち、味方62に敵540）：右の手（池田・加藤）が川を渡り横を突いた所〔段5〕で明智の野の備は総崩れ（史実）。布陣の明智の備は退かせ、まだ立っていない行は立てない。
    //   殿（御坊塚・勝竜寺の手）は段の組なので残る。?k1211ym=0 で前
    if (n >= 5 && K1211YM) {
      for (const g of F._fj || []) if (g && g.team === 1 && !g.routed) rout(rt, g);
      if (F._fjPend) F._fjPend = F._fjPend.filter((r) => r && r.side !== 1);
    }
    if (n === 7) { Pursuit.start(rt, this.ctx(rt)); return; }
    if (n === 2) {
      F.frontHoldT = 0; F.isePushed = false; F.quiet2 = 0; F.s2Arr = false;
      for (const g of F.ushiroGs || []) rout(rt, g);
      F.ushiroGs = [];
      // 斎藤勢の先手が中ほどの浅瀬を渡り、高山の隊を押す（明智が押す場面）
      sfx('horagai', 0.9);
      // 先に伊勢貞興が中川の隊へ、続いて斎藤の先手が川を渡って高山の隊へ寄せる（明智が押す場面）
      if (live(F.iseW)) {
        F.iseW.stay = false;
        F.iseW.order = 'move'; F.iseW.dest = { x: -74 * WD, z: 14 * WD }; F.iseW.aggro = 16; F.iseW.seekRange = 30;
        F.iseW.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; };
        rt.say('中川清秀', '伊勢の手が来たぞ！　槍を揃えよ！', 3);
        try { F.yfar?.tenno?.go?.(); } catch (e) { /* 遠景 */ }
      }
      // 寄せる先は高山の隊の列（主人公の持ち場はその右。横から当たれる）
      F.w1[0].dest = { x: -44 * WD, z: 16 * WD }; F.w1[1].dest = { x: -30 * WD, z: 18 * WD };
      after(6, () => {
        if (F.stage !== 2) return;
        for (const g of F.w1) { g.stay = false; g.order = 'attack'; g.aggro = 14; g.seekRange = 30; }
        rt.say('高山右近', '斎藤の手が川を越えた！　押されるぞ、支えよ！', 3.4);
      });
      // 松田・並河は天王山の裾へ登って秀長・官兵衛の手と取り合う（中川の隊へ流れない）
      // 先手の後ろに斎藤利三の本隊が構えて見える（先鋒・本隊・旗本の層。②の間は動かず、③で前へ出る。厚み 30〜60m・クラウドさ 11/16）
      if (!live(F.saito)) {
        ymReserve(rt, 27);
        F.saito = enemyGroup(rt, { name: '斎藤利三の隊', faction: 'akechi', anchor: { ...SAITO }, facing: 0, width: 14, formation: 'line', order: 'hold', aggro: 6, seekRange: 10, morale: 85, dmgMult: 0.55 },
          ak(knot(26, [{ type: 'busho', n: 1, o: { name: '斎藤利三', mustLive: true, horse: true } }])));
        F.saito.stay = true;
      }
      F.matsuda.order = 'move'; F.matsuda.dest = { x: -100 * WD, z: 4 * WD }; F.matsuda.aggro = 8; F.matsuda.seekRange = 12;
      F.matsuda.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 24; g.seekRange = 40; };
      if (live(F.ikeda)) { F.ikeda.order = 'move'; F.ikeda.dest = { x: HOLD.x - 4, z: HOLD.z }; F.ikeda.speed = 5; }
      if (F.ikeda) F.ikeda.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 24; g.seekRange = 30; };
      if (F.tired && live(F.tired)) { F.tired.order = 'move'; F.tired.dest = { x: -20 * WD, z: 40 * WD }; F.tired.onArrive = (g) => { g.order = 'hold'; }; }
      // 堀秀政の後詰が南から着いて、押される高山の隊の後ろを支える（学び 四・六）
      after(12, () => {
        ymReserve(rt, 21);
        F.hori = allyGroup(rt, { name: '堀秀政の隊', anchor: { x: 10 * WD, z: 70 * WD }, facing: Math.PI, width: 10, formation: 'line', aggro: 30, seekRange: 50, morale: 95, noRout: true, fullStrength: true, speed: 4, dmgMult: 0.4, queue: 'rest' },
          fl(knot(20, [{ type: 'busho', n: 1, o: { name: '堀秀政', invuln: true, horse: true } }]), HO));
        F.hori.order = 'move'; F.hori.dest = { x: -34 * WD, z: 26 * WD }; F.hori.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; };
        rt.say('堀秀政', '後詰に着いたぞ。高山殿、持ちこたえよ！', 3);
      });
      rt.army.play('toki', { x: -20 * WD, z: -24 * WD }, 1.4);
      after(12, () => { try { F.yfar?.tenno?.go?.(); } catch (e) { /* 遠景 */ } });
      after(40, () => report(rt, '天王山、秀長様の手が頂を押さえました！'));
      after(100, () => report(rt, '淀川沿い、明智の左手は薄うござる。池田様の手が回りまする！'));
      after(145, () => report(rt, '本能寺から逃れた者も、皆こちらで槍を取っておりまする！'));
      //   三度目の寄せ：天王山の裾から並河易家の手が下りて、中川の隊の横へ（天王山の取り合いが野へこぼれる）
      after(118, () => {
        if (F.stage !== 2) return;
        F.namikawa = enemyGroup(rt, { name: '並河易家の手', faction: 'akechi', anchor: { x: -92 * WD, z: -24 * WD }, facing: 0.4, width: 10, formation: 'line', order: 'move', aggro: 20, seekRange: 30, morale: 85, dmgMult: 0.5 },
          ak(knot(12)));
        F.namikawa.dest = { x: -50 * WD, z: 16 * WD }; F.namikawa.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; };
        rt.army.play('toki', { x: -92 * WD, z: -24 * WD }, 1.0);
        rt.say('中川清秀', '天王山の裾から新手じゃ！　高山殿の右を固めよ！', 3);
      });
      after(22, () => rt.say('黒田官兵衛', '天王山の手はこちらが押さえた。山から撃ち下ろせ', 3.2));
      after(30, () => rt.say('松田政近', '山を取られてなるものか。登れ、登れ！', 3));
    } else if (n === 3) {
      rt.award((t) => t.side.push('前線を押し上げ、斎藤勢を押し返した'), '前線を押し上げ、斎藤勢を押し返した');
      // 前衛に加わった並河の手も退かせる。
      // 11/19 cloud-05（歴史好きの見回り）：伊勢貞興は山崎で討死（『太閤記』・『明智軍記』）。崩れて『落ち延びた』と出さず、退く前にその場で倒す
      for (const u of F.iseW?.units || []) if (u.alive && u.name === '伊勢貞興') { u.invuln = false; u.mustLive = false; u.hp = 0; rt.army.kill(u, null); }
      for (const g of [...F.w1, F.iseW, F.namikawa, ...(F.ushiroGs || [])]) rout(rt, g);
      rt.say('堀秀政', '押し返したぞ。川を渡れ、斎藤内蔵助の本隊を崩す！', 3.4);
      if (live(F.ikeda)) { F.ikeda.order = 'move'; F.ikeda.dest = { x: SAITO.x - 4, z: SAITO.z + 16 }; F.ikeda.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 24; g.seekRange = 30; }; }
      // 斎藤利三の本隊は主人公から遠い北で出て、中ほどの持ち場へ歩いて南を向いて構える（斎藤本人は討てない。隊を崩す）
      if (live(F.saito)) { F.saito.stay = false; F.saito.order = 'move'; F.saito.aggro = 12; F.saito.seekRange = 18; }
      else F.saito = enemyGroup(rt, { name: '斎藤利三の隊', faction: 'akechi', anchor: { x: SAITO.x - 6, z: SAITO.z - 40 }, facing: 0, width: 14, formation: 'line', order: 'move', aggro: 12, seekRange: 18, morale: 85, dmgMult: 0.55 },
        ak(knot(26, [{ type: 'busho', n: 1, o: { name: '斎藤利三', mustLive: true, horse: true } }])));
      F.saito.dest = { ...SAITO }; F.saito.onArrive = (g) => { g.order = 'hold'; g.aggro = 18; g.seekRange = 26; };
      F.saiReserve = enemyGroup(rt, { name: '斎藤利三の旗本', faction: 'akechi', anchor: { x: SAITO.x + 10, z: SAITO.z - 44 }, facing: 0, width: 8, formation: 'line', order: 'hold', aggro: 6, seekRange: 10, morale: 90, dmgMult: 0.4, ...(K1224SAI ? { dmgMultPlayer: 0.6 } : {}) },
        ak([{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 5, o: { flagScale: 1 } }]));
      F.saiReserve.stay = true;
      F.saiGs = [F.saito, F.saiReserve];
      F.saiN = allN(F.saiGs);
      // 前の高山・中川・堀も少し遅れて川を越えて押す（主人公が先に当たる）
      after(12, () => {
        if (F.stage !== 3) return;
        for (const [g, d] of [[F.hori, { x: SAITO.x + 8, z: SAITO.z + 12 }], [F.taka, { x: SAITO.x - 10, z: SAITO.z + 12 }], [F.naka, { x: SAITO.x - 36, z: SAITO.z + 12 }]]) {
          if (!live(g)) continue;
          g.order = 'move'; g.dest = d; g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 30; q.seekRange = 40; };
        }
      });
      // 天王山の圧力：主人公は山へ登らない。遠くで味方の旗が山を上がり、使番が知らせる
      try { F.yfar?.tenno?.push('A', 0.3); } catch (e) { /* 遠景 */ }
      for (const f of F.tennoFlags || []) { f.position.z -= 18; f.position.y = rt.world.heightAt(f.position.x, f.position.z); }
      after(6, () => rt.say('斎藤利三', '筑前の寄せ集めに、退く者があるか！　槍を揃えよ', 3));
      after(22, () => report(rt, '山手、押しております！　秀長様の旗、天王山を上りまする！'));
      after(60, () => report(rt, '斎藤の手、中ほどで粘っておりまする！'));
    } else if (n === 5) {
      F.atsGatherT = 0;
      rt.award((t) => t.side.push('押し返された中央を立て直した'), '押し返された中央を立て直した');
      // 明智の中央の二陣（阿閉貞征）が前へ出る。遠い北で出て持ち場へ歩く
      // 11/18 クラウド 山崎の持ち主（史実）：阿閉貞征は山崎では討たれず、敗れて後に捕らえられ一族と斬られた。野では傷で下がる（mustLive）
      // 12/12 23:30 UTC クラウド 山崎の持ち主（重さ）：_f19_hikkakari（描かず・iPhone 横の真似）634.4秒に⑤の口開けで 33人を一コマで組み 43ms（D.stage 21・addUnit 19）。
      //   殿（御牧）は 12:20 に queue 'rest' にしたが、阿閉の隊 二十四人はまだ一コマで組んでいた→将だけその場・残りは一コマ二人ずつ。数え（atsN）は組む前の列の長さで持つ（?apx ymAtsQ0 で前）
      const atsList = ak(knot(24, [{ type: 'busho', n: 1, o: { name: '阿閉貞征', mustLive: true, horse: true } }]));
      const atsQ = !(typeof window !== 'undefined' && window.__apx?.ymAtsQ0);
      F.atsuji = enemyGroup(rt, { name: '阿閉貞征の隊', faction: 'akechi', anchor: { x: ATSUJI.x + 4, z: ATSUJI.z - 36 }, facing: 0, width: 14, formation: 'line', order: 'move', aggro: 14, seekRange: 22, morale: 85, dmgMult: 0.55, ...(K1223MTD ? { dmgMultPlayer: 0.6 } : {}), ...(atsQ ? { queue: 'rest', onFull: () => { if (F.stage === 5) F.atsN = allN(F.atsGs); } } : {}) },
        atsList);
      F.atsuji.dest = { ...ATSUJI }; F.atsuji.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 24; g.seekRange = 32; };
      F.atsGs = [F.atsuji];
      //   列は { type, n } の束なので長さでなく n の和で持ち、組み終えたら（onFull）実の数に直す
      const listN = (l) => l.reduce((a, e) => a + (e?.n ?? 1), 0);
      F.atsN = atsQ ? Math.max(allN(F.atsGs), listN(atsList)) : allN(F.atsGs);
      // 殿の御牧兼顕の隊は、主人公から遠い御坊塚の前に先に出て構える（⑥で突きかかる）
      // 11/18 クラウド山崎の持ち主：act bot が五回続けて「簡単すぎる・受けた傷 侍0」。K360⑦（敵の手加減を外す）に沿い、旗本と殿の刃は本人へは手加減なし（味方の隊への倍は今のまま）
      // 12/12 12:20 UTC クラウド 山崎の持ち主（重さ）：_f19_hikkakari（描かず・iPhone 横の真似）で 632.6秒に阿閉の隊 21人と殿 19人を一コマで組み 69〜112ms
      //   →殿は将だけその場・残りは一コマ二人ずつ（queue 'rest'）。殿の数は⑥まで使わないので、数え（guardN）は組む前の列の長さで持つ（?apx ymMkQ0 で前）
      const mkList = ak(knot(22, [{ type: 'busho', n: 1, o: { name: '御牧兼顕', horse: true } }]));
      const mkQ = !(typeof window !== 'undefined' && window.__apx?.ymMkQ0);
      F.mimaki = enemyGroup(rt, { name: '御牧兼顕の殿', faction: 'akechi', anchor: { ...ISE }, facing: 0, width: 14, formation: 'line', order: 'hold', noRout: true, aggro: 8, seekRange: 12, morale: 99, dmgMult: 0.55, dmgMultPlayer: 1, ...(mkQ ? { queue: 'rest', onFull: () => { if (F.stage === 5) F.guardN = K1903C ? Math.max(F.guardN || 0, allN(F.gobo)) : allN(F.gobo); } } : {}) },
        mkList);
      F.mimaki.stay = true;
      F.gobo = [F.mimaki];
      // 12/12 23:35 UTC クラウド 山崎の持ち主：mkList.length は束の数（五つほど）で兵の数でなく、⑥の殿の数え（guardN）が二十二でなく五ほどになり、御牧の手の者が出る・段が進む数えが厳しすぎた→n の和で持ち、組み終えたら実の数に直す
      F.guardN = mkQ ? Math.max(allN(F.gobo), mkList.reduce((a, e) => a + (e?.n ?? 1), 0)) : allN(F.gobo);
      if (live(F.ikeda)) { F.ikeda.order = 'move'; F.ikeda.dest = { x: ATSUJI.x - 2, z: ATSUJI.z + 18 }; F.ikeda.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 24; g.seekRange = 30; }; }
      after(10, () => {
        if (F.stage !== 5) return;
        for (const [g, d] of [[F.hori, { x: ATSUJI.x + 10, z: ATSUJI.z + 14 }], [F.taka, { x: ATSUJI.x - 12, z: ATSUJI.z + 14 }], [F.naka, { x: ATSUJI.x - 40, z: ATSUJI.z + 16 }]]) {
          if (!live(g)) continue;
          g.order = 'move'; g.dest = d; g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 30; q.seekRange = 40; };
        }
      });
      // 右（淀川側）：池田勢が東の浅瀬を渡り、津田信春の隊を破る（主人公からは右に見える明智の旗が下がる）
      F.tsuda = enemyGroup(rt, { name: '津田信春の隊', faction: 'akechi', anchor: { x: 74 * WD, z: -56 * WD }, facing: 0.3, width: 10, formation: 'line', order: 'hold', aggro: 10, seekRange: 16, morale: 70, dmgMult: 0.5 },
        ak(knot(10, [{ type: 'busho', n: 1, o: { name: '津田信春', horse: true } }])));
      F.tsuda.stay = true;
      for (const g of [F.ikedaR, F.kato]) if (live(g)) {
        g.order = 'move'; g.dest = { x: 64 * WD, z: -18 * WD }; g.speed = 4.2;
        g.onArrive = (g) => { g.order = 'move'; g.dest = { x: 72 * WD, z: -50 * WD }; g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 24; q.seekRange = 30; }; };
      }
      after(3, () => rt.say('堀秀政', '右も左も押しておる。中を割れ！', 3));
      F.tsudaN = allN(F.tsuda); F.tsudaBroken = false;
      // 天王山側も、健在な松田勢を刻限だけで敗走させない。損耗と旗の動きは更新でそろえる。
      F.matsudaBroken = false;
    } else if (n === 6) {
      F.mimakiDone = false;
      rt.award((t) => t.side.push('川の北で阿閉貞征の隊を押し破った'), '川の北で阿閉貞征の隊を押し破った');
      report(rt, '明智勢、崩れます！');
      for (const g of rt.army.groups) if (g.team === 1 && !g.honjin && g !== F.mimaki) rout(rt, g);
      // 本能寺では味方の旗が次々消えた。山崎では明智の旗が次々消える（意図した対比）
      dropFlags(rt, F.akFlagsC, 3);
      // 総崩れ。御牧兼顕が殿となって御坊塚の前から突きかかる間に、光秀は旗本と勝竜寺城へ退く（光秀は討たない）
      F.mimaki.stay = false;
      F.mimaki.order = 'move'; F.mimaki.aggro = 12; F.mimaki.seekRange = 16;
      F.mimaki.dest = { x: GOBO_PIN.x, z: GOBO_PIN.z + 4 };
      F.mimaki.onArrive = (g) => { if (g.routed) return; g.order = 'attack'; g.aggro = 30; g.seekRange = 44; };
      after(6, () => {
        if (!F.mitsuG || F.ending) return;
        Pursuit.retreatToCastle(rt);
        rt.say('明智光秀', '……退け。勝竜寺へ退け', 3);
      });
      after(9, () => rt.say('堀秀政', '日向の本陣が退くぞ。殿を破って追え！', 3));
      for (const [g, dx, w] of [[F.kato, 18, 6], [F.hori, -14, 12], [F.taka, -28, 18], [F.naka, -40, 24], [F.ikedaR, 30, 10]]) {
        after(w, () => {
          if (F.stage !== 6 || !live(g)) return;
          g.order = 'move'; g.dest = { x: GOBO.x + dx, z: GOBO.z + 16 }; g.speed = 3.4; g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 30; q.seekRange = 40; };
        });
      }
      // 11/18 夜50-18 K281：⑥の二分あまり、本人の三十〜六十 m は空（殿の一組が削れていくだけ）。御牧の手の者が御坊塚の手前に二列目を構え、
      //   殿が半ばまで減ると前へ出て突きかかる（殿は二段。光秀を逃がす時を稼ぐ）。段の終わりは殿の一組の数で決めたまま
      F.mimaki2 = enemyGroup(rt, { name: '御牧の手の者', faction: 'akechi', anchor: { x: GOBO_PIN.x + 6, z: GOBO_PIN.z - 28 }, facing: 0, width: 12, formation: 'line', order: 'hold', noRout: true, aggro: 10, seekRange: 14, morale: 95, dmgMult: 0.45 },
        ak([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'gun', n: 4 }]));
      F.mimaki2.stay = true; F.mk2Go = false;
      rt.army.play('toki', { x: GOBO.x, z: GOBO.z + 30 }, 1.4);
      after(1.5, () => rt.say('御牧兼顕', '我らが討ち死にする間に、殿は引かれよ！　者ども、続け！', 3.6));
    }
  },
  // 段の中身（t01_yamazaki/*.js）へ渡す道具
  ctx(rt) {
    // 12/12 11:05 クラウド 山崎の持ち主（重さ）：段の tick に毎コマ十六の関数を持つ物を作り直していた（携帯の GC の種）→戦ごとに一度だけ作って使い回す
    if (rt._ymCtx && rt._ymCtx.rt === rt) return rt._ymCtx;
    return (rt._ymCtx = { rt, START, MARCH0, IK, HA, KU, fl, ak, knot, live, aliveN, allN, rout: (g) => rout(rt, g), deployStep: () => this.deployStep(rt), next: () => this.stage(rt, rt.flags.stage + 1), done: () => this.win(rt), kOk: () => ymKOk(rt), kaSpent: () => { const F = rt.flags; return F.kaStage === F.stage && F.kaN >= 1 && !(F.kaGs || []).some((g) => g._kaSt === F.stage && g.units.some((u) => u.alive && !u.fleeing)); }, toYamazaki: () => this.toYamazaki(rt) });
  },
  // ⑥の御牧の殿が破れた：勝ち鬨は上げず、⑦の追撃へ（光秀は勝竜寺城へ）
  mimakiBroken(rt) {
    const F = rt.flags;
    // 殿の壊滅と光秀の負傷が同じ更新で起きても、追撃の兵を二重に出さない。
    if (F.mimakiDone || F.stage !== 6) return;
    F.mimakiDone = true;
    rt.award((t) => { t.special = { label: '大返しから山崎へ駆け、明智の中を割った', pts: 20 }; }, '御坊塚の前で御牧兼顕の殿を討ち破った');
    rout(rt, F.mimaki);
    if (live(F.mimaki2)) { F.mimaki2.stay = false; rout(rt, F.mimaki2); }
    rt.say('堀秀政', '御牧の殿は破れた！', 2.4);
    this.stage(rt, LAST);
  },
  // L1【難】頼む文2：勝ちの締めの後の三十秒の余韻に、雨上がり・夕焼け・陣の跡（t01_yamazaki/after_quiet.js）
  onAftermath(rt) { yamazakiQuiet(rt); },
  // ⑦の後の余韻が済んだ：勝ちの締め（Pursuit の finale から）
  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    (F.log = F.log || []).push(['win', Math.round(rt.t), Math.round(rt.player.u.pos.x), Math.round(rt.player.u.pos.z)]);
    //   主の任務の「済み」と勝ちの締めは、見出しの後に（共通の finish が先に結果へ送らない。critic60）
    F.stage = DONE; rt.heldWin = null;
    rt.player.u.invuln = true;
    rt.award((t) => { t.main = true; }, '退く光秀を勝竜寺城まで追った');
    rt.banner('山崎の戦い　羽柴勢の勝ち', '');
    const order = F.stageOrder;
    rt.after(5, () => {
      // 勝ち鬨の間に途中から戻った時、前の終幕で再開後の任務を達成させない。
      if (rt.flags !== F || F.stageOrder !== order || F.stage !== DONE || !F.ending || rt.over || rt.retryOpen || !rt.player.u.alive) return;
      rt.objDone('main'); rt.tracker.main = true; rt.finish({ scriptedEnd: true }, 4.5);
    });
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.objFail('main'); rt.tracker.main = false;
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true, failureReason: why }, 7);
  },

  // 命が四割五分を切ったら敵の組の本人への刃を弱める（段3・段4。数・寄せ方・味方との斬り合いは同じ。段を出たら update の頭で元へ）
  // K1225YMK：段2〜5 で本人がまだ二人討っていないのに、本人の二十五m 内に敵が六秒いない時は、百二十m 内のいちばん近い明智の組を本人へ寄せる。
  //   寄せる組が無ければ『明智の残り』八人を本人の北三十四m から（段に二度まで・二十五秒あけて）。数と強さは段の組と同じ程（dmgMult 0.45）
  kAssist(rt, dt) {
    const F = rt.flags;
    // 段6（御坊塚の殿）は討った数で止めないが、行き先で敵が寄らず立つだけの時（act bot 0528 の 962秒 ★★・敵近37m）は同じく寄せる（新手は出さない）
    const s6 = F.stage === 6;
    if ((!s6 && ymKOk(rt)) || rt.t - F.st0 < 15 || (F.kaT = (F.kaT || 0) - dt) > 0) return;
    F.kaT = 1;
    const P = rt.player.u.pos;
    let near = false, best = null, bd = 120;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.team !== 1 || u.fleeing || u.isStruct || u.group?.routed) continue;
      const d = dist(u.pos, P);
      if (d < 25) { near = true; break; }
      const g = u.group;
      if (g && d < bd && !g.honjin && !g.stay && !(K1225KAW && (g.fixed || g._kaSkip === F.stage)) && !g.units.some((o) => o.mustLive) && !(K1225KAG && (g.units.some((o) => o.alive && o.type === 'busho') || g.units.filter((o) => o.alive && !o.fleeing).length > 10))) { bd = d; best = g; }
    }
    if (F.kaStage !== F.stage) { F.kaStage = F.stage; F.kaN = 0; F.kaIdle = 0; }
    F.kaIdle = near ? 0 : (F.kaIdle || 0) + 1;
    if (F.kaIdle < (s6 ? 4 : 6)) return;
    F.kaIdle = 0;
    // 12/25 18:30 UTC クラウド 山崎の持ち主（act bot 1812 の段4〔646→766秒〕：溝尾の旗本が崩れた後、本人は (-18,8) に百二十秒立ったまま討0 で百二十秒の保険で進んだ＝
    //   寄せた組が持ち場の見張りに引き戻されて届かず、毎回同じ組を選び『明智の残り』も出なかった）：前に寄せた組が六秒で十m も寄らなければ、この段はその組を外して『明智の残り』を出す（?k1225kaw=0 で前）
    if (K1225KAW && F.kaBest && F.kaBest !== best && F.kaBest._kaSkip !== F.stage) F.kaBest = null;
    if (K1225KAW && best && F.kaBest === best) { if (bd > (F.kaBestD ?? 1e9) - 10) { best._kaSkip = F.stage; F.kaBest = null; best = null; } }
    if (best) {
      if (K1225KAW) { F.kaBest = best; F.kaBestD = bd; }
      best.order = 'move'; best.dest = { x: P.x, z: P.z - 4 }; best.path = null; best.aggro = Math.max(best.aggro || 0, 20); best.seekRange = Math.max(best.seekRange || 0, 30);
      best.onArrive = (q) => { q.onArrive = null; if (!q.routed) q.order = 'attack'; };
      return;
    }
    if (s6 || F.kaN >= 2) return;
    F.kaN++;
    ymReserve(rt, 8);
    // 12/25 09:50 UTC クラウド 山崎の持ち主（07:55 の [未]：北三十四m に出した八人が、本人の二十五m 内の味方五十四〜八十八人に先に食われ本人に届かなかった）：
    //   本人を囲む八つの向きのうち、二十二m 先の十二m 内に味方の最も少ない向きの二十二m 先から出す（同じ数なら北寄り・数と強さは同じ）。?k1225kas=0 で前
    let at = { x: P.x + (F.kaN > 1 ? -8 : 8), z: P.z - 34 };
    if (K1225KAS) {
      let bn = 1e9;
      for (let k = 0; k < 8; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 4, x = P.x + Math.cos(a) * 22, z = P.z + Math.sin(a) * 22;
        if (rt.world?.heightAt && Math.abs(rt.world.heightAt(x, z) - P.y) > 4) continue;
        let n = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 0 && !u.isPlayer && Math.abs(u.pos.x - x) < 12 && Math.abs(u.pos.z - z) < 12) n++;
        n += Math.abs(Math.sin(a) + 1) * 0.5;   // 同じなら北（z の小さい向き）を先に
        if (n < bn) { bn = n; at = { x, z }; }
      }
    }
    const g = enemyGroup(rt, { name: '明智の残り', faction: 'akechi', anchor: at, facing: Math.atan2(P.x - at.x, P.z - at.z), width: 7, formation: 'line', order: 'move', aggro: 20, seekRange: 30, morale: 70, dmgMult: 0.45 },
      ak(knot(8)));
    g.dest = { x: P.x, z: P.z - 4 }; g.onArrive = (q) => { q.onArrive = null; if (!q.routed) q.order = 'attack'; };
    g._kaSt = F.stage; (F.kaGs = F.kaGs || []).push(g);
    // 12/26 07:30 UTC クラウド 山崎の持ち主（act bot 0708 の段4〔524→645秒〕が本人の討0 のまま百二十秒の保険で明けた・0451 の二戦目と同じ型＝
    //   味方の薄い向きから出した八人も、本人の二十五m 内の厚い味方に先に食われ本人に届かない）：『明智の残り』は本人でない兵の刃を四分の一に
    //   （共通の npcTakeMult・鳥取と同じ口。本人の刃と本人が受ける刃は今まで通り）。?k1226ymn=0 で前
    if (K1226YMN) g.npcTakeMult = 0.25;
    rt.say('羽柴秀吉', F.kaN > 1 ? 'まだ明智の者が来るぞ！　討ち取れ！' : '明智の残りが寄せて来る。手柄を立てよ！', 3);
  },
  lowHpGuard(rt) {
    const F = rt.flags, pu = rt.player.u, r = pu.maxHp > 0 ? pu.hp / pu.maxHp : 1, low = r < 0.45;
    // 12/24 19:45 UTC クラウド 山崎の持ち主（act bot --mobile 1941 の526秒 倒れ★★：段3 の円明寺川で『明智の備 3 一』の足軽の二十が命六割台→四割五分→一割九分と
    //   続けて入り、四割五分ちょうどでは手当てが掛からなかった）：段5・6 と同じ二段（命七割を切ったら本人への刃を 0.35 まで・四割五分を切ったら 0.2）にする。?k1224ym2=0 で前
    const mid = K1224YM2 && r < 0.7;
    for (const g of rt.army.groups) {
      if (g.team !== 1) continue;
      if (low || mid) { if (!g._ym4Dm) g._ym4Dm = { v: g.dmgMultPlayer }; g.dmgMultPlayer = Math.min(g._ym4Dm.v ?? 1, low ? 0.2 : 0.35); }
      else if (g._ym4Dm) { g.dmgMultPlayer = g._ym4Dm.v; g._ym4Dm = null; }
    }
    F._ym4On = true;
  },
  update(rt, dt) {
    const F = rt.flags;
    // 11/27 cloud-06（main の K708『受けられない一撃を二割五分重く』・K674 一戦十任務の後、act bot で倒れた：山崎 715秒 阿閉の隊に囲まれ・賤ヶ岳 298秒 佐久間の別手）：
    //   深手で囲まれたか撃たれ続けたら、近い味方の組を本人の横へ寄せて守らせる（共通の sideGuard。敵の数と強さは変えない）
    sideGuard(rt, { key: '_yzGdT', shot: true, hp: 0.8, R: 80, cd: 12 });   // 山崎は野が広く味方の組が遠い（四十五m の内に組が無く寄らなかった）→八十m・八割から・十二秒ごと
    wakeBeside(rt);
    akUnstack(rt);
    liveSpeakers(rt);
    ymItsuwa(rt, dt, { stage: F.stage, taka: F.taka, saiGs: F.saiGs });
    if ((F._tfT = (F._tfT || 0) - dt) <= 0) { F._tfT = 0.5; tailFoeHide(rt); }   // 12/10 クラウドか：本の逸話（t01_yamazaki/itsuwa.js）
    // 11/21 cloud-06（司令塔：携帯の120秒で天王寺と並べる。本人の60m 内の味方 34人＝天王寺 144人の四分の一。羽柴の後備えの塊は80〜130m 先に立ったまま）：
    //   大返しの導入（段の前）の間だけ、本人に近い羽柴の後備えの塊四つを本人の後ろ・左右十〜二十m へ寄せて一緒に歩かせる（兵は足さない・K285）。本戦（段1）に入ったら元の持ち場へ戻す
    if (!(typeof window !== 'undefined' && window.__yamThinOff)) yamThin(rt, F);
    ymMemTrim(rt, dt);   // 11/28 K564 携帯の本物の兵を上限の内へ
    // 11/29 stall_kick 係（K659）：ymMemTrim は羽柴の後備え・列の後尾だけを外すので、ほかの見えない所で待つ組（明智方の後ろの備など）が残ると 250 を越えた。
    //   携帯だけ、見えない所で持ち場に待つ組の名の無い徒の兵を遠い順に外す（本人の組・名のある将・旗・馬・斬り合いは減らさない。パソコンは今まで通り）
    try { takatoMemCap(rt, dt, { cap: realCapOf(rt.def) }); } catch (e) { /* そのまま */ }
    // やり直した時、討たれた時に倒れた馬（死の姿）に乗ったまま戻る。馬を起こし、倒れた馬の列から外す（critic60：馬ごと横倒しのまま滑る。九6）
    //   戻しは player.mounted だけを戻し、兵の側（army.setMounted）は降りたまま。馬は場面の外（0,0,0）に残り、体だけが地面を滑った（11/6 の試し）
    const pl = rt.player, H = pl.mounted && pl.horse?.userData.horse;
    if (H && pl.u.alive && (H.dead || !pl.u.mounted || pl.horse.parent !== pl.u.mesh)) {
      H.dead = false; H.deadT = 0; if (H.real) H.real.oneK = null;
      const L = rt.army.fallenHorses, i = L ? L.findIndex((o) => o.h === pl.horse) : -1;
      if (i >= 0) L.splice(i, 1);
      pl.horseHp = Math.max(pl.horseHp || 0, 40);
      if (pl.u.mounted && pl.horse.parent !== pl.u.mesh) rt.army.setMounted(pl.u, false);
      if (!pl.u.mounted) { if (pl.horse.parent) pl.horse.parent.remove(pl.horse); pl.loose = null; rt.army.setMounted(pl.u, true, pl.horse); }
    }
    // 両軍の討死は onKill で数える。退いて消えた兵も alive=false になるため、全員を走査すると討死に混ざる。
    // 勝ち鬨と秀吉・官兵衛の言葉の間は、共通の「止めておいた勝ち」（殿の将を自分で討つと立つ）で先に締めない（11/6 の三度目：勝ちの二秒後に「合戦に勝利」で言葉が切れた）
    if (F.stage >= 6 && rt.heldWin) rt.heldWin = null;
    // 11/18 クラウド（山崎の持ち主）act bot：崩れた津田の隊と新手が、逃げずに斬り合いを続けていた（678秒・5回）。
    //   崩れた敵の隊でまだ逃げ出していない者の狙いを一秒ごとに外し、退き道へ向ける（共通の考えが回るまでの間に打ち合わない）
    if ((F._routSweepT = (F._routSweepT || 0) - dt) <= 0) {
      F._routSweepT = 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.routed) continue;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.perch && (u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0; }
      }
    }
    if (F.ending) return;
    // 序（備中の本陣と大返し）
    if (!F.stage) { if (F.k1902w) Ogaeshi.proFar?.(rt, true); if (F.pro) Ogaeshi.tick(rt, dt, this.ctx(rt)); return; }
    closeShooterDraw(rt, dt);
    const P = rt.player.u.pos;
    // 主人公が倒れている間（やり直しの札の間）は段を進めない。倒れたまま味方だけで勝ちにしない（critic60・三3）
    if (!rt.player.u.alive || rt.retryOpen) return;
    // 戦固有の寄せだけを点検し、退却・陣幕の迂回や任務の達成条件は変えない。
    // 11/18 クラウド 山崎の持ち主：act bot ★1「崩れた部隊が、また戦っている」（425秒 伊勢貞興の隊・斎藤利三の旗本）。
    //   崩れた明智の隊で、逃げずに狙いを持ったまま残る兵（傷で下がる名のある将・本人へ打ちかかっていた侍）の狙いを放す
    //   11/18 20:05 同じ★が550秒（溝尾の旗本・二陣）にまた出た＝半秒おきの間に狙いを拾い直していた→毎コマ放す（崩れた隊の兵だけ見る。軽い）
    {
      for (const g of rt.army.groups) if (g.routed && g.team !== rt.player.u.team) for (const u of g.units) {
        if (u.alive && !u.fleeing) { if (u.target || u.atk) { u.target = null; u.atk = null; u.aiT = 0; } u.cornerUntil = 0; u._fsT = rt.army.time; }
      }
    }
    // 11/19 03:30 クラウド 山崎の持ち主：act bot ★★（444秒 段3）高山隊の足軽が号令 move・隊速0 で二十秒立った→前の味方の三隊は、十五秒その場から動かない「進め」を着いた事にして構える
    if (F.stage >= 2 && F.stage <= 6 && rt.t >= (F.ymStuckAt || 0)) {
      F.ymStuckAt = rt.t + 5;
      for (const g of [F.taka, F.naka, F.hori]) {
        if (!live(g) || g.routed || g.order !== 'move' || g._tateRe) continue;
        const c = g.center?.(); if (!c) continue;
        const k = g._ymStk;
        if (!k || Math.hypot(c.x - k.x, c.z - k.z) > 1) { g._ymStk = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - k.t < 15) continue;
        g._ymStk = null;
        if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); } else { g.order = 'attack'; g.aggro = 20; g.seekRange = 26; }
      }
    }
    if (F.stage === 2) engageOnContact(rt, F.iseW);
    // 11/18 20:15 クラウド山崎の持ち主：act bot ★「すぐそばの敵が6秒なにもしない」（359秒 松田政近の隊の侍・号令 move）＝天王山の裾へ歩く途中で本人に触れても歩き続けた→触れたら着いた時と同じく打ちかかる
    if (F.stage === 2 || F.stage === 3) engageOnContact(rt, F.matsuda);
    // 11/28 22:10 UTC クラウド 山崎の持ち主（act bot --mobile 526秒「すぐそばの敵が6秒なにもしない」斎藤利三・号令 move）：
    //   段3で斎藤の隊・旗本が持ち場へ歩く途中に本人が八m 内へ入ったら、着いたことにして構え（hold・aggro 18）か寄せ（attack）へ移す
    if (F.stage === 3) { for (const g of F.saiGs || []) moveContact(rt, g); }
    else if (F.stage === 4) { for (const g of F.cntGs || []) engageOnContact(rt, g); }
    else if (F.stage === 6) {
      engageOnContact(rt, F.mimaki);
      if (F.mk2Go) engageOnContact(rt, F.mimaki2);
    }
    // 12/19 14:20 UTC クラウド 山崎の持ち主（act bot 722秒 ★『すぐそばの敵が6秒なにもしない』斎藤利三の隊・号令 attack）：
    //   段4 の始めに崩した斎藤の隊・旗本が、崩れの後に号令を attack へ戻されて本人のそばで立っていた。段4 より後は、崩した印の無い・号令が flee でない斎藤の組を半秒ごとに崩し直す。?k1219sai=0 で前
    if (F.stage >= 4 && K1219SAI && rt.t >= (F._saiReT || 0)) {
      F._saiReT = rt.t + 0.5;
      for (const g of F.saiGs || []) if (g && (!g.routed || g.order !== 'flee') && live(g)) rout(rt, g);
    }
    // 一度着いても、持ち場を離れた後に味方だけで敵を破って果たした事にしない。
    const field = F.stage === 2 ? HOLD : F.stage === 3 ? SAITO : F.stage === 4 ? Counter.STAND : F.stage === 5 ? ATSUJI : F.stage === 6 ? GOBO_PIN : null;
    const fieldActive = rt.player.u.alive && !rt.retryOpen;
    F.fieldAt = fieldActive && field && dist(P, field) < 30 ? F.stage : 0;
    // 11/18 21:15 クラウド山崎の持ち主：act bot の一回で⑤が210秒の刻限まで延びた（討ち取り77）＝阿閉の隊が持ち場から北へ押し出され、その隊と斬り合う本人が印から三十歩の外にいて「持ち場にいない」と見られた。
    //   ⑤は阿閉の隊の兵（崩れていない者）と十五歩内で斬り合っている間も持ち場にいると見る
    //   ②も同じ：伊勢・斎藤の先手と並河の新手を追って印から三十歩の外で斬り合う間も持ち場と見る（act bot の一回で②が154秒）
    if (fieldActive && F.stage === 2 && !F.fieldAt) {
      if (groupNearPlayer(F.iseW, P) || groupNearPlayer(F.namikawa, P)) F.fieldAt = 2;
      if (!F.fieldAt && F.w1) for (const g of F.w1) if (groupNearPlayer(g, P)) { F.fieldAt = 2; break; }
      if (!F.fieldAt && F.ushiroGs) for (const g of F.ushiroGs) if (groupNearPlayer(g, P)) { F.fieldAt = 2; break; }
    }
    // 斎藤勢を持ち場の外まで追って戦う時も、同じ務めに加わったと数える。
    if (fieldActive && F.stage === 3 && !F.fieldAt) for (const g of F.saiGs || []) if (g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15)) { F.fieldAt = 3; break; }
    // 反撃の旗本を岸の外まで追って受けている間も、中央を支えた時間に含める。
    if (fieldActive && F.stage === 4 && !F.fieldAt) for (const g of F.cntGs || []) if (g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15)) { F.fieldAt = 4; break; }
    if (fieldActive && F.stage === 5 && !F.fieldAt) for (const g of F.atsGs || []) if (g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15)) { F.fieldAt = 5; break; }
    // 御牧の殿を持ち場の外まで追って戦う時も、御坊塚の務めに加わったと数える。
    if (fieldActive && F.stage === 6 && !F.fieldAt) for (const g of F.gobo || []) if (g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15)) { F.fieldAt = 6; break; }
    // 二列目を追って持ち場の外で戦っている場合も同じ務めとして扱う。
    if (fieldActive && F.stage === 6 && !F.fieldAt && F.mk2Go && F.mimaki2 && !F.mimaki2.routed && F.mimaki2.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15)) F.fieldAt = 6;
    if (F.fieldAt === F.stage) { F.fieldJoined = true; F.fieldTime += dt; }
    // 11/14 クラウド：act bot で段2 が長引くと中川・高山の両隊が四人を切り、段3 の途中で即負けた（571秒）。一度だけ後続の足軽が両隊に追いつき、それでも崩れたら負け
    if (fieldActive && F.stage >= 2 && F.stage <= 4 && frontBroken(rt, F.naka) && frontBroken(rt, F.taka) && !F.frontRefilled) {
      F.frontRefilled = true;
      for (const g of [F.naka, F.taka]) if (g) { g.routed = false; g.morale = Math.max(g.morale || 0, 70); g.order = 'attack'; try { rt.army.spawn(g, [{ type: 'ashigaru', n: 8 }]); } catch (e) { /* 足せなければそのまま */ } }
      // 12/11 kaito_play_1211 の31（味方は前にいて一緒に戦う）：後ろの羽柴の備のうち前に近い三つを、中川・高山の持ち場へ寄せる。?k1211_17=0 で前
      if (!/[?&]k1211_17=0/.test(globalThis.location?.search || '')) {
        const fr = F.naka?.anchor || F.taka?.anchor;
        const cand = fr ? (rt.flags._fj || []).filter((q) => q && q.team === rt.player.u.team && !q.routed && aliveN(q) >= 8 && !q.isPlayerSquad).map((q) => ({ q, c: q.center?.() })).filter((o) => o.c).sort((x, y) => Math.hypot(x.c.x - fr.x, x.c.z - fr.z) - Math.hypot(y.c.x - fr.x, y.c.z - fr.z)) : [];
        cand.slice(0, 3).forEach(({ q }, k) => { const to = k === 1 && F.taka?.anchor ? F.taka.anchor : F.naka?.anchor || fr; q._fjWoke = true; q.stay = false; q.fixed = false; q.noEngage = false; q.order = 'attack'; q.anchor = { x: to.x + (k - 1) * 8, z: to.z + 4 }; q.aggro = Math.max(q.aggro || 0, 22); q.seekRange = Math.max(q.seekRange || 0, 40); });
      }
      rt.say('使番', '摂津の後続が追いついた！　中川・高山の列を継げ！', 3);
    }
    // 12/05 05:10 UTC クラウド 山崎の持ち主（act bot --mobile 557秒〔失〕：段4 に入って四十五秒、本人は立て直す印 (-18,-8) で溝尾の旗本と打ち合っていたのに、
    //   筋書きで南へ下げた中川・高山の両隊が下がる途中で四人を切って即負けた）：段4 で本人が持ち場で支えている間に崩れた時は、一度だけ列が持ち直す（下がった兵が戻る）。持ち場にいなければ負け
    else if (fieldActive && F.stage === 4 && frontBroken(rt, F.naka) && frontBroken(rt, F.taka) && F.fieldAt === 4 && !F.frontRallied) {
      F.frontRallied = true;
      for (const g of [F.naka, F.taka]) if (g) { g.routed = false; g.morale = Math.max(g.morale || 0, 70); g.order = 'attack'; try { rt.army.spawn(g, [{ type: 'ashigaru', n: 6 }]); } catch (e) { /* 足せなければそのまま */ } }
      rt.say('高山右近', '退いた者は戻れ！　この旗の下で槍を揃えよ！', 3);
    }
    //   05:25：直した後の act bot 550秒〔失〕＝持ち直した六人ずつも四十秒で切れた（本人は印から二十 m で打ち合い中）。段4 は「崩れた中央を立て直す」段なので、
    //   本人が持ち場で支えている間は両隊が崩れても負けにせず、持ち場を八秒離れた時だけ負け
    // 先陣や渡河でも、本人が持ち場や敵のそばで支えている最中に味方だけの損耗で即負けにしない。
    // 持ち場を離れたままなら従来どおり負ける。
    // 12/11 kaito_play_1211 の19・31（act bot 514→522秒：段4 に入って八秒、新しい持ち場へ走る間に負け＝札を読んで走る間も無い）：
    //   段に入って四十秒は持ち場へ向かう間として負けにしない（その間も両隊が崩れていれば、着いた後の八秒で決める）。?k1211_17=0 で前
    else if (fieldActive && F.stage >= 2 && F.stage <= 4 && frontBroken(rt, F.naka) && frontBroken(rt, F.taka) && !/[?&]k1211_17=0/.test(globalThis.location?.search || '') && rt.t - (F.st0 || 0) < 40) { /* 新しい持ち場へ向かう間 */ }
    else if (fieldActive && F.stage >= 2 && F.stage <= 4 && frontBroken(rt, F.naka) && frontBroken(rt, F.taka) && ((F.fieldAt === F.stage ? (F.cntOffT = 0) : (F.cntOffT = (F.cntOffT || 0) + dt)) < 8)) { /* 本人が支えている */ }
    else if (fieldActive && F.stage >= 2 && F.stage <= 4 && frontBroken(rt, F.naka) && frontBroken(rt, F.taka)) { this.lose(rt, '前で支える中川・高山の隊が崩れた'); return; }
    // 池田勢は主人公の脇に付く（離れたら寄る・近ければ戦う）
    if (live(F.ikeda) && (F.escT = (F.escT || 0) - dt) <= 0) {
      F.escT = 0.5;
      const c = F.ikeda.center();
      const far = c ? Math.hypot(c.x - P.x, c.z - P.z) : 0;
      // 兵だけ速めても隊の要は行軍時の速度のまま。渡河・迂回の下知を保ったまま隊ごと追いつかせる。
      if (F.stage >= 2) F.ikeda.speed = far > 12 ? 5 : 4.3;
      // 遠く遅れた時は道々の小競り合いに足を止めず、主人公の所まで駆け寄る（kaito 一5：味方の隊も同じ速さで目標へ）
      //   主人公の駆け足（約5m/秒・player.js）に足軽の駆け足（4.3）は追いつけないので、離れた間だけ主人公と同じ速さにする
      for (const u of F.ikeda.units) { if (u._run0 == null) u._run0 = u.run; u.run = far > 12 ? Math.max(u._run0, 5) : u._run0; }
      //   行き先は主人公が六歩より動いた時だけ置き直す（半秒ごとに置き直すと隊が組み直しを繰り返し、浅瀬の段で七十も遅れた）
      //   浅瀬の段は、行き先を渡った北の岸に一度だけ決めて主人公と並んで駆ける（主人公を追って行き先を置き直すたびに、
      //   隊は下知の合図を待って一秒止まり、七十 m 遅れた。critic60・一5）
      if (F.stage === 1) {
        // 到着の段は疲れた足で街道を歩く（March が行き先を決める）。11/18 K358：本人が先へ駆けると池田勢が後ろに残り、
        //   前が空の野原になった（874×402 の写真）。十四 m より離れたら本人の前へ追いつき、追いついたら先陣の陣へ戻る
        // 11/19 06:15 クラウド 山崎の持ち主：⑥写真（300秒）と描かずの数えで、段1の終わり（280〜296秒）本人が先陣の前で斎藤勢の十二人に当たる時、
        //   本人の十二 m 内の味方が一〜三人だった（池田勢は追いつくと先陣の陣へ戻っていた）。本人の二十二 m 内に敵がいる間は、池田勢を本人のそばへ寄せて掛からせる
        const foeNear = rt.army.units.some((o) => o.alive && !o.gone && o.team === 1 && !o.fleeing && !o.group?.routed && !o.isStruct && dist(o.pos, P) < 22);
        if (c && foeNear && far > 6) {
          F.ikeda.speed = 5;
          if (F.ikeda.order !== 'move' || !F.ikeda.dest || dist(F.ikeda.dest, P) > 5) { F.ikeda.order = 'move'; F.ikeda.dest = { x: P.x, z: P.z + 3 }; }
          F.ikeda.onArrive = (g) => { g.order = 'attack'; g.aggro = 24; g.seekRange = 30; g.onArrive = null; };
        } else if (c && foeNear) {
          if (F.ikeda.order !== 'attack') { F.ikeda.order = 'attack'; F.ikeda.aggro = 24; F.ikeda.seekRange = 30; F.ikeda.onArrive = null; }
        } else if (c && far > 14) {
          F.ikeda.speed = 5;
          if (F.ikeda.order !== 'move' || !F.ikeda.dest || dist(F.ikeda.dest, P) > 8) {
            F.ikeda.order = 'move'; F.ikeda.dest = { x: P.x + 3, z: P.z - 6 };
            F.ikeda.onArrive = (g) => { g.speed = 2.4; g.order = 'move'; g.dest = { x: March.JOIN.x + 8, z: March.JOIN.z + 6 }; g.onArrive = (q) => { q.order = 'hold'; }; };
          }
        } else for (const u of F.ikeda.units) u.run = u._run0;
      }
      else if (F.ikeda._tateRe && (F.ikeda.order === 'move' || F.ikeda.order === 'path') ||
          (F.stage >= 3 && F.stage <= 5 || F.stage === 7) && F.ikeda.order === 'move' && F.ikeda.onArrive) {
        // 前衛・殿の段でも柵や陣幕の迂回を終えるまで待つ。追従で上書きすると同じ障害物へ戻り続ける。
        // 主人公の渡河が済んでも池田勢は北岸まで渡る。反撃の北岸への移動・追撃の陣幕の迂回も、着く前に追従で下知を消さない。
      } else if (c && far > 9) { if (F.ikeda.order !== 'move' || !F.ikeda.dest || dist(F.ikeda.dest, P) > 6) { F.ikeda.order = 'move'; F.ikeda.dest = { x: P.x, z: P.z + 3 }; } F.ikeda.onArrive = null; }
      else if (F.ikeda.order === 'move' && !F.ikeda.onArrive) { F.ikeda.order = 'attack'; F.ikeda.aggro = 24; F.ikeda.seekRange = 30; }
    }
    // 逃げて遠くへ去った明智勢は消す（本物の兵の数を次の備に残す）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && (u.fleeing || u.group?.routed) && !u.group?.honjin && dist(u.pos, P) > 60) rt.army.despawn(u);
      // 11/18 ナ三：本人のそばで逃げ号令のまま 3 秒動かない射手・兵は、見えない所へ退いたことにして消す（6秒棒立ち）
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.team !== 1 || !(u.fleeing || u.group?.routed) || u.group?.honjin) continue;
        const o = u._gcP;
        if (o && Math.hypot(o.x - u.pos.x, o.z - u.pos.z) < 0.6) { u._gcN = (u._gcN || 0) + 1; if (u._gcN >= 3) rt.army.despawn(u); }
        else { u._gcN = 0; u._gcP = { x: u.pos.x, z: u.pos.z }; }
      }
    }
    // 11/18 22:50 クラウド山崎の持ち主：act bot ★「行き先があるのに20秒動かない兵」（895秒 味方の新手の侍二人・(25,-163)＝光秀の本陣の陣幕の奥の隅）。
    //   城の門 (47,-187) へ向かう味方が幕の内を突っ切ろうとして東の幕に当たり止まった。幕の内で三秒動かない味方の隊は、
    //   幕の口（南・x 15〜21）から出て楯の東の端を回ってから元の行き先へ（光秀の退きの道と同じ）。それでも十秒出られない兵は、本人から遠ければ幕の陰で隊へ戻った事にする
    if (F.stage >= 5 && (F.makuT = (F.makuT || 0) - dt) <= 0) {
      F.makuT = 1;
      const inMaku = (q) => q.x > HONJIN_A.x - 8.5 && q.x < HONJIN_A.x + 8.5 && q.z > HONJIN_A.z - 6.5 && q.z < HONJIN_A.z + 6.5;
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.team !== rt.player.u.team || u === rt.player.u || !u.group || u.group.isPlayerSquad || !inMaku(u.pos)) { if (u._mkT) u._mkT = 0; continue; }
        const g = u.group, o = u._mkP;
        if (o && Math.hypot(o.x - u.pos.x, o.z - u.pos.z) < 0.6) u._mkT = (u._mkT || 0) + 1; else { u._mkT = 0; u._mkP = { x: u.pos.x, z: u.pos.z }; }
        if (u._mkT >= 13 && dist(u.pos, P) > 25) { rt.army.despawn(u); continue; }
        if (u._mkT < 3 || g._makuRe || g._tateRe || !(g.order === 'move' || g.order === 'attack') || !g.dest || inMaku(g.dest) || g.dest.z > HONJIN_A.z + 6) continue;
        const back = g.dest, after = g.onArrive, ord = g.order;
        const legs = [{ x: HONJIN_A.x, z: HONJIN_A.z + 11 }, { x: HONJIN_A.x + 13, z: HONJIN_A.z + 14 }];
        g._makuRe = true;
        const go = (i) => {
          g.order = 'move'; g.dest = legs[i];
          g.onArrive = (gg) => { if (gg.dest !== legs[i]) return; if (i + 1 < legs.length) go(i + 1); else { gg.order = ord; gg.dest = back; gg.onArrive = after; gg._makuRe = false; } };
        };
        go(0);
        const leg0 = legs[0];
        rt.after(20, () => { if (g._makuRe && (g.dest === leg0 || g.dest === legs[1])) { g.order = ord; g.dest = back; g.onArrive = after; g._makuRe = false; } });
      }
    }
    // 12/12 18:20 UTC クラウド 山崎の持ち主（act bot★★ 451〜496秒：秀吉の旗本 F.hideG が下知 hold→attack・持ち場が本人の所へ替わって本陣から前へ歩き、
    //   付いて歩く後ろの列（depth.js hatamoto）ごと我が備の通り道に重なって、味方 5〜13人が遠景の大軍の中に埋もれた。書き手は共通の寄せ）：
    //   秀吉の旗本は本陣（HIDE の六m 前）から動かさない。一秒ごとに見て、下知・持ち場が替わっていれば戻す。?k1212hg=0 で前
    if (F.hideG && !/[?&]k1212hg=0\b/.test(globalThis.location?.search || '') && (F.hgT = (F.hgT || 0) - dt) <= 0) {
      F.hgT = 1;
      const g = F.hideG, a = g.anchor;
      if (!g.routed && (g.order !== 'hold' || g.dest || !a || Math.abs(a.x - HIDE.x) > 1 || Math.abs(a.z - (HIDE.z - 6)) > 1)) {
        g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g.stay = true; g.fixed = true;
        g.anchor = { x: HIDE.x, z: HIDE.z - 6 }; g.facing = Math.PI; g.seekRange = 8; g.aggro = 4;
      }
    }
    // 12/23 10:15 UTC クラウド 山崎の持ち主（act bot --mobile 516秒★★『秀吉の旗本』27人・重なり16組・号令 hold・行き先の種類27・持ち場27・qualityAbstract26
    //   ＝持ち場は別々で、本陣で構えて立つ兵が皆遠くの考えの間引き（押し合いを通らない軽い兵）になり、本陣の前の一点に詰んだまま二十秒）：
    //   本陣の旗本（g.honjin・羽柴も明智も）が hold で立つ間は、軽い兵の重なりを共通の farSeparate で解く（0.7秒に一度 0.25m・歩けて塀を跨がない所だけ・
    //   持ち場・数・強さは同じ＝本能寺・天王寺と同じ手）。?k1223hsp=0 で前
    if (rt.army.farSeparate && (F.hspT = (F.hspT || 0) - dt) <= 0 && !/[?&]k1223hsp=0\b/.test(globalThis.location?.search || '')) {
      F.hspT = 0.5;
      for (const g of rt.army.groups) {
        if (!g || !g.honjin || g.routed || g.order !== 'hold') continue;
        for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.isPlayer && !u.mounted && !u.fleeing && !u.atk && !u.perch && !u.climb && !u.downed) rt.army.farSeparate(u, false);
      }
    }
    // 12/23 13:35 UTC クラウド 山崎の持ち主（act bot --mobile 13:00 623秒 倒れ★★＝受けた傷 侍217 の全部が『明智光秀の旗本』・段2 で本人は (-30,20) 辺り）：
    //   描かずの照らしで、光秀の旗本（hold・fixed・seekRange 8）の侍が本陣 (29,-249) から百八十 m 前の味方の列まで出て、段2〜4 に本人を斬っていた
    //   （隊の持ち場そのものも本陣を離れて前へずれていた）。光秀が退く⑥より前は、持ち場を本陣へ戻し、本陣から四十 m を越えた旗本の兵は本陣へ帰す
    //   （数・強さは同じ。⑥の退きは pursuit.js のまま）。?k1223hjl=0 で前
    if (F.mitsuG && !F.mitsuRetreat && F.stage >= 2 && F.stage <= 5 && (F.hjlT = (F.hjlT || 0) - dt) <= 0 && !/[?&]k1223hjl=0\b/.test(globalThis.location?.search || '')) {
      F.hjlT = 1;
      const g = F.mitsuG, H = { x: HONJIN_A.x, z: HONJIN_A.z + 4 };
      if (!g.routed && g.order !== 'retreat') {
        if (!g.anchor || Math.hypot(g.anchor.x - H.x, g.anchor.z - H.z) > 6) { g.anchor = { ...H }; g.order = 'hold'; g.dest = null; }
        g.units.forEach((u, i) => {
          if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.woundOut || dist(u.pos, H) < 40) return;
          u.target = null; u.atk = null; u.moveTo = { x: H.x + ((i % 5) - 2) * 1.6, z: H.z - Math.floor(i / 5) * 1.6 }; u.aiT = 4;
        });
      }
    }
    // 11/17 K358 iMac n-k15（長：味方の厚みで囲みを割る）：敵は強いまま（K360⑦）。本人が三人より多く囲まれたら、四十五歩の内の味方の組（二つまで）が本人の所へ駆け寄って囲みを割る
    if (F.stage >= 1 && (F.surT = (F.surT || 0) - dt) <= 0) {   // ①の先陣へ駆けつける道でも斥候に囲まれて倒れた（iPhone 横の通し 11/17）
      F.surT = 0.5;
      let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - P.x) < 5 && Math.abs(u.pos.z - P.z) < 5 && dist(u.pos, P) < 4.5) n++;
      if (n >= 3) {
        // 前で支える中川・高山の隊は持ち場から動かさない（両方崩れると負け）
        const near = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && g.count >= 4 && g !== F.naka && g !== F.taka).map((g) => { const c = g.center(); return { g, d: c ? dist(c, P) : 1e9 }; }).filter((x) => x.d < 45 && x.d > 3).sort((a, b) => a.d - b.d).slice(0, 2);
        for (const { g } of near) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.path = null; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; }
      }
    }
    // 段4 の命の手当て（下の ?k1212ym4）を段4 の外へ持ち越さない
    if (F._ym4On && F.stage !== 4 && !(K1213YM3 && F.stage === 3) && !(K1224YM2 && F.stage === 2)) { F._ym4On = false; for (const g of rt.army.groups) if (g._ym4Dm) { g.dmgMultPlayer = g._ym4Dm.v; g._ym4Dm = null; } }
    if (fieldActive && F.stage >= 2 && F.stage <= 6) this.kAssist(rt, dt);
    if (F.stage === 1) March.tick(rt, dt, this.ctx(rt));
    else if (F.stage === 2) {
      // 11/28 16:15 UTC クラウド 山崎の持ち主（K175・act bot --mobile 445秒：段2の始めに持ち場の印へ四秒で着き、六秒なにも起きない★★）：
      //   持ち場の十二 m 内に着いたら、すぐ斎藤の先手を寄せ、川越しの鉄砲を鳴らす（六秒後の下知を先にするだけ・敵の数と強さは同じ）
      // 11/29 01:10 UTC クラウド 山崎の持ち主（K175・act bot --mobile 406秒★★：段2の始め 403秒に十二m 内で声が出て、印の十m 内に入った 406秒には声が三秒前＝着いて六秒なにも起きない扱い）：
      //   声と寄せを印の輪（十m）の内＝九m で起こす（着いたその時に右近の声・敵の数と強さは同じ）
      // 11/30 15:50 UTC kaito2 毎時（act bot --mobile 384秒★★：段2の始め三秒で印の輪の縁（九〜十m）に着き、九m の内へ入らず前へ出たので声も寄せも無かった）：
      //   bot の輪（十m）より一m 外の十一m で起こす（一秒に五歩なので、声は輪に入る二秒の内に出る）
      if (!F.s2Arr && P && dist(P, HOLD) < 11) {
        F.s2Arr = true;
        for (const g of F.w1 || []) if (g && !g.routed) { g.stay = false; g.order = 'attack'; g.aggro = 14; g.seekRange = 30; }
        rt.army.play('volley', { x: -24 * WD, z: -14 * WD }, 1.0);
        // 11/28 23:10 UTC クラウド 山崎の持ち主（K175・act bot --mobile 395秒：段2の始めに持ち場へ着いて六秒なにも起きない★★）：
        //   斎藤の先手は四十五m 北にいて seekRange 30 の外＝寄って来なかった。着いたら近い方の先手を本人の六m 前へ歩かせ（着けば attack）、右近が声を掛ける（数と強さは同じ）
        const near = (F.w1 || []).filter((g) => g && !g.routed && g.center()).sort((a, b) => dist(a.center(), P) - dist(b.center(), P))[0];
        if (near && dist(near.center(), P) > 20) { near.order = 'move'; near.dest = { x: P.x, z: P.z - 6 }; near.path = null; near.onArrive = (q) => { q.onArrive = null; if (!q.routed) q.order = 'attack'; }; }
        rt.say('高山右近', 'よう来た！　斎藤の先手が寄せて来るぞ、前を受けよ！', 3);
      }
      // 11/18 K358：持ち場の前の敵を早く払うと、段の終わり（170秒）まで本人が一分ほど野に立つだけだった（描かずの通し 316〜376秒）。
      //   （16:35 クラウド 山崎の持ち主 K175：act bot 402秒 持ち場の印で六秒なにも起きない→八秒を五秒に）
      //   持ち場の三十二 m 内に敵がいない時が八秒続いたら、斎藤の後手が北の岸から川を越えて寄せる（三度まで・段の終わり前だけ。旅の紙「待つ間に斎藤の後手」）
      if ((F.qT = (F.qT || 0) - dt) <= 0) {
        F.qT = 1;
        let foe = false;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.fleeing && !u.group?.routed && dist(u.pos, HOLD) < 32) { foe = true; break; }
        F.quiet2 = foe ? 0 : (F.quiet2 || 0) + 1;
        // 12/05 16:20 UTC クラウド 山崎の持ち主（K175・act bot --mobile 423秒★★：段2 の持ち場で敵が二十〜二十五m 先に立ち、六秒どちらも寄らなかった）：
        //   本人の十四m 内に敵がいない時が四秒続いたら、持ち場の三十二m 内でいちばん近い明智の隊を本人へ寄せる（数と強さは同じ・新手は足さない）
        if (foe && F.fieldAt === 2 && P) {
          let best = null, bd = 1e9, movableD = 1e9;
          for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.fleeing && !u.group?.routed) {
            const d = dist(u.pos, P);
            if (d < bd) bd = d;
            if (u.group && !u.group.stay && dist(u.pos, HOLD) < 32 && d < movableD) { movableD = d; best = u; }
          }
          F.idle2 = bd > 14 ? (F.idle2 || 0) + 1 : 0;
          if (F.idle2 >= 4 && best) {
            F.idle2 = 0;
            const g = best.group; g.order = 'move'; g.dest = { x: P.x, z: P.z - 5 }; g.path = null; g.aggro = Math.max(g.aggro || 0, 18); g.seekRange = Math.max(g.seekRange || 0, 30);
            g.onArrive = (q) => { q.onArrive = null; if (!q.routed) q.order = 'attack'; };
          }
        } else F.idle2 = 0;
        const kWait2 = !ymKOk(rt);
        if (F.fieldAt === 2 && F.quiet2 >= 5 && (rt.t - F.st0 < 158 || kWait2) && (F.ushiroGs || []).length < (kWait2 ? 5 : 3)) {
          F.quiet2 = 0;
          const k = (F.ushiroGs = F.ushiroGs || []).length;
          ymReserve(rt, 9);
          const g = enemyGroup(rt, { name: '斎藤の後手', faction: 'akechi', anchor: { x: (-14 + k * 8) * WD, z: -54 * WD }, facing: 0, width: 8, formation: 'line', order: 'move', aggro: 20, seekRange: 30, morale: 75, dmgMult: 0.45 },
            ak(knot(9)));
          g.dest = { x: HOLD.x + 4, z: HOLD.z - 6 }; g.onArrive = (q) => { if (!q.routed) q.order = 'attack'; };
          F.ushiroGs.push(g);
          rt.army.play('toki', { x: -10 * WD, z: -50 * WD }, 0.9);
          rt.say('高山右近', k ? '斎藤の後手が、また川を越えて来る！' : '斎藤の後手じゃ。川を越えて来るぞ、槍を揃えよ！', 3);
        }
      }
      const n = aliveN(F.w1) + aliveN(F.iseW) + aliveN(F.namikawa) + aliveN(F.ushiroGs);
      const frontN = Math.max(F.w1N, allN(F.w1)) + allN(F.iseW) + allN(F.namikawa) + allN(F.ushiroGs);
      // 時刻だけで健在の伊勢勢を押し返したと知らせない。実際の損耗・敗走を待つ。
      if (!F.isePushed && F.iseW && (F.iseW.routed || aliveN(F.iseW) <= allN(F.iseW) * 0.3)) {
        F.isePushed = true;
        report(rt, '中川様の手、伊勢貞興の手を押し返しました！');
      }
      // 前衛の押し合いは三分ほど（伊勢・斎藤の先手と、天王山からの新手。学び 十2）。押し返せば主力が展開して浅瀬へ
      // 持ち場で受けた時だけ数える。散った残兵で止まる時は三分半支えて寄せを退ける。
      // 寄り道・討死・再開の札の間に経過した時刻だけでは達成させない。
      if (F.fieldAt === 2) F.frontHoldT = (F.frontHoldT || 0) + dt;
      // 11/17 K358 iMac n-k15：戦が15分を越えるので、最短 170→110秒・持ちこたえの保険 210→150秒（七割を討つ条件はそのまま）
      // 11/18 K365 iMac n-k15：戦が820〜860秒。最短110→85秒・保険150→120秒
      // 11/19 K358 iMac n-k15（長：段1は大返しの場 K364 で数えない・段2〜7を7分前後に）：段2 85→65・保険120→95、段3 45/75→35/60、段5 65/100/120→50/80/95、段6 80/100→60/75、段4 counter.js 85→65、段7 pursuit.js 45→30・150→110
      // 持ち場で十分に戦った後、散った残兵を追って離れても空の陣へ戻らせない。
      const frontScattered = F.fieldTime >= 30 && rt.t - F.st0 > 120 && n <= frontN * 0.3;
      // 持ち場に加わって先手が全員退いた後は、空の陣に戻るか刻限を待つ必要はない。
      const frontCleared = F.fieldJoined && n === 0;
      // 十分に持ち場を支えた後、敵を追って離れた場合も、長い押し合いの後に先手を退かせる。
      const frontHeld = F.frontHoldT >= 65 && rt.t - F.st0 > 150;
      // K1756-41（12/31 長の指示・置き直す備が無ければ待ちを縮める）：持ち場で戦った後、本人の 40m 内に戦える敵がいない秒が 8 続けば、65 秒を過ぎた所で段を進める（兵は足さない）。?k1756y2=0 で前
      if (F.fieldJoined && !/[?&]k1756y2=0/.test(globalThis.location?.search || '') && rt.t - (F.y2T || 0) >= 1) {
        F.y2T = rt.t;
        F.y2n = rt.army.nearestEnemy?.(rt.player.u, 40, (o) => !o.fleeing && !o.isStruct && !o.noTarget) ? 0 : (F.y2n || 0) + 1;
      }
      if (fieldActive && ymKOk(rt) && (frontCleared || (rt.t - F.st0 > 65 &&
          ((F.fieldAt === 2 && n <= frontN * 0.3) || F.frontHoldT >= 95 || frontScattered || frontHeld || F.y2n >= 8)))) {
        // 次の段の知らせより先に実際の退却を命じ、健在の兵を討った扱いにしない。
        for (const g of [...F.w1, F.iseW, F.namikawa, ...(F.ushiroGs || [])]) rout(rt, g);
        this.stage(rt, 3);
      }
      if (K1224YM2 && F.stage === 2) this.lowHpGuard(rt);
    } else if (F.stage === 3) {
      //   利三は五十秒で旗本を前へ出す（押し合いの山）。斎藤本人は討てない。隊を崩す
      // 11/18 クラウド持ち主：斎藤の先の隊は段2で削れて段3の二十秒で崩れ、旗本が出る五十秒まで本人が行き先で敵の無い野に立っていた（描かずの数え 466〜491秒 二十歩内の敵0〜5）。先の隊が三割を切ったら十五秒からでも旗本を前へ出す
      if (!F.saiBack && (rt.t - F.st0 > 50 || (rt.t - F.st0 > 15 && aliveN(F.saito) <= allN(F.saito) * 0.3))) {
        F.saiBack = true;
        const g = F.saiReserve;
        if (live(g)) {
          g.stay = false; g.order = 'move'; g.dest = { x: SAITO.x + 6, z: SAITO.z + 2 };
          g.aggro = 24; g.seekRange = 34;
          g.onArrive = (q) => { if (!q.routed) q.order = 'attack'; };
        }
        rt.say('斎藤利三', '旗本、前へ出よ！　筑前の寄せを川へ押し戻せ！', 3);
      }
      const left = aliveN(F.saiGs), retreat = pressedOut(F, left, F.saiN, dt);
      // 討ち崩した後に九十五秒の床まで敵の無い野で待たせない（516〜541秒 二十歩内の敵0・一番近い敵50〜77歩）。旗本まで崩したら六十秒から次へ
      // 11/18 クラウド 山崎 ⑥：斎藤の二つの隊が一人残らず退いて札が「40人／40人」になっても、六十秒の床まで段3の札のまま野で待たされた（440秒の写真）。皆が退いたら六秒で次へ
      if (left > 0) F.s3Zero = 0; else if (!F.s3Zero) F.s3Zero = rt.t;
      const allOut = F.saiBack && F.s3Zero && rt.t - F.s3Zero > 6 && rt.t - F.st0 > 30;
      // 11/19 K358 iMac n-k15：本人が持ち場の外で戦い続けると段3が130秒止まった。九十秒で斎藤勢は川向こうへ退く（二度120秒に当たり120→90、毎回90秒に当たり→70）（退く下知を出してから次へ）
      const k3ok = ymKOk(rt);
      if (fieldActive && k3ok && rt.t - F.st0 > 70 && F.fieldTime >= 30 && left <= F.saiN * 0.6) { for (const g of F.saiGs || []) if (live(g)) rout(rt, g); this.stage(rt, 4); }
      else if (fieldActive && k3ok && ((allOut && F.fieldJoined) || (F.fieldAt === 3 && (left <= F.saiN * 0.25 || retreat) && rt.t - F.st0 > (F.saiBack && left <= F.saiN * 0.25 ? 35 : 60)))) this.stage(rt, 4);   // 11/18 K365 iMac n-k15：60/95→45/75秒
      // 12/13 00:20 UTC クラウド 山崎の持ち主（act bot --mobile 613秒 倒れ★★）：段3（円明寺川・斎藤利三の隊）で崩れたまま侍の太刀 26 を続けて受け、
      //   命六割九分から十九秒で倒れた。段3 だけ命の手当てが無かった→段4 と同じ手当て（命が四割五分を切ったら敵の組の本人への刃を弱める）を段3 にも。?k1213ym3=0 で前
      if (K1213YM3 && F.stage === 3) this.lowHpGuard(rt);
    } else if (F.stage === 4) {
      Counter.tick(rt, dt, this.ctx(rt));
      // 12/12 22:15 UTC クラウド 山崎の持ち主（act bot --mobile 688秒 倒れ★★）：段4（明智の盛り返し）で名の無い明智の四人（将の旗本の輪）に囲まれ、
      //   命十割から一秒で三割七分・五秒で倒れた（侍の一太刀 48）。段5・段6 と同じく、命が四割五分を切ったら敵の組の本人への刃を弱める（数・寄せ方・味方との斬り合いは同じ）。?k1212ym4=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1212ym4=0(&|$)/.test(location.search))) this.lowHpGuard(rt);
    } else if (F.stage === 5) {
      // 11/29 09:25 UTC クラウド 山崎の持ち主（K582・act bot --mobile 686秒 倒れ★★）：川の北岸で阿閉貞征の隊と新手に囲まれ、
      //   命十割から十秒で騎馬26・足軽22 の刃に削り切られた。追撃の段と同じく、本人の命が四割五分を切ったら、この二つの組の本人への刃だけ弱める
      // 12/05 15:30 UTC クラウド 山崎の持ち主（act bot --mobile 684秒 倒れ★★・同じ型）：最後の二太刀は『明智の備 2 二』『明智の備 13 一』の足軽（26）。命が四割五分を切ったら、そばの明智の備の本人への刃も同じに弱める
      //   （味方の組との斬り合い・数・寄せ方は同じ）
      // 12/05 18:30 UTC クラウド 山崎の持ち主（act bot --mobile 667秒 倒れ★★・同じ型）：阿閉の隊の弓・騎馬で六割まで削られた後、最後の二発は布陣図の『一の備 左（中川へ）』の鉄砲（十四m）と退く御牧兼顕の殿の鉄砲（三十七m）。
      //   命が四割五分を切ったら、布陣図の備（一の備・二の備）と御牧の組の本人への弾と刃も同じに弱める
      {
        const pu = rt.player.u, ratio = pu.maxHp > 0 ? pu.hp / pu.maxHp : 1, mid = K1224ATS && ratio < 0.7, mob = K1224YMB && pu.mobbed, low = ratio < 0.45 || ymWinded(rt) || (K1226YMX && mid && mob);   // K1226YMX：七割を切って囲まれた間も 0.2（act bot 0454 の715秒：命四割で囲まれ、名の無い三人組の侍の一太刀28＝上限の二割八分が 0.35 のまま通った）
        // 12/25 05:45 UTC クラウド 山崎の持ち主（act bot 0536 の 787秒 倒れ★★：命三割で『名の無い明智の四人』の侍の一太刀 26）：組の並びに無い組（名の無い組）は手当てが掛からず
        //   床が組の dmgMult のまま効いていた→手当ての間は本人の十五m 内の明智の兵の組も並びに足す（?k1225yml=0 で前）
        let gs = rt.army.groups;
        if (K1225YML && (low || mid || mob)) {
          gs = new Set(rt.army.groups);
          for (const u of rt.army.units) if (u.alive && u.team === 1 && u.group && !gs.has(u.group) && dist(u.pos, pu.pos) < 15) { gs.add(u.group); (F.ymExtraGs = F.ymExtraGs || new Set()).add(u.group); }
        } else if (F.ymExtraGs) { gs = new Set([...rt.army.groups, ...F.ymExtraGs]); F.ymExtraGs = null; }
        for (const g of gs) {
          if (g.team !== 1 || !(K1224YM5 || g === F.atsuji || g === F.mimaki || g === F.mimaki2 || g.name === '新手' || /^(明智の備|一の備|二の備)/.test(g.name || ''))) continue;
          if (low) { if (!g._ymLowDm) g._ymLowDm = { v: g.dmgMultPlayer }; g.dmgMultPlayer = 0.2; }
          else if (mid) { if (!g._ymLowDm) g._ymLowDm = { v: g.dmgMultPlayer }; g.dmgMultPlayer = Math.min(g._ymLowDm.v ?? 1, 0.35); }
          else if (mob) { if (!g._ymLowDm) g._ymLowDm = { v: g.dmgMultPlayer }; g.dmgMultPlayer = Math.min(g._ymLowDm.v ?? 1, K1225YMM ? 0.35 : 0.5); }
          else if (g._ymLowDm) { g.dmgMultPlayer = g._ymLowDm.v; g._ymLowDm = null; }
        }
      }
      // 12/26 04:40 UTC クラウド 山崎の持ち主（act bot 0322 の 691秒 倒れ★★：段5 の北へ歩く途中 (-24,-26) で、持ち場に構える布陣の『備の兵』十一人が
      //   十二m から一斉に本人へ出て、息5 のまま命92→0 を四秒）：構えて持ち場を守る備は列を崩して通りがかり一人を囲まない。段5 は構える『備の兵』の出る間合いを六m に
      //   （隣の列の者だけが打ちかかる。斬り合いが始まれば今まで通り。?k1226ymh=0 で前）
      if (K1226YMH && (F.ymHoldT = (F.ymHoldT || 0) - dt) <= 0) {
        F.ymHoldT = 1;
        for (const g of rt.army.groups) if (g.team === 1 && g.name === '備の兵' && g.order === 'hold' && g.aggro > 6) { g._ymAggro = g.aggro; g.aggro = 6; }
      }
      // 左（天王山）：実際に松田勢を押し返してから、秀長の前進と明智の旗倒れを知らせる。
      if (!F.matsudaBroken && F.matsuda && rt.t - F.st0 > 46 &&
          (F.matsuda.routed || aliveN(F.matsuda) <= allN(F.matsuda) * 0.3)) {
        F.matsudaBroken = true;
        report(rt, '左手、秀長様の旗が天王山を下り、松田勢を押しまする！');
        try { F.yfar?.tenno?.push('A', 0.7); F.yfar?.tenno?.rout?.('B', { minFight: 4, hideAfter: 40 }); } catch (e) { /* 遠景 */ }
        rout(rt, F.matsuda);
        for (const f of F.tennoFlags || []) { f.position.z -= 30; f.position.x += 12; f.position.y = rt.world.heightAt(f.position.x, f.position.z); }
        dropFlags(rt, F.akFlagsL, 2.5);
      }
      // 池田勢が浅瀬へ向かうだけで津田勢を破った事にしない。実際の損耗を待って旗と知らせをそろえる。
      if (!F.tsudaBroken && F.tsudaN > 0 && aliveN(F.tsuda) <= F.tsudaN * 0.3) {
        F.tsudaBroken = true;
        rout(rt, F.tsuda);
        dropFlags(rt, F.akFlagsR, 2.5);
        report(rt, '右手、津田の隊が崩れまする！');
      }
      const left = aliveN(F.atsGs);
      // 損耗して散った阿閉の残兵を北岸へ戻す。遠い味方を追わせたまま、
      // 主人公に持ち場の外で一人ずつ探させない。崩れた横隊は散開して応戦する。
      if (left <= F.atsN * 0.4 && live(F.atsuji) && !F.atsuji.routed &&
          (F.atsGatherT = (F.atsGatherT || 0) - dt) <= 0) {
        F.atsGatherT = 3;
        const g = F.atsuji;
        if (g.formation === 'line') {
          g.formation = 'loose';
          for (const u of g.units) if (u.alive && !u.fleeing) u.aiT = 0;
        }
        const c = g.center();
        if (c && dist(c, ATSUJI) > 20 && !g._tateRe && !(g.order === 'move' && g.dest && dist(g.dest, ATSUJI) < 1)) {
          g.stay = false; g.order = 'move'; g.dest = { ...ATSUJI };
          g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 24; q.seekRange = 32; };
        }
      }
      // 12/25 00:50 UTC クラウド 山崎の持ち主（act bot --mobile 0042 の 661秒★★「行き先の印に着いても六秒なにも起きない」：段5 の 56秒目に本人が阿閉の持ち場に着いた時、
      //   阿閉の兵は五十m 先で北へ離れていき、札も台詞も変わらなかった）：持ち場の十m 内に三秒いて阿閉の兵が二十五m 内にいなければ、残りの組を持ち場へ寄せ戻し、一度だけ声を出す。
      //   もう六割まで減らしていれば崩れたと見て段6 へ（下の締め）。?k1225ym5=0 で前
      if (K1225YM5 && fieldActive && rt.t - F.st0 > 45 && dist(P, ATSUJI) < 10) {
        const near = (F.atsGs || []).some((g) => g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 25));
        F.atsIdleT = near ? 0 : (F.atsIdleT || 0) + dt;
        if (F.atsIdleT >= 3 && !F.atsIdleCall) {
          F.atsIdleCall = true;
          for (const g of F.atsGs || []) if (live(g) && !g.routed && !g._tateRe) {
            g.stay = false; g.order = 'move'; g.dest = { ...ATSUJI };
            g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; q.aggro = 24; q.seekRange = 32; };
          }
          if (left > F.atsN * 0.6) report(rt, '阿閉の兵が引き返して参る！持ち場で迎え撃て！');
        }
      } else F.atsIdleT = 0;
      // 11/18 クラウド 山崎の持ち主：act bot ★1（643秒）阿閉の隊の騎馬が本人のすぐそばで6秒なにもしない→阿閉の侍・騎馬は二十五歩内の本人へ打ちかかる（命が半分を切ったら放す）
      if (live(F.atsuji) && !F.atsuji.routed && (F.atsDuelT = (F.atsDuelT || 0) - dt) <= 0) {
        F.atsDuelT = 0.5;
        const me = rt.player.u, on = me.alive && me.hp >= me.maxHp * 0.5;
        let challengers = 0;
        for (const u of F.atsuji.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.type === 'ashigaru' || u.type === 'gun' || u.type === 'bow') continue;
          const d = dist(u.pos, P);
          if (on && d < 25 && challengers < 2) { challengers++; if (u.target !== me) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); } }
          else if (u.target === me && (!on || challengers >= 2) && !(K1225BES && on && d < 4)) { u.target = null; u.aiT = 0; }
        }
      }
      const retreat = pressedOut(F, left, F.atsN, dt);
      // 11/17 K358 iMac n-k15：⑤が200〜270秒かかり戦が18〜20分になった。150秒を過ぎて阿閉の隊を半ば過ぎ（五割五分）まで減らしていれば崩れたと見る
      // 11/18 K365 cloud-06：act bot の一回で⑤が424秒かかり一戦が22分になった（指示書は15分）。持ち場にいれば220秒で崩れたと見る（本人が持ち場を離れた間は進めない）
      //   阿閉の隊を追って持ち場の外へ出た時も、260秒で崩れたと見る（act bot の一回で⑤が481秒・倒れた）
      // 11/18 夜50-18（連絡帳 cloud-24・45「長い」）：⑤が205〜260秒で一戦が17〜20分（act bot 1228秒の回は⑤が260秒・討ち取り75）。半ば崩れは120秒・六割、刻限は持ち場180秒・外210秒に縮める
      // 11/18 K365 iMac n-k15：段5が二回続けて上限150秒に当たった（一戦927・965秒）。150→120秒
      // 持ち場で十分戦って敵を減らした後、残兵を追って離れても空の持ち場へ戻らせない。
      const atsScattered = F.fieldTime >= 30 && rt.t - F.st0 > 115 && left <= F.atsN * 0.6;
      const atsIdleDone = K1225YM5 && F.atsIdleT >= 3 && left <= F.atsN * 0.6 && rt.t - F.st0 > 50;
      if (fieldActive && ymKOk(rt) && ((F.fieldJoined && left === 0 && rt.t - F.st0 > 50) || (F.fieldAt === 5 && (left <= F.atsN * 0.25 || retreat || (rt.t - F.st0 > 80 && left <= F.atsN * 0.6)) && rt.t - F.st0 > 50) || atsScattered || atsIdleDone)) {
        if (atsScattered) for (const g of F.atsGs || []) rout(rt, g);
        this.stage(rt, 6);
      }
    } else if (F.stage === 6) {
      // 殿が散って残りが行き先から離れた時も、主人公の方へ突きかからせる（勝ちまで行き詰まらない）
      const late = rt.t - F.st0 > 75;
      // 12/05 15:35 UTC クラウド 山崎の持ち主（act bot --mobile 754秒 倒れ★★）：御坊塚の殿で御牧兼顕の殿・御牧の手の者に囲まれ、命十割から九秒で騎馬24・侍12×3・鉄砲16 に削り切られた。
      // 命が七割を切ってからも連続で囲まれると、四割五分の手当てが間に合わない。本人への刃を先に一段弱める。
      {
        const pu = rt.player.u, ratio = pu.maxHp > 0 ? pu.hp / pu.maxHp : 1;
        for (const g of rt.army.groups) {
          if (g.team !== 1) continue;
          if (ratio < 0.7) { if (!g._ymLowDm) g._ymLowDm = { v: g.dmgMultPlayer }; g.dmgMultPlayer = ratio < 0.45 ? 0.2 : Math.min(g._ymLowDm.v ?? 1, 0.35); }
          else if (g._ymLowDm) { g.dmgMultPlayer = g._ymLowDm.v; g._ymLowDm = null; }
        }
      }
      // 11/19 k365-cloud-41（描かずの通し：殿の斬り合いが五十八秒無言）：御牧の二百が退かずに死ぬ様を二言
      if (!F.mimakiDone && !F.mkSay1 && rt.t - F.st0 > 20) { F.mkSay1 = true; if (live(F.mimaki)) rt.say('堀の侍', '御牧の手は退かぬ……一人残らず、ここで死ぬ気じゃ', 3.2); }
      if (!F.mimakiDone && !F.mkSay2 && rt.t - F.st0 > 40) { F.mkSay2 = true; if (live(F.mimaki)) rt.say('御牧兼顕', '殿が勝竜寺へ入られるまで、一歩も引くな！', 3); }
      // 持ち場で戦い始めても殿が離れて残る時は、刻限を待たず寄せる。
      // 12/25 16:10 UTC クラウド 山崎の持ち主（act bot --mobile 1556 の724秒★★：段6 の十九秒で御坊塚の印に着いたが、殿は三十六m 先で寄らず六秒なにも起きない）：
      //   本人が印（八m）に着いて十五m 内に殿が居ない時も、すぐ殿を本人へ突きかからせ、声を一つ（殿の数・強さは同じ）。?k1225ym6p=0 で前
      // 12/26 00:55 UTC クラウド 山崎の持ち主（act bot --mobile 0040 の830秒★★：印に着いた時、殿は三十二m 先で六秒の間に二十m までしか寄らず、札・台詞も変わらず）：
      //   F.fieldAt は印の三十m 内で 6 になるので、着いた時（九m 内）の『!F.fieldAt』は一度も真にならず、この寄せと声が出ていなかった。
      //   印の九m 内で、殿の崩れていない者が十五m 内に居ない時に寄せる（殿の数・強さは同じ）。?k1226ym6q=0 で前
      const K1226YM6Q = typeof location === 'undefined' || !/[?&]k1226ym6q=0(&|$)/.test(location.search);
      const mkNear15 = () => (F.gobo || []).some((g) => g && !g.routed && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.woundOut && dist(o.pos, P) < 15));
      // 12/26 02:50 UTC クラウド 山崎の持ち主（act bot --mobile 0236 の811秒★★：段6 の十三秒で印に着いても殿は五十二m 先・六秒で三十六m・札も台詞も変わらず）：
      //   遊び手は印の十m 内で『着いた』と見る（playbot.js）が、ここは九m 内だけ見ていた。十一m 内に広げ、御牧の殿が尽きていれば二の手が声を出して寄せる（?k1226ym6r=0 で前）
      const K1226YM6R = typeof location === 'undefined' || !/[?&]k1226ym6r=0(&|$)/.test(location.search);
      const atPin6 = (K1226YM6Q ? !F.mkPinSay && dist(P, GOBO_PIN) < (K1226YM6R ? 11 : 9) && !mkNear15() : !F.fieldAt && dist(P, GOBO_PIN) < 9) && !(typeof location !== 'undefined' && /[?&]k1225ym6p=0(&|$)/.test(location.search));
      if (atPin6 && !F.mkPinSay && live(F.mimaki) && !F.mimaki.routed) { F.mkPinSay = true; F.mkT = 0; rt.say('御牧兼顕', '来たか、羽柴の者！　この塚の前で止めてくれる！', 3); }
      else if (K1226YM6R && atPin6 && !F.mkPinSay && live(F.mimaki2) && !F.mimaki2.routed) {
        F.mkPinSay = true; F.mkT = 0; rt.say('明智の侍', '御牧様の仇じゃ！　塚の前で討ち取れ！', 3);
        if (!F.mk2Go) { F.mk2Go = true; F.mimaki2.stay = false; F.gobo.push(F.mimaki2); F.guardN += allN(F.mimaki2); }
      }
      if ((late || F.goboHoldT >= 15 || atPin6) && (F.mkT = (F.mkT || 0) - dt) <= 0) {
        F.mkT = 3;
        for (const g of [F.mimaki, F.mk2Go ? F.mimaki2 : null]) {
        if (!live(g) || g.routed) continue;
        g.stay = false;
        const c = g.center();
        // 障害物を避ける途中の下知は残す。同じ所へ呼ぶたびに経路を作り直さない。
        if (!(g.order === 'move' && g._tateRe)) {
          g.order = c && dist(c, P) > 30 ? 'move' : 'attack';
          if (g.order === 'move' && (!g.dest || dist(g.dest, P) > 6)) {
            g.dest = { x: P.x, z: P.z };
            g.onArrive = (q) => { if (!q.routed) q.order = 'attack'; };
          }
        }
        g.aggro = 40; g.seekRange = 60;

        }
      }
      // 遠くに散っただけの健在な殿も数える。移動の下知で呼び戻し、討たずに達成させない。
      let left = aliveN(F.gobo);
      if (F.fieldAt === 6) F.goboHoldT += dt;
      // 11/18 クラウド 山崎の持ち主：act bot「ちょっと簡単すぎる・もっと強い奴と斬り合いたい」（26分で275人・名のある将は本人1〜2）。
      //   御牧兼顕と殿の侍は、本人が二十五歩内に居る間、本人へ打ちかかる（足軽は味方と斬り合う）。本人の命が半分を切ったら放す（紀州と同じ）
      if ((F.mkDuelT = (F.mkDuelT || 0) - dt) <= 0) {
        F.mkDuelT = 0.5;
        const me = rt.player.u, on = me.alive && me.hp >= me.maxHp * 0.5;
        let challengers = 0;
        for (const g of [F.mimaki, F.mimaki2]) for (const u of (live(g) && !g.routed && g.units) || []) {
          if (!u.alive || u.fleeing || u.woundOut || (u.type !== 'samurai' && u.type !== 'busho')) continue;
          const d = dist(u.pos, P);
          if (on && d < 25 && challengers < 2) { challengers++; if (u.target !== me) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); } }
          else if (u.target === me && (!on || challengers >= 2) && !(K1225BES && on && d < 4)) { u.target = null; u.aiT = 0; }   // 12/25 k1225bes：四m 内の者は放さない（共通の engageNear が付けた狙いを半秒ごとに外して立たせていた）
        }
      }
      // 殿が半ばまで減ったら、二列目の御牧の手の者が前へ出る（夜50-18）
      if (!F.mk2Go && live(F.mimaki2) && left <= F.guardN * 0.55 && (!K1903C || rt.t - F.st0 > 20)) {
        F.mk2Go = true;
        const g = F.mimaki2; g.stay = false; g.order = 'move'; g.dest = { ...GOBO_PIN }; g.aggro = 30; g.seekRange = 44;
        F.gobo.push(g); F.guardN += allN(g); left = aliveN(F.gobo);
        g.onArrive = (q) => { if (q.routed) return; q.order = 'attack'; };
        rt.army.play('toki', g.center() || GOBO_PIN, 1.0);
        rt.say('明智の侍', '御牧様を討たすな！　二の手、かかれ！', 3);
      }
      // 刻限だけで殿を討ち破った事にしない。主人公が御坊塚の前へ着き、殿が実際に減ってから追撃へ進む。
      // 11/19 K358 iMac n-k15：本人が御坊塚の前に着かず段6が181秒止まった（act bot）。二分で殿は崩れる（持ち場の外でも）
      // 持ち場で殿と戦った後、散った最後の兵を遠くで倒しても、空の持ち場へ戻るまで止めない。
      // 12/24 20:20 UTC クラウド 山崎の持ち主（sen bot --mobile 2016 の842秒★★：段6 の四十八秒で御坊塚の印に着いた時、殿は一人残らず崩れて（押43/0）六秒なにも起きず、六十秒の床の854秒まで待たされた）：
      //   殿が尽きて本人が持ち場に三秒居たら、六十秒を待たずに追撃へ（殿の数・強さは同じ）。?k1224ym6=0 で前
      const goboCleared = (rt.t - F.st0 > 60 || K1224YM6 && left === 0 && F.goboHoldT >= 3 && rt.t - F.st0 > 20) && ((left === 0 && F.goboHoldT > 0) || (F.goboHoldT >= 30 && left <= F.guardN * 0.25));
      // 長く持ち場で戦い、殿にも損耗が出た後は、障害物の向こうに残った兵で止めない。
      const goboStalled = rt.t - F.st0 > 180 && F.goboHoldT >= 60 && left <= F.guardN * 0.8;
      if (fieldActive && !F.mimakiDone && (goboCleared || goboStalled || (F.fieldAt === 6 && left <= F.guardN * (late ? 0.4 : 0.25) && rt.t - F.st0 > 60) || (rt.t - F.st0 > 120 && F.goboHoldT >= 30 && left <= F.guardN * 0.6))) { this.mimakiBroken(rt); return; }
      // 11/21 kaito：光秀本人が刃で傷を負った（命が六割を切った）ら、殿の崩れを待たず追撃へ（斬れるのに終わらない、を無くす）
      { const mu = F.mitsuU; if (!F.mimakiDone && mu && rt.t - F.st0 > 12 && mu.alive && !mu.gone && (mu.woundOut || mu.hp <= mu.maxHp * 0.6) && rt.player.u.alive && !rt.retryOpen) { this.mimakiBroken(rt); return; } }
      if (F.mitsuRetreat) Pursuit.mitsuUnstick(rt, dt);   // 11/18 クラウド k365-cloud-38：段6で退き始めた旗本の重なりも見張る
    } else if (F.stage === 7) Pursuit.tick(rt, dt, this.ctx(rt));
  },
};

// 目標の並び（goals5.js の def.goals5）：5つの場所と行い。「敵を何人討つ」は入れない。崩す備は倒した数を出す
const at = (n) => (rt) => (rt.flags.stage ?? 0) > n;
t01_yamazaki.goals5 = () => TEXT.slice(1).map((text, i) => {
  const k = i + 1, gs = [null, null, 'w1', 'saiGs', 'cntGs', 'atsGs', 'gobo', 'rearGs'][k];
  return { kind: 'stage', k: i, text, noun: NOUN[k], check: at(k), ...(gs ? { groups: (rt) => [].concat(rt.flags[gs] || [], k === 2 ? [rt.flags.iseW, rt.flags.namikawa].filter(Boolean) : []) } : {}) };
});
STAGES.t01_yamazaki = TEXT.slice(1).map((t, i) => (i ? [t, (rt) => (rt.flags.stage ?? 0) >= i + 1] : [t]));

// bot：近い敵（逃げる者・討てない者は追わない）を突き、いなければ段の行き先へ。浅瀬の段は川を渡りきるまで寄り道しない
t01_yamazaki.botBrain = (b, inp, { goTo, patientStrike }) => {
  const F = b.flags, p = b.player, u = p.u;
  if (!u.alive || F.ending || F.holdPlayer) return;
  if (!F.stage && !F.pro) return;
  // 淀川の深みに入ったら、敵を追う前に西岸へ戻る。
  if (F.stage && u.pos.x > yodoX(u.pos.z) - 12 && b.world.waterDepthAt(u.pos.x, u.pos.z) > 0.85) {
    inp.guardHold = false;
    goTo(p, inp, yodoX(u.pos.z) - 16, u.pos.z, 1);
    return;
  }
  // 主力を破った後は達成地点へ戻る。近くの残兵を追うと、持ち場の外で段が止まる。
  const cleared = F.stage === 3 ? aliveN(F.saiGs) <= F.saiN * 0.25
    : F.stage === 5 ? aliveN(F.atsGs) <= F.atsN * 0.25
    : F.stage === 6 && aliveN(F.gobo) <= F.guardN * (b.t - F.st0 > 120 ? 0.6 : b.t - F.st0 > 75 ? 0.4 : 0.25);
  if (cleared) {
    const pin = F.stage === 3 ? SAITO : F.stage === 5 ? ATSUJI : GOBO_PIN;
    inp.guardHold = false;
    goTo(p, inp, pin.x, pin.z, 2.5);
    return;
  }
  // 追撃が長引いたら散った殿を追わず門へ向かい、門前の守りと決着をつける。
  if (F.stage === 7 && (F.pStep || b.t - F.st0 > 130 || aliveN(F.rearGs) <= Math.max(2, allN(F.rearGs) * 0.2))) {
    inp.guardHold = false;
    if (F.pStep) inp.k.delete('KeyW');
    else goTo(p, inp, Pursuit.GATE.x, Pursuit.GATE.z, 2.5);
    return;
  }
  const ok = (o) => !o.fleeing && !o.noTarget && !o.invuln && !o.group?.routed && Math.abs(o.pos.y - u.pos.y) < 3 && (!F.stage || o.pos.x < yodoX(o.pos.z) - 12);
  // ①は高山の陣の右の持ち場で受ける（逃げる斎藤勢を追って川の北へ一人で深入りしない。遊ぶ人も行き先の▼の所で戦う）
  //   ④の立て直しも中央の岸で受ける（寄せる旗本を追って岸を離れると、食い止めた時が数えられない）
  const inHold = (o) => F.stage === 2 ? dist(o.pos, HOLD) < 30 : F.stage === 4 ? dist(o.pos, Counter.STAND) < 26 : true;
  const e = b.army.nearestEnemy(u, !F.stage ? 8 : F.stage === 1 && F.mStep !== 1 ? 5 : 12, (o) => ok(o) && inHold(o));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
    patientStrike(p, inp, e, d, true);
    return;
  }
  inp.guardHold = false;
  // 隊の真ん中は、逃げる者を除いた構える者だけで取る（崩れて北へ逃げる隊を追って勝竜寺城まで行かない）
  const c = (gs) => { const L = [].concat(gs || []).flatMap((g) => (g ? g.units : [])).filter((o) => o.alive && !o.gone && ok(o)); if (!L.length) return null;
    return { x: L.reduce((s, o) => s + o.pos.x, 0) / L.length, z: L.reduce((s, o) => s + o.pos.z, 0) / L.length }; };
  let t = HOLD;
  if (!F.stage) { t = Ogaeshi.botTarget(F); if (!t) return; }
  else if (F.stage === 1) t = (F.mStep === 1 && c(March.foes(F))) || March.JOIN;
  else if (F.stage === 2) { const w = c([F.w1, F.iseW].flat()); t = w && dist(w, HOLD) < 30 ? w : HOLD; }
  else if (F.stage === 3) t = c(F.saiGs) || SAITO;
  else if (F.stage === 4) { const w = c(F.cntGs); t = w && dist(w, Counter.STAND) < 24 ? w : Counter.STAND; }
  else if (F.stage === 5) t = c(F.atsGs) || ATSUJI;
  // 殿が先に倒れた時も、⑥の達成を確かめる御坊塚の前へ進む。本陣の前は印から四十四歩離れている。
  else if (F.stage === 6) t = (aliveN(F.gobo) > (F.guardN || 0) * 0.4 && c(F.gobo)) || GOBO_PIN;
  else t = (!F.pStep && c(F.rearGs)) || Pursuit.GATE;
  goTo(p, inp, t.x, t.z, 2.5);
};
// 途中から続ける（battle_checkpoint.js）：CP1 備中の急報の後・CP2 姫路を出た後・CP3 山崎の布陣・CP4 中央の膠着の後・CP5 明智崩れの前（指示書）。
//   序の三幕と山崎の七段の始まりを順に流し直す
const resumeFn = (k) => function (rt) { if (k === 'p1' || k === 'p2' || k === 'p3') Ogaeshi.resumeScene(rt, this.ctx(rt), Number(k[1])); else if (k === 1) this.toYamazaki(rt, true); else this.stage(rt, k); };
t01_yamazaki.resumeSteps = ['p1', 'p2', 'p3', 1, 2, 3, 4, 5, 6, 7].map((k) => [k, resumeFn(k)]);
t01_yamazaki.checkpointStep = (rt) => { const F = rt.flags; return F.stage >= 1 && F.stage <= LAST ? F.stage : !F.stage && F.pro ? 'p' + F.pro : null; };
t01_yamazaki.resumeAt = (rt, step) => {
  if (typeof step === 'string') return Ogaeshi.SCENE[Number(step[1])]?.at || null;
  return [null, MARCH0, March.JOIN, HOLD, SAITO, Counter.STAND, ATSUJI, GOBO_PIN][step] || null;
};
withGuard(t01_yamazaki);

t01_yamazaki.holdUnstack = true; t01_yamazaki.stackRetreat = true;   // 11/18 クラウドを：act bot 865秒 光秀の旗本13人が退き口 (49,-166) に重なる★（retreat の止まりも共通の渦の散らしへ）
t01_yamazaki.stackMove = true;   // 11/29 05:10 UTC クラウド 山崎の持ち主（K564：act bot --mobile 291秒『羽柴の後備え 13 一』7人が move・行き先無で本人の四十m 内 (106,125) に重なり『散らし 無』。akUnstack は間引かれた兵だけで近い兵は外れる）：move の組も共通の渦の散らしへ（信貴山・箕作・岐阜と同じ）
// K690：大返しの間は右下に「大返しを飛ばす」（押せば山崎の手前へ）
t01_yamazaki.canSkip = (rt) => (Ogaeshi.canSkip(rt) ? '大返しを飛ばす' : '');
t01_yamazaki.skip = (rt) => { if (Ogaeshi.canSkip(rt)) Ogaeshi.skipToYamazaki(rt, t01_yamazaki.ctx(rt)); };
// 12/12 07 UTC クラウド 山崎の持ち主（全アカウント最優先・重さ）：段の途中で出る明智の名の将（馬つき・具足）を一コマで作る山
//   （描かず・iPhone 横の真似 _f19_hikkakari 430秒：427.7秒 ③の斎藤利三の隊 83ms）を、支度で形を温めて取り置く（army_reserve.js warmNamedLater・def.namedLater）。
//   姿の鍵は出る時と同じ（ak＝明智の旗と具足の色）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
//   ⑦の津田信春（36ms）も同じく温める（五人＝namedKeepMax 5）。④の堀秀政の隊（53ms）は queue 'rest'（将が先・残りは一コマ二人ずつ）
t01_yamazaki.namedLater = ['斎藤利三', '溝尾茂朝', '阿閉貞征', '御牧兼顕', '津田信春'].map((name) => ({ type: 'busho', faction: 'akechi', o: { flag: AK.flag, mon: AK.flag, armor: AK.armor, name, horse: true, ...(name === '御牧兼顕' || name === '津田信春' ? {} : { mustLive: true }) } }));
t01_yamazaki.namedKeepMax = 5;
// 12/06 kaito「山崎だけどどこが布陣図通りなの？」：開戦前の布陣図に、布陣の表（docs/fujin/t01_yamazaki.md）の隊を全部、戦場の持ち場の所へ名と駒で置く。
//   持ち場は戦の中で各隊を立てる所（anchor）。人数は表の数（?yzfj1206=0 で前の、立った隊だけの図）
const YZ_AT = { 高山右近: { x: -42 * WD, z: 18 * WD }, 中川清秀: { x: -74 * WD, z: 20 * WD }, 池田恒興: { x: 66 * WD, z: 30 * WD }, 羽柴秀長: { x: -104 * WD, z: 26 * WD }, 黒田官兵衛: { x: -118 * WD, z: 44 * WD },
  堀秀政: { x: 10 * WD, z: 70 * WD }, 加藤光泰: { x: 78 * WD, z: 36 * WD }, 丹羽長秀: { x: 30 * WD, z: 132 * WD }, 織田信孝: { x: 8 * WD, z: 138 * WD }, 中村一氏: { x: -58 * WD, z: 64 * WD }, 羽柴秀吉: { ...HIDE },
  斎藤利三: { ...SAITO }, 伊勢貞興: { x: -62 * WD, z: -38 * WD }, 松田政近: { x: -84 * WD, z: -46 * WD }, 津田信春: { x: 74 * WD, z: -56 * WD }, 阿閉貞征: { ...ATSUJI }, 溝尾茂朝: { x: 0, z: -146 * WD },
  御牧兼顕: { ...ISE }, 勝竜寺城の留守: { ...SHORYUJI }, 明智光秀: { ...HONJIN_A } };
if (typeof location === 'undefined' || !/[?&]yzfj1206=0(&|$)/.test(location.search)) t01_yamazaki.introFujin = () => {
  const T = FUJIN_TABLE.t01_yamazaki, out = [];
  if (!T) return out;
  T.sides.forEach((sd, i) => { for (const r of sd.rows) { const nm = String(r.taisho || '').split(/[・（]/)[0].trim(), p = YZ_AT[nm]; if (p) out.push({ team: i === 0 ? 0 : 1, name: nm, x: p.x, z: p.z, men: r.n || 1000 }); } });
  return out;
};
// 12/12 物差し（docs/specs/all_battles_friend_rules_1212.md 問い1）：細かい段の札を、まとめた任務の名で出す（段の判定・ピンは変えない）
const K1212_GROUPS = [
  [/備中|姫路|摂津|街道|舟を見届け|急報を受け|軍議/, '備中から富田まで大返しで急ぐ'],
  [/高山右近|斎藤勢/, '高山右近の陣で斎藤勢を押し返す'],
  [/川を渡り|中央を立て直す/, '円明寺川で明智の中央と戦う'],
  [/阿閉/, '川の北岸で阿閉貞征の隊を破る'],
  [/御坊塚|勝竜寺/, '退く明智軍を勝竜寺城まで追う'],
  [/追い落とせ|鉄砲組を討て|殿を討て/, '天王山と淀川に残る明智の組を討つ'],
];
t01_yamazaki.missionGroups = K1212_GROUPS;
if (t01_yamazaki.missionHeading) t01_yamazaki.missionHeading = monoHeading(K1212_GROUPS, t01_yamazaki.missionHeading);
// 12/25 11:30 UTC クラウド 山崎の持ち主（K1497「チェックマークが頻繁に現れると簡単すぎる」・act bot --mobile 描かず 1114：勝った後の続きの三段で、
//   右上の⑥『天王山と淀川に残る明智の組を討つ』が 865・897・930秒と二十七秒ごとに〔済〕→開き直し→〔済〕を三度くり返した）：
//   ⑥は続きの三段の最後が済んだ時だけ〔済〕にし、途中の段では開いたまま次の段へ。済んだ⑥は締めで消さず残す（前は最後の段の後に⑥の行ごと消えた）（木津川口の monoKeepOpen と同じ。段・敵の数・強さは同じ）。?k1225ymo=0 で前
if (typeof location === 'undefined' || !/[?&]k1225ymo=0(&|$)/.test(location.search)) {
  const keep = { rt: null, includes(id) {
    const dp = this.rt?.flags?.dp;
    if (id !== 'mono5') return false;
    if (this.rt?.objectives?.find((x) => x.id === 'mono5')?.state === 'done') return true;   // 最後の段で〔済〕になった⑥は、締めの片付け（objRemove）で消さず五つの〔済〕と並べて残す
    if (!dp?.steps) return false;
    for (let j = (dp.i ?? -1) + 1; j < dp.steps.length; j++) if (dp.steps[j]?.kind === 'fight' && !dp.steps[j].skip) return true;
    return false;
  } };
  t01_yamazaki.monoKeepOpen = keep;
  const mh = t01_yamazaki.missionHeading;
  if (mh) t01_yamazaki.missionHeading = (rt) => { keep.rt = rt; return mh(rt); };
  const st0 = t01_yamazaki.stage;
  t01_yamazaki.stage = function (rt, ...a) { keep.rt = rt; return st0.call(this, rt, ...a); };
}
export { t01_yamazaki };

import { toyotomiMore } from './toyotomi_more.js';
import { sideGuard } from './guard_refill.js';   // 11/27：深手で囲まれたら近い味方の組が横を守る
import { FUJIN_TABLE } from './fujin_table.js';
import { drainSteps } from './setup_steps.js';
import { allyGroupK } from './bhelp.js';
import { castleBoardFenceK } from './props.js';
toyotomiMore(t01_yamazaki, 't01_yamazaki');   // K674：勝った後の続きの段（一戦10任務）
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t01_yamazaki, [['御坊塚', MOUND], ['勝竜寺城', SHORYUJI], ['宝積寺', HIDE]]);
