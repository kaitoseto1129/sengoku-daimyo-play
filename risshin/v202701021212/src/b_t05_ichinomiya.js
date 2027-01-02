// ======================================================================
// 豊臣編⑤　四国征伐／一宮城（天正十三年 1585 六月〜七月。旧暦の六月は晩夏、七月は初秋）　docs/chapter2_toyotomi.md の「5.」が正
// 羽柴秀長・秀次の大軍が阿波へ渡り、長宗我部方の谷忠澄・江村親俊が守る一宮城を囲んだ。秀長は城の水の手を断ち、
// 城兵は水に苦しんだ。谷忠澄は城を開き、元親に降伏を説いた。
// 自分は秀長の下の部将。水の手を断つ別の手を率いる：
//   1 鮎喰川を渡り、麓の砦を落とす → 2 西の谷の口の伏兵を討つ → 3 城へ水を引く湧き水の番兵を追い払う
//   → 4 金掘り衆が坑道で水脈を断つまで、取り返しに来る城兵を退ける（水脈を断った伝えは『太閤記』『南海治乱記』など軍記の話）
//   → 5 退く城兵に付け入って搦手の門へ駆け込み、小倉丸を取る（山中城の付け入りの型）→ 本丸の口で開城の使者を迎える。
//   秀長の本隊は東の大手を攻め、城は東・北・西から囲まれる（谷忠澄の伝え）。秀次は岩倉城・脇城へ回り、ここにはいない。負け方：水場を取り返される。
// 兵数（docs/battle_refs/t05_ichinomiya.md）：秀長の阿波勢およそ五万、城兵およそ九千。総大将の秀長は河原の北の本陣を動かない。
// 座標：北が −z、南が +z（右上の地図の「北」と同じ）。一宮城は鮎喰川の南岸の山城で、川を前に、背に山を負う。
// 北の河原から川を渡り、南の城山へ攻め上る。城山・西の尾根・川筋は一宮町の形を縮めて置いた推定（11/5 までは川が城の南にあった）。
// 縄張り（docs/battle_refs/t05_ichinomiya.md）：城山は東西に延びる尾根。西の頂に本丸、東の峰に明神丸、間を堀切で断つ。
// 本丸の北の下に小倉丸、明神丸の北に才蔵丸。天正十三年は長宗我部の土の城（切岸・土塁・板塀。天守は無い。本丸の石垣は後の蜂須賀の普請とみる）。
// 城の貯水池は曲輪の中（小倉丸・椎丸・水手丸が囲む）。攻め手が断ったのは、そこへ水を引く谷の湧き水（水脈）とする。
// 鮎喰川は城山の北の河原を東へ流れ、東で北へ曲がって吉野川へ向かう。大手は東の麓から明神丸へ、搦手は西の谷（水の手）から小倉丸へ。
// 国土地理院の標高（asset_dem_ichinomiya.js・tools/dem.mjs の ichinomiya）が読めた時だけ、遠い山肌に実測の凹凸を足す。
// ======================================================================
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { takatoMemCap } from './takato/memcap.js';   // 11/30 K659 携帯で本物の兵を上限 250 の内へ（高遠・樫井と同じ手）
import { FUJIN as FUJIN_T05 } from './fujin_layout.js';
import { isTouch as TOUCH_T05 } from './touch.js';
//   11/30 stall_kick 係 Mac（K659）：携帯の描かずの数え（十五秒刻み）で開けの十五秒 278・段5 の入り 275＝布陣の表の備が上限まで立った上に旗本・後続が湧いて越えた
//   →箕作・鴫野と同じく携帯だけ布陣の表の空きを五十引く（パソコンは tRoomPC 0＝今まで通り）
if (TOUCH_T05 && FUJIN_T05.t05_ichinomiya) Object.assign(FUJIN_T05.t05_ichinomiya, { tRoom: -50, tRoomPC: 0 });
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { demDetail } from './dem.js';
import { distToPolyline } from './world.js';
import { rockShape } from './rock_shape.js';
import { nobori, hut, yagura, jinmaku, palisade, takataba } from './props.js';
import { nm, prewarmLooks } from './bhelp.js';
import { FACTION } from './units_data.js';
import { allyGroup, enemyGroup, SH, shSide, sideDepth } from './t05_ichinomiya/side.js';   // K661：側の入れ替え（c06 長宗我部編）
import { TOYO_HACHISUKA_KACCHU } from './kacchu_data.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, rectPoly, inPoly } from './castle_plan.js';
import { castleBoardFence, ishigaki, solidSeg } from './props.js';
import { RANKS } from './state.js';
import { KIT } from './b_nagashinojo.js';
import { depthStart, depthTick, depthBot, depthJump, rest, fight, hold, move } from './b_depth.js';
import { STAGES } from './stages.js';
import { wideOf } from './field_wide.js';
// 12/09 クラウドす K834：共通の倍（field_wide.js）。城山と城の中（曲輪・門・切岸・堀切・水の手・坑道・搦手の道）は絵図のまま、
//   河原・鮎喰川・本陣・麓の砦・西の谷の口・谷の両脇の小山・大手の麓と遠くの軍勢を倍（布陣表は wideFujin が同じ原点で倍）。?k824=0 で前
const WK = wideOf('t05_ichinomiya');
const wp = (x, z) => ({ x: x * WK, z: z * WK });
const wl = (a) => a.map(([x, z, ...r]) => [x * WK, z * WK, ...r]);
// 約15分の段（docs/toyo15_plan_1108.md の 8）：足した段の中身は src/t05_ichinomiya/ の各ファイル
import { install as ichiIntro } from './t05_ichinomiya/intro.js';
import { oshiStep, oshiPre, withdraw } from './t05_ichinomiya/oshimodoshi.js';
import { depth as ichiDepth } from './t05_ichinomiya/depth.js';
import { withGuard } from './toyo_bot.js';
import { fallB } from './toyo15/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sideGuard } from './guard_refill.js';
import { fujinRestand } from './fujin_restand.js';
import { needMe } from './need_cue.js';
import { nokoriTeki } from './k1226_teki.js';
import { jikanHold } from './k780_jikan.js';   // 12/24 クラウド一宮：逆寄せを開城の前に
import { seenSpot } from './spawn_sight.js';   // 12/19 クラウド一宮：続きの段の寄せが見えない所に立ったかを見る   // 11/21 cloud-07：終いの段で深手の本人の横へ味方の組を寄せる
import { paint } from './units_model.js';
import { surrenderUnit } from './army_morale.js';   // 12/05 櫓の上で逃げ場の無い城兵を降らせる

// 11/21 K516：英語の時だけ字の表を読む（i18n_ichinomiya.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
const K1213ICHGUN_OFF = typeof location !== 'undefined' && /[?&]k1213ichgun=0(&|$)/.test(location.search);   // 12/13 00時 クラウド一宮：続きの段の砦の鉄砲組の残りが高みへ下がらず刀を抜いて寄る（?k1213ichgun=0 で前）
const K1213ICHTNP_OFF = typeof location !== 'undefined' && /[?&]k1213ichtnp=0(&|$)/.test(location.search);   // 12/13 01時 クラウド一宮：続きの段の組は味方の刃と玉を一割弱（?k1213ichtnp=0 で前）
const K1219ICHSTR_OFF = typeof location !== 'undefined' && /[?&]k1219ichstr=0(&|$)/.test(location.search);   // 12/19 クラウド一宮：続きの段の遅れた組頭も本人へ
const K1219ICHBB_OFF = typeof location !== 'undefined' && /[?&]k1219ichbb=0(&|$)/.test(location.search);   // 12/19 18時 クラウド一宮：城の奥へ移された続きの段の者を立てた所へ戻す
const K1219ICHEM_OFF = typeof location !== 'undefined' && /[?&]k1219ichem=0(&|$)/.test(location.search);   // 12/19 23時 クラウド一宮：段7 の江村の手を本丸の口の内に立て直す（西の外れへ移さない）
const K1220ICHMOB_OFF = typeof location !== 'undefined' && /[?&]k1220ichmob=0(&|$)/.test(location.search);   // 12/20 00時 クラウド一宮：取り返しの段にも囲みの間引き
const K1220ICHCLR_OFF = typeof location !== 'undefined' && /[?&]k1220ichclr=0(&|$)/.test(location.search);   // 12/20 00時 クラウド一宮：続きの段の組が尽きたら場を二十五m 先へ
const K1220ICHRW_OFF = typeof location !== 'undefined' && /[?&]k1220ichrw=0(&|$)/.test(location.search);   // 12/20 05時 クラウド一宮：寄せ直しが十秒進まず見えない時は行き先へ移す
const K1224ICHRS_OFF = typeof location !== 'undefined' && /[?&]k1224ichrs=0(&|$)/.test(location.search);   // 12/24 12時 クラウド一宮：寄せ直しが十五秒進まず見えている時は寄せ直しをやめ、その場を持ち場に元の下知へ
const K1220ICHRG_OFF = typeof location !== 'undefined' && /[?&]k1220ichrg=0(&|$)/.test(location.search);   // 12/20 04時 クラウド一宮：寄せ直しの着きを八m 内で数える（砦の際で重なって止まらない）
const K1220ICHEB_OFF = typeof location !== 'undefined' && /[?&]k1220icheb=0(&|$)/.test(location.search);   // 12/20 04時 クラウド一宮：江村の手を生まれた時から本丸の口に（後で百m 飛ばさない）
const K1219ICHLAST_OFF = typeof location !== 'undefined' && /[?&]k1219ichlast=0(&|$)/.test(location.search);   // 12/19 21時 クラウド一宮：続きの段で逃げ残りの二人が踏み止まり本人へ斬り掛かる
const K1224ICHSTAND_OFF = typeof location !== 'undefined' && /[?&]k1224ichstand=0(&|$)/.test(location.search);   // 12/24 04時 クラウド一宮：続きの段の組は出て六十秒、一人ずつ背を向けない
const K1225ICHWF_OFF = typeof location !== 'undefined' && /[?&]k1225ichwf=0(&|$)/.test(location.search);   // 12/25 06時 クラウド一宮：段3 の番兵は本人が湧き水に着くまで崩れない
const K1224ICHAW_OFF = typeof location !== 'undefined' && /[?&]k1224ichaw=0(&|$)/.test(location.search);   // 12/24 13時 クラウド一宮：段4 の寄せは本人が坑道の口に着いてから
const K1224ICHWC_OFF = typeof location !== 'undefined' && /[?&]k1224ichwc=0(&|$)/.test(location.search);   // 12/24 09時 クラウド一宮：続きの段の組が尽き、場が塀の向こうなら本人の側へ移す
const K1219ICHPOP_OFF = typeof location !== 'undefined' && /[?&]k1219ichpop=0(&|$)/.test(location.search);   // 12/19 16時 クラウド一宮：続きの段の組頭を端の群れへ移さない
const K1212ICHRS = typeof location === 'undefined' || !/[?&]k1212ichrs=0(&|$)/.test(location.search);   // 12/12 21時 クラウド一宮：江村親俊を戦の作り置きへ（出る時の馬の作り 25ms）
const K1212ICHPW = typeof location === 'undefined' || !/[?&]k1212ichpw=0(&|$)/.test(location.search);   // 12/12 19時 クラウド一宮：途中で出る名のある将三人の姿を読み込みで先に作る
const K1212ICHFB = typeof location === 'undefined' || !/[?&]k1212ichfb=0(&|$)/.test(location.search);   // 12/12 19時 クラウド一宮：谷の口の伏兵を厚く
const K1212ICHSP = typeof location === 'undefined' || !/[?&]k1212ichsp=0(&|$)/.test(location.search);   // 12/12 クラウド一宮：段4 の終わりの四つの組と江村の旗本を分けて作る
const ICH6 = typeof location === 'undefined' || !/[?&]k1212ich6=0(&|$)/.test(location.search);   // 12/12 18時 クラウド一宮：付け入りの段にも刃の床を（?k1212ich6=0 で前）
// 12/25 07時 クラウド 一宮の持ち主（K1497）：①〜③ の段で本人が二人討つ前に済みそうな時、一度だけ出る残りの城兵（?k1225ichmn=0 で前）
const K1225ICHTN2_OFF = typeof location !== 'undefined' && /[?&]k1225ichtn2=0(&|$)/.test(location.search);   // 12/25 09時 クラウド一宮：続きの段の後から立つ者にも味方の刃 0.08 倍
const K1225ICH20_OFF = typeof location !== 'undefined' && /[?&]k1225ich20=0(&|$)/.test(location.search);   // 12/25 21時 クラウド一宮：取り返しの段の〔済〕を出さない・本丸の口の城兵の気五十五
const K1225ICHMN_OFF = typeof location !== 'undefined' && /[?&]k1225ichmn=0(&|$)/.test(location.search);
const K1225ICHMN2_OFF = typeof location !== 'undefined' && /[?&]k1225ichmn2=0(&|$)/.test(location.search);   // 12/25 17時：残りの城兵を出した時に段の刻限を数え直す
const MN_LIST = [['麓の砦の残り兵', '砦の裏から残りの城兵が討って出たぞ！'], ['谷の奥の伏兵 二の手', '林の奥からまた伏兵じゃ！'], ['湧き水の番兵の残り', '番兵の残りが湧き水を取り返しに来る！']];
const MN_NAMES = /^(麓の砦の残り兵|谷の奥の伏兵 二の手|湧き水の番兵の残り)$/;
// 本人から二十〜三十m・同じ高さ（四m 内）・歩ける・間に谷も塀も挟まない所を、城（小倉丸）の向きから先に探す。見えない所が無ければ見える所の一番目
function mnSpot(rt, P) {
  const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), d0 = Math.atan2(-16 - P.x, 98 - P.z);
  let first = null;
  for (const r of [24, 30, 20]) for (let i = 0; i < 16; i++) {
    const d = d0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = P.x + Math.sin(d) * r, z = P.z + Math.cos(d) * r;
    if (Math.abs(H(x, z) - y0) >= 4 || rt.world.walkable?.(x, z) === false) continue;
    let dip = false; for (let k = 1; k < 8; k++) { const t = k / 8; if (H(P.x + (x - P.x) * t, P.z + (z - P.z) * t) < y0 - 3) { dip = true; break; } }
    if (dip) continue;
    try { if (rt.army?.wallBetween?.(P, 0, { x, z })) continue; } catch (e) { continue; }
    if (!seenSpot(rt, x, z)) return { x, z };
    if (!first) first = { x, z };
  }
  return first;
}
if (isEn()) import('./i18n_ichinomiya.js').then((m) => addEn(m.default)).catch(() => {});

// ---------------- 場所 ----------------
const SPAWN = wp(24, -168);
const HONJIN = wp(52, -166);              // 秀長の本陣（河原の北）。11/9 二巡：移動の限り（176）の内へ（旗本が戦場の外に出ていた）
const HILL = { x: 0, z: 112 };                  // 一宮城山（東西の尾根の真ん中）
// 尾根の背 [x, z, 高さ]：西の頂が本丸、鞍部（堀切）を挟んで東の峰が明神丸、東の麓（大手）へ下る
const SPINE = [[-150, 150, 18], [-72, 124, 34], [-20, 118, 44], [6, 112, 37], [34, 108, 42], [82, 96, 24], [140, 78, 6]];   // K834：城山は絵図のまま（両端を倍にすると搦手と門の前の坂の形が変わり、付け入りの段で門の前に詰まった）
const RIDGE = { x: -178, z: 50 }, RIDGE_H = 30, RIDGE_R = 104;    // 西の尾根（城山との間が水の手の谷）
const FORT = wp(30, -52);                 // 麓の砦
const VALLEY = wp(-70, -18);              // 谷の口
const KNOLL_W = wp(-108, -8), KNOLL_E = wp(-40, 6);   // 谷の口の両脇の小山（林）
const OGURA_IN = { x: -16, z: 98 };             // 小倉丸の中（搦手の門をくぐった所）
const OGURA_POLY = rectPoly(-32, 0, 90, 106);
// 曲輪の輪郭には門の敷居も含まれる。門から三m進むまで入城扱いにしない。
const inOgura = (x, z) => z >= 93 && inPoly(OGURA_POLY, x, z);
// 塀の内の床（曲輪の高さ）に立っているか。門の脇の塀の内（z 90〜93）へ回ると「門の外」扱いで外の坂へ向かわされ、塀に当たって三百秒動けなかった（11/18 act・(-21,90) 高さ38）
const onOguraFloor = (rt, p) => inPoly(OGURA_POLY, p.x, p.z) && p.y > rt.world.heightAt(OGURA_IN.x, OGURA_IN.z) - 1.5;
const WATER = { x: -86, z: 40 };                // 水の手（城へ水を引く湧き水）
const WATER_HUT = { x: WATER.x - 12, z: WATER.z + 8 };
const WATER_FRONT = { x: -86, z: 30 };          // 溜めの前（溜めは石積みで入れない。行き先と守る所はその北の前）
const ADIT = { x: -78, z: 50 };                 // 金掘り衆の坑道の口（水脈を断つ）
// 坑道の口の前（溜めの東。湧き水を守る段の持ち場。前は溜めの北の前を持ち場にし、坑道の口へ寄せる城兵と二十m 離れて一度も斬り合わなかった。11/6 遊び）
const ADIT_FRONT = { x: -74, z: 44 };
const HON_GATE = { x: -16, z: 90 };             // 本丸の前（搦手の口）
// 鮎喰川（西から東へ）。浅瀬が多く、どこでも歩いて渡れる深さにする
// 東で北へ曲がる（一宮の町の先で鮎喰川は北東へ向きを変え、吉野川へ注ぐ）
const RIVER = wl([[-300, -96], [-200, -108], [-110, -98], [-20, -110], [60, -100], [150, -108], [205, -130], [236, -190], [252, -260], [262, -340]]);
const ROAD = [[SPAWN.x, SPAWN.z], ...wl([[26, -120], [30, -70]]), [FORT.x, FORT.z]];
const VALLEY_ROAD = [[FORT.x, FORT.z], ...wl([[-20, -34]]), [VALLEY.x, VALLEY.z], [WATER.x, WATER.z]];
// 搦手の道：水の手から尾根の裾を斜めに上り、門の正面（北）へ回り込む（前は門の西の切岸の裾へ突き当たり、そこで立ち往生した。11/6 遊び）
const KARAMETE = [[WATER.x, WATER.z], [-62, 68], [-40, 79], [-18, 81], [HON_GATE.x, HON_GATE.z]];
// 右上の目標は戦の間ずっと同じ五つの一行（言い替えない。地図で分かる場所の名と行い。kaito 三1・九1・十1）
const NUM = '①②③④⑤⑥';
// 右上の一行が二行に折れて「攻め入／る」と一字だけ落ちた（11/8 critic60 五）。一行に収まる短さに
const GOALS = ['鮎喰川を渡り麓の砦を落とす', '西の谷の口で伏兵を討つ', '谷の湧き水の番兵を追い払う', '谷の湧き水で金掘り衆を守る', '搦手の山道で城兵を押し返す', '搦手の門から小倉丸へ入る',
  // K652②（11/25 Sanae・kaito「全部の戦を10分ぐらいに」）：小倉丸を取った後の史実の流れ＝城将の取り返しと、水の尽きた城兵の最後の打って出
  '小倉丸で、取り返しに来た江村親俊の手を退ける', '本丸の口で、水を求めて打って出た城兵を押し返す'];
// 二つ目の竹束から曲輪へ直進すると門の西の塀に当たる。門の正面を経由する。
const COVER_ROUTE = [{ x: -46, z: 69 }, { x: -30, z: 73 }, { x: HON_GATE.x, z: 81 }, OGURA_IN];
const OTE = [...wl([[150, 50]]), [104, 70], [74, 88], [56, 106]];   // 大手道（東の麓から明神丸の東の口へ。見せるだけ）

const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
let dem = null;
// 標高の束（tools/dem.mjs の ichinomiya）を支度で読む（11/1 まで束が無く、手書きの地形だけだった）
BATTLE_ASSETS.t05_ichinomiya = Object.freeze([...assetsForBattle(''), 'dem_ichinomiya']);
useTerrain('dem_ichinomiya', (d) => { dem = d; });
// 折れ線（高さ付き）への最も近い所の距離と背の高さ
function spineAt(x, z) {
  let best = Infinity, bh = 0;
  for (let i = 0; i < SPINE.length - 1; i++) {
    const [ax, az, ah] = SPINE[i], [bx, bz, bh2] = SPINE[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; bh = ah + (bh2 - ah) * t; }
  }
  return [best, bh];
}
// 尾根を横に断つ溝（堀切・竪堀）：a→b の線から w/2 の内を、深さ deep の薬研に掘る
const CUTS = [
  { a: [6, 96], b: [6, 130], w: 8, deep: 4.5 },        // 本丸と明神丸の間の堀切
  { a: [-48, 104], b: [-52, 138], w: 7, deep: 3.5 },   // 本丸の西の堀切（尾根続きを断つ）
  { a: [62, 96], b: [74, 62], w: 3.2, deep: 1.6 },     // 明神丸の北東の竪堀
  { a: [14, 96], b: [16, 64], w: 3.2, deep: 1.6 },     // 鞍部から北へ落ちる竪堀
];
function cutAt(x, z) {
  let dip = 0;
  for (const c of CUTS) {
    const [ax, az] = c.a, [bx, bz] = c.b, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = ((x - ax) * dx + (z - az) * dz) / l2;
    if (t < -0.05 || t > 1.05) continue;
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t), hw = c.w / 2;
    if (d < hw) dip = Math.max(dip, c.deep * (1 - d / hw) * sm(Math.min(t + 0.05, 1.05 - t) / 0.15));
  }
  return dip;
}
// 水の手の湧き水（石で囲った丸い溜め。底は 1.3m 下がる。ここから城の貯水池へ水が通う）
let HOLLOW = null;
// 坑道の口の土手：口の後ろの山肌を 2.4m 盛り上げ、前に掘り込んだ切り面を作る（地形そのものなので草と土の色が続く）
const ADIT_FACE = Math.atan2(WATER.x - ADIT.x, WATER.z - ADIT.z);
function bankAt(x, z) {
  const fx = Math.sin(ADIT_FACE), fz = Math.cos(ADIT_FACE), rx = x - ADIT.x, rz = z - ADIT.z;
  const b = -(rx * fx + rz * fz), l = Math.abs(rx * fz - rz * fx);
  if (b < 0 || b > 10 || l > 6) return 0;
  return 3.4 * sm(b / 0.7) * sm((10 - b) / 3) * sm((6 - l) / 2.2);   // 前の面を切り立て、口の上にも土が被さる（前は 2.4m のなだらかな土手で、黒い板を坂に立てたように見えた。11/6 critic60）
}
function base(x, z) {
  let h = 2 + 0.6 * Math.sin(x * 0.02) * Math.cos(z * 0.017);
  // 城山：背から横へ 9m を越えると 0.45 の勾配で麓へ落ちる（尾根の上は細い平らな背）
  const [sd, sh] = spineAt(x, z);
  h = Math.max(h, sh - 0.45 * Math.max(0, sd - 9) + 0.8 * Math.sin(x * 0.07) * Math.cos(z * 0.05));
  h += RIDGE_H * sm(1 - Math.hypot(x - RIDGE.x, z - RIDGE.z) / RIDGE_R);
  // 城の背（南）と西の外は阿波の山並み（東竜王山）へ上がる（東は鮎喰川の谷の向こうで上がる）
  h += Math.max(0, z - 190) * 0.35 +Math.max(0, -x - 200) * 0.3 + Math.max(0, x - 285) * 0.3;
  // 西の谷の口：両脇に木の茂る小山を置き、道はその間の窪みを通る（前は谷の口が平らな野原で、伏兵が丸見えで横一列に待った。11/6 critic60）
  h += 13 * sm(1 - Math.hypot(x - KNOLL_W.x, z - KNOLL_W.z) / 34) + 12 * sm(1 - Math.hypot(x - KNOLL_E.x, z - KNOLL_E.z) / 30);
  h -= cutAt(x, z);
  // 湧き水は谷の窪み（半径十m）に溜まる。地面の格子は数m と粗く、坂のままでは上の側の土が溜めの水面を突き抜けた（11/5 写真）。
  // 窪みの底を溜めの所の高さより下げて平らにする
  const hd = Math.hypot(x - WATER.x, z - WATER.z);
  if (hd < 11 && HOLLOW !== false) {
    if (HOLLOW == null) { HOLLOW = false; HOLLOW = base(WATER.x, WATER.z - 5) - 0.6; }   // 底の高さは窪みを掘る前の溜めの北の地面から（一度だけ）
    h += (Math.min(h, HOLLOW) - h) * sm((11 - hd) / 5);
  }
  if (((x - WATER.x) / 5) ** 2 + ((z - WATER.z) / 3.5) ** 2 < 1) h -= 1.3;   // 湧き水の溜めは丸い窪み（前は四角い石積みでコンクリートの水槽に見えた。11/6 critic60）
  h += bankAt(x, z);
  // 河原は広く平らに
  const rd = distToPolyline(x, z, RIVER);
  if (rd < 30) h -= (1 - rd / 30) * 1.2;
  // 実測の凹凸は、戦う所から離れた山肌だけ
  if (dem) {
    const away = sm((Math.min(Math.hypot(x - HILL.x, z - HILL.z), Math.hypot(x - WATER.x, z - WATER.z), Math.hypot(x - FORT.x, z - FORT.z)) - 120) / 40);
    if (away > 0) h += away * demDetail(dem, x, z, { xy: 1, win: 60, scale: 0.3 });
  }
  return h;
}

// ---------------- 縄張り（castle_plan.js） ----------------
// 曲輪の高さはその所の地形から決める（尾根の背の形を変えても追随する）。塀は狭間を切った板塀、縁は土塁と切岸
const lv = (x, z, up = 0.5) => (b) => b(x, z) + up;
const PLAN = {
  mon: 'chosokabe', name: '一宮城', type: 'yama', year: 1585, gateSlope: 7, terrainBanks: true, continuousEdges: true,
  kuruwa: [
    { id: 'hon', name: '本丸', level: lv(-20, 118), wall: 'dobei', wallMesh: castleBoardFence, wallOpt: { h: 2.4 }, kind: 'hon', poly: rectPoly(-36, -6, 110, 128), gapAt: [[-16, 110]], gapW: 4.4 },
    { id: 'ogura', name: '小倉丸', level: lv(-16, 98), wall: 'dobei', wallMesh: castleBoardFence, wallOpt: { h: 2.4 }, kind: 'ni', poly: rectPoly(-32, 0, 90, 106), gapAt: [[-16, 106], [HON_GATE.x, 90]], gapW: 4.4 },
    { id: 'myojin', name: '明神丸', level: lv(34, 108), wall: 'dobei', wallMesh: castleBoardFence, wallOpt: { h: 2.4 }, kind: 'ni', poly: [[20, 96], [48, 96], [54, 108], [46, 124], [18, 122]], gapAt: [[54, 108], [34, 96]], gapW: 4.4 },
    { id: 'saizo', name: '才蔵丸', level: lv(34, 86, 0.4), wall: 'saku', kind: 'koshi', poly: rectPoly(22, 46, 78, 92), gapAt: [[34, 92]], gapW: 4.4 },
  ],
  koguchi: [
    { id: 'karamete', name: '搦手の門', from: 'out', to: 'ogura', kind: 'hira', gate: 'yagura', at: [HON_GATE.x, 90], rot: Math.PI, w: 4.4 },
    { id: 'hon', name: '本丸の口', from: 'ogura', to: 'hon', kind: 'hira', gate: 'kabuki', at: [-16, 110], rot: Math.PI, w: 4.4 },
    { id: 'ote', name: '大手の門', from: 'out', to: 'myojin', kind: 'hira', gate: 'yagura', at: [54, 108], rot: Math.PI / 2, w: 4.4 },
    { id: 'saizo', name: '才蔵丸の口', from: 'saizo', to: 'myojin', kind: 'hira', at: [34, 96], rot: Math.PI, w: 4.4 },
  ],
  // 横矢：搦手の門の両脇と、大手の門の上に井楼。狭間の板塀と合わせて、門へ寄る者を二方から撃つ
  yagura: [
    { id: 'kara_w', name: '搦手の西の櫓', at: [-29, 93], rot: Math.PI },
    { id: 'kara_e', name: '搦手の東の櫓', at: [-3, 93], rot: Math.PI },
    { id: 'hon_n', name: '本丸の櫓', at: [-32, 124], rot: 0 },
    { id: 'myo_e', name: '明神丸の櫓', at: [44, 100], rot: Math.PI / 2 },
  ],
  // 天守の無い土の城：本丸の奥に板葺きの主殿（北城の将・江村親俊の居所。谷忠澄は南城の側を守った）
  lordSeat: { kind: 'goten', at: [-22, 121], rot: Math.PI, w: 11, d: 6, name: '本丸の主殿', boardRoof: true },
};
let HEIGHT_FN = null;
let WATER_HUT_Y = null;
function height(x, z) {
  if (!HEIGHT_FN) HEIGHT_FN = heightOf(PLAN, base, 3);
  const h = HEIGHT_FN(x, z);
  // 番小屋の床が斜面の高い角に持ち上がり、下側が宙に浮いていた。
  // 回した小屋の四隅と地面の格子を収める平場を作り、外縁は元の斜面へつなぐ。
  const d = Math.max(Math.abs(x - WATER_HUT.x), Math.abs(z - WATER_HUT.z));
  if (d >= 9) return h;
  if (WATER_HUT_Y === null) WATER_HUT_Y = HEIGHT_FN(WATER_HUT.x, WATER_HUT.z);
  return h + (WATER_HUT_Y - h) * sm((9 - d) / 3);
}
// 曲輪とその縁の m の内（木を生やさない所）
const inCastle = (x, z, m) => PLAN.kuruwa.some((k) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([dx, dz]) => inPoly(k.poly, x + dx, z + dz)));

// 長宗我部方の見た目：七つ片喰の旗と、黒茶の具足（FACTION に無い家なので o で分ける）
// 威し糸は紺に近い黒（前は鶯の緑。標準 四3「緑・紫・橙は出さない」）
// 12/05 クラウド一宮の持ち主（15:45 の【未】③ 段5 で羽柴方と同じ黒い具足・陣笠に見え敵味方が分からない）：色だけに頼らず形で分ける（斎藤の例と同じ）。
//   長宗我部方は陣笠の垂れ布無し・細長い指物（flagShape 1）。数・強さは同じ
const CHOSO = { flag: 'chosokabe', armor: 0x3a3024, lace: 0x2c3038, hatColor: 0x2e2a22, kasaDrape: false, flagShape: 1 };
const look = (list) => list.map((q) => ({ ...q, o: { ...CHOSO, ...(q.o || {}) } }));
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uB = (n) => ({ type: 'bow', n }), uG = (n) => ({ type: 'gun', n });

// 12/12 13時 クラウド一宮（act bot --mobile 1310：始まって75秒、段1 の『砦の加勢』の侍29・足軽24・24 を二秒で受けて倒れた＝初めの段で「始まってすぐやられる」★★）：
//   城山から下りる加勢（一の手・二の手）の打ち込みだけ 0.6→0.4（数・塊・時・来る道は同じ）。?k1212ichks=0 で前
const KASEI_DMG = /[?&]k1212ichks=0\b/.test(globalThis.location?.search || '') ? undefined : 0.4;

// ---------------- 小道具 ----------------
function* buildStage(rt, o = {}) {   // K626：段の間で一コマ返す（yield* で回す）。o.team：城と砦の持ち手（既定 1＝長宗我部が敵。K651 長宗我部編 c06 は 0）
  const W = rt.world, S = rt.scene, CT = o.team ?? 1;
  // 麓の砦：柵の輪（川の側＝北の口を空ける）と井楼、片喰の旗
  const R = 13, N = 12;
  const K168FORT = !/[?&]nok168fort/.test(globalThis.location?.search || '');
  const K1212ICHPAL = !/[?&]k1212ichpal=0\b/.test(globalThis.location?.search || ''), palParts = [];
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    if (Math.cos((a0 + a1) / 2) < -0.9) continue;   // 北（−z）の口
    // 12/06 クラウドか K168：柵の輪に当たりが無く、砦の内の槍組・鉄砲組も本人も柵を素通りした（collide_audit 疑い20）→ 柵に当たりを付け、
    //   城山から下りる加勢（南＝+z から来る）のために南にも搦手の口を空ける。?nok168fort で前
    if (K168FORT && Math.cos((a0 + a1) / 2) > 0.9) continue;   // 南（+z）の搦手の口
    const pm = palisade(W, [FORT.x + Math.sin(a0) * R, FORT.z + Math.cos(a0) * R, FORT.x + Math.sin(a1) * R, FORT.z + Math.cos(a1) * R], { solid: K168FORT });
    if (K1212ICHPAL && pm.isMesh) palParts.push(pm); else S.add(pm);
  }
  // 12/12 16時 クラウド 一宮の持ち主（draw_probe iPhone 見なし HIGH=1 69秒：麓の砦の柵の輪が同じ材質の八つの形で一つずつ八回描かれていた）：
  //   柵の輪を一つの形にまとめて一回で描く（杭・横木・縄・土盛りの形と色・当たり（solidSeg）は同じ）。?k1212ichpal=0 で前の八つ
  if (palParts.length) {
    const sameMat = palParts.every((m) => m.material === palParts[0].material);
    const g = sameMat ? mergeGeometries(palParts.map((m) => m.geometry)) : null;
    if (g) {
      const m = new THREE.Mesh(g, palParts[0].material);
      m.userData.camBlock = true; m.castShadow = palParts[0].castShadow; m.receiveShadow = palParts[0].receiveShadow;
      for (const q of palParts) q.geometry.dispose();
      S.add(m);
    } else for (const q of palParts) S.add(q);
  }
  // 井楼は柵の内の南東の隅（前は南西の隅にあり、加勢を迎える斬り合いで肩越しのカメラが井楼の中へ入った。11/6 遊び）
  S.add(yagura(W, FORT.x + 7, FORT.z + 6, { team: CT, mon: 'chosokabe' }));
  for (const [dx, dz] of [[-9, -8], [9, -8], [0, 11]]) S.add(nobori(W, FORT.x + dx, FORT.z + dz, 'chosokabe', 5));
  // 11/21 クラウド k365-cloud-07（司令塔：天王寺の120秒と並べて、②西の谷の口の草地に誰もいない薄さ）：K285 の内（兵は足さない）で旗の林を厚く。
  //   谷の口の両脇の林の縁に長宗我部の幟の列（伏兵の潜む所）、谷へ寄せる道の後ろに羽柴（黒田・蜂須賀）の幟の列。道の真ん中（x −78〜−62）は空ける
  for (const [x, z] of wl([[-98, -12], [-96, -2], [-94, 8], [-46, -10], [-44, 0], [-42, 10]])) S.add(nobori(W, x, z, 'chosokabe', 5.5));
  for (const [x, z, k] of wl([[-30, -40, 'kuroda'], [-22, -44, 'kuroda'], [-14, -40, 'hachisuka'], [-6, -44, 'hachisuka'], [-38, -36, 'toyotomi']])) S.add(nobori(W, x, z, k, 5));
  // 城：曲輪・切岸・土塁・狭間の板塀・櫓門・井楼・主殿（縄張りは PLAN）
  yield;
  rt.flags.C = yield* buildCastlePlanSteps(rt, PLAN, { baseHeight: base, edgeW: 3, team: CT, buildGates: true, buildTowers: true, interiorGuards: false });
  // 水の手：城へ水を引く湧き水を石で囲った溜めと、番小屋
  // 谷の窪みに湧いた水：丸い水面を、大小の自然の石がぐるりと縁取る（前は四角い石積みで、コンクリートの水槽に見えた。11/6 critic60）
  const ring = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push([WATER.x + Math.sin(a) * 5.1, WATER.z + Math.cos(a) * 3.6]); }
  const rimY = Math.min(...ring.map(([x, z]) => W.heightAt(x, z))) - 0.35;
  {
    // 11/18 23:20 クラウド 持ち主 ⑥（写真 350秒）：十二面の石が角張った黒い箱に見え、地の上に乗って浮いた。丸みのある石を半ば土に埋める
    // 12/05 17時 クラウド一宮 ⑥（写真 300秒）：丸い二十面の石が影で黒い玉に見え、搦手の山道の縁に五つ並んだ。
    //   割れ目と苔の色の付いた共通の岩の形（rock_shape.js）にし、明るい灰へ・平たく埋める。山道の側（筋から二・五m 内）の石は小さく
    const stoneGeo = rockShape(1, false, 2), stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    const rocks = new THREE.InstancedMesh(stoneGeo, stoneMat, 26), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), tint = new THREE.Color();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08, rr = 1 + Math.sin(i * 3.1) * 0.06;
      const x = WATER.x + Math.sin(a) * 5.2 * rr, z = WATER.z + Math.cos(a) * 3.7 * rr;
      let sc = 0.45 + (Math.sin(i * 5.7) * 0.5 + 0.5) * 0.5;
      if (distToPolyline(x, z, KARAMETE) < 2.5) sc *= 0.55;
      e.set(Math.sin(i) * 0.25, i * 1.7, Math.cos(i * 2.3) * 0.2); q.setFromEuler(e); v.set(sc * 1.4, sc * 0.6, sc * 1.1);
      m4.compose(new THREE.Vector3(x, W.heightAt(x, z) - sc * 0.12, z), q, v); rocks.setMatrixAt(i, m4);
      const k = 1.45 + Math.sin(i * 2.9) * 0.12; rocks.setColorAt(i, tint.setRGB(k, k * 0.98, k * 0.94));
    }
    rocks.castShadow = true; rocks.receiveShadow = true;
    S.add(rocks);
  }
  // 水面は空の映りが無いと黒い板に見えた（写真 350秒・本人の脇で画面の右下を塞いだ）。日の照り返しの出る濃い緑の水へ
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshPhongMaterial({ color: 0x3a5652, specular: 0x9db2ae, shininess: 90, transparent: true, opacity: 0.88 }));
  pond.scale.set(4.9, 3.4, 1);
  pond.rotation.x = -Math.PI / 2; pond.position.set(WATER.x, rimY, WATER.z);
  yield 1; S.add(pond, hut(W, WATER_HUT.x, WATER_HUT.z, 5, 4, 0.3, { h: 2.4 }));
  // 丸い溜めに四角い当たりを残すと、水の無い四隅でも見えない壁に当たる。
  // 石の縁に沿って閉じ、人と馬が水面へ入るのを防ぐ。
  yield 1; for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    solidSeg(a[0], a[1], b[0], b[1], 0.18);
  }
  // 金掘り衆の坑道の口：山肌へ掘り込んだ暗い穴を、丸太の枠（二本の柱と冠木）で支える。掘り出した土の山を脇に
  {
    const y = W.heightAt(ADIT.x, ADIT.z), face = Math.atan2(WATER.x - ADIT.x, WATER.z - ADIT.z);
    const wood = new THREE.MeshLambertMaterial({ color: 0x4a3a2a }), dark = new THREE.MeshBasicMaterial({ color: 0x0b0907 });
    const g = new THREE.Group(); g.position.set(ADIT.x, y, ADIT.z); g.rotation.y = face;
    // 穴は地形の土手（base の bankAt）の前の面に口を開ける。前は土の楔を板で組み、坂の上に平たい茶色の板が突き出て見えた（11/6 遊び）。
    //   口の暗がりは丸太の枠の内いっぱいに立て、枠の後ろへ土手が続く（寝かせた暗がりは斜めから歪んだ台形に見えた。11/6 写真）
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.98), dark); hole.position.set(0, 0.99, -0.25);
    // 口の奥へ続く暗がり（横から見ても板一枚に見えないよう、山肌の内へ二m の黒い穴を通す）と、冠木の上の土留めの板
    const lining = new THREE.MeshLambertMaterial({ color: 0x493c2b, side: THREE.BackSide });
    const deep = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.98, 2.2), lining); deep.position.set(0, 0.99, -1.1);
    hole.position.z = -2.18;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 0.12), wood); plank.position.set(0, 2.35, 0.05);
    g.add(deep, plank);
    const post = new THREE.CylinderGeometry(0.11, 0.13, 2.1, 6);
    const p1 = new THREE.Mesh(post, wood), p2 = new THREE.Mesh(post, wood); p1.position.set(-0.9, 1.05, 0.1); p2.position.set(0.9, 1.05, 0.1);
    const lintel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.3, 6), wood); lintel.rotation.z = Math.PI / 2; lintel.position.set(0, 2.1, 0.1);
    // 掘り出した土の山は形で置かない（滑らかな橙の円盤に見えた。11/6 写真）。土手の盛り上がりがそれを兼ねる
    g.add(hole, p1, p2, lintel);
    S.add(g);
  }
  // 寄せ手が押し立てた竹束（城の鉄砲・矢を防ぐ。前＝+z を城へ向ける）：湧き水の前（搦手から下りる城兵の側）と、搦手の門へ上る道の脇
  yield;
  const toKara = Math.atan2(-50 - WATER.x, 74 - WATER.z);
  for (const [x, z] of [[-76, 33], [-74.2, 34.2], [-72.4, 35.4], [-96, 31], [-94, 32]]) S.add(takataba(W, x, z, toKara));
  // 搦手の道（門の正面へ回り込む）を塞がないよう、道の北の脇へ寄せる
  for (const [x, z] of [[-32, 75.4], [-29.8, 76], [-27.6, 76.4], [-48, 70.6], [-46, 71.6]]) S.add(takataba(W, x, z, 0));
  // 城の曲輪の塀の内に片喰の幟を並べる（河原から見上げて、尾根の上が城と分かる。前は尾根に何も立たず普通の山に見えた。11/6 critic60）
  for (let x = -29; x <= -3; x += 6.5) S.add(nobori(W, x, 92.5, 'chosokabe', 6));
  for (let x = -33; x <= -9; x += 8) S.add(nobori(W, x, 112, 'chosokabe', 6));
  for (const [x, z] of [[24, 98], [36, 98], [46, 100]]) S.add(nobori(W, x, z, 'chosokabe', 6));
  // 秀長の本陣
  S.add(jinmaku(W, HONJIN.x, HONJIN.z, 14, 10, 6));
  for (const dx of [-8, 0, 8]) S.add(nobori(W, HONJIN.x + dx, HONJIN.z + 7, 'toyotomi', 6));
  // 城を囲む羽柴の本隊（東の大手・北東の川べり）。遊ぶ所から百五十m より遠い所だけに置く（kaito AA・AQ6）。
  // 前は始めの河原の目の前に軽い大軍と作り物の斬り合い（toyoClash）があり、近づくと何も無かったので外した。
  // 明神丸の軽い城兵（近づくと本物に替わった）と、出だしの三十七m 先の本陣の軽い兵も外した（kaito 四1「近づいて替わらない」）
  yield;
  KIT.farHost(rt, 195 * WK, 62 * WK, 34, 16, 300, -Math.PI / 2, KIT.ARMOR.oda, 'toyotomi', 1585, 'spear');   // 大手を攻める秀長の本隊
  KIT.farHost(rt, 200 * WK, -10 * WK, 30, 14, 240, Math.atan2(-200, 122), KIT.ARMOR.oda, 'toyotomi', 1586, 'mixed');  // 北東から囲む藤堂高虎・増田長盛らの手（秀次は岩倉城へ）
  KIT.farHost(rt, 175 * WK, -280 * WK, 30, 14, 220, 0, KIT.ARMOR.oda, 'toyotomi', 1587, 'mixed');        // 本陣の後ろの後詰め
  // 東の大手の口で、秀長の本隊と城兵が組み合う（河原からも尾根からも見える遠い斬り合い。前は五万のはずが百人の小競り合いに見えた。11/8 critic60 十二1・十二2）
  try {
    const C = W.addClash({ x: 175 * WK, z: 60 * WK, facing: Math.atan2(-38, 22), w: 40, bw: 6, gap: 2.6, seed: 1588, rt,
      play: (k, p, v) => rt.army?.play(k, p, v), smoke: (x, y, z, ax, az) => rt.army?.smoke(x, y, z, ax, az),
      noRout: true, killRate: 0.004, maxDrift: 3, host: false, corpses: 10,
      A: { flag: 'toyotomi', armor: KIT.ARMOR.oda, count: 120, flagRate: 0.25, guns: true },
      B: { flag: 'chosokabe', armor: CHOSO.armor, count: 90, flagRate: 0.25 } });
    if (C && C.go) C.go();
    rt.flags.oteClash = C;
  } catch (e) { console.warn(e); }
}

// ---------------- 段 ----------------
const T05_AID = { name: '秀長の手の後続', faction: 'oda', flag: 'toyotomi', list: [uS(1), uA(TOUCH_T05 ? 5 : 9)] };
function ctxOf(rt) {
  const F = rt.flags;
  // 定義した人数のまま出す。共通の一・七倍では谷の伏兵が味方を上回り、本人が囲まれた。
  // 段の直後に付く軽い控えも出さない。近づくと本物へ替わり、定義した兵数を超えて本人を囲んでいた。
  return { faction: 'oda', flag: 'chosokabe', armor: CHOSO.armor, look, dmg: 0.6, scale: 1, backing: false, fixedSpawn: true,
    friends: () => F.allies.filter((g) => g && g.count && !g.routed),
    //   11/30 stall_kick 係 Mac（K659）：段の入りに湧く後続が本人の二十m 内で重なり、携帯の本物の兵が 262 に跳ねた→携帯だけ足軽を九→五
    //   12/01 stall_kick 係 iMac（K659 の残り：五秒ごとの数えで段4 の入り 270〜285秒 252〜256＝前の後続が八人を割るたびに新しい後続六人が湧き、
    //   同じ名の組が三つ十八人に重なる）：携帯で本物の兵が 244 を越えている間は新しい後続を出さない（今いる味方はそのまま段の場所へ寄せる）
    get aid() { if (TOUCH_T05) { let n = 0; for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.type !== 'porter') n++; if (n > 244) return null; } return T05_AID; }, aidSaid: '秀長の手の後続が加わった', aidBacking: false,
    // 湧き水を守る段は、味方を湧き水の前に留める（止まって二十秒で味方が坂の上へ攻め上がり、湧き水の前が空になった。11/6 遊び）
    idleWait: (r, C) => C.s.kind === 'hold',
    // 12/20 04時 クラウド 一宮の持ち主（01:15 の【次】②：段7 の江村の侍大将が共通の隠しで西の外れ (-120,110) に立ち、23時の立て直しで本丸の口 (-16,111) へ
    //   「一息で飛んだ」と act bot に出る）：江村の手・二の手は生まれた時から筋書きの所（本丸の口の内）に組み、共通の隠しに掛けない（b_depth の foeBorn＝popOk）。
    //   移される前に止めるので、後の立て直しは掛からない（25m 内）。数・強さ・刻限は同じ。?k1220icheb=0 で前
    ...(K1220ICHEB_OFF ? {} : { foeBorn: (r, from, spec) => (/江村の手|江村の二の手/.test(spec?.name || '') && from ? { x: from.x, z: from.z } : null) }),
    // bot：付け入りの段は門の正面（北）へ回ってから門をくぐる（敵の組の真ん中へ真っ直ぐ向かい、門の西の切岸の裾で立ち往生した。11/6 流し）
    botSteer: (b, inp) => {
      // 手当て・息継ぎで味方へ退く向きを、門への進路で上書きしない。
      if (b.flags.dpBack || b.flags.step !== 5 || !inp.k.has('KeyW')) return;
      const p = b.player, u = p.u;
      if (inOgura(u.pos.x, u.pos.z)) return;   // 門の敷居で止まらず、小倉丸の内側まで導く。
      if (onOguraFloor(p.rt || b, u.pos)) { p.yaw = Math.atan2(OGURA_IN.x - u.pos.x, OGURA_IN.z - u.pos.z); return; }
      const off = Math.abs(u.pos.x - HON_GATE.x) > 2.5 && u.pos.z > HON_GATE.z - 12;
      const tx = HON_GATE.x, tz = off ? HON_GATE.z - 9 : HON_GATE.z + 6;
      p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z);
    } };
}
// 足した段（src/t05_ichinomiya/）へ渡す道具。搦手の山道の下・中・上
// 山道の下（LOW）は坑道の口の土手（bankAt）の脇から東へ外す（11/18 夜50-11：(-72,50) は土手の裾の二m の盛り上がりの上で、退く・上る組が土手と窪みの縁で三十〜五十秒足踏みした）
const NG = { CHOSO, GOALS, LOW: { x: -68, z: 47 }, MID: { x: -58, z: 68 }, UP: { x: -44, z: 76 }, GATE: HON_GATE, ROAD: KARAMETE, FRONT: ADIT_FRONT };
const K1756B6 = !/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '');
const K1226AR_OFF = typeof location !== 'undefined' && /[?&]k1226aruku=0(&|$)/.test(location.search);
function steps(rt) {
  const F = rt.flags, me = (r) => nm(r);
  return [
    // いくつもの方面から四国へ・総大将は秀長（battle_events_1101）
    rest({ dur: 15, heal: 0, say: [['羽柴秀長', '上様に代わり、この秀長が総大将じゃ。宇喜多と官兵衛は讃岐、小早川は伊予から入った', 3.4],
      ['羽柴秀長', '本隊は東の大手を攻める。そなたの手は西の谷から城の水の手を断て', 3.4], [me, '水が無ければ、城は持ちませぬな', 2.6], ['蜂須賀正勝', '城兵は九千。麓の砦から手強う抗うてきますぞ', 3], ['羽柴秀長', 'まず鮎喰川を渡り、麓の砦を落とせ', 2.6]] }),
    fight({ at: FORT, noRefill: true, title: '鮎喰川', sub: '川を渡り、麓の砦へ', obj: GOALS[0],
      // 共通の兵種配分で槍兵を鉄砲・弓へ替えず、柵口の槍組と奥の鉄砲組を分けて守らせる。
      // 12/26 07時 クラウド 一宮の持ち主（act bot --mobile 0633 POSLOG：50秒に砦の槍組・鉄砲組・加勢が二人ずつ＝組頭だけ先に置かれ残りが上限 150 で削られ、段1 の本人の討ち 0）：
      //   谷の伏兵・番兵と同じく capKeep・preCk で書いた人数まで出す（数・強さ・置き場は書いた通り。?k1226ichfk=0 で前）
      foes: () => [{ name: '麓の砦の槍組', from: { x: FORT.x, z: FORT.z }, list: [uS(2), { ...uA(12), o: { keep: true } }], mass: 0, width: 4, ...(K1226ICHFK_OFF ? {} : { capKeep: 14, preCk: 14 }) },
        { name: '麓の砦の鉄砲組', from: { x: FORT.x + 5, z: FORT.z + 4 }, list: [uG(4)], mass: 0, width: 3, ...(K1226ICHFK_OFF ? {} : { capKeep: 4, preCk: 4 }) }],
      // 守兵は柵の内に留まって鉄砲と槍で守る（前は柵の外へ出て横一列に突っ立った。11/6 critic60 十一3）
      onShout: (rt, C) => { for (const g of C.groups) {
        // fixed は出現位置の指定でも使われ、共通の采配までは止めない。
        g.order = 'hold'; g.fixed = true; g.noAI = true; g.facing = Math.PI;
        g.anchor = { x: FORT.x + (g.isGun ? 5 : 0), z: FORT.z + (g.isGun ? 4 : 0) };
        g.aggro = g.isGun ? 55 : 5; g.seekRange = g.aggro;
      } },
      // 11/21 クラウド k365-cloud-07（K467・司令塔「本人の周りの敵が薄い所を太く」：90秒・130秒に本人の三十歩内 6人・2人）：
      //   城山からの加勢を二十人ほどの塊にし、五十五秒に二の手をもう一度下ろす（布陣の外に塊は足さない・強さは変えない）
      later: [{ t: 28, say: ['足軽', '城山から加勢が下りてくる！'], foes: () => [{ name: '砦の加勢', from: { x: FORT.x - 10, z: FORT.z + 30 }, list: [uS(2), uA(20)], mass: 100, dmg: KASEI_DMG, ...(K1226ICHFK_OFF ? {} : { capKeep: 16 }) }] },
        { t: 55, say: ['組頭', 'また下りて来るぞ！　槍を揃えよ！'], foes: () => [{ name: '砦の加勢 二の手', from: { x: FORT.x + 8, z: FORT.z + 32 }, list: [uS(1), uA(14)], mass: 100, dmg: KASEI_DMG, ...(K1226ICHFK_OFF ? {} : { capKeep: 12 }) }] }],
      max: 120, reward: '麓の砦を落とした', onEnd: () => { F.step = 1; } }),
    // 歩くだけの段はやめ、谷の口で待ち伏せる兵と戦いながら水の手へ進む（kaito AT10）
    fight({ at: VALLEY, noRefill: true, title: '西の谷', sub: '水の手へ通じる谷の口', obj: GOALS[1],
      say: [['羽柴秀長の使番', '砦は落ちた。西の谷へ回れ。城の水の手はその奥じゃ', 3.5]],
      // 伏兵は谷の口の両脇の小山の林に潜み、寄せ手が谷へ入ると左右から襲う（前は平地に旗を立てて横一列に丸見えで待った。11/6 critic60 二1）
      //   12/12 19時 クラウド一宮の持ち主（天王寺の関所 180秒：点 38・谷の段の 100m 内の敵 17 人・斬り合う 1＝天王寺 67・20 に遠い。K781「まとまった数で押し寄せる」）：
      //   左右の林の伏兵を 十一・七 → 十五・十一 に（西は侍二・足軽九・弓四、東は侍一・足軽八・弓二）。?k1212ichfb=0 で前
      foes: () => K1212ICHFB ? [{ name: '西の林の伏兵', from: wp(-93, -5), list: [uS(2), uA(9), uB(4)], mass: 0, width: 9, capKeep: 8, preCk: 8 },
        { name: '東の林の伏兵', from: wp(-50, 2), list: [uS(1), uA(8), uB(2)], mass: 0, width: 9, capKeep: 8, preCk: 8 }]
        : [{ name: '西の林の伏兵', from: wp(-93, -5), list: [uS(1), uA(6), uB(4)], mass: 0, width: 8, capKeep: 8, preCk: 8 },
        { name: '東の林の伏兵', from: wp(-50, 2), list: [uS(1), uA(6)], mass: 0, width: 8, capKeep: 8, preCk: 8 }],
      onShout: (rt, C) => lurk(C, 5, rt),
      // 11/18 22:40 クラウド 持ち主：駆け足の味方が本人より先に谷へ着き、伏兵を討ち尽くして段が41〜51秒で終わる回は本人の討ち取り0（act bot 六戦に二戦）。
      //   段に入って三十秒で本人がまだ二人討っていなければ、谷の奥の林から二の手が本人を狙って出る（狙い直しと受け十二倍は lurkTick）
      later: [{ t: 0, if: (rt) => { rt.flags._k2 = rt.stats?.kills ?? 0; return false; }, foes: () => [] },
        { t: 30, if: (rt) => (rt.stats?.kills ?? 0) - (rt.flags._k2 ?? 0) < 2, say: ['足軽', '谷の奥にもまだ伏兵じゃ！'], foes: () => [{ name: '谷の奥の伏兵', from: wp(-84, 8), list: [uS(1), uA(5)], mass: 0, hunt: true }] }],
      // 11/19 02:10 クラウド 持ち主：act bot 538秒の回で谷の段が172秒（待つ備の新手が寄せに回り討48）→残る城兵を退かせる刻限 110→80秒
      // 11/19 03:05 クラウド 持ち主：act bot 二戦で谷の段がなお133・139秒（戦 529・483秒）→刻限 80→50秒
      // 11/19 06:20 クラウド 持ち主：谷の段がなお76〜122秒（戦 375〜435秒）→刻限 50→40秒
      max: 40, reward: '谷の口の伏兵を破った', onEnd: () => { F.step = 2; } }),
    // 城の貯水池は曲輪の中にある。ここは谷でそこへ水を引く湧き水（水脈）。金掘り衆が坑道で水脈を断つ（軍記の伝え）
    fight({ at: WATER_FRONT, noRefill: true, title: '水の手', sub: '城へ水を引く谷の湧き水', obj: GOALS[2],
      foes: (rt) => [{ name: '水の手の番兵', from: { x: WATER.x + 4, z: WATER.z + 6 }, ...banPop(rt), list: [uS(2), uA(12), uB(3)], mass: 130, width: 8, capKeep: 16, preCk: 16 }],
      // 12/26 クラウド 一宮の持ち主：番兵と谷の伏兵は組頭だけ先に置かれ、残りが上限 150 で削られて段の間ずっと二人だった（act bot 0115 POSLOG）→ capKeep・preCk で書いた人数まで出す（b_depth の ?k1226preck=0 で前）
      // 番兵は湧き水の脇で番をし、寄せ手が来てから討って出る（前は一人で坂を上る本人を斜面で横一列に待った。11/6 critic60）
      onShout: (rt, C) => lurk(C, 9, rt),
      later: [{ t: 24, say: ['足軽', '尾根の陰から伏兵じゃ！'], foes: () => [{ name: '尾根の伏兵', from: { x: WATER.x - 26, z: WATER.z - 10 }, list: [uS(1), uA(9)], mass: 80 }] }],
      // 11/19 03:45 クラウド 持ち主：段3 が44〜91秒と揺れる→刻限 72→58秒
      max: 58, reward: '水の手の番兵を追い払った', onEnd: () => { F.step = 3; }, arrWater: !K1225ICHWF_OFF }),
    // 新手の継ぎ足し（b_depth の AB）はしない：本人が二人討つまで新手が来続け、坂の上で止まる新手を待って守る段が七分に延びた（11/6 流し）
    // 11/19 05:10 クラウド 持ち主：act bot 二戦とも段4 がきっかり87秒（守る52秒を過ぎても寄せが残り、残兵を退かせる刻限 dur+35 まで待った）→刻限を66秒に
    Object.assign(hold({ at: ADIT_FRONT, dur: 52, r: 14, noRefill: true, title: '水脈を断つ', sub: '金掘り衆が坑道を掘る', label: '坑道の口',
      obj: GOALS[3],
      say: [['羽柴秀長の使番', '金掘り衆が水脈を断つまで、ここを渡すな。城の池が干上がる', 3.5]],
      waves: [
        // 11/28 18時 K582 クラウド一宮（act bot 1759：185秒に坑道の口へ着いて六秒、城兵が坑道の土手（bankAt）の後ろ (-70,60) から回り込んで寄って来なかった）：土手の東の脇 (-62,54) から下ろす（口の前へ真っ直ぐ十六m・数は同じ）
        { t: 0, say: ['足軽', '搦手から城兵が下りてくる！'], foes: () => [{ name: '水を取り返す城兵', from: { x: -62, z: 54 }, list: [uS(2), uA(12)], mass: 150, hunt: true, ...(K1226ICHWS_OFF ? {} : { capKeep: 14 }) }] },   // 11/18 16:25 クラウド 持ち主：味方が坑道の口の前で先に呑み、段の討ち取り0（act bot 3回に2回）→本人を狙って下りる（b_depth の hunt）／21:05 同：坑道の口に着いて六秒なにも来ない★★（二秒で二十九m 先）→段の始めに坑道の口の土手の陰 (-70,60)（口の前から十六m・湧き水の前からは土手の後ろ）から出す
        // 11/29 06:10 UTC クラウド一宮（K582・act bot 0600-2：段4 は177秒に始まり、182秒に坑道の口へ着いて六秒、台詞も寄せも無く★★）：
        //   段の始めの台詞は着く前に流れ切る。着いた頃（段の八秒目）に金掘り衆の槌の声を一つ入れ、寄せの城兵の向きを知らせる（敵・数・刻限は同じ）
        { t: 8, say: ['金掘り衆', '掘り始めたぞ。槌の音を聞きつけて、山道から城兵が来る！'], foes: () => [] },
        { t: 24, say: ['足軽', '搦手の門の内に江村の旗じゃ。城将が自ら指図しておる！'], foes: (rt) => { if (K1212ICHSP) rt.after(0.2, () => emuraOut(rt)); else emuraOut(rt); return [{ name: '江村親俊の手', from: { x: -40, z: 60 }, list: [uS(3), uA(10), uG(3)], mass: 130, ...(K1226ICHWS_OFF ? {} : { capKeep: 16 }) }]; } },
        { t: 34, foes: (rt) => { oshiPre(rt); return []; } },   // K1756-106：次の段の城兵を門の前へ歩かせておく
      ],
      reward: '城の水脈を断った', lost: ['羽柴秀長の使番', '水場を取り返されたか……'],
      onEnd: (r, m, won) => {
        if (!won) { ichinomiya.lose(r, '水場を取り返された'); return; }
        F.step = 4;
        r.say('羽柴秀長の使番', '水脈は断った。城の池はもう干上がるぞ', 3);
        // 付け入り：退く城兵を入れるため、搦手の門と本丸の口が開いたまま（閉まった門の前で立ち往生し、櫓から撃たれ続けた。11/4 測り）
        for (const id of ['karamete', 'hon']) { const g = F.C?.gateObjs?.[id]; if (g && g.struct) { g.open && g.open(); Object.assign(g.struct, { solidR: 0, passable: true, opened: true, noTarget: true, fireProof: true }); } }
        // 讃岐から回ってきた官兵衛と蜂須賀家政の手が水の手に加わる（植田城を捨て置いて屋島から阿波へ回った）。旗は各家の紋
        // 将は馬上で旗本と湧き水の前に留まって指図し、手の兵だけが門へ攻め上る（将が門の斬り合いに出ない。11/6 critic60 一2）
        // 12/12 10時 クラウド一宮（_f19_hikkakari 描かず iPhone 見なし：384秒に四つの組 33人を一コマで作り 243ms の跳ね）：
        //   四つの組を〇・一二秒おきに一つずつ作る（数・置き場・下知は同じ。?k1212ichsp=0 で前の一コマ）
        const mk = [
          () => allyGroup(r, { name: '黒田官兵衛の旗本', flag: 'kuroda', anchor: { x: WATER.x + 14, z: WATER.z - 14 }, facing: 0, noAI: true, order: 'hold', noRout: true, aggro: 4, fullStrength: true },
            [{ type: 'busho', n: 1, o: { name: '黒田官兵衛', invuln: true, horse: true, flag: 'kuroda' } }, uS(2)]),
          () => allyGroup(r, { name: '蜂須賀家政の旗本', flag: 'hachisuka', anchor: { x: WATER.x + 24, z: WATER.z - 12 }, facing: 0, noAI: true, order: 'hold', noRout: true, aggro: 4, fullStrength: true },
            [{ type: 'busho', n: 1, o: { name: '蜂須賀家政', invuln: true, horse: true, flag: 'hachisuka' } }, uS(2)]),
          //   11/30 stall_kick 係 Mac（K659）：段5 の入りに五十五人が一度に湧き携帯の本物の兵が 288 に跳ねた→携帯だけ二つの手の足軽を十二→七に
          //   二つの手の兵は付け入りの段の味方の組に入れ、搦手の門へ一緒に攻め上らせる（前は湧き水に残り、門の前で本人が一人になった。11/6 遊び・十3）
          //   二つの手は少し後ろ（谷の下）から上って来る（押し戻しの段で加わる）
          () => { const g = F.kanbei = allyGroup(r, { name: '黒田の手', flag: 'kuroda', anchor: { x: WATER.x + 18, z: WATER.z - 20 }, facing: 0, noRout: true, aggro: 10, fullStrength: true }, [uS(2), uA(TOUCH_T05 ? 7 : 12)]);
            F.allies.push(g); g.order = 'hold'; g.anchor = { x: WATER.x + 10, z: WATER.z - 34 }; },
          () => { const g = F.iemasa = allyGroup(r, { name: '蜂須賀家政の手', flag: 'hachisuka', anchor: { x: WATER.x + 28, z: WATER.z - 16 }, facing: 0, noRout: true, aggro: 10, fullStrength: true }, [uS(2), uA(TOUCH_T05 ? 7 : 12)]);
            F.allies.push(g); g.order = 'hold'; g.anchor = { x: WATER.x + 10, z: WATER.z - 34 }; },
        ];
        if (K1212ICHSP) mk.forEach((f, k) => (k ? r.after(0.12 * k, f) : f()));
        else mk.forEach((f) => f());
      } }), { max: 66 }, K1224ICHAW_OFF ? {} : { arrWrap: true }),
    // 押し戻し（城兵の出撃・味方の増援）は src/t05_ichinomiya/oshimodoshi.js
    oshiStep(NG),
    // 付け入り（docs/kaito_refs_1103 の山中城の型）：水を断たれて退く城兵が搦手の門へ逃げ込む。門が閉まる前に紛れて入り、小倉丸を取る
    // 付け入りは門が閉まる前の一押し。新手の継ぎ足し（AB）はしない（継ぎ足しで門の前の斬り合いが六分を超えた。11/6 流し）
    intoOgura(fight({ at: HON_GATE, title: '付け入り', noRefill: true, sub: '退く城兵に紛れて、搦手の門へ', obj: GOALS[5],
      say: [['黒田官兵衛', '讃岐から回って参った。退く者の背に付いて、門が閉まる前に入れ', 3.4]],
      // 戦闘段の say は同時に渡される。官兵衛の下知を足軽の声で上書きしない。
      onShout: (r, C) => {
        r.army.play('eshout', C.groups[0].center(), 1.6);
        r.after(3.7, () => {
          if (!r.flags.ending && r.flags.step === 5) r.say('足軽', '城の内は水が尽きて騒いでおるぞ', 2.8);
        });
      },
      // 水を断たれて気の挫けた城兵（士気を低く・傷を浅く）。門を背に崩れやすい
      // 曲輪の中は軽い控え（mass）を付けない：本丸の塀の内で目覚めた控えが切岸の上に残り、段が終わらなかった（11/3 測り）
      foes: () => [{ name: '搦手の門の守兵', from: { x: HON_GATE.x, z: HON_GATE.z + 8 }, list: [uS(2), uA(8), uG(3)], mass: 0, morale: 55, dmg: 0.12, ...(K1226ICHGK_OFF ? {} : { capKeep: 13, preCk: 13 }) }],
      // 12/26 07時 クラウド 一宮の持ち主（act bot --mobile 0633 POSLOG：370秒に門の守兵が三人＝組頭だけ先に置かれ残りが上限で削られ、付け入りが二十〜四十秒・本人の討ち 0 の回が三戦に二つ）：
      //   書いた人数まで出す（数・強さは書いた通り・?k1226ichgk=0 で前）   // 11/18 クラウド k365-cloud-07（main の act bot 3回中1回、付け入りで守兵の矢と突きに四十秒削られ547・644秒に倒れた）：0.18→0.12（加勢と同じ）
        // 門の内の守り（前は足軽十二＝二十人で、逃げ込む城兵と合わせ本人の周り十五m に四十人が重なった。11/6 流し）
      later: [{ t: 22, say: ['足軽', '小倉丸の奥から加勢が来る！'], foes: () => [{ name: '小倉丸の加勢', from: { x: -6, z: 100 }, list: [uS(1), uA(6)], mass: 0, morale: 60, dmg: 0.08, ...(K1226ICHGK_OFF ? {} : { capKeep: 7 }) }] }],
      // 11/9 三巡（織田C）：act も素の bot も門の内の鉄砲と加勢に六十秒で削られて倒れた（打ち込み 0.28→0.18）。
      // 11/18 クラウド k365-cloud-07：main の act bot 3回中2回、付け入りで加勢（七人）の斬り込みに61削られ531・547秒に倒れた。加勢 0.12→0.08
      max: 130, reward: '搦手の門を破り、小倉丸を取った', onEnd: () => { F.step = 6; } })),
    // K652②（11/25 Sanae）：小倉丸を取った後の二段。江村親俊は本丸の口から旗本と取り返しに出る（城将は討たれず本丸へ退く＝開城の場に谷忠澄と並ぶ）
    // 小倉丸の斬り合いで深手のまま次の段へ入り、江村の手に倒された（act bot 446・436秒）→段の間に手当ての一息
    rest({ dur: 8, heal: 0.4, say: [['黒田官兵衛', '小倉丸は取った。息を整えよ。本丸の口から必ず取り返しに来る', 3]],
      fn: (r) => { const u = r.player.u; if (u?.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.95); } }),   // 手当ての数でなく命を七割五分まで（act bot 三回に一回、⑦の入りで命が浅く倒れた）
    emuraDuel(fight({ at: OGURA_IN, noRefill: true, title: '取り返し', sub: '本丸の口から江村の手', obj: GOALS[6],
      say: [['足軽', '本丸の口から江村の旗が下りて来る！　小倉丸を取り返す気じゃ！', 3.2], ['黒田官兵衛', '曲輪の内で槍を揃えよ。ここを渡せば水の手の苦労が無になる', 3.2], ['江村の侍大将', '小倉丸は渡さぬ。我と槍を合わせよ！', 3]],
      foes: () => [{ name: '小倉丸を取り返す江村の手', from: { x: -16, z: 109 }, list: [{ type: 'busho', n: 1, o: { name: '江村の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear', heroReach: 200, heroWaitS: 120 } }, uA(4)], mass: 0, morale: 55, dmg: 0.05 }],   // K674 11/26：act bot が取り返しの段で434秒に倒れた→一の手を六人に・鉄砲を外す。act bot：二手で二十人だと足軽の一突き二十を重ねられ倒れた（413・446秒）→ 一の手八人・二の手六人
      // 12/05 09時 クラウド一宮：act bot 二戦とも「簡単すぎる・もっと強い奴と斬り合いたい」・名のある将を本人0。一の手の侍を名のある『江村の侍大将』に（数・強さ・刻限は同じ）
      // 12/05 10時 クラウド一宮：侍の型の名札は味方の刃のとどめを止めず、act bot で段7 が37秒・本人の討ち1・名0（味方が先に討った）→徒の侍大将（busho・槍・兜）にして、とどめを本人に残す（heroFinishCap）。直した一戦目で本人が四十三m 離れ、四十七秒待って味方が討った→待つ間合い二百m・待つ秒百二十（高遠の諏訪と同じ形）
      later: [{ t: 26, say: ['組頭', '二の手じゃ！　本丸の口からまた来るぞ！'], foes: () => [{ name: '江村の二の手', from: { x: -20, z: 110 }, list: [uA(4)], mass: 0, morale: 50, dmg: 0.05 }] }],
      // 二の手を迎えた後も塀際の残兵だけで長く止まらないよう、本丸へ退く刻を設ける。
      max: 75, reward: '小倉丸の取り返しを退けた', onEnd: () => { F.step = 7; } })),
    rest({ dur: 8, heal: 0.25, fn: (r) => { const u = r.player.u; if (u?.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.7); }, say: [['蜂須賀正勝', '江村は本丸へ退いた。城の内は水が尽きて騒いでおる', 3], ['羽柴秀長の使番', '殿より。追い詰めすぎるな。打って出る者だけを討て', 3]] }),
    ogDoorStage(fight({ at: { x: -16, z: 104 }, noRefill: true, title: '水の尽きた城', sub: '本丸の口の前', obj: GOALS[7],
      say: [['足軽', '本丸から打って出て来る！　水を、水をと叫んでおるぞ', 3]],
      // 12/25 21時 クラウド 一宮の持ち主（K1497：act bot --mobile 2118 でこの段が十秒・討1 で〔済〕＝気四十の城兵は二人討たれると崩れ、先の組が崩れると二の手も刻を待たず出て一緒に崩れた）：
      //   気を四十→五十五（取り返しの江村の手と同じ。数・打ち込み・寄せの刻は同じ）。?k1225ich20=0 で前
      foes: () => [{ name: '水を求めて打って出た城兵', from: { x: -16, z: 110 }, list: [uS(1), uA(7)], mass: 0, morale: K1225ICH20_OFF ? 40 : 55, dmg: 0.05 }],
      later: [{ t: 22, say: ['組頭', '明神丸の方からも下りて来る！'], foes: () => [{ name: '明神丸から下りた城兵', from: { x: -8, z: 108 }, list: [uA(6)], mass: 0, morale: K1225ICH20_OFF ? 40 : 55, dmg: 0.05 }] }],   // act bot：二十二人に囲まれ小さな傷を重ねて倒れた（487・504秒）→ 八人と六人
      // 明神丸からの寄せを迎えた後、残兵が城へ退くまでの刻。
      max: 70, reward: '城兵の最後の打って出を押し返した', onEnd: () => { F.step = 8; } })),
  ].map((stage, i) => {
    // 12/29 K1756-106（文句表「2・4・6・8段目は敵を討たずに済んだ回」）：その四つの段は、本人が二人討つまで段の敵を味方の刃では浅手だけに
    //   （二人討てば元に戻す。数・強さ・刻限は同じ）。?k1756b6=0 で前
    if (K1756B6 && [2, 4, 6, 10].includes(i) && stage.tick) {
      const tick1 = stage.tick;
      stage.tick = (r, C, ...a) => {
        const k = r.stats?.kills || 0; if (C._k1756k0 == null) C._k1756k0 = k;
        const hold = k - C._k1756k0 < 2;
        // 12/30：段の処理（tick1）が敵の noRout を戻して崩していたので、この指定は段の処理の後に当てる
        const out = tick1(r, C, ...a);
        // 二人討つまでは崩れず、四十歩内の本人へ打ち込む（討たずに崩れ・味方と斬り合ったまま段が済んだ）
        const me = r.player?.u;
        // 本人が場の三十歩内に着くまで（着かなければ百二十秒まで）は味方の刃を通さない（着く前に味方が伏兵を討ち崩して 0 討ちになった）
        C._k1756t0 ??= r.t;
        const came = C._k1756came ||= !C.at || r.t - C._k1756t0 >= 120 || (!!me && Math.hypot(me.pos.x - C.at.x, me.pos.z - C.at.z) < 30);
        for (const g of C.groups || []) if (g) {
          if (hold) {
            if (g._k1756g === undefined) g._k1756g = [g.noRout, g.focusMeFirst, g.focusMeRange];
            g.noRout = true; g.focusMeFirst = true; g.focusMeRange = 40; if (me?.alive && !g.focus && !g.noAI) g.focus = me;
          } else if (g._k1756g) { [g.noRout, g.focusMeFirst, g.focusMeRange] = g._k1756g; g._k1756g = undefined; }
        }
        for (const g of C.groups || []) for (const u of g?.units || []) {
          if (hold) { if (u._k1756t === undefined) u._k1756t = u.takeNonPlayer ?? null; u.takeNonPlayer = Math.min(u._k1756t ?? 1, came ? 0.15 : 0); }
          else if (u._k1756t !== undefined) { u.takeNonPlayer = u._k1756t; u._k1756t = undefined; }
        }
        // 持ち場の段（4段目）：敵が残る間は、二人討つまで「守った秒」を満たさない（着く＋二人。ほかの段と同じ数え）
        const K = C.k89;
        if (hold && K && C.s?.kind === 'hold' && (C.groups || []).some((g) => g?.units?.some((u) => u.alive && !u.gone && !u.fleeing))) {
          K.ring = Math.min(K.ring || 0, Math.max(10, Math.round(K.dur * 0.5)) * 0.9); K.lone = 0; K.noFoe = false;
          if (out) return false;
        }
        return out;
      };
    }
    // 12/24 13時 クラウド 一宮の持ち主（act bot --mobile 描かず 1302 POSLOG：段4「谷の湧き水で金掘り衆を守る」は 240秒に始まり、本人は西の谷 (-107,17) から
    //   三十五秒かけて坑道の口へ着いた。その間に二つの寄せ（城兵十四・江村の手十六）は坑道の口の味方に呑まれ、本人が口に立った 287〜311秒は二十五m 内に敵0、
    //   討ち取りも1のまま段が済んだ。人も「守れと言われたのに誰も来ない」になる）：寄せの刻は、本人が坑道の口の二十二m 内へ着いた時から数える
    //   （着かないまま三十秒経てば今まで通り数え始める。寄せの数・強さ・刻限は同じ）。?k1224ichaw=0 で前
    if (stage.arrWrap && stage.tick) {
      const tick0 = stage.tick;
      stage.tick = (r, C, m, ctx, el, dt) => {
        if (C._k1224aw == null) { const p = r.player?.u?.pos; if (el >= 30 || (p && Math.hypot(p.x - ADIT_FRONT.x, p.z - ADIT_FRONT.z) < 22)) C._k1224aw = el; }
        C.waveElapsed = C._k1224aw == null ? -1 : el - C._k1224aw;
        const res = tick0(r, C, m, ctx, el, dt);
        //   直しの後の流し 1311 でも、寄せは坑道の口の味方の鉄砲に撃たれて着く前に背を向け（『水を取り返す城兵』が逃げのまま段5 まで残った）、本人の前に敵0 だった
        //   → 寄せが出て四十秒の間は組ごと崩れず、一人ずつも背を向けない（数・強さ・刻限・深手の退きは同じ）
        if (C._k1224aw != null && el - C._k1224aw < 70) for (const g of C.groups || []) {
          if (!g || g._k1224awT == null) { if (g) g._k1224awT = r.t; }
          if (!g || r.t - g._k1224awT > 40) continue;
          g.routed = false; g.noRout = true; g.morale = Math.max(g.morale || 0, 70);
          for (const u of g.units || []) if (u.alive && !u.gone && !u.fleeing && r.army) u.turnBack = Math.max(u.turnBack || 0, r.army.time + 1.5);
        }
        return res;
      };
    }
    // 12/25 06時 クラウド 一宮の持ち主（act bot --mobile 描かず 0617 POSLOG の一戦目：段3「谷の湧き水の番兵を追い払う」は 172秒に始まり、本人は谷の口 (-88,-38) から
    //   二十六秒かけて湧き水へ上ったが、その間に『水の手の番兵』は先に着いた味方に崩され、本人が七m に着いた 193秒には皆逃げ足で、段は本人の討ち取り0のまま 198秒に済んだ
    //   ＝何もしなくても段が進む（kaito 12/06）。段4 の arrWrap と同じく、本人が湧き水の前の二十四m 内へ着くまで（着かないまま三十五秒経てば今まで通り）番兵の組は崩れず、
    //   一人ずつも背を向けない。着いてからは今まで通り（数・強さ・刻限は同じ）。?k1225ichwf=0 で前
    if (stage._o?.arrWater && stage.tick) {
      const tick1 = stage.tick;
      stage.tick = (r, C, m, ctx, el, dt) => {
        const res = tick1(r, C, m, ctx, el, dt);
        if (C._k1225wf == null) { const p = r.player?.u?.pos; if (el >= 35 || (p && Math.hypot(p.x - WATER_FRONT.x, p.z - WATER_FRONT.z) < 24)) C._k1225wf = el; }
        if (C._k1225wf == null && !res) for (const g of C.groups || []) {
          if (!g || !g.count) continue;
          g.routed = false; g.noRout = true; g.morale = Math.max(g.morale || 0, 70);
          for (const u of g.units || []) if (u.alive && !u.gone && !u.fleeing && r.army) u.turnBack = Math.max(u.turnBack || 0, r.army.time + 1.5);
        }
        return res;
      };
    }
    if (stage.kind === 'fight') {
      const start = stage.start, end = stage.end;
      stage.start = (r, C, m, ctx) => {
        start(r, C, m, ctx);
        // 前線の兵が後ろの正勝の旗本へ付き直し、本人だけが谷や門へ出るのを防ぐ。
        C.advanceOrders = [...ctx.friends(r), ctx.aidG].filter((g) => g && g.count).map((g) => [g, g.keepMoveOrder]);
        for (const [g] of C.advanceOrders) g.keepMoveOrder = true;
      };
      stage.end = (r, C, m, ctx) => {
        for (const [g, keepMoveOrder] of C.advanceOrders || []) g.keepMoveOrder = keepMoveOrder;
        // 組頭の生存に関係なく、退く下知が出た残兵は次の段で戦い続けない。
        for (const g of C.groups) withdraw(g);
        end(r, C, m, ctx);
      };
    }
    if (stage.kind === 'hold') {
      // noGroundGuide は画面の案内だけに効く。守備範囲の輪も消し、坑道の口の▼だけを残す。
      const start = stage.start;
      stage.start = (r, C, m, ctx) => { start(r, C, m, ctx); r.unzone('dp'); };
      if (!stage.needIn) {
        // 待機の扱いだけでは共通の采配が味方を攻め出させる。金掘り衆を守る間は持ち場の下知を保つ。
        const begin = stage.start, end = stage.end;
        stage.start = (r, C, m, ctx) => {
          begin(r, C, m, ctx);
          C.waterGuards = [...ctx.friends(r), ctx.aidG].filter((g) => g && g.count).map((g) => [g, g.noAI]);
          for (const [g] of C.waterGuards) g.noAI = true;
        };
        stage.end = (r, C, m, ctx) => {
          for (const [g, noAI] of C.waterGuards || []) g.noAI = noAI;
          end(r, C, m, ctx);
        };
      }
    }
    // 水の手と坑道の口の段：前の段の場所（谷の口）に残った味方の組を、持ち場まで歩かせる。
    // 11/18 クラウド t05 持ち主（描かずの測り）：手勢の先手・二陣が谷の口 (-12,-15) で残りの伏兵と斬り合い続け、
    // 水の手の段の間ずっと本人から六十m 離れ、二百秒の坑道の口で本人の回りが空になっていた。
    // 11/18 夜50-11：西の谷の段（i 2）にも掛けると本人の二十m 内の味方は 5〜14→20〜44人に増えたが、寄せの間に斬り合わず段が 70〜90→105〜124秒に延びた（act 3回）。谷の段には掛けない
    // 11/18 夜50-11：砦から西の谷へ移る間（120〜150秒）、本人だけが先に着き二十m 内の味方が1〜6人だった。谷の段の間だけ味方の組を駆け足（4.6m/秒）にする
    // 谷から水の手へ移る間（200〜210秒）も二十m 内の味方が1〜5人だった。水の手の段（i 3）も同じく駆け足に
    if (i === 2 || i === 3) {
      const start = stage.start, end = stage.end;
      stage.start = (r, C, m, ctx) => { start(r, C, m, ctx); C.dash = [...ctx.friends(r), ctx.aidG].filter((g) => g && g.count && g.speed >= 1.6 && !g.noRun).map((g) => [g, g.speed]); for (const [g] of C.dash) g.speed = Math.max(g.speed, 4.6); };
      stage.end = (r, C, m, ctx) => { for (const [g, sp] of C.dash || []) g.speed = sp; end(r, C, m, ctx); };
    }
    if (i === 3 || i === 4) {
      const start = stage.start, end = stage.end;
      stage.start = (r, C, m, ctx) => { start(r, C, m, ctx); regroup(r, C, ctx, stage.kind === 'hold' ? 'hold' : 'attack'); };
      stage.end = (r, C, m, ctx) => { for (const [g, saved] of C.regroup || []) if (g.onArrive) { g.onArrive = null; Object.assign(g, saved); } end(r, C, m, ctx); };
      // 12/20 05時 クラウド 一宮の持ち主（1220n の act bot --mobile 0505 の322秒★★：寄せ直し中の『蜂須賀の手』十六人が考えの間引き〔qualityAbstract〕のまま
      //   麓の砦の西 (26,-76) に重なり、行き先四十七m のまま進まない。辺りは平らで歩け、柵にも掛からない）：寄せ直しの組が十秒で三m も寄らず、
      //   組の居る所も行き先も画面に見えない時だけ、行き先の周りへ一人ずつ移して（意図した移しの印）元の下知へ戻す。数・強さは同じ。?k1220ichrw=0 で前
      if (!K1220ICHRW_OFF) {
        const tk = stage.tick;
        stage.tick = (r, C, m, ctx, el, dt) => { regroupUnstick(r, C); return tk ? tk(r, C, m, ctx, el, dt) : undefined; };
      }
    }
    if (stage.kind === 'fight' || stage.kind === 'hold') {
      // 場所への到着や入城をこの戦で確認済みなら、遠回りに費やした時間で働きを取り消さない。
      if (i >= 1 && i <= 3) stage.didMission = (r, C) => C.placeReached === true;
      if (i === 6) stage.didMission = (r, C) => C.enteredOgura === true;
      if (i === 8 || i === 10) stage.didMission = (r, C) => (C.nearT || 0) >= 15;
      // 12/30 K1756-106：着いた・そばに居ただけで谷・付け入り・最後の段が済み、0 討ちになった根はここ。敵が残る間は二人討つまで済みにしない
      //   （敵が一人も残らなければ前の決めのまま＝止まらない）。?k1756b6=0 で前
      if (K1756B6 && (i === 2 || i === 6 || i === 10)) {
        const dm = stage.didMission;
        stage.didMission = (r, C) => dm(r, C) && ((r.stats?.kills || 0) - (C._k1756k0 ?? 0) >= 2
          || !(C.groups || []).some((g) => g?.units?.some((u) => u.alive && !u.gone && !u.fleeing)));
      }
      // 討ち終わる前や入城前に、停止・時間切れだけで目標を果たしたことにしない。
      // 金掘り衆も、本人が持ち場を守るまで勝手に失敗させない。
      stage.idleAdvance = false;
      stage.limit = Infinity;
      // 共通の四分・七分の自動送りでも、未到着・未入城の目標を飛ばさない。
      stage.noHardCap = true;
      const tick = stage.tick;
      stage.tick = (r, C, m, ctx, el, dt) => {
        // 軍勢の更新で命が尽きた直後は、共通の討死確定より先にこの判定が来る。
        // 倒れた場所への到着や守備時間で、次の段・開城へ進めない。
        if (!r.player.u.alive || r.player.u.hp <= 0) return false;
        // 持ち場への到着を待つ間は、理由の分からない時間切れで失敗にしない。
        // 自動送りを止めても、岩や塀に残った一組を永久に探させない。
        // 本人が初めて持ち場へ着いてからの時間を数え、後の寄せが出尽くしてから残兵を退かせる。
        // 弓兵を追う・竹束へ退くたびに時計を止めると、十八mの外で戦う人には刻限が来ない。
        // 段そのものは送らず、守備時間と小倉丸への入城は従来の判定を通す。
        if (!stage.needIn) {
          const p = r.player.u.pos;
          // 弓兵を相手に持ち場の手前で戦っても寄せの刻限を始める。
          // 達成に必要な到着距離は下の十八mのまま保つ。
          const near = Math.hypot(p.x - C.at.x, p.z - C.at.z) < (stage.kind === 'hold' ? C.botRadius + 8 : 30);
          // 小倉丸で打って出た敵を持ち場の外まで追った場合も、実際に接敵していれば刻限を始める。
          // 持ち場へ来ず敵も相手にしていない場合は、時間だけで進めない。
          const engaged = (i === 8 || i === 10) && C.pressureSince === undefined && C.groups.some((g) =>
            !g.routed && g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12));
          if ((near || engaged) && C.pressureSince === undefined) C.pressureSince = el;
          if (!C.remnantsRetreated && C.pressureSince !== undefined && el - C.pressureSince >= stage.max && !(C.later?.length || C.waves?.length || C.pend?.length)) {
            C.remnantsRetreated = true;
            C.nudgeT = el;   // 共通の呼び寄せで、今出した退却の下知を攻撃へ戻さない。
            let retreating = false;
            for (const g of C.groups) if (g.count > 2 && !g.routed && g.units.some((u) => u.alive && !u.fleeing)) {
              // 12/05 11時 クラウド一宮：段7 の刻限で『江村の侍大将』が本人と槍を合わせる前に組ごと退き、名0（act bot 585秒の回）→本人が三十五m 内の間は侍大将の組を残す（二十秒後の掃きでは退く）
              if (i === 8 && g.units.some((u) => u.alive && u.type === 'busho' && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 35)) continue;
              withdraw(g);
              retreating = true;
            }
            if (retreating) r.say('足軽', '残る城兵が城の奥へ退いてゆくぞ！', 3);
          }
          // 11/19 06:15 クラウド 持ち主：act bot 482秒の回で谷の段が142秒（ふだん87〜90秒）。退く下知の二十秒後も残る二人以下の組・林の奥の二の手が
          //   段の終わりを止めていた→その時に残る組は数に関わらず退かせる。谷と水の手は本人が持ち場の三十m へ来ずに伏兵を追い回しても、段に入って四十五秒で刻限を始める
          if ((i === 2 || i === 3) && C.pressureSince === undefined && el >= 45) C.pressureSince = el;
          if (C.remnantsRetreated && !C.remnantsSwept && el - C.pressureSince >= stage.max + 20) {
            C.remnantsSwept = true;
            // 先に崩れた組にも門を通る退路を渡す。直進して塀に詰まった敗走兵を残さない。
            for (const g of C.groups) if (g.count && g.units.some((u) => u.alive)) withdraw(g);
          }
        }
        const held = C.inT || 0;
        let done = tick(r, C, m, ctx, el, dt);
        // 12/05 11時 クラウド一宮：段7 は『江村の侍大将』の組が三人を割ると済み、侍大将が生きたまま34秒で次へ進んだ（act bot 508秒の回・名0）→侍大将が生きて立つ間は掃き（刻限＋二十秒）まで済ませない
        if (done && i === 8 && !C.remnantsSwept && el < 150 && C.groups.some((g) => g.units?.some((u) => u.alive && !u.fleeing && u.type === 'busho'))) done = false;
        if (stage.kind === 'hold') {
          // 山道の押し戻しは、その段で前進した場所と出来事を判定する。
          // 坑道の守備半径も重ねると、門まで押し上げた本人が中ほどへ戻るまで終わらない。
          if (stage.needIn) return done;
          // 坑道の前と、その周囲で城兵を押し返している時間を数える。
          // 案内の輪を隠しているため、十四mの境を少し越えただけで守備が止まらないようにする。
          // 遠い城門まで追った時間は含めない（持ち場から門までは約七十四m）。
          const p = r.player.u.pos;
          const inPlace = Math.hypot(p.x - C.at.x, p.z - C.at.z) < C.botRadius + 8;
          C.inT = held + (inPlace ? dt : 0);
          // 持ち場を離れると守備は進まない。共通の広い判定より先に印を戻す。
          if (!inPlace && C.inT < 52 && !C.returnMarked) {
            C.ringArr = false;
            C.returnMarked = true;
            r.marker('dp', C.at, '坑道の口', { h: 3 });
          } else if (inPlace) C.returnMarked = false;
          // 経過時間だけで「守り終えた」と見せない。坑道の前を離れた間は進まない。15分の戦（11/8）：坑道は七十五秒守る
          // 持ち場を離れると守備が止まるため、残り時間も示す。
          const left = C.groups.reduce((n, g) => n + (g.count > 2 && !g.routed && g.units.some((u) => u.alive && !u.fleeing) ? g.count : 0), 0);
          const total = C.nTot || 0;
          // 城兵を退けても守る時間が残る場合、討ち取りだけを表示すると
          // 何を待つ段か分からず、持ち場を離れて守備が止まってしまう。
          const progress = total ? `敵 ${Math.max(0, total - left)}／${total}人` : '';
          r.objProgress('dp', C.inT < 52
            ? `坑道の口で金掘り衆を守れ・あと${Math.ceil(52 - C.inT)}秒${progress ? `・${progress}` : ''}` : progress);
          // 守り終えてから残兵を追っても、敵のいない坑道へ戻る必要はない。
          return done && C.inT >= 52;
        }
        // ①〜③は味方だけが敵を退けても、本人が目標の場所へ着くまで待つ。
        if (i <= 3) {
          // 画面の▼だけでなく、隊と自動操作の目当ても場所に留める。
          C.goal = C.at;
          const p = r.player.u.pos;
          // 加勢まで退け、本人も着いたら済む。敵のいない場所で時間だけ待たせない。
          // 11/19 03:20 クラウド 持ち主：谷の段は伏兵を林の奥まで追った本人が二十m 余り戻るのを待っていた（POSLOG 152秒 (-93,-15)）→谷だけ三十m
          // 到着後に残る敵を追っても、敵のいない持ち場へ戻る必要はない。
          if (Math.hypot(p.x - C.at.x, p.z - C.at.z) < (i === 2 || i === 3 ? 30 : 18)) C.placeReached = true;
          // 味方が先に敵を退けると敵の印が消える。本人がまだ着いていなければ持ち場を示す。
          C.placePending = done && !C.placeReached;
          if (C.placePending && !C.placeMarked) {
            C.placeMarked = true;
            r.marker('dp', C.at, i === 1 ? '麓の砦' : i === 2 ? '西の谷' : '湧き水', { h: 3 });
          }
          // 12/25 07時 クラウド 一宮の持ち主（K1497「走っただけで達成にしない」：act bot --mobile 0706 の二戦目で ①〜③ の段が本人の討ち 0 のまま済んだ＝
          //   駆け足の味方が先に討ち尽くし、本人は持ち場へ歩いて着いただけ）：持ち場に着いても、この段で本人がまだ二人討っていなければ、一度だけ
          //   残りの城兵（侍一・足軽五）が本人を狙って二十〜三十m の見えない所から討って出る。本人から八m より遠い間は味方の槍に崩れにくい（谷の伏兵と同じ受け十二倍）。?k1225ichmn=0 で前
          if (!K1225ICHMN_OFF) {
            for (const g of C.groups) if (g && (g._k1225mn || MN_NAMES.test(g.name || ''))) {
              g._k1225mn = true;
              const c = g.count && !g.routed ? g.center() : null;
              g.defMult = c && Math.hypot(p.x - c.x, p.z - c.z) > 8 ? 12 : 1;
              // 12/25 17時 同じ持ち主（直しの後の act bot 1724：『谷の奥の伏兵 二の手』が本人の四十m 先で味方の矢に二人を失い、共通の「四人より少ない組は気十五」で
              //   本人に届く前に崩れた）：出て四十秒の間、本人から八m より遠い間はその締めに掛けない（組み立ての間と同じ印・人が尽きれば外す）。?k1225ichmn2=0 で前
              if (!K1225ICHMN2_OFF) { if (g._k1225mnT == null) g._k1225mnT = r.t; g._dpFill = !!(c && g.count && r.t - g._k1225mnT < 40 && Math.hypot(p.x - c.x, p.z - c.z) > 8); }
            }
            if (done && C.placeReached === true && !C._k1225mn && (r.stats?.kills || 0) - (C.k0 || 0) < 2) {
              C._k1225mn = true;
              // 谷の中で見つからない時は、その段の初めの寄せの出所（十五m より先）から出す
              const from = mnSpot(r, p) || (C.specs || []).map((q) => q?.from).find((q) => q && Math.hypot(q.x - p.x, q.z - p.z) > 15) || null;
              if (from) {
                const nm = MN_LIST[i - 1];
                C.later.push({ t: 0, say: ['足軽', nm[1]], foes: () => [{ name: nm[0], from, list: [uS(1), uA(5)], mass: 0, hunt: true, width: 4 }] });
                // 12/25 17時 同じ持ち主（act bot --mobile 1709 の三戦とも段2『西の谷』が本人の討0〜1：本人が谷へ着くのは段の八十秒すぎで、
                //   段の刻限〔pressureSince＋max〕が既に過ぎており、出たばかりの『谷の奥の伏兵 二の手』が一コマ後に退きの下知〔withdraw〕を受け、
                //   本人の四十m 先から城へ歩き去って段が済んでいた）：残りの城兵を出した時に段の刻限を出した時から数え直す（数・強さは同じ）。?k1225ichmn2=0 で前
                if (!K1225ICHMN2_OFF) { C.pressureSince = el; C.remnantsRetreated = false; C.remnantsSwept = false; }
                return false;
              }
            }
          }
          return done && C.placeReached === true;
        }
        return done;
      };
    }
    // 12/25 17時 クラウド 一宮の持ち主（K1497：act bot --mobile 1729 の二戦目、段10「本丸の口で、水を求めて打って出た城兵を押し返す」が六十秒・本人の討0 で済んだ＝
    //   気の低い（四十）城兵十四人を本丸の口の味方が先に崩し、本人は口に十五秒立っただけ）：谷の残りの城兵と同じく、この段の組は本人から八m より遠い間は
    //   味方の刃に崩れにくくする（受け十二倍。本人の太刀・数・寄せ・刻限は同じ）。?k1225ich10=0 で前
    if (i === 10 && !/[?&]k1225ich10=0(&|$)/.test(globalThis.location?.search || '') && stage.tick) {
      const tk10 = stage.tick;
      stage.tick = (r, C, m, ctx, el, dt) => {
        const p = r.player?.u?.pos;
        if (p) for (const g of C.groups || []) if (g && g.count && !g.routed) { const c = g.center(); g.defMult = Math.hypot(p.x - c.x, p.z - c.z) > 8 ? 12 : 1; }
        return tk10(r, C, m, ctx, el, dt);
      };
      const end10 = stage.end;
      stage.end = (r, C, ...a) => { for (const g of C.groups || []) if (g && g.defMult === 12) g.defMult = 1; return end10 ? end10(r, C, ...a) : undefined; };
    }
    // 12/25 21時 クラウド 一宮の持ち主（K1497「チェックマークが頻繁に現れると簡単すぎる」：act bot 2118 で 416・443・461・525秒と〔済〕が百十秒に四つ続いた）：
    //   取り返しの段（江村の手）は勝っても〔済〕を出さず、黙って本丸の口の札へ替える（共通の quietWin・数と強さは同じ）。?k1225ich20=0 で前
    if (i === 8 && !K1225ICH20_OFF) stage.quietWin = true;
    if (i === 2 || i === 6) {
      const end = stage.end;
      // 次の段が味方へ下知を出す前に、付け添えの下知を解く。
      stage.end = (r, C, m, ctx) => { releaseEscort(r.flags); end(r, C, m, ctx); };
    }
    // K1226AR（12/26 試し遊び j の2・kaito 12/06「任務は本人がやらないと進まない」）：斬り合いの段と坑道の口の守りは、場に着く・立つだけで
    //   済んでいた（討0・一振りもせず①〜⑧）。⑧の真田丸・根白坂と同じ本人の手（b_depth.js の needHand：討つ・当てる・弓鉄砲。手の届く敵が
    //   十二m 内に居なければ一振り）まで済みにしない。ほかの条件がそろい手だけがまだの間は共通の知らせ（need_cue.js）。止まって二十秒の本人が、
    //   段の敵が尽きた場では残る敵を指し（k1226_teki.js）、戦場に敵が一人も居ない時だけ印まで自分の足で歩いて済む。手だけがまだの間は段の済みを返さない＝待つだけで、七分の打ち切りの負けは新しく作らない（八尾若江と同じ）。?k1226aruku=0 で前
    if (K1756LK && stage.end) { const endS = stage.end; stage.end = (r, C, ...a) => { for (const g of C._danS || []) g.noSleepFar = false; return endS(r, C, ...a); }; }
    if (!K1226AR_OFF && (stage.kind === 'fight' || stage.kind === 'hold') && stage.tick) {
      stage.needHand = t05_ichinomiya;
      const tickA = stage.tick;
      stage.tick = (r, C, m, ctx, el, dt) => {
        // 12/31 K1756-106 kyou7：布陣の備を置く席空け（fujin_place.js freeRoom → real_focus.js sleepFarFor）が、出て一秒の段の敵を十二人のうち九人眠らせていた
        //   （山道を下りる城兵が三人で着く・味方に討たれて〇人になる）。席の空け（depth_reserve.js pruneFar）も同じ。段の間だけ両方の外さない印を付ける。?k1756lk=0 で前
        if (K1756LK && C._danN !== C.groups?.length) { C._danN = C.groups?.length; r.flags.danGs = C.groups; r._pfScripted = null; for (const g of C.groups || []) if (g && !g.noSleepFar) { g.noSleepFar = true; (C._danS ||= []).push(g); } }
        const key = 'ich' + (r.flags.dp?.i ?? 0) + ':' + (C.back || 0);
        if (r.ncWalked === key) C.hand = true;
        const done = tickA(r, C, m, ctx, el, dt);
        const wait = !!done && C.hand === false;
        if (wait) needMe(r, key, C.at, '持ち場', null, !!(C.later?.length || C.pend?.length))?.push(...nokoriTeki(r, C.groups));
        return done && !wait;
      };
    }
    return stage;
  });
}

// 12/23 23時 クラウド 一宮の持ち主（21時の【次】：act bot 2201〜2224 の十戦中一つ〔752〕で段8「本丸の口で、水を求めて打って出た城兵を押し返す」が
//   二百四十五秒かかり本人の討0＝二の手『明神丸から下りた城兵』の出所 (-8,108) は本丸の塀〔z 110〕と小倉丸の塀〔z 106〕に挟まれた帯で、
//   小倉丸の内の本人へまっすぐ寄ると小倉丸の北の塀に当たって止まった。小倉丸の口〔(-16,106)・幅4.4〕は x が三m ずれると通れない）：
//   この段の間だけ、城方の徒歩の者は小倉丸の塀を挟む時、小倉丸の北の口をたどって回る（共通の doorVia・前の doorVia はそのまま後ろに）。?k1223ichog=0 で前
const OG_DOOR_OFF = /[?&]k1223ichog=0(&|$)/.test(globalThis.location?.search || '');
function ogDoor(rt, u, to) {
  const P = rt.player?.u;
  if (!P || u.team === P.team || !to) return null;
  const inO = (p) => p.x > -32 && p.x < 0 && p.z > 90 && p.z < 106, a = u.pos, ua = inO(a);
  if (ua === inO(to)) return null;
  if (ua) return to.z > 104 && to.x > -40 && to.x < 4 ? (Math.abs(a.x + 16) > 1.6 || a.z < 103.5 ? { x: -16, z: 104 } : { x: -16, z: 108.5 }) : null;
  if (a.z > 104 && a.z < 111 && a.x > -40 && a.x < 4) return Math.abs(a.x + 16) > 1.6 ? { x: -16, z: 108 } : { x: -16, z: 103 };
  return null;
}
function ogDoorStage(stage) {
  if (OG_DOOR_OFF) return stage;
  const start = stage.start, end = stage.end;
  stage.start = (r, ...a) => {
    start(r, ...a);
    if (!r.army) return;
    const prev = r.army.doorVia;
    r.army._ogPrev = prev; r.army._ogOn = true;
    r.army.doorVia = (u, to) => ogDoor(r, u, to) || (prev ? prev(u, to) : null);
  };
  stage.end = (r, ...a) => {
    if (r.army?._ogOn) { r.army.doorVia = r.army._ogPrev; r.army._ogPrev = null; r.army._ogOn = false; }
    end(r, ...a);
  };
  return stage;
}

// 持ち場から四十m より遠い味方の組は、狙いを捨てて持ち場まで歩き、着いたら元の下知（攻める・守る）へ戻る
function regroupUnstick(rt, C) {
  if ((C._rwT ?? -1) > rt.t) return;
  C._rwT = rt.t + 1;
  for (const [g] of C.regroup || []) {
    if (!g.onArrive || !g.dest || !g.count || g.routed) continue;
    const c = g.center(), d = Math.hypot(c.x - g.dest.x, c.z - g.dest.z), P = g._rw || (g._rw = { d, t: rt.t });
    if (d < P.d - 3) { P.d = d; P.t = rt.t; continue; }
    // 12/24 12時 クラウド 一宮の持ち主（act bot --mobile 1238 の256秒★★：寄せ直しの『蜂須賀の手』十六人が麓の砦の西 (31,-78) で号令 move・行き先三十七m のまま
    //   一点に重なって止まった。組が画面に見えていたので下の見えない所の移しは掛からず、寄せ直しの move が解けなかった）：
    //   十五秒進まず組か行き先が見えている時は、移さずに寄せ直しをやめ、今いる所を持ち場に元の下知（攻める・守る）へ戻す（散って近くの敵と斬り合う。数・強さは同じ）。?k1224ichrs=0 で前
    if (!K1224ICHRS_OFF && rt.t - P.t >= 15 && rt.camera && (seenSpot(rt, c.x, c.z, 14) || seenSpot(rt, g.dest.x, g.dest.z, 14))) { const f = g.onArrive; g.onArrive = null; f(g); g.anchor = { x: c.x, z: c.z }; g._rw = null; continue; }
    if (rt.t - P.t < 10 || !rt.camera || seenSpot(rt, c.x, c.z, 14) || seenSpot(rt, g.dest.x, g.dest.z, 14)) continue;
    let k = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.downed || u.atk) continue;
      const nx = g.dest.x + (k % 4 - 1.5) * 2.2, nz = g.dest.z + ((k / 4 | 0) - 1.5) * 2.2; k++;
      if (!rt.world.walkable(nx, nz)) continue;
      u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u._cpx = nx; u._cpz = nz; u.warpedOnce = true;
      if (u.mesh) { u.mesh.position.x = nx; u.mesh.position.z = nz; } if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
    }
    const f = g.onArrive; g.onArrive = null; f(g); g._rw = null;
  }
}
function regroup(rt, C, ctx, order) {
  C.regroup = [];
  for (const g of [...ctx.friends(rt), ctx.aidG]) {
    if (!g?.count || g.routed || !g.anchor) continue;
    const c = g.center(), dest = { x: g.anchor.x, z: g.anchor.z };
    if (Math.hypot(c.x - dest.x, c.z - dest.z) < 40) continue;
    const saved = { noAI: g.noAI, aggro: g.aggro, fire: g.fire, order, dest: null, arriveRadius: g.arriveRadius };
    C.regroup.push([g, saved]);
    g.anchor = { x: c.x, z: c.z }; g.dest = dest; g.order = 'move';
    // 12/20 04時 クラウド 一宮の持ち主（act bot --mobile 0418 の266秒★★・23時 277秒・01時の【次】③：『蜂須賀の手』十四人が麓の砦の西 (30,-78) で
    //   号令 move・行き先0m のまま一点に重なって止まった＝持ち場が砦の柵・小屋の際に掛かり、三・五m 内に六割が着けず「着いた」にならない）：
    //   寄せ直しの着きは八m 内で数える（着けば元の下知へ戻り散る。数・強さは同じ）。?k1220ichrg=0 で前
    if (!K1220ICHRG_OFF) g.arriveRadius = Math.max(g.arriveRadius ?? 3.5, 8);
    g.noAI = true; g.aggro = 4; g.fire = false;
    g.onArrive = (group) => { Object.assign(group, saved); group.anchor = dest; };
    for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
  }
}

// 11/19 08:10 クラウド 持ち主（⑥ 110秒・390秒の写真＝谷の道と搦手の門の前に本人ひとり。act bot の数え：谷の段の後半 本人十m 内の味方1〜10・
//   付け入りは0〜3で敵36〜73）：付け入り（step 5）の間だけ、一番近い味方の組を本人の七m 後ろ（敵と反対の側）へ付けて一緒に押し上げる。
//   組は斬り合いをやめない。段が替われば元の下知へ戻す。谷の段にも付けると、組が林へ寄らず伏兵が出ないまま段が 130秒を超えた（act bot 二戦）ので付けない
function releaseEscort(F) {
  const E = F.escort;
  if (!E) return;
  if (E.g.count && !E.g.routed) Object.assign(E.g, E.saved);
  escortRun(E.g, null);
  F.escort = null;
}
function escortTick(rt) {
  const F = rt.flags;
  if ((F.escortT ?? -1) > rt.t) return;
  F.escortT = rt.t + 1;
  // 谷の段は、前は林の伏兵が皆 討って出た後だけ付けた（潜む間に付けると組が林へ寄らず伏兵が出なかった）。
  // 11/21 04:20：林は本人が谷の口に着けば出る（lurkTick 三十m）ので、潜む間から付ける（110秒の写真＝谷道の真ん中に本人ひとり）
  const valley = F.step === 1 && F.dp?.cur?.groups?.length;
  const on = (F.step === 5 || valley) && !F.ending && rt.player?.u?.alive;
  const E = F.escort;
  if (!on || (E && (!E.g.count || E.g.routed || E.step !== F.step))) {
    releaseEscort(F);
    if (!on) return;
  }
  const p = rt.player.u.pos;
  if (!F.escort) {
    let best = null, bd = 1e9;
    for (const g of F.allies) {
      if (!g?.count || g.routed || g.count < 5 || (F.step === 5 && g === F.allies[2] && F.coverControlled)) continue;
      const c = g.center(), d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bd) { bd = d; best = g; }
    }
    if (!best) return;
    F.escort = { g: best, step: F.step, saved: { order: best.order, aggro: best.aggro, seekRange: best.seekRange, noAI: best.noAI, dest: null, onArrive: null } };
  }
  const g = F.escort.g;
  // 後ろ＝本人から一番近い敵（四十m 内）と反対の側。敵がいなければ段の行き先と反対の側
  let fx = 0, fz = 0, fd = 40 * 40;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === 0 || o.fleeing || o.noTarget || o.isStruct || o.civ) continue;
    const d = (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2;
    if (d < fd) { fd = d; fx = o.pos.x; fz = o.pos.z; }
  }
  if (fd >= 40 * 40) { const at = F.dp?.cur?.at; if (!at) return; fx = at.x; fz = at.z; }
  let dx = fx - p.x, dz = fz - p.z; const len = Math.hypot(dx, dz);
  if (len < 1) return;
  dx /= len; dz /= len;
  const want = { x: p.x - dx * 7, z: p.z - dz * 7 };
  g.order = 'attack'; g.noAI = false; g.dest = null; g.onArrive = null; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = g.aggro;
  escortRun(g, p);
  if (!g.anchor || Math.hypot(g.anchor.x - want.x, g.anchor.z - want.z) > 3) { g.anchor = want; g.facing = Math.atan2(dx, dz); }
}

// 11/21 04:10 クラウド 持ち主（11/19 08:42 の残り「付けた組は谷の奥へ駆けた本人から二十〜四十m 遅れる」）：
//   本人は五・七m/秒で駆けるのに、兵は甲冑の足の上限五・二m/秒で、開いた差が縮まらない。戸次川（b_t06_hetsugi.js catchUp）と同じく、
//   付けた組のうち本人から十四m より遅れた者だけ、追いつくまで上限を六・二（二十八m より遠ければ七・〇）m/秒へ上げる。外す時に戻す
function escortRun(g, p) {
  for (const u of g.units) {
    if (!u.alive || u.mounted) continue;
    const d = p ? Math.hypot(u.pos.x - p.x, u.pos.z - p.z) : 0;
    u._catchRun = d > 28 ? 7.0 : d > 14 ? 6.2 : 0;
    if (u._catchRun) { if (!u._escRun) { u._escRun = true; u._escRun0 = u.run; } u.run = Math.max(u._escRun0 || 0, 5.4, u._catchRun); }
    else if (u._escRun) { u.run = u._escRun0; u._escRun = false; }
  }
}

// 潜む敵：段の始めは潜んだ所に留め、本人か味方の組が近づくか、時が過ぎてから討って出る（update の lurkTick）
const K1226ICHBN_OFF = typeof location !== 'undefined' && /[?&]k1226ichbn=0(&|$)/.test(location.search);
const K1226ICHGK_OFF = typeof location !== 'undefined' && /[?&]k1226ichgk=0(&|$)/.test(location.search);
const K1226ICHFK_OFF = typeof location !== 'undefined' && /[?&]k1226ichfk=0(&|$)/.test(location.search);
const K1226ICHFT_OFF = typeof location !== 'undefined' && /[?&]k1226ichft=0(&|$)/.test(location.search);
const K1226ICHWS_OFF = typeof location !== 'undefined' && /[?&]k1226ichws=0(&|$)/.test(location.search);
const K1226ICHGM_OFF = typeof location !== 'undefined' && /[?&]k1226ichgm=0(&|$)/.test(location.search);
const K1226ICHTP_OFF = typeof location !== 'undefined' && /[?&]k1226ichtp=0(&|$)/.test(location.search);
const K1225ICHLK_OFF = typeof location !== 'undefined' && /[?&]k1225ichlk=0(&|$)/.test(location.search);
// 12/31 K1756-106 kyou7（3段目「湧き水の番兵」の 0 討ちの根）：共通の隠し（spawn_hide.js）が番兵を城の斜面 (-62,98) へ移した後に、ここがその場を潜む持ち場と覚え、
//   湧き水へ歩く下知も毎コマ hold で消していた＝本人が着いても番兵は七十m 先に潜んだまま。書いた持ち場（spec.from）を覚えさせ、着くまで歩かせる（数・強さは同じ）。?k1756lk=0 で前
const K1756LK = !(typeof location !== 'undefined' && /[?&]k1756lk=0(&|$)/.test(location.search));
// 12/31 同：番兵は前の段の終わりに先に立つ。湧き水が本人から八十m より遠く画面の外なら（K1228 の決まりの内）、共通の隠しで城の裏へ移さず書いた所に立てる（popOk）。近い・見えている時は前の通り
const banPop = (rt) => { const p = rt?.player?.u?.pos, x = WATER.x + 4, z = WATER.z + 6; return K1756LK && p && Math.hypot(x - p.x, z - p.z) > 80 && !seenSpot(rt, x, z, 14) ? { popOk: true } : {}; };
function lurkPost(C, g, c) {
  const q = K1756LK && (C.specs || []).find((s) => s?.from && s.name === g.name)?.from;
  return q && Math.hypot(q.x - c.x, q.z - c.z) > 15 ? { x: q.x, z: q.z } : null;
}
function lurk(C, aggro, rt) {
  // 12/25 22時 クラウド 一宮の持ち主（act bot --mobile 2244 POSLOG：段2 の『西の林の伏兵』『東の林の伏兵』が出て八秒で 4→0・2→0 人＝本人から百五十m 先の林に潜む間に、
  //   上限の空け（depth_reserve.js の pruneFar・本人から百m より先の名無しを外す）で遠い順に外され、谷へ着いた本人の前に伏兵が一人もいなかった）：
  //   潜む組を筋書きの組の印（rt.flags の配列＝scriptedGroups）に入れて空けに掛けない（画面の外の遠い兵を外さないだけ。数・強さ・置き場は同じ）。?k1225ichlk=0 で前
  if (!K1225ICHLK_OFF && rt) rt.flags.lurkGs = C.groups.slice();
  // 潜む間は身を低く屈める（斜面に二十人が横一列に突っ立ったまま動かなかった。11/8 critic60 一3）。討って出る時に立つ
  for (const g of C.groups) { const c = g.center(); const to = lurkPost(C, g, c); g._hideWalk = to ? null : g._hideWalk; g.order = to ? 'move' : 'hold'; g._lurkGo = to; if (to) g.dest = { ...to }; g.anchor = to ? { ...to } : { x: c.x, z: c.z }; g._lurkAt = to ? { ...to } : K1756LK ? { x: c.x, z: c.z } : g.anchor; g._lurkAI = g.noAI; g.noAI = true; g.aggro = aggro; g._lurk = true; if (!to) for (const u of g.units) if (u.type !== 'busho') u._crouch = true; }
}
function lurkTick(rt) {
  const C = rt.flags.dp?.cur;
  if (!C || !C.groups) return;
  const p = rt.player.u.pos;
  for (const g of C.groups) {
    // 11/18 22:30 クラウド 持ち主：味方が先に林へ着いて伏兵が出ると、本人がまだ六十m の外で狙いが付かず、段2 の討ち取り0（act bot 四戦に一戦）。
    //   出た後に本人が六十m 内へ来たら本人を狙い直す。本人を狙う伏兵は本人から八m より遠い間だけ味方の槍に崩れにくい（受け十二倍・押し返す段と同じ）
    // 12/26 02時 クラウド 一宮の持ち主（01時の残り：act bot 0115・0125 で段2 の伏兵が出ても本人の討ちは 0〜1＝本人の四十m 内に味方が四十〜六十いて先に討つ）：
    //   林を出た伏兵・湧き水の番兵は、本人でない者からの傷を二割に（後から立つ者にも〇・五秒ごとに掛ける。数・強さ・本人の刃は同じ・共通の takeNonPlayer）。?k1226ichtp=0 で前
    if (!K1226ICHTP_OFF && !g._lurk && g.count && !(g._k1226tpT > rt.t) && /伏兵|番兵/.test(g.name || '')) { g._k1226tpT = rt.t + 0.5; for (const u of g.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.2; }
    if (!g._lurk && g.count && !g.routed && !g.fleeing && !g.retreating && /伏兵/.test(g.name || '')) {
      const c = g.center(), d = c ? Math.hypot(p.x - c.x, p.z - c.z) : 1e9;
      if (!g.focus && d < 60 && g.order === 'attack') { g.focus = rt.player.u; g.focusMeFirst = true; g.focusMeRange = 60; }
      g.defMult = g.focus === rt.player.u && d > 8 ? 12 : 1;
      continue;
    }
    // 退く下知が出た組を、潜伏解除の処理で再び攻撃へ戻さない。
    if (!g._lurk || !g.count || g.routed) continue;
    const c = g.center();
    // 11/21 04:20 クラウド 持ち主：谷の口の印 (-70,-18) から両脇の林までは二十六〜二十八m で、本人が印に立っても二十二m では林が出なかった。
    //   谷の段の付け添え（潜む間から本人の後ろに組を付ける）で、味方の組が林へ寄らなくても、本人が谷の口に着けば左右から襲う＝三十m
    // 12/26 02時 同（act bot 0255：本人が谷の奥 (-108,-20) で東の伏兵と斬り合う間、西の林の伏兵は本人から四十三m・味方も二十八m に寄らず、段の終わりまで林に潜んだまま＝左右から襲わない）：
    //   林の伏兵は本人が四十五m 内に来れば討って出る（番兵は三十m のまま）。?k1226ichtp=0 で前
    let near = Math.hypot(p.x - c.x, p.z - c.z) < (!K1226ICHTP_OFF && /伏兵/.test(g.name || '') ? 45 : 30);
    if (!near) for (const friend of rt.flags.allies) {
      if (!friend?.count || friend.routed) continue;
      const f = friend.center();
      if (Math.hypot(f.x - c.x, f.z - c.z) < 28) { near = true; break; }
    }
    // 12/25 22時 クラウド 一宮の持ち主（K1497：act bot --mobile 2223・2227 の五戦で段2『西の谷』の本人の討ち 0・0・1・0・2。
    //   駆け足〔4.6m/秒〕の味方が砦から谷まで百五十m を本人〔3m/秒〕より二十秒ほど先に着き、林の伏兵は味方が二十八m に来ただけで出て
    //   本人が着く前に討たれていた＝本人は谷へ走っただけ）：味方が寄っても、本人が伏兵から七十m 内に来るまでは林に潜んだままにする
    //   （出れば六十m 内で本人を狙う・受け十二倍は前のまま。数・強さ・置き場は同じ）。?k1225ichlk=0 で前
    if (near && !K1225ICHLK_OFF && /伏兵/.test(g.name || '') && Math.hypot(p.x - c.x, p.z - c.z) > 70) near = false;
    // 12/26 00時 クラウド 一宮の持ち主（act bot --mobile 2344 の一戦目：段3『水の手』が44秒で本人の討ち 0＝谷と同じく駆け足の味方が先に湧き水へ着き、
    //   番兵が味方の二十八m で出て本人が着く前に討たれた）：湧き水の番兵も、本人が七十m 内に来るまで脇に潜ませ、出る時は六十m 内の本人を狙う。?k1226ichbn=0 で前
    if (near && !K1226ICHBN_OFF && /番兵/.test(g.name || '') && Math.hypot(p.x - c.x, p.z - c.z) > 70) near = false;
    // 共通の采配と段の呼び寄せより、林に潜む下知を優先する。
    // 時間だけで林を出ると、寄せ手が谷へ着く前に伏兵が丸見えになる。
    // 本人か味方の組が実際に近づくまで、潜む下知を保つ。
    // 移された所から持ち場へ歩く間（着いたら屈んで潜む）
    if (K1756LK && !near && !g._lurkGo && Math.hypot(g._lurkAt.x - c.x, g._lurkAt.z - c.z) > 15) { g._lurkGo = { x: g._lurkAt.x, z: g._lurkAt.z }; g._hideWalk = null; for (const u of g.units) u._crouch = false; }
    if (!near && g._lurkGo) {
      if (Math.hypot(g._lurkGo.x - c.x, g._lurkGo.z - c.z) > 8) { g.order = 'move'; if (!g.dest || Math.hypot(g.dest.x - g._lurkGo.x, g.dest.z - g._lurkGo.z) > 1) g.dest = { ...g._lurkGo }; continue; }
      g._lurkGo = null; g.dest = null; for (const u of g.units) if (u.type !== 'busho') u._crouch = true;
    }
    if (!near) { g.order = 'hold'; g.anchor = g._lurkAt; continue; }
    for (const u of g.units) u._crouch = false;
    g.noAI = g._lurkAI; g._lurk = false; g.order = 'attack'; g.anchor = { x: C.at.x, z: C.at.z }; g.seekRange = 60; g.aggro = 14;
    // 11/18 22:05 クラウド 持ち主：駆け足の味方が先に林へ着き、伏兵を本人の前に討ち尽くした（act bot 谷の段 48秒・本人の討ち取り0）。
    // 伏兵は寄せ手の頭（本人）を狙って林を出る。六十m 内なら味方の間を抜けて本人へ（坑道の口・押し返すと同じ）
    if ((/伏兵/.test(g.name || '') || (!K1226ICHBN_OFF && /番兵/.test(g.name || ''))) && Math.hypot(p.x - c.x, p.z - c.z) < 60) { g.focus = rt.player.u; g.focusMeFirst = true; g.focusMeRange = 60; }
    if (/伏兵/.test(g.name || '') && !C.lurkSaid) { C.lurkSaid = true; rt.say('足軽', '林から伏兵じゃ！左右から来るぞ！', 3); }
    rt.army.play('eshout', c, 1.4);
  }
}
// ⑤：門の守りを崩しても、本人が搦手の門をくぐって小倉丸へ入るまで済まない（前は門の外の坂で勝ちになった。11/6 critic60 三2）
// 11/28 21:25 UTC クラウド 一宮の持ち主（K582）：act bot --mobile 538秒の回、466秒に「蜂須賀の手」14人が小倉丸の西南の塀の角の外 (-33,88) で
//   塀の内の城兵（二十四m 先）を狙ったまま一点に重なって止まった（★★）。羽柴の味方の組が小倉丸の塀の外五m 内で八秒に一m も動かなければ、
//   付け入り（intoOgura）と同じ門を通る道で小倉丸の内へ回す（着いたら元の下知。敵・段・数は同じ）
// 11/30 K659（stall_kick 係 iMac）：秀長の旗本・正勝の旗本を、上限 250 を越える間だけ百m 外で十二人まで減らす（携帯だけ・takatoMemCap の三秒ごとに一度）
function t05CampCap(rt) {
  const F = rt.flags, P = rt.player?.u, cam = rt.camera?.position;
  if (!P || !rt.army) return;
  let over = -250; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const far = (p) => Math.hypot(p.x - P.pos.x, p.z - P.pos.z) > 100 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 100);
  //   11/30 23:40 UTC stall_kick 係 Mac（K659・段5 の入り 326秒 259：逃げ散った城方の新手 十一人が百五十m 先に残っていた）：
  //   逃げ散った敵の組の名の無い兵は、本人とカメラから百五十m 外なら先に外す（逃げ去った者で、もう戦わない）
  for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (g.team === 0 || !g.routed || !g.units) continue;
    for (const u of g.units) {
      if (over <= 0) break;
      if (!u.alive || u.gone || u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || u.invuln || u.mustLive || u.type === 'busho') continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 150 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 150)) { try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
    }
  }
  for (const g of [F.masakatsu, F.honjin]) {
    if (over <= 0 || !g || !g.units) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    if (us.some((u) => u.atk || u.target || !far(u.pos))) continue;
    const cut = us.filter((u) => !(u.name || u.mounted || u.stdHeld || u.isStandard || u.keep || u.invuln || u.type === 'busho')).reverse();
    //   11/30 23:20 UTC stall_kick 係 Mac（K659・一コマごとの数えで段4 の入り 284秒 262：秀長の旗本は本人から二百五十m 先で十二人のまま）：
    //   誰もが本人とカメラから二百m 外の時は六人まで（秀長・旗・馬は残す）
    const lo = us.every((u) => Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 200 && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 200)) ? 6 : 12;
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
}
const EMG_OFF = /[?&]k1224ichemg=0(&|$)/.test(globalThis.location?.search || '');
const CF45_OFF = /[?&]k1224ichcf=0(&|$)/.test(globalThis.location?.search || '');
const CF25_OFF = /[?&]k1225ichcf=0(&|$)/.test(globalThis.location?.search || '');
const CAP_OFF = /[?&]k1225ichcap=0(&|$)/.test(globalThis.location?.search || '');
function cagedFleers(rt) {
  // 12/05 14時 クラウド 一宮の持ち主（本物らしさ）：段6〜8 の描かずの数えで、崩れた『櫓門の守り』の鉄砲・弓三人が搦手の門の櫓の上 (-16,88.7)、
  //   『搦手の西の櫓の守り』の一人が (-28,93) で、逃げ足のまま二百秒その場で走り続けていた（櫓の欄干に囲まれ、共通の横へ振る手でも出られない）。
  //   本人は門をくぐる度に頭の上で足踏みを見る。崩れた組の名の無い兵が逃げ足で八秒に一m も動かなければ、その場で得物を捨てて降る（共通の降参＝膝をつき、見ている間は連れ去らない）
  const F = rt.flags, A = rt.army;
  if (!A || !(F.step >= 5) || (F._cfT ?? -1) > rt.t) return;
  F._cfT = rt.t + 1;
  const W = F._cfAt || (F._cfAt = new Map()), FL = F._cfFl || (F._cfFl = new Map());
  // 12/24 07時 クラウド 一宮の持ち主（act bot --mobile 描かず 0746・0752 の四戦：退いた城将の江村親俊〔名・討たれず・馬〕が退き道の終い＝本丸の北の口の内 (-16,114) で
  //   逃げ足のまま三百五十〜三百六十秒立ち続け、逆寄せの斬り合いの間も本人の三〜十m で馬上の足踏みを見せていた。共通の外し〔leaveField〕は画面の外かつ四十五m 先だけで、
  //   本丸の内で戦う本人からは届かない）：逃げ足で六秒動かなければ（口の内・小倉丸の内の (-22,91) でも止まった）狙いから外し（noTarget）、画面の外に出た時か二十m 先の時に本丸の奥へ入った（外す）とする。?k1224ichemg=0 で前
  if (!EMG_OFF) for (const u of A.units) {
    if (u.name !== '江村親俊' || !u.alive || u.gone || !u.fleeing) continue;
    const EW = F._emgW || (F._emgW = new Map()), w = EW.get(u) || (EW.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }), EW.get(u));
    if (Math.hypot(u.pos.x - w.x, u.pos.z - w.z) > 1) { w.x = u.pos.x; w.z = u.pos.z; w.t = rt.t; continue; }
    if (rt.t - w.t < 6) continue;
    u.noTarget = true; u.target = null;
    if (u.offscreen || (u.camD ?? 0) > 20) { u.fleeing = false; try { A.despawn(u); } catch (e) { /* そのまま */ } }
  }
  for (const u of A.units) {
    // 櫓の守りの組は兵の考え（thinkBody）が回らず、共通の降参の連れ去り（moraleThink）が来ない＝膝をついたまま残った（描かずの数え）。同じ決まりでここから連れ去る
    if (u._cfSur && u.alive && !u.gone) {
      const now = A.time;
      // 12/25 17時 クラウド 一宮の持ち主（12/25 kaito の全アカウントの一番の禁止「映っている兵が近づくと消えるのは一切禁止」）：降った城兵を
      //   二十秒たてば見ている前でも連れ去っていた（本丸の内で本人の十五〜二十五m に膝をついた者が目の前で消える）。見ている間（画面の中・六十m 内）は連れ去らない。?k1225ichcap=0 で前
      if (now > u.surrender && !((CAP_OFF ? now < u.surrender + 20 : true) && A.corpseInView?.(u))) { u.evacuatedWound = true; u.gone = true; u.captured = true; A.corpseAt(u, -1); A.scene.remove(u.mesh); const i = A.dead.indexOf(u); if (i >= 0) A.dead.splice(i, 1); }
      continue;
    }
    if ((!u.fleeing || !u.alive || u.gone) && FL.has(u)) FL.delete(u);
    if (!u.alive || u.gone || u.team === A.playerUnit?.team || !u.fleeing || !u.group?.routed || u.surrender || u.name || u.type === 'busho' || u.mounted || u.invuln || u.keep) { W.delete(u); continue; }
    const w = W.get(u);
    // 12/24 23時 クラウド 一宮の持ち主（act bot 2325 の POSLOG：小倉丸を取った後 448〜832秒、本人の二十五m 内に崩れた城兵が三十人前後
    //   〔江村親俊の旗本8・櫓門の守り3・小倉丸の加勢3 ほか〕逃げ足のまま居続けた＝城の塀の内で逃げ場が無く、動いてはいるので八秒の止まりの決まりに掛からない）：
    //   逃げ足になって四十五秒たっても本人の四十m 内に居る名の無い兵は、その場で得物を捨てて降る（同じ共通の降参・見ている間は連れ去らない）。
    //   今の任務の『落ちる城兵』と逆寄せの『取って返す新手』は外す。?k1224ichcf=0 で前
    // 12/25 01時 クラウド 一宮の持ち主（act bot --mobile 描かず 0102 の POSLOG：逆寄せを崩した後の開城の三十秒〔730〜760秒〕、本人＝本丸の北の口 (-17,113) の二十五m 内に
    //   崩れた『取って返す新手』二十九〜三十四人と『新手』七人が逃げ足のまま居続け、二・二m 内に十五人が重なった＝塀の内で逃げ場が無く、本人の立つ口へ押し寄せた。
    //   逆寄せの外しは波の間だけの為）：逆寄せが済んだ後（共通の k780 の done）は、外しを解き、逃げ足になって十秒で降る。?k1225ichcf=0 で前
    const WD = !CF25_OFF && !!rt._k780j?.done;
    if (!CF45_OFF && (WD || !/落ちる城兵|取って返す新手/.test(u.group.name || ''))) {
      if (!FL.has(u)) FL.set(u, rt.t);
      const t0 = FL.get(u), P = A.playerUnit;
      if (rt.t - t0 > (WD ? 10 : 45) && P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40) { W.delete(u); FL.delete(u); u.fleeing = false; surrenderUnit(A, u); u._cfSur = true; continue; }
    }
    if (!w || Math.hypot(u.pos.x - w.x, u.pos.z - w.z) > 1) { W.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
    if (rt.t - w.t > 8) { W.delete(u); u.fleeing = false; surrenderUnit(A, u); u._cfSur = true; }
  }
}
// 12/23 14時 クラウド 一宮の持ち主（12時の【次】②：act bot 1235-2 の814秒★★『手勢の先手』16人が (-59,47) で一点に重なって止まる。
//   今までの止まりの直しは小倉丸・才蔵丸の際など場所ごとで、城の西の外の止まりは誰も見ていなかった）：場所を問わず、羽柴の味方の組（本人の組は外す）の
//   兵の六割より多くが組の真ん中の一・二m 内に固まり、斬り合っておらず、真ん中が六秒に一m も動かず、画面に見えない時だけ、その場の周りへ二・二m 間の格子に散らす
//   （意図した移しの印 warpedOnce。下知・行き先・数・強さは同じ）。?k1223ichpile=0 で前
const K1223ICHPILE_OFF = typeof location !== 'undefined' && /[?&]k1223ichpile=0(&|$)/.test(location.search);
function pileAllies(rt) {
  const F = rt.flags, A = rt.army;
  if (!A || !rt.camera || (F._plT ?? -1) > rt.t) return;
  F._plT = rt.t + 2;
  const W = F._plAt || (F._plAt = new Map());
  for (const g of A.groups) {
    // 14:40 同じ持ち主（直しの後の act bot 1423 二戦目 501秒★★：城方『城山の備 7 一』17人が号令 move・行き先無で本丸の北 (-16,128) に重なった）：
    //   城方の組も move・attack の時だけ同じに散らす（守りの hold の立ち位置は動かさない）。塀・柵を越える所へは移さない
    if ((g.team !== 0 && !(g.order === 'move' || g.order === 'attack')) || g.isPlayerSquad || !g.units || g.routed || !(g.count >= 4)) { W.delete(g); continue; }
    const us = g.units.filter((u) => u.alive && !u.gone && !u.downed && !u.mounted && !u.climb && !u.perch);
    if (us.length < 4) { W.delete(g); continue; }
    let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
    let n = 0; for (const u of us) if (Math.hypot(u.pos.x - cx, u.pos.z - cz) < 1.2) n++;
    if (n * 10 <= us.length * 6 || us.some((u) => u.atk)) { W.delete(g); continue; }
    const q = W.get(g);
    if (!q || Math.hypot(cx - q.x, cz - q.z) > 1) { W.set(g, { x: cx, z: cz, t: rt.t }); continue; }
    if (rt.t - q.t < 6 || seenSpot(rt, cx, cz, 14)) continue;
    W.delete(g);
    const side = Math.ceil(Math.sqrt(us.length));
    let k = 0;
    for (const u of us) {
      const nx = cx + (k % side - (side - 1) / 2) * 2.2, nz = cz + ((k / side | 0) - (side - 1) / 2) * 2.2; k++;
      if (!rt.world.walkable(nx, nz) || (A.structs?.length && A.wallBetween?.({ x: cx, z: cz }, -1, { x: nx, z: nz }))) continue;
      u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u._cpx = nx; u._cpz = nz; u.warpedOnce = true;
      if (u.mesh) { u.mesh.position.x = nx; u.mesh.position.z = nz; u.mesh.position.y = u.pos.y; } if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
    }
  }
}
function wallStuckAllies(rt) {
  const F = rt.flags;
  // 11/29 10:35 UTC クラウド 一宮の持ち主（K582）：act bot 538秒の回、勝ちが決まった後（ending）の547秒に黒田の手12人が path のまま小倉丸の西南の角
  //   (-32,90) で一点に重なって止まった（★★）。終わりの間も見張る（引き直すだけで、勝ち負けと数は変えない）
  // 付け入りの最中から見張る。門の外で道の組が止まると、段が終わるまで助けが来ない。
  if (!(F.step >= 5) || (F._wsT ?? -1) > rt.t) return;
  F._wsT = rt.t + 1;
  const W = F._wsAt || (F._wsAt = new Map());
  for (const g of rt.army.groups) {
    // 段の後続は新しい組が来ると参照が替わるため、以前の後続も塀際で見張る。
    if (!(F.toyoAllies || []).includes(g) && !(g.team === 0 && g.name === T05_AID.name)) continue;
    // 11/29 05:35 UTC クラウド 一宮の持ち主（K582）：act bot 502秒の回、491秒に「蜂須賀家政の手」14人が path の下知のまま小倉丸の西南の角 (-32,90) で
    //   一点に重なって止まった（★★）。この包みや付け入りの道（keepMoveOrder）でない path も見る。北の塀の外 (-30,120) の止まり（11/28 23:30）も枠に入れる
    // 11/29 09:05 UTC クラウド 一宮の持ち主（K582）：06:45 の【未】段6〜8 に黒田の手が付け入りの道（keepMoveOrder の path）のまま小倉丸の内 (-24,93)
    //   ＝道の最後の点 OGURA_IN の八m 手前で動けず、onArrive が来ないまま止まった。小倉丸の床の上（OGURA_IN から十四m 内）で十二秒に一m も動かなければ、
    //   着いた事にして元の下知（attack）へ戻す（道・敵・数は同じ）
    // 11/29 10:40 UTC：二陣（竹束の道で onArrive を外したまま）が勝ちの後の536秒に (-31,89) で重なって止まった（★★）。onArrive の無い道の組も拾う
    if (g?.count && !g.routed && g.order === 'path') {
      // 門前で実際に斬り合っている隊は、足を止めていても道の詰まりではない。
      // 狙いを消して門へ引き直すと、援護をやめて本人だけが囲まれる。
      if (g.units.some((u) => u.alive && (u.atk || (u.target?.alive && u.target.pos && Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 6)))) { W.delete(g); continue; }
      const c = g.center();
      const onFloor = inOgura(c.x, c.z) || onOguraFloor(rt, { x: c.x, z: c.z, y: g.units.find((u) => u.alive)?.pos.y ?? -99 });
      // 11/29 09:40 UTC：小倉丸の西南の角 (-31,90) の止まり（act bot 0926 の551秒★★・家政/蜂須賀の手）も拾う。床の上は二十m 内、
      //   床の外（塀の南の下）は門の前の道まで一度下げてから門をくぐり直す
      const outSouth = !onFloor && c.x > -38 && c.x < 6 && c.z > 84 && c.z < 93;
      const outNorth = !onFloor && c.x > -32 && c.x < 0 && c.z > 106 && c.z < 124;
      if ((onFloor && Math.hypot(c.x - OGURA_IN.x, c.z - OGURA_IN.z) < 20) || outSouth || outNorth) {
        const q = W.get(g);
        if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1) { W.set(g, { x: c.x, z: c.z, t: rt.t }); continue; }
        if (rt.t - q.t < 12) continue;
        W.delete(g);
        if (onFloor) { const fn = g.onArrive; g.onArrive = null; if (fn) fn(g); else { g.order = 'attack'; g.path = null; g.dest = null; g.keepMoveOrder = false; } }
        // 12/05 07:25 UTC クラウド一宮の持ち主（act bot 0714 の617秒★★）：手勢の二陣12人が門の敷居 (-19,91) で一点に重なって止まった。
        //   門の口の五m 内（敷居の上）にいる組を坂の下 (x,82) へ戻すと、門柱と切岸に当たって動けない。敷居の上からは門の真ん中へ寄せて内へくぐらせる
        else if (!outNorth && c.z > 86 && Math.abs(c.x - HON_GATE.x) < 5) { g.path = [[c.x, c.z], [HON_GATE.x, c.z], [HON_GATE.x, 94], [OGURA_IN.x, OGURA_IN.z]]; g.pathIdx = 1; g.dest = null; }
        else { g.path = outNorth ? [[c.x, c.z], [-16, 110], [-16, 102], [OGURA_IN.x, OGURA_IN.z]] : [[c.x, c.z], [c.x, 82], [HON_GATE.x, 82], [HON_GATE.x, 94], [OGURA_IN.x, OGURA_IN.z]]; g.pathIdx = 1; g.dest = null; }
        for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
        continue;
      }
      // 見張る範囲を離れた時間は、塀際で動けなかった時間に数えない。
      // 同じ場所に戻った隊の道を、到着直後に引き直さないようにする。
      W.delete(g);
    }
    if (!g?.count || g.routed || g.order === 'path' || g.noAI) { W.delete(g); continue; }
    const c = g.center();
    // 12/05 06:10 UTC クラウド 一宮の持ち主（K582・act bot 0555 の617秒★★）：『秀長の手の後続』5人が攻めの下知のまま小倉丸の内の本丸の口
    //   (-19,92)＝搦手の口 HON_GATE の三m 内で、十一m 先の敵を狙ったまま一点に重なって止まった（勝ちの後の終わりの間）。
    //   口の八m 内で斬り合っておらず八秒に一m も動かない組は、口を空けて小倉丸の奥（口から十m 北・左右に散らす）へ下げ、そこで構える（数・勝ち負けは同じ）
    // 12/05 07:30 UTC：門の敷居の上 (z 88〜93・門の真ん中から五m 内) も口に数える（act bot 0721 の501秒★★：蜂須賀の手12人が (-19,92) で重なって止まった。
    //   z93 より南を「小倉丸の外」と見て西の坂 (-40,79) から回り直させ、敷居で行き来して止まっていた）
    const gateMouth = Math.hypot(c.x - HON_GATE.x, c.z - HON_GATE.z) < 8 && (inOgura(c.x, c.z) || (c.z >= 88 && Math.abs(c.x - HON_GATE.x) < 5));
    // 12/05 21:20 UTC クラウド 一宮の持ち主（act bot 2114 の376・396・451秒）：『秀長の手の後続』3人が攻めの下知のまま小倉丸の西の塀の外 (-39,99) で
    //   塀の内の敵を前に二十秒ずつ三度立ち止まった（行き先に着いて狙い無し）。枠の西の端 x>-38 の一m 外だったので、西の塀の外 (x -46〜-38・z 90〜112) も枠に入れ、南の坂から門へ回す
    const near = gateMouth || (!inOgura(c.x, c.z) && c.x > -38 && c.x < 6 && c.z > 84 && c.z < 124) || (!inOgura(c.x, c.z) && c.x > -46 && c.x <= -38 && c.z > 90 && c.z < 112);
    if (!near) { W.delete(g); continue; }
    if (gateMouth && g.units.some((u) => u.alive && (u.atk || (u.target?.alive && u.target.pos && Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 3)))) { W.delete(g); continue; }
    const q = W.get(g);
    if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1) { W.set(g, { x: c.x, z: c.z, t: rt.t }); continue; }
    if (rt.t - q.t < 8) continue;
    W.delete(g);
    if (gateMouth) {
      const side = (F._wsGateN = ((F._wsGateN || 0) + 1) % 3) - 1;
      g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null; g.keepMoveOrder = false;
      g.anchor = { x: HON_GATE.x + side * 8, z: HON_GATE.z + 10 };
      for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
      continue;
    }
    const saved = { order: g.order, onArrive: g.onArrive, formation: g.formation, colW: g.colW, roadColumn: g.roadColumn, followColumnRoad: g.followColumnRoad, keepMoveOrder: g.keepMoveOrder };
    g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.keepMoveOrder = true;
    // 本丸側の塀際で止まった隊は、南の搦手へ大回りせず北の開口を通る。
    g.path = c.z > 106 && c.x > -32 && c.x < 0
      ? [[c.x, c.z], [-16, 110], [-16, 102], [OGURA_IN.x, OGURA_IN.z]]
      : [[c.x, c.z], [-40, 79], [HON_GATE.x, 81], [HON_GATE.x, 94], [OGURA_IN.x, OGURA_IN.z]];
    g.pathIdx = 1; g.order = 'path'; g.dest = null;
    g.onArrive = (group) => { Object.assign(group, saved); group.order = 'attack'; group.path = null; };
    for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
  }
}

// 12/05 クラウド一宮の持ち主（act bot 0354 の回：211〜251秒に羽柴の河原の備『秀長の旗本の後備え』『備 十二』『藤堂高虎の備』が攻めの下知のまま
//   才蔵丸・明神丸の北東の角の外 (43〜47,87〜96) で四十秒動かず＝柵の内の城兵と明神丸の櫓の弓を狙い、柵と塀に阻まれて寄れない。才蔵丸は明神丸の内からしか入れない）。
//   その角の外で十秒に三m も動かず、柵の外で斬り合ってもいない攻めの組は、才蔵丸の北の斜面（柵から三十m 外・組ごとに八m ずつ離す）へ引いて囲みの構え（hold）にする（史実の東・北から囲む寄せ手）。
//   弓・鉄砲はその場から撃ち続ける。刀槍は柵越しに寄らない（noEngage）。表の寄せ（fujinAdvance）からも外す（_fjGo）。数・勝ち負けは同じ
const SAIZO_POLY = rectPoly(22, 46, 78, 92), MYOJIN_POLY = [[20, 96], [48, 96], [54, 108], [46, 124], [18, 122]];
// 塀の線の上に立つ組を内に数えないよう、内か外かは一m 縮めた形で見る
const SAIZO_IN = rectPoly(23, 45, 79, 91), MYOJIN_IN = [[21, 97], [46, 97], [52, 108], [45, 122], [19, 121]];
function eastStuckAllies(rt) {
  const F = rt.flags;
  if ((F._esT ?? -1) > rt.t) return;
  F._esT = rt.t + 1;
  const W = F._esAt || (F._esAt = new Map());
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g._esHeld || g.order !== 'attack') { W.delete(g); continue; }
    const c = g.center();
    // 搦手の門の東の外 (−6〜10, 78〜90)：門の東の櫓の弓を狙う攻めの組（act bot 0513 の266〜336秒『後備え 一 二』(0,86)）も同じに見る。段の組（toyoAllies・後続）は wallStuckAllies が見る
    // 12/05 07:15 UTC：act bot 0706 の271〜291秒に『後備え 一 二』が門の正面の西寄り (-18,86) で二十秒止まった（櫓の弓を狙い、開いた門へも入らない）→搦手の外の見る所を門の正面 (−24〜) まで広げる
    const east = c && c.x > 36 && c.x < 62 && c.z > 72 && c.z < 104, kara = c && c.x > -24 && c.x < 10 && c.z > 78 && c.z < 90 && !(F.toyoAllies || []).includes(g) && g.name !== T05_AID.name;
    // 12/05 18:10 UTC クラウド一宮の持ち主（act bot 1746 の637秒★★）：『羽柴の備 十三 二』5人が勝ちの後に攻めの下知・行き先無しのまま
    //   搦手の西の櫓の下 (-33,89)＝小倉丸の西南の塀の外で一点に重なって止まった（段の組でないので wallStuckAllies は見ない）。
    //   塀の外の西の下 (−38〜−24, 84〜93) も見て、西の坂 (−40,79) の下へ引いて囲みの構えにする（数・勝ち負けは同じ）
    const karaW = c && c.x > -38 && c.x <= -24 && c.z > 84 && c.z < 93 && !inOgura(c.x, c.z) && !(F.toyoAllies || []).includes(g) && g.name !== T05_AID.name;
    // 内か外かは中心でなく兵の半ば越えで見る（act bot 0706 の231〜251秒『藤堂高虎の備』は中心が才蔵丸の北東の角の内 (44,90) に掛かり、兵は角の外で二十秒止まった）
    const inN = c ? g.units.reduce((a, u) => a + (u.alive && (inPoly(SAIZO_IN, u.pos.x, u.pos.z) || inPoly(MYOJIN_IN, u.pos.x, u.pos.z)) ? 1 : 0), 0) : 0;
    if (!c || !(east || kara || karaW) || inN * 2 > g.count) { W.delete(g); continue; }
    const inside = (p) => inPoly(SAIZO_POLY, p.x, p.z) || inPoly(MYOJIN_POLY, p.x, p.z);
    if (g.units.some((u) => u.alive && u.target?.alive && u.target.pos && !inside(u.target.pos) && Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 3)) { W.delete(g); continue; }
    const q = W.get(g);
    if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 3) { W.set(g, { x: c.x, z: c.z, t: rt.t }); continue; }
    if (rt.t - q.t < 10) continue;
    W.delete(g);
    // 才蔵丸の北の斜面（城兵から二十五m より外。止まりの物差しは構えの組の二十五m 内の敵を見る）へ、来た順に八m ずつ並べる
    //   搦手の東の外の組は小倉丸の東の下の斜面（櫓から二十五m より外）へ
    const n = F._esN = (F._esN || 0) + 1;
    let ax = kara ? 2 + ((n - 1) % 3) * 8 : 34 + ((n - 1) % 4) * 8, az = kara ? 62 - Math.floor((n - 1) / 3) % 3 * 7 : 50 - Math.floor((n - 1) / 4) * 8;
    if (karaW) { const k = (F._esWN = (F._esWN || 0) + 1) - 1; ax = -46 - (k % 3) * 7; az = 72 - Math.floor(k / 3) % 3 * 7; }
    g._esHeld = true; g._fjGo = true; g.stay = true; g.noEngage = true; g.focus = null;
    g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.keepMoveOrder = false; g.anchor = { x: ax, z: az };
    for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
  }
}

function intoOgura(f) {
  const start = f.start, end = f.end;
  f.start = (rt, C, m, ctx) => {
    start(rt, C, m, ctx);
    // 付け入りの始めに搦手の門と本丸の口をもう一度開け直す（11/18 クラウド k365-cloud-31 の act：門が閉まったまま613〜1103秒立ち往生し、門の上の矢と落石で倒れた回）
    for (const id of ['karamete', 'hon']) { const g = rt.flags.C?.gateObjs?.[id]; if (g && g.struct && !g.struct.opened) { g.open && g.open(); Object.assign(g.struct, { solidR: 0, passable: true, opened: true, noTarget: true, fireProof: true }); } }
    C.gateMarch = [];
    for (const g of [...ctx.friends(rt), ctx.aidG]) {
      // 二陣は竹束を使う別の経路。ほかの寄せ手も塀へ直進せず門を通る。
      if (!g?.count || g.routed || g === rt.flags.allies[2]) continue;
      const saved = { noAI: g.noAI, aggro: g.aggro, fire: g.fire, onArrive: g.onArrive,
        formation: g.formation, colW: g.colW, roadColumn: g.roadColumn, followColumnRoad: g.followColumnRoad, keepMoveOrder: g.keepMoveOrder };
      C.gateMarch.push([g, saved]);
      const c = g.center();
      g.anchor = { x: c.x, z: c.z };
      // 狙いを消すだけでは、鉄砲兵が遠い城兵を狙い直して坂で止まる。
      // 門を通る間は射撃を待たせ、小倉丸へ着いたら元の下知へ戻す。
      g.noAI = true; g.aggro = 4; g.fire = false; g.dest = null;
      // 横隊の後列は道の折れで切岸に掛かる。二列で道に沿わせ、門の内まで下知を保つ。
      // 道に沿う隊形だけでなく、各兵も折れた経路をたどらせる。門脇の塀へ直進させない。
      g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.keepMoveOrder = true;
      g.path = [[c.x, c.z]];
      if (!inOgura(c.x, c.z)) {
        // すでに門前まで押し上げた隊は、山道の曲がり角へ引き返させない。
        if (c.z < 79 || c.x < -32) g.path.push([-40, 79]);
        if (c.z < 90 || c.x < -24 || c.x > -8) g.path.push([HON_GATE.x, 81]);
        g.path.push([HON_GATE.x, 94]);
      }
      g.path.push([OGURA_IN.x, OGURA_IN.z]);
      g.pathIdx = 1; g.order = 'path';
      g.onArrive = (group) => { Object.assign(group, saved); group.order = 'attack'; group.path = null; };
      // 塀の向こうの敵を狙ったままでは、新しい経路へ歩き出せない。
      for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
    }
  };
  f.end = (rt, C, m, ctx) => {
    for (const g of rt.squadGroups || []) if (g._noRout0 !== undefined) { g.noRout = g._noRout0; g._noRout0 = undefined; }
    for (const [g, saved] of C.gateMarch || []) {
      Object.assign(g, saved); g.path = null; g.dest = null; g.order = 'attack';
    }
    end(rt, C, m, ctx);
  };
  const t0 = f.tick;
  f.tick = (rt, C, m, ctx, el) => {
    const p = rt.player.u.pos;
    // 守兵と戦っている間に入城した働きも覚える。押し返されて門外に出た後、
    // 守兵が退いても、もう一度敵のいない曲輪へ戻る必要はない。
    if (inOgura(p.x, p.z) && Math.abs(p.y - rt.world.heightAt(p.x, p.z)) < 2) C.enteredOgura = true;
    // 残兵の刻限と退路は段の共通の包みで扱う。
    // 兵の逃走だけを指定すると、隊に門を通る退路が渡らず塀へ突き当たる。
    // 退却済みの印だけでなく、後の加勢まで含めて守りが崩れたかを見る。
    const cleared = t0(rt, C, m, ctx, el);
    // 11/18 18:25 クラウド 持ち主：act bot 627秒、本人は小倉丸の内（北の塀際 -25,106）に四十秒いたのに守兵が残って段が明けず、門の守兵に囲まれ倒れた。
    //   寄せ手が曲輪へ入って十五秒たてば、水を断たれた守兵と加勢は本丸へ退く（付け入られた城の崩れ。退く道は withdraw の門の内の道）
    if (!cleared) {
      const pq = rt.player.u.pos;
      // 曲輪の縁で戦いながら出入りしても、入って押した時間を失わない。
      if (inOgura(pq.x, pq.z) && Math.abs(pq.y - rt.world.heightAt(pq.x, pq.z)) < 2) C._inT = (C._inT || 0) + (el - (C._inEl ?? el));
      C._inEl = el;
      // 11/19 05:25 クラウド 持ち主：act bot 472秒、搦手の門の口 (-16,93) で三十五秒 門の守兵・新手と斬り合ううちに背と横から削られ倒れた（六戦に一）。
      //   門の口（門から六m 内）で二十五秒押し合ったら、門の守兵も小倉丸の床にいる時と同じく本丸へ退く（数・刃は変えない）
      if (Math.hypot(pq.x - HON_GATE.x, pq.z - HON_GATE.z) < 6) C._gateT = (C._gateT || 0) + (el - (C._gateEl ?? el));
      C._gateEl = el;
      // 後の加勢が出る前に退却を一度だけ出すと、加勢だけが残って刻限まで段を塞ぐ。
      if ((C._inT > 15 || C._gateT > 25) && !C._fellBack && !C.later.length && !C.pend?.length) {
        C._fellBack = true;
        for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && /搦手の門の守兵|小倉丸の加勢/.test(g.name || '')) withdraw(g);
        rt.say('黒田官兵衛', '守りが本丸へ退くぞ。小倉丸は取った', 3);
      }
    }
    // 11/18 クラウド 持ち主：付け入りの終わり（544秒）に本人の組が六人とも逃げて号令「突撃」が空振り（★・二回）。
    //   門が破れて城兵が退く場で寄せ手の気は上がる。逃げた組の者は五秒おきに本人の旗のもとへ呼び戻す（深手・倒れはそのまま。真田丸の rallySquad と同じ）
    //   11/18 16:40：五秒おきでは間に頭の無い組が士気0へ崩れ直し、号令「突撃」の三秒の見に掛かった（act bot 527秒 逃5）→二秒おきに（組は二つ三つで軽い）
    if (!(C._rallyAt > rt.army.time)) { C._rallyAt = rt.army.time + 2; rallySquad(rt); }
    // 11/18 21:30 クラウド 持ち主：act bot 496秒「すぐそばの敵が6秒以上なにもしない（小倉丸の加勢の足軽・attack）」★二回。
    //   三歩半の内で狙いの無い城兵は、塀を挟まなければ本人へ打ちかかる（桶狭間の本陣の守りと同じ。数・刃は変えない）
    if (!(C._wakeAt > rt.army.time)) {
      C._wakeAt = rt.army.time + 0.5;
      const P = rt.player.u;
      for (const g of rt.army.groups) {
        if (g.team === P.team || g.routed || !g.count || !/搦手の門の守兵|小倉丸の加勢/.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.target || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
          if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
        }
      }
    }
    // 共通の戦闘処理は敵の中心へ目当てを動かす。付け入りでは門を目指し、城外へ守兵を追わない。
    C.goal = C.at;
    if (!cleared) return false;
    C.at = OGURA_IN; C.goal = OGURA_IN;
    // 切岸の下や落下中に平面の範囲だけ重なっても、入城したことにはしない。
    // 馬上でも本人の座標は足元なので、曲輪の床まで上ったかを同じ基準で確かめる。
    if (C.enteredOgura) {
      // 11/19 03:40 クラウド 持ち主：段が明けた後（終わりの場）は呼び戻しが止まり、組が崩れ直して号令「突撃」が空振り（act bot 391・427秒 ★）。
      //   小倉丸を取れば寄せ手の気は上がる：組を呼び戻し、終わりまで崩れない
      rallySquad(rt);
      for (const g of rt.squadGroups || []) if (g.count) { g.noRout = true; g.morale = 100; }
      return true;
    }
    if (!C.inSaid) {
      C.inSaid = true;
      rt.marker('dp', OGURA_IN, '小倉丸', { h: 3 });
      rt.say('黒田官兵衛', '門の守りは崩れた。小倉丸へ踏み込め', 3);
    }
    return false;
  };
  return f;
}
function rallySquad(rt) {
  for (const g of rt.squadGroups || []) {
    if (!g.count) continue;
    if (g.routed) { g.routed = false; g.order = 'follow'; }
    // 11/18 17:15 クラウド 持ち主：二秒おきでも、頭の討たれた組（頭無）は呼び戻した間に士気が割れ直し、565秒「突撃」の見で逃7（act bot 1回）。
    //   付け入りの間だけ組を不退転にし（段の終わりで元へ）、士気も七十五まで戻す。
    // 17:35：付け入りまで不退転のままにすると act bot の倒れが7回に3回へ増えた（門の前で組が本人と一緒に囲まれる）→不退転は押し返す段（段5）だけ
    if (rt.flags.step === 4) { if (g._noRout0 === undefined) g._noRout0 = !!g.noRout; g.noRout = true; }
    else if (g._noRout0 !== undefined) { g.noRout = g._noRout0; g._noRout0 = undefined; }
    g.morale = Math.max(g.morale || 0, 75);
    for (const u of g.units) {
      if (!u.alive || u.gone || u.dying || u.isPlayer || !u.fleeing || u.woundOut || u.rearWound || u.downed || u.hp < u.maxHp * 0.35) continue;
      u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
      u.target = null; u.moveTo = null; u.aiT = 0;
    }
  }
}
// 城将の江村親俊：馬上で旗本に囲まれ、小倉丸の搦手の門の内から城兵を指図する（前は寄せの兵と一緒に下り、寄せ手の竹束の陰にいた。11/6 critic60 十一3）
//   門の外の坂に置くと、討たれない城将と本人が坂で斬り合い続けて付け入りが進まなかった（11/6 描いた通し）
function emuraOut(rt) {
  const F = rt.flags;
  if (F.emura) return;
  F.emura = enemyGroup(rt, { name: '江村親俊の旗本', anchor: { x: -22, z: 101 }, facing: Math.PI, fixed: true, noAI: true, order: 'hold', noRout: true, aggro: 3, seekRange: 3, width: 6 },
    look([{ type: 'busho', n: 1, o: { name: '江村親俊', horse: true, invuln: true } }, uS(3)]));
}
// 城から撃ち下ろす鉄砲：小倉丸の塀の内、搦手の門の脇から坂を撃つ（前は坂を上る間、城から鉄砲も矢も来なかった。11/6 critic60 二3・十3）
function castleGuns(rt) {
  const F = rt.flags;
  if (F.cGuns) return;
  F.cGuns = [[-25, 93.5], [-6, 93.5]].map(([x, z]) => enemyGroup(rt, { name: '小倉丸の鉄砲', anchor: { x, z }, facing: Math.PI, fixed: true, noAI: true, order: 'hold', noRout: true, aggro: 60, seekRange: 60, width: 4 }, look([uG(3), uB(2)])));
  // 遠い撃ち下ろしで当たりは浅い（本人が門の前で数発で倒れない。寄せ手の足軽はばたばた倒れる）
  for (const g of F.cGuns) g.dmgMult = 0.2;
}
// 目付の蜂須賀正勝は旗本と後ろから見届ける（前は六十歳の目付が本人の足元に付いて門の斬り合いまで来た。11/6 critic60 一2）
const MASAKATSU_AT = [{ x: SPAWN.x - 10, z: SPAWN.z + 12 }, { x: FORT.x - 8, z: FORT.z - 16 }, { x: FORT.x - 18, z: FORT.z + 6 }, wp(-60, -16), wp(-64, 8), wp(-64, 8), wp(-64, 8)];
// 右上の目標と同じ場所の名で、行き先の▼を固定の場所に立てる（前は逃げる番兵と一緒に動き、⑤は▼が出ず目付の名札が行き先に見えた。11/6 critic60）
const DEST = [{ ...FORT, label: '麓の砦' }, { ...VALLEY, label: '西の谷の口' }, { ...WATER_FRONT, label: '谷の湧き水' }, { ...ADIT_FRONT, label: '坑道の口' }];
const K1212BK = !/[?&]k1212ichbk=0\b/.test(globalThis.location?.search || '');
const K1212HM = !/[?&]k1212ichhm=0\b/.test(globalThis.location?.search || '');
const honSide = (p) => p.z > 107 && p.z < 160 && p.x > -40 && p.x < -2;
function destOf(rt) {
  const F = rt.flags;
  if (F.ending) return null;
  const k = Math.min(5, F.step || 0);
  // 着いてからも戦闘・守備が続く。共通の六mで印を消さない。
  if (k < 4) return { ...DEST[k], hideDistance: 0 };
  // ⑤押し戻しの段は、山道の今の持ち場（下がる・また上る）
  if (k === 4) { const g = F.dp?.cur?.goal || NG.MID; return { x: g.x, z: g.z, label: '搦手の山道', hideDistance: 0 }; }
  const u = rt.player.u.pos;
  // 入城しても守兵が残れば段は続く。曲輪の中心に着いただけで案内を消さない。
  if (inOgura(u.x, u.z) || onOguraFloor(rt, u)) return { ...OGURA_IN, label: '小倉丸', hideDistance: 0 };
  // 12/12 13時 クラウド一宮（act bot --mobile 1316：付け入りの段で本人が小倉丸の南の本丸の側 (-21,128) にいて、▼は門の外の坂 (-16,81) を指し、
  //   小倉丸の南の塀に当たったまま八百秒・1260秒の打ち切り）：小倉丸より南（本丸の側）にいる時は、本丸の口 (-16,104) から小倉丸の中へ入る▼に。?k1212ichhm=0 で前
  if (K1212HM && honSide(u)) return { ...OGURA_IN, label: '小倉丸', hideDistance: 0 };
  // 門の正面まで来たら、守兵が残っていても曲輪の中を示す。
  // 敷居を目当てにし続けると、二m手前で▼が消え、入城前の案内が途切れる。
  if ((F.dp?.cur?.inSaid && Math.abs(u.x - HON_GATE.x) <= 2) ||
      (Math.abs(u.x - HON_GATE.x) <= 2 && u.z >= HON_GATE.z - 4)) return { ...OGURA_IN, label: '小倉丸', r: 2, hideDistance: 0 };
  // 門の正面（北の坂）から入る。脇から寄ると塀の外の細い段へ入り、狭間の下で囲まれた（11/6 描いた通し）。脇にいる間は▼を門の正面の坂に立てる
  // 門幅は4.4m。中心から二mを越える位置では、先に正面の坂へ戻す。
  if (Math.abs(u.x - HON_GATE.x) > 2 && u.z > HON_GATE.z - 14) return { x: HON_GATE.x, z: HON_GATE.z - 9, label: '搦手の門', r: 3, hideDistance: 0 };
  // 門脇の回り込み地点でも、到着距離で消すと入城前に案内が途切れる。小倉丸へ入るまで▼を残す。
  return { ...HON_GATE, label: '搦手の門', r: 2, hideDistance: 0 };
}

// 湧き水を守る段（step 3）：
//  ・坑道の口に金掘り衆を置く（目標に書いた金掘り衆がどこにもいなかった。11/6 遊び）。甲冑を着けない小袖の人夫
//  ・搦手から下りる城兵は湧き水の前まで下りて来させる。敵の采配（ai.js）が数の多い味方を見て坂の途中（三十〜四十m 上）で止め、
//    湧き水の前では一度も斬り合いにならなかった（11/6 遊び・九2）。この段の寄せは坑道の口の金掘り衆を狙わせる（指定の敵へは采配に関わらず歩いて寄り、
//    途中で塞ぐ味方とは斬り合う）。金掘り衆は討たれない（invuln）ので、寄せは湧き水の前で味方と本人に討たれるまで退かない
function thinMob(rt) {
  const me = rt.player.u;
  // 11/18 クラウド 持ち主：act bot 535秒、付け入りの門の前で守兵の鉄砲・弓が背と横の七〜十m から続けて当たり、命98→49→12を九秒で削られ倒れた。
  // 命が七割を切ったら、本人を狙う飛び道具は近い一人だけ残し、ほかは二十五m 内の味方へ向け直す（居なければ一呼吸置いて構え直す）
  if (me.alive && me.hp < me.maxHp * 0.7) {
    const rng = [];
    for (const o of rt.army.units) {
      if (!o.alive || o.team === me.team || o.target !== me || !(o.range > 3) || o.isStruct || o.fleeing || o.name) continue;
      const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
      if (d < 18) rng.push([d, o]);
    }
    rng.sort((a, b) => a[0] - b[0]);
    for (const [, o] of rng.slice(1)) {
      let mate = null, md = 25;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
        const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
        if (d < md) { md = d; mate = a; }
      }
      if (mate) { o.target = mate; o.aiT = Math.min(o.aiT || 0, 0.3); } else { o.target = null; o.aiT = Math.max(o.aiT || 0, 1.5); }
    }
  }
  // 11/22 クラウド 持ち主：act bot（携帯の見なし）4回に1回、付け入りで小倉丸の加勢の侍と足軽に囲まれ、命85→57→21→0を二秒で削られ倒れた（377秒）。
  //   刃の間引きを命七割から始め、六割を切ったら本人を狙う刃は一人だけにする（傷の倍率と敵の数は変えない）
  if (!me.alive || me.hp >= me.maxHp * 0.7) return;
  // 11/18 17:20 クラウド 持ち主：act bot 515・526秒、付け入りで命三割を切ってから門の上の矢・石（gyaku・slam・arrow）が四十秒続けて当たり倒れた（8回に2回）。
  //   命が半分を切ったら、本人へ落ちて来る塀の上の矢・石は二歩半それて足元へ落ちる（見た目は残し、当たりだけ外す）
  if (me.hp < me.maxHp * 0.5) for (const p of rt._siegeFeel?.falls || []) {
    if (!p.active || p.source?.team === me.team || Math.hypot(p.tx - me.pos.x, p.tz - me.pos.z) > 1.6) continue;
    const a = Math.random() * Math.PI * 2; p.tx = me.pos.x + Math.cos(a) * 2.6; p.tz = me.pos.z + Math.sin(a) * 2.6;
  }
  const on = [];
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut || o.perch) continue;
    const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
    if (d < 7) on.push([d, o]);
  }
  const keep = me.hp < me.maxHp * 0.6 ? 1 : 2;
  if (on.length <= keep) return;
  on.sort((a, b) => a[0] - b[0]);
  for (const [, o] of on.slice(keep)) {
    if (o.name) continue;
    let mate = null, md = 8;
    for (const a of rt.army.units) {
      if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
      const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
      if (d < md) { md = d; mate = a; }
    }
    // 11/18 夜50-11：門の前で本人が味方より先に出ると、近い味方がおらず誰も外れず、守兵の侍二人と足軽に囲まれて倒れた（act 486秒）。
    // 近くに味方がいない時は、三人目からは一呼吸置いて構え直させる（狙いを外し、考え直しを一秒余り遅らせる）
    if (!mate) { o.target = null; o.atk = null; o.swing = null; o.aiT = Math.max(o.aiT || 0, 1.2); continue; }
    o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
    if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
  }
}
// 12/05 11時 クラウド一宮（K582・K658）：⑦の『江村の侍大将』は組が四人を切ると一緒に背を向けて本丸へ退き、段が34〜80秒で閉じた
//   （act bot 六戦で本人の討ち取り 1・1・0・0・0・0）。侍大将は組が崩れても背を向けず最寄りの敵へ斬り込み（k708 の doomStand・一撃で討てる印は付けない）、
//   段は侍大将が生きている間は閉じず、行き先の▼を侍大将の足元へ向ける。段の上限（75秒）は今のまま＝刻が来れば今まで通り閉じる
function emuraDuel(st) {
  const tick0 = st.tick, start0 = st.start;
  const heroOf = (C) => { for (const g of C.groups || []) for (const u of g.units || []) if (u.name === '江村の侍大将') return u; return null; };
  st.start = function (rt, C, m, ctx) { start0.call(this, rt, C, m, ctx); C._emuraT = 0; };
  st.tick = function (rt, C, m, ctx, el, dt) {
    const done = tick0.call(this, rt, C, m, ctx, el, dt);
    // 12/19 23時 クラウド 一宮の持ち主（act bot --mobile 2228・2229 の四戦中三戦で『江村の侍大将』を味方が討ち本人0・待ち122〜128秒）：
    //   描かずの追跡（_t05_s7trace）で、侍大将の組は本丸の口 (-16,109) でなく共通の隠し（spawn_hide）に西の外れ (-118,110) へ移されて立ち、
    //   小倉丸の西の塀の外（五m 下）を百m 歩いて塀の外の味方と斬り合い、塀の内の本人は寄れず味方が削り切っていた。
    //   江村の手は筋書きどおり本丸の口の内（塀の向こう・z111）に立て直し、移さない（popOk）。数・強さ・刻限は同じ。?k1219ichem=0 で前
    if (!K1219ICHEM_OFF) for (const g of C.groups || []) {
      if (!g || g._k1219em || !/江村の手|江村の二の手/.test(g.name || '')) continue;
      const us = (g.units || []).filter((u) => u.alive && !u.gone);
      if (!us.length) continue;
      g._k1219em = true; g.popOk = true;
      const fx = /二の手/.test(g.name) ? -20 : -16, fz = 111;
      let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
      if (Math.hypot(cx - fx, cz - fz) > 25) for (let i = 0; i < us.length; i++) {
        const u = us[i], a = i * 2.39996, r = 1.2 * Math.sqrt(i);
        u.pos.x = fx + Math.cos(a) * r; u.pos.z = fz + Math.sin(a) * r; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
        u.moveTo = null; u.aiT = 0;
      }
      if (g.anchor) { g.anchor.x = fx; g.anchor.z = fz; }
    }
    const h = C._emura || (C._emura = heroOf(C));
    // 12/05 12時：act bot 三戦とも「簡単すぎる・もっと強い奴と斬り合いたい」。組の打ち込み 0.05 のままだと侍大将の槍も足軽より軽い→侍大将一人だけ三倍（＝0.15・門の守兵の 0.12 ほど）
    if (h && !h._emuraDmg && h.dmg) { h._emuraDmg = true; h.dmg *= 3; h.duelBlockP = 0.5; }   // 13時半：一騎打ちの受けを 0.3→0.5（数合を交わす。命・刻限は同じ）   // 12:45 命の一・八倍は act bot 六戦で本人の討ち 4/6（刻切れで生き残る）に下がり外した
    if (!h || !h.alive || h.gone || el >= (st.max || 75)) return done;   // 上限（75秒）の後は今まで通り
    if (!h._k708Doom || h._k708Doom.until < rt.army.time) h._emuraStand = h._k708Doom = { by: null, until: rt.army.time + 80 };   // 背を向けない（討つ当たりは本物のまま）
    // 12/05 13時 クラウド一宮：侍大将は武将の印（isOfficer）で、組の足軽が残る間は寄っても一騎打ちにならず、ただの乱戦の一突きで済んでいた（「簡単すぎる」）。
    //   本人が九m 内・同じ高さ・塀を挟まない時は、その場で名乗り合いの一騎打ちにする（共通の army_duel：受け・鍔迫り合い・隙。足軽は退いて輪になる）
    const A = rt.army, P = A.playerUnit;
    // 本丸の口の塀を挟む間は、侍大将へ直進せず口を案内する。
    // 塀越しの相手を追って止まるのを防ぎ、通った後は再び本人を示す。
    C.goal = P?.alive && h.pos.z > 106.5 && P.pos.z < 106 && A.wallBetween(P.pos, P.team, h.pos)
      ? { x: -16, z: 106 } : { x: h.pos.x, z: h.pos.z };
    if (!A.duel && !h.duelDone && P?.alive && !P.downed && !h.downed && !(h.stagger > 0) && !(P.stagger > 0) && !P.climb && !h.fleeing && h.group && !h.group.routed &&
      Math.abs((h.pos.y || 0) - (P.pos.y || 0)) < 1.2 && Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z) < 9 && !A.wallBetween(P.pos, P.team, h.pos)) A.duelStart(h, true);
    // 12/05 15時 クラウド一宮：描かずの追跡（_t05_s7trace）で、一騎打ちの回り込みで侍大将が本丸の口の脇の塀の内（-12,110・高さ44）へ入り、
    //   本人は塀の外（-13,109・高さ42）のまま二m で三十秒、塀越しに槍を合わせていた（塀を挟む・二m の段違い）。
    //   一騎打ちの間に侍大将が小倉丸の北の塀（z106）より北へ出たら、本丸の口の幅（x-16±1.5）へ寄せ、口を通って小倉丸の床へ戻す（一秒に一・六m）
    //   同じ act bot（14:59 の二戦目）で侍大将が刻限の七十五秒まで塀の向こうに留まり、誰にも討たれなかった（名 0/0/0）＝本人が小倉丸の床に居て、
    //   侍大将が北の塀の外で三m 内に敵の居ない間も、同じ口を通して小倉丸へ下ろす
    if (h.pos.z > 106.5 && (A.duel && A.duel.foe === h || P?.alive && P.pos.z < 106 && inOgura(P.pos.x, P.pos.z) && !A.nearestEnemy(h, 3))) {
      const tx = -16, tz = Math.abs(h.pos.x - tx) > 1.5 ? h.pos.z : 102;
      const dx = tx - h.pos.x, dz = tz - h.pos.z, dl = Math.hypot(dx, dz);
      if (dl > 0.05) { const s = Math.min(dl, 1.6 * dt) / dl; h.pos.x += dx * s; h.pos.z += dz * s; }
    }
    return false;
  };
  const end0 = st.end;
  st.end = function (rt, C, m, ctx) {
    const h = C._emura || heroOf(C);
    // 退く刻を過ぎても背を向けない印が残ると、次の段で退路を無視して追い続ける。
    if (h && h._k708Doom === h._emuraStand) h._k708Doom = null;
    if (h) h._emuraStand = null;
    end0.call(this, rt, C, m, ctx);
  };
  return st;
}
const WAVE_NAMES = /水を取り返す城兵|江村親俊の手/;
// 11/18 クラウド K358（330秒の写真）：金掘り衆が共通の人足の荷＝頭の高さの茶の箱を背負い、後ろから見ると顔の無い箱の兵に見えた。
// 掘った土を運ぶ小さな背負い籠（肩より下）と、肩に掛けた鶴嘴に替える。形は一つを四人で使い回す。
let minerLoadGeo = null;
function minerLoad() {
  if (minerLoadGeo) return minerLoadGeo;
  const parts = [];
  const basket = new THREE.CylinderGeometry(0.19, 0.14, 0.34, 10, 1); basket.translate(0, 1.08, -0.3); parts.push(paint(basket, 0x7d6842));
  for (const y of [0.96, 1.2]) { const r = new THREE.TorusGeometry(y > 1 ? 0.18 : 0.155, 0.012, 4, 10); r.rotateX(Math.PI / 2); r.translate(0, y, -0.3); parts.push(paint(r, 0x4e3e26)); }
  const soil = new THREE.SphereGeometry(0.16, 8, 5); soil.scale(1, 0.4, 1); soil.translate(0, 1.26, -0.3); parts.push(paint(soil, 0x5a4530));
  const handle = new THREE.CylinderGeometry(0.02, 0.024, 0.9, 6); handle.rotateZ(0.5); handle.translate(0.08, 1.32, -0.2); parts.push(paint(handle, 0x6e5434));
  const head = new THREE.BoxGeometry(0.05, 0.05, 0.36); head.translate(-0.135, 1.72, -0.2); parts.push(paint(head, 0x3a3836));
  minerLoadGeo = mergeGeometries(parts, false); for (const g of parts) g.dispose();
  return minerLoadGeo;
}
function waterTick(rt) {
  const F = rt.flags;
  if (!F.miners) {
    const face = Math.atan2(WATER.x - ADIT.x, WATER.z - ADIT.z);
    F.miners = allyGroup(rt, { name: '金掘り衆', anchor: { x: ADIT.x + Math.sin(face) * 2.2, z: ADIT.z + Math.cos(face) * 2.2 }, facing: face + Math.PI, fixed: true, noAI: true, order: 'hold', noRout: true, aggro: 0, fullStrength: true, width: 3 },
      [{ type: 'porter', n: 4, o: { flag: null, hat: 'none', kosode: 1, kosodeCol: 0x5a4c3a, obi: 0x2e261c, horse: false, invuln: true, keep: true, porterLoad: minerLoad() } }]);
  }
  if ((F.waveScanT ?? -1) > rt.t) return;
  F.waveScanT = rt.t + 1;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.routed || g._t05w || !WAVE_NAMES.test(g.name || '')) continue;
    const m = F.miners.units.find((u) => u.alive);
    g._t05w = true; g.order = 'attack'; g.seekRange = 70; g.anchor = { x: ADIT_FRONT.x, z: ADIT_FRONT.z };
    // 11/18 20:10 クラウド 持ち主：本人を狙って下りる組（hunt）の狙いを金掘り衆へ替えていた＝湧き水の前の本人に会わず、段4 の討ち取り0の回が残った。狙いを持つ組はそのまま
    if (m && !g.focus) g.focus = m;
    // 11/18 20:30 同：act bot 4回に3回、段4 の討ち取り0〜1（坑道の口に着いて六秒なにも来ない★★・城兵は先に味方と組み合う）→ 出所を山道の中ほど (-58,66) へ寄せ二秒で出し、六十m 内なら味方の間を抜けて本人へ打ち込む（押し返す段の組頭と同じ）
    if (g.focus?.isPlayer) { g.focusMeFirst = true; g.focusMeRange = 60; }
  }
}

// K661（11/25 Sanae）：羽柴方の布陣（秀長の旗本・蜂須賀の手・手勢の先手と二陣・蜂須賀正勝の旗本）。元の setup の同じ所から呼ぶ（順は前と同じ）。
//   側は t05_ichinomiya/side.js（c06 長宗我部編は羽柴が team 1）
function* toyoForces(rt) {
  const F = rt.flags;
  // 味方：秀長の旗本（本陣に残る）と、自分が率いる別の手の二組
  // 総大将の秀長は本陣に座り、旗本に囲まれて前に出ない（kaito AR3・AV7）
  // 本陣の後ろの軽い兵（出だしから三十七m）は外し、旗本を本物の兵で厚くした（kaito 四1）
  yield 1; F.honjin = yield* allyGroup.k(rt, { name: '羽柴秀長の旗本', anchor: { x: HONJIN.x, z: HONJIN.z + 3 }, facing: 0, fixed: true, noAI: true, order: 'hold', noRout: true, aggro: 4, fullStrength: true },
    [{ type: 'busho', n: 1, o: { name: '羽柴秀長', invuln: true, flag: 'toyotomi', horse: false } }, uS(6), uA(14), uG(4)]);
  // 本陣に留めるだけでは立ったままになる。総大将だけを既存の座る姿勢にする。
  yield 1; const hidenaga = F.honjin.units.find((u) => u.name === '羽柴秀長');
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  if (hidenaga) hidenaga._crouch = true;
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  F.hidenaga = hidenaga;
  // 敵は ctxOf の scale: 1 で定義どおり。味方も共通の六割五分への間引きを避け、谷へ進む三組の人数を保つ。
  yield 1; F.allies = [
    // 阿波口の目付は蜂須賀正勝（小六）。子の家政は官兵衛と讃岐から回り、後から加わる
    (yield* allyGroup.k(rt, { name: '蜂須賀の手', flag: 'hachisuka', anchor: { x: SPAWN.x - 24, z: SPAWN.z + 4 }, facing: 0, fullStrength: true, noRout: true, aggro: 12, morale: 95, dmgMult: 0.6 }, [uS(2), uA(14)])),
    (yield* allyGroup.k(rt, { name: '手勢の先手', flag: 'toyotomi', anchor: { x: SPAWN.x - 8, z: SPAWN.z + 10 }, facing: 0, fullStrength: true, noRout: true, aggro: 12, morale: 95, dmgMult: 0.6 }, [uS(2), uA(20)])),
    (yield* allyGroup.k(rt, { name: '手勢の二陣', flag: 'toyotomi', anchor: { x: SPAWN.x + 10, z: SPAWN.z + 6 }, facing: 0, fullStrength: true, noRout: true, aggro: 12, morale: 90, dmgMult: 0.55 }, [uS(2), uA(10), uG(6)])),
  ];
  yield 1; F.toyoAllies = F.allies;   // K661：c06 では軽い型が F.allies を長宗我部の組で置き直すので、羽柴の手を別に持つ
  // 味方の後ろの軽い控え（backOf）は付けない：いつも本人のそばを歩くので、近づける所の作り物になる（kaito AA）
  // 目付の正勝は馬上で旗本二人と、段ごとに一つ後ろの所から見届ける（MASAKATSU_AT）
  yield 1; F.masakatsu = yield* allyGroup.k(rt, { name: '蜂須賀正勝の旗本', flag: 'hachisuka', anchor: { ...MASAKATSU_AT[0] }, facing: 0, noAI: true, order: 'hold', noRout: true, aggro: 4, fullStrength: true },
    [{ type: 'busho', n: 1, o: { name: '蜂須賀正勝', invuln: true, horse: true, flag: 'hachisuka' } }, uS(2)]);
}

export const t05_ichinomiya = {
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  marchIn: { road: wl([[-47, -155], [-11.5, -161.5], [18.1, -166.9]]), facing: -0.0705 },   // 11/20 K474：南の端の始めを西へ七十歩ずらし、縁に沿って歩いて入る
  noReserve: true, noTaishoRaid: true, stageGoalsOnly: true,
  // 人数の棒は常に出し、行き先の▼による共通の省略からも外す。
  // 名札だけの表示対策では、五万対九千の棒が戦の間ずっと消えていた。
  // 11/18 クラウド K358（874×402 の写真）：右上の札に両軍の人数が常にあるのに、上の真ん中にも同じ数の棒が出て札に重なり（43×12）、5,790 の字が札の下に潜っていた。棒は出さない（kaito 11/3 AP4）
  forceBarAlways: false, keepBattleSigns: true,
  // 空だけの顔絵を固定せず、本人が撮れた時に一度だけ表示する。
  waitForPortrait: true,
  // 表示の設定だけでは共通の字幕抑制を通らない。水の手の下知と開城の会話を届ける。
  missionDialogue: true,
  // 段の時間送りを止めても、共通の十八分打ち切りで未達のまま負けていた。
  // 場所への到着・守備・入城を待ち、開城後は使者の会話で締める。
  pacingWait: () => true,
  // 共通の一覧は既定一行。始まりから五件を並べ、六段目も今の目標と一緒に見せる。
  goalVisibleRows: 5, goalRowsAhead: true,
  goalSignTarget: destOf,
  // 行き先は矢印でなく▼一つ。画面の外でも矢印へ戻したり回したりしない。
  goalSignTriangle: true,
  // 門や守備地点の近くでも、場所の名と距離を一緒に出す。
  goalSignDistanceAlways: true,
  // 行き先の▼があっても、六人の将の名を近い一〜二人だけに絞らない。
  // 重なり・塀の遮り・画面の外は共通の名札の判定に任せる。
  nameTagLimit: 6,
  // 行き先の▼とは別に共通の段処理が出す「敵の隊」の札を重ねない。
  dpNoMark: true,
  // 始まりの札に二三行の説明（前は年・名・両軍の名だけで、何をする戦か分からなかった。11/8 critic60 五4・十二1）
  introText: () => '羽柴秀長の五万が阿波へ攻め入った。一宮城には谷忠澄・江村親俊ら九千が籠もる。西の谷から城の水の手を断ち、城を開かせよ。',
  noGroundGuide: true,
  // 見出しは終わりと討ち取りだけ（「敵の隊が崩れた」が三度大きく出た。11/8 critic60 五1）
  bannerAllowed: (rt, t) => t !== '一騎打ち' && t !== '敵の隊が崩れた' && t !== '味方の隊が崩れた',       // 地面の楕円の輪を描かない（印は真上の▼一つ。11/8 critic60 五3）
  actionGuideTarget: () => null,
  // 右上は①〜⑤の決まった一行（始めの「味方の旗へ」・段ごとの別の言い方・櫓を取る脇の目標を出さない。kaito 三1・十1）
  // 11/17 クラウド：⑥付け入りで act bot が新手・遠くの備に囲まれ二度倒れた。⑥は新手を出さず待つ備を奥へ下げる
  // 11/19 02:20 クラウド 持ち主：act bot 3回とも谷の段が120〜200秒・本人の討37〜82（前を埋める新手二十八人が谷の口に次々立ち、伏兵の段が新手との押し合いに延び戦が498〜541秒）。
  //   谷の伏兵の段（step 1）は前を埋める新手を出さない（伏兵と二の手・待つ備で厚みは残る）
  reserveYield: (r) => r.flags.step === 5, reserveYieldBack: true, frontFillWhen: (r) => r.flags.step !== 5 && r.flags.step !== 1,
  missionHeading: (rt) => { const k = Math.min(5, Math.max(0, rt.flags.step || 0)); return NUM[k] + GOALS[k]; },
  missionSingleLine: false,
  noYaguraTask: true,
  // 付け入りの門の前は城兵が三十人を超えて囲む。本人だけが数秒で倒れないよう、受ける傷を少し軽く（kaito 十二3）
  playerTaken: 0.45,   // 15分の戦（11/8）：山道の押し戻しと付け入りで囲まれる。0.6 から軽く
  // 12/12 14時 クラウド 一宮の持ち主：段6・7 の倒れの多くは塀の裏の鉄砲衆（K826）・城山の備・江村の手の弾。組の dmgMult を 0.2 にしても、本人への弾は
  //   player_hurt.js の takeBullet の床（k は 0.2 より下がらない）で一発十六〜二十のまま＝倍が効いていなかった。共通の口 def.gunGroupMult で組の倍を弾にも掛ける
  //   （半分まで・軽くする向きだけ。撃つ数・音・煙・味方への当たりは同じ）。?k1212ichgg=0 で前
  gunGroupMult: !(typeof location !== 'undefined' && /[?&]k1212ichgg=0\b/.test(location.search)),
  // 12/12 14時半 同じ持ち主（act bot --mobile 1412 647秒：『長宗我部の城山の備 7 一』19人が号令 attack・行き先無のまま (-16,129) の一点に二十秒重なった。
  //   19人のうち18人が携帯の遠い兵（qualityAbstract）で、重なりを解く口が攻める組の遠い兵に効いていなかった）：関ヶ原・山中と同じ共通の口で解く（城の守りの立ち位置は動かさない）。?k1212ichfs=0 で前
  farSeparateIdleAttack: !(typeof location !== 'undefined' && /[?&]k1212ichfs=0\b/.test(location.search)),
  waitForPortrait: true,   // 黒い人影を出さず、撮れた本人の顔だけを一度表示する
  hidePlayerSign: true,      // 足もとの白い輪は写真に無い作り物の印（標準 五1・八）。肩越しで本人は見える
  noFrontFill: true,         // 奥の作り物の乱戦（front_fill.js）を置かない：始めの河原の左に、近づくと無い軽い軍勢の列が見えた（kaito AA・AF）
  frontlineDensity: false,   // 共通の小勢を足さない（織田の旗の小勢・見せかけの軍勢を出さない。kaito AQ4・AT）
  // 11/27 cloud-07（描かずの通し act：十任務に足した後の段〔小倉丸の取り返し・明神丸の城兵・麓の物見・渡しの番〕で 499〜548秒に倒れる回が続いた）：千石堀・太田と同じ刃の後の猶予（囲まれた時は共通の決まりで縮む・kaito 11/19。敵は変えない）
  meleeGrace: { rate: 1, burst: 1, interval: 3 },
  // 11/28 クラウド 一宮の持ち主：続きの段（段8 の後）は組の打ち込み 0.07 でも、本人の一太刀の床（命の五割×八割×半分＝足軽の一突き二十余り）が打ち消していた
  //   （描かずの追跡：足軽の一突きの元は1足らずで命は26減る。act bot 501秒 麓の物見の足軽の一突き五つ・九秒で百→0）→ 続きの段だけ床の下限を三割に（一突き十二ほど。敵の数・段は同じ）
  // 11/28 06:10 UTC クラウド 一宮の持ち主：0.3 でも act bot 2本中1本が「麓の物見」（侍1・足軽5）に一突き十二ずつ四十秒で百→0（510秒）→ 下限の0.25 と、場面の床の倍（八割まで）を続きの段だけ（一突き八ほど。敵の数・段は同じ）
  // 11/28 10:00 UTC クラウド 一宮の持ち主：act bot 526秒、段7「水を求めて打って出た城兵」の侍の一太刀24 が続いて倒れた（床の下限が段8 からだけだった）→ 小倉丸の後の二段（取り返し・水の尽きた城）にも同じ床（敵の数・段は同じ）
  // 12/12 18時 クラウド 一宮の持ち主（act bot --mobile 1807 の2戦目 539秒 段6（付け入り）倒れ：搦手の門 (-14,92) で『小倉丸の加勢』の足軽の一突き二十・『搦手の門の守兵』の侍の一太刀24 を
  //   十一秒で重ねられ九十六→〇。組の打ち込みは 0.08・0.12 なのに床が打ち消していた）→ 付け入りの段（step 5）にも同じ床（敵の数・段・刻限は同じ）。?k1212ich6=0 で前
  floorGmMin: (rt) => (rt.flags.step >= (ICH6 ? 5 : 6) ? 0.25 : undefined),
  floorMult: (rt) => (rt.flags.step >= (ICH6 ? 5 : 6) ? 0.8 : 1),
  // 12/19 09時 UTC クラウド 一宮の持ち主（act bot --mobile 0828 の★★『兵が戦場の外に出た』『一息で飛んだ』30回：味方の新手 (30,-309)→端 −282）：
  //   描かずの追跡 _t05_edgetrace で 530・542・719・722秒に前を埋める味方の新手 十二人が (-209,305) 等の端の外へ移された＝共通の spawn_hide が
  //   ずれを持ち場（anchor）から測り、生まれた所との差だけ外へ出ていた。伏見・道明寺・諏訪原と同じく、ずれを生まれた所から測る（?f11edge=0 で前）
  f11Edge: true,
  world: {
    ...(WK > 1 ? { groundHalf: Math.round(180 * WK), moveLim: Math.round(176 * WK) } : {}),   // K834：倍の河原（入る所 z −269・布陣の表）が地面と動ける所に入るように
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    namedKacchu: TOYO_HACHISUKA_KACCHU,
    seed: 1585, time: 'day', muddy: 0.15, fogFar: 440,
    waterSlow: true,  // 鮎喰川を渡る間は遅くなる（地面と同じ速さで歩けた。11/8 critic60 一8）
    hatDropRate: 0,   // 持ち主の無い陣笠が地面に転がって残った（11/8 critic60 九4）
    // 11/18 23:10 クラウド 持ち主 ⑥（874×402 の写真 350秒）：坑道の口の坂に倒れた指物が拡大した黒い平板で何枚も斜めに浮いて見えた。共有の皺のある布へ畳む
    crumpledFlags: true,
    muddyCastleFloor: 0.8,   // 曲輪の内は白い砂利でなく踏み固めた土（雪かコンクリートに見えた。11/8 critic60 八1）
    clearAir: true,   // 札は「晴れ」。谷が真っ白な霧に沈み、尾根の城も見えなかった（11/8 critic60 八1・四5）。晴れた日の澄んだ空気に
    // fogFar だけでは共通の画質補正で霧が手前へ戻る。河原から城山までの見通しを保つ（兵の描画距離は変えない）。
    clearAirFar: 440,
    paths: [ROAD, VALLEY_ROAD, KARAMETE, OTE],
    height,
    // 鮎喰川は一宮の前で広い河原を流れる大きな川。流れの幅を八から十二へ（前は小川に見えた。浅瀬でどこでも渡れる深さのまま）
    streams: [{ pts: RIVER, w: 12, depth: 0.7 }],
    // 河原は白い砂利、山は夏の濃い緑
    tint(x, z, h, c) {
      const rd = distToPolyline(x, z, RIVER);
      if (rd < 26) { const k = (1 - rd / 26) * 0.75; c.setRGB(c.r * (1 - k) + 0.62 * k, c.g * (1 - k) + 0.6 * k, c.b * (1 - k) + 0.54 * k); }
      else if (h > 10) { const k = Math.min(1, (h - 10) / 20) * 0.45; c.setRGB(c.r * (1 - k) + 0.12 * k, c.g * (1 - k) + 0.26 * k, c.b * (1 - k) + 0.1 * k); }
    },
    clear: (x, z) => Math.hypot(x - SPAWN.x, z - SPAWN.z) < 16 || Math.hypot(x - FORT.x, z - FORT.z) < 18 || Math.hypot(x - WATER.x, z - WATER.z) < 14 || Math.hypot(x - ADIT_FRONT.x, z - ADIT_FRONT.z) < 17 ||   /* 11/18 坑道の口を守る段（330秒）：後ろの目の右三分の一を斜面の杉の葉が塞いだ。守る輪（14歩）の外まで払う */
      Math.hypot(x - HONJIN.x, z - HONJIN.z) < 14 ||
      Math.max(Math.abs(x - WATER_HUT.x), Math.abs(z - WATER_HUT.z)) < 7 ||
      inCastle(x, z, 6) || distToPolyline(x, z, OTE) < 4 || distToPolyline(x, z, ROAD) < 5 || distToPolyline(x, z, VALLEY_ROAD) < 8 || Math.hypot(x - VALLEY.x, z - VALLEY.z) < 14 ||   /* 11/18 谷の口の伏兵の場：後ろのカメラの左上を斜面の杉の枝が塞いだ（140秒）。道の幅8・谷の口14歩を払う */ distToPolyline(x, z, KARAMETE) < 16 ||   /* 11/19 07:15 クラウド 持ち主（写真 330秒）：山道から九m の本人の後ろの目の右半分を杉の幹が塞いだ→12→16m */ Math.hypot(x + 48, z - 74) < 17 ||   // 搦手の押し戻しの場は木を払う（11/18 iMac 検品：450秒に林の枝と幹が画面の左半分を塞いだ。後ろのカメラが杉の中に入らない幅）
     
      Math.hypot(x - HON_GATE.x, z - HON_GATE.z + 6) < 16 ||
      Math.hypot(x + 16, z - 104) < 18,   // 12/05 17時 クラウド一宮 ⑥（写真 455秒・段8 本丸の口の前）：切岸の外の葉の塊が後ろの目の左半分を塞いだ。段8 の場から十八m は木を生やさない   // 搦手の門の前は切り開いた斜面（前は門の前まで杉が茂り、門の前で木に阻まれて立ち往生した。11/6 描いた通し）
    trees: 900, tufts: 2400,
    treeDensity: (x, z) => (distToPolyline(x, z, RIVER) < 26 ? 0 : height(x, z) > 9 ? 1.3 : 0.25),
    // 退路は本丸の口の内（-16,114）まで。南の塀の先を退場条件にすると、
    // 逃げ切った残兵も終点に溜まり続ける。見えず追手もいない時だけ共通処理が外す。
    fleeOut: (x, z, team) => team === 1 && (z > 170 || (Math.abs(x + 16) < 4 && z > 112)),
  },
  sides: { a: { name: '羽柴秀長の軍', mon: 'toyotomi', faction: 'oda' }, b: { name: '長宗我部方（一宮城）', mon: 'chosokabe' } },
  minutes: 15, expectMin: 15,
  // 12/12 21時 クラウド一宮の持ち主（重さ・perf_1211 の表 20時の④）：江村親俊の騎馬を 325.8秒に作っていた（25ms・19時の先作り prewarmLooks の後も、形の置き場から追い出されて馬を作り直す）。
  //   今福の木村重成と同じく、戦の作り置き（army_reserve.js の def.reserve・same）に入れ、出る時は置き場の軽い形と馬を渡す。姿・数・強さ・出る時は同じ。?k1212ichrs=0 で前
  reserve: K1212ICHRS ? [{ team: 1, faction: 'oda', type: 'busho', same: true, o: { ...CHOSO, name: '江村親俊', horse: true, invuln: true } }] : [],
  camPull: 0.8,   // 11/18 iMac 検品：240秒に肩越しが本人の背へ寄りすぎ、兜が画面の真ん中を塞いだ。少し後ろへ引いて、行き先と周りの兵も写す
  depth: ichiDepth, lethal: true,   // 武将の備（t05_ichinomiya/depth.js）と命懸けの戦場（lethal.js）
  noCavalryMix: true,   // 寺の境内・山城の狭い道：共通の「敵の組に騎馬を混ぜる」をしない（路地と山道で馬の突きに何度も倒された）
  date: () => '天正十三年七月　初秋・晴れ',   // 旧暦の七月は秋（七〜九月が秋）。暑さは残る

  // 戦の途中の保存（battle_checkpoint.js・K363）：段の流れ（b_depth.js）の番号を段とし、飛ばした段の終わりの出来事（F.step・門・黒田と蜂須賀の手）を音もなく起こして飛ぶ
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => [k, function (rt) {
    const F = rt.flags, D = F.dp;
    if (!D?.on) return;
    for (let j = D.i; j < k; j++) { const s = D.steps[j]; if (s?.resumeEnd) s.resumeEnd(rt, D.mem, true); else if (j === 5) F.step = 5; else if (j === 7) F.step = 7; else if (j === 9) F.step = 8; }
    depthJump(rt, k);
  }]),

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const F = rt.flags;
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は羽柴が team 0（前と同じ）
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false;
    // 11/18 クラウド act bot：十分の戦の終わり（530〜620秒）に、十一〜二十歩先の弓と鉄砲に十ずつ削られ続けて三回中二回倒れた。弾と矢は playerTaken を通らないので、十歩より遠い物だけ六割に（根来寺・千石堀と同じ。近い弾と刃はそのまま）
    { const Pl = rt.player, td = Pl.takeDamage; Pl.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const far = s?.pos && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) > 10; return td.call(this, s && !s.isStruct && m && far ? a * 0.6 : a, s); }; }
    // 11/28 09:30 UTC クラウド 一宮の持ち主（K582）：act bot 3本中1本、続きの段「渡しの番」で小倉丸の塀の外 (-8,89) に二十秒立ち、塀の内の足軽の槍に背から突かれ続けて倒れた（554秒）。
    //   槍の突きは塀を越えて届くが、本人の側からは塀越しの敵は斬れない（遊ぶ人も同じ）。続きの段の間だけ、塀越しの刃は浅く（四割）し、どこから来たかを覚えて bot を塀から離す（敵の数・段は同じ）
    { const Pl = rt.player, td2 = Pl.takeDamage; Pl.takeDamage = function (a, s) { const F2 = rt.flags; const melee = s?.pos && !s.isStruct && F2.step >= 8 && this.u.hitKind !== 'gun' && this.u.hitKind !== 'arrow'; const wall = melee && rt.army?.wallBetween?.(s.pos, s.team, this.u.pos); const d = td2.call(this, wall ? a * 0.4 : a, s); if (d > 0 && melee) { if (wall) { F2._wallHitT = rt.t; F2._wallHitFrom = { x: s.pos.x, z: s.pos.z }; } else { F2._meleeT = rt.t; F2._meleeFrom = s; } } return d; }; }
    // 印は一つだけ（kaito AS・AT・AV15）：行き先は頭上の金の▼（#goal-sign）に任せ、白い旗のピンは描かない。この戦の間だけ効く
    yield 1; if (typeof document !== 'undefined' && !document.getElementById('t05-one-mark')) {
      const st = document.createElement('style'); st.id = 't05-one-mark';
      // 共通の行き先表示と field-clean は名札の親まで隠す。将ごとの表示判定を生かし、この戦では名前を残す。
      st.textContent = 'html body #hud:has(#h-prog[data-battle="t05_ichinomiya"]):has(#goal-sign:not([hidden])) #mission-goal:not(.fire-action):not(.talk-action) svg{display:none!important}' +
        'html body #hud:not(.photo):not(.ending):has(#h-prog[data-battle="t05_ichinomiya"]) .field-names{display:block!important}' +
        // 共通の battle-order は人数と台詞も隠す。開城の会話が用意されていても読めないため、この戦だけ表示を戻す。
        'html:root body #hud#hud#hud:not(.photo):not(.ending):has(#h-prog[data-battle="t05_ichinomiya"]) #tugbar:not([hidden]){display:flex!important}' +
        'html:root body #hud#hud#hud:not(.photo):not(.ending):has(#h-prog[data-battle="t05_ichinomiya"]) #subtitle:not([hidden]):not(:empty){display:block!important}';
      yield 1; document.head.appendChild(st);
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield* buildStage(rt);
    yield* toyoForces(rt);   // K661：羽柴方の布陣（c06 は側を入れ替えて同じ関数を呼ぶ）
    // 12/12 19時 クラウド一宮の持ち主（重さ・spawn_scan 描かず iPhone 見なし 40ms 越え）：300秒 江村親俊の旗本の一人目 27ms・342秒 黒田官兵衛 39ms・蜂須賀家政 37ms
    //   ＝途中で初めて出る名のある将の姿（馬・具足・旗）をその場で作っていた。読み込みの間に同じ見た目を一度作って消す（鳶ヶ巣・千石堀と同じ prewarmLooks）。数・強さ・出る時は同じ。?k1212ichpw=0 で前
    yield 1; if (K1212ICHPW) {
      try { yield 1; yield* prewarmLooksK(rt, [
        { team: SH.choso, list: look([{ type: 'busho', n: 1, o: { name: '江村親俊', horse: true } }, uS(1)]) },
        { team: SH.toyo, o: { flag: 'kuroda' }, list: [{ type: 'busho', n: 1, o: { name: '黒田官兵衛', horse: true, flag: 'kuroda' } }, uS(1)] },
        { team: SH.toyo, o: { flag: 'hachisuka' }, list: [{ type: 'busho', n: 1, o: { name: '蜂須賀家政', horse: true, flag: 'hachisuka' } }, uS(1)] },
        // 12/12 21時：段4 の金掘り衆（担ぎの籠と鶴嘴を負う人足）の一人目の作りが 329秒に 21ms（その一コマ 43ms）。同じ姿を先に作る。?k1212ichrs=0 で前
        // 同じく江村親俊の脇へ足す馬廻（lord_retinue.js が見えない所で足す馬つきの侍・家の具足だけ）の一騎目が 22〜33ms。同じ姿を先に作る
        ...(K1212ICHRS ? [{ team: SH.choso, list: [{ type: 'samurai', n: 2, o: { armor: FACTION.oda?.busho ?? FACTION.oda?.armor, horse: true } }] }] : []),
        // 12/12 22時 クラウド一宮（_t05_spawnwho 描かず iPhone 見なし）：段7 の『江村の侍大将』（徒・兜・槍）の一人目の作りが 690秒に 16ms。同じ姿を先に作る。?k1212ichsd=0 で前
        ...(typeof location !== 'undefined' && /[?&]k1212ichsd=0(&|$)/.test(location.search) ? [] : [{ team: SH.choso, list: look([{ type: 'busho', n: 1, o: { name: '江村の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear' } }]) }]),
        // 同じく depth_reserve の『味方の新手』（家 toyotomi・足軽大将の侍が頭）の侍の一人目が 87秒に 10ms。同じ姿を先に作る。?k1212ichsd=0 で前
        ...(typeof location !== 'undefined' && /[?&]k1212ichsd=0(&|$)/.test(location.search) ? [] : [{ team: SH.toyo, o: { faction: 'toyotomi' }, list: [{ type: 'samurai', n: 1, o: { ashiTaisho: 1 } }, { type: 'ashigaru', n: 1 }] }]),
        // 12/12 23時 クラウド一宮（spawn_scan 描かず iPhone 見なし）：開城の『谷忠澄』と供の侍の一人目の作りが 736秒に 47ms（その一コマ 61ms）。同じ姿を先に作る。?k1212ichsd=0 で前
        ...(typeof location !== 'undefined' && /[?&]k1212ichsd=0(&|$)/.test(location.search) ? [] : [{ team: SH.toyo, list: [{ type: 'busho', n: 1, o: { ...CHOSO, name: '谷忠澄' } }, { type: 'samurai', n: 1, o: { ...CHOSO, keep: true } }] }]),
        ...(K1212ICHRS ? [{ team: SH.toyo, list: [{ type: 'porter', n: 1, o: { flag: null, hat: 'none', kosode: 1, kosodeCol: 0x5a4c3a, obi: 0x2e261c, horse: false, porterLoad: minerLoad() } }] }] : []),
      ]); } catch (e) { /* その時に作る */ }
      yield;
    }
    const n = RANKS[rt.G.rank]?.squad;
    yield 1; if (n) rt.makeSquad({ x: SPAWN.x + 2, z: SPAWN.z - 4 }, 0, [{ kind: 'spear', n }]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.after(10, () => { if (!F.ending) F.t0 = rt.t; });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    depthStart(rt, ctxOf(rt), steps(rt), () => ichinomiya.envoy(rt));
    ichiIntro(rt);
  },

  update(rt, dt) {
    const F = rt.flags;
    // 配置につく歩きで座る姿勢が解けても、本陣で止まれば座り直す。
    if (F.hidenaga?.alive && !F.hidenaga.target && !(F.hidenaga.moving > 0.15)) F.hidenaga._crouch = true;
    KIT.backTick(rt);
    depthTick(rt, dt);
    // 12/19 16時 クラウド 一宮の持ち主（act bot --mobile 1639 の POSLOG：続きの四段とも、寄せた組のすぐ立つ先の二人だけが本人から九十〜百二十五m 先に居て、
    //   一コマ二人ずつ後から立った者は十〜三十m に居た。遠い出所の選び（K153F）も待ちも0回）：続きの段の寄せは tokugawa_more の hideFrom が本人の三十六m 内・同じ高さ・
    //   画面に見えない所を選んで立てるのに、同じコマの終わりの最後の関所（spawn_hide lastGate の「本人の六十m 内」）が先の二人を城の奥の群れへ移し、
    //   組頭が本丸の塀の向こうから来ず、段の決めの数が残って百秒の打ち切り（〔失〕）になっていた。
    //   立てた所が画面に見えない時だけ、その組を移さない（popOk・見える所なら今まで通り移す）。数・強さ・刻限は同じ。?k1219ichpop=0 で前
    if (F.k652m === 'on' && !K1219ICHPOP_OFF && rt.camera) for (const g of F.dp?.cur?.groups || []) {
      if (!g || g._k1219pop || g.team !== 1) continue;
      g._k1219pop = true;
      if (!K1219ICHBB_OFF && g.anchor && Number.isFinite(g.anchor.x)) g._k1219from = { x: g.anchor.x, z: g.anchor.z };   // 立てた所（下の呼び戻しの行き先）
      const c = g.units?.find((u) => u.alive && !u.gone)?.pos;
      if (!c) { g._k1219pop = false; continue; }
      if (c && Number.isFinite(c.x) && !seenSpot(rt, c.x, c.z, 14)) g.popOk = true;
    }
    escortTick(rt);
    wallStuckAllies(rt);
    eastStuckAllies(rt);
    if (!K1223ICHPILE_OFF) pileAllies(rt);
    cagedFleers(rt);
    // 11/30 stall_kick 係 iMac（K659：k564_mem_mobile の表で携帯の本物の兵 286・描かずの数え 30秒 278・300〜390秒 317〜322・ほぼずっと 250 越え）：
    //   元は本人から百m 外で持ち場に待つ味方（布陣の表の備・行軍の列）。携帯だけ、上限を越える間は見えない所で待つ味方の名の無い徒の兵を外す。
    //   敵・秀長の旗本・正勝の旗本（本陣と話す相手）は減らさない。パソコンは今まで通り
    //   11/30 stall_kick 係 Mac（K659 の残り：携帯 mem_budget 330 描かずで山 309）：百m 外で見えない持ち場の組は四人まで（loFar 100）、
    //   寄せ（move・attack）の途中でも狙いが無く見えない所の『羽柴の備』の小組は四人まで（fill）。前に見えている組と斬り合う組は減らさない
    //   11/30 22:50 UTC stall_kick 係 Mac（K659 の残り：上の直しの後も mem_budget 300 --mobile 描かずで山 274・五秒ごとの数えで 40秒 262＝備が一コマで立ち、三秒ごとの間引きを待つ間だけ越える）：
    //   天王寺・岡山と同じく、携帯で上限を越えたコマは待ちを〇にしてその場で下の二つの間引きを回す（外す兵の選び方は今まで通り）
    if (TOUCH_T05 && F._tkCapT != null) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; if (n > 250) { F._tkCapT = 0; F._t05CapT = -9; } }
    try { takatoMemCap(rt, dt, { cap: 250, loFar: 100, fill: /^羽柴の備 /, fillLo: 4, skip: (g) => g.team !== 0 || g === F.honjin || g === F.masakatsu }); } catch (e) { /* そのまま */ }
    //   それでも越える間は、秀長の旗本・正勝の旗本も本人とカメラから百m 外の時だけ名の無い徒の兵を十二人まで外す（秀長・正勝・旗・馬は残す）
    if (F._tkCapT != null && !(rt.t - (F._t05CapT ?? -9) < 3)) { F._t05CapT = rt.t; try { t05CampCap(rt); } catch (e) { /* そのまま */ } }   // _tkCapT は携帯の時だけ立つ
    // 11/21 クラウド k365-cloud-07（司令塔：act 521秒の終いの段で、城山の備の刃と鉄砲に囲まれて倒れた）：搦手から小倉丸・本丸の段（step 4 から）は、
    //   本人が深手で囲まれるか撃たれ続けたら、四十五 m 内の味方の組を本人の横へ寄せる（cloud-21 の sideGuard・o.shot。敵は変えない）
    // 11/21 cloud-07（章の通し 位3・携帯 act で 73秒・145秒に倒れた：K467 で太くした砦の加勢に囲まれた）：麓の砦の段から寄せる
    sideGuard(rt, { shot: true });
    // 12/13 00時 クラウド 一宮の持ち主（12/12 22:40・22:41 の【未】：act bot --mobile 2222・2234 で続きの段「山の砦から撃つ長宗我部の鉄砲組」が百秒の打ち切りで〔失〕）：
    //   _t05_moretrace で、刃の者が討たれた後、残った鉄砲足軽が間合いを取って搦手の高み（本人より五m 上・塀の向こう (-16,111)）へ下がり、撃ち続けて本人が届かなかった。
    //   刃の者が尽きるか出て二十五秒たてば、残る鉄砲足軽は弾を撃ち尽くして脇差を抜き、本人へ斬り込む（K639 の「詰められたら刀を抜く」と同じ形。数・強さは同じ）。?k1213ichgun=0 で前
    if (F.k652m && !K1213ICHGUN_OFF && !(rt.t - (F._k1213gT ?? -9) < 1)) {
      F._k1213gT = rt.t;
      const me = rt.player?.u;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.name !== '砦の鉄砲組' || !g.count || g.routed || g._k1213g) continue;
        g._k1213t0 ??= rt.t;
        const blade = g.units.some((u) => u.alive && !u.gone && u.type !== 'gun');
        if (blade && rt.t - g._k1213t0 < 25) continue;
        g._k1213g = true;
        for (const u of g.units) if (u.alive && !u.gone && u.type === 'gun') { u.gunAmmo = 0; if (!u.sidearm) rt.army.drawSidearm?.(u); }
        if (me?.alive) { g.focus = me; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 14); }
      }
    }
    // 12/13 01時 クラウド 一宮の持ち主（00:55 の【未】：act bot --mobile 0102 の二戦目 POSLOG で、続きの段「山の砦から撃つ長宗我部の鉄砲組」五人が出て十秒で
    //   周りの味方に二人まで討たれて崩れ（本人の討ち0・C.pend も later も0）、K780 の「本人がした」が満たせず百秒の打ち切りで〔失〕。人も「敵が居ないのに任務が終わらない」になる）：
    //   根来の路地の最後の組（t04_negoro/sobo.js 0.1）と同じく、続きの段で寄せた組は本人でない者からの傷を 0.08 倍にする（本人の刃はそのまま・数と強さは同じ）。
    //   四分の一では足りなかった：0108 の印の流しで「麓の物見」五人が出て四秒で味方の鉄砲に命百→三十まで削られ、深手で背を向けて崩れた（傷の出所 Agun）。?k1213ichtnp=0 で前
    // 12/19 05時 クラウド 一宮の持ち主（act bot --mobile 0454 819秒〔失〕＝続きの段の終わり「北の道を落ちて行く城兵を止めよ」が百秒の打ち切り）：
    //   描かずの数えで、続きの四段とも寄せた組の先の二人（すぐ立つ組頭）が本人から八十五〜九十六m 後ろに狙い無しで残り（_88,_89・_91,_86・_96,_95）、
    //   後から一コマ二人ずつ立った者だけが本人へ来た。組頭が来ないと段の決めの数が残り打ち切りになる。段に入って八秒たてば、
    //   百四十m 内で塀を挟まない遅れた者は本人を狙って寄る（数・強さ・刻限は同じ）。?k1219ichstr=0 で前
    if (F.k652m === 'on' && !K1219ICHSTR_OFF && !(F._k1219sT > rt.t)) {
      F._k1219sT = rt.t + 1;
      const P = rt.player?.u, C = F.dp?.cur;
      if (P?.alive && C) {
        C._k1219t0 ??= rt.t;
        if (rt.t - C._k1219t0 >= 8) for (const g of C.groups || []) for (const u of g.units || []) {
          if (!u.alive || u.gone || u.fleeing || u.target === P || (u.target && u.target.alive)) continue;
          const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
          if (d > 45 && d < 140 && !rt.army.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; continue; }
          // 12/24 05時 同じ持ち主：四十五m 内で塀を挟んで相手の無い者は、本人を相手にし口の回り道（ichDoor・doorVia）で回り込む。?k1224ichfd=0 で前
          if (d <= 45 && t05_ichinomiya._ichDoorOn && rt.army.wallBetween(u.pos, u.team, P.pos)) { t05_ichinomiya._ichDoorOn(rt); if (rt.army.doorVia) { u.target = P; u.aiT = 0; continue; } }
          // 12/19 18時 クラウド 一宮の持ち主（17:05 の【次】①：act bot --mobile 1651 の二戦目、見えない所が無く待ち切れて見える所に立った組を、
          //   最後の関所（spawn_hide lastGate）が城の奥の群れ（本人から百十六m・二十m 下・塀の向こう）へ移し、組が来ずに段が締まらず八十秒の〔失〕）：
          //   段に入って八秒たっても七十五m より遠い・塀の向こう・百四十m 外の者は、本人にも立てた所にも画面が向いていない時だけ、一人ずつ立てた所へ戻す
          //   （立てた所が本人から十五〜六十m の時だけ。戻った者は上の決めで本人へ寄る）。数・強さ・刻限は同じ。?k1219ichbb=0 で前
          const fr = g._k1219from;
          if (!K1219ICHBB_OFF && fr && !u._k1219bk && d > 75 && rt.camera) {
            const df = Math.hypot(fr.x - P.pos.x, fr.z - P.pos.z);
            if (df > 15 && df < 60 && !seenSpot(rt, fr.x, fr.z, 14) && !seenSpot(rt, u.pos.x, u.pos.z, 4)) {
              const k = (F._k1219bkN = (F._k1219bkN || 0) + 1) % 9, nx = fr.x + (k % 3 - 1) * 2.5, nz = fr.z + ((k / 3 | 0) - 1) * 2.5;
              u.pos.x = nx; u.pos.z = nz; if (u.mesh) { u.mesh.position.x = nx; u.mesh.position.z = nz; } if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
              // 12/20 04時：見えない所の戻しは意図した移し（warpedOnce・当たりの覚え _cpx も新しい所に・高さも地面に）。act bot 0419 の751秒★「一息で飛んだ」がここ
              u.pos.y = rt.world.heightAt(nx, nz); u._cpx = nx; u._cpz = nz; u.warpedOnce = true;
              u._k1219bk = true; u.target = P; u.aiT = 0;
            }
          }
        }
      }
    }
    // 12/19 21時 クラウド 一宮の持ち主（act bot --mobile 2035・2041 の〔失〕二本＝799秒・790秒「山の砦から撃つ長宗我部の鉄砲組」が百秒の打ち切り）：
    //   POSLOG_X で、段に入って十二秒で鉄砲組は二人だけ残り二人とも背を向けて逃げ（spent＝段の組は尽きた）、本人は段の場で速0 のまま
    //   討ち取り0・場に居た秒も立ち止まりで数えられず（K780）、敵の居ない場で八十八秒待って負けた。人も「敵が居ないのに任務が終わらない」になる。
    //   続きの段で組が二人以下・皆逃げになって五秒たっても本人が討っていない時は、残った者は退き場を失って踏み止まり、本人へ斬り掛かる
    //   （数・強さ・刻限は同じ。本人が討てば段が締まる）。?k1219ichlast=0 で前
    if (F.k652m === 'on' && !K1219ICHLAST_OFF && !(F._k1219lT > rt.t)) {
      F._k1219lT = rt.t + 1;
      const P = rt.player?.u, C = F.dp?.cur, gs = C?.groups || [];
      if (P?.alive && gs.length && gs.every((g) => !g || !g.count || g.routed || g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing))) {
        C._k1219lt0 ??= rt.t;
        if (rt.t - C._k1219lt0 >= 5) for (const g of gs) {
          if (!g || !g.count) continue;
          let n = 0;
          for (const u of g.units) {
            if (!u.alive || u.gone || u.dying || u.downed || u.dragging || u.surrender) continue;
            if (u.fleeing) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined; u.woundOut = false; u.rearWound = false; u.moveTo = null; u.confused = 0; }
            if (u.type === 'gun' && !u.sidearm) { u.gunAmmo = 0; try { rt.army.drawSidearm?.(u); } catch (e) { /* そのまま */ } }
            u.target = P; u.atk = null; u.aiT = 0; n++;
          }
          if (n) { g.routed = false; g.wavered = false; g.noRout = true; g.morale = Math.max(g.morale || 0, 80); g.focus = P; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 140); }
        }
      } else if (C) C._k1219lt0 = undefined;
    }
    // 12/24 04時 クラウド 一宮の持ち主（act bot --mobile 0436 POSLOG_X：続きの段「麓の道の長宗我部の物見を討て」五人が出て十秒で味方に二人討たれ、
    //   共通の決め（b_depth：組が四人を切ると不退転を外し士気を十五に）で残る三人が一人ずつ背を向け〔個人の逃げ〕組ごと崩れ、本人は一人も討てず
    //   場を移す決め（k1220ichclr）で歩いて済んだ。上の踏み止まり（k1219ichlast）で向き直っても次のコマで共通の決めがまた崩し、崩れ・向き直りを繰り返した）：
    //   続きの段の斬り合いでは、出て六十秒の間、段の組の兵は一人ずつ背を向けない（army_morale の turnBack。組の数・強さ・刻限・深手の退きは同じ。本人が討てば段が締まる）。?k1224ichstand=0 で前
    if (F.k652m === 'on' && !K1224ICHSTAND_OFF && !(F._k1224sT > rt.t)) {
      F._k1224sT = rt.t + 0.5;
      const C = F.dp?.cur, A = rt.army;
      if (C && A && C.s?.kind === 'fight' && rt.t - (C.t0 ?? rt.t) < 60) for (const g of C.groups || []) for (const u of g?.units || []) if (u.alive && !u.gone && !u.fleeing) u.turnBack = Math.max(u.turnBack || 0, A.time + 1.5);
    }
    // 12/20 00時 クラウド 一宮の持ち主（act bot --mobile 0037-2 の二戦目 888秒〔失〕：続きの段「山の砦から撃つ長宗我部の鉄砲組」四人が出て十三秒で
    //   味方に討たれ・深手で退き（生きた組の兵0＝上の踏み止まりも掛からない）、本人は段の場 (-6,110) の内に立ったまま討ち0・二十秒より長く一歩も動かず、
    //   K1211C の「場へ自分の足で来て十秒」も数えられず、敵の居ない場で七十五秒待って負けた。人も「敵が居ないのに任務が終わらない」になる）：
    //   段の組が尽きて三秒、本人が討っておらず段の場の十二m 内に居る時は、段の場（▼）を組の居た方へ二十五m 先の同じ高さ・塀を挟まない所へ移す
    //   （本人がそこへ歩いて場を取れば共通の決まり〔十秒〕で済む。数・強さ・刻限は同じ。一つの段に一度）。?k1220ichclr=0 で前
    if (F.k652m === 'on' && !K1220ICHCLR_OFF && !(F._k1220cT > rt.t)) {
      F._k1220cT = rt.t + 1;
      const P = rt.player?.u, C = F.dp?.cur, gs = C?.groups || [];
      if (P?.alive && C && C.s?.kind === 'fight' && !C._k1220mv && gs.length && C.at && !(C.later?.length) && !(C.pend?.length)) {
        const live = gs.some((g) => g && (g.units || []).some((u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.evacuatedWound));
        if (live) { for (const g of gs) for (const u of g?.units || []) if (u.alive && !u.gone) { C._k1220last = { x: u.pos.x, z: u.pos.z }; break; } C._k1220t0 = undefined; }
        else if ((rt.stats?.kills || 0) - (C.k0 || 0) < 1 && Math.hypot(P.pos.x - C.at.x, P.pos.z - C.at.z) < 12) {
          C._k1220t0 ??= rt.t;
          if (rt.t - C._k1220t0 >= 3) {
            const L = C._k1220last, d = L && Math.hypot(L.x - P.pos.x, L.z - P.pos.z) > 3 ? Math.atan2(L.x - P.pos.x, L.z - P.pos.z) : Math.atan2(-P.pos.x, -P.pos.z);
            let to = null;
            try { to = T05_MORE.t05_ichinomiya?.fromAt?.(rt, P.pos, d) || null; } catch (e) { to = null; }
            if (to && Math.hypot(to.x - P.pos.x, to.z - P.pos.z) >= 15) { C._k1220mv = true; C.at = { x: to.x, z: to.z }; C.goal = C.at; C.clearT = 0; }
          }
        }
      }
    }
    // 12/24 09時 クラウド 一宮の持ち主（act bot --mobile 描かず 0922 の698秒〔失〕：続きの段「北の道を落ちて行く城兵を止めよ」の五人を味方が三十七秒で討ち尽くし、
    //   本人は小倉丸の東の塀の外 (-3,94) に居て、段の場（▼）は塀の向こうの小倉丸の内 (-17,96)・十四m。上の場の移し（k1220ichclr）は十二m 内だけで掛からず、
    //   本人は塀に当たって動けず、K1211C の「場へ自分の足で来て十秒」も数えられないまま六十秒待って負けた。人も「塀の向こうのピンへ行けない」になる）：
    //   段の組が尽きて三秒、本人が討っておらず段の場の四十四m 内で場との間に塀がある時は、場を本人の側の十〜十六m 先（塀を挟まない・同じ高さ・歩ける）へ移す
    //   （本人がそこへ歩いて十秒居れば済む。数・強さ・刻限は同じ。一つの段に一度）。?k1224ichwc=0 で前
    if (F.k652m === 'on' && !K1224ICHWC_OFF && !(F._k1224wT > rt.t)) {
      F._k1224wT = rt.t + 1;
      const P = rt.player?.u, C = F.dp?.cur, gs = C?.groups || [], A = rt.army;
      if (P?.alive && A?.wallBetween && C && C.s?.kind === 'fight' && !C._k1224wc && !C._k1220mv && gs.length && C.at && !(C.later?.length) && !(C.pend?.length)) {
        const live = gs.some((g) => g && (g.units || []).some((u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.evacuatedWound));
        const dAt = Math.hypot(P.pos.x - C.at.x, P.pos.z - C.at.z);
        if (live || (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || dAt < 6 || dAt > 44 || !A.wallBetween(P.pos, P.team, C.at)) C._k1224w0 = undefined;
        else {
          C._k1224w0 ??= rt.t;
          if (rt.t - C._k1224w0 >= 3) {
            const H = (x, z) => rt.world.heightAt(x, z), y0 = P.pos.y ?? H(P.pos.x, P.pos.z), d = Math.atan2(C.at.x - P.pos.x, C.at.z - P.pos.z);
            let to = null;
            for (const r of [12, 10, 14, 16]) { for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
              const x = P.pos.x + Math.sin(d + da) * r, z = P.pos.z + Math.cos(d + da) * r;
              if (Math.abs(H(x, z) - y0) >= 3 || rt.world.walkable(x, z) === false || A.wallBetween(P.pos, P.team, { x, z })) continue;
              to = { x, z }; break;
            } if (to) break; }
            if (to) { C._k1224wc = true; C.at = to; C.goal = to; C.clearT = 0; }
          }
        }
      }
    }
    // 12/25 09時 クラウド 一宮の持ち主（act bot --mobile 描かず 0930 の POSLOG_X：続きの段「麓の道の長宗我部の物見を討て」五人が出て十〜十五秒で本人の討ち0のまま
    //   5→4→3→0 と味方に討たれ、段が本人の手でなく済んで K780『持ち場で一人も討たず』で負け〔0923 の 527秒〕。上の 0.08 倍は組を初めて見たコマに居た者だけに掛かり、
    //   後から一コマ二人ずつ立つ者には掛かっていなかった）：段の組の者には、後から立った者にも一秒ごとに同じ 0.08 倍を掛ける（数・強さ・本人の刃は同じ）。?k1225ichtn2=0 で前
    if (F.k652m === 'on' && !K1213ICHTNP_OFF) for (const g of F.dp?.cur?.groups || []) if (g && (!g._k1213tnp || (!K1225ICHTN2_OFF && !(g._k1225tnT > rt.t)))) { g._k1213tnp = true; g._k1225tnT = rt.t + 1; for (const u of g.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.08; }
    // 11/21 cloud-07（章の通し 位3 で 155〜167秒に倒れた＝前の段の傷を抱えたまま次の段の塊に当たる）：段が変わる時に手当ての一息（命を八割五分まで戻す。cloud-41 の d12 と同じ形・敵は変えない）
    { const me = rt.player?.u; if (me?.alive && F._ihStep !== F.step) { F._ihStep = F.step; const mx = me.maxHp || 110; if (me.hp < mx * 0.85) me.hp = mx * 0.85; } }
    // 11/21（司令塔：②西の谷の口に人なし）：河原の奥の遠い羽柴の備（ic16・ic17）を、開戦の初めに谷の口の手前の両脇（林の縁の内）へ立て直す（K285 の内・総数同じ）
    if (!F._fjRestand) fujinRestand(rt, /^ic1[67]$/, [[-90, -34], [-50, -34], [-96, -46], [-44, -46]].map(([x, z]) => ({ ...wp(x, z), facing: 0 })));
    // 11/18 クラウド持ち主（act bot 154秒「羽柴秀長の旗本 10/9・13/9＝人数が初めより多い」13回）：床几の本陣は兵を足さない備。
    //   遠くの間引きで初めの数が下がった後に兵が戻ると越える→越えた時は初めの数を合わせる（根白坂と同じ直し）
    for (const g of [F.honjin, F.masakatsu]) if (g && g.count > g.initial) g.initial = g.count;
    // 11/19 04:10 クラウド 持ち主（act bot 273秒の★「号令『突撃』で組12人中 逃8・士気0」＝今夜三度目・段4〜5 の山道）：
    //   本人が「突撃」を下知した時は、組の傷の浅い逃げ者は声に応じて得物を取り直し戻る（根白坂と同じ・下知ごとに一度。深手・倒れはそのまま）
    const lc = rt.player?.lastCmd;
    if (lc && lc !== F._t05Lc && rt.squad) {
      F._t05Lc = lc;
      if (lc.id === 'attack') for (const u of rt.squad) {
        if (!u.alive || u.gone || u.isPlayer || !u.fleeing || u.downed || u.woundOut || u.rearWound || u.dragging || u.hp < u.maxHp * 0.35) continue;
        if (u.wpnKind === 'none' || !u.wpn) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        const g = u.group; if (g?.routed) { g.routed = false; g.wavered = false; g.morale = Math.max(g.morale || 0, 60); }
        u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
        u.squadRallyTo = null; u.squadRallySince = null; u.moveTo = null; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2;
      }
    }
    if (F.step === 3) waterTick(rt);
    if (F.step >= 3 && !F.ending) castleGuns(rt);
    // 二陣は竹束の下側を順に通り、陰で射撃してから次の竹束へ進む。
    const cover = F.allies[2];
    if (cover && F.coverControlled && (F.step !== 5 || F.ending || F.coverLeg >= COVER_ROUTE.length)) {
      cover.noAI = F.coverAI; cover.keepMoveOrder = F.coverKeepMoveOrder;
      Object.assign(cover, F.coverOrders);
      cover.aggro = F.coverAggro; cover.dest = null; F.coverControlled = false;
      cover.order = 'attack';
    }
    if (F.step === 5 && cover?.count && !F.ending && (F.coverLeg || 0) < COVER_ROUTE.length) {
      // 竹束で止まる三秒も、共通の采配で敵へ走り出さない。
      if (!F.coverControlled) {
        F.coverAI = cover.noAI; F.coverKeepMoveOrder = cover.keepMoveOrder; F.coverAggro = cover.aggro;
        F.coverOrders = { formation: cover.formation, colW: cover.colW, roadColumn: cover.roadColumn,
          fire: cover.fire, onArrive: cover.onArrive };
        F.coverControlled = true; cover.noAI = true;
        // 二陣も門幅に収まる二列で進む。射撃と以前の到着処理で足を止めない。
        cover.formation = 'column'; cover.colW = 2; cover.roadColumn = true; cover.onArrive = null;
        // 武将に続く共通の前進も止め、竹束を順に使う下知を保つ。
        cover.keepMoveOrder = true; cover.dest = null;
        // 共通の攻撃段が先に門へ置いた要を、実際の隊の位置へ戻す。
        // 要だけを竹束へ飛ばさず、移動先へ走らせる。
        const c = cover.center();
        cover.anchor = { x: c.x, z: c.z };
      }
      const leg = F.coverLeg || 0, at = COVER_ROUTE[leg];
      if (cover._coverAt !== at) {
        // 経路の点を要と共有すると、移動処理が経路そのものを書き換える。
        cover._coverAt = at; F.coverWait = 0;
        for (const u of cover.units) if (u.alive) { u.target = null; u.aiT = 0; }
      }
      // 竹束の陰から押し出された隊にも、同じ竹束へ戻る下知を出す。
      cover.order = 'move'; cover.dest = at; cover.aggro = 6; cover.fire = false;
      // 縦隊の中心は先頭より後ろにあるため、竹束へ四m以内には届かない。
      // 要の到着と各兵の持ち場で判定し、射撃待ちの間も列の向きを保つ。
      if (Math.hypot(cover.anchor.x - at.x, cover.anchor.z - at.z) < 0.5 &&
          (F.coverWait || rt.army.groupArrived(cover))) {
        cover.order = 'hold'; cover.dest = null;
        cover.fire = F.coverOrders.fire;
        if (!F.coverWait) F.coverWait = rt.t + 3;
        if (rt.t >= F.coverWait) F.coverLeg = leg + 1;
      } else F.coverWait = 0; // 押し出された時間は、竹束の陰で射撃した三秒に数えない。
    }
    // 12/05 16:40 UTC クラウド 一宮の持ち主（⑥の写真 455秒・段8 本丸の口）：味方五十人が本人の四m 内に詰まり、カメラが陣笠の頭の上へ押し上げられ本人が見えなかった。
    //   段7〜8（F.step 6〜7）、二秒ごとに本人の四m 内の味方を数え、十八人を越えたら、本人の組でなく斬り合っていない味方の組（中心が八m 内）を本人の左右七m・三m 後ろへ構え直させる（数・敵・段は同じ）
    if ((F.step === 6 || F.step === 7) && rt.t >= (F._crowdT || 0) && rt.player?.u?.alive) {
      F._crowdT = rt.t + 2;
      const pu = rt.player.u, px = pu.pos.x, pz = pu.pos.z;
      let n = 0;
      for (const u of rt.army.units) if (u.alive && u.team === 0 && u !== pu && Math.abs(u.pos.x - px) < 4 && Math.abs(u.pos.z - pz) < 4 && Math.hypot(u.pos.x - px, u.pos.z - pz) < 4) n++;
      if (n > 18) {
        const mine = new Set(rt.squad || []);
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g.routed || !g.units) continue;
          if (g.units.some((u) => mine.has(u)) || g.units.some((u) => u.alive && u.atk)) continue;
          const c = g.center();
          if (Math.hypot(c.x - px, c.z - pz) > 8) continue;
          const side = (F._crowdN = ((F._crowdN || 0) + 1) % 2) ? 1 : -1;
          g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null; g.keepMoveOrder = false;
          g.anchor = { x: px + side * 7, z: pz - 3 };
          for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
        }
      }
    }
    // 付け入りで寄せ手が門に取り付いたら、門の脇の鉄砲は小倉丸の奥へ退く（撃たれ続けて門の前で物陰に釘付けになり、四十五秒で段が流れた。11/6 描いた通し）
    if (F.step === 5 && F.cGuns && !F.gunsOff && Math.hypot(rt.player.u.pos.x - HON_GATE.x, rt.player.u.pos.z - HON_GATE.z) < 12) {
      F.gunsOff = true;
      for (const g of F.cGuns) withdraw(g);
      // 江村も旗本と本丸へ退く。討てない城将が入城口で斬り続けないようにする。
      withdraw(F.emura);
    }
    // 11/28 クラウド 一宮の持ち主：続きの段（段8 の後・麓の物見〜北の落ち道）で本人に当たるのは名の無い組（打ち込みの倍 1 のまま・続きの段の 0.07 が掛からない）だけだった
    //   （描かずの追跡：段8 から終いまで 本人への打ち込み 名の無い組 40回・540・一撃最大18。act bot 501秒 麓の物見の横で九秒に百削られ倒れた）→ 名の無い城方の組は続きの段の 0.07 に揃える
    if (F.step >= 8 && (F.noNameDmgT ?? -1) <= rt.t) {
      F.noNameDmgT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.name && !(g.dmgMult <= 0.07)) g.dmgMult = 0.07;
    }
    // 12/05 11時 クラウド一宮：act bot 517秒、段7（取り返し）の小倉丸の内 (-31,102) で『長宗我部の城山の備 1 二』の足軽に一突き三十余りで九十六削られ倒れた（江村の手は四十二）。
    //   水を断たれた城の奥の備も、小倉丸の後（段6〜8）は門の内の新手と同じ浅さ（0.2）にする（数・置き場・江村の手は変えない）
    // 12/05 20時 クラウド一宮：描かずの追跡で付け入り（段6）が刻限の百三十秒まで延びた＝段の入りに本人が西の斜面 (-96,104) にいて、
    //   山道の西へ下りて来た『長宗我部の城山の備』十六人と九十秒斬り合い、門 (-16,90) へ向かわなかった。付け入りは水を断たれて退く城兵の背に付く段なので、
    //   西の斜面へ下りた城山の備も搦手の門から城の奥へ退かせる（withdraw・門を通る退路。数・強さは同じ）。本人はその背を追って門へ寄る
    if (F.step === 5 && (F.shiroBackT ?? -1) <= rt.t) {
      F.shiroBackT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || g._ichiWithdraw || !/^長宗我部の城山の備/.test(g.name || '')) continue;
        const c = g.center();
        if (c.x < -36 && c.x > -130 && c.z > 55 && c.z < 115) withdraw(g);
      }
    }
    // 12/12 16時 クラウド 一宮の持ち主（act bot --mobile 1558 の403秒 段5（押し戻し）倒れ：山道の西 (-72,75)→(-83,104) で『長宗我部の城山の備 9 二』の足軽に一突き二十を四度・十二秒で百→〇。
    //   押し戻しの段の打って出る城兵は一太刀 0.1 なのに、城山の備だけ既定の 1 のままだった）：城山の備の浅さ（0.2）を押し戻しの段（F.step 4）にも掛ける（数・置き場・動きは同じ）。?k1212ich4=0 で前
    // 12/19 21時 クラウド 一宮の持ち主（act bot --mobile 2049 の二戦目 429秒 段4（湧き水で金掘り衆を守る）の水の手の西 (-101,48) で倒れ＝『長宗我部の城山の備 10』の
    //   侍の一太刀二十七と足軽の一突き四十を同じ秒に受け九十→十六、九・十の備に囲まれて十九秒で〇）：押し戻しの段と同じ浅さ（0.2）を、水の手を守る段（F.step 3）の
    //   城山の備と名の無い城方の組にも掛ける（数・置き場・動きは同じ）。?k1219ich3=0 で前
    if ((F.step === 4 || F.step === 3 && !/[?&]k1219ich3=0\b/.test(typeof location !== 'undefined' ? location.search : '')) && (F.shiroDmgT ?? -1) <= rt.t && !/[?&]k1212ich4=0\b/.test(typeof location !== 'undefined' ? location.search : '')) {
      F.shiroDmgT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.count && /^長宗我部の城山の備/.test(g.name || '') && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
      // 12/19 15時 クラウド 一宮の持ち主（13:50 の【未】③：act bot --mobile 1333 の457秒 段5（搦手の山道）倒れ＝名の無い城方の組の侍の一太刀四十八を三度）：
      //   付け入り（段6）と同じく、名の無い城方の組（共通の作りの継ぎ足し・塀の裏の撃ち手）も押し戻しの段では 0.2 に（数・置き場・動きは同じ）。?k1219ich5=0 で前
      if (!/[?&]k1219ich5=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const g of rt.army.groups) if (g.team === 1 && g.count && (!g.name || g.k826) && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
    }
    if (F.step >= 5 && F.step <= 7 && (F.shiroDmgT ?? -1) <= rt.t) {
      F.shiroDmgT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.count && /^長宗我部の城山の備/.test(g.name || '') && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
      // 12/12 12時 クラウド 一宮の持ち主（act bot --mobile 1157 の4戦に3戦が段7（取り返し）で倒れた：受けた傷は鉄砲 233・136・76＝共通の『塀の裏の城方の鉄砲衆』（K826・wall_volley.js）が
      //   六〜十七m から一発二十八を重ねた）：水を断たれた城の撃ち手も、門の鉄砲（0.2）・城山の備と同じ浅さにする（撃つ数・据える所・音・煙は同じ）。?k1212ichk826=0 で前
      if (!/[?&]k1212ichk826=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const g of rt.army.groups) if (g.team === 1 && g.k826 && g.count && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
      // 12/12 12:30 同（act bot --mobile 1224 の589秒 段7 倒れ：受けた傷 侍235・二十秒で命七十五→二十五。江村親俊の旗本（侍三人）だけ打ち込みの倍が既定の 1 のまま）：
      //   江村の旗本も城の内の兵と同じ 0.2 に（江村は討てないまま・数・置き場・退き方は同じ）。?k1212ichemu=0 で前
      if (F.emura?.count && !(F.emura.dmgMult <= 0.2) && !/[?&]k1212ichemu=0\b/.test(typeof location !== 'undefined' ? location.search : '')) F.emura.dmgMult = 0.2;
      // 12/19 23時 クラウド 一宮の持ち主（act bot --mobile 2329 の三戦に二戦が段7（取り返し）で倒れた＝715秒・821秒。段7 の入りは手当てで命九割五分なのに、
      //   三十秒で七十削られた。受けた傷の多くは任務の江村の手（一太刀 0.05〜）でなく『長宗我部の城山の備 1・2・8・9・10』（0.2）と名の無い城方の組＝任務の外の兵が任務の敵の四倍強かった）：
      //   小倉丸の取り返しと本丸の口の段（F.step 6・7）は、城山の備・『新手』・名の無い城方の組（江村の旗本の外の城方の全部）を 0.1 に（数・置き場・動きは同じ。
      //   2336 の 682秒 倒れ＝搦手の門の口で『新手』と城山の備 2・7・8・12 に囲まれた）。?k1219ich67=0 で前
      if (F.step >= 6 && !/[?&]k1219ich67=0\b/.test(typeof location !== 'undefined' ? location.search : '')) for (const g of rt.army.groups) if (g.team === 1 && g.count && g !== F.emura && !(g.dmgMult <= 0.1)) g.dmgMult = 0.1;
    }
    // 11/18 クラウド 持ち主：act bot 665秒、門の前 (-21,90) に四十秒立つ間に「新手」77・「遠くの備」39 の矢と突きで倒れた（門の守兵は6だけ）。
    // 水を断たれた城の内の兵は門の守兵（0.18）と同じく浅くする。付け入りの段の間だけ、毎秒一度だけ見る
    if (F.step === 5 && (F.inDmgT ?? -1) <= rt.t) {
      F.inDmgT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.count && (g.name === '新手' || g.name === '遠くの備') && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
      // 11/28 クラウド 一宮の持ち主：act bot 392秒、付け入りで名の無い城方の四人の組の矢に二十秒削られ倒れた（6戦に1）。
      //   櫓の上の守り（perch の「〜の守り」）と名の無い組の矢玉も、門の内の新手と同じ浅さにする（門の守兵・加勢・江村は変えない）
      for (const g of rt.army.groups) if (g.team === 1 && g.count && (!g.name || /の守り$/.test(g.name)) && !(g.dmgMult <= 0.2)) g.dmgMult = 0.2;
      // 11/18 夜50-11：act 592秒、小倉丸の中 (-22,105) で「遠くの備」の矢と槍に86削られて倒れた（門の守兵は27）。
      // 水を断たれた城の奥の備は、本人が二十五m まで寄ったら本丸へ退く（守兵と加勢は残す。開城の前の崩れ）
      const me = rt.player.u.pos;
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && (g.name === '新手' || g.name === '遠くの備')) {
        const c = g.center(); if (Math.hypot(c.x - me.x, c.z - me.z) < 25) withdraw(g);
      }
    }
    // 11/18 クラウド 持ち主：act bot 543秒、命5で小倉丸の加勢に囲まれ倒れた。⑥で命が半分を切って囲まれたら、本人を狙う敵は近い二人（三割半を切ったら一人）だけ残し、
    // ほかは八歩内の味方と組ませる（木津川口・高遠・岩石城と同じ。傷の倍率と敵の数は変えない）
    // 12/20 00時 クラウド 一宮の持ち主（act bot --mobile 0037 の二戦目 704秒 段7（取り返し）倒れ：入りの命九割六分が九秒で五割五分＝江村の手に囲まれ、
    //   その後 (-21,90) で命二割のまま四十秒、城山の備 7・8 の弓・鉄砲・槍と塀の上の矢に削られ続けた）：付け入り（段6）の囲みの間引き（thinMob＝命七割から
    //   本人を狙う飛び道具は一人・刃は二人〔六割で一人〕、半分を切ったら塀の上の矢はそれる）を取り返しの段（F.step 6）にも掛ける（数・強さ・名のある将は同じ）。?k1220ichmob=0 で前
    if ((F.step === 5 || F.step === 6 && !K1220ICHMOB_OFF) && (F.mobT ?? -1) <= rt.t) { F.mobT = rt.t + 0.5; thinMob(rt); }
    // 11/18 17:20 クラウド 持ち主：押し返す段（段5）でも頭の討たれた組が崩れ、324秒の号令「突撃」で逃6（act bot 1回）。
    //   山道で押し戻され・押し返す間も組は本人の旗のもとへ二秒おきに呼び戻す（不退転は付け入りの終わりで元へ）
    if (F.step === 4 && !(F._rallyT > rt.t)) { F._rallyT = rt.t + 2; rallySquad(rt); }
    if (F.step <= 2) lurkTick(rt);
    // 12/26 03時 クラウド 一宮の持ち主（act bot --mobile 描かず 0329 の二戦とも段1『鮎喰川を渡り麓の砦を落とす』が本人の討ち 0 で済んだ＝本人は陣から
    //   二百m 歩いて七十五秒目に砦へ着くが、先に着いた味方が砦の槍組・鉄砲組・加勢を討ち尽くし、着いて十秒立てば済む流れ。K1497「本人がやらないと進まない」）：
    //   段1 の間は砦の守り・加勢の城兵の、本人でない者からの傷を二割半に（後から下りる加勢にも〇・五秒ごと。数・強さ・本人の刃は同じ・共通の takeNonPlayer）。?k1226ichft=0 で前
    // 12/26 07時 同（POSLOG_X 0712：『水を取り返す城兵』書いた十四が二人・『江村親俊の手』十六が〇〜二人＝上限 150 で削られていた）：二つの寄せの波に capKeep（書いた人数まで上限の外・一度きり）。?k1226ichws=0 で前
    // 12/26 07時 クラウド 一宮の持ち主（act bot --mobile 描かず 0700 の二戦とも段4『谷の湧き水で金掘り衆を守る』の本人の討ち 0＝坑道の口へ下りる『水を取り返す城兵』『江村親俊の手』を、
    //   口の前に立つ味方が本人より先に討ち尽くす。K1497「本人がやらないと進まない」）：段4 の間はこの二つの組の、本人でない者からの傷を二割半に（段1 と同じ共通の takeNonPlayer。数・強さ・本人の刃は同じ）。?k1226ichws=0 で前
    if (!K1226ICHWS_OFF && F.step === 3 && !(F._wsT > rt.t)) { F._wsT = rt.t + 0.5; for (const g of rt.army.groups) if (g?.team === 1 && g.count && /水を取り返す城兵|江村親俊の手/.test(g.name || '')) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.25; }
    // 12/26 07時 同（act bot 0700〜0730 の七戦に四戦で段6『搦手の門から小倉丸へ入る』の本人の討ち 0。POSLOG_X 0730：『搦手の門の守兵』書いた十三が二〜五人＝上限で削られ、門の前の味方が先に討つ）：
    //   守兵（十三）・小倉丸の加勢（七）に capKeep（書いた人数まで上限の外・一度きり）、段6 の間は本人でない者からの傷を二割半（共通の takeNonPlayer）。?k1226ichgm=0 で前
    if (!K1226ICHGM_OFF && F.step === 5 && !(F._gmT > rt.t)) { F._gmT = rt.t + 0.5; for (const g of rt.army.groups) if (g?.team === 1 && g.count && /搦手の門の守兵|小倉丸の加勢/.test(g.name || '')) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.25; }
    if (!K1226ICHFT_OFF && F.step === 0 && !(F._ftT > rt.t) && F.dp?.cur?.groups) { F._ftT = rt.t + 0.5; for (const g of F.dp.cur.groups) if (g?.team === 1 && g.count && /砦/.test(g.name || '')) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.25; }
    // 11/19 01:20 クラウド 持ち主（⑥ 写真 100秒）：谷の伏兵の段で、城方の待つ備（depth_reserve の「新手」二十七人）が谷の口の野に
    //   旗を立て横一列に突っ立ち、伏兵の谷が閲兵の列に見えた（11/6 critic60 と同じ痛み）。谷と水の手の段は、待つ間だけ草に身を低く潜める
    //   （動けば army_anim が立たせる。数と置き場と刃は変えない＝厚みはそのまま）
    if ((F.step === 1 || F.step === 2) && !(F._crT > rt.t)) {
      F._crT = rt.t + 0.5;
      for (const g of rt.army.groups) if (g.team === 1 && g.isReserve && g.stay && g.count) for (const u of g.units) if (u.alive && !u.gone && u.type !== 'busho' && !u.target && !(u.moving > 0.15)) u._crouch = true;
    }
    // 12/05 11時 クラウド一宮：act bot で段7 の『江村の侍大将』が本人に寄らず、名のある将の本人の討ち取り0の回が残った（「もっと強い奴と斬り合いたい」）。
    //   侍大将は本人が五十m 内で塀を挟まない間、一秒ごとに本人を狙い直す（組の足軽・数・強さ・刻限は同じ）
    if (F.step === 6 && !(F._emT > rt.t)) {
      F._emT = rt.t + 1;
      const P = rt.player.u;
      if (P?.alive) for (const g of rt.army.groups) if (g.team === 1 && g.count && g.name === '小倉丸を取り返す江村の手') for (const u of (g.noRout = true, g.units)) {   // 足軽が討たれても侍大将は崩れて逃げない（act bot 487・508秒の回：組が三人を割って崩れ、侍大将が生きたまま段が34秒で済んだ）
        if (!u.alive || u.fleeing || u.type !== 'busho' || u.target === P) continue;
        if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 50 && !rt.army.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
      }
    }
    const ma =MASAKATSU_AT[Math.min(6, F.step || 0)];
    if (F.masakatsu && F.masakatsu.count && F.masakatsu._at !== ma) { F.masakatsu._at = ma; F.masakatsu.anchor = { x: ma.x, z: ma.z }; F.masakatsu.order = 'hold'; }
  },

  // 12/24 06時 クラウド 一宮の持ち主（act bot --mobile 描かず 0508 の749秒：段の終わり 551秒で谷忠澄が城を開き「四国平定」まで出た三十秒後に、
  //   共通の逆寄せ（k780）が『長宗我部方（一宮城）の侍大将を討て』で始まり、開いた城の兵が取って返して来た＝筋が逆）：
  //   段（続きの段も）を終えたら先に逆寄せ（城兵の最後の打って出）を済ませ、崩した後に谷忠澄が開城を申し出る
  // 本丸の前：谷忠澄が開城の使者として出てくる
  envoy(rt) {
    const F = rt.flags;
    if (F.ending) return;
    //   続きの段（toyotomi_more の moreSteps が envoy を包む）を済ませた後、先に逆寄せ（城兵の最後の打って出）を済ませ、崩した後に谷忠澄が開城を申し出る。?k1224ichls=0 で前
    if (!/[?&]k1224ichls=0(&|$)/.test(globalThis.location?.search || '')) {
      rt.tracker.main = true;
      if (jikanHold(rt, { scriptedEnd: true }, 1)) { F.ichAwaitWave = true; return; }
    }
    F.ending = true; fallB(rt);
    // 12/25 01時 クラウド 一宮の持ち主：開城の三十秒は戦の段取り（def.update）が止まる回があり（act bot 0112：757・790秒に崩れた『取って返す新手』十八〜十九人が本人の二十五m 内に逃げ足のまま）、
    //   崩れた城兵の降り（cagedFleers）が回らなかった → 開城の間は時計（rt.after）で一秒ごとに回す。?k1225ichcf=0 で前
    if (!CF25_OFF) { const cfLoop = () => { if (rt.ended || rt.aftermath) return; cagedFleers(rt); rt.after(1, cfLoop, true); }; rt.after(1, cfLoop, true); }
    // 入城を果たした後の開城の会話では、残った攻撃で任務達成が討死に変わらないようにする。
    rt.player.u.invuln = true;
    for (const g of rt.army.groups) if (g.team === 1 && g.count) withdraw(g);
    // 塀に隠れない曲輪の内側で使者を迎え、台詞と帰城の動きを見せてから締める。
    const pp = rt.player.u.pos;
    // まず主人公の向いている先で迎える。
    const yaw = rt.player.yaw || 0;
    const meet = { x: Math.max(-26, Math.min(-6, pp.x + Math.sin(yaw) * 6)), z: Math.max(94, Math.min(103, pp.z + Math.cos(yaw) * 6)) };
    // 塀際で外を向くと、範囲内へ戻した座標が本人と重なって使者が見えなくなる。
    // その時だけ曲輪の広い側へ離し、操作して姿と名前を確かめられる間合いを残す。
    if (Math.hypot(meet.x - pp.x, meet.z - pp.z) < 4) {
      meet.x = pp.x < -16 ? -8 : -24;
      meet.z = 98;
    }
    const envoy = allyGroup(rt, { name: '開城の使者', anchor: meet, facing: Math.atan2(pp.x - meet.x, pp.z - meet.z), width: 2, fixed: true, noAI: true, peaceful: true, keepMoveOrder: true, order: 'hold', noRout: true, aggro: 0, seekRange: 0, fullStrength: true },
      [{ type: 'busho', n: 1, o: { ...CHOSO, name: '谷忠澄', invuln: true } }, { type: 'samurai', n: 2, o: { ...CHOSO, keep: true } }]);
    // 共通の勝鬨で開城の会話を上書きせず、十二秒間は主人公を動かせる。
    rt._closing = { at: rt.t + 30, info: { scriptedEnd: true }, delay: 1 };
    rt.banner('一宮城、開城', '谷忠澄が城を開き、白地城の元親へ降伏を説きに戻る');
    // 12/24 11時 クラウド 一宮の持ち主（09時の開城の写真：逆寄せを崩した後も右上が済んだ『13 侍大将を討て』のまま替わらず、開城の三十秒に今の行いが無かった）：
    //   開城の間は右上の今の一行を『谷忠澄の開城を見届けよ』にする（hud_goals の def.k780AfterText・字は今の一行だけ・判定は同じ・?k1224ichkj=0 で前）
    F.ichKaijo = true;
    // 元親は阿波の西の白地城にいて、ここにはいない。谷は白地へ戻って降伏を説き、元親は怒ったが重臣に諫められて降った（七月下旬）
    rt.after(0.5, () => rt.say('谷忠澄', '水が尽きた。これ以上は兵が死ぬだけじゃ', 2.6));
    rt.after(3.2, () => rt.say('羽柴秀長の使番', '殿より。城を開けば、土佐一国は上様に取りなす、との仰せ', 2.8));
    rt.after(6.2, () => rt.say('谷忠澄', '白地の城へ戻り、殿に降るよう説きまする', 2.6));
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '水の手を断ち、一宮城を開かせた', pts: 15 }; }, '一宮城を開かせた');
    rt.after(12, () => {
      // 会話を聞き、使者の姿と名を確かめる十二秒間は曲輪内で待つ。
      // 小倉丸の奥（z105）で止めず、開いた本丸の口を通って帰す。
      // 塀際から奥へ直進すると北面の塀に当たるため、門の正面を経由する。
      envoy.fixed = false; envoy.order = 'path'; envoy.dest = null;
      // 護衛も一列で門を通る。会話時の横並びのままでは門脇の塀へ向かう。
      const c = envoy.center();
      envoy.formation = 'column'; envoy.colW = 1; envoy.roadColumn = true; envoy.followColumnRoad = true;
      envoy.path = [[c.x, c.z], [-16, 104], [-16, 110], [-16, 114]]; envoy.pathIdx = 1;
      envoy.onArrive = (g) => { g.order = 'hold'; g.path = null; g.dest = null; };
    });
    // 城主を討って終わらせない：防衛線が崩れ、元親が継戦を諦めて降る（七月）。四国平定
    // 戸次川の伏線（docs/hetsugigawa_spec_1109.md）：十河存保（讃岐。秀長の手に付いて四国を攻めた）と、元親の嫡男 信親の名を先に聞かせる
    // 十河本人はこの曲輪にいない。姿の無い将を話し手にせず、使番が言葉を取り次ぐ。
    rt.after(9.2, () => rt.say('羽柴秀長の使番', '十河殿より。元親の嫡男、弥三郎信親は若いが強い。降っても侮れぬ、との事', 2.8));
    rt.after(12, () => rt.say('羽柴秀長の使番', '白地の元親、降伏を申し出ました！　阿波・讃岐・伊予を返し、土佐一国を守るとの事', 4));
    rt.after(16.5, () => rt.banner('四国平定', '羽柴の大軍が四国を一つにした'));
    rt.after(18, () => rt.say('羽柴秀長の使番', '本陣の殿より。戦わずに済む所は戦わぬ。上様の天下は、もう目の前じゃ、との仰せ', 4));
    rt.after(23, () => rt.say('蜂須賀正勝', '次は九州か。島津は長宗我部より手強いと聞く', 4));
  },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.banner('一宮城、落ちず', why);
    rt.finish({ failureReason: why }, 6);
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (F.ekStep !== F.step) { F.ekStep = F.step; F.ekBase = F.ek || 0; }
    if (v.team === 1) F.ek++; else F.ak++;
    KIT.carrion(rt, v);
  },
};
const ichinomiya = t05_ichinomiya;

// 兵数は諸説。秀長の阿波勢は五万余、城兵は九千余（谷忠澄の伝え・解説は「一万近く」）。比はおよそ五対一
t05_ichinomiya.force = (rt) => {
  const F = rt.flags;
  // 段や開城だけで兵を失わせない。討死の記録に対応する分だけ減らす。
  // 11/18 クラウド K358：討った数×30 だと200秒で 9,000→5,790、開城の前に 0 近くまで減って「籠もる九千が開城」と食い違う。
  //   六段の進みで減らし（開城で四割残る）、段の中は討った数で少しずつ
  const st = Math.max(0, Math.min(6, F.step || 0)), k = Math.min(1, ((F.ek || 0) - (F.ekBase || 0)) / 50);
  const b = Math.round(9000 * (1 - 0.6 * (st + k * 0.9) / 6));
  return { a: Math.max(0, 50000 - (F.ak || 0) * 20), a0: 50000, b, b0: 9000 };
};
t05_ichinomiya.history = '天正十三年（1585）六月、羽柴秀吉は弟の秀長を総大将に、甥の秀次らと合わせて大軍を四国へ送った。阿波へ渡った秀長は、長宗我部元親の家臣、谷忠澄・江村親俊らが守る一宮城を囲んだ。\n秀長は城の水の手を断ち、城兵は水に苦しんだと伝わる。七月、谷忠澄は城を開き、元親のもとへ戻って降伏を説いた。元親は降り、土佐一国だけを許された。\n砦・水場・尾根の道の置き場、両軍の人数、台詞は遊びのための推定である。';
t05_ichinomiya.botBrain = (b, inp, { goTo }) => {
  inp.quickCmd = null;
  if (!b.player.u.alive || b.flags.ending) return;
  depthBot(b, inp, goTo);
  const u = b.player.u;
  // 11/28 14:20 UTC クラウド 一宮の持ち主（K582）：act bot 3本中1本、続きの段「落ちる城兵」の侍に門の西の塀際 (-23,91) で背から一太刀十ずつ二十秒斬られ、
  //   振り向かずに倒れた（599秒・見-1.0）。命が半分を切って退く間（dpBack）も同じ（14:30 547秒・砦の鉄砲組の侍に背から斬られ立ち止まった）。遊ぶ人と同じく、塀を挟まず斬ってきた間近の敵へ向き直って斬り返す（敵の数・強さ・段は同じ）
  if (b.flags.step >= 8 && b.flags._meleeT > b.t - 2) {
    const o = b.flags._meleeFrom;
    if (o?.alive && !o.fleeing && o.pos && Math.abs(o.pos.y - u.pos.y) < 3) {
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < 3.5) {
        inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
        b.player.yaw = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d > 2.4) inp.k.add('KeyW');
        inp.guardHold = false; inp.leftPressed = d < 3.2 && Math.random() < 0.5;
        return;
      }
    }
  }
  // 共通の頭が選んだ退き先を保つ。回復後は共通の頭が退避を解く。
  // 12/12 04時 クラウド一宮：段4（坑道の口）で気力が二割を切って退くと、歩きでは気力が12前後から戻らず、動く味方の後ろを追って
  //   北西へ七十〜九十m さまよい、守りの時計が26秒で止まったまま百五十秒を超えた（描かずの追跡 _t05_s4trace2.mjs）。act bot では段4 が262秒・その間に櫓門の鉄砲で倒れた。
  //   深手でない気力切れの退きは、十四m 内に敵がいなければ、その場で立ち止まって息を整える（立てば一秒22戻り、二秒ほどで退きが解ける）
  if (b.flags.dpBack) {
    const p = b.player, D = b.flags.dp;
    const treat = u.hp < u.maxHp * (D?.ctx?.botTreatAt ?? 0.5) && p.treatmentLeft > 0 && !p.bandaged;
    //   段4 の退き先（生きた味方の四m 後ろ）は、北西の後詰の塊や小倉丸の下まで流れ、本人が城の内 (-40,114) で倒れた（act bot 1142秒）。坑道の口から二十m を超えたら、退かずに口へ歩いて戻る
    //   段3（水の手の番兵）でも同じ退きで北西 (-163,125) まで流れて倒れた（描かずの追跡）。段3 は湧き水の前から二十六m で戻す
    const c4 = b.flags.step === 3 || b.flags.step === 2 ? D?.cur : null;
    if (!treat && c4?.at && (c4.inT || 0) < 52 && Math.hypot(u.pos.x - c4.at.x, u.pos.z - c4.at.z) > (b.flags.step === 2 ? 26 : (c4.botRadius || 14) + 6)) {
      //   西の外 (-122,48) から真っ直ぐ東へ向くと番小屋の並びに当たって百秒進めなかった（描かずの追跡）→溜めの南の前 (-104,30) を経て口へ
      const via = u.pos.x < -102 && u.pos.z > 36;
      inp.leftPressed = false; inp.runHeld = false; goTo(p, inp, via ? -104 : c4.at.x, via ? 30 : c4.at.z, 3); return;
    }
    // 12/12 13:45 クラウド一宮：付け入り（段6）で気力が二割を切った退き（dpBack）が、味方の後ろを追って小倉丸の西の外から本丸の西を南へ (-48,148) まで流れ、
    //   城山の備 7 の中で倒れた・本丸の南の塀に当たって八百秒（描かずの追跡 _t05_s5trace・act bot 1316・1325）。深手でない退きは門の正面 (-16,80) へ歩いて戻る
    //   （小倉丸の西の角は (-36,80) を経る・本丸の側は本丸の口から）。?k1212ichbk=0 で前
    if (K1212BK && !treat && b.flags.step === 5 && !inOgura(u.pos.x, u.pos.z) && !onOguraFloor(b, u.pos) && Math.hypot(u.pos.x - HON_GATE.x, u.pos.z - HON_GATE.z) > 14) {
      inp.leftPressed = false; inp.runHeld = false;
      if (K1212HM && honSide(u.pos)) { const off = Math.abs(u.pos.x - OGURA_IN.x) > 2.5 && u.pos.z > 110; goTo(p, inp, OGURA_IN.x, off ? 113 : OGURA_IN.z, 1); return; }
      const via = u.pos.x < -34 && u.pos.z > 84;
      goTo(p, inp, via ? -36 : HON_GATE.x, via ? 80 : 80, 2); return;
    }
    if (!treat && !p.mounted && !b.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.noTarget && !o.woundOut && !o.isStruct)) {
      inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      inp.guardHold = false; inp.runHeld = false; inp.leftPressed = false;
    }
    return;
  }
  // 砦の柵に当たりがあるため、谷へ直進せず南の口から出る。
  if (b.flags.step === 1) {
    // 12/09 クラウドす K834：柵の輪は半径13。14m 内を「砦の中」と見ると、輪の西の外（13.2m）に立つ本人を柵越しに真ん中へ歩かせ、柵に当たったまま千秒（act bot・広げた河原）→輪の内（12m）だけ
    if (b.flags._fortExit === undefined) b.flags._fortExit = Math.hypot(u.pos.x - FORT.x, u.pos.z - FORT.z) < 12 ? 0 : 2;
    // 12/12 13時 クラウド一宮：段2 の途中で斬り合いに引かれて柵の輪の内へ戻った bot が、西の谷へ真っ直ぐ向いて柵の西 (37,-80) に当たったまま1260秒（act bot 1234-2）。
    //   12時台に試した「真ん中へ戻す」は真ん中の東の櫓 (FORT+7,+6) に当たって詰まった→輪の内へ戻ったら、櫓の西を通る (FORT.x−3, FORT.z+6) から南の口へ出す。
    //   二十五秒で出られなければ諦めて普段の頭へ（輪の出入りを繰り返さない）。?k1212ichfx2=0 で前
    const fx2 = !/[?&]k1212ichfx2=0\b/.test(typeof location !== 'undefined' ? location.search : '');
    const fd = Math.hypot(u.pos.x - FORT.x, u.pos.z - FORT.z);
    if (fx2 && b.flags._fortExit === 2 && fd < 12.4 && u.pos.z < FORT.z + 8 && !(b.flags._fortGiveUp > b.t)) { b.flags._fortExit = 0; b.flags._fortT = b.t; }
    if (fx2 && b.flags._fortExit < 2 && b.flags._fortT !== undefined && b.t - b.flags._fortT > 25) { b.flags._fortExit = 2; b.flags._fortGiveUp = b.t + 40; }
    const fxX = fx2 ? FORT.x - 3 : FORT.x, fxZ = fx2 ? FORT.z + 6 : FORT.z;
    if (b.flags._fortExit === 0 && Math.abs(u.pos.x - fxX) < 2 && (!fx2 || u.pos.z > FORT.z + 2)) b.flags._fortExit = 1;
    if (b.flags._fortExit === 1 && u.pos.z > FORT.z + 16) b.flags._fortExit = 2;
    if (b.flags._fortExit < 2) {
      inp.leftPressed = false;
      goTo(b.player, inp, fxX, b.flags._fortExit === 0 ? fxZ : FORT.z + 19, 1);
      return;
    }
  }
  // 任務の敵を退けた後は、別の備を追い続けず、残った到着条件へ向かう。
  const pending = b.flags.dp?.cur;
  if (pending?.placePending && pending.at) {
    inp.leftPressed = false; goTo(b.player, inp, pending.at.x, pending.at.z, 4); return;
  }
  // 付け入り：遊ぶ人と同じく行き先の▼（搦手の門→小倉丸）へ向かい、斬るのは目の前の敵だけ（逃げる城兵を追って塀の西の外へ回り込み、討たれた。11/6 描いた通し）
  // 続きの段：塀越しに突かれたら、塀から六m 離れる（塀越しの敵は斬れない。上の takeDamage で覚えた所の逆へ）
  if (b.flags.step >= 8 && b.flags._wallHitT > b.t - 1.5 && b.flags._wallHitFrom) {
    const w = b.flags._wallHitFrom, dx = u.pos.x - w.x, dz = u.pos.z - w.z, l = Math.hypot(dx, dz) || 1;
    inp.leftPressed = false; goTo(b.player, inp, u.pos.x + dx / l * 6, u.pos.z + dz / l * 6, 1); return;
  }
  // ⑤押し戻し：山道の持ち場（下・中ほど）から離れて門の下まで上らない
  const cur = b.flags.dp?.cur;
  // 金掘り衆の守備中に城山の備を追うと、守備時間が止まり孤立する。
  if (b.flags.step === 3 && cur?.at && (cur.inT || 0) < 52 && Math.hypot(u.pos.x - cur.at.x, u.pos.z - cur.at.z) > cur.botRadius + 6) { inp.leftPressed = false; goTo(b.player, inp, cur.at.x, cur.at.z, 3); return; }
  if (b.flags.step === 4 && cur?.at && Math.hypot(u.pos.x - cur.at.x, u.pos.z - cur.at.z) > 16) { inp.leftPressed = false; goTo(b.player, inp, cur.at.x, cur.at.z, 3); return; }
  // 塀の内の床に居れば、門の外へ戻さず小倉丸の中へ進む。
  // 小倉丸より南（本丸の側）からは本丸の口の真南 (-16,112) を経て小倉丸の中へ（門の外の坂へ向かうと小倉丸の南の塀に当たる。1316）
  //   本丸の南の塀の外（塀が間にある）にいる時は、本丸と小倉丸の東の外 (6,130)→(6,86) を回って門の正面へ
  if (K1212HM && b.flags.step === 5) {
    const F = b.flags;
    if (F._honEast && (u.pos.z < 90 || b.t - F._honEast > 60)) F._honEast = 0;
    if (!F._honEast && honSide(u.pos) && b.army.wallBetween?.(u.pos, -1, { x: OGURA_IN.x, z: 113 })) F._honEast = b.t;
    if (F._honEast) { inp.leftPressed = false; goTo(b.player, inp, 6, u.pos.x < 3 ? Math.max(u.pos.z, 131) : 86, 1); return; }
    if (honSide(u.pos)) { inp.leftPressed = false; const off = Math.abs(u.pos.x - OGURA_IN.x) > 2.5 && u.pos.z > 110; goTo(b.player, inp, OGURA_IN.x, off ? 113 : OGURA_IN.z, 1); return; }
  }
  if (b.flags.step === 5 && !inOgura(u.pos.x, u.pos.z) && onOguraFloor(b, u.pos)) { inp.leftPressed = false; goTo(b.player, inp, OGURA_IN.x, OGURA_IN.z, 1); return; }
  if (b.flags.step === 5 && !inOgura(u.pos.x, u.pos.z)) {
    // 塀の向こう（小倉丸の内）の敵は斬れない。塀越しに振り続けて門の脇で止まった（11/10）
    // 高い切岸の上の敵や、退却の下知が出た組を相手に門前で振り続けない。
    // 城外同士でも門柱や脇の塀が間にある。届かない敵を理由に入城を止めない。
    // 門の西の塀際 (-21,90) で「目の前の敵」を斬り続けて三百秒動けず、城の内の矢で倒れた（11/18 03:08・03:33 の act）。
    // 門の脇で八秒に一m も動かなければ、目の前の敵を捨てて門の正面の坂へ抜ける（抜けた後は普段の頭へ戻る）。
    const gq = b.flags._gateStuck || (b.flags._gateStuck = { x: u.pos.x, z: u.pos.z, t: b.t, out: 0 });
    if (Math.hypot(u.pos.x - gq.x, u.pos.z - gq.z) > 1) { gq.x = u.pos.x; gq.z = u.pos.z; gq.t = b.t; }
    else if (b.t - gq.t > 8 && Math.abs(u.pos.x - HON_GATE.x) > 2.2 && Math.hypot(u.pos.x - HON_GATE.x, u.pos.z - HON_GATE.z) < 10) { gq.out = b.t + 4; gq.t = b.t; }
    if (gq.out > b.t) { inp.leftPressed = false; goTo(b.player, inp, HON_GATE.x, HON_GATE.z - 8, 1); return; }
    // 12/12 12時 クラウド 一宮の持ち主（act bot --mobile 1204 の2戦目：付け入りの段で本人が門の東三十八m (22,81) で目の前の敵と斬り合ったまま七百八十秒、門へ一歩も寄らず
    //   打ち切りの1260秒まで段が進まなかった。上の門の脇の見張りは門の十m 内だけ）：門から十二m より外で、二十秒のうちに門へ三m 寄れなければ、六秒は敵を捨てて行き先へ歩く（bot だけ）
    if (!/[?&]k1212ichgo=0\b/.test(typeof location !== 'undefined' ? location.search : '')) {
      const dg = Math.hypot(u.pos.x - HON_GATE.x, u.pos.z - HON_GATE.z);
      const gf = b.flags._gateFar || (b.flags._gateFar = { best: dg, t: b.t, out: 0 });
      if (dg < gf.best - 3 || dg <= 12) { gf.best = dg; gf.t = b.t; }
      else if (b.t - gf.t > 20) { gf.out = b.t + 6; gf.t = b.t; gf.best = dg; }
      if (gf.out > b.t) { const d = destOf(b); inp.leftPressed = false; goTo(b.player, inp, d.x, d.z, 1); return; }
    }
    const near = b.army.units.some((o) => o.alive && o.team === 1 && !o.isStruct && !o.noTarget && !o.woundOut && !o.fleeing && !o.group?.routed && Math.abs(o.pos.y - u.pos.y) < 3 && !inOgura(o.pos.x, o.pos.z) && (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2 < 5 && !b.army.wallBetween(u.pos, -1, o.pos, b.player.weapon !== 'sword'));
    if (!near) {
      const d = destOf(b);
      inp.leftPressed = false;
      goTo(b.player, inp, d.x, d.label === '搦手の門' && d.r === 2 ? OGURA_IN.z : d.z, 1);
    }
  }
};

// 右上の一行（stages.js の作りをそのまま使う。共通の表は直さず、ここで足す）
const s = (n) => (rt) => (rt.flags.step ?? 0) >= n;
// 段は史実の順の五つだけ（「敵を何人討つ」で埋めない。kaito AW3・stageGoalsOnly）
// 右上の一行（missionHeading）と同じ言葉・同じ順（言い替えない。kaito 十1）
STAGES.t05_ichinomiya = GOALS.map((g, k) => (k ? [g, s(k)] : [g]));

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(t05_ichinomiya);
// 12/12 07時 クラウド一宮：描かずの追跡（段2〜4）で、本人の頭は持ち場へ歩かせている（goTo の向き 2.6）のに、後に足す鉄砲・弓の避け足（playbot の cover）が
//   毎コマ向きを西へ書き換え、谷の口・湧き水・坑道の口から西へ六十〜九十m 流れて気力が尽き、退き・倒れ（段4 が109〜205秒・討0 の回）になっていた。
//   段2〜4 で持ち場から離れている間（段2 三十m・段3 二十六m・段4 二十m 超）は避け足を足さず、持ち場へ戻るのを先にする（bot だけの直し・遊ぶ人の戦は変わらない）
t05_ichinomiya.botNoCover = (b) => {
  const st = b.flags.step, at = b.flags.dp?.cur?.at, u = b.player.u;
  // 12/12 13:45：付け入り（段6）の気力切れの退きも、門の十四m より外では避け足を足さず門の正面へ戻るのを先に（?k1212ichbk=0 で前）
  if (K1212BK && st === 5 && u && b.flags.dpBack && !inOgura(u.pos.x, u.pos.z) && Math.hypot(u.pos.x - HON_GATE.x, u.pos.z - HON_GATE.z) > 14) return true;
  if (!(st >= 1 && st <= 3) || !at || !u) return false;
  return Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > (st === 1 ? 30 : st === 2 ? 26 : 20);
};

// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：一宮城の戦場を建てる所（buildStage）だけを出す。
//   長宗我部編 c06 は ichiField(rt, { team: 0 }) を呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。豊臣の setup の順は変えない
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：一宮城の両軍の布陣を出す ----
//   toyo＝元の setup が置く羽柴方（秀長の旗本・蜂須賀の手・手勢の先手と二陣・正勝の旗本）、emura＝搦手の門の内の江村親俊の旗本、
//   guns＝小倉丸の塀の内の鉄砲（元の戦では段3から）。陣立ての表は ICHI_DEPTH(flip)。側は t05_ichinomiya/side.js の shSide（c06 は長宗我部が team 0）
export const ICHI_ARMY = {
  *toyo(rt) { yield* toyoForces(rt); },
  emura: emuraOut,
  guns: castleGuns,
  // 他家の戦（c06）用：元の戦では本人と段が羽柴の手を動かす。筋書きの無い他家の戦では、本陣と河原の持ち場に留める
  hold(rt) {
    const F = rt.flags;
    for (const g of [F.honjin, F.masakatsu, ...(F.toyoAllies || [])]) {
      if (!g) continue;
      g.fixed = true; g.stay = true; g.order = 'hold'; g.noFrontline = true; g.noHunt = true; g.guard = true; g.noAllyGoal = true; g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = 0;
    }
  },
};
export const ICHI_DEPTH = (flip) => sideDepth(ichiDepth, flip);
export { SH as ICHI_SH, shSide as ichiSide };
export const ICHI_WORLD = t05_ichinomiya.world;
export function* ichiField(rt, o) { yield* buildStage(rt, o); }
// 行き先を置く物差し（手で数を写さない）。北が −z（鮎喰川の河原）、南が +z（城山）
export const ICHI_AT = { spawn: SPAWN, honjin: HONJIN, fort: FORT, valley: VALLEY, water: WATER, waterFront: WATER_FRONT, adit: ADIT, aditFront: ADIT_FRONT, honGate: HON_GATE, oguraIn: OGURA_IN, karamete: KARAMETE, ote: OTE, low: NG.LOW, mid: NG.MID, up: NG.UP, inOgura };

import { toyotomiMore, MORE as T05_MORE } from './toyotomi_more.js';
import { prewarmLooksK } from './bhelp.js';
{ const d = t05_ichinomiya; if (!d.win && d.envoy) { d.win = d.envoy; toyotomiMore(d, 't05_ichinomiya'); d.envoy = d.win; } }   // K674：開城の使者の締め（envoy）の前に続きの段
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t05_ichinomiya, [['一宮城', HILL], ['水の手', WATER]]);
// 12/23 06時 クラウド 一宮の持ち主（act bot --mobile 0618 二戦＝達成 639・807秒だが、締めの逆寄せ〔k780〕が本人の手で進まなかった）：
//   開城の後の逆寄せの新手が、出所の無いまま一戦目は本人の上（一m）に湧いて五秒ごとに崩れ（八波を四十三秒・討0）、二戦目は城の外の
//   九十五m 先（k830 の見えない所）に立って塀に阻まれ九十m から寄れず、波が百十秒の打ち切りで送られた（五波・討0・止まり九十一秒）。
//   本人が小倉丸の塀の内にいる時は、新手を本丸の奥の隅（本人の側と逆・本丸の口から見えない塀の陰）に組み、本丸の口を通して本人へ寄せる
//   （城方の最後の打って出の形。一波の数・強さ・波の刻は共通のまま）。小倉丸の外（本丸の東の塀の外など）では塀を挟むので前の通り。?k1223ichwp=0 で前
if (!/[?&]k1223ichwp=0(&|$)/.test(globalThis.location?.search || '')) {
  const inCastle = (p) => p && p.x > -31 && p.x < -1 && p.z > 91 && p.z < 109;   // 小倉丸（rectPoly -32..0, 90..106）と本丸の口の内
  // 12/23 11時 クラウド 一宮の持ち主（08:40 の【次】②：小倉丸の外＝本丸の東の塀の外 (-1,126) などでは出所が無く、共通の k830 の九十五m 先に立ち
  //   塀に阻まれ九十m から寄れなかった）：小倉丸の外では、本人と同じ高さ（四m 内）・間に塀も谷も挟まない・画面に映らない十八〜三十m の所を、
  //   城の外の側（本丸から本人へ向かう向き）から先に探して組み、本人へ寄せる。見つからなければ前の通り共通の出所。?k1223ichout=0 で前
  const OUT_ON = !/[?&]k1223ichout=0(&|$)/.test(globalThis.location?.search || '');
  let outAt = null;
  const inHon = (p) => p && p.x > -36 && p.x < -6 && p.z > 110 && p.z < 128;
  const outSpot = (rt, P) => {
    const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
    const dip = (x, z) => { for (let k = 1; k < 8; k++) { const t = k / 8; if (H(P.x + (x - P.x) * t, P.z + (z - P.z) * t) < y0 - 3) return true; } return false; };
    // 12/23 20時 クラウド 一宮の持ち主（18時の【次】②：本人が本丸の西の塀の外 (-41,122) にいると、波が城の外の向き＝坂の下 (-67,111) に組み
    //   十m 下から三十二秒寄れなかった）：本丸の塀の外の十m 内では、塀に沿う向きから近い順（十八→三十m）・高さ三m 内で探す。?k1223ichhw=0 で前
    const HW = !/[?&]k1223ichhw=0(&|$)/.test(globalThis.location?.search || '') && !inHon(P) && P.x > -46 && P.x < 4 && P.z > 104 && P.z < 138;
    const d0 = HW ? Math.atan2(P.x + 21, P.z - 119) + Math.PI / 2 : Math.atan2(P.x + 16, P.z - 98);   // 本丸（小倉丸の真ん中）から本人へ向かう向き（x＝sin・z＝cos）
    for (const r of (HW ? [18, 24, 30] : [30, 24, 18])) for (let i = 0; i < 16; i++) {
      const d = d0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
      const x = P.x + Math.sin(d) * r, z = P.z + Math.cos(d) * r;
      if (inCastle({ x, z }) || (HW && inHon({ x, z })) || Math.abs(H(x, z) - y0) >= (HW ? 3 : 4) || dip(x, z) || rt.world.walkable?.(x, z) === false) continue;
      try { if (wb && wb(P, 0, { x, z })) continue; } catch (e) { continue; }
      if (seenSpot(rt, x, z)) continue;
      return { x, z };
    }
    return null;
  };
  // 12/23 12時 クラウド 一宮の持ち主（11時の【次】③：act bot 1228 二本で逆寄せの波が本人の一〜三m に九度湧いた＝本人が本丸の内 (-23,115)〜(-26,124) にいると
  //   outSpot が塀と見える所で見つからず、共通の k830 も無く、出所が本人の上になっていた）：本丸の内なら小倉丸の奥の隅（本人から遠い方）に組み本丸の口から寄せる。
  //   それでも無ければ、城の決まった出所の中から本人の十五〜七十m・見えない所（無ければ一番遠い所）を選ぶ。?k1223ichfb=0 で前
  const FB_ON = !/[?&]k1223ichfb=0(&|$)/.test(globalThis.location?.search || '');
  const FB = [[-29, 93], [-3, 93], [-9, 125], [-33, 125], [-16, 82], [-40, 100], [8, 100], [-20, 140]];
  const far = (p, L) => L.map(([x, z]) => ({ x, z, d: Math.hypot(x - p.x, z - p.z) })).sort((a, c) => c.d - a.d);
  // 12/23 19時 クラウド 一宮の持ち主（18時の【次】②：act bot 1837 で本人が本丸の西の塀の外 (-41,122)〔本丸と西の堀切の間の細い帯〕にいると、
  //   outSpot は塀と谷で見つからず、fbSpot は城の決まった出所の一番遠い所〔塀の向こう〕を選び、波が十m 下・十八〜二十四m で寄れず三十二秒止まった）：
  //   西の帯の内なら、同じ帯の南北十八〜三十m・同じ高さ（四m 内）・歩ける・見えない所に組み、帯を通して本人へ寄せる（塀を挟まない）。?k1223ichws=0 で前
  const WS_ON = !/[?&]k1223ichws=0(&|$)/.test(globalThis.location?.search || '');
  const inWest = (p) => p && p.x > -50 && p.x <= -36 && p.z > 104 && p.z < 136;
  const westSpot = (rt, P) => {
    const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z);
    for (const dz of [24, -24, 18, -18, 30, -30]) for (const x of [-42, -40, -44]) {
      const z = P.z + dz;
      if (Math.abs(H(x, z) - y0) >= 4 || rt.world.walkable?.(x, z) === false || seenSpot(rt, x, z)) continue;
      return { x, z };
    }
    return null;
  };
  const fbSpot = (rt, p) => {
    if (inHon(p)) return far(p, FB.slice(0, 2))[0];
    if (WS_ON && inWest(p)) { const w = westSpot(rt, p); if (w) return w; }
    const L = far(p, FB).filter((q) => q.d > 15 && q.d < 70);
    return L.find((q) => !seenSpot(rt, q.x, q.z)) || L[0] || null;
  };
  // 12/23 18時 クラウド 一宮の持ち主（16時の【次】②：act bot 1649 の二戦目 668秒の波が本人の七十三m 先に立った＝outSpot も城の決まった出所〔十五〜七十m〕も
  //   無い所に本人がいると出所が null になり、共通の遠い出所に組んだまま本人へ寄せなかった）：それでも無ければ、本人の二十四〜四十m・高さ六m 内・歩ける・
  //   見えない所を城の側から探し（塀は問わない。寄せは k780FocusMe で本人へ）、それも無ければ一番近い城の決まった出所に組む。?k1223ichfar=0 で前
  const FAR_ON = !/[?&]k1223ichfar=0(&|$)/.test(globalThis.location?.search || '');
  const nearSpot = (rt, P) => {
    const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), d0 = Math.atan2(-16 - P.x, 98 - P.z);
    for (const r of [32, 40, 24]) for (let i = 0; i < 16; i++) {
      const d = d0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = P.x + Math.sin(d) * r, z = P.z + Math.cos(d) * r;
      if (Math.abs(H(x, z) - y0) >= 6 || rt.world.walkable?.(x, z) === false || seenSpot(rt, x, z)) continue;
      return { x, z };
    }
    const L = far(P, FB).filter((q) => q.d > 15); return L[L.length - 1] || null;
  };
  t05_ichinomiya.k780WavePlace = (rt, p) => (outAt = inCastle(p) ? { x: p.x > -16 ? -31 : -9, z: 125 } : ((OUT_ON && !(WS_ON && inWest(p)) ? outSpot(rt, p) : null) || (FB_ON ? fbSpot(rt, p) : null) || (FAR_ON ? nearSpot(rt, p) : null)));
  t05_ichinomiya.k780PlacePop = true;
  t05_ichinomiya.k780AfterText = (rt) => (rt.flags.ichKaijo && !/[?&]k1224ichkj=0(&|$)/.test(globalThis.location?.search || '') ? '谷忠澄の開城を見届けよ' : '');   // 12/24 11時 開城の間の右上の一行
  t05_ichinomiya.k780Resume = (rt) => { if (!rt.flags.ichAwaitWave) return false; rt.flags.ichAwaitWave = false; t05_ichinomiya.envoy(rt); return true; };   // 12/24 逆寄せを崩した後に開城
  t05_ichinomiya.k780FocusMe = (rt) => inCastle(rt.player?.u?.pos) || (OUT_ON && !!outAt);
}
// 12/23 15時 クラウド 一宮の持ち主（14時の【次】③：逆寄せの新手が本人へ寄るようにした後、act bot 1043・1048・1117 の四戦中二つで
//   波を重ねる間に命が削れ続け二割を切って『退』で締まった）：道明寺・有岡と同じ口＝組頭の『息を整えよ』の波の間（gap）に命を一割五分だけ戻し
//   （一つの間に一度・八割五分より上は足さない）、新手の刃は本人へ四割（波の数・寄せ・味方への刃・本人の太刀は同じ）。?k1223ichhp=0 で前
if (!/[?&]k1223ichhp=0(&|$)/.test(globalThis.location?.search || '')) {
  // 12/23 20時 クラウド 一宮の持ち主（18時の【次】③：act bot 1837・2010 で逆寄せの波が本人の二十m・塀を挟んだ所で止まり〔止 八十秒・討0〕、
  //   本丸の塀越しに本人へ向いたまま突っ立っていた）：逆寄せの間だけ、城方の徒歩の者は本丸・小倉丸の塀を挟む時、口（本丸の北の口 (-16,110)・
  //   小倉丸の北の口 (-16,106)）をたどって回る（本能寺と同じ共通の doorVia・一人ずつ 0.4 秒に一度）。?k1223ichdoor=0 で前
  const DOOR_ON = !/[?&]k1223ichdoor=0(&|$)/.test(globalThis.location?.search || '');
  const FD_OFF = /[?&]k1224ichfd=0(&|$)/.test(globalThis.location?.search || '');
  const OG_OFF = /[?&]k1225ichog=0(&|$)/.test(globalThis.location?.search || '');
  t05_ichinomiya._ichDoorOn = (rt) => { if (DOOR_ON && !FD_OFF && rt.army && !rt.army.doorVia) rt.army.doorVia = (v, to) => ichDoor(rt, v, to); };
  const inH = (p) => p.x > -36 && p.x < -6 && p.z > 110 && p.z < 128, inO = (p) => p.x > -32 && p.x < 0 && p.z > 90 && p.z < 106;
  const ichDoor = (rt, u, to) => {
    const J = rt._k780j, P = rt.player?.u;
    if (!P || u.team === P.team || !to) return null;
    // 12/24 05時 同じ持ち主（04時の【次】：続きの段「谷川の渡しを守る城方を追い払え」で渡しの番四人が本丸の内の本人の十七〜二十m に
    //   狙い無しで四十五秒立った＝塀を挟むと刃の相手に選べず、寄る道も無い）：続きの段の斬り合いの組の者にも、同じ口の回り道を掛ける。?k1224ichfd=0 で前
    const C = !FD_OFF && rt.flags?.k652m === 'on' ? rt.flags.dp?.cur : null;
    const fu = !!(C && C.s?.kind === 'fight' && u.group && (C.groups || []).includes(u.group));
    if ((!J || J.done) && !fu) return null;
    const a = u.pos, ua = inH(a), ta = inH(to);
    // 12/25 09時 クラウド 一宮の持ち主（act bot --mobile 描かず 0915 の二戦目 624秒〔失〕：続きの段「麓の道の長宗我部の物見を討て」で本人は小倉丸の内 (-19,103)、
    //   物見三人は二十五m 内で本人へ寄せ〔attack〕ながら小倉丸の塀の外に立ち九十四秒届かず、本人も届かず百秒の打ち切り。口の回り道は本丸の塀だけを見ていて、
    //   本丸の外どうしで小倉丸の塀を挟む時は道を教えていなかった）：小倉丸の塀を挟む時は、近い方の口（南の搦手の口 (-16,90)・北の口 (-16,106)）を通す。
    //   東西の脇に居る者は先に角を回る。数・強さ・刻限は同じ。?k1225ichog=0 で前
    if (!ua && !ta && !OG_OFF) {
      const oa = inO(a), ot = inO(to);
      if (oa !== ot) {
        const ref = oa ? to : a, south = ref.z < 98, outZ = south ? 87.5 : 108.5, inZ = south ? 92.5 : 103.5;
        if (oa) return Math.abs(a.x + 16) > 1.6 || (south ? a.z > 93.5 : a.z < 102.5) ? { x: -16, z: inZ } : { x: -16, z: outZ };
        if (ref.z > 89 && ref.z < 107 && (a.x < -32 || a.x > 0)) return { x: a.x < -32 ? -34.5 : 2.5, z: outZ };
        return Math.abs(a.x + 16) > 1.6 ? { x: -16, z: outZ } : { x: -16, z: inZ };
      }
    }
    if (ua === ta) return null;
    if (ua) return Math.abs(a.x + 16) > 1.6 || a.z > 112.5 ? { x: -16, z: 111.5 } : { x: -16, z: 107.5 };
    if (inO(a)) return Math.abs(a.x + 16) > 1.6 || a.z < 103.5 ? { x: -16, z: 104.5 } : { x: -16, z: 112 };
    if (a.z > 105.5 && a.z < 110.5 && a.x > -36 && a.x < -6) return Math.abs(a.x + 16) > 1.6 ? { x: -16, z: 108 } : { x: -16, z: 112 };
    if (a.z >= 128 && a.x > -38 && a.x < -4) return { x: a.x < -21 ? -38.5 : -3.5, z: 130 };
    if (a.x <= -36) return a.z > 109 ? { x: -38.5, z: 108 } : { x: -16, z: 108 };
    if (a.x >= -6) return a.z > 109 ? { x: -3.5, z: 108 } : { x: -16, z: 108 };
    return null;
  };
  t05_ichinomiya.k780HoldTick = (rt, dt) => {
    const J = rt._k780j, u = rt.player?.u;
    if (!J || J.done || !u?.alive) return;
    if (DOOR_ON && rt.army && !rt.army.doorVia) rt.army.doorVia = (v, to) => ichDoor(rt, v, to);
    const wg = J.wave?.g;
    if (wg && wg.dmgMultPlayer == null) {
      wg.dmgMultPlayer = (wg.dmgMult ?? 1) * 0.4;
      // 15:55 同じ持ち主（直しの後の 1550 一戦目：三の波が九m へ着いて五秒で 682秒『退』＝波の間の一割五分だけでは足りない）：
      //   有岡と同じく、二の波からは十二分（720秒）より前なら波の出で命を半ばまで・気力を七割まで戻す
      if ((J.ichWn = (J.ichWn || 0) + 1) > 1 && rt.t < 720 && u.maxHp) {
        u.hp = Math.max(u.hp, u.maxHp * 0.5);
        const PL = rt.player; if (PL?.maxSta) PL.sta = Math.max(PL.sta || 0, PL.maxSta * 0.7);
      }
    }
    // 16:10 同じ持ち主（1603-2：773秒に命63→20 を四秒＝本人の二m 内の六人は波でなく、残って本丸の口に寄った城方の組〔侍大将の任務の組・渡しの番など〕で、
    //   波の刃の四割が掛からなかった）：逆寄せの間は、本人の二十五m 内の城方の組の刃も本人へは四割にする（一秒ごと・数と寄せは同じ）
    if ((J.ichScan = (J.ichScan || 0) - (dt || 0)) <= 0) {
      J.ichScan = 1;
      const tm = u.team;
      for (const g of rt.army?.groups || []) {
        if (g.team === tm || g.civ || !g.count || g.dmgMultPlayer != null) continue;
        const c = g.center?.(); if (c && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < 25) g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.4;
      }
    }
    if (J.wave || J.gap == null || J.ichHpI === J.i) return;
    J.ichHpI = J.i;
    if (u.hp < u.maxHp * 0.85) u.hp = Math.min(u.maxHp * 0.85, u.hp + u.maxHp * 0.15);
  };
}
// 12/25 03時 クラウド 一宮の持ち主（act bot --mobile 描かず 0301 の二戦目 731秒：逆寄せの 629〜649秒に新手が六波つづけて一〜三人ずつ五十m 先に湧き、
//   四秒ごとに「崩れた」と見なされて次の波へ進み、本人は二十四秒なにもせず立った＝共通の本物の兵の上限〔K1270〕で波が削られ、ちょびちょび湧いた〔K781〕）：
//   賤ヶ岳・根来・岩村と同じ共通の口（def.k780CapKeep）で、波を十二人までは上限で削らない（数の書き・強さ・出所は同じ）。?k1225ichck=0 で前
if (!/[?&]k1225ichck=0(&|$)/.test(globalThis.location?.search || '')) t05_ichinomiya.k780CapKeep = 12;
