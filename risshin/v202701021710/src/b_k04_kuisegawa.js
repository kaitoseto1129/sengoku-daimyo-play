// ======================================================================
// 徳川編 4　杭瀬川の戦い（慶長五年九月十四日・1600）　関ヶ原の前日の前哨戦。徳川方（東軍）が負ける。調べは docs/battle_refs/k04_kuisegawa.md
// 大垣城を出た島左近・蒲生備中の五百が杭瀬川を西へ渡り、赤坂の側の田（中村の陣の目の前）で刈田をして挑発し、追われると川を越えて退くふりをする。
// 中村一栄の先手が川を東へ渡って追うと、葦の原に伏せた明石全登（宇喜多）の八百と、引き返した左近の本隊が三方から打ち掛かる。
// 中村の先手は崩れ、家老の野一色頼母は深田で討たれる。有馬豊氏の隊が赤坂の側の岸で受け、東軍は退く。
// 主人公は中村一栄の先手の侍大将。史実どおり追撃は失敗する。勝ちの形は「頼母の横で伏兵を食い止め、川を西へ渡り、有馬の陣まで逃げ込む」。
// 段：①赤坂の側の田で刈田の島の兵に槍を入れる（退くふり） ②退く島の兵を追って浅瀬を東へ渡る ③葦の伏兵を頼母の旗の横で食い止める ④川を西へ渡って退く ⑤有馬豊氏の陣へ
// 軍勢（AP の 9・10・13、AQ の 3・6、AT の 4）：両軍とも史実の兵数（西軍 千三百・東軍 六千）を、一人を十二人（携帯は二十人）に見立てた陣形の塊（備）で置く。
//   塊は本人の近くで本物の兵に替わり（KIT の wake）、塊どうしは数で押し合う（b_yasen.js の fieldTick）。見せかけの大軍・軽い乱戦・遠くの板の軍勢は置かない。
// 総大将：家康は北西の奥の岡山（赤坂）の本陣で旗本に囲まれて動かない。三成は大垣城（地図の外）で場に出ない。左近は史実で前に出た将なので前にいるが討てない。
// 旗：家康の旗本だけが徳川の葵。中村の隊は紋が確かめられないので丸、有馬豊氏の隊は有馬家の左三つ巴（外様の隊に葵は立てない・11/6）。西軍は石田（島左近・蒲生）と宇喜多（明石全登）だけ。
// 向き（11/4 夜に布陣図どおりへ直した）：赤坂の岡山（東軍）が北西、大垣城（西軍）が南東。杭瀬川はその間を流れ、東軍は川を東へ渡って追い、西へ渡って退く。
//   並びの座標（+x が赤坂の側）で書き、T() で地図の向きへ回す。川はどこでも膝から腰の深さで渡れる（遅くなる）。
// 地形：国土地理院の標高（dem_kuisegawa.js・tools/dem.mjs の kuisegawa）。岡山〜南一色の実の 2.5km を 270 に縮め、標高も同じ縮めで引く。岡山の頂に家康の本陣、北西の隅に金生山。
// ======================================================================
import { SHIME } from './shime_1231.js';
import { k652Escort } from './k652_escort.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
import { localPoint } from './army_local_way.js';
import { weatherSees } from './weather_gameplay.js';
const WD = wideOf('k04_kuisegawa');   // K834 共通の倍（field_wide.js）
import * as THREE from 'three';
import { plumeTuftGeo, plumeTuftMat } from './world_grass.js';
import DEM from './dem_kuisegawa.js';
import { demSample } from './dem.js';
import { mudTex } from './nature.js';
import { nobori, hasa } from './props.js';
import { sfx } from './audio.js';
import { gauss, enemyGroup, allyGroup, nm } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { MEM_TIGHT } from './settings.js';
import { withGuard } from './toyo_bot.js';
import { fieldButai, fieldTick, routButai, lightPos } from './b_yasen.js';
import { butaiTick } from './butai.js';
import { addSite } from './map_sites.js';
import { farSight } from './far_sight.js';
import { STAGES, KILLS } from './stages.js';
import { timeslipField } from './timeslip_field.js';
import { install as installHaisen } from './k04_kuisegawa/haisen.js';   // 両軍の備の層・左近が追うのを止める・東軍敗北の札とその夜（toku15 の 4）
import { sakonNearTick, fillWakeTick } from './k04_kuisegawa/sakon_follow.js';   // 12/19 ⑤「押して来る島左近の旗本」の一戦で左近の旗本を本人の四十m 先へ（?k1219sk=0 で前）
import { waveIdleTick } from './k04_kuisegawa/wave_idle.js';   // 12/28 着いた逆寄せの新手が枠から漏れて立つのを近い味方か本人へ（?k1227nw=0 で前）
import './k04_kuisegawa/gamo_guns.js';   // 12/23 K582 蒲生備中の段の堤の陰の鉄砲は持ち場から撃ち、前の槍組だけ本人へ（?k1223gn=0 で前）
import { isEn, addEn } from './i18n.js';
import { ikkoMemCap } from './echizen_ikko/memcap.js';   // 11/22 K564 記憶4GB 以下の携帯（予算205）で本物の兵を予算の内へ（越前一向・木津川口と同じ手）
import { realCapOf } from './device_tier.js';
import { RANKS } from './state.js';   // 12/25 本人の組（身分の槍組）   // K564 11/28 携帯の本物の兵の上限
// K516 英語版：英語の時だけ戦の字の英訳を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k04_kuisegawa.js')).default); } catch (e) {} }

// 布陣は「並びの座標」（+x が赤坂の東軍の側・−x が大垣の西軍の側）で書き、T() で地図の向きへ回す（11/4 夜・布陣図どおり）。
// 実地では赤坂の岡山が北西、古戦場の推定地の南一色が南東、大垣城はさらに南東（地図の外）。並びの +x を岡山の向きに合わせる。
const ROT_C = -0.81395, ROT_S = -0.58093, O_L = { x: 70, z: -20 };
// K834 広い戦場：並びの座標から地図への写しに WD 倍を掛ける（布陣・川・持ち場は全部この写しを通る）。L は逆。
const T = (x, z) => { const a = x - O_L.x, b = z - O_L.z; return { x: (ROT_C * a - ROT_S * b) * WD, z: (ROT_S * a + ROT_C * b) * WD }; };
const L = (p) => ({ x: (ROT_C * p.x + ROT_S * p.z) / WD + O_L.x, z: (-ROT_S * p.x + ROT_C * p.z) / WD + O_L.z });
const LX = (p) => (ROT_C * p.x + ROT_S * p.z) / WD + O_L.x;   // 12/12 クラウド 杭瀬川の持ち主（K564）：L(p).x と同じ。兵ごと毎コマの見分けで入れ物を作らない
const Y = (a) => { const v = T(O_L.x + Math.sin(a), O_L.z + Math.cos(a)); return Math.atan2(v.x, v.z); };
const SPAWN = T(96, 8);
const FORD = T(44, 4);                          // 渡る所（川の中ほど）
const GAP1208 = !/[?&]gap1208=0\b/.test(globalThis.location?.search || '');   // 12/08 kaito「ギチギチしすぎ・もっと開かせていい」
const G3_1212 = !/[?&]k1212g3=0\b/.test(globalThis.location?.search || '');   // 12/12 ③からも床の下限を四割（蒲生の組だけに効く）
const SP1212 = !/[?&]k1212sp=0\b/.test(globalThis.location?.search || '');   // 12/12 討てない将の打ち込まない間を四十秒に
// 12/12 クラウド 杭瀬川の持ち主（重さ・全アカウントの最優先）：act bot --mobile の描かずの通しで③の伏兵の出の一コマが 119ms（他は 35ms 以下）。
//   鉄砲衆・明石と左近の旗本（四十五人）を一コマで組んでいた→名のある将と物頭だけその場で、残りは一コマ二人ずつ（bhelp の queue:'rest'・数と並びと強さは同じ）。?k1212kq=0 で前
//   旗本は侍十・足軽四で元から護衛を足さない数（units.js retinueList）。'rest' だと先に出る二人だけで数えて護衛十三人を足すので noRetinue で前と同じ数に
const K1212KQ2 = !/[?&]k1212kq2=0\b/.test(globalThis.location?.search || '');
const KQ_CAMP_OFF = /[?&]k1212cm=0\b/.test(globalThis.location?.search || '');
const KQ_K780_OFF = /[?&]k1212cm2=0\b/.test(globalThis.location?.search || '');
const K1219MF_OFF = /[?&]k1219mf=0\b/.test(globalThis.location?.search || '');
const K1226D3_OFF = /[?&]k1226d3=0\b/.test(globalThis.location?.search || "");   // 12/26 ③の札の下の一行を変えない（前）
// 12/26 22:05 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 2153 の③156秒★★「63秒 任務札が変わらず敵もいない」。POSLOG＝122〜167秒、旗の横で
//   二十m 内に立つ敵は打ち掛からない刈田の殿の一人だけ（命100・討ち取り5のまま）なのに「敵が居る」と数えて頼母の呼びが四十五秒出なかった）：
//   二十m 内の立つ敵が一人だけなら呼びを掛ける（二人からは今まで通り待つ・呼ぶ組・数・強さは同じ）。?k1226st=0 で前
const K1226ST_OFF = /[?&]k1226st=0\b/.test(globalThis.location?.search || '');
let _f20n = 0;
const _f20 = (q) => { if (q.alive && !q.isStruct && !q.civ && !q.noTarget && !q.fleeing && !q.downed) _f20n++; return _f20n >= 2; };   // 二人目で探しを止める
const foes20 = (army, P) => { _f20n = 0; army.nearestEnemy(P, 20, _f20); return _f20n; };
const K1226MB_OFF = /[?&]k1226mb=0\b/.test(globalThis.location?.search || '');
const K1227M4_OFF = /[?&]k1227m4=0\b/.test(globalThis.location?.search || '');   // 12/27 ④でも二つの組に囲まれた時は打ち込む数を三人に（=0 で前）
const K1227GL_OFF = /[?&]k1227gl=0\b/.test(globalThis.location?.search || '');   // 12/27 近くに敵の無い攻めの旗本は構えで隊列を保つ（=0 で前）
const K1226RL_OFF = /[?&]k1226rl=0\b/.test(globalThis.location?.search || "");   // 12/26 ③の小休みで包みを閉じない（前）
const KQ_Q = !/[?&]k1212kq=0\b/.test(globalThis.location?.search || '') ? 'rest' : undefined;
// 12/12 13時 UTC クラウド 杭瀬川の持ち主（重さ）：②へ移る時の「退く島左近の兵」十五人と、④の「明石の後の手」十二人を一コマで組んでいた（描かずの数え 153秒 十六人 A.spawn 19ms）
//   → 侍はその場で、足軽は一コマ二人ずつ（bhelp の queue:'foot'）。数・並び・強さは同じ。?k1212kq3=0 で前
const KQ3 = !/[?&]k1212kq3=0\b/.test(globalThis.location?.search || '');
const BAIT = T(62, 4);                          // 島左近の兵が刈田をしている田（川を西へ渡った赤坂の側・中村の陣の目の前。11/6 史実どおりに）
const REED = T(-52, 0);                         // 葦の原（伏兵）
const RING = T(-18, 2);                         // 包みが閉じる所（葦の原の手前の深田）
const SHIMA_HIDE = T(-60, -52);                 // 左近の本隊が控える所（林の陰）
const AKASHI_HIDE = T(-46, 44);                 // 明石全登の伏兵（葦の中。11/8 葦の原の真ん中へ寄せ、遠くから歩いて来ないように）
// 葦の原（並びの座標の四角）：大垣の側の岸から深田の北へ、人の背より高い葦が茂る。伏兵はこの中に伏せる（11/8 critic60 二1・二4）
const REED_BED = { x0: -74, x1: -18, z0: 22, z1: 72 };
const ARIMA = T(78, -26);                       // 有馬豊氏の陣（赤坂の側の岸）
// 11/18 クラウド持ち主（描かずの数え）：追手が東の岸の九m手前（局所 x28）で止まり、本人が川へ着く前から十五m内の敵が0＝④は追手の無い散歩（journey 3「追手は川の中まで追って来る」）。
//   追手の止まる線を川の東の半ば（水は x37〜49）へ。渡り切りはしない（史実：有馬の隊が岸で受け、西軍は渡らず引いた）
// 11/19 04:40 クラウド持ち主（journey ④「追手は川の中まで追って来る」⑤「追手が有馬の槍の前で止まり」）：止まる線を川の半ば（x41）から西の岸の足元（水は x37〜49）へ。
//   有馬の槍（x64 前後）の手前で止まり、渡り切って陣へは入らない
const CHASE_X = 52;
const RETURN_BANK = T(68, 4);                   // 手勢の渡河先。主人公が殿に戻っても川へ引き返さない。
const FORD_MARK = T(64, 4);                     // 12/20 印「杭瀬川の赤坂の側の岸」の所（toStep の rt.marker('ford') と同じ）
const IEYASU = T(205, -150);                    // 赤坂の岡山の家康の本陣（国土地理院の標高で岡山の頂に当たる）
const RIVER = [[46, -260], [41, -90], [44, 60], [48, 260]].map(([x, z]) => { const p = T(x, z); return [p.x, p.z]; });
const SC = MEM_TIGHT ? 20 : 12;                 // 塊の一人が史実の何人か
// 史実の兵数（調べ：西軍 千三百＝島・蒲生 五百＋明石 八百、東軍 六千＝中村 四千＋有馬 二千）
const HIST = { saki: 1500, naka: 2500, arima: 2000, bait: 200, shima: 300, akashi: 800, hata: 600 };   // hata は岡山の家康の旗本（戦わない。数に入れない）
const A0 = HIST.saki + HIST.naka + HIST.arima, B0 = HIST.bait + HIST.shima + HIST.akashi;
// 11/17 クラウド K358（初めての目の写真 874×402）：右上の任務が「…明石全…」で切れた。携帯の二行に収まる長さに詰める
const STEP_TEXT = ['刈田の島左近の兵に槍を入れ、追い立てる', '退く島左近の兵を追い、杭瀬川を東へ渡る',
  '頼母の旗の横で、葦の伏兵を食い止める', '手勢を連れて杭瀬川を西へ渡り、赤坂へ退く', '赤坂の岸の有馬豊氏の陣まで逃げ込む'];
// 11/8 critic60（九3・五3）：両軍みな同じ黒い具足で、乱戦で敵味方が見分けられなかった。西軍（石田・宇喜多）は朱を帯びた茶の漆に（遊びの見分け。東軍は黒のまま）
const ARM = { tokugawa: 0x24221f, maru: 0x24221f, kuki: 0x22201e, ishida: 0x6b2e22, ukita: 0x5e3222 };
const WEST = new Set(['ishida', 'ukita']);
const NAKA = 'toyotomi', ARIMA_MON = 'kuki';   // 中村：家の紋の確かな史料が見つからず、豊臣恩顧の大名として主家の桐を手本に推した（K365 11/18 クラウド k365-cloud-38。前は丸）・有馬（左三つ巴）

// 標高は布陣の縮め（実の 2.5km を 270）に合わせて 1 を実の 9.4m で引き、高さは 0.22 倍（岡山はおよそ 9、北西の隅に金生山）
const XY = 9.39 / WD, DEM0 = demSample(DEM, RING.x * XY, RING.z * XY);
function height(x, z) {
  let h = (demSample(DEM, x * XY, z * XY) - DEM0) * 0.22;
  const l = L({ x, z });
  h += 0.2 * Math.sin(l.x * 0.05) * Math.cos(l.z * 0.04);
  h += 1.2 * gauss(l.x, l.z, 74, 0, 90);             // 赤坂の側の岸の堤
  return h;
}

const live = (g) => g && g.count > 0;
const KM_OFF = typeof location !== 'undefined' && /[?&]k1224km=0\b/.test(location.search);   // 12/24 川の映りを泥の色へ（=0 で前）
const WM_OFF = typeof location !== 'undefined' && /[?&]k1225wm=0\b/.test(location.search);   // 12/25 川の照りを鈍く（=0 で前）
// 12/30 K1756-117（文句表「0〜108秒は砂色の野原だけ。田も稲架も無い」）：始まりの所 (L 130,-18) から刈田 (52〜80) まで八十m が田の無い砂色の土だった。
//   その間の四十二m（L）を同じ稲の束で田に（道の筋は刈り跡・両脇は黄金の稲・足は遅くしない）。稲の株は葉の幅が三cm で遠目に消えていたので、幅のある葉と穂の株（ta7Geo）に替える（刈田の稲も）。?k1756k7=0 で前
const TA7 = !(typeof location !== 'undefined' && /[?&]k1756k7=0(&|$)/.test(location.search));
const TA7_WAY = (x) => -8 - Math.max(0, x - 100) * 0.35 + Math.max(0, 100 - x) * 0.3;   // 本人の歩く筋（L の座標）
// 1/02 10:40 UTC クラウド 杭瀬川の持ち主（⑥初めての人の目・40秒 874×402）：始まりの稲の株が、幅の広い黄色い紙を折った冠（折り紙）に見えた。
//   根＝葉の先の幅が片側7cm×横の伸ばし1.6＝一枚22cm の板で、面の向きが一枚まるごと同じ（根も先も同じ照り）＝平たい紙。
//   葉の幅を六割（先13cm）に細め、面の向きを根は外・先は上へ（一枚の中で照りが変わる）。面の数・株の数・描く回数は同じ。?k0102ta=0 で前
//   1/02 11:35 同じ持ち主：重さの帳の交互十二本で 95% が +12%（揺れの内か決めきれず）→測り直す（BUDGET_PAIR=1）まで既定は前の形。?k0102ta=1 で細い株
const TA9 = !(typeof location !== 'undefined' && /[?&]k0102ta=0(&|$)/.test(location.search));
// 実った稲の一株：幅のある葉と垂れた穂を六つに束ねた形（一株十八面＝前の細い葉の株の約六割）。刈り跡は同じ形を低くして使う
// 1/02 11:58 UTC クラウド 杭瀬川の持ち主（⑥初めての人の目・330秒 本人の周りの刈田・iPhone 横）：細くした株でも、近くの株が根から先まで一色の鮮やかな黄の
//   折った紙の扇に見えた。根＝葉（中ほど）と穂（先）がほぼ同じ濃い黄で、葉と穂の別が無く一枚の紙の色。刈り入れ時の稲は葉が枯れかけの灰がかった藁色で、
//   垂れた穂だけが黄金→葉の中ほどを落ち着いた藁色に、穂は黄金のまま、葉ごとの濃淡を広げる（頂点の色だけ・面の数・材質・描く回数は同じ）。?k0102tc=0 で前
const TC9 = !(typeof location !== 'undefined' && /[?&]k0102tc=0(&|$)/.test(location.search));
function ta7Geo() {
  const pos = [], nor = [], col = [], G = TC9 ? [[0.15, 0.13, 0.06], [0.37, 0.33, 0.15], [0.64, 0.47, 0.16]] : [[0.2, 0.17, 0.06], [0.44, 0.35, 0.12], [0.66, 0.48, 0.17]];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, ca = Math.cos(a), sa = Math.sin(a), h = 0.7 + (i % 3) * 0.14, r1 = 0.1 + (i % 2) * 0.1;
    const at = TA9 ? [[0.03, 0, 0.04], [r1, h, 0.042], [r1 + 0.26, h * 0.72, 0.01]] : [[0.03, 0, 0.05], [r1, h, 0.07], [r1 + 0.26, h * 0.72, 0.015]];
    const P = at.map(([r, y, w]) => [[ca * r - sa * w, y, sa * r + ca * w], [ca * r + sa * w, y, sa * r - ca * w]]);
    for (const [q, k] of [[P[0][0], 0], [P[0][1], 0], [P[1][1], 1], [P[0][0], 0], [P[1][1], 1], [P[1][0], 1], [P[1][0], 1], [P[1][1], 1], [P[2][1], 2]]) {
      pos.push(...q); if (TA9) { const o = [0.72, 0.38, 0.2][k], u = Math.sqrt(1 - o * o); nor.push(ca * o, u, sa * o); } else nor.push(ca * 0.35, 0.94, sa * 0.35); const m = TC9 ? 0.8 + ((i * 5) % 6) * 0.06 : 0.9 + (i % 2) * 0.14; col.push(G[k][0] * m, G[k][1] * m, G[k][2] * m);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const TA7_OK = (x, z) => Math.hypot(x - 88, z + 30) > 15 && !(x > 104 && z > 20) && (!TA8 || Math.hypot(x - 132, z - 10) > 16);   // 有馬の陣の幕と中村の本手・中村の二の手の立つ所は空ける
// 12/31 クラウドせ K1756-117 の残り（12/31 b2「始まりを撮ると足元はまだ砂色で田が写らない」）：本人は L(130,-18) から西を向いて始まるが、
//   稲は L 126 より西だけで、始まりの所とその前の十m は道の筋（刈り株の背 15cm＝写らない）・地面は砂に近い 0.4,0.33,0.18 だった＝足元が砂色の野。
//   稲と土の色を L 146 まで延ばし、田の土を湿った刈田の色に、刈り株の背を 32cm に、田を畦（乾いた低い畦の束）で十四m×十七m に区切る。?k1231ta=0 で前
const TA8 = TA7 && !(typeof location !== 'undefined' && /[?&]k1231ta=0(&|$)/.test(location.search));
const TA7_X1 = () => (TA8 ? 146 : 126);
const AD_OFF = typeof location !== 'undefined' && /[?&]k0102ad=0\b/.test(location.search);   // 1/02 乾いた畦の色を田の土へ寄せる（=0 で前）
const DB_OFF = typeof location !== 'undefined' && /[?&]k1225db=0\b/.test(location.search);   // 12/25 深田の外周の畦を乾いた道に・泥にむら（=0 で前）
const WO_OFF = typeof location !== 'undefined' && /[?&]k1223wo=0\b/.test(location.search);   // 12/23 手傷だけの頼母の組を陣の奥へ（=0 で前）
const NB_OFF = typeof location !== 'undefined' && /[?&]k1223nb=0\b/.test(location.search);   // 12/23 23:15 act bot 2254（頼母の組が一人だけ攻めの下知で行き先無しに立つ 607〜683秒）：戦える者が一人になったら陣の奥へ（=0 で前）
// 一時的に倒れた兵は待つが、戦線離脱した兵を撤退待ちに数えない。
const canReturn = (u) => u.alive && !u.gone && !u.dying && !u.woundOut && !u.evacuatedWound;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const K1219MG = !/[?&]k1219mg=0\b/.test(globalThis.location?.search || '');   // 12/19 23:15 行軍の列を着いた後に槍を揃えて待たせ、遠ければ外す（?k1219mg=0 で前）
const K1225MG = !/[?&]k1225mg=0\b/.test(globalThis.location?.search || '');   // 12/25 行軍の列はカメラの百十m の外の兵だけ外す（?k1225mg=0 で前＝本人が七十m 離れたら列ごと）
const K1220PU = !/[?&]k1220pu=0\b/.test(globalThis.location?.search || '');   // 12/20 02:15 攻めの備が逃げる敵だけを前に棒立ちしない（追い討ち・?k1220pu=0 で前）
const fl = (list, flag) => list.map((s) => ({ ...s, o: { flag, ...(WEST.has(flag) && s.type !== 'busho' ? { armor: ARM[flag] } : {}), ...(s.o || {}) } }));

// 旗の横の間（③）の頼母の一声。同じ文は二十秒に一度しか出ないので四つずつ回す
const LULL_COME = ['葦が揺れた、次が来るぞ', '槍を下ろすな、まだ来る', '葦の中から来る、槍を向けよ', '足音が近い、構えよ'];
const LULL_HOLD = ['旗を守れ、ここで踏みとどまるぞ', '息を整えよ、葦の奥にまだおる', '一歩も退くな、旗はここじゃ', '目を離すな、葦の陰に潜んでおる'];
const ARIMA_MORE = ['陣はわしが守る、前の敵を追え', 'ここは固めた、先手は前へ出よ', '休むな、西の衆がまだ寄せてくる', '陣の外の敵を払え、背はわしが見る'];
// 12/19 09:50 UTC クラウド 杭瀬川の持ち主（act bot --mobile 0942 の 593秒〔失〕「持ち場の務めを果たせず」）：続きの段「頼母の旗」で、
//   赤い印（組の生きた兵の真ん中）が散った「旗の脇の鉄砲」の兵の間の空き地を指し、本人は印の四m 後ろを九十秒 南西へ追い続けた（二十五m 内の敵 0・討1）。
//   印は本人に一番近い歩ける所の兵の足元を指す（稲葉山と同じ dpFootMark）。立つ兵が無ければ逃げる兵でも一番近い者、居なければ真ん中。?k1219fm=0 で前
const K1220BK = typeof location === 'undefined' || !/[?&]k1220bk=0\b/.test(location.search);   // 12/20 04:15 岸の印の十m 内で岸に上がったと見る
const K1220AP = typeof location === 'undefined' || !/[?&]k1220ap=0\b/.test(location.search);   // 12/20 04:10 味方の新手の後ろの段も近い立つ敵へ駆け込む
const K1220MD = typeof location === 'undefined' || !/[?&]k1220md=0\b/.test(location.search);
// 12/23 クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0148 の50秒「手勢[attack]8 が棒立ち」★★：敵は兵の30m 内なのに手勢の寄る間合い seekRange は24m）：
//   本人の脇で attack の手勢は32m まで寄る（刈田の島の兵へ本人と一緒に槍を入れる）。?k1223sr=0 で前
const K1223SR = typeof location === 'undefined' || !/[?&]k1223sr=0\b/.test(location.search);
const K1224NR = typeof location === 'undefined' || !/[?&]k1224nr=0\b/.test(location.search);
const K1224MA = typeof location === 'undefined' || !/[?&]k1224ma=0\b/.test(location.search);   // 手勢の槍の六割が行き先に着いて立てば着いたとみなす
function mineArrived(g) {
  let n = 0, at = 0;
  for (const u of g.units) {
    if (!u.alive || u.isPlayer || u.fleeing || u.target || u.downed || u.type === 'gun' || u.type === 'bow') continue;
    n++;
    if (Math.hypot(u.vel.x, u.vel.z) < 0.3 && (!u.moveTo || Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) < 1.5)) at++;
  }
  return n >= 3 && at >= n * 0.6;
}   // 手勢が本人の横の行き先に着いたら着いたとみなす（下の手勢の下知）
const K1220FB = typeof location === 'undefined' || !/[?&]k1220fb=0\b/.test(location.search);
const K1219FM = typeof location === 'undefined' || !/[?&]k1219fm=0\b/.test(location.search);
const k04_kuisegawa = {
  // 12/19 10:25 UTC クラウド 杭瀬川の持ち主（08:10 の［未］①・0940 の倒れ）：u.pos.x の書き手を拾う罠＝honjin_guard.js wallTick（211行）が一秒に百三十回、
  //   本人を島左近・明石の旗本の将の六m（WALL_R）の外へ押し出していた。討てない馬上の将が本人を追う（attack）ので、壁が本人を将の前へ押し続け、
  //   本人は西へ走る入力のまま東の端 (398,-53) まで運ばれて宇喜多の三の備に囲まれた。杭瀬川は大将へ届く任務が無いので本陣の壁を立てない。?k1219hw=0 で前
  ...(typeof location === 'undefined' || !/[?&]k1219hw=0\b/.test(location.search) ? { honjinOpen: true } : {}),
  ...(K1219FM ? {
    dpFootMark: true,
    dpFootFallback(rt, g) {
      const p = rt.player?.u?.pos; if (!p) return null;
      let best = null, bd = Infinity;
      // 12/20 01:20 UTC クラウド 杭瀬川の持ち主（act bot --mobile 0105-3 の 572〜597秒・POSLOG_X）：続きの段「頼母の旗」で、印の組（旗を持つ組）が
      //   皆逃げると印は東へ逃げる一人（本人の41→83m 先）を指し、寄せて来る「旗の迎えの槍組」九人（35〜46m）は印に出なかった
      //   （12/20 00:13 の〔失〕＝印を追って四十秒歩き続けた形）。印の組に立つ兵が居なければ、段の他の組の立つ兵で一番近い者を指す。?k1220fb=0 で前
      if (K1220FB) {
        const C = rt.flags?.dp?.cur;
        for (const h of (C?.groups || [])) for (const u of h.units) {
          if (!u.alive || u.gone || u.fleeing || u.noTarget) continue;
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; best = u; }
        }
        if (best) return { x: best.pos.x, z: best.pos.z };
      }
      for (const u of g.units) { if (!u.alive || u.gone) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; best = u; } }
      return best ? { x: best.pos.x, z: best.pos.z } : null;
    },
  } : {}),
  // 段番号だけでなく、退くふり・頼母の討死・先手の撤退も順に作り直す。
  resumeSteps: [
    [1, function (rt) { rt.flags.holdPlayer = false; this.toStep(rt, 1); }],
    [2, function (rt) { this.feign(rt); }],
    [3, function (rt) { this.toStep(rt, 3); }],
    [4, function (rt) { this.closeRing(rt); this.toStep(rt, 4); }],
    [5, function (rt) { this.toStep(rt, 5); }],
  ],
  resumeAt(rt, step) {
    // この戦の印は goalTargetOverride。共通の再開位置の取得には任せず、前の務めの場所へ戻す。
    return step <= 1 ? SPAWN : step === 2 ? BAIT : step === 3 ? RING : step === 4 ? this.defensePoint(rt) : RETURN_BANK;
  },
  playerGearStep: 3,       // 中村の先手を率いる侍大将の装い。保存した位は変えない
  victoryTitle: '東軍、退却',
  victoryCaption: '西軍の勝利　有馬の陣へ生還',
  missionSingleLine: true,
  goalsAllRows: true,        // 一行表示でも五つの目標を最初から並べる。
  goalsVisibleRows: 5,
  stageGoalsOnly: true,      // 右上は①〜⑤の段だけ（「敵を何人討つ」で埋めない・一段目を落とさない。三1・九1）
  goalSignGroundPin: true,   // 頼母の横に着いても、防戦する場所の印を消さない（通し確認・関所3）。
  goalSignTriangle: true,
  noFrontFill: true,         // 作り物の乱戦を足さない（AP の 9）
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  frontlineDensity: false,
  enemyTactics: false,       // 敵の動きはこの定義が決める（退くふり・伏兵）
  hideGuideSteps: true,
  noPlayerFoot: true,
  nearbyAllySignLimit: 0,
  nameTagsAtHead: true,      // 将の頭上に固定し、名札を空や隣の兵の上へずらさない
  nameTagFontSize: 15,       // 12/24 ⑥開戦の写真：遠い「蒲生備中」の名が画面の真ん中に二十点の大きな札で出て刈田の野を隠した（姉川と同じ大きさに）
  foeMarks: true,
  enemyTriangleSigns: true,
  lightEnemyTriangleSigns: true,   // 軽い兵も近くでは一人ずつ所属を示す
  enemySignMaxPixels: 20,   // 通し確認：目前の敵や命中時の赤い印も、周囲を覆わない大きさに収める。
  foeSignMaxPixels: 20,     // 実兵の頭上印にも上限を付ける。軽い兵の設定だけでは目前で大きくなる。
  camLift: 0.6,             // 密集した先手の肩越しに、田と退く岸を見通せる高さを残す。
  nobiki: true,              // 負け戦の退き口
  noReachedRing: true,       // 11/18 クラウド持ち主（190秒の写真 k04_kuisegawa_190s_1118mitsu）：③の頼母の旗に着いて立つと、本人の足元の輪と行き先の輪が倒れた兵の上で二重に重なった（hud_ground.js・今福と同じ手）
  wakeRoom: 200,
  fadeCloseStandards: true,   // 11/18 23:40 UTC クラウド持ち主（190秒の写真）：カメラの十二m内の味方の隊旗が、横から見た白い竿になって画面の真ん中を縦に切った→近い味方の隊旗は布と竿を隠す（田野・刀根坂と同じ手）
  flankWaiters: true,   // 11/18 21:55 UTC クラウド持ち主：順を待つ敵の三人に一人は本人の脇へ回る（act bot は正面の太刀を全部受けて傷0。journey「伏兵に横を突かれた恐怖」）
  playerAtkMax: 4,   // 11/18 クラウド持ち主（描かずの数え：伏兵の段で本人を狙う敵が十九人いても百十秒 命75のまま）：三人から共通の既定の四人へ
  // 12/12 13時 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1309：②の追う段 109秒で倒れ＝討てない蒲生備中の一太刀28・退く島左近の兵の足軽28。
  //   床が「群の倍の半分まで」で止まり、蒲生の組の dmgMultPlayer 0.5 が床に効き切らなかった）→ ①②の間だけ床の下限を四割に（③の伏兵からは今まで通り）。?k1212fl=0 で前
  // 12/12 18:40 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1710：③219秒で倒れ＝討てない蒲生備中の一太刀24〜28 が四十秒おきに三度・計76）
  //   18:45 act bot 1831 の一本も 177・232・276秒に蒲生の一太刀25（床でなく素の傷）→ 蒲生の組の本人への倍を0.25・床の下限も0.25に
  //   （倍0.5の組＝殿・退く兵・鉄砲衆は今まで通り半分・変わるのは討てない将の居る蒲生の組だけ）。?k1212g3=0 で前
  ...(/[?&]k1212fl=0\b/.test(globalThis.location?.search || '') ? {} : { floorGmMin: (rt) => G3_1212 ? 0.25 : (rt.flags.step || 1) <= 2 ? 0.4 : 0.5 }),
  playerTaken: 0.7,   // 11/14 クラウド：1 では侍の一太刀の床が六割で、新手・蒲生の組の侍に三太刀で倒された（act 二回・343・569 秒）。床を四割余りに
  // 退きの段（④⑤）では待つ備を畳み、新手の一太刀は0.4（11/14 クラウドゆ act bot：④の岸で新手の侍に一太刀六割ずつ斬られ537秒で倒れ、受けた傷180のうち120が新手）
  reserveFold: (rt) => rt.flags.step >= 4, reserveDmgMult: 0.4,
  reserveNoWave: true,   // 伏兵と別の新手まで自動で押し寄せ、旗の横と退き口を囲み続けない。待つ備は近づいた時だけ応戦する。
  frontFillWhen: (rt) => rt.flags.step === 3 && !rt.flags.ringClosed,
  playerRegen: 0,          // 伏兵から退く戦では、追手との間が空いても命を自動回復させない
  // 12/08 kaito（公開版 web・①刈田「ギチギチしすぎ」：味方が体を重ねてすし詰め・カメラの目の前に顔と手）＋「もっと開かせていい・兵も少なくなる」：
  //   本人の六m 内の味方どうし・本人との間を人一人分（1.4m）空け、斬り合いの体の輪も 1.2m に。カメラに近い味方は 3.4m まで描く間だけ避ける（数・当たりは同じ）。?gap1208=0 で前
  ...(GAP1208 ? { nearAllyFadeRadius: 3.4 } : {}),   // 本人との間・斬り合いの輪・隊の開き（allyPersonalSpace・meleeBodySpace・openOrder）は兵の部品が読む world の側へ（下の world）
  // 12/08 kaito（映画『関ヶ原』の騎馬の突撃の間「空間はこれくらいでいい。騎馬隊も」）：全ての隊の並びを開く（共通の units_group.js）。騎馬は一騎ごとに 5m・徒歩は 2.2m、揃えすぎずばらす。?openorder=0 で前
  // 同じ 12/08：布陣の表で岸に留める（stayPut）と決めた後ろの備も、共通の起こし（fujin_place の _fjWoke・二十秒で前へ）が刈田へ寄せていた（描かずの数え：20秒で attack・38秒に本人の二十m 内へ二十一人）。起こさない
  fujinWakeHold: (rt, g) => GAP1208 && !!g?._fjR?.stayPut,
  closeCombatAssist: true,
  autoTargetCamera: true,
  steadyMeleeCamera: true,
  noWinCrane: true,
  compactIntro: true,
  keepMix: false,
  missions: STEP_TEXT,
  // 共通の任務表示は文章でなく、零から始まる段番号を受け取る。
  missionOf(rt) { return Math.max(0, Math.min(STEP_TEXT.length - 1, (rt.flags.step || 1) - 1)); },
  // 12/05 クラウド 杭瀬川の持ち主（act bot の写真・POSLOG：続きの段の間ずっと右上の目標が「5 赤坂の岸の有馬豊氏の陣まで逃げ込む」のまま。
  //   陣に着いた後に浅瀬の殿・蒲生備中の殿を討つのに、何をするかが札から分からなかった）：続きの段の間は⑤の行に今の段の任務（b_depth の dp）を出す
  stageGoalText(rt, k) {
    if (k !== STEP_TEXT.length - 1 || rt.flags.k652m !== 'on') return '';
    // 段の間の休み（dp が済んだ間）は、前の段の任務を残す（⑤の古い字へ戻して点滅させない）
    const o = (rt.objectives || []).find((x) => x.id === 'dp' && !x.state);
    if (o?.text) rt.flags.sgText = o.text;
    return rt.flags.sgText || '';
  },
  introText: () => '関ヶ原の前の日。陣の目の前で刈田をする島左近の兵を追い、杭瀬川を越える。葦の原の伏兵から生きて岸へ戻れ。',
  minutes: 9,
  // 布陣図（docs/fujin/k04_kuisegawa.md）：西軍は大垣の側（西）、東軍は赤坂・岡山の側（東）。陣立ての表（docs/army_depth_howto.md）
  //   前の本物の隊は bind。明石全登の伏兵は「見せない」約束なので表に入れない。奥の備は軽い作り。各家の兵の分け方は推定。
  depth: (rt) => ({
    byMen: true,   // 布陣図どおりの兵数の比で軽い兵を配る（docs/fujin/k04_kuisegawa.md）
    bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列（army_depth_view.js の buildTail。クラウド厚み係 11/10）
    A: { name: '東軍', facing: Y(-Math.PI / 2), honjin: IEYASU, mpu: 6, formation: '鶴翼', terrain: 'river', flag: 'tokugawa', armor: 0x24221f, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'kazu', layer: 'sakite', wing: 'center', men: 1500, taisho: '中村一栄', flag: 'toyotomi', bind: (r) => r.flags.kazu },
        { id: 'noi', layer: 'sakite', wing: 'left', men: 500, taisho: '野一色頼母', flag: 'toyotomi', bind: (r) => r.flags.noi },
        { id: 'arima', layer: 'ichi', wing: 'right', men: 2000, taisho: '有馬豊氏', flag: ARIMA_MON, bind: (r) => r.flags.arimaG },
        { id: 'nakamura2', layer: 'ni', wing: 'center', men: 2000, taisho: '', flag: 'maru', at: T(132, 10), hold: true },
        { id: 'fukushima', layer: 'yobi', wing: 'left', men: 6000, taisho: '福島正則', flag: 'mizuno', at: T(170, -50), hold: true },
        { id: 'ikeda', layer: 'yobi', wing: 'right', men: 4500, taisho: '池田輝政', flag: 'ageha', at: T(165, 100), hold: true },
        { id: 'ieyasu', layer: 'hatamoto', wing: 'center', men: 600, taisho: '徳川家康', flag: 'tokugawa', bind: (r) => r.flags.ieyasu, hold: true },
      ] },
    B: { name: '西軍', facing: Y(Math.PI / 2), honjin: T(-228, -40), mpu: 6, formation: '鶴翼', terrain: 'river', flag: 'ishida', armor: 0x6b2e22, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'gamo', layer: 'sakite', wing: 'center', men: 200, taisho: '蒲生郷舎', flag: 'ishida', bind: (r) => r.flags.gamo },
        { id: 'shima', layer: 'ichi', wing: 'left', men: 300, taisho: '島左近', flag: 'ishida', bind: (r) => r.flags.shimaG },
        // 三成・秀家と西軍の主力は戦場外の大垣城。川岸の予備や本陣として足さない。
        // 明石の八百は葦に伏せ、三段目の ambush で初めて出す。
      ] },
    honjinView: { A: false, B: false },
  }),
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 11/9 二巡（徳川D）：弱めて入れる。もとは入れない（11/8 bot：入れると伏兵の段が十分あまり続き任務失敗）
  fearKind: { kind: '伏兵', note: '追っていた敵が葦の中から返し、横と後ろを突かれる', w: { flank: 1.8, iso: 1.5, routed: 1.3 }, line: '囲まれるぞ、川まで退け！' },
  // 身の回りの合戦の跡（timeslip_field.js）。九月半ば（今の十月半ば）の刈田と川岸の葦
  timeslip: {
    wet: 0.35, dust: 0.3, trample: 0.3, debris: 0.8, arrows: 0.6, reeds: 0.45,
    grass: 0xa49c66, grassTints: [0xffffff, 0xeadcb0, 0xc8c898], grassH: 1.1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  // 主人公の隊旗も中村の丸印。陣営の所属と家の旗を分け、葵を外様の隊へ戻さない。
  sides: { a: { name: '東軍（中村・有馬）', mon: NAKA, faction: 'tokugawa' }, b: { name: '西軍（島・明石）', mon: 'ishida' } },
  // 両軍の残り（史実の数）：塊の名目から。まだ葦に伏せている西軍も数に入れる
  force(rt) {
    const F = rt.flags;
    if (!F.blk) return null;
    const n = (b, h) => (b ? Math.round(h * b.aliveNominal() / b.nominal) : h);
    const B = F.blk;
    // 本物の兵の討死も数へ（塊が退いた後、斬り合いが続いても数が止まって見えた。11/8 critic60 十二1）
    return { a: Math.max(0, n(B.saki, HIST.saki) + n(B.naka, HIST.naka) + n(B.arima, HIST.arima) - (F.deadA || 0)),
      b: Math.max(0, n(B.bait, HIST.bait) + n(B.shima, HIST.shima) + n(B.akashi, HIST.akashi) - (F.deadB || 0)), a0: A0, b0: B0 };
  },
  date: () => '慶長五年（1600）九月十四日　午後・晴　美濃国 杭瀬川',
  talk: {
    before: [['物見', '大垣の兵が川を渡り、陣の前の田で稲を刈っておりまする。数は二百ほど'], ['中村一栄', '赤坂の目の前で刈田とは、なめおって'],
      ['有馬豊氏', 'あれは島左近の手。わざと少なく見せておるやもしれぬ'], ['野一色頼母', '殿、それがしが先に立ちまする。追い払うのは今'], ['中村一栄', '槍を揃えよ。刈田の者どもを川へ追い落とせ']],
    after: [['中村一栄', '頼母を……あの深田に置いてきてしもうた'], ['有馬豊氏', '島左近の釣りであった。この借りは必ず返す']],
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Y(-Math.PI / 2) },
  noWake: true,
  // 12/12 クラウド 杭瀬川の持ち主（重さ）：③の伏兵で出る明石全登・島左近（馬つきの名のある将）の形を支度で温める（army_reserve.js warmNamedLater）。
  //   伏兵の出の一コマ 84ms のうち二人の具足と馬の形が約 50ms。姿・数・強さは同じ。?apx nof41busho で前
  namedLater: [{ type: 'busho', faction: 'ukita', o: { name: '明石全登', invuln: true, mustLive: true, horse: true } }, { type: 'busho', faction: 'ishida', o: { name: '島左近', invuln: true, mustLive: true, horse: true } }]
    // 12/12 22:50 UTC クラウド 杭瀬川の持ち主（_f19 描かず 159.8秒 74ms：伏兵の出で名のある侍「明石の物頭」の兜つきの形を作るのに 32ms）：二人の物頭も温める（馬は無し・姿は出る時と同じ）。?k1212mg=0 で前
    .concat(/[?&]k1212mg=0\b/.test(globalThis.location?.search || '') ? [] : [{ type: 'samurai', faction: 'ukita', o: { name: '明石の物頭', keep: true, hat: 'kabuto_m', horse: false } }, { type: 'samurai', faction: 'ishida', o: { name: '島の物頭', keep: true, hat: 'kabuto_m', horse: false } }]),
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。西の大垣城の西軍の備と、東の赤坂・岡山の東軍の本陣まで入る半径
  mapBack: true, mapRange: 170,
  world: {
    // 12/08 kaito「ギチギチしすぎ」・映画『関ヶ原』の突撃の間の手本：兵の部品（army_move・units）は world を読む。本人の六m 内の味方は 1.4m 空け、斬り合いの体の輪 1.2m、隊は徒歩 2.2m・騎馬 5m に開く。?gap1208=0・?openorder=0 で前
    ...(GAP1208 ? { allyPersonalSpace: 1.4, meleeBodySpace: 1.2, openOrder: { foot: 2.2, cav: 5 } } : {}),
    keepSelfFlag: true,   // 11/19 クラウド持ち主（255秒の写真）：斬り合いの塊で本人がどれか分からない→背の金の小旗を近いカメラでも消さない（桶狭間・稲生と同じ見分け）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1600914,
    time: 'day',
    groundHalf: Math.round(260 * WD),
    battleViewDistance: 280,
    landmarkViewFar: Math.round(320 * WD),   // 12/09 K834 広げた分 // 岡山は刈田から約二百m、深田から約二百七十m。カメラの奥で本陣を切らない。
    clearAir: true,          // 兵の描画距離の上限は保ち、岡山の本陣と葵の旗を晴れた遠景に残す
    mountainScale: 0.1, mountainHaze: 0.9,
    moveLim: Math.round(248 * WD),
    noFoeNear: true,         // 敵の後詰めを本人の近くへ寄せない（見せかけの軍勢で囲まない）
    autumn: true,
    patchyGround: true,
    noGroundRipples: true,
    terrainTriangles: true,  // 畦・泥・足を、実際に描く地面の三角面へそろえる。
    mudStains: true,         // 深田の泥では血を小さく暗く薄く（赤い敷物に見せない）
    groundStains: true,      // 血の跡も斜面へ沿わせ、田の上に赤い板を浮かせない。
    height,
    waterSlow: true,
    strictFireOrders: true,  // 左近の追撃停止後は、近くに主人公がいても鉄砲を再開しない。
    hatDropRate: 0,          // 笠を落とさない：紋の付いた笠が足元に転がって首に見えた（11/8 critic60 四4）
    // 葦の原の手前の深田（頼母が足を取られた所）。畦で区切り、入ると遅くなる（terrain_tags の mud）
    // 12/12 16:50 UTC クラウド 杭瀬川の持ち主（K564 重さ・_f41_alloc 150〜260秒で水の深さ読み・泥の見分けが兵ごと毎コマ呼ぶ）：L({x,z}) の入れ物二つを作らず、同じ式をその場で（答えは同じ）
    paddy(x, z) {
      const lx = (ROT_C * x + ROT_S * z) / WD + O_L.x, lz = (-ROT_S * x + ROT_C * z) / WD + O_L.z;
      const start = lx >= 52 && lx <= 80 ? 52 : lx >= -46 && lx <= -4 ? -46 : null;
      if (start === null || Math.abs(lz) > 34) return 0;
      return Math.abs(((lx - start) % 14) - 7) > 6.2 || Math.abs(((lz + 34) % 17) - 8.5) > 7.7 ? 0 : 1;
    },
    muddy: 0.25,
    // 1/02 クラウド 杭瀬川の持ち主（⑥初めての人の目・90秒 874×402 決めた目 72,5,5→75.5,0,13）：川べりの刈田の土が漆喰・乾いた砂利の灰白に見えた。泥の絵を土の絵に替えても同じ（EVAL で確かめ）＝土の写真そのものの明るさ。九月の川べりの湿った沖積土の茶へ（稲生の黒土 [0.5,0.45,0.38] より浅く）。作る時の一度だけ・毎コマの仕事0。?k0102dt=0 で前へ
    dirtTint: typeof location !== 'undefined' && /[?&]k0102dt=0\b/.test(location.search) ? undefined : [0.66, 0.58, 0.46],
    // 水面を二列の帯のまま岸へ重ねず、川床の深さで水際を切り、浅い所を泥へなじませる。
    streams: [{ pts: RIVER, w: 12, depth: 1.2, softBanks: true }],
    paths: [{ pts: [[185, -120], [150, -40], [106, 8], [52, 4]].map(([x, z]) => { const p = T(x, z); return [p.x, p.z]; }), w: 3 }],
    tint(x, z, h, c) {
      // 九月の刈田と葦。大垣の側ほど湿って暗い
      c.setRGB(c.r * 0.55 + 0.24, c.g * 0.5 + 0.2, c.b * 0.4 + 0.08);
      const l = L({ x, z });
      if (this.paddy(x, z) > 0) c.setRGB(0.34, 0.26, 0.15);
      // 11/18 クラウド持ち主（150秒 874×402）：田と田の間の地面だけ乾いた明るい色のまま残り、畦の両脇が白い帯に浮いた。田の中は畦の下も湿った土の色に
      else if (((l.x >= 51 && l.x <= 81) || (l.x >= -47 && l.x <= -3)) && Math.abs(l.z) <= 35) c.setRGB(0.29, 0.23, 0.14);
      else if (l.x >= 3 && l.x <= 33 && Math.abs(l.z) <= 35) c.setRGB(0.37, 0.31, 0.18);   // 刈り終えた乾いた田（藁色の土）
      else if (TA7 && l.x > 81 && l.x <= 127 && Math.abs(l.z) <= 35) c.setRGB(0.4, 0.33, 0.18);
      if (l.x < -30 && Math.abs(l.z) < 70) c.setRGB(c.r * 0.8, c.g * 0.95, c.b * 0.7);
    },
    clear: (x, z) => { const l = L({ x, z }); return (l.x > -40 && l.x < 150 && Math.abs(l.z) < 60) || dist({ x, z }, IEYASU) < 18 || dist({ x, z }, ARIMA) < 14; },
    // 11/19 クラウド19（川の間近の見回り：昼の岸と向こうの田に、黒い角ばった岩が点々と浮いて見えた）：大垣の泥の田の小川。野の礫は小さく丸め泥へ埋める（森部・今福と同じ）
    alluvialRocks: true,
    trees: 140,
    tufts: 2800,
    treeDensity: (x, z) => (Math.abs(L({ x, z }).z) > 80 ? 1 : 0.12),
    // 林（左近の本隊の陰）と葦の茂み（明石の伏兵）
    groves: [{ ...T(-66, -62), r: 22, n: 36 }, { ...T(-88, 66), r: 16, n: 20 }, { ...T(-70, -6), r: 14, n: 14 }],   // 北の林は葦の原の奥へ
    fleeOut: (x, z, team) => { const lx = (ROT_C * x + ROT_S * z) / WD + O_L.x, edge = Math.abs(x) > 236 * WD || Math.abs(z) > 236 * WD; return edge || (team === 1 ? lx < -160 : lx > 220); },   // 12/12 クラウド 杭瀬川の持ち主：逃げる兵ごと毎コマ呼ぶので L() の入れ物を作らない（L の x の式そのまま）
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags, W = rt.world;
    // 11/18 クラウド持ち主（初めての目）：共通の川石（灰の丸石）が流れの中に饅頭のように並んで見えた。杭瀬川は大垣の平らな田の中の泥の小川で、大石は無い（今福と同じ手）
    for (const st of W.def.streams || []) if (st.rockMesh) st.rockMesh.visible = false;
    // 11/19 クラウド19（川の間近の見回り：昼の杭瀬川が空を一様に映した灰の金属板の帯に見えた）：田の中の泥の小川。描いているのは共通の水の上塗りの材質
    //   （water_body.js）なので、その口（surfacePatch）で空の映りと雲の濃淡を弱め、濁った水の暗さで川筋を見せる（形・絵・描く回数は同じ）。
    yield 1; for (const st of W.def.streams || []) { const wm = st.mesh?.material; if (wm && !wm.userData.surfacePatch) {
      // 12/05 クラウド持ち主（act bot の渡る段の写真・川の間近 874×402）：川の一面が白い泡の筋と細かな波で荒れた灰の海に見えた。杭瀬川は田の中の緩い泥の小川なので、
      //   波の立ちを四割に、瀬と岸の白い泡を二割に落とす（同じ口・形と描く回数は同じ）。
      wm.userData.surfacePatch = (fs) => fs.replace('(0.72 + sfCloud * 0.56)', '(0.86 + sfCloud * 0.22)').replace('sfFres * 1.00 * sfFacet', 'sfFres * 0.5 * sfFacet')
        .replace('sfW *= mix(1.0, 0.55, smoothstep(30.0, 110.0, sfDist));', 'sfW *= mix(0.4, 0.25, smoothstep(30.0, 110.0, sfDist));')
        .replace('sfFoamW = clamp(', 'sfFoamW = 0.2 * clamp(').replace('sfFoam * sfNear * 0.65)', 'sfFoam * sfNear * 0.13)')
        .replace('sfSky *= 0.72;', 'sfSky *= 0.72 * vec3(0.98, 0.88, 0.7);').replace('sfSky *= 0.55;', 'sfSky *= 0.55 * vec3(0.98, 0.88, 0.7);')   // 映る空も泥の黄土を帯びる（青灰の海にしない）
        // 12/24 21 UTC クラウド 杭瀬川の持ち主（⑥ 早送りの写真 350秒 874×402：川の一面が白っぽい灰の板・雪の原に見えた）：上の二つの置き換えは
        //   今の water_body.js に 'sfSky *= 0.72;' の字が無く効いていなかった＝映る空は青灰のまま。映りの頭打ちの式の後で泥の黄土へ寄せて暗くする（?k1224km=0 で前）
        .replace('sfSky = vec3(0.68, 0.74, 0.78) * sfSky / (sfSky + vec3(0.27));', KM_OFF ? '$&' : '$& sfSky *= vec3(0.84, 0.76, 0.6);')
        // 12/25 06 UTC クラウド 杭瀬川の持ち主（⑥ 早送りの写真 85〜90秒 874×402：渡る所の川が間近で銀灰のざらつく板・雪の原に見えた）：根は水の材質の
        //   荒さ 0.48 と場の空の映り（scene.environment・強さ 0.35）が、見下ろしでも一面に灰白の照りを乗せていた。泥の小川なので照りを鈍く（荒さ 0.9・空の映り 0.08）、
        //   日のきらめきも三割五分に（形・描く回数は同じ・?k1225wm=0 で前）
        .replace('outgoingLight += uSurfaceSunCol * sfSpec * ', WM_OFF ? '$&' : '$&0.35 * ');
      if (!WM_OFF) { wm.roughness = 0.9; wm.envMapIntensity = 0.08; }
      wm.userData.surfacePatchKey = (KM_OFF ? 'kuiMud2' : 'kuiMud3') + (WM_OFF ? '' : 'w'); wm.needsUpdate = true; } }
    // 12/28 16:00 UTC クラウド 杭瀬川の持ち主（⑥ 早送りの写真 150・400秒 874×402・真上の目 60秒 (42,30,-3)）：刈田の中、川の水際から十〜二十m 離れた所に
    //   淡い緑灰の十二面の板（共通の岸の石・water_body.js addWaterBanks）が点々と浮き、間近では掌ほどの八角の敷石に見えた。根＝岸の石は川の網の端の頂点に
    //   置くが、杭瀬川は softBanks で網が見える水より広く、石が田の中へ出ていた。大垣の泥の小川に川原の石は無いので、この戦の場面には入れない
    //   （野田福島と同じ手。兵が初めて動いた時に後から足されるので add の時だけ外す・毎コマは触らない・描く数が一つ減る）。?k1228bs=0 で前
    if (!/[?&]k1228bs=0\b/.test(globalThis.location?.search || '')) {
      const bankStone = (o) => o?.isInstancedMesh && o.geometry?.type === 'DodecahedronGeometry' && o.material?.color?.getHex() === 0x68695b;
      for (const o of W.scene.children.slice()) if (bankStone(o)) { W.scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
      const sceneAdd = W.scene.add;
      W.scene.add = function (...items) {
        if (!items.some(bankStone)) return sceneAdd.apply(this, items);
        for (const o of items) if (bankStone(o)) { o.geometry.dispose(); o.material.dispose(); }
        const rest = items.filter((o) => !bankStone(o));
        return rest.length ? sceneAdd.apply(this, rest) : this;
      };
    }
    F.step = 0; F.holdPlayer = true; F.foes = []; F.ending = false; F.blk = {}; F.blocks = []; F.follow = [];
    yield 1; this.fields(rt);
    this.reeds(rt);
    yield 1; yield* kCall(this, 'camps', rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    installHaisen(rt, F.k04s = {}, { T, L });
    const B = F.blk;
    // 東軍の塊：中村一栄の先手が川を渡り、中村の本手と有馬の隊は赤坂の側の岸に残る
    B.saki = this.block(rt, { key: 'saki', name: '中村一栄の先手', team: 0, flag: NAKA, at: T(80, -2), facing: Y(-Math.PI / 2), w: 30, d: 10 });
    B.naka = this.block(rt, { key: 'naka', name: '中村の本手', team: 0, flag: NAKA, at: T(126, 34), facing: Y(-Math.PI / 2), w: 32, d: 12 });
    // 11/18 クラウドさ：有馬の陣の幕（T(88,-30)・16×12）の内に塊と旗本が立ち、田へ出る下知で東の幕に押し付けられ一点に重なって止まった（act bot 45秒 (-13,-3)）。幕の東の外に置く（旗本は後ろの列が十m奥まで並ぶので、さらに川の側へ）
    yield 1; B.arima = this.block(rt, { key: 'arima', name: '有馬豊氏の隊', team: 0, flag: ARIMA_MON, at: T(76, -24), facing: Y(-Math.PI / 2), w: 30, d: 10 });
    // 西軍の囮：刈田の島左近の兵（二百）
    B.bait = this.block(rt, { key: 'bait', name: '刈田の島左近の兵', team: 1, flag: 'ishida', at: BAIT, facing: Y(Math.PI / 2), w: 22, d: 6 });
    // 刈った稲を掛ける稲架（はさ）。九月十四日（今の十月二十日）は刈り入れの最中。俵はまだ田に出ない
    for (const [x, z] of [[56, -14], [70, -15], [56, 24], [70, 24], ...(TA7 ? [[104, 4], [114, -26]] : [])]) { yield 1; const p = T(x, z); rt.scene.add(hasa(W, p.x, p.z, Y(0), 7)); }
    // 名のある将の本物の組（塊と一緒に動く）
    const ally = kStep(function* (o, list, mon = NAKA) { const g = yield* allyGroupK(rt, { fullStrength: true, facing: Y(-Math.PI / 2), width: 5, aggro: 9, speed: 3.4, order: 'hold', noRout: true, ...(GAP1208 ? { spacing: 2.0 } : {}), ...o }, fl(list, mon)); g.mon = mon; return g; });
    yield 1; F.kazu = yield* ally.k({ name: '中村一栄の旗本', anchor: T(84, 2) }, [{ type: 'busho', n: 1, o: { name: '中村一栄', invuln: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 4, o: { flagScale: 1 } }]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.noi = ally({ name: '野一色頼母の組', anchor: T(76, -8) }, [{ type: 'busho', n: 1, o: { name: '野一色頼母', invuln: true, horse: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 4, o: { flagScale: 1 } }]);
    yield 1; F.noiU = F.noi.units.find((u) => u.type === 'busho');
    // 岸の守りは広い横隊。行軍の狭い並びや将の後退に護衛を集め続けない。
    // 11/18 K168 クラウド kaito2：T(70,-22) では横隊の西の端が家康の本陣の陣幕の囲み（x -28.5〜-12.5）に掛かり、囲みの内に置かれた旗持ち・騎馬が外の行き先へ出られず二十秒以上幕に向かって歩いた。東へ3m 寄せる
    yield 1; F.arimaG = ally({ name: '有馬豊氏の旗本', anchor: T(67.5, -20.3), width: 8, spacing: 2.2, guardOn: true, aggro: 6, seekRange: 10 }, [{ type: 'busho', n: 1, o: { name: '有馬豊氏', invuln: true, horse: true } }, { type: 'samurai', n: 5 }, { type: 'gun', n: 6 }], ARIMA_MON);
    // 12/25 19:40 UTC クラウド 杭瀬川の持ち主（戦略家 bot --mobile 1928 ★「この戦では号令できる組が無い」）：杭瀬川だけ本人の組（rt.squad）が無かった。
    //   天王寺・岡山と同じく身分の槍組（十人まで）を本人の背に付け、その分だけ手勢の足軽を減らす（本物の兵の数は同じか少ない・?k1225sq=0 で前）
    const SQN = /[?&]k1225sq=0\b/.test(globalThis.location?.search || '') || rt.squad?.length || !rt.makeSquad ? 0 : Math.min(10, RANKS[rt.G?.rank || 0]?.squad || 0);
    yield 1; F.mine = ally({ name: '手勢', anchor: T(99, 13), width: 4, speed: 3.8, dmgMult: 0.9 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: Math.max(3, 13 - SQN) }]);
    if (SQN) try { const h = Y(-Math.PI / 2), sp = T(100, 8); rt.makeSquad({ x: sp.x, z: sp.z }, h, [{ kind: 'spear', n: SQN }]); } catch (e) { console.warn(e); }
    // 帰還の務めは手勢だけでなく、一緒に渡った中村・頼母の先手も含む。
    // 岸で受ける有馬隊や岡山の旗本は、連れ帰った兵には数えない。
    F.returnGroups = [F.mine, F.kazu, F.noi];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.follow = [[F.kazu, B.saki, 4, 4], [F.noi, B.saki, -4, -4]];
    // 刈田の島の兵を率いる蒲生備中（本物）
    yield 1; F.gamo = yield* enemyGroupK(rt, { faction: 'ishida', name: '蒲生備中の組', anchor: T(62, 4), facing: Y(Math.PI / 2), width: 5, formation: 'line', noRout: true,
      morale: 90, dmgMult: 0.8, order: 'hold', aggro: 8, seekRange: 12, speed: 3.2 },
    // 刈田は足軽が稲を刈る（侍が刀を持って突っ立つ形にしない。11/8 critic60 二1・二4）：侍は二人だけ、足軽十二人が田に屈む
    fl([{ type: 'busho', n: 1, o: { name: '蒲生備中', invuln: true, mustLive: true, horse: true } }, { type: 'samurai', n: 2, o: { keep: true } }, { type: 'ashigaru', n: 12, o: { keep: true } }], 'ishida'));
    // 11/19 クラウド持ち主：蒲生備中は討てない（史実で生きる）のに一太刀38を五度浴びせ、act bot を242秒で倒した（76〜108秒と退く段）。
    //   討てない将の組は本人への太刀を半分に（床も半分）。斬り合いの手応えは残し、討てない者に削り殺されない
    yield 1; F.gamo.dmgMultPlayer = 0.5;
    yield 1; if (!/[?&]k1212fl=0\b/.test(globalThis.location?.search || '')) F.gamo.dmgMultPlayer = G3_1212 ? 0.25 : 0.4;   // 12/12 上の floorGmMin と組（①②の床 24→19 ほど）
    // 11/21 17:00 クラウド持ち主（act bot 1641・1643：①の刈田で本人の討ち取り0のまま176秒＝蒲生の組が中村・頼母・手勢に先に斬り尽くされ、本人が槍を入れる前に塊が消えて退くふりの160秒待ちに落ちた）
    //   → 退く島の兵・殿と同じく、刈田の兵も味方からの傷を三割五分に（本人の槍が先に届く）
    // 12/05 クラウド持ち主：始めの話の間（①の前の十七秒）に中村・有馬・福島の後ろの備が刈田へ着き、足軽の九人を討ち尽くしていた（描かずの数え）→ 本人が着くまでは三分（①の毎刻の所で三割五分へ戻す）
    for (const u of F.gamo.units) if (u.type !== 'busho') u.takeNonPlayer = 0.03;
    yield 1; F.foes.push(F.gamo);
    // 最初の小競り合いに使う備は変わらない。毎コマ配列を作り直さない。
    F.baitBlocks = [B.saki, B.bait];
    // 足軽は屈んで稲を刈っている（突っ立たない。槍を入れられると立ち上がる）
    for (const u of F.gamo.units) if (u.type === 'ashigaru') u._crouch = true;
    F.follow.push([F.gamo, B.bait, 0, 0]);
    rt.obj('main', STEP_TEXT[0], 'main', true);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.marker('go', BAIT, '刈田の島左近の兵');
    rt.banner('杭瀬川', '慶長五年九月十四日　赤坂');
    yield 1; this.talk.before.forEach(([who, s], i) => rt.after(0.5 + i * 2.8, () => rt.say(who, s, 2.6)));
    rt.after(0.5 + this.talk.before.length * 2.8, () => { F.holdPlayer = false; this.toStep(rt, 1); });
  },

  // 田の畦は地形の格子より細かいため、共有する形を並べて輪郭を保つ。
  fields(rt) {
    const W = rt.world, rows = [], banks = [], mud = [];
    // 11/18 クラウド持ち主（270秒の写真）：川の東の岸から深田までの四十mが乾いた草原のままで、大垣と赤坂の間の田の野に見えなかった。
    //   刈り終えた乾いた田（刈り株と畦だけ・泥にしない＝足は遅くしない）を二列置く
    for (const [left, cols, crop] of [[52, 2, true], [-46, 3, false], [4, 2, 'dry']]) {
      for (let ix = 0; ix < cols; ix++) for (let iz = 0; iz < 4; iz++) {
        const x = left + ix * 14, z = -34 + iz * 17, dry = crop === 'dry', st = dry ? 1.5 : 0.9;
        if (!crop) mud.push(T(x + 7, z + 8.5));
        for (let dx = 1.4; crop && dx < 13; dx += st) for (let dz = 1.4; dz < 16; dz += st) {
          // 刈り跡と刈り残しを分け、田を黄金の穂で埋める。
          rows.push({ p: T(x + dx, z + dz), cut: dry || (ix === 0 && iz === 2) });
        }
      }
      // 12/24 01:55 UTC クラウド 杭瀬川の持ち主（⑥開戦の写真 0109_2）：刈田（黄金の稲）の畦まで深田用の濡れ土の高い畦（背1.6倍・黒茶）で、
      //   野に黒茶の太い蒲鉾の板が浮いて並び田に見えなかった→高く暗い畦は深田（泥）だけにし、稲の田の畦は乾いた低い畦の束へ（数は同じ）
      // 12/25 08:40 UTC クラウド 杭瀬川の持ち主（⑥決めた目 CAM=100,40,0,140,0,60 の写真）：深田の外周まで黒茶の濡れた畦で、泥の面の四角い縁と重なり
      //   野に縁の黒い一段高い茶色の板が置かれたように見えた→外周の畦は人が歩く乾いた畦道（乾いた畦の束・明るい土）にし、黒い濡れ畦は田の中の仕切りだけ（数は同じ・?k1225db=0 で前）
      const dry = crop !== false;
      // 1/02 09:40 UTC クラウド 杭瀬川の持ち主：rim＝深田の外周の畦道（下の乾いた畦の色で泥の縁へ寄せる・?k0102rm=0 で前）
      for (let ix = 0; ix <= cols; ix++) for (let z = -34; z < 34; z += 2) banks.push({ p: T(left + ix * 14, z + 1), a: Y(0), dry: dry || (!DB_OFF && (ix === 0 || ix === cols)), rim: !dry && !DB_OFF && (ix === 0 || ix === cols) });
      for (let iz = 0; iz <= 4; iz++) for (let x = left; x < left + cols * 14; x += 2) banks.push({ p: T(x + 1, -34 + iz * 17), a: Y(Math.PI / 2), dry: dry || (!DB_OFF && (iz === 0 || iz === 4)), rim: !dry && !DB_OFF && (iz === 0 || iz === 4) });
    }
    if (TA7) {
      for (let x = 85; x < TA7_X1(); x += 1.2) for (let z = -33; z < 34; z += 1.2) {
        const way = Math.abs(z - TA7_WAY(x)) < 3.5, k = Math.round((x - 85) / 1.2) + Math.round((z + 33) / 1.2);
        if (!TA7_OK(x, z) || (way || MEM_TIGHT) && k % 2 || Math.abs((z + 34) % 17) < 0.8) continue;   // 道の筋（刈り跡）と記憶の少ない携帯は一つおき
        rows.push({ p: T(x, z), cut: way });
      }
      // 畦：横は十七m おき（稲の抜けた筋）・縦は十四m おき。乾いた低い畦の束へ入れる（形と材質は同じ・描く回数同じ）
      if (TA8) {
        for (let iz = 0; iz <= 4; iz++) for (let x = 82; x < 146; x += 2) if (TA7_OK(x + 1, -34 + iz * 17)) banks.push({ p: T(x + 1, -34 + iz * 17), a: Y(Math.PI / 2), dry: true });
        for (const x of [94, 108, 122, 136]) for (let z = -34; z < 34; z += 2) if (TA7_OK(x, z + 1)) banks.push({ p: T(x, z + 1), a: Y(0), dry: true });
      }
    }
    const dummy = new THREE.Object3D();
    // 11/18 クラウド持ち主（40秒 874×402）：田の稲の株が裏の面で空の青を受け、青緑の針の列に見えた。
    //   共通の稲の材質（裏の面の向きを直し・風でそよぎ・目の前四〜八歩の株は縮めて視界を塞がない）に替える
    // 11/19 クラウド持ち主（240秒 874×402）：有馬の陣の前の田が青い苗の列（春の田）に見えた。九月十四日（今の十月二十日）の刈り入れ時の黄ばんだ稲の色（paddyAki）に
    const rice = new THREE.InstancedMesh(TA7 ? ta7Geo() : plumeTuftGeo('paddyAki', true), plumeTuftMat(), rows.length);
    rows.forEach(({ p, cut }, i) => {
      dummy.position.set(p.x, W.heightAt(p.x, p.z), p.z); dummy.rotation.set(0, Y(0), 0);
      const wide = TA7 ? (cut ? 0.8 : 1.6) : 1; if (TA7) { const g = ((i * 2654435761) >>> 0) / 4294967296; dummy.rotation.y = g * 6.28; dummy.position.x += Math.sin(i * 1.7) * 0.4; dummy.position.z += Math.cos(i * 2.3) * 0.4; dummy.scale.set(wide * (0.85 + g * 0.4), cut ? (TA8 ? 0.32 : 0.15) : 0.82 + g * 0.25, wide * (0.85 + g * 0.4)); } else dummy.scale.set(wide, cut ? 0.15 : 0.95, wide); dummy.updateMatrix(); rice.setMatrixAt(i, dummy.matrix);
    });
    rt.scene.add(rice);
    // 直方体の縁をやめ、土を盛った丸い畦を同じ形の使い回しで置く。
    // 11/18 クラウド持ち主（40秒 874×402）：手前の畦が黒い丸太の管に見えた。幅を広げて低く（幅1.1m・高さ17cm の盛り土）
    // 12/05 クラウド 杭瀬川の持ち主（act bot --mobile 描くの写真 0346・0440 の 1分目と終わり）：それでも畦が本人の足元を横切る黒茶の太い丸太の管に見え、
    //   終わりの低い肩越しでは画面の下半分を塞ぐ壁になった（丸い断面が地面から立ち上がり、横の面が日陰で黒く落ちる）。
    //   断面を幅1.5m・高さ10cm の緩い盛り上がりにして半ば地面へ沈め（縁が地面へなだらかに消える）、色を刈田の土に寄せる
    const bermGeo = new THREE.CylinderGeometry(0.55, 0.55, 2.1, 12);
    bermGeo.rotateX(Math.PI / 2); bermGeo.scale(1.6, 0.36, WD * 1.03); bermGeo.translate(0, -0.1, 0);   // 長さは広げ（WD）の畦の間に合わせる（12/24 下の注）
    // 1/02 UTC クラウド 杭瀬川の持ち主（⑥初めての目 90秒 874×402・渡る前の刈田）：畦が丸い断面の日なたと日陰の明暗（円柱の陰影）と泥の写真の筋で、
    //   野に転がした長い丸太・角材に見えた（11/18・12/05 と同じ見え方の根は形の陰影）→面の向きを上へ八割寄せ、地面と同じ照り方の盛り土に（形・数・描く回数は同じ）。?k0102az=0 で前
    if (!/[?&]k0102az=0\b/.test(globalThis.location?.search || '')) {
      const nrm = bermGeo.attributes.normal;
      for (let i = 0; i < nrm.count; i++) { const x = nrm.getX(i) * 0.2, y = nrm.getY(i) * 0.2 + 0.8, z = nrm.getZ(i) * 0.2, l = Math.hypot(x, y, z) || 1; nrm.setXYZ(i, x / l, y / l, z / l); }
    }
    // 11/17 クラウド K358（初めての目の写真 874×402）：明るい黄土の畦が日に照って角材のように浮いた。湿った土の色に落とし、少し低く
    // 11/18 クラウド持ち主（245秒の写真）：乾いた刈田の畦（色に1.32を掛けた藁色）が画面を横切る明るい黄緑の平たい棒に見え、前の斬り合いを切った。
    //   乾いた畦は別の束にして泥の絵（田の泥と同じ写真）を貼り、緑を寄せない乾いた土の色に落とす。一色の板をやめる
    const wetBanks = banks.filter(b => !b.dry), dryBanks = banks.filter(b => b.dry);
    // 12/05 17:55 UTC クラウド 杭瀬川の持ち主（③150秒の写真・深田の上から iPhone 高）：深田の泥の面（地面から8cm 浮かす）が湿った畦（背10cm）をほぼ覆い、
    //   深田の全体が畦の無い一枚の掘り返した土の板に見えた（田の区切りが分からない）。湿った畦だけ背を1.6倍にし、泥の面から十cm ほど出す（数と色は同じ）
    const wetBermGeo = bermGeo.clone(); wetBermGeo.translate(0, 0.1, 0); wetBermGeo.scale(1, 1.6, 1); wetBermGeo.translate(0, -0.1, 0);
    const berm = new THREE.InstancedMesh(wetBermGeo, new THREE.MeshLambertMaterial({ map: mudTex(), color: new THREE.Color(1.6, 1.42, 1.14) }), wetBanks.length), bermTint = new THREE.Color();
    // 12/24 02:20 UTC クラウド 杭瀬川の持ち主（刈田に着いた52秒の写真 874×402）：乾いた畦（幅1.8m）が一枚ずつ坂に傾いた茶色の板に見え、
    //   切れ目のある板が野に並んだ（本物の畦は幅三〜六十cm）。根は 12/09 の広げ（K834 WD=1.6）で畦の間を二m→三・二m に広げたのに、
    //   一つの長さが二・一m のままで一mずつ隙が空き、短い板が並んでいた→畦の長さを WD 倍（隙なく継ぐ）・乾いた畦は幅を約0.8m に細める（数は同じ）
    const dryBermGeo = bermGeo.clone(); dryBermGeo.scale(0.46, 1, 1);
    const dryBerm = new THREE.InstancedMesh(dryBermGeo, new THREE.MeshLambertMaterial({ map: mudTex(), color: new THREE.Color(2.0, 1.78, 1.42) }), dryBanks.length);
    const RM_OFF = /[?&]k0102rm=0\b/.test(globalThis.location?.search || '');
    dryBanks.forEach(({ p, a, rim }, i) => {
      const sx = Math.sin(a), sz = Math.cos(a);
      const slope = (W.heightAt(p.x + sx, p.z + sz) - W.heightAt(p.x - sx, p.z - sz)) / 2;
      dummy.position.set(p.x, W.heightAt(p.x, p.z), p.z); dummy.rotation.set(0, a, 0); dummy.rotateX(-Math.atan(slope)); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); dryBerm.setMatrixAt(i, dummy.matrix);
      const g = ((i * 2654435761) >>> 0) / 4294967296;
      // 12/05 16:15 UTC クラウド 杭瀬川の持ち主（⑥写真 5秒・刈田の上から iPhone 高）：乾いた刈田の畦が藁色の田の中で黒茶の掘った溝の帯に見えた（盛り土に見えない）。
      //   田の土より少しだけ暗い乾いた土の色へ上げる（緑は寄せない・形と数は同じ）
      // 1/02 09:40 UTC クラウド 杭瀬川の持ち主（⑥ 150秒 874×402・深田の縁・19851）：深田の外周の畦道が泥の面（地面+8cm）に半ば埋もれ、外の半分だけが
      //   刈田の色（1.42×2.0＝泥の絵の約2.9倍の赤み）の鮮やかな橙の帯で覗き、低い目で泥の台の縁に立つ段ボールの板に見えた（泥の面の高さは縁まで地面+8cm で段差は無い＝測り済み）。
      //   外周の畦道だけ、泥の面より一割明るい乾きかけの土の色に落とす（形・数・描く回数は同じ）
      if (rim && !RM_OFF) dryBerm.setColorAt(i, bermTint.setRGB(0.84 + g * 0.06, 0.82 + g * 0.05, 0.84 + g * 0.05));
      // 1/02 kaito2 フル丙（docs/specs/k0102_kuise_aze.md・⑥ 330 秒「畦道が厚い板の縁に見える」）：刈田の地面を 1/02 に乾いた土の明るい色へ替えた後も、乾いた畦は泥の絵の橙茶（赤 165・緑 95・青 35 ほど）のままで、
      //   明るい地面（175・150・115）の上に置いた濃い橙の板に見えた。畦の色を「田の土より少しだけ暗い乾いた土」（155・130・98 ほど）へ寄せる（緑と青を上げて橙を抜く・形と数と描く回数は同じ）。?k0102ad=0 で前
      else if (!AD_OFF) dryBerm.setColorAt(i, bermTint.setRGB(1.4 + g * 0.1, 1.72 + g * 0.1, 2.35 + g * 0.12));
      else dryBerm.setColorAt(i, bermTint.setRGB(1.42 + g * 0.14, 1.3 + g * 0.1, 1.1 + g * 0.08));
    });
    rt.scene.add(dryBerm);
    wetBanks.forEach(({ p, a }, i) => {
      const sx = Math.sin(a), sz = Math.cos(a);
      const slope = (W.heightAt(p.x + sx, p.z + sz) - W.heightAt(p.x - sx, p.z - sz)) / 2;
      dummy.position.set(p.x, W.heightAt(p.x, p.z), p.z); dummy.rotation.set(0, a, 0); dummy.rotateX(-Math.atan(slope)); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); berm.setMatrixAt(i, dummy.matrix);
      // 11/18 クラウド持ち主（150秒 874×402・初めての目）：畦が一色の平たい板の筋に見えた。区切りごとに草の緑と土の茶を混ぜる
      const g = ((i * 2654435761) >>> 0) / 4294967296;
      // 11/18 22:10 UTC クラウド持ち主（130秒 874×402・初めての目）：深田の畦（一色 0x5a4e32 に緑を寄せた色）が、画面の右を斜めに横切る
      //   明るい黄緑の平たい帯に見えた→乾いた畦と同じ泥の絵を貼り、深田の泥より少し暗い湿った土の色に。区切りごとの濃淡は残し、緑は寄せない
      // 12/05 17:55 UTC 同じ写真：畦の色が泥の面とほぼ同じで背を上げても溶けた。泥より一段暗い濡れ土に（白い格子に戻さない）
      berm.setColorAt(i, bermTint.setRGB(0.74 + g * 0.14, 0.72 + g * 0.12, 0.66 + g * 0.1));
    });
    rt.scene.add(berm);
    // 同じ写真：畦の背に九月の草の株（短い芒の形を縮めて）を一つおきに立て、田の縁の盛り土と分かるように。株の形は共通の物を使い回す
    const tuftAt = banks.filter((_, i) => i % (MEM_TIGHT ? 4 : 2) === 0);
    const tufts = new THREE.InstancedMesh(plumeTuftGeo('susuki', true), plumeTuftMat(), tuftAt.length);
    tuftAt.forEach(({ p, a }, i) => {
      const g = ((i * 2246822519) >>> 0) / 4294967296, off = (g - 0.5) * 1.6;
      const x = p.x + Math.sin(a) * off, z = p.z + Math.cos(a) * off;
      dummy.position.set(x, W.heightAt(x, z) + 0.12, z); dummy.rotation.set(0, g * 6.28, 0);
      const s = 0.32 + g * 0.22; dummy.scale.set(s * 1.3, s, s * 1.3); dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix);
    });
    rt.scene.add(tufts);
    // 泥の面は細かく地面に沿わせ、斜面で浮いた板にならないようにする。
    const pos = [], uv = [], indices = [], col = [];
    // 12/05 16:55 UTC クラウド 杭瀬川の持ち主（⑥ 150秒 iPhone 高・深田の上から）：区画ごとの泥の板（13.6×16.6m）の継ぎ目の0.4m の隙間から、
    //   区画の境で二十六cm 盛り上がる明るい地面が覗き、深田の上に白い直線の格子に見えた（遠くで畦の束が間引かれると隠れない）。
    //   泥の面を区画ごとでなく田の一続き（四十二×六十八m）の一枚に敷き、目の一mを区画の境に揃えて境の盛り上がりの頂も拾う（隙間を作らない）
    if (mud.length) {
      const ls = mud.map(L), x0 = Math.min(...ls.map(q => q.x)) - 7, x1 = Math.max(...ls.map(q => q.x)) + 7;
      const z0 = Math.min(...ls.map(q => q.z)) - 8.5, z1 = Math.max(...ls.map(q => q.z)) + 8.5;
      const axis = (a0, a1) => { const v = [a0 - 0.3]; for (let a = a0; a <= a1 + 1e-6; a += 1) v.push(a); v.push(a1 + 0.3); return v; };
      const xs = axis(x0, x1), zs = axis(z0, z1), nx = xs.length;
      for (const lz of zs) for (const lx of xs) {
        const p = T(lx, lz);
        pos.push(p.x, W.heightAt(p.x, p.z) + 0.08, p.z);
        // 共通の泥の絵を同じ縮尺で使い、無地の灰白色の板を置かない。
        uv.push(p.x * 0.25, p.z * 0.25);
        // 12/25 同じ写真：泥の面が一面同じ濃さで一枚の板に見えた→水の溜まった暗い所と乾きかけた明るい所のむらを頂点の色で（形・描く回数は同じ）
        const n = DB_OFF ? 0 : Math.sin(lx * 0.37 + lz * 0.11) * 0.5 + Math.sin(lz * 0.29 - lx * 0.17 + 1.3) * 0.35 + Math.sin((lx + lz) * 0.83) * 0.15;
        const m = 1 + n * 0.3; col.push(m, m * (1 + n * 0.02), m * (1 + n * 0.05));
      }
      for (let iz = 0; iz < zs.length - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) {
        const a = iz * nx + ix; indices.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(indices); geo.computeVertexNormals();
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // 同じ写真：泥の田が灰の舗装に見えた。茶の泥に染める
    // 11/18 クラウド見回り（150秒 874×402）：日陰で泥の田が真っ黒な灰色の平たい板に見えた。地面と同じ照りの材質で、濡れた茶の土に
    // 11/18 クラウド持ち主（150秒 874×402）：暗い泥の写真に 0xb08a5c を掛けて黒い穴の面に見え、明るい畦だけが格子に浮いた。
    //   染めを一より上げ（泥の写真の暗さを打ち消す）、濡れた灰茶の土に。畦（0x5a4e32 の盛り土）との差を縮める
    rt.scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: mudTex(), color: new THREE.Color(1.55, 1.36, 1.08), vertexColors: col.length > 0 })));
  },

  // 葦の原：人の背（二m余り）の葦の株を密に並べる。大垣の側の川べりにも細い帯で（11/8 critic60：葦の原が無く伏せる所が見えなかった）
  reeds(rt) {
    const W = rt.world, spots = [];
    let seed = 1600914;
    const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const nBed = MEM_TIGHT ? 1000 : 1500, nBank = MEM_TIGHT ? 160 : 360;
    for (let i = 0; i < nBed; i++) {
      const x = REED_BED.x0 + R() * (REED_BED.x1 - REED_BED.x0), z = REED_BED.z0 + R() * (REED_BED.z1 - REED_BED.z0);
      // 縁は疎らに（四角い壁に見せない）
      const e = Math.min(x - REED_BED.x0, REED_BED.x1 - x, z - REED_BED.z0, REED_BED.z1 - z);
      if (e < 6 && R() > e / 6) continue;
      spots.push([x, z, 2.1 + R() * 0.7]);
    }
    for (let i = 0; i < nBank; i++) { const z = -90 + R() * 180, x = 22 + R() * 12; if (Math.abs(z - 4) > 9) spots.push([x, z, 1.5 + R() * 0.6]); }   // 浅瀬の渡り口は空ける
    const mesh = new THREE.InstancedMesh(plumeTuftGeo('ashiAki', MEM_TIGHT), plumeTuftMat(), spots.length);   // 12/05 20:20 クラウド：秋の葦の色・携帯の株 700→1000（描く回数は同じ一回。近くで疎らな草に見え、遠目に暗い土に溶けた）
    const d = new THREE.Object3D();
    // 11/18 クラウド持ち主（journey ③「葦の原が揺れて伏兵」）：葦が少しも動かず、伏兵が葦の前に急に湧いて見えた。
    //   ②の渡る間は鉄砲衆の伏せる縁の株だけがときどき揺れ（何かが居る）、③で明石の兵が出た道筋と鉄砲衆の前の株は押し倒される
    const near = [];   // 揺らす・倒す見込みのある株だけ持つ（毎コマ全部を回さない）
    spots.forEach(([lx, lz, h], i) => {
      const p = T(lx, lz), wide = 1.5 + R() * 0.8, ry = R() * 6.28;
      d.position.set(p.x, W.heightAt(p.x, p.z) - 0.05, p.z); d.rotation.set(0, ry, 0); d.scale.set(wide, h, wide); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      if (lx > -52 && lx < -16 && lz > 16 && lz < 52) near.push({ i, lx, lz, x: p.x, y: d.position.y, z: p.z, h, wide, ry, tilt: 0 });
    });
    mesh.frustumCulled = false; mesh.receiveShadow = true;
    rt.scene.add(mesh);
    rt.flags.reedMesh = mesh; rt.flags.reedNear = near;
  },

  // 葦の株を傾けて置き直す（倒す向きは伏兵の駆ける向き）
  reedTick(rt, dt) {
    const F = rt.flags, near = F.reedNear;
    if (!near || F.reedDone) return;
    const pre = F.step === 2, burst = F.step >= 3 && F.reedBurstT != null;
    if (!pre && !burst) return;
    const d = F._reedObj || (F._reedObj = new THREE.Object3D()), q = F._reedQ || (F._reedQ = new THREE.Quaternion());
    const qy = F._reedQy || (F._reedQy = new THREE.Quaternion()), up = F._reedUp || (F._reedUp = new THREE.Vector3(0, 1, 0));
    // 駆ける向きの横軸は変わらないので、一度だけ作る。
    if (!F._reedAx) {
      const a = T(-46, 44), b = T(-24, 22), dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz);
      F._reedAx = new THREE.Vector3(dz / dl, 0, -dx / dl);
    }
    const ax = F._reedAx;
    const k = burst ? Math.min(1, (rt.t - F.reedBurstT) / 1.4) : 0;
    let moved = false;
    for (const r of near) {
      let t = 0;
      if (pre) {
        // 鉄砲衆の伏せる縁（局所 (-26,26) の六m）の株だけ、三秒おきに一秒ほど揺れる
        const e = Math.hypot(r.lx + 26, r.lz - 26);
        if (e < 6) { const ph = (rt.t + r.i * 0.013) % 3; t = ph < 1 ? Math.sin(ph * Math.PI) * Math.sin(rt.t * 11 + r.i) * 0.22 * (1 - e / 6) : 0; }
      } else {
        // 駆けた道筋（幅五m）と鉄砲衆の前（七m）は押し倒されたまま
        const px = r.lx + 46, pz = r.lz - 44, s = Math.max(0, Math.min(1, (px * 22 - pz * 22) / (22 * 22 * 2)));
        const off = Math.hypot(px - 22 * s, pz + 22 * s), e = Math.hypot(r.lx + 26, r.lz - 26);
        const w = Math.max(off < 5 ? 1 - off / 5 : 0, e < 7 ? 1 - e / 7 : 0);
        t = w * 1.1 * k;
      }
      if (Math.abs(t - r.tilt) < 0.004) continue;
      r.tilt = t; moved = true;
      qy.setFromAxisAngle(up, r.ry); q.setFromAxisAngle(ax, t).multiply(qy);
      d.position.set(r.x, r.y, r.z); d.quaternion.copy(q); d.scale.set(r.wide, r.h * (1 - 0.25 * Math.min(1, t)), r.wide); d.updateMatrix();
      F.reedMesh.setMatrixAt(r.i, d.matrix);
    }
    if (moved) F.reedMesh.instanceMatrix.needsUpdate = true;
    if (burst && k >= 1) F.reedDone = true;   // 倒し終えたら回さない
  },

  // 家康の本陣（赤坂の岡山）と有馬の陣（赤坂の側の岸）。どちらも本物の旗本がいる
  camps: kStep(function* (rt) {
    const F = rt.flags, W = rt.world;
    const campStart = rt.scene.children.length;
    // 通し確認の白い無地の柱に見える巻いた旗架を省き、開いた家紋の幟を残す。
    KIT.honjin(rt, IEYASU.x, IEYASU.z, { mon: 'tokugawa', people: false, fire: true, hatazao: false });
    farSight(rt.scene.children.slice(campStart), { W, ground: { ...IEYASU, r: 24 }, far: 320 });
    addSite(rt, 'fort', IEYASU.x, IEYASU.z, '家康の本陣');
    F.ieyasu = yield* allyGroupK(rt, { name: '徳川家康の旗本', fullStrength: true, anchor: T(205, -146), facing: Y(-Math.PI * 0.75), width: 6, aggro: 4, seekRange: 8, order: 'hold', fixed: true, noRout: true },
      fl([{ type: 'busho', n: 1, o: { name: '徳川家康', invuln: true, horse: false } }, { type: 'samurai', n: 18 }, { type: 'gun', n: 4 }], 'tokugawa'));
    F.ieyasu.mon = 'tokugawa';
    yield 1; F.ieyasuU = F.ieyasu.units.find((u) => u.name === '徳川家康');
    // 本陣の前を固める旗本の備（数百。岡山の一帯に東軍の陣があった。tabi-mag gi0027）。川へは出ない
    F.hata = this.block(rt, { key: 'hata', name: '徳川家康の旗本', team: 0, flag: 'tokugawa', at: T(186, -128), facing: Y(-Math.PI * 0.75), w: 26, d: 8 });
    if (F.ieyasuU) F.ieyasuU._crouch = true;   // 床几に腰を下ろす（総大将は本陣で座る）
    for (const [dx, dz] of [[-10, 8], [10, 8], [0, 14]]) {
      yield 1; const flag = nobori(W, IEYASU.x + dx, IEYASU.z + dz, 'tokugawa', 7);
      farSight(flag, { far: 320 });
      rt.scene.add(flag);
    }
    // 有馬の陣の幕と幟は有馬家の左三つ巴。徳川の金扇の馬印は家康の本陣だけ（外様の陣に立てない・11/6）
    KIT.honjin(rt, T(88, -30).x, T(88, -30).z, { mon: ARIMA_MON, people: false, fire: true, yoroi: false, uma: false, hyoro: false, hatazao: false });   // 刈田の野の陣に俵は積まない（11/8 critic60 二1）
    addSite(rt, 'fort', ARIMA.x, ARIMA.z, '有馬豊氏の陣');
    // 11/18 クラウド持ち主（330秒 874×402・初めての目）：逃げ込む先の有馬の陣が幕と幟だけの空き地に見えた（旗本は岸へ出ている）。
    //   幕の口に陣の番を本物で五人（侍一・鉄砲二・足軽二）。持ち場を動かず、手勢の帰還の数には入れない
    yield 1; F.arimaCamp = yield* allyGroupK(rt, { name: '有馬の陣の番', fullStrength: true, anchor: T(82, -33), facing: Y(-Math.PI / 2), width: 5, spacing: 2, aggro: 5, seekRange: 6, order: 'hold', fixed: true, noRout: true },
      fl([{ type: 'samurai', n: 1 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 2, o: { flagScale: 1 } }], ARIMA_MON));
    F.arimaCamp.mon = ARIMA_MON;
    // 11/18 05:15 クラウド持ち主（act bot 96秒）：陣の番が「後ろでじっとする味方を押し出す」仕組み（army_relief）に攻めへ替えられ、陣を離れて五人が一点に重なった。本陣の番として押し出さない
    F.arimaCamp.campGuard = true; F.arimaCamp.noFrontline = true;
    // 11/18 07:55 クラウド持ち主（act bot 81秒：陣の番五人が attack で30m 先の一点に重なる★★）：共通の ally_goal（hold の味方の備を本人の行き先へ連れて行く）が
    //   陣の番も連れ出していた。持ち場を守る印（stay）を立て、下知が替えられても毎コマ幕の口へ戻す
    F.arimaCamp.stay = true; F.arimaCampAt = { x: F.arimaCamp.anchor.x, z: F.arimaCamp.anchor.z };
  }),

  // 陣形の塊（備）を一つ。名目は史実の兵数 ÷ SC。近くは本物の兵に替わる
  block(rt, o) {
    const W = rt.world, F = rt.flags;
    const add = W.addDistantArmy;
    W.addDistantArmy = function (p) { return add.call(this, { ...p, w: o.w, d: o.d, kind: o.kind || 'mixed', flagRate: 0.5, mon: o.flag, team: o.team, farFill: true, host: false }); };
    let b;
    try { b = fieldButai(rt, { name: o.name, team: o.team, faction: o.team ? o.flag : 'tokugawa', kind: 'ashigaru', nominal: Math.round(HIST[o.key] / SC), armor: ARM[o.flag], flag: o.flag, at: o.at, facing: o.facing, realMax: 0 }); }
    finally { W.addDistantArmy = add; }
    b.noSwitch = true;
    b._autoSwitch = () => {};
    if (b.light) { b.light.army.noWake = false; b.light.army.team = o.team; }
    b.key = o.key;
    // 絵の兵を置かない時も、下知の行き先は進める。本物の旗本が
    // 動かない空の備へ戻り続け、渡河も伏兵の寄せも止まっていた。
    if (b.light?.army.empty) {
      const update = b.update;
      b.update = (dt) => {
        const march = b.k04March, A = b.light.army;
        if (march && !b.routedL) {
          const dx = march.to.x - A.cx - A.off.x, dz = march.to.z - A.cz - A.off.z;
          const d = Math.hypot(dx, dz), step = Math.min(d, march.speed * dt);
          if (d > 0) { A.off.x += dx / d * step; A.off.z += dz / d * step; }
          if (step >= d) b.k04March = null;
        }
        update(dt);
      };
    }
    F.blocks.push(b);
    return b;
  },
  go(b, to, speed = 1.6, opt = {}) {
    if (!b || !b.light || b.routedL) return;
    const p = lightPos(b), d = Math.hypot(to.x - p.x, to.z - p.z);
    b.light.moveTo(to.x, to.z, Math.max(0.5, d / speed), opt);
    if (b.light.army.empty) b.k04March = { to, speed };
    b.cmd = { id: opt.charge ? 'charge' : 'move', to, target: null, form: 'line' };
  },

  toStep(rt, n) {
    const F = rt.flags, B = F.blk;
    if (F.ending || F.step >= n) return;
    F.step = n; F.stepT = rt.t;
    for (const k of ['go', 'noi', 'ford', 'camp']) rt.unmark(k);
    rt.obj('main', STEP_TEXT[n - 1], 'main', true);
    if (n === 1) {
      rt.setPhase?.('siege');
      rt.marker('go', () => this.baitPoint(rt), '刈田の島左近の兵');
      sfx('horagai', 0.8);
      rt.say('中村一栄', 'かかれ！　刈田の者どもを追い散らせ', 2.6);
      rt.army.play('toki', T(80, 0), 1.3);
      this.go(B.saki, T(68, 0), 2.6, { charge: true });
      this.go(B.arima, T(70, -16), 1.6);   // 有馬の隊も田へ出て加わる（乱戦。川は越えない）
      // 12/08 kaito「ギチギチしすぎ・もっと開かせていい・兵も少なくなる」：中村・頼母・有馬の旗本と手勢の六十二人が囮の十五人へ寄り、本人の六m 内に二十〜三十人が重なった。
      //   有馬の旗本（本物）は岸の際で待つ（布陣図の「岸で受ける有馬隊」・軽い備 B.arima は田へ出る）。?gap1208=0 で前
      if (live(F.arimaG) && !GAP1208) {
        F.arimaG.order = 'move'; F.arimaG.dest = T(70, -16);
        F.arimaG.onArrive = (g) => this.holdArima(g);
      }
      F.baitN0 = B.bait.aliveNominal();
    } else if (n === 2) {
      rt.marker('go', RING, '退く島左近の兵');
      // 先手の実兵も主人公と渡る。遠い備だけを追わせない
      F.follow = F.follow.filter(([g]) => g !== F.noi && g !== F.kazu);
      for (const g of [F.noi, F.kazu]) { g.order = 'move'; g.dest = RING; g.speed = 4.8; g.noEngage = true; }   // 11/18 クラウドさ：追う間は横を退く蒲生の組へ一人ずつ寄り道しない（隊の後ろが川の東の岸で斬り合い続け、両岸に割れて止まった）。6m 内は応戦する
      // 11/21 16:50 クラウド持ち主（act bot 1637：中村の旗本と頼母の組が同じ RING へ向かい、141〜241秒 (81,31) の一点に重なって move のまま止まった＝bot「着いて待つ」）。
      //   深田の手前で二組を左右（局所 z ±7）に分けて並べ、着いたらその場で構える（hold・十四m内は応戦）。伏兵の後の防戦は ambush・holdVanguard のまま
      F.noi.dest = T(-18, -5); F.kazu.dest = T(-18, 9);
      for (const g of [F.noi, F.kazu]) g.onArrive = (gg) => { if (gg.order !== 'move') return; gg.order = 'hold'; gg.anchor = { ...gg.dest }; gg.dest = null; gg.seekRange = 14; };
    } else if (n === 3) {
      this.ambush(rt);
      F.defenseHp = rt.player.u.hp;
      rt.marker('noi', () => this.defensePoint(rt), '野一色頼母の旗');
    } else if (n === 4) {
      // 囮の実兵は隊列合わせを終え、退く先手を追う。追撃の下知を hold で上書きしない。
      F.follow = F.follow.filter(([g]) => g !== F.gamo);
      rt.marker('ford', T(64, 4), '杭瀬川の赤坂の側の岸');
      sfx('horagai', 0.8);
      // 史実：岡山で見ていた家康が兵を引かせた（内府＝内大臣。大御所は後の呼び名）
      rt.after(2.5, () => rt.say('使番', '岡山より下知。深追い無用、杭瀬川を越えて引けとの内府様の仰せ', 3.2));
      // 11/17 K355 iMac n-kwatch（漫画から：井伊が後詰に出ようとするのを、家康が「挑発に乗るな」と止めた＝負けを認めて引く総大将）。自分の言葉で一つ
      rt.after(6.4, () => { if (!F.ending && !rt.over) rt.say('中村の侍', '井伊殿が後詰に出ると申されたが、内府様が止められたそうな。誘いに乗るな、と', 3.6); });
      for (const b of [B.shima, B.akashi, B.bait]) this.go(b, T(20, b === B.akashi ? 14 : -10), 2.2, { charge: true });
      // 音だけの斉射ではなく、葦の鉄砲衆自身が岸へ出て退く先手を撃つ。
      // 渡河はせず、大垣の側の岸に射撃の持ち場を固定する。
      if (live(F.guns)) {
        const bank = T(26, 14);
        F.guns.fixed = true; F.guns.order = 'move'; F.guns.dest = bank; F.guns.speed = 3;
        F.guns.onArrive = (g) => { g.order = 'hold'; g.anchor = bank; g.dest = null; };
      }
    } else if (n === 5) {
      // 12/12 クラウド 杭瀬川の持ち主（act bot 0948：757秒 勝った後の続きの段で、もう行き先でない印「有馬豊氏の陣」へ着いて六秒なにも起きない）：
      //   ⑤の中の段の任務（b_depth の dp：明石の手を払え など・十分近く続く）の間と続きの段（k652m）の間は陣の印を消す（行き先はその任務の札とピンだけ）。?k1212cm=0 で前
      // 12/12 11:30 UTC 同じ持ち主（act bot 1121：723秒 逆寄せ「取って返す敵の新手を退けよ」（k780_jikan・k780j）の間も陣の印が残り、着いて六秒なにも起きない）：その間も消す。?k1212cm2=0 で前
      rt.marker('camp', ARIMA, KQ_CAMP_OFF ? '有馬豊氏の陣' : () => (rt.flags.k652m === 'on' || (rt.objectives || []).some((o) => (o.id === 'dp' || (!KQ_K780_OFF && o.id === 'k780j')) && !o.state) ? '' : '有馬豊氏の陣'));
      rt.say('有馬豊氏', '中村の者を通せ！　鉄砲、川へ向けて構えよ', 3);
      // 岸へ着いた先手も陣の内へ収める。川岸の古い行き先で帰還待ちにしない。
      for (const g of F.returnGroups) if (live(g)) {
        g.order = 'retreat'; g.dest = ARIMA; g.speed = 4.2; g.focus = null; g.onArrive = null;
      }
      this.go(B.arima, T(62, -8), 1.8);
      if (live(F.arimaG)) {
        F.arimaG.order = 'move'; F.arimaG.dest = T(64, -12);
        F.arimaG.onArrive = (g) => this.holdArima(g);
      }
      // 鉄砲の音は有馬の鉄砲衆が実際に撃った時に鳴らす。
    }
  },

  // 囮が退くふり：刈田の兵が葦の原の方へ退き、中村の先手が追う
  feign(rt) {
    const F = rt.flags, B = F.blk;
    if (F.feigned) return;
    F.feigned = true; F.feignT = rt.t;
    for (const u of F.gamo?.units || []) u._crouch = false;
    // 刈田で迎撃へ移した実兵にも、囮の退く下知を戻す。
    if (!F.follow.some(([g]) => g === F.gamo)) F.follow.push([F.gamo, B.bait, 0, 0]);
    this.go(B.bait, T(-48, -4), 3, { back: true });   // 杭瀬川を東へ越えて葦の原の方へ
    rt.say('野一色頼母', '逃げるぞ。川を越えて追え、首を取れ！', 3);
    rt.after(3.2, () => rt.say('有馬豊氏', '深追いするな！　川の向こうは葦の原じゃ', 3));
    this.go(B.saki, T(-14, 0), 2.8, { charge: true });
    // 11/18 クラウド持ち主（描かずの数え：刈田の段で蒲生の組は蒲生一人を残して討たれ、②の追う段の27秒は本人の討ち取り0＝
    //   「追えば討てる」の油断が出ず③の落差が無い・journey 2）：退く塊の最後尾に殿の六人（本物）を残す。少し打ち合って崩れ、川へ逃げる
    //   置き場は本人から退く先（川）へ十二歩。塊の中心（lightPos）は七十歩も後ろで、殿が本人の背に湧いて追いつけなかった
    const P0 = rt.player.u.pos, dx = RING.x - P0.x, dz = RING.z - P0.z, dl = Math.hypot(dx, dz) || 1, rp = { x: P0.x + dx / dl * 12, z: P0.z + dz / dl * 12 };
    F.rearG = enemyGroup(rt, { faction: 'ishida', name: '刈田の殿', anchor: { x: rp.x, z: rp.z }, facing: Y(Math.PI / 2), width: 4, formation: 'line',
      morale: 70, dmgMult: 0.7, order: 'attack', aggro: 10, seekRange: 16, speed: 3 },
    fl([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5, o: { keep: true } }], 'ishida'));
    // 11/19 クラウド持ち主（act bot 0644〜0646：②の討ち取り 0・0・2）：殿の六人は追う味方（中村・頼母）にも斬られ、本人が着く前に尽きる。
    //   味方からの傷を三割五分に（本人の手で討つ場を残す。本人からの傷はそのまま）
    for (const u of F.rearG.units) u.takeNonPlayer = 0.35;
    // 12/12 17:05 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1704：②の115秒に囲まれて倒れた＝刈田の殿の足軽28・侍34を一秒で。退く島左近の兵・蒲生の組と同じ②の床の組に入っていなかった）→ 本人への倍を0.5に（?k1212fl=0 で前）
    if (!/[?&]k1212fl=0\b/.test(globalThis.location?.search || '')) F.rearG.dmgMultPlayer = 0.5;
    F.rearT = rt.t;
    F.foes.push(F.rearG);
    // 11/21 クラウド持ち主（07:18 の⑥①・描かずの数え：②の間 B.bait は絵の兵を持たない空の備で、本人の六十m内の敵は殿と蒲生の八人だけ・69〜82秒は一人）：
    //   退く島左近の兵を本物の十五人（幟四本）で殿の先に置き、備（B.bait）に付いて川の方へ退かせる。③で向き直って伏兵に加わる（史実の「引き返した左近の兵」）
    const fp = { x: P0.x + dx / dl * 26, z: P0.z + dz / dl * 26 };
    F.fleeG = enemyGroup(rt, { faction: 'ishida', name: '退く島左近の兵', anchor: fp, facing: Y(Math.PI / 2), width: 6, formation: 'line',
      morale: 70, dmgMult: 0.7, order: 'hold', aggro: 6, seekRange: 10, speed: 2.6, ...(KQ3 ? { queue: 'foot', onFull: (g) => { for (const u of g.units) u.takeNonPlayer = 0.3; } } : {}) },
    fl([{ type: 'samurai', n: 1, o: { keep: true } }, { type: 'ashigaru', n: 4, o: { keep: true, flagScale: 1 } }, { type: 'ashigaru', n: 10, o: { keep: true } }], 'ishida'));
    if (!/[?&]k1212fl=0\b/.test(globalThis.location?.search || '')) F.fleeG.dmgMultPlayer = 0.5;   // 12/12：②の追う段で足軽の一太刀の床28→20（上の floorGmMin と組）
    for (const u of F.fleeG.units) u.takeNonPlayer = 0.3;   // act bot 0403〜0407：②の本人の討ち取り 2・0・2（味方が先に斬る）→ 味方からの傷を三割
    F.foes.push(F.fleeG);
    F.follow.push([F.fleeG, B.bait, 0, 0]);
    this.toStep(rt, 2);
  },

  // 伏兵：葦から明石全登、林の陰から左近の本隊。刈田の兵も向き直る
  ambush(rt) {
    const F = rt.flags, B = F.blk;
    // 渡河を終えた頼母と中村の組は、その場で伏兵を迎え撃つ。
    // 旗の横で防ぐ間に、古い行き先へ隊の要だけが進み続けないようにする。
    for (const g of [F.noi, F.kazu]) if (g) g.noEngage = false;
    this.holdVanguard(rt);
    // 頼母がまだ岸にいる場合も、防戦の場所を川の手前へ戻さない。
    const flag = F.noiU?.pos && LX(F.noiU.pos) < -6 && dist(F.noiU.pos, RING) < 24 ? F.noiU.pos : RING;
    F.defenseX = flag.x; F.defenseZ = flag.z;
    // 囮も向き直って戦う。備への隊列合わせで攻撃を待機に戻さない。
    F.follow = F.follow.filter(([g]) => g !== F.gamo);
    F.gamo.order = 'attack'; F.gamo.seekRange = 30;
    if (F._k04GamoBack) { F._k04GamoBack = false; F.gamo.peaceful = false; F.gamo.noEngage = false; }   // 12/25 ②で退いた蒲生備中を③の伏兵と一緒に向き直らせる（k1225gb）
    rt.unmark('go');
    F.reedBurstT = rt.t;
    F._ikCapT = 0.5;   // K564 11/28：伏兵の四十五人が一度に出るので、携帯の本物の兵の上限の刈り込み（ikkoMemCap・三秒ごと）を半秒後に回す
    // K564 11/28 21:50 クラウド 杭瀬川の持ち主（bot --mobile の数え：伏兵の出の一瞬に本物の兵の山 292＝上限250越え）：出す前に、出る数（五十五人ほど）の分だけ先に見えない遠い組を刈り込む
    { const F0 = F._ikCapT; F._ikCapT = 0; ikkoMemCap(rt, 0, realCapOf(rt.def) - 55); F._ikCapT = F0; }
    B.akashi = this.block(rt, { key: 'akashi', name: '明石全登の伏兵', team: 1, flag: 'ukita', at: AKASHI_HIDE, facing: Y(-0.6), w: 36, d: 12 });
    B.shima = this.block(rt, { key: 'shima', name: '島左近の本隊', team: 1, flag: 'ishida', at: SHIMA_HIDE, facing: Y(Math.PI - 0.6), w: 26, d: 10 });
    this.go(B.akashi, T(-24, 22), 2.4, { charge: true });
    this.go(B.shima, T(-22, -16), 2.4, { charge: true });
    this.go(B.bait, T(-36, 2), 2.2, { charge: true });
    // 葦の縁に膝をつく明石の鉄砲衆（本物）。先手の横腹を撃つ
    const guns = enemyGroup(rt, { faction: 'ukita', name: '明石全登の鉄砲衆', anchor: T(-26, 26), facing: Y(-0.4), width: 8, formation: 'line', noRout: true,
      morale: 90, dmgMult: 0.8, order: 'hold', aggro: 10, seekRange: 40, speed: 2.6, queue: KQ_Q },
    fl([{ type: 'gun', n: 14 }, { type: 'samurai', n: 1 }], 'ukita'));   // もっと鉄砲を（BK の 3）
    // 11/18 クラウド持ち主（act bot 375秒：受けた傷 鉄砲3・侍0＝伏兵の横撃ちが怖くない）：鉄砲衆の弾は本人へは素の重さで（味方へは0.8のまま）
    guns.dmgMultPlayer = 1;
    // 11/19 クラウド持ち主（描かずの数え）：伏兵が出て一秒で共通の「敵が間近、持ち場から打って出る」が鉄砲衆を attack にし、
    //   葦の縁を離れて味方を追い八十m先まで歩き去り、③の二十〜五十秒は一発も撃たなかった→持ち場を固めて葦の縁から撃ち続ける（④で岸へ出るのは今のまま）
    guns.fixed = true;
    // 12/12 15:20 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1503 が③の222秒で倒れた：鉄砲衆の守りの侍一人の一太刀38＝本人の命 55→17、続く弾二発で倒れた。
    //   一太刀は床（player_hurt.js・侍は命の六割×0.7×群の倍0.8）で決まるので、刃だけ本人への倍を0.5に（dmgMultPlayerMelee で弾は本人への倍を通さない）。?k1212gs=0 で前
    if (!/[?&]k1212gs=0\b/.test(globalThis.location?.search || '')) { guns.dmgMultPlayer = 0.5; guns.dmgMultPlayerMelee = true; }
    F.guns = guns;
    F.foes.push(guns);
    // 明石全登と左近（本物の旗本に囲まれる。討てない。翌日の関ヶ原に出る）
    // 11/18 15:55 クラウド持ち主（act bot「もっと強い奴と斬り合いたい」・手柄の名0が毎回）：旗本の侍の一人ずつを兜の物頭（名のある侍・討てる）に。
    //   名は役目だけ（人の名は史料で確かめられないので付けない）。数は同じ十人
    // 共通の戦闘では invuln だけの敵将は本人が討てるため、史実の生存も指定する。
    F.akashiG = enemyGroup(rt, { faction: 'ukita', name: '明石全登の旗本', anchor: { ...AKASHI_HIDE }, facing: Y(-0.6), width: 6, formation: 'line', noRout: true,
      morale: 100, dmgMult: 0.5, order: 'hold', aggro: 6, seekRange: 10, speed: 2.6, queue: KQ_Q, noRetinue: !!KQ_Q },
    fl([{ type: 'busho', n: 1, o: { name: '明石全登', invuln: true, mustLive: true, horse: true } }, { type: 'samurai', n: 1, o: { name: '明石の物頭', keep: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 9, o: { keep: true } }, { type: 'ashigaru', n: 4, o: { keep: true } }], 'ukita'));
    const mkShima = () => enemyGroup(rt, { faction: 'ishida', name: '島左近の旗本', anchor: { ...SHIMA_HIDE }, facing: Y(Math.PI - 0.6), width: 6, formation: 'line', noRout: true,
      morale: 100, dmgMult: 0.5, order: 'hold', aggro: 6, seekRange: 10, speed: 2.6, queue: KQ_Q, noRetinue: !!KQ_Q },
    fl([{ type: 'busho', n: 1, o: { name: '島左近', invuln: true, mustLive: true, horse: true } }, { type: 'samurai', n: 1, o: { name: '島の物頭', keep: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 9, o: { keep: true } }, { type: 'ashigaru', n: 4, o: { keep: true } }], 'ishida'));
    const setG = (g, blk) => {
      // 11/18 クラウド持ち主（act bot 受けた傷0）：旗本の刃は味方の兵へは半ば（0.5）のまま、本人へは素の一太刀に
      g.kind = 'main'; g.dmgMultPlayer = 1; F.foes.push(g);
      // 物頭は味方の槍衾に先に討たれていた（描かずの数え：二人とも本人の二m まで来て味方に討たれ、手柄の名0）→本人でない者からの傷を二割に（army_combat.js の takeNonPlayer）
      for (const u of g.units) if (u.name && u.name.endsWith('物頭')) u.takeNonPlayer = 0.2;
      // 12/19 19:40 UTC クラウド 杭瀬川の持ち主（描かずの探り _k1219mg_probe：二割でも明石の物頭は本人の五十m 先・島の物頭は二十五m 先で味方に討たれ、手柄の名0）：
      //   本人でない者の傷では命の三割五分より下へは減らさない（手負いで踏みとどまる。止めは本人の手。update で一コマごとに割合を切り替える）。?k1219mf=0 で前
      if (!K1219MF_OFF) for (const u of g.units) if (u.name && u.name.endsWith('物頭')) (F.monoG || (F.monoG = [])).push(u);
      F.follow.push([g, blk, 0, 0]);
    };
    setG(F.akashiG, B.akashi);
    // 12/12 クラウド 杭瀬川の持ち主（重さ）：名のある将は護衛（馬廻・幟持ち 十三人）ごとその場で組まれ、明石と左近の二組が同じ一コマで 50ms 余り。
    //   左近の旗本は三コマ後（0.15秒・葦の陰の見えない所）に組む。?k1212kq=0 で前（同じコマ）
    if (KQ_Q) rt.after(0.15, () => { if (rt.over || F.shimaG) return; F.shimaG = mkShima(); setG(F.shimaG, B.shima); });
    else { F.shimaG = mkShima(); setG(F.shimaG, B.shima); }
    if (B.saki) B.saki.morale = Math.min(B.saki.morale, 48);
    rt.army.play('toki', AKASHI_HIDE, 1.5); rt.after(0.4, () => rt.army.play('toki', SHIMA_HIDE, 1.5));
    // 伏兵の銃声は上で置いた鉄砲衆の発砲に任せる。
    sfx('taiko', 1);
    rt.say('野一色頼母', '葦の中に鉄砲じゃ！　伏せておったか', 3);
    rt.after(4, () => rt.say('島左近', '釣れたわ。返せ、一人も川へ戻すな', 3));
  },

  // 伏兵が出た時に渡河中だった組も、渡り切った時点で防戦へ移る。
  holdVanguard(rt) {
    const F = rt.flags;
    for (const g of [F.noi, F.kazu]) if (live(g)) {
      const c = g.center();
      // 渡河が遅れた組は川を渡り切るまで進ませる。
      // 片方の組だけの遅れで先手全体の追撃を止めない。
      if (g.guardOn || LX(c) >= -6) continue;
      g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.seekRange = 14;
      // 将が斬り合う兵の後ろへ下がり続け、目標の旗まで動き続けないようにする。
      g.guardOn = true;
    }
  },

  // 包みが閉じる：頼母は深田で討たれ、先手が崩れる（史実どおり。主人公には救えない）
  closeRing(rt) {
    const F = rt.flags, B = F.blk;
    if (F.ringClosed) return;
    F.ringClosed = true;
    if (F.noiU?.alive) { F.noiU.invuln = false; rt.army.kill(F.noiU, null); }
    routButai(B.saki, 30);
    rt.say(F.mine.leader?.name || '手勢の侍', `${nm(rt)}殿、頼母様が……！　川まで退くほかござらぬ`, 3.2);
    rt.after(3.4, () => rt.say('中村一栄', '退け！　杭瀬川を越えよ！', 3));
    // 12/24 01:05 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0049 が271秒に倒れた：③の防戦を命28で凌ぎ、包みが閉じた一コマに明石全登の旗本の侍の横からの一太刀24で倒れた＝退けの下知を聞く間も無い）：
    //   包みが閉じた時に本人の命が四割を切っていれば、本人を的にした六m 内の敵を二・五秒だけ一歩引かせる（頼母の最期と「退け」の下知の間の息継ぎ。数と強さは同じ）。?k1224br=0 で前
    if (!/[?&]k1224br=0\b/.test(globalThis.location?.search || '') && rt.player.u.hp < rt.player.u.maxHp * 0.4) {
      const P = rt.player.u.pos;
      for (const e of rt.army.units) {
        if (!e.alive || e.team !== 1 || e.target !== rt.player.u || Math.hypot(e.pos.x - P.x, e.pos.z - P.z) > 6) continue;
        e.target = null; e.atk = null; e.watch = null; e.aiT = Math.max(e.aiT || 0, 2.5);
      }
    }
    F.follow = F.follow.filter((f) => f[0] !== F.noi && f[0] !== F.kazu);
    for (const g of [F.noi, F.kazu]) if (live(g)) { g.order = 'retreat'; g.dest = T(90, -12); g.speed = 4; g.focus = null; }
    // 11/18 17:50 クラウド持ち主（act bot 3回：④の退きが22〜34秒・討ち取り0＝本人が追手より先に川まで七十mを走り切る）：
    //   左近の「一人も川へ戻すな」のとおり、明石の旗本を浅瀬の手前（局所 x22・本人と浅瀬の間）へ先回りさせて退き口を塞ぎ、
    //   左近の旗本は本人の背の十mへ寄せる。塞ぐ組を斬り抜けて渡る（journey 3「背に追手・川の中まで」）
    const PL = L(rt.player.u.pos);
    F.follow = F.follow.filter((f) => f[0] !== F.akashiG && f[0] !== F.shimaG);
    const cut = T(34, Math.max(-14, Math.min(18, PL.z + (4 - PL.z) * 0.6))), back = T(PL.x - 10, PL.z);
    // 旗本が防戦で討たれ減っていたら（act bot 1751：④24秒・討ち取り1）、本人に近い伏兵の組の生きた物を塞ぎに回す
    const alive = (g) => live(g) ? g.units.filter((u) => canReturn(u) && !u.downed).length : 0;
    const near = rt.army.groups.filter((g) => g.team === 1 && g !== F.guns && alive(g) >= 4 && dist(g.center(), rt.player.u.pos) < 60)
      .sort((a, b) => (alive(b) >= 8) - (alive(a) >= 8) || dist(a.center(), rt.player.u.pos) - dist(b.center(), rt.player.u.pos));
    // act bot 1753・1755（④27・34秒・討ち取り0）：防戦の場から走らせた組は本人より先に浅瀬の手前へ着けない。
    //   明石の八百のうち浅瀬の北の岸の葦に残した一手（十二人）を、包みが閉じた時に岸から出して浅瀬の手前を塞がせる
    //   出る所は本人から六十m余りの北（三十五mでは野の真ん中に急に湧いて見えた）。足を五・五にして本人より先に浅瀬の手前へ
    // 12/05 12:50 クラウド 杭瀬川の持ち主（act bot 1239：③で鉄砲に二度撃たれ命36で④へ入り、浅瀬の手前でこの手の足軽に囲まれて二太刀（21・16）で231秒に倒れた）：
    //   刃は④の新手（reserveDmgMult 0.4）に揃えて 0.8→0.5（塞ぐ形と数・足は同じ。斬り抜ける手応えは残す）
    const cutG = enemyGroup(rt, { faction: 'ukita', name: '明石の後の手', anchor: T(30, 64), facing: Y(Math.PI), width: 6, formation: 'line', noRout: true,
      morale: 90, dmgMult: 0.5, order: 'hold', aggro: 12, seekRange: 24, speed: 5, ...(KQ3 ? { queue: 'foot' } : {}) },
    fl([{ type: 'samurai', n: 3, o: { keep: true } }, { type: 'ashigaru', n: 9, o: { keep: true } }], 'ukita'));
    cutG.chaseSoft = true; F.foes.push(cutG);
    F.cutG = cutG;
    // 12/13 00:20 UTC クラウド 杭瀬川の持ち主（act bot --mobile 0012・0017：④で浅瀬の手前を塞ぐこの手の足軽に四人で囲まれ、命71→19 を三秒・83→0 を十四秒で倒れた（二本続けて）。
    //   刃 0.5 は床（足軽の一太刀 35 の半分まで）に止まって一太刀18〜20 のまま）→ 本人への倍だけ 0.3（床も 0.3 まで下がり一太刀およそ11）。塞ぐ形・数・足は同じ。?k1213cg=0 で前
    if (!/[?&]k1213cg=0\b/.test(globalThis.location?.search || '')) cutG.dmgMultPlayer = 0.3;
    rt.army.play('toki', T(30, 64), 1.2);
    // act bot 1759 の足跡：③の終わりに本人の二十五m内に「新手」の待つ備が二十〜五十人いたのに、④に入ると畳まれて（def.reserveFold）逃げ散り、
    //   川までの十五m内の敵が0。本人に近い新手を二組まで畳む列から外し、追手として背を追わせる（刃は reserveDmgMult の0.4のまま）
    const S = F._dr;
    if (S && S.E) {
      const keep = S.E.filter((g) => alive(g) >= 4 && dist(g.center(), rt.player.u.pos) < 40)
        .sort((a, b) => dist(a.center(), rt.player.u.pos) - dist(b.center(), rt.player.u.pos)).slice(0, 2);
      for (const g of keep) {
        S.E.splice(S.E.indexOf(g), 1);
        g.stay = false; g.order = 'attack'; g.dest = null; g.seekRange = 40; g.aggro = 14; g._apCharge = true;
      }
    }
    const backG = [F.shimaG, ...near].find((g) => g && g !== cutG && alive(g) >= 4);
    for (const [g, to, sp] of [[cutG, cut, 5.5], [backG, back, 4.4]]) if (g) {
      g.order = 'move'; g.dest = to; g.speed = sp; g.focus = null; g.onArrive = null; g.cutTo = to; g.stay = false;
    }
    rt.after(4, () => this.toStep(rt, 4));
  },

  // 11/19 クラウド持ち主（act bot 0625・0641：討てない蒲生備中・島左近が本人へ一太刀二十四〜三十八を五〜七度浴びせ、224・242秒で倒した）：
  //   史実で生きる敵将（mustLive）は本人を一太刀斬ったら十八秒は本人へ打ち込まない（周りの兵と斬り合う）。討てない者に削り殺されない
  spareTick(rt, P) {
    const F = rt.flags;
    const nG = (F.gamo ? 1 : 0) + (F.shimaG ? 1 : 0) + (F.akashiG ? 1 : 0);   // 伏兵の組は③で出来るので、出来たら数え直す
    // 12/25 F84（K564・K727）：段の記録から続けると flags の数（spareN）だけ戻り、並び（spareGen）が無いまま読んで毎コマ投げた（「途中から続ける」の後に一時停止の札へ落ちる）。並びが無ければ作り直す
    if (F.spareN !== nG || !Array.isArray(F.spareGen)) { F.spareN = nG; F.spareGen = []; for (const g of [F.gamo, F.shimaG, F.akashiG]) for (const u of g?.units || []) if (u.mustLive) F.spareGen.push(u); }
    const hp = P.hp, hurt = F.spareHp != null && hp < F.spareHp - 0.5;
    F.spareHp = hp;
    for (const u of F.spareGen) {
      if (!u.alive) continue;
      // 12/12 14:45 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1439：③の 201・221秒に討てない蒲生備中が二十秒おきに一太刀二十六・二十四、
      //   受けた傷の三割余りが討てない将＝十八秒の間では③の長い押し合いで二度目が来た）→ 三十秒に。15:12 act bot 1508 の二本が①②でも二十秒おきに蒲生の一太刀28を三〜四度（傷の半分）受けて倒れた→ どの段も四十秒は打ち込まない。?k1212sp=0 で前
      if (hurt && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 2.6 && (u.target === P || u.atk || u.swing)) u.spareUntil = rt.t + (SP1212 ? 40 : 18);
      u.playerOpeningBlocked = (u.spareUntil ?? 0) > rt.t;
    }
  },

  update(rt, dt) {
    const F = rt.flags, B = F.blk;
    fillWakeTick(rt, dt);   // 12/26 足した島左近の備が attack・的無しで五十〜九十五m 先に立つのを本人の所へ駆けさせる（?k1226fw=0 で前）
    waveIdleTick(rt, dt);   // 12/28 着いた逆寄せの波の兵が相手を持たず立つのを寄せる（?k1227nw=0 で前）
    sakonNearTick(rt, dt);   // 12/23 ⑤の続きの段で左近の旗本と斬り合う秒も段の場に（?k1223sk2=0 で前）
    if (F.ending || F.victoryShown || !F.step) return;
    if (F.monoG) for (const u of F.monoG) if (u.alive) u.takeNonPlayer = u.hp <= u.maxHp * 0.35 ? 0 : 0.2;
    const P = rt.player.u, PL = L(P.pos);
    butaiTick(rt, dt);
    // 11/27 クラウド k365-cloud-09（K582 の関所・act bot：②の追う間に、近づいた所で本物に替わった西軍の遠くの備（depth_real の『遠くの備』）が
    //   本人へ斬りかかり、伏兵の前に倒れた（4本に2本・傷の七割）。史実どおり西軍が打って出るのは③の伏兵から。②までは遠くの備は持ち場で構えるだけ（③で外す）
    if ((F._k04FarT = (F._k04FarT || 0) - dt) <= 0) {
      F._k04FarT = 1;
      const early = F.step <= 2;
      // 12/05 15:00 クラウド 杭瀬川の持ち主（act bot 1441 の91秒 ★★：『福島正則の二の備 二』六人が持ち場から八十m 離れ、有馬の陣の脇 (-29,-6) で
      //   行き先無しの attack のまま一点に重なった）：持ち場から三十m より離れた福島・池田・家康の旗本の備が、十m 内に敵無しで十秒一・五m も動かなければ、
      //   その場を持ち場に槍の並びで構えさせる（散って立つ）。持ち場へ戻すと③の伏兵が本人へ集まり act bot 三本に二本倒れたので、戻さない
      for (const g of rt.army.groups) if (g.team === 0 && typeof g.name === 'string' && /^(福島正則|池田輝政|徳川の旗本)/.test(g.name) && g.count && !g.routed) {
        const c = g.center();
        if (!g._k04Home) { g._k04Home = { x: c.x, z: c.z }; continue; }
        const H = g._k04Home, s = g._k04St;
        if (Math.hypot(c.x - H.x, c.z - H.z) < 30 || g.order === 'hold' || !s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._k04St = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - s.t < 10) continue;
        if (rt.army.units.some((u) => u.alive && !u.gone && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - c.x) < 10 && Math.abs(u.pos.z - c.z) < 10)) continue;
        g._k04St = null;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g.formation = 'yari';
        g.seekRange = Math.max(g.seekRange || 0, 25);
        for (const u of g.units) { u.aiT = 0; u.target = null; }
      }
      for (const g of rt.army.groups) if (g.name === '遠くの備') {
        const foe = g.team === 1;
        if (foe && early && !g._k04Far) { g._k04Far = true; g.noEngage = true; }
        else if (foe && !early && g._k04Far) { g._k04Far = false; g.noEngage = false; }
        // 12/05 クラウド 杭瀬川の持ち主（act bot 1412 の391秒 ★★）：③より後、本人から遠い遠くの備五人が行き先無しの attack のまま
        //   (-21,-8) の一点に重なって止まった。本人から四十五m より遠く、十二秒一・五 m も動かない遠くの備は、その場を持ち場に槍の並びで構えさせる（近づけば斬り合う・有岡と同じ）
        // 12/05 15:05 同（act bot 1455 の471秒 ★★）：有馬の陣の脇 (-20,-8) で味方の遠くの備五人も同じく重なった。味方は本人の近さに関わらず、十m 内に敵がいなければ構えさせる
        if (foe && early || g.routed || !g.count || g.order === 'hold') { g._k04FarSt = null; continue; }
        const c = g.center(), s = g._k04FarSt;
        if (foe && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 45 || !s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._k04FarSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - s.t < 12) continue;
        if (!foe && rt.army.units.some((u) => u.alive && !u.gone && u.team !== g.team && !u.fleeing && Math.abs(u.pos.x - c.x) < 10 && Math.abs(u.pos.z - c.z) < 10)) continue;
        g._k04FarSt = null;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null; g.onArrive = null; g.formation = 'yari';
        g.seekRange = Math.max(g.seekRange || 0, 25);
        for (const u of g.units) { u.aiT = 0; u.target = null; }
      }
    }
    // 11/22 クラウド 杭瀬川の持ち主（K564）：mem=4 の描かずの数え（_k04_memcount.mjs）60秒 214・150秒 252・180秒 231・210秒 208（予算205）→
    //   遠い・斬り合っていない組の名の無い徒を外す（前線・伏兵の斬り合い・名のある将・旗は減らさない）。兵の並びが増えたらその場で回す
    if (rt.army.units.length > (F._k04UL || 0)) F._ikCapT = 0;
    F._k04UL = rt.army.units.length;
    ikkoMemCap(rt, dt, realCapOf(rt.def));   // K564 11/28：記憶の多い携帯でも本物の兵を上限（250）の内へ（mem_budget --mobile 90秒の山 296 だった）
    this.reedTick(rt, dt);
    this.spareTick(rt, P);
    // 行き先の印に着いたら必ず一言（K175：着いても6秒何も起きない）
    if (!F.arrSaid) F.arrSaid = {};
    if (F.step === 5 && !F.arrSaid[5] && dist(P.pos, ARIMA) < 12) { F.arrSaid[5] = 1; rt.say('有馬豊氏', 'よう戻った。先手の者も陣の内へ通せ！', 2.8); }
    // 11/29 クラウド 杭瀬川の持ち主（act bot 0747：547秒 続きの段の間も残る印「有馬豊氏の陣」へ着いて六秒なにも起きない）：
    //   続きの段で陣の十m へ入り直したら、有馬が次の下知を一声（四つを順に・二十秒おき）
    const inA = F.k652m === 'on' && dist(P.pos, ARIMA) < 10, enterA = inA && !F.inArimaP;
    F.inArimaP = inA;
    if (enterA && rt.t - (F.arimaSayT ?? -99) > 20) { F.arimaSayT = rt.t; rt.say('有馬豊氏', ARIMA_MORE[(F.arimaN = (F.arimaN || 0) + 1) % 4], 2.4); }
    // 11/18 19:55 クラウド持ち主（act bot 1939：116秒 印「野一色頼母の旗」に着いて六秒、台詞も敵の寄りも無かった）：
    //   着いたら頼母の一声と、本人に一番近い伏兵の組（鉄砲衆の外・四十m内）が旗へ打ち掛かる
    // 11/18 21:20 クラウド持ち主（act bot 2116：261秒 旗が頼母に付いて動いた後、もう一度着いて六秒なにも起きない）：
    //   一度離れて（十四m より外）また着いた時も、十二秒おきに近い伏兵の組を打ち掛からせる（台詞は初めの一度と、二度目以降は短い一声）
    const dDef = F.step === 3 ? dist(P.pos, this.defensePoint(rt)) : 99;
    if (dDef > 14) F.arrOut3 = true;
    const again = F.arrSaid[3] && F.arrOut3 && rt.t - (F.arrT3 ?? -99) > 12;
    if (F.step === 3 && (!F.arrSaid[3] || again) && dDef < 10) {
      if (F.arrSaid[3]) { if (F.noiU?.alive) rt.say('野一色頼母', '戻ったか。また来るぞ、構えよ', 2.2); }
      else { rt.say('野一色頼母', 'よう来た。旗の横で槍を揃えよ、ここを破らせるな', 2.8); if (!K1226D3_OFF && !F.defended) rt.objProgress('main', '旗の横で槍を揃え、葦から出る伏兵を待ち受けよ'); }
      F.arrSaid[3] = 1; F.arrOut3 = false; F.arrT3 = rt.t;
      let best = null, bd = 40;
      for (const g of rt.army.groups) if (g.team === 1 && g !== F.guns && g.kind !== 'main' && !g.routed && g.units.filter((u) => canReturn(u) && !u.downed).length >= 3) { const d = dist(g.center(), P.pos); if (d < bd) { bd = d; best = g; } }
      if (best) { best.stay = false; best.order = 'attack'; best.dest = null; best.path = null; best.onArrive = null; best.seekRange = Math.max(best.seekRange || 0, 30); best.aggro = Math.max(best.aggro || 0, 14); best._apCharge = true; }
      // 11/21 クラウド持ち主（act bot 0638：297秒 旗に二度目に着いて六秒なにも起きない＝近い伏兵が尽き、頼母も黙る）：
      //   打ち掛かる組が残らず、③に入って六十秒を過ぎていれば、その場で包みを閉じる（頼母の最期と退けの下知が続く）
      else if (rt.t - F.stepT > 60 && !F.ringClosed) this.closeRing(rt);
    }
    // 11/21 13:50 クラウド持ち主（携帯の見なし act bot 1339 二回：139・148・276秒 旗が頼母に付いて本人の方へ動き、旗の横に立つ本人の二十m内に敵がいないまま六秒）：
    //   旗の十二m内で二十m内に敵のいない間が二秒続いたら（六秒おき・iPad の見なし 1409 で127秒にもう一度出たので三秒・十秒から詰めた）、近い伏兵の組（六十m内）を打ち掛からせ、頼母が短く呼ぶ。組が尽きて③が六十秒を過ぎていれば包みを閉じる
    // 11/29 クラウド 杭瀬川の持ち主（act bot 0743：185秒 頼母に付いて動いた旗へ着き直して六秒なにも起きない＝前の呼びから六秒の間と二秒の溜めで最長八秒黙る）：
    //   旗の十m の外から内へ入り直した時は、前の呼びから三秒たっていれば溜めを待たずにすぐ呼ぶ
    const in10 = F.step === 3 && dDef < 10, enter3 = in10 && !F.in10p3;
    F.in10p3 = in10;
    // 12/26 01:30 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 0115 二本の③に四十〜五十秒なにも起きない★★「任務札が変わらず敵もいない」：
    //   POSLOG＝一本は旗の一m 横で、二十m 内に逃げる刈田の殿の一人が残るだけなのに「敵が居る」と数えて呼びが出ず、もう一本は旗の十四〜十七m に立って
    //   呼びの輪（十二m）の外だった。明石・左近の旗本（kind main）は呼びの的に入らず、葦から歩いて来るまで五十秒あいた）：
    //   逃げる兵は「敵が居る」に数えず、呼びの輪を十八m に。近い組が尽きたら旗本の組（名のある将は討てないまま・数と強さは同じ）を呼ぶ。?k1226lf=0 で前
    const LF = !/[?&]k1226lf=0\b/.test(globalThis.location?.search || '');
    if (F.step === 3 && !F.ringClosed && dDef < (LF ? 18 : 12) && rt.t - (F.lullT3 ?? -99) > (enter3 ? 3 : 6) &&
        (K1226ST_OFF ? !rt.army.nearestEnemy(P, 20, (q) => !q.isStruct && !q.civ && !q.noTarget && !(LF && q.fleeing)) : foes20(rt.army, P) < 2)) {
      F.lull3 = enter3 ? 9 : (F.lull3 || 0) + dt;
      if (F.lull3 > 2) {
        F.lull3 = 0; F.lullT3 = rt.t;
        let best = null, bd = 60;
        for (const g of rt.army.groups) if (g.team === 1 && g !== F.guns && g.kind !== 'main' && !g.routed && g.units.filter((u) => canReturn(u) && !u.downed).length >= 3) { const d = dist(g.center(), P.pos); if (d < bd) { bd = d; best = g; } }
        // 旗本の組は備（B.akashi・B.shima）に付いて歩くので、備ごと旗の前へ急がせる（着けば上の follow が打ち合いへ回す）
        if (!best && LF) {
          let bb = null, bg = null; bd = 90;
          for (const [g, blk] of [[F.akashiG, F.blk.akashi], [F.shimaG, F.blk.shima]]) if (g && blk && !blk.routedL && !g.routed && !g._k04Lured && g.units.filter((u) => canReturn(u) && !u.downed).length >= 3) { const d = dist(g.center(), P.pos); if (d < bd) { bd = d; bb = blk; bg = g; } }
          if (bb) {
            bg._k04Lured = true; const dp = this.defensePoint(rt);
            this.go(bb, { x: dp.x, z: dp.z }, 3.2, { charge: true });
            if (!K1226D3_OFF) rt.objProgress('main', (bg === F.akashiG ? '明石' : '島左近') + 'の旗本が来る。旗の横で迎え撃て');
            rt.say(F.noiU?.alive ? '野一色頼母' : (F.mine?.leader?.name || '手勢の侍'), LULL_COME[(F.lullA = (F.lullA || 0) + 1) % 4], 2.2);
            F.lull3 = 0; F.lullT3 = rt.t + 6;
          }
          if (bb) best = undefined; else best = null;
        }
        if (best === undefined) { /* 旗本を呼んだ */ }
        else if (best) {
          best.stay = false; best.order = 'attack'; best.dest = null; best.path = null; best.onArrive = null; best.seekRange = Math.max(best.seekRange || 0, 40); best.aggro = Math.max(best.aggro || 0, 14); best._apCharge = true;
          // 11/21 20:55 クラウド持ち主（携帯の見なし act bot 2048：199秒 旗に着いて六秒なにも起きない）：rt.say は同じ文を二十秒に一度しか出さず、
          //   二つの言葉を六〜八秒おきに替えると三度目が捨てられて黙る間ができていた。四つずつを順に回し、同じ文が二十秒より詰まらないように
          // 頼母が先に討たれていたら手勢の侍が呼ぶ（黙ったまま組が六十m を歩く間に六秒たっていた）
          rt.say(F.noiU?.alive ? '野一色頼母' : (F.mine?.leader?.name || '手勢の侍'), LULL_COME[(F.lullA = (F.lullA || 0) + 1) % 4], 2.2);
        } else if (rt.t - F.stepT > 60) this.closeRing(rt);
        else rt.say(F.noiU?.alive ? '野一色頼母' : (F.mine?.leader?.name || '手勢の侍'), LULL_HOLD[(F.lullB = (F.lullB || 0) + 1) % 4], 2.2);
      }
    } else if (F.step !== 3 || dDef >= 12) F.lull3 = 0;
    // 続きの段で端まで追われた兵も、戦場の外へ歩き続けない。
    if (F.k652m === 'on' && (F.edgeT = (F.edgeT || 0) - dt) <= 0) {
      F.edgeT = 0.25;
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || !u.pos || u.isPlayer || u.isStruct) continue;
        if (Math.abs(u.pos.x) <= 243 * WD && Math.abs(u.pos.z) <= 243 * WD) continue;
        if (u.team === 1 && u.fleeing && !u.name) { rt.army.despawn(u); continue; }
        u.pos.x = Math.max(-243 * WD, Math.min(243 * WD, u.pos.x));
        u.pos.z = Math.max(-243 * WD, Math.min(243 * WD, u.pos.z));
      }
    }
    // 刈田の段は先手と刈田の兵の小競り合いだけ（囮が数で押されて先に崩れ、退くふりの前に川を越えて逃げないように）
    if (F.step <= 2) fieldTick(rt, dt, { list: F.baitBlocks, reach: 40, k: 0.004, routAt: 0 });
    // 史実の杭瀬川は討死数十人の小競り合い（東軍が千余り減る大敗に見えた。11/8 critic60 十二1・二1）。塊どうしの削り合いは浅く
    else fieldTick(rt, dt, { list: F.blocks, reach: 40, k: F.step === 3 ? 0.006 : 0.004 });
    // 12/23 21:40 UTC クラウド 杭瀬川の持ち主（歴史好き bot 1539・2113 の ★★「有馬豊氏の旗本[attack]・中村勢の後ろの備[attack]が棒立ち」。POSLOG 2118：
    //   攻めの下知の味方の兵が、二十〜二十七m の立つ敵（明石の追手・明石の殿）を前に的を持たず立つ）：一秒おきに、攻めの下知の味方の備（自分の組の外）で
    //   的も振りも無く止まった兵に、三十m 内の立つ敵を的として渡す（込み合いの決まり crowdOk の内だけ・数と強さは変えない）。?k1223ac=0 で前
    if (!/[?&]k1223ac=0\b/.test(globalThis.location?.search || '') && (F._k04AcT = (F._k04AcT || 0) - dt) <= 0) {
      F._k04AcT = 1; F._k04SdN = (F._k04SdN | 0) + 1;
      // 12/24 05:20 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0507 の305秒「倒れて任務失敗」：④の退きで、布陣図の奥の備「石田の備 南 二」（move）が
      //   退く道へ寄せて来て、本人を一太刀二十五〜三十の素の刃で囲み、命92→0 を二十秒）：③④の間は布陣図の敵の備（g._fjR・筋書きの組でない）の本人への刃を
      //   ④の新手（reserveDmgMult）と同じ0.4に揃える（数・足・味方への刃は同じ）。?k1224fj=0 で前
      if (F.step >= 3 && !/[?&]k1224fj=0\b/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) if (g.team === 1 && g._fjR && g.dmgMultPlayer == null) g.dmgMultPlayer = 0.4 * (g.dmgMult ?? 1);
      // 12/27 09:40 UTC クラウド 杭瀬川の持ち主（act bot --mobile 描かず 0932 の529秒 倒れ★★：続きの段「浅瀬の殿」で明石の殿・浅瀬の殿・浅瀬の鉄砲の鉄砲十挺に十五〜十九m から
      //   6・13・13・28・28 と撃たれ、命100→0 を十七秒。この戦は gunGroupMult も gunCapPlayer も立てず、弾は一発三割五分の止めまで素で入っていた）：続きの段の間だけ、
      //   西軍の組の本人への弾の一発の止めを三割五分×0.6（命の二割一分）に（数・撃つ間・味方への弾・刃は同じ）。?k1227kg=0 で前（関ヶ原の ?k1227gc と分ける）
      if (F.k652m === 'on' && !/[?&]k1227kg=0\b/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) if (g.team === 1 && g.gunCapPlayer == null) g.gunCapPlayer = 0.6;
      const A = rt.army, rgOn = !/[?&]k1223rg=0\b/.test(globalThis.location?.search || '');
      // 12/23 23:05 UTC（歴史好き 2254 の50秒★★「手勢[attack]3 が棒立ち」）：本人の手勢も攻めの下知で的無く立つ時は同じく的を渡す・寄せる。?k1223sq=0 で前
      const sqOn = rgOn && !/[?&]k1223sq=0\b/.test(globalThis.location?.search || '');
      // 12/24 01:00 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0049-3 の685秒★★「味方の新手[attack]6・宇喜多の二の備 二[attack]2・石田の後ろの備 一[attack]2 が棒立ち」。
      //   POSLOG：味方の新手は二〜十m の『取って返す新手』の前で込み合いの上限で的が渡らず、三・五m の輪の内なので寄せも掛からず立つ。敵の備は本人を囲む上限（playerAtkMax）で十〜二十m に立つ）：
      //   ①敵の攻めの備（本人を的にする hunt＝focus の組は外す）にも同じく、本人でない立つ相手を的として渡す ②輪の内で的の渡らない兵は相手の脇（左右どちらか七十度）へ回り込ませる。?k1224cs=0 で前
      const csOn = rgOn && !/[?&]k1224cs=0\b/.test(globalThis.location?.search || '');
      // 12/24 05:40 UTC 同じ持ち主（歴史好き bot --mobile 0530 の POSLOG）：①628秒 本人を狙う「取って返す新手」[attack・focus] が本人から離れて二十五〜二十九m の味方の新手を前に立つ
      //   ②159秒 行き先に着いた手勢・中村一栄の旗本 [move] が二十〜二十九m の逃げる刈田の殿を前に立つ）：①本人から十二m より遠い focus の兵も、立っている時だけ本人でない相手を的に
      //   ②着いた move の味方の兵は、三十m 内の一番近い敵が逃げる者なら追い討ちに掛ける。?k1224fm=0 で前
      const fmOn = csOn && !/[?&]k1224fm=0\b/.test(globalThis.location?.search || ''), PU = rt.player.u;
      const vsOn = !/[?&]k1224vs=0\b/.test(globalThis.location?.search || '');
      // 12/28 11:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 1132-2 の270秒★★「有馬の後ろの備 一[move]17・中村一栄の旗本[retreat]3・野一色頼母の組[retreat]2」・
      //   1132-3 の170秒「無名[follow]6」が棒立ち。攻めの組は k1228nj のにじり寄りで六本続けて0）：同じにじり寄りを move・follow の味方の止まった兵にも、
      //   退き（retreat）の組は行き先の八m より手前で半ば以上が三秒止まり二十五m 内に立つ敵が居れば、その場で構えて受ける（hold）。的・数・強さ・刃は同じ。?k1228mr=0 で前
      const mrOn = !/[?&]k1228mr=0\b/.test(globalThis.location?.search || '') && !/[?&]k1228nj=0\b/.test(globalThis.location?.search || '');
      // 12/28 14:35 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 1429〜1430 の POSLOG_X：536・542秒 有馬豊氏の旗本・頼母の組[attack]の止まった兵は
      //   着いた印（settled）が立ったまま行き先の残りが〇・八〜一・二m＝着きの輪（一m）と にじり寄りの入口（〇・八m）が食い違い、誰も足を出さなかった）：
      //   着いた兵（settled）と残り一・二m 未満の兵も にじり寄りに入れる。?k1228st=0 で前
      const stOn = !/[?&]k1228st=0\b/.test(globalThis.location?.search || '');
      const k04Near = (u) => !u.moveTo || (stOn && u.settled) || Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) < (stOn ? 1.2 : 0.8);
      const k04Nudge = (u) => {
        if (u.target || !k04Near(u)) return;
        const n = A.nearestEnemy(u, 30, (o) => !o.surrender && !o.woundOut && !o.isStruct);
        if (!n) return;
        const h = Math.atan2(n.pos.x - u.pos.x, n.pos.z - u.pos.z) + ((((u.id | 0) + (F._k04SdN | 0)) % 2) ? 0.78 : -0.78), mp = u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 });
        let p = localPoint(A, u, mp, u.pos.x + Math.sin(h) * 1.5, u.pos.z + Math.cos(h) * 1.5);
        if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 0.4) p = localPoint(A, u, mp, u.pos.x - Math.sin(h) * 0.8, u.pos.z - Math.cos(h) * 0.8);
        if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) >= 0.4) { u.moveTo = p; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
      };
      const mvOn = fmOn && !/[?&]k1224mv=0\b/.test(globalThis.location?.search || '');
      // 12/24 11:05 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1048-2 の630秒★★「有馬豊氏の旗本[attack]8・頼母の組[attack]1 が棒立ち」。POSLOG_X：
      //   626〜636秒 攻めの下知の兵が二十六〜二十九m の逃げる蒲生の殿（川の向こう）を前に、寄せる先が川で塞がれ（localPoint が足元を返す）立つ）：
      //   本人の組でない味方の攻めの備で、三十二m 内に立つ敵が無く、兵の半ば以上が的無く四秒止まったら、その場で持ち場を受ける（hold）に戻す。
      //   立つ敵が三十二m 内へ来たら攻めへ戻す（数・強さ・刃は同じ）。?k1224rs=0 で前
      if (fmOn && !/[?&]k1224rs=0\b/.test(globalThis.location?.search || '')) for (const g of A.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.routed || !g.count) continue;
        if (g._k04Rest) {
          if (g.order !== 'hold') { g._k04Rest = false; continue; }
          const c = g.center();
          if (A.units.some((o) => o.team === 1 && o.alive && !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 32)) { g.order = 'attack'; g._k04Rest = false; g._k04RestT = 0; }
          continue;
        }
        if (g.order !== 'attack' || g.dest || g.marching) { g._k04RestT = 0; continue; }
        let idle = 0, n = 0;
        for (const u of g.units) { if (!u.alive || u.isPlayer || u.woundOut) continue; n++; if (!u.target && !u.atk && !u.fleeing && Math.hypot(u.vel.x, u.vel.z) < 0.1) idle++; }
        const c = g.center();
        if (!n || idle * 2 < n || A.units.some((o) => o.team === 1 && o.alive && !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 32)) { g._k04RestT = 0; continue; }
        if ((g._k04RestT = (g._k04RestT || 0) + 1) < 4) continue;
        g._k04RestT = 0; g._k04Rest = true; g.order = 'hold'; g.anchor.x = c.x; g.anchor.z = c.z;
        for (const u of g.units) if (u.alive && !u.target) u.moveTo = null;
      }
      // 12/24 18:45 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1838 の290秒★★「野一色頼母の組[retreat]6・中村一栄の旗本[retreat]3 が棒立ち」：
      //   ⑤の逃げ込みで、退きの下知のまま有馬の陣に着いた組が、追って来た明石の手を前に行き先無しで立つ（続きの段の構え _kazuMore・_noiMore より前）：
      //   本人の組でない味方の退きの組が行き先の八m 内に着き、二十五m 内に立つ敵が来たら、その場で構えて受ける（hold・数・強さは同じ）。?k1224rh=0 で前
      if (fmOn && !/[?&]k1224rh=0\b/.test(globalThis.location?.search || '')) for (const g of A.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.order !== 'retreat' || g.routed || !g.count || !g.dest) continue;
        const c = g.center();
        if (Math.hypot(g.dest.x - c.x, g.dest.z - c.z) > 8) {
          if (!mrOn) continue;
          let idle = 0, n = 0;
          for (const u of g.units) { if (!u.alive || u.isPlayer || u.woundOut) continue; n++; if (!u.target && !u.atk && !u.fleeing && Math.hypot(u.vel.x, u.vel.z) < 0.1) idle++; }
          if (!n || idle * 2 < n) { g._k04RtT = 0; continue; }
          if ((g._k04RtT = (g._k04RtT || 0) + 1) < 3) continue;
        }
        if (!A.units.some((o) => o.team === 1 && o.alive && !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 25)) continue;
        g._k04RtT = 0;
        g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null; g.path = null; g.anchor = { x: c.x, z: c.z }; g.seekRange = 16;
      }
      if (fmOn) for (const g of A.groups) {
        if (g.team !== 0 || g.order !== 'move' || g.routed || !g.count) continue;
        for (const u of g.units) {
          if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.woundOut || Math.hypot(u.vel.x, u.vel.z) >= 0.1) continue;
          const far = u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 1.5;
          // 12/24 14:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1054・1101-2・1448 の POSLOG_X：46〜52秒 行軍（move）の手勢の兵が
          //   三〜六m の蒲生備中の組を前に、的も足も無く立つ＝着いていない move の兵は今まで見ていなかった）：move の味方の兵で、八m 内に立つ敵が居れば
          //   行き先に着いていなくても槍を入れる（込み合いの上限の内だけ）・込み合いで渡らなければ相手の脇へ回る（数・強さは同じ）。?k1224mv=0 で前
          if (far && !mvOn) continue;
          const f = A.nearestEnemy(u, 30, (o) => !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && !A.wallBetween(u.pos, u.team, o.pos));
          // 12/24 18:30 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1827 の160秒★★「手勢[move]3・中村一栄の旗本[move]1 が棒立ち」。POSLOG：
          //   行き先に着いた move の兵（残り0m）が、三〜十一m の立つ明石全登の兵（込み合い可）を前に立つ＝着いた兵は逃げる敵しか見ていなかった）：
          //   着いた move の兵も、十m 内に立つ敵が居れば同じく槍を入れる・込み合いなら脇へ回る（数・強さは同じ）。?k1224ar=0 で前
          const arOn = !far && mvOn && !/[?&]k1224ar=0\b/.test(globalThis.location?.search || '');
          if (far || arOn && f && !f.fleeing && Math.hypot(f.pos.x - u.pos.x, f.pos.z - u.pos.z) <= 10) {
            if (!f || f.fleeing || Math.hypot(f.pos.x - u.pos.x, f.pos.z - u.pos.z) > (far ? 8 : 10)) continue;
            if (A.crowdOk(u, f)) { u.target = f; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
            // 12/25 10:30 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1015 の50秒★★「手勢[move]4 が棒立ち」。POSLOG_X 1022：60秒 頼母の組[move]の四人が
            //   四〜八m の蒲生備中の組（込み合いの上限）を前に、脇へ回る行き先（moveTo）が次のコマで消えて立つ。込み合い可の立つ敵は二十一〜二十四m に居た）：
            //   近い相手が込み合いなら、二十五m 内の込み合い可の立つ敵（見える者）へ槍を入れる。居なければ今までどおり脇へ回る（数・強さは同じ）。?k1225mc=0 で前
            if (!/[?&]k1225mc=0\b/.test(globalThis.location?.search || '')) {
              const c2 = A.nearestEnemy(u, 25, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && A.crowdOk(u, o) && !A.wallBetween(u.pos, u.team, o.pos) && weatherSees(A.world, u.pos, o.pos));
              if (c2) { u.target = c2; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
              // 12/25 16:05 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1546-2 の45秒★★「手勢[move]5 が棒立ち」。POSLOG_X 1553 三本：45〜54秒 手勢・頼母の組・
              //   中村一栄の旗本[move]の兵が、三〜十四m の蒲生備中の組（込み合いの上限）を前に、脇へ回る行き先が次のコマで消えて的無く立つ）：
              //   二十五m 内に込み合い可の敵も居なければ、army_think の寄せ（ほかに誰も居なければその敵と打ち合う）と同じく、近い相手と打ち合う。?k1225mx=0 で前
              if (!/[?&]k1225mx=0\b/.test(globalThis.location?.search || '') && !(u.crowdSkip === f && u.crowdSkipT > A.time)) { f._tgtN = (f._tgtN || 0) + 1; u.target = f; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
            }
            const dx = u.pos.x - f.pos.x, dz = u.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, a = ((u.id | 0) % 2 ? 1.22 : -1.22), ca = Math.cos(a), sa = Math.sin(a);
            u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), f.pos.x + (dx * ca - dz * sa) / d * 3.2, f.pos.z + (dx * sa + dz * ca) / d * 3.2); u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2);
            continue;
          }
          if (f && f.fleeing && A.crowdOk(u, f)) { u.target = f; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
          // 12/25 15:40 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1527 の155秒★★「中村一栄の旗本[move]3 が棒立ち」）：
          //   行き先に着いた move の兵は、十m 内の立つ敵か逃げる敵しか見ず、十〜三十m に立つ敵を前に的も足も無く立っていた：
          //   着いた兵は、三十m 内の込み合い可の立つ敵（見える者）へ槍を入れる（数・強さ・刃は同じ）。?k1225mf=0 で前
          if (arOn && f && !f.fleeing && !/[?&]k1225mf=0\b/.test(globalThis.location?.search || '')) {
            const c3 = A.crowdOk(u, f) ? f : A.nearestEnemy(u, 30, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && A.crowdOk(u, o) && !A.wallBetween(u.pos, u.team, o.pos));
            if (c3 && weatherSees(A.world, u.pos, c3.pos)) { u.target = c3; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
          }
          if (mrOn) k04Nudge(u);
        }
      }
      for (const g of A.groups) {
        // 12/27 08:35 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0830 の145秒★★「無名[follow]10 が棒立ち」・03:12 の 0302 525秒「無名[follow]5」も同じ）：
        //   本人に付き従う組（follow）は上の攻めの組の的渡しに入らず、③の旗の横・⑤の陣の前で十〜二十四m に立つ敵を前に的無く立っていた（0833 の550秒も）：
        //   付き従う味方の組の止まった兵は、二十四m 内の立つ敵（本人の二十八m 内・込み合い可・見える者）へ槍を入れる（本人の傍を離れない・数と強さは同じ）。?k1227sf=0 で前
        if (g.team === 0 && g.order === 'follow' && !g.routed && g.count && PU && !/[?&]k1227sf=0\b/.test(globalThis.location?.search || '')) {
          for (const u of g.units) {
            if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.woundOut || Math.hypot(u.vel.x, u.vel.z) >= 0.1) continue;
            const e = A.nearestEnemy(u, 24, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && A.crowdOk(u, o) && Math.hypot(PU.pos.x - o.pos.x, PU.pos.z - o.pos.z) < 28 && !A.wallBetween(u.pos, u.team, o.pos) && weatherSees(A.world, u.pos, o.pos));
            if (e) { u.target = e; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
            else if (mrOn && Math.hypot(PU.pos.x - u.pos.x, PU.pos.z - u.pos.z) < 20) k04Nudge(u);
          }
          continue;
        }
        if (g.team === 1 && g.focus && fmOn && g.order === 'attack' && !g.routed && g.count && !g.marching) {
          for (const u of g.units) {
            if (!u.alive || u.fleeing || u.target || u.atk || u.woundOut || Math.hypot(u.vel.x, u.vel.z) >= 0.1 || !PU || Math.hypot(PU.pos.x - u.pos.x, PU.pos.z - u.pos.z) < 12) continue;
            const e = A.nearestEnemy(u, 30, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && !o.isPlayer && A.crowdOk(u, o) && !A.wallBetween(u.pos, u.team, o.pos));
            if (e) { u.target = e; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
          }
          continue;
        }
        if (g.team === 1 ? !csOn || g.focus || g.order !== 'attack' || g.routed || !g.count || g.marching || g.isReserve || g._rsv : false) continue;
        if (g.team !== 1 && (g.team !== 0 || g.order !== 'attack' || g.isPlayerSquad && !sqOn || g.routed || !g.count || g.marching && !rgOn)) continue;
        for (const u of g.units) {
          if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.woundOut || Math.hypot(u.vel.x, u.vel.z) >= 0.1) continue;
          const e = A.nearestEnemy(u, 30, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && !(g.team === 1 && o.isPlayer) && A.crowdOk(u, o) && !A.wallBetween(u.pos, u.team, o.pos));
          // 12/24 11:20 UTC 同じ持ち主（歴史好き 1054 の POSLOG_X：的を渡せる（込み合い可）立つ敵が十五〜二十九m に居るのに、有馬・中村の兵が立つ＝
          //   堤・葦の陰で見通しが切れ、渡した的を次のコマで捨てていた）：見えない相手には的を渡さず、その方へ歩いて寄せる（見えたら的を取る）。?k1224vs=0 で前
          if (e && vsOn && !weatherSees(A.world, u.pos, e.pos)) { u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), e.pos.x, e.pos.z); u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
          if (e) { u.target = e; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
          // 12/23 22:50 UTC クラウド 杭瀬川の持ち主（歴史好き bot 2124 の★★：明石全登の囲みが込み合いの上限で的が渡らず、中村一栄の旗本[attack]・頼母の組が立つ）：
          //   込み合いで的の渡らない兵は、一番近い立つ敵の三・五m 手前（自分の側）の輪まで寄せ、空いた時に槍を入れられるように構えさせる。?k1223rg=0 で前
          if (rgOn) {
            // 12/25 17:05 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1558 の505秒★★「有馬豊氏の旗本[attack]4・野一色頼母の組[attack]1 が棒立ち」。POSLOG_X：
            //   攻めの組の兵が行き先に着き、三十一〜三十二m の左近の旗本・鉄砲組（込み合いの上限）を前に的無く立つ＝寄せる相手を三十m までしか見ていなかった）：
            //   攻めの下知の組の兵は、寄せる相手を四十m まで見る（三・五m 手前まで歩いて構える・数と強さは同じ）。?k1225rf=0 で前
            const rfR = /[?&]k1225rf=0\b/.test(globalThis.location?.search || '') ? 30 : 40;
            const f = A.nearestEnemy(u, rfR, (o) => !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && !(g.team === 1 && o.isPlayer) && !A.wallBetween(u.pos, u.team, o.pos));
            // 一番近いのが逃げる敵なら追い討ちに掛ける（逃げる敵の脇で立たない）
            if (f && f.fleeing && A.crowdOk(u, f)) { u.target = f; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); if (csOn) u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), f.pos.x, f.pos.z); continue; }
            // 12/24 01:10 UTC 同じ持ち主（歴史好き 0056-3 の735秒★★「有馬豊氏の旗本[attack]4」・POSLOG 730秒：味方の新手が二十五〜二十八m の逃げる蒲生の槍組の前で立つ＝込み合いで的が渡らない）：
            //   逃げる敵の背へ歩いて追う（的は渡らなくても足は止めない）。?k1224cs=0 で前
            if (f && f.fleeing && csOn) { u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), f.pos.x, f.pos.z); u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); continue; }
            if (f) {
              const dx = u.pos.x - f.pos.x, dz = u.pos.z - f.pos.z, d = Math.hypot(dx, dz);
              if (d > 5.5) { u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), f.pos.x + dx / d * 3.5, f.pos.z + dz / d * 3.5); u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
              else if (csOn && d > 0.5) {
                // 12/24 18:25 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1811 の495秒★★「有馬豊氏の旗本[attack]4・中村一栄の旗本[attack]4 が棒立ち」。POSLOG 1817：
                //   263〜290秒 中村勢の後ろの備が、込み合いの上限で的の渡らない明石の兵の四〜六m で、脇の回り込みの先に着いたまま立つ）：回り込みの先に着いて
                //   また止まったら、次は反対の脇へ回る（槍の入る隙を探して左右へにじる・数と強さは同じ）。?k1224sd=0 で前
                const sd = /[?&]k1224sd=0\b/.test(globalThis.location?.search || '') ? 0 : (F._k04SdN | 0) >> 1;
                const a = (((u.id | 0) + sd) % 2 ? 1.22 : -1.22), ca = Math.cos(a), sa = Math.sin(a), ox = (dx * ca - dz * sa) / d, oz = (dx * sa + dz * ca) / d;
                u.moveTo = localPoint(A, u, u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 }), f.pos.x + ox * 3.2, f.pos.z + oz * 3.2); u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2);
              }
            }
          }
          // 12/28 11:30 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 1107-2・1109・1109-3 の★★「有馬豊氏の旗本[attack]5〜7・中村一栄の旗本[attack]7 が棒立ち」。
          //   POSLOG_X 1109（一秒ごと）：止まった兵の一番近い敵は 逃げる者で寄せ先が川・堤で足元に返る（mv0）／込み合いの脇へ回り着いた（cs）／壁越し で、上の手がどれも足を出さず立つ）：
          //   攻めの下知の味方の兵で、上の手の後も的も足も無く、三十m 内に敵（逃げる者も）が居れば、その敵へ一m 半にじり寄る（左右へ四十五度ずつ振り・塞がれば半歩引く）。
          //   的・数・強さ・刃は変えない（足と向きだけ）。?k1228nj=0 で前
          if (g.team === 0 && !u.target && !/[?&]k1228nj=0\b/.test(globalThis.location?.search || '') && k04Near(u)) {
            const n = A.nearestEnemy(u, 30, (o) => !o.surrender && !o.woundOut && !o.isStruct);
            if (n) {
              const h = Math.atan2(n.pos.x - u.pos.x, n.pos.z - u.pos.z) + ((((u.id | 0) + (F._k04SdN | 0)) % 2) ? 0.78 : -0.78), mp = u.moralePoint || (u.moralePoint = { x: 0, z: 0, y: 0 });
              let p = localPoint(A, u, mp, u.pos.x + Math.sin(h) * 1.5, u.pos.z + Math.cos(h) * 1.5);
              if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 0.4) p = localPoint(A, u, mp, u.pos.x - Math.sin(h) * 0.8, u.pos.z - Math.cos(h) * 0.8);
              if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) >= 0.4) { u.moveTo = p; u.watch = null; u.aiT = Math.max(u.aiT || 0, 1.2); }
            }
          }
        }
      }
    }
    if ((F.mineT = (F.mineT || 0) - dt) <= 0) {
      F.mineT = 0.6;
      // 11/18 16:20 クラウド持ち主（描かずの数え）：頼母は斬り合う兵の後ろへ下がり、討たれる時に旗（防戦の場所）から十四〜十六m・本人から十六〜二十五m＝最期が見えない。
      //   防戦の場所を頼母の今の居所へ〇・六秒に一m半ずつ寄せ、本人が頼母の横で防ぐように（journey「頼母の最期は主人公から見える所で」）
      if (F.step === 3 && !F.ringClosed && F.noiU?.alive && F.defenseX != null) {
        const dx = F.noiU.pos.x - F.defenseX, dz = F.noiU.pos.z - F.defenseZ, d = Math.hypot(dx, dz);
        if (d > 4) { const k = Math.min(1, 1.5 / d); F.defenseX += dx * k; F.defenseZ += dz * k; }
        // 頼母が戦線から離れても、防戦の印が戦場の外まで追いかけない。
        const rx = F.defenseX - RING.x, rz = F.defenseZ - RING.z, rd = Math.hypot(rx, rz);
        if (rd > 24) { F.defenseX = RING.x + rx * 24 / rd; F.defenseZ = RING.z + rz * 24 / rd; }
      }
      // 有馬の持ち場は川岸。鉄砲の後列や応戦中の兵で中心がずれても、
      // 要が着けば移動を解き、その持ち場から岸を守る。
      const arima = F.arimaG;
      if (live(arima) && arima.order === 'move' && arima.dest &&
          dist(arima.anchor, arima.dest) < 0.5) {
        this.holdArima(arima);
      }
      // 12/12 23:15 UTC クラウド 杭瀬川の持ち主（歴史好き bot 2302 の 440秒「敵が近いのに棒立ち」★★：有馬豊氏の旗本が攻めの下知のまま、
      //   旗本の探りの十m の外（十〜三十m）の敵を前に五人立った）：攻めの下知の間だけ探りを三十m に（持ち場で受ける間は十m のまま）。?k1212as=0 で前
      if (live(arima) && !/[?&]k1212as=0\b/.test(globalThis.location?.search || '')) {
        if (arima.order === 'attack') { if (arima._seek0 == null) arima._seek0 = arima.seekRange; arima.seekRange = Math.max(arima._seek0, 30); }
        else if (arima._seek0 != null) { arima.seekRange = arima._seek0; arima._seek0 = null; }
      }
      // 12/27 02:55 UTC クラウド 杭瀬川の持ち主（描かずの隊列の数え formation_audit_run 600秒：隊列の崩れ 1270 の頭「有馬豊氏の旗本」120・「中村一栄の旗本」108＝
      //   attack・横陣・要の運び（gl）のまま、三十八m 内に敵が無いのに要だけが一・六m/秒で進み、兵は同じ一・六m/秒で十五m 後ろを歩き続けて追い付かなかった
      //   （425〜485秒）。山中城 k1223iy と同じ手）→有馬・中村の旗本・頼母の組は、近くに敵の無い攻めの下知の間は兵の真ん中で構え（hold）、
      //   要の運びを外す。三十八m 内に敵が戻れば攻めの下知へ戻す（〇・六秒に一度・?k1227gl=0 で前）
      if (!K1227GL_OFF) {   // 〇・六秒ごとの見回り（F.mineT）の中
        for (const gg of [arima, F.kazu, F.noi]) {
          if (!live(gg) || gg.routed) continue;
          if (gg.order === 'attack' && !gg._foeNear && !gg.dest && !gg.focus && !rt.army.foeNear(gg, 38)) {
            const c = gg.center(); gg.order = 'hold'; gg._glideTo = null; gg.anchor = { x: c.x, z: c.z }; gg._ax = c.x; gg._az = c.z; gg._k1227gl = true;
          } else if (gg._k1227gl && gg.order === 'hold' && rt.army.foeNear(gg, 38)) { gg.order = 'attack'; gg._k1227gl = false; }
          else if (gg._k1227gl && gg.order !== 'hold') gg._k1227gl = false;
        }
      }
      const g = F.mine;
      if (live(g)) {
        // 11/10 クラウド：退く段で追手に背を討たれ、十六人の手勢が西の岸へ着く前に全滅して負けた（act 326秒）。退きの間は手勢の傷を半ばに
        g.defMult = F.step >= 4 ? 2 : 1;
        const c = g.center();
        // 敵に組みつかれている間は歩き続けず斬り返す（主人公を追って歩くまま討たれ、手勢が全滅していた。三巡 11/9 豊臣A）
        // 退却の下知の後は追手との斬り合いで足を止めず、岸から有馬の陣へ退く。
        // 先頭の一人だけの五ｍ判定では、後列に敵が迫っても移動へ戻り、
        // 移動と攻撃の合図を待ち直す。組全体で接敵を見て、間合いが開くまで応戦する。
        // 11/28 クラウド持ち主（act bot 484秒：続きの段で手勢が retreat のまま（-8,2）で二十秒立つ）：続きの段（tokugawa_more の k652m）でも段④⑤の退きの下知が毎コマ掛かっていた。
        //   本人について歩かせると続きの段の場（元の盤の外）で move のまま隊速0で七回立った（0551）ので、続きの段に入ったら一度だけその場で構えて近くの敵を受ける
        const moreOn = F.k652m === 'on';
        if (moreOn) {
          if (!F._mineMore) { F._mineMore = true; g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null; g.path = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = 14; }
          // 12/05 11:55 クラウド 杭瀬川の持ち主（act bot 1139-3：続きの段で『中村一栄の旗本』が退きの下知のまま有馬の陣の脇に着いて立ち、
          //   追って来た敵を前に二十秒止まるが三回）：旗本も一度だけその場で構えて、寄る敵を受ける
          //   1151：頼母の討死の後の『野一色頼母の組』（九人）も同じく退きの下知のまま着いて立つが二回＝同じ手で構えさせる
          const kz = F.kazu;
          for (const [gg, key] of [[kz, '_kazuMore'], [F.noi, '_noiMore']]) {
            if (F[key] || !live(gg) || gg.order !== 'retreat') continue;
            const kc = gg.center();
            F[key] = true; gg.order = 'hold'; gg.dest = null; gg.onArrive = null; gg.focus = null; gg.path = null; gg.anchor = { x: kc.x, z: kc.z }; gg.seekRange = 16;
          }
          // 1144-2：旗本が討たれて中村一栄ひとり（討てない将）になると、構えたまま敵の前に立ち尽くした（341秒 n=1）。
          //   供が二人を切ったら、将は赤坂の陣の奥へ下がる（史実でも一栄は生きて退く）
          if (!F._kazuBack && live(kz) && kz.units.filter((u) => u.alive && !u.downed).length <= 2) {
            F._kazuBack = true; const back = T(100, -14);
            // 1201-3：retreat の下知は陣の脇で着いたまま立った（331〜396秒）ので move で歩かせ、着いたら構える
            kz.order = 'move'; kz.dest = back; kz.speed = 4; kz.focus = null; kz.path = null; kz.noEngage = true;
            kz.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...back }; gg.dest = null; gg.seekRange = 4; gg.noEngage = false; };
          }
          // 12/23 16:20 クラウド 杭瀬川の持ち主（act bot 1606：続きの段で『野一色頼母の組』が手傷の二人（woundOut・noTarget）だけになり、
          //   退きの下知のまま (54,29) で行き先無しに立ち、敵を前に二十秒止まるが三回 431〜501秒）：戦える兵が尽きたら一栄と同じく赤坂の陣の奥へ下がらせる（?k1223wo=0 で前）
          const nz = F.noi;
          if (!WO_OFF && !F._noiBack && nz && nz.units.some((u) => u.alive && !u.gone) &&
            nz.units.filter((u) => u.alive && !u.gone && !u.downed && !u.woundOut && !u.noTarget).length <= (NB_OFF ? 0 : 1)) {
            F._noiBack = true; const back = T(100, -10);
            nz.order = 'move'; nz.dest = back; nz.speed = 4; nz.focus = null; nz.path = null; nz.noEngage = true;
            nz.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...back }; gg.dest = null; gg.seekRange = 4; };
          }
        }
        const engaged = F.step < 4 && dist(c, P.pos) < (F.mineEngaged ? 30 : 24) &&
          g.units.some((u) => canReturn(u) && !u.downed &&
            rt.army.nearestEnemy(u, F.mineEngaged ? 18 : 14, (q) => !q.isStruct && !q.civ && !q.noTarget));
        F.mineEngaged = engaged;
        if (moreOn) { /* 続きの段は上で一度構えたまま */ }
        else if (F.step >= 4) {
          // 主人公を追わせると、殿が追手を払う間に手勢まで川へ戻ってしまう。
          // 下知の行き先を段ごとに固定し、合図の待ちも繰り返さない。
          const prevDest = g.order === 'retreat' ? g.dest : null;
          g.order = 'retreat'; g.dest = F.step === 4 ? RETURN_BANK : ARIMA;
          // 11/18 クラウド k365-cloud-09（260秒 874×402：「手勢を連れて西へ渡り退く」なのに手勢が岸へ先に走り、田の中に本人ひとり）：
          //   ④の間は本人の八m先（岸の側）を行き先にし、本人と一緒に退かせる。岸に着いた後は岸で受ける
          // 11/29 クラウド 杭瀬川の持ち主（描かずの試し kuisegawa-progress：走る本人が六割秒に三・六m進むたび行き先が三m より動き、
          //   退きの下知の合図の待ちが毎回かけ直されて手勢が二十回のうち一度も歩けなかった）：前の行き先から十m ずれるまでは同じ行き先へ走らせる
          if (F.step === 4) {
            const dx = RETURN_BANK.x - P.pos.x, dz = RETURN_BANK.z - P.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, 8 / d);
            const nx = P.pos.x + dx * k, nz = P.pos.z + dz * k;
            g.dest = prevDest && prevDest !== ARIMA && Math.hypot(prevDest.x - nx, prevDest.z - nz) < 10 ? prevDest : { x: nx, z: nz };
          }
          g.speed = 4.2; g.focus = null; g.onArrive = null;
        }
        else if (F.step === 2) { /* 渡河中の下知は先手と一緒に出す。別の追従下知で上書きしない。 */ }
        else if (engaged && !(F.mineMoveUntil > rt.t)) {
          // 行軍の行き先を残すと、戦いが切れた兵が古い持ち場へ戻る。
          g.order = 'attack'; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = K1223SR ? 32 : 24;
        }
        // 11/18 クラウド持ち主（act bot 129秒：手勢が move のまま隊速0で20秒立つ）：本人との間合いの七mの縁と
        //   組み合いの有無で attack と move が入れ替わるたびに合図の待ちと要の置き直しが起き、要が進まなかった。
        //   一度歩き出したら二秒半は歩き通し、着いたとみなすのは五m の内（縁で行き来しない）
        // 12/23 クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0205 の225秒・0208 の55秒「手勢[move]3〜6 が棒立ち」★★）：行き先は本人の横の T(PL.x-2,PL.z+2)＝WD 倍で四・五m 先。
        //   八人の組の中ほどはそこへ着いても本人から五m を少し越えることがあり、着いたと見ず move のまま立った → move の時の着いたは六・五m 内（attack へ戻す縁の七m より内）。?k1223sr=0 で前
        // 12/24 03:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0350 の220秒★★「手勢[move]4 が棒立ち」・③の伏兵の段）：行き先は本人から四・五m の横なので、
        //   組の中ほどが行き先に着いても本人まで六・五m を越える事があり、着いたと見ず move のまま立った（K1220MD の置き直しも同じ行き先で効かない）。
        //   今の行き先の三・五m 内に着いたら着いたとみなし、攻めの下知で三十二m 内の敵へ寄せる（attack でも同じ縁で見るので行き来しない）。?k1224nr=0 で前
        // 12/24 06:10 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0552-4・0558 の50秒★★「手勢[attack]8〜9 が棒立ち」。POSLOG_X 0605：本人が (-23,-41) で四秒立つ間、
        //   手勢は move のまま槍の十三人が皆行き先に着いて（残り0〜1m）立ち、二十八〜三十六m の蒲生備中の組を前に動かない。後ろで弓の三人が射ていて組の真ん中が
        //   行き先から三・五m 外へずれ、着いたと見なかった）：move の間、槍・刀の兵（的を持つ者を除く）の六割が行き先に着いて立てば着いたとみなす。?k1224ma=0 で前
        else if (dist(c, P.pos) > (g.order === 'move' ? (K1223SR ? 6.5 : 5) : 7) && !(K1224NR && (() => { const q = T(PL.x - 2, PL.z + 2); return Math.hypot(c.x - q.x, c.z - q.z) < 3.5; })()) && !(K1224MA && g.order === 'move' && mineArrived(g))) {
          if (g.order !== 'move') F.mineMoveUntil = rt.t + 2.5;
          // 岸の向きは回してある。地図の正方向へずらすと手勢だけ川へ戻ってしまう。
          // 六割秒ごとの再下知は、走る主人公が三m進むたびに合図の待ちを
          // 延ばしてしまう。十二mずれるまでは同じ行き先へ走らせる。
          // 12/12 21:55 UTC クラウド 杭瀬川の持ち主（act bot 2146 の POSLOG：③で本人 (115,48) なのに手勢の行き先が (74,31)＝四十m 西）：
          //   ここだけ K834 の広い戦場の倍 WD を掛け忘れ、手勢が本人を離れて西の空き地で立ち、本人ひとりが伏兵を受けて hp11 まで落ちた → T() で写す
          const { x: tx, z: tz } = T(PL.x - 2, PL.z + 2);
          // 12/20 01:30 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0117 の45秒・12/19 23:06 の45秒も「手勢[move]6〜8 が棒立ち」）：
          //   十二m ずれるまで古い行き先を残すので、本人が少し先へ出ると手勢は古い行き先に着いたまま move で立った（本人まで五m より遠い）。
          //   古い行き先に着いた（三m 内）なら今の行き先へ置き直す。?k1220md=0 で前
          if (g.order !== 'move' || !g.dest || Math.hypot(g.dest.x - tx, g.dest.z - tz) > 12 || K1220MD && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 3 && Math.hypot(g.dest.x - tx, g.dest.z - tz) > 3) g.dest = { x: tx, z: tz };
          g.order = 'move'; g.speed = 4.2;
        }
        else {
          g.order = 'attack'; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = K1223SR ? 32 : 24;
        }
      }
      for (const [g, b, dx, dz] of F.follow) {
        if (!live(g) || g.routed || g.order === 'flee' || !b || b.routedL || g.chaseStopped) continue;
        // 伏兵が先手へ届いた後は、備への追従で攻撃を移動に戻さない。
        // 押し合いで中心が六ｍずれるたびに下知し直すと、後列が動けず防戦も長引く。
        // 11/18 クラウド持ち主（act bot 156秒）：明石の旗本が本人のそばで備を追う move のまま6秒立っていた。本人の十二m内に来た組も打ち合いへ
        if (g.team === 1 && F.step === 3 && (dist(g.center(), this.defensePoint(rt)) < 24 || g.units.some((u) => canReturn(u) && !u.downed && dist(u.pos, P.pos) < 12))) {
          if (g.order !== 'attack') {
            const c = g.center();
            g.anchor.x = c.x; g.anchor.z = c.z;
          }
          g.order = 'attack'; g.dest = null; g.seekRange = 30; g._apCharge = true;
          continue;
        }
        // 12/28 14:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 1442-2 の110秒★★「退く島左近の兵[move]5 が棒立ち」：②で備（囮）へ退く途中の
        //   十五人が、本人に十m 内まで追い付かれても move の下知のまま行き先の輪で立っていた）：②の退く島左近の兵は、本人が十m 内へ追い付いたら向き直って応戦する
        //   （本人への傷は今の半分のまま・数と強さは同じ）。?k1228fg=0 で前
        if (g === F.fleeG && F.step === 2 && !/[?&]k1228fg=0\b/.test(globalThis.location?.search || '') && g.units.some((u) => canReturn(u) && !u.downed && dist(u.pos, P.pos) < 10)) {
          if (g.order !== 'attack') { const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; }
          g.order = 'attack'; g.dest = null; g.seekRange = 12;
          continue;
        }
        // 備の前後左右は布陣と同じ向きへ回す。地図の軸へ足すと頼母が先手の反対側へ付く。
        const p = lightPos(b), to = { x: p.x + ROT_C * dx - ROT_S * dz, z: p.z + ROT_S * dx + ROT_C * dz };
        if (dist(g.center(), to) > 6) { g.order = g === F.gamo && F._k04GamoBack ? 'retreat' : 'move'; g.dest = to; g.speed = g.team ? 2.6 : 3.4; }   // 12/25 k1225gb：②で将だけ残った蒲生備中は退きの下知（目の前の兵へ向き直らない）
        else {
          // 刈田で立ち上がった兵と反転した伏兵は、備に着いた後も応戦する。
          const fight = !g.team || F.step === 1 && F.stood || F.step >= 3;
          g.order = fight ? 'attack' : 'hold'; g.dest = null; g.anchor = to;
          g.seekRange = g.team ? (fight ? 30 : 10) : 14;
        }
      }
    }
    // 11/18 クラウド持ち主（act bot：受けた傷 侍0・足軽0・討ち取り54「簡単すぎる」）：伏兵を食い止める段で、
    //   本人から二十歩内に来た西軍の組を一つだけ本人へ向ける（伏見・木津川口の huntPlayer と同じ形）。数と強さは変えない
    // 11/18 クラウド持ち主 07:55（act bot 6回のうち4回 受けた傷0「簡単すぎる」）：刈田で立ち上がった島左近の兵（退くふりの前）も、
    //   本人の二十歩内の組を一つ本人へ向ける（史実：左近の兵は中村の先手へ打ってかかってから退いた）。数と強さは変えない
    { const g = F.arimaCamp; if (g && g.count && g.order !== 'hold' && F.arimaCampAt) { g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null; g.anchor.x = F.arimaCampAt.x; g.anchor.z = F.arimaCampAt.z; } }
    if (F.step === 3 || F.step === 1 && F.stood && !F.feigned) huntPlayer(rt, F, dt); else if (F._hunter) huntPlayer(rt, F, dt, true);
    kqRelief(rt, F, dt);
    kqOutBox(rt, F, dt);
    // 11/18 クラウド持ち主（act bot 127秒：共通の ally_goal が本人に付けて動かした「遠くの備」が move のまま隊速0で20秒立つ・二回に一回）：
    //   要が行き先に着いても一人が持ち場へ届かず「着いた」にならないと、隊は move のまま止まる。共通の手で動かした味方の備が
    //   八秒進まなければ、その場で構えて近くの敵へかかる（兵の数・強さは変えない）
    // 11/28 クラウド 杭瀬川の持ち主（K582・act bot --mobile 0339：続きの段の306秒、布陣の『福島正則の手の前』が move のまま川の中 (48,-5) で隊速0・
    //   二十秒立った★★）：共通の手で動かした備に限らず、筋書きで名指しして動かす組（先手・有馬・鉄砲衆・本人の組）の外の味方の備も同じく構えさせる
    // 12/19 23:15 UTC クラウド 杭瀬川の持ち主（K582・歴史好き bot --mobile の POSLOG_X：195〜277秒に「行軍の列」＝march_open.js の飾りの十八人（狙われず斬り合わない）が
    //   下の「八秒進まない備は構えて敵へかかる」や共通の手で attack にされ、明石全登の旗本の 8〜11m 前で十人そろって棒立ち★★）：
    //   着いた後の列は持ち場で槍を揃えて待つ形（hold・yari）へ戻し、本人の七十m の外になれば列ごと外す（有岡・道明寺と同じ手。携帯の兵の数も減る）。?k1219mg=0 で前
    { const mg = rt.flags.marchG;
      if (mg && !F._mgOff && K1219MG && rt.t > 30 && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone), me = P && P.pos;
        if (!us.length) F._mgOff = true;
        else if (me && !us.some((u) => dist(u.pos, me) < 70)) {
          // 12/25 11:10 UTC クラウド 杭瀬川の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」）：本人が七十m 離れた途端に列の十八人を
          //   画面の内でもまるごと消していた。カメラの百十m 内（lord_retinue.js K1344 と同じ「映る所」）の兵は残し、その外へ出た兵だけを一人ずつ外す。?k1225mg=0 で前
          const cp = rt.camera?.position;
          for (const u of us) {
            if (K1225MG && cp && Math.hypot(u.pos.x - cp.x, u.pos.z - cp.z) <= 110) continue;
            try { rt.army.despawn(u); } catch (e) { /* そのまま */ }
          }
          if (!K1225MG || !us.some((u) => u.alive && !u.gone)) F._mgOff = true;
        }
        else if (mg.order === 'attack' || mg.order === 'move') {   // 着く前に attack にされた列も（歴史好き 105秒 行軍の列[attack]18）
          const c = mg.center();
          mg.order = 'hold'; mg.formation = 'yari'; mg.yariRanks = 3; mg.dest = null; mg.path = null; mg.onArrive = null; mg.focus = null; mg.seekRange = 0; mg.aggro = 0;
          if (c) { mg.anchor.x = c.x; mg.anchor.z = c.z; }
          for (const u of us) { u.target = null; u.moveTo = null; }
        }
      } }
    // 12/20 02:15 UTC クラウド 杭瀬川の持ち主（K582・歴史好き bot --mobile の POSLOG_X _k1220idle_posx.js：107秒「中村一栄の手[attack]」二十一人が
    //   2〜13m 先を逃げる「退く島左近の兵」（崩れ・fleeing）を見て立ち、485〜510秒「行軍の列・野一色頼母の組[attack]」も逃げる殿の後ろの組の 15〜28m で棒立ち★★）：
    //   兵は逃げる背を的にしない（units.js liveFoe）ため、攻めの備が逃げる敵だけを前にすると向き合って止まっていた。杭瀬川は島左近の偽りの退きに中村の手が
    //   釣られて川を渡り追った戦（史実の形）なので、三十m の内に逃げる敵だけが居る攻めの備は、共通の追い討ち（g.pursuing・army_think.js）で背を追わせる。
    //   逃げる敵が三十m の外へ出るか、立つ敵が来れば元へ（自分で立てた印 _kgPu の時だけ下ろす。兵の数は変えない）。?k1220pu=0 で前
    if (K1220PU && (F._puT = (F._puT || 0) - dt) <= 0) {
      F._puT = 1;
      const foes = rt.army.units.filter((u) => u.alive && !u.gone && u.team === 1 && !u.isStruct && !u.noTarget && !u.surrender);
      for (const g of rt.army.groups) {
        if (g.team !== 0 || !g.count) continue;
        const on = g.order === 'attack' && !g.routed && g !== rt.flags.marchG && (() => {
          const c = g.center && g.center(); if (!c) return false;
          let fl = false;
          for (const e of foes) { if (dist(e.pos, c) >= 30) continue; if (!e.fleeing) return false; fl = true; }
          return fl;
        })();
        if (on && !g.pursuing) { g.pursuing = true; g._kgPu = true; }
        else if (!on && g._kgPu) { g.pursuing = false; g._kgPu = false; }
        // 12/20 04:10 UTC 同（歴史好き bot --mobile 0357・0400 三本の POSLOG_X：290〜309秒・495秒・586秒「味方の新手[attack]」の後ろの段が
        //   5〜24m 先の立つ敵（明石全登の手・島左近の旗本・旗を持つ組）を前に列のまま立ち★★）：横陣の二段目より後ろは目の前の敵にしか出ない（army_think.js）。
        //   待つ備から出た味方の新手（depth_reserve の release）は、立つ敵が二十五m 内に来たら一緒に突っ込む備（_apCharge）として後ろの段も駆け込ませる。
        //   敵が二十五m の外へ去れば元へ（自分で立てた印 _kgAp の時だけ下ろす。兵の数・刃は変えない）。?k1220ap=0 で前
        if (K1220AP && g.isReserve && !g.stay) {
          const c = g.order === 'attack' && !g.routed && g.center && g.center();
          // 12/25 12:05 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1150 の655秒★★「味方の新手[attack]6 が棒立ち」。POSLOG_X：⑥で寄せて来る福原の物見（攻め）を
          //   二十八〜三十一m に見て、味方の新手の八人のうち七人が的無く列のまま立った＝駆け込む印の輪二十五m の外）：輪を三十四m に広げる（数・刃は同じ）。?k1225ap=0 で前
          const apR = /[?&]k1225ap=0\b/.test(globalThis.location?.search || '') ? 25 : 34;
          const hot = !!c && foes.some((e) => !e.fleeing && dist(e.pos, c) < apR);
          if (hot && !g._apCharge) { g._apCharge = true; g._kgAp = true; }
          else if (!hot && g._kgAp) { g._apCharge = false; g._kgAp = false; }
        }
      }
    }
    const own = F._kgOwn || (F._kgOwn = new Set());
    for (const g of [F.noi, F.kazu, F.arimaG, F.guns, F.mine, F.arimaCamp]) if (g) own.add(g);
    for (const g of rt.army.groups) {
      // 11/29 10:10 UTC 同（act bot --mobile 1000 の2本：『池田輝政の手の前』が attack のまま行き先 (56,39) を持って隊速0で二十秒・五組が一点に重なる）：
      //   行き先を持った attack の備も十二秒進まなければ、行き先を捨ててその場から近くの敵を探す（数・強さは変えない）
      const atk = g.order === 'attack' && g.dest;
      if (g.team !== 0 || (g._agGo == null && (own.has(g) || g.isPlayerSquad || g.cutTo)) || (g.order !== 'move' && !atk) || g.routed || !g.count) { if (g._kgStill) g._kgStill = 0; continue; }
      g._kgStill = (g.anchorSpeed || 0) < 0.1 ? (g._kgStill || 0) + dt : 0;
      if (g._kgStill < (atk ? 12 : 8)) continue;
      if (atk) { g._kgStill = 0; const c = g.center(); g.dest = null; g.onArrive = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = Math.max(g.seekRange || 0, 45); continue; }
      g._kgStill = 0;
      const c = g.center();
      g.onArrive = null; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z;
      g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 30);
    }
    // 防戦の長さは実際の経過秒で数える。間引いた判定の回数で数えると、
    // 携帯でコマが遅れた時だけ百三十秒の防戦が長引いてしまう。
    // 旗の周りで槍を交わす範囲も防戦に含める。将一人の押し戻しや戦線離脱で止めない。
    // 11/19 04:10 クラウド持ち主（act bot 0404：旗から十八m外で斬り合い defended が立たず③264秒）：旗の周りは二十四m（閉じる時の上限と同じ）
    if (F.step === 3 && F.defended && dist(this.defensePoint(rt), P.pos) < 24) {
      // 一度だけ槍を入れて離れた敵を放置しても、防戦の刻は増えない。
      // 攻め・受けの直後の間合い直しは含め、古い一撃で長い待機を達成にしない。
      const start = F.defenseFightT ?? -Infinity;
      const fighting = Math.max(0, Math.min(rt.t, start + 12) - Math.max(rt.t - dt, start));
      F.nearT = (F.nearT || 0) + fighting;
    }
    // 追撃も経過秒で数える。判定の間引きで携帯だけ間隔を延ばさない。
    if (F.step >= 4) F.chaseT = (F.chaseT ?? 0) - dt;
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    const menRemain = F.returnGroups.some((g) => g.units.some(canReturn)) || (rt.squad || []).some(canReturn);
    if (F.step >= 2 && F.k652m !== 'on' && !menRemain) { this.lose(rt, '先手の兵が全員討死・戦線離脱した'); return; }
    const el = rt.t - F.stepT;
    if (F.step === 1) {
      // 刈田の足軽は、槍が迫ると稲を捨てて立ち上がる
      if (!F.stood && (F.baitPlayerHit || dist(lightPos(B.bait), P.pos) < 24 || live(F.kazu) && dist(F.kazu.center(), lightPos(B.bait)) < 18)) { F.stood = true; for (const u of F.gamo?.units || []) u._crouch = false; }
      // 味方が先に刈田へ迫った時も、本人の到着には実際の迎撃で応じる。
      // 小競り合いの長さと、本人が槍を入れる条件は残す。
      // 印の到着範囲とそろえる。手前で声を使い切り、印では無反応にしない。
      // 囮の備が先に崩れた時は、印と同じ刈田を到着地点にする。
      if (!F.baitArrived && (dist(this.baitPoint(rt), P.pos) < 6 ||
          F.gamo?.units.some((u) => u.alive && !u.gone && dist(u.pos, P.pos) < 6))) {
        F.baitArrived = true;
        F.follow = F.follow.filter(([g]) => g !== F.gamo);
        F.gamo.order = 'attack'; F.gamo.dest = null; F.gamo.seekRange = 20;
        rt.say('蒲生備中', '中村の先手か。槍を揃え、迎え撃て！', 2.6);
      }
      const hurt = B.bait && B.bait.aliveNominal() < F.baitN0 * 0.8;
      // 11/18 クラウド持ち主（act bot 826秒）：本人が刈田の外の敵を追って二十mより離れると、囮の塊は削れないので（fieldTick が浅い）
      //   退くふりが来ず、刈田の段のまま556秒待った。槍を入れた後は百秒、入れなくても百六十秒で囮は退く（島左近の兵は決めた時に退いた・史実）
      // 11/19 クラウド k365-cloud-09（30秒 874×402・描かずの数え：蒲生の組15人が中村・頼母・手勢の約五十人に二十五秒で斬り尽くされ、
      //   その後八十秒まで本人は討たれた兵の中に立つだけ）：本人が槍を入れた後、蒲生の組が三割を切ったら待たずに退くふりへ
      // 11/21 17:08 クラウド持ち主（iPad の見なし act bot 1700・1703：①が二回とも176秒・本人の討0＝本人が槍を入れる前に蒲生の組が味方に斬り尽くされ、160秒の待ちまで討たれた兵の中に立つ）
      //   → 本人が槍を入れていなくても、組が三割を切って四十五秒を過ぎたら退くふりへ
      // 12/05 クラウド持ち主（act bot --mobile の描かずの数え 0938：本人が五十七m 先の24秒に蒲生の侍の命が既に 31〜90、37秒で三人・命 10〜26 だけ＝
      //   中村・頼母の先手が本人より先に刈田へ着いて削り尽くし、①の本人の討が毎回0〜1）→ 本人が刈田へ着くまでは味方からの傷を三分に（一割では三本に一本が0）（着いたら今の三割五分）。数と本人への強さは変えない
      { const tk = F.baitArrived || F.baitPlayerHit ? 0.35 : 0.03; if (F._gamoTk !== tk) { F._gamoTk = tk; for (const u of F.gamo?.units || []) if (u.type !== 'busho') u.takeNonPlayer = tk; } }
      // 12/12 クラウド 杭瀬川の持ち主（act bot --mobile 0654：①が八十二秒で退くふりへ・本人の討0＝本人が刈田に着いた後も蒲生の組が味方に斬り尽くされ baitGone で退いた）
      //   → 本人が①で一人討つまで、蒲生の組の残り三人（将の外）は味方の刃で倒れない（数・本人への強さは同じ・?k1212kq2=0 で前）
      if (K1212KQ2 && !F.k1Kill && F.gamo) {
        const left = F.gamo.units.filter((u) => u.type !== 'busho' && u.alive && !u.gone && !u.dying);
        if (left.length <= 3) for (const u of left) u.takeNonPlayer = 0;
      } else if (F.k1Kill && !F._k1Back && F.gamo) { F._k1Back = true; for (const u of F.gamo.units) if (u.type !== 'busho') u.takeNonPlayer = F._gamoTk; }
      if (F._gamoN0 == null && F.gamo) F._gamoN0 = F.gamo.count;
      const gamoThin = F.gamo && F._gamoN0 && F.gamo.count <= Math.ceil(F._gamoN0 * 0.3);
      // 先手が囮を全滅させた場合、本人が刈田に着いても残兵を攻撃できない。
      // 到着と小競り合いを確認してから退かせ、空の田で待ち続けない。
      const baitGone = F.gamo && !F.gamo.units.some((u) => u.type !== 'busho' && u.alive && !u.gone && !u.dying);
      if (F.baitPlayerHit && el > 65 && (hurt || dist(lightPos(B.bait), P.pos) < 20) || F.baitPlayerHit && el > 100 || F.baitArrived && (el > 160 || gamoThin && el > 45 && (!K1212KQ2 || F.k1Kill || el > 100) || baitGone && el > 20) || (F.baitPlayerHit && gamoThin && el > 20)) this.feign(rt);
    } else if (F.step === 2) {
      // 12/25 21:45 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 2121・2125・2126 の三本とも②に「61秒 任務札が変わらず敵もいない」★★：
      //   POSLOG＝②に入ると蒲生備中の組は討てない将（蒲生備中・騎馬）一人だけが残り、組は川へ退く下知（move）なのに将は本人を的にしたまま刈田 (16,-30) に
      //   三十〜四十秒立ち、本人は討てない将の一m 半の横で打ち合いを続けて川へ進めなかった）：②の間、組に将の外の兵が残っていなければ、将は刀を収めて
      //   組と一緒に川向こうへ退く（退くふりの殿・史実も蒲生は島左近と大垣の方へ退いた。数・強さは同じ。③の始めで元へ戻す）。?k1225gb=0 で前
      if (F.gamo && !/[?&]k1225gb=0\b/.test(globalThis.location?.search || '')) {
        const others = F.gamo.units.some((u) => u.type !== 'busho' && u.alive && !u.gone && !u.dying && !u.woundOut);
        if (!others && !F.gamo.peaceful) { F.gamo.peaceful = true; F.gamo.noEngage = true; F._k04GamoBack = true; }
        if (F._k04GamoBack) for (const u of F.gamo.units) if (u.alive && u.target) { u.target = null; u.atk = null; }
      }
      // 11/27 クラウド k365-cloud-09（K582 の関所・act bot 9本に4本：②で本人が駆けて先手を置き去りにし、川へ退く島左近の兵十五人の只中 (55,15) へ一人で入り、四秒で囲まれて倒れた）：
      //   敵は弱めず、②の間は手勢と中村の先手を本人の前の左右（川へ向かう向きの四歩先・左右五歩）へ駆けさせ、退く兵には味方と並んで当たる
      // この判定は四分の一秒ごとに呼ばれるため、コマの dt を引くと更新が大幅に遅れる。
      if (rt.t >= (F._k04SideT || 0) && P.alive) {
        F._k04SideT = rt.t + 1;
        const dx = RING.x - P.pos.x, dz = RING.z - P.pos.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
        [F.mine, F.kazu].forEach((g, k) => {
          if (!g || !g.count || g.routed) return;
          // 本人が渡り切ったら、手前にいる先手は川向こうの持ち場へ進む。
          // 本人の脇を追い続けると岸で足を止め、合流条件を満たせないことがある。
          const s = k ? 5 : -5, target = PL.x < -6 ? T(-18, k ? 9 : -5) : null;
          const x = target ? target.x : P.pos.x + ux * 4 - uz * s, z = target ? target.z : P.pos.z + uz * 4 + ux * s;
          if (g._k04sp == null) g._k04sp = g.speed || 3;
          const c = g.center(), far = c && Math.hypot(c.x - x, c.z - z) > 8;
          g.speed = far ? Math.max(g._k04sp, 5.6) : g._k04sp;
          // 行き先を毎秒置き直すと移動の合図を待ち直し、川岸で足が止まる。
          if (far && (g.order !== 'move' || !g.dest || Math.hypot(g.dest.x - x, g.dest.z - z) > 10)) g.dest = { x, z };
          if (!far) g.dest = null;
          g.order = far ? 'move' : 'attack'; g.onArrive = null;
          if (!g.anchor) g.anchor = { x, z }; else { g.anchor.x = x; g.anchor.z = z; }
          g._k04Side = true;
        });
        // 12/24 19:25 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1911 の★「134秒『退く島左近の兵を追い、杭瀬川を東へ渡る』のまま45秒なにも起きない」：
        //   本人が刈田に一分残る間に、退く島左近の兵（B.bait に付く十五人）が百m 先の川向こうへ退き切り、本人は空の道を五十秒歩いた）：
        //   退く兵が本人の三十四m より先へ離れたら道の上で足を止めて振り返り（殿の立ち止まり）、本人が二十二m 内へ来たらまた川へ退く。数と強さは変えない。?k1224fw=0 で前
        if (!/[?&]k1224fw=0\b/.test(globalThis.location?.search || '') && B.bait && B.bait.light && !B.bait.routedL && PL.x > -6) {
          const bp = lightPos(B.bait), bd = dist(bp, P.pos);
          // 12/26 01:45 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 0131 の112秒★「任務札が変わらず敵もいない」：②で手当てに二十秒立った後、
          //   退く兵は三十四m 先で待つので、川までの百m を三十m 内に敵の一人も見えずに歩いた）：振り返って待つのを二十七m から・また退くのを十七m に詰める
          //   （退く兵がいつも目に入る間合い。数と強さは同じ）。?k1226bw=0 で前
          const BW = !/[?&]k1226bw=0\b/.test(globalThis.location?.search || '');
          if (bd > (BW ? 27 : 34) && !F._k04BaitWait) { F._k04BaitWait = true; this.go(B.bait, { x: bp.x, z: bp.z }, 0.5); }
          else if (bd < (BW ? 17 : 22) && F._k04BaitWait) { F._k04BaitWait = false; this.go(B.bait, T(-48, -4), 3, { back: true }); }
        } else if (F._k04BaitWait) { F._k04BaitWait = false; this.go(B.bait, T(-48, -4), 3, { back: true }); }
      }
      // 退く島の兵を追い、先手と一緒に川を東へ渡ってから伏兵が出る
      const across = (u) => canReturn(u) && !u.downed && LX(u.pos) < -6 && dist(u.pos, P.pos) < 18;
      // 頼母一人の遅れや最低待ち時間で、渡り終えた先手を足止めしない。
      // 主人公と生きた先手が実際に渡って合流した時に伏兵が出る。
      const joined = F.returnGroups.some((g) => g.units.some(across)) || (rt.squad || []).some(across);
      // 先手が先に渡って遠ざかった場合も、本人が渡り終えていれば合流を待ち続けない。
      const crossed = (u) => canReturn(u) && !u.downed && LX(u.pos) < -6;
      const ahead = el > 30 && (F.returnGroups.some((g) => g.units.some(crossed)) || (rt.squad || []).some(crossed));
      // 先手が倒れるか岸で動けなくなっても、本人が渡り終えた後は伏兵を出す。
      // 通常は先手の渡河を待ち、長く止まった場合だけ進める。
      // 12/05 12:00 クラウド 杭瀬川の持ち主（act bot 1156-3：96秒に印『退く島左近の兵』へ着いても、先手が十八m内へ渡り来るのを待って十三秒なにも起きない）：
      //   印の八m内に三秒いたら、先手を待たずに伏兵を出す
      const atRing = P.alive && dist(P.pos, RING) < 8;
      F._k04RingAt = atRing ? (F._k04RingAt ?? rt.t) : null;
      const waited = atRing && rt.t - F._k04RingAt > 3;
      if (PL.x < -6 && (joined || ahead || waited || el > 120)) this.toStep(rt, 3);
    } else if (F.step === 3) {
      // ②で本人の脇へ駆けさせた組を、③の始めに元の速さ・号令へ戻す（伏兵の後は holdVanguard・ambush が動かす）
      for (const g of [F.mine, F.kazu]) if (g && g._k04Side) {
        g._k04Side = false; g.speed = g._k04sp ?? g.speed;
        // 中村の先手がまだ渡河中なら、対岸への行き先を残す。
        if (g === F.kazu && LX(g.center()) >= -6) {
          g.order = 'move'; g.dest = T(-18, 9);
        } else if (g.order === 'move') { g.order = 'attack'; g.dest = null; }
      }
      if (!F.ringClosed) this.holdVanguard(rt);
      // 11/19 クラウド持ち主（描かずの数え：③の百二十秒で西軍の鉄砲の発砲は八発だけ・葦の縁に据えても構えたまま撃たない）：
      //   journey ③「葦の原から鉄砲を一斉に放ち」のとおり、葦の縁の鉄砲衆が十二秒おきに込め終えた者から六挺まで、六十歩内の中村勢へ本物の弾を放つ
      //   （共通の筋書きの一斉射。本人は狙わない＝本人への弾は今の通常の射撃のまま）
      if (live(F.guns) && rt.t >= (F.gunSalvoT ?? rt.t)) {
        F.gunSalvoT = rt.t + 12;
        rt.army.scriptSalvo(F.guns, rt.army.groups.filter((g) => g.team === 0 && !g.civ), 6, 60);
      }
      // 11/19 08:45 クラウド持ち主（描かずの数え：③で本人を的にした鉄砲兵の延べ724コマのうち、射程の外371・味方が射線に296で、
      //   本人へ撃った弾0＝act bot は三回とも「無傷で討った」）：射線の空いた射程内の込め終えた一人が二十四秒おきに本人を狙い撃つ
      //   （当たり外れと傷は通常の弾のまま・命が四割半を切ったら撃たない・味方が射線にいれば撃たない）
      if (live(F.guns) && P.alive && P.hp > P.maxHp * 0.45 && rt.t >= (F.gunAimT ?? (F.gunAimT = rt.t + 10))) {
        const A = rt.army;
        const u = F.guns.units.find((v) => v.alive && v.type === 'gun' && !v.fleeing && !v.reload && !v.atk && !v.mounted && v.cd <= 0 &&
          (v.gunAmmo ?? 20) > 0 && Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < Math.min(v.range || 60, 60) &&
          !A.allyInLine(v, P, Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z)) && !A.shotBlocked(v, P.pos));
        F.gunAimT = rt.t + (u ? 24 : 3);
        F.gunAimTry = (F.gunAimTry || 0) + 1;
        if (u) {
          F.gunAimN = (F.gunAimN || 0) + 1;
          u.heading = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
          const ammo = u.gunAmmo ?? 20;
          if (A.fireGun(u, P) || (u.gunAmmo ?? 20) < ammo) A.startReload(u);
        }
      }
      // 新手の前列へ近づいた時だけ待機を解く。命令だけ攻撃に替えると
      // stay が残り、本人への応戦を止めたままになる。奥の二線は持ち場を守る。
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && (g.stay || g.order === 'attack') && (g.isReserve || g._rsv || g._far)) {
        if (!g.units.some((u) => canReturn(u) && !u.downed && dist(u.pos, P.pos) < 15)) continue;
        g.stay = false; g.order = 'attack'; g.dest = null; g.path = null;
        // 応戦を始めた前列の組は後列も進める。奥の待機中の備は動かさない。
        g.seekRange = 30; g.aggro = 14; g._apCharge = true;
      }
      // 防戦を始める前の待機時間を、後の一撃で達成扱いにしない。
      // 待つだけでは防戦を果たさない。頼母の横で敵を打つか、打撃を受け止める。
      const hit = rt.player.lastHit;
      // 構えで防いだ時だけでなく、敵の打撃を身に受けた時も防戦に数える。
      // 転落や古い被弾を、旗の横で戦った証しにはしない。
      if (dist(this.defensePoint(rt), P.pos) < 24 && hit?.source?.team === 1 && (hit.blocked || P.hp < F.defenseHp) && hit.t >= F.stepT && rt.t - hit.t <= 0.5) {
        // 12/26 20:40 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 2014 二本：③の百十秒 任務札が一度も変わらず★★）：
        //   旗の横で初めて伏兵を受けた時に、札の下の一行を「下知まで旗を守り抜け」に変え、守る所へ入った事を分からせる（字は札の下の一行だけ・?k1226d3=0 で前）
        if (!F.defended && !K1226D3_OFF) rt.objProgress('main', '退けの下知まで、頼母の旗を守り抜け');
        F.defended = true; F.defenseFightT = hit.t;
      }
      F.defenseHp = P.hp;
      // 伏兵を討ち果たして近くに打ち合う敵が残らない時、打ち合いの秒だけを待つと終わらない（11/11 act：七十五秒で止まり千秒立って時切れ）。
      //   六十秒は打ち合い、防戦に入って三分半たてば包みが閉じる。
      //   味方が伏兵を討って本人に敵が来ない時も、旗の横に五分立てば（本人が一度も打たず打たれなくても）閉じる。
      // 11/18 クラウド持ち主（act bot 3回：③が177〜209秒で戦の六割・表は1:40〜3:00）：打ち合い百三十秒→百五秒
      // 11/19 03:50 クラウド持ち主（act bot 0337：③が160秒・④25秒・⑤9秒。表は③1:40〜3:00＋頼母の最期で百秒）：打ち合い百五→八十・上限百九十→百六十・旗の横に立つだけの上限三百→二百六十
      // 11/19 04:45 クラウド持ち主（act bot 0440：③が367秒・討ち取り10＝本人が旗の二十四mの外で斬り合い、どの閉じ方にも掛からず続いた）：
      //   旗から離れていても三百秒で包みを閉じる（史実：岡山の家康の「退け」の下知は防戦の出来に関わらず来た）
      // 旗の横で実際に防戦した後、敵が途切れて打ち合いの秒が増えなくても、二分で退けの下知を出す。
      // 旗の十〜二十四mで防戦した後に押し離された場合も、到着の台詞を聞いていないだけで下知が止まらないようにする。
      // 旗の横で防戦した後に敵を追って押し離されても、退却の下知は届く。
      // 敵が先に尽きた場合は旗の横へ来れば退けるが、旗へ行かずに時だけで任務を果たさない。
      if (F.defended && (F.nearT > 80 && el > 85 || el > 120) || el > 260 && dist(this.defensePoint(rt), P.pos) < 24) this.closeRing(rt);
      // 12/26 06:55 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 0652 二本の★★「60・108秒 任務札が変わらず敵もいない」）：
      //   POSLOG＝③で四十秒余り打ち合った後、旗の周りに残るのは深手で退いた兵（woundOut）と逃げる兵だけになり、本人は命100のまま
      //   二十〜三十秒立って el>120 の刻を待った→四十m 内に打ち合える敵が十二秒続けて居なければ、四十秒打ち合った後は包みを閉じる（?k1226rl=0 で前）
      else if (!K1226RL_OFF && F.defended && F.nearT > 40 && el > 70 && !F.ringClosed) {
        const live = rt.army.nearestEnemy(P, 40, (o) => !o.fleeing && !o.woundOut && !o.noTarget && !o.invuln && !o.isStruct && !o.dying);
        if (live) F._k04LullT0 = null; else if (F._k04LullT0 == null) F._k04LullT0 = rt.t;   // 四分の一秒ごとの判定なので dt でなく刻で数える
        if (F._k04LullT0 != null && rt.t - F._k04LullT0 > 12) this.closeRing(rt);
      }
    // 川幅は中心線から両側十二。水中の x=52 で渡り終えた扱いにしない。
    } else if (F.step === 4) {
      // 岸を離れた間は待ち時間に数えない。川へ戻って再び上がった時も、手勢を待つ。
      // 12/20 04:15 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0404-3 の 375秒「印『杭瀬川の赤坂の側の岸』に着いて任務札も台詞も変わらず」）：
      //   本人は印（並び x64）の八m 手前 (35,-20)＝並び x59.5 で着いたとして立ったが、岸の線は並び x60 で、手勢を待つ三・五秒が始まらず十秒黙った。
      //   印の十m 内で水の外に立てば岸に上がったと見る（?k1220bk=0 で前）
      if (PL.x <= 60 && !(K1220BK && dist(P.pos, FORD_MARK) < 10 && !(rt.world.waterDepthAt?.(P.pos.x, P.pos.z) > 0.05))) F.bankT = null;
      else if (this.returnedMen(rt, false) > 0 || el > 120 || rt.t - (F.bankT ??= rt.t) > 3.5) this.toStep(rt, 5);
    }
    else if (F.step === 5 && !F.k652m && dist(P.pos, ARIMA) < 14 && (this.returnedMen(rt) > 0 || rt.t - F.stepT > 60)) {
      this.win(rt);
      // 生還で止めた備へ、同じ更新の末尾から追撃を命じ直さない。
      return;
    }
    // 12/23 11:55 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1035：④の362秒、浅瀬の手前を塞ぐ「明石の後の手」に四人以上で同時に打たれ命87→0 を十五秒）：
    //   この手の兵が本人の八m 内にいる間だけ、同時に本人へ打ち込む数を共通の床の三人に（塞ぐ形・数・足・刃は同じ）。離れれば戦の四人へ戻す。?k1223ak=0 で前
    if (rt.world?.def && !/[?&]k1223ak=0\b/.test(globalThis.location?.search || '')) {
      const cg = F.cutG, pp = P.pos;
      let close = F.step === 4 && cg && live(cg) && cg.units.some((u) => u.alive && !u.downed && Math.abs(u.pos.x - pp.x) < 8 && Math.abs(u.pos.z - pp.z) < 8);
      // 12/26 21:55 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 2148 の③109秒「倒れて任務失敗」：旗へ着いて三秒、本人の所へ駆けさせた島左近の備と
      //   ①から残る刈田の殿の二つの組に同時に囲まれ、命99→0 を六秒。前の回の 2032 も③115秒に島左近の備に囲まれ倒れた）：③で八m 内に別々の敵の組が
      //   二つ以上いる間だけ、同時に本人へ打ち込む数を④と同じ三人に（数・足・刃・伏兵の寄せは同じ）。?k1226mb=0 で前
      // 12/27 03:15 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 0301 の★「265秒 倒れて戦が終わった」：④の渡りで島左近の旗本・名無しの石田の四人・
      //   石田の備 南一・島左近の備の四つの組に囲まれ、命62→0 を三十八秒（侍56・鉄砲38））：④でも八m 内に別々の敵の組が二つ以上いる間は同じく三人に（?k1227m4=0 で前）
      const mbOn = F.step === 3 || F.step === 4 && !K1227M4_OFF;
      if (mbOn && !K1226MB_OFF && (F._mbT = (F._mbT || 0) - dt) <= 0) {   // 四分の一秒ごとに数える（毎コマ探さない）
        F._mbT = 0.25; let g0 = null, two = false;
        rt.army.forNear(pp.x, pp.z, 8, (o) => { if (two || !o.alive || o.team !== 1 || o.fleeing || o.downed || o.isStruct || !o.group) return; if (!g0) g0 = o.group; else if (o.group !== g0) two = true; });
        F._mb3 = two;
      } else if (!mbOn) F._mb3 = false;
      if (F._mb3) close = true;
      if (close) rt.world.def.playerAtkMax = 3; else if (rt.world.def.playerAtkMax === 3) rt.world.def.playerAtkMax = 4;
    }
    // 退く段：西軍は川まで追うが渡らない（史実：有馬の隊が岸で受け、西軍は大垣へ引いた）。近い追手は人の走りより少し遅い
    // 生還後の追手は別の段の兵。渡河中の追撃停止を掛け直さない。
    if (F.step >= 4 && F.k652m !== 'on') {
      if ((F.chaseT ?? 0) <= 0) {
        F.chaseT = 2;
        const to = T(Math.min(PL.x, CHASE_X), PL.z);
        for (const b of [B.shima, B.akashi, B.bait]) if (b && !b.routedL && dist(lightPos(b), P.pos) > 30) this.go(b, to, 2.2, { charge: true });
      }
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && g.order !== 'flee' && g !== F.guns && !g.interiorHold) {
        // 実兵の攻撃先も川の手前で止める。備だけを止めても、実兵は対岸の味方を追い続けていた。
        const c = g.center(), l = L(c);
        if (g.chaseStopped || l.x >= CHASE_X) {
          g.chaseStopped = true;
          // act bot 1817：浅瀬を塞いだ明石の後の手が止まり線の上で本人の三m横に retreat のまま六秒立った。水の中で本人が六m内なら目の前だけ斬り返す
          if (g.cutTo && PL.x < CHASE_X + 10 && g.units.some((u) => canReturn(u) && !u.downed && dist(u.pos, P.pos) < 6)) {
            g.order = 'attack'; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = 6; g.aggro = 6; g.onArrive = null;
            continue;
          }
          g.seekRange = 0; g.aggro = 0;
          // 12/24 23:58 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 2353 の715秒★★「宇喜多の備 二[retreat]9 が棒立ち」：
          //   締め（end）の間、追うのを止めた備が退きの下知のまま止まり線の行き先に着いて、川向こうの東軍を前に立ち続けた）：
          //   締めの間に行き先の五m 内へ着いた備は、その場で槍を揃えて構える（hold・刀は収める peaceful＝西軍の勝鬨の列。数・強さは同じ）。?k1224eh=0 で前
          if (g._k04EndHold) {
            // 12/25 08:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0842 の710秒★★「有馬豊氏の旗本[attack]8・野一色頼母の組[attack]4・中村一栄の旗本[attack]3 が棒立ち」）：
            //   締めの間、止まり線で構えて刀を収めた西軍の備を前に、東軍の攻めの組が的も無く立ち続けた（相手は peaceful で斬り合いにならない）→
            //   四十m 内の東軍の攻めの組（本人の組でない）はその場で槍を揃えて構える（hold・史実も有馬の隊が岸で受けて東軍は退いた。数・強さは同じ）。?k1225ae=0 で前
            if (F.ending && !/[?&]k1225ae=0\b/.test(globalThis.location?.search || '')) for (const h of rt.army.groups) {
              if (h.team !== 0 || h.isPlayerSquad || h.order !== 'attack' || h.routed || !h.count) continue;
              const hc = h.center(); if (dist(hc, c) > 40) continue;
              if (h.units.some((u) => u.alive && u.target && u.target.alive && !u.target.peaceful && !(u.target.group && u.target.group.peaceful))) continue;
              h.order = 'hold'; h.dest = null; h.onArrive = null; h.focus = null; h.path = null; h.anchor = { x: hc.x, z: hc.z }; h.seekRange = 8;
            }
            continue;
          }
          if (F.ending && g.order === 'retreat' && g.dest && dist(c, g.dest) < 5 && !/[?&]k1224eh=0\b/.test(globalThis.location?.search || '')) {
            g._k04EndHold = true; g.order = 'hold'; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z; g.peaceful = true; g.fire = false;
            for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.moveTo = null; }
            continue;
          }
          // 待機・移動では共通の近接判断が十m先まで再び追わせる。
          // 退く下知なら目の前の敵だけ払い、川の手前の隊列へ戻る。
          g.order = 'retreat'; g.dest = T(CHASE_X, l.z); g.onArrive = null; g.focus = null;
          continue;
        }
        // 左近・明石の旗本は備に従うが、川岸での停止は他の追手と同じ。
        // 退き口を塞ぎに走った旗本は、着いたら（または本人が十五m内に来たら）その場で斬り合う
        // 18:15 足跡：十五mで斬りかかると浅瀬の手前へ着く前に本人の背へ回るだけ。七mまでは先回りを続ける
        if (g.cutTo && g.order === 'move') {
          if (dist(c, g.cutTo) < 4 || dist(c, P.pos) < 7) { g.order = 'attack'; g.dest = null; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = 24; g.aggro = 14; g._apCharge = true; g.speed = 4.4; }
          continue;
        }
        if (g.kind === 'main') continue;
        if (g.chaseSoft) continue;
        // 退却だけを理由に打撃を弱めず、追手は人の走りに近い速さで背へ迫る。
        g.chaseSoft = true; g.speed = 3;
        if (g.order === 'hold') { g.order = 'attack'; g.seekRange = 40; g.aggro = 12; }
      }
      // 鉄砲は岸へ進んだ F.guns の通常射撃に任せる。撃っていない場所で銃声を鳴らさない。
      // 11/19 クラウド持ち主（描かずの数え：④で岸へ出た鉄砲衆の発砲0＝水しぶきも出ず、journey ④「鉄砲が撃ちかかる」が無い）：
      //   岸へ出る足を止めず、八秒おきに込め終えた者から五挺まで、八十歩内の退く中村勢へ本物の弾を放つ（本人は狙わない。本人への弾は通常の射撃のまま）
      if (F.step === 4 && live(F.guns) && rt.t >= (F.gunSalvo4T ?? rt.t)) {
        F.gunSalvo4T = rt.t + 8;
        rt.army.scriptSalvo(F.guns, rt.army.groups.filter((g) => g.team === 0 && !g.civ), 5, 80);
      }
      // 11/18 19:50 クラウド持ち主（journey ④「弾が水しぶきを上げる」が無かった）：本人が川の中にいる間、
      //   岸の鉄砲衆が実際に放った一発の六割を、弾の着く刻に本人の一間半〜五間の水面へ落とす（撃っていない弾のしぶきは出さない）
      // 12/26 19:30 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 1919・1923 の★★「60・88秒 任務札が変わらず敵もいない（④）」）：
      //   POSLOG＝④は旗の横で追手と打ち合いながら百十m を退き、川へ入る頃には追手が切れ、札は六十秒動かなかった。
      //   川へ踏み込んだら札の下の一行を「弾の中を渡り切れ」に変え、今は渡る所だと分からせる（字は札の下の一行だけ・?k1226wp=0 で前）
      // 12/26 20:50 UTC クラウド 杭瀬川の持ち主（せっかち bot 2025 二本：④の六十一・七十七秒 川へ入る前に札が一度も変わらず★★）：
      //   旗から四十五m 退いたら札の下の一行を「追手を振り切り浅瀬へ駆けよ」に（川へ入れば上の渡る一行へ替わる・?k1226d3=0 で前）
      if (F.step === 4 && !F.k04WadeSaid && !F.k04RunSaid && !K1226D3_OFF && dist(P.pos, this.defensePoint(rt)) > 45) {
        F.k04RunSaid = true; rt.objProgress('main', '追手を振り切り、浅瀬へ駆けよ');
      }
      if (F.step === 4 && !F.k04WadeSaid && !/[?&]k1226wp=0\b/.test(globalThis.location?.search || '') && rt.world.waterDepthAt(P.pos.x, P.pos.z) > 0.05) {
        F.k04WadeSaid = true; rt.objProgress('main', '鉄砲の弾の中を、赤坂の岸まで渡り切れ');
      }
      const ws = F.step === 4 && live(F.guns) && rt.world.waterDepthAt(P.pos.x, P.pos.z) > 0.05;
      const at = rt.army.time;
      if (ws) for (const u of F.guns.units) if (u.alive && u.gunShotAt > (F.splashScan ?? at) && Math.random() < 0.6) {
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        if (d > 100) continue;
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 3.5, x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
        rt.after(d / 160, () => { rt.world.spray(x, z, 10); });
      }
      F.splashScan = at;
    }
  },

  holdArima(g) {
    // 移動中の斜めの向きを残すと後列が陣の幕へ寄る。川へ正対して岸を受ける。
    g.order = 'hold'; g.dest = null; g.onArrive = null; g.guardOn = true;
    g.facing = Y(-Math.PI / 2);
  },

  defensePoint(rt) {
    const F = rt.flags;
    const p = F._defensePoint || (F._defensePoint = { x: 0, z: 0 });
    p.x = F.defenseX ?? RING.x; p.z = F.defenseZ ?? RING.z;
    return p;
  },

  // 生き残っていても川の向こうに残った兵は、生還した人数に含めない。
  returnedMen(rt, atCamp = true) {
    let n = 0;
    const groups = rt.flags.returnGroups, squad = rt.squad || [];
    // 陣の二十m内には川の縁も入る。主人公と同じく赤坂の岸へ渡り切った兵だけを数える。
    // 渡河の達成では岸への到着、最後の達成では有馬の陣への合流を確かめる。
    for (const g of groups) for (const u of g.units) if (canReturn(u) && !u.downed && LX(u.pos) > 60 && (!atCamp || dist(u.pos, ARIMA) < 20)) n++;
    for (const u of squad) if (!groups.some((g) => g.units.includes(u)) && canReturn(u) && !u.downed && LX(u.pos) > 60 && (!atCamp || dist(u.pos, ARIMA) < 20)) n++;
    return n;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; F.victoryShown = true;
    rt.tracker.main = true;
    // 新手を退ける前に敗戦の演出を始めると、追撃停止が新手まで退かせてしまう。
    rt.finish({ scriptedEnd: true }, SHIME ? 31 : 30);   // 旗の時は、終わりの一言（二十六秒から四秒半）を読み切るまで一秒延ばす
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) {
      rt.setPhase?.('siege');
      return;
    }
    rt.setPhase?.('end');
    rt.objDone('main');
    rt.player.u.invuln = true;
    const n = this.returnedMen(rt);
    rt.award((t) => { t.main = true; t.special = { label: '杭瀬川から兵を連れて退いた', pts: 30 }; }, '杭瀬川から生きて退いた');
    rt.banner('東軍、退く', `西軍は勝鬨を上げた　連れた兵 ${n}人`);
    const A = this.talk.after;
    rt.after(1.2, () => rt.say(A[0][0], A[0][1], 3.2));
    rt.after(4.6, () => rt.say(A[1][0], A[1][1], 3.6));
    rt.after(8.6, () => rt.say('使番', '内府様の仰せ。小競り合いに兵を損ずるな、陣を固めよ', 3.4));
    // 締め：岡山から家康が見ていた（昼の飯粒が膝に落ちても気づかぬほど・docs/battle_learn/k04_kuisegawa.md:21・journey 4:40）
    rt.after(22.2, () => rt.say('本多忠勝', '内府様は岡山で、膝に飯粒が落ちても気づかず見ておられた', 3.4));
    // K306 の続き（11/18 クラウド k365-cloud-42）：その夜七つ過ぎ、西軍は雨の中を大垣から関ヶ原へ動いた。東軍は物見でそれを知り、明くる朝の決戦へ（『慶長年中卜斎記』ほか）
    rt.after(26, () => rt.say('物見', '大垣の城から松明の列が西へ。この雨の中を、関ヶ原の方へ動いております', 3.6));
    F.k04s?.ending?.();   // 左近が追うのを止め、西軍の勝鬨 →「杭瀬川　東軍敗北」→ その夜の陣固め（k04_kuisegawa/haisen.js）
  },

  // 12/26 19:00 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 1857 の★★「538秒 25秒、台詞が続いて飛ばすが出ない（段 end）」）：
  //   退き切った後の締め（勝鬨・使番・忠勝・物見の三十秒）は飛ばせなかった。志賀・樫井と同じく、退き切って終わった後は締めを飛ばして戦後の札へ進める。?k1226sk=0 で前
  canSkip(rt) {
    if (/[?&]k1226sk=0\b/.test(globalThis.location?.search || '')) return '';
    return rt.over && rt.flags.ending && rt.tracker.main === true && rt.phase === 'end' && rt.endT > 1.5 ? '締めを飛ばす' : '';
  },
  skip(rt) { if (rt.def.canSkip?.(rt) && rt.endT > 0.3) rt.endT = 0.3; },

  k780Resume(rt) {
    rt.flags.ending = false;
    this.win(rt);
    return true;
  },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.finish({ failureReason: why }, 6);
  },

  onPlayerHit(rt, target) {
    if (target.team !== 1 || target.isStruct || target.civ) return;
    if (rt.flags.step === 1 && (rt.flags.gamo?.units.includes(target) || dist(target.pos, BAIT) < 24)) rt.flags.baitPlayerHit = true;
    // 旗に合流した後、押し出された先で伏兵と戦っても防戦に数える。
    // 合流前の遠い敵との戦いだけで退却を始めることはない。
    if (rt.flags.step === 3 && (rt.flags.arrSaid?.[3] || dist(this.defensePoint(rt), rt.player.u.pos) < 24)) {
      rt.flags.defended = true; rt.flags.defenseFightT = rt.t;
    }
  },

  onKill(rt, v, k) {
    if (rt.flags.step === 1 && k?.isPlayer && v?.team === 1) rt.flags.k1Kill = (rt.flags.k1Kill || 0) + 1;
    // 六千対千三百は中村・有馬と島・明石の兵数。数に含めない岡山の旗本や民の死を引かない。
    // 近づいて実兵になった岡山の備も、元の軽い備から所属を確かめる。
    const hata = rt.flags.hata?.light, source = v?.wkFrom?.A;
    const okayama = rt.flags.ieyasu?.units.includes(v) || hata && source && (source === hata || source === hata.army);
    if (v && !v.isStruct && !v.civ && !okayama) {
      if (v.team === 0) rt.flags.deadA = (rt.flags.deadA || 0) + 1;
      else if (v.team === 1) rt.flags.deadB = (rt.flags.deadB || 0) + 1;
    }
    KIT.carrion?.(rt, v);
  },

  // 防戦中に戦場の端まで退いたら旗へ戻る。続きの段では通常の防御と手当てを使う。
  botEvacuating(b) {
    const F = b.flags;
    return F.k652m !== 'on' && (F.step === 4 || F.step === 5 || F.step === 3 && dist(b.player.u.pos, this.defensePoint(b)) > 50);
  },
  botGuardFlee(b) { return this.botEvacuating(b); },
  // 12/26 17:30 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 1658・1702 の★★「61〜77秒 任務札が変わらず敵もいない」＝③でなく②と④）：
  //   POSLOG＝②の始めに①で討った首を拾いに刈田で四十秒、④の始めに③の首を拾いに旗の横で六十六秒立ち（足0・敵は二十m 先）、その後に走って川へ着く前に六十秒を越えた。
  //   逃げる敵を追う②と、伏兵から川へ退く④⑤では首を拾わない（人も追い・退きの最中に首は取らない。首は①③と続きの段で取る）。?k1226nh=0 で前
  botNoHeadWalk(b) { const F = b.flags; return !/[?&]k1226nh=0\b/.test(globalThis.location?.search || '') && F.k652m !== 'on' && (F.step === 2 || F.step === 4 || F.step === 5); },
  botNoHeadHold(b) { return this.botNoHeadWalk(b); },

  // bot：近い敵を突き、段の行き先へ。退く段は敵を振り切って走る
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    // 締めの新手の間は退き先へ戻らず、その寄せに向かう。
    const wave = b._k780j && !b._k780j.done && b._k780j.wave;
    if (wave) {
      let target = null, nearest = Infinity;
      for (const v of wave.g.units) {
        if (!v.alive || v.gone || v.fleeing || v.noTarget) continue;
        const d = dist(u.pos, v.pos);
        if (d < nearest) { nearest = d; target = v; }
      }
      if (target) {
        p.yaw = Math.atan2(target.pos.x - u.pos.x, target.pos.z - u.pos.z);
        if (nearest > 2.2) goTo(p, inp, target.pos.x, target.pos.z, 2.2); else inp.k.delete('KeyW');
        patientStrike(p, inp, target, nearest, true);
      }
      return;
    }
    if (F.holdPlayer || !F.step) return;
    const defense = F.step === 3 ? this.defensePoint(b) : null;
    // 防戦の旗から離れた敵を追い、近くにいた時間が増えなくなるのを防ぐ。
    // 刈田の兵を味方が先に討っても、蒲生の組へ一撃を入れて追撃を始められる。
    // 討たれない将を避ける共通の判断で、最初の目標だけが止まらないようにする。
    const ok = (o) => !o.fleeing && (!o.invuln || F.step === 1 && !F.baitPlayerHit && F.gamo?.units.includes(o)) && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3 &&
      (!defense || dist(o.pos, defense) < 14);
    // 11/10 クラウド：退く段で道を塞ぐ追手を払わず二十秒あまり立ち止まり、その間に手勢が討たれ尽くした。手の届く敵だけは払って進む
    const r = F.step >= 4 ? 2.5 : F.step === 3 ? 4 : F.step === 1 ? 7 : F.step === 2 && live(F.rearG) && b.t - F.rearT < 25 ? 8 : 0;   // ②は殿が残る二十五秒だけ斬る
    const e = r ? b.army.nearestEnemy(u, r, ok) : null;
    // 退き口では近い敵が入れ替わるたびに斬り合いを始めると、一歩も退けない。
    // 道を払うのは一秒半まで。その後は十五秒、退路へ進む（直前の打撃への受けは共通の頭が行う）。
    // 追手が入れ替わる密集地では四秒ごとに足を止めると、川へ進めず囲まれ続ける。
    let clear = true;
    if (F.step >= 4 && e) {
      if ((F.retreatRunUntil || 0) > b.t) clear = false;
      else if (F.retreatClearUntil === undefined) F.retreatClearUntil = b.t + 1.5;
      else if (b.t >= F.retreatClearUntil) {
        F.retreatClearUntil = undefined; F.retreatRunUntil = b.t + 15; clear = false;
      }
    }
    if (e && clear) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    let q;
    // 囮の備が刈田から離れたら、到着判定と同じ刈田へ向かう。
    // 備だけを追い続けると、到着も退くふりも起きない。
    if (F.step === 1) q = this.baitPoint(b);
    else if (F.step === 2) q = RING;
    else if (F.step === 3) q = defense;
    else if (F.step === 4) q = T(64, 4);
    else q = ARIMA;
    // 12/12 クラウド 杭瀬川：③④で退く島左近・明石全登（討たれない馬上の将）へ正面から歩み寄ると、押されたまま東へ三百m 運ばれ、
    //   ③が十八分の打ち切りまで終わらなかった（act bot 携帯 六本に一本・的から 100〜375m）。人と同じく脇へ避けて行き過ごす。?k1212ks=0 で前
    if (!KQ_SIDE_OFF && F.step >= 3) { const s = kqSideStep(b, F, u, q); if (s) { goTo(p, inp, s.x, s.z, 1); return; } }
    goTo(p, inp, q.x, q.z, 2);
  },

  // 頭上の▼と右上の一行を段の場所と行いにそろえる（「印へ進め」では何の印か分からない。AR1・AQ1）
  baitPoint(rt) {
    const b = rt.flags.blk?.bait;
    if (!b || b.routedL) return BAIT;
    const p = lightPos(b);
    return dist(p, BAIT) < 24 ? p : BAIT;
  },

  goalTargetOverride(rt) {
    const F = rt.flags, s = F.step || 1;
    if (F.ending || F.k652m === 'on') return null;
    // 始めの会話中も、すでに置いた刈田の行き先を隠さない。
    const q = s === 1 ? this.baitPoint(rt) : s === 2 ? RING : s === 3 ? this.defensePoint(rt) : s === 4 ? T(64, 4) : ARIMA;
    const G = F._kTg || (F._kTg = { unit: null, boss: false });
    G.x = q.x; G.z = q.z;
    G.arrived = dist(rt.player.u.pos, q) < 6;   // 到着後も同じ場所を輪で示し、頭上へ▼を重ねない。
    G.action = ['', '刈田の兵を追え', '川を東へ渡れ', '頼母の横で防げ', '川を西へ渡れ', '有馬の陣へ急げ'][s];
    G.label = ['', '刈田の島左近の兵', '退く島左近の兵', '野一色頼母', '赤坂の側の岸', '有馬豊氏の陣'][s];
    return G;
  },
};

k04_kuisegawa.history = '慶長五年（1600）九月十四日、美濃の赤坂に着いた徳川家康の東軍の前に、大垣城の石田三成の西軍が出た。島左近と蒲生備中のおよそ五百が杭瀬川を渡り、東軍の目の前で刈田をして挑発し、追われると退くふりをした。中村一栄の隊が川を渡って追うと、葦の中に伏せていた宇喜多秀家の家臣・明石全登の隊と、引き返した左近の兵が打ち掛かり、中村の家老・野一色頼母は深田にはまって討たれた。有馬豊氏の隊が受けて東軍は退いた。兵は西軍 千三百・東軍 六千ともいう（数には諸説がある）。この小さな勝ちで西軍の士気は上がったが、翌十五日、決戦は関ヶ原で行われる。\n戦場の細かな位置は、川筋が変わったため定かでない。';
k04_kuisegawa.bushou = [{ name: '島左近', g: /島左近/ }, { name: '明石全登', g: /明石全登/ }];

// 右上の五段も同じ言葉にし、頼母の旗・杭瀬川・手勢の同行を省かない。
// 討ち取り数は達成条件ではない。数だけで先に✔を付けず、槍を入れる・
// 味方との渡河・防戦・兵を連れた帰還という実際の段の進行にそろえる。
STAGES.k04_kuisegawa = STEP_TEXT.map((text, i) => [text, i ? (rt) => (rt.flags.step || 0) >= i + 1 : null, undefined, false]);
KILLS.k04_kuisegawa = false;

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(k04_kuisegawa);

// 12/19 09:15 UTC クラウド 杭瀬川の持ち主（act bot --mobile 0904 の 658〜681秒：逆寄せ「取って返す敵の新手を退けよ」の残りの兵が
//   東の宇喜多の二の備の列の中へ下がり、行き先の印（jikanPin）と bot がそれを追って本人が二の備の三十余りに囲まれ命100→19・
//   12/19 08:10 の「東の端で宇喜多の三の備に囲まれて倒れる」と同じ形）：新手の兵が、本人から四十五m より遠く、
//   宇喜多の備（二の備・三の備など）の二十五m 内まで下がったら、味方の列へ逃げ込んだとして退かせる（印が敵の本陣の中を指さない）。一秒ごと。?k1219kw=0 で前
const KQ_WAVE_OFF = typeof location !== 'undefined' && /[?&]k1219kw=0\b/.test(location.search);
if (!KQ_WAVE_OFF) k04_kuisegawa.k780WaveTick = (rt, W, dt) => {
  if ((W._kqT = (W._kqT || 0) - dt) > 0) return;
  W._kqT = 1;
  const P = rt.player?.u?.pos; if (!P || !W.g?.units) return;
  // 12/25 12:50 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1157 の780秒★★「取って返す新手[attack]11 が棒立ち」：本人へ斬りかかる枠が埋まり、
  //   残りの新手が十九〜二十六m で的無く・行き先無く立つ。逆寄せの間は戦の update が止まり、立つ兵へ的を渡す見張りも回らない）：
  //   立つ新手は、本人でない込み合い可の敵が三十m 内に居ればそれを的に、居なければ本人の七〜九m の輪へ寄せ、着いたら輪の上を左右へにじって槍の入る隙を探す
  //   （数・刃・足は同じ）。?k1225wr=0 で前
  if (!/[?&]k1225wr=0\b/.test(globalThis.location?.search || '') && rt.army) {
    const A = rt.army, PU = rt.player.u;
    W._kqRot = (W._kqRot || 0) + 1;
    for (const v of W.g.units) {
      if (!v.alive || v.fleeing || v.target || v.atk || v.woundOut || v.downed || Math.hypot(v.vel.x, v.vel.z) >= 0.1) continue;
      const dx = v.pos.x - P.x, dz = v.pos.z - P.z, d = Math.hypot(dx, dz);
      if (d > 35 || d < 0.5) continue;
      const e = A.nearestEnemy(v, 30, (o) => !o.isPlayer && !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.isStruct && A.crowdOk(v, o) && !A.wallBetween(v.pos, v.team, o.pos));
      if (e) { v.target = e; v.watch = null; v.aiT = Math.max(v.aiT || 0, 1.2); continue; }
      if (!PU?.alive) continue;
      const a = Math.atan2(dx, dz) + (d < 10 ? ((v.id | 0) % 2 ? 0.45 : -0.45) * (((W._kqRot >> 2) % 2) ? -1 : 1) : 0), r = 7 + ((v.id | 0) % 3);
      v.moveTo = localPoint(A, v, v.moralePoint || (v.moralePoint = { x: 0, z: 0, y: 0 }), P.x + Math.sin(a) * r, P.z + Math.cos(a) * r);
      v.watch = null; v.aiT = Math.max(v.aiT || 0, 1.2);
    }
  }
  // 12/26 13:10 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1249 の700秒★★「中村一栄の旗本[attack]2・野一色頼母の組[attack]2・有馬豊氏の旗本[attack]2 が棒立ち」
  //   ＝687〜736秒の逆寄せの間、戦の update が止まり、味方の立つ兵へ的を渡す見張りも回らない。上の新手と同じ手を味方の側にも）：
  //   本人の三十五m 内で的も足も無く立つ味方は、四十m 内の込み合い可の敵（新手を含む）を的に、居なければ一番近い新手の三m 手前へ寄せる（数・刃・足は同じ）。?k1226wa=0 で前
  if (!/[?&]k1226wa=0\b/.test(globalThis.location?.search || '') && rt.army && rt.player?.u) {
    const A = rt.army, PT = rt.player.u.team;
    for (const v of A.units) {
      if (!v.alive || v.isPlayer || v.team !== PT || v.fleeing || v.target || v.atk || v.woundOut || v.downed || v.isStruct || Math.hypot(v.vel.x, v.vel.z) >= 0.1) continue;
      if (Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > 35) continue;
      const e = A.nearestEnemy(v, 40, (o) => !o.fleeing && !o.surrender && !o.woundOut && !o.noTarget && !o.invuln && !o.isStruct && A.crowdOk(v, o) && !A.wallBetween(v.pos, v.team, o.pos));
      if (e) { v.target = e; v.watch = null; v.aiT = Math.max(v.aiT || 0, 1.2); continue; }
      let w = null, wd = 60;
      for (const o of W.g.units) { if (!o.alive || o.fleeing) continue; const d = Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z); if (d < wd) { wd = d; w = o; } }
      if (!w || wd < 4) continue;
      const k = (wd - 3) / wd;
      v.moveTo = localPoint(A, v, v.moralePoint || (v.moralePoint = { x: 0, z: 0, y: 0 }), v.pos.x + (w.pos.x - v.pos.x) * k, v.pos.z + (w.pos.z - v.pos.z) * k);
      v.watch = null; v.aiT = Math.max(v.aiT || 0, 1.2);
    }
  }
  let lines = null;
  for (const v of W.g.units) {
    if (!v.alive || v.fleeing || Math.hypot(v.pos.x - P.x, v.pos.z - P.z) < 45) continue;
    if (!lines) {
      lines = [];
      for (const g of rt.army.groups) if (g && g !== W.g && g.team === 1 && !g.routed && g.count > 0 && /^宇喜多の/.test(g.name || '') && g.center) { const c = g.center(); lines.push(c.x, c.z); }
    }
    for (let i = 0; i < lines.length; i += 2) {
      if (Math.hypot(v.pos.x - lines[i], v.pos.z - lines[i + 1]) < 25) { v.fleeing = true; v.target = null; v.atk = null; v.swing = null; v.aiT = 0; break; }
    }
  }
};

export { k04_kuisegawa };
export default k04_kuisegawa;

// 本人の命が六割半を切ったら・組が崩れたら・段が替わったら（off）放す
// 12/11 クラウドか 二（kaito_play_1211 の30「味方が少ない」・天王寺の関所の残り「③で本人の百m 内の味方 30〜40・斬り合い 8〜10」）：
//   描かずの探り _k1211kq_probe.mjs で③（頼母の旗の横の伏兵）の間、本物の東軍の後ろの備（有馬・中村 各三塊）は赤坂の側の岸で立つだけ・本人から百二十〜百六十m。
//   布陣図（docs/fujin/k04_kuisegawa.md）の「有馬豊氏が援けに出た」どおり、③の間は有馬の後ろの備（無ければ中村勢の後ろの備）を三塊まで本人の十二m 後ろ（渡る所の側）へ寄せ、
//   四秒ごとに付け直す。遠い間（三十五m 超）は道中の敵に寄り道させず歩かせる。④から先は岸の持ち場へ引き返させる（退きの殿を兼ねる）。兵の数と強さは同じ。?k1211kq3=0 で前
const KQ_RELIEF_OFF = typeof location !== 'undefined' && /[?&]k1211kq3=0\b/.test(location.search);
// 討たれない敵の将が行き先の向き（前の六十度）の九m 内にいる間は、その将から離れる側の脇へ六m 寄せた所を行き先にする（二秒は同じ側）
const KQ_SIDE_OFF = typeof location !== 'undefined' && /[?&]k1212ks=0\b/.test(location.search);
function kqSideStep(rt, F, u, q) {
  const S = F._kqSide || (F._kqSide = { until: 0, x: 0, z: 0 });
  if (S.until > rt.t) return S;
  let gx = q.x - u.pos.x, gz = q.z - u.pos.z;
  const gl = Math.hypot(gx, gz); if (gl < 10) return null;   // 旗の横の斬り合い（蒲生備中の組の将）では避けない
  gx /= gl; gz /= gl;
  let o = null, od = 9;
  for (const v of rt.army.units) {
    if (!v.alive || v.team === u.team || !(v.invuln || v.noTarget) || v.isStruct || Math.abs(v.pos.y - u.pos.y) > 3) continue;
    const dx = v.pos.x - u.pos.x, dz = v.pos.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d < od && d > 0.1 && (dx * gx + dz * gz) / d > 0.5) { od = d; o = v; }
  }
  if (!o) return null;
  const side = (gx * (o.pos.z - u.pos.z) - gz * (o.pos.x - u.pos.x)) > 0 ? -1 : 1;   // 将の居ない側
  S.x = u.pos.x - gz * side * 6 + gx * 2; S.z = u.pos.z + gx * side * 6 + gz * 2; S.until = rt.t + 2;
  return S;
}
// 12/27 08時 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 0811 の 112秒★「味方の兵 5人が遠景の大軍 #28（中心 2,22・24人）の中」）：
//   描かずの照らし（_k04_far.mjs）で、布陣の表の「中村勢の後ろの備 二」の持ち場 (3,23) が、描いた備（豊臣の紋・二十四人・替えない備 (-1,26) 幅十×奥十二m）の箱の内にあり、
//   hold の本物の三〜六人が影の兵の列の中に立っていた（画に映る影の兵は消さない決まり K1225YM なので重なって見える）。
//   持ち場が描いた備の箱の内にある味方の組は、一度だけ持ち場を箱の真ん中から持ち場の向きへ箱の外（対角の半分＋八m＝組の幅の分も）へずらす（数・強さは同じ・歩いて出る）。?k1227ob=0 で前
const K1227OB = !/[?&]k1227ob=0\b/.test(globalThis.location?.search || '');
function kqOutBox(rt, F, dt) {
  if (!K1227OB || !rt.army || !rt.world) return;
  if ((F._kqObT = (F._kqObT || 0) - dt) > 0) return;
  F._kqObT = 3;
  const A = rt.world.armies; if (!A || !A.length) return;
  for (const g of rt.army.groups) {
    const r = g?._fjR; if (!r || g._k1227ob || g.team !== 0 || g.routed || !(g.count > 0) || g._fjMoving || !Number.isFinite(r.x) || r._gu) continue;
    for (const a of A) {
      if (!a || a._near || !a.mesh || !a.mesh.visible || a.team !== 0 || !(a.hw0 > 0)) continue;
      const ax = a.cx + (a.off?.x || 0), az = a.cz + (a.off?.z || 0), dx = r.x - ax, dz = r.z - az;
      if (Math.abs(dx) >= a.hw0 + 1.5 || Math.abs(dz) >= a.hd0 + 1.5) continue;
      const d = Math.hypot(dx, dz) || 1, R = Math.hypot(a.hw0, a.hd0) + 8, ux = d > 0.5 ? dx / d : 1, uz = d > 0.5 ? dz / d : 0;
      const to = { x: ax + ux * R, z: az + uz * R };
      g._k1227ob = true; g._fjR = { ...r, x: to.x, z: to.z };
      g.anchor = { x: to.x, z: to.z };
      if (g.order === 'hold' || g.order === 'move') { g.order = 'move'; g.dest = { x: to.x, z: to.z }; g.onArrive = (q) => { q.order = 'hold'; q.dest = null; q.onArrive = null; }; }
      break;
    }
  }
}
const KQ_RELIEF = /^(有馬の後ろの備|中村勢の後ろの備)/;
const K1223KR_OFF = typeof location !== 'undefined' && /[?&]k1223kr=0\b/.test(location.search);
const KQ_BACK_OFF = typeof location !== 'undefined' && /[?&]k1212kb=0\b/.test(location.search);
function kqRelief(rt, F, dt) {
  if (KQ_RELIEF_OFF || !rt.army) return;
  const P = rt.player?.u; if (!P?.alive) return;
  if ((F._kqRelT = (F._kqRelT || 0) - dt) > 0) return;
  F._kqRelT = 4;
  if (F.step !== 3 || F.ending || rt.over) {
    if (!F._kqRel) return;
    // 12/12 19:50 UTC 杭瀬川の持ち主（act bot --mobile 1931 の 678秒「中村勢の後ろの備 二」が持ち場の百二十m 手前 (-7,6) で号令 hold のまま六人が一点に重なって止まる）：
    //   引き返しの途中で号令が hold に替わった組は、四秒おきに持ち場への歩みを出し直す（持ち場の二十m 内なら触らない）。?k1212kb=0 で前
    if (F._kqRelBack) {
      if (KQ_BACK_OFF) return;
      for (const g of F._kqRel) { const r = g?._fjR; if (!g || g.routed || !(g.count > 0) || !r || g.order !== 'hold' || !g.center?.()) continue; if (dist(g.center(), r) < 20) continue; g.order = 'move'; g.dest = { x: r.x, z: r.z }; g.anchor = { x: r.x, z: r.z }; g._fjMoving = true; g.onArrive = (q) => { q.order = 'hold'; q.dest = null; q._fjMoving = false; }; g.speed = Math.max(g.speed || 0, 4.2); g.focus = null; }
      return;
    }
    F._kqRelBack = true;
    for (const g of F._kqRel) { const r = g?._fjR; if (!g || g.routed || !(g.count > 0) || !r) continue; g.order = 'move'; g.dest = { x: r.x, z: r.z }; g.anchor = { x: r.x, z: r.z }; g._fjMoving = true; g.onArrive = (q) => { q.order = 'hold'; q.dest = null; q._fjMoving = false; }; g.speed = Math.max(g.speed || 0, 4.2); g.focus = null; }
    return;
  }
  const sent = (F._kqRel ||= []).filter((g) => g && !g.routed && g.count >= 2);
  if (sent.length < 3) {
    const cand = rt.army.groups.filter((g) => g && g.team === P.team && !g.routed && !sent.includes(g) && (g.count || 0) >= 8 && g.center?.() && KQ_RELIEF.test(g.name || ''))
      .map((g) => [/^有馬/.test(g.name) ? 0 : 1, dist(g.center(), P.pos), g]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, , g] of cand.slice(0, 3 - sent.length)) sent.push(g);
  }
  F._kqRel = sent;
  const fx = FORD.x - P.pos.x, fz = FORD.z - P.pos.z, fd = Math.max(1, Math.hypot(fx, fz)), ux = fx / fd, uz = fz / fd;
  sent.forEach((g, i) => {
    const c = g.center(), d = dist(c, P.pos), side = (i - 1) * 9;
    const to = { x: P.pos.x + ux * 12 - uz * side, z: P.pos.z + uz * 12 + ux * side };
    // 持ち場の綱（fujin_leash.js leashFar）が三十五m で岸へ留め戻さないよう、筋書きで動かす組の印（_fjMoving）を付ける
    g._fjGo = true; g._fjMoving = true; g._lsh = null; g.depthFree = true; g.stay = false; g.fixed = false; g.noAI = false; g._far = false; g.onArrive = null; g.path = null; g.focus = null;
    g.speed = Math.max(g.speed || 0, 4.6); g.seekRange = Math.max(g.seekRange || 0, 26); g.aggro = Math.max(g.aggro || 0, 14);
    // 12/23 11:20 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1110 の 365秒★★「中村勢の後ろの備 一[move]4 が敵の三十m 内で止まったまま」）：
    //   遠い間（三十五m 超）の move が四秒で一・五m も進まず（道を塞がれ）、敵が組の二十m 内にいる時は、寄り道させずに立たせず attack で斬り合わせる。?k1223kr=0 で前
    const pc = g._kqPrevC; g._kqPrevC = { x: c.x, z: c.z };
    const stuck = !K1223KR_OFF && d > 35 && g.order === 'move' && pc && Math.hypot(c.x - pc.x, c.z - pc.z) < 1.5
      && rt.army.units.some((v) => v.alive && v.team !== P.team && !v.isStruct && !v.civ && Math.hypot(v.pos.x - c.x, v.pos.z - c.z) < 20);
    if (d > 35 && !stuck) { g.order = 'move'; g.dest = to; g.anchor = to; g.speed = Math.max(g.speed, 5.4); g.marching = false; }
    else { g.order = 'attack'; g.dest = null; g.anchor = to; }
  });
}
function huntPlayer(rt, F, dt, off = false) {
  if (!off && (F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  const on = !off && P?.alive && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack') return false;
    g.center(c);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20;
  };
  // 11/18 21:50 UTC クラウド持ち主（描かずの数え：act bot 257秒で本人へ振りかぶった敵は38・届いた太刀は7つで全部受け止め、受けた傷0
  //   「ちょっと簡単すぎる」）：葦の伏兵の段（③）は本人を狙う組を二つまで（journey 1:40 三方から囲まれる恐怖）。①は一つのまま
  const max = F.step === 3 ? 2 : 1;
  const H = F._hunters || (F._hunters = []);
  for (let i = H.length - 1; i >= 0; i--) {
    const g = H[i];
    if (g.focus === P && ok(g) && i < max) continue;
    if (g.focus === P) { g.focus = null; g.focusMeFirst = false; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    H.splice(i, 1);
  }
  F._hunter = H[0] || null;
  if (!on || H.length >= max) return;
  // 11/18 23:08 UTC クラウド持ち主（act bot 2257・2300「60人を無傷で討った」：狙う組が本人の横の味方へ先に打ち込み、一戦で本人へ届く太刀は0〜10）：
  //   ③の狙う組は本人が八歩内なら近い味方より本人へ打ち込む（田野と同じ g.focusMeFirst）
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; g.focusMeFirst = F.step === 3; H.push(g); F._hunter = H[0]; if (H.length >= max) return; }
}
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
moreSteps(k04_kuisegawa, MORE.k04_kuisegawa);
// 11/27 クラウド k365-cloud-09（K582）：続きの段の間は近い味方の三組を本人の脇に付ける（k652_escort.js）
// 12/05 13:00 クラウド 杭瀬川の持ち主（act bot 1243・1245：続きの段で本人の脇へ付けた頼母の組・一栄の旗本が、k652Escort の斬り合いの間合い十二歩のまま
//   四十歩内に追手がいても誰も斬らずに二十秒立つ「止まり」が一本に一〜二回）：この戦だけ、付けた組の誰も斬り合っていない間は、四十五歩内の追手まで斬り掛かる
//   （一秒おきに確かめる。付ける場所・組の数は共通の部品のまま）
function kuiseEscortReach(rt, dt) {
  const F = rt.flags, P = rt.player?.u;
  if (F.k652m !== 'on' || !P?.alive) return;
  if ((F._k04ReachT = (F._k04ReachT || 0) - dt) <= 0) {
    F._k04ReachT = 1;
    const ok = (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget;
    for (const g of rt.army.groups) {
      if (g._k652sp == null || g.team !== P.team || g.order !== 'attack' || !g.count) { g._k04Reach = false; continue; }
      const busy = g.units.some((u) => u.alive && (u.target || u.atk));
      // 12/05 14:15 同じ持ち主（act bot 1347 で一栄の旗本が四十五〜六十歩の追手を前に三度止まった）：届く間合いを六十歩へ（止まりを数える間合いと同じ）
      g._k04Reach = !busy && !!rt.army.nearestEnemy({ pos: g.center(), team: g.team }, 60, ok);
    }
  }
  for (const g of rt.army.groups) if (g._k04Reach && g.order === 'attack') { g.seekRange = 60; g.aggro = Math.max(g.aggro || 0, 14); }
}
// 12/05 13:50 UTC クラウド 杭瀬川の持ち主（act bot --mobile 1342「60人を無傷で討った・歯ごたえがない」★：続きの段で本人へ届いた太刀 43 が全部受け流しで、
//   構えで受けた浅い傷も0）：陣の前まで追って来た明石・左近の手は同じ手を続けて食わない（田野・関ヶ原と同じ型）。続きの段だけ、受け流された組の次の刃は
//   三十秒のあいだ受け流せず構えで受ける（浅い傷・気力が減る）。本人の命が九割五分より多い間は一の太刀も構えで受ける。敵の数・強さ・一太刀の重さは同じ
function kuiseLearn(rt) {
  const P = rt.player;
  if (!P || P._k04Learn) return;
  P._k04Learn = true;
  const td = P.takeDamage;
  P.takeDamage = function (a, s) {
    const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
    const sk = rt.flags.k652m === 'on' && s && !s.isStruct && !m && s.team !== this.u.team && s.type !== 'gun' && s.type !== 'bow', sg = sk && s.group;
    const fresh = sk && this.u?.maxHp && this.u.hp > this.u.maxHp * 0.95;
    const np = sk && (fresh || Math.max(s._k04ParT || 0, sg?._k04ParT || 0) > rt.t) && this.guard, g0 = this.guardT, p0 = rt.stats?.parries || 0;
    if (np) this.guardT = Math.max(g0 || 0, 9);
    const d = td.call(this, a, s);
    if (np && this.guardT === 9) this.guardT = g0;
    if (sk && (rt.stats?.parries || 0) > p0) { s._k04ParT = rt.t + 30; if (sg) sg._k04ParT = rt.t + 30; }
    return d;
  };
}
{ const u0 = k04_kuisegawa.update; k04_kuisegawa.update = function (rt, dt) { const r = u0 ? u0.call(this, rt, dt) : undefined; k652Escort(rt, dt); kuiseEscortReach(rt, dt); if (rt.flags.k652m === 'on') kuiseLearn(rt); return r; }; }

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { enemyGroupK, allyGroupK } from './bhelp.js';
jibunGate(k04_kuisegawa);
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k04_kuisegawa, [['杭瀬川', FORD], ['岡山（家康の本陣）', IEYASU], ['葦の原', REED]]);
// 12/27 02:30 UTC クラウド 杭瀬川の持ち主（せっかち bot --mobile 描かず 0217＝263秒 倒れ）：④の「杭瀬川を西へ渡り赤坂へ退く」段で、共通の関（k1489_gate）が
//   ③の終わり六十六秒討たずの貸しで閉じ、赤い「敵」の印を逃げる島左近の旗本へ掛けた。印は退く先（西の岸 30,-26）と逆の北東へ八十m 動き（133,145）、
//   追った本人が宇喜多の本隊の中で囲まれて倒れた。退きの段で敵陣の奥へ呼ぶ印は筋書きと逆：④の間は関を閉じず、貸しを⑤（有馬の陣で追手を受ける段）へ持ち越す。?k1227gs=0 で前
const K1227G3 = !(typeof location !== 'undefined' && /[?&]k1227g3=0\b/.test(location.search));
// 12/27 17:25 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 描かず 1714 の369秒★「敵の宇喜多秀家がすぐそばで六秒なにもしない」）：
//   根（POSLOG_X 一秒ごと）＝⑤（赤坂の岸の有馬豊氏の陣 -16,0 まで逃げ込む）に入った318秒、③④から持ち越した討たずの貸しで共通の関が閉じ、
//   赤い「敵」の印を逃げる先と逆の川の東 (108,10) へ掛けた。印を追った本人が西の岸 (40,-19) から杭瀬川を東へ渡り返し、六十五m 戻って宇喜多の備の中 (105,2) へ入っていた（318〜393秒）。
//   ⑤も④と同じ退きの段なので関を閉じず、貸しを続きの段（陣の前で追手を払う・段の部品の fight）へ持ち越す。⑤の任務・敵の数・強さは同じ。?k1227g5=0 で前
const K1227G5 = !(typeof location !== 'undefined' && /[?&]k1227g5=0\b/.test(location.search));
if (!(typeof location !== 'undefined' && /[?&]k1227gs=0\b/.test(location.search))) k04_kuisegawa.k89Skip = (rt) => rt.flags.step === 4 || K1227G5 && rt.flags.step === 5 || K1227G3 && rt.flags.step === 3;
// 12/27 15:55 UTC クラウド 杭瀬川の持ち主（歴史好き bot --mobile 1524＝253秒 ③で倒れ・03:22 の act 0310＝161秒 ③で倒れ も同じ所 (167,30)）：
//   ③（頼母の旗の横で葦の伏兵を食い止める・旗 135,53）でも共通の関が②の討たずの貸しで閉じ、赤い「敵」の印を旗から東へ三十〜五十m の敵（165〜181,24〜37）へ掛けた
//   （POSLOG 1541：145〜180秒 敵@181,24→165,28→174,29）。印を追った本人が旗を離れて明石全登の鉄砲衆の前へ出て撃たれた。③は伏兵が旗へ寄せて来る段で、旗から呼び出す印は筋書きと逆：
//   ③の間も関を閉じず、貸しを⑤へ持ち越す（③の任務・敵の数・強さは同じ）。?k1227g3=0 で前
// 12/28 08:55 UTC クラウド 杭瀬川の一時間の持ち主（K658・K804「一戦は十五分ほど（十二〜十八分）」）：今の main で bot --mobile 描かず（--speed=4）四本
//   ＝歴史好き 558・602・644秒／act 567秒（四本とも達成・問題0）＝四本とも十二分に届かず。逆寄せの二波目で命が二割二分を切り『退』で締めていた（命の最低15〜19%）。
//   賤ヶ岳・道明寺・高遠・鳶ヶ巣・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・波は本人の手で進む）。?k1228k04st=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1228k04st=0\b/.test(location.search))) k04_kuisegawa.k780Stay = true;
// 12/28 09:12 UTC 同じ持ち主（上の k780Stay の後の act bot 0853-1：逆寄せの波の侍大将三人を味方が本人から91〜140m の所で討った（K189・K1251「波の将は本人が討つ」）。
//   heroFinishCap の待ちは八十m 内だけなので、九十五m 先に立つ波の将は道で味方に討たれていた）：今福・岐阜・有岡・鳶ヶ巣と同じ共通の口 k780LeadSec＝25
//   （本人が当てる前は味方の刃で六割より減らない・本人が当ててから二十五秒より早くは倒れない・人数と寄せ方は同じ）。?k1228k04ls=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1228k04ls=0\b/.test(location.search))) k04_kuisegawa.k780LeadSec = 25;
// K1756-117（文句表「味方の旗が葵に見える」）：遠くの備から本物になった福島・池田・中村の手は隊の家紋（g.mon）が無く、側の faction（徳川）の三葉葵が隊旗になっていた。
//   隊の名で各家の紋に（葵は家康の旗本だけ。上の「旗」の決まり 11/6）。兵・数・持ち場は同じ。?k1756b8=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1756b8=0\b/.test(location.search))) {
  const MONS = [['福島', 'mizuno'], ['池田', 'ageha'], ['中村', NAKA], ['野一色', NAKA], ['有馬', ARIMA_MON]];
  k04_kuisegawa.playerLook = { ...(k04_kuisegawa.playerLook || {}), mon: NAKA };   // 本人の金の指物の紋も中村の手の紋に（この戦だけ）
  const u0 = k04_kuisegawa.update;
  k04_kuisegawa.update = function (rt, dt) {
    for (const g of rt.army.groups) if (!g.mon && g.team === 0 && !g.isPlayerSquad && g.name) { const m = MONS.find(([n]) => g.name.startsWith(n)); if (m) g.mon = m[1]; }
    return u0 ? u0.call(this, rt, dt) : undefined;
  };
}
